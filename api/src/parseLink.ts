// Turns a pasted product URL into a retailer and a stable product ID.
// No network calls: this only reads the URL, so it is safe to run on every paste.

export type IdKind = "asin" | "bestbuy_sku" | "walmart_id" | "url";

export interface ParsedLink {
  retailer: string; // 'amazon', 'bestbuy', 'walmart' or the site's hostname
  idKind: IdKind;
  idValue: string;
  url: string; // normalized URL without tracking parameters
}

const AMAZON_HOST = /(^|\.)amazon\.[a-z.]+$/;
const ASIN_PATH = /\/(?:dp|gp\/product|gp\/aw\/d|exec\/obidos\/ASIN|o\/ASIN)\/([A-Z0-9]{10})(?:[/?]|$)/i;

export function parseProductLink(input: string): ParsedLink | null {
  let u: URL;
  try {
    u = new URL(input.trim());
  } catch {
    return null;
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;

  const host = u.hostname.toLowerCase().replace(/^www\./, "").replace(/^smile\./, "");

  if (AMAZON_HOST.test(host)) {
    const m = u.pathname.match(ASIN_PATH);
    if (m) {
      const asin = m[1].toUpperCase();
      return { retailer: "amazon", idKind: "asin", idValue: asin, url: `https://${host}/dp/${asin}` };
    }
  }

  if (host === "bestbuy.com") {
    const sku = u.searchParams.get("skuId") ?? u.pathname.match(/\/(\d{6,8})\.p$/)?.[1];
    if (sku) return { retailer: "bestbuy", idKind: "bestbuy_sku", idValue: sku, url: `https://www.bestbuy.com/site/${sku}.p?skuId=${sku}` };
  }

  if (host === "walmart.com") {
    const id = u.pathname.match(/\/ip\/(?:[^/]+\/)?(\d{5,})(?:[/?]|$)/)?.[1];
    if (id) return { retailer: "walmart", idKind: "walmart_id", idValue: id, url: `https://www.walmart.com/ip/${id}` };
  }

  // Any other site (often the maker's own page): key on the URL without query or fragment.
  const clean = `https://${host}${u.pathname.replace(/\/+$/, "") || "/"}`;
  return { retailer: host, idKind: "url", idValue: clean, url: clean };
}
