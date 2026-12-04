// Towers the tanks take in turns, hit after hit, each with the attack that
// comes when nobody takes a hit: a hit left untaken is on the tank whose
// turn it was (the user's rule); the deaths of players who took the tower
// after it, filling in for the tanks, snowball from it and blame nobody.
export const TANK_TOWERS: readonly { tower: string; missed: string }[] = [
  // Rathalos (EX1): a six-hit tank tower, the tanks alternating (Hector's
  // guide). On the logs (HfaMZnwqmtKJhBDG#10, #3) the PLD stood out of the
  // 3rd hit, its Unmitigated Explosion killed the DRK (still vulnerable
  // from the 2nd), and the players who took the last hits died.
  { tower: 'Mountain Fire', missed: 'Unmitigated Explosion' },
];
