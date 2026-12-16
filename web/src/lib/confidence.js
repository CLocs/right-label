// Confidence for the mockup, using the same levels as the API.
// A manufacturer page starts high. A cited page that is not the maker starts medium.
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
  const high = sources.some((source) => source.type === 'manufacturer_spec')
  return {
    level: high ? 'high' : 'medium',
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
