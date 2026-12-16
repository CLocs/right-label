# Gaps to a paste-a-link proof of concept

Nick wants to paste a product link and see a comparison. Building that automatically for a link we have never seen means identifying the product, finding sources, extracting quoted specs, and matching a twin. That stays later. This list is the smaller proof of concept: a paste either opens a comparison we already trust or says the product is being researched.

The longer design is in [live-prototype-plan.md](live-prototype-plan.md). This file is only what is left before that proof of concept can be tried.

## Already in place

- The Worker parses a pasted URL (`POST /api/paste`) and either returns a known product or records a research request. Repeat pastes of the same link increase `paste_count`.
- D1 has the provenance tables, and the remote database is migrated.
- **Paste box on Look up.** Pasting the Pampered Chef or Dash maker page opens the mandoline comparison. Any other link, including an Amazon link to one of those mandolines, says it is being researched. Known products are stored by maker-page URL only, not by Amazon ASIN, Best Buy SKU or Walmart item id.
- **The mandoline comparison is drawn from the database** (`GET /api/compare/:a/:b`). Every spec and part cites the maker's page with the exact sentence, and the source panel shows that sentence. Prices have no saved quote, so they show as medium. Shares of the build are editor estimates. Cars and air fryers stay on the mockup until they are seeded the same way.
- A maker page without a saved quote is capped at medium confidence, in the API and in the mockup.
- Every pull request runs `.github/workflows/ci.yml` (web lint and build, API typecheck and tests). Colin marks its `build` check as required in the branch rule.
- The Worker is deployed at `https://right-label-api.dascolin.workers.dev`. The site deploys to Cloudflare Pages at [right-label.pages.dev](https://right-label.pages.dev/) on each merge to main, and the older GitHub Pages copy at [clocs.github.io/right-label](https://clocs.github.io/right-label/) still updates too. There is no custom domain yet, and that wait is deliberate.

## Build next

### Look up a maker page we have never stored

This is the core gap. The paste box only reads the URL.

- Fetch that maker page and store a citation to it.
- Show the product name and the specs that are on the page, each with the sentence it came from. A value without a quote is not shown.
- An Amazon, Best Buy, or Walmart link still only yields the product id. Do not scrape the listing.
- Do not invent a twin from one paste. A comparison waits until a second sourced product is the match.

A custom domain and a move off GitHub Pages stay behind this.

### Before sharing the link widely

`POST /api/paste` writes to the database with no rate limit or size cap. Add a Cloudflare rate-limiting rule and a URL length cap first.

## Not in this proof of concept

- Searching the web for a maker page from an Amazon link, then extracting specs with a model. The first lookup fetches a maker URL the buyer already pasted.
- Suggesting a twin from one product. A comparison waits for a second sourced product.
- Retailer APIs (Amazon Creators, Best Buy). A retailer link only yields the product id.
- A custom domain, sign-in, owner photos, the editor form, R2 snapshots, the nightly re-check, and moving `web/` from GitHub Pages to Cloudflare Pages.
