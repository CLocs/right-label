// Confidence for the mockup, using the same levels as the API.
// A maker's page counts as high only when the exact sentence is saved with it. The mockup
// keeps links, not sentences, so a linked value here is medium at best.
// A value with no source is an editor estimate and stays low.

function host(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return ''
  }
}

function classify(url) {
  const name = host(url)
  if (name.endsWith('pamperedchef.com') || name.endsWith('bydash.com')) {
    return { type: 'manufacturer_spec', typeLabel: 'Manufacturer spec' }
  }
  return { type: 'cited_page', typeLabel: 'Cited page' }
}

export function claimFromLinks(links, estimateNote) {
  if (!links?.length) {
    return {
      level: 'low',
      isEstimate: true,
      sources: [],
      note: estimateNote ?? 'Sample data. No source is on file, so this is an editor estimate.',
    }
  }
  const sources = links.map(([label, url]) => ({ label, url, ...classify(url) }))
  return {
    level: 'medium',
    isEstimate: false,
    sources,
    note: 'The page is linked. The exact sentence was not saved with this mockup.',
  }
}

export function productSpecClaim(product) {
  if (!product.source) return claimFromLinks(null)
  return claimFromLinks([[product.brand, product.source]])
}

export function componentTextClaim(component) {
  return claimFromLinks(component.sources)
}

export function weightClaim() {
  return claimFromLinks(null, 'Share of the build is an editor estimate. A teardown has not cited it.')
}

export function isVerified(claim) {
  return !claim.isEstimate && claim.level !== 'low'
}

const TYPE_LABELS = {
  regulatory_filing: 'Regulatory filing',
  manufacturer_spec: 'Manufacturer spec',
  teardown_or_test: 'Teardown or test',
  owner_report_verified: 'Verified owner report',
  retailer_listing: 'Retailer listing',
  owner_report_unverified: 'Owner report, unverified',
  llm_inference: 'Model guess',
  editor_estimate: 'Editor estimate',
}

const RANK = { low: 0, medium: 1, high: 2 }

function retrieved(date) {
  const d = new Date(`${String(date).slice(0, 10)}T12:00:00Z`)
  return Number.isNaN(d.getTime()) ? null : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

// Turns claims from the API (each already scored by the Worker) into one claim for the UI.
// Several claims, such as one per product in a side-by-side note, count only as much as the weakest.
export function claimFromApi(...apiClaims) {
  const list = apiClaims.flat().filter(Boolean)
  if (list.length === 0) return claimFromLinks(null)
  const level = list.reduce((low, c) => (RANK[c.level] < RANK[low] ? c.level : low), 'high')
  const isEstimate = list.some((c) => c.isEstimate)
  const sources = list.flatMap((c) =>
    c.citations.map((cite) => ({
      label: cite.publisher || cite.title || cite.url,
      url: cite.url,
      type: cite.source_type,
      typeLabel: TYPE_LABELS[cite.source_type] ?? cite.source_type,
      quote: cite.quote,
    })),
  )
  const quoted = sources.length > 0 && sources.every((s) => s.quote)
  const date = retrieved(list[0].citations[0]?.retrieved_at)
  let note
  if (isEstimate) note = 'An editor estimate. No source on file backs this number yet.'
  else if (quoted) note = `Quoted from the source${date ? `, retrieved ${date}` : ''}.`
  else note = 'The page is linked. The exact sentence was not saved, so this is medium confidence at most.'
  return { level, isEstimate, sources, note }
}
