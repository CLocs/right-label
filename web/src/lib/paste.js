// The live Worker. Override with VITE_API_URL for a local `wrangler dev`.
export const API = import.meta.env.VITE_API_URL || 'https://right-label-api.dascolin.workers.dev'

export async function pasteLink(raw) {
  const url = /^https?:\/\//i.test(raw) ? raw.trim() : `https://${raw.trim()}`
  let res
  try {
    res = await fetch(`${API}/api/paste`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    })
  } catch {
    return { ok: false, error: 'The lookup service did not answer. Try again in a moment.' }
  }
  const body = await res.json().catch(() => null)
  if (!res.ok) return { ok: false, error: body?.error || 'That link could not be looked up.' }
  return { ok: true, body }
}

export function researchMessage(pasteCount) {
  const n = Number(pasteCount) || 1
  if (n > 1) return `Being researched. This link has been pasted ${n} times.`
  return 'Being researched. We saved this link and have not compared it yet.'
}

export async function getRequest(id) {
  try {
    const res = await fetch(`${API}/api/requests/${encodeURIComponent(id)}`)
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

const POLL_MS = 3000
const POLL_TRIES = 40 // two minutes

// Polls a research request until it settles. Calls onUpdate with each answer; returns a stop function.
export function watchRequest(id, onUpdate) {
  let stopped = false
  let tries = 0
  const tick = async () => {
    if (stopped) return
    tries += 1
    const body = await getRequest(id)
    if (stopped) return
    if (body) onUpdate(body)
    const settled = body && ['resolved', 'failed', 'unsupported'].includes(body.request.status)
    if (settled) return
    if (tries >= POLL_TRIES) {
      onUpdate({ ...(body ?? {}), timedOut: true })
      return
    }
    setTimeout(tick, POLL_MS)
  }
  setTimeout(tick, 1500)
  return () => {
    stopped = true
  }
}

// What to tell the buyer about a request that has no product yet.
export function requestMessage(request, { research = true, timedOut = false } = {}) {
  if (!request) return researchMessage(1)
  if (request.status === 'unsupported') {
    return "We don't read store listings like this one. Paste the maker's own product page and we'll read that instead."
  }
  if (request.status === 'failed') return request.last_error || 'We could not read that page.'
  if (timedOut) return 'Still reading that page. Check back in a few minutes; it stays in the queue.'
  if (!research) return researchMessage(request.paste_count)
  if (request.status === 'extracting') return "Reading the maker's page and checking every quote against it…"
  if (request.last_error) return `${request.last_error} We'll try again in a few minutes.`
  return "Reading the maker's page and checking every quote against it…"
}
