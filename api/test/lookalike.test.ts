import { test } from "node:test";
import assert from "node:assert/strict";
import { attributeKey, compareProducts, isLookalike, measure, sameKind, valuesMatch, type ProductFacts, type QuotedFact } from "../src/lookalike.ts";
import { acceptProposals, searchResultText } from "../src/match.ts";

const f = (key: string, value: string, unit: string | null = null): QuotedFact => ({ key, value, unit, quote: `${key} ${value}`, url: "https://maker.example/p" });

const oxo: ProductFacts = {
  id: "a",
  name: "V-Blade Mandoline Slicer",
  productType: "mandoline slicer",
  specs: [
    f("blade_material", "Stainless steel"),
    f("thickness_settings", "4"),
    f("dimensions", "15.5 x 5.5 x 3", "in"),
    f("dishwasher_safe", "Yes"),
    f("color", "White"),
    f("warranty", "1", "year"),
    f("price", "49.99", "USD"),
  ],
  parts: [f("V-shaped blade", "V-shaped blade"), f("food holder", "food holder"), f("julienne blades", "julienne blades")],
};

const clone: ProductFacts = {
  id: "b",
  name: "Pro Slicer",
  productType: "mandoline slicer",
  specs: [
    f("blades_material", "stainless-steel"),
    f("thickness_settings", "4"),
    f("dimensions", "39.4 x 14 x 7.6", "cm"),
    f("dishwasher_safe", "dishwasher safe"),
    f("color", "Black"),
    f("warranty", "2 years"),
    f("price", "49.99", "USD"),
  ],
  parts: [f("V blade", "V blade"), f("Food Holder", "Food Holder"), f("julienne blade", "julienne blade"), f("storage case", "storage case")],
};

test("attribute names that differ only in plural or case line up", () => {
  assert.equal(attributeKey("Blades_Material"), attributeKey("blade_material"));
});

test("numbers compare across units, within 5%", () => {
  assert.deepEqual(measure("1/8 to 3/8", "in").numbers.map((n) => Math.round(n * 100) / 100), [3.18, 9.52]);
  assert.ok(valuesMatch(f("x", "15.5 x 5.5 x 3", "in"), f("x", "39.4 x 14 x 7.6", "cm")));
  assert.ok(valuesMatch(f("x", "2 lb"), f("x", "907 g")));
  assert.ok(!valuesMatch(f("x", "4"), f("x", "5")));
  assert.ok(!valuesMatch(f("x", "4 qt"), f("x", "4 in")), "different kinds of unit never match");
  assert.ok(!valuesMatch(f("x", "1 to 8", "mm"), f("x", "8", "mm")), "a range is not one number");
});

test("words compare by overlap, yes and no by meaning", () => {
  assert.ok(valuesMatch(f("x", "Japanese stainless steel"), f("x", "stainless steel")));
  assert.ok(!valuesMatch(f("x", "White"), f("x", "Black")));
  assert.ok(valuesMatch(f("x", "Yes"), f("x", "dishwasher safe")));
  assert.ok(!valuesMatch(f("x", "Yes"), f("x", "No")));
});

test("only products of the same kind are compared", () => {
  assert.ok(sameKind(oxo, clone));
  assert.ok(sameKind({ name: "Rapid-Prep Mandoline", productType: null }, oxo));
  assert.ok(!sameKind(oxo, { name: "Balloon Whisk", productType: "whisk" }));
});

test("a close match shares most of what both pages state, with both quotes kept", () => {
  const c = compareProducts(oxo, clone);
  const keys = c.shared.map((s) => s.key);
  assert.deepEqual(keys, ["blade_material", "thickness_setting", "dimension", "dishwasher_safe", "v shaped blade", "food holder", "julienne blade"]);
  // Color and price say nothing about the build, so they are not compared.
  assert.deepEqual(c.different.map((d) => d.key), ["warranty"]);
  // 5 specs compared + 3 shared parts + 1 part only the clone names; parts weigh half.
  assert.equal(c.compared, 9);
  assert.equal(c.score, Math.round(((4 + 1.5) / (5 + 2)) * 1000) / 1000);
  assert.equal(c.shared[0].a.quote, "blade_material Stainless steel");
  assert.equal(c.shared[0].b.quote, "blades_material stainless-steel");
  assert.ok(isLookalike(c));
});

test("two shared facts are not enough to call it a look-alike", () => {
  const thin: ProductFacts = { id: "c", name: "Slicer", productType: "mandoline slicer", specs: [f("thickness_settings", "4"), f("dishwasher_safe", "yes")], parts: [] };
  const c = compareProducts(oxo, thin);
  assert.equal(c.shared.length, 2);
  assert.ok(!isLookalike(c));
});

test("a search proposal is kept only if it came from the search results and is a maker page", () => {
  const results = searchResultText([
    { type: "text", text: "I recall https://made-up.example/slicer" },
    {
      type: "web_search_tool_result",
      content: [
        { type: "web_search_result", url: "https://www.slicerco.com/products/pro-slicer?ref=x", title: "Pro Slicer" },
        { type: "web_search_result", url: "https://www.amazon.com/dp/B000000000", title: "Listing" },
        { type: "web_search_result", url: "https://www.oxo.com/v-blade", title: "Self" },
      ],
    },
  ]);
  const kept = acceptProposals(
    [
      { url: "https://www.slicerco.com/products/pro-slicer?ref=x", brand: "SlicerCo", name: "Pro", reason: "Same V blade" },
      { url: "https://made-up.example/slicer", brand: "X", name: "Y", reason: "from memory" },
      { url: "https://www.amazon.com/dp/B000000000", brand: "Z", name: "Z", reason: "store" },
      { url: "https://www.oxo.com/v-blade", brand: "OXO", name: "V-Blade", reason: "itself" },
      { url: "https://www.slicerco.com/products/pro-slicer", brand: "SlicerCo", name: "Pro", reason: "duplicate" },
    ],
    results,
    ["https://oxo.com/v-blade"],
  );
  assert.deepEqual(kept, [{ url: "https://slicerco.com/products/pro-slicer", reason: "Same V blade" }]);
});
