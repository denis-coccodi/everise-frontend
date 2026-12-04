import type { PullTimeline } from '@everise/core/api-types';
import { TILE_SPREADS } from './fight-tile-spreads';
import type { PlayedDeath } from './played-deaths.model';

// Hits of one attack this close together are one use of it.
const SAME_USE_MS = 1_000;
// A tile spread hit far beyond the use's smallest one reached the tiles.
const ON_TILES = 10;

// A player killed by a TILE_SPREADS spread that reached the tiles they stood
// on (far more than the use's smallest hit): nobody blamed, as the log
// can't tell whose spread it was. Null for any other death.
export function tileSpreadDeath(
  timeline: PullTimeline,
  player: number,
  hit: { at: number; name: string },
  attack: string,
): Pick<PlayedDeath, 'cause' | 'blame' | 'reason'> | null {
  if (!TILE_SPREADS.includes(hit.name)) return null;
  const actions = new Set(timeline.actions.filter((a) => a.name === hit.name).map((a) => a.id));
  const use = timeline.damage.filter((h) => !h.tick && actions.has(h.action) && Math.abs(h.at - hit.at) <= SAME_USE_MS);
  const amount = (h: (typeof use)[number]) => h.unmitigated ?? h.amount;
  const smallest = Math.min(...use.map(amount));
  const theirs = Math.max(...use.filter((h) => h.target === player).map(amount));
  if (!use.length || !(smallest > 0) || theirs < ON_TILES * smallest) return null;
  return {
    cause: 'failed',
    blame: [],
    reason: `${attack} is spread on some players, whose AoEs must stay off the tiles the others stand on: one reached the tiles they stood on, which hits everyone there for far more than the spread does. The log doesn't show the tiles, so it can't tell whose spread it was.`,
  };
}
