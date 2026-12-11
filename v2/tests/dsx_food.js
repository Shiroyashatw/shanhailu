// 第 36 批 VD 東山的吃的：物品、圖示（不是替代圖）、每樣至少兩個去處、有人提到；
// 釣（青溪的箴魚、廢廟群的竹溪小魚）、打（從從、犰狳、軨軨剝出各自的肉）、採（竹筍、桑葚、香蕈、茭白）各走真流程；
// 兩處灶借得到、東山的菜只在東山的灶教、五道菜都做得出來、吃了效果上身（箴魚湯治風寒到明天不染、珠蟞魚生吃不鬧肚子）；特產價差；沒有頁面錯誤
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = [];
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents, null, { timeout: 60000 });
  const fail = [], out = {};
  const run = async (fn, arg) => { try { const r = await p.evaluate(fn, arg); fail.push(...r.fail); Object.assign(out, r.out || {}); } catch (e) { fail.push('丟錯 ' + e.message.split('\n').slice(0, 3).join(' | ')); } };
  await p.evaluate(() => {
    headClose(); closePanel(); window.CHAT_OFF = 1; DYN_ON = false; P.gold = 500;
    window.T = {
      RAW: ['dsx_zhen', 'dsx_yong', 'dsx_zhubie', 'dsx_zhuxi', 'dsx_congrou', 'dsx_qiurou', 'dsx_lingrou', 'dsx_sun', 'dsx_shen', 'dsx_xun', 'dsx_jiao'],
      DISH: ['r_dsx_sunrou', 'r_dsx_shenzhou', 'r_dsx_zhentang', 'r_dsx_chafan', 'r_dsx_xunbing'],
      at(d, h, wx) { S.t = (d - 1) * 1440 + h * 60; SHL_TIME._force({ wx: wx || 'clear' }); },
      go(m, x, y) { gotoMap(m, x, y); festSync(); npcSync(); S.ents = S.ents.filter(e => e.k !== 'mon'); FS_C = null; },
      keep() { P.sat = 40; P.fat = 0; P.hp = maxHp(); P.thirst = 0; },
      spot() { const s = fishSpotsLive()[0]; if (!s) return null; const d = DIRS.find(([dx, dy]) => passable(s.x + dx, s.y + dy) && !fishWaterAt(s.x + dx, s.y + dy)); P.x = s.x + d[0]; P.y = s.y + d[1]; return [-d[0], -d[1]]; }
    };
  });

  // 1. 資料：圖示、去處、有人提到
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    ITEMS.__fb = { n: '', ic: '__none' }; const fb = itemIcon16('__fb').toDataURL(); delete ITEMS.__fb; ICON16.delete('__fb');
    const parcel = itemIcon16('parcel').toDataURL(), seen = {};
    for (const id of T.RAW.concat(T.DISH)) {
      ok(ITEMS[id] && ITEMS[id].desc && ICON_FIX[id], id + ' 沒有物品、說明或 16×16 圖示');
      const u = itemIcon16(id).toDataURL(); ok(u !== fb && u !== parcel, id + ' 用了替代圖'); ok(!seen[u], id + ' 跟 ' + seen[u] + ' 同圖'); seen[u] = id;
    }
    for (const id of T.DISH) ok(ICONS[id.replace('r_', '')], id + ' 沒有 8×8 小圖');
    // 每樣至少兩個去處：做菜（東山的菜或魚湯燉肉）、風乾、賣
    const dishUse = (id) => CK.peng.recipes.some(R => (R.items && R.items[id]) || (R.anyOf && R.anyOf.some(g => g.includes(id))));
    const buys = (id) => Object.values(SHOPS).some(s => !s.only && (s.buys === 'all' || (s.buys || []).includes(SHL_DATA.ITEM_CLASS[id])) && !(s.buys === 'all' && false));
    for (const id of T.RAW) { const n = [dishUse(id), !!DRY_IN[id], buys(id), !!SICK_RAW[id] || ITEMS[id].sat > 0].filter(Boolean).length; ok(n >= 2, ITEMS[id].n + ' 去處不到兩個 ' + n); }
    // 東山的人提到（他們的話、當地的話、心事）
    const txt = JSON.stringify([Object.keys(DEF).filter(id => /^(ds|fsg|zd)_/.test(id)).map(id => [DEF[id].lines, DEF[id].warm, LN_NP[id] && Object.values(LN_NP[id])]),
      ['dongshan', 'miaoqun', 'fusang', 'zhendong'].map(m => Object.values(LN_REG[m])), Object.values(HEART).map(h => [h.say, h.done, h.next && h.next.say]), CHAT_DUO.filter(x => /dongshan|miaoqun|fusang|zhendong/.test(x[4]))]);
    const word = { dsx_zhen: '箴魚', dsx_yong: '鱅鱅', dsx_zhubie: '珠蟞', dsx_zhuxi: '竹溪小魚', dsx_congrou: '從從肉', dsx_qiurou: '犰狳肉', dsx_lingrou: '軨軨', dsx_sun: '筍', dsx_shen: '桑葚', dsx_xun: '香蕈', dsx_jiao: '茭白',
      r_dsx_sunrou: '燜', r_dsx_shenzhou: '桑葚粥', r_dsx_zhentang: '箴魚湯', r_dsx_chafan: '茶泡飯', r_dsx_xunbing: '香蕈' };
    for (const id in word) ok(txt.includes(word[id]), ITEMS[id].n + ' 沒人提到');
    ok(MAPS.zhendong.spec.includes('dsx_yong') && MAPS.miaoqun.spec.includes('dsx_sun'), '特產沒登記');
    return { fail, out };
  });

  // 2. 釣：青溪的箴魚、廢廟群的竹溪小魚；誰在哪、什麼時候咬
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const pool = (m, h, wx) => { T.at(30, h, wx); const c = fishCtx(1); c.kind = FISH_WATER[m]; return Object.keys(FISH_KINDS).filter(id => !FISH_KINDS[id].ok || FISH_KINDS[id].ok(c)); };
    ok(pool('zhendong', 10).includes('dsx_zhen') && !pool('zhendong', 10).includes('dsx_yong') && pool('zhendong', 6).includes('dsx_yong'), '箴魚、鱅鱅魚的時候不對');
    ok(pool('zhendong', 10, 'rain').includes('dsx_zhubie') && !pool('zhendong', 10).includes('dsx_zhubie'), '珠蟞魚不是下雨才有');
    ok(pool('miaoqun', 10).includes('dsx_zhuxi') && !pool('miaoqun', 10).includes('dsx_zhen') && !pool('wild', 10).some(id => /^dsx_/.test(id)), '溪魚的水不對');
    addItem('rod_bamboo', 1); addItem('worm', 6);
    for (const [m, id] of [['zhendong', 'dsx_zhen'], ['miaoqun', 'dsx_zhuxi']]) {
      T.at(30, 10); T.go(m, 30, 40); T.keep(); const d = T.spot(); ok(d, m + ' 沒有魚影'); if (!d) continue;
      const n0 = countItem(id); window.FISH_FORCE = { bite: 1, id }; tryMove(d[0], d[1]); window.FISH_FORCE = null;
      ok(countItem(id) === n0 + 1, `${m} 釣不上${ITEMS[id].n}`); out['spots_' + m] = fishSpots().length;
    }
    // 大魚走拉竿：鱅鱅魚
    T.at(30, 6); T.go('zhendong', 30, 40); T.keep(); const d = T.spot(), y0 = countItem('dsx_yong'); window.FISH_FORCE = { bite: 1, id: 'dsx_yong', acts: Array(20).fill('rest') }; tryMove(d[0], d[1]);
    ok(PANEL && PANEL.F && PANEL.F.id === 'dsx_yong', '鱅鱅魚沒進拉竿');
    for (let i = 0; i < 10 && PANEL && PANEL.F && !PANEL.F.end; i++) PANEL.on.reel.call(PANEL);
    window.FISH_FORCE = null; closePanel(); ok(countItem('dsx_yong') === y0 + 1, '鱅鱅魚拉不上岸');
    return { fail, out };
  });

  // 3. 打：從從、犰狳、軨軨剝出各自的肉；4. 採：竹筍、桑葚、香蕈、茭白
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    T.at(31, 10); T.go('miaoqun', 30, 40); addItem('hunt_knife', 1);
    let sx = 30, sy = 40; while (!(passable(sx, sy) && passable(sx + 1, sy) && !entAt(sx + 1, sy))) sx++;
    for (const [m, meat] of [['ds_cong', 'dsx_congrou'], ['fsg_qiuyu', 'dsx_qiurou'], ['zd_ling', 'dsx_lingrou']]) {
      P.x = sx; P.y = sy; const e = spawnFoe(m, sx + 1, sy); killEnt(e, P); ok(isCorpse(e), FOE[m].name + ' 沒留屍體');
      S.ents = S.ents.filter(x => x === e || x.k !== 'mon' || x.dead);   // 旁邊的活獸會打斷剝皮
      const n0 = countItem(meat), m0 = countItem('meat'); skinAt(e, 1);
      ok(countItem(meat) > n0 && countItem('meat') === m0, FOE[m].name + ' 剝不出' + ITEMS[meat].n + ' ' + lastLog()); S.ents = S.ents.filter(x => x !== e); T.keep();
    }
    const pick = (m, o, d, h, wx, when) => {
      T.at(d, h, wx); T.go(m, 30, 40); T.keep();
      const ks = Object.keys(NODE_AT).map(Number).filter(k => NODE_AT[k].o === o); ok(ks.length >= 3, `${m} 的${ODEF[o].n}採集點不夠 ${ks.length}`);
      const k = ks.find(k => nodeShown(k)); ok(k !== undefined, `${when}看不到${ODEF[o].n}`); if (k === undefined) return;
      const id = GN[o].item, n0 = countItem(id); P.x = k % MW; P.y = ((k / MW) | 0) + 1; doGather(k, 1); ok(countItem(id) > n0, '採不到' + ITEMS[id].n);
    };
    // 季：一季 30 天（春 1–30、夏 31–60）
    pick('miaoqun', O.GN_DSXSUN, 5, 10, 'clear', '春天'); pick('fusang', O.GN_DSXSHEN, 35, 10, 'clear', '夏天'); pick('zhendong', O.GN_DSXJIAO, 70, 10, 'clear', '秋天');
    T.at(100, 10); T.go('miaoqun', 30, 40); const kx = Object.keys(NODE_AT).map(Number).filter(k => NODE_AT[k].o === O.GN_DSXXUN);
    ok(kx.length >= 3 && (rainedYesterday() || kx.every(k => !nodeShown(k))), '沒下雨也長香蕈');
    pick('miaoqun', O.GN_DSXXUN, 40, 10, 'rain', '雨後');
    out.season = [SHL_TIME.seasonOf(4 * 1440), SHL_TIME.seasonOf(34 * 1440), SHL_TIME.seasonOf(69 * 1440)];
    return { fail, out };
  });

  // 5. 灶與菜；6. 效果
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    T.at(32, 10); T.go('zhendong', 44, 50); T.keep();
    const c0 = craftNew('peng', 'dsx_zd'), st = craftStation(c0); out.st = [st.name, st.why, st.fee];
    ok(st.name === '鎮東客店的灶' && !st.why && st.fee === 2, '鎮東客店的灶借不到 ' + out.st);
    const teach = craftTeachable(c0).map(R => R.id); ok(T.DISH.every(id => teach.includes(id)), '客店的灶沒教東山的菜 ' + teach);
    ok(!craftTeachable(craftNew('peng', 'hy_inn')).some(R => /^r_dsx_/.test(R.id)), '灰窯客棧也教東山的菜');
    ok(objHint0(K(47, 48)).act === '烹食', '撞客店的灶沒提示烹食');
    for (const id of T.DISH) craftLearn(c0, id);
    ok(T.DISH.every(id => learned().includes(id)), '學不全');
    addItem('dsx_sun', 1); addItem('dsx_congrou', 1); addItem('dsx_shen', 2); addItem('zd_mi', 2); addItem('dsx_zhen', 1); addItem('dsx_jiao', 1); addItem('zd_cha', 1); addItem('dsx_xun', 1); addItem('ds_cake', 1);
    for (const id of T.DISH) {
      const c = craftNew('peng', 'dsx_zd'); craftFill(c, id); const pl = craftPlan(c); ok(!pl.why.length && pl.out === id, `${ITEMS[id].n} 做不了：${pl.why.join('、')} → ${pl.out}`);
      T.keep(); window.RND = 0.01; try { craftMake(c); } finally { window.RND = null; } ok(countItem(id) >= 1, ITEMS[id].n + ' 沒做出來');
    }
    // 自己試出來：沒學過的人放對了料也悟得出
    learned().splice(learned().indexOf('r_dsx_chafan'), 1); addItem('zd_cha', 1); addItem('zd_mi', 1);
    const cs = craftNew('peng', 'dsx_zd'); cs.input = { zd_cha: 1, zd_mi: 1 }; cs.method = 'zhu'; const ps = craftPlan(cs); ok(ps.out === 'r_dsx_chafan' && ps.learn, '茶泡飯試不出來 ' + ps.out);
    // 箴魚、蔥：做出來的是箴魚湯不是魚湯
    addItem('dsx_zhen', 1); addItem('scallion', 1); const cz = craftNew('peng', 'dsx_zd'); cz.input = { dsx_zhen: 1, scallion: 1 }; cz.method = 'zhu'; ok(craftPlan(cz).out === 'r_dsx_zhentang', '箴魚加蔥做成了 ' + craftPlan(cz).out);
    // 廢廟群的茶爐：練繡月在才借得到
    T.go('miaoqun', 8, 36); const cm = craftStation({ sk: 'peng', place: 'dsx_yi', method: 'zhu' }); ok(cm.name === '東山驛的茶爐' && !cm.why, '東山驛的茶爐借不到 ' + cm.why);
    const tea = S.ents.find(e => e.def === 'ds_tea'); tea.dead = true; ok(craftStation({ sk: 'peng', place: 'dsx_yi', method: 'zhu' }).why, '練繡月不在也借得到'); tea.dead = false;
    // 效果：箴魚湯治輕風寒、到明天不染；珠蟞魚生吃不鬧肚子；茶泡飯解乏
    sickFix(); P.sick.cur.fenghan = { sev: 'light', d: day() }; const ix = (id) => P.inv.findIndex(i => i.id === id);
    useItem(ix('r_dsx_zhentang')); ok(!sickHas('fenghan') && P.sick.imm.fenghan >= day() + 1, '箴魚湯沒治風寒或沒擋到明天 ' + JSON.stringify(P.sick.imm));
    addItem('dsx_zhubie', 1); P.sick.imm.fuji = 0; const sat0 = P.sat; window.RND = 0; let g; try { g = sickRaw(ix('dsx_zhubie')); } finally { window.RND = null; }
    ok(g && !sickHas('fuji') && P.sat > sat0 && P.sick.imm.fuji >= day() + 2, '珠蟞魚生吃不對');
    P.fat = 50; useItem(ix('r_dsx_chafan')); ok(P.fat < 31, '茶泡飯沒解乏 ' + P.fat);
    const hp0 = (P.hp = 10); useItem(ix('r_dsx_shenzhou')); ok(P.hp >= hp0 + 15, '桑葚粥沒回命 ' + P.hp);
    // 店：茶棚賣茶泡飯、祭餅攤賣香蕈祭餅
    ok(SHOPS.zd_teashop.stock.some(r => r[0] === 'r_dsx_chafan') && SHOPS.ds_cakes.stock.some(r => r[0] === 'r_dsx_xunbing'), '店裡沒賣東山的菜');
    // 特產：產地便宜、出了東山貴
    T.go('zhendong', 44, 50); const home = farMult('dsx_yong'); T.go('wild', 40, 40); const away = farMult('dsx_yong'); out.far = [home, away]; ok(home < 1 && away > 1, '鱅鱅魚沒有價差');
    return { fail, out };
  });

  console.log(JSON.stringify(out));
  const all = fail.concat(errs);
  console.log(all.length ? 'FAIL ' + JSON.stringify(all, null, 1) : 'dsx_food ok');
  await b.close(); process.exit(all.length ? 1 : 0);
})();
