import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: '/usr/local/bin/chromium', args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on('pageerror', e => errors.push('PAGEERROR ' + e.message));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });

await page.goto('http://127.0.0.1:3000/login', { waitUntil: 'networkidle' });
await page.getByRole('button', { name: /Kasir/ }).click();
await page.click('button[type="submit"]');
await page.waitForURL('**/kasir', { timeout: 15000 });
await page.waitForTimeout(800);
await page.screenshot({ path: 'docs/screenshots/03-kasir-pos.png' });

await page.locator('button:has-text("Mie Ayam Original")').first().click();
await page.locator('button:has-text("Mie Ayam Bakso")').first().click();
await page.waitForTimeout(500);
await page.screenshot({ path: 'docs/screenshots/04-kasir-cart.png' });

console.log('URL:', page.url());
console.log('ERRORS:', errors.slice(0, 8));
await browser.close();
