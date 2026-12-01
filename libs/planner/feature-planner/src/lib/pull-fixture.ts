import { PullTimeline } from '@everise/core/api-types';

// The pull the planner page's tests load (planner-page-testing.ts).

// The Savage kill (pull 3): the boss's raidwide on both players, the tank's
// Rampart and Reprisal, the scholar's Adloquium, a tick, and a death.
export function pullTimeline(): PullTimeline {
  const hit = (at: number, target: number, extra: Partial<PullTimeline['damage'][number]> = {}) => ({
    at,
    target,
    source: 13,
    action: 45956,
    amount: 40_000,
    unmitigated: 100_000,
    mitigated: 34_000,
    absorbed: 26_000,
    overkill: 0,
    multiplier: 0.66,
    damageType: 'magic' as const,
    tick: false,
    statuses: [1191, 297, 48],
    hp: 285_090,
    position: null,
    sourcePosition: null,
    ...extra,
  });
  const cast = (at: number, source: number, action: number) => ({
    at,
    source,
    target: null,
    action,
    castMs: null,
    position: null,
  });
  return {
    code: 'aBcD1234eFgH5678',
    pullId: 3,
    startedAt: '2026-10-20T19:03:00.000Z',
    durationMs: 303_000,
    players: [
      { id: 1, name: 'Tank Main', job: 'PLD', role: 'tank', maxHp: 325_090, maxMp: null, mp: [], stats: null },
      { id: 2, name: 'Heal Main', job: 'SCH', role: 'healer', maxHp: 200_000, maxMp: null, mp: [], stats: null },
    ],
    enemies: [
      { id: -1, name: 'Environment', boss: false },
      { id: 13, name: 'Vamp Fatale', boss: true },
    ],
    actions: [
      { id: 45956, name: 'Killer Voice' },
      { id: 500000, name: 'Combined DoTs' },
      { id: 7531, name: 'Rampart' },
    ],
    statuses: [
      { id: 48, name: 'Well Fed' },
      { id: 297, name: 'Galvanize' },
      { id: 1191, name: 'Rampart' },
      { id: 1193, name: 'Reprisal' },
    ],
    damage: [
      hit(65_000, 1),
      hit(65_000, 2, { statuses: [48], absorbed: 0, hp: 160_000 }),
      hit(70_000, 2, { source: -1, action: 500000, tick: true, unmitigated: 5_000, amount: 5_000 }),
      hit(200_000, 2, { amount: 210_000, overkill: 10_000, hp: 0, statuses: [] }),
    ],
    heals: [],
    absorbs: [],
    playerCasts: [cast(60_000, 1, 7531), cast(61_000, 1, 7535), cast(62_000, 1, 9), cast(63_000, 2, 185)],
    enemyCasts: [{ at: 60_300, source: 13, target: -1, action: 45956, castMs: 4_700, position: null }],
    auras: [
      { status: 1193, source: 1, target: 13, from: 61_000, to: 76_000, stacks: null, shield: null },
      { status: 1191, source: 1, target: 1, from: 60_000, to: 80_000, stacks: null, shield: null },
    ],
    deaths: [{ at: 200_000, player: 2, action: 45956, source: 13 }],
    phases: [],
    downtime: [],
    limitBreakGauge: [],
  };
}
