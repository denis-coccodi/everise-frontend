import type { Spot, Spots } from '@everise/planner/data-access';

// The spots a player changed for a report's party, as the browser keeps
// them: by report, since a report's ids for its players never change.
const key = (code: string) => `planner.spots.${code}`;

export function readSpots(code: string | undefined): Spots {
  if (!code) return {};
  try {
    const kept = JSON.parse(localStorage.getItem(key(code)) ?? '{}') as Record<string, Spot>;
    return Object.fromEntries(Object.entries(kept).map(([id, spot]) => [Number(id), spot]));
  } catch {
    return {};
  }
}

export function saveSpots(code: string | undefined, spots: Spots) {
  if (!code) return;
  try {
    if (Object.keys(spots).length) localStorage.setItem(key(code), JSON.stringify(spots));
    else localStorage.removeItem(key(code));
  } catch {
    // Not kept (a private window): the log's spots come back next time.
  }
}
