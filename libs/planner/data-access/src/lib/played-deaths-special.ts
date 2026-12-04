import type { PullTimeline } from '@everise/core/api-types';
import { wildChargeDeath } from './played-deaths-charges';
import { curseExplosionDeath } from './played-deaths-explosions';
import { fourWayStackDeath } from './played-deaths-four-way';
import { tankTowerDeath } from './played-deaths-tank-towers';
import { passedTetherDeath, tankTetherDeath } from './played-deaths-tethers';
import { tileSpreadDeath } from './played-deaths-tiles';
import { untankedDeath } from './played-deaths-untanked';
import type { PlayedDeath } from './played-deaths.model';

// A death to a mechanic with its own rule for who is to blame, in order:
// a tank tether a non-tank died to (the tanks', who take it over), a tether
// passed on by its holder's death, another player's explosion, two of four
// stacks at once, a wild charge, a tank tower nobody took, a spread on
// the tiles and enemies a tank's death left loose. Null when none applies (the usual reading).
export function specialDeath(
  timeline: PullTimeline,
  player: number,
  hit: { at: number; name: string; source: number },
  attack: string,
  alive: number[],
  who: (id: number) => string,
  list: (ids: number[]) => string,
): Pick<PlayedDeath, 'cause' | 'blame' | 'inheritsFrom' | 'reason'> | null {
  return (
    tankTetherDeath(timeline, player, hit.name, attack, alive, list) ??
    passedTetherDeath(timeline, player, hit, attack, who) ??
    curseExplosionDeath(timeline, player, hit, attack, list) ??
    fourWayStackDeath(timeline, player, hit, attack, list) ??
    wildChargeDeath(timeline, player, hit, attack, alive, list) ??
    tankTowerDeath(timeline, player, hit, attack, who) ??
    tileSpreadDeath(timeline, player, hit, attack) ??
    untankedDeath(timeline, player, hit, attack, who)
  );
}
