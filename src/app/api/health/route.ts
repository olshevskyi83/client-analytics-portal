import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { appVersion, gitCommit, log, withApiLogging } from '@/lib/logger';
export const dynamic = 'force-dynamic';
export const GET = withApiLogging(async (_req: NextRequest) => {
  const start = performance.now();
  try {
    await pool.query('SELECT 1');
    log('info', 'database.health_check', { status: 'healthy', duration_ms: Math.round(performance.now() - start) });
    return NextResponse.json({ status: 'healthy', database: 'healthy', version: appVersion, git_commit: gitCommit,
      timestamp: new Date().toISOString() }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    log('error', 'database.health_check', { status: 'unhealthy', duration_ms: Math.round(performance.now() - start) });
    return NextResponse.json({ status: 'unhealthy', database: 'unhealthy', version: appVersion, git_commit: gitCommit,
      timestamp: new Date().toISOString() }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
});
