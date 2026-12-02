import type {
  ByVariant,
  DeathGuide,
  FightStrategy,
  MechanicStrategy,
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

// What the strategy says about the mechanic an attack belongs to, for a
// player in `spot`: the mechanic the fight's aliases give the attack
// (STRATEGY_ALIASES), else matched by name, exactly or with every word of the
// attack in the strategy's name for it ("Dense Emptiness" in "Airy/Dense
// Emptiness"). Null when the strategy has nothing for it: no guess.
export function deathGuide(
  fight: WtfdigFight,
  strategyName: string,
  attack: string,
  spot: Spot | undefined,
): DeathGuide | null {
  const strategy = fight.strategies.find((s) => s.stratName === strategyName) ?? fight.strategies[0];
  if (!strategy) return null;
  const mechanics = mechanicsOf(strategy);
  const words = attack.toLowerCase().split(/\s+/).filter(Boolean);
  const alias = STRATEGY_ALIASES[fight.key]?.find((a) => a.attacks.includes(attack))?.mechanic;
  const mechanic =
    (alias ? mechanics.find((m) => m.mechanic === alias) : undefined) ??
    mechanics.find((m) => m.mechanic.toLowerCase() === attack.toLowerCase()) ??
    mechanics.find((m) => words.length > 0 && words.every((w) => m.mechanic.toLowerCase().includes(w)));
  if (!mechanic) return null;
  const [role, party] = spot ? ROLE_OF[spot] : [undefined, undefined];
  const mine = mechanic.strats?.find((s) => s.role === role && s.party === party);
  const variant = strategy.stratName;
  return {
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
export function strategyPartners(fight: WtfdigFight, strategyName: string, attack: string, spot: Spot): Spot[] | null {
  const strategy = fight.strategies.find((s) => s.stratName === strategyName) ?? fight.strategies[0];
  const guide = deathGuide(fight, strategyName, attack, spot);
  if (!strategy || !guide?.spot) return null;
  const mechanic = mechanicsOf(strategy).find((m) => m.mechanic === guide.mechanic);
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
): Partial<Record<Spot, number>> | null {
  const strategy = fight.strategies.find((s) => s.stratName === strategyName) ?? fight.strategies[0];
  const mechanic = strategy && mechanicsOf(strategy).find((m) => m.mechanic === mechanicName);
  const directions: Partial<Record<Spot, number>> = {};
  for (const spot of Object.keys(ROLE_OF) as Spot[]) {
    const [role, party] = ROLE_OF[spot];
    const circle = mechanic?.strats?.find((s) => s.role === role && s.party === party)?.mask?.circles?.[0];
    if (circle && Math.hypot(circle[0] - 50, circle[1] - 50) >= MARK_MIDDLE) {
      directions[spot] = Math.atan2(circle[0] - 50, -(circle[1] - 50));
    }
  }
  return Object.keys(directions).length ? directions : null;
}

// The strategy's mechanics in order: where a phase has several sets (a
// choice within the strategy), its first, which wtfdig shows by default.
function mechanicsOf(strategy: FightStrategy): MechanicStrategy[] {
  return strategy.strats.flatMap((phase) => {
    if (!phase.mechs) return [];
    return Array.isArray(phase.mechs) ? phase.mechs : (Object.values(phase.mechs)[0] ?? []);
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
