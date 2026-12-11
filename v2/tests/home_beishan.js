// 第 38 批 8E 北山與崑崙的宅子：鎮北城（大宅，城牆往西推）、寒淵、單狐、三危（小屋）。每一處：外框在鎮裡（鎮北）或沒壓到別的屋子、
// 門口從入口走得到、撞木牌出小卡、買得成、進得去；兩樣當地家具擺得下、作用真的有；存讀檔與換圖回來都還在；推牆之後原本每棟房子的門都還走得到；
// 暴雪天走進自己家寒意有降。用法：node v2/tests/home_beishan.js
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
    window.T8E = {
      sites: { zhenbei: 'zb', hanyuan: 'hyn', danhu: 'dh', sanwei: 'sw' },
      go(m) { newGame(); closePanel(); headClose(); S.t = Math.floor(S.t / 1440) * 1440 + 10 * 60; SHL_TIME._force({ wx: 'clear' }); P.gold = 9000; P.sat = 100; P.fat = 0; P.hp = maxHp(); gotoMap(m, ...MAPS[m].entry); for (const e of S.ents) if (e.k === 'mon') e.dead = 1; },
      // 每棟房子（含宅子）的門口外，從入口走得到
      doors(m) { const bad = [], [ex, ey] = MAPS[m].entry; for (const b of BLD) if (bldOn(b, m)) for (const [x, y, d] of b.doors) { if (d.inner) continue;
        const outs = DIRS.map(([dx, dy]) => [x + dx, y + dy]).filter(([a, c]) => inb(a, c) && ZN[K(a, c)] !== BIDX[b.id] && passable(a, c)); if (b.home && !outs.length) continue; if (!outs.some(([a, c]) => findPath(null, ex, ey, a, c, MW * MH))) bad.push(b.id); } return bad; },
      place(sid, fid) { const s = HOME_BY[sid], D = HOME_FURN[fid]; for (const [x, y] of homeCells(s, D.where === 'yard' ? 'yard' : D.where === 'any' ? undefined : 'in')) if (!homeWhy(s, D, x, y, 0)) return [x, y, homePlace(sid, fid, x, y, 0, 'buy')]; return null; }
    };
  });

  // 1. 四處：蓋好、待售、外框沒壓到別的屋子、門口與木牌走得到、撞木牌出小卡、買下、進得去；推牆後每棟房子的門走得到
  for (const m of ['zhenbei', 'hanyuan', 'danhu', 'sanwei']) {
    const r = await ev((m) => {
      const sid = T8E.sites[m], o = {}; T8E.go(m); const s = HOME_BY[sid], T = HOME_TIER[s.tier], bi = BIDX[s.bid];
      o.map = s.map === m; o.tier = s.tier; o.price = homePrice(s).p;
      let clash = 0, outT = 0; for (let y = s.y; y < s.y + s.h; y++) for (let x = s.x; x < s.x + s.w; x++) { if (ZN[K(x, y)] !== bi) clash++; if (MAPS[m].town && !inTown(x, y)) outT++; }
      o.clash = clash; o.outT = outT; o.node = Object.keys(NODE_AT).filter(k => ZN[k] === bi).length; o.shut = homeDoors(s).every(d => OB[K(d.x, d.y)] === O.HM_SHUT);
      const [sx, sy] = s.sign, [ex, ey] = MAPS[m].entry; o.signR = !!findPath(null, ex, ey, sx, sy + 1, MW * MH) || !!findPath(null, ex, ey, sx - 1, sy, MW * MH);
      const d = homeDoors(s)[homeDoors(s).length - 1]; o.doorR = !!findPath(null, ex, ey, d.x, d.y + 1, MW * MH);
      // 撞木牌：小卡
      const st = [[sx, sy + 1], [sx - 1, sy], [sx + 1, sy], [sx, sy - 1]].find(([a, c]) => passable(a, c)); P.x = st[0]; P.y = st[1]; P._path = null;
      tryMove(sx - P.x, sy - P.y); o.card = HEAD && HEAD.title; o.opt = HEAD && HEAD.opts[0].label; o.dis = HEAD && HEAD.opts[0].dis;
      const g0 = P.gold; headKey(0); o.paid = g0 - P.gold; o.mine = homeMine(sid); o.open = homeDoors(s).every(q => OB[K(q.x, q.y)] === O.DOOR); o.bad = T8E.doors(m);
      o.inR = !!findPath(null, P.x, P.y, s.x + T.door[0], s.y + T.door[1] - 1, MW * MH);
      o.wm = wmMarks(m).some(q => q.t === '家'); o.shop = homeShop(s).map(D => D.id).filter(id => HOME_FURN[id].local);
      return o;
    }, m);
    ok(r.map && r.clash === 0 && r.outT === 0 && r.node === 0, `${m}：宅子外框壓到別的屋子、出了鎮或圈到採集點：` + JSON.stringify(r));
    ok(r.shut && r.signR && r.doorR, `${m}：沒鎖、木牌或門口從入口走不到：` + JSON.stringify(r));
    ok(!r.bad.length, `${m}：有房子的門從入口走不到：` + r.bad.join());
    ok(/^待售的(小屋|大宅)/.test(r.card || '') && !r.dis && /買下/.test(r.opt), `${m}：撞木牌沒出小卡：` + r.card);
    ok(r.paid === r.price && r.price === (r.tier === 'big' ? 2400 : 300) && r.mine && r.open && r.inR, `${m}：買下不對：` + JSON.stringify(r));
    ok(r.wm && r.shop.length === 2, `${m}：天下圖沒標家或當地家具不是兩樣：` + r.shop);
  }

  // 2. 鎮北城：推出去的那一坊算城裡、跟原本的街接著、城牆是同一種；大宅的格局（三間、院子、田）；火炕（睡不凍醒、身邊暖）、獸皮地毯
  let r = await ev(() => {
    const o = {}; T8E.go('zhenbei'); const s = HOME_BY.zb; P.x = 22; P.y = 53; homeBuy('zb');
    o.ext = inTown(20, 54) && inTown(30, 45) && !inTown(10, 45) && exposure() === 'town';
    o.wall = OB[K(13, 45)] === O.WALL_T && OB[K(20, 38)] === O.WALL_T && OB[K(20, 58)] === O.WALL_T && OB[K(30, 45)] === 0 && OB[K(31, 50)] === 0 && OB[K(30, 37)] === O.ZB_GTOWER;
    o.street = !!findPath(null, 22, 53, 56, 45, MW * MH) && ROAD[K(25, 53)] === 1;
    o.cells = [homeCells(s, 'in').length, homeCells(s, 'yard').length]; o.fields = s.fields.length;
    // 火炕：放在臥房（中間那間），撞了在家睡；暴雪夜裡睡到天亮，寒意不會往上走
    o.kang = homePlace('zb', 'zb_kang', s.x + 6, s.y + 1, 0, 'buy');
    o.part = OB[K(s.x + 6, s.y + 1)] === O.HM_ZB_KANG && OB[K(s.x + 7, s.y + 1)] === O.HM_PART;
    SHL_TIME._force({ wx: 'blizzard' }); S.t = Math.floor(S.t / 1440) * 1440 + 22 * 60;
    P.x = 8; P.y = 45; P._path = null; P.cold = 0; const out = coldRate(); P.x = s.x + 6; P.y = s.y + 2; const near = coldRate(); P.x = s.x + 2; P.y = s.y + 5; const far = coldRate();
    o.cold = [out, far, near]; P.x = s.x + 6; P.y = s.y + 2; P.cold = 30; const d0 = day();
    tryMove(0, -1); o.ask = S.t % 1440 === 22 * 60; tryMove(0, -1); o.slept = day() === d0 + 1 && hour() === 6; o.coldAfter = P.cold; o.rest = !!homeRest();
    // 獸皮地毯：鋪在地上、走得過、上面還能擺、舒適分加 9
    const c0 = homeComfort('zb'); o.fur = homePlace('zb', 'zb_fur', s.x + 2, s.y + 3, 0, 'buy'); o.furG = GR[K(s.x + 2, s.y + 3)] === G.HM_ZB_FUR && passable(s.x + 3, s.y + 3) && homeComfort('zb') - c0 === 9;
    o.onFur = homeWhy(s, HOME_FURN.table, s.x + 3, s.y + 3, 0);
    SHL_TIME._force({ wx: 'clear' }); return o;
  });
  ok(r.ext && r.wall && r.street, '鎮北城推出去的那一坊不對（城裡、城牆、街）：' + JSON.stringify(r));
  ok(r.cells.join() === '68,35' && r.fields === 4, '大宅格數或田不對（屋裡 68、院子扣四格田 35）：' + r.cells);
  ok(r.kang === '' && r.part, '火炕擺不下：' + r.kang);
  ok(r.cold[2] <= r.cold[1] - 4 && r.cold[1] < r.cold[0], '暴雪天進家寒意沒降、火炕旁沒更暖：' + r.cold);
  ok(r.ask && r.slept && r.coldAfter <= 30 && r.rest, '火炕上睡不對（要先問、睡到天亮、寒意不升）：' + JSON.stringify(r));
  ok(r.fur === '' && r.furG && r.onFur === '', '獸皮地毯不對：' + JSON.stringify(r));

  // 3. 寒淵：鯨油燈比油燈亮；冰窖箱放湯壞得慢一半（一般的湯放四天會壞，冰窖箱裡四天只算兩天）
  r = await ev(() => {
    const o = {}; T8E.go('hanyuan'); const s = HOME_BY.hyn; P.x = s.sign[0]; P.y = s.sign[1] + 1; homeBuy('hyn'); P.x = s.x + 3; P.y = s.y + 4;
    o.lamp = homePlace('hyn', 'hyn_lamp', s.x + 5, s.y + 1, 0, 'buy'); const L = LIGHTS.find(q => q.x === s.x + 5 && q.y === s.y + 1); o.r = L && L.r; o.base = HOME_FURN.lamp.light;
    o.ice = homePlace('hyn', 'hyn_ice', s.x + 5, s.y + 3, 0, 'buy'); const k = K(s.x + 5, s.y + 3);
    const soup = Object.keys(ITEMS).find(id => ITEMS[id].n === '魚湯') || 'bread'; o.soup = soup;
    addItem(soup, 1, 0, undefined, 0, { rx: day() + 3 }); const rx0 = day() + 3;
    homeContOf(k); putInto(k, P.inv.findIndex(i => i.id === soup && i.rx)); o.inBox = S.cont[k].items.some(i => i.id === soup && i.rx === rx0);
    o.icon = objHint(k).act; S.t += 4 * 1440; const t = S.t;
    takeFrom(k, S.cont[k].items.findIndex(i => i.id === soup)); const it = P.inv.find(i => i.id === soup && i.rx); o.rx = it && it.rx - rx0; o.left = it && it.rx >= day();
    o.time = S.t - t;
    // 不是湯的東西照一般的箱子
    addItem('bread', 2); putInto(k, P.inv.findIndex(i => i.id === 'bread')); o.bread = S.cont[k].items.some(i => i.id === 'bread' && !i.t0);
    return o;
  });
  ok(r.lamp === '' && r.r > r.base, '鯨油燈沒擺上或沒比油燈亮：' + r.r);
  ok(r.ice === '' && r.inBox && r.icon === '打開', '冰窖箱沒擺上或放不進湯：' + JSON.stringify(r));
  ok(r.rx === 2 && r.left, '冰窖箱裡的湯沒壞得慢（四天只算兩天，rx 應往後挪 2）：' + JSON.stringify(r));
  ok(r.bread, '冰窖箱放一般東西不對');

  // 4. 單狐：皮草掛架（擺兩件甲的架子，8B 接）、雪橇擺件（兩格）；三危：茶席（泡茶＝自家烹食不收錢、也能坐著歇）、青鳥架
  r = await ev(() => {
    const o = {}; T8E.go('danhu'); const s = HOME_BY.dh; P.x = s.sign[0]; P.y = s.sign[1] + 1; homeBuy('dh'); P.x = s.x + 3; P.y = s.y + 4;
    const c0 = homeComfort('dh'); o.rack = homePlace('dh', 'dh_rack', s.x + 5, s.y + 1, 0, 'buy'); o.show = [HOME_FURN.dh_rack.show, HOME_FURN.dh_rack.showKind];
    o.sled = homePlace('dh', 'dh_sled', s.x + 4, s.y + 3, 0, 'buy'); o.sledOb = OB[K(s.x + 4, s.y + 3)] === O.HM_DH_SLED && OB[K(s.x + 5, s.y + 3)] === O.HM_PART;
    o.dc = homeComfort('dh') - c0;
    T8E.go('sanwei'); const w = HOME_BY.sw; P.x = w.sign[0]; P.y = w.sign[1] + 1; homeBuy('sw'); P.x = w.x + 3; P.y = w.y + 4;
    o.tea = homePlace('sw', 'sw_tea', w.x + 1, w.y + 3, 0, 'buy'); o.bird = homePlace('sw', 'sw_bird', w.x + 5, w.y + 1, 0, 'buy');
    P.x = w.x + 1; P.y = w.y + 4; P._path = null; tryMove(0, -1); o.choice = HEAD && HEAD.title; o.opts = HEAD && HEAD.opts.map(q => q.label);
    const st = craftStation({ sk: 'peng', place: w.bid, method: 'zhu' }); o.st = [st.name, st.fee, st.why];
    HEAD.opts[0].fn(); headClose(); o.panel = !!PANEL; closePanel();
    P.fat = 50; const t0 = S.t; tryMove(0, -1); HEAD.opts[1].fn(); headClose(); o.sit = [S.t - t0, P.fat];
    o.wc = homeComfort('sw');
    return o;
  });
  ok(r.rack === '' && r.show.join() === '2,armor', '皮草掛架不對：' + JSON.stringify(r));
  ok(r.sled === '' && r.sledOb && r.dc === 10, '雪橇擺件不對（兩格、舒適 4＋6）：' + JSON.stringify(r));
  ok(r.tea === '' && r.bird === '' && r.choice === '茶席' && r.opts.length === 2, '茶席、青鳥架擺不下或撞了沒出選項：' + JSON.stringify(r));
  ok(r.st[0] === '自家的茶席' && r.st[1] === 0 && r.st[2] === '' && r.panel, '茶席泡茶不是自家的烹食或收了錢：' + JSON.stringify(r.st));
  ok(r.sit[0] >= 60 && r.sit[1] < 45, '茶席坐著歇不對：' + r.sit);

  // 5. 存讀檔、換圖回來：家具、地毯、冰窖箱裡的湯都還在；舊存檔（沒有 S.home）讀得進來就是沒買
  r = await ev(() => {
    const o = {}; T8E.go('zhenbei'); const s = HOME_BY.zb; P.x = 22; P.y = 53; homeBuy('zb');
    homePlace('zb', 'zb_kang', s.x + 6, s.y + 1, 0, 'buy'); homePlace('zb', 'zb_fur', s.x + 2, s.y + 3, 0, 'buy');
    const snap = () => [OB[K(s.x + 6, s.y + 1)], GR[K(s.x + 2, s.y + 3)], OB[K(s.x + 7, s.y + 7)], OB[K(s.x + 7, s.y + 11)]].join();
    o.s0 = snap(); loadState(serialize()); o.s1 = snap();
    gotoMap('danhu', ...MAPS.danhu.entry); o.away = ZN[K(s.x + 2, s.y + 2)] !== BIDX[s.bid] || CUR_MAP !== 'zhenbei';
    gotoMap('zhenbei', 22, 53); o.s2 = snap();
    const j = JSON.parse(serialize()); delete j.home; loadState(j); o.old = OB[K(s.x + 7, s.y + 7)] === O.HM_SHUT && !homeMine('zb');
    return o;
  });
  ok(r.s0 === r.s1 && r.s0 === r.s2 && r.away, '鎮北城的宅子存讀檔或換圖回來不一樣：' + JSON.stringify(r));
  ok(r.old, '舊存檔讀進來宅子不是待售');

  ok(!errs.length, '頁面錯誤：' + errs.slice(0, 3).join(' | '));
  await b.close();
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); }
  console.log('home_beishan ok');
})();
