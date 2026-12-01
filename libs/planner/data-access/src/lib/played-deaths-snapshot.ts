import type { PullTimeline } from '@everise/core/api-types';
import type { PullSnapshot } from './played-deaths.model';

// A player's position counts for the moment when one of their hits is this close to it.
const NEAR_MS = 5_000;
// Room around the area players stood in, in yalms.
const MARGIN = 3;

// Where everyone stood at `at` (a death), as the log has it: positions come
// with the hits players take, so each one is their hit closest to that
// moment, if one is within `NEAR_MS`. Null when the log has no positions.
export function snapshotAt(timeline: PullTimeline, at: number): PullSnapshot | null {
  const placed = timeline.damage.filter((h) => h.position);
  if (!placed.length) return null;
  const xs = placed.map((h) => h.position!.x);
  const ys = placed.map((h) => h.position!.y);
  const players: PullSnapshot['players'] = [];
  for (const p of timeline.players) {
    let best: (typeof placed)[number] | undefined;
    for (const h of placed) {
      if (h.target !== p.id || Math.abs(h.at - at) > NEAR_MS) continue;
      if (!best || Math.abs(h.at - at) < Math.abs(best.at - at)) best = h;
    }
    if (best) players.push({ id: p.id, x: best.position!.x, y: best.position!.y });
  }
  return {
    at,
    bounds: {
      minX: Math.min(...xs) - MARGIN,
      maxX: Math.max(...xs) + MARGIN,
      minY: Math.min(...ys) - MARGIN,
      maxY: Math.max(...ys) + MARGIN,
    },
    players,
  };
}
