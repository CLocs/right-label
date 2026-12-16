-- Twin links can now say "looks alike, unverified", and carry the editor's short notes
-- on what is the same and what differs. The notes summarise; the evidence stays in the
-- cited claims on each product and part.
-- Nothing references twin_links, so it is rebuilt in place to widen the relation check.

CREATE TABLE twin_links_new (
  id              TEXT PRIMARY KEY,
  subject_kind    TEXT NOT NULL CHECK (subject_kind IN ('product', 'component')),
  a_id            TEXT NOT NULL,
  b_id            TEXT NOT NULL,
  relation        TEXT NOT NULL CHECK (relation IN ('identical', 'tuned', 'unique', 'unverified')),
  claim_id        TEXT REFERENCES claims (id),   -- the claim that backs this link
  summary         TEXT,                          -- one line, e.g. 'Stainless-steel blade (both)'
  same_note       TEXT,
  different_note  TEXT,
  UNIQUE (subject_kind, a_id, b_id)
);

INSERT INTO twin_links_new (id, subject_kind, a_id, b_id, relation, claim_id)
  SELECT id, subject_kind, a_id, b_id, relation, claim_id FROM twin_links;

DROP TABLE twin_links;
ALTER TABLE twin_links_new RENAME TO twin_links;
CREATE INDEX twin_links_b ON twin_links (b_id);
