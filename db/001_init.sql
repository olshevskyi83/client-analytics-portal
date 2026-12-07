CREATE TABLE IF NOT EXISTS tenants (
  id SERIAL PRIMARY KEY, name TEXT NOT NULL, slug TEXT NOT NULL UNIQUE,
  logo_url TEXT, primary_color TEXT NOT NULL DEFAULT '#0d9488', created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY, tenant_id INTEGER REFERENCES tenants(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE, name TEXT NOT NULL, password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin','client')), created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK ((role='admin' AND tenant_id IS NULL) OR (role='client' AND tenant_id IS NOT NULL))
);
CREATE TABLE IF NOT EXISTS campaigns (
  id SERIAL PRIMARY KEY, tenant_id INTEGER NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL, channel TEXT NOT NULL CHECK (channel IN ('Google Ads','Meta Ads','LinkedIn Ads')),
  status TEXT NOT NULL DEFAULT 'Active', UNIQUE(id, tenant_id)
);
CREATE TABLE IF NOT EXISTS daily_metrics (
  id BIGSERIAL PRIMARY KEY, tenant_id INTEGER NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  campaign_id INTEGER NOT NULL, date DATE NOT NULL,
  spend NUMERIC(12,2) NOT NULL CHECK(spend>=0), revenue NUMERIC(12,2) NOT NULL CHECK(revenue>=0),
  impressions INTEGER NOT NULL CHECK(impressions>=0), clicks INTEGER NOT NULL CHECK(clicks>=0),
  conversions INTEGER NOT NULL CHECK(conversions>=0),
  UNIQUE(tenant_id,campaign_id,date), FOREIGN KEY(campaign_id,tenant_id) REFERENCES campaigns(id,tenant_id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS metrics_tenant_date_idx ON daily_metrics(tenant_id,date);
CREATE INDEX IF NOT EXISTS metrics_campaign_idx ON daily_metrics(campaign_id);
