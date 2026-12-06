/* 《山海錄》iso-only 證據：進遊戲、從地圖進城時，畫面從載入到斜視角之間有沒有閃過平面街景（mumi 2026-12-06）。
 * 用法：node tests/evidence-iso-only.js [--root <要測的 repo 目錄>] [--out <輸出目錄>] [--ref]
 *   預設測本 repo，輸出到 docs/evidence/iso-only/run/；判斷用 tests/evidence-iso-only-judge.py。
 *   --ref：只拍平面街景的參考圖（要對舊版 repo 跑，例如 344b2f2 的 worktree；舊版在斜視角的圖載不到時會退回平面圖）→ <out>/ref-flat.png
 * 做法：headless Chromium 1280×720、deviceScaleFactor 1；裝成一般瀏覽器（navigator.webdriver＝false，舊版就是在這種情況下閃平面圖）；
 *   img/iso/ 每個檔延遲 DELAY ms（預設 1500）才回，模擬 GitHub Pages 的網路——本機伺服器太快，圖在第一次重繪前就到了，看不出閃不閃。
 *   兩段：A 進遊戲（?seed=1&origin=drifter&fresh=1，從載入到鎮上），3 秒後回地圖再點「進入此地」（圖已載好）；
 *   B 進城時圖還沒到（新開一頁、圖延遲 DELAY＋2000 ms；一進鎮就回地圖，再點「進入此地」）。（重新載入會直接回到鎮上，所以「進城」在同一頁裡做）
 *   每段錄 CDP screencast（畫面每重繪一次一幀，jpeg）＋頁內每個 requestAnimationFrame 記一次街景的 DOM 狀態（probe.json）。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const ROOT = path.resolve(arg('--root', path.resolve(__dirname, '..')));
const OUT = path.resolve(arg('--out', path.join(__dirname, '..', 'docs/evidence/iso-only/run')));
const REF = process.argv.includes('--ref');
const DELAY = +(process.env.DELAY || 1500);
let DELAY_B = 0;   // B 段另外設
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.json': 'application/json', '.bin': 'application/octet-stream' };
function serve() {
  const http = require('http');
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
// 頁內探針：每個 rAF 記一次街景（[data-testid=town]）的狀態
const PROBE = () => {
  window.__probe = []; const t0 = performance.now();
  const tick = () => {
    const t = document.querySelector('[data-testid=town]');
    const bg = t ? getComputedStyle(t).backgroundImage : '';
    window.__probe.push({ t: Math.round(performance.now() - t0), w: Date.now(), town: !!t, cls: t ? t.className : '', iso: !!(t && t.querySelector('[data-testid=isostage]')), bgimg: /url\(/.test(bg), scene: window.SHL && window.SHL.state ? window.SHL.state.scene : null });
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
};
const SPOOF = () => { Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }); };

(async () => {
  const srv = await serve(), base = 'http://127.0.0.1:' + srv.address().port + '/index.html';
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(SPOOF);
  fs.mkdirSync(OUT, { recursive: true });

  if (REF) {   // 舊版：斜視角的圖全部載不到、立體場景關掉（art=0）→ 一直停在平面圖
    const p = await ctx.newPage();
    await p.route(/img\/iso\//, (r) => r.abort());
    await p.goto(base + '?seed=1&origin=drifter&fresh=1&art=0'); await p.waitForSelector('[data-testid=town]'); await p.waitForTimeout(2500);
    const cls = await p.evaluate(() => document.querySelector('[data-testid=town]').className);
    await p.locator('[data-testid=town]').screenshot({ path: path.join(OUT, 'ref-flat.png') });
    console.log('ref-flat.png  town class=' + cls);
    await browser.close(); srv.close(); return;
  }

  if (process.argv.includes('--shots')) {   // 有畫面改動的三張 1280×720：等圖的空白底、載好的斜視角、圖載不到（只留空白底）
    const shot = async (name, route, wait) => {
      const p = await ctx.newPage(); if (route) await p.route(/img\/iso\//, route);
      await p.goto(base + '?seed=1&origin=drifter&fresh=1&fx=0', { waitUntil: 'domcontentloaded' }); await p.waitForSelector('[data-testid=town]'); await wait(p);
      await p.evaluate(() => { const b = document.querySelector('[data-testid=feel-banner]'); if (b) b.remove(); });
      await p.screenshot({ path: path.join(OUT, name) }); console.log(name + '  ' + await p.evaluate(() => document.querySelector('[data-testid=town]').className)); await p.close();
    };
    await shot('shot-wait.png', () => {}, (p) => p.waitForTimeout(800));   // 圖一直不回：等圖中
    await shot('shot-iso.png', null, (p) => p.waitForSelector('[data-testid=isostage]').then(() => p.waitForTimeout(800)));
    await shot('shot-fail.png', (r) => r.abort(), (p) => p.waitForTimeout(1500));
    await browser.close(); srv.close(); return;
  }

  const record = async (name, go, ms) => {
    const dir = path.join(OUT, name); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    const p = await ctx.newPage(); await p.addInitScript(PROBE);
    const dl = name === 'b-enter' ? DELAY_B : DELAY;
    await p.route(/img\/iso\//, async (r) => { await new Promise((z) => setTimeout(z, dl)); r.continue().catch(() => {}); });
    const cdp = await ctx.newCDPSession(p), frames = [];
    cdp.on('Page.screencastFrame', (f) => {
      const n = frames.length, file = 'c' + String(n).padStart(4, '0') + '.jpg';
      frames.push({ n, ts: f.metadata.timestamp, file }); fs.writeFileSync(path.join(dir, file), Buffer.from(f.data, 'base64'));
      cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
    });
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 85, maxWidth: 1280, maxHeight: 720, everyNthFrame: 1 });
    const t0 = Date.now() / 1000; await go(p); await p.waitForTimeout(ms);
    await cdp.send('Page.stopScreencast');
    const probe = await p.evaluate(() => window.__probe);
    const rect = await p.evaluate(() => { const t = document.querySelector('[data-testid=town]'), r = t && t.getBoundingClientRect(); return r && { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; });
    fs.writeFileSync(path.join(dir, 'frames.json'), JSON.stringify({ t0, frames }));
    fs.writeFileSync(path.join(dir, 'probe.json'), JSON.stringify(probe));
    fs.writeFileSync(path.join(dir, 'meta.json'), JSON.stringify({ name, delay: dl, rect, root: path.basename(ROOT), viewport: [1280, 720] }));
    console.log(name + ': ' + frames.length + ' 幀（screencast）、' + probe.length + ' 次 rAF 探針、街景框 ' + JSON.stringify(rect));
    return p;
  };
  const toMapAndBack = async (p, wait) => { await p.click('[data-testid=btn-leave]'); await p.waitForSelector('[data-testid=btn-enter]'); await p.waitForTimeout(wait); await p.click('[data-testid=btn-enter]'); };
  // A：進遊戲（圖延遲 DELAY）→ 鎮上；3 秒後回地圖、再點「進入此地」（圖已經載好）
  await record('a-start', async (p) => { await p.goto(base + '?seed=1&origin=drifter&fresh=1'); await p.waitForTimeout(3000); await toMapAndBack(p, 800); }, 2500);
  // B：從地圖進城時圖還沒到：圖延遲 DELAY＋2000；一進鎮就回地圖，再點「進入此地」
  const D0 = DELAY; DELAY_B = D0 + 2000;
  await record('b-enter', async (p) => { await p.goto(base + '?seed=1&origin=drifter&fresh=1', { waitUntil: 'domcontentloaded' }); await p.waitForSelector('[data-testid=town]'); await toMapAndBack(p, 300); }, 5000);
  await browser.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(2); });
