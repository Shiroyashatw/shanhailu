/* 《山海錄》DEV-EVIL-HS 黑水盟 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devevilhs.js
 * 依據：docs/specs/SPEC-EVIL.md v0.2 第 3 節（硬性寫法）、5.2（投名狀、三階、差事、水票、好處、代價）、9.7（替人還帳；揭發鬼市、白虎軍緝私）、10.1 黑水勢頭、15-11、15-16、15-23；
 *       SPEC-GUIDE 4.6（門路登記）；SPEC-ART2 第 3 節（本包不加地點）。
 * 本包的世界擲骰（標籤 hs:）用「把 K.wrnd 換成固定值」擲出，測完換回。
 */
'use strict';
const { chromium } = require('playwright');
const { serve } = require('./lib-serve');

const SEED = 20261201;
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}

const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k, R = window.SHL_ROUTE, L = window.SHL_LAW, E = window.SHL_EVIL, HS = window.SHL_EVIL_HS, N = window.SHL_NPC, BK = window.SHL_BLACK, TM = window.SHL_TIME; let S = G.state;'
  + 'window.__W0 = window.__W0 || K.wrnd; const wAs = (v, re) => { K.wrnd = (tag, d, i) => ((re || /^hs:/).test(tag) ? v : window.__W0(tag, d, i)); }; const wReset = () => { K.wrnd = window.__W0; };'
  + 'const logs = (n0) => S.log.slice(n0).map((l) => l.text).join("｜");'
  + 'const reset = () => { wReset(); S.combat = null; S.event = null; S.overlay = null; S.case = null; S.hp = G.maxHp(); S.food = 80; S.fat = 0; S.dead = false;'
  + '  S.wanted = {}; S.hostility = {}; S.karma.k = 0; S.karma.tier = "normal"; S.black = null; S.evil = undefined; S.sects = undefined; S.renlu = undefined; S.ident = undefined; S.jobs = []; S.silver = 600; S.rep.dawn = 0; S.rep.crow = 0; S.pack = S.pack.map(() => null); S.world.evil = undefined; S.influence = {}; };'
  + 'const at = (loc) => { S.combat = null; S.event = null; S.overlay = null; S.townTab = null; K.enterNode(loc); };'
  + 'const inB = (loc, bid) => { at(loc); G.setTab(bid); return S.townTab === bid; };'
  + 'const night = (d) => { S.t = (d || 6) * 1440 + 21 * 60; };'
  + 'const noon = (d) => { S.t = (d || 6) * 1440 + 11 * 60; };'
  + 'const BKX = () => BK.X();'
  + 'const known = () => { const b = BKX(); b.known.guishi = true; b.known.yanlu = true; b.raidDay = G.Time.wdayOf(S.t); };'
  // 直接放進某一階（略過投名狀；投名狀另有一段走真的流程）
  + 'const hsAs = (rk) => { known(); R.ensure(); const rec = { rank: rk, since: K.dayOf(S.t) - 40, feats: [] }; if (rk === 0) S.ident.outer.heishui = rec; else S.ident.main = Object.assign({ f: "heishui" }, rec); E.XW().known.heishui = K.dayOf(S.t); E.sync("heishui"); };'
  // 差事單每入口每日 2 張：今天沒有這一種就往後找（保留時辰）
  + 'const take = (kind, e) => { for (let i = 0; i < 30; i++) { const o = R.offers("heishui", e).find((x) => x.kind === kind); if (o) { R.take(o.oid); return S.jobs.find((j) => j.oid === o.oid) || null; } S.t += 1440; } return null; };'
  + 'const P = () => N._t.people();'
  + 'G._debug.calmWx(true); G._debug.forceWeather("clear");';
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const errs = [];
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }); require('./lib-bp').patch(page); // DEV-UI2-f：沒有 bp=flat 了，點建築裡的鈕之前先走到它所在的子頁
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); page.on('pageerror', (e) => errs.push(String(e)));
  const fresh = async () => { await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0'); await page.waitForSelector('[data-testid=town]'); };
  await fresh();

  // ================= 沒碰黑水：存檔不變；資料與登記 =================
  const a0 = await ev(page, `for (let d = 2; d <= 5; d++) { S.t = (d - 1) * 1440; G._debug.newDay(d); }
    return { evil: S.evil === undefined, act: [D.NPC.ACT.loan, D.NPC.ACT.enforce], contra: D.LAW.CONTRA.includes('hs_goods'), trial: D.ROUTES.heishui.gates[0].trial.do,
      deeds: ['hs_bribe', 'loan_forgive', 'loan_payoff'].every((k) => D.LAW.DEEDS[k]), evs: D.NPC.EVS.slice(-2).join(), sites: Object.keys(D.SITES).filter((k) => /hs|heishui/.test(k)).length };`);
  check('[15-1] 沒碰黑水：S.evil 不建；loan、enforce 登記成 adult；封貨算違禁；投名狀是 hs_seal ×1；三個新行為；世間誌事件加在 EVS 尾端', a0.evil && a0.act.join() === 'adult,adult' && a0.contra && a0.trial.hs_seal === 1 && a0.deeds && a0.evs === 'debt,debtfree', a0);
  check('[ART2] 本包不加地點（沒有新的 D.SITES）', a0.sites === 0, a0);

  // ================= 4.3 投名狀：水封包（真的流程） =================
  const a1 = await ev(page, `reset(); night(); known(); const b = BKX(); b.rep = 5; const o = {}; inB('houxiang', 'houxiang_0'); o.known = E.known('heishui'); o.c0 = R.canJoin('heishui');
    o.took = E.takeOath('heishui'); o.seal = K.countItem('hs_seal'); o.c1 = R.canJoin('heishui');
    inB('yanlupeng', 'yanlupeng_0'); o.btn = HS.bldBtn(S).includes('hs-seal'); o.del = HS.deliver(); o.left = K.countItem('hs_seal');
    night(6); inB('houxiang', 'houxiang_0'); o.c2 = R.canJoin('heishui'); R.join('heishui'); o.rank = R.rankOf('heishui'); o.sects = S.sects && S.sects.black; o.mark = S.evil.mark && S.evil.mark.kind + ':' + S.evil.mark.shown;
    o.gate = R.gateConds('heishui', 1).map((c) => c.txt).join('／'); return o;`);
  check('[5.2] 門路：鬼市認得你、黑水聲望 ≥5；立投名狀當下拿到水封包（委託物）；沒送到之前不能入夥', a1.known && a1.took && a1.seal === 1 && !a1.c1.ok && /送到水封包 0\/1/.test(a1.c1.why), a1);
  check('[5.2] 送到鹽驢棚：交水封包鈕、收走封包；回鬼市入夥成跑腿；S.sects.black = outer；水票是帳上的（隱性）記號，外圍就有', a1.btn && a1.del && a1.left === 0 && a1.c2.ok && a1.rank === 0 && a1.sects === 'outer' && a1.mark === 'ledger:false', a1);
  check('[5.2] 門功＝黑水聲望：升水客的條件讀 black.rep（5/12）與「押暗貨 3 趟無失手」', /5\/12/.test(a1.gate) && /押暗貨 3 趟無失手（0\/3）/.test(a1.gate), a1.gate);

  const a2 = await ev(page, `reset(); night(); known(); BKX().rep = 5; const o = {}; inB('houxiang', 'houxiang_0'); E.takeOath('heishui');
    const n0 = S.log.length; o.open = HS.openSeal(); o.H = S.hostility.black; o.oath = S.evil.oath; o.seal = K.countItem('hs_seal'); o.c = R.canJoin('heishui'); o.log = logs(n0);
    reset(); night(); known(); BKX().rep = 5; inB('houxiang', 'houxiang_0'); E.takeOath('heishui'); for (let d = 7; d <= 10; d++) { S.t = (d - 1) * 1440; G.Time.emit('time.newDay', { day: d }); } o.lapse = S.evil.oath === null && K.countItem('hs_seal') === 0;
    reset(); night(); known(); BKX().rep = 5; inB('houxiang', 'houxiang_0'); E.takeOath('heishui'); at('huiyao'); G.setTab('hy_board'); BK.expose(); o.ratH = S.hostility.black; o.ratOath = S.evil.oath; o.ratSeal = K.countItem('hs_seal'); return o;`);
  check('[5.2] 拆水封包＝壞規矩：追殺值 +30、投名狀作廢、封包沒了；黑水在追你就不收', a2.open && a2.H === 30 && a2.oath === null && a2.seal === 0 && !a2.c.ok && /追/.test(a2.c.why), a2);
  check('[4.3] 投名狀 2 日期限：逾期作廢，封包收回', a2.lapse, a2);
  check('[5.2] 帶著水封包去揭發鬼市（報官）：追殺值 +30（既有 expose_hs）、投名狀作廢', a2.ratH === 30 && a2.ratOath === null && a2.ratSeal === 0, a2);

  // ================= 5.2.1 差事 =================
  const a3 = await ev(page, `reset(); night(); hsAs(0); const o = {}; inB('yanlupeng', 'yanlupeng_0');
    const kinds = R.offers('heishui', 'yanlupeng_0').map((x) => x.kind).concat(R.offers('heishui', 'houxiang_0').map((x) => x.kind)); o.kinds = kinds.join();
    let j = take('hsrun', 'yanlupeng_0'); o.got = K.countItem('hs_goods'); o.q = BK.cargo().q; o.pw0 = E.power('heishui');
    for (let i = 0; i < 9; i++) K.addItem({ k: 'salt', n: 1 }); o.ex = BK.cargo().q_excess; o.chk = BK.checkP(BK.cargo().q_excess, 0, 'duyin') > 0; K.removeItem('salt', 9);
    const r0 = BKX().rep, s0 = S.silver; night(6); inB('houxiang', 'houxiang_0'); o.ready = R.jobReady(j); R.turnIn(j.id); o.silver = S.silver - s0; o.rep = BKX().rep - r0; o.run = R.tallyOf('hs:run'); o.pw = E.power('heishui') - o.pw0;
    return o;`);
  check('[5.2.1] 押暗貨：鹽驢棚拿 8 件封貨（違禁，算進稅卡的量）', a3.got === 8 && a3.q === 8, a3);
  check('[9.7] 白虎軍緝私（既有稅卡）：封貨加上私鹽超量時照樣會查', a3.ex === 1 && a3.chk, a3);
  check('[5.2.1] 送到鬼市交差：30 兩、黑水聲望（門功）+1.5、押暗貨計數 1；勢頭 +0.3', a3.ready.ok && a3.silver === 30 && a3.rep === 1.5 && a3.run === 1 && Math.abs(a3.pw - 0.3) < 1e-9, a3);

  const a4 = await ev(page, `reset(); night(); hsAs(0); const o = {}; R.tally('hs:run', 2); inB('yanlupeng', 'yanlupeng_0'); const j = take('hsrun', 'yanlupeng_0'); K.removeItem('hs_goods', 3);
    const s0 = S.silver, r0 = BKX().rep; for (let d = j.due + 1; d <= j.due + 2; d++) { S.t = (d - 1) * 1440; G.Time.emit('time.newDay', { day: d }); }
    o.paid = s0 - S.silver; o.run = R.tallyOf('hs:run'); o.rep = BKX().rep - r0; o.goods = K.countItem('hs_goods'); o.jobs = S.jobs.length;
    reset(); night(); hsAs(0); S.silver = 5; inB('yanlupeng', 'yanlupeng_0'); const j2 = take('hsrun', 'yanlupeng_0'); for (let d = j2.due + 1; d <= j2.due + 2; d++) { S.t = (d - 1) * 1440; G.Time.emit('time.newDay', { day: d }); } o.H = S.hostility.black; return o;`);
  check('[5.2.1] 押暗貨失手（貨不齊過期）：賠 30 兩、計數歸零；門功不倒扣（黑水聲望只增不減）', a4.paid === 30 && a4.run === 0 && a4.rep === 0 && a4.goods === 0 && a4.jobs === 0, a4);
  check('[5.2.1] 失手又賠不出：追殺值 +10', a4.H === 10, a4);

  const a5 = await ev(page, `reset(); noon(); hsAs(1); const o = {}; inB('yanlupeng', 'yanlupeng_0'); const w = take('hswatch', 'yanlupeng_0'); o.watchEntry = w && w.entry;
    at('duyin'); R.jobAct(w.id); o.worked = w.worked; o.raid = G.Time.modMul('black.raid', {}); inB('yanlupeng', 'yanlupeng_0'); let s0 = S.silver; R.turnIn(w.id); o.wPay = S.silver - s0;
    night(8); inB('houxiang', 'houxiang_0'); const wa = take('hswash', 'houxiang_0'); o.bundle = K.countItem('hs_bundle'); noon(9); inB('yizhan', 'yz_peddler'); s0 = S.silver; R.turnIn(wa.id); o.washPay = S.silver - s0;
    const f = take('hsfix', 'yanlupeng_0') || (inB('yanlupeng', 'yanlupeng_0') && take('hsfix', 'yanlupeng_0')); o.fix = !!f; if (f) { const k0 = S.karma.k; noon(9); inB('duyin', 'dy_tower'); s0 = S.silver; R.turnIn(f.id); o.fixPay = S.silver - s0; o.fixK = S.karma.k - k0; o.bond = R.tallyOf('hs:bond'); }
    return o;`);
  check('[5.2.1] 盯稅卡：接單後不綁入口；在渡陰關待 3 小時；之後鬼市突查 ×0.5；交差 15 兩', a5.watchEntry === null && a5.worked === 3 && a5.raid === 0.5 && a5.wPay === 15, a5);
  check('[5.2.1] 洗貨跑腿：送到驛站行商 8 兩；疏通人情（水客）：送到關樓 15 兩、行賄輕惡；算一個入口的「點頭」', a5.bundle === 1 && a5.washPay === 8 && a5.fix && a5.fixPay === 15 && a5.fixK < 0 && a5.bond === 1, a5);

  // ================= 三階 =================
  const a6 = await ev(page, `reset(); night(); hsAs(0); const o = {}; BKX().rep = 12; R.tally('hs:run', 3); inB('houxiang', 'houxiang_0'); S.hostility.black = 5; o.hot = R.canRankUp('heishui');
    S.hostility.black = 0; o.up = R.canRankUp('heishui'); R.rankUp('heishui'); o.main = S.ident.main && S.ident.main.f; o.sects = S.sects.black;
    BKX().rep = 36; R.tally('hs:bond', 2); S.ident.main.since = K.dayOf(S.t) - 31; o.core = R.canRankUp('heishui'); return o;`);
  check('[5.2] 升水客：門功 12（黑水聲望）＋押暗貨 3 趟；黑水在追你（H > 0）不能升；升了佔正式身分槽、S.sects = formal', !a6.hot.ok && /追/.test(a6.hot.why) && a6.up.ok && a6.main === 'heishui' && a6.sects === 'formal', a6);
  check('[5.2] 升水頭：門功 36、在派 30 日、兩個入口都點頭', a6.core.ok, a6.core);

  // ================= 5.2.2 水票 =================
  await fresh();
  const a7 = await ev(page, `reset(); night(); hsAs(1); const o = {}; inB('houxiang', 'houxiang_0'); wAs(0.99, /^hs:off$/); const off = HS.offers(); wReset();
    o.n = off.length; o.adult = off.every((x) => N.ageOf(P()[x.pid]) >= 18 && !P()[x.pid].seat && ['huiyao', 'duyin'].includes(P()[x.pid].town));
    const x = off[0]; const s0 = S.silver; o.day = K.dayOf(S.t); o.lend = HS.lend(x.pid, 50); o.paid = s0 - S.silver; o.loan = Object.assign({}, S.evil.loans[0]); o.chron = S.world.chron.some((c) => c.pid === x.pid && c.ev === 'debt');
    o.again = HS.offers().some((v) => v.pid === x.pid); S.world.towns[x.town].P = 50; o.p50 = HS.failP(S.evil.loans[0]); S.world.towns[x.town].P = 30; o.p30 = HS.failP(S.evil.loans[0]); S.world.towns[x.town].P = 50;
    wAs(0.99); const s1 = S.silver; HS.settle(o.loan.due); o.got = S.silver - s1; o.left = S.evil.loans.length; wReset(); return o;`);
  check('[15-11] 水票：借戶是生成的鎮民（灰窯、渡陰，18 歲以上、沒職位）；每 wday 0–2 個', a7.n >= 1 && a7.n <= 2 && a7.adult, a7);
  check('[15-11] 借 50 兩：10 日到期、兩成；世間誌記「欠了黑水的帳」；同一人當天不再出現', a7.lend && a7.paid === 50 && a7.loan.rate === 0.2 && a7.loan.due - a7.day === 10 && a7.chron && !a7.again, a7);
  check('[15-11] 還不出機率照 P：P 50 → 0.15、P 30 → 0.21；還得出時本利 60、盟裡抽利息三成 → 拿到 57', Math.abs(a7.p50 - 0.15) < 1e-9 && Math.abs(a7.p30 - 0.21) < 1e-9 && a7.got === 57 && a7.left === 0, a7);

  const a8 = await ev(page, `reset(); night(); hsAs(1); const o = {}; inB('houxiang', 'houxiang_0');
    const lendN = (k) => { const out = []; for (let d = 6; out.length < k && d < 80; d++) { night(d); S.evil && S.evil.hs && (S.evil.hs.off = null); wAs(0.99, /^hs:off$/); const off = HS.offers(); wReset(); off.forEach((x) => { if (out.length < k && HS.lend(x.pid, 30)) out.push(x.pid); }); } return out; };
    const pids = lendN(4); o.n = pids.length; night(30); wAs(0); HS.settle(K.dayOf(S.t) + 20); wReset(); o.late = S.evil.loans.filter((l) => l.st === 'late').length;
    const [a, b, c, d] = pids; const k0 = S.karma.k;
    HS.late(a, 'grace'); const la = S.evil.loans.find((l) => l.pid === a); o.grace = la && [la.st, la.rate, la.fm].join();
    let s0 = S.silver; HS.late(b, 'pawn'); o.pawn = S.silver - s0;
    const kin = Object.values(P()).find((q) => q.pid !== c && q.status === 'res' && q.town === P()[c].town && N.ageOf(q) >= 18 && !pids.includes(q.pid)); if (kin) kin.kin = c; // 給他一個親屬
    const town = P()[c].town; const dy0 = S.dyn && S.dyn.pulse && S.dyn.pulse[town] ? S.dyn.pulse[town].O : 0; s0 = S.silver; const k1 = S.karma.k; wAs(0); HS.late(c, 'enforce'); wReset();
    o.enf = S.silver - s0; o.enfK = S.karma.k - k1; o.w = S.wanted[L.jurAt(town)] ? S.wanted[L.jurAt(town)].w : 0; o.wit = S.evil.witness.some((w) => w.pid === c && w.f === 'heishui'); o.kin = kin ? N.rel(kin.pid).chou : 'none';
    o.O = (S.dyn.pulse[town].O || 0) - dy0; o.cap = HS.canLate(d, 'pawn'); const k2 = S.karma.k; HS.late(d, 'forgive'); o.fK = S.karma.k - k2; o.qing = N.rel(d).qing; o.left = S.evil.loans.map((l) => l.pid).join();
    const pl = window.SHL_FAVOR.placeOf(town), f0 = window.SHL_FAVOR.of(pl); S.wanted = {}; wAs(0, /^evil:wit/); at(town); wReset(); o.outed = E.X().outed.heishui !== undefined; o.outFav = window.SHL_FAVOR.of(pl) - f0; return o;`);
  check('[4.7.3・9.7] 被打手上門的人在他的鎮告發：身分已曝；水票是瞞著的（隱性記號），那鎮好感 −15', a8.outed && a8.outFav === -15, a8);
  check('[15-11] 還不出：寬限 10 日（利息加一成、下次還不出機率 ×1.5）', a8.n === 4 && a8.late === 4 && a8.grace === 'open,0.3,1.5', a8);
  check('[15-11] 收抵押：拿回本金一半（30 兩 → 15）', a8.pawn === 15, a8);
  check('[15-11] 交給打手：拿回本利扣抽成（36 − 1.8）；記傷人（被看見加通緝）；他是目擊者；親屬記仇；那鎮治安 −0.3', Math.abs(a8.enf - 34.2) < 1e-6 && a8.enfK < 0 && a8.w > 0 && a8.wit && a8.kin >= 3 && Math.abs(a8.O + 0.3) < 1e-9, a8);
  check('[3] 每日最多收 2 筆（收抵押、交給打手）；銷帳：輕善、他欠你一份人情', !a8.cap.ok && /2 筆/.test(a8.cap.why) && a8.fK > 0 && a8.qing === 1 && a8.left === String(a8.left).split(',')[0], a8);

  // ================= 年齡：15 歲與 17 歲永遠選不到 =================
  await fresh();
  const a9 = await ev(page, `reset(); night(); hsAs(1); const o = {}; inB('houxiang', 'houxiang_0'); const d0 = K.dayOf(S.t);
    E.targets('talk', 'duyin', 12); const pool = Object.values(P()).filter((p) => p.town === 'duyin' && p.status === 'res' && !p.seat).slice(0, 2);
    const [p15, p17] = pool; p15.born = d0 - 15 * 120 - 1; p17.born = d0 - 17 * 120 - 1; o.ages = [N.ageOf(p15), N.ageOf(p17)];
    o.inPool = E.targets('talk', 'duyin', 0).includes(p15.pid) && E.targets('assault', 'duyin', 0).includes(p17.pid);
    const bad = [p15.pid, p17.pid]; let hit = 0, seen = 0; const ageFix = () => { const d = K.dayOf(S.t); p15.born = d - 15 * 120 - 1; p17.born = d - 17 * 120 - 1; }; // 跑很多天時年紀會長，每一天都重設回 15、17 歲
    const gen = (i) => { night(6 + i); ageFix(); const x = HS.X(true); x.off = null; x.debt = null; wAs(0.99, /^hs:(off|debt)$/); const l = HS.offers().map((v) => v.pid).concat(HS.debts().map((v) => v.pid)); wReset(); seen += l.length; if (l.some((p) => bad.includes(p))) hit++; return l; };
    o.loan = N.scanList('loan', gen, 120); o.hit = hit; o.seen = seen;
    night(6); ageFix(); o.ages2 = [N.ageOf(p15), N.ageOf(p17)]; o.lend = [HS.canLend(p15.pid, 20).ok, HS.canLend(p17.pid, 20).ok];
    S.evil.loans.push({ pid: p17.pid, n: 20, due: d0, rate: 0.2, fm: 1, st: 'late', town: 'duyin' }); o.late = ['pawn', 'enforce', 'grace'].map((k) => HS.canLate(p17.pid, k).ok);
    o.can = [N.canTarget('loan', p15.pid).ok, N.canTarget('loan', p17.pid).ok, N.canTarget('enforce', p17.pid).ok]; S.evil.loans = [];
    // 收帳差事：盟裡的借據名單同樣不會有他們
    let col = 0; for (let i = 0; i < 40; i++) { night(130 + i); ageFix(); const x = HS.X(true); x.debt = null; wAs(0.99, /^hs:debt$/); HS.debts().forEach((v) => { if (bad.includes(v.pid)) col++; }); wReset(); } o.col = col; return o;`);
  check('[3・15-16] 放一個 15 歲與一個 17 歲的人進候選池（他們在鎮上、能被一般名單抽到）', a9.ages.join() === '15,17' && a9.inPool, a9);
  check('[3・15-16] 借戶名單、牆上的借據（收帳對象）跑 120 個 wday：永遠選不到 15 歲與 17 歲；scanList 沒有孩童與 16–17 歲', a9.loan.ok && a9.hit === 0 && a9.seen > 50 && a9.col === 0, { scan: a9.loan, hit: a9.hit, seen: a9.seen, col: a9.col });
  check('[3・15-16] 硬塞進來也不行：放水票、收抵押、交給打手、寬限都拒絕；canTarget（loan、enforce）對 15、17 歲都是否', a9.lend.join() === 'false,false' && a9.late.join() === 'false,false,false' && a9.can.join() === 'false,false,false', a9);

  // ================= 9.7 替人還帳（不是成員也能做）＋收帳差事 =================
  await fresh();
  const a10 = await ev(page, `reset(); night(); known(); const o = {}; inB('houxiang', 'hx_dice'); o.here = S.townTab; wAs(0.99, /^hs:debt$/); const ds = HS.debts(); wReset(); o.n = ds.length;
    const d = ds[0]; const s0 = S.silver, k0 = S.karma.k, pl = window.SHL_FAVOR.placeOf(d.town), f0 = window.SHL_FAVOR.of ? window.SHL_FAVOR.of(pl) : 0;
    o.pay = HS.payoff(d.pid); o.cost = s0 - S.silver; o.owe = d.owe; o.dk = S.karma.k - k0; o.H = S.hostility.black; o.qing = N.rel(d.pid).qing; o.fav = window.SHL_FAVOR.of ? window.SHL_FAVOR.of(pl) - f0 : 'n/a';
    o.gone = !HS.debts().some((x) => x.pid === d.pid); o.chron = S.world.chron.some((c) => c.pid === d.pid && c.ev === 'debtfree'); o.guide = !!(S.guide && S.guide.d && S.guide.d.roam_hspay); return o;`);
  check('[9.7] 替人還帳（骰坊、非成員）：付清本利、借據燒掉；中善；黑水 H +5；他欠你一份人情；家鄉好感 +3；門路「做過」', a10.here === 'hx_dice' && a10.n >= 1 && a10.pay && a10.cost === a10.owe && a10.dk > 0 && a10.H === 5 && a10.qing === 1 && (a10.fav === 'n/a' || a10.fav === 3) && a10.gone && a10.chron && a10.guide, a10);

  const a11 = await ev(page, `reset(); night(); hsAs(1); const o = {}; inB('houxiang', 'houxiang_0'); wAs(0.99, /^hs:debt$/); HS.debts(); let j = null;
    for (let i = 0; i < 4 && !j; i++) j = take('hscollect', 'houxiang_0'); wReset(); o.j = !!j; if (!j) return o;
    o.adult = N.ageOf(P()[j.pid]) >= 18; o.pay = j.pay.silver === Math.round(j.owe * 0.2); const k0 = S.karma.k; noon(7); at(j.town); R.jobAct(j.id); o.dk = S.karma.k - k0; o.wit = S.evil.witness.some((w) => w.pid === j.pid);
    night(7); inB('houxiang', 'houxiang_0'); const s0 = S.silver; R.turnIn(j.id); o.got = S.silver - s0; o.bond = R.tallyOf('hs:bond'); return o;`);
  check('[5.2.1] 收帳（水客）：對象是盟裡到期的借據（18 歲以上）；上門要錢＝勒索輕惡、他記成目擊者；交差拿帳的兩成；算一個入口的點頭', a11.j && a11.adult && a11.pay && a11.dk === -2 && a11.wit && a11.got > 0 && a11.bond === 1, a11);

  // ================= 規矩、散夥、揭發 =================
  const a12 = await ev(page, `reset(); night(); hsAs(1); const o = {}; at('huiyao'); S.renlu = { tier: 0, sold: 1 }; K.commit(); o.rank = R.rankOf('heishui'); o.H = S.hostility.black; o.expel = !!(S.ident.hist.heishui && S.ident.hist.heishui.expelled);
    reset(); night(); hsAs(0); at('huiyao'); G.setTab('hy_board'); const p0 = E.power('heishui'); BK.expose(); o.ratRank = R.rankOf('heishui'); o.ratH = S.hostility.black; o.pw = E.power('heishui') - p0;
    reset(); night(); hsAs(0); inB('yanlupeng', 'yanlupeng_0'); o.partOk = R.ACTS.hs_part.check().ok; const s0 = S.silver; R.runAction('hs_part'); o.part = [R.rankOf('heishui'), S.hostility.black || 0, s0 - S.silver].join(); o.never = R.canJoin('heishui').ok;
    reset(); night(); hsAs(0); inB('yanlupeng', 'yanlupeng_0'); R.leave('heishui'); o.plain = S.hostility.black;
    reset(); night(); hsAs(0); HS.X(true).broke = 1; inB('yanlupeng', 'yanlupeng_0'); o.brokeOk = R.ACTS.hs_part.check(); return o;`);
  check('[5.2.4] 在派中碰人口（賣過散人）：立刻壞規矩、除名、追殺值 30', a12.rank === -1 && a12.H === 30 && a12.expel, a12);
  check('[9.7] 揭發鬼市（既有）：成員被除名、追殺 30；黑水勢頭 −10', a12.ratRank === -1 && a12.ratH === 30 && a12.pw === -10, a12);
  check('[4.8] 散夥錢：沒壞過規矩、付 100 兩 → 追殺值 0；照常脫離是 30；壞過規矩不讓散夥；rejoin never', a12.partOk && a12.part === '-1,0,100' && !a12.never && a12.plain === 30 && !a12.brokeOk.ok, a12);

  // ================= 好處、勢頭、管一截暗路 =================
  const a13 = await ev(page, `reset(); night(); const o = {}; known(); inB('houxiang', 'houxiang_0'); const it = BK.mkItem('salt', 1, 'star', 'rob'); const B = K.bld();
    o.m0 = BK.buysHere(B, it); o.toll0 = G.Time.modMul('black.toll', {}); hsAs(0); o.m1 = BK.buysHere(B, it); o.toll1 = G.Time.modMul('black.toll', {});
    o.w0 = G.Time.modAdd('black.wash', {}); hsAs(1); o.w1 = G.Time.modAdd('black.wash', {}); o.wd = G.Time.modAdd('black.washDays', {});
    E.addPower('heishui', 30); o.chk = G.Time.modMul('black.check', {}); o.raid = G.Time.modMul('black.raid', {}); E.addPower('heishui', -60);
    S.t = 6 * 1440 + 21 * 60; o.open21 = G.isOpen('houxiang_0'); S.t = 6 * 1440 + 23 * 60; o.open23 = G.isOpen('houxiang_0'); E.addPower('heishui', 30); S.t = 6 * 1440 + 21 * 60; o.back = G.isOpen('houxiang_0');
    hsAs(2); inB('yanlupeng', 'yanlupeng_0'); R.runAction('hs_road'); R.runAction('hs_road'); o.fee = HS.fee(); const s0 = S.silver; G.Time.emit('time.newDay', { day: K.dayOf(S.t) + 1 }); o.road = S.silver - s0; return o;`);
  check('[5.2.3] 跑腿：鬼市抽成 −2%（0.75×0.85 → 0.75×0.87）、私鹽道過路費 ×0.6（0.5 → 0.3）', Math.abs(a13.m0 - 0.6375) < 1e-9 && Math.abs(a13.m1 - 0.6525) < 1e-9 && a13.toll0 === 1 && a13.toll1 === 0.6, a13);
  check('[5.2.3] 水客：洗貨費率 −0.03、1 日就好', a13.w0 === 0 && a13.w1 === -0.03 && a13.wd === -1, a13);
  check('[10.1] 勢頭 80 → influence 60：稅卡、突查 ×0.82；勢頭 20：鬼市只開 22:00–03:00（21 點關、23 點開），回到 50 恢復', Math.abs(a13.chk - 0.82) < 1e-9 && Math.abs(a13.raid - 0.82) < 1e-9 && !a13.open21 && a13.open23 && a13.back, a13);
  check('[5.2.3] 水頭：管一截暗路，過路費換檔（0.5 → 0.7 → 1.0），每日分成 20 × 費 × 0.5', a13.fee === 1 && a13.road === 10, a13);

  // ================= 門路登記（SPEC-GUIDE 4.6） =================
  const a14 = await ev(page, `const W = D.EVIL_HS_WAYS, GD = window.SHL_GUIDE; return { err: GD.check(W), dark: Object.keys(W).filter((k) => W[k].dark).length, light: Object.keys(W).filter((k) => !W[k].dark).length, inW: Object.keys(W).every((k) => D.GUIDE.WAYS[k]),
    casino: ['an_bj', 'an_seat', 'an_slot'].every((k) => D.GUIDE.WAYS[k] && D.GUIDE.WAYS[k].pack.indexOf('CASINO') >= 0) };`);
  check('[GUIDE 4.6] 黑水盟一條暗的、替人還帳一條不是暗的；過 SHL_GUIDE.check；骰坊三條沒動', a14.err.length === 0 && a14.dark === 1 && a14.light === 1 && a14.inW && a14.casino, a14);

  // ================= 畫面：鬼市「黑水的帳」 =================
  await ev(page, `reset(); night(); hsAs(1); inB('houxiang', 'houxiang_0'); K.commit();`);
  // 標頭可能被門路的上門對話蓋住（水客第一次進鬼市會有人來講水票），直接點 DOM 上的鈕
  await require('./lib-bp').reach(page, 'hs-ledger'); // DEV-UI2-f：黑水的帳在暗處子頁
  await page.evaluate(() => document.querySelector('[data-testid=hs-ledger]').click());
  const a15 = await ev(page, `return { view: !!document.querySelector('[data-testid=route-view-hs_ledger]'), lend: document.querySelectorAll('[data-testid^=hs-lend-]').length, none: /今天沒有人來借/.test(document.body.textContent) };`);
  if (a15.lend) await page.evaluate(() => document.querySelector('[data-testid^=hs-lend-]:not([disabled])').click());
  const a15b = await ev(page, `return { loans: (S.evil.loans || []).length, row: !!document.querySelector('[data-testid^=hs-loan-]') };`);
  check('[畫面] 鬼市標頭「黑水的帳」→ 水票頁；點借錢鈕放出一張水票', a15.view && (a15.lend ? a15b.loans === 1 && a15b.row : a15.none), Object.assign(a15, a15b));

  // ================= 文字：不描寫過程、不把人當抵押 =================
  const a16 = await ev(page, `const txt = JSON.stringify(D.EVIL_HS_STR) + JSON.stringify(D.EVIL_HS.PAWN); return { bad: ['打斷', '斷腿', '折磨', '凌虐', '賣了他', '綁走', '抵押他', '人質'].filter((w) => txt.includes(w)), pawnPeople: D.EVIL_HS.PAWN.some((w) => /女兒|兒子|妻|人/.test(w)) };`);
  check('[3] 收帳的字只寫結果；抵押只有東西與銀兩，沒有人', a16.bad.length === 0 && !a16.pawnPeople, a16);

  check('[全程] 沒有 console 錯誤', errs.length === 0, errs.slice(0, 5));
  await browser.close(); srv.close();
  const fail = results.filter((r) => !r.ok).length;
  console.log('\n結果：' + (results.length - fail) + '/' + results.length + ' PASS' + (fail ? '，' + fail + ' FAIL' : ''));
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
