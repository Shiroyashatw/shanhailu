// V2-LA 鎮西城與行會的收尾：行會買賣好處擴到總坊總社、行會差事照鎮西行情、懸賞榜（交過不再貼、種類標籤、副標）、
// 二房東的錢記在自己帳上、精工大囊門檻、東口關查贓（沒通緝也查）；截圖到 /tmp/v2la/
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const url = 'file://' + path.resolve(__dirname, '../index.html');
const SHOT = '/tmp/v2la'; fs.mkdirSync(SHOT, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url + '?audio=0'); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const shot = async (n, ms) => { await p.waitForTimeout(ms || 400); await p.screenshot({ path: `${SHOT}/${n}.png` }); };
  const fails = [], outs = {};
  const run = async (fn, arg) => { const r = await p.evaluate(fn, arg); fails.push(...r.fail); Object.assign(outs, r.out || {}); return r; };

  await run(() => {
    const fail = [], out = {};
    window.at = (h, d) => { S.t = (d === undefined ? Math.floor(S.t / 1440) : d) * 1440 + h * 60; SHL_TIME._force({ wx: 'clear' }); };
    window.who = (id) => S.ents.find(e => e.def === id && !e.dead);
    window.shopNpc = (sh) => S.ents.find(e => e.k === 'npc' && !e.dead && DEF[e.def].shop === sh);
    window.rest = () => { P.fat = 0; P.sat = 80; P.thirst = 0; P.hp = maxHp(); };
    at(10, 3); rest(); P.gold = 2000; gotoMap('zhenxi', 100, 40); P.x = 60; P.y = 40;
    if (mapId() !== 'zhenxi') fail.push('到不了鎮西');
    return { fail, out };
  });

  // 1. 洪爐會、玄壺社（與窯幫）的買賣好處在總坊、總社也算；行會差事在鎮西照鎮西行情
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const fg = shopNpc('zx_forge'), ap = shopNpc('zx_apoth');
    ok(fg && ap, '找不到總坊、總社的店主');
    const id = S.shops.zx_forge[0].id, b0 = buyPrice(fg, id), h0 = buyPrice(ap, 'pot_hp'), s0 = sellPrice(ap, { id: 'herb_zx', n: 1 }), o0 = sellPrice(fg, { id: 'ore_fe', n: 1 });
    P.guild = P.guild || {}; for (const f of ['honglu', 'xuanhu', 'yaobang']) { gd(f).rank = 2; }
    const b1 = buyPrice(fg, id), h1 = buyPrice(ap, 'pot_hp'), s1 = sellPrice(ap, { id: 'herb_zx', n: 1 }), o1 = sellPrice(fg, { id: 'ore_fe', n: 1 });
    out.perk = { forgeBuy: [b0, b1], apothBuy: [h0, h1], herbSell: [s0, s1], oreSell: [o0, o1] };
    ok(Math.abs(b1 / b0 - 0.8) < 0.03, '爐匠在總坊買東西沒打八折 ' + [b0, b1]);
    ok(Math.abs(h1 / h0 - 0.8) < 0.03, '藥師在總社買藥沒打八折 ' + [h0, h1]);
    ok(s1 > s0, '藥師在總社賣藥材沒加價 ' + [s0, s1]);
    ok(o1 > o0, '窯頭在總坊賣礦沒加價 ' + [o0, o1]);
    // 差事報酬：供料 round(價 × 數 × 1.4) + 4，價照鎮西行情
    const j = { kind: 'supply', item: 'ore_cu', n: 2 }, Z = SHL_DATA.PRICES.zhenxi.ore_cu, H = SHL_DATA.PRICES.huiyao.ore_cu;
    out.pay = [jobPay('honglu', j).g, Z, H];
    ok(jobPay('honglu', j).g === Math.round(Z * 2 * 1.4) + 4, '鎮西的行會差事沒照鎮西行情 ' + out.pay);
    for (const f of ['honglu', 'xuanhu', 'yaobang']) gd(f).rank = -1;
    return { fail, out };
  });

  // 2. 懸賞榜：交過的固定懸賞不再貼（過幾天、存讀檔都一樣）；每種委託有自己的標籤；抬頭「手上 n／m」的 m 照好感（第 43 批 3A 改）
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    at(10); P.x = 34; P.y = 20;
    const q = S.quests.find(x => x.id === 'b_zz_toad'); questTake(q); q.prog = 3; q.status = 'done'; questClaim(q);
    ok(q.status === 'claimed', '交不了瘴蟾的懸賞');
    for (let i = 0; i < 3; i++) { S.t += 1440; questTick('zhenxi'); }
    loadState(serialize());
    out.board = boardQuests().map(x => x.id); ok(out.board.join() === 'b_zz_bandit', '交過的固定懸賞又貼回來 ' + out.board);
    ok(Object.keys(Q_KIND).length >= 7 && Q_KIND.tide === '獸潮' && Q_KIND.deliver === '送貨' && Q_KIND.collect === '收購', '委託種類的標籤不全');
    // 獸潮那張（灰窯）：單子上寫「獸潮」
    gotoMap('wild', 60, 40); at(10);
    S.quests.push({ id: 'tideT', town: 'huiyao', kind: 'tide', g: '潮', enemy: 'wolf', title: '擊退獸潮', need: 4, reward: 50, due: day() + 3, fixed: false, prog: 0, status: 'active', taken: day(), fm: 1, where: '灰窯原' });
    boardPanel(); PANEL.sel = 'tideT'; renderPanel();
    const t = document.querySelector('#panel') ? document.querySelector('#panel').innerHTML : document.body.innerHTML;
    ok(/擊退獸潮/.test(panelEl.querySelector('.qbc').textContent) && panelEl.querySelector('.qbc .dt-h small').textContent === '討伐', '獸潮那張沒標獸潮（第 43 批 3A：歸在討伐）');
    out.sub = (panelEl.querySelector('h2').textContent.match(/手上 \d／(\d)/) || [])[1]; ok(+out.sub === questMax('huiyao'), '抬頭的張數不是 questMax ' + out.sub);
    return { fail, out };
  });
  await shot('01_board_tide');
  await run(() => {
    closePanel(); S.quests = S.quests.filter(q => q.id !== 'tideT');
    gotoMap('zhenxi', 100, 40); at(10); P.x = 34; P.y = 20; ODEF[O.ZX_BOUNTY].use(34, 19);
    const t = document.body.innerHTML; return { fail: /委託榜・鎮西城/.test(t) && /瘴蟾|窮奇/.test(t) ? [] : ['鎮西的榜抬頭不對'], out: {} };
  });
  await shot('02_zx_board');

  // 3. 二房東的錢：借宿、熱湯記在自己帳上（zx_host），不碰灰窯客棧；精工大囊要天星聲望 25
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    closePanel(); const host = who('zx_host'); S.cash.hy_inn = 123; delete S.cash.zx_host; at(21); P.gold = 500;
    const c = lodgeCost(DEF.zx_host.zxRest), sl = sleepUntilMorning; sleepUntilMorning = () => {};   // 不睡到天亮：清晨補本錢會把帳清掉
    try { zxLodge(host); } finally { sleepUntilMorning = sl; } at(10); rest();
    innSoup(host); out.till = [S.cash.zx_host, c, INN.soup, S.cash.hy_inn];
    ok(S.cash.hy_inn === 123 && S.cash.zx_host === c + INN.soup, '二房東的錢沒記在自己帳上 ' + out.till);
    const st = shopNpc('zx_market'); P.x = st.x; P.y = st.y + 1;
    S.shops.zx_market = SHOPS.zx_market.daily(); const i = S.shops.zx_market.findIndex(s => s.id === 'bag_fine');
    facRep('star', -repOf('star'), '測試'); P.gold = 1000; const why = buy(st, i, 1);
    ok(i >= 0 && why && why.includes('25') && !countItem('bag_fine'), '聲望不到也買得到精工大囊');
    facRep('star', 25, '測試'); buy(st, i, 1); ok(countItem('bag_fine') === 1, '聲望到了買不到精工大囊');
    return { fail, out };
  });

  // 4. 東口關：沒通緝、身上有贓物也照舊版稅卡擲一次查（P 照鎮西的治安守備）；查到翻擔子、受查充公
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    closePanel(); at(10); rest(); clearW(0); const s = lawSt(); s.case = null; s.mode = null; s.gate = 0; S.arrest = null; P.wanted = 0; delete zxS().gk; zxS().paid = day();
    P.inv = P.inv.filter(i => !i.st); P.inv.push({ id: 'herb_zx', n: 2, st: 1, sd: day() });
    const t = twOf('zhenxi'), P0 = LAW.P_DETECT; out.p = zxStolenP();
    ok(Math.abs(out.p - Math.min(0.5, (0.1 + 0.05 * 2) * clamp(P0.a + P0.kO * t.O + P0.kG * t.Geff, P0.lo, P0.hi) / 0.57)) < 1e-9, '查贓機率不對 ' + out.p);
    const g = who('zx_toll1'); g.x = 93; g.y = 38; P.x = 91; P.y = 40;
    window.ZX_ROLL = 0.99; ok(tryMove(-1, 0) !== false && P.x === 90, '沒擲中還被攔');
    P.x = 91; P.y = 40; window.ZX_ROLL = 0.01; window.ACT_FAST = false;
    const moved = tryMove(-1, 0); window.ZX_ROLL = null;
    ok(moved === false && P.x === 91 && ACT && ACT.label === '翻背包', '沒通緝帶贓物沒被翻擔子 ' + [P.x, ACT && ACT.label]);
    return { fail, out };
  });
  await shot('03_gate_stolen', 300);
  await p.waitForFunction(() => !ACT, null, { timeout: 5000 });
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    window.ACT_FAST = true;
    ok(HEAD && HEAD.rows()[0].some(x => x.act === 'zg_accept'), '翻出贓物沒有受查選項');
    if (HEAD) HEAD.on.zg_accept();
    ok(!hasStolen() && !lawSt().case && zxS().gk === day(), '受查沒有充公或放行');
    return { fail, out };
  });

  console.log(JSON.stringify(outs, null, 1));
  console.log('ERRS', JSON.stringify(errs));
  await b.close();
  if (fails.length || errs.length) { console.log('FAIL\n' + fails.join('\n')); process.exit(1); }
  console.log('zx2 ok');
})();
