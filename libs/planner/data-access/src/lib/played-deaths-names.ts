import type { PullTimeline } from '@everise/core/api-types';
import type { Spots } from './played-deaths.model';

// Players as the deaths section names them, "Jeros Triskel (PCT, R1)", and a
// list of them as "A, B and C" (not by commas alone).
export function playerNames(timeline: PullTimeline, spots: Spots) {
  const players = new Map(timeline.players.map((p) => [p.id, p]));
  const who = (id: number | null) => {
    const p = id === null ? undefined : players.get(id);
    const about = [p?.job, id === null ? null : spots[id]].filter(Boolean).join(', ');
    return p ? `${p.name}${about ? ` (${about})` : ''}` : 'someone';
  };
  const list = (ids: number[]) => {
    const names = ids.map(who);
    return names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : (names[0] ?? '');
  };
  return { who, list };
}
