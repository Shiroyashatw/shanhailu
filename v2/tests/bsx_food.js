// 第 36 批 VA：北山的食材與菜——冰洞釣得到滑魚／鰼鰼魚、寒淵冰下獵得到鮨魚、雪狼剝出雪狼肉、採得到山韭寒莓樺樹茸；
// 三間店的灶（主人在才借得到）做得出四道菜、吃了有效果；圖示齊；特產在本區便宜、出了區值錢
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = [];
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const r = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }; headClose(); closePanel(); window.CHAT_OFF = 1;
    const keep = () => { P.sat = 30; P.fat = 0; P.hp = maxHp(); P.cold = 0; };
    S.ents = S.ents.filter(e => e.k !== 'mon');
    const NEW = ['bsx_hua', 'bsx_xi', 'bsx_yi', 'bsx_langrou', 'bsx_zhurou', 'bsx_shourou', 'bsx_jiucai', 'bsx_mei', 'bsx_rong'], DISH = ['r_bsx_heluo', 'r_bsx_langdun', 'r_bsx_yusheng', 'r_bsx_meizhou'];
    // 一、物品、說明、圖示；每樣料至少兩個用處（菜、味性、店、心事）
    for (const id of NEW.concat(DISH)) { ok(ITEMS[id] && ITEMS[id].desc && ITEMS[id].desc.length > 10, id + ' 沒有說明'); ok(ICON_FIX[id] && itemIcon16(id).width >= 16, id + ' 沒有 16×16 圖示'); }
    const R = (d) => CK.peng.recipes.find(x => x.id === d) || {};
    const uses = (id) => DISH.filter(d => JSON.stringify(R(d)).includes('"' + id + '"')).length + CK.peng.recipes.filter(x => !DISH.includes(x.id) && JSON.stringify(x.anyOf || x.items || {}).includes('"' + id + '"')).length + Object.values(SHOPS).filter(s => (s.stock || []).some(x => x[0] === id)).length + (CK.peng.mats[id] ? 1 : 0) + Object.values(HEART).filter(h => JSON.stringify(h.want).includes('"' + id + '"') || JSON.stringify(h.gift || {}).includes('"' + id + '"')).length;
    for (const id of NEW) ok(uses(id) >= 2, id + ' 用處不到兩個 ' + uses(id));
    // 二、冰洞釣：滑魚（清晨黃昏多）、冰部洞夜裡有鰼鰼魚
    S.t = Math.floor(S.t / 1440) * 1440 + 6 * 60; ok(bsxHoleFish('pub').some(([id, w]) => id === 'bsx_hua' && w === 30), '清晨滑魚沒變多');
    S.t += 6 * 60; ok(bsxHoleFish('pub')[0][1] === 8, '中午滑魚沒變少');
    S.t = Math.floor(S.t / 1440) * 1440 + 22 * 60; ok(bsxHoleFish('bb').some(([id]) => id === 'bsx_xi'), '冰部洞夜裡沒有鰼鰼魚');
    gotoMap('danhu', 60, 30); S.t = Math.floor(S.t / 1440) * 1440 + 7 * 60;
    const hole = DH_HOLES.find(h => h[2] === 'pub'); ok(hole, '找不到公洞');
    if (hole) { P.x = hole[0]; P.y = hole[1] + 1; addItem('dh_tag', 1); window.FISH_FORCE = { bite: 1, id: 'bsx_hua' }; const n0 = countItem('bsx_hua'); dhFish(K(hole[0], hole[1]), 1); ok(countItem('bsx_hua') === n0 + 1, '冰洞釣不到滑魚'); window.FISH_FORCE = null; }
    // 三、寒淵冰下獵：鮨魚在 HYN_CATCH 裡
    ok(HYN_CATCH.some(([id]) => id === 'bsx_yi'), '寒淵冰下沒有鮨魚');
    // 四、雪狼、諸懷剝出自己的肉
    const got = []; beastLoot(Object.assign({}, FOE.dh_wolf, { meat: [2, 2], skin: [0, 0] }), (id, n) => n && got.push(id), {}); ok(got.includes('bsx_langrou'), '雪狼沒剝出雪狼肉 ' + got);
    ok(FOE.dh_zhuhuai.meatId === 'bsx_zhurou', '諸懷肉沒接上');
    // 五、採：單狐有山韭，採得到
    const jk = Object.keys(NODE_AT).find(k => NODE_AT[k].o === O.GN_BSX_JIU && nodeShown(k)); ok(jk, '單狐沒有山韭叢');
    if (jk) { const j0 = countItem('bsx_jiucai'); P.x = +jk % MW; P.y = ((+jk / MW) | 0) + 1; S.ents = S.ents.filter(e => e.k !== 'mon'); doGather(+jk, 1); ok(countItem('bsx_jiucai') > j0, '採不到山韭'); }
    // 六、灶：驛丞在才借得到；何羅魚湯做得出、喝了暖身
    const cook = (place, input, method) => { const c = craftNew('peng', place); c.input = input; c.lead = 'none'; if (method) c.method = method; return { c, pl: craftPlan(c) }; };
    const yc = S.ents.find(e => e.def === 'dh_yicheng'), [sx, sy] = BSX_KITCHEN.dh_yi[1];
    ok(OB[K(sx, sy)] === O.BSX_STOVE && craftSkAt(sx, sy, O.BSX_STOVE) === 'peng', '單狐驛沒有灶');
    yc.x = sx - 2; yc.y = sy - 2; yc.st = 'n'; let st = craftStation(craftNew('peng', 'dh_yi')); ok(!st.why && /灶/.test(st.name), '驛丞在卻借不了灶 ' + st.why);
    yc.x = 5; yc.y = 5; st = craftStation(craftNew('peng', 'dh_yi')); ok(st.why && st.why.includes('荀路平'), '驛丞不在也借得到');
    yc.x = sx - 2; yc.y = sy - 2;
    const inn = craftNew('peng', 'dh_yi'); ok(craftTeachable(inn).some(R => R.id === 'r_bsx_heluo') && !craftTeachable(craftNew('peng', 'zb_b_inn')).some(R => R.id === 'r_bsx_heluo'), '何羅魚湯不是只在單狐驛教');
    P.gold = 500; craftLearn(inn, 'r_bsx_heluo'); addItem('dh_heluo', 1); addItem('bsx_jiucai', 1); keep();
    let x = cook('dh_yi', { dh_heluo: 1, bsx_jiucai: 1 }, 'zhu'); ok(x.pl.out === 'r_bsx_heluo' && x.pl.n === 2, '何羅魚湯：' + x.pl.out + ' ×' + x.pl.n);
    craftMake(x.c); ok(countItem('r_bsx_heluo') === 2, '何羅魚湯沒做出來');
    // 七、狼肉燉山韭：自己悟得出；吃了四個時辰禦寒
    addItem('bsx_langrou', 1); addItem('bsx_jiucai', 1); keep(); x = cook('dh_yi', { bsx_langrou: 1, bsx_jiucai: 1 }, 'zhu');
    ok(x.pl.out === 'r_bsx_langdun', '狼肉燉山韭：' + x.pl.out); craftMake(x.c); ok(countItem('r_bsx_langdun') >= 1, '狼肉燉山韭沒做出來');
    P.dhJiu = 0; const i = P.inv.findIndex(v => v.id === 'r_bsx_langdun'), s0 = P.sat; useItem(i); ok(P.dhJiu >= S.t + 200 && P.sat > s0, '吃了狼肉燉山韭沒禦寒 ' + (P.dhJiu - S.t));
    // 八、寒莓粥（鎮北客店）、凍魚生（寒淵火塘屋，只在那兒教）
    gotoMap('zhenbei', 60, 30); const ik = S.ents.find(e => e.def === 'zb_innkeep'), [zx, zy] = BSX_KITCHEN.zb_b_inn[1]; ik.x = zx - 1; ik.y = zy + 4; ik.st = 'n';
    ok(OB[K(zx, zy)] === O.BSX_STOVE && !craftStation(craftNew('peng', 'zb_b_inn')).why, '鎮北客店的灶借不了');
    addItem('zb_zhuan', 1); addItem('bsx_mei', 2); keep(); x = cook('zb_b_inn', { zb_zhuan: 1, bsx_mei: 2 }, 'zhu'); ok(x.pl.out === 'r_bsx_meizhou' && x.pl.n === 2, '寒莓粥：' + x.pl.out);
    craftMake(x.c); ok(countItem('r_bsx_meizhou') === 2, '寒莓粥沒做出來');
    gotoMap('hanyuan', 60, 30); const hh = S.ents.find(e => e.def === 'hyn_host'), [hx, hy] = BSX_KITCHEN.hyn_b_inn[1]; hh.x = hx + 2; hh.y = hy - 1; hh.st = 'n';
    const hi = craftNew('peng', 'hyn_b_inn'); ok(craftTeachable(hi).some(R => R.id === 'r_bsx_yusheng'), '火塘屋沒教凍魚生'); craftLearn(hi, 'r_bsx_yusheng');
    addItem('bsx_yi', 1); addItem('hyn_fat', 1); keep(); x = cook('hyn_b_inn', { bsx_yi: 1, hyn_fat: 1 }, null); ok(x.pl.out === 'r_bsx_yusheng', '凍魚生：' + x.pl.out + ' ' + JSON.stringify(x.pl).slice(0, 120));
    if (x.pl.out === 'r_bsx_yusheng') { craftMake(x.c); ok(countItem('r_bsx_yusheng') >= 1, '凍魚生沒做出來'); }
    // 九、店：三間都賣菜；舊存檔補上櫃
    ok(SHOPS.zb_inn.stock.some(s => s[0] === 'r_bsx_meizhou') && SHOPS.hyn_inn.stock.some(s => s[0] === 'r_bsx_yusheng') && SHOPS.dh_post.stock.some(s => s[0] === 'r_bsx_langdun'), '店沒賣菜');
    ok(shopOf(hh) === 'hyn_inn', '馬利行沒有櫃'); delete S.shops.hyn_inn; festSync(); ok(S.shops.hyn_inn && S.shops.hyn_inn.length, '舊存檔沒補櫃');
    // 十、特產：本區便宜、出了區值錢
    const at = (m, id) => { const o = S.map; S.map = m; const v = farMult(id); S.map = o; return v; };
    for (const id of ['bsx_hua', 'bsx_xi', 'bsx_yi', 'bsx_shourou']) { ok(specHome(id) === 'beishan', id + ' 不是北山特產'); ok(at('danhu', id) < at('nanhuang', id), id + ' 出了區沒變貴'); }
    return fail;
  });
  const bad = r.concat(errs.map(e => '頁面錯誤：' + e));
  console.log(bad.length ? 'FAIL\n' + bad.join('\n') : 'PASS bsx_food'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
