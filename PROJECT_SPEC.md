# PROJECT_SPEC.md

## Overview
**Signalboard** (`client-analytics-portal`) is a multi-tenant marketing performance reporting portal MVP for agencies and consulting teams. All seeded data and demo accounts are synthetic.

## Scope & Implemented Features
1. **Multi-tenant workspace & RBAC**:
   - Roles: `admin` (can view/switch all workspaces, create workspaces, reset client passwords) and `client` (strictly scoped to `users.tenant_id`).
   - Auth: Email/password (`bcryptjs` cost 12) + `HS256` JWT in `httpOnly`, `sameSite=lax` cookie (`portal_session`, 7d expiry).
2. **Interactive Dashboards & Pages**:
   - `/dashboard`: 10 KPI cards with previous-period % comparison, daily Revenue & Spend trend chart, Channel performance bar chart, Channel snapshot table, Funnel insight card (`Impressions -> Clicks -> Conversions`), and date/channel/campaign filters.
   - `/campaigns`: Campaign-level performance table with spend, revenue, ROAS, clicks, conversions, and CPA.
   - `/reports`: Filtered scope summary and one-click CSV (`/api/export/csv`) and Chromium PDF (`/api/export/pdf`) downloads.
   - `/settings`: White-label branding (`name`, `primary_color`, `logo_url`) and sign out.
   - `/clients` (admin-only): Workspace list, workspace switcher, client password reset, and workspace creation.
3. **KPI Formulas** (`src/lib/analytics.ts`, computed from summed `daily_metrics` with zero-division guards):
   - `ROAS = revenue / spend` (0 if `spend === 0`)
   - `CPA = spend / conversions` (0 if `conversions === 0`)
   - `CTR = (clicks / impressions) * 100` (0 if `impressions === 0`)
   - `CPC = spend / clicks` (0 if `clicks === 0`)
   - `Click -> conversion = (conversions / clicks) * 100` (0 if `clicks === 0`)
4. **ETL Import Endpoint**:
   - `POST /api/import` authenticated via `x-api-key: <IMPORT_API_KEY>`, upserting `daily_metrics` on `(tenant_id, campaign_id, date)`.

## Data Model (`db/001_init.sql`)
- `tenants (id, name, slug, logo_url, primary_color, created_at)`
- `users (id, tenant_id, email, name, password_hash, role, created_at)`
- `campaigns (id, tenant_id, name, channel, status)`
- `daily_metrics (id, tenant_id, campaign_id, date, spend, revenue, impressions, clicks, conversions)`

## Known Limitations & Licensing
- Synthetic data only; live ad-platform connectors (Google, Meta, LinkedIn) and external warehouse sync are deferred to separate projects.
- Single static `IMPORT_API_KEY` and process-local rate limits; no MFA or self-service password reset.
- Deployment uses bounded persistent JSON logs, a database-backed health endpoint, admin diagnostic export, and a verification script.
- Package is private. No open-source license has been selected; owner approval is required before choosing one.
