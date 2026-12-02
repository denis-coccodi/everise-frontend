import type { PullTimeline } from '@everise/core/api-types';
import { deadAt } from './played-deaths-evidence';
import type { OrbPops, OrbRule, Spot, Spots } from './played-deaths.model';

// Orb casts after this long without any start a new round of pops; within
// a round, the sets (colours) come one after the other, each one reference
// orb and one orb per pair.
const NEW_ROUND_MS = 15_000;
// An orb's hits land within this long of its cast.
const HITS_WITHIN_MS = 3_000;
// A hit came from an orb when its source stood this close to where it popped.
const SAME_ORB = 1;
const CENTRE = { x: 100, y: 100 };

const ROLE: Record<Spot, string> = {
  MT: 'Tank',
  OT: 'Tank',
  H1: 'Healer',
  H2: 'Healer',
  M1: 'Melee',
  M2: 'Melee',
  R1: 'Ranged',
  R2: 'Ranged',
};

type Orb = { at: number; x: number; y: number; big: boolean };

// Who popped which orb of the set a death's hit belongs to (`at`), against
// the fight's rule (ORB_RULES): the tanks their big orb, the others the
// orbs counted clockwise from it, by role (a player's spot: a melee in R2
// counts as ranged). Each orb is where it popped (its cast), and a player
// popped the orbs whose hits reached them. Null when the set isn't whole
// (an orb left unpopped) or has no big orb.
export function orbPops(timeline: PullTimeline, at: number, spots: Spots, rule: OrbRule): OrbPops | null {
  const names = new Map(timeline.actions.map((a) => [a.id, a.name]));
  const casts: Orb[] = timeline.enemyCasts
    .filter((c) => c.position && (names.get(c.action) === rule.orb || names.get(c.action) === rule.reference))
    .map((c) => ({ at: c.at, ...c.position!, big: names.get(c.action) === rule.reference }))
    .sort((a, b) => a.at - b.at);
  // Sets by count, in time order (their pops can be closer together than
  // within one): a set is full with the reference orb and one per pair, and
  // a second reference orb starts the next one early.
  const size = rule.order.length + 1;
  const sets: { round: number; orbs: Orb[] }[] = [];
  let round = 0;
  for (const c of casts) {
    const last = sets.at(-1);
    const prev = last?.orbs.at(-1);
    if (prev && c.at - prev.at > NEW_ROUND_MS) round++;
    const fits = last && last.round === round && last.orbs.length < size && !(c.big && last.orbs.some((o) => o.big));
    if (fits) last.orbs.push(c);
    else sets.push({ round, orbs: [c] });
  }
  const index = sets.findIndex((s) => s.orbs[0].at - 500 <= at && at <= s.orbs.at(-1)!.at + HITS_WITHIN_MS);
  const set = sets[index]?.orbs;
  const big = set?.find((o) => o.big);
  const small = set?.filter((o) => !o.big) ?? [];
  if (!set || !big || small.length !== rule.order.length) return null;

  // Clockwise from the big orb, round the arena's centre.
  const angle = (o: Orb) => Math.atan2(o.x - CENTRE.x, -(o.y - CENTRE.y));
  const from = (o: Orb) => (angle(o) - angle(big) + 4 * Math.PI) % (2 * Math.PI);
  const ordered = [...small].sort((a, b) => from(a) - from(b));

  // Which orb (0 the big one, 1.. clockwise) each player's hits came from.
  const popped = new Map<number, number>();
  const start = set[0].at;
  const end = set.at(-1)!.at + HITS_WITHIN_MS;
  for (const h of timeline.damage) {
    if (h.tick || !h.sourcePosition || h.at < start || h.at > end) continue;
    const name = names.get(h.action);
    if (name !== rule.orb && name !== rule.reference) continue;
    const near = (o: Orb) => Math.hypot(o.x - h.sourcePosition!.x, o.y - h.sourcePosition!.y) <= SAME_ORB;
    const orb = near(big) ? 0 : ordered.findIndex(near) + 1;
    if (orb >= 0 && !popped.has(h.target)) popped.set(h.target, orb);
  }

  const dead = new Set(deadAt(timeline, start));
  const off: OrbPops['off'] = [];
  const wants: OrbPops['want'] = {};
  for (const p of timeline.players) {
    const spot = spots[p.id];
    if (!spot || dead.has(p.id)) continue;
    const role = ROLE[spot];
    const want = role === 'Tank' ? 0 : rule.order.indexOf(role) + 1;
    const got = popped.get(p.id) ?? null;
    if (want >= 0) wants[p.id] = want;
    if (want >= 0 && got !== want) off.push({ id: p.id, popped: got, want });
  }
  // The set's colour: its place in its round.
  const place = sets.slice(0, index).filter((s) => s.round === sets[index].round).length;
  return { set: rule.sets[place] ?? null, off, want: wants };
}
