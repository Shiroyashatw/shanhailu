/* 《山海錄》DEV-ART3-f：立體場景——渡陰關（關城主街＋後巷）做成能玩的場景、「大地方分區」的骨架（Node + Playwright，headless Chromium；全部帶 ?art=3，除了對照組）。
 * 用法：node tests/e2e-devart3f.js [--shots]
 *   --shots  另存給製作人看的截圖（1280×720、JPEG、每張 ≤300KB）至 docs/evidence/shots-devart3f-1201/
 * 涵蓋：預設不帶 art=3 照舊；主街 6 棟＋關門、後巷 6 棟都有唯一的 testid、點擊框蓋在投影出來的建築上、點了進對的建築；
 *   出口（看得見、寫著通往哪裡、亮環）與城內示意圖；用出口換分區與用原本的按鈕換，結算後的狀態相同（去、回）；東出西進（讀主角進場的位置）；
 *   後巷的按鈕不在＝沒有巷口、示意圖沒有那一塊；王法盯緊時回程鎖著（寫原因、點了不動）；後巷的營業時辰（夜裡亮、白天門板上著、攤上沒貨、沒人）；
 *   FOLK.duyin：街上有名字的人＝不帶 art=3 時 sceneStreet 列的、路人有兵、夜裡更少；主街與後巷畫了的東西對到既有功能；
 *   換分區的演出（先結算、約 1 秒、主角從對應的邊走進來）；fx=0 直接換；灰窯鎮沒有示意圖、行為不變；來回換 10 次場景物件數不增加；
 *   效能（中位數 ≤50ms、>100ms 的幀 ≤5%，兩個分區不比灰窯鎮慢）；testid 不重複；console 0 error。 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { frameOk, frameTxt } = require('./lib-frames');

const ROOT = path.resolve(__dirname, '..');
const SHOTS = path.join(ROOT, 'docs/evidence/shots-devart3f-1201');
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
// 把時間設到某天某時、站到某個地點（day＝第幾天，從 1 起）
const at = (page, id, hour, wx, day) => page.evaluate(([id, hour, wx, day]) => { const G = window.SHL, S = G.state; if (hour !== undefined) S.t = ((day || Math.floor(S.t / 1440) + 1) - 1) * 1440 + Math.round(hour * 60); window.SHL_TIME._force(wx ? { wx } : {}); S.loc = id; S.townTab = null; S.street = null; S.overlay = null; S.scene = window.SHL_DATA.PLACES[id] ? 'town' : 'wild'; G._k.emit(); }, [id, hour, wx, day]);
async function open(page, url) {
  for (let i = 0; i < 6; i++) {
    await page.goto(url); await page.waitForSelector('[data-testid=town]'); await s3Ready(page);
    if (!/art=3/.test(url)) return;
    await at(page, 'duyin', 10, undefined, 1); await page.waitForTimeout(150);
    if (await page.evaluate(() => window.SHL_STAGE3D.status() === 'ready' && window.SHL_LOCAL3D.on())) return;
    console.log('      （立體場景退回了：' + await page.evaluate(() => window.SHL_STAGE3D.why()) + '，重開）');
  }
}
const frames = (page, ms) => page.evaluate((ms) => new Promise((res) => { const fr = []; let last = performance.now(); const t0 = last; const f = (t) => { fr.push(t - last); last = t; if (t - t0 > ms) return res(fr.slice(3)); requestAnimationFrame(f); }; requestAnimationFrame(f); }), ms);
const ex = (page) => page.evaluate(() => window.SHL_LOCAL3D._exit.state());
const center = (page, tid) => page.evaluate((tid) => { const e = document.querySelector('[data-testid="' + tid + '"]'); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, tid);
const dupIds = (page) => page.evaluate(() => { const c = {}; document.querySelectorAll('[data-testid]').forEach((e) => { const k = e.getAttribute('data-testid'); c[k] = (c[k] || 0) + 1; }); return Object.keys(c).filter((k) => c[k] > 1); });
// 建築的點擊框：蓋在投影出來的外框上（DOM 框＝state().blds 的框 ±2px），投影出來的那一點（牆面中段）點得到這個框
const bldCheck = (page, ids) => page.evaluate((ids) => {
  const X = window.SHL_LOCAL3D._x, C = X.cur(), W = C.W, el = C.el, er = el.getBoundingClientRect(), out = [];
  ids.forEach((id) => {
    const e = el.querySelector('[data-testid="bld-' + id + '"]'), b = W.boxes[id];
    if (!e || !b) { out.push({ id, ok: false, why: !e ? 'noDom' : 'noBox' }); return; }
    const r = e.getBoundingClientRect(), p = X.rectOf(W, [b[0], b[1], (b[2] + b[5]) / 2, b[3], b[4], b[5]]), q = X.rectOf(W, b);
    const fit = Math.abs(r.left - er.left - p.x) <= 2 && Math.abs(r.top - er.top - p.y) <= 2 && Math.abs(r.width - p.w) <= 2 || (Math.abs(r.left - er.left - q.x) <= 3 || r.width >= q.w - 3);
    const c = X.scr(W, (b[0] + b[3]) / 2, b[1] + (b[4] - b[1]) * 0.4, b[5]), hit = document.elementsFromPoint(er.left + c[0], er.top + c[1]).includes(e);
    out.push({ id, ok: fit && hit, fit, hit });
  });
  return out;
}, ids);
const stateSig = (page) => page.evaluate(() => JSON.stringify(window.SHL.state));

(async () => {
  const srv = await serve();
  const root = 'http://127.0.0.1:' + srv.address().port + '/index.html?seed=' + SEED + '&fresh=1&origin=drifter';
  const browser = await chromium.launch();
  const consoleErrors = [];
  const watch = (page) => { page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); }); page.on('pageerror', (e) => consoleErrors.push('pageerror: ' + e.message)); };
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });

  // ===== 1. 對照組（不帶 art=3）：照舊；記下街上的人、用原本的按鈕進出後巷 =====
  const p0 = await ctx.newPage(); watch(p0);
  await p0.goto(root + '&fx=0'); await p0.waitForSelector('[data-testid=town]');
  const HOURS = [[1, 10], [1, 22], [2, 7]];
  const base = [];
  for (const [d, h] of HOURS) { await at(p0, 'duyin', h, undefined, d); base.push(await p0.evaluate(() => Array.from(document.querySelectorAll('[data-testid=town] .fig[data-a=street]')).map((e) => e.dataset.v).sort().join(','))); }
  check('預設不帶 art=3：沒有立體場景、沒有出口與示意圖、後巷按鈕照舊', await p0.evaluate(() => typeof window.THREE === 'undefined' && !document.querySelector('[data-testid=stage3d]') && !document.querySelector('[data-testid=dmap]') && !document.querySelector('[data-testid^="exit-"]') && !!document.querySelector('[data-testid=black-alley]')));
  await p0.close();

  // ===== 2. 主街（art=3、fx=0） =====
  const pg = await ctx.newPage(); watch(pg);
  await open(pg, root + '&art=3&fx=0&walk=0');
  await at(pg, 'duyin', 10, 'clear', 1); await pg.waitForTimeout(80);
  const st0 = await pg.evaluate(() => window.SHL_LOCAL3D.state());
  check('渡陰關主街是立體場景（城鎮畫面、擺設表 duyin）', st0 && st0.area === 'duyin' && st0.view === 'town' && st0.stage, st0 && [st0.area, st0.view]);
  const DY = await pg.evaluate(() => window.SHL_DATA.PLACES.duyin.buildings.slice());
  const bc = await bldCheck(pg, DY.concat(['gate']));
  check('主街 6 棟＋關門：每一棟都有點擊框、蓋在投影出來的建築上、建築那一點點得到它（' + DY.join('、') + '）', DY.length === 6 && bc.every((q) => q.ok), bc);
  const dup1 = await dupIds(pg);
  check('主街：testid 一個不少、每個唯一', dup1.length === 0 && await pg.evaluate((ids) => ids.every((id) => !!document.querySelector('[data-testid="bld-' + id + '"]')), DY), dup1);
  const look = await pg.evaluate(() => { const A = window.SHL_STAGE3D_DATA.AREA.duyin, b = window.SHL_LOCAL3D._x.cur().W.boxes; return { tower: b.dy_tower, wall: A.props.find((p) => p[0] === 'citywall'), market: A.blds.dy_market, apoth: b.dy_apoth }; });
  check('關樓貼著城牆（在城牆上）、藥攤在街心、天星關市在街邊', look.tower[2] <= look.wall[2] + look.wall[5] / 2 && look.tower[5] >= look.wall[2] - look.wall[5] / 2 && look.tower[1] >= look.wall[4] - 0.01 && Math.abs((look.apoth[0] + look.apoth[3]) / 2) < 0.5, look);
  // 點了進對的建築（照點擊框的中心點下去：主角走過去、按原本那一棟）
  const into = [];
  for (const id of DY) {
    await at(pg, 'duyin', 10, 'clear', 1); await pg.waitForTimeout(40);
    const c = await pg.evaluate((id) => { const X = window.SHL_LOCAL3D._x, W = X.cur().W, b = W.boxes[id], er = X.cur().el.getBoundingClientRect(), p = X.scr(W, (b[0] + b[3]) / 2, b[1] + (b[4] - b[1]) * 0.4, b[5]); return [er.left + p[0], er.top + p[1]]; }, id);
    await pg.mouse.click(c[0], c[1]); await pg.waitForTimeout(60);
    into.push([id, await pg.evaluate(() => window.SHL.state.townTab)]);
  }
  check('主街：點每一棟都進到那一棟（townTab）', into.every(([a, b]) => a === b), into);
  await at(pg, 'duyin', 10, 'clear', 1); await pg.waitForTimeout(40);
  const objs = await pg.evaluate(() => ['o3-board', 'o3-recruit', 'o3-forge'].map((t) => { const e = document.querySelector('[data-testid=' + t + ']'); return [t, e && e.getAttribute('data-o3for')]; }));
  check('主街畫了、有功能的東西可點：委託板與募兵的桌→募兵處、軍械坊的爐→軍械坊；火盆沒有點擊框', objs[0][1] === 'bld-dy_board' && objs[1][1] === 'bld-dy_board' && objs[2][1] === 'bld-dy_smith' && await pg.evaluate(() => !document.querySelector('[data-testid=o3-brazier]')), objs);
  const rc = await center(pg, 'o3-recruit'); await pg.mouse.click(rc[0], rc[1]); await pg.waitForTimeout(60);
  check('點募兵的桌＝進破曉募兵處', await pg.evaluate(() => window.SHL.state.townTab) === 'dy_board');
  await at(pg, 'duyin', 10, 'clear', 1); await pg.waitForTimeout(40);
  // 出口與示意圖
  const e1 = await ex(pg), lb = await pg.evaluate(() => { const e = document.querySelector('[data-testid=exit-houxiang]'); return e && { text: e.querySelector('.lc3exl').textContent, side: e.dataset.side }; });
  check('主街東邊有看得見的巷口（exit-houxiang：寫著「後巷」、在畫面右半邊、有亮環）', e1.district === '渡陰關' && e1.exits.length === 1 && e1.exits[0].shown && e1.exits[0].ring && e1.exits[0].dom && /後巷/.test(lb.text) && lb.side === 'e' && e1.exits[0].rect.x > 398, { e1, lb });
  check('原本的按鈕（black-alley）還在、可點', await pg.evaluate(() => { const b = document.querySelector('[data-testid=black-alley]'); return !!b && !b.disabled && b.offsetWidth > 0; }));
  check('城內示意圖：兩塊（關城主街＝你在這裡、後巷可去）', e1.map.length === 2 && e1.map.find((m) => m.id === 'duyin').on && !e1.map.find((m) => m.id === 'houxiang').dis, e1.map);
  // 走過去的小卡
  const ec = await center(pg, 'exit-houxiang'); await pg.mouse.move(ec[0], ec[1]); await pg.waitForTimeout(60);
  const card = await pg.evaluate(() => { const c = document.querySelector('[data-testid=o3-card]'); return c && c.textContent; });
  check('移到巷口上：高亮＋小卡（寫著後巷、不花時間）', !!card && /後巷/.test(card) && /不花時間/.test(card) && await pg.evaluate(() => window.SHL_LOCAL3D._hit.state().hl === 'exit:houxiang'), card);
  await pg.mouse.move(1270, 715);

  // ===== 3. 後巷 =====
  await at(pg, 'houxiang', 22, 'clear', 1); await pg.waitForTimeout(80);
  const HX = await pg.evaluate(() => Object.keys(window.SHL_DATA.BUILDINGS).filter((b) => window.SHL_DATA.BUILDINGS[b].place === 'houxiang'));
  const st1 = await pg.evaluate(() => window.SHL_LOCAL3D.state());
  check('後巷是立體場景（野外畫面、擺設表 houxiang）', st1 && st1.area === 'houxiang' && st1.view === 'wild', st1 && [st1.area, st1.view]);
  const need = ['houxiang_0', 'houxiang_1', 'houxiang_2', 'houxiang_3', 'houxiang_4', 'hx_dice'];
  const bh = await bldCheck(pg, HX);
  check('後巷掛的建築逐一都在場景裡（' + HX.length + ' 棟：鬼市、牙行、寄魂鋪、換骨暗診、九尾樓、鬼市骰坊）、點擊框蓋在建築上', need.every((b) => HX.includes(b)) && bh.every((q) => q.ok), bh);
  const dup2 = await dupIds(pg);
  check('後巷：testid 每個唯一', dup2.length === 0, dup2);
  const hin = [];
  for (const id of HX) {
    await at(pg, 'houxiang', 22, 'clear', 1); await pg.waitForTimeout(40);
    const c = await pg.evaluate((id) => { const X = window.SHL_LOCAL3D._x, W = X.cur().W, b = W.boxes[id], er = X.cur().el.getBoundingClientRect(), p = X.scr(W, (b[0] + b[3]) / 2, b[1] + (b[4] - b[1]) * 0.4, b[5]); return [er.left + p[0], er.top + p[1]]; }, id);
    await pg.mouse.click(c[0], c[1]); await pg.waitForTimeout(60);
    const viaScene = await pg.evaluate(() => { const S = window.SHL.state; return [S.townTab, (S.log[S.log.length - 1] || {}).text]; });
    await at(pg, 'houxiang', 22, 'clear', 1); await pg.waitForTimeout(40);
    const viaBtn = await pg.evaluate((id) => { document.querySelector('[data-testid="bld-' + id + '"]').click(); const S = window.SHL.state; return [S.townTab, (S.log[S.log.length - 1] || {}).text]; }, id);
    hin.push([id, viaScene, viaBtn]);
  }
  check('後巷：點每一棟＝點原本那一棟的按鈕（進去；鬼市沒聽說過照規則擋下、日誌一樣）', hin.every(([id, a, b]) => JSON.stringify(a) === JSON.stringify(b) && (a[0] === id || id === 'houxiang_0')), hin);
  await at(pg, 'houxiang', 22, 'clear', 1); await pg.waitForTimeout(40);
  const hobj = await pg.evaluate(() => ['o3-fire', 'o3-wood', 'o3-look'].map((t) => !!document.querySelector('[data-testid=' + t + ']')));
  check('後巷的營火位、柴、翻找處是場景裡可點的物件（o3-fire、o3-wood、o3-look）', hobj.every(Boolean), hobj);
  // 營業時辰：夜裡開（亮）、白天關（門板、沒貨、沒人、窗不亮）
  const opState = (page) => page.evaluate(() => { const W = window.SHL_LOCAL3D._t.W(), on = (id) => !W.shut[id]; return { shut: W.shut, shutters: Object.keys(W.shutters).filter((k) => W.shutters[k].visible), market: W.ownG.houxiang_0.visible, decor: W.decor.filter((m) => m.visible).length, win: (W.bwin.hx_dice || []).some((m) => m.emissiveIntensity > 0), dice: on('hx_dice') }; });
  const night = await opState(pg);
  await at(pg, 'houxiang', 11, 'clear', 2); await pg.waitForTimeout(60);
  const day = await opState(pg);
  const isOpen = await pg.evaluate(() => ['houxiang_0', 'hx_dice', 'houxiang_4', 'houxiang_1'].map((b) => [b, window.SHL.isOpen(b, window.SHL.state.t)]));
  check('後巷夜裡（22 時）：鬼市擺出貨與燈、骰坊窗亮、九尾樓開、有攤主與客人', night.dice && night.market && night.win && night.decor >= 5 && night.shutters.length === 0, night);
  check('後巷白天（11 時）：鬼市、骰坊、九尾樓照資料沒開（' + isOpen.map((q) => q.join(':')).join('、') + '）：門板上著、攤上沒貨、窗不亮、沒有人', day.shutters.includes('hx_dice') && day.shutters.includes('houxiang_4') && !day.market && !day.win && day.decor === 0 && isOpen[0][1] === false && isOpen[3][1] === true && !day.shutters.includes('houxiang_1'), { day, isOpen });
  // 回程出口
  await at(pg, 'houxiang', 22, 'clear', 1); await pg.waitForTimeout(40);
  const e2 = await ex(pg), lb2 = await pg.evaluate(() => { const e = document.querySelector('[data-testid=exit-duyin]'); return e && { text: e.querySelector('.lc3exl').textContent, side: e.dataset.side }; });
  check('後巷西邊有回關城主街的出口（exit-duyin，寫著「關城主街」）、原本的 black-street 還在', e2.exits[0].shown && e2.exits[0].ring && /關城主街/.test(lb2.text) && lb2.side === 'w' && await pg.evaluate(() => !!document.querySelector('[data-testid=black-street]')), { e2, lb2 });
  // 王法盯緊：回程鎖著，寫原因，點了不動
  const why = await pg.evaluate(() => { const S = window.SHL.state; S.wanted.wang = { w: 70, tier: 3, charges: [], felony: true, spreadW: 0, lastT: S.t }; window.SHL._k.emit(); return window.SHL_DATA.BLACK ? null : null; });
  void why;
  const e3 = await ex(pg), lk = await pg.evaluate(() => { const e = document.querySelector('[data-testid=exit-duyin]'); return { dis: e && e.getAttribute('aria-disabled'), t: e && e.textContent, btn: document.querySelector('[data-testid=black-street]').disabled }; });
  const lc = await center(pg, 'exit-duyin'); await pg.mouse.click(lc[0], lc[1]); await pg.waitForTimeout(60);
  const mb = await pg.evaluate(() => { const b = document.querySelector('[data-testid=dmap-duyin]'); return b && { dis: b.disabled, why: b.title }; });
  if (mb && !mb.dis) await pg.click('[data-testid=dmap-duyin]');
  check('王法盯緊（tier 3）：回程出口鎖著（沒有亮環、寫原因）、示意圖那一塊是灰的；點了還在後巷', lk.dis === 'true' && /守衛/.test(lk.t) && lk.btn && !e3.exits[0].ring && mb && mb.dis && /守衛/.test(mb.why) && await pg.evaluate(() => window.SHL.state.loc) === 'houxiang', { lk, mb, ring: e3.exits[0].ring });
  await pg.evaluate(() => { window.SHL.state.wanted = {}; window.SHL._k.emit(); });
  // 後巷的按鈕不在（沒有這條路）＝沒有巷口、示意圖沒有那一塊
  await at(pg, 'duyin', 10, 'clear', 1); await pg.waitForTimeout(40);
  const gone = await pg.evaluate(() => { const B = window.SHL_BLACK, f = B.townHtml; B.townHtml = (st) => f(st).replace(/<(button|div)[^>]*data-testid="black-alley"[^>]*>.*?<\/\1>/, ''); window.SHL._k.emit(); const s = window.SHL_LOCAL3D._exit.state(); const o = { btn: !!document.querySelector('[data-testid=black-alley]'), dom: !!document.querySelector('[data-testid=exit-houxiang]'), shown: s.exits[0].shown, map: s.map.map((m) => m.id) }; B.townHtml = f; window.SHL._k.emit(); return o; });
  check('沒有「進後巷」那顆按鈕時：不畫巷口、沒有點擊框、示意圖沒有後巷那一塊（條件全照原本的按鈕）', !gone.btn && !gone.dom && !gone.shown && gone.map.join() === 'duyin', gone);
  // 東出西進（fx=0：直接換，主角站在進來的那一邊）
  const x1 = await center(pg, 'exit-houxiang'); await pg.mouse.click(x1[0], x1[1]); await pg.waitForTimeout(60);
  const in1 = await ex(pg), w1 = await pg.evaluate(() => window.SHL_LOCAL3D.walking());
  check('fx=0：點巷口直接到後巷（不演、沒有走動）、主角從西邊進來（x ' + in1.pc[0] + '，出口在 ' + -8.6 + '）', in1.here === 'houxiang' && !w1 && in1.pc[0] < -5 && in1.pc[0] > -8.6, in1);
  const x2 = await center(pg, 'exit-duyin'); await pg.mouse.click(x2[0], x2[1]); await pg.waitForTimeout(60);
  const in2 = await ex(pg);
  check('回主街：主角從東邊的巷口出來（x ' + in2.pc[0] + '）', in2.here === 'duyin' && in2.pc[0] > 8, in2);
  // 示意圖點方塊＝走那個出口
  await pg.click('[data-testid=dmap-houxiang]'); await pg.waitForTimeout(60);
  check('點示意圖的「後巷」＝走巷口過去', await pg.evaluate(() => window.SHL.state.loc) === 'houxiang');
  // FOLK.duyin：街上有名字的人照規則（同一個種子、幾個時辰比對）
  const same = [];
  for (let i = 0; i < HOURS.length; i++) { const [d, h] = HOURS[i]; await at(pg, 'duyin', h, undefined, d); await pg.waitForTimeout(40); same.push([d + '日' + h + '時', base[i], await pg.evaluate(() => Array.from(document.querySelectorAll('[data-testid=town] .fig[data-a=street]')).map((e) => e.dataset.v).sort().join(','))]); }
  const vis = await pg.evaluate(() => { const W = window.SHL_LOCAL3D._t.W(); return W.npcs.filter((m) => m.visible).length; });
  check('主街有名字的人＝不帶 art=3 時 sceneStreet 列的（' + HOURS.length + ' 個時辰）、都畫出來', same.every((q) => q[1] === q[2]) && vis === same[same.length - 1][2].split(',').filter(Boolean).length, same);
  await pg.close();

  // ===== 4. 會動的：換分區的演出、路人、記憶體、效能 =====
  const pa = await ctx.newPage(); watch(pa);
  await open(pa, root + '&art=3');
  await at(pa, 'duyin', 10, 'clear', 1); await pa.waitForTimeout(600);
  const fk = await pa.evaluate(() => window.SHL_FOLK.state());
  check('主街有路人行程（SHL_FOLK.state() 有值、上限 ' + (fk && fk.cap) + '）、路人裡有兵（巡邏或下了值的兵）', fk && fk.cap > 0 && fk.walkers.some((w) => w.kind === 'patrol' || w.kind === 'soldier'), fk && fk.walkers.map((w) => w.kind));
  await at(pa, 'duyin', 23, 'clear', 1); await pa.waitForTimeout(300);
  const fkN = await pa.evaluate(() => window.SHL_FOLK.state());
  check('夜裡宵禁：路人上限 ' + fk.cap + ' → ' + fkN.cap + '（比灰窯鎮的夜裡還少：busy.night ' + await pa.evaluate(() => window.SHL_STAGE3D_DATA.FOLK.duyin.busy.night) + '）', fkN.cap < fk.cap && await pa.evaluate(() => window.SHL_STAGE3D_DATA.FOLK.duyin.busy.night < window.SHL_STAGE3D_DATA.FOLK.huiyao.busy.night));
  check('後巷不是城鎮畫面：沒有路人行程（FOLK 只管主街）', await (async () => { await at(pa, 'houxiang', 11, 'clear', 2); await pa.waitForTimeout(100); return pa.evaluate(() => window.SHL_FOLK.state() === null); })());
  // 演出：先結算（按鈕已按、重畫擋著）、主角走到巷口走出去、淡出；新分區從西邊走進來；約 1 秒
  await at(pa, 'duyin', 21, 'clear', 1); await pa.waitForTimeout(500);
  const ac = await center(pa, 'exit-houxiang'), t0 = Date.now();
  await pa.mouse.click(ac[0], ac[1]);
  const mid = await pa.evaluate(() => ({ loc: window.SHL.state.loc, hold: window.SHL_LOCAL3D.hold(), walk: window.SHL_LOCAL3D.walking(), area: window.SHL_LOCAL3D.state().area }));
  let done = null, sawIn = false;
  for (let i = 0; i < 80; i++) { const s = await pa.evaluate(() => ({ area: window.SHL_LOCAL3D.state().area, walk: window.SHL_LOCAL3D.walking(), hold: window.SHL_LOCAL3D.hold() })); if (s.area === 'houxiang' && s.walk) sawIn = true; if (s.area === 'houxiang' && !s.walk && !s.hold) { done = Date.now() - t0; break; } await pa.waitForTimeout(25); }
  const endA = await ex(pa);
  check('換分區的演出：點了先結算（已經在後巷、舊畫面擋著重畫）、主角在主街走向巷口', mid.loc === 'houxiang' && mid.hold && mid.walk && mid.area === 'duyin', mid);
  check('新分區：主角從西邊的巷口走進來站定（x ' + endA.pc[0] + '）；整段約 1 秒（' + done + 'ms）', sawIn && done !== null && done <= 1800 && done >= 500 && endA.pc[0] < -5, { sawIn, done, pc: endA.pc });
  // 演出途中看不到的：fade 收掉、沒有殘留的遮罩
  await pa.waitForTimeout(500);
  check('演完沒有殘留（淡出入的遮罩、走動的遮罩都收掉）', await pa.evaluate(() => !document.querySelector('.lc3fade') && !document.querySelector('[data-testid=local-veil]')));
  // 結算一致：同一個種子，一頁點原本的按鈕、一頁點出口（去、回），結算後的整個狀態相同
  const sig = async (how) => {
    const p = await ctx.newPage(); watch(p); await open(p, root + '&art=3' + (how === 'btn' ? '&fx=0' : ''));
    await at(p, 'duyin', 21, 'clear', 1); await p.waitForTimeout(300);
    const go = async (tid, xt) => { if (how === 'btn') await p.$eval('[data-testid=' + tid + ']', (e) => e.click()); else { const c = await center(p, xt); await p.mouse.click(c[0], c[1]); } for (let i = 0; i < 80 && await p.evaluate(() => window.SHL_LOCAL3D.walking() || window.SHL_LOCAL3D.hold()); i++) await p.waitForTimeout(25); };
    await go('black-alley', 'exit-houxiang'); const a = await stateSig(p);   // UI-D：「後巷」改成平面圖左下的門（div.bld.door），斜視角示意圖蓋在上面，照原本的 data-a 直接點那個元素
    await go('black-street', 'exit-duyin'); const b = await stateSig(p);
    await p.close(); return [a, b];
  };
  const sB = await sig('btn'), sE = await sig('exit');
  const norm = (x) => { const A = JSON.parse(x); delete A.meta.createdAt; return JSON.stringify(A); };   // meta.createdAt＝開新局的牆上時間（兩頁本來就不同）
  const diff = (x, y) => { const A = JSON.parse(x), B = JSON.parse(y); return Object.keys(Object.assign({}, A, B)).filter((k) => JSON.stringify(A[k]) !== JSON.stringify(B[k])); };
  check('同一個種子：點巷口（有演出）與點原本的「後巷」按鈕，結算後的狀態完全相同（時間不動：' + JSON.parse(sE[0]).t + '）', norm(sB[0]) === norm(sE[0]) && JSON.parse(sE[0]).loc === 'houxiang', diff(sB[0], sE[0]));
  check('回程：點出口與點「回到街上」結算後的狀態完全相同', norm(sB[1]) === norm(sE[1]) && JSON.parse(sE[1]).loc === 'duyin', diff(sB[1], sE[1]));
  // 記憶體：來回換 10 次，場景物件數不增加
  const count = () => pa.evaluate(() => { const L = window.SHL_LOCAL3D._x, Ws = L.worlds(), R = window.SHL_STAGE3D.renderer(); let n = 0; Object.keys(Ws).forEach((k) => Ws[k].scene.traverse(() => n++)); return { worlds: Object.keys(Ws).sort().join(','), n, geo: R.info.memory.geometries, tex: R.info.memory.textures }; });
  await pa.evaluate(() => window.SHL_TRIP._t.setMode('off'));
  const hop = async () => { for (const [t, b] of [['exit-duyin', 'black-street'], ['exit-houxiang', 'black-alley']]) { const c = await center(pa, t); if (c) await pa.mouse.click(c[0], c[1]); else await pa.click('[data-testid=' + b + ']'); await pa.waitForTimeout(40); } };
  for (let i = 0; i < 6; i++) await hop();   // 先換幾次（人物立牌的幀貼圖是有上限的快取，頭幾次會補齊）
  const m0 = await count();
  for (let i = 0; i < 10; i++) await hop();
  const m1 = await count();
  check('再來回換 10 次：場景沒有多（' + m1.worlds + '）、物件數 ' + m0.n + ' → ' + m1.n + '、幾何 ' + m0.geo + ' → ' + m1.geo + ' 不增加；貼圖 ' + m0.tex + ' → ' + m1.tex + '（只多人物立牌幀的快取，≤3）', m1.worlds === m0.worlds && m1.n <= m0.n && m1.geo <= m0.geo && m1.tex <= m0.tex + 3 && /duyin/.test(m1.worlds) && /houxiang/.test(m1.worlds), { m0, m1 });
  await pa.evaluate(() => window.SHL_TRIP._t.setMode('full'));
  // 灰窯鎮：沒有示意圖、行為不變
  await at(pa, 'huiyao', 10, 'clear', 2); await pa.waitForTimeout(300);
  const hy = await pa.evaluate(() => ({ st: window.SHL_LOCAL3D.state(), ex: window.SHL_LOCAL3D._exit.state(), map: !!document.querySelector('[data-testid=dmap]'), exits: document.querySelectorAll('[data-testid^="exit-"]').length }));
  check('灰窯鎮：沒有城內示意圖、沒有出口；7 棟＋牌樓照舊', !hy.map && hy.exits === 0 && hy.ex.district === null && hy.st.area === 'huiyao' && hy.st.blds.length === 8, { map: hy.map, exits: hy.exits, blds: hy.st.blds.length });
  const pf = {};
  for (const [id, h] of [['huiyao', 10], ['duyin', 10], ['houxiang', 22]]) {
    await at(pa, id, h, 'clear', 3); await pa.waitForTimeout(700);
    let fr = await frames(pa, 1500); if (!frameOk(fr).ok) { await pa.waitForTimeout(1500); fr = await frames(pa, 1500); }
    pf[id] = frameOk(fr);
  }
  check('閒置：主街（' + frameTxt(pf.duyin) + '）、後巷夜裡（' + frameTxt(pf.houxiang) + '）都過（中位數 ≤50ms、>100ms 的幀 ≤5%）', pf.duyin.ok && pf.houxiang.ok, pf);
  check('不比灰窯鎮慢（灰窯鎮中位數 ' + pf.huiyao.med + 'ms；兩個分區 ≤ 灰窯鎮 ×1.2 或 ≤34ms）', [pf.duyin, pf.houxiang].every((f) => f.med <= Math.max(34, pf.huiyao.med * 1.2)), pf);
  const hopFrames = async () => {
    await at(pa, 'duyin', 10, 'clear', 3); await pa.waitForTimeout(600);
    const tc = await center(pa, 'exit-houxiang');
    const wfP = pa.evaluate(() => new Promise((res) => { const fr = []; let last = performance.now(); const t0 = last; const f = (t) => { fr.push(t - last); last = t; if (t - t0 > 300 && !window.SHL_LOCAL3D.walking() && !window.SHL_LOCAL3D.hold() || t - t0 > 4000) return res(fr.slice(2)); requestAnimationFrame(f); }; requestAnimationFrame(f); }));
    await pa.mouse.click(tc[0], tc[1]);
    return frameOk(await wfP);
  };
  let fW = await hopFrames(); if (!fW.ok) { await pa.waitForTimeout(2000); fW = await hopFrames(); }   // 機器忙時隔一會再量一次（跟 3e 的做法一樣）
  check('換分區途中（走出、換場景、走進）：' + frameTxt(fW) + '（換場景那一幀算在內，>100ms 至多 1 幀）', fW.n > 8 && fW.med <= 50 && fW.slow <= Math.max(1, fW.n * 0.05), fW);
  await pa.close();

  // ===== 5. 截圖 =====
  if (WANT_SHOTS) {
    fs.mkdirSync(SHOTS, { recursive: true });
    const sc = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    const save = (f, buf) => { fs.writeFileSync(path.join(SHOTS, f), buf); const kb = Math.round(buf.length / 1024); check('截圖 ' + f + '（' + kb + 'KB ≤ 300KB）', kb <= 300); return buf; };
    const p = await sc.newPage(); watch(p);
    await open(p, root + '&art=3&fx=0');
    const shot = async (f, q) => { await p.mouse.move(1270, 715); await p.waitForTimeout(120); return save(f, await p.screenshot({ type: 'jpeg', quality: q || 80 })); };
    const grab = async () => { await p.mouse.move(1270, 715); await p.waitForTimeout(80); return (await p.screenshot({ type: 'jpeg', quality: 88, clip: { x: 253, y: 7, width: 794, height: 520 } })).toString('base64'); };
    const compose = async (f, cells, labels, cols) => {
      const cmp = await sc.newPage();
      await cmp.setContent('<body style="margin:0;background:#16140f"><canvas id="c" width="1280" height="720"></canvas></body>');
      await cmp.evaluate(async ([cs, labs, cols]) => {
        const load = (s) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/jpeg;base64,' + s; });
        const g = document.getElementById('c').getContext('2d'); g.fillStyle = '#16140f'; g.fillRect(0, 0, 1280, 720);
        const ims = []; for (const c of cs) ims.push(await load(c));
        const w = Math.floor((1280 - 6 * (cols + 1)) / cols), h = Math.min(708, Math.round(w * ims[0].height / ims[0].width)), y0 = Math.round((720 - h) / 2);
        for (let i = 0; i < cs.length; i++) { const im = ims[i], x = 6 + i * (w + 6); g.drawImage(im, x, y0, w, h); g.fillStyle = 'rgba(16,14,10,.85)'; g.fillRect(x + 4, y0 + h - 36, g.measureText(labs[i]).width * 1.9 + 24, 32); g.fillStyle = '#e8dcbc'; g.font = '20px sans-serif'; g.fillText(labs[i], x + 12, y0 + h - 13); }
      }, [cells, labels, cols]);
      save(f, await cmp.screenshot({ type: 'jpeg', quality: 84 })); await cmp.close();
    };
    await at(p, 'duyin', 10, 'clear', 1); await p.waitForTimeout(300); await shot('devart3f-01-duyin-day.jpg');
    const dyDay = await grab();
    await at(p, 'duyin', 17.5, 'clear', 1); await p.waitForTimeout(300); await shot('devart3f-02-duyin-dusk.jpg');
    await at(p, 'duyin', 22, 'clear', 1); await p.waitForTimeout(300); await shot('devart3f-03-duyin-night.jpg');
    await at(p, 'houxiang', 11, 'clear', 2); await p.waitForTimeout(300); await shot('devart3f-04-houxiang-day-shut.jpg');
    await at(p, 'houxiang', 22, 'clear', 2); await p.waitForTimeout(300); await shot('devart3f-05-houxiang-night-open.jpg');
    const hxNight = await grab();
    // 出口的特寫：主街的巷口（滑鼠停在上面：亮環＋小卡）
    await at(p, 'duyin', 18.5, 'clear', 2); await p.waitForTimeout(300);
    const ec2 = await center(p, 'exit-houxiang'); await p.mouse.move(ec2[0], ec2[1]); await p.waitForTimeout(150);
    save('devart3f-06-exit-closeup.jpg', await p.screenshot({ type: 'jpeg', quality: 88, clip: { x: Math.min(1047 - 480, Math.max(253, Math.round(ec2[0]) - 300)), y: Math.min(527 - 320, Math.max(7, Math.round(ec2[1]) - 150)), width: 480, height: 320 } }));
    // 換分區三格連拍（有演出的那一頁，放慢 5 倍：走向巷口 → 走出畫面、淡暗 → 從後巷西邊走進來）
    const pm = await sc.newPage(); watch(pm); await open(pm, root + '&art=3');
    await at(pm, 'duyin', 20.5, 'clear', 1); await pm.waitForTimeout(900);
    const cells = [], cl = async (half) => (await pm.screenshot({ type: 'jpeg', quality: 90, clip: { x: 253 + half * 397, y: 7, width: 397, height: 520 } })).toString('base64');   // 半張畫面（放大看得清主角）：主街看右半、後巷看左半
    const c3 = await center(pm, 'exit-houxiang');
    await pm.evaluate(() => { window.SHL_LOCAL3D._exit.slow = 5; });
    await pm.mouse.click(c3[0], c3[1]); await pm.mouse.move(1270, 715);
    const u = () => pm.evaluate(() => { const s = window.SHL_LOCAL3D.state(); return s && s.walk ? [s.area, s.walk.u] : [s && s.area, -1]; });
    for (let i = 0; i < 200; i++) { const q = await u(); if (q[0] === 'duyin' && q[1] >= 0.4) break; await pm.waitForTimeout(20); } cells.push(await cl(1));
    for (let i = 0; i < 200; i++) { const q = await u(); if (q[0] === 'duyin' && q[1] >= 0.68) break; await pm.waitForTimeout(20); } cells.push(await cl(1));
    for (let i = 0; i < 300; i++) { const q = await u(); if (q[0] === 'houxiang' && q[1] >= 0.55) break; await pm.waitForTimeout(20); } cells.push(await cl(0));
    await pm.evaluate(() => { window.SHL_LOCAL3D._exit.slow = 1; });
    await pm.close();
    await compose('devart3f-07-switch-sequence.jpg', cells, ['1 走向巷口', '2 走出畫面', '3 從後巷西邊進來'], 3);
    // 城內示意圖（特寫）
    await at(p, 'houxiang', 22, 'clear', 2); await p.waitForTimeout(300);
    const mr = await p.evaluate(() => { const r = document.querySelector('[data-testid=dmap]').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; });
    save('devart3f-08-district-map.jpg', await p.screenshot({ type: 'jpeg', quality: 90, clip: { x: Math.max(0, Math.round(mr[0]) - 10), y: Math.max(0, Math.round(mr[1]) - 210), width: 420, height: Math.round(mr[3]) + 230 } }));
    // 主街與後巷並排；渡陰關與灰窯鎮並排
    await compose('devart3f-09-duyin-and-alley.jpg', [dyDay, hxNight], ['關城主街・白天', '後巷・夜裡鬼市'], 2);
    await at(p, 'huiyao', 10, 'clear', 1); await p.waitForTimeout(300); const hyDay = await grab();
    await compose('devart3f-10-duyin-vs-huiyao.jpg', [dyDay, hyDay], ['渡陰關（關城）', '灰窯鎮'], 2);
    // 赤石廢礦：玄石脈的黑岩不再帶藍點
    await at(p, 'chishi', 11, 'clear', 1); await p.waitForTimeout(300); await shot('devart3f-11-chishi-darkrock.jpg');
    await sc.close();
  }

  check('console 0 error', consoleErrors.length === 0, consoleErrors.slice(0, 5));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS' + (pass === results.length ? '' : '，' + (results.length - pass) + ' FAIL'));
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
