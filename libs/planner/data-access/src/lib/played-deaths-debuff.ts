import type { TimelineHit } from '@everise/core/api-types';
import type { ReferencedTimeline } from '@everise/planner/scheduler';

// The log names damage from a debuff after the debuff, its id this far past
// the status's (Enuo's Chains of Condemnation: status 4562, damage 1004562).
const DEBUFF_DAMAGE = 1_000_000;
// The boss's cast that put a debuff on is this close to when it began...
const AT_ONCE_MS = 500;
// ...or, failing one, the last in this long before it.
const CAST_WITHIN_MS = 10_000;

// For damage from a debuff on the player: the name of the boss's cast that
// put it on them (the mechanic it belongs to: Meltdown for Chains of
// Condemnation), so a death to a debuff is placed in its mechanic. Null for
// any other hit, or when the log has no such cast.
export function debuffFrom(timeline: ReferencedTimeline, hit: TimelineHit): string | null {
  if (hit.action < DEBUFF_DAMAGE) return null;
  const status = hit.action - DEBUFF_DAMAGE;
  const aura = timeline.auras
    .filter((a) => a.status === status && a.target === hit.target && a.from <= hit.at)
    .sort((a, b) => a.from - b.from)
    .at(-1);
  if (!aura) return null;
  const before = timeline.enemyCasts
    .filter((c) => c.at <= aura.from + AT_ONCE_MS && aura.from - c.at <= CAST_WITHIN_MS)
    .sort((a, b) => a.at - b.at);
  const bySource = before.filter((c) => c.source === aura.source);
  const casts = bySource.length ? bySource : before;
  const cast = casts.find((c) => Math.abs(c.at - aura.from) <= AT_ONCE_MS) ?? casts.at(-1);
  return cast ? (timeline.actions.find((a) => a.id === cast.action)?.name ?? null) : null;
}

// A debuff put on at least this many players at once is the party's.
const ON_PARTY = 4;
// Put on within this long of each other: one application.
const APPLIED_TOGETHER_MS = 1_000;

// Whether a debuff hurts by what players do while it's on (Pyretic-style:
// Chains of Condemnation hurts only whoever moves): put on the party at
// once, its damage reached fewer than half of them, most times. Read from
// the kills loaded to complete the pull, else the pull.
export function hurtsByActing(timeline: ReferencedTimeline, status: number): boolean {
  let times = 0;
  let few = 0;
  for (const t of timeline.clears?.length ? timeline.clears : [timeline]) {
    const auras = t.auras.filter((a) => a.status === status).sort((a, b) => a.from - b.from);
    const sets: (typeof auras)[] = [];
    for (const a of auras) {
      const last = sets.at(-1);
      if (last && a.from - last[0].from <= APPLIED_TOGETHER_MS) last.push(a);
      else sets.push([a]);
    }
    for (const set of sets.filter((s) => new Set(s.map((a) => a.target)).size >= ON_PARTY)) {
      const on = new Set(set.map((a) => a.target));
      const hurt = new Set(
        t.damage
          .filter(
            (h) =>
              h.action === DEBUFF_DAMAGE + status &&
              set.some((a) => a.target === h.target && h.at >= a.from && h.at <= a.to + APPLIED_TOGETHER_MS),
          )
          .map((h) => h.target),
      );
      times++;
      if (hurt.size * 2 < on.size) few++;
    }
  }
  return times > 0 && few * 2 > times;
}

// The damage a player took in the `withinMs` up to `at` from a
// Pyretic-style debuff (hurtsByActing): its name, how many hits and how
// much. Null when none.
export function actingDamage(
  timeline: ReferencedTimeline,
  player: number,
  at: number,
  withinMs: number,
): { name: string; times: number; amount: number } | null {
  const hits = timeline.damage.filter(
    (h) => h.target === player && h.action >= DEBUFF_DAMAGE && h.at <= at && at - h.at <= withinMs,
  );
  const status = hits.find((h) => hurtsByActing(timeline, h.action - DEBUFF_DAMAGE))?.action;
  if (status === undefined) return null;
  const theirs = hits.filter((h) => h.action === status);
  const name = timeline.actions.find((a) => a.id === status)?.name ?? 'a debuff';
  return { name, times: theirs.length, amount: theirs.reduce((sum, h) => sum + h.amount, 0) };
}
