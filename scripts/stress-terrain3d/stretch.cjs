const { chromium, devices } = require('playwright');
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const ctx = await browser.newContext({ ...devices['iPhone 13'], viewport: { width: 200, height: 300 }, deviceScaleFactor: 1 });
  await ctx.route(/arcgisonline|openfreemap/, (r) => r.abort());
  const page = await ctx.newPage();
  // 4× CPU slowdown ≈ a mid-range phone
  const cdp = await ctx.newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page.goto(`http://localhost:3000/scripts/stress-terrain3d/terrain3d.html?buildings=${process.argv[2] || 3000}`);
  await page.waitForSelector('#open');
  await page.evaluate(() => { window.__long = []; new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__long.push(Math.round(e.duration)))).observe({ type: 'longtask', buffered: false }); window.__toggle(true); });
  await page.waitForSelector('[role=dialog] canvas', { timeout: 120000 });
  await page.waitForTimeout(3000);
  await page.evaluate(() => { window.__long = []; });
  console.log(await page.evaluate(() => [...document.querySelectorAll('[role=group]')].map(g => g.getAttribute('aria-label') + ':' + g.querySelectorAll('button').length)));
  const heights = page.getByRole('group', { name: 'Height' }).getByRole('button');
  const n = await heights.count();
  for (let k = 0; k < 6; k++) { await heights.nth(k % n).evaluate((b) => b.click()); await page.waitForTimeout(800); }
  const long = await page.evaluate(() => window.__long);
  console.log(`height buttons: ${n}; long tasks during 6 height changes: count ${long.length}, total ${long.reduce((a, b) => a + b, 0)}ms, worst ${Math.max(0, ...long)}ms`);
  await browser.close();
})();
