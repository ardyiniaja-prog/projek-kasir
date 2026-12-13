import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: '/usr/local/bin/chromium', args: ['--no-sandbox'] });
const displayCtx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
const display = await displayCtx.newPage();
await display.goto('http://127.0.0.1:3000/display', { waitUntil: 'networkidle' });
await display.waitForTimeout(1200);
console.log('INITIAL BADGE:', await display.locator('text=Live').count());

await displayCtx.setOffline(true);
await display.waitForTimeout(2500);
const offlineText = await display.locator('body').innerText();
console.log('OFFLINE BADGE reconnecting:', offlineText.includes('Menyambung ulang'));
await display.screenshot({ path: 'docs/screenshots/26-display-offline.png' });

// create a new order while display is offline
const kasirCtx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
const kasir = await kasirCtx.newPage();
await kasir.goto('http://127.0.0.1:3000/login', { waitUntil: 'networkidle' });
await kasir.getByRole('button', { name: /Kasir/ }).click();
await kasir.click('button[type="submit"]');
await kasir.waitForURL('**/kasir', { timeout: 15000 });
await kasir.locator('button:has-text("Air Mineral")').first().click();
await kasir.locator('button:has-text("Bayar")').last().click();
await kasir.waitForTimeout(300);
await kasir.getByRole('button', { name: /Selesaikan pembayaran/ }).click();
await kasir.waitForURL('**/kasir/struk/**', { timeout: 20000 });
const queue = (await kasir.locator('body').innerText()).match(/A-\d{3}/)?.[0];
console.log('CREATED WHILE OFFLINE:', queue);
console.log('DISPLAY HAS NEW QUEUE (should be false):', (await display.locator('body').innerText()).includes(queue));

await displayCtx.setOffline(false);
await display.waitForTimeout(6000);
const onlineText = await display.locator('body').innerText();
console.log('RECONNECTED BADGE:', onlineText.includes('Live'));
console.log('RESYNCED QUEUE:', onlineText.includes(queue));
await display.screenshot({ path: 'docs/screenshots/27-display-resynced.png' });
await browser.close();
