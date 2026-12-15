# Right Label live prototype plan

As of Dec 15, 2026. The editable copy is the [live prototype plan doc](https://claude.ai/artifact/DxZGkpCC4KPHECxhw1jJp1); this file is a snapshot for the repo.

## Summary

Keep the Vite + React front end and host everything on Cloudflare, copying the setup that already runs Textline Nextline: Pages for the site, a Worker API with a D1 database, and R2 for files. It costs $0 to start and $5 a month on Workers Paid once it needs queues or more headroom.

- **Hosting:** one Cloudflare account holds the site, API, database, file storage and scheduled jobs, deployed from GitHub Actions with wrangler. Textline Nextline's auth (magic link plus Google sign-in), migrations and deploy workflow can be reused. GitHub Pages can't run server code or keep secrets, so link lookup and LLM calls need to move.
- **Paste a link:** don't scrape Amazon. Its Conditions of Use bar robots and data extraction. Instead, read the product ID from the link, look it up through official APIs, then find the manufacturer page and regulatory filings by model number. Claude pulls specs out of those pages, with a quote for each one. Anything it can't resolve goes to a manual review queue.
- **Sources (Nick's point):** every spec becomes a *claim* that can't be published without at least one *citation*. Each citation records the source URL, source type, quote, retrieval date, confidence and who verified it. The UI shows a confidence dot on every value; clicking it opens the source.
- **Verified owners:** owners add claims backed by a photo of the model label or a receipt. Those count as one source type among several, never as the only proof of a spec.

## Infrastructure, build and deployment

The recommended setup is Cloudflare, the same stack Textline Nextline already runs on. Nothing in Right Label needs Vercel or Supabase specifically: the claims-and-citations model fits D1 (SQLite) fine, and Textline already solved auth, migrations and deploys there. GitHub Pages only serves static files, so it can't hold API keys, call Claude or fetch product pages on a user's behalf.

How Textline Nextline is set up today (from its `wrangler.toml`, `api/wrangler.toml`, `deploy.yml` and `docs/DEPLOY.md`):

- **Site:** Cloudflare Pages serves the Vite `dist/` build, with preview URLs on `*.textline-nextline.pages.dev` and a custom domain.
- **API:** a separate Worker (`api/`) with a D1 database, numbered SQL migrations, a daily cron trigger and secrets set with `wrangler secret put`.
- **Files:** an R2 bucket bound to the Pages site for private images.
- **Auth:** home-built sessions in D1, magic-link email through Resend, and optional Google sign-in.
- **Deploy:** one GitHub Actions job runs tests, builds, deploys the Worker and migrations first, then the Pages site.

The same pieces map onto Right Label: Pages for `web/`, a Worker API for products and claims, D1 for the provenance tables, R2 for source snapshots and owner photos, a cron to re-check sources, and Cloudflare Queues to run link extraction in the background.

| Option | Front end | Backend and data | Cost now | Cost with real users | Fit for a solo builder |
| --- | --- | --- | --- | --- | --- |
| **A. Cloudflare, Textline pattern (recommended)** | Pages, preview URL per branch | Worker + D1 + R2 + Queues + cron | $0 | $5/mo minimum, generous included usage | One account, proven by Textline; auth and deploy code to reuse |
| B. Vercel + Supabase | Vercel, preview link per PR | Supabase Postgres, auth, storage, Edge Functions | $0 | about $45/mo (Vercel Pro $20/seat + Supabase Pro $25) | Least code to write for auth; two vendors; Postgres if reporting gets heavy |
| C. GitHub Pages + Supabase | Stays on Pages | Supabase, called straight from the browser | $0 | $25/mo | Smallest change, but no previews and secrets live only in Supabase functions |
| D. Container host (Fly.io, Render) | Served by your own app | Your own server + managed Postgres | ~$5 to $20 | $20 to $50/mo | Most control, most upkeep; only if extraction needs a full headless browser |

Plan limits that matter:

- Cloudflare Workers Paid is $5/mo with 10M requests and 30M CPU-milliseconds; D1 includes 5 GB and 25 billion row reads a month ([Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/)). Time spent waiting on a fetch or the Claude API doesn't count as CPU time. If the Textline account is already on Workers Paid, Right Label adds no new fixed cost.
- Supabase Free gives a 500 MB database and 50,000 monthly users, but [pauses a project after a week of inactivity](https://supabase.com/pricing); Pro is $25/mo.
- Vercel Hobby is free with 1M function calls and 4 active CPU-hours a month; Pro is $20 per developer seat ([Vercel Hobby plan](https://vercel.com/docs/plans/hobby)). Hobby is meant for personal, non-commercial projects.

**Build and deploy flow:**

1. Keep `web/` as the Vite app. Add `api/` with the Worker, its `wrangler.toml` and numbered D1 migrations, as in Textline.
2. Every branch gets a Pages preview URL. A staging D1 database takes migrations before production.
3. Merging to `main` runs tests, deploys the Worker and its migrations first, then the Pages site. The existing branch rule (PR plus one approval) stays the gate.
4. Secrets (Claude API key, retailer API keys, `CLOUDFLARE_API_TOKEN`) live in Worker secrets and GitHub Actions secrets, never in the browser bundle.
5. Retire `pages.yml` once the Cloudflare site is live, or keep GitHub Pages as a public static demo of the mockup.

**LLM cost:** Claude Haiku 5.5 is $0.10 per million input tokens and $0.50 per million output ([Claude pricing](https://platform.claude.com/en/docs/about-claude/pricing)). Reading a 30,000-token product page and returning 2,000 tokens of specs costs about $0.004, so 1,000 pasted links is about $4.

## Paste a product link

A pasted link becomes a product record by finding the product's identity first and its specs second, from sources Right Label is allowed to use. The retailer listing identifies the product; manufacturer pages, regulatory filings and teardowns supply the components, which is where mechanical twins show up.

```mermaid
flowchart LR
  A["Paste a link<br/>Amazon, Best Buy, or a maker page"] --> B["Identify product<br/>Retailer API or VIN: brand, model, UPC"]
  B --> C["Gather sources<br/>Maker spec pages, FCC filings, teardowns"]
  C --> D["Extract specs<br/>Claude, with a quote for every value"]
  D -- quote found --> P["Published claims<br/>each with a citation"]
  D -- no quote or conflict --> Q["Editor review queue<br/>filled by hand, then approved"]
  B -- not found --> Q
  Q -- approved --> P
```

Anything the pipeline can't identify or back with a quote goes to a person, so nothing reaches the site without a source.

**Step 1, identify.** Parse the URL for a retailer and product ID (Amazon ASIN, Best Buy SKU, Walmart item ID), then look it up through that retailer's official API to get brand, model number, UPC/GTIN and title. Cars use a VIN or year/make/model through NHTSA's free vPIC decoder.

**Step 2, gather sources.** Search by model number for the manufacturer's spec page and manual, then regulatory records such as FCC ID filings for electronics, which name the actual grantee and include internal photos. Add teardowns and independent test reviews. Most manufacturer pages carry schema.org `Product` data that can be read without an LLM.

**Step 3, extract.** Claude Haiku 5.5 reads each fetched page and returns specs and components in a fixed JSON schema. Every value must include the exact sentence it came from, and a value without a matching quote is dropped. That quote becomes the citation in the provenance model below.

**Step 4, match.** Compare extracted components with products already in the database to suggest twins (same platform, same OEM part, same FCC grantee). Suggestions start as unverified and need a second source or an editor before they show as fact.

**Step 5, fallback.** When identity or sources come up short, the link becomes a request in a review queue. An editor fills it in by hand and the user sees "Being researched" instead of an error.

### Rules for each source

| Source | How to use it | Limits |
| --- | --- | --- |
| Amazon | Creators API only, for identity (title, brand, images, model) | [PA-API 5 is deprecated in favour of the Creators API](https://affiliate-program.amazon.com/creatorsapi/docs/en-us/paapiv5-deprecation); access needs an Associates account with recent qualifying sales. Amazon's [Conditions of Use](https://conductatlas.com/platform/amazon/amazon-conditions-of-use/provision/CA-P-018441/prohibition-on-data-mining-and-scraping-tools/) prohibit "data mining, robots, or similar data gathering and extraction tools", so no scraping. |
| Other retailers | Official affiliate or developer APIs where they exist | Check each API's display and caching terms before storing data |
| Manufacturer sites | Fetch and extract; honor robots.txt; store the URL, a snapshot hash and the retrieval date | The most trusted source for official specs |
| Regulatory filings (FCC, NHTSA, Energy Star) | Public records; fetch and extract | Strongest evidence for who really builds a part |
| Teardowns and test reviews | Link and quote briefly; don't republish the photos | Copyright applies; cite, don't copy |
| Paid data APIs (Keepa, Rainforest and similar) | Optional, for price history and listing data | Their terms vary and some resell scraped data; read terms before use |

Until Creators API access is in place, an Amazon link can still work: read the ASIN and product title from the link or from what the user pastes, ask the user to confirm the model number, and carry on from Step 2.

### Verified owners

Owners turn their experience into claims with proof attached, which makes them one more source type rather than reviews.

1. **Owner claim:** a signed-in user states a fact about their unit, such as "the motor is stamped Nidec" or "the battery is a 21700 cell".
2. **Proof:** a photo of the part or the model and serial label (strong), or an order receipt with personal details blurred (shows ownership only).
3. **Review:** an editor or two independent owners confirm it. Then the claim cites "owner report, verified" and its confidence rises.
4. **Privacy:** strip photo location data, auto-blur names and addresses on receipts, and keep receipts private to editors.

A marketplace-style "verified purchase" check isn't possible, because retailers don't share order data with third parties. Photo evidence of the part itself is more useful for Right Label anyway.

## Product data strategy

Build the catalog on demand, one pasted link at a time and one product category at a time, rather than crawling retailers in the background. Most of the millions of products for sale will never be compared, so indexing them up front is expensive and hard to keep accurate. Every paste adds one well-sourced product, and each new category goes live only once its breakdown template is proven.

### Paste a link is the front door

- **Each paste builds the catalog.** A pasted link creates a product record or reuses one, then runs the pipeline above. If the product is unknown and can't be resolved automatically, the paste becomes a research request.
- **Cache so repeat pastes are instant.** Look up products by retailer ID (ASIN, SKU), GTIN/UPC and normalized brand + model. A second paste of the same product, from any retailer, returns the stored record and its citations straight away.
- **Demand sets the order.** Pastes that can't be resolved yet are counted, so the review queue starts with the products people actually ask about.

### One category at a time

Start with **kitchen tools**, since the Rapid-Prep and Dash mandolines are already in the mockup as a sourced but unverified pair. Each category gets a playbook before the next one starts:

1. **Part taxonomy:** a fixed list of components and their share of the build. For a mandoline: blade, frame or body, thickness adjuster, hand guard, julienne and cutting inserts, feet and storage.
2. **Sameness test:** what counts as identical, tuned or unique for that category, such as matching dimensions, tooling and mold marks, part numbers or the same factory.
3. **Source playbook:** where the evidence lives, best first. For kitchen tools: maker pages and manuals, US import records (bills of lading name the shipping factory; services such as ImportYeti search them), OEM and factory catalogs selling the same tooling, design patents, and teardown photos. Electronics add FCC ID filings; cars add platform documents and NHTSA records.
4. **Extraction prompt and schema:** the Claude prompt and JSON schema tuned to that taxonomy.
5. **Accuracy check:** break down about 20 products by hand, run the pipeline on the same ones, and compare. The category opens to everyone once the pipeline matches the hand breakdowns closely enough to trust.

A likely order after kitchen tools is small kitchen appliances, then consumer electronics (where FCC filings make twins easy to prove), then cars.

### Light background enrichment

Background jobs only touch products people have already pasted. A nightly cron re-checks their sources for changes and broken links, fills missing fields from new sources, and looks for twins among products in the same category. There is no general crawler.

## Provenance and citations

Every spec on the site is a claim, and a claim can't be published without at least one citation to a stored source. This puts Nick's rule into the database: the product page can only show values that point back to evidence.

### Data model

| Table | What a row is | Key fields |
| --- | --- | --- |
| `products` | One product as sold | brand, model, GTIN/UPC, retailer IDs (ASIN, SKU), platform |
| `components` | One part inside a product | product\_id, name, OEM part number, share of build (weight) |
| `claims` | One fact about a product or component | subject (product or component), attribute, value, unit, status (draft, published, disputed, retracted) |
| `sources` | One document or record | URL, source\_type, publisher, retrieved\_at, content hash, archived snapshot URL |
| `citations` | Links a claim to a source | claim\_id, source\_id, quote or page/timestamp locator, extracted\_by (person or model + version), confidence |
| `verifications` | One check of a claim | claim\_id, verifier (editor, owner, automated cross-check), method, verdict, note, checked\_at |
| `twin_links` | Two products or parts judged the same | the two ids, relation (identical, tuned, unique), backed by claims |

The current mockup's `status`, `weight`, `same` and `different` fields in `comparisons.js` map onto `twin_links`, `components.weight` and claims. Today's sample values would import as claims cited to "editor estimate" until real sources replace them.

### Source types and starting confidence

| Source type | Example | Starting confidence |
| --- | --- | --- |
| Regulatory filing | FCC ID grant, NHTSA record, Energy Star listing | High |
| Manufacturer spec | Spec sheet, owner's manual, press kit | High |
| Independent teardown or lab test | Teardown article, test lab report | High |
| Owner report, verified | Photo of the part or label, confirmed by an editor | Medium |
| Retailer listing | Amazon or Best Buy product page | Medium for identity, low for specs |
| Owner report, unverified | Claim with no proof yet | Low |
| LLM inference | A model's guess with no supporting quote | Low; never published alone |
| Editor estimate | A curator's judgment, such as a component's share of build | Low, labeled as an estimate |

A claim's shown confidence is the best citation's level, raised one step when two independent sources agree, and capped at Low while any verification says "disputed". Store the numbers too (0 to 1) so the rule can be tuned later.

**Link rot:** save a snapshot (Wayback Machine link, or a copy in storage) and a content hash when a source is fetched. Re-check sources on a schedule and flag claims whose source changed.

### How the UI shows it

- **On every value:** a small dot after each spec and component row, filled for high, half for medium, hollow for low. The "Same" and "Different" text in Step 2 gets the same marker.
- **Click or hover:** a source panel opens with the quote, the source name and type, a link, the retrieval date, and who verified it and how.
- **Several sources:** the panel lists them all, and shows conflicting values side by side instead of hiding one.
- **Estimates:** values cited only to an editor estimate or an LLM show in italics with "Estimate" so they never pass as fact.
- **Filter:** a "Verified specs only" switch on the compare and recommend steps hides low-confidence values and reruns the scoring without them.
- **Per product:** a footer listing every source used, which doubles as the bibliography Nick asked for.
- **Report a problem:** a link on each value that opens a dispute, which becomes a verification row.

## Phases and open questions

Build provenance before paste-a-link, so the first extracted spec already lands with a citation.

1. **Backend and provenance (about 2 weeks):** set up Pages, a Worker and D1 from the Textline pattern, write the schema above, import the two sample comparisons as claims cited to "editor estimate", and add the confidence dot and source panel. Done when every value on the site opens a source panel.
2. **Real sources for the samples (about 1 week):** replace estimates for the RAV4/NX pair and the second sample with manufacturer and regulatory citations, entered by hand through a small editor form. This tests the model before any automation.
3. **Paste a link, manual first (about 2 weeks):** add the paste box to Step 1. Parse the link, create a request, and run Claude extraction on manufacturer pages found by model number. Results go to the review queue, not straight to the site.
4. **Retailer APIs and twin suggestions (about 2 weeks):** apply for Amazon Creators API and Best Buy API access, add the FCC ID lookup, and suggest twins from shared OEM parts.
5. **Verified owners (about 2 weeks):** sign-in, owner claims with photo proof, the editor review screen, and disputes.

The estimates assume part-time solo work and will move.

**Open questions**

- [ ] Which product category comes first after cars? Electronics get the most from FCC filings.
- [ ] Does Right Label plan to earn affiliate revenue? The Amazon Creators API requires an Associates account, and affiliate links bring disclosure rules.
- [ ] Who are the editors at the start, just Colin and Nick, or invited experts?
- [ ] What is the bar for "verified": one high-confidence source, or two independent ones?
- [ ] Should the public GitHub Pages mockup stay up as a demo after the live site launches?

## Sources

- Textline Nextline repo: `wrangler.toml`, `api/wrangler.toml`, `.github/workflows/deploy.yml`, `docs/DEPLOY.md`
- [Supabase pricing](https://supabase.com/pricing)
- [Vercel Hobby plan](https://vercel.com/docs/plans/hobby)
- [Vercel fair use guidelines](https://vercel.com/docs/limits/fair-use-guidelines)
- [Cloudflare Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/)
- [Claude API pricing](https://platform.claude.com/en/docs/about-claude/pricing)
- [Amazon PA-API 5 deprecation notice](https://affiliate-program.amazon.com/creatorsapi/docs/en-us/paapiv5-deprecation)
- [Creators API migration notes (Keywordrush)](https://www.keywordrush.com/blog/?p=245)
- [Amazon Conditions of Use, data extraction clause (Conduct Atlas)](https://conductatlas.com/platform/amazon/amazon-conditions-of-use/provision/CA-P-018441/prohibition-on-data-mining-and-scraping-tools/)
