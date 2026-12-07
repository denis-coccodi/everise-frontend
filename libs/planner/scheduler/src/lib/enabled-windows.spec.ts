import type { ActionCatalog } from '@everise/core/api-types';
import { pull } from './scheduler-fixtures';
import { enablerUses, withEnablerWindows } from './enabled-windows';
import type { PlannedUse } from './plan.model';

describe('withEnablerWindows', () => {
  it('has Lux Solaris usable only in the 30s from each Refulgent Lux its summoner had', () => {
    const t = pull([]);
    const aura = (from: number, to: number, target = 4) => ({
      status: 3874,
      source: target,
      target,
      from,
      to,
      stacks: null,
      shield: null,
    });
    // Spent after 5s at 60s; another player's doesn't count.
    t.auras.push(aura(60_000, 65_000), aura(180_000, 210_000), aura(100_000, 130_000, 5));
    type Tool = { player: number; action: number; away?: { from: number; to: number }[] };
    const tools: Tool[] = [
      { player: 4, action: 36997 },
      { player: 4, action: 7560 },
    ];

    const [lux, addle] = withEnablerWindows(t, tools);

    expect(lux.away).toEqual([
      { from: -Infinity, to: 60_000 },
      { from: 90_000, to: 180_000 },
      { from: 210_000, to: Infinity },
    ]);
    expect(addle).toBe(tools[1]);
  });

  it('has it away the whole pull without the status', () => {
    expect(
      withEnablerWindows(pull([]), [
        { player: 4, action: 36997 } as { player: number; action: number; away?: { from: number; to: number }[] },
      ])[0].away,
    ).toEqual([{ from: -Infinity, to: Infinity }]);
  });

  type Tool = { player: number; action: number; away?: { from: number; to: number }[] };
  const cast = (at: number, source: number, action: number) => ({
    at,
    source,
    target: null,
    action,
    castMs: null,
    position: null,
  });

  it('past a wipe point, gives Lux Solaris 30s from 1s before each Searing Light, and Star Prism 20s from Starry Muse', () => {
    const t = pull([]);
    // Played before the wipe point (100s): the statuses. Past it: their raid buffs on cooldown.
    t.auras.push({ status: 3874, source: 4, target: 4, from: 10_000, to: 20_000, stacks: null, shield: null });
    t.playerCasts.push(cast(130_000, 4, 25801), cast(131_000, 5, 34675));
    const late = new Map([
      [4, 100_000],
      [5, 100_000],
    ]);
    const tools = [
      { player: 4, action: 36997 },
      { player: 5, action: 34681 },
    ] as Tool[];

    const [lux, prism] = withEnablerWindows(t, tools, late);

    expect(lux.away).toEqual([
      { from: -Infinity, to: 10_000 },
      { from: 40_000, to: 129_000 },
      { from: 159_000, to: Infinity },
    ]);
    expect(prism.away).toEqual([
      { from: -Infinity, to: 131_000 },
      { from: 151_000, to: Infinity },
    ]);
  });

  it('keeps Improvised Finish out of the start of each burst window', () => {
    const t = pull([]);
    // Two players' raid buffs at 60s: a window.
    t.playerCasts.push(cast(60_000, 4, 25801), cast(61_000, 5, 7520));

    const [finish] = withEnablerWindows(t, [{ player: 6, action: 25789 }] as Tool[]);

    expect(finish.away).toEqual([{ from: 56_000, to: 80_000 }]);
  });

  it("shows what grants a late player's burst heal, once a window, and nothing for one played", () => {
    const t = pull([]);
    t.playerCasts.push(cast(130_000, 4, 25801));
    const catalog = { actions: [{ id: 36992, name: 'Summon Solar Bahamut' }] } as ActionCatalog;
    const use = (at: number, extra: Partial<PlannedUse> = {}): PlannedUse => ({
      player: 4,
      action: 36997,
      name: 'Lux Solaris',
      at,
      target: null,
      covers: [],
      ...extra,
    });
    const uses = [use(140_000), use(150_000), use(50_000, { played: true })];

    const shown = enablerUses(t, catalog, uses, new Map([[4, 100_000]]));

    expect(shown).toEqual([
      { player: 4, action: 36992, name: 'Summon Solar Bahamut', at: 129_000, target: null, covers: [] },
    ]);
  });

  it("puts Soteria's heals on whoever has the sage's Kardion", () => {
    const t = pull([]);
    t.auras.push({ status: 2605, source: 2, target: 1, from: 0, to: 300_000, stacks: null, shield: null });

    const [soteria] = withEnablerWindows(t, [
      { player: 2, action: 24294 } as { player: number; action: number; kardion?: unknown },
    ]);

    expect(soteria.kardion).toEqual([{ from: 0, to: 300_000, player: 1 }]);
  });
});
