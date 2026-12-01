import type { CatalogAction, PullTimeline, TimelineCast } from '@everise/core/api-types';
import type { MpModel } from './mp';
import type { PlannedUse } from './plan.model';
import { THIN_AIR } from './thin-air';
import type { Weaving } from './weaving';

export const LUCID_DREAMING = 7562;
const LUCID_MS = 60_000;
// The guides use it once MP drops below about 8,000: lower, and its 3,850
// MP would come too late; higher, and some of it would overcap.
const BELOW = 8_000;

// Of the replanned players, the healers (their Lucid Dreaming) and white
// mages (their Thin Air), and those tools, which the plan schedules.
export function mpTools(players: PullTimeline['players']) {
  const healers = players.filter((p) => p.role === 'healer').map((p) => p.id);
  const whms = players.filter((p) => p.job === 'WHM').map((p) => p.id);
  const tools = [
    ...healers.map((player) => ({ player, action: LUCID_DREAMING })),
    ...whms.map((player) => ({ player, action: THIN_AIR })),
  ];
  return { healers, whms, tools };
}

// Where a replanned healer uses Lucid Dreaming in a plan: whenever their MP
// with the plan's `uses` drops below 8,000, as soon as its recast allows, in
// the first weave slot from then. Each one's MP counts for the next.
export function lucidTimes(
  player: number,
  mp: MpModel,
  uses: PlannedUse[],
  weaving: Weaving,
  byId: Map<number, CatalogAction>,
  durationMs: number,
): number[] {
  // Their presses: an event (`again: 'ends'`, Macrocosmos healing as it ends) takes no slot.
  const own = uses.filter((u) => u.player === player && u.again !== 'ends');
  const occupied = own.map((u) => ({
    at: u.at,
    gcd: !!byId.get(u.action)?.gcd,
    castMs: byId.get(u.action)?.castMs ?? 0,
  }));
  const times: number[] = [];
  let ready = 0;
  for (;;) {
    const lucids = times.map((at) => ({ action: LUCID_DREAMING, at }));
    const low = mp.curve(player, [...own, ...lucids]).find((c) => c.at >= ready && c.mp < BELOW);
    if (!low) break;
    const taken = [...occupied, ...times.map((at) => ({ at, gcd: false, castMs: 0 }))];
    const at = weaving.ogcdAfter(player, low.at, durationMs, taken);
    if (at === null) break;
    times.push(at);
    ready = at + LUCID_MS;
  }
  return times;
}

export function lucidUse(player: number, at: number): PlannedUse {
  return { player, action: LUCID_DREAMING, name: 'Lucid Dreaming', at, target: null, covers: [] };
}

// A Lucid Dreaming the plan placed, as the MP model counts it throughout
// (`MpExtras.fixed`): the MP checks of the passes after see its MP, as
// they saw the played ones' before.
export function lucidCast(use: PlannedUse): TimelineCast {
  return { at: use.at, source: use.player, target: null, action: use.action, castMs: null, position: null };
}
