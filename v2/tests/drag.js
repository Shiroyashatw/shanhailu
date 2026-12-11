// V2-PC：拖曳（drag.js）。用真的滑鼠拖：背包→技能列、技能列交換與拖出去、背包↔裝備格、交易拖賣拖買、錢不夠回彈、箱子。
// 用法：node v2/tests/drag.js [截圖資料夾]
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch(), errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForTimeout(500);
  const ev = (f, a) => p.evaluate(f, a), dir = process.argv[2], shot = (n) => dir && p.screenshot({ path: path.join(dir, n) });
  if (dir) require('fs').mkdirSync(dir, { recursive: true });
  const mid = async (sel) => { const r = await p.locator(sel).first().boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
  // 從 a 拖到 b（選擇器或座標）；hold：放開前要做的事（截圖、按 Shift）
  async function drag(a, to, hold) {
    const [x0, y0] = await mid(a), [x1, y1] = typeof to === 'string' ? await mid(to) : to;
    await p.mouse.move(x0, y0); await p.mouse.down(); await p.mouse.move(x0 + 12, y0 + 12, { steps: 3 }); await p.mouse.move(x1, y1, { steps: 10 });
    if (hold) await hold(); await p.mouse.up(); await p.waitForTimeout(60);
  }
  const inv = (id) => ev((id) => `[data-drag="inv:${P.inv.findIndex(x => x.id === id && !x.u)}"]`, id);
  await ev(() => { newGame(); closePanel(); S.t = 1440 + 600; P.gold = 100; P.inv = []; P.bar = []; for (const s in P.eq) P.eq[s] = null; addItem('bread', 3); addItem('pot_hp', 2); addItem('saber', 1); addItem('ore_fe', 4); refreshHUD(); invPanel(); });

  // 開著背包：技能列在遮罩上面、看得到也點得到
  ok(await ev(() => { const r = $('skills').getBoundingClientRect(), el = document.elementFromPoint(r.left + 20, r.top + 20); return el && !!el.closest('#skills') && panelEl.getBoundingClientRect().bottom < r.top; }), '開著背包時技能列被面板或遮罩蓋住');

  // 背包→技能列：跟著滑鼠的圖示、目標亮框；放上去
  await drag(await inv('bread'), '#skills [data-drop="bar:2"]', async () => {
    ok(await ev(() => $('dghost').style.display === 'block' && !!document.querySelector('#skills .dz-ok')), '拖的時候沒有跟著的圖示或目標沒亮框');
    await shot('drag_bar.png');
  });
  ok(await ev(() => P.bar[0] === 'bread' && $('dghost').style.display === 'none'), '吃的拖不上技能列 ' + await ev(() => JSON.stringify(P.bar)));
  await drag(await inv('pot_hp'), '#skills [data-drop="bar:0"]');   // 放在有東西的格子＝換掉那一格
  ok(await ev(() => JSON.stringify(P.bar)) === '["pot_hp"]', '放到有東西的格子沒換掉 ' + await ev(() => JSON.stringify(P.bar)));
  await drag(await inv('bread'), '#skills [data-drop="bar:5"]');
  // 不能放的：閃紅框、回彈、說原因
  await drag(await inv('ore_fe'), '#skills [data-drop="bar:1"]');
  ok(await ev(() => JSON.stringify(P.bar) === '["pot_hp","bread"]' && !!document.querySelector('#skills .dz-bad') && PANEL.msg.includes('放不上')), '材料拖上技能列沒被擋下 ' + await ev(() => JSON.stringify([P.bar, PANEL.msg])));
  // 技能列：格子之間交換、拖到外面拿掉
  await drag('#skills [data-drag="bar:0"]', '#skills [data-drop="bar:1"]');
  ok(await ev(() => JSON.stringify(P.bar)) === '["bread","pot_hp"]', '技能列格子之間拖沒交換');
  await drag('#skills [data-drag="bar:1"]', [640, 300]);
  ok(await ev(() => JSON.stringify(P.bar)) === '["bread"]', '技能列拖出去沒拿掉');
  ok(await ev(() => !!PANEL && countItem('bread') === 3), '拖完不該順便點到（吃掉或關面板）');

  // 背包↔裝備格
  await drag(await inv('saber'), '[data-drop="eq:head"]');
  ok(await ev(() => !P.eq.head && !P.eq.main), '刀拖到頭盔格不該穿上');
  await drag(await inv('saber'), '[data-drop="eq:main"]', () => shot('drag_eq.png'));
  ok(await ev(() => P.eq.main === 'saber'), '拖到主手格沒穿上');
  await drag('[data-drag="eq:main"]', '#panel .grid[data-drop="bag"]');
  ok(await ev(() => !P.eq.main), '裝備格拖回背包沒卸下');
  // 原本的點擊照舊：點一格選取、點裝備格卸下
  await p.click(await inv('bread')); ok(await ev(() => PANEL.sel === invKey(P.inv.find(x => x.id === 'bread'))), '點一下沒選取');
  await ev(() => { equip('saber'); renderPanel(); }); await p.click('[data-drag="eq:main"]'); ok(await ev(() => !P.eq.main), '點裝備格沒卸下');
  await p.keyboard.press('Escape');

  // 技能列在面板關著時也能拖（交換）
  await ev(() => { P.bar = ['bread', 'pot_hp']; refreshHUD(); });
  await drag('#skills [data-drag="bar:0"]', '#skills [data-drop="bar:1"]');
  ok(await ev(() => JSON.stringify(P.bar)) === '["pot_hp","bread"]', '沒開面板時技能列不能拖');
  await ev(() => { P.sat = 40; P.hp = 30; });   // 拖出去再拖回同一格：不算按下（不會吃掉）
  const c0 = await ev(() => countItem('bread') + countItem('pot_hp'));
  await ev(() => { P.bar = ['pot_hp', 'bread']; refreshHUD(); });
  { const [x, y] = await mid('#skills [data-drag="bar:0"]'); await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x, y - 60, { steps: 5 }); await p.mouse.move(x, y, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(60); }
  ok(await ev((c0) => countItem('bread') + countItem('pot_hp') === c0 && JSON.stringify(P.bar) === '["pot_hp","bread"]', c0), '拖回原格被當成按下去用掉了');

  // 交易：店的貨拖到背包＝買一個；背包拖到店＝賣一個；按住 Shift 整疊；錢不夠回彈
  await ev(() => { const e = S.ents.find(x => x.def === 'np_qian'); P.x = e.x; P.y = e.y + 1; P.gold = 100; tradePanel(e); });
  const T = await ev(() => { const e = S.ents.find(x => x.def === 'np_qian'), i = S.shops.hy_market.findIndex(s => s.id === 'bread'); return { i, price: buyPrice(e, 'bread'), sp: sellPrice(e, P.inv.find(x => x.id === 'saber')) }; });
  let g0 = await ev(() => P.gold), n0 = await ev(() => countItem('bread'));
  await drag(`[data-drag="buy:${T.i}"]`, '#panel .grid[data-drop="mine"]', async () => {
    ok(await ev(() => !!document.querySelector('#panel .grid.dz-ok')), '拖買時背包那邊沒亮框'); await shot('drag_trade.png');
  });
  ok(await ev(() => P.gold) === g0 - T.price && await ev(() => countItem('bread')) === n0 + 1, '拖買沒買到一個');
  g0 = await ev(() => P.gold);
  await drag(await ev(() => `[data-drag="sell:${P.inv.findIndex(x => x.id === 'saber')}"]`), '#panel .grid[data-drop="shop"]');
  ok(T.sp > 0 && await ev(() => P.gold) === g0 + T.sp && await ev(() => countItem('saber')) === 0, '拖賣沒賣掉');
  n0 = await ev(() => countItem('bread'));
  await drag(await ev(() => `[data-drag="sell:${P.inv.findIndex(x => x.id === 'bread')}"]`), '#panel .grid[data-drop="shop"]', () => p.keyboard.down('Shift'));
  await p.keyboard.up('Shift');
  ok(n0 > 1 && await ev(() => countItem('bread')) === 0, '按住 Shift 拖賣沒有整疊賣掉 ' + n0);
  await ev(() => { P.gold = 0; renderPanel(); });
  await drag(`[data-drag="buy:${T.i}"]`, '#panel .grid[data-drop="mine"]', () => shot('drag_trade_no.png'));
  ok(await ev(() => countItem('bread') === 0 && PANEL.msg === '銀兩不夠。' && !!document.querySelector('#panel .grid.dz-bad')), '錢不夠沒回彈或沒說原因 ' + await ev(() => PANEL.msg));
  await ev(() => { addItem('herb_zx', 1, 1); renderPanel(); });   // 贓物：店不收，拖過去回彈
  g0 = await ev(() => P.gold);
  await drag(await ev(() => `[data-drag="sell:${P.inv.findIndex(x => x.id === 'herb_zx')}"]`), '#panel .grid[data-drop="shop"]');
  ok(await ev(() => countItem('herb_zx') === 1 && /不收/.test(PANEL.msg)), '店不收的拖過去沒擋下 ' + await ev(() => PANEL.msg));
  await p.keyboard.press('Escape');

  // 箱子：裡面的拖到背包＝拿走；背包的拖進去＝放一個
  const k = await ev(() => { const k = +Object.keys(S.cont).find(k => S.cont[k].free || S.cont[k].z < 0); const c = S.cont[k]; c.lock = 0; c.items = [{ id: 'egg', n: 2 }]; containerPanel(k); return k; });
  await drag('[data-drag="c:0"]', '#panel .grid[data-drop="mine"]');
  ok(await ev((k) => !S.cont[k].items.length && countItem('egg') === 2, k), '箱子拖不出來');
  await drag(await ev(() => `[data-drag="p:${bagList().findIndex(x => x.id === 'egg')}"]`), '#panel .grid[data-drop="box"]');
  ok(await ev((k) => S.cont[k].items.some(x => x.id === 'egg' && x.n === 1) && countItem('egg') === 1, k), '拖不進箱子');

  console.log(fail.length ? 'FAIL\n' + fail.join('\n') : 'drag ok');
  console.log('ERRS', JSON.stringify(errs));
  await b.close(); process.exit(fail.length || errs.length ? 1 : 0);
})();
