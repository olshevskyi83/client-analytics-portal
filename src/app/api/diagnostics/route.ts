import { NextRequest, NextResponse } from 'next/server';
import { currentUser } from '@/lib/auth';
import { pool } from '@/lib/db';
import { appVersion, gitCommit, log, withApiLogging } from '@/lib/logger';
export const dynamic = 'force-dynamic';
export const GET = withApiLogging(async (_req: NextRequest) => {
  const user = await currentUser();
  if (!user || user.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  let database: 'healthy' | 'unhealthy' = 'healthy';
  try { await pool.query('SELECT 1'); } catch { database = 'unhealthy'; }
  const report = { generated_at: new Date().toISOString(), application: 'client-analytics-portal',
    version: appVersion, git_commit: gitCommit, database, log_storage: process.env.LOG_DIR ? 'configured' : 'local',
    retention_days: Number(process.env.LOG_RETENTION_DAYS || 180) };
  log('info', 'diagnostics.export', { database });
  return NextResponse.json(report, { status: database === 'healthy' ? 200 : 503,
    headers: { 'Content-Disposition': 'attachment; filename="diagnostic-report.json"', 'Cache-Control': 'no-store' } });
});
