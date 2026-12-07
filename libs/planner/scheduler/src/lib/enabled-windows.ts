import { ActionCatalog, PullTimeline } from '@everise/core/api-types';
import { burstWindows } from './burst-windows';
import { KARDIA, SOTERIA } from './heal-tools';
import type { PlannedUse } from './plan.model';

// Heals a DPS can only use under a status their burst grants, by action: Lux Solaris under Refulgent Lux (30s from
// Summon Solar Bahamut), Star Prism under Starstruck (20s from Starry Muse). Up to a player's start (all of the pull for
// one not planned from a wipe point), the windows come from the statuses in the pull, each its full length from when it
// was granted (the pull's ends when it's spent). Past a wipe point, where nothing was played, from their raid buff each
// time it comes again (`upkeepCasts`), as their rotation has it: Solar Bahamut just before Searing Light (1s before in
// the logs), Starry Muse itself; the action that grants it is shown with the heal (`enablerUses`). Each heal spends its
// status, so once a window: its recast at least `ONCE_MS` (the windows come every two minutes).
const ONLY_UNDER: Record<number, { status: number; ms: number; by: number; with: number; offsetMs: number }> = {
  36997: { status: 3874, ms: 30_000, by: 36992, with: 25801, offsetMs: -1_000 }, // Lux Solaris
  34681: { status: 3681, ms: 20_000, by: 34675, with: 34675, offsetMs: 0 }, // Star Prism
};

// Kept out of the start of each of the party's burst windows: Improvised Finish, whose dance stops the dancer's damage
// (2% of the logs' uses in the first 20s of a window, against 17% of the time; most finish right away, so 4s before too).
const OUT_OF_BURST: Record<number, { beforeMs: number; afterMs: number }> = {
  25789: { beforeMs: 4_000, afterMs: 20_000 },
};

// Kardion, the status a sage's Kardia puts on its target.
const KARDION = 2605;

type Span = { from: number; to: number };
const ONCE_MS = 100_000;

// The tools with who has the sage's Kardion, for Soteria and Kardia.
export function withKardion<T extends { player: number; action: number }>(timeline: PullTimeline, tools: T[]): T[] {
  return tools.map((t) =>
    t.action === SOTERIA || t.action === KARDIA
      ? {
          ...t,
          kardion: timeline.auras
            .filter((a) => a.status === KARDION && a.source === t.player)
            .map((a) => ({ from: a.from, to: a.to, player: a.target })),
        }
      : t,
  );
}

// When each of a player's burst heals can be used (`ONLY_UNDER`), `late` having when each player planned from a wipe
// point starts.
function windowsOf(timeline: PullTimeline, player: number, action: number, late: Map<number, number>): Span[] {
  const only = ONLY_UNDER[action];
  const start = late.get(player) ?? Infinity;
  const logged = timeline.auras
    .filter((a) => a.status === only.status && a.target === player && a.from < start)
    .map((a) => ({ from: a.from, to: a.from + only.ms }));
  const again = timeline.playerCasts
    .filter((c) => c.source === player && c.action === only.with && c.at + only.offsetMs >= start)
    .map((c) => ({ from: c.at + only.offsetMs, to: c.at + only.offsetMs + only.ms }));
  return [...logged, ...again].sort((a, b) => a.from - b.from);
}

// The tools with the time outside those windows away (and Improvised Finish's at the start of each burst window), and
// Kardion's holder.
export function withEnablerWindows<T extends { player: number; action: number; away?: Span[]; recastMs?: number }>(
  timeline: PullTimeline,
  tools: T[],
  late = new Map<number, number>(),
): T[] {
  const bursts = tools.some((t) => OUT_OF_BURST[t.action]) ? burstWindows(timeline) : [];
  return withKardion(timeline, tools).map((t) => {
    const out = OUT_OF_BURST[t.action];
    if (out && bursts.length)
      return {
        ...t,
        away: [...(t.away ?? []), ...bursts.map((w) => ({ from: w - out.beforeMs, to: w + out.afterMs }))],
      };
    if (!ONLY_UNDER[t.action]) return t;
    const away: Span[] = [];
    let from = -Infinity;
    for (const w of windowsOf(timeline, t.player, t.action, late)) {
      if (w.from > from) away.push({ from, to: w.from });
      from = Math.max(from, w.to);
    }
    away.push({ from, to: Infinity });
    const once = t.recastMs === undefined ? {} : { recastMs: Math.max(t.recastMs, ONCE_MS) };
    return { ...t, ...once, away: [...(t.away ?? []), ...away] };
  });
}

// The action that grants each burst heal the plan has a player use past their wipe point (`late`), shown with it at
// the start of its window (once a window): nothing of theirs was played there to grant it. Not marked `burst`: the
// as-played column would hide their played ones.
export function enablerUses(
  timeline: PullTimeline,
  catalog: ActionCatalog,
  uses: PlannedUse[],
  late: Map<number, number>,
): PlannedUse[] {
  const names = new Map(catalog.actions.map((a) => [a.id, a.name]));
  const shown = new Map<string, PlannedUse>();
  for (const u of uses) {
    const only = ONLY_UNDER[u.action];
    const start = late.get(u.player);
    if (!only || start === undefined || u.at < start || u.played) continue;
    const w = windowsOf(timeline, u.player, u.action, late).find(
      (s) => s.from >= start && s.from <= u.at && u.at <= s.to,
    );
    if (!w) continue;
    const at = Math.max(w.from, start);
    shown.set(`${u.player}:${only.by}:${at}`, {
      player: u.player,
      action: only.by,
      name: names.get(only.by) ?? '',
      at,
      target: null,
      covers: [],
    });
  }
  return [...shown.values()];
}
