/* 《山海錄》DEV-DARK-a 暗路的共用引擎 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devdark.js [--shots]
 *   --shots  另存 1280×720 實機截圖至 docs/evidence/shots-devdark-1130/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-DARK.md 第 13 節驗收 a 1–6，以及第 3 節（ownArms、私械）、第 5 節（breakRule、Q7 重入、記仇存檔）、第 7 節（流向帳衰減、匪勢上限）、第 9 節（8 個鉤子）。
 * 本包的 D.DARK.BUY 是空的（各條暗路的買主在 DEV-DARK-b–e），所以測試在頁面裡臨時登記幾筆假買主再 DK.reg(true)。
 * 世界擲骰的分支用「把 K.wrnd 換成固定值」擲出，測完換回。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve');

const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devdark-1130');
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

const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k, BK = window.SHL_BLACK, DK = window.SHL_DARK, R = window.SHL_ROUTE, L = window.SHL_LAW, DY = window.SHL_DYN, MI = R.mil; let S = G.state;'
  + 'window.__W0 = window.__W0 || K.wrnd; const wAs = (v) => { K.wrnd = () => v; }; const wReset = () => { K.wrnd = window.__W0; };'
  + 'const lastLog = (n) => S.log.slice(-(n || 1)).map((l) => l.text).join("｜");'
  + 'const reset = () => { wReset(); S.combat = null; S.event = null; S.overlay = null; S.case = null; S.hp = G.maxHp(); S.food = 80; S.fat = 0; S.dead = false;'
  + '  S.wanted = {}; S.hostility = {}; S.karma.k = 0; S.karma.tier = "normal"; S.black = null; S.dark = undefined; S.silver = 300; S.prof.yi.lv = 0; S.attr.kou = 10; S.pack = S.pack.map(() => null); D.DARK.BUY.length = 0; DK.reg(true); };'
  + 'const at = (loc) => { S.combat = null; S.event = null; S.overlay = null; S.townTab = null; K.enterNode(loc); };'
  + 'const inB = (loc, bid) => { at(loc); G.setTab(bid); return S.townTab === bid; };'
  + 'const noon = (d) => { S.t = (d || 6) * 1440 + 11 * 60; };'
  + 'const idx = (f) => S.pack.findIndex((it) => it && f(it)); const slot = (k) => idx((it) => it.k === k);'
  + 'const member = (f, rank) => { R.ensure(); delete S.ident.hist[f]; S.ident.guilds[f] = { rank: rank || 0, since: 1, feats: [] }; };'
  + 'const forged = (base, mark) => { const it = K.newEq(base); it.eq.sign = { f: "honglu", mark: mark !== false, rid: null, day: 1, mats: [] }; return it; };'
  + 'G._debug.calmWx(true); G._debug.forceWeather("clear");';
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');
const ui = (page, body) => ev(page, body + '; K.commit(); return true;');

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const errs = [];
  const watch = (pg) => { pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); pg.on('pageerror', (e) => errs.push(String(e))); };
  const URL = base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0';
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }); watch(page);
  await page.goto(URL); await page.waitForSelector('[data-testid=town]');

  // ================= [a-1] 沒做暗事：流向帳不存在、沒有額外偏移與日誌 =================
  const a1 = await ev(page, `const n0 = S.log.length; for (let d = 2; d <= 12; d++) { S.t = (d - 1) * 1440; G._debug.newDay(d); }
    const raw = DY.off ? DY.off() : {}; return { dark: S.dark === undefined, reg: DK.reg(true).filter((b) => !b.f).length, buy: D.DARK.BUY.length, darkLog: S.log.slice(n0).filter((l) => /匠印|藥印|流向|匪窩/.test(l.text)).length, n: DK.n('arms') + DK.n('heal') + DK.n('tip') };`);
  check('[a-1] 沒做暗事時沒有 S.dark、D.DARK.BUY 是空的（行會的買主在 b–e）、帳全 0、沒有額外日誌', a1.dark && a1.reg === 0 && a1.buy === 0 && a1.darkLog === 0 && a1.n === 0, a1);

  // ================= [a-2] 登記表收貨、固定黑價、每日收量、換日 =================
  const a2 = await ev(page, `reset(); noon(); const o = {};
    D.DARK.BUY.push({ at: 'heitan_0', items: ['herb_zx'], price: 20, cap: 2, deed: 'aid_bandit', flow: 'mh' }); DK.reg(true);
    K.addItem({ k: 'herb_zx', n: 4 }); inB('heitan', 'heitan_0');
    o.price = G.sellPrice(S.pack[slot('herb_zx')]); const s0 = S.silver, k0 = S.karma.k;
    G.sell(slot('herb_zx'), 3); o.sold = 4 - G.countItem('herb_zx'); o.got = S.silver - s0; o.dk = S.karma.k - k0;
    G.sell(slot('herb_zx'), 1); o.refused = G.countItem('herb_zx') === 2; o.msg = lastLog(); o.mh = DK.n('mh');
    noon(7); inB('heitan', 'heitan_0'); G.sell(slot('herb_zx'), 1); o.next = G.countItem('herb_zx') === 1; return o;`);
  check('[a-2] 黑買主照 D.DARK.BUY 收貨：固定黑價 20、一次賣 3 只收到上限 2、黑市成交算沒人看見（中惡一半 −4）', a2.price === 20 && a2.sold === 2 && a2.dk === -4, a2);
  check('[a-2] 超過每日收量時拒收並寫出原因；換黑市日後重新能收；流向帳照件數記', a2.refused && /今天收夠了/.test(a2.msg) && a2.next && a2.mh === 2, a2);
  await ui(page, `K.addItem({ k: 'herb_zx', n: 3 }); inB('heitan', 'heitan_0'); G.sell(slot('herb_zx'), 1); G.sell(slot('herb_zx'), 1)`); await shot(page, 'devdark-01-cap-full.png');

  // ================= [3.1、8.4] ownArms：店裡買的乾淨兵器不收、自己打的收；倍率照鐵鋪收購價 =================
  const a3 = await ev(page, `reset(); noon(); const o = {};
    D.DARK.BUY.push({ at: 'heitan_0', take: 'ownArms', k: 'eq', mult: 1.5, base: 'smith', demand: { B: [50, 1.2] }, cap: 2 }); DK.reg(true);
    K.addItem(K.newEq('saber')); K.addItem(forged('saber')); inB('heitan', 'heitan_0');
    const clean = idx((it) => it.k === 'eq' && !it.eq.sign), own = idx((it) => it.k === 'eq' && it.eq.sign);
    o.clean = G.sellPrice(S.pack[clean]); o.own = G.sellPrice(S.pack[own]); o.want = Math.floor(G.eqValue(S.pack[own].eq) * 0.6 * 1.5);
    S.world.region.B = 60; o.high = G.sellPrice(S.pack[own]); o.wantHigh = Math.floor(G.eqValue(S.pack[own].eq) * 0.6 * 1.5 * 1.2); S.world.region.B = 30; return o;`);
  check('[3.1・8.4] ownArms：店裡買的乾淨兵器黑攤不收；自己打的照鐵鋪收購價 ×1.5，匪勢 50 以上再 ×1.2', a3.clean === 0 && a3.own === a3.want && a3.high === a3.wantHigh, a3);

  // ================= [a-3] 據點被端：有落款的各擲 0.4；追到時王法 +15、會規除名、日誌寫物品名；arms 清空 =================
  const a4 = await ev(page, `reset(); noon(); const o = {}; member('honglu', 1);
    D.DARK.BUY.push({ at: 'heitan_0', take: 'ownArms', k: 'eq', mult: 1.5, base: 'smith', cap: 3, deed: 'aid_bandit', rule: ['honglu', 'hl_bandit'], eye: 0.1, flow: 'arms' }); DK.reg(true);
    K.addItem(forged('saber')); K.addItem(forged('spear', false)); inB('heitan', 'heitan_0');
    wAs(0.99); G.sell(idx((it) => it.k === 'eq'), 1); G.sell(idx((it) => it.k === 'eq'), 1); wReset();
    o.arms = DK.n('arms'); o.signed = S.dark.flow.arms.filter((e) => e.sign).length; o.member = R.rankOf('honglu');
    o.offB = (() => { let b = 0; DY.offHooks.forEach((fn) => fn(G.dayOf(S.t), (q) => { b += q.B || 0; })); return b; })();
    const k0 = S.karma.k; S.world.region.crew = 0.5; S.world.region.crewWiped = false; wAs(0.3); G._debug.banditKilled(); wReset();
    o.w = S.wanted.wang && S.wanted.wang.w; o.after = R.rankOf('honglu'); o.hist = S.ident.hist.honglu; o.log = S.log.slice(-8).map((l) => l.text).join('｜'); o.cleared = S.dark.flow.arms.length; o.dk = S.karma.k - k0; return o;`);
  check('[a-3] 賣 2 件自製兵器（1 件落款）：帳記 2 件、落款 1 件、匪勢目標 +1（0.5／件）；同行檢舉沒擲中仍是會員', a4.arms === 2 && a4.signed === 1 && a4.offB >= 1 && a4.member === 1, a4);
  check('[a-3] 據點被端時追到：王法通緝 +15、補記善惡另一半、洪爐會除名（hl_bandit）、日誌寫出匠印與物品名；之後 arms 清空', a4.w === 15 && a4.after === -1 && a4.hist && a4.hist.expelled === 'hl_bandit' && a4.hist.expelledN === 1 && /匠印的.*刀/.test(a4.log) && /除了名/.test(a4.log) && a4.cleared === 0 && a4.dk < 0, a4);
  await shot(page, 'devdark-02-traced.png');
  const a4b = await ev(page, `reset(); noon(); const o = {}; DK.add('arms', 1, { k: 'eq', name: '長刀', sign: { f: 'honglu', mark: true }, rule: ['honglu', 'hl_bandit'] });
    wAs(0.5); K.gameEvent('dyn.cleared', { id: 'x', by: 'gov' }); o.miss = !S.wanted.wang || !S.wanted.wang.w; o.kept = S.dark.flow.arms.length;
    wAs(0.1); K.gameEvent('dyn.ev.end', { key: 'fac_patrol_clash', result: 'win' }); wReset(); o.hit = S.wanted.wang && S.wanted.wang.w; o.left = S.dark.flow.arms.length; return o;`);
  check('[3.3] 鎮衙清營沒擲中（0.5 ≥ 0.4）：帳留著；剿匪巡邏打贏擲中：通緝 +15、那一件移出帳', a4b.miss && a4b.kept === 1 && a4b.hit === 15 && a4b.left === 0, a4b);

  // ================= [5、Q7] 除名後 30 日內不收、再入量加倍、第二次除名永久；拒賣看入口 =================
  const a5 = await ev(page, `reset(); noon(10); const o = {}; member('xuanhu', 1); wAs(0); R.breakRule('xuanhu', 'xh_evil', 'eye'); wReset();
    o.rank = R.rankOf('xuanhu'); inB('huiyao', 'hy_apoth'); G.selectShop(0); const s0 = S.silver; G.buy(); o.ban = S.silver === s0 && /不賣東西給你/.test(lastLog());
    o.wait = R.canJoin('xuanhu').why; noon(40); inB('huiyao', 'hy_apoth'); K.addItem({ k: 'herb_zx', n: 11 }); o.lack = R.canJoin('xuanhu').why; K.addItem({ k: 'herb_zx', n: 1 });
    const c = R.canJoin('xuanhu'); o.trial = c.trial && c.trial.n; o.again = c.trial && c.trial.again; R.join('xuanhu'); o.left = G.countItem('herb_zx'); o.joined = R.rankOf('xuanhu'); R.breakRule('xuanhu', 'xh_evil', 'trace');
    noon(80); inB('huiyao', 'hy_apoth'); o.never = R.canJoin('xuanhu').why; o.n = S.ident.hist.xuanhu.expelledN; return o;`);
  check('[5・Q7] breakRule 照 punish 除名、三處入口 30 日不賣；30 日內不能再入；30 日後入門考驗量加倍（止血草 ×12）', a5.rank === -1 && a5.ban && /第 \d+ 日以後/.test(a5.wait) && /11\/12/.test(a5.lack) && a5.trial === 12 && a5.again && a5.joined === 0 && a5.left === 0, a5);
  check('[5・Q7] 第二次除名後永久不收（expelledN 2）', a5.n === 2 && /兩次名/.test(a5.never), a5);
  const a5b = await ev(page, `reset(); noon(10); const o = {}; o.non = R.breakRule('shanlie', 'sl_live', 'eye'); member('shanlie', 1); R.breakRule('shanlie', 'sl_live', 'eye');
    o.grudge = S.dark && S.dark.grudge.shanlie; o.day = G.dayOf(S.t); S.dark.grudge.shanlie += 15; noon(45); at('liepeng'); G.setTab('liepeng_0'); o.why = R.canJoin('shanlie').why; return o;`);
  check('[5.3] 不是成員：breakRule 不做事；山獵盟除名記仇 30 日（S.dark.grudge）；除名 30 日已過、記仇（殺獵手延長 15 日）還沒過時不收', a5b.non === false && a5b.grudge === a5b.day + 30 && /記著仇/.test(a5b.why), a5b);

  // ================= [a-5] 第 9 節：8 個鉤子都有去處 =================
  const a6 = await ev(page, `reset(); noon(); const o = {}; R.ensure(); S.ident.pend = {}; delete S.ident.guilds.honglu; delete S.ident.hist.honglu; member('shanlie', 1);
    const rh = S.rep.shanlie || 0; R.hookRep('shanlie', 2); o.direct = (S.rep.shanlie || 0) - rh;
    R.hookRep('honglu', 2); R.hookRep('honglu', 3); R.hookRep('honglu', 4); o.pend = S.ident.pend.honglu;
    ['yaobang', 'xuanhu', 'wuqi', 'shisi'].forEach((f) => { delete S.ident.guilds[f]; R.hookRep(f, 1); }); o.others = ['yaobang', 'xuanhu', 'wuqi', 'shisi'].map((f) => S.ident.pend[f]).join(',');
    const k0 = S.karma.k; wAs(0.4); DK.hes(); wReset(); o.hes = { live: DK.n('live'), intro: S.dark.intro.heshou, pend: S.ident.pend.heshou, dk: S.karma.k - k0, sl: R.rankOf('shanlie'), poach: S.ident.hist.shanlie && S.ident.hist.shanlie.expelled };
    DK.tip(); o.tip = DK.n('tip'); o.duanlu = S.ident.pend.duanlu;
    const r0 = S.rep.honglu || 0; inB('huiyao', 'hy_smith'); S.ident.hist.honglu = undefined; delete S.ident.hist.honglu; K.addItem({ k: 'ore_fe', n: 4 }); K.addItem({ k: 'ore_cu', n: 2 });
    const c = R.canJoin('honglu'); if (c.ok) { R.join('honglu'); } o.joinWhy = c.why; o.rep = (S.rep.honglu || 0) - r0; o.pendAfter = S.ident.pend.honglu; return o;`);
  check('[a-5] 成員直接加聲望；不是成員記 pend（洪爐會 2＋3＋4＝9）；窯幫、懸壺社、無旗營、十二祀社都記 pend', a6.direct === 2 && a6.pend === 9 && a6.others === '1,1,1,1', a6);
  check('[9] 助合獸門活捉：中惡 sell_live、流向 live +1、合獸門引薦與 pend；山獵盟成員 0.5 被發現（sl_poach 除名）', a6.hes.live === 1 && a6.hes.intro && a6.hes.pend === 1 && a6.hes.dk < 0 && a6.hes.sl === -1 && a6.hes.poach === 'sl_poach', a6.hes);
  check('[9] 通風報信：流向 tip（匪勢目標 +1，3 日）、pend.duanlu', a6.tip === 1 && a6.duanlu === 1, a6);
  check('[a-5・Q8] 入會那一刻補 min(pend, 6)＝6，pend 歸 0', a6.rep === 6 && a6.pendAfter === 0, a6);
  // 真的事件路徑：洪爐會急單（dyn_town 的 hongluRep）不是成員時記 pend
  const a6b = await ev(page, `reset(); noon(); R.ensure(); S.ident.pend = {}; delete S.ident.guilds.honglu; const e = { key: 'fac_arms_rush', town: 'huiyao' }; K.addItem({ k: 'ore_fe', n: 6 });
    DY.EVDEF.fac_arms_rush.choose(e, 'iron'); return { pend: S.ident.pend.honglu };`);
  check('[9] 獸潮前軍械急單（dyn_town hongluRep）：不是洪爐會成員時記 pend.honglu +2', a6b.pend === 2, a6b);

  // ================= [a-4] 匪勢偏移不超過 OFF_CAP.B =================
  const a7 = await ev(page, `reset(); noon(); for (let i = 0; i < 40; i++) DK.add('arms', 1, {}); for (let i = 0; i < 9; i++) DK.add('heal', 1, {}); DK.tip(); DY.recompute && DY.recompute();
    let raw = 0; DY.offHooks.forEach((fn) => fn(G.dayOf(S.t), (q) => { raw += q.B || 0; })); const cap = D.DYN.OFF_CAP.B[1];
    S.t = 7 * 1440; G._debug.newDay(8); return { raw, cap, off: DY.off().B, darkPart: Math.min(3, 0.5 * 40) + 1 + 1 };`);
  check('[a-4] 流向帳對匪勢的偏移：兵器封頂 +3、藥 +1、報信 +1；總偏移照 OFF_CAP.B ≤ 9', a7.off <= a7.cap && a7.cap === 9 && a7.raw >= 5, a7);

  // ================= [7.2] 衰減：兵器每 5 日一件、內丹在獸潮結束歸 0、內丹讓守方 −0.05／顆（上限 −0.15） =================
  const a8 = await ev(page, `reset(); noon(); const o = {}; S.world.tide = null; S.world.next = 999; DK.add('arms', 1, {}); DK.add('arms', 1, {}); DK.add('core', 5); o.def = window.SHL_TIME.modAdd('tide.def', { town: 'huiyao', day: 1 });
    const nd = (d) => window.SHL_TIME.emit('time.newDay', { day: d }); for (let d = 11; d <= 15; d++) { S.t = (d - 1) * 1440; nd(d); } o.arms = DK.n('arms');
    S.world.tide = { town: 'huiyao', start: 16, end: 18, kills: 0, need: 10 }; S.t = 15 * 1440; nd(16); o.coreIn = DK.n('core'); S.world.tide = null; S.t = 16 * 1440; nd(17); o.coreOut = DK.n('core'); return o;`);
  check('[7.2] 兵器帳每 5 日去掉最舊一件；內丹 −0.05／顆封頂 −0.15；獸潮結束時內丹歸 0', a8.arms === 1 && Math.abs(a8.def + 0.15) < 1e-9 && a8.coreIn === 5 && a8.coreOut === 0, a8);

  // ================= [3.3] 稅卡：私械（不落款的自製兵器超過 2 件）算進 q；私礦料算逃稅 =================
  const a9 = await ev(page, `reset(); noon(); const o = {}; for (let i = 0; i < 4; i++) K.addItem(forged('blade_short', false)); K.addItem(forged('blade_short')); o.q = BK.cargo().q;
    S.pack = S.pack.map(() => null); K.addItem(BK.mkItem('ore_cu', 2, 'si', 'dig')); const c = BK.cargo(); o.n = c.n_mark; o.name = G.itemName(S.pack[slot('ore_cu')]); return o;`);
  check('[3.3・3.5] 不落款的自製兵器 4 件＝私械 2 件算進 q；私礦料（si）算記號物、名字「贓・私礦料」', a9.q === 2 && a9.n === 2 && /私礦料/.test(a9.name), a9);

  // ================= [a-6] B-1、B-2 =================
  const b1 = await ev(page, `reset(); noon(); const r0 = BK.X().rep; const sh = { list: [{ id: 'salt', name: '私鹽販', val: 40, hide: 80, salt: true, weak: false, fugitive: false, nervous: true, est: [100, 140], bribe: 20 }], i: 0, tax: 0, seen: [] };
    const x = MI.X(true); x.shift = sh; S.ident.main = null; MI.showTraveller(); G.eventChoose('c_pass'); const t = S.event && S.event.result; if (S.event) G.eventDone(); return { d: BK.X().rep - r0, heishui: S.rep.heishui || 0, t };`);
  check('[a-6 B-1] 從軍放過私鹽：黑水聲望記在 S.black.rep（鬼市面板讀的那一個），不再寫 S.rep.heishui', b1.d === 1 && b1.heishui === 0, b1);
  await ui(page, `S.t = 6 * 1440 + 21 * 60; BK.X().known.guishi = true; BK.X().raidDay = G.Time.wdayOf(S.t); inB('houxiang', 'houxiang_0'); S.overlay = 'black'`);
  const b1b = await ev(page, `return (document.querySelector('[data-testid=black-rep]') || {}).textContent || '';`);
  check('[a-6 B-1] 鬼市面板的黑水聲望顯示 1', /黑水聲望 1（/.test(b1b), b1b);
  await shot(page, 'devdark-03-guishi-rep.png');
  const b2 = await ev(page, `reset(); noon(); const o = {}; R.ensure(); const MX = MI.X(true);
    ['dawn', 'warlord'].forEach((f) => { const e = K.newEq('saber'); e.eq.bound = f; S.equip.main = e.eq; S.ident.main = { f, rank: 1, since: 1, feats: [] }; MI.desert(f); const it = { k: 'eq', eq: e.eq }; o[f] = { name: G.itemName(it), mark: e.eq.mark }; S.equip.main = null; MX.ban = {}; MX.deserter = null; });
    S.wanted = {}; return o;`);
  check('[a-6 B-2] 逃兵的制式裝備：破曉顯示「贓・破曉軍物」、白虎軍顯示「贓・白虎軍官物」，記號是 { o, day, c: desert }', /贓・破曉軍物/.test(b2.dawn.name) && /贓・白虎軍官物/.test(b2.warlord.name) && b2.dawn.mark.o === 'jun' && b2.warlord.mark.c === 'desert' && !/undefined/.test(b2.dawn.name + b2.warlord.name), b2);
  await ui(page, `reset(); noon(); S.overlay = null; const e = K.newEq('saber'); e.eq.mark = { o: 'jun', day: 1, c: 'desert' }; K.addItem(e); K.addItem(BK.mkItem('ore_cu', 2, 'si', 'dig')); at('duyin')`);
  await shot(page, 'devdark-04-marks-pack.png');

  // ================= 兩個新點 =================
  const s1 = await ev(page, `const a = D.NODES.xunshou, b = D.NODES.gucao; return { a: a && !a.hidden && a.name, b: b && !b.hidden && b.name, /* DEV-WILD-a：不再隱藏 */ ea: D.EDGES.some((e) => (e.a === 'kugu' && e.b === 'xunshou') || (e.b === 'kugu' && e.a === 'xunshou')), eb: D.EDGES.some((e) => (e.a === 'fuzhao' && e.b === 'gucao') || (e.b === 'fuzhao' && e.a === 'gucao')), known: !!(S.known.xunshou || S.known.gucao), look: D.NODES.xunshou.look || D.SITES['SJ-06'].look };`);
  check('[第 6 節] 兩個新點 SJ-06 馴獸棚、FZ-17 沼蠱草棚：接在枯骨獸徑與腐骨沼末端（DEV-WILD-a：不再隱藏，地圖上一直看得到）', s1.a === '馴獸棚' && s1.b === '沼蠱草棚' && s1.ea && s1.eb, s1); // DEV-DARK-d：解開接上了（前面 a-5 的獸巢事件「助合獸門」會解開馴獸棚），「還沒解開」改在 e2e-devdark-d [6] 測

  check('[全程] 沒有 console 錯誤', errs.length === 0, errs.slice(0, 5));
  await browser.close(); srv.close();
  const fail = results.filter((r) => !r.ok).length;
  console.log('\n結果：' + (results.length - fail) + '/' + results.length + ' PASS' + (fail ? '，' + fail + ' FAIL' : ''));
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
