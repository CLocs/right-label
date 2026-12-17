// What we ask Claude to pull from a product page, and the checks its answer must pass before
// anything is published. The call itself is in research.ts; this file has no network code, so the
// tests run it directly.

import { numbersInQuote, pageContainsQuote } from "./pageText.ts";

export const CATEGORIES = ["kitchen-tools", "small-appliances", "cars", "other"] as const;
export type Category = (typeof CATEGORIES)[number];

export interface ExtractedSpec {
  attribute: string;
  value: string;
  unit: string | null;
  quote: string | null;
}

export interface ExtractedPart {
  name: string;
  quote: string | null;
  specs: ExtractedSpec[];
}

export interface Extraction {
  is_product_page: boolean;
  page_kind: "manufacturer" | "retailer" | "other";
  brand: string;
  model: string;
  name: string;
  /** The generic kind of product, e.g. "mandoline slicer". Look-alikes are only of the same kind. */
  product_type: string;
  category: Category;
  specs: ExtractedSpec[];
  parts: ExtractedPart[];
}

const spec = {
  type: "object",
  properties: {
    attribute: { type: "string", description: "snake_case name, e.g. blade_material, capacity, weight, warranty, dishwasher_safe" },
    value: { type: "string", description: "The value as the page states it, without the unit" },
    unit: { anyOf: [{ type: "string" }, { type: "null" }], description: "Unit if any, e.g. in, qt, W, lb" },
    quote: { anyOf: [{ type: "string" }, { type: "null" }], description: "The exact sentence or phrase from the page that states this value, copied character for character. null if you cannot copy one." },
  },
  required: ["attribute", "value", "unit", "quote"],
  additionalProperties: false,
} as const;

/** JSON schema for structured output (output_config.format). */
export const EXTRACTION_SCHEMA = {
  type: "object",
  properties: {
    is_product_page: { type: "boolean", description: "true only if this page is about one specific product" },
    page_kind: { type: "string", enum: ["manufacturer", "retailer", "other"], description: "manufacturer = the brand's own site; retailer = a store selling it; other = review, blog, news" },
    brand: { type: "string" },
    model: { type: "string", description: "Model name or number as the page gives it" },
    name: { type: "string", description: "Short product name without the brand, e.g. 'Safe Slice Mandoline'" },
    product_type: { type: "string", description: "The generic kind of product in 1-3 lower-case words, ending in its head noun, e.g. 'mandoline slicer', 'air fryer', 'chef knife'" },
    category: { type: "string", enum: [...CATEGORIES] },
    specs: { type: "array", items: spec, description: "Specifications of the whole product" },
    parts: {
      type: "array",
      description: "Physical parts the page names (blade, motor, basket, housing...), each with the specs the page gives for it",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          quote: { anyOf: [{ type: "string" }, { type: "null" }], description: "Exact text from the page that names this part" },
          specs: { type: "array", items: spec },
        },
        required: ["name", "quote", "specs"],
        additionalProperties: false,
      },
    },
  },
  required: ["is_product_page", "page_kind", "brand", "model", "name", "product_type", "category", "specs", "parts"],
  additionalProperties: false,
} as const;

export const EXTRACTION_SYSTEM = `You read one product web page and record what it states about the product.
Rules:
- Record only facts the page itself states. Never add facts from your own knowledge, even if you are sure.
- Every spec and part needs a quote: the exact words from the page that state it, copied character for character (a phrase or one sentence, not a paragraph). Our software checks each quote against the page and discards any that do not match.
- If a value is implied but no words on the page state it, leave it out.
- Prefer concrete, comparable specs: materials, dimensions, weight, capacity, power, settings, included parts, warranty, country of manufacture, safety features, dishwasher safety.
- Leave out prices, shipping, reviews, ratings and marketing slogans.
- Use these attribute names where they fit, so products can be compared: material, blade_material, body_material, dimensions, length, width, height, weight, capacity, power, voltage, thickness_settings, number_of_blades, dishwasher_safe, bpa_free, warranty, country_of_origin, color.
- Keep at most 30 specs and 12 parts.`;

export type ReviewReason = "no_quote" | "quote_not_on_page" | "value_not_in_quote";

export interface CheckedSpec extends ExtractedSpec {
  /** null when the quote was checked against the page and holds; otherwise why it goes to review. */
  review: ReviewReason | null;
}

export interface CheckedPart {
  name: string;
  quote: string | null;
  review: ReviewReason | null;
  specs: CheckedSpec[];
}

function clean(s: unknown, max: number): string {
  return typeof s === "string" ? s.replace(/\s+/g, " ").trim().slice(0, max) : "";
}

function checkSpec(raw: ExtractedSpec, pageText: string): CheckedSpec | null {
  const attribute = clean(raw.attribute, 60).toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
  const value = clean(raw.value, 200);
  if (!attribute || !value) return null;
  const unit = clean(raw.unit, 20) || null;
  const quote = clean(raw.quote, 500) || null;
  let review: ReviewReason | null = null;
  if (!quote) review = "no_quote";
  else if (!pageContainsQuote(pageText, quote)) review = "quote_not_on_page";
  else if (!numbersInQuote(value, quote)) review = "value_not_in_quote";
  return { attribute, value, unit, quote, review };
}

/**
 * Checks every quote in the model's answer against the page text. Nothing is dropped silently:
 * a spec whose quote holds is ready to publish; any other goes to review with the reason.
 */
export function checkExtraction(raw: Extraction, pageText: string): { specs: CheckedSpec[]; parts: CheckedPart[] } {
  const specs = (raw.specs ?? []).slice(0, 30).map((s) => checkSpec(s, pageText)).filter((s): s is CheckedSpec => s !== null);
  const parts: CheckedPart[] = [];
  for (const p of (raw.parts ?? []).slice(0, 12)) {
    const name = clean(p.name, 80);
    if (!name) continue;
    const quote = clean(p.quote, 500) || null;
    const review: ReviewReason | null = !quote ? "no_quote" : pageContainsQuote(pageText, quote) ? null : "quote_not_on_page";
    const partSpecs = (p.specs ?? []).slice(0, 10).map((s) => checkSpec(s, pageText)).filter((s): s is CheckedSpec => s !== null);
    parts.push({ name, quote, review, specs: partSpecs });
  }
  return { specs, parts };
}

/**
 * Whether the page is the maker's own: the brand must appear in the site's hostname. The model's
 * page_kind only rules a page out when it says "other" (a review or blog): makers that sell on their
 * own site (oxo.com) look like stores to it. Anything else counts as a retailer listing (medium at best).
 */
export function sourceTypeFor(pageKind: Extraction["page_kind"], brand: string, url: string): "manufacturer_spec" | "retailer_listing" {
  if (pageKind === "other") return "retailer_listing";
  let host = "";
  try {
    host = new URL(url).hostname.toLowerCase().replace(/[^a-z0-9]/g, "");
  } catch {
    return "retailer_listing";
  }
  const words = brand.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length >= 3);
  const joined = brand.toLowerCase().replace(/[^a-z0-9]/g, "");
  return joined.length >= 3 && (host.includes(joined) || words.some((w) => host.includes(w))) ? "manufacturer_spec" : "retailer_listing";
}

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

/** Hosts we never fetch: retailer listings (their terms bar scraping) and anything not a public website. */
const NO_FETCH = /(^|\.)(amazon\.[a-z.]+|bestbuy\.com|walmart\.com|target\.com|ebay\.[a-z.]+|costco\.com|homedepot\.com|lowes\.com|wayfair\.com|aliexpress\.com|temu\.com)$/;

export function canFetch(url: string): boolean {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return false;
  }
  const host = u.hostname.toLowerCase();
  if (u.protocol !== "https:" && u.protocol !== "http:") return false;
  if (u.port && u.port !== "80" && u.port !== "443") return false;
  if (!host.includes(".") || /^[\d.]+$/.test(host) || host.includes(":")) return false; // no bare names or IP literals
  if (/(^|\.)(localhost|local|internal|workers\.dev)$/.test(host)) return false;
  return !NO_FETCH.test(host.replace(/^www\./, ""));
}
