import type { PullTimeline } from '@everise/core/api-types';
import type {
  ByVariant,
  CastsBefore,
  DeathGuide,
  FightStrategy,
  MechanicStrategy,
  SpotStrategy,
  StrategyAlias,
  StrategyPicture,
  WtfdigFight,
} from './fight-strategy.model';
import type { Spot } from './played-deaths.model';
import { STRATEGY_ALIASES } from './strategy-aliases';

// A mark this close to the picture's middle (hundredths) has no direction.
const MARK_MIDDLE = 8;

// Each spot as wtfdig names it: a role, in light party 1 or 2.
const ROLE_OF: Record<Spot, [string, number]> = {
  MT: ['Tank', 1],
  OT: ['Tank', 2],
  H1: ['Healer', 1],
  H2: ['Healer', 2],
  M1: ['Melee', 1],
  M2: ['Melee', 2],
  R1: ['Ranged', 1],
  R2: ['Ranged', 2],
};

// A mechanic of a strategy, with the phase it's in.
type Entry = { phase: string; mechanic: MechanicStrategy };

// What the strategy says about the mechanic an attack belongs to, for a
// player in `spot`: the mechanic the fight's aliases give the attack
// (STRATEGY_ALIASES; `use`, which time it came in the pull, picks among
// aliases for different times), else matched by name, exactly or with
// every word of the attack in the strategy's name for it ("Dense Emptiness"
// in "Airy/Dense Emptiness"). Null when the strategy has nothing for it: no
// guess.
export function deathGuide(
  fight: WtfdigFight,
  strategyName: string,
  attack: string,
  spot: Spot | undefined,
  use?: number,
  before?: CastsBefore,
): DeathGuide | null {
  const strategy = strategyOf(fight, strategyName);
  if (!strategy) return null;
  const entry = entryFor(fight, strategy, attack, use, before);
  if (!entry) return null;
  const { phase, mechanic } = entry;
  const [role, party] = spot ? ROLE_OF[spot] : [undefined, undefined];
  const mine = mechanic.strats?.find((s) => s.role === role && s.party === party);
  const variant = strategy.stratName;
  return {
    phase,
    mechanic: mechanic.mechanic,
    about: text(mechanic.description ?? mechanic.action, variant),
    spot: text(mine?.description, variant),
    picture: picturePath(picture(mine?.imageUrl, variant) ?? picture(mechanic.imageUrl, variant)),
  };
}

// The spots the strategy has do the same as `spot` in the attack's
// mechanic (the same instruction: "Pop 3rd CW from Tank orbs" for both R1
// and R2), so they share it: its partners. Null when the strategy doesn't
// say (no mechanic found, no instruction, or nobody shares it).
export function strategyPartners(
  fight: WtfdigFight,
  strategyName: string,
  attack: string,
  spot: Spot,
  use?: number,
): Spot[] | null {
  const strategy = strategyOf(fight, strategyName);
  const guide = deathGuide(fight, strategyName, attack, spot, use);
  if (!strategy || !guide?.spot) return null;
  const mechanic = find(strategy, guide.phase, guide.mechanic);
  const partners = (Object.keys(ROLE_OF) as Spot[]).filter((other) => {
    if (other === spot) return false;
    const [role, party] = ROLE_OF[other];
    const theirs = mechanic?.strats?.find((s) => s.role === role && s.party === party);
    return text(theirs?.description, strategy.stratName) === guide.spot;
  });
  return partners.length ? partners : null;
}

// Each spot's direction in a mechanic (radians clockwise from the top, as
// the picture is drawn), where the strategy's picture marks it; marks near
// the picture's middle (no direction to tell) are left out. The pictures
// aren't to scale, but their directions hold. Null when it marks none.
export function spotDirections(
  fight: WtfdigFight,
  strategyName: string,
  mechanicName: string,
  phase?: string,
): Partial<Record<Spot, number>> | null {
  const strategy = strategyOf(fight, strategyName);
  const mechanic = strategy && find(strategy, phase, mechanicName);
  const directions: Partial<Record<Spot, number>> = {};
  for (const spot of Object.keys(ROLE_OF) as Spot[]) {
    const [role, party] = ROLE_OF[spot];
    const circle = maskCentre(mechanic?.strats?.find((s) => s.role === role && s.party === party)?.mask);
    if (circle && Math.hypot(circle[0] - 50, circle[1] - 50) >= MARK_MIDDLE) {
      directions[spot] = Math.atan2(circle[0] - 50, -(circle[1] - 50));
    }
  }
  return Object.keys(directions).length ? directions : null;
}

// What the strategy tells each spot to do in a mechanic (in its phase).
export function spotWords(
  fight: WtfdigFight,
  strategyName: string,
  mechanicName: string,
  phase?: string,
): Partial<Record<Spot, string>> {
  const strategy = strategyOf(fight, strategyName);
  const mechanic = strategy && find(strategy, phase, mechanicName);
  const words: Partial<Record<Spot, string>> = {};
  for (const spot of Object.keys(ROLE_OF) as Spot[]) {
    const [role, party] = ROLE_OF[spot];
    const said = text(mechanic?.strats?.find((s) => s.role === role && s.party === party)?.description, strategyName);
    if (said) words[spot] = said;
  }
  return words;
}

// Where a picture's mask marks a spot, x and y in hundredths of the picture:
// its first circle, or the centre of a gradient lit around it. Null when none.
export function maskCentre(mask: SpotStrategy['mask']): [number, number] | null {
  if (typeof mask === 'string') {
    const at = /circle at ([\d.]+)% ([\d.]+)%/.exec(mask);
    return at ? [Number(at[1]), Number(at[2])] : null;
  }
  const circle = mask?.circles?.[0];
  return circle ? [circle[0], circle[1]] : null;
}

const strategyOf = (fight: WtfdigFight, name: string) =>
  fight.strategies.find((s) => s.stratName === name) ?? fight.strategies[0];

// The time each enemy cast last came at or before `at`, by name: what an
// alias's `after` is checked against.
export function castsBefore(timeline: PullTimeline, at: number): CastsBefore {
  const names = new Map(timeline.actions.map((a) => [a.id, a.name]));
  const last = new Map<string, number>();
  for (const c of timeline.enemyCasts) {
    const name = names.get(c.action);
    if (name && c.at <= at && c.at >= (last.get(name) ?? -Infinity)) last.set(name, c.at);
  }
  return last;
}

// The mechanic an attack belongs to: its alias's (the first of its targets
// the strategy has), else by name. Of its aliases that follow a cast
// (`after`), only the one whose cast came last before it holds, and none
// when none came (or the casts aren't known).
function entryFor(
  fight: WtfdigFight,
  strategy: FightStrategy,
  attack: string,
  use?: number,
  before?: CastsBefore,
): Entry | null {
  const entries = entriesOf(strategy);
  const matching = (STRATEGY_ALIASES[fight.key] ?? []).filter(
    (a) =>
      a.attacks.includes(attack) &&
      (!a.uses || (use !== undefined && a.uses.includes(use))) &&
      (!a.encounters || (fight.encounter !== undefined && a.encounters.includes(fight.encounter))),
  );
  const lastOf = (a: StrategyAlias) => Math.max(...(a.after ?? []).map((n) => before?.get(n) ?? -Infinity));
  const latest = Math.max(...matching.filter((a) => a.after).map(lastOf));
  const aliases = matching.filter((a) => !a.after || (latest > -Infinity && lastOf(a) === latest));
  for (const alias of aliases) {
    for (const target of [alias.mechanic].flat()) {
      const found = entries.find((e) => named(e, target));
      if (found) return found;
    }
  }
  const words = attack.toLowerCase().split(/\s+/).filter(Boolean);
  return (
    entries.find((e) => e.mechanic.mechanic.toLowerCase() === attack.toLowerCase()) ??
    entries.find((e) => words.length > 0 && words.every((w) => e.mechanic.mechanic.toLowerCase().includes(w))) ??
    null
  );
}

// Whether an entry is the one a target names: "Phase / Mechanic", or a
// mechanic's name alone (its first, in fight order).
const named = (e: Entry, target: string) => {
  const cut = target.indexOf(' / ');
  return cut < 0
    ? e.mechanic.mechanic === target
    : e.phase === target.slice(0, cut) && e.mechanic.mechanic === target.slice(cut + 3);
};

// A mechanic by name, in its phase when given.
function find(strategy: FightStrategy, phase: string | undefined, mechanic: string): MechanicStrategy | undefined {
  return entriesOf(strategy).find((e) => e.mechanic.mechanic === mechanic && (!phase || e.phase === phase))?.mechanic;
}

// The strategy's mechanics in order, with their phases: where a phase has
// several sets (a choice within the strategy), its first, which wtfdig shows
// by default.
function entriesOf(strategy: FightStrategy): Entry[] {
  return strategy.strats.flatMap((phase) => {
    if (!phase.mechs) return [];
    const mechs = Array.isArray(phase.mechs) ? phase.mechs : (Object.values(phase.mechs)[0] ?? []);
    return mechs.map((mechanic) => ({ phase: phase.phaseName, mechanic }));
  });
}

// A text for the strategy's variant: the one, the variant's, else the first given.
function text(value: ByVariant | undefined, variant: string): string {
  if (!value) return '';
  if (typeof value === 'string') return value;
  return value[variant] || Object.values(value).find(Boolean) || '';
}

function picture(value: StrategyPicture | undefined, variant: string): string | null {
  if (!value) return null;
  if (typeof value === 'string') return value || null;
  if ('default' in value && typeof value.default === 'string') return value.default || null;
  return text(value as Record<string, string>, variant) || null;
}

// A picture's path under the backend's /planner/pictures (served from R2):
// wtfdig's "./<fight>/<name>" without the "./".
export function picturePath(path: string | null): string | null {
  return path?.startsWith('./') ? path.slice(2) : null;
}
