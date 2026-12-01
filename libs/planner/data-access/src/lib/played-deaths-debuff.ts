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
