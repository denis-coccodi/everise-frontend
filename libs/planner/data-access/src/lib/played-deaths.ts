import type { ActionCatalog, TimelineDeath } from '@everise/core/api-types';
import { mechanicsOf, type ReferencedTimeline } from '@everise/planner/scheduler';
import { actingDamage, debuffFrom } from './played-deaths-debuff';
import { fallAfter, noHitDeath, withFall } from './played-deaths-fall';
import { placeDeath } from './played-deaths-baits';
import {
  aliveAt,
  killingHit,
  missedBefore,
  punishedReason,
  missingMitigations,
  mitigationStatuses,
  unmitigated,
  usualPartners,
  usualTargets,
  vulnerabilityBefore,
} from './played-deaths-evidence';
import { mechanicLabel, useOf } from './played-deaths-label';
import { partnersAway, shortStack } from './played-deaths-shares';
import { autoSpots } from './played-deaths-spots';
import { lowHpDeath } from './played-deaths-low';
import { strayHit } from './played-deaths-stray';
import { playerNames } from './played-deaths-names';
import { vulnerableDeath } from './played-deaths-bystander';
import { specialDeath } from './played-deaths-special';
import type { DeathMap, PlayedDeath, Spot, Spots } from './played-deaths.model';
import { pullClock } from './pull-time';

// A death this soon after a hit is the hit's (as `mechanicsOf` has it).
const DEATH_MS = 3_000;
// Hits of one attack this close together are one use of it.
const SAME_USE_MS = 1_000;
// A share taken short of partners grows by up to this much more than their number.
const PARTNER_SLACK = 1.5;
// Deaths this close one after the other are one string of deaths.
const STRING_MS = 10_000;
// A shared hit (a stack) this much bigger than usual had players missing.
const SHARED_GROWTH = 1.4;
// A hit this many times a player's max HP is beyond any mitigation or healing.
const UNSURVIVABLE = 3;
// Below this share of their max HP before a normal hit: not healed up.
const LOW_HP = 0.6;
// Damage from a Pyretic-style debuff this soon before a lethal hit of it counts.
const ACTING_MS = 8_000;

// Every death of the pull as it was played, before any replanning, with why
// it happened and who is to blame, in order. Read from the pull's own log
// (and the pulls loaded to complete it, to know what an attack usually
// does); never from a plan.
export function playedDeaths(
  timeline: ReferencedTimeline,
  catalog: ActionCatalog,
  spots: Spots = autoSpots(timeline),
  // Who shares an attack with `spot` by the strategy (strategyPartners).
  partnersOf?: (attack: string, spot: Spot, use?: number) => Spot[] | null,
  // The fight's attacks known to push players out (KNOCKBACKS).
  knockbacks: readonly string[] = [],
  // Each death's map with who was out of position then (deathMap).
  placingOf?: (death: PlayedDeath) => DeathMap | null,
): PlayedDeath[] {
  const played: ReferencedTimeline = { ...timeline, completion: undefined };
  const mechanics = mechanicsOf(played);
  const actionName = new Map(played.actions.map((a) => [a.id, a.name]));
  const statusName = new Map(played.statuses.map((s) => [s.id, s.name]));
  const catalogMitigations = mitigationStatuses(catalog);
  const players = new Map(played.players.map((p) => [p.id, p]));
  const { who, list } = playerNames(played, spots);
  const aliveIds = (at: number) => played.players.filter((p) => aliveAt(played, p.id, at)).map((p) => p.id);

  const explain = (death: TimelineDeath): PlayedDeath => {
    const at = death.at;
    const player = death.player;
    // Knocked out of the arena: judged by the hit that did it.
    const hit = fallAfter(played, death, knockbacks)?.hit ?? killingHit(played, death, DEATH_MS);
    if (!hit) return noHitDeath(played, death);
    const name = actionName.get(hit.action) ?? 'an unknown attack';
    // Damage from a debuff: the mechanic that put it on them, too. Which time it came.
    const from = debuffFrom(played, hit);
    const use = useOf(played, name, hit.at);
    const base = { player, at, killedBy: name, hitAt: hit.at, use, ...(from && { debuffFrom: from }) };
    // In every reason: which time in the pull, and when.
    const attack = `${mechanicLabel(played, name, hit.at)}${from ? `, ${from}'s debuff,` : ''}`;
    const mechanic = mechanics.find(
      (m) =>
        m.action === hit.action &&
        hit.at >= m.at &&
        hit.at - m.at <= SAME_USE_MS &&
        m.hits.some((h) => h.player === player),
    );
    if (mechanic?.wipe === 'enrage') {
      return { ...base, cause: 'wipe', blame: [], reason: `${attack} is the enrage: the boss wasn't killed in time.` };
    }
    // A raidwide that kills everyone it lands on, each many times over: an
    // enrage too (Enuo's Almagest), whatever the fight's script says.
    const killedAll =
      mechanic?.kind === 'raidwide' &&
      mechanic.hits
        .filter((h) => h.unmitigated > 0)
        .every(
          (h) =>
            h.unmitigated >= UNSURVIVABLE * (players.get(h.player)?.maxHp ?? Infinity) &&
            played.deaths.some((d) => d.player === h.player && d.at >= mechanic.at && d.at - mechanic.at <= DEATH_MS),
        );
    if (mechanic?.wipe || killedAll) {
      return {
        ...base,
        cause: 'wipe',
        blame: [],
        reason: `${attack} is a raidwide nobody survives, likely an enrage.`,
      };
    }

    // A mechanic with its own rule for who is to blame (specialDeath).
    const alive = aliveIds(hit.at - SAME_USE_MS);
    const special = specialDeath(played, player, { at: hit.at, name, source: hit.source }, attack, alive, who, list);
    if (special) return { ...base, ...special };

    // A punishment for a missed mechanic (an unsoaked tower): the players
    // missing from that mechanic are to blame, not the ones it killed.
    const punished = missedBefore(played, name, hit.at, from);
    if (punished) {
      const reason = punishedReason(punished, attack, list, mechanicLabel(played, punished.attack, punished.at));
      return { ...base, cause: 'missedShare', blame: punished.missing, reason };
    }

    // A hit of the attack apart from the one the whole party takes, on them
    // (a baited puddle they didn't get out of): theirs.
    const stray = strayHit(played, name, hit);
    if (stray) {
      return {
        ...base,
        cause: 'failed',
        blame: [player],
        reason: `Hit by ${attack} apart from the hit the whole party takes at ${pullClock(stray.partyAt)}, where the others weren't: they stood in an AoE the rest avoided (a baited puddle) and didn't get out of it.`,
      };
    }

    // A hit the party shares, with players missing: the ones in it took more.
    const useHits = played.damage.filter(
      (h) => !h.tick && actionName.get(h.action) === name && Math.abs(h.at - hit.at) <= SAME_USE_MS,
    );
    const targets = new Set(useHits.map((h) => h.target));
    const usualUse = usualTargets(played, name, hit.at);
    const usual = usualUse?.count ?? 0;
    const grew = !!usualUse && unmitigated(hit) >= SHARED_GROWTH * usualUse.damage;

    // The strategy's partners for it (partnersAway): one alive and not in it
    // is to blame; one already dead, blamed as that death. Far more than a
    // share for them all is a failed mechanic (a second orb popped).
    const mySpot = spots[player];
    const mates = grew && mySpot ? partnersOf?.(name, mySpot, base.use) : null;
    const shortOnly = !!mates && !!usualUse && unmitigated(hit) <= PARTNER_SLACK * (mates.length + 1) * usualUse.damage;
    if (mates?.length && shortOnly) {
      const theirs = played.players.filter((p) => spots[p.id] && mates.includes(spots[p.id])).map((p) => p.id);
      const { absent, gone } = partnersAway(played, hit, name, theirs, alive);
      // The missing alive are to blame; the missing dead pass their own death's on.
      if (absent.length || gone.length) {
        const dead = gone.length ? `${list(gone)} ${gone.length === 1 ? 'was' : 'were'} already dead` : '';
        const reason = absent.length
          ? `${list(absent)} ${absent.length === 1 ? "wasn't" : "weren't"} in it${dead && ` (and ${dead})`}, so they took more.`
          : `${dead}, so they took it alone.`;
        return {
          ...base,
          cause: 'missedShare',
          blame: absent,
          inheritsFrom: gone,
          reason: `${attack} is theirs to take with ${list(theirs)} by the strategy, but ${reason}`,
        };
      }
    }

    // (Not when the strategy pairs them and it was far beyond their share.)
    const beyond = !!mates?.length && !shortOnly;
    if (usual >= 2 && grew && !beyond && targets.size < Math.min(usual, alive.length)) {
      if (usual >= alive.length) {
        // Each light party in its own stack (where they stood tells them
        // apart): the members of the light party of the stack that was
        // short, who weren't in it, are to blame.
        const short = shortStack(useHits, alive, spots, player);
        if (short) {
          const { party, away, inOther, inNone, intruders } = short;
          const where = [
            inOther.length ? `${list(inOther)} stood in the other stack` : '',
            inNone.length ? `${list(inNone)} ${inNone.length === 1 ? 'was' : 'were'} in neither` : '',
          ].filter(Boolean);
          return {
            ...base,
            cause: 'missedShare',
            blame: away,
            reason: `${attack} is taken by each light party in its own stack. ${who(player)}'s stack (light party ${party}) was missing ${list(away)} (${where.join('; ')}), so the ${short.size} in it took more.${intruders.length ? ` ${list(intruders)} stood in it from the other light party.` : ''}`,
          };
        }
        const missing = alive.filter((p) => !targets.has(p));
        return {
          ...base,
          cause: 'missedShare',
          blame: missing,
          reason: `${attack} is shared by the whole party, but ${list(missing)} ${missing.length === 1 ? "wasn't" : "weren't"} in it, so the ${targets.size} in it took more.`,
        };
      }
      // Who usually takes it with the ones in it (a tower's partner).
      const inIt = [...targets];
      const partners = usualPartners(played, name, inIt, hit.at)
        .filter((p) => alive.includes(p) && !targets.has(p))
        .slice(0, usual - targets.size);
      if (partners.length) {
        return {
          ...base,
          cause: 'missedShare',
          blame: partners,
          reason: `${attack} is taken by ${usual}, but only ${list(inIt)} ${inIt.length === 1 ? 'was' : 'were'} in it, so ${inIt.length === 1 ? 'they' : 'each'} took more. ${list(partners)} usually ${partners.length === 1 ? 'takes' : 'take'} it with them.`,
        };
      }
      return {
        ...base,
        cause: 'missedShare',
        blame: [],
        reason: `${attack} usually hits ${usual} players, but only ${targets.size} ${targets.size === 1 ? 'was' : 'were'} in it, so each took more. The log can't tell who should have been there.`,
      };
    }

    const maxHp = players.get(player)?.maxHp ?? null;
    const share = (amount: number) => (maxHp ? `${Math.round((amount / maxHp) * 100)}% of their max HP` : 'a lot');
    if (mechanic?.hits.some((h) => h.player === player && h.failed)) {
      return {
        ...base,
        cause: 'failed',
        blame: [player],
        reason: `Hit by ${attack} for ${share(unmitigated(hit))}, far more than it usually does: they failed the mechanic.`,
      };
    }

    const vulnerability = vulnerabilityBefore(played, hit);
    const earlier = vulnerability && actionName.get(vulnerability.from.action);
    if (vulnerability) {
      const label = `${earlier && mechanicLabel(played, earlier, vulnerability.from.at)}`;
      const read = vulnerableDeath(played, player, vulnerability, attack, label, who);
      if (read) return { ...base, ...read };
    }

    // Killed by a Pyretic-style debuff (it hurts whoever moves while it's on).
    const moved = from ? actingDamage(played, player, hit.at, ACTING_MS) : null;
    if (moved) {
      return {
        ...base,
        cause: 'failed',
        blame: [player],
        reason: `${attack} is Pyretic-style: it only hurts whoever moves while it's on, and most of the party took none. It hurt them ${moved.times === 1 ? 'once' : `${moved.times} times`}, so they kept moving.`,
      };
    }

    // A normal hit: too little mitigation, HP or a missed tank swap.
    const missing = missingMitigations(played, catalog, hit);
    if (missing.length) {
      const by = [...new Set(missing.map((m) => m.by).filter((id): id is number => id !== null))];
      const names = missing.map((m) => statusName.get(m.status) ?? 'a mitigation').join(' and ');
      // One dead then couldn't put it up: their death's blame passes on.
      const gone = by.filter((id) => !alive.includes(id));
      const from = by.length ? ` (from ${list(by)}${gone.length ? `; ${list(gone)} dead then` : ''})` : '';
      return {
        ...base,
        cause: 'shortfall',
        blame: by.filter((id) => alive.includes(id)),
        inheritsFrom: gone,
        reason: `A normal hit of ${attack}, but ${names} wasn't up, as it usually is${from}.`,
      };
    }
    // What they had left when it landed: all of it went, the rest is overkill.
    const hpBefore = hit.overkill > 0 ? hit.amount : hit.amount + (hit.hp ?? 0);
    const survivable = !!maxHp && unmitigated(hit) * (hit.multiplier ?? 1) < maxHp;
    if (maxHp && survivable && hpBefore < LOW_HP * maxHp) {
      const buster = mechanic?.kind === 'tankbuster' && players.get(player)?.role === 'tank';
      const up = hit.statuses.filter((s) => catalogMitigations.has(s)).map((s) => statusName.get(s) ?? '');
      return {
        ...base,
        ...lowHpDeath({
          timeline: played,
          hit,
          player,
          name,
          attack,
          low: `${Math.round((hpBefore / maxHp) * 100)}% HP`,
          maxHp,
          healers: alive.filter((p) => players.get(p)?.role === 'healer'),
          tankBuster: buster ? { up: [...new Set(up)] } : null,
        }),
      };
    }
    if (vulnerability?.designed && players.get(player)?.role === 'tank') {
      const tanks = alive.filter((p) => players.get(p)?.role === 'tank');
      return {
        ...base,
        cause: 'shortfall',
        blame: tanks,
        reason: `${attack} hit while they still had Vulnerability Up from ${earlier && mechanicLabel(played, earlier, vulnerability.from.at)}: likely a missed tank swap.`,
      };
    }
    if (mechanic?.kind === 'tankbuster') {
      return {
        ...base,
        cause: 'shortfall',
        blame: [player],
        reason: `${attack} hit them for ${share(unmitigated(hit))}: more than their own mitigation covered.`,
      };
    }
    return {
      ...base,
      cause: 'shortfall',
      blame: [],
      reason: `${attack} hit them for ${share(unmitigated(hit))}: too much for them, with no mitigation or HP clearly missing.`,
    };
  };

  // A snowball death (part of a wipe under way once half the party is down,
  // a missed share too, or one passed on by an earlier death) names the
  // death and mistake that started it but blames nobody (the user's rule).
  const results: PlayedDeath[] = [];
  const rootOf = new Map<PlayedDeath, number[]>();
  const onWhom = (d: PlayedDeath) => (rootOf.get(d)?.length ? `, which was on ${list(rootOf.get(d) ?? [])}` : '');
  for (const death of [...played.deaths].sort((a, b) => a.at - b.at)) {
    const own = withFall(placeDeath(explain(death), played, placingOf, spots, who), played, death, knockbacks);
    const roots = [...own.blame];
    for (const id of own.inheritsFrom ?? []) {
      const earlier = results.filter((r) => r.player === id).at(-1);
      if (!earlier) continue;
      own.reason += ` It follows from ${who(earlier.player)}'s death at ${pullClock(earlier.at)}${onWhom(earlier)}${own.blame.length ? '' : ', so nobody is blamed for it'}.`;
      if (!own.blame.length) roots.push(...(rootOf.get(earlier) ?? []));
    }
    // (Not counting the players the same hit killed: they died with them.)
    const sameHit = (r: PlayedDeath) =>
      r.killedBy === own.killedBy && Math.abs((r.hitAt ?? r.at) - (own.hitAt ?? death.at)) < SAME_USE_MS / 2;
    const dead = played.players.length - aliveIds(death.at - 1).length - results.filter(sameHit).length;
    let first = results.length;
    while (first > 0 && results[first - 1].at >= (results[first]?.at ?? death.at) - STRING_MS) first--;
    const starter = results.slice(first).find((r) => r.cause !== 'cascade' && r.cause !== 'reset');
    const minor = own.cause === 'shortfall' || own.cause === 'unknown' || own.cause === 'missedShare';
    const result: PlayedDeath =
      starter && minor && dead >= Math.ceil(played.players.length / 2)
        ? {
            ...own,
            cause: 'cascade',
            blame: [],
            reason: `The party was already going down (${dead} of ${played.players.length} dead) after ${who(starter.player)} died at ${pullClock(starter.at)}${onWhom(starter)}: part of that wipe, so nobody is blamed for it.`,
          }
        : own;
    rootOf.set(result, result === own ? [...new Set(roots)] : (rootOf.get(starter as PlayedDeath) ?? []));
    results.push(result);
  }
  return results;
}
