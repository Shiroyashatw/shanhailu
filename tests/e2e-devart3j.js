/* 《山海錄》DEV-ART3-j：立體場景——荒野一（野徑岔口 chakou＋gd21、yj02、heitan；岔口路障 luzhang；青霧藥林 qingwu＋yj11、yj12、yj13、yj15）與通用地形（Node + Playwright，headless Chromium）。
 * 用法：node tests/e2e-devart3j.js [--shots]
 *   --shots  另存給製作人看的截圖（1280×720、JPEG、每張 ≤300KB）至 docs/evidence/shots-devart3j-1201/
 * 涵蓋（帶 ?art=3，除了對照組）：三處十個小地點都畫得出來；testid（小地點、採集點、建築、營地、柴、翻找處、看石、看路障）都在、不重複；點擊框蓋在投影出來的物件上、沒被別的框蓋住；
 *   點了的結算跟不帶 art=3 按原本的按鈕相同（看石、看路障、進小祠／黑攤／守路棚／藥農棚、採藥、經過路障收買路錢）；分鏡驗收（三條路、小祠在中間三分之一、黑攤比路低；
 *   路障遮掉名字跟稅卡分得出、被端後沒人；溪與霧、五個小地點都在畫面中段、樹大小方向不同）；水面讀像素（顏色、波光）、人不站進水裡；坡與凹地上腳底貼地；
 *   樹林不擋可互動物件；霧帶在（讀像素）；日夜；出事時（搶地盤、匪勢、據點被端、路障被拆、勒索、時疫）；不洩漏斷路幫窩；效能（lib-frames）；
 *   灰窯鎮、赤石廢礦、渡陰關的地面仍是平面、沒有水與樹林與霧；預設不帶 art=3 照舊；console 0 error。 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { frameOk, frameTxt } = require('./lib-frames');

const ROOT = path.resolve(__dirname, '..');
const SHOTS = path.join(ROOT, 'docs/evidence/shots-devart3j-1201');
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
// 站到某地點、某時辰（day＝第幾天）
const at = (page, id, hour, wx, day) => page.evaluate(([id, hour, wx, day]) => { const G = window.SHL, S = G.state; if (hour !== undefined) S.t = ((day || Math.floor(S.t / 1440) + 1) - 1) * 1440 + Math.round(hour * 60); window.SHL_TIME._force(wx ? { wx } : {}); S.loc = id; S.townTab = null; S.street = null; S.overlay = null; S.event = null; S.scene = window.SHL_DATA.PLACES[id] ? 'town' : 'wild'; G._k.emit(); }, [id, hour, wx, day]);
async function open(page, url) {
  for (let i = 0; i < 6; i++) {
    await page.goto(url); await page.waitForSelector('[data-testid=town]');
    if (!/art=3/.test(url)) return;
    await s3Ready(page); await at(page, 'chakou', 10, 'clear', 1); await page.waitForTimeout(150);
    if (await page.evaluate(() => window.SHL_STAGE3D.status() === 'ready' && window.SHL_LOCAL3D.on())) return;
    console.log('      （立體場景退回了：' + await page.evaluate(() => window.SHL_STAGE3D.why()) + '，重開）');
  }
}
const frames = (page, ms) => page.evaluate((ms) => new Promise((res) => { const fr = []; let last = performance.now(); const t0 = last; const f = (t) => { fr.push(t - last); last = t; if (t - t0 > ms) return res(fr.slice(3)); requestAnimationFrame(f); }; requestAnimationFrame(f); }), ms);
const dupIds = (page) => page.evaluate(() => { const c = {}; document.querySelectorAll('[data-testid]').forEach((e) => { const k = e.getAttribute('data-testid'); c[k] = (c[k] || 0) + 1; }); return Object.keys(c).filter((k) => c[k] > 1); });
const tids = (page) => page.evaluate(() => Array.from(document.querySelectorAll('[data-testid]')).map((e) => e.dataset.testid).filter((t) => /^(spot-|gpt-|bld-|site-|act-|btn-)/.test(t)).sort());
const snap = (page) => page.evaluate(() => { const S = window.SHL.state; return JSON.stringify({ t: S.t, hp: S.hp, fat: S.fat, food: S.food, silver: S.silver, pack: S.pack, loc: S.loc, tab: S.townTab, scene: S.scene, ev: S.event && (S.event.title || S.event.kind || 1), log: S.log.filter((l) => !/^(WASD 或點空地走動|點建築進去辦事)/.test(l.text)).slice(-3).map((l) => l.text), pts: window.SHL.nodeState(S.loc).pts }); });   // 開場的操作說明看斜視角開不開（?art=3 讓給立體場景），不比
const press = (page, tid) => page.evaluate((tid) => { const b = document.querySelector('[data-testid="' + tid + '"]'); if (!b) return false; b.click(); return true; }, tid);
const clickAt = async (page, tid) => { const c = await page.evaluate((tid) => { const e = document.querySelector('[data-testid="' + tid + '"]'); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, tid); if (!c) return false; await page.mouse.click(c[0], c[1]); await page.waitForTimeout(80); await page.mouse.move(1270, 715); return true; };
const shot = async (name, page, clip) => { const f = path.join(SHOTS, name + '.jpg'); for (const q of [80, 70, 60, 50]) { await page.screenshot({ path: f, type: 'jpeg', quality: q, clip }); if (fs.statSync(f).size <= 300 * 1024) break; } };
const ALL = { chakou: ['chakou', 'gd21', 'yj02', 'heitan'], luzhang: ['luzhang'], qingwu: ['qingwu', 'yj11', 'yj12', 'yj13', 'yj15'] };
const SPOTS = [].concat(ALL.chakou, ALL.luzhang, ALL.qingwu);
// 這些小地點「畫了、對到按鈕的東西」（INTER.objs）
const OBJS = { gd21: ['o3-waystone'], yj02: ['o3-shrinedoor'], heitan: ['o3-stallcloth'], luzhang: ['o3-barrier', 'o3-shedgate'], yj15: ['o3-herbshed', 'o3-lodge'] };
// 結算對照：在兩邊做一樣的事（art=0 按原本的按鈕；art=3 點畫面上的物件）
const ACTS = [['gd21', 'site-ways', 'o3-waystone'], ['luzhang', 'site-look', 'o3-barrier'], ['yj02', 'bld-yj02_0', 'o3-shrinedoor'], ['heitan', 'bld-heitan_0', 'o3-stallcloth'],
  ['luzhang', 'bld-luzhang_0', 'o3-shedgate'], ['yj15', 'bld-yj15_0', 'o3-herbshed'], ['yj15', 'bld-yj15_1', 'o3-lodge'], ['qingwu', 'gpt-h1', 'gpt-h1'], ['qingwu', 'act-wood', 'o3-wood']];
// 經過路障：從岔口往赤石廢礦（收買路錢），選第一個「付」的選項
const tollTrip = (page) => page.evaluate(() => { const G = window.SHL, S = G.state; S.event = null; S.loc = 'chakou'; S.scene = 'wild'; G._k.emit(); G.toMap(); G.selectDest('chishi'); G.travel(); const ev = S.event; const keys = Array.from(document.querySelectorAll('[data-testid^=ev-]')).map((b) => b.dataset.testid);
  const pay = document.querySelector('[data-testid^=ev-][data-testid*=pay]') || document.querySelector('[data-testid^=ev-]:not([data-testid=ev-back]):not([data-testid=ev-force])'); if (pay) pay.click();
  return { keys, ev: !!ev, silver: S.silver, loc: S.loc, t: S.t, scene: S.scene }; });

(async () => {
  const srv = await serve();
  const root = 'http://127.0.0.1:' + srv.address().port + '/index.html?seed=' + SEED + '&fresh=1&origin=drifter&walk=0';
  const browser = await chromium.launch();
  const consoleErrors = [];
  const watch = (page) => { page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); }); page.on('pageerror', (e) => consoleErrors.push('pageerror: ' + e.message)); };
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });

  // ===== 1. 對照組（不帶 art=3）：照舊；記下每個小地點的按鈕、做一輪事的結算 =====
  const p0 = await ctx.newPage(); watch(p0);
  await open(p0, root + '&fx=0');
  const base = {};
  for (const id of SPOTS) { await at(p0, id, 10, 'clear', 1); base[id] = await tids(p0); }
  check('預設不帶 art=3：沒有立體場景、沒有 o3-*；十個小地點的按鈕都在', await p0.evaluate(() => typeof window.THREE === 'undefined' && !document.querySelector('[data-testid=stage3d]') && !document.querySelector('[data-testid^=o3-]')) && base.gd21.includes('site-ways') && base.luzhang.includes('site-look') && base.yj15.includes('bld-yj15_1'));
  const res0 = [];
  for (const [id, btn] of ACTS) { await at(p0, id, 10, 'clear', 1); await p0.waitForTimeout(30); const ok = await press(p0, btn); await p0.waitForTimeout(60); res0.push([id, btn, ok, await snap(p0)]); }
  await at(p0, 'chakou', 10, 'clear', 1); const toll0 = await tollTrip(p0); await p0.waitForTimeout(50); toll0.after = await snap(p0);
  await p0.close();

  // ===== 2. 立體場景（fx=0）：每個小地點畫得出來、testid、點擊框 =====
  const pg = await ctx.newPage(); watch(pg);
  await open(pg, root + '&art=3&fx=0');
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
    // 點擊框蓋在投影出來的物件上（框的中心點下去就是它自己，不是別的框）；有亮環的可點範圍 ≥ 56px
    const cv = await pg.evaluate(() => {
      const X = window.SHL_LOCAL3D._x, C = X.cur(), W = C.W, el = C.el, er = el.getBoundingClientRect(), out = [], small = [];
      el.querySelectorAll('[data-o3]').forEach((e) => {
        const k = e.getAttribute('data-o3'), o = W.hit.objs[k]; if (!o || !o.box || e.offsetWidth === 0) return;
        if (e.getAttribute('aria-disabled') === 'true') return;
        const r = e.getBoundingClientRect(), p = X.rectOf(W, o.box), cx = er.left + p.x + p.w / 2, cy = er.top + p.y + p.h / 2;
        const inside = cx >= r.left - 2 && cx <= r.right + 2 && cy >= r.top - 2 && cy <= r.bottom + 2;
        const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2), mine = top && (top === e || e.contains(top));
        const t = e.dataset.testid || e.className; if (/^spot-/.test(t)) return;
        const ex = r.left + r.width / 2, ey = r.top + r.height / 2; if (ex < er.left || ex > er.right || ey < er.top || ey > er.bottom) return;   // 框的中心在場景外（遠處的小地點，畫面外只露一角）：點得到的是露出來的那一角   // 小地點的名牌（在物件上方）；可點的是 o3-spot-*
        const same = top && (top.dataset.testid === e.dataset.o3for || top.dataset.o3for === e.dataset.testid || (top.dataset.o3for && top.dataset.o3for === e.dataset.o3for));   // 疊在上面的是同一件事（黑攤的布＝進黑攤）
        if (!inside || (!mine && !same)) out.push([t, inside, top && (top.dataset.testid || top.className)]);
        if (o.ring && o.ring.visible && (r.width < 55.5 || r.height < 55.5)) small.push([t, Math.round(r.width), Math.round(r.height)]);
      });
      return { out, small };
    });
    if (cv.out.length) bad.cover.push([id, cv.out]); if (cv.small.length) bad.size.push([id, cv.small]);
  }
  check('三處十個小地點都畫得出來（立體場景、野外畫面、各自的擺設表）', bad.area.length === 0, bad.area);
  check('testid 一個不少（跟不帶 art=3 時一樣的小地點、採集點、建築、看石、看路障…；加上營地、柴、翻找處與畫了的物件）', bad.tid.length === 0, bad.tid);
  check('testid 每個唯一', bad.dup.length === 0, bad.dup);
  check('點擊框蓋在投影出來的物件上、框的中心點得到它自己（沒被別的框蓋住）', bad.cover.length === 0, bad.cover);
  check('有亮環的可互動物件，可點範圍 ≥ 56×56px', bad.size.length === 0, bad.size);
  const objOk = await (async () => { const out = {}; for (const id of Object.keys(OBJS)) { await at(pg, id, 10, 'clear', 1); out[id] = await pg.evaluate((ts) => ts.map((t) => { const e = document.querySelector('[data-testid="' + t + '"]'), o = e && window.SHL_LOCAL3D._hit.probe(e.dataset.o3); return [t, !!e && !!o && o.ring, e && e.dataset.o3for]; }), OBJS[id]); } return out; })();
  check('岔路石＝看石、橫木＝看路障、小祠／黑攤／守路棚／藥農棚門口：腳下有亮環、點了＝原本那顆按鈕', Object.values(objOk).every((L) => L.every((q) => q[1] && q[2])), objOk);

  // ===== 3. 結算跟不帶 art=3 相同 =====
  const pa = await ctx.newPage(); watch(pa);
  await open(pa, root + '&art=3&fx=0');
  const res3 = [];
  for (const [id, , o3] of ACTS) { await at(pa, id, 10, 'clear', 1); await pa.waitForTimeout(60); const ok = await clickAt(pa, o3); await pa.waitForTimeout(60); res3.push([id, o3, ok, await snap(pa)]); }
  const diff = res0.map((q, i) => (q[3] === res3[i][3] && res3[i][2] ? null : [q[0], q[1], res3[i][1], q[3].slice(0, 260), res3[i][3].slice(0, 260)])).filter(Boolean);
  check('點畫面上的物件，結算跟不帶 art=3 按原本的按鈕相同（看石、看路障、進小祠、黑攤、守路棚、藥農棚兩棟、採藥、撿柴）', diff.length === 0, diff);
  await at(pa, 'chakou', 10, 'clear', 1); const toll3 = await tollTrip(pa); await pa.waitForTimeout(50); toll3.after = await snap(pa);
  check('經過岔口路障：繳買路錢 3 兩、付了之後的銀兩、時間、到哪裡、日誌，跟不帶 art=3 相同', JSON.stringify(toll0) === JSON.stringify(toll3) && /過路費 3 兩（岔口路障）/.test(toll0.after) && toll0.loc === 'chishi', { toll0, toll3 });
  // 拆路障（建築裡的動作）還在、一樣
  const raze = async (page) => page.evaluate(() => { const G = window.SHL, S = G.state; S.loc = 'luzhang'; S.scene = 'wild'; S.event = null; S.townTab = null; G._k.emit(); const b = document.querySelector('[data-testid=bld-luzhang_0]'); if (b) b.click(); const acts = [].concat(...window.SHL_DYN.bldActs.map((f) => f('luzhang_0') || [])).map((x) => x.k + (x.off ? ':off' : '')).join(); return S.townTab + '|' + acts; });
  const pr0 = await ctx.newPage(); watch(pr0); await open(pr0, root + '&fx=0'); const rz0 = await raze(pr0); await pr0.close();
  const rz3 = await raze(pa);
  check('點守路棚進去：「拆路障」的動作在、跟不帶 art=3 一樣（' + rz3 + '）', /^luzhang_0\|.*qq_raze/.test(rz0) && rz0 === rz3, { rz0, rz3 });
  await pa.close();

  // ===== 4. 分鏡驗收（看圖就能判斷的，寫成量得到的） =====
  await at(pg, 'chakou', 10, 'clear', 1); await pg.waitForTimeout(60);
  const ck = await pg.evaluate(() => {
    const X = window.SHL_LOCAL3D._x, W = X.cur().W, A = W.A, VW = X.VW, H = W.h, J = A.hub;
    const paths = A.streets.slice(1).filter((s) => Math.hypot(s[3][0][0] - J[0], s[3][0][1] - J[1]) < 0.6);
    const vis = paths.map((s) => { let L = 0, p = s[3][0]; for (let i = 1; i < s[3].length; i++) { const q = s[3][i]; const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L + d >= 3) { const f = (3 - L) / d; const x = p[0] + (q[0] - p[0]) * f, z = p[1] + (q[1] - p[1]) * f, sp = X.scr(W, x, X.hAt(W, x, z), z); return sp[0] > 0 && sp[0] < VW && sp[1] > 0 && sp[1] < H; } L += d; p = q; } return false; });
    const b = W.boxes.yj02_0, sh = X.scr(W, (b[0] + b[3]) / 2, b[4] / 2, (b[2] + b[5]) / 2);
    const st = A.spots.heitan.at, roadY = Math.min.apply(null, A.streets[3][3].map((q) => X.hAt(W, q[0], q[1])));
    return { n: paths.length, vis, shrine: [Math.round(sh[0]), Math.round(sh[1]), VW, H], stallH: X.hAt(W, st[0], st[1]), roadH: roadY };
  });
  check('岔口：從交會點分出三條野路、三條在畫面上都看得到（另有官道）', ck.n === 3 && ck.vis.every(Boolean), ck);
  check('岔口：小祠在畫面中間三分之一', ck.shrine[0] > ck.shrine[2] / 3 && ck.shrine[0] < ck.shrine[2] * 2 / 3 && ck.shrine[1] > 0 && ck.shrine[1] < ck.shrine[3], ck.shrine);
  check('岔口：黑攤在凹地裡，比路低（' + ck.stallH.toFixed(2) + ' 對 ' + ck.roadH.toFixed(2) + '）', ck.stallH < ck.roadH - 0.5, ck);
  check('岔口不洩漏斷路幫窩：聽說了之後，岔口的畫面也沒有它的名牌、點擊框或名字', await pg.evaluate(() => { const S = window.SHL.state; S.known = S.known || {}; S.known.duanluwo = true; window.SHL._k.emit(); const el = window.SHL_LOCAL3D._x.cur().el; return !el.querySelector('[data-testid*=duanluwo]') && !/斷路幫窩/.test(el.textContent) && !window.SHL_STAGE3D_DATA.AREA.chakou.spots.duanluwo; }));
  await at(pg, 'luzhang', 10, 'clear', 1); await pg.waitForTimeout(60);
  const lz = await pg.evaluate(() => { const A = window.SHL_STAGE3D_DATA.AREA.luzhang, kinds = (A.props || []).map((p) => p[0]).concat(...(A.timed || []).map((t) => t[1].map((p) => p[0]))); return { toll: kinds.includes('toll'), caltrop: kinds.includes('caltrop'), flag: kinds.includes('eyeflag'), people: window.SHL_LOCAL3D._kit.state().people }; });
  check('路障跟稅卡分得出：沒有官家的紅白橫桿，有蒺藜橫木、獨眼旗，棚前坐著人（' + lz.people + ' 人）', !lz.toll && lz.caltrop && lz.flag && lz.people >= 5, lz);
  await at(pg, 'qingwu', 10, 'clear', 1); await pg.waitForTimeout(60);
  const qw = await pg.evaluate(() => { const W = window.SHL_LOCAL3D._x.cur().W, tr = W.trees || []; const sizes = new Set(tr.map((t) => t[2].toFixed(6) + ':' + t[3].toFixed(6))); return { water: (W.waters || []).length, fog: (W.fogs || []).filter((f) => f.mesh.visible).length, trees: tr.length, uniq: sizes.size, flips: W.scene.children.filter((m) => m.isInstancedMesh).length }; });
  check('藥林：有溪、有霧（' + qw.fog + ' 片）', qw.water >= 1 && qw.fog >= 4, qw);
  check('藥林：沒有一棵樹跟另一棵一樣大（' + qw.trees + ' 棵、' + qw.uniq + ' 種大小）', qw.trees >= 20 && qw.uniq === qw.trees, qw);
  const mid = [];
  for (const id of ALL.qingwu) { await at(pg, id, 10, 'clear', 1); await pg.waitForTimeout(40); mid.push(await pg.evaluate((id) => { const X = window.SHL_LOCAL3D._x, W = X.cur().W, s = W.A.spots[id], p = X.scr(W, s.at[0], X.hAt(W, s.at[0], s.at[1]) + 0.5, s.at[1]); return [id, Math.round(p[0]), Math.round(p[1]), p[0] > X.VW * 0.15 && p[0] < X.VW * 0.85 && p[1] > W.h * 0.1 && p[1] < W.h * 0.9]; }, id)); }
  check('藥林：五個小地點同一張；站到哪一處，那一處都在畫面中段', mid.every((q) => q[3]), mid);

  // ===== 5. 水面（讀像素）、人不站進水裡 =====
  const waterPx = async (id) => { await at(pg, id, 10, 'clear', 1); await pg.waitForTimeout(80); return pg.evaluate(() => {
    const X = window.SHL_LOCAL3D._x, W = X.cur().W, c = document.querySelector('[data-testid=stage3d]'), k = c.width / c.clientWidth;
    window.SHL_LOCAL3D._t.draw(); const g = document.createElement('canvas'); g.width = c.width; g.height = c.height; const x2 = g.getContext('2d'); x2.drawImage(c, 0, 0); const d = x2.getImageData(0, 0, g.width, g.height).data;
    const TR = window.SHL_STAGE3D_DATA.TERRAIN, w0 = W.waters[0], s = TR.prep(w0.spec), out = [];
    s.pts.forEach((p, i) => { [-0.5, -0.25, 0, 0.25, 0.5].forEach((f) => { const q = s.pts[Math.min(s.pts.length - 1, i + 1)], o = s.pts[Math.max(0, i - 1)], tx = q[0] - o[0], tz = q[1] - o[1], tl = Math.hypot(tx, tz) || 1, x = p[0] - tz / tl * f * s.hw * 1.6, z = p[1] + tx / tl * f * s.hw * 1.6, sp = X.scr(W, x, w0.level, z);
      if (sp[0] < 2 || sp[1] < 2 || sp[0] > c.clientWidth - 2 || sp[1] > c.clientHeight - 2) return; const j = (Math.round(sp[1] * k) * g.width + Math.round(sp[0] * k)) * 4; out.push([d[j], d[j + 1], d[j + 2]]); }); });
    const lum = out.map((q) => (q[0] + q[1] + q[2]) / 3).sort((a, b) => a - b), med = lum[lum.length >> 1] || 0, hi = lum[Math.floor(lum.length * 0.97)] || 0;
    const blue = out.filter((q) => q[2] >= q[0] && q[1] >= q[0]).length;
    return { n: out.length, blue: Math.round(blue / Math.max(1, out.length) * 100), med: Math.round(med), hi: Math.round(hi) };
  }); };
  const wq = await waterPx('qingwu'), wc = await waterPx('chakou');
  check('水面讀像素：藥林的溪偏青（青綠藍壓過紅 ' + wq.blue + '%），有波光（亮處比中位數亮 ' + (wq.hi - wq.med) + '）', wq.n >= 40 && wq.blue >= 75 && wq.hi - wq.med >= 18, wq);
  check('水面讀像素：岔口的溪也是（' + wc.blue + '%、波光 ' + (wc.hi - wc.med) + '）', wc.n >= 20 && wc.blue >= 75 && wc.hi - wc.med >= 18, wc);
  const dry = await pg.evaluate(() => {
    const SD = window.SHL_STAGE3D_DATA, TR = SD.TERRAIN, bad = [];
    ['chakou', 'luzhang', 'qingwu'].forEach((a) => {
      const A = SD.AREA[a], I = SD.INTER[a] || {}, pt = (k, p) => { if (p && TR.wet(A, p[0], p[1], 0.3)) bad.push([a, k, p]); };
      Object.keys(A.spots).forEach((s) => { pt(s + '.stand', A.spots[s].stand); pt(s + '.at', A.spots[s].at); });
      (A.crowd || []).forEach((e) => pt('crowd:' + e[2], e));
      Object.keys(I).forEach((s) => { const q = I[s]; if (Array.isArray(q)) return; ['fire', 'wood', 'look', 'track0'].forEach((f) => pt(s + '.' + f, q[f])); ['herb', 'ore', 'track'].forEach((f) => (q[f] || []).forEach((p) => pt(s + '.' + f, p))); });
    });
    return bad;
  });
  check('人不站進水裡：站位、小地點、背景人、營地、柴、翻找處、採集點都在岸上（離水邊 ≥0.3）', dry.length === 0, dry);

  // ===== 6. 坡與凹地：腳底貼地 =====
  const feet = [];
  for (const id of ['heitan', 'yj12', 'luzhang']) {
    await at(pg, id, 10, 'clear', 1); await pg.waitForTimeout(40);
    feet.push(await pg.evaluate((id) => {
      const X = window.SHL_LOCAL3D._x, C = X.cur(), W = C.W, m = W.pc, h = X.hAt(W, m.position.x, m.position.z), r = window.SHL_LOCAL3D.state().pc, foot = X.scr(W, m.position.x, h, m.position.z);
      // 背景人：每一個的腳（立牌下緣）＝那一點的地面高度
      let worst = 0; if (W.crowd) Object.keys(W.crowd.groups).forEach((k) => { const G = W.crowd.groups[k]; G.items.forEach((e, i) => { worst = Math.max(worst, Math.abs(G.pos[i * 12 + 1] - X.hAt(W, e[0], e[1]) - (e[6] || 0))); }); });
      return { id, y: Math.round(m.position.y * 100) / 100, h: Math.round(h * 100) / 100, dy: Math.round(Math.abs(r.y + r.h - foot[1])), worst: Math.round(worst * 1000) / 1000 };
    }, id));
  }
  check('坡與凹地上腳底貼地：主角立牌的 y＝地面高度、畫面上腳底＝那一點投影（黑攤凹地裡、清心葉坡上）；背景人也是', feet.every((f) => Math.abs(f.y - f.h) < 0.01 && f.dy <= 2 && f.worst < 0.01) && Math.abs(feet[0].h) > 0.3 && Math.abs(feet[1].h) > 0.3, feet);
  const slope = await pg.evaluate(() => { const X = window.SHL_LOCAL3D._x, W = X.cur().W; return W.crowd ? [].concat(...Object.values(W.crowd.groups).map((G) => G.items.map((e) => [e[2], Math.round(X.hAt(W, e[0], e[1]) * 10) / 10]))).filter((q) => q[1] > 1).length : 0; });
  check('路障：放哨的人在坡上（地面比溝底高 1 以上）', slope >= 1, slope);

  // ===== 7. 樹林不擋可互動物件 =====
  const occ = [];
  for (const id of SPOTS) {
    await at(pg, id, 10, 'clear', 1); await pg.waitForTimeout(30);
    const o = await pg.evaluate(() => {
      const X = window.SHL_LOCAL3D._x, W = X.cur().W, t0 = W.A.cam.pitch * Math.PI / 180 * 0.6, out = [];
      const objs = Object.values(W.hit.objs).filter((o) => o.ring && o.ring.visible && o.g && o.g.visible && o.box);
      objs.forEach((o) => { const b = o.box, cx = (b[0] + b[3]) / 2, cz = (b[2] + b[5]) / 2, p = X.scr(W, cx, b[1] + 0.2, cz);
        (W.trees || []).forEach((t) => { if (t[1] <= cz + 0.05) return; const y = X.hAt(W, t[0], t[1]), a = X.scr(W, t[0] - t[2] * 0.35, y, t[1]), c = X.scr(W, t[0] + t[2] * 0.35, y + t[3] * 0.85 * Math.cos(t0), t[1] - t[3] * 0.85 * Math.sin(t0));
          if (p[0] > a[0] && p[0] < c[0] && p[1] < a[1] && p[1] > c[1]) out.push([o.key, t.map((v) => Math.round(v * 10) / 10)]); }); });
      return out;
    });
    if (o.length) occ.push([id, o]);
  }
  check('樹林、灌木、草不擋住任何可互動物件（物件腳下那一點不在它前面的樹的投影裡）', occ.length === 0, occ);

  // ===== 8. 霧帶（讀像素）、日夜 =====
  await at(pg, 'qingwu', 10, 'clear', 1); await pg.waitForTimeout(60);
  const fogPx = await pg.evaluate(() => {
    const X = window.SHL_LOCAL3D._x, W = X.cur().W, R = window.SHL_STAGE3D.renderer(), T = X.T(), w = X.VW >> 1, h = W.h >> 1, rt = new T.WebGLRenderTarget(w, h);
    const shot = () => { R.setRenderTarget(rt); R.render(W.scene, W.cam); const b = new Uint8Array(w * h * 4); R.readRenderTargetPixels(rt, 0, 0, w, h, b); return b; };
    const a = shot(); W.fogs.forEach((f) => (f.mesh.visible = false)); const b = shot(); W.fogs.forEach((f) => (f.mesh.visible = true));
    let n = 0, lighter = 0; for (let i = 0; i < a.length; i += 4) { const d = (a[i] + a[i + 1] + a[i + 2]) - (b[i] + b[i + 1] + b[i + 2]); if (Math.abs(d) > 9) { n++; if (d > 0) lighter++; } }
    R.setRenderTarget(null); rt.dispose(); window.SHL_LOCAL3D._t.draw(); return { frac: Math.round(n / (w * h) * 1000) / 10, lighter: Math.round(lighter / Math.max(1, n) * 100) };
  });
  check('霧帶在：藥林有霧的那幾片把畫面洗淡（拿掉霧差 ' + fogPx.frac + '% 的像素、其中 ' + fogPx.lighter + '% 變亮）', fogPx.frac >= 4 && fogPx.lighter >= 70, fogPx);
  const dn = [];
  for (const a of ['chakou', 'luzhang', 'qingwu']) for (const hr of [10, 22]) { await at(pg, a, hr, 'clear', 1); await pg.waitForTimeout(50); dn.push(await pg.evaluate(([a, hr]) => { const s = window.SHL_LOCAL3D.state(), k = window.SHL_LOCAL3D._kit.state(); return { a, hr, phase: s.mood[0], groups: Object.keys(k.groups).sort().join(','), people: k.people }; }, [a, hr])); }
  const g = (a, hr) => dn.find((q) => q.a === a && q.hr === hr);
  check('日夜：白天岔口有藥農、老婦、坡上的人；夜裡只剩攤主', /farmer/.test(g('chakou', 10).groups) && /shrine/.test(g('chakou', 10).groups) && /slope/.test(g('chakou', 10).groups) && g('chakou', 22).groups === 'stall', dn.slice(0, 2));
  check('日夜：白天路障有頭目、橫木旁兩人、數錢的藥農、放哨的；夜裡只剩火邊三人', /boss/.test(g('luzhang', 10).groups) && /toll/.test(g('luzhang', 10).groups) && /watch/.test(g('luzhang', 10).groups) && g('luzhang', 22).groups === 'fire' && g('luzhang', 22).people === 3, dn.slice(2, 4));
  check('日夜：白天藥林有洗藥、編簍、採葉、秤草的人；夜裡一人守夜', ['wash', 'weave', 'pick', 'weigh'].every((k) => g('qingwu', 10).groups.includes(k)) && g('qingwu', 22).groups === 'watch', dn.slice(4));

  // ===== 9. 出事時（只讀狀態、只影響畫面） =====
  const ev = (code) => pg.evaluate(code);
  await at(pg, 'chakou', 10, 'clear', 1);
  const day = await ev(() => window.SHL.dayOf(window.SHL.state.t));
  await ev(`(() => { window.SHL_DARK.X(true).gangUntil = ${day} + 3; window.SHL._k.emit(); })()`);
  const gang = await ev(() => window.SHL_LOCAL3D._kit.state().groups);
  await at(pg, 'luzhang', 10, 'clear', 1); const gangL = await ev(() => ({ g: window.SHL_LOCAL3D._kit.state().groups, t: window.SHL_LOCAL3D._kit.state().timed.length }));
  await ev(() => { window.SHL_DARK.X(true).gangUntil = -1; });
  check('斷路幫搶地盤：岔口坡上多兩個拿刀的、路障多兩個人與一道橫木', gang.gang === 2 && gangL.g.gang === 2, { gang, gangL });
  await ev(() => { window.SHL.state.world.region.B = 60; }); await at(pg, 'chakou', 10, 'clear', 1);
  const hiB = await ev(() => window.SHL_LOCAL3D._kit.state().groups); await ev(() => { window.SHL.state.world.region.B = 0; });
  check('匪勢高（≥50）：岔口路上沒有行人', !hiB.farmer && hiB.stall, hiB);
  await ev(() => { window.SHL.state.world.region.crew = 0; }); await at(pg, 'luzhang', 10, 'clear', 1);
  const crew0 = await ev(() => { const X = window.SHL_LOCAL3D._x, W = X.cur().W, A = W.A, vis = (W.timed || []).map((B, i) => B.visible ? A.timed[i][0] : null).filter(Boolean); return { people: window.SHL_LOCAL3D._kit.state().people, vis, shut: !!(W.shut && W.shut.luzhang_0), ring: !!window.SHL_LOCAL3D._hit.probe('obj:shedgate') && window.SHL_LOCAL3D._hit.probe('obj:shedgate').ring }; });
  await at(pg, 'heitan', 10, 'clear', 1); const crew0c = await ev(() => ({ goods: window.SHL_LOCAL3D._x.cur().W.timed[0].visible, g: window.SHL_LOCAL3D._kit.state().groups }));
  if (WANT_SHOTS) { await at(pg, 'luzhang', 10, 'clear', 1); fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, 'devart3j-23-luzhang-razed.jpg'), type: 'jpeg', quality: 78 }); }
  await ev(() => { window.SHL.state.world.region.crew = 1; });
  check('據點被端（人手 0）：路障一個人都沒有、橫木倒在路邊、旗扯下、守路棚門板上著（沒有亮環）；黑攤只剩空布', crew0.people === 0 && crew0.vis.includes('!up') && crew0.vis.includes('!crew') && !crew0.vis.includes('up') && crew0.shut && !crew0.ring && !crew0c.goods && !crew0c.g.stall, { crew0, crew0c });
  await ev(() => { window.SHL_QQ.X().razeUntil = window.SHL.dayOf(window.SHL.state.t) + 2; }); await at(pg, 'luzhang', 10, 'clear', 1);
  const razed = await ev(() => { const W = window.SHL_LOCAL3D._x.cur().W; return { vis: W.timed.map((B, i) => B.visible ? W.A.timed[i][0] : null).filter(Boolean), people: window.SHL_LOCAL3D._kit.state().people }; });
  await ev(() => { window.SHL_QQ.X().razeUntil = -1; });
  check('路障被拆（拆了不收的那幾天）：橫木倒在路邊、旗還在、人還在', razed.vis.includes('!up') && razed.vis.includes('crew') && razed.people > 0, razed);
  await ev(() => { const S = window.SHL.state; S.quests.push({ id: 'tq3j', kind: 'qq_herb', status: 'active', town: 'huiyao', title: 't' }); }); await at(pg, 'qingwu', 10, 'clear', 1);
  const ext = await ev(() => window.SHL_LOCAL3D._kit.state().groups); await ev(() => { const S = window.SHL.state; S.quests = S.quests.filter((q) => q.id !== 'tq3j'); });
  const pl = await ev(() => { const E = window.SHL_EVT, l0 = E.live; E.live = () => [{ key: 'plague' }]; window.SHL._k.emit(); const W = window.SHL_LOCAL3D._x.cur().W, on = W.timed[0].visible; E.live = l0; window.SHL._k.emit(); return { on, off: W.timed[0].visible }; });
  check('藥農被勒索：棚前站兩個生面孔；時疫：棚門口掛艾草（平時沒有）', ext.extort === 2 && pl.on && !pl.off, { ext, pl });

  // ===== 10. 已做三處不變（地面仍是平面、沒有水、樹林、霧） =====
  const same = [];
  for (const id of ['huiyao', 'chishi', 'duyin', 'houxiang']) { await at(pg, id, 10, 'clear', 1); await pg.waitForTimeout(60); same.push(await pg.evaluate((id) => { const W = window.SHL_LOCAL3D._x.cur().W; return { id, hy: !!W.hy, verts: W.ground.geometry.attributes.position.count, water: (W.waters || []).length, fog: (W.fogs || []).length, trees: (W.trees || []).length }; }, id)); }
  check('灰窯鎮、赤石廢礦、渡陰關主街與後巷：地面仍是原本那張平面（4 個頂點）、沒有水、樹林、霧', same.every((q) => !q.hy && q.verts === 4 && !q.water && !q.fog && !q.trees), same);

  // ===== 11. 截圖 =====
  if (WANT_SHOTS) {
    fs.mkdirSync(SHOTS, { recursive: true });
    const S = [['01-chakou-day', 'chakou', 10], ['02-chakou-dusk', 'chakou', 18.5], ['03-chakou-night', 'chakou', 22], ['07-luzhang-day', 'luzhang', 10], ['08-luzhang-night', 'luzhang', 22],
      ['12-qingwu-day', 'qingwu', 10], ['13-qingwu-dusk', 'qingwu', 18.5], ['14-qingwu-night', 'qingwu', 22], ['18-yj12-slope', 'yj12', 10], ['19-heitan-hollow', 'heitan', 10], ['20-yj15-shed', 'yj15', 10], ['21-qingwu-rain', 'qingwu', 10, 'rain']];
    for (const [n, id, hr, wx] of S) { await at(pg, id, hr, wx || 'clear', 1); await pg.waitForTimeout(150); await shot('devart3j-' + n, pg); }
    // 近看（名牌與點擊框藏起來）：三件正在發生的事、水、坡、樹林、霧
    const look = async (n, id, hr, x, z, w) => { await at(pg, id, hr, 'clear', 1); await pg.waitForTimeout(100); await pg.evaluate(([x, z, w]) => window.SHL_LOCAL3D._kit.look(x, z, w), [x, z, w]); await pg.waitForTimeout(80); await shot('devart3j-' + n, pg); await pg.evaluate(() => window.SHL_LOCAL3D._kit.look()); };
    await look('04-chakou-farmer-and-stall', 'chakou', 10, -5.6, 1.4, 11);
    await look('05-chakou-shrine-offering', 'chakou', 10, -1.6, -3.0, 7);
    await look('06-chakou-slope-watchers', 'chakou', 10, -9.0, 2.0, 8);
    await look('09-luzhang-barrier-toll', 'luzhang', 10, -2.6, 0.6, 9);
    await look('10-luzhang-boss-shed', 'luzhang', 10, 2.8, -0.6, 9);
    await look('11-luzhang-lookout-slope', 'luzhang', 10, -6.0, -3.2, 9);
    await look('15-qingwu-wash-and-weigh', 'qingwu', 10, -7.4, 1.2, 9);
    await look('16-qingwu-water-closeup', 'qingwu', 10, -4.2, -1.0, 7);
    await look('17-qingwu-forest-fog', 'qingwu', 10, 6.0, -4.0, 12);
    await look('22-chakou-stream-reeds', 'chakou', 10, 9.6, 2.0, 9);
    // 可互動物件的靜止畫面（滑鼠停在一個物件上）
    for (const [n, id, tid] of [['24-chakou-interact', 'chakou', 'o3-fire'], ['25-luzhang-interact', 'luzhang', 'o3-barrier'], ['26-qingwu-interact', 'qingwu', 'gpt-h1']]) {
      await at(pg, id, 10, 'clear', 1); await pg.waitForTimeout(80);
      const c = await pg.evaluate((t) => { const e = document.querySelector('[data-testid="' + t + '"]'), r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, tid); await pg.mouse.move(c[0], c[1]); await pg.waitForTimeout(120); await shot('devart3j-' + n, pg); await pg.mouse.move(1270, 715);
    }
  }

  // ===== 12. 效能（每幀計時：中位數 ≤50ms、>100ms ≤5%；新場景不比灰窯鎮慢） =====
  const pf = await ctx.newPage(); watch(pf);
  await open(pf, root + '&art=3');
  const perf = {};
  for (const id of ['huiyao', 'chakou', 'luzhang', 'qingwu']) { await at(pf, id, 10, 'clear', 1); await pf.waitForTimeout(400); perf[id] = frameOk(await frames(pf, 2500)); }
  ['chakou', 'luzhang', 'qingwu'].forEach((id) => check('效能：' + id + ' ' + frameTxt(perf[id]) + '（灰窯鎮 ' + perf.huiyao.med + 'ms）', perf[id].ok && perf[id].med <= Math.max(perf.huiyao.med * 1.2, perf.huiyao.med + 4), perf[id]));
  if (WANT_SHOTS) {   // 跟最像的另一處並排：岔口對赤石廢礦、路障對灰窯鎮外的稅卡、藥林對岔口（同一個時辰）
    for (const [n, a, b] of [['27-compare-chakou-chishi', 'chakou', 'chishi'], ['28-compare-luzhang-gd11', 'luzhang', 'gd11'], ['29-compare-qingwu-chakou', 'qingwu', 'chakou']]) {
      const cl = { x: 253, y: 7, width: 795, height: 480 }, A = [], B = [];
      await at(pf, a, 10, 'clear', 1); await pf.waitForTimeout(300); A.push(await pf.screenshot({ type: 'png', clip: cl }));
      await at(pf, b, 10, 'clear', 1); await pf.waitForTimeout(300); B.push(await pf.screenshot({ type: 'png', clip: cl }));
      const cmp = await ctx.newPage(); await cmp.setViewportSize({ width: 1280, height: 720 });
      await cmp.setContent('<body style="margin:0;background:#111;display:flex;gap:8px;align-items:center;justify-content:center;height:720px"><img style="width:632px" src="data:image/png;base64,' + A[0].toString('base64') + '"><img style="width:632px" src="data:image/png;base64,' + B[0].toString('base64') + '"></body>');
      await cmp.waitForTimeout(200); await shot('devart3j-' + n, cmp); await cmp.close();
    }
  }
  await pf.close();

  check('console 0 error', consoleErrors.length === 0, consoleErrors.slice(0, 5));
  await pg.close(); await browser.close(); srv.close();
  const n = results.filter((r) => r.ok).length;
  console.log('\n結果：' + n + '/' + results.length + ' PASS');
  process.exit(n === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
