import type { PullTimeline } from '@everise/core/api-types';
import { maskCentre } from './fight-strategy';
import type { WtfdigFight } from './fight-strategy.model';
import type { Spot } from './played-deaths.model';

// A spread counts when at least this many players are hit at once, each at
// least `APART` yalms from the others: everyone at their own clock spot.
const SPREAD_PLAYERS = 6;
const APART = 3;
const SAME_USE_MS = 1_000;

const SPOT_OF: Record<string, Spot> = {
  'Tank 1': 'MT',
  'Tank 2': 'OT',
  'Healer 1': 'H1',
  'Healer 2': 'H2',
  'Melee 1': 'M1',
  'Melee 2': 'M2',
  'Ranged 1': 'R1',
  'Ranged 2': 'R2',
};

// Each spot's clock direction in a strategy (radians, from the arena's
// middle, north up), from its clock spots mechanic ("Clockspots": where
// everyone spreads for self-targeted AoEs, or one that starts on them): the spot wtfdig's picture marks
// for each role and light party. Null when the strategy has none.
export function clockSpots(fight: WtfdigFight, strategyName: string): Partial<Record<Spot, number>> | null {
  const strategy = fight.strategies.find((s) => s.stratName === strategyName) ?? fight.strategies[0];
  for (const phase of strategy?.strats ?? []) {
    const mechanics = Array.isArray(phase.mechs) ? phase.mechs : Object.values(phase.mechs ?? {}).flat();
    // Named so, or (EX4's Witch Hunt) saying to start on clock spots.
    const clock = mechanics.find(
      (m) => /clock/i.test(m.mechanic) || /clock spot/i.test(JSON.stringify(m.description ?? '')),
    );
    if (!clock?.strats) continue;
    const angles: Partial<Record<Spot, number>> = {};
    for (const s of clock.strats) {
      const spot = SPOT_OF[`${s.role} ${s.party}`];
      const circle = maskCentre(s.mask);
      if (spot && circle) angles[spot] = Math.atan2(circle[1] - 50, circle[0] - 50);
    }
    if (Object.keys(angles).length >= 4) return angles;
  }
  return null;
}

// For each player, how often they stood at each clock spot when the party
// spread out (at least `SPREAD_PLAYERS` hit at once, all apart): their
// direction from the spread's middle, matched to the nearest spot's.
export function clockVotes(
  timeline: PullTimeline,
  clock: Partial<Record<Spot, number>>,
): Map<number, Map<Spot, number>> {
  const votes = new Map<number, Map<Spot, number>>();
  const spots = Object.entries(clock) as [Spot, number][];
  const placed = timeline.damage.filter((h) => !h.tick && h.position).sort((a, b) => a.at - b.at);
  const uses: (typeof placed)[] = [];
  for (const hit of placed) {
    const use = uses.find((u) => u[0].action === hit.action && hit.at - u[0].at <= SAME_USE_MS);
    if (use) use.push(hit);
    else uses.push([hit]);
  }
  for (const use of uses) {
    const at = new Map(use.map((h) => [h.target, h.position!]));
    if (at.size < SPREAD_PLAYERS) continue;
    const points = [...at.values()];
    const apart = points.every((p, i) => points.every((q, j) => i === j || Math.hypot(p.x - q.x, p.y - q.y) >= APART));
    if (!apart) continue;
    const middle = {
      x: points.reduce((s, p) => s + p.x, 0) / points.length,
      y: points.reduce((s, p) => s + p.y, 0) / points.length,
    };
    for (const [player, p] of at) {
      const angle = Math.atan2(p.y - middle.y, p.x - middle.x);
      const nearest = spots.reduce((best, s) => (gap(s[1], angle) < gap(best[1], angle) ? s : best), spots[0]);
      const mine = votes.get(player) ?? new Map<Spot, number>();
      mine.set(nearest[0], (mine.get(nearest[0]) ?? 0) + 1);
      votes.set(player, mine);
    }
  }
  return votes;
}

// The angle between two directions, 0 to π.
function gap(a: number, b: number): number {
  const d = Math.abs(a - b) % (2 * Math.PI);
  return d > Math.PI ? 2 * Math.PI - d : d;
}
