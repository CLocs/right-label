import { parseProductLink } from "./parseLink.js";
import { assessClaim, type SourceType } from "./provenance.js";
import { MAX_URL_LENGTH, pasteAllowed, readJsonCapped } from "./pasteGuard.js";

export interface Env {
  DB: D1Database;
  /** Comma-separated origins allowed to call the API from a browser. */
  ALLOWED_ORIGINS: string;
  /** Pastes per caller IP (wrangler.toml [[ratelimits]]). */
  PASTE_PER_IP?: RateLimit;
  /** Pastes from everyone together, a ceiling on database writes. */
  PASTE_ALL?: RateLimit;
}

function corsHeaders(req: Request, env: Env): Record<string, string> {
  const origin = req.headers.get("Origin") ?? "";
  const allowed = env.ALLOWED_ORIGINS.split(",").map((s) => s.trim());
  const ok = allowed.includes(origin) || /^https:\/\/[a-z0-9-]+\.right-label\.pages\.dev$/.test(origin);
  return ok
    ? { "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Methods": "GET,POST,OPTIONS", "Access-Control-Allow-Headers": "Content-Type", Vary: "Origin" }
    : {};
}

function json(body: unknown, status: number, cors: Record<string, string>): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...cors } });
}

interface ClaimRow {
  id: string;
  subject_kind: "product" | "component";
  subject_id: string;
  attribute: string;
  value: string;
  unit: string | null;
  status: string;
}

interface CitationRow {
  claim_id: string;
  quote: string | null;
  locator: string | null;
  extracted_by: string;
  confidence: number;
  url: string;
  source_type: SourceType;
  title: string | null;
  publisher: string | null;
  retrieved_at: string;
  archive_url: string | null;
}

/** Published claims with their citations and confidence. Claims without a citation are dropped. */
async function claimsFor(db: D1Database, productId: string, componentIds: string[]) {
  const ids = [productId, ...componentIds];
  const marks = ids.map(() => "?").join(",");
  const claims = (
    await db
      .prepare(`SELECT id, subject_kind, subject_id, attribute, value, unit, status FROM claims WHERE subject_id IN (${marks}) AND status IN ('published', 'disputed')`)
      .bind(...ids)
      .all<ClaimRow>()
  ).results;
  if (claims.length === 0) return [];

  const claimMarks = claims.map(() => "?").join(",");
  const claimIds = claims.map((c) => c.id);
  const [cites, disputes] = await Promise.all([
    db
      .prepare(
        `SELECT c.claim_id, c.quote, c.locator, c.extracted_by, c.confidence,
                s.url, s.source_type, s.title, s.publisher, s.retrieved_at, s.archive_url
           FROM citations c JOIN sources s ON s.id = c.source_id
          WHERE c.claim_id IN (${claimMarks})`,
      )
      .bind(...claimIds)
      .all<CitationRow>(),
    db
      .prepare(`SELECT DISTINCT claim_id FROM verifications WHERE verdict = 'disputed' AND claim_id IN (${claimMarks})`)
      .bind(...claimIds)
      .all<{ claim_id: string }>(),
  ]);
  const disputed = new Set(disputes.results.map((d) => d.claim_id));

  const out = [];
  for (const claim of claims) {
    const citations = cites.results.filter((c) => c.claim_id === claim.id);
    const assessment = assessClaim(
      citations.map((c) => ({ sourceType: c.source_type, publisher: c.publisher, url: c.url, quote: c.quote })),
      disputed.has(claim.id) || claim.status === "disputed",
    );
    if (!assessment) continue; // Nick's rule: no citation, not shown.
    out.push({
      ...claim,
      ...assessment,
      citations: citations.map(({ claim_id: _claimId, ...rest }) => rest),
    });
  }
  return out;
}

async function getProduct(db: D1Database, slug: string) {
  const product = await db.prepare(`SELECT * FROM products WHERE slug = ?`).bind(slug).first<{ id: string }>();
  if (!product) return null;
  const components = (await db.prepare(`SELECT * FROM components WHERE product_id = ? ORDER BY sort`).bind(product.id).all<{ id: string }>()).results;
  const claims = await claimsFor(db, product.id, components.map((c) => c.id));
  return { ...product, components, claims };
}

interface TwinLinkRow {
  id: string;
  subject_kind: "product" | "component";
  a_id: string;
  b_id: string;
  relation: "identical" | "tuned" | "unique" | "unverified";
  summary: string | null;
  same_note: string | null;
  different_note: string | null;
}

/**
 * Two products side by side, with the twin links between them and between their parts.
 * The notes on a link are editor summaries; the evidence is the cited claims on each product and part.
 */
async function getComparison(db: D1Database, slugA: string, slugB: string) {
  const [a, b] = await Promise.all([getProduct(db, slugA), getProduct(db, slugB)]);
  if (!a || !b) return null;
  const aIds = [a.id, ...a.components.map((c) => c.id)];
  const bIds = [b.id, ...b.components.map((c) => c.id)];
  const marksA = aIds.map(() => "?").join(",");
  const marksB = bIds.map(() => "?").join(",");
  const rows = (
    await db
      .prepare(
        `SELECT id, subject_kind, a_id, b_id, relation, summary, same_note, different_note FROM twin_links
          WHERE (a_id IN (${marksA}) AND b_id IN (${marksB})) OR (a_id IN (${marksB}) AND b_id IN (${marksA}))`,
      )
      .bind(...aIds, ...bIds, ...bIds, ...aIds)
      .all<TwinLinkRow>()
  ).results;
  // Report every link from A's side, so a_id is always a part of the first product.
  const aSet = new Set(aIds);
  const links = rows.map((r) => (aSet.has(r.a_id) ? r : { ...r, a_id: r.b_id, b_id: r.a_id }));
  return { products: [a, b], links };
}

async function handlePaste(db: D1Database, body: unknown) {
  const url = typeof body === "object" && body && "url" in body ? String((body as { url: unknown }).url) : "";
  if (url.length > MAX_URL_LENGTH) return { status: 400, body: { error: "That link is too long." } };
  const link = parseProductLink(url);
  if (!link) return { status: 400, body: { error: "That doesn't look like a product link." } };

  // Cache: a product we already know is returned at once.
  const hit = await db
    .prepare(`SELECT p.slug FROM product_identifiers i JOIN products p ON p.id = i.product_id WHERE i.kind = ? AND i.value = ?`)
    .bind(link.idKind, link.idValue)
    .first<{ slug: string }>();
  if (hit) return { status: 200, body: { status: "cached", link, product: await getProduct(db, hit.slug) } };

  // Otherwise record the paste; repeat pastes raise its place in the research queue.
  const request = await db
    .prepare(
      `INSERT INTO link_requests (id, url, retailer, id_kind, id_value) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (retailer, id_kind, id_value)
       DO UPDATE SET paste_count = paste_count + 1, last_pasted_at = datetime('now')
       RETURNING id, status, paste_count`,
    )
    .bind(crypto.randomUUID(), link.url, link.retailer, link.idKind, link.idValue)
    .first();
  return { status: 202, body: { status: "queued", link, request } };
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const cors = corsHeaders(req, env);
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });

    const { pathname, searchParams } = new URL(req.url);
    try {
      if (req.method === "GET" && pathname === "/api/health") {
        return json({ ok: true }, 200, cors);
      }
      if (req.method === "GET" && pathname === "/api/products") {
        const category = searchParams.get("category");
        const rows = category
          ? await env.DB.prepare(`SELECT slug, brand, model, name, category, platform FROM products WHERE category = ? ORDER BY brand, model`).bind(category).all()
          : await env.DB.prepare(`SELECT slug, brand, model, name, category, platform FROM products ORDER BY category, brand, model`).all();
        return json({ products: rows.results }, 200, cors);
      }
      const m = pathname.match(/^\/api\/products\/([a-z0-9-]+)$/);
      if (req.method === "GET" && m) {
        const product = await getProduct(env.DB, m[1]);
        return product ? json(product, 200, cors) : json({ error: "Not found" }, 404, cors);
      }
      const pair = pathname.match(/^\/api\/compare\/([a-z0-9-]+)\/([a-z0-9-]+)$/);
      if (req.method === "GET" && pair) {
        const comparison = await getComparison(env.DB, pair[1], pair[2]);
        return comparison ? json(comparison, 200, cors) : json({ error: "Not found" }, 404, cors);
      }
      if (req.method === "POST" && pathname === "/api/paste") {
        if (!(await pasteAllowed(req, env.PASTE_PER_IP, env.PASTE_ALL))) {
          return json({ error: "Too many links at once. Wait a minute and try again." }, 429, { ...cors, "Retry-After": "60" });
        }
        const read = await readJsonCapped(req);
        if (!read.ok) return json({ error: read.error }, read.status, cors);
        const res = await handlePaste(env.DB, read.body);
        return json(res.body, res.status, cors);
      }
      return json({ error: "Not found" }, 404, cors);
    } catch (err) {
      console.error(err);
      return json({ error: "Server error" }, 500, cors);
    }
  },
} satisfies ExportedHandler<Env>;
