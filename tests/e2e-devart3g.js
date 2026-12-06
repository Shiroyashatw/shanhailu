/* 《山海錄》DEV-ART3-g：立體場景的野外互動「所見即所得」（以赤石廢礦為樣板；灰窯鎮鎮外棚戶、稅卡同一套）（Node + Playwright，headless Chromium）。
 * 用法：node tests/e2e-devart3g.js [--shots]
 *   --shots  另存給製作人看的截圖（1280×720、JPEG、每張 ≤300KB）至 docs/evidence/shots-devart3g-1201/
 * 涵蓋（都帶 ?art=3）：每個可互動物件的可點範圍 ≥ 56×56px、彼此重疊不超過兩成、不被名牌蓋住；採集點離主角的螢幕距離在 260px 內、在畫面中段；
 *   可互動與裝飾分得出來（讀像素：可互動物件腳下一圈亮環比外圍亮，裝飾沒有）；挖礦演出有碎塊、礦塊少一塊、留下碎渣、採盡的沒有亮環；
 *   生火後營地有火與暖色光池（讀像素）；演出中畫面還沒換（結算已做、日誌還沒出來），演完才換；fx=0 與選單「不演」直接到結果，結算跟不帶 art=3 點按鈕一樣；
 *   探查有看得見的入口（翻找處）；下方沒有橫幅式的行動清單（右下角一顆鍵盤小鈕），act-* 都在、展開後點得到；鍵盤 Tab＋Enter 做完一次採集與一次生火；
 *   testid 不重複；預設（不帶 art=3）照舊；閒置、滑鼠移動、演出時每幀 ≤50ms；console 0 error。 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { frameOk, frameTxt } = require('./lib-frames');   // DEV-ART3-f：每幀計時統一量法（中位數 ≤50ms、>100ms 的幀 ≤5%）

const ROOT = path.resolve(__dirname, '..');
const SHOTS = path.join(ROOT, 'docs/evidence/shots-devart3g-1201');
const WANT_SHOTS = process.argv.includes('--shots');
const SEED = 20261129;
const MIN = 56, NEAR = 260;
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
async function s3Ready(page) { for (let i = 0; i < 400; i++) { const s = await page.evaluate(() => window.SHL_STAGE3D.status()); if (s !== 'loading') return s; await page.waitForTimeout(40); } return 'timeout'; }
const at = (page, id, hour, wx) => page.evaluate(([id, hour, wx]) => { const G = window.SHL, S = G.state; if (hour !== undefined) S.t = Math.floor(S.t / 1440) * 1440 + hour * 60; window.SHL_TIME._force(wx ? { wx } : {}); S.loc = id; S.townTab = null; S.street = null; S.overlay = null; S.scene = window.SHL_DATA.PLACES[id] ? 'town' : 'wild'; G._k.emit(); }, [id, hour, wx]);
async function open(page, url) { await page.goto(url); await page.waitForSelector('[data-testid=town]'); }
const noProbe = (page) => page.addInitScript(() => { let v; Object.defineProperty(window, 'SHL_STAGE3D', { configurable: true, get: () => v, set: (x) => { x.probe = () => {}; v = x; } }); });
const snap = (page) => page.evaluate(() => { const S = window.SHL.state, ns = window.SHL.nodeState(S.loc); return JSON.stringify({ t: S.t, hp: S.hp, fat: S.fat, food: S.food, cold: S.cold, silver: S.silver, pack: S.pack, pts: ns.pts, fire: S.fire, fu: S.fireUntil, scene: S.scene, loc: S.loc, ov: S.overlay, log: S.log.filter((l) => !/^(WASD 或點空地走動|點建築進去辦事)/.test(l.text)).slice(-4).map((l) => l.text) }); });   // 開場的操作說明看斜視角開不開（?art=3 讓給立體場景），不比
const box = (page, sel) => page.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return null; const p = e.closest('.lc3') || e.parentNode, r = e.getBoundingClientRect(), pr = p.getBoundingClientRect(); return { x: Math.round(r.left - pr.left), y: Math.round(r.top - pr.top), w: Math.round(r.width), h: Math.round(r.height), cx: r.left + r.width / 2, cy: r.top + r.height / 2 }; }, sel);
const giveFire = (page) => page.evaluate(() => { const D = window.SHL._debug; D.addItem({ k: 'wood', n: 4 }); D.addItem({ k: 'tinder', n: 2 }); window.SHL._k.emit(); });
const clickCheck = (page, sel) => page.evaluate((sel) => {
  const els = Array.from(document.querySelectorAll(sel)).filter((e) => e.offsetParent !== null || e.getClientRects().length), bad = [];
  els.forEach((e) => { const r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!t || !(t === e || e.contains(t))) bad.push([e.dataset.testid || e.className, t && (t.dataset.testid || t.className)]); });
  return { n: els.length, bad };
}, sel);
const playEnd = (page) => page.waitForFunction(() => !window.SHL_LOCAL3D.walking() && !window.SHL_LOCAL3D._hit.playing(), null, { timeout: 8000 }).catch(() => {});
// 畫面上可互動物件的點擊框（場景座標）：採集點、火塘、柴、翻找處
const INTERACT = '[data-testid=wild] .gpt[data-a=gpt]:not([aria-disabled=true]), [data-testid=o3-fire], [data-testid=o3-wood], [data-testid=o3-look]';
const layoutOf = (page) => page.evaluate((sel) => {
  const el = document.querySelector('[data-testid=wild]'), er = el.getBoundingClientRect(), S = window.SHL_LOCAL3D.state(), R = (e) => { const r = e.getBoundingClientRect(); return { t: e.dataset.testid, x: r.left - er.left, y: r.top - er.top, w: r.width, h: r.height }; };
  return { W: el.offsetWidth, H: el.offsetHeight, pc: S.pc, hits: Array.from(document.querySelectorAll(sel)).map(R), tags: Array.from(el.querySelectorAll('[data-a=spot]')).map(R) };
}, INTERACT);
const ov = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
// 讀像素：每個物件腳下那一圈（環的半徑上）比外圍（1.5 倍半徑）亮多少；dec＝裝飾（擺設表的 [種, x, z]，量半徑 0.9 那一圈）
const ringLum = (page, dec) => page.evaluate((dec) => {
  const X = window.SHL_LOCAL3D._x, W = window.SHL_LOCAL3D._t.W(), c = document.querySelector('[data-testid=stage3d]'), k = c.width / c.clientWidth;
  const g = document.createElement('canvas'); g.width = c.width; g.height = c.height; const x2 = g.getContext('2d'); x2.drawImage(c, 0, 0); const d = x2.getImageData(0, 0, g.width, g.height).data;
  const lum = (x, z) => { const p = X.scr(W, x, 0.035, z), i = (Math.round(p[1] * k) * g.width + Math.round(p[0] * k)) * 4; return p[0] < 0 || p[1] < 0 || p[0] >= c.clientWidth || p[1] >= c.clientHeight ? null : (d[i] + d[i + 1] + d[i + 2]) / 3; };
  const band = (x, z, rx, rz) => { let a = 0, b = 0, n = 0; for (let j = 0; j < 32; j++) { const t = j / 32 * Math.PI * 2, u = lum(x + Math.cos(t) * rx * 0.93, z + Math.sin(t) * rz * 0.93), v = lum(x + Math.cos(t) * rx * 1.5, z + Math.sin(t) * rz * 1.5); if (u === null || v === null) continue; a += u; b += v; n++; } return n ? Math.round((a - b) / n) : null; };
  const O = window.SHL_LOCAL3D._hit.objs(), out = { obj: [], dec: [] };
  Object.keys(O).forEach((key) => { const o = O[key]; if (!o.g || !o.g.visible || !o.ring) return; const s = o.g.scale.x, R = o.ring; out.obj.push([key, R.visible, band(o.g.position.x + R.cx * s, o.g.position.z + R.cz * s, R.rx * s, R.rz * s)]); });
  dec.forEach((q) => out.dec.push([q.join(','), band(q[1], q[2], 0.9, 0.75)]));
  return out;
}, dec || []);

(async () => {
  const srv = await serve();
  const root = 'http://127.0.0.1:' + srv.address().port + '/index.html?seed=' + SEED + '&fresh=1&origin=drifter&walk=0';
  const base = root + '&art=3';
  const browser = await chromium.launch();
  const consoleErrors = [];
  const watch = (page) => { page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); }); page.on('pageerror', (e) => consoleErrors.push('pageerror: ' + e.message)); };
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });

  // ===== 1. 預設（不帶 art=3）：照舊 =====
  const p0 = await ctx.newPage(); watch(p0);
  await open(p0, root + '&fx=0'); await at(p0, 'chishi', 10);
  const d0 = await p0.evaluate(() => ({ acts: getComputedStyle(document.querySelector('[data-testid=wild-acts]')).display, o3: document.querySelectorAll('[data-testid^=o3-], [data-o3]').length, hold: !!(window.SHL_LOCAL3D.hold && window.SHL_LOCAL3D.hold()) }));
  check('預設不帶 art=3：下方行動列照舊、沒有 o3-*、不擋重畫', d0.acts === 'flex' && d0.o3 === 0 && !d0.hold, d0);
  await p0.close();

  // ===== 2. 版面（fx=0）：七個小地點，物件夠大、不疊、不被名牌蓋、在主角身邊 =====
  const pg = await ctx.newPage(); watch(pg); await noProbe(pg);
  await open(pg, base + '&fx=0');
  check('?art=3：立體場景就緒', (await s3Ready(pg)) === 'ready');
  const SPOTS = ['chishi', 'yk11', 'yk06', 'yk08', 'yk12', 'gd12', 'gd11'], lay = {};
  for (const id of SPOTS) { await at(pg, id, 10); await pg.waitForTimeout(120); lay[id] = await layoutOf(pg); }
  const sizeBad = [], ovBad = [], tagBad = [], farBad = [];
  SPOTS.forEach((id) => {
    const L = lay[id], foot = { x: L.pc.x + L.pc.w / 2, y: L.pc.y + L.pc.h };
    L.hits.forEach((a, i) => {
      if (a.w < MIN - 0.5 || a.h < MIN - 0.5) sizeBad.push([id, a.t, Math.round(a.w), Math.round(a.h)]);
      L.hits.slice(i + 1).forEach((b) => { const f = ov(a, b) / Math.min(a.w * a.h, b.w * b.h); if (f > 0.2) ovBad.push([id, a.t, b.t, Math.round(f * 100) + '%']); });
      L.tags.forEach((t) => { const f = ov(a, t) / (t.w * t.h); if (f > 0.2) tagBad.push([id, a.t, t.t, Math.round(f * 100) + '%']); });
      const cx = a.x + a.w / 2, cy = a.y + a.h / 2, dd = Math.hypot(cx - foot.x, cy - foot.y);
      if (dd > NEAR || cx < L.W * 0.08 || cx > L.W * 0.92 || cy < L.H * 0.2 || cy > L.H * 0.92) farBad.push([id, a.t, Math.round(dd), Math.round(cx), Math.round(cy)]);
    });
  });
  check('七個小地點（赤石廢礦五處＋棚戶、稅卡）都有營地、柴、翻找處，再加這裡的採集點（赤石廢礦主坑 7 個）', SPOTS.every((id) => ['o3-fire', 'o3-wood', 'o3-look'].every((t) => lay[id].hits.some((h) => h.t === t))) && lay.chishi.hits.length >= 7, SPOTS.map((id) => id + ':' + lay[id].hits.length));
  check('每個可互動物件的可點範圍 ≥ ' + MIN + '×' + MIN + 'px', sizeBad.length === 0, sizeBad);
  check('可互動物件彼此重疊不超過兩成', ovBad.length === 0, ovBad);
  check('可互動物件不被小地點的名牌蓋住（名牌被蓋到的不超過兩成）', tagBad.length === 0, tagBad);
  check('採集點、營地、柴、翻找處離主角腳下不到 ' + NEAR + 'px、在畫面中段（左右各留 8%、上 20%、下 8%）', farBad.length === 0, farBad);
  // 讀像素：可互動的有亮環、裝飾沒有
  await at(pg, 'chishi', 10); await pg.mouse.move(1270, 715); await pg.waitForTimeout(150);
  const DEC = [['slag', 10.6, 2.8], ['slag', -10.6, -5.0], ['deadtree', 1.0, 3.0], ['rock', -6.4, -2.0], ['rock', 6.6, -1.8], ['tuft', 2.0, 5.0], ['tuft', -2.6, 4.6]];
  const rl = await ringLum(pg, DEC);
  const objOn = rl.obj.filter((o) => o[1]), decV = rl.dec.filter((d) => Number.isFinite(d[1]));
  check('讀像素：可互動物件腳下那一圈比外圍亮（每個 ≥ 14；' + objOn.map((o) => o[0].replace(/^chishi:/, '') + ' ' + o[2]).join('、') + '）', objOn.length >= 7 && objOn.every((o) => o[2] !== null && o[2] >= 14), rl.obj);
  check('讀像素：裝飾（碎石、礦渣、枯樹、草）沒有亮環（同樣量法 < 8；' + decV.map((d) => d[0].split(',')[0] + ' ' + d[1]).join('、') + '）', decV.length >= 5 && decV.every((d) => d[1] < 8), rl.dec);
  // 下方的操作條：沒有橫幅，鍵盤小鈕；act-* 都在、展開點得到
  const kb = await pg.evaluate(() => { const b = document.querySelector('[data-testid=o3-acts]'), r = b.getBoundingClientRect(), s = document.querySelector('[data-testid=wild]').getBoundingClientRect(), acts = document.querySelector('[data-testid=wild-acts]');
    const all = Array.from(document.querySelectorAll('[data-testid]')).map((e) => e.dataset.testid), dup = all.filter((t, i) => all.indexOf(t) !== i);
    return { w: r.width, h: r.height, inside: r.left >= s.left && r.right <= s.right && r.top >= s.top && r.bottom <= s.bottom, acts: getComputedStyle(acts).display, n: acts.querySelectorAll('[data-testid^=act-]').length, label: b.getAttribute('aria-label'), text: b.textContent.trim(), dup }; });
  check('下方沒有橫幅式的行動清單：場景右下角一顆鍵盤小鈕（' + Math.round(kb.w) + '×' + Math.round(kb.h) + 'px、在場景裡、沒有字），行動列收起（DOM 照舊 ' + kb.n + ' 個 act-*）', kb.w <= 40 && kb.h <= 32 && kb.inside && kb.acts === 'none' && kb.n === 6 && !kb.text && /行動清單/.test(kb.label), kb);
  check('testid 一個不重複', kb.dup.length === 0, kb.dup);
  await pg.click('[data-testid=o3-acts]');
  const k2 = await clickCheck(pg, '[data-testid=wild-acts] button');
  check('鍵盤小鈕展開＝原本的行動列，每個 act-* 與探查都點得到', k2.bad.length === 0 && k2.n === 7, k2);
  await pg.click('[data-testid=o3-acts]');
  // 探查的入口：翻找處
  const lk = await pg.evaluate(() => { const e = document.querySelector('[data-testid=o3-look]'), o = e && window.SHL_LOCAL3D._hit.probe(e.dataset.o3); return e && { for: e.dataset.o3for, shown: o.shown, ring: o.ring }; });
  check('探查有看得見的入口：營地旁的翻找處（翻倒的箱子、土堆；有亮環；點＝探查鈕）', lk && lk.for === 'btn-explore' && lk.shown && lk.ring, lk);
  const lb = await box(pg, '[data-testid=o3-look]'); await pg.mouse.move(lb.cx, lb.cy); await pg.waitForTimeout(80);
  const lc = await pg.evaluate(() => (document.querySelector('[data-testid=o3-card]') || {}).innerText || '');
  check('翻找處的小卡：名字、要多久（照探查鈕）', /翻找/.test(lc) && /1 小時/.test(lc), lc);
  // 小卡不蓋到別的可互動物件
  const cardBad = [];
  for (const t of ['gpt-m1', 'gpt-m2', 'gpt-m3', 'gpt-h1', 'o3-fire', 'o3-wood', 'o3-look']) {
    const b = await box(pg, '[data-testid=' + t + ']'); await pg.mouse.move(b.cx, b.cy); await pg.waitForTimeout(60);
    const r = await pg.evaluate((t) => { const el = document.querySelector('[data-testid=wild]'), er = el.getBoundingClientRect(), c = document.querySelector('[data-testid=o3-card]'); if (!c) return 'none'; const cr = c.getBoundingClientRect(); return Array.from(document.querySelectorAll('[data-testid=wild] .gpt[data-a=gpt], [data-testid=o3-fire], [data-testid=o3-wood], [data-testid=o3-look]')).filter((e) => e.dataset.testid !== t).map((e) => { const r = e.getBoundingClientRect(); const o = Math.max(0, Math.min(r.right, cr.right) - Math.max(r.left, cr.left)) * Math.max(0, Math.min(r.bottom, cr.bottom) - Math.max(r.top, cr.top)); return [e.dataset.testid, Math.round(100 * o / (r.width * r.height))]; }).filter((x) => x[1] > 25); }, t);
    if (r === 'none' || r.length) cardBad.push([t, r]);
  }
  await pg.mouse.move(1270, 715);
  check('滑鼠移上去的小卡不蓋到別的可互動物件（蓋到的不超過四分之一）', cardBad.length === 0, cardBad);
  // 採盡：留下碎渣與空坑、沒有亮環（fx=0 直接到結果）
  const e0 = await pg.evaluate(() => window.SHL_LOCAL3D._hit.probe('chishi:m3:ore_xs'));
  await pg.click('[data-testid=gpt-m3]'); await pg.waitForTimeout(100);
  const e1 = await pg.evaluate(() => ({ p: window.SHL_LOCAL3D._hit.probe('chishi:m3:ore_xs'), n: window.SHL.nodeState('chishi').pts.m3, play: window.SHL_LOCAL3D._hit.playing() }));
  await pg.mouse.move(1270, 715); await pg.waitForTimeout(80);
  const rl2 = await ringLum(pg, []), m3r = rl2.obj.find((o) => /m3/.test(o[0]));
  check('fx=0 點玄石：不演、直接採盡；露頭留下碎渣（' + e1.p.parts.rubble + ' 塊）與空坑、沒有亮環（讀像素那一圈 ' + (m3r && m3r[2]) + '，採前 ' + (rl.obj.find((o) => /m3/.test(o[0])) || [])[2] + '）', e0.ring && e1.n === 0 && !e1.play && e1.p.parts.chunks === 0 && e1.p.parts.empty && e1.p.parts.rubble > 0 && !e1.p.ring && m3r && m3r[2] < 8, [e0, e1, m3r]);
  // 鍵盤：Tab＋Enter 做完一次採集與一次生火
  await giveFire(pg);
  const tabTo = async (tid) => { for (let i = 0; i < 300; i++) { await pg.keyboard.press('Tab'); if ((await pg.evaluate(() => (document.activeElement || {}).dataset && document.activeElement.dataset.testid)) === tid) return true; } return false; };
  await pg.evaluate(() => document.activeElement && document.activeElement.blur());
  const kn0 = await pg.evaluate(() => window.SHL.nodeState('chishi').pts.m2);
  const okT1 = await tabTo('gpt-m2'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(80);
  const kn1 = await pg.evaluate(() => window.SHL.nodeState('chishi').pts.m2);
  const okT2 = await tabTo('o3-fire'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(80);
  const kf = await pg.evaluate(() => (document.activeElement || {}).dataset && document.activeElement.dataset.testid);
  await pg.keyboard.press('Enter'); await pg.waitForTimeout(80);
  const kfire = await pg.evaluate(() => !!window.SHL.state.fire);
  check('鍵盤：Tab 到銅脈、Enter＝挖（' + kn0 + ' → ' + kn1 + '）；Tab 到火塘、Enter 開選單（焦點在「生火」）、Enter＝生火', okT1 && kn1 === kn0 - 1 && okT2 && kf === 'o3m-light' && kfire, { okT1, okT2, kf, kfire });
  // 生了火：營地有火苗、光池、煙；烹食打開時火上架著鍋
  const cp = await pg.evaluate(() => window.SHL_LOCAL3D._hit.probe('chishi:fire').parts);
  await pg.click('[data-testid=o3-fire]'); await pg.click('[data-testid=o3m-cook]');
  const pot = await pg.evaluate(() => window.SHL_LOCAL3D._hit.probe('chishi:fire').parts.pot);
  await pg.click('[data-testid=o3-cook-close]');
  check('生了火：營地有火苗與光池、旁邊堆著身上的柴（' + cp.stock + ' 根）；打開烹食時火上架著鍋', cp.lit && cp.pool && cp.stock >= 1 && pot, { cp, pot });
  await pg.close();

  // ===== 3. 演出（不帶 fx=0）：挖礦、生火；先結算、演完才換畫面；結算跟不帶 art=3 一樣 =====
  const pv = await ctx.newPage(); watch(pv); await noProbe(pv);
  await open(pv, base); await s3Ready(pv);
  const pB = await ctx.newPage(); watch(pB); await open(pB, root + '&fx=0');
  for (const p of [pv, pB]) { await at(p, 'chishi', 10); await giveFire(p); }
  await pv.waitForTimeout(300); await pv.mouse.move(1270, 715);
  const a0 = await pv.evaluate(() => ({ p: window.SHL_LOCAL3D._hit.probe('chishi:m1:ore_fe'), n: window.SHL.nodeState('chishi').pts.m1 }));
  await pv.click('[data-testid=gpt-m1]');
  await pv.waitForFunction(() => window.SHL_LOCAL3D._hit.playing(), null, { timeout: 5000 }).catch(() => {});
  const mid = await pv.evaluate(() => { const H = window.SHL_LOCAL3D._hit; H.freeze(0.72); const F = window.SHL_LOCAL3D._t.W().hit.fx; return { play: H.state().play, hold: H.state().hold, shards: F.shards.visible ? F.shards.count : 0, pick: F.pick.visible, nug: F.nug.visible, n: window.SHL.nodeState('chishi').pts.m1, logDom: document.querySelector('[data-testid=log]').innerText, veil: !!document.querySelector('[data-testid=o3-veil]') }; });
  await pv.evaluate(() => window.SHL_LOCAL3D._hit.freeze(null)); await playEnd(pv); await pv.waitForTimeout(150);
  const a1 = await pv.evaluate(() => ({ p: window.SHL_LOCAL3D._hit.probe('chishi:m1:ore_fe'), n: window.SHL.nodeState('chishi').pts.m1, logDom: document.querySelector('[data-testid=log]').innerText, pop: (document.querySelector('[data-testid=o3-pop]') || {}).textContent }));
  check('挖礦的演出：主角揮鎬、礦石碎成 ' + mid.shards + ' 塊飛散、礦塊飛向主角；有幕擋著可跳過', mid.play === 'ore' && mid.shards >= 6 && mid.pick && mid.nug && mid.veil, mid);
  check('先結算再演：演出中狀態已經少一塊（' + a0.n + ' → ' + mid.n + '），畫面的日誌還沒出現「挖得」；演完才出現', mid.hold && mid.n === a0.n - 1 && !/挖得/.test(mid.logDom) && /挖得/.test(a1.logDom), { mid: mid.logDom.slice(-60), after: a1.logDom.slice(-60) });
  check('演完：鐵脈的礦塊 ' + a0.p.parts.chunks + ' → ' + a1.p.parts.chunks + '、腳邊多了碎渣（' + a1.p.parts.rubble + '）；還剩的照樣有亮環；主角頭上浮「' + a1.pop + '」', a1.p.parts.chunks === a0.p.parts.chunks - 1 && a1.p.parts.rubble > 0 && a1.p.ring && /挖得/.test(a1.pop || ''), [a0.p.parts, a1.p.parts]);
  await pB.click('[data-testid=gpt-m1]');
  const eqA = (await snap(pv)) === (await snap(pB));
  check('演出版挖礦的結算跟不帶 art=3 點同一顆鈕一樣（同一個種子）', eqA, eqA ? '' : [await snap(pv), await snap(pB)]);
  // 生火（黃昏）：讀像素，營地那一塊變亮、變暖
  for (const p of [pv, pB]) await at(p, 'chishi', 19);
  await pv.waitForTimeout(250); await pv.mouse.move(1270, 715);
  const campRect = async () => pv.evaluate(() => { const r = window.SHL_LOCAL3D._hit.probe('chishi:fire').rect; return { x: r.x - r.w * 0.6, y: r.y - r.h * 0.2, w: r.w * 2.2, h: r.h * 1.4 }; });
  const warm = (r) => pv.evaluate((r) => { const c = document.querySelector('[data-testid=stage3d]'), k = c.width / c.clientWidth, g = document.createElement('canvas'); g.width = Math.round(r.w * k); g.height = Math.round(r.h * k); const x = g.getContext('2d'); x.drawImage(c, r.x * k, r.y * k, g.width, g.height, 0, 0, g.width, g.height); const d = x.getImageData(0, 0, g.width, g.height).data; let L = 0, R = 0, B = 0; for (let i = 0; i < d.length; i += 4) { L += (d[i] + d[i + 1] + d[i + 2]) / 3; R += d[i]; B += d[i + 2]; } const n = d.length / 4; return { L: Math.round(L / n), RB: Math.round((R - B) / n) }; }, r);
  const cr = await campRect(), w0 = await warm(cr);
  await pv.click('[data-testid=o3-fire]'); await pv.click('[data-testid=o3m-light]');
  await pv.waitForFunction(() => window.SHL_LOCAL3D._hit.playing(), null, { timeout: 5000 }).catch(() => {});
  const fm = await pv.evaluate(() => { const H = window.SHL_LOCAL3D._hit; H.freeze(0.6); return { play: H.state().play, fire: window.SHL.state.fire, lit: H.probe('chishi:fire').parts.lit }; });
  await pv.evaluate(() => window.SHL_LOCAL3D._hit.freeze(null)); await playEnd(pv); await pv.waitForTimeout(250);
  const w1 = await warm(await campRect()), fp = await pv.evaluate(() => window.SHL_LOCAL3D._hit.probe('chishi:fire').parts);
  check('生火的演出：主角走到營地、蹲下，火苗竄起（演到一半火已經有了）', fm.play === 'light' && fm.fire && fm.lit, fm);
  check('生火後（讀像素）：營地那一塊變亮、變暖（亮度 ' + w0.L + ' → ' + w1.L + '、紅減藍 ' + w0.RB + ' → ' + w1.RB + '）、有火苗與光池', fp.lit && fp.pool && w1.L >= w0.L + 10 && w1.RB >= w0.RB + 8, { w0, w1, fp });
  await pB.click('[data-testid=act-light]');
  const eqF = (await snap(pv)) === (await snap(pB));
  check('演出版生火的結算跟點生火鈕一樣', eqF, eqF ? '' : [await snap(pv), await snap(pB)]);
  // 做不成：舊獸跡（附近已無獸跡）不演、日誌給原因
  await pv.click('[data-testid=o3-track]'); await playEnd(pv); await pv.waitForTimeout(100);
  const tr = await pv.evaluate(() => ({ log: window.SHL.state.log.slice(-1)[0].text, play: window.SHL_LOCAL3D._hit.playing(), dom: document.querySelector('[data-testid=log]').innerText }));
  check('做不成的（舊獸跡：附近已無獸跡）不演、日誌直接給原因', !tr.play && /無獸跡/.test(tr.log) && /無獸跡/.test(tr.dom), tr);
  await pB.click('[data-testid=act-track]');   // 兩邊一樣多點一次追蹤（日誌對得上）
  // 選單「不演」：不走、不演、直接到結果
  await pv.evaluate(() => window.SHL_TRIP._t.setMode('off'));
  await pv.mouse.move(1270, 715);
  await pv.click('[data-testid=o3-wood]');
  const off = await pv.evaluate(() => ({ walk: window.SHL_LOCAL3D.walking(), play: window.SHL_LOCAL3D._hit.playing(), hold: window.SHL_LOCAL3D.hold() }));
  await pB.click('[data-testid=act-wood]');
  const eqO = (await snap(pv)) === (await snap(pB));
  check('選單「趕路演出：不演」：不走、不演、直接到結果，結算跟按鈕一樣', !off.walk && !off.play && !off.hold && eqO, off);
  await pv.evaluate(() => window.SHL_TRIP._t.setMode('full'));
  // 跳過：點一下幕就到結果
  await pv.click('[data-testid=o3-look]');
  await pv.waitForFunction(() => window.SHL_LOCAL3D._hit.playing(), null, { timeout: 5000 }).catch(() => {});
  const sk0 = await pv.evaluate(() => window.SHL_LOCAL3D._hit.state().play);
  await pv.mouse.click(640, 360);
  const sk1 = await pv.evaluate(() => ({ play: window.SHL_LOCAL3D._hit.playing(), hold: window.SHL_LOCAL3D.hold() }));
  check('翻找（探查）也有演出（' + sk0 + '）；點一下幕就跳過、到結果', sk0 === 'look' && !sk1.play && !sk1.hold, sk1);
  await pB.close();

  // ===== 4. 效能（不帶 fx=0；開場照常量、該降級就降級）：閒置、滑鼠移動、挖礦演出 =====
  await pv.close();
  const pw = await ctx.newPage(); watch(pw);
  await open(pw, base); const st5 = await s3Ready(pw);
  await at(pw, 'chishi', 10); await pw.waitForTimeout(300);
  const lv = await pw.evaluate(() => [window.SHL_STAGE3D.status(), window.SHL_STAGE3D.level()]);
  check('效能頁：立體場景開得起來（' + lv.join('・level ') + '）', st5 === 'ready' && lv[0] === 'ready', lv);
  if (lv[0] === 'ready') {
    const frames = (ms, until) => pw.evaluate(([ms, until]) => new Promise((res) => { const fr = []; let last = performance.now(); const t0 = last; const f = (t) => { fr.push(t - last); last = t; if (t - t0 > ms || (until && t - t0 > 300 && !window.SHL_LOCAL3D._hit.playing() && !window.SHL_LOCAL3D.walking())) return res(fr.slice(3)); requestAnimationFrame(f); }; requestAnimationFrame(f); }), [ms, until]);
    const idle = await frames(1500);
    const fI = frameOk(idle); check('閒置（亮環在呼吸、營地有煙）：每幀中位數 ≤50ms、>100ms 的幀 ≤5%（' + frameTxt(fI) + '）', fI.ok, { level: lv[1], long: idle.filter((x) => x > 50).map(Math.round) });
    const pts = [];
    for (const t of ['gpt-m1', 'gpt-m2', 'o3-fire', 'o3-wood', 'gpt-h1', 'o3-look']) { const b = await box(pw, '[data-testid=' + t + ']'); if (b) pts.push([b.cx, b.cy]); }
    const mv = frames(1600);
    for (let i = 0; i < 24; i++) { const b = pts[(i + 1) % pts.length]; await pw.mouse.move(b[0], b[1], { steps: 3 }); await pw.waitForTimeout(40); }
    const mvf = await mv;
    const fM = frameOk(mvf); check('滑鼠在物件之間移來移去：每幀中位數 ≤50ms、>100ms 的幀 ≤5%（' + frameTxt(fM) + '）', fM.ok, { long: mvf.filter((x) => x > 50).map(Math.round), n: mvf.length });
    await pw.mouse.move(1270, 715);
    await pw.click('[data-testid=gpt-m2]');
    await pw.waitForFunction(() => window.SHL_LOCAL3D._hit.playing(), null, { timeout: 6000 }).catch(() => {});
    // 演出那一段（揮鎬、碎塊、揚塵、礦塊飛）：頭一幀是結算（跟點按鈕一樣跑規則）、演完那一下是整頁換成結算後的畫面，都不算在內
    const af = await pw.evaluate(() => new Promise((res) => { const fr = []; let last = performance.now(); const f = (t) => { if (!window.SHL_LOCAL3D._hit.playing()) return res(fr.slice(2)); fr.push(t - last); last = t; requestAnimationFrame(f); }; requestAnimationFrame(f); }));
    const fP = frameOk(af); check('挖礦演出途中每幀中位數 ≤50ms、>100ms 的幀 ≤5%（' + frameTxt(fP) + '）', af.length > 10 && fP.ok, { long: af.filter((x) => x > 50).map(Math.round) });
  }
  await pw.close();

  // ===== 5. 截圖 =====
  if (WANT_SHOTS) {
    fs.mkdirSync(SHOTS, { recursive: true });
    const sc = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    const p = await sc.newPage(); watch(p); await noProbe(p);
    await open(p, base); await s3Ready(p);
    const save = (f, buf) => { fs.writeFileSync(path.join(SHOTS, f), buf); const kb = Math.round(buf.length / 1024); check('截圖 ' + f + '（' + kb + 'KB ≤ 300KB）', kb <= 300); };
    const shot = async (f, keep) => { if (!keep) await p.mouse.move(1270, 715); await p.evaluate(() => document.querySelectorAll('[data-testid=feel-banner]').forEach((e) => e.remove())); await p.waitForTimeout(250); save(f, await p.screenshot({ type: 'jpeg', quality: 80 })); };
    const hov = async (sel) => { const b = await box(p, sel); await p.mouse.move(b.cx, b.cy); await p.waitForTimeout(120); };
    const freezeAt = async (u) => { await p.evaluate((u) => window.SHL_LOCAL3D._hit.freeze(u), u); await p.waitForTimeout(200); };
    const go = async (sel) => { await p.mouse.move(1270, 715); for (const s of [].concat(sel)) await p.click('[data-testid=' + s + ']'); await p.waitForFunction(() => window.SHL_LOCAL3D._hit.playing(), null, { timeout: 6000 }).catch(() => {}); };
    const done = async () => { await p.evaluate(() => window.SHL_LOCAL3D._hit.freeze(null)); await playEnd(p); await p.waitForTimeout(200); };
    await at(p, 'chishi', 10); await giveFire(p); await p.waitForTimeout(300);
    await shot('devart3g-01-chishi-day.jpg');
    await go('gpt-m1'); await freezeAt(0.12); await shot('devart3g-02-mine-swing.jpg', true); await freezeAt(0.55); await shot('devart3g-03-mine-break.jpg', true); await freezeAt(0.78); await shot('devart3g-04-mine-land.jpg', true); await done();
    await shot('devart3g-05-after-mine.jpg');
    await go('gpt-h1'); await freezeAt(0.6); await shot('devart3g-06-herb.jpg', true); await done();
    await hov('[data-testid=o3-look]'); await shot('devart3g-07-look-entry.jpg', true);
    await at(p, 'chishi', 18); await p.waitForTimeout(250); await shot('devart3g-08-camp-before.jpg');
    await go(['o3-fire', 'o3m-light']); await freezeAt(0.55); await shot('devart3g-09-camp-lighting.jpg', true); await done();
    await at(p, 'chishi', 21); await p.waitForTimeout(250); await shot('devart3g-10-camp-night.jpg');
    await at(p, 'yk06', 10); await p.waitForTimeout(250); await shot('devart3g-11-yk06.jpg');
    await at(p, 'yk12', 10); await p.waitForTimeout(250); await shot('devart3g-12-yk12.jpg');
    await at(p, 'gd12', 10); await p.waitForTimeout(250); await shot('devart3g-13-gd12-shack.jpg');
    await at(p, 'chishi', 10); await p.click('[data-testid=o3-acts]'); await shot('devart3g-14-keyboard-list.jpg'); await p.click('[data-testid=o3-acts]');
    await p.reload(); await p.waitForSelector('[data-testid=town]'); await s3Ready(p); await at(p, 'chishi', 10); await shot('devart3g-15-compare-after.jpg');   // 改前＝devart3g-15-compare-before.jpg（DEV-ART3-d 合併後、這一包動手前，同一個種子、同一個視角）
    await sc.close();
  }

  check('console 0 error', consoleErrors.length === 0, consoleErrors.slice(0, 5));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS' + (pass === results.length ? '' : '，' + (results.length - pass) + ' FAIL'));
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
