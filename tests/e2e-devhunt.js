/* 《山海錄》DEV-HUNT 山獵盟＋皮匠行＋皮件 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devhunt.js [--shots]
 *   --shots  另存 1280×720 實機截圖至 docs/evidence/shots-devhunt-1129/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-FAC.md 4.1、4.1b、4.2、第 1 節；SPEC-CRAFT-2.md 第 3 節；SPEC-NODE.md 第 3 節。
 * 戰鬥直接收尾（敵人生命歸零 → victory → lootDone），驗的是行會規則；追獵的擲骰把 _k.rnd 暫時換掉，打造擲骰用 _debug.craftForce 固定。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve');

const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devhunt-1129');
const WANT_SHOTS = process.argv.includes('--shots');
const SEED = 20261129;

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
// 版面稽核（精簡版：單屏、三欄、文字不溢出欄外）
async function audit(page, label) {
  const r = await page.evaluate(() => {
    const out = { scrollW: document.documentElement.scrollWidth, scrollH: document.documentElement.scrollHeight, escapes: [] };
    const walker = document.createTreeWalker(document.getElementById('app'), NodeFilter.SHOW_TEXT);
    let n;
    while ((n = walker.nextNode())) {
      if (!n.nodeValue.trim()) continue;
      const el = n.parentElement; if (el.closest('#tip, #shoptip, .overlay')) continue;
      const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none') continue;
      const col = el.closest('.col'); if (!col) continue; const C = col.getBoundingClientRect();
      const rg = document.createRange(); rg.selectNodeContents(n);
      Array.from(rg.getClientRects()).forEach((q) => { if (q.width > 0.5 && (q.left < C.left - 0.5 || q.right > C.right + 0.5 || q.top < C.top - 0.5 || q.bottom > C.bottom + 0.5)) out.escapes.push(n.nodeValue.trim().slice(0, 16)); });
    }
    return out;
  });
  check('[' + label + '] 1280×720 單屏、文字不溢出欄外', r.scrollW <= 1280 && r.scrollH <= 720 && r.escapes.length === 0, r.escapes.slice(0, 4));
}
async function shot(page, name) {
  await page.waitForTimeout(150);
  await audit(page, name);
  if (!WANT_SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, name), clip: { x: 0, y: 0, width: 1280, height: 720 } });
  console.log('SHOT  ' + path.relative(ROOT, path.join(SHOTS, name)));
}

const PRE = 'const G = window.SHL, R = window.SHL_ROUTE, H = R.hunt, LT = R.leather, D = window.SHL_DATA, K = G._k, TM = G.Time, CR = G.Craft; let S = G.state;'
  + 'const keep = () => { S.food = 100; S.fat = 0; S.cold = 0; S.hp = G.maxHp(); };'
  + 'const adv = (h) => { const end = S.t + Math.round(h * 60); while (S.t < end) { keep(); G._debug.passTime(Math.min(6, (end - S.t) / 60)); } keep(); };'
  + 'const toDayHour = (d, hh) => { const t = (d - 1) * 1440 + hh * 60; if (t > S.t) adv((t - S.t) / 60); };'
  + 'const daytime = () => { const m = S.t % 1440; if (m < 540 || m > 840) toDayHour(G.dayOf(S.t) + (m > 840 ? 1 : 0), 10); };'
  + 'const go = (loc, tab) => { G.setOverlay(null); S.overlay = null; S.combat = null; S.event = null; S.loot = null; if (tab) daytime(); K.enterNode(loc); if (tab) G.setTab(tab); keep(); };'
  + 'const roomy = () => { if (!S.equip.bag || S.equip.bag.base !== "bag_trade") { S.equip.bag = G._debug.newEq("bag_trade").eq; K.padPack(); } S.pack = S.pack.map(() => null); S.ground.items = []; };'
  + 'const give = (k, n, q) => G._debug.addItem(q ? { k, n, q } : { k, n });'
  + 'const day = () => G.dayOf(S.t);'
  + 'const lastLog = (n) => S.log.slice(-(n || 1)).map((l) => l.text).join("｜");'
  + 'const win = () => { S.combat.enemies.forEach((e) => { e.hp = 0; }); G._debug.victory(); const loot = S.loot; G.lootDone(); keep(); return loot; };'
  + 'const hunt = (loc, pid) => { go(loc); S.nodes[loc].pts[pid] = 1; G.gather("track", pid); return S.combat; };'
  + 'const withRnd = (v, fn) => { const r0 = K.rnd; K.rnd = () => v; try { return fn(); } finally { K.rnd = r0; } };'
  + 'const takeJob = (f, e, pred) => { let o = null; for (let d = day(); d < day() + 80 && !o; d++) o = R.offers(f, e, d).find((x) => pred(x) && !(S.ident.taken || {})[x.oid]); if (!o) return null; const dd = +o.oid.split(":")[2]; if (dd > day()) toDayHour(dd, 10); go(D.BUILDINGS[e].place, e); R.take(o.oid); return S.jobs.find((j) => j.oid === o.oid) || null; };'
  + 'const pi = (rid, mats, lead, method) => { daytime(); give(lead || "salt", 1); mats.forEach(([k, n, q]) => give(k, n, q)); const before = S.pack.slice(); CR.clear("pi"); CR.pick("pi", rid); if (mats.length) { CR.clear("pi"); mats.forEach(([k, n, q]) => CR.add("pi", k, n, undefined, q || "white")); } CR.setLead("pi", lead || "salt"); CR.setMethod("pi", method || "shu"); const s0 = S.silver, t0 = S.t; CR.brew("pi"); keep(); return { why: lastLog(), paid: s0 - S.silver, dt: S.t - t0, made: S.pack.filter((x) => x && !before.includes(x) && x.k === "eq") }; };'
  + 'const sp = (k) => G.sellPrice({ k, n: 1 });';
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');
const ui = (page, body) => ev(page, body + '; K.commit(); return true;');
const MISS = '{ grade: 0, up: 0.99, ruin: 0.99, blast: 0.99, all: 0.5 }';

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }); require('./lib-bp').patch(page); // DEV-UI2-f：沒有 bp=flat 了，點建築裡的鈕之前先走到它所在的子頁
  const errs = [];
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0');
  await page.waitForSelector('[data-testid=town]');
  await ev(page, `G._debug.craftForce(${MISS}); G._debug.dyn(false); S.silver = 3000; S.world.tide = null; S.world.next = 1e9; return true;`);

  // ================= 資料 =================
  const d0 = await ev(page, `const a = D.ROUTES.shanlie, b = D.ROUTES.pijiang; return { a: [a.ranks.join(), a.entries.join(), a.gates[1].rep, a.gates[2].rep, a.gates[2].days, a.enemies.join()].join('|'), b: [b.ranks.join(), b.entries.join(), b.gates[1].rep, b.gates[2].rep, b.gates[2].days].join('|'), kinds: Array.from(new Set(a.jobs.map((j) => j.kind))).join(), pi: !!CR.K('pi'), trap: CR.recipe('duan', 'p_trap').outItem };`);
  check('[資料] 山獵盟：跟獵、獵手、老獵；入口獵棚＋破曉營軍需帳；12／36、30 日；死敵合獸門', d0.a === '跟獵,獵手,老獵|liepeng_0,px_quarter|12|36|30|heshou', d0);
  check('[資料] 皮匠行：學徒、皮匠、老師傅；入口灰窯鎮皮匠鋪；皮件技能表在；捕獸夾沿用打造的 p_trap', d0.b === '學徒,皮匠,老師傅|hy_leather|12|36|30' && d0.pi && d0.trap === 'trap' && d0.kinds === 'supply,sl_kill,sl_mark', d0);

  // ================= 皮匠鋪：從地圖點進去 =================
  const m1 = await ev(page, `go('duyin'); S.scene = 'map'; G.selectDest('GD-10'); const dest = S.dest, bld = S.destBld, st = JSON.stringify(D.SITE_ALIAS['GD-10']);
    G.travel(); if (S.scene !== 'town') { S.combat = null; S.event = null; S.loc = 'huiyao'; S.scene = 'map'; S.destBld = 'hy_leather'; G.enterHere(); } K.commit(); return { dest, bld, st, loc: S.loc, tab: S.townTab, name: (document.querySelector('[data-testid=bld-name]') || {}).textContent };`);
  check('[地圖] 點 GD-10 皮匠鋪（鎮內點別名）：目的地＝灰窯鎮、到了直接打開皮匠鋪', m1.dest === 'huiyao' && m1.bld === 'hy_leather' && m1.st === '["huiyao","hy_leather"]' && m1.loc === 'huiyao' && m1.tab === 'hy_leather' && m1.name === '皮匠鋪', m1);
  await ui(page, `go('huiyao')`);
  await page.click('[data-testid=bld-hy_leather]');
  // UI-D：行會、皮架的入口在掌櫃圖示環「服務」那一層；停用的原因寫在 hover（data-hov）
  const m2 = await ev(page, `window.SHL_TALK.open(); window.SHL_TALK.act('lv:svc'); const lb = document.querySelector('[data-testid=btn-open-leather]');
    return { tab: S.townTab, btn: !!document.querySelector('[data-testid=route-open-pijiang]'), strip: lb ? lb.getAttribute('data-hov') : '', open: !!lb && lb.getAttribute('aria-disabled') === 'true', shop: G.shopRows().map((r) => r.it.k + ':' + r.price).join() };`);
  check('[皮匠鋪] 平面圖上點得進去；標頭有「皮匠行」；皮架列在、沒入會不能用；架上賣粗鹽、樹皮', m2.tab === 'hy_leather' && m2.btn && /皮匠以上/.test(m2.strip) && m2.open === true && m2.shop === 'salt:4,bark:2', m2);
  await shot(page, 'devhunt-01-tannery.png');

  // ================= 獵棚（地點模板） =================
  const h0 = await ev(page, `go('liepeng', 'liepeng_0'); K.commit(); window.SHL_TALK.open(); window.SHL_TALK.act('lv:svc'); return { scene: S.scene, tab: S.townTab, npc: D.BUILDINGS.liepeng_0.npc, btn: !!document.querySelector('[data-testid=route-open-shanlie]'), shop: G.shopRows().map((r) => r.it.k + ':' + G.buyPrice(r)).join(), edge: D.EDGES.filter((e) => e.a === 'liepeng' || e.b === 'liepeng').map((e) => e.a + '-' + e.b + ':' + e.h).join() };`);
  check('[獵棚] SJ-03 用地點模板開在枯骨獸徑旁（半小時）；獵頭帳（NPC 獵頭）有「山獵盟」；賣捕獸夾 8 兩、獸腦 3 兩', h0.scene === 'town' && h0.tab === 'liepeng_0' && h0.npc === 'np_lietou' && h0.btn && h0.shop === 'trap:8,beast_brain:3' && h0.edge === 'kugu-liepeng:0.5', h0);
  await ui(page, `R.open('shanlie')`);
  await shot(page, 'devhunt-02-hut-join.png');

  // ================= 山獵盟：入會、跟獵 =================
  const j0 = await ev(page, `const a = R.canJoin('shanlie'); const p0 = sp('hide'); give('hide', 4); R.join('shanlie'); return { a: a.why, rank: R.rankOf('shanlie'), left: K.countItem('hide'), p0, want0: Math.floor(D.PRICES.duyin.hide * K.priceBonus() * (D.WILD ? D.WILD.N.local : 1.15)) }; /* DEV-WILD-a：獸皮是獵棚的本地貨 ×1.3 */`);
  check('[山獵盟・入會] 沒有獸皮：入門考驗還差獸皮 0/4；交了成為跟獵', /獸皮 0\/4/.test(j0.a) && j0.rank === 0 && j0.left === 0 && j0.p0 === j0.want0, j0);
  const s0 = await ev(page, `const out = {}; const w = (m) => Math.floor(D.PRICES.duyin.hide * K.priceBonus() * (D.WILD ? D.WILD.N.local : 1.15) * m); /* DEV-WILD-a：獵棚本地貨 ×1.3 */ out.hut0 = sp('hide') === w(1.1); go('poxiao', 'px_quarter'); out.qm0 = sp('hide') === Math.floor(D.PRICES[D.PLACES.poxiao.price].hide * K.priceBonus() * 1.15 * 1.1); go('huiyao', 'hy_market'); out.mk = sp('hide') === Math.floor(D.PRICES.huiyao.hide * K.priceBonus()); return out;`);
  check('[跟獵・價錢] 獵棚、軍需帳收獸皮 +10%；別家（天星分號）照舊', s0.hut0 && s0.qm0 && s0.mk, s0);

  const k1 = await ev(page, `roomy(); hunt('kugu', 't1'); win(); const j = takeJob('shanlie', 'liepeng_0', (o) => o.kind === 'sl_kill' && o.enemy === 'wolf'); if (!j) return { none: true }; const r0 = R.jobReady(j).why;
    hunt('kugu', 't1'); win(); const r1 = R.jobReady(j).why; hunt('kugu', 't3'); win(); go('liepeng', 'liepeng_0'); const s0 = S.silver, p0 = S.rep.shanlie || 0; R.turnIn(j.id); return { title: j.title, r0, r1, got: S.silver - s0, rep: (S.rep.shanlie || 0) - p0 };`);
  check('[差事・獵殺] 灰髯狼 ×2：接單前獵的不算；獵到第一頭 1/2；兩頭回獵棚交：銀 20、聲望 +2', !k1.none && /灰髯狼 ×2/.test(k1.title) && /0\/2/.test(k1.r0) && /1\/2/.test(k1.r1) && k1.got === 20 && k1.rep === 2, k1);
  const sup = await ev(page, `const j = takeJob('shanlie', 'px_quarter', (o) => o.kind === 'supply' && o.item === 'hide'); if (!j) return { none: true }; give('hide', 3); const s0 = S.silver; R.turnIn(j.id); return { got: S.silver - s0, want: Math.round(D.PRICES[D.PLACES.poxiao.price].hide * 3 * 1.4) + 4 };`);
  check('[差事・供料] 在破曉營軍需帳接、交獸皮 ×3：round(行情×3×1.4)+4', !sup.none && sup.got === sup.want, sup);

  // ================= 升獵手 =================
  const u1 = await ev(page, `go('liepeng', 'liepeng_0'); S.rep.shanlie = 12; const a = R.canRankUp('shanlie').why; S.ident.tally['kill:boar'] = 0; const g0 = R.canGiveFeat('shanlie').why;
    hunt('kugu', 't2'); win(); go('liepeng', 'liepeng_0'); give('hide_fine', 1); R.giveFeat('shanlie'); R.rankUp('shanlie'); return { a, g0, rank: R.rankOf('shanlie'), skills: R.perksOf('shanlie').filter((p) => p.kind === 'skill').map((p) => p.id).join() };`);
  check('[升獵手] 聲望 12 但沒獵過山豬：功績沒做；獵一頭山豬、交完整獸皮 ×1 → 獵手（設陷、追獵）', /獵一頭山豬/.test(u1.a) && /還沒做到|0\/1/.test(u1.g0) && u1.rank === 1 && u1.skills === 'sl_trap,sl_track', u1);
  const s1 = await ev(page, `go('liepeng', 'liepeng_0'); return sp('hide') === Math.floor(D.PRICES.duyin.hide * K.priceBonus() * (D.WILD ? D.WILD.N.local : 1.15) * 1.15);`);
  check('[獵手・價錢] 獵棚收獸皮 +15%', s1);

  // ================= 設陷 =================
  const t1 = await ev(page, `roomy(); go('liepeng'); const atHut = R.actionsAt('wild').map((a) => a.id).join(); go('kugu'); K.commit(); const vis = !!document.querySelector('[data-testid=route-act-sl_trap]'); const c0 = R.ACTS.sl_trap.check().why;
    go('liepeng', 'liepeng_0'); const i = G.shopRows().findIndex((r) => r.it.k === 'trap'); G.selectShop(i); G.buy(); go('kugu'); const t0 = S.t; R.runAction('sl_trap'); const dt = S.t - t0, traps = K.countItem('trap'), set = H.X().traps.kugu === day();
    const c = hunt('kugu', 't2'); const stag = c.enemies.map((e) => (e.sb ? 1 : 0)).join(); const log = lastLog(3); win(); const c2 = hunt('kugu', 't1'); const stag2 = c2.enemies.map((e) => (e.sb ? 1 : 0)).join(); win();
    return { atHut, vis, c0, dt, traps, set, stag, log, stag2, left: H.X().traps.kugu };`);
  check('[設陷] 獵棚沒有獸跡看不到；枯骨獸徑有「設陷」鈕；沒有捕獸夾不能布', t1.atHut === '' && t1.vis && /沒有捕獸夾/.test(t1.c0), t1);
  check('[設陷] 在獵棚買一個捕獸夾 → 布陷花 1 小時、夾子用掉；這裡的下一場狩獵戰敵人開場失衡；之後那場不再失衡', t1.dt === 60 && t1.traps === 0 && t1.set && t1.stag === '1' && /陷阱/.test(t1.log) && t1.stag2 === '0' && t1.left === undefined, t1);
  await ui(page, `go('kugu')`);
  await shot(page, 'devhunt-03-wild-trap.png');

  // ================= 追獵（獸跡） =================
  const tr = await ev(page, `S.jobs = S.jobs.filter((j) => j.f !== 'shanlie'); const j = takeJob('shanlie', 'liepeng_0', (o) => o.kind === 'sl_mark' && !o.rare); if (!j) return { none: true };
    const p = []; [0, 30, 80].forEach((lv) => { const z = S.prof.zong.lv; S.prof.zong.lv = lv; p.push(H.pTrack()); S.prof.zong.lv = z; });
    go(j.loc === 'kugu' ? 'qingwu' : 'kugu'); const away = R.actionsAt('wild').some((a) => a.id === 'sl_track'); go(j.loc); K.commit(); const btn = !!document.querySelector('[data-testid=route-act-sl_track]');
    const t0 = S.t; withRnd(0.99, () => R.runAction('sl_track')); const miss = { dt: S.t - t0, combat: !!S.combat, log: lastLog() };
    withRnd(0, () => R.runAction('sl_track')); const c = S.combat; const hit = { combat: !!c, hm: c && c.ctx.hm === j.id, stun: c && c.stun, who: c && c.enemies[0].id };
    const before = R.jobReady(j).ok; win(); const killed = j.killed; const where = R.jobReady(j).why; go('liepeng', 'liepeng_0'); const s0 = S.silver, r0 = S.rep.shanlie; R.turnIn(j.id);
    return { title: j.title, loc: j.loc, enemy: j.enemy, p, away, btn, miss, hit, before, killed, where, got: S.silver - s0, rep: S.rep.shanlie - r0 };`);
  check('[追獵] 獵棚接獸跡（一頭野獸、一個地點）；只有在那個地點才有「追獵」鈕', !tr.none && /獸跡：/.test(tr.title) && !tr.away && tr.btn, tr);
  check('[追獵・擲骰] 成功率＝clamp(0.4＋追蹤×0.01, 0.4, 0.9)：追蹤 0／30／80 → 0.4／0.7／0.9', tr.p && tr.p.join() === '0.4,0.7,0.9', tr.p);
  check('[追獵・擲骰] 擲失敗：花 1 小時、沒開戰；擲成功：開戰、先手（敵人第一回合動不了）、是獸跡上那頭', tr.miss.dt === 60 && !tr.miss.combat && /斷了/.test(tr.miss.log) && tr.hit.combat && tr.hit.hm && tr.hit.stun === 1 && tr.hit.who === tr.enemy, tr);
  check('[追獵] 獵到前交不了；獵到後回獵棚交：銀 20、聲望 +2', !tr.before && tr.killed && /入口/.test(tr.where) && tr.got === 20 && tr.rep === 2, tr);

  // ================= 升老獵 =================
  const u2 = await ev(page, `go('liepeng', 'liepeng_0'); S.rep.shanlie = 36; S.ident.guilds.shanlie.since = day() - 10; const a = R.canRankUp('shanlie').why; give('beast_core', 1); R.giveFeat('shanlie'); const b = R.canRankUp('shanlie').why; S.ident.guilds.shanlie.since = day() - 30; R.rankUp('shanlie');
    const core = sp('beast_core'), hide = sp('hide'), pb = K.priceBonus(); return { a, b, rank: R.rankOf('shanlie'), core: core === Math.floor(D.PRICES.duyin.beast_core * pb * (D.WILD ? D.WILD.N.local : 1.15) * 1.25), hide: hide === Math.floor(D.PRICES.duyin.hide * pb * (D.WILD ? D.WILD.N.local : 1.15) * 1.2), gz: TM.modMul('prof.gain', { id: 'zong' }), gb: TM.modMul('prof.gain', { id: 'bo' }), gc: TM.modMul('prof.gain', { id: 'cai' }), acts: R.actionsAt('entry').map((x) => x.id).join() };`);
  check('[升老獵] 聲望 36：先要交異獸內丹；交了但在會不滿 30 日仍不能升；滿了升老獵', /異獸內丹/.test(u2.a) && /在會天數/.test(u2.b) && u2.rank === 2, u2);
  check('[老獵] 獵棚收獸皮 +20%、內丹 +25%；追蹤、剝皮熟練成長 ×1.25（採藥不變）；入口多「問獸情」', u2.core && u2.hide && u2.gz === 1.25 && u2.gb === 1.25 && u2.gc === 1 && /sl_warn/.test(u2.acts), u2);

  // ================= 留陷 =================
  const kp = await ev(page, `roomy(); give('trap', 2); go('kugu'); R.runAction('sl_keep'); const d0 = day(); const early = R.ACTS.sl_take.check().why; const hide0 = K.countItem('hide'), meat0 = K.countItem('meat');
    toDayHour(d0 + 1, 10); go('kugu'); R.runAction('sl_take'); const got = { hide: K.countItem('hide') - hide0, meat: K.countItem('meat') - meat0, gone: H.X().keep.kugu === undefined };
    R.runAction('sl_keep'); const d1 = day(); toDayHour(d1 + 2, 10); const still = H.X().keep.kugu === d1; toDayHour(d1 + 3, 10); go('kugu'); return { early, got, still, lost: H.X().keep.kugu === undefined, log: S.log.filter((l) => /太久沒收/.test(l.text)).length, take: R.actionsAt('wild').some((a) => a.id === 'sl_take'), traps: K.countItem('trap') };`);
  check('[留陷] 老獵留一副陷阱過夜：當天收不了；隔天收得生肉 ×1、獸皮 ×1', /隔天/.test(kp.early) && kp.got.hide === 1 && kp.got.meat === 1 && kp.got.gone, kp);
  check('[留陷] 第 2 日還在；超過 2 日沒收就被吃掉（日誌一行、收陷鈕消失、夾子沒了）', kp.still && kp.lost && kp.log === 1 && !kp.take && kp.traps === 0, kp);

  // ================= 異獸獵單 =================
  const rb = await ev(page, `S.jobs = S.jobs.filter((j) => j.f !== 'shanlie'); const j = takeJob('shanlie', 'liepeng_0', (o) => o.kind === 'sl_mark' && o.rare); if (!j) return { none: true }; roomy(); go(j.loc); withRnd(0, () => R.runAction('sl_track')); const who = S.combat && S.combat.enemies[0].id; const loot = win(); return { min: j.min, loc: j.loc, who, items: loot.items.join('、'), killed: j.killed, pay: j.pay };`);
  check('[異獸] 老獵的異獸獵單：赤鬃異豬在枯骨獸徑；獵到一定有異獸內丹與異獸皮；報酬銀 20、聲望 +3', !rb.none && rb.min === 2 && rb.loc === 'kugu' && rb.who === 'redboar' && /異獸內丹/.test(rb.items) && /異獸皮/.test(rb.items) && rb.killed && rb.pay.silver === 20 && rb.pay.rep === 3, rb);

  // ================= 皮匠行 =================
  const p0 = await ev(page, `roomy(); go('huiyao', 'hy_leather'); const pb = sp('hide'); give('hide', 4); R.join('pijiang'); const st = CR.station('pi'); return { rank: R.rankOf('pijiang'), tally: R.tallyOf('pj:hide'), ok: st.ok, why: st.why, pb, after: sp('hide'), want: Math.floor(D.PRICES.huiyao.hide * K.priceBonus() * 1.15 * 1.1) };`);
  check('[皮匠行・入會] 交獸皮 ×4 成為學徒（記 4 張皮）；皮架還不能用；皮匠鋪收獸皮 +10%', p0.rank === 0 && p0.tally === 4 && !p0.ok && /皮匠以上/.test(p0.why) && p0.after === p0.want, p0);
  const p1 = await ev(page, `let n = 0; for (let k = 0; k < 6 && R.tallyOf('pj:hide') < 12; k++) { const j = takeJob('pijiang', 'hy_leather', (o) => o.kind === 'supply'); if (!j) break; give(j.item, j.n); R.turnIn(j.id); n++; }
    S.rep.pijiang = Math.max(12, S.rep.pijiang || 0); go('huiyao', 'hy_leather'); const c = R.canRankUp('pijiang'); if (R.tallyOf('pj:hide') < 12) return { short: R.tallyOf('pj:hide'), n }; R.rankUp('pijiang');
    return { n, tally: R.tallyOf('pj:hide'), c: c.ok, rank: R.rankOf('pijiang'), known: CR.knownList('pi').join(), ok: CR.station('pi').ok, fee: CR.station('pi').fee };`);
  check('[升皮匠] 供料差事交的皮也記功績；聲望 12＋累計 12 張皮 → 皮匠；教凡樣與皮手套、寬腰帶；皮架能用、每次 3 兩', p1.c && p1.rank === 1 && p1.tally >= 12 && p1.known === 'v_leather,v_boots,v_belt,v_bag_cloth,v_belt_wide,v_gloves' && p1.ok && p1.fee === 3, p1);

  const tan = await ev(page, `roomy(); go('huiyao', 'hy_leather'); give('hide', 3); K.commit(); G.openCraft('pi'); /* DEV-UI2-f：硝皮在皮架工作台裡 */ const btn = (document.querySelector('[data-testid=btn-tan]') || {}).textContent; G.setOverlay(null); const t0 = S.t; R.runAction('pj_tan'); return { btn, dt: S.t - t0, hide: K.countItem('hide'), lt: K.countItem('leather_t'), lack: R.ACTS.pj_tan.check().why };`);
  check('[硝皮] 皮匠：獸皮 ×3 → 熟皮 ×1，花 1 小時；皮架列有硝皮鈕；不夠三張不能硝', /硝皮/.test(tan.btn) && tan.dt === 60 && tan.hide === 0 && tan.lt === 1 && /0\/3/.test(tan.lack), tan);

  // ================= 皮件製作 =================
  await ui(page, `go('huiyao', 'hy_leather'); G.openCraft('pi'); CR.clear('pi'); CR.pick('pi', 'v_leather')`);
  await shot(page, 'devhunt-04-rack.png');
  const c1 = await ev(page, `G.setOverlay(null); S.overlay = null; const leather = K.countItem('leather_t'); const r = pi('v_leather', []); const wait = CR.waiting('pi'); const col0 = CR.collect('pi');
    toDayHour(day() + 1, 10); go('huiyao', 'hy_leather'); const before = S.pack.slice(); CR.collect('pi'); const it = S.pack.find((x) => x && !before.includes(x) && x.k === 'eq'); const shop = G._debug.newEq('leather').eq;
    return { why: r.why, leather, paid: r.paid, dt: r.dt, inPack: r.made.length, wait: wait.length, col0, base: it && it.eq.base, rar: it && it.eq.rarity, armor: it && G.eqBase(it.eq).armor, wt: it && G.eqBase(it.eq).wt, shopArmor: G.eqBase(shop).armor, shopWt: G.eqBase(shop).wt, sign: it && it.eq.sign && it.eq.sign.f, log: S.log.filter((l) => /鞣上了/.test(l.text)).length };`);
  check('[皮件・熟鞣] 熟皮 ×1＋鹽＋熟鞣做皮甲：花 1 小時、3 兩；成品放在皮架上，當天取不出、隔天取', c1.leather === 1 && c1.paid === 3 && c1.dt === 60 && c1.inPack === 0 && c1.wait === 1 && c1.col0 === false && c1.log === 1, c1);
  check('[皮件・基準] 照版型、凡品熟皮剛好用量：成品與店裡的皮甲逐項相同（護甲 10、重 6）；記皮匠行的落款', c1.base === 'leather' && c1.rar === 'white' && c1.armor === c1.shopArmor && c1.wt === c1.shopWt && c1.sign === 'pijiang', c1);
  const c2 = await ev(page, `roomy(); const r = pi('v_leather', [['hide_fine', 1]], 'salt', 'sheng'); const e = r.made[0] && r.made[0].eq; return { n: r.made.length, rar: e && e.rarity, wt: e && G.eqBase(e).wt, armor: e && G.eqBase(e).armor, line: e && document.body && true };`);
  check('[皮件・生鞣] 完整獸皮生鞣：當場拿到；柔讓皮甲變輕（重 6 → 5.6）', c2.n === 1 && c2.rar === 'white' && c2.wt < 6 && c2.armor === 10, c2);

  // ================= 升老師傅、良品保證、行囊 =================
  const u3 = await ev(page, `roomy(); go('huiyao', 'hy_leather'); S.rep.pijiang = 36; S.ident.guilds.pijiang.since = day() - 30; const a = R.canRankUp('pijiang').why;
    G._debug.craftForce({ grade: 0.99, up: 0.99, ruin: 0.99, blast: 0.99, all: 0.5 }); const b = pi('v_boots', [['hide_fine', 1], ['sinew', 2]], 'beast_brain', 'sheng'); const b2 = pi('v_boots', [['hide_fine', 1], ['sinew', 2]], 'beast_brain', 'shu'); toDayHour(day() + 1, 10); go('huiyao', 'hy_leather'); CR.collect('pi'); G._debug.craftForce(${MISS});
    const blue = S.pack.find((x) => x && x.k === 'eq' && x.eq.rarity === 'blue' && x.eq.sign); R.runAction('pj_blue'); R.rankUp('pijiang');
    return { a, sheng: b.made[0] && b.made[0].eq.rarity, blue: !!blue, rank: R.rankOf('pijiang'), fee: CR.station('pi').fee, known: ['v_bag_travel', 'v_bag_trade', 'v_qiu'].every((x) => CR.knownList('pi').includes(x)) };`);
  check('[升老師傅] 聲望 36、在會 30 日：要先交一件良品皮件；生鞣封頂凡品；熟鞣做出良品靴交了 → 老師傅；皮架費免；教行旅皮囊、商旅背簍、裘衣', /良品皮件/.test(u3.a) && u3.sheng === 'white' && u3.blue && u3.rank === 2 && u3.fee === 0 && u3.known, u3);
  const g1 = await ev(page, `roomy(); const a = pi('v_leather', [['leather_t', 1]], 'salt', 'shu'); const b = pi('v_bag_travel', [['hide_fine', 2]], 'salt', 'shu'); toDayHour(day() + 1, 10); go('huiyao', 'hy_leather'); CR.collect('pi');
    const eqs = S.pack.filter((x) => x && x.k === 'eq').map((x) => x.eq); const l = eqs.find((e) => e.base === 'leather'), bag = eqs.find((e) => e.base === 'bag_travel');
    return { l: l && l.rarity, bag: bag && bag.rarity, bagCap: bag && G.eqBase(bag).cap, paid: a.paid + b.paid, log: S.log.filter((x) => /老師傅的手藝/.test(x.text)).length };`);
  check('[老師傅・良品保證] 擲骰固定在凡品：熟皮做的皮甲是凡品；完整獸皮做的行旅皮囊必為良品（UI-D：負重上限 +12）；不收皮架費', g1.l === 'white' && g1.bag === 'blue' && g1.bagCap === 12 && g1.paid === 0 && g1.log >= 1, g1);
  const qiu = await ev(page, `roomy(); pi('v_qiu', [['leather_t', 1], ['beast_hide', 1, 'blue']], 'salt', 'sheng'); const e = S.pack.find((x) => x && x.k === 'eq' && x.eq.base === 'qiu'); return { ok: !!e, warm: e && G.eqBase(e.eq).warm, loot: Object.keys(D.BASES).filter((k) => D.BASES[k].noLoot).join() };`);
  check('[裘衣] 異獸皮做的裘衣禦寒 2；新基底（皮手套、裘衣）不進掉寶池', qiu.ok && qiu.warm === 2 && qiu.loot === 'gloves_lt,qiu', qiu);

  // ================= 擋套利 =================
  const x1 = await ev(page, `roomy(); go('duyin', 'dy_market'); const i = G.shopRows().findIndex((r) => r.it.k === 'smoked'); const price = G.buyPrice(G.shopRows()[i]); G.selectShop(i); G.setQty(1); G.buy();
    go('huiyao', 'hy_leather'); give('salt', 1); CR.clear('pi'); CR.pick('pi', 'v_leather'); CR.clear('pi'); CR.add('pi', 'smoked', 1); CR.setLead('pi', 'salt'); CR.setMethod('pi', 'sheng'); CR.brew('pi'); keep(); const e = S.pack.find((x) => x && x.k === 'eq' && x.eq.sign && x.eq.sign.mats.smoked); go('duyin', 'dy_market'); const back = G.sellPrice(e); go('huiyao', 'hy_smith'); const smith = G.sellPrice(e);
    return { price, back, cap: Math.floor(price * 0.8), smith };`);
  check('[擋套利] 在天星關市買燻皮做皮甲，賣回天星關市不超過燻皮買價 × 0.8（同店上限）；拿去鐵鋪照常', x1.back <= x1.cap && x1.smith > x1.back, x1);

  // ================= 存檔 =================
  await ev(page, `roomy(); give('trap', 1); go('kugu'); R.runAction('sl_trap'); K.save(); return true;`);
  await page.goto(base + 'index.html?fx=0&walk=0'); await page.waitForSelector('[data-testid=town], [data-testid=wild]');
  const v = await ev(page, `return { a: R.rankOf('shanlie'), b: R.rankOf('pijiang'), trap: H.X().traps.kugu !== undefined, pi: CR.knownList('pi').length };`);
  check('[存檔] 讀回來：老獵、老師傅、布下的陷阱、會的版型都在', v.a === 2 && v.b === 2 && v.trap && v.pi === 9, v);
  await ui(page, `go('liepeng', 'liepeng_0'); R.open('shanlie')`);
  await shot(page, 'devhunt-05-hut-core.png');

  check('console 0 error', errs.length === 0, errs.slice(0, 5));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS' + (pass === results.length ? '' : '，' + (results.length - pass) + ' FAIL'));
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
