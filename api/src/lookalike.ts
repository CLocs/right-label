// Ranks how much two products really share, from their quoted specs and parts only.
//
// Nothing here is a guess: a spec counts only when both pages state it in words we matched to the
// page (a published claim with a saved quote), and the values must agree in code, not in a model's
// opinion. The result is still labelled "Looks alike, unverified": two maker pages that state the
// same blade and the same thickness range are a lead, not proof of a shared factory. That proof
// (FCC filings, import records, factory catalogs) is a later step.
//
// No network or database code here, so the tests run it directly.

export interface QuotedFact {
  /** snake_case attribute for a spec, or the part's name for a part. */
  key: string;
  value: string;
  unit: string | null;
  quote: string;
  url: string;
}

export interface ProductFacts {
  id: string;
  name: string;
  productType: string | null;
  specs: QuotedFact[];
  parts: QuotedFact[];
}

export interface SharedItem {
  kind: "spec" | "part";
  key: string;
  a: QuotedFact;
  b: QuotedFact;
}

export interface Comparison {
  /** Shared items over everything the two pages let us compare, 0 to 1 (parts weigh half). */
  score: number;
  shared: SharedItem[];
  /** Specs both pages state, with values that disagree. */
  different: SharedItem[];
  /** Specs and parts both pages state: the denominator of the score. */
  compared: number;
}

/** Fewest shared items before a pair is shown at all. One matching spec is a coincidence. */
export const MIN_SHARED = 3;

/** What a shared part counts for, next to a shared spec value. */
export const PART_WEIGHT = 0.5;

/** Specs that say nothing about how a product is built. */
const IGNORED = new Set(["price", "msrp", "sale_price", "rating", "review", "sku", "upc", "model", "model_number", "color"]);

const STOP = new Set(["a", "an", "and", "the", "of", "with", "for", "to", "in", "on", "by", "or", "is", "it", "its", "our", "your"]);

function singular(w: string): string {
  if (w.length > 4 && w.endsWith("ies")) return `${w.slice(0, -3)}y`;
  if (w.length > 3 && w.endsWith("es") && /(ss|sh|ch|x)es$/.test(w)) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss")) return w.slice(0, -1);
  return w;
}

export function tokens(s: string): string[] {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .split(/[^a-z0-9.]+/)
    .map((w) => w.replace(/^\.+|\.+$/g, ""))
    .filter((w) => w && !STOP.has(w))
    .map(singular);
}

function jaccard(a: string[], b: string[]): number {
  const A = new Set(a);
  const B = new Set(b);
  if (A.size === 0 && B.size === 0) return 1;
  let both = 0;
  for (const x of A) if (B.has(x)) both += 1;
  return both / (A.size + B.size - both);
}

/** Attribute names differ a little from page to page ("blades_material", "blade_material"). */
export function attributeKey(attribute: string): string {
  return tokens(attribute.replace(/_/g, " ")).join("_");
}

/** Whether two products are the same kind of thing: the head noun of one names the other. */
export function sameKind(a: Pick<ProductFacts, "name" | "productType">, b: Pick<ProductFacts, "name" | "productType">): boolean {
  const ta = tokens(a.productType || a.name);
  const tb = tokens(b.productType || b.name);
  const all = (p: Pick<ProductFacts, "name" | "productType">) => new Set(tokens(`${p.productType ?? ""} ${p.name}`));
  const headA = ta.at(-1);
  const headB = tb.at(-1);
  return Boolean((headA && all(b).has(headA)) || (headB && all(a).has(headB)));
}

// Units we convert, to a base per dimension.
const UNITS: Record<string, [string, number]> = {
  mm: ["len", 1], millimeter: ["len", 1], cm: ["len", 10], centimeter: ["len", 10], m: ["len", 1000],
  in: ["len", 25.4], inch: ["len", 25.4], '"': ["len", 25.4], ft: ["len", 304.8], foot: ["len", 304.8], feet: ["len", 304.8],
  g: ["mass", 1], gram: ["mass", 1], kg: ["mass", 1000], oz: ["mass", 28.35], ounce: ["mass", 28.35], lb: ["mass", 453.6], pound: ["mass", 453.6],
  ml: ["vol", 1], l: ["vol", 1000], liter: ["vol", 1000], litre: ["vol", 1000], qt: ["vol", 946.4], quart: ["vol", 946.4],
  cup: ["vol", 236.6], gal: ["vol", 3785], gallon: ["vol", 3785], "fl oz": ["vol", 29.57],
  w: ["power", 1], watt: ["power", 1], kw: ["power", 1000],
  yr: ["time", 1], year: ["time", 1], month: ["time", 1 / 12],
};

function unitOf(raw: string | null): [string, number] | null {
  if (!raw) return null;
  const u = raw.toLowerCase().trim().replace(/\.$/, "");
  return UNITS[u] ?? UNITS[singular(u)] ?? null;
}

interface Measure {
  numbers: number[];
  dim: string | null;
}

/** Numbers in a value, in base units when the unit is known. "1/8 to 3/8 in" gives two lengths. */
export function measure(value: string, unit: string | null): Measure {
  const text = value.toLowerCase();
  const found: number[] = [];
  for (const m of text.matchAll(/(\d+)\s*\/\s*(\d+)|\d+(?:\.\d+)?/g)) {
    found.push(m[1] ? Number(m[1]) / Number(m[2]) : Number(m[0]));
  }
  let u = unitOf(unit);
  if (!u) {
    const trailing = text.match(/(?:\d|\s)(fl oz|[a-z]+|")\s*$/)?.[1] ?? null;
    u = unitOf(trailing);
  }
  return { numbers: u ? found.map((n) => n * u[1]) : found, dim: u ? u[0] : null };
}

const YES = new Set(["yes", "true", "included", "include", "safe"]);
const NO = new Set(["no", "false", "not"]);

/** Whether two stated values agree. Numbers within 5% after unit conversion; words by overlap. */
export function valuesMatch(a: QuotedFact, b: QuotedFact): boolean {
  const ma = measure(a.value, a.unit);
  const mb = measure(b.value, b.unit);
  if (ma.numbers.length > 0 || mb.numbers.length > 0) {
    if (ma.numbers.length !== mb.numbers.length) return false;
    if (ma.dim && mb.dim && ma.dim !== mb.dim) return false;
    const sa = [...ma.numbers].sort((x, y) => x - y);
    const sb = [...mb.numbers].sort((x, y) => x - y);
    return sa.every((x, i) => Math.abs(x - sb[i]) <= 0.05 * Math.max(Math.abs(x), Math.abs(sb[i])) + 1e-9);
  }
  const ta = tokens(a.value);
  const tb = tokens(b.value);
  const yesA = ta.some((t) => YES.has(t)) && !ta.some((t) => NO.has(t));
  const yesB = tb.some((t) => YES.has(t)) && !tb.some((t) => NO.has(t));
  if (ta.length <= 2 && tb.length <= 2 && (yesA || yesB || ta.some((t) => NO.has(t)) || tb.some((t) => NO.has(t)))) return yesA === yesB;
  return jaccard(ta, tb) >= 0.6;
}

function partsMatch(a: QuotedFact, b: QuotedFact): boolean {
  const ta = tokens(a.key);
  const tb = tokens(b.key);
  if (ta.length === 0 || tb.length === 0) return false;
  // Same head noun ("julienne blade" / "blade") and half the words in common.
  return ta.at(-1) === tb.at(-1) ? jaccard(ta, tb) >= 0.5 : jaccard(ta, tb) >= 0.75;
}

/**
 * Compares two products' quoted facts. A spec counts when both pages state the same attribute; it is
 * shared when the values agree. A part is shared when both pages name it; parts only one page names
 * count against the score, since a page that lists more parts than the other is a real difference.
 */
export function compareProducts(a: ProductFacts, b: ProductFacts): Comparison {
  const shared: SharedItem[] = [];
  const different: SharedItem[] = [];

  const bSpecs = new Map<string, QuotedFact>();
  for (const s of b.specs) if (!bSpecs.has(attributeKey(s.key))) bSpecs.set(attributeKey(s.key), s);
  const seen = new Set<string>();
  for (const s of a.specs) {
    const key = attributeKey(s.key);
    if (seen.has(key) || IGNORED.has(key)) continue;
    seen.add(key);
    const other = bSpecs.get(key);
    if (!other) continue;
    (valuesMatch(s, other) ? shared : different).push({ kind: "spec", key, a: s, b: other });
  }

  const usedB = new Set<number>();
  let sharedParts = 0;
  for (const p of a.parts) {
    const i = b.parts.findIndex((q, j) => !usedB.has(j) && partsMatch(p, q));
    if (i < 0) continue;
    usedB.add(i);
    sharedParts += 1;
    shared.push({ kind: "part", key: tokens(p.key).join(" "), a: p, b: b.parts[i] });
  }

  // A matching stated value is stronger evidence than two pages naming the same kind of part,
  // so a part weighs half as much as a spec, in what is shared and in what is compared.
  const partsUnion = a.parts.length + b.parts.length - sharedParts;
  const sharedSpecs = shared.length - sharedParts;
  const compared = sharedSpecs + different.length + partsUnion;
  const weighted = sharedSpecs + different.length + PART_WEIGHT * partsUnion;
  const score = weighted === 0 ? 0 : (sharedSpecs + PART_WEIGHT * sharedParts) / weighted;
  return { score: Math.round(score * 1000) / 1000, shared, different, compared };
}

/** Whether a comparison is worth showing as a look-alike. */
export function isLookalike(c: Comparison): boolean {
  return c.shared.length >= MIN_SHARED && c.score > 0;
}
