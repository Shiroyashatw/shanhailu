// V2-HD：詞綴、未鑑定、獨有裝備。用法：node v2/tests/affix.js [截圖資料夾]
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + require('path').resolve(__dirname, '../index.html'));
  await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }, D = SHL_DATA;
    newGame(); closePanel(); P.gold = 2000; for (const a in P.attr) P.attr[a] = 20;
    // 擲法：條數照品級，值在區間裡，沒傷害的不出「+傷害」
    for (let i = 0; i < 200; i++) {
      const q = ['blue', 'rare', 'legend'][i % 3], it = eqRoll({ id: i % 2 ? 'mail' : 'saber', n: 1, q }, 1), [lo, hi] = D.RARITY[q].affix;
      ok(it.u === 1 && it.af.length >= lo && it.af.length <= hi, '條數 ' + q + ' ' + it.af.length);
      for (const [k, v] of it.af) ok(D.AFFIXES[k] && v >= D.AFFIXES[k].r[0] && v <= D.AFFIXES[k].r[1], '值 ' + k + v);
      ok(new Set(it.af.map(a => a[0])).size === it.af.length, '重複詞綴');
      if (it.id === 'mail') ok(!it.af.some(a => a[0] === 'dmg'), '胸甲出了 +傷害');
    }
    ok(!eqRoll({ id: 'saber', n: 1 }, 1).u && !eqRoll({ id: 'saber', n: 1 }).af, '凡品不該有詞綴或未鑑定');
    ok(!eqRoll({ id: 'bread', n: 1, q: 'blue' }, 1).af, '材料不該擲詞綴');
    const lt = Array.from({ length: 50 }, () => lootEq({ blue: 1 })); ok(lt.every(x => x.u && x.af), '掉落的良品要未鑑定');
    // 打造：用料偏向
    let biased = 0; for (let i = 0; i < 2000; i++) {   // 偏向時約 55.7%、不偏約 28.7%：舊的 300 次、門檻 150 只低 2σ（約 40 次錯 1 次）；2000 次、門檻 840 兩邊都差十幾個 σ
      const x = afCraft('duan', 'saber', 'blue', { pts: { feng: 5 } }); ok(x && x.af.length >= 1, '打造良品沒詞綴'); if (x.af.some(a => ['dmg', 'dmgp', 'acc'].includes(a[0]))) biased++; }
    ok(biased > 840, '鋒沒有偏向傷害類 ' + biased); ok(afCraft('duan', 'saber', 'white', { pts: {} }) === null && afCraft('yao', 'pot_hp', 'blue', { pts: {} }) === null, '凡品、非兵甲不該有詞綴');
    // 名字：未鑑定、稀有前綴、傳奇
    ok(afName({ id: 'saber', u: 1, q: 'blue' }) === '未鑑定的' + ITEMS.saber.n, '未鑑定名');
    ok(/^(霧紋|赤石|枯骨|淵紋)/.test(afName({ id: 'saber', q: 'rare', af: [['hp', 5], ['acc', 3]] })), '稀有前綴');
    ok(afName({ id: 'saber', q: 'legend' }) === '鎮淵古刃' && afName({ id: 'mail', q: 'legend' }) === '沉淵鱗甲' && afName({ id: 'amulet', q: 'legend' }) === '山海骨符' && afName({ id: 'boots', q: 'legend' }) === '遺物・' + ITEMS.boots.n, '傳奇名');
    // 不疊
    const AF = [['hp', 10], ['dmg', 3], ['a_li', 2], ['armor', 4], ['cap', 5], ['acc', 6], ['spd', 5]];
    addItem('saber', 1); addItem('saber', 1, 0, 'rare', 0, { af: AF }); addItem('saber', 1, 0, 'rare', 0, { af: AF.slice(0, 2) }); addItem('saber', 1);
    ok(P.inv.filter(x => x.id === 'saber').length === 3 && P.inv.find(x => x.id === 'saber' && !x.af).n === 2, '帶詞綴的不該疊、凡品照疊');
    // 數值加總：裝上去才算
    const base = { hp: maxHp(), li: attrVal('li'), ar: armorVal(), cap: carryCap(), dmg: weaponDmg(), hit: hitChance() };
    const big = P.inv.find(x => x.id === 'saber' && x.af && x.af.length === 7);
    useItem(P.inv.indexOf(big));
    ok(P.eq.main === 'saber' && P.eqa.main === big.af && P.eqq.main === 'rare', '裝備格沒記詞綴');
    ok(maxHp() === base.hp + 10 && attrVal('li') === base.li + 2 && armorVal() === base.ar + 4 && carryCap() === base.cap + 5, '加總不對 ' + JSON.stringify([maxHp(), attrVal('li'), armorVal(), carryCap(), base]));
    ok(Math.abs(hitChance() - Math.min(0.98, base.hit + 0.06)) < 1e-9 || hitChance() === 0.98, '命中');
    ok(affixSum('spd') === 5 && loadMult(0) > 1.04, '腳程');
    ok(bagMark(big) === 'E' && bagMark(P.inv.find(x => x.id === 'saber' && !x.af)) === '', '已裝備標錯件');
    // 賣掉另一把凡品，裝著的那件不掉；脫下來欄位原樣
    const smith = S.ents.find(e => e.k === 'npc' && DEF[e.def].shop === 'hy_smith'); S.t = Math.floor(S.t / 1440) * 1440 + 600;
    const plain = P.inv.findIndex(x => x.id === 'saber' && !x.af); sell(smith, plain, 2);
    ok(P.eq.main === 'saber' && affixSum('hp') === 10, '賣了別件，裝著的掉了');
    unequip('main'); ok(!P.eq.main && P.inv.includes(big) && big.af.length === 7 && big.q === 'rare', '脫下欄位掉了'); ok(affixSum('hp') === 0, '脫下還算詞綴');
    // 丟地上、撿起；放箱子、拿出；都帶著 af、q、lk
    big.lk = 1; dropItem(P.inv.indexOf(big)); ok(!P.inv.includes(big), '沒丟出');
    pickup(); const back = P.inv.find(x => x.id === 'saber' && x.af && x.af.length === 7); ok(back && back.lk === 1 && back.q === 'rare', '撿回來掉了欄位');
    const ck = Object.keys(S.cont).find(k => S.cont[k].z < 0 && !S.cont[k].lock) || Object.keys(S.cont)[0]; S.cont[ck].z = -1; S.cont[ck].lock = 0;
    putInto(ck, P.inv.indexOf(back)); const inC = S.cont[ck].items.find(x => x.af && x.af.length === 7); ok(inC && inC.lk === 1, '箱子裡掉了欄位');
    takeFrom(ck, S.cont[ck].items.indexOf(inC), 1); const back2 = P.inv.find(x => x.af && x.af.length === 7); ok(back2 && back2.lk === 1 && back2.q === 'rare' && !back2.st, '箱子拿出掉了欄位');
    // 怪的遺物落地（killEnt）帶著 af、u
    const m = spawnFoe('wolf', P.x + 3, P.y); m.inv.push(eqRoll({ id: 'mail', n: 1, q: 'rare' }, 1)); killEnt(m, null);
    ok(S.gitems.some(g => g.id === 'mail' && g.u && g.af), '落地掉了欄位');
    // 未鑑定：不能穿、價值四成、賣價四成
    addItem('helm', 1, 0, 'blue', 0, { af: [['hp', 6]], u: 1 }); addItem('helm', 1, 0, 'blue', 0, { af: [['hp', 6]] });
    const uh = P.inv.find(x => x.id === 'helm' && x.u), ih = P.inv.find(x => x.id === 'helm' && !x.u);
    ok(!equip('helm', 'blue', uh) && !P.eq.head, '未鑑定的穿上了');
    ok(itemValue(uh) === Math.round(itemValue(ih) * 0.4), '價值不是四成');
    ok(Math.abs(sellPrice(smith, uh) - sellPrice(smith, ih) * 0.4) <= 1, '賣價不是四成 ' + sellPrice(smith, uh) + '/' + sellPrice(smith, ih));
    // 自己鑑：良品不用熟練，熟練 +8 經驗
    P.prof.jian = { lv: 0, xp: 0 }; selfIdent(P.inv.indexOf(uh));
    ok(!uh.u && P.prof.jian.xp > 0 && /鑑定出/.test(S.log.map(l => l.t || l.text || l[0] || l).join('\n')), '自己鑑良品不成');
    closePanel();
    // 稀有要鑑物 25：不夠不給鑑
    addItem('mail', 1, 0, 'rare', 0, { af: [['hp', 6], ['armor', 3]], u: 1 }); const um = P.inv.find(x => x.id === 'mail' && x.u);
    selfIdent(P.inv.indexOf(um)); ok(um.u === 1, '鑑物不夠還鑑出來了');
    // 天星分號掌櫃付錢鑑：頭上有鑑定，12 兩；天星 25 半價
    const qian = S.ents.find(e => e.k === 'npc' && DEF[e.def].shop === 'hy_market');
    const opt = talkOpts(qian, 0).find(o => o.act === 'ident'); ok(opt && !opt.dis, '掌櫃頭上沒有鑑定');
    ok(!talkOpts(smith, 0).some(o => o.act === 'ident'), '鐵鋪不該有鑑定');
    ok(idFee(um) === 12, '稀有鑑定費'); S.rep = { dawn: 0, star: 30, crow: 0 }; ok(idFee(um) === 6, '天星半價'); S.rep.star = 0;
    const g0 = P.gold; identPanel(qian); PANEL.on.pay.call(PANEL, P.inv.indexOf(um)); renderPanel();
    ok(!um.u && P.gold === g0 - 12, '付錢鑑定不成 ' + (g0 - P.gold));
    ok(panelEl.innerHTML.includes('剛鑑定的') && panelEl.querySelector('.gc.idf'), '鑑定後沒閃');
    closePanel();
    // 獨有：沉淵鱗甲擊殺回 8；鎮淵古刃對蓄力的必暴；骨符更快甩掉追兵
    addItem('mail', 1, 0, 'legend', 0, { af: [['hp', 5], ['acc', 3]] }); equip('mail', 'legend', P.inv.find(x => x.id === 'mail' && x.q === 'legend'));
    ok(uniqueOn('kill_heal') && !uniqueOn('crit_heavy'), '獨有判斷');
    P.hp = 20; const w2 = spawnFoe('wolf', P.x + 4, P.y); for (const f of KILL_HOOKS) f(w2); ok(P.hp === 28, '擊殺沒回 8：' + P.hp);
    addItem('saber', 1, 0, 'legend', 0, { af: [['dmg', 2], ['hp', 5]] }); equip('saber', 'legend', P.inv.find(x => x.id === 'saber' && x.q === 'legend'));
    const w3 = spawnFoe('wolf', P.x + 1, P.y); w3.charged = 1; w3.hp = w3.mhp = 999; const L0 = S.log.length;
    strike(w3, { mult: 1, label: '普攻', sure: 1 }); ok(S.log.slice(L0).some(l => /鎮淵古刃/.test(JSON.stringify(l))) && S.log.slice(L0).some(l => /會心/.test(JSON.stringify(l))), '鎮淵古刃沒必暴');
    ok(w3.hu === 1, '首擊沒記');
    unequip('chest'); addItem('amulet', 1, 0, 'legend'); equip('amulet', 'legend'); ok(uniqueOn('sure_retreat'), '骨符');
    const w4 = spawnFoe('wolf', P.x + 8, P.y); w4.aw = 1; w4.seen = S.t - Math.ceil(LOST * 0.8); w4.hx = w4.x; w4.hy = w4.y; P.x -= 0; monTurn(w4); ok(!w4.aw, '骨符沒讓追兵更早放棄');
    // 說明卡：詞綴行、記號
    invPanel(); const cell = panelEl.querySelector('.gc .afm'); ok(cell, '格子沒有詞綴記號');
    const leg = P.inv.find(x => x.id === 'saber' && x.q === 'legend'); ok(itemTipHTML(leg).includes('+2 傷害') && itemTipHTML(leg).includes(D.UNIQUES.crit_heavy), '說明卡沒詞綴');
    addItem('ring', 1, 0, 'blue', 0, { af: [['cap', 4]], u: 1 }); renderPanel(); ok(panelEl.querySelector('.gc .afu'), '未鑑定沒有「？」');
    // 存讀檔：欄位留著；舊存檔（沒有 eqa、eql）照常讀，落款補上
    const sv = serialize(); ok(loadState(sv) && P.eqa && P.inv.some(x => x.u) && P.eqa.main && P.eqa.main.length === 2, '存讀檔掉了欄位');
    newGame(); closePanel(); addItem('saber', 1, 0, undefined, 1); equip('saber'); const o = JSON.parse(serialize()); delete o.player.eqa; delete o.player.eql;
    ok(loadState(JSON.stringify(o)) && P.eq.main === 'saber' && P.eql.main === 1, '舊存檔落款沒補');
    removeItem(P.inv.findIndex(x => x.id === 'blade_rust'), 1); ok(P.eq.main === 'saber', '舊存檔讀進來，裝著的被清掉');
    return { fail };
  });
  const dir = process.argv[2];
  if (dir) {
    await p.evaluate(() => { newGame(); closePanel(); P.gold = 300; for (const a in P.attr) P.attr[a] = 20;
      addItem('saber', 1, 0, 'rare', 0, { af: [['dmgp', 12], ['acc', 5], ['a_li', 2]] }); addItem('mail', 1, 0, 'legend', 0, { af: [['hp', 9], ['bleedres', 14]] });
      addItem('helm', 1, 0, 'blue', 0, { af: [['hp', 6]], u: 1 }); addItem('ring', 1, 0, 'rare', 0, { af: [['cap', 6], ['spd', 4]], u: 1 }); addItem('boots', 1, 0, 'blue', 0, { af: [['spd', 5]] });
      equip('mail', 'legend', P.inv.find(x => x.id === 'mail')); equip('boots', 'blue', P.inv.find(x => x.id === 'boots')); invPanel(); });
    await p.hover('.gc:has(.afm) >> nth=1'); await p.waitForTimeout(200); await p.screenshot({ path: dir + '/affix_tip.png' });
    await p.hover('.gc:has(.afu) >> nth=0'); await p.waitForTimeout(200); await p.screenshot({ path: dir + '/affix_unid.png' });
    await p.evaluate(() => { closePanel(); const q = S.ents.find(e => e.k === 'npc' && DEF[e.def].shop === 'hy_market'); identPanel(q); PANEL.on.pay.call(PANEL, P.inv.findIndex(x => x.u)); renderPanel(); });
    await p.waitForTimeout(150); await p.screenshot({ path: dir + '/affix_ident_shop.png' });
  }
  console.log(JSON.stringify(r));
  console.log('ERRS', JSON.stringify(errs));
  await b.close();
  process.exit(r.fail.length || errs.length ? 1 : 0);
})();
