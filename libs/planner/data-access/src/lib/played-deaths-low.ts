import { actingDamage } from './played-deaths-debuff';
import { mechanicLabel } from './played-deaths-label';
import type { LowHpDeath, PlayedDeath } from './played-deaths.model';
import { strayBefore } from './played-deaths-stray';
import { pullClock } from './pull-time';

// What left them low: a twister they stood in, or a Pyretic-style debuff
// they kept acting under, this soon before the lethal hit.
const LOW_FROM_MS = 5_000;
const ACTING_MS = 8_000;

// Why a player low on HP before a hit they'd otherwise have survived died,
// and who is to blame: the player, for an AoE they stood in or a debuff they
// kept moving under (no healer makes that up in time); the healers and the
// tank, for a tank buster; else the healers.
export function lowHpDeath(d: LowHpDeath): Pick<PlayedDeath, 'cause' | 'blame' | 'reason'> {
  const { timeline, hit, player, attack, low, healers } = d;
  const stray = strayBefore(timeline, player, hit.at - 1, LOW_FROM_MS);
  if (stray) {
    const what =
      stray.name === d.name
        ? `another hit of it at ${pullClock(stray.hit.at)}`
        : mechanicLabel(timeline, stray.name, stray.hit.at);
    return {
      cause: 'failed',
      blame: [player],
      reason: `They were at ${low} when ${attack} hit, from ${what} that landed on them apart from the rest of the party: an AoE they stood in, too soon for healers to make up.`,
    };
  }
  const acting = actingDamage(timeline, player, hit.at - 1, ACTING_MS);
  if (acting && acting.amount >= 0.2 * d.maxHp) {
    return {
      cause: 'failed',
      blame: [player],
      reason: `They were at ${low} when ${attack} hit, after ${acting.name} hurt them ${acting.times === 1 ? 'once' : `${acting.times} times`} (${Math.round((acting.amount / d.maxHp) * 100)}% of their max HP). It's Pyretic-style: it only hurts whoever moves while it's on, and most of the party took none, so they kept moving.`,
    };
  }
  if (d.tankBuster) {
    const up = d.tankBuster.up;
    return {
      cause: 'shortfall',
      blame: [...healers, player],
      reason: `${attack} is a tank buster. They were at ${low} when it hit, with ${up.length ? `only ${up.join(' and ')}` : 'no mitigation'} up: a full HP bar or more of their own mitigation would have held, so it's on ${healers.length ? 'the healers and them' : 'them (no healer was alive)'}.`,
    };
  }
  return {
    cause: 'shortfall',
    blame: healers,
    reason: `They were at ${low} when ${attack} hit: not healed up in time.`,
  };
}
