import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: '/usr/local/bin/chromium', args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
await page.goto('http://127.0.0.1:3000/login', { waitUntil: 'networkidle' });
await page.getByRole('button', { name: /Kasir/ }).click();
await page.click('button[type="submit"]');
await page.waitForURL('**/kasir', { timeout: 15000 });
await page.goto('http://127.0.0.1:3000/kasir/riwayat', { waitUntil: 'networkidle' });
await page.waitForTimeout(700);
await page.screenshot({ path: 'docs/screenshots/29-kasir-history.png' });
const search = page.locator('input[placeholder*="Cari"]').first();
if (await search.count()) {
  await search.fill('A-004');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(1200);
  console.log('FILTERED:', (await page.locator('body').innerText()).replace(/\n+/g, ' | ').slice(0, 400));
}
await browser.close();
