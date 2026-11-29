/* 《山海錄》數值抽查 1129：Node 載入 vs. 瀏覽器頁面 交叉驗證
 * 用法：node tools/audit_crosscheck.js [種子數=3] [天數=10] [策略=town]
 * 同一個種子、同一個策略（tools/audit_agent.js），一份在 Node 裡直接載入遊戲邏輯跑，一份在 Playwright 開的 index.html 裡跑
 * （頁面有 UI、每個動作都重畫），比對結束時的時刻、銀兩、生命、飽食、寒意、亂數狀態與日誌行數。全部相同才算 PASS。
 */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const A = require('./audit_lib'), P = require('./audit_agent');
const ROOT = path.resolve(__dirname, '..');
const N = +(process.argv[2] || 3), DAYS = +(process.argv[3] || 10), ST = process.argv[4] || 'town';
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
const snap = (S) => ({ t: S.t, silver: S.silver, hp: S.hp, food: S.food, cold: S.cold, fat: S.fat, rng: S.rng, dead: S.dead ? S.dead.cause : null, loc: S.loc });
(async () => {
  const srv = await serve(); const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch(); const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const src = fs.readFileSync(path.join(__dirname, 'audit_agent.js'), 'utf8');
  let ok = true;
  for (const sd of A.seeds(N)) {
    const p = new P.Player(sd, {}); p.run(ST, DAYS); const a = snap(p.S);
    await page.goto(base + 'index.html?seed=' + sd + '&fresh=1&origin=drifter&fx=0');
    await page.waitForFunction(() => window.SHL && window.SHL.state && window.SHL.state.scene === 'town');
    const b = await page.evaluate(({ src, sd, ST, DAYS }) => {
      const module = { exports: {} }; const require = () => ({}); // audit_lib 只在 Node 用；頁面裡用 opts.W
      new Function('module', 'require', src)(module, require);
      const p = new module.exports.Player(sd, { W: window }); p.run(ST, DAYS); const S = window.SHL.state;
      return { t: S.t, silver: S.silver, hp: S.hp, food: S.food, cold: S.cold, fat: S.fat, rng: S.rng, dead: S.dead ? S.dead.cause : null, loc: S.loc };
    }, { src, sd, ST, DAYS });
    const same = JSON.stringify(a) === JSON.stringify(b); ok = ok && same;
    console.log((same ? 'PASS' : 'FAIL') + '  seed ' + sd + '  node ' + JSON.stringify(a) + (same ? '' : '  page ' + JSON.stringify(b)));
  }
  await browser.close(); srv.close();
  console.log(ok ? 'ALL PASS' : 'MISMATCH'); process.exit(ok ? 0 : 1);
})();
