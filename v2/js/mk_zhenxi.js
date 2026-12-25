'use strict';
/* V2-8C 鎮西城的西市：城的西牆往外推出去一塊（x0–15、y20–56），東西大街的西端拆開城牆接過去。
 * 北頭皮貨行與餅鋪、街心的土爐、西邊鹽棧，兩頭擺攤的地方，最南兩戶市集人家。圖在 art_mk_xb.js；攤販與客人是 8A 的 market.js，
 * 只讀 MAPS[圖].town.market：{ rect, slots:[[x, y, 級, 類]], spots:[[x, y]], night:[slots 的索引] }。
 * xcTown 是兩城共用的一套（登記房子、店、人，蓋圖、補舊存檔），鎮北城的暖市（mk_zhenbei.js）也用它。 */

// D：{ blds, shops, prices, npcs, ext, market, where, gate, lay(tools) }
function xcTown(m, D) {
  const M = MAPS[m], T = M.town;
  for (const e of D.ext) T.ext.push(e);   // ZX_EXT／ZB_EXT 是同一個陣列：inTown、小地圖、守衛範圍、宵禁都讀它
  T.market = D.market;
  { const w0 = T.where; T.where = (x, y) => D.where(x, y) || w0(x, y); }
  for (const b of D.blds) { b.map = m; BIDX[b.id] = BLD.length; BLD.push(b); }
  // 店：時段自己寫（type 不用舊版那幾種，免得被當成灰窯的店上門板、跟著灰窯的節休市）
  for (const id in D.shops) { const B = D.shops[id], n = BLD[BIDX[id]].n, stock = B.stock.filter(r => ITEMS[r[0]] || SHL_DATA.BASES[r[0]]);
    SHL_DATA.BUILDINGS[id] = { place: m, type: 'xc', name: n, buys: 'all', reg: 'zz', hours: B.hours };
    SHOPS[id] = { n, buys: 'all', only: B.only, stock }; if (D.prices) SHOPS[id].prices = D.prices; SHOP_CASH[id] = B.cash; }
  for (const d of D.npcs) { Object.assign(d, { map: m, lookAsIs: 1, lvl: 3, per: 4 }); DEF[d.id] = d; AFF_GIFT[d.id] = d.shop ? [SHOPS[d.shop].stock[0][0], 1] : GIFT_JOB[d.job] || GIFT_JOB.drifter; }

  const inX = (x, y) => D.ext.some(([x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1);
  const B0 = M.build; M.build = function () {
    const r = B0.apply(this, arguments);
    const put = (x, y, o, v) => { const k = K(x, y); OB[k] = o; if (v === undefined) delete OVAR[k]; else OVAR[k] = v; };
    const rect = (x0, y0, x1, y1, fn) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) fn(x, y); };
    const clear = (x, y) => { const k = K(x, y); put(x, y, 0); ROAD[k] = 0; delete NODE_AT[k]; };   // 荒地上的樹石、採集點讓開
    const g = (x0, y0, x1, y1, t, road) => rect(x0, y0, x1, y1, (x, y) => { GR[K(x, y)] = t; if (road) ROAD[K(x, y)] = 1; });
    D.lay({ put, rect, clear, g, wide: (x, y, o, v) => { put(x, y, o, v); put(x + 1, y, O.WIDE); }, wall: (x0, y0, x1, y1) => rect(x0, y0, x1, y1, (x, y) => { clear(x, y); put(x, y, O.WALL_T); }),
      houses() { for (const b of D.blds) { const bi = BIDX[b.id], x1 = b.x + b.w - 1, y1 = b.y + b.h - 1;
        rect(b.x, b.y, x1, y1, (x, y) => { const k = K(x, y); ZN[k] = BIN[k] = bi; ROAD[k] = 0; GR[k] = b.floor; put(x, y, x === b.x || x === x1 || y === b.y || y === y1 ? b.wall : 0); });
        for (const [x, y, d] of b.doors) { put(x, y, O.DOOR); DOORS[K(x, y)] = Object.assign({ b: bi }, d); }
        for (const [x, y] of b.wins) put(x, y, b.wall === O.WALL_S ? O.WIN_S : O.WIN_H); } } });
    // 原本就有的燈照原樣留著（勢力據點的燈帶光色，facdress.js）
    const old = new Map(LIGHTS.map(L => [K(L.x, L.y), L])); LIGHTS.length = 0;
    for (let k = 0; k < MW * MH; k++) { const o = OB[k]; if (o && ODEF[o].l) { const L0 = old.get(k); LIGHTS.push(L0 && L0.o === o ? L0 : { x: k % MW, y: (k / MW) | 0, r: ODEF[o].l, o }); } }
    return r;
  };
  // 舊存檔：這張圖來過、沒有這幾個人的，第一拍補上；本來在這塊荒地上的人與東西若落在牆裡、屋裡，挪到市集口
  const fix = () => {
    const miss = D.npcs.filter(d => !S.ents.some(e => e.def === d.id)); if (!miss.length || (S.xc && S.xc[m])) return;
    (S.xc || (S.xc = {}))[m] = 1;
    for (const d of miss) { const e = mkNpc(d); S.ents.push(e); refreshBag(e); }
    const bad = (o) => inX(o.x, o.y) && (!passable(o.x, o.y, o) || ZN[K(o.x, o.y)] >= 0), ours = new Set(D.npcs.map(d => d.id));
    for (const e of S.ents) if (!ours.has(e.def) && !(e.k === 'npc' && ZN[K(e.x, e.y)] >= 0) && bad(e)) placeNear(e, ...D.gate);
    if (bad(P)) { placeNear(P, ...D.gate); P._path = null; }
    for (const it of S.gitems) if (bad(it)) { it.x = D.gate[0]; it.y = D.gate[1]; }
  };
  const goods = () => { for (const id in D.shops) if (!S.shops[id]) { S.shops[id] = SHOPS[id].stock.map(([i, n]) => ({ id: i, n })); shopCash(id); } };
  { const I0 = M.init; M.init = function () { I0.call(this); goods(); fix(); }; }
  { const T0 = M.tick; M.tick = function (o) { if (T0) T0(o); goods(); fix(); }; }
  // 大地圖：民居不一間一間標名字
  { const bm0 = bigMapURL; bigMapURL = function () { const hid = mapId() === m ? D.blds.filter(b => b.house) : []; hid.forEach(b => { b.n = ''; }); try { return bm0(); } finally { hid.forEach(b => { b.n = '民居'; }); } }; }
}

const XC_ZX = (function () {
  const bld = (id, n, x, y, north, o) => Object.assign({ id, n, x, y, w: 6, h: 5, wall: O.WALL_H, floor: G.WOOD, doors: [[x + (north ? 2 : 3), north ? y : y + 4, { night: 2 }]], wins: [[x + (north ? 4 : 1), north ? y : y + 4]] }, o);
  const p = (id, n, role, job, temper, look, pos, bed, sched, o, lines, warm) => Object.assign({ id, n, role, job, temper, look, pos, bed, sleep: [21, 5], sched, lines, warm }, o);
  return {
    ext: [[0, 20, 15, 56]], gate: [13, 40], prices: SHL_DATA.PRICES.zhenxi,
    where: (x, y) => (x <= 15 && y >= 20 && y <= 54 ? '西市' : ''),
    market: { rect: [0, 20, 15, 56],
      slots: [[10, 30, 1, 'food'], [6, 30, 1, 'any'], [11, 45, 1, 'goods'], [6, 45, 1, 'fresh'],
        [2, 30, 2, 'goods'], [9, 34, 2, 'any'], [3, 44, 2, 'food'],
        [5, 34, 3, 'fresh'], [12, 34, 3, 'food'], [7, 48, 3, 'goods'],
        [2, 33, 4, 'any'], [11, 48, 4, 'fresh'], [2, 47, 4, 'goods']],
      spots: [[13, 40], [9, 39], [12, 42], [8, 28], [5, 28], [12, 28], [4, 32], [8, 32], [11, 32], [8, 36], [10, 42], [5, 43], [9, 46], [5, 46], [4, 49], [10, 49]],
      night: [0, 1, 5, 6, 8] },
    blds: [bld('xc_fur', '皮貨行', 2, 22), bld('xc_bing', '餅鋪', 8, 22, 0, { floor: G.TAMP }), bld('xc_salt', '鹽棧', 2, 36, 0, { floor: G.TAMP }),
      bld('xc_zh1', '民居', 2, 50, 1, { house: 1 }), bld('xc_zh2', '民居', 8, 50, 1, { house: 1 })],
    shops: {
      xc_fur: { hours: [420, 1140], cash: 180, only: ['hide', 'hide_fine', 'beast_hide', 'snake_skin'], stock: [['hide', 4, 12], ['hide_fine', 1, 32], ['leather_t', 3, 21], ['gloves_lt', 1, 36], ['sinew', 3, 7]] },
      xc_salt: { hours: [420, 1140], cash: 200, only: ['salt'], stock: [['salt', 12, 12], ['dry_salted', 4, 9], ['r_ck_yanbai', 4, 3], ['jiang', 3, 4], ['veg_oil', 3, 4]] },
      xc_bing: { hours: [330, 1200], cash: 80, only: ['wheat', 'xsb_mai'], stock: [['bread', 12, 3], ['xsb_subing', 4, 10], ['r_ck_corn', 5, 4], ['xsb_chaomian', 6, 3], ['tea', 6, 2]] }
    },
    npcs: [
      p('xc_furk', '沙駝生', '皮貨行掌櫃', 'trader', 'stingy', { head: 'turban', hat: '#c8743c', hair: '#3a2a22', skin: 3, body: 'leather', cloth: '#7a5434', beardStyle: 'full' }, [4, 23], [3, 53], [[5, 6, 28, 1], [7, 4, 23, 0], [19, 9, 42, 2]], { shop: 'xc_fur' },
        ['皮子看毛根，根是青的才新鮮。', '北坡的狼皮厚，瘴澤的皮一股潮味。', '灰窯收皮出多少？我出得比他高。', '硝一張皮要九天，催不得。', '西牆拆的那天，我頭一個搬進來。'], ['挑張整的給你，邊上不扎手。', '下回剝皮，刀從後腿進。整張才值錢。']),
      p('xc_saltk', '冉白井', '鹽棧掌櫃', 'trader', 'alert', { head: 'cap', hat: '#2f5a7a', hair: '#4a4640', skin: 1, body: 'robe', cloth: '#4a86a0', trim: '#e8e4d8', beardStyle: 'goatee' }, [4, 37], [4, 53], [[5, 8, 42, 1], [7, 4, 37, 0], [19, 9, 45, 1]], { shop: 'xc_salt' },
        ['北郊的井鹽，一包一印，少一兩你來找我。', '鹽怕潮。南風一起，我半夜都要起來翻包。', '稅先繳過了，條子貼在牆上，你自己看。', '古馱隊的鹽白，芮家的鹽鹹，各有人愛。', '醃菜用粗的，下鍋用細的。'], ['你家的醬缸要是壞了，抓把鹽壓住，別倒。', '霜降前來買，那時候的鹽最乾。']),
      p('xc_bingk', '麥三嫂', '餅鋪掌櫃', 'trader', 'frank', { head: 'kerchief', hat: '#c8503a', hair: '#2a2420', skin: 1, body: 'apron', cloth: '#d89a38', fem: 1, blush: 1 }, [10, 23], [9, 53], [[4, 10, 23, 0], [20, 10, 28, 1]], { shop: 'xc_bing', sleep: [21, 4] },
        ['剛出爐的，燙手，你倒著手拿。', '白虎酥要起十二層，少一層軍爺都吃得出來。', '街心那口爐是我公公糊的，燒了二十年。', '芝麻我撒得多。隔壁賣炊餅的撒得少。', '天不亮就揉麵，聽見敲四更我就醒。', '出遠門帶乾餅，酥的放不住。'], ['碎的這兩塊你吃了，不算錢。', '我那口子嘴笨，餅可是他揉的。']),
      p('xc_tanner', '厲柳娘', '硝皮的', 'drifter', 'quiet', { head: 'band', hair: '#2e2620', skin: 2, body: 'apron', cloth: '#6a5a44', fem: 1 }, [7, 28], [5, 53], [[6, 7, 28, 1], [12, 9, 42, 1], [13, 7, 28, 1], [18, 10, 43, 2]], {},
        ['手上的味道洗不掉，你別湊太近。', '皮要繃緊了曬，鬆一點就皺。', '沙掌櫃出價狠，工錢倒沒欠過。', '晌午太陽最好，皮最響。'], ['這張是我自己硝的，你摸，軟不軟？', '我攢夠錢，想在這裡擺一攤皮手套。']),
      p('xc_scale', '丁滿斗', '鹽棧的秤工', 'drifter', 'mild', { head: 'hat', hat: '#8a7a50', hair: '#3a3028', skin: 2, body: 'tunic', cloth: '#7a8a94', pants: '#4a4a50', build: 'stout' }, [9, 42], [12, 53], [[6, 9, 42, 1], [12, 11, 42, 1], [13, 9, 42, 1], [18, 9, 36, 2]], {},
        ['一包六十斤，我一肩兩包。', '秤砣是官府烙過印的，做不了假。', '鹽車多半黃昏到，輪子聲老遠就聽得見。', '出汗多的人，才知道鹽值錢。'], ['肩膀借你看看，這塊繭養了八年。', '冉掌櫃夜裡翻鹽包，都是我陪著。']),
      p('xc_dough', '麥大順', '揉麵的', 'drifter', 'timid', { head: 'bald', hair: '#2a2420', skin: 0, body: 'apron', cloth: '#e0d6c0', build: 'stout', blush: 1 }, [11, 38], [11, 53], [[4, 11, 38, 1], [12, 11, 42, 1], [13, 11, 38, 1], [19, 10, 28, 1]], { sleep: [21, 4] },
        ['那個……餅還要等一會兒。', '麵要醒，人不能醒。我說反了。', '爐壁要燒到發白，餅才貼得住。', '她嗓門大，我手勁大。剛好。'], ['你等著，我給你烙個大的。', '別跟她說我把麵和稀了。'])
    ],
    lay({ put, rect, clear, g, wide, wall, houses }) {
      // 新牆：北、南各兩格厚，西面兩格；原本的西牆留著當坊牆，只拆大街那五格
      rect(2, 22, 13, 54, clear); g(0, 20, 13, 54, G.TAMP);
      wall(0, 20, 15, 21); wall(0, 22, 1, 54);
      rect(14, 38, 15, 42, clear); g(8, 39, 15, 41, G.FLAG, 1); g(14, 38, 15, 42, G.FLAG, 1);
      g(2, 28, 13, 35, G.LOESS); g(8, 36, 13, 38, G.LOESS); g(8, 42, 13, 43, G.LOESS); g(2, 42, 13, 48, G.LOESS);
      wide(0, 21, O.ZX_GTOWER, 1);   // 西北角樓
      put(14, 38, O.WIDE); put(14, 42, O.ZX_ARCHV, 0);   // 大街盡頭的牌樓
      houses();
      // 皮貨行：成捆的皮、繃著的皮、櫃檯；鹽棧：鹽包、鹽罐、大秤；餅鋪：麵案、小爐、餅架
      const counter = (x, y) => put(x, y, O.COUNTER);
      put(3, 23, O.XC_SHELF, 0); put(6, 23, O.XC_SHELF, 0); rect(3, 24, 4, 24, counter); put(6, 25, O.XC_PELTS, 2);
      put(3, 37, O.XC_SHELF, 1); put(6, 37, O.XC_SHELF, 1); rect(3, 38, 4, 38, counter); put(6, 38, O.HS_SCALE); put(6, 39, O.SACKS, 0);
      put(9, 23, O.XC_SHELF, 2); put(12, 23, O.FURNACE, 2); rect(9, 24, 10, 24, counter); put(12, 24, O.TABLE); put(12, 25, O.BARREL);
      // 民居：一排床、桌、罐
      for (const x of [3, 4, 5]) put(x, 53, O.BED); put(6, 51, O.POT); put(6, 53, O.XC_SHELF, 0); put(3, 51, O.TABLE);
      for (const x of [9, 11, 12]) put(x, 53, O.BED); put(12, 51, O.POT); put(10, 53, O.XC_SHELF, 2); put(9, 51, O.BARREL);
      // 街心：烤餅的土爐、西市的牌子
      wide(10, 36, O.XC_OVEN); put(10, 37, O.WOODPILE); wide(12, 43, O.XC_SIGNZ);
      // 幌子、皮架、鹽包、布棚、堆貨（都靠牆、靠鋪子，不佔攤位與街）
      put(2, 27, O.XC_PELTS, 0); put(3, 27, O.XC_PELTS, 3); put(7, 27, O.XC_FLAGZ, 0); put(12, 27, O.XC_FLAGZ, 2); put(13, 27, O.XC_STACK, 2);
      put(7, 41, O.XC_FLAGZ, 1); wide(2, 41, O.XC_SALT, 1);
      wide(12, 32, O.XC_SHADE, 1); put(13, 30, O.XC_STACK, 1); put(2, 35, O.XC_STACK, 3); put(13, 46, O.XC_STACK, 0); put(13, 45, O.WOODPILE); put(12, 44, O.XC_STACK, 2); put(13, 33, O.BARREL); put(2, 49, O.XC_STACK, 1); put(13, 49, O.WOODPILE);
      put(2, 42, O.XC_FLAGZ, 3); put(13, 37, O.TREE);
      for (const [x, y] of [[13, 38], [8, 43], [8, 27], [9, 30], [4, 31], [13, 44], [9, 47], [4, 47]]) put(x, y, O.LAMP);
      [[5, 32], [9, 28], [3, 28], [12, 47], [8, 46], [6, 43], [10, 42]].forEach(([x, y], i) => put(x, y, O.XC_STRAW, i % 4));
    }
  };
})();
xcTown('zhenxi', XC_ZX);
// 巡街的兩個兵：午後、入夜各多走一趟西市
DEF.zx_pat2.sched.splice(4, 0, [14, 10, 41, 3]); DEF.zx_pat1.sched.splice(2, 0, [21, 10, 41, 3]);
