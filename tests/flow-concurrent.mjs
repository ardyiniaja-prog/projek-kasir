import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: '/usr/local/bin/chromium', args: ['--no-sandbox'] });

async function cashier(name) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  const page = await ctx.newPage();
  await page.goto('http://127.0.0.1:3000/login', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: /Kasir/ }).click();
  await page.click('button[type="submit"]');
  await page.waitForURL('**/kasir', { timeout: 15000 });
  await page.locator('button:has-text("Bakso Sapi")').first().click();
  await page.locator('button:has-text("Bayar")').last().click();
  await page.waitForTimeout(300);
  return { page, name };
}

const a = await cashier('A');
const b = await cashier('B');
await Promise.all([
  a.page.getByRole('button', { name: /Selesaikan pembayaran/ }).click(),
  b.page.getByRole('button', { name: /Selesaikan pembayaran/ }).click(),
]);
await Promise.all([
  a.page.waitForURL('**/kasir/struk/**', { timeout: 25000 }),
  b.page.waitForURL('**/kasir/struk/**', { timeout: 25000 }),
]);
const qa = (await a.page.locator('body').innerText()).match(/A-\d{3}/)?.[0];
const qb = (await b.page.locator('body').innerText()).match(/A-\d{3}/)?.[0];
console.log('QUEUES:', qa, qb, 'distinct:', qa !== qb);
console.log('TRX A:', (await a.page.locator('body').innerText()).match(/TRX-\d{8}-\d{3}/)?.[0]);
console.log('TRX B:', (await b.page.locator('body').innerText()).match(/TRX-\d{8}-\d{3}/)?.[0]);
await a.page.screenshot({ path: 'docs/screenshots/13-concurrent-receipt.png' });
await browser.close();
