// Imports the fight strategies of wtfdig (https://wtfdig.info, github.com/mczub/wtfdig, MIT) as plain data for
// the planner's deaths section: for each fight it covers, each strategy's phases and mechanics, with what every
// role of each light party does (the guide's text and pictures, and where the picture marks their spot).
//
//   node scripts/wtfdig-import.mjs [commit] [--all]      (default: wtfdig's latest commit)
//
// Writes apps/everise/src/assets/wtfdig/<fight>.json, index.json (FFLogs encounter → fight, and the commit) and
// LICENSE (wtfdig's, which its data keeps). The pictures (about 140 MB: too much for git) live in R2. Only those the
// committed data doesn't name yet are downloaded (all of them with --all), by the paths wtfdig uses, to
// tmp/wtfdig-pictures, with upload.json listing them for `wrangler r2 bulk put`. The committed data's pictures are
// always in R2: the pictures go up before the data naming them is merged (.github/workflows/wtfdig.yaml does both).
// tmp/wtfdig-report.md sums up the run. wtfdig's author allows the pictures' use with credit, which the planner
// shows next to them.
//
// wtfdig keeps each fight as TypeScript (src/routes/<patch>/<fight>/data.ts). Its files are only READ, never run:
// the TypeScript parser turns them into a syntax tree, and only plain data is taken from it (text, numbers,
// lists, objects, the file's own constants, and the calls that mark a spot on a picture or spread a table over
// the eight roles, re-done here as data). Anything else is left out and listed.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import ts from 'typescript';

const REPO = 'mczub/wtfdig';
const OUT = 'apps/everise/src/assets/wtfdig';
// The pictures go to R2 (served by the backend), not into git: they're written here (ignored) to upload.
const PICTURES = 'tmp/wtfdig-pictures';
const REPORT = 'tmp/wtfdig-report.md';

// wtfdig's fights the planner covers, by their FFLogs encounters (checked by hand against FFLogs' zones: the
// duty's name on wtfdig, the boss's on FFLogs). A Savage fought in two pulls (M12S: Lindwurm, then Lindwurm II)
// has both. Cloud of Darkness (Chaotic) is an alliance raid: the planner doesn't cover it.
const FIGHTS = {
  '70/ex1': [1071], // Worqor Lar Dor: Valigarmanda
  '70/ex2': [1072], // Everkeep: Zoraal Ja
  '70/m1s': [93], // Black Cat
  '70/m4s': [96], // Wicked Thunder
  '71/ex3': [1078], // Sphene's Burden: Queen Eternal
  '72/ex4': [1080], // Recollection: Zelenia
  '72/m5s': [97], // Dancing Green
  '72/m6s': [98], // Sugar Riot
  '72/m7s': [99], // Brute Abombinator
  '72/m8s': [100], // Howling Blade
  '73/ex5': [1081], // Necron's Embrace: Necron
  '73/ex6': [1082], // The Windward Wilds: Guardian Arkveld
  '74/ex7': [1083], // Hell on Rails: Doomtrain
  '74/m9s': [101], // Vamp Fatale
  '74/m10s': [102], // Red Hot and Deep Blue
  '74/m11s': [103], // The Tyrant
  '74/m12s': [104, 105], // Lindwurm, Lindwurm II
  '75/ex8': [1084], // The Unmaking: Enuo
};
// wtfdig's fights left out on purpose, so they aren't reported as new.
const NOT_PLANNED = new Set(['71/chaotic']);

// The calls that mark a spot on a picture (in percent of it), as data.
const SPOT_MARKS = {
  getCircleMaskUrl: (x, y, r) => ({ circles: [[x, y, r]] }),
  getCircleMask: (x, y, r) => ({ circles: [[x, y, r]] }),
  spotlight: (x, y, r) => ({ circles: [[x, y, r]] }),
  getMultiCircleMaskUrl: (...circles) => ({ circles }),
  spotlightMulti: (...circles) => ({ circles }),
  getRectMaskUrl: (xStart, xEnd, yStart, yEnd) => ({ rect: [xStart, xEnd, yStart, yEnd] }),
  spotlightRect: (xStart, xEnd, yStart, yEnd) => ({ rect: [xStart, xEnd, yStart, yEnd] }),
};

// wtfdig's getStratArray: a table of { strategy: { mechanic: { MT: {...}, OT: {...}, ... } } } spread into one
// entry per role and light party, each with its text, picture and spot by strategy.
const SPOTS = [
  ['Tank', 1, 'MT'],
  ['Tank', 2, 'OT'],
  ['Healer', 1, 'H1'],
  ['Healer', 2, 'H2'],
  ['Melee', 1, 'M1'],
  ['Melee', 2, 'M2'],
  ['Ranged', 1, 'R1'],
  ['Ranged', 2, 'R2'],
];
function byStrategy(record, mechanic, property, spot) {
  const out = {};
  for (const [key, strat] of Object.entries(record ?? {})) {
    const entry = strat?.[mechanic];
    out[key] = (spot ? entry?.[spot]?.[property] : entry?.[property]) || '';
  }
  return out;
}
const TABLES = {
  getStringObject: (record, mechanic, property, spot) => byStrategy(record, mechanic, property, spot),
  getStratArray: (record, mechanic) =>
    SPOTS.map(([role, party, spot]) => ({
      role,
      party,
      description: byStrategy(record, mechanic, 'description', spot),
      imageUrl: byStrategy(record, mechanic, 'imageUrl', spot),
      mask: byStrategy(record, mechanic, 'mask', spot),
    })),
};

async function get(url, as = 'text') {
  const headers = { 'User-Agent': 'everise-wtfdig-import' };
  // GitHub's API allows 60 requests an hour without a token; the workflow passes its own.
  if (url.startsWith('https://api.github.com/') && process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  const response = await fetch(url, { headers });
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return as === 'json' ? response.json() : as === 'bytes' ? Buffer.from(await response.arrayBuffer()) : response.text();
}
const raw = (commit, path) => `https://raw.githubusercontent.com/${REPO}/${commit}/${path}`;

// Reads one file's syntax tree as data. Its top-level constants can be referred to by name; what isn't plain
// data comes out undefined and is listed in `skipped`.
function reader(source, file, skipped) {
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
  const constants = new Map();
  const exported = [];
  // The arena diagram helpers it imports (diagram, boss, player...): their calls describe a drawing, kept as
  // data ({ diagram: [args] }), never run.
  const arena = new Set();
  for (const statement of tree.statements) {
    if (
      ts.isImportDeclaration(statement) &&
      ts.isStringLiteral(statement.moduleSpecifier) &&
      statement.moduleSpecifier.text === '$lib/arena'
    ) {
      const names = statement.importClause?.namedBindings;
      if (names && ts.isNamedImports(names)) names.elements.forEach((e) => arena.add(e.name.text));
    }
  }
  for (const statement of tree.statements) {
    if (!ts.isVariableStatement(statement)) continue;
    const isExported = statement.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword);
    for (const d of statement.declarationList.declarations) {
      if (!ts.isIdentifier(d.name) || !d.initializer) continue;
      constants.set(d.name.text, d.initializer);
      if (isExported) exported.push(d.name.text);
    }
  }
  const values = new Map();
  const reading = new Set();
  const constant = (name) => {
    if (values.has(name)) return values.get(name);
    if (!constants.has(name) || reading.has(name)) return undefined;
    reading.add(name);
    const value = read(constants.get(name));
    reading.delete(name);
    values.set(name, value);
    return value;
  };
  const skip = (node, why) => {
    const { line } = tree.getLineAndCharacterOfPosition(node.getStart());
    skipped.push(`${file}:${line + 1} ${why}: ${node.getText().slice(0, 60)}`);
    return undefined;
  };
  const key = (name) =>
    ts.isIdentifier(name) || ts.isStringLiteral(name) || ts.isNumericLiteral(name) ? name.text : undefined;
  function read(node) {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
    if (ts.isNumericLiteral(node)) return Number(node.text);
    if (node.kind === ts.SyntaxKind.TrueKeyword) return true;
    if (node.kind === ts.SyntaxKind.FalseKeyword) return false;
    if (node.kind === ts.SyntaxKind.NullKeyword) return null;
    if (ts.isPrefixUnaryExpression(node) && node.operator === ts.SyntaxKind.MinusToken) return -read(node.operand);
    if (ts.isParenthesizedExpression(node) || ts.isAsExpression(node) || ts.isSatisfiesExpression(node)) {
      return read(node.expression);
    }
    if (ts.isTemplateExpression(node)) {
      let text = node.head.text;
      for (const span of node.templateSpans) {
        const value = read(span.expression);
        if (typeof value !== 'string' && typeof value !== 'number') return skip(node, 'template');
        text += value + span.literal.text;
      }
      return text;
    }
    if (ts.isIdentifier(node)) return node.text === 'undefined' ? undefined : constant(node.text);
    // A property of the file's own data (dnIdyllic.platforms1, table['key']).
    if (ts.isPropertyAccessExpression(node)) return read(node.expression)?.[node.name.text];
    if (ts.isElementAccessExpression(node) && ts.isStringLiteral(node.argumentExpression)) {
      return read(node.expression)?.[node.argumentExpression.text];
    }
    if (ts.isArrayLiteralExpression(node)) {
      return node.elements.flatMap((e) => (ts.isSpreadElement(e) ? (read(e.expression) ?? []) : [read(e)]));
    }
    if (ts.isObjectLiteralExpression(node)) {
      const out = {};
      for (const p of node.properties) {
        if (ts.isPropertyAssignment(p) && key(p.name) !== undefined) out[key(p.name)] = read(p.initializer);
        else if (ts.isShorthandPropertyAssignment(p)) out[p.name.text] = constant(p.name.text);
        else if (ts.isSpreadAssignment(p)) Object.assign(out, read(p.expression) ?? {});
        else skip(p, 'property');
      }
      return out;
    }
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)) {
      const helper = SPOT_MARKS[node.expression.text] ?? TABLES[node.expression.text];
      if (helper) return helper(...node.arguments.map(read));
      if (arena.has(node.expression.text)) return { [node.expression.text]: node.arguments.map(read) };
    }
    return skip(node, 'not data');
  }
  return { constant, exported };
}

// The pictures the committed data names (so already in R2), as "<patch>/<fight>/<name>".
function committedPictures() {
  const known = new Set();
  for (const route of Object.keys(FIGHTS)) {
    const [patch, key] = route.split('/');
    const file = join(OUT, `${key}.json`);
    if (!existsSync(file)) continue;
    collect(JSON.parse(readFileSync(file, 'utf8')), (url) => known.add(`${patch}/${url.replace(/^\.\//, '')}`));
  }
  return known;
}

// wtfdig's patch fights (src/routes/<patch>/<fight>/data.ts) not imported yet: each needs its FFLogs encounters
// added to FIGHTS by hand.
async function newFights(commit) {
  const tree = await get(`https://api.github.com/repos/${REPO}/git/trees/${commit}?recursive=1`, 'json');
  return tree.tree
    .map((entry) => /^src\/routes\/(\d+\/[^/]+)\/data\.ts$/.exec(entry.path)?.[1])
    .filter((route) => route && !FIGHTS[route] && !NOT_PLANNED.has(route));
}

async function main() {
  const args = process.argv.slice(2);
  const all = args.includes('--all');
  const commit =
    args.find((a) => !a.startsWith('--')) ??
    (await get(`https://api.github.com/repos/${REPO}/commits/main`, 'json')).sha;
  mkdirSync(OUT, { recursive: true });
  const known = all ? new Set() : committedPictures();
  const index = { source: `https://github.com/${REPO}`, commit, encounters: {} };
  const pictures = new Set();
  const skipped = [];
  for (const [route, encounters] of Object.entries(FIGHTS)) {
    const [patch, key] = route.split('/');
    const file = `${route}/data.ts`;
    const data = reader(await get(raw(commit, `src/routes/${file}`)), file, skipped);
    const configName = data.exported.find((n) => n.endsWith('FightConfig'));
    const strategiesName = data.exported.find((n) => n.endsWith('Strats'));
    const config = configName && data.constant(configName);
    const strategies = strategiesName && data.constant(strategiesName);
    if (!config?.title || !Array.isArray(strategies)) throw new Error(`${route}: no fight config or strategies`);
    const fight = { key, patch, title: config.title, strategies };
    collect(fight, (url) => pictures.add(`${patch}/${url.replace(/^\.\//, '')}`));
    writeFileSync(join(OUT, `${key}.json`), JSON.stringify(fight));
    for (const id of encounters) index.encounters[id] = key;
    console.log(`${route}: ${config.title}, ${strategies.length} strategies`);
  }

  // The new pictures, where the data's "./<fight>/<name>" paths point (relative to the fight's patch folder), and
  // the list to upload them under the backend's wtfdig/ prefix.
  rmSync(PICTURES, { recursive: true, force: true });
  mkdirSync(PICTURES, { recursive: true });
  const upload = [];
  for (const path of [...pictures].filter((p) => !known.has(p))) {
    const name = path.slice(path.indexOf('/') + 1);
    const file = `${PICTURES}/${name}`;
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, await get(raw(commit, `static/${path}`), 'bytes'));
    upload.push({ key: `wtfdig/${name}`, file });
  }
  writeFileSync(join(PICTURES, 'upload.json'), JSON.stringify(upload, null, 2) + '\n');
  writeFileSync(join(OUT, 'index.json'), JSON.stringify(index, null, 2) + '\n');
  writeFileSync(join(OUT, 'LICENSE'), await get(raw(commit, 'LICENSE')));

  const unplanned = await newFights(commit);
  const lines = [
    `Fight strategies from [wtfdig ${commit.slice(0, 7)}](https://github.com/${REPO}/commit/${commit}): ` +
      `${Object.keys(FIGHTS).length} fights, ${pictures.size} pictures, ${upload.length} of them new.`,
  ];
  if (unplanned.length) {
    lines.push(
      '',
      `New on wtfdig, imported once their FFLogs encounters are added to FIGHTS: ${unplanned.join(', ')}.`,
    );
  }
  if (skipped.length) lines.push('', 'Left out (not plain data):', '', ...skipped.map((s) => `- \`${s}\``));
  writeFileSync(REPORT, lines.join('\n') + '\n');
  console.log(lines.join('\n'));
}

// Every picture path in the data: the texts under imageUrl, imageRotated or alignmentImages, at any depth
// (a picture per strategy, per alignment, or a default with alternatives).
const PICTURE_KEYS = new Set(['imageUrl', 'imageRotated', 'alignmentImages']);
function collect(value, add, inPicture = false) {
  if (typeof value === 'string') {
    if (inPicture && value.startsWith('./')) add(value);
  } else if (Array.isArray(value)) value.forEach((v) => collect(v, add, inPicture));
  else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) collect(v, add, inPicture || PICTURE_KEYS.has(k));
  }
}

await main();
