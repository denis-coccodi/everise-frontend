import type { PullTimeline } from '@everise/core/api-types';
import { secondBait } from './played-deaths-baits';
import { snapshotAt } from './played-deaths-snapshot';
import type { DeathMap, PlayedDeath, Spot, Spots } from './played-deaths.model';

// Zelenia's Witch Hunt (EX4) from Hector's clock spots: tanks north and
// south, healers west and east, melee south-west and south-east, ranged
// north-west and north-east. The supports bait the first set far out (at
// 10.6 s), so the second (13.6 s) is the DPS' to bait near the boss.
const deg = Math.PI / 180;
const DIRECTIONS: Partial<Record<Spot, number>> = {
  MT: 0,
  OT: 180 * deg,
  H1: -90 * deg,
  H2: 90 * deg,
  M1: -135 * deg,
  M2: 135 * deg,
  R1: -45 * deg,
  R2: 45 * deg,
};
const spots: Spots = { 1: 'MT', 2: 'OT', 3: 'H1', 4: 'H2', 5: 'M1', 6: 'M2', 7: 'R1', 8: 'R2' };
const roles = ['tank', 'tank', 'healer', 'healer', 'melee', 'melee', 'ranged', 'ranged'];
const at = (angle: number, distance: number) => ({
  x: 100 + distance * Math.sin(angle * deg),
  y: 100 - distance * Math.cos(angle * deg),
});
const clock: Record<number, number> = { 1: 0, 2: 180, 3: 270, 4: 90, 5: 225, 6: 135, 7: 315, 8: 45 };
type Place = Record<number, { x: number; y: number }>;
// Supports out at 8 yalms, DPS in at 3, each on their clock spot.
const firstSet = (): Place =>
  Object.fromEntries(Object.entries(clock).map(([id, a]) => [id, at(a, Number(id) <= 4 ? 8 : 3)]));

function pull(first: Place, second: Place, hitFirst: number[], hitSecond: number[]): PullTimeline {
  const hit = (target: number, when: number, place: Place) => ({
    action: 9,
    target,
    at: when,
    tick: false,
    position: place[target],
  });
  const stand = (source: number, when: number, place: Place) => ({ source, at: when, position: place[source] });
  const ids = Object.keys(clock).map(Number);
  return {
    players: ids.map((id) => ({ id, role: roles[id - 1] })),
    enemies: [],
    actions: [{ id: 9, name: "Escelons' Fall" }],
    enemyCasts: [
      { at: 10_000, action: 9, source: 50, position: { x: 100, y: 100 } },
      { at: 13_000, action: 9, source: 50, position: { x: 100, y: 100 } },
    ],
    damage: [...hitFirst.map((t) => hit(t, 10_600, first)), ...hitSecond.map((t) => hit(t, 13_600, second))],
    playerCasts: [...ids.map((id) => stand(id, 10_000, first)), ...ids.map((id) => stand(id, 13_000, second))],
    deaths: [{ player: 3, at: 15_600 }],
  } as unknown as PullTimeline;
}
const death: PlayedDeath = {
  player: 3,
  at: 15_600,
  hitAt: 13_600,
  killedBy: "Escelons' Fall",
  cause: 'failed',
  blame: [3],
  reason: 'Hit far harder.',
};
const who = (id: number) => `Player ${id}`;
const judge = (timeline: PullTimeline) =>
  secondBait(
    death,
    timeline,
    (d): DeathMap => ({
      snapshot: snapshotAt(timeline, d.hitAt!)!,
      placing: null,
      orbs: null,
      towers: null,
      directions: DIRECTIONS,
    }),
    spots,
    who,
  );

describe('secondBait', () => {
  // The DPS come in to 2 yalms for the second set, but ranged 8 stays out.
  const second = (): Place => ({ ...firstSet(), 5: at(225, 2), 6: at(135, 2), 7: at(315, 2), 8: at(45, 6) });

  it('blames them when they were off their clock spot as the set before hit them', () => {
    const first = { ...firstSet(), 3: at(225, 8) };
    const d = judge(pull(first, second(), [1, 2, 3, 4], [3, 5, 6, 7]));
    expect([d?.cause, d?.blame]).toEqual(['failed', [3]]);
    expect(d?.reason).toContain(
      "they were off their clock spot: Player 3 at 8 o'clock, where the strategy puts the healers at 9 and 3.",
    );
  });

  it('blames a player off their spot whose cone in the set before caught them', () => {
    const first = { ...firstSet(), 7: at(280, 8) };
    const d = judge(pull(first, second(), [1, 2, 3, 4, 7], [3, 5, 6, 7]));
    expect(d?.blame).toEqual([7]);
    expect(d?.reason).toContain('a cone from a player off their clock spot caught them');
  });

  it("blames the players meant to bait who didn't, when they stood out of the way", () => {
    const d = judge(pull(firstSet(), { ...second(), 3: at(270, 7) }, [1, 2, 3, 4], [3, 5, 6, 7]));
    expect(d).toMatchObject({ cause: 'missedShare', blame: [8] });
    expect(d?.reason).toBe(
      "The set before (at 0:10) hit them, so Escelons' Fall at 0:13 was the DPS' to bait nearest to the boss. Player 3 stood farther out than the DPS who took it, but Player 8 didn't come in, so it reached them.",
    );
  });

  it('blames them when they stood among those meant to bait it', () => {
    const d = judge(pull(firstSet(), { ...second(), 3: at(270, 1.5) }, [1, 2, 3, 4], [3, 5, 6, 7]));
    expect([d?.cause, d?.blame]).toEqual(['failed', [3]]);
    expect(d?.reason).toContain('they stood as far in as the DPS who took it: they baited it again.');
  });

  it('leaves a first bait, and other attacks, to the usual reading', () => {
    expect(judge(pull(firstSet(), second(), [1, 2, 4, 5], [3, 5, 6, 7]))).toBeNull();
    const timeline = pull(firstSet(), second(), [1, 2, 3, 4], [3, 5, 6, 7]);
    expect(secondBait({ ...death, killedBy: 'Stock Break' }, timeline, undefined, spots, who)).toBeNull();
  });
});
