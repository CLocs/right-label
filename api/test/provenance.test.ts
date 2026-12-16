import { test } from "node:test";
import assert from "node:assert/strict";
import { assessClaim } from "../src/provenance.ts";

const maker = { sourceType: "manufacturer_spec" as const, publisher: "Dash", url: "https://bydash.com/x", quote: "1-year manufacturer warranty" };
const owner = { sourceType: "owner_report_verified" as const, publisher: null, url: "https://right-label.example/o/1" };
const guess = { sourceType: "llm_inference" as const, publisher: null, url: "https://right-label.example/x" };

test("no citations means the claim is not shown", () => {
  assert.equal(assessClaim([], false), null);
});

test("best source sets the level; two independent sources raise it", () => {
  assert.equal(assessClaim([owner], false)?.level, "medium");
  assert.equal(assessClaim([maker], false)?.level, "high");
  const both = assessClaim([owner, { ...owner, sourceType: "retailer_listing", publisher: "Amazon" }], false);
  assert.equal(both?.level, "high");
  assert.equal(both?.independentSources, 2);
});

test("estimates and disputed claims stay low", () => {
  assert.deepEqual(assessClaim([guess], false), { level: "low", isEstimate: true, independentSources: 0 });
  assert.equal(assessClaim([maker], true)?.level, "low");
});

test("a maker page without a saved quote is capped at medium", () => {
  assert.equal(assessClaim([{ ...maker, quote: null }], false)?.level, "medium");
  assert.equal(assessClaim([{ ...maker, quote: "  " }], false)?.level, "medium");
  const twoMakers = assessClaim([{ ...maker, quote: null }, { ...maker, quote: null, publisher: "Pampered Chef" }], false);
  assert.equal(twoMakers?.level, "high");
});
