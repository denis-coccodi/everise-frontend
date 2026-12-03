import type { PullTimeline } from '@everise/core/api-types';
import { passedTetherDeath, tankTetherDeath } from './played-deaths-tethers';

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

// M7S's Debris Deathmatch as on a wipe's log: ranged 6 holds a wall tether
// (its level rising as it's stretched) and dies at 8:21.2; it snaps onto
// melee 5 2.4 s later, who dies to it.
const thorns = (status: number, target: number, from: number, to: number) => ({
  status,
  source: -1,
  target,
  from,
  to,
  stacks: null,
  shield: null,
});
const passing = {
  statuses: [
    { id: 4467, name: 'Thorns of Death II' },
    { id: 4468, name: 'Thorns of Death III' },
    { id: 4469, name: 'Thorns of Death IV' },
  ],
  auras: [
    thorns(4467, 6, 484_400, 499_300),
    thorns(4468, 6, 499_300, 500_600),
    thorns(4469, 6, 500_600, 501_200),
    thorns(4469, 5, 503_600, 505_000),
  ],
  deaths: [
    { player: 6, at: 501_200 },
    { player: 5, at: 505_000 },
  ],
} as unknown as PullTimeline;
const who = (id: number) => `Player ${id}`;

describe('passedTetherDeath', () => {
  it("blames a player killed by a tether passed on by its holder's death as that death", () => {
    expect(passedTetherDeath(passing, 5, 504_900, 'Thorns of Death IV', who)).toEqual({
      cause: 'earlierMistake',
      blame: [],
      inheritsFrom: [6],
      reason:
        'Thorns of Death IV is a tether that passes on when its holder dies: it reached them when Player 6, who held it, died.',
    });
  });

  it('leaves the first holder, and a tether picked up long after a death, to the usual reading', () => {
    expect(passedTetherDeath(passing, 6, 501_100, 'Thorns of Death IV', who)).toBeNull();
    const late = { ...passing, auras: [...passing.auras.slice(0, 3), thorns(4469, 5, 508_000, 510_000)] };
    expect(passedTetherDeath(late, 5, 509_900, 'Thorns of Death IV', who)).toBeNull();
  });
});
