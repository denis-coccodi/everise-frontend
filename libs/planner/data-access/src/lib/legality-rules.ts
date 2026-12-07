import { CatalogAction } from '@everise/core/api-types';
import {
  AETHERFLOW,
  DISSIPATION,
  POOLS,
  RECITATION,
  RECITED,
  STACK_SPENDS,
  recastMsOf,
} from '@everise/planner/scheduler';
import type { Lacking, LegalityCast } from './plan-legality.model';

// A cast this much before its cooldown is back still counts as on time: the log's timings and the plan's slots are
// a few hundred milliseconds apart.
const TOLERANCE_MS = 1_000;
// How long a granted status lasts where its tooltip doesn't say.
const GRANT_MS = 30_000;
// Afflatus Misery: the Blood Lily blooms after 3 lilies spent (and is in bloom at the pull, since 7.4).
const MISERY = 16535;
const BLOOM = 3;
// Rhizomata: one more Addersgall.
const RHIZOMATA = 24309;
// A reaper's Soulsow has no timer: it lasts until Harvest Moon spends it, and is up at the pull (sown out of combat,
// where it's instant).
const SOULSOW = 24387;
const HARVEST_MOON = 24388;
// A bard's Mage's Ballad takes its recast cut off at random while it's sung (Repertoire: an 80% chance on each
// damage-over-time tick to take 7.5s off Heartbreak Shot and Rain of Death), so those charges aren't judged while it
// lasts: 45s, or until the next song.
const MAGES_BALLAD = 114;
const SONG_MS = 45_000;
const SONGS = new Set([MAGES_BALLAD, 116, 3559]); // and Army's Paeon, the Wanderer's Minuet

// What a trait takes off a recast, which no tooltip of the action says: Enhanced Infuriate, 5s off Infuriate for each
// Inner Beast, Steel Cyclone, Fell Cleave and Decimate (as `recastCuts` reads a tooltip: [match, action, seconds]).
const INFURIATE_CUT = ['', 'Infuriate', '5'];
const TRAIT_CUTS: Record<number, string[][]> = {
  49: [INFURIATE_CUT],
  51: [INFURIATE_CUT],
  3549: [INFURIATE_CUT],
  3550: [INFURIATE_CUT],
};

// What a cast takes off another's recast, from its tooltip: "Reduces the recast time of Infuriate by 5 seconds"
// (Inner Chaos). Counted even where the tooltip sets a condition (Tempera Coat's, when its barrier breaks): a cast
// is judged impossible only where it surely was.
function recastCuts(action: CatalogAction, mine: CatalogAction[]): { group: number; ms: number }[] {
  return cached(CUTS, mine, String(action.id), () => cutsOf(action, mine));
}

// What each tooltip says, read once per job's actions (a plan is judged many times over: `withLegalCasts`).
const CUTS = new WeakMap<CatalogAction[], Map<string, { group: number; ms: number }[]>>();
const GRANTERS = new WeakMap<CatalogAction[], Map<string, { id: number; window: number }[]>>();
const NEEDS = new WeakMap<CatalogAction, string | null>();
function cached<T>(store: WeakMap<CatalogAction[], Map<string, T>>, mine: CatalogAction[], key: string, make: () => T) {
  const known = store.get(mine) ?? new Map<string, T>();
  store.set(mine, known);
  if (!known.has(key)) known.set(key, make());
  return known.get(key) as T;
}

// The action an upgrade replaces below its level, where a tooltip names the upgrade: Blazing Shot cuts Double Check
// and Checkmate (level 92), which are Gauss Round and Ricochet below 92.
const BEFORE_UPGRADE: Record<string, string> = { 'Double Check': 'Gauss Round', Checkmate: 'Ricochet' };

function cutsOf(action: CatalogAction, mine: CatalogAction[]): { group: number; ms: number }[] {
  const said = (action.description ?? '').matchAll(
    /reduces the recast time of (?:both )?([A-Z][\w' ]*?)(?: and ([A-Z][\w' ]*?))? by (\d+(?:\.\d+)?)(?:s\b| seconds)/gi,
  );
  const cuts = [
    ...[...said].flatMap(([, first, second, seconds]) => [first, second].filter(Boolean).map((n) => ['', n, seconds])),
    ...(TRAIT_CUTS[action.id] ?? []),
  ];
  return cuts.flatMap(([, name, seconds]) => {
    const named = (n: string | undefined) => mine.find((a) => a.name === n && recastMsOf(a));
    const target = named(name) ?? named(BEFORE_UPGRADE[name]);
    return target ? [{ group: target.cooldownGroup, ms: +seconds * 1000 }] : [];
  });
}

// Each cast whose cooldown isn't back: per cooldown group, charges come back one at a time, a recast apart (not as a
// window of `charges` uses a recast long: two used, each comes back a recast after the one before).
export function recastsShort(casts: LegalityCast[], byId: Map<number, CatalogAction>, mine: CatalogAction[]) {
  const out: Lacking[] = [];
  const states = new Map<number, { max: number; charges: number; back: number | null; recast: number }>();
  for (const a of mine) {
    if (!recastMsOf(a)) continue;
    const had = states.get(a.cooldownGroup);
    const max = Math.max(had?.max ?? 1, a.charges);
    states.set(a.cooldownGroup, { max, charges: max, back: null, recast: Math.max(had?.recast ?? 0, recastMsOf(a)) });
  }
  // Charges back by `at`.
  const advance = (s: { max: number; charges: number; back: number | null; recast: number }, at: number) => {
    while (s.back !== null && s.back <= at + TOLERANCE_MS) {
      s.charges++;
      s.back = s.charges < s.max ? s.back + s.recast : null;
    }
  };
  // The cooldown groups Mage's Ballad may bring a charge back to, and until when. When it ends, they may all be back.
  let song: { until: number; groups: Set<number> } | null = null;
  for (const cast of casts) {
    const action = byId.get(cast.action);
    if (!action) continue;
    if (song && (cast.at > song.until || SONGS.has(cast.action))) {
      for (const group of song.groups) {
        const s = states.get(group);
        if (s) Object.assign(s, { charges: s.max, back: null });
      }
      song = null;
    }
    if (SONGS.has(cast.action))
      song =
        cast.action === MAGES_BALLAD
          ? { until: cast.at + SONG_MS, groups: new Set(recastCuts(action, mine).map((c) => c.group)) }
          : null;
    const state = recastMsOf(action) ? states.get(action.cooldownGroup) : undefined;
    if (state) {
      advance(state, cast.at);
      const proc = song !== null && cast.at <= song.until && song.groups.has(action.cooldownGroup);
      if (state.charges < 1) {
        if (!proc) out.push({ cast, rule: 'recast', needs: `${action.name}'s recast` });
      } else {
        state.charges--;
        state.back ??= cast.at + state.recast;
      }
    }
    if (cast.action === MAGES_BALLAD) continue;
    for (const cut of recastCuts(action, mine)) {
      const target = states.get(cut.group);
      if (target?.back != null) target.back -= cut.ms;
    }
  }
  return out;
}

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z ]/g, '')
    .trim();
// The status a cast needs, from "Can only be executed while under the effect of Impact Imminent."; none for the
// conditions the plan doesn't track (in combat, a target, the faerie summoned).
function needOf(action: CatalogAction): string | null {
  if (!NEEDS.has(action)) NEEDS.set(action, readNeed(action));
  return NEEDS.get(action) ?? null;
}

function readNeed(action: CatalogAction): string | null {
  const m =
    /can only be executed (?:while|when)(?: under the effect of| you are under the effect of)? ([^.|\n]+?)(?: is active| is in full bloom)?[.\n|]/i.exec(
      action.description ?? '',
    );
  if (!m) return null;
  const need = norm(m[1].replace(/^(a|the) /i, ''));
  return /in combat|faerie is summoned|target|enemy|mounted/.test(need) ? null : need;
}

// How long `granter` grants `need` for ("Grants Impact Imminent … Duration: 30s"), or null when it doesn't. An action
// named as the status grants it too (Delirium).
function grantWindow(granter: CatalogAction, need: string): number | null {
  const text = (granter.description ?? '').replace(/\n/g, ' | ');
  const grants = new RegExp('grants (?:\\d+ stacks of )?' + need).exec(text.toLowerCase());
  if (!grants && granter.name.toLowerCase() !== need) return null;
  const from = grants ? grants.index : text.toLowerCase().indexOf(need + ' ');
  const duration = /Duration: (\d+)s/.exec(text.slice(Math.max(0, from)));
  return duration ? +duration[1] * 1000 : GRANT_MS;
}

// A black mage's Astral Fire and Umbral Ice have no timer (since 7.0): each lasts until a cast grants the other
// ("Grants Umbral Ice III and removes Astral Fire"), and Transpose swaps them.
const ELEMENTS = ['astral fire', 'umbral ice'] as const;
type Element = (typeof ELEMENTS)[number];
const TRANSPOSE = 149;
function elementAfter(action: CatalogAction, element: Element | null): Element | null {
  if (action.id === TRANSPOSE) return element && (element === 'astral fire' ? 'umbral ice' : 'astral fire');
  const text = (action.description ?? '').toLowerCase();
  return ELEMENTS.find((e) => text.includes('grants ' + e)) ?? element;
}

// Each cast whose tooltip says it can only be executed under a status no cast of the column granted in time, and each
// Afflatus Misery without 3 lilies spent since the last.
export function enablersMissing(casts: LegalityCast[], mine: CatalogAction[], byId: Map<number, CatalogAction>) {
  const out: Lacking[] = [];
  let lilies = BLOOM;
  // A black mage's element: unknown (anything goes) until a cast grants one.
  let element: Element | null = null;
  let sown = true;
  for (const cast of casts) {
    const action = byId.get(cast.action);
    if (!action) continue;
    if (cast.action === SOULSOW || cast.action === HARVEST_MOON) {
      if (cast.action === HARVEST_MOON && !sown) out.push({ cast, rule: 'enabler', needs: 'soulsow' });
      sown = cast.action === SOULSOW;
      continue;
    }
    if (POOLS[cast.action]?.name === 'Lily') lilies++;
    if (cast.action === MISERY) {
      if (lilies < BLOOM) out.push({ cast, rule: 'blood lily', needs: '3 lilies spent' });
      else lilies -= BLOOM;
      continue;
    }
    const need = needOf(action);
    const was = element;
    element = elementAfter(action, element);
    if (!need) continue;
    if (ELEMENTS.some((e) => need.includes(e))) {
      if (was && !need.includes(was)) out.push({ cast, rule: 'enabler', needs: need });
      continue;
    }
    const granters = cached(GRANTERS, mine, action.id + ':' + need, () =>
      mine
        .filter((g) => g.id !== action.id)
        .map((g) => ({ id: g.id, window: grantWindow(g, need) }))
        .filter((g): g is { id: number; window: number } => g.window !== null),
    );
    if (!granters.length) continue;
    const granted = casts.some((g) => {
      const window = granters.find((x) => x.id === g.action)?.window;
      return window !== undefined && g.at <= cast.at && cast.at - g.at <= window;
    });
    if (!granted) out.push({ cast, rule: 'enabler', needs: need });
  }
  return out;
}

// Each spend of a pool that fills with time (Addersgall, lilies) with none left: full at the pull, one more every
// `gainMs` up to its `max` (Rhizomata adds one).
export function poolsShort(casts: LegalityCast[]): Lacking[] {
  const out: Lacking[] = [];
  const names = new Set(casts.map((c) => POOLS[c.action]).filter((p) => p && /Addersgall|Lily/.test(p.name)));
  for (const pool of names) {
    let level = pool.max;
    let last = 0;
    for (const cast of casts) {
      const gained = Math.floor((cast.at + TOLERANCE_MS - last) / pool.gainMs);
      if (gained > 0) {
        // While full, the timer runs on and what it fills is lost.
        level = Math.min(pool.max, level + gained);
        last += gained * pool.gainMs;
      }
      if (pool.name === 'Addersgall' && cast.action === RHIZOMATA) level = Math.min(pool.max, level + 1);
      if (POOLS[cast.action] !== pool) continue;
      if (level < 1) out.push({ cast, rule: 'pool', needs: pool.name });
      else level--;
    }
  }
  return out;
}

// Each Aetherflow stack spent with none left, from `start` at the pull: Aetherflow and Dissipation set them to 3;
// Recitation makes the next Indomitability or Excogitation free.
export function aetherflowShort(casts: LegalityCast[], start: number): Lacking[] {
  const out: Lacking[] = [];
  let stacks = start;
  let recited = false;
  for (const cast of casts) {
    if (cast.action === AETHERFLOW || cast.action === DISSIPATION) stacks = 3;
    else if (cast.action === RECITATION) recited = true;
    else if (recited && RECITED.has(cast.action)) recited = false;
    else if (STACK_SPENDS.has(cast.action)) {
      if (stacks < 1) out.push({ cast, rule: 'aetherflow', needs: 'an Aetherflow stack' });
      else stacks--;
    }
  }
  return out;
}

// The fewest stacks at the pull the log's own casts need (none in the game; a log can miss a cast).
export const aetherflowAtPull = (log: LegalityCast[]) =>
  [0, 1, 2, 3].find((start) => !aetherflowShort(log, start).length) ?? 3;

// Weaving: a GCD locks its player out of other actions for 0.6s, an oGCD for 0.7s (`WEAVE_MS`), so a third oGCD
// between two GCDs fits only in a gap of 2.7s or more. Each oGCD past two, and past what its gap fits, is flagged:
// the plan's first (moved later by `withLegalCasts`), then the latest. Counted as if every GCD were instant
// (Swiftcast leaves no cast bar), so only what no GCD could leave room for.
const GCD_LOCK_MS = 600;
const OGCD_LOCK_MS = 700;
const WEAVE_SLACK_MS = 100;
export function weavesShort(casts: LegalityCast[], byId: Map<number, CatalogAction>): Lacking[] {
  const out: Lacking[] = [];
  let gcd: LegalityCast | null = null;
  let between: LegalityCast[] = [];
  for (const cast of casts) {
    const action = byId.get(cast.action);
    if (!action) continue;
    if (!action.gcd) {
      between.push(cast);
      continue;
    }
    if (gcd) {
      // Two always pass: the logs' times (a cast's end, Eukrasia's) don't give the room closely enough to judge them.
      const fit = Math.max(2, Math.floor((cast.at - gcd.at - GCD_LOCK_MS + WEAVE_SLACK_MS) / OGCD_LOCK_MS));
      const order = (a: LegalityCast, b: LegalityCast) =>
        Number(b.source === 'plan') - Number(a.source === 'plan') || b.at - a.at;
      for (const extra of [...between].sort(order).slice(0, Math.max(0, between.length - fit)))
        out.push({ cast: extra, rule: 'weave', needs: 'a weave slot' });
    }
    gcd = cast;
    between = [];
  }
  return out;
}
