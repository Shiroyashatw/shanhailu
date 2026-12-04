/* 《山海錄》DEV-ART3-e：立體場景——鎮民作息接上場景（Node + Playwright，headless Chromium；全部帶 ?art=3，除了對照組）。
 * 用法：node tests/e2e-devart3e.js [--shots]
 *   --shots  另存給製作人看的截圖（1280×720、JPEG、每張 ≤300KB）至 docs/evidence/shots-devart3e-1201/
 * 涵蓋：預設不帶 art=3 照舊；街上有名字的人＝不帶 art=3 時 sceneStreet 列出來的（同一個種子、幾個時辰逐一比對；每個都畫出來、點得到）；
 *   時間往前跳：進店的走到門口消失（沒有點擊框）、出來的從門口出現走到站位（點擊框跟著走、點到的是他）、離鎮的走出牌樓；門動一下；
 *   一次最多演 3 個、約 1–2 秒、不擋操作；fx=0 與「趕路演出：不演」直接到位；站得近的兩人冒話泡；
 *   路人有行程（停留、進店再出來，各至少一次）、同時在畫面上 ≤ 上限、進店的不算；走動中的路人點擊框對得上；夜裡、下雨人數變少；效能每幀 ≤50ms；console 0 error。 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { frameOk, frameTxt } = require('./lib-frames');   // DEV-ART3-f：每幀計時統一量法（中位數 ≤50ms、>100ms 的幀 ≤5%）

const ROOT = path.resolve(__dirname, '..');
const SHOTS = path.join(ROOT, 'docs/evidence/shots-devart3e-1201');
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
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
async function s3Ready(page) { for (let i = 0; i < 300; i++) { const s = await page.evaluate(() => window.SHL_STAGE3D.status()); if (s !== 'loading') return s; await page.waitForTimeout(40); } return 'timeout'; }
// 把時間設到某天某時（day＝第幾天，從 1 起）；wx＝天候
const at = (page, id, hour, wx, day) => page.evaluate(([id, hour, wx, day]) => { const G = window.SHL, S = G.state; if (hour !== undefined) S.t = ((day || Math.floor(S.t / 1440) + 1) - 1) * 1440 + Math.round(hour * 60); window.SHL_TIME._force(wx ? { wx } : {}); S.loc = id; S.townTab = null; S.street = null; S.overlay = null; S.scene = window.SHL_DATA.PLACES[id] ? 'town' : 'wild'; G._k.emit(); }, [id, hour, wx, day]);
async function open(page, url) {
  for (let i = 0; i < 3; i++) {
    await page.goto(url); await page.waitForSelector('[data-testid=town]'); await s3Ready(page);
    if (!/art=3/.test(url)) return;
    await at(page, 'huiyao', 10, undefined, 1); await page.waitForTimeout(150);
    if (await page.evaluate(() => window.SHL_STAGE3D.status() === 'ready' && window.SHL_LOCAL3D.on())) return;
    console.log('      （立體場景退回了：' + await page.evaluate(() => window.SHL_STAGE3D.why()) + '，重開）');
  }
}
// redoA1-6：灰窯說書人拿掉了。這一套驗「進店／出店／兩人說話」原本靠他的作息（白天、黃昏在街上，清晨、夜裡回客棧）與站位（鎮心西邊、井旁）；
//   改由測試頁把鐵鋪掌櫃石敢（np_shigan）照同一套規則放上灰窯街頭當替身（只改測試頁裡的資料表，不改遊戲檔）。
const STAND = 'np_shigan';
const standIn = (page) => page.evaluate((id) => {
  const D = window.SHL_DATA, P = D.PLACES.huiyao, SP = window.SHL_SCENES.spots[P.plan];
  if (!P.street.includes(id)) P.street.push(id); while (SP.length < P.street.length) SP.push([400, 300]);
  D.SEASON.STREET[id] = { away: [{ phase: ['dawn', 'night'] }] };
  const A = window.SHL_STAGE3D_DATA && window.SHL_STAGE3D_DATA.AREA && window.SHL_STAGE3D_DATA.AREA.huiyao;
  if (A) { A.stations.standin = [[-2.7, 0.6]]; A.roles[id] = 'standin'; }
  if (window.SHL_FOLK && window.SHL_FOLK.data.huiyao) window.SHL_FOLK.data.huiyao.home[id] = 'hy_inn';
  window.SHL._k.emit();
}, STAND);
const streetIds = (page) => page.evaluate(() => Array.from(document.querySelectorAll('[data-testid=town] .fig[data-a=street]')).map((e) => e.dataset.v));
const frames = (page, ms) => page.evaluate((ms) => new Promise((res) => { const fr = []; let last = performance.now(); const t0 = last; const f = (t) => { fr.push(t - last); last = t; if (t - t0 > ms) return res(fr.slice(3)); requestAnimationFrame(f); }; requestAnimationFrame(f); }), ms);
const folk = (page) => page.evaluate(() => window.SHL_FOLK.state());
// 有名字的人：DOM 框的中心點得到自己、3D 立牌看得到、框對著立牌（投影）
const npcCheck = (page) => page.evaluate(() => {
  const X = window.SHL_LOCAL3D._x, W = X.cur().W, el = document.querySelector('[data-testid=town]'), er = el.getBoundingClientRect(), out = [];
  el.querySelectorAll('.fig[data-a=street]').forEach((e) => {
    const r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2), m = e._m3, h = m && X.hitOf(X.figRectAt(W, m.position.x, m.position.z));
    out.push({ id: e.dataset.v, hit: !!t && (t === e || e.contains(t)), vis: !!(m && m.visible), d: h ? Math.round(Math.hypot(r.left - er.left - h.x, r.top - er.top - h.y)) : 99, x: m && Math.round(m.position.x * 100) / 100, z: m && Math.round(m.position.z * 100) / 100 });
  });
  return { list: out, vis3d: W.npcs.filter((m) => m.visible).length, ghosts: (W.fkFigs || []).filter((m) => m.visible).length };
});
// 路人：畫面上的（3D 看得到）和 DOM 顯示的一致、框對著立牌
const walkCheck = (page) => page.evaluate(() => {
  const X = window.SHL_LOCAL3D._x, W = X.cur().W, el = document.querySelector('[data-testid=town]'), er = el.getBoundingClientRect(), dom = Array.from(el.querySelectorAll('.walker'));
  let bad = 0, n = 0; dom.forEach((e) => { const m = e._w3; if (!m) return; if ((e.style.display !== 'none') !== m.visible) bad++; if (!m.visible) return; n++; const r = e.getBoundingClientRect(), h = X.hitOf(X.figRectAt(W, m.position.x, m.position.z)); if (Math.hypot(r.left - er.left - h.x, r.top - er.top - h.y) > 3) bad++; });
  const st = window.SHL_FOLK.state(); return { n, bad, cap: st.cap, dom: dom.length };
});

(async () => {
  const srv = await serve();
  const root = 'http://127.0.0.1:' + srv.address().port + '/index.html?seed=' + SEED + '&fresh=1&origin=drifter';
  const browser = await chromium.launch();
  const consoleErrors = [];
  const watch = (page) => { page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); }); page.on('pageerror', (e) => consoleErrors.push('pageerror: ' + e.message)); };
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });

  // ===== 1. 對照組（不帶 art=3）：照舊；記下各時辰街上的人 =====
  const HOURS = [[1, 6], [1, 10], [1, 18], [1, 22], [2, 7.5], [31, 12], [95, 13]];   // [第幾天, 幾點]：清晨、白天、黃昏、夜裡、隔天早上、夏天、冬天
  const p0 = await ctx.newPage(); watch(p0);
  await p0.goto(root + '&walk=0&fx=0'); await p0.waitForSelector('[data-testid=town]'); await standIn(p0);
  const base = [];
  for (const [d, h] of HOURS) { await at(p0, 'huiyao', h, undefined, d); base.push(await streetIds(p0)); }
  check('預設不帶 art=3：沒有立體場景、沒有鎮民演出（SHL_FOLK.state() 是 null）', await p0.evaluate(() => typeof window.THREE === 'undefined' && !document.querySelector('[data-testid=stage3d]') && window.SHL_FOLK.state() === null));
  await p0.close();

  // ===== 2. 街上的人跟規則一致 =====
  const pg = await ctx.newPage(); watch(pg);
  await open(pg, root + '&art=3&walk=0&fx=0'); await standIn(pg);
  const same = [], drawn = [];
  for (let i = 0; i < HOURS.length; i++) {
    const [d, h] = HOURS[i]; await at(pg, 'huiyao', h, undefined, d); await pg.waitForTimeout(60);
    const ids = await streetIds(pg), nc = await npcCheck(pg);
    same.push([d + '日' + h + '時', base[i].slice().sort().join(','), ids.slice().sort().join(',')]);   // 立體場景照前後重排了 DOM（前面的疊在上面），比人不比順序
    drawn.push(nc.list.length === ids.length && nc.vis3d === ids.length && nc.ghosts === 0 && nc.list.every((q) => q.hit && q.vis && q.d <= 2));
  }
  check('街上有名字的人＝不帶 art=3 時 sceneStreet 列的（同一個種子、' + HOURS.length + ' 個時辰逐一比對）', same.every((q) => q[1] === q[2]) && new Set(same.map((q) => q[1])).size >= 3, same);
  check('每個時辰：街上的人都畫出來（3D 立牌數＝DOM 數、沒有多的）、框對著立牌、中心點得到自己', drawn.every(Boolean), drawn);
  // fx=0：時間往前跳直接到位、不演
  await at(pg, 'huiyao', 17.5, undefined, 1); await pg.waitForTimeout(60);
  await at(pg, 'huiyao', 20.5, undefined, 1); await pg.waitForTimeout(60);
  const f0 = await folk(pg), n0 = await npcCheck(pg);
  check('fx=0：17:30 → 20:30 直接到位（沒有演出、沒有多的立牌，街上 ' + n0.list.map((q) => q.id).join('、') + '）', f0.acts.length === 0 && n0.ghosts === 0 && n0.vis3d === n0.list.length, { acts: f0.acts, n0 });
  await at(pg, 'huiyao', 17.5, undefined, 2); await pg.waitForTimeout(60);
  const f0b = await folk(pg);
  check('fx=0：只畫靜態一幀，站得近的兩人（井邊的老礦工與替身石敢）照樣冒話泡（' + f0b.bubbles + '）', f0b.bubbles >= 1, f0b.bubbles);
  await pg.close();

  // ===== 3. 會動的：進出的演出 =====
  const pa = await ctx.newPage(); watch(pa);
  await open(pa, root + '&art=3&walk=0'); await standIn(pa);
  await at(pa, 'huiyao', 17.5, undefined, 1); await pa.waitForTimeout(2500);
  const before = await streetIds(pa);
  await at(pa, 'huiyao', 20.5, undefined, 1);
  const tIn = Date.now(), after = await streetIds(pa), track = [];
  for (let i = 0; i < 14; i++) { track.push(await folk(pa)); await pa.waitForTimeout(150); }
  const ins = track[0].acts.filter((a) => a.k === 'in');
  const story = (s) => s.acts.find((a) => a.id === STAND);
  const sd = track.map((s) => story(s)).filter(Boolean).map((a) => [a.u, Math.hypot(a.x - a.to[0], a.z - a.to[1])]);
  check('17:30 → 20:30：替身石敢進客棧、老礦工出牌樓（' + before.join('、') + ' → ' + after.join('、') + '），演 ' + ins.map((a) => a.id + '→' + a.door).join('、'), ins.some((a) => a.id === STAND && a.door === 'hy_inn') && ins.some((a) => a.id === 'np_miner' && a.door === 'out') && !after.includes(STAND), track[0].acts);
  check('進店的人沿街走到客棧門口（離門 ' + sd.map((d) => d[1].toFixed(1)).join('→') + '），到了就消失', sd.length > 4 && sd[sd.length - 1][1] < 0.05 && sd.every((d, i) => i === 0 || d[0] >= sd[i - 1][0]) && sd[0][1] > 3 && !story(track[track.length - 1]).vis, sd);
  check('進店的人沒有點擊框（DOM 裡沒有 npc-' + STAND + '），規則說他不在街上就點不到', await pa.evaluate((id) => !document.querySelector('[data-testid=npc-' + id + ']'), STAND));
  check('客棧的門動了一下（有人進門時）', track.some((s) => s.doors.includes('hy_inn')), track.map((s) => s.doors.join('|')));
  const doneAt = track.findIndex((s) => s.acts.every((a) => a.done));
  check('整段約 1–2 秒（' + (doneAt * 150) + 'ms 前後全部到位）', doneAt > 0 && doneAt * 150 <= 2300 && doneAt * 150 >= 900, doneAt);
  void tIn;
  // 出來：隔天清晨（老礦工從牌樓進來）、再到 8:30（替身石敢從客棧出來；老礦工下礦）
  await at(pa, 'huiyao', 5.5, undefined, 2); await pa.waitForTimeout(2300);
  await at(pa, 'huiyao', 8.5, undefined, 2);
  const outs = [], dom = [];
  for (let i = 0; i < 24; i++) { const s = await folk(pa), c = await npcCheck(pa); outs.push(s); dom.push(c.list.find((q) => q.id === STAND)); await pa.waitForTimeout(110); }   // 合併 DEV-UI2-c 時由 16 改 24：這段路要走滿約 2 秒，16 次取樣（約 1.8 秒）剛好差一點看不到他到位；「整段約 1–2 秒」另有斷言
  const so = outs[0].acts.find((a) => a.id === STAND && a.k === 'out');
  check('5:30 → 8:30：替身石敢從客棧門口出來（起點 ' + (so && so.from.join(',')) + '）、走到站位', so && so.door === 'hy_inn' && Math.hypot(so.from[0] - 7.2, so.from[1] + 4.75) < 0.05 && outs.some((s) => { const a = s.acts.find((q) => q.id === STAND); return a && a.done; }), outs[0].acts);
  const mv = dom.filter((q) => q && q.x !== null), moved = new Set(mv.map((q) => q.x + ',' + q.z)).size;
  check('走出來的人點擊框跟著走（' + moved + ' 個不同位置，框對著立牌 ≤2px、中心點得到他）', moved >= 3 && mv.every((q) => q.d <= 2 && q.hit), mv);
  // 走動中點他：點到的是他
  await at(pa, 'huiyao', 20.5, undefined, 2); await pa.waitForTimeout(2300);
  await at(pa, 'huiyao', 8.5, undefined, 3); await pa.waitForTimeout(500);
  const mid = await pa.evaluate((STAND) => { const e = document.querySelector('[data-testid=npc-' + STAND + ']'), r = e.getBoundingClientRect(), a = window.SHL_FOLK.state().acts.find((q) => q.id === STAND); return { x: r.left + r.width / 2, y: r.top + r.height / 2, moving: !!a && !a.done }; }, STAND);
  await pa.mouse.click(mid.x, mid.y); await pa.click('[data-testid=o3m-more]');   // DEV-UI2-c：點人先彈小選單（跟著他），選「更多…」才走過去開對話
  for (let i = 0; i < 60 && await pa.evaluate(() => window.SHL_LOCAL3D.walking()); i++) await pa.waitForTimeout(50);   // 會動時主角先走過去再說話（ui_local3d_hit.js）
  check('走動中點替身石敢：點到的就是他（跟他說話；演出不擋操作）', mid.moving && await pa.evaluate((id) => window.SHL.state.street === id, STAND), mid);
  await pa.evaluate(() => { window.SHL.state.street = null; window.SHL._k.emit(); });
  // 不演：選單「趕路演出：不演」直接到位
  await pa.evaluate(() => window.SHL_TRIP._t.setMode('off'));
  await at(pa, 'huiyao', 20.5, undefined, 3); await pa.waitForTimeout(80);
  const off = await folk(pa), noff = await npcCheck(pa);
  check('「趕路演出：不演」：時間往前跳直接到位（沒有演出、沒有多的立牌）', off.acts.length === 0 && noff.ghosts === 0, off.acts);
  await pa.evaluate(() => window.SHL_TRIP._t.setMode('full'));
  // 一次最多演 3 個：街上多放幾個掌櫃，跳到他們全不在
  const many = await pa.evaluate(() => {
    const P = window.SHL_DATA.PLACES.huiyao, keep = P.street.slice(), SP = window.SHL_SCENES.spots[P.plan], sp0 = SP.length, G = window.SHL;
    ['np_qian', 'np_liu', 'np_baizhu', 'np_shigan', 'np_yabo'].forEach((q) => window.SHL_DATA.NPCS[q] && !P.street.includes(q) && P.street.push(q)); while (SP.length < P.street.length) SP.push([400, 300]);
    G.state.t += 30; G._k.emit(); const n1 = document.querySelectorAll('[data-testid=town] .fig[data-a=street]').length;
    P.street.length = 0; keep.forEach((q) => P.street.push(q)); SP.length = sp0; G.state.t += 30; G._k.emit();
    const s = window.SHL_FOLK.state(); return { n1, n2: document.querySelectorAll('[data-testid=town] .fig[data-a=street]').length, acts: s.acts.length, ghosts: window.SHL_LOCAL3D._x.cur().W.fkFigs.filter((m) => m.visible).length };
  });
  check('一次最多演 3 個（' + many.n1 + ' 人 → ' + many.n2 + ' 人，演 ' + many.acts + ' 個，其餘直接到位）', many.n1 - many.n2 > 3 && many.acts === 3 && many.ghosts <= 3, many);
  await pa.waitForTimeout(2200);

  // ===== 4. 站著的人：兩人說話 =====
  await at(pa, 'huiyao', 17.5, undefined, 4); await pa.waitForTimeout(2600);
  const bubs = []; for (let i = 0; i < 12; i++) { bubs.push((await folk(pa)).bubbles); await pa.waitForTimeout(250); }
  check('黃昏井邊：老礦工與替身石敢站得近，頭上輪流冒話泡（有冒有停：' + bubs.join('') + '）', bubs.some((b) => b > 0) && bubs.some((b) => b === 0), bubs);
  await pa.close();

  // ===== 5. 路人：行程、上限、天候與時辰 =====
  const pw = await ctx.newPage(); watch(pw);
  await open(pw, root + '&art=3');
  await at(pw, 'huiyao', 10, undefined, 1); await pw.waitForTimeout(400);
  await pw.evaluate(() => { const s = window.SHL_FOLK.stats; s.stop = s.into = s.outof = 0; window.SHL_FOLK.speed(6); });
  const samp = [];
  for (let i = 0; i < 24; i++) { samp.push(await walkCheck(pw)); await pw.waitForTimeout(250); }
  const stats = await pw.evaluate(() => Object.assign({}, window.SHL_FOLK.stats)), wst = await folk(pw);
  check('路人有行程：一段時間內有停留（' + stats.stop + '）、進店（' + stats.into + '）、從店門出來（' + stats.outof + '）', stats.stop >= 1 && stats.into >= 1 && stats.outof >= 1, stats);
  check('路人種類：巡邏、可點的孩子之外有行商／挑夫／買東西的／老人（' + wst.walkers.map((w) => w.kind).join('、') + '）', wst.walkers.some((w) => w.kind === 'patrol') && wst.walkers.some((w) => ['trader', 'porter', 'shopper', 'elder', 'errand'].includes(w.kind)), wst.walkers);
  const mx = Math.max(...samp.map((s) => s.n));
  check('同時在畫面上的路人 ≤ 上限（最多 ' + mx + '、上限 ' + samp[0].cap + '；DOM ' + samp[0].dom + ' 個，進店／還沒進鎮的不畫、框也收起來）', samp.every((s) => s.n <= s.cap) && samp[0].cap === 6 && samp.every((s) => s.bad === 0), samp.map((s) => s.n + '/' + s.bad));
  check('走動中的路人點擊框跟著走（每次取樣框都對著立牌 ≤3px）', samp.every((s) => s.bad === 0) && samp.some((s) => s.n >= 2), samp.map((s) => s.bad));
  const kidOk = await pw.evaluate(() => Array.from(document.querySelectorAll('[data-testid=town] .walker.kid')).every((e) => e.style.display !== 'none'));
  check('可點的孩子一直在畫面上（在鎮心空地跑）', kidOk && wst.walkers.filter((w) => w.kind === 'kid').every((w) => w.vis), wst.walkers.filter((w) => w.kind === 'kid'));
  const inShop = wst.walkers.filter((w) => w.leg === 'in');
  check('進了店的路人不在畫面上、也不佔名額', inShop.every((w) => !w.vis && !w.shown) && wst.on === wst.walkers.filter((w) => w.vis && !['patrol', 'kid'].includes(w.kind)).length, wst);
  const avg = async (h, wx) => { await at(pw, 'huiyao', h, wx, 2); await pw.waitForTimeout(300); let s = 0; const caps = []; for (let i = 0; i < 12; i++) { const c = await walkCheck(pw); s += c.n; caps.push(c.cap); await pw.waitForTimeout(200); } return { avg: s / 12, cap: caps[0], ok: caps.every((c, i) => i === 0 || c === caps[0]) }; };
  const day = await avg(11, 'clear'), rain = await avg(11, 'downpour'), night = await avg(22, 'clear'), dawn = await avg(5.5, 'clear'), morn = await avg(7.5, 'clear');
  check('夜裡人少：上限 ' + day.cap + ' → ' + night.cap + '，平均在畫面上 ' + day.avg.toFixed(1) + ' → ' + night.avg.toFixed(1), night.cap < day.cap && night.avg < day.avg, { day, night });
  check('下大雨人少：上限 ' + day.cap + ' → ' + rain.cap + '，平均 ' + day.avg.toFixed(1) + ' → ' + rain.avg.toFixed(1), rain.cap < day.cap && rain.avg < day.avg, { day, rain });
  check('清晨慢慢多起來：5:30 上限 ' + dawn.cap + ' → 7:30 ' + morn.cap + ' → 白天 ' + day.cap, dawn.cap < morn.cap && morn.cap <= day.cap, { dawn, morn });
  await pw.evaluate(() => window.SHL_FOLK.speed(1));

  // ===== 6. 效能 =====
  await at(pw, 'huiyao', 10, undefined, 3); await pw.waitForTimeout(600);
  let idle = await frames(pw, 1500);
  if (!frameOk(idle).ok) { await pw.waitForTimeout(1500); idle = await frames(pw, 1500); }
  const fI = frameOk(idle); check('閒置（路人在走、在停、進店）：每幀中位數 ≤50ms、>100ms 的幀 ≤5%（' + frameTxt(fI) + '）', fI.ok, idle.filter((x) => x > 50).map(Math.round));
  const perf = async () => { await at(pw, 'huiyao', 17.5, undefined, 4); await pw.waitForTimeout(2300); await at(pw, 'huiyao', 20.5, undefined, 4); return frames(pw, 1800); };
  let an = await perf();
  if (!frameOk(an).ok) { await pw.waitForTimeout(1500); an = await perf(); }
  const fA = frameOk(an); check('有人進出店門時：每幀中位數 ≤50ms、>100ms 的幀 ≤5%（' + frameTxt(fA) + '）', fA.ok, an.filter((x) => x > 50).map(Math.round));
  await pw.close();

  // ===== 7. 截圖 =====
  if (WANT_SHOTS) {
    fs.mkdirSync(SHOTS, { recursive: true });
    const sc = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    const save = (f, buf) => { fs.writeFileSync(path.join(SHOTS, f), buf); const kb = Math.round(buf.length / 1024); check('截圖 ' + f + '（' + kb + 'KB ≤ 300KB）', kb <= 300); return buf; };
    const p = await sc.newPage(); watch(p);
    await open(p, root + '&art=3'); await standIn(p);
    const shot = async (f) => { await p.mouse.move(1270, 715); return save(f, await p.screenshot({ type: 'jpeg', quality: 80 })); };
    const until = async (fn, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await p.evaluate(fn)) return true; await p.waitForTimeout(60); } return false; };
    // 早上開市：清晨 → 8:00，一批人從各處走向店門
    await at(p, 'huiyao', 5.5, 'clear', 2); await p.waitForTimeout(2300); await at(p, 'huiyao', 8.2, 'clear', 2); await p.waitForTimeout(900); await shot('devart3e-01-morning-open.jpg');
    // 有人正走進店門（路人）
    await p.evaluate(() => window.SHL_FOLK.speed(3));
    await until(() => window.SHL_FOLK.state().walkers.some((w) => w.vis && w.leg === 'walk' && w.nx === 'in'), 30000); await p.evaluate(() => window.SHL_FOLK.speed(1)); await p.waitForTimeout(250); await shot('devart3e-02-walk-into-shop.jpg');
    // 有人從店裡出來（替身石敢從客棧出來）
    await at(p, 'huiyao', 17.5, 'clear', 3); await p.waitForTimeout(2300); await at(p, 'huiyao', 20.5, 'clear', 3); await p.waitForTimeout(2300);
    await at(p, 'huiyao', 8.5, 'clear', 4); await p.waitForTimeout(700); await shot('devart3e-03-out-of-inn.jpg');
    // 兩人在井邊說話（黃昏：老礦工與替身石敢）
    await at(p, 'huiyao', 17.5, 'clear', 4); await p.waitForTimeout(2300);
    await until(() => window.SHL_FOLK.state().bubbles > 0, 5000); await shot('devart3e-04-well-talk.jpg');
    // 行商從牌樓進來
    await at(p, 'huiyao', 11, 'clear', 5); await p.waitForTimeout(300); await p.evaluate(() => window.SHL_FOLK.speed(6));
    await until(() => window.SHL_FOLK.state().walkers.some((w) => w.vis && w.kind === 'trader' && w.first && w.z > 5 && w.z < 8.5), 60000); await p.evaluate(() => window.SHL_FOLK.speed(1)); await shot('devart3e-05-trader-gate.jpg');
    // 夜裡：人少、門內透光（替身石敢進客棧那一下）
    await at(p, 'huiyao', 17.5, 'clear', 6); await p.waitForTimeout(2300); await at(p, 'huiyao', 21, 'clear', 6);
    await until(() => window.SHL_FOLK.state().doors.includes('hy_inn'), 4000); await p.waitForTimeout(450); await shot('devart3e-06-night-door-light.jpg');
    // 下雨
    await at(p, 'huiyao', 11, 'rain', 7); await p.waitForTimeout(1500); await shot('devart3e-07-rain.jpg');
    // 連拍：四格拼一張（行程：進鎮→停→進店→出來）
    await at(p, 'huiyao', 10, 'clear', 8); await p.waitForTimeout(800);
    const cells = []; for (let i = 0; i < 4; i++) { await p.mouse.move(1270, 715); cells.push((await p.screenshot({ type: 'jpeg', quality: 85, clip: { x: 253, y: 7, width: 794, height: 520 } })).toString('base64')); await p.waitForTimeout(3000); }
    const cmp = await sc.newPage();
    await cmp.setContent('<body style="margin:0;background:#16140f"><canvas id="c" width="1280" height="720"></canvas></body>');
    await cmp.evaluate(async (cs) => {
      const load = (s) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/jpeg;base64,' + s; });
      const g = document.getElementById('c').getContext('2d'); g.fillStyle = '#16140f'; g.fillRect(0, 0, 1280, 720);
      for (let i = 0; i < 4; i++) { const im = await load(cs[i]), x = (i % 2) * 642, y = Math.floor(i / 2) * 362; g.drawImage(im, x, y, 638, 358); g.fillStyle = 'rgba(16,14,10,.85)'; g.fillRect(x + 4, y + 318, 74, 34); g.fillStyle = '#d8c9a0'; g.font = '20px sans-serif'; g.fillText((i * 3) + ' 秒', x + 12, y + 342); }
    }, cells);
    save('devart3e-08-sequence.jpg', await cmp.screenshot({ type: 'jpeg', quality: 82 }));
    await sc.close();
  }

  check('console 0 error', consoleErrors.length === 0, consoleErrors.slice(0, 5));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS' + (pass === results.length ? '' : '，' + (results.length - pass) + ' FAIL'));
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
