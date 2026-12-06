/* 《山海錄》DEV-ART3-o：立體場景——沼澤類（腐骨沼兩張：甲・北岸與水寨 fuzhao、乙・沼心與西岸 fuzhaob；沉淵祭窟外景 jiku）、同一個區分幾張、地城外景、沼水面與棧道（Node + Playwright，headless Chromium）。
 * 用法：node tests/e2e-devart3o.js [--shots]
 *   --shots  另存給製作人看的截圖（1280×720、JPEG、每張 ≤300KB）至 docs/evidence/shots-devart3o-1201/
 * 涵蓋（帶 ?art=3，除了對照組）：八個小地點分在兩張、畫得出來、testid（跟不帶 art=3 一樣）都在且唯一、點擊框蓋在物件上、亮環的範圍 ≥56px；
 *   從一張走到另一張（點出口、點另一張的小地點名牌、點示意圖、搭渡口的船）的結算跟不帶 art=3 點同一顆鈕相同（時間、體力、不擲路上事件）；換張有演出、主角走到要去的小地點；
 *   示意圖；沼水面讀像素（黑、比藥林的溪暗、冒泡會動）、棧道上站得住、人不站進水裡、標竿路走得通；分鏡驗收（兩張都看得到標竿、骨層一層一層、火盆三座在畫面中段、洞口往下）；
 *   祭窟：art=3 到了先是外景、點洞口進地城、進去之後跟不帶 art=3 相同（同一個種子）；不帶 art=3 照舊；不洩漏沼蠱草棚、無名古塚；日夜；出事時；效能（lib-frames）；
 *   別處的地面沒有沼、沒有棧道；console 0 error。 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { frameOk, frameTxt } = require('./lib-frames');

const ROOT = path.resolve(__dirname, '..');
const SHOTS = path.join(ROOT, 'docs/evidence/shots-devart3o-1201');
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
// 站到某地點、某時辰；dun＝地城門口（scene 'dungeon'）
const at = (page, id, hour, wx, dun) => page.evaluate(([id, hour, wx, dun]) => { const G = window.SHL, S = G.state; if (hour !== undefined) S.t = Math.round(hour * 60); window.SHL_TIME._force(wx ? { wx } : {}); S.loc = id; S.townTab = null; S.street = null; S.overlay = null; S.event = null; S.scene = dun ? 'dungeon' : window.SHL_DATA.PLACES[id] ? 'town' : 'wild'; G._k.emit(); }, [id, hour, wx, dun]);
async function open(page, url) {
  for (let i = 0; i < 8; i++) {
    await page.goto(url); await page.waitForSelector('[data-testid=town]');
    if (!/art=3/.test(url)) return;
    await s3Ready(page); await at(page, 'chakou', 10, 'clear'); await page.waitForTimeout(150);
    if (await page.evaluate(() => window.SHL_STAGE3D.status() === 'ready' && window.SHL_LOCAL3D.on())) return;
    console.log('      （立體場景退回了：' + await page.evaluate(() => window.SHL_STAGE3D.why()) + '，重開）');
  }
}
const frames = (page, ms) => page.evaluate((ms) => new Promise((res) => { const fr = []; let last = performance.now(); const t0 = last; const f = (t) => { fr.push(t - last); last = t; if (t - t0 > ms) return res(fr.slice(3)); requestAnimationFrame(f); }; requestAnimationFrame(f); }), ms);
const dupIds = (page) => page.evaluate(() => { const c = {}; document.querySelectorAll('[data-testid]').forEach((e) => { const k = e.getAttribute('data-testid'); c[k] = (c[k] || 0) + 1; }); return Object.keys(c).filter((k) => c[k] > 1); });
const tids = (page) => page.evaluate(() => Array.from(document.querySelectorAll('[data-testid]')).map((e) => e.dataset.testid).filter((t) => /^(spot-|gpt-|bld-|site-|act-|btn-|grave-|dun-|black-)/.test(t)).sort());
const snap = (page) => page.evaluate(() => { const S = window.SHL.state; return JSON.stringify({ t: S.t, hp: S.hp, fat: S.fat, food: S.food, silver: S.silver, pack: S.pack, loc: S.loc, tab: S.townTab, scene: S.scene, ev: S.event && (S.event.title || S.event.kind || 1), log: S.log.filter((l) => !/^(WASD 或點空地走動|點建築進去辦事)/.test(l.text)).slice(-3).map((l) => l.text), dun: S.dun && S.dun.jiku ? JSON.stringify(S.dun.jiku) : null }); });   // 開場的操作說明看斜視角開不開（?art=3 讓給立體場景），不比
const press = (page, tid) => page.evaluate((tid) => { const b = document.querySelector('[data-testid="' + tid + '"]'); if (!b) return false; b.click(); return true; }, tid);
const clickAt = async (page, tid) => { const c = await page.evaluate((tid) => { const e = document.querySelector('[data-testid="' + tid + '"]'); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, Math.max(r.top + 4, r.top + r.height / 2)]; }, tid); if (!c) return false; await page.mouse.click(c[0], c[1]); await page.waitForTimeout(80); await page.mouse.move(1270, 715); return true; };
const idle = (page) => page.evaluate(async () => { for (let i = 0; i < 120 && (window.SHL_LOCAL3D.walking() || (window.SHL_LOCAL3D._exit && window.SHL_LOCAL3D._exit.state() && window.SHL_LOCAL3D._exit.state().hold)); i++) await new Promise((r) => setTimeout(r, 50)); });
const shot = async (name, page, clip) => { const f = path.join(SHOTS, name + '.jpg'); for (const q of [80, 70, 60, 50]) { await page.screenshot({ path: f, type: 'jpeg', quality: q, clip }); if (fs.statSync(f).size <= 300 * 1024) break; } };
const ev = (page, fn, arg) => page.evaluate(fn, arg);
const SHEET = { fuzhao: ['fuzhao', 'fz03', 'fz04', 'fz06', 'fz07'], fuzhaob: ['fz02', 'dukou', 'gucao'] };
const SPOTS = [].concat(SHEET.fuzhao, SHEET.fuzhaob);
// 這些小地點「畫了、對到按鈕的東西」（INTER.objs）
const OBJS = { fz06: ['o3-hutshop', 'o3-hutlodge'], fz07: ['o3-pole'], dukou: ['o3-ferryman', 'o3-ferryback'], gucao: ['o3-gushed'] };
// 先讓渡口、沼蠱草棚都聽說過（兩邊都一樣；只是讓按鈕出現）
const knowAll = (page) => ev(page, () => { const S = window.SHL.state; S.known = S.known || {}; S.known.gucao = true; S.ferry = S.ferry || {}; S.ferry.known = true; });
// 結算對照：在兩邊做一樣的事（art=0 按原本的按鈕；art=3 點畫面上的東西）。[在哪, art=0 按的鈕, art=3 點的東西]
const ACTS = [['fuzhao', 'spot-fz02', 'exit-fz02'], ['fz03', 'spot-fz02', 'spot-fz02'], ['fz02', 'spot-fz07', 'dmap-fz07'], ['fz02', 'spot-fz06', 'spot-fz06'], ['fz04', 'spot-gucao', 'spot-gucao'],
  ['fuzhao', 'grave-ferry', 'o3-ferryboat'], ['dukou', 'grave-ferry-back', 'o3-ferryback'], ['fuzhao', 'spot-fz06', 'o3-spot-fz06'], ['fz06', 'bld-fz06_0', 'o3-hutshop'], ['fz06', 'bld-fz06_1', 'o3-hutlodge'],
  ['fz07', 'site-pole', 'o3-pole'], ['dukou', 'bld-dukou_0', 'o3-ferryman'], ['gucao', 'bld-gucao_0', 'o3-gushed'], ['fuzhao', 'gpt-m1', 'gpt-m1'], ['fz02', 'gpt-s1', 'gpt-s1']];
// 祭窟：從腐骨沼趕路過去（規則照舊）→ 門口 →「進去」
const toJiku = (page) => ev(page, () => { const G = window.SHL, S = G.state; S.event = null; S.loc = 'fuzhao'; S.scene = 'wild'; S.t = 600; G._k.emit(); G.toMap(); G.selectDest('jiku'); G.travel(); return { scene: S.scene, loc: S.loc, ev: !!S.event }; });

(async () => {
  const srv = await serve();
  const root = 'http://127.0.0.1:' + srv.address().port + '/index.html?seed=' + SEED + '&fresh=1&origin=drifter&walk=0';
  const browser = await chromium.launch();
  const consoleErrors = [];
  const watch = (page) => { page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); }); page.on('pageerror', (e) => consoleErrors.push('pageerror: ' + e.message)); };
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });

  // ===== 1. 對照組（不帶 art=3）：照舊；記下每個小地點的按鈕、做一輪事的結算、到祭窟進地城 =====
  const p0 = await ctx.newPage(); watch(p0);
  await open(p0, root + '&fx=0');
  await knowAll(p0);
  const base = {};
  for (const id of SPOTS) { await at(p0, id, 10, 'clear'); base[id] = await tids(p0); }
  await at(p0, 'jiku', 10, 'clear', true); base.jiku = await tids(p0);
  check('預設不帶 art=3：沒有立體場景、沒有 o3-*；祭窟門口照舊是說明卡＋「進去」鈕', await p0.evaluate(() => typeof window.THREE === 'undefined' && !document.querySelector('[data-testid=stage3d]') && !document.querySelector('[data-testid^=o3-]') && !document.querySelector('[data-testid=dmap]')) && base.jiku.includes('dun-enter') && base.fz06.includes('bld-fz06_1'), base.jiku);
  const res0 = [];
  for (const [id, btn] of ACTS) { await at(p0, id, 10, 'clear'); await p0.waitForTimeout(30); const ok = await press(p0, btn); await p0.waitForTimeout(60); res0.push([id, btn, ok, await snap(p0)]); }
  const j0 = await toJiku(p0); await p0.waitForTimeout(60); const j0door = await snap(p0); const j0ok = await press(p0, 'dun-enter'); await p0.waitForTimeout(60); const j0in = await snap(p0);
  await p0.close();

  // ===== 2. 立體場景（fx=0）：八個小地點分在兩張、畫得出來、testid、點擊框 =====
  const pg = await ctx.newPage(); watch(pg);
  await open(pg, root + '&art=3&fx=0');
  await knowAll(pg);
  const bad = { area: [], tid: [], dup: [], cover: [], size: [] };
  for (const id of SPOTS.concat(['jiku'])) {
    await at(pg, id, 10, 'clear', id === 'jiku'); await pg.waitForTimeout(60);
    const st = await pg.evaluate(() => { const s = window.SHL_LOCAL3D.state(); return s && { area: s.area, view: s.view, stage: s.stage }; });
    const want = id === 'jiku' ? 'jiku' : Object.keys(SHEET).find((a) => SHEET[a].includes(id));
    if (!st || st.area !== want || !st.stage) bad.area.push([id, st]);
    const now = await tids(pg), miss = base[id].filter((t) => !now.includes(t));
    const o3miss = await pg.evaluate((ts) => ts.filter((t) => !document.querySelector('[data-testid="' + t + '"]')), (OBJS[id] || []).concat(id === 'jiku' ? ['o3-cave', 'o3-look'] : ['o3-fire', 'o3-wood', 'o3-look']));
    if (miss.length || o3miss.length) bad.tid.push([id, miss, o3miss]);
    const d = await dupIds(pg); if (d.length) bad.dup.push([id, d]);
    const cv = await pg.evaluate(() => {
      const X = window.SHL_LOCAL3D._x, C = X.cur(), W = C.W, el = C.el, er = el.getBoundingClientRect(), out = [], small = [];
      el.querySelectorAll('[data-o3]').forEach((e) => {
        const k = e.getAttribute('data-o3'), o = W.hit.objs[k]; if (!o || !o.box || e.offsetWidth === 0) return;
        if (e.getAttribute('aria-disabled') === 'true') return;
        const r = e.getBoundingClientRect(), p = X.rectOf(W, o.box), cx = er.left + p.x + p.w / 2, cy = er.top + p.y + p.h / 2;
        const inside = cx >= r.left - 2 && cx <= r.right + 2 && cy >= r.top - 2 && cy <= r.bottom + 2;
        const ex = r.left + r.width / 2, ey = Math.max(er.top + 4, r.top + r.height / 2), top = document.elementFromPoint(ex, ey), mine = top && (top === e || e.contains(top));
        const t = e.dataset.testid || e.className; if (/^spot-/.test(t)) return;
        if (ex < er.left || ex > er.right || ey < er.top || ey > er.bottom) return;
        const same = top && (top.dataset.testid === e.dataset.o3for || top.dataset.o3for === e.dataset.testid || (top.dataset.o3for && top.dataset.o3for === e.dataset.o3for));
        if (!inside || (!mine && !same)) out.push([t, inside, top && (top.dataset.testid || top.className)]);
        if (o.ring && o.ring.visible && (r.width < 55.5 || r.height < 55.5)) small.push([t, Math.round(r.width), Math.round(r.height)]);
      });
      return { out, small };
    });
    if (cv.out.length) bad.cover.push([id, cv.out]); if (cv.small.length) bad.size.push([id, cv.small]);
  }
  check('八個小地點分在兩張（甲：腐骨沼、毒藤叢、沼蛭淺灘、沼民水寨、沼路標竿；乙：沼底骨層、沼地渡口、沼蠱草棚）、祭窟門口一張，都畫得出來', bad.area.length === 0, bad.area);
  check('testid 一個不少（跟不帶 art=3 時一樣的小地點、採集點、建築、看標竿、渡口的船、進去…；加上營地、柴、翻找處、洞口與畫了的物件）', bad.tid.length === 0, bad.tid);
  check('testid 每個唯一', bad.dup.length === 0, bad.dup);
  check('點擊框蓋在投影出來的物件上、框的中心點得到它自己（沒被別的框蓋住）', bad.cover.length === 0, bad.cover);
  check('有亮環的可互動物件，可點範圍 ≥ 56×56px', bad.size.length === 0, bad.size);
  const objOk = await (async () => { const out = {}; for (const id of Object.keys(OBJS)) { await at(pg, id, id === 'dukou' ? 19 : 10, 'clear'); out[id] = await pg.evaluate((ts) => ts.map((t) => { const e = document.querySelector('[data-testid="' + t + '"]'), o = e && window.SHL_LOCAL3D._hit.probe(e.dataset.o3); return [t, !!e && !!o && o.ring, e && e.dataset.o3for]; }), OBJS[id]); } return out; })();
  check('水寨貨棚、竹樓、標竿、撐篙人（黃昏到清晨）、回程的船、沼蠱草棚：腳下有亮環、點了＝原本那顆按鈕', Object.values(objOk).every((L) => L.every((q) => q[1] && q[2])), objOk);
  // 示意圖
  await at(pg, 'fz03', 10, 'clear'); await pg.waitForTimeout(60);
  const mp = await ev(pg, () => window.SHL_LOCAL3D._exit.state());
  check('示意圖：腐骨沼兩塊（北岸與水寨、沼心與西岸），在毒藤叢時標「北岸與水寨」；出口（往沼心與西岸）畫著、有亮環、在畫面下緣', mp.map.length === 2 && mp.map.find((m) => m.id === 'fz07').on && !mp.map.find((m) => m.id === 'fz02').on && mp.exits.length === 1 && mp.exits[0].shown && mp.exits[0].ring && mp.exits[0].rect.y > 300, mp);
  await at(pg, 'dukou', 10, 'clear'); await pg.waitForTimeout(60);
  const mp2 = await ev(pg, () => window.SHL_LOCAL3D._exit.state());
  check('在乙張（渡口）：示意圖標「沼心與西岸」；出口（往北岸與水寨）在畫面上緣', mp2.area === 'fuzhaob' && mp2.map.find((m) => m.id === 'fz02').on && mp2.exits[0].shown && mp2.exits[0].rect.y < 120, mp2);

  // ===== 3. 結算跟不帶 art=3 相同 =====
  const pa = await ctx.newPage(); watch(pa);
  await open(pa, root + '&art=3&fx=0');
  await knowAll(pa); await at(pa, 'jiku', 10, 'clear', true);   // 對照組也先看過祭窟門口（門口那一頁會先記下這一輪的地城）
  const res3 = [], landed = [];
  for (const [id, , o3] of ACTS) { await at(pa, id, 10, 'clear'); await pa.waitForTimeout(60); const ok = await clickAt(pa, o3); await pa.waitForTimeout(60); await idle(pa); res3.push([id, o3, ok, await snap(pa)]); landed.push(await ev(pa, () => { const s = window.SHL_LOCAL3D.state(); return s && [s.area, window.SHL.state.loc]; })); }
  const diff = res0.map((q, i) => (q[3] === res3[i][3] && res3[i][2] ? null : [q[0], q[1], res3[i][1], q[3].slice(0, 300), res3[i][3].slice(0, 300)])).filter(Boolean);
  check('點畫面上的東西（出口、另一張的名牌、示意圖、渡口的船、建築門口、標竿、採集點），結算跟不帶 art=3 點原本的按鈕相同（時間、體力、日誌、到哪裡）', diff.length === 0, diff);
  const noEv = res3.slice(0, 5).every((q) => JSON.parse(q[3]).ev === null && JSON.parse(q[3]).scene === 'wild');
  check('從一張走到另一張：區內走動、不擲路上事件（五趟都直接到了、沒有事件）', noEv, res3.slice(0, 5).map((q) => q[3].slice(0, 120)));
  check('換張之後畫的是那一張：沼底骨層→乙、毒藤叢點骨層→乙、骨層點示意圖→甲（到沼路標竿）、骨層點水寨→甲、搭船→乙・渡口、回程→甲', JSON.stringify(landed.slice(0, 7)) === JSON.stringify([['fuzhaob', 'fz02'], ['fuzhaob', 'fz02'], ['fuzhao', 'fz07'], ['fuzhao', 'fz06'], ['fuzhaob', 'gucao'], ['fuzhaob', 'dukou'], ['fuzhao', 'fuzhao']]), landed.slice(0, 7));
  // 祭窟
  const j3 = await toJiku(pa); await pa.waitForTimeout(80); const j3door = await snap(pa);
  const door = await ev(pa, () => { const s = window.SHL_LOCAL3D.state(), c = document.querySelector('[data-testid=o3-cave]'), e = document.querySelector('[data-testid=dun-enter]'); return { area: s && s.area, stage: !!document.querySelector('.dun [data-testid=stage3d]'), cave: !!c && c.dataset.o3for, enter: !!e, card: !!document.querySelector('[data-testid=dun-door]') }; });
  check('art=3 到了祭窟先是外景（立體畫面畫在地城門口、洞口可點＝「進去」；說明卡與原本的鈕還在）；趕路結算跟不帶 art=3 相同', j3.scene === 'dungeon' && door.area === 'jiku' && door.stage && door.cave === 'dun-enter' && door.enter && door.card && JSON.stringify(j0) === JSON.stringify(j3) && j0door === j3door, { j0, j3, door, j0door: j0door.slice(0, 200), j3door: j3door.slice(0, 200) });
  const j3ok = await clickAt(pa, 'o3-cave'); await pa.waitForTimeout(150); const j3in = await snap(pa);
  const inside = await ev(pa, () => ({ grid: !!document.querySelector('[data-testid=dun-grid]'), stage: !!document.querySelector('[data-testid=stage3d]'), l3: window.SHL_LOCAL3D.on() }));
  check('點洞口＝進地城：進去之後的狀態（層、位置、時間、日誌、這一輪的地城）跟不帶 art=3 按「進去」完全相同；裡面照舊是方格圖、沒有立體畫面', j0ok && j3ok && j0in === j3in && inside.grid && !inside.stage && !inside.l3, { j0in: j0in.slice(0, 300), j3in: j3in.slice(0, 300), inside });
  await pa.close();

  // ===== 4. 換張的演出（fx 開著）：先在這一張走到出口、換張、在那一張從霧裡走出來到要去的小地點 =====
  const pw = await ctx.newPage(); watch(pw);
  await open(pw, root + '&art=3');
  await knowAll(pw);
  await at(pw, 'fz06', 10, 'clear'); await pw.waitForTimeout(200);
  const t0 = await ev(pw, () => window.SHL.state.t);
  await clickAt(pw, 'spot-fz02');
  const mid = await ev(pw, async () => { await new Promise((r) => setTimeout(r, 120)); const s = window.SHL_LOCAL3D._exit.state(); return { hold: s.hold, area: s.area, walking: window.SHL_LOCAL3D.walking(), loc: window.SHL.state.loc }; });
  await idle(pw); await pw.waitForTimeout(200);
  const end = await ev(pw, () => { const s = window.SHL_LOCAL3D._exit.state(), A = window.SHL_STAGE3D_DATA.AREA.fuzhaob; return { area: s.area, pc: s.pc, stand: A.spots.fz02.stand, t: window.SHL.state.t, loc: window.SHL.state.loc }; });
  check('換張有演出：點了先結算（已經在沼底骨層），畫面還留在甲、主角在走；演完換成乙、主角站在骨層邊的乾地', mid.hold && mid.area === 'fuzhao' && mid.walking && mid.loc === 'fz02' && end.area === 'fuzhaob' && Math.hypot(end.pc[0] - end.stand[0], end.pc[1] - end.stand[1]) < 0.2 && end.t > t0, { mid, end });
  const walkOk = await ev(pw, () => {   // 走出去、走進來的路都不踩進水（沿標竿路、棧道）
    const SD = window.SHL_STAGE3D_DATA, TR = SD.TERRAIN, D = SD.DISTRICT.fuzhao, bad = [];
    D.exits.forEach((e) => { const A = SD.AREA[D.parts[e.from].area], pts = [A.hub].concat(e.way, [e.at]); for (let i = 1; i < pts.length; i++) for (let k = 0; k <= 10; k++) { const x = pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k / 10, z = pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k / 10; if (TR.wet(A, x, z, 0.05)) bad.push([e.from, x.toFixed(1), z.toFixed(1)]); } });
    ['fuzhao', 'fuzhaob'].forEach((a) => { const A = SD.AREA[a]; Object.keys(A.routes).forEach((s) => { const pts = A.routes[s].concat([A.hub]); for (let i = 1; i < pts.length; i++) for (let k = 0; k <= 10; k++) { const x = pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k / 10, z = pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k / 10; if (s !== 'gucao' && TR.wet(A, x, z, 0.05)) bad.push([a, s, x.toFixed(1), z.toFixed(1)]); } }); });
    return bad;
  });
  check('標竿路走得通：從站位到出口、各小地點之間走的路（沿標竿路、土堤、棧道）沒有一段踩進水裡', walkOk.length === 0, walkOk);
  if (WANT_SHOTS) {   // 換張的連拍（放慢四倍）：甲走向出口→淡暗→乙從霧裡走出來→站定
    fs.mkdirSync(SHOTS, { recursive: true });
    await at(pw, 'fuzhao', 10, 'clear'); await pw.waitForTimeout(300); await ev(pw, () => { window.SHL_LOCAL3D._exit.slow = 4; });
    await clickAt(pw, 'exit-fz02');
    for (const [k, ms] of [['a', 500], ['b', 1100], ['c', 1500], ['d', 1500]]) { await pw.waitForTimeout(ms); await shot('devart3o-20-sheet-change-' + k, pw); }
    await idle(pw); await pw.waitForTimeout(200); await shot('devart3o-20-sheet-change-e', pw);
    await ev(pw, () => { window.SHL_LOCAL3D._exit.slow = 1; });
  }
  await pw.close();

  // ===== 5. 沼水面（讀像素）、棧道、人不站進水裡 =====
  const waterPx = async (id, dun) => { await at(pg, id, 10, 'clear', dun); await pg.waitForTimeout(80); return pg.evaluate(() => {
    const X = window.SHL_LOCAL3D._x, W = X.cur().W, TR = window.SHL_STAGE3D_DATA.TERRAIN, out = [], pts = [];
    window.SHL_LOCAL3D._t.draw();
    (W.waters || []).forEach((w0) => { const s = TR.prep(w0.spec); s.pts.forEach((p, i) => { if (i % 3) return; const sp = X.scr(W, p[0], w0.level, p[1]); if (sp[0] > 4 && sp[1] > 40 && sp[0] < X.VW - 4 && sp[1] < W.h - 4 && !TR.deckAt(W.A, p[0], p[1])) pts.push([p[0], w0.level, p[1]]); }); });
    const hide = (W.fogs || []).map((f) => f.mesh);   // 讀水本身（霧帶另外量）
    const c = window.SHL_LOCAL3D._kit.px(pts, hide); c.forEach((q) => out.push(q));
    const lum = out.map((q) => (q[0] + q[1] + q[2]) / 3).sort((a, b) => a - b), med = lum[lum.length >> 1] || 0, g = out.filter((q) => q[1] > q[0] + 8 && q[1] > q[2] + 4).length;
    return { n: out.length, med: Math.round(med), green: Math.round(g / Math.max(1, out.length) * 100) };
  }); };
  const wa = await waterPx('fuzhao'), wb = await waterPx('fz02'), wj = await waterPx('jiku', true), wq = await waterPx('qingwu');
  check('沼水面讀像素：黑（甲 ' + wa.med + '、乙 ' + wb.med + '、祭窟下方 ' + wj.med + '；藥林的溪 ' + wq.med + '），比藥林的溪暗、不帶綠', wa.n >= 20 && wb.n >= 20 && wa.med <= 60 && wb.med <= 60 && wa.med < wq.med - 10 && wb.med < wq.med - 10 && wa.green <= wq.green, { wa, wb, wj, wq });
  const bub = await (async () => { await at(pg, 'fuzhao', 10, 'clear'); await pg.waitForTimeout(80); return pg.evaluate(() => {
    const X = window.SHL_LOCAL3D._x, W = X.cur().W, M = W.marsh || [], pts = [], on = (x, y, z) => { const s = X.scr(W, x, y, z); return s[0] > 6 && s[1] > 6 && s[0] < X.VW - 6 && s[1] < W.h - 6; };
    M.forEach((m) => m.at.forEach((q) => { if (on(q[0], m.level, q[1])) pts.push([q[0], m.level + 0.05, q[1]], [q[0] + 0.45, m.level, q[1]]); }));   // 每一處取兩點：泡的正中、漣漪散過的地方
    const run = (t) => { W.anim.forEach((f) => f(t)); return window.SHL_LOCAL3D._kit.px(pts, (W.fogs || []).map((f) => f.mesh)); };
    const a = run(0.7), b = run(1.9), c = run(3.1), df = (u, v) => Math.abs(u[0] - v[0]) + Math.abs(u[1] - v[1]) + Math.abs(u[2] - v[2]) > 6;
    let moved = 0; for (let i = 0; i < pts.length; i += 2) if ([i, i + 1].some((j) => df(a[j], b[j]) || df(b[j], c[j]))) moved++;
    const dome = M[0] && M[0].dome; let big = 0; if (dome) { const m4 = new window.THREE.Matrix4(); for (let i = 0; i < dome.count; i++) { dome.getMatrixAt(i, m4); const s = new window.THREE.Vector3().setFromMatrixScale(m4); if (s.x > 0.05) big++; } }
    W.anim.forEach((f) => f(0));
    return { n: pts.length / 2, moved, waters: M.length, kinds: W.waters.map((w) => w.spec.kind) };
  }); })();
  check('冒泡會動：畫面上的冒泡處，隔 1.2、2.4 秒有 ' + bub.moved + '/' + bub.n + ' 處的顏色變了（鼓起、破、漣漪）；甲五片水全是沼', bub.n >= 10 && bub.moved >= bub.n * 0.5 && bub.kinds.every((k) => k === 'marsh'), bub);
  const dry = await pg.evaluate(() => {
    const SD = window.SHL_STAGE3D_DATA, TR = SD.TERRAIN, bad = [];
    ['fuzhao', 'fuzhaob', 'jiku'].forEach((a) => {
      const A = SD.AREA[a], I = SD.INTER[a] || {}, pt = (k, p) => { if (p && TR.wet(A, p[0], p[1], 0.3)) bad.push([a, k, p]); };
      Object.keys(A.spots).forEach((s) => pt(s + '.stand', A.spots[s].stand));
      (A.crowd || []).forEach((e) => { if (!e[6]) pt('crowd:' + e[2], e); });   // 墊高的（船上、小島上）不算
      Object.keys(I).forEach((s) => { const q = I[s]; ['fire', 'wood', 'look', 'track0'].forEach((f) => pt(s + '.' + f, q[f])); ['ore', 'track'].forEach((f) => (q[f] || []).forEach((p) => pt(s + '.' + f, p))); });
    });
    return bad;
  });
  check('人不站進水裡：站位、背景人、營地、柴、翻找處、採集點、獸跡都在岸上或棧道上（離水邊 ≥0.3）', dry.length === 0, dry);
  await at(pg, 'fz06', 10, 'clear'); await pg.waitForTimeout(60);
  const deck = await ev(pg, () => { const X = window.SHL_LOCAL3D._x, W = X.cur().W, A = W.A, TR = window.SHL_STAGE3D_DATA.TERRAIN, st = A.spots.fz06.stand, y = W.pc.position.y, base = W.hy.base(st[0], st[1]); return { y: +y.toFixed(2), base: +base.toFixed(2), deck: TR.deckAt(A, st[0], st[1]), wet0: A.water.some((w) => TR.dist(TR.prep(w), st[0], st[1]) < TR.prep(w).hw), planks: W.decks && W.decks.planks, posts: W.decks && W.decks.posts }; });
  check('棧道：水寨的站位在水上（底下是水）、主角站在板面上（' + deck.y + '，水底 ' + deck.base + '），竹板 ' + deck.planks + ' 塊、樁 ' + deck.posts + ' 根', deck.wet0 && deck.deck !== null && Math.abs(deck.y - deck.deck) < 0.02 && deck.base < -0.1 && deck.planks > 40 && deck.posts > 8, deck);

  // ===== 6. 分鏡驗收（看圖就能判斷的，寫成量得到的） =====
  const poles = async (id) => { await at(pg, id, 10, 'clear'); await pg.waitForTimeout(60); return pg.evaluate(() => {
    const X = window.SHL_LOCAL3D._x, W = X.cur().W, A = W.A, P = (A.props || []).filter((p) => p[0] === 'm_pole'), D = window.SHL_STAGE3D_DATA.DISTRICT.fuzhao, ex = D.exits.find((e) => D.parts[e.from].area === W.a);
    const on = P.filter((p) => { const s = X.scr(W, p[1], X.hAt(W, p[1], p[2]) + 1.2, p[2]); return s[0] > 0 && s[0] < X.VW && s[1] > 0 && s[1] < W.h; }).length;
    const road = A.streets.find((s) => s[3].some((q) => Math.hypot(q[0] - ex.at[0], q[1] - ex.at[1]) < 2.6)), R3 = road[3];
    const seg = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz); };
    const dmin = (p) => Math.min(...R3.slice(1).map((q, i) => seg(p[1], p[2], R3[i], q)));
    const es = X.scr(W, ex.at[0], 1.2, ex.at[1]);
    return { n: P.length, on, near: P.every((p) => dmin(p) < 1.4), exit: [Math.round(es[0]), Math.round(es[1])], h: W.h };
  }); };
  const pA = await poles('fuzhao'), pB = await poles('fz02');
  check('驗收①：兩張都看得到標竿（甲 ' + pA.on + ' 根、乙 ' + pB.on + ' 根），每一根都插在標竿路旁、順著路一直到出口（甲在下緣、乙在上緣）', pA.on >= 5 && pB.on >= 3 && pA.near && pB.near && pA.exit[1] > pA.h * 0.7 && pB.exit[1] < pB.h * 0.35, { pA, pB });
  const bb = await ev(pg, () => {   // 每一層露出來的那一圈頂面（這一層與上一層之間、朝鏡頭那一邊）讀像素：越上層越白；頂面一層比一層高
    const X = window.SHL_LOCAL3D._x, W = X.cur().W, B = W.bonebed, T = B.tiers, pts = T.map((q, i) => { const r2 = i + 1 < T.length ? T[i + 1][1] : 0; return [B.at[0], q[2] + 0.01, B.at[1] + (q[1] + r2) / 2 * 0.95]; });
    const c = window.SHL_LOCAL3D._kit.px(pts, (W.fogs || []).map((f) => f.mesh)), lum = c.map((q) => Math.round((q[0] + q[1] + q[2]) / 3)), s = X.scr(W, B.at[0], 0, B.at[1]);
    return { n: T.length, ys: T.map((q) => +q[2].toFixed(2)), lum, at: [Math.round(s[0]), Math.round(s[1])], VW: X.VW, h: W.h };
  });
  check('驗收③：乙張的骨層一層一層（' + bb.n + ' 層、頂面一層比一層高，亮度 ' + bb.lum.join('→') + ' 越上層越白），在畫面中間三分之一（重心）', bb.n >= 4 && bb.ys.every((y, i) => !i || y > bb.ys[i - 1] + 0.1) && bb.lum.every((l, i) => !i || l > bb.lum[i - 1]) && bb.at[0] > bb.VW / 3 && bb.at[0] < bb.VW * 2 / 3 && bb.at[1] > bb.h * 0.25 && bb.at[1] < bb.h * 0.8, bb);
  await at(pg, 'fuzhao', 22, 'clear'); await pg.waitForTimeout(60);
  const warm = await ev(pg, () => { const X = window.SHL_LOCAL3D._x, W = X.cur().W, A = W.A, hs = (A.props || []).filter((p) => p[0] === 'm_stilthouse'), lit = W.winMats.filter((m) => m.emissiveIntensity > 0.3).length; return { houses: hs.length, lit, lights: A.lights.filter((l) => l[0] > 5 && l[2] < -2).length }; });
  check('甲張的重心是水寨的高腳屋：三棟高腳屋、夜裡窗透暖光（' + warm.lit + ' 扇）、水寨一串燈', warm.houses >= 3 && warm.lit >= 2 && warm.lights >= 2, warm);
  await at(pg, 'jiku', 10, 'clear', true); await pg.waitForTimeout(80);
  const jk = await ev(pg, () => {
    const X = window.SHL_LOCAL3D._x, W = X.cur().W, A = W.A, VW = X.VW, H = W.h, br = []; W.scene.traverse((m) => { if (m.userData && m.userData.when !== undefined && m.visible) br.push(m.userData.when); });
    const tm = A.timed.find((t) => t[0] === '!cleared')[1].filter((p) => p[0] === 'm_brazier').map((p) => { const s = X.scr(W, p[1], X.hAt(W, p[1], p[2]) + 1.0, p[2]); return [Math.round(s[0]), Math.round(s[1])]; });
    const cave = window.SHL_LOCAL3D._hit.probe('obj:cave'), pc = X.figRectAt(W, W.pc.position.x, W.pc.position.z, W.pc.position.y);
    let deep = 0; W.scene.traverse((m) => { if (m.isMesh && m.material && m.material.color && m.material.type === 'MeshBasicMaterial' && m.material.color.getHex() === 0x020203) deep = Math.min(deep, new window.THREE.Box3().setFromObject(m).min.y); });
    return { br: tm, VW, H, cave: cave && cave.rect, caveRing: cave && cave.ring, pcH: Math.round(pc.h), pcA: Math.round(pc.h * pc.w), deep: +deep.toFixed(2), visible: br };
  });
  check('祭窟驗收①：三座火盆都在、都在畫面中段（左右各一、正中一座）', jk.br.length === 3 && jk.br.every((q) => q[0] > jk.VW * 0.25 && q[0] < jk.VW * 0.75 && q[1] > jk.H * 0.3 && q[1] < jk.H * 0.8), jk.br);
  check('祭窟驗收②：洞口往下的深度看得出來（最深處的黑在地面下 ' + -jk.deep + '）；洞口是重心、比主角大三倍以上（畫面上的面積：洞口 ' + (jk.cave && jk.cave.w * jk.cave.h) + '、主角 ' + jk.pcA + '）、比主角高、腳下大亮環', jk.deep <= -2 && jk.cave && jk.cave.w * jk.cave.h >= jk.pcA * 3 && jk.cave.h > jk.pcH * 1.8 && jk.caveRing, jk);
  const gory = await ev(pg, () => { const SD = window.SHL_STAGE3D_DATA, kinds = []; ['jiku', 'fuzhao', 'fuzhaob'].forEach((a) => { const A = SD.AREA[a]; (A.props || []).concat(...(A.timed || []).map((t) => t[1])).forEach((p) => kinds.push(p[0])); (A.crowd || []).forEach((e) => kinds.push(e[2].split(':')[0])); }); return kinds; });
  check('祭窟驗收③：沒有血腥的東西（祭祀只用火、布、香；沒有躺著、被架著的人）', !gory.some((k) => /^(lie|drag|held|blood|body|corpse)/.test(k)), [...new Set(gory)]);
  const kids = await ev(pg, () => { const SD = window.SHL_STAGE3D_DATA, v = []; ['jiku', 'fuzhao', 'fuzhaob'].forEach((a) => (SD.AREA[a].crowd || []).forEach((e) => v.push(e[2].split(':')[1]))); return v; });
  check('沒有孩童立牌（祭窟、沼裡）', !kids.some((v) => /kid|child/.test(v)), kids);

  // ===== 7. 不洩漏隱藏地點 =====
  const pz = await ctx.newPage(); watch(pz);
  await open(pz, root + '&art=3&fx=0');
  await at(pz, 'fz02', 10, 'clear'); await pz.waitForTimeout(60);
  const hid0 = await ev(pz, () => { const el = window.SHL_LOCAL3D._x.cur().el, W = window.SHL_LOCAL3D._x.cur().W, isle = (W.timed || []).find((B) => B.userData.when === 'gucao'); return { tid: !!el.querySelector('[data-testid*=gucao]'), txt: /沼蠱|草棚/.test(el.textContent), isle: !!isle && isle.visible, gumu: window.SHL_LOCAL3D._kit.state().vars.includes('gumu') }; });
  await ev(pz, () => { const S = window.SHL.state; S.known = S.known || {}; S.known.gucao = true; window.SHL._k.emit(); });
  const hid1 = await ev(pz, () => { const el = window.SHL_LOCAL3D._x.cur().el, W = window.SHL_LOCAL3D._x.cur().W, isle = (W.timed || []).find((B) => B.userData.when === 'gucao'); return { tid: !!el.querySelector('[data-testid=spot-gucao]'), isle: !!isle && isle.visible, gumu: window.SHL_LOCAL3D._kit.state().vars.includes('gumu') }; });
  // DEV-WILD-a：沼蠱草棚不再隱藏；DEV-WILD-b：小島、草棚、沼蠱師也一開始就擺（同馴獸棚），引薦前後一樣
  check('沼蠱草棚（DEV-WILD-a／b 不再隱藏）：沒被引薦也有名牌與字，小島、草棚、沼蠱師一開始就擺；引薦後照樣', hid0.tid && hid0.txt && hid0.isle && hid0.gumu && hid1.tid && hid1.isle && hid1.gumu, { hid0, hid1 });
  const tomb = [];
  await ev(pz, () => { const S = window.SHL.state; S.known.guzhong = true; });
  for (const id of ['fuzhao', 'fz02', 'jiku']) { await at(pz, id, 10, 'clear', id === 'jiku'); await pz.waitForTimeout(40); tomb.push(await ev(pz, () => { const el = window.SHL_LOCAL3D._x.cur().el; return !el.querySelector('[data-testid*=guzhong]') && !/古塚/.test(el.textContent); })); }
  const tombData = await ev(pz, () => ['fuzhao', 'fuzhaob', 'jiku'].some((a) => JSON.stringify(window.SHL_STAGE3D_DATA.AREA[a]).includes('guzhong') || JSON.stringify(window.SHL_STAGE3D_DATA.INTER[a]).includes('guzhong')));
  check('不洩漏無名古塚：兩張與祭窟外景都沒有古塚的名牌、字、點擊框、擺設（聽說了也一樣；古塚另一包做）', tomb.every(Boolean) && !tombData, tomb);
  await pz.close();

  // ===== 8. 日夜、出事時 =====
  const people = async (id, hr, dun) => { await at(pg, id, hr, 'clear', dun); await pg.waitForTimeout(40); return ev(pg, () => { const k = window.SHL_LOCAL3D._kit.state(); return { n: k.people, groups: k.groups, timed: k.timed, tags: k.tags }; }); };
  const dA = await people('fuzhao', 10), nA = await people('fuzhao', 22), dB = await people('fz02', 10), nB = await people('fz02', 22), dJ = await people('jiku', 10, true), nJ = await people('jiku', 22, true);
  check('三件正在發生的事（白天）：甲 補網、捉蛭、掛布包、寨主與女兒（' + dA.n + ' 人）；乙 骨層邊探竿與指路、割蘆葦（' + dB.n + ' 人）；祭窟 巫祝添炭、信徒跪拜、沼民不敢靠近（' + dJ.n + ' 人）',
    dA.groups.net && dA.groups.leech && dA.groups.cult && dB.groups.probe >= 2 && dB.groups.reed && dJ.groups.coal && dJ.groups.kneel >= 2 && dJ.groups.afraid, { dA, dB, dJ });
  const ferryNight = nB.groups.ferry || 0;
  check('夜裡不是調暗：甲只剩燈（' + nA.n + ' 人）、乙只有渡口的撐篙人（黃昏到清晨）、祭窟只剩巫祝坐在洞口', nA.n === 0 && nB.n === ferryNight && ferryNight === 1 && !dB.groups.ferry && nJ.n === 1 && nJ.groups.witch === 1, { nA, nB, nJ });
  await ev(pg, () => { window.SHL.state.dyn = window.SHL.state.dyn || {}; window.SHL.state.dyn.ev = (window.SHL.state.dyn.ev || []).concat([{ key: 'ev_corpse', state: 'open', town: 'huiyao' }, { key: 'fac_rite_disrupt', state: 'open', town: 'huiyao' }]); });
  const cA = await people('fuzhao', 10), cJ = await people('jiku', 10, true);
  await ev(pg, () => { window.SHL.state.dun.jiku.cleared = true; });
  const clJ = await ev(pg, async () => { const G = window.SHL; G._k.emit(); await new Promise((r) => setTimeout(r, 40)); const W = window.SHL_LOCAL3D._x.cur().W; return (W.timed || []).filter((B) => B.visible).map((B) => B.userData.when); });
  await ev(pg, () => { const S = window.SHL.state; S.dun.jiku.cleared = false; S.dyn.ev = S.dyn.ev.filter((e) => e.key !== 'ev_corpse' && e.key !== 'fac_rite_disrupt'); });
  check('出事時：鬧屍時沼裡多幾個半沉的影子；拜裂教擾祭時信徒多一倍（' + dJ.groups.kneel + '→' + (cJ.groups.kneel + (cJ.groups.rite || 0)) + '）；祭窟清掉後火盆熄一盆、供桌倒', cA.tags.includes('corpse') && cA.timed.length > dA.timed.length && (cJ.groups.kneel + (cJ.groups.rite || 0)) === dJ.groups.kneel * 2 && clJ.includes('cleared') && !clJ.includes('!cleared'), { cA, cJ, clJ });
  const plague = await ev(pg, async () => { const EV = window.SHL_EVT, l0 = EV.live; EV.live = () => [{ key: 'plague', town: 'huiyao' }]; window.SHL._k.emit(); await new Promise((r) => setTimeout(r, 30)); const k = window.SHL_LOCAL3D._kit.state(); EV.live = l0; window.SHL._k.emit(); return { tags: k.tags, groups: k.groups, people: k.people }; });
  check('出事時：時疫時水寨門口掛艾草、少人（' + plague.people + ' 人，平常 ' + dA.n + '）', plague.tags.includes('plague') && plague.people < dA.n && !plague.groups.lodge, plague);

  // ===== 9. 別處不受影響 =====
  const others = await ev(pg, () => { const SD = window.SHL_STAGE3D_DATA, out = {}; Object.keys(SD.AREA).filter((a) => !/^(fuzhao|fuzhaob|jiku|guzhong)$/.test(a)).forEach((a) => { const A = SD.AREA[a]; if (A.decks || (A.water || []).some((w) => w.kind === 'marsh')) out[a] = 1; }); return { bad: Object.keys(out), gate: Object.keys(SD.DUNGATE), sheets: Object.keys(SD.DISTRICT).filter((d) => SD.DISTRICT[d].sheets) }; });
  check('別處的擺設表沒有沼、沒有棧道（古塚在沼裡、照分鏡用沼水面）；地城外景登記祭窟、古窯、古塚（DEV-ART3-q；DEV-ART3-p 另加酉神裂口）；「分幾張」只有腐骨沼（渡陰關的分區照舊）', others.bad.length === 0 && others.gate.sort().join() === 'guyao,guzhong,jiku,liekou' && others.sheets.join() === 'fuzhao', others);
  await at(pg, 'houxiang', 10, 'clear'); await pg.waitForTimeout(60);
  const dy = await ev(pg, () => window.SHL_LOCAL3D._exit.state());
  check('渡陰關的分區照舊（後巷：示意圖兩塊、出口往關城主街）', dy && dy.district === '渡陰關' && dy.map.length === 2 && dy.exits.some((e) => e.to === 'duyin' && e.shown), dy);

  // ===== 10. 截圖 =====
  if (WANT_SHOTS) {
    fs.mkdirSync(SHOTS, { recursive: true });
    const S = [['01-fuzhao-day', 'fuzhao', 10], ['02-fuzhao-dusk', 'fuzhao', 18.5], ['03-fuzhao-night', 'fuzhao', 22], ['04-fuzhao-fog', 'fuzhao', 10, 'fog'],
      ['08-fuzhaob-day', 'fz02', 10], ['09-fuzhaob-dusk', 'dukou', 18.5], ['10-fuzhaob-night', 'dukou', 22],
      ['14-jiku-day', 'jiku', 10, 0, 1], ['15-jiku-dusk', 'jiku', 18.5, 0, 1], ['16-jiku-night', 'jiku', 22, 0, 1]];
    for (const [n, id, hr, wx, dun] of S) { await at(pg, id, hr, wx || 'clear', !!dun); await pg.waitForTimeout(150); await shot('devart3o-' + n, pg); }
    const look = async (n, id, hr, x, z, w, dun) => { await at(pg, id, hr, 'clear', dun); await pg.waitForTimeout(100); await pg.evaluate(([x, z, w]) => window.SHL_LOCAL3D._kit.look(x, z, w), [x, z, w]); await pg.waitForTimeout(80); await shot('devart3o-' + n, pg); await pg.evaluate(() => window.SHL_LOCAL3D._kit.look()); };
    await look('05-fuzhao-net-and-village', 'fuzhao', 10, 6.4, -2.8, 9);
    await look('06-fuzhao-leech-catcher', 'fuzhao', 10, 4.2, 4.6, 7);
    await look('07-fuzhao-cultist-vines', 'fuzhao', 10, -10, -7.2, 9);
    await look('11-fuzhaob-bonebed-probe', 'fz02', 10, 0.4, 1.0, 8);
    await look('12-fuzhaob-ferry-reeds', 'dukou', 19, -6.4, -0.8, 8);
    await look('13-marsh-water-closeup', 'fuzhao', 10, -4.4, 4.2, 5);
    await look('17-jiku-witch-and-kneelers', 'jiku', 10, -1.0, -0.2, 7, true);
    await look('18-jiku-cave-closeup', 'jiku', 10, 0, -4.6, 7, true);
    await look('19-jiku-afraid-villager', 'jiku', 10, 4.4, 3.8, 8, true);
    for (const [n, id, tid, dun] of [['21-fuzhao-interact', 'fuzhao', 'o3-fire'], ['22-fuzhao-fz06-interact', 'fz06', 'o3-hutshop'], ['23-fuzhaob-interact', 'fz02', 'gpt-s1'], ['24-jiku-interact', 'jiku', 'o3-cave', 1]]) {
      await at(pg, id, 10, 'clear', !!dun); await pg.waitForTimeout(80);
      const c = await pg.evaluate((t) => { const e = document.querySelector('[data-testid="' + t + '"]'), r = e.getBoundingClientRect(); return [r.left + r.width / 2, Math.max(r.top + 8, r.top + r.height / 2)]; }, tid); await pg.mouse.move(c[0], c[1]); await pg.waitForTimeout(120); await shot('devart3o-' + n, pg); await pg.mouse.move(1270, 715);
    }
    await ev(pg, () => { const S = window.SHL.state; S.known.gucao = true; }); await at(pg, 'gucao', 22, 'clear'); await pg.waitForTimeout(120); await shot('devart3o-25-gucao-known-night', pg);
  }

  // ===== 11. 效能（每幀計時：中位數 ≤50ms、>100ms ≤5%；新場景不比灰窯鎮慢） =====
  const pf = await ctx.newPage(); watch(pf);
  await open(pf, root + '&art=3');
  const perf = {};
  for (const [id, dun] of [['huiyao'], ['fuzhao'], ['fz02'], ['jiku', 1]]) { await at(pf, id, 10, 'clear', !!dun); await pf.waitForTimeout(400); perf[id] = frameOk(await frames(pf, 2500)); }
  ['fuzhao', 'fz02', 'jiku'].forEach((id) => check('效能：' + id + ' ' + frameTxt(perf[id]) + '（灰窯鎮 ' + perf.huiyao.med + 'ms）', perf[id].ok && perf[id].med <= Math.max(perf.huiyao.med * 1.2, perf.huiyao.med + 4), perf[id]));
  if (WANT_SHOTS) {   // 跟最像的另一處並排：腐骨沼對青霧藥林（同樣有水、有霧、有草）、祭窟對赤石廢礦（同樣是山壁與洞口）
    for (const [n, a, b, da] of [['26-compare-fuzhao-qingwu', 'fuzhao', 'qingwu'], ['27-compare-fuzhaob-qingwu', 'fz02', 'qingwu'], ['28-compare-jiku-chishi', 'jiku', 'chishi', 1]]) {
      const cl = { x: 253, y: 7, width: 795, height: 480 }, A = [], B = [];
      await at(pf, a, 10, 'clear', !!da); await pf.waitForTimeout(300); A.push(await pf.screenshot({ type: 'png', clip: cl }));
      await at(pf, b, 10, 'clear'); await pf.waitForTimeout(300); B.push(await pf.screenshot({ type: 'png', clip: cl }));
      const cmp = await ctx.newPage(); await cmp.setViewportSize({ width: 1280, height: 720 });
      await cmp.setContent('<body style="margin:0;background:#111;display:flex;gap:8px;align-items:center;justify-content:center;height:720px"><img style="width:632px" src="data:image/png;base64,' + A[0].toString('base64') + '"><img style="width:632px" src="data:image/png;base64,' + B[0].toString('base64') + '"></body>');
      await cmp.waitForTimeout(200); await shot('devart3o-' + n, cmp); await cmp.close();
    }
  }
  await pf.close();

  check('console 0 error', consoleErrors.length === 0, consoleErrors.slice(0, 5));
  await pg.close(); await browser.close(); srv.close();
  const n = results.filter((r) => r.ok).length;
  console.log('\n結果：' + n + '/' + results.length + ' PASS');
  process.exit(n === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
