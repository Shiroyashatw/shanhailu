/* 《山海錄》DEV-ART2-c：輿圖立牌與趕路小人（Node + Playwright，headless Chromium）。
 * 用法：node tests/e2e-devart2c.js [--shots]
 *   --shots  另存給製作人看的截圖（1280×720、deviceScaleFactor 1、JPEG）至 docs/evidence/shots-devart2c-1130/
 * 涵蓋（SPEC-ART2 第 5、6、8、9 節；驗收 6、7、8、10）：
 *   立牌：每個點一張、跟 DOM 可點區對齊、遠看只留城鎮級、夜裡窗亮、影子跟時辰；方框圖示在新畫面不顯示、?art=0 照舊；DOM 點照樣點得到。
 *   小人（不帶 fx=0）：2 小時播 2.4 秒、6 小時播 5 秒（上限）；點一下／空白鍵／Esc 100ms 內換畫面；按住加速；播放中點地圖沒反應；
 *     路上事件停在路線 55–80%、冒「！」；過路費不夠停在稅卡；死在路上走到 60% 倒下；迷路繞一圈；經過的小地點名牌淡入淡出；鏡頭跟著走；
 *     選單「趕路演出：完整／快／不演」存 localStorage；fx=0 不播、直接換畫面；?art=0、停用 WebGL 時小人用 DOM 走，點位與趕路結果相同。
 *   裱框、角落題款、擠在一起的點挪開；效能：底圖快取之後縮放拖曳與小人走路全程沒有超過 50ms 的一幀；console 0 error。 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const SHOTS = path.join(ROOT, 'docs/evidence/shots-devart2c-1130');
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
const view = (page) => page.evaluate(() => window.SHL_WMAP.view());
async function idle(page) {
  for (let i = 0; i < 600; i++) {
    const q = await page.evaluate(() => { const I = window.SHL_WMAP_INK, st = I ? I.status() : 'off'; return { a: window.SHL_WMAP.view().anim, st, b: I ? I.busy() : false, ink: !!document.querySelector('.wmap.ink') }; });
    if (!q.a && (!q.ink || (q.st === 'ready' && !q.b))) return;
    await page.waitForTimeout(40);
  }
}
async function stReady(page) { for (let i = 0; i < 300; i++) { const s = await page.evaluate(() => window.SHL_STAGE ? window.SHL_STAGE.status() : 'off'); if (s === 'ready' || s === 'failed' || s === 'off') return s; await page.waitForTimeout(40); } return 'timeout'; }
const setView = (page, cx, cy, z) => page.evaluate((v) => window.SHL_WMAP.setView(v, 0), { cx, cy, z });
async function open(page, url) {
  await page.goto(url);
  await page.waitForSelector('[data-testid=town]');
  await page.evaluate(() => window.SHL.toMap());
  await page.waitForSelector('[data-testid=worldmap]');
  await stReady(page); await idle(page);
}
// 等這一趟播完（回傳從呼叫到播完的毫秒，與途中取樣）
const playOut = (page, maxMs) => page.evaluate((maxMs) => new Promise((res) => {
  const t0 = performance.now(), smp = [], fr = []; let last = t0;
  const f = (t) => {
    fr.push(t - last); last = t;
    const s = window.SHL_TRIP.state();
    if (s) smp.push({ t: s.t, prog: s.prog, ms: Math.round(performance.now() - t0), clock: (document.querySelector('[data-testid=clock] .ckm') || {}).textContent, scene: document.getElementById('col-center').dataset.scene });
    if (!window.SHL_TRIP.playing() || performance.now() - t0 > maxMs) return res({ ms: Math.round(performance.now() - t0), smp, fr: fr.slice(4), scene: document.getElementById('col-center').dataset.scene });
    requestAnimationFrame(f);
  };
  requestAnimationFrame(f);
}), maxMs || 9000);
const go = (page, to) => page.evaluate((to) => { const G = window.SHL; G.toMap(); G.selectDest(to); window.__tt = performance.now(); G.travel(); return { playing: window.SHL_TRIP.playing(), scene: document.getElementById('col-center').dataset.scene, loc: G.state.loc, t: G.state.t, trip: (window.SHL._k.HOOKS.lastTrip || {}).n }; }, to);
// 跳過：在幕上按一下（pointerdown→pointerup），量到畫面換掉的毫秒
const skipClick = (page) => page.evaluate(() => { const v = document.querySelector('[data-testid=trip-veil]'); if (!v) return null; const t = performance.now(); v.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); v.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); return { ms: Math.round(performance.now() - t), scene: document.getElementById('col-center').dataset.scene, playing: window.SHL_TRIP.playing(), veil: !!document.querySelector('[data-testid=trip-veil]') }; });
// 沿用上一趟、換成指定的結算狀態重播（事件、死亡、迷路：只改給畫面看的那一筆，規則不經手）
const replay = (page, patch) => page.evaluate((patch) => { const K = window.SHL._k, T = K.HOOKS.lastTrip; K.HOOKS.lastTrip = Object.assign({}, T, patch || {}, { n: T.n + 1 }); K.emit(); return window.SHL_TRIP.state(); }, patch);

(async () => {
  const srv = await serve();
  const root = 'http://127.0.0.1:' + srv.address().port + '/index.html?seed=' + SEED + '&fresh=1&origin=drifter&walk=0';
  const browser = await chromium.launch();
  const consoleErrors = [];
  const watch = (page) => { page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); }); page.on('pageerror', (e) => consoleErrors.push('pageerror: ' + e.message)); };
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const pg = await ctx.newPage(); watch(pg);

  // ===== 1. 立牌：每個點一張、跟 DOM 可點區對齊；遠看只留城鎮級 =====
  await open(pg, root);
  await setView(pg, 160, 146, 12); await idle(pg);
  const al = await pg.evaluate(() => {
    const L = window.SHL_MAP_STAND.list(), M = document.querySelector('.wmap').getBoundingClientRect(), out = [];
    document.querySelectorAll('.wmap .mnode:not(.patch)').forEach((e) => {   // DEV-ART2-f：大片的地方（林、沼、礦坡、獸徑）整片由底圖畫，沒有小景
      const r = e.getBoundingClientRect(), id = e.dataset.v, s = L.find((q) => q.id === id);
      out.push({ id, has: !!s, dx: s ? Math.round(s.x + s.w / 2 - (r.left - M.left + r.width / 2)) : null, dy: s ? Math.round(s.y + s.h - (r.top - M.top + r.height)) : null, icon: getComputedStyle(e.firstElementChild || e).visibility, bg: getComputedStyle(e).backgroundColor });
    });
    return { out, st: document.querySelector('.wmap').classList.contains('st'), n: L.length };
  });
  check('倍率 12：每個 DOM 點都有一張立牌（' + al.n + ' 張），腳底對齊可點區的底邊中點（誤差 ≤1px）', al.st && al.out.length >= 3 && al.out.every((o) => o.has && Math.abs(o.dx) <= 1 && Math.abs(o.dy) <= 1), al.out.filter((o) => !o.has || Math.abs(o.dx) > 1 || Math.abs(o.dy) > 1));
  check('新畫面下方框像素圖示不顯示、可點區透明', al.out.every((o) => o.icon === 'hidden' && /rgba\(0, 0, 0, 0\)|transparent/.test(o.bg)), al.out.slice(0, 2));
  const clickable = await pg.evaluate(() => { const m = document.querySelector('.wmap').getBoundingClientRect(); return Array.from(document.querySelectorAll('.wmap .mnode')).map((e) => { const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; if (x < m.left || y < m.top || x > m.right || y > m.bottom) return null; const t = document.elementFromPoint(x, y); if (t && t.closest('.wleg, .wm-ctl')) return null; return [e.dataset.testid, !!t && (t.closest('[data-testid]') === e || (e.classList.contains('patch') && !!t.closest('[data-v="' + e.dataset.v + '"]')))]; }).filter((a) => a && !a[1]); });   // DEV-ART2-f：片的正中可能是寫在片裡的地名（點了一樣）
  check('DOM 點（node-*）照樣點得到', clickable.length === 0, clickable);
  await pg.click('[data-testid=node-chishi]');
  check('點立牌所在的可點區＝設目的地（赤石廢礦）', await pg.evaluate(() => window.SHL.state.dest === 'chishi'));
  await pg.evaluate(() => { window.SHL.state.dest = null; window.SHL._k.emit(); }); await idle(pg);
  const arts = await pg.evaluate(() => { const S = window.SHL_STAND, ids = ['huiyao', 'yizhan', 'duyin', 'poxiao', 'chakou', 'yachao', 'qingwu', 'guyao', 'kugu', 'chishi', 'fuzhao', 'jiku', 'shigu', 'liekou', 'guzhong']; return { hy: ids.map((id) => S.artFor(id)), gate: ['gd40', 'yk09', 'luzhang'].map((id) => S.artFor(id)), dark: ['cangyan', 'yanlupeng', 'junpaizhan', 'shoupai'].map((id) => S.artFor(id)), zz: ['zhenxi', 'zhangze', 'zz16', 'zz17', 'zz18', 'zz22', 'zz24', 'zz13', 'zz14', 'zz15'].map((id) => S.artFor(id)) }; });
  check('灰窯原 15 區各一張不同的立牌、關卡一款、暗路點一款；第二區 10 點用同類型的', new Set(arts.hy).size === 15 && new Set(arts.gate).size === 1 && new Set(arts.dark).size === 1 && !arts.hy.includes(arts.gate[0]) && arts.zz.every((a) => arts.hy.includes(a) || a === arts.gate[0]), arts);
  const farZ = await pg.evaluate(async () => {
    const out = {};
    for (const z of [6, 24]) {
      window.SHL_WMAP.setView(z === 24 ? { cx: 181, cy: 136, z } : { cx: 160, cy: 146, z }, 0);   // DEV-ART2-f：拉開後（160,146）一帶倍率 24 只看得到片，改看灰窯鎮
      for (let i = 0; i < 300 && window.SHL_WMAP_INK.busy(); i++) await new Promise((r) => setTimeout(r, 40));
      const L = window.SHL_MAP_STAND.list().map((q) => q.id), minor = Array.from(document.querySelectorAll('.wmap .mnode.minor')).map((e) => e.dataset.v), labels = Array.from(document.querySelectorAll('.wmap .mlabel')).map((e) => e.dataset.v);
      out[z] = { L, minor, labels, w: window.SHL_MAP_STAND.list().map((q) => q.w) };
    }
    return out;
  });
  const TOWN = ['huiyao', 'yizhan', 'duyin', 'poxiao', 'shigu', 'zhenxi'], PATCH = ['qingwu', 'fuzhao', 'chishi', 'kugu', 'zhangze'];
  check('遠看（倍率 6）：立牌只留城鎮級（' + farZ[6].L.join('、') + '）；其他點畫成小墨點、不放名牌（此地除外）', farZ[6].L.length > 0 && farZ[6].L.every((id) => TOWN.includes(id)) && farZ[6].minor.length > 0 && farZ[6].minor.every((id) => !farZ[6].labels.includes(id) || id === 'huiyao' || PATCH.includes(id)), farZ[6]);   // DEV-ART2-g：片狀地點遠看也寫片名（定案十四 15）
  check('拉近（倍率 24）：立牌放大 3 倍（最寬 ' + Math.max(...farZ[24].w) + 'px）', Math.max(...farZ[24].w) >= 72 && farZ[24].minor.length === 0, farZ[24].w);
  // 夜裡窗亮、影子跟時辰
  const sh = await pg.evaluate(async () => {
    const S = window.SHL.state, out = {};
    window.SHL_WMAP.setView({ cx: 176, cy: 140, z: 16 }, 0);
    for (const [k, h] of [['dawn', 6], ['day', 12], ['dusk', 18], ['night', 22]]) {
      S.t = Math.floor(S.t / 1440) * 1440 + h * 60; window.SHL._k.emit();
      for (let i = 0; i < 300 && window.SHL_WMAP_INK.busy(); i++) await new Promise((r) => setTimeout(r, 40));
      // DEV-ART2-e：立牌換成水墨小景（js/icons_ink.js），放在「光」層裡的 vign 容器；城鎮用點燈的那一版，比對的畫布跟著換
      const L = window.SHL_STAGE.layer('shadow').children, VG = window.SHL_STAGE.layer('light').children.find((c) => c.label === 'vign'), lt = window.SHL_STAGE.layer('light').children.filter((c) => c.visible && c !== VG), M = window.SHL_MAP_STAND;
      const want = window.SHL_INKVIG.canvas('st_town', M.kOf ? M.kOf('huiyao', 16) : M.scaleFor(16) /* DEV-ART2-f：鎮照規模放大 */, { lit: k === 'night' || k === 'dusk', res: window.SHL_STAGE.app().renderer.resolution });
      const town = VG && VG.children.find((c) => c.texture && c.texture.source && c.texture.source.resource === want), s0 = M.list()[0];
      out[k] = { dx: L.length && s0 ? Math.round((L[0].x - (s0.x + s0.w / 2)) * 10) / 10 : null, lit: lt.length, town: !!town };
    }
    S.t = Math.floor(S.t / 1440) * 1440 + 600; window.SHL._k.emit();
    return out;
  });
  check('影子跟時辰轉：清晨往西、黃昏往東；黃昏與夜裡城鎮用窗亮的那一版、夜裡窗邊有暖光', sh.dawn.dx < 0 && sh.dusk.dx > 0 && sh.night.town && sh.dusk.town && sh.day.town && sh.night.lit > 0 && sh.day.lit === 0, sh);
  // 角落題款、裱框、擠在一起的點
  await setView(pg, 160, 146, 12); await idle(pg);
  const deco = await pg.evaluate(() => {
    const t = document.querySelector('[data-testid=map-title]'), m = document.querySelector('.wmap').getBoundingClientRect(), r = t && t.getBoundingClientRect();
    const ink = window.SHL_WMAP_INK._t.marks().find((q) => q.k === 'title'), after = getComputedStyle(document.querySelector('.wmap.ink'), '::after');
    const P = (id) => window.SHL_SITES.posOf(id), d = (a, b) => Math.round(Math.hypot(P(a)[0] - P(b)[0], P(a)[1] - P(b)[1]) * 10) / 10;
    return { title: t ? t.textContent : null, inside: !!r && r.top >= m.top && r.left >= m.left && r.bottom <= m.bottom && r.height > 60, inkZ: ink ? ink.z1 : null, frame: after.borderTopWidth, pairs: { poxiao_gd40: d('poxiao', 'gd40'), shigu_liekou: d('shigu', 'liekou'), zhenxi_zz18: d('zhenxi', 'zz18'), chakou_yachao: d('chakou', 'yachao') } };
  });
  check('角落題款「' + deco.title + '」在倍率 12 完整看得到；畫在地上的題款只到倍率 6（之後由角落接手）', /灰窯原/.test(deco.title || '') && deco.inside && deco.inkZ === 6, deco);
  check('裱框：水墨輿圖四周一圈深色木邊（' + deco.frame + '）', parseFloat(deco.frame) >= 5, deco.frame);
  check('擠在一起的點挪開（顯示位置相距 ≥4.5 格）：' + JSON.stringify(deco.pairs), Object.values(deco.pairs).every((v) => v >= 4.5), deco.pairs);

  // ===== 2. 小人：長度、時鐘、經過的小地點 =====
  await setView(pg, 168, 140, 12); await idle(pg);
  const g1 = await go(pg, 'yizhan');
  check('travel() 照舊一次結算（人已在官道驛站），畫面先播小人（中欄是輿圖、走路中）', g1.playing && g1.scene === 'trip' && g1.loc === 'yizhan', g1);
  const p1 = await playOut(pg);
  const mid = p1.smp.filter((s) => s.t > 0.2 && s.t < 0.8);
  check('[驗收 6] 灰窯鎮→官道驛站（2 小時）播 ' + (p1.ms / 1000).toFixed(2) + ' 秒（2.4 ±0.3）', Math.abs(p1.ms - 2400) <= 300, p1.ms);
  check('播完換成目的地（城鎮）；途中 walker-pc 的 data-t 一路往上、時鐘從出發補到抵達', p1.scene === 'town' && p1.smp.length > 20 && p1.smp.every((s, i) => i === 0 || s.t >= p1.smp[i - 1].t) && new Set(mid.map((s) => s.clock)).size > 3, { first: p1.smp[0], last: p1.smp[p1.smp.length - 1] });
  const frMax = Math.round(Math.max(...p1.fr));
  check('[驗收 8] 小人走路全程（不含換畫面後的頭 4 幀：整頁重繪後第一次排版與字形）沒有超過 50ms 的一幀（' + p1.fr.length + ' 幀，最長 ' + frMax + 'ms）', frMax <= 50 && p1.fr.length > 40, frMax);
  const passSeen = await pg.evaluate(() => window.__passSeen || null);
  const g2 = await pg.evaluate(async () => {
    const G = window.SHL; G.toMap(); G.selectDest('huiyao'); G.travel();
    const seen = {}; let base = 0;
    for (let i = 0; i < 400 && window.SHL_TRIP.playing(); i++) { document.querySelectorAll('.trip-pass').forEach((e) => { seen[e.dataset.testid] = Math.max(seen[e.dataset.testid] || 0, +e.style.opacity); }); base = window.SHL_WMAP_INK.busy() ? base + 1 : base; await new Promise((r) => requestAnimationFrame(r)); }
    return { seen, loc: G.state.loc };
  });
  check('經過插在路中間的小地點（官道里碑、十里亭）：名牌淡入淡出（最濃 ' + JSON.stringify(g2.seen) + '）', g2.seen['trip-pass-gd19'] > 0.8 && g2.seen['trip-pass-gd20'] > 0.8 && g2.loc === 'huiyao', g2);
  void passSeen;
  // 6 小時：上限 5 秒（灰窯鎮→破曉營，路上有關前稅卡收過路費）
  const g3 = await go(pg, 'poxiao');
  const p3 = await playOut(pg);
  check('[驗收 6] 灰窯鎮→破曉營（6 小時）播 ' + (p3.ms / 1000).toFixed(2) + ' 秒（上限 5 ±0.3）', g3.playing && Math.abs(p3.ms - 5000) <= 300 && p3.scene === 'town', { ms: p3.ms, scene: p3.scene });

  // ===== 3. 跳過、加速、播放中點地圖沒反應 =====
  await pg.evaluate(() => { window.SHL.toMap(); }); await setView(pg, 168, 140, 12); await idle(pg);
  await go(pg, 'duyin'); await pg.waitForTimeout(300);
  const sk = await skipClick(pg);
  check('[驗收 6] 點一下畫面：' + (sk && sk.ms) + 'ms 內換成終點的畫面（≤100ms）', sk && sk.ms <= 100 && !sk.playing && !sk.veil && sk.scene === 'town', sk);
  await go(pg, 'poxiao'); await pg.waitForTimeout(200);
  const kb = await pg.evaluate(() => { const t = performance.now(); window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true })); return { ms: Math.round(performance.now() - t), playing: window.SHL_TRIP.playing(), scene: document.getElementById('col-center').dataset.scene }; });
  await go(pg, 'duyin'); await pg.waitForTimeout(200);
  const esc = await pg.evaluate(() => { const t = performance.now(); window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); return { ms: Math.round(performance.now() - t), playing: window.SHL_TRIP.playing() }; });
  check('空白鍵、Esc 也跳過（' + kb.ms + '、' + esc.ms + 'ms）', !kb.playing && kb.ms <= 100 && kb.scene === 'town' && !esc.playing && esc.ms <= 100, { kb, esc });
  // 播放中用滑鼠點地圖上的點：沒有設目的地、沒有走第二趟（那一下只當跳過）
  await go(pg, 'poxiao'); await pg.waitForTimeout(250);
  const nodeBox = await pg.evaluate(() => { const e = document.querySelector('[data-testid=node-guyao]') || document.querySelector('.wmap .mnode:not(.cur)'); const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, id: e.dataset.v }; });
  const trip0 = await pg.evaluate(() => window.SHL._k.HOOKS.lastTrip.n);
  await pg.mouse.click(nodeBox.x, nodeBox.y);
  const after = await pg.evaluate(() => ({ dest: window.SHL.state.dest, loc: window.SHL.state.loc, n: window.SHL._k.HOOKS.lastTrip.n, playing: window.SHL_TRIP.playing(), scene: document.getElementById('col-center').dataset.scene }));
  check('[驗收 6] 播放中點地圖上的點（' + nodeBox.id + '）沒反應：不設目的地、不出發，只是跳到終點', after.dest === null && after.loc === 'poxiao' && after.n === trip0 && !after.playing && after.scene === 'town', after);
  // 按住加速 4 倍（破曉營→灰窯鎮，6 小時、5 秒）
  await go(pg, 'huiyao'); await pg.waitForTimeout(150);
  const s0 = await pg.evaluate(() => window.SHL_TRIP.state().prog);
  await pg.mouse.move(640, 300); await pg.mouse.down(); await pg.waitForTimeout(700);
  const s1 = await pg.evaluate(() => window.SHL_TRIP.state() && window.SHL_TRIP.state().prog);
  await pg.mouse.up();
  const stillPlay = await pg.evaluate(() => window.SHL_TRIP.playing());
  check('按住滑鼠加速：0.7 秒走了 ' + (s1 - s0).toFixed(2) + ' 秒份（>1.5）；放開不算點一下、繼續走', s1 - s0 > 1.5 && stillPlay, { s0, s1, stillPlay });
  await skipClick(pg);

  // ===== 4. 會停下的：路上事件、過路費不夠、死在路上、迷路 =====
  // 找一趟遇到路上事件的（先關掉演出，不播，只看規則照舊結算出來的狀態），再用同一筆重播
  const ev = await pg.evaluate(() => {
    const G = window.SHL, S = G.state; window.SHL_TRIP._t.setMode('off');
    for (let i = 0; i < 80; i++) {
      G.toMap(); G.selectDest(S.loc === 'chakou' ? 'chishi' : 'chakou'); G.travel();
      if (S.scene === 'event') return { i, from: window.SHL._k.HOOKS.lastTrip.from, to: window.SHL._k.HOOKS.lastTrip.to, playing: window.SHL_TRIP.playing() };
      if (S.scene !== 'wild' && S.scene !== 'map') { S.scene = 'map'; S.event = null; S.combat = null; }
    }
    return null;
  });
  check('選單「不演」時不播（照舊結算、直接換畫面）', ev && !ev.playing, ev);
  await pg.evaluate(() => window.SHL_TRIP._t.setMode('full'));
  const e1 = await replay(pg);
  await pg.waitForFunction(() => { const s = window.SHL_TRIP.state(); return !s || s.prog >= s.walk; }, null, { timeout: 8000 });
  const e2 = await pg.evaluate(() => { const s = window.SHL_TRIP.state(), b = document.querySelector('[data-testid=trip-bang]'); return { s, bang: !!b && getComputedStyle(b).display !== 'none', t: +document.querySelector('[data-testid=walker-pc]').dataset.t }; });
  const e3 = await playOut(pg);
  check('[驗收 6] 路上事件：小人停在路線 ' + Math.round(e2.t * 100) + '%（55–80%）、冒「！」，0.4 秒後打開事件面板', e1 && e1.enc && e2.t >= 0.55 && e2.t <= 0.8 && e2.bang && e3.scene === 'event' && e3.ms >= 300 && e3.ms <= 700, { e1, e2, e3: { ms: e3.ms, scene: e3.scene } });
  // 過路費不夠：走到稅卡停下
  await pg.evaluate(() => { const G = window.SHL, S = G.state; S.event = null; S.scene = 'map'; S.loc = 'huiyao'; S.silver = 1; G.toMap(); });
  await setView(pg, 160, 140, 12); await idle(pg);
  const tl = await go(pg, 'poxiao');
  const tl2 = await pg.evaluate(() => window.SHL_TRIP.state());
  const tl3 = await playOut(pg);
  const tlEnd = await pg.evaluate(() => { const w = document.querySelector('[data-testid=walker-pc]'); return { scene: window.SHL.state.scene, title: window.SHL.state.event && window.SHL.state.event.dyn && window.SHL.state.event.dyn.title, loc: window.SHL.state.loc }; });
  check('過路費不夠：小人走到關前稅卡停下、冒「！」，再打開「過路費」面板（人其實沒離開灰窯鎮）', tl.playing && tl2 && tl2.e === 1 && tl3.scene === 'event' && /過路費/.test(tlEnd.title || '') && tlEnd.loc === 'huiyao', { tl, tl2, tlEnd });
  const tollPath = await pg.evaluate(() => { const T = window.SHL._k.HOOKS.lastTrip, P = window.SHL_TRIP._t.buildPath(T), q = P.pts[P.pts.length - 1], g = window.SHL_SITES.posOf('gd40'); return { end: q, gate: g, d: Math.hypot(q[0] - g[0], q[1] - g[1]) }; });
  check('過路費不夠：路線在關前稅卡截斷（終點離稅卡 ' + tollPath.d.toFixed(2) + ' 格）', tollPath.d < 0.3, tollPath);
  // 死在路上：走到 60% 倒下（用上一趟、把結算狀態改成死在路上重播；看完就丟掉這個分頁）
  await pg.evaluate(() => { const G = window.SHL, S = G.state; S.event = null; S.scene = 'map'; S.silver = 60; window.SHL_TRIP._t.setMode('off'); G.toMap(); G.selectDest('chakou'); G.travel(); window.SHL_TRIP._t.setMode('full'); });
  const dd = await pg.evaluate(() => { const K = window.SHL._k, T = K.HOOKS.lastTrip; K.HOOKS.lastTrip = Object.assign({}, T, { n: T.n + 1 }); K.die('路上倒斃（測試）'); K.emit(); return window.SHL_TRIP.state(); });
  await pg.waitForFunction(() => { const s = window.SHL_TRIP.state(); return !s || s.prog >= s.walk + 0.05; }, null, { timeout: 8000 });
  const dd2 = await pg.evaluate(() => { const w = document.querySelector('[data-testid=walker-pc]'); return { t: +w.dataset.t, rot: /rotate\(90deg\)/.test(w.style.transform) }; });
  const dd3 = await playOut(pg);
  check('死在路上：小人走到路線 60% 倒下，再出墓誌銘', dd && dd.dead && Math.abs(dd2.t - 0.6) < 0.01 && dd2.rot && dd3.scene === 'dead', { dd, dd2, scene: dd3.scene });
  await ctx.close();

  // 迷路：大霧多走的時數 → 中段繞一小圈（新分頁）
  const ctxL = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const pl = await ctxL.newPage(); watch(pl);
  await open(pl, root);
  await pl.evaluate(() => { window.SHL_TRIP._t.setMode('off'); const G = window.SHL; G.selectDest('chakou'); G.travel(); G.toMap(); window.SHL_TRIP._t.setMode('full'); });
  const lo = await replay(pl, { t1: await pl.evaluate(() => window.SHL._k.HOOKS.lastTrip.t1 + 90) });
  const loop = await pl.evaluate(async () => { const xs = []; for (let i = 0; i < 300 && window.SHL_TRIP.playing(); i++) { const s = window.SHL_TRIP.state(), w = document.querySelector('[data-testid=walker-pc]'); xs.push([Math.round(s.t * 1000) / 1000, w.style.transform]); await new Promise((r) => requestAnimationFrame(r)); } return xs; });
  const flat = loop.filter((q, i) => i && q[0] === loop[i - 1][0]), moved = new Set(flat.map((q) => q[1])).size;
  check('迷路（大霧多走 1.5 小時）：路線中段停在同一點繞一圈（' + flat.length + ' 幀、' + moved + ' 個不同位置）', lo && lo.lost && flat.length > 10 && moved > 5, { lost: lo && lo.lost, flat: flat.length, moved });
  // 鏡頭：拉到最近、路線超出畫面時跟著小人走
  await pl.evaluate(() => { const G = window.SHL; G.toMap(); }); await setView(pl, 181, 136, 32); await idle(pl);
  const v0 = await view(pl);
  await go(pl, 'yizhan');
  const fol = await pl.evaluate(async () => { const out = []; for (let i = 0; i < 400 && window.SHL_TRIP.playing(); i++) { out.push(window.SHL_WMAP.view().cx); await new Promise((r) => requestAnimationFrame(r)); } return { follow: true, min: Math.min(...out), max: Math.max(...out) }; });
  check('鏡頭：倍率 32 看不到整條路，跟著小人往西平移（中心 ' + v0.cx.toFixed(1) + ' → ' + fol.min.toFixed(1) + '）', fol.min < v0.cx - 3, { v0: v0.cx, fol });
  // 選單：完整／快／不演，存 localStorage
  await pl.evaluate(() => { window.SHL_TRIP._t.setMode('full'); window.SHL.setOverlay('menu'); });
  await pl.waitForSelector('[data-testid=trip-mode]');
  const m1 = await pl.textContent('[data-testid=trip-mode]'); await pl.click('[data-testid=trip-mode]');
  const m2 = await pl.textContent('[data-testid=trip-mode]'), saved = await pl.evaluate(() => localStorage.getItem('shl-trip'));
  await pl.click('[data-testid=trip-mode]'); const m3 = await pl.textContent('[data-testid=trip-mode]');
  await pl.click('[data-testid=trip-mode]'); const m4 = await pl.textContent('[data-testid=trip-mode]');
  check('選單一項「趕路演出」：完整→快→不演→完整，存在 localStorage', /完整/.test(m1) && /快/.test(m2) && saved === 'fast' && /不演/.test(m3) && /完整/.test(m4), { m1, m2, saved, m3, m4 });
  await pl.evaluate(() => { window.SHL.setOverlay(null); window.SHL_TRIP._t.setMode('fast'); window.SHL.toMap(); });
  await setView(pl, 168, 140, 12); await idle(pl);
  await go(pl, 'huiyao'); const pf = await playOut(pl);
  check('「快」：同一段 2 小時路播一半長（' + (pf.ms / 1000).toFixed(2) + ' 秒）', Math.abs(pf.ms - 1200) <= 250, pf.ms);
  await ctxL.close();

  // ===== 5. fx=0、?art=0、停用 WebGL：點位與趕路結果相同 =====
  const runTrip = async (q, init) => {
    const c = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    if (init) await c.addInitScript(init);
    const p = await c.newPage(); watch(p);
    await open(p, root + q);
    const before = await p.evaluate(() => ({ marks: window.SHL_WMAP.points().map((q) => q.id).sort().join(','), st: document.querySelector('.wmap').className }));   // DEV-ART2-f：水墨的預設視野框得比較近，比「輿圖上有哪些點」
    const g = await go(p, 'yizhan');
    const mid = await p.evaluate(() => { const w = document.querySelector('[data-testid=walker-pc]'), img = w && w.querySelector('img'); return { w: !!w, img: !!img && !!img.getAttribute('src') && getComputedStyle(img).visibility !== 'hidden' && img.naturalWidth > 0 }; });
    const pp = g.playing ? await playOut(p) : { ms: 0, scene: await p.evaluate(() => document.getElementById('col-center').dataset.scene) };
    const end = await p.evaluate(() => ({ loc: window.SHL.state.loc, t: window.SHL.state.t, food: Math.round(window.SHL.state.food * 100) / 100, log: window.SHL.state.log.slice(-1)[0].text }));
    await c.close();
    return { before, g, mid, pp: { ms: pp.ms, scene: pp.scene }, end };
  };
  const rStage = await runTrip('');
  const rFx0 = await runTrip('&fx=0');
  const rArt0 = await runTrip('&art=0');
  const rNoGL = await runTrip('', () => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, o) { return /webgl/.test(t) ? null : g.call(this, t, o); }; });
  check('[驗收 6] fx=0：不播小人、travel() 一結算畫面就是城鎮', !rFx0.g.playing && rFx0.g.scene === 'town' && rFx0.pp.scene === 'town', rFx0.g);
  check('[驗收 7] ?art=0：像素地圖，小人用 DOM 小圖沿路走（' + (rArt0.pp.ms / 1000).toFixed(1) + ' 秒），播完到城鎮', !/\bink\b/.test(rArt0.before.st) && rArt0.g.playing && rArt0.mid.img && rArt0.pp.scene === 'town' && Math.abs(rArt0.pp.ms - 2400) <= 400, rArt0);
  check('[驗收 7] 停用 WebGL：退回像素地圖，小人同樣用 DOM 走', !/\bink\b/.test(rNoGL.before.st) && rNoGL.g.playing && rNoGL.mid.img && rNoGL.pp.scene === 'town', rNoGL);
  check('[驗收 7] 四種情況（水墨、fx=0、art=0、無 WebGL）點位相同、趕路結果（地點、時刻、飽食、日誌）相同', [rFx0, rArt0, rNoGL].every((r) => r.before.marks === rStage.before.marks && JSON.stringify(r.end) === JSON.stringify(rStage.end)), { stage: rStage.end, fx0: rFx0.end, art0: rArt0.end, nogl: rNoGL.end, marks: [rStage.before.marks, rArt0.before.marks] });
  check('水墨時小人也是 DOM 小圖（畫在路線上面，不被 SVG 的路蓋住）', rStage.mid.img, rStage.mid);

  // ===== 6. 效能：立牌上場之後縮放拖曳 =====
  const ctxP = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const pp = await ctxP.newPage(); watch(pp);
  await open(pp, root + '&fx=0');
  await setView(pp, 160, 146, 16); await idle(pp);
  const rec = () => pp.evaluate(() => { window.__fr = []; let last = performance.now(); const f = (t) => { window.__fr.push(t - last); last = t; if (window.__fr.length < 2000 && window.__rec) requestAnimationFrame(f); }; window.__rec = true; requestAnimationFrame(f); });
  const stop = () => pp.evaluate(() => { window.__rec = false; return window.__fr.slice(1); });
  const box = await pp.locator('[data-testid=worldmap]').boundingBox();
  await rec();
  await pp.mouse.move(box.x + 300, box.y + 400); await pp.mouse.down();
  for (let i = 1; i <= 30; i++) { await pp.mouse.move(box.x + 300 + i * 6, box.y + 400 - i * 3); await pp.waitForTimeout(16); }
  const dragF = await stop(); await pp.mouse.up(); await idle(pp);
  await rec(); await pp.click('[data-testid=btn-zoom-out]'); for (let i = 0; i < 100 && (await view(pp)).anim; i++) await pp.waitForTimeout(20);
  const zoomF = await stop(); await idle(pp);
  const dm = Math.round(Math.max(...dragF)), zm = Math.round(Math.max(...zoomF));
  check('[驗收 8] 立牌上場後，底圖快取之後拖曳（' + dragF.length + ' 幀，最長 ' + dm + 'ms）與縮放（最長 ' + zm + 'ms）沒有超過 50ms 的一幀', dm <= 50 && zm <= 50 && dragF.length > 10, { dm, zm });
  const noRedraw = await pp.evaluate(async () => { const b0 = window.SHL_STAGE.stats.base; window.SHL_MAP_STAND.place(window.SHL_WMAP_INK.drawn()); window.SHL_STAGE.render(); await new Promise((r) => setTimeout(r, 300)); return { busy: window.SHL_WMAP_INK.busy(), same: window.SHL_STAGE.stats.base === b0 }; });
  check('擺立牌不會讓底圖重畫（底圖只在視角停下時畫）', !noRedraw.busy && noRedraw.same, noRedraw);
  await ctxP.close();

  // ===== 7. 給製作人看的截圖（1280×720、deviceScaleFactor 1） =====
  if (WANT_SHOTS) {
    fs.mkdirSync(SHOTS, { recursive: true });
    const cx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    const p = await cx.newPage(); watch(p);
    await open(p, root);
    const shot = async (f) => { await p.mouse.move(1270, 715); await p.screenshot({ path: path.join(SHOTS, f), type: 'jpeg', quality: 86 }); console.log('SHOT  ' + f); };   // JPEG：一張約 200KB（PNG 一張 1MB 多，repo 太胖）
    const at = async (h, wx) => { await p.evaluate(([h, wx]) => { const S = window.SHL.state; S.t = Math.floor(S.t / 1440) * 1440 + h * 60; window.SHL_TIME._force(wx ? { wx } : {}); window.SHL._k.emit(); }, [h, wx]); };
    let n = 1; const nn = () => String(n++).padStart(2, '0');
    for (const [nm, x, y, z] of [['z06-whole', 160, 146, 6], ['z12-mid', 160, 146, 12], ['z24-near', 152, 147, 24]]) { await at(10); await setView(p, x, y, z); await idle(p); await p.waitForTimeout(200); await shot('devart2c-' + nn() + '-day-' + nm + '.jpg'); }
    for (const [nm, h, wx] of [['dusk', 18], ['night', 22], ['rain', 12, 'rain']]) { await setView(p, 160, 146, 12); await at(h, wx); await p.waitForTimeout(100); await idle(p); await p.waitForTimeout(200); await shot('devart2c-' + nn() + '-' + nm + '-z12-mid.jpg'); }
    await at(22); await setView(p, 176, 140, 24); await idle(p); await p.waitForTimeout(200); await shot('devart2c-' + nn() + '-night-z24-huiyao.jpg');
    await at(10); await setView(p, 168, 142, 16); await idle(p);
    await p.evaluate(() => { const G = window.SHL; G.selectDest('chishi'); G.travel(); }); await p.waitForTimeout(1500); await shot('devart2c-' + nn() + '-walker-day.jpg'); await skipClick(p);
    await p.evaluate(() => { window.SHL.toMap(); }); await at(21); await setView(p, 168, 142, 16); await idle(p);
    await p.evaluate(() => { const G = window.SHL; G.selectDest('huiyao'); G.travel(); }); await p.waitForTimeout(1600); await shot('devart2c-' + nn() + '-walker-night-lantern.jpg'); await skipClick(p);
    // 路上事件停下
    await p.evaluate(() => { const G = window.SHL, S = G.state; S.t = Math.floor(S.t / 1440) * 1440 + 600; window.SHL_TIME._force({}); window.SHL_TRIP._t.setMode('off'); for (let i = 0; i < 80; i++) { G.toMap(); G.selectDest(S.loc === 'chakou' ? 'chishi' : 'chakou'); G.travel(); if (S.scene === 'event') break; if (S.scene !== 'wild' && S.scene !== 'map') { S.scene = 'map'; S.event = null; S.combat = null; } } window.SHL_TRIP._t.setMode('full'); window.SHL_WMAP.setView({ cx: 165, cy: 146, z: 16 }, 0); });
    await replay(p); await p.waitForFunction(() => { const s = window.SHL_TRIP.state(); return !s || s.prog >= s.walk + 0.1; }, null, { timeout: 8000 });
    await shot('devart2c-' + nn() + '-event-stop.jpg'); await playOut(p);
    await cx.close();
    const ca = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    const pa = await ca.newPage(); watch(pa);
    await open(pa, root + '&art=0'); await setView(pa, 168, 142, 12); await idle(pa); await pa.waitForTimeout(400);
    await pa.evaluate(() => { const G = window.SHL; G.selectDest('chishi'); G.travel(); }); await pa.waitForTimeout(1500);
    await pa.mouse.move(1270, 715); await pa.screenshot({ path: path.join(SHOTS, 'devart2c-' + nn() + '-art0-walker.jpg'), type: 'jpeg', quality: 86 }); console.log('SHOT  art0');
    await ca.close();
  }

  check('console 0 error', consoleErrors.length === 0, consoleErrors.slice(0, 5));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS' + (pass === results.length ? '' : '，' + (results.length - pass) + ' FAIL'));
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
