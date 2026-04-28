-- ============================================================
-- Nexus ERP — Supabase Database Schema
-- Run this ONCE in your Supabase project → SQL Editor
-- ============================================================

-- ── Extensions ───────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ── Audit log ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS audit_log (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     TEXT,
  user_name   TEXT,
  action      TEXT        NOT NULL,
  module      TEXT,
  description TEXT,
  old_values  JSONB,
  new_values  JSONB,
  ip_address  TEXT,
  user_agent  TEXT,
  error       TEXT,
  hash        TEXT,
  readonly    BOOLEAN     DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_audit_log_user_id    ON audit_log (user_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_action     ON audit_log (action);
CREATE INDEX IF NOT EXISTS idx_audit_log_created_at ON audit_log (created_at DESC);

-- ── SaaS global state (single row) ───────────────────────────
CREATE TABLE IF NOT EXISTS erp_saas_state (
  id         INT         PRIMARY KEY DEFAULT 1,
  data       JSONB       NOT NULL DEFAULT '{}',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT single_row CHECK (id = 1)
);

-- ── Per-tenant ERP data ───────────────────────────────────────
CREATE TABLE IF NOT EXISTS erp_tenant_state (
  company_id  TEXT        PRIMARY KEY,
  data        JSONB       NOT NULL DEFAULT '{}',
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_tenant_updated ON erp_tenant_state (updated_at DESC);

-- ── Email log ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS erp_email_log (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id   TEXT        NOT NULL,
  date         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  direction    TEXT        NOT NULL,
  from_addr    TEXT        NOT NULL,
  to_addr      TEXT        NOT NULL,
  subject      TEXT        NOT NULL DEFAULT '',
  body         TEXT,
  related_type TEXT,
  related_id   TEXT,
  status       TEXT        NOT NULL DEFAULT 'delivered',
  created_by   TEXT        NOT NULL DEFAULT '',
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_email_log_company ON erp_email_log (company_id);
CREATE INDEX IF NOT EXISTS idx_email_log_date    ON erp_email_log (date DESC);

-- ── Token revocation ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS revoked_tokens (
  jti        TEXT        PRIMARY KEY,
  revoked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_revoked_tokens_expires ON revoked_tokens (expires_at);

-- ── Refresh tokens ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS refresh_tokens (
  jti        TEXT        PRIMARY KEY,
  user_id    TEXT        NOT NULL,
  email      TEXT        NOT NULL,
  company_id TEXT,
  issued_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  revoked    BOOLEAN     NOT NULL DEFAULT FALSE,
  user_agent TEXT,
  ip_address TEXT
);
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user    ON refresh_tokens (user_id);
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_expires ON refresh_tokens (expires_at);

-- ── Password reset tokens ─────────────────────────────────────
CREATE TABLE IF NOT EXISTS password_reset_tokens (
  token      TEXT        PRIMARY KEY,
  email      TEXT        NOT NULL,
  company_id TEXT,
  expires_at TIMESTAMPTZ NOT NULL,
  used       BOOLEAN     NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_prt_email   ON password_reset_tokens (email);
CREATE INDEX IF NOT EXISTS idx_prt_expires ON password_reset_tokens (expires_at);

-- ── Helper function: find user across all tenants ─────────────
CREATE OR REPLACE FUNCTION find_user_by_email(p_email TEXT)
RETURNS TABLE(company_id TEXT, user_obj JSONB)
LANGUAGE sql STABLE AS $$
  SELECT
    t.company_id,
    u.value AS user_obj
  FROM erp_tenant_state t,
       jsonb_array_elements(t.data->'users') AS u(value)
  WHERE u.value->>'email' = p_email
  LIMIT 1;
$$;

-- ── Cleanup job: auto-delete expired tokens (optional) ────────
-- Run this periodically or set up a pg_cron job in Supabase:
-- SELECT cron.schedule('cleanup-tokens', '0 * * * *',
--   'DELETE FROM revoked_tokens WHERE expires_at < NOW();
--    DELETE FROM password_reset_tokens WHERE expires_at < NOW();');

-- ── Row Level Security (disable for service role usage) ───────
-- The service role key bypasses RLS automatically.
-- If you want extra protection, enable RLS and add policies.
ALTER TABLE erp_saas_state   DISABLE ROW LEVEL SECURITY;
ALTER TABLE erp_tenant_state DISABLE ROW LEVEL SECURITY;
ALTER TABLE revoked_tokens   DISABLE ROW LEVEL SECURITY;
ALTER TABLE refresh_tokens   DISABLE ROW LEVEL SECURITY;
ALTER TABLE audit_log        DISABLE ROW LEVEL SECURITY;
ALTER TABLE erp_email_log    DISABLE ROW LEVEL SECURITY;
ALTER TABLE password_reset_tokens DISABLE ROW LEVEL SECURITY;
