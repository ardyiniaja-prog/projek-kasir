import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: '/usr/local/bin/chromium', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
const displayCtx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
const display = await displayCtx.newPage();
await display.goto('http://127.0.0.1:3000/display', { waitUntil: 'networkidle' });

const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
await page.goto('http://127.0.0.1:3000/login', { waitUntil: 'networkidle' });
await page.getByRole('button', { name: /Kasir/ }).click();
await page.click('button[type="submit"]');
await page.waitForURL('**/kasir', { timeout: 15000 });
await page.goto('http://127.0.0.1:3000/kasir/pesanan', { waitUntil: 'networkidle' });
await page.waitForTimeout(700);
await page.screenshot({ path: 'docs/screenshots/09-orders-board.png' });

// A-001 CALLED -> PROCESSING
await page.locator('article:has-text("A-001") button:has-text("Proses")').first().click();
await page.waitForTimeout(2500);
await display.screenshot({ path: 'docs/screenshots/11-display-processing.png' });
console.log('DISPLAY PROCESSING:', (await display.locator('body').innerText()).replace(/\n+/g, ' | ').slice(0, 220));

// PROCESSING -> COMPLETED
await page.locator('article:has-text("A-001") button:has-text("Selesai")').first().click();
await page.waitForTimeout(2500);
await display.screenshot({ path: 'docs/screenshots/12-display-idle.png' });
console.log('DISPLAY DONE:', (await display.locator('body').innerText()).replace(/\n+/g, ' | ').slice(0, 220));
await page.screenshot({ path: 'docs/screenshots/09b-orders-board-clear.png' });
await browser.close();
