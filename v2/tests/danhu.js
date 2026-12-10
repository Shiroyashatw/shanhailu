// V2-RA 單狐與冰牆：鎮西北郊北口關繳過關錢往北（約十個時辰）、圖上的人與敵人、地點名、冷（衣帽靴禦寒、燒酒、火炕）、
// 冰洞（鑿、釣、一洞一天四尾、官漁場要漁牌、冰部漁場要交情）、薄冰（第一次只響、之後裂開掉進冰水）、漁場之爭兩邊的事、
// 冰部換貨、醃場幫工與自己醃凍魚、北山不下雨、大地圖與說明頁、存讀檔
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const at = (hour, wx) => { P.sat = 100; P.fat = 0; P.hp = maxHp(); S.t = Math.floor(S.t / 1440) * 1440 + hour * 60; SHL_TIME._force(wx ? { wx } : {}); };
    const go = (x, y) => { P.x = x; P.y = y; P._path = null; };
    const peace = () => { for (const e of S.ents) if (e.k === 'mon') e.dead = 1; };
    const npc = (id) => S.ents.find(e => e.def === id && !e.dead);
    P.fat = 0; P.sat = 100; P.thirst = 100; at(9, 'clear');

    // 1. 鎮西北郊北口關：出口開在 (56,0)、走得到；繳十兩過關、花十個時辰
    gotoMap('xibei', 56, 8);
    ok(OB[K(56, 0)] === O.EXIT && MAPS.xibei.exits.some(e => e.to === 'danhu' && e.hours === 10), '北口關沒有往單狐的出口');
    ok(findPath(null, 56, 8, 56, 1, 20000), '北口關走不到出口');
    ok(!/不通/.test(JSON.stringify(objHint(K(56, 4)) || {})), '北口關還說北邊不通');
    P.gold = 25; const t0 = S.t; ACT_AT = null; exitAsk(56, 0);
    const opt = HEAD && HEAD.opts && HEAD.opts[0]; ok(opt && /10 兩/.test(opt.label), '北口關沒問過關錢 ' + (opt && opt.label)); if (opt) opt.fn();
    out.trip = [mapId(), P.gold, Math.round((S.t - t0) / 60), P.x, P.y];
    ok(mapId() === 'danhu' && P.gold === 15 && S.t - t0 >= 600, '過關進單狐不對 ' + JSON.stringify(out.trip));
    P.gold = 5; gotoMap('xibei', 56, 8); exitAsk(56, 0); ok(!(HEAD && HEAD.opts && HEAD.opts.length), '銀子不夠也能過關'); closePanel();
    gotoMap('danhu', 56, 78); P.gold = 200; at(10, 'clear');

    // 2. 人、敵人、地點、物件
    const npcs = S.ents.filter(e => e.k === 'npc' && /^dh_/.test(e.def));
    out.npcs = npcs.length; ok(npcs.length >= 14 && npcs.every(e => eName(e)), '單狐的人不夠 ' + npcs.length);
    ok(LAIRS.some(l => l.m === 'dh_wolf') && LAIRS.some(l => l.m === 'dh_zhuhuai') && LAIRS.some(l => l.m === 'dh_frozen'), '窩不齊');
    for (const m of ['dh_wolf', 'dh_zhuhuai', 'dh_frozen']) { const e = spawnFoe(m, 70, 70); ok(e && e.hp > 0 && charSprite(FOE_SPR[m]), m + ' 生不出來或沒圖'); e.dead = 1; }
    out.region = [regionName(30, 60), regionName(58, 34), regionName(97, 26), regionName(40, 10), regionName(95, 66), regionName(56, 74), regionName(28, 54)];
    ok(out.region.join() === '單狐與冰牆・單狐,單狐與冰牆・冰湖漁場,單狐與冰牆・冰部營帳,單狐與冰牆・冰牆下,單狐與冰牆・邊春村,單狐與冰牆・南口雪道,單狐客店', '地點名不對 ' + out.region);
    ok(!passable(56, 3) && !passable(30, 4) && OB[K(18, 4)] === O.DH_WGATE && !passable(18, 4), '冰牆或西關走得過去');
    ok(MAPS.danhu.region === 'beishan' && MAPS.danhu.spec.length >= 5 && MAPS.danhu.cold > 0, 'MAPS.danhu 欄位不齊');
    for (const id of Object.keys(DH_ITEMS)) ok(ITEMS[id] && ITEMS[id].ic && ICON_FIX[id], id + ' 沒有圖示');

    // 3. 冷：湖上比鎮上冷；皮貨鋪三件穿齊禦寒 4；燒酒 +2；客店火炕回暖快
    peace(); go(58, 38); const lake0 = coldRate(); go(30, 60); const town0 = coldRate();
    ok(lake0 - town0 === 3, '湖上與鎮上冷得不一樣 ' + [lake0, town0]);
    const fur = npc('dh_furrier'); go(15, 55);
    for (const id of ['dh_hat', 'dh_coat', 'dh_boots']) { const i = S.shops.dh_furs.findIndex(s => s.id === id); ok(i >= 0 && buy(fur, i, 1) === '', '皮貨鋪買不到 ' + id); useItem(P.inv.findIndex(x => x.id === id)); }
    ok(P.eq.head === 'dh_hat' && P.eq.chest === 'dh_coat' && P.eq.boots === 'dh_boots', '衣帽靴穿不上 ' + JSON.stringify(P.eq));
    go(58, 38); const lake1 = coldRate(); out.cold = [lake0, lake1, warmPts()];
    ok(lake0 - lake1 >= 4 || lake1 === -2, '衣帽靴沒擋寒 ' + out.cold);
    addItem('dh_jiu', 1); P.cold = 50; const w0 = warmPts(); useItem(P.inv.findIndex(x => x.id === 'dh_jiu'));
    ok(warmPts() === w0 + 2 && P.cold < 50, '燒酒沒暖身 ' + [w0, warmPts(), P.cold]);
    go(25, 52); const kang = coldRate(); go(31, 56); const inroom = coldRate(); out.kang = [kang, inroom];
    ok(kang <= -12 && kang < inroom, '火炕沒比較暖 ' + out.kang);

    // 4. 冰洞：公洞要先鑿（要工具），釣起來；一天四尾
    at(10, 'clear'); peace(); go(36, 41); const hk = K(36, 40);
    ok(OB[hk] === O.DH_HOLE && !dhHoleOpen(hk), '公洞不在或沒凍上');
    ODEF[O.DH_HOLE].use(36, 40, hk); ok(!dhHoleOpen(hk), '沒工具也鑿得開');
    addItem('dh_pick', 1); ODEF[O.DH_HOLE].use(36, 40, hk); ok(dhHoleOpen(hk) && OVAR[hk] === 1, '有冰鑹鑿不開');
    if (!countItem('rod_bamboo')) addItem('rod_bamboo', 1);
    window.FISH_FORCE = { bite: 1, id: 'dh_zun' }; const z0 = countItem('dh_zun');
    for (let i = 0; i < 6; i++) ODEF[O.DH_HOLE].use(36, 40, hk);
    out.fish = countItem('dh_zun') - z0; ok(out.fish === 4, '一個冰洞一天不是四尾 ' + out.fish);
    window.FISH_FORCE = null;
    S.t += 1440; MAPS.danhu.tick(); ok(!dhHoleOpen(hk) && OVAR[hk] === 0, '隔天冰洞沒凍上'); at(10, 'clear');
    // 官漁場：玄武兵醒著要漁牌；冰部漁場要交情
    const xk = K(52, 42), sold = npc('dh_xwsold'); sold.x = 52; sold.y = 44; sold.st = 'n'; go(52, 43);
    ok(dhPermitWhy('xw') && objHint(xk).off, '官漁場沒漁牌也能釣');
    const chief = npc('dh_xwchief'), g0 = P.gold; dhBuyTag(); ok(countItem('dh_tag') === 1 && P.gold === g0 - 15, '漁牌買不到');
    ok(!dhPermitWhy('xw'), '有漁牌還不能釣官洞');
    ok(dhPermitWhy('bb'), '沒交情也能釣冰部的洞');

    // 5. 薄冰：第一次只響，之後裂開（寒意 +40、人回到冰面上、裂口過不去）
    let thin = null;
    for (let y = 22; y < 47 && !thin; y++) for (let x = 27; x < 90; x++) { const k = K(x, y); if (GR[k] !== G.DH_THIN) continue; for (const [dx, dy] of DIRS) { const a = K(x - dx, y - dy); if (GR[a] === G.DH_ICE && !OB[a] && !OB[k]) { thin = [x, y, dx, dy]; break; } } if (thin) break; }
    ok(thin, '湖上沒有薄冰');
    if (thin) {
      const [x, y, dx, dy] = thin; window.DH_FORCE = { crack: 1 }; peace();
      for (const e of S.ents) if (e.k === 'npc' && mdist(e, { x, y }) < 3) { e.x = 30; e.y = 60; }
      go(x - dx, y - dy); P.cold = 0; tryMove(dx, dy, false);
      ok(P.x === x && P.y === y && P.cold < 10 && S.dh.thinTip === 1, '第一次踩薄冰就裂了');
      go(x - dx, y - dy); tryMove(dx, dy, false); out.fall = [P.x, P.y, P.cold];
      ok(P.cold >= 35 && GR[K(P.x, P.y)] !== G.DH_THIN && dhBrkList().includes(K(x, y)) && !passable(x, y), '薄冰沒裂開 ' + JSON.stringify(out.fall));
      window.DH_FORCE = null; P.cold = 0;
    }
    // 薄冰的機率約五成
    let cr = 0; const fall0 = dhFall; dhFall = () => cr++; P.x = thin[0]; P.y = thin[1]; for (let i = 0; i < 400; i++) dhStep(); dhFall = fall0;
    out.crack = cr; ok(cr > 140 && cr < 260, '薄冰裂開的機率不對 ' + cr); S.dh.brk = []; P.cold = 0;

    ok(!S.over, '測到一半人死了 ' + JSON.stringify(S.over));
    // 6. 漁場之爭：巡冰洞（玄武 +2、冰部 −2）；要回漁具（守兵醒著拿不走；冰部 +3、玄武 −2、漁牌加倍）
    at(10, 'clear'); peace();
    dhQ1(); ok(OB[K(...DH_POACH_AT)] === O.DH_POACHER, '偷釣的人沒出現');
    go(70, 40); ACT_AT = null; ODEF[O.DH_POACHER].use(); HEAD.opts[0].fn(); closePanel();
    ok(S.dh.q1.chased && !OB[K(...DH_POACH_AT)] && S.dh.bb === -2, '趕不走偷釣的');
    const g1 = P.gold; dhQ1(); ok(S.dh.q1.st === 'done' && P.gold === g1 + 10 && S.dh.xw === 2, '巡冰洞沒報酬');
    dhQ2(); go(70, 50); sold.x = 70; sold.y = 51; sold.st = 'n'; ODEF[O.DH_SEIZE].use(70, 49, K(70, 49));
    ok(!S.dh.q2.got, '守兵醒著也拿得走漁具');
    for (const e of S.ents) if (e.k === 'npc' && DEF[e.def] && DEF[e.def].dhSide === 'xw') e.st = 's';
    peace(); ODEF[O.DH_SEIZE].use(70, 49, K(70, 49)); ok(S.dh.q2.got && OVAR[K(70, 49)] === 1, '守兵睡了也拿不到漁具 ' + lastLog() + JSON.stringify(S.over || S.arrest || ''));
    for (const e of S.ents) if (e.k === 'npc' && e.st === 's') e.st = 'n';
    dhQ2(); ok(S.dh.q2.st === 'done' && countItem('dh_bone') >= 1 && S.dh.bb === 1, '交還漁具沒報酬 ' + S.dh.bb);
    dhStand('xw', -4, ''); ok(dhTagPrice() === 30, '得罪玄武漁牌沒漲價');

    // 7. 冰部換貨：不收銀子；換三次加交情，交情 2 能釣冰部的洞
    addItem('dh_zun', 6); addItem('ration', 2); const bb0 = S.dh.bb;
    ok(dhBarter(0) && dhBarter(2), '換不到貨');
    ok(S.dh.bb === bb0 + 2 && countItem('dh_huang') >= 1, '換貨沒加交情 ' + S.dh.bb);
    ok(!dhPermitWhy('bb'), '交情 2 還不能釣冰部的洞');

    // 8. 醃場：幫醃一缸（6 兩，一天一次）、自己醃凍魚
    at(9, 'clear'); const salter = npc('dh_salter'), g2 = P.gold; dhSaltWork(salter);
    ok(P.gold === g2 + 6, '幫醃一缸沒工錢'); dhSaltWork(salter); ok(P.gold === g2 + 6, '一天能幫醃兩缸');
    if (!countItem('salt')) addItem('salt', 1); const zz = countItem('dh_zun'), dy0 = countItem('dh_dongyu');
    dhPickle(salter); ok(countItem('dh_dongyu') === dy0 + 3 && countItem('dh_zun') === zz - 3, '醃不成凍魚');
    const fb = npc('dh_fishboss'); ok(sellPrice(fb, { id: 'dh_dongyu', n: 1 }) > 0 && sellPrice(fb, { id: 'dh_zun', n: 1 }) > 0, '凍魚行不收魚');

    // 9. 北山不下雨：雨變雪
    SHL_TIME._force({}); let rain = 0, snow = 0;
    for (let d = 1; d < 400; d++) { const w = SHL_TIME.weatherHere(d * 1440 + 600, 'danhu'); if (/rain|downpour/.test(w)) rain++; if (/snow|blizzard/.test(w)) snow++; }
    out.wx = [rain, snow]; ok(rain === 0 && snow > 100, '北山的天不對 ' + out.wx);

    // 10. 大地圖、說明頁、客店住一晚
    let big = ''; try { big = bigMapURL(); } catch (e) { fail.push('大地圖丟錯 ' + e.message); }
    ok(big && big.length > 1000, '大地圖畫不出來');
    const hp = helpPages(); ok(hp.some(x => x && x[0] === '單狐與冰牆') && HELP_CAT['單狐與冰牆'], '說明頁沒有單狐與冰牆');
    at(21, 'clear'); const inn = npc('dh_innwife'); go(28, 55); const g3 = P.gold, d3 = Math.floor(S.t / 1440);
    ok(fzLodge(inn) && P.gold < g3 && Math.floor(S.t / 1440) > d3, '客店住不了');

    // 11. 存檔
    at(12, 'clear'); peace(); go(36, 60); save();
    return { fail, out };
  });
  await p.reload(); await p.waitForTimeout(500);
  const r2 = await p.evaluate(() => { closePanel(); const okk = loadState(localStorage.getItem(SAVE_KEY)); return { okk, map: mapId(), at: [P.x, P.y], npcs: S.ents.filter(e => e.k === 'npc' && /^dh_/.test(e.def)).length, dh: S.dh, chest: P.eq.chest }; });
  if (!(r2.okk && r2.map === 'danhu' && r2.at[0] === 36 && r2.at[1] === 60 && r2.npcs >= 14 && r2.dh && r2.dh.q2 && r2.chest === 'dh_coat')) r.fail.push('讀檔後不在單狐 ' + JSON.stringify(r2));
  console.log(JSON.stringify(r.out));
  console.log('ERRS', JSON.stringify(errs.slice(0, 8)));
  const fail = r.fail.concat(errs);
  console.log(fail.length ? 'FAIL ' + JSON.stringify(fail, null, 1) : 'danhu ok');
  await b.close();
  process.exit(fail.length ? 1 : 0);
})();
