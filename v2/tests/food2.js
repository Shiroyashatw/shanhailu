// V2-9V 外區風乾與吃食：四十樣乾貨都曬得出來、六區曬法各一項（凍、霉與棚與煙燻、烘過頭、返潮與加辣、被風吹走、鹽滷）、公用架、
// 有好處的菜吃了真的有效且同時最多兩樣（連原本的燒酒一起算）、遠地價差、市集與趕集、各族口味、舊存檔的曬架照舊、紅線文字。用法：node v2/tests/food2.js
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch(), errs = [];
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForTimeout(500);
  const fail = await p.evaluate(() => {
    const F = [], ok = (c, m) => { if (!c) F.push(m); }, wx0 = SHL_TIME.weatherHere; let wx = 'clear';
    const fresh = (race) => { newGame(); closePanel(); headClose(); if (race) xiSet(race); SHL_TIME.weatherHere = () => wx; window.SW3_GALE = false; dryRnd = () => .99; wx = 'clear'; S.ents = S.ents.filter(e => e.k !== 'mon'); P.sat = 20; };
    const at = (se, h) => { S.t = (se * 30 + 3) * 1440 + h * 60; dryS().h = Math.floor(S.t / 60); };
    const hrs = (n) => { S.t += n * 60; dryTick(); };
    const rack = (m, ids, o) => { const r = Object.assign({ m, x: 3, y: 3, own: 'home', slots: ids.map(id => ({ id, salt: 0, p: 0, w: 0, st: '' })), news: [] }, o); dryS().racks.push(r); return r; };
    const logs = () => S.log.slice(-8).map(l => l.t).join('/'), eat = (id) => { addItem(id, 1); useItem(P.inv.findIndex(i => i.id === id)); };

    // 1. 每一樣：有圖、價、重、說明、產地；生料都在產地的架子上曬得出來，比生的輕
    fresh(); ok(YV_GOODS.length >= 20, '乾貨不到二十樣');
    for (const [id, n, , kind, raws, maps] of YV_DRY) {
      const I = ITEMS[id]; ok(I.v > 0 && I.w >= 0 && I.desc && YV_ICON[id] && ICONS[id][0].length === 8 && maps.every(m => MAPS[m].spec.includes(id)), n + ' 缺圖、價、說明或產地'); ok(I.desc.length <= 26, n + ' 說明太長');
      for (const raw in raws) {
        ok(ITEMS[raw], n + ' 的生料沒有這樣東西：' + raw); ok(DRY_IN[raw][0] === kind, raw + ' 種類不對');
        ok(I.w * raws[raw] < ITEMS[raw].w || !ITEMS[raw].w, `${n} 沒比生的輕`); ok(I.v * raws[raw] > ITEMS[raw].v, `${n} 沒比生的值錢`);
        at(0, 8); const r = rack(maps[0], [raw], { slots: [{ id: raw, salt: 2, p: 0, w: 0, st: '' }] }); let h = 0; while (!r.slots[0].st && h < 90) { hrs(1); h++; }
        const n0 = countItem(id); dryTake(r, 0); ok(countItem(id) - n0 === raws[raw], `${ITEMS[raw].n} 曬不出 ${n}`); dryS().racks.pop();
      }
    }
    // 2. 六區：北山冬天下雪、夜裡照樣乾，不霉；春天的雪照舊不乾
    fresh(); at(3, 8); wx = 'snow'; let r = rack('zhenbei', ['bsx_langrou']); dryRnd = () => 0; hrs(30); ok(r.slots[0] && r.slots[0].st === 'dry', '北山冬天雪裡 30 小時沒凍乾'); ok(dryRate('zhenbei', S.t, r) === 1.25 && dryRate('hanyuan', 30 * 1440, r) === 1.25, '凍著風乾的快慢不對');
    fresh(); at(0, 8); wx = 'snow'; ok(dryRate('zhenbei', S.t) === 0, '春天的雪也算凍');
    // 東山：野外的淋雨四成霉；有棚的、燻著的不會，雨裡也乾
    fresh(); at(0, 8); wx = 'rain'; r = rack('miaoqun', ['dsx_congrou'], { own: 'x' }); const r2 = rack('miaoqun', ['dsx_congrou']), r3 = rack('miaoqun', ['dsx_congrou'], { own: 'x' }), w = rack('wild', ['meat'], { own: 'x' }); r3.smoke = S.t + 2880; dryRnd = () => .3; hrs(23);
    ok(r.slots[0].st === 'mold', '東山淋雨沒霉'); ok(r2.slots[0].p > 5 && !r2.slots[0].st, '棚下雨天不乾或霉了'); ok(r3.slots[0].p > 18 && r3.slots[0].st !== 'mold', '煙燻沒用'); ok(w.slots[0].st !== 'mold', '西山的霉機率變了');
    // 炎州：夜裡一樣快；乾了 24 小時以上烘焦，之前先提醒
    fresh(); at(0, 8); r = rack('yanzhou', ['nsa_shurou']); hrs(23); ok(r.slots[0].st === 'dry', '地熱 23 小時沒乾'); hrs(20); ok(r.slots[0].st === 'dry' && r.news.some(q => /烘過頭/.test(q[0])), '沒先提醒'); hrs(8); ok(r.slots[0].ch, '沒烘過頭'); dryTake(r, 0); ok(countItem('yv_char') === 1, '烘焦的收下來不是渣');
    // 南邊：返潮（沒抹鹽、只抹鹽、加辣）
    fresh(); at(0, 8); r = rack('zhennan', ['nsb_cymeat', 'nsb_cymeat', 'nsb_cymeat']); r.slots[1].salt = 1; r.slots[2].salt = 2; dryRnd = () => .2; hrs(23); ok(r.slots.map(s => s.st === 'mold').join() === 'true,false,false', '返潮不對'); r.slots[1].p = r.slots[2].p = 0; r.slots[1].st = r.slots[2].st = ''; dryRnd = () => .05; hrs(24); ok(r.slots[1].st === 'mold' && r.slots[2].st !== 'mold', '加辣沒用或抹鹽不會霉');
    addItem('nsb_cymeat', 1); addItem('salt', 1); r.slots = []; const it = P.inv.find(i => i.id === 'nsb_cymeat'); dryHang(r, it, 2); ok(!r.slots.length && /缺辣的/.test(logs()), '沒辣也掛上去'); addItem('nsa_huojiao', 1); dryHang(r, it, 2); ok(r.slots[0].salt === 2 && !countItem('nsa_huojiao') && !countItem('salt'), '加辣沒扣料');
    // 崑崙：快一半；大風吹走曬到一半的，剛掛的不會
    fresh(); at(0, 10); r = rack('sanwei', ['klx_bao', 'klx_bao']); ok(dryRate('sanwei', S.t) === 1.5, '崑崙沒比較快'); r.slots[0].p = 30; window.SW3_GALE = true; dryRnd = () => .05; hrs(1); ok(r.slots.length === 1 && r.slots[0].p < 5 && /吹下山/.test(r.news[0][0]), '大風沒吹走或吹錯份'); window.SW3_GALE = false; dryRnd = () => 0; hrs(1); ok(r.slots.length === 1, '沒風也吹走');
    // 海外：鹽滷一份鹽浸四份；沒浸的霉
    fresh(); at(0, 8); r = rack('heishui', []); addItem('salt', 1); addItem('hwx_eel', 5); for (let i = 0; i < 4; i++) dryHang(r, P.inv.find(i => i.id === 'hwx_eel'), 1); dryHang(r, P.inv.find(i => i.id === 'hwx_eel'), 0); ok(r.slots.filter(s => s.salt).length === 4 && !drySaltOk(), '一份鹽不是浸四份'); dryRnd = () => .1; hrs(23); ok(r.slots.map(s => s.st === 'mold').join() === 'false,false,false,false,true', '鹽滷不對');

    // 3. 八座公用架：在圖上、旁邊站得到、撞了開面板；沒掛東西不進存檔，掛了存讀檔還在
    for (const m in YV_PUB) {
      fresh(); gotoMap(m, ...MAPS[m].entry); const [x, y] = YV_PUB[m], k = K(x, y), o = YV_RO[yvReg(m)]; ok(OB[k] === o, m + ' 沒有公用架'); ok(BIN[k] < 0 && !ROAD[k] && [[0, 1], [1, 0], [-1, 0]].some(([a, c]) => passable(x + a, y + c)), m + ' 的架子擋路或站不到');
      ODEF[o].use(x, y); ok(PANEL && /曬架/.test(PANEL.render().title), m + ' 撞了沒開面板'); closePanel(); drySync(); ok(!dryS().racks.some(q => q.own === 'pub'), '空的公用架進了存檔');
      if (m === 'zhendong') { ODEF[o].use(x, y); addItem('dsx_sun', 1); const v0 = OVAR[k]; dryHang(yvPubAt(m, x, y), P.inv.find(i => i.id === 'dsx_sun'), 0); closePanel(); drySync(); ok(OB[k] === o && OVAR[k] !== v0, '掛了圖沒變'); ok(JSON.parse(JSON.stringify(S.dry)).racks.some(q => q.own === 'pub' && q.slots.length === 1), '掛了沒存'); dryRnd = () => 0; at(0, 1); hrs(3); ok(yvPubAt(m, x, y).slots.length === 1, '公用架被叼走'); }
    }

    // 4. 好處：每一道吃了都有、數字進得了現成的函式；最多兩樣，擠掉的真的沒了
    const probe = { rc: () => xnRes('ice'), rf: () => xnRes('fire'), rt: () => xnRes('thunder'), li: () => xxSum('li'), fg: () => xxSum('fg'), acc: () => hitChance(), spd: () => playerSpeed(), dry: () => xxSum('dry'), fat: () => -sickFx().fatMult, fish: () => fishBiteP(null, 0), heat: () => 0 };
    for (const id in YV_FX) if (ITEMS[id]) {
      fresh(); S.t = 3 * 1440 + 600; const X = YV_FX[id], a = {}; for (const k in X.m) a[k] = probe[k](); eat(id); ok(P.yv && P.yv.length === 1, id + ' 吃了沒記');
      for (const k in X.m) if (k !== 'heat') ok(probe[k]() > a[k], `${ITEMS[id].n} 的 ${k} 沒效`); if (X.mz) ok(mzWard(), id + ' 抗瘴沒效');
      ok(CK.peng.recipes.find(q => q.id === id).eff.includes(yvEff(id)) && itemTipHTML({ id, n: 1 }).includes(yvEff(id)), id + ' 沒寫好處'); S.t += X.h * 60 + 1; ok(!yvOn().length, id + ' 過了時間還在');
      const cap = { rc: 40, rf: 40, rt: 30, acc: 6, spd: 6, li: 2, fg: 2, fat: 25, heat: 50, fish: 25, dry: 1 }; for (const k in X.m) ok(X.m[k] <= cap[k], `${id} 的 ${k} 太大`);
    }
    fresh(); gotoMap('yanzhou', ...MAPS.yanzhou.entry); S.t = 63 * 1440 + 720; const h0 = yzuHeatRate(); eat('r_nsa_liangfen'); ok(h0 > 0 && yzuHeatRate() < h0 * .7, '涼石粉抗熱沒效');
    fresh(); eat('dh_jiu'); const w0 = warmPts(); eat('r_nsa_menshu'); ok(yvOn().length === 2, '酒加菜不是兩樣'); eat('r_klx_tang'); ok(yvOn().length === 2 && warmPts() < w0 && !(P.dhJiu > S.t), '第三樣沒擠掉燒酒'); eat('r_nsa_jiaokao'); ok(xnRes('fire') === .2 && yvOn().length === 2, '同一種好處疊了'); ok(/吃食 2\/2/.test(stirTags()) && TIPS.yvfood().what.includes('炭烤虎蛟'), '狀態列沒寫');

    // 八道乾貨菜：灶上做得出來，放三天不壞
    fresh(); gotoMap('danhu', ...MAPS.danhu.entry); const yc = S.ents.find(e => e.def === 'dh_yicheng'), [sx, sy] = BSX_KITCHEN.dh_yi[1]; P.x = sx; P.y = sy + 1; yc.x = sx - 2; yc.y = sy - 2; yc.st = 'n'; P.prof.peng.lv = 60;
    for (const R of CK.peng.recipes.filter(q => q.id.startsWith('r_yv_'))) {
      const c = craftNew('peng', 'dh_yi'); c.input = R.anyOf ? Object.fromEntries(R.anyOf.map(L => [L[0], 1])) : Object.assign({}, R.items); for (const id in c.input) addItem(id, 1); addItem('wood', 2); c.lead = 'none'; c.method = 'zhu';
      const pl = craftPlan(c); ok(pl.out === R.id, `${R.name} 做出來是 ${pl.out}`); ok(!soupRot(c, pl.R, pl.out), R.name + ' 會壞');
    }

    // 5. 遠地價差、市集、趕集
    fresh(); ok(farMult('yv_wen') > 1.2, '乾貨在外地不值錢'); gotoMap('zhaoyao', ...MAPS.zhaoyao.entry); ok(farMult('yv_wen') === .8, '產地沒便宜');
    for (const [t, g] of [['zhenbei', 'yv_lang'], ['zhendong', 'yv_sun'], ['zhennan', 'yv_la']]) ok(Object.values(XAM_TOWN[t].g).some(L => L.includes(g)), t + ' 市集沒賣當地乾貨');
    for (const t in YV_FAIR) { fresh(); S.t = 600; while (!xvFair(t)) S.t += 1440; xamHawkDef(t, 0); xamStock(`xam_${t}_h0`, false); ok(YV_FAIR[t].every(id => S.shops[`xam_${t}_h0`].some(q => q.id === id)), t + ' 趕集沒多乾貨'); S.t += 1440; while (xvFair(t)) S.t += 1440; xamStock(`xam_${t}_h0`, false); ok(YV_FAIR[t].filter(id => !Object.values(XAM_FAR).flat().includes(id)).every(id => !S.shops[`xam_${t}_h0`].some(q => q.id === id)), t + ' 平日也有'); }

    // 6. 各族口味
    for (const [race, id] of [['kuafu', 'yv_lang'], ['maomin', 'yv_xun'], ['yanhuo', 'yv_la'], ['yumin', 'yv_hai'], ['fox', 'yv_niao']]) {
      fresh(); P.fat = 50; P.cold = 50; eat(id); const a = [P.sat, P.fat, P.cold, xxSum('rc'), xxSum('spd')]; fresh(race); P.fat = 50; P.cold = 50; eat(id); const c = [P.sat, P.fat, P.cold, xxSum('rc'), xxSum('spd')];
      ok(c[0] > a[0] || c[1] < a[1] - 5 || c[2] < a[2] - 5 || c[3] > a[3] || c[4] > a[4], race + ' 吃 ' + id + ' 沒差別');
    }
    fresh('yumin'); eat('yv_niao'); ok(countItem('yv_niao') === 1 && /不吃有羽毛/.test(logs()), '羽民吃了鳥脯'); delete P.race; if (P.look) delete P.look.race;

    // 7. 舊存檔的架子：西山的料、天氣、出的東西都照舊；沒有新欄位也讀得了
    fresh(); at(0, 8); S.dry = JSON.parse(JSON.stringify({ h: S.t / 60, racks: [{ m: 'guandao', x: 5, y: 5, own: 'wild', slots: [{ id: 'meat', salt: 0, p: 30, w: 0, st: '' }, { id: 'fish_carp', salt: 1, p: 20, w: 0, st: '' }, { id: 'bsx_langrou', salt: 0, p: 36, w: 0, st: 'dry' }], news: [] }] }));
    hrs(10); r = dryS().racks[0]; ok(r.slots.map(s => dryOut(s).join()).join('|') === 'dry_jerky,1|dry_salted,2|yv_lang,1', '舊架子出的東西不對：' + r.slots.map(s => dryOut(s).join()).join('|')); ok(dryLook(r) === 'm3,f3s,m3', '舊架子的樣子不對');
    // 8. 文字：不寫宰殺、不寫虐待，畫面字短
    const T = YV_DRY.map(q => q[9]).concat(Object.keys(YV_FX).filter(id => ITEMS[id]).map(id => ITEMS[id].desc), Object.values(YV_HOW), Object.values(YV_LIKE).map(q => q.t)).join('');
    ok(!/宰|殺|放血|活剝|慘叫|虐|血淋/.test(T), '踩到紅線的字'); ok(helpPages().find(q => q[0] === '風乾')[1].includes('公用架'), '說明頁沒寫');
    SHL_TIME.weatherHere = wx0; return F;
  });
  await b.close(); fail.push(...errs);
  console.log(fail.length ? 'FAIL\n' + fail.join('\n') : 'food2: OK'); process.exit(fail.length ? 1 : 0);
})();
