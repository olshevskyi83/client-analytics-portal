import { createHash, timingSafeEqual } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { rateLimit } from '@/lib/rate-limit';
import { log, withApiLogging } from '@/lib/logger';

function validKey(provided: string | null) {
  const expected = process.env.IMPORT_API_KEY;
  if (!expected || !provided) return false;
  const digest = (value: string) => createHash('sha256').update(value).digest();
  return timingSafeEqual(digest(provided), digest(expected));
}
export const POST = withApiLogging(async (req: NextRequest) => {
  const globalLimit = rateLimit('import-global', 120, 60_000);
  if (globalLimit) { log('warn', 'etl.rate_limited', { scope: 'global' }); return globalLimit; }
  if (!validKey(req.headers.get('x-api-key'))) {
    const invalidLimit = rateLimit('import-invalid-key:' + createHash('sha256').update(req.headers.get('x-api-key') || '').digest('hex'), 20, 60_000);
    log('warn', 'etl.authentication_failure');
    return invalidLimit || NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  let body: Record<string, unknown>;
  try { body = await req.json(); }
  catch { return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 }); }
  const { tenantSlug, campaign, channel, date, spend, revenue, impressions, clicks, conversions } = body;
  if (!/^[-a-z0-9]+$/.test(String(tenantSlug || '')) || typeof campaign !== 'string' || !campaign ||
      !['Google Ads', 'Meta Ads', 'LinkedIn Ads'].includes(String(channel)) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(String(date || '')) ||
      [spend, revenue].some(x => typeof x !== 'number' || !Number.isFinite(x) || x < 0) ||
      [impressions, clicks, conversions].some(x => typeof x !== 'number' || !Number.isInteger(x) || x < 0)) {
    return NextResponse.json({ error: 'Invalid fields' }, { status: 400 });
  }
  const tenants = await query<{ id: number }>('SELECT id FROM tenants WHERE slug=$1', [tenantSlug]);
  if (!tenants[0]) return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });
  let campaigns = await query<{ id: number }>('SELECT id FROM campaigns WHERE tenant_id=$1 AND name=$2 AND channel=$3', [tenants[0].id, campaign, channel]);
  if (!campaigns[0]) campaigns = await query<{ id: number }>('INSERT INTO campaigns(tenant_id,name,channel) VALUES($1,$2,$3) RETURNING id', [tenants[0].id, campaign, channel]);
  await query('INSERT INTO daily_metrics(tenant_id,campaign_id,date,spend,revenue,impressions,clicks,conversions) VALUES($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT(tenant_id,campaign_id,date) DO UPDATE SET spend=EXCLUDED.spend,revenue=EXCLUDED.revenue,impressions=EXCLUDED.impressions,clicks=EXCLUDED.clicks,conversions=EXCLUDED.conversions', [tenants[0].id, campaigns[0].id, date, spend, revenue, impressions, clicks, conversions]);
  log('info', 'etl.import_completed', { imported_records: 1 });
  return NextResponse.json({ ok: true, campaignId: campaigns[0].id });
});
