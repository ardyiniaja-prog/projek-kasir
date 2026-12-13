import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: '/usr/local/bin/chromium', args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('response', r => { if (r.status() >= 400) console.log(r.status(), r.url()); });
await page.goto('http://127.0.0.1:3000/display', { waitUntil: 'networkidle' });
await page.waitForTimeout(2000);
await browser.close();
