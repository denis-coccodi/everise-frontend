// The attacks, by fight (wtfdig's key), known to push a player out of the
// arena: a death with no attacker in the log soon after one of them is that
// push (played-deaths-fall.ts). Only attacks known to always do it: in other
// fights a player can as well walk off after taking damage, so no fall is
// assumed there.
export const KNOCKBACKS: Record<string, string[]> = {
  // Enuo (Extreme): an orb popped alone pushes the player out whatever
  // anti-knockback they used, the tanks' big ones (Violent Burst) too (the
  // user's word, 2026-12-01); every such death on their logs came 2.3-2.5 s
  // after it.
  ex8: ['Burst', 'Violent Burst'],
  // Black Cat (M1S): the uppercut (Elevate and Eviscerate) knocks its target a tile forward, the clone's
  // plus-shaped Impact knocks off anyone in line with it, and Shockwave (knockback immunity doesn't stop
  // it) throws everyone: onto a broken tile or off the platform, they fall (the community wiki's guide).
  m1s: ['Elevate and Eviscerate', 'Impact', 'Shockwave'],
  // Wicked Thunder (M4S): Switch of Tides (immunity doesn't stop it) and Cannonbolt, which throws the
  // party onto the south platform (the community wiki's guide).
  m4s: ['Switch of Tides', 'Cannonbolt'],
};
