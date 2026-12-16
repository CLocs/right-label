// Turns a fetched HTML page into the plain text a reader sees, and checks quotes against it.
// No imports and no network: the tests run this file directly under Node.

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ndash: "–",
  mdash: "—",
  rsquo: "’",
  lsquo: "‘",
  rdquo: "”",
  ldquo: "“",
  hellip: "…",
  deg: "°",
  times: "×",
  frac12: "½",
  frac14: "¼",
  frac34: "¾",
  reg: "®",
  trade: "™",
  copy: "©",
};

function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]*);/gi, (whole, name: string) => {
    if (name[0] === "#") {
      const code = name[1] === "x" || name[1] === "X" ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : whole;
    }
    return ENTITIES[name.toLowerCase()] ?? whole;
  });
}

/** Block-level tags: a line break in the text where one of these opens or closes. */
const BLOCK = /<\/?(?:p|div|br|li|ul|ol|tr|td|th|table|h[1-6]|section|article|header|footer|dt|dd|dl|blockquote|figcaption|summary|details|option)\b[^>]*>/gi;

export interface PageText {
  title: string;
  /** Visible text, one block per line, whitespace collapsed. */
  text: string;
}

/**
 * The page's title and visible text. Scripts, styles, templates and comments are dropped, so a
 * quote taken from this text is one a reader can find on the page.
 */
export function htmlToText(html: string): PageText {
  const titleMatch = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? decodeEntities(titleMatch[1]).replace(/\s+/g, " ").trim() : "";

  const body = html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|noscript|template|svg|head|iframe)\b[\s\S]*?<\/\1\s*>/gi, " ")
    .replace(BLOCK, "\n")
    .replace(/<[^>]+>/g, " ");

  const text = decodeEntities(body)
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join("\n");
  return { title, text };
}

/** Lower case, straight quotes and dashes, and single spaces, so a quote matches across small typographic differences. */
export function normalizeForMatch(s: string): string {
  return s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[‘’‚′]/g, "'")
    .replace(/[“”„″]/g, '"')
    .replace(/[‐‑‒–—−]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
}

/** True when the quote appears on the page, word for word (after normalizeForMatch). */
export function pageContainsQuote(pageText: string, quote: string): boolean {
  const q = normalizeForMatch(quote);
  if (q.length < 3) return false;
  return normalizeForMatch(pageText).includes(q);
}

/**
 * True when every number in the value also appears in the quote, so the model can't attach a
 * real sentence to a number it made up. Values without numbers pass.
 */
export function numbersInQuote(value: string, quote: string): boolean {
  const nums = value.match(/\d+(?:[.,]\d+)?/g);
  if (!nums) return true;
  const q = normalizeForMatch(quote);
  return nums.every((n) => q.includes(n) || q.includes(n.replace(",", ".")) || q.includes(n.replace(".", ",")));
}
