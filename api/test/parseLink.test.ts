import { test } from "node:test";
import assert from "node:assert/strict";
import { parseProductLink } from "../src/parseLink.ts";

test("reads the ASIN from Amazon links and drops tracking", () => {
  const a = parseProductLink("https://www.amazon.com/Dash-Safe-Slice-Mandoline/dp/B0TEST0001/ref=sr_1_3?tag=x");
  assert.deepEqual(a, { retailer: "amazon", idKind: "asin", idValue: "B0TEST0001", url: "https://amazon.com/dp/B0TEST0001" });
  assert.equal(parseProductLink("https://amazon.co.uk/gp/product/b0test0001")?.idValue, "B0TEST0001");
});

test("reads Best Buy SKUs and Walmart item IDs", () => {
  assert.equal(parseProductLink("https://www.bestbuy.com/site/some-thing/6501234.p?skuId=6501234")?.idValue, "6501234");
  assert.equal(parseProductLink("https://www.walmart.com/ip/Some-Mandoline/123456789")?.idValue, "123456789");
});

test("keys other sites on the URL without query", () => {
  const p = parseProductLink("https://bydash.com/products/safe-slice-mandoline/?variant=1#reviews");
  assert.deepEqual(p, { retailer: "bydash.com", idKind: "url", idValue: "https://bydash.com/products/safe-slice-mandoline", url: "https://bydash.com/products/safe-slice-mandoline" });
});

test("rejects things that aren't links", () => {
  assert.equal(parseProductLink("mandoline"), null);
  assert.equal(parseProductLink("javascript:alert(1)"), null);
});
