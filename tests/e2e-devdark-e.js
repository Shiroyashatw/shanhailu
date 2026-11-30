/* 《山海錄》DEV-DARK-e 從軍的暗路（倒賣軍需、軍械坊官單）— 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devdark-e.js [--shots]
 *   --shots  另存 1280×720 實機截圖至 docs/evidence/shots-devdark-e-1130/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-DARK.md 第 13 節驗收 e 18–19，以及 4.5（倒賣軍需）、4.2 末列（官單）、5.4（軍法）、7.2 流向 jun。
 * 世界擲骰的分支用「把 K.wrnd 換成固定值」擲出，測完換回。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve');

const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devdark-e-1130');
const WANT_SHOTS = process.argv.includes('--shots');
const SEED = 20261130;
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
async function shot(page, name) {
  if (!WANT_SHOTS) return;
  await page.waitForTimeout(120);
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, name), clip: { x: 0, y: 0, width: 1280, height: 720 } });
  console.log('SHOT  ' + path.relative(ROOT, path.join(SHOTS, name)));
}

const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k, BK = window.SHL_BLACK, DK = window.SHL_DARK, R = window.SHL_ROUTE, MI = R.mil, L = window.SHL_LAW, TM = G.Time, M = D.MIL; let S = G.state;'
  + 'window.__W0 = window.__W0 || K.wrnd; const wAs = (v) => { K.wrnd = () => v; }; const wReset = () => { K.wrnd = window.__W0; };'
  + 'const lastLog = (n) => S.log.slice(-(n || 1)).map((l) => l.text).join("｜");'
  + 'const day = () => G.dayOf(S.t);'
  + 'const room = () => { if (!S.equip.bag || S.equip.bag.base !== "bag_trade") { S.equip.bag = G._debug.newEq("bag_trade").eq; K.padPack(); } };'
  + 'const reset = () => { wReset(); S.combat = null; S.event = null; S.overlay = null; S.case = null; S.hp = G.maxHp(); S.food = 80; S.fat = 0; S.dead = false;'
  + '  S.wanted = {}; S.karma.k = 0; S.karma.tier = "normal"; S.black = null; S.dark = undefined; S.silver = 300; S.jobs = []; room(); S.pack = S.pack.map(() => null); S.t = 6 * 1440 + 11 * 60; };'
  + 'const at = (loc, tab) => { S.combat = null; S.event = null; S.overlay = null; S.townTab = null; K.enterNode(loc); if (tab) G.setTab(tab); };'
  + 'const enlist = (f, e) => { at(D.BUILDINGS[e].place, e); R.join(f); S.rep[f] = Math.max(S.rep[f] || 0, 30); R.tally("mil:order:" + f); R.rankUp(f); };'
  // 押軍需：照 onTake 的寫法放進一張軍令與一個箱子（不用等入口抽到）
  + 'const convoy = (f, e) => { const j = { id: "j" + (++S.uid), f, entry: e, kind: "mil", op: "convoy", to: D.ROUTES[f].entries.find((x) => x !== e), hours: 0, worked: 0, title: "押軍需", pay: { silver: 0, rep: 2 }, taken: day(), due: day() + 3 }; S.jobs.push(j); K.addItem({ k: "mil_crate", n: 1, jid: j.id }); return j; };'
  + 'const marked = () => S.pack.filter((it) => it && G.markOf(it)).map((it) => ({ k: it.k === "eq" ? it.eq.base : it.k, n: it.n || 1, o: G.markOf(it).o, c: G.markOf(it).c }));'
  + 'const idx = (f) => S.pack.findIndex((it) => it && f(it));'
  + 'G._debug.calmWx(true); G._debug.forceWeather("clear"); G._debug.dyn(false);';
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const errs = [];
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0'); await page.waitForSelector('[data-testid=town]');

  // ================= [e-0] 沒碰過：沒有存檔欄位、沒有動作、守方修正 0 =================
  const e0 = await ev(page, `reset(); at('gd19'); return { dark: S.dark, wild: R.actionsAt('wild').map((a) => a.id), def: TM.modAdd('tide.def', { town: 'huiyao', day: day(), tide: { start: 1, end: 2 } }) };`);
  check('[e-0] 沒倒賣過：S.dark 不建立、野外沒有拆箱鈕、守方修正 0', e0.dark === undefined && !e0.wild.some((x) => /unpack/.test(x)) && e0.def === 0, e0);

  // ================= [e-18a] 押軍需：真的接單，箱子記著軍令 =================
  const e1 = await ev(page, `reset(); enlist('dawn', 'px_drill'); let o = null; for (let i = 0; i < 40 && !o; i++) { o = R.offers('dawn', 'px_drill').find((y) => y.op === 'convoy') || null; if (!o) { S.ident.taken = {}; S.t += 1440; TM.emit('time.newDay', { day: day() }); MI.X(true).done = {}; MI.X(true).missed = 0; MI.X(true).awol = null; at('poxiao', 'px_drill'); } }
    if (!o) return { err: 'no offer' }; R.take(o.oid); const j = R.myJobs().find((x) => x.op === 'convoy'); const c = S.pack.find((it) => it && it.k === 'mil_crate');
    return { j: !!j, crate: !!c, bound: D.ITEMS.mil_crate.bound, sell: G.sellPrice(c) };`);
  check('[e-18] 接「押軍需」：拿到軍需箱，照舊不能賣', e1.j && e1.crate && e1.bound && e1.sell === 0, e1);

  // ================= [e-18b] 拆箱（破曉）：野外半個時辰，貨帶 jun 記號；交不了差；流向 jun 讓獸潮守方下降 =================
  const e2 = await ev(page, `const j = R.myJobs().find((x) => x.op === 'convoy'); at('gd19'); K.commit(); const btn = !!document.querySelector('[data-testid=route-act-dawn_unpack]');
    const t0 = S.t; R.runAction('dawn_unpack'); const h = (S.t - t0) / 60;
    const crate = S.pack.some((it) => it && it.k === 'mil_crate'); const goods = marked();
    at('duyin', 'dy_board'); const ready = R.jobReady(j);
    const def1 = TM.modAdd('tide.def', { town: 'huiyao', day: day(), tide: { start: 1, end: 2 } });
    DK.add('jun', 3); const def4 = TM.modAdd('tide.def', { town: 'huiyao', day: day(), tide: { start: 1, end: 2 } });
    return { btn, h, crate, goods, ready, def1, def4, jun: DK.n('jun'), log: S.log.slice(-6).map((l) => l.text).join('｜') };`);
  const kinds = (e2.goods || []).reduce((a, g) => { a[g.k] = (a[g.k] || 0) + g.n; return a; }, {});
  check('[e-18] 拆箱：野外有鈕、花半個時辰，軍需箱換成軍糧 ×6、金創藥水 ×3、短刃 ×1，每件記號 jun／embezzle', e2.btn && e2.h === 0.5 && !e2.crate && kinds.ration === 6 && kinds.pot_hp === 3 && kinds.blade_short === 1 && e2.goods.every((g) => g.o === 'jun' && g.c === 'embezzle'), { h: e2.h, kinds, goods: e2.goods });
  check('[e-18] 拆了的箱子交不了差', e2.ready && !e2.ready.ok && /拆了/.test(e2.ready.why), e2.ready);
  check('[e-18] 流向 jun：一箱守方 −0.1、上限 −0.2；第一次生效寫一句', Math.abs(e2.def1 + 0.1) < 1e-9 && Math.abs(e2.def4 + 0.2) < 1e-9 && /破曉的軍需帳/.test(e2.log), { def1: e2.def1, def4: e2.def4 });

  // ================= [e-18c] 賣：鬼市照記號物收；斷路幫只收軍糧與兵器 ×0.70，兵器記流向 arms；藥水不收 =================
  const e3 = await ev(page, `at('heitan', 'heitan_0'); const r = idx((it) => it.k === 'ration' && G.markOf(it)), b = idx((it) => it.k === 'eq' && G.markOf(it)), p = idx((it) => it.k === 'pot_hp' && G.markOf(it));
    const o = { ration: G.sellPrice(S.pack[r]), blade: G.sellPrice(S.pack[b]), arms0: DK.n('arms'), bladeBase: BK.baseVal(Object.assign({}, S.pack[b], { n: 1 })) };
    const k0 = S.karma.k; G.sell(b); o.arms1 = DK.n('arms'); o.dk = S.karma.k - k0;
    G.sell(p); o.potLeft = S.pack.some((it) => it && it.k === 'pot_hp');
    o.clean = G.sellPrice({ k: 'ration', n: 1 }); o.robbed = G.sellPrice({ k: 'ration', n: 1, mark: { o: 'jun', day: 1, c: 'rob' } }); o.stall = D.BLACK.CH.stall;
    BK.X().known.guishi = true; BK.X().raidDay = G.Time.wdayOf(S.t); S.t = 6 * 1440 + 22 * 60; at('houxiang', 'houxiang_0'); o.guishi = G.sellPrice(S.pack[idx((it) => it.k === 'ration' && G.markOf(it))]); o.guishiPot = G.sellPrice(S.pack[idx((it) => it.k === 'pot_hp' && G.markOf(it))]);
    o.hand = { ration: Math.floor(D.PRICES.duyin.ration * K.priceBonus() * 0.7), blade: Math.floor(o.bladeBase * 0.7) };
    return o;`);
  check('[e-18] 斷路幫：軍糧、短刃照 ×0.70 收；賣兵器記流向 arms +1、輕惡（贓物出手）', e3.ration === e3.hand.ration && e3.blade === e3.hand.blade && e3.arms1 - e3.arms0 === 1 && e3.dk < 0, e3);
  check('[e-18] 斷路幫不收拆出來的金創藥水；沒記號的軍糧不收、劫來的軍物照舊 0.5', e3.potLeft && e3.clean === 0 && e3.robbed === Math.floor(3 * e3.stall), e3);
  check('[e-18] 鬼市照記號物收（0.75 ×（1 − 抽成））', e3.guishi > 0 && e3.guishiPot > 0, { guishi: e3.guishi, pot: e3.guishiPot });

  // ================= [e-18d] 到期查帳：被查到通緝 +50（軍規）、中惡、降一階；沒查到只寫一句 =================
  const e4 = await ev(page, `reset(); MI.X(true); S.ident.main.rank = 2; const j = convoy('dawn', 'px_drill'); at('gd19'); R.runAction('dawn_unpack');
    const rk0 = R.rankOf('dawn'), k0 = S.karma.k; wAs(0.5); S.t = (j.due + 1) * 1440; TM.emit('time.newDay', { day: j.due + 1 }); wReset();
    const o = { rk0, rk1: R.rankOf('dawn'), w: S.wanted.jun ? S.wanted.jun.w : 0, dk: S.karma.k - k0, jobs: S.jobs.length, log: lastLog(12) };
    const j2 = convoy('dawn', 'px_drill'); at('gd19'); R.runAction('dawn_unpack'); S.wanted = {}; wAs(0.7); S.t = (j2.due + 1) * 1440; TM.emit('time.newDay', { day: j2.due + 1 }); wReset();
    o.pass = { w: S.wanted.jun ? S.wanted.jun.w : 0, rk: R.rankOf('dawn'), log: lastLog(12) };
    return o;`);
  check('[e-18] 到期沒送到、查帳 0.6 擲中：軍規通緝 +50（重犯檔的量，檔次照王法逐級升）、中惡、伍長降為兵卒', e4.rk0 === 2 && e4.rk1 === 1 && e4.w === 50 && e4.dk <= -8 && e4.jobs === 0 && /查出軍需是你倒賣的/.test(e4.log), e4);
  check('[e-18] 查帳沒擲中：不加通緝、不降階', e4.pass.w === 0 && e4.pass.rk === 1 && /沒查到/.test(e4.pass.log), e4.pass);

  // ================= [e-18e] 報遭劫：查帳降到 0.35、謊報 +1、軍令作廢 =================
  const e5 = await ev(page, `reset(); const j = convoy('dawn', 'px_drill'); at('gd19'); R.runAction('dawn_unpack'); at('poxiao', 'px_drill'); K.commit();
    const btn = !!document.querySelector('[data-testid=route-act-dawn_lost]') || R.actionsAt('entry').some((a) => a.id === 'dawn_lost'); const lies0 = MI.X().lies;
    wAs(0.4); R.runAction('dawn_lost'); wReset();
    const o = { btn, lies: MI.X().lies - lies0, jobs: S.jobs.filter((x) => x.op === 'convoy').length, w: S.wanted.jun ? S.wanted.jun.w : 0 };
    convoy('dawn', 'px_drill'); at('gd19'); R.runAction('dawn_unpack'); at('poxiao', 'px_drill'); wAs(0.3); R.runAction('dawn_lost'); wReset(); o.w2 = S.wanted.jun ? S.wanted.jun.w : 0;
    return o;`);
  check('[e-18] 報遭劫：入口有鈕；謊報 +1、軍令作廢；擲 0.4 > 0.35 沒查到、擲 0.3 查到（+50）', e5.btn && e5.lies === 1 && e5.jobs === 0 && e5.w === 0 && e5.w2 === 50, e5);

  // ================= [e-18f] 記號物被認出：軍需帳認出 jun → 盤查追溯倒賣軍需（+50）、降階、中惡；稅卡也追溯 =================
  const e6 = await ev(page, `reset(); S.ident.main.rank = 2; convoy('dawn', 'px_drill'); at('gd19'); R.runAction('dawn_unpack'); S.wanted = {};
    at('poxiao', 'px_quarter'); const r = idx((it) => it.k === 'ration' && G.markOf(it)); const k0 = S.karma.k; G.sell(r); K.commit();
    const e = S.event; const o = { law: e && e.law, ch: e && e.charges, rk: R.rankOf('dawn'), dk: S.karma.k - k0, dw: e && e.dw };
    S.event = null;
    return o;`);
  check('[e-18] 破曉軍需帳認出拆箱的軍糧：盤查追溯「倒賣軍需」ΔW 50、降一階、中惡', e6.law === 'check' && e6.ch && e6.ch[0].ctx.orig === 'embezzle' && e6.dw === 50 && e6.rk === 1 && e6.dk <= -8, e6);

  const e6b = await ev(page, `reset(); at('yizhan'); K.addItem({ k: 'pig_iron', n: 4, mark: { o: 'guan', day: 1, c: 'embezzle' } }); const r0 = K.rnd; K.rnd = () => 0;
    BK.depart('duyin', G.travelPreview('duyin')); BK.arrive('duyin'); K.rnd = r0; const e = S.event; const o = { law: e && e.law, ch: e && e.charges, dw: e && e.dw }; S.event = null; return o;`);
  check('[e-18] 渡陰關關稅查到拆箱的生鐵（官物）：一樣追溯「倒賣軍需」ΔW 50', e6b.law === 'check' && e6b.ch && e6b.ch[0].ctx.orig === 'embezzle' && e6b.dw === 50, e6b);

  // ================= [e-18g] 白虎軍：記號 guan；渡陰關援助金 −20 =================
  const e7 = await ev(page, `reset(); delete S.ident.main; S.ident.main = null; enlist('warlord', 'dy_tower'); convoy('warlord', 'dy_tower'); const t = K.townOf('duyin'); t.F = 100; at('gd19'); R.runAction('warlord_unpack');
    const goods = marked(); return { F: t.F, goods, rank: R.rankOf('warlord') };`);
  const k7 = (e7.goods || []).reduce((a, g) => { a[g.k] = (a[g.k] || 0) + g.n; return a; }, {});
  check('[e-18] 白虎軍拆箱：軍糧 ×4、生鐵 ×4、短刃 ×1，記號 guan；渡陰關援助金 −20', e7.F === 80 && k7.ration === 4 && k7.pig_iron === 4 && k7.blade_short === 1 && e7.goods.every((g) => g.o === 'guan' && g.c === 'embezzle'), { F: e7.F, k7, rank: e7.rank });
  const e7b = await ev(page, `convoy('warlord', 'dy_tower'); at('kugu'); K.commit(); return !!document.querySelector('[data-testid=route-act-warlord_unpack]');`);
  check('[e-18] 身上還有沒拆的軍需箱時，野外有「拆箱」鈕', e7b);
  await shot(page, 'devdark-e-01-wild.png');

  // ================= [e-19] 官單：渡陰關軍械坊收制式刀槍，每日 6 件，不算善惡；白虎軍聲望 +1／3 件、援助金 +4／件 =================
  const e8 = await ev(page, `reset(); const t = K.townOf('duyin'); t.F = 100; const rep0 = S.rep.warlord || 0; const k0 = S.karma.k;
    at('duyin', 'dy_smith'); K.addItem({ k: 'zhishi', n: 3 }); K.addItem({ k: 'zhishi', n: 3 }); K.addItem({ k: 'zhishi', n: 1 });
    const price = G.sellPrice({ k: 'zhishi', n: 1 }); const s0 = S.silver;
    G.sell(idx((it) => it.k === 'zhishi')); G.sell(idx((it) => it.k === 'zhishi'));
    const got = S.silver - s0; const left0 = S.pack.reduce((a, it) => a + (it && it.k === 'zhishi' ? it.n : 0), 0); G.sell(idx((it) => it.k === 'zhishi'));
    const left = S.pack.reduce((a, it) => a + (it && it.k === 'zhishi' ? it.n : 0), 0);
    const o = { price, got, left0, left, rep: Math.round(((S.rep.warlord || 0) - rep0) * 100) / 100, F: t.F, dk: S.karma.k - k0, log: lastLog(1) };
    S.t += 1440; o.next = G.sellPrice({ k: 'zhishi', n: 1 }); G.sell(idx((it) => it.k === 'zhishi')); o.leftNext = S.pack.reduce((a, it) => a + (it && it.k === 'zhishi' ? it.n : 0), 0);
    return o;`);
  check('[e-19] 官單：每件 14（14.5 取整）、一天收 6 件、第 7 件拒收；隔天又能收', e8.price === 14 && e8.got >= 78 && e8.got <= 84 && e8.left0 === 1 && e8.left === 1 && /收夠了/.test(e8.log) && e8.leftNext === 0, e8);
  check('[e-19] 官單是灰：善惡不動；白虎軍聲望 +2（6 件）、渡陰關援助金 +24', e8.dk === 0 && Math.abs(e8.rep - 2) < 0.02 && e8.F === 124, e8);
  await ev(page, `at('duyin', 'dy_smith'); K.addItem({ k: 'zhishi', n: 3 }); K.commit(); return true;`);
  await shot(page, 'devdark-e-02-guandan.png');

  check('沒有 console 錯誤', !errs.length, errs.slice(0, 3));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS');
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
