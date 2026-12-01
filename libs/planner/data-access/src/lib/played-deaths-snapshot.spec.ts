import { pullTimeline } from './planner-fixtures';
import { snapshotAt } from './played-deaths-snapshot';

describe('snapshotAt', () => {
  const at = (x: number, y: number) => ({ position: { x, y } });
  const base = pullTimeline();
  const hit = base.damage[0];

  it('places each player at their hit closest to the moment, within where players stood', () => {
    const snapshot = snapshotAt(
      {
        ...base,
        damage: [
          { ...hit, at: 10_000, target: 1, ...at(90, 100) },
          { ...hit, at: 19_000, target: 1, ...at(95, 100) },
          { ...hit, at: 21_000, target: 2, ...at(110, 104) },
        ],
      },
      20_000,
    );

    expect(snapshot?.players).toEqual([
      { id: 1, x: 95, y: 100 },
      { id: 2, x: 110, y: 104 },
    ]);
    expect(snapshot?.bounds).toEqual({ minX: 87, maxX: 113, minY: 97, maxY: 107 });
  });

  it('leaves out a player with no hit near the moment', () => {
    const snapshot = snapshotAt({ ...base, damage: [{ ...hit, at: 60_000, target: 1, ...at(90, 100) }] }, 20_000);
    expect(snapshot?.players).toEqual([]);
  });

  it('gives nothing for a log without positions', () => {
    expect(snapshotAt({ ...base, damage: base.damage.map((h) => ({ ...h, position: null })) }, 20_000)).toBeNull();
  });
});
