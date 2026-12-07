/* 《山海錄》DEV-ART2-d：赤石廢礦與灰窯鎮的地方場景（Node + Playwright，headless Chromium）。
 * 用法：node tests/e2e-devart2d.js [--shots]
 *   --shots  另存給製作人看的截圖（1280×720、JPEG、每張 ≤250KB）至 docs/evidence/shots-devart2d-1130/
 * 涵蓋（SPEC-ART2 第 4 節地方場景、5.1–5.4、6.6、7.3–7.4、8.1–8.2；驗收 7、8、9、10）：
 *   赤石廢礦：舞台畫在野外畫面底下；5 個小地點（4＋本區）各一張立牌、依遠近排、越遠越小；spot-* 名牌立在立牌上、點得到、行為照舊（區內走動）；
 *     目前所在的那個亮、主角站在旁邊；採集點與營火排在那張立牌腳下；下方 act-* 照舊。
 *   灰窯鎮：7 棟建築＋鎮口＋井是從平面圖切出來的立牌；bld-* 可點區對到立牌、點了照樣進建築；街上有名字的人、路人照透視挪位，路人換成走路幀；
 *     鎮外的棚戶、稅卡在舞台邊緣，點了是區內走動。可點的東西彼此不重疊、點中心點得到自己。
 *   區內走動（不帶 fx=0）：小人從原本的立牌走到新的立牌，長度照趕路公式、選單「快」減半、「不演」不播；點一下 100ms 內跳完；fx=0 不播；
 *     結算（時刻、體力、地點）跟 fx=0 一樣；走動途中沒有超過 50ms 的一幀（頭 3 幀除外）。
 *   時辰：夜裡整個舞台壓暗、燈有暖光；?art=0 退回原本的像素畫面（小地點列照舊、點了照樣走）；其他區與城鎮不動；console 0 error。 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const SHOTS = path.join(ROOT, 'docs/evidence/shots-devart2d-1130');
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
async function stReady(page) { for (let i = 0; i < 300; i++) { const s = await page.evaluate(() => (window.SHL_STAGE ? window.SHL_STAGE.status() : 'off')); if (s === 'ready' || s === 'failed' || s === 'off') return s; await page.waitForTimeout(40); } return 'timeout'; }
// 等地方場景畫好（舞台接上、地面畫好）
async function lcReady(page) { for (let i = 0; i < 200; i++) { const s = await page.evaluate(() => { const q = window.SHL_LOCAL.state(); return q && q.stage && q.ground; }); if (s) return true; await page.waitForTimeout(30); } return false; }
// 直接站到某處（只給畫面看：換 loc 與 scene、重畫）
const at = (page, id, hour) => page.evaluate(([id, hour]) => { const G = window.SHL, S = G.state; if (hour !== undefined) S.t = Math.floor(S.t / 1440) * 1440 + hour * 60; S.loc = id; S.townTab = null; S.street = null; S.overlay = null; S.scene = window.SHL_DATA.PLACES[id] ? 'town' : 'wild'; G._k.emit(); }, [id, hour]);
async function open(page, url) { await page.goto(url); await page.waitForSelector('[data-testid=town]'); await stReady(page); }
// 可點的東西：中心點點得到自己、彼此的外框不重疊
const clickCheck = (page, sel) => page.evaluate((sel) => {
  const els = Array.from(document.querySelectorAll(sel)).filter((e) => e.offsetParent !== null), bad = [], over = [];
  const rs = els.map((e) => { const r = e.getBoundingClientRect(); return { id: e.dataset.testid || e.className, r }; });
  els.forEach((e, i) => { const r = rs[i].r, t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!t || !(t === e || e.contains(t))) bad.push([rs[i].id, t && (t.dataset.testid || t.className)]); });
  for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) { const a = rs[i].r, b = rs[j].r; if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) over.push([rs[i].id, rs[j].id]); }
  return { n: els.length, bad, over };
}, sel);
// 等區內走動播完：回傳毫秒與每幀間隔
const walkOut = (page, maxMs) => page.evaluate((maxMs) => new Promise((res) => {
  const t0 = performance.now(), fr = [], ts = []; let last = t0;
  const f = (t) => {
    fr.push(t - last); last = t;
    const e = document.querySelector('[data-testid=walker-pc]'); if (e) ts.push(+e.dataset.t);
    if (!window.SHL_LOCAL.walking() || performance.now() - t0 > maxMs) return res({ ms: Math.round(performance.now() - t0), fr: fr.slice(3), ts });
    requestAnimationFrame(f);
  };
  requestAnimationFrame(f);
}), maxMs || 8000);

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/index.html?seed=' + SEED + '&fresh=1&origin=drifter&walk=0';
  const browser = await chromium.launch();
  const consoleErrors = [];
  const watch = (page) => { page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); }); page.on('pageerror', (e) => consoleErrors.push('pageerror: ' + e.message)); };
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });

  // ===== 1. 赤石廢礦（fx=0） =====
  const pg = await ctx.newPage(); watch(pg);
  await open(pg, base + '&fx=0');
  await at(pg, 'chishi', 10); await lcReady(pg);
  const c1 = await pg.evaluate(() => {
    const st = window.SHL_LOCAL.state(), el = document.querySelector('[data-testid=wild]'), er = el.getBoundingClientRect(), cvs = el.querySelector('[data-testid=stage]');
    const spots = Array.from(el.querySelectorAll('[data-testid^=spot-]')).map((b) => { const r = b.getBoundingClientRect(), s = st.spots.find((q) => q.id === b.dataset.v); return { id: b.dataset.v, cur: b.getAttribute('aria-current') === 'true', cx: Math.round(r.left - er.left + r.width / 2), by: Math.round(r.bottom - er.top), s }; });
    const here = st.spots.find((q) => q.id === st.here), pc = el.querySelector('[data-testid=local-pc]').getBoundingClientRect();
    const gpt = Array.from(el.querySelectorAll('.gpt')).map((e) => { const r = e.getBoundingClientRect(); return { id: e.dataset.testid || 'fire', x: Math.round(r.left - er.left + r.width / 2), y: Math.round(r.top - er.top) }; });
    const cr = cvs && cvs.getBoundingClientRect();
    return { cover: !!cr && cr.left <= er.left && cr.top <= er.top && cr.right >= er.right && cr.bottom >= er.bottom, st, spots, here, gpt, nPts: window.SHL.wildPoints('chishi').length, canvas: !!cvs && cvs.parentNode === el, local: !!el.querySelector('[data-testid=local]'), lc: el.classList.contains('lc'), bg: getComputedStyle(el).backgroundImage, acts: document.querySelectorAll('[data-testid=wild-acts] [data-testid^=act-]').length, pc: { x: Math.round(pc.left - er.left + pc.width / 2), y: Math.round(pc.bottom - er.top) } };
  });
  check('赤石廢礦：舞台畫布掛在野外畫面底下、蓋滿上半部（原本的側視背景在它底下），外框 local、裡面照舊 wild', c1.canvas && c1.cover && c1.local && c1.lc && c1.st.area === 'chishi' && c1.st.stage, { cover: c1.cover, st: c1.st.area });
  check('小地點 5 個（4＋本區）各一張立牌：spot-* 名牌立在自己的立牌上方（水平對齊 ±2px）', c1.spots.length === 5 && c1.spots.every((o) => o.s && o.s.w > 40 && Math.abs(o.cx - (o.s.x + o.s.w / 2)) <= 2 && o.by <= o.s.y + o.s.h), c1.spots.map((o) => [o.id, o.cx, o.s && o.s.x + o.s.w / 2]));
  const far = c1.st.spots.filter((q) => ['chishi', 'yk11', 'yk06'].includes(q.id)), near = c1.st.spots.filter((q) => ['yk08', 'yk12'].includes(q.id));
  check('依遠近排：遠的三個腳底在上、放大倍數比近的兩個小', Math.max(...far.map((q) => q.y + q.h)) < Math.min(...near.map((q) => q.y + q.h)) && Math.max(...far.map((q) => q.k)) < Math.min(...near.map((q) => q.k)), c1.st.spots.map((q) => [q.id, q.y + q.h, q.k]));
  check('目前所在（赤石廢礦）的名牌亮著、主角站在那張立牌旁', c1.spots.filter((o) => o.cur).map((o) => o.id).join() === 'chishi' && Math.abs(c1.pc.y - (c1.here.y + c1.here.h)) <= 6 && Math.abs(c1.pc.x - (c1.here.x + c1.here.w / 2)) < c1.here.w / 2 + 60, { pc: c1.pc, here: c1.here });
  check('採集點只顯示這個小地點自己的（' + c1.nPts + ' 個）＋營火，排在那張立牌腳下', c1.gpt.length === c1.nPts + 1 && c1.gpt.every((g) => g.y >= c1.here.y + c1.here.h && g.y < c1.here.y + c1.here.h + 40), c1.gpt);
  check('下方行動鈕照舊（act-* 6 個＋探查）', c1.acts === 6, c1.acts);
  const k1 = await clickCheck(pg, '[data-testid=wild] [data-testid^=spot-], [data-testid=wild] .gpt, [data-testid=wild] [data-testid=btn-leave], [data-testid=wild] [data-testid=btn-sky]');
  check('可點的東西（名牌、採集點、營火、離開、看天色）點中心點得到自己、彼此不重疊', k1.bad.length === 0 && k1.over.length === 0 && k1.n >= 12, k1);
  // 採集照舊
  const g1 = await pg.evaluate(() => { const S = window.SHL.state; return { t: S.t, n: window.SHL.nodeState('chishi').pts.m1 }; });
  await pg.click('[data-testid=gpt-m1]');
  const g2 = await pg.evaluate(() => { const S = window.SHL.state; return { t: S.t, n: window.SHL.nodeState('chishi').pts.m1, loc: S.loc }; });
  check('點採集點照舊（花時間、少一份、人還在原地）', g2.t > g1.t && g2.n === g1.n - 1 && g2.loc === 'chishi', [g1, g2]);
  // 點別的小地點＝區內走動（fx=0：不播、直接換）
  const w0 = await pg.evaluate(() => { const S = window.SHL.state; return { t: S.t, fat: S.fat }; });
  await pg.click('[data-testid=spot-yk08]');
  const w1 = await pg.evaluate(() => { const S = window.SHL.state, st = window.SHL_LOCAL.state(); return { loc: S.loc, t: S.t, fat: S.fat, walking: window.SHL_LOCAL.walking(), wpc: !!document.querySelector('[data-testid=walker-pc]'), veil: !!document.querySelector('[data-testid=local-veil]'), here: st && st.here, cur: (document.querySelector('[data-testid=wild] [aria-current=true]') || {}).dataset }; });
  check('fx=0：點 spot-yk08 直接走到赤石礦戶（花時間），沒有小人、沒有幕', w1.loc === 'yk08' && w1.t > w0.t && !w1.walking && !w1.wpc && !w1.veil && w1.here === 'yk08' && w1.cur && w1.cur.v === 'yk08', w1);
  const b8 = await pg.evaluate(() => { const st = window.SHL_LOCAL.state(), h = st.spots.find((q) => q.id === 'yk08'), er = document.querySelector('[data-testid=wild]').getBoundingClientRect(); return { h, b: Array.from(document.querySelectorAll('[data-testid=wild] > .bld')).map((e) => { const r = e.getBoundingClientRect(); return { id: e.dataset.testid, x: r.left - er.left, y: r.top - er.top, w: r.width }; }) }; });
  check('這個小地點的建築（矮屋、收料）小牌子疊在礦戶立牌旁', b8.b.length === 2 && b8.b.every((o) => o.x >= b8.h.x + b8.h.w - 2 && o.x < b8.h.x + b8.h.w + 30), b8);
  const k2 = await clickCheck(pg, '[data-testid=wild] [data-testid^=spot-], [data-testid=wild] .gpt, [data-testid=wild] > .bld');
  check('礦戶：名牌、營火、建築小牌子點得到自己、不重疊', k2.bad.length === 0 && k2.over.length === 0, k2);

  // ===== 2. 夜裡、天候 =====
  await at(pg, 'chishi', 22); await lcReady(pg);
  const n1 = await pg.evaluate(() => { const ST = window.SHL_STAGE, el = document.querySelector('[data-testid=wild]'); return { mood: el.getAttribute('data-mood'), key: ST.moodKey(), f: !!ST.moodFilter(), tilt: (ST.layer('tilt').filters || []).length, glow: ST.layer('light').children.length, pcNight: el.querySelector('[data-testid=local-pc]').classList.contains('night') }; });
  check('夜裡：舞台壓暗（調色掛在地面與立牌）、坑燈與窗有暖光、主角提燈', /night/.test(n1.mood) && n1.f && n1.tilt === 1 && n1.glow >= 3 && n1.pcNight, n1);
  await at(pg, 'chishi', 10); await lcReady(pg);
  const d1 = await pg.evaluate(() => ({ f: window.SHL_STAGE.moodFilter(), glow: window.SHL_STAGE.layer('light').children.length }));
  check('白天：不調色、沒有暖光', !d1.f && d1.glow === 0, d1);
  await pg.evaluate(() => { window.SHL_TIME._force({ wx: 'fog' }); window.SHL._k.emit(); }); await lcReady(pg);
  const f1 = await pg.evaluate(() => ({ key: window.SHL_STAGE.moodKey(), depth: window.SHL_STAGE.layer('depth').children.length }));
  check('起霧：霧烤成一層蓋在立牌上', /fog/.test(f1.key) && f1.depth >= 1, f1);
  await pg.evaluate(() => { window.SHL_TIME._force({}); window.SHL._k.emit(); });

  // ===== 3. 灰窯鎮（fx=0） =====
  await at(pg, 'huiyao', 10); await lcReady(pg);
  const t1 = await pg.evaluate(() => {
    const st = window.SHL_LOCAL.state(), el = document.querySelector('[data-testid=town]'), er = el.getBoundingClientRect(), B = window.SHL.place().buildings;
    const box = (sel) => { const e = el.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return { x: Math.round(r.left - er.left), y: Math.round(r.top - er.top), w: Math.round(r.width), h: Math.round(r.height) }; };
    return { st, B, blds: B.concat(['gate']).map((b) => ({ id: b, dom: box('[data-testid="bld-' + b + '"]'), s: st.blds.find((q) => q.id === b) })), canvas: !!el.querySelector('[data-testid=stage]'), spots: Array.from(el.querySelectorAll('[data-testid^=spot-]')).map((e) => [e.dataset.v, Math.round(e.getBoundingClientRect().left - er.left)]) };
  });
  check('灰窯鎮：7 棟建築＋鎮口都有立牌（從平面圖切出來），另有井', t1.canvas && t1.B.length === 7 && t1.blds.every((o) => o.s && o.dom) && t1.st.built.indexOf('|true') > 0, t1.blds.map((o) => o.id));
  check('bld-* 可點區對到建築立牌（外框 ±1px）', t1.blds.every((o) => Math.abs(o.dom.x - o.s.x) <= 1 && Math.abs(o.dom.y - o.s.y) <= 1 && Math.abs(o.dom.w - o.s.w) <= 1 && Math.abs(o.dom.h - o.s.h) <= 1), t1.blds.filter((o) => Math.abs(o.dom.x - o.s.x) > 1).slice(0, 3));
  check('鎮外的棚戶、稅卡在舞台左右邊緣（名牌 spot-gd12 在左、spot-gd11 在右）', t1.spots.length === 3 && t1.spots.find((s) => s[0] === 'gd12')[1] < 120 && t1.spots.find((s) => s[0] === 'gd11')[1] > 640, t1.spots);
  const k3 = await clickCheck(pg, '[data-testid=town] [data-testid^=bld-], [data-testid=town] [data-testid^=npc-], [data-testid=town] [data-testid^=spot-], [data-testid=town] [data-testid=btn-leave]');
  const k3o = k3.over.filter((q) => q.join() !== 'bld-hy_leather,bld-gate');   // 平面圖上皮匠鋪與鎮口的外框原本就疊了一角
  check('街上可點的東西（建築、鎮口、有名字的人、名牌、離開）點中心點得到自己、彼此不重疊（皮匠鋪與鎮口原本就疊一角）', k3.bad.length === 0 && k3o.length === 0 && k3.n >= 12, k3);
  await pg.click('[data-testid=bld-hy_inn]');
  check('點建築立牌＝進建築（跟現在一樣）', await pg.evaluate(() => window.SHL.state.townTab === 'hy_inn'));
  await pg.evaluate(() => window.SHL.setTab(null));
  check('進了建築舞台拿下、回到街上再接回', await pg.evaluate(() => !!document.querySelector('[data-testid=town] [data-testid=stage]') && window.SHL_LOCAL.state().here === 'huiyao'));
  await pg.click('[data-testid=spot-gd12]');
  const e1 = await pg.evaluate(() => { const S = window.SHL.state, st = window.SHL_LOCAL.state(); return { loc: S.loc, scene: S.scene, view: st && st.view, here: st && st.here, canvas: !!document.querySelector('[data-testid=wild] [data-testid=stage]') }; });
  check('點 spot-gd12＝區內走動到窯工棚戶；那裡是野外畫面、舞台照樣是灰窯鎮（鎮外一角）', e1.loc === 'gd12' && e1.scene === 'wild' && e1.view === 'edge' && e1.here === 'gd12' && e1.canvas, e1);
  const k4 = await clickCheck(pg, '[data-testid=wild] [data-testid^=spot-], [data-testid=wild] .gpt, [data-testid=wild] > .bld');
  check('鎮外一角：名牌、營火、棚戶的建築小牌子點得到自己、不重疊', k4.bad.length === 0 && k4.over.length === 0, k4);
  await pg.click('[data-testid=spot-huiyao]');
  const back = await pg.evaluate(() => { const S = window.SHL.state; return { loc: S.loc, scene: S.scene, log: S.log.slice(-2).map((l) => l.text) }; });
  check('點 spot-huiyao 走回鎮上（到了可能遇上鎮民搭話）', back.loc === 'huiyao' && (back.scene === 'town' || back.scene === 'event'), back);
  await pg.evaluate(() => { const S = window.SHL.state; S.event = null; S.scene = 'town'; window.SHL._k.emit(); });

  // ===== 4. 其他區、城鎮不動；地圖來回不殘留 =====
  const other = await pg.evaluate(() => {
    const G = window.SHL, S = G.state, out = {};
    [['yizhan', 'town'], ['fuzhao', 'wild'], ['qingwu', 'wild']].forEach(([id, sc]) => { S.loc = id; S.scene = sc; S.townTab = null; G._k.emit(); const el = document.querySelector(sc === 'town' ? '[data-testid=town]' : '[data-testid=wild]'); out[id] = { local: !!document.querySelector('[data-testid=local]'), lc: el.classList.contains('lc'), canvas: !!el.querySelector('[data-testid=stage]') }; });
    S.loc = 'huiyao'; S.scene = 'town'; G._k.emit();
    return out;
  });
  check('其他區與城鎮照舊畫面（驛站、腐骨沼、青霧藥林沒有地方場景）', Object.values(other).every((o) => !o.local && !o.lc && !o.canvas), other);
  await lcReady(pg);
  await pg.evaluate(() => window.SHL.toMap()); await pg.waitForSelector('[data-testid=worldmap]');
  for (let i = 0; i < 200 && await pg.evaluate(() => window.SHL_WMAP_INK.busy()); i++) await pg.waitForTimeout(40);
  const m1 = await pg.evaluate(() => ({ canvasInMap: !!document.querySelector('.wmap [data-testid=stage]'), ground: window.SHL_STAGE.layer('ground').visible, tilt: window.SHL_STAGE.layer('tilt').children.length, stands: window.SHL_MAP_STAND.list().length }));
  check('打開輿圖：畫布接回輿圖、地方場景的地面與立牌拿掉、輿圖立牌回來', m1.canvasInMap && m1.ground && m1.tilt === 0 && m1.stands > 0, m1);
  await pg.evaluate(() => window.SHL.enterHere ? window.SHL.enterHere() : null);
  await pg.evaluate(() => { const S = window.SHL.state; S.scene = 'town'; window.SHL._k.emit(); }); await lcReady(pg);
  check('回到鎮上：輿圖立牌拿下、地方場景接回', await pg.evaluate(() => window.SHL_MAP_STAND.list().length === 0 && !window.SHL_STAGE.layer('ground').visible && !!document.querySelector('[data-testid=town] [data-testid=stage]')));
  await pg.close();

  // ===== 5. 區內走動的小人（不帶 fx=0） =====
  const pf = await ctx.newPage(); watch(pf);
  await open(pf, base);
  await at(pf, 'chishi', 10); await lcReady(pf);
  await pf.click('[data-testid=spot-yk12]');
  const ws = await pf.evaluate(() => { const T = window.SHL._k.HOOKS.lastTrip, e = document.querySelector('[data-testid=walker-pc]'); return { walking: window.SHL_LOCAL.walking(), L: window.SHL_LOCAL.state().walk.L, exp: window.SHL_TRIP._t.lengthOf(T.hours), hours: T.hours, el: !!e, veil: !!document.querySelector('[data-testid=local-veil]'), loc: window.SHL.state.loc, trip: window.SHL_TRIP.playing() }; });
  check('不帶 fx=0：點 spot-yk12 → 小人（walker-pc）開始走，長度照趕路公式（' + ws.hours + ' 小時 → ' + ws.exp + ' 秒）；輿圖的趕路不播', ws.walking && ws.el && ws.veil && Math.abs(ws.L - ws.exp) < 1e-6 && ws.loc === 'yk12' && !ws.trip, ws);
  const wo = await walkOut(pf);
  const fmax = Math.max(...wo.fr), fat = wo.fr.findIndex((x) => x === fmax);
  check('走完約 ' + ws.exp + ' 秒（實際 ' + wo.ms + 'ms，±300ms），data-t 從 0 走到 1', Math.abs(wo.ms - ws.exp * 1000) <= 300 && wo.ts.length > 10 && wo.ts[0] < 0.2 && wo.ts[wo.ts.length - 1] > 0.85 && wo.ts.every((v, i) => !i || v >= wo.ts[i - 1]), { ms: wo.ms, first: wo.ts[0], last: wo.ts[wo.ts.length - 1] });
  check('走動途中沒有超過 50ms 的一幀（頭 3 幀除外；最長 ' + Math.round(fmax) + 'ms）', fmax <= 50, { at: fat + 3, of: wo.fr.length + 3, long: wo.fr.filter((x) => x > 50).map(Math.round) });
  const we = await pf.evaluate(() => { const st = window.SHL_LOCAL.state(), h = st.spots.find((q) => q.id === 'yk12'), er = document.querySelector('[data-testid=wild]').getBoundingClientRect(), p = document.querySelector('[data-testid=local-pc]').getBoundingClientRect(); return { here: st.here, pcY: Math.round(p.bottom - er.top), foot: h.y + h.h, veil: !!document.querySelector('[data-testid=local-veil]'), gpt: getComputedStyle(document.querySelector('[data-testid=wild] .gpt')).visibility }; });
  check('走到：主角站在南坑立牌旁、幕拿掉、採集點出現', we.here === 'yk12' && Math.abs(we.pcY - we.foot) <= 6 && !we.veil && we.gpt === 'visible', we);
  // 跳過
  await pf.click('[data-testid=spot-chishi]');
  const sk = await pf.evaluate(() => { const v = document.querySelector('[data-testid=local-veil]'); if (!v) return null; const t = performance.now(); v.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); return { ms: Math.round(performance.now() - t), walking: window.SHL_LOCAL.walking(), veil: !!document.querySelector('[data-testid=local-veil]'), loc: window.SHL.state.loc }; });
  check('點一下 100ms 內跳完', sk && sk.ms < 100 && !sk.walking && !sk.veil && sk.loc === 'chishi', sk);
  await pf.click('[data-testid=spot-yk06]');
  await pf.keyboard.press('Escape');
  check('Esc 跳完', await pf.evaluate(() => !window.SHL_LOCAL.walking() && window.SHL.state.loc === 'yk06'));
  // 選單：快＝一半；不演＝不播
  await pf.evaluate(() => window.SHL_TRIP._t.setMode('fast'));
  await pf.click('[data-testid=spot-chishi]');
  const fast = await pf.evaluate(() => { const T = window.SHL._k.HOOKS.lastTrip; return { L: window.SHL_LOCAL.state().walk.L, full: Math.min(5, Math.max(1.2, 0.9 * T.hours + 0.6)) }; });
  await walkOut(pf);
  check('選單「趕路演出：快」：區內走動也減半', Math.abs(fast.L - fast.full / 2) < 1e-6, fast);
  await pf.evaluate(() => window.SHL_TRIP._t.setMode('off'));
  await pf.click('[data-testid=spot-yk11]');
  check('選單「不演」：區內走動不播', await pf.evaluate(() => !window.SHL_LOCAL.walking() && !document.querySelector('[data-testid=walker-pc]') && window.SHL.state.loc === 'yk11'));
  await pf.evaluate(() => window.SHL_TRIP._t.setMode('full'));
  // 鎮上→棚戶（鎮外一角的視角）、截一張走動途中
  await at(pf, 'huiyao', 10); await lcReady(pf);
  await pf.click('[data-testid=spot-gd12]');
  const tw = await pf.evaluate(() => ({ walking: window.SHL_LOCAL.walking(), view: window.SHL_LOCAL.state().view }));
  if (WANT_SHOTS) { await pf.waitForTimeout(500); await pf.mouse.move(1270, 715); }
  let midShot = null;
  if (WANT_SHOTS) midShot = await pf.screenshot({ type: 'jpeg', quality: 82 });
  await walkOut(pf);
  check('鎮上點 spot-gd12：小人從鎮口走到鎮外的棚戶', tw.walking && tw.view === 'edge', tw);
  // 規則不動：同一個種子、同樣走兩步，fx=0 與否的結算一樣
  const rule = async (q) => {
    const p = await ctx.newPage(); watch(p); await open(p, base + q); await at(p, 'chishi', 10); await lcReady(p);
    for (const id of ['yk08', 'yk11']) { await p.click('[data-testid=spot-' + id + ']'); await p.evaluate(() => new Promise((r) => { const f = () => (window.SHL_LOCAL.walking() ? setTimeout(f, 50) : r()); f(); })); }
    const o = await p.evaluate(() => { const S = window.SHL.state; return { loc: S.loc, t: S.t, fat: S.fat, hp: S.hp, food: S.food }; }); await p.close(); return o;
  };
  const r0 = await rule('&fx=0'), r1 = await rule('');
  check('規則不動：同一個種子走兩步，播不播小人結算都一樣（地點、時刻、疲累、生命、飽食）', JSON.stringify(r0) === JSON.stringify(r1), [r0, r1]);
  await pf.close();

  // ===== 6. 街上路人（walk 開著）：照透視挪位、換走路幀 =====
  const pw = await ctx.newPage(); watch(pw);
  await open(pw, base.replace('&walk=0', '') + '&fx=0');
  await lcReady(pw);
  const wk = await pw.evaluate(() => new Promise((res) => {
    const els = Array.from(document.querySelectorAll('.lc .walker')), pr = document.querySelector('[data-testid=town]').getBoundingClientRect();
    const a = els.map((e) => [e.getBoundingClientRect().left, (e.querySelector('img.lw') || {}).src, e.getBoundingClientRect().top]);
    const seen = els.map(() => new Set()); const iv = setInterval(() => els.forEach((e, i) => seen[i].add((e.querySelector('img.lw') || {}).src)), 60);
    setTimeout(() => { clearInterval(iv); const b = els.map((e) => [e.getBoundingClientRect().left, (e.querySelector('img.lw') || {}).src, e.style.transform, e.getBoundingClientRect().top]); res({ n: els.length, img: els.every((e) => !!e.querySelector('img.lw')), moved: b.filter((q, i) => Math.abs(q[0] - a[i][0]) + Math.abs(q[3] - a[i][2]) > 2).length, frames: seen.filter((z) => z.size >= 2).length, scale: b.every((q) => /scale\(/.test(q[2])), inside: els.every((e) => { const r = e.getBoundingClientRect(); return r.left >= pr.left - 1 && r.right <= pr.right + 1 && r.top >= pr.top - 1 && r.bottom <= pr.bottom + 1; }), pxHidden: els.every((e) => !e.querySelector('.px') || getComputedStyle(e.querySelector('.px')).display === 'none') }); }, 1200);
  }));
  check('街上路人（' + wk.n + ' 個）換成走路幀、照透視縮放，照樣在走、在鎮裡', wk.n >= 5 && wk.img && wk.pxHidden && wk.scale && wk.moved >= wk.n - 1 && wk.frames >= 3 && wk.inside, wk);
  await pw.close();

  // ===== 7. ?art=0：退回原本的像素畫面 =====
  const pa = await ctx.newPage(); watch(pa);
  await open(pa, base + '&fx=0&art=0');
  await at(pa, 'chishi', 10);
  const a0 = await pa.evaluate(() => { const el = document.querySelector('[data-testid=wild]'); return { local: !!document.querySelector('[data-testid=local]'), lc: el.classList.contains('lc'), canvas: !!document.querySelector('[data-testid=stage]'), bg: /url/.test(getComputedStyle(el).backgroundImage), row: getComputedStyle(document.querySelector('[data-testid=spots]')).display, st: window.SHL_STAGE.status() }; });
  check('?art=0：不載舞台、照舊的側視全景、小地點列照舊', !a0.local && !a0.lc && !a0.canvas && a0.bg && a0.row === 'flex' && a0.st === 'off', a0);
  await pa.click('[data-testid=spot-yk08]');
  check('?art=0：點 spot-yk08 照樣區內走動', await pa.evaluate(() => window.SHL.state.loc === 'yk08'));
  await at(pa, 'huiyao', 10);
  check('?art=0：灰窯鎮照舊是平面圖', await pa.evaluate(() => /url/.test(getComputedStyle(document.querySelector('[data-testid=town]')).backgroundImage) && !document.querySelector('[data-testid=local]')));
  let a0Shot = null;
  if (WANT_SHOTS) { await at(pa, 'chishi', 10); await pa.mouse.move(1270, 715); a0Shot = await pa.screenshot({ type: 'jpeg', quality: 82 }); }
  await pa.close();
  // 沒有 WebGL：一樣退回
  const pn = await ctx.newPage(); watch(pn);
  await pn.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, o) { return /webgl/.test(t) ? null : g.call(this, t, o); }; });
  await open(pn, base + '&fx=0');
  await at(pn, 'chishi', 10);
  check('停用 WebGL：退回原本的畫面、小地點列照舊', await pn.evaluate(() => window.SHL_STAGE.status() === 'failed' && !document.querySelector('[data-testid=local]') && getComputedStyle(document.querySelector('[data-testid=spots]')).display === 'flex'));
  await pn.close();

  // ===== 8. 截圖 =====
  if (WANT_SHOTS) {
    fs.mkdirSync(SHOTS, { recursive: true });
    const sc = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    const p = await sc.newPage(); watch(p);
    await open(p, base.replace('&walk=0', '') + '&fx=0');
    const save = (f, buf) => { fs.writeFileSync(path.join(SHOTS, f), buf); const kb = Math.round(buf.length / 1024); check('截圖 ' + f + '（' + kb + 'KB ≤ 250KB）', kb <= 250); };
    const shot = async (f) => { await p.mouse.move(1270, 715); await p.waitForTimeout(300); save(f, await p.screenshot({ type: 'jpeg', quality: 82 })); };
    await at(p, 'chishi', 10); await lcReady(p); await shot('devart2d-01-chishi-day.jpg');
    await at(p, 'chishi', 22); await lcReady(p); await shot('devart2d-02-chishi-night.jpg');
    await at(p, 'huiyao', 10); await lcReady(p); await shot('devart2d-03-huiyao-day.jpg');
    await at(p, 'huiyao', 22); await lcReady(p); await shot('devart2d-04-huiyao-night.jpg');
    if (midShot) save('devart2d-05-walk-huiyao-to-gd12.jpg', midShot);
    if (a0Shot) save('devart2d-06-art0-chishi.jpg', a0Shot);
    await sc.close();
  }

  check('console 0 error', consoleErrors.length === 0, consoleErrors.slice(0, 5));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS' + (pass === results.length ? '' : '，' + (results.length - pass) + ' FAIL'));
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
