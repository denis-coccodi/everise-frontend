import type { PullTimeline } from '@everise/core/api-types';
import { wildChargeDeath } from './played-deaths-charges';

// EX8's Return to Nothing as on a wipe's log (k4yf7ahrPDGwLQ1T#26): two
// lines charged from the north and the east. In the north line paladin 1
// stood level with astrologian 3 (8.0 yalms from its start to their 7.4),
// so 3 was first; dark knight 2 joined neither, so scholar 4 was first in
// the east line. Both healers died to their near hits.
const at = 343_300;
const hit = (target: number, x: number, y: number) => ({ action: 7, target, at, tick: false, position: { x, y } });
const players = [
  { id: 1, role: 'tank' },
  { id: 2, role: 'tank' },
  { id: 3, role: 'healer' },
  { id: 4, role: 'healer' },
  { id: 5, role: 'ranged' },
  { id: 6, role: 'ranged' },
  { id: 7, role: 'melee' },
];
const pull = (damage: ReturnType<typeof hit>[]) =>
  ({
    players,
    actions: [{ id: 7, name: 'Return to Nothing' }],
    enemyCasts: [
      { at: 342_874, action: 7, position: { x: 97.7, y: 89.2 } },
      { at: 342_874, action: 7, position: { x: 110.5, y: 105.3 } },
    ],
    damage,
  }) as unknown as PullTimeline;
const north = [hit(3, 99.1, 96.5), hit(5, 100.9, 96.2), hit(1, 95.8, 97.0)];
const east = [hit(4, 104.3, 102.0), hit(6, 105.1, 100.3), hit(7, 103.4, 102.7)];
const list = (ids: number[]) => ids.map((id) => `Player ${id}`).join(' and ');
const attack = 'Return to Nothing (the 2nd time this pull, at 5:43)';
const death = (timeline: PullTimeline, player: number, alive = [1, 2, 3, 4, 5, 6, 7]) =>
  wildChargeDeath(timeline, player, { at, name: 'Return to Nothing' }, attack, alive, list);

describe('wildChargeDeath', () => {
  it("puts a near hit on the line's tank who stood in it but not in front", () => {
    expect(death(pull([...north, ...east]), 3)).toEqual({
      cause: 'missedShare',
      blame: [1],
      inheritsFrom: [],
      reason:
        'Return to Nothing (the 2nd time this pull, at 5:43) is a wild charge whose first player in line takes far more, for a tank in front: Player 1 stood in the line but not in front of them, so it reached them.',
    });
  });

  it('puts a line with no tank in it on the tank who joined no line', () => {
    const d = death(pull([...north, ...east]), 4);
    expect([d?.blame, d?.reason]).toEqual([
      [2],
      'Return to Nothing (the 2nd time this pull, at 5:43) is a wild charge whose first player in line takes far more, for a tank in front: no tank was in their line (Player 2 took no part in it), so it reached them.',
    ]);
  });

  it('passes a dead tank on, and blames two tanks sharing the other line', () => {
    const d = death(pull([...north, ...east]), 4, [1, 3, 4, 5, 6, 7]);
    expect([d?.blame, d?.inheritsFrom]).toEqual([[], [2]]);
    const both = death(pull([...north, hit(2, 96.5, 97.5), ...east]), 4);
    expect(both?.blame).toEqual([1, 2]);
  });

  it('puts it on a player who stood far out towards the charge, even with the tank beside them', () => {
    const d = death(pull([hit(3, 98.5, 92.5), ...north.slice(1), ...east]), 3);
    expect([d?.cause, d?.blame]).toEqual(['failed', [3]]);
    expect(d?.reason).toContain('nearer it than the rest of their group, where nobody was meant to be');
    // The paladin followed them out, still behind them: theirs all the same.
    const followed = death(pull([hit(3, 98.5, 92.5), hit(5, 100.9, 96.2), hit(1, 98.0, 93.0), ...east]), 3);
    expect(followed?.blame).toEqual([3]);
  });

  it('leaves tanks, players behind the first, lines with no starts and other attacks to the usual reading', () => {
    const timeline = pull([...north, ...east]);
    expect(death(timeline, 1)).toBeNull();
    expect(death(timeline, 5)).toBeNull();
    const centre = {
      ...timeline,
      enemyCasts: timeline.enemyCasts.map((c) => ({ ...c, position: { x: 100, y: 100 } })),
    };
    expect(death(centre, 3)).toBeNull();
    expect(wildChargeDeath(timeline, 3, { at, name: 'Burst' }, attack, [1, 2, 3, 4, 5, 6, 7], list)).toBeNull();
  });
});
