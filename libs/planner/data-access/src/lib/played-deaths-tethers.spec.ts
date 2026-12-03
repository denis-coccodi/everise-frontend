import type { PullTimeline } from '@everise/core/api-types';
import { passedTetherDeath, tankTetherDeath } from './played-deaths-tethers';

// Tanks 1 and 2, a healer 3 and a melee 5: only who is a tank is read.
const timeline = {
  players: [
    { id: 1, role: 'tank' },
    { id: 2, role: 'tank' },
    { id: 3, role: 'healer' },
    { id: 5, role: 'melee' },
  ],
} as unknown as PullTimeline;
const list = (ids: number[]) => ids.map((id) => `Player ${id}`).join(' and ');
const attack = 'Specter of the Lost (the 1st time this pull, at 0:45)';

describe('tankTetherDeath', () => {
  it('puts a non-tank killed by a tank tether on the tanks alive', () => {
    expect(tankTetherDeath(timeline, 5, 'Specter of the Lost', attack, [1, 2, 3, 5], list)).toEqual({
      cause: 'missedShare',
      blame: [1, 2],
      inheritsFrom: [],
      reason:
        "Specter of the Lost (the 1st time this pull, at 0:45) is a tank buster tethered to non-tanks for the tanks to take over: it reached them instead, so it's on Player 1 and Player 2.",
    });
  });

  it('passes a dead tank on as their own death', () => {
    const death = tankTetherDeath(timeline, 3, 'Specter of the Lost', attack, [2, 3, 5], list);
    expect([death?.blame, death?.inheritsFrom]).toEqual([[2], [1]]);
    expect(death?.reason).toContain("so it's on Player 2 (Player 1 was already dead).");
  });

  it('leaves a tank killed by it, and any other attack, to the usual reading', () => {
    expect(tankTetherDeath(timeline, 1, 'Specter of the Lost', attack, [1, 2, 3, 5], list)).toBeNull();
    expect(tankTetherDeath(timeline, 5, 'Stock Break', attack, [1, 2, 3, 5], list)).toBeNull();
  });
});

// M7S's Debris Deathmatch as on a wipe's log (D3TmAW9C6bdcPkFw#29): melee 6
// holds a wall tether (its level rising as it's stretched) until its tick
// kills them at 8:28.4, logged as their death 2 s later; it snaps onto
// melee 5 at once, who dies to it.
const thorns = (status: number, target: number, from: number, to: number) => ({
  status,
  source: -1,
  target,
  from,
  to,
  stacks: null,
  shield: null,
});
const passing = {
  statuses: [
    { id: 4467, name: 'Thorns of Death II' },
    { id: 4468, name: 'Thorns of Death III' },
    { id: 4469, name: 'Thorns of Death IV' },
  ],
  auras: [
    thorns(4467, 6, 498_000, 499_300),
    thorns(4468, 6, 499_300, 503_611),
    thorns(4469, 6, 503_611, 508_374),
    thorns(4469, 5, 508_507, 510_687),
  ],
  deaths: [
    { player: 6, at: 510_420 },
    { player: 5, at: 512_735 },
  ],
} as unknown as PullTimeline;
const who = (id: number) => `Player ${id}`;

describe('passedTetherDeath', () => {
  it("blames a player killed by a tether passed on by its holder's death as that death", () => {
    expect(
      passedTetherDeath(passing, 5, { at: 510_687, name: 'Thorns of Death IV' }, 'Thorns of Death IV', who),
    ).toEqual({
      cause: 'earlierMistake',
      blame: [],
      inheritsFrom: [6],
      reason:
        'Thorns of Death IV is a tether that passes on when its holder dies: it reached them when Player 6, who held it, died.',
    });
  });

  it('leaves the first holder, a tether picked up well after its holder lost it, and another attack to the usual reading', () => {
    expect(passedTetherDeath(passing, 5, { at: 510_687, name: 'Attack' }, 'Attack', who)).toBeNull();
    expect(
      passedTetherDeath(passing, 6, { at: 508_374, name: 'Thorns of Death IV' }, 'Thorns of Death IV', who),
    ).toBeNull();
    const late = { ...passing, auras: [...passing.auras.slice(0, 3), thorns(4469, 5, 511_000, 512_000)] };
    expect(
      passedTetherDeath(late, 5, { at: 512_000, name: 'Thorns of Death IV' }, 'Thorns of Death IV', who),
    ).toBeNull();
  });
});
