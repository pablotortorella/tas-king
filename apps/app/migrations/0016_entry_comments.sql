-- Aclaraciones del movimiento: no modifican su revisión ni sus componentes financieros.
CREATE TABLE entry_comments (
  id TEXT PRIMARY KEY,
  ledger_id TEXT NOT NULL,
  entry_id TEXT NOT NULL,
  author_user_id TEXT NOT NULL REFERENCES users(id),
  body TEXT NOT NULL CHECK(length(trim(body)) BETWEEN 1 AND 1000),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (ledger_id, entry_id) REFERENCES ledger_entries(ledger_id, id)
);

CREATE INDEX entry_comments_by_entry ON entry_comments(ledger_id, entry_id, created_at);
