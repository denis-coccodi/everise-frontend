import type { PullTimeline } from '@everise/core/api-types';
import { tankTetherDeath } from './played-deaths-tethers';

// Tanks 1 and 2, a healer 3 and a melee 5: only who is a tank is read.
const timeline = {
  players: [
    { id: 1, role: 'tank' },
    { id: 2, role: 'tank' },
    { id: 3, role: 'healer' },
    { id: 5, role: 'melee' },
  ],
} as unknown as PullTimeline;
const list = (ids: number[]) => ids.map((id) => `Player ${id}`).join(' and ');
const attack = 'Specter of the Lost (the 1st time this pull, at 0:45)';

describe('tankTetherDeath', () => {
  it('puts a non-tank killed by a tank tether on the tanks alive', () => {
    expect(tankTetherDeath(timeline, 5, 'Specter of the Lost', attack, [1, 2, 3, 5], list)).toEqual({
      cause: 'missedShare',
      blame: [1, 2],
      inheritsFrom: [],
      reason:
        "Specter of the Lost (the 1st time this pull, at 0:45) is a tank buster tethered to non-tanks for the tanks to take over: it reached them instead, so it's on Player 1 and Player 2.",
    });
  });

  it('passes a dead tank on as their own death', () => {
    const death = tankTetherDeath(timeline, 3, 'Specter of the Lost', attack, [2, 3, 5], list);
    expect([death?.blame, death?.inheritsFrom]).toEqual([[2], [1]]);
    expect(death?.reason).toContain("so it's on Player 2 (Player 1 was already dead).");
  });

  it('leaves a tank killed by it, and any other attack, to the usual reading', () => {
    expect(tankTetherDeath(timeline, 1, 'Specter of the Lost', attack, [1, 2, 3, 5], list)).toBeNull();
    expect(tankTetherDeath(timeline, 5, 'Stock Break', attack, [1, 2, 3, 5], list)).toBeNull();
  });
});
