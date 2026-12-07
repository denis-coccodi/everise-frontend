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
});
