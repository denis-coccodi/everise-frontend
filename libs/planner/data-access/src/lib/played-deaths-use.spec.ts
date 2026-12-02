import type { PullTimeline } from '@everise/core/api-types';
import { useOf } from './played-deaths-label';

const cast = (at: number) => ({ at, source: 13, target: -1, action: 900, castMs: 3_000, position: null });
const hit = (at: number) => ({ at, target: 1, action: 900, tick: false });

describe('useOf', () => {
  it("counts which time an attack came by the boss's casts, whether anyone was hit or not", () => {
    // Cast three times (landing at 0:13, 0:43, 1:13); only the third hits anyone.
    const timeline = {
      actions: [{ id: 900, name: 'Half Moon' }],
      enemyCasts: [cast(10_000), cast(40_000), cast(70_000)],
      damage: [hit(73_000)],
    } as unknown as PullTimeline;
    expect(useOf(timeline, 'Half Moon', 73_000)).toBe(3);
    expect(useOf(timeline, 'Half Moon', 43_500)).toBe(2);
  });

  it('counts by hits for an attack never cast', () => {
    const timeline = {
      actions: [{ id: 900, name: 'Explosion' }],
      enemyCasts: [],
      damage: [hit(10_000), hit(10_500), hit(40_000)],
    } as unknown as PullTimeline;
    expect(useOf(timeline, 'Explosion', 40_000)).toBe(2);
  });
});
