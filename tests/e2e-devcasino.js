/* 《山海錄》DEV-CASINO-a 鬼市骰坊與湊廿一 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devcasino.js [--shots]
 *   --shots  另存 1280×720 截圖至 docs/evidence/shots-devcasino-1130/（環境變數 SHOTS_DIR 可覆寫）
 * DEV-CASINO-b 搖錢匣：9.3 第 3、4、7（另見 tools/sim_casino.js slot）、8、9、10 條的搖錢匣部分、an_slot；同桌排除 SHL_PIT.tonight()。
 * 依據：docs/specs/SPEC-CASINO.md 9.3 屬於 DEV-CASINO-a 的條目（1、2、3 湊廿一、4 湊廿一、5、6、9 淨贏、10 湊廿一、11、12），
 *       以及跟 DEV-ARENA-b 的交界（SHL_PIT.open 在的時候骰坊面板多一顆「下樓・鬥坑」）。
 * 規則的各種結果用「手排的牌」直接餵 SHL_BJ.run（牌序本身是種子定的，這裡驗規則，不靠運氣）。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve');

const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devcasino-1130');
const WANT_SHOTS = process.argv.includes('--shots');
const SEED = 20261130;
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
async function shot(page, name) {
  if (!WANT_SHOTS) return;
  await page.waitForTimeout(150);
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, name), clip: { x: 0, y: 0, width: 1280, height: 720 } });
  console.log('SHOT  ' + path.relative(ROOT, path.join(SHOTS, name)));
}

const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k, CS = window.SHL_CASINO, BJE = window.SHL_BJ, BK = window.SHL_BLACK, N = window.SHL_NPC; let S = G.state;'
  + 'const lastLog = (n) => S.log.slice(-(n || 1)).map((l) => l.text).join("｜");'
  + 'const night = (d) => { S.t = d * 1440 + 21 * 60; }; const noon = (d) => { S.t = d * 1440 + 11 * 60; };'
  + 'const inDice = () => { S.combat = null; S.event = null; S.overlay = null; S.townTab = null; K.enterNode("houxiang"); G.setTab("hx_dice"); return S.townTab === "hx_dice"; };'
  + 'const fresh = () => { S.casino = null; S.hostility = {}; BK.X().exposeUntil = -1; BK.X().rep = 0; S.silver = 500; };'
  + 'const wd = () => G.Time.wdayOf(S.t);'
  + 'G._debug.calmWx(true); G._debug.forceWeather("clear");';
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const errs = [];
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0');
  await page.waitForFunction(() => window.SHL && window.SHL.state && window.SHL.state.scene === 'town');

  // ================= 載入 =================
  const a0 = await ev(page, `return { cs: !!CS, ui: !!window.SHL_CASINO_UI, bld: D.BUILDINGS.hx_dice && D.BUILDINGS.hx_dice.place, seat: !!D.SEATS.seat_hx_dice, alias: D.SITE_ALIAS['GD-39'], act: N.actCls('casino_seat'), ways: Object.keys(D.CASINO_WAYS) };`);
  check('[載入] 骰坊在後巷、骰爺有職位、GD-39 別名、casino_seat 登記 adult', a0.cs && a0.ui && a0.bld === 'houxiang' && a0.seat && a0.alias.join() === 'duyin,hx_dice' && a0.act === 'adult', a0);

  // ================= 驗收 1：GD-39、白天、追殺值、揭發歇業 =================
  const a1 = await ev(page, `fresh(); night(6); K.enterNode('duyin'); S.scene = 'map'; G.selectDest('GD-39'); const r = { loc: S.loc, tab: S.townTab };
    noon(7); const d0 = CS.deal(10); r.day = lastLog(); r.dayDeal = d0;
    night(7); S.hostility = { black: 5 }; r.hDeal = CS.deal(10); r.h = lastLog(); S.hostility = {};
    BK.X().exposeUntil = wd(); r.eDeal = CS.deal(10); r.e = lastLog(); r.eOpen = G.isOpen('hx_dice'); BK.X().exposeUntil = -1;
    r.ok = CS.deal(10); r.n = CS.X().bj.n; return r;`);
  check('[驗收 1] 點 GD-39：前往渡陰關後巷並打開骰坊', a1.loc === 'houxiang' && a1.tab === 'hx_dice', a1);
  check('[驗收 1] 白天「骰坊白天不開。」', !a1.dayDeal && a1.day === '骰坊白天不開。', a1.day);
  check('[驗收 1] 追殺值 > 0 不讓玩', !a1.hDeal && /帳還沒清/.test(a1.h), a1.h);
  check('[驗收 1] 揭發後歇業「風頭緊，今晚不開。」', !a1.eDeal && a1.e === '風頭緊，今晚不開。' && !a1.eOpen, a1.e);
  check('[驗收 1] 晚上能下注', a1.ok && a1.n === 1, a1);
  await ev(page, `fresh(); night(8); inDice(); G.setOverlay('casino_bj'); K.emit();`);
  await page.waitForTimeout(100);
  const ui0 = await page.evaluate(() => ({ split: /分牌<\/button>|保險<\/button>/.test(document.querySelector('.overlay').innerHTML), btns: ['bj-deal', 'bj-hit', 'bj-stand', 'bj-double', 'bj-bet'].every((t) => document.querySelector('[data-testid=' + t + ']')) }));
  check('[驗收 2] 牌桌有發牌、要牌、停牌、加倍、押注；沒有分牌、保險鈕', ui0.btns && !ui0.split, ui0);

  // ================= 驗收 2：規則（手排的牌） =================
  // 牌：么=0、二=1…十=9、吏=10；發牌順序：一家、二家、你、四家、莊明；再一輪到莊暗；之後一家、二家照打法、你、四家、莊補
  const a2 = await ev(page, `const cfg = D.CASINO.dy.bj, E = [null, null, null], c = (v) => v - 1;
    const R = (cards, bet, acts) => BJE.run(cards.concat(Array(30).fill(c(2))), E, bet, acts, cfg);
    const r = {};
    r.soft = BJE.tot([0, c(6)]).t === 17 && BJE.tot([0, c(6)]).soft && BJE.tot([0, c(6), c(10)]).t === 17 && BJE.tot([0, 0]).t === 12 && BJE.tot([10, 11, 12]).t === 30;
    // 你 10＋7＝17 停；莊 6＋10＝16 補到 6＋10＋2＝18：你輸
    r.stand = R([c(10), c(6), c(7), c(10)], 10, 'S'); r.standOk = r.stand.done && r.stand.how[2] === 'lose' && r.stand.ret[2] === 0;
    // 你 5＋6 要一張 10＝21；莊 10＋7＝17 停：你贏，拿回 ×2
    r.hit = R([c(5), c(10), c(6), c(7), c(10)], 10, 'H'); r.hitOk = r.hit.done && BJE.tot(r.hit.H[2]).t === 21 && r.hit.how[2] === 'win' && r.hit.ret[2] === 20;
    // 加倍：你 5＋6、加倍拿 9 ＝20；莊 10＋7：贏 ×2 的兩倍
    r.dbl = R([c(5), c(10), c(6), c(7), c(9)], 10, 'D'); r.dblOk = r.dbl.done && r.dbl.dbl[2] && r.dbl.H[2].length === 3 && r.dbl.ret[2] === 40 && r.dbl.stake[2] === 20;
    // 莊軟 17 要補：莊 么＋6（軟 17）；你 10＋10 停 → 莊補 2＝19（軟）停：你輸
    r.s17 = R([c(10), 0, c(10), c(6), c(2)], 10, 'S');
    // 硬 17 停：莊 10＋7
    r.h17 = R([c(10), c(10), c(10), c(7)], 10, 'S'); r.h17Ok = r.h17.D.length === 2 && r.h17.how[2] === 'win';
    // 天生：押 3 → 3 × 2.2 ＝6.6 往下取到 6.5
    r.bj = R([0, c(9), 10, c(7)], 3, ''); r.bjOk = r.bj.done && r.bj.how[2] === 'bj' && r.bj.ret[2] === 6.5;
    // 平手退本：你 10＋8 停；莊 10＋8
    r.push = R([c(10), c(10), c(8), c(8)], 10, 'S'); r.pushOk = r.push.how[2] === 'push' && r.push.ret[2] === 10;
    // 你爆就輸（莊也爆也一樣）：你 10＋6 要 10 爆；莊 10＋6 補 10 爆
    r.bust = R([c(10), c(10), c(6), c(6), c(10), c(10)], 10, 'H'); r.bustOk = BJE.tot(r.bust.H[2]).t > 21 && BJE.tot(r.bust.D).t > 21 && r.bust.ret[2] === 0;
    // 莊明牌么、暗牌十點：天生廿一直接收，你只輸原注、不能再動
    r.dbj = R([c(9), 0, c(8), c(10)], 10, 'D'); r.dbjOk = r.dbj.dBJ && r.dbj.done && r.dbj.ret[2] === 0 && r.dbj.H[2].length === 2;
    return { soft: r.soft, standOk: r.standOk, hitOk: r.hitOk, dblOk: r.dblOk, s17Ok: r.s17.D.length === 3 && BJE.tot(r.s17.D).t === 19 && r.s17.how[2] === 'win', h17Ok: r.h17Ok, bjOk: r.bjOk, pushOk: r.pushOk, bustOk: r.bustOk, dbjOk: r.dbjOk, s17D: r.s17.D };`);
  check('[驗收 2] 點數：么 1 或 11（軟）、吏將王 10', a2.soft);
  check('[驗收 2] 停牌、比莊小就輸', a2.standOk);
  check('[驗收 2] 要牌、比莊大拿回 ×2', a2.hitOk);
  check('[驗收 2] 加倍：再付一倍、只再拿一張、贏拿回 ×4', a2.dblOk);
  check('[驗收 2] 莊軟 17 要補、硬 17 停', a2.s17Ok && a2.h17Ok, a2.s17D);
  check('[驗收 2] 天生廿一 ×2.2 往下取到 0.5（押 3 拿回 6.5）', a2.bjOk);
  check('[驗收 2] 平手退本', a2.pushOk);
  check('[驗收 2] 你爆就輸（莊也爆）', a2.bustOk);
  check('[規則] 莊明牌么先看暗牌：天生就直接收、只輸原注', a2.dbjOk);

  // ================= 驗收 3：防刷 =================
  const a3 = await ev(page, `fresh(); night(9); inDice(); const snap = JSON.stringify(S.casino), base = JSON.stringify(S.silver); const out = [];
    for (let i = 0; i < 20; i++) { S.casino = JSON.parse(snap); S.silver = 500; CS.deal(2 + (i % 19)); if (i % 3 === 1) { K.enterNode('duyin'); inDice(); } if (i % 5 === 2) S.t += 30; const v = CS.view(CS.X()); out.push(JSON.stringify([v.H, v.D.slice(0, 1)])); }
    S.casino = JSON.parse(snap); const rng0 = S.rng; CS.deal(10); CS.stand(); const rngSame = S.rng === rng0;
    const seedA = CS.deckSeed('bj:dy', 9, 1), seedB = CS.deckSeed('bj:dy', 10, 1);
    return { same: new Set(out).size === 1, rngSame, diffNight: seedA !== seedB };`);
  check('[驗收 3] 同一晚第 n 把：押多少、離開再回、晚點再來，牌序都一樣（20 次）', a3.same, a3);
  check('[驗收 3] 換一晚就不一樣；下注、停牌不吃 S.rng', a3.diffNight && a3.rngSame, a3);
  // 打到一半重新載入：接著打同一疊牌
  let mid = null;
  for (let tries = 0; tries < 30 && !mid; tries++) {
    mid = await ev(page, `fresh(); night(11 + ${tries}); inDice(); CS.deal(10); const c = CS.X(), v = CS.view(c); if (!v.turn) return null; K.commit(); return { H: v.H[2], n: c.bj.n, silver: S.silver, day: 11 + ${tries} };`);
  }
  await page.goto(base + 'index.html?seed=' + SEED + '&fx=0&walk=0');
  await page.waitForFunction(() => window.SHL && window.SHL.state);
  const a3b = await ev(page, `const c = CS.X(), v = CS.view(c); return { H: v && v.H[2], turn: v && v.turn, n: c.bj.n, silver: S.silver };`);
  check('[驗收 3] 打到一半重新載入，接著打同一疊牌', !!mid && a3b.turn && JSON.stringify(a3b.H) === JSON.stringify(mid.H) && a3b.n === mid.n && a3b.silver === mid.silver, { mid, a3b });
  const a3c = await ev(page, `G.setTab('hx_dice'); const s0 = S.silver; const ok = CS.stand(); const c = CS.X(); return { ok, done: c.bj.hand.done, back: S.silver - s0 };`);
  check('[驗收 3] 重開後停牌照常結算', a3c.ok && a3c.done, a3c);

  // ================= 驗收 4：押注範圍、聲望上限、第 41 把、每把 5 分鐘 =================
  const a4 = await ev(page, `fresh(); night(40); inDice(); const r = {};
    r.lo = CS.deal(1); r.hi = CS.deal(21); r.max0 = CS.betMax(); BK.X().rep = 10; r.max1 = CS.betMax(); r.hi50 = CS.deal(50); CS.stand(); CS.hit(); CS.stand(); BK.X().rep = 0;
    const t0 = S.t; const c = CS.X(); c.bj.hand.done = true; CS.deal(2); r.mins = S.t - t0; c.bj.hand.done = true;
    c.bj.n = 40; r.h41 = CS.deal(2); r.full = lastLog(); return r;`);
  check('[驗收 4] 押注 2–20：押 1、押 21 都不收', !a4.lo && !a4.hi && a4.max0 === 20, a4);
  check('[驗收 4] 黑水聲望 10：上限 50', a4.max1 === 50 && a4.hi50, a4);
  check('[驗收 4] 每把 +5 分鐘', a4.mins === 5, a4.mins);
  check('[驗收 4] 第 41 把按不了：「荷官收牌：今晚這桌散了。」', !a4.h41 && a4.full === '荷官收牌：今晚這桌散了。', a4.full);

  // ================= 驗收 5：同桌 ≥ 18 歲（放一個 15 歲的渡陰居民進候選） =================
  const a5 = await ev(page, `fresh(); const P = N._t.people(); const any = Object.keys(P).map((k) => P[k]).find((p) => p.town === 'duyin' && p.status === 'res');
    const kid = Object.assign(JSON.parse(JSON.stringify(any)), { pid: 99901, born: G._k.dayOf(S.t) - 15 * 120 - 5, status: 'res', seat: null }); P[99901] = kid;
    const kidAge = N.ageOf(kid);
    // 所有渡陰居民都變成 15 歲以下以外的人也保留；跑 200 晚實際的座位
    const seen = []; for (let d = 100; d < 300; d++) { night(d); P[99901] = kid; S.casino = null; CS.X(); S.silver = 500; inDice(); CS.deal(2); CS.seatList().forEach((o) => { if (o && o.pid) seen.push(o.pid); }); }
    const scan = N.scanList('casino_seat', (i) => CS.townList(), 50);
    const ages = seen.map((pid) => N.ageOf(P[pid]));
    delete P[99901];
    return { kidAge, hit: seen.includes(99901), n: seen.length, minAge: Math.min.apply(null, ages), scanOk: scan.ok, scanPeople: scan.people, kinds: [...new Set(seen)].length };`);
  check('[驗收 5] 15 歲的渡陰居民放進候選，200 晚都抽不到', a5.kidAge === 15 && !a5.hit && a5.n > 50, a5);
  check('[驗收 5] 同桌的渡陰居民都 ≥ 18 歲；SHL_NPC.scanList 沒有孩童與 16–17 歲', a5.minAge >= 18 && a5.scanOk && a5.scanPeople > 0, a5);

  // ================= 驗收 6：熟識 +1（多把也只 +1）；善惡、W、黑水聲望、名聲都不變 =================
  const a6 = await ev(page, `fresh(); let d = 400, o = null; for (; d < 460; d++) { night(d); S.casino = null; inDice(); CS.deal(2); o = CS.seatList().find((x) => x && x.pid); if (o) break; }
    if (!o) return { none: true }; const P = N._t.people(), p = P[o.pid];
    // 這一晚重來：先記下前值，再打 6 把
    S.casino = null; p.met = 0; delete p.rl; const f0 = N.rel(o.pid).fam, k0 = S.karma.k, w0 = JSON.stringify(S.wanted), r0 = BK.X().rep, fm0 = JSON.stringify(S.fame || null), met0 = p.met; p.seen = -1;
    for (let i = 0; i < 6; i++) { const c = CS.X(); if (c.bj.hand && !c.bj.hand.done) CS.stand(); CS.deal(2); if (CS.X().bj.hand && !CS.X().bj.hand.done) CS.stand(); }
    return { pid: o.pid, fam: N.rel(o.pid).fam - f0, met: p.met - met0, karma: S.karma.k === k0, w: JSON.stringify(S.wanted) === w0, rep: BK.X().rep === r0, fame: JSON.stringify(S.fame || null) === fm0, n: CS.X().bj.n, stillSeated: CS.seatList().some((x) => x && x.pid === o.pid) };`);
  check('[驗收 6] 跟同桌的渡陰居民打一晚：熟識 +1（6 把也只 +1）', !a6.none && a6.fam === 1 && a6.met === 1, a6);
  check('[驗收 6] 善惡、W、黑水聲望、名聲都不變', a6.karma && a6.w && a6.rep && a6.fame, a6);

  // ================= 7.1 骰爺：當晚賭過一把算交易 =================
  const a7 = await ev(page, `fresh(); night(470); const boss = N.holderOf('np_diye'); boss.met = 0; delete boss.rl; inDice(); const f0 = N.rel(boss.pid).fam; CS.deal(2); const f1 = N.rel(boss.pid).fam; if (!CS.X().bj.hand.done) CS.stand(); CS.deal(2); return { d1: f1 - f0, d2: N.rel(boss.pid).fam - f1 };`);
  check('[7.1] 骰爺：當晚賭過一把熟識 +1（交易；第二把不再加）', a7.d1 === 1 && a7.d2 === 0, a7);

  // ================= 驗收 9：淨贏 ≥ 150 → 世間誌一行、骰爺記住、盯梢 =================
  const a9 = await ev(page, `fresh(); night(480); inDice(); const boss = N.holderOf('np_diye'); boss.met = 0; delete boss.rl; const f0 = N.rel(boss.pid).fam; CS.deal(2); const c = CS.X(); if (!c.bj.hand.done) CS.stand();
    c.net = 149; c.bj.hand = { bet: 20, acts: '', seats: c.bj.seats.map((x) => x.slice()), done: false };
    // 找一把會贏的牌：往後試 n
    let won = false; for (let n = c.bj.n; n < 39 && !won; n++) { c.bj.n = n; c.net = 149; c.bj.hand = null; c.big = -1; const s0 = S.silver; CS.deal(2); if (!c.bj.hand.done) CS.stand(); won = c.net >= 150; }
    const ch = S.world.chron.slice(-3).map((r) => r.ev + ':' + r.name);
    return { won, big: c.big === wd(), watch: c.watch, day: K.dayOf(S.t), chron: ch.some((x) => /^casino_big:/.test(x)), journal: /在鬼市骰坊一晚大贏/.test(N.journalHtml()), fam: N.rel(boss.pid).fam - f0 };`);
  check('[驗收 9] 一晚淨贏 ≥ 150：世間誌一行', a9.won && a9.big && a9.chron && a9.journal, a9);
  check('[7.1] 大贏：骰爺熟識 +5（另有交易 +1）', a9.fam === 6, a9.fam);
  // 盯梢：之後 3 日身上 ≥ 100 兩離開渡陰關，25% 被兩個 bandit 攔下（世間擲骰，固定種子可重現）
  const runWatch = `S.casino.dy.watch = K.dayOf(S.t) + 3; S.casino.dy.wn = 0; const out = [];
    for (let i = 0; i < 12; i++) { night(481); S.combat = null; S.event = null; S.overlay = null; S.townTab = null; K.enterNode('duyin'); S.silver = 200; S.hp = G.maxHp(); S.food = 80; S.fat = 0; S.cold = 0; S.dest = 'yizhan'; G.travel();
      const hit = !!(S.event && S.event.id === 'casino'); if (!hit) { out.push(0); continue; } const s0 = S.silver; G.eventChoose('pay'); out.push(s0 - S.silver === Math.floor(s0 * 0.2) ? 'pay' : 'bad'); G.eventDone(); }
    return out.join(',');`;
  const w1 = await ev(page, `night(481); ` + runWatch);
  const w2 = await ev(page, `night(481); ` + runWatch);
  const w0 = await ev(page, `night(481); S.casino.dy.watch = -1; S.silver = 200; K.enterNode('duyin'); S.dest = 'yizhan'; G.travel(); return !!(S.event && S.event.id === 'casino');`);
  check('[驗收 9] 之後 3 日帶 ≥ 100 兩離開渡陰關會被盯梢；交錢＝兩成；固定種子可重現', /pay/.test(w1) && !/bad/.test(w1) && w1 === w2, [w1, w2]);
  check('[驗收 9] 沒大贏不盯梢', !w0, w0);

  // ================= 驗收 10：鍵盤 =================
  await ev(page, `fresh(); night(500); inDice(); S.overlay = 'casino_bj'; K.emit();`);
  await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowLeft');
  const betTxt = await page.textContent('[data-testid=bj-bet]');
  await page.keyboard.press('Enter');
  let k1 = await ev(page, `const c = CS.X(); return { n: c.bj.n, bet: c.bj.hand && c.bj.hand.bet, turn: !!(c.bj.hand && CS.view(c).turn) };`);
  if (k1.turn) await page.keyboard.press('h');
  k1 = Object.assign(k1, await ev(page, `const c = CS.X(); return { acts: c.bj.hand.acts, turn2: !!CS.view(c).turn };`));
  if (k1.turn2) await page.keyboard.press('s');
  const k2 = await ev(page, `const c = CS.X(); return { done: c.bj.hand.done };`);
  await page.keyboard.press('Enter');
  const k3 = await ev(page, `const c = CS.X(); return { n: c.bj.n, turn: !!CS.view(c).turn, len: CS.view(c).H[2].length };`);
  if (k3.turn) await page.keyboard.press('d');
  const k4 = await ev(page, `const c = CS.X(); return { done: c.bj.hand.done, dbl: c.bj.hand.acts };`);
  await page.keyboard.press('Escape');
  const k5 = await ev(page, `return S.overlay;`);
  check('[驗收 10] ← → 調押注、Enter 發牌', betTxt === '11' && k1.n === 1 && k1.bet === 11, { betTxt, k1 });
  check('[驗收 10] H 要牌、S 停牌、D 加倍都能完成一把；Esc 關浮層', (!k1.turn || k1.acts[0] === 'H') && k2.done && k3.n === 2 && k4.done && (!k3.turn || k4.dbl === 'D') && k5 === null, { k1, k2, k3, k4, k5 });

  // ================= DEV-CASINO-b 搖錢匣 =================
  // 規則（純函式）：三個一樣照賠率、三飛車＝累積獎取整、雜三獸退本、有空齒 0
  const b0 = await ev(page, `const SL = D.CASINO.dy.slot, P = (s, pot) => window.SHL_SLOT.pay(s, SL, pot || 200), W = SL.reel.reduce((a, r) => a + r[1], 0);
    const cnt = {}; for (let i = 0; i < W; i++) { const k = window.SHL_SLOT.sym(SL.reel, (i + 0.5) / W); cnt[k] = (cnt[k] || 0) + 1; }
    return { W, cnt, pays: [P(['dijiang', 'dijiang', 'dijiang']), P(['xuangui', 'xuangui', 'xuangui']), P(['dangkang', 'dangkang', 'dangkang']), P(['wenyao', 'wenyao', 'wenyao']), P(['fei', 'fei', 'fei'], 233.45), P(['fei', 'dijiang', 'wenyao']), P(['fei', 'fei', 'gear']), P(['gear', 'gear', 'gear'])] };`);
  check('[5.1] 每輪 20 格：飛車 1、帝江 2、旋龜 3、當康 4、文鰩 5、空齒 5', b0.W === 20 && JSON.stringify(b0.cnt) === JSON.stringify({ fei: 1, dijiang: 2, xuangui: 3, dangkang: 4, wenyao: 5, gear: 5 }), b0.cnt);
  check('[5.1] 三帝江 80・三旋龜 30・三當康 15・三文鰩 8・三飛車＝累積獎取整・雜三獸 1・有空齒 0', b0.pays.join() === '80,30,15,8,233,1,0,0', b0.pays);
  await ev(page, `fresh(); night(520); inDice(); K.emit();`);
  await require('./lib-bp').tap(page, 'casino-slot'); // UI-D：骰坊的入口在掌櫃圖示環「服務」那一層
  const b1 = await ev(page, `const r = { ov: S.overlay, pot: document.querySelector('[data-testid=slot-pot]').textContent, btns: ['slot-pull', 'slot-pull10', 'slot-pot'].every((t) => document.querySelector('[data-testid=' + t + ']')) };
    const s0 = S.silver, t0 = S.t, rng0 = S.rng, c = CS.X(), p0 = c.pot; r.ok = CS.pull(1); r.cost = s0 - S.silver + window.SHL_SLOT.pay(CS.reels(c.wd, 1), D.CASINO.dy.slot, p0 + 0.05); r.mins = S.t - t0; r.n = c.slot.n; r.dpot = Math.round((c.pot - p0) * 100) / 100;
    const t1 = S.t; CS.pull(10); r.n10 = c.slot.n; r.mins10 = S.t - t1; r.rng = S.rng === rng0; r.ways = D.CASINO_WAYS.an_slot; return r;`);
  check('[8] 骰坊面板「搖錢匣」打開浮層：有拉一次、連拉十次、累積獎', b1.ov === 'casino_slot' && b1.btns && /累積獎：三飛車 20\d 兩/.test(b1.pot), b1);
  check('[驗收 4] 每拉 1 兩、+2 分鐘、累積獎 +0.05；連拉十次 10 拉、20 分鐘', b1.ok && b1.cost === 1 && b1.mins === 2 && b1.n === 1 && b1.dpot === 0.05 && b1.n10 === 11 && b1.mins10 === 20, b1);
  check('[驗收 3] 拉不吃 S.rng', b1.rng);
  check('[驗收 11] 門路 an_slot：鬼市牙郎上門、知道後巷、第 10 日後、拉第一次算做過', b1.ways && b1.ways.how.visit.who === 'bld:houxiang_0' && b1.ways.need.day === 10 && b1.ways.need.known === 'houxiang' && b1.ways.done.ev === 'casino.slot' && b1.ways.dark, b1.ways);
  // 防刷：同一晚第 n 拉，換時刻、離開再回都一樣（20 次）；換一晚就不一樣
  const b3 = await ev(page, `fresh(); night(530); inDice(); CS.pull(10); const snap = JSON.stringify(S.casino), out = [];
    for (let i = 0; i < 20; i++) { S.casino = JSON.parse(snap); S.silver = 500; if (i % 3 === 1) { K.enterNode('duyin'); inDice(); } if (i % 5 === 2) S.t += 30; CS.pull(1 + (i % 2) * 9); const c = CS.X(); out.push(JSON.stringify(CS.reels(c.wd, 11))); }
    let diff = 0; for (let n = 1; n <= 20; n++) if (JSON.stringify(CS.reels(wd(), n)) !== JSON.stringify(CS.reels(wd() + 1, n))) diff++;
    return { same: new Set(out).size === 1, diff };`);
  check('[驗收 3] 搖錢匣同一晚第 n 拉：換時刻、離開再回、拉一次或連拉，結果都一樣（20 次）；換一晚就不一樣', b3.same && b3.diff >= 15, b3);
  // 第 101 拉按不了
  const b4 = await ev(page, `fresh(); night(540); inDice(); const c = CS.X(); c.slot.n = 99; c.wd = wd(); const a = CS.pull(10); const n = c.slot.n, log = lastLog(2); const b = CS.pull(1); return { a, n, log, b, last: lastLog() };`);
  check('[驗收 4] 第 101 拉按不了：「匣子燙手，骰爺把它蓋上了。」（連拉十次只拉到第 100）', b4.a && b4.n === 100 && !b4.b && b4.last === '匣子燙手，骰爺把它蓋上了。', b4);
  // 累積獎：每晚 +3、上限 600；隔 10 晚再來跟每晚都來一樣；別人中歸底
  const b8 = await ev(page, `const P = D.CASINO.dy.slot.pot, r = {};
    fresh(); night(600); inDice(); const c = CS.X(); r.base = c.pot; night(601); CS.potSync(); r.n1 = c.pot;
    noon(602); CS.potSync(); r.noon = c.pot;
    const every = []; for (let d = 602; d <= 612; d++) { night(d); CS.potSync(); every.push(c.pot); }
    fresh(); night(600); inDice(); const c2 = CS.X(); night(612); CS.potSync(); r.every = every[every.length - 1]; r.jump = c2.pot;
    c2.pot = 599; night(613); CS.potSync(); r.cap = c2.pot;
    let w = 700; while (K.wrnd('slot-pot', w, 0) >= P.other) w++; r.w = w;
    fresh(); night(w - 1); inDice(); const c3 = CS.X(); c3.pot = 500; night(w); S.log.push({ text: '', cls: '' }); K.enterNode('duyin'); inDice(); r.other = c3.pot; r.otherLog = lastLog();
    return r;`);
  check('[驗收 8] 累積獎底 200、每晚 +3（白天還沒開門不加）', b8.base === 203 && b8.n1 === 206 && b8.noon === 206, b8);
  check('[驗收 8] 隔 10 晚再來，補算結果跟每晚都來一樣', b8.every === b8.jump, b8);
  check('[驗收 8] 上限 600', b8.cap === 600, b8.cap);
  check('[5.2] 別人中：當晚歸底；在後巷時日誌「骰坊裡有人開了飛車……」', b8.other === 200 && b8.otherLog === '骰坊裡有人開了飛車，整條巷子都聽見了。', b8);
  // 開累積獎：找一個三飛車的 (晚, n)；連拉十次中了就停；世間誌、骰爺熟識、盯梢（接 a 包的大贏）
  const b9 = await ev(page, `let w = 900, n = 0; for (; w < 5000 && !n; w++) for (let i = 1; i <= 100; i++) if (window.SHL_SLOT.jack(CS.reels(w, i))) { n = i; break; } w--;
    if (!n) return { none: true };
    fresh(); night(w); inDice(); const boss = N.holderOf('np_diye'); boss.met = 0; delete boss.rl; const f0 = N.rel(boss.pid).fam;
    const c = CS.X(); c.wd = wd(); c.slot.n = Math.max(0, n - 4); c.pot = 432.1; const s0 = S.silver, k0 = S.karma.k, r0 = BK.X().rep; let jp = null; G.Time.on('casino.jackpot', (e) => { jp = jp || e; });
    CS.pull(10); const k = c.slot.n - Math.max(0, n - 4); let side = 0; for (let i = n - k + 1; i < n; i++) side += window.SHL_SLOT.pay(CS.reels(w, i), D.CASINO.dy.slot, 0);
    const ch = S.world.chron.slice(-2).map((x) => x.ev);
    return { w, n, k, side, jp, gain: Math.round((S.silver - s0) * 100) / 100, pot: c.pot, chron: ch.includes('casino_pot'), journal: /搖錢匣開了飛車/.test(N.journalHtml()), watch: c.watch === K.dayOf(S.t) + 3, fam: N.rel(boss.pid).fam - f0, karma: S.karma.k === k0, rep: BK.X().rep === r0 };`);
  check('[驗收 9] 開累積獎：拿回累積獎（取整）、歸底 200；連拉十次中了就停', !b9.none && b9.jp && b9.jp.ret === 432 && b9.pot === 200 && b9.k === Math.min(4, b9.n) && b9.gain === 432 + b9.side - b9.k, b9);
  check('[驗收 9] 開累積獎：世間誌一行、骰爺熟識 +5（另有交易 +1）、之後 3 日盯梢；善惡、黑水聲望不變', b9.chron && b9.journal && b9.watch && b9.fam === 6 && b9.karma && b9.rep, b9);
  // 鍵盤：Space 拉一次、R 連拉十次、Esc 關
  await ev(page, `fresh(); night(560); inDice(); S.overlay = 'casino_slot'; K.emit();`);
  await page.keyboard.press(' ');
  const kb1 = await ev(page, `return CS.X().slot.n;`);
  await page.keyboard.press('r');
  const kb2 = await ev(page, `return { n: CS.X().slot.n, last: document.querySelector('[data-testid=slot-last]').textContent };`);
  await page.keyboard.press('Escape');
  const kb3 = await ev(page, `return S.overlay;`);
  check('[驗收 10] 搖錢匣 Space 拉一次、R 連拉十次；Esc 關浮層', kb1 === 1 && kb2.n === 11 && /上一拉/.test(kb2.last) && kb3 === null, { kb1, kb2, kb3 });
  // 拉的當下存檔：拉完重新載入，n、銀兩、累積獎都接著走
  const sv = await ev(page, `fresh(); night(570); inDice(); CS.pull(10); CS.pull(1); const c = CS.X(); return { n: c.slot.n, silver: S.silver, pot: c.pot, r: CS.reels(c.wd, c.slot.n) };`);
  await page.goto(base + 'index.html?seed=' + SEED + '&fx=0&walk=0');
  await page.waitForFunction(() => window.SHL && window.SHL.state);
  const sv2 = await ev(page, `const c = CS.X(); return { n: c.slot.n, silver: S.silver, pot: c.pot, r: CS.reels(c.wd, c.slot.n) };`);
  check('[驗收 3] 拉的當下扣錢存檔：重新載入後 n、銀兩、累積獎、上一拉都一樣', JSON.stringify(sv) === JSON.stringify(sv2) && sv.n === 11, { sv, sv2 });

  // ================= 同桌排除今晚下坑的鬥士（DEV-ARENA-c 交界：SHL_PIT.tonight） =================
  const px = await ev(page, `fresh(); night(580); const real = window.SHL_PIT, L0 = CS.townList().map((p) => p.pid);
    window.SHL_PIT = Object.assign({}, real || {}, { tonight: () => L0.slice(0, 3) }); const L1 = CS.townList().map((p) => p.pid);
    window.SHL_PIT = real; const L2 = CS.townList().map((p) => p.pid);
    return { n0: L0.length, n1: L1.length, out: L0.slice(0, 3).every((pid) => !L1.includes(pid)), back: L2.length === L0.length };`);
  check('[交界] 有 SHL_PIT.tonight 時，同桌候選排除今晚下坑的鬥士；還原後照舊', px.n0 > 3 && px.n1 === px.n0 - 3 && px.out && px.back, px);

  // ================= 鬥坑入口（DEV-ARENA-b 交界） =================
  await ev(page, `fresh(); night(510); inDice(); window.__pitReal = window.SHL_PIT; delete window.SHL_PIT; K.emit();`); // 鬥坑已合併：先拿掉真的，驗沒有時不顯示
  await require('./lib-bp').reach(page, 'casino-pit'); // UI-D：入口在圖示環「服務」那一層，找遍了才算沒有
  const p0 = await page.$('[data-testid=casino-pit]');
  await ev(page, `window.__pit = 0; window.SHL_PIT = { open: () => { window.__pit++; } }; K.emit();`);
  await require('./lib-bp').tap(page, 'casino-pit');
  const p1 = await ev(page, `const n = window.__pit; window.SHL_PIT = window.__pitReal; K.emit(); return n;`);
  check('[交界] 沒有 SHL_PIT 不顯示「下樓・鬥坑」；有 SHL_PIT.open 才顯示，按了呼叫它', !p0 && p1 === 1, { p0: !!p0, p1 });

  // ================= 驗收 11：門路登記 =================
  const a11 = await ev(page, `const W = D.CASINO_WAYS; return { keys: Object.keys(W), ok: ['an_bj', 'an_seat'].every((k) => W[k].life && W[k].text && W[k].done && W[k].dark), rumor: !!(W.an_bj.how.rumor && W.an_bj.how.rumor.length), kid: /孩|童|小孩|債/.test(JSON.stringify(W)) };`);
  check('[驗收 11] 門路 an_bj、an_seat 登記在 casino_data.js（有傳聞台詞、都標暗、不涉孩童與賭債）', a11.ok && a11.rumor && !a11.kid, a11);

  // ================= 存檔大小（待驗算 6）：一年每晚都來 =================
  const a12 = await ev(page, `fresh(); for (let d = 600; d < 720; d++) { night(d); inDice(); for (let i = 0; i < 3; i++) { const c = CS.X(); if (c.bj.hand && !c.bj.hand.done) CS.stand(); CS.deal(2); } CS.pull(10); S.silver = 500; S.food = 80; S.fat = 0; } return { len: JSON.stringify(S.casino).length, seen: Object.keys(S.casino.dy.seen).length };`);
  check('[待驗算 6] 一年每晚都來（湊廿一 3 把＋連拉十次）：S.casino ≤ 450 字元（十 12 定案：上限從 400 放寬）、同桌紀錄 ≤ 20 筆', a12.len <= 450 && a12.seen <= 20, a12);
  const a13 = await ev(page, `const s0 = S.casino; S.casino = undefined; const c = CS.X(); const ok = c.bj.n === 0 && c.wd === -1 && c.slot.n === 0 && c.pot === 200 && c.potWd === -1; S.casino = s0; return ok;`);
  check('[舊存檔] 沒有 S.casino 的存檔補預設值', a13);

  // ================= 截圖 =================
  for (let tries = 0; tries < 30; tries++) {
    const ok = await ev(page, `fresh(); night(800 + ${tries}); inDice(); S.overlay = 'casino_bj'; CS.deal(10); const v = CS.view(CS.X()); K.emit(); return v.turn && v.H[0].length + v.H[1].length > 4;`);
    if (ok) break;
  }
  await shot(page, 'casino-01-table-mid.png');
  await ev(page, `const c = CS.X(); if (!c.bj.hand.done) CS.stand(); K.emit();`);
  await shot(page, 'casino-02-table-settle.png');
  await ev(page, `S.overlay = null; K.emit();`);
  await shot(page, 'casino-03-panel.png');
  // 搖錢匣：雜三獸、三文鰩（找到那一晚的那一拉，拉之前把 n 撥到前一格）
  for (const [want, name] of [['mix', 'casino-05-slot-mix.png'], ['wenyao', 'casino-06-slot-wenyao.png']]) {
    await ev(page, `const want = '${want}'; let w = 900, n = 0; for (; w < 3000 && !n; w++) for (let i = 1; i <= 100; i++) { const r = CS.reels(w, i); if (want === 'mix' ? window.SHL_SLOT.pay(r, D.CASINO.dy.slot, 0) === 1 && i > 20 : r.every((x) => x === want)) { n = i; break; } } w--;
      fresh(); S.food = 80; night(w); inDice(); const c = CS.X(); c.wd = wd(); c.slot.n = n - 1; S.overlay = 'casino_slot'; CS.pull(1); K.emit();`);
    await shot(page, name);
  }
  await ev(page, `S.overlay = null; S.townTab = null; S.scene = 'wild'; K.emit();`);
  await shot(page, 'casino-04-alley.png');

  check('[全程] 主控台沒有錯誤', errs.length === 0, errs.slice(0, 3));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS');
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
