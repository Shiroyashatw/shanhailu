// V2-AA 物品品級：不同品級不疊、扣東西先扣低品級、價錢倍率、採集出良品的機率隨熟練上升、良品藥效果 ×1.25、
// 製作用良品材料成品品級較好、古窯王必出良品以上、委託交付先交低品級、舊存檔（沒有 q）照常讀
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });   // 跑條立刻完成（act.js）
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const reset = () => { P.inv = []; P.eq = Object.fromEntries(EQ_SLOTS.map(s => [s, null])); };
    const stacks = (id) => P.inv.filter(i => i.id === id).map(i => (i.q || '-') + ':' + i.n).join(',');

    // 1. 不同品級不疊；基本品級是下限；扣東西先扣低品級
    reset(); addItem('herb_zx', 2); addItem('herb_zx', 1, 0, 'blue'); addItem('herb_zx', 1, 0, 'blue'); addItem('herb_zx', 1, 0, 'white');
    ok(stacks('herb_zx') === '-:3,blue:2', '止血草的疊法不對 ' + stacks('herb_zx'));
    ok(countItem('herb_zx') === 5 && countItem('herb_zx', 'blue') === 2 && countItem('herb_zx', 'white') === 3, '數量不對');
    takeItems('herb_zx', 4); ok(stacks('herb_zx') === 'blue:1', '應該先扣凡品 ' + stacks('herb_zx'));
    addItem('ghost_mush', 1); addItem('ghost_mush', 1, 0, 'white');
    ok(stacks('ghost_mush') === 'blue:2' && itemName(P.inv.find(i => i.id === 'ghost_mush')) === '鬼面蕈（良品）', '鬼面蕈的基本品級是良品 ' + stacks('ghost_mush'));
    ok(qCls({ id: 'herb_zx' }) === '' && qCls({ id: 'herb_zx', q: 'rare' }) === ' q-rare', '品級的樣式不對');

    // 2. 價錢：賣價乘 RARITY.mult（1／1.6／2.6／4）；店裡自己賣的貨，良品不受「買價八成」上限
    reset(); addItem('herb_zx', 1); addItem('herb_zx', 1, 0, 'blue'); addItem('herb_zx', 1, 0, 'rare'); addItem('saber', 1, 0, 'legend'); addItem('saber', 1);
    const apo = S.ents.find(e => e.k === 'npc' && DEF[e.def].shop === 'hy_apoth'), smith = S.ents.find(e => e.k === 'npc' && DEF[e.def].shop === 'hy_smith');
    const sp = (e, id, q) => sellPrice(e, P.inv.find(i => i.id === id && (i.q || 'white') === q));
    out.herb = ['white', 'blue', 'rare'].map(q => sp(apo, 'herb_zx', q)); out.saber = [sp(smith, 'saber', 'white'), sp(smith, 'saber', 'legend')];
    const base = ITEMS.herb_zx.v * priceBonus() * buysMult('hy_apoth', { id: 'herb_zx' });
    ok(out.herb[1] === Math.floor(base * 1.6) && out.herb[2] === Math.floor(base * 2.6), '藥草賣價沒乘品級倍率 ' + out.herb);
    ok(out.saber[1] >= out.saber[0] * 3.5, '傳奇長刀賣價不到凡品的四倍左右 ' + out.saber);
    ok(itemValue({ id: 'herb_zx', q: 'blue' }) === Math.round(ITEMS.herb_zx.v * 1.6), '行囊的價值沒乘倍率');

    // 3. 採集：良品機率隨採藥熟練上升（2% ＋ 熟練 × 0.3%，昨天下雨 ×2）
    SHL_TIME._force({ wx: 'clear' }); S.t = 40 * 1440 + 720;
    const rate = (lv, id = 'herb_zx', sk = 'cai') => { P.prof[sk].lv = lv; let n = 0; for (let i = 0; i < 4000; i++) if (gatherGrade(id, sk) !== 'white') n++; return n / 4000; };
    out.gather = { lv0: rate(0), lv50: rate(50), lv100: rate(100), ore100: rate(100, 'ore_fe', 'kuang') };
    const mul = rainedYesterday() ? 2 : 1; out.gather.mul = mul;
    ok(out.gather.lv0 < 0.05 * mul && out.gather.lv50 > out.gather.lv0 + 0.08 && out.gather.lv100 > out.gather.lv50 + 0.08, '採集良品機率沒隨熟練上升 ' + JSON.stringify(out.gather));
    ok(out.gather.ore100 > 0.2, '挖礦 100 的良品機率太低 ' + out.gather.ore100);
    P.prof.cai.lv = 0; let low = 0; for (let i = 0; i < 400; i++) if (gatherGrade('ghost_mush', 'cai') === 'white') low++;
    ok(!low, '鬼面蕈採到了凡品');
    P.prof.kuang.lv = 0;

    // 4. 良品藥效果 ×1.25（金創藥水生命 +30 → +38）
    reset(); P.prof.yao.lv = 0; addItem('pot_hp', 1); addItem('pot_hp', 1, 0, 'blue');
    const heal = (q) => { P.hp = 1; useItem(P.inv.findIndex(i => i.id === 'pot_hp' && (i.q || 'white') === q)); return Math.round(P.hp - 1); };   // 用藥花 2 分鐘，生命會有零頭
    out.heal = [heal('white'), heal('blue')];
    ok(out.heal[0] === 30 && out.heal[1] === Math.round(30 * 1.25), '良品金創藥水的效果不對 ' + out.heal);
    reset(); addItem('bread', 1, 0, 'rare'); P.sat = 0; useItem(0); out.bread = Math.round(P.sat);
    ok(out.bread === Math.round(ITEMS.bread.sat * 1.5), '稀有乾餅飽食沒 ×1.5 ' + out.bread);
    // 技能欄指向乾淨的、品級低的那一疊
    reset(); addItem('pot_hp', 1, 0, 'blue'); addItem('pot_hp', 1); addItem('pot_hp', 1, 1);
    ok(P.inv[invPick('pot_hp')].q === undefined && !P.inv[invPick('pot_hp')].st, '技能欄沒先用乾淨的凡品');

    // 5. 製作：良品材料點數 ×1.5，成品比較容易出良品；做出來的照機率擲品級
    reset(); addItem('herb_zx', 2); S.t = 41 * 1440 + 600;
    let c = craftNew('yao', 'hy_apoth'); craftFill(c, 'r_hp'); const o1 = craftPlan(c).odds;
    reset(); addItem('herb_zx', 2, 0, 'blue'); c = craftNew('yao', 'hy_apoth'); craftFill(c, 'r_hp'); const pl2 = craftPlan(c), o2 = pl2.odds;
    out.craft = { white: o1, blue: o2, input: c.input };
    ok(c.input['herb_zx:blue'] === 2 && !pl2.why.length, '良品材料填不進去 ' + JSON.stringify(c.input) + pl2.why);
    ok((o2.white || 0) < (o1.white || 0), '良品材料沒讓成品品級變好 ' + JSON.stringify(out.craft));
    ok(Math.abs(Object.values(o2).reduce((a, x) => a + x, 0) - 1) < 1e-9, '品級機率加起來不是 1');
    ok(craftMake(c) && countItem('herb_zx') === 0 && countItem('pot_hp') === 1, '良品材料做不出金創藥水 ' + lastLog());
    out.made = P.inv.find(i => i.id === 'pot_hp').q || 'white';

    // 6. 古窯：王必出良品以上的裝備；箱子的材料約 15% 良品
    const B = DLOOT.boss[DLOOT.bossOf[GY.size]]; let bw = 0, cb = 0;
    for (let i = 0; i < 300; i++) { if (!lootEq(B.eq).q) bw++; if (chestMat(['herb_zx', 2]).q) cb++; }
    out.chestBlue = cb / 300;
    ok(!bw, '王掉了凡品裝備 ' + bw); ok(cb > 20 && cb < 75, '箱子材料良品比例 ' + out.chestBlue);

    // 7. 委託：交付不看品級，先交低的
    reset(); addItem('herb_zx', 2); addItem('herb_zx', 1, 0, 'blue');
    const q = { id: 'tg', kind: 'collect', item: 'herb_zx', need: 2, status: 'active', reward: 10, title: '測試', taken: day(), fm: 1 };
    S.quests.push(q); S.t = 42 * 1440 + 720; questClaim(q);
    ok(q.status === 'claimed' && stacks('herb_zx') === 'blue:1', '委託交付沒先交凡品 ' + q.status + ' ' + stacks('herb_zx'));
    S.quests = S.quests.filter(x => x !== q);

    // 8. 舊存檔：沒有 q 的物品照常讀、照常疊、照常賣；鬼面蕈照基本品級當良品
    reset(); const o = JSON.parse(serialize()); o.player.inv = [{ id: 'herb_zx', n: 2 }, { id: 'ghost_mush', n: 1 }, { id: 'pot_hp', n: 1 }];
    ok(loadState(JSON.stringify(o)), '舊存檔讀不進來');
    addItem('herb_zx', 1); addItem('ghost_mush', 1, 0, 'blue');
    ok(stacks('herb_zx') === '-:3' && stacks('ghost_mush') === '-:2' && gradeOf(P.inv[1]) === 'blue', '舊存檔的物品疊不上 ' + stacks('herb_zx') + ' ' + stacks('ghost_mush'));
    P.hp = 1; useItem(P.inv.findIndex(i => i.id === 'pot_hp')); ok(Math.round(P.hp) === 31, '舊存檔的藥效果不對');
    out.oldSell = sellPrice(apo, P.inv[0]); ok(out.oldSell > 0, '舊存檔的東西賣不掉');
    // 存讀檔後品級還在
    addItem('herb_zx', 1, 0, 'rare'); ok(loadState(serialize()) && countItem('herb_zx', 'rare') === 1, '存讀檔後品級不見了');

    // 9. 畫面：行囊、買賣、箱子的列都標品級；行囊說明卡第一行寫品級
    invPanel(); PANEL.sel = 'herb_zx|0|rare'; renderPanel();
    ok(panelEl.querySelector('.gc.q-rare') && panelEl.querySelector('.gb-t > small').textContent.startsWith('稀有'), '行囊沒標品級');
    closePanel(); UI.interact(apo); tradePanel(apo);
    ok(panelEl.querySelector('.gc.q-rare'), '買賣面板沒標品級'); closePanel();

    // 10. V2-DD：裝備格記品級；同一種兵器凡品、良品各一把，裝上的是良品就是良品（價錢、名字、外框跟著）；良品離手格子清掉
    addItem('saber', 1); addItem('saber', 1, 0, 'blue'); const bi = P.inv.findIndex(i => i.id === 'saber' && i.q === 'blue');
    for (const s of EQ_SLOTS) if (P.eq[s] === 'saber') unequip(s);
    useItem(bi); out.eq = { q: eqQ('main'), v: eqItem('main').v, base: ITEMS.saber.v };
    ok(P.eq.main === 'saber' && eqQ('main') === 'blue' && eqItem('main').v === itemValue({ id: 'saber', q: 'blue' }), '裝備格沒記品級 ' + JSON.stringify(out.eq));
    invPanel(); ok(panelEl.querySelector('.slot.q-blue'), '裝備格沒照品級上外框');
    ok(bagMark(P.inv[bi]) === 'E' && bagMark(P.inv.find(i => i.id === 'saber' && !i.q)) !== 'E', '行囊裡標成已裝備的不是良品那把'); closePanel();
    ok(loadState(serialize()) && eqQ('main') === 'blue', '存讀檔後裝備格的品級不見了');
    removeItem(P.inv.findIndex(i => i.id === 'saber' && i.q === 'blue'), 1); fixEq(); ok(!P.eq.main, '良品那把離手了格子還裝著');
    // 店每天小機率上架一件良品：買價照品級倍率、買到手是良品
    let got = null; for (let i = 0; i < 200 && !got; i++) { restock(); got = S.shops.hy_smith.find(r => r.q === 'blue'); }
    ok(got, '鐵鋪 200 天都沒上架良品');
    if (got) { P.gold = 9999; const k = S.shops.hy_smith.indexOf(got), p1 = buyPrice(smith, got.id, 'blue'), p0 = buyPrice(smith, got.id); out.goodShelf = [got.id, p0, p1];
      ok(p1 > p0, '良品的買價沒照品級加 ' + JSON.stringify(out.goodShelf)); const n0 = countItem(got.id, 'blue'); S.t = Math.floor(S.t / 1440) * 1440 + 600; buy(smith, k, 1); ok(countItem(got.id, 'blue') === n0 + 1, '買到的不是良品'); }
    return { fail, out };
  });
  console.log(JSON.stringify(r.out));
  if (r.fail.length) { console.log('FAIL\n' + r.fail.join('\n')); process.exitCode = 1; } else console.log('grade ok');
  console.log('ERRS', JSON.stringify(errs));
  if (errs.length) process.exitCode = 1;
  await b.close();
})();
