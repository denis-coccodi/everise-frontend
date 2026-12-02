import type { TimelineHit } from '@everise/core/api-types';
import type { ReferencedTimeline } from '@everise/planner/scheduler';
import { groupsByPosition, lightParty } from './played-deaths-spots';
import type { Spots } from './played-deaths.model';

// Who was missing from a shared hit, for playedDeaths: the strategy's
// partners, or a light-party stack's members.

// A partner's hit this close to the player's own: they took it together
// (orbs popped one pair after the other land a second apart).
const WITH_PARTNER_MS = 500;

// The player's partners (by the strategy) not hit by `name` with them:
// those alive then, and those already dead. When it landed as several groups
// at once (two light-party stacks, told apart by where they stood), a
// partner hit in another group wasn't with them.
export function partnersAway(
  timeline: ReferencedTimeline,
  hit: TimelineHit,
  name: string,
  partners: number[],
  alive: number[],
): { absent: number[]; gone: number[] } {
  const names = new Map(timeline.actions.map((a) => [a.id, a.name]));
  const near = timeline.damage.filter(
    (h) => !h.tick && names.get(h.action) === name && Math.abs(h.at - hit.at) <= WITH_PARTNER_MS,
  );
  const groups = near.every((h) => h.position) ? groupsByPosition(near) : [];
  const mine = groups.length >= 2 ? groups.find((g) => g.includes(hit.target)) : undefined;
  const withThem = (id: number) => near.some((h) => h.target === id) && (!mine || mine.includes(id));
  const away = partners.filter((p) => !withThem(p));
  return { absent: away.filter((p) => alive.includes(p)), gone: away.filter((p) => !alive.includes(p)) };
}

// When a hit landed as two stacks (where they stood tells them apart), the
// player's stack and the light party it belongs to (the one most of it is
// from), with that party's alive members who weren't in it: in the other
// stack, or in neither, and who stood in it from the other party. Null when
// it didn't, or nobody was missing.
export function shortStack(
  useHits: TimelineHit[],
  alive: number[],
  spots: Spots,
  player: number,
): { party: 1 | 2; size: number; away: number[]; inOther: number[]; inNone: number[]; intruders: number[] } | null {
  const stacks = groupsByPosition(useHits).filter((g) => g.some((p) => alive.includes(p)));
  const mine = stacks.length >= 2 ? stacks.find((g) => g.includes(player)) : undefined;
  if (!mine) return null;
  const partyOf = (id: number) => (spots[id] ? lightParty(spots[id]) : null);
  const ones = mine.filter((id) => partyOf(id) === 1).length;
  const twos = mine.filter((id) => partyOf(id) === 2).length;
  const party = ones === twos ? (partyOf(player) ?? 1) : ones > twos ? 1 : 2;
  const away = alive.filter((id) => partyOf(id) === party && !mine.includes(id));
  if (!away.length) return null;
  const inOther = away.filter((id) => stacks.some((g) => g !== mine && g.includes(id)));
  return {
    party,
    size: mine.length,
    away,
    inOther,
    inNone: away.filter((id) => !inOther.includes(id)),
    intruders: mine.filter((id) => partyOf(id) !== null && partyOf(id) !== party),
  };
}
