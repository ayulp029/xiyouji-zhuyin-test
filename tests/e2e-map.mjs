// 大地圖（v1.4.39）：node tests/e2e-map.mjs [baseUrl]；SHOT_DIR 預設 /tmp/xiyouji-level3
import { createRequire } from 'module';
const require = createRequire('/tmp/pw/');
const { chromium } = require('/tmp/pw/node_modules/playwright');
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SHOT = process.env.SHOT_DIR || '/tmp/xiyouji-level3';
const live = process.argv[2];
let fails = 0; const check = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.json': 'application/json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  let b = fs.readFileSync(f); if (process.env.FAKE_PROD && p === '/index.html') b = Buffer.from(b.toString().replace(/content="[^"]*-test"/, 'content="1.1.0"'));
  r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(b); });
const PORT = +process.env.PORT || 18999;
if (!live) await new Promise(r => srv.listen(PORT, r));
const base = live || `http://localhost:${PORT}/`;
const browser = await chromium.launch({ executablePath: '/home/box/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome' });
async function run(tag, prod) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const page = await ctx.newPage(); const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  if (prod) await page.route('**/*', async rt => { if (rt.request().resourceType() !== 'document') return rt.continue(); const resp = await rt.fetch(); let t = await resp.text(); await rt.fulfill({ response: resp, body: t.replace(/content="[^"]*-test"/, 'content="1.1.0"') }); });
  await page.goto(base + (live ? '' : '')); await page.click('#go'); await page.waitForFunction(() => document.body.dataset.phase === 'map');
  await page.waitForTimeout(800);
  return { page, errs, ctx };
}
{ // 測試模式
  const { page, errs, ctx } = await run('test', false);
  check(await page.$$eval('.station', n => n.length) === 10, '10 個站點');
  check(await page.$$eval('.station.open', n => n.length) === 8, '測試模式：第 1–8 站可點');
  check(await page.$$eval('.station.locked', n => n.length) === 2, '第 9、10 站鎖住');
  check(await page.$('.testbanner') !== null, '測試模式標籤');
  const sz = await page.$eval('.station .dot', n => n.getBoundingClientRect().width);
  check(sz < 60, `站點是小圓點 (${sz}px)`);
  check(await page.evaluate(() => scrollY) > 100, '開啟時自動捲到目前站（花果山在底部）');
  await page.screenshot({ path: SHOT + '/map-v2.png' });
  await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(200);
  await page.screenshot({ path: SHOT + '/map-v2-top.png' });
  await page.evaluate(() => document.querySelector('.station[data-i="3"]').scrollIntoView({ block: 'center' }));
  await page.screenshot({ path: SHOT + '/map-v2-mid.png' });
  const before = await page.$eval('#wktok', n => n.getBoundingClientRect().top);
  await page.tap('.station[data-i="3"]');
  await page.waitForTimeout(500);
  const mid = await page.$eval('#wktok', n => n.getBoundingClientRect().top);
  check(mid !== before, '悟空開始移動');
  await page.waitForFunction(() => document.body.dataset.phase === 'menu', null, { timeout: 5000 });
  check((await page.textContent('h1')).includes('高老莊'), '走到後進入高老莊選單');
  await page.tap('#back'); await page.waitForFunction(() => document.body.dataset.phase === 'map');
  check(await page.$eval('body', b => b.dataset.cur) === '3', '回到地圖悟空站在高老莊');
  await page.tap('.station[data-i="3"]'); await page.waitForFunction(() => document.body.dataset.phase === 'menu', null, { timeout: 3000 });
  check(true, '點目前站直接進入');
  await page.tap('#back'); await page.waitForFunction(() => document.body.dataset.phase === 'map');
  await page.tap('#cavego'); await page.waitForTimeout(500);
  check(errs.length === 0, 'pageerror 0 ' + errs.join('|'));
  await ctx.close();
}
{ // 模擬正式版
  const { page, errs, ctx } = await run('prod', true);
  check(await page.$$eval('.station.open', n => n.length) === 1, '正式版：只有第 1 關開放');
  check(await page.$('.testbanner') === null, '正式版沒有測試標籤');
  await page.screenshot({ path: SHOT + '/map-v2-prod.png' });
  check(errs.length === 0, 'prod pageerror 0');
  await ctx.close();
}
if (live) { const { page, ctx } = await run('live', false); check((await page.getAttribute('meta[name=app-version]', 'content')) === '1.4.39-test', '線上版本 1.4.39-test'); await page.screenshot({ path: SHOT + '/map-v2-live.png' }); await ctx.close(); }
await browser.close(); srv.close();
console.log(fails ? `${fails} FAIL` : 'ALL PASS'); process.exit(fails ? 1 : 0);
