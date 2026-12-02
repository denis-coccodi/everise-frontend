import type { PullTimeline, TimelineHit } from '@everise/core/api-types';
import { TOWER_RULES } from './fight-towers';
import type { Spots, TowerPlace } from './played-deaths.model';
import { towerPlace, towerSoaks } from './played-deaths-towers';

const SHADOW = 50100;
// MT, OT, H1, H2, M1, M2, R1, R2 are players 1-8.
const spots: Spots = { 1: 'MT', 2: 'OT', 3: 'H1', 4: 'H2', 5: 'M1', 6: 'M2', 7: 'R1', 8: 'R2' };
// Hector's: the tanks and ranged north-most, the healers and melee south-most,
// light party 1 west, light party 2 east (OT and M2 south-most east).
const places: Record<string, TowerPlace> = {
  MT: { side: 'west', end: 'north' },
  R1: { side: 'west', end: 'north' },
  H1: { side: 'west', end: 'south' },
  M1: { side: 'west', end: 'south' },
  H2: { side: 'east', end: 'north' },
  R2: { side: 'east', end: 'north' },
  OT: { side: 'east', end: 'south' },
  M2: { side: 'east', end: 'south' },
};
const NW = { x: 90, y: 77 };
const WNW = { x: 77, y: 90 };
const NE = { x: 110, y: 77 };
const ENE = { x: 123, y: 90 };

const cast = (at: number, position: { x: number; y: number }) => ({
  at,
  source: 340,
  target: -1,
  action: SHADOW,
  castMs: 0,
  position,
});
const soak = (target: number, sourcePosition: { x: number; y: number }): TimelineHit =>
  ({ at: 186_500, target, action: SHADOW, tick: false, sourcePosition }) as TimelineHit;

// The supports' set: four towers, two each side; H1 and MT swapped theirs.
const pull = (soaks: TimelineHit[]) =>
  ({
    players: [1, 2, 3, 4, 5, 6, 7, 8].map((id) => ({ id, name: `Player ${id}` })),
    actions: [{ id: SHADOW, name: 'Empty Shadow' }],
    enemyCasts: [cast(185_800, NW), cast(185_800, WNW), cast(185_800, NE), cast(185_800, ENE)],
    damage: soaks,
    deaths: [],
  }) as unknown as PullTimeline;

describe('towerPlace', () => {
  it("reads a spot's tower from the strategy's words", () => {
    expect(towerPlace('Take Northmost tower on West side')).toEqual({ side: 'west', end: 'north' });
    expect(towerPlace('Take Southmost tower on East side')).toEqual({ side: 'east', end: 'south' });
    expect(towerPlace('Take 1st tower CW from A')).toBeNull();
  });
});

describe('towerSoaks', () => {
  it('names who took another tower than theirs, in the set of the group that soaked it', () => {
    const swapped = pull([soak(1, WNW), soak(3, NW), soak(4, NE), soak(2, ENE)]);
    expect(towerSoaks(swapped, 186_500, spots, TOWER_RULES['ex8'], places)).toEqual({
      off: [
        { id: 1, took: 'the south-most tower on the west side', want: 'the north-most tower on the west side' },
        { id: 3, took: 'the north-most tower on the west side', want: 'the south-most tower on the west side' },
      ],
    });
  });

  it('names who took no tower, and nobody of the other group', () => {
    const missed = pull([soak(1, NW), soak(3, WNW), soak(4, NE)]);
    expect(towerSoaks(missed, 186_500, spots, TOWER_RULES['ex8'], places)).toEqual({
      off: [{ id: 2, took: null, want: 'the south-most tower on the east side' }],
    });
  });
});
