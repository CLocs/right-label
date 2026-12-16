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
