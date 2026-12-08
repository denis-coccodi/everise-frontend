// The Worker in front of the static Angular build (see wrangler.jsonc).
//
// /api/* is forwarded to the backend Worker over a service binding (API), so the
// browser only ever talks to this site: no CORS, first-party cookies, and one
// Cloudflare Access login on staging. Everything else is a static file, with
// a 404 page (404.html, with its status) for addresses the app doesn't have.
//
// The pages search engines and link previews read also pass through here:
// their <head> gets the page's own title, description, canonical address,
// card tags and structured data, and <cdt-root> the page's words as plain
// HTML (worker/seo). The app only fills those in after it runs, which link
// previews never wait for and not every crawler does. robots.txt and
// sitemap.xml are written here too, and /.well-known/security.txt.
//
// /guide/* and /docs/* are the documentation, from GitHub Pages (docs.ts).
//
// Only the paths in assets.run_worker_first reach this script: the API, and
// every page of the app (app-routes.spec.ts checks the list against the
// app's routes), which it answers with index.html. Any other address is a
// file, or Cloudflare's 404 page.

import { docsResponse, isDocs } from './docs';
import { APP_HEADERS, DOCS_HEADERS, withSecurityHeaders } from './security-headers';
import { SECURITY_TXT_PATH, securityTxt } from './security-txt';
import { Article, articlePage } from './seo/article-page';
import { SitemapData, robotsTxt, sitemapXml } from './seo/crawling';
import { ListingFound, listingIdIn, listingPage } from './seo/listing-page';
import { PageMeta, headTags, rootContent } from './seo/page-meta';
import { Board, dataCentreIn, dataCentrePage, partyFinderPage } from './seo/party-finder-page';
import { staticPage } from './seo/static-pages';
import { plannerPage } from './seo/planner-page';
import { EventFound, EventList, eventPage, eventsPage } from './seo/event-pages';
import { VenueFound, VenueList, venuePage, venuesDataCentreIn, venuesPage } from './seo/venue-pages';

interface Fetcher {
  fetch(request: Request): Promise<Response>;
}

interface Env {
  API: Fetcher;
  ASSETS: Fetcher;
  // The site's address, for canonical URLs: https://everise.dev.
  SITE_URL: string;
  // "allow" in production; anything else keeps search engines away.
  SEARCH_ENGINES?: string;
}

// Cloudflare's streaming HTML editor, available in every Worker.
interface HtmlElement {
  setInnerContent(content: string, options?: { html: boolean }): void;
  append(content: string, options: { html: boolean }): void;
  remove(): void;
}
interface HtmlRewriter {
  on(selector: string, handlers: { element(element: HtmlElement): void }): HtmlRewriter;
  transform(response: Response): Response;
}
declare const HTMLRewriter: { new (): HtmlRewriter };

// What pageMeta answers for a page that's switched off here.
const NOT_FOUND = 'not-found';
const ARTICLE_PAGE = /^\/article\/([^/]+)\/?$/;
const VENUE_PAGE = /^\/venues\/([^/]+)\/?$/;
const EVENT_PAGE = /^\/events\/(\d+)\/?$/;
// A data centre's old address, /party-finder/light (now ?dc=light).
const OLD_DATA_CENTRE_PAGE = /^\/party-finder\/([a-z]+)\/?$/i;
// How long a page waits for the Party Finder before it's sent without it.
const BOARD_WAIT_MS = 1500;
// How long a page waits to learn whether the planner is on.
const PLANNER_WAIT_MS = 1000;

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);

    if (pathname === '/api' || pathname.startsWith('/api/')) {
      return env.API.fetch(request);
    }

    const indexable = env.SEARCH_ENGINES === 'allow';
    const oldDataCentre = OLD_DATA_CENTRE_PAGE.exec(pathname)?.[1];
    let response: Response;
    if (isDocs(pathname)) {
      response = await docsResponse(request);
    } else if (pathname === '/home' || pathname === '/home/') {
      // The home page's old address: for good at /, its canonical one.
      const url = new URL(request.url);
      response = Response.redirect(`${url.origin}/${url.search}`, 301);
    } else if (oldDataCentre && oldDataCentre.toLowerCase() !== 'listings') {
      // A data centre's old address: for good at its page, keeping the rest
      // of the query string.
      const url = new URL(request.url);
      url.searchParams.delete('dc');
      const rest = url.searchParams.size ? `&${url.searchParams}` : '';
      response = Response.redirect(`${url.origin}${dataCentrePage(oldDataCentre)}${rest}`, 301);
    } else if (pathname.length > 1 && pathname.endsWith('/')) {
      // A page's address with a slash at the end (the docs' pages, which
      // end in one, are answered above): for good at the one without, its
      // canonical address.
      const url = new URL(request.url);
      response = Response.redirect(`${url.origin}${withoutTrailingSlashes(pathname)}${url.search}`, 301);
    } else if (pathname === SECURITY_TXT_PATH) {
      response = textResponse(securityTxt(env.SITE_URL, Date.now()), 'text/plain');
    } else if (pathname === '/robots.txt') {
      response = textResponse(robotsTxt(env.SITE_URL, indexable), 'text/plain');
    } else if (pathname === '/sitemap.xml') {
      const [data, planner] = await Promise.all([
        apiJson<SitemapData>(request, env, '/sitemap'),
        plannerOn(request, env),
      ]);
      response = textResponse(sitemapXml(env.SITE_URL, data, planner), 'application/xml');
    } else if (request.method === 'GET' || request.method === 'HEAD') {
      const meta = await pageMeta(request, env, pathname);
      response =
        meta === NOT_FOUND
          ? await notFound(request, env)
          : meta
            ? await withMeta(request, env, meta)
            : await appPage(request, env);
    } else {
      response = await appPage(request, env);
    }

    const secured = withSecurityHeaders(response, isDocs(pathname) ? DOCS_HEADERS : APP_HEADERS);
    // Staging and previews never end up in search results, nor do venue and
    // event pages (venuePage, eventPage), even when sent without their words.
    if (!indexable || VENUE_PAGE.test(pathname) || EVENT_PAGE.test(pathname)) {
      secured.headers.set('X-Robots-Tag', 'noindex');
    }
    return secured;
  },
};

// What the page at `pathname` says about itself, or undefined to serve the
// app as it is. NOT_FOUND for a page that's switched off here, or a post,
// venue or event the backend says doesn't exist (not when it's only slow).
async function pageMeta(
  request: Request,
  env: Env,
  pathname: string,
): Promise<PageMeta | typeof NOT_FOUND | undefined> {
  const article = ARTICLE_PAGE.exec(pathname);
  if (article) {
    // The post's id, or the slug an old link used.
    const key = encodeURIComponent(decodeURIComponent(article[1]));
    const answer = await apiRead<{ article: Article }>(request, env, `/articles/${key}`);
    if (answer === NOT_FOUND) return NOT_FOUND;
    return answer && articlePage(answer.article, env.SITE_URL);
  }
  const listingId = listingIdIn(pathname);
  if (listingId) {
    const found = await apiJson<ListingFound>(request, env, `/party-finder/listings/${listingId}`, BOARD_WAIT_MS);
    return listingPage(listingId, found);
  }
  const venue = VENUE_PAGE.exec(pathname);
  if (venue) {
    const id = encodeURIComponent(decodeURIComponent(venue[1]));
    const found = await apiRead<VenueFound>(request, env, `/venues/${id}`, BOARD_WAIT_MS);
    if (found === NOT_FOUND) return NOT_FOUND;
    return found && venuePage(found, env.SITE_URL);
  }
  if (pathname === '/venues' || pathname === '/venues/') {
    const dataCentre = venuesDataCentreIn(new URL(request.url));
    const list = await apiJson<VenueList>(request, env, `/venues?dataCentre=${dataCentre}`, BOARD_WAIT_MS);
    return venuesPage(dataCentre, list);
  }
  const event = EVENT_PAGE.exec(pathname);
  if (event) {
    const found = await apiRead<EventFound>(request, env, `/events/${event[1]}`, BOARD_WAIT_MS);
    if (found === NOT_FOUND) return NOT_FOUND;
    return found && eventPage(found, env.SITE_URL);
  }
  if (pathname === '/events' || pathname === '/events/') {
    return eventsPage(await apiJson<EventList>(request, env, '/events', BOARD_WAIT_MS));
  }
  const dataCentre = dataCentreIn(new URL(request.url));
  if (dataCentre || pathname === '/party-finder' || pathname === '/party-finder/') {
    // The regions come with any data centre's board; Light is Everise's.
    const board = await apiJson<Board>(
      request,
      env,
      `/party-finder?dataCentre=${dataCentre ?? 'Light'}`,
      BOARD_WAIT_MS,
    );
    return partyFinderPage(dataCentre, board, env.SITE_URL, Date.now());
  }
  if (pathname === '/planner' || pathname === '/planner/') {
    // Switched off, the app has no such page: not found.
    return (await plannerOn(request, env)) ? plannerPage(new URL(request.url)) : NOT_FOUND;
  }
  const path = pathname.replace(/(.)\/$/, '$1');
  const home = path === '/' || path === '/home';
  return staticPage(path, env.SITE_URL, {
    planner: (home || path === '/about') && (await plannerOn(request, env)),
  });
}

// Whether the fight planner is switched on: the backend only has its API
// then (the `planner` feature), and answers 404 otherwise.
async function plannerOn(request: Request, env: Env): Promise<boolean> {
  return !!(await apiJson<{ available: boolean }>(request, env, '/planner/available', PLANNER_WAIT_MS));
}

// The app, for any of its pages: its index.html (the assets answer 404 for
// a path that isn't a file).
function appPage(request: Request, env: Env): Promise<Response> {
  const origin = new URL(request.url).origin;
  return env.ASSETS.fetch(new Request(`${origin}/`, { method: request.method, headers: request.headers }));
}

// The site's 404 page (404.html), with its status: what the assets answer
// for an address that isn't a file.
function notFound(request: Request, env: Env): Promise<Response> {
  const origin = new URL(request.url).origin;
  return env.ASSETS.fetch(new Request(`${origin}/__not-found`, { headers: request.headers }));
}

// The app's page with the page's tags in its <head> and its words in
// <cdt-root>, which the app replaces when it starts.
async function withMeta(request: Request, env: Env, meta: PageMeta): Promise<Response> {
  const origin = new URL(request.url).origin;
  const page = await env.ASSETS.fetch(new Request(`${origin}/`, { headers: request.headers }));
  if (!page.ok) return page;
  const rewriter = new HTMLRewriter()
    .on('title', { element: (title) => title.setInnerContent(meta.title) })
    .on('meta[property^="og:"], meta[name^="twitter:"], meta[name="description"]', {
      element: (tag) => tag.remove(),
    })
    .on('head', { element: (head) => head.append(headTags(meta, env.SITE_URL), { html: true }) });
  const body = meta.body;
  if (body) rewriter.on('cdt-root', { element: (root) => root.setInnerContent(rootContent(body), { html: true }) });
  return rewriter.transform(page);
}

// An answer from the backend, or undefined when it fails or takes longer
// than `waitMs`: the page is then sent without it.
async function apiJson<T>(request: Request, env: Env, path: string, waitMs?: number): Promise<T | undefined> {
  const answer = await apiRead<T>(request, env, path, waitMs);
  return answer === NOT_FOUND ? undefined : answer;
}

// apiJson, telling apart the backend saying it doesn't exist (404):
// NOT_FOUND.
async function apiRead<T>(
  request: Request,
  env: Env,
  path: string,
  waitMs?: number,
): Promise<T | typeof NOT_FOUND | undefined> {
  const origin = new URL(request.url).origin;
  const read = (async () => {
    try {
      const answer = await env.API.fetch(
        new Request(`${origin}/api${path}`, { headers: { Accept: 'application/json' } }),
      );
      if (answer.status === 404) return NOT_FOUND;
      return answer.ok ? ((await answer.json()) as T) : undefined;
    } catch {
      return undefined;
    }
  })();
  if (!waitMs) return read;
  return Promise.race([read, new Promise<undefined>((resolve) => setTimeout(() => resolve(undefined), waitMs))]);
}

// The path without the slashes at its end, counted back from the end: a
// regex for it backtracks on a long run of slashes followed by more path.
function withoutTrailingSlashes(path: string): string {
  let end = path.length;
  while (end > 0 && path[end - 1] === '/') end--;
  return path.slice(0, end);
}

function textResponse(body: string, type: string): Response {
  return new Response(body, {
    headers: { 'Content-Type': `${type}; charset=utf-8`, 'Cache-Control': 'public, max-age=3600' },
  });
}
