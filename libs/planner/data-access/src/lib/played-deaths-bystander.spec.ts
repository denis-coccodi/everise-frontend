import type { PullTimeline, TimelineHit } from '@everise/core/api-types';
import { vulnerableDeath } from './played-deaths-bystander';
import { vulnerabilityBefore } from './played-deaths-evidence';

// M6S's adds as on a wipe's log (DcPvtqa6QwmK8yF4#15): Feather Ray (27)
// drops Water III on the two ranged (7, 8) every 9 s. The third time, R2
// (8) drops it on the tank (1) stacked on the ray; tank 2 stood in it away
// from any enemy.
const WATER = 42_000;
const at = (x: number, y: number) => ({ x, y });
const hit = (target: number, time: number, position: { x: number; y: number }) =>
  ({ action: WATER, source: 27, target, at: time, tick: false, position, sourcePosition: at(90, 105) }) as TimelineHit;
const water = [
  ...[29_000, 38_000, 47_000].flatMap((t) => [hit(7, t, at(118, 110)), hit(8, t, at(81, 108))]),
  hit(1, 47_050, at(88.5, 106.8)),
  hit(2, 38_050, at(82, 100)),
];
const timeline = {
  players: [
    { id: 1, role: 'tank' },
    { id: 2, role: 'tank' },
    { id: 7, role: 'ranged' },
    { id: 8, role: 'ranged' },
  ],
  enemies: [
    { id: -1, name: 'Environment' },
    { id: 27, name: 'Feather Ray' },
  ],
  enemyCasts: [{ at: 45_500, source: 27, action: WATER, position: at(90, 105) }],
  damage: water,
} as unknown as PullTimeline;
const who = (id: number) => `Player ${id}`;
const read = (player: number, from: TimelineHit, designed = false) =>
  vulnerableDeath(timeline, player, { from, designed }, 'Attack', 'Water III', who);

describe('vulnerableDeath', () => {
  it("blames a player stacked on an enemy who was caught in another's bait on the baiter", () => {
    expect(read(1, water[6])).toEqual({
      cause: 'earlierMistake',
      blame: [8],
      reason:
        "Attack was lethal because of the Vulnerability Up from Water III, Player 8's bait: they were stacked on Feather Ray, as the strategies have it, so it was for Player 8 to drop it away from them.",
    });
  });

  it('blames a player who stood in a bait away from the enemies on them', () => {
    const death = read(2, water[7], true);
    expect([death?.cause, death?.blame]).toEqual(['earlierMistake', [2]]);
  });

  it("leaves a baiter's own Vulnerability Up to the usual reading", () => {
    expect(read(8, water[5])).toMatchObject({ cause: 'earlierMistake', blame: [8] });
    expect(read(8, water[5], true)).toBeNull();
  });
});

// The boss (12) and Mu (25) auto the tank; Feather Ray's Vulnerability Up
// starts at 46.5 s, its Water III lands 1.5 s later.
describe('vulnerabilityBefore', () => {
  const auto = (source: number, time: number) =>
    ({ action: 7, source, target: 1, at: time, tick: false }) as TimelineHit;
  const vulnerable = {
    ...timeline,
    statuses: [{ id: 202, name: 'Vulnerability Up' }],
    auras: [7, 8, 1].map((target) => ({ status: 202, source: 27, target, from: 46_500, to: 49_400 })),
    damage: [...water, auto(12, 46_380), auto(25, 46_780), auto(25, 48_780)],
  } as unknown as PullTimeline;

  it('finds the hit that gave it when it lands after other enemies hit', () => {
    const found = vulnerabilityBefore(vulnerable, auto(25, 48_780));
    expect(found?.from).toBe(water[6]);
  });
});
