import type { PullTimeline } from '@everise/core/api-types';
import { ALTERNATING_BAITS } from './fight-alternating-baits';
import { blameByPlacing } from './played-deaths-placing';
import { snapshotAt } from './played-deaths-snapshot';
import type { DeathMap, PlayedDeath, Spot, Spots } from './played-deaths.model';
import { pullClock } from './pull-time';

// Hits of one set this close together are one set...
const SET_MS = 1_000;
// ...and sets this close one after the other are one run.
const RUN_GAP_MS = 5_000;
// A set's cones are aimed (its casts) this long before they land, at least.
const AIMED_BEFORE_MS = 300;
// A player off their spot this close in direction (radians) to the one they
// clipped: their cone could have been the one.
const CONE = Math.PI / 4;

const apart = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
const bearing = (map: DeathMap, p: { x: number; y: number }) =>
  Math.atan2(p.x - map.snapshot.centre.x, -(p.y - map.snapshot.centre.y));
// A clock hour, 12 at the top.
const hour = (angle: number) => ((Math.round((angle * 180) / Math.PI / 30) % 12) + 12) % 12 || 12;
// Off a clock spot by more than this (radians), and nearer another role's.
const SLACK = Math.PI / 6;
// The picture's layout holds when this share of the players placed stand by it.
const AGREE = 0.75;
// Too near the middle to have a direction (yalms).
const MIDDLE = 2;

// Each spot's role pair, and its name.
const PAIRS: Record<Spot, [Spot, Spot, string]> = {
  MT: ['MT', 'OT', 'tanks'],
  OT: ['MT', 'OT', 'tanks'],
  H1: ['H1', 'H2', 'healers'],
  H2: ['H1', 'H2', 'healers'],
  M1: ['M1', 'M2', 'melee'],
  M2: ['M1', 'M2', 'melee'],
  R1: ['R1', 'R2', 'ranged'],
  R2: ['R1', 'R2', 'ranged'],
};
const isSupport = (role: string | null | undefined) => role === 'tank' || role === 'healer';
const sorted = (ids: number[]) => [...new Set(ids)].sort((a, b) => a - b);

// A death's blame with who was out of position (blameByPlacing); for a
// player killed by the second set in a row of an alternating bait
// (ALTERNATING_BAITS), first by where everyone stood when the set before hit
// them (secondBait).
export function placeDeath(
  death: PlayedDeath,
  timeline: PullTimeline,
  placingOf: ((death: PlayedDeath) => DeathMap | null) | undefined,
  spots: Spots,
  who: (id: number) => string,
): PlayedDeath {
  return secondBait(death, timeline, placingOf, spots, who) ?? blameByPlacing(death, placingOf?.(death), spots, who);
}

// A player killed by an alternating bait the set after one hit them:
// - positioning first: at that earlier set, theirs when they were off their
//   clock spot, else a player hit by it off theirs, near them in direction
//   (whose cone clipped them);
// - then baiting: the set was the other role's. Theirs when they stood
//   among those meant to take it (no farther out than them on a near set,
//   no farther in on a far one); else on those meant to take it, alive, who
//   didn't.
// Null for any other death, or when the log can't tell.
export function secondBait(
  death: PlayedDeath,
  timeline: PullTimeline,
  placingOf: ((death: PlayedDeath) => DeathMap | null) | undefined,
  spots: Spots,
  who: (id: number) => string,
): PlayedDeath | null {
  const at = death.hitAt;
  if (!death.killedBy || !ALTERNATING_BAITS.includes(death.killedBy) || at === undefined) return null;
  if (death.cause === 'wipe' || death.cause === 'unknown') return null;
  const action = new Set(timeline.actions.filter((a) => a.name === death.killedBy).map((a) => a.id));
  const hits = timeline.damage.filter((h) => !h.tick && action.has(h.action)).sort((a, b) => a.at - b.at);
  // The run's sets, in order: each the hits landing together.
  const sets: (typeof hits)[] = [];
  for (const h of hits) {
    const last = sets.at(-1);
    if (last && h.at - last[0].at <= SET_MS) last.push(h);
    else sets.push([h]);
  }
  const now = sets.findIndex((s) => s.some((h) => h.target === death.player && Math.abs(h.at - at) <= SET_MS));
  const before = sets[now - 1];
  if (now < 1 || !before.some((h) => h.target === death.player) || sets[now][0].at - before[0].at > RUN_GAP_MS) {
    return null;
  }
  const players = new Map(timeline.players.map((p) => [p.id, p]));

  // Positioning first: where everyone stood when the set before hit them.
  const map = placingOf?.({ ...death, hitAt: before.find((h) => h.target === death.player)!.at });
  const clock = map && offClock(map, spots);
  if (map && clock) {
    const mine = map.snapshot.players.find((p) => p.id === death.player);
    const near = (id: number) => {
      const them = map.snapshot.players.find((p) => p.id === id);
      return !!mine && !!them && apart(bearing(map, them), bearing(map, mine)) <= CONE;
    };
    const clippers = before.map((h) => h.target).filter((id) => id !== death.player && clock.has(id) && near(id));
    const off = clock.has(death.player) ? [death.player] : sorted(clippers);
    if (off.length) {
      const where = off
        .map(
          (id) =>
            `${who(id)} at ${clock.get(id)!.at} o'clock, where the strategy puts the ${PAIRS[spots[id]!][2]} at ${clock.get(id)!.wants.join(' and ')}`,
        )
        .join('; ');
      const whose =
        off[0] === death.player
          ? 'they were off their clock spot'
          : 'a cone from a player off their clock spot caught them';
      return {
        ...death,
        cause: 'failed',
        blame: off,
        inheritsFrom: undefined,
        reason: `${death.reason} It was lethal because the set before (at ${pullClock(before[0].at)}) hit them too, and ${whose}: ${where}.`,
      };
    }
  }

  // Then baiting: supports and DPS take turns from the run's first set.
  let first = now;
  while (first > 0 && sets[first][0].at - sets[first - 1][0].at <= RUN_GAP_MS) first--;
  const opening = sets[first].map((h) => isSupport(players.get(h.target)?.role));
  const supportsFirst = opening.filter(Boolean).length * 2 > opening.length;
  const supportsNow = supportsFirst === ((now - first) % 2 === 0);
  if (isSupport(players.get(death.player)?.role) === supportsNow) return null;
  const aimed = timeline.enemyCasts
    .filter((c) => action.has(c.action) && c.at <= sets[now][0].at - AIMED_BEFORE_MS && c.at > before[0].at)
    .map((c) => c.at)
    .at(-1);
  const snapshot = snapshotAt(timeline, aimed ?? sets[now][0].at);
  if (!snapshot) return null;
  const distance = new Map(
    snapshot.players.map((p) => [p.id, Math.hypot(p.x - snapshot.centre.x, p.y - snapshot.centre.y)]),
  );
  const mine = distance.get(death.player);
  const struck = new Set(sets[now].map((h) => h.target));
  const alive = (id: number) => !timeline.deaths.some((d) => d.player === id && d.at < sets[now][0].at);
  const meant = timeline.players
    .filter((p) => isSupport(p.role) === supportsNow && alive(p.id) && distance.has(p.id))
    .map((p) => p.id);
  if (mine === undefined || !meant.length) return null;
  const mean = (ids: number[]) => ids.reduce((s, id) => s + distance.get(id)!, 0) / ids.length;
  const placed = [...distance.keys()].filter(alive);
  const inSet = placed.filter((id) => struck.has(id));
  const outSet = placed.filter((id) => !struck.has(id));
  if (!inSet.length || !outSet.length) return null;
  const nearSet = mean(inSet) < mean(outSet);
  const took = meant.filter((id) => struck.has(id)).map((id) => distance.get(id)!);
  const missing = meant.filter((id) => !struck.has(id));
  // Among them: no farther out (near) or in (far) than the farthest that took it.
  const among = took.length ? (nearSet ? mine <= Math.max(...took) : mine >= Math.min(...took)) : false;
  const role = supportsNow ? 'supports' : 'DPS';
  const set = `${death.killedBy} at ${pullClock(sets[now][0].at)} was the ${role}' to bait ${nearSet ? 'nearest to' : 'farthest from'} the boss`;
  if (among || !missing.length) {
    return {
      ...death,
      cause: 'failed',
      blame: [death.player],
      inheritsFrom: undefined,
      reason: `The set before (at ${pullClock(before[0].at)}) hit them, so ${set}, but ${among ? `they stood ${nearSet ? 'as far in' : 'as far out'} as the ${role} who took it` : `every ${role === 'DPS' ? 'DPS' : 'support'} alive took it too, so it wasn't for them`}: they baited it again.`,
    };
  }
  return {
    ...death,
    cause: 'missedShare',
    blame: sorted(missing),
    inheritsFrom: undefined,
    reason: `The set before (at ${pullClock(before[0].at)}) hit them, so ${set}. ${who(death.player)} stood ${nearSet ? 'farther out' : 'farther in'} than the ${role} who took it, but ${missing.map(who).join(' and ')} didn't ${nearSet ? 'come in' : 'go out'}, so it reached them.`,
  };
}

// Who stood off their role's clock spots in a death map's picture (either
// spot of their pair: MT or OT, H1 or H2, M1 or M2, R1 or R2, so a guess of
// which melee is M1 doesn't count), as clock hours of where they stood and
// the nearer of their spots. Null when the picture marks no spots or most
// of the party (three in four) didn't stand by it.
function offClock(map: DeathMap, spots: Spots): Map<number, { at: number; wants: number[] }> | null {
  const directions = map.directions;
  if (!directions) return null;
  const all = Object.values(directions) as number[];
  const judged = map.snapshot.players.flatMap((p) => {
    const spot = spots[p.id];
    const wants = spot ? [PAIRS[spot][0], PAIRS[spot][1]].flatMap((s) => directions[s] ?? []) : [];
    const { x, y } = map.snapshot.centre;
    if (!wants.length || Math.hypot(p.x - x, p.y - y) < MIDDLE) return [];
    const at = bearing(map, p);
    const want = wants.reduce((best, w) => (apart(at, w) < apart(at, best) ? w : best), wants[0]);
    const nearest = Math.min(...all.map((w) => apart(at, w)));
    return [
      { id: p.id, off: apart(at, want) > SLACK && apart(at, want) > nearest, at: hour(at), wants: wants.map(hour) },
    ];
  });
  if (!judged.length || judged.filter((j) => !j.off).length < AGREE * judged.length) return null;
  return new Map(judged.filter((j) => j.off).map((j) => [j.id, { at: j.at, wants: j.wants }]));
}
