import type { PullTimeline, TimelineHit } from '@everise/core/api-types';
import type { PlayedDeath } from './played-deaths.model';

// Hits of one attack this close together are one use of it.
const SAME_USE_MS = 1_000;
// Where the enemies stood: their casts and hits this close to the bait.
const ENEMIES_WITHIN_MS = 3_000;
// A player this close to an enemy was stacked on it.
const STACKED = 6;

type Point = { x: number; y: number };
const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

type Blamed = Pick<PlayedDeath, 'cause' | 'blame' | 'reason'>;

// A hit made lethal by a Vulnerability Up the player got from an earlier
// hit (`from`): on another player whose bait caught them (caughtInBait),
// else their own mistake, unless the attack gives it to all it hits by
// design (null: judged as a normal hit).
export function vulnerableDeath(
  timeline: PullTimeline,
  player: number,
  { from, designed }: { from: TimelineHit; designed: boolean },
  attack: string,
  label: string,
  who: (id: number) => string,
): Blamed | null {
  const caught = caughtInBait(timeline, player, from, attack, label, who);
  if (caught || designed) return caught;
  return {
    cause: 'earlierMistake',
    blame: [player],
    reason: `${attack} was lethal because of the Vulnerability Up they got from ${label}, an earlier mistake.`,
  };
}

// A player who got a Vulnerability Up from another player's bait: an
// attack aimed at the same non-tanks each time (Feather Ray's Water III,
// on the ranged), whose AoE also caught them, which they don't usually
// take. The strategies have the party stacked on the enemies it kills and
// the baiters drop their AoEs away from it (along the walls): so on the
// baiter whose AoE it was (the nearest) when the player was stacked on an
// enemy, else the player's own (they wandered into it). Null for any other
// Vulnerability Up, or when the log has no positions to tell.
export function caughtInBait(
  timeline: PullTimeline,
  player: number,
  from: TimelineHit,
  attack: string,
  label: string,
  who: (id: number) => string,
): Blamed | null {
  const hits = timeline.damage.filter((h) => !h.tick && h.action === from.action);
  const uses: TimelineHit[][] = [];
  for (const h of [...hits].sort((a, b) => a.at - b.at)) {
    const last = uses.at(-1);
    if (last && h.at - last[0].at <= SAME_USE_MS) last.push(h);
    else uses.push([h]);
  }
  const hitIn = (id: number) => uses.filter((u) => u.some((h) => h.target === id)).length;
  const use = uses.find((u) => u.includes(from));
  const tanks = new Set(timeline.players.filter((p) => p.role === 'tank').map((p) => p.id));
  if (!use || uses.length < 2 || hitIn(player) > 1) return null;
  const baiters = use.filter((h) => h.target !== player && !tanks.has(h.target) && hitIn(h.target) * 2 >= uses.length);
  const mine = from.position;
  const placed = baiters.flatMap((h) =>
    h.position ? [{ id: h.target, at: apart(h.position, mine ?? h.position) }] : [],
  );
  if (!mine || !placed.length || placed.length < baiters.length) return null;
  const baiter = placed.sort((a, b) => a.at - b.at)[0].id;

  const enemies = new Map(timeline.enemies.map((e) => [e.id, e.name]));
  const near = (at: number) => Math.abs(at - from.at) <= ENEMIES_WITHIN_MS;
  const spots = [
    ...timeline.enemyCasts.map((c) => ({ source: c.source, at: c.at, position: c.position })),
    ...timeline.damage.map((h) => ({ source: h.source, at: h.at, position: h.sourcePosition })),
  ].flatMap(({ source, at, position }) =>
    position && source !== -1 && enemies.has(source) && near(at) ? [{ source, off: apart(position, mine) }] : [],
  );
  const on = spots.filter((s) => s.off <= STACKED).sort((a, b) => a.off - b.off)[0];
  if (on) {
    return {
      cause: 'earlierMistake',
      blame: [baiter],
      reason: `${attack} was lethal because of the Vulnerability Up from ${label}, ${who(baiter)}'s bait: they were stacked on ${enemies.get(on.source)}, as the strategies have it, so it was for ${who(baiter)} to drop it away from them.`,
    };
  }
  return {
    cause: 'earlierMistake',
    blame: [player],
    reason: `${attack} was lethal because of the Vulnerability Up from ${label}, ${who(baiter)}'s bait: they stood in it away from the enemies, where nobody was meant to be.`,
  };
}
