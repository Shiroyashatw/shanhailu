'use strict';
/* V2-8C 鎮北城的暖市：東牆外兩塊。北塊（x81–96、y14–33，東大街北邊）是市集：北頭裘衣鋪與湯鋪、街心一口熱湯大鍋、南頭炭行，
 * 原本的東牆 y14–31 拆掉，跟東北坊連成一片；南塊（x81–95、y48–58，東南坊外、義莊南邊）是市集人家住的後巷。
 * 城門、東大街、東烽燧的路（x97）都不動。蓋法（xcTown）在 mk_zhenxi.js，圖在 art_mk_xb.js。 */
const XC_ZB = (function () {
  const bld = (id, n, x, y, north, o) => Object.assign({ id, n, x, y, w: 6, h: 5, wall: O.WALL_S, floor: G.ZB_FLOOR, doors: [[x + (north ? 2 : 3), north ? y : y + 4, { night: 2 }]], wins: [[x + (north ? 4 : 1), north ? y : y + 4]] }, o), L = ZB_LOOK;
  const p = (id, n, role, job, temper, look, pos, bed, sched, o, lines, warm) => Object.assign({ id, n, role, job, temper, look, pos, bed, sleep: [21, 5], sched, lines, warm }, o);
  return {
    ext: [[81, 14, 96, 33], [81, 48, 95, 58]], gate: [81, 31],
    where: (x, y) => (x >= 81 && x <= 96 && y >= 14 && y <= 31 ? '暖市' : x >= 81 && x <= 95 && y >= 49 && y <= 58 ? '暖市後巷' : ''),
    market: { rect: [81, 14, 96, 33],
      slots: [[87, 21, 1, 'food'], [84, 22, 1, 'goods'], [84, 29, 1, 'fresh'],
        [81, 21, 2, 'any'], [90, 22, 2, 'food'], [86, 30, 2, 'goods'],
        [84, 26, 3, 'food'], [93, 21, 3, 'fresh'], [90, 25, 3, 'any'],
        [81, 26, 4, 'goods'], [93, 25, 4, 'food'], [72, 35, 4, 'fresh']],
      spots: [[82, 31], [81, 19], [85, 19], [89, 19], [94, 19], [83, 24], [92, 20], [83, 20], [89, 27], [89, 30], [76, 30], [70, 33], [75, 36], [78, 38]],
      night: [] },   // 最後一攤擺在城門口：市集裡中間要留一條南北走得通的路。21 點起宵禁，街上不許走人，沒有夜裡的攤
    blds: [bld('xc_qiu', '裘衣鋪', 82, 14), bld('xc_tang', '湯鋪', 88, 14), bld('xc_tan', '炭行', 90, 27, 1),
      bld('xc_bh1', '民居', 82, 52, 1, { house: 1 }), bld('xc_bh2', '民居', 88, 52, 1, { house: 1 })],
    shops: {
      xc_qiu: { hours: [420, 1140], cash: 180, only: ['dh_pelt', 'hide', 'hide_fine', 'beast_hide', 'hyn_hide', 'sw3_pelt'], stock: [['dh_hat', 3, 10], ['dh_coat', 2, 34], ['dh_boots', 3, 12], ['qiu', 1, 200], ['gloves_lt', 1, 36], ['dh_pelt', 2, 20]] },
      xc_tang: { hours: [330, 1200], cash: 80, only: ['meat', 'bsx_langrou', 'ginger'], stock: [['bsx_tang', 12, 2], ['r_ck_ginger', 4, 14], ['soup_qh', 3, 19], ['r_bsx_langdun', 3, 11], ['dh_jiu', 4, 5]] },
      xc_tan: { hours: [360, 1200], cash: 100, only: ['wood', 'wood_hard', 'yzu_coal', 'dsx_tan'], stock: [['yzu_coal', 12, 3], ['dsx_tan', 8, 5], ['wood', 12, 2], ['wood_hard', 4, 5], ['tinder', 5, 3]] }
    },
    npcs: [
      p('xc_qiuk', '韋銀針', '裘衣鋪掌櫃', 'trader', 'frank', L.felt({ head: 'furcap', hat: '#c8b090', cloth: '#8a3a4a', trim: '#e8dcc0', fem: 1 }), [84, 15], [83, 55], [[5, 86, 20, 1], [7, 84, 15, 0], [19, 87, 24, 1]], { shop: 'xc_qiu' },
        ['先試領口。領口不漏風，這件才算裘。', '單狐薛家的針腳直，我的針腳密。', '袖子長一寸，手就不用揣懷裡。', '翻毛的給百姓，兵要把毛穿在裡頭。', '一件大裘縫四十天，兩百兩，不還價。'], ['你肩寬，我給你留了一塊整背的皮。', '線是我自己搓的羊筋線，凍不斷。']),
      p('xc_tangk', '佟老鍋', '湯鋪掌櫃', 'trader', 'mild', L.folk({ head: 'band', hat: '#3f5a94', body: 'apron', cloth: '#7a5a3a', hand: 'ladle', hair: '#c8c4bc', wrinkle: 1, beardStyle: 'full' }), [90, 15], [89, 55], [[4, 90, 15, 0], [20, 90, 20, 1]], { shop: 'xc_tang', sleep: [21, 4] },
        ['先喝一口再說話，舌頭都凍硬了吧。', '街心那鍋是我的，火三年沒斷過。', '羊骨敲開了熬，熬到筷子一戳就散。', '守牆的下了哨，都從我這兒領回魂。', '薑湯辣，辣得出汗就對了。'], ['碗底給你沉了塊肉，別聲張。', '我老伴走那年冬天，也是這鍋湯撐過來的。']),
      p('xc_tank', '烏長庚', '炭行掌櫃', 'trader', 'quiet', L.folk({ head: 'cap', hat: '#2a2a30', cloth: '#3a3644', skin: 3, build: 'stout', beardStyle: 'stubble' }), [94, 29], [84, 55], [[5, 93, 23, 1], [6, 94, 29, 0], [20, 87, 27, 1]], { shop: 'xc_tan' },
        ['黑炭經燒，細炭沒煙。屋裡用細的。', '炎州來的炭，走了大半年的路。', '夜裡留一道窗縫。燒炭的屋不能關死。', '一戶一冬六簍，我心裡有數。', '軍需的柴帳不歸我。我只賣炭。'], ['碎炭給你裝一包，引火好用。', '這手洗不白了。我女兒說像熊掌。']),
      p('xc_sew', '韋絨', '縫皮的', 'drifter', 'mild', L.folk({ head: 'bun', cloth: '#a87a8a', fem: 1, hand: 'basket' }), [85, 20], [86, 55], [[6, 85, 20, 1], [12, 86, 24, 1], [13, 85, 20, 1], [18, 86, 27, 1]], {},
        ['皮厚，一針要頂三下。你看我這頂針。', '姑姑嫌我縫得慢，可她從不拆我的線。', '縫好的先掛外頭凍一夜，蝨子就沒了。', '簾子放下來，棚裡比家裡還暖。'], ['你袖口開線了，過來，我給你縫兩針。', '等手藝到了，我也想有自己的招牌。']),
      p('xc_haul', '卜大柴', '送炭的', 'drifter', 'frank', L.folk({ head: 'furcap', hat: '#6e4a2e', cloth: '#4a4a52', back: 'pole', build: 'tall' }), [94, 23], [92, 55], [[5, 94, 23, 1], [12, 87, 27, 1], [13, 94, 23, 1], [18, 83, 24, 2]], {},
        ['讓讓！炭簍蹭上就是一身黑！', '東頭這塊原先是野地，狼都來過。', '雪天送炭，腳印比街還多。', '內城一天要十二簍，我走三趟。'], ['跑完這趟，請你喝湯。佟老鍋記我的帳。', '我力氣大，就是記不住門牌。']),
      p('xc_bowl', '佟三娘', '湯鋪的幫手', 'drifter', 'alert', L.folk({ head: 'kerchief', hat: '#8a3a4a', body: 'apron', cloth: '#5a7a8a', fem: 1 }), [86, 25], [91, 55], [[5, 86, 25, 0], [12, 86, 27, 1], [13, 86, 25, 0], [19, 91, 19, 1]], {},
        ['碗喝完放回來，上個月少了七個。', '鍋邊燙，小孩子站遠點看。', '我爹只管熬，錢歸我收。', '鼓響之前收鍋，巡夜的不等人。'], ['你那碗我多舀了半勺油。', '爹夜裡咳，還非要起來添火。'])
    ],
    lay({ put, rect, clear, g, wide, wall, houses }) {
      // 北塊：原本的東牆 y14–31 拆掉（鐵匠鋪、軍法處自己的牆留著），新的北、東、南牆
      rect(81, 14, 95, 31, clear); wall(81, 12, 93, 13); wall(94, 14, 96, 14); wall(96, 15, 96, 33); wall(81, 32, 95, 33);
      put(82, 33, O.ZB_GTOWER);   // 東門北邊的門樓照舊
      g(81, 14, 95, 31, G.ZB_YARD); g(80, 19, 95, 20, G.ZB_SLAB, 1); g(80, 30, 95, 31, G.ZB_SLAB, 1); g(80, 21, 80, 23, G.ZB_SLAB, 1); g(72, 23, 79, 23, G.ZB_SLAB, 1); g(72, 30, 79, 31, G.ZB_SLAB, 1); g(86, 21, 89, 29, G.ZB_SLAB);
      // 南塊：後巷。北面一段接義莊的南牆
      rect(81, 49, 93, 56, clear); wall(83, 48, 87, 48); wall(94, 49, 95, 58); wall(83, 57, 95, 58); wall(81, 57, 82, 58);
      g(81, 49, 93, 56, G.ZB_YARD); g(79, 50, 93, 50, G.ZB_SLAB, 1); g(81, 51, 81, 56, G.ZB_SLAB, 1);
      houses();
      // 裘衣鋪：皮卷架、兩件大裘、櫃檯；湯鋪：碗架、小灶、桌凳；炭行：炭架、炭堆、秤
      const counter = (x, y) => put(x, y, O.COUNTER);
      put(83, 15, O.XC_SHELF, 3); put(86, 15, O.XC_SHELF, 3); rect(83, 16, 84, 16, counter); put(86, 17, O.XC_FURS, 0);
      put(89, 15, O.XC_SHELF, 4); put(92, 15, O.FURNACE, 2); rect(89, 16, 90, 16, counter); put(92, 16, O.TABLE); put(92, 17, O.BENCH);
      put(94, 28, O.XC_SHELF, 5); rect(93, 28, 93, 29, counter); put(91, 28, O.XC_COAL, 0); put(91, 29, O.XC_COAL, 1); put(91, 30, O.XC_COAL, 0);
      for (const x of [83, 84, 86]) put(x, 55, O.BED); put(86, 53, O.ZB_BRAZIER); put(85, 55, O.XC_SHELF, 3); put(83, 53, O.TABLE);
      for (const x of [89, 91, 92]) put(x, 55, O.BED); put(92, 53, O.ZB_BRAZIER); put(90, 55, O.XC_SHELF, 4); put(89, 53, O.TABLE);
      // 街心：熱湯大鍋、兩邊炭盆
      wide(87, 25, O.XC_POT); put(86, 22, O.XC_CHAR); put(89, 24, O.XC_CHAR); put(95, 24, O.XC_CHAR); put(82, 28, O.XC_CHAR); put(94, 17, O.XC_CHAR); put(89, 31, O.XC_CHAR);
      // 暖棚、凍魚架、雪堆、炭簍、布招、風燈
      wide(94, 16, O.XC_SHED, 0); put(94, 15, O.WOODPILE); put(95, 23, O.XC_FISH, 0); put(95, 22, O.XC_FISH, 1); put(95, 20, O.XC_COAL, 0); put(95, 21, O.XC_COAL, 1); put(95, 19, O.XC_COAL, 1); put(95, 18, O.XC_FLAGB, 1);
      put(81, 18, O.XC_FLAGB, 0); put(81, 16, O.XC_FURS, 2); put(81, 15, O.XC_STACK, 0); wide(81, 24, O.XC_SHED, 1); put(81, 28, O.XC_FISH, 1); put(95, 25, O.XC_FLAGB, 2);
      wide(82, 29, O.XC_SIGNB); put(95, 26, O.XC_COAL, 0);
      for (const [x, y] of [[83, 19], [88, 19], [89, 28], [81, 29]]) put(x, y, O.XC_WLAMP);
      // 後巷：雪堆、柴、風燈
      wide(83, 49, O.XC_SNOW, 1); wide(91, 49, O.XC_SNOW, 0); put(88, 49, O.WOODPILE); put(87, 51, O.XC_WLAMP); put(93, 51, O.XC_COAL, 0);
    }
  };
})();
xcTown('zhenbei', XC_ZB);
// 巡夜兵兩個兩個走：兩點那一趟改繞進暖市（原本停在配給所門口，同一條街的北段 p1、p2 照走）
for (const [id, x] of [['zb_p3', 86], ['zb_p4', 88]]) DEF[id].sched = DEF[id].sched.map(s => (s[0] === 2 ? [2, x, 20, 1] : s));
