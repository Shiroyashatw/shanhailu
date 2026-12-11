// 第 36 批 VC 南山南半的吃的：招搖港釣得到石斑（白天）和文鰩魚（夜裡、要拉竿）、長右等本地獸剝出自己的肉、灘上田邊採得到；
// 兩間客店的灶能下廚（掌櫃不在借不了），五道菜做得出、吃了效果上身；圖示不是替代圖；每樣至少兩個去處；特產在本地便宜、遠處貴。
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = [];
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const r = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }, o = {}; headClose(); closePanel(); window.CHAT_OFF = 1;
    const T = (d, h) => (d - 1) * 1440 + Math.round(h * 60), keep = () => { P.sat = 50; P.fat = 0; P.hp = maxHp(); S.over = 0; };
    const RAW = ['nsb_banyu', 'nsb_wenyao', 'nsb_oyster', 'nsb_seasnake', 'nsb_cymeat', 'nsb_hhmeat', 'nsb_shed', 'nsb_haicai', 'nsb_jiao', 'nsb_jiang', 'nsb_cane'];
    const DISH = ['r_nsb_fan', 'r_nsb_zheng', 'r_nsb_shemen', 'r_nsb_zhou'];
    // ---------- 圖示 ----------
    ITEMS.__fb = { n: '', ic: '__none' }; const fb = itemIcon16('__fb').toDataURL(); delete ITEMS.__fb; ICON16.delete('__fb');
    const parcel = itemIcon16('parcel').toDataURL();
    for (const id of RAW.concat(DISH)) { const u = itemIcon16(id).toDataURL(); ok(ICON_FIX[id], id + ' 沒有自己的 16×16 圖'); ok(u !== fb && u !== parcel, id + ' 用了替代圖'); }
    // ---------- 去處：每樣至少兩個（下鍋、送禮、賣、曬乾、治病、心事、吃） ----------
    const uses = (id) => { const u = []; if (CK.peng.mats[id] || CK.peng.recipes.some(x => x.anyOf && x.anyOf.some(a => a.includes(id)))) u.push('cook'); if (ITEMS[id].t === 'food') u.push('eat');
      if (DRY_IN[id]) u.push('dry'); if (ITEMS[id].gift) u.push('gift'); if (SICK_MED[id]) u.push('med'); if (Object.values(HEART).some(H => { for (let h = H; h; h = h.next) if (h.want.give === id) return 1; })) u.push('heart');
      if (Object.values(SHOPS).some(s => s.stock && s.stock.some(x => x[0] === id))) u.push('shop'); return u; };
    o.uses = {}; for (const id of RAW.concat(DISH)) { o.uses[id] = uses(id); ok(o.uses[id].length >= 2, id + ' 去處不到兩個 ' + o.uses[id]); }
    // ---------- 釣：招搖港，白天石斑、夜裡文鰩 ----------
    gotoMap('zhaoyao', 60, 40); S.ents = S.ents.filter(e => e.k !== 'mon'); SHL_TIME._force && SHL_TIME._force({ wx: 'clear' });
    S.t = T(30, 10); FS_C = null; const s = fishSpotsLive()[0]; ok(s, '招搖港沒有魚影');
    const pick = () => { const c = {}; for (let i = 0; i < 400; i++) { const id = fishPick(s, 'worm'); c[id] = (c[id] || 0) + 1; } return c; };
    const day0 = pick(); S.t = T(30, 23); const night0 = pick(); S.t = T(30, 10);
    o.pick = { day: day0, night: night0 };
    ok(day0.nsb_banyu && !day0.nsb_wenyao && night0.nsb_wenyao && !night0.nsb_banyu, '石斑、文鰩的時辰不對');
    const d = DIRS.find(([dx, dy]) => passable(s.x + dx, s.y + dy) && !fishWaterAt(s.x + dx, s.y + dy)); P.x = s.x + d[0]; P.y = s.y + d[1];
    addItem('rod_good', 1); addItem('worm', 3); window.FISH_FORCE = { bite: 1, id: 'nsb_banyu' }; const t0 = S.t; tryMove(-d[0], -d[1]);
    o.fish = { banyu: countItem('nsb_banyu'), mins: S.t - t0 }; ok(countItem('nsb_banyu') === 1 && S.t > t0, '石斑沒釣上來 ' + lastLog());
    S.t = T(30, 23); window.FISH_FORCE = { bite: 1, id: 'nsb_wenyao', acts: ['rest', 'rest', 'rest', 'rest', 'rest', 'rest', 'rest', 'rest'] }; tryMove(-d[0], -d[1]);
    o.fight = !!(PANEL && PANEL.F); for (let i = 0; i < 12 && PANEL && PANEL.F && !PANEL.F.end; i++) PANEL.on.reel.call(PANEL);
    o.wenyao = countItem('nsb_wenyao'); window.FISH_FORCE = null; if (PANEL) { PANEL.locked = 0; closePanel(); }
    ok(o.fight && o.wenyao === 1, '文鰩魚沒拉竿或沒上來 ' + JSON.stringify({ f: o.fight, n: o.wenyao }));
    // ---------- 打：長右剝出長右肉（剝皮的真流程） ----------
    for (let i = S.ents.length - 1; i >= 0; i--) if (S.ents[i].k === 'mon') S.ents.splice(i, 1);   // 旁邊的活獸會打斷剝皮
    keep(); const m = mkMon('zn_changyou', P.x, P.y, 999); m.hp = 0; m.dead = 1; m.cp = 1; m.deadT = S.t; S.ents.push(m); const sk0 = countItem('nsb_cymeat');
    try { skinAt(m, 1); } catch (e) { fail.push('剝皮出錯 ' + e.message); }
    o.skin = lastLog(); S.ents.splice(S.ents.indexOf(m), 1); ok(countItem('nsb_cymeat') > sk0, '長右沒剝出長右肉 ' + o.skin);
    ok(FOE.zn_huahuai.meatId === 'nsb_hhmeat' && FOE.zn_snake.meatId === 'nsb_shed' && FOE.nsb_snake.meatId === 'nsb_seasnake', '別的獸肉沒接上');
    // ---------- 採：南灘的海蠣（真的走到採集點採） ----------
    const nk = Object.keys(NODE_AT).find(k => NODE_AT[k].o === O.GN_NSB_OYSTER && nodeShown(+k)); ok(nk, '南灘沒有海蠣');
    if (nk) { const x = nk % MW, y = (nk / MW) | 0, q = freeNear(x, y) || [x, y + 1]; P.x = q[0]; P.y = q[1]; keep(); const n0 = countItem('nsb_oyster'); doGather(+nk, 1); ok(countItem('nsb_oyster') === n0 + 1, '海蠣沒採到 ' + lastLog()); }
    o.nodes = {}; for (const g of ['GN_NSB_OYSTER', 'GN_NSB_HAICAI', 'GN_NSB_JIAO', 'GN_NSB_JIANG']) o.nodes[g] = Object.values(NODE_AT).filter(N => N.o === O[g]).length;
    ok(o.nodes.GN_NSB_OYSTER && o.nodes.GN_NSB_HAICAI && o.nodes.GN_NSB_JIAO && o.nodes.GN_NSB_JIANG, '招搖的採集點不齊 ' + JSON.stringify(o.nodes));
    // ---------- 下廚：招搖客店的灶 ----------
    S.t = T(31, 10); const [sx, sy] = NSB_STOVE.zhaoyao, inn = S.ents.find(e => e.def === 'zy_inn');
    ok(OB[K(sx, sy)] === O.FURNACE && craftSkAt(sx, sy, O.FURNACE) === 'peng', '招搖客店沒有灶');
    inn.st = 'n'; const away = [inn.x, inn.y]; inn.x = 1; inn.y = 1; ok(craftStation({ sk: 'peng', place: 'zy_innb' }).why, '阮嫂不在也借得到灶'); [inn.x, inn.y] = away;
    const fr = freeNear(sx, sy); P.x = fr[0]; P.y = fr[1]; interactObj(sx, sy); o.panel = !!PANEL; closePanel();
    ok(!craftStation({ sk: 'peng', place: 'zy_innb' }).why, '阮嫂在店裡卻借不到灶：' + craftStation({ sk: 'peng', place: 'zy_innb' }).why);
    const cook = (input, method, want, n) => {
      for (const k in input) addItem(k, input[k]); keep(); const c = craftNew('peng', 'zy_innb'); c.input = input; c.method = method; const pl = craftPlan(c), n0 = countItem(want);
      if (pl.out !== want) return fail.push(`${want} 做出來的是 ${pl.out}`); if (pl.why.length) return fail.push(want + ' 做不了：' + pl.why);
      craftMake(c); ok(countItem(want) === n0 + n, `${want} 沒做出 ${n} 份（${countItem(want) - n0}）`);
    };
    cook({ zy_zhuyu: 1, millet: 1 }, 'zhu', 'r_nsb_fan', 2);
    cook({ nsb_wenyao: 1, nsb_jiang: 1 }, 'zhu', 'r_nsb_zheng', 1);
    cook({ nsb_shed: 1, zy_wine: 1 }, 'zhu', 'r_nsb_shemen', 1);
    cook({ zy_scallop: 1, millet: 1 }, 'zhu', 'r_nsb_zhou', 1);
    // 鎮南客店的灶也在
    gotoMap('zhennan', 50, 40); S.t = T(31, 21); const pei = S.ents.find(e => e.def === 'zn_innkeep'); pei.st = 'n';
    ok(OB[K(...NSB_STOVE.zhennan)] === O.FURNACE && craftSkAt(...NSB_STOVE.zhennan, O.FURNACE) === 'peng', '鎮南客店沒有灶');
    // ---------- 吃了效果上身 ----------
    const eat = (id) => { const i = P.inv.findIndex(x => x.id === id); if (i >= 0) useItem(i); };
    keep(); P.sat = 10; eat('r_nsb_fan'); o.full = zyS().full - S.t; ok(o.full >= 1400 && P.sat > 10, '飯糰吃了沒有一天不餓');
    keep(); P.restUp = 0; eat('r_nsb_zheng'); ok(P.restUp > 0, '清蒸文鰩沒有安神');
    keep(); P.fat = 60; eat('r_nsb_shemen'); ok(P.fat <= 36, '蛇段酒燜沒解乏 ' + P.fat);
    keep(); sickGive('re', 'test'); ok(sickHas('re'), '給不了熱症'); eat('r_nsb_zhou'); ok(!sickHas('re'), '乾貝粥沒治好輕的熱症');
    keep(); sickGive('re', 'test'); addItem('nsb_cane', 1); eat('nsb_cane'); ok(!sickHas('re'), '甘蔗沒治好輕的熱症');
    // ---------- 賣：兩位掌櫃、夜市的攤 ----------
    mapTick({}); ok(S.shops.nsb_s_pei && S.shops.nsb_s_pei.some(x => x.id === 'r_nsb_shemen'), '裴絲雨沒賣蛇段酒燜');
    o.stalls = ['zn_s_chuan', 'zn_s_tang', 'zn_s_vtong', 'zn_s_pao', 'zn_s_huo'].map(sh => SHOPS[sh].stock.some(x => /^(nsb_|r_nsb_|zy_scallop)/.test(x[0])));
    ok(o.stalls.every(Boolean), '夜市的攤沒多賣本地吃的 ' + o.stalls);
    // ---------- 特產：本地便宜、遠處貴 ----------
    gotoMap('zhaoyao', 60, 40); const here = farMult('nsb_wenyao'); const m0 = S.map; S.map = 'wild'; const far = farMult('nsb_wenyao'); S.map = m0;
    o.far = [here, far, specHome('nsb_wenyao'), specHome('nsb_cymeat')]; ok(here < 1 && far > 1 && o.far[2] === 'nanshan' && o.far[3] === 'nanshan', '特產價差沒算到 ' + o.far);
    return { fail, o };
  });
  const bad = r.fail.concat(errs.map(e => '頁面錯誤：' + e));
  console.log(JSON.stringify(r.o));
  console.log(bad.length ? 'FAIL\n' + bad.join('\n') : 'PASS nsb_food'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
