import type { PullTimeline } from '@everise/core/api-types';
import { curseExplosionDeath } from './played-deaths-explosions';

// M9S's Vamp Stomp as on a wipe's log (mVCt9aDdzq2Q8BLJ#9): the curses of
// tanks 1 and 2 and drg 3 end one after the other, each exploding a tick
// (90 ms) later; tank 1's explosion catches drg 3 (its Vulnerability Up
// starts at it, the damage half a second later), then drg 3's own kills
// him. Bats' explosions (no curse ending) hit player 4, and drg 3 later.
const aura = (status: number, target: number, from: number, to: number) => ({
  status,
  source: -1,
  target,
  from,
  to,
  stacks: null,
  shield: null,
});
const hit = (target: number, at: number) => ({ action: 45942, target, at });
const timeline = {
  actions: [{ id: 45942, name: 'Blast Beat' }],
  statuses: [
    { id: 4729, name: 'Curse of the Bombpyre' },
    { id: 2941, name: 'Magic Vulnerability Up' },
  ],
  auras: [
    aura(4729, 1, 26_337, 33_886),
    aura(4729, 2, 26_337, 33_975),
    aura(4729, 3, 26_337, 36_073),
    aura(2941, 1, 33_975, 35_939),
    aura(2941, 3, 33_975, 35_939),
    aura(2941, 3, 36_163, 36_656),
    aura(2941, 4, 42_513, 43_004),
    aura(2941, 3, 38_000, 38_490),
  ],
  damage: [hit(1, 34_466), hit(3, 34_510), hit(3, 36_656), hit(4, 43_004), hit(3, 38_490)],
} as unknown as PullTimeline;
const list = (ids: number[]) => ids.map((id) => `Player ${id}`).join(' and ');
const attack = 'Blast Beat (the 2nd time this pull, at 0:36)';

describe('curseExplosionDeath', () => {
  it("blames a player killed after another's explosion caught them on that player", () => {
    expect(curseExplosionDeath(timeline, 3, { at: 36_656, name: 'Blast Beat' }, attack, list)).toEqual({
      cause: 'earlierMistake',
      blame: [1],
      reason:
        "Blast Beat (the 2nd time this pull, at 0:36) is the explosion of Curse of the Bombpyre on each player, which hits everyone near them: Player 1's caught them (at 0:34), leaving them too low for the next one, so it's on them.",
    });
  });

  it("calls it a failed mechanic when another's explosion was the killing hit", () => {
    const death = curseExplosionDeath(timeline, 3, { at: 34_510, name: 'Blast Beat' }, attack, list);
    expect([death?.cause, death?.blame]).toEqual(['failed', [1]]);
  });

  it('leaves their own explosion, an add explosion and other attacks to the usual reading', () => {
    expect(curseExplosionDeath(timeline, 3, { at: 38_490, name: 'Blast Beat' }, attack, list)).toBeNull();
    expect(curseExplosionDeath(timeline, 1, { at: 34_466, name: 'Blast Beat' }, attack, list)).toBeNull();
    expect(curseExplosionDeath(timeline, 4, { at: 43_004, name: 'Blast Beat' }, attack, list)).toBeNull();
    expect(curseExplosionDeath(timeline, 3, { at: 36_656, name: 'Brutal Rain' }, attack, list)).toBeNull();
  });
});
