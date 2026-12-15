-- Kitchen tools seed: the mandoline pair from web/src/data/comparisons.js.
-- Specs cite the makers' product pages. Component weights are editor estimates.
-- Quotes are left empty: the mockup recorded the pages, not the exact sentences.

INSERT INTO products (id, slug, brand, model, name, category, platform) VALUES
  ('p-pc-rapid-prep', 'pampered-chef-rapid-prep-mandoline', 'Pampered Chef', '100351', 'Rapid-Prep Mandoline', 'kitchen-tools', NULL),
  ('p-dash-safe-slice', 'dash-safe-slice-mandoline', 'Dash', 'Safe Slice', 'Safe Slice Mandoline', 'kitchen-tools', NULL);

INSERT INTO product_identifiers (product_id, kind, value) VALUES
  ('p-pc-rapid-prep', 'url', 'https://pamperedchef.com/shop/Kitchen+Tools/Food+Prep/Rapid-Prep+Mandoline/100351'),
  ('p-pc-rapid-prep', 'brand_model', 'pampered chef|100351'),
  ('p-dash-safe-slice', 'url', 'https://bydash.com/products/safe-slice-mandoline'),
  ('p-dash-safe-slice', 'brand_model', 'dash|safe slice');

INSERT INTO sources (id, url, source_type, title, publisher) VALUES
  ('s-pc', 'https://www.pamperedchef.com/shop/Kitchen+Tools/Food+Prep/Rapid-Prep+Mandoline/100351', 'manufacturer_spec', 'Rapid-Prep Mandoline', 'Pampered Chef'),
  ('s-dash', 'https://bydash.com/products/safe-slice-mandoline', 'manufacturer_spec', 'Safe Slice Mandoline', 'Dash'),
  ('s-estimate', 'https://github.com/CLocs/right-label/blob/main/web/src/data/comparisons.js', 'editor_estimate', 'Mockup component weights', 'Right Label');

INSERT INTO components (id, product_id, name, weight, sort) VALUES
  ('c-pc-blade', 'p-pc-rapid-prep', 'Blade assembly', 25, 1),
  ('c-pc-thick', 'p-pc-rapid-prep', 'Thickness control', 15, 2),
  ('c-dash-blade', 'p-dash-safe-slice', 'Blade assembly', 25, 1),
  ('c-dash-thick', 'p-dash-safe-slice', 'Thickness control', 15, 2);

INSERT INTO claims (id, subject_kind, subject_id, attribute, value, unit, status) VALUES
  ('cl-pc-thick', 'product', 'p-pc-rapid-prep', 'thickness_range', '1–8, 8 settings', 'mm', 'published'),
  ('cl-pc-warranty', 'product', 'p-pc-rapid-prep', 'warranty', '3', 'years', 'published'),
  ('cl-pc-made', 'product', 'p-pc-rapid-prep', 'made_in', 'China', NULL, 'published'),
  ('cl-dash-thick', 'product', 'p-dash-safe-slice', 'thickness_range', '1–8, "30+ combos"', 'mm', 'published'),
  ('cl-dash-warranty', 'product', 'p-dash-safe-slice', 'warranty', '1 (2 with registration)', 'years', 'published'),
  ('cl-pc-blade-w', 'component', 'c-pc-blade', 'weight', '25', '%', 'published'),
  ('cl-dash-blade-w', 'component', 'c-dash-blade', 'weight', '25', '%', 'published');

INSERT INTO citations (id, claim_id, source_id, extracted_by, confidence) VALUES
  ('ci-1', 'cl-pc-thick', 's-pc', 'editor:mockup', 0.8),
  ('ci-2', 'cl-pc-warranty', 's-pc', 'editor:mockup', 0.8),
  ('ci-3', 'cl-pc-made', 's-pc', 'editor:mockup', 0.8),
  ('ci-4', 'cl-dash-thick', 's-dash', 'editor:mockup', 0.8),
  ('ci-5', 'cl-dash-warranty', 's-dash', 'editor:mockup', 0.8),
  ('ci-6', 'cl-pc-blade-w', 's-estimate', 'editor:mockup', 0.2),
  ('ci-7', 'cl-dash-blade-w', 's-estimate', 'editor:mockup', 0.2);
