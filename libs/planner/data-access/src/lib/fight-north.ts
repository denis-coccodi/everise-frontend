// The mechanics, by fight (wtfdig's key) and wtfdig's mechanic name, that
// players read from a "new north" other than the arena's: the attack whose
// enemy marks it (the death map turns so that enemy is at the top, as the
// strategy's picture is drawn). Taken from the full guides' words; a
// mechanic not listed is drawn with the arena's north up.
export const NEW_NORTH: Record<string, Record<string, string>> = {
  // Enuo (Extreme): the orbs move every pull, and the tanks' big ones
  // (Violent Burst) are the new north: wtfdig's "Pop North (Big) orbs" for
  // the tanks, "CW from Tank orbs" for everyone else (and the user's word).
  ex8: { 'Orb Pops': 'Violent Burst' },
};
