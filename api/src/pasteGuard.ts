// Limits on POST /api/paste, the one route that writes. Anyone with the site's link can call it,
// so it caps how big a request can be and how often one caller (and everyone together) can paste.

/** A paste body is `{ "url": "..." }`; nothing legitimate comes near this. */
export const MAX_BODY_BYTES = 4096;
/** Longer than any real product link, tracking parameters included. */
export const MAX_URL_LENGTH = 2048;

export type BodyResult = { ok: true; body: unknown } | { ok: false; status: 400 | 413; error: string };

/**
 * Reads a JSON body, giving up once it passes `max` bytes, so an oversized or endless upload is
 * refused without being held in memory.
 */
export async function readJsonCapped(req: Request, max = MAX_BODY_BYTES): Promise<BodyResult> {
  const tooBig = { ok: false, status: 413, error: "That request is too large." } as const;
  const declared = Number(req.headers.get("Content-Length"));
  if (Number.isFinite(declared) && declared > max) return tooBig;
  if (!req.body) return { ok: false, status: 400, error: "That doesn't look like a product link." };

  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel().catch(() => {});
      return tooBig;
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) {
    bytes.set(c, at);
    at += c.byteLength;
  }
  try {
    return { ok: true, body: JSON.parse(new TextDecoder().decode(bytes)) };
  } catch {
    return { ok: false, status: 400, error: "That doesn't look like a product link." };
  }
}

/** The subset of Cloudflare's rate limit binding that the guard uses, so tests can fake it. */
export interface Limiter {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

/**
 * True when this paste may go ahead: under the per-caller limit and under the limit for everyone.
 * Without a caller address (local `wrangler dev`), only the shared limit applies.
 */
export async function pasteAllowed(req: Request, perCaller: Limiter | undefined, everyone: Limiter | undefined): Promise<boolean> {
  const ip = req.headers.get("CF-Connecting-IP");
  if (perCaller && ip && !(await perCaller.limit({ key: `paste:${ip}` })).success) return false;
  if (everyone && !(await everyone.limit({ key: "paste:all" })).success) return false;
  return true;
}
