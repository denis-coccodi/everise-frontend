import type { PullTimeline } from '@everise/core/api-types';
import { actionCatalog, pullTimeline } from './planner-fixtures';
import { blameTotals, pullDeaths, pullSpots } from './pull-deaths';
import type { PlayedDeath } from './played-deaths.model';

const death = (player: number, blame: number[], cause: PlayedDeath['cause'] = 'mechanic'): PlayedDeath => ({
  player,
  at: 10_000,
  killedBy: null,
  cause,
  blame,
  reason: '',
});

// A pull with these players in it (ids, named "P<id>", all PLD unless said).
const pull = (ids: number[], jobs: Record<number, string> = {}): PullTimeline => ({
  ...pullTimeline(),
  players: ids.map((id) => ({ id, name: `P${id}`, server: 'Phoenix', job: jobs[id] ?? 'PLD', role: 'tank' })),
});

describe('blameTotals', () => {
  it('counts each player’s blames over the pulls, and per pull they were in', () => {
    const rows = blameTotals([
      { timeline: pull([1, 2]), deaths: [death(1, [1]), death(2, [1, 2])] },
      { timeline: pull([1, 2]), deaths: [] },
      { timeline: pull([1, 3]), deaths: [death(3, [3])] },
      { timeline: pull([1]), deaths: [] },
    ]);
    expect(rows.map(({ name, pulls, blames, perPull }) => ({ name, pulls, blames, perPull }))).toEqual([
      // One blame in their only pull comes first, ahead of two over four;
      // at the same rate, the one in more pulls first.
      { name: 'P3', pulls: 1, blames: 1, perPull: 1 },
      { name: 'P1', pulls: 4, blames: 2, perPull: 0.5 },
      { name: 'P2', pulls: 2, blames: 1, perPull: 0.5 },
    ]);
  });

  it('leaves out deaths in a wipe already under way, as each pull’s tally does', () => {
    const [row] = blameTotals([{ timeline: pull([1]), deaths: [death(1, [1]), death(1, [1], 'cascade')] }]);
    expect(row.blames).toBe(1);
  });

  it('lists players never blamed, and every job they played', () => {
    const rows = blameTotals([
      { timeline: pull([1, 2]), deaths: [] },
      { timeline: pull([1, 2], { 2: 'WAR' }), deaths: [] },
    ]);
    expect(rows.find((r) => r.player === 2)).toMatchObject({ blames: 0, perPull: 0, jobs: ['PLD', 'WAR'] });
  });
});

describe('pullDeaths', () => {
  it('explains a pull’s deaths without a strategy, by the log’s spots', () => {
    const timeline = pullTimeline();
    const spots = pullSpots(timeline, null, null, {});
    const deaths = pullDeaths(timeline, actionCatalog(), null, null, spots);
    expect(deaths.map((d) => d.player)).toEqual(timeline.deaths.map((d) => d.player));
  });
});

describe('pullSpots', () => {
  it('keeps the user’s changes over the log’s spots', () => {
    const timeline = pullTimeline();
    const [first] = timeline.players;
    expect(pullSpots(timeline, null, null, { [first.id]: 'R2' })[first.id]).toBe('R2');
  });
});
