// 第 38 批 8F 東山與海內海外的五處宅子：鎮東城（大宅，城牆往東南推）、黑水渡、招搖鎮、奇肱國、三身國（中宅）。
// 每一處：外框在圖裡（鎮東城在城裡）、門口從圖的入口（鎮東城從城門）走得到、木牌撞得到、買得成、進得去、
// 兩樣當地家具擺得下而且作用真的有、存讀檔與換圖回來都還在、這張圖原本每棟房子的門還走得到（照 tests/home.js 第 10 段）。
// 用法：node v2/tests/home_dongshan.js
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch(), errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForTimeout(500);
  const ev = (f, a) => p.evaluate(f, a);

  // 每一處：從哪裡走（鎮東城的東門、其餘照圖的入口）、兩樣家具擺在哪（相對外框左上角）、站哪一格撞
  const SITES = {
    zd: { from: [79, 36], a: ['zd_shrine', 7, 1], b: ['zd_lamp', 3, 9] },
    hs: { a: ['hs_fish', 6, 1], b: ['hs_lamp', 8, 1] },
    zy: { a: ['zy_tree', 6, 1], b: ['zy_chart', 5, 4] },
    qg: { a: ['qg_clock', 6, 1], b: ['qg_lamp', 8, 1] },
    ss: { a: ['ss_mirror', 6, 1], b: ['ss_tub', 5, 4] }
  };
  for (const sid in SITES) {
    const C = SITES[sid];
    // 1. 圖、外框、門口與木牌走得到、撞木牌出小卡、買下、走進門
    let r = await ev(([sid, C]) => {
      newGame(); closePanel(); headClose(); const s = HOME_BY[sid], o = { place: s.place }, T = homeTier(s);
      const st = C.from || MAPS[s.map].entry; gotoMap(s.map, st[0], st[1]); S.t = 600; P.gold = 9000; UI.refresh();
      o.inMap = s.x > 0 && s.y > 0 && s.x + s.w < MW && s.y + s.h < MH;
      o.town = s.map !== 'zhendong' || homeCells(s).every(([x, y]) => inTown(x, y));
      const ds = homeDoors(s), fr = ds[ds.length - 1];
      o.shut = ds.every(d => OB[K(d.x, d.y)] === O.HM_SHUT); o.sign = OB[K(...s.sign)] === O.HM_SIGN;
      o.reachDoor = !!findPath(null, P.x, P.y, fr.x, fr.y + 1, MW * MH); o.reachSign = !!findPath(null, P.x, P.y, s.sign[0], s.sign[1] + 1, MW * MH);
      P.x = s.sign[0]; P.y = s.sign[1] + 1; P._path = null; tryMove(0, -1); o.head = HEAD && HEAD.title; headClose();
      o.price = homePrice(s).p; const g0 = P.gold; o.buy = homeBuy(sid); o.paid = g0 - P.gold; o.door = ds.every(d => OB[K(d.x, d.y)] === O.DOOR);
      P.x = fr.x; P.y = fr.y + 1; tryMove(0, -1); tryMove(0, -1); o.inside = !!homeHere() && homeHere().id === sid;
      o.style = OB[K(s.x, s.y)] === O.WALL_S && GR[K(s.x + 1, s.y + 1)] === HOME_STYLE[s.style].floor && !!homeStyleAt.call(null, s.x, s.y);
      o.shop = homeShop(s).filter(D => D.local).map(D => D.id).sort().join();
      return o;
    }, [sid, C]);
    const nm = `${sid}（${r.place}）`;
    ok(r.inMap && r.town, nm + '外框超出圖或不在城裡'); ok(r.shut && r.sign, nm + '沒蓋上去（門鎖、木牌）');
    ok(r.reachDoor && r.reachSign, nm + '門口或木牌從入口走不到');
    ok(new RegExp('待售的' + '(中宅|大宅)・' + r.place).test(r.head || ''), nm + '撞木牌沒出小卡：' + r.head);
    ok(r.buy === '' && r.paid === r.price && r.door, nm + '買不成或沒扣對錢：' + r.buy + ' ' + r.paid);
    ok(r.inside, nm + '買了走不進去'); ok(r.style, nm + '牆、地板不是自己的樣式');
    ok(r.shop === [C.a[0], C.b[0]].sort().join(), nm + '當地家具不對：' + r.shop);

    // 2. 兩樣當地家具擺得下、作用真的有
    r = await ev(([sid, C]) => {
      const s = HOME_BY[sid], o = {}, T = homeTier(s), d = homeDoors(s)[0], at = (q) => [s.x + q[1], s.y + q[2]];
      P.x = d.ix; P.y = d.iy; P.gold = 9000; S.t = Math.floor(S.t / 1440) * 1440 + 600;
      const [ax, ay] = at(C.a), [bx, by] = at(C.b), c0 = homeComfort(sid);
      o.pa = homePlace(sid, C.a[0], ax, ay, 0, 'buy'); o.pb = homePlace(sid, C.b[0], bx, by, 0, 'buy');
      o.comfort = homeComfort(sid) - c0 === HOME_FURN[C.a[0]].comfort + HOME_FURN[C.b[0]].comfort;
      o.obA = OB[K(ax, ay)] === HOME_FURN[C.a[0]].o; o.obB = OB[K(bx, by)] === HOME_FURN[C.b[0]].o;
      const stand = (x, y) => { P.x = x; P.y = y + 1; P._path = null; };
      const lt = (oo) => LIGHTS.some(L => L.o === oo);
      if (sid === 'zd') {
        stand(ax, ay); const v0 = OVAR[K(ax, ay)] || 0; interactObj(ax, ay); o.god = (OVAR[K(ax, ay)] || 0) === v0 + 1 && /卯位兔神|丑位牛神/.test(S.log.slice(-1)[0].t);
        o.hint = objHint(K(ax, ay)).st; o.lamp = lt(O.HM_ZD_LAMP); o.yard = homeCells(s, 'yard').some(([x, y]) => x === bx && y === by);
        o.fields = s.fields.length === 4 && s.fields.every(([x, y]) => { const q = fmAt(s.map, s.x + x, s.y + y); return q && q.own === 'home'; });   // 8B 合併後：買下來那四格就是自己的田
      }
      if (sid === 'hs') {
        stand(ax, ay); addItem('fish_small', 2); interactObj(ax, ay); o.panel = !!PANEL; closePanel();
        const r = dryAt('heishui', ax, ay); o.rack = !!r && r.own === 'home';
        dryHang(r, P.inv.find(i => i.id === 'fish_small'), false); drySync(); o.hung = r.slots.length === 1 && OB[K(ax, ay)] === O.HM_HS_FISH && OVAR[K(ax, ay)] === 1;
        const R0 = dryRnd; dryRnd = () => 0; dryNight(r, S.t); dryRnd = R0; o.safe = r.slots.length === 1;
        const i = homeRec(sid).f.findIndex(f => f[0] === 'hs_fish'); o.take = homeTake(sid, i);
        o.lamp = lt(O.HM_HS_LAMP); o.wild = dryS().racks.filter(q => q.own === 'wild').length === 0;
      }
      if (sid === 'zy') {
        stand(bx, by); interactObj(bx, by); o.map = !!PANEL && /天下圖/.test($('panel').textContent || '') ; closePanel();
        o.wide = OB[K(bx + 1, by)] === O.HM_PART; P.x = d.ix; P.y = d.iy; o.turn = homeTurn(sid, homeRec(sid).f.findIndex(f => f[0] === 'zy_chart'));
      }
      if (sid === 'qg') {
        stand(ax, ay); interactObj(ax, ay); o.clock = /自鳴鐘：現在是巳時（10:00）/.test(S.log.slice(-1)[0].t);
        P.x = d.ix; P.y = d.iy; const day0 = Math.floor(S.t / 1440) * 1440, n0 = S.log.length;
        S.t = day0 + 11 * 60 + 1; hdsChime(); hdsChime(); S.t = day0 + 12 * 60; hdsChime(); S.t = day0 + 17 * 60 + 2; tickPlayer({});
        o.chime = S.log.slice(n0).filter(l => /自鳴鐘噹噹/.test(l.t)).map(l => l.t).join('/');
        o.lampOn = lt(O.HM_QG_LAMP); stand(bx, by); interactObj(bx, by); o.lampOff = !lt(O.HM_QG_LAMP) && OVAR[K(bx, by)] === 1;
        interactObj(bx, by); o.lampBack = lt(O.HM_QG_LAMP) && OVAR[K(bx, by)] === 0; interactObj(bx, by);   // 關著存檔，看讀回來還是關著
      }
      if (sid === 'ss') {
        stand(ax, ay); interactObj(ax, ay); o.mirror = !!PANEL && /你的樣子/.test($('panel').textContent || ''); if (PANEL) PANEL.on.ok.call(PANEL); o.closed = !PANEL;
        P.fat = 70; P.cold = 30; const t0 = S.t; stand(bx, by); interactObj(bx, by); o.ask = S.t === t0 && P.fat === 70;
        interactObj(bx, by); o.soak = S.t - t0 === 60 && P.fat < 40 && P.cold === 0;
        P.fat = 70; interactObj(bx, by); interactObj(bx, by); o.once = P.fat === 70 && /今天已經泡過/.test(S.log.slice(-1)[0].t);
      }
      return o;
    }, [sid, C]);
    ok(r.pa === '' && r.pb === '', nm + '當地家具擺不下：' + r.pa + ' / ' + r.pb); ok(r.obA && r.obB && r.comfort, nm + '家具沒擺上或舒適分不對');
    if (sid === 'zd') { ok(r.god && /現在供/.test(r.hint), '十二神小龕撞了沒換一座：' + r.hint); ok(r.lamp && r.yard, '石燈沒光或不在院子裡'); ok(r.fields, '大宅院子的田格不對'); }
    if (sid === 'hs') { ok(r.panel && r.rack && r.hung, '魚架沒接上曬架（打開、掛上、圖換成有魚）'); ok(r.safe, '家裡的魚架夜裡被叼走'); ok(/還掛著東西/.test(r.take), '魚架有魚還收得起來：' + r.take); ok(r.lamp && r.wild, '黑水燈沒光，或魚架算成野外的曬架'); }
    if (sid === 'zy') { ok(r.map, '海圖桌沒打開天下圖'); ok(r.wide && r.turn === '', '海圖桌不是兩格或轉不了：' + r.turn); }
    if (sid === 'qg') { ok(r.clock, '自鳴鐘沒說幾時'); ok(/午時到了/.test(r.chime) && /酉時到了/.test(r.chime) && r.chime.split('/').length === 2, '自鳴鐘報時不對：' + r.chime);
      ok(r.lampOn && r.lampOff && r.lampBack, '機關燈開關不對：' + JSON.stringify(r)); }
    if (sid === 'ss') { ok(r.mirror && r.closed, '三面鏡沒打開換樣貌'); ok(r.ask && r.soak, '藥浴桶沒先問、或泡了沒效果：' + JSON.stringify(r)); ok(r.once, '藥浴桶一天泡得了兩次'); }

    // 3. 存讀檔、換圖回來：家具（含狀態）、地板、門都還在
    const snap = () => ev(([sid, C]) => { const s = HOME_BY[sid], R = homeRec(sid);
      return JSON.stringify({ f: R.f, ob: R.f.map(f => OB[K(s.x + f[1], s.y + f[2] + (f[0] === 'zy_chart' && f[3] ? 1 : 0))]), ov: R.f.map(f => OVAR[K(s.x + f[1], s.y + f[2])] || 0),
        door: homeDoors(s).map(d => OB[K(d.x, d.y)]), g: GR[K(s.x + 1, s.y + 1)], lt: LIGHTS.filter(L => L.hm === sid).length, bath: R.bath || 0, rack: (dryS().racks.find(q => q.own === 'home') || { slots: [] }).slots.length }); }, [sid, C]);
    const s0 = await snap();
    await ev(() => { loadState(serialize()); UI.refresh(); });
    const s1 = await snap(); ok(s0 === s1, nm + '存讀檔後宅子不一樣：' + s0 + ' ≠ ' + s1);
    await ev((sid) => { const m = HOME_BY[sid].map; gotoMap(m === 'xikou' ? 'wild' : 'xikou', ...(MAPS[m === 'xikou' ? 'wild' : 'xikou'].entry || [56, 43])); gotoMap(m, ...MAPS[m].entry); }, sid);
    const s2 = await snap(); ok(s0 === s2, nm + '換圖回來宅子不一樣：' + s0 + ' ≠ ' + s2);
    if (sid === 'qg') ok(JSON.parse(s0).lt === 0, '機關燈關著存檔，讀回來還亮著');

    // 4. 這張圖每棟房子的門、宅子的門口都從入口走得到（沒買時門鎖著，門口外那一格也要走得到）
    r = await ev(([sid, C]) => {
      newGame(); closePanel(); const s = HOME_BY[sid], m = s.map, st = C.from || MAPS[m].entry; gotoMap(m, st[0], st[1]); const bad = [];
      for (const bd of BLD) if (bldOn(bd, m)) for (const [x, y, d] of bd.doors) { if (d.inner || (bd.home && homeDoors(HOME_BY[bd.home]).length > 1 && y !== HOME_BY[bd.home].y + homeTier(HOME_BY[bd.home]).h - 1)) continue;   // 大宅沒買時院門鎖著，屋門只看院門
        const outs = DIRS.map(([dx, dy]) => [x + dx, y + dy]).filter(([a, c]) => inb(a, c) && ZN[K(a, c)] !== BIDX[bd.id] && passable(a, c));
        if (!outs.some(([a, c]) => findPath(null, st[0], st[1], a, c, MW * MH))) bad.push(bd.id + '@' + x + ',' + y); }
      return bad;
    }, [sid, C]);
    ok(!r.length, nm + '這些門走不到：' + r.join());
  }

  // 5. 鎮東城推出去的那一塊：城牆接得上、新街接回舊街、南門洞接矮石板橋、拱橋拆了、算在城裡
  let r = await ev(() => {
    newGame(); closePanel(); gotoMap('zhendong', 79, 36); const o = {}, W = (x, y) => OB[K(x, y)] === O.WALL_T;
    o.ext = JSON.stringify(MAPS.zhendong.town.ext[0]) === '[79,46,99,63]';   // 後面還有東市（mk_zhendong.js）
    o.wall = [[79, 46], [99, 46], [99, 63], [79, 63], [80, 57], [98, 50], [85, 62], [85, 47], [79, 55]].every(([x, y]) => W(x, y));
    o.open = [79, 80].every(x => [48, 51, 54].every(y => !OB[K(x, y)] && GR[K(x, y)] === G.ZD_SLAB));
    o.gate = !!findPath(null, 90, 61, 92, 64, 400) && GR[K(92, 65)] === G.ZD_LOWBR && !W(92, 62) && !W(93, 63);
    o.arch = GR[K(88, 44)] === G.WATER && GR[K(89, 45)] === G.WATER;
    o.street = !!findPath(null, 78, 52, 90, 60, 400) && inTown(90, 60) && inTown(97, 61);
    o.lights = [[81, 48], [81, 61], [91, 61]].every(([x, y]) => OB[K(x, y)] === O.ZD_LANTERN && LIGHTS.some(L => L.x === x && L.y === y)) && OB[K(97, 61)] === O.ZD_WELL;
    return o;
  });
  for (const k in r) ok(r[k], '鎮東城推牆：' + k + ' 不對');

  if (errs.length) fail.push('頁面錯誤：' + errs.slice(0, 3).join(' | '));
  await b.close();
  if (fail.length) { console.log('FAIL home_dongshan\n  ' + fail.join('\n  ')); process.exit(1); }
  console.log('ok home_dongshan');
})();
