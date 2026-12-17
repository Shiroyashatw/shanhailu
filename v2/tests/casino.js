// V2-EB 鬼市骰坊：機率（湊廿一期望值、搖錢匣回收率）、後巷的門（開市才開、突查與黑水追殺關上、裡面出得去）、同桌三家、
// 湊廿一（塞牌堆：平手、加倍輸、一晚四十把）、搖錢匣（塞三輪：三帝江、三飛車開累積獎、一晚一百拉、遊戲裡的 rnd 十萬拉）、
// 大贏後兩個人尾隨（關裡遠遠跟著、出關圍上來、交兩成）、存讀檔；截圖到 /tmp/v2eb/
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const url = 'file://' + path.resolve(__dirname, '../index.html');
const SHOT = '/tmp/v2eb'; fs.mkdirSync(SHOT, { recursive: true });

// ---- 機率：直接載舊版的純函式（第二版用的是同一份） ----
global.window = global; window.SHL_DATA = { BUILDINGS: {}, NPCS: {} };
require('../../js/casino_data.js'); require('../../js/casino.js');
const C = SHL_DATA.CASINO.dy, BJ = C.bj, SL = C.slot, sim = {};
{ let net = 0; const N = 1000000;   // 一百萬把、每把重洗、你照「穩」的打法（近最佳）
  for (let n = 0; n < N; n++) { const deck = SHL_BJ.shuffle((12345 + n * 2654435761) >>> 0, BJ.decks); let acts = '', v; for (;;) { v = SHL_BJ.run(deck, [null, null, null], 10, acts, BJ); if (!v.turn) break; acts += SHL_BJ.npcAct(v.H[2], v.up, 'steady'); } net += v.ret[2] - v.stake[2]; }
  sim.bj = net / N / 10; }
{ const strip = []; for (const [k, w] of SL.reel) for (let i = 0; i < w; i++) strip.push(k);   // 逐格列舉
  sim.rtp = [200, 400, 600].map(pot => { let s = 0; for (const a of strip) for (const b of strip) for (const c of strip) s += SHL_SLOT.pay([a, b, c], SL, pot); return s / Math.pow(strip.length, 3) / SL.cost; }); }
delete global.window;

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const shot = async (n) => { await p.waitForTimeout(250); await p.screenshot({ path: `${SHOT}/${n}.png` }); };
  const r = await p.evaluate(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const at = (hour, d) => { S.t = (d === undefined ? Math.floor(S.t / 1440) : d) * 1440 + hour * 60; SHL_TIME._force({ wx: 'clear' }); };
    const rest = () => { P.fat = 0; P.sat = 100; P.thirst = 0; P.hp = maxHp(); };
    rest(); at(10, 2); P.gold = 500;
    exitGo(MAPS.wild.exits.find(e => e.to === 'guandao')); at(10); outBack(S.t); dyTick(); dyMapSync();
    ok(OB[K(16, 60)] === O.GDOOR && OB[K(19, 60)] === O.GDOOR, '白天骰坊的門沒閂');
    blk().intro = 2;
    ok(ODEF[O.GDOOR].hint(K(16, 60), 16).st === '入夜才開', '白天門上沒寫入夜才開');
    // 1. 開市：門換成開著的、走得進去；另外兩扇還鎖著
    at(21); while (raidAt(nightOf(S.t)) !== null) S.t += 1440; dyTick(); dyMapSync();
    ok(gmOpen() && OB[K(16, 60)] === O.EBDOOR && OB[K(19, 60)] === O.EBDOOR && passable(16, 60) && passable(19, 60), '開市了骰坊、鬥坑的門沒開');
    ok([26, 29].every(x => OB[K(x, 60)] === O.GDOOR && ODEF[O.GDOOR].hint(K(x, 60), x).st === '鎖著'), '寄魂鋪、暗診的門不是鎖著');
    S.black.hunt = 1; dyMapSync();
    ok(OB[K(16, 60)] === O.GDOOR && ODEF[O.GDOOR].hint(K(16, 60), 16).st === '黑水不讓你進', '黑水在追你還能進骰坊');
    delete S.black.hunt; dyMapSync();
    P.x = 13; P.y = 67; for (let i = 0; i < 40; i++) endTurn();   // 站屋角等人到齊：站在門內那格（16,62）會被進出的客人借過、換到門外
    ok(inRoom('dy_dice') && regionName(P.x, P.y).includes('骰坊'), '進不了骰坊 ' + regionName(P.x, P.y));
    const c = casX();
    out.seats = c.seats.map(s => s && s.name + ':' + s.kind);
    ok(c.seats.length === 3 && c.seats.every(Boolean) && S.ents.some(e => e.def === 'eb_diye'), '同桌三家或骰爺沒到 ' + out.seats);
    ok(c.seats.filter(s => s.kind === 'hs').length <= 1, '一桌不只一個黑水的夥計');
    // 同桌的都坐好（走不到的直接放上去）
    c.seats.forEach(s => { const e = casEnt(s); if (e && e.casSeat) { e.x = e.casSeat[0]; e.y = e.casSeat[1]; } });
    ok(c.seats.every(casSeated), '同桌的沒坐上位子');
    return { fail, out };
  });
  await shot('骰坊屋內');
  // 2. 湊廿一：塞全是十點的牌堆＝雙方 20 平手；全是五＝你 10 點加倍 15、莊 10→15→20，輸兩注
  const r2 = await p.evaluate(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); }, c = casX();
    P.x = 13; P.y = 67; interactObj(13, 66);
    ok(PANEL && PANEL.draw === bjDraw && P.x === 13 && P.y === 66, '撞凳子沒入座開牌桌');
    window.CAS_DECK = Array(104).fill(9); let g0 = P.gold;
    ok(bjDeal(5) && P.gold === g0 - 5 && c.n === 1, '發牌沒扣錢');
    const v = bjView(); ok(v.turn && SHL_BJ.tot(v.H[2]).t === 20, '牌堆沒照塞的發');
    bjAct('S'); ok(c.hand.done && P.gold === g0 && c.net === 0, '20 對 20 沒退本 ' + [P.gold - g0, c.net]);
    window.CAS_DECK = Array(104).fill(4); g0 = P.gold;
    bjDeal(5); ok(bjAct('D') && c.hand.done && P.gold === g0 - 10, '加倍輸兩注不對 ' + (P.gold - g0));
    out.how = bjView().how;
    // 一家輸光就起身換人
    c.seats[0].stack = 0; window.CAS_DECK = Array(104).fill(9); bjDeal(2); bjAct('S');
    ok(c.hand.left && c.hand.left[0] && c.seats[0] && c.seats[0].stack > 0, '輸光的一家沒換人');
    delete window.CAS_DECK;
    // 一晚四十把
    const n0 = c.n; c.n = BJ.hands; ok(!bjDeal(2), '四十把以後還能發'); c.n = n0;
    return { fail, out };
  });
  // 發到一半、結算（畫面照真的速度跑）
  await p.evaluate(() => { window.CAS_ANIM = true; closePanel(); casPanelBJ(); BJA.bet = 5; panelEl.querySelector('[data-act="deal"]').click(); });
  await p.waitForTimeout(1500); await shot('湊廿一發到一半');
  const busy = await p.evaluate(() => bjBusy() || BJA.rev.size < 10);
  await p.waitForFunction(() => !bjBusy() && casX().hand && (casX().hand.done || bjView().turn), null, { timeout: 10000 });
  await p.evaluate(() => { if (!casX().hand.done) { PANEL.on.S(); renderPanel(); } });
  await p.waitForFunction(() => !bjBusy() && BJA.rev.has('end'), null, { timeout: 15000 }).catch(async () => console.log('DBG', await p.evaluate(() => JSON.stringify({ q: BJA.q, rev: [...BJA.rev], key: BJA.key, h: casX().hand, P: !!PANEL, d: PANEL && PANEL.draw === bjDraw }))));
  await p.waitForTimeout(600); await shot('湊廿一結算');
  // 3. 搖錢匣
  const r3 = await p.evaluate(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); }, c = casX();
    closePanel(); window.CAS_ANIM = false; P.x = 10; P.y = 63; interactObj(10, 62);
    ok(PANEL && PANEL.boxi && PANEL.boxi.g === 'slot', '撞搖錢匣沒開面板');   // 第 39 批 9A：搖錢匣改走博戲的共用面板（boxi.js）
    let g0 = P.gold; window.CAS_REELS = [['dijiang', 'dijiang', 'dijiang']]; const a = slotPull();
    ok(a && a.ret === 80 && P.gold === g0 + 79, '三帝江不是 80 ' + JSON.stringify(a));
    c.pot = 333.4; g0 = P.gold; window.CAS_REELS = [['fei', 'fei', 'fei']]; const j = slotPull();
    ok(j && j.jp && j.ret === 333 && c.pot === SL.pot.base && P.gold === g0 + 332, '三飛車沒開累積獎 ' + JSON.stringify(j) + c.pot);
    ok(c.big === c.wd && c.watch === day() + WT.days && S.npc.heard.some(h => h.text.includes('飛車')), '開了累積獎沒記大贏、沒傳聞');
    window.CAS_REELS = [['gear', 'fei', 'fei']]; g0 = P.gold; ok(slotPull().ret === 0 && P.gold === g0 - 1, '有空齒還拿回錢');
    window.CAS_REELS = [['wenyao', 'fei', 'dangkang']]; g0 = P.gold; ok(slotPull().ret === 1 && P.gold === g0, '雜三獸沒退本');
    const sn = c.sn; c.sn = SL.pulls; ok(slotPull() === null, '一百拉以後還能拉'); c.sn = sn;
    // 遊戲裡的 rnd 十萬拉（累積獎固定 400）
    // 回收率本身已逐格列舉驗過（檔尾 sim.rtp）；這裡驗 slotRoll 照輪帶的權重出圖。十萬拉的回收率標準差約 1.8%（累積獎拉高變異），
    // 舊門檻 ±2.5% 約六次有一次失敗；改驗各圖的出現比例（三十萬格，標準差 < 0.1%，門檻 0.5%），回收率只記錄
    let s = 0; const cnt = {}; for (let i = 0; i < 100000; i++) { const r = slotRoll(); for (const k of r) cnt[k] = (cnt[k] || 0) + 1; s += SHL_SLOT.pay(r, SL, 400); }
    out.rtp100k = s / 100000;
    const W = SL.reel.reduce((a, [, w]) => a + w, 0), off = SL.reel.filter(([k, w]) => Math.abs((cnt[k] || 0) / 300000 - w / W) > 0.005).map(([k, w]) => `${k} ${((cnt[k] || 0) / 3000).toFixed(2)}%／${(w / W * 100).toFixed(2)}%`);
    ok(!off.length, '搖錢匣出圖的比例跟輪帶不合 ' + off.join('、'));
    return { fail, out };
  });
  await p.evaluate(() => { closePanel(); window.CAS_ANIM = true; casPanelSlot(1); window.CAS_REELS = [['xuangui', 'xuangui', 'xuangui']]; PANEL.on.go(); renderPanel(); });
  await p.waitForTimeout(1100); await shot('搖錢匣轉動中');
  await p.waitForTimeout(1400); await shot('搖錢匣中獎');
  // 4. 突查那一夜：客人散、門閂上；人在裡面推得開門出去
  const r4 = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }, c = casX();
    closePanel(); window.CAS_ANIM = false; P.x = 16; P.y = 62;
    raidStart(nightOf(S.t), false); dyMapSync(); MAPS.guandao.tick({});
    ok(!casOpen() && OB[K(16, 60)] === O.GDOOR && !c.seats && !S.ents.some(e => e.def === 'eb_diye'), '突查了骰坊還開著');
    ok(!S.ents.some(e => !e.dead && (e.def || '').startsWith('cas_s') && inRoom('dy_dice', e.x, e.y) && !e.casGone), '突查了客人還坐著');
    P.x = 16; P.y = 61; ODEF[O.GDOOR].use(16, 60); ok(P.y === 59, '關門後從裡面出不去 ' + [P.x, P.y]);
    dyS().rn = -1; dyMapSync();
    return { fail };
  });
  // 5. 大贏之後：白天在關裡帶著錢走，兩個人遠遠跟著；出關圍上來，交兩成
  const r5 = await p.evaluate(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); }, c = casX();
    S.t = Math.floor(S.t / 1440) * 1440 + 1440 + 10 * 60; P.gold = 400; MAPS.guandao.tick({});
    P.x = 27; P.y = 38; P._path = null; window.CAS_ROLL = 0; c.tailD = -1; MAPS.guandao.tick({});
    out.tails = tails().map(e => [e.x, e.y, mdist(e, P)]);
    ok(tails().length === 2 && c.tail && c.tail.st === 'follow', '大贏後沒人跟 ' + JSON.stringify(out.tails));
    for (let i = 0; i < 6; i++) endTurn();
    ok(tails().every(e => mdist(e, P) <= 9), '跟的人沒跟上');
    return { fail, out };
  });
  await shot('被兩個人尾隨');
  const r6 = await p.evaluate(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); }, c = casX();
    P.x = 41; P.y = 38; P._path = null; const t = tails(); t[0].x = 39; t[0].y = 38; t[1].x = 40; t[1].y = 40;
    for (let i = 0; i < 8 && !(HEAD && HEAD.e && HEAD.e.ebTail); i++) endTurn();
    ok(HEAD && HEAD.e && HEAD.e.ebTail, '出關了跟的人沒圍上來');
    const g0 = P.gold; HEAD.on.eb_pay.call(HEAD);
    ok(P.gold === g0 - Math.floor(g0 * WT.toll) && !tails().length && !c.tail, '交兩成不對 ' + (g0 - P.gold));
    // 甩掉：跟的人二十多步看不到你就走了
    window.CAS_ROLL = 0; c.tailD = -1; P.x = 27; P.y = 38; MAPS.guandao.tick({});
    ok(tails().length === 2, '第二次沒跟上');
    for (const e of tails()) { e.x = 10; e.y = 22; } c.tail.lost = 23; endTurn();
    ok(!tails().length && !c.tail, '甩不掉跟的人');
    delete window.CAS_ROLL;
    // 存讀檔：同桌外地人的名字、樣子照存檔放回
    S.t = Math.floor(S.t / 1440) * 1440 + 1440 + 21 * 60; while (raidAt(nightOf(S.t)) !== null) S.t += 1440; dyMapSync(); MAPS.guandao.tick({});
    const s0 = JSON.stringify(c.seats); save(); loadState(localStorage.getItem(SAVE_KEY)); MAPS.guandao.tick({});
    ok(JSON.stringify(casX().seats) === s0 && casX().seats.every(s => !s.def.startsWith('cas_s') || DEF[s.def].n === s.name), '讀檔後同桌的人不對');
    return { fail, out };
  });
  const fail = [].concat(r.fail, r2.fail, r3.fail, r4.fail, r5.fail, r6.fail, errs);
  if (!(sim.bj < -0.022 && sim.bj > -0.028)) fail.push('湊廿一期望值不在 −2.2% 到 −2.8%：' + sim.bj);
  if (Math.abs(sim.rtp[0] - 0.845) > 0.001 || Math.abs(sim.rtp[1] - 0.87) > 0.001 || Math.abs(sim.rtp[2] - 0.895) > 0.001) fail.push('搖錢匣回收率不對 ' + sim.rtp);
  console.log(JSON.stringify({ bj: (sim.bj * 100).toFixed(2) + '%', rtp: sim.rtp.map(x => (x * 100).toFixed(2) + '%'), rtp100k: (r3.out.rtp100k * 100).toFixed(2) + '%', seats: r.out.seats, how: r2.out.how, tails: r5.out.tails, animBusy: busy }));
  console.log(fail.length ? 'FAIL ' + JSON.stringify(fail, null, 1) : 'casino ok'); process.exitCode = fail.length ? 1 : 0;
  await b.close();
})();
