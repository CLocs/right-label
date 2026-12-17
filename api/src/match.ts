// Roadmap step 2: find products that look alike.
//
// 1. Search. For a product a buyer pasted, Claude (with web search) proposes up to five maker pages
//    for close matches of the same kind. A proposed URL is kept only if it showed up in the search
//    results, is a site we read, and is not a retailer listing. The model's reasons are kept for
//    editors but are never shown as facts.
// 2. Read. Each page is queued as a link_request (origin 'search'), so the step 1 reader fetches it,
//    extracts specs with quotes and checks every quote against the page. Same rules, same daily cap.
// 3. Rank. Whenever a product is saved, rankProduct compares it with every product of the same kind
//    in its category, using quoted, published facts only (src/lookalike.ts), and stores the pairs.
//
// Searches run from the cron (processMatchQueue), one or two per run, so a burst of pastes can't
// run up the search bill. This is the background worker that later re-checks and indexes.

import Anthropic from "@anthropic-ai/sdk";
import { canFetch } from "./extract.ts";
import { compareProducts, isLookalike, sameKind, type ProductFacts, type QuotedFact } from "./lookalike.ts";
import { parseProductLink } from "./parseLink.ts";

export interface MatchEnv {
  DB: D1Database;
  ANTHROPIC_API_KEY?: string;
  ANTHROPIC_BASE_URL?: string;
  /** Model that runs the search. Defaults to Claude Haiku 5.5. */
  MATCH_MODEL?: string;
  /** Most searches started in one UTC day. Each costs up to MAX_SEARCHES web searches. */
  MATCH_DAILY_LIMIT?: string;
}

export const DEFAULT_MATCH_MODEL = "claude-haiku-5-5";
export const MAX_MATCH_ATTEMPTS = 3;
export const MAX_CANDIDATES = 5;
/** Web searches per product: about $0.01 each, so at most $0.05 per product plus tokens. */
const MAX_SEARCHES = 5;
/** Products compared per ranking pass. Categories are small while the catalog is built by paste. */
const RANK_LIMIT = 300;

/** Sites a search must not return: retailer listings, whose terms bar scraping (see canFetch). */
const BLOCKED_DOMAINS = [
  "amazon.com", "bestbuy.com", "walmart.com", "target.com", "ebay.com", "costco.com",
  "homedepot.com", "lowes.com", "wayfair.com", "aliexpress.com", "temu.com",
];

// ---------------------------------------------------------------------------------------------
// Facts and ranking

interface FactRow {
  subject_kind: "product" | "component";
  attribute: string;
  value: string;
  unit: string | null;
  quote: string;
  url: string;
  part_name: string | null;
}

/** Claims that only say a part exists, or describe it in prose: they name the part, not a spec. */
const PART_NAMING = new Set(["named_on_page", "description"]);

/** A product's published facts that carry a quote checked against the page. Nothing else counts. */
export async function loadFacts(db: D1Database, productId: string): Promise<ProductFacts | null> {
  const product = await db.prepare(`SELECT id, name, product_type FROM products WHERE id = ?`).bind(productId).first<{ id: string; name: string; product_type: string | null }>();
  if (!product) return null;
  const rows = (
    await db
      .prepare(
        `SELECT cl.subject_kind, cl.attribute, cl.value, cl.unit, ci.quote, s.url, co.name AS part_name
           FROM claims cl
           JOIN citations ci ON ci.claim_id = cl.id
           JOIN sources s ON s.id = ci.source_id
           LEFT JOIN components co ON cl.subject_kind = 'component' AND co.id = cl.subject_id
          WHERE cl.status = 'published' AND ci.quote IS NOT NULL AND ci.quote <> ''
            AND s.source_type NOT IN ('llm_inference', 'editor_estimate')
            AND (cl.subject_id = ? OR co.product_id = ?)`,
      )
      .bind(productId, productId)
      .all<FactRow>()
  ).results;
  const specs: QuotedFact[] = [];
  const parts: QuotedFact[] = [];
  const seenParts = new Set<string>();
  for (const r of rows) {
    const fact = { value: r.value, unit: r.unit, quote: r.quote, url: r.url };
    if (r.subject_kind === "product") specs.push({ key: r.attribute, ...fact });
    else if (r.part_name) {
      // A part counts as named when any quoted claim is about it; its own specs compare as specs.
      if (!seenParts.has(r.part_name)) parts.push({ key: r.part_name, ...fact, value: r.part_name });
      seenParts.add(r.part_name);
      if (!PART_NAMING.has(r.attribute)) specs.push({ key: `${r.part_name} ${r.attribute}`, ...fact });
    }
  }
  return { id: product.id, name: product.name, productType: product.product_type, specs, parts };
}

/**
 * Compares one product with every product of the same kind in its category and stores the pairs
 * that share enough (both directions). Pairs that no longer qualify are removed. Returns how many
 * look-alikes the product has.
 */
export async function rankProduct(db: D1Database, productId: string): Promise<number> {
  const me = await db.prepare(`SELECT category FROM products WHERE id = ?`).bind(productId).first<{ category: string }>();
  if (!me) return 0;
  const a = await loadFacts(db, productId);
  if (!a) return 0;
  const others = (
    await db
      .prepare(`SELECT id, name, product_type FROM products WHERE category = ? AND id <> ? ORDER BY updated_at DESC LIMIT ?`)
      .bind(me.category, productId, RANK_LIMIT)
      .all<{ id: string; name: string; product_type: string | null }>()
  ).results.filter((o) => sameKind(a, { name: o.name, productType: o.product_type }));

  const stmts: D1PreparedStatement[] = [db.prepare(`DELETE FROM lookalikes WHERE a_id = ? OR b_id = ?`).bind(productId, productId)];
  let count = 0;
  for (const o of others) {
    const b = await loadFacts(db, o.id);
    if (!b) continue;
    const ab = compareProducts(a, b);
    if (!isLookalike(ab)) continue;
    const ba = compareProducts(b, a);
    count += 1;
    const put = (x: string, y: string, c: typeof ab) =>
      db
        .prepare(`INSERT INTO lookalikes (a_id, b_id, score, shared, compared, detail) VALUES (?, ?, ?, ?, ?, ?)`)
        .bind(x, y, c.score, c.shared.length, c.compared, JSON.stringify({ shared: c.shared, different: c.different }));
    stmts.push(put(a.id, b.id, ab), put(b.id, a.id, ba));
  }
  await db.batch(stmts);
  return count;
}

/** Queues a look-alike search for a product, once. */
export async function queueSearch(db: D1Database, productId: string): Promise<void> {
  await db.prepare(`INSERT OR IGNORE INTO match_searches (id, product_id) VALUES (?, ?)`).bind(crypto.randomUUID(), productId).run();
}

// ---------------------------------------------------------------------------------------------
// Search

export const PROPOSE_TOOL = {
  name: "propose_pages",
  description: "Report the maker product pages you found for close matches. Call it once, at the end.",
  strict: true,
  input_schema: {
    type: "object",
    properties: {
      pages: {
        type: "array",
        description: `At most ${MAX_CANDIDATES} pages, closest match first`,
        items: {
          type: "object",
          properties: {
            url: { type: "string", description: "The product page URL exactly as it appeared in a search result" },
            brand: { type: "string" },
            name: { type: "string" },
            reason: { type: "string", description: "One short sentence: which stated specs or parts look the same" },
          },
          required: ["url", "brand", "name", "reason"],
          additionalProperties: false,
        },
      },
    },
    required: ["pages"],
    additionalProperties: false,
  },
} as const;

export const MATCH_SYSTEM = `You look for products that may be built alike: the same kind of product, from a different brand or line, with closely matching specs and parts.
Rules:
- Use web search. Report only pages that appeared in your search results; never write a URL from memory.
- Report the maker's own product page for each match (the brand's website), not a store listing, review, forum or video.
- Prefer matches whose pages state the same materials, dimensions, settings and parts as the product described. Look-alike designs sold under other brand names are the most useful.
- Same kind of product only: a mandoline for a mandoline, an air fryer for an air fryer.
- Leave out the product itself. Report fewer pages rather than weak matches; an empty list is fine.
- When you are done, call propose_pages once.`;

export interface Proposal {
  url: string;
  brand: string;
  name: string;
  reason: string;
}

/**
 * Keeps the proposals we may read: URLs seen in the search results, on sites we fetch, not the
 * product's own page, one per URL. `seen` is everything the search returned, as text.
 */
export function acceptProposals(proposals: Proposal[], seen: string, ownUrls: string[]): { url: string; reason: string }[] {
  const own = new Set(ownUrls);
  const out: { url: string; reason: string }[] = [];
  for (const p of proposals.slice(0, MAX_CANDIDATES * 2)) {
    const raw = typeof p?.url === "string" ? p.url.trim() : "";
    if (!raw || !canFetch(raw)) continue;
    if (!seen.includes(raw) && !seen.includes(raw.replace(/\/+$/, ""))) continue; // not from the search: dropped
    const link = parseProductLink(raw);
    if (!link || link.idKind !== "url" || own.has(link.idValue) || out.some((o) => o.url === link.url)) continue;
    out.push({ url: link.url, reason: String(p.reason ?? "").slice(0, 300) });
    if (out.length >= MAX_CANDIDATES) break;
  }
  return out;
}

function describe(p: { brand: string; name: string; model: string; category: string; product_type: string | null }, facts: ProductFacts): string {
  const lines = [`Product: ${p.brand} ${p.name}${p.model && p.model !== p.name ? ` (model ${p.model})` : ""}`, `Kind: ${p.product_type || p.category}`];
  if (facts.specs.length) lines.push("Stated specs:", ...facts.specs.slice(0, 20).map((s) => `- ${s.key.replace(/_/g, " ")}: ${s.value}${s.unit ? ` ${s.unit}` : ""}`));
  if (facts.parts.length) lines.push("Parts named:", ...facts.parts.slice(0, 12).map((s) => `- ${s.key}`));
  return lines.join("\n");
}

class MatchError extends Error {
  readonly retry: boolean;
  constructor(message: string, retry: boolean) {
    super(message);
    this.retry = retry;
  }
}

async function search(env: MatchEnv, prompt: string): Promise<{ proposals: Proposal[]; seen: string }> {
  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, baseURL: env.ANTHROPIC_BASE_URL || undefined, maxRetries: 1, timeout: 120_000 });
  const messages: Anthropic.MessageParam[] = [{ role: "user", content: prompt }];
  const seen: string[] = [];
  let container: string | undefined;
  for (let turn = 0; turn < 5; turn++) {
    let res: Anthropic.Message;
    try {
      res = await client.messages.create({
        model: env.MATCH_MODEL || DEFAULT_MATCH_MODEL,
        max_tokens: 8000,
        system: MATCH_SYSTEM,
        output_config: { effort: "medium" },
        tools: [
          { type: "web_search_20260318", name: "web_search", max_uses: MAX_SEARCHES, blocked_domains: BLOCKED_DOMAINS },
          PROPOSE_TOOL as unknown as Anthropic.Tool,
        ],
        messages,
        ...(container ? { container } : {}),
      });
    } catch (err) {
      console.error("match search failed", err);
      throw new MatchError("The search service had trouble.", true);
    }
    const resContainer = (res as unknown as { container?: { id?: string } | null }).container;
    if (resContainer?.id) container = resContainer.id;
    if (res.stop_reason === "refusal") throw new MatchError("The search was declined.", false);

    let proposed: Proposal[] | null = null;
    for (const block of res.content) {
      if (block.type === "tool_use" && block.name === PROPOSE_TOOL.name) {
        const input = block.input as { pages?: Proposal[] };
        proposed = Array.isArray(input?.pages) ? input.pages : [];
      }
    }
    // Only what the search returned counts, not the model's own words.
    seen.push(searchResultText(res.content));
    if (proposed) return { proposals: proposed, seen: seen.join("\n") };
    if (res.stop_reason !== "pause_turn") return { proposals: [], seen: seen.join("\n") };
    messages.push({ role: "assistant", content: res.content });
  }
  throw new MatchError("The search did not finish.", true);
}

/** The text of every tool result block (web search results, and the filtered results of dynamic filtering). */
export function searchResultText(blocks: unknown[]): string {
  return blocks
    .filter((b) => typeof b === "object" && b !== null && /tool_result/.test(String((b as { type?: unknown }).type)))
    .map((b) => JSON.stringify(b))
    .join("\n");
}

async function startedToday(db: D1Database): Promise<number> {
  const row = await db.prepare(`SELECT COUNT(*) AS n FROM match_searches WHERE started_at >= date('now')`).first<{ n: number }>();
  return row?.n ?? 0;
}

/** Runs one search if it is waiting (or stuck for over ten minutes). Only one caller wins the claim. */
export async function runMatchSearch(env: MatchEnv, searchId: string): Promise<void> {
  if (!env.ANTHROPIC_API_KEY) return;
  const limit = Number(env.MATCH_DAILY_LIMIT ?? "30");
  if (Number.isFinite(limit) && (await startedToday(env.DB)) >= limit) return;

  const job = await env.DB
    .prepare(
      `UPDATE match_searches SET status = 'searching', attempts = attempts + 1, started_at = datetime('now'), last_error = NULL
        WHERE id = ? AND attempts < ?
          AND (status = 'queued' OR (status = 'searching' AND started_at < datetime('now', '-10 minutes')))
        RETURNING id, product_id, attempts`,
    )
    .bind(searchId, MAX_MATCH_ATTEMPTS)
    .first<{ id: string; product_id: string; attempts: number }>();
  if (!job) return;

  try {
    const product = await env.DB
      .prepare(`SELECT brand, name, model, category, product_type FROM products WHERE id = ?`)
      .bind(job.product_id)
      .first<{ brand: string; name: string; model: string; category: string; product_type: string | null }>();
    const facts = await loadFacts(env.DB, job.product_id);
    if (!product || !facts) throw new MatchError("That product is gone.", false);
    if (facts.specs.length + facts.parts.length < 2) throw new MatchError("Too few quoted specs to search on.", false);
    const ownUrls = (
      await env.DB.prepare(`SELECT value FROM product_identifiers WHERE product_id = ? AND kind = 'url'`).bind(job.product_id).all<{ value: string }>()
    ).results.map((r) => r.value);

    const { proposals, seen } = await search(env, describe(product, facts));
    const accepted = acceptProposals(proposals, seen, ownUrls);

    const stmts: D1PreparedStatement[] = [];
    for (const c of accepted) {
      const link = parseProductLink(c.url)!;
      const requestId = crypto.randomUUID();
      stmts.push(
        // A page already pasted or found keeps its row; a new one waits for the reader.
        env.DB
          .prepare(
            `INSERT INTO link_requests (id, url, retailer, id_kind, id_value, status, origin, paste_count) VALUES (?, ?, ?, ?, ?, 'queued', 'search', 0)
             ON CONFLICT (retailer, id_kind, id_value) DO NOTHING`,
          )
          .bind(requestId, link.url, link.retailer, link.idKind, link.idValue),
        env.DB
          .prepare(
            `INSERT OR IGNORE INTO match_candidates (search_id, url, link_request_id, reason)
             SELECT ?, ?, id, ? FROM link_requests WHERE retailer = ? AND id_kind = ? AND id_value = ?`,
          )
          .bind(job.id, link.url, c.reason, link.retailer, link.idKind, link.idValue),
      );
    }
    stmts.push(
      env.DB
        .prepare(`UPDATE match_searches SET status = 'done', found = ?, finished_at = datetime('now') WHERE id = ?`)
        .bind(accepted.length, job.id),
    );
    await env.DB.batch(stmts);
  } catch (err) {
    const known = err instanceof MatchError;
    if (!known) console.error("match search failed", err);
    const message = known ? err.message : "Something went wrong while searching.";
    const retry = known ? err.retry : true;
    await env.DB
      .prepare(`UPDATE match_searches SET status = ?, last_error = ?, finished_at = datetime('now') WHERE id = ?`)
      .bind(retry && job.attempts < MAX_MATCH_ATTEMPTS ? "queued" : "failed", message, job.id)
      .run();
  }
}

/** Cron: run the oldest waiting searches. */
export async function processMatchQueue(env: MatchEnv, max = 1): Promise<void> {
  if (!env.ANTHROPIC_API_KEY) return;
  const rows = (
    await env.DB
      .prepare(
        `SELECT id FROM match_searches
          WHERE attempts < ? AND (status = 'queued' OR (status = 'searching' AND started_at < datetime('now', '-10 minutes')))
          ORDER BY created_at LIMIT ?`,
      )
      .bind(MAX_MATCH_ATTEMPTS, max)
      .all<{ id: string }>()
  ).results;
  for (const r of rows) await runMatchSearch(env, r.id);
}
