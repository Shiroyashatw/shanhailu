// V2-UB：格子式的背包、買賣、箱子（grid.js）。用法：node v2/tests/grid.js
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch(), errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; });   // 跑條立刻完成（act.js）
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForTimeout(500);
  const ev = (f, a) => p.evaluate(f, a);
  const inView = () => ev(() => { const r = panelEl.getBoundingClientRect(); return r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; });
  const cell = (pre) => `#panel .gc[data-arg="${pre}"]`;
  await ev(() => { newGame(); closePanel(); S.t = 1440 + 600; P.gold = 100; P.inv = []; P.sat = 40; addItem('bread', 3); addItem('herb_zx', 2, 1); addItem('herb_zx', 1, 'star'); addItem('saber', 1); equip('saber'); refreshHUD(); });

  // 背包：全是格子、沒有清單列；記號（E、贓物紅點）；選中出動作列；方向鍵移動；雙擊吃掉食物
  await ev(() => invPanel());
  const inv = await ev(() => ({ cells: panelEl.querySelectorAll('.grid .gc[data-g]').length, rows: panelEl.querySelectorAll('.it').length, e: panelEl.querySelector('.gc .mk') && [...panelEl.querySelectorAll('.gc .mk')].map(x => x.innerHTML).join(), acts: panelEl.querySelectorAll('.gbar .opt').length }));
  ok(inv.cells === 4 && inv.rows === 0 && /E/.test(inv.e) && /data-m="1"/.test(inv.e) && /data-m="star"/.test(inv.e) && inv.acts === 0, '背包不是格子或記號不對（贓物與天星貨要各一格） ' + JSON.stringify(inv));
  ok(await inView(), '背包超出 1280×800');
  ok(await ev(() => { PANEL.sel = invKey(P.inv.find(i => i.st === 'star')); renderPanel(); const t = panelEl.querySelector('.gbar').textContent; PANEL.sel = null; renderPanel(); return t.includes('天星貨') && t.includes(MARK_FADE + ' 天後淡掉'); }), '選中那一條沒寫記號與淡掉的天數');
  const bk = await ev(() => invKey(P.inv.find(i => i.id === 'bread')));
  await p.click(cell(bk)); await p.waitForTimeout(450);
  ok(await ev(() => panelEl.querySelectorAll('.gbar .opt').length >= 2 && panelEl.querySelector('.gbar .opt').textContent.includes('吃')), '選中後沒有動作列');
  await p.keyboard.press('ArrowRight');
  ok(await ev((bk) => PANEL.sel !== bk && PANEL.sel === invKey(P.inv[1]), bk), '方向鍵沒移動選取');
  const s0 = await ev(() => P.sat);
  await p.dblclick(cell(bk)); await p.waitForTimeout(100);
  ok(await ev(() => countItem('bread')) === 2 && await ev(() => P.sat) > s0, '雙擊沒吃掉乾餅');
  await p.keyboard.press('Escape');

  // 買賣：兩邊都是格子、每格右下角是價錢、不收的變暗；Shift＋點買一個、雙擊賣一個
  await ev(() => { const e = S.ents.find(x => x.def === 'np_qian'); P.x = e.x; P.y = e.y + 1; tradePanel(e); });
  const tr = await ev(() => { const g = [...panelEl.querySelectorAll('.g2 .grid')]; return { grids: g.length, priced: g.every(x => [...x.querySelectorAll('.gc[data-g]')].every(c => /^(\d+|—)$/.test(c.querySelector('.br').textContent))), dim: panelEl.querySelectorAll('.g2 section:last-child .gc.dim').length, cells: g.map(x => x.querySelectorAll('.gc[data-g]').length) }; });
  ok(tr.grids === 2 && tr.priced && tr.cells[0] > 0 && tr.cells[1] === 4, '買賣不是兩邊格子或有格子沒寫價錢 ' + JSON.stringify(tr));
  ok(tr.dim === 2, '不收的贓物沒變暗 ' + tr.dim);   // 天星分號不收有記號的止血草（贓物、天星貨）
  ok(await inView(), '買賣面板超出 1280×800');
  const buy = await ev(() => { const st = S.shops.hy_market, i = st.findIndex(s => s.id === 'bread'), e = S.ents.find(x => x.def === 'np_qian'); return { i, price: buyPrice(e, 'bread'), shown: +panelEl.querySelector(`.gc[data-arg="b${i}"] .br`).textContent }; });
  ok(buy.price === buy.shown, '格子上的買價不對');
  let g0 = await ev(() => P.gold), n0 = await ev(() => countItem('bread'));
  await p.click(cell('b' + buy.i), { modifiers: ['Shift'] }); await p.waitForTimeout(100);
  ok(await ev(() => P.gold) === g0 - buy.price && await ev(() => countItem('bread')) === n0 + 1, 'Shift＋點沒買到一個');
  const sl = await ev(() => { const e = S.ents.find(x => x.def === 'np_qian'), i = P.inv.findIndex(x => x.id === 'saber'); return { i, price: sellPrice(e, P.inv[i]) }; });
  g0 = await ev(() => P.gold);
  await p.dblclick(cell('s' + sl.i)); await p.waitForTimeout(100);
  ok(sl.price > 0 && await ev(() => P.gold) === g0 + sl.price && await ev(() => countItem('saber')) === 0, '雙擊沒賣掉一個');
  ok(await ev(() => panelEl.querySelectorAll('.g2 section:last-child .gc[data-g]').length === bagList().length && !panelEl.querySelector('.gc.sel')), '賣完背包格子沒跟著變');
  await p.keyboard.press('Escape');

  // 箱子：選中拿走、選中放入一個
  const k = await ev(() => { const k = +Object.keys(S.cont).find(k => S.cont[k].free || S.cont[k].z < 0); const c = S.cont[k]; c.lock = 0; c.items = [{ id: 'egg', n: 2 }]; containerPanel(k); return k; });
  ok(await inView(), '箱子面板超出 1280×800');
  await p.click(cell('c0')); await p.click('#panel .gbar .opt[data-act="take"]'); await p.waitForTimeout(80);
  ok(await ev((k) => !S.cont[k].items.length && countItem('egg') === 2, k), '箱子拿不出來');
  const bi = await ev(() => bagList().findIndex(x => x.id === 'bread'));
  await p.click(cell('p' + bi)); await p.click('#panel .gbar .opt[data-act="put"][data-arg="1"]'); await p.waitForTimeout(80);
  ok(await ev((k) => S.cont[k].items.some(x => x.id === 'bread' && x.n === 1), k), '放不進箱子');
  await p.keyboard.press('Escape');

  // 第 37 批 7B：背包照種類排、裝備跟身上的比、I 再按一次關上；買賣寫得出為什麼不行；箱子全拿、Tab 換邊；鑑定用鍵盤
  await ev(() => { closePanel(); P.inv = []; P.gold = 100; addItem('bread', 2); addItem('herb_zx', 1); addItem('saber', 1); equip('saber'); addItem('spear', 1); invPanel(); });
  ok(await ev(() => [...panelEl.querySelectorAll('.inv-bag .gc[data-g]')].map(b => b.getAttribute('aria-label')).join() === '長刀,長槍,乾餅,止血草'), '背包沒照種類、名字排 ' + await ev(() => [...panelEl.querySelectorAll('.inv-bag .gc[data-g]')].map(b => b.getAttribute('aria-label')).join()));
  ok(await ev(() => { PANEL.sel = invKey(P.inv.find(i => i.id === 'spear')); renderPanel(); const t = panelEl.querySelector('.gbar').textContent; return t.includes('比身上的長刀') && !!panelEl.querySelector('.gbar .dn') && t.includes('價值'); }), '裝備沒跟身上的比');
  await p.keyboard.press('KeyI'); ok(await ev(() => !PANEL), '背包開著按 I 沒關上');
  await ev(() => { const e = S.ents.find(x => x.def === 'np_qian'); P.x = e.x; P.y = e.y + 1; P.gold = 1; tradePanel(e); PANEL.sel = ['b', S.shops.hy_market.findIndex(s => buyPrice(e, s.id, s.q) > 1)]; renderPanel(); });
  ok(await ev(() => panelEl.querySelector('.gbar .bad').textContent.includes('銀兩不夠') && /買價 \d+ 兩/.test(panelEl.querySelector('.gbar').textContent) && !!panelEl.querySelector('.keyl')), '買不起沒寫為什麼或沒寫買價、按鍵列');
  await ev(() => { P.gold = 500; renderPanel(); });
  ok(await ev(() => { const e = PANEL.e, s = S.shops.hy_market[PANEL.sel[1]], p = buyPrice(e, s.id, s.q), x = panelEl.querySelector('.gbar .opt[data-arg="5"] em'); return x && x.textContent === p * Math.min(5, s.n) + ' 兩'; }), '買 5 沒寫總價');
  const k2 = await ev(() => { closePanel(); const k = +Object.keys(S.cont).find(k => S.cont[k].free || S.cont[k].z < 0); const c = S.cont[k]; c.lock = 0; c.items = [{ id: 'egg', n: 2 }, { id: 'herb_zx', n: 1 }]; containerPanel(k); return k; });
  await p.keyboard.press('Tab'); ok(await ev(() => PANEL.sel && PANEL.sel[0] === 'c'), 'Tab 沒選到箱子那邊');
  await p.keyboard.press('Tab'); ok(await ev(() => PANEL.sel && PANEL.sel[0] === 'p'), 'Tab 沒換到背包那邊');
  await p.click('#panel .gbar .opt[data-act="all"]'); ok(await ev((k) => !S.cont[k].items.length && countItem('egg') === 2, k2), '全拿沒拿光');
  await ev(() => { closePanel(); addItem('mail', 1, 0, 'blue'); P.inv[P.inv.length - 1].u = 1; identPanel(S.ents.find(x => x.def === 'np_qian')); });
  await p.keyboard.press('ArrowRight'); await p.keyboard.press('Enter');
  ok(await ev(() => !P.inv.some(x => x.u) && PANEL.got.length === 1), '鑑定面板用鍵盤鑑不了');
  await p.keyboard.press('Escape');

  // 滑過格子：有說明區的面板寫進說明區（第 37 批 7B），不另外跳說明卡；移開換回原本那一條
  await ev(() => invPanel()); await p.hover('#panel .grid .gc[data-g]');   // 背包的第一格（data-g 0 現在是裝備格的說明）
  ok(await ev(() => $('gtip').style.display !== 'block' && panelEl.querySelector('.gbar.peek .gb-t').textContent.includes('斤')), '滑過格子說明區沒換');
  await p.mouse.move(5, 5);
  ok(await ev(() => !panelEl.querySelector('.gbar.peek')), '滑開說明區沒換回來');
  // 沒有說明區的面板（製作）照舊跳說明卡
  await ev(() => { closePanel(); addItem('meat', 1); craftPanel('peng', 'fire'); }); await p.hover('#panel .grid .gc[data-g]');
  ok(await ev(() => { const t = $('gtip'), r = t.getBoundingClientRect(); return t.style.display === 'block' && r.right <= innerWidth && r.bottom <= innerHeight; }), '說明卡沒出來');

  console.log(fail.length ? 'FAIL\n' + fail.join('\n') : 'grid ok');
  console.log('ERRS', JSON.stringify(errs));
  await b.close(); process.exit(fail.length || errs.length ? 1 : 0);
})();
