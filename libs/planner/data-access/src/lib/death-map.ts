import type { PullTimeline } from '@everise/core/api-types';
import { NEW_NORTH } from './fight-north';
import { ORB_RULES } from './fight-orbs';
import { TOWER_RULES } from './fight-towers';
import { towerPlace, towerSoaks } from './played-deaths-towers';
import { orbPops } from './played-deaths-orbs';
import { castsBefore, deathGuide, spotDirections, spotWords } from './fight-strategy';
import type { DeathGuide, WtfdigFight } from './fight-strategy.model';
import { outOfPosition } from './played-deaths-position';
import { snapshotAt } from './played-deaths-snapshot';
import type { DeathMap, OrbPops, PlayedDeath, Spot, Spots, TowerPlace, TowerSoaks } from './played-deaths.model';

// What the strategy says of the mechanic a death belongs to: its attack's
// (which time it came, and which casts came before it in `timeline`, for an
// attack that belongs to several), else (a debuff's damage) the mechanic that
// put the debuff on.
export function guideOf(
  fight: WtfdigFight,
  strategy: string,
  death: PlayedDeath,
  spots: Spots,
  timeline?: PullTimeline,
): DeathGuide | null {
  const spot = spots[death.player];
  const before = timeline && castsBefore(timeline, death.hitAt ?? death.at);
  return (
    (death.killedBy && deathGuide(fight, strategy, death.killedBy, spot, death.use, before)) ||
    (death.debuffFrom && deathGuide(fight, strategy, death.debuffFrom, spot, undefined, before)) ||
    null
  );
}

// A fight's table entry for a mechanic: by "Phase / Mechanic", else its name.
const byMechanic = <T>(table: Record<string, T> | undefined, guide: DeathGuide | null) =>
  guide ? (table?.[`${guide.phase} / ${guide.mechanic}`] ?? table?.[guide.mechanic]) : undefined;

// A death's map (snapshotAt: where everyone stood when its hit landed, turned
// to its mechanic's new north where the fight has one, NEW_NORTH) and who
// wasn't where the strategy's picture puts their spot then (outOfPosition):
// only for a mechanic the picture marks spots for, and one with a new north
// only when the map could be turned to it. Null when the log places nobody.
export function deathMap(
  timeline: PullTimeline,
  death: PlayedDeath,
  guide: DeathGuide | null,
  fight: WtfdigFight | null,
  strategy: string | null,
  spots: Spots,
): DeathMap | null {
  const mechanic = guide?.mechanic ?? null;
  const north = (fight && byMechanic(NEW_NORTH[fight.key], guide)) || null;
  const snapshot = snapshotAt(timeline, death.hitAt ?? death.at, north);
  if (!snapshot) return null;
  // Orbs that move every pull: judged by the orb each pair popped instead.
  const rule = fight && ORB_RULES[fight.key];
  const orbs = rule && mechanic === rule.mechanic ? orbPops(timeline, death.hitAt ?? death.at, spots, rule) : null;
  // Towers each player takes, by the strategy's words for their spot.
  const towers = fight && strategy && guide ? soaksOf(timeline, death, guide, fight, strategy, spots) : null;
  const directions =
    !orbs && !towers && fight && strategy && mechanic && (!north || snapshot.north)
      ? spotDirections(fight, strategy, mechanic, guide?.phase)
      : null;
  const placing = directions ? outOfPosition(snapshot, directions, spots) : null;
  return { snapshot, placing, orbs, towers, directions };
}

// The towers of a death's mechanic, when the fight has a rule for it.
function soaksOf(
  timeline: PullTimeline,
  death: PlayedDeath,
  guide: DeathGuide,
  fight: WtfdigFight,
  strategy: string,
  spots: Spots,
): TowerSoaks | null {
  const rule = TOWER_RULES[fight.key];
  if (!rule || ![`${guide.phase} / ${guide.mechanic}`, guide.mechanic].includes(rule.mechanic)) return null;
  const places: Partial<Record<Spot, TowerPlace>> = {};
  for (const [spot, words] of Object.entries(spotWords(fight, strategy, guide.mechanic, guide.phase))) {
    const place = towerPlace(words!);
    if (place) places[spot as Spot] = place;
  }
  return towerSoaks(timeline, death.hitAt ?? death.at, spots, rule, places);
}

// The ordinal of a number ("2nd").
const ordinal = (n: number) => `${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`;

// The players out of position on a death's map, in words: "Naoh Draven (DNC,
// R2) at 6 o'clock, where the strategy puts R2 at 10 (clock from the new
// north)."
export function placingText(map: DeathMap, nameOf: (id: number) => string, spots: Spots): string {
  if (map.orbs) return orbsText(map.orbs, nameOf, spots);
  if (map.towers) {
    const each = map.towers.off.map(
      (o) => `${nameOf(o.id)} ${o.took ? `took ${o.took}` : 'took no tower'}, where ${spots[o.id]} takes ${o.want}`,
    );
    return `${each.join('; ')}.`;
  }
  if (map.placing?.stacks) {
    const off = map.placing.off.map(
      (o) => `${nameOf(o.id)} stood in the other stack, not the one the strategy puts ${spots[o.id]} in`,
    );
    return `${off.join('; ')}.`;
  }
  const each = (map.placing?.off ?? []).map(
    (o) => `${nameOf(o.id)} at ${o.at} o'clock, where the strategy puts ${spots[o.id]} at ${o.want}`,
  );
  return `${each.join('; ')}${map.snapshot.north ? ' (clock from the new north)' : ''}.`;
}

// Who didn't pop their own orb, in words: "In the yellow set, Naoh Draven
// (DNC, R2) popped the melee's orb (2nd clockwise from the tanks'), where R2
// pops the ranged's (3rd)."
function orbsText(orbs: OrbPops, nameOf: (id: number) => string, spots: Spots): string {
  const rule = Object.values(ORB_RULES).find((r) => r.sets.includes(orbs.set ?? '')) ?? null;
  const whose = (orb: number) => (orb === 0 ? 'tanks' : (rule?.order[orb - 1]?.toLowerCase() ?? 'other'));
  const each = orbs.off.map((o) => {
    const did =
      o.popped === null
        ? 'popped no orb'
        : o.popped === 0
          ? "popped the tanks' orb"
          : `popped the ${whose(o.popped)}'s orb (${ordinal(o.popped)} clockwise from the tanks')`;
    const theirs = o.want === 0 ? "the tanks' orb" : `the ${whose(o.want)}'s (${ordinal(o.want)})`;
    return `${nameOf(o.id)} ${did}, where ${spots[o.id]} pops ${theirs}`;
  });
  return `${orbs.set ? `In the ${orbs.set} set, ` : ''}${each.join('; ')}.`;
}
