/* 依據：Game Art Director 2026-12-06 17:12 交辦（T-69 第③步）
 * Vinish billboard 截圖 harness。遊戲本身唯讀：--root 指向 feat/v2-move-2026-12-02 @ e8d4755 的工作副本（git archive 解出來即可），不改任何檔。
 *   git archive e8d47552b6c434158dfd41d7671939625ff89258 | tar -x -C <game>
 *   node research/vinish-sprite-trial/evidence/billboard/harness/run.js --root <game> [--out <dir>]
 * 本機 http 伺服器：/ → <game>（原封不動）；/__bb/ → 本證據目錄（overlay.js、assets/）。
 * headless Chromium 1280×720、deviceScaleFactor 1（devicePixelRatio 1）。
 * 場景：灰窯鎮 → 石記鐵鋪室內（SHL.state.townTab='hy_smith'，同 tests/e2e-devart4.js 的進屋方式）。
 * 時間：SHL.state.t＝當日 h×60 分（同 tests/e2e-devart4.js 的 at()）；時段由遊戲 js/time.js phaseOf 決定：08:00–16:59 day、17:00–19:59 dusk。
 *   白天 12:00（t=720）、黃昏 18:00（t=1080）。網址參數 ?seed=1&origin=drifter&fresh=1&fx=0（fx=0：不演動畫，畫面靜止）。
 * 每個時段兩張：<ph>_clean.png（只有遊戲本身，量地面用）、<ph>_full.png（加上立牌，交付截圖）。另存 placement_<ph>.json。 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const ROOT = path.resolve(arg('--root', '.'));
const BB = path.resolve(__dirname, '..');
const OUT = path.resolve(arg('--out', path.join(BB, 'shots')));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.json': 'application/json' };
const SPR = JSON.parse(fs.readFileSync(path.join(BB, 'assets', 'sprites.json'), 'utf8'));

// 站位（室內可走格的格中心；SHL_ISO._t.free(room) 為真的格）：Vinish、遊戲鐵匠（居民圖同一列）立牌、H20 參考立牌；主角挪到旁邊
const POS = { vinish: [4.5, 20.5], folk_smith: [5.5, 19.5], h20: [2.5, 19.5], pc: [4.5, 22.5] };
const HOURS = { day: 12, dusk: 18 };

function serve() {
  return new Promise((res) => {
    const srv = require('http').createServer((req, resp) => {
      let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/index.html';
      let base = ROOT; if (p.startsWith('/__bb/')) { base = BB; p = p.slice(5); }
      const f = path.join(base, p);
      if (!f.startsWith(base) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { resp.writeHead(404); return resp.end('404'); }
      resp.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(resp);
    });
    srv.listen(0, '127.0.0.1', () => res(srv));
  });
}

(async () => {
  if (!fs.existsSync(path.join(ROOT, 'js', 'ui_localiso.js'))) throw new Error('--root 不是遊戲目錄：' + ROOT);
  fs.mkdirSync(OUT, { recursive: true });
  const log = []; const L = (...a) => { const s = a.map((x) => (typeof x === 'string' ? x : JSON.stringify(x))).join(' '); log.push(s); console.log(s); };
  const srv = await serve(), base = 'http://127.0.0.1:' + srv.address().port;
  const browser = await chromium.launch();
  L('chromium', browser.version(), 'root', ROOT);
  for (const ph of Object.keys(HOURS)) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => L('[pageerror]', e.message));
    await page.goto(base + '/index.html?seed=1&origin=drifter&fresh=1&fx=0');
    await page.waitForSelector('[data-testid=isostage]'); await page.waitForTimeout(1500);
    await page.evaluate((h) => { const G = window.SHL, S = G.state; S.t = Math.floor(S.t / 1440) * 1440 + h * 60; S.townTab = 'hy_smith'; G._k.emit(); }, HOURS[ph]);
    await page.waitForFunction(() => { const s = window.SHL_ISO.state(); return s && s.view === 'inside'; });
    await page.waitForFunction(() => Array.from(document.querySelectorAll('[data-testid=isostage] img')).every((i) => i.complete && i.naturalWidth > 0));
    await page.evaluate((p) => window.SHL_ISO._t.place(p[0], p[1]), POS.pc);
    await page.mouse.move(1270, 710); await page.waitForTimeout(1200);
    const info = await page.evaluate(() => {
      const S = window.SHL.state, st = window.SHL_ISO.state(), figs = [];
      document.querySelectorAll('[data-testid=isostage] ~ *, .bpbody *, body *').forEach((e) => { if (e._iso && !figs.some((q) => q.el === e)) figs.push({ el: e, f: e._iso }); });
      return { t: S.t, clock: window.SHL.fmtClock ? window.SHL.fmtClock(S.t) : null, phaseOf: window.SHL.phaseOf(S.t), iso: st, dpr: window.devicePixelRatio,
               isOpen: window.SHL.isOpen('hy_smith'), figs: figs.map((q) => ({ id: q.f.id, row: q.f.row, c: q.f.c, r: q.f.r, testid: q.el.getAttribute('data-testid'), title: q.el.getAttribute('title') || q.el.getAttribute('aria-label') })),
               folk_who: window.SHL_ISO_DATA.folk.who, imgs: Array.from(document.querySelectorAll('[data-testid=isostage] img')).map((i) => i.getAttribute('src').replace(/^https?:\/\/[^/]+\//, '')) };
    });
    L(ph, 'state', info);
    await page.screenshot({ path: path.join(OUT, ph + '_clean.png') });
    // 遊戲鐵匠：居民圖 np_shigan（石敢，tools/folk/folk.py 模板「鐵匠」）那一列；屋裡掌櫃若用別列，照實記在 log
    const smithRow = info.folk_who.np_shigan;
    await page.addScriptTag({ url: base + '/__bb/harness/overlay.js' });
    const figs = [
      { id: 'vinish', src: '/__bb/assets/vinish_A_S_stand_pad5.png', w: SPR.vinish.size[0], h: SPR.vinish.size[1], ax: SPR.vinish.foot_anchor[0], ay: SPR.vinish.foot_anchor[1], c: POS.vinish[0], r: POS.vinish[1] },
      { id: 'folk_smith', src: '/img/iso/folk.png', sx: 0, sy: smithRow * 58, w: 40, h: 58, ax: 20, ay: 58, c: POS.folk_smith[0], r: POS.folk_smith[1] },   // 同 drawFig：sx=foot−20、sy=foot−58（正面站＝第 0 格）
      { id: 'h20', src: '/__bb/assets/h20_S_stand.png', w: SPR.h20.size[0], h: SPR.h20.size[1], ax: SPR.h20.foot_anchor[0], ay: SPR.h20.foot_anchor[1], c: POS.h20[0], r: POS.h20[1] },
    ];
    const placed = await page.evaluate((f) => window.__BB.draw(f), figs);
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(OUT, ph + '_full.png') });
    fs.writeFileSync(path.join(OUT, 'placement_' + ph + '.json'), JSON.stringify({ phase: ph, hour: HOURS[ph], game_state: info, smith_row: smithRow, figs: figs.map((f) => Object.assign({}, f, placed.find((p) => p.id === f.id))) }, null, 1));
    L(ph, 'placed', placed.map((p) => ({ id: p.id, foot_page: p.foot_page, sprite_page: p.sprite_page, tint: p.tint })));
    await ctx.close();
  }
  await browser.close(); srv.close();
  fs.writeFileSync(path.join(OUT, 'run.log'), log.join('\n') + '\n');
})().catch((e) => { console.error(e); process.exit(1); });
