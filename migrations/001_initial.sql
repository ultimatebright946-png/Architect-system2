-- Architect System durable state, WhatsApp auth, and payment audit schema.
CREATE TABLE IF NOT EXISTS architect_state (
  id SMALLINT PRIMARY KEY CHECK (id = 1),
  data JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS architect_whatsapp_auth (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS architect_migrations (
  name TEXT PRIMARY KEY,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS architect_payments (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL,
  phone TEXT NOT NULL,
  amount BIGINT NOT NULL CHECK (amount > 0),
  reference TEXT NOT NULL UNIQUE,
  package TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending','verified','rejected')),
  created_at TIMESTAMPTZ NOT NULL,
  verified_at TIMESTAMPTZ,
  verified_by TEXT,
  credited_btg BIGINT NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS architect_payment_audit (
  id BIGSERIAL PRIMARY KEY,
  payment_id TEXT NOT NULL,
  reference TEXT NOT NULL,
  action TEXT NOT NULL,
  actor TEXT NOT NULL,
  amount BIGINT NOT NULL,
  credited_btg BIGINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
INSERT INTO architect_migrations(name) VALUES ('001_state_auth_payments') ON CONFLICT DO NOTHING;
