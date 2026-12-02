import type { WtfdigFight } from './fight-strategy.model';
import { spotDirections } from './fight-strategy';
import type { PullSnapshot, Spot, Spots } from './played-deaths.model';
import { outOfPosition } from './played-deaths-position';

// Meltdown's clock spread as Hector draws it: each spot at its own clock
// hour (MT 12, R2 1:30, H2 3, M2 4:30, OT 6, M1 7:30, H1 9, R1 10:30).
const SPOTS: Spot[] = ['MT', 'R2', 'H2', 'M2', 'OT', 'M1', 'H1', 'R1'];
const angleOf = (i: number) => (i * Math.PI) / 4;
const mark = (i: number) => [50 + 25 * Math.sin(angleOf(i)), 50 - 25 * Math.cos(angleOf(i)), 5];
const ROLES: Record<Spot, ['Tank' | 'Healer' | 'Melee' | 'Ranged', number]> = {
  MT: ['Tank', 1],
  OT: ['Tank', 2],
  H1: ['Healer', 1],
  H2: ['Healer', 2],
  M1: ['Melee', 1],
  M2: ['Melee', 2],
  R1: ['Ranged', 1],
  R2: ['Ranged', 2],
};
const fight: WtfdigFight = {
  key: 'ex8',
  patch: '75',
  title: 'The Unmaking (Extreme)',
  strategies: [
    {
      stratName: 'hector',
      description: '',
      stratUrl: '',
      strats: [
        {
          phaseName: 'Meltdown',
          mechs: [
            {
              mechanic: 'Spread',
              description: 'Spread to clocks',
              strats: [
                ...SPOTS.map((spot, i) => ({
                  role: ROLES[spot][0],
                  party: ROLES[spot][1],
                  mask: { circles: [mark(i)] },
                })),
              ],
            },
            // A mark in the picture's middle: no direction.
            {
              mechanic: 'Stack',
              description: 'Stack middle',
              strats: [{ role: 'Tank', party: 1, mask: { circles: [[51, 50, 9]] } }],
            },
          ],
        },
      ],
    },
  ],
};

describe('spotDirections', () => {
  it("gives each spot's direction where the picture marks it, clockwise from the top", () => {
    const directions = spotDirections(fight, 'hector', 'Spread')!;
    expect(directions.MT).toBeCloseTo(0);
    expect(directions.H2).toBeCloseTo(Math.PI / 2);
    expect(directions.OT).toBeCloseTo(Math.PI);
  });

  it('leaves out marks in the middle, and gives nothing for a mechanic without marks', () => {
    expect(spotDirections(fight, 'hector', 'Stack')).toBeNull();
    expect(spotDirections(fight, 'hector', 'Unknown')).toBeNull();
  });
});

describe('outOfPosition', () => {
  const spots: Spots = Object.fromEntries(SPOTS.map((s, i) => [i + 1, s]));
  // Player i+1 at spot SPOTS[i], 15 yalms out at `angles[i]`.
  const snapshot = (angles: number[]): PullSnapshot => ({
    at: 51_000,
    centre: { x: 100, y: 100 },
    half: 20,
    players: angles.map((a, i) => ({ id: i + 1, x: 100 + 15 * Math.sin(a), y: 100 - 15 * Math.cos(a) })),
    enemies: [],
    north: null,
  });
  const directions = spotDirections(fight, 'hector', 'Spread')!;
  const right = SPOTS.map((_, i) => angleOf(i));

  it('names nobody when everyone stood where the picture puts their spot', () => {
    expect(outOfPosition(snapshot(right), directions, spots)).toEqual({ off: [] });
  });

  it("names a player nearer another spot's direction than their own, with both as clock hours", () => {
    // R2 (player 2) stood at 6 o'clock, OT's.
    const angles = [...right];
    angles[1] = Math.PI;
    expect(outOfPosition(snapshot(angles), directions, spots)).toEqual({ off: [{ id: 2, at: 6, want: 2 }] });
  });

  it("judges nobody when most of the party doesn't stand as the picture has it: another layout", () => {
    // Everyone a quarter turn round from the picture.
    const turned = right.map((a) => a + Math.PI / 2);
    expect(outOfPosition(snapshot(turned), directions, spots)).toBeNull();
  });

  it('judges stacks (a light party on one mark) by who stood with their own, wherever the stacks were', () => {
    // Light party 1 (MT, H1, M1, R1) on the west mark, light party 2 on the
    // east one; the stacks landed south-west and south-east, and OT stood
    // in light party 1's.
    const west = -Math.PI / 2;
    const east = Math.PI / 2;
    const stackDirections = { MT: west, H1: west, M1: west, R1: west, OT: east, H2: east, M2: east, R2: east };
    const lp: Spots = { 1: 'MT', 2: 'OT', 3: 'H1', 4: 'H2', 5: 'M1', 6: 'M2', 7: 'R1', 8: 'R2' };
    const at = (id: number, x: number) => ({ id, x, y: 106 });
    const shot: PullSnapshot = {
      at: 125_000,
      centre: { x: 100, y: 100 },
      half: 15,
      players: [at(1, 97), at(3, 97.5), at(5, 98), at(7, 98.5), at(2, 98.2), at(4, 104), at(6, 104.5), at(8, 105)],
      enemies: [],
      north: null,
    };
    expect(outOfPosition(shot, stackDirections, lp)).toEqual({ off: [{ id: 2, at: 7, want: 3 }], stacks: true });
  });

  it('leaves out a player in the middle: no direction to tell', () => {
    const shot = snapshot(right);
    shot.players[0] = { id: 1, x: 101, y: 100 };
    expect(outOfPosition(shot, directions, spots)).toEqual({ off: [] });
  });
});
