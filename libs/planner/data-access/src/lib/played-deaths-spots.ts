import type { PullTimeline } from '@everise/core/api-types';
import type { Spot, Spots } from './played-deaths.model';

// Every spot, in the order a party list shows them.
export const SPOTS: readonly Spot[] = ['MT', 'OT', 'H1', 'H2', 'M1', 'M2', 'R1', 'R2'];

// Regen healers are H1, shield healers H2, as strategies set them.
const REGEN_HEALERS = new Set(['WHM', 'AST']);

// The light party a spot belongs to: 1 (MT, H1, M1, R1) or 2.
export function lightParty(spot: Spot): 1 | 2 {
  return spot === 'MT' || spot.endsWith('1') ? 1 : 2;
}

// Each player's spot, as the log suggests it: the main tank is the one the
// boss auto-attacks most; H1 the regen healer (White Mage, Astrologian), H2
// the shield healer; the melee and ranged in the main tank's light party
// are M1 and R1, from where they stood when the party split into two
// groups (a light-party stack), else in party order. With the strategy's
// clock spots (`votes`: how often each player stood at each, clockVotes),
// each pair (the tanks, the healers, the melee, the ranged) goes the way
// they stood when the party spread out, where that tells. The player can
// change any of them.
export function autoSpots(timeline: PullTimeline, votes?: Map<number, Map<Spot, number>>): Spots {
  const names = new Map(timeline.actions.map((a) => [a.id, a.name.toLowerCase()]));
  const autos = (id: number) =>
    timeline.damage.filter((h) => h.target === id && names.get(h.action) === 'attack').length;
  const byRole = (role: string) => timeline.players.filter((p) => p.role === role);
  const tanks = byRole('tank').sort((a, b) => autos(b.id) - autos(a.id));
  const healers = byRole('healer').sort(
    (a, b) => Number(REGEN_HEALERS.has(b.job ?? '')) - Number(REGEN_HEALERS.has(a.job ?? '')),
  );
  const mainTank = tanks[0]?.id;
  // How often each DPS stood with the main tank when the party split in two.
  const withMain = new Map<number, number>();
  if (mainTank !== undefined) {
    for (const groups of splits(timeline)) {
      const main = groups.find((g) => g.includes(mainTank));
      for (const id of main ?? []) withMain.set(id, (withMain.get(id) ?? 0) + 1);
    }
  }
  const byMain = (list: typeof tanks) =>
    [...list].sort((a, b) => (withMain.get(b.id) ?? 0) - (withMain.get(a.id) ?? 0));
  const melee = byMain(byRole('melee'));
  // Physical ranged and casters alike.
  const ranged = byMain([...byRole('ranged'), ...byRole('caster')]);

  const spots: Spots = {};
  const place = (players: { id: number }[], wanted: Spot[]) => {
    for (const p of players) {
      const spot = wanted.find((s) => !Object.values(spots).includes(s));
      if (spot) spots[p.id] = spot;
    }
  };
  place(tanks, ['MT', 'OT']);
  place(healers, ['H1', 'H2']);
  place(melee, ['M1', 'M2']);
  place(ranged, ['R1', 'R2']);
  // A party of more melee or ranged than usual: the rest cover the other
  // DPS pair (a melee as R2, a ranged as M2). MT and OT are always tanks,
  // H1 and H2 always healers, so a party short of one leaves it empty.
  place(
    [...melee, ...ranged].filter((p) => spots[p.id] === undefined),
    ['M1', 'M2', 'R1', 'R2'],
  );
  if (votes) byClock(spots, votes);
  return spots;
}

// Swaps a pair's spots (MT and OT, H1 and H2...) when the clock spots say so:
// more spreads with each at the other's spot than at their own.
function byClock(spots: Spots, votes: Map<number, Map<Spot, number>>) {
  const at = (id: number, spot: Spot) => votes.get(id)?.get(spot) ?? 0;
  for (const [one, two] of [
    ['MT', 'OT'],
    ['H1', 'H2'],
    ['M1', 'M2'],
    ['R1', 'R2'],
  ] as [Spot, Spot][]) {
    const first = Number(Object.keys(spots).find((id) => spots[Number(id)] === one));
    const second = Number(Object.keys(spots).find((id) => spots[Number(id)] === two));
    if (Number.isNaN(first) || Number.isNaN(second)) continue;
    const kept = at(first, one) + at(second, two);
    const swapped = at(first, two) + at(second, one);
    if (swapped > kept) {
      spots[first] = two;
      spots[second] = one;
    }
  }
}

// Where the party stood split into groups when an attack hit several at
// once: players within `NEAR` yalms of one another are one group. Only the
// splits that look like the two light parties (two groups of four, each with
// a tank and a healer) where nobody died: what the party does when a
// light-party stack goes right, not melee and tanks together at the boss.
function splits(timeline: PullTimeline): number[][][] {
  const names = new Map(timeline.actions.map((a) => [a.id, a.name]));
  // Hits of one attack within a second of its first are one use of it.
  const uses: { name: string | undefined; at: number; hits: typeof timeline.damage }[] = [];
  for (const hit of timeline.damage.filter((h) => !h.tick && h.position).sort((a, b) => a.at - b.at)) {
    const name = names.get(hit.action);
    const use = uses.find((u) => u.name === name && hit.at - u.at <= 1_000);
    if (use) use.hits.push(hit);
    else uses.push({ name, at: hit.at, hits: [hit] });
  }
  const result: number[][][] = [];
  for (const use of uses) {
    const died = timeline.deaths.some((d) => d.at >= use.at && d.at - use.at <= 3_000);
    const groups = groupsByPosition(use.hits);
    const role = (id: number) => timeline.players.find((p) => p.id === id)?.role;
    const lightParties = groups.every(
      (g) =>
        g.length === 4 && g.filter((id) => role(id) === 'tank').length === 1 && g.some((id) => role(id) === 'healer'),
    );
    if (!died && groups.length === 2 && lightParties) result.push(groups);
  }
  return result;
}

// Players a hit landed on, in groups by where they stood: within `NEAR`
// yalms of someone in a group, they're in it.
export function groupsByPosition(hits: { target: number; position: { x: number; y: number } | null }[]): number[][] {
  const NEAR = 6;
  const points = [...new Map(hits.filter((h) => h.position).map((h) => [h.target, h.position!])).entries()];
  const groups: { ids: number[]; at: { x: number; y: number }[] }[] = [];
  for (const [id, at] of points) {
    const near = groups.filter((g) => g.at.some((p) => Math.hypot(p.x - at.x, p.y - at.y) <= NEAR));
    const merged = { ids: [id, ...near.flatMap((g) => g.ids)], at: [at, ...near.flatMap((g) => g.at)] };
    for (const g of near) groups.splice(groups.indexOf(g), 1);
    groups.push(merged);
  }
  return groups.map((g) => g.ids);
}
