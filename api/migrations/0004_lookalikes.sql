-- Roadmap step 2: find products that look alike (src/match.ts, src/lookalike.ts).
--
-- After a pasted product is read, a search job asks Claude, with web search, for the maker pages
-- of close matches in the same category. Each page it finds is queued as a link_request like a
-- paste, so the step 1 reader fetches it and checks every quote. The ranking then compares only
-- quoted, published specs and parts, and stores each pair in lookalikes.

-- What kind of product this is, in a few words ("mandoline slicer"), so a slicer is never
-- ranked against a whisk from the same category.
ALTER TABLE products ADD COLUMN product_type TEXT;
UPDATE products SET product_type = 'mandoline slicer' WHERE product_type IS NULL AND lower(name) LIKE '%mandolin%';

-- Who asked for a page: a buyer's paste, or a look-alike search for another product.
-- Only pastes start a search, so a search never fans out into more searches.
ALTER TABLE link_requests ADD COLUMN origin TEXT NOT NULL DEFAULT 'paste' CHECK (origin IN ('paste', 'search'));

-- One search per product. Same states and retry rules as link_requests.
CREATE TABLE match_searches (
  id           TEXT PRIMARY KEY,
  product_id   TEXT NOT NULL UNIQUE REFERENCES products (id) ON DELETE CASCADE,
  status       TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'searching', 'done', 'failed')),
  attempts     INTEGER NOT NULL DEFAULT 0,
  last_error   TEXT,
  found        INTEGER NOT NULL DEFAULT 0,   -- candidate pages queued for reading
  created_at   TEXT NOT NULL DEFAULT (datetime('now')),
  started_at   TEXT,
  finished_at  TEXT
);
CREATE INDEX match_searches_queue ON match_searches (status, created_at);

-- Pages a search proposed. The model's reason is kept for editors and never shown as a fact.
CREATE TABLE match_candidates (
  search_id        TEXT NOT NULL REFERENCES match_searches (id) ON DELETE CASCADE,
  url              TEXT NOT NULL,
  link_request_id  TEXT REFERENCES link_requests (id),
  reason           TEXT,
  PRIMARY KEY (search_id, url)
);

-- The ranking, one row per direction so a product's list is one indexed read. detail holds the
-- shared and differing items with both quotes, as computed at computed_at.
CREATE TABLE lookalikes (
  a_id         TEXT NOT NULL REFERENCES products (id) ON DELETE CASCADE,
  b_id         TEXT NOT NULL REFERENCES products (id) ON DELETE CASCADE,
  score        REAL NOT NULL,
  shared       INTEGER NOT NULL,
  compared     INTEGER NOT NULL,
  detail       TEXT NOT NULL,
  computed_at  TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (a_id, b_id)
);
CREATE INDEX lookalikes_rank ON lookalikes (a_id, score DESC);
