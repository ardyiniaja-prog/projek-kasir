import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: '/usr/local/bin/chromium', args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', e => errors.push('PAGEERROR ' + e.message));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });

await page.goto('http://127.0.0.1:3000/login', { waitUntil: 'networkidle' });
await page.getByRole('button', { name: /Kasir/ }).click();
await page.click('button[type="submit"]');
await page.waitForURL('**/kasir', { timeout: 15000 });

await page.locator('button:has-text("Mie Ayam Original")').first().click();
await page.locator('button:has-text("Mie Ayam Original")').first().click();
await page.locator('button:has-text("Es Teh")').first().click();

const cart = page.locator('aside').last();
await cart.locator('button:has-text("Catatan")').first().click();
await page.locator('aside input[placeholder*="tanpa sawi"]').fill('Tanpa sawi, ekstra ayam');
await page.locator('aside button:has-text("Selesai")').click();
await page.waitForTimeout(400);
console.log('CART:', (await cart.innerText()).replace(/\n+/g, ' | '));
await page.screenshot({ path: 'docs/screenshots/05-kasir-cart-note.png' });

await page.locator('button:has-text("Bayar")').last().click();
await page.waitForTimeout(500);
await page.screenshot({ path: 'docs/screenshots/06-payment-dialog.png' });
const cashInput = page.locator('div[role] input, input[inputmode="numeric"]').first();
await cashInput.fill('100000');
await page.waitForTimeout(300);
await page.screenshot({ path: 'docs/screenshots/06b-payment-change.png' });
console.log('DIALOG:', (await page.locator('.fixed.inset-0').last().innerText()).replace(/\n+/g, ' | '));

await page.getByRole('button', { name: /Selesaikan pembayaran/ }).click();
await page.waitForURL('**/kasir/struk/**', { timeout: 20000 });
await page.waitForTimeout(800);
await page.screenshot({ path: 'docs/screenshots/07-struk.png', fullPage: true });
console.log('STRUK URL:', page.url());
console.log('STRUK:', (await page.locator('main').innerText()).replace(/\n+/g, ' | ').slice(0, 600));
console.log('ERRORS:', errors.slice(0, 8));
await browser.close();
