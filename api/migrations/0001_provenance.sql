-- Right Label provenance schema (D1 / SQLite).
-- Rule: a claim is shown publicly only when status = 'published' AND it has
-- at least one citation. The API enforces this in src/db.ts.

CREATE TABLE products (
  id          TEXT PRIMARY KEY,
  slug        TEXT NOT NULL UNIQUE,
  brand       TEXT NOT NULL,
  model       TEXT NOT NULL,
  name        TEXT NOT NULL,
  category    TEXT NOT NULL,            -- e.g. 'kitchen-tools', 'cars'
  platform    TEXT,                     -- shared platform or OEM, when known
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX products_category ON products (category);

-- Cache keys for paste-a-link: any of these resolves to one product.
CREATE TABLE product_identifiers (
  product_id  TEXT NOT NULL REFERENCES products (id) ON DELETE CASCADE,
  kind        TEXT NOT NULL CHECK (kind IN ('asin', 'bestbuy_sku', 'walmart_id', 'gtin', 'vin', 'brand_model', 'url')),
  value       TEXT NOT NULL,
  PRIMARY KEY (kind, value)
);
CREATE INDEX product_identifiers_product ON product_identifiers (product_id);

CREATE TABLE components (
  id               TEXT PRIMARY KEY,
  product_id       TEXT NOT NULL REFERENCES products (id) ON DELETE CASCADE,
  name             TEXT NOT NULL,       -- from the category's part taxonomy
  oem_part_number  TEXT,
  weight           REAL,                -- share of the build, 0-100 (an estimate until cited)
  sort             INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX components_product ON components (product_id);

CREATE TABLE sources (
  id            TEXT PRIMARY KEY,
  url           TEXT NOT NULL,
  source_type   TEXT NOT NULL CHECK (source_type IN (
                  'regulatory_filing', 'manufacturer_spec', 'teardown_or_test',
                  'owner_report_verified', 'retailer_listing', 'owner_report_unverified',
                  'llm_inference', 'editor_estimate')),
  title         TEXT,
  publisher     TEXT,
  retrieved_at  TEXT NOT NULL DEFAULT (datetime('now')),
  content_hash  TEXT,                   -- sha-256 of the fetched page, to detect changes
  archive_url   TEXT                    -- snapshot (Wayback or R2) against link rot
);
CREATE UNIQUE INDEX sources_url_hash ON sources (url, content_hash);

CREATE TABLE claims (
  id            TEXT PRIMARY KEY,
  subject_kind  TEXT NOT NULL CHECK (subject_kind IN ('product', 'component')),
  subject_id    TEXT NOT NULL,
  attribute     TEXT NOT NULL,          -- e.g. 'blade_material', 'maker', 'same', 'different'
  value         TEXT NOT NULL,
  unit          TEXT,
  status        TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'disputed', 'retracted')),
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX claims_subject ON claims (subject_kind, subject_id);

CREATE TABLE citations (
  id            TEXT PRIMARY KEY,
  claim_id      TEXT NOT NULL REFERENCES claims (id) ON DELETE CASCADE,
  source_id     TEXT NOT NULL REFERENCES sources (id),
  quote         TEXT,                   -- exact supporting text; required for LLM extraction
  locator       TEXT,                   -- page, section or timestamp
  extracted_by  TEXT NOT NULL,          -- 'editor:<name>', 'owner:<id>' or 'model:<model id>'
  confidence    REAL NOT NULL CHECK (confidence >= 0 AND confidence <= 1),
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX citations_claim ON citations (claim_id);

CREATE TABLE verifications (
  id          TEXT PRIMARY KEY,
  claim_id    TEXT NOT NULL REFERENCES claims (id) ON DELETE CASCADE,
  verifier    TEXT NOT NULL,            -- 'editor:<name>', 'owner:<id>' or 'auto:<check>'
  method      TEXT NOT NULL,            -- e.g. 'photo_of_part', 'second_source', 'cross_check'
  verdict     TEXT NOT NULL CHECK (verdict IN ('confirmed', 'disputed', 'rejected')),
  note        TEXT,
  checked_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX verifications_claim ON verifications (claim_id);

CREATE TABLE twin_links (
  id            TEXT PRIMARY KEY,
  subject_kind  TEXT NOT NULL CHECK (subject_kind IN ('product', 'component')),
  a_id          TEXT NOT NULL,
  b_id          TEXT NOT NULL,
  relation      TEXT NOT NULL CHECK (relation IN ('identical', 'tuned', 'unique')),
  claim_id      TEXT REFERENCES claims (id),   -- the claim that backs this link
  UNIQUE (subject_kind, a_id, b_id)
);

-- Every paste is recorded; unresolved ones form the research queue, ordered by demand.
CREATE TABLE link_requests (
  id              TEXT PRIMARY KEY,
  url             TEXT NOT NULL,
  retailer        TEXT NOT NULL,
  id_kind         TEXT,
  id_value        TEXT,
  product_id      TEXT REFERENCES products (id),
  status          TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'resolved', 'failed')),
  paste_count     INTEGER NOT NULL DEFAULT 1,
  first_pasted_at TEXT NOT NULL DEFAULT (datetime('now')),
  last_pasted_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE UNIQUE INDEX link_requests_key ON link_requests (retailer, id_kind, id_value);
CREATE INDEX link_requests_queue ON link_requests (status, paste_count DESC);
