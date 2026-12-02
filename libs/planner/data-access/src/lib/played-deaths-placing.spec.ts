import type { DeathMap, PlayedDeath, PullSnapshot, Spots } from './played-deaths.model';
import { blameByPlacing } from './played-deaths-placing';

// MT, OT, H1, H2, M1, M2, R1, R2 are players 1-8.
const spots: Spots = { 1: 'MT', 2: 'OT', 3: 'H1', 4: 'H2', 5: 'M1', 6: 'M2', 7: 'R1', 8: 'R2' };
const nameOf = (id: number) => `Player ${id} (${spots[id]})`;
const snapshot: PullSnapshot = {
  at: 97_000,
  centre: { x: 100, y: 100 },
  half: 15,
  players: [],
  enemies: [],
  north: null,
};
// Each player's own orb: the tanks the big one (0), the healers the 1st,
// the melee the 2nd, the ranged the 3rd.
const want = { 1: 0, 2: 0, 3: 1, 4: 1, 5: 2, 6: 2, 7: 3, 8: 3 };
const orbs = (off: { id: number; popped: number | null; want: number }[]): DeathMap => ({
  snapshot,
  placing: null,
  orbs: { set: 'yellow', off, want },
});
const death = (player: number, extra: Partial<PlayedDeath> = {}): PlayedDeath => ({
  player,
  at: 98_000,
  killedBy: 'Burst',
  cause: 'missedShare',
  blame: [],
  reason: 'Burst is theirs to take with someone, who wasn’t in it.',
  ...extra,
});

describe('blameByPlacing', () => {
  it('blames a player who died out of their place, not the partners missing from where they were', () => {
    // M2 popped the ranged's orb, alone; M1 is blamed for not being with them.
    const placed = blameByPlacing(death(6, { blame: [5] }), orbs([{ id: 6, popped: 3, want: 2 }]), spots, nameOf);
    expect([placed.cause, placed.blame]).toEqual(['failed', [6]]);
    expect(placed.reason).toBe(
      "In the yellow set, Player 6 (M2) popped the ranged's orb (3rd clockwise from the tanks'), where M2 pops the melee's (2nd). That's not their place by the strategy, so they took it without their partners.",
    );
  });

  it('blames the partner who popped another orb, when the one who died was in their place', () => {
    // R1 died alone at the ranged's orb; R2 popped the melee's.
    const placed = blameByPlacing(
      death(7, { cause: 'shortfall', blame: [3, 4] }),
      orbs([{ id: 8, popped: 2, want: 3 }]),
      spots,
      nameOf,
    );
    expect([placed.cause, placed.blame]).toEqual(['missedShare', [8]]);
    expect(placed.reason).toContain("By the strategy, the ones whose place was with them weren't:");
  });

  it('blames a member of their light party who stood in the other stack', () => {
    const stack: DeathMap = { snapshot, orbs: null, placing: { off: [{ id: 2, at: 7, want: 3 }], stacks: true } };
    const placed = blameByPlacing(death(6, { blame: [8] }), stack, spots, nameOf);
    expect([placed.cause, placed.blame]).toEqual(['missedShare', [2]]);
    expect(placed.reason).toContain('Player 2 (OT) stood in the other stack');
  });

  it('leaves a death as it was when the blame is the same, or for an enrage', () => {
    const same = death(7, { blame: [8] });
    expect(blameByPlacing(same, orbs([{ id: 8, popped: null, want: 3 }]), spots, nameOf)).toBe(same);
    const enrage = death(6, { cause: 'wipe' });
    expect(blameByPlacing(enrage, orbs([{ id: 6, popped: 3, want: 2 }]), spots, nameOf)).toBe(enrage);
  });
});
