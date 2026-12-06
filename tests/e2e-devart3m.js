/* 《山海錄》DEV-ART3-m（H 包）：立體場景——暗路四點（鹽驢棚、藏鹽谷、收牌攤、軍牌路站）與動態地點的疊加框架（Node + Playwright，headless Chromium；帶 ?art=3，對照組不帶）。
 * 用法：node tests/e2e-devart3m.js [--shots]
 *   --shots  另存給製作人看的截圖（1280×720、JPEG、每張 ≤300KB）至 docs/evidence/shots-devart3m-1201/
 * 涵蓋：預設不帶 art=3 照舊；暗路四點都畫得出來、重心在畫面中央三分之一、建築入口／營地／柴／翻找處／埋伏的 testid 與點擊框、點了的結算跟不帶 art=3 時相同、
 *   夜裡、被揭發後收牌攤翻倒、不在別的場景露出來；動態地點每一種（含程式有名字還不生成的三種）在至少一個底上疊得出來、七個底的空地不壓到底的可互動物件與重心、
 *   面板的 testid 都在（跟不帶 art=3 時一樣）、點疊上去的物件＝點面板上那顆鈕（結算相同）、流寇營沒有被綁的人、偵察前後人數不同、獸巢只有影子、遺跡入口夠大、
 *   散了之後的樣子（現場與平常畫面的遠景）、近點沒有立體場景時退回原本的畫面、遠景只在已知時出現；效能（tests/lib-frames.js）；console 0 error。 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { frameOk, frameTxt } = require('./lib-frames');

const ROOT = path.resolve(__dirname, '..');
const SHOTS = path.join(ROOT, 'docs/evidence/shots-devart3m-1201');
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
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 600) : ''));
}
async function s3Ready(page) { for (let i = 0; i < 300; i++) { const s = await page.evaluate(() => window.SHL_STAGE3D ? window.SHL_STAGE3D.status() : 'none'); if (s !== 'loading') return s; await page.waitForTimeout(40); } return 'timeout'; }
// 到某個地點（時辰、天候）
const at = (page, id, hour, day) => page.evaluate(([id, hour, day]) => { const G = window.SHL, S = G.state; S.t = ((day || 1) - 1) * 1440 + Math.round(hour * 60); window.SHL_TIME._force({ wx: 'clear' }); if (window.SHL_DYN) window.SHL_DYN.X().at = null; S.loc = id; S.townTab = null; S.street = null; S.overlay = null; S.scene = window.SHL_DATA.PLACES[id] ? 'town' : 'wild'; G._k.emit(); }, [id, hour, day]);
// 生一個動態點（已知）、直接進現場（同 js/stage3d_dynsite.js 的除錯入口；不帶 art=3 的頁面也用同一段，兩邊的狀態一樣）
const dyn = (page, kind, near, o, hour) => page.evaluate(([kind, near, o, hour]) => {
  const DY = window.SHL_DYN, G = window.SHL, S = G.state; o = o || {}; S.t = Math.floor(S.t / 1440) * 1440 + (hour || 11) * 60; window.SHL_TIME._force({ wx: 'clear' }); DY.clearAll();
  const sj = kind === 'relicSj', k = sj ? 'relic' : kind === 'source' ? 'den' : kind, d = G.dayOf(S.t);
  const slot = Object.keys(DY.SLOTS).find((id) => (!sj || DY.SLOTS[id].block === 'sj') && DY.SLOTS[id].near === near);
  const s = DY.force(k, slot, Object.assign({ until: d + 5 }, kind === 'source' ? { source: true } : {}, o.force || {})); s.known = o.known || 2; if (o.scouted) s.scouted = true;
  S.loc = s.near; if (o.view) { S.scene = o.view; DY.X().at = null; } else { DY.X().at = s.id; S.scene = 'dynsite'; } S.townTab = null; S.event = null; S.combat = null; S.street = null; G._k.emit();
  return s.id;
}, [kind, near, o || {}, hour]);
const sig = (page) => page.evaluate(() => { const S = window.SHL.state; return JSON.stringify([S.loc, S.scene, S.townTab, S.t, S.silver, S.pack, S.dyn && S.dyn.sites, S.combat ? S.combat.enemies.map((e) => e.id || e.k || e.name) : null, S.log.filter((l) => !/^(WASD 或點空地走動|點建築進去辦事)/.test(l.text)).slice(-4).map((l) => l.text)]); });   // 開場的操作說明看斜視角開不開（?art=3 讓給立體場景），不比
const ids = (page, sel) => page.evaluate((sel) => Array.from(document.querySelectorAll(sel)).map((e) => e.getAttribute('data-testid')).sort(), sel);
const fire = (page, tid) => page.evaluate((tid) => { const e = document.querySelector('[data-testid="' + tid + '"]'); if (!e) return false; e.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window })); return true; }, tid);
const frames = (page, ms) => page.evaluate((ms) => new Promise((res) => { const fr = []; let last = performance.now(); const t0 = last; const f = (t) => { fr.push(t - last); last = t; if (t - t0 > ms) return res(fr.slice(3)); requestAnimationFrame(f); }; requestAnimationFrame(f); }), ms);
// 立體場景接手了沒有（剛載入時可能還在照原本的畫面）：最多等 3 秒
const on3 = async (page) => { for (let i = 0; i < 60; i++) { if (await page.evaluate(() => window.SHL_LOCAL3D.on())) return true; await page.waitForTimeout(50); } return false; };
// 開一頁 art=3：機器忙時立體場景可能判成太慢而退回，那就重開（同 tests/e2e-devart3k.js 的 open）
async function open3(page, url) {
  for (let i = 0; i < 6; i++) {
    await page.goto(url); await page.waitForSelector('[data-testid=town]'); await s3Ready(page);
    await at(page, 'yanlupeng', 10); await page.waitForTimeout(150);
    if (await page.evaluate(() => window.SHL_STAGE3D.status() === 'ready' && window.SHL_LOCAL3D.on())) return;
    console.log('      （立體場景退回了：' + await page.evaluate(() => window.SHL_STAGE3D.why()) + '，重開）');
  }
}
const DST = (page) => page.evaluate(() => window.SHL_LOCAL3D._dyn.state());
const KIT = (page) => page.evaluate(() => window.SHL_LOCAL3D._kit.state());
const DARK = ['yanlupeng', 'cangyan', 'shoupai', 'junpaizhan'];
// 點了要比的：暗路四點（建築入口、柴、翻找處）、動態點（面板上的鈕）
const DARK_CLICK = [['yanlupeng', 'bld-yanlupeng_0', 'bld-yanlupeng_0'], ['shoupai', 'bld-shoupai_0', 'bld-shoupai_0'], ['cangyan', 'act-wood', 'o3-wood'], ['junpaizhan', 'btn-explore', 'o3-look']];
const DYN_CLICK = [['camp', 'huiyao', 'scout'], ['ruin', 'duyin', 'scav'], ['relic', 'poxiao', 'probe'], ['den', 'chishi', 'clearDen'], ['altar', 'shigu', 'help', { incense: 3 }]];
const giveIncense = (page) => page.evaluate(() => { window.SHL._k.addItem({ k: 'incense', n: 3 }); });

(async () => {
  const srv = await serve();
  const root = 'http://127.0.0.1:' + srv.address().port + '/index.html?seed=' + SEED + '&fresh=1&origin=drifter';
  const browser = await chromium.launch();
  const consoleErrors = [];
  const watch = (page) => { page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); }); page.on('pageerror', (e) => consoleErrors.push('pageerror: ' + e.message)); };
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });

  // ===== 1. 對照組（不帶 art=3） =====
  const p0 = await ctx.newPage(); watch(p0);
  await p0.goto(root + '&fx=0&walk=0'); await p0.waitForSelector('[data-testid=town]');
  const ref = {}, refIds = {};
  for (const [id, tid] of DARK_CLICK) { await at(p0, id, 10); await fire(p0, tid); await p0.waitForTimeout(40); ref['dark:' + id] = await sig(p0); }
  for (const [kind, near, act, o] of DYN_CLICK) {
    await dyn(p0, kind, near); if (o && o.incense) await giveIncense(p0); await p0.evaluate(() => window.SHL._k.emit());
    refIds[kind] = await ids(p0, '[data-testid^="dyn-"],[data-testid=btn-dyn-leave],[data-testid=dynsite]');
    await fire(p0, 'dyn-act-' + act); await p0.waitForTimeout(40); ref['dyn:' + kind] = await sig(p0);
  }
  check('預設不帶 art=3：動態點現場與暗路四點都沒有立體場景', await p0.evaluate(() => !document.querySelector('[data-testid=stage3d]') && !document.querySelector('.lc3')));
  await p0.close();

  // ===== 2. 暗路四點（art=3、fx=0） =====
  const pg = await ctx.newPage(); watch(pg);
  await open3(pg, root + '&art=3&fx=0&walk=0');
  for (const id of DARK) {
    await at(pg, id, 10); await on3(pg);
    const r = await pg.evaluate((id) => {
      const L = window.SHL_LOCAL3D, X = L._x, C = X.cur(); if (!C) return { on: false };
      const W = C.W, F = window.SHL_STAGE3D_DATA.DARK.FOCUS[id], p = X.scr(W, F[0], F[2], F[1]), el = C.el, er = el.getBoundingClientRect();
      const tids = Array.from(el.parentNode.querySelectorAll('[data-testid]')).map((e) => e.getAttribute('data-testid'));
      const b = el.querySelector('.bld'), bx = b && W.boxes[b.getAttribute('data-v')], hit = !bx || (() => { const c = X.scr(W, (bx[0] + bx[3]) / 2, bx[4] * 0.4, bx[5]); return document.elementsFromPoint(er.left + c[0], er.top + c[1]).includes(b); })();
      const rings = W.hit.rings.count;
      return { on: L.on(), area: W.a, fx: Math.round(p[0]), fy: Math.round(p[1]), h: W.h, tids, hit, rings };
    }, id);
    check(id + '：畫得出來（自己的立體場景）', r.on && r.area === id, r.area);
    check(id + '：重心在畫面中央三分之一（' + r.fx + ', ' + r.fy + '）', r.fx > 796 / 3 && r.fx < 796 * 2 / 3 && r.fy > r.h / 6 && r.fy < r.h * 5 / 6);
    const need = ['o3-fire', 'o3-wood', 'o3-look'].concat(id === 'yanlupeng' || id === 'shoupai' ? ['bld-' + id + '_0'] : ['black-ambush']);
    check(id + '：營地、柴、翻找處' + (id === 'yanlupeng' || id === 'shoupai' ? '、建築入口（點擊框蓋在棚／攤上）' : '、埋伏（行動清單）') + ' 的 testid 都在、亮環 ≥3', need.every((t) => r.tids.includes(t)) && r.hit && r.rings >= 3, { miss: need.filter((t) => !r.tids.includes(t)), hit: r.hit, rings: r.rings });
  }
  // 夜裡：鹽驢棚一盞馬燈、餵水的人收工；收牌攤一盞遮光燈；藏鹽谷的哨兵也回去了
  await at(pg, 'yanlupeng', 10); const yd = await KIT(pg); await at(pg, 'yanlupeng', 22); const yn = await KIT(pg);
  const lamps = await pg.evaluate(() => window.SHL_LOCAL3D._x.cur().W.lanterns.length);
  check('鹽驢棚：白天三組人（鹽頭、餵水、扛鹽袋）、夜裡只剩鹽頭；有一盞馬燈', yd.groups.salt && yd.groups.water && yd.groups.load && yn.groups.salt && !yn.groups.water && lamps >= 1, { day: yd.groups, night: yn.groups, lamps });
  await at(pg, 'cangyan', 22); const cn = await KIT(pg);
  check('藏鹽谷：夜裡全黑（坡上的哨兵不在）', !cn.groups.watch, cn.groups);
  // 出事時：被揭發之後收牌攤只剩一張翻倒的桌、收牌的不在
  await at(pg, 'shoupai', 10); const s0 = await KIT(pg);
  await pg.evaluate(() => { const S = window.SHL.state; S.black.exposeUntil = window.SHL_TIME.wdayOf(S.t) + 3; window.SHL._k.emit(); }); await pg.waitForTimeout(40); const s1 = await KIT(pg);
  await pg.evaluate(() => { window.SHL.state.black.exposeUntil = -1; window.SHL._k.emit(); });
  check('收牌攤：平常是蓋帆布的攤＋收牌的；被揭發之後只剩翻倒的桌、收牌的不在', s0.timed.join() === '0' && s0.groups.stall && s1.timed.join() === '1' && !s1.groups.stall, { before: s0, after: s1 });
  // 不在別的場景露出來：這四處的擺件（長棚、壓木牌的石、翻倒的攤、水槽）只在自己的擺設表裡
  const leak = await pg.evaluate(() => { const SD = window.SHL_STAGE3D_DATA, own = ['longshed', 'stoneslip', 'stallflip', 'trough'], out = [];
    Object.keys(SD.AREA).forEach((a) => { if (SD.DARK.IDS.includes(a)) return; const A = SD.AREA[a], L = (A.props || []).concat(...(A.timed || []).map((t) => t[1]), ...Object.values(A.owned || {})); L.forEach((p) => { if (own.includes(p[0])) out.push(a + ':' + p[0]); }); });
    return out; });
  check('暗路四點不在別的地點的場景裡露出來（長棚、壓木牌的石、翻倒的攤、水槽只在自己那一張）', leak.length === 0, leak);

  // ===== 3. 動態地點：每一種疊在一個底上 =====
  const KINDS = [['camp', 'huiyao'], ['den', 'chishi'], ['source', 'duyin'], ['fair', 'poxiao'], ['relic', 'huiyao'], ['relicSj', 'shigu'], ['ruin', 'duyin'], ['altar', 'poxiao'], ['patch', 'chishi'], ['hideout', 'shigu'], ['lair', 'huiyao']];
  const allKinds = await pg.evaluate(() => window.SHL_LOCAL3D._dyn.KINDS);
  const dataKinds = await pg.evaluate(() => Object.keys(window.SHL_DATA.DYN_STR.kind));
  check('動態點的種類照程式（D.DYN_STR.kind 十一種）逐一有一筆：' + dataKinds.join('、'), dataKinds.every((k) => allKinds.includes(k) || (k === 'source' && allKinds.includes('den')) || (k === 'relicSj' && allKinds.includes('relic'))), { dataKinds, allKinds });
  for (const [kind, near] of KINDS) {
    await dyn(pg, kind, near, { force: kind === 'camp' ? { big: true } : {} }); await pg.waitForTimeout(40);
    const st = await DST(pg), on = await pg.evaluate(() => window.SHL_LOCAL3D.on());
    const want = kind === 'source' ? 'den' : kind === 'relicSj' ? 'relic' : kind;
    check('動態點「' + kind + '」疊在 ' + near + ' 的立體場景上', on && st && st.dyn && st.dyn.kind === want && st.area === near, st && st.dyn);
  }
  // 七個底：空地不壓到底的可互動物件（SD.INTER 的營地、柴、翻找處、獸跡）、房子外框、重心與大擺件
  const BASES = await pg.evaluate(() => Object.keys(window.SHL_LOCAL3D._dyn.BASES));
  const over = [];
  for (const a of BASES) {
    await pg.evaluate((a) => window.SHL_LOCAL3D._dyn.base(a), a);
    await dyn(pg, 'camp', 'huiyao', { scouted: 1, force: { big: true } }); await pg.waitForTimeout(40);
    over.push(await pg.evaluate((a) => {
      const X = window.SHL_LOCAL3D._x, C = X.cur(); if (!C || C.W.a !== a) return { a, on: false };
      const W = C.W, A = W.A, c = C.C.dyn.c, I = window.SHL_STAGE3D_DATA.INTER[a] || {}, ip = [];
      Object.keys(I).forEach((k) => { const q = I[k]; if (Array.isArray(q)) return; ['fire', 'wood', 'look', 'track0'].forEach((n) => q[n] && ip.push([k + '.' + n, q[n]])); ['ore', 'herb'].forEach((n) => (q[n] || []).forEach((v) => ip.push([k + '.' + n, v]))); });
      const hitI = ip.filter((q) => Math.hypot(q[1][0] - c[0], q[1][1] - c[1]) < c[2] + 0.8).map((q) => q[0]);
      const hitB = Object.keys(W.boxes).filter((k) => { const b = W.boxes[k], nx = Math.max(b[0], Math.min(c[0], b[3])), nz = Math.max(b[2], Math.min(c[1], b[5])); return Math.hypot(nx - c[0], nz - c[1]) < c[2] + 0.3; });
      const hitP = (A.props || []).filter((p) => typeof p[1] === 'number' && !/tuft/.test(p[0]) && Math.hypot(p[1] - c[0], p[2] - c[1]) < c[2] + 0.4).map((p) => p[0]);
      const g = A.ground, inG = c[0] - c[2] > g.x0 && c[0] + c[2] < g.x0 + g.w && c[1] - c[2] > g.z0 && c[1] + c[2] < g.z0 + g.d;
      // 鏡頭四個角（左上角被面板蓋住，不算）看出去都還是地面：看不到地面的盡頭；主角與空地都在畫面裡
      const T = X.T(), cam = W.cam, void3 = [[1, 1], [-1, -1], [1, -1]].filter(([x, y]) => { const v = new T.Vector3(x, y, 0.5).unproject(cam), d = v.sub(cam.position).normalize(), t = -cam.position.y / d.y, q = cam.position.clone().add(d.multiplyScalar(t)); return !(q.x > g.x0 && q.x < g.x0 + g.w && q.z > g.z0 && q.z < g.z0 + g.d); }).length;
      const inV = (x, z) => { const p = X.scr(W, x, 0, z); return p[0] > 20 && p[0] < 776 && p[1] > 20 && p[1] < W.h - 10; };
      return { a, on: true, hitI, hitB, hitP, inG, void3, seen: inV(c[0], c[1]) && inV(W.pc.position.x, W.pc.position.z) };
    }, a));
  }
  await pg.evaluate(() => window.SHL_LOCAL3D._dyn.base(null));
  check(BASES.length + ' 個底（' + BASES.join('、') + '）都疊得出來，空地不壓到底的可互動物件、房子、重心與大擺件', over.length === BASES.length && BASES.length >= 7 && over.every((q) => q.on && q.inG && !q.hitI.length && !q.hitB.length && !q.hitP.length), over.filter((q) => !q.on || q.hitI.length || q.hitB.length || q.hitP.length || !q.inG));
  check('各個底的現場：主角與空地都在畫面裡、鏡頭看不到地面的盡頭', over.every((q) => q.seen && !q.void3), over.map((q) => [q.a, q.seen, q.void3]));
  // 鈕反灰（做不成）＝那個物件沒有亮環、點擊框標成不能點
  await dyn(pg, 'altar', 'poxiao'); await pg.evaluate(() => { const S = window.SHL.state; S.pack = S.pack.map((it) => (it && it.k === 'incense' ? null : it)); window.SHL._k.emit(); }); await pg.waitForTimeout(40);
  const off = await pg.evaluate(() => { const st = window.SHL_LOCAL3D._dyn.state(), e = document.querySelector('[data-testid=o3-dyn-offer]'), b = document.querySelector('[data-testid=dyn-act-offer]'); return { btn: !!(b && b.disabled), ring: (st.hits.find((h) => h.act === 'offer') || {}).ring, dis: e && e.getAttribute('aria-disabled') }; });
  check('野壇沒有線香：面板上「上供」反灰 → 供品那一處沒有亮環、點擊框標成不能點', off.btn && off.ring === false && off.dis === 'true', off);
  // 流寇營：偵察前看不到人、偵察後人數＝人手；沒有被綁的人（姿勢只有坐、蹲、抱臂、站）
  await dyn(pg, 'camp', 'huiyao', { force: { big: true } }); await pg.waitForTimeout(40); const c0 = await DST(pg);
  await fire(pg, 'o3-dyn-scout'); await pg.waitForTimeout(60); const c1 = await DST(pg), men = await pg.evaluate(() => window.SHL_DYN.sites()[0].men);
  check('流寇營：偵察前看不到人（0 個）、偵察後看得到 ' + men + ' 個（＝人手）', c0.figs.length === 0 && c1.figs.length === Math.min(5, men) && men > 0, { before: c0.figs, after: c1.figs, men });
  check('流寇營：沒有被綁的人（不出現躺、被架、被押的立牌；姿勢只有坐、蹲、抱臂、站）', c1.figs.every((f) => /^(sitlow|squat|armsfold|stand):thug:/.test(f)), c1.figs);
  await dyn(pg, 'den', 'chishi'); await pg.waitForTimeout(40); const dn = await DST(pg);
  check('獸巢：只有獸的影子進出（' + dn.beasts + ' 個），不放敵人立牌（沒有人、沒有獸的立牌）', dn.beasts >= 2 && dn.figs.length === 0, dn);
  // 獸巢上掛著勢力事件（F4 合獸門搶獵場）：面板多兩顆鈕 → 畫面上多兩個物件（山獵盟的記號樁、合獸門的籠車）
  await dyn(pg, 'den', 'shigu'); await pg.evaluate(() => { const DY = window.SHL_DYN, G = window.SHL; DY.startEv('fac_beast_claim', 'site', G.dayOf(G.state.t)); G._k.emit(); }); await pg.waitForTimeout(40);
  const f4 = await pg.evaluate(() => ({ acts: Array.from(document.querySelectorAll('[data-testid^="dyn-act-"]')).map((e) => e.dataset.testid), hits: window.SHL_LOCAL3D._dyn.state().hits.map((h) => h.act + (h.ring ? '' : '(off)')), dom: Array.from(document.querySelectorAll('[data-testid^="o3-dyn-"]')).map((e) => e.dataset.testid) }));
  check('獸巢掛著勢力事件時：面板上的「助山獵盟」「助合獸門活捉」也各對一個物件（記號樁、籠車），沒有事件就不擺', ['f4hunt', 'f4catch', 'clearDen'].every((k) => f4.hits.includes(k) && f4.dom.includes('o3-dyn-' + k)) && dn.hits.length === 1, f4);
  await dyn(pg, 'relic', 'huiyao'); await pg.waitForTimeout(40);
  const rl = await pg.evaluate(() => { const st = window.SHL_LOCAL3D._dyn.state(), e = st.hits.find((h) => h.act === 'enter'), pc = window.SHL_LOCAL3D.state().pc; return { e: e && e.rect, pc, testid: !!document.querySelector('[data-testid=o3-dyn-enter]') }; });
  check('遺跡：塌陷口與往下的石階就是入口（o3-dyn-enter；點了＝「進去」），比主角大三倍以上', rl.testid && rl.e && rl.e.w * rl.e.h >= 3 * rl.pc.w * rl.pc.h, rl);
  // 散了之後：現場（已散）與平常畫面的遠景換成散了之後的樣子；過了一天再消失
  await dyn(pg, 'camp', 'huiyao', { force: { big: true } }); await pg.waitForTimeout(40);
  await pg.evaluate(() => { const DY = window.SHL_DYN; DY.remove(DY.sites()[0], 'expire'); window.SHL._k.emit(); }); await pg.waitForTimeout(40); const g0 = await DST(pg);
  await pg.evaluate(() => { const S = window.SHL.state; window.SHL_DYN.X().at = null; S.scene = 'town'; S.loc = 'huiyao'; window.SHL._k.emit(); }); await pg.waitForTimeout(40); const g1 = await DST(pg);
  await pg.evaluate(() => { const S = window.SHL.state; S.t += 2 * 1440; window.SHL._k.emit(); }); await pg.waitForTimeout(40); const g2 = await DST(pg);
  check('散了之後：現場換成散了之後的樣子（帳倒、火熄、拒馬散）；平常畫面的遠景也是；過兩天就不見了', g0.dyn && g0.dyn.stage === 'after' && g1.far.length === 1 && g1.far[0].stage === 'after' && g2.far.length === 0, { dyn: g0.dyn, far1: g1.far, far2: g2.far });
  // 遠景只在已知時：傳聞中（known 1）不畫；已知（known 2）在場景邊上一個縮小、不可點的小景
  await dyn(pg, 'fair', 'poxiao', { known: 1, view: 'town' }); await pg.waitForTimeout(40); const f1 = await DST(pg);
  await dyn(pg, 'fair', 'poxiao', { known: 2, view: 'town' }); await pg.waitForTimeout(40); const f2 = await DST(pg);
  const farHit = await pg.evaluate(() => { const C = window.SHL_LOCAL3D._x.cur(); return !C.el.querySelector('[data-testid^="o3-dyn"]') && !Object.keys(C.W.hit.objs).some((k) => /^dyn:/.test(k)); });
  const farIn = await pg.evaluate(() => { const X = window.SHL_LOCAL3D._x, C = X.cur(), f = window.SHL_LOCAL3D._dyn.state().far[0], p = f && X.scr(C.W, f.at[0], 0.5, f.at[1]); return p && p[0] > 0 && p[0] < 796 && p[1] > 0 && p[1] < C.W.h; });
  check('平常的畫面：已知的動態點在場景邊上有一個遠遠的小景（縮小 ' + (f2.far[0] || {}).k + '、在畫面裡、不可點）；傳聞中的不畫', f1.far.length === 0 && f2.far.length === 1 && f2.far[0].k < 1 && farHit && farIn, { rumor: f1.far, known: f2.far, farIn });
  // 近點沒有立體場景（青霧藥林）：退回原本的畫面（借背景＋面板），不壞
  await dyn(pg, 'camp', 'qingwu'); await pg.waitForTimeout(60);
  const fb = await pg.evaluate(() => ({ on: window.SHL_LOCAL3D.on(), lc3: !!document.querySelector('.lc3'), site: !!document.querySelector('[data-testid=dynsite]'), panel: !!document.querySelector('[data-testid=dyn-panel]'), acts: document.querySelectorAll('[data-testid^="dyn-act-"]').length }));
  check('近點沒有立體場景（青霧藥林）：退回原本的畫面，面板與行動鈕照舊', !fb.on && !fb.lc3 && fb.site && fb.panel && fb.acts >= 3, fb);
  // 離開現場：回到近點的平常畫面，主角回到原本的站位
  await dyn(pg, 'camp', 'shigu'); await pg.waitForTimeout(40); await fire(pg, 'btn-dyn-leave'); await pg.waitForTimeout(60);
  const lv = await pg.evaluate(() => ({ scene: window.SHL.state.scene, loc: window.SHL.state.loc, pc: window.SHL_LOCAL3D._x.cur() && window.SHL_LOCAL3D._dyn.state().pc, stand: window.SHL_STAGE3D_DATA.AREA.shigu.spots.shigu.stand }));
  check('離開現場：回到撿骨師營地的平常畫面，主角站回原本的位置', lv.scene === 'town' && lv.loc === 'shigu' && lv.pc && Math.hypot(lv.pc[0] - lv.stand[0], lv.pc[1] - lv.stand[1]) < 0.01, lv);
  await pg.close();

  // ===== 4. 點了的結算：跟對照組同一串動作（新開一頁，art=3、fx=0），點畫面上的物件 ＝ 點那顆鈕 =====
  const pc = await ctx.newPage(); watch(pc);
  await open3(pc, root + '&art=3&fx=0&walk=0');
  const cmp = [], cmpD = [], idsD = [];
  for (const [id, , t3] of DARK_CLICK) { await at(pc, id, 10); const ok = await on3(pc) && await fire(pc, t3); await pc.waitForTimeout(60); cmp.push([id + ':' + t3, ok && (await sig(pc)) === ref['dark:' + id]]); }
  check('暗路四點：點畫面上的棚、攤、柴、翻找處，結算跟不帶 art=3 時點那顆鈕完全相同', cmp.every((q) => q[1]), cmp);
  for (const [kind, near, act, o] of DYN_CLICK) {
    await dyn(pc, kind, near); if (o && o.incense) await giveIncense(pc); await pc.evaluate(() => window.SHL._k.emit()); await on3(pc);
    const mine = await ids(pc, '[data-testid^="dyn-"],[data-testid=btn-dyn-leave],[data-testid=dynsite]');
    idsD.push([kind, mine.join() === refIds[kind].join(), mine.filter((t) => !refIds[kind].includes(t)).concat(refIds[kind].filter((t) => !mine.includes(t)))]);
    const st = await DST(pc), h = st && st.hits.find((q) => q.act === act);
    const ok = await fire(pc, 'o3-dyn-' + act); await pc.waitForTimeout(60);
    cmpD.push([kind + ':' + act, !!h && h.ring && ok && (await sig(pc)) === ref['dyn:' + kind]]);
  }
  check('動態點現場：面板的 testid（dyn-panel、dyn-status、dyn-act-*、btn-dyn-leave…）都在，跟不帶 art=3 時一樣', idsD.every((q) => q[1]), idsD);
  check('動態點現場：點疊上去的物件（亮環、點擊框）＝點面板上那顆鈕，結算完全相同（摸營、拾荒、探查、清巢、協助祭禮）', cmpD.every((q) => q[1]), cmpD);
  await pc.close();

  // ===== 5. 效能（fx 開著） =====
  const pf = await ctx.newPage(); watch(pf);
  await open3(pf, root + '&art=3&walk=0');
  await at(pf, 'huiyao', 10); await pf.waitForTimeout(500); const fh = frameOk(await frames(pf, 2500));
  await dyn(pf, 'fair', 'huiyao'); await pf.waitForTimeout(500); const fd = frameOk(await frames(pf, 2500));
  await at(pf, 'yanlupeng', 10); await pf.waitForTimeout(500); const fy = frameOk(await frames(pf, 2500));
  check('效能：灰窯鎮外疊了遊方市集的現場（' + frameTxt(fd) + '）、鹽驢棚（' + frameTxt(fy) + '）；灰窯鎮本身 ' + frameTxt(fh), fd.ok && fy.ok, { fh, fd, fy });
  await pf.close();

  // ===== 6. 截圖 =====
  if (WANT_SHOTS) {
    fs.mkdirSync(SHOTS, { recursive: true });
    const sc = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    const save = (f, buf) => { fs.writeFileSync(path.join(SHOTS, f), buf); const kb = Math.round(buf.length / 1024); check('截圖 ' + f + '（' + kb + 'KB ≤ 300KB）', kb <= 300); return buf; };
    const p = await sc.newPage(); watch(p);
    await open3(p, root + '&art=3&walk=0');
    const stageBox = () => p.evaluate(() => { const r = document.querySelector('[data-testid=stage3d]').getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), width: Math.round(r.width), height: Math.round(r.height) }; });
    const shot = async (f) => { await p.mouse.move(1270, 715); await p.waitForTimeout(250); return save(f, await p.screenshot({ type: 'jpeg', quality: 80 })); };
    const grab = async () => { await p.mouse.move(1270, 715); await p.waitForTimeout(150); return (await p.screenshot({ type: 'jpeg', quality: 90, clip: await stageBox() })).toString('base64'); };
    const compose = async (f, cells, labels) => {
      const cmp = await sc.newPage();
      await cmp.setContent('<body style="margin:0;background:#16140f"><canvas id="c" width="1280" height="720"></canvas></body>');
      await cmp.evaluate(async ([cs, labs]) => {
        const load = (s) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/jpeg;base64,' + s; });
        const g = document.getElementById('c').getContext('2d'); g.imageSmoothingEnabled = false; g.fillStyle = '#16140f'; g.fillRect(0, 0, 1280, 720);
        const n = cs.length, cols = n > 3 ? 2 : n, rws = Math.ceil(n / cols), cw = Math.floor((1280 - 6 * (cols + 1)) / cols), ch = Math.floor((720 - 6 * (rws + 1)) / rws);
        for (let i = 0; i < n; i++) {
          const im = await load(cs[i]), k = Math.min(cw / im.width, ch / im.height), w = Math.round(im.width * k), h = Math.round(im.height * k), x = 6 + (i % cols) * (cw + 6) + Math.round((cw - w) / 2), y = 6 + Math.floor(i / cols) * (ch + 6) + Math.round((ch - h) / 2);
          g.drawImage(im, x, y, w, h); g.font = '20px sans-serif'; const tw = g.measureText(labs[i]).width; g.fillStyle = 'rgba(16,14,10,.85)'; g.fillRect(x + 6, y + h - 40, tw + 24, 32); g.fillStyle = '#e8dcbc'; g.fillText(labs[i], x + 18, y + h - 17);
        }
      }, [cells, labels]);
      save(f, await cmp.screenshot({ type: 'jpeg', quality: 82 })); await cmp.close();
    };
    // 暗路四點：白天各一張、鹽驢棚與收牌攤夜裡、四點並排（遮掉名字：只拍畫布、名牌藏起來）、收牌攤被揭發、可點的東西
    const NAME = { yanlupeng: '鹽驢棚（一排拴著的鹽驢）', cangyan: '藏鹽谷（蓋著草的鹽袋堆）', shoupai: '收牌攤（帆布下的軍牌）', junpaizhan: '軍牌路站（石下壓著的木牌）' };
    const cells = [];
    for (const [i, id] of DARK.entries()) {
      await at(p, id, 10); await p.waitForTimeout(300); await shot('devart3m-0' + (i + 1) + '-' + id + '-day.jpg');
      await p.evaluate(() => { const el = window.SHL_LOCAL3D._x.cur().el; Array.from(el.children).forEach((e) => { if (!e.matches('[data-testid=stage3d]')) e.style.visibility = 'hidden'; }); });
      cells.push(await grab()); await p.evaluate(() => window.SHL._k.emit());
    }
    await at(p, 'yanlupeng', 22); await p.waitForTimeout(300); await shot('devart3m-05-yanlupeng-night.jpg');
    await at(p, 'shoupai', 22); await p.waitForTimeout(300); await shot('devart3m-06-shoupai-night.jpg');
    await compose('devart3m-07-dark-four.jpg', cells, DARK.map((id) => NAME[id]));
    await at(p, 'shoupai', 10); await p.evaluate(() => { const S = window.SHL.state; S.black.exposeUntil = window.SHL_TIME.wdayOf(S.t) + 3; window.SHL._k.emit(); }); await p.waitForTimeout(300);
    await shot('devart3m-08-shoupai-exposed.jpg'); await p.evaluate(() => { window.SHL.state.black.exposeUntil = -1; });
    await at(p, 'yanlupeng', 10); await p.waitForTimeout(200); const hb = await p.evaluate(() => { const r = document.querySelector('[data-testid=bld-yanlupeng_0]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    await p.mouse.move(hb[0], hb[1]); await p.waitForTimeout(250); save('devart3m-09-yanlupeng-clickable.jpg', await p.screenshot({ type: 'jpeg', quality: 80 }));
    // 動態點：每一種一張（不同的底）
    const DS = [['10', 'camp', 'huiyao', { scouted: 1, force: { big: true } }], ['11', 'den', 'chishi'], ['12', 'source', 'duyin'], ['13', 'fair', 'poxiao'], ['14', 'relic', 'huiyao'], ['15', 'relicSj', 'shigu'],
      ['16', 'ruin', 'duyin'], ['17', 'altar', 'poxiao'], ['18', 'patch', 'chishi'], ['19', 'hideout', 'shigu'], ['20', 'lair', 'huiyao']];
    for (const [n, kind, near, o] of DS) { await dyn(p, kind, near, o); await p.waitForTimeout(400); await shot('devart3m-' + n + '-dyn-' + kind + '-' + near + '.jpg'); }
    // 鴉巢、後巷當底（沒有近點對到，用測試入口指定）
    await p.evaluate(() => window.SHL_LOCAL3D._dyn.base('yachao')); await dyn(p, 'altar', 'huiyao'); await p.waitForTimeout(400); await shot('devart3m-21-dyn-altar-on-yachao.jpg');
    await p.evaluate(() => window.SHL_LOCAL3D._dyn.base('houxiang')); await dyn(p, 'den', 'huiyao'); await p.waitForTimeout(400); await shot('devart3m-22-dyn-den-on-houxiang.jpg');
    await p.evaluate(() => window.SHL_LOCAL3D._dyn.base(null));
    // 流寇營偵察前後
    await dyn(p, 'camp', 'duyin', { force: { big: true } }); await p.waitForTimeout(300); const pre = await grab();
    await p.evaluate(() => { window.SHL_DYN.sites()[0].scouted = true; window.SHL._k.emit(); }); await p.waitForTimeout(300); const post = await grab();
    await compose('devart3m-23-camp-scout.jpg', [pre, post], ['偵察前：只看得到帳、拒馬、火堆', '偵察後：人手 4（坐的、磨刀的、放哨的）']);
    // 遺跡的入口（滑鼠停在石階上）
    await dyn(p, 'relic', 'chishi'); await p.waitForTimeout(300); const he = await p.evaluate(() => { const r = document.querySelector('[data-testid=o3-dyn-enter]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    await p.mouse.move(he[0], he[1]); await p.waitForTimeout(300); save('devart3m-24-relic-entrance.jpg', await p.screenshot({ type: 'jpeg', quality: 80 }));
    // 散了之後
    const after = [];
    for (const [kind, near] of [['camp', 'huiyao'], ['fair', 'poxiao'], ['relic', 'chishi']]) {
      await dyn(p, kind, near); await p.evaluate(() => { const DY = window.SHL_DYN; DY.remove(DY.sites()[0], 'expire'); window.SHL._k.emit(); }); await p.waitForTimeout(300); after.push(await grab());
    }
    await compose('devart3m-25-after.jpg', after, ['流寇營散了：帳倒、火熄、拒馬散', '市集散了：車轍與垃圾', '遺跡散了：口子被土石蓋住']);
    await dyn(p, 'camp', 'huiyao'); await p.evaluate(() => { const DY = window.SHL_DYN; DY.remove(DY.sites()[0], 'expire'); window.SHL._k.emit(); }); await p.waitForTimeout(300); await shot('devart3m-26-after-camp.jpg');
    // 平常畫面邊上的遠景
    await dyn(p, 'camp', 'poxiao', { view: 'town', scouted: 1 }); await p.waitForTimeout(400); await shot('devart3m-27-far-poxiao.jpg');
    const zoom = async (x, z, w) => { await p.evaluate(([x, z, w]) => window.SHL_LOCAL3D._kit.look(x, z, w), [x, z, w]); await p.waitForTimeout(150); const img = await grab(); await p.evaluate(() => window.SHL_LOCAL3D._kit.look()); return img; };
    const farAt = await p.evaluate(() => window.SHL_LOCAL3D._dyn.state().far[0].at);
    const z1 = await zoom(farAt[0], farAt[1], 9);
    await dyn(p, 'fair', 'huiyao', { view: 'town' }); await p.waitForTimeout(400); await shot('devart3m-28-far-huiyao.jpg');
    await compose('devart3m-29-far-close.jpg', [z1], ['破曉營平常的畫面：營柵外遠遠的一個流寇營（縮小、不可點）']);
    await sc.close();
  }

  check('console 0 error', consoleErrors.length === 0, consoleErrors.slice(0, 5));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS' + (pass === results.length ? '' : '，' + (results.length - pass) + ' FAIL'));
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
