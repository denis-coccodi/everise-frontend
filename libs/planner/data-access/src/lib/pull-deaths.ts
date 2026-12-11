import type { ActionCatalog, PullTimeline } from '@everise/core/api-types';
import type { ReferencedTimeline } from '@everise/planner/scheduler';
import { deathMap, guideOf } from './death-map';
import { KNOCKBACKS } from './fight-knockbacks';
import { strategyPartners } from './fight-strategy';
import type { WtfdigFight } from './fight-strategy.model';
import { playedDeaths } from './played-deaths';
import { clockSpots, clockVotes } from './played-deaths-clock';
import type { BlameRow, PlayedDeath, PullBlame, Spot, Spots } from './played-deaths.model';
import { autoSpots } from './played-deaths-spots';

// Each player's spot in a pull: the log's, by the strategy's clock spots where it has them, with the user's changes
// (`edits`, kept by report: a report's players keep their ids from pull to pull).
export function pullSpots(pull: PullTimeline, fight: WtfdigFight | null, strategy: string | null, edits: Spots): Spots {
  const clock = fight && strategy ? clockSpots(fight, strategy) : null;
  return { ...autoSpots(pull, clock ? clockVotes(pull, clock) : undefined), ...edits };
}

// A pull's deaths as the deaths section explains them (`playedDeaths`): by the chosen strategy's partners, the fight's
// knockbacks, and who was out of position at each death.
export function pullDeaths(
  pull: ReferencedTimeline,
  catalog: ActionCatalog,
  fight: WtfdigFight | null,
  strategy: string | null,
  spots: Spots,
): PlayedDeath[] {
  const partnersOf =
    fight && strategy
      ? (attack: string, spot: Spot, use?: number) => strategyPartners(fight, strategy, attack, spot, use)
      : undefined;
  const knockbacks = (fight && KNOCKBACKS[fight.key]) || [];
  const guide = (d: PlayedDeath) => (fight && strategy ? guideOf(fight, strategy, d, spots, pull) : null);
  const placingOf = (d: PlayedDeath) => deathMap(pull, d, guide(d), fight, strategy, spots);
  return playedDeaths(pull, catalog, spots, partnersOf, knockbacks, placingOf);
}

// A pull's part in the blame totals: its players, and whom its deaths blamed. A death in a wipe already under way
// repeats the blame of the one that started it, so it doesn't count (as in each pull's tally).
export function pullBlame(timeline: PullTimeline, deaths: PlayedDeath[]): PullBlame {
  return {
    players: timeline.players.map(({ id, name, job }) => ({ id, name, job })),
    blamed: deaths.filter((d) => d.cause !== 'cascade').flatMap((d) => d.blame),
  };
}

// How often each player was blamed over a fight's pulls, and how often per pull they were in: someone in ten pulls
// gathers more than someone in one. Most blamed per pull first, then most pulls.
export function blameTotals(pulls: PullBlame[]): BlameRow[] {
  const rows = new Map<number, BlameRow>();
  for (const { players, blamed } of pulls) {
    for (const p of players) {
      const row = rows.get(p.id) ?? { player: p.id, name: p.name, jobs: [], pulls: 0, blames: 0, perPull: 0 };
      row.pulls++;
      if (p.job && !row.jobs.includes(p.job)) row.jobs.push(p.job);
      rows.set(p.id, row);
    }
    for (const id of blamed) {
      const row = rows.get(id);
      if (row) row.blames++;
    }
  }
  return [...rows.values()]
    .map((r) => ({ ...r, perPull: r.pulls ? r.blames / r.pulls : 0 }))
    .sort((a, b) => b.perPull - a.perPull || b.pulls - a.pulls || a.name.localeCompare(b.name));
}
