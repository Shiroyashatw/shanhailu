/* 《山海錄》DEV-ART3-i：立體場景——渡陰關後巷重做（Node + Playwright，headless Chromium；全部帶 ?art=3，除了對照組）。
 * 用法：node tests/e2e-devart3i.js [--shots]
 *   --shots  另存給製作人看的截圖（1280×720、JPEG、每張 ≤300KB）至 docs/evidence/shots-devart3i-1201/
 * 涵蓋（分鏡 docs/design/scene-boards-huiyao-v0.1.md 2.12 的五條驗收，寫成量得到的）：
 *   1 夜裡人數 ≥14、在互動的組 ≥4（架人、圍骰、看貨、吃東西）、面向鏡頭站著的 ≤3；
 *   2 六家門面各有專屬擺件、彼此不同（從擺設表數）；
 *   3 巷口到巷底的高低差 ≥ 畫面高的 1/4、最窄處 ≤ 兩個立牌寬；
 *   4 夜裡紅、青、黃三種光池（讀像素）、積水裡有燈的倒影（讀像素：有／沒有倒影的差）；
 *   5 白天骰坊、九尾樓、鬼市關著、昨夜的痕跡 ≥4；任何時辰沒有孩童立牌、沒有被綁被關的人（掃姿勢、換色、擺件種類）。
 *   另外：營業時辰照資料（牙行、寄魂鋪、暗診全天開：白天半扇門、不點燈）；建築 testid 唯一、點擊框蓋在建築上；營地（破鐵盆）、柴、翻找處、出口；
 *   人物新姿勢的匯出（SHL_STAND.person／drag／animal、PERSON 表；舊的 fig／figUrl／pose 照舊）；prop() 外掛口；出事時（鬥坑夜場與大場、揭發、追殺）；
 *   預設不帶 art=3 不變；灰窯鎮、赤石廢礦、主街照舊；效能（tests/lib-frames.js 的量法）；fx=0 只畫一幀；console 0 error。 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { frameOk, frameTxt } = require('./lib-frames');

const ROOT = path.resolve(__dirname, '..');
const SHOTS = path.join(ROOT, 'docs/evidence/shots-devart3i-1201');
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
// 時間設到某天某時、站到某個地點（extra：出事時的狀態，只給測試設）
const at = (page, id, hour, wx, day, extra) => page.evaluate(([id, hour, wx, day, extra]) => {
  const G = window.SHL, S = G.state; if (hour !== undefined) S.t = ((day || Math.floor(S.t / 1440) + 1) - 1) * 1440 + Math.round(hour * 60);
  window.SHL_TIME._force(wx ? { wx } : {});
  S.hostility = S.hostility || {}; S.hostility.black = extra === 'hunt' ? 40 : 0; S.black = S.black || {}; S.black.exposeUntil = extra === 'expose' ? 99999 : -1;
  S.loc = id; S.townTab = null; S.street = null; S.overlay = null; S.scene = window.SHL_DATA.PLACES[id] ? 'town' : 'wild'; G._k.emit();
}, [id, hour, wx, day, extra]);
async function open(page, url) {
  for (let i = 0; i < 8; i++) {
    await page.goto(url); await page.waitForSelector('[data-testid=town]'); await s3Ready(page);
    if (!/art=3/.test(url)) return;
    await at(page, 'houxiang', 22, 'clear', 1); await page.waitForTimeout(150);
    if (await page.evaluate(() => window.SHL_STAGE3D.status() === 'ready' && window.SHL_LOCAL3D.on())) return;
    console.log('      （立體場景退回了：' + await page.evaluate(() => window.SHL_STAGE3D.why()) + '，重開）');
  }
}
const frames = (page, ms) => page.evaluate((ms) => new Promise((res) => { const fr = []; let last = performance.now(); const t0 = last; const f = (t) => { fr.push(t - last); last = t; if (t - t0 > ms) return res(fr.slice(3)); requestAnimationFrame(f); }; requestAnimationFrame(f); }), ms);
const kit = (page) => page.evaluate(() => window.SHL_LOCAL3D._kit.state());
const dupIds = (page) => page.evaluate(() => { const c = {}; document.querySelectorAll('[data-testid]').forEach((e) => { const k = e.getAttribute('data-testid'); c[k] = (c[k] || 0) + 1; }); return Object.keys(c).filter((k) => c[k] > 1); });
const bldCheck = (page, ids) => page.evaluate((ids) => {
  const X = window.SHL_LOCAL3D._x, C = X.cur(), W = C.W, el = C.el, er = el.getBoundingClientRect(), out = [];
  ids.forEach((id) => {
    const e = el.querySelector('[data-testid="bld-' + id + '"]'), b = W.boxes[id];
    if (!e || !b) { out.push({ id, ok: false, why: !e ? 'noDom' : 'noBox' }); return; }
    const c = X.scr(W, (b[0] + b[3]) / 2, b[1] + (b[4] - b[1]) * 0.4, b[5]), top = document.elementFromPoint(er.left + c[0], er.top + c[1]);
    out.push({ id, ok: top === e || e.contains(top), top: top && top.getAttribute('data-testid') });
  });
  return out;
}, ids);
const HX = ['houxiang_0', 'houxiang_1', 'houxiang_2', 'houxiang_3', 'hx_dice', 'houxiang_4'];

(async () => {
  const srv = await serve();
  const root = 'http://127.0.0.1:' + srv.address().port + '/index.html?seed=' + SEED + '&fresh=1&origin=drifter';
  const browser = await chromium.launch();
  const consoleErrors = [];
  const watch = (page) => { page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); }); page.on('pageerror', (e) => consoleErrors.push('pageerror: ' + e.message)); };
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });

  // ===== 0. 對照組（不帶 art=3）：沒有立體場景；後巷的按鈕照舊 =====
  const p0 = await ctx.newPage(); watch(p0);
  await p0.goto(root + '&fx=0'); await p0.waitForSelector('[data-testid=town]');
  await at(p0, 'houxiang', 22, 'clear', 1);
  check('預設不帶 art=3：沒有立體場景（沒載 three.js）、後巷照原本的畫面與按鈕', await p0.evaluate(() => typeof window.THREE === 'undefined' && !document.querySelector('[data-testid=stage3d]') && !!document.querySelector('[data-testid=black-street]') && document.querySelectorAll('[data-testid^="bld-houxiang"],[data-testid="bld-hx_dice"]').length === 6));
  await p0.close();

  // ===== 1. 人物新姿勢的匯出、prop() 外掛口（不必開場景） =====
  const pg = await ctx.newPage(); watch(pg);
  await open(pg, root + '&art=3&fx=0&walk=0');
  const api = await pg.evaluate(() => {
    const S = window.SHL_STAND, P = S.PERSON, bad = [];
    Object.keys(P.poses).forEach((po) => P.vars.forEach((v) => { for (let f = 0; f < P.poses[po].frames; f++) [0, 1].forEach((fl) => { const c = S.person(po, v, f, !!fl); if (!c || c.width !== P.poses[po].w || c.height !== P.poses[po].h) bad.push(po + ':' + v); }); }));
    const old = [S.fig(0, 0, false).width, S.fig(1, 2, true, 'soldier').height, typeof S.figUrl(0, 0, false), S.pose('swing').width];
    return { poses: Object.keys(P.poses), vars: P.vars, heads: P.heads, bad, old, drag: [S.drag('thug', 'gambler', 0).width, S.drag('thug', 'gambler', 1).height], donkey: S.animal('donkey').width, props: Object.keys(window.SHL_STAGE3D_DATA.PROPS) };
  });
  const NEED = ['squat', 'sit', 'sitlow', 'lie', 'armsfold', 'wave', 'lift', 'reach', 'point', 'carry', 'sweep', 'back', 'held'];
  check('人物新姿勢：SHL_STAND.person(姿勢, 換色, 幀, 翻面, 頭) 有 ' + api.poses.length + ' 種（蹲、坐、坐門檻、躺、抱臂、招手、掀、提竿點燈…）× ' + api.vars.length + ' 種換色，每一張大小對', NEED.every((n) => api.poses.includes(n)) && api.bad.length === 0, { poses: api.poses, bad: api.bad.slice(0, 5) });
  check('新換色有黑衣打手、斗笠客、青衣夥計、算命先生（thug、hatman、clerk、teller）；沒有孩童的換色', ['thug', 'hatman', 'clerk', 'teller'].every((v) => api.vars.includes(v)) && !api.vars.some((v) => /child|kid/.test(v)), api.vars);
  check('架人（兩個打手架一個人，32×24）、鹽驢（24×16）另有匯出；舊的 fig／figUrl／pose 照舊', api.drag[0] === 32 && api.drag[1] === 24 && api.donkey === 24 && api.old[0] === 16 && api.old[1] === 24 && api.old[2] === 'string' && api.old[3] === 16, { drag: api.drag, old: api.old });
  check('prop() 外掛口：SD.PROPS 登記了共用的新擺件（燈籠串、貼片、窗紙剪影、晾衣繩、地下室門、散攤、吃食攤、鹽驢…）與後巷自己的', ['lstring', 'decal', 'silh', 'line', 'cellar', 'mstall', 'foodstall', 'donkey', 'slamp', 'sign', 'bigdice', 'ledger', 'bottles', 'soullamp', 'pitmouth'].every((k) => api.props.includes(k)), api.props);

  // ===== 2. 夜裡（22 時）：驗收 1、3、4 =====
  await at(pg, 'houxiang', 22, 'clear', 1); await pg.waitForTimeout(100);
  const st = await pg.evaluate(() => window.SHL_LOCAL3D.state());
  check('後巷是立體場景（野外畫面、擺設表 houxiang）', st && st.area === 'houxiang' && st.view === 'wild', st && [st.area, st.view]);
  const n1 = await kit(pg);
  const FRONT = ['stand', 'armsfold', 'wave', 'carry'];
  const front = n1.poses.filter((p) => FRONT.includes(p)).length;
  const inter = ['drag', 'dice', 'look', 'eat', 'yahang', 'fortune', 'guard'].filter((g) => (n1.groups[g] || 0) >= 2);
  check('驗收 1：夜裡數得到 ' + n1.people + ' 個人（≥14）、在互動的組 ' + inter.length + ' 組（≥4：' + inter.join('、') + '）', n1.people >= 14 && inter.length >= 4 && ['drag', 'dice', 'look', 'eat'].every((g) => inter.includes(g)), n1.groups);
  check('驗收 1：面向鏡頭站著的只有 ' + front + ' 人（≤3）；其餘在蹲、坐、躺、掀、指、架人', front <= 3, n1.poses);
  check('三件正在發生的事都在：架著賭客往外推（drag）、圍骰吵架（dice 有人站著指）、巡兵背對巷子而鹽驢從巷底進來（guard、salt）', n1.poses.includes('drag') && n1.poses.includes('point') && (n1.groups.guard || 0) >= 2 && await pg.evaluate(() => window.SHL_LOCAL3D._x.cur().W.crowd.groups['night'].items.some((e) => /^beast:donkey/.test(e[2]))));
  // 驗收 3：高低差、最窄處
  const geo = await pg.evaluate(() => {
    const X = window.SHL_LOCAL3D._x, W = X.cur().W, A = W.A, FW = window.SHL_STAGE3D_DATA.FIG || 1;
    const a = X.scr(W, -8.0, X.hAt(W, -8.0, 0.9), 0.9), b = X.scr(W, 6.6, X.hAt(W, 6.6, -2.4), -2.4);
    const dice = A.blds.hx_dice, lt = A.props.find((p) => p[0] === 'leanto'), narrow = (lt[2] - lt[4] / 2) - (dice.z + dice.d / 2);
    return { mouthY: Math.round(a[1]), endY: Math.round(b[1]), h: W.h, rise: X.hAt(W, 6.6, -3.2) - X.hAt(W, -8, 0.9), narrow: Math.round(narrow * 100) / 100, two: Math.round(2 * FW * 100) / 100, steps: A.levels.filter((q) => Array.isArray(q.h)).map((q) => q.steps) };
  });
  check('驗收 3：巷口到巷底在畫面上差 ' + (geo.mouthY - geo.endY) + 'px（畫面高 ' + geo.h + '，≥1/4）、地面真的高了 ' + geo.rise + '（三級石階＋兩級）', geo.mouthY - geo.endY >= geo.h / 4 && geo.rise >= 0.9 && geo.steps[0] === 3, geo);
  check('驗收 3：最窄處（骰坊門前到對面偏廈）' + geo.narrow + '，兩個立牌並排（' + geo.two + '）就滿', geo.narrow <= geo.two && geo.narrow >= 1.4, geo);
  // 驗收 4：三種燈色的光池（不經後製讀像素：光池中心比同一張圖上的暗處亮、而且偏那個顏色）
  const pools = await pg.evaluate(() => {
    const X = window.SHL_LOCAL3D._x, W = X.cur().W, h = (x, z) => X.hAt(W, x, z) + 0.01, hide = [W.pc].concat(W.decor, Object.values(W.crowd.groups).map((g) => g.mesh), W.refl || []);
    const pts = [[1.4, h(1.4, -0.35), -0.35], [-4.5, h(-4.5, 0.25), 0.25], [5.2, h(5.2, 0.95), 0.95]], dk = [[-1.0, 2.8], [-8.0, 3.0], [9.0, -2.4], [2.0, -5.0], [-6.2, 2.9]].map(([x, z]) => [x, h(x, z), z]);
    const c = window.SHL_LOCAL3D._kit.px(pts.concat(dk), hide), d = c.slice(3).sort((a, b) => a[0] + a[1] + a[2] - b[0] - b[1] - b[2]);
    return c.slice(0, 3).concat([d[0]]);
  });
  const [red, cyan, yel, dark] = pools, lum = (c) => c[0] + c[1] + c[2];
  check('驗收 4：骰坊門前是紅的光池（' + red.slice(0, 3) + '）', red[0] > red[1] * 1.4 && red[0] > red[2] * 1.3 && lum(red) > lum(dark) * 1.5, { red, dark });
  check('驗收 4：寄魂鋪門檻是青的光池（' + cyan.slice(0, 3) + '）', cyan[1] > cyan[0] * 1.3 && cyan[2] > cyan[0] * 1.2 && lum(cyan) > lum(dark) * 1.5, { cyan, dark });
  check('驗收 4：鬼市攤前是昏黃的光池（' + yel.slice(0, 3) + '）', yel[0] > yel[2] * 1.4 && yel[1] > yel[2] * 1.15 && lum(yel) > lum(dark) * 1.3, { yel, dark });
  const refl = await pg.evaluate(() => {
    const W = window.SHL_LOCAL3D._x.cur().W, K = window.SHL_LOCAL3D._kit, on = (W.refl || []).filter((r) => r.visible);
    if (!on.length) return { n: 0 };
    const pts = on.map((r) => [r.position.x, r.position.y, r.position.z]), a = K.px(pts), b = K.px(pts, on);
    return { n: on.length, d: a.map((c, i) => lum3(c) - lum3(b[i])) };
    function lum3(c) { return c[0] + c[1] + c[2]; }
  });
  check('驗收 4：積水裡有燈的倒影（' + refl.n + ' 處；有倒影比沒有亮 ' + (refl.d || []).join('、') + '）', refl.n >= 1 && Math.max(...refl.d) > 40, refl);
  // 夜裡的燈：照資料營業（骰坊、九尾樓、鬼市都開）
  const nightOpen = await pg.evaluate(() => { const W = window.SHL_LOCAL3D._t.W(); return Object.keys(W.shut).filter((k) => !W.shut[k]); });
  check('夜裡六家都開著（照 G.isOpen）', nightOpen.length === 6, nightOpen);
  // 建築 testid、點擊框
  const dup = await dupIds(pg), bc = await bldCheck(pg, HX);
  check('後巷六棟：testid 一個不少、每個唯一、投影出來的那一點最上面就是那一棟的點擊框', dup.length === 0 && bc.every((q) => q.ok), { dup, bc });
  // 可互動物件與出口
  const io = await pg.evaluate(() => {
    const W = window.SHL_LOCAL3D._x.cur().W, A = W.A, I = window.SHL_STAGE3D_DATA.INTER.houxiang.houxiang, pc = A.spots.houxiang.stand, d = (q) => Math.round(Math.hypot(q[0] - pc[0], q[1] - pc[1]) * 10) / 10;
    const deco = A.props.filter((p) => p[0] === 'crate' || p[0] === 'jar' || p[0] === 'barrel').map((p) => Math.hypot(p[1] - I.look[0], p[2] - I.look[1]));
    return { dom: ['o3-fire', 'o3-wood', 'o3-look', 'exit-duyin'].map((t) => !!document.querySelector('[data-testid=' + t + ']')), dist: [d(I.fire), d(I.wood), d(I.look)], basin: !!I.basin, near: Math.min(...deco) };
  });
  check('營地（破鐵盆加磚）、柴、翻找處都是可點的物件、在主角身邊（' + io.dist.join('、') + ' 單位內）；出口回關城主街', io.dom.every(Boolean) && io.dist.every((x) => x <= 3.5) && io.basin, io);
  check('裝飾的罈、箱都疊好蓋好、離翻找處遠（最近 ' + Math.round(io.near * 10) / 10 + '），不會被看成翻找處', io.near >= 1.5, io.near);

  // ===== 3. 白天（第 2 天 11 時）：驗收 5、營業時辰照資料 =====
  await at(pg, 'houxiang', 11, 'clear', 2); await pg.waitForTimeout(100);
  const day = await pg.evaluate(() => {
    const G = window.SHL, W = window.SHL_LOCAL3D._t.W(), A = W.A, K = window.SHL_LOCAL3D._kit.state(), t = G.state.t;
    const vis = A.timed.filter((q, i) => W.timed[i].visible).map((q) => q[1]).flat();
    const trace = vis.filter((p) => (p[0] === 'bowl' && p[3]) || p[0] === 'shards' || (p[0] === 'decal' && ['oil', 'paper'].includes(p[4])) || (p[0] === 'decal' && p[4] === 'wanted' && Math.abs(p[1] - A.blds.hx_dice.x) < 1.6)).map((p) => p[0] + (p[4] ? ':' + p[4] : ''));
    return { open: ['houxiang_1', 'houxiang_2', 'houxiang_3', 'hx_dice', 'houxiang_4', 'houxiang_0'].map((b) => [b, G.isOpen(b, t), !W.shut[b]]), shutters: Object.keys(W.shutters).filter((k) => W.shutters[k].visible), half: vis.filter((p) => p[0] === 'halfdoor').length, trace, drunk: !!K.groups.drunk, people: K.people, lamp: (window.SHL_STAGE3D_DATA.MOOD[W.phase] || {}).lamp, owned2: W.ownG.houxiang_2.visible };
  });
  check('驗收 5：白天骰坊、九尾樓、鬼市照資料關著（門板上著）', day.shutters.includes('hx_dice') && day.shutters.includes('houxiang_4') && day.open.find((q) => q[0] === 'houxiang_0')[2] === false, day);
  check('驗收 5：白天數得到 ' + (day.trace.length + (day.drunk ? 1 : 0)) + ' 樣昨夜的痕跡（≥4：' + day.trace.join('、') + (day.drunk ? '、醉漢還睡著' : '') + '）', day.trace.length + (day.drunk ? 1 : 0) >= 4, day.trace);
  check('白天 3–5 個人（' + day.people + '）', day.people >= 3 && day.people <= 5, day.people);
  check('牙行、寄魂鋪、換骨暗診資料上全天開：白天也開（不上門板）、只開半扇門、不點燈（燈的強度 ' + day.lamp + '）', day.open.slice(0, 3).every((q) => q[1] && q[2]) && !['houxiang_1', 'houxiang_2', 'houxiang_3'].some((b) => day.shutters.includes(b)) && day.half >= 2 && day.lamp === 0, day.open);
  // 任何時辰：沒有孩童、沒有被綁被關的人（掃擺設表的背景人、門口的人、擺件種類）
  const safe = await pg.evaluate(() => {
    const A = window.SHL_STAGE3D_DATA.AREA.houxiang, specs = A.crowd.map((e) => e[2]).concat(A.decor.map((d) => String(d[3]).replace(/^~/, '')));
    const vars = specs.map((s) => s.split(':')).map((q) => (q[0] === 'drag' ? [q[1], q[2]] : q[0] === 'beast' ? [] : [q[1]])).flat();
    const kinds = A.props.concat(Object.values(A.owned).flat(), A.timed.map((q) => q[1]).flat()).map((p) => p[0]);
    return { vars: [...new Set(vars)], kinds: [...new Set(kinds)], poses: [...new Set(specs.map((s) => s.split(':')[0]))], silh: A.props.filter((p) => p[0] === 'silh').map((p) => p[4]) };
  });
  check('驗收 5：任何時辰都沒有孩童立牌（換色只有成年人：' + safe.vars.join('、') + '）', safe.vars.length > 5 && !safe.vars.some((v) => /child|kid/.test(v)) && safe.vars.every((v) => api.vars.includes(v)), safe.vars);
  check('驗收 5：沒有被綁、被關、被押的人：沒有籠子、鐐銬、綁人的姿勢（擺件 ' + safe.kinds.length + ' 種）', !safe.kinds.some((k) => /cage|chain|shackle|stock|rope_?man|bound|籠|鐐/.test(k)) && !safe.poses.some((p) => /bound|tied|cage|kneel/.test(p)), safe.kinds);
  check('九尾樓只靠燈籠、紗簾、樓高與窗紙剪影（剪影只有舉杯、彈琵琶、盯梢）；門口只有招手的夥計與管事', safe.silh.every((s) => ['drink', 'pipa', 'peek'].includes(s)) && await pg.evaluate(() => window.SHL_STAGE3D_DATA.AREA.houxiang.crowd.filter((e) => Math.abs(e[0] - 6.6) < 2.2 && e[1] < -1.6 && e[1] > -4).every((e) => /^(wave|reach):clerk/.test(e[2]))), safe.silh);
  // 驗收 2：六家門面各有專屬擺件、彼此不同
  const face = await pg.evaluate(() => {
    const A = window.SHL_STAGE3D_DATA.AREA.houxiang, all = A.props.concat(Object.values(A.owned).flat());
    const box = (id) => { if (id === 'houxiang_0') { const m = A.marks.houxiang_0; return [m[0], m[2], m[3], m[5]]; } const B = A.blds[id]; return [B.x - B.w / 2 - 0.4, B.z - B.d / 2, B.x + B.w / 2 + 0.4, B.z + B.d / 2 + 1.6]; };
    const out = {};
    ['houxiang_0', 'houxiang_1', 'houxiang_2', 'houxiang_3', 'hx_dice', 'houxiang_4'].forEach((id) => { const b = box(id), own = (A.owned[id] || []).map((p) => p[0]); out[id] = [...new Set(all.filter((p) => p[1] >= b[0] && p[1] <= b[2] && (p[0] === 'hang' ? p[3] : p[2]) >= b[1] && (p[0] === 'hang' ? p[3] : p[2]) <= b[3]).map((p) => p[0] + (p[0] === 'decal' || p[0] === 'silh' ? ':' + p[4] : p[0] === 'mstall' ? ':' + p[3] : p[0] === 'sign' ? ':' + p[4] : '')).concat(own))].sort(); });
    const walls = ['houxiang_1', 'houxiang_2', 'houxiang_3', 'hx_dice', 'houxiang_4'].map((id) => A.blds[id].wall + (A.blds[id].upper ? '+' + (A.blds[id].upper.upper ? 3 : 2) : ''));
    return { out, walls };
  });
  const ids = Object.keys(face.out), only = ids.map((id) => face.out[id].filter((k) => !/^(hang|sign|decal:water|decal:wanted|decal:torn|tuft|crate|jar|barrel|gutter|line|lanewall)/.test(k) && ids.every((o) => o === id || !face.out[o].includes(k))));
  check('驗收 2：遮掉招牌字也分得出六家——每一家門口都有別家沒有的擺件（' + ids.map((id, i) => id + '：' + only[i].join('/')).join('；') + '）', only.every((o) => o.length >= 1) && new Set(ids.map((id) => face.out[id].join())).size === 6, face.out);
  check('驗收 2：五棟的牆與層數彼此不同（' + face.walls.join('、') + '）', new Set(face.walls).size === 5, face.walls);

  // ===== 4. 黃昏、出事時 =====
  await at(pg, 'houxiang', 18.5, 'clear', 2); await pg.waitForTimeout(80);
  const dusk = await kit(pg);
  check('黃昏：夥計架梯子點燈（reach）、鬼市的人推車扛箱進巷', dusk.poses.includes('reach') && (dusk.groups.setup || 0) >= 2, dusk.groups);
  const bigDay = await pg.evaluate(() => { const TM = window.SHL_TIME; for (let d = 1; d < 120; d++) if (window.SHL_DATA.PITS.dy.big.days.includes(TM.dayOfSeason((d - 1) * 1440))) return d; return null; });
  await at(pg, 'houxiang', 22.2, 'clear', bigDay + 1); await pg.waitForTimeout(60);
  const pit = await kit(pg);
  await at(pg, 'houxiang', 23.2, 'clear', bigDay); await pg.waitForTimeout(60);
  const big = await kit(pg);
  check('鬥坑夜場（22 時前後）：側邊樓梯口擠著往下看的人（' + (pit.groups.pit || 0) + '）；大場（第 ' + bigDay + ' 天 23 時）人更多、骰坊門口多兩個打手', (pit.groups.pit || 0) >= 3 && !pit.tags.includes('big') && big.tags.includes('big') && (big.groups.pit || 0) > (pit.groups.pit || 0) && (big.groups.guardx || 0) === 2, { pit: pit.groups, big: big.groups });
  await at(pg, 'houxiang', 22, 'clear', 1, 'hunt'); await pg.waitForTimeout(60);
  const hunt = await kit(pg);
  check('黑水追殺（S.hostility.black > 0）：骰坊兩個打手轉身擋門、不再架人', (hunt.groups.block || 0) === 2 && !hunt.groups.drag, hunt.groups);
  await at(pg, 'houxiang', 22, 'clear', 1, 'expose'); await pg.waitForTimeout(60);
  const ex = await kit(pg), exShut = await pg.evaluate(() => window.SHL_LOCAL3D._t.W().shut.hx_dice);
  check('揭發之後（exposeUntil）：骰坊不開（照資料）、圍骰的人散了、巷口多一個盯梢的兵', exShut && !ex.groups.dice && (ex.groups.watch || 0) === 1, ex.groups);
  await at(pg, 'houxiang', 22, 'clear', 1);
  check('鬼市突查：沒有持續的狀態可讀（js/black.js 只記今天判過），不畫——標記在 SD.TAGS.houxiang 只有 pit／big／expose／hunt', !(await pg.evaluate(() => String(window.SHL_STAGE3D_DATA.TAGS.houxiang))).includes("tag('raid')"));

  // ===== 5. 別處照舊 =====
  const other = [];
  for (const [id, h] of [['huiyao', 10], ['chishi', 11], ['duyin', 10]]) { await at(pg, id, h, 'clear', 3); await pg.waitForTimeout(80); other.push(await pg.evaluate(() => { const s = window.SHL_LOCAL3D.state(), k = window.SHL_LOCAL3D._kit.state(), W = window.SHL_LOCAL3D._t.W(); return [s.area, s.blds.length, W.crowd ? 1 : 0, k.refl, (W.timed || []).length]; })); }
  // DEV-ART3-l 起三處也有自己的背景人與照時辰開關的擺件（回補），這裡只看建築數不變、沒有後巷的積水倒影
  check('灰窯鎮、赤石廢礦、關城主街照舊（建築數不變、沒有後巷的倒影）', other[0][0] === 'huiyao' && other[0][1] === 8 && other[1][0] === 'chishi' && other[2][0] === 'duyin' && other[2][1] === 7 && other.every((q) => q[3] === 0), other);
  // fx=0：只畫一幀（閒置一秒不再重畫）
  await at(pg, 'houxiang', 22, 'clear', 1); await pg.waitForTimeout(100);
  const still = await pg.evaluate(() => new Promise((res) => { const S3 = window.SHL_STAGE3D, f = S3.draw; let n = 0; S3.draw = function () { n++; return f.apply(this, arguments); }; setTimeout(() => { S3.draw = f; res(n); }, 1000); }));
  check('fx=0：後巷閒置一秒不重畫（' + still + ' 次）', still === 0, still);
  await pg.close();

  // ===== 6. 效能（有動畫；夜裡人最多時）=====
  const pa = await ctx.newPage(); watch(pa);
  await open(pa, root + '&art=3');
  const pf = {};
  for (const [id, h, d] of [['huiyao', 10, 3], ['houxiang', 22, 1]]) {
    await at(pa, id, h, 'clear', d); await pa.waitForTimeout(700);
    let fr = await frames(pa, 1500); if (!frameOk(fr).ok) { await pa.waitForTimeout(1500); fr = await frames(pa, 1500); }
    pf[id] = frameOk(fr);
  }
  const lvl = await pa.evaluate(() => window.SHL_STAGE3D.level());
  check('閒置：後巷夜裡（' + frameTxt(pf.houxiang) + '）過（中位數 ≤50ms、>100ms 的幀 ≤5%）；灰窯鎮 ' + frameTxt(pf.huiyao) + '；效能等級 ' + lvl, pf.houxiang.ok, pf);
  // 走動：點翻找處，主角走過去（換幀、重排）
  await at(pa, 'houxiang', 22, 'clear', 1); await pa.waitForTimeout(500);
  const wk = pa.evaluate(() => new Promise((res) => { const fr = []; let last = performance.now(); const t0 = last; const f = (t) => { fr.push(t - last); last = t; if (t - t0 > 2500) return res(fr.slice(2)); requestAnimationFrame(f); }; requestAnimationFrame(f); }));
  await pa.evaluate(() => { window.SHL_TRIP._t.setMode('full'); window.SHL_LOCAL3D._x.walkPts([[-6.2, 0.9], [-2.0, 1.2], [2.0, 0.4], [-6.2, 0.9]], 2.2, () => {}); });
  const fW = frameOk(await wk);
  check('走動（主角沿巷子走、上石階再下來，2.2 秒）：' + frameTxt(fW), fW.ok, fW);
  await pa.close();

  // ===== 7. 截圖 =====
  if (WANT_SHOTS) {
    fs.mkdirSync(SHOTS, { recursive: true });
    const sc = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    const save = (f, buf) => { fs.writeFileSync(path.join(SHOTS, f), buf); const kb = Math.round(buf.length / 1024); check('截圖 ' + f + '（' + kb + 'KB ≤ 300KB）', kb <= 300); return buf; };
    const p = await sc.newPage(); watch(p);
    await open(p, root + '&art=3&fx=0');
    const best = () => p.evaluate(() => { window.SHL_STAGE3D._t.setLevel(0); window.SHL_LOCAL3D._t.draw(); });
    const go = async (h, d, wx, extra) => { await at(p, 'houxiang', h, wx || 'clear', d, extra); await p.waitForTimeout(250); await best(); await p.mouse.move(1270, 715); await p.waitForTimeout(100); };
    const shot = async (f, q) => save(f, await p.screenshot({ type: 'jpeg', quality: q || 82 }));
    const grab = async (clip) => (await p.screenshot({ type: 'jpeg', quality: 90, clip: clip || { x: 253, y: 7, width: 794, height: 480 } })).toString('base64');
    const compose = async (f, cells, labels, cols) => {
      const cmp = await sc.newPage();
      await cmp.setContent('<body style="margin:0;background:#16140f"><canvas id="c" width="1280" height="720"></canvas></body>');
      await cmp.evaluate(async ([cs, labs, cols]) => {
        const load = (s) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/jpeg;base64,' + s; });
        const g = document.getElementById('c').getContext('2d'); g.fillStyle = '#16140f'; g.fillRect(0, 0, 1280, 720);
        const ims = []; for (const c of cs) ims.push(await load(c));
        const rows = Math.ceil(cs.length / cols), w = Math.floor((1280 - 6 * (cols + 1)) / cols), h = Math.min(Math.floor((720 - 6 * (rows + 1)) / rows), Math.round(w * ims[0].height / ims[0].width)), ww = Math.round(h * ims[0].width / ims[0].height);
        for (let i = 0; i < cs.length; i++) { const im = ims[i], c = i % cols, r = Math.floor(i / cols), x = 6 + c * (w + 6) + Math.round((w - ww) / 2), y = 6 + r * (h + 6) + Math.round((720 - rows * (h + 6) - 6) / 2); g.drawImage(im, x, y, ww, h); g.font = '18px sans-serif'; g.fillStyle = 'rgba(16,14,10,.85)'; g.fillRect(x + 4, y + h - 32, g.measureText(labs[i]).width + 20, 28); g.fillStyle = '#e8dcbc'; g.fillText(labs[i], x + 14, y + h - 12); }
      }, [cells, labels, cols]);
      save(f, await cmp.screenshot({ type: 'jpeg', quality: 84 })); await cmp.close();
    };
    await go(22, 1); await shot('devart3i-01-night.jpg'); const night = await grab();
    await go(11, 2); await shot('devart3i-02-day.jpg'); const dayg = await grab();
    await go(18.5, 2); await shot('devart3i-03-dusk-lamplighter.jpg');
    // 六家門面近看（夜裡）
    await go(22, 1);
    const cells = [], labs = [];
    for (const [nm, x, z, w] of [['牙行', -6.6, -0.2, 6], ['寄魂鋪', -4.7, -0.4, 5.5], ['換骨暗診', -2.6, -0.6, 5.5], ['鬼市骰坊', 1.4, -0.5, 7.5], ['九尾樓', 6.6, -2.6, 9], ['鬼市', 5.9, 0.6, 7]]) { await p.evaluate(([x, z, w]) => window.SHL_LOCAL3D._kit.look(x, z, w), [x, z, w]); cells.push(await grab()); labs.push(nm); }
    await p.evaluate(() => window.SHL_LOCAL3D._kit.look());
    await compose('devart3i-04-six-facades.jpg', cells, labs, 3);
    // 三件正在發生的事
    const ev = [];
    for (const [x, z] of [[1.4, 0.0], [3.3, 0.9], [-6.5, 0.6]]) { await p.evaluate(([x, z]) => window.SHL_LOCAL3D._kit.look(x, z, 6), [x, z]); ev.push(await grab()); }
    await p.evaluate(() => window.SHL_LOCAL3D._kit.look());
    await compose('devart3i-05-three-events.jpg', ev, ['① 架著輸光的賭客往外推', '② 圍骰、一個站起來指著吵', '③ 巡兵背對巷子掂錢、牙行門口低聲談'], 3);
    await go(22, 1, 'rain'); await shot('devart3i-06-rain-night.jpg');
    const bigDay2 = await p.evaluate(() => { const TM = window.SHL_TIME; for (let d = 1; d < 120; d++) if (window.SHL_DATA.PITS.dy.big.days.includes(TM.dayOfSeason((d - 1) * 1440))) return d; return null; });
    await go(23.2, bigDay2); const bigg = await grab();
    await go(22, 1, 'clear', 'hunt'); const huntg = await grab();
    await go(22, 1, 'clear', 'expose'); const expg = await grab();
    await compose('devart3i-07-incidents.jpg', [bigg, huntg, expg, night], ['鬥坑大場（23 時）', '黑水追殺：打手擋門', '揭發之後：骰坊不開、多一個兵', '平常的夜裡'], 2);
    await at(p, 'duyin', 22, 'clear', 1); await p.waitForTimeout(250); await best(); await p.mouse.move(1270, 715); const dyN = await grab();
    await compose('devart3i-08-street-vs-alley.jpg', [dyN, night], ['關城主街・夜裡宵禁', '後巷・夜裡最熱鬧'], 2);
    // 改前改後（同時辰：夜裡 22 時）；改前用 DEV-ART3-f 留下的截圖
    const before = fs.readFileSync(path.join(ROOT, 'docs/evidence/shots-devart3f-1201/devart3f-05-houxiang-night-open.jpg')).toString('base64');
    const crop = await sc.newPage(); await crop.setContent('<body style="margin:0"><img id="i" src="data:image/jpeg;base64,' + before + '"></body>'); const bcrop = (await crop.screenshot({ type: 'jpeg', quality: 90, clip: { x: 253, y: 7, width: 794, height: 480 } })).toString('base64'); await crop.close();
    await compose('devart3i-09-before-after.jpg', [bcrop, night], ['改前（DEV-ART3-f）・22 時', '改後・22 時'], 2);
    await compose('devart3i-10-day-night.jpg', [dayg, night], ['白天 11 時：門板上著、昨夜的痕跡', '夜裡 22 時'], 2);
    // 共用零件改到的地方：灰窯鎮、赤石廢礦看一眼
    await at(p, 'huiyao', 10, 'clear', 3); await p.waitForTimeout(250); await best(); await p.mouse.move(1270, 715); const hy = await grab();
    await at(p, 'chishi', 11, 'clear', 3); await p.waitForTimeout(250); await best(); await p.mouse.move(1270, 715); const cs = await grab();
    await at(p, 'duyin', 10, 'clear', 3); await p.waitForTimeout(250); await best(); await p.mouse.move(1270, 715); const dy = await grab();
    await compose('devart3i-11-others-unchanged.jpg', [hy, cs, dy], ['灰窯鎮', '赤石廢礦', '關城主街'], 3);
    await sc.close();
  }

  check('console 0 error', consoleErrors.length === 0, consoleErrors.slice(0, 5));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS' + (pass === results.length ? '' : '，' + (results.length - pass) + ' FAIL'));
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
