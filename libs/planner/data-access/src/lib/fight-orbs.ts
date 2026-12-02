import type { OrbRule } from './played-deaths.model';

// The mechanics, by fight (wtfdig's key), where each pair pops its own orb
// of a set by order round the arena (played-deaths-orbs.ts), not where a
// picture puts them: the orbs move every pull.
export const ORB_RULES: Record<string, OrbRule> = {
  // Enuo (Extreme): the yellow-tethered orbs pop first, then the blue ones,
  // each pair (the tanks, the healers, the melee, the ranged) one of each.
  // The tanks pop their big orb (Violent Burst); the others count clockwise
  // from it per colour: the healers the 1st, the melee the 2nd, the ranged
  // the 3rd (wtfdig: "Pop 1st/2nd/3rd CW from Tank orbs", "Calculate THMR
  // independently per color"; the user, 2026-12-02).
  ex8: {
    mechanic: 'Orb Pops',
    reference: 'Violent Burst',
    orb: 'Burst',
    order: ['Healer', 'Melee', 'Ranged'],
    sets: ['yellow', 'blue'],
  },
};
