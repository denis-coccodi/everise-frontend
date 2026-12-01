import type { PullTimeline } from '@everise/core/api-types';
import type { PullSnapshot } from './played-deaths.model';

// A player's position counts for the moment when they were hit or acted this
// close to it.
const NEAR_MS = 1_500;
// The enemies drawn: those that cast from this long before the moment to
// this long after (an orb pops, then hits).
const ENEMIES_BEFORE_MS = 3_000;
const ENEMIES_AFTER_MS = 1_000;
// The arena's centre, in yalms: where the game puts most fights' arenas.
const CENTRE = { x: 100, y: 100 };
// Room around the farthest one drawn, and the least drawn, in yalms.
const MARGIN = 3;
const LEAST_HALF = 10;

type Point = { x: number; y: number };

// Where everyone stood at `at` (the hit that killed a player), as the log
// has it: each player where they were hit or acted closest to it, within
// `NEAR_MS`, and the enemies that cast around then (Enuo's orbs where they
// popped, the boss). With `north` (an attack: NEW_NORTH), turned about the
// arena's centre so that attack's enemy is at the top, as players read that
// mechanic. Null when the log places nobody then.
export function snapshotAt(timeline: PullTimeline, at: number, north: string | null = null): PullSnapshot | null {
  const names = new Map(timeline.actions.map((a) => [a.id, a.name]));
  const bosses = new Set(timeline.enemies.filter((e) => e.boss).map((e) => e.id));
  const seen = [
    ...timeline.damage.map((h) => ({ id: h.target, at: h.at, position: h.position })),
    ...timeline.playerCasts.map((c) => ({ id: c.source, at: c.at, position: c.position })),
  ];
  const players: PullSnapshot['players'] = [];
  for (const p of timeline.players) {
    let best: (typeof seen)[number] | undefined;
    for (const s of seen) {
      if (s.id !== p.id || !s.position || Math.abs(s.at - at) > NEAR_MS) continue;
      if (!best || Math.abs(s.at - at) < Math.abs(best.at - at)) best = s;
    }
    if (best?.position) players.push({ id: p.id, ...best.position });
  }
  if (!players.length) return null;

  const enemies: PullSnapshot['enemies'] = [];
  for (const c of timeline.enemyCasts) {
    if (!c.position || c.at < at - ENEMIES_BEFORE_MS || c.at > at + ENEMIES_AFTER_MS) continue;
    const name = names.get(c.action) ?? 'Unknown';
    const same = enemies.some((e) => e.name === name && Math.hypot(e.x - c.position!.x, e.y - c.position!.y) < 1);
    if (!same) enemies.push({ name, boss: bosses.has(c.source), ...c.position });
  }

  // Turned so the new north's enemies (their middle) are straight up.
  const marks = north ? enemies.filter((e) => e.name === north) : [];
  const angle = marks.length
    ? Math.atan2(
        marks.reduce((s, e) => s + e.x - CENTRE.x, 0),
        -marks.reduce((s, e) => s + e.y - CENTRE.y, 0),
      )
    : 0;
  const turn = <T extends Point>(p: T): T => {
    const dx = p.x - CENTRE.x;
    const dy = p.y - CENTRE.y;
    const cos = Math.cos(-angle);
    const sin = Math.sin(-angle);
    return { ...p, x: CENTRE.x + dx * cos - dy * sin, y: CENTRE.y + dx * sin + dy * cos };
  };
  const drawn = { players: players.map(turn), enemies: enemies.map(turn) };
  const far = Math.max(...[...drawn.players, ...drawn.enemies].map((p) => Math.hypot(p.x - CENTRE.x, p.y - CENTRE.y)));
  return {
    at,
    centre: CENTRE,
    half: Math.max(far + MARGIN, LEAST_HALF),
    north: marks.length ? north : null,
    ...drawn,
  };
}
