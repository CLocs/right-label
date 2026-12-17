// Research a pasted product page: fetch it, have Claude pull out specs and parts with a quote for
// each, check every quote against the page, and save what holds as cited claims.
//
// It runs in the background. A paste starts it with ctx.waitUntil, so the buyer gets an answer at
// once and the site polls GET /api/requests/:id. The cron trigger (wrangler.toml) picks up any run
// that did not finish, so a dropped run is retried. That cron is the seed of a background worker:
// later it can also re-check stored pages, or look for comparison products, from the same queue.

import Anthropic from "@anthropic-ai/sdk";
import { CATEGORIES, EXTRACTION_SCHEMA, EXTRACTION_SYSTEM, canFetch, checkExtraction, slugify, sourceTypeFor, type Extraction } from "./extract.ts";
import { queueSearch, rankProduct } from "./match.ts";
import { htmlToText } from "./pageText.ts";

export interface ResearchEnv {
  DB: D1Database;
  /** Worker secret. Without it, pastes stay queued and nothing is fetched. */
  ANTHROPIC_API_KEY?: string;
  /** Model for extraction. Defaults to Claude Haiku 5.5. */
  EXTRACT_MODEL?: string;
  /** Most extraction runs started in one UTC day, a ceiling on spend. */
  EXTRACT_DAILY_LIMIT?: string;
  /** Local testing only: point the Claude client at a stub (in .dev.vars). */
  ANTHROPIC_BASE_URL?: string;
}

export const DEFAULT_MODEL = "claude-haiku-5-5";
export const MAX_ATTEMPTS = 3;
const FETCH_TIMEOUT_MS = 10_000;
const MAX_HTML_BYTES = 2_000_000;
/** About 25k tokens of page text: product pages fit with room to spare. */
const MAX_TEXT_CHARS = 100_000;
const USER_AGENT = "RightLabelBot/0.1 (+https://right-label.pages.dev)";

/** A failure the buyer may see. `retry` is false when trying again will not help. */
class ResearchError extends Error {
  constructor(
    message: string,
    readonly retry: boolean,
  ) {
    super(message);
  }
}

async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function fetchPage(url: string): Promise<{ html: string; finalUrl: string }> {
  let res: Response;
  try {
    res = await fetch(url, {
      headers: { "User-Agent": USER_AGENT, Accept: "text/html,application/xhtml+xml" },
      redirect: "follow",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
  } catch {
    throw new ResearchError("We could not reach that page.", true);
  }
  if (!canFetch(res.url || url)) throw new ResearchError("That page redirects to a site we don't read.", false);
  if (res.status === 401 || res.status === 403 || res.status === 429) {
    throw new ResearchError("That site turned away our reader. An editor will look it up by hand.", false);
  }
  if (res.status === 404 || res.status === 410) throw new ResearchError("That page was not found.", false);
  if (!res.ok) throw new ResearchError("That site did not answer properly.", res.status >= 500);
  const type = res.headers.get("Content-Type") ?? "";
  if (!/html/i.test(type)) throw new ResearchError("That link is not a web page.", false);
  if (!res.body) throw new ResearchError("That page was empty.", false);

  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    chunks.push(value);
    if (size >= MAX_HTML_BYTES) {
      await reader.cancel().catch(() => {});
      break;
    }
  }
  const bytes = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) {
    bytes.set(c.subarray(0, Math.min(c.byteLength, size - at)), at);
    at += c.byteLength;
  }
  return { html: new TextDecoder().decode(bytes), finalUrl: res.url || url };
}

async function extract(env: ResearchEnv, url: string, title: string, text: string): Promise<Extraction> {
  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, baseURL: env.ANTHROPIC_BASE_URL || undefined, maxRetries: 1, timeout: 60_000 });
  let response: Anthropic.Message;
  try {
    response = await client.messages.create({
      model: env.EXTRACT_MODEL || DEFAULT_MODEL,
      max_tokens: 8000,
      system: EXTRACTION_SYSTEM,
      output_config: { effort: "low", format: { type: "json_schema", schema: EXTRACTION_SCHEMA as unknown as Record<string, unknown> } },
      messages: [
        {
          role: "user",
          content: `Page URL: ${url}\nPage title: ${title}\n\nPage text:\n<page>\n${text.slice(0, MAX_TEXT_CHARS)}\n</page>`,
        },
      ],
    });
  } catch (err) {
    console.error("extraction call failed", err);
    if (err instanceof Anthropic.AuthenticationError || err instanceof Anthropic.PermissionDeniedError) {
      throw new ResearchError("Research is switched off for now.", true);
    }
    throw new ResearchError("Our reader had trouble with that page.", true);
  }
  if (response.stop_reason === "refusal") throw new ResearchError("Our reader could not process that page.", false);
  if (response.stop_reason === "max_tokens") throw new ResearchError("That page has more than our reader can take in one go.", false);
  const block = response.content.find((b): b is Anthropic.TextBlock => b.type === "text");
  try {
    return JSON.parse(block?.text ?? "") as Extraction;
  } catch {
    throw new ResearchError("Our reader had trouble with that page.", true);
  }
}

/** Saves the product, its source and every checked value in one batch. Returns the product id. */
async function save(env: ResearchEnv, request: { id: string; url: string; id_value: string }, finalUrl: string, text: string, raw: Extraction): Promise<string> {
  const db = env.DB;
  const model = env.EXTRACT_MODEL || DEFAULT_MODEL;
  const checked = checkExtraction(raw, text);
  const sourceType = sourceTypeFor(raw.page_kind, raw.brand, finalUrl);
  const publisher = raw.brand.trim() || null;
  const hash = await sha256(text);

  // The same page text fetched before keeps its source row.
  let sourceId = (await db.prepare(`SELECT id FROM sources WHERE url = ? AND content_hash = ?`).bind(finalUrl, hash).first<{ id: string }>())?.id;
  const stmts: D1PreparedStatement[] = [];
  if (!sourceId) {
    sourceId = crypto.randomUUID();
    stmts.push(
      db
        .prepare(`INSERT INTO sources (id, url, source_type, title, publisher, content_hash) VALUES (?, ?, ?, ?, ?, ?)`)
        .bind(sourceId, finalUrl, sourceType, raw.name ? `${raw.brand} ${raw.name}`.trim() : null, publisher, hash),
    );
  }

  const productId = crypto.randomUUID();
  const base = slugify(`${raw.brand} ${raw.model || raw.name}`) || "product";
  const taken = await db.prepare(`SELECT 1 FROM products WHERE slug = ?`).bind(base).first();
  const slug = taken ? `${base}-${hash.slice(0, 6)}` : base;
  const category = (CATEGORIES as readonly string[]).includes(raw.category) ? raw.category : "other";
  stmts.push(
    db
      .prepare(`INSERT INTO products (id, slug, brand, model, name, category, product_type) VALUES (?, ?, ?, ?, ?, ?, ?)`)
      .bind(
        productId,
        slug,
        raw.brand.trim().slice(0, 80) || "Unknown",
        (raw.model || raw.name).trim().slice(0, 120),
        (raw.name || raw.model).trim().slice(0, 160),
        category,
        typeof raw.product_type === "string" && raw.product_type.trim() ? raw.product_type.trim().toLowerCase().slice(0, 60) : null,
      ),
    db.prepare(`INSERT OR IGNORE INTO product_identifiers (product_id, kind, value) VALUES (?, 'url', ?)`).bind(productId, request.id_value),
  );

  const addClaim = (subjectKind: "product" | "component", subjectId: string, attribute: string, value: string, unit: string | null, quote: string | null, review: string | null) => {
    const claimId = crypto.randomUUID();
    stmts.push(
      db
        .prepare(`INSERT INTO claims (id, subject_kind, subject_id, attribute, value, unit, status) VALUES (?, ?, ?, ?, ?, ?, ?)`)
        .bind(claimId, subjectKind, subjectId, attribute, value, unit, review ? "draft" : "published"),
      // An unchecked quote is never saved on the citation, so it can't count as high confidence.
      db
        .prepare(`INSERT INTO citations (id, claim_id, source_id, quote, extracted_by, confidence) VALUES (?, ?, ?, ?, ?, ?)`)
        .bind(crypto.randomUUID(), claimId, sourceId, review ? null : quote, `model:${model}`, review ? 0.2 : sourceType === "manufacturer_spec" ? 0.9 : 0.6),
    );
    if (review) {
      stmts.push(
        db
          .prepare(`INSERT INTO review_queue (id, claim_id, source_id, reason, proposed_quote) VALUES (?, ?, ?, ?, ?)`)
          .bind(crypto.randomUUID(), claimId, sourceId, review, quote),
      );
    }
  };

  for (const s of checked.specs) addClaim("product", productId, s.attribute, s.value, s.unit, s.quote, s.review);
  checked.parts.forEach((p, i) => {
    const componentId = crypto.randomUUID();
    stmts.push(db.prepare(`INSERT INTO components (id, product_id, name, sort) VALUES (?, ?, ?, ?)`).bind(componentId, productId, p.name, i));
    // The part's own quote is what says the product has it.
    addClaim("component", componentId, "named_on_page", p.name, null, p.quote, p.review);
    for (const s of p.specs) addClaim("component", componentId, s.attribute, s.value, s.unit, s.quote, s.review);
  });

  stmts.push(
    db
      .prepare(`UPDATE link_requests SET status = 'resolved', product_id = ?, last_error = NULL, finished_at = datetime('now') WHERE id = ?`)
      .bind(productId, request.id),
  );
  await db.batch(stmts);
  return productId;
}

/**
 * Step 2: rank the new product against its category, and for a buyer's paste, queue a search for
 * look-alikes (the cron runs it). Pages a search found never start a search of their own.
 * A failure here leaves the product saved; the next save in the category ranks it again.
 */
async function afterSave(env: ResearchEnv, productId: string, origin: "paste" | "search"): Promise<void> {
  try {
    if (origin === "paste") await queueSearch(env.DB, productId);
    await rankProduct(env.DB, productId);
  } catch (err) {
    console.error("ranking failed", err);
  }
}

async function startedToday(db: D1Database): Promise<number> {
  const row = await db.prepare(`SELECT COUNT(*) AS n FROM link_requests WHERE started_at >= date('now')`).first<{ n: number }>();
  return row?.n ?? 0;
}

/**
 * Runs one research request if it is waiting (or stuck for over five minutes). Safe to call twice:
 * only one caller wins the update that claims it.
 */
export async function runResearch(env: ResearchEnv, requestId: string): Promise<void> {
  if (!env.ANTHROPIC_API_KEY) return;
  const limit = Number(env.EXTRACT_DAILY_LIMIT ?? "200");
  if (Number.isFinite(limit) && (await startedToday(env.DB)) >= limit) return;

  const request = await env.DB
    .prepare(
      `UPDATE link_requests SET status = 'extracting', attempts = attempts + 1, started_at = datetime('now'), last_error = NULL
        WHERE id = ? AND id_kind = 'url' AND attempts < ?
          AND (status = 'queued' OR (status = 'extracting' AND started_at < datetime('now', '-5 minutes')))
        RETURNING id, url, id_value, attempts, origin`,
    )
    .bind(requestId, MAX_ATTEMPTS)
    .first<{ id: string; url: string; id_value: string; attempts: number; origin: "paste" | "search" }>();
  if (!request) return;

  try {
    // A page pasted under another link may already be on file.
    const known = await env.DB
      .prepare(`SELECT product_id FROM product_identifiers WHERE kind = 'url' AND value = ?`)
      .bind(request.id_value)
      .first<{ product_id: string }>();
    if (known) {
      await env.DB
        .prepare(`UPDATE link_requests SET status = 'resolved', product_id = ?, finished_at = datetime('now') WHERE id = ?`)
        .bind(known.product_id, request.id)
        .run();
      return;
    }
    if (!canFetch(request.url)) throw new ResearchError("We don't read pages on that site.", false);

    const { html, finalUrl } = await fetchPage(request.url);
    const { title, text } = htmlToText(html);
    if (text.length < 200) throw new ResearchError("That page shows almost no text to a reader. It may need JavaScript, so an editor will look it up by hand.", false);

    const raw = await extract(env, finalUrl, title, text);
    if (!raw.is_product_page) throw new ResearchError("That page does not look like a single product.", false);
    const productId = await save(env, request, finalUrl, text, raw);
    await afterSave(env, productId, request.origin);
  } catch (err) {
    const known = err instanceof ResearchError;
    if (!known) console.error("research failed", err);
    const message = known ? err.message : "Something went wrong while reading that page.";
    const retry = known ? err.retry : true;
    await env.DB
      .prepare(`UPDATE link_requests SET status = ?, last_error = ?, finished_at = datetime('now') WHERE id = ?`)
      .bind(retry && request.attempts < MAX_ATTEMPTS ? "queued" : "failed", message, request.id)
      .run();
  }
}

/** Cron: work through waiting requests, most-pasted first. A few per run keeps each run short. */
export async function processQueue(env: ResearchEnv, max = 4): Promise<void> {
  if (!env.ANTHROPIC_API_KEY) return;
  const rows = (
    await env.DB
      .prepare(
        `SELECT id FROM link_requests
          WHERE id_kind = 'url' AND attempts < ?
            AND (status = 'queued' OR (status = 'extracting' AND started_at < datetime('now', '-5 minutes')))
          ORDER BY origin = 'paste' DESC, paste_count DESC, first_pasted_at
          LIMIT ?`,
      )
      .bind(MAX_ATTEMPTS, max)
      .all<{ id: string }>()
  ).results;
  for (const r of rows) await runResearch(env, r.id);
}
