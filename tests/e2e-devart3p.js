/* 《山海錄》DEV-ART3-p：立體場景——獸徑與裂口（枯骨獸徑 kugu＋sj02、liepeng、sj05、xunshou；酉神裂口外景 liekou＋sj10、sj15）與山脊、深坑、紅霧（Node + Playwright，headless Chromium）。
 * 用法：node tests/e2e-devart3p.js [--shots]
 *   --shots  另存給製作人看的截圖（1280×720、JPEG、每張 ≤300KB）至 docs/evidence/shots-devart3p-1201/
 * 涵蓋（帶 ?art=3，除了對照組）：兩處七個小地點都畫得出來；testid（小地點、採集點、建築、營地、柴、翻找處、看蹄痕、看霧牆）都在、不重複；點擊框蓋在物件上、≥56px；
 *   點了的結算跟不帶 art=3 時相同（看蹄痕、進獵棚、進馴獸棚、看霧牆、採清心葉、挖神骨、撿柴、從神骨堆走到裂口、在裂口門口「進入」）；分鏡驗收（路在高處兩邊往下、紅霧在遠景、
 *   白骨不是一條整齊的線；往下很深、霧牆是站著的牆、地城入口比主角大三倍）；山脊上腳底貼地、沒有人站到崖外；深坑讀像素（斷面比地面暗、有紅光）；紅霧讀像素（紅霧潮時紅的比例更高）；
 *   地城入口物件對到 dun-enter（外景先用預覽 _t.preview('liekou') 驗；F 包的外景表合了再接）；日夜；出事時（獸潮、獸潮前、紅霧潮、裂口異動、清窟、知道馴獸棚）；
 *   效能（lib-frames）；已做的各處逐像素不變（把本包的檔擋掉再畫一次比對：撿骨師營地、青霧藥林、岔口、赤石廢礦、破曉營、後巷）；不帶 art=3 照舊；console 0 error。 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { frameOk, frameTxt } = require('./lib-frames');

const ROOT = path.resolve(__dirname, '..');
const SHOTS = path.join(ROOT, 'docs/evidence/shots-devart3p-1201');
const WANT_SHOTS = process.argv.includes('--shots');
const SEED = 20261129;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg' };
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
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' && !ok ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 900) : detail !== undefined && ok && typeof detail === 'string' ? '  — ' + detail : ''));
}
async function s3Ready(page) { for (let i = 0; i < 400; i++) { const s = await page.evaluate(() => window.SHL_STAGE3D.status()); if (s !== 'loading') return s; await page.waitForTimeout(40); } return 'timeout'; }
// 站到某地點、某時辰；地城（酉神裂口）站在門口
const at = (page, id, hour, wx, day) => page.evaluate(([id, hour, wx, day]) => { const G = window.SHL, S = G.state; if (hour !== undefined) S.t = ((day || Math.floor(S.t / 1440) + 1) - 1) * 1440 + Math.round(hour * 60); window.SHL_TIME._force(wx ? { wx } : {}); S.loc = id; S.townTab = null; S.street = null; S.overlay = null; S.event = null;
  const N = window.SHL_DATA.NODES[id]; S.scene = window.SHL_DATA.PLACES[id] ? 'town' : N.kind === 'dungeon' ? 'dungeon' : 'wild'; if (N.kind === 'dungeon') window.SHL_DUN.enter(id); G._k.emit(); }, [id, hour, wx, day]);
async function open(page, url, loc) {
  for (let i = 0; i < 6; i++) {
    await page.goto(url); await page.waitForSelector('[data-testid=town]');
    if (!/art=3/.test(url)) return;
    await s3Ready(page); await at(page, loc || 'kugu', 10, 'clear', 1); await page.waitForTimeout(150);
    if (await page.evaluate(() => window.SHL_STAGE3D.status() === 'ready' && window.SHL_LOCAL3D.on())) return;
    console.log('      （立體場景退回了：' + await page.evaluate(() => window.SHL_STAGE3D.why()) + '，重開）');
  }
}
const frames = (page, ms) => page.evaluate((ms) => new Promise((res) => { const fr = []; let last = performance.now(); const t0 = last; const f = (t) => { fr.push(t - last); last = t; if (t - t0 > ms) return res(fr.slice(3)); requestAnimationFrame(f); }; requestAnimationFrame(f); }), ms);
const dupIds = (page) => page.evaluate(() => { const c = {}; document.querySelectorAll('[data-testid]').forEach((e) => { const k = e.getAttribute('data-testid'); c[k] = (c[k] || 0) + 1; }); return Object.keys(c).filter((k) => c[k] > 1); });
const tids = (page) => page.evaluate(() => Array.from(document.querySelectorAll('[data-testid]')).map((e) => e.dataset.testid).filter((t) => /^(spot-|gpt-|bld-|site-|act-|btn-|dun-)/.test(t)).sort());
const snap = (page) => page.evaluate(() => { const S = window.SHL.state; return JSON.stringify({ t: S.t, hp: S.hp, fat: S.fat, food: S.food, silver: S.silver, pack: S.pack, loc: S.loc, tab: S.townTab, scene: S.scene, corrupt: S.corrupt, ev: S.event && (S.event.title || S.event.kind || 1), log: S.log.filter((l) => !/^(WASD 或點空地走動|點建築進去辦事)/.test(l.text)).slice(-3).map((l) => l.text), dun: !!(S.dun && S.dun.liekou && S.dun.liekou.at), pts: S.scene === 'wild' ? window.SHL.nodeState(S.loc).pts : null }); });   // 開場的操作說明看斜視角開不開（?art=3 讓給立體場景），不比
const press = (page, tid) => page.evaluate((tid) => { const b = document.querySelector('[data-testid="' + tid + '"]'); if (!b) return false; b.click(); return true; }, tid);
const clickAt = async (page, tid) => { const c = await page.evaluate((tid) => { const e = document.querySelector('[data-testid="' + tid + '"]'); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, tid); if (!c) return false; await page.mouse.click(c[0], c[1]); await page.waitForTimeout(80); await page.mouse.move(1270, 715); return true; };
const shot = async (name, page, clip) => { const f = path.join(SHOTS, name + '.jpg'); for (const q of [80, 70, 60, 50]) { await page.screenshot({ path: f, type: 'jpeg', quality: q, clip }); if (fs.statSync(f).size <= 300 * 1024) break; } };
const ALL = { kugu: ['kugu', 'sj02', 'liepeng', 'sj05', 'xunshou'], liekou: ['sj10', 'sj15'] };
const SPOTS = [].concat(ALL.kugu, ALL.liekou);
const OBJS = { sj02: ['o3-hoofs'], liepeng: ['o3-huntshed'], xunshou: ['o3-pen'], sj15: ['o3-mistwall'] };
// 結算對照：art=0 按原本的按鈕、art=3 點畫面上的物件
const ACTS = [['sj02', 'site-tracks', 'o3-hoofs'], ['liepeng', 'bld-liepeng_0', 'o3-huntshed'], ['xunshou', 'bld-xunshou_0', 'o3-pen'], ['sj15', 'site-mist', 'o3-mistwall'],
  ['kugu', 'gpt-h1', 'gpt-h1'], ['sj10', 'gpt-s1', 'gpt-s1'], ['kugu', 'act-wood', 'o3-wood'], ['sj05', 'gpt-s1', 'gpt-s1'], ['sj10', 'spot-liekou', 'o3-spot-liekou']];
const known = (page) => page.evaluate(() => { window.SHL.state.known.xunshou = true; });
// 畫面上紅的比例（讀畫布：r 明顯壓過 g、b 的像素）
const redFrac = (page) => page.evaluate(() => {
  window.SHL_LOCAL3D._t.draw(); const c = document.querySelector('[data-testid=stage3d]'), g = document.createElement('canvas'); g.width = c.width; g.height = c.height; const x = g.getContext('2d'); x.drawImage(c, 0, 0); const d = x.getImageData(0, 0, g.width, g.height).data;
  let n = 0, red = 0; for (let i = 0; i < d.length; i += 4 * 7) { n++; if (d[i] > 70 && d[i] > d[i + 1] * 1.35 && d[i] > d[i + 2] * 1.3) red++; } return Math.round(red / n * 1000) / 10;
});

(async () => {
  const srv = await serve();
  const root = 'http://127.0.0.1:' + srv.address().port + '/index.html?seed=' + SEED + '&fresh=1&origin=drifter&walk=0';
  const browser = await chromium.launch();
  const consoleErrors = [];
  const watch = (page) => { page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); }); page.on('pageerror', (e) => consoleErrors.push('pageerror: ' + e.message)); };
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });

  // ===== 1. 對照組（不帶 art=3） =====
  const p0 = await ctx.newPage(); watch(p0);
  await open(p0, root + '&fx=0'); await known(p0);
  const base = {};
  for (const id of SPOTS) { await at(p0, id, 10, 'clear', 1); base[id] = await tids(p0); }
  await at(p0, 'liekou', 10, 'clear', 1); const door0 = await tids(p0);
  check('預設不帶 art=3：沒有立體場景、沒有 o3-*；七個小地點的按鈕都在；裂口門口有「進入」（dun-enter）', await p0.evaluate(() => typeof window.THREE === 'undefined' && !document.querySelector('[data-testid=stage3d]') && !document.querySelector('[data-testid^=o3-]'))
    && base.sj02.includes('site-tracks') && base.liepeng.includes('bld-liepeng_0') && base.xunshou.includes('bld-xunshou_0') && base.sj15.includes('site-mist') && base.sj10.includes('gpt-s1') && door0.includes('dun-enter'), { door0 });
  const res0 = [];
  for (const [id, btn] of ACTS) { await at(p0, id, 10, 'clear', 1); await p0.waitForTimeout(30); const ok = await press(p0, btn); await p0.waitForTimeout(60); res0.push([id, btn, ok, await snap(p0)]); }
  await at(p0, 'liekou', 10, 'clear', 1); await p0.evaluate(() => { window.SHL.state.combat = null; window.SHL._k.emit(); }); await press(p0, 'dun-enter'); await p0.waitForTimeout(60); const enter0 = await snap(p0);
  await p0.close();

  // ===== 2. 立體場景（fx=0）：每個小地點畫得出來、testid、點擊框 =====
  const pg = await ctx.newPage(); watch(pg);
  await open(pg, root + '&art=3&fx=0'); await known(pg);
  const bad = { area: [], tid: [], dup: [], cover: [], size: [] };
  for (const id of SPOTS) {
    await at(pg, id, 10, 'clear', 1); await pg.waitForTimeout(60);
    const st = await pg.evaluate(() => { const s = window.SHL_LOCAL3D.state(); return s && { area: s.area, view: s.view, stage: s.stage }; });
    const want = Object.keys(ALL).find((a) => ALL[a].includes(id));
    if (!st || st.area !== want || st.view !== 'wild' || !st.stage) bad.area.push([id, st]);
    const now = await tids(pg), miss = base[id].filter((t) => !now.includes(t));
    const o3miss = await pg.evaluate((ts) => ts.filter((t) => !document.querySelector('[data-testid="' + t + '"]')), (OBJS[id] || []).concat(['o3-fire', 'o3-wood', 'o3-look']));
    if (miss.length || o3miss.length) bad.tid.push([id, miss, o3miss]);
    const d = await dupIds(pg); if (d.length) bad.dup.push([id, d]);
    const cv = await pg.evaluate(() => {
      const X = window.SHL_LOCAL3D._x, C = X.cur(), W = C.W, el = C.el, er = el.getBoundingClientRect(), out = [], small = [];
      el.querySelectorAll('[data-o3]').forEach((e) => {
        const k = e.getAttribute('data-o3'), o = W.hit.objs[k]; if (!o || !o.box || e.offsetWidth === 0) return;
        if (e.getAttribute('aria-disabled') === 'true') return;
        const r = e.getBoundingClientRect(), p = X.rectOf(W, o.box), cx = er.left + p.x + p.w / 2, cy = er.top + p.y + p.h / 2;
        const inside = cx >= r.left - 2 && cx <= r.right + 2 && cy >= r.top - 2 && cy <= r.bottom + 2;
        const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2), mine = top && (top === e || e.contains(top));
        const t = e.dataset.testid || e.className; if (/^spot-/.test(t)) return;
        const ex = r.left + r.width / 2, ey = r.top + r.height / 2; if (ex < er.left || ex > er.right || ey < er.top || ey > er.bottom) return;
        const same = top && (top.dataset.testid === e.dataset.o3for || top.dataset.o3for === e.dataset.testid || (top.dataset.o3for && top.dataset.o3for === e.dataset.o3for));
        if (!inside || (!mine && !same)) out.push([t, inside, top && (top.dataset.testid || top.className)]);
        if (o.ring && o.ring.visible && (r.width < 55.5 || r.height < 55.5)) small.push([t, Math.round(r.width), Math.round(r.height)]);
      });
      return { out, small };
    });
    if (cv.out.length) bad.cover.push([id, cv.out]); if (cv.small.length) bad.size.push([id, cv.small]);
  }
  check('兩處七個小地點都畫得出來（立體場景、野外畫面、各自的擺設表）', bad.area.length === 0, bad.area);
  check('testid 一個不少（跟不帶 art=3 時一樣；加上營地、柴、翻找處與畫了的物件）', bad.tid.length === 0, bad.tid);
  check('testid 每個唯一', bad.dup.length === 0, bad.dup);
  check('點擊框蓋在投影出來的物件上、框的中心點得到它自己', bad.cover.length === 0, bad.cover);
  check('有亮環的可互動物件，可點範圍 ≥ 56×56px', bad.size.length === 0, bad.size);
  const objOk = await (async () => { const out = {}; for (const id of Object.keys(OBJS)) { await at(pg, id, 10, 'clear', 1); out[id] = await pg.evaluate((ts) => ts.map((t) => { const e = document.querySelector('[data-testid="' + t + '"]'), o = e && window.SHL_LOCAL3D._hit.probe(e.dataset.o3); return [t, !!e && !!o && o.ring, e && e.dataset.o3for]; }), OBJS[id]); } return out; })();
  check('蹄痕＝看蹄痕、獵棚與馴獸棚門口＝進去、霧牆＝看霧牆：腳下有亮環、點了＝原本那顆按鈕', Object.values(objOk).every((L) => L.every((q) => q[1] && q[2])), objOk);
  // 馴獸棚：DEV-WILD-a 起不再隱藏（G.known 一直認），沒被引薦時岩後也畫木柵、柵裡的獸、名牌與點擊框
  const xun0 = await pg.evaluate(() => { const S = window.SHL.state; delete S.known.xunshou; S.loc = 'kugu'; S.scene = 'wild'; window.SHL._k.emit(); const W = window.SHL_LOCAL3D._x.cur().W, k = window.SHL_LOCAL3D._kit.state(); const r = { pen: W.timed[0].visible, beast: 'beast' in k.groups, spot: !!document.querySelector('[data-testid=spot-xunshou],[data-testid=o3-spot-xunshou]') }; S.known.xunshou = true; window.SHL._k.emit(); const k2 = window.SHL_LOCAL3D._kit.state(); r.pen2 = W.timed[0].visible; r.beast2 = 'beast' in k2.groups; return r; });
  check('馴獸棚（DEV-WILD-a 不再隱藏）：沒被引薦時岩後也有木柵、柵裡的獸、名牌；引薦後照舊', xun0.pen && xun0.beast && xun0.spot && xun0.pen2 && xun0.beast2, xun0);

  // ===== 3. 結算跟不帶 art=3 相同 =====
  const pa = await ctx.newPage(); watch(pa);
  await open(pa, root + '&art=3&fx=0'); await known(pa);
  const res3 = [];
  for (const [id, , o3] of ACTS) { await at(pa, id, 10, 'clear', 1); await pa.waitForTimeout(60); const ok = await clickAt(pa, o3); await pa.waitForTimeout(80); res3.push([id, o3, ok, await snap(pa)]); }
  const jd = (a, b) => { const A = JSON.parse(a), B = JSON.parse(b); return Object.keys(A).filter((k) => JSON.stringify(A[k]) !== JSON.stringify(B[k])).map((k) => [k, A[k], B[k]]); };
  const diff = res0.map((q, i) => (q[3] === res3[i][3] && res3[i][2] ? null : [q[0], q[1], res3[i][1], res3[i][2], jd(q[3], res3[i][3])])).filter(Boolean);
  check('點畫面上的物件，結算跟不帶 art=3 按原本的按鈕相同（看蹄痕、進獵棚、進馴獸棚、看霧牆、採清心葉、挖神骨、撿柴、追狼跡、從神骨堆走到裂口門口）', diff.length === 0, diff);
  await at(pa, 'liekou', 10, 'clear', 1); await pa.evaluate(() => { window.SHL.state.combat = null; window.SHL._k.emit(); }); await pa.waitForTimeout(60); const door3 = await tids(pa), dst = await pa.evaluate(() => { const s = window.SHL_LOCAL3D.state(), e = document.querySelector('[data-testid=o3-riftgate]'); return { area: s && s.area, stage: s && s.stage, gate: !!e, for: e && e.dataset.o3for, ring: !!(e && window.SHL_LOCAL3D._hit.probe(e.dataset.o3).ring) }; }); const okc = await clickAt(pa, 'o3-riftgate'); await pa.waitForTimeout(80); const enter3 = await snap(pa);
  check('裂口門口（DEV-ART3-o 的地城外景，SD.DUNGATE.liekou）：畫外景、門口的按鈕一樣；點棧道頂（o3-riftgate，有亮環）＝「進入」，結算一樣（進到第一層）', dst.area === 'liekou' && dst.stage && dst.gate && dst.for === 'dun-enter' && dst.ring && okc && door0.every((t) => door3.includes(t)) && enter0 === enter3 && /"dun":true/.test(enter3), { dst, door0, door3, d: jd(enter0, enter3), e: enter3.slice(-200) });
  await pa.close();

  // ===== 4. 地城外景：入口物件（站在裂口門口量） =====
  await at(pg, 'liekou', 10, 'clear', 1); await pg.waitForTimeout(80);
  const gate = await pg.evaluate(() => {
    const SD = window.SHL_STAGE3D_DATA, A = SD.AREA.liekou, I = SD.INTER.liekou.liekou, g = A.dunGate, o = I.objs[0], X = window.SHL_LOCAL3D._x, C = X.cur(), W = C && C.W;
    const st = A.spots.liekou.stand, r = X.rectOf(W, g.box), f = X.figRectAt(W, st[0], st[1], X.hAt(W, st[0], st[1]));
    return { area3: W && W.a, reg: SD.DUNGATE && SD.DUNGATE.liekou, to: o.to, ring: !!o.ring, box: JSON.stringify(o.box) === JSON.stringify(g.box), gw: Math.round(r.w), gh: Math.round(r.h), fw: Math.round(f.w), fh: Math.round(f.h), area: Math.round(r.w * r.h / (f.w * f.h) * 10) / 10, inV: r.x > 0 && r.x + r.w < X.VW && r.y > 0 && r.y + r.h < W.h };
  });
  check('裂口的地城入口：登記在 SD.DUNGATE（liekou → 擺設表 liekou）、棧道頂的物件對到 dun-enter（有亮環）', gate.area3 === 'liekou' && gate.reg === 'liekou' && gate.to === 'dun-enter' && gate.ring && gate.box, gate);
  check('分鏡驗收③：站在裂口門口，入口比主角大三倍以上（面積 ' + gate.area + ' 倍、高 ' + gate.gh + ' 對 ' + gate.fh + 'px），在畫面裡', gate.area >= 3 && gate.gh >= gate.fh * 1.5 && gate.inV, gate);
  await at(pg, 'sj10', 10, 'clear', 1); await pg.waitForTimeout(60);
  const sp = await pg.evaluate(() => { const e = document.querySelector('[data-testid=o3-spot-liekou]'); return e && e.dataset.o3for; });
  check('站在神骨堆、霧牆前時，裂口的入口是「走過去」（o3-spot-liekou＝spot-liekou；結算見上一條）', sp === 'spot-liekou', sp);

  // ===== 5. 分鏡驗收（量得到的） =====
  await at(pg, 'kugu', 10, 'clear', 1); await pg.waitForTimeout(60);
  const kg = await pg.evaluate(() => {
    const X = window.SHL_LOCAL3D._x, W = X.cur().W, A = W.A, road = A.streets[0][3], out = [];
    for (let i = 1; i < road.length - 2; i++) { const a = road[i], b = road[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; out.push([X.hAt(W, m[0], m[1]), X.hAt(W, m[0] + nx * 5.5, m[1] + nz * 5.5), X.hAt(W, m[0] - nx * 5.5, m[1] - nz * 5.5)]); }
    const B = W.rift.bones, offs = B.map((b) => b[2]), mean = offs.reduce((s, v) => s + v, 0) / B.length, sd = Math.sqrt(offs.reduce((s, v) => s + (v - mean) * (v - mean), 0) / B.length), sz = new Set(B.map((b) => b[3].toFixed(3))).size;
    return { ridge: out.map((q) => q.map((v) => Math.round(v * 10) / 10)), up: out.every((q) => Math.abs(q[0]) < 0.2 && q[2] < -2.5) && out.filter((q) => q[1] < -2.5).length >= 2, bones: B.length, sd: Math.round(sd * 100) / 100, sizes: sz };
  });
  check('獸徑驗收①：路在脊頂（高 0），路南 5.5 單位外都往下掉 2.5 以上；路北除了兩條支脊（獵棚、馬獸棚的平台）也是', kg.up, kg.ridge);
  check('獸徑驗收③：白骨不是一條整齊的線（' + kg.bones + ' 根，離路線的遠近標準差 ' + kg.sd + '、' + kg.sizes + ' 種大小）', kg.bones >= 40 && kg.sd >= 0.4 && kg.sizes >= kg.bones * 0.9, kg);
  const west = await pg.evaluate(() => { window.SHL_LOCAL3D._t.draw(); const c = document.querySelector('[data-testid=stage3d]'), g = document.createElement('canvas'); g.width = c.width; g.height = c.height; const x = g.getContext('2d'); x.drawImage(c, 0, 0); const sample = (x0, x1) => { const d = x.getImageData(Math.round(g.width * x0), 0, Math.round(g.width * (x1 - x0)), Math.round(g.height * 0.12)).data; let r = 0, b = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; b += d[i + 2]; } return Math.round(r / Math.max(1, b) * 100) / 100; }; return { west: sample(0, 0.25), east: sample(0.75, 1) }; });
  check('獸徑驗收②：紅霧在遠景看得到（畫面頂上西邊紅藍比 ' + west.west + '，比東邊 ' + west.east + ' 紅）', west.west > west.east + 0.1 && west.west > 1.25, west);
  // 裂口：往下很深、霧牆是一堵站著的牆
  const lk = await pg.evaluate(() => {
    const SD = window.SHL_STAGE3D_DATA, A = SD.AREA.liekou, q = A.levels[0];
    window.SHL_LOCAL3D._t.preview('liekou', null, 10); const X = window.SHL_LOCAL3D._x, W = X.cur().W;
    const deep = X.hAt(W, q.at[0], q.at[1]), wall = W.rift.walls[0], m = wall.ms[0].m, n = new (X.T()).Vector3(0, 0, 1).applyQuaternion(m.getWorldQuaternion(new (X.T()).Quaternion()));
    const top = X.scr(W, wall.G.position.x, 8, wall.G.position.z), bot = X.scr(W, wall.G.position.x, 0, wall.G.position.z);
    const strata = W.pits && W.pits[0] && W.pits[0].wall.visible;
    window.SHL_LOCAL3D._t.preview(); return { deep: Math.round(deep * 10) / 10, deepest: Math.min(...Object.keys(SD.AREA).filter((a) => SD.AREA[a].levels).map((a) => Math.min(0, ...SD.AREA[a].levels.filter((l) => l.h < 0 && !Array.isArray(l.h)).map((l) => l.h)))), ny: Math.round(Math.abs(n.y) * 100) / 100, wallPx: Math.round(bot[1] - top[1]), strata };
  });
  check('裂口驗收①：往下很深（坑底 ' + lk.deep + '，全灰窯原最深）、北壁蓋著地層斷面', lk.deep <= -4.5 && lk.deep <= lk.deepest + 0.01 && lk.strata, lk);
  check('裂口驗收②：霧牆是一堵站著的牆（面是直立的、法線水平；畫面上高 ' + lk.wallPx + 'px），不是一片地霧', lk.ny < 0.05 && lk.wallPx > 120, lk);

  // ===== 6. 深坑讀像素：斷面比地面暗、有紅光 =====
  const pitPx = await pg.evaluate(() => {
    const SD = window.SHL_STAGE3D_DATA, q = SD.AREA.liekou.levels[0], X = window.SHL_LOCAL3D._x;
    window.SHL_LOCAL3D._t.preview('liekou', null, 10); window.SHL_STAGE3D_DATA.RIFT.lay(); const W = X.cur().W;
    const cr = Math.cos(q.rot), sr = Math.sin(q.rot), wp = (d, th) => { const lx = q.rr[0] * d * Math.cos(th), lz = q.rr[1] * d * Math.sin(th); return [q.at[0] + lx * cr - lz * sr, q.at[1] + lx * sr + lz * cr]; };
    const wall = [], floor = [], ground = [];
    [-0.5, -0.35, -0.65].forEach((t) => { const th = Math.PI * 2 + t * Math.PI; [0.92, 0.87].forEach((d) => { const p = wp(d, th); wall.push([p[0], X.hAt(W, p[0], p[1]) + 0.05, p[1]]); }); const g = wp(1.4, th); ground.push([g[0], X.hAt(W, g[0], g[1]), g[1]]); const f = wp(0.4, Math.PI * 1.5 + t * 2); floor.push([f[0], q.h + 0.1, f[1]]); });
    [0.3, 0.7].forEach((t) => { const g = wp(1.35, Math.PI / 2 + t); ground.push([g[0], X.hAt(W, g[0], g[1]), g[1]]); });
    const px = window.SHL_LOCAL3D._kit.px(wall.concat(floor, ground)), lum = (c) => (c[0] + c[1] + c[2]) / 3, avg = (L) => Math.round(L.reduce((s, c) => s + lum(c), 0) / L.length);
    const W0 = px.slice(0, wall.length), F = px.slice(wall.length, wall.length + floor.length), G = px.slice(wall.length + floor.length);
    window.SHL_LOCAL3D._t.preview();
    return { wall: avg(W0), ground: avg(G), floorRed: F.filter((c) => c[0] > c[1] * 1.6 && c[0] > 90).length + '/' + F.length, wallRed: Math.round(W0.reduce((s, c) => s + c[0] / Math.max(1, c[2]), 0) / W0.length * 100) / 100, F: F.map((c) => c.slice(0, 3)) };
  });
  check('深坑讀像素：斷面比坑外的地面暗（' + pitPx.wall + ' 對 ' + pitPx.ground + '）、坑底是紅光（' + pitPx.floorRed + '）', pitPx.wall < pitPx.ground && +pitPx.floorRed.split('/')[0] >= 2, pitPx);

  // ===== 7. 山脊：腳底貼地、沒有人站到崖外 =====
  const cliff = await pg.evaluate(() => {
    const SD = window.SHL_STAGE3D_DATA, A = SD.AREA.kugu, I = SD.INTER.kugu, hy = SD.TERRAIN.field(A), bad = [], e = 0.25;
    const slope = (x, z) => Math.hypot(hy(x + e, z) - hy(x - e, z), hy(x, z + e) - hy(x, z - e)) / (2 * e);
    const pt = (k, p) => { if (!p) return; const h = hy(p[0], p[1]), s = slope(p[0], p[1]); if (h < -0.35 || s > 0.35) bad.push([k, p, Math.round(h * 100) / 100, Math.round(s * 100) / 100]); };
    Object.keys(A.spots).forEach((s) => pt(s + '.stand', A.spots[s].stand));
    (A.crowd || []).forEach((c) => { if (!/wraith|sewn/.test(c[2])) pt('crowd:' + c[2] + '@' + c[4], c); });
    Object.keys(I).forEach((s) => { const q = I[s]; ['fire', 'wood', 'look', 'track0'].forEach((f) => pt(s + '.' + f, q[f])); (q.herb || []).forEach((p) => pt(s + '.herb', p)); });
    return bad;
  });
  check('山脊上沒有人、營地、柴、翻找處、採集點站到崖外（都在脊頂：高 ≥ −0.35、坡度 ≤ 0.35）', cliff.length === 0, cliff);
  const feet = [];
  for (const id of ['kugu', 'liepeng', 'sj05', 'xunshou', 'sj15']) {
    await at(pg, id, 10, 'clear', 1); await pg.waitForTimeout(40);
    feet.push(await pg.evaluate((id) => {
      const X = window.SHL_LOCAL3D._x, C = X.cur(), W = C.W, m = W.pc, h = X.hAt(W, m.position.x, m.position.z), r = window.SHL_LOCAL3D.state().pc, foot = X.scr(W, m.position.x, h, m.position.z);
      let worst = 0; if (W.crowd) Object.keys(W.crowd.groups).forEach((k) => { const G = W.crowd.groups[k]; G.items.forEach((e, i) => { worst = Math.max(worst, Math.abs(G.pos[i * 12 + 1] - X.hAt(W, e[0], e[1]) - (e[6] || 0))); }); });
      return { id, y: Math.round(m.position.y * 100) / 100, h: Math.round(h * 100) / 100, dy: Math.round(Math.abs(r.y + r.h - foot[1])), worst: Math.round(worst * 1000) / 1000 };
    }, id));
  }
  check('山脊上腳底貼地：主角立牌的 y＝地面高度、畫面上腳底＝那一點投影；背景人也是', feet.every((f) => Math.abs(f.y - f.h) < 0.01 && f.dy <= 2 && f.worst < 0.01), feet);

  // ===== 8. 日夜 =====
  const dn = [];
  for (const id of ['kugu', 'sj10']) for (const hr of [10, 22]) { await at(pg, id, hr, 'clear', 1); await pg.waitForTimeout(50); dn.push(await pg.evaluate(([id, hr]) => { const s = window.SHL_LOCAL3D.state(), k = window.SHL_LOCAL3D._kit.state(); return { id, hr, phase: s.mood[0], groups: Object.keys(k.groups).sort().join(','), people: k.people }; }, [id, hr])); }
  const g = (id, hr) => dn.find((q) => q.id === id && q.hr === hr);
  check('日夜：白天獸徑有獵頭、削箭的、抬山豬的、撿骨的；夜裡只剩火邊兩人與守夜的', ['boss', 'arrow', 'carry', 'picker'].every((k) => g('kugu', 10).groups.includes(k)) && /^(beast,)?fire,watch$/.test(g('kugu', 22).groups), dn.slice(0, 2));
  check('日夜：白天裂口有點名的破曉兵、跪拜的、撿骨的、抬遺骸的；夜裡只剩一個哨兵（與樹上的黑影）', ['muster', 'cultist', 'picker', 'bearer'].every((k) => g('sj10', 10).groups.includes(k)) && g('sj10', 22).groups === 'crowpost,watch', dn.slice(2));
  const nightGlow = await pg.evaluate(() => { const p = window.SHL_LOCAL3D._x.cur().W.pits[0]; return { night: window.SHL_LOCAL3D._x.cur().W.phase, k: p.gm.opacity }; });
  check('夜裡裂口底的紅光照著（坑底的光比白天亮）', nightGlow.night === 'night' && nightGlow.k > 0.4, nightGlow);

  // ===== 9. 出事時（只讀狀態、只影響畫面）與紅霧讀像素 =====
  const tide = (on, pre) => pg.evaluate(([on, pre]) => { const S = window.SHL.state, d = Math.floor(S.t / 1440) + 1; if (!('_t0' in S.world)) S.world._t0 = S.world.tide; S.world.tide = on ? { start: d - 1, end: d + 2, town: 'duyin' } : pre ? { start: d + 1, end: d + 3, town: 'duyin' } : S.world._t0; window.SHL._k.emit(); }, [on, pre]);
  await at(pg, 'kugu', 10, 'clear', 1); await tide(1);
  const tk = await pg.evaluate(() => { const W = window.SHL_LOCAL3D._x.cur().W, k = window.SHL_LOCAL3D._kit.state(); return { wolves: W.crowd.groups.tide && W.crowd.groups.tide.mesh.visible ? W.crowd.groups.tide.items.length : 0, vis: W.timed.map((B) => B.visible ? B.userData.when : null).filter(Boolean), carry: !!k.groups.carry }; });
  await at(pg, 'sj10', 10, 'clear', 1); const tl = await pg.evaluate(() => window.SHL_LOCAL3D._kit.state().groups);
  await tide(0, 1); await at(pg, 'kugu', 10, 'clear', 1); const pre = await pg.evaluate(() => window.SHL_LOCAL3D._x.cur().W.timed.map((B) => B.visible ? B.userData.when : null).filter(Boolean));
  await tide(0, 0); await at(pg, 'kugu', 10, 'clear', 1); const calm = await pg.evaluate(() => window.SHL_LOCAL3D._x.cur().W.timed.map((B) => B.visible ? B.userData.when : null).filter(Boolean));
  check('獸潮：獸徑整條路新的蹄印、' + tk.wolves + ' 道狼影往東跑；裂口的哨撤了（沒有點名的破曉兵）', tk.wolves >= 10 && tk.vis.includes('tide') && !tl.muster && tl.cultist, { tk, tl });
  check('獸潮前（兩天內要來）：道口的蹄印先新起來；平常都沒有', pre.includes('pretide') && !pre.includes('tide') && !calm.includes('tide') && !calm.includes('pretide'), { pre, calm });
  const red = async (id, on) => { await at(pg, id, 10, 'clear', 1); await pg.evaluate((on) => { if (on) window.SHL._debug.forceWxEvent({ kind: 'redmist', phase: 'strike', day: 1 }); else window.SHL_TIME._force({ wx: 'clear' }); window.SHL._k.emit(); }, on); await pg.waitForTimeout(60); };
  const rm = {};
  for (const id of ['kugu', 'sj15', 'sj10']) {
    await red(id, 0); const a = await redFrac(pg), fa = await pg.evaluate(() => { const W = window.SHL_LOCAL3D._x.cur().W; return { far: Math.round(W.scene.fog.far), wall: W.rift.walls[0] ? W.rift.walls[0].G.position.x : null, groups: window.SHL_LOCAL3D._kit.state().groups }; });
    await red(id, 1); const b = await redFrac(pg), fb = await pg.evaluate(() => { const W = window.SHL_LOCAL3D._x.cur().W; return { far: Math.round(W.scene.fog.far), wall: W.rift.walls[0] ? W.rift.walls[0].G.position.x : null, on: W.redOn, groups: window.SHL_LOCAL3D._kit.state().groups }; });
    rm[id] = { a, b, fa, fb };
  }
  await red('kugu', 0);
  check('紅霧讀像素：平常裂口就是全場最紅（霧牆前 ' + rm.sj15.a + '%、神骨堆 ' + rm.sj10.a + '%，獸徑 ' + rm.kugu.a + '%）', rm.sj15.a > rm.kugu.a && rm.sj10.a > rm.kugu.a && rm.sj15.a >= 15, rm);
  check('紅霧潮時紅的比例更高（獸徑 ' + rm.kugu.a + '→' + rm.kugu.b + '%、霧牆前 ' + rm.sj15.a + '→' + rm.sj15.b + '%、神骨堆 ' + rm.sj10.a + '→' + rm.sj10.b + '%）、能見度降低（霧拉近）', ['kugu', 'sj15', 'sj10'].every((k) => rm[k].b > rm[k].a + 3 && rm[k].fb.far < rm[k].fa.far && rm[k].fb.on), rm);
  check('紅霧潮：霧牆往前推 4、獸徑路邊有霧妖的影子、拜裂教的人不在霧邊', rm.sj15.fb.wall - rm.sj15.fa.wall === 4 && 'wraith' in rm.kugu.fb.groups && !('wraith' in rm.kugu.fa.groups) && !rm.sj15.fb.groups.cultist, { sj15: [rm.sj15.fa, rm.sj15.fb], kugu: [rm.kugu.fa.groups, rm.kugu.fb.groups] });
  // 裂口異動（紅霧潮過後，同 game.js aftermathInfo 的擲法）：坑底更亮；接了清窟委託：棧道頂多三個兵
  const rx = await pg.evaluate(() => { const TM = window.SHL_TIME, S = window.SHL.state, P = window.SHL_DATA.WX.REDMIST.RIFT_P; let e1 = -1, e0 = -1; for (let i = 0; i < 400 && (e1 < 0 || e0 < 0); i++) { const h = TM.hashK(S.seed, i, 25); if (h < P && e1 < 0) e1 = i; if (h >= P && e0 < 0) e0 = i; } return [e1, e0]; });
  const riftx = async (se) => { await at(pg, 'sj10', 10, 'clear', 1); return pg.evaluate((se) => { window.SHL._debug.forceWxEvent({ kind: 'redmist', phase: 'after', day: 1, strikeEnd: se }); window.SHL._k.emit(); const W = window.SHL_LOCAL3D._x.cur().W; return { k: W.pits[0].k, col: W.rift.cols[0].k }; }, se); };
  const rx1 = await riftx(rx[0]), rx0 = await riftx(rx[1]);
  check('紅霧潮過後裂口異動：坑底的光、霧柱更亮；沒有異動時照舊', rx1.k > 1.2 && rx1.col > 1 && rx0.k === 1, { rx, rx1, rx0 });
  await at(pg, 'sj10', 10, 'clear', 1);
  const cl = await pg.evaluate(() => { const S = window.SHL.state, q = S.quests.find((x) => x.id === 'b_liekou'), s0 = q.status; q.status = 'active'; window.SHL._k.emit(); const a = window.SHL_LOCAL3D._kit.state().groups.squad || 0; q.status = s0; window.SHL._k.emit(); return { a, b: window.SHL_LOCAL3D._kit.state().groups.squad || 0 }; });
  check('接了「裂口殘影」清窟委託：棧道頂多一隊兵（' + cl.a + ' 人）；沒接時沒有', cl.a === 3 && cl.b === 0, cl);

  // ===== 10. 截圖 =====
  if (WANT_SHOTS) {
    fs.mkdirSync(SHOTS, { recursive: true });
    const S = [['01-kugu-day', 'kugu', 10], ['02-kugu-dusk', 'kugu', 18.5], ['03-kugu-night', 'kugu', 22], ['08-liepeng', 'liepeng', 10], ['09-sj05-gully', 'sj05', 10], ['10-xunshou-known', 'xunshou', 10],
      ['14-sj10-day', 'sj10', 10], ['15-sj10-night', 'sj10', 22], ['16-sj15-mistwall', 'sj15', 10], ['17-sj15-dusk', 'sj15', 18.5]];
    for (const [n, id, hr] of S) { await at(pg, id, hr, 'clear', 1); await pg.waitForTimeout(150); await shot('devart3p-' + n, pg); }
    const look = async (n, id, hr, x, z, w) => { await at(pg, id, hr, 'clear', 1); await pg.waitForTimeout(100); await pg.evaluate(([x, z, w]) => window.SHL_LOCAL3D._kit.look(x, z, w), [x, z, w]); await pg.waitForTimeout(80); await shot('devart3p-' + n, pg); await pg.evaluate(() => window.SHL_LOCAL3D._kit.look()); };
    await look('04-kugu-hunters-arrows', 'kugu', 10, -5.0, -5.0, 9);
    await look('05-kugu-boar-carry', 'kugu', 10, -0.4, -1.2, 8);
    await look('06-kugu-bonepicker', 'kugu', 10, -10.0, -3.2, 8);
    await look('07-kugu-ridge-closeup', 'kugu', 10, 7.0, 4.6, 16);
    await look('18-liekou-muster', 'sj10', 10, 3.6, 1.0, 9);
    await look('19-liekou-cultist', 'sj15', 10, -12.2, 2.4, 8);
    await look('20-liekou-bearers', 'sj10', 10, 9.0, 2.0, 10);
    await look('21-liekou-pit-closeup', 'sj10', 10, -1.4, -6.0, 15);
    // 地城外景：到了裂口門口（還沒下去）
    for (const [n, hr] of [['11-liekou-gate-day', 10], ['12-liekou-gate-dusk', 18.5], ['13-liekou-gate-night', 22]]) { await at(pg, 'liekou', hr, 'clear', 1); await pg.waitForTimeout(150); await shot('devart3p-' + n, pg); }
    // 紅霧潮前後
    for (const [n, id] of [['22-kugu-redmist', 'kugu'], ['23-sj15-redmist', 'sj15']]) { await red(id, 1); await pg.waitForTimeout(150); await shot('devart3p-' + n, pg); }
    await red('kugu', 0);
    await tide(1); await at(pg, 'kugu', 10, 'clear', 1); await pg.waitForTimeout(150); await shot('devart3p-24-kugu-tide', pg); await tide(0, 0);
    for (const [n, id, tid] of [['25-kugu-interact', 'kugu', 'gpt-h1'], ['26-sj15-interact', 'sj15', 'o3-mistwall'], ['27-sj02-interact', 'sj02', 'o3-hoofs']]) {
      await at(pg, id, 10, 'clear', 1); await pg.waitForTimeout(80);
      const c = await pg.evaluate((t) => { const e = document.querySelector('[data-testid="' + t + '"]'), r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, tid); await pg.mouse.move(c[0], c[1]); await pg.waitForTimeout(120); await shot('devart3p-' + n, pg); await pg.mouse.move(1270, 715);
    }
  }

  // ===== 11. 效能（每幀計時：中位數 ≤50ms、>100ms ≤5%；新場景不比灰窯鎮慢） =====
  const pf = await ctx.newPage(); watch(pf);
  await open(pf, root + '&art=3');
  const perf = {};
  for (const id of ['huiyao', 'kugu', 'sj10']) { await at(pf, id, 10, 'clear', 1); await pf.waitForTimeout(400); perf[id] = frameOk(await frames(pf, 2500)); }
  ['kugu', 'sj10'].forEach((id) => check('效能：' + id + ' ' + frameTxt(perf[id]) + '（灰窯鎮 ' + perf.huiyao.med + 'ms）', perf[id].ok && perf[id].med <= Math.max(perf.huiyao.med * 1.2, perf.huiyao.med + 4), perf[id]));
  if (WANT_SHOTS) {   // 跟最像的另一處並排：獸徑對青霧藥林、裂口對撿骨師營地（同一個時辰）
    for (const [n, a, b] of [['28-compare-kugu-qingwu', 'kugu', 'qingwu'], ['29-compare-sj10-shigu', 'sj10', 'shigu'], ['30-compare-sj15-shigu-redmist', 'sj15', 'shigu']]) {
      const cl = { x: 253, y: 7, width: 795, height: 480 }, rmist = /redmist/.test(n), I = [];
      for (const id of [a, b]) { await at(pf, id, 10, 'clear', 1); if (rmist) await pf.evaluate(() => { window.SHL._debug.forceWxEvent({ kind: 'redmist', phase: 'strike', day: 1 }); window.SHL._k.emit(); }); await pf.waitForTimeout(300); I.push(await pf.screenshot({ type: 'png', clip: cl })); }
      await pf.evaluate(() => { window.SHL_TIME._force({ wx: 'clear' }); window.SHL._k.emit(); });
      const cmp = await ctx.newPage(); await cmp.setViewportSize({ width: 1280, height: 720 });
      await cmp.setContent('<body style="margin:0;background:#111;display:flex;gap:8px;align-items:center;justify-content:center;height:720px"><img style="width:632px" src="data:image/png;base64,' + I[0].toString('base64') + '"><img style="width:632px" src="data:image/png;base64,' + I[1].toString('base64') + '"></body>');
      await cmp.waitForTimeout(200); await shot('devart3p-' + n, cmp); await cmp.close();
    }
  }
  await pf.close();

  // ===== 12. 已做的各處逐像素不變：同一個時辰，本包的檔擋掉（js/stage3d_rift.js 不載）再畫一次比對 =====
  const pix = async (page, id) => { await at(page, id, 10, 'clear', 1); await page.waitForTimeout(80); return page.evaluate(() => { window.SHL_STAGE3D._t.setLevel(1); window.SHL_LOCAL3D._t.draw(); const c = document.querySelector('[data-testid=stage3d]'), g = document.createElement('canvas'); g.width = c.width; g.height = c.height; const x = g.getContext('2d'); x.drawImage(c, 0, 0); const d = x.getImageData(0, 0, g.width, g.height).data; let h = 0; for (let i = 0; i < d.length; i += 3) h = (h * 31 + d[i]) >>> 0; return h; }); };
  const ctxB = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  await ctxB.route(/stage3d_rift\.js/, (r) => r.abort());
  const pb = await ctxB.newPage(); await open(pb, root + '&art=3&fx=0', 'huiyao');
  const pn = await ctx.newPage(); watch(pn); await open(pn, root + '&art=3&fx=0');
  const same = [];
  for (const id of ['shigu', 'qingwu', 'chakou', 'chishi', 'poxiao', 'houxiang']) { const a = await pix(pb, id), b = await pix(pn, id); same.push([id, a === b]); }
  const blocked = await pb.evaluate(() => !window.SHL_STAGE3D_DATA.AREA.kugu);
  check('已做的各處逐像素不變（擋掉本包的檔再畫一次比對：撿骨師營地的紅霧遠景、青霧藥林、岔口、赤石廢礦、破曉營、後巷；灰窯鎮有照時間走的路人、不逐像素比）', blocked && same.every((q) => q[1]), same);
  await pb.close(); await ctxB.close(); await pn.close();

  check('console 0 error', consoleErrors.length === 0, consoleErrors.slice(0, 5));
  await pg.close(); await browser.close(); srv.close();
  const n = results.filter((r) => r.ok).length;
  console.log('\n結果：' + n + '/' + results.length + ' PASS');
  process.exit(n === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
