import type { DeathCause } from '@everise/planner/data-access';

// Each cause in a word or two, for the list.
export const CAUSES: Record<DeathCause, string> = {
  failed: 'Failed the mechanic',
  missedShare: 'Others missed a share',
  earlierMistake: 'Earlier mistake',
  shortfall: 'Not enough HP or mitigation',
  wipe: 'Enrage',
  cascade: 'Wipe under way',
  reset: 'Left to restart',
  unknown: 'Unknown',
};
