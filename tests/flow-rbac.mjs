import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: '/usr/local/bin/chromium', args: ['--no-sandbox'] });

// 1. anonymous admin -> login
const anon = await browser.newContext();
const p1 = await anon.newPage();
await p1.goto('http://127.0.0.1:3000/admin', { waitUntil: 'networkidle' });
console.log('ANON /admin ->', p1.url());

// 2. cashier admin -> /kasir
const cashierCtx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
const p2 = await cashierCtx.newPage();
await p2.goto('http://127.0.0.1:3000/login', { waitUntil: 'networkidle' });
await p2.getByRole('button', { name: /Kasir/ }).click();
await p2.click('button[type="submit"]');
await p2.waitForURL('**/kasir', { timeout: 15000 });
await p2.goto('http://127.0.0.1:3000/admin', { waitUntil: 'networkidle' });
console.log('CASHIER /admin ->', p2.url());
const exp = await p2.request.get('http://127.0.0.1:3000/api/export/orders');
console.log('CASHIER export CSV:', exp.status());
const form = new FormData();
form.append('file', new Blob([Buffer.from('fake')], { type: 'image/webp' }), 'x.webp');
const up = await p2.request.post('http://127.0.0.1:3000/api/upload', { multipart: { file: { name: 'x.webp', mimeType: 'image/webp', buffer: Buffer.from('fake') } } });
console.log('CASHIER upload:', up.status());

// 3. display no scroll at 1920x1080
const displayCtx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
const p3 = await displayCtx.newPage();
await p3.goto('http://127.0.0.1:3000/display', { waitUntil: 'networkidle' });
await p3.waitForTimeout(800);
const dims = await p3.evaluate(() => ({
  scrollH: document.documentElement.scrollHeight,
  innerH: window.innerHeight,
  scrollW: document.documentElement.scrollWidth,
  innerW: window.innerWidth,
}));
console.log('DISPLAY DIMS:', dims);
await browser.close();
