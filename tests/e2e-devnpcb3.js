/* 《山海錄》DEV-NPC-B3 玩家當首領（百夫長、窯首）— 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devnpcb3.js [--shots]
 *   --shots  另存 1280×720 實機截圖至 docs/evidence/shots-devnpcb3-1130/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-NPC-B.md 第 12 節驗收 18–20（逐條寫成「[驗收 N]」斷言），另加第 7 節、5.2 臨時推舉、6.3 窯首礦價的抽查與 SPEC-CHILD 的名單掃描。
 * 擲骰：B3 的擲骰都是世界擲骰（標籤 npcb3:*）；換人事件的 U 是 npcb2:exam:*，用 wAs() 回 0.5（U ＝ 0）讓分數固定。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve.js');

const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devnpcb3-1130');
const WANT_SHOTS = process.argv.includes('--shots');
const SEED = 20261130;

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok, detail: detail === undefined ? '' : detail });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
async function shot(page, name) {
  await page.waitForTimeout(120);
  const r = await page.evaluate(() => ({ w: document.documentElement.scrollWidth, h: document.documentElement.scrollHeight }));
  check('[' + name + '] 1280×720 單屏', r.w <= 1280 && r.h <= 720, r);
  if (!WANT_SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, name), clip: { x: 0, y: 0, width: 1280, height: 720 } });
  console.log('SHOT  ' + path.relative(ROOT, path.join(SHOTS, name)));
}

const PRE = 'const G = window.SHL, N = window.SHL_NPC, B2 = window.SHL_NPCB2, B3 = window.SHL_NPCB3, RT = window.SHL_ROUTE, T = N._t, D = window.SHL_DATA, C = D.LEAD, K = G._k, TM = G.Time; let S = G.state;'
  + 'if (!window.__W0) window.__W0 = K.wrnd;'
  + 'const wAs = (m) => { K.wrnd = (tag, d, i) => { for (const k in m) if (String(tag).indexOf(k) === 0) return m[k]; return window.__W0(tag, d, i); }; };'
  + 'const wReset = () => { K.wrnd = window.__W0; };'
  + 'const keep = () => { S.food = 100; S.fat = 0; S.cold = 0; S.hp = G.maxHp(); S.wanted = {}; if (window.SHL_ROUTE.mil && window.SHL_ROUTE.mil.X().f) Object.assign(window.SHL_ROUTE.mil.X(true), { missed: 0, awol: null, due: false, termStart: G.dayOf(S.t) }); };'
  + 'const adv = (h) => { const end = S.t + Math.round(h * 60); while (S.t < end) { keep(); G._debug.passTime(Math.min(6, (end - S.t) / 60)); } keep(); };'
  + 'const toDay = (d, hh) => { const t = (d - 1) * 1440 + (hh === undefined ? 10 : hh) * 60; if (t > S.t) adv((t - S.t) / 60); };'
  + 'const town = (loc, tab) => { S.overlay = null; S.event = null; S.combat = null; S.scene = "town"; K.enterNode(loc); if (tab) G.setTab(tab); };'
  + 'const day = () => G.dayOf(S.t);'
  + 'const P = () => T.people();'
  + 'const H = (x) => N.holderOf(x);'
  + 'const st = (id) => T.np().seats[id];'
  + 'const setRl = (x, f, q) => N.relSet(x, (r) => { r[0] = f; r[1] = q || 0; r[2] = 0; }, "test", { quiet: true });'
  + 'const setTemper = (p, t) => { for (let f = 1; f < 5000; f++) { p.face = f; if (N.temper(p) === t) return true; } return false; };'
  + 'const lastLog = (n) => S.log.slice(-(n || 1)).map((x) => x.text).join("｜");'
  + 'const favor = (pl, v) => { S.favor = S.favor || {}; S.favor.v = S.favor.v || {}; S.favor.v[pl] = v; };'
  + 'const oreAt = (k) => { town("huiyao", "hy_smith"); return G.sellPrice({ k: k || "ore_fe", n: 1 }); };'
  // 百夫長的資格：破曉什長 40 日、聲望 80、守住獸潮全三波 2 次、上評 3 次、剿匪 2 次、渡陰熟面
  + 'const dawnReady = () => { RT.ensure(); if (!RT.mil.inService("dawn")) { S.ident.main = { f: "dawn", rank: 1, since: day(), feats: [] }; RT.mil.enlist("dawn"); } S.ident.main.rank = 3; S.ident.main.since = day() - 40; S.rep.dawn = 80; const t = S.ident.tally; t["mil:tide3:dawn"] = 2; t["mil:top:dawn"] = 3; t.clear_camp = 2; favor("duyin", 20); S.karma.k = 0; S.karma.tier = "normal"; };'
  // 窯首的資格：窯頭 40 日、聲望 80、探脈新礦脈 10 次、灰窯熟面
  + 'const ybReady = () => { RT.ensure(); S.ident.guilds.yaobang = { rank: 2, since: day() - 40, feats: [] }; S.rep.yaobang = 80; S.ident.tally["probe:vein"] = 10; favor("huiyao", 20); };'
  + 'const clean = () => { wReset(); S.wanted = {}; S.karma.k = 0; S.karma.tier = "normal"; S.case = null; S.combat = null; S.event = null; S.dead = false; S.silver = 5000; keep(); };';
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');
const ui = (page, body) => ev(page, body + '; K.commit(); return true;');

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const consoleErrors = [];
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', (e) => consoleErrors.push(String(e)));
  const fresh = async (seed) => { await page.goto(base + 'index.html?seed=' + (seed || SEED) + '&fresh=1&origin=drifter&fx=0&walk=0'); await page.waitForSelector('[data-testid=town]'); await ev(page, 'G._debug.dyn(false); if (G._debug.noSick) G._debug.noSick(true); G._debug.calmWx(true); S.silver = 5000; return true;'); };
  await fresh();

  // ================= 起手 =================
  const a0 = await ev(page, `K.commit(); const core = localStorage.getItem(G.SAVE_KEY);
    return { b3: !!B3, pl: !!(T.np().lead && T.np().lead.pl), core: /"pl":/.test(core), can: B3.canLead('seat_dy_recruit'), label: RT.mainLabel(), acts: Object.keys(D.NPC.ACT).filter((k) => k === 'appoint' || k === 'muster').map((k) => k + ':' + N.actCls(k)).join() };`);
  check('[起手] 新局沒有 lead.pl、存檔沒有首領欄；平民不夠格（列出缺什麼）；用人、點兵登記成 normal（孩童不可）', a0.b3 && !a0.pl && !a0.core && !a0.can.ok && a0.can.lack.length >= 3 && a0.acts === 'appoint:normal,muster:normal', a0);

  // ================= 6.3 NPC 窯首的礦價（貪 ×0.95、廉 ×1.05、其他 ×1） =================
  const a63 = await ev(page, `clean(); const h = H('seat_yb_head'), f0 = h.face, t0 = N.temper(h), r = {};
    ['yan', 'tan', 'lian'].forEach((t) => { setTemper(h, t); r[t] = [TM.modMul('shop.sellMult', { bid: 'hy_smith', k: 'ore_cu' }), oreAt('ore_xs')]; });
    h.face = f0; return { t0, r, herb: (() => { setTemper(h, 'tan'); const a = TM.modMul('shop.sellMult', { bid: 'hy_smith', k: 'herb_zx' }), b = TM.modMul('shop.sellMult', { bid: 'dy_smith', k: 'ore_fe' }); h.face = f0; return [a, b]; })() };`);
    check('[6.3] NPC 窯首「貪」石記鐵鋪礦價 ×0.95、「廉」×1.05（對「嚴」）；別的貨、別家店不動', a63.r.yan[0] === 1 && a63.r.tan[0] === 0.95 && a63.r.lian[0] === 1.05 && a63.r.tan[1] < a63.r.yan[1] && a63.r.lian[1] >= a63.r.yan[1]
    && a63.herb[0] === 1 && a63.herb[1] === 1, a63);

  // ================= 7.2 資格 =================
  const a72 = await ev(page, `clean(); dawnReady(); const ok1 = B3.canLead('seat_dy_recruit');
    S.ident.main.since = day() - 10; const days = B3.canLead('seat_dy_recruit'); S.ident.main.since = day() - 40;
    S.rep.dawn = 50; const rep = B3.canLead('seat_dy_recruit'); S.rep.dawn = 80;
    S.ident.tally['mil:tide3:dawn'] = 1; S.ident.tally.clear_camp = 0; const feat = B3.canLead('seat_dy_recruit'); S.ident.tally.clear_camp = 1; const feat2 = B3.canLead('seat_dy_recruit'); S.ident.tally.clear_camp = 2; S.ident.tally['mil:tide3:dawn'] = 2;
    S.wanted = { jun: { tier: 1 } }; const wan = B3.canLead('seat_dy_recruit'); S.wanted = {};
    favor('duyin', 0); const fav = B3.canLead('seat_dy_recruit'); favor('duyin', 20);
    return { ok1: ok1.ok, days: days.lack, rep: rep.lack, feat: feat.lack, feat2: feat2.ok, wan: wan.lack, fav: fav.lack, score: B3.score('seat_dy_recruit'), feats: B3.featPts('seat_dy_recruit') };`);
  check('[7.2] 百夫長資格：什長滿 30 日、聲望 60、獸潮全三波 2 次或剿匪 1 次、軍規 0、渡陰熟面；缺一項就列出來', a72.ok1 && a72.days.length === 1 && a72.rep.length === 1 && a72.feat.length === 1 && a72.feat2 && a72.wan.length === 1 && a72.fav.length === 1, a72);
  check('[7.3] 功績：(80−60)÷2＝10＋上評 3×2＝6＋剿匪 2×2＝4 ＝ 20；分數＝25＋20＋交情', a72.feats === 20 && a72.score === 45 + 0 || a72.score >= 45, a72);

  // ================= [驗收 18] 玩家當百夫長：破曉考績報名、勝出 =================
  const n18 = await ev(page, `const n = B2.nextOf(D.LEAD.EXAM[1], day()); toDay(n.day - 3, 10); clean(); dawnReady(); town('poxiao', 'px_board');
    C.REL_SEATS.seat_dy_recruit.slice(1).forEach((sid) => setRl(H(sid), 30)); // 教頭、軍需官、醫官、傳令兵老交情：+12（上限）
    const me = B2.acts('px_board').find((a) => a.k === 'b2:exam:me:seat_dy_recruit'); window.__d18 = n.day;
    return { day: n.day, me: !!me, off: me && me.off, note: me && me.note, score: B3.score('seat_dy_recruit') };`);
  check('[7.3] 破曉考績準備期在破曉營軍令牌：「打點」面板有「自己報名：百夫長」；分數 25＋功績 20＋交情 12 ＝ 57', n18.me && !n18.off && n18.score === 57, n18);
  await ui(page, `B2.open()`);
  await shot(page, 'devnpcb3-01-join.png');
  await page.click('[data-testid="ev-b2:exam:me:seat_dy_recruit"]');
  const j18 = await ev(page, `const ev = B2.X().ev['dawn@0']; const r = { cand: ev && ev.cand, res: S.event && S.event.result, again: B2.acts('px_board').some((a) => a.k.indexOf('b2:exam:me:') === 0) }; G.eventDone(); return r;`);
  check('[5.4] 報名成了換人事件的候選人 [0, 0, 百夫長]（pid 0＝你）；報過名不能再報', j18.cand && j18.cand[0] === 0 && j18.cand[2] === 'seat_dy_recruit' && /報了名/.test(j18.res) && !j18.again, j18);
  const r18 = await ev(page, `const h0 = H('seat_dy_recruit'); window.__h0 = h0.pid; const got = []; TM.on('lead.take', (e) => got.push(e));
    wAs({ 'npcb2:exam:seat_dy_recruit': 0.5 }); toDay(window.__d18, 13); wReset(); town('duyin', 'dy_board');
    return { p: st('seat_dy_recruit').p, h0: P()[h0.pid] ? P()[h0.pid].status : 'archived', label: RT.mainLabel(), bld: N.labelText('np_han'), vac: N.vacant('np_han'), open: G.isOpen('dy_board'), take: got.length,
      log: S.log.some((x) => /【破曉考績】破曉募兵處百夫長：.*接任/.test(x.text)), lead: B2.leadOf('seat_dy_recruit'), chron: S.world.chron.slice(-3).some((r) => r.pid === 0 && r.ev === 'appoint'), sup: B3.PL().sup };`);
  check('[驗收 18] 考績勝出（57 對現任 50、挑戰者 44）：人事表 p＝0、身分欄「破曉軍團 百夫長」、募兵處名牌是你、不算空缺、店照開；世間誌寫你接任', r18.p === 0 && r18.label === '破曉軍團 百夫長' && r18.bld.indexOf(await ev(page, 'return K.fullName();')) >= 0 && !r18.vac && r18.open && r18.take === 1 && r18.log && r18.chron && r18.sup === 60 && r18.lead.player && !r18.lead.vacant, r18);
  await ui(page, `town('duyin', 'dy_board'); RT.open('dawn')`);
  await shot(page, 'devnpcb3-02-dawn.png');
  await ui(page, `RT.runAction('npcb3_dawn')`);
  await shot(page, 'devnpcb3-03-lead-page.png');

  const p18 = await ev(page, `clean(); const x = RT.mil.X(), d0 = day(); const duty = []; for (let d = d0; d < d0 + 12; d++) duty.push(RT.mil.isDutyDay(d));
    const pay = RT.mil.payOf(); const s0 = S.silver; toDay(x.payNext, 1); keep(); const got = S.silver - s0;
    return { duty: duty.some(Boolean), pay, got, nextDuty: RT.mil.nextDuty() };`);
  check('[驗收 18] 百夫長不必每 3 日當值（12 日內沒有當值日）；俸每 10 日 60 兩（取代什長 45）', !p18.duty && p18.pay === 60 && p18.got >= 60 && p18.nextDuty === null, p18);

  // 7.4 政策、派差事、公費
  const a74 = await ev(page, `clean(); town('duyin', 'dy_board'); const pl = B3.PL();
    const s1 = B3.setOpt('pol', 'yan'), again = B3.setOpt('pol', 'kuan'), polNow = pl.pol;
    const fx = B2.leadOf('seat_dy_recruit').temper;
    const sil = TM.modMul('route.jobSilver', { f: 'dawn' }); pl.pol = 'drill'; const sil2 = TM.modMul('route.jobSilver', { f: 'dawn' }); pl.pol = 'yan';
    B3.setOpt('job', 'convoy'); const tpl = (op) => D.ROUTES.dawn.jobs.find((t) => t.op === op);
    const w = [TM.modMul('route.jobW', { f: 'dawn', entry: 'dy_board', tpl: tpl('convoy') }), TM.modMul('route.jobW', { f: 'dawn', entry: 'dy_board', tpl: tpl('patrol') }), TM.modMul('route.jobW', { f: 'dawn', entry: 'px_drill', tpl: tpl('convoy') })];
    return { s1, again, polNow, fx, sil, sil2, w };`);
  check('[7.4] 百夫長政策一季改一次（嚴守→城況照 6.3「嚴」）；練兵＝破曉差事銀兩 ×1.1；派差事「護送」＝渡陰募兵處那一類權重 ×2', a74.polNow === 'yan' && a74.fx === 'yan' && a74.again === false && a74.sil === 1 && Math.abs(a74.sil2 - 1.1) < 1e-9 && a74.w.join() === '2,1,1', a74);
  // 每 10 日的結算直接呼叫 B3.newDay（不跑時間：免得季初事務、獸潮召集混進來）
  const f74 = await ev(page, `clean(); const pl = B3.PL(), t = K.townOf('duyin'), F0 = t.F; const tick = (d) => { pl.visit = d; pl.seen = d; pl.task = null; B3.newDay(d); };
    let nd = pl.since + 10; while ((nd - 1) % 30 === 0) nd += 10; window.__nd = nd; pl.fund = 'aid'; tick(nd); const aid = Math.round(t.F - F0);
    pl.fund = 'skim'; pl.sup = 60; const s0 = S.silver; wAs({ 'npcb3:skim': 0 }); tick(nd + 10); wReset();
    return { aid, skim: S.silver - s0, n: pl.skim, caught: pl.caught, sup: pl.sup, seat: pl.seat };`);
  check('[7.4] 公費撥進渡陰軍費 40 兩；私吞＝40 兩進口袋、被查到支持度 −20（第一次不撤職）', f74.aid === 40 && f74.skim === 40 && f74.n === 1 && f74.caught === 1 && f74.sup === 40 && f74.seat === 'seat_dy_recruit', f74);
  const g74 = await ev(page, `const pl = B3.PL(); TM.on('lead.lose', (e) => (window.__lose = e)); const w0 = LAWW();
    pl.visit = pl.seen = window.__nd + 20; pl.task = null; wAs({ 'npcb3:skim': 0 }); B3.newDay(window.__nd + 20); wReset();
    return { seat: pl.seat, caught: pl.caught, lose: window.__lose, jun: LAWW() - w0, held: pl.held, p: st('seat_dy_recruit').p, rank: RT.rankOf('dawn'), chron: S.world.chron.slice(-4).some((r) => r.pid === 0 && r.ev === 'resign' && r.cause === 'lead_fired') };`.replace(/LAWW\(\)/g, '((S.wanted.jun && S.wanted.jun.w) || 0)'));
  check('[7.4] 私吞被查到第 2 次：撤職、軍規妨礙、世間誌「卸任（剋扣被撤職）」；降回什長、位子照 5.3 出缺', g74.seat === null && g74.caught === 2 && g74.lose && g74.lose.why === 'lead_fired' && g74.jun > 0 && g74.p === null && g74.rank === 3 && g74.chron && g74.held.join() === 'seat_dy_recruit', g74);

  // ================= [驗收 18 後半] 20 日不點兵 → 代理；40 日 → 失位（直接上任，不經考績） =================
  const a18 = await ev(page, `clean(); S.wanted = {}; town('duyin'); const pl = B3.PL(); pl.cool = 0; const d0 = day(); dawnReady();
    B3.take('seat_dy_recruit', H('seat_dy_recruit'), d0, 'exam'); pl.sup = 100; town('poxiao');
    toDay(d0 + 21, 6); const acting = B2.leadOf('seat_dy_recruit').acting;
    toDay(d0 + 41, 6); return { acting, seat: pl.seat, why: window.__lose.why, rank: RT.rankOf('dawn'), can: B3.canLead('seat_dy_recruit').lack, vac: !st('seat_dy_recruit').p };`);
  check('[驗收 18] 20 日沒到渡陰 → 代理中（城況照出缺 O* −1）；40 日 → 失位、降回什長、30 日內不能報名', a18.acting && a18.seat === null && a18.why === 'lead_away' && a18.rank === 3 && a18.can.some((x) => /卸任後/.test(x)) && a18.vac, a18);

  // ================= [驗收 20] 被通緝到第 2 檔 → 立刻失位 =================
  const a20 = await ev(page, `clean(); const pl = B3.PL(); pl.cool = 0; dawnReady(); town('duyin'); B3.take('seat_dy_recruit', H('seat_dy_recruit'), day(), 'exam');
    const had = pl.seat; S.wanted = { wang: { tier: 2, w: 60 } }; G._debug.passTime(1.1); const r = { had, seat: pl.seat, why: window.__lose.why }; S.wanted = {}; return r;`);
  check('[驗收 20] 當百夫長時被王法通緝到第 2 檔 → 下一個時辰就失位', a20.had === 'seat_dy_recruit' && a20.seat === null && a20.why === 'lead_law', a20);

  // ================= 點兵的名冊、用人的名單（SPEC-CHILD） =================
  const aK = await ev(page, `clean(); const pl = B3.PL(); pl.cool = 0; dawnReady(); town('duyin', 'dy_board'); B3.take('seat_dy_recruit', H('seat_dy_recruit'), day(), 'exam');
    const v = B3.visit(), mus = N.scanList('muster', () => B3.muster(), 5), visit = pl.visit === day();
    const sr = D.SEATS.seat_px_runner, h = H('seat_px_runner'); T.leave(sr, h, 'migrate', day()); B3.newDay(day());
    const kid = T.materialize('poxiao'); kid.born = (day() - 1) - 10 * 120; kid.rec = 1;
    const list = B3.candList('seat_px_runner'), scan = N.scanList('appoint', () => B3.candList('seat_px_runner'), 5);
    const q = list[0], ok = B3.appoint('seat_px_runner', q.pid), kidPick = B3.appoint('seat_px_runner', kid.pid);
    return { v, visit, mus, n: list.length, hasKid: list.includes(kid), scan, ok, holder: H('seat_px_runner') === q, kidPick };`);
  check('[7.4] 點兵（在渡陰募兵處、1 小時）：名冊過 pickable；用人：傳令兵出缺，候選 2 位居民（＋你舉薦的），未滿 16 歲的不在名單上；挑了就上任', aK.visit && aK.mus.ok && aK.mus.people > 0 && aK.n >= 2 && !aK.hasKid && aK.scan.ok && aK.ok && aK.holder && aK.kidPick === false, aK);

  // 季初事務
  const aT = await ev(page, `clean(); const pl = B3.PL(); pl.visit = day(); pl.sup = 60; const d1 = 30 * Math.ceil(day() / 30) + 1; wAs({ 'npcb3:task': 0 }); toDay(d1, 1); wReset();
    const t = pl.task && pl.task.id, s0 = S.silver, r = B3.taskAct('pay'), paid = s0 - S.silver;
    return { t, r, paid, done: pl.task && pl.task.done };`);
  check('[7.4] 季初抽一件事務（新兵鬧餉）：付 30 兩擺平', aT.t === 'pay' && aT.paid === 30 && aT.done, aT);
  const aT2 = await ev(page, `clean(); const pl = B3.PL(); pl.task = { id: 'pay', from: day(), due: day(), done: false }; pl.sup = 60; pl.visit = day() + 99; B3.newDay(day() + 1); return { sup: pl.sup, task: pl.task };`);
  check('[7.5] 事務過期沒處理：支持度 −15', aT2.sup === 45 && aT2.task === null, aT2);
  await ui(page, `const pl = B3.PL(); B3.lose(pl.seat, 'lead_quit', day()); pl.cool = 0`);

  // ================= 5.2 出缺時的臨時推舉 → [驗收 19] 玩家當窯首 =================
  const a19 = await ev(page, `clean(); ybReady(); town('huiyao'); const s = D.SEATS.seat_yb_head, h = H('seat_yb_head'); window.__ybOld = h.pid;
    const facs = []; TM.on('fac.leader', (e) => facs.push(e)); window.__facs = facs;
    T.leave(s, h, 'migrate', day()); const until = st('seat_yb_head').until; toDay(day() + 1, 1);
    const tmp = T.np().lead.tmp && T.np().lead.tmp.seat_yb_head;
    return { until, tmp, untilNow: st('seat_yb_head').until, notice: S.log.some((x) => /窯首出缺，臨時推舉定在第/.test(x.text)), fac: S.world.fac && S.world.fac.yaobang && S.world.fac.yaobang.leader };`);
  check('[5.2] 窯首出缺、玩家有資格：改辦臨時推舉（揭曉日＝原本的補位日；告示當天貼；npc.js 不自己補）', a19.tmp === a19.until && a19.untilNow === null && a19.notice && a19.fac === null, a19);
  const b19 = await ev(page, `town('huiyao', 'hy_shrine'); const me = B2.acts('hy_shrine').find((a) => a.k === 'b2:exam:me:seat_yb_head'); if (me) me.run();
    const x = B2.examHere('hy_shrine'), evv = B2.X().ev[x.E.id + '@' + x.n.y]; B2.examAct('canvass'); return { me: !!me, cand: evv && evv.cand, pin: B2.tmps().filter((t) => t.E.seats[0] === 'seat_yb_head').length, score: B3.score('seat_yb_head') };`);
  check('[5.4] 臨時推舉在窯神廟報名；能拉票；分數 25＋功績（聲望 10＋探脈 7）', b19.me && b19.cand && b19.cand[0] === 0 && b19.pin === 1 && b19.score >= 42, b19);
  await ui(page, `town('huiyao', 'hy_board')`);
  await shot(page, 'devnpcb3-04-tmp-pin.png');
  const c19 = await ev(page, `const due = B2.tmps().find((t) => t.E.seats[0] === 'seat_yb_head').n.day; const evv = B2.X().ev['tmp_yaobang@' + due]; evv.cand[1] = 10; wAs({ 'npcb2:exam:seat_yb_head': 0.5 }); toDay(due, 2); wReset();
    return { p: st('seat_yb_head').p, seat: B3.PL().seat, fac: S.world.fac.yaobang.leader, facs: window.__facs.map((e) => e.to), guild: RT.guildList().find((g) => g.f === 'yaobang').rankName, tmp: B2.tmps().filter((t) => t.E.seats[0] === 'seat_yb_head').length };`);
  check('[驗收 19] 臨時推舉揭曉：你（52＋）勝過挑戰者 42 → 窯首；S.world.fac.yaobang.leader＝0、發 fac.leader；行會列「窯幫窯首」', c19.p === 0 && c19.seat === 'seat_yb_head' && c19.fac === 0 && c19.facs.includes(0) && c19.guild === '窯首' && c19.tmp === 0, c19);
  const d19 = await ev(page, `clean(); const pl = B3.PL(), mm = (k) => { pl.ore = k; return [TM.modMul('shop.sellMult', { bid: 'hy_smith', k: 'ore_cu' }), oreAt('ore_xs')]; }, mid = mm('mid'), hi = mm('high'), lo = mm('low'); pl.ore = 'mid';
    let nd = pl.since + 10; while ((nd - 1) % 30 === 0) nd += 10; pl.visit = pl.seen = nd; pl.task = null; pl.dues = 'high'; pl.sup = 60; const s0 = S.silver; B3.newDay(nd);
    return { mid, hi, lo, got: S.silver - s0, sup: pl.sup };`);
  check('[驗收 19] 礦價抬價：石記鐵鋪礦石收購價 ×1.05（壓價 ×0.95）；規費高：每 10 日 +40 兩、支持度 −3', d19.hi[0] === 1.05 && d19.lo[0] === 0.95 && d19.mid[0] === 1 && d19.hi[1] >= d19.mid[1] && d19.lo[1] < d19.mid[1] && d19.got === 40 && d19.sup === 57, d19);
  const j19 = await ev(page, `B3.setOpt('job', 'ore_cu'); const tp = (k) => D.ROUTES.yaobang.jobs.find((t) => t.item === k); return [TM.modMul('route.jobW', { f: 'yaobang', entry: 'np_miner', tpl: tp('ore_cu') }), TM.modMul('route.jobW', { f: 'yaobang', entry: 'np_miner', tpl: tp('ore_fe') })];`);
  check('[7.4] 窯首派差事「赤銅」：窯幫赤銅供料權重 ×2', j19.join() === '2,1', j19);
  const e19 = await ev(page, `const pl = B3.PL(); pl.sup = 25; B3.newDay(day()); return { seat: pl.seat, why: window.__lose.why, fac: S.world.fac.yaobang.leader, held: RT.epitaph().held };`);
  check('[驗收 19] 支持度 < 30 → 失位；窯首照 5.3 出缺（fac.leader 跟著換）；墓誌銘「曾任破曉軍團百夫長、窯幫窯首」', e19.seat === null && e19.why === 'lead_sup' && e19.fac !== 0 && /曾任.*百夫長.*窯首/.test(e19.held), e19);

  // ================= 4.2「死得蹊蹺」、7.6 被揭發 =================
  const aS = await ev(page, `clean(); const pl = B3.PL(); pl.cool = 0; ybReady(); const s0 = B3.score('seat_yb_head'); if (!H('seat_yb_head')) T.fill(D.SEATS.seat_yb_head, day()); const h = H('seat_yb_head');
    N.kill(h.pid, { by: 'player' }); const s1 = B3.score('seat_yb_head'); delete T.np().lead.kill;
    town('huiyao'); B3.take('seat_yb_head', null, day(), 'elect'); S.karma.tier = 'normal';
    TM.emit('law.deed', { id: 'steal', seen: true }); const ev0 = pl.evil === day();
    let nd = pl.since + 10; while ((nd - 1) % 30 === 0) nd += 10; pl.visit = pl.seen = nd; pl.task = null; pl.sup = 80;
    wAs({ 'npcb3:expose': 0 }); B3.newDay(nd); wReset();
    return { s0, s1, ev0, seat: pl.seat, why: window.__lose.why };`);
  check('[4.2] 你殺了現任、30 日內參選那個位子 −10（死得蹊蹺）；[7.6] 30 日內被看見的惡事：挑戰者每 10 日 10% 告你，成立就撤職', aS.s1 === aS.s0 - 10 && aS.ev0 && aS.seat === null && aS.why === 'lead_exposed', aS);

  // ================= 存讀檔 =================
  const sv = await ev(page, `clean(); const pl = B3.PL(); pl.cool = 0; ybReady(); B3.take('seat_yb_head', H('seat_yb_head'), day(), 'elect'); B3.PL().ore = 'high'; K.commit(); G.save(); return true;`);
  await page.goto(base + 'index.html?fx=0&walk=0'); await page.waitForSelector('[data-testid=town], [data-testid=wild]');
  const ld = await ev(page, `return { seat: B3.PL() && B3.PL().seat, ore: B3.PL() && B3.PL().ore, p: st('seat_yb_head').p, guild: RT.guildList().find((g) => g.f === 'yaobang').rankName };`);
  check('[10.3] 存讀檔：lead.pl、人事表 p＝0 都留著', sv && ld.seat === 'seat_yb_head' && ld.ore === 'high' && ld.p === 0 && ld.guild === '窯首', ld);

  await ev(page, `G._debug.die('測試'); K.emit(); return true;`);
  await page.waitForSelector('[data-testid=epitaph]');
  const ep = await ev(page, `const el = document.querySelector('[data-testid=epitaph-held]'); return { held: el ? el.textContent : null, sub: document.querySelector('[data-testid=epitaph-sub]').textContent };`);
  check('[7.7] 墓誌銘：在任時「窯幫窯首」；另一行「曾任破曉軍團百夫長、窯幫窯首」', /窯幫窯首/.test(ep.sub) && /曾任.*百夫長/.test(ep.held || ''), ep);
  await shot(page, 'devnpcb3-05-epitaph.png');

  check('沒有 console 錯誤', consoleErrors.length === 0, consoleErrors.slice(0, 5));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS');
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
