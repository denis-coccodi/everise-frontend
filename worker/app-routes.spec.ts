import app from '../apps/everise/src/app/app.routes.ts?raw';
import tsconfig from '../tsconfig.base.json?raw';
import wrangler from '../wrangler.jsonc?raw';
import { describe, expect, it } from 'vitest';

// Addresses outside assets.run_worker_first get the 404 page (wrangler.jsonc,
// not_found_handling "404-page"), so every page of the app must be there: a
// route mounted at /x needs "/x" (and "/x/", which the Worker sends to "/x")
// for its own page, and "/x/*" for any below it. Read from the route files,
// as the app is built from them.
const ROUTE_FILES = import.meta.glob('../libs/**/*.routes.ts', { query: '?raw', import: 'default', eager: true });

// wrangler.jsonc as JSON: without its comments (outside strings) and
// trailing commas.
function workerFirst(): string[] {
  const json = wrangler
    .replace(/("(?:[^"\\]|\\.)*")|\/\/[^\n]*/g, (_, text: string | undefined) => text ?? '')
    .replace(/,(\s*[\]}])/g, '$1');
  return JSON.parse(json).assets.run_worker_first;
}

// The paths of a route array's own routes, from the text after its opening
// bracket: their children too where they sit under a '' route (a layout,
// as the editor's ':articleId' does), as those are at the mount's level.
function topPaths(source: string): string[] {
  const paths: string[] = [];
  // The path of the route open at each depth (routes are at odd depths).
  const open: (string | undefined)[] = [];
  let depth = 0;
  for (let i = 0; i < source.length && depth >= 0; i++) {
    const c = source[i];
    if (c === '[' || c === '{' || c === '(') open[++depth] = undefined;
    else if (c === ']' || c === '}' || c === ')') depth--;
    else if (depth % 2 === 1 && source.startsWith('path', i)) {
      const path = /^path:\s*'([^']*)'/.exec(source.slice(i));
      const atMount = open.slice(1, depth).every((parent, d) => d % 2 === 1 || parent === '');
      if (path && atMount) paths.push(path[1]);
      if (path) open[depth] = path[1];
    }
  }
  return paths;
}

// The routes of the array a library exports as `name` (tsconfig.base.json
// gives the library's folder; its route files may be in subfolders).
function libraryPaths(alias: string, name: string): string[] {
  const paths: Record<string, string[]> = JSON.parse(tsconfig).compilerOptions.paths;
  const folder = paths[alias][0].replace(/^\.\//, '../').replace(/[^/]*$/, '');
  for (const [file, source] of Object.entries(ROUTE_FILES)) {
    if (!file.startsWith(folder)) continue;
    const start = new RegExp(`export const ${name}\\b[^=]*=\\s*\\[`).exec(source);
    if (start) return topPaths(source.slice(start.index + start[0].length));
  }
  throw new Error(`No route array ${name} in ${alias}'s route files`);
}

// Each address the app has: "/x" (and "/x/") where the array mounted at x
// has a page of its own (''), "/x/*" where it has pages below (':id',
// 'listings/:id'). Those mounted at the top level (the auth pages) give
// "/<their path>".
function appAddresses(): string[] {
  const addresses = new Set<string>();
  const page = (path: string) => {
    addresses.add(path);
    if (path !== '/') addresses.add(`${path}/`);
  };
  for (const [block, top] of app.matchAll(/path:\s*'([^']*)'[\s\S]*?(?=path:|$)/g)) {
    if (top === '**' || top === 'home') continue;
    const mount = /import\('([^']+)'\)\.then\(\(\w+\) => \w+\.(\w+)\)/.exec(block);
    const children = mount ? libraryPaths(mount[1], mount[2]) : [''];
    expect(children, `routes mounted at '${top}'`).not.toEqual([]);
    if (!top) {
      for (const child of children) page(`/${child}`);
      continue;
    }
    if (children.includes('')) page(`/${top}`);
    if (children.some(Boolean)) addresses.add(`/${top}/*`);
  }
  return [...addresses];
}

describe("the Worker's paths", () => {
  it('cover every page of the app, so none gets the 404 page', () => {
    const listed = workerFirst();
    const addresses = appAddresses();

    // The reading works: a few pages of each kind are found.
    expect(addresses).toEqual(
      expect.arrayContaining(['/', '/about', '/about/', '/login', '/settings', '/profile/*', '/editor', '/editor/*']),
    );
    expect(addresses).not.toContain('/profile');
    // "/x/*" covers "/x/" too.
    const covered = (address: string) =>
      listed.includes(address) || (address.endsWith('/') && listed.includes(`${address}*`));
    expect(addresses.filter((address) => !covered(address))).toEqual([]);
  });

  it('list no path another covers, which Wrangler refuses to deploy', () => {
    const listed = workerFirst();

    expect(listed.filter((path) => path.endsWith('/') && listed.includes(`${path}*`))).toEqual([]);
  });
});
