import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: '/usr/local/bin/chromium', args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', e => errors.push('PAGEERROR ' + e.message));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('response', r => { if (r.status() >= 400) console.log('HTTP', r.status(), r.url()); });

await page.goto('http://127.0.0.1:3000/login', { waitUntil: 'networkidle' });
await page.fill('input[name="email"]', 'admin@mieayam.id');
await page.fill('input[name="password"]', 'admin123');
await page.click('button[type="submit"]');
await page.waitForURL('**/admin', { timeout: 15000 });
await page.waitForTimeout(1000);
await page.screenshot({ path: 'docs/screenshots/02-admin-dashboard.png' });
console.log('DASH:', (await page.locator('body').innerText()).replace(/\n+/g, ' | ').slice(0, 450));

const img = await page.request.get('http://127.0.0.1:3000/uploads/5fa6ad00-7050-4cb8-910b-0ba8c7ad9eb1.webp');
console.log('uploaded image:', img.status(), img.headers()['content-type']);

await page.goto('http://127.0.0.1:3000/admin/transaksi', { waitUntil: 'networkidle' });
await page.waitForTimeout(600);
await page.screenshot({ path: 'docs/screenshots/19-admin-transactions.png' });
console.log('TRX rows:', (await page.locator('body').innerText()).includes('TRX-20261213-004'));

const csv = await page.request.get('http://127.0.0.1:3000/api/export/orders');
console.log('csv:', csv.status(), csv.headers()['content-type'], (await csv.text()).split('\n').length, 'lines');

await page.goto('http://127.0.0.1:3000/admin/antrian', { waitUntil: 'networkidle' });
await page.waitForTimeout(600);
await page.screenshot({ path: 'docs/screenshots/20-admin-queue.png' });

await page.goto('http://127.0.0.1:3000/admin/pengaturan', { waitUntil: 'networkidle' });
await page.waitForTimeout(600);
await page.screenshot({ path: 'docs/screenshots/21-admin-settings.png' });

await page.goto('http://127.0.0.1:3000/admin/menu', { waitUntil: 'networkidle' });
await page.waitForTimeout(500);
await page.locator('button[aria-label="Hapus Mie Ayam Jumbo"]').click();
await page.waitForTimeout(400);
await page.getByRole('button', { name: 'Hapus', exact: true }).click();
await page.waitForTimeout(1800);
console.log('JUMBO REMOVED:', !(await page.locator('body').innerText()).includes('Mie Ayam Jumbo'));
console.log('ERRORS:', errors.slice(0, 6));
await browser.close();
