import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: '/usr/local/bin/chromium', args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
await page.goto('http://127.0.0.1:3000/login', { waitUntil: 'networkidle' });
await page.getByRole('button', { name: /Kasir/ }).click();
await page.click('button[type="submit"]');
await page.waitForURL('**/kasir', { timeout: 15000 });

async function order() {
  await page.locator('button:has-text("Air Mineral")').first().click();
  await page.locator('button:has-text("Bayar")').last().click();
  await page.waitForTimeout(250);
  await page.getByRole('button', { name: /Selesaikan pembayaran/ }).click();
  await page.waitForURL('**/kasir/struk/**', { timeout: 20000 });
  const q = (await page.locator('body').innerText()).match(/A-\d{3}/)?.[0];
  await page.goto('http://127.0.0.1:3000/kasir', { waitUntil: 'networkidle' });
  return q;
}
const first = await order();
console.log('FIRST:', first);
await page.goto('http://127.0.0.1:3000/kasir/pesanan', { waitUntil: 'networkidle' });
await page.waitForTimeout(500);
await page.locator(`article:has-text("${first}") button[aria-label="Batalkan pesanan"]`).click();
await page.waitForTimeout(300);
await page.getByRole('button', { name: /Ya, batalkan/ }).click();
await page.waitForTimeout(1800);
await page.screenshot({ path: 'docs/screenshots/28-cancel-toast.png' });
const second = await order();
console.log('SECOND:', second, 'reused:', second === first);
await browser.close();
