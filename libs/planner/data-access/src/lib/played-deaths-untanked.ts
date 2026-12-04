import type { PullTimeline } from '@everise/core/api-types';
import { aliveAt } from './played-deaths-evidence';
import type { PlayedDeath } from './played-deaths.model';
import { pullClock } from './pull-time';

// The enemies a tank held: their autos on the tank this long before it died.
const HELD_MS = 10_000;
// A tank left holding a dead tank's enemies, dying this soon after: the load
// of two tanks on one.
const DOUBLED_MS = 30_000;

const isAuto = (name: string | undefined) => name?.toLowerCase() === 'attack';

// A death to enemies' auto-attacks that a tank's death left loose, blamed
// as that death (the user's rule): a non-tank killed by an enemy whose
// tank died, with no tank holding it since, on that tank; a tank killed
// holding an enemy the other tank held until they died (one tank taking
// both tanks' enemies), on that tank. Null for any other death.
export function untankedDeath(
  timeline: PullTimeline,
  player: number,
  hit: { at: number; name: string; source: number },
  attack: string,
  who: (id: number) => string,
): Pick<PlayedDeath, 'cause' | 'blame' | 'inheritsFrom' | 'reason'> | null {
  if (!isAuto(hit.name)) return null;
  const names = new Map(timeline.actions.map((a) => [a.id, a.name]));
  const enemy = new Map(timeline.enemies.map((e) => [e.id, e.name])).get(hit.source) ?? 'an enemy';
  const tanks = timeline.players.filter((p) => p.role === 'tank').map((p) => p.id);
  const lastDeath = (id: number) => timeline.deaths.filter((d) => d.player === id && d.at < hit.at).at(-1);
  const autos = timeline.damage.filter((h) => !h.tick && isAuto(names.get(h.action)));

  if (!tanks.includes(player)) {
    // The last tank its autos hit, dead since, and no tank hit by it after.
    const onTanks = autos.filter((h) => h.source === hit.source && tanks.includes(h.target) && h.at < hit.at);
    const held = onTanks.at(-1);
    const died = held && lastDeath(held.target);
    if (!held || !died || died.at < held.at || hit.at - died.at > DOUBLED_MS) return null;
    return {
      cause: 'earlierMistake',
      blame: [],
      inheritsFrom: [held.target],
      reason: `Killed by ${enemy}'s auto-attacks, loose since its tank, ${who(held.target)}, died at ${pullClock(died.at)}, with no tank holding it after.`,
    };
  }

  // The other tank, dead before this, and an enemy they held that this
  // tank then took on (its autos hit them after, not before).
  for (const other of tanks.filter((id) => id !== player)) {
    const died = lastDeath(other);
    if (!died || aliveAt(timeline, other, hit.at) || hit.at - died.at > DOUBLED_MS) continue;
    const held = new Set(
      autos.filter((h) => h.target === other && h.at <= died.at && died.at - h.at <= HELD_MS).map((h) => h.source),
    );
    const before = new Set(
      autos.filter((h) => h.target === player && h.at <= died.at && died.at - h.at <= HELD_MS).map((h) => h.source),
    );
    const taken = [...held].filter(
      (id) =>
        !before.has(id) &&
        autos.some((h) => h.source === id && h.target === player && h.at > died.at && h.at <= hit.at),
    );
    if (!taken.length) continue;
    const enemies = new Map(timeline.enemies.map((e) => [e.id, e.name]));
    return {
      cause: 'earlierMistake',
      blame: [],
      inheritsFrom: [other],
      reason: `Killed holding ${taken.map((id) => enemies.get(id) ?? 'an enemy').join(' and ')} on top of their own, which ${who(other)} held until they died at ${pullClock(died.at)}: one tank taking both tanks' enemies.`,
    };
  }
  return null;
}
