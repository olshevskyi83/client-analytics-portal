import { NextRequest, NextResponse } from 'next/server';
import { compare } from 'bcryptjs';
import { query } from '@/lib/db';
import { makeSession, type User } from '@/lib/auth';
import { sameOrigin } from '@/lib/security';
import { accountBucket, rateLimit } from '@/lib/rate-limit';
import { log, withApiLogging } from '@/lib/logger';

export const POST = withApiLogging(async (req: NextRequest) => {
  if (!sameOrigin(req)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const globalLimit = rateLimit('login-global', 100, 60_000);
  if (globalLimit) { log('warn', 'authentication.rate_limited', { scope: 'global' }); return globalLimit; }
  let body: Record<string, unknown>;
  try { body = await req.json(); }
  catch { return NextResponse.json({ error: 'Bad request' }, { status: 400 }); }
  const email = String(body.email || '').trim().toLowerCase(), password = String(body.password || '');
  if (email.length > 254 || password.length > 1024) return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
  const accountLimit = rateLimit(accountBucket(email), 8, 15 * 60_000, false);
  if (accountLimit) { log('warn', 'authentication.rate_limited', { scope: 'account' }); return accountLimit; }
  const rows = await query<User & { password_hash: string }>('SELECT id,email,name,role,tenant_id,password_hash FROM users WHERE email=$1', [email]);
  if (!rows[0] || !(await compare(password, rows[0].password_hash))) {
    rateLimit(accountBucket(email), 8, 15 * 60_000);
    log('warn', 'authentication.failure', { reason: 'invalid_credentials' });
    return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
  }
  const response = NextResponse.json({ ok: true, role: rows[0].role });
  response.cookies.set('portal_session', await makeSession(rows[0]), {
    httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 7 * 86400
  });
  log('info', 'authentication.success', { role: rows[0].role });
  return response;
});
