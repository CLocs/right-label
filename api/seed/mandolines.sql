-- Kitchen tools seed: the Pampered Chef Rapid-Prep and Dash Safe Slice mandolines.
-- Every spec and part cites the maker's own product page with the exact sentence it came from.
-- Quotes were copied from the live pages on 2026-12-16. Prices are cited without a quote,
-- so they show as medium confidence. Shares of the build are editor estimates.
-- No source shows a shared factory, so every part link is 'unverified' except the warranty,
-- which differs on paper.
--
-- Safe to run again: it clears this pair first, then inserts it.

-- The pair is matched by id or by slug, so rows loaded earlier under other ids are cleared too.
UPDATE link_requests SET product_id = NULL, status = 'queued' WHERE product_id IN (SELECT id FROM products WHERE id IN ('p-pc-rapid-prep', 'p-dash-safe-slice') OR slug IN ('pampered-chef-rapid-prep-mandoline', 'dash-safe-slice-mandoline'));
DELETE FROM twin_links WHERE a_id IN (SELECT id FROM products WHERE id IN ('p-pc-rapid-prep', 'p-dash-safe-slice') OR slug IN ('pampered-chef-rapid-prep-mandoline', 'dash-safe-slice-mandoline')) OR b_id IN (SELECT id FROM products WHERE id IN ('p-pc-rapid-prep', 'p-dash-safe-slice') OR slug IN ('pampered-chef-rapid-prep-mandoline', 'dash-safe-slice-mandoline')) OR a_id IN (SELECT id FROM components WHERE product_id IN (SELECT id FROM products WHERE id IN ('p-pc-rapid-prep', 'p-dash-safe-slice') OR slug IN ('pampered-chef-rapid-prep-mandoline', 'dash-safe-slice-mandoline'))) OR b_id IN (SELECT id FROM components WHERE product_id IN (SELECT id FROM products WHERE id IN ('p-pc-rapid-prep', 'p-dash-safe-slice') OR slug IN ('pampered-chef-rapid-prep-mandoline', 'dash-safe-slice-mandoline')));
DELETE FROM citations WHERE claim_id IN (SELECT id FROM claims WHERE subject_id IN (SELECT id FROM products WHERE id IN ('p-pc-rapid-prep', 'p-dash-safe-slice') OR slug IN ('pampered-chef-rapid-prep-mandoline', 'dash-safe-slice-mandoline')) OR subject_id IN (SELECT id FROM components WHERE product_id IN (SELECT id FROM products WHERE id IN ('p-pc-rapid-prep', 'p-dash-safe-slice') OR slug IN ('pampered-chef-rapid-prep-mandoline', 'dash-safe-slice-mandoline'))));
DELETE FROM verifications WHERE claim_id IN (SELECT id FROM claims WHERE subject_id IN (SELECT id FROM products WHERE id IN ('p-pc-rapid-prep', 'p-dash-safe-slice') OR slug IN ('pampered-chef-rapid-prep-mandoline', 'dash-safe-slice-mandoline')) OR subject_id IN (SELECT id FROM components WHERE product_id IN (SELECT id FROM products WHERE id IN ('p-pc-rapid-prep', 'p-dash-safe-slice') OR slug IN ('pampered-chef-rapid-prep-mandoline', 'dash-safe-slice-mandoline'))));
DELETE FROM claims WHERE subject_id IN (SELECT id FROM products WHERE id IN ('p-pc-rapid-prep', 'p-dash-safe-slice') OR slug IN ('pampered-chef-rapid-prep-mandoline', 'dash-safe-slice-mandoline')) OR subject_id IN (SELECT id FROM components WHERE product_id IN (SELECT id FROM products WHERE id IN ('p-pc-rapid-prep', 'p-dash-safe-slice') OR slug IN ('pampered-chef-rapid-prep-mandoline', 'dash-safe-slice-mandoline')));
DELETE FROM components WHERE product_id IN (SELECT id FROM products WHERE id IN ('p-pc-rapid-prep', 'p-dash-safe-slice') OR slug IN ('pampered-chef-rapid-prep-mandoline', 'dash-safe-slice-mandoline'));
DELETE FROM product_identifiers WHERE product_id IN (SELECT id FROM products WHERE id IN ('p-pc-rapid-prep', 'p-dash-safe-slice') OR slug IN ('pampered-chef-rapid-prep-mandoline', 'dash-safe-slice-mandoline'))
   OR (kind = 'url' AND value IN ('https://pamperedchef.com/shop/Kitchen+Tools/Food+Prep/Rapid-Prep+Mandoline/100351', 'https://bydash.com/products/safe-slice-mandoline'))
   OR (kind = 'brand_model' AND value IN ('pampered chef|100351', 'dash|safe slice'));
DELETE FROM products WHERE id IN ('p-pc-rapid-prep', 'p-dash-safe-slice') OR slug IN ('pampered-chef-rapid-prep-mandoline', 'dash-safe-slice-mandoline');

INSERT INTO products (id, slug, brand, model, name, category, platform, product_type) VALUES
  ('p-pc-rapid-prep', 'pampered-chef-rapid-prep-mandoline', 'Pampered Chef', '100351', 'Rapid-Prep Mandoline', 'kitchen-tools', NULL, 'mandoline slicer'),
  ('p-dash-safe-slice', 'dash-safe-slice-mandoline', 'Dash', 'Safe Slice', 'Safe Slice Mandoline', 'kitchen-tools', NULL, 'mandoline slicer');

INSERT INTO product_identifiers (product_id, kind, value) VALUES
  ('p-pc-rapid-prep', 'url', 'https://pamperedchef.com/shop/Kitchen+Tools/Food+Prep/Rapid-Prep+Mandoline/100351'),
  ('p-pc-rapid-prep', 'brand_model', 'pampered chef|100351'),
  ('p-dash-safe-slice', 'url', 'https://bydash.com/products/safe-slice-mandoline'),
  ('p-dash-safe-slice', 'brand_model', 'dash|safe slice');

INSERT INTO sources (id, url, source_type, title, publisher, retrieved_at) VALUES
  ('s-pc', 'https://www.pamperedchef.com/shop/Kitchen+Tools/Food+Prep/Rapid-Prep+Mandoline/100351', 'manufacturer_spec', 'Rapid-Prep Mandoline', 'Pampered Chef', '2026-12-16'),
  ('s-dash', 'https://bydash.com/products/safe-slice-mandoline', 'manufacturer_spec', 'Safe Slice Mandoline', 'Dash', '2026-12-16'),
  ('s-estimate', 'https://github.com/CLocs/right-label/blob/main/api/seed/mandolines.sql', 'editor_estimate', 'Editor estimate of each part''s share of the build', 'Right Label', '2026-12-16')
ON CONFLICT (id) DO UPDATE SET url = excluded.url, source_type = excluded.source_type, title = excluded.title,
  publisher = excluded.publisher, retrieved_at = excluded.retrieved_at;

INSERT INTO components (id, product_id, name, weight, sort) VALUES
  ('c-pc-blade', 'p-pc-rapid-prep', 'Blade assembly', 25, 1),
  ('c-pc-thick', 'p-pc-rapid-prep', 'Thickness control', 15, 2),
  ('c-pc-cuts', 'p-pc-rapid-prep', 'Cut styles', 15, 3),
  ('c-pc-pusher', 'p-pc-rapid-prep', 'Pusher / Chute', 15, 4),
  ('c-pc-catch', 'p-pc-rapid-prep', 'Catch container', 10, 5),
  ('c-pc-frame', 'p-pc-rapid-prep', 'Frame / Folding', 10, 6),
  ('c-pc-warranty', 'p-pc-rapid-prep', 'Warranty', 10, 7),
  ('c-dash-blade', 'p-dash-safe-slice', 'Blade assembly', 25, 1),
  ('c-dash-thick', 'p-dash-safe-slice', 'Thickness control', 15, 2),
  ('c-dash-cuts', 'p-dash-safe-slice', 'Cut styles', 15, 3),
  ('c-dash-pusher', 'p-dash-safe-slice', 'Pusher / Chute', 15, 4),
  ('c-dash-catch', 'p-dash-safe-slice', 'Catch container', 10, 5),
  ('c-dash-frame', 'p-dash-safe-slice', 'Frame / Folding', 10, 6),
  ('c-dash-warranty', 'p-dash-safe-slice', 'Warranty', 10, 7);

INSERT INTO claims (id, subject_kind, subject_id, attribute, value, unit, status) VALUES
  ('cl-pc-price', 'product', 'p-pc-rapid-prep', 'price', '79', 'USD', 'published'),
  ('cl-pc-thick', 'product', 'p-pc-rapid-prep', 'thickness_range', '1–8 mm, 8 settings', NULL, 'published'),
  ('cl-pc-size', 'product', 'p-pc-rapid-prep', 'size', '13 × 5 × 5¼ in', NULL, 'published'),
  ('cl-pc-warranty', 'product', 'p-pc-rapid-prep', 'warranty', '3 years', NULL, 'published'),
  ('cl-pc-made', 'product', 'p-pc-rapid-prep', 'made_in', 'China', NULL, 'published'),
  ('cl-dash-price', 'product', 'p-dash-safe-slice', 'price', '49.99', 'USD', 'published'),
  ('cl-dash-thick', 'product', 'p-dash-safe-slice', 'thickness_range', '1–8 mm, "30+ combos"', NULL, 'published'),
  ('cl-dash-size', 'product', 'p-dash-safe-slice', 'size', '14 × 4.7 × 11 in', NULL, 'published'),
  ('cl-dash-warranty', 'product', 'p-dash-safe-slice', 'warranty', '1 yr, 2 with registration', NULL, 'published'),
  ('cl-pc-blade-desc', 'component', 'c-pc-blade', 'description', 'Stainless-steel blade', NULL, 'published'),
  ('cl-pc-blade-w', 'component', 'c-pc-blade', 'weight', '25', '%', 'published'),
  ('cl-dash-blade-desc', 'component', 'c-dash-blade', 'description', 'Stainless-steel blades', NULL, 'published'),
  ('cl-dash-blade-w', 'component', 'c-dash-blade', 'weight', '25', '%', 'published'),
  ('cl-pc-thick-desc', 'component', 'c-pc-thick', 'description', '1–8 mm, 8 settings', NULL, 'published'),
  ('cl-pc-thick-w', 'component', 'c-pc-thick', 'weight', '15', '%', 'published'),
  ('cl-dash-thick-desc', 'component', 'c-dash-thick', 'description', '1–8 mm dial, 30+ combos', NULL, 'published'),
  ('cl-dash-thick-w', 'component', 'c-dash-thick', 'weight', '15', '%', 'published'),
  ('cl-pc-cuts-desc', 'component', 'c-pc-cuts', 'description', 'Slice, French fry, julienne', NULL, 'published'),
  ('cl-pc-cuts-w', 'component', 'c-pc-cuts', 'weight', '15', '%', 'published'),
  ('cl-dash-cuts-desc', 'component', 'c-dash-cuts', 'description', 'Slice, dice, julienne, matchsticks', NULL, 'published'),
  ('cl-dash-cuts-w', 'component', 'c-dash-cuts', 'weight', '15', '%', 'published'),
  ('cl-pc-pusher-desc', 'component', 'c-pc-pusher', 'description', 'Food pusher and food chute', NULL, 'published'),
  ('cl-pc-pusher-w', 'component', 'c-pc-pusher', 'weight', '15', '%', 'published'),
  ('cl-dash-pusher-desc', 'component', 'c-dash-pusher', 'description', 'Ingredient pusher', NULL, 'published'),
  ('cl-dash-pusher-w', 'component', 'c-dash-pusher', 'weight', '15', '%', 'published'),
  ('cl-pc-catch-desc', 'component', 'c-pc-catch', 'description', 'Food catch tray', NULL, 'published'),
  ('cl-pc-catch-w', 'component', 'c-pc-catch', 'weight', '10', '%', 'published'),
  ('cl-dash-catch-desc', 'component', 'c-dash-catch', 'description', 'Included container', NULL, 'published'),
  ('cl-dash-catch-w', 'component', 'c-dash-catch', 'weight', '10', '%', 'published'),
  ('cl-pc-frame-desc', 'component', 'c-pc-frame', 'description', 'Folds for storage', NULL, 'published'),
  ('cl-pc-frame-w', 'component', 'c-pc-frame', 'weight', '10', '%', 'published'),
  ('cl-dash-frame-desc', 'component', 'c-dash-frame', 'description', 'Collapsible', NULL, 'published'),
  ('cl-dash-frame-w', 'component', 'c-dash-frame', 'weight', '10', '%', 'published'),
  ('cl-pc-warranty-desc', 'component', 'c-pc-warranty', 'description', '3 years, noncommercial use', NULL, 'published'),
  ('cl-pc-warranty-w', 'component', 'c-pc-warranty', 'weight', '10', '%', 'published'),
  ('cl-dash-warranty-desc', 'component', 'c-dash-warranty', 'description', '1 year, 2 with registration', NULL, 'published'),
  ('cl-dash-warranty-w', 'component', 'c-dash-warranty', 'weight', '10', '%', 'published');

INSERT INTO citations (id, claim_id, source_id, quote, extracted_by, confidence) VALUES
  ('cl-pc-price-1', 'cl-pc-price', 's-pc', NULL, 'editor:claude', 0.7),
  ('cl-pc-thick-1', 'cl-pc-thick', 's-pc', 'Slice, French Fry cut, and Juliene cut with 8 thickness settings', 'editor:claude', 0.9),
  ('cl-pc-thick-2', 'cl-pc-thick', 's-pc', '1–8 mm = range of slice options', 'editor:claude', 0.9),
  ('cl-pc-size-1', 'cl-pc-size', 's-pc', '13" x 5" x 5¼" (33 cm x 13 cm x 14 cm)', 'editor:claude', 0.9),
  ('cl-pc-warranty-1', 'cl-pc-warranty', 's-pc', 'Three-year guarantee for noncommercial use.', 'editor:claude', 0.9),
  ('cl-pc-made-1', 'cl-pc-made', 's-pc', 'Made in China', 'editor:claude', 0.9),
  ('cl-dash-price-1', 'cl-dash-price', 's-dash', NULL, 'editor:claude', 0.7),
  ('cl-dash-thick-1', 'cl-dash-thick', 's-dash', 'Use the Thickness Dial to choose preferred level of thickness from 1-8 mm for 30+ slicing combos', 'editor:claude', 0.9),
  ('cl-dash-size-1', 'cl-dash-size', 's-dash', 'Dimensions: 14.0" x 4.7" x 11.0"', 'editor:claude', 0.9),
  ('cl-dash-warranty-1', 'cl-dash-warranty', 's-dash', '1-year manufacturer warranty, 2-year warranty available with registration to the Feel Good Rewards program', 'editor:claude', 0.9),
  ('cl-pc-blade-desc-1', 'cl-pc-blade-desc', 's-pc', 'Our mandoline’s stainless-steel blade cuts through tough veggies', 'editor:claude', 0.9),
  ('cl-pc-blade-w-1', 'cl-pc-blade-w', 's-estimate', NULL, 'editor:mockup', 0.2),
  ('cl-dash-blade-desc-1', 'cl-dash-blade-desc', 's-dash', 'the Ingredient Pusher feeds food for slicing to the stainless-steel blades', 'editor:claude', 0.9),
  ('cl-dash-blade-w-1', 'cl-dash-blade-w', 's-estimate', NULL, 'editor:mockup', 0.2),
  ('cl-pc-thick-desc-1', 'cl-pc-thick-desc', 's-pc', '1–8 mm = range of slice options', 'editor:claude', 0.9),
  ('cl-pc-thick-desc-2', 'cl-pc-thick-desc', 's-pc', 'Slice, French Fry cut, and Juliene cut with 8 thickness settings', 'editor:claude', 0.9),
  ('cl-pc-thick-w-1', 'cl-pc-thick-w', 's-estimate', NULL, 'editor:mockup', 0.2),
  ('cl-dash-thick-desc-1', 'cl-dash-thick-desc', 's-dash', 'Use the Thickness Dial to choose preferred level of thickness from 1-8 mm for 30+ slicing combos', 'editor:claude', 0.9),
  ('cl-dash-thick-desc-2', 'cl-dash-thick-desc', 's-dash', 'Use back dial to choose between 40 levels of thickness.', 'editor:claude', 0.9),
  ('cl-dash-thick-w-1', 'cl-dash-thick-w', 's-estimate', NULL, 'editor:mockup', 0.2),
  ('cl-pc-cuts-desc-1', 'cl-pc-cuts-desc', 's-pc', 'Slice, French Fry cut, and Juliene cut with 8 thickness settings', 'editor:claude', 0.9),
  ('cl-pc-cuts-desc-2', 'cl-pc-cuts-desc', 's-pc', 'Turn the top dial on the back of the board to the desired cut style.', 'editor:claude', 0.9),
  ('cl-pc-cuts-w-1', 'cl-pc-cuts-w', 's-estimate', NULL, 'editor:mockup', 0.2),
  ('cl-dash-cuts-desc-1', 'cl-dash-cuts-desc', 's-dash', 'Slice, dice, julienne, and cut matchsticks & shoestrings worry-free!', 'editor:claude', 0.9),
  ('cl-dash-cuts-w-1', 'cl-dash-cuts-w', 's-estimate', NULL, 'editor:mockup', 0.2),
  ('cl-pc-pusher-desc-1', 'cl-pc-pusher-desc', 's-pc', '5-piece set: Mandoline, food catch tray, food chute, food pusher, and Dual-Sided Cleaning Brush.', 'editor:claude', 0.9),
  ('cl-pc-pusher-desc-2', 'cl-pc-pusher-desc', 's-pc', 'Only operate with food chute in place.', 'editor:claude', 0.9),
  ('cl-pc-pusher-w-1', 'cl-pc-pusher-w', 's-estimate', NULL, 'editor:mockup', 0.2),
  ('cl-dash-pusher-desc-1', 'cl-dash-pusher-desc', 's-dash', 'the Ingredient Pusher feeds food for slicing to the stainless-steel blades', 'editor:claude', 0.9),
  ('cl-dash-pusher-w-1', 'cl-dash-pusher-w', 's-estimate', NULL, 'editor:mockup', 0.2),
  ('cl-pc-catch-desc-1', 'cl-pc-catch-desc', 's-pc', 'Food will collect in the food bin.', 'editor:claude', 0.9),
  ('cl-pc-catch-w-1', 'cl-pc-catch-w', 's-estimate', NULL, 'editor:mockup', 0.2),
  ('cl-dash-catch-desc-1', 'cl-dash-catch-desc', 's-dash', 'Included Container catches sliced food to keep counters tidy', 'editor:claude', 0.9),
  ('cl-dash-catch-w-1', 'cl-dash-catch-w', 's-estimate', NULL, 'editor:mockup', 0.2),
  ('cl-pc-frame-desc-1', 'cl-pc-frame-desc', 's-pc', 'Folds for easy storage', 'editor:claude', 0.9),
  ('cl-pc-frame-w-1', 'cl-pc-frame-w', 's-estimate', NULL, 'editor:mockup', 0.2),
  ('cl-dash-frame-desc-1', 'cl-dash-frame-desc', 's-dash', 'Collapsible design for compact & easy storage', 'editor:claude', 0.9),
  ('cl-dash-frame-w-1', 'cl-dash-frame-w', 's-estimate', NULL, 'editor:mockup', 0.2),
  ('cl-pc-warranty-desc-1', 'cl-pc-warranty-desc', 's-pc', 'Three-year guarantee for noncommercial use.', 'editor:claude', 0.9),
  ('cl-pc-warranty-w-1', 'cl-pc-warranty-w', 's-estimate', NULL, 'editor:mockup', 0.2),
  ('cl-dash-warranty-desc-1', 'cl-dash-warranty-desc', 's-dash', '1-year manufacturer warranty, 2-year warranty available with registration to the Feel Good Rewards program', 'editor:claude', 0.9),
  ('cl-dash-warranty-w-1', 'cl-dash-warranty-w', 's-estimate', NULL, 'editor:mockup', 0.2);

INSERT INTO twin_links (id, subject_kind, a_id, b_id, relation, summary, same_note, different_note) VALUES
  ('t-mandolines', 'product', 'p-pc-rapid-prep', 'p-dash-safe-slice', 'unverified', 'upright mandoline, maker not identified', 'On paper these look alike: same thickness range, a pusher that keeps hands off the blade, a catch container, and both fold away. No source we found shows they come from the same factory, so this pair is a lead to check, not a verdict.', NULL),
  ('t-mandoline-blade', 'component', 'c-pc-blade', 'c-dash-blade', 'unverified', 'Stainless-steel blade (both)', 'Both makers describe a stainless-steel blade that food is pushed onto.', 'No part number, teardown or filing found that shows whether the blade is the same part.'),
  ('t-mandoline-thick', 'component', 'c-pc-thick', 'c-dash-thick', 'unverified', '1–8 mm dial (both)', 'Both list a 1–8 mm thickness range set with a dial.', 'Pampered Chef lists 8 settings. Dash says "30+ slicing combos" and elsewhere "40 levels of thickness", so its steps differ or its page is inconsistent.'),
  ('t-mandoline-cuts', 'component', 'c-pc-cuts', 'c-dash-cuts', 'unverified', 'Slice · julienne · fries / dice', 'Both slice and julienne.', 'Pampered Chef lists a French fry cut set with a cut-style dial. Dash lists dice, matchsticks and shoestrings.'),
  ('t-mandoline-pusher', 'component', 'c-pc-pusher', 'c-dash-pusher', 'unverified', 'Food pusher + chute', 'Both feed food with a pusher so hands stay away from the blade.', 'Pampered Chef also lists a separate food chute; Dash names only an "Ingredient Pusher".'),
  ('t-mandoline-catch', 'component', 'c-pc-catch', 'c-dash-catch', 'unverified', 'Food catch tray / container', 'Both include a container that catches sliced food.', 'Not enough detail to compare size or fit.'),
  ('t-mandoline-frame', 'component', 'c-pc-frame', 'c-dash-frame', 'unverified', '13 × 5 × 5¼ in vs 14 × 4.7 × 11 in', 'Both fold or collapse for storage.', 'Listed dimensions differ, which may mean different housings or that one is measured folded.'),
  ('t-mandoline-warranty', 'component', 'c-pc-warranty', 'c-dash-warranty', 'unique', '3 yr vs 1 yr (2 with registration)', 'Both are covered for home use.', 'Pampered Chef: three years, noncommercial use. Dash: one year, two with registration.');
