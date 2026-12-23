# Right Label roadmap

**See what's shared. Pay for what's different.**

Right Label shows how much two products really have in common under the badge, and what the price gap actually buys. This file collects where the project is headed. The detailed infrastructure and data plan is in [docs/live-prototype-plan.md](docs/live-prototype-plan.md) (editable copy: [live prototype plan](https://claude.ai/artifact/DxZGkpCC4KPHECxhw1jJp1)).

## Done

- **Clickable mockup** (`web/`): React + Tailwind, deployed to GitHub Pages from `main`.
- **User story flow:** 1 Look up → 2 Compare → 3 Simplify → 4 Recommend. Buyers can reorder, switch off and re-sort the metrics.
- **Exploded view:** an isometric parts diagram on Look up and Compare, with shared parts in green, tuned parts in amber and unique parts in blue.
- **Kitchen Tools example:** the Pampered Chef Rapid-Prep Mandoline next to the Dash Safe Slice Mandoline. Every part links to the makers' pages. No source we found shows a shared OEM yet, so each part is marked "Looks alike, unverified": it's a lead to research, not a verdict.
- **Logo and tagline:** one stacked bar like the DNA Match chart: a big green segment (shared), a smaller amber one (tuned) and a small blue one (unique), standing for "mostly the same, a little different". Nico drew the current version, with wider gaps and a bolder wordmark. It's used in the header and favicon.
- **API on Cloudflare:** a Worker with a D1 database of products, claims and citations, live at `right-label-api.dascolin.workers.dev` and deployed on every merge to `main`.
- **Sources in the UI:** a confidence dot on every spec and part opens its source, and the exact sentence when one is saved. A "Verified specs only" switch hides estimates.
- **Paste a link:** a known maker page opens its comparison. Any other link is saved for research.
- **Mandoline pair from the database:** specs, parts and twin notes load from the API, each quoted from the maker's page.
- **Look-alikes (step 2):** a pasted product gets a background search for close matches. Claude's web search proposes maker pages, each is read and quote-checked like a paste, and products of the same kind are ranked by how many specs and parts both pages state the same way. They show on Look up as "Looks alike, unverified", with both quotes for every match.
- **Pull request check:** `ci.yml` builds and tests `web/` and `api/` on every pull request.

## Next: live prototype

The mockup's data is hand-written placeholder data. The live prototype needs a real backend, real sources, and a way to add products.

Looking a product up is the core of that prototype. A custom domain, and moving the site from GitHub Pages to Cloudflare Pages, wait until lookup is useful. They would not make a pasted link return a product. The public mockup is already at [clocs.github.io/right-label](https://clocs.github.io/right-label/), and the API is already at `right-label-api.dascolin.workers.dev`. A name such as `rightlabel.com` is for later, when there is something to hand to someone.

**Right now**

1. Paste box on Look up. A maker page we already stored (the Pampered Chef or Dash mandoline) opens that comparison. Any other link is saved and the page says it is being researched. Nothing is fetched yet.
2. Look up a maker page we have never stored. The Worker fetches that page, keeps the citation, and shows the product name and the specs that are actually on the page. An Amazon, Best Buy, or Walmart link still only yields the product id. We do not scrape the listing.
3. A comparison appears when a second sourced product is the match. The first paste does not invent a twin.

### 1. Hosting, build and deploy

GitHub Pages only serves static files. It can't keep API keys, call Claude or look up product links, so the live site needs a backend.

- **Recommended: Cloudflare, the same setup as Textline Nextline.** Pages serves `web/`, a Worker API in `api/` uses a D1 database with numbered migrations, R2 holds source snapshots and owner photos, a cron re-checks sources, and Queues run link extraction in the background. This costs $0 to start and $5/month on Workers Paid.
- Reuse Textline's auth (magic link through Resend plus Google sign-in) and its deploy workflow: one GitHub Actions job runs tests, deploys the Worker and migrations, then Pages.
- Every branch gets a Pages preview URL, and a staging D1 database takes migrations before production.
- Merging to `main` deploys production. The branch rule (every change goes through a PR that Colin merges) stays the gate.
- **Required build check, same as Textline Nextline.** A workflow like Textline's `ci.yml` runs on every pull request: install, test, and build `web/`, and typecheck and test `api/`. That check is required in the branch rules, so a pull request cannot merge while the build is failing. Deploy stays a separate job that runs only after the merge to `main`, like Textline's `deploy.yml`. This is now `.github/workflows/ci.yml`. Colin marks its `build` check as required in the `main` branch rule.
- Secrets (the Claude API key, retailer API keys, the Cloudflare API token) live in Worker secrets and GitHub Actions secrets, never in the browser bundle.
- Retire `pages.yml` once the Cloudflare site is live, or keep GitHub Pages as a public demo of the mockup.
- Alternatives that were considered: Vercel + Supabase (least auth code, about $45/month, two vendors), GitHub Pages + Supabase (smallest change, but no previews), and a container host such as Fly or Render (most control, most upkeep).

### 2. Sources for every spec (Nick's rule)

Every value on the site traces back to a source.

- Every spec is a **claim**, and a claim can't be published without at least one **citation**. A citation records the URL, source type, quote, retrieval date, confidence and who verified it.
- Tables: `products`, `components`, `claims`, `sources`, `citations`, `verifications`, `twin_links`.
- Starting confidence by source type: regulatory filings, manufacturer specs and independent teardowns start high. Verified owner reports and retailer listings start medium. Unverified owner reports, LLM guesses and editor estimates start low and are labeled as such.
- UI: a confidence dot on every value. Clicking it opens the quote and source, and a "Verified specs only" switch reruns the scoring without low-confidence values.
- Save a snapshot and a content hash of each source, and re-check sources on a schedule to catch link rot.
- Today's sample data imports as claims cited to "editor estimate" until real sources replace it.

### 3. Paste a product link

Add a box at the top of Look up (or any step) where a buyer pastes a link, for example from Amazon, and Right Label builds the product record.

1. **Identify:** read the retailer and product ID from the URL (Amazon ASIN, Best Buy SKU, Walmart item ID), then look it up through official APIs to get the brand, model number and UPC. For cars, decode the VIN or year/make/model with NHTSA vPIC.
2. **Gather sources:** search by model number for the manufacturer's spec page and manual, regulatory records (FCC ID filings name the real manufacturer and include internal photos), and teardowns.
3. **Extract:** Claude (Haiku) reads each page and returns specs and components as JSON. Every value comes with the exact sentence it was taken from, and any value without a quote is dropped. This costs about $0.004 per page.
4. **Match:** suggest mechanical twins from shared platforms, OEM parts or FCC grantees. Suggestions start unverified.
5. **Fallback:** anything that can't be identified or sourced goes to a review queue, and the buyer sees "Being researched".

Don't scrape Amazon: its Conditions of Use prohibit robots and data extraction. Use the Amazon Creators API (which replaces PA-API 5 and needs an Associates account) for identity only.

### 3a. Product data strategy

Build the catalog on demand, one pasted link at a time and one product category at a time, rather than crawling retailers in the background. Most of the millions of products for sale will never be compared, so indexing them up front is expensive and hard to keep accurate. Every paste adds one well-sourced product, and each new category goes live only once its breakdown template is proven.

#### Paste a link is the front door

- **Each paste builds the catalog.** A pasted link creates a product record or reuses one, then runs the paste-a-link pipeline. If the product is unknown and can't be resolved automatically, the paste becomes a research request.
- **Cache so repeat pastes are instant.** Look up products by retailer ID (ASIN, SKU), GTIN/UPC and normalized brand + model. A second paste of the same product, from any retailer, returns the stored record and its citations straight away.
- **Demand sets the order.** Pastes that can't be resolved yet are counted, so the review queue starts with the products people actually ask about.

#### One category at a time

Start with **kitchen tools**, since the Rapid-Prep and Dash mandolines are already in the mockup as a sourced but unverified pair. Each category gets a playbook before the next one starts:

1. **Part taxonomy:** a fixed list of components and their share of the build. For a mandoline: blade, frame or body, thickness adjuster, hand guard, julienne and cutting inserts, feet and storage.
2. **Sameness test:** what counts as identical, tuned or unique for that category, such as matching dimensions, tooling and mold marks, part numbers or the same factory.
3. **Source playbook:** where the evidence lives, best first. For kitchen tools: maker pages and manuals, US import records (bills of lading name the shipping factory; services such as ImportYeti search them), OEM and factory catalogs selling the same tooling, design patents, and teardown photos. Electronics add FCC ID filings; cars add platform documents and NHTSA records.
4. **Extraction prompt and schema:** the Claude prompt and JSON schema tuned to that taxonomy.
5. **Accuracy check:** break down about 20 products by hand, run the pipeline on the same ones, and compare. The category opens to everyone once the pipeline matches the hand breakdowns closely enough to trust.

A likely order after kitchen tools is small kitchen appliances, then consumer electronics (where FCC filings make twins easy to prove), then cars.

#### Light background enrichment

Background jobs only touch products people have already pasted. A nightly cron re-checks their sources for changes and broken links, fills missing fields from new sources, and looks for twins among products in the same category. There is no general crawler.

### 4. Verified owners

People who bought a product can add facts about it, with proof.

- An owner claim might be "the motor is stamped Nidec", backed by a photo of the part or the model/serial label (strong proof) or a blurred receipt (proves ownership only).
- An editor, or two independent owners, confirm the claim before it counts as "owner report, verified".
- Owner reports are one source type among several, never the only proof of a spec.
- Privacy: strip photo location data, auto-blur names and addresses on receipts, and keep receipts visible to editors only.

## Phases

| Phase | What | Rough size |
|---|---|---|
| 1 | Cloudflare Pages + Worker + D1 (Textline pattern), claims and citations schema, confidence dots and source panel | ~2 weeks |
| 2 | Real sources for the sample products, entered through a small editor form | ~1 week |
| 3 | Paste a link (manual review first, Claude extraction from manufacturer pages) | ~2 weeks |
| 4 | Retailer APIs (Amazon Creators, Best Buy), FCC ID lookup, twin suggestions | ~2 weeks |
| 5 | Verified owners: sign-in, photo proof, editor review, disputes | ~2 weeks |

These estimates assume part-time solo work. Build the source tracking before paste-a-link, so the first extracted spec already lands with a citation.

## Ideas backlog

- An exploded view built from real component data, with each part's citation one click away.
- A browser extension that flags mechanical twins while you shop (from the original README, Phase 3).
- Community-submitted teardowns.
- Find a real source for the mandoline's maker (a teardown, a customs/import record, or the factory's catalog) before calling it a twin.
- More categories after cars and air fryers. Electronics get the most out of FCC filings.
- Tagline options:
  - "See what's shared. Pay for what's different." (current)
  - "Same inside. Know the difference."
  - "Mostly the same. Precisely different."
  - "What's shared, what's not, and what it costs."

## Open questions

- [ ] Which category comes after cars and air fryers?
- [ ] Will Right Label earn affiliate revenue? The Amazon Creators API needs an Associates account, and affiliate links come with disclosure rules.
- [ ] Who are the first editors: just Colin and Nick, or invited experts?
- [ ] What counts as "verified": one high-confidence source, or two independent ones?
- [ ] Should the GitHub Pages mockup stay up as a demo after the live site launches?
