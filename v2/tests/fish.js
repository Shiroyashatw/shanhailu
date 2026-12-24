// V2-QB 釣魚：魚影擺得出來、站得到、每天換、讀檔一致；下竿、咬鉤、拉竿三種結果；條件表；熟練；賣魚與魚販的單。用法：node v2/tests/fish.js
const { chromium } = require('playwright');
const path = require('path');
const SHOTS = path.resolve(__dirname, '../../shots');
(async () => {
  const b = await chromium.launch(), errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForTimeout(500);
  const ev = (f, a) => p.evaluate(f, a);
  const out = {};

  // 1. 魚影：六張有水的圖各 2–5 處，在水上、旁邊站得到人；隔天換；讀檔後一樣
  out.spots = await ev(() => {
    newGame(); closePanel(); S.t = 10 * 1440 + 600; const r = {}, f = [];
    for (const m of Object.keys(FISH_WATER)) {
      if (mapId() !== m) gotoMap(m, 50, 40);
      const L = fishSpots(); r[m] = L.length;
      if (L.length < 2 || L.length > 5) f.push(m + ' 魚影數 ' + L.length);
      for (const s of L) {
        if (!fishWaterAt(s.x, s.y)) f.push(m + ' 魚影不在水上');
        if (!DIRS.some(([dx, dy]) => passable(s.x + dx, s.y + dy) && !fishWaterAt(s.x + dx, s.y + dy))) f.push(m + ' 魚影旁站不了人');
        if (s.n < 3 || s.n > 5) f.push(m + ' 一處尾數 ' + s.n);
      }
      const a = JSON.stringify(L.map(s => s.k)); S.t += 1440; const b2 = JSON.stringify(fishSpots().map(s => s.k)); S.t -= 1440;
      r[m + '換'] = a !== b2;
      const o = serialize(); loadState(o); FS_C = null;
      if (JSON.stringify(fishSpots().map(s => s.k)) !== a) f.push(m + ' 讀檔後魚影不一樣');
    }
    r.fail = f; return r;
  });
  ok(!out.spots.fail.length, out.spots.fail.join('；'));
  ok(Object.keys(out.spots).filter(k => k.endsWith('換') && out.spots[k]).length >= 4, '魚影隔天幾乎沒換：' + JSON.stringify(out.spots));

  // 共用：回灰窯原、站到一處魚影旁邊、面朝它
  await ev(() => {
    window.goSpot = () => {
      if (mapId() !== 'wild') gotoMap('wild', 50, 40);
      S.ents = S.ents.filter(e => e.k !== 'mon'); FS_C = null;
      const s = fishSpotsLive()[0], d = DIRS.find(([dx, dy]) => passable(s.x + dx, s.y + dy) && !fishWaterAt(s.x + dx, s.y + dy));
      P.x = s.x + d[0]; P.y = s.y + d[1]; return [s, [-d[0], -d[1]]];
    };
  });

  // 2. 下竿：小魚直接上來、沒咬鉤、沒釣竿、大風
  out.cast = await ev(() => {
    newGame(); closePanel(); S.t = 10 * 1440 + 600; const f = [], r = {};
    const [s, d] = goSpot();
    let m0 = S.t; const ft0 = P.fat;
    tryMove(d[0], d[1]); r.noRod = lastLog(); if (!/釣竿/.test(r.noRod) || S.t !== m0) f.push('沒釣竿沒說要買：' + r.noRod);
    addItem('rod_bamboo', 1); addItem('worm', 3);
    window.FISH_FORCE = { bite: 1, id: 'river_fish' };
    m0 = S.t; tryMove(d[0], d[1]);
    r.mins = S.t - m0; r.fat = +(P.fat - ft0).toFixed(2);
    if (countItem('river_fish') !== 1 || countItem('worm') !== 2) f.push('釣上來的魚或餌不對');
    if (r.mins < 10 || r.mins > 40) f.push('等魚分鐘不對 ' + r.mins);
    if (fishLeft(s) !== s.n - 1) f.push('魚影沒少一尾');
    if (!(P.prof.diao.xp > 0 || P.prof.diao.lv > 0)) f.push('沒長熟練');
    window.FISH_FORCE = { bite: 0 }; tryMove(d[0], d[1]); r.miss = lastLog();
    if (countItem('river_fish') !== 1 || countItem('worm') !== 2 || !/浮漂/.test(r.miss)) f.push('沒咬鉤還是有魚或少了餌');
    window.FISH_FORCE = { bite: 1, id: 'fish_weed' }; tryMove(d[0], d[1]); if (!countItem('fish_weed')) f.push('雜物沒上來');
    window.FISH_FORCE = { bite: 1, id: 'wood' }; tryMove(d[0], d[1]); if (!countItem('wood')) f.push('沉木沒當柴');
    // 釣到釣完：水紋散
    window.FISH_FORCE = { bite: 1, id: 'fish_small' }; for (let i = 0; i < 6; i++) tryMove(d[0], d[1]);
    if (fishSpotsLive().some(q => q.k === s.k)) f.push('釣完了魚影沒散');
    if (!S.log.some(l => /水紋散了.*(往.+約 \d+ 格還有一處魚影|都釣完了)/.test(l.t))) f.push('魚影散了沒說下一處在哪');   // 7H
    // 7H：說明頁「各地的魚」從條件推出來的時候
    const W = [fishWhen(FISH_KINDS.fish_carp, 'river'), fishWhen(FISH_KINDS.fish_eel, 'swamp'), fishWhen(FISH_KINDS.fish_silver, 'cold'), fishWhen(FISH_KINDS.river_fish, 'swamp'), fishWhen(FISH_KINDS.river_fish, 'river')];
    if (W.join('|') !== '清晨黃昏|夜裡或雨天|秋冬天||') f.push('各地的魚條件推錯 ' + W.join('|'));
    if (!fishWhereRows().some(([m, t]) => /灰窯原/.test(m) && /肥鯉（清晨黃昏）/.test(t))) f.push('說明頁沒列灰窯原的魚');
    // F 鍵碰得到水面
    if (!touchable(d)) f.push('F 碰不到水面');
    // 大風
    window.WX_FORCE = { wind: 2 }; r.wind = fishWhy(); window.WX_FORCE = null; if (!/風/.test(r.wind)) f.push('大風還能釣');
    window.FISH_FORCE = null; r.fail = f; return r;
  });
  ok(!out.cast.fail.length, out.cast.fail.join('；'));

  // 3. 拉竿：上鉤（鍵盤 1）、斷線、脫鉤
  const fight = async (acts, picks, key) => {
    await ev((acts) => { newGame(); closePanel(); S.t = 10 * 1440 + 600; const [, d] = goSpot(); addItem('rod_bamboo', 1); addItem('worm', 2); window.FISH_FORCE = { bite: 1, id: 'fish_carp', acts }; tryMove(d[0], d[1]); }, acts);
    for (const c of picks) { if (key) await p.keyboard.press('Digit' + ({ reel: 1, hold: 2, give: 3 }[c])); else await p.click(`#panel [data-act="${c}"]`); }
    return ev(() => { const F = PANEL && PANEL.F, r = { end: F && F.end, carp: countItem('fish_carp'), worm: countItem('worm'), locked: !!(PANEL && PANEL.locked) }; window.FISH_FORCE = null; return r; });
  };
  out.land = await fight(['rest', 'rest', 'rest', 'rest'], ['reel', 'reel'], 1);
  ok(out.land.end === 'land' && out.land.carp === 1 && !out.land.locked, '拉竿上鉤不對：' + JSON.stringify(out.land));
  await p.screenshot({ path: SHOTS + '/fish_fight_end.png' });
  await p.click('#panel [data-act="done"]');
  out.snap = await fight(['dash', 'dash', 'dash', 'dash'], ['reel', 'reel']);
  ok(out.snap.end === 'snap' && out.snap.carp === 0 && out.snap.worm === 1, '斷線不對：' + JSON.stringify(out.snap));
  await p.click('#panel [data-act="done"]');
  out.lost = await fight(['fight', 'fight', 'fight', 'fight'], ['hold', 'hold', 'hold', 'hold']);
  ok(out.lost.end === 'lost' && out.lost.carp === 0, '脫鉤不對：' + JSON.stringify(out.lost));
  await p.click('#panel [data-act="done"]');
  // 拉竿進行中的面板（截圖）：沒熟練不寫下一步；熟練 25 寫明
  out.omen = await ev(() => { newGame(); closePanel(); const [, d] = goSpot(); addItem('rod_good', 1); window.FISH_FORCE = { bite: 1, id: 'fish_carp', acts: ['fight', 'dash', 'rest', 'rest'] }; tryMove(d[0], d[1]);
    const a = panelEl.textContent; P.prof.diao.lv = 25; renderPanel(); const b2 = panelEl.textContent; return { no: /下一回合/.test(a), yes: /下一回合：猛衝/.test(b2), lim: PANEL.F.lim, btn: panelEl.querySelectorAll('.fbtns .opt').length }; });
  ok(!out.omen.no && out.omen.yes && out.omen.lim === 4 && out.omen.btn === 3, '拉竿面板不對：' + JSON.stringify(out.omen));
  await p.waitForTimeout(150); await p.screenshot({ path: SHOTS + '/fish_fight.png' });
  await ev(() => { PANEL.locked = 0; closePanel(); window.FISH_FORCE = null; });

  // 4. 條件表與時辰天候
  out.cond = await ev(() => {
    newGame(); closePanel(); const f = [], r = {}, at = (se, h) => { S.t = (se * SHL_DATA.TIME.SEASON_DAYS + 5) * 1440 + h * 60; };
    const can = (id, sp) => { const c = fishCtx(sp); return !FISH_KINDS[id].ok || FISH_KINDS[id].ok(c); }, spot = { big: 0 };
    at(1, 6); r.carpDawn = can('fish_carp', spot); at(1, 10); r.carpDay = can('fish_carp', spot);
    gotoMap('zhangze', 50, 40); at(1, 23); r.eelNight = can('fish_eel', spot); at(1, 10); r.eelDay = can('fish_eel', spot) === SHL_DATA.WX.RAIN_KINDS.includes(SHL_TIME.weatherHere(S.t)); r.carpSwamp = can('fish_carp', spot) || can('river_fish', spot);
    gotoMap('xibei', 50, 40); at(2, 10); r.silverAutumn = can('fish_silver', spot); at(1, 10); r.silverSummer = can('fish_silver', spot);
    gotoMap('wild', 50, 40); window.FISH_FORCE = { red: 1 }; r.red0 = can('fish_red', spot); P.prof.diao.lv = 75; r.red75 = can('fish_red', spot); r.redBare = can('fish_red', null);
    fishS().red = fishCtx(spot).sk; r.redTwice = can('fish_red', spot); window.FISH_FORCE = null;
    // 沒魚影只出小雜魚和雜物
    const bare = new Set(); for (let i = 0; i < 300; i++) bare.add(fishPick(null, 'worm')); r.bare = [...bare];
    // 咬鉤率：清晨 ×1.5、正午 ×0.7、冬天 ×0.6、沒餌 ×0.7（看空水，不會碰到上限）
    window.WX_FORCE = { kind: 'clear' }; const bp = (se, h, bait) => { at(se, h); return fishBiteP(null, bait); };
    const base = bp(1, 10, 'worm'); r.base = base;
    r.edge = +(bp(1, 6, 'worm') / base).toFixed(2); r.noon = +(bp(1, 12, 'worm') / base).toFixed(2); r.winter = +(bp(3, 10, 'worm') / bp(1, 10, 'worm')).toFixed(2); r.noBait = +(bp(1, 10, null) / base).toFixed(2);
    r.waitHi = fishWait(0.9); r.waitLo = fishWait(0.2); window.WX_FORCE = null;
    return r;
  });
  const C = out.cond;
  ok(C.carpDawn && !C.carpDay && C.eelNight && C.eelDay && !C.carpSwamp && C.silverAutumn && !C.silverSummer, '條件表不對：' + JSON.stringify(C));
  ok(!C.red0 && C.red75 && !C.redBare && !C.redTwice, '赤鱗條件不對：' + JSON.stringify(C));
  ok(C.bare.every(id => ['fish_small', 'fish_weed', 'old_boot', 'wood', 'rust_box'].includes(id)), '沒魚影出了別的：' + C.bare);
  ok(C.edge === 1.5 && C.noon === 0.7 && C.noBait === 0.7 && Math.abs(C.winter - 0.6) < 0.01 && Math.abs(C.base - 0.3) < 0.01, '咬鉤率倍率不對：' + JSON.stringify(C));
  ok(C.waitHi < C.waitLo, '咬鉤率高等得反而久');

  // 5. 熟練：新角色有、舊存檔補上、角色面板看得到；熟練 50 一竿兩尾
  out.prof = await ev(() => {
    newGame(); closePanel(); const r = {};
    r.fresh = !!P.prof.diao; const o = JSON.parse(serialize()); delete o.player.prof.diao; loadState(o); r.old = !!P.prof.diao;
    gainProf('diao', 3); charPanel(); PANEL.tab = 'ye'; renderPanel(); r.panel = /釣魚/.test(panelEl.textContent); closePanel();
    P.prof.diao.lv = 50; const [, d] = goSpot(); addItem('rod_bamboo', 1); window.FISH_FORCE = { bite: 1, id: 'fish_small' };
    for (let i = 0; i < 3; i++) tryMove(d[0], d[1]); r.n = countItem('fish_small'); window.FISH_FORCE = null; return r;
  });
  ok(out.prof.fresh && out.prof.old && out.prof.panel, '熟練沒補上或面板看不到：' + JSON.stringify(out.prof));
  ok(out.prof.n >= 3, '小魚數不對');

  // 6. 買賣：蚯蚓一兩三條、竿有賣、賣魚每家每天有上限、魚販的單；接線：味性、生吃
  out.trade = await ev(() => {
    newGame(); closePanel(); S.t = 10 * 1440 + 600; const r = {}, e = S.ents.find(x => x.def === 'np_qian'); P.gold = 200;
    const wi = S.shops.hy_market.findIndex(s => s.id === 'worm'); buy(e, wi, 1); r.worm = countItem('worm');
    r.rod = S.shops.hy_market.some(s => s.id === 'rod_bamboo') && SHOPS.dy_market.stock.some(s => s[0] === 'rod_good') && SHOPS.zy_fish.stock.some(s => s[0] === 'xt_rod');   // 8T：三級竿都買得到
    addItem('fish_small', 50); const g0 = P.gold; sell(e, P.inv.findIndex(i => i.id === 'fish_small'), 50); r.got = P.gold - g0; r.left = countItem('fish_small');
    r.again = sell(e, P.inv.findIndex(i => i.id === 'fish_small'), 5); S.t += 1440; const g1 = P.gold; sell(e, P.inv.findIndex(i => i.id === 'fish_small'), 1); r.nextDay = P.gold - g1;
    addItem('worm', 1); r.wormSell = sellPrice(e, P.inv.find(i => i.id === 'worm'));
    const fe = S.ents.find(x => x.def === 'stall_fish'); r.fishShop = DEF[fe.def].shop; addItem('fish_carp', 1); r.fishBuy = sellPrice(fe, P.inv.find(i => i.id === 'fish_carp'));
    const q = fishOrder(); addItem(q.id, q.n); const g2 = P.gold; fishOrderGive(fe); r.ord = P.gold - g2 === q.pay && fishOrder() === null;
    r.opt = talkOpts(fe, 0).some(o => o.act === 'fish_ord') === false;
    r.mats = !!CK.peng.mats.fish_carp && CK.peng.mats.fish_red.length === 2 && !!SICK_RAW.fish_eel && FEEL_RAW.includes('fish_silver');
    addItem('meat', 1); r.bait = fishCutBait() && countItem('bait_meat') === 4;
    addItem('sinew', 1); addItem('wood', 1); const rods = countItem('rod_bamboo'); r.make = fishMakeRod() && countItem('rod_bamboo') === rods + 1;
    addItem('rust_box', 1); const g3 = P.gold, n3 = P.inv.length; useItem(P.inv.findIndex(i => i.id === 'rust_box')); r.box = !countItem('rust_box') && (P.gold > g3 || P.inv.length >= n3);
    r.help = helpPages().some(pg => pg[0] === '釣魚') && !!HELP_LEAD['釣魚'] && helpCatOf('釣魚') === 1;
    r.wormFn = typeof fishWormChance() === 'number';
    return r;
  });
  const T = out.trade;
  ok(T.worm === 3 && T.rod, '蚯蚓或釣竿買不到：' + JSON.stringify(T));
  ok(T.got > 0 && T.got <= 30 && T.left > 0 && T.again && T.nextDay > 0, '賣魚上限不對：' + JSON.stringify(T));
  ok(T.wormSell === 0 && T.fishShop === 'hy_fish' && T.fishBuy > 0 && T.ord && T.opt, '魚販或餌的收購不對：' + JSON.stringify(T));
  ok(T.mats && T.bait && T.make && T.box && T.help && T.wormFn, '接線不對：' + JSON.stringify(T));

  // 7. 截圖：魚影特寫、下竿跑條、圖示
  await ev(() => { newGame(); closePanel(); S.t = 10 * 1440 + 600; const [s] = goSpot(); P.prof.diao.lv = 25; userZoom = 2; resize(); });
  await p.waitForTimeout(400); await p.screenshot({ path: SHOTS + '/fish_spot.png', clip: { x: 340, y: 160, width: 600, height: 480 } });
  await ev(() => { window.ACT_FAST = false; addItem('rod_bamboo', 1); const [, d] = goSpot(); tryMove(d[0], d[1]); });
  await p.waitForTimeout(450); await p.screenshot({ path: SHOTS + '/fish_cast.png', clip: { x: 340, y: 160, width: 600, height: 480 } });
  await ev(() => { if (ACT) actCancel(); window.ACT_FAST = true; userZoom = 0; resize();
    for (const id of ['rod_bamboo', 'rod_good', 'worm', 'bait_meat', 'fish_small', 'river_fish', 'fish_carp', 'fish_eel', 'fish_silver', 'fish_red', 'fish_weed', 'old_boot', 'rust_box']) addItem(id, 1); invPanel(); });
  await p.waitForTimeout(200); await p.screenshot({ path: SHOTS + '/fish_icons.png' });
  await ev(() => { closePanel(); helpPanel(); PANEL.pg = helpPages().findIndex(pg => pg[0] === '釣魚'); renderPanel(); });
  out.helpScroll = await ev(() => { const b2 = panelEl.querySelector('.body'); return b2.scrollHeight - b2.clientHeight; });
  ok(out.helpScroll <= 1, '釣魚說明頁要捲');
  await p.screenshot({ path: SHOTS + '/fish_help.png' });

  console.log(JSON.stringify(out));
  console.log('ERRS', JSON.stringify(errs.slice(0, 8)));
  console.log(fail.length ? 'FAIL\n' + fail.join('\n') : 'fish ok');
  await b.close(); process.exit(fail.length || errs.length ? 1 : 0);
})();
