// Tethers that pass to another player when the one holding them dies, by
// the names of the statuses that show them on a player (each one fight's):
// a player they kill soon after picking one up that way is the holder's
// death passed on (the user's rule: dead partners pass on their blame).
export const PASSED_TETHERS: readonly string[] = [
  // Brute Abombinator (M7S): Debris Deathmatch's wall tethers, their level
  // by how far they're stretched. When a ranged holding one dies it snaps
  // onto a melee, who dies to a fourth-level tick "before they even have
  // time to react" (Hector's guide); on the logs, 1 to 4 s after the death.
  'Thorns of Death I',
  'Thorns of Death II',
  'Thorns of Death III',
  'Thorns of Death IV',
];
