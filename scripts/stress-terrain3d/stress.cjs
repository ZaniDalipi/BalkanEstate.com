const { chromium, devices } = require('playwright');
const zlib = require('zlib');
// a 256x256 PNG tile (solid green)
function png() { const w=256,h=256; const raw=Buffer.alloc((w*3+1)*h); for(let y=0;y<h;y++){raw[y*(w*3+1)]=0; for(let x=0;x<w;x++){const o=y*(w*3+1)+1+x*3; raw[o]=60+(x^y)%60; raw[o+1]=120; raw[o+2]=60;}}
  const crc=(b)=>{let c,t=[];for(let n=0;n<256;n++){c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;t[n]=c>>>0;}let x=0xffffffff;for(const v of b)x=t[(x^v)&255]^(x>>>8);return (x^0xffffffff)>>>0;};
  const chunk=(t,d)=>{const l=Buffer.alloc(4);l.writeUInt32BE(d.length);const td=Buffer.concat([Buffer.from(t),d]);const c=Buffer.alloc(4);c.writeUInt32BE(crc(td));return Buffer.concat([l,td,c]);};
  const ih=Buffer.alloc(13);ih.writeUInt32BE(w,0);ih.writeUInt32BE(h,4);ih[8]=8;ih[9]=2;
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ih),chunk('IDAT',zlib.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]); }
const TILE = png();
(async () => {
  const cycles = Number(process.argv[2] || 15), buildings = process.argv[3] || '3000';
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--enable-precise-memory-info', '--js-flags=--expose-gc', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  await ctx.route(/arcgisonline/, (r) => r.fulfill({ status: 200, contentType: 'image/png', body: TILE, headers: { 'access-control-allow-origin': '*' } }));
  await ctx.route(/openfreemap/, (r) => r.abort());
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' || /WebGL|context/i.test(m.text())) errors.push(m.type() + ': ' + m.text().slice(0, 200)); });
  page.on('crash', () => errors.push('PAGE CRASHED'));
  await page.addInitScript(() => {
    window.__ctx = { created: 0, lost: 0 };
    const orig = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...a) {
      const c = orig.call(this, type, ...a);
      if (c && /webgl/.test(type) && !this.__counted) { this.__counted = true; window.__ctx.created++; this.addEventListener('webglcontextlost', () => window.__ctx.lost++); }
      return c;
    };
  });
  await page.goto(`http://localhost:3000/scripts/stress-terrain3d/terrain3d.html?buildings=${buildings}`);
  await page.waitForSelector('#open');
  const mem = () => page.evaluate(() => { window.gc && window.gc(); return Math.round(performance.memory.usedJSHeapSize / 1048576); });
  console.log('start heap MB', await mem());
  for (let i = 0; i < cycles; i++) {
    const t0 = Date.now();
    await page.evaluate(() => window.__toggle(true));
    await page.waitForSelector('[role=dialog] canvas', { timeout: 60000 });
    // wait for controls (status ready)
    await page.waitForTimeout(1500);
    // interact: drag to orbit, pinch-ish wheel
    const box = await page.locator('[role=dialog] canvas').boundingBox();
    for (let k = 0; k < 3; k++) { await page.mouse.move(box.x + 150, box.y + 300); await page.mouse.down(); await page.mouse.move(box.x + 250, box.y + 250, { steps: 8 }); await page.mouse.up(); }
    // flip any toggle buttons (surface / stretch)
    const btns = page.locator('[role=dialog] [role=radio], [role=dialog] button[aria-pressed]');
    const n = await btns.count();
    for (let k = 0; k < n; k++) { await btns.nth(k).click({ timeout: 2000 }).catch(() => {}); await page.waitForTimeout(120); }
    await page.waitForTimeout(600);
    const fps = await page.evaluate(() => new Promise((res) => { let f = 0; const s = performance.now(); const l = () => { f++; if (performance.now() - s < 1000) requestAnimationFrame(l); else res(f); }; requestAnimationFrame(l); }));
    await page.evaluate(() => window.__toggle(false));
    await page.waitForTimeout(300);
    const c = await page.evaluate(() => ({ ...window.__ctx, canvases: document.querySelectorAll('canvas').length }));
    console.log(`cycle ${i + 1}: ${Date.now() - t0}ms, fps≈${fps}, heap ${await mem()}MB, webgl ctx created ${c.created}, lost ${c.lost}, toggles ${n}`);
  }
  console.log('ERRORS:', errors.length ? [...new Set(errors)].join('\n') : 'none');
  await browser.close();
})();
