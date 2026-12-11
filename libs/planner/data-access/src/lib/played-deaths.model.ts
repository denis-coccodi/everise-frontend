import type { TimelineHit } from '@everise/core/api-types';
import type { ReferencedTimeline } from '@everise/planner/scheduler';

// Why a player died in a pull as it was played (before any replanning).
// - failed: they failed the mechanic themselves (a hit far bigger than usual),
//   or another player's failure hit them (a curse set off next to them).
// - missedShare: a hit the party shares (a stack) had players missing, so
//   the ones in it took more; the missing ones are to blame.
// - earlierMistake: a Vulnerability Up from an earlier failure made a normal
//   hit lethal (or another player's bait dropped on them), a tether passed on
//   by its holder's death killed them, another player's explosion left
//   them too low for their own, or an enemy a tank's death left loose (or
//   piled on the other tank) killed them.
// - shortfall: a normal hit, but too little HP or mitigation.
// - wipe: an enrage, or a raidwide nobody survives.
// - cascade: the party was already going down (a missed share then too, with
//   too few left to share it): names the death that started it, blames
//   nobody. Deaths passed on by an earlier one (`inheritsFrom`) name it and
//   blame nobody for it either (one mistake counts once).
// - reset: they left the arena to restart a lost pull (no attacker, in its
//   last seconds, with others).
// - unknown: the log doesn't say what killed them.
export type DeathCause =
  'failed' | 'missedShare' | 'earlierMistake' | 'shortfall' | 'wipe' | 'cascade' | 'reset' | 'unknown';

export interface PlayedDeath {
  player: number;
  // Ms from the pull's start.
  at: number;
  // What killed them, as the log names it; null when it doesn't say.
  killedBy: string | null;
  // When the hit that killed them landed (a fall comes seconds later).
  hitAt?: number;
  // Which time that attack came in the pull (1 the first).
  use?: number;
  // When that was a debuff's damage (Chains of Condemnation): the boss's
  // cast that put the debuff on them, the mechanic it belongs to (Meltdown).
  debuffFrom?: string;
  cause: DeathCause;
  // Who is to blame (players' ids): empty when it's nobody's in particular,
  // or the log can't tell who.
  blame: number[];
  // What happened, in words.
  reason: string;
  // The earlier deaths this one follows from (partners who died before the
  // mechanic, a tether's holder, a dead tank): named, not blamed again.
  inheritsFrom?: number[];
}

// A player's spot in the party, as strategies name them: main and off
// tank, the two healers, the two melee and the two ranged. The light
// parties are MT, H1, M1, R1 and OT, H2, M2, R2.
export type Spot = 'MT' | 'OT' | 'H1' | 'H2' | 'M1' | 'M2' | 'R1' | 'R2';

// Each player's spot, by their id.
export type Spots = Record<number, Spot>;

// Where everyone stood at a moment of the pull, from the log: each player's
// position at their hit closest to it (none when no hit of theirs is near),
// within the bounds of everywhere players stood in the pull, in yalms.
export interface PullSnapshot {
  at: number;
  // The arena's centre and half the side of the square drawn around it, in
  // yalms (x east, y south, as the log has them; turned when `north` is set).
  centre: { x: number; y: number };
  half: number;
  players: { id: number; x: number; y: number }[];
  // The enemies that cast around then (orbs as they popped, the boss), named
  // by what they cast.
  enemies: { name: string; boss: boolean; x: number; y: number }[];
  // The attack whose enemy is drawn at the top (the mechanic's new north);
  // null when it's the arena's north.
  north: string | null;
}

// The players not where the strategy's picture puts their spot when a death's
// hit landed, as clock hours (12 at the map's top): where they were, and
// where their spot is.
export interface OutOfPosition {
  off: { id: number; at: number; want: number }[];
  // Judged by stack (who stood with their own light party), not direction.
  stacks?: boolean;
}

// A mechanic where each pair pops its own orb of a set by order (ORB_RULES):
// the reference orb (the tanks' big one) and the others, counted clockwise
// from it, by role; the sets in the order they come (colours).
export interface OrbRule {
  mechanic: string;
  reference: string;
  orb: string;
  order: string[];
  sets: string[];
}

// Who didn't pop their own orb of a set (orbPops): the orb they popped (0
// the reference, 1.. clockwise from it; null for none) and the one theirs.
export interface OrbPops {
  // The set's colour, when the rule names them.
  set: string | null;
  off: { id: number; popped: number | null; want: number }[];
  // Each player judged, by their own orb.
  want: Record<number, number>;
}

// A death's map, and who was out of position on it: by the strategy's
// picture (placing), or by the orbs they popped (orbs); null when not judged.
export interface DeathMap {
  snapshot: PullSnapshot;
  placing: OutOfPosition | null;
  orbs: OrbPops | null;
  towers: TowerSoaks | null;
  // Each spot's direction in the strategy's picture, when placing was judged by it.
  directions?: Partial<Record<Spot, number>> | null;
}

// A mechanic where each player takes their own tower of a set (TOWER_RULES):
// the mechanic ("Phase / Mechanic"), the tower's attack, towers in a set.
export interface TowerRule {
  mechanic: string;
  tower: string;
  perSet: number;
}

// Who didn't take their own tower (towerSoaks): the tower they took (null
// for none) and theirs, in words ("the north-most tower on the west side").
export interface TowerSoaks {
  off: { id: number; took: string | null; want: string }[];
}

// Where the strategy puts a spot's tower: a side and an end of it.
export interface TowerPlace {
  side: 'west' | 'east';
  end: 'north' | 'south';
}

// What lowHpDeath needs to say why a player low on HP died.
export interface LowHpDeath {
  timeline: ReferencedTimeline;
  hit: TimelineHit;
  player: number;
  // The attack's name, and as reasons put it (which time, when).
  name: string;
  attack: string;
  // Their HP before it, as a share of their max ("43% HP").
  low: string;
  maxHp: number;
  healers: number[];
  // A tank buster on a tank, with the mitigations up on it.
  tankBuster: { up: string[] } | null;
}

// How often a player was blamed over a fight's pulls (`blameTotals`): in how many pulls they were, how many blames,
// and blames per pull.
export interface BlameRow {
  player: number;
  name: string;
  jobs: string[];
  pulls: number;
  blames: number;
  perPull: number;
}

// One pull's part in the blame totals (`pullBlame`): who was in it and whom each counted death blamed. It's all
// `blameTotals` needs, so a pull's timeline can be let go as soon as it's judged.
export interface PullBlame {
  players: { id: number; name: string; job: string | null }[];
  blamed: number[];
}
