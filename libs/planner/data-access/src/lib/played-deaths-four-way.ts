import type { PullTimeline, TimelineHit } from '@everise/core/api-types';
import { FOUR_WAY_STACKS } from './fight-four-way-stacks';
import type { PlayedDeath } from './played-deaths.model';

// Hits of one attack this close together are one use of it.
const SAME_USE_MS = 1_000;
// A player hit this many times the use's usual hit took two stacks (the
// log can give two stacks as one hit).
const DOUBLED = 3;
// A player this close to the boss stood in the middle, in no direction.
const MIDDLE = 3;
// A player this far (degrees) from their stack's direction stood off it.
const SLACK = 25;
// The boss's cast this long before the hit says where it stood.
const CAST_WITHIN_MS = 8_000;

type Point = { x: number; y: number };
const degrees = (from: Point, to: Point) => (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI;
// Degrees from the nearest of four directions 90° apart, starting at `offset`.
const offFour = (angle: number, offset: number) => {
  const d = (((angle - offset) % 90) + 90) % 90;
  return Math.min(d, 90 - d);
};

// A player killed by two of the four stacks of a FOUR_WAY_STACKS attack at
// once: on the players in two stacks who stood off the four directions the
// clean stacks (each hit once) point to, or in the middle. Null for any
// other death, or when the log can't tell (no positions, nobody off).
export function fourWayStackDeath(
  timeline: PullTimeline,
  player: number,
  hit: { at: number; name: string },
  attack: string,
  list: (ids: number[]) => string,
): Pick<PlayedDeath, 'cause' | 'blame' | 'reason'> | null {
  if (!FOUR_WAY_STACKS.includes(hit.name)) return null;
  const actions = new Set(timeline.actions.filter((a) => a.name === hit.name).map((a) => a.id));
  const use = timeline.damage.filter((h) => !h.tick && actions.has(h.action) && Math.abs(h.at - hit.at) <= SAME_USE_MS);
  const amounts = use.map((h) => h.unmitigated ?? h.amount).sort((a, b) => a - b);
  const usual = amounts[Math.floor(amounts.length / 2)] ?? 0;
  const byPlayer = new Map<number, TimelineHit[]>();
  for (const h of use) byPlayer.set(h.target, [...(byPlayer.get(h.target) ?? []), h]);
  const doubled = (hits: TimelineHit[]) =>
    hits.length >= 2 || hits.some((h) => (h.unmitigated ?? h.amount) >= DOUBLED * usual);
  const twice = [...byPlayer].filter(([, hits]) => doubled(hits)).map(([id]) => id);
  if (!twice.includes(player)) return null;

  const cast = timeline.enemyCasts
    .filter((c) => actions.has(c.action) && c.position && c.at <= hit.at && hit.at - c.at <= CAST_WITHIN_MS)
    .at(-1);
  const boss = cast?.position ?? { x: 100, y: 100 };
  const where = new Map<number, Point>();
  for (const [id, hits] of byPlayer) {
    const position = hits.find((h) => h.position)?.position;
    if (position) where.set(id, position);
  }
  const clean = [...where].filter(([id, p]) => !twice.includes(id) && Math.hypot(p.x - boss.x, p.y - boss.y) >= MIDDLE);
  if (clean.length < 2 || twice.some((id) => !where.has(id))) return null;
  // The directions the clean stacks point to: the mean of their angles,
  // four times over (so 90° apart count as one).
  const turned = clean.map(([, p]) => (degrees(boss, p) * 4 * Math.PI) / 180);
  const sin = turned.reduce((s, a) => s + Math.sin(a), 0);
  const cos = turned.reduce((s, a) => s + Math.cos(a), 0);
  const offset = (Math.atan2(sin, cos) * 180) / Math.PI / 4;
  if (clean.some(([, p]) => offFour(degrees(boss, p), offset) > SLACK)) return null;
  const middle = (id: number) => {
    const p = where.get(id) as Point;
    return Math.hypot(p.x - boss.x, p.y - boss.y) < MIDDLE;
  };
  const off = twice.filter((id) => middle(id) || offFour(degrees(boss, where.get(id) as Point), offset) > SLACK);
  if (!off.length) return null;
  const victim = off.includes(player) ? 'they' : list([player]);
  return {
    cause: 'failed',
    blame: off,
    reason: `${attack} puts four stacks on the party, each taken in its own direction from the boss, 90° from the next (as the other stacks stood). ${list(off)} stood off theirs${off.some(middle) ? ' (in the middle)' : ''}, on another stack, so ${victim} took two stacks at once.`,
  };
}
