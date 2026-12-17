# Right Label API

A Cloudflare Worker with a D1 database, set up like Textline Nextline's `api/`. It stores products as **claims** that each need a **citation** to a stored **source** (see [docs/live-prototype-plan.md](../docs/live-prototype-plan.md)).

## Routes

| Method | Path | What it does |
| --- | --- | --- |
| `GET` | `/api/health` | `{ ok: true }` |
| `GET` | `/api/products?category=` | Product list, optionally for one category (`kitchen-tools`) |
| `GET` | `/api/products/:slug` | Product, components and published claims. Each claim carries its citations and a confidence `level` (high, medium, low) and `isEstimate`. Claims without a citation are never returned. |
| `GET` | `/api/compare/:a/:b` | Two products by slug, plus the `twin_links` between them and between their parts (`relation`, a one-line `summary`, and the editor's `same_note` and `different_note`). Links are always reported from `a`'s side. The notes summarise; the evidence is the cited claims on each product and part. |
| `POST` | `/api/paste` | Body `{ url }`. Reads the retailer and product ID from the link (Amazon ASIN, Best Buy SKU, Walmart item ID, or the page URL). A known product comes back at once as `cached`. An unknown maker page is queued and read in the background (see Research below); a retailer listing is recorded as `unsupported` and never fetched. Repeat pastes raise `paste_count`, and re-queue a failed lookup. `research` in the answer says whether the reader is switched on. Limited to 10 pastes a minute per caller IP and 120 a minute overall (429 with `Retry-After`), a 4 KB body (413) and a 2,048-character link (400); see `src/pasteGuard.ts` and `[[ratelimits]]` in `wrangler.toml`. |
| `GET` | `/api/requests/:id` | A pasted link's progress: `request.status` is `queued`, `extracting`, `resolved`, `failed` (with a plain-language `last_error`) or `unsupported`. Once resolved, `product` is the same shape as `/api/products/:slug`. The site polls this every 3 seconds. |

| `GET` | `/api/products/:slug/lookalikes` | Up to 10 products whose maker pages state the same specs and parts, best first, all labelled `Looks alike, unverified`. Each has a `score` (0 to 1), and `shared` and `different` items with both pages' quotes and URLs. `search` is the look-alike search's state (`queued`, `searching`, `done`, `failed`) and `reading` counts pages it found that are still being read. See Look-alikes below. |

`/api/products/:slug` also returns `pending_review`: how many values the reader proposed that could not be matched to the page.

## Research (paste a maker's page)

`src/research.ts`, run with `ctx.waitUntil` right after a paste, so the answer is instant and the site polls `/api/requests/:id`:

1. Fetch the page (10 s timeout, 2 MB cap, HTML only). Retailers (Amazon, Best Buy, Walmart, Target, eBay and others in `canFetch`) are never fetched.
2. Turn it into visible text (`src/pageText.ts`).
3. Ask Claude (`EXTRACT_MODEL`, Claude Haiku 5.5) for the product's specs and parts, each with the exact words from the page, as structured JSON (`src/extract.ts`).
4. Check every quote against the page text, and every number in a value against its quote. A value that passes is saved as a published claim with its quote on the citation. A value that fails is saved as a draft with no quote on the citation, plus a row in `review_queue` saying why (`no_quote`, `quote_not_on_page`, `value_not_in_quote`). Drafts are never returned and can never be high confidence.
5. The page is a `manufacturer_spec` source when the brand is in the hostname and the model doesn't call it a review or blog (makers that sell on their own site count). Otherwise it is a `retailer_listing` (medium at most).

A cron every 5 minutes (`[triggers]` in `wrangler.toml`) retries lookups that failed for a passing reason or never finished, up to 3 tries each. It is the start of a background worker: later it can re-check stored pages or look for comparison products from the same queue. `EXTRACT_DAILY_LIMIT` (200) caps lookups started per UTC day.

Without the `ANTHROPIC_API_KEY` secret, pastes are only recorded, as before.

## Look-alikes (roadmap step 2)

Once a buyer's paste is read, the product gets a look-alike search (`src/match.ts`). Pasting a product we already have queues one too, once.

1. **Search.** The cron runs one waiting search per run. Claude (`MATCH_MODEL`, Claude Haiku 5.5) gets the product's quoted specs and parts and the web search tool (at most 5 searches, retailer sites blocked), and reports up to 5 maker pages for close matches of the same kind. A URL is kept only if it appeared in the search results (not typed from memory), is a site `canFetch` allows, and is not the product's own page. The model's reason is stored in `match_candidates` for editors and never shown as a fact. `MATCH_DAILY_LIMIT` (30) caps searches per UTC day, about $0.05 each in search fees plus tokens.
2. **Read.** Each kept page becomes a `link_request` with `origin = 'search'`, so the step 1 reader fetches it and checks every quote, under the same daily cap. Buyer pastes are read first. A page a search found never starts a search of its own.
3. **Rank.** Whenever a product is saved, `rankProduct` compares it with every product of the same kind (`product_type`, such as "mandoline slicer") in its category, in code (`src/lookalike.ts`). Only published claims with a saved quote from a non-estimate source count. A spec is shared when both pages state it and the values agree (numbers within 5% after unit conversion, words by overlap); a part is shared when both pages name it. Price and color are ignored. A shared part counts half as much as a shared spec. Score = shared / everything both pages let us compare, and a pair needs 3 shared items to be stored in `lookalikes`.

"Looks alike" is a lead, not proof of a shared factory. Verified twins (FCC filings, import records, factory catalogs) are the next step.

The search uses the existing `ANTHROPIC_API_KEY`; no new secret. Web search must be allowed for the Claude Console organization that owns the key.

## Confidence

A claim's level comes from its best citation's source type (see `src/provenance.ts`). A citation counts as **high** only when it saves the exact supporting sentence in `quote`. Without a quote, even a maker's own page is **medium** at most. Two independent publishers raise a claim one step, and a disputed or estimate-only claim is **low**.

## Seed data

`seed/mandolines.sql` is the Pampered Chef Rapid-Prep and Dash Safe Slice pair, with a quote from each maker's page for every spec and part. It clears that pair before inserting it, so it is safe to run again after an edit: `npm run db:seed:remote`. The deploy job applies migrations but does not seed.

## One-time Cloudflare setup (Colin)

1. From `api/`: `npm install`, then `npx wrangler login` and `npx wrangler d1 create right-label`.
2. Paste the printed `database_id` into `wrangler.toml`.
3. `npm run db:migrate:remote`, then optionally `npm run db:seed:remote` for the mandoline pair.
4. For the page reader: `npx wrangler secret put ANTHROPIC_API_KEY` and paste a key from the Claude Console (or add it in the Cloudflare dashboard under the Worker's Settings > Variables and Secrets, type Secret).
5. In GitHub, Settings > Secrets and variables > Actions, add `CLOUDFLARE_API_TOKEN` (a token with Workers Scripts, D1 and Cloudflare Pages edit rights) and `CLOUDFLARE_ACCOUNT_ID`.

After that, every merge to `main` that touches `api/` runs the tests, applies migrations and deploys the Worker, and every merge that touches `web/` publishes the site to Cloudflare Pages at `https://right-label.pages.dev` (`.github/workflows/deploy-web.yml`, which creates the Pages project on its first run). Until the secrets exist the deploy jobs skip themselves.

## Local development

```bash
cd api
npm install
npm run db:migrate:local
npm run db:seed:local
npm run dev          # http://localhost:8787 (put ANTHROPIC_API_KEY in .dev.vars to try the page reader)
npm test             # link parser, confidence rules, quote checks and look-alike ranking
npm run typecheck
```

## Not built yet

Auth (to reuse Textline's magic link and Google sign-in), an editor screen for `review_queue` and `match_candidates`, verified twins from FCC filings or import records, R2 snapshots, the nightly re-check cron, and a custom domain.
