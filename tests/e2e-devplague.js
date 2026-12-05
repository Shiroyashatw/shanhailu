/* 《山海錄》DEV-EVT-b 時疫（第一件大事件）— 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devplague.js [--shots]
 *   --shots  另存 1280×720 實機截圖至 docs/evidence/shots-devplague-1130/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-EVT.md 第 9 節「時疫（DEV-EVT-b）」6–10；5.1.1–5.1.10；第 10 節末定案 Q2–Q5 取甲；分包表 DEV-EVT-b（含 S11 逃疫的人）。
 * 病人數是期望值（沒有雜訊），所以 6、7 兩條可以直接比數字；設卡的擲骰在測試裡指定（e.d.gateU）。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve');

const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devplague-1130');
const WANT_SHOTS = process.argv.includes('--shots');
const SEED = 20261130;
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
async function shot(page, name) {
  if (!WANT_SHOTS) return;
  await page.waitForTimeout(200);
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, name), clip: { x: 0, y: 0, width: 1280, height: 720 } });
  console.log('SHOT  ' + path.relative(ROOT, path.join(SHOTS, name)));
}
const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k, DY = window.SHL_DYN, EVT = window.SHL_EVT, PL = window.SHL_PLAGUE, SK = window.SHL_SICK, NPC = window.SHL_NPC, FV = window.SHL_FAVOR, LAW = window.SHL_LAW, R = window.SHL_ROUTE, CR = G.Craft, TM = G.Time, P = D.PLAGUE; const S = G.state;'
  + 'const day = (d) => { S.t = (d - 1) * 1440; G._debug.newDay(d); };'
  + 'const keep = () => { S.food = 100; S.fat = 0; S.cold = 0; S.hp = G.maxHp(); };'
  + 'const fresh = (town, d, gateU) => { EVT.X().big = []; EVT.X().cd = {}; EVT.X().hist = []; EVT.X().title = null; DY.X().mods = DY.X().mods.filter((m) => m.k !== "evtOff" && m.k !== "npcMigrate"); const e = EVT.start("plague", town, d); if (gateU !== undefined) e.d.gateU = gateU; return e; };'
  + 'const inTown = (loc, tab, hh) => { S.overlay = null; S.event = null; S.t = Math.floor(S.t / 1440) * 1440 + (hh || 9) * 60; K.enterNode(loc); if (tab) G.setTab(tab); };'
  + 'const act = (bid, key) => { G.setTab(bid); DY.openBld(); const ev0 = S.event; G.eventChoose(key); const r = ev0 && ev0.result; if (S.event === ev0) G.eventDone(); return r; };'
  + 'const actKey = (bid, re) => (DY.bldList(bid).find((a) => re.test(a.label)) || {}).k;'
  + 'const give = (k, n) => G._debug.addItem({ k, n });'
  + 'const cleanPack = () => { S.pack = S.pack.map(() => null); };'
  + 'const giveYi = (sev) => { const x = SK.X(true); x.cur.yi = { sev: sev || "light", day: G.dayOf(S.t), how: "plague" }; };'
  + 'const offOf = (town) => { const M = DY.X().mods, keepM = M.slice(); const a = DY.recompute().P[town]; DY.X().mods = M.filter((m) => m.k !== "evtOff"); const b = DY.recompute().P[town]; DY.X().mods = keepM; DY.recompute(); return Math.round((a - b) * 100) / 100; };';
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const errs = [];
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0');
  await page.waitForFunction(() => window.SHL && window.SHL_PLAGUE);

  // ================= 資料與觸發（5.1.1） =================
  const a0 = await ev(page, `const B = D.EVT_BIG.plague, W = B.when; G._debug.setNoise(false);
    const r = { days: B.stages.map((s) => s.days), ks: B.stages.map((s) => s.k), towns: W.towns, gap: W.gap, nb: W.notBefore, base: W.p.base, cap: W.p.cap };
    // 每日機率：灰窯春 0.0025、夏 0.005、冬 0.00125；受創中 ×2；颶風過後 ×3（夾 0.03）
    const pd = (d) => Math.round(EVT.pOf('plague', 'huiyao', d) * 1e5) / 1e5;
    r.spring = pd(10); r.summer = pd(40); r.winter = pd(100);
    S.world.hurt.huiyao = 40; r.hurt = pd(40); S.world.hurt.huiyao = 0;
    // 閘門：開局前 20 日不擲；進行中、結束後 60 日（時疫）與 20 日（任何隨機大事件）不擲
    EVT.X().big = []; EVT.X().cd = {}; const keepP = W.p.base; W.p.base = 1; W.p.cap = 1;
    day(19); r.before20 = EVT.live().length; day(20); r.at20 = EVT.live().map((e) => e.key + '@' + e.town + '@' + e.born);
    EVT.X().big = []; EVT.X().cd = { plague: 90 }; day(80); r.gapBlock = EVT.live().length; day(91); r.gapOk = EVT.live().length;
    W.p.base = keepP; W.p.cap = 0.03; EVT.X().big = []; EVT.X().cd = {};
    r.flee = !!DY.ROAD.ev_plague_flee && DY.ROAD.ev_plague_flee.weight({ edges: [{ a: 'huiyao', b: 'yizhan' }] });
    r.sym = D.ROUTE.SYMPTOMS.yi && D.ROUTE.SYMPTOMS.yi.sick; r.symW = D.ROUTE.HEAL.symW.yi;
    r.yi = window.SHL_SICK_DATA.LIST.yi.cure; r.order = window.SHL_SICK_DATA.ORDER.slice(-1)[0];
    return r;`);
  check('[5.1.2] 六個階段：先兆 2、初起 3、蔓延 6、高峰 4、消退 5、疫後 5（共 25 日）', a0.days.join() === '2,3,6,4,5,5' && a0.ks.join() === 'omen,onset,spread,peak,wane,after', a0);
  check('[5.1.1] 灰窯或渡陰；每日 0.0025 × 季節（春 1、夏 2、冬 0.5）× 受創 2…，上限 0.03；區內兩次時疫隔 60 日、開局 20 日內不生', a0.towns.join() === 'huiyao,duyin' && a0.spring === 0.0025 && a0.summer === 0.005 && a0.winter === 0.00125 && a0.hurt === 0.01 && a0.cap === 0.03 && a0.gap === 60 && a0.nb === 20, a0);
  check('[5.1.1] 閘門：機率強制成 1 時第 19 日不生、第 20 日在灰窯生；60 日間隔內不生、過了才生', a0.before20 === 0 && a0.at20.length === 1 && /^plague@huiyao@20$/.test(a0.at20[0]) && a0.gapBlock === 0 && a0.gapOk === 1, a0);
  check('[5.1.4] 第六種病「時疫」：涼為主、帶化毒、中以上；平常行醫抽不到（權重 0）；沒有時疫時路上不會有「逃疫的人」', a0.yi.main === 'liang' && a0.yi.all.join() === 'liang,huadu' && a0.yi.min === '中' && a0.order === 'yi' && a0.sym === 'yi' && !a0.symW && a0.flee === 0, a0);

  // ================= 驗收 6：不介入 =================
  const a6 = await ev(page, `G._debug.noSick(true); inTown('duyin'); const e = fresh('huiyao', 30, 0.99); const st = [], deaths = []; let seatD = 0;
    const f = TM.on('npc.death', (x) => { if (x.cause === 'plague') deaths.push(x); });
    const r0 = { alias: null };
    for (let d = 31; d <= 55; d++) { day(d); const x = EVT.live()[0]; st.push(x ? x.stage : '-'); if (d === 33) r0.alias = (D.SITE_ALIAS['GD-08'] || []).join(); if (x) r0.peak = Math.max(r0.peak || 0, x.d.sick); if (x) r0.d = JSON.parse(JSON.stringify(x.d)); }
    TM.off('npc.death', f);
    const h = EVT.X().hist.slice(-1)[0], mods = DY.X().mods.filter((m) => m.k === 'evtOff' && m.town === 'huiyao' && m.until >= 55).map((m) => [m.P, m.until]);
    return Object.assign(r0, { st, h, cases: r0.d.cases, dead: deaths.length, mods, off: offOf('huiyao'), mig: DY.X().mods.filter((m) => m.k === 'npcMigrate').map((m) => [m.town, m.v, m.until]), migMul: TM.modMul('npc.migrateMult', { town: 'huiyao' }),
      ruin: DY.X().queue.some((q) => q.kind === 'ruin' && q.why === 'plague'), aliasAfter: D.SITE_ALIAS['GD-08'] || null, gr: deaths.filter((x) => x.grave).length });`);
  const stCount = [0, 1, 2, 3, 4, 5].map((i) => a6.st.filter((s) => s === i).length + (i === 0 ? 1 : 0)); // 第 30 日開始那天算先兆
  check('[驗收 6] 不介入、不設卡：總病人 59 ± 1、死者 12 ± 2（高峰時臥病約 28）', Math.abs(a6.cases - 59) <= 1 && Math.abs(a6.dead - 12) <= 2 && Math.abs(a6.peak - 27.6) < 1.5, { cases: a6.cases, dead: a6.dead, peak: a6.peak });
  check('[驗收 6] 走完六階段 25 日：第 30–54 日，第 55 日結束；各階段天數照資料', stCount.join() === '2,3,6,4,5,5' && a6.st[a6.st.length - 1] === '-' && a6.h.day === 55, { stCount, st: a6.st });
  check('[驗收 6] 結局「慘」：ΔP* −3 十五日；遷出 ×1.3 三十日；該區生一處災後廢墟；世間誌大事一行', a6.h.result === 'grim' && a6.mods.some((m) => m[0] === -3 && m[1] === 69) && a6.off === -3 && a6.mig.some((m) => m[0] === 'huiyao' && m[1] === 1.3 && m[2] === 84) && a6.migMul === 1.3 && a6.ruin && /^灰窯鎮時疫止（慘）。死 \d+ 人，你治好 0 人。$/.test(a6.h.line), { h: a6.h, mods: a6.mods, off: a6.off, mig: a6.mig, ruin: a6.ruin });
  check('[5.1.5] 灰窯救苦棚 GD-08：疫期內是別名（指到窯神廟），疫後拿掉', a6.alias === 'huiyao,hy_shrine' && a6.aliasAfter === null, [a6.alias, a6.aliasAfter]);

  // ================= 驗收 7：每天治 4 人（真的在疫棚下藥） =================
  const a7 = await ev(page, `G._debug.noSick(true); cleanPack(); const fav0 = FV.of('huiyao'); const T0 = K.townOf('huiyao').T = 500; const sil0 = S.silver;
    const e = fresh('huiyao', 130, 0.99); const r = { cures: [], deaths: 0, favDay: [] }; const f = TM.on('npc.death', (x) => { if (x.cause === 'plague') r.deaths++; });
    for (let d = 131; d <= 155; d++) {
      day(d); const x = EVT.live()[0]; if (!x) continue;
      if (d >= 133 && x.stage >= 1 && x.stage <= 4) {
        inTown('huiyao', 'hy_shrine', 9); keep(); give('pill_wen', 6); const v0 = FV.of('huiyao'); let n = 0, tries = 0;
        const key = actKey('hy_shrine', /〔時疫〕看病/);
        while (n < 4 && tries < 8 && x.d.sick >= 0.5) { tries++; const t = act('hy_shrine', key); if (/好轉/.test(t || '')) n++; keep(); }
        r.cures.push(n); r.favDay.push(Math.round((FV.of('huiyao') - v0) * 10) / 10); cleanPack();
      }
    }
    TM.off('npc.death', f);
    r.h = EVT.X().hist.slice(-1)[0]; r.title = EVT.X().title; r.favLog = (S.favor.log.huiyao || []).filter((x) => x[2] === 'plague'); r.paid = S.silver - sil0; r.T = 500 - K.townOf('huiyao').T;
    r.tendLog = S.log.filter((l) => /鎮衙付了 4 兩/.test(l.text)).length; return r;`);
  check('[驗收 7] 從初起起每天在疫棚治 4 人：死者 ≤ 2，結局「控住」', a7.h && a7.h.result === 'held' && a7.deaths <= 2, { h: a7.h, deaths: a7.deaths, cures: a7.cures.join() });
  check('[驗收 7] 治好 ≥ 10 人：稱號「疫中郎中」30 日、地方好感 +5（不受每日上限）', a7.title && a7.title.name === '疫中郎中' && a7.title.until === a7.h.day + 29 && a7.favLog.some((x) => x[1] === 5), { title: a7.title, favLog: a7.favLog });
  check('[5.1.5、5.1.10] 不是社員：鎮衙每治好一位付 4 兩（從財庫 T 出）；疫區好感每日最多 +4', a7.paid > 0 && a7.paid === a7.cures.reduce((x, y) => x + y, 0) * 4 && Math.max(...a7.favDay) <= 4 && Math.max(...a7.favDay) >= 3, { paid: a7.paid, T: a7.T, favDay: a7.favDay.join() });

  // ================= 驗收 8：死者接 NPC =================
  const a8 = await ev(page, `G._debug.noSick(true); inTown('duyin');
    for (let i = 0; i < 40; i++) { const p = NPC._t.materialize('huiyao'); if (p) p.met = 1; }
    Object.values(NPC._t.people()).forEach((p) => { if (p.town === 'huiyao' && p.status === 'res') p.met = 1; });
    const out = []; const f = TM.on('npc.death', (x) => { out.push(Object.assign({ deadBefore: (EVT.live()[0] || { d: {} }).d.dead }, x)); });
    const e = fresh('huiyao', 230, 0.99);
    for (let d = 231; d <= 255; d++) { day(d); const x = EVT.live()[0]; if (x && x.stage >= 1) x.d.base = [0, 2, 4, 6, 1, 0][x.stage] * 4; } // 重疫：每日新病人 ×4
    TM.off('npc.death', f);
    const pl = out.filter((x) => x.cause === 'plague'), seats = pl.filter((x) => x.seat), np = NPC._t.np();
    const gr = pl.map((x) => np.graves.find((g) => g.id === x.grave)).filter(Boolean);
    const ch = window.SHL.state.world.chron.filter((c) => c.cause === 'plague');
    S.overlay = 'journal'; S.journalTab = 'npc'; G._k.emit(); const jt = (document.querySelector('[data-testid=npc-chron]') || {}).textContent || '';
    S.overlay = null;
    return { n: pl.length, seats: seats.map((x) => [x.seat, x.deadBefore]), fixed: seats.filter((x) => D.SEATS[x.seat].fixed).length, graves: gr.length, plagueGr: gr.filter((g) => g.plague && g.npcRef.cause === 'plague').length, over: np.graveOver,
      chron: ch.length, metDead: pl.filter((x) => { const p = NPC._t.people()[x.pid]; return x.seat || (p && p.met); }).length, resDead: pl.filter((x) => !x.seat).length, str: D.NPC_STR.cause.plague, jt: /死於時疫/.test(jt), all: out.length };`);
  check('[驗收 8] 重疫（新病人 ×4）：死者裡有職位的人最多 1 位、不碰 fixed，而且只在死者 ≥ 6 之後', a8.n >= 20 && a8.seats.length <= 1 && a8.fixed === 0 && a8.seats.every((s) => s[1] > 6), a8);
  check('[驗收 8] 每位死者都長墳（墳場滿了照現行送義莊），墳有 plague: true、死因 plague', a8.graves + a8.over >= a8.n && a8.graves === a8.plagueGr && a8.graves > 0, { n: a8.n, graves: a8.graves, plague: a8.plagueGr, over: a8.over });
  check('[驗收 8] 世間誌：見過面的、有職位的死者寫「死於時疫」（STR.cause.plague），記事頁看得到', a8.str === '死於時疫' && a8.chron >= 1 && a8.jt, { chron: a8.chron, str: a8.str, jt: a8.jt });

  // ================= 驗收 9：設卡（只管出城） =================
  const a9 = await ev(page, `G._debug.noSick(true); cleanPack(); const e = fresh('huiyao', 330, 0); for (let d = 331; d <= 335; d++) day(d); keep();
    const r = { stage: e.stage, gate: e.d.gate };
    inTown('huiyao', null, 9); giveYi(); S.dest = 'yizhan'; const t0 = S.t; G.travel(); r.blocked = S.loc === 'huiyao' && S.t === t0; r.blockLog = S.log.slice(-1)[0].text;
    // 偷出城失敗：記 break_quarantine（善惡、盤查罪名）
    const F = D.LAW.CHECK.flee, keepF = Object.assign({}, F); Object.assign(F, { a: -9, lo: 0, hi: 0 });
    inTown('huiyao', 'hy_board', 10); const k = actKey('hy_board', /偷出城/); r.sneakKey = k; DY.openBld(); G.eventChoose(k); r.check = S.event && S.event.law; r.checkCharges = S.event && (S.event.charges || []).map((c) => c.id);
    const w0 = LAW.wantedOf('wang').w; LAW.choose('c_accept'); r.dw = LAW.wantedOf('wang').w - w0; r.karma = S.karma.log.filter((x) => x.id === 'break_quarantine').map((x) => [x.dk, x.seen]);
    S.event = null; Object.assign(F, { a: 9, lo: 1, hi: 1 });
    inTown('huiyao', 'hy_board', 11); DY.openBld(); G.eventChoose(actKey('hy_board', /偷出城/)); r.sneakOk = S.event && S.event.result; G.eventDone(); S.dest = 'yizhan'; S.scene = 'map'; G.travel(); r.outLoc = S.loc !== 'huiyao'; Object.assign(F, keepF);
    r.karma2 = S.karma.log.filter((x) => x.id === 'break_quarantine').map((x) => [x.dk, x.seen]);
    // 沒病：驗身 0.5 小時
    delete SK.X(true).cur.yi; S.event = null; inTown('huiyao', null, 12); S.dest = 'yizhan'; const p = G.travelPreview('yizhan'), t1 = S.t; G.travel(); r.dt = S.t - t1; r.hours = p.hours; r.checked = S.log.some((l) => /出城驗身/.test(l.text) && l.t >= t1);
    // 進城不管：從驛站帶病走回灰窯照樣進得去
    S.event = null; S.wanted = {}; S.scene = 'map'; S.loc = 'yizhan'; giveYi(); S.dest = 'huiyao'; G.travel(); r.inOk = S.loc === 'huiyao'; delete SK.X(true).cur.yi;
    // 設卡效果：ΔP* 額外 −1（蔓延 −2，共 −3）、新病人 ×0.7
    const hk = () => { const L = []; DY.offHooks.forEach((f) => f(G.dayOf(S.t), (q) => { if (q.town === 'huiyao' && q.P) L.push(q.P); })); return L.sort().join(); };
    r.off = hk(); e.d.gate = false; r.offNoGate = hk(); e.d.gate = true;
    return r;`);
  check('[驗收 9] 蔓延第 1 日鎮衙設卡（擲骰 0 < 0.5）；設卡時身上有時疫不能出城（不花時間）', a9.stage === 2 && a9.gate === true && a9.blocked && /不准出城/.test(a9.blockLog), a9);
  check('[驗收 9] 偷出城失敗：照盤查流程，罪名 break_quarantine（王法 W +6）、善惡 −2（有人看見）', !!a9.sneakKey && a9.checkCharges && a9.checkCharges.join() === 'break_quarantine' && a9.dw === 6 && a9.karma.length === 1 && a9.karma[0][0] === -2 && a9.karma[0][1] === true, a9);
  check('[驗收 9] 偷出城成功：沒人看見（善惡 −1），出得去', /混了出去/.test(a9.sneakOk || '') && a9.outLoc && a9.karma2.length === 2 && a9.karma2[1][0] === -1 && a9.karma2[1][1] === false, a9);
  check('[驗收 9] 沒病的人出城驗身 0.5 小時；進城不管；設卡期間 ΔP* −3（蔓延 −2＋設卡 −1）', a9.checked && a9.dt === Math.round(a9.hours * 60) + 30 && a9.inOk && /-1/.test(a9.off) && /-2/.test(a9.off) && !/-1/.test(a9.offNoGate), { dt: a9.dt, hours: a9.hours, checked: a9.checked, inOk: a9.inOk, off: a9.off, offNoGate: a9.offNoGate });

  // ================= 驗收 10：清瘟散、黑市 =================
  const a10 = await ev(page, `const T = CR.K('yao'), RR = CR.recipe('yao', 'r_wen'); const mk = (n) => { const res = CR.compute('yao', [{ k: 'mint', n, q: 'white' }, { k: 'leech_gland', n: 1, q: 'white' }], 'water', 'wen'); const Pd = CR.product('yao', res, RR, 'white', [], null); return { res, it: Pd.plain ? { k: Pd.k, n: 1 } : { k: Pd.k, n: 1, m: Pd.m } }; };
    const a = mk(3), b = mk(4), ma = SK.medOf(a.it), mb = SK.medOf(b.it), shop = SK.medOf({ k: 'pill_wen', n: 1 });
    const r = { main: a.res.main, tier: a.res.tier, subs: a.res.subs, k: a.it.k, rid: a.it.m ? a.it.m.rid : 'plain', tier4: b.res.tier,
      light: SK.treat('yi', 'light', ma), severe: SK.treat('yi', 'severe', ma), severe4: SK.treat('yi', 'severe', mb), shop: SK.treat('yi', 'light', shop), anti: SK.treat('yi', 'light', SK.medOf({ k: 'antidote', n: 1 })),
      learn: RR.src.learn, rx: !!D.ITEMS.rx_r_wen, rxPrice: P.RX_PRICE };
    // 玩家自己吃清瘟散：輕症好、重症（中）降成輕症
    G._debug.noSick(true); cleanPack(); delete SK.X(true).cur.yi; giveYi('light'); give('pill_wen', 2); G.useItem(S.pack.findIndex((x) => x && x.k === 'pill_wen')); r.self = !SK.has('yi');
    giveYi('severe'); G.useItem(S.pack.findIndex((x) => x && x.k === 'pill_wen')); r.selfSev = SK.has('yi', 'light'); delete SK.X(true).cur.yi;
    // 疫期黑市：收購 ×2.2（藥鋪收購倍率 1.15 為基準）、賣出記 profiteer
    const e = fresh('huiyao', 430, 0.99); for (let d = 431; d <= 436; d++) day(d);
    const BL = window.SHL_BLACK, gid = Object.keys(D.BUILDINGS).find((x) => D.BUILDINGS[x].black === 'guishi'), sid = Object.keys(D.BUILDINGS).find((x) => D.BUILDINGS[x].black === 'stall');
    const wen = { k: 'pill_wen', n: 1 };
    r.blackBuy = Math.round(BL.buysHere(D.BUILDINGS[gid], wen) * 1000) / 1000; r.stallBuy = Math.round(BL.buysHere(D.BUILDINGS[sid], wen) * 1000) / 1000;
    const dd = []; const fd = TM.on('law.deed', (x) => dd.push([x.id, x.dk, x.seen])); BL.afterSell(wen, 1, 15, D.BUILDINGS[gid]); TM.off('law.deed', fd); r.prof = dd; // 鬼市在後巷（不是鎮）：沒人看見
    r.row = (S.shops[sid] || []).filter((x) => x.it.k === 'pill_wen').map((x) => [x.price, x.stock]);
    // 藥價（5.1.8）：蔓延 ×2、鄰鎮 ×1.2、收購 ×1.5；初起 ×1.5
    const pm = () => ({ hy: DY.priceMult('hy_apoth', 'mint'), dy: DY.priceMult('dy_apoth', 'leech_gland'), other: DY.priceMult('hy_apoth', 'herb_zx'), sell: DY.sellMult('hy_apoth', 'pill_wen'), anti: DY.priceMult('hy_apoth', 'antidote') });
    const on = pm(); e.stage = 1; const on1 = pm(); e.stage = 2; const big = EVT.X().big; EVT.X().big = []; const off = pm(); r.blackOff = BL.buysHere(D.BUILDINGS[gid], wen); EVT.X().big = big;
    const q = (a, b) => Math.round(a / b * 1000) / 1000;
    r.price = { hy: q(on.hy, off.hy), dy: q(on.dy, off.dy), other: q(on.other, off.other), sell: q(on.sell, off.sell), onset: q(on1.anti, off.anti), stage: e.stage }; r.priceOff = 1;
    return r;`);
  check('[驗收 10] 清瘟散照圖譜（薄荷 3＋蛭腺 1、水、文火）是「涼、中」、帶化毒；薄荷 4 份是「強」；只能學（不會自己悟出）', a10.main === 'liang' && a10.tier === '中' && a10.subs.includes('huadu') && a10.tier4 === '強' && a10.learn === false && a10.rx && a10.rxPrice === 30, a10);
  check('[驗收 10] 治輕症時疫、把重症降成輕症（強的治好重症）；解毒丸不夠（只有化毒）；自己吃也一樣', a10.light === 'cure' && a10.severe === 'light' && a10.severe4 === 'cure' && a10.shop === 'cure' && a10.anti === 'no' && a10.self && a10.selfSev, a10);
  check('[驗收 10] 疫期黑市收清瘟散 ×2.2（鬼市、岔口黑攤；平常不收），賣出記 profiteer（輕惡，沒人看見減半）', a10.blackBuy === 2.53 && a10.stallBuy === 2.53 && a10.prof.length === 1 && a10.prof[0][0] === 'profiteer' && a10.prof[0][1] === -1 && a10.blackOff === 0, a10);
  check('[5.1.8] 藥價：疫區藥鋪蔓延 ×2、初起 ×1.5、收購 ×1.5；鄰鎮藥鋪 ×1.2；別的藥不動；黑攤上架清瘟散（店價 × 3）', a10.price.hy === 2 && a10.price.onset === 1.5 && a10.price.sell === 1.5 && a10.price.dy === 1.2 && a10.price.other === 1 && a10.priceOff === 1 && a10.row.length === 1 && a10.row[0][0] === 32, a10.price);

  // ================= 玩家染疫、帶疫、波及（5.1.3、5.1.4） =================
  const a11 = await ev(page, `G._debug.noSick(false); cleanPack(); delete SK.X(true).cur.yi; const e = fresh('huiyao', 530, 0.99); for (let d = 531; d <= 538; d++) day(d);
    const r = { sick: e.d.sick, zone: TM.modOverride('sick.yiZone', { loc: 'huiyao' }), zoneDy: TM.modOverride('sick.yiZone', { loc: 'duyin' }), want: Math.min(0.25, 0.1 + 0.005 * e.d.sick) };
    // 在疫區待 8 小時：擲一次（每日最多一次）
    inTown('huiyao', null, 6); keep(); const x = SK.X(true); x.acc.yi = 0; x.yiDay = null; G._debug.passTime(8); r.rolled = x.yiDay === G.dayOf(S.t); r.acc = x.acc.yi;
    G._debug.passTime(8); r.again = x.acc.yi;
    // 帶疫進沒疫的鎮：10%（200 次）；路線預覽提示
    delete SK.X(true).cur.yi; giveYi(); let n = 0; const N = 400;
    for (let i = 0; i < N; i++) { e.d.sp = {}; e.d.spill = []; S.t += 7; DY.arrived('yizhan'); if (e.d.sp.yizhan) n++; }
    r.carry = n / N; e.d.sp = {}; e.d.spill = [];
    inTown('huiyao'); G.toMap(); S.dest = 'duyin'; G._k.emit(); r.hint = (document.querySelector('[data-testid=route-plague]') || {}).textContent || ''; S.dest = null;
    delete SK.X(true).cur.yi; G._k.emit(); S.dest = 'duyin'; G._k.emit(); r.hintNo = !document.querySelector('[data-testid=route-plague]'); S.dest = null;
    // 高峰沿官道波及（擲骰成功時）：波及版 初起 2 日每日 1 人、消退 3 日每日 0.5 人＝3.5 人；不設卡、不生疫棚
    G._debug.noSick(true); EVT.FN.plague.fx(e, { k: 'spill', p: 99 }, 538);
    r.spill = e.d.spill.slice(); day(539); inTown('duyin', 'dy_apoth'); r.board = DY.bldList('dy_apoth').filter((a) => /〔時疫〕(看病|施藥|收屍)/.test(a.label)).length; r.zoneSpill = TM.modOverride('sick.yiZone', { loc: 'duyin' }) > 0; for (let d = 540; d <= 545; d++) day(d);
    r.sp = Object.keys(e.d.sp).map((t) => [t, e.d.sp[t].cases, e.d.sp[t].done]); r.spillAfter = e.d.spill.slice();
    return r;`);
  check('[5.1.4] 疫區 base＝min(0.25, 0.10 + 0.005 × 病人數)；不是疫區不擲', Math.abs(a11.zone - a11.want) < 1e-9 && a11.zoneDy === undefined, a11);
  check('[5.1.4] 在疫區每待滿 8 小時擲一次，每日最多一次', a11.rolled && a11.acc === 0 && a11.again === 0, { rolled: a11.rolled, acc: a11.acc, again: a11.again });
  check('[Q3 甲] 帶疫進沒疫的鎮約 10% 傳開（400 次）；路線預覽提示「你帶著病」，沒病不提示', a11.carry > 0.06 && a11.carry < 0.14 && /你帶著病/.test(a11.hint) && a11.hintNo, { carry: a11.carry, hint: a11.hint });
  check('[5.1.3] 高峰沿官道波及驛站、渡陰關：每處 3.5 人、5 日後收掉；波及的鎮沒有疫棚', a11.spill.join() === 'yizhan,duyin' && a11.sp.every((s) => Math.abs(s[1] - 3.5) < 1e-6 && s[2]) && a11.spillAfter.length === 0 && a11.board === 0 && a11.zoneSpill, a11);

  // ================= 懸壺社社員：診金、聲望、行醫入口的時疫病患；查井、勸封、施藥、收屍 =================
  const a12 = await ev(page, `G._debug.noSick(true); cleanPack(); inTown('huiyao', 'hy_apoth', 10); give('herb_zx', 6); R.open('xuanhu'); R.uiAct('ask:join'); R.uiAct('yes:join'); R.mem('xuanhu').rank = 1; S.overlay = null;
    const e = fresh('huiyao', 630, 0.99); const r = {};
    // 先兆：查井（1 小時）→ 新病人 ×0.8、設卡機率 +0.2；藥鋪掌櫃一句
    day(631); inTown('huiyao', 'hy_board', 9); const gp0 = PL.gateP(e), t0 = S.t; r.well = act('hy_board', actKey('hy_board', /查井/)); r.wellH = (S.t - t0) / 60; r.wellOk = e.d.well; r.gateP = Math.round((PL.gateP(e) - gp0) * 100) / 100;
    G.setTab(''); G.setTab('hy_apoth'); r.apoth = S.log.slice(-1)[0].text;
    // 初起：勸封成功 +0.3
    day(632); day(633); inTown('huiyao', 'hy_board', 9); S.prof.shuo = S.prof.shuo || { lv: 0, xp: 0 }; S.prof.shuo.lv = 100; S.attr.kou = 20; const gp1 = PL.gateP(e);
    for (let d = 633; d <= 634 && !e.d.urge; d++) { if (d > 633) { day(d); inTown('huiyao', 'hy_board', 9); } r.urge = act('hy_board', actKey('hy_board', /勸封/)); } r.gateP2 = Math.round((PL.gateP(e) - gp1) * 100) / 100;
    // 社徒在藥鋪學清瘟散
    inTown('huiyao', 'hy_apoth', 10); r.learn = act('hy_apoth', actKey('hy_apoth', /學清瘟散/)); r.known = CR.knownList('yao').includes('r_wen');
    // 行醫入口多 min(4, ceil(sick ÷ 5)) 位時疫病患
    if (G.dayOf(S.t) < 634) day(634); else day(635); r.sick = e.d.sick; r.pts = R.heal.patients('hy_apoth').filter((p) => p.syms[0] === 'yi').length; r.wantPts = Math.min(4, Math.ceil(e.d.sick / 5));
    // 疫棚看病：診金照行醫（收購價 × 1.5）、聲望 +1
    inTown('huiyao', 'hy_shrine', 9); keep(); give('pill_wen', 3); const rep0 = R.repOf ? R.repOf('xuanhu') : S.rep.xuanhu || 0, s0 = S.silver, sick0 = e.d.sick;
    let t = ''; for (let i = 0; i < 3 && !/好轉/.test(t); i++) t = act('hy_shrine', actKey('hy_shrine', /〔時疫〕看病/)) || '';
    r.tend = t; r.fee = S.silver - s0; r.wantFee = R.heal.feeOf({ k: 'pill_wen', n: 1 }, 'hy_apoth'); r.dSick = Math.round((sick0 - e.d.sick) * 100) / 100;
    // 行醫入口治一位時疫病患：也從病人數扣
    inTown('huiyao', 'hy_apoth', 10); give('pill_wen', 2); const pt = R.heal.patients('hy_apoth').find((p) => p.syms[0] === 'yi'); const c0 = e.d.curedByYou, k0 = e.d.sick;
    R.heal.give(pt.id, S.pack.findIndex((x) => x && x.k === 'pill_wen')); r.healCured = e.d.curedByYou - c0; r.healSick = Math.round((k0 - e.d.sick) * 100) / 100;
    // 施藥：藥量 +1；收屍：當天有死者才能做
    inTown('huiyao', 'hy_shrine', 11); give('pill_wen', 1); r.donate = act('hy_shrine', actKey('hy_shrine', /施藥/)); r.med = e.d.med;
    e.d.deadToday = 0; r.buryNo = act('hy_shrine', actKey('hy_shrine', /收屍/)); e.d.deadToday = 1; const tb = S.t; r.bury = act('hy_shrine', actKey('hy_shrine', /收屍/)); r.buryH = (S.t - tb) / 60; r.buried = e.d.buried;
    r.karma = S.karma.log.slice(-6).map((x) => x.id);
    G.setTab('hy_shrine'); DY.openBld(); r.shedText = S.event && S.event.dyn.text; G.eventDone();
    R.mem('xuanhu').rank = 1; return r;`);
  check('[5.1.2] 先兆查井（在鎮衙 1 小時）→ 早發現：設卡機率 +0.2；藥鋪掌櫃說看熱症的人多了', /死了一窩老鼠/.test(a12.well || '') && a12.wellH === 1 && a12.wellOk && a12.gateP === 0.2 && /熱症的人多了/.test(a12.apoth || ''), a12);
  check('[5.1.7] 勸封（說服成功）＋0.3；社徒在疫期可以在藥鋪學清瘟散（不必升階）', /說動/.test(a12.urge || '') && a12.gateP2 === 0.3 && /教給了你/.test(a12.learn || '') && a12.known, a12);
  check('[5.1.5] 社員：行醫入口每日多 min(4, ceil(病人 ÷ 5)) 位時疫病患；疫棚看病的診金照行醫（收購價 × 1.5）', a12.pts === a12.wantPts && a12.pts >= 1 && /好轉/.test(a12.tend) && a12.fee === a12.wantFee && a12.fee > 4 && a12.dSick === 1, a12);
  check('[5.1.5] 行醫入口治好的時疫病患也從病人數扣、記在你名下', a12.healCured === 1 && a12.healSick === 1, a12);
  check('[5.1.5] 施藥：藥量 +1（送藥，輕善）；收屍：當天有死者才能做、1 小時（收屍，中善）', /藥量 1 份/.test(a12.donate || '') && a12.med === 1 && /還沒有要收的屍/.test(a12.buryNo || '') && /抬去埋了/.test(a12.bury || '') && a12.buryH === 1 && a12.buried === 1 && a12.karma.includes('bury_corpse') && a12.karma.includes('give_potion') && /【疫棚】病人約/.test(a12.shedText || ''), a12);

  // ================= S11 逃疫的人、存檔、告知 =================
  const a13 = await ev(page, `G._debug.noSick(true); const e = fresh('huiyao', 730, 0.99); for (let d = 731; d <= 736; d++) day(d);
    const r = { w: DY.ROAD.ev_plague_flee.weight({ edges: [{ a: 'huiyao', b: 'yizhan' }] }), wFar: DY.ROAD.ev_plague_flee.weight({ edges: [{ a: 'duyin', b: 'poxiao' }] }) };
    const pool = DY.roadPool([{ a: 'huiyao', b: 'yizhan', road: true }], 'yizhan'); r.inPool = (pool || []).some((p) => p.key === 'ev_plague_flee');
    S.scene = 'map'; S.loc = 'huiyao'; DY.startRoad([{ key: 'ev_plague_flee', w: 1 }], 'yizhan', [{ a: 'huiyao', b: 'yizhan', road: true }]); r.title = S.event.dyn.title; r.text = S.event.dyn.text; r.opts = S.event.dyn.opts.map((o) => o.k).join();
    const f0 = e.d.flee; G.eventChoose('let'); r.let = e.d.flee - f0; G.eventDone(); r.arrived = S.loc;
    // 存檔讀回：階段、數字都不變
    inTown('huiyao'); G.save(); r.e = JSON.parse(JSON.stringify(e)); return r;`);
  check('[S11] 逃疫的人：只在時疫鄰邊的路上；選項讓他走、勸回、報卡；讓他走＝鄰鎮波及機率 +0.05', a13.w === 1 && a13.wFar === 0 && a13.inPool && a13.title === '逃疫的人' && /灰窯鎮/.test(a13.text) && a13.opts === 'let,back,report' && a13.let === 1 && a13.arrived === 'yizhan', a13);
  await page.goto(base + 'index.html?fx=0&walk=0'); await page.waitForFunction(() => window.SHL && window.SHL_PLAGUE);
  const a14 = await ev(page, `const e = EVT.live()[0]; return { e: JSON.parse(JSON.stringify(e || null)) };`);
  check('[4.5] 存檔讀回：時疫的階段、數字都不變', JSON.stringify(a14.e) === JSON.stringify(a13.e), { before: a13.e && a13.e.d, after: a14.e && a14.e.d });
  const a15 = await ev(page, `const e = EVT.live()[0]; S.t = 736 * 1440 + 9 * 60 - 1440; K.enterNode('huiyao'); G.setTab('hy_board'); G._k.emit(); window.SHL_BP.go('quest'); // UI-D：鎮衙沒掌櫃、還有說話／行會／地方／官府，先出小面板，照點委託榜那張卡
    const r = { card: (document.querySelector('[data-testid=evt-board-' + e.id + ']') || {}).textContent || '' };
    G.setTab(''); G._k.emit(); r.note = (document.querySelector('[data-testid=dyn-note]') || {}).textContent || '';
    r.pt = DY.mapPoints().filter((p) => p.state === 'evt').map((p) => p.icon + '|' + p.tip);
    S.overlay = 'journal'; S.journalTab = 'npc'; G._k.emit(); r.j = (document.querySelector('[data-testid=evt-live-' + e.id + ']') || {}).textContent || ''; S.overlay = null; G._k.emit();
    const ro = EVT.rumorOf(); r.rumor = ro ? EVT.rumor(ro, G._debug.addRumor).text : ''; return r;`);
  check('[4.7] 告知：委託板置頂告示（病人、死者、你治好幾人）、街上告示、地圖角標 n_dyn_ruin、記事「大事」、傳聞用階段的文字', /灰窯鎮・時疫/.test(a15.card) && /病人 \d+・死 \d+・你治好 \d+/.test(a15.card) && /〔大事〕時疫/.test(a15.note) && a15.pt.length === 1 && /^n_dyn_ruin\|灰窯鎮・時疫/.test(a15.pt[0]) && /時疫/.test(a15.j) && /灰窯鎮/.test(a15.rumor), a15);

  if (WANT_SHOTS) {
    await ev(page, `G.setTab('hy_board'); G._k.emit();`); await shot(page, 'devplague-01-board.png');
    await ev(page, `G.setTab('hy_shrine'); DY.openBld(); G._k.emit();`); await shot(page, 'devplague-02-shed.png');
    await ev(page, `G.eventDone(); S.overlay = null; G.toMap(); G._k.emit();`); await page.waitForTimeout(300); await shot(page, 'devplague-03-map.png');
    await ev(page, `K.enterNode('huiyao'); S.overlay = 'journal'; S.journalTab = 'npc'; G._k.emit(); const h = document.querySelector('[data-testid=evt-hist]'); if (h) h.previousElementSibling.scrollIntoView();`); await shot(page, 'devplague-04-journal.png');
    await ev(page, `S.overlay = null; G._k.emit();`);
  }

  check('console 0 error', errs.length === 0, errs.slice(0, 5));
  const fail = results.filter((r) => !r.ok).length;
  console.log('\n結果：' + (results.length - fail) + '/' + results.length + ' PASS' + (fail ? '，' + fail + ' FAIL' : ''));
  await browser.close(); srv.close();
  process.exit(fail ? 1 : 0);
})();
