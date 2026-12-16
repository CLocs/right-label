# Right Label API

A Cloudflare Worker with a D1 database, set up like Textline Nextline's `api/`. It stores products as **claims** that each need a **citation** to a stored **source** (see [docs/live-prototype-plan.md](../docs/live-prototype-plan.md)).

## Routes

| Method | Path | What it does |
| --- | --- | --- |
| `GET` | `/api/health` | `{ ok: true }` |
| `GET` | `/api/products?category=` | Product list, optionally for one category (`kitchen-tools`) |
| `GET` | `/api/products/:slug` | Product, components and published claims. Each claim carries its citations and a confidence `level` (high, medium, low) and `isEstimate`. Claims without a citation are never returned. |
| `GET` | `/api/compare/:a/:b` | Two products by slug, plus the `twin_links` between them and between their parts (`relation`, a one-line `summary`, and the editor's `same_note` and `different_note`). Links are always reported from `a`'s side. The notes summarise; the evidence is the cited claims on each product and part. |
| `POST` | `/api/paste` | Body `{ url }`. Reads the retailer and product ID from the link (Amazon ASIN, Best Buy SKU, Walmart item ID, or the page URL). A known product comes back at once as `cached`; an unknown one is queued as a research request, and repeat pastes raise its `paste_count`. Limited to 10 pastes a minute per caller IP and 120 a minute overall (429 with `Retry-After`), a 4 KB body (413) and a 2,048-character link (400); see `src/pasteGuard.ts` and `[[ratelimits]]` in `wrangler.toml`. |

## Confidence

A claim's level comes from its best citation's source type (see `src/provenance.ts`). A citation counts as **high** only when it saves the exact supporting sentence in `quote`. Without a quote, even a maker's own page is **medium** at most. Two independent publishers raise a claim one step, and a disputed or estimate-only claim is **low**.

## Seed data

`seed/mandolines.sql` is the Pampered Chef Rapid-Prep and Dash Safe Slice pair, with a quote from each maker's page for every spec and part. It clears that pair before inserting it, so it is safe to run again after an edit: `npm run db:seed:remote`. The deploy job applies migrations but does not seed.

## One-time Cloudflare setup (Colin)

1. From `api/`: `npm install`, then `npx wrangler login` and `npx wrangler d1 create right-label`.
2. Paste the printed `database_id` into `wrangler.toml`.
3. `npm run db:migrate:remote`, then optionally `npm run db:seed:remote` for the mandoline pair.
4. In GitHub, Settings > Secrets and variables > Actions, add `CLOUDFLARE_API_TOKEN` (a token with Workers Scripts, D1 and Cloudflare Pages edit rights) and `CLOUDFLARE_ACCOUNT_ID`.

After that, every merge to `main` that touches `api/` runs the tests, applies migrations and deploys the Worker, and every merge that touches `web/` publishes the site to Cloudflare Pages at `https://right-label.pages.dev` (`.github/workflows/deploy-web.yml`, which creates the Pages project on its first run). Until the secrets exist the deploy jobs skip themselves.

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

Auth (to reuse Textline's magic link and Google sign-in), the extraction pipeline (Queues + Claude), R2 snapshots, the nightly re-check cron, and a custom domain.
