// Carrega o app num Chromium real, navega por todas as abas e falha se houver erro de console/pagina.
const { chromium } = require('playwright');
const path = require('path');
const out = process.argv[2] || '/tmp/lofi-shots';
require('fs').mkdirSync(out, { recursive: true });
(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  await page.goto('file://' + path.join(__dirname, '..', 'src', 'index.html'));
  await page.waitForSelector('#nav .nav-btn');
  const tabs = await page.$$eval('#nav .nav-btn .lb', (els) => els.map((e) => e.textContent));
  console.log('tabs:', tabs.join(' | '));
  for (let i = 0; i < tabs.length; i++) {
    await page.click('#nav .nav-btn:nth-child(' + (i + 1 + (i >= 1 ? 0 : 0)) + ')').catch(() => {});
  }
  // navegacao confiavel por texto
  for (const t of tabs) {
    await page.click('#nav .nav-btn:has-text("' + t + '")');
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(out, t.replace(/\W+/g, '_') + '.png') });
  }
  console.log('errors so far:', errors.length);
  errors.forEach((e) => console.log(' ', e));
  await browser.close();
  process.exit(errors.length ? 1 : 0);
})().catch((e) => { console.error('FAIL', e); process.exit(2); });
