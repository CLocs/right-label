# Right Label API

A Cloudflare Worker with a D1 database, set up like Textline Nextline's `api/`. It stores products as **claims** that each need a **citation** to a stored **source** (see [docs/live-prototype-plan.md](../docs/live-prototype-plan.md)).

## Routes

| Method | Path | What it does |
| --- | --- | --- |
| `GET` | `/api/health` | `{ ok: true }` |
| `GET` | `/api/products?category=` | Product list, optionally for one category (`kitchen-tools`) |
| `GET` | `/api/products/:slug` | Product, components and published claims. Each claim carries its citations and a confidence `level` (high, medium, low) and `isEstimate`. Claims without a citation are never returned. |
| `POST` | `/api/paste` | Body `{ url }`. Reads the retailer and product ID from the link (Amazon ASIN, Best Buy SKU, Walmart item ID, or the page URL). A known product comes back at once as `cached`; an unknown one is queued as a research request, and repeat pastes raise its `paste_count`. |

## One-time Cloudflare setup (Colin)

1. From `api/`: `npm install`, then `npx wrangler login` and `npx wrangler d1 create right-label`.
2. Paste the printed `database_id` into `wrangler.toml`.
3. `npm run db:migrate:remote`, then optionally `npm run db:seed:remote` for the mandoline pair.
4. In GitHub, Settings > Secrets and variables > Actions, add `CLOUDFLARE_API_TOKEN` (a token with Workers and D1 edit rights) and `CLOUDFLARE_ACCOUNT_ID`.

After that, every merge to `main` that touches `api/` runs the tests, applies migrations and deploys the Worker. Until the secrets exist the deploy job skips itself.

## Local development

```bash
cd api
npm install
npm run db:migrate:local
npm run db:seed:local
npm run dev          # http://localhost:8787
npm test             # link parser and confidence rules
npm run typecheck
```

## Not built yet

Auth (to reuse Textline's magic link and Google sign-in), the extraction pipeline (Queues + Claude), R2 snapshots, the nightly re-check cron, and moving `web/` from GitHub Pages to Cloudflare Pages.
