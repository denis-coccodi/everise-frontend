import type { StrategyAlias } from './fight-strategy.model';
import { EXTREME_ALIASES } from './strategy-aliases-extreme';
import { M12S_ALIASES } from './strategy-aliases-m12s';
import { SAVAGE_ALIASES } from './strategy-aliases-savage';

// The log's attacks wtfdig names otherwise, by fight (wtfdig's key): which
// mechanic of its strategies each belongs to. Checked by hand against real
// logs, cactbot's timeline and triggers of the fight and the guides;
// matching by name does the rest (deathGuide). A mechanic is "Phase /
// Mechanic" (names repeat across phases) or a name alone, and may list
// others to try in order (strategies that name it otherwise); `uses` keeps
// an alias to some times of the attack in the pull (the 1st, the 2nd...),
// for an attack that belongs to different mechanics over the fight, and
// `encounters` to some FFLogs encounters, where a wtfdig fight has several.
export const STRATEGY_ALIASES: Record<string, StrategyAlias[]> = {
  ...EXTREME_ALIASES,
  ...SAVAGE_ALIASES,
  m12s: M12S_ALIASES,
};
