import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: '/usr/local/bin/chromium', args: ['--no-sandbox'] });
const displayCtx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
const display = await displayCtx.newPage();
await display.goto('http://127.0.0.1:3000/display', { waitUntil: 'networkidle' });

const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
await page.goto('http://127.0.0.1:3000/login', { waitUntil: 'networkidle' });
await page.fill('input[name="email"]', 'admin@mieayam.id');
await page.fill('input[name="password"]', 'admin123');
await page.click('button[type="submit"]');
await page.waitForURL('**/admin', { timeout: 15000 });
await page.waitForTimeout(1200);
await page.screenshot({ path: 'docs/screenshots/02-admin-dashboard.png' });

await page.goto('http://127.0.0.1:3000/admin/menu', { waitUntil: 'networkidle' });
await page.waitForTimeout(700);
await page.screenshot({ path: 'docs/screenshots/16-admin-menu.png' });

await page.goto('http://127.0.0.1:3000/admin/transaksi', { waitUntil: 'networkidle' });
await page.waitForTimeout(700);
await page.screenshot({ path: 'docs/screenshots/19-admin-transactions.png' });

await page.goto('http://127.0.0.1:3000/admin/antrian', { waitUntil: 'networkidle' });
await page.waitForTimeout(700);
await page.screenshot({ path: 'docs/screenshots/20-admin-queue.png' });

await page.goto('http://127.0.0.1:3000/admin/pengaturan', { waitUntil: 'networkidle' });
await page.waitForTimeout(700);
await page.screenshot({ path: 'docs/screenshots/21-admin-settings.png', fullPage: true });

// lifecycle: A-002 CALLED -> PROCESSING -> COMPLETED
await page.goto('http://127.0.0.1:3000/kasir/pesanan', { waitUntil: 'networkidle' });
await page.waitForTimeout(600);
await page.locator('article:has-text("A-002") button:has-text("Proses")').first().click();
await page.waitForTimeout(2200);
await display.screenshot({ path: 'docs/screenshots/11-display-processing.png' });
await page.locator('article:has-text("A-002") button:has-text("Selesai")').first().click();
await page.waitForTimeout(2400);
await display.screenshot({ path: 'docs/screenshots/12-display-idle.png' });
console.log('DISPLAY AFTER COMPLETE:', (await display.locator('body').innerText()).replace(/\n+/g, ' | ').slice(0, 300));
await browser.close();
