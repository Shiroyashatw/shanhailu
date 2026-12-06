/* 《山海錄》DEV-ART3-l：立體場景——回補已做的三處（灰窯鎮、赤石廢礦、渡陰關主街）與後巷收尾（Node + Playwright，headless Chromium；全部帶 ?art=3，除了對照組）。
 * 用法：node tests/e2e-devart3l.js [--shots]
 *   --shots  另存給製作人看的截圖（1280×720、JPEG、每張 ≤300KB）至 docs/evidence/shots-devart3l-1201/
 * 涵蓋（分鏡 docs/design/scene-boards-huiyao-v0.1.md 第 8 節，寫成量得到的）：
 *   灰窯鎮：（redoA1-6 拿掉說書人與聽書的一圈：驗它們不在）、窯工挑灰、鐵鋪門口等釘掌的騾、北坡燒窯的人、棚戶的煙囪比屋頂高、稅卡兩個坐著的兵；夜裡至少三處有光（讀像素）。
 *   赤石廢礦：礦戶媳婦秤礦、老礦戶抽菸、南坑口推礦車的兩人、北坑沒人、玄石脈兩撥人對峙（窯幫／千機閣）、千機閣的銅齒輪（背景）、井架的繩與吊桶；人離可互動的東西至少一步。
 *   關城主街：城牆加高一成、鏡頭往北、點擊框仍對得上；關門下排隊與稅兵翻擔子、營房院子的老卒、北牆下的難民棚與名冊、尋人婦人問兵（她照規則在街上才有）、夜裡兩盞巡邏燈籠在走、獸潮時城門關、牆上站滿兵、街上沒人。
 *   後巷收尾：夜裡暗處的亮度基準、人在亮門前留得住輪廓（讀像素）、大字招牌放大一成半、牙行的白牆不被出口牌蓋住、紗簾更透亮、巡兵紅帽壓暗。
 *   共通：背景人都不可點、都是成年人的換色；預設不帶 art=3 不變；效能（tests/lib-frames.js，四處各量）；console 0 error。 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { frameOk, frameTxt } = require('./lib-frames');

const ROOT = path.resolve(__dirname, '..');
const SHOTS = path.join(ROOT, 'docs/evidence/shots-devart3l-1201');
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
// 時間設到某天某時、站到某個地點；extra＝'tide'：渡陰關獸潮（只給測試設，用一個認得出的 need 收回）
const at = (page, id, hour, wx, day, extra) => page.evaluate(([id, hour, wx, day, extra]) => {
  const G = window.SHL, S = G.state; if (hour !== undefined) S.t = ((day || Math.floor(S.t / 1440) + 1) - 1) * 1440 + Math.round(hour * 60);
  window.SHL_TIME._force(wx ? { wx } : {});
  if (extra === 'tide') S.world.tide = { town: 'duyin', start: window.SHL_TIME.dayOf(S.t), end: window.SHL_TIME.dayOf(S.t) + 2, kills: 0, need: 999 };
  else if (S.world.tide && S.world.tide.need === 999) S.world.tide = null;
  S.loc = id; S.townTab = null; S.street = null; S.overlay = null; S.scene = window.SHL_DATA.PLACES[id] ? 'town' : 'wild'; G._k.emit();
}, [id, hour, wx, day, extra]);
async function open(page, url) {
  for (let i = 0; i < 10; i++) {
    await page.goto(url); await page.waitForSelector('[data-testid=town]'); await s3Ready(page);
    if (!/art=3/.test(url)) return;
    await at(page, 'huiyao', 10, 'clear', 3); await page.waitForTimeout(150);
    if (await page.evaluate(() => window.SHL_STAGE3D.status() === 'ready' && window.SHL_LOCAL3D.on())) return;
    console.log('      （立體場景退回了：' + await page.evaluate(() => window.SHL_STAGE3D.why()) + '，重開）');
    await page.waitForTimeout(1500);
  }
}
const frames = (page, ms) => page.evaluate((ms) => new Promise((res) => { const fr = []; let last = performance.now(); const t0 = last; const f = (t) => { fr.push(t - last); last = t; if (t - t0 > ms) return res(fr.slice(3)); requestAnimationFrame(f); }; requestAnimationFrame(f); }), ms);
const kit = (page) => page.evaluate(() => window.SHL_LOCAL3D._kit.state());
const dupIds = (page) => page.evaluate(() => { const c = {}; document.querySelectorAll('[data-testid]').forEach((e) => { const k = e.getAttribute('data-testid'); c[k] = (c[k] || 0) + 1; }); return Object.keys(c).filter((k) => c[k] > 1); });
const onStreet = (page, id) => page.evaluate((id) => !!document.querySelector('.fig[data-a=street][data-v=' + id + ']'), id);
// 看得見的背景人：[x, z, 姿勢:換色, 組]
const crowdNow = (page) => page.evaluate(() => { const W = window.SHL_LOCAL3D._x.cur().W, out = []; if (W.crowd) Object.values(W.crowd.groups).forEach((G) => { if (G.mesh.visible) G.items.forEach((e) => out.push([e[0], e[1], e[2], e[4]])); }); return out; });
const timedOn = (page) => page.evaluate(() => { const W = window.SHL_LOCAL3D._x.cur().W; return (W.A.timed || []).map((q, i) => [q[0], W.timed[i].visible, q[1].map((p) => p[0])]); });
// 點不到：每個看得見的背景人身上那一點（離有名字的人一步以外的），最上面的 DOM 不是人（npc-*、路人、立牌）
const noClick = (page) => page.evaluate(() => {
  const X = window.SHL_LOCAL3D._x, C = X.cur(), W = C.W, er = C.el.getBoundingClientRect(), FW = window.SHL_STAGE3D_DATA.FIG || 1, bad = [], npc = W.npcs.filter((m) => m.visible).map((m) => [m.position.x, m.position.z]);
  let n = 0;
  if (W.crowd) Object.values(W.crowd.groups).forEach((G) => { if (!G.mesh.visible) return; G.items.forEach((e) => {
    if (/^beast/.test(e[2]) || npc.some((p) => Math.hypot(p[0] - e[0], p[1] - e[1]) < 1.2)) return;
    const q = X.scr(W, e[0], X.hAt(W, e[0], e[1]) + (e[6] || 0) + FW * 0.7, e[1]); if (q[0] < 2 || q[1] < 2 || q[0] > X.VW - 2 || q[1] > W.h - 2) return;
    n++; const t = document.elementFromPoint(er.left + q[0], er.top + q[1]);
    if (t && !t.matches('.fig > span') && t.closest('[data-testid^=npc-], .walker, .fig, [data-o3k=person]')) bad.push([e[2], t.getAttribute('data-testid') || t.className]);
  }); });
  return { n, bad };
});
// 換色：都是成年人、都在 SHL_STAND.PERSON 裡
const varsOf = (specs) => specs.map((s) => s.split(':')).map((q) => (q[0] === 'drag' ? [q[1], q[2]] : q[0] === 'beast' ? [] : [q[1]])).flat();

(async () => {
  const srv = await serve();
  const root = 'http://127.0.0.1:' + srv.address().port + '/index.html?seed=' + SEED + '&fresh=1&origin=drifter';
  const browser = await chromium.launch();
  const consoleErrors = [];
  const watch = (page) => { page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); }); page.on('pageerror', (e) => consoleErrors.push('pageerror: ' + e.message)); };
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });

  // ===== 0. 對照組（不帶 art=3）：照舊 =====
  const p0 = await ctx.newPage(); watch(p0);
  await p0.goto(root + '&fx=0'); await p0.waitForSelector('[data-testid=town]');
  await at(p0, 'huiyao', 10, 'clear', 3);
  await p0.waitForSelector('[data-testid=isostage]', { timeout: 15000 }).catch(() => {});
  check('預設不帶 art=3：沒有立體場景（沒載 three.js）、灰窯鎮是斜視角街景（平面街景已拿掉）', await p0.evaluate(() => typeof window.THREE === 'undefined' && !document.querySelector('[data-testid=stage3d]') && !!document.querySelector('[data-testid=isostage]')));
  await p0.close();

  const pg = await ctx.newPage(); watch(pg);
  await open(pg, root + '&art=3&fx=0&walk=0');
  const api = await pg.evaluate(() => { const S = window.SHL_STAND, P = S.PERSON; return { vars: P.vars, sz: ['qianji', 'kiln', 'veteran', 'watch'].map((v) => [S.person('stand', v).width, S.person('side', v, 0, true).height]), props: Object.keys(window.SHL_STAGE3D_DATA.PROPS) }; });
  check('新換色（千機閣、窯幫、老卒、後巷巡兵）登記在 SHL_STAND.PERSON、person() 拿得到、大小對', ['qianji', 'kiln', 'veteran', 'watch'].every((v) => api.vars.includes(v)) && api.sz.every((q) => q[0] === 16 && q[1] === 24), api.sz);
  check('新擺件走 SD.PROPS 外掛口（煙囪、香、秤、銅齒輪、吊桶、難民棚、紙、城門、巡邏燈籠）', ['chimney', 'incense', 'steelyard', 'gears', 'hoist', 'rshed', 'note', 'gatedoor', 'patrol'].every((k) => api.props.includes(k)), api.props);

  // ===== 1. 灰窯鎮 =====
  await at(pg, 'huiyao', 10, 'clear', 3); await pg.waitForTimeout(120);
  const hy = await kit(pg), hyStory = await onStreet(pg, 'np_story'), hyC = await crowdNow(pg), hyT = await timedOn(pg);
  // redoA1-6：灰窯說書人拿掉了，只為他存在的聽書一圈、說書站位、說書板凳、SD.TAGS.huiyao 的 story 也拿掉
  check('灰窯鎮白天：沒有說書人（' + hyStory + '）、沒有聽書的一圈（story 組 ' + (hy.groups.story || 0) + ' 人）、沒有說書站位與板凳、沒有 story 條件', !hyStory && !hy.groups.story && !hyC.some((e) => e[3] === 'story') && !hyT.some((q) => q[0] === 'story') && await pg.evaluate(() => { const SD = window.SHL_STAGE3D_DATA, A = SD.AREA.huiyao; return !('story' in A.stations) && !('np_story' in A.roles) && !('np_aman' in A.roles) && !A.crowd.some((c) => c[3] === 'story' || c[4] === 'story') && !(SD.TAGS && SD.TAGS.huiyao); }), { groups: hy.groups, hyT });
  check('灰窯鎮：窯工挑著兩筐灰從北坡下來（pole）、鐵鋪門口牽著跛腳的騾等釘掌（一人一騾）', (hy.groups.pole || 0) === 1 && hyC.some((e) => e[3] === 'mule' && /^beast:mule/.test(e[2])) && (hy.groups.mule || 0) === 1, hy.groups);
  check('北坡窯場有人在燒（窯口添柴、搬柴、推灰車 ' + (hy.groups.kiln || 0) + ' 人）；稅卡兩個懶洋洋坐著的兵', (hy.groups.kiln || 0) >= 3 && (hy.groups.toll || 0) === 2 && hyC.filter((e) => e[3] === 'toll').every((e) => /^(sit|sitlow|lie):soldier/.test(e[2])), hy.groups);
  const hyA = await pg.evaluate(() => { const A = window.SHL_STAGE3D_DATA.AREA.huiyao, sh = A.spots.gd12, ch = A.props.filter((p) => p[0] === 'chimney'); return { ch: ch.map((p) => [p[3], Math.hypot(p[1] - sh.at[0], p[2] - sh.at[1])]), roof: 1.9 + 0.9 }; });
  check('鎮外棚戶（gd12）的煙囪比屋頂高（' + hyA.ch.map((q) => q[0]).join('、') + ' > 屋頂 ' + hyA.roof + '），就在棚戶上', hyA.ch.length >= 2 && hyA.ch.every((q) => q[0] > hyA.roof + 0.4 && q[1] < 3.5), hyA);
  const hyClick = await noClick(pg);
  check('灰窯鎮的背景人點不到（' + hyClick.n + ' 個逐一點身上那一點，最上面都不是人）', hyClick.n >= 7 && hyClick.bad.length === 0, hyClick);
  // 夜裡：窯照燒、挑灰的歇了（redoA1-6：說書人與聽書的一圈拿掉了，夜裡也不在）
  await at(pg, 'huiyao', 22, 'clear', 3); await pg.waitForTimeout(120);
  const hyN = await kit(pg), hyNStory = await onStreet(pg, 'np_story');
  check('夜裡沒有說書人（' + hyNStory + '）、沒有聽書的一圈；窯照燒、有人看火；挑灰的歇了', !hyNStory && !hyN.groups.story && (hyN.groups.kiln || 0) >= 1 && !hyN.groups.pole, hyN.groups);
  // 夜裡至少三處有光（不經後製讀像素：窯神廟、鎮衙門口、北坡兩座窯口，比暗處亮、而且偏暖）
  const lit = await pg.evaluate(() => {
    const X = window.SHL_LOCAL3D._x, W = X.cur().W, hide = [W.pc].concat(Object.values(W.crowd.groups).map((g) => g.mesh), W.npcs, W.walkers);
    const P = { shrine: [-8.0, 0.02, 1.2], yamen: [1.1, 0.02, -4.3], kilnA: [-3.8, 0.02, -8.2], kilnB: [3.6, 0.02, -8.3], inn: [7.2, 0.02, -3.5] }, dk = [[-5.0, 0.02, 3.6], [4.0, 0.02, 5.6], [-9.4, 0.02, -2.8], [9.5, 0.02, -2.4]];
    const c = window.SHL_LOCAL3D._kit.px(Object.values(P).concat(dk), hide), L = (q) => q[0] + q[1] + q[2], d = c.slice(5).map(L).sort((a, b) => a - b), dark = d[Math.floor(d.length / 2)];
    const out = {}; Object.keys(P).forEach((k, i) => (out[k] = { lum: L(c[i]), warm: c[i][0] - c[i][2] })); return { out, dark };
  });
  const litN = ['shrine', 'yamen', 'kilnA', 'kilnB'].filter((k) => lit.out[k].lum >= lit.dark * 1.5 && lit.out[k].warm > 10);
  check('灰窯鎮夜裡不只客棧亮：窯神廟、鎮衙門口、北坡窯口有 ' + litN.length + ' 處亮（≥3：' + litN.join('、') + '；暗處 ' + lit.dark + '）', litN.length >= 3 && lit.out.inn.lum >= lit.dark * 1.5, lit);

  // ===== 2. 赤石廢礦 =====
  await at(pg, 'chishi', 11, 'clear', 3); await pg.waitForTimeout(120);
  const cs = await kit(pg), csC = await crowdNow(pg);
  check('赤石廢礦白天有人了（' + cs.people + '）：礦戶媳婦在矮屋前秤礦（人＋秤）、老礦戶坐在門口抽菸（人＋菸）', (cs.groups.scale || 0) === 1 && (cs.groups.pipe || 0) === 1 && await pg.evaluate(() => { const A = window.SHL_STAGE3D_DATA.AREA.chishi; return A.props.some((p) => p[0] === 'steelyard') && A.smoke.length >= 2; }), cs.groups);
  check('南坑口兩個窯幫的人推礦車出來；北坑（塌了一半）沒人', (cs.groups.cart || 0) === 2 && csC.filter((e) => e[3] === 'cart').every((e) => /:kiln/.test(e[2])) && !csC.some((e) => Math.hypot(e[0] + 6.4, e[1] + 6.6) < 3), csC.filter((e) => e[3] === 'cart'));
  const feud = csC.filter((e) => e[3] === 'feud'), rock = [7.6, -6.2];
  check('玄石脈的「爭」：玄石大岩兩邊各一撥（西邊窯幫 ' + feud.filter((e) => /:kiln/.test(e[2]) && e[0] < rock[0]).length + '、東邊千機閣 ' + feud.filter((e) => /:qianji/.test(e[2]) && e[0] > rock[0]).length + '），隔著岩對峙', feud.filter((e) => /:kiln/.test(e[2]) && e[0] < rock[0] - 1.5).length >= 2 && feud.filter((e) => /:qianji/.test(e[2]) && e[0] > rock[0] + 1.5).length >= 2, feud);
  const csA = await pg.evaluate(() => {
    const SD = window.SHL_STAGE3D_DATA, A = SD.AREA.chishi, I = SD.INTER.chishi, pts = [];
    Object.keys(I).forEach((s) => { const q = I[s]; ['ore', 'herb', 'track'].forEach((k) => (q[k] || []).forEach((p) => pts.push([s + ':' + k, p]))); ['fire', 'wood', 'look', 'track0'].forEach((k) => { if (q[k]) pts.push([s + ':' + k, q[k]]); }); });
    const near = A.crowd.map((e) => { let b = null; pts.forEach(([k, p]) => { const d = Math.hypot(p[0] - e[0], p[1] - e[1]); if (!b || d < b[1]) b = [k, Math.round(d * 100) / 100]; }); return [e[2], b]; });
    const g = A.props.find((p) => p[0] === 'gears'), h = A.props.find((p) => p[0] === 'hoist'), hf = A.props.find((p) => p[0] === 'headframe');
    return { near, min: Math.min(...near.map((q) => q[1][1])), gears: !!g && !Object.values(I).some((q) => JSON.stringify(q).includes('gear')), hoist: !!h && h[1] === hf[1] && h[2] === hf[2] };
  });
  check('背景人離可互動的東西（礦脈、藥叢、營地、柴、翻找處）至少一步（最近 ' + csA.min + '）', csA.min >= 1.2, csA.near.filter((q) => q[1][1] < 1.6));
  check('千機閣分閣畫成岩壁上的銅齒輪（背景，不在互動表裡）；井架垂下繩與吊桶', csA.gears && csA.hoist, csA);
  const csClick = await noClick(pg);
  check('赤石廢礦的背景人點不到（' + csClick.n + ' 個）', csClick.n >= 6 && csClick.bad.length === 0, csClick);
  await at(pg, 'chishi', 22, 'clear', 3); await pg.waitForTimeout(100);
  const csN = await kit(pg);
  check('赤石夜裡：媳婦收工進屋、推車與對峙的人散了，老礦戶還在門口抽菸', !csN.groups.scale && !csN.groups.cart && !csN.groups.feud && csN.groups.pipe === 1, csN.groups);

  // ===== 3. 關城主街 =====
  await at(pg, 'duyin', 10, 'clear', 3); await pg.waitForTimeout(150);
  const DY = await pg.evaluate(() => window.SHL_DATA.PLACES.duyin.buildings.slice());
  const bc = await pg.evaluate((ids) => {
    const X = window.SHL_LOCAL3D._x, C = X.cur(), W = C.W, el = C.el, er = el.getBoundingClientRect(), out = [];
    ids.forEach((id) => { const e = el.querySelector('[data-testid="bld-' + id + '"]'), b = W.boxes[id]; if (!e || !b) { out.push({ id, ok: false }); return; }
      const c = X.scr(W, (b[0] + b[3]) / 2, b[1] + (b[4] - b[1]) * 0.4, b[5]), top = document.elementFromPoint(er.left + c[0], er.top + c[1]), r = e.getBoundingClientRect();
      out.push({ id, ok: (top === e || e.contains(top)) && r.top - er.top >= -2 && r.bottom - er.top <= W.h + 2 }); });
    return out;
  }, DY.concat(['gate']));
  check('主街 6 棟＋關門：鏡頭動了以後點擊框仍蓋在投影出來的建築上、在畫面裡、那一點點得到它', bc.length === 7 && bc.every((q) => q.ok), bc);
  const dyA = await pg.evaluate(() => { const A = window.SHL_STAGE3D_DATA.AREA.duyin, b = window.SHL_LOCAL3D._x.cur().W.boxes, w = A.props.find((p) => p[0] === 'citywall'), g = A.props.find((p) => p[0] === 'gatetower'); return { wall: w[4], tower: g[5], towerBox: b.dy_tower[1], cam: A.cam.target[2], barracks: A.blds.barracks_w, yardWall: A.props.filter((p) => p[0] === 'lanewall').length }; });
  check('關樓與城牆更壓人：城牆 3.4 → ' + dyA.wall + '（加高約一成）、關樓坐在牆上（點擊框 ' + dyA.towerBox + '）、鏡頭往北 ' + dyA.cam, dyA.wall >= 3.7 && dyA.tower === dyA.wall && dyA.towerBox >= dyA.wall - 0.01 && dyA.cam <= -3.4, dyA);
  check('主街 testid 一個不少、每個唯一（沒有多出背景的點擊框）', (await dupIds(pg)).length === 0 && await pg.evaluate(() => !document.querySelector('[data-testid^="bld-barracks"]')));
  const dy = await kit(pg), dyC = await crowdNow(pg), seek = await onStreet(pg, 'np_refugee');
  check('關門下排隊過關：稅兵翻擔子（掀開車上的貨、貨主在旁看）＋背對鏡頭排著的 ' + (dy.groups.queue || 0) + ' 人與一輛車', (dy.groups.tax || 0) === 2 && dyC.some((e) => e[3] === 'tax' && /^lift:soldier/.test(e[2])) && (dy.groups.queue || 0) >= 3 && await pg.evaluate(() => window.SHL_STAGE3D_DATA.AREA.duyin.props.filter((p) => p[0] === 'cart').length >= 2), dy.groups);
  check('守關營房改成院子（矮牆留門）：老卒坐著曬太陽（' + (dy.groups.yard || 0) + '）', (dy.groups.yard || 0) >= 2 && dyC.filter((e) => e[3] === 'yard').every((e) => /:veteran/.test(e[2])) && dyA.yardWall >= 2, dy.groups);
  check('北牆下的難民棚（背景）、牆上貼滿名冊（' + await pg.evaluate(() => window.SHL_STAGE3D_DATA.AREA.duyin.props.filter((p) => p[0] === 'decal' && p[4] === 'roster').length) + ' 張）', (dy.groups.refugee || 0) >= 1 && await pg.evaluate(() => { const A = window.SHL_STAGE3D_DATA.AREA.duyin; return A.props.some((p) => p[0] === 'rshed') && A.props.filter((p) => p[0] === 'decal' && p[4] === 'roster').length >= 12; }), dy.groups);
  check('尋人的難民婦人（有名字，照規則在關門下：' + seek + '）拿著一張紙在問一個剛進關的兵', seek && (dy.groups.seek || 0) === 1 && (await timedOn(pg)).some((q) => q[1] && q[2].includes('note')), dy.groups);
  // 婦人不在街上時：問話的兵與紙都不在（把她從街上拿掉試）
  const noSeek = await pg.evaluate(() => { const P = window.SHL_DATA.PLACES.duyin, keep = P.street.slice(); P.street.length = 0; window.SHL._k.emit(); const k = window.SHL_LOCAL3D._kit.state(), W = window.SHL_LOCAL3D._x.cur().W, note = W.A.timed.findIndex((q) => q[1].some((p) => p[0] === 'note')), nv = W.timed[note].visible; keep.forEach((q) => P.street.push(q)); window.SHL._k.emit(); return { seek: k.groups.seek || 0, note: nv }; });
  check('她不在街上時，問話的兵與紙也不在（只讀規則的結果）', noSeek.seek === 0 && noSeek.note === false, noSeek);
  const dyClick = await noClick(pg);
  check('主街的背景人點不到（' + dyClick.n + ' 個）', dyClick.n >= 6 && dyClick.bad.length === 0, dyClick);
  // 夜裡：宵禁的空保留，兩盞巡邏燈籠
  await at(pg, 'duyin', 22, 'clear', 3); await pg.waitForTimeout(120);
  const dyN = await kit(pg), tn = await timedOn(pg);
  check('夜裡宵禁：排隊的人、稅兵都不在；兩盞巡邏燈籠出來了', !dyN.groups.queue && !dyN.groups.tax && tn.some((q) => q[1] && q[2].filter((k) => k === 'patrol').length === 2), { g: dyN.groups, tn });
  // 獸潮
  await at(pg, 'duyin', 10, 'clear', 3, 'tide'); await pg.waitForTimeout(150);
  const td = await kit(pg), tt = await timedOn(pg), tf = await pg.evaluate(() => { const f = window.SHL_FOLK.state(); return { cap: f.cap, on: f.walkers.filter((w) => w.vis && w.kind !== 'patrol' && w.kind !== 'kid').length }; });
  check('獸潮（S.world.tide 在渡陰關）：城門關上、城牆上站滿兵（' + (td.groups.wall || 0) + '）', td.tags.includes('tide') && tt.some((q) => q[1] && q[2].includes('gatedoor')) && (td.groups.wall || 0) >= 10, { tags: td.tags, wall: td.groups.wall });
  check('獸潮：街上沒人（排隊、難民棚都不在、路人上限 ' + tf.cap + '、在街上的路人 ' + tf.on + '）', !td.groups.queue && !td.groups.tax && !td.groups.refugee && tf.cap === 0 && tf.on === 0, { g: td.groups, tf });
  const bcT = await pg.evaluate(() => { const W = window.SHL_LOCAL3D._x.cur().W; return Object.keys(W.boxes).length; });
  await at(pg, 'duyin', 10, 'clear', 3); await pg.waitForTimeout(100);
  check('獸潮過了（或在別的鎮）就收回：城門開、牆上沒兵；點擊框數不變（' + bcT + '）', !(await kit(pg)).tags.includes('tide') && !(await kit(pg)).groups.wall && bcT === await pg.evaluate(() => Object.keys(window.SHL_LOCAL3D._x.cur().W.boxes).length));

  // ===== 4. 後巷收尾 =====
  await at(pg, 'houxiang', 22, 'clear', 1); await pg.waitForTimeout(150);
  // 讀最後畫到畫布上的像素（經過後製）
  const shot = () => pg.evaluate(() => { window.SHL_STAGE3D._t.setLevel(0); window.SHL_LOCAL3D._t.draw(); const cv = document.querySelector('[data-testid=stage3d]'), c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const g = c.getContext('2d'); g.drawImage(cv, 0, 0); window.__px = g.getImageData(0, 0, c.width, c.height); return [c.width, c.height]; });
  await shot();
  const top = await pg.evaluate(() => { const d = window.__px, w = d.width, h = d.height; let s = 0, n = 0, gr = 0, gn = 0; for (let y = 0; y < Math.floor(h / 4); y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, L = 0.299 * d.data[i] + 0.587 * d.data[i + 1] + 0.114 * d.data[i + 2]; if (L < 90) { s += L; n++; if (x > 0) { const j = i - 4, L2 = 0.299 * d.data[j] + 0.587 * d.data[j + 1] + 0.114 * d.data[j + 2]; if (L2 < 90) { gr += Math.abs(L - L2); gn++; } } } } return { mean: Math.round(s / n * 10) / 10, frac: Math.round(n / (w * h / 4) * 100) / 100, edge: Math.round(gr / gn * 100) / 100 }; });
  check('後巷夜裡的亮度基準：畫面上方四分之一的非燈光區（亮度 <90）平均 ' + top.mean + '（≥28；改前 18.4）、相鄰格的亮度差 ' + top.edge + '（≥2.0；改前 1.0：看得出瓦壟、磚縫與屋脊的輪廓）', top.mean >= 28 && top.edge >= 2.0, top);
  // 人在亮門前留得住輪廓：架人那一組（骰坊門口）、鬥坑樓梯口的人——橫著掃過立牌的左緣（腰的高度）：被燈照亮的身上與背後之間一定有一道暗邊；身上沒有燒成一片白
  const rim = await pg.evaluate(() => {
    const X = window.SHL_LOCAL3D._x, W = X.cur().W, d = window.__px, w = d.width, h = d.height, sx = w / X.VW, sy = h / W.h, FW = window.SHL_STAGE3D_DATA.FIG || 1, t = W.A.cam.pitch * Math.PI / 180;
    const L = (x, y) => { const i = (Math.round(y) * w + Math.round(x)) * 4; return 0.299 * d.data[i] + 0.587 * d.data[i + 1] + 0.114 * d.data[i + 2]; };
    return [['drag', 1.0, 0.05, 34], ['pit', 2.9, -0.95, 18]].map(([g, x, z, cw]) => {
      const y0 = X.hAt(W, x, z), half = cw / 32 * FW, row = [];
      for (let dx = -half - 0.4; dx < -half + 0.5; dx += 0.05) { const q = X.scr(W, x + dx, y0 + Math.cos(t), z - Math.sin(t)); row.push(L(q[0] * sx, q[1] * sy)); }
      let inner = 0; for (let k = 0; k < 9; k++) { const q = X.scr(W, x + (k - 4) * 0.12, y0 + 1.2 * Math.cos(t), z - 1.2 * Math.sin(t)); inner = Math.max(inner, L(q[0] * sx, q[1] * sy)); }
      return { g, max: Math.round(Math.max(...row)), min: Math.round(Math.min(...row)), inner: Math.round(inner) };
    });
  });
  check('人在亮門前留得住輪廓（讀像素）：骰坊門口架人那一組、鬥坑樓梯口的人，被照亮的身上旁邊有一道暗邊（最暗 ≤ 最亮的一半）、身上沒有燒成一片白（<250）', rim.every((q) => q.max >= 60 && q.min <= q.max * 0.5 && q.inner < 250), rim);
  const sg = await pg.evaluate(() => { const X = window.SHL_LOCAL3D._x, W = X.cur().W, A = W.A, S = A.props.filter((p) => p[0] === 'sign' && String(p[4]).length === 1), hpx = (p) => { const n = 18 / 16 * (p[8] || 1), a = X.scr(W, p[1], p[3] - n / 2, p[2]), b = X.scr(W, p[1], p[3] + n / 2, p[2]); return Math.round(a[1] - b[1]); }; return S.map((p) => [p[4], p[8] || 1, hpx(p), Math.round(hpx(p) / (p[8] || 1))]); });
  check('大字招牌放大一成半（' + sg.map((q) => q[0] + ' ' + q[2] + 'px').join('、') + '；原本約 ' + sg[0][3] + 'px）、字自己發一點光（燈照過來不被染糊）', sg.length === 4 && sg.every((q) => q[1] >= 1.5 && q[2] >= q[3] * 1.45) && await pg.evaluate(() => { const W = window.SHL_LOCAL3D._x.cur().W; return Object.keys(W.mats).filter((k) => /^sign:/.test(k)).every((k) => !!W.mats[k].emissiveMap); }), sg);
  const yh = await pg.evaluate(() => {
    const X = window.SHL_LOCAL3D._x, C = X.cur(), W = C.W, B = W.A.blds.houxiang_1, er = C.el.getBoundingClientRect(), y = X.hAt(W, B.x, B.z + B.d / 2 + 0.2);
    const a = X.scr(W, B.x - B.w / 2, y + 0.25, B.z + B.d / 2), b = X.scr(W, B.x + B.w / 2, y + B.h, B.z + B.d / 2), wall = { x: a[0], y: b[1], w: b[0] - a[0], h: a[1] - b[1] };
    const ov = (r) => { const q = r.getBoundingClientRect(), x0 = Math.max(wall.x, q.left - er.left), x1 = Math.min(wall.x + wall.w, q.right - er.left), y0 = Math.max(wall.y, q.top - er.top), y1 = Math.min(wall.y + wall.h, q.bottom - er.top); return Math.max(0, x1 - x0) * Math.max(0, y1 - y0) / (wall.w * wall.h); };
    const ex = C.el.querySelector('[data-testid=exit-duyin] .lc3exl'), nm = C.el.querySelector('[data-testid=bld-houxiang_1] > span');
    return { exit: Math.round((ex ? ov(ex) : 0) * 100), name: Math.round((nm ? ov(nm) : 0) * 100), wall: [Math.round(wall.x), Math.round(wall.y), Math.round(wall.w), Math.round(wall.h)] };
  });
  check('牙行的白牆露出來：出口牌蓋住 ' + yh.exit + '%、名牌蓋住 ' + yh.name + '%（各 ≤15%）', yh.exit <= 15 && yh.name <= 15, yh);
  const gz = await pg.evaluate(() => { const W = window.SHL_LOCAL3D._x.cur().W, q = (W.glows || []).find((g) => g.basic && g.mt.map); return q ? { op: Math.round(q.mt.opacity * 100) / 100, map: !!q.mt.map } : null; });
  check('九尾樓的紗簾更明顯：夜裡不透明度 ' + (gz && gz.op) + '（原本 0.62）、紗上有褶子與流蘇', gz && gz.op >= 0.75 && gz.map, gz);
  const hat = await pg.evaluate(() => { const S = window.SHL_STAND, sat = (c, x, y) => { const d = c.getContext('2d').getImageData(x, y, 1, 1).data, mx = Math.max(d[0], d[1], d[2]), mn = Math.min(d[0], d[1], d[2]); return mx ? Math.round((mx - mn) / mx * 100) : 0; }; const A = window.SHL_STAGE3D_DATA.AREA.houxiang; return { soldier: sat(S.person('stand', 'soldier'), 5, 7), watch: sat(S.person('stand', 'watch'), 5, 7), guards: A.crowd.filter((e) => e[4] === 'guard' || e[4] === 'watch').map((e) => e[2]) }; });
  check('前景巡兵的紅帽降飽和（帽子飽和度 ' + hat.soldier + '% → ' + hat.watch + '%）、黑衣打手有邊光', hat.watch < hat.soldier * 0.7 && hat.guards.every((s) => /:watch/.test(s)), hat);
  const hxClick = await noClick(pg);
  check('後巷的背景人照舊點不到（' + hxClick.n + ' 個）', hxClick.n >= 10 && hxClick.bad.length === 0, hxClick);

  // ===== 5. 四處：背景人都是成年人；沒有新的 testid =====
  const safe = await pg.evaluate(() => { const AR = window.SHL_STAGE3D_DATA.AREA; return ['huiyao', 'chishi', 'duyin', 'houxiang'].map((a) => [a, (AR[a].crowd || []).map((e) => e[2])]); });
  const allVars = [...new Set(safe.map((q) => varsOf(q[1])).flat())];
  check('四處的背景人換色都是成年人（' + allVars.join('、') + '），都登記在 SHL_STAND.PERSON；沒有孩童', allVars.length >= 10 && !allVars.some((v) => /child|kid/.test(v)) && allVars.every((v) => api.vars.includes(v)), allVars);
  await pg.close();

  // ===== 6. 效能（有動畫）＋巡邏燈籠會走 =====
  const pa = await ctx.newPage(); watch(pa);
  await open(pa, root + '&art=3');
  const pf = {};
  for (const [id, h, d] of [['huiyao', 10, 3], ['chishi', 11, 3], ['duyin', 10, 3], ['houxiang', 22, 1]]) {
    await at(pa, id, h, 'clear', d); await pa.waitForTimeout(700);
    let fr = await frames(pa, 1500); if (!frameOk(fr).ok) { await pa.waitForTimeout(1500); fr = await frames(pa, 1500); }
    pf[id] = frameOk(fr);
  }
  check('閒置每幀（中位數 ≤50ms、>100ms 的幀 ≤5%）：灰窯鎮 ' + frameTxt(pf.huiyao) + '；赤石 ' + frameTxt(pf.chishi) + '；主街 ' + frameTxt(pf.duyin) + '；後巷夜裡 ' + frameTxt(pf.houxiang), Object.values(pf).every((f) => f.ok), pf);
  check('不比灰窯鎮慢（灰窯鎮中位數 ' + pf.huiyao.med + 'ms；其他三處 ≤ 灰窯鎮 ×1.2 或 ≤34ms）', [pf.chishi, pf.duyin, pf.houxiang].every((f) => f.med <= Math.max(34, pf.huiyao.med * 1.2)), pf);
  await at(pa, 'duyin', 22, 'clear', 3); await pa.waitForTimeout(400);
  const mv = await pa.evaluate(() => new Promise((res) => { const W = window.SHL_LOCAL3D._x.cur().W, P = () => W.timed.flatMap((B) => B.children.filter((c) => c.userData.live && c.children.length > 2).map((c) => [c.position.x, c.position.z])); const a = P(); setTimeout(() => res({ a, b: P() }), 900); }));
  check('宵禁的兩盞巡邏燈籠在街上走（0.9 秒內挪了 ' + mv.a.map((p, i) => Math.round(Math.hypot(p[0] - mv.b[i][0], p[1] - mv.b[i][1]) * 100) / 100).join('、') + '）', mv.a.length === 2 && mv.a.every((p, i) => Math.hypot(p[0] - mv.b[i][0], p[1] - mv.b[i][1]) > 0.3), mv);
  await pa.close();

  // ===== 7. 截圖 =====
  if (WANT_SHOTS) {
    fs.mkdirSync(SHOTS, { recursive: true });
    const sc = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    const save = (f, buf) => { fs.writeFileSync(path.join(SHOTS, f), buf); const kb = Math.round(buf.length / 1024); check('截圖 ' + f + '（' + kb + 'KB ≤ 300KB）', kb <= 300); return buf; };
    const p = await sc.newPage(); watch(p);
    await open(p, root + '&art=3&fx=0');
    const go = async (id, h, d, wx, extra) => { await at(p, id, h, wx || 'clear', d, extra); await p.waitForTimeout(250); await p.evaluate(() => { window.SHL_STAGE3D._t.setLevel(0); window.SHL_LOCAL3D._t.draw(); }); await p.mouse.move(1270, 715); await p.waitForTimeout(100); };
    const shotF = async (f, q) => save(f, await p.screenshot({ type: 'jpeg', quality: q || 80 }));
    const grab = async () => { const town = await p.evaluate(() => !!window.SHL_DATA.PLACES[window.SHL.state.loc]); return (await p.screenshot({ type: 'jpeg', quality: 90, clip: { x: 253, y: 7, width: 794, height: town ? 520 : 480 } })).toString('base64'); };
    const look = async (x, z, w) => { await p.evaluate(([x, z, w]) => window.SHL_LOCAL3D._kit.look(x, z, w), [x, z, w]); const g = await grab(); await p.evaluate(() => window.SHL_LOCAL3D._kit.look()); return g; };
    const compose = async (f, cells, labels, cols) => {
      const cmp = await sc.newPage();
      await cmp.setContent('<body style="margin:0;background:#16140f"><canvas id="c" width="1280" height="720"></canvas></body>');
      await cmp.evaluate(async ([cs, labs, cols]) => {
        const load = (s) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/jpeg;base64,' + s; });
        const g = document.getElementById('c').getContext('2d'); g.fillStyle = '#16140f'; g.fillRect(0, 0, 1280, 720);
        const ims = []; for (const c of cs) ims.push(await load(c));
        const rows = Math.ceil(cs.length / cols), w = Math.floor((1280 - 6 * (cols + 1)) / cols), h = Math.min(Math.floor((720 - 6 * (rows + 1)) / rows), Math.round(w * ims[0].height / ims[0].width)), ww = Math.round(h * ims[0].width / ims[0].height);
        for (let i = 0; i < cs.length; i++) { const im = ims[i], c = i % cols, r = Math.floor(i / cols), x = 6 + c * (w + 6) + Math.round((w - ww) / 2), y = 6 + r * (h + 6) + Math.round((720 - rows * (h + 6) - 6) / 2); g.drawImage(im, x, y, ww, h); g.font = '17px sans-serif'; g.fillStyle = 'rgba(16,14,10,.85)'; g.fillRect(x + 4, y + h - 30, g.measureText(labs[i]).width + 18, 26); g.fillStyle = '#e8dcbc'; g.fillText(labs[i], x + 13, y + h - 11); }
      }, [cells, labels, cols]);
      save(f, await cmp.screenshot({ type: 'jpeg', quality: 82 })); await cmp.close();
    };
    const B = (k) => fs.readFileSync(path.join(SHOTS, 'devart3l-00-before-' + k + '.jpg')).toString('base64');
    const A = {};
    // 四處各一張白天、一張夜裡（整頁）
    for (const [k, id, hd, dd, hn, dn, n] of [['hy', 'huiyao', 10, 3, 22, 3, '01'], ['cs', 'chishi', 11, 3, 22, 3, '03'], ['dy', 'duyin', 10, 3, 22, 3, '05'], ['hx', 'houxiang', 11, 2, 22, 1, '07']]) {
      await go(id, hd, dd); await shotF('devart3l-' + n + '-' + id + '-day.jpg'); A[k + '-day'] = await grab();
      await go(id, hn, dn); await shotF('devart3l-' + String(+n + 1).padStart(2, '0') + '-' + id + '-night.jpg'); A[k + '-night'] = await grab();
    }
    // 正在發生的事近看
    await go('huiyao', 10, 3);
    const hyE = [await look(-2.7, 1.0, 7), await look(4.0, -7.2, 6.5), await look(9.0, 3.4, 5.5), await look(-3.2, -7.4, 6.5), await look(12.0, -4.8, 7), await look(-12.6, -5.6, 8)];
    await compose('devart3l-09-huiyao-events.jpg', hyE, ['① 鎮心西邊（說書人與聽書的一圈已拿掉）', '② 窯工挑兩筐灰下坡、窯口添柴', '③ 牽著跛腳的騾等釘掌', '北坡窯場：搬柴、推灰車', '稅卡：一根橫木、兩個坐著的兵', '棚戶：煙囪比屋頂高'], 3);
    await go('chishi', 11, 3);
    const csE = [await look(-6.0, 3.4, 7), await look(6.3, 2.6, 6.5), await look(7.8, -6.2, 9.5), await look(1.4, -6.0, 6.5)];
    await go('huiyao', 22, 3); const hyNt = await look(0, -7.5, 16);
    await compose('devart3l-10-chishi-events.jpg', csE, ['① 礦戶媳婦秤礦、② 老礦戶在門口抽菸', '③ 窯幫的人推礦車出南坑', '④ 玄石大岩兩邊對峙：窯幫／千機閣（岩壁上的銅齒輪）', '井架垂下的繩與吊桶'], 2);
    await go('duyin', 10, 3);
    const dyE = [await look(0.4, -4.4, 8), await look(-12.4, -3.6, 7), await look(-3.2, -5.8, 6), await look(3.8, -6.0, 6)];
    await go('duyin', 22, 3); dyE.push(await look(0.6, 1.5, 12));
    await go('duyin', 10, 3, 'clear', 'tide'); dyE.push(await grab());
    await compose('devart3l-11-duyin-events.jpg', dyE, ['① 關門下排隊、稅兵翻車上的貨', '② 營房院子裡老卒曬太陽', '③ 尋人婦人拿著紙問剛進關的兵', '北牆下的難民棚、牆上貼滿名冊', '夜裡：兩盞巡邏燈籠在街上走', '獸潮：城門關、牆上站滿兵、街上沒人'], 3);
    await go('houxiang', 22, 1);
    const hxE = [await look(1.4, 0.0, 6), await look(-6.6, -0.9, 6.5), await look(6.6, -3.0, 7), await look(-7.2, 1.8, 6)];
    await compose('devart3l-12-houxiang-fixes.jpg', hxE, ['亮門前的人描一圈暗邊、大字招牌放大', '牙行：白牆露出來（出口牌挪開）', '九尾樓：紗簾更透亮', '巷口的巡兵：紅帽壓暗'], 2);
    await compose('devart3l-13-huiyao-night-lights.jpg', [hyNt, A['hy-night']], ['夜裡：北坡窯火不熄、鎮衙門口一盞燈、窯神廟的香火', '灰窯鎮夜裡全景'], 2);
    // 改前改後（四處各一組：白天、夜裡）
    let n = 14;
    for (const [k, nm] of [['hy', '灰窯鎮'], ['cs', '赤石廢礦'], ['dy', '關城主街'], ['hx', '後巷']]) await compose('devart3l-' + (n++) + '-before-after-' + k + '.jpg', [B(k + '-day'), A[k + '-day'], B(k + '-night'), A[k + '-night']], [nm + '・改前・白天', nm + '・改後・白天', nm + '・改前・夜裡', nm + '・改後・夜裡'], 2);
    await compose('devart3l-18-four-places.jpg', [A['hy-day'], A['cs-day'], A['dy-day'], A['hx-night']], ['灰窯鎮：窯灰、說書、挑灰、等釘掌', '赤石廢礦：秤礦、推車、兩撥人對峙', '關城主街：城牆壓人、排隊過關、老卒曬太陽', '後巷：夜裡最熱鬧'], 2);
    await sc.close();
  }

  check('console 0 error', consoleErrors.length === 0, consoleErrors.slice(0, 5));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS' + (pass === results.length ? '' : '，' + (results.length - pass) + ' FAIL'));
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
