import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Addresses outside assets.run_worker_first get the 404 page (wrangler.jsonc,
// not_found_handling "404-page"), so every page of the app must be there: a
// route mounted at /x needs "/x" for its own page and "/x/*" for any below
// it. Read from the route files, as the app is built from them.
const ROOT = join(__dirname, '..');
const read = (path: string) => readFileSync(join(ROOT, path), 'utf8');

function workerFirst(): string[] {
  const config = read('wrangler.jsonc').replace(/^\s*\/\/.*$/gm, '');
  return JSON.parse(config).assets.run_worker_first;
}

// The paths a route file declares, at any depth, in order.
const pathsIn = (source: string) => [...source.matchAll(/path:\s*'([^']*)'/g)].map((match) => match[1]);

// A library's routes, from its import alias (tsconfig.base.json).
function libraryPaths(alias: string): string[] {
  const paths: Record<string, string[]> = JSON.parse(read('tsconfig.base.json')).compilerOptions.paths;
  const folder = dirname(paths[alias][0]);
  return readdirSync(join(ROOT, folder))
    .filter((name) => name.endsWith('.routes.ts'))
    .flatMap((name) => pathsIn(read(join(folder, name))));
}

// Each address the app has: "/x" where a library's first route is its own
// page (''), "/x/*" where it has pages below (':id', 'listings/:id'). The
// libraries mounted at the top level (the auth pages) give "/<their path>".
function appAddresses(): string[] {
  const app = read('apps/everise/src/app/app.routes.ts');
  const addresses = new Set<string>();
  for (const [block, top] of app.matchAll(/path:\s*'([^']*)'[\s\S]*?(?=path:|$)/g)) {
    if (top === '**' || top === 'home') continue;
    const alias = /import\('([^']+)'\)/.exec(block)?.[1];
    const children = alias ? libraryPaths(alias) : [''];
    if (!top) {
      for (const child of children) addresses.add(`/${child}`);
      continue;
    }
    if (children[0] === '') addresses.add(`/${top}`);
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
      expect.arrayContaining(['/', '/about', '/login', '/settings', '/profile/*', '/editor', '/editor/*']),
    );
    expect(addresses).not.toContain('/profile');
    expect(addresses.filter((address) => !listed.includes(address))).toEqual([]);
  });
});
