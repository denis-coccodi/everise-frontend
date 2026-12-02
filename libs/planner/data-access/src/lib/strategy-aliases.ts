import type { StrategyAlias } from './fight-strategy.model';

// The log's attacks wtfdig names otherwise, by fight (wtfdig's key): which
// mechanic of its strategies each belongs to. Checked by hand against real
// logs, cactbot's timeline and triggers of the fight and the guides;
// matching by name does the rest (deathGuide). A mechanic is "Phase /
// Mechanic" (names repeat across phases) or a name alone, and may list
// others to try in order (strategies that name it otherwise); `uses` keeps
// an alias to some times of the attack in the pull (the 1st, the 2nd...),
// for an attack that belongs to different mechanics over the fight.
export const STRATEGY_ALIASES: Record<string, StrategyAlias[]> = {
  // Enuo (Extreme), checked on the user's logs: the orbs popped in Gaze of
  // the Void, the tanks' big ones included, and Big Burst for one popped
  // wrong; the intermission's towers (wtfdig's First and Second Towers, 3:04
  // and 3:35).
  ex8: [
    { attacks: ['Burst', 'Violent Burst', 'Big Burst'], mechanic: 'Orb Pops' },
    { attacks: ['Empty Shadow', 'Voidal Turbulence'], mechanic: 'Towers' },
    // The void orbs' line AoEs at the healers, the tanks in front: Return to
    // Nothing (two orbs, a light party behind each tank), Great Return to
    // Nothing (one, both tanks in front).
    { attacks: ['Return to Nothing', 'Great Return to Nothing'], mechanic: 'Tethers/Wild Charge' },
  ],
};
