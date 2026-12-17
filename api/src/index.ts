import { parseProductLink } from "./parseLink.js";
import { assessClaim, type SourceType } from "./provenance.js";
import { MAX_URL_LENGTH, pasteAllowed, readJsonCapped } from "./pasteGuard.js";
import { processMatchQueue, queueSearch, type MatchEnv } from "./match.js";
import { MAX_ATTEMPTS, processQueue, runResearch, type ResearchEnv } from "./research.js";

export interface Env extends ResearchEnv, MatchEnv {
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
  const ids = [product.id, ...components.map((c) => c.id)];
  const [claims, review] = await Promise.all([
    claimsFor(db, product.id, components.map((c) => c.id)),
    db
      .prepare(
        `SELECT COUNT(*) AS n FROM review_queue r JOIN claims c ON c.id = r.claim_id
          WHERE r.status = 'open' AND c.subject_id IN (${ids.map(() => "?").join(",")})`,
      )
      .bind(...ids)
      .first<{ n: number }>(),
  ]);
  // Values the reader proposed that could not be matched to the page; they are not shown.
  return { ...product, components, claims, pending_review: review?.n ?? 0 };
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
  if (hit) {
    const product = await getProduct(db, hit.slug);
    // A product pasted before step 2 existed gets its look-alike search now (once; the cron runs it).
    if (product) await queueSearch(db, product.id);
    return { status: 200, body: { status: "cached", link, product } };
  }

  // Otherwise record the paste. A maker's page (any non-retailer URL) is queued for research;
  // a retailer listing keeps only its product ID, because we don't scrape retailers.
  // Repeat pastes raise its place in the queue, and give a failed lookup another try.
  const request = await db
    .prepare(
      `INSERT INTO link_requests (id, url, retailer, id_kind, id_value, status) VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT (retailer, id_kind, id_value)
       DO UPDATE SET paste_count = paste_count + 1, last_pasted_at = datetime('now'),
         status = CASE WHEN status = 'failed' AND attempts < ${MAX_ATTEMPTS} THEN 'queued' ELSE status END
       RETURNING id, status, paste_count, last_error`,
    )
    .bind(crypto.randomUUID(), link.url, link.retailer, link.idKind, link.idValue, link.idKind === "url" ? "queued" : "unsupported")
    .first<{ id: string; status: string; paste_count: number; last_error: string | null }>();
  return { status: 202, body: { status: "queued", link, request } };
}

const LOOKALIKE_LABEL = "Looks alike, unverified";

/**
 * Products that state the same specs and parts as this one, best first, with both quotes for every
 * shared item. Ranked in code from quoted claims only (src/lookalike.ts). "Unverified" until a
 * source such as an FCC filing or an import record shows a shared maker.
 */
async function getLookalikes(db: D1Database, slug: string) {
  const product = await db.prepare(`SELECT id FROM products WHERE slug = ?`).bind(slug).first<{ id: string }>();
  if (!product) return null;
  const [rows, search, pending] = await Promise.all([
    db
      .prepare(
        `SELECT p.slug, p.brand, p.name, p.model, p.product_type, l.score, l.shared, l.compared, l.detail, l.computed_at
           FROM lookalikes l JOIN products p ON p.id = l.b_id
          WHERE l.a_id = ? ORDER BY l.score DESC, l.shared DESC LIMIT 10`,
      )
      .bind(product.id)
      .all<{ slug: string; brand: string; name: string; model: string; product_type: string | null; score: number; shared: number; compared: number; detail: string; computed_at: string }>(),
    db.prepare(`SELECT status, found, last_error, finished_at FROM match_searches WHERE product_id = ?`).bind(product.id).first(),
    db
      .prepare(
        `SELECT COUNT(*) AS n FROM match_candidates c JOIN match_searches m ON m.id = c.search_id
           JOIN link_requests r ON r.id = c.link_request_id
          WHERE m.product_id = ? AND r.status IN ('queued', 'extracting')`,
      )
      .bind(product.id)
      .first<{ n: number }>(),
  ]);
  return {
    label: LOOKALIKE_LABEL,
    search,
    reading: pending?.n ?? 0,
    lookalikes: rows.results.map(({ detail, ...r }) => ({ ...r, ...(JSON.parse(detail) as object) })),
  };
}

/** A research request's progress, and its product once it is resolved. */
async function getRequest(db: D1Database, id: string) {
  const row = await db
    .prepare(`SELECT r.id, r.url, r.retailer, r.status, r.paste_count, r.last_error, p.slug FROM link_requests r LEFT JOIN products p ON p.id = r.product_id WHERE r.id = ?`)
    .bind(id)
    .first<{ id: string; url: string; retailer: string; status: string; paste_count: number; last_error: string | null; slug: string | null }>();
  if (!row) return null;
  const { slug, ...request } = row;
  return { request, product: row.status === "resolved" && slug ? await getProduct(db, slug) : null };
}

export default {
  async fetch(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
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
      const alike = pathname.match(/^\/api\/products\/([a-z0-9-]+)\/lookalikes$/);
      if (req.method === "GET" && alike) {
        const found = await getLookalikes(env.DB, alike[1]);
        return found ? json(found, 200, cors) : json({ error: "Not found" }, 404, cors);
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
        // Research runs after the answer is sent; the site polls GET /api/requests/:id.
        const queued = "request" in res.body ? res.body.request : null;
        if (queued?.status === "queued" && env.ANTHROPIC_API_KEY) ctx.waitUntil(runResearch(env, queued.id));
        return json({ ...res.body, research: Boolean(env.ANTHROPIC_API_KEY) }, res.status, cors);
      }
      const reqMatch = pathname.match(/^\/api\/requests\/([0-9a-f-]{36})$/);
      if (req.method === "GET" && reqMatch) {
        const found = await getRequest(env.DB, reqMatch[1]);
        return found ? json(found, 200, cors) : json({ error: "Not found" }, 404, cors);
      }
      return json({ error: "Not found" }, 404, cors);
    } catch (err) {
      console.error(err);
      return json({ error: "Server error" }, 500, cors);
    }
  },

  /**
   * Cron (wrangler.toml [triggers]): runs a waiting look-alike search, then reads waiting pages
   * (pastes first, then pages a search found), retrying any that failed for a passing reason.
   */
  async scheduled(_event: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(processMatchQueue(env).then(() => processQueue(env)));
  },
} satisfies ExportedHandler<Env>;
