import type { PullTimeline, TimelineHit } from '@everise/core/api-types';
import { debuffFrom } from './played-deaths-debuff';

const CHAINS = 4562;
const MELTDOWN = 50040;

const hit = (action: number): TimelineHit => ({
  at: 46_500,
  target: 7,
  source: 334,
  action,
  amount: 36_000,
  unmitigated: 36_000,
  mitigated: 0,
  absorbed: 0,
  overkill: 0,
  multiplier: null,
  damageType: null,
  tick: true,
  statuses: [],
  hp: 100_000,
  position: null,
  sourcePosition: null,
});

// Enuo casts Meltdown, which chains everyone (Chains of Condemnation); the
// chains' damage is logged under the status's id plus 1,000,000.
const timeline = {
  actions: [
    { id: MELTDOWN, name: 'Meltdown' },
    { id: 1_000_000 + CHAINS, name: 'Chains of Condemnation' },
    { id: 50_049, name: 'Naught Wakes' },
  ],
  enemyCasts: [
    { at: 40_000, source: 334, target: -1, action: 50_049, castMs: 4_700 },
    { at: 46_231, source: 334, target: -1, action: MELTDOWN, castMs: 0 },
  ],
  auras: [{ status: CHAINS, source: 334, target: 7, from: 46_231, to: 48_193, stacks: null, shield: null }],
} as unknown as PullTimeline;

describe('debuffFrom', () => {
  it("names the boss's cast that put the debuff dealing the damage on the player", () => {
    expect(debuffFrom(timeline, hit(1_000_000 + CHAINS))).toBe('Meltdown');
  });

  it('gives nothing for a hit that is no debuff', () => {
    expect(debuffFrom(timeline, hit(MELTDOWN))).toBeNull();
  });
});
