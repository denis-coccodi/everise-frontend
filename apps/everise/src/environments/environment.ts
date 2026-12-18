// Local development (`npm start`, `nx serve`, `npm run start-worker`).
// Builds replace this file: `--configuration=staging` with environment.staging.ts,
// `--configuration=production` with environment.prod.ts (see apps/everise/project.json).

export const environment = {
  production: false,
  // Local backend: `npx wrangler dev --port 8080` in ../typescript-cloudflare-backend.
  api_url: 'http://localhost:8080/api',
  // Staging backend: it is behind Cloudflare Access, so first open
  // https://staging.apis.everise.dev/api/tags in this browser and
  // log in; its CORS allows http://localhost:4200.
  // api_url: 'https://staging.apis.everise.dev/api',
  // The production backend only accepts the production site, not localhost.
  // Deployed builds use the relative '/api' (environment.staging.ts, environment.prod.ts).
  // Cloudflare Turnstile's test key, which always passes (a local backend
  // has no Turnstile secret and checks nothing). '' turns the check off.
  turnstileSiteKey: '1x00000000000000000000AA',
  // Cloudflare Web Analytics' site token; only production counts visits.
  webAnalyticsToken: '',
  // Features still being built, switched on where they may be seen (the
  // trunk-based skill): here and on staging, in production once released.
  features: { 'market-alerts': true },
};
