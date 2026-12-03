import type { PullTimeline } from '@everise/core/api-types';
import { TANK_TETHERS } from './fight-tank-tethers';
import type { PlayedDeath } from './played-deaths.model';

// A non-tank killed by a tether the tanks should have taken over
// (TANK_TETHERS): on the tanks alive then; a tank already dead passes on
// their own death's blame. Null for any other death.
export function tankTetherDeath(
  timeline: PullTimeline,
  player: number,
  name: string,
  attack: string,
  alive: number[],
  list: (ids: number[]) => string,
): Pick<PlayedDeath, 'cause' | 'blame' | 'inheritsFrom' | 'reason'> | null {
  if (!TANK_TETHERS.includes(name)) return null;
  const tanks = timeline.players.filter((p) => p.role === 'tank').map((p) => p.id);
  if (tanks.includes(player)) return null;
  const up = tanks.filter((t) => alive.includes(t));
  const gone = tanks.filter((t) => !alive.includes(t));
  const dead = gone.length ? ` (${list(gone)} ${gone.length === 1 ? 'was' : 'were'} already dead)` : '';
  return {
    cause: 'missedShare',
    blame: up,
    inheritsFrom: gone,
    reason: `${attack} is a tank buster tethered to non-tanks for the tanks to take over: it reached them instead, so it's on ${up.length ? list(up) : 'the tanks'}${dead}.`,
  };
}
