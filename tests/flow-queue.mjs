import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: '/usr/local/bin/chromium', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });

// Display screen (stays open, listens in realtime)
const displayCtx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
const display = await displayCtx.newPage();
const displayErrors = [];
display.on('pageerror', e => displayErrors.push('PAGEERROR ' + e.message));
display.on('console', m => { if (m.type() === 'error') displayErrors.push(m.text()); });
await display.goto('http://127.0.0.1:3000/display', { waitUntil: 'networkidle' });
await display.waitForTimeout(800);
const soundBtn = display.getByRole('button', { name: /Aktifkan suara/ });
if (await soundBtn.count()) {
  await soundBtn.click();
  await display.waitForTimeout(500);
}
console.log('SOUND STATE:', await display.getByRole('button', { name: /Suara/ }).innerText());
const audioState = await display.evaluate(() => document.querySelector('audio')?.paused ?? 'no-audio-el');
console.log('audio:', audioState);

// Cashier board
const kasirCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const kasir = await kasirCtx.newPage();
const kasirErrors = [];
kasir.on('pageerror', e => kasirErrors.push('PAGEERROR ' + e.message));
await kasir.goto('http://127.0.0.1:3000/login', { waitUntil: 'networkidle' });
await kasir.getByRole('button', { name: /Kasir/ }).click();
await kasir.click('button[type="submit"]');
await kasir.waitForURL('**/kasir', { timeout: 15000 });
await kasir.goto('http://127.0.0.1:3000/kasir/pesanan', { waitUntil: 'networkidle' });
await kasir.waitForTimeout(800);
await kasir.screenshot({ path: 'docs/screenshots/09-orders-board.png' });
console.log('BOARD:', (await kasir.locator('body').innerText()).replace(/\n+/g, ' | ').slice(0, 500));

await kasir.getByRole('button', { name: /Panggil berikutnya/ }).click();
await kasir.waitForTimeout(2500);
await display.screenshot({ path: 'docs/screenshots/10-display-called.png' });
console.log('DISPLAY AFTER CALL:', (await display.locator('body').innerText()).replace(/\n+/g, ' | ').slice(0, 400));
console.log('DISPLAY ERRORS:', displayErrors.slice(0, 5));
console.log('KASIR ERRORS:', kasirErrors.slice(0, 5));
await browser.close();
