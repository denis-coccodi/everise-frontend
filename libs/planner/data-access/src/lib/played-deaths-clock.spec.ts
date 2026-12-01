import type { PullTimeline, TimelineHit } from '@everise/core/api-types';
import { clockSpots, clockVotes } from './played-deaths-clock';
import type { WtfdigFight } from './fight-strategy.model';
import { autoSpots } from './played-deaths-spots';

// Hector's Enuo clock spots: MT north, OT south, H1 west, H2 east, melee
// south-west/east, ranged north-west/east (picture percent, 50 the middle).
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
          phaseName: 'Setup',
          mechs: [
            {
              mechanic: 'Clockspots',
              strats: [
                ['Tank', 1, 50, 28],
                ['Tank', 2, 50, 69],
                ['Healer', 1, 39, 50],
                ['Healer', 2, 61, 50],
                ['Melee', 1, 43, 62],
                ['Melee', 2, 57, 63],
                ['Ranged', 1, 43, 37],
                ['Ranged', 2, 57, 37],
              ].map(([role, party, x, y]) => ({
                role: role as 'Tank',
                party: party as number,
                mask: { circles: [[x as number, y as number, 5]] },
              })) as never,
            },
          ],
        },
      ],
    },
  ],
};

const player = (id: number, job: string, role: string) => ({
  id,
  name: `Player ${id}`,
  job,
  role,
  maxHp: 200_000,
  maxMp: null,
  mp: [],
  stats: null,
});
const hit = (at: number, target: number, x: number, y: number): TimelineHit => ({
  at,
  target,
  source: 13,
  action: 900,
  amount: 50_000,
  unmitigated: 70_000,
  mitigated: 20_000,
  absorbed: 0,
  overkill: 0,
  multiplier: 0.7,
  damageType: 'magic',
  tick: false,
  statuses: [],
  hp: 150_000,
  position: { x, y },
  sourcePosition: null,
});

// The party spread at its clock spots around (100, 100): the second healer
// listed (4, the WHM) stands west, where H1 goes.
function pull(): PullTimeline {
  const spread: [number, number, number][] = [
    [1, 100, 90],
    [2, 100, 110],
    [4, 90, 100],
    [3, 110, 100],
    [5, 93, 107],
    [6, 107, 107],
    [7, 93, 93],
    [8, 107, 93],
  ];
  return {
    code: 'aBcD1234eFgH5678',
    pullId: 3,
    startedAt: '2026-10-20T19:03:00.000Z',
    durationMs: 120_000,
    players: [
      player(1, 'PLD', 'tank'),
      player(2, 'WAR', 'tank'),
      player(3, 'SCH', 'healer'),
      player(4, 'SCH', 'healer'),
      player(5, 'RPR', 'melee'),
      player(6, 'VPR', 'melee'),
      player(7, 'DNC', 'ranged'),
      player(8, 'BLM', 'caster'),
    ],
    enemies: [{ id: 13, name: 'Boss', boss: true }],
    actions: [{ id: 900, name: 'Spread' }],
    statuses: [],
    damage: spread.map(([id, x, y]) => hit(40_000, id, x, y)),
    heals: [],
    absorbs: [],
    playerCasts: [],
    enemyCasts: [],
    auras: [],
    deaths: [],
    phases: [],
    downtime: [],
    limitBreakGauge: [],
  };
}

describe('clockSpots', () => {
  it("gives each spot's direction from the strategy's clock spots", () => {
    const clock = clockSpots(fight, 'hector');
    expect(clock?.MT).toBeCloseTo(-Math.PI / 2, 1);
    expect(clock?.H1).toBeCloseTo(Math.PI, 1);
  });

  it('gives nothing for a strategy without clock spots', () => {
    expect(clockSpots({ ...fight, strategies: [{ ...fight.strategies[0], strats: [] }] }, 'hector')).toBeNull();
  });
});

describe('clockVotes', () => {
  it('counts each player at the clock spot they stood at when the party spread out', () => {
    const votes = clockVotes(pull(), clockSpots(fight, 'hector')!);
    expect(votes.get(4)?.get('H1')).toBe(1);
    expect(votes.get(1)?.get('MT')).toBe(1);
    expect(votes.get(8)?.get('R2')).toBe(1);
  });

  it("doesn't count a stack: players close together aren't at their clock spots", () => {
    const stacked = { ...pull(), damage: pull().damage.map((h) => ({ ...h, position: { x: 100, y: 100 } })) };
    expect(clockVotes(stacked, clockSpots(fight, 'hector')!).size).toBe(0);
  });
});

describe('autoSpots with clock spots', () => {
  it('sets a pair by where they stood at their clock spots', () => {
    // Without them, both healers being shield healers, party order makes 3 H1.
    expect(autoSpots(pull())[3]).toBe('H1');
    const spots = autoSpots(pull(), clockVotes(pull(), clockSpots(fight, 'hector')!));
    expect([spots[4], spots[3]]).toEqual(['H1', 'H2']);
  });
});
