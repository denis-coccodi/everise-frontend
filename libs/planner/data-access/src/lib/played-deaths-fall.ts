import type { TimelineDeath, TimelineHit } from '@everise/core/api-types';
import type { ReferencedTimeline } from '@everise/planner/scheduler';
import type { PlayedDeath } from './played-deaths.model';

// Deaths the log names no attacker for: a player knocked out of the arena
// (Enuo's orb taken alone) dies a few seconds after the hit, to the fall.
// Only after an attack known to push (KNOCKBACKS).

// A fall comes this soon after the hit that knocked them out.
const FALL_MS = 5_000;
// The last mechanic to hit a player is named this far back.
const LAST_MS = 12_000;

// No attacker: FFLogs names none (source null), or only the environment
// (source -1: a fall, the floor, leaving the arena).
const noAttacker = (death: TimelineDeath) => death.action === null && (death.source === null || death.source === -1);
// A hit of a mechanic: not a tick, not a plain auto-attack.
const mechanicHits = (timeline: ReferencedTimeline, death: TimelineDeath, withinMs: number) => {
  const names = new Map(timeline.actions.map((a) => [a.id, a.name.toLowerCase()]));
  return timeline.damage.filter(
    (h) =>
      h.target === death.player &&
      !h.tick &&
      names.get(h.action) !== 'attack' &&
      h.at <= death.at &&
      death.at - h.at <= withinMs,
  );
};

// A death with no attacker in the log after a hit they survived (HP left,
// nothing after it that killed them) of an attack known to push them out
// (`knockbacks`, the fight's KNOCKBACKS): that hit, how long before the
// death, and the share of their max HP it left.
export function fallAfter(
  timeline: ReferencedTimeline,
  death: TimelineDeath,
  knockbacks: readonly string[],
): { hit: TimelineHit; afterMs: number; left: number } | null {
  if (!noAttacker(death) || !knockbacks.length) return null;
  const names = new Map(timeline.actions.map((a) => [a.id, a.name]));
  const hit = mechanicHits(timeline, death, FALL_MS).at(-1);
  if (!hit || !knockbacks.includes(names.get(hit.action) ?? '')) return null;
  const maxHp = timeline.players.find((p) => p.id === death.player)?.maxHp;
  const lethalAfter = timeline.damage.some(
    (h) => h.target === death.player && h.at >= hit.at && h.at <= death.at && (h.overkill > 0 || h.hp === 0),
  );
  if (!maxHp || !hit.hp || lethalAfter) return null;
  return { hit, afterMs: death.at - hit.at, left: hit.hp / maxHp };
}

// A death judged by the hit that knocked them out (fallAfter): its reason
// says so.
export function withFall(
  death: PlayedDeath,
  timeline: ReferencedTimeline,
  logged: TimelineDeath,
  knockbacks: readonly string[],
): PlayedDeath {
  const fall = death.cause !== 'unknown' && fallAfter(timeline, logged, knockbacks);
  if (!fall) return death;
  const left = Math.round(fall.left * 100);
  const after = (fall.afterMs / 1000).toFixed(1);
  return {
    ...death,
    reason: `${death.reason} They survived the hit itself (${left}% HP left) and died ${after} s later with no attacker in the log: knocked or fallen out of the arena.`,
  };
}

// Once a pull is lost, players leave the arena to restart it sooner: FFLogs
// logs them dying to the environment, with no attacker, one after another
// in the pull's last seconds (on wipes of every fight, 2026-12). The run of
// such deaths that ends the pull: the last within RESET_END_MS of its end,
// each within RESET_GAP_MS of the next (deaths to attacks in between don't
// break it), at least two. A fall the party played on after isn't in it.
const RESET_END_MS = 5_000;
const RESET_GAP_MS = 6_000;

export function resetDeaths(timeline: ReferencedTimeline): Set<TimelineDeath> {
  const run: TimelineDeath[] = [];
  // The first (latest) one must be within RESET_END_MS of the end.
  let next = timeline.durationMs - RESET_END_MS + RESET_GAP_MS;
  for (const death of [...timeline.deaths].sort((a, b) => b.at - a.at)) {
    if (!noAttacker(death)) continue;
    if (next - death.at > RESET_GAP_MS) break;
    run.push(death);
    next = death.at;
  }
  return new Set(run.length >= 2 ? run : []);
}

// A death with no hit to explain it: leaving the arena to restart a lost
// pull (resetDeaths), the environment's, or unknown, naming the last
// mechanic that hit them if there was one shortly before.
export function noHitDeath(timeline: ReferencedTimeline, death: TimelineDeath): PlayedDeath {
  const resets = resetDeaths(timeline);
  if (resets.has(death)) {
    const from = Math.min(...[...resets].map((d) => d.at));
    const reason = `They left the arena to restart the pull: ${resets.size} players died with no attacker in the log in its last ${Math.ceil((timeline.durationMs - from) / 1000)} s, as a party does once a pull is lost. Nobody's mistake.`;
    return { player: death.player, at: death.at, killedBy: null, cause: 'reset', blame: [], reason };
  }
  const names = new Map(timeline.actions.map((a) => [a.id, a.name]));
  const killedBy = death.action === null ? null : (names.get(death.action) ?? null);
  const last = mechanicHits(timeline, death, LAST_MS).at(-1);
  const lastName = last && names.get(last.action);
  const lastHit =
    lastName && last
      ? ` The last mechanic to hit them was ${lastName}, ${Math.round((death.at - last.at) / 1000)} s before.`
      : '';
  const reason =
    death.source === -1
      ? `Killed by the environment (a fall, or the floor): the log says no more.${lastHit}`
      : `The log doesn't say what killed them.${lastHit}`;
  return { player: death.player, at: death.at, killedBy, cause: 'unknown', blame: [], reason };
}
