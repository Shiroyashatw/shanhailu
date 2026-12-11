// 第 38 批 8D 南山的宅子（青丘、炎州、甘淵、鎮南城）：每一處外框在範圍內、門口從入口走得到、木牌撞得到、買得成、進得去、
// 兩樣當地家具擺得下且作用真的有、存讀檔與換圖回來都還在、那張圖每棟房子的門都還走得到；鎮南城推出去的牆算鎮內。用法：node v2/tests/home_nanshan.js
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch(), errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForTimeout(500);
  const ev = (f, a) => p.evaluate(f, a);
  await ev(() => {
    window.T = {
      go(m) { newGame(); closePanel(); headClose(); S.t = Math.floor(S.t / 1440) * 1440 + 600; SHL_TIME._force({ wx: 'clear' }); gotoMap(m, ...MAPS[m].entry); for (const e of S.ents) if (e.k === 'mon') e.dead = 1; },
      // 這處宅地第一個放得下的位置
      spot(s, id) { const D = HOME_FURN[id]; for (const [x, y] of homeCells(s, D.where === 'yard' ? 'yard' : 'in')) if (!homeWhy(s, D, x, y, 0)) return [x, y]; return null; },
      // 這張圖每棟房子的門都從入口走得到（宅子自己的門另外驗）
      doors(m) { const [ex, ey] = MAPS[m].entry, bad = [];
        for (const b of BLD) if (bldOn(b, m) && !b.home) for (const [x, y, d] of b.doors) { if (d.inner) continue; const outs = DIRS.map(([dx, dy]) => [x + dx, y + dy]).filter(([a, c]) => inb(a, c) && ZN[K(a, c)] !== BIDX[b.id] && passable(a, c)); if (!outs.some(([a, c]) => findPath(null, ex, ey, a, c, MW * MH))) bad.push(b.id); }
        return bad; },
      snap(s) { const R = homeRec(s.id); return JSON.stringify([R && R.f, R && homeCells(s).map(([x, y]) => OB[K(x, y)]).join()]); }
    };
  });
  const SITES = { qq: ['qingqiu', 'mid', ['qq_screen', 'qq_jade']], yz: ['yanzhou', 'mid', ['yz_hearth', 'yz_cloth']], gy: ['ganyuan', 'small', ['gy_rack', 'gy_dial']], zn: ['zhennan', 'big', ['zn_couch', 'zn_drum']] };
  for (const sid in SITES) {
    const [m, tier, loc] = SITES[sid];
    const r = await ev(([sid, m, loc]) => {
      const o = {}, s = HOME_BY[sid]; T.go(m); const [ex, ey] = MAPS[m].entry;
      o.tier = s.tier; o.local = loc.every(id => homeShop(s).some(D => D.id === id) && HOME_FURN[id].local);
      // 外框都是這處的地界、沒有疊到別的房子；鎮南城的外框算鎮內
      o.zone = homeCells(s).concat([[s.x, s.y], [s.x + s.w - 1, s.y + s.h - 1]]).every(([x, y]) => ZN[K(x, y)] === BIDX[s.bid]);
      o.town = m !== 'zhennan' || [[s.x, s.y], [s.x + s.w - 1, s.y + s.h - 1], [s.x + 7, s.y + 13]].every(([x, y]) => inTown(x, y));
      const d = homeDoors(s), gate = d[d.length - 1];
      o.reachFront = !!findPath(null, ex, ey, gate.x, gate.y + 1, MW * MH); o.shut = OB[K(gate.x, gate.y)] === O.HM_SHUT;
      o.doors0 = T.doors(m);
      // 撞木牌：小卡；錢夠買下
      P.gold = 5000; P.x = s.sign[0]; P.y = s.sign[1] + 1; P._path = null; tryMove(0, -1); o.card = !!(HEAD && /待售/.test(HEAD.title || '')); o.price = homePrice(s).p;
      if (HEAD) headKey(0); headClose(); o.mine = homeMine(sid); o.paid = 5000 - P.gold;
      o.walkIn = !!findPath(null, ex, ey, d[0].ix, d[0].iy, MW * MH);
      // 兩樣當地家具
      o.place = loc.map(id => { const at = T.spot(s, id); return at ? homePlace(sid, id, at[0], at[1], 0, 'buy') : '沒地方'; });
      o.fx = {};
      const at = (id) => { const R = homeRec(sid), i = R.f.findIndex(f => f[0] === id), f = R.f[i], D = HOME_FURN[id]; return homeRoot(homeFoot(D, s.x + f[1], s.y + f[2], f[3])); };
      const stand = (k) => { const x = k % MW, y = (k / MW) | 0; for (const [dx, dy] of DIRS) if (passable(x + dx, y + dy) && homeSiteAt(x + dx, y + dy)) { P.x = x + dx; P.y = y + dy; return [x, y]; } return [x, y]; };
      if (sid === 'qq') o.fx.comfort = homeComfort(sid) === 1 + 7 + 12;
      if (sid === 'yz') { const k = at('yz_hearth'), [x, y] = stand(k); S.t = Math.floor(S.t / 1440) * 1440 + 22 * 60; const c1 = coldRate(); const fp = [P.x, P.y]; P.x = s.sign[0]; P.y = s.sign[1] + 1; const c0 = coldRate(); P.x = fp[0]; P.y = fp[1];
        o.fx.warm = c0 - c1 >= 5; o.fx.light = LIGHTS.some(L => L.x === x && L.y === y); o.fx.cook = craftSkAt(x, y, OB[k]) === 'peng' && craftStation({ sk: 'peng', place: s.bid, method: 'kao' }).name === '自家的火塘';
        interactObj(x, y); o.fx.panel = !!PANEL; closePanel(); o.fx.comfort = homeComfort(sid) === 1 + 4 + 9; }
      if (sid === 'gy') { const k = at('gy_dial'), [x, y] = stand(k), say = () => { interactObj(x, y); return S.log[S.log.length - 1].t; };
        S.t = Math.floor(S.t / 1440) * 1440 + 10 * 60; SHL_TIME._force({ wx: 'clear' }); o.fx.day = say();
        SHL_TIME._force({ wx: 'rain' }); o.fx.rain = say(); SHL_TIME._force({ wx: 'clear' }); S.t += 11 * 60; o.fx.night = say();
        o.fx.rack = HOME_FURN.gy_rack.show === 2 && HOME_FURN.gy_rack.showKind === 'weapon'; }
      if (sid === 'zn') { const k = at('zn_couch'), [x, y] = stand(k);
        S.t = Math.floor(S.t / 1440) * 1440 + 14 * 60; const t0 = S.t; P.fat = 50; tryMove(Math.sign(x - P.x), Math.sign(y - P.y)); const t1 = S.t; tryMove(Math.sign(x - P.x), Math.sign(y - P.y));
        o.fx.sit = t1 === t0 && S.t - t0 >= 60 && P.fat < 50;
        S.t = Math.floor(S.t / 1440) * 1440 + 22 * 60; const d0 = day(), g0 = P.gold; BUMP_F = 1; interactObj(x, y); BUMP_F = 0; o.fx.sleep = day() === d0 + 1 && P.gold === g0 && !!homeRest();
        const k2 = at('zn_drum'), [x2, y2] = stand(k2); interactObj(x2, y2); o.fx.drum = /銅鼓/.test(S.log[S.log.length - 1].t);
        o.fx.fields = homeWhy(s, HOME_FURN.rug, s.x + 2, s.y + 9, 0) === '超出屋子'; }
      // 存讀檔、換圖再回來
      const s0 = T.snap(s); loadState(serialize()); o.load = T.snap(s) === s0 && mapId() === m;
      const e = MAPS[m].exits[0]; gotoMap(e.to, ...(MAPS[e.to].entry)); gotoMap(m, ...MAPS[m].entry); o.back = T.snap(s) === s0;
      o.wm = wmMarks(m).some(q => q.t === '家'); o.doors1 = T.doors(m);
      return o;
    }, [sid, m, loc]);
    const n = `${sid}（${m}）`;
    ok(r.tier === tier && r.local, `${n} 等級或當地家具不對`);
    ok(r.zone && r.town, `${n} 外框不全是宅地或不在鎮內：` + JSON.stringify([r.zone, r.town]));
    ok(r.reachFront && r.shut, `${n} 門口走不到或沒鎖`); ok(!r.doors0.length && !r.doors1.length, `${n} 有房子的門走不到：` + r.doors0.concat(r.doors1));
    ok(r.card && r.mine && r.paid === r.price, `${n} 撞木牌買不成：` + JSON.stringify(r));
    ok(r.walkIn, `${n} 買了走不進去`); ok(r.place.every(x => x === ''), `${n} 當地家具擺不下：` + r.place);
    ok(r.load && r.back && r.wm, `${n} 存讀檔、換圖回來或天下圖不對：` + JSON.stringify([r.load, r.back, r.wm]));
    const fx = r.fx;
    if (sid === 'qq') ok(fx.comfort, '青丘：屏風、玉擺件沒算舒適');
    if (sid === 'yz') ok(fx.warm && fx.light && fx.cook && fx.panel && fx.comfort, '炎州：火塘沒取暖、沒光或不能煮：' + JSON.stringify(fx));
    if (sid === 'gy') { ok(/巳時.*10 點.*還有 9 小時/.test(fx.day), '甘淵：日晷白天沒說時辰與離天黑幾小時：' + fx.day); ok(/看不出來/.test(fx.rain) && /看不出來/.test(fx.night), '甘淵：日晷陰雨或夜裡還看得出來：' + fx.rain + ' / ' + fx.night); ok(fx.rack, '甘淵：弓架沒寫 show'); }
    if (sid === 'zn') ok(fx.sit && fx.sleep && fx.drum && fx.fields, '鎮南城：藤榻坐、睡或銅鼓、田不對：' + JSON.stringify(fx));
  }
  ok(!errs.length, '頁面錯誤：' + errs.slice(0, 3).join(' | '));
  await b.close();
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); }
  console.log('home_nanshan ok');
})();
