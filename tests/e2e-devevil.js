/* 《山海錄》DEV-EVIL-a 邪派共用框架 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devevil.js
 * 依據：docs/specs/SPEC-EVIL.md v0.2 第 15 節屬於 a 的 1–9、16、23、24，以及第 4 節（門路、投名狀、佔槽、互斥、記號、認出、身分已曝、脫離、撈人、墓誌銘）、10.1 勢頭。
 * 三派在 D.ROUTES 只有最小資料（內容在 DEV-EVIL-QQ／HS／DEV-14）；本包的世界擲骰（標籤 evil:）用「把 K.wrnd 換成固定值」擲出，測完換回。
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

const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k, R = window.SHL_ROUTE, L = window.SHL_LAW, E = window.SHL_EVIL, N = window.SHL_NPC; let S = G.state;'
  + 'window.__W0 = window.__W0 || K.wrnd; const wAs = (v) => { K.wrnd = (tag, d, i) => (/^evil:/.test(tag) ? v : window.__W0(tag, d, i)); }; const wReset = () => { K.wrnd = window.__W0; };'
  + 'const logs = (n0) => S.log.slice(n0).map((l) => l.text).join("｜");'
  + 'const reset = () => { wReset(); S.combat = null; S.event = null; S.overlay = null; S.case = null; S.hp = G.maxHp(); S.food = 80; S.fat = 0; S.dead = false;'
  + '  S.wanted = {}; S.hostility = {}; S.karma.k = 0; S.karma.tier = "normal"; S.black = null; S.evil = undefined; S.sects = undefined; S.renlu = undefined; S.ident = undefined; S.jobs = []; S.silver = 600; S.rep.dawn = 0; S.rep.crow = 0; S.pack = S.pack.map(() => null); };'
  + 'const at = (loc) => { S.combat = null; S.event = null; S.overlay = null; S.townTab = null; K.enterNode(loc); };'
  + 'const inB = (loc, bid) => { at(loc); G.setTab(bid); return S.townTab === bid; };'
  + 'const noon = (d) => { S.t = (d || 6) * 1440 + 11 * 60; };'
  + 'const qqOuter = () => { inB("luzhang", "luzhang_0"); S.black = null; BKX().stats.stall = 1; E.scan(); E.takeOath("qiongqi"); L.act("rob", { seen: false }); R.join("qiongqi"); };'
  + 'const BKX = () => window.SHL_BLACK.X();'
  + 'G._debug.calmWx(true); G._debug.forceWeather("clear");';
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const errs = [];
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0'); await page.waitForSelector('[data-testid=town]');

  // ================= [15-1] 沒碰邪派：沒有 S.evil、沒有 S.sects、勢頭不建；資料與新行為、新罪名都在 =================
  const a1 = await ev(page, `for (let d = 2; d <= 6; d++) { S.t = (d - 1) * 1440; G._debug.newDay(d); }
    const ev = ['qiongqi', 'heishui', 'jiuyou'].every((f) => D.ROUTES[f].evil && D.ROUTES[f].slot === 'main' && D.ROUTES[f].leave.rejoin === 'never');
    return { evil: S.evil === undefined, sects: S.sects === undefined, power: !(S.world.evil), ev, extort: D.LAW.DEEDS.extort.cls === 'evil' && D.LAW.DEEDS.extort.base === 2, kin: D.LAW.CHARGES.bandit_kin.wang === 8 && D.LAW.CHARGES.bandit_kin.jun === 0, name: D.LAW_STR.charge.bandit_kin, touched: L.renluTouched(), hunts: E.hunts().map((h) => h.key).join(',') };`);
  check('[15-1] 沒碰邪派：S.evil、S.sects、S.world.evil 都不建；三派是 main 槽、rejoin never；extort 輕惡 2、通匪 王法 +8', a1.evil && a1.sects && a1.power && a1.ev && a1.extort && a1.kin && a1.name === '通匪' && !a1.touched, a1);
  check('[4.8] 追殺表三列（窮奇寨、黑水沿用 black、九幽殿）', a1.hunts === 'qiongqi,black,jiuyou', a1.hunts);

  // ================= [15-2] 門路 =================
  const a2 = await ev(page, `reset(); noon(); inB('luzhang', 'luzhang_0'); const o = {}; o.c0 = R.canJoin('qiongqi'); o.lbl = R.gateConds('qiongqi', 0).map((c) => c.txt).join('／');
    const n0 = S.log.length; BKX().stats.stall = 1; G.setTab(null); G.setTab('luzhang_0'); o.known = E.known('qiongqi'); o.log = logs(n0); o.c1 = R.canJoin('qiongqi'); return o;`);
  check('[15-2] 門路沒達成：不可加入並說明（沒有門路）；條件列出門路的種類', !a2.c0.ok && /沒有門路/.test(a2.c0.why) && /黑攤成交/.test(a2.lbl), a2);
  check('[15-2] 在黑攤成交過 → 進門時記下門路、日誌一行；接著卡在投名狀', a2.known && /多看你一眼/.test(a2.log) && !a2.c1.ok && /投名狀/.test(a2.c1.why), a2);
  await page.evaluate(() => { window.SHL._k.S.overlay = null; window.SHL_ROUTE.open('qiongqi'); });
  await page.click('[data-testid=evil-oath-qiongqi]');
  const a2b = await ev(page, `return { oath: S.evil.oath, txt: (document.querySelector('[data-testid=evil-oath]') || {}).textContent || '' };`);
  check('[4.3] 入口畫面的「立投名狀」鈕：立下後顯示要做的事、期限與還差什麼', a2b.oath && a2b.oath.f === 'qiongqi' && /劫道 0\/1/.test(a2b.txt) && /交銀 15 兩或帶記號的貨 3 件/.test(a2b.txt), a2b);

  // ================= [15-3] 投名狀：做到指定惡事＋交物；逾期作廢可再接；不會是販人 =================
  const a3 = await ev(page, `const o = {}; L.act('rob', { seen: false }); o.c = R.canJoin('qiongqi'); const s0 = S.silver; R.join('qiongqi');
    o.rank = R.rankOf('qiongqi'); o.paid = s0 - S.silver; o.sects = Object.assign({}, S.sects); o.oath = S.evil.oath; o.mark = S.evil.mark; return o;`);
  check('[15-3] 劫一趟（rob ×1）＋交銀 15 兩 → 成為嘍囉（外圍）；投名狀清掉；外圍不給寨旗', a3.c.ok && a3.rank === 0 && a3.paid === 15 && a3.oath === null && a3.mark === null, a3);
  check('[15-6] 入夥時 S.sects.qiqi = outer', a3.sects.qiqi === 'outer', a3.sects);
  const a3b = await ev(page, `reset(); noon(); const o = {}; S.karma.k = -60; S.karma.tier = 'bad'; inB('houxiang', 'houxiang_1'); o.known = E.known('jiuyou'); o.alt = E.takeOath('jiuyou', true);
    o.what = E.oathLack('jiuyou', S.evil.oath); const n0 = S.log.length; for (let d = 7; d <= 11; d++) { S.t = (d - 1) * 1440; G.Time.emit('time.newDay', { day: d }); } o.lapsed = S.evil.oath === null && /作廢/.test(logs(n0));
    noon(11); inB('houxiang', 'houxiang_1'); o.again = E.takeOath('jiuyou'); o.what2 = E.oathLack('jiuyou', S.evil.oath);
    o.human = Object.keys(D.ROUTES).filter((f) => D.ROUTES[f].evil).every((f) => { const t = D.ROUTES[f].gates[0].trial; return t.kind === 'oath' && Object.keys(t.do || {}).concat(Object.keys((t.alt && t.alt.do) || {})).every((d) => !/renlu|traffic|kidnap/.test(d)); }); return o;`);
  check('[15-3] 九幽殿：惡名的人到後巷門房自己開口（門路）；兩種投名狀擇一（重的：殺手單＝殺良 ×1）', a3b.known && a3b.alt && /殺良 0\/1/.test(a3b.what), a3b);
  check('[15-3] 逾期作廢（日誌一行）、可以再接（輕的：遺屬軍牌 2 塊）；三派的投名狀都沒有販人', a3b.lapsed && a3b.again && /遺屬記號的軍牌 2/.test(a3b.what2) && a3b.human, a3b);

  // ================= [15-4] 升正式佔正式身分槽；記號 =================
  const a4 = await ev(page, `reset(); noon(); qqOuter(); const o = {}; S.rep.qiongqi = 12; R.tally('qq:top', 1); o.up = R.canRankUp('qiongqi'); R.rankUp('qiongqi');
    o.main = S.ident.main && S.ident.main.f; o.sects = S.sects.qiqi; o.mark = Object.assign({}, S.evil.mark);
    R.ensure(); S.ident.outer.warlord = { rank: 0, since: 1, feats: [] }; S.rep.warlord = 99; R.tally('mil:order:warlord', 1); inB('duyin', 'dy_tower'); o.slot = R.canRankUp('warlord'); delete S.ident.outer.warlord; return o;`);
  check('[15-4] 升小頭目（正式）佔正式身分槽；S.sects.qiqi = formal；拿到寨旗（帶著的、亮著）', a4.up.ok && a4.main === 'qiongqi' && a4.sects === 'formal' && a4.mark.id === 'zhaiqi' && a4.mark.kind === 'token' && a4.mark.shown, a4);
  check('[15-4] 已是窮奇寨正式：白虎軍升兵被拒，文字說明原因', !a4.slot.ok && /窮奇寨/.test(a4.slot.why), a4.slot);

  // ================= [15-5] 互斥雙向、外圍就擋；黑水不收碰過人口的人 =================
  const a5 = await ev(page, `reset(); noon(); qqOuter(); const o = {}; inB('duyin', 'dy_board'); o.dawn = R.canJoin('dawn');
    reset(); noon(); R.ensure(); S.ident.outer.dawn = { rank: 0, since: 1, feats: [] }; inB('luzhang', 'luzhang_0'); BKX().stats.stall = 1; E.scan(); o.qq = R.canJoin('qiongqi');
    reset(); noon(); const b = BKX(); b.known.guishi = true; b.rep = 5; S.renlu = { tier: 0, sold: 1 }; S.t = 6 * 1440 + 21 * 60; b.raidDay = G.Time.wdayOf(S.t); inB('houxiang', 'houxiang_0'); o.hsKnown = E.known('heishui'); o.hs = R.canJoin('heishui'); o.touched = L.renluTouched(); o.bkTier = window.SHL_BLACK.tierOf(); return o;`);
  check('[15-5] 互斥雙向、外圍就擋：窮奇寨嘍囉不能入破曉；破曉協勇不能入窮奇寨', !a5.dawn.ok && /窮奇寨/.test(a5.dawn.why) && !a5.qq.ok && /破曉/.test(a5.qq.why), a5);
  check('[6.5] renluTouched（賣過散人 sold ≥1 也算）：黑水不收、黑水聲望檔位歸 0', a5.hsKnown && !a5.hs.ok && /碰過人口/.test(a5.hs.why) && a5.touched && a5.bkTier === 0, a5);

  // ================= [15-7] 寨旗進城、收起、盤查搜出；契印進城、正派門口 =================
  const a7 = await ev(page, `reset(); noon(); qqOuter(); S.rep.qiongqi = 12; R.tally('qq:top', 1); R.rankUp('qiongqi'); const o = {};
    wAs(0); at('huiyao'); o.w1 = S.wanted.wang && S.wanted.wang.w; o.ch = S.wanted.wang && S.wanted.wang.charges.map((c) => c.id).join(); o.outed = E.X().outed.qiongqi !== undefined;
    at('chakou'); at('huiyao'); o.w2 = S.wanted.wang.w;
    S.wanted = {}; noon(7); E.toggleMark(); at('huiyao'); o.hidden = !S.wanted.wang || !S.wanted.wang.w;
    L.openCheck('huiyao', 'wang', [], { then: 'enter' }); G.eventChoose('c_accept'); if (S.event) G.eventDone(); o.search = S.wanted.wang && S.wanted.wang.charges.some((c) => c.id === 'bandit_kin');
    wReset(); return o;`);
  check('[15-7] 寨旗亮著進灰窯：每日首次判定，中則王法通匪 +8、身分已曝；同一天再進不再判', a7.w1 === 8 && a7.ch === 'bandit_kin' && a7.outed && a7.w2 === 8, a7);
  check('[15-7] 寨旗收起：進城不判；盤查搜行囊時搜得出（通匪）', a7.hidden && a7.search, a7);
  const a7b = await ev(page, `reset(); noon(); const o = {}; S.karma.k = -400; S.karma.tier = 'xiong'; inB('houxiang', 'houxiang_1'); E.takeOath('jiuyou', true); L.act('kill_innocent', { seen: false }); R.join('jiuyou');
    S.rep.jiuyou = 12; R.tally('jy:hit', 1); R.rankUp('jiuyou'); o.mark = S.evil.mark && S.evil.mark.kind; o.sects = S.sects.jiuyou; o.toggle = E.toggleMark();
    S.wanted = {}; wAs(0); at('poxiao'); o.jun = S.wanted.jun && S.wanted.jun.w; o.charge = S.wanted.jun && S.wanted.jun.charges[0].id; wReset();
    S.wanted = {}; S.karma.k = 0; S.karma.tier = 'normal'; S.event = null; at('poxiao'); const n0 = S.log.length; G.setTab('px_drill'); o.drill = S.townTab; o.why = logs(n0);
    at('huiyao'); G.setTab('hy_apoth'); o.apoth = S.townTab; G.setTab('hy_inn'); o.inn = S.townTab; return o;`);
  check('[15-7] 契印（身上的，收不起來）：進破曉營每日首次判定，中則軍規通邪 +10', a7b.mark === 'body' && a7b.sects === 'formal' && !a7b.toggle && a7b.jun === 10 && a7b.charge === 'consort', a7b);
  check('[15-7] 正派的門口：破曉營校場、懸壺社藥鋪不讓進並寫原因；客棧照常', a7b.drill !== 'px_drill' && /契印/.test(a7b.why) && a7b.apoth !== 'hy_apoth' && a7b.inn === 'hy_inn', a7b);
  const a7c = await ev(page, `reset(); noon(); const o = {}; S.karma.k = -400; S.karma.tier = 'xiong'; inB('houxiang', 'houxiang_1'); E.takeOath('jiuyou', true); L.act('kill_innocent', { seen: false }); R.join('jiuyou');
    S.rep.jiuyou = 12; R.tally('jy:hit', 1); R.rankUp('jiuyou'); S.wanted = {}; S.karma.k = 0; S.karma.tier = 'normal'; S.event = null; E.X().outed.jiuyou = K.dayOf(S.t);
    R.leave('jiuyou'); o.left = S.evil.mark && S.evil.mark.kind; at('poxiao'); S.event = null; G.setTab('px_drill'); o.before = S.townTab;
    at('duyin'); G.setTab('dy_board'); o.ok = E.confess('jiuyou'); o.mark = S.evil.mark; S.wanted = {}; wAs(0); S.evil.gateDay = {}; at('poxiao'); o.jun = S.wanted.jun ? S.wanted.jun.w : 0; wReset();
    S.event = null; at('poxiao'); G.setTab('px_drill'); o.drill = S.townTab; return o;`);
  check('[FIX9 九 7] 契印：脫離後沒交帳照舊（還在身上、正派不讓進）；交帳之後才消：進城不再判通邪、正派不再拒', a7c.left === 'body' && a7c.before !== 'px_drill' && a7c.ok && a7c.mark === null && a7c.jun === 0 && a7c.drill === 'px_drill', a7c);

  // ================= [15-8・16] 勒索、名單、目擊者 =================
  // 前面幾段把時間來回撥，灰窯的潛在人口會被補空；這一段換一頁乾淨的開局
  await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0'); await page.waitForSelector('[data-testid=town]');
  const a8 = await ev(page, `reset(); noon(); qqOuter(); const o = {}; at('huiyao'); 
    const list = E.targets('extort', 'huiyao', 4); o.n = list.length; o.scan = window.SHL_NPC.scanList('extort', () => E.targets('extort', 'huiyao', 4), 3);
    const P = N._t.people(); o.adult = list.every((pid) => N.ageOf(P[pid]) >= 18 && !P[pid].seat);
    const kid = Object.keys(P).map(Number).find((id) => N.ageOf(P[id]) < 18); o.kid = kid === undefined ? 'none' : E.extort(kid, { f: 'qiongqi', seen: true });
    const pid = list[0], k0 = S.karma.k; const r = E.extort(pid, { f: 'qiongqi', seen: true }); o.dk = S.karma.k - k0; o.wit = S.evil.witness.map((w) => w.pid === pid && w.f).join();
    if (!N._t.people()[pid]) return o; const home = N._t.people()[pid].town; S.wanted = {}; noon(8); wAs(0); at('chakou'); at(home); o.w = S.wanted.wang && S.wanted.wang.w;
    S.wanted = { wang: { w: 10, tier: 1, tierT: 0, felony: false, charges: [], lastT: 0, hideT: 0 } }; noon(9); at('chakou'); at(home); o.check = S.event && S.event.law; S.event = null; wReset();
    for (let d = 10; d <= 70; d++) { S.t = (d - 1) * 1440; G.Time.emit('time.newDay', { day: d }); } o.forgot = S.evil.witness.length === 0; return o;`);
  check('[16] 勒索的名單：活著、沒職位、18 歲以上（過 SHL_NPC.pickable）；scanList 沒有孩童與 16–17 歲；對未成年 extort 回 null', a8.n > 0 && a8.adult && a8.scan.ok && (a8.kid === 'none' || a8.kid === null), a8);
  check('[4.4] extort：輕惡 −2（受害者在場）；被勒索的人記成目擊者', a8.dk === -2 && a8.wit === 'qiongqi', a8);
  check('[15-8] 目擊者在他的鎮告發：沒通緝 → 王法 +5；有通緝 → 當場盤查；60 日後忘記', a8.w === 5 && a8.check === 'check' && a8.forgot, a8);

  // ================= [15-9] 脫離：rejoin never、追殺值、殺手、死因；賠錢了結 =================
  const a9 = await ev(page, `reset(); noon(); qqOuter(); S.rep.qiongqi = 12; R.tally('qq:top', 1); R.rankUp('qiongqi'); const o = {};
    at('huiyao'); R.leave('qiongqi'); o.h = S.hostility.qiongqi; o.mark = S.evil.mark; o.sects = S.sects.qiqi === undefined; o.label = R.mainLabel(); o.resc = L.evilRescueOk('e_qiqi', S.sects.qiqi, false);
    inB('luzhang', 'luzhang_0'); o.again = R.canJoin('qiongqi'); o.oath = E.canOath('qiongqi');
    const p = { hours: 3, edges: [{ a: 'huiyao', b: 'chakou' }, { a: 'chakou', b: 'heitan' }] }; at('huiyao'); wAs(0.5); o.p = E.hunts()[0].p; o.hit = L.travelHook('huiyao', 'heitan', p); o.foes = S.event && S.event.foes;
    S.event = null; S.rep.dawn = 10; o.cover = E.hunts()[0].p[1]; wAs(0.3); o.miss = L.travelHook('huiyao', 'heitan', p); S.event = null; wReset(); S.rep.dawn = 0;
    K.startCombat(['qq_hunter'], { type: 'law', kind: 'assassin', node: 'heitan', then: 'heitan' }); o.cause = L.deathCause('戰死'); S.combat = null;
    inB('luzhang', 'luzhang_0'); S.silver = 1000; o.pay = E.payHunt('qiongqi'); o.left = S.silver; o.h2 = S.hostility.qiongqi; return o;`);
  check('[15-9] 在入口以外脫離：追殺值 40 + 寨旗沒交回 10 = 50；寨旗收走；S.sects 刪鍵、e_qiqi 不再撈；身分欄寫「曾屬窮奇寨」', a9.h === 50 && a9.mark === null && a9.sects && a9.label === '曾屬窮奇寨' && !a9.resc, a9);
  check('[15-9] rejoin never：不能再入、也不能再立投名狀', !a9.again.ok && !a9.oath, a9.again);
  check('[15-9] 追殺 ≥30：野徑每段 0.25，兩段 1−0.75² ＝ 0.4375 → 擲 0.5 不中、檔位 ≥30 照表', JSON.stringify(a9.p) === '[0.25,0.4]' && a9.hit === false, a9);
  check('[4.8] 被正派保（破曉聲望 10）遭遇率 ×0.5；寨裡的追兵用 qq_hunter；死因「餵怪」', a9.cover === 0.2 && a9.miss === false && a9.cause === '餵怪', a9);
  check('[4.8] 在入口賠錢 8·H ＝ 400 兩了結，追殺值歸 0', a9.pay && a9.left === 600 && a9.h2 === 0, a9);
  const a9b = await ev(page, `reset(); noon(); const o = {}; S.hostility.qiongqi = 30; const p = { hours: 3, edges: [{ a: 'huiyao', b: 'chakou' }, { a: 'chakou', b: 'heitan' }] }; at('huiyao'); wAs(0.4);
    o.hit = L.travelHook('huiyao', 'heitan', p); o.foes = S.event && S.event.foes; o.title = S.event && S.event.dyn.title; S.event = null; wReset();
    S.hostility = { jiuyou: 60 }; wAs(0.5); o.jy = L.travelHook('huiyao', 'heitan', p); o.jyFoes = S.event && S.event.foes; S.event = null; wReset(); return o;`);
  check('[4.8] 追殺事件：窮奇寨（擲 0.4 < 0.4375）出「寨裡的追兵」；九幽殿 ≥60 出城日夜 0.55、兩名契債人', a9b.hit && a9b.foes.join() === 'qq_hunter' && a9b.title === '寨裡的追兵' && a9b.jy && a9b.jyFoes.join() === 'jy_hunter,jy_hunter', a9b);

  // ================= 同夥被抓、交帳 =================
  const a10 = await ev(page, `reset(); noon(); qqOuter(); const o = {}; at('huiyao'); wAs(0); L.act('clear_camp', { seen: true }); wReset(); o.outed = E.X().outed.qiongqi !== undefined; o.w = S.wanted.wang && S.wanted.wang.w;
    R.leave('qiongqi'); at('duyin'); G.setTab('dy_board'); o.btn = !!document.querySelector('[data-testid=evil-confess-qiongqi]') || E.bldBtn(S, D.BUILDINGS.dy_board).includes('evil-confess-qiongqi');
    at('poxiao'); G.setTab('px_drill'); o.before = S.townTab; at('duyin'); G.setTab('dy_board'); o.ok = E.confess('qiongqi'); o.after = E.X().outed.qiongqi === undefined; at('poxiao'); G.setTab('px_drill'); o.drill = S.townTab; return o;`);
  check('[4.7.2④] 斷路幫據點被端（clear_camp）：成員 0.3 機率被供出 → 身分已曝、王法嫌疑 +8', a10.outed && a10.w === 8, a10);
  check('[4.8] 身分已曝的人進不了破曉營；脫離後在破曉募兵處交帳，正派不再當他是成員', a10.btn && a10.before !== 'px_drill' && a10.ok && a10.after && a10.drill === 'px_drill', a10);

  // ================= [15-23] 勢頭 =================
  const a23 = await ev(page, `reset(); noon(); const o = {}; S.world.evil = undefined; S.influence = {}; o.p0 = E.power('heishui'); o.qq = E.power('qiongqi') === S.world.region.B; o.i0 = S.influence.black || 0;
    E.addPower('heishui', 30); o.i1 = S.influence.black; S.t = 20 * 1440; G.Time.emit('time.newDay', { day: 21 }); o.p1 = E.power('heishui'); o.i2 = S.influence.black;
    L.act('expose_hs', { seen: true }); o.p2 = E.power('heishui'); S.world.evil = undefined; S.influence = {}; S.hostility = {}; return o;`);
  check('[15-23] 黑水勢頭起手 50、influence.black 起手 0；推到 80 → influence 60；每日往 50 靠 1；揭發鬼市 −10；窮奇寨勢頭就是匪勢 B', a23.p0 === 50 && a23.i0 === 0 && a23.i1 === 60 && a23.p1 === 79 && a23.i2 === 58 && a23.p2 === 69 && a23.qq, a23);

  // ================= [15-24] 墓誌銘兩行、碰過人口沒有墓 =================
  const a24 = await ev(page, `reset(); noon(); at('huiyao'); S.renlu = { tier: 0, sold: 2, rescued: 1 }; G._debug.die('測試'); K.commit(); return { grave: S.dead.epitaph.grave, sold: (document.querySelector('[data-testid=epitaph-renluSold]') || {}).textContent, res: (document.querySelector('[data-testid=epitaph-rescued]') || {}).textContent };`);
  check('[15-24] 墓誌銘：「經他手賣出的，有 2 人。」「經他手救回的，有 1 人。」；賣過散人的人沒有墓', a24.grave === false && /賣出的，有 2 人/.test(a24.sold) && /救回的，有 1 人/.test(a24.res), a24);

  // ================= [合併] DEV-HAND 的搶、綁接上目擊者（4.7 ③） =================
  const aH = await ev(page, `reset(); noon(); const o = {}; G.Time.emit('npc.rob', { pid: 1, seen: true }); o.out = !S.evil || S.evil.witness.length === 0;
    qqOuter(); G.Time.emit('npc.rob', { pid: 1, seen: false }); o.unseen = S.evil.witness.length; G.Time.emit('npc.rob', { pid: 1, seen: true }); G.Time.emit('npc.kidnap', { pid: 2, knew: true }); G.Time.emit('npc.kidnap', { pid: 3, ransom: true });
    o.wit = S.evil.witness.map((w) => w.pid + w.f).join(); return o;`);
  check('[合併] 人在派裡時，被搶而看見你、被綁而認得你的人記成目擊者；不在派裡、沒看見、只是親屬知道的不記', aH.out && aH.unseen === 0 && aH.wit === '1qiongqi,2qiongqi', aH);

  check('[全程] 沒有 console 錯誤', errs.length === 0, errs.slice(0, 5));
  await browser.close(); srv.close();
  const fail = results.filter((r) => !r.ok).length;
  console.log('\n結果：' + (results.length - fail) + '/' + results.length + ' PASS' + (fail ? '，' + fail + ' FAIL' : ''));
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
