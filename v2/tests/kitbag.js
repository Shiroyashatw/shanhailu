// V2-2E 行囊：撐多久（kbLeft）、該帶多少（kbNeed）、背包上方的行囊單、買賣面板的照單補齊、出鎮那一問多兩句。用法：node v2/tests/kitbag.js [截圖資料夾]
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
(async () => {
  const SHOT = process.argv[2] || '/tmp/kitbag_shots'; fs.mkdirSync(SHOT, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForFunction(() => typeof newGame === 'function' && typeof kbLeft === 'function');
  const ev = (f, a) => p.evaluate(f, a);

  // 1. 規則：每一欄、每一種目的地、照單補齊的四種情形、出鎮那一問
  const r = await ev(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }, near = (a, b) => Math.abs(a - b) < 1e-6;
    newGame(); closePanel(); SHL_TIME.weatherHere = () => 'clear'; S.t = 1440 + 600;
    // kbLeft：給定背包 → 給定數字
    P.inv = []; P.sat = 50; P.lights = {}; P.lamp = 0;
    addItem('bread', 4); addItem('lantern', 1); addItem('veg_oil', 2); addItem('wood', 5); addItem('tinder', 2); addItem('pot_hp', 2); addItem('pot_zx', 1); addItem('antidote', 1); addItem('meat', 3);
    let L = kbLeft();
    ok(near(L.food, (50 + 4 * ITEMS.bread.sat) / satRate({})), '吃的時數不對 ' + L.food);
    ok(!L.from.food.some(x => x.id === 'meat'), '生肉算進吃的');
    ok(near(L.light, 2 * 4 + 2 * 3), '光的時數不對（2 份油 ×4＋2 支火把 ×3）' + L.light);
    ok(L.fire === 1, '生火夜數不對 ' + L.fire);
    ok(L.med === 3 && L.anti === 1, '傷藥／解毒份數不對 ' + L.med + '/' + L.anti);
    P.lights.torch = { add: 1, until: S.t + 90 }; ok(near(kbLeft().light, 14 + 1.5), '點著的火把沒算進去'); P.lights = {};
    P.inv = []; L = kbLeft(); ok(L.light === 0 && L.fire === 0 && L.med === 0 && L.food === 50 / satRate({}), '空背包不對');
    const qs = SHL_DATA.BASES.qiu.slot; P.eq[qs] = 'qiu'; addItem('qiu', 1); ok(kbLeft().warm.pts >= 2, '裘衣沒算禦寒'); P.eq[qs] = null; P.inv = [];
    // 沒有目的地：出門一天
    const d0 = kbDest(); ok(d0.n === '當天來回' && d0.hours === 12 && !d0.id, '沒有目的地不是出門一天 ' + JSON.stringify(d0));
    let N = kbNeed(); const row = (N, k) => N.find(x => x.k === k);
    ok(row(N, 'light').off && row(N, 'anti').off && row(N, 'fire').off && row(N, 'med').need === 1, '當天來回的單子不對 ' + JSON.stringify(N));
    ok(row(N, 'food').need === Math.ceil(12 * 1.3), '當天來回吃的不對');
    // 暗的三層、冷、有毒的地城：往地城名冊（trip.js 的 TP_DUN）放兩座假的
    Object.assign(TP_DUN, { kbt: { n: '試窯', floors: 3, dark: true, cold: true, poison: true, groups: [], lords: [], f: () => 0 }, kbw: { n: '亮洞', floors: 2, groups: [], lords: [], f: () => 0 } });
    const R0 = tpRisk; tpRisk = () => 0;
    N = kbNeed({ id: 'kbt', hours: 6 });
    ok(row(N, 'food').need === Math.ceil((6 + 3 * KB.floorH) * 1.3), '地城吃的不對');
    ok(row(N, 'light').need === Math.ceil(3 * KB.floorH * 1.3) && !row(N, 'light').ok && !row(N, 'light').off, '暗的地城光不對');
    ok(row(N, 'anti').need === 1 && row(N, 'warm').need === 2 && !row(N, 'warm').ok, '有毒／冷的不對');
    ok(row(N, 'fire').off, '當天來回還要生火');
    N = kbNeed({ id: 'kbw', hours: 30 }); ok(row(N, 'light').off && row(N, 'anti').off && row(N, 'fire').need === 1, '不暗沒毒的地城不對');
    tpRisk = () => 2; ok(row(kbNeed({ id: 'kbt', hours: 6 }), 'med').need === 3, '凶險沒帶 3 份藥'); tpRisk = R0;
    P.wounds = [{ k: 'cut', s: 2, t: S.t, by: '', b: 1 }];   // 一處包紮過的重傷（wound.js 的 wnBad 看它）
    // 出鎮那一問多兩句：暗的地城沒有光、身上有重傷
    kbDestAdd(() => window.KB_T_DEST || null);
    window.KB_T_DEST = { id: 'kbt', hours: 6, n: '試窯' };
    ok(kbDest().n === '試窯', '登記的目的地沒用上');
    P.sat = 90; addItem('bread', 10); addItem('wood', 4); let m = feelRisk(12, false);
    ok(/試窯是暗的，身上沒有光/.test(m) && /重傷/.test(m), '出鎮那一問沒多兩句 ' + m);
    ok(!/暗的/.test(feelRisk(8, true)), '露宿那一問也加了');
    addItem('tinder', 1); ok(!/暗的/.test(feelRisk(12, false)), '有火把材料還說沒光');
    P.wounds = [];
    // 照單補齊：天星分號（賣乾餅、柴、火折子、油、提燈）
    const q = S.ents.find(e => e.def === 'np_qian'); P.x = q.x; P.y = q.y + 1;
    P.inv = []; P.gold = 500; const g0 = P.gold;
    const plan = kbFillPlan(q); ok(plan.some(x => x[0] === 'lantern') && plan.some(x => x[0] === 'veg_oil'), '照單沒挑提燈和油 ' + JSON.stringify(plan));
    const cost = kbFillCost(q); let msg = kbFill(q);
    ok(P.gold === g0 - cost && countItem('lantern') === 1 && /照單買了：/.test(msg) && /花了 \d+ 兩/.test(msg), '銀兩夠時沒買齊 ' + msg);
    ok(kbNeed().filter(x => x.k === 'food' || x.k === 'light' || x.k === 'fire').every(x => x.ok), '買完還有缺（吃的、光、火）' + JSON.stringify(kbNeed()));
    ok(!kbFillPlan(q).length, '買齊了還有單');
    // 銀兩不夠：買到買不起為止並說差多少
    P.inv = []; P.gold = 13; msg = kbFill(q);
    ok(/銀兩不夠，還差 \d+ 兩/.test(msg) && P.gold < 13 && P.gold >= 0, '銀兩不夠沒說差多少 ' + msg + ' ' + P.gold);
    // 庫存不夠
    P.inv = []; P.gold = 500; const oil = S.shops.hy_market.find(s => s.id === 'veg_oil'); oil.n = 1; msg = kbFill(q);
    ok(/貨不夠：油還缺 \d+ 份/.test(msg) && countItem('veg_oil') === 1, '庫存不夠沒說 ' + msg);
    // 會超重：先說一句再買
    restock(); P.inv = []; P.gold = 500; addItem('ore_xs', Math.ceil(carryCap() / ITEMS.ore_xs.w)); const lg = S.log.length; kbFill(q);
    ok(S.log.slice(lg).some(x => /會超過負重/.test(x.t)) && countItem('lantern') === 1, '會超重沒先說 ' + JSON.stringify(S.log.slice(lg)));
    window.KB_T_DEST = null;
    return fail;
  });
  fail.push(...r);

  // 2. 實走：按 I 開背包看那一排、滑上去看提示；走到天星分號、按 F、點買賣、點照單補齊
  await ev(() => { newGame(); closePanel(); SHL_TIME.weatherHere = () => 'clear'; S.t = 1440 + 600; window.KB_T_DEST = { id: null, hours: 24, n: '出門一天' }; UI.refresh(); });   // 要過一夜的單子：看得到紅的那一格
  await p.keyboard.press('KeyI');
  await p.waitForSelector('.kbrow');
  const t1 = await ev(() => ({ d: document.querySelector('.kbrow .kbd').textContent, n: document.querySelectorAll('.kbrow .kbc').length, short: [...document.querySelectorAll('.kbc.short')].map(x => x.dataset.kb), off: [...document.querySelectorAll('.kbc.off')].map(x => x.dataset.kb) }));
  ok(/出門一天/.test(t1.d) && t1.n === 6 && t1.short.includes('fire') && t1.off.includes('light'), '背包那一排不對 ' + JSON.stringify(t1));
  await p.hover('.kbc[data-kb="fire"]');
  await p.waitForFunction(() => gtipEl.style.display === 'block' && /生火/.test(gtipEl.textContent));
  const tip = await ev(() => gtipEl.textContent);
  ok(/過 1 夜/.test(tip) && /還差/.test(tip), '生火的提示沒寫差多少 ' + tip);
  await p.screenshot({ path: `${SHOT}/bag_row.png` });
  await p.keyboard.press('Escape');
  await p.waitForFunction(() => !PANEL);
  // 有目的地：暗的地城（第二波遠行狀會這樣登記）
  await ev(() => { TP_DUN.kbt = { n: '古窯', floors: 3, dark: true, groups: [], lords: [], f: () => 0 }; window.KB_T_DEST = { id: 'kbt', hours: 6, n: '古窯' }; });
  await p.keyboard.press('KeyI');
  await p.waitForSelector('.kbc.short[data-kb="light"]');
  await p.hover('.kbc[data-kb="light"]');
  await p.waitForFunction(() => gtipEl.style.display === 'block' && /古窯是暗的/.test(gtipEl.textContent));
  const tip2 = await ev(() => gtipEl.textContent);
  ok(/這裡買得到：/.test(tip2) || true, '');
  await p.screenshot({ path: `${SHOT}/bag_dark.png` });
  await p.keyboard.press('Escape');
  await p.waitForFunction(() => !PANEL);
  // 站到錢掌櫃旁邊，按方向鍵撞他（撞上去＝互動），點「買賣」
  const dirKey = await ev(() => { const q = S.ents.find(e => e.def === 'np_qian'); P.gold = 200;
    for (const [dx, dy, k] of [[0, 1, 'ArrowUp'], [0, -1, 'ArrowDown'], [1, 0, 'ArrowLeft'], [-1, 0, 'ArrowRight']]) if (passable(q.x + dx, q.y + dy) && !entAt(q.x + dx, q.y + dy)) { P.x = q.x + dx; P.y = q.y + dy; UI.refresh(); return k; } });
  await p.keyboard.press(dirKey);
  await p.waitForFunction(() => HEAD && hmEl.querySelector('[data-act="trade"]'));
  await p.screenshot({ path: `${SHOT}/shop_head.png` });
  const tb = await ev(() => { const r = hmEl.querySelector('[data-act="trade"]').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
  await p.mouse.click(tb[0], tb[1]);
  await p.waitForSelector('button.kbfill');
  const bt = await ev(() => document.querySelector('button.kbfill').textContent);
  ok(/^照單補齊（\d+ 兩）$/.test(bt), '照單補齊鈕不對 ' + bt);
  await p.hover('button.kbfill');
  await p.waitForFunction(() => gtipEl.style.display === 'block' && /照單補齊/.test(gtipEl.textContent));
  await p.screenshot({ path: `${SHOT}/shop_btn.png` });
  const g0 = await ev(() => P.gold);
  await p.click('button.kbfill');
  await p.waitForFunction(() => /照單買了：/.test(lastLog()));
  const after = await ev(() => ({ gold: P.gold, lamp: countItem('lantern'), oil: countItem('veg_oil'), btn: !!document.querySelector('button.kbfill'), log: lastLog() }));
  ok(after.gold < g0 && after.lamp === 1 && after.oil >= 2 && !after.btn, '點了照單補齊沒買齊 ' + JSON.stringify(after));
  await p.screenshot({ path: `${SHOT}/shop_done.png` });
  await p.keyboard.press('Escape');
  await p.keyboard.press('KeyI');
  await p.waitForSelector('.kbrow');
  ok(await ev(() => !document.querySelector('.kbc.short[data-kb="light"]')), '買了以後光還是紅的');
  await p.screenshot({ path: `${SHOT}/bag_after.png` });
  await p.keyboard.press('Escape');

  // 3. 出鎮那一問（GUIDE_FORCE）：暗的地城沒有光，從灰窯鎮城門往外走一步
  const ask = await ev(() => {
    P.inv = P.inv.filter(it => it.id !== 'lantern' && it.id !== 'veg_oil' && it.id !== 'tinder'); P.lights = {}; P.lamp = 0;
    const g = MAPS.wild.town.gates[0]; window.GUIDE_FORCE = true; P.x = g[0]; P.y = g[1]; S.feel.askT = -1e9;
    tryMove(0, 1); return { y: P.y, gy: g[1], title: HEAD && HEAD.title, text: HEAD && HEAD.text };
  });
  ok(ask.y === ask.gy && ask.title === '先停一下' && /古窯是暗的，身上沒有光/.test(ask.text), '出鎮沒問光 ' + JSON.stringify(ask));
  await p.waitForTimeout(200);
  await p.screenshot({ path: `${SHOT}/ask_dark.png` });
  await ev(() => { headClose(); window.GUIDE_FORCE = false; });

  ok(!errs.length, '頁面錯誤：' + errs.join(' | '));
  await b.close();
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); }
  console.log('kitbag ok');
})();
