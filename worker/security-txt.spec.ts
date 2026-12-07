import { describe, expect, it } from 'vitest';
import worker from './index';
import { securityTxt } from './security-txt';

const env = {
  API: { fetch: async () => new Response('{}') },
  ASSETS: { fetch: async () => new Response('<html></html>') },
  SITE_URL: 'https://everise.dev',
  SEARCH_ENGINES: 'allow',
};

describe('security.txt', () => {
  it('says where to report a problem, without an email address', () => {
    const text = securityTxt('https://everise.dev', Date.UTC(2026, 11, 7, 15, 30));

    expect(text).toContain('Contact: https://github.com/denis-coccodi/everise-frontend/security/advisories/new');
    expect(text).toContain('Contact: https://github.com/denis-coccodi/everise-backend/security/advisories/new');
    expect(text).toContain('Canonical: https://everise.dev/.well-known/security.txt');
    expect(text).not.toContain('@');
  });

  it('expires less than a year ahead, on a whole day', () => {
    const text = securityTxt('https://everise.dev', Date.UTC(2026, 11, 7, 15, 30));

    expect(text).toContain('Expires: 2027-12-02T00:00:00Z');
  });

  it('is served as plain text at /.well-known/security.txt', async () => {
    const response = await worker.fetch(new Request('https://everise.dev/.well-known/security.txt'), env);

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('text/plain; charset=utf-8');
    expect(await response.text()).toMatch(/^Expires: \d{4}-\d\d-\d\dT00:00:00Z$/m);
  });
});
