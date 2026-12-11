// V2-F：交易規則、營業時段、互動／交易／送禮面板。用法：node v2/tests/trade.js [截圖資料夾]
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const shots = process.argv[2];
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; });   // 跑條立刻完成（act.js）
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }, out = {};
    newGame(); closePanel();
    const who = (id) => S.ents.find(x => x.def === id), at = (h) => { S.t = 1440 + h * 60; }, go = (e) => { P.x = e.x; P.y = e.y + 1; };
    const apoth = who('np_baizhu'), smith = who('np_shigan'), market = who('np_qian'), inn = who('np_liu');
    at(10); P.gold = 500; P.inv = [];
    // 收不收：藥材在藥鋪賣得掉，在鐵鋪不收
    addItem('herb_zx', 3);
    const hIdx = () => P.inv.findIndex(i => i.id === 'herb_zx');
    ok(sellPrice(apoth, P.inv[hIdx()]) > 0 && sellPrice(smith, P.inv[hIdx()]) === 0, '收購種類不對');
    let g = P.gold; ok(sell(smith, hIdx()) !== '' && P.gold === g, '鐵鋪收了藥材');
    g = P.gold; ok(sell(apoth, hIdx()) === '' && P.gold > g && countItem('herb_zx') === 2, '藥鋪不收藥材');
    // 贓物只有收贓的收
    addItem('bread', 1, 1); const stIdx = P.inv.findIndex(i => i.st);
    ok(sellPrice(market, P.inv[stIdx]) === 0 && rejectWord('hy_market', P.inv[stIdx]) === '不收贓', '一般店收了贓物');
    // 議價熟練高時買價較低（暫時覆寫最簡版的 profLv）
    const base = buyPrice(smith, 'spear'), lv0 = profLv;
    profLv = (id) => (id === 'yi' ? 100 : 0); const cheap = buyPrice(smith, 'spear'); profLv = lv0;
    out.spear = [base, cheap]; ok(cheap < base, '議價沒影響買價');
    // 打烊：不能交易、面板寫開門時間
    at(22); const n0 = S.shops.hy_market.length; g = P.gold;
    const msg = buy(market, 0); out.closed = msg;
    ok(msg.includes('打烊') && msg.includes('07:00') && P.gold === g && S.shops.hy_market.length === n0, '打烊還能買');
    go(market); interactPanel(market); out.closedOpt = hmEl.querySelector('[data-act="trade"]').dataset.tip;   // 頭上按鈕（act.js）：說明在滑鼠提示
    ok(out.closedOpt.includes('打烊・07:00 開門'), '互動面板沒寫開門時間');
    const tb = hmEl.querySelector('[data-act="trade"]'); tb.click(); ok(tb.disabled && !PANEL && HEAD && tb.textContent.includes('07:00 開門'), '打烊時還開了交易面板');   // 互動卡（V2-RC）：打烊時買賣灰掉，小字寫幾點開門
    headClose();
    // 買光之後隔天清晨補回來
    at(10); const li = S.shops.hy_leather.findIndex(s => s.id === 'salt'), pij = who('np_pijiang');
    ok(buy(pij, li, 1e9) === '' && !S.shops.hy_leather.some(s => s.id === 'salt'), '沒買光');
    P._away = 1; while (S.t % 1440 !== 362) { S.t += 2; for (const e of S.ents) if (!e.dead) npcTurn(e); if (S.t % 1440 === 360) dawn(); } P._away = 0;
    ok((S.shops.hy_leather.find(s => s.id === 'salt') || {}).n === 8, '清晨沒補貨');
    // 店家銀兩不夠時賣不成
    at(10); P.inv = []; addItem('saber', 1); S.cash.hy_smith = 5; g = P.gold;
    const poor = sell(smith, 0); out.poor = poor;
    ok(poor.includes('銀子不夠') && P.gold === g && countItem('saber') === 1, '店家沒錢還收');
    S.cash.hy_smith = 999; ok(sell(smith, 0) === '' && P.gold > g && S.cash.hy_smith < 999, '店家有錢還不收');
    // 交易面板：選一列、Enter 買一件、買不起變紅、不收變淡
    P.gold = 100; P.inv = []; addItem('bread', 2); addItem('pot_hp', 1, 1);
    go(smith); tradePanel(smith);
    ok(panelEl.querySelectorAll('.gc .br.no').length > 0, '買不起沒變紅');
    const stc = [...panelEl.querySelectorAll('.gc.dim')].find(x => x.querySelector('.mk s')); stc.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    ok(panelEl.querySelectorAll('.gc.dim').length === 2 && panelEl.querySelector('.gbar').textContent.includes('不收贓'), '不收沒變暗或說明區沒寫不收贓');
    panelEl.querySelector('[data-arg="b3"]').click();   // 盾 90 兩（7G 兵甲 ×5），買得起
    const pb = buyPrice(smith, 'buckler'); g = P.gold;
    document.dispatchEvent(new KeyboardEvent('keydown', { code: 'Enter', bubbles: true }));
    ok(P.gold === g - pb && countItem('buckler') === 1, 'Enter 沒買到');
    ok(panelEl.querySelector('.tline').textContent.includes('議價 ' + profLv('yi')), '說明條沒寫議價');
    ok(panelEl.querySelector('.gc.hit') && panelEl.querySelector('b.bump'), '成交沒閃');
    closePanel();
    // 下手…：犯罪選項收在最後，點開才有扒竊、動手
    interactPanel(smith); const opts = [...hmEl.querySelectorAll('.hb')];
    ok(opts[opts.length - 1].classList.contains('crime') && !hmEl.querySelector('[data-act="steal"]'), '下手沒放最後');
    opts[opts.length - 1].click(); ok(hmEl.querySelector('[data-act="steal"]') && hmEl.querySelector('[data-act="attack"]'), '下手沒展開');
    headClose();
    // 客棧住一晚照舊版 8 兩
    at(12); P.gold = 30; P.x = inn.x; P.y = inn.y + 1; g = P.gold; rentRoom(inn); ok(P.gold === g - 8, '住一晚不是 8 兩');
    // 白天住一晚：睡 8 小時到 20:00，房間留到隔天中午，期間回房再睡（V2-AB）
    const roomLeft = P.room - S.t; useBed(K(ROOM_BED[0], ROOM_BED[1]));
    ok(roomLeft === 16 * 60 && S.t % 1440 === 360 && P.room - S.t === 360, '白天住一晚房間沒留到隔天中午或不能回房再睡 ' + roomLeft);
    // 送禮：送過一次才寫喜不喜歡
    at(12); const veg = who('stall_veg'); P.inv = []; addItem('bread', 2); P.x = veg.x; P.y = veg.y + 1;
    giftPanel(veg); ok(!panelEl.querySelector('.gc.lk'), '沒送過就寫了喜好');
    giveGift(veg, 0); giftPanel(veg); ok(panelEl.querySelector('.gc.lk .br').textContent === '♥', '送過還沒寫喜好');
    closePanel();
    return { out, fail };
  });
  console.log(JSON.stringify(r));
  if (shots) {
    require('fs').mkdirSync(shots, { recursive: true });
    const stage = async (name, fn, w) => {
      await p.setViewportSize({ width: w || 1280, height: 800 });
      await p.evaluate(fn); await p.evaluate(() => refreshHUD()); await p.waitForTimeout(150); await p.screenshot({ path: path.join(shots, name + '.png') });
    };
    const near = `const who = (id) => S.ents.find(x => x.def === id); closePanel(); const go = (e) => { P.x = e.x; P.y = e.y + 1; };`;
    await p.evaluate(() => { newGame(); closePanel(); S.t = 1440 + 600; P.gold = 60; P.inv = [{ id: 'hide', n: 2 }, { id: 'blade_rust', n: 1 }, { id: 'bread', n: 3 }, { id: 'pot_hp', n: 1, st: 1 }, { id: 'herb_zx', n: 4 }]; P.weapon = 'blade_rust'; });
    await stage('1_interact_fixed', `${near} const e = who('np_liu'); e.aff = 45; go(e); interactPanel(e);`);
    await stage('2_interact_folk', `${near} const e = who('stall_veg'); go(e); interactPanel(e);`);
    await stage('3_trade_select', `${near} P.gold = 25; const e = who('np_shigan'); go(e); tradePanel(e); panelEl.querySelector('[data-arg="b3"]').click();`);
    await stage('4_trade_market', `${near} P.gold = 60; const e = who('np_qian'); go(e); tradePanel(e); panelEl.querySelector('[data-arg="s0"]').click();`);
    await stage('5_interact_closed', `${near} S.t = 1440 + 21 * 60; const e = who('np_qian'); go(e); interactPanel(e);`);
    await stage('6_gift', `${near} S.t = 1440 + 600; const e = who('np_baizhu'); e.know = { bread: 3, herb_zx: 8 }; go(e); giftPanel(e);`);
    await stage('7_trade_narrow', `${near} const e = who('np_shigan'); go(e); tradePanel(e); panelEl.querySelector('[data-arg="b0"]').click();`, 420);
    await stage('8_interact_narrow', `${near} const e = who('np_liu'); go(e); interactPanel(e);`, 420);
  }
  console.log('ERRS', JSON.stringify(errs));
  await b.close();
  process.exit(r.fail.length || errs.length ? 1 : 0);
})();
