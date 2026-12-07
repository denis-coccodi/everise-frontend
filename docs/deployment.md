---
title: Deployment
nav_order: 7
---

# Deployment

## The Worker

The app runs on Cloudflare Workers. A small Worker script (`worker/index.ts`):

- forwards `/api/*` to the backend Worker of the same environment, over a service binding;
- answers every page of the app with `index.html` (deep links work): each one is listed in `assets.run_worker_first` in `wrangler.jsonc`, and `worker/app-routes.spec.ts` fails when a route of the app is missing there;
- serves files (scripts, pictures) as they are, and any other address with `404.html` and a 404 status (`not_found_handling: "404-page"`), so search engines don't take a mistyped address for a page. A page that's switched off by a feature flag (the planner in production) gets the same 404;
- gives the main pages their search-engine metadata (below).

```
Browser ──> prod / staging  ├─ static files (Angular build)
                             └─ /api/* ──service binding──> be-prod / be-staging backend
```

Because `/api` is same-origin, the session cookie and the live-updates WebSocket (`wss://<site>/api/live`) need no CORS.

### Security headers

Every page is sent with HTTPS-only (HSTS, a year), `nosniff`, no framing by other sites, a `strict-origin-when-cross-origin` referrer and a Content Security Policy, all written in `worker/security-headers.ts`. The Worker adds them to the pages it answers. `apps/everise/src/_headers` gives them to the files Cloudflare serves without the Worker, and a spec checks the two match.

The policy lets pages load scripts only from the site, Turnstile and Cloudflare Web Analytics, plus the build's one inline `onload` handler by its hash. Pictures may come from any HTTPS site, since posts link them from many. Frames may come only from Turnstile and YouTube. A new outside script, frame or fetch needs its address added there first, or the browser blocks it. The documentation's pages may run their own inline scripts.

`/.well-known/security.txt` (`worker/security-txt.ts`) tells security researchers where to report a problem: GitHub's private vulnerability reporting on either repository, so no email address is published. The Worker writes it on each request, with an `Expires` date 360 days ahead, so it never goes stale.

## Documentation

The Worker also serves the documentation at the site's own address (`worker/docs.ts`), from the GitHub Pages sites both repositories build from their `docs/` folders:

| Address           | Built from                      |
| ----------------- | ------------------------------- |
| `/guide/`         | this repository's `docs/_guide` |
| `/docs/frontend/` | this repository's `docs/`       |
| `/docs/backend/`  | the backend's `docs/`           |

Pages are cached for 5 minutes. A merge to `main` rebuilds them within a minute or two, in production and on staging alike: the docs aren't versioned with a deploy. The `docs-site` skill has the details.

## Environments

| Environment | URL                         | Environment file         | API                                      | Deployed by                              |
| ----------- | --------------------------- | ------------------------ | ---------------------------------------- | ---------------------------------------- |
| local       | http://localhost:4200       | `environment.ts`         | http://localhost:8080/api (direct, CORS) | `npm start`                              |
| staging     | https://staging.everise.dev | `environment.staging.ts` | `/api` → `be-staging`                    | every merge to `main`                    |
| production  | https://everise.dev         | `environment.prod.ts`    | `/api` → `be-prod`                       | by hand, for commits that passed staging |

- **Old addresses:** each Worker's custom domain is under `routes` in `wrangler.jsonc`. The old `workers.dev` addresses still work.
- **Staging access:** staging is behind Cloudflare Access, so only allowed people can open it. CI gets through with an Access service token (`CF_ACCESS_CLIENT_ID` / `CF_ACCESS_CLIENT_SECRET`).
- **Turnstile:** the bot check uses `turnstileSiteKey` from the environment file. Staging and production use the Everise widget's key; locally, Cloudflare's test key always passes.

## CI/CD

- **Test and deploy staging** (`.github/workflows/ci-cd.yaml`):
  - runs the `test` check on every pull request and push (see [Development](development.md#before-pushing));
  - runs the `api-types` check against the backend's committed `openapi.json`;
  - on `main`, deploys the `staging` Worker and runs `scripts/smoke.sh` against it.
- **Deploy production:** Actions → Deploy production → Run workflow, only for commits that passed staging. Each run tags the commit `prod-YYYY-MM-DD-HHMM`, so the latest `prod-*` tag is what production runs.
- **Dependabot:** opens PRs every Monday, one for Angular/Nx/NgRx minor and patch updates, one for every other minor and patch update, and one per other major. Angular, Nx and NgRx majors go through `npx nx migrate latest` instead.

## Releases

- **Trunk-based:** `main` must always be fine to deploy. Branches last a day or two, and there is no `develop` or release branch.
- **Feature flags:** a feature that takes several PRs merges switched off in production, behind its flag in `features`. To release it:
  1. set it to `true` in `environment.prod.ts`, and in the backend's production `FEATURES`;
  2. deploy the backend, then the frontend;
  3. remove the flag once it has settled.
- **Hotfixes:** a production fix is normally a `hotfix/` branch merged into `main`. Only if `main` holds something that can't ship yet does it start from the latest `prod-*` tag. See the `trunk-based` skill.

## Search engines

- **Metadata:** the Worker gives the pages people search for their own title, description, canonical address, link-preview card and schema.org data: home, About, the Party Finder and each data centre's page, the roulette, The Waking Sands, and posts.
- **About page words:** `/about`'s crawler text comes from the same file the app shows (`about-content.ts`), so search engines see what visitors see. The sitemap lists it.
- **Crawling:** `robots.txt` and `sitemap.xml` list what to crawl. The sitemap comes from the backend's `GET /api/sitemap`.
- **Excluded:** event pages are kept out of search engines; Partake is their home.
