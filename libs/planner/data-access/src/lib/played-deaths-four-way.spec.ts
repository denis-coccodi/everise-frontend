import type { PullTimeline } from '@everise/core/api-types';
import { fourWayStackDeath } from './played-deaths-four-way';

// M1S's Quadruple Swipe as on a wipe's log (7MVnGTBWFHkq6b8a#24): pairs
// east (4, 8), south (2, 6) and west (3, 5); the DRK (1) took theirs in
// the middle, on the west pair, and the BRD (7) stood north alone. 3 took
// both stacks as one hit, 5 and 1 as two.
const SWIPE = 37_000;
const hit = (target: number, x: number, y: number, unmitigated = 100_000, at = 90_000) => ({
  action: SWIPE,
  target,
  at,
  tick: false,
  amount: unmitigated,
  unmitigated,
  position: { x, y },
});
const swipe = (middle: { x: number; y: number }) =>
  ({
    actions: [{ id: SWIPE, name: 'Quadruple Swipe' }],
    enemyCasts: [{ at: 84_000, action: SWIPE, source: 12, position: { x: 100, y: 100 } }],
    damage: [
      hit(4, 105.5, 99.7),
      hit(8, 103, 100.1),
      hit(2, 100, 105.8),
      hit(6, 100, 105),
      hit(3, 93.4, 99.9, 2_160_000),
      hit(5, 93.7, 100.2),
      hit(5, 93.7, 100.2, 2_200_000, 90_040),
      hit(1, middle.x, middle.y),
      hit(1, middle.x, middle.y, 1_360_000, 90_080),
    ],
  }) as unknown as PullTimeline;
const list = (ids: number[]) => ids.map((id) => `Player ${id}`).join(' and ');
const read = (player: number, middle = { x: 98.5, y: 99.4 }) =>
  fourWayStackDeath(swipe(middle), player, { at: 90_000, name: 'Quadruple Swipe' }, 'Quadruple Swipe', list);

describe('fourWayStackDeath', () => {
  it('blames a pair that died to two stacks on the stack that stood off its direction', () => {
    expect(read(3)).toEqual({
      cause: 'failed',
      blame: [1],
      reason:
        'Quadruple Swipe puts four stacks on the party, each taken in its own direction from the boss, 90° from the next (as the other stacks stood). Player 1 stood off theirs (in the middle), on another stack, so Player 3 took two stacks at once.',
    });
    expect(read(1)?.blame).toEqual([1]);
  });

  it('blames a stack taken between two directions too', () => {
    expect(read(5, { x: 95, y: 95 })?.blame).toEqual([1]);
  });

  it('leaves it to the usual reading when nobody in two stacks stood off, or for other attacks', () => {
    expect(read(5, { x: 100, y: 94.7 })).toBeNull();
    expect(read(2)).toBeNull();
    expect(
      fourWayStackDeath(swipe({ x: 98.5, y: 99.4 }), 3, { at: 90_000, name: 'Double Swipe' }, 'Double Swipe', list),
    ).toBeNull();
  });
});
