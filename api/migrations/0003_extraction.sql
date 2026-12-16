-- Paste-a-link extraction (src/research.ts).
-- link_requests gains the states of an extraction run and a retry count. Nothing references
-- link_requests, so it is rebuilt in place to widen the status check.
--   queued      waiting for a run (new paste, or a retry after a failure)
--   extracting  a run has started; started_at says when, so a stuck run can be picked up again
--   resolved    a product was saved; product_id points to it
--   failed      the last run failed; last_error says why. A repeat paste queues it again while attempts < 3
--   unsupported a retailer listing (Amazon, Best Buy, Walmart): we keep the product ID and never fetch the page

CREATE TABLE link_requests_new (
  id              TEXT PRIMARY KEY,
  url             TEXT NOT NULL,
  retailer        TEXT NOT NULL,
  id_kind         TEXT,
  id_value        TEXT,
  product_id      TEXT REFERENCES products (id),
  status          TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'extracting', 'resolved', 'failed', 'unsupported')),
  paste_count     INTEGER NOT NULL DEFAULT 1,
  attempts        INTEGER NOT NULL DEFAULT 0,
  last_error      TEXT,
  started_at      TEXT,
  finished_at     TEXT,
  first_pasted_at TEXT NOT NULL DEFAULT (datetime('now')),
  last_pasted_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT INTO link_requests_new (id, url, retailer, id_kind, id_value, product_id, status, paste_count, first_pasted_at, last_pasted_at)
  SELECT id, url, retailer, id_kind, id_value, product_id,
         CASE WHEN status = 'queued' AND id_kind <> 'url' THEN 'unsupported' ELSE status END,
         paste_count, first_pasted_at, last_pasted_at
    FROM link_requests;

DROP TABLE link_requests;
ALTER TABLE link_requests_new RENAME TO link_requests;
CREATE UNIQUE INDEX link_requests_key ON link_requests (retailer, id_kind, id_value);
CREATE INDEX link_requests_queue ON link_requests (status, paste_count DESC);

-- Values the model proposed that could not be checked against the page: no quote, or a quote
-- that is not on the page, or a number that is not in its quote. The claim is saved as a draft
-- (never shown, never high confidence) until an editor confirms or rejects it here.
CREATE TABLE review_queue (
  id              TEXT PRIMARY KEY,
  claim_id        TEXT NOT NULL REFERENCES claims (id) ON DELETE CASCADE,
  source_id       TEXT NOT NULL REFERENCES sources (id),
  reason          TEXT NOT NULL CHECK (reason IN ('no_quote', 'quote_not_on_page', 'value_not_in_quote')),
  proposed_quote  TEXT,
  status          TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'confirmed', 'rejected')),
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  resolved_at     TEXT
);
CREATE INDEX review_queue_open ON review_queue (status, created_at);
