import type { PullTimeline, TimelineHit } from '@everise/core/api-types';
import { autoSpots, groupsByPosition, lightParty } from './played-deaths-spots';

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
const hit = (at: number, target: number, action: number, x: number): TimelineHit => ({
  at,
  target,
  source: 13,
  action,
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
  position: { x, y: 100 },
  sourcePosition: null,
});

// A party listed in no particular order: the WAR takes the boss's
// auto-attacks; the light parties stack apart once (WAR, SGE, VPR, BLM west).
function pull(): PullTimeline {
  return {
    code: 'aBcD1234eFgH5678',
    pullId: 3,
    startedAt: '2026-10-20T19:03:00.000Z',
    durationMs: 120_000,
    players: [
      player(1, 'PLD', 'tank'),
      player(2, 'WAR', 'tank'),
      player(3, 'SGE', 'healer'),
      player(4, 'WHM', 'healer'),
      player(5, 'RPR', 'melee'),
      player(6, 'VPR', 'melee'),
      player(7, 'DNC', 'ranged'),
      player(8, 'BLM', 'caster'),
    ],
    enemies: [{ id: 13, name: 'Boss', boss: true }],
    actions: [
      { id: 7, name: 'attack' },
      { id: 900, name: 'Light Stack' },
    ],
    statuses: [],
    damage: [
      hit(5_000, 2, 7, 100),
      hit(8_000, 2, 7, 100),
      hit(9_000, 1, 7, 100),
      ...[2, 3, 6, 8].map((p) => hit(40_000, p, 900, 90)),
      ...[1, 4, 5, 7].map((p) => hit(40_000, p, 900, 110)),
    ],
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

describe('autoSpots', () => {
  it('sets the spots from the log: main tank by auto-attacks, H1 the regen healer, M1 and R1 with the main tank', () => {
    expect(autoSpots(pull())).toEqual({ 2: 'MT', 1: 'OT', 4: 'H1', 3: 'H2', 6: 'M1', 5: 'M2', 8: 'R1', 7: 'R2' });
  });

  it('falls back to party order for the melee and ranged when the party never split into light parties', () => {
    const spots = autoSpots({ ...pull(), damage: pull().damage.slice(0, 3) });
    expect([spots[5], spots[6], spots[7], spots[8]]).toEqual(['M1', 'M2', 'R1', 'R2']);
  });
});

describe('autoSpots by role', () => {
  it('puts a third melee in a ranged spot, and never a DPS in a tank or healer spot', () => {
    // Three melee and one ranged (the DNC swapped for a SAM): the spare melee is R2.
    const base = pull();
    const players = base.players.map((p) => (p.id === 7 ? { ...p, job: 'SAM', role: 'melee' } : p));
    const spots = autoSpots({ ...base, players, damage: base.damage.slice(0, 3) });
    expect([spots[5], spots[6], spots[8], spots[7]]).toEqual(['M1', 'M2', 'R1', 'R2']);
    // With a tank short, OT stays empty rather than go to a DPS.
    const oneTank = players.map((p) => (p.id === 1 ? { ...p, job: 'MCH', role: 'ranged' } : p));
    const short = autoSpots({ ...base, players: oneTank, damage: base.damage.slice(0, 2) });
    expect(Object.values(short)).not.toContain('OT');
    expect(short[2]).toBe('MT');
  });
});

describe('lightParty', () => {
  it('puts MT, H1, M1, R1 in the first and the rest in the second', () => {
    expect(['MT', 'H1', 'M1', 'R1'].map((s) => lightParty(s as 'MT'))).toEqual([1, 1, 1, 1]);
    expect(['OT', 'H2', 'M2', 'R2'].map((s) => lightParty(s as 'OT'))).toEqual([2, 2, 2, 2]);
  });
});

describe('groupsByPosition', () => {
  it('groups the players a hit landed on by where they stood', () => {
    const hits = [...[1, 2].map((p) => hit(0, p, 900, 90)), ...[3, 4].map((p) => hit(0, p, 900, 110))];
    expect(groupsByPosition(hits).map((g) => g.sort())).toEqual([
      [1, 2],
      [3, 4],
    ]);
  });
});
