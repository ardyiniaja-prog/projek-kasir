import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: '/usr/local/bin/chromium', args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
await page.goto('http://127.0.0.1:3000/login', { waitUntil: 'networkidle' });
await page.fill('input[name="email"]', 'admin@mieayam.id');
await page.fill('input[name="password"]', 'admin123');
await page.click('button[type="submit"]');
await page.waitForURL('**/admin', { timeout: 15000 });
await page.waitForTimeout(1000);
await page.screenshot({ path: 'docs/screenshots/02-admin-dashboard.png' });

await page.goto('http://127.0.0.1:3000/admin/pengaturan', { waitUntil: 'networkidle' });
await page.waitForTimeout(600);
await page.screenshot({ path: 'docs/screenshots/21-admin-settings.png', fullPage: true });

const msg = page.locator('textarea').last();
const original = await msg.inputValue();
const test = 'Selamat menikmati mie ayam kami. Mohon tunggu nomor Anda dipanggil.';
await msg.fill(test);
await page.getByRole('button', { name: /^Simpan/ }).click();
await page.waitForTimeout(1800);
console.log('SAVED TOAST:', (await page.locator('body').innerText()).includes('Pengaturan usaha disimpan'));

const display = await ctx.newPage();
await display.goto('http://127.0.0.1:3000/display', { waitUntil: 'networkidle' });
await display.waitForTimeout(1000);
console.log('DISPLAY MSG UPDATED:', (await display.locator('body').innerText()).includes('Selamat menikmati mie ayam kami'));
await display.close();

await msg.fill(original);
await page.getByRole('button', { name: /^Simpan/ }).click();
await page.waitForTimeout(1500);
console.log('REVERTED:', (await msg.inputValue()) === original);
await browser.close();
