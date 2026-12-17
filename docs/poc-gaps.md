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

Built: pasting a maker's page fetches it in the background, has Claude Haiku pull out specs and parts with the exact sentence for each, checks every sentence against the page, and shows what holds on Look up. Anything that can't be matched waits in `review_queue` and is never shown. Retailer links still only yield the product id. Details in [api/README.md](../api/README.md#research-paste-a-makers-page).

Still open here:

- An editor screen to confirm or reject `review_queue` items.
- Pages that need JavaScript to show their specs, and sites that turn away the reader, fail with a plain message. They need an editor, or a headless browser later.
- Built (roadmap step 2): a pasted product gets a look-alike search. Claude web search proposes maker pages, the same reader quote-checks each one, and code ranks products of the same kind by the specs and parts both pages state the same way. Look up lists them as "Looks alike, unverified" with both quotes for every match. Details in [api/README.md](../api/README.md#look-alikes-roadmap-step-2).
- Next (step 3): upgrade a look-alike to a verified twin from FCC filings, import records or factory catalogs, and the ~20-product accuracy check for kitchen tools.

## Not in this proof of concept

- Searching the web for a maker page from an Amazon link. The lookup reads only a maker URL the buyer pasted.
- Calling two products twins. Look-alikes are ranked from quoted specs only and stay unverified.
- Retailer APIs (Amazon Creators, Best Buy). A retailer link only yields the product id.
- A custom domain, sign-in, owner photos, the editor form, R2 snapshots, the nightly re-check, and moving `web/` from GitHub Pages to Cloudflare Pages.
