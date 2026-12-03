import type { PullTimeline } from '@everise/core/api-types';
import { CURSE_EXPLOSIONS } from './fight-curse-explosions';
import type { PlayedDeath } from './played-deaths.model';
import { pullClock } from './pull-time';

// The explosions that hit them this long before the killing hit count...
const CAUGHT_WITHIN_MS = 5_000;
// ...each one placed by the Vulnerability Up it put on them, which the log
// starts this long before the hit lands (the damage comes about 0.5 s late)...
const VULN_BEFORE_MS = 1_000;
// ...and set off by the player whose curse ended this long before that (a
// server tick, about 90 ms: one ending as it starts is the next explosion's).
const CURSE_AFTER_MS = 50;
const CURSE_BEFORE_MS = 300;

// A player killed by an explosion (CURSE_EXPLOSIONS) after another player's
// curse went off next to them, then or in the seconds before: on the
// players whose explosions caught them. Null for any other death, when
// only their own explosion hit them, or when the killing one was no
// player's (an add's).
export function curseExplosionDeath(
  timeline: PullTimeline,
  player: number,
  hit: { at: number; name: string },
  attack: string,
  list: (ids: number[]) => string,
): Pick<PlayedDeath, 'cause' | 'blame' | 'reason'> | null {
  const rule = CURSE_EXPLOSIONS.find((r) => r.attack === hit.name);
  if (!rule) return null;
  const action = new Set(timeline.actions.filter((a) => a.name === rule.attack).map((a) => a.id));
  const curse = new Set(timeline.statuses.filter((s) => s.name === rule.curse).map((s) => s.id));
  const vulnerability = new Set(timeline.statuses.filter((s) => s.name.endsWith('Vulnerability Up')).map((s) => s.id));
  // Who set off the explosion behind a hit on them: none when it isn't a player's.
  const exploderOf = (at: number): number | null => {
    const from = timeline.auras
      .filter(
        (a) => a.target === player && vulnerability.has(a.status) && a.from <= at && at - a.from <= VULN_BEFORE_MS,
      )
      .sort((a, b) => b.from - a.from)
      .at(0)?.from;
    if (from === undefined) return null;
    const ended = timeline.auras
      .filter((a) => curse.has(a.status) && from - a.to >= CURSE_AFTER_MS && from - a.to <= CURSE_BEFORE_MS)
      .sort((a, b) => b.to - a.to);
    return ended.at(0)?.target ?? null;
  };
  // Killed by an add's explosion (M9S's bats): not this rule's.
  if (exploderOf(hit.at) === null) return null;
  const caught = timeline.damage
    .filter((h) => h.target === player && action.has(h.action) && h.at <= hit.at && hit.at - h.at <= CAUGHT_WITHIN_MS)
    .map((h) => ({ at: h.at, by: exploderOf(h.at) }))
    .filter((c): c is { at: number; by: number } => c.by !== null && c.by !== player);
  if (!caught.length) return null;
  const blame = [...new Set(caught.map((c) => c.by))];
  const killing = caught.some((c) => c.at === hit.at);
  const when = caught.map((c) => pullClock(c.at)).join(' and ');
  return {
    cause: killing ? 'failed' : 'earlierMistake',
    blame,
    reason: `${attack} is the explosion of ${rule.curse} on each player, which hits everyone near them: ${list(blame)}'s caught them (at ${when})${killing ? '' : ', leaving them too low for the next one'}, so it's on ${blame.length === 1 ? 'them' : 'those players'}.`,
  };
}
