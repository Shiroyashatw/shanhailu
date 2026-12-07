/* 《山海錄》玩家看到的預設畫面（製作人 2026-12-07：場景與世界地圖先改回像素版）。
 * 用法：node tests/e2e-artdefault.js [--shots <目錄>]
 * 其他 e2e 都是 navigator.webdriver＝true（水墨舞台照舊開），這一套裝成一般瀏覽器，驗玩家不帶任何網址參數時：
 *   街景是像素平面圖、建築可點；世界地圖是像素地圖、整張都在；PixiJS、three.js、斜視角的圖都沒載。 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const SHOTS = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : '';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png' };
function serve() {
  return new Promise((res) => {
    const srv = http.createServer((req, resp) => {
      let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/index.html';
      const f = path.join(ROOT, p);
      if (!f.startsWith(ROOT) || !fs.existsSync(f)) { resp.writeHead(404); return resp.end('404'); }
      resp.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(resp);
    });
    srv.listen(0, '127.0.0.1', () => res(srv));
  });
}
let bad = 0;
function check(name, ok, detail) { if (!ok) bad++; console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '  — ' + JSON.stringify(detail) : '')); }

(async () => {
  const srv = await serve(), base = 'http://127.0.0.1:' + srv.address().port + '/index.html';
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(() => { Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }); });
  const p = await ctx.newPage(), errs = [], reqs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('request', (r) => reqs.push(r.url()));
  await p.goto(base + '?seed=1&origin=drifter&fresh=1'); await p.waitForSelector('[data-testid=town]'); await p.waitForTimeout(1500);

  const town = await p.evaluate(() => {
    const t = document.querySelector('[data-testid=town]'), b = document.querySelector('[data-testid=bld-hy_inn]');
    return { bg: /url\(/.test(getComputedStyle(t).backgroundImage), iso: !!t.querySelector('[data-testid=isostage]'), canvas: t.querySelectorAll('canvas').length, lc: /\blc/.test(t.className), bld: !!b && b.getBoundingClientRect().width > 0 && getComputedStyle(b).display !== 'none' };
  });
  check('街景：像素平面圖當底、沒有斜視角／舞台畫布、建築可點', town.bg && !town.iso && !town.canvas && !town.lc && town.bld, town);
  if (SHOTS) await p.screenshot({ path: path.join(SHOTS, 'artdefault-town.png') });
  await p.click('[data-testid=bld-hy_inn]'); await p.waitForTimeout(300);
  check('點客棧直接進去', await p.evaluate(() => window.SHL.state.townTab === 'hy_inn'), await p.evaluate(() => window.SHL.state.townTab));
  await p.goto(base + '?seed=1&origin=drifter&fresh=1'); await p.waitForSelector('[data-testid=town]');

  await p.click('[data-testid=btn-leave]'); await p.waitForSelector('[data-testid^=node-]'); await p.waitForTimeout(1500);
  const map = await p.evaluate(() => ({
    ink: !!(window.SHL_WMAP_INK && window.SHL_WMAP_INK.on()), nodes: document.querySelectorAll('[data-testid^=node-]').length,
    known: Object.keys(window.SHL_DATA.NODES).filter((id) => window.SHL.known(id)).length, only: !!(window.SHL_ISO && window.SHL_ISO.only()),
  }));
  check('世界地圖：像素地圖（水墨關）、不只灰窯鎮一個點', !map.ink && !map.only && map.nodes >= 8 && map.known >= 8, map);
  if (SHOTS) await p.screenshot({ path: path.join(SHOTS, 'artdefault-map.png') });
  const heavy = reqs.filter((u) => /pixi\.min|three\.min|img\/iso\//.test(u)).map((u) => u.split('/').slice(-2).join('/'));
  check('沒載 PixiJS、three.js、斜視角的圖', heavy.length === 0, heavy);
  check('console 0 error', errs.length === 0, errs.slice(0, 3));

  await browser.close(); srv.close();
  console.log(bad ? 'FAILED ' + bad : 'ALL PASS');
  process.exit(bad ? 1 : 0);
})();
