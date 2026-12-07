import { ActionCatalog, ActionEffect, CatalogAction, TimelinePlayer } from '@everise/core/api-types';
import { DelayedHeal, HealCost, HealEffect, HealPairing, HealTool, MitigationTool } from './plan.model';
import {
  AETHERPACT,
  ASSUMED,
  AUTOMATIC,
  FEY_UNION_TICKS,
  GRANTED,
  POOLS,
  castMsOf,
  criticalTimes,
  playerActions,
  recastMsOf,
} from './tools';
import { BURST_HEALS, SECOND_WIND, roleHeal } from './role-heals';
import { conditionalOn, maxHpHeal } from './self-heals';
import { TANK_BUFFS } from './tank-buffs';

// Healing over time ticks this often.
export const TICK_MS = 3000;

// GCD heals that cost no damage: Afflatus Solace and Rapture (three of them give the Blood Lily that Afflatus Misery's
// damage refunds), and Pneuma (a damage spell that heals).
const NEUTRAL_GCDS = new Set([16531, 16534, 24318]);

// GCD heals The Balance's skill overviews (7.4) keep as a last resort: for when the healer is out of MP, or every
// better heal is down (Cure, Cure II, Medica, Benefic, Benefic II, Helios, Physick, Diagnosis, Prognosis). The ones
// played are Afflatus Solace and Rapture, Medica III, Regen, Aspected Benefic, Helios Conjunction and the shields.
const FALLBACK_GCDS = new Set([120, 135, 124, 3594, 3610, 3600, 190, 16230, 24284, 24286]);

// Last-resort heals another of the job's outdoes: Cure II and Benefic II heal
// the same member more for the same GCD. Kept, they won every tie (a deficit
// either fills), and the plan cast Cure 7 times as often as the logs did.
const OUTDONE = new Map([
  [120, 135],
  [3594, 3610],
]);
// Never planned on their own: Physick, which Adloquium and the Aetherflow heals do better (the plan cast it 37 times to
// the logs' 9); Horoscope, only before a Helios that makes it Horoscope Helios (PAIRED; Neutral Sect's barrier too):
// the logs' astrologians upgrade 88% of theirs (51 of 55 with Neutral Sect up), where the plan cast 43% alone.
const NEVER = new Set([190, 16557]);

// Soteria: the next four Kardion heals 70% bigger, 119 potency more each on
// whoever has Kardion (`withKardion`), one about each GCD of the sage's.
// Kardia moved to another member: its 170 potency on them for the next four
// (`KARDIA_HEALS`), taken from its holder as played (heal-plan.ts).
export const SOTERIA = 24294;
const SOTERIA_POTENCY = 119;
const SOTERIA_HEALS = 4;
export const KARDIA = 24285;
export const HOROSCOPE = 16557;
const KARDIA_POTENCY = 170;
export const KARDIA_HEALS = 4;
// The status Kardion's heals come by in the log.
export const KARDIA_HEAL = 2604;

// Heals that land later than they're used, by action: Earthly Star heals
// fully once the star has grown, on its own when it runs out (20s) or set
// off with Stellar Detonation from 10s; its log calls the heal Stellar
// Explosion. The catalog's potency is the grown star's.
const DELAYED: Record<number, { delaysMs: number[]; release: number; loggedAs: string }> = {
  7439: { delaysMs: [20_000, 10_000], release: 8324, loggedAs: 'Stellar Explosion' },
};
// What each release sets off (Stellar Detonation, Earthly Star's): planned
// with it, so one as played goes with the played heal.
export const RELEASED = new Map(Object.entries(DELAYED).map(([action, d]) => [d.release, Number(action)]));

// The catalog's heals that wait (its delayedHeal effects), by their
// condition; their log names the heal by its status:
// - for their target's HP, or their end: Excogitation ("at 50% HP or below,
//   or when it ends"), Catharsis of Corundum and Vigilant ("below 50% HP or
//   when it ends"), Exaltation ("when it ends");
const TRIGGER = /^(?:(?:at|below) (\d+)% HP(?: or below)?,? or )?when it ends$/;
// - for their end: Horoscope on its own (after a Helios, see PAIRED);
const AT_END = /(?:^|; )when read again or it ends$/;
// - for their end, with a share of the damage taken meanwhile: Macrocosmos;
const DAMAGE_SHARE = /^plus (\d+)% of damage taken meanwhile; when it ends/;
// Those another action sets off sooner, by action, and the delays the plan
// tries: Macrocosmos with Microcosmos, as the guides have it once the hits
// it gathers are in.
const SET_OFF: Record<number, { release: number; name: string; delaysMs: number[] }> = {
  25874: { release: 25875, name: 'Microcosmos', delaysMs: [10_000, 5_000, 2_500] },
};
// - for each stack left when another of their effects ends: Haima's and
//   Panhaima's barriers, Liturgy of the Bell's heals on the white mage's
//   hits.
const STACKS_LEFT = 'each stack left when it ends';
const ON_HIT = /^each time the .+ takes damage$/;

// The oGCDs that only pay with a heal after them, by action, and how: Plenary Indulgence's Confession heals 200 potency
// on each member a Medica, Cure III or Afflatus Rapture reaches in its 10s; Zoe makes the next GCD heal 50% bigger
// (Pneuma, the Eukrasian ones) in 30s; Neutral Sect, an Aspected Benefic's or Helios Conjunction's 20% in 20s (their
// barriers meanwhile: 250% of the heal for an Aspected Benefic, 125% for a Helios Conjunction, or for an Aspected
// Helios below level 96, for 30s); Krasis, the next 10s of a Sage's heal on one member (Druochole, Taurochole,
// Diagnosis, Eukrasian Diagnosis), 20% on them; Physis II before any of a Sage's heals in its 15s (its own regen, and
// 10% more), as the guides have it go first; Recitation before an Adloquium, Concitation, Indomitability or
// Excogitation, a critical heal (its making them free of Aetherflow isn't counted); Emergency Tactics before an
// Adloquium or Concitation, its Galvanize (180% of the heal) healing instead (`converts`: no shield then), and under
// Seraphism (its recast 1s) before a Manifestation or Accession; Horoscope before a Helios, Aspected Helios or Helios
// Conjunction in its 10s, Horoscope Helios then healing 400 potency on each member it reaches (read again as the Helios
// lands, a press of its own); Synastry, its bond on the member who needs it most, 40% of each Benefic, Benefic II or
// Aspected Benefic in its 20s on them too.
const PAIRED: Record<
  number,
  {
    heals: number[];
    withinMs: number;
    times: number;
    potency: number;
    barriers?: Record<number, number>;
    onTarget?: boolean;
    own?: boolean;
    critical?: boolean;
    converts?: boolean;
    bond?: number;
    shields?: boolean;
  }
> = {
  7433: { heals: [124, 37010, 131, 16534], withinMs: 10_000, times: 1, potency: 200 },
  24300: { heals: [24318, 24292, 37034, 24291], withinMs: 30_000, times: 1.5, potency: 0, shields: true },
  16559: {
    heals: [3595, 37030, 3601],
    withinMs: 20_000,
    times: 1.2,
    potency: 0,
    barriers: { 3595: 2.5, 37030: 1.25, 3601: 1.25 },
  },
  24317: { heals: [24296, 24303, 24284, 24291], withinMs: 10_000, times: 1.2, potency: 0, onTarget: true },
  24302: {
    heals: [24296, 24298, 24299, 24303, 24310, 24318, 24292, 37034, 24291, 24284, 24286],
    withinMs: 15_000,
    times: 1.1,
    potency: 0,
    own: true,
  },
  16542: { heals: [185, 37013, 3583, 7434], withinMs: 15_000, times: 1, potency: 0, critical: true },
  3586: { heals: [185, 37013], withinMs: 15_000, times: 2.8, potency: 0, converts: true },
  37037: { heals: [37015, 37016], withinMs: 15_000, times: 2.8, potency: 0, converts: true },
  16557: { heals: [3600, 3601, 37030], withinMs: 10_000, times: 1, potency: 400 },
  3612: { heals: [3594, 3610, 3595], withinMs: 20_000, times: 1, potency: 0, bond: 0.4 },
};

// The healers' oGCDs that go with one of their GCD heals (`PAIRED`), the
// HP they add from the caster's `power`.
export function healPairings(
  players: TimelinePlayer[],
  catalog: ActionCatalog,
  power: Map<number, number>,
): HealPairing[] {
  const pairings: HealPairing[] = [];
  for (const player of players.filter((p) => p.role === 'healer')) {
    for (const action of playerActions(player, catalog)) {
      const paired = PAIRED[action.id];
      if (!paired) continue;
      const own = power.get(player.id);
      pairings.push({
        player: player.id,
        action: action.id,
        name: action.name,
        recastMs: action.recastMs,
        charges: action.charges,
        group: `${player.id}:${action.cooldownGroup}`,
        heals: paired.heals,
        withinMs: paired.withinMs,
        times: paired.critical ? criticalTimes(player) : paired.times,
        extra: paired.potency && own ? { hp: paired.potency * own } : null,
        barriers: paired.barriers ?? {},
        onTarget: paired.onTarget ?? false,
        own: paired.own ?? false,
        converts: paired.converts ?? false,
        shields: paired.shields ?? false,
        bond: paired.bond ?? 0,
      });
    }
  }
  return pairings;
}

// The heals the plan can count on: every heal of the healers' actions, a
// DPS's that cost no damage and a tank's own oGCD heals (`roleHeal`), and
// the heals of the mitigations the plan has anyone use. Everyone else's
// healing (Holy Spirit, Bloodwhetting's) stays as it was played. Heals that depend on what happens later count when they're one of
// the delayed or waiting ones above (Kardia isn't). Sizes come from the
// caster's `power` (HP a potency heals) or the target's max HP.
export function healTools(
  players: TimelinePlayer[],
  catalog: ActionCatalog,
  mitigation: MitigationTool[],
  power: Map<number, number>,
): HealTool[] {
  const planned = new Set(mitigation.map((t) => `${t.player}:${t.action}`));
  const tools: HealTool[] = [];
  for (const player of players) {
    const actions = playerActions(player, catalog);
    const ids = new Set(actions.map((a) => a.id));
    for (const action of actions) {
      if (NEVER.has(action.id) || ids.has(OUTDONE.get(action.id) ?? -1)) continue;
      if (!roleHeal(player.role, action.id) && !planned.has(`${player.id}:${action.id}`)) continue;
      if (AUTOMATIC.has(action.id)) continue;
      const own = power.get(player.id) ?? null;
      const star = DELAYED[action.id];
      const release = star && catalog.actions.find((a) => a.id === star.release);
      let effects = healEffects(action, own, !!star);
      let delayed: DelayedHeal | null =
        star && release
          ? {
              delaysMs: star.delaysMs,
              release: { action: release.id, name: release.name },
              belowShare: null,
              damageShare: null,
              stacks: null,
              loggedAs: star.loggedAs,
            }
          : null;
      const waiting = effects.length ? null : waitingHeal(action, own);
      if (waiting) ({ effects, delayed } = waiting);
      if (action.id === SOTERIA && own) {
        effects = [
          {
            target: 'target',
            size: { hp: SOTERIA_POTENCY * own },
            ticks: SOTERIA_HEALS,
            status: 'Soteria',
            statusId: null,
          },
        ];
      }
      if (action.id === KARDIA && own) {
        effects = [
          {
            target: 'target',
            size: { hp: KARDIA_POTENCY * own },
            ticks: KARDIA_HEALS,
            status: 'Kardion',
            statusId: null,
          },
        ];
      }
      if (!effects.length && !TANK_BUFFS.has(action.id)) continue;
      tools.push({
        player: player.id,
        action: action.id,
        name: action.name,
        // One Kardion at a time: no other move while one lasts.
        recastMs: action.id === KARDIA ? Math.max(action.recastMs, KARDIA_HEALS * TICK_MS) : recastMsOf(action),
        charges: action.charges,
        gcd: action.gcd,
        castMs: castMsOf(action),
        group: `${player.id}:${action.cooldownGroup}`,
        pool: POOLS[action.id] ?? null,
        grantedBy: GRANTED[action.id] ?? null,
        cost: costOf(action),
        effects,
        delayed,
      });
    }
  }
  return tools;
}

function costOf(action: CatalogAction): HealCost {
  if (action.id === SECOND_WIND) return 'self';
  if (action.gcd && !BURST_HEALS.has(action.id))
    return NEUTRAL_GCDS.has(action.id) ? 'neutral' : FALLBACK_GCDS.has(action.id) ? 'fallback' : 'gcd';
  const pool = POOLS[action.id]?.name; // The Faerie Gauge comes from Aetherflow actions.
  return pool === 'Aetherflow' || pool === 'Faerie Gauge' ? 'resource' : 'free';
}

// A delayed heal's condition is when it lands, which the plan picks. A condition naming a bigger heal under a
// status (Earth's Reply: "500 under Earth's Resolve") leaves the catalog's potency; one growing as its target
// has less HP (Essential Dignity: "up to 900 as the target has less HP (most at 30%)") grows so (`lowHp`).
const STRONGER = /^\d+ under /;
const LOW_HP = /^up to (\d+) as the target has less HP \(most at (\d+)%\)$/;
function healEffects(action: CatalogAction, power: number | null, delayed: boolean): HealEffect[] {
  const effects: HealEffect[] = [];
  for (const e of action.effects) {
    const on = conditionalOn(action, e);
    const grown = maxHpHeal(e);
    if (grown) effects.push(grown);
    if (
      e.target === 'enemies' ||
      (e.condition && !on && !delayed && !ASSUMED(e.condition) && !STRONGER.test(e.condition))
    )
      continue;
    const size = sizeOf(e, power);
    if (!size) continue;
    const low = e.potency ? LOW_HP.exec(e.condition ?? '') : null;
    const lowHp =
      low && e.potency ? { lowHp: { times: Number(low[1]) / e.potency, fullAt: Number(low[2]) / 100 } } : {};
    const when = on ? { on } : {};
    if (e.kind === 'heal')
      effects.push({ target: e.target, size, ticks: 1, status: null, statusId: null, ...lowHp, ...when });
    else if (e.kind === 'regen' && (e.durationMs || action.id === AETHERPACT)) {
      const ticks = e.durationMs ? Math.floor(e.durationMs / TICK_MS) : FEY_UNION_TICKS;
      effects.push({ target: e.target, size, ticks, status: e.status ?? action.name, statusId: e.statusId, ...when });
    }
  }
  return effects;
}

// An action's heal that waits, by its condition (see above), for an action
// with no other heal; null when it has none the plan can count.
function waitingHeal(
  action: CatalogAction,
  power: number | null,
): { effects: HealEffect[]; delayed: DelayedHeal } | null {
  for (const e of action.effects) {
    if (e.kind !== 'delayedHeal' || !e.condition || e.target === 'enemies') continue;
    const size = sizeOf(e, power);
    const delayed = size && waitOf(action, e, power);
    if (!delayed) continue;
    return { effects: [{ target: e.target, size, ticks: 1, status: null, statusId: null }], delayed };
  }
  return null;
}

function waitOf(action: CatalogAction, e: ActionEffect, power: number | null): DelayedHeal | null {
  const condition = e.condition ?? '';
  const base = { release: null, belowShare: null, damageShare: null, stacks: null, loggedAs: e.status ?? action.name };
  const trigger = TRIGGER.exec(condition);
  const share = DAMAGE_SHARE.exec(condition);
  if (e.durationMs && trigger) {
    return { ...base, delaysMs: [e.durationMs], belowShare: trigger[1] ? Number(trigger[1]) / 100 : null };
  }
  if (e.durationMs && AT_END.test(condition)) return { ...base, delaysMs: [e.durationMs] };
  if (e.durationMs && share) {
    const early = SET_OFF[action.id];
    return {
      ...base,
      delaysMs: [e.durationMs, ...(early?.delaysMs ?? [])],
      release: early ? { action: early.release, name: early.name } : null,
      damageShare: Number(share[1]) / 100,
    };
  }
  // The stacks, and how long they last, are another effect's.
  const stacked = condition === STACKS_LEFT && action.effects.find((o) => o !== e && o.stacks && o.durationMs);
  if (!stacked || stacked.target === 'enemies') return null;
  const perHit = stacked.kind === 'heal' && ON_HIT.test(stacked.condition ?? '') ? sizeOf(stacked, power) : null;
  return {
    ...base,
    delaysMs: [stacked.durationMs as number],
    stacks: { count: stacked.stacks as number, holder: perHit ? 'self' : stacked.target, perHit },
  };
}

function sizeOf(e: ActionEffect, power: number | null): HealEffect['size'] | null {
  if (e.potency && power) return { hp: e.potency * power };
  if (e.percent && e.of === 'maxHp') return { maxHpShare: e.percent / 100 };
  return null;
}
