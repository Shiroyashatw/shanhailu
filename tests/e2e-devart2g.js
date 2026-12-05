/* 《山海錄》DEV-ART2-g：水墨大陸的座標架構重寫（整個大陸等比例放大）＋地貌重畫（Node + Playwright，headless Chromium）。
 * 用法：node tests/e2e-devart2g.js [--shots]
 *   --shots  另存給製作人看的截圖（1280×720、JPEG、每張 ≤300KB）至 docs/evidence/shots-devart2g-1201/
 *            改前（ec8c2ec）對照：環境變數 SHL_BEFORE 指向改前的檔案（git archive ec8c2ec 解開的資料夾），會另存 cmp-before-*.jpg
 * 量化目標（水墨模式；全部地點都知道）：
 *   架構：水墨大陸＝原大陸每軸 K 倍（2–3.5）；各大區的面積佔比跟原大陸一致（相對誤差 ≤15%，只算原本 ≥1000 格的大區）；位移場不折疊；
 *         ART2-f 的間距（倍率 8、12、16）、時數相關 r ≥0.85、方位不反照舊；每個地點底下的地形對得上（逐點）；
 *         看全大陸＝倍率 0.6、整塊大陸在框裡、七大區名牌＋其餘大區名、沒開放的淡墨；舊存檔（DEV-ART2-f 的「,i」）的視野換得過來。
 *   地貌：倍率 12 下，以每個地點為中心的一屏切成 8×6 格，沒有任何筆墨的格（水面算安排好的留白）≤ 一成、而且沒有兩格相鄰；
 *         同一屏至少 10 種筆畫；相鄰兩屏的筆畫分布不同（L1 ≥0.15）；全大陸用到的山形 ≥5 種、樹種 ≥4 種；六個大區兩兩的筆畫分布不同（L1 ≥0.25）；
 *         路上的地景：倍率 12 每一屏 ≥3 個有名字的地景（平均 ≥4），名字不壓到地點名；遠看（倍率 4）片狀地點有片名；只能看的點是水墨小記號。
 *   效能：拖曳、縮放、小人走路每幀 ≤50ms；筆畫快取有上限、底圖快取貼圖跟畫面一樣大；?art=0 截圖雜湊不變；console 0 error。 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { chromium } = require('playwright');

const ROOT = process.env.SHL_ROOT ? path.resolve(process.env.SHL_ROOT) : path.resolve(__dirname, '..');
const SHOTS = path.join(ROOT, 'docs/evidence/shots-devart2g-1201');
const WANT_SHOTS = process.argv.includes('--shots');
const SEED = 20261129;
const ART0_HASH = ['6cadfb05ab65c527', 'c13e244cf0f2f1c3', '6410608f1947fb09'];   // UI-D（d5）：腳程列移到圖例鈕右邊；地圖底列加了腳程列「檔名 ×倍率」、行囊表頭改「重量」，基準換成改完的 ?art=0；   // 同 e2e-devart2f.js（改之前 a4ef855 的 ?art=0）
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png' };
function serve(root) {
  return new Promise((res) => {
    const srv = http.createServer((req, resp) => {
      let p = decodeURIComponent(req.url.split('?')[0]);
      if (p === '/') p = '/index.html';
      const f = path.join(root, p);
      if (!f.startsWith(root) || !fs.existsSync(f)) { resp.writeHead(404); return resp.end('404'); }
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
async function idle(page) {
  for (let i = 0; i < 900; i++) {
    const q = await page.evaluate(() => { const I = window.SHL_WMAP_INK, st = I ? I.status() : 'off'; return { a: window.SHL_WMAP.view().anim, st, b: I ? I.busy() : false, ink: !!document.querySelector('.wmap.ink') }; });
    if (!q.a && (!q.ink || (q.st === 'ready' && !q.b))) return;
    await page.waitForTimeout(40);
  }
}
async function stReady(page) { for (let i = 0; i < 300; i++) { const s = await page.evaluate(() => window.SHL_STAGE ? window.SHL_STAGE.status() : 'off'); if (s === 'ready' || s === 'failed' || s === 'off') return s; await page.waitForTimeout(40); } return 'timeout'; }
const look = async (page, cx, cy, z) => { await page.evaluate((v) => window.SHL_WMAP.look(v, 0), { cx, cy, z }); await idle(page); };
const lookAt = async (page, id, z) => { await page.evaluate(([id, z]) => { const q = window.SHL_SITES.posOf(id); window.SHL_WMAP.look({ cx: q[0], cy: q[1], z }, 0); }, [id, z]); await idle(page); };
const setView = async (page, cx, cy, z) => { await page.evaluate((v) => window.SHL_WMAP.setView(v, 0), { cx, cy, z }); await idle(page); };
const at = (page, h) => page.evaluate((h) => { const S = window.SHL.state; S.t = Math.floor(S.t / 1440) * 1440 + h * 60; window.SHL_TIME._force({}); window.SHL._k.emit(); }, h);
async function open(page, url, pre) {
  await page.goto(url);
  await page.waitForSelector('[data-testid=town]');
  if (pre) await page.evaluate(pre);
  await page.evaluate(() => window.SHL.toMap());
  await page.waitForSelector('[data-testid=worldmap]');
  await stReady(page); await idle(page);
}
const KNOW_ALL = '(() => { const D = window.SHL_DATA, S = window.SHL.state; Object.keys(D.NODES).forEach((k) => { S.known[k] = true; }); })()';
// 目前這一屏畫了什麼：8×6 格的留白、筆畫種類分布、路上地景的名字
const screenStats = (page) => page.evaluate(() => {
  const I = window.SHL_WMAP_INK, V = I._t.view(), LD = window.SHL_INKLAND, MS = window.SHL_MAP_STAND, list = I._t.drawn(), GX = 8, GY = 6, cw = 796 / GX, ch = 560 / GY, ink = new Array(GX * GY).fill(0), kinds = {};
  const SKIP = { fold: 1, mist: 1, wash: 1, redmist: 1, miasma: 1, title: 1, seal: 1, compass: 1 };
  list.forEach((m) => {
    if (SKIP[m.k]) return;
    const t = m.k + (m.t ? ':' + m.t : '') + (m.shape ? ':' + m.shape : ''); kinds[t] = (kinds[t] || 0) + 1;
    const X = (m.x - V.cx) * V.z + 398, Y = (m.y - V.cy) * V.z + 280;
    let e = Math.max(m.s || 0, m.w || 0) * V.z * 0.5 + 2; if (m.k === 'river' || m.k === 'brook' || m.k === 'creek' || m.k === 'trace' || m.k === 'trail') e = 0;
    if (m.p) { m.p.forEach((q) => { const a = Math.floor(((q[0] - V.cx) * V.z + 398) / cw), b = Math.floor(((q[1] - V.cy) * V.z + 280) / ch); if (a >= 0 && b >= 0 && a < GX && b < GY) ink[b * GX + a] = 1; }); return; }
    for (let b = Math.max(0, Math.floor((Y - e) / ch)); b <= Math.min(GY - 1, Math.floor((Y + e) / ch)); b++) for (let a = Math.max(0, Math.floor((X - e) / cw)); a <= Math.min(GX - 1, Math.floor((X + e) / cw)); a++) ink[b * GX + a] = 1;
  });
  MS.list().forEach((o) => { for (let b = Math.max(0, Math.floor(o.y / ch)); b <= Math.min(GY - 1, Math.floor((o.y + o.h) / ch)); b++) for (let a = Math.max(0, Math.floor(o.x / cw)); a <= Math.min(GX - 1, Math.floor((o.x + o.w) / cw)); a++) ink[b * GX + a] = 1; });
  const empty = [];
  for (let b = 0; b < GY; b++) for (let a = 0; a < GX; a++) { if (ink[b * GX + a]) continue; const x = V.cx + ((a + 0.5) * cw - 398) / V.z, y = V.cy + ((b + 0.5) * ch - 280) / V.z; if (LD.cls(x, y) === 0) continue; empty.push([a, b]); }   // 水面＝安排好的留白
  const adj = empty.some((p) => empty.some((q) => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) === 1));
  const rect = (e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; }, hit = (a, b) => a[0] < b[0] + b[2] && a[0] + a[2] > b[0] && a[1] < b[1] + b[3] && a[1] + a[3] > b[1];
  const lms = Array.from(document.querySelectorAll('.wmap .wlm')).map(rect), names = Array.from(document.querySelectorAll('.wmap .mlabel')).map(rect);
  return { V: [Math.round(V.cx), Math.round(V.cy), V.z], empty: empty.length, adj, kinds, nk: Object.keys(kinds).length, lms: lms.length, lmHit: lms.filter((r) => names.some((q) => hit(r, q))).length, lmNames: Array.from(document.querySelectorAll('.wmap .wlm')).map((e) => e.textContent) };
});
const hist = (k) => { const n = Object.values(k).reduce((a, b) => a + b, 0) || 1, o = {}; Object.keys(k).forEach((t) => { const g = t.split(':')[0]; o[g] = (o[g] || 0) + k[t] / n; }); return o; };
const l1 = (a, b) => { const ks = new Set(Object.keys(a).concat(Object.keys(b))); let s = 0; ks.forEach((k) => { s += Math.abs((a[k] || 0) - (b[k] || 0)); }); return Math.round(s * 100) / 100; };
async function art0Hashes(browser, root) {
  const c0 = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const p0 = await c0.newPage();
  // DEV-WILD-a：斷路幫窩不再隱藏、開局就畫在輿圖上；比對「畫法沒變」時照改之前把它藏回去（只動這一頁的資料，不存檔）
  await open(p0, root + '&fx=0&art=0', '(() => { window.SHL_DATA.NODES.duanluwo.hidden = true; })()');
  const out = [];
  for (const [cx, cy, z] of [[160, 146, 12], [124, 131, 16], [181, 136, 32]]) {
    await setView(p0, cx, cy, z); await p0.mouse.move(1270, 715);
    for (let i = 0; i < 400; i++) { if (!(await p0.evaluate(() => window.SHL_WORLDMAP.tileStats().queue))) break; await p0.waitForTimeout(50); }
    await p0.waitForTimeout(300);
    const box = await p0.locator('[data-testid=worldmap]').boundingBox();
    out.push(crypto.createHash('sha1').update(await p0.screenshot({ clip: box, type: 'png' })).digest('hex').slice(0, 16));
  }
  await c0.close();
  return out;
}

(async () => {
  const srv = await serve(ROOT);
  const root = 'http://127.0.0.1:' + srv.address().port + '/index.html?seed=' + SEED + '&fresh=1&origin=drifter&walk=0';
  const browser = await chromium.launch();
  const consoleErrors = [];
  const watch = (page) => { page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); }); page.on('pageerror', (e) => consoleErrors.push('pageerror: ' + e.message)); };
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const pg = await ctx.newPage(); watch(pg);
  await open(pg, root + '&fx=0', KNOW_ALL);

  // ===== 1. 架構：等比例放大、各大區面積佔比、位移場不折疊 =====
  const arch = await pg.evaluate(() => {
    const IG = window.SHL_INKGEO, LD = window.SHL_INKLAND, WO = window.SHL_WORLD, L = LD.grid(), RG = WO.grid('regions'), names = WO.data.regionNames;
    const raw = {}, ink = {}; let rawN = 0, inkN = 0;
    for (let i = 0; i < RG.length; i++) if (RG[i] && names[RG[i] - 1] !== '大荒') { raw[RG[i]] = (raw[RG[i]] || 0) + 1; rawN++; }
    for (let i = 0; i < L.reg.length; i++) if (L.reg[i] && names[L.reg[i] - 1] !== '大荒') { ink[L.reg[i]] = (ink[L.reg[i]] || 0) + 1; inkN++; }
    const rows = Object.keys(raw).filter((k) => raw[k] >= 1000).map((k) => { const a = raw[k] / rawN, b = (ink[k] || 0) / inkN; return [names[k - 1], Math.round(a * 1000) / 10, Math.round(b * 1000) / 10, Math.round(Math.abs(b - a) / a * 100)]; });
    // 位移場的雅可比行列式（開放的兩區一帶取樣）：>0 就不折疊
    let det = 9; for (let y = 100; y < 170; y += 1.5) for (let x = 100; x < 200; x += 1.5) { const a = IG.xy(x, y), b = IG.xy(x + 0.2, y), c = IG.xy(x, y + 0.2); det = Math.min(det, ((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / (0.04 * IG.K * IG.K)); }
    return { K: IG.K, IW: IG.IW, IH: IG.IH, rows, det: Math.round(det * 100) / 100 };
  });
  check('水墨大陸自己的座標：原大陸每軸 ' + arch.K + ' 倍（' + arch.IW + '×' + arch.IH + ' 格），所有大區一起放大', arch.K >= 2 && arch.K <= 3.5 && arch.IW === Math.ceil(398 * arch.K) && arch.IH === Math.ceil(280 * arch.K), arch);
  check('各大區的面積佔比跟原大陸一致（相對誤差 ≤15%）：' + arch.rows.map((r) => r[0] + ' ' + r[1] + '%→' + r[2] + '%').join('、'), arch.rows.length >= 7 && arch.rows.every((r) => r[3] <= 15), arch.rows);
  check('地點附近的位移場不折疊（雅可比行列式最小 ' + arch.det + ' ＞0.3，地形不會翻過去）', arch.det > 0.3, arch.det);

  // ===== 2. ART2-f 的量化目標照舊 =====
  const geo = await pg.evaluate(() => {
    const G = window.SHL, D = window.SHL_DATA, SI = window.SHL_SITES, IG = window.SHL_INKGEO, MS = window.SHL_MAP_STAND;
    const ids = Object.keys(D.NODES).filter((id) => SI.onMap(id)), P = {}; ids.forEach((id) => { P[id] = SI.posOf(id); });
    const out = { bad: {}, near12: 0 };
    [8, 12, 16].forEach((z) => {
      const fp = {}; ids.forEach((id) => { const pa = MS.isPatch(id, z) ? IG.patch(id) : null; fp[id] = pa ? { pa } : { w: MS.size(id, z)[0] }; });
      const bad = []; let near = 1e9;
      for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
        const a = ids[i], b = ids[j], A = fp[a], B = fp[b];
        if (!A.pa && !B.pa) { const d = Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]) * z; near = Math.min(near, d); if (d < (A.w + B.w) / 2 * 1.5) bad.push([a, b]); continue; }
        if (A.pa && B.pa) { let m = 1e9; A.pa.poly.forEach((q) => { m = Math.min(m, IG.polyDist(B.pa.poly, q[0], q[1])); }); if (m < 2) bad.push([a, b]); continue; }
        const pa = A.pa ? A.pa : B.pa, v = A.pa ? b : a, w = A.pa ? B.w : A.w; if (IG.polyDist(pa.poly, P[v][0], P[v][1]) * z < w) bad.push([a, b]);
      }
      out.bad[z] = bad; if (z === 12) out.near12 = Math.round(near);
    });
    const xs = [], ys = [], flip = [], raw = (id) => { const n = D.NODES[id]; return n.at || [n.x, n.y]; };
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) { const e = G.route(ids[i], ids[j]); if (!e.length) continue; xs.push(Math.hypot(P[ids[i]][0] - P[ids[j]][0], P[ids[i]][1] - P[ids[j]][1])); ys.push(e.reduce((s, q) => s + q.h, 0)); }
    for (let i = 0; i < ids.length; i++) for (let j = 0; j < ids.length; j++) for (const ax of [0, 1]) { if (raw(ids[j])[ax] - raw(ids[i])[ax] < 3) continue; if (P[ids[j]][ax] - P[ids[i]][ax] <= 0) flip.push([ids[i], ids[j]]); }
    const m = (v) => v.reduce((s, q) => s + q, 0) / v.length, mx = m(xs), my = m(ys); let sxy = 0, sxx = 0, syy = 0; xs.forEach((x, k) => { sxy += (x - mx) * (ys[k] - my); sxx += (x - mx) ** 2; syy += (ys[k] - my) ** 2; });
    out.r = Math.round(sxy / Math.sqrt(sxx * syy) * 1000) / 1000; out.n = ids.length; out.flip = flip;
    return out;
  });
  check('ART2-f 間距照舊：倍率 8、12、16 下 ' + geo.n + ' 個地點兩兩隔得開；倍率 12 最近一對 ' + geo.near12 + 'px（≥90）', [8, 12, 16].every((z) => geo.bad[z].length === 0) && geo.near12 >= 90 && geo.n >= 30, geo.bad);
  check('ART2-f 時數相關照舊：畫面距離與趕路時數 r = ' + geo.r + '（≥0.85）；相對方位沒有反（' + geo.flip.length + ' 對）', geo.r >= 0.85 && geo.flip.length === 0, geo.flip.slice(0, 5));

  // ===== 3. 每個地點底下的地形對得上（逐點） =====
  const terr = await pg.evaluate(() => {
    const SD = window.SHL_STAGE_DATA, LD = window.SHL_INKLAND, IG = window.SHL_INKGEO, SI = window.SHL_SITES, I = window.SHL_WMAP_INK, M = I._t.marks();
    const C = LD.CLASSES, cls = (x, y) => C[LD.cls(x, y)], ring = (p, r, want) => { for (let a = 0; a < 16; a++) for (const k of [0.4, 0.7, 1]) if (want.includes(cls(p[0] + Math.cos(a / 16 * 6.283) * r * k, p[1] + Math.sin(a / 16 * 6.283) * r * k))) return true; return want.includes(cls(p[0], p[1])); };
    const out = {};
    Object.keys(SD.AREA).forEach((id) => {
      const A = SD.AREA[id], p = SI.posOf(id), P = IG.patch(id), c = P ? [P.cx, P.cy] : p; let ok = false, what = cls(c[0], c[1]);
      if (A.k === 'field') ok = what === 'plain' && M.concat(LD.marksIn(p[0] - A.r * 2, p[1] - A.r * 2, p[0] + A.r * 2, p[1] + A.r * 2, 12)).some((m) => (m.k === 'dikes' || m.k === 'paddy') && Math.hypot(m.x - p[0], m.y - p[1]) < A.r * 2);   // 平原上有田
      else if (A.k === 'grove' || A.k === 'heath' || A.k === 'snag') ok = ring(c, 3, ['forest']);
      else if (A.k === 'marsh' || A.k === 'abyss') ok = ring(c, 4, ['swamp', 'water']);
      else if (A.k === 'ferry') ok = ring(p, 3, ['water']);
      else if (A.k === 'mine') ok = what === 'rock';
      else if (A.k === 'kiln' || A.k === 'mound') ok = ring(p, A.r * 1.4, ['rock']);
      else if (A.k === 'pass' || A.k === 'gate') { const r = A.r * 1.2; ok = what === 'plain' && [-1, 1].every((s) => [0.5, 0.8, 1.05].some((k) => cls(p[0], p[1] + s * r * k) === 'rock')); what += '｜北 ' + cls(p[0], p[1] - r * 0.8) + '、南 ' + cls(p[0], p[1] + r * 0.8); }
      else if (A.k === 'bone') ok = ring(c, 2, ['ash_waste']);
      else if (A.k === 'rift') ok = ring(p, 3, ['lava']);
      else if (A.k === 'tomb') ok = ring(p, 3, ['plain', 'swamp']);
      out[id] = [A.k, what, ok];
    });
    return out;
  });
  const KN = { field: '城鎮村：平原有田', grove: '藥林：在林裡', heath: '岔路：林邊', snag: '鴉巢：林邊', marsh: '沼：在沼裡', abyss: '祭窟：沼邊', ferry: '渡口：水邊', mine: '礦：在山裡', kiln: '古窯：山腳', mound: '古塚：山腳', pass: '關：兩山之間', gate: '稅卡：兩山之間', bone: '獸徑：荒原', rift: '裂口：熔岩', tomb: '亂葬崗：平野或沼' };
  Object.keys(terr).forEach((id) => console.log('TERR ' + id + '｜' + KN[terr[id][0]] + '｜底下是 ' + terr[id][1] + '｜' + (terr[id][2] ? '對' : '不對')));
  const badT = Object.keys(terr).filter((id) => !terr[id][2]);
  check('每個地點底下的地形對得上（' + (Object.keys(terr).length - badT.length) + '／' + Object.keys(terr).length + '：藥林在林裡、沼在沼裡、礦在山裡、關在兩山之間、渡口在水邊、鎮西城在平原上有田）', badT.length === 0, badT.map((id) => id + ':' + terr[id].join('/')));

  // ===== 4. 看全大陸 =====
  await pg.click('[data-testid=btn-continent]'); await idle(pg);
  const cont = await pg.evaluate(() => {
    const V = window.SHL_WMAP.view(), IG = window.SHL_INKGEO, q = (s) => Array.from(document.querySelectorAll(s));
    return { z: V.z, w: Math.round(796 / V.z), h: Math.round(560 / V.z), IW: IG.IW, IH: IG.IH, chips: q('.wmap .cchip').map((e) => e.textContent), off: q('.wmap .cchip.off').length, titles: q('.wmap .wtitle').map((e) => e.textContent + (e.classList.contains('off') ? '（淡）' : '')), out: q('[data-testid=btn-zoom-out]')[0].disabled, rivers: q('.wmap .wlm.k-rivername').length, drawn: window.SHL_WMAP_INK._t.drawn().filter((m) => m.k === 'mtn').length };
  });
  check('看全大陸＝倍率 ' + cont.z + '：一屏看得到 ' + cont.w + '×' + cont.h + ' 格（大陸 ' + cont.IW + '×' + cont.IH + '）、拉遠鈕到底', cont.z === 0.6 && cont.w >= cont.IW * 0.98 && cont.h >= cont.IH * 0.98 && cont.out, cont);
  check('看全大陸：七大區名牌（' + cont.chips.length + '，沒開放的 ' + cont.off + ' 個淡）＋其他大區名（' + cont.titles.join('、') + '）、大河名 ' + cont.rivers + '、山 ' + cont.drawn + ' 座', cont.chips.length >= 6 && cont.off >= 4 && cont.titles.length >= 2 && cont.titles.some((t) => /淡/.test(t)) && cont.rivers >= 2 && cont.drawn >= 150, cont);
  // 舊存檔：DEV-ART2-f 的水墨視野「,i」讀進來換到新座標
  const sv = await pg.evaluate(() => { const S = window.SHL.state; S.mapView = '@281.5,142.5,12,i'; window.SHL._k.emit(); return null; });
  void sv; await idle(pg);
  const sv2 = await pg.evaluate(() => { const V = window.SHL_WMAP.view(), h = window.SHL_SITES.posOf('huiyao'); return { V: [V.cx, V.cy, V.z], d: Math.round(Math.hypot(V.cx - h[0], V.cy - h[1])), mv: window.SHL.state.mapView }; });
  check('舊存檔的水墨視野（DEV-ART2-f「,i」：灰窯鎮）讀進來對準同一個地方（離灰窯鎮 ' + sv2.d + ' 格）', sv2.d <= 3 && sv2.V[2] === 12, sv2);

  // ===== 5. 地貌：留白、多樣、地景（倍率 12，以每個地點為中心的一屏） =====
  const ids = await pg.evaluate(() => { const D = window.SHL_DATA, SI = window.SHL_SITES; return Object.keys(D.NODES).filter((id) => SI.onMap(id)); });
  const scr = [];
  for (const id of ids) { await lookAt(pg, id, 12); scr.push(Object.assign({ id }, await screenStats(pg))); }
  const worst = scr.slice().sort((a, b) => b.empty - a.empty)[0];
  scr.forEach((s) => console.log('SCREEN ' + s.id + '｜空格 ' + s.empty + '／48' + (s.adj ? '（相鄰）' : '') + '｜筆畫 ' + s.nk + ' 種｜地景 ' + s.lms + '：' + s.lmNames.join('、')));
  check('留白是安排的：倍率 12 的 ' + scr.length + ' 屏，8×6 格裡沒有筆墨的格（水面不算）最多 ' + worst.empty + ' 格（≤4＝一成）、沒有兩格相鄰', scr.every((s) => s.empty <= 4 && !s.adj), scr.filter((s) => s.empty > 4 || s.adj).map((s) => [s.id, s.empty, s.adj]));
  const minK = Math.min(...scr.map((s) => s.nk));
  check('多樣：同一屏至少 10 種筆畫（最少 ' + minK + ' 種）', minK >= 10, scr.filter((s) => s.nk < 10).map((s) => [s.id, s.nk]));
  const pairs = []; for (let i = 1; i < scr.length; i++) pairs.push([scr[i - 1].id, scr[i].id, l1(hist(scr[i - 1].kinds), hist(scr[i].kinds))]);
  check('相鄰兩屏的筆畫分布不同（L1 最小 ' + Math.min(...pairs.map((p) => p[2])) + '，≥0.15）', pairs.every((p) => p[2] >= 0.15), pairs.filter((p) => p[2] < 0.15));
  const lmAvg = Math.round(scr.reduce((a, s) => a + s.lms, 0) / scr.length * 10) / 10, lmMin = Math.min(...scr.map((s) => s.lms));
  check('路上有東西看：倍率 12 每一屏 ≥3 個有名字的地景（最少 ' + lmMin + '、平均 ' + lmAvg + '），名字不壓到地點名（壓到 ' + scr.reduce((a, s) => a + s.lmHit, 0) + '）', lmMin >= 3 && lmAvg >= 4 && scr.every((s) => s.lmHit === 0), scr.filter((s) => s.lms < 3).map((s) => [s.id, s.lms]));
  // 全大陸的山形、樹種（倍率 6 那一檔的筆畫掃整塊大陸）
  const all = await pg.evaluate(() => { const LD = window.SHL_INKLAND, L = LD.marksIn(0, 0, LD.IW, LD.IH, 6), sh = {}, tr = {}; L.forEach((m) => { if (m.k === 'mtn') sh[m.shape] = 1; if (m.k === 'tree' || m.k === 'grove' || m.k === 'copse') tr[m.t] = 1; }); const st = LD.stats(); LD._clear(); return { shapes: Object.keys(sh), trees: Object.keys(tr), n: L.length, st }; });
  check('全大陸用到的山形 ' + all.shapes.length + ' 種（' + all.shapes.join('、') + '）、樹種 ' + all.trees.length + ' 種（' + all.trees.join('、') + '）', all.shapes.length >= 5 && all.trees.length >= 4, all);
  // 各大區的筆畫分布不同（倍率 6，大區中心）
  const regs = await pg.evaluate(() => { const WO = window.SHL_WORLD, IG = window.SHL_INKGEO, C = WO.centroids(); return C.regions.filter((o) => ['灰窯原', '瘴澤與鎮西城', '中山', '東山', '南山', '北山', '崑崙丘'].includes(o.name)).map((o) => { const q = IG.xy(o.x, o.y); return [o.name, q[0], q[1]]; }); });
  const RH = {};
  for (const [nm, x, y] of regs) { await look(pg, x, y, 6); RH[nm] = hist((await screenStats(pg)).kinds); }
  const rp = []; const rn = Object.keys(RH); for (let i = 0; i < rn.length; i++) for (let j = i + 1; j < rn.length; j++) rp.push([rn[i], rn[j], l1(RH[rn[i]], RH[rn[j]])]);
  check('各大區的筆畫分布不同：' + rn.length + ' 個大區兩兩 L1 最小 ' + Math.min(...rp.map((p) => p[2])) + '（≥0.25）', rp.every((p) => p[2] >= 0.25), rp.filter((p) => p[2] < 0.25));
  // 遠看（倍率 4）片狀地點寫片名；只能看的點是水墨小記號
  await lookAt(pg, 'qingwu', 4);
  const farN = await pg.evaluate(() => ['qingwu', 'fuzhao', 'chishi', 'kugu'].map((id) => [id, !!document.querySelector('.wmap .mnode[data-v=' + id + ']'), !!document.querySelector('[data-testid=mlabel-' + id + ']')]));
  check('片狀地點拉遠（倍率 4）也寫片名（' + farN.filter((q) => q[2]).map((q) => q[0]).join('、') + '）', farN.every((q) => !q[1] || q[2]) && farN.filter((q) => q[2]).length >= 3, farN);
  await setView(pg, 194, 166, 8);
  const vp = await pg.evaluate(() => { const e = document.querySelector('[data-testid=wpt-NS-01]'); return e ? { svg: !!e.querySelector('svg.winkpt'), img: !!e.querySelector('img'), lb: !!document.querySelector('.wmap .wlbl.nb[data-v=NS-01]') } : null; });
  check('只能看的點（鎮南城）是水墨小記號加淡墨地名，不再是像素小圖', !!vp && vp.svg && !vp.img && vp.lb, vp);

  // ===== 6. 效能與快取 =====
  const pp = await ctx.newPage(); watch(pp);
  await open(pp, root);
  const rec = () => pp.evaluate(() => { window.__fr = []; let last = performance.now(); const f = (t) => { window.__fr.push(t - last); last = t; if (window.__fr.length < 2000 && window.__rec) requestAnimationFrame(f); }; window.__rec = true; requestAnimationFrame(f); });
  const stop = () => pp.evaluate(() => { window.__rec = false; return window.__fr.slice(1); });
  const box = await pp.locator('[data-testid=worldmap]').boundingBox();
  await rec();
  await pp.mouse.move(box.x + 300, box.y + 400); await pp.mouse.down();
  for (let i = 1; i <= 30; i++) { await pp.mouse.move(box.x + 300 + i * 6, box.y + 400 - i * 3); await pp.waitForTimeout(16); }
  const dragF = await stop(); await pp.mouse.up(); await idle(pp);
  await rec(); await pp.click('[data-testid=btn-zoom-out]'); for (let i = 0; i < 100 && (await pp.evaluate(() => window.SHL_WMAP.view().anim)); i++) await pp.waitForTimeout(20);
  const zoomF = await stop(); await idle(pp);
  await rec(); await pp.click('[data-testid=btn-continent]'); for (let i = 0; i < 100 && (await pp.evaluate(() => window.SHL_WMAP.view().anim)); i++) await pp.waitForTimeout(20);
  const contF = await stop(); await idle(pp);
  await pp.evaluate(() => window.SHL_WMAP.home()); await idle(pp);
  const wk = await pp.evaluate(async () => {
    const G = window.SHL; G.selectDest('chakou'); G.travel(); const fr = []; let last = performance.now();
    for (let i = 0; i < 400 && window.SHL_TRIP.playing(); i++) { await new Promise((r) => requestAnimationFrame(r)); const t = performance.now(); fr.push(t - last); last = t; }
    return fr.slice(4);
  });
  const mx = (a) => Math.round(Math.max(...a));
  check('拖曳（最長 ' + mx(dragF) + 'ms）、縮放（' + mx(zoomF) + 'ms）、看全大陸（' + mx(contF) + 'ms）、小人走路（' + mx(wk) + 'ms）每幀 ≤50ms', mx(dragF) <= 50 && mx(zoomF) <= 50 && mx(contF) <= 50 && mx(wk) <= 50 && dragF.length > 10 && wk.length > 20, { d: mx(dragF), z: mx(zoomF), c: mx(contF), w: mx(wk) });
  // 快取：走一大圈（各倍率、各地方）之後筆畫數不超過上限；底圖快取貼圖跟畫面一樣大
  for (const [x, y, z] of [[300, 300, 12], [900, 400, 12], [1100, 700, 16], [400, 700, 24], [700, 200, 8], [200, 500, 32], [1000, 300, 32], [600, 600, 4]]) await look(pp, x, y, z);
  const cache = await pp.evaluate(() => ({ st: window.SHL_INKLAND.stats(), tex: window.SHL_WMAP_INK._t.cache() }));
  check('分塊筆畫的快取有上限（' + cache.st.marks + ' 筆／上限 ' + cache.st.cap + '，' + cache.st.chunks + ' 塊）；底圖快取貼圖跟畫面一樣大（' + cache.tex.map((c) => c[0] + '×' + c[1]).join('、') + '）', cache.st.marks <= cache.st.cap && cache.st.chunks > 0 && cache.tex.length === 3 && cache.tex.every((c) => c[0] <= 796 + 128 && c[1] <= 560 + 128), cache);
  await lookAt(pg, 'huiyao', 12);
  // PixiJS 自己的系統 ticker（滑鼠事件用，改前 ec8c2ec 就有、每幀一次）不算；我們的程式不准自己排動畫幀
  const fxOff = await pg.evaluate(async () => { let n = 0, px = 0; const raf = window.requestAnimationFrame; window.requestAnimationFrame = (f) => { if (/pixi\.min\.js/.test((new Error().stack || '').split('\n')[2] || '')) px++; else n++; return raf(f); }; await new Promise((r) => setTimeout(r, 800)); window.requestAnimationFrame = raf; return { fx: window.SHL_STAGE.fx, raf: n, pixi: px }; });
  check('fx=0：地圖停著時我們的程式沒有動畫迴圈（0.8 秒內 requestAnimationFrame ' + fxOff.raf + ' 次；PixiJS 系統 ticker ' + fxOff.pixi + ' 次，改前就有）', fxOff.fx === false && fxOff.raf === 0, fxOff);
  await pp.close();

  // ===== 7. ?art=0 不變 =====
  const h0 = await art0Hashes(browser, root);
  check('?art=0：像素輿圖三個視角的截圖雜湊跟改之前一樣', ART0_HASH.every((h, i) => h === h0[i]), { now: h0, before: ART0_HASH });

  // ===== 8. 截圖 =====
  if (WANT_SHOTS) await shots(browser, root, watch);
  check('console 0 error', consoleErrors.length === 0, consoleErrors.slice(0, 5));
  await pg.close(); await ctx.close();
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS' + (pass === results.length ? '' : '，' + (results.length - pass) + ' FAIL'));
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });

async function shots(browser, root, watch) {
  fs.mkdirSync(SHOTS, { recursive: true });
  const cx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const p = await cx.newPage(); watch(p);
  const shot = async (f, pg) => { pg = pg || p; await pg.mouse.move(1270, 715); await pg.waitForTimeout(200); const fp = path.join(SHOTS, 'devart2g-' + f + '.jpg'); let q = 82; await pg.screenshot({ path: fp, type: 'jpeg', quality: q }); while (fs.statSync(fp).size > 300 * 1024 && q > 50) { q -= 8; await pg.screenshot({ path: fp, type: 'jpeg', quality: q }); } console.log('SHOT  ' + path.basename(fp) + '  ' + Math.round(fs.statSync(fp).size / 1024) + 'KB'); };
  await open(p, root + '&fx=0', KNOW_ALL); await at(p, 10);
  await p.evaluate(() => window.SHL_WMAP.home()); await idle(p); await shot('01-home');
  await p.click('[data-testid=btn-continent]'); await idle(p); await shot('02-continent');
  for (const [nm, z] of [['03-huiyao-z4', 4], ['04-huiyao-z8', 8], ['05-huiyao-z16', 16]]) { await lookAt(p, 'yizhan', z); await shot(nm); }
  await lookAt(p, 'zhenxi', 8); await shot('06-zhenxi-z8');
  const rg = await p.evaluate(() => { const WO = window.SHL_WORLD, IG = window.SHL_INKGEO, C = WO.centroids(), f = (n) => { const o = C.regions.find((r) => r.name === n); return IG.xy(o.x, o.y); }; return { 東山: f('東山'), 南山: f('南山'), 北山: f('北山') }; });
  await look(p, rg.東山[0], rg.東山[1], 3); await shot('07-dongshan-z3');
  await look(p, rg.南山[0] - 60, rg.南山[1], 3); await shot('08-nanshan-z3');
  await look(p, rg.北山[0], rg.北山[1] + 20, 4); await shot('09-beishan-z4');
  await look(p, rg.東山[0] + 40, rg.東山[1] - 60, 16); await shot('10-near-mountain-z16');
  await lookAt(p, 'qingwu', 16); await shot('11-near-forest-z16');
  await lookAt(p, 'yizhan', 24); await shot('12-near-plain-z24');
  const rv = await p.evaluate(() => { const r = window.SHL_INKLAND.rivers()[0], q = r.p[Math.floor(r.p.length * 0.3)]; return q; });
  await look(p, rv[0], rv[1], 16); await shot('13-near-river-z16');
  await lookAt(p, 'zhangze', 12); await shot('14-near-swamp-z12');
  const mid = await p.evaluate(() => { const a = window.SHL_SITES.posOf('poxiao'), b = window.SHL_SITES.posOf('duyin'); return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; });
  await look(p, mid[0], mid[1], 12); await shot('15-road-poxiao-duyin-z12');
  await at(p, 22); await p.evaluate(() => window.SHL_WMAP.home()); await idle(p); await shot('16-night-home');
  await at(p, 10);
  await cx.close();
  const ca = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const pa = await ca.newPage(); watch(pa);
  await open(pa, root + '&fx=0&art=0'); await setView(pa, 160, 146, 12); await pa.waitForTimeout(1200); await shot('17-art0-z12', pa);
  await ca.close();
  // 改前改後對照（同視角）：開圖、全大陸、平野中段（官道驛站與灰窯鎮之間）
  const cmp = async (rootX, tag) => {
    const c = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 }); const q = await c.newPage();
    await open(q, rootX + '&fx=0', KNOW_ALL); await at(q, 10);
    await q.evaluate(() => window.SHL_WMAP.home()); await idle(q); await shot('18-cmp-' + tag + '-home', q);
    await q.click('[data-testid=btn-continent]'); await idle(q); await shot('19-cmp-' + tag + '-continent', q);
    await q.evaluate(() => { const a = window.SHL_SITES.posOf('yizhan'), b = window.SHL_SITES.posOf('huiyao'); window.SHL_WMAP.look({ cx: (a[0] + b[0]) / 2, cy: (a[1] + b[1]) / 2 + 8, z: 12 }, 0); }); await idle(q); await shot('20-cmp-' + tag + '-plain', q);
    await c.close();
  };
  await cmp(root, 'after');
  if (process.env.SHL_BEFORE) { const s2 = await serve(path.resolve(process.env.SHL_BEFORE)); await cmp('http://127.0.0.1:' + s2.address().port + '/index.html?seed=' + SEED + '&fresh=1&origin=drifter&walk=0', 'before'); s2.close(); }
}
