/* 《山海錄》DEV-ART3-n：立體場景——官道（官道驛站 yizhan＋gd19 里碑、gd20 十里亭、gd22 河橋；關前稅卡 gd40；礦坡稅卡 yk09）與共用的橋（N12）（Node + Playwright，headless Chromium）。
 * 用法：node tests/e2e-devart3n.js [--shots]
 *   --shots  另存給製作人看的截圖（1280×720、JPEG、每張 ≤300KB）至 docs/evidence/shots-devart3n-1201/
 * 涵蓋（帶 ?art=3，除了對照組）：三處六個小地點都畫得出來；testid（小地點、建築、營地、柴、翻找處、看碑、歇腳、看稅卡、出口）都在、不重複；點擊框蓋在投影出來的物件上；
 *   點了的結算跟不帶 art=3 相同（看碑、歇腳、看稅卡兩處、進茶攤、進行商、撿柴）；經過兩處稅卡的過路費、被通緝時在稅卡被攔，跟不帶 art=3 相同；
 *   分鏡驗收（官道讀像素分得出石板與土、河橋亭碑都在畫面裡、站到哪一處那一處在畫面中段、三件正在發生的事其一有牲口；gd40 橫桿在中間三分之一、兩邊有人面對面；
 *   gd40、yk09、gd11、岔口路障四處分得出來）；河與橋（橋面拱在水面上、兩頭貼岸；人、站位、會走的騾車都不站進水裡，過河走橋面）；背景的驛舍、馬棚、難民棚、護民哨不可點；
 *   日夜；出事時（匪勢、剿匪、時疫、獸潮、通緝）；效能（lib-frames）；已做的各處（灰窯鎮、赤石、渡陰關兩張、岔口、路障、藥林、破曉營、撿骨師營地、鴉巢）畫面一個像素都不變；
 *   預設不帶 art=3 照舊；console 0 error。 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { frameOk, frameTxt } = require('./lib-frames');

const ROOT = path.resolve(__dirname, '..');
const SHOTS = path.join(ROOT, 'docs/evidence/shots-devart3n-1201');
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
const at = (page, id, hour, wx, day) => page.evaluate(([id, hour, wx, day]) => { const G = window.SHL, S = G.state; if (hour !== undefined) S.t = ((day || Math.floor(S.t / 1440) + 1) - 1) * 1440 + Math.round(hour * 60); window.SHL_TIME._force(wx ? { wx } : {}); S.loc = id; S.townTab = null; S.street = null; S.overlay = null; S.event = null; S.scene = window.SHL_DATA.PLACES[id] ? 'town' : 'wild'; G._k.emit(); }, [id, hour, wx, day]);
async function open(page, url, id) {
  for (let i = 0; i < 6; i++) {
    await page.goto(url); await page.waitForSelector('[data-testid=town]');
    if (!/art=3/.test(url)) return;
    await s3Ready(page); await at(page, id || 'yizhan', 10, 'clear', 1); await page.waitForTimeout(150);
    if (await page.evaluate(() => window.SHL_STAGE3D.status() === 'ready' && window.SHL_LOCAL3D.on())) return;
    console.log('      （立體場景退回了：' + await page.evaluate(() => window.SHL_STAGE3D.why()) + '，重開）');
  }
}
const frames = (page, ms) => page.evaluate((ms) => new Promise((res) => { const fr = []; let last = performance.now(); const t0 = last; const f = (t) => { fr.push(t - last); last = t; if (t - t0 > ms) return res(fr.slice(3)); requestAnimationFrame(f); }; requestAnimationFrame(f); }), ms);
const dupIds = (page) => page.evaluate(() => { const c = {}; document.querySelectorAll('[data-testid]').forEach((e) => { const k = e.getAttribute('data-testid'); c[k] = (c[k] || 0) + 1; }); return Object.keys(c).filter((k) => c[k] > 1); });
const tids = (page) => page.evaluate(() => Array.from(document.querySelectorAll('[data-testid]')).map((e) => e.dataset.testid).filter((t) => /^(spot-|gpt-|bld-|site-|act-|btn-)/.test(t)).sort());
const snap = (page) => page.evaluate(() => { const S = window.SHL.state; return JSON.stringify({ t: S.t, hp: S.hp, fat: S.fat, food: S.food, silver: S.silver, pack: S.pack, loc: S.loc, tab: S.townTab, scene: S.scene, ev: S.event && (S.event.title || S.event.kind || 1), log: S.log.slice(-3).map((l) => l.text) }); });
const press = (page, tid) => page.evaluate((tid) => { const b = document.querySelector('[data-testid="' + tid + '"]'); if (!b) return false; b.click(); return true; }, tid);
const clickAt = async (page, tid) => { const c = await page.evaluate((tid) => { const e = document.querySelector('[data-testid="' + tid + '"]'); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, tid); if (!c) return false; await page.mouse.click(c[0], c[1]); await page.waitForTimeout(80); await page.mouse.move(1270, 715); return true; };
const shot = async (name, page, clip) => { const f = path.join(SHOTS, name + '.jpg'); for (const q of [80, 70, 60, 50]) { await page.screenshot({ path: f, type: 'jpeg', quality: q, clip }); if (fs.statSync(f).size <= 300 * 1024) break; } };
const ALL = { yizhan: ['yizhan', 'gd19', 'gd20', 'gd22'], gd40: ['gd40'], yk09: ['yk09'] };
const SPOTS = [].concat(ALL.yizhan, ALL.gd40, ALL.yk09);
const OBJS = { gd19: ['o3-stele'], gd20: ['o3-pavilion'], gd40: ['o3-notice'], yk09: ['o3-notice'], yizhan: ['o3-teafront', 'o3-cartside'] };
const ACTS = [['gd19', 'site-read', 'o3-stele'], ['gd20', 'site-nap', 'o3-pavilion'], ['gd40', 'site-look', 'o3-notice'], ['yk09', 'site-look', 'o3-notice'],
  ['yizhan', 'bld-yz_tea', 'o3-teafront'], ['yizhan', 'bld-yz_peddler', 'o3-cartside'], ['gd22', 'act-wood', 'o3-wood']];
// 經過稅卡：從 from 往 to（付過路費）；被通緝時在稅卡被攔（照城門的盤查流程）
const trip = (page, from, to, wanted) => page.evaluate(([from, to, wanted]) => { const G = window.SHL, S = G.state, D = window.SHL_DATA; S.event = null; S.loc = from; S.scene = D.PLACES[from] ? 'town' : 'wild'; S.townTab = null;
  if (wanted) Object.assign(window.SHL_LAW.wantedOf('wang'), { w: 20, tier: 2 }); G._k.emit(); G.toMap(); G.selectDest(to); G.travel();
  const keys = Array.from(document.querySelectorAll('[data-testid^=ev-]')).map((b) => b.dataset.testid).sort(); const out = { keys, ev: !!S.event, silver: S.silver, loc: S.loc, t: S.t, scene: S.scene, log: S.log.slice(-4).map((l) => l.text) };
  if (wanted) { S.event = null; Object.assign(window.SHL_LAW.wantedOf('wang'), { w: 0, tier: 0 }); } return out; }, [from, to, !!wanted]);
const ALLDONE = ['huiyao', 'chishi', 'duyin', 'houxiang', 'chakou', 'luzhang', 'qingwu', 'poxiao', 'shigu', 'yachao'];
// 畫面的像素（不經名牌；畫一幀、讀畫布）：取樣後回傳數字陣列
const pix = (page, still) => page.evaluate((still) => { const c = document.querySelector('[data-testid=stage3d]'), W = window.SHL_LOCAL3D._x.cur().W; if (still) W.walkers.forEach((m) => (m.visible = false)); window.SHL_LOCAL3D._t.draw(); const g = document.createElement('canvas'); g.width = 200; g.height = 120; const x = g.getContext('2d'); x.drawImage(c, 0, 0, 200, 120); return Array.from(x.getImageData(0, 0, 200, 120).data); }, !!still);

(async () => {
  const srv = await serve();
  const root = 'http://127.0.0.1:' + srv.address().port + '/index.html?seed=' + SEED + '&fresh=1&origin=drifter&walk=0';
  const browser = await chromium.launch();
  const consoleErrors = [];
  const watch = (page) => { page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); }); page.on('pageerror', (e) => consoleErrors.push('pageerror: ' + e.message)); };
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });

  // ===== 1. 對照組（不帶 art=3）：照舊；記下按鈕、做一輪事的結算、經過稅卡 =====
  const p0 = await ctx.newPage(); watch(p0);
  await open(p0, root + '&fx=0');
  const base = {};
  for (const id of SPOTS) { await at(p0, id, 10, 'clear', 1); base[id] = await tids(p0); }
  check('預設不帶 art=3：沒有立體場景、沒有 o3-*；六個小地點的按鈕都在（看碑、歇腳、看稅卡、兩棟、出口）', await p0.evaluate(() => typeof window.THREE === 'undefined' && !document.querySelector('[data-testid=stage3d]') && !document.querySelector('[data-testid^=o3-]'))
    && base.gd19.includes('site-read') && base.gd20.includes('site-nap') && base.gd40.includes('site-look') && base.yk09.includes('site-look') && base.yizhan.includes('bld-yz_tea') && base.yizhan.includes('bld-gate'), base);
  const res0 = [];
  for (const [id, btn] of ACTS) { await at(p0, id, 10, 'clear', 1); await p0.waitForTimeout(30); const ok = await press(p0, btn); await p0.waitForTimeout(60); res0.push([id, btn, ok, await snap(p0)]); }
  await at(p0, 'duyin', 10, 'clear', 1); const t0a = await trip(p0, 'duyin', 'poxiao'); await at(p0, 'chishi', 10, 'clear', 1); const t0b = await trip(p0, 'chishi', 'fuzhao'); await at(p0, 'duyin', 10, 'clear', 1); const t0c = await trip(p0, 'duyin', 'poxiao', true);
  await p0.close();

  // ===== 2. 立體場景（fx=0）：每個小地點畫得出來、testid、點擊框 =====
  const pg = await ctx.newPage(); watch(pg);
  await open(pg, root + '&art=3&fx=0');
  const bad = { area: [], tid: [], dup: [], cover: [], size: [] };
  for (const id of SPOTS) {
    await at(pg, id, 10, 'clear', 1); await pg.waitForTimeout(60);
    const st = await pg.evaluate(() => { const s = window.SHL_LOCAL3D.state(); return s && { area: s.area, view: s.view, stage: s.stage }; });
    const want = Object.keys(ALL).find((a) => ALL[a].includes(id)), wantV = id === 'yizhan' ? 'town' : 'wild';
    if (!st || st.area !== want || st.view !== wantV || !st.stage) bad.area.push([id, st]);
    const now = await tids(pg), miss = base[id].filter((t) => !now.includes(t));
    const o3miss = await pg.evaluate((ts) => ts.filter((t) => !document.querySelector('[data-testid="' + t + '"]')), (OBJS[id] || []).concat(id === 'yizhan' ? [] : ['o3-fire', 'o3-wood', 'o3-look']));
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
  check('三處六個小地點都畫得出來（驛站是城鎮畫面、里碑亭橋與兩處稅卡是野外畫面）', bad.area.length === 0, bad.area);
  check('testid 一個不少（跟不帶 art=3 時一樣；野外多營地、柴、翻找處與畫了的物件）', bad.tid.length === 0, bad.tid);
  check('testid 每個唯一', bad.dup.length === 0, bad.dup);
  check('點擊框蓋在投影出來的物件上、框的中心點得到它自己', bad.cover.length === 0, bad.cover);
  check('有亮環的可互動物件，可點範圍 ≥ 56×56px', bad.size.length === 0, bad.size);
  const objOk = await (async () => { const out = {}; for (const id of Object.keys(OBJS)) { await at(pg, id, 10, 'clear', 1); out[id] = await pg.evaluate((ts) => ts.map((t) => { const e = document.querySelector('[data-testid="' + t + '"]'), o = e && window.SHL_LOCAL3D._hit.probe(e.dataset.o3); return [t, !!e && !!o && o.ring, e && e.dataset.o3for]; }), OBJS[id]); } return out; })();
  check('里碑＝看碑、十里亭＝歇腳、兩處告示板＝看稅卡、茶攤前與騾車旁＝進那一棟：腳下有亮環、點了＝原本那顆按鈕', Object.values(objOk).every((L) => L.every((q) => q[1] && q[2])), objOk);

  // ===== 3. 結算跟不帶 art=3 相同；稅卡的過路費、被通緝時被攔 =====
  const pa = await ctx.newPage(); watch(pa);
  await open(pa, root + '&art=3&fx=0');
  const res3 = [];
  for (const [id, , o3] of ACTS) { await at(pa, id, 10, 'clear', 1); await pa.waitForTimeout(60); const ok = await clickAt(pa, o3); await pa.waitForTimeout(60); res3.push([id, o3, ok, await snap(pa)]); }
  const diff = res0.map((q, i) => (q[3] === res3[i][3] && res3[i][2] ? null : [q[0], q[1], res3[i][1], q[3].slice(0, 260), res3[i][3].slice(0, 260)])).filter(Boolean);
  check('點畫面上的物件，結算跟不帶 art=3 按原本的按鈕相同（看碑、歇腳、看稅卡兩處、進茶攤、進行商、撿柴）', diff.length === 0, diff);
  await at(pa, 'duyin', 10, 'clear', 1); const t3a = await trip(pa, 'duyin', 'poxiao'); await at(pa, 'chishi', 10, 'clear', 1); const t3b = await trip(pa, 'chishi', 'fuzhao'); await at(pa, 'duyin', 10, 'clear', 1); const t3c = await trip(pa, 'duyin', 'poxiao', true);
  check('經過關前稅卡（渡陰關→破曉營）：過路費 2 兩、銀兩、時間、日誌跟不帶 art=3 相同', JSON.stringify(t0a) === JSON.stringify(t3a) && /過路費 2 兩（關前稅卡）/.test(t0a.log.join()) && t0a.loc === 'poxiao', { t0a, t3a });
  check('經過礦坡稅卡（赤石廢礦→腐骨沼）：過路費 2 兩、銀兩、時間、日誌跟不帶 art=3 相同', JSON.stringify(t0b) === JSON.stringify(t3b) && /過路費 2 兩（礦坡稅卡）/.test(t0b.log.join()), { t0b, t3b });
  check('被王法通緝時走到關前稅卡被攔（停在稅卡、出盤查的選項），跟不帶 art=3 相同', JSON.stringify(t0c) === JSON.stringify(t3c) && t0c.loc === 'gd40' && t0c.ev && t0c.keys.includes('ev-g_bribe'), { t0c, t3c });
  await pa.close();

  // ===== 4. 分鏡驗收 =====
  await at(pg, 'yizhan', 10, 'clear', 1); await pg.waitForTimeout(60);
  const road = await pg.evaluate(() => {   // 官道（石板）跟兩邊的土：讀像素，路中線一排點、路肩外一排點
    const X = window.SHL_LOCAL3D._x, W = X.cur().W, pts = [], off = [];
    for (let x = -7; x <= 7; x += 0.7) { const z = 1.3; pts.push([x, X.hAt(W, x, z) + 0.01, z + (Math.round(x * 3) % 3) * 0.25]); off.push([x, X.hAt(W, x, 4.3), 4.3]); }
    const a = window.SHL_LOCAL3D._kit.px(pts), b = window.SHL_LOCAL3D._kit.px(off), lum = (q) => (q[0] + q[1] + q[2]) / 3, chroma = (q) => Math.max(q[0], q[1], q[2]) - Math.min(q[0], q[1], q[2]), avg = (L, f) => L.reduce((s, q) => s + f(q), 0) / L.length;
    return { roadC: Math.round(avg(a, chroma)), dirtC: Math.round(avg(b, chroma)), roadL: Math.round(avg(a, lum)), dirtL: Math.round(avg(b, lum)) };
  });
  check('官道一眼分得出：路上是灰的舊石板（彩度 ' + road.roadC + '），兩邊是黃土（彩度 ' + road.dirtC + '）', road.dirtC - road.roadC >= 12, road);
  const four = await pg.evaluate(() => {
    const X = window.SHL_LOCAL3D._x, W = X.cur().W, A = W.A, VW = X.VW, H = W.h, on = (x, y, z) => { const p = X.scr(W, x, y, z); return [Math.round(p[0]), Math.round(p[1]), p[0] > 0 && p[0] < VW && p[1] > 0 && p[1] < H]; };
    const br = A.props.find((p) => p[0] === 'bridge');
    return { river: on(-12.4, -0.2, 4.0), bridge: on(br[1], 0.8, br[2]), pavilion: on(A.spots.gd20.at[0], 2.0, A.spots.gd20.at[1]), stele: on(A.spots.gd19.at[0], 1.0, A.spots.gd19.at[1]),
      tea: on(-4.5, 1.5, -1.9), third: Math.round(X.scr(W, -4.5, 1.5, -1.9)[0] / VW * 100) };
  });
  check('驛站的全景裡看得到河、橋、亭、碑四樣', ['river', 'bridge', 'pavilion', 'stele'].every((k) => four[k][2]), four);
  check('重心：茶攤在畫面左邊三分之一附近（' + four.third + '%）', four.tea[2] && four.third >= 22 && four.third <= 45, four);
  const mid = [];
  for (const id of ['gd19', 'gd20', 'gd22']) { await at(pg, id, 10, 'clear', 1); await pg.waitForTimeout(40); mid.push(await pg.evaluate((id) => { const X = window.SHL_LOCAL3D._x, W = X.cur().W, s = W.A.spots[id], p = X.scr(W, s.at[0], X.hAt(W, s.at[0], s.at[1]) + 0.8, s.at[1]); return [id, Math.round(p[0]), Math.round(p[1]), p[0] > X.VW * 0.15 && p[0] < X.VW * 0.85 && p[1] > W.h * 0.1 && p[1] < W.h * 0.9]; }, id)); }
  check('主角站到河橋、十里亭、里碑時，那一處在畫面中段', mid.every((q) => q[3]), mid);
  const busy = async (id) => { await at(pg, id, 10, 'clear', 1); await pg.waitForTimeout(40); return pg.evaluate(() => { const W = window.SHL_LOCAL3D._x.cur().W, out = {}; Object.values(W.crowd.groups).forEach((G) => { if (!G.mesh.visible) return; G.items.forEach((e) => { (out[e[4]] = out[e[4]] || []).push(e[2]); }); }); return out; }); };
  const by = await busy('yizhan');
  const events = (g) => Object.keys(g).filter((k) => g[k].length >= 2 || g[k].some((s) => /^beast:/.test(s)));
  check('驛站：至少 3 件正在發生的事（每件兩個以上、或一人一牲口）：' + events(by).join('、') + '；其一有牲口（驛馬不肯進棚）', events(by).length >= 3 && (by.horse || []).some((s) => /^beast:horse/.test(s)) && by.horse.length >= 2, by);
  const movers = await pg.evaluate(() => { const W = window.SHL_LOCAL3D._x.cur().W; return W.road ? W.road.movers.map((m) => m.G.visible) : []; });
  check('驛站：路上有會來會走的騾車與行人（白天看得見）', movers.length >= 2 && movers.every(Boolean), movers);
  await at(pg, 'gd40', 10, 'clear', 1); await pg.waitForTimeout(40);
  const g40 = await pg.evaluate(() => { const X = window.SHL_LOCAL3D._x, W = X.cur().W, A = W.A, b = A.props.find((p) => p[0] === 'tollbar'), p = X.scr(W, b[1], 1.0, b[2]), road = A.streets[0][3][0][1];
    const vis = []; Object.values(W.crowd.groups).forEach((G) => { if (G.mesh.visible) G.items.forEach((e) => vis.push(e)); });
    const north = vis.filter((e) => /^stand:soldier/.test(e[2]) && e[1] < road), south = vis.filter((e) => /^back:dawn/.test(e[2]) && e[1] > road);
    const pairs = north.filter((n) => south.some((s) => Math.abs(s[0] - n[0]) < 1.5));
    return { x: Math.round(p[0] / X.VW * 100), pairs: pairs.length, north: north.length, south: south.length }; });
  check('關前稅卡：橫桿在畫面中間三分之一（' + g40.x + '%）', g40.x > 33 && g40.x < 67, g40);
  check('關前稅卡：兩邊的人有一組面對面（路北稅兵朝南、路南破曉兵朝北，隔著路）', g40.pairs >= 1, g40);
  const bg = await busy('gd40'), bk = await busy('yk09');
  check('關前稅卡三件事：挑擔的打開擔子給稅兵翻、破曉兵遞水給排隊的難民、兩邊隔路互看', (bg.search || []).length >= 2 && (bg.water || []).length >= 3 && (bg.tax || []).length >= 1 && (bg.dawn || []).length >= 1, bg);
  check('礦坡稅卡三件事：稅兵坐在礦車沿上咬銀子、礦工推空車跟稅兵吵、另一個稅兵在礦車上睡午覺', (bk.coin || []).some((s) => /^sit:coin/.test(s)) && (bk.argue || []).length >= 2 && (bk.nap || []).some((s) => /^lie:/.test(s)), bk);
  // 分得出來：四處的「官／匪」零件、地形、顏色
  const kinds = await pg.evaluate(() => { const SD = window.SHL_STAGE3D_DATA, k = (A) => (A.props || []).map((p) => p[0]).concat(...(A.timed || []).map((t) => t[1].map((p) => p[0])), Object.values(A.spots || {}).map((s) => s.prop).filter(Boolean)); const o = {}; ['gd40', 'yk09', 'luzhang', 'huiyao'].forEach((a) => (o[a] = k(SD.AREA[a]))); return o; });
  const official = ['tollbar', 'notice', 'taxdesk', 'tigerflag'];
  check('稅卡是官樣的（紅白橫桿、告示板、帳桌、白虎軍旗都有），岔口路障一樣都沒有、另有蒺藜與獨眼旗', ['gd40', 'yk09'].every((a) => official.every((q) => kinds[a].includes(q))) && official.every((q) => !kinds.luzhang.includes(q)) && kinds.luzhang.includes('caltrop') && kinds.luzhang.includes('eyeflag'), kinds);
  const slope = await pg.evaluate(() => { const X = window.SHL_LOCAL3D._x, W = X.cur().W, s = W.A.streets[0][3]; return [X.hAt(W, -6, 3.2), X.hAt(W, 12, -6.6)].map((v) => Math.round(v * 100) / 100); });
  check('遮掉名字也分得出 gd40、yk09、gd11：gd40 有破曉的帳與旗（gd11 沒有）、yk09 是一條往上爬的坡道（坡口到坡上高 ' + (slope[1] - slope[0]).toFixed(2) + '）而且有礦車、gd11 只有一根橫桿', kinds.gd40.includes('tent') && kinds.gd40.includes('dawnflag') && !kinds.yk09.includes('tent') && kinds.yk09.includes('orecart') && slope[1] - slope[0] > 1.5 && kinds.huiyao.includes('toll') && !kinds.huiyao.includes('notice'), { slope, kinds });
  const tint = {};
  for (const id of ['gd40', 'yk09', 'luzhang', 'gd11']) { await at(pg, id, 10, 'clear', 1); await pg.waitForTimeout(40); const d = await pix(pg); let r = 0, g = 0, b = 0, n = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; } tint[id] = [Math.round(r / n), Math.round(g / n), Math.round(b / n)]; }
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  check('整張的顏色分得開（gd40 青灰、yk09 赭紅，跟路障、gd11、彼此都差 ≥10）', ['gd40', 'yk09'].every((a) => ['gd40', 'yk09', 'luzhang', 'gd11'].every((b) => a === b || dist(tint[a], tint[b]) >= 10)), tint);

  // ===== 5. 河與橋 =====
  await at(pg, 'gd22', 10, 'clear', 1); await pg.waitForTimeout(60);
  const br = await pg.evaluate(() => {
    const X = window.SHL_LOCAL3D._x, SD = window.SHL_STAGE3D_DATA, TR = SD.TERRAIN, W = X.cur().W, A = W.A, b = A.props.find((p) => p[0] === 'bridge'), lv = W.waters[0].level;
    const deck = [-0.5, -0.25, 0, 0.25, 0.5].map((f) => SD.BRIDGE.y(b, b[1] + f * b[3] * 0.98, b[2]));
    const wetC = TR.wet(A, b[1], b[2], 0), endsDry = [-1, 1].every((s) => !TR.wet(A, b[1] + s * (b[3] / 2 + 0.2), b[2], 0));
    const bad = [], chk = (k, p, y) => { if (!p) return; if (TR.wet(A, p[0], p[1], 0.3)) { const by = SD.BRIDGE.y(b, p[0], p[1]); if (by === null || (y !== undefined && Math.abs(y - by) > 0.05)) bad.push([k, p]); } };
    Object.keys(A.spots).forEach((s) => { chk(s + '.stand', A.spots[s].stand); });
    (A.crowd || []).forEach((e) => chk('crowd:' + e[2], [e[0], e[1]], X.hAt(W, e[0], e[1]) + (e[6] || 0)));
    const I = SD.INTER.yizhan; Object.keys(I).forEach((s) => { const q = I[s]; if (Array.isArray(q)) return; ['fire', 'wood', 'look', 'track0'].forEach((f) => chk(s + '.' + f, q[f])); });
    A.props.filter((p) => p[0] === 'traveler').forEach((p) => { const pts = p[3]; for (let i = 1; i < pts.length; i++) for (let k = 0; k <= 20; k++) { const x = pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k / 20, z = pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k / 20; chk('traveler', [x, z]); } });
    const onBridge = (A.crowd || []).filter((e) => SD.BRIDGE.y(b, e[0], e[1]) !== null && Math.abs(X.hAt(W, e[0], e[1]) + (e[6] || 0) - SD.BRIDGE.y(b, e[0], e[1])) < 0.05).length;
    return { lv: Math.round(lv * 100) / 100, deck: deck.map((v) => Math.round(v * 100) / 100), wetC, endsDry, bad, onBridge, water: W.waters.length };
  });
  check('河：有水面；橋架在水上（橋中間在水裡、兩頭在岸上）；橋面拱起（正中比水面高 ' + (br.deck[2] - br.lv).toFixed(2) + '、兩頭貼岸）', br.water >= 1 && br.wetC && br.endsDry && br.deck[2] - br.lv > 1.0 && Math.abs(br.deck[0]) < 0.3 && Math.abs(br.deck[4]) < 0.3 && br.deck[2] > br.deck[1], br);
  check('人走橋、不站進水裡：站位、背景人、營地、柴、翻找處、會走的騾車與行人，落在水上的只有橋面上（橋上有 ' + br.onBridge + ' 個人，腳在橋面上）', br.bad.length === 0 && br.onBridge >= 1, br);
  const mv = await pg.evaluate(() => { const X = window.SHL_LOCAL3D._x, W = X.cur().W, SD = window.SHL_STAGE3D_DATA, b = W.A.props.find((p) => p[0] === 'bridge'), out = [];
    W.road.movers.forEach((m) => { for (let t = 0; t < 120; t += 1.5) { m.set(t); m.G.updateMatrixWorld(true); m.G.children.forEach((o) => { const v = o.getWorldPosition(new (X.T()).Vector3()), by = SD.BRIDGE.y(b, v.x, v.z); if (by !== null && SD.TERRAIN.wet(W.A, v.x, v.z, 0)) out.push(Math.round((v.y - by) * 100) / 100); }); } });
    return { n: out.length, worst: out.reduce((s, d) => Math.max(s, Math.abs(d)), 0) }; });
  check('會走的騾車、趕車的人過河時走在橋面上（取樣 ' + mv.n + ' 次，離橋面最多 ' + mv.worst + '）', mv.n >= 5 && mv.worst < 0.05, mv);
  const pcBridge = await pg.evaluate(() => { const X = window.SHL_LOCAL3D._x, W = X.cur().W, m = W.pc; return { wet: window.SHL_STAGE3D_DATA.TERRAIN.wet(W.A, m.position.x, m.position.z, 0.3), y: Math.round(m.position.y * 100) / 100 }; });
  check('主角在河橋時站在橋頭的岸上（不在水裡）', !pcBridge.wet, pcBridge);

  // ===== 6. 背景（設定有、資料沒有）不可點、不掛名 =====
  await at(pg, 'yizhan', 10, 'clear', 1); await pg.waitForTimeout(60);
  const bgc = await pg.evaluate(() => { const X = window.SHL_LOCAL3D._x, C = X.cur(), W = C.W, er = C.el.getBoundingClientRect(), A = W.A, out = [];
    const pts = { 驛舍: [A.blds.yz_inn_bg.x, 0.9, A.blds.yz_inn_bg.z + 1.0], 馬棚: [1.6, 1.2, -7.2], 難民棚: [-1.2, 0.6, 7.6], 驛馬柱: [0.4, 0.8, -4.4] };
    Object.keys(pts).forEach((k) => { const p = X.scr(W, pts[k][0], pts[k][1], pts[k][2]), e = document.elementFromPoint(er.left + p[0], er.top + p[1]); const hit = e && e.closest('[data-testid]'); const t = hit && hit.dataset.testid; if (t && t !== 'stage3d' && t !== 'local' && t !== 'town' && !/^(stage|local)/.test(t)) out.push([k, t]); });
    return { out, names: /驛舍|馬棚|難民棚|護民哨/.test(Array.from(C.el.querySelectorAll('.bld, [data-a=spot], [data-o3]')).map((e) => e.textContent + (e.getAttribute('aria-label') || '')).join()), tids: Array.from(document.querySelectorAll('[data-testid]')).map((e) => e.dataset.testid).filter((t) => /yz_inn_bg|yz_post_bg/.test(t)) }; });
  await at(pg, 'gd40', 10, 'clear', 1); await pg.waitForTimeout(40);
  const bgd = await pg.evaluate(() => { const X = window.SHL_LOCAL3D._x, C = X.cur(), W = C.W, er = C.el.getBoundingClientRect(), out = []; W.A.props.filter((p) => p[0] === 'tent').forEach((p) => { const q = X.scr(W, p[1], 0.8, p[2]), e = document.elementFromPoint(er.left + q[0], er.top + q[1]), h = e && e.closest('[data-o3],[data-a]'); if (h) out.push(h.dataset.testid); }); return { out, names: /護民哨/.test(Array.from(C.el.querySelectorAll('.bld, [data-a=spot], [data-o3]')).map((e) => e.textContent + (e.getAttribute('aria-label') || '')).join()) }; });
  check('背景的驛舍、馬棚、驛馬柱、難民棚、破曉護民哨的帳：點不到東西、沒有名牌', bgc.out.length === 0 && !bgc.names && bgc.tids.length === 0 && bgd.out.length === 0 && !bgd.names, { bgc, bgd });

  // ===== 7. 日夜 =====
  const dn = [];
  for (const a of ['yizhan', 'gd40', 'yk09']) for (const hr of [10, 22]) { await at(pg, a, hr, 'clear', 1); await pg.waitForTimeout(50); dn.push(await pg.evaluate(([a, hr]) => { const s = window.SHL_LOCAL3D.state(), k = window.SHL_LOCAL3D._kit.state(), W = window.SHL_LOCAL3D._x.cur().W; return { a, hr, phase: s.mood[0], groups: Object.keys(k.groups).sort().join(','), people: k.people, movers: W.road ? W.road.movers.filter((m) => m.G.visible).length : 0 }; }, [a, hr])); }
  const g = (a, hr) => dn.find((q) => q.a === a && q.hr === hr);
  check('日夜：驛站白天有駝背張、馬六、喝茶的、護衛、驛馬、路上的騾車；夜裡只剩駝背張收攤、一個驛卒提燈巡馬棚、難民棚前的人，路上沒車', /zhang/.test(g('yizhan', 10).groups) && /ma6/.test(g('yizhan', 10).groups) && /tea/.test(g('yizhan', 10).groups) && g('yizhan', 10).movers >= 2 && g('yizhan', 22).groups === 'family,night,zhang' && g('yizhan', 22).movers === 0, dn.slice(0, 2));
  check('日夜：關前稅卡夜裡只剩兩邊各一個守夜的（稅棚一盞燈、對面帳篷一盞燈）', g('gd40', 22).groups === 'nightw' && g('gd40', 22).people === 2 && g('gd40', 10).people >= 8, dn.slice(2, 4));
  check('日夜：礦坡稅卡夜裡只剩一個守夜的', g('yk09', 22).groups === 'nightw' && g('yk09', 22).people === 1 && g('yk09', 10).people >= 5, dn.slice(4));
  const lamps = await pg.evaluate(() => { const W = window.SHL_LOCAL3D._x.cur().W; return W.timed.map((B, i) => B.visible ? W.A.timed[i][0] : null).filter(Boolean); });
  check('夜裡稅棚的燈掛出來（照何時開關的擺件）', lamps.includes('night'), lamps);

  // ===== 8. 出事時（只讀狀態、只影響畫面） =====
  const ev = (code) => pg.evaluate(code);
  await ev(() => { window.SHL.state.world.region.B = 60; }); await at(pg, 'yizhan', 10, 'clear', 1);
  const hiB = await ev(() => window.SHL_LOCAL3D._kit.state().groups); await ev(() => { window.SHL.state.world.region.B = 0; });
  check('匪勢高（≥50）：驛站路邊多兩個坐著不走、看人的漢子', hiB.hiB === 2, hiB);
  await ev(() => { window.SHL.state.quests.push({ id: 'tq3n', kind: 'raid', status: 'active', town: 'duyin', title: 't' }); }); await at(pg, 'yizhan', 10, 'clear', 1);
  const raidY = await ev(() => ({ g: window.SHL_LOCAL3D._kit.state().groups, movers: window.SHL_LOCAL3D._x.cur().W.road.movers.filter((m) => m.G.visible).length }));
  await at(pg, 'gd40', 10, 'clear', 1); const raidG = await ev(() => { const W = window.SHL_LOCAL3D._x.cur().W; return W.timed.map((B, i) => B.visible ? W.A.timed[i][0] : null).filter(Boolean); });
  await ev(() => { const S = window.SHL.state; S.quests = S.quests.filter((q) => q.id !== 'tq3n'); });
  check('剿匪（有剿匪單）：一隊兵從官道經過（騾車讓路）；關前稅卡拒馬多一排', raidY.g.raid === 5 && raidY.movers === 0 && raidG.includes('raid'), { raidY, raidG });
  await at(pg, 'yizhan', 10, 'clear', 1);
  const pl = await ev(() => { const E = window.SHL_EVT, l0 = E.live; E.live = () => [{ key: 'plague' }]; window.SHL._k.emit(); const W = window.SHL_LOCAL3D._x.cur().W, on = W.timed.map((B, i) => B.visible ? W.A.timed[i][0] : null).filter(Boolean), g0 = window.SHL_LOCAL3D._kit.state().groups; E.live = l0; window.SHL._k.emit(); return { on, tea: g0.tea || 0 }; });
  check('時疫：茶攤收了一半（貨綁起來、掛「水」字牌只賣熱水）、長凳上沒人喝茶', pl.on.includes('plague') && pl.tea === 0, pl);
  const td = await ev(() => { const K = window.SHL._k, t0 = K.tideOn; K.tideOn = () => true; window.SHL._k.emit(); const W = window.SHL_LOCAL3D._x.cur().W, on = W.timed.map((B, i) => B.visible ? W.A.timed[i][0] : null).filter(Boolean), g0 = window.SHL_LOCAL3D._kit.state().groups, mv = W.road.movers.filter((m) => m.G.visible).length; K.tideOn = t0; return { on, horse: g0.horse || 0, mv }; });
  await at(pg, 'gd40', 10, 'clear', 1);
  const tdG = await ev(() => { const K = window.SHL._k, t0 = K.tideOn; K.tideOn = () => true; window.SHL._k.emit(); const g0 = window.SHL_LOCAL3D._kit.state().groups; K.tideOn = t0; window.SHL._k.emit(); return g0; });
  check('獸潮：驛馬全拉進棚（棚門上門板、外面沒有馬）、路上沒車；關前稅卡兩邊的人一起往關裡（東）跑', td.on.includes('tide') && !td.horse && td.mv === 0 && tdG.run === 5 && !tdG.tax && !tdG.dawn, { td, tdG });
  await ev(() => { Object.assign(window.SHL_LAW.wantedOf('wang'), { w: 20, tier: 2 }); }); await at(pg, 'gd40', 10, 'clear', 1);
  const wd = await ev(() => window.SHL_LOCAL3D._kit.state()); await at(pg, 'yk09', 10, 'clear', 1); const wk = await ev(() => window.SHL_LOCAL3D._kit.state());
  await ev(() => { Object.assign(window.SHL_LAW.wantedOf('wang'), { w: 0, tier: 0 }); });
  check('被通緝時：兩處稅卡都多一個手按刀的稅兵', wd.groups.wanted === 1 && wk.groups.wanted === 1 && wd.vars.includes('guardk'), { wd: wd.groups, wk: wk.groups });

  // ===== 9. 已做的各處畫面一個像素都不變（同一個網址，擋掉 js/stage3d_road.js 那一頁對照） =====
  const pn = await ctx.newPage(); await pn.route('**/js/stage3d_road.js', (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: '' }));
  await open(pn, root + '&art=3&fx=0', 'huiyao'); const pq = await ctx.newPage(); watch(pq); await open(pq, root + '&art=3&fx=0', 'huiyao');   // 兩頁都是剛開的（前面改過的狀態不帶進來）
  const same = [];
  for (const q of [pn, pq]) await q.evaluate(() => window.SHL_STAGE3D._t.setLevel(1));   // 兩頁同一個降級等級（自動降級看當時的機器忙不忙）
  for (const id of ALLDONE) for (const hr of [10, 22]) {
    await at(pn, id, hr, 'clear', 1); await at(pq, id, hr, 'clear', 1); await pn.waitForTimeout(60); await pq.waitForTimeout(60);
    const a = await pix(pn, 1), b = await pix(pq, 1); let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 6) n++;
    same.push([id, hr, n]);
  }
  await pn.close(); await pq.close();
  check('已做的十處（灰窯鎮、赤石、渡陰關兩張、岔口、路障、藥林、破曉營、撿骨師營地、鴉巢）白天與夜裡的畫面，跟沒載這包時一個像素都不差', same.every((q) => q[2] === 0), same.filter((q) => q[2]));

  // ===== 10. 截圖 =====
  if (WANT_SHOTS) {
    fs.mkdirSync(SHOTS, { recursive: true });
    const S = [['01-yizhan-day', 'yizhan', 10], ['02-yizhan-dusk', 'yizhan', 18.5], ['03-yizhan-night', 'yizhan', 22], ['04-yizhan-rain', 'yizhan', 10, 'rain'],
      ['08-gd22-bridge', 'gd22', 10], ['09-gd20-pavilion', 'gd20', 10], ['10-gd19-stele', 'gd19', 10],
      ['11-gd40-day', 'gd40', 10], ['12-gd40-dusk', 'gd40', 18.5], ['13-gd40-night', 'gd40', 22], ['17-yk09-day', 'yk09', 10], ['18-yk09-dusk', 'yk09', 18.5], ['19-yk09-night', 'yk09', 22]];
    for (const [n, id, hr, wx] of S) { await at(pg, id, hr, wx || 'clear', 1); await pg.waitForTimeout(150); await shot('devart3n-' + n, pg); }
    const look = async (n, id, hr, x, z, w) => { await at(pg, id, hr, 'clear', 1); await pg.waitForTimeout(100); await pg.evaluate(([x, z, w]) => window.SHL_LOCAL3D._kit.look(x, z, w), [x, z, w]); await pg.waitForTimeout(80); await shot('devart3n-' + n, pg); await pg.evaluate(() => window.SHL_LOCAL3D._kit.look()); };
    await look('05-yizhan-tea-and-cart', 'yizhan', 10, -2.6, -1.2, 10);
    await look('06-yizhan-horse-stable', 'yizhan', 10, 3.0, -5.6, 8);
    await look('07-yizhan-refugees', 'yizhan', 10, 0.0, 6.6, 8);
    await look('14-gd40-search', 'gd40', 10, -1.6, 0.2, 8);
    await look('15-gd40-facing', 'gd40', 10, 0.8, 0.4, 7);
    await look('16-gd40-water', 'gd40', 10, 3.6, 3.6, 8);
    await look('20-yk09-coin-cart', 'yk09', 10, 3.0, 1.8, 7);
    await look('21-yk09-argue', 'yk09', 10, -3.8, 2.4, 7);
    await look('22-bridge-closeup', 'gd22', 10, -12.2, 1.2, 9);
    await look('23-mulecart-closeup', 'yizhan', 10, 0.6, -1.6, 6);
    for (const [n, id, tid] of [['24-yizhan-interact', 'yizhan', 'o3-teafront'], ['25-gd40-interact', 'gd40', 'o3-notice'], ['26-yk09-interact', 'yk09', 'o3-notice'], ['27-gd19-interact', 'gd19', 'o3-stele']]) {
      await at(pg, id, 10, 'clear', 1); await pg.waitForTimeout(80);
      const c = await pg.evaluate((t) => { const e = document.querySelector('[data-testid="' + t + '"]'), r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, tid); await pg.mouse.move(c[0], c[1]); await pg.waitForTimeout(120); await shot('devart3n-' + n, pg); await pg.mouse.move(1270, 715);
    }
    for (const [n, k, val] of [['28-gd40-wanted', 'wanted'], ['29-yizhan-plague', 'plague'], ['30-gd40-tide', 'tide']]) {
      const id = n.split('-')[1];
      await at(pg, id, 10, 'clear', 1);
      await ev(`(() => { const k = '${k}'; if (k === 'wanted') Object.assign(window.SHL_LAW.wantedOf('wang'), { w: 20, tier: 2 }); if (k === 'plague') { window.__l0 = window.SHL_EVT.live; window.SHL_EVT.live = () => [{ key: 'plague' }]; } if (k === 'tide') { window.__t0 = window.SHL._k.tideOn; window.SHL._k.tideOn = () => true; } window.SHL._k.emit(); })()`);
      await pg.waitForTimeout(120); await shot('devart3n-' + n, pg);
      await ev(() => { Object.assign(window.SHL_LAW.wantedOf('wang'), { w: 0, tier: 0 }); if (window.__l0) window.SHL_EVT.live = window.__l0; if (window.__t0) window.SHL._k.tideOn = window.__t0; window.__l0 = window.__t0 = null; window.SHL._k.emit(); });
    }
  }

  // ===== 11. 效能（每幀計時：中位數 ≤50ms、>100ms ≤5%；新場景不比灰窯鎮慢） =====
  const pf = await ctx.newPage(); watch(pf);
  await open(pf, root + '&art=3');
  const perf = {};
  for (const id of ['huiyao', 'yizhan', 'gd40', 'yk09']) { await at(pf, id, 10, 'clear', 1); await pf.waitForTimeout(400); perf[id] = frameOk(await frames(pf, 2500)); }
  ['yizhan', 'gd40', 'yk09'].forEach((id) => check('效能：' + id + ' ' + frameTxt(perf[id]) + '（灰窯鎮 ' + perf.huiyao.med + 'ms）', perf[id].ok && perf[id].med <= Math.max(perf.huiyao.med * 1.2, perf.huiyao.med + 4), perf[id]));
  if (WANT_SHOTS) {   // 並排：驛站對灰窯鎮；三處稅卡加岔口路障（四格）；兩處稅卡
    const grab = async (id) => { await at(pf, id, 10, 'clear', 1); await pf.waitForTimeout(300); return (await pf.screenshot({ type: 'png', clip: { x: 253, y: 7, width: 795, height: 480 } })).toString('base64'); };
    const side = async (n, ids, w) => { const im = []; for (const id of ids) im.push(await grab(id)); const cmp = await ctx.newPage(); await cmp.setViewportSize({ width: 1280, height: 720 });
      await cmp.setContent('<body style="margin:0;background:#111;display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:center;height:720px">' + im.map((b) => '<img style="width:' + w + 'px" src="data:image/png;base64,' + b + '">').join('') + '</body>');
      await cmp.waitForTimeout(200); await shot('devart3n-' + n, cmp); await cmp.close(); };
    await side('31-compare-yizhan-huiyao', ['yizhan', 'huiyao'], 632);
    await side('32-compare-tolls-luzhang', ['gd40', 'yk09', 'gd11', 'luzhang'], 580);
    await side('33-compare-gd40-yk09', ['gd40', 'yk09'], 632);
  }
  await pf.close();

  check('console 0 error', consoleErrors.length === 0, consoleErrors.slice(0, 5));
  await pg.close(); await browser.close(); srv.close();
  const n = results.filter((r) => r.ok).length;
  console.log('\n結果：' + n + '/' + results.length + ' PASS');
  process.exit(n === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
