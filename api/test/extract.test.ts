import { test } from "node:test";
import assert from "node:assert/strict";
import { htmlToText, numbersInQuote, pageContainsQuote } from "../src/pageText.ts";
import { checkExtraction, slugify, sourceTypeFor, type Extraction } from "../src/extract.ts";

const html = `<!doctype html><html><head><title>Safe Slice&reg; Mandoline | Dash</title>
<script>var price = "Blade: titanium 99 in";</script><style>.x{}</style></head>
<body><nav>Shop</nav><!-- hidden: blade is gold -->
<h1>Safe Slice&reg; Mandoline</h1>
<ul><li>Stainless steel blade adjusts&nbsp;from 1 to 8&nbsp;mm</li><li>Dishwasher safe parts</li></ul>
<p>Includes a food holder &amp; a julienne blade.</p></body></html>`;

test("htmlToText keeps visible text and drops scripts, styles and comments", () => {
  const { title, text } = htmlToText(html);
  assert.equal(title, "Safe Slice® Mandoline | Dash");
  assert.match(text, /Stainless steel blade adjusts from 1 to 8 mm/);
  assert.match(text, /Includes a food holder & a julienne blade\./);
  assert.doesNotMatch(text, /titanium|gold|\.x\{/);
});

test("quotes match across case, curly quotes, dashes and spacing, and nothing else", () => {
  const { text } = htmlToText(html);
  assert.ok(pageContainsQuote(text, "stainless steel blade adjusts from 1 to 8 mm"));
  assert.ok(pageContainsQuote("It’s a 6–8 qt pot", "It's a 6-8 qt pot"));
  assert.ok(!pageContainsQuote(text, "Titanium blade"));
  assert.ok(!pageContainsQuote(text, "a"));
});

test("a number must be in its quote", () => {
  assert.ok(numbersInQuote("1-8", "adjusts from 1 to 8 mm"));
  assert.ok(numbersInQuote("stainless steel", "Stainless steel blade"));
  assert.ok(!numbersInQuote("12", "adjusts from 1 to 8 mm"));
});

test("checkExtraction publishes checked quotes and sends the rest to review", () => {
  const { text } = htmlToText(html);
  const raw: Extraction = {
    is_product_page: true,
    page_kind: "manufacturer",
    brand: "Dash",
    model: "Safe Slice",
    name: "Safe Slice Mandoline",
    category: "kitchen-tools",
    specs: [
      { attribute: "Blade Material", value: "stainless steel", unit: null, quote: "Stainless steel blade adjusts from 1 to 8 mm" },
      { attribute: "thickness_range", value: "1-12", unit: "mm", quote: "Stainless steel blade adjusts from 1 to 8 mm" },
      { attribute: "warranty", value: "1 year", unit: null, quote: "1-year warranty" },
      { attribute: "weight", value: "2", unit: "lb", quote: null },
      { attribute: "", value: "x", unit: null, quote: "x" },
    ],
    parts: [
      { name: "Food holder", quote: "Includes a food holder & a julienne blade.", specs: [] },
      { name: "Hand guard", quote: "hand guard included", specs: [] },
    ],
  };
  const out = checkExtraction(raw, text);
  assert.deepEqual(
    out.specs.map((s) => [s.attribute, s.review]),
    [
      ["blade_material", null],
      ["thickness_range", "value_not_in_quote"],
      ["warranty", "quote_not_on_page"],
      ["weight", "no_quote"],
    ],
  );
  assert.deepEqual(out.parts.map((p) => p.review), [null, "quote_not_on_page"]);
});

test("a page counts as the maker's own when the brand is in the hostname, even if it sells there", () => {
  assert.equal(sourceTypeFor("manufacturer", "Dash", "https://bydash.com/products/safe-slice"), "manufacturer_spec");
  assert.equal(sourceTypeFor("manufacturer", "Pampered Chef", "https://www.pamperedchef.com/shop/x"), "manufacturer_spec");
  assert.equal(sourceTypeFor("manufacturer", "Dash", "https://kitchenstore.example/dash-slicer"), "retailer_listing");
  assert.equal(sourceTypeFor("retailer", "OXO", "https://www.oxo.com/v-blade-mandoline-slicer.html"), "manufacturer_spec");
  assert.equal(sourceTypeFor("retailer", "Dash", "https://kitchenstore.example/dash-slicer"), "retailer_listing");
  assert.equal(sourceTypeFor("other", "Dash", "https://bydash.com/blog/x"), "retailer_listing");
});

test("slugify", () => {
  assert.equal(slugify("Dash Safe Slice® Mandoline"), "dash-safe-slice-mandoline");
});

test("canFetch refuses retailers, private hosts and odd ports", async () => {
  const { canFetch } = await import("../src/extract.ts");
  assert.ok(canFetch("https://www.bydash.com/products/safe-slice"));
  assert.ok(!canFetch("https://www.amazon.com/dp/B0TEST0001"));
  assert.ok(!canFetch("https://www.walmart.com/ip/123456"));
  assert.ok(!canFetch("http://localhost/x"));
  assert.ok(!canFetch("http://169.254.169.254/latest"));
  assert.ok(!canFetch("https://bydash.com:8443/x"));
  assert.ok(!canFetch("ftp://bydash.com/x"));
});
