import type { PullTimeline } from '@everise/core/api-types';
import { PASSED_TETHERS } from './fight-passed-tethers';
import { TANK_TETHERS } from './fight-tank-tethers';
import type { PlayedDeath } from './played-deaths.model';

// A passed tether reaches its next holder this soon after the death (1 to
// 4 s on M7S's logs)...
const PASS_MS = 5_000;
// ...and its statuses follow each other this closely while it's held (a
// new level as it's stretched).
const HELD_GAP_MS = 2_000;

// A player killed by a tether (PASSED_TETHERS) they got because the one
// holding it died: blamed as that death. Null for any other death.
export function passedTetherDeath(
  timeline: PullTimeline,
  player: number,
  hitAt: number,
  attack: string,
  who: (id: number) => string,
): Pick<PlayedDeath, 'cause' | 'blame' | 'inheritsFrom' | 'reason'> | null {
  const tether = new Set(timeline.statuses.filter((s) => PASSED_TETHERS.includes(s.name)).map((s) => s.id));
  if (!tether.size) return null;
  const held = (id: number) => timeline.auras.filter((a) => a.target === id && tether.has(a.status));
  // When they picked it up: back through their tether's statuses from the hit.
  const mine = held(player)
    .filter((a) => a.from <= hitAt)
    .sort((a, b) => b.from - a.from);
  if (!mine.length || mine[0].to < hitAt - HELD_GAP_MS) return null;
  let got = mine[0].from;
  for (const a of mine.slice(1)) {
    if (a.to < got - HELD_GAP_MS) break;
    got = Math.min(got, a.from);
  }
  const holder = timeline.deaths
    .filter((d) => d.player !== player && d.at <= got && got - d.at <= PASS_MS)
    .filter((d) => held(d.player).some((a) => a.from <= d.at && a.to >= d.at - HELD_GAP_MS))
    .sort((a, b) => a.at - b.at)
    .at(-1);
  if (!holder) return null;
  return {
    cause: 'earlierMistake',
    blame: [],
    inheritsFrom: [holder.player],
    reason: `${attack} is a tether that passes on when its holder dies: it reached them when ${who(holder.player)}, who held it, died.`,
  };
}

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
