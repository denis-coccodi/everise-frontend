import { pullTimeline } from './planner-fixtures';
import { snapshotAt } from './played-deaths-snapshot';

describe('snapshotAt', () => {
  const at = (x: number, y: number) => ({ position: { x, y } });
  const base = pullTimeline();
  const hit = base.damage[0];
  const cast = (time: number, source: number, action: number, x: number, y: number) => ({
    at: time,
    source,
    target: null,
    action,
    castMs: null,
    position: { x, y },
  });
  const round = (n: number) => Math.round(n * 100) / 100;

  it("places each player where they were hit or acted closest to the moment, within 1.5 s, around the arena's centre", () => {
    const snapshot = snapshotAt(
      {
        ...base,
        damage: [
          { ...hit, at: 18_000, target: 1, ...at(90, 100) },
          { ...hit, at: 21_000, target: 2, ...at(110, 104) },
          // Too long before: left out.
          { ...hit, at: 10_000, target: 3, ...at(100, 90) },
        ],
        // Player 1 cast nearer the moment than their hit: placed there.
        playerCasts: [cast(19_500, 1, 7535, 95, 100)],
        enemyCasts: [],
      },
      20_000,
    );

    expect(snapshot?.players).toEqual([
      { id: 1, x: 95, y: 100 },
      { id: 2, x: 110, y: 104 },
    ]);
    expect(snapshot?.centre).toEqual({ x: 100, y: 100 });
    // The farthest (player 2, ~10.8 y from the centre) plus 3 y of room.
    expect(round(snapshot?.half ?? 0)).toBe(round(Math.hypot(10, 4) + 3));
    expect(snapshot?.north).toBeNull();
  });

  it('draws the enemies that cast around then, by what they cast: the orbs where they popped', () => {
    const snapshot = snapshotAt(
      {
        ...base,
        actions: [...base.actions, { id: 50006, name: 'Burst' }],
        damage: [{ ...hit, at: 20_000, target: 1, ...at(90, 100) }],
        playerCasts: [],
        enemyCasts: [cast(19_000, 342, 50006, 89, 100), cast(30_000, 342, 50006, 111, 100)],
      },
      20_000,
    );
    expect(snapshot?.enemies).toEqual([{ name: 'Burst', boss: false, x: 89, y: 100 }]);
  });

  it("turns the map so the mechanic's new north (the tanks' orb) is at the top", () => {
    const snapshot = snapshotAt(
      {
        ...base,
        actions: [...base.actions, { id: 50007, name: 'Violent Burst' }],
        // The tanks' orb due east, a player due south.
        damage: [{ ...hit, at: 20_000, target: 1, ...at(100, 110) }],
        playerCasts: [],
        enemyCasts: [cast(19_500, 343, 50007, 111, 100)],
      },
      20_000,
      'Violent Burst',
    );
    const orb = snapshot!.enemies[0];
    const player = snapshot!.players[0];
    // Turned a quarter anticlockwise: the orb straight up, the player east.
    expect([round(orb.x), round(orb.y)]).toEqual([100, 89]);
    expect([round(player.x), round(player.y)]).toEqual([110, 100]);
    expect(snapshot?.north).toBe('Violent Burst');
  });

  it('gives nothing when the log places nobody near the moment', () => {
    const snapshot = snapshotAt(
      { ...base, damage: [{ ...hit, at: 60_000, target: 1, ...at(90, 100) }], playerCasts: [] },
      20_000,
    );
    expect(snapshot).toBeNull();
  });
});
