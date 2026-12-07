import file from '../apps/everise/src/_headers?raw';
import { describe, expect, it } from 'vitest';
import worker from './index';
import { APP_HEADERS } from './security-headers';

const env = {
  API: { fetch: async () => new Response('{}') },
  ASSETS: { fetch: async () => new Response('<html></html>') },
  SITE_URL: 'https://everise.dev',
  SEARCH_ENGINES: 'allow',
};
const docs = async () => new Response('<html></html>', { headers: { 'content-type': 'text/html' } });

describe('the security headers', () => {
  it('come with the pages the Worker answers, redirects included', async () => {
    for (const path of ['/settings', '/home', '/robots.txt']) {
      const response = await worker.fetch(new Request(`https://everise.dev${path}`), env);

      for (const [name, value] of Object.entries(APP_HEADERS)) expect(response.headers.get(name)).toBe(value);
    }
  });

  it("let the docs' own inline scripts run, but not the app's pages", async () => {
    const realFetch = globalThis.fetch;
    globalThis.fetch = docs;
    try {
      const page = await worker.fetch(new Request('https://everise.dev/docs/backend/'), env);
      const app = await worker.fetch(new Request('https://everise.dev/settings'), env);

      const scripts = (response: Response) =>
        response.headers
          .get('Content-Security-Policy')
          ?.split('; ')
          .find((directive) => directive.startsWith('script-src '));

      expect(scripts(page)).toBe("script-src 'self' 'unsafe-inline'");
      expect(scripts(app)).not.toContain("'unsafe-inline'");
      expect(scripts(app)).toContain("'unsafe-hashes'");
    } finally {
      globalThis.fetch = realFetch;
    }
  });

  it('keep staging out of search results', async () => {
    const response = await worker.fetch(new Request('https://everise.dev/settings'), {
      ...env,
      SEARCH_ENGINES: 'block',
    });

    expect(response.headers.get('X-Robots-Tag')).toBe('noindex');
    expect(response.headers.get('X-Frame-Options')).toBe('DENY');
  });

  it('are the same in _headers, for the files Cloudflare serves without the Worker', () => {
    const rules = file.split('\n').filter((line) => line.trim() && !line.startsWith('#'));

    expect(rules).toEqual(['/*', ...Object.entries(APP_HEADERS).map(([name, value]) => `  ${name}: ${value}`)]);
  });
});
