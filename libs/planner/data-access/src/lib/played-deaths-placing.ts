import { placingText } from './death-map';
import type { DeathMap, PlayedDeath, Spots } from './played-deaths.model';
import { lightParty } from './played-deaths-spots';

// A death's blame with who was out of position when its hit landed
// (deathMap): when the player who died wasn't where the strategy puts them,
// it's theirs (with any already blamed who were off too); when they were,
// it goes to the players off whose place was with them (the orb partner who
// popped another, or none; a member of their light party in the other
// stack). Otherwise, or for an enrage or a death the log can't explain, as
// it was, and when it's the same blame, the reason too.
export function blameByPlacing(
  death: PlayedDeath,
  map: DeathMap | null | undefined,
  spots: Spots,
  nameOf: (id: number) => string,
): PlayedDeath {
  const judged = map?.orbs ?? map?.towers ?? map?.placing;
  if (!map || !judged || death.cause === 'wipe' || death.cause === 'unknown') return death;
  const off = judged.off.map((o) => o.id);
  const me = death.player;
  const theirs = (ids: number[]) => {
    const keep = (o: { id: number }) => ids.includes(o.id);
    const only: DeathMap = {
      ...map,
      orbs: map.orbs && { ...map.orbs, off: map.orbs.off.filter(keep) },
      towers: map.towers && { off: map.towers.off.filter(keep) },
      placing: map.placing && { ...map.placing, off: map.placing.off.filter(keep) },
    };
    return placingText(only, nameOf, spots);
  };
  if (off.includes(me)) {
    const blame = [me, ...death.blame.filter((p) => p !== me && off.includes(p))];
    // Their partners missing from where they were isn't the partners' doing.
    const reason =
      death.cause === 'missedShare'
        ? `${theirs(blame)} That's not their place by the strategy, so they took it without their partners.`
        : `${death.reason} By the strategy, they weren't in their place: ${theirs(blame)}`;
    return { ...death, cause: 'failed', blame, inheritsFrom: undefined, reason };
  }
  const mine = map.orbs?.want[me];
  const spot = spots[me];
  // Towers: whoever left theirs empty or took another's, for every death in that set.
  const related = map.towers
    ? off
    : map.orbs
      ? map.orbs.off.filter((o) => mine !== undefined && o.want === mine).map((o) => o.id)
      : map.placing?.stacks && spot
        ? off.filter((p) => spots[p] && lightParty(spots[p]!) === lightParty(spot))
        : [];
  const same = related.length === death.blame.length && related.every((p) => death.blame.includes(p));
  if (!related.length || same) return death;
  return {
    ...death,
    cause: 'missedShare',
    blame: related,
    reason: `${death.reason} By the strategy, the ones whose place was with them weren't: ${theirs(related)}`,
  };
}
