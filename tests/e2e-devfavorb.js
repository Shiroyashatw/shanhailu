/* 《山海錄》DEV-FAVOR-b 地方好感第二段 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devfavorb.js
 * 依據：docs/specs/SPEC-FAVOR.md 4.1 自己人／恩人那兩列、4.3 賒帳、4.4 通風報信、3.2 捐輸、2.4 招呼語、第 10 節 Q5；
 *       docs/plan/handoff-1130.md 第 7 節「賒帳在付款前就先給錢，買不成帳仍記著」（個人關係與地方好感共用 game.js buy 的同一處）。
 */
'use strict';
const { chromium } = require('playwright');
const { serve } = require('./lib-serve');

const SEED = 20261130;
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}

const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k, F = window.SHL_FAVOR, L = window.SHL_LAW, C = D.FAVOR, TM = G.Time, N = window.SHL_NPC; let S = G.state;'
  + 'const wd = () => TM.wdayOf(S.t); const day = () => K.dayOf(S.t);'
  + 'const T = (d, h) => { S.t = d * 1440 + h * 60; };'
  + 'const reset = () => { S.combat = null; S.event = null; S.overlay = null; S.loot = null; S.case = null; S.hp = G.maxHp(); S.food = 90; S.fat = 0; S.dead = false;'
  + '  S.wanted = {}; S.karma.k = 0; S.karma.tier = "normal"; S.silver = 300; delete S.favor; S.pack = S.pack.map(() => null); T(20, 10); };'
  + 'const at = (loc) => { S.combat = null; S.event = null; S.overlay = null; S.townTab = null; K.enterNode(loc); };'
  + 'const setF = (p, v) => { const f = F.F(); f.v[p] = v; f.last[p] = wd(); };'
  + 'const logs = () => S.log.map((x) => x.text); const mark = () => S.log.length; const since = (m) => S.log.slice(m).map((x) => x.text).join("｜");'
  + 'const phase = (to) => TM.emit("time.phase", { to, t: S.t });'
  + 'const buyRow = (k) => { const i = G.shopRows().findIndex((r) => r.it.k === k); G.selectShop(i); G.buy(); };'
  + 'const fill = () => { S.pack = S.pack.map(() => ({ k: "ore_xs", n: 99 })); };'
  + 'G._debug.calmWx(true); G._debug.forceWeather("clear");';
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const errs = [];
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }); require('./lib-bp').patch(page); // DEV-UI2-f：沒有 bp=flat 了，點建築裡的鈕之前先走到它所在的子頁
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0'); await page.waitForSelector('[data-testid=town]');

  // ================= 4.3 賒帳 =================
  const c1 = await ev(page, `reset(); at('huiyao'); G.setTab('hy_apoth'); const r = {};
    S.silver = 0; buyRow('pot_hp'); r.plain = { silver: S.silver, debt: !!(S.favor && S.favor.debt.huiyao), pots: G.countItem('pot_hp') };
    setF('huiyao', 45); S.silver = 3; const price = G.buyPrice(G.shopRows().find((x) => x.it.k === 'pot_hp')); buyRow('pot_hp');
    r.kin = { silver: S.silver, debt: S.favor.debt.huiyao && Object.assign({}, S.favor.debt.huiyao), pots: G.countItem('pot_hp'), price, due: day() + 10 };
    buyRow('pot_hp'); buyRow('pot_hp'); r.over = { n: S.favor.debt.huiyao.n, pots: G.countItem('pot_hp') };
    window.SHL_BP.go('place'); K.emit(); r.btn = (document.querySelector('[data-testid=favor-repay]') || {}).textContent || '';
    G.setTab(null); G.setTab('hy_market'); S.silver = 0; const m0 = mark(); buyRow('bread'); r.star = { n: S.favor.debt.huiyao.n, msg: since(m0) };
    return r;`);
  check('[4.3] 生面：銀兩不夠就是買不了，不記帳', c1.plain.silver === 0 && !c1.plain.debt && c1.plain.pots === 0, c1.plain);
  check('[4.3] 自己人：回春藥鋪錢不夠可以記帳（差多少記多少，10 日內還）；超過 20 兩就不給賒；天星分號不給賒', c1.kin.pots === 1 && c1.kin.silver === 0 && c1.kin.debt.n === c1.kin.price - 3 && c1.kin.debt.due === c1.kin.due && c1.over.n <= 20 && c1.over.pots < 4 && c1.star.n === c1.over.n && c1.star.msg.indexOf('銀兩不足') >= 0, c1);
  check('[4.3] 有帳時店裡多一顆「還帳 N 兩」', c1.btn === '還帳 ' + c1.over.n + ' 兩', c1.btn);

  const c2 = await ev(page, `reset(); at('huiyao'); setF('huiyao', 75); G.setTab('hy_smith'); S.silver = 0; const r = {};
    const row = G.shopRows().find((x) => x.it.k === 'eq'); r.price = G.buyPrice(row); G.selectShop(G.shopRows().indexOf(row)); G.buy(); r.grace = S.favor.debt.huiyao && S.favor.debt.huiyao.n;
    G.setTab(null); N.kill('np_baizhu', { cause: 'old', by: null }); r.afterKill = S.favor.debt.huiyao && S.favor.debt.huiyao.n;
    G.setTab('hy_inn'); S.silver = 1; G.service('soup'); r.inn = S.favor.debt.huiyao.n;
    S.silver = 100; const s0 = S.silver; F.uiAct('repay'); r.repaid = { paid: s0 - S.silver, debt: S.favor.debt.huiyao || null };
    return r;`);
  check('[4.3] 恩人：50 兩內可賒（石記鐵鋪買兵器）；掌櫃換人帳照樣在（Q7）；在同地另一家地方的店還清', c2.price <= 50 && c2.grace === c2.price && c2.afterKill === c2.grace && c2.repaid.paid === c2.grace && c2.repaid.debt === null, c2);

  const c3 = await ev(page, `reset(); at('huiyao'); setF('huiyao', 45); G.setTab('hy_apoth'); S.silver = 0; buyRow('pot_hp'); const n = S.favor.debt.huiyao.n, due = S.favor.debt.huiyao.due; const v0 = F.of('huiyao');
    const r = { n }; S.t = (due - 1) * 1440 + 6 * 60; phase('dawn'); r.onDue = !!S.favor.debt.huiyao;
    const m0 = mark(); S.t = due * 1440 + 6 * 60; phase('dawn'); r.late = { debt: !!S.favor.debt.huiyao, dv: Math.round((F.of('huiyao') - v0) * 10) / 10, msg: since(m0), wanted: Object.keys(S.wanted).length };
    return r;`);
  check('[4.3] 到期那天還不算逾期；過期沒還：好感 −10、帳一筆勾銷（UIC-T1 換句：「欠…的帳沒還，好感…」）、不轉成通緝', c3.onDue && !c3.late.debt && c3.late.dv === -10 && /欠.+的帳沒還，好感/.test(c3.late.msg) && c3.late.wanted === 0, c3);

  // 根因：買不成（行囊放不下）時不給錢、不記帳 — 兩種賒帳走同一處
  const c4 = await ev(page, `reset(); at('huiyao'); setF('huiyao', 45); G.setTab('hy_apoth'); fill(); S.silver = 0; const r = {};
    let calls = 0; const rc0 = N.relCredit; N.relCredit = (B, s) => { calls++; return rc0(B, s); };
    try { buyRow('pot_hp'); } finally { N.relCredit = rc0; }
    r.favor = { silver: S.silver, debt: !!S.favor.debt.huiyao, relCalls: calls };
    let given = 0; N.relCredit = (B, s) => { given++; S.silver += s; return true; };
    try { buyRow('pot_hp'); r.rel = { silver: S.silver, given }; S.pack = S.pack.map(() => null); buyRow('pot_hp'); r.relOk = { silver: S.silver, given, pots: G.countItem('pot_hp') }; } finally { N.relCredit = rc0; }
    return r;`);
  check('[根因] 行囊放不下：地方好感不記帳、不給錢；個人關係的 relCredit 根本不會被呼叫（買得成才問賒帳）', c4.favor.silver === 0 && !c4.favor.debt && c4.favor.relCalls === 0 && c4.rel.given === 0 && c4.rel.silver === 0, c4);
  check('[根因] 買得成時個人關係照舊先問（老交情優先），地方好感不重記', c4.relOk.given === 1 && c4.relOk.silver === 0 && c4.relOk.pots === 1, c4.relOk);

  // ================= 3.2 捐輸 =================
  const d1 = await ev(page, `reset(); at('huiyao'); G.setTab('hy_board'); window.SHL_BP.go('place'); K.emit(); const r = { btn: (document.querySelector('[data-testid=favor-donate]') || {}).textContent || '' };
    const t0 = S.world.towns.huiyao.T, s0 = S.silver; for (let i = 0; i < 3; i++) document.querySelector('[data-testid=favor-donate]').click();
    r.v = F.of('huiyao'); r.paid = s0 - S.silver; r.T = Math.round((S.world.towns.huiyao.T - t0) * 100) / 100;
    setF('huiyao', 0); S.favor.day.huiyao = { d: wd(), gain: 2.5 }; F.donate(); r.cap = F.of('huiyao');
    T(21, 10); F.donate(); r.next = F.of('huiyao');
    G.setTab(null); G.setTab('hy_apoth'); window.SHL_BP.go('place'); K.emit(); r.apothBtn = !!document.querySelector('[data-testid=favor-donate]');
    G.setTab(null); at('duyin'); G.setTab('dy_tower'); F.donate(); r.duyin = F.of('duyin');
    S.silver = 5; const m0 = mark(); F.donate(); r.poor = since(m0); return r;`);
  check('[捐輸] 鎮衙有「捐輸 10 兩」；捐 3 次 30 兩進灰窯財庫，好感只 +2（每日從捐輸來的最多 +2）', d1.btn === '捐輸 10 兩' && d1.paid === 30 && d1.T === 30 && d1.v === 2, d1);
  check('[捐輸] 照每日上限 3（當日已加 2.5 → 只再加 0.5）；隔天重算；關樓也收（渡陰）；別的店沒有；錢不夠不收', d1.cap === 0.5 && d1.next === 1.5 && !d1.apothBtn && d1.duyin === 1 && d1.poor.indexOf('銀兩不足') >= 0, d1);

  // ================= 4.4 通風報信 =================
  const t1 = await ev(page, `reset(); at('huiyao'); setF('huiyao', 45); const r = {}; L.addW('wang', 'steal', { dw: 12 }); Object.assign(S.wanted.wang, { w: 55, tier: 3 }); r.tier = S.wanted.wang.tier;
    T(20, 20); let m0 = mark(); phase('night'); r.hit = since(m0);
    T(21, 20); m0 = mark(); phase('night'); r.gap = since(m0);
    T(23, 20); m0 = mark(); phase('night'); r.again = since(m0);
    setF('huiyao', 30); T(30, 20); m0 = mark(); phase('night'); r.known = since(m0);
    setF('huiyao', 45); S.wanted.wang.w = 30; S.wanted.wang.tier = 2; T(40, 20); m0 = mark(); phase('night'); r.t2 = since(m0);
    S.wanted.wang.w = 60; S.wanted.wang.tier = 3; at('duyin'); T(50, 20); m0 = mark(); phase('night'); r.away = since(m0);
    return r;`);
  const TIP = '有人悄悄跟你說，明天有人要來找你。';
  check('[4.4] 自己人的地方、通緝到第 3 檔（獵人會來）：20:00 有人報信；3 日內不重複', t1.tier >= 3 && t1.hit.indexOf(TIP) >= 0 && t1.gap.indexOf(TIP) < 0 && t1.again.indexOf(TIP) >= 0, t1);
  check('[4.4] 熟面不報、第 2 檔不報、人不在那裡不報', t1.known.indexOf(TIP) < 0 && t1.t2.indexOf(TIP) < 0 && t1.away.indexOf(TIP) < 0, t1);

  // ================= 恩人送吃 =================
  const g1 = await ev(page, `reset(); at('huiyao'); setF('huiyao', 75); const r = {};
    T(20, 5); phase('dawn'); r.d0 = G.countItem('bread'); T(21, 5); phase('dawn'); r.d1 = G.countItem('bread');
    T(27, 5); phase('dawn'); r.d7 = G.countItem('bread'); setF('huiyao', 0); setF('duyin', 75); T(40, 5); phase('dawn'); r.away = G.countItem('bread');
    at('duyin'); setF('duyin', 45); T(41, 5); phase('dawn'); r.kin = G.countItem('bread'); return r;`);
  check('[恩人] 人在恩人的地方：清晨塞一包吃的（乾餅 ×2）；7 日一次；人不在不送；自己人不送', g1.d0 === 2 && g1.d1 === 2 && g1.d7 === 4 && g1.away === 4 && g1.kin === 4, g1);

  // ================= 恩人的聚落：免費借宿、收留通緝第 2 檔（Q5） =================
  const l1 = await ev(page, `reset(); S.known.gd12 = true; at('gd12'); const r = {}; r.jur = L.jurAt('gd12');
    L.addW('wang', 'steal', { dw: 12 }); Object.assign(S.wanted.wang, { w: 25, tier: 2 }); r.tier = S.wanted.wang.tier; r.plainRefuse = !!L.refuse('gd12_1');
    setF('gd12', 75); r.graceRefuse = L.refuse('gd12_1'); r.innRefuse = !!L.refuse('hy_inn');
    G.setTab('gd12_1'); r.cost0 = G.innCost().lodge; const s0 = S.silver; G.service('lodge'); r.paid0 = s0 - S.silver; r.slept = S.t > 20 * 1440 + 600;
    G.setTab('gd12_1'); r.cost1 = G.innCost().lodge; S.t += 3 * 1440; r.cost3 = G.innCost().lodge;
    setF('gd12', 45); r.kin = G.innCost().lodge; G.setTab(null);
    S.wanted.wang.w = 60; S.wanted.wang.tier = 3; setF('gd12', 75); r.t3 = !!L.refuse('gd12_1');
    S.wanted = {}; S.karma.k = -150; S.karma.tier = 'xiong'; r.xiong = !!L.refuse('gd12_1'); return r;`);
  check('[Q5] 窯工棚戶（王法管轄）通緝第 2 檔：生面不收；恩人收留；灰窯客棧照舊不收', l1.jur === 'wang' && l1.tier === 2 && l1.plainRefuse && l1.graceRefuse === null && l1.innRefuse, l1);
  check('[Q5] 第 3 檔、兇名照舊不收（不拆 FIX-SURV 的難度閥）', l1.t3 && l1.xiong, l1);
  check('[恩人] 聚落借宿每 3 日免費一晚：當晚 0 兩、隔天照價（恩人 −1 兩 → 4）、3 日後又免費；自己人照價', l1.cost0 === 0 && l1.paid0 === 0 && l1.slept && l1.cost1 === 4 && l1.cost3 === 0 && l1.kin === 4, l1);

  // ================= 2.4 招呼語 =================
  const h1 = await ev(page, `reset(); at('huiyao'); const L0 = window.SHL_LORE.NPC.np_liu, r = {};
    const say = () => { G.setTab(null); G.setTab('hy_inn'); return S.say.text; };
    r.plain = say(); setF('huiyao', 75); r.grace = say(); setF('huiyao', 45); r.kin = say(); setF('huiyao', -60); r.hate = say();
    r.ok = { plain: L0.greet.includes(r.plain), grace: r.grace === L0.greetFav.grace, kin: r.kin === L0.greetFav.known, hate: r.hate === L0.greetFav.cold };
    r.market = (setF('huiyao', 75), G.setTab(null), G.setTab('hy_market'), window.SHL_LORE.NPC.np_qian.greet.includes(S.say.text)); return r;`);
  check('[2.4] 店主招呼語依檔換一句（恩人、自己人→熟面那句、仇視→冷淡那句）；生面與沒寫 greetFav 的用原本那句', Object.values(h1.ok).every(Boolean) && h1.market, h1);

  check('[全程] 沒有 console 錯誤', errs.length === 0, errs.slice(0, 5));
  await browser.close(); srv.close();
  const fails = results.filter((r) => !r.ok).length;
  console.log('\n結果：' + (results.length - fails) + '/' + results.length + ' PASS' + (fails ? '，' + fails + ' FAIL' : ''));
  process.exit(fails ? 1 : 0);
})();
