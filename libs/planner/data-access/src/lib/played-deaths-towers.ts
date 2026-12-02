import type { PullTimeline } from '@everise/core/api-types';
import { deadAt } from './played-deaths-evidence';
import type { Spot, Spots, TowerPlace, TowerRule, TowerSoaks } from './played-deaths.model';

// Tower casts after this long without any start a new round.
const NEW_ROUND_MS = 15_000;
// A tower's soak lands within this long of its cast.
const SOAK_WITHIN_MS = 4_000;
// A hit came from a tower when its source stood this close to it.
const SAME_TOWER = 1;
const CENTRE = { x: 100, y: 100 };

const SUPPORTS: Spot[] = ['MT', 'OT', 'H1', 'H2'];

type Tower = { at: number; x: number; y: number };

// A spot's tower from the strategy's words for it: "Take Northmost tower on
// West side". Null when its words say it another way.
export function towerPlace(words: string): TowerPlace | null {
  const m = words.match(/(north|south)(?:-?most)? tower on (?:the )?(west|east)/i);
  return m ? { end: m[1].toLowerCase() as TowerPlace['end'], side: m[2].toLowerCase() as TowerPlace['side'] } : null;
}

// Who didn't take their own tower in the set a death's hit belongs to
// (`at`): the set's towers (its casts, in sets of `perSet` in time order),
// the group it's for (tanks and healers, or the DPS: whoever soaked most of
// it), and each of that group's spots' tower by the strategy (`places`):
// the north- or south-most on its side of the arena. Null when the set
// isn't whole or the strategy places nobody.
export function towerSoaks(
  timeline: PullTimeline,
  at: number,
  spots: Spots,
  rule: TowerRule,
  places: Partial<Record<Spot, TowerPlace>>,
): TowerSoaks | null {
  const names = new Map(timeline.actions.map((a) => [a.id, a.name]));
  const casts: Tower[] = timeline.enemyCasts
    .filter((c) => c.position && names.get(c.action) === rule.tower)
    .map((c) => ({ at: c.at + (c.castMs ?? 0), ...c.position! }))
    .sort((a, b) => a.at - b.at);
  const sets: Tower[][] = [];
  for (const c of casts) {
    const last = sets.at(-1);
    if (last && last.length < rule.perSet && c.at - last.at(-1)!.at <= NEW_ROUND_MS) last.push(c);
    else sets.push([c]);
  }
  const set = sets.find((s) => s[0].at - 1_000 <= at && at <= s.at(-1)!.at + SOAK_WITHIN_MS);
  if (!set || set.length !== rule.perSet || !Object.keys(places).length) return null;

  // Who soaked which tower.
  const took = new Map<number, Tower>();
  for (const h of timeline.damage) {
    if (h.tick || !h.sourcePosition || names.get(h.action) !== rule.tower) continue;
    if (h.at < set[0].at - 1_000 || h.at > set.at(-1)!.at + SOAK_WITHIN_MS) continue;
    const tower = set.find((t) => Math.hypot(t.x - h.sourcePosition!.x, t.y - h.sourcePosition!.y) <= SAME_TOWER);
    if (tower && !took.has(h.target)) took.set(h.target, tower);
  }
  const supports = [...took.keys()].filter((id) => spots[id] && SUPPORTS.includes(spots[id]!)).length;
  const forSupports = supports * 2 >= took.size;

  const mine = (place: TowerPlace) => {
    const side = set.filter((t) => (place.side === 'west' ? t.x < CENTRE.x : t.x >= CENTRE.x));
    const sorted = [...side].sort((a, b) => a.y - b.y);
    return place.end === 'north' ? sorted[0] : sorted.at(-1);
  };
  const label = (t: Tower | undefined) => {
    if (!t) return null;
    const side = t.x < CENTRE.x ? 'west' : 'east';
    const others = set.filter((o) => (o.x < CENTRE.x ? 'west' : 'east') === side && o !== t);
    const end = others.every((o) => o.y > t.y) ? 'north' : 'south';
    return `the ${end}-most tower on the ${side} side`;
  };

  const dead = new Set(deadAt(timeline, set[0].at));
  const off: TowerSoaks['off'] = [];
  for (const p of timeline.players) {
    const spot = spots[p.id];
    const place = spot && places[spot];
    if (!spot || !place || dead.has(p.id) || SUPPORTS.includes(spot) !== forSupports) continue;
    const want = mine(place);
    const got = took.get(p.id);
    if (want && got !== want) off.push({ id: p.id, took: label(got), want: label(want)! });
  }
  return { off };
}
