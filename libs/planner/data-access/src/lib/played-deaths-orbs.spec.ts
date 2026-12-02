import type { PullTimeline, TimelineHit } from '@everise/core/api-types';
import { ORB_RULES } from './fight-orbs';
import { orbPops } from './played-deaths-orbs';
import type { Spots } from './played-deaths.model';

const BURST = 50006;
const VIOLENT = 50007;
// MT, OT, H1, H2, M1, M2, R1, R2 are players 1-8.
const spots: Spots = { 1: 'MT', 2: 'OT', 3: 'H1', 4: 'H2', 5: 'M1', 6: 'M2', 7: 'R1', 8: 'R2' };
const EAST = { x: 111, y: 100 };
const SOUTH = { x: 100, y: 111 };
const WEST = { x: 89, y: 100 };
const NORTH = { x: 100, y: 89 };

const cast = (at: number, action: number, position: { x: number; y: number }) => ({
  at,
  source: 342,
  target: -1,
  action,
  castMs: null,
  position,
});
const hit = (at: number, target: number, action: number, sourcePosition: { x: number; y: number }): TimelineHit => ({
  at,
  target,
  source: 342,
  action,
  amount: 70_000,
  unmitigated: 75_000,
  mitigated: 5_000,
  absorbed: 0,
  overkill: 0,
  multiplier: 0.9,
  damageType: 'magic',
  tick: false,
  statuses: [],
  hp: 150_000,
  position: null,
  sourcePosition,
});

// Two sets: the tanks' orb east each time, the others south, west and north
// (1st, 2nd and 3rd clockwise from it). In the first, R2 pops the melee's
// orb (west) with them; in the second, everyone pops their own.
function pull(): PullTimeline {
  const set = (at: number, r2: { x: number; y: number }) => ({
    casts: [
      cast(at, VIOLENT, EAST),
      cast(at + 300, BURST, SOUTH),
      cast(at + 600, BURST, WEST),
      cast(at + 900, BURST, NORTH),
    ],
    hits: [
      hit(at + 100, 1, VIOLENT, EAST),
      hit(at + 100, 2, VIOLENT, EAST),
      hit(at + 400, 3, BURST, SOUTH),
      hit(at + 400, 4, BURST, SOUTH),
      hit(at + 700, 5, BURST, WEST),
      hit(at + 700, 6, BURST, WEST),
      hit(at + 1_000, 7, BURST, NORTH),
      hit(at + 700, 8, BURST, r2),
    ],
  });
  const yellow = set(96_000, WEST);
  const blue = set(101_000, NORTH);
  return {
    players: [1, 2, 3, 4, 5, 6, 7, 8].map((id) => ({ id, name: `Player ${id}` })),
    actions: [
      { id: BURST, name: 'Burst' },
      { id: VIOLENT, name: 'Violent Burst' },
    ],
    enemyCasts: [...yellow.casts, ...blue.casts],
    damage: [...yellow.hits, ...blue.hits],
    deaths: [],
  } as unknown as PullTimeline;
}

describe('orbPops', () => {
  it("names who popped another pair's orb, counting clockwise from the tanks' orb, in the yellow set", () => {
    expect(orbPops(pull(), 97_000, spots, ORB_RULES['ex8'])).toEqual({
      set: 'yellow',
      off: [{ id: 8, popped: 2, want: 3 }],
      want: { 1: 0, 2: 0, 3: 1, 4: 1, 5: 2, 6: 2, 7: 3, 8: 3 },
    });
  });

  it('judges the blue set on its own: everyone at their own orb', () => {
    expect(orbPops(pull(), 102_000, spots, ORB_RULES['ex8'])).toEqual({
      set: 'blue',
      off: [],
      want: { 1: 0, 2: 0, 3: 1, 4: 1, 5: 2, 6: 2, 7: 3, 8: 3 },
    });
  });

  it("judges nothing when a set isn't whole (an orb left unpopped)", () => {
    const t = pull();
    const partial = { ...t, enemyCasts: t.enemyCasts.filter((c) => !(c.at === 96_900)) };
    expect(orbPops(partial, 97_000, spots, ORB_RULES['ex8'])).toBeNull();
  });
});
