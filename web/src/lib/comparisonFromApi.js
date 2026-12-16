import { useEffect, useState } from 'react'
import { API } from './paste.js'
import { claimFromApi } from './confidence.js'

// Comparisons that are stored in the database, by mockup category.
// The rest of the categories stay on the hand-written mockup until they are seeded the same way.
export const STORED = {
  kitchenTools: ['pampered-chef-rapid-prep-mandoline', 'dash-safe-slice-mandoline'],
}

const SPECS = [
  ['thickness_range', 'Thickness'],
  ['size', 'Size'],
  ['warranty', 'Warranty'],
  ['made_in', 'Made in'],
]

const find = (claims, attribute) => claims.find((c) => c.attribute === attribute)

function toProduct(api, mock) {
  const price = find(api.claims, 'price')
  const specs = SPECS.flatMap(([attribute, label]) => {
    const claim = find(api.claims, attribute)
    // A spec the maker's page doesn't state is left out rather than guessed.
    return claim ? [[label, claim.value, claimFromApi(claim)]] : []
  })
  return {
    ...mock,
    brand: api.brand,
    name: api.name,
    price: price ? Number(price.value) : mock.price,
    source: price?.citations[0]?.url ?? mock.source,
    specs,
  }
}

/**
 * Builds the shape Compare already draws from a /api/compare answer.
 * Specs, parts, shares of the build and the twin notes come from the database, each with its
 * citations. Page copy that is not a claim (labels, the drawing, the buying advice) stays on the mockup.
 */
export function toCompareData(api, mock) {
  const [a, b] = api.products
  const claimsFor = (product, componentId) => product.claims.filter((c) => c.subject_id === componentId)
  const productLink = api.links.find((l) => l.subject_kind === 'product')

  const components = api.links
    .filter((l) => l.subject_kind === 'component')
    .map((link) => {
      const partA = a.components.find((c) => c.id === link.a_id)
      const partB = b.components.find((c) => c.id === link.b_id)
      const descA = find(claimsFor(a, partA.id), 'description')
      const descB = find(claimsFor(b, partB.id), 'description')
      const weight = find(claimsFor(a, partA.id), 'weight')
      return {
        name: partA.name,
        status: link.relation,
        weight: Number(weight?.value ?? partA.weight ?? 0),
        sort: partA.sort,
        part: link.summary ?? `${descA?.value ?? '?'} vs ${descB?.value ?? '?'}`,
        same: link.same_note ?? '',
        different: link.different_note ?? '',
        sameClaim: claimFromApi(descA, descB),
        differentClaim: claimFromApi(descA, descB),
        weightClaim: claimFromApi(weight),
      }
    })
    .sort((x, y) => x.sort - y.sort)

  return {
    ...mock,
    platform: productLink?.summary ?? mock.platform,
    takeaway: productLink?.same_note ?? mock.takeaway,
    products: [toProduct(a, mock.products[0]), toProduct(b, mock.products[1])],
    components,
    fromDatabase: true,
  }
}

/** The comparison for a category: from the database when it is stored there, else the mockup. */
export function useComparison(cat, mock) {
  const slugs = STORED[cat]
  const [state, setState] = useState({ cat: null, data: null, failed: false })

  useEffect(() => {
    if (!slugs) return
    let live = true
    fetch(`${API}/api/compare/${slugs[0]}/${slugs[1]}`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(`HTTP ${res.status}`))))
      .then((api) => {
        // A pair stored without its part links (an older seed) can't draw a breakdown yet.
        const data = toCompareData(api, mock)
        if (data.components.length === 0) throw new Error('No part links stored for this pair')
        if (live) setState({ cat, data, failed: false })
      })
      .catch(() => live && setState({ cat, data: null, failed: true }))
    return () => {
      live = false
    }
  }, [cat, slugs, mock])

  if (!slugs) return { data: mock, source: 'mockup' }
  if (state.cat !== cat) return { data: null, source: 'loading' }
  if (state.failed) return { data: mock, source: 'fallback' }
  return { data: state.data, source: 'database' }
}
