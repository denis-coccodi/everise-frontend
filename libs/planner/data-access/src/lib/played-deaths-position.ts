import type { OutOfPosition, PullSnapshot, Spot, Spots } from './played-deaths.model';

// A player this close to the arena's centre (yalms) has no direction to tell.
const MIDDLE = 4;
// Off their spot's direction by more than this (radians), and nearer another
// spot's: out of position.
const SLACK = Math.PI / 6;
// The picture's layout holds for that moment when at least this share of the
// players judged, and this many, stand where it puts their spots.
const AGREE = 0.75;
const LEAST = 5;

const apart = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
// A direction as a clock hour, 12 at the top.
const hour = (angle: number) => ((Math.round((angle * 180) / Math.PI / 30) % 12) + 12) % 12 || 12;

// Who wasn't where the strategy's picture puts their spot (`directions`,
// spotDirections) when a death's hit landed (`snapshot`, turned to the
// mechanic's new north if it has one), judged by direction from the arena's
// centre: a player is off when their direction is nearer another spot's than
// their own, and more than 30° from their own. Only judged when most of the
// party stood as the picture has it (at least 75% of at least five), so the
// layout is the picture's (orbs that move every pull mostly aren't): null
// otherwise.
export function outOfPosition(
  snapshot: PullSnapshot,
  directions: Partial<Record<Spot, number>>,
  spots: Spots,
): OutOfPosition | null {
  const { centre } = snapshot;
  const wanted = Object.values(directions) as number[];
  const judged = snapshot.players.flatMap((p) => {
    const spot = spots[p.id];
    const want = spot ? directions[spot] : undefined;
    if (want === undefined || Math.hypot(p.x - centre.x, p.y - centre.y) < MIDDLE) return [];
    const at = Math.atan2(p.x - centre.x, -(p.y - centre.y));
    const nearest = Math.min(...wanted.map((w) => apart(at, w)));
    const off = apart(at, want) > SLACK && apart(at, want) > nearest;
    return [{ id: p.id, off, at: hour(at), want: hour(want) }];
  });
  const fine = judged.filter((j) => !j.off).length;
  if (judged.length < LEAST || fine < AGREE * judged.length) return null;
  return { off: judged.filter((j) => j.off).map(({ id, at, want }) => ({ id, at, want })) };
}
