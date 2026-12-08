// A fight's strategies from wtfdig (https://wtfdig.info, MIT), as
// the backend serves them (GET /api/planner/strategies/:fight): wtfdig's own
// shapes, kept as it has them (a text or picture can be one, or one per
// variant of the strategy).

// Text or a picture path: one, or one per variant ("hector", "toxic"...).
export type ByVariant = string | Record<string, string>;
// A picture: one, one per variant, or a default with alternatives.
export type StrategyPicture = ByVariant | { default: string; alt?: Record<string, string> };

// What one spot (a role in a light party) does for a mechanic.
export interface SpotStrategy {
  role?: 'Tank' | 'Healer' | 'Melee' | 'Ranged';
  party?: number;
  description?: ByVariant;
  imageUrl?: StrategyPicture;
  // Where the picture marks the spot: circles as x, y and radius, in
  // hundredths of the picture (its middle at 50, 50), or (some EX4
  // strategies) a CSS gradient lit around it: "radial-gradient(circle at 50%
  // 24%, black 9%, ...)" (maskCentre reads both).
  mask?: { circles?: number[][] } | string;
}

export interface MechanicStrategy {
  mechanic: string;
  description?: ByVariant;
  action?: ByVariant;
  notes?: ByVariant;
  imageUrl?: StrategyPicture;
  strats?: SpotStrategy[];
}

export interface PhaseStrategy {
  phaseName: string;
  description?: ByVariant;
  imageUrl?: StrategyPicture;
  // The mechanics, or several sets of them by a choice within the strategy.
  mechs?: MechanicStrategy[] | Record<string, MechanicStrategy[]>;
}

export interface FightStrategy {
  stratName: string;
  description: ByVariant;
  stratUrl: ByVariant;
  strats: PhaseStrategy[];
}

// A fight wtfdig covers: its key ("ex8"), the duty's name and its strategies.
export interface WtfdigFight {
  key: string;
  patch: string;
  title: string;
  strategies: FightStrategy[];
  // The FFLogs encounter of the pull it was read for (StrategiesStore sets
  // it; wtfdig's file doesn't have it).
  encounter?: number;
}

// GET /api/planner/strategies: the fight for each FFLogs encounter, the
// wtfdig commit the data was read at, and wtfdig's licence.
export interface WtfdigIndex {
  source: string;
  commit: string;
  license: string;
  encounters: Record<string, string>;
}

// What the strategy says about a death's mechanic, for the player's spot.
export interface DeathGuide {
  // The mechanic and the phase it's in (names repeat across phases).
  phase: string;
  mechanic: string;
  // What the mechanic does, and what their spot does in it.
  about: string;
  spot: string;
  // The picture's path under the backend's /planner/pictures (from R2), if any.
  picture: string | null;
}

// A fight's alias: the log's attacks and the mechanic they belong to (strategy-aliases.ts).
export interface StrategyAlias {
  attacks: string[];
  mechanic: string | string[];
  uses?: number[];
  // The FFLogs encounters it holds for, where one wtfdig fight covers several
  // (M12S's two halves) and an attack comes in more than one.
  encounters?: number[];
  // The enemy casts it follows, for an attack that belongs to whichever of
  // several came last before it (M8S's Wolves' Reign: Eminent Reign or
  // Revolutionary Reign), or only to its part of the fight (M7S's Thorns of
  // Death once Debris Deathmatch is cast). Of an attack's aliases with
  // `after`, the one whose cast came last before the hit holds.
  after?: string[];
}

// When each enemy cast last came before a hit, by name (castsBefore).
export type CastsBefore = ReadonlyMap<string, number>;
