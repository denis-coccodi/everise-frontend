import { describe, expect, it } from 'vitest';
import worker from './index';

const env = {
  API: { fetch: async () => new Response('{}') },
  ASSETS: { fetch: async () => new Response('<html></html>') },
  SITE_URL: 'https://everise.dev',
  SEARCH_ENGINES: 'allow',
};

describe('the Worker', () => {
  it("moves the home page's old address, /home, to / for good", async () => {
    const response = await worker.fetch(new Request('https://everise.dev/home?tag=roulette'), env);

    expect(response.status).toBe(301);
    expect(response.headers.get('location')).toBe('https://everise.dev/?tag=roulette');
  });

  it("moves a data centre's old address to its ?dc= page for good, keeping the query", async () => {
    const response = await worker.fetch(new Request('https://everise.dev/party-finder/Aether/?world=siren'), env);

    expect(response.status).toBe(301);
    expect(response.headers.get('location')).toBe('https://everise.dev/party-finder?dc=aether&world=siren');
  });

  it("leaves a listing's page and /party-finder/listings alone", async () => {
    for (const path of ['/party-finder/listings/123', '/party-finder/listings']) {
      const response = await worker.fetch(new Request(`https://everise.dev${path}`), env);

      expect(response.status).not.toBe(301);
    }
  });

  it('keeps venue and event pages out of search results even when the backend is slow', async () => {
    const down = { ...env, API: { fetch: async () => new Response('', { status: 503 }) } };
    for (const path of ['/venues/03SsBX8Q1dkl', '/events/56133']) {
      const response = await worker.fetch(new Request(`https://everise.dev${path}`), down);

      expect(response.headers.get('X-Robots-Tag')).toBe('noindex');
    }
    const list = await worker.fetch(new Request('https://everise.dev/settings'), env);
    expect(list.headers.get('X-Robots-Tag')).toBeNull();
  });

  // As Cloudflare's assets answer with not_found_handling "404-page": the
  // app at /, 404.html for any path that isn't a file.
  const assets = {
    fetch: async (request: Request) =>
      new URL(request.url).pathname === '/'
        ? new Response('<html>app</html>')
        : new Response('<h1>Page not found</h1>', { status: 404 }),
  };

  it("answers the app's pages with the app, a deep link too", async () => {
    for (const path of ['/settings', '/profile/avar/favorites', '/reset-password?token=t']) {
      const response = await worker.fetch(new Request(`https://everise.dev${path}`), { ...env, ASSETS: assets });

      expect(response.status).toBe(200);
      expect(await response.text()).toBe('<html>app</html>');
    }
  });

  it('answers market alerts with the 404 page where they are switched off, with the app where on', async () => {
    const answering = (status: number) => ({
      ...env,
      ASSETS: assets,
      API: { fetch: async () => new Response('', { status }) },
    });

    const off = await worker.fetch(new Request('https://everise.dev/market-alerts'), answering(404));
    expect(off.status).toBe(404);
    expect(await off.text()).toContain('Page not found');

    // On, the backend asks a visitor without a session to sign in.
    const on = await worker.fetch(new Request('https://everise.dev/market-alerts'), answering(401));
    expect(on.status).toBe(200);
    expect(await on.text()).toBe('<html>app</html>');
  });

  it('answers a post, venue or event the backend says is gone with the 404 page', async () => {
    const gone = { ...env, ASSETS: assets, API: { fetch: async () => new Response('', { status: 404 }) } };
    for (const path of ['/article/old-post', '/venues/03SsBX8Q1dkl', '/events/56133']) {
      const response = await worker.fetch(new Request(`https://everise.dev${path}`), gone);

      expect(response.status, path).toBe(404);
    }
  });

  it('answers them with the app when the backend is only slow or down', async () => {
    const down = { ...env, ASSETS: assets, API: { fetch: async () => new Response('', { status: 503 }) } };
    for (const path of ['/article/a-post', '/venues/03SsBX8Q1dkl', '/events/56133']) {
      const response = await worker.fetch(new Request(`https://everise.dev${path}`), down);

      expect(response.status, path).toBe(200);
      expect(await response.text()).toBe('<html>app</html>');
    }
  });

  it("moves a page's address with a slash at the end to the one without, keeping the query", async () => {
    const response = await worker.fetch(new Request('https://everise.dev/about/?ref=x'), env);

    expect(response.status).toBe(301);
    expect(response.headers.get('Location')).toBe('https://everise.dev/about?ref=x');
  });

  it('takes off every slash at the end at once', async () => {
    const response = await worker.fetch(new Request('https://everise.dev/about///'), env);

    expect(response.headers.get('Location')).toBe('https://everise.dev/about');
  });
});
