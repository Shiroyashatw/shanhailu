// 第 36 批 VF：海內・海外的吃食——魚四、肉三、植物四、菜四，每樣料至少兩個用處、都有圖示與說明；釣得到（黑水夜裡鱔、早晚鼓氣魚；海上白天飛魚、夜裡烏賊）、
// 剝得到（並封、白殼蟹、三足龜）、採得到（四種採集點真的擺在圖上、採得到）、店裡買得到；生吃鼓氣魚一定鬧肚子；
// 客店借灶（單錦雲、石嫂、白嫂）：人不在借不了、不能醃；鼓氣魚鍋只有單錦雲教、龜苓膏只有白嫂教，別處客棧不教；做出來、吃了解毒；有人提到這些吃食
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = [];
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const r = await p.evaluate(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); }; closePanel(); window.CHAT_OFF = 1;
    const FISH = ['hwx_eel', 'hwx_puffer', 'hwx_flyfish', 'hwx_squid'], MEAT = ['hwx_bfmeat', 'hwx_crab', 'hwx_turtle'], PLANT = ['hwx_caltrop', 'hwx_kelp', 'hwx_orange', 'hwx_bitter'];
    const DISH = ['r_hwx_puffpot', 'r_hwx_eelstew', 'r_hwx_roast', 'r_hwx_glj'];
    for (const id of FISH.concat(MEAT, PLANT, DISH)) {
      const I = ITEMS[id]; ok(I && I.desc && I.n, id + ' 沒有物品或說明');
      ok(I && SHL_ICONS.raw(I.ic) && SHL_ICONS.raw(I.ic).rows.length === 16, id + ' 沒有 16×16 圖示');
    }
    // 每樣料至少兩個用處：有名字的菜（含魚湯、燉肉這類認料的菜）、生吃得、入藥
    const R = CK.peng.recipes, uses = (id) => R.filter(x => (x.items && x.items[id]) || (x.anyOf && x.anyOf.some(g => g.includes(id)))).length + (ITEMS[id].sat ? 1 : 0) + (CK.yao.mats[id] ? 1 : 0);
    out.uses = Object.fromEntries(FISH.concat(MEAT, PLANT).map(id => [id, uses(id)]));
    for (const id in out.uses) { ok(out.uses[id] >= 2, id + ' 用處不到兩個'); ok(CK.peng.mats[id], id + ' 沒有味性'); }
    // 釣：照情境
    const fk = (id, c) => FISH_KINDS[id].ok(Object.assign({ kind: '', night: false, rain: false, edge: false }, c));
    ok(fk('hwx_eel', { kind: 'black', night: true }) && !fk('hwx_eel', { kind: 'black' }) && fk('hwx_puffer', { kind: 'black', edge: true }), '黑水的魚情境不對');
    ok(fk('hwx_flyfish', { kind: 'sea' }) && !fk('hwx_flyfish', { kind: 'sea', night: true }) && fk('hwx_squid', { kind: 'sea', night: true }), '海上的魚情境不對');
    ok(FISH_WATER.qigong === 'sea' && FISH_WATER.sanshen === 'sea' && FISH.every(id => FISH_SELL.has(id)), '海水或魚攤收購沒設');
    // 剝：三種獸有自己的肉
    for (const [m, id] of [['qg_bing', 'hwx_bfmeat'], ['ss3_crab', 'hwx_crab'], ['ss3_turtle', 'hwx_turtle']]) {
      const got = {}; beastLoot(FOE[m], (k, n) => { got[k] = (got[k] || 0) + n; }); ok(got[id] > 0 && !got.meat, m + ' 剝不到' + id + ' ' + JSON.stringify(got));
    }
    // 生吃鼓氣魚一定鬧肚子
    addItem('hwx_puffer', 1); sickRaw(P.inv.findIndex(x => x && x.id === 'hwx_puffer')); ok(sickHas('fuji'), '生吃鼓氣魚沒鬧肚子'); P.sick.cur = {};
    // 採：四種採集點擺在圖上、採得到
    const peace = () => { for (const e of S.ents) if (e.k === 'mon') e.dead = 1; };
    for (const [m, o, id] of [['heishui', O.HWX_GN_CALTROP, 'hwx_caltrop'], ['qigong', O.HWX_GN_KELP, 'hwx_kelp'], ['qigong', O.HWX_GN_ORANGE, 'hwx_orange'], ['sanshen', O.HWX_GN_BITTER, 'hwx_bitter']]) {
      gotoMap(m, 50, 40); S.t = Math.floor(S.t / 1440) * 1440 + 600; if (o === O.HWX_GN_ORANGE) while (SHL_TIME.seasonOf(S.t) === 0) S.t += 1440 * 10;
      peace(); const ks = Object.keys(NODE_AT).filter(k => NODE_AT[k].o === o).map(Number); out[id] = ks.length;
      const k = ks.find(k => nodeShown(k) && !nodePicked(k)); ok(ks.length >= 2 && k !== undefined, m + ' 沒擺' + id + '的採集點 ' + ks.length);
      if (k !== undefined) { const c0 = countItem(id); P.x = k % MW; P.y = ((k / MW) | 0) + 1; doGather(k); ok(countItem(id) > c0, id + ' 採不到'); }
    }
    // 店
    ok(S.shops.qg_food.some(s => s.id === 'hwx_flyfish') && S.shops.qg_food.some(s => s.id === 'r_hwx_roast'), '奇肱食肆沒賣飛魚、烤海味');
    ok(MAPS.heishui.spec.includes('hwx_eel') && MAPS.sanshen.spec.includes('hwx_turtle'), '特產沒列');
    // 客店借灶：白嫂
    gotoMap('sanshen', 50, 40); peace(); S.t = Math.floor(S.t / 1440) * 1440 + 1440 + 660;
    const bai = S.ents.find(e => e.def === 'ss3_inn'); bai.st = 'n'; P.x = bai.x; P.y = bai.y + 1;
    ok(talkOpts(bai, 0).some(o => o.act === 'hwx_cook'), '白嫂沒有借灶');
    interactPanel(bai); headDo('hwx_cook'); ok(PANEL && PANEL.c && PANEL.c.place === 'hwx_k', '借灶沒打開灶的面板');
    let c = craftNew('peng', 'hwx_k'), st = craftStation(c); out.st = [st.name, st.why, st.methods];
    ok(!st.why && st.name.includes('白嫂') && !st.methods.includes('yan'), '白嫂的灶不對 ' + JSON.stringify(out.st));
    const tc = craftTeachable(c).map(x => x.id); ok(tc.includes('r_hwx_glj') && !tc.includes('r_hwx_puffpot'), '白嫂教的不對 ' + tc);
    ok(!craftTeachable(craftNew('peng', 'hy_inn')).some(x => /^r_hwx_/.test(x.id)), '別處客棧也教海外的菜');
    P.gold = 100; craftLearn(c, 'r_hwx_glj'); ok(learned().includes('r_hwx_glj'), '學不會龜苓膏');
    addItem('hwx_turtle', 1); addItem('hwx_bitter', 2); c.input = { hwx_turtle: 1, hwx_bitter: 2 }; c.lead = 'none'; c.method = 'zhu';
    let pl = craftPlan(c); ok(pl.out === 'r_hwx_glj' && !pl.why.length, '龜苓膏做不出來 ' + pl.out + ' ' + pl.why);
    const r0 = Math.random; Math.random = () => 0.99; try { craftMake(c); } finally { Math.random = r0; }
    ok(countItem('r_hwx_glj') >= 1, '龜苓膏沒做出來');
    P.poison = 3; useItem(P.inv.findIndex(x => x && x.id === 'r_hwx_glj')); ok(P.poison === 0, '龜苓膏不解毒');
    P.x = bai.x + 9; ok(craftStation(c).why.includes('白嫂'), '白嫂不在也借得到');
    closePanel();
    // 單錦雲教鼓氣魚鍋
    gotoMap('heishui', 50, 40); peace(); S.t = Math.floor(S.t / 1440) * 1440 + 1440 + 660;
    const dan = S.ents.find(e => e.def === 'hs2_inn'); dan.st = 'n'; P.x = dan.x; P.y = dan.y + 1; interactPanel(dan); headDo('hwx_cook');
    c = craftNew('peng', 'hwx_k'); ok(craftTeachable(c).some(x => x.id === 'r_hwx_puffpot'), '單錦雲不教鼓氣魚鍋'); craftLearn(c, 'r_hwx_puffpot');
    addItem('hwx_eel', 1); addItem('hwx_kelp', 1); c.input = { hwx_eel: 1, hwx_kelp: 1 }; c.lead = 'none'; c.method = 'zhu';
    pl = craftPlan(c); ok(pl.out === 'r_hwx_puffpot', '鱔加海藻沒燉成鼓氣魚鍋 ' + pl.out); closePanel();
    // 有人提到
    const said = (w) => Object.keys(DEF).some(id => /^(hs2_|qg_|ss3_|hst_)/.test(id) && (DEF[id].lines || []).concat(DEF[id].warm || [], ...Object.values(LN_NP[id] || {})).some(s => s.includes(w)));
    for (const w of ['鱔', '鼓氣魚', '飛魚', '烏賊', '並封', '蟹', '龜', '菱角', '海藻', '酸橘', '苦浴草', '龜苓膏']) ok(said(w), '沒人提到' + w);
    return { fail, out };
  });
  console.log(JSON.stringify(r.out)); const bad = r.fail.concat(errs);
  if (bad.length) { console.log('FAIL\n' + bad.join('\n')); process.exitCode = 1; } else console.log('PASS hwx_food');
  await b.close();
})();
