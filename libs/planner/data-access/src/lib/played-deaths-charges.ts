import type { PullTimeline } from '@everise/core/api-types';
import { WILD_CHARGES } from './fight-wild-charges';
import type { PlayedDeath } from './played-deaths.model';

// A charge's casts this long before its hits are where its lines start.
const CAST_BEFORE_MS = 2_000;
// Hits of one charge this close together are one use of it.
const SAME_USE_MS = 1_000;
// Nearer the charge than everyone else in their line by this many yalms:
// out in front on their own, not in the group.
const FAR_OUT = 3;

const yalms = (n: number) => `${Math.round(n * 10) / 10} yalms`;

// A non-tank killed taking a wild charge's near hit (WILD_CHARGES), the
// first in their line: theirs when they stood far out towards the charge,
// ahead of the other non-tanks in it (the user's rule: judged by where they
// stood first; a tank who followed them out had no business doing so),
// else the tanks': those in the line but not in front, or with none in
// it, those in no line (or two tanks sharing the other); a tank already
// dead passes on their own death's blame. Null for any
// other death, or when the log has no positions to tell.
export function wildChargeDeath(
  timeline: PullTimeline,
  player: number,
  hit: { at: number; name: string },
  attack: string,
  alive: number[],
  list: (ids: number[]) => string,
): Pick<PlayedDeath, 'cause' | 'blame' | 'inheritsFrom' | 'reason'> | null {
  if (!WILD_CHARGES.includes(hit.name)) return null;
  const tanks = timeline.players.filter((p) => p.role === 'tank').map((p) => p.id);
  if (tanks.includes(player)) return null;
  const action = new Set(timeline.actions.filter((a) => a.name === hit.name).map((a) => a.id));
  const starts = timeline.enemyCasts
    .filter((c) => action.has(c.action) && c.position && c.at <= hit.at && hit.at - c.at <= CAST_BEFORE_MS)
    .map((c) => c.position!);
  const hits = timeline.damage.filter(
    (h) => !h.tick && action.has(h.action) && h.position && Math.abs(h.at - hit.at) <= SAME_USE_MS,
  );
  const mine = hits.find((h) => h.target === player);
  // Lines logged from one spot (the arena's centre, on a pull's first use): no starts to go by.
  const apart = starts.every((s, i) => starts.slice(i + 1).every((o) => Math.hypot(s.x - o.x, s.y - o.y) >= 1));
  if (!starts.length || !apart || !mine) return null;
  const from = (p: { x: number; y: number }) => {
    const ds = starts.map((s) => Math.hypot(p.x - s.x, p.y - s.y));
    return { start: ds.indexOf(Math.min(...ds)), d: Math.min(...ds) };
  };
  const me = from(mine.position!);
  const line = hits
    .filter((h) => h.target !== player)
    .map((h) => ({ id: h.target, ...from(h.position!) }))
    .filter((h) => h.start === me.start);
  // Not the first in line: not the near hit.
  if (line.some((h) => h.d < me.d)) return null;
  // The rest of the group, tanks aside: their line's, else everyone's.
  const others = hits
    .filter((h) => h.target !== player && !tanks.includes(h.target))
    .map((h) => ({ id: h.target, ...from(h.position!) }));
  const group = others.some((h) => h.start === me.start) ? others.filter((h) => h.start === me.start) : others;
  const nearest = Math.min(...group.map((h) => h.d));
  if (group.length && nearest - me.d > FAR_OUT) {
    return {
      cause: 'failed',
      blame: [player],
      reason: `${attack} is a wild charge whose first player in line takes far more, for a tank in front: they stood far out towards the charge, ${yalms(nearest - me.d)} nearer it than the rest of their group, where nobody was meant to be.`,
    };
  }
  const inLine = line.filter((h) => tanks.includes(h.id)).map((h) => h.id);
  // With no tank in their line: the tanks in none, else a line's second tank.
  const lineOf = new Map(hits.map((h) => [h.target, from(h.position!).start]));
  const doubled = (t: number) => tanks.filter((o) => o !== t && lineOf.get(o) === lineOf.get(t)).length > 0;
  const free = tanks.filter((t) => alive.includes(t) && !lineOf.has(t));
  const blame = inLine.length ? inLine : free.length ? free : tanks.filter((t) => lineOf.has(t) && doubled(t));
  const gone = inLine.length ? [] : tanks.filter((t) => !alive.includes(t));
  if (!blame.length && !gone.length) return null;
  const why = inLine.length
    ? `${list(inLine)} stood in the line but not in front of them`
    : `no tank was in their line${blame.length ? ` (${list(blame)} ${free.length ? 'took no part in it' : 'stood in the other line together'})` : ''}${gone.length ? ` (${list(gone)} ${gone.length === 1 ? 'was' : 'were'} already dead)` : ''}`;
  return {
    cause: 'missedShare',
    blame,
    inheritsFrom: gone,
    reason: `${attack} is a wild charge whose first player in line takes far more, for a tank in front: ${why}, so it reached them.`,
  };
}
