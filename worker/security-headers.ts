// The security headers every page of the site is sent with. The Worker adds
// them to the pages it answers (index.ts). Cloudflare adds them from
// apps/everise/src/_headers to the files it serves without the Worker: the
// app's other pages and its scripts. The spec checks that _headers matches
// this file.

// What a page may load, and from where.
const SOURCES: Record<string, string[]> = {
  'default-src': ["'self'"],
  // The app's scripts are its own, plus:
  // - Turnstile, the "not a bot" check on the sign-up and login forms;
  // - Cloudflare Web Analytics' beacon (main.ts);
  // - the one inline handler the build writes, onload="this.media='all'",
  //   which switches the stylesheet on once it loads.
  'script-src': [
    "'self'",
    'https://challenges.cloudflare.com',
    'https://static.cloudflareinsights.com',
    "'unsafe-hashes'",
    "'sha256-MhtPZXr7+LpJUY5qtMutB+qWfQtMaPccfe7QXtCcEYc='",
  ],
  // Angular sets styles inline, and the build inlines the critical CSS.
  'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
  'font-src': ["'self'", 'https://fonts.gstatic.com'],
  // Posts, venues, events and avatars show pictures from many sites
  // (Discord, Tenor, Imgur, Partake, FFXIV Venues, XIVAPI...), and picked
  // files are previewed from blob: addresses.
  'img-src': ["'self'", 'data:', 'blob:', 'https:'],
  // The XLS export fetches the game icons from XIVAPI; the analytics beacon
  // reports to Cloudflare. `npm run start-worker` serves the debug build,
  // which calls the local backend on port 8080 (environment.ts).
  'connect-src': [
    "'self'",
    'https://v2.xivapi.com',
    'https://cloudflareinsights.com',
    'http://localhost:8080',
    'ws://localhost:8080',
  ],
  // Turnstile's check and the posts' YouTube videos.
  'frame-src': ['https://challenges.cloudflare.com', 'https://www.youtube-nocookie.com'],
  'worker-src': ["'self'"],
  'object-src': ["'none'"],
  'base-uri': ["'self'"],
  'form-action': ["'self'"],
  // No other site may show these pages in a frame.
  'frame-ancestors': ["'none'"],
};

function policy(sources: Record<string, string[]>): string {
  return Object.entries(sources)
    .map(([directive, list]) => `${directive} ${list.join(' ')}`)
    .join('; ');
}

const COMMON: Record<string, string> = {
  // A year of HTTPS only. Not includeSubDomains or preload: both are hard to
  // undo.
  'Strict-Transport-Security': 'max-age=31536000',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
};

// The app's pages.
export const APP_HEADERS: Record<string, string> = {
  ...COMMON,
  'Content-Security-Policy': policy(SOURCES),
};

// The documentation (/guide/, /docs/), built by GitHub Pages: its pages run
// small inline scripts of their own (the GitHub Pages redirect, the folded
// contents), which change with the docs, so inline scripts are allowed there.
// The pages are written in our repositories, with nothing from users in them.
export const DOCS_HEADERS: Record<string, string> = {
  ...COMMON,
  'Content-Security-Policy': policy({ ...SOURCES, 'script-src': ["'self'", "'unsafe-inline'"] }),
};

// `response` with the headers added.
export function withSecurityHeaders(response: Response, headers: Record<string, string>): Response {
  const secured = new Response(response.body, response);
  for (const [name, value] of Object.entries(headers)) secured.headers.set(name, value);
  return secured;
}
