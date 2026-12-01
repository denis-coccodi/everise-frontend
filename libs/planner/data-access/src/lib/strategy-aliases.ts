// The log's attacks wtfdig names otherwise, by fight (wtfdig's key): which
// mechanic of its strategies each belongs to. Checked by hand against real
// logs and wtfdig's own timeline of the fight; matching by name does the
// rest (deathGuide). Add a fight's when a death shows no guide for an
// attack its strategy does cover.
export const STRATEGY_ALIASES: Record<string, { attacks: string[]; mechanic: string }[]> = {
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
