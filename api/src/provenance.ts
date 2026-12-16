// Confidence rules from docs/live-prototype-plan.md ("Source types and starting confidence").

export type SourceType =
  | "regulatory_filing"
  | "manufacturer_spec"
  | "teardown_or_test"
  | "owner_report_verified"
  | "retailer_listing"
  | "owner_report_unverified"
  | "llm_inference"
  | "editor_estimate";

export type Level = "high" | "medium" | "low";

export const STARTING_LEVEL: Record<SourceType, Level> = {
  regulatory_filing: "high",
  manufacturer_spec: "high",
  teardown_or_test: "high",
  owner_report_verified: "medium",
  retailer_listing: "medium",
  owner_report_unverified: "low",
  llm_inference: "low",
  editor_estimate: "low",
};

/** Sources that never count as evidence on their own. Claims backed only by these show as estimates. */
const ESTIMATE_ONLY: ReadonlySet<SourceType> = new Set(["llm_inference", "editor_estimate"]);

const ORDER: Level[] = ["low", "medium", "high"];

export interface CitationInput {
  sourceType: SourceType;
  publisher: string | null;
  url: string;
  /** The exact supporting sentence. Without it, a citation can't count as high confidence. */
  quote?: string | null;
}

export interface Assessment {
  level: Level;
  isEstimate: boolean;
  independentSources: number;
}

function sourceKey(c: CitationInput): string {
  if (c.publisher) return c.publisher.trim().toLowerCase();
  try {
    return new URL(c.url).hostname.replace(/^www\./, "");
  } catch {
    return c.url;
  }
}

/** A citation's level: its source type's starting level, capped at medium when no quote was saved. */
function citationLevel(c: CitationInput): number {
  const start = ORDER.indexOf(STARTING_LEVEL[c.sourceType]);
  const hasQuote = typeof c.quote === "string" && c.quote.trim() !== "";
  return hasQuote ? start : Math.min(start, ORDER.indexOf("medium"));
}

/**
 * A claim's level is its best citation's level (see citationLevel), raised one step when two or more
 * independent publishers back it, and capped at low while any verification disputes it.
 * Returns null for a claim with no citations: such a claim is never shown.
 */
export function assessClaim(citations: CitationInput[], disputed: boolean): Assessment | null {
  if (citations.length === 0) return null;

  const evidence = citations.filter((c) => !ESTIMATE_ONLY.has(c.sourceType));
  const isEstimate = evidence.length === 0;
  const independentSources = new Set(evidence.map(sourceKey)).size;

  let best = 0;
  for (const c of citations) best = Math.max(best, citationLevel(c));
  if (independentSources >= 2) best = Math.min(best + 1, ORDER.length - 1);
  if (disputed || isEstimate) best = 0;

  return { level: ORDER[best], isEstimate, independentSources };
}
