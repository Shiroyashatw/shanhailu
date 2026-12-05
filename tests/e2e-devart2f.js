/* 《山海錄》DEV-ART2-f：世界輿圖整張拉開、地點照規模畫、路線退到背景（Node + Playwright，headless Chromium）。
 * 用法：node tests/e2e-devart2f.js [--shots] [--hash]
 *   --shots  另存給製作人看的截圖（1280×720、JPEG、每張 ≤300KB）至 docs/evidence/shots-devart2f-1201/
 *   --hash   只印 ?art=0 像素輿圖的截圖雜湊（拿基準版本跑一次，填進 ART0_HASH；環境變數 SHL_ROOT 指向要測的那一份）
 * 量化目標（水墨模式；全部地點都知道）：
 *   ・間距：倍率 8、12、16 下，任兩個可點的小景中心距 ≥ 1.5 ×（兩幅寬的平均）；小景到大片地方的邊 ≥ 1 × 小景寬；片與片不重疊、至少隔 2 格
 *   ・倍率 12 下最近的一對中心距 ≥ 90px
 *   ・畫面距離與趕路時數的相關係數 r ≥ 0.85（所有能走到的兩兩之間）
 *   ・相對方位：像素輿圖上某一軸差 ≥ 3 格的兩點，水墨輿圖上同一軸的先後不變（0 對反過來）
 *   ・規模：小景面積 鎮西城 ＞ 2.5 × 灰窯鎮 ＞ 驛站；片狀地點整片可點（範圍裡任一點點得到、外面點不到）
 *   ・路：平常不畫野徑、只有官道一道淡墨；滑過去處才畫那一條（墨線＋時數）；選了目的地照舊亮那一條
 *   ・動態地點：自己的水墨記號、名字、剩幾天；點了＝前往近點；趕路經過時亮一下
 *   ・?art=0：位置與截圖雜湊跟改之前一樣；效能：拖曳、縮放、小人走路每幀 ≤50ms；底圖快取不隨大陸變大。 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { chromium } = require('playwright');

const ROOT = process.env.SHL_ROOT ? path.resolve(process.env.SHL_ROOT) : path.resolve(__dirname, '..');
const SHOTS = path.join(ROOT, 'docs/evidence/shots-devart2f-1201');
const WANT_SHOTS = process.argv.includes('--shots'), HASH_ONLY = process.argv.includes('--hash');
const SEED = 20261129;
// 改之前（a4ef855）?art=0 輿圖三個視角的截圖雜湊（node tests/e2e-devart2f.js --hash，SHL_ROOT 指向 a4ef855 的檔案）
const ART0_HASH = ['6cadfb05ab65c527', 'c13e244cf0f2f1c3', '6410608f1947fb09'];   // UI-D（d5）：腳程列移到圖例鈕右邊；地圖底列加了腳程列「檔名 ×倍率」、行囊表頭改「重量」，基準換成改完的 ?art=0；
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
async function idle(page) {
  for (let i = 0; i < 600; i++) {
    const q = await page.evaluate(() => { const I = window.SHL_WMAP_INK, st = I ? I.status() : 'off'; return { a: window.SHL_WMAP.view().anim, st, b: I ? I.busy() : false, ink: !!document.querySelector('.wmap.ink') }; });
    if (!q.a && (!q.ink || (q.st === 'ready' && !q.b))) return;
    await page.waitForTimeout(40);
  }
}
async function stReady(page) { for (let i = 0; i < 300; i++) { const s = await page.evaluate(() => window.SHL_STAGE ? window.SHL_STAGE.status() : 'off'); if (s === 'ready' || s === 'failed' || s === 'off') return s; await page.waitForTimeout(40); } return 'timeout'; }
const setView = async (page, cx, cy, z) => { await page.evaluate((v) => window.SHL_WMAP.setView(v, 0), { cx, cy, z }); await idle(page); };   // 原生座標
const look = async (page, cx, cy, z) => { await page.evaluate((v) => window.SHL_WMAP.look(v, 0), { cx, cy, z }); await idle(page); };          // 水墨輿圖的畫面座標
const O = [307, 322];   // DEV-ART2-g：水墨大陸放大後，DEV-ART2-f 的水墨座標整組平移 GEO.OLD（下面寫死的畫面座標都加上它）
const at = (page, h, wx) => page.evaluate(([h, wx]) => { const S = window.SHL.state; S.t = Math.floor(S.t / 1440) * 1440 + h * 60; window.SHL_TIME._force(wx ? { wx } : {}); window.SHL._k.emit(); }, [h, wx]);
async function open(page, url, pre) {
  await page.goto(url);
  await page.waitForSelector('[data-testid=town]');
  if (pre) await page.evaluate(pre);
  await page.evaluate(() => window.SHL.toMap());
  await page.waitForSelector('[data-testid=worldmap]');
  await stReady(page); await idle(page);
}
const KNOW_ALL = '(() => { const D = window.SHL_DATA, S = window.SHL.state; Object.keys(D.NODES).forEach((k) => { S.known[k] = true; }); })()';
// ?art=0 三個視角的截圖雜湊（只截地圖框）
async function art0Hashes(browser, root) {
  const c0 = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const p0 = await c0.newPage();
  // DEV-WILD-a：斷路幫窩不再隱藏、開局就畫在輿圖上；比對「畫法沒變」時照改之前把它藏回去（只動這一頁的資料，不存檔）
  await open(p0, root + '&fx=0&art=0', '(() => { window.SHL_DATA.NODES.duanluwo.hidden = true; })()');
  const out = [];
  for (const [cx, cy, z] of [[160, 146, 12], [124, 131, 16], [181, 136, 32]]) {
    await setView(p0, cx, cy, z); await p0.mouse.move(1270, 715);
    for (let i = 0; i < 400; i++) { if (!(await p0.evaluate(() => window.SHL_WORLDMAP.tileStats().queue))) break; await p0.waitForTimeout(50); }   // 瓦片是背景慢慢畫的
    await p0.waitForTimeout(300);
    const box = await p0.locator('[data-testid=worldmap]').boundingBox();
    out.push(crypto.createHash('sha1').update(await p0.screenshot({ clip: box, type: 'png' })).digest('hex').slice(0, 16));
  }
  const pos = await p0.evaluate(() => { const D = window.SHL_DATA, SI = window.SHL_SITES; return Object.keys(D.NODES).filter((id) => SI.onMap(id)).map((id) => { const n = D.NODES[id], a = n.at || [n.x, n.y], p = SI.posOf(id); return [id, p[0] === a[0] && p[1] === a[1]]; }); });
  await c0.close();
  return { hash: out, pos };
}

(async () => {
  const srv = await serve();
  const root = 'http://127.0.0.1:' + srv.address().port + '/index.html?seed=' + SEED + '&fresh=1&origin=drifter&walk=0';
  const browser = await chromium.launch();
  if (HASH_ONLY) { const h = await art0Hashes(browser, root); console.log('ART0_HASH = ' + JSON.stringify(h.hash)); await browser.close(); srv.close(); return; }
  const consoleErrors = [];
  const watch = (page) => { page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); }); page.on('pageerror', (e) => consoleErrors.push('pageerror: ' + e.message)); };
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const pg = await ctx.newPage(); watch(pg);
  await open(pg, root + '&fx=0', KNOW_ALL);

  // ===== 1. 間距（三個倍率）、最近一對 =====
  const geo = await pg.evaluate(() => {
    const D = window.SHL_DATA, SI = window.SHL_SITES, IG = window.SHL_INKGEO, MS = window.SHL_MAP_STAND;
    const ids = Object.keys(D.NODES).filter((id) => SI.onMap(id));
    const P = {}; ids.forEach((id) => { P[id] = SI.posOf(id); });
    const out = {};
    [8, 12, 16].forEach((z) => {
      const fp = {}; ids.forEach((id) => { const pa = MS.isPatch(id, z) ? IG.patch(id) : null; fp[id] = pa ? { pa } : { w: MS.size(id, z)[0] }; });
      const bad = [], dist = [];
      for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
        const a = ids[i], b = ids[j], A = fp[a], B = fp[b];
        if (!A.pa && !B.pa) { const d = Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]) * z, need = (A.w + B.w) / 2 * 1.5; dist.push([a, b, Math.round(d)]); if (d < need) bad.push([a, b, Math.round(d), Math.round(need)]); continue; }
        if (A.pa && B.pa) { let m = 1e9; A.pa.poly.forEach((q) => { m = Math.min(m, IG.polyDist(B.pa.poly, q[0], q[1])); }); B.pa.poly.forEach((q) => { m = Math.min(m, IG.polyDist(A.pa.poly, q[0], q[1])); }); if (m < 2) bad.push([a, b, 'patch', Math.round(m * 10) / 10]); continue; }
        const pa = A.pa ? A.pa : B.pa, v = A.pa ? b : a, w = A.pa ? B.w : A.w, d = IG.polyDist(pa.poly, P[v][0], P[v][1]) * z;
        if (d < w) bad.push([a, b, Math.round(d), Math.round(w)]);
      }
      dist.sort((x, y) => x[2] - y[2]);
      out[z] = { n: ids.length, bad, near: dist.slice(0, 3) };
    });
    return out;
  });
  [8, 12, 16].forEach((z) => check('倍率 ' + z + '：' + geo[z].n + ' 個可點地點兩兩之間隔得開（小景中心距 ≥1.5 個小景寬；小景離片邊 ≥1 個小景寬；片與片隔 ≥2 格）', geo[z].bad.length === 0 && geo[z].n >= 30, { bad: geo[z].bad.slice(0, 6), nearest: geo[z].near }));
  check('倍率 12 下最近的一對中心距 ' + geo[12].near[0][2] + 'px（目標 ≥90px）', geo[12].near[0][2] >= 90, geo[12].near);

  // ===== 2. 畫面距離與趕路時數成正比、相對方位沒有反 =====
  const corr = await pg.evaluate(() => {
    const G = window.SHL, D = window.SHL_DATA, SI = window.SHL_SITES, ids = Object.keys(D.NODES).filter((id) => SI.onMap(id)), xs = [], ys = [];
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
      const e = G.route(ids[i], ids[j]); if (!e.length) continue;
      const a = SI.posOf(ids[i]), b = SI.posOf(ids[j]); xs.push(Math.hypot(a[0] - b[0], a[1] - b[1])); ys.push(e.reduce((s, q) => s + q.h, 0));
    }
    const m = (v) => v.reduce((s, q) => s + q, 0) / v.length, mx = m(xs), my = m(ys);
    let sxy = 0, sxx = 0, syy = 0; xs.forEach((x, k) => { sxy += (x - mx) * (ys[k] - my); sxx += (x - mx) ** 2; syy += (ys[k] - my) ** 2; });
    // 相對方位：用像素輿圖上的位置（at 或 x、y）
    const raw = (id) => { const n = D.NODES[id]; return n.at || [n.x, n.y]; }, flip = [];
    for (let i = 0; i < ids.length; i++) for (let j = 0; j < ids.length; j++) for (const ax of [0, 1]) {
      const ra = raw(ids[i]), rb = raw(ids[j]); if (rb[ax] - ra[ax] < 3) continue;
      if (SI.posOf(ids[j])[ax] - SI.posOf(ids[i])[ax] <= 0) flip.push([ids[i], ids[j], ax ? 'y' : 'x']);
    }
    return { n: xs.length, r: Math.round(sxy / Math.sqrt(sxx * syy) * 1000) / 1000, perH: Math.round(m(xs.map((x, k) => x / ys[k])) * 10) / 10, flip };
  });
  check('畫面距離與趕路時數的相關係數 r = ' + corr.r + '（' + corr.n + ' 對，目標 ≥0.85；平均每小時 ' + corr.perH + ' 格）', corr.r >= 0.85 && corr.n > 300, corr.r);
  check('相對方位沒有反（像素輿圖上差 ≥3 格的兩點，東西、南北先後不變）', corr.flip.length === 0, corr.flip.slice(0, 8));

  // ===== 3. 規模分級：小景面積遞增；大城畫得出城牆城門 =====
  const tier = await pg.evaluate(() => { const MS = window.SHL_MAP_STAND, a = (id) => { const s = MS.size(id, 12); return Math.round(s[0] * s[1]); }; return { zhenxi: a('zhenxi'), huiyao: a('huiyao'), yizhan: a('yizhan'), gd40: a('gd40'), jiku: a('jiku'), art: MS.artOf('zhenxi'), village: MS.artOf('zz17'), list: window.SHL_INKVIG.list().length }; });
  check('規模：小景面積 鎮西城 ' + tier.zhenxi + ' ＞ 灰窯鎮 ' + tier.huiyao + ' ＞ 驛站 ' + tier.yizhan + ' ＞ 稅卡 ' + tier.gd40 + '；大城是自己的一幅（' + tier.art + '）、村是村（' + tier.village + '）', tier.zhenxi > tier.huiyao * 2.5 && tier.huiyao > tier.yizhan && tier.yizhan > tier.gd40 && tier.art === 'st_city' && tier.village === 'st_village', tier);

  // ===== 4. 片狀地點整片可點；沉淵祭窟在沼邊 =====
  const patches = [];
  for (const id of ['qingwu', 'fuzhao', 'chishi', 'kugu']) {
    const c = await pg.evaluate((id) => { const p = window.SHL_INKGEO.patch(id); return [p.cx, p.cy]; }, id);
    await look(pg, c[0], c[1], 12);
    patches.push(await pg.evaluate((id) => {
      const IG = window.SHL_INKGEO, P = IG.patch(id), V = window.SHL_WMAP.view(), M = document.querySelector('.wmap').getBoundingClientRect();
      const scr = (x, y) => [M.left + (x - V.cx) * V.z + 398, M.top + (y - V.cy) * V.z + 280];
      const hitId = (x, y) => { const e = document.elementFromPoint(x, y), n = e && e.closest('.mnode'); return n ? n.dataset.v : null; };
      let inOk = 0, inN = 0, outBad = 0, outN = 0;
      for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2, f = 0.25 + 0.5 * ((k * 7) % 5) / 4, q = [P.cx + (P.poly[Math.floor(k * P.poly.length / 24)][0] - P.cx) * f, P.cy + (P.poly[Math.floor(k * P.poly.length / 24)][1] - P.cy) * f]; if (!IG.inPoly(P.poly, q[0], q[1])) continue; const s = scr(q[0], q[1]); if (document.querySelector('.wmap .mlabel[data-v="' + id + '"]') && document.elementFromPoint(s[0], s[1]).closest('.mlabel')) continue; inN++; if (hitId(s[0], s[1]) === id) inOk++; void a; }
      const b = P.box; [[b[0] + 0.3, b[1] + 0.3], [b[2] - 0.3, b[1] + 0.3], [b[0] + 0.3, b[3] - 0.3], [b[2] - 0.3, b[3] - 0.3]].forEach((q) => { if (IG.inPoly(P.poly, q[0], q[1])) return; outN++; const s = scr(q[0], q[1]); if (hitId(s[0], s[1]) === id) outBad++; });
      const n = document.querySelector('[data-testid=node-' + id + ']');
      return { id, inOk, inN, outBad, outN, clip: n ? getComputedStyle(n).clipPath.slice(0, 8) : null, patch: n ? n.classList.contains('patch') : false, w: n ? n.offsetWidth : 0 };
    }, id));
  }
  check('片狀地點（藥林、沼、礦坡、獸徑）整片可點：範圍裡每一點都點得到、範圍外的角點不到（data-testid 仍是 node-<id>）', patches.every((p) => p.patch && p.clip === 'polygon(' && p.inN >= 10 && p.inOk === p.inN && p.outBad === 0 && p.outN >= 2), patches);
  const edge = await pg.evaluate(() => { const IG = window.SHL_INKGEO, P = IG.patch('fuzhao'), j = window.SHL_SITES.posOf('jiku'); return Math.round(IG.polyDist(P.poly, j[0], j[1]) * 10) / 10; });
  check('沉淵祭窟在腐骨沼邊上（離沼邊 ' + edge + ' 格：在外面、不到 6 格）', edge > 1.5 && edge < 6, edge);
  // 點片的範圍＝目的地設成那一區（行為不變）
  await look(pg, 284 + O[0], 182 + O[1], 12);
  const fb = await pg.locator('[data-testid=node-fuzhao]').boundingBox();
  await pg.mouse.click(fb.x + fb.width * 0.45, fb.y + fb.height * 0.4); await idle(pg);
  const d1 = await pg.evaluate(() => ({ dest: window.SHL.state.dest, ring: getComputedStyle(document.querySelector('[data-testid=node-fuzhao]'), '::after').backgroundImage.slice(0, 20) }));
  check('點腐骨沼那一片＝目的地設成腐骨沼；目的地的朱色虛線圈畫在片的邊上', d1.dest === 'fuzhao' && /svg/.test(d1.ring), d1);
  await pg.evaluate(() => { window.SHL.state.dest = null; window.SHL._k.emit(); }); await idle(pg);
  await pg.close();

  // ===== 5. 路退到背景；滑過才畫那一條 =====
  const pr = await ctx.newPage(); watch(pr);
  await open(pr, root + '&fx=0');
  const home = await pr.evaluate(() => {
    const V = window.SHL_WMAP.view(), q = (s) => document.querySelectorAll('.wmap ' + s).length;
    const vis = Array.from(document.querySelectorAll('.wmap .mnode')).map((e) => e.dataset.v);
    return { z: V.z, vis, tr: q('.wr.tr'), dk: q('.wr.dk'), rd: q('.wr.rd:not(.faint)'), faint: q('.wr.rd.faint'), hov: q('.whov') };
  });
  check('開圖（倍率 ' + home.z + '）看得到灰窯鎮和周圍幾個去處（' + home.vis.join('、') + '）', home.z >= 8 && home.vis.includes('huiyao') && home.vis.length >= 4, home.vis);
  check('平常不畫整張路網：野徑 0 條、暗路 0 條；官道只留一道淡墨（' + home.faint + ' 段）', home.tr === 0 && home.dk === 0 && home.rd === 0 && home.faint >= 1, home);
  const cb = await pr.locator('[data-testid=node-chakou]').boundingBox();
  await pr.mouse.move(cb.x + cb.width / 2, cb.y + cb.height / 2); await pr.waitForTimeout(150);
  const hv = await pr.evaluate(() => { const g = document.querySelector('.wmap .whov'), t = document.querySelector('[data-testid=hover-route-tip]'), p = window.SHL.travelPreview('chakou'); return { g: !!g, to: g && g.dataset.to, lines: g ? g.querySelectorAll('polyline.wr').length : 0, edges: p.edges.length, tip: t ? t.textContent : '', hours: p.hours }; });
  check('滑過野徑岔口：畫出從此地過去的那一條（' + hv.lines + ' 段墨線）＋時數「' + hv.tip + '」', hv.g && hv.to === 'chakou' && hv.lines === hv.edges && hv.tip.indexOf(hv.hours + ' 小時') === 0, hv);
  await pr.mouse.move(cb.x + cb.width / 2 + 200, cb.y - 120); await pr.waitForTimeout(150);
  const hv2 = await pr.evaluate(() => document.querySelectorAll('.wmap .whov, .wmap .whovt').length);
  check('滑開就收掉那一條', hv2 === 0, hv2);
  await pr.click('[data-testid=node-chakou]'); await idle(pr);
  const sel = await pr.evaluate(() => ({ dest: window.SHL.state.dest, on: document.querySelectorAll('.wmap .wr.on:not(.hov)').length, tip: !!document.querySelector('[data-testid=route-tip]') }));
  check('點了＝目的地（行為不變），那一條路照舊亮著、旁邊有路程提示', sel.dest === 'chakou' && sel.on >= 1 && sel.tip, sel);
  // 過路費：滑過要經過稅卡的去處，時數旁寫過路費
  await pr.evaluate(() => { window.SHL.state.dest = null; window.SHL.state.loc = 'chishi'; window.SHL.state.mapView = 'region'; window.SHL._k.emit(); }); await idle(pr);
  await look(pr, 258 + O[0], 184 + O[1], 8);
  const fz = await pr.evaluate(() => { const p = window.SHL.travelPreview('fuzhao'); return { toll: p.toll }; });
  const fb2 = await pr.locator('[data-testid=node-fuzhao]').boundingBox().catch(() => null);
  let tollTip = '';
  if (fb2) { await pr.mouse.move(fb2.x + fb2.width * 0.5, fb2.y + fb2.height * 0.45); await pr.waitForTimeout(150); tollTip = await pr.evaluate(() => { const t = document.querySelector('[data-testid=hover-route-tip]'); return t ? t.textContent : ''; }); }
  check('滑過要過稅卡的去處：時數旁寫過路費（赤石廢礦→腐骨沼經礦坡稅卡：「' + tollTip + '」）', fz.toll > 0 && tollTip.indexOf('過路費 ' + fz.toll) >= 0, { fz, tollTip });
  await pr.close();

  // ===== 6. 動態地點：記號、名字、剩幾天；點了＝前往近點；趕路經過亮一下 =====
  const pd = await ctx.newPage(); watch(pd);
  await open(pd, root, "(() => { const t = window.SHL_DYN.force('camp', 'Z2-A2-S03'); t.known = 2; const u = window.SHL_DYN.force('den', 'Z2-A2-S08'); u.known = 2; })()");   // 趕路演出要 fx 開著
  const dm = await pd.evaluate(() => {
    const s = window.SHL_DYN.sites()[0], e = document.querySelector('[data-testid=dmark-' + s.id + ']'), l = e && e.nextElementSibling;
    return { id: s.id, near: s.near, e: !!e, svg: e ? e.querySelectorAll('svg path').length : 0, sym: e ? e.className : '', v: e && e.dataset.v, lab: l && l.classList.contains('wdynl') ? l.textContent : '', left: s.until - window.SHL.dayOf(window.SHL.state.t) + 1, flag: !!document.querySelector('[data-testid=dflag-' + s.near + ']') };
  });
  check('已知的動態地點（流寇營）有自己的水墨記號（' + dm.sym + '）、名字與「剩 ' + dm.left + ' 天」，畫在近點旁邊；近點的小旗照舊', dm.e && dm.svg >= 2 && /smoke/.test(dm.sym) && dm.v === dm.near && dm.lab.indexOf('剩 ' + dm.left + ' 天') > 0 && dm.flag, dm);
  const den = await pd.evaluate(() => window.SHL_DYN.sites()[1]);
  await pd.click('[data-testid=dmark-' + den.id + ']'); await idle(pd);
  const dd = await pd.evaluate(() => window.SHL.state.dest);
  check('點動態地點（獸巢）的記號＝目的地設成它的近點 ' + den.near + '（跟小旗一樣）', dd === den.near, dd);
  await pd.evaluate(() => { window.SHL.state.dest = null; window.SHL._k.emit(); }); await idle(pd);
  const trip = await pd.evaluate(async () => {
    const G = window.SHL; let lit = 0, n = 0; G.selectDest('yizhan'); G.travel();
    for (let i = 0; i < 400 && window.SHL_TRIP.playing(); i++) { await new Promise((r) => requestAnimationFrame(r)); n++; if (document.querySelector('.wmap .wdyn.near')) lit++; }
    return { lit, n, after: document.querySelectorAll('.wmap .wdyn.near').length };
  });
  check('趕路經過流寇營旁邊時，那個記號亮了一下（' + trip.lit + '/' + trip.n + ' 幀），走完就退', trip.lit > 0 && trip.lit < trip.n && trip.after === 0, trip);
  await pd.close();

  // ===== 7. 效能：拖曳、縮放、小人走路；底圖快取的大小有上限 =====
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
  await pp.evaluate(() => window.SHL_WMAP.home()); await idle(pp);
  const wk = await pp.evaluate(async () => {
    const G = window.SHL; G.selectDest('chakou'); G.travel(); const fr = []; let last = performance.now();
    for (let i = 0; i < 400 && window.SHL_TRIP.playing(); i++) { await new Promise((r) => requestAnimationFrame(r)); const t = performance.now(); fr.push(t - last); last = t; }
    return fr.slice(4);
  });
  const cache = await pp.evaluate(() => window.SHL_WMAP_INK._t.cache());
  const dm2 = Math.round(Math.max(...dragF)), zm = Math.round(Math.max(...zoomF)), wm = Math.round(Math.max(...wk));
  check('拖曳（最長 ' + dm2 + 'ms）、縮放（最長 ' + zm + 'ms）、小人走路（最長 ' + wm + 'ms）每幀 ≤50ms', dm2 <= 50 && zm <= 50 && wm <= 50 && dragF.length > 10 && wk.length > 20, { dm2, zm, wm });
  check('底圖快取貼圖跟畫面一樣大（' + cache.map((c) => c[0] + '×' + c[1]).join('、') + '），不隨大陸拉開變大', cache.length === 3 && cache.every((c) => c[0] <= 796 + 128 && c[1] <= 560 + 128), cache);
  await pp.close();
  await ctx.close();

  // ===== 8. ?art=0：位置與截圖雜湊不變 =====
  const a0 = await art0Hashes(browser, root);
  check('?art=0：輿圖上的點照舊畫在原本的位置（' + a0.pos.length + ' 點）', a0.pos.every((q) => q[1]) && a0.pos.length >= 30, a0.pos.filter((q) => !q[1]));
  check('?art=0：像素輿圖三個視角的截圖雜湊跟改之前一樣', ART0_HASH.every((h, i) => h === a0.hash[i]), { now: a0.hash, before: ART0_HASH });

  // ===== 9. 截圖 =====
  if (WANT_SHOTS) {
    fs.mkdirSync(SHOTS, { recursive: true });
    const cx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    const p = await cx.newPage(); watch(p);
    await open(p, root, "(() => { const t = window.SHL_DYN.force('camp', 'Z2-A2-S03'); t.known = 2; const u = window.SHL_DYN.force('den', 'Z2-A2-S08'); u.known = 2; })()");
    let n = 1; const nn = () => String(n++).padStart(2, '0');
    const shot = async (f, keepMouse) => { if (!keepMouse) await p.mouse.move(1270, 715); await p.waitForTimeout(200); const fp = path.join(SHOTS, 'devart2f-' + nn() + '-' + f + '.jpg'); await p.screenshot({ path: fp, type: 'jpeg', quality: 82 }); console.log('SHOT  ' + path.basename(fp) + '  ' + Math.round(fs.statSync(fp).size / 1024) + 'KB'); };
    await at(p, 10); await p.evaluate(() => window.SHL_WMAP.home()); await idle(p); await shot('day-home-z' + (await p.evaluate(() => window.SHL_WMAP.view().z)));
    for (const [nm, x, y, z] of [['z06-whole', 196, 150, 6], ['z08-huiyao', 262, 160, 8], ['z16-huiyao', 276, 148, 16]]) { await look(p, x + O[0], y + O[1], z); await shot('day-' + nm); }
    await look(p, 107 + O[0], 112 + O[1], 12); await shot('day-z12-zhenxi-city');
    await look(p, 290 + O[0], 178 + O[1], 12); await shot('day-z12-fuzhao-jiku');
    await look(p, 236 + O[0], 178 + O[1], 12); await shot('day-z12-qingwu-chishi');
    await p.evaluate(() => window.SHL_WMAP.home()); await idle(p);
    const hb = await p.locator('[data-testid=node-chakou]').boundingBox(); await p.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2); await p.waitForTimeout(250); await shot('hover-route-chakou', true);
    await p.mouse.move(1270, 715);
    await p.evaluate(() => { const G = window.SHL; G.selectDest('yizhan'); G.travel(); }); await p.waitForTimeout(900); await shot('walker-past-camp'); await p.keyboard.press('Escape');
    await p.evaluate(() => window.SHL.toMap()); await idle(p);
    await at(p, 22); await p.evaluate(() => window.SHL_WMAP.home()); await idle(p); await shot('night-home');
    await at(p, 10); await look(p, 196 + O[0], 150 + O[1], 4); await shot('day-z04-region');
    await cx.close();
    const ca = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    const pa = await ca.newPage(); watch(pa);
    await open(pa, root + '&art=0'); await setView(pa, 160, 146, 12); await pa.waitForTimeout(1200); await pa.mouse.move(1270, 715);
    const fa = path.join(SHOTS, 'devart2f-' + nn() + '-art0-z12.jpg'); await pa.screenshot({ path: fa, type: 'jpeg', quality: 82 }); console.log('SHOT  ' + path.basename(fa));
    await ca.close();
  }

  check('console 0 error', consoleErrors.length === 0, consoleErrors.slice(0, 5));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS' + (pass === results.length ? '' : '，' + (results.length - pass) + ' FAIL'));
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
