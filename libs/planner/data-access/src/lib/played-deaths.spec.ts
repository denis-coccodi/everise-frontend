import type { PullTimeline, TimelineHit } from '@everise/core/api-types';
import { actionCatalog } from './planner-fixtures';
import { playedDeaths } from './played-deaths';
import type { Spot, Spots } from './played-deaths.model';

// Attacks: a light-party stack shared by everyone, a puddle, a raidwide.
const STACK = 900;
const PUDDLE = 901;
const RAIDWIDE = 902;
const EXPLOSION = 903;
const VULNERABILITY = 1789;
const REPRISAL = 1193;
const MAX_HP = 200_000;

const hit = (at: number, target: number, action: number, extra: Partial<TimelineHit> = {}): TimelineHit => ({
  at,
  target,
  source: 13,
  action,
  amount: 60_000,
  unmitigated: 80_000,
  mitigated: 20_000,
  absorbed: 0,
  overkill: 0,
  multiplier: 0.75,
  damageType: 'magic',
  tick: false,
  statuses: [],
  hp: 140_000,
  position: null,
  sourcePosition: null,
  ...extra,
});

// Eight players (1-2 tanks, 3-4 healers, 5-6 melee, 7-8 ranged) and a raidwide on
// everyone at 10s, 20s and 30s, Reprisal up for the first two.
function timeline(extra: Partial<PullTimeline> = {}): PullTimeline {
  const party = [1, 2, 3, 4, 5, 6, 7, 8];
  const role = (id: number) => (id <= 2 ? 'tank' : id <= 4 ? 'healer' : id <= 6 ? 'melee' : 'ranged');
  const raidwides = [10_000, 20_000, 30_000].flatMap((at) => party.map((p) => hit(at, p, RAIDWIDE)));
  return {
    code: 'aBcD1234eFgH5678',
    pullId: 3,
    startedAt: '2026-10-20T19:03:00.000Z',
    durationMs: 120_000,
    players: party.map((id) => ({
      id,
      name: `Player ${id}`,
      job: role(id) === 'tank' ? 'PLD' : role(id) === 'healer' ? 'WHM' : 'NIN',
      role: role(id),
      maxHp: MAX_HP,
      maxMp: null,
      mp: [],
      stats: null,
    })),
    enemies: [
      { id: -1, name: 'Environment', boss: false },
      { id: 13, name: 'Boss', boss: true },
    ],
    actions: [
      { id: STACK, name: 'Twin Stack' },
      { id: PUDDLE, name: 'Puddle' },
      { id: RAIDWIDE, name: 'Big Raidwide' },
      { id: EXPLOSION, name: 'Explosion' },
    ],
    statuses: [
      { id: VULNERABILITY, name: 'Vulnerability Up' },
      { id: REPRISAL, name: 'Reprisal' },
    ],
    damage: raidwides,
    heals: [],
    absorbs: [],
    playerCasts: [],
    enemyCasts: [],
    auras: [
      { status: REPRISAL, source: 1, target: 13, from: 9_000, to: 21_000, stacks: null, shield: null },
      { status: REPRISAL, source: 1, target: 13, from: 29_000, to: 31_000, stacks: null, shield: null },
    ],
    deaths: [],
    phases: [],
    downtime: [],
    limitBreakGauge: [],
    ...extra,
  };
}

const deathsOf = (t: PullTimeline) => playedDeaths(t, actionCatalog());

describe('playedDeaths', () => {
  it('lists nothing when nobody died', () => {
    expect(deathsOf(timeline())).toEqual([]);
  });

  it('blames the players who skipped a stack, not the ones in it who died', () => {
    const base = timeline();
    const everyone = [1, 2, 3, 4, 5, 6, 7, 8].map((p) => hit(40_000, p, STACK));
    // At 60s, 7 and 8 skip it: 5 and 6 take their share and die.
    const short = [1, 2, 3, 4].map((p) => hit(60_000, p, STACK));
    const dying = [5, 6].map((p) => hit(60_000, p, STACK, { amount: 260_000, unmitigated: 300_000, overkill: 60_000 }));
    const deaths = deathsOf({
      ...base,
      damage: [...base.damage, ...everyone, ...short, ...dying],
      deaths: [5, 6].map((player) => ({ at: 61_000, player, action: STACK, source: 13 })),
    });
    expect(deaths.map((d) => [d.player, d.cause, d.blame])).toEqual([
      [5, 'missedShare', [7, 8]],
      [6, 'missedShare', [7, 8]],
    ]);
    expect(deaths[0].reason).toBe(
      "Twin Stack (the 2nd time this pull, at 1:00) is shared by the whole party, but Player 7 (NIN, R1) and Player 8 (NIN, R2) weren't in it, so the 6 in it took more.",
    );
  });

  it('blames a short stack like the wipe under way once half the party is down', () => {
    const base = timeline();
    const everyone = [1, 2, 3, 4, 5, 6, 7, 8].map((p) => hit(30_000, p, STACK));
    const puddles = [3, 4, 5, 6].map((p) => hit(35_000 + p * 1_000, p, PUDDLE, { unmitigated: 50_000 }));
    const failed = hit(50_000, 1, PUDDLE, { unmitigated: 700_000, amount: 700_000, overkill: 560_000 });
    const after = [2, 3, 4].map((p, i) => hit(52_000 + i * 1_000, p, RAIDWIDE, { amount: 50_000, overkill: 10_000 }));
    // 4 of 8 dead: 5 takes the stack alone, the others too far to come.
    const alone = hit(60_000, 5, STACK, { amount: 400_000, unmitigated: 450_000, overkill: 260_000 });
    const deaths = deathsOf({
      ...base,
      damage: [...base.damage, ...everyone, ...puddles, failed, ...after, alone],
      deaths: [
        { at: 51_000, player: 1, action: PUDDLE, source: 13 },
        ...[2, 3, 4].map((player, i) => ({ at: 52_500 + i * 1_000, player, action: RAIDWIDE, source: 13 })),
        { at: 61_000, player: 5, action: STACK, source: 13 },
      ],
    });
    const last = deaths.at(-1);
    expect(last).toMatchObject({ player: 5, cause: 'cascade' });
    expect(last?.blame.filter((p) => p > 5)).toEqual([]);
  });

  it('blames the light party members missing from a short light-party stack', () => {
    // Spots in party order: MT 1, OT 2, H1 3, H2 4, M1 5, M2 6, and 7, 8 as
    // R1, R2. Light party 1 is 1, 3, 5, 7; light party 2 is 2, 4, 6, 8.
    const base = timeline();
    const at = (x: number) => ({ position: { x, y: 100 } });
    const clean = [1, 3, 5, 7]
      .map((p) => hit(40_000, p, STACK, at(90)))
      .concat([2, 4, 6, 8].map((p) => hit(40_000, p, STACK, at(110))));
    // At 60s, 8 goes to the other stack and 6 to neither: 2 and 4 take it alone.
    const west = [1, 3, 5, 7, 8].map((p) => hit(60_000, p, STACK, at(90)));
    const east = [2, 4].map((p) =>
      hit(60_000, p, STACK, { ...at(110), unmitigated: 200_000, amount: 200_000, overkill: 60_000 }),
    );
    const [death] = deathsOf({
      ...base,
      damage: [...base.damage, ...clean, ...west, ...east],
      deaths: [{ at: 61_000, player: 4, action: STACK, source: 13 }],
    });
    expect([death.cause, death.blame]).toEqual(['missedShare', [6, 8]]);
    expect(death.reason).toBe(
      "Twin Stack (the 2nd time this pull, at 1:00) is taken by each light party in its own stack. Player 4 (WHM, H2)'s stack (light party 2) was missing Player 6 (NIN, M2) and Player 8 (NIN, R2) (Player 8 (NIN, R2) stood in the other stack; Player 6 (NIN, M2) was in neither), so the 2 in it took more.",
    );
  });

  it('judges a stack by the spots given, where the log guessed them wrong', () => {
    const base = timeline();
    const at = (x: number) => ({ position: { x, y: 100 } });
    const west = [1, 3, 5, 7].map((p) => hit(40_000, p, STACK, at(90)));
    const east = [2, 4, 6, 8].map((p) => hit(40_000, p, STACK, at(110)));
    const short = [1, 3, 5].map((p) => hit(60_000, p, STACK, at(90)));
    const dying = hit(60_000, 7, STACK, { ...at(90), unmitigated: 200_000, amount: 200_000, overkill: 60_000 });
    const rest = [2, 4, 6].map((p) => hit(60_000, p, STACK, at(110)));
    // 8 is R1 here (light party 1) and 7 R2: 8 belongs in the west stack.
    const [death] = playedDeaths(
      {
        ...base,
        damage: [...base.damage, ...west, ...east, ...short, dying, ...rest],
        deaths: [{ at: 61_000, player: 7, action: STACK, source: 13 }],
      },
      actionCatalog(),
      { 1: 'MT', 2: 'OT', 3: 'H1', 4: 'H2', 5: 'M1', 6: 'M2', 7: 'R2', 8: 'R1' },
    );
    expect(death.blame).toEqual([8]);
  });

  it('blames a player who failed a mechanic themselves', () => {
    const base = timeline();
    const puddles = [3, 4, 5, 6].map((p) => hit(50_000 + p * 5_000, p, PUDDLE, { unmitigated: 50_000 }));
    const failed = hit(90_000, 7, PUDDLE, { unmitigated: 700_000, amount: 700_000, overkill: 560_000 });
    const [death] = deathsOf({
      ...base,
      damage: [...base.damage, ...puddles, failed],
      deaths: [{ at: 91_000, player: 7, action: PUDDLE, source: 13 }],
    });
    expect([death.cause, death.blame, death.killedBy]).toEqual(['failed', [7], 'Puddle']);
  });

  it('blames an earlier mistake whose Vulnerability Up made a normal hit lethal', () => {
    const base = timeline();
    const mistake = hit(25_000, 5, PUDDLE, { unmitigated: 30_000 });
    const lethal = base.damage.map((h) =>
      h.at === 30_000 && h.target === 5 ? { ...h, amount: 140_000, overkill: 0, statuses: [VULNERABILITY] } : h,
    );
    const [death] = deathsOf({
      ...base,
      damage: [...lethal, mistake, hit(26_000, 6, PUDDLE, { unmitigated: 30_000 })],
      auras: [
        ...base.auras,
        { status: VULNERABILITY, source: 13, target: 5, from: 25_000, to: 45_000, stacks: 1, shield: null },
      ],
      deaths: [{ at: 31_000, player: 5, action: RAIDWIDE, source: 13 }],
    });
    expect([death.cause, death.blame]).toEqual(['earlierMistake', [5]]);
    expect(death.reason).toContain(
      'Big Raidwide (the 3rd time this pull, at 0:30) was lethal because of the Vulnerability Up they got from Puddle (at 0:25), an earlier mistake.',
    );
  });

  it('blames whoever usually puts up the mitigation that was missing', () => {
    const base = timeline({ auras: timeline().auras.slice(0, 1) });
    const [death] = deathsOf({
      ...base,
      // The raidwide at 30s, without its usual Reprisal (up for 10s and 20s).
      deaths: [{ at: 31_000, player: 8, action: RAIDWIDE, source: 13 }],
    });
    expect([death.cause, death.blame]).toEqual(['shortfall', [1]]);
    expect(death.reason).toBe(
      "A normal hit of Big Raidwide (the 3rd time this pull, at 0:30), but Reprisal wasn't up, as it usually is (from Player 1 (PLD, MT)).",
    );
  });

  it('passes a missing mitigation on as the death of the player who usually puts it up, when dead', () => {
    const base = timeline({ auras: timeline().auras.slice(0, 1) });
    const deaths = deathsOf({
      ...base,
      // Player 1, who usually puts Reprisal up, died before the raidwide.
      deaths: [
        { at: 22_000, player: 1, action: null, source: -1 },
        { at: 31_000, player: 8, action: RAIDWIDE, source: 13 },
      ],
    });
    const death = deaths.find((d) => d.player === 8);
    expect([death?.cause, death?.blame, death?.inheritsFrom]).toEqual(['shortfall', [], [1]]);
    expect(death?.reason).toContain('(from Player 1 (PLD, MT); Player 1 (PLD, MT) dead then)');
  });

  it('blames the healers when a normal hit lands on a player low on HP', () => {
    const base = timeline();
    const low = base.damage.map((h) =>
      h.at === 20_000 && h.target === 6 ? { ...h, amount: 60_000, overkill: 20_000 } : h,
    );
    const [death] = deathsOf({
      ...base,
      damage: low,
      deaths: [{ at: 21_000, player: 6, action: RAIDWIDE, source: 13 }],
    });
    expect([death.cause, death.blame]).toEqual(['shortfall', [3, 4]]);
    expect(death.reason).toBe(
      'They were at 30% HP when Big Raidwide (the 2nd time this pull, at 0:20) hit: not healed up in time.',
    );
  });

  it("names a tower's usual partner when one soaked it alone", () => {
    const base = timeline();
    // Towers for two: 5 with 6 and 7 with 8, every time, until 6 skips one.
    const towers = [40_000, 50_000, 60_000].flatMap((at) => [
      hit(at, 5, PUDDLE, { unmitigated: 50_000 }),
      hit(at, 6, PUDDLE, { unmitigated: 50_000 }),
      hit(at + 3_000, 7, PUDDLE, { unmitigated: 50_000 }),
      hit(at + 3_000, 8, PUDDLE, { unmitigated: 50_000 }),
    ]);
    const alone = hit(70_000, 5, PUDDLE, { unmitigated: 100_000, amount: 100_000, overkill: 20_000 });
    const [death] = deathsOf({
      ...base,
      damage: [...base.damage, ...towers, alone],
      deaths: [{ at: 71_000, player: 5, action: PUDDLE, source: 13 }],
    });
    expect([death.cause, death.blame]).toEqual(['missedShare', [6]]);
    expect(death.reason).toBe(
      'Puddle (the 4th time this pull, at 1:10) is taken by 2, but only Player 5 (NIN, M1) was in it, so they took more. Player 6 (NIN, M2) usually takes it with them.',
    );
  });

  describe("with the strategy's partners", () => {
    const spots: Spots = { 1: 'MT', 2: 'OT', 3: 'H1', 4: 'H2', 5: 'M1', 6: 'M2', 7: 'R1', 8: 'R2' };
    // The strategy pairs M1 with R1 for the puddle (the log learned M1 with M2).
    const partnersOf = (attack: string, spot: Spot): Spot[] | null =>
      attack === 'Puddle' ? (({ M1: ['R1'], R1: ['M1'] } as Partial<Record<Spot, Spot[]>>)[spot] ?? null) : null;
    const towers = [40_000, 50_000, 60_000].flatMap((at) => [
      hit(at, 5, PUDDLE, { unmitigated: 50_000 }),
      hit(at, 6, PUDDLE, { unmitigated: 50_000 }),
      hit(at + 3_000, 7, PUDDLE, { unmitigated: 50_000 }),
      hit(at + 3_000, 8, PUDDLE, { unmitigated: 50_000 }),
    ]);
    const alone = hit(70_000, 5, PUDDLE, { unmitigated: 100_000, amount: 100_000, overkill: 20_000 });

    it('blames the partner the strategy names, over the one the log learned', () => {
      const base = timeline();
      const [death] = playedDeaths(
        {
          ...base,
          damage: [...base.damage, ...towers, alone],
          deaths: [{ at: 71_000, player: 5, action: PUDDLE, source: 13 }],
        },
        actionCatalog(),
        spots,
        partnersOf,
      );
      expect([death.cause, death.blame]).toEqual(['missedShare', [7]]);
      expect(death.reason).toBe(
        "Puddle (the 4th time this pull, at 1:10) is theirs to take with Player 7 (NIN, R1) by the strategy, but Player 7 (NIN, R1) wasn't in it, so they took more.",
      );
    });

    it('leaves a hit far beyond a share for two to the failed-mechanic rule (a second orb popped)', () => {
      const base = timeline();
      const huge = hit(70_000, 5, PUDDLE, { unmitigated: 1_000_000, amount: 1_000_000, overkill: 900_000 });
      const [death] = playedDeaths(
        {
          ...base,
          damage: [...base.damage, ...towers, huge],
          deaths: [{ at: 71_000, player: 5, action: PUDDLE, source: 13 }],
        },
        actionCatalog(),
        spots,
        partnersOf,
      );
      expect([death.cause, death.blame]).toEqual(['failed', [5]]);
    });

    it("blames the partner who wasn't there, naming the one already dead's death", () => {
      // M1 takes the puddle with R1 and M2 by the strategy: R1 failed one at
      // 1:05 and died (their own blame), M2 is alive but elsewhere.
      const base = timeline();
      const three = (attack: string, spot: Spot): Spot[] | null =>
        attack === 'Puddle' ? (({ M1: ['R1', 'M2'] } as Partial<Record<Spot, Spot[]>>)[spot] ?? null) : null;
      const failed = hit(65_000, 7, PUDDLE, { unmitigated: 700_000, amount: 700_000, overkill: 560_000 });
      const deaths = playedDeaths(
        {
          ...base,
          damage: [...base.damage, ...towers, failed, alone],
          deaths: [
            { at: 66_000, player: 7, action: PUDDLE, source: 13 },
            { at: 71_000, player: 5, action: PUDDLE, source: 13 },
          ],
        },
        actionCatalog(),
        spots,
        three,
      );
      const first = deaths.find((d) => d.player === 7);
      const lone = deaths.find((d) => d.player === 5);
      // M2 missing; R1's death named, not blamed again.
      expect(first?.blame.length).toBeGreaterThan(0);
      expect(lone?.blame).toEqual([6]);
      expect(lone?.reason).toContain(
        "Player 6 (NIN, M2) wasn't in it (and Player 7 (NIN, R1) was already dead), so they took more. It follows from Player 7 (NIN, R1)'s death at 1:06, which was on",
      );
    });

    it('counts a partner in the other stack as missing, when two stacks land at once', () => {
      // Twin Stack: light party 1 (1, 3, 5, 7) west, light party 2 (2, 4, 6,
      // 8) east, twice; then OT (2) and R2 (8) stand in the west one and the
      // east one, two short, kills M2 (6).
      const base = timeline();
      const west = { position: { x: 90, y: 100 } };
      const east = { position: { x: 110, y: 100 } };
      const lp1 = [1, 3, 5, 7];
      const lp2 = [2, 4, 6, 8];
      const stacks = [40_000, 50_000].flatMap((at) => [
        ...lp1.map((p) => hit(at, p, STACK, { unmitigated: 50_000, ...west })),
        ...lp2.map((p) => hit(at, p, STACK, { unmitigated: 50_000, ...east })),
      ]);
      const short = [
        ...[...lp1, 2, 8].map((p) => hit(60_000, p, STACK, { unmitigated: 33_000, ...west })),
        hit(60_000, 4, STACK, { unmitigated: 100_000, ...east }),
        hit(60_000, 6, STACK, { unmitigated: 100_000, amount: 100_000, overkill: 10_000, ...east }),
      ];
      const lightParty2 = (attack: string, spot: Spot): Spot[] | null =>
        attack === 'Twin Stack' && ['OT', 'H2', 'M2', 'R2'].includes(spot)
          ? (['OT', 'H2', 'M2', 'R2'] as Spot[]).filter((s) => s !== spot)
          : null;
      const deaths = playedDeaths(
        {
          ...base,
          damage: [...base.damage, ...stacks, ...short],
          deaths: [{ at: 60_500, player: 6, action: STACK, source: 13 }],
        },
        actionCatalog(),
        spots,
        lightParty2,
      );
      expect(deaths[0]).toMatchObject({ cause: 'missedShare', blame: [2, 8] });
    });

    it("blames nobody for a lone player's death when the partner was already dead, naming that death", () => {
      const base = timeline();
      // R1 fails a puddle at 1:05 and dies; M1 then takes the next one alone.
      const failed = hit(65_000, 7, PUDDLE, { unmitigated: 700_000, amount: 700_000, overkill: 560_000 });
      const deaths = playedDeaths(
        {
          ...base,
          damage: [...base.damage, ...towers, failed, alone],
          deaths: [
            { at: 66_000, player: 7, action: PUDDLE, source: 13 },
            { at: 71_000, player: 5, action: PUDDLE, source: 13 },
          ],
        },
        actionCatalog(),
        spots,
        partnersOf,
      );
      const first = deaths.find((d) => d.player === 7);
      const lone = deaths.find((d) => d.player === 5);
      expect(first?.blame.length).toBeGreaterThan(0);
      expect(lone).toMatchObject({ cause: 'missedShare', blame: [] });
      expect(lone?.reason).toContain(
        'by the strategy, but Player 7 (NIN, R1) was already dead, so they took it alone.',
      );
      expect(lone?.reason).toContain(
        "It follows from Player 7 (NIN, R1)'s death at 1:06, which was on Player 7 (NIN, R1), so nobody is blamed for it.",
      );
    });
  });

  it('blames the players who skipped a tower, not the ones its punishment killed', () => {
    const base = timeline();
    // Towers for the six non-tanks, twice, then 7 and 8 skip the third set,
    // and an explosion no kill has kills four who soaked theirs.
    const set = (at: number, players: number[]) =>
      players.map((p, i) => hit(at + i * 300, p, PUDDLE, { unmitigated: 50_000 }));
    const explosion = [3, 4, 5, 6].map((p) =>
      hit(66_000, p, EXPLOSION, { unmitigated: 900_000, amount: 900_000, overkill: 760_000 }),
    );
    const kill = { ...base, pullId: 9, damage: [...set(40_000, [3, 4, 5, 6, 7, 8])] };
    const deaths = playedDeaths(
      {
        ...base,
        damage: [
          ...base.damage,
          ...set(40_000, [3, 4, 5, 6, 7, 8]),
          ...set(50_000, [3, 4, 5, 6, 7, 8]),
          ...set(60_000, [3, 4, 5, 6]),
          ...explosion,
        ],
        deaths: [3, 4, 5, 6].map((player) => ({ at: 67_000, player, action: EXPLOSION, source: 13 })),
        clears: [kill],
        clearsFrom: 'kills',
      },
      actionCatalog(),
    );
    expect(deaths.map((d) => [d.player, d.cause, d.blame])).toEqual([
      [3, 'missedShare', [7, 8]],
      [4, 'missedShare', [7, 8]],
      [5, 'missedShare', [7, 8]],
      [6, 'missedShare', [7, 8]],
    ]);
    expect(deaths[0].reason).toBe(
      "Explosion (at 1:06) only comes when something was missed (it's in none of the clears): Player 7 (NIN, R1) and Player 8 (NIN, R2) are usually in Puddle (the 3rd time this pull, at 1:00), and weren't.",
    );
  });

  // An explosion that leaves a damage-over-time debuff that kills; the kills
  // have damage by that name from another attack (M9S's Sustained Damage,
  // from an unsoaked tower's Unmitigated Explosion).
  const punishedByDebuff = (earlier: number[]) => {
    const DOT = 4_000;
    const base = timeline();
    const actions = [...base.actions, { id: 1_000_000 + DOT, name: 'Sustained Damage' }];
    const set = (at: number, players: number[]) =>
      players.map((p, i) => hit(at + i * 300, p, PUDDLE, { unmitigated: 50_000 }));
    const victims = [3, 4, 5, 6];
    const kill = {
      ...base,
      pullId: 9,
      actions,
      damage: [...set(40_000, [3, 4, 5, 6, 7, 8]), hit(45_000, 3, 1_000_000 + DOT, { tick: true })],
    };
    return playedDeaths(
      {
        ...base,
        actions,
        statuses: [...base.statuses, { id: DOT, name: 'Sustained Damage' }],
        damage: [
          ...base.damage,
          ...earlier.flatMap((at) => set(at, [3, 4, 5, 6, 7, 8])),
          ...set(60_000, [3, 4, 5, 6]),
          ...victims.map((p) => hit(66_000, p, EXPLOSION, { unmitigated: 100_000 })),
          ...victims.map((p) =>
            hit(70_000, p, 1_000_000 + DOT, { tick: true, unmitigated: 30_000, amount: 30_000, overkill: 10_000 }),
          ),
        ],
        enemyCasts: [{ at: 66_000, source: 13, target: null, action: EXPLOSION, castMs: null, position: null }],
        auras: [
          ...base.auras,
          ...victims.map((p) => ({
            status: DOT,
            source: 13,
            target: p,
            from: 66_000,
            to: 70_000,
            stacks: null,
            shield: null,
          })),
        ],
        deaths: victims.map((player) => ({ at: 71_000, player, action: 1_000_000 + DOT, source: 13 })),
        clears: [kill],
        clearsFrom: 'kills',
      },
      actionCatalog(),
    );
  };

  it("blames a punishment's debuff on the players who skipped the tower too", () => {
    expect(punishedByDebuff([40_000, 50_000]).map((d) => [d.player, d.cause, d.blame])).toEqual(
      [3, 4, 5, 6].map((p) => [p, 'missedShare', [7, 8]]),
    );
  });

  it("puts a punishment's debuff on nobody when nothing says who missed it, not on the healers", () => {
    const deaths = punishedByDebuff([]);
    expect(deaths.map((d) => [d.player, d.cause, d.blame])).toEqual([3, 4, 5, 6].map((p) => [p, 'missedShare', []]));
    expect(deaths[0].reason).toContain("the log can't tell who missed it.");
  });

  it('blames nobody for deaths in a wipe already under way, naming the one that started it', () => {
    const base = timeline();
    const puddles = [3, 4, 5, 6].map((p) => hit(50_000 + p * 5_000, p, PUDDLE, { unmitigated: 50_000 }));
    const failed = hit(90_000, 7, PUDDLE, { unmitigated: 700_000, amount: 700_000, overkill: 560_000 });
    const after = [1, 2, 3, 4].map((p, i) =>
      hit(92_000 + i * 1_000, p, RAIDWIDE, { amount: 50_000, overkill: 10_000 }),
    );
    const deaths = deathsOf({
      ...base,
      damage: [...base.damage, ...puddles, failed, ...after],
      deaths: [
        { at: 91_000, player: 7, action: PUDDLE, source: 13 },
        ...[1, 2, 3, 4].map((player, i) => ({ at: 92_500 + i * 1_000, player, action: RAIDWIDE, source: 13 })),
      ],
    });
    expect(deaths.at(-1)).toMatchObject({ player: 4, cause: 'cascade', blame: [] });
    expect(deaths.at(-1)?.reason).toContain(
      'died at 1:31, which was on Player 7 (NIN, R1): part of that wipe, so nobody is blamed for it.',
    );
  });

  it('blames a player hit apart from the hit the whole party takes (a baited puddle), not the healers', () => {
    const base = timeline();
    const puddle = hit(28_000, 5, RAIDWIDE, { amount: 60_000, hp: 0, overkill: 10_000 });
    const [death] = deathsOf({
      ...base,
      damage: [...base.damage, puddle],
      deaths: [{ at: 28_500, player: 5, action: RAIDWIDE, source: 13 }],
    });
    expect([death.cause, death.blame]).toEqual(['failed', [5]]);
    expect(death.reason).toContain('apart from the hit the whole party takes at 0:30');
  });

  it("doesn't call a hit stray when the attack lands like that most times (its design)", () => {
    const base = timeline();
    const early = [9_000, 19_000].map((at) => hit(at, 5, RAIDWIDE));
    const puddle = hit(28_000, 5, RAIDWIDE, { amount: 60_000, hp: 0, overkill: 10_000 });
    const [death] = deathsOf({
      ...base,
      damage: [...base.damage, ...early, puddle],
      deaths: [{ at: 28_500, player: 5, action: RAIDWIDE, source: 13 }],
    });
    expect(death.reason).not.toContain('apart from');
  });

  it('blames a player left low by a puddle they stood in, not the healers', () => {
    const base = timeline();
    const puddle = hit(27_000, 6, RAIDWIDE, { amount: 120_000, hp: 80_000 });
    const lethal = hit(30_000, 6, RAIDWIDE, { amount: 60_000, hp: 0 });
    const [death] = deathsOf({
      ...base,
      damage: [...base.damage.filter((h) => !(h.at === 30_000 && h.target === 6)), puddle, lethal],
      deaths: [{ at: 30_200, player: 6, action: RAIDWIDE, source: 13 }],
    });
    expect([death.cause, death.blame]).toEqual(['failed', [6]]);
    expect(death.reason).toBe(
      'They were at 30% HP when Big Raidwide (the 3rd time this pull, at 0:30) hit, from another hit of it at 0:27 that landed on them apart from the rest of the party: an AoE they stood in, too soon for healers to make up.',
    );
  });

  it('shares a tank buster on a tank low on HP between the healers and the tank', () => {
    const base = timeline();
    const BUSTER = 904;
    const busters = [40_000, 50_000].map((at) => hit(at, 1, BUSTER));
    const lethal = hit(70_000, 1, BUSTER, { amount: 60_000, hp: 0, overkill: 10_000 });
    const [death] = deathsOf({
      ...base,
      actions: [...base.actions, { id: BUSTER, name: 'Heavy Cleave' }],
      damage: [...base.damage, ...busters, lethal],
      deaths: [{ at: 70_500, player: 1, action: BUSTER, source: 13 }],
    });
    expect([death.cause, death.blame]).toEqual(['shortfall', [3, 4, 1]]);
    expect(death.reason).toContain('is a tank buster. They were at 30% HP when it hit, with no mitigation up');
  });

  describe('a Pyretic-style debuff (hurts only whoever moves while it is on)', () => {
    // Meltdown chains all eight at 0:40 for 2 s; its damage is logged under
    // the status's id plus 1,000,000, here on player 5 only, who kept moving.
    const CHAINS = 4562;
    const MELTDOWN = 950;
    const chained = (base: ReturnType<typeof timeline>) => ({
      ...base,
      actions: [
        ...base.actions,
        { id: MELTDOWN, name: 'Meltdown' },
        { id: 1_000_000 + CHAINS, name: 'Chains of Condemnation' },
      ],
      statuses: [...base.statuses, { id: CHAINS, name: 'Chains of Condemnation' }],
      enemyCasts: [{ at: 40_000, source: 13, target: -1, action: MELTDOWN, castMs: 0 }],
      auras: [
        ...base.auras,
        ...[1, 2, 3, 4, 5, 6, 7, 8].map((target) => ({
          status: CHAINS,
          source: 13,
          target,
          from: 40_000,
          to: 42_000,
          stacks: null,
          shield: null,
        })),
        { status: REPRISAL, source: 1, target: 13, from: 44_000, to: 46_000, stacks: null, shield: null },
      ],
    });
    const chains = (at: number, target: number, extra: Partial<TimelineHit> = {}) =>
      hit(at, target, 1_000_000 + CHAINS, { tick: true, unmitigated: 50_000, amount: 50_000, ...extra });

    it('blames a player it killed: they kept moving', () => {
      const base = chained(timeline());
      const [death] = deathsOf({
        ...base,
        damage: [...base.damage, chains(40_500, 5), chains(41_000, 5), chains(41_500, 5, { hp: 0, overkill: 5_000 })],
        deaths: [{ at: 41_600, player: 5, action: 1_000_000 + CHAINS, source: 13 }],
      });
      expect([death.cause, death.blame, death.debuffFrom]).toEqual(['failed', [5], 'Meltdown']);
      expect(death.reason).toContain("Chains of Condemnation (at 0:41), Meltdown's debuff, is Pyretic-style");
      expect(death.reason).toContain('It hurt them 3 times, so they kept moving.');
    });

    it('blames a player it left too low for the next hit, not the healers', () => {
      const base = chained(timeline());
      const raidwide = [1, 2, 3, 4, 5, 7, 8].map((p) => hit(45_000, p, RAIDWIDE));
      const [death] = deathsOf({
        ...base,
        damage: [
          ...base.damage,
          chains(40_500, 6),
          chains(41_000, 6),
          ...raidwide,
          hit(45_000, 6, RAIDWIDE, { amount: 60_000, hp: 0 }),
        ],
        deaths: [{ at: 45_200, player: 6, action: RAIDWIDE, source: 13 }],
      });
      expect([death.cause, death.blame]).toEqual(['failed', [6]]);
      expect(death.reason).toContain('after Chains of Condemnation hurt them 2 times (50% of their max HP)');
    });
  });

  it('judges a fall out of the arena by the hit of a known knockback, seconds later', () => {
    const base = timeline();
    // Towers for two (5 with 6), until 6 skips one: 5 takes it alone, lives,
    // and dies 4 s later with no attacker in the log (knocked off).
    const towers = [40_000, 50_000, 60_000].flatMap((at) => [
      hit(at, 5, PUDDLE, { unmitigated: 50_000 }),
      hit(at, 6, PUDDLE, { unmitigated: 50_000 }),
    ]);
    const alone = hit(70_000, 5, PUDDLE, { unmitigated: 100_000, amount: 100_000, hp: 50_000 });
    const fell = {
      ...base,
      damage: [...base.damage, ...towers, alone],
      // The environment's (FFLogs' source -1).
      deaths: [{ at: 74_000, player: 5, action: null, source: -1 }],
    };
    // Not known to push (another fight): no fall assumed, the death unexplained.
    expect(deathsOf(fell)[0]).toMatchObject({ cause: 'unknown', blame: [] });
    const [death] = playedDeaths(fell, actionCatalog(), undefined, undefined, ['Puddle']);
    expect([death.cause, death.blame]).toEqual(['missedShare', [6]]);
    expect(death.reason).toContain(
      'They survived the hit itself (25% HP left) and died 4.0 s later with no attacker in the log: knocked or fallen out of the arena.',
    );
  });

  it('names the last mechanic to hit a player whose death the log explains nothing of', () => {
    const [death] = deathsOf(timeline({ deaths: [{ at: 38_000, player: 5, action: null, source: null }] }));
    expect(death).toMatchObject({ cause: 'unknown', blame: [] });
    expect(death.reason).toBe(
      "The log doesn't say what killed them. The last mechanic to hit them was Big Raidwide, 8 s before.",
    );
  });

  it('reads the deaths with no attacker that end a lost pull as players leaving to restart it, blaming nobody', () => {
    // The pull ends at 2:00: 5 dies alone at 1:40, then 6, 7 and 8 leave the
    // arena one after another in its last seconds. FFLogs gives such deaths
    // to the environment (-1), older pulls kept none (null).
    const deaths = [100_000, 112_000, 115_000, 118_000].map((at, i) => ({
      at,
      player: 5 + i,
      action: null,
      source: i % 2 ? -1 : null,
    }));
    const [alone, ...left] = deathsOf(timeline({ deaths }));
    expect(alone.cause).toBe('unknown');
    expect(left.map((d) => [d.cause, d.blame])).toEqual([
      ['reset', []],
      ['reset', []],
      ['reset', []],
    ]);
    expect(left[0].reason).toBe(
      "They left the arena to restart the pull: 3 players died with no attacker in the log in its last 8 s, as a party does once a pull is lost. Nobody's mistake.",
    );
    // One alone at the end isn't a restart.
    const [last] = deathsOf(timeline({ deaths: [{ at: 118_000, player: 5, action: null, source: null }] }));
    expect(last.cause).toBe('unknown');
  });

  it("says when the log doesn't tell what killed them", () => {
    const [fall, unknown] = deathsOf(
      timeline({
        deaths: [
          { at: 5_000, player: 5, action: null, source: -1 },
          { at: 6_000, player: 6, action: null, source: null },
        ],
      }),
    );
    expect([fall.cause, fall.reason]).toEqual([
      'unknown',
      'Killed by the environment (a fall, or the floor): the log says no more.',
    ]);
    // With the last mechanic to hit them, as for an unknown death.
    const [named] = deathsOf(timeline({ deaths: [{ at: 38_000, player: 5, action: null, source: -1 }] }));
    expect(named.reason).toBe(
      'Killed by the environment (a fall, or the floor): the log says no more. The last mechanic to hit them was Big Raidwide, 8 s before.',
    );
    expect([unknown.cause, unknown.blame]).toEqual(['unknown', []]);
  });
});
