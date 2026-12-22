// V2-V 製符、皮件、戰鬥裡的道具：畫符扣料得符能用、器具條件、硝皮、皮甲對得上舊資料、塗毒次數、捕獸夾夾狼、撒敵的藥、存讀檔；截圖到 /tmp/v2v/
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const url = 'file://' + path.resolve(__dirname, '../index.html');
const SHOT = process.env.SHOT || '/tmp/v2v/'; fs.mkdirSync(SHOT, { recursive: true });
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
    const find = (o, z) => { for (let k = 0; k < OB.length; k++) if (OB[k] === o && ZN[k] === z) return [k % MW, (k / MW) | 0]; };
    const reset = () => { newGame(); closePanel(); S.ents = S.ents.filter(e => e.k !== 'mon'); P.gold = 500; };
    // 野外一塊空地（同 tests/combat.js）
    const arena = () => { reset(); const free = (x, y) => passMon(x, y) && !OB[K(x, y)] && !entAt(x, y) && !campBan(x, y);
      for (let y = 60; y < MH - 3; y++) for (let x = 3; x < 40; x++) if ([[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [1, 1], [-1, 1], [1, -1], [2, 1], [3, 0]].every(([dx, dy]) => free(x + dx, y + dy))) { P.x = x; P.y = y; P.fx = 1; return; } };
    const foe = (id, dx, dy) => { const e = spawnFoe(id, P.x + dx, P.y + dy); e.bar = 0; e.hx = e.x; e.hy = e.y; return e; };
    const ALT = find(O.ALTAR, BIDX.hy_shrine), VAT = find(O.VAT, BIDX.hy_leather), RACK = find(O.HIDERACK, BIDX.hy_leather);

    // 1. 畫定魄符：符案（香案）借 2 兩，扣黃紙、朱砂、夜交藤、墨，一爐 2 張；第一次畫是悟出符譜
    reset(); P.x = ALT[0]; P.y = ALT[1] + 1;
    interactObj(ALT[0], ALT[1]); out.altar = [...hmEl.querySelectorAll('.opt')].map(e => e.textContent);   // 物件旁的小選單（act.js）
    ok(out.altar.some(t => t.includes('畫符')) && out.altar.some(t => t.includes('祈禱')), '香案沒有畫符、祈禱 ' + out.altar);
    headClose();
    const mats = { huangzhi: 1, zhusha: 2, ye_vine: 1, ink: 1 }; for (const k in mats) addItem(k, mats[k]);
    let c = craftNew('fu', 'hy_shrine'); craftFill(c, 'r_dingpo');
    const pl = craftPlan(c); ok(!pl.why.length && pl.out === 'fu_dingpo' && pl.n === 2 && pl.fee === 2, '定魄符的預覽不對 ' + JSON.stringify({ why: pl.why, out: pl.out, n: pl.n }));
    const g0 = P.gold, t0 = S.t;
    ok(craftMake(c), '定魄符畫不出來 ' + lastLog());
    out.fu = { n: countItem('fu_dingpo'), gold: g0 - P.gold, mins: S.t - t0, left: Object.keys(mats).map(k => countItem(k)).join(','), learned: P.learned.includes('r_dingpo'), zhifu: P.prof.zhifu.xp + P.prof.zhifu.lv };
    ok(out.fu.n === 2 && out.fu.gold === 2 && out.fu.mins === 30 && out.fu.left === '0,0,0,0' && out.fu.learned && out.fu.zhifu > 0, '畫定魄符的結果不對 ' + JSON.stringify(out.fu));
    // 畫出來的符能進技能列、在戰鬥裡用
    arena(); addItem('fu_dingpo', 1); P.bar = ['fu_dingpo']; const w1 = foe('wolf', 1, 0); w1.bar = 30;
    const i1 = barSlots().findIndex(s => s.id === 'fu_dingpo'); ok(i1 >= 0, '定魄符放不進技能列');
    ok(useSlot(i1) === 'done' && countItem('fu_dingpo') === 0 && lastLog().includes('失去平衡'), '畫的定魄符在戰鬥裡用不了 ' + lastLog());

    // 2. 器具條件：沒有符筆匣不能在野外畫；有就能；符筆匣在背包裡「畫符」開面板；不會的符譜不悟出也要對上才行
    arena(); for (const k in mats) addItem(k, mats[k]);
    c = craftNew('fu', 'pack'); craftFill(c, 'r_dingpo'); ok(craftPlan(c).why.some(w => w.includes('符筆匣')) && !craftMake(c), '沒有符筆匣也能畫');
    addItem('fubi', 1); ok(!craftStation(craftNew('fu', 'pack')).why, '有符筆匣還不能畫');
    useItem(P.inv.findIndex(i => i.id === 'fubi')); ok(PANEL && PANEL.c.sk === 'fu' && PANEL.c.place === 'pack', '符筆匣「畫符」沒開製符面板'); closePanel();
    ok(craftStation(craftNew('fu', 'pack')).slots === 3 && craftStation(craftNew('fu', 'hy_shrine')).slots === 4, '符筆匣 3 格、符案 4 格不對');
    c = craftNew('fu', 'pack'); c.input = { huangzhi: 1 }; c.lead = 'mo'; ok(craftPlan(c).out === 'fu_fei', '亂畫不是廢符');
    // 啞伯賣料：黃紙 1 兩、朱砂 6 兩、符筆匣 25 兩
    out.shop = FU_SHOP.map(r => r.join(':')).join(' ');
    const g2 = P.gold; ok(!buyFu('zhusha') && P.gold === g2 - 6 && !buyFu('fubi') && countItem('fubi') === 2 && buyFu('fubi'), '啞伯的料賣得不對 ' + out.shop);
    // 臨摹：製符 10 起、拿著不會的符
    reset(); addItem('fu_hushen', 1); useItem(P.inv.findIndex(i => i.id === 'fu_hushen')); ok(!P.learned.includes('r_hushen') && countItem('fu_hushen') === 1, '製符 0 也能臨摹');
    P.prof.zhifu.lv = 10; useItem(P.inv.findIndex(i => i.id === 'fu_hushen')); ok(P.learned.includes('r_hushen') && countItem('fu_hushen') === 1, '製符 10 臨摹不了');
    P.prof.zhifu.lv = 25; addItem('huangzhi', 1); addItem('snake_skin', 2); addItem('zhusha', 1); addItem('ink', 1); c = craftNew('fu', 'hy_shrine'); craftFill(c, 'r_hushen'); ok(craftPlan(c).n === 3, '製符 25 沒有多一張');

    // 3. 硝皮：鞣皮桶，獸皮 ×3 → 熟皮，1 小時，不收錢（舊版）；皮匠不在不能硝
    reset(); P.x = VAT[0] - 1; P.y = VAT[1]; addItem('hide', 4); gd('pijiang').rank = 1;   // V2-Y：鞣皮桶、皮架要皮匠行皮匠
    const pj = S.ents.find(e => e.k === 'npc' && DEF[e.def].shop === 'hy_leather'); pj.x = 77; pj.y = 36; pj.st = 'n'; pj._path = null;
    interactObj(VAT[0], VAT[1]); out.tanMenu = hmEl.textContent; ok(out.tanMenu.includes('硝皮'), '鞣皮桶沒有硝皮選單'); headClose();
    const g3 = P.gold, t3 = S.t;
    ok(craftTan() && countItem('hide') === 1 && countItem('leather_t') === 1 && S.t - t3 === 60 && P.gold === g3 && P.prof.zhipi.xp + P.prof.zhipi.lv > 0, '硝皮結果不對 ' + lastLog());
    ok(!craftTan() && countItem('hide') === 1, '獸皮不夠也能硝');
    addItem('hide', 2); pj.x = 50; pj.y = 50; ok(!craftTan() && countItem('leather_t') === 1, '皮匠不在也能硝');

    // 4. 皮甲：皮架、版型 v_leather 的用料照 craft_leather.js，鹽當鞣料，架費 3 兩，得到店裡同款的皮甲
    reset(); P.x = RACK[0]; P.y = RACK[1] + 1;
    ok(craftRecipes('pi').length >= 7 && craftRecipes('pi').every(R => (R.src && R.src.start) || !craftKnown('pi', R)), '沒入皮匠行不該會版型（V2-Y）');   // 第 44 批：套索是人人會做的（src.start），不算版型
    gd('pijiang').rank = 0; P.prof.zhipi.lv = 30; P.learned = []; gd('pijiang').rep = 12; gd('pijiang').n.pelt = 12; ok(guildRankUp('pijiang') === '' && craftKnown('pi', CK.pi.recipes.find(R => R.id === 'v_leather')), '升皮匠沒教版型');
    const pj2 = S.ents.find(e => e.k === 'npc' && DEF[e.def].shop === 'hy_leather'); pj2.x = 77; pj2.y = 36; pj2.st = 'n';
    interactObj(RACK[0], RACK[1]); ok(PANEL && PANEL.c.sk === 'pi', '皮架打不開皮件'); closePanel();
    const RL = CK.pi.recipes.find(R => R.id === 'v_leather'); out.leather = { minCount: RL.minCount, mats: RL.mats, base: RL.base };
    addItem('leather_t', RL.minCount + 1); addItem('salt', 1);
    c = craftNew('pi', 'hy_leather'); craftFill(c, 'v_leather');
    ok(c.input.leather_t === RL.minCount && c.lead === 'salt', '皮甲填料不對 ' + JSON.stringify(c));
    const g4 = P.gold, l0 = countItem('leather');
    ok(craftMake(c), '皮甲做不出來 ' + lastLog());
    ok(countItem('leather') === l0 + 1 && countItem('leather_t') === 1 && !countItem('salt') && P.gold === g4 - 3 && ITEMS.leather.armor === SHL_DATA.BASES.leather.armor, '皮甲的料或成品不對');
    ok(!craftKnown('pi', CK.pi.recipes.find(R => R.id === 'v_bag_travel')), '皮匠不該會老師傅的版型');
    ok(SHOPS.hy_leather.stock.some(r => r[0] === 'bark') && !SHOPS.hy_leather.stock.some(r => r[0] === 'beast_brain') && SHOPS.liepeng_0.stock.some(r => r[0] === 'beast_brain'), '皮匠鋪沒賣樹皮，或獸腦不是只在獵棚賣（舊版）');

    // 5. 淬毒油：塗在主手兵器上，接下來 3 次命中必中毒，用完就沒了；狀態卡有標籤
    arena(); ok(P.eq.main, '開局沒有兵器'); addItem('poison_oil', 1);
    useItem(P.inv.findIndex(i => i.id === 'poison_oil')); ok(P.oil && P.oil.n === 3 && !countItem('poison_oil'), '淬毒油沒塗上');
    ok(combatTags().includes('淬毒 3'), '狀態卡沒有淬毒標籤');
    const w2 = foe('wolf', 1, 0); w2.hp = w2.mhp = 9999; const ps = [];
    for (let i = 0; i < 4; i++) { w2.poison = 0; strike(w2, { mult: 1, label: '試', sure: true }); ps.push(w2.poison); }
    out.oil = ps.join(','); ok(out.oil === '3,3,3,0' && !P.oil && !combatTags().includes('淬毒'), '塗毒次數不對 ' + out.oil);

    // 6. 捕獸夾：放在面前一格；狼踩上去被夾住 3 手、少 15% 生命；夾住時不能動；放走後夾子消失
    arena(); addItem('trap', 2); useItem(P.inv.findIndex(i => i.id === 'trap'));
    const T = S.traps[0]; ok(T && T.x === P.x + 1 && T.y === P.y && OB[K(T.x, T.y)] === O.TRAP && countItem('trap') === 1, '捕獸夾沒放在面前 ' + JSON.stringify(T));
    const w3 = foe('wolf', 3, 0); w3.hp = w3.mhp; const hp0 = w3.hp;
    moveEnt(w3, T.x + 1, T.y); moveEnt(w3, T.x, T.y); trapStep(w3);
    out.trap = { trapW: w3.trapW, dmg: hp0 - w3.hp, shut: OVAR[K(T.x, T.y)] };
    ok(w3.trapW === 3 && out.trap.dmg === Math.round(w3.mhp * 0.15) && T.shut === w3.id && out.trap.shut === 1, '狼踩到夾子的結果不對 ' + JSON.stringify(out.trap));
    P.x -= 3; w3.aw = 1; w3.seen = S.t;   // 你走開，狼想追也走不了
    const at = [w3.x, w3.y]; monTurn(w3); monTurn(w3); ok(w3.x === at[0] && w3.y === at[1] && w3.trapW === 1, '夾住的狼還能動');
    monTurn(w3); trapSync(); ok(!w3.trapW && !S.traps.length && OB[K(T.x, T.y)] !== O.TRAP, '放走後夾子沒消失');
    // 人形敵人踩到不會夾；鎮裡不能放
    trapLay(P.inv.findIndex(i => i.id === 'trap')); const T2 = S.traps[0]; const dz = foe('deserter', 0, 3); moveEnt(dz, T2.x, T2.y); trapStep(dz); ok(!dz.trapW && !T2.shut, '逃兵被夾住了');
    reset(); addItem('trap', 1); trapLay(P.inv.findIndex(i => i.id === 'trap')); ok(!S.traps || !S.traps.length, '鎮裡也能下夾子');
    // 獸跡選單有「先下夾」
    reset(); const L = LAIRS[0]; P.x = L.tr[0]; P.y = L.tr[1] + 1; addItem('trap', 1); trackPrompt(L.tr[0], L.tr[1]);
    ok(hmEl.textContent.includes('先在獸跡旁下捕獸夾'), '獸跡選單沒有下夾子'); headClose();

    // 7. 撒敵：斷腸散（毒 5 息）、軟筋散（失衡 2 手）；照方子煉得出來；技能列能用
    reset(); const apo = find(O.TABLE, BIDX.hy_apoth); P.x = apo[0]; P.y = apo[1] + 1;
    addItem('vine_du', 4); addItem('salt', 1); c = craftNew('yao', 'hy_apoth'); craftFill(c, 'r_dc'); out.dc = craftPlan(c).why.join('；') + '|' + craftPlan(c).out;
    // 熟練 0 時成功率 97.5%：失手（煉成藥渣）就補料再煉，最多五爐（之前一爐定生死，約 40 次有 1 次失敗）
    let dcOk = craftPlan(c).out === 'r_dc' && craftMake(c); for (let i = 0; i < 4 && !countItem('r_dc'); i++) { addItem('vine_du', 4); addItem('salt', 1); c = craftNew('yao', 'hy_apoth'); craftFill(c, 'r_dc'); dcOk = craftMake(c); }
    ok(dcOk && countItem('r_dc') === 1, '斷腸散煉不出來 ' + out.dc + lastLog());
    addItem('mafei', 2); addItem('veg_oil', 1); c = craftNew('yao', 'hy_apoth'); craftFill(c, 'r_ruanjin'); out.rj = craftPlan(c).why.join('；') + '|' + craftPlan(c).out;
    ok(craftPlan(c).out === 'r_ruanjin', '軟筋散對不上方子 ' + out.rj);
    arena(); addItem('r_dc', 20); addItem('r_ruanjin', 20); P.bar = ['r_dc', 'r_ruanjin'];
    const w4 = foe('wolf', 1, 0); w4.hp = w4.mhp = 9999; let tries = 0;
    const idc = barSlots().findIndex(s => s.id === 'r_dc'), irj = barSlots().findIndex(s => s.id === 'r_ruanjin');
    while (!w4.poison && tries++ < 20) useSlot(idc, w4);
    ok(w4.poison === 5 || w4.poison === 4, '斷腸散沒讓狼中毒 ' + w4.poison);
    tries = 0; w4.bar = 0; w4.sb = 0; while (!w4.sb && tries++ < 20) { w4.bar = 0; useSlot(irj, w4); }
    out.rjBar = w4.bar; ok(w4.sb === 1 && w4.bar < 0, '軟筋散沒讓狼失衡 2 手（一般失衡用一手的後搖就站穩了） ' + w4.bar);
    ok(countItem('r_dc') < 20, '撒了沒扣藥');

    // 8. 存讀檔：塗刃次數、地上的夾子都還在（夾子重新寫回地圖）
    arena(); addItem('poison_oil', 1); addItem('trap', 1); useItem(P.inv.findIndex(i => i.id === 'poison_oil')); P.oil.n = 2; useItem(P.inv.findIndex(i => i.id === 'trap'));
    const T3 = Object.assign({}, S.traps[0]); save(); OB[K(T3.x, T3.y)] = 0; P.oil = null;
    ok(loadState(localStorage.getItem(SAVE_KEY)) && P.oil && P.oil.n === 2 && S.traps.length === 1 && OB[K(T3.x, T3.y)] === O.TRAP, '存讀檔後塗刃或夾子不見了');
    ok(P.prof.zhifu && P.prof.zhipi, '熟練沒補上');

    // 9. 湯三日會壞（V2-LC，舊版 craft.js expire）：水煎的藥湯、煮的湯記壞的日子；加鹽、丸、封存的方子不壞；過了變藥渣；買的同名湯不併進去
    const rotY = soupRot({ sk: 'yao', lead: 'water', method: 'wen' }, null, 'cf_hp'), rotS = soupRot({ sk: 'peng', lead: 'salt', method: 'zhu' }, null, 'cf_bu'),
      rotZ = soupRot({ sk: 'peng', lead: 'none', method: 'zhu' }, null, 'r_ck_ginger'), rotW = soupRot({ sk: 'yao', lead: 'honey', method: 'wen' }, null, 'cf_hp'),
      rotK = soupRot({ sk: 'yao', lead: 'water', method: 'wen' }, CK.yao.recipes.find(R => R.id === 'r_hp'), 'pot_hp');
    P.inv = P.inv.filter(i => !['cf_hp', 'dregs'].includes(i.id)); addItem('cf_hp', 2, 0, null, 0, rotY); addItem('cf_hp', 1);
    const tip = itemFx(P.inv.find(i => i.rx)), d0 = day(); S.t += 4 * 1440; passTime(2, { safe: 1 });
    out.soup = { rotY, rotS, rotZ, rotW, rotK, tip, hp: countItem('cf_hp'), dregs: countItem('dregs'), log: S.log.slice(-4).map(l => l.t).join('／') };
    ok(rotY && rotY.rx === d0 + 3 && rotZ && !rotS && !rotW && !rotK && /還能放 3 天/.test(tip), '湯幾天壞的規則不對 ' + JSON.stringify(out.soup));
    ok(out.soup.hp === 1 && out.soup.dregs === 2 && /湯放壞了/.test(out.soup.log), '湯放了四天沒壞成藥渣 ' + JSON.stringify(out.soup));
    // 湯放進箱子再拿出來，哪天壞照舊（原本放進去就不會壞了）
    { const kb = K(P.x, P.y), rx1 = day() + 2; S.cont[kb] = { items: [], lock: 0, lock0: 0, z: -1, free: 1, holy: 0, evid: 0 };
      addItem('cf_hp', 1, 0, undefined, 0, { rx: rx1 }); putInto(kb, P.inv.findIndex(i => i.rx === rx1));
      const inBox = S.cont[kb].items.some(i => i.rx === rx1); takeFrom(kb, S.cont[kb].items.findIndex(i => i.rx === rx1));
      ok(inBox && P.inv.some(i => i.id === 'cf_hp' && i.rx === rx1), '湯放進箱子再拿出來，哪天壞沒跟著'); delete S.cont[kb]; }

    // 10. 行腳藥爐在營火邊炸了（V2-LC）：地上那堆火旁看得到裂開的爐（jwStoveShown）、營火選單與爐的說明都寫炸壞；修好就沒了
    arena(); S.t = 10 * 1440 + 600; addItem('wood', 4); addItem('tinder', 1); campLight(); addItem('stove', 1); addItem('waterskin', 1); addItem('leech_gland', 2); addItem('vine_du', 3);
    let cb = craftNew('yao', 'fire'); cb.input = { leech_gland: 2, vine_du: 3 }; cb.lead = 'water'; window.CRAFT_BLAST = true; craftMake(cb); delete window.CRAFT_BLAST;
    const f0 = S.fires[0], shown = jwStoveShown(); firePrompt(f0.x, f0.y); const menu = document.body.innerText; closePanel(); headClose && headClose();
    out.stove = { broken: !!S.jw.broken.stove, shown: !!shown && shown.x === f0.x && shown.y === f0.y, menu: /炸壞/.test(menu), tip: /炸壞/.test(itemFx(P.inv.find(i => i.id === 'stove'))) };
    delete S.jw.broken.stove; out.stove.gone = !jwStoveShown(); S.jw.broken.stove = 1;
    ok(Object.values(out.stove).every(Boolean), '行腳藥爐炸壞在地上看不出來 ' + JSON.stringify(out.stove));
    return { out, fail };
  });
  console.log(JSON.stringify(r.out));
  // 截圖
  const shot = async (name, fn) => { await p.evaluate(fn); await p.waitForTimeout(200); await p.screenshot({ path: SHOT + name + '.png' }); };
  await p.evaluate(() => { newGame(); closePanel(); P.gold = 200; addItem('huangzhi', 3); addItem('zhusha', 4); addItem('ye_vine', 2); addItem('ink', 2); addItem('snake_skin', 2); addItem('leather_t', 3); addItem('salt', 2); addItem('bark', 1); addItem('hide', 4); addItem('sinew', 1); P.learned = ['r_dingpo']; gd('pijiang').rank = 1; P.learned.push('v_leather'); });
  await shot('fu', () => { craftPanel('fu', 'hy_shrine'); craftFill(PANEL.c, 'r_dingpo'); renderPanel(); });
  await shot('pi', () => { closePanel(); craftPanel('pi', 'hy_leather'); craftFill(PANEL.c, 'v_leather'); renderPanel(); });
  await shot('tan', () => { closePanel(); tanPrompt(); });
  await shot('shop', () => { closePanel(); fuShopPanel(S.ents.find(e => e.k === 'npc' && DEF[e.def].priest)); });
  await shot('field', () => {
    closePanel(); S.ents = S.ents.filter(e => e.k !== 'mon');
    const free = (x, y) => passMon(x, y) && !OB[K(x, y)] && !entAt(x, y) && !campBan(x, y);
    outer: for (let y = 60; y < MH - 3; y++) for (let x = 3; x < 40; x++) if ([[0, 0], [1, 0], [2, 0], [3, 0], [0, 1], [2, 1]].every(([dx, dy]) => free(x + dx, y + dy))) { P.x = x; P.y = y; P.fx = 1; break outer; }
    S.t = 600; addItem('poison_oil', 1); addItem('trap', 2); addItem('fu_dingpo', 2); addItem('r_dc', 2); addItem('r_ruanjin', 1); P.bar = ['fu_dingpo', 'r_dc', 'r_ruanjin'];
    useItem(P.inv.findIndex(i => i.id === 'poison_oil')); useItem(P.inv.findIndex(i => i.id === 'trap'));
    P.x += 0; P.y += 1; P.fx = 1; P.x += 1; useItem(P.inv.findIndex(i => i.id === 'trap'));   // 第二個夾子：張開的
    const w = spawnFoe('wolf', S.traps[0].x, S.traps[0].y); w.hx = w.x; w.hy = w.y; trapStep(w); P.x -= 1; P.y -= 1; UI.refresh();
  });
  await shot('stove_blast', () => {
    closePanel(); S.ents = S.ents.filter(e => e.k !== 'mon'); P.x = 70; P.y = 50; S.t = 10 * 1440 + 600; S.fires = []; addItem('wood', 4); addItem('tinder', 1); campLight();
    addItem('stove', 1); addItem('waterskin', 1); addItem('leech_gland', 2); addItem('vine_du', 3); const c = craftNew('yao', 'fire'); c.input = { leech_gland: 2, vine_du: 3 }; c.lead = 'water';
    window.CRAFT_BLAST = true; craftMake(c); delete window.CRAFT_BLAST; JW_BOOM = null; UI.refresh(); });
  await p.setViewportSize({ width: 390, height: 844 });
  await shot('mobile_fu', () => { closePanel(); addItem('fubi', 1); craftPanel('fu', 'pack'); craftFill(PANEL.c, 'r_dingpo'); renderPanel(); });
  const wide = await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && panelEl.scrollWidth <= panelEl.clientWidth + 1);
  if (!wide) r.fail.push('手機寬度破版');
  await shot('mobile_field', () => { closePanel(); UI.refresh(); });
  console.log('ERRS', errs);
  if (r.fail.length || errs.length) { console.log('FAIL', r.fail); process.exitCode = 1; } else console.log('craft2 ok');
  await b.close();
})();
