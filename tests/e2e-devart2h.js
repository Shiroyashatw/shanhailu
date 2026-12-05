/* 《山海錄》DEV-ART2-h：水墨輿圖的亂世調子、地貌再多樣、手寫的地名表（Node + Playwright，headless Chromium）。
 * 用法：node tests/e2e-devart2h.js [--shots]
 *   --shots  另存給製作人看的截圖（1280×720、JPEG、每張 ≤300KB）至 docs/evidence/shots-devart2h-1201/
 *            改前（fd41451）對照：環境變數 SHL_BEFORE 指向改前的檔案（git archive fd41451 解開的資料夾），會另存 cmp-before-*.jpg
 *   SHL_MEASURE=1  只量「遠看的平均墨量」印出來（拿來量改前的基準）
 * 量化目標（水墨模式；全部地點都知道）：
 *   險惡度的場：聚落與官道附近低（灰窯鎮、官道驛站、鎮西城 ≤0.2）、裂口與沼高（酉神裂口、枯骨獸徑、腐骨沼 ≥0.6）；沒開放的大區照設定（中山、大荒 ≥0.85，都比灰窯原高）；
 *     隱藏地點不算進任何一張場、地景與現況的記號也不以它為中心。
 *   三個取樣區（安定：灰窯鎮；中間：赤石廢礦與枯骨獸徑之間；險地：酉神裂口）筆畫分布兩兩 L1 ≥0.3；亂世痕跡的占比 安定＜中間＜險地；
 *   太平筆畫（整齊的田、柳、完好的村、草坡、放牧）占比：險地 ≤3%、險惡度平均 ≥0.6 的屏都 ≤5%；安定處仍 ≥10%（不是一片荒）。
 *   世界現況：匪勢拉高（B=90）岔口一帶多出匪寨與黑煙、拉低（B=10）撤掉；時疫的鎮有拒馬、黑煙、逃荒的人、新墳，結束後撤掉；獸潮有獸跡；紅霧潮有加重的霧帶；
 *     冬天有積雪、樹葉落光；狀態不變時用快取（調色鍵不變、不重畫）。
 *   手寫名字：灰窯原、鎮西的地景全部用手寫表；名字與字頭（前兩字）不重複、不跟地點名與原資料的地名撞；產生器不再出重複字頭、字尾不跟字頭同字。
 *   加嚴 ART2-g：倍率 12 每屏 ≥14 種筆畫、空格 ≤3；田、草、樹叢的變體各 ≥3 種、相鄰的田不同形 ≥85%。
 *   遠看墨色比改前重（看全大陸的平均墨量 ≥ 改前 ×1.08）；效能（lib-frames 中位數量法）；art=0 雜湊不變；console 0 error。 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { chromium } = require('playwright');
const { frameOk, frameTxt } = require('./lib-frames');

const ROOT = process.env.SHL_ROOT ? path.resolve(process.env.SHL_ROOT) : path.resolve(__dirname, '..');
const SHOTS = path.join(ROOT, 'docs/evidence/shots-devart2h-1201');
const WANT_SHOTS = process.argv.includes('--shots');
const SEED = 20261129;
const ART0_HASH = ['6cadfb05ab65c527', 'c13e244cf0f2f1c3', '6410608f1947fb09'];   // UI-D（d5）：腳程列移到圖例鈕右邊；地圖底列加了腳程列「檔名 ×倍率」、行囊表頭改「重量」，基準換成改完的 ?art=0；   // 同 e2e-devart2f／2g
const INK_BEFORE = 58.2;   // 改前（fd41451）看全大陸的平均墨量（SHL_MEASURE=1 SHL_ROOT=<改前> 量的）
const PEACE = { dikes: 1, paddy: 1, fields: 1, willow: 1, meadow: 1, hamlet: 1, herd: 1 };
const BORDER = { fallow: 1, palisade: 1, notice: 1, yizhong: 1 };   // 安定處的「邊地」記號（荒田、柵與望樓、告示、義塚），不算亂世的痕跡
const CHAOSK = { fallow: 1, palisade: 1, notice: 1, yizhong: 1, graves: 1, newgraves: 1, ruin: 1, burnt: 1, deadwood: 1, gallows: 1, shack: 1, banditcamp: 1, campruin: 1, cart: 1, battle: 1, bigbones: 1, dryriver: 1, cracked: 1, scorch: 1, corpsepit: 1, crows: 1, oddrock: 1, fissure: 1, altar: 1, tombfield: 1, statue: 1, dugmound: 1, deadkiln: 1, redband: 1, crack: 1, icecrack: 1, wallruin: 1, fireglow: 1, wreck: 1, bigprint: 1, oddwater: 1, shrineruin: 1, smokeblack: 1, barrier: 1, refugees: 1, beasttrail: 1 };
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
const emit = (page) => page.evaluate(() => window.SHL._k.emit());
async function open(page, url, pre) {
  await page.goto(url);
  await page.waitForSelector('[data-testid=town]');
  if (pre) await page.evaluate(pre);
  await page.evaluate(() => window.SHL.toMap());
  await page.waitForSelector('[data-testid=worldmap]');
  await stReady(page); await idle(page);
}
const KNOW_ALL = '(() => { const D = window.SHL_DATA, S = window.SHL.state; Object.keys(D.NODES).forEach((k) => { S.known[k] = true; }); })()';
// 目前這一屏畫了什麼：8×6 格的留白、筆畫種類分布（同 e2e-devart2g.js）、平均險惡度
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
  let dg = 0, dn = 0;
  for (let b = 0; b < GY; b++) for (let a = 0; a < GX; a++) { const x = V.cx + ((a + 0.5) * cw - 398) / V.z, y = V.cy + ((b + 0.5) * ch - 280) / V.z; if (LD.cls(x, y) !== 0) { dg += LD.danger(x, y); dn++; } if (ink[b * GX + a]) continue; if (LD.cls(x, y) === 0) continue; empty.push([a, b]); }
  const adj = empty.some((p) => empty.some((q) => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) === 1));
  return { V: [Math.round(V.cx), Math.round(V.cy), V.z], empty: empty.length, adj, kinds, nk: Object.keys(kinds).length, dg: dn ? Math.round(dg / dn * 100) / 100 : 0 };
});
const hist = (k) => { const n = Object.values(k).reduce((a, b) => a + b, 0) || 1, o = {}; Object.keys(k).forEach((t) => { const g = t.split(':')[0]; o[g] = (o[g] || 0) + k[t] / n; }); return o; };
const l1 = (a, b) => { const ks = new Set(Object.keys(a).concat(Object.keys(b))); let s = 0; ks.forEach((k) => { s += Math.abs((a[k] || 0) - (b[k] || 0)); }); return Math.round(s * 100) / 100; };
const RUINK = Object.keys(CHAOSK).filter((k) => !BORDER[k]).reduce((o, k) => { o[k] = 1; return o; }, {});
const share = (h, set) => Math.round(Object.keys(h).filter((k) => set[k]).reduce((a, k) => a + h[k], 0) * 1000) / 1000;
// 一屏的平均墨量（0 白紙…255 全黑）：截地圖框的圖，在頁裡畫到 2D 畫布上量
async function inkMean(page) {
  const box = await page.locator('[data-testid=worldmap]').boundingBox(); await page.mouse.move(1270, 715); await page.waitForTimeout(150);
  const b64 = (await page.screenshot({ clip: { x: box.x + 4, y: box.y + 4, width: box.width - 8, height: box.height - 8 }, type: 'png' })).toString('base64');
  return page.evaluate(async (b) => { const im = new Image(); im.src = 'data:image/png;base64,' + b; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += 255 - (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114); return Math.round(s / (d.length / 4) * 10) / 10; }, b64);
}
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
  if (process.env.SHL_MEASURE) {
    const c = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 }); const q = await c.newPage();
    await open(q, root + '&fx=0', KNOW_ALL); await at(q, 10); await q.click('[data-testid=btn-continent]'); await idle(q);
    console.log('INK ' + (await inkMean(q))); await browser.close(); srv.close(); return;
  }
  const consoleErrors = [];
  const watch = (page) => { page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); }); page.on('pageerror', (e) => consoleErrors.push('pageerror: ' + e.message)); };
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const pg = await ctx.newPage(); watch(pg);
  await open(pg, root + '&fx=0', KNOW_ALL); await at(pg, 10);

  // ===== 1. 險惡度的場 =====
  const fd = await pg.evaluate(() => {
    const LD = window.SHL_INKLAND, SI = window.SHL_SITES, D = window.SHL_DATA, WO = window.SHL_WORLD, IG = window.SHL_INKGEO, F = LD.fields();
    const at = (id) => { const p = SI.posOf(id); return Math.round(LD.danger(p[0], p[1]) * 100) / 100; };
    const C = WO.centroids(), reg = (n) => { const o = C.regions.find((r) => r.name === n); const q = IG.xy(o.x, o.y); return Math.round(LD.danger(q[0], q[1]) * 100) / 100; };
    const hidden = Object.keys(D.NODES).filter((id) => D.NODES[id].hidden);
    // 官道邊上比同一帶離路遠的地方低：驛站往北 6 格 vs 往北 30 格
    const y = SI.posOf('yizhan');
    return { low: ['huiyao', 'yizhan', 'zhenxi'].map((id) => [id, at(id)]), high: ['liekou', 'kugu', 'fuzhao'].map((id) => [id, at(id)]), reg: { 中山: reg('中山'), 大荒: reg('大荒'), 灰窯原: reg('灰窯原'), 崑崙丘: reg('崑崙丘') },
      road: [Math.round(LD.danger(y[0], y[1] - 4) * 100) / 100, Math.round(LD.danger(y[0], y[1] - 40) * 100) / 100], hiddenIn: F.src.filter((id) => hidden.includes(id)), hidden };
  });
  check('險惡度：聚落與官道附近低（' + fd.low.map((q) => q.join(' ')).join('、') + '，都 ≤0.2）', fd.low.every((q) => q[1] <= 0.2), fd.low);
  check('險惡度：裂口、獸徑、沼高（' + fd.high.map((q) => q.join(' ')).join('、') + '，都 ≥0.6）', fd.high.every((q) => q[1] >= 0.6), fd.high);
  check('險惡度：沒開放的大區照設定（中山 ' + fd.reg.中山 + '、大荒 ' + fd.reg.大荒 + '、崑崙丘 ' + fd.reg.崑崙丘 + ' ≥0.85，灰窯原中心 ' + fd.reg.灰窯原 + ' 較低）；官道邊 ' + fd.road[0] + ' ＜ 離路遠 ' + fd.road[1], fd.reg.中山 >= 0.85 && fd.reg.大荒 >= 0.85 && fd.reg.崑崙丘 >= 0.85 && fd.reg.灰窯原 < fd.reg.中山 && fd.road[0] < fd.road[1], fd);
  check('隱藏地點（' + fd.hidden.join('、') + '）不算進險惡度、紅霧、塚地的場', fd.hiddenIn.length === 0 && fd.hidden.length >= 2, fd.hiddenIn);

  // ===== 2. 三個取樣區的筆畫分布、太平筆畫占比 =====
  const SAMP = await pg.evaluate(() => { const P = (id) => window.SHL_SITES.posOf(id), a = P('chishi'), b = P('kugu'); return { calm: P('huiyao'), mid: [(a[0] + b[0]) / 2 + 6, (a[1] + b[1]) / 2 - 10], wild: P('liekou') }; });
  const S3 = {};
  for (const k of ['calm', 'mid', 'wild']) { await look(pg, SAMP[k][0], SAMP[k][1], 12); const st = await screenStats(pg); S3[k] = { h: hist(st.kinds), dg: st.dg, nk: st.nk }; }
  const ch3 = { calm: share(S3.calm.h, RUINK), mid: share(S3.mid.h, RUINK), wild: share(S3.wild.h, RUINK) }, pe3 = { calm: share(S3.calm.h, PEACE), mid: share(S3.mid.h, PEACE), wild: share(S3.wild.h, PEACE) };
  const p3 = [['calm', 'mid'], ['calm', 'wild'], ['mid', 'wild']].map((q) => [q[0], q[1], l1(S3[q[0]].h, S3[q[1]].h)]);
  console.log('SAMPLE 平均險惡度 安定 ' + S3.calm.dg + '、中間 ' + S3.mid.dg + '、險地 ' + S3.wild.dg + '｜亂世痕跡 ' + JSON.stringify(ch3) + '｜太平筆畫 ' + JSON.stringify(pe3));
  check('三個取樣區（安定 ' + S3.calm.dg + '／中間 ' + S3.mid.dg + '／險地 ' + S3.wild.dg + '）筆畫分布兩兩 L1 ' + p3.map((q) => q[2]).join('、') + '（≥0.3）', p3.every((q) => q[2] >= 0.3) && S3.calm.dg < S3.mid.dg && S3.mid.dg < S3.wild.dg, p3);
  check('亂世痕跡（不算荒田、柵、告示、義塚這些邊地記號）的占比 安定 ' + ch3.calm + ' ＜ 中間 ' + ch3.mid + ' ＜ 險地 ' + ch3.wild, ch3.calm < ch3.mid && ch3.mid < ch3.wild, ch3);
  check('太平筆畫（整齊的田、柳、完好的村、草坡、放牧）占比：險地 ' + pe3.wild + '（≤0.03）、安定 ' + pe3.calm + '（≥0.1，不是一片荒）', pe3.wild <= 0.03 && pe3.calm >= 0.1, pe3);

  // ===== 3. 加嚴 ART2-g：每個地點一屏（倍率 12）；險惡度高的屏太平筆畫少 =====
  const ids = await pg.evaluate(() => { const D = window.SHL_DATA, SI = window.SHL_SITES; return Object.keys(D.NODES).filter((id) => SI.onMap(id)); });
  const scr = [];
  for (const id of ids) { await lookAt(pg, id, 12); const st = await screenStats(pg); scr.push(Object.assign({ id }, st, { pe: share(hist(st.kinds), PEACE) })); }
  scr.forEach((s) => console.log('SCREEN ' + s.id + '｜險惡度 ' + s.dg + '｜空格 ' + s.empty + '｜筆畫 ' + s.nk + ' 種｜太平筆畫 ' + s.pe + '｜亂世痕跡 ' + share(hist(s.kinds), RUINK)));
  const minK = Math.min(...scr.map((s) => s.nk)), maxE = Math.max(...scr.map((s) => s.empty));
  check('加嚴：倍率 12 的 ' + scr.length + ' 屏，每屏 ≥14 種筆畫（最少 ' + minK + '）、空格 ≤3（最多 ' + maxE + '）、沒有兩格相鄰', minK >= 14 && maxE <= 3 && scr.every((s) => !s.adj), scr.filter((s) => s.nk < 14 || s.empty > 3 || s.adj).map((s) => [s.id, s.nk, s.empty]));
  const hiS = scr.filter((s) => s.dg >= 0.6);
  check('險惡度平均 ≥0.6 的 ' + hiS.length + ' 屏，太平筆畫占比都 ≤5%（最多 ' + Math.max(0, ...hiS.map((s) => s.pe)) + '）', hiS.length >= 4 && hiS.every((s) => s.pe <= 0.05), hiS.map((s) => [s.id, s.dg, s.pe]));
  // 變體：田、草、樹叢各幾種；相鄰的田不同形
  await look(pg, SAMP.calm[0] - 14, SAMP.calm[1] + 6, 16);
  const vr = await pg.evaluate(() => {
    const L = window.SHL_WMAP_INK._t.drawn(), v = { dikes: new Set(), grass: new Set(), copse: new Set(), meadow: new Set() };
    L.forEach((m) => { if (v[m.k] && m.v !== undefined) v[m.k].add(m.v); });
    const f = L.filter((m) => (m.k === 'dikes' || m.k === 'paddy' || m.k === 'fallow') && m.v !== undefined); let pair = 0, diff = 0;
    f.forEach((a) => f.forEach((b) => { if (a === b || Math.abs(a.y - b.y) > 0.01) return; const d = Math.abs(a.x - b.x); if (d > 0 && d < a.s * 1.25) { pair++; if (a.v !== b.v) diff++; } }));
    return { dikes: v.dikes.size, grass: v.grass.size, copse: v.copse.size, meadow: v.meadow.size, pair, diff, ratio: pair ? Math.round(diff / pair * 100) / 100 : 0 };
  });
  check('變體：田 ' + vr.dikes + ' 種、草 ' + vr.grass + ' 種、樹叢 ' + vr.copse + ' 種（都 ≥3）；相鄰的田不同形 ' + vr.diff + '／' + vr.pair + '（≥85%）', vr.dikes >= 3 && vr.grass >= 3 && vr.copse >= 2 && vr.ratio >= 0.85 && vr.pair >= 6, vr);

  // ===== 4. 世界現況（只讀、只影響畫面） =====
  const wsCount = () => pg.evaluate(() => { const o = {}; window.SHL_WMAP_INK._t.drawn().forEach((m) => { if (m.ws) o[m.k] = (o[m.k] || 0) + 1; }); return o; });
  const key = () => pg.evaluate(() => window.SHL_INKSTATE.key());
  await lookAt(pg, 'chakou', 12);
  const k0 = await key();
  const busy0 = await pg.evaluate(async () => { const I = window.SHL_WMAP_INK; window.SHL._k.emit(); await new Promise((r) => setTimeout(r, 60)); return I.busy(); });
  check('狀態沒變（' + k0 + '）就用快取：重發一次畫面事件，底圖不重畫', !busy0, busy0);
  await pg.evaluate(() => { window.SHL.state.world.region.B = 90; }); await emit(pg); await idle(pg);
  const bHi = await wsCount(), kHi = await key();
  await pg.evaluate(() => { window.SHL.state.world.region.B = 10; }); await emit(pg); await idle(pg);
  const bLo = await wsCount();
  await pg.evaluate(() => { window.SHL.state.world.region.B = 30; }); await emit(pg); await idle(pg);
  const bMid = await wsCount();
  check('匪勢：拉高（B=90）岔口一帶匪寨 ' + (bHi.banditcamp || 0) + '、黑煙 ' + (bHi.smokeblack || 0) + '；平常（B=30）匪寨 ' + (bMid.banditcamp || 0) + '；拉低（B=10）撤掉（' + (bLo.banditcamp || 0) + '）', (bHi.banditcamp || 0) >= 3 && (bHi.smokeblack || 0) >= 2 && (bMid.banditcamp || 0) >= 1 && (bMid.banditcamp || 0) < (bHi.banditcamp || 0) && !bLo.banditcamp && kHi !== k0, { bHi, bMid, bLo });
  await lookAt(pg, 'huiyao', 12);
  const pl0 = await wsCount();
  const plId = await pg.evaluate(() => { const e = window.SHL_EVT.start('plague', 'huiyao'); window.SHL._k.emit(); return e && e.id; }); await idle(pg);
  const pl1 = await wsCount();
  await pg.evaluate((id) => { const X = window.SHL_EVT.X(); X.big = X.big.filter((e) => e.id !== id); window.SHL._k.emit(); }, plId); await idle(pg);
  const pl2 = await wsCount();
  check('時疫（灰窯鎮）：拒馬 ' + (pl1.barrier || 0) + '、焚屍的黑煙 ' + (pl1.smokeblack || 0) + '、逃荒的人 ' + (pl1.refugees || 0) + '、新墳 ' + (pl1.newgraves || 0) + '；疫前疫後都沒有', (pl1.barrier || 0) >= 1 && (pl1.smokeblack || 0) >= 2 && (pl1.refugees || 0) >= 1 && (pl1.newgraves || 0) >= 1 && !pl0.barrier && !pl2.barrier && !pl2.refugees, { pl0, pl1, pl2 });
  await lookAt(pg, 'kugu', 8);
  await pg.evaluate(() => { const S = window.SHL.state, d = window.SHL._k.dayOf(S.t); S.world.tide = { town: 'huiyao', start: d, end: d + 3, kills: 0, need: 10 }; window.SHL._k.emit(); }); await idle(pg);
  const td = await wsCount();
  await pg.evaluate(() => { window.SHL.state.world.tide = null; window.SHL._k.emit(); }); await idle(pg);
  const td0 = await wsCount();
  check('獸潮：獸徑往東一路獸跡 ' + (td.beasttrail || 0) + '；退了就沒有（' + (td0.beasttrail || 0) + '）', (td.beasttrail || 0) >= 3 && !td0.beasttrail, { td, td0 });
  await lookAt(pg, 'liekou', 8);
  const rm0 = await wsCount();
  await pg.evaluate(() => { const TM = window.SHL_TIME; window.__wx = TM.wxEventAt; TM.wxEventAt = () => ({ kind: 'redmist', phase: 'strike' }); window.SHL._k.emit(); }); await idle(pg);
  const rm1 = await wsCount();
  await pg.evaluate(() => { window.SHL_TIME.wxEventAt = window.__wx; window.SHL._k.emit(); }); await idle(pg);
  check('紅霧潮來襲（天象 redmist／strike）：裂口往東的霧帶加重（' + (rm0.redband || 0) + ' → ' + (rm1.redband || 0) + '）', (rm1.redband || 0) >= 8 && !rm0.redband, { rm0, rm1 });
  // 冬天：同一屏多了積雪，樹葉落光（樹的畫法讀季節）
  await lookAt(pg, 'yizhan', 12);
  const w0 = await wsCount();
  await pg.evaluate(() => { const S = window.SHL.state; window.__t0 = S.t; S.t += 90 * 1440; window.SHL_TIME._force({}); window.SHL._k.emit(); }); await idle(pg);
  const w1 = await wsCount(), sn = await pg.evaluate(() => window.SHL_INKSTATE.snap().season);
  await pg.evaluate(() => { const S = window.SHL.state; S.t = window.__t0; window.SHL_TIME._force({}); window.SHL._k.emit(); }); await idle(pg);
  check('冬天（季 ' + sn + '）：平野與山腳一塊塊積雪 ' + (w1.snowpatch || 0) + '（春天 ' + (w0.snowpatch || 0) + '）、春天聚落邊的泥濘 ' + (w0.mudpool || 0), sn === 3 && (w1.snowpatch || 0) >= 20 && !w0.snowpatch && (w0.mudpool || 0) >= 3 && !w1.mudpool, { w0, w1 });
  // 現況的記號不以隱藏地點為中心（斷路幫窩、鴉巢、無名古塚…）
  const hid = await pg.evaluate(() => {
    const D = window.SHL_DATA, SI = window.SHL_SITES, LD = window.SHL_INKLAND, S = window.SHL.state; S.world.region.B = 90;
    const M = window.SHL_INKSTATE.marks({ cx: LD.IW / 2, cy: LD.IH / 2, z: 12 }, null); S.world.region.B = 30;
    const hp = Object.keys(D.NODES).filter((id) => D.NODES[id].hidden && SI.onMap(id)).map((id) => [id, SI.posOf(id)]);
    const lm = LD.landmarks().filter((o) => o.k === 'mounds' || o.k === 'altar');
    const near = (x, y, r) => hp.filter((h) => Math.hypot(h[1][0] - x, h[1][1] - y) < r).map((h) => h[0]);
    // 塚地的場在無名古塚身上不比旁邊一圈高（它只是腐沼塚地分區的一部分）
    const g = hp.find((h) => h[0] === 'guzhong'), t0 = g ? LD.tomb(g[1][0], g[1][1]) : 0; let ring = 0; if (g) for (let a = 0; a < 16; a++) ring = Math.max(ring, LD.tomb(g[1][0] + Math.cos(a / 16 * 6.28) * 14, g[1][1] + Math.sin(a / 16 * 6.28) * 14));
    return { marks: M.filter((m) => near(m.x, m.y, 5).length).map((m) => m.k + '@' + near(m.x, m.y, 5)), lm: lm.filter((o) => near(o.x, o.y, 8).length).map((o) => o.name), t0: Math.round(t0 * 100) / 100, ring: Math.round(ring * 100) / 100 };
  });
  check('隱藏地點附近沒有洩漏位置的專屬記號（匪寨、黑煙 5 格內 ' + hid.marks.length + '；封土、邪祠地景 8 格內 ' + hid.lm.length + '；塚地場在古塚 ' + hid.t0 + ' 不比旁邊一圈 ' + hid.ring + ' 突出）', !hid.marks.length && !hid.lm.length && hid.t0 <= hid.ring + 0.12, hid);

  // ===== 5. 手寫的地名表 =====
  const nm = await pg.evaluate(() => {
    const LD = window.SHL_INKLAND, WO = window.SHL_WORLD, D = window.SHL_DATA, N = window.SHL_INKNAMES, OR = WO.openRegions(), L = LD.grid();
    const lm = LD.landmarks(), open = lm.filter((o) => (o.src === 'road' || o.src === 'fill') && OR.indexOf(L.reg[Math.floor(o.y / LD.GS) * LD.GW + Math.floor(o.x / LD.GS)]) >= 0);
    const hand = open.filter((o) => N.LM[o.id] && N.LM[o.id][0] === o.name).length;
    const all = lm.filter((o) => o.name && o.src !== 'data'), heads = {}, names = {};
    all.forEach((o) => { const h = o.name.slice(0, 2); if (o.src !== 'range') heads[h] = (heads[h] || 0) + 1; names[o.name] = (names[o.name] || 0) + 1; });   // 山脈的主脈與南麓（銅嶺／銅嶺南麓）本來就同名頭
    const place = new Set(Object.keys(D.NODES).map((k) => D.NODES[k].name).concat(WO.PLIST.map((p) => p.name)));
    const clash = all.filter((o) => o.src !== 'river' && o.src !== 'range' && place.has(o.name)).map((o) => o.name);
    const gen = LD.namer(), ks = ['pavilion', 'stele', 'banner', 'skeleton', 'oddtree', 'oldroad', 'cairn', 'shrine', 'beacon', 'ridge', 'ford', 'pond', 'graveyard', 'ruinvillage', 'altar'], g = [];
    for (let i = 0; i < 150; i++) { const n = gen(ks[i % ks.length]); if (n) g.push(n); }
    const gh = {}; g.forEach((n) => { const h = n.slice(0, n.length - 1); gh[h] = (gh[h] || 0) + 1; });
    const badTail = g.filter((n) => n.slice(0, -1).indexOf(n.slice(-1)) >= 0);
    return { open: open.length, hand, dupHead: Object.keys(heads).filter((h) => heads[h] > 1), dupName: Object.keys(names).filter((h) => names[h] > 1), clash, gen: g.length, genDup: Object.keys(gh).filter((h) => gh[h] > 1), badTail, sample: open.slice(0, 6).map((o) => o.name) };
  });
  check('手寫名字：灰窯原、鎮西的 ' + nm.open + ' 處地景都用手寫表（' + nm.hand + '，例：' + nm.sample.join('、') + '）', nm.open >= 120 && nm.hand === nm.open, nm);
  check('名字與字頭（前兩字）都不重複（重複字頭 ' + nm.dupHead.length + '、重複名 ' + nm.dupName.length + '），不跟地點名、原資料的地名撞（' + nm.clash.length + '）', !nm.dupHead.length && !nm.dupName.length && !nm.clash.length, nm);
  check('產生器（其他大區沿用）：配了 ' + nm.gen + ' 個名字，字頭不重複（' + nm.genDup.length + '）、字尾不跟字頭同字（' + nm.badTail.length + '）', nm.gen >= 30 && !nm.genDup.length && !nm.badTail.length, { genDup: nm.genDup, badTail: nm.badTail });

  // ===== 6. 遠看墨色加重 =====
  await pg.click('[data-testid=btn-continent]'); await idle(pg);
  const ink = await inkMean(pg);
  check('遠看墨色加重：看全大陸的平均墨量 ' + ink + '（改前 ' + INK_BEFORE + '，≥ ×1.08＝' + Math.round(INK_BEFORE * 1.08 * 10) / 10 + '）', ink >= INK_BEFORE * 1.08, ink);

  // ===== 7. 效能（lib-frames 的中位數量法）與快取 =====
  const pp = await ctx.newPage(); watch(pp);
  await open(pp, root);
  const rec = () => pp.evaluate(() => { window.__fr = []; let last = performance.now(); const f = (t) => { window.__fr.push(t - last); last = t; if (window.__fr.length < 2000 && window.__rec) requestAnimationFrame(f); }; window.__rec = true; requestAnimationFrame(f); });
  const stop = () => pp.evaluate(() => { window.__rec = false; return window.__fr.slice(1); });
  const box = await pp.locator('[data-testid=worldmap]').boundingBox();
  await rec();
  await pp.mouse.move(box.x + 300, box.y + 400); await pp.mouse.down();
  for (let i = 1; i <= 30; i++) { await pp.mouse.move(box.x + 300 + i * 6, box.y + 400 - i * 3); await pp.waitForTimeout(16); }
  const dragF = frameOk(await stop()); await pp.mouse.up(); await idle(pp);
  await rec(); await pp.click('[data-testid=btn-zoom-out]'); for (let i = 0; i < 100 && (await pp.evaluate(() => window.SHL_WMAP.view().anim)); i++) await pp.waitForTimeout(20);
  const zoomF = frameOk(await stop()); await idle(pp);
  await pp.evaluate(() => window.SHL_WMAP.home()); await idle(pp);
  const wk = frameOk(await pp.evaluate(async () => {
    const G = window.SHL; G.selectDest('chakou'); G.travel(); const fr = []; let last = performance.now();
    for (let i = 0; i < 400 && window.SHL_TRIP.playing(); i++) { await new Promise((r) => requestAnimationFrame(r)); const t = performance.now(); fr.push(t - last); last = t; }
    return fr.slice(4);
  }));
  check('效能：拖曳（' + frameTxt(dragF) + '）、縮放（' + frameTxt(zoomF) + '）、小人走路（' + frameTxt(wk) + '）', dragF.ok && zoomF.ok && wk.ok && dragF.n > 10 && wk.n > 20, { dragF, zoomF, wk });
  const tb = await pp.evaluate(async () => { const I = window.SHL_WMAP_INK, t0 = performance.now(); window.SHL_WMAP.look({ cx: 520, cy: 520, z: 12 }, 0); for (let i = 0; i < 20 && !I.busy(); i++) await new Promise((r) => requestAnimationFrame(r)); for (let i = 0; i < 600 && I.busy(); i++) await new Promise((r) => setTimeout(r, 20)); return Math.round(performance.now() - t0); });
  for (const [x, y, z] of [[300, 300, 12], [900, 400, 12], [1100, 700, 16], [400, 700, 24], [700, 200, 8], [200, 500, 32], [1000, 300, 32], [600, 600, 4]]) await look(pp, x, y, z);
  const cache = await pp.evaluate(() => window.SHL_INKLAND.stats());
  check('換一個新地方（倍率 12）到底圖畫好 ' + tb + 'ms（≤4000，分幀畫、不卡）；走一大圈後筆畫快取 ' + cache.marks + '／上限 ' + cache.cap, tb <= 4000 && cache.marks <= cache.cap, { tb, cache });
  await pp.close();

  // ===== 8. ?art=0 不變 =====
  const h0 = await art0Hashes(browser, root);
  check('?art=0：像素輿圖三個視角的截圖雜湊跟改之前一樣', ART0_HASH.every((h, i) => h === h0[i]), { now: h0, before: ART0_HASH });

  // ===== 9. 截圖 =====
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
  const shot = async (f, pg) => { pg = pg || p; await pg.mouse.move(1270, 715); await pg.waitForTimeout(200); const fp = path.join(SHOTS, 'devart2h-' + f + '.jpg'); let q = 82; await pg.screenshot({ path: fp, type: 'jpeg', quality: q }); while (fs.statSync(fp).size > 300 * 1024 && q > 50) { q -= 8; await pg.screenshot({ path: fp, type: 'jpeg', quality: q }); } console.log('SHOT  ' + path.basename(fp) + '  ' + Math.round(fs.statSync(fp).size / 1024) + 'KB'); };
  await open(p, root + '&fx=0', KNOW_ALL); await at(p, 10);
  await p.click('[data-testid=btn-continent]'); await idle(p); await shot('01-continent');
  for (const [nm, z] of [['02-huiyao-z4', 4], ['03-huiyao-z8', 8], ['04-huiyao-z16', 16]]) { await lookAt(p, 'yizhan', z); await shot(nm); }
  await lookAt(p, 'zhenxi', 8); await shot('05-zhenxi-z8');
  await lookAt(p, 'huiyao', 16); await shot('06-calm-huiyao-z16');
  const mid = await p.evaluate(() => { const a = window.SHL_SITES.posOf('chishi'), b = window.SHL_SITES.posOf('kugu'); return [(a[0] + b[0]) / 2 + 6, (a[1] + b[1]) / 2 - 10]; });
  await look(p, mid[0], mid[1], 16); await shot('07-mid-chishi-kugu-z16');
  await lookAt(p, 'liekou', 16); await shot('08-wild-liekou-z16');
  await lookAt(p, 'fuzhao', 12); await shot('09-tombs-fuzhao-z12');
  await lookAt(p, 'zz24', 16); await shot('10-graveyard-zz24-z16');
  await lookAt(p, 'liekou', 6); await shot('11-rift-redmist-z6');
  await lookAt(p, 'chakou', 12); await p.evaluate(() => { window.SHL.state.world.region.B = 90; window.SHL._k.emit(); }); await idle(p); await shot('12-bandit-high-z12');
  await p.evaluate(() => { window.SHL.state.world.region.B = 10; window.SHL._k.emit(); }); await idle(p); await shot('13-bandit-low-z12');
  await p.evaluate(() => { window.SHL.state.world.region.B = 30; window.SHL_EVT.start('plague', 'huiyao'); window.SHL._k.emit(); }); await lookAt(p, 'huiyao', 12); await shot('14-plague-huiyao-z12');
  await cx.close();
  const cw = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 }); const pw = await cw.newPage(); watch(pw);
  await open(pw, root + '&fx=0', KNOW_ALL + ';(() => { const S = window.SHL.state; S.t += 90 * 1440; })()'); await at(pw, 10);
  await lookAt(pw, 'yizhan', 8); await shot('15-winter-z8', pw);
  await cw.close();
  const c2 = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 }); const q2 = await c2.newPage(); watch(q2);
  await open(q2, root + '&fx=0', KNOW_ALL); await at(q2, 10);
  const rg = await q2.evaluate(() => { const WO = window.SHL_WORLD, IG = window.SHL_INKGEO, C = WO.centroids(), f = (n) => { const o = C.regions.find((r) => r.name === n); return IG.xy(o.x, o.y); }; return { 中山: f('中山'), 東山: f('東山'), 南山: f('南山'), 崑崙丘: f('崑崙丘'), 大荒: f('大荒') }; });
  await look(q2, rg.中山[0], rg.中山[1] - 60, 3); await shot('16-zhongshan-z3', q2);
  await look(q2, rg.東山[0], rg.東山[1], 3); await shot('17-dongshan-z3', q2);
  await look(q2, rg.南山[0] - 60, rg.南山[1], 3); await shot('18-nanshan-z3', q2);
  await look(q2, rg.崑崙丘[0], rg.崑崙丘[1], 3); await shot('19-kunlun-z3', q2);
  await c2.close();
  // 改前改後對照（同視角）：全大陸、官道驛站一帶（倍率 8）、赤石與獸徑之間（倍率 12）
  const cmp = async (rootX, tag) => {
    const c = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 }); const q = await c.newPage();
    await open(q, rootX + '&fx=0', KNOW_ALL); await at(q, 10);
    await q.click('[data-testid=btn-continent]'); await idle(q); await shot('20-cmp-' + tag + '-continent', q);
    await lookAt(q, 'yizhan', 8); await shot('21-cmp-' + tag + '-yizhan-z8', q);
    await q.evaluate(() => { const a = window.SHL_SITES.posOf('chishi'), b = window.SHL_SITES.posOf('kugu'); window.SHL_WMAP.look({ cx: (a[0] + b[0]) / 2 + 6, cy: (a[1] + b[1]) / 2 - 10, z: 12 }, 0); }); await idle(q); await shot('22-cmp-' + tag + '-mid-z12', q);
    await c.close();
  };
  await cmp(root, 'after');
  if (process.env.SHL_BEFORE) { const s2 = await serve(path.resolve(process.env.SHL_BEFORE)); await cmp('http://127.0.0.1:' + s2.address().port + '/index.html?seed=' + SEED + '&fresh=1&origin=drifter&walk=0', 'before'); s2.close(); }
}
