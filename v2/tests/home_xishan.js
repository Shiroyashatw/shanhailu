// 第 38 批 8C 西山的宅子：渡陰關（中宅）、鎮西城（大宅）、鹽井村（鎮西北郊的小屋）。每一處：外框在鎮的範圍內、門口從鎮門（鹽井村：北郊的南口）走得到、
// 木牌撞得到、買得成、進得去、兩樣當地家具擺得下而且作用真的有、存讀檔與換圖回來都還在、推牆之後原本每棟房子的門都還走得到；
// 鎮的外框（ext）推出去那塊的牆是封住的（從城外走不進來）。用法：node v2/tests/home_xishan.js
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch(), errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents, null, { timeout: 60000 });
  const ev = (f, a) => p.evaluate(f, a);
  // 每一處：從哪裡走（鎮門外／進村那張床）
  const SITES = [
    { id: 'dy', map: 'guandao', from: [38, 39] },
    { id: 'zx', map: 'zhenxi', from: [50, 75] },
    { id: 'yj', map: 'xibei', from: [56, 78] }
  ];
  await ev(() => { newGame(); closePanel(); headClose(); });

  for (const T of SITES) {
    // 1. 外框、門口、木牌、原本的門
    let r = await ev((T) => {
      S.t = 2 * 1440 + 600; P.gold = 0;
      gotoMap(T.map, ...T.from); closePanel(); headClose(); S.t = 2 * 1440 + 600; UI.refresh();
      const s = HOME_BY[T.id], o = { tier: s.tier, style: s.style }, M = MAPS[T.map];
      const cells = []; for (let y = s.y; y < s.y + s.h; y++) for (let x = s.x; x < s.x + s.w; x++) cells.push([x, y]);
      o.inTown = !M.town || cells.every(([x, y]) => inTown(x, y));
      o.zn = cells.every(([x, y]) => ZN[K(x, y)] === BIDX[s.bid]);
      o.shut = homeDoors(s).every(d => OB[K(d.x, d.y)] === O.HM_SHUT); o.sign = OB[K(...s.sign)] === O.HM_SIGN;
      const d = homeDoors(s).pop(); o.door = !!findPath(null, T.from[0], T.from[1], d.x, d.y + 1, MW * MH);
      o.toSign = DIRS.some(([dx, dy]) => passable(s.sign[0] + dx, s.sign[1] + dy) && findPath(null, T.from[0], T.from[1], s.sign[0] + dx, s.sign[1] + dy, MW * MH));
      const bad = [];
      for (const B of BLD) if (bldOn(B, T.map) && !B.home) for (const [x, y, dd] of B.doors) { if (dd.inner) continue; const outs = DIRS.map(([dx, dy]) => [x + dx, y + dy]).filter(([a, c]) => ZN[K(a, c)] !== BIDX[B.id] && passable(a, c)); if (outs.length && !outs.some(([a, c]) => findPath(null, T.from[0], T.from[1], a, c, MW * MH))) bad.push(B.id); }
      o.bad = bad;
      // 推出去那塊（town.ext）：不跟原本範圍共用的外圍一圈都走不過（牆封住了，只能從鎮裡進）
      o.sealed = !M.town || (M.town.ext || []).every(([x0, y0, x1, y1]) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if ((x === x0 || x === x1 || y === y0 || y === y1) && !inR4(M.town.rect, x, y) && passable(x, y)) return false; return true; });
      o.ext = M.town ? JSON.stringify(M.town.ext) : '';
      // 鎮民落腳的地方不在宅地裡
      o.anchor = NPCS.concat(Object.values(DEF)).filter(D => D && D.map === T.map && (D.sched || []).some(q => homeIn(s, q[1], q[2]))).map(D => D.id);
      return o;
    }, T);
    ok(r.inTown && r.zn, `${T.id}：外框不在鎮的範圍內或沒登記成建築`); ok(r.shut && r.sign, `${T.id}：沒買的門沒鎖或沒有木牌`);
    ok(r.door && r.toSign, `${T.id}：從鎮門走不到宅子門口或木牌`); ok(!r.bad.length, `${T.id}：推牆之後這幾棟的門走不到：` + r.bad.join());
    ok(r.sealed, `${T.id}：推出去那塊的外圍有缺口：` + r.ext); ok(!r.anchor.length, `${T.id}：有人的作息落在宅地裡：` + r.anchor.join());

    // 2. 撞木牌出小卡、錢不夠；買下、進門、附的床箱、小地圖與天下圖的家；這裡買得到兩樣當地家具
    r = await ev((T) => {
      const s = HOME_BY[T.id], o = {}, [sx, sy] = s.sign, st = DIRS.find(([dx, dy]) => passable(sx + dx, sy + dy) && findPath(null, P.x, P.y, sx + dx, sy + dy, MW * MH));
      P.x = sx + st[0]; P.y = sy + st[1]; P._path = null; tryMove(-st[0], -st[1]);
      o.card = HEAD && HEAD.title; o.dis = HEAD && HEAD.opts[0].dis; headClose();
      P.gold = 5000; tryMove(-st[0], -st[1]); headKey(0); o.mine = homeMine(T.id); o.paid = 5000 - P.gold;
      o.doors = homeDoors(s).every(d => OB[K(d.x, d.y)] === O.DOOR); o.bed = OB[K(s.x + 1, s.y + 1)] === O.HM_BED_OLD;
      const d = homeDoors(s)[0]; o.walk = !!findPath(null, P.x, P.y, d.ix, d.iy, MW * MH); o.unreach = homeCells(s).filter(([a, c]) => !findPath(null, d.ix, d.iy, a, c, MW * MH)).length;
      o.mini = miniMarks().some(m => m[0] === '家' && m[3] && m[3].id === s.bid); o.wm = wmMarks(T.map).some(m => m.t === '家');
      o.shop = homeShop(s).map(D => D.id); o.price = HOME_N.PRICE[s.tier]; return o;
    }, T);
    ok(/待售/.test(r.card || '') && r.dis, `${T.id}：撞木牌沒出小卡或錢不夠沒灰掉：` + r.card);
    ok(r.mine && r.paid === r.price && r.doors && r.bed, `${T.id}：買下不對（扣 ${r.paid}，房價 ${r.price}）`);
    ok(r.walk && r.unreach === 0, `${T.id}：買了走不進去或屋裡有走不到的格子：` + r.unreach); ok(r.mini && r.wm, `${T.id}：小地圖或天下圖沒有家的記號`);
    const loc = HOME_LOCAL[T.id]; ok(loc.every(id => r.shop.includes(id)), `${T.id}：買不到當地家具：` + r.shop);
  }

  // 3. 各處的當地家具：擺得下、作用有
  // 渡陰關：兵器架（兩格、可轉、show 2 件兵器）、關防圖（撞了一句關外的路，不開面板）
  let r = await ev(() => {
    const s = HOME_BY.dy, o = {}; gotoMap('guandao', 42, 32); closePanel(); P.gold = 5000;
    P.x = 38; P.y = 28; o.rack = homePlace('dy', 'dy_rack', 41, 24, 0, 'buy'); o.wide = OB[K(41, 24)] === O.HM_DY_RACK && OB[K(42, 24)] === O.HM_PART;
    const i = homeRec('dy').f.length - 1; o.turn = homeTurn('dy', i); o.vert = OB[K(41, 25)] === O.HM_DY_RACK && OB[K(41, 24)] === O.HM_PART;
    const D = HOME_FURN.dy_rack; o.show = [D.show, D.showKind, D.local].join();
    // 8B 的架子：撞了出小卡，背包裡的兵器擺得上兩件、第三件灰掉、別的東西不列
    const W = Object.keys(ITEMS).filter(id => ITEMS[id].t === 'weapon').slice(0, 3); for (const id of W) addItem(id, 1); addItem('meat', 1);
    const put = (x, y, dx, dy) => { P.x = x; P.y = y; tryMove(dx, dy); const op = HEAD && HEAD.opts.find(q => /^擺上去/.test(q.label) && !q.dis); if (op) op.fn(); return HEAD; };
    put(41, 26, 0, -1); put(41, 26, 0, -1); const H = put(41, 26, 0, -1);
    o.shown = (homeRec('dy').sh || {})['5,1'] || []; o.shown = o.shown.map(i => ITEMS[i.id].t).join(); o.full = !!H && H.opts.filter(q => /^擺上去/.test(q.label)).every(q => q.dis) && !H.opts.some(q => /肉/.test(q.label)); headClose();
    o.map = homePlace('dy', 'dy_map', 44, 24, 0, 'buy'); P.x = 44; P.y = 25; const n0 = S.log.length; tryMove(0, -1);
    o.say = S.log.slice(n0).map(l => l.t).join('/'); o.panel = !!PANEL; o.hint = objHint(K(44, 24)).act;
    o.notIn = homeShop(HOME_BY.zx).some(D => D.id === 'dy_map'); o.lv = homeComfort('dy');
    o.style = homeStyleAt(36, 23) === HOME_STYLE.rammed; o.floor = GR[K(38, 26)] === G.FLAG;
    return o;
  });
  ok(r.rack === '' && r.wide && r.turn === '' && r.vert, '渡陰關：兵器架擺不下或轉不了：' + JSON.stringify(r));
  ok(r.show === '2,weapon,true', '渡陰關：兵器架的 show 欄位不對：' + r.show);
  ok(r.shown === 'weapon,weapon' && r.full, '渡陰關：兵器架擺不上兩件兵器（或第三件、肉也擺得上）：' + JSON.stringify(r));
  ok(r.map === '' && /鎮西城/.test(r.say) && /灰窯原/.test(r.say) && !r.panel && r.hint === '看關防圖', '渡陰關：關防圖撞了沒寫關外的路或開了面板：' + r.say);
  ok(!r.notIn, '渡陰關的當地家具在鎮西城買得到'); ok(r.style && r.floor, '渡陰關：牆或地不是夯土、石板');

  // 鎮西城：太師椅（撞第一下說明、再撞一下坐一小時、疲累 −10）、博古架（兩格、show 3 件）、院子的田格不能擺
  r = await ev(() => {
    const s = HOME_BY.zx, o = {}; gotoMap('zhenxi', 8, 70); closePanel(); S.t = 3 * 1440 + 600; P.gold = 5000;
    if (!homeMine('zx')) { P.x = 8; P.y = 69; homeBuy('zx'); }
    P.x = 4; P.y = 61; o.chair = homePlace('zx', 'zx_chair', 3, 59, 0, 'buy');
    P.fat = 40; P.x = 3; P.y = 60; const t0 = S.t; tryMove(0, -1); o.ask = S.t === t0 && P.fat === 40; tryMove(0, -1);
    o.sat = S.t - t0 >= 60 && P.fat <= 35; o.hint = objHint(K(3, 59)).act;
    o.shelf = homePlace('zx', 'zx_shelf', 11, 58, 0, 'buy'); o.wide = OB[K(11, 58)] === O.HM_ZX_SHELF && OB[K(12, 58)] === O.HM_PART;
    const D = HOME_FURN.zx_shelf; o.show = [D.show, D.showKind].join();
    for (const id of ['meat', 'wood', 'herb_zx', 'bread']) addItem(id, 1);
    for (let i = 0; i < 4; i++) { P.x = 11; P.y = 59; tryMove(0, -1); const op = HEAD && HEAD.opts.find(q => /^擺上去/.test(q.label) && !q.dis); if (op) op.fn(); headClose(); }
    o.shelfN = ((homeRec('zx').sh || {})['10,1'] || []).length;
    // 院裡的四格田（8B 接 fields）：farm.js 的一畦、自家的、翻好的；帶一包這季種得下的種子撞上去就種下
    const cs = s.fields.map(([fx, fy]) => fmAt('zhenxi', s.x + fx, s.y + fy)); o.plots = cs.filter(q => q && q.own === 'home' && q.till === 1 && OB[K(q.x, q.y)] === O.FARM).length;
    const c = FM_ORDER.find(c => FM_CROP[c].ss.includes(TM_F.seasonOf(S.t)) && !FM_CROP[c].self); for (const it of P.inv.filter(i => /^seed_/.test(i.id))) takeItems(it.id, it.n);
    addItem(fmSeed(c), 1); P.x = 2; P.y = 65; tryMove(0, 1); o.crop = cs[0] && cs[0].crop === c ? c : (cs[0] && cs[0].crop) + '≠' + c;
    o.field = homeWhy(s, HOME_FURN.rug, 2, 66, 0); o.yard = homeCells(s, 'yard').length; o.inn = homeCells(s, 'in').length;
    o.gateIn = !!findPath(null, 8, 70, 8, 65, MW * MH);
    o.style = homeStyleAt(1, 57) === HOME_STYLE.qingzhuan; o.floor = GR[K(3, 60)] === G.WOOD && GR[K(10, 66)] === G.FLAG;
    return o;
  });
  ok(r.chair === '' && r.ask && r.sat && r.hint === '坐下歇著', '鎮西城：太師椅擺不下或坐不了（第一下要先說明）：' + JSON.stringify(r));
  ok(r.shelf === '' && r.wide && r.show === '3,any' && r.shelfN === 3, '鎮西城：博古架擺不下、show 欄位不對或擺不上三樣：' + JSON.stringify(r));
  ok(r.plots === 4 && !/≠/.test(r.crop), '鎮西城：院裡的田不是四格自家的田或種不下去：' + JSON.stringify(r));
  ok(r.field === '超出屋子' && r.yard === 35 && r.inn === 68 && r.gateIn, '鎮西城：院子的田格、格數或院門不對：' + JSON.stringify(r));
  ok(r.style && r.floor, '鎮西城：牆或地不是青磚、木地板、石院');

  // 鹽井村：鹽風晾架（接現成的曬架：掛肉、照常曬、自家的不被叼、圖上是曬架、架上有東西收不起來（8B 的 dry: 1））、鹽晶擺件；牆跟村裡的土屋一樣
  r = await ev(() => {
    const s = HOME_BY.yj, o = {}; gotoMap('xibei', 11, 44); closePanel(); S.t = 4 * 1440 + 480; P.gold = 5000;
    if (!homeMine('yj')) { P.x = 9; P.y = 45; homeBuy('yj'); }
    P.x = 11; P.y = 41; o.dry = homePlace('yj', 'yj_dry', 13, 39, 0, 'buy'); o.salt = homePlace('yj', 'yj_salt', 9, 41, 0, 'buy');
    P.x = 13; P.y = 40; addItem('meat', 2); tryMove(0, -1); o.panel = !!PANEL;
    const r0 = dryAt('xibei', 13, 39); o.rack = !!r0 && r0.own === 'home';
    if (r0) dryHang(r0, P.inv.find(i => i.id === 'meat'), 0); closePanel();
    o.hung = r0 && r0.slots.length === 1; o.ob = [O.HM_YJ_DRY, O.DRY_RACK].includes(OB[K(13, 39)]); fireSync(); drySync(); o.ob2 = [O.HM_YJ_DRY, O.DRY_RACK].includes(OB[K(13, 39)]);
    dryRnd = () => 0; dryNight(r0, S.t); dryRnd = rnd; o.safe = r0.slots.length === 1;
    const i = homeRec('yj').f.findIndex(f => f[0] === 'yj_dry'); o.take = homeTake('yj', i);
    o.hint = objHint(K(13, 39)).act;
    o.style = homeStyleAt(8, 38) === HOME_STYLE.yj_mud && HOME_STYLE.yj_mud.wall === XB_MUD && GR[K(10, 40)] === G.TAMP;
    o.saltHit = (() => { const n0 = S.log.length; P.x = 9; P.y = 42; tryMove(0, -1); return S.log.slice(n0).map(l => l.t).join(); })();
    o.fac = [s.town, s.fac].join();
    return o;
  });
  ok(r.dry === '' && r.salt === '', '鹽井村：晾架或鹽晶擺不下：' + JSON.stringify(r));
  ok(r.panel && r.rack && r.hung && r.ob && r.ob2, '鹽井村：晾架沒接上曬架（面板、掛肉、圖上的物件）：' + JSON.stringify(r));
  ok(r.safe && /還掛著東西/.test(r.take) && /1\/6/.test(r.hint), '鹽井村：自家晾架被叼、或掛著東西也收得起來：' + JSON.stringify(r));
  ok(r.style && /鹽晶擺件/.test(r.saltHit) && r.fac === 'zhenxi,warlord', '鹽井村：牆地不是村裡的土屋樣、鹽晶撞了沒說、或好感勢力不對：' + JSON.stringify(r));

  // 4. 存讀檔、換圖再回來：三處的家具、竹架上的肉都在
  const snap = () => ev(() => JSON.stringify({ h: S.home.s, rack: (dryAt('xibei', 13, 39) || { slots: [] }).slots.length }));
  const s0 = await snap();
  r = await ev(() => { const t = serialize(); loadState(t); UI.refresh(); return { m: mapId(), ob: [O.HM_YJ_DRY, O.DRY_RACK].includes(OB[K(13, 39)]), jar: OB[K(9, 41)] === O.HM_YJ_SALT, door: OB[K(11, 43)] === O.DOOR }; });
  ok(r.ob && r.jar && r.door, '存讀檔後鹽井村的家具不見了：' + JSON.stringify(r)); ok(s0 === await snap(), '存讀檔後宅子的存檔不一樣');
  r = await ev(() => {
    const o = {}; gotoMap('zhenxi', 8, 70); o.zx = OB[K(3, 59)] === O.HM_ZX_CHAIR && OB[K(11, 58)] === O.HM_ZX_SHELF && OB[K(8, 68)] === O.DOOR;
    gotoMap('guandao', 42, 32); o.dy = OB[K(41, 25)] === O.HM_DY_RACK && OB[K(44, 24)] === O.HM_DY_MAP && OB[K(43, 30)] === O.DOOR;
    gotoMap('xibei', 11, 44); o.yj = [O.HM_YJ_DRY, O.DRY_RACK].includes(OB[K(13, 39)]) && OB[K(9, 41)] === O.HM_YJ_SALT; return o;
  });
  ok(r.zx && r.dy && r.yj, '換圖再回來家具不在：' + JSON.stringify(r)); ok(s0 === await snap(), '換圖回來宅子的存檔不一樣');

  // 5. 舊存檔（沒有 S.home）：三處都是待售
  r = await ev(() => { const o = JSON.parse(serialize()); delete o.home; loadState(o); return { yj: OB[K(11, 43)] === O.HM_SHUT, mine: ['dy', 'zx', 'yj'].some(homeMine) }; });
  ok(r.yj && !r.mine, '舊存檔讀進來宅子不是待售');

  ok(!errs.length, '頁面錯誤：' + errs.slice(0, 3).join(' | '));
  await b.close();
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); }
  console.log('home_xishan ok');
})();
const HOME_LOCAL = { dy: ['dy_rack', 'dy_map'], zx: ['zx_chair', 'zx_shelf'], yj: ['yj_dry', 'yj_salt'] };
