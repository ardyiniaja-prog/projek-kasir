import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: '/usr/local/bin/chromium', args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', e => errors.push('PAGEERROR ' + e.message));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });

await page.goto('http://127.0.0.1:3000/login', { waitUntil: 'networkidle' });
await page.fill('input[name="email"]', 'admin@mieayam.id');
await page.fill('input[name="password"]', 'admin123');
await page.click('button[type="submit"]');
await page.waitForURL('**/admin', { timeout: 15000 });
await page.waitForTimeout(1000);
await page.screenshot({ path: 'docs/screenshots/02-admin-dashboard.png' });

await page.goto('http://127.0.0.1:3000/admin/menu', { waitUntil: 'networkidle' });
await page.waitForTimeout(600);
await page.screenshot({ path: 'docs/screenshots/16-admin-menu.png' });

await page.getByRole('button', { name: /Tambah menu/ }).click();
await page.locator('label:has-text("Nama menu") input').fill('Mie Ayam Jumbo');
await page.locator('label:has-text("Kategori") select').selectOption({ label: 'Mie Ayam' });
await page.locator('label:has-text("Harga") input').fill('28000');
await page.locator('label:has-text("Deskripsi") textarea, label:has-text("Deskripsi") input').first().fill('Porsi besar, ekstra ayam dan bakso.');
await page.locator('input[type="file"]').setInputFiles('public/images/mie-ayam-spesial.webp');
await page.waitForTimeout(1800);
await page.screenshot({ path: 'docs/screenshots/17-menu-dialog.png' });
await page.getByRole('button', { name: /Simpan menu/ }).click();
await page.waitForTimeout(2500);
console.log('NEW ROW:', (await page.locator('body').innerText()).includes('Mie Ayam Jumbo'));
await page.screenshot({ path: 'docs/screenshots/18-menu-added.png' });

// Edit price
await page.locator('div:has-text("Mie Ayam Jumbo")').getByLabel(/Edit/).first().click().catch(async () => {
  await page.locator('button[aria-label*="Edit"]').first().click();
});
await page.waitForTimeout(500);
console.log('DIALOG OPEN:', (await page.locator('body').innerText()).includes('Edit menu'));
await page.locator('label:has-text("Harga") input').fill('30000');
await page.getByRole('button', { name: /Simpan menu/ }).click();
await page.waitForTimeout(2000);
console.log('PRICE UPDATED:', (await page.locator('body').innerText()).includes('30.000'));

// cleanup delete
page.on('dialog', d => d.accept());
await page.locator('button[aria-label*="Hapus"]').first().click().catch(() => {});
await page.waitForTimeout(600);
const confirm = page.getByRole('button', { name: /Ya, hapus|Hapus menu/i });
if (await confirm.count()) await confirm.last().click();
await page.waitForTimeout(1500);
console.log('ERRORS:', errors.slice(0, 5));
await browser.close();
