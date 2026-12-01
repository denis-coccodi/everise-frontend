import type { TimelineHit } from '@everise/core/api-types';
import type { ReferencedTimeline } from '@everise/planner/scheduler';

// Hits of one attack this close together land at once (one AoE, or a pair).
const AT_ONCE_MS = 300;
// The party's own hit of the attack is this close to a stray one.
const NEAR_PARTY_MS = 3_000;
// A stray hit lands on at most this many players; the party's on at least
// this many.
const STRAY_MAX = 2;
const PARTY_MIN = 4;
// Stray hits near this share of the party's hits are the attack's design.
const DESIGNED = 0.75;

type Burst = { at: number; hits: TimelineHit[]; targets: Set<number> };

// The attack's hits in bursts that land at once.
function burstsOf(t: ReferencedTimeline, name: string): Burst[] {
  const names = new Map(t.actions.map((a) => [a.id, a.name]));
  const bursts: Burst[] = [];
  for (const hit of t.damage.filter((h) => !h.tick && names.get(h.action) === name).sort((a, b) => a.at - b.at)) {
    const last = bursts.at(-1);
    if (last && hit.at - last.at <= AT_ONCE_MS) {
      last.hits.push(hit);
      last.targets.add(hit.target);
    } else bursts.push({ at: hit.at, hits: [hit], targets: new Set([hit.target]) });
  }
  return bursts;
}

const small = (b: Burst) => b.targets.size <= STRAY_MAX;
const partyWide = (b: Burst) => b.targets.size >= PARTY_MIN;
const nearParty = (b: Burst, bursts: Burst[]) =>
  bursts.find((o) => o !== b && partyWide(o) && Math.abs(o.at - b.at) <= NEAR_PARTY_MS);

// Whether `hit` landed apart from the hit of the same attack the whole party
// takes (a baited puddle, an AoE the others got out of), on one or two
// players only, and the attack isn't made that way: over its party-wide
// hits in the kills loaded to complete the pull (else this pull), fewer
// than three in four had such a stray hit near them. Gives the party's hit
// then, or null.
export function strayHit(timeline: ReferencedTimeline, name: string, hit: TimelineHit): { partyAt: number } | null {
  const bursts = burstsOf(timeline, name);
  const mine = bursts.find((b) => b.hits.includes(hit));
  const party = mine && small(mine) ? nearParty(mine, bursts) : undefined;
  if (!mine || !party) return null;
  let wide = 0;
  let withStray = 0;
  for (const t of timeline.clears?.length ? timeline.clears : [timeline]) {
    const all = burstsOf(t, name);
    for (const b of all.filter(partyWide)) {
      wide++;
      if (all.some((o) => small(o) && Math.abs(o.at - b.at) <= NEAR_PARTY_MS)) withStray++;
    }
  }
  return withStray < DESIGNED * wide ? { partyAt: party.at } : null;
}

// A stray hit (strayHit) the player took in the `withinMs` before `at`, the
// latest, with its attack's name.
export function strayBefore(
  timeline: ReferencedTimeline,
  player: number,
  at: number,
  withinMs: number,
): { hit: TimelineHit; name: string; partyAt: number } | null {
  const names = new Map(timeline.actions.map((a) => [a.id, a.name]));
  const hits = timeline.damage
    .filter((h) => !h.tick && h.target === player && h.at <= at && at - h.at <= withinMs)
    .sort((a, b) => b.at - a.at);
  for (const hit of hits) {
    const name = names.get(hit.action);
    const stray = name ? strayHit(timeline, name, hit) : null;
    if (name && stray) return { hit, name, partyAt: stray.partyAt };
  }
  return null;
}
