// Wild charges: line stacks charged from where the attack's casts stand,
// one line per cast, whose first player in line takes far more than the
// rest (the near hit), for a tank to take in front. A non-tank killed by
// it is the tanks' unless they stood out in front of their line on their
// own (the user's rule: tanks keep uptime, so they can't always stand fully
// out; a healer far out towards the charge is the healer's to answer for).
export const WILD_CHARGES: readonly string[] = [
  // The Void (EX8): two lines, one per light party; on the logs the first
  // in line took about 660k unmitigated, the others about 180k, and a
  // Scholar died first in a line the Dark Knight never joined.
  'Return to Nothing',
];
