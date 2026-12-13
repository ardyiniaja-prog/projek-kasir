import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: '/usr/local/bin/chromium', args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
await page.goto('http://127.0.0.1:3000/login', { waitUntil: 'networkidle' });
await page.getByRole('button', { name: /Kasir/ }).click();
await page.click('button[type="submit"]');
await page.waitForURL('**/kasir', { timeout: 15000 });
await page.locator('button:has-text("Mie Ayam Pangsit")').first().click();
await page.locator('button:has-text("Bayar")').last().click();
await page.waitForTimeout(300);
// cash underpay guard
const cash = page.locator('input[inputmode="numeric"]');
await cash.fill('1000');
await page.waitForTimeout(200);
const payBtn = page.getByRole('button', { name: /Selesaikan pembayaran/ });
console.log('underpay disabled:', await payBtn.isDisabled());
console.log('underpay note:', (await page.locator('body').innerText()).includes('Kurang'));

// QRIS manual confirmation
await page.getByRole('button', { name: /^QRIS/ }).click();
await page.waitForTimeout(300);
console.log('qris disabled before confirm:', await payBtn.isDisabled());
await page.getByRole('button', { name: /Pembayaran sudah saya terima/ }).click();
await page.waitForTimeout(200);
console.log('qris enabled after confirm:', !(await payBtn.isDisabled()));
await page.locator('input[placeholder*="QR-"]').fill('QR-TEST-9911');
await page.screenshot({ path: 'docs/screenshots/14-payment-qris.png' });
await payBtn.click();
await page.waitForURL('**/kasir/struk/**', { timeout: 20000 });
await page.waitForTimeout(600);
const text = await page.locator('body').innerText();
console.log('receipt method qris:', text.includes('QRIS'));
console.log('receipt queue:', text.match(/A-\d{3}/)?.[0]);
console.log('receipt text:', text.replace(/\n+/g, ' | ').slice(0, 500));
await page.screenshot({ path: 'docs/screenshots/15-struk-qris.png' });
await browser.close();
