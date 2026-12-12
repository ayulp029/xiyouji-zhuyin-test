// v1.4.41 地圖小修正：node tests/e2e-map-v4.mjs（PORT 預設 19003，截圖到 /tmp/xiyouji-level3）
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
const PORT = +process.env.PORT || 19003; await new Promise(r => srv.listen(PORT, r));
const browser = await chromium.launch({ executablePath: '/home/box/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome' });
async function open(w, h) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: w < 600 });
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.goto(`http://localhost:${PORT}/`); await page.click('#go'); await page.waitForFunction(() => document.body.dataset.phase === 'map');
  await page.waitForTimeout(900); return { page, errs };
}
const rects = () => document.querySelector('#wktok').getBoundingClientRect();
// 悟空組不蓋「目前站」圓點，不蓋任何標籤／水簾洞鈕，不出左右畫面
async function tokCheck(page, label) {
  const r = await page.evaluate(() => { const t = document.querySelector('#wktok'), cur = document.querySelector('.station[data-i="' + document.body.dataset.cur + '"]');
    const hit = (a, b) => !(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom);
    const tr = [...t.children].flatMap(c => [...c.querySelectorAll('img')]).map(i => i.getBoundingClientRect()).filter(x => x.width);
    const tb = t.getBoundingClientRect(), d = cur.querySelector('.dot').getBoundingClientRect();
    const tags = [...document.querySelectorAll('.station .tag')].filter(x => hit(x.getBoundingClientRect(), tb)).length;
    const cave = hit(document.querySelector('#cavego').getBoundingClientRect(), tb);
    return { dot: tr.some(x => hit(x, d)), tags, cave, left: tb.left, right: tb.right, vw: innerWidth }; });
  check(!r.dot, `${label}: 悟空組沒蓋圓點`); check(r.tags === 0, `${label}: 沒蓋標籤(${r.tags})`);
  check(!r.cave, `${label}: 沒蓋水簾洞鈕`); check(r.left >= 0 && r.right <= r.vw, `${label}: 沒出畫面 ${r.left.toFixed(0)}–${r.right.toFixed(0)}/${r.vw}`);
}
{ const { page, errs } = await open(390, 844);
  await tokCheck(page, '390 花果山'); await page.screenshot({ path: SHOT + '/map-v4.png' });
  await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(300); await page.screenshot({ path: SHOT + '/map-v4-top.png' });
  const t = await page.evaluate(() => ({ h: document.querySelector('.maptop').getBoundingClientRect().bottom, m: document.querySelector('#smap').getBoundingClientRect().top }));
  check(t.m >= t.h - 1, `頂端：地圖上緣 ${t.m.toFixed(0)} ≥ 標題列下緣 ${t.h.toFixed(0)}`);
  const H = await page.evaluate(() => { scrollTo(0, 1e5); return document.documentElement.scrollHeight - scrollY - innerHeight; });
  check(H <= 1, '捲到底正常'); 
  // 每一站：走過去、進選單、回地圖
  for (let i = 0; i < 8; i++) { if (i) { await page.evaluate(() => scrollTo(0, 0)); }
    const need = await page.evaluate(i => +document.body.dataset.cur !== i, i);
    if (need) { await page.evaluate(i => document.querySelector('.station[data-i="' + i + '"]').scrollIntoView({ block: 'center' }), i); await page.click(`.station[data-i="${i}"]`); await page.waitForFunction(() => document.body.dataset.phase === 'menu', null, { timeout: 8000 }); await page.click('#back'); await page.waitForFunction(() => document.body.dataset.phase === 'map'); await page.waitForTimeout(500); }
    await page.evaluate(i => document.querySelector('.station[data-i="' + i + '"]').scrollIntoView({ block: 'center' }), i);
    await tokCheck(page, `390 站${i + 1}`); if (i === 3) await page.screenshot({ path: SHOT + '/map-v4-st4.png' }); }
  check(errs.length === 0, '390 無 pageerror ' + errs.join(';')); }
for (const w of [650, 600, 700, 740]) { const { page, errs } = await open(w, 900);
  const H = await page.evaluate(() => document.documentElement.scrollHeight); let bad = 0;
  for (let y = 0; y <= H; y += 60) { await page.evaluate(v => scrollTo(0, v), y);
    bad += await page.evaluate(() => { const b = document.querySelector('#cavego').getBoundingClientRect(); let n = 0;
      document.querySelectorAll('.station').forEach(s => { for (const e of [s.querySelector('.dot'), s.querySelector('.tag')]) { const t = e.getBoundingClientRect();
        if (t.bottom < 0 || t.top > innerHeight) continue; if (!(t.right < b.left || t.left > b.right || t.bottom < b.top || t.top > b.bottom)) n++; } }); return n; }); }
  check(bad === 0, `${w}: 水簾洞鈕不壓站點／標籤（${bad}）`);
  const o = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth); check(!o, `${w}: 無橫向捲動`);
  await tokCheck(page, `${w} 花果山`);
  if (w === 650) { await page.evaluate(() => scrollTo(0, 1e5)); await page.screenshot({ path: SHOT + '/map-v4-w650.png' }); }
  check(errs.length === 0, `${w} 無 pageerror`); }
await browser.close(); srv.close(); console.log(fails ? 'FAILS ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
