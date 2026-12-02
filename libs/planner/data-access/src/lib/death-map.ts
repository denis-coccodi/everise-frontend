import type { PullTimeline } from '@everise/core/api-types';
import { NEW_NORTH } from './fight-north';
import { spotDirections } from './fight-strategy';
import type { WtfdigFight } from './fight-strategy.model';
import { outOfPosition } from './played-deaths-position';
import { snapshotAt } from './played-deaths-snapshot';
import type { DeathMap, PlayedDeath, Spots } from './played-deaths.model';

// A death's map (snapshotAt: where everyone stood when its hit landed, turned
// to its mechanic's new north where the fight has one, NEW_NORTH) and who
// wasn't where the strategy's picture puts their spot then (outOfPosition):
// only for a mechanic the picture marks spots for, and one with a new north
// only when the map could be turned to it. Null when the log places nobody.
export function deathMap(
  timeline: PullTimeline,
  death: PlayedDeath,
  mechanic: string | null,
  fight: WtfdigFight | null,
  strategy: string | null,
  spots: Spots,
): DeathMap | null {
  const north = (fight && mechanic && NEW_NORTH[fight.key]?.[mechanic]) || null;
  const snapshot = snapshotAt(timeline, death.hitAt ?? death.at, north);
  if (!snapshot) return null;
  const directions =
    fight && strategy && mechanic && (!north || snapshot.north) ? spotDirections(fight, strategy, mechanic) : null;
  const placing = directions ? outOfPosition(snapshot, directions, spots) : null;
  return { snapshot, placing };
}

// The players out of position on a death's map, in words: "Naoh Draven (DNC,
// R2) at 6 o'clock, where the strategy puts R2 at 10 (clock from the new
// north)."
export function placingText(map: DeathMap, nameOf: (id: number) => string, spots: Spots): string {
  const each = (map.placing?.off ?? []).map(
    (o) => `${nameOf(o.id)} at ${o.at} o'clock, where the strategy puts ${spots[o.id]} at ${o.want}`,
  );
  return `${each.join('; ')}${map.snapshot.north ? ' (clock from the new north)' : ''}.`;
}
