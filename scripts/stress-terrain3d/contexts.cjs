const { chromium, devices } = require('playwright');
(async () => {
  const cycles = Number(process.argv[2] || 25);
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--enable-precise-memory-info', '--js-flags=--expose-gc'] });
  const ctx = await browser.newContext({ ...devices['iPhone 13'], viewport: { width: 200, height: 300 }, deviceScaleFactor: 1 });
  await ctx.route(/arcgisonline|openfreemap/, (r) => r.abort());
  const page = await ctx.newPage();
  const logs = [];
  page.on('pageerror', (e) => logs.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() !== 'log' && m.type() !== 'debug' && m.type() !== 'info') logs.push(m.type() + ': ' + m.text().slice(0, 160)); });
  page.on('crash', () => logs.push('PAGE CRASHED'));
  await page.addInitScript(() => {
    window.__ctx = { created: 0, lost: 0, live: 0 };
    const orig = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...a) {
      const c = orig.call(this, type, ...a);
      if (c && /webgl/.test(type) && !this.__counted) { this.__counted = true; window.__ctx.created++; this.addEventListener('webglcontextlost', () => window.__ctx.lost++); }
      return c;
    };
  });
  await page.goto('http://localhost:3000/scripts/stress-terrain3d/terrain3d.html?buildings=0');
  await page.waitForSelector('#open');
  for (let i = 0; i < cycles; i++) {
    await page.evaluate(() => window.__toggle(true));
    await page.waitForSelector('[role=dialog] canvas', { timeout: 60000 });
    await page.waitForTimeout(400);
    await page.evaluate(() => window.__toggle(false));
    await page.waitForTimeout(100);
  }
  await page.waitForTimeout(1000);
  console.log(JSON.stringify(await page.evaluate(() => window.__ctx)));
  const counts = {}; for (const l of logs) counts[l] = (counts[l] || 0) + 1;
  for (const [l, n] of Object.entries(counts)) console.log(`${n}× ${l}`);
  await browser.close();
})();
