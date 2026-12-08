// V2-J：地方好感與個人交情。用法：node v2/tests/favor.js [截圖資料夾]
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
    const who = (id) => S.ents.find(x => x.def === id), fresh = () => { newGame(); closePanel(); S.t = 1440 + 600; fvState(); };
    // 被看見的扒竊扣 5，沒被看見不扣；目擊者記仇 40（旁人）、苦主 60
    fresh(); const w = who('stall_veg'), v = who('stall_fish');
    crime('steal', { seenBy: [] }); ok(S.favor.v === 0, '沒被看見也扣了');
    w.aff = 0; v.aff = 0; crime('steal', { victim: v, seenBy: [w] }); out.seen = S.favor.v;
    ok(S.favor.v === -5, '被看見的扒竊不是 −5');
    out.grudge = [w.aff, v.aff];   // crime() 本身還會再扣 10（V2-H 的範圍）
    ok(w.aff <= -40 && v.aff <= -60 && v.aff < w.aff, '記仇的幅度不對');
    // 同一刻多件惡事只算最重的：偷（−5）＋傷人（−8）＝ −8
    fresh(); crime('steal', { seenBy: [w] }); crime('assault', { seenBy: [w] }); crime('steal', { seenBy: [w] });
    ok(S.favor.v === -8, '同一刻的惡事沒取最重：' + S.favor.v);
    S.t += 2; crime('steal', { seenBy: [w] }); ok(S.favor.v === -13, '下一刻沒另算');
    // 每天正向最多 +3（捐輸自己每天最多 +2）
    fresh(); for (let i = 0; i < 10; i++) favorAdd(1, 'alms'); ok(S.favor.v === 3, '每天正向超過 3：' + S.favor.v);
    S.t += 1440; favorDonate(100); favorDonate(100); ok(S.favor.v === 5, '捐輸每天不是最多 +2：' + S.favor.v);
    // 消退：正的 10 天沒變動後每 3 天 −1；負的每 6 天 +1
    fresh(); S.favor.v = 20; S.favor.last = day();
    const pass = (n) => { for (let i = 0; i < n; i++) { S.t += 1440; favorDawn(); } };
    pass(12); ok(S.favor.v === 20, '太早消退'); pass(1); ok(S.favor.v === 19, '第 13 天沒消退');
    pass(3); ok(S.favor.v === 18, '每 3 天沒 −1');
    S.favor.v = -10; S.favor.last = day(); pass(6); ok(S.favor.v === -9, '負的六天沒回 1');
    // 恩人檔店價九折、仇視 ×1.25；商會（雜貨行）不算；住一晚仇視 12 兩、熟面 7 兩
    fresh(); const smith = who('np_shigan'), market = who('np_qian'), lp = (id) => listPrice('hy_smith', id);
    const base = buyPrice(smith, 'spear'), mb = buyPrice(market, S.shops.hy_market[0].id);
    S.favor.v = 80; const grace = buyPrice(smith, 'spear'), mg = buyPrice(market, S.shops.hy_market[0].id), lodgeG = lodgeCost(INN.rest);
    S.favor.v = -80; const hate = buyPrice(smith, 'spear'), lodgeH = lodgeCost(INN.rest);
    out.spear = { base, grace, hate }; out.lodge = [lodgeH, lodgeG];
    ok(grace === Math.max(1, Math.round(lp('spear') / priceBonus() * 0.9)), '恩人不是九折');
    ok(hate === Math.max(1, Math.round(lp('spear') / priceBonus() * 1.25)), '仇視不是 ×1.25');
    ok(mg === mb, '商會的店也打折');
    ok(lodgeH === 12 && lodgeG === 7, '住宿價不對');
    // 恩人掩護倍率、告發機率
    S.favor.v = 80; ok(favorCover() === 0.5, '恩人沒掩護'); S.favor.v = 0; ok(favorCover() === 1, '生面也掩護');
    // 光顧：同一店主每天一次 +1，最多 25；交談每天 +1，最多 10
    fresh(); smith.aff = 0; P.gold = 999; buy(smith, 0); buy(smith, 0); ok(smith.aff === 1, '一天光顧兩次都加');
    smith.aff = 25; S.t += 1440; buy(smith, 0); ok(smith.aff === 25, '光顧超過 25');
    w.aff = 9; w.talkDay = 0; talkLine(w); ok(w.aff === 10, '交談沒加'); w.talkDay = 0; talkLine(w); ok(w.aff === 10, '交談超過 10');
    // 稱呼：檔次變了，開口的方式跟著變
    fresh(); const veg = who('stall_veg'), liu = who('np_liu'), calls = {};
    for (const [t, v0] of [['hate', -80], ['cold', -30], ['plain', 0], ['known', 20], ['kin', 50], ['grace', 80]]) {
      S.favor.v = v0; ok(favorTier() === t, '檔次不對：' + t);
      calls[t] = [greetLine(veg), greetLine(liu)];
    }
    out.calls = calls;
    ok(calls.grace[0].startsWith('恩公，') && calls.known[0].startsWith('熟客，') && calls.hate[0].includes('那個人') && !/^(恩公|熟客|客官)/.test(calls.plain[0]), '路人沒照檔次稱呼');
    ok(calls.grace[1] === SHL_LORE.NPC.np_liu.greetFav.grace && calls.hate[1] === SHL_LORE.NPC.np_liu.greetFav.cold && calls.kin[1] === SHL_LORE.NPC.np_liu.greetFav.known, '店主沒照檔次換招呼');
    // 角色面板的狀態區
    S.favor.v = 20; charPanel(); out.row = panelEl.querySelector('.stats').textContent;
    ok(out.row.includes('灰窯鎮熟面'), '角色面板沒寫地方好感'); closePanel();
    // 檔次變化寫進訊息、存讀檔帶著
    fresh(); favorAdd(3, 'alms'); S.favor.v = 14; favorAdd(1, 'alms'); S.t += 1440; favorAdd(1, 'alms');
    out.log = S.log.slice(-3).map(x => x.t); ok(out.log.some(t => t.includes('當你是熟客')), '升檔沒寫訊息');
    ok(loadState(serialize()) && S.favor.v === 15 && S.favor.peak === 'known', '存讀檔沒帶好感');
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
    await p.evaluate(() => { newGame(); closePanel(); S.t = 1440 + 600; P.gold = 200; fvState(); });
    await stage('1_char_known', `${near} S.favor.v = 20; charPanel();`);
    await stage('2_char_hate', `${near} S.favor.v = -60; charPanel();`);
    await stage('3_trade_hate', `${near} S.favor.v = -60; const e = who('np_shigan'); go(e); tradePanel(e);`);
    await stage('4_trade_grace', `${near} S.favor.v = 80; const e = who('np_shigan'); go(e); tradePanel(e);`);
    await stage('5_talk_grace_folk', `${near} S.favor.v = 80; const e = who('stall_veg'); go(e); interactPanel(e);`);
    await stage('6_talk_hate_folk', `${near} S.favor.v = -60; const e = who('stall_veg'); go(e); interactPanel(e);`);
    await stage('7_talk_known_folk', `${near} S.favor.v = 20; const e = who('kiln_w1'); go(e); interactPanel(e);`);
    await stage('8_talk_grace_inn', `${near} S.favor.v = 80; const e = who('np_liu'); go(e); interactPanel(e);`);
    await stage('9_talk_hate_inn', `${near} S.favor.v = -60; const e = who('np_liu'); go(e); interactPanel(e);`);
    await stage('10_char_narrow', `${near} S.favor.v = 80; charPanel();`, 420);
  }
  console.log('ERRS', JSON.stringify(errs));
  await b.close();
  process.exit(r.fail.length || errs.length ? 1 : 0);
})();
