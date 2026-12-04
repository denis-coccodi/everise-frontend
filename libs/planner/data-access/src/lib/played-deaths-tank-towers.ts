import type { PullTimeline } from '@everise/core/api-types';
import { TANK_TOWERS } from './fight-tank-towers';
import type { PlayedDeath } from './played-deaths.model';
import { pullClock } from './pull-time';

// Hits this close together are one hit of the tower.
const SAME_USE_MS = 1_000;
// Hits of the tower this close one after another are one run of it.
const RUN_GAP_MS = 8_000;

type Blamed = Pick<PlayedDeath, 'cause' | 'blame' | 'inheritsFrom' | 'reason'>;
type Use = { at: number; missed: boolean; takers: Set<number> };

// A player killed by a TANK_TOWERS tower's missed hit, or by the tower
// itself after one was missed in that run: the miss is on the tank whose
// turn it was (the tank who didn't take the hit before; a dead one passes
// their own death on); a player who filled in after it is blamed on nobody
// (a snowball death), naming the miss. Null for any other death, or when
// the turn can't be told.
export function tankTowerDeath(
  timeline: PullTimeline,
  player: number,
  hit: { at: number; name: string },
  attack: string,
  who: (id: number) => string,
): Blamed | null {
  const rule = TANK_TOWERS.find((r) => r.tower === hit.name || r.missed === hit.name);
  if (!rule) return null;
  const names = new Map(timeline.actions.map((a) => [a.id, a.name]));
  const tanks = timeline.players.filter((p) => p.role === 'tank').map((p) => p.id);
  const uses: Use[] = [];
  const hits = timeline.damage
    .filter((h) => !h.tick && [rule.tower, rule.missed].includes(names.get(h.action) ?? ''))
    .sort((a, b) => a.at - b.at);
  for (const h of hits) {
    const last = uses.at(-1);
    const use = last && h.at - last.at <= SAME_USE_MS ? last : { at: h.at, missed: false, takers: new Set<number>() };
    if (use !== last) uses.push(use);
    if (names.get(h.action) === rule.missed) use.missed = true;
    else use.takers.add(h.target);
  }
  const mine = uses.findIndex((u) => Math.abs(u.at - hit.at) <= SAME_USE_MS);
  if (mine < 0) return null;
  let start = mine;
  while (start > 0 && uses[start].at - uses[start - 1].at <= RUN_GAP_MS) start--;
  const miss = uses.findIndex((u, i) => i >= start && i <= mine && u.missed);
  if (miss < 0) return null;

  // Whose turn: the other tank than the one who took the hit before it.
  const tankIn = (u?: Use) => (u ? [...u.takers].find((id) => tanks.includes(id)) : undefined);
  const before = tankIn(uses[miss - 1]);
  const turn = before !== undefined ? tanks.filter((id) => id !== before) : [];
  if (turn.length !== 1) return null;
  const tank = turn[0];
  const dead = timeline.deaths.some((d) => d.player === tank && d.at < uses[miss].at);
  const theirs = dead ? `${who(tank)}'s turn, already dead then` : `${who(tank)}'s turn`;
  const when = pullClock(uses[miss].at);
  // The miss itself is the tank's; deaths filling in after it snowball.
  const direct = uses[mine].missed && miss === mine;
  return {
    cause: 'missedShare',
    blame: direct && !dead ? [tank] : [],
    inheritsFrom: direct && dead ? [tank] : [],
    reason: direct
      ? `${attack} comes when nobody takes a hit of ${rule.tower}, which the tanks take in turns: it was ${theirs}.`
      : `${attack}: they took the tank tower after nobody took its hit at ${when} (${theirs}), which left the tanks short. It follows from that miss, so nobody is blamed for it.`,
  };
}
