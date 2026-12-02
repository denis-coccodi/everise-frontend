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
  const stacks = stacksOf(directions);
  if (stacks) return stackPositions(snapshot, directions, spots);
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

// Whether the picture puts several spots on one mark: stacks (a light party
// each), not a spot each.
function stacksOf(directions: Partial<Record<Spot, number>>): boolean {
  const marks = new Set(Object.values(directions).map((d) => d!.toFixed(3)));
  return marks.size < Object.keys(directions).length / 2;
}

// For stacks: who stood nearer the middle of another stack's players than
// their own's (the others the picture puts on their mark), as clock hours
// of where they stood and their stack's mark. Judged when at least five
// players are placed and three in four stood with their own.
function stackPositions(
  snapshot: PullSnapshot,
  directions: Partial<Record<Spot, number>>,
  spots: Spots,
): OutOfPosition | null {
  const placed = snapshot.players.filter((p) => spots[p.id] && directions[spots[p.id]!] !== undefined);
  const mark = (id: number) => directions[spots[id]!]!.toFixed(3);
  const middle = (ps: typeof placed) => ({
    x: ps.reduce((s, p) => s + p.x, 0) / ps.length,
    y: ps.reduce((s, p) => s + p.y, 0) / ps.length,
  });
  const { centre } = snapshot;
  const judged = placed.flatMap((p) => {
    const own = placed.filter((o) => o.id !== p.id && mark(o.id) === mark(p.id));
    const others = [...new Set(placed.map((o) => mark(o.id)))].filter((m) => m !== mark(p.id));
    if (!own.length) return [];
    const distance = (ps: typeof placed) => {
      const m = middle(ps);
      return Math.hypot(p.x - m.x, p.y - m.y);
    };
    const mine = distance(own);
    const off = others.some((m) => {
      const theirs = placed.filter((o) => mark(o.id) === m);
      return theirs.length > 0 && distance(theirs) < mine;
    });
    const at = Math.atan2(p.x - centre.x, -(p.y - centre.y));
    return [{ id: p.id, off, at: hour(at), want: hour(directions[spots[p.id]!]!) }];
  });
  const fine = judged.filter((j) => !j.off).length;
  if (judged.length < LEAST || fine < AGREE * judged.length) return null;
  return { off: judged.filter((j) => j.off).map(({ id, at, want }) => ({ id, at, want })), stacks: true };
}
