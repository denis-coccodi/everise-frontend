import type { PullTimeline } from '@everise/core/api-types';
import { tankTowerDeath } from './played-deaths-tank-towers';
import { tileSpreadDeath } from './played-deaths-tiles';

// EX1's Mountain Fire as on a wipe's log (HfaMZnwqmtKJhBDG#10): tank 1 and
// tank 2 take hits 1 and 2, nobody the 3rd (tank 1's turn), whose
// Unmitigated Explosion kills tank 2; player 5 takes the 4th and dies.
const TOWER = 1;
const MISSED = 2;
const hit = (action: number, target: number, at: number) => ({ action, target, at, tick: false, amount: 1 });
const towers = (deaths: { player: number; at: number }[] = []) =>
  ({
    actions: [
      { id: TOWER, name: 'Mountain Fire' },
      { id: MISSED, name: 'Unmitigated Explosion' },
    ],
    players: [
      { id: 1, role: 'tank' },
      { id: 2, role: 'tank' },
      { id: 5, role: 'ranged' },
    ],
    damage: [
      hit(TOWER, 1, 100_000),
      hit(TOWER, 2, 105_000),
      ...[1, 2, 5].map((p) => hit(MISSED, p, 110_700)),
      hit(TOWER, 5, 115_000),
    ],
    deaths,
  }) as unknown as PullTimeline;
const who = (id: number) => `Player ${id}`;
const read = (player: number, at: number, name: string, deaths?: { player: number; at: number }[]) =>
  tankTowerDeath(towers(deaths), player, { at, name }, name, who);

describe('tankTowerDeath', () => {
  it('blames a hit nobody took on the tank whose turn it was', () => {
    expect(read(2, 110_700, 'Unmitigated Explosion')).toEqual({
      cause: 'missedShare',
      blame: [1],
      inheritsFrom: [],
      reason:
        "Unmitigated Explosion comes when nobody takes a hit of Mountain Fire, which the tanks take in turns: it was Player 1's turn.",
    });
  });

  it('blames nobody for a player who filled in for the tanks after the miss, naming it', () => {
    const death = read(5, 115_000, 'Mountain Fire');
    expect([death?.blame, death?.inheritsFrom]).toEqual([[], []]);
    expect(death?.reason).toContain("nobody took its hit at 1:50 (Player 1's turn)");
  });

  it("passes a dead tank's turn on as their death", () => {
    const death = read(2, 110_700, 'Unmitigated Explosion', [{ player: 1, at: 107_000 }]);
    expect([death?.blame, death?.inheritsFrom]).toEqual([[], [1]]);
  });

  it('leaves a tower hit with nothing missed before it, and other attacks, to the usual reading', () => {
    expect(read(2, 105_000, 'Mountain Fire')).toBeNull();
    expect(read(2, 110_700, 'Flame Breath')).toBeNull();
  });
});

// EX4's Bloom 4 (wdbQA3V1gxXnJtzT#4): the spreaders take about 100,000,
// the four on the red tiles a spread reached take millions.
describe('tileSpreadDeath', () => {
  const thunder = (target: number, unmitigated: number) => ({
    action: 3,
    target,
    at: 356_600,
    tick: false,
    amount: unmitigated,
    unmitigated,
  });
  const timeline = {
    actions: [{ id: 3, name: 'Alexandrian Thunder III' }],
    damage: [thunder(1, 105_883), thunder(2, 108_786), thunder(3, 3_154_375), thunder(3, 16_728_996)],
  } as unknown as PullTimeline;
  const read = (player: number, name = 'Alexandrian Thunder III') =>
    tileSpreadDeath(timeline, player, { at: 356_600, name }, name);

  it('blames nobody for a spread on the tiles, since the log has no tiles', () => {
    expect([read(3)?.cause, read(3)?.blame]).toEqual(['failed', []]);
  });

  it("leaves a spreader's own hit and other attacks to the usual reading", () => {
    expect(read(1)).toBeNull();
    expect(read(3, 'Alexandrian Banish III')).toBeNull();
  });
});
