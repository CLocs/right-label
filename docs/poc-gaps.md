# Gaps to a paste-a-link proof of concept

Nick wants to paste a product link and see a comparison. Building that automatically for a link we have never seen means identifying the product, finding sources, extracting quoted specs, and matching a twin. That stays later. This list is the smaller proof of concept: a paste either opens a comparison we already trust or says the product is being researched.

The longer design is in [live-prototype-plan.md](live-prototype-plan.md). This file is only what is left before that proof of concept can be tried.

## Already in place

- The Worker parses a pasted URL (`POST /api/paste`) and either returns a known product or records a research request. Repeat pastes of the same link increase `paste_count`.
- D1 has the provenance tables, the remote database is migrated, and the mandoline pair is seeded.
- Compare can mark a value as high confidence or as an estimate, and can hide estimates. That UI still reads the hand-written mockup, not the API.
- The Worker is deployed at `https://right-label-api.dascolin.workers.dev`. The public mockup is at [clocs.github.io/right-label](https://clocs.github.io/right-label/). There is no custom domain yet, and that wait is deliberate.

## Build next, in order

### 1. Paste box on Look up

A box at the top of Look up sends the URL to `POST /api/paste`.

- A known product opens Compare for that pair. Today the only known pair is the Pampered Chef Rapid-Prep and the Dash Safe Slice, and they are stored under their maker-page URLs. Pasting either of those pages should open the mandoline comparison that is already on the page.
- Any other link, including an Amazon link to one of those mandolines, comes back as `queued`. The page says the product is being researched. The mockup does not invent a comparison.
- A second paste of the same unknown link stays on that message. The API already counts it.

The known products are not stored by Amazon ASIN, Best Buy SKU, or Walmart item id. Adding those identifiers is part of this step if Nick will paste retailer links rather than maker pages. Without them, every retailer paste is "being researched," which is still an honest result.

### 2. Look up a maker page we have never stored

This is the core gap. The paste box only reads the URL.

- Fetch that maker page and store a citation to it.
- Show the product name and the specs that are on the page. A value without a source is not shown.
- An Amazon, Best Buy, or Walmart link still only yields the product id. Do not scrape the listing.
- Do not invent a twin from one paste. A comparison waits until a second sourced product is the match.

A custom domain and a move off GitHub Pages stay behind this.

### 3. Draw that one comparison from the database

After the paste box works against the mockup, load the mandoline comparison from `GET /api/products/:slug` instead of `web/src/data/comparisons.js`. Claims already carry citations and a confidence level. The cars and air fryers stay on the mockup until they are seeded the same way.

The seeded mandoline record is thinner than the mockup: a few specs, two components, and no twin link between the two products. Filling that record out, including a `twin_links` row, is what makes the database comparison match the page Nick already sees.

## Not in this proof of concept

- Searching the web for a maker page from an Amazon link, then extracting specs with a model. The first lookup fetches a maker URL the buyer already pasted.
- Suggesting a twin from one product. A comparison waits for a second sourced product.
- Retailer APIs (Amazon Creators, Best Buy). A retailer link only yields the product id.
- A custom domain, sign-in, owner photos, the editor form, R2 snapshots, the nightly re-check, and moving `web/` from GitHub Pages to Cloudflare Pages.
