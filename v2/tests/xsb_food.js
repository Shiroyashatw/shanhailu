// 第 36 批 VI：西山本區二的吃的。釣（蠃魚、冉遺魚、溪石斑、溪蝦）、打（北郊瘴蟾的蟾腿）、採（薰草、旱麥、沙瓜、蕨菜、蝦簍）照真的流程拿得到；
// 六道菜做得出、吃了效果上身；店裡有；圖示不是替代圖；特產帶到別的大區賣得貴。
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = [];
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const r = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); };
    DYN_ON = false; newGame(); closePanel(); SHL_TIME._force({ wx: 'clear' }); S.tide = { next: 1e9, start: 0, end: 0 }; P.gold = 2000;
    const keep = () => { P.sat = 40; P.fat = 30; P.hp = Math.floor(maxHp() / 2); P.cold = 40; };
    const RAW = ['xsb_sao', 'xsb_ranyi', 'xsb_shiban', 'xsb_xia', 'xsb_chantui', 'xsb_xuncao', 'xsb_mai', 'xsb_gua', 'xsb_jue', 'xsb_jiu', 'xsb_subing', 'xsb_chaomian'];
    const DISH = ['r_xsb_yanji', 'r_xsb_ranyi', 'r_xsb_daguo', 'r_xsb_maifan', 'r_xsb_xiatang', 'r_xsb_luan'];
    const at = (se, h) => { S.t = (se * SHL_DATA.TIME.SEASON_DAYS + 5) * 1440 + h * 60; };

    // 1. 圖示：每一樣有自己的 16×16，不是通用替代圖；地上的 8×8 也有
    ITEMS.__fb = { n: '', ic: '__none' }; const fb = itemIcon16('__fb').toDataURL(); delete ITEMS.__fb; ICON16.delete('__fb');
    const seen = {};
    for (const id of RAW.concat(DISH)) {
      ok(ITEMS[id] && ITEMS[id].desc, id + ' 沒有物品或說明'); const u = itemIcon16(id).toDataURL();
      ok(ICON_FIX[id] && u !== fb && ICONS[ITEMS[id].ic], id + ' 圖示是替代圖'); ok(!seen[u], id + ' 跟 ' + seen[u] + ' 同圖'); seen[u] = id;
    }
    // 2. 每一樣至少兩個去處：自己弄得到（釣、打、採、做）或哪家店的架上有
    const sold = (id) => Object.keys(SHOPS).filter(k => (SHOPS[k].stock || []).some(r => r[0] === id));
    const self = { xsb_sao: 1, xsb_ranyi: 1, xsb_shiban: 1, xsb_xia: 2, xsb_chantui: 1, xsb_xuncao: 1, xsb_mai: 1, xsb_gua: 1, xsb_jue: 1 };
    for (const id of RAW.concat(DISH)) { const n = sold(id).length + (self[id] || 0) + (DISH.includes(id) ? 1 : 0); ok(n >= 2, `${id} 只有 ${n} 個去處（店：${sold(id)}）`); }

    // 3. 釣：條件、溪口新的水、真的下竿
    const can = (id) => { const c = fishCtx({}); return FISH_KINDS[id].ok(c); };
    gotoMap('guandao', 60, 60); at(1, 23); ok(can('xsb_sao'), '官道夜裡釣不到蠃魚'); at(1, 10); ok(!can('xsb_sao'), '官道大白天晴天也釣得到蠃魚');
    gotoMap('wild', 50, 40); at(1, 23); ok(!can('xsb_sao'), '灰窯原也釣得到蠃魚');
    gotoMap('xibei', 50, 40); at(1, 6); ok(can('xsb_ranyi'), '北郊清晨釣不到冉遺魚'); at(1, 12); ok(!can('xsb_ranyi'), '北郊正午也釣得到冉遺魚');
    gotoMap('zhenxi', 50, 40); at(1, 18); ok(can('xsb_ranyi'), '鎮西黃昏釣不到冉遺魚');
    gotoMap('xikou', 50, 40); at(1, 10); ok(FISH_WATER.xikou === 'creek' && can('xsb_shiban') && can('xsb_xia') && !can('river_fish'), '溪口的溪不對');
    FS_C = null; const L = fishSpots(); ok(L.length >= 2 && L.length <= 5, '溪口魚影數 ' + L.length);
    if (L.length) {
      S.ents = S.ents.filter(e => e.k !== 'mon'); const s = L[0], d = DIRS.find(([dx, dy]) => passable(s.x + dx, s.y + dy) && !fishWaterAt(s.x + dx, s.y + dy));
      P.x = s.x + d[0]; P.y = s.y + d[1]; addItem('rod_bamboo', 1); addItem('worm', 5);
      window.FISH_FORCE = { bite: 1, id: 'xsb_shiban' }; tryMove(-d[0], -d[1]); ok(countItem('xsb_shiban') === 1, '溪口釣不上溪石斑 ' + lastLog());
      window.FISH_FORCE = { bite: 1, id: 'xsb_xia' }; tryMove(-d[0], -d[1]); ok(countItem('xsb_xia') === 1, '溪口釣不上溪蝦 ' + lastLog());
      window.FISH_FORCE = null;
    }
    // 4. 採：溪口北林的蕨菜、村裡的蝦簍；官道的薰草；北郊乾田的旱麥、沙瓜（夏秋才有）
    const gather = (o, item) => { const k = Object.keys(NODE_AT).find(k => NODE_AT[k].o === o && nodeShown(+k) && !nodePicked(+k)); if (!k) return -1; const n0 = countItem(item); P.x = (k % MW); P.y = ((k / MW) | 0) + 1; doGather(+k, 1); return countItem(item) - n0; };
    ok(gather(O.GN_XSB_JUE, 'xsb_jue') > 0, '溪口北林採不到蕨菜'); ok(gather(O.GN_XSB_XIA, 'xsb_xia') > 0, '溪口撿不到蝦簍');
    at(1, 10); gotoMap('guandao', 60, 60); ok(gather(O.GN_XSB_XUN, 'xsb_xuncao') > 0, '官道採不到薰草');
    at(1, 10); gotoMap('xibei', 50, 40); ok(gather(O.GN_XSB_MAI, 'xsb_mai') > 0, '北郊夏天採不到旱麥'); ok(gather(O.GN_XSB_GUA, 'xsb_gua') > 0, '北郊夏天採不到沙瓜');
    at(3, 10); gotoMap('zhenxi', 50, 40); gotoMap('xibei', 50, 40); ok(gather(O.GN_XSB_GUA, 'xsb_gua') === -1, '北郊冬天也有沙瓜');
    // 5. 打：北郊的瘴蟾剝得出蟾腿
    at(1, 10); S.ents = S.ents.filter(e => e.k !== 'mon');
    let sx = 50, sy = 30; while (!(passable(sx, sy) && passable(sx + 1, sy) && !inTown(sx, sy))) { sx++; if (sx > MW - 5) { sx = 5; sy++; } }
    P.x = sx; P.y = sy; const t0 = countItem('xsb_chantui'), toad = spawnFoe('zz_toad', sx + 1, sy); killEnt(toad, P);
    if (isCorpse(toad)) skinDone(toad);
    const ground = S.gitems.filter(g => g.id === 'xsb_chantui' && g.x === toad.x && g.y === toad.y).reduce((s, g) => s + g.n, 0);   // 沒皮的蟾不留屍體，掉在地上
    ok(countItem('xsb_chantui') - t0 + ground >= 2, '北郊的瘴蟾沒剝出蟾腿');
    gotoMap('guandao', 60, 60); S.ents = S.ents.filter(e => e.k !== 'mon'); { let gx = 60, gy = 60; while (!(passable(gx, gy) && passable(gx + 1, gy))) gx++; P.x = gx; P.y = gy; const t2 = spawnFoe('zz_toad', gx + 1, gy); killEnt(t2, P);
      ok(!S.gitems.some(g => g.id === 'xsb_chantui' && g.x === t2.x && g.y === t2.y), '別的圖的瘴蟾也給蟾腿'); }
    gotoMap('xibei', 50, 40);

    // 6. 做菜：營火邊（自己悟出）與客棧的灶（大鍋燴要學）
    S.ents = S.ents.filter(e => e.k !== 'mon'); P.x = sx; P.y = sy; S.fires = [{ x: P.x + 1, y: P.y, until: S.t + 6000 }]; fireSync();
    const cook = (place, input, method) => { const c = craftNew('peng', place); c.input = input; c.lead = 'none'; c.method = method; return { pl: craftPlan(c), c }; };
    for (const [id, n] of [['xsb_sao', 2], ['salt', 3], ['xsb_ranyi', 2], ['scallion', 2], ['xsb_mai', 4], ['soybean', 2], ['xsb_xia', 3], ['xsb_jue', 2], ['xsb_chaomian', 2], ['meat', 3], ['cabbage', 2], ['pot_walk', 1]]) addItem(id, n);
    const make = (place, input, method, id) => { const x = cook(place, input, method); ok(x.pl.out === id && !x.pl.why.length, `${id} 做不出：${x.pl.out} ${x.pl.why}`); const n0 = countItem(id); keep(); craftMake(x.c); ok(countItem(id) > n0, id + ' 沒做出來'); };
    make('fire', { xsb_sao: 1, salt: 1 }, 'kao', 'r_xsb_yanji');
    make('fire', { xsb_ranyi: 1, scallion: 1 }, 'zhu', 'r_xsb_ranyi');
    make('fire', { xsb_mai: 2, soybean: 1 }, 'zhu', 'r_xsb_maifan');
    make('fire', { xsb_xia: 2, xsb_jue: 1 }, 'zhu', 'r_xsb_xiatang');
    make('fire', { xsb_chaomian: 1, meat: 1 }, 'zhu', 'r_xsb_luan');
    let x = cook('fire', { meat: 1, cabbage: 1, xsb_mai: 1 }, 'zhu'); ok(x.pl.out !== 'r_xsb_daguo', '大鍋燴沒學就做出來了');
    gotoMap('zhenxi', 66, 36); S.t = Math.floor(S.t / 1440) * 1440 + 1440 + 600; S.ents = S.ents.filter(e => e.k !== 'mon');
    const FUR = (() => { for (let k = 0; k < OB.length; k++) if (OB[k] === O.FURNACE && ZN[k] === BIDX.zx_inn) return [k % MW, (k / MW) | 0]; })();
    ok(FUR, '鎮西客棧沒有灶');
    if (FUR) {
      const inn = S.ents.find(e => e.def === 'zx_innk'); if (inn) { inn.x = FUR[0] + 1; inn.y = FUR[1] + 1; inn.st = 'n'; }
      P.x = FUR[0]; P.y = FUR[1] + 1; const c = craftNew('peng', 'zx_inn'); ok(!craftStation(c).why, '鎮西客棧的灶借不到：' + craftStation(c).why);
      ok(craftTeachable(c).some(R => R.id === 'r_xsb_daguo') && craftLearn(c, 'r_xsb_daguo'), '鎮西客棧不教大鍋燴');
      make('zx_inn', { meat: 1, cabbage: 1, xsb_mai: 1 }, 'zhu', 'r_xsb_daguo');
      ok(cook('zx_inn', { meat: 1, cabbage: 1 }, 'zhu').pl.out !== 'r_xsb_daguo', '少了麥也做得出大鍋燴');
    }
    // 7. 吃：效果上身
    const eat = (id) => { keep(); const a = { sat: P.sat, hp: P.hp, fat: P.fat, cold: P.cold, rest: P.restUp || 0 }; useItem(P.inv.findIndex(i => i.id === id)); return a; };
    let a = eat('r_xsb_yanji'); ok(P.sat > a.sat && P.fat < a.fat, '鹽焗魚吃了沒飽或疲累沒降');
    P.restUp = 0; a = eat('r_xsb_ranyi'); ok(P.sat > a.sat && (P.restUp || 0) > 0, '冉遺魚羹沒安神 ' + P.restUp);
    a = eat('r_xsb_daguo'); ok(P.hp > a.hp, '大鍋燴沒補命');
    a = eat('r_xsb_xiatang'); ok(P.hp > a.hp && P.cold < a.cold, '蕨菜溪蝦湯效果不對 ' + [a.cold, P.cold]);
    a = eat('r_xsb_luan'); ok(P.cold < a.cold && P.sat > a.sat, '壕溝亂燉沒驅寒');
    addItem('xsb_jiu', 1); a = eat('xsb_jiu'); ok(P.cold < a.cold && P.fat < a.fat, '關後燒沒暖身');
    addItem('xsb_gua', 1); a = eat('xsb_gua'); ok(P.sat > a.sat, '沙瓜生吃沒飽');
    // 8. 店：架上看得到、買得到
    gotoMap('xikou', 50, 40); restock(); ok(S.shops.xk_shop.some(r => r.id === 'xsb_shiban') && S.shops.xk_shop.some(r => r.id === 'rod_bamboo'), '溪口雜貨棚沒有石斑或竹釣竿');
    gotoMap('xibei', 50, 40); restock(); ok(S.shops.xb_grain.some(r => r.id === 'r_xsb_maifan'), '北郊雜糧攤沒有豆麥飯');
    // 9. 特產：產地是西山，帶到北山賣得比西山貴
    for (const id of ['xsb_sao', 'xsb_ranyi', 'xsb_shiban', 'xsb_mai', 'xsb_subing', 'xsb_chaomian']) ok(specHome(id) === 'xishan', id + ' 產地不是西山 ' + specHome(id));
    gotoMap('xikou', 50, 40); const e = S.ents.find(e => e.def === 'xk_peddler');
    if (e) { const it = { id: 'xsb_shiban', n: 1 }, o = S.map, pr = (m) => { S.map = m; const v = sellPrice(e, it); S.map = o; return v; }; const home = pr('xikou'), far = pr('danhu');
      ok(far > home, `溪石斑帶到北山沒變貴：產地 ${home}、北山 ${far}`); } else fail.push('找不到尤三順');
    return fail;
  });
  const bad = r.concat(errs.map(e => '頁面錯誤：' + e));
  console.log(bad.length ? 'FAIL\n' + bad.join('\n') : 'PASS xsb_food'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
