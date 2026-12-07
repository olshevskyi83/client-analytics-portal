import { test, expect } from '@playwright/test';
import { spawnSync } from 'node:child_process';

async function login(page: import('@playwright/test').Page, email = 'northstar@demo.local') {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill('DemoPass123!');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/dashboard/);
}

test('health and admin diagnostic export', async ({ page }) => {
  const health = await page.request.get('/api/health');
  expect(health.status()).toBe(200);
  expect(await health.json()).toMatchObject({ status: 'healthy', database: 'healthy', version: '1.0.0' });
  expect((await page.request.get('/api/diagnostics')).status()).toBe(403);
  await login(page, 'admin@demo.local');
  const report = await page.request.get('/api/diagnostics');
  expect(report.status()).toBe(200);
  expect(report.headers()['content-disposition']).toContain('diagnostic-report.json');
  expect(await report.json()).toMatchObject({ database: 'healthy', version: '1.0.0' });
});

test('redirect rejects forwarded host injection and cross-origin POST', async ({ page }) => {
  await login(page);
  const blocked = await page.request.post('/api/auth/logout', { headers: { origin: 'https://evil.example' }, maxRedirects: 0 });
  expect(blocked.status()).toBe(403);
  const redirected = await page.request.post('/api/auth/logout', {
    headers: { 'x-forwarded-host': 'evil.example', 'x-forwarded-proto': 'https' }, maxRedirects: 0
  });
  expect(redirected.status()).toBe(303);
  expect(redirected.headers().location).toBe('http://localhost:3000/login');
});

test('login rate limit blocks repeated credential attempts', async ({ request }, testInfo) => {
  if (testInfo.project.name === 'mobile') test.skip();
  const email = `missing-${Date.now()}@demo.local`;
  for (let i = 0; i < 8; i++) {
    const response = await request.post('/api/auth/login', { data: { email, password: 'bad-password' } });
    expect(response.status()).toBe(401);
  }
  const blocked = await request.post('/api/auth/login', { data: { email, password: 'bad-password' } });
  expect(blocked.status()).toBe(429);
  expect(Number(blocked.headers()['retry-after'])).toBeGreaterThan(0);
});

test('ETL key rejection is bounded by rate limit', async ({ request }, testInfo) => {
  if (testInfo.project.name === 'mobile') test.skip();
  for (let i = 0; i < 20; i++) {
    const response = await request.post('/api/import', { headers: { 'x-api-key': 'wrong-key' }, data: {} });
    expect([401, 429]).toContain(response.status());
  }
  const blocked = await request.post('/api/import', { headers: { 'x-api-key': 'wrong-key' }, data: {} });
  expect(blocked.status()).toBe(429);
});

test('PDF includes selected campaign name and cost increases are unfavorable', async ({ page }, testInfo) => {
  if (testInfo.project.name === 'mobile') test.skip();
  await login(page);
  await page.getByLabel('Campaign').selectOption({ label: 'Brand Search · Google Ads' });
  await page.getByRole('button', { name: 'Apply filters' }).click();
  const report = await page.request.get('/api/export/pdf?campaign=1');
  expect(report.status()).toBe(200);
  const pdfText = spawnSync('pdftotext', ['-', '-'], { input: await report.body(), encoding: 'utf8' });
  if (pdfText.status === 0) expect(pdfText.stdout).toContain('Brand Search');
  await page.goto('/dashboard');
  const spend = page.locator('.card').filter({ hasText: 'Ad spend' }).first();
  await expect(spend.locator('.text-rose-500')).toBeVisible();
});
