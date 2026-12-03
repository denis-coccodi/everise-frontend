// Attacks that come as tethers on players for the tanks to take over (by
// their names, each one fight's): a non-tank killed by one is the tanks'
// death to answer for (the user's rule, 2026-12-03).
export const TANK_TETHERS: readonly string[] = [
  // Zelenia (EX4): two non-tanks get a tether that ends in a conal tank
  // buster (Icy Veins: "need to be picked up by tanks").
  'Specter of the Lost',
  // Zoraal Ja (EX2): two tank buster tethers that "need to be picked up by
  // both tanks", who take them to a quadrant apart from the party as they
  // cleave around them (Hector's guide). 8 of its 11 deaths on 19 wipes were
  // non-tanks.
  'Regicidal Rage',
  // The Tyrant (M11S): in Meteorain, portals tether the meteors and "have
  // your tanks positioned to pick up these tethers" (Hector's guide); a Bard
  // took one in place of the second tank and died to it.
  'Foregone Fatality',
];
