/* 《山海錄》DEV-ART3-a：立體場景試作（灰窯鎮、赤石廢礦；Node + Playwright，headless Chromium）。
 * 用法：node tests/e2e-devart3a.js [--shots]
 *   --shots  另存給製作人看的截圖（1280×720、JPEG、每張 ≤300KB）至 docs/evidence/shots-devart3a-1201/
 * 涵蓋：預設（不帶 art=3）不載 three.js、畫面照舊（js/ui_local.js 的 PixiJS 那套）；
 *   ?art=3：兩處畫得出來（畫布有東西、不是全黑全白）；spot-*、gpt-*、bld-*、bld-gate、act-*、npc-*、local-pc 都在、點了照舊；
 *   bld-* 可點框（名牌）對在投影出來的房子上；主角走到房子後面被擋住（比對有沒有主角的兩張圖）、站在空地看得到；
 *   夜裡燈亮、下雨有雨絲與積水；區內走動（不帶 fx=0）主角在場景裡走過去、可跳過、結算跟 fx=0 一樣；走動與閒置時每幀 ≤50ms（頭 3 幀除外）；
 *   three.js 載不到 → 退回原本的畫面、照樣點得到；選單開關；console 0 error。 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { frameOk, frameTxt } = require('./lib-frames');   // DEV-ART3-f：每幀計時統一量法（中位數 ≤50ms、>100ms 的幀 ≤5%）

const ROOT = path.resolve(__dirname, '..');
const SHOTS = path.join(ROOT, 'docs/evidence/shots-devart3a-1201');
const WANT_SHOTS = process.argv.includes('--shots');
const SEED = 20261129;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png' };
function serve() {
  return new Promise((res) => {
    const srv = http.createServer((req, resp) => {
      let p = decodeURIComponent(req.url.split('?')[0]);
      if (p === '/') p = '/index.html';
      const f = path.join(ROOT, p);
      if (!f.startsWith(ROOT) || !fs.existsSync(f)) { resp.writeHead(404); return resp.end('404'); }
      resp.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(resp);
    });
    srv.listen(0, '127.0.0.1', () => res(srv));
  });
}
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
async function s3Ready(page) { for (let i = 0; i < 300; i++) { const s = await page.evaluate(() => window.SHL_STAGE3D.status()); if (s !== 'loading') return s; await page.waitForTimeout(40); } return 'timeout'; }
const at = (page, id, hour, wx) => page.evaluate(([id, hour, wx]) => { const G = window.SHL, S = G.state; if (hour !== undefined) S.t = Math.floor(S.t / 1440) * 1440 + hour * 60; window.SHL_TIME._force(wx ? { wx } : {}); S.loc = id; S.townTab = null; S.street = null; S.overlay = null; S.scene = window.SHL_DATA.PLACES[id] ? 'town' : 'wild'; G._k.emit(); }, [id, hour, wx]);
// 合併 v2 那條線以後灰窯街上只剩老礦工（說書人、乞兒拿掉），他白天下礦：關掉作息（同 tests/e2e-devart3b.js），街上才有人可以驗
async function open(page, url) { await page.goto(url); await page.waitForSelector('[data-testid=town]'); await page.evaluate(() => { window.SHL._debug.season(false); window.SHL._k.emit(); }); await page.waitForTimeout(100); }
// 畫布的像素統計（3D 畫布開著 preserveDrawingBuffer）：平均亮度、標準差、不同顏色數
const canvasStat = (page) => page.evaluate(() => {
  const c = document.querySelector('[data-testid=stage3d]'); if (!c) return null;
  const k = document.createElement('canvas'); k.width = 199; k.height = Math.round(c.height / 4); const g = k.getContext('2d'); g.drawImage(c, 0, 0, k.width, k.height);
  const d = g.getImageData(0, 0, k.width, k.height).data; let s = 0, s2 = 0; const cols = new Set();
  for (let i = 0; i < d.length; i += 4) { const l = (d[i] + d[i + 1] + d[i + 2]) / 3; s += l; s2 += l * l; cols.add((d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4)); }
  const n = d.length / 4, m = s / n; return { mean: Math.round(m), sd: Math.round(Math.sqrt(s2 / n - m * m)), cols: cols.size };
});
const clickCheck = (page, sel) => page.evaluate((sel) => {
  const els = Array.from(document.querySelectorAll(sel)).filter((e) => e.offsetParent !== null), bad = [];
  els.forEach((e) => { const r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!t || !(t === e || e.contains(t))) bad.push([e.dataset.testid || e.className, t && (t.dataset.testid || t.className)]); });
  return { n: els.length, bad };
}, sel);
// 量 ms 毫秒內每一幀的間隔（頭 3 幀除外）
const frames = (page, ms) => page.evaluate((ms) => new Promise((res) => { const fr = []; let last = performance.now(); const t0 = last; const f = (t) => { fr.push(t - last); last = t; if (t - t0 > ms) return res(fr.slice(3)); requestAnimationFrame(f); }; requestAnimationFrame(f); }), ms);
const walkOut = (page, maxMs) => page.evaluate((maxMs) => new Promise((res) => {
  const t0 = performance.now(), fr = [], ts = []; let last = t0;
  const f = (t) => { fr.push(t - last); last = t; const e = document.querySelector('[data-testid=walker-pc]'); if (e) ts.push(+e.dataset.t); if (!window.SHL_LOCAL3D.walking() || performance.now() - t0 > maxMs) return res({ ms: Math.round(performance.now() - t0), fr: fr.slice(3), ts }); requestAnimationFrame(f); };
  requestAnimationFrame(f);
}), maxMs || 9000);

(async () => {
  const srv = await serve();
  const root = 'http://127.0.0.1:' + srv.address().port + '/index.html?seed=' + SEED + '&fresh=1&origin=drifter&walk=0';
  const browser = await chromium.launch();
  const consoleErrors = [];
  const watch = (page) => { page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); }); page.on('pageerror', (e) => consoleErrors.push('pageerror: ' + e.message)); };
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });

  // ===== 1. 預設（不帶 art=3）：不載 three.js、照舊 =====
  const p0 = await ctx.newPage(); watch(p0);
  const req0 = []; p0.on('request', (r) => req0.push(r.url()));
  await open(p0, root + '&fx=0');
  await at(p0, 'chishi', 10); await p0.waitForTimeout(400);
  await at(p0, 'huiyao', 10); await p0.waitForTimeout(400);
  const d0 = await p0.evaluate(() => ({ three: typeof window.THREE, s3: window.SHL_STAGE3D.status(), on: window.SHL_LOCAL3D.on(), c3: !!document.querySelector('[data-testid=stage3d]'), lc3: !!document.querySelector('.lc3'), st2: (window.SHL_LOCAL.state() || {}).stage, menu: document.querySelector('[data-testid=stage3d-art]') }));
  check('自動化測試不帶 art=3：three.js 沒被載入（沒有請求、沒有 window.THREE）、沒有 3D 畫布', d0.three === 'undefined' && d0.s3 === 'off' && !d0.on && !d0.c3 && !d0.lc3 && !req0.some((u) => /three/.test(u)), d0);
  // 2026-12-06 平面街景拿掉：灰窯鎮只有斜視角（js/ui_localiso.js），不再是 PixiJS 舞台
  check('預設：灰窯鎮是斜視角街景（js/ui_localiso.js）', !!(await p0.waitForSelector('[data-testid=isostage]', { timeout: 15000 }).catch(() => null)) && !d0.st2, d0.st2);
  await p0.click('[data-testid=btn-menu]').catch(() => {});
  await p0.evaluate(() => { window.SHL.state.overlay = 'menu'; window.SHL._k.emit(); });
  const mt = await p0.textContent('[data-testid=stage3d-art]').catch(() => '');
  check('選單有「立體場景」一項；自動化測試沒指定時照舊不開', /立體場景：關/.test(mt), mt);
  await p0.close();
  // 玩家的預設（不是自動化）：開；選單關掉後記住
  const cx1 = await browser.newContext({ viewport: { width: 1280, height: 720 } }); await cx1.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
  const p1 = await cx1.newPage(); watch(p1); await open(p1, root + '&fx=0');
  // 灰窯鎮是斜視角、用不到立體場景，所以 three.js 要到斜視角沒做的地點才載（以前是斜視角的圖還在載時先退給立體場景，才順便載了）
  await at(p1, 'chishi', 10);
  check('玩家預設（不帶 art、沒存過選擇）：立體場景開、到赤石廢礦就緒', await p1.evaluate(() => window.SHL_STAGE3D.wanted()) && (await s3Ready(p1)) === 'ready');
  await p1.evaluate(() => window.SHL_STAGE3D.toggle()); await open(p1, root + '&fx=0');
  check('選單關掉後重開：記住不開', await p1.evaluate(() => !window.SHL_STAGE3D.wanted() && window.SHL_STAGE3D.status() === 'off'));
  await cx1.close();

  // ===== 2. ?art=3、fx=0：灰窯鎮 =====
  const base = root + '&art=3';
  const pg = await ctx.newPage(); watch(pg);
  await open(pg, base + '&fx=0');
  check('?art=3：three.js 載入、立體場景就緒', (await s3Ready(pg)) === 'ready' && await pg.evaluate(() => typeof window.THREE === 'object' && window.THREE.REVISION === '147'));
  await at(pg, 'huiyao', 10); await pg.waitForTimeout(200);
  const h1 = await pg.evaluate(() => {
    const st = window.SHL_LOCAL3D.state(), el = document.querySelector('[data-testid=town]'), er = el.getBoundingClientRect(), c = el.querySelector('[data-testid=stage3d]'), cr = c && c.getBoundingClientRect();
    const box = (e) => { const r = e.getBoundingClientRect(); return { x: Math.round(r.left - er.left), y: Math.round(r.top - er.top), w: Math.round(r.width), h: Math.round(r.height) }; };
    const B = window.SHL.place().buildings.concat(['gate']);
    return { st, cover: !!cr && Math.abs(cr.left - er.left) < 1 && Math.abs(cr.top - er.top) < 1 && Math.abs(cr.width - er.width) < 2 && Math.abs(cr.height - er.height) < 2, pix: !!document.querySelector('[data-testid=stage]'),
      blds: B.map((id) => { const e = el.querySelector('[data-testid="bld-' + id + '"]'), s = st.blds.find((q) => q.id === id), sp = e && e.querySelector('span'); return { id, dom: e && box(e), s, lab: sp && box(sp) }; }),
      npcs: Array.from(el.querySelectorAll('[data-testid^=npc-]')).map((e) => [e.dataset.testid, box(e)]), spots: Array.from(el.querySelectorAll('[data-testid^=spot-]')).map((e) => e.dataset.testid), pc: !!el.querySelector('[data-testid=local-pc]'), lc: el.classList.contains('lc3') };
  });
  check('灰窯鎮：3D 畫布蓋滿上半部、外框 lc3、沒有 PixiJS 舞台', h1.cover && h1.lc && !h1.pix && h1.st.area === 'huiyao' && h1.st.stage, { cover: h1.cover, pix: h1.pix });
  const cs1 = await canvasStat(pg);
  check('灰窯鎮畫得出來：畫布不是全黑全白、有層次（平均 ' + cs1.mean + '、標準差 ' + cs1.sd + '、' + cs1.cols + ' 色）', cs1.mean > 30 && cs1.mean < 225 && cs1.sd > 18 && cs1.cols > 60, cs1);
  check('testid 都在：7 棟 bld-*、bld-gate、npc-*、spot-*（3 個）、local-pc', h1.blds.length === 8 && h1.blds.every((b) => b.dom && b.s) && h1.npcs.length >= 1 && h1.spots.length === 3 && h1.pc, { blds: h1.blds.map((b) => b.id + (b.dom ? '' : '✗')), npcs: h1.npcs.length, spots: h1.spots });
  check('bld-* 可點框對到投影出來的房子（外框 ±1px）、房子正面的中心落在框裡', h1.blds.every((b) => Math.abs(b.dom.x - b.s.x) <= 1 && Math.abs(b.dom.y - b.s.y) <= 1 && Math.abs(b.dom.w - b.s.w) <= 1 && Math.abs(b.dom.h - b.s.h) <= 1 && b.s.c[0] > b.dom.x && b.s.c[0] < b.dom.x + b.dom.w && b.s.c[1] > b.dom.y && b.s.c[1] < b.dom.y + b.dom.h), h1.blds.map((b) => [b.id, b.dom, b.s && b.s.c]));
  check('名牌立在自己的房子上方（水平置中 ±2px、在框的上緣）', h1.blds.every((b) => b.lab && Math.abs(b.lab.x + b.lab.w / 2 - (b.dom.x + b.dom.w / 2)) <= 2 && b.lab.y + b.lab.h <= b.dom.y + 2), h1.blds.map((b) => [b.id, b.lab && b.lab.x + b.lab.w / 2, b.dom.x + b.dom.w / 2]));
  const k1 = await clickCheck(pg, '[data-testid=town] [data-testid^=npc-], [data-testid=town] [data-testid^=spot-], [data-testid=town] .bld > span');
  check('名牌、街上的人、小地點名牌：點中心點得到自己', k1.bad.length === 0 && k1.n >= 12, k1);
  await pg.click('[data-testid=bld-hy_inn] > span');
  check('點客棧的名牌＝進客棧（跟現在一樣）', await pg.evaluate(() => window.SHL.state.townTab === 'hy_inn'));
  await pg.evaluate(() => window.SHL.setTab(null));
  check('進建築時 3D 畫布拿下、回到街上接回', await pg.evaluate(() => !!document.querySelector('[data-testid=town] [data-testid=stage3d]') && window.SHL_LOCAL3D.state().here === 'huiyao'));
  const npc = h1.npcs[0][0];
  await pg.click('[data-testid=' + npc + ']'); await pg.click('[data-testid=o3m-more]'); for (let i = 0; i < 80 && await pg.evaluate(() => window.SHL_LOCAL3D.walking()); i++) await pg.waitForTimeout(50);   // DEV-UI2-c：點人先彈小選單，「更多…」＝走過去開對話
  check('點街上的人＝小選單「更多…」跟他說話（' + npc + '）', await pg.evaluate((n) => window.SHL.state.street === n.replace('npc-', ''), npc));
  await pg.evaluate(() => { window.SHL.state.street = null; window.SHL._k.emit(); });
  // 遮擋：主角走到客棧後面（DEV-ART3-b 房子縮小、人放大後，最高的客棧才擋得住整個人）
  const occ = await pg.evaluate(() => { const T = window.SHL_LOCAL3D._t; T.place(7.2, -8.0, 3); const a = T.vis(); T.place(1.7, 1.9, 0); const b = T.vis(); return { behind: a, open: b }; });
  check('主角走到客棧後面：完全被房子擋住（看得到的像素 ' + occ.behind.seen + '／' + occ.behind.all + '）', occ.behind.all > 60 && occ.behind.seen === 0, occ.behind);
  check('主角站在井邊空地：整個看得到（' + occ.open.seen + '／' + occ.open.all + '）', occ.open.all > 60 && occ.open.frac > 0.95, occ.open);
  // 夜、雨
  await at(pg, 'huiyao', 22); await pg.waitForTimeout(150);
  const n1 = await pg.evaluate(() => { const W = window.SHL_LOCAL3D._t.W(); return { mood: document.querySelector('[data-testid=town]').getAttribute('data-mood'), lamps: W.lights.filter((l) => l.intensity > 0.5).length, win: W.winMats[0].emissiveIntensity, sun: W.sun.intensity, pcLamp: W.pcLamp.intensity }; });
  const cs2 = await canvasStat(pg);
  check('夜裡：整個壓暗（平均亮度 ' + cs1.mean + ' → ' + cs2.mean + '）、燈籠窗窯火的點光亮著（' + n1.lamps + ' 盞）、窗亮、主角提燈', /night/.test(n1.mood) && cs2.mean < cs1.mean * 0.6 && n1.lamps >= 6 && n1.win > 0.5 && n1.pcLamp > 0, n1);
  await at(pg, 'huiyao', 14, 'rain'); await pg.waitForTimeout(150);
  const r1 = await pg.evaluate(() => { const W = window.SHL_LOCAL3D._t.W(); return { mood: document.querySelector('[data-testid=town]').getAttribute('data-mood'), rain: W.rain.visible, puddles: W.puddles.filter((p) => p.visible).length, wet: W.ground.material === W.wetMat }; });
  check('下雨：雨絲、積水反光、地面濕', /rain/.test(r1.mood) && r1.rain && r1.puddles >= 3 && r1.wet, r1);
  await at(pg, 'huiyao', 10);
  // 鎮外的小地點（fx=0：直接換）
  await pg.click('[data-testid=spot-gd12]');
  const e1 = await pg.evaluate(() => { const S = window.SHL.state, st = window.SHL_LOCAL3D.state(); return { loc: S.loc, scene: S.scene, st: st && [st.area, st.here, st.view], c: !!document.querySelector('[data-testid=wild] [data-testid=stage3d]'), walking: window.SHL_LOCAL3D.walking(), tag: (document.querySelector('[data-testid=wild] [aria-current=true]') || {}).dataset }; });
  check('fx=0：點 spot-gd12 直接到窯工棚戶（野外畫面、立體場景照樣是灰窯鎮）、沒有走動', e1.loc === 'gd12' && e1.scene === 'wild' && e1.st.join() === 'huiyao,gd12,wild' && e1.c && !e1.walking, e1);
  const k2 = await clickCheck(pg, '[data-testid=wild] [data-testid^=spot-], [data-testid=wild] .gpt, [data-testid=wild] > .bld');
  check('鎮外一角：名牌、營火、棚戶的建築小牌子點得到自己', k2.bad.length === 0 && k2.n >= 4, k2);

  // ===== 3. 赤石廢礦 =====
  await at(pg, 'chishi', 10); await pg.waitForTimeout(150);
  const c1 = await pg.evaluate(() => {
    const st = window.SHL_LOCAL3D.state(), el = document.querySelector('[data-testid=wild]'), er = el.getBoundingClientRect();
    const tags = Array.from(el.querySelectorAll('[data-testid^=spot-]')).map((b) => { const r = b.getBoundingClientRect(); return { id: b.dataset.v, x: Math.round(r.left - er.left + r.width / 2), y: Math.round(r.top - er.top) }; });
    const pc = el.querySelector('[data-testid=local-pc]').getBoundingClientRect();
    return { st, tags, sites: window.SHL_SITES.inArea('chishi').concat(['chishi']).sort(), acts: document.querySelectorAll('[data-testid=wild-acts] [data-testid^=act-]').length, gpt: el.querySelectorAll('[data-testid^=gpt-]').length, pc: { x: Math.round(pc.left - er.left + pc.width / 2), y: Math.round(pc.bottom - er.top) }, c: !!el.querySelector('[data-testid=stage3d]') };
  });
  const cs3 = await canvasStat(pg);
  check('赤石廢礦畫得出來：3D 畫布在野外畫面底下，不是全黑全白（平均 ' + cs3.mean + '、標準差 ' + cs3.sd + '）', c1.c && c1.st.area === 'chishi' && cs3.mean > 30 && cs3.mean < 225 && cs3.sd > 18 && cs3.cols > 60, cs3);
  check('5 個小地點（以 SHL_SITES 為準）各有名牌、各在自己的位置（彼此至少隔 60px）', c1.tags.map((t) => t.id).sort().join() === c1.sites.join() && c1.tags.every((a, i) => c1.tags.every((b, j) => i === j || Math.hypot(a.x - b.x, a.y - b.y) > 60)), c1.tags);
  check('主角站在目前那個（赤石廢礦）的名牌底下', (() => { const t = c1.tags.find((q) => q.id === 'chishi'); return Math.abs(t.x - c1.pc.x) < 80 && c1.pc.y > t.y; })(), { pc: c1.pc, tag: c1.tags.find((q) => q.id === 'chishi') });
  check('下方行動鈕照舊（act-* 6 個）、採集點在', c1.acts === 6 && c1.gpt >= 2, c1);
  const k3 = await clickCheck(pg, '[data-testid=wild] [data-testid^=spot-], [data-testid=wild] .gpt, [data-testid=wild] [data-testid=btn-leave]');
  check('名牌、採集點、離開：點中心點得到自己', k3.bad.length === 0 && k3.n >= 8, k3);
  const g1 = await pg.evaluate(() => ({ t: window.SHL.state.t, n: window.SHL.nodeState('chishi').pts.m1 }));
  await pg.click('[data-testid=gpt-m1]');
  const g2 = await pg.evaluate(() => ({ t: window.SHL.state.t, n: window.SHL.nodeState('chishi').pts.m1, loc: window.SHL.state.loc }));
  check('點採集點照舊（花時間、少一份、人還在原地）', g2.t > g1.t && g2.n === g1.n - 1 && g2.loc === 'chishi', [g1, g2]);
  await pg.click('[data-testid=spot-yk08]');
  const y8 = await pg.evaluate(() => { const st = window.SHL_LOCAL3D.state(), el = document.querySelector('[data-testid=wild]'), er = el.getBoundingClientRect(); return { loc: window.SHL.state.loc, here: st.here, cur: (el.querySelector('[aria-current=true]') || {}).dataset, blds: Array.from(el.querySelectorAll(':scope > .bld')).length, pc: st.pc }; });
  check('點 spot-yk08 到赤石礦戶：主角換到礦戶那邊、礦戶的建築小牌子出現', y8.loc === 'yk08' && y8.here === 'yk08' && y8.cur && y8.cur.v === 'yk08' && y8.blds === 2 && y8.pc.x < 300, y8);
  await at(pg, 'chishi', 22); await pg.waitForTimeout(150);
  const cs4 = await canvasStat(pg);
  check('赤石廢礦夜裡壓暗（' + cs3.mean + ' → ' + cs4.mean + '）', cs4.mean < cs3.mean * 0.6, cs4);
  // 其他地方照舊
  await at(pg, 'zz18', 10);   // DEV-ART3-n：驛站也有立體場景了，改看第二區的鹽井村
  check('其他地方不動（第二區的鹽井村沒有立體場景）', await pg.evaluate(() => !document.querySelector('[data-testid=stage3d]') && !window.SHL_LOCAL3D.on() && !document.querySelector('.lc3')));
  const b1 = await pg.evaluate(() => { const S = window.SHL.state; S.loc = 'chishi'; S.scene = 'wild'; window.SHL._k.emit(); return window.SHL_LOCAL3D._t.bench(10); });
  console.log('      量一幀（fx=0、赤石廢礦）：' + JSON.stringify(b1));
  await pg.close();

  // ===== 4. 區內走動（不帶 fx=0） =====
  const pf = await ctx.newPage(); watch(pf);
  await open(pf, base); await s3Ready(pf);
  await at(pf, 'huiyao', 10); await pf.waitForTimeout(300);
  const idle = await frames(pf, 1500);
  const fI = frameOk(idle); check('閒置（煙、燈籠、塵在動）：每幀中位數 ≤50ms、>100ms 的幀 ≤5%（' + frameTxt(fI) + '）', fI.ok, { level: await pf.evaluate(() => window.SHL_STAGE3D.level()), long: idle.filter((x) => x > 50).map(Math.round) });
  const pre = await pf.evaluate(() => { const T = window.SHL_LOCAL3D._t; const W = T.W(); return W.smoke[0].geometry.attributes.position.getY(0); });
  await pf.waitForTimeout(300);
  check('閒置時窯煙在動', await pf.evaluate((y) => window.SHL_LOCAL3D._t.W().smoke[0].geometry.attributes.position.getY(0) !== y, pre));
  await pf.click('[data-testid=spot-gd12]');
  const ws = await pf.evaluate(() => { const T = window.SHL._k.HOOKS.lastTrip; return { walking: window.SHL_LOCAL3D.walking(), L: window.SHL_LOCAL3D.state().walk.L, exp: window.SHL_TRIP._t.lengthOf(T.hours), el: !!document.querySelector('[data-testid=walker-pc]'), veil: !!document.querySelector('[data-testid=local-veil]'), loc: window.SHL.state.loc }; });
  check('不帶 fx=0：點 spot-gd12 → 主角在場景裡走過去（walker-pc），長度照趕路公式（' + ws.exp + ' 秒）', ws.walking && ws.el && ws.veil && Math.abs(ws.L - ws.exp) < 1e-6 && ws.loc === 'gd12', ws);
  const cam0 = await pf.evaluate(() => window.SHL_LOCAL3D._t.W().cam.position.x);
  const wo = await walkOut(pf);
  const fmax = Math.max(...wo.fr);
  check('走完約 ' + ws.exp + ' 秒（實際 ' + wo.ms + 'ms），data-t 一路往前', Math.abs(wo.ms - ws.exp * 1000) <= 400 && wo.ts.length > 5 && wo.ts.every((v, i) => !i || v >= wo.ts[i - 1]), { ms: wo.ms, n: wo.ts.length });
  const fW = frameOk(wo.fr); void fmax; check('走動途中每幀中位數 ≤50ms、>100ms 的幀 ≤5%（頭 3 幀除外；' + frameTxt(fW) + '）', fW.ok, { long: wo.fr.filter((x) => x > 50).map(Math.round), n: wo.fr.length });
  const we = await pf.evaluate(() => ({ here: window.SHL_LOCAL3D.state().here, veil: !!document.querySelector('[data-testid=local-veil]'), cam: window.SHL_LOCAL3D._t.W().cam.position.x }));
  check('走到窯工棚戶：幕拿掉、鏡頭跟著往西挪了一點', we.here === 'gd12' && !we.veil && we.cam < cam0, { we, cam0 });
  await pf.click('[data-testid=spot-huiyao]');
  const sk = await pf.evaluate(() => { const v = document.querySelector('[data-testid=local-veil]'); if (!v) return null; const t = performance.now(); v.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); return { ms: Math.round(performance.now() - t), walking: window.SHL_LOCAL3D.walking(), loc: window.SHL.state.loc }; });
  check('點一下 100ms 內跳完', sk && sk.ms < 100 && !sk.walking && sk.loc === 'huiyao', sk);
  await pf.evaluate(() => { const S = window.SHL.state; if (S.scene === 'event') { S.event = null; S.scene = 'town'; } window.SHL._k.emit(); });
  await at(pf, 'chishi', 10); await pf.waitForTimeout(200);
  await pf.click('[data-testid=spot-yk12]');
  await pf.keyboard.press('Escape');
  check('Esc 跳完（赤石廢礦→南坑）', await pf.evaluate(() => !window.SHL_LOCAL3D.walking() && window.SHL.state.loc === 'yk12'));
  await pf.evaluate(() => window.SHL_TRIP._t.setMode('off'));
  await pf.click('[data-testid=spot-yk11]');
  check('選單「趕路演出：不演」：不播', await pf.evaluate(() => !window.SHL_LOCAL3D.walking() && window.SHL.state.loc === 'yk11'));
  await pf.evaluate(() => window.SHL_TRIP._t.setMode('full'));
  const rule = async (q) => {
    const p = await ctx.newPage(); watch(p); await open(p, base + q); await s3Ready(p); await at(p, 'chishi', 10); await p.waitForTimeout(100);
    for (const id of ['yk08', 'yk11']) { await p.click('[data-testid=spot-' + id + ']'); await p.evaluate(() => new Promise((r) => { const f = () => (window.SHL_LOCAL3D.walking() ? setTimeout(f, 50) : r()); f(); })); }
    const o = await p.evaluate(() => { const S = window.SHL.state; return { loc: S.loc, t: S.t, fat: S.fat, hp: S.hp, food: S.food }; }); await p.close(); return o;
  };
  const r0 = await rule('&fx=0'), r1x = await rule('');
  check('規則不動：同一個種子走兩步，播不播結算都一樣', JSON.stringify(r0) === JSON.stringify(r1x), [r0, r1x]);
  await pf.close();

  // ===== 5. 退回 =====
  const pb = await ctx.newPage(); pb.on('pageerror', (e) => consoleErrors.push('pageerror: ' + e.message));   // 擋掉 three.js 的那一筆「載入失敗」是預期的
  await pb.route('**/three.min.js', (r) => r.abort());
  const warns = []; pb.on('console', (m) => { if (m.type() === 'warning') warns.push(m.text()); });
  await open(pb, base + '&fx=0');
  await s3Ready(pb); await at(pb, 'chishi', 10); await pb.waitForTimeout(500);
  const fb = await pb.evaluate(() => ({ s3: window.SHL_STAGE3D.status(), c3: !!document.querySelector('[data-testid=stage3d]'), st2: (window.SHL_LOCAL.state() || {}).area, spots: document.querySelectorAll('[data-testid^=spot-]').length }));
  check('three.js 載不到：退回原本的畫面（js/ui_local.js 的地方場景）、名牌照舊、主控台說一聲', fb.s3 === 'failed' && !fb.c3 && fb.st2 === 'chishi' && fb.spots === 5 && warns.some((w) => /立體場景/.test(w)), fb);
  await pb.click('[data-testid=spot-yk08]');
  check('退回後點 spot-yk08 照樣走', await pb.evaluate(() => window.SHL.state.loc === 'yk08'));
  await pb.close();
  const pn = await ctx.newPage(); watch(pn);
  await pn.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, o) { return /webgl/.test(t) ? null : g.call(this, t, o); }; });
  await open(pn, base + '&fx=0'); await at(pn, 'huiyao', 10); await pn.waitForTimeout(200);
  check('沒有 WebGL：退回街上的建築框（平面圖已拿掉）、bld-* 照舊', await pn.evaluate(() => window.SHL_STAGE3D.status() === 'failed' && typeof window.THREE === 'undefined' && !document.querySelector('[data-testid=stage3d]') && document.querySelectorAll('[data-testid^=bld-]').length === 8));
  await pn.close();
  // 選單開關：打開後存起來、下次不帶網址也開
  const pm = await ctx.newPage(); watch(pm);
  await open(pm, root + '&fx=0');
  await pm.evaluate(() => { window.SHL.state.overlay = 'menu'; window.SHL._k.emit(); });
  await pm.click('[data-testid=stage3d-art]');
  const m1 = await pm.evaluate(() => ({ pref: localStorage.getItem('shl-art3'), txt: document.querySelector('[data-testid=stage3d-art]').textContent }));
  await pm.evaluate(() => { window.SHL.state.overlay = null; window.SHL._k.emit(); });
  check('選單打開立體場景：偏好存 1、按鈕寫「開」', m1.pref === '1' && /開/.test(m1.txt), m1);
  await at(pm, 'chishi', 10);   // 灰窯鎮只有斜視角；立體場景畫在斜視角沒做的地點
  check('打開後赤石廢礦換成立體場景', (await s3Ready(pm)) === 'ready' && await pm.evaluate(() => { window.SHL._k.emit(); return !!document.querySelector('[data-testid=stage3d]'); }));
  await pm.evaluate(() => localStorage.removeItem('shl-art3'));
  await pm.close();

  // ===== 6. 截圖 =====
  if (WANT_SHOTS) {
    fs.mkdirSync(SHOTS, { recursive: true });
    const sc = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    const p = await sc.newPage(); watch(p);
    await open(p, base + '&fx=0'); await s3Ready(p);
    const save = (f, buf) => { fs.writeFileSync(path.join(SHOTS, f), buf); const kb = Math.round(buf.length / 1024); check('截圖 ' + f + '（' + kb + 'KB ≤ 300KB）', kb <= 300); };
    const shot = async (f) => { await p.mouse.move(1270, 715); await p.waitForTimeout(250); save(f, await p.screenshot({ type: 'jpeg', quality: 80 })); };
    await at(p, 'huiyao', 10); await shot('devart3a-01-huiyao-day.jpg');
    await at(p, 'huiyao', 18); await shot('devart3a-02-huiyao-dusk.jpg');
    await at(p, 'huiyao', 22); await shot('devart3a-03-huiyao-night.jpg');
    await at(p, 'huiyao', 15, 'rain'); await shot('devart3a-04-huiyao-rain.jpg');
    await at(p, 'chishi', 10); await shot('devart3a-05-chishi-day.jpg');
    await at(p, 'chishi', 22); await shot('devart3a-06-chishi-night.jpg');
    await at(p, 'huiyao', 15); await p.evaluate(() => window.SHL_LOCAL3D._t.place(-6.6, -2.0, 1)); await shot('devart3a-07-behind-shrine.jpg');
    // 走動途中：從窯工棚戶穿過鎮上走到稅卡（另開一頁、不帶 fx=0）
    const w = await sc.newPage(); watch(w); await open(w, base); await s3Ready(w); await at(w, 'gd12', 10); await w.waitForTimeout(300);
    await w.click('[data-testid=spot-gd11]'); const L = await w.evaluate(() => (window.SHL_LOCAL3D.state().walk || {}).L || 0);
    await w.mouse.move(1270, 715); await w.waitForTimeout(Math.round(L * 520));
    save('devart3a-08-walk-across-town.jpg', await w.screenshot({ type: 'jpeg', quality: 80 })); await w.close();
    // 新舊對照：同一個地點、同一個時辰，預設（不帶 art=3）
    const q = await sc.newPage(); watch(q);
    await open(q, root + '&fx=0');
    for (let i = 0; i < 200 && !(await q.evaluate(() => (window.SHL_LOCAL.state() || {}).ground)); i++) await q.waitForTimeout(40);
    const shotQ = async (f) => { await q.mouse.move(1270, 715); await q.waitForTimeout(400); save(f, await q.screenshot({ type: 'jpeg', quality: 80 })); };
    await at(q, 'huiyao', 10); await shotQ('devart3a-09-compare-huiyao-old.jpg');
    await at(p, 'huiyao', 10); await shot('devart3a-09-compare-huiyao-new.jpg');
    await at(q, 'chishi', 10); await shotQ('devart3a-10-compare-chishi-old.jpg');
    await at(p, 'chishi', 10); await shot('devart3a-10-compare-chishi-new.jpg');
    await sc.close();
  }

  check('console 0 error', consoleErrors.length === 0, consoleErrors.slice(0, 5));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS' + (pass === results.length ? '' : '，' + (results.length - pass) + ' FAIL'));
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
