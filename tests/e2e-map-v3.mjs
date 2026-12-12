// 大地圖正式美術（v1.4.40）：node tests/e2e-map-v3.mjs；截圖到 SHOT_DIR（預設 /tmp/xiyouji-level3）
import { createRequire } from 'module';
const require = createRequire('/tmp/pw/');
const { chromium } = require('/tmp/pw/node_modules/playwright');
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SHOT = process.env.SHOT_DIR || '/tmp/xiyouji-level3';
let fails = 0; const check = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.json': 'application/json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); });
const PORT = +process.env.PORT || 19001; await new Promise(r => srv.listen(PORT, r));
const CENTERS = [[466,2793],[531,2537],[462,2200],[533,1919],[478,1607],[527,1332],[486,997],[581,851],[598,490],[530,251]];
const browser = await chromium.launch({ executablePath: '/home/box/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome' });
async function open(w, h) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: w < 700 });
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.goto(`http://localhost:${PORT}/`); await page.click('#go'); await page.waitForFunction(() => document.body.dataset.phase === 'map');
  await page.waitForTimeout(800); return { page, errs, ctx };
}
for (const [w, h, tag] of [[390, 844, ''], [820, 1100, '-wide']]) {
  const { page, errs, ctx } = await open(w, h);
  check(await page.$$eval('.station', n => n.length) === 10, `${w}: 10 站`);
  check(await page.$$eval('.station.open', n => n.length) === 8 && await page.$$eval('.station.locked', n => n.length) === 2, `${w}: 第 1–8 關可點、9/10 鎖住`);
  // 圓點對準並蓋住空地
  const g = await page.evaluate(() => { const m = document.querySelector('#smap').getBoundingClientRect(); return { x: m.left, y: m.top + scrollY, w: m.width }; });
  const dots = await page.$$eval('.station .dot', ns => ns.map(n => { const r = n.getBoundingClientRect(); return { cx: r.left + r.width / 2, cy: r.top + scrollY + r.height / 2, d: r.width }; }));
  const k = g.w / 1080; let okc = true, okd = true;
  dots.forEach((d, i) => { const ex = g.x + CENTERS[i][0] * k, ey = g.y + CENTERS[i][1] * k;
    if (Math.hypot(d.cx - ex, d.cy - ey) > 1.5) okc = false; if (d.d / 2 < 57 * k + 2) okd = false; });
  check(okc, `${w}: 10 個圓點中心對準空地（<1.5px）`);
  check(okd, `${w}: 圓點半徑 ≥ 空地半徑+2px（${dots[0].d.toFixed(1)}px vs ${(114 * k).toFixed(1)}px）`);
  // 標籤不出畫面、不被水簾洞鈕蓋到；掃捲動位置
  const H = await page.evaluate(() => document.documentElement.scrollHeight); let bad = 0, off = 0;
  for (let y = 0; y <= H; y += 60) {
    await page.evaluate(v => scrollTo(0, v), y);
    const r = await page.evaluate(() => { const b = document.querySelector('#cavego').getBoundingClientRect(), bad = [];
      document.querySelectorAll('.station').forEach(s => { for (const e of [s.querySelector('.dot'), s.querySelector('.tag')]) { const t = e.getBoundingClientRect();
        if (t.bottom < 0 || t.top > innerHeight) continue; if (!(t.right < b.left || t.left > b.right || t.bottom < b.top || t.top > b.bottom)) bad.push(s.dataset.i); } }); return bad; });
    bad += r.length; }
  check(bad === 0, `${w}: 水簾洞鈕在全部捲動位置都不蓋住站點／標籤 (${bad})`);
  const tags = await page.$$eval('.station .tag', ns => ns.map(n => { const r = n.getBoundingClientRect(); return r.left < 0 || r.right > innerWidth; }));
  check(!tags.some(Boolean), `${w}: 標籤不跑出畫面`);
  await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(200);
  await page.screenshot({ path: `${SHOT}/map-v3-top${tag}.png` });
  await page.evaluate(() => scrollTo(0, 99999)); await page.waitForTimeout(200);
  await page.screenshot({ path: `${SHOT}/map-v3-bottom${tag}.png` });
  check(errs.length === 0, `${w}: pageerror 0 ${errs.join('|')}`);
  await ctx.close();
}
{ const { page, errs, ctx } = await open(390, 844);
  await page.screenshot({ path: `${SHOT}/map-v3.png` });
  for (const i of [2, 4, 7]) { await page.evaluate(v => document.querySelector(`.station[data-i="${v}"]`).scrollIntoView({ block: 'center' }), i); await page.waitForTimeout(150); await page.screenshot({ path: `${SHOT}/map-v3-st${i + 1}.png` }); }
  const from = await page.evaluate(() => document.body.dataset.cur);
  await page.evaluate(() => document.querySelector('.station[data-i="3"]').scrollIntoView({ block: 'center' }));
  const t0 = await page.$eval('#wktok', n => n.getBoundingClientRect().top);
  await page.tap('.station[data-i="3"]'); await page.waitForTimeout(500);
  check(await page.$eval('#wktok', n => n.getBoundingClientRect().top) !== t0, `悟空沿路移動 (從第 ${+from + 1} 站)`);
  await page.waitForFunction(() => document.body.dataset.phase === 'menu', null, { timeout: 5000 });
  check((await page.textContent('h1')).includes('高老莊'), '走到後進入高老莊選單');
  check(errs.length === 0, 'pageerror 0 ' + errs.join('|')); await ctx.close(); }
console.log(fails ? `FAILED ${fails}` : 'ALL PASS'); await browser.close(); srv.close(); process.exit(fails ? 1 : 0);
