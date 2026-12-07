import { createHash } from 'node:crypto';
import { NextResponse } from 'next/server';
const buckets = new Map<string, { count: number; resetAt: number }>();
let lastCleanup = 0;
export function rateLimit(key: string, max: number, windowMs: number, consume = true) {
  const now = Date.now();
  if (now - lastCleanup > windowMs) {
    for (const [name, bucket] of buckets) if (bucket.resetAt <= now) buckets.delete(name);
    lastCleanup = now;
  }
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) { if (consume) buckets.set(key, { count: 1, resetAt: now + windowMs }); return null; }
  if (bucket.count >= max) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429,
      headers: { 'Retry-After': String(Math.max(1, Math.ceil((bucket.resetAt - now) / 1000))) } });
  }
  if (consume) bucket.count++;
  return null;
}
export function accountBucket(email: string) { return 'login-account:' + createHash('sha256').update(email).digest('hex'); }
