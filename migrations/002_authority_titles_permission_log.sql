-- Authority titles and append-only permission log. Additive and idempotent; existing player data is untouched.
CREATE TABLE IF NOT EXISTS architect_titles (
  jid TEXT NOT NULL,
  system TEXT NOT NULL,
  entity TEXT NOT NULL DEFAULT '',
  granted_by TEXT NOT NULL,
  granted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (jid, system)
);
CREATE TABLE IF NOT EXISTS architect_permission_log (
  id TEXT PRIMARY KEY,
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  target TEXT,
  system TEXT,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
INSERT INTO architect_migrations(name) VALUES ('002_authority_titles_permission_log') ON CONFLICT DO NOTHING;
