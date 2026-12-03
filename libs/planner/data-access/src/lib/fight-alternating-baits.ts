// Baits that come in a run of sets, each set on the players nearest or
// farthest from the boss, each leaving a Vulnerability Up so the next set is
// the other role's: supports and DPS take turns, starting with whoever took
// the first. A player killed by a second one in a row is judged by where
// they stood (the user's rule: first positioning, then baiting).
export const ALTERNATING_BAITS: readonly string[] = [
  // Zelenia (EX4): Witch Hunt's four near/far cone baits from the middle,
  // from clock spots (wtfdig: "Start on clock spot"). The most deaths of any
  // attack on the sampled wipes (104 on 30).
  "Escelons' Fall",
];
