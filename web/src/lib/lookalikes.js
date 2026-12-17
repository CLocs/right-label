import { API } from './paste.js'

export async function getLookalikes(slug) {
  try {
    const res = await fetch(`${API}/api/products/${encodeURIComponent(slug)}/lookalikes`)
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

export async function getProduct(slug) {
  try {
    const res = await fetch(`${API}/api/products/${encodeURIComponent(slug)}`)
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

// Whether the search or the reading of its pages is still going, so the list may still grow.
export function stillLooking(body) {
  if (!body) return false
  const status = body.search?.status
  return status === 'queued' || status === 'searching' || (body.reading ?? 0) > 0
}

const POLL_MS = 20000
const POLL_TRIES = 45 // fifteen minutes: the search runs from a five-minute cron

// Polls a product's look-alikes while the search runs. Returns a stop function.
export function watchLookalikes(slug, onUpdate) {
  let stopped = false
  let tries = 0
  const tick = async () => {
    if (stopped) return
    tries += 1
    const body = await getLookalikes(slug)
    if (stopped) return
    if (body) onUpdate(body)
    if ((body && !stillLooking(body)) || tries >= POLL_TRIES) return
    setTimeout(tick, POLL_MS)
  }
  tick()
  return () => {
    stopped = true
  }
}

// What the buyer reads while there is nothing (or not everything) to show.
export function searchMessage(body) {
  if (!body) return null
  const { search, reading = 0, lookalikes = [] } = body
  if (!search) return lookalikes.length ? null : 'No search for look-alikes has run for this product yet.'
  if (search.status === 'queued') return 'Searching for products that look alike starts within five minutes.'
  if (search.status === 'searching') return 'Searching makers’ sites for products that look alike…'
  if (reading > 0) return `Reading ${reading} maker page${reading === 1 ? '' : 's'} the search found, and checking every quote…`
  if (search.status === 'failed') return search.last_error || 'The search for look-alikes did not work this time.'
  if (lookalikes.length === 0) {
    return search.found
      ? 'The search found pages, but none states enough of the same specs and parts to count as a look-alike.'
      : 'The search found no maker page close enough to compare.'
  }
  return null
}
