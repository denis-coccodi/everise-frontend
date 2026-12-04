import type { PullTimeline } from '@everise/core/api-types';
import { untankedDeath } from './played-deaths-untanked';

// M6S's adds as on a wipe's log (DcPvtqa6QwmK8yF4#15): tank 1 holds the
// boss (12), tank 2 holds Yan (24). Tank 1 dies at 351 s and tank 2 takes
// the boss on top of Yan, dying at 365 s; Yan, loose, kills player 7.
const AUTO = 7;
const auto = (source: number, target: number, at: number) => ({ action: AUTO, source, target, at, tick: false });
const timeline = {
  actions: [{ id: AUTO, name: 'attack' }],
  players: [
    { id: 1, role: 'tank' },
    { id: 2, role: 'tank' },
    { id: 7, role: 'melee' },
  ],
  enemies: [
    { id: 12, name: 'Sugar Riot' },
    { id: 24, name: 'Yan' },
  ],
  damage: [
    ...[343_000, 346_000, 349_000].map((at) => auto(12, 1, at)),
    ...[344_000, 347_000, 350_000, 353_000, 356_000, 359_000, 362_000].map((at) => auto(24, 2, at)),
    ...[352_000, 355_000, 358_000, 361_000].map((at) => auto(12, 2, at)),
    auto(24, 7, 366_000),
  ],
  deaths: [
    { at: 351_000, player: 1, action: AUTO, source: 12 },
    { at: 365_000, player: 2, action: AUTO, source: 24 },
  ],
  playerCasts: [],
  heals: [],
} as unknown as PullTimeline;
const who = (id: number) => `Player ${id}`;
const read = (player: number, at: number, source: number, name = 'Attack') =>
  untankedDeath(timeline, player, { at, name, source }, name, who);

describe('untankedDeath', () => {
  it("blames a tank killed holding the dead tank's enemy as that tank's death", () => {
    expect(read(2, 362_000, 24)).toEqual({
      cause: 'earlierMistake',
      blame: [],
      inheritsFrom: [1],
      reason:
        "Killed holding Sugar Riot on top of their own, which Player 1 held until they died at 5:51: one tank taking both tanks' enemies.",
    });
  });

  it("blames a player killed by an enemy whose tank died, nobody holding it since, as that tank's death", () => {
    expect(read(7, 366_000, 24)).toMatchObject({ cause: 'earlierMistake', inheritsFrom: [2] });
  });

  it('leaves a tank killed holding their own enemies, and other attacks, to the usual reading', () => {
    expect(read(1, 349_000, 12)).toBeNull();
    expect(read(7, 366_000, 24, 'Water III')).toBeNull();
  });
});
