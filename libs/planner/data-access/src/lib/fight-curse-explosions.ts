// Debuffs that explode on the player carrying them when they end, hitting
// everyone near them, each with the attack its explosion is named as in
// the log: a player another's explosion caught is that player's to answer
// for (the user's rule), not the healers'.
export const CURSE_EXPLOSIONS: readonly { curse: string; attack: string }[] = [
  // Vamp Fatale (M9S): in Vamp Stomp everyone's Curse of the Bombpyre ends
  // as they touch the ring, one at a time; going in too early "can hit the
  // adjacent melee with your AoE" (Nukemaru's guide). On the logs, a DRK's
  // explosion caught a DRG, whose own explosion then killed him.
  { curse: 'Curse of the Bombpyre', attack: 'Blast Beat' },
];
