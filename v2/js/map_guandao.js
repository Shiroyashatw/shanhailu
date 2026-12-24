'use strict';
/* V2-CA 官道西段：灰窯原往西一個時辰的第三張戶外圖（MW×MH）。由東往西五段：東段荒坡（十里亭、里碑）、官道驛站（茶攤、天星騾車、馬棚、難民棚）、
 * 河谷（三孔石橋、南邊的淺灘）、廢烽台（夜裡有逃兵）、渡陰關（有鎮：律法照灰窯鎮，通緝兩鎮共用，在這裡被抓關進守關營房）。地與物件的畫在 art_road.js。
 * 照舊版：SHL_DATA.PLACES.duyin／yizhan、BUILDINGS.dy_*／yz_*（店名、店主、貨表、營業時段、收購）、PRICES.duyin（渡陰關行情）、SEAT_OF 與 SHL_LORE.NPC（人名、職位、台詞）、
 * SHL_LORE.VISIT（出口問話）。乘黃車（三站、票價、發車時段、颶風與紅霧潮停駛、通緝不載）、茶攤的茶與小睡、關城格局是第二版自訂。 */
const GD_ENTRY = [110, 39];
const GD_AREAS = [
  ['官道驛站', 73, 40, 14, 13],
  ['石橋', 56, 39, 5, 4],
  ['廢烽台', 46, 52, 6, 5, { nocamp: '烽台底下是逃兵的窩，躺下來等於送上門。' }],
  ['河谷', 56, 62, 9, 10],
  ['東段荒坡', 99, 48, 14, 40, { wood: '中' }],
  ['亂石灘', 2, 40, 3, 40, { nocamp: '關外的亂石灘，紅霧就是從那邊起的。' }],
  ['關前', 42, 40, 7, 12]
];
// 窩：廢烽台夜裡的逃兵（照灰窯原岔口那一窩的舊版資料：WILDS.chakou t1）
const GD_LAIRS = [lairOf({ src: ['chakou', 't1'], x: 46, y: 52, shed: [47, 51], rad: 2, night: 1 })].map(l => Object.assign(l, { label: '廢烽台' }));
const GD_LAYOUT = { 官道驛站: [], 石橋: [], 廢烽台: [], 河谷: [[O.GN_ZX, 1]], 東段荒坡: [[O.GN_ZX, 1]], 亂石灘: [], 關前: [] };
GPACE[G.FORD] = 0.5;   // 淺灘：涉水一步兩倍時間

/* ---------- 渡陰關的建築（BLD 收所有鎮的，帶 map；門一律朝南） ---------- */
const DY_BLD = [
  { id: 'dy_camp', n: '守關營房', x: 13, y: 19, w: 11, h: 8, wall: O.WALL_S, floor: G.TAMP, doors: [[18, 26, { night: 2 }], [16, 23, { always: 3, inner: 1 }]], wins: [[15, 26], [21, 26], [15, 19]], iw: [[18, 20, 18, 23], [14, 23, 18, 23]] },   // 牢房 4×3（V2-BA 從 2×2 放大）
  { id: 'dy_inn', x: 24, y: 19, w: 10, h: 8, wall: O.WALL_H, floor: G.WOOD, doors: [[28, 26, {}], [31, 22, { always: 2, room: 'r1', inner: 1 }]], wins: [[25, 26], [32, 26]], iw: [[29, 20, 29, 22], [29, 22, 32, 22]] },
  { id: 'dy_tower', x: 8, y: 30, w: 6, h: 7, wall: O.WALL_T, floor: G.STONE, doors: [[11, 36, {}]], wins: [] },
  { id: 'dy_market', x: 16, y: 30, w: 9, h: 7, wall: O.WALL_H, floor: G.WOOD, doors: [[20, 36, { night: 2 }]], wins: [[18, 36], [23, 36]] },
  { id: 'dy_smith', x: 11, y: 41, w: 9, h: 8, wall: O.WALL_S, floor: G.STONE, doors: [[15, 48, { night: 2 }]], wins: [[13, 48], [18, 48]] },
  { id: 'dy_board', x: 22, y: 41, w: 9, h: 8, wall: O.WALL_S, floor: G.TAMP, doors: [[26, 48, { night: 2 }]], wins: [[24, 48], [28, 48]] },
  { id: 'dy_store', n: '關倉', x: 13, y: 53, w: 16, h: 4, wall: O.WALL_S, floor: G.TAMP, doors: [[20, 56, { always: 2 }]], wins: [] }
];
for (const b of DY_BLD) { b.map = 'guandao'; if (!b.n) b.n = D0[b.id].name; BIDX[b.id] = BLD.length; BLD.push(b); }
const DY_RECT = [8, 18, 36, 60];   // 渡陰關（含北、南的山壁與東牆）
const DY_EXT = [[36, 22, 46, 34]];   // 第 38 批 8C：東牆往外推出去的一塊（含牆），關市廣場東邊、往鎮西的岔路西邊；中宅在裡面（home_xishan.js）
const DY_JAIL = [15, 21], DY_ROOM = [31, 21], DY_BED = [32, 20], DY_EVID = K(22, 23);

/* ---------- 店（貨表照舊版 BUILDINGS；賣價照渡陰關行情 PRICES.duyin） ---------- */
const DY_PRICES = SHL_DATA.PRICES.duyin;
const rowOf = (r) => [r[0], SHL_DATA.BASES[r[0]] ? 1 : typeof r[2] === 'number' ? r[2] : 5, r[1]];   // 舊版 [代號, 標價, 數量或稀有度] → [物品, 數量, 標價]（同 items.js）
for (const id of ['dy_market', 'dy_smith', 'dy_apoth']) {
  const B = SHL_DATA.BUILDINGS[id];
  SHOPS[id] = { n: B.name, buys: B.buys, prices: DY_PRICES, stock: (B.stock || []).filter(r => !r[3]).map(rowOf) };   // 帶聲望門檻的（精製背包要天星 25）不上架
}
SHOPS.dy_smith.stock.push(['shovel', 3, 20]);   // 鐵鏟（V2-DB 盜墓，舊版 grave_data.js 20 兩）
SHOPS.dy_inn = { n: SHL_DATA.BUILDINGS.dy_inn.name, prices: DY_PRICES, stock: [['wood', 10, SHL_DATA.CAMP.INN_WOOD]] };
{ // 驛站的天星行商（第二版叫天星騾車）：收什麼都九折；常備柴、火折、金創藥水，輪換池每天抽 5 樣（舊版 rotate 5）
  const B = SHL_DATA.BUILDINGS.yz_peddler, pool = B.pool.map(rowOf), fixed = B.fixed.map(rowOf);
  SHOPS.yz_peddler = { n: '天星騾車', buys: 'all', buyMul: B.buyMult, stock: fixed.concat(pool),
    daily: () => fixed.concat(pool.slice().sort((a, b) => strH(day() + a[0]) - strH(day() + b[0])).slice(0, B.rotate)).map(([i, n]) => ({ id: i, n })) };
}
Object.assign(SHOP_CASH, { dy_market: 400, dy_smith: 300, dy_apoth: 200, dy_inn: 60, yz_peddler: 200 });

/* ---------- 人（不在 NPCS：只在這張圖上，第一次來時產生；map 標在哪張圖） ---------- */
const GD_NPCS = (function () {
  const D = SHL_DATA, LORE = SHL_LORE.NPC, npName = (s) => s.replace(/\{np:(\w+)\}/g, (_, k) => (D.NPCS[k] || { name: '' }).name);
  // 舊版的話（招呼、見聞）照留，o.add 接在後面；o.warm 有給就換掉舊的熟人話（第 36 批，人設在 xsb_talk.js）
  const old = (id, temper, o) => { const seat = D.SEATS[D.SEAT_OF[id]], L = LORE[id], { add, ...r } = o;
    return Object.assign({ id, n: D.NPCS[id].name, role: seat.title, job: seat.smell, temper, lines: L.greet.concat(L.chat).map(npName).concat(add || []),
      warm: L.greetFav ? [L.greetFav.known, L.greetFav.grace] : undefined }, r); };
  const folk = (id, role, job, sex, temper, o) => Object.assign({ id, n: NPC_GEN.nameOf(id, job, sex), role, job, temper, lines: NPC_GEN.folkLines(job, temper) }, o);
  const SOLDIER = (skin, o) => Object.assign({ head: 'helmet', hair: '#333', body: 'armor', cloth: '#3e4654', skin }, o);
  const L = (lvl, per, o) => Object.assign({ lvl, per, map: 'guandao' }, o);
  const guard = (id, sex, temper, skin, o) => folk(id, '守關兵', 'soldier', sex, temper, L(9, 5, Object.assign({ look: SOLDIER(skin), guard: 1, brave: 1 }, o)));
  return [
    // 驛站
    old('np_zhang', 'frank', L(2, 4, { look: { head: 'bald', hair: '#9a948a', skin: 1, body: 'apron', cloth: '#6a5a44' }, pos: [71, 34], bed: [73, 31], sleep: [21, 5], sched: [[5, 71, 34, 1]], tea: 1, add: ['鞋底是紅泥，北郊下來的吧？', '鹽一斤漲到九文了，你背的不是鹽吧？'], warm: ['老規矩，粗茶一碗。', '恩公來了，茶我泡新的。', '坐裡邊。這壺不收錢，聽我說兩句。'] })),
    old('np_ma', 'stingy', L(4, 5, { look: { head: 'hat', hair: '#3a3028', skin: 2, body: 'tunic', cloth: '#2f4a7a', hat: '#a8955c', pants: '#3a3540' }, pos: [73, 42], bed: [74, 44], sleep: [22, 6], sched: [[6, 73, 42, 1]], shop: 'yz_peddler', brave: 1, add: ['駝背張那茶兌了三回水，您可別在那歇。', '賈掌櫃坐著賺，我跑斷腿賺。您說該跟誰買？'], warm: ['熟人了，不說虛的，這件進價三兩。', '好貨我先藏著，留給您。', '這位爺……算了，叫您一聲兄弟。'] })),
    folk('yz_ref1', '逃難的人', 'drifter', 'm', 'timid', L(2, 3, { look: { head: 'short', hair: '#3a3028', skin: 2, body: 'tunic', cloth: '#5a5048', pants: '#3a3540' }, pos: [64, 48], bed: [63, 46], sleep: [20, 5], sched: [[5, 65, 49, 3], [11, 68, 41, 2], [15, 65, 51, 2]], lines: ['我、我就撿點破爛，不偷的。', '喬嫂的男人？我、我好像見過，好像。', '驛站的餿飯，駝背張讓我倒，我就吃。', '官道南邊那條溝，夜裡有人哭。'], warm: ['你給過我餅。我、我記得。', '這個給你，河邊撿的，亮亮的。'] })),
    folk('yz_ref2', '逃難的人', 'herb', 'f', 'mild', L(1, 3, { look: { head: 'bun', hair: '#2a2420', skin: 1, body: 'dress', cloth: '#6a5a4a' }, pos: [67, 51], bed: [68, 46], sleep: [20, 5], sched: [[6, 67, 52, 2]], lines: ['河谷那邊有薰草，聞著像蘼蕪。苦參收。', '一簍止血草，換兩頓飯。', '我男人在南邊挖井，說好秋天來接。', '別往廢烽台那邊採，逃兵在底下。'], warm: ['今天採多了，分你一把。', '採藥的好地方，我只告訴你。'] })),
    // 渡陰關六位：店主、酒保、郎中、守關老卒、軍械匠、百夫長
    old('np_jia', 'stingy', L(4, 6, { look: { head: 'beard', hair: '#4a4038', skin: 0, body: 'robe', cloth: '#2f4a7a', trim: '#d9b45a' }, pos: [18, 32], bed: [22, 31], sleep: [22, 6], sched: [[6, 18, 32, 1]], shop: 'dy_market', add: ['鎮西總號又來要帳。帳是清的，路不好走。', '老葛的酒？敝號帳上沒有這一項。'], warm: ['自家人，這件不入帳，價錢您說。', '貴客來了，後頭有新到的，先給您看。', '敝號記著您。這話不是客套。'] })),
    old('np_ge', 'frank', L(3, 5, { look: { head: 'bald', hair: '#888', skin: 2, body: 'apron', cloth: '#7a5a3a' }, pos: [26, 21], sched: [[0, 26, 21, 1]], shop: 'dy_inn', inn: 1, add: ['丁老七那壺我留著。別碰。', '喬嫂那半碗粥，是我放的。別說出去。'], warm: ['老樣子？', '恩公的碗，我單獨洗。坐。', '想知道哪條路好走？坐下，酒錢免了。'] })),
    old('np_kushen', 'mild', L(3, 4, { look: { head: 'hood', hair: '#555', skin: 3, body: 'robe', cloth: '#5d6a3a', trim: '#3f4a2a' }, pos: [27, 33], bed: [9, 25], sleep: [21, 6], sched: [[6, 27, 33, 0], [20, 10, 27, 1]], shop: 'dy_apoth', add: ['溫姑嫌我只記不治。總得有人記。', '你身上有薰草味，河谷採的？我收。'], warm: ['哦，是你。坐，等我寫完這一行。', '恩公。這一行我不寫了，你先說。', '我本子上有一頁是你，別怕，是好的。'] })),
    old('np_ding', 'quiet', L(7, 6, { look: SOLDIER(1, { head: 'beard', hair: '#bbb', cloth: '#4a4a3a' }), pos: [10, 33], sched: [[0, 10, 33, 1]], tower: 1, brave: 1, add: ['捐輸按例，一磚三兩。修完這面，三年。', '韓百夫長年輕。那一夜他不在。'], warm: ['又是你。上來吧，扶好。', '恩公。城樓上風大，這邊背風。', '十二個。天清，我指給你看落在哪。'] })),
    old('np_yan', 'hot', L(8, 3, { look: { head: 'long', hair: '#2a2420', skin: 2, body: 'apron', cloth: '#4a3a32' }, pos: [14, 44], bed: [18, 46], sleep: [22, 5], sched: [[5, 14, 44, 1]], shop: 'dy_smith', brave: 1, add: ['奚磚三座爐，燒不透一塊好鐵。別拿來比。', '火候差一口氣，刀就脆一分。記住。'], warm: ['你那把刀該磨了，拿來。', '恩公的活，我先做。說吧。', '放下，明早來拿。錢下回再說。'] })),
    old('np_han', 'alert', L(9, 5, { look: SOLDIER(0, { head: 'short', body: 'armor', cloth: '#8a3a2a' }), pos: [26, 44], bed: [29, 42], sleep: [22, 6], sched: [[6, 28, 38, 3], [8, 26, 44, 1], [17, 30, 38, 3]], brave: 1, add: ['霍青收錢教人，我收命。你挑一個。', '營外那排，第三個是我帶出去的。'], warm: ['站得比上回直。說吧，什麼事。', '你那份戰果，我記在冊子上了。', '軍糧分你一份。別聲張。'] })),
    old('np_refugee', 'timid', L(1, 3, { n: '喬杏', look: { head: 'bun', hair: '#4a4038', skin: 1, body: 'dress', cloth: '#5a4a3a' }, pos: [10, 27], bed: [11, 25], sleep: [21, 5], sched: [[5, 10, 27, 2], [9, 30, 38, 2], [13, 10, 27, 2]], add: ['阿根說他見過藍布衫。阿根什麼都說見過。', '老葛嘴兇，粥是熱的。'], warm: ['你還記得幫我看？我給你補補袖子吧。', '今天我不問了。你坐，歇會兒。', '他要是回來，我第一個告訴你。'] })),
    // 守關兵：東門兩名站崗（作息一筆＝城門）；營房兩名看牢（作息寫兩筆，不算城門）；夜巡兩名帶提燈；關樓一名哨兵
    guard('dy_g1', 'm', 'alert', 0, { pos: [37, 37], sched: [[0, 37, 37, 0]], lines: ['路引拿出來。沒有就等著。', '上頭說了，入夜不放人。', '擔子裡是什麼？按例要看。'] }),
    guard('dy_g2', 'm', 'hot', 2, { pos: [37, 40], sched: [[0, 37, 40, 0]], lines: ['排隊！說了排隊！', '不歸我管，找上頭去。', '關稅？那是白虎的事，我們只看路引。'] }),
    guard('dy_g3', 'm', 'quiet', 1, { pos: [18, 24], sched: [[0, 18, 24, 1], [12, 18, 24, 1]], lines: ['牢裡的別搭話。', '嗯。關著三個。', '……鑰匙不在我這兒。'] }),
    guard('dy_g4', 'f', 'alert', 3, { pos: [20, 24], sched: [[0, 20, 24, 1], [12, 20, 24, 1]], lines: ['探監？等明早會客的時辰。', '送牢飯的不許帶刀。', '他說他冤。每個都說。'] }),
    guard('dy_p1', 'm', 'frank', 1, { pos: [25, 38], bed: [18, 20], sleep: [7, 19], lantern: 1, sched: [[19, 30, 38, 5], [22, 18, 50, 5], [1, 30, 28, 4], [4, 20, 38, 6]], lines: ['夜裡別往後巷鑽，鬼市的人不認人。', '提燈借你照照，前頭有坑。', '巡完這圈，老葛那兒喝一碗。'] }),
    guard('dy_p2', 'm', 'alert', 2, { pos: [20, 50], bed: [19, 20], sleep: [7, 19], lantern: 1, sched: [[19, 15, 50, 5], [22, 30, 28, 4], [1, 20, 38, 6], [4, 22, 58, 5]], lines: ['誰？站住，臉轉過來。', '後巷那幾個攤，上頭說不歸我們管。', '天亮前最容易出事。'] }),
    guard('dy_sentry', 'm', 'quiet', 0, { pos: [9, 32], sched: [[0, 9, 32, 0], [12, 9, 32, 0]], lines: ['關外沒動靜。', '丁老七在樓上。別吵他。', '霧近了半里。'] }),
    // 街上的人：下了哨的兵、兩個小販、跑腿的；夜裡大多回去睡（留一個在酒肆）
    folk('dy_s1', '下哨的兵', 'soldier', 'm', 'frank', L(6, 4, { look: SOLDIER(2, { head: 'short' }), pos: [30, 39], bed: [20, 20], sleep: [22, 6], sched: [[6, 30, 39, 4], [12, 27, 28, 3], [17, 29, 24, 2]], brave: 1, lines: ['下哨了！走，老葛那兒去。', '站了六個時辰，腿是別人的。', '餉晚了三天，上頭說路上耽擱。'] })),
    folk('dy_s2', '下哨的兵', 'soldier', 'm', 'hot', L(6, 4, { look: SOLDIER(0, { head: 'short' }), pos: [27, 24], bed: [21, 20], sleep: [4, 12], sched: [[12, 33, 33, 3], [17, 27, 24, 2]], brave: 1, lines: ['別擋道，我要睡覺。', '又是夜哨。輪了三回了。', '嚴鐵娘修的槍，比我爹還靠得住。'] })),
    folk('dy_v1', '賣餅的', 'trader', 'f', 'mild', L(2, 4, { look: { head: 'bun', hair: '#2e2a28', skin: 0, body: 'apron', cloth: '#a8683f' }, pos: [24, 39], bed: [9, 21], sleep: [20, 6], sched: [[6, 24, 39, 1]], lines: ['鹽餅一文兩個，過關的都要。', '閔車轍的柴又漲了，我的餅可不能漲。', '天亮前烙一百個，晌午就沒了。', '當兵的賒帳，我記在牆上。'], warm: ['熱的，剛出鍋。拿著，不收錢。', '留了兩個鹽多的給你。'] })),
    folk('dy_v2', '賣柴的', 'trader', 'm', 'stingy', L(3, 3, { look: { head: 'hat', hair: '#333', skin: 2, body: 'tunic', cloth: '#5a6a4a', hat: '#8a7a52' }, pos: [33, 50], bed: [11, 21], sleep: [20, 6], sched: [[6, 33, 50, 1]], lines: ['一捆三文。山上砍的不要力氣？', '廖家烙餅的嫌我柴貴，她不買試試。', '封山那年，一捆賣到十文。', '濕柴？曬兩天就乾了。'], warm: ['挑捆乾的給你。別說是我挑的。', '多給你一根。就一根。'] })),
    folk('dy_run', '跑腿的', 'kid', 'm', 'frank', L(2, 3, { look: { head: 'short', hair: '#222', skin: 1, body: 'tunic', cloth: '#6a5a3a', pants: '#3a3540' }, pos: [20, 28], bed: [22, 20], sleep: [21, 5], lively: 1, sched: [[5, 20, 28, 8], [10, 22, 50, 8], [15, 30, 38, 6]], lines: ['我替老葛跑腿，一趟一文！', '鬼市的人說話只說半句，好怪。', '丁爺爺樓上看得到霧！', '我以後要當驛丞，騎馬跑。'] }))
  ];
})();
// 乘黃車與驛丞（四站各一位：灰窯南門外、官道驛站、渡陰關東門外在灰窯原與官道，鎮西東口關外在鎮西城；驛站的院子、馬廄在 mount.js stationPlace）
const COACH_STOPS = {
  hy: { map: 'wild', n: '灰窯驛站', town: '灰窯鎮', ic: 'n_town', cart: [87, 45], sign: [86, 44], drv: [89, 46], arr: [86, 46] },
  yz: { map: 'guandao', n: '官道驛站', town: '官道驛站', ic: 'n_station', cart: [77, 43], sign: [79, 42], drv: [76, 42], arr: [77, 41] },
  dy: { map: 'guandao', n: '渡陰驛站', town: '渡陰關', ic: 'n_gate', cart: [42, 43], sign: [44, 42], drv: [41, 42], arr: [42, 41] },
  zx: { map: 'zhenxi', n: '鎮西驛站', town: '鎮西城', ic: 'n_town', cart: [101, 43], sign: [103, 42], drv: [100, 42], arr: [101, 41] }
};
const COACH_ORDER = ['hy', 'yz', 'dy', 'zx'];   // 官道上由東往西，鎮西在渡陰關北邊的岔路上
// 兩站之間 [票價, 時辰]：官道上一段 6 兩一個時辰；往鎮西走石橋西頭的岔路，渡陰到鎮西三個時辰（第二版自訂，V2-MB）
const COACH_LEGS = { 'hy-yz': [6, 1], 'yz-dy': [6, 1], 'hy-dy': [10, 2], 'dy-zx': [14, 3], 'yz-zx': [18, 4], 'hy-zx': [22, 5] };
const COACH_FARE = {}; for (const k in COACH_LEGS) COACH_FARE[k] = COACH_LEGS[k][0];
const COACH_HOURS = [7, 17];   // 發車：07:00 到 17:00（含）
// 四站驛丞各說各的（第 36 批）：灰窯那站照舊；官道、渡陰兩站互相嫌對方誤點；鎮西那站跟驛丞牛錨泊分管車與馬
const COACH_LINES = {
  hy: ['乘黃車，官道上一站六兩；往鎮西遠，貴些。上車就睡，醒了就到。', '颶風、紅霧潮的日子不跑車，馬不肯走。', '吃官司的人我們不載，別為難我。', '馬廄裡的馬是驛站的，要騎自己買一匹。', '城裡不許騎馬，馬拴在外頭的樁上，丟不了。'],
  yz: ['乘黃車，一站六兩。往鎮西遠，貴些。', '颶風、紅霧潮的日子不跑，馬不肯走。', '吃官司的不載，別為難我。', '渡陰那頭的阿稻，又說是我誤點。'],
  dy: ['到鎮西三個時辰，十四兩。坐穩了。', '城裡不許騎馬，拴外頭樁上，丟不了。', '颶風、紅霧潮不跑。馬比人懂。', '尚阿發那頭老誤點，賴到我身上。'],
  zx: ['回渡陰十四兩，三個時辰。', '城裡規矩多，馬拴外頭，別牽進城門。', '颶風、紅霧潮不跑車。', '驛丞只管換馬，車歸我們乘黃管。']
};
GD_NPCS.push(...COACH_ORDER.map((s, i) => { const c = COACH_STOPS[s]; return { id: 'coach_' + s, n: NPC_GEN.nameOf('coach_' + s, 'drifter', 'm'), role: '驛丞', job: 'drifter', temper: 'frank', lvl: 4, per: 4,
  look: { head: 'hat', hair: '#3a3028', skin: i, body: 'tunic', cloth: '#a87a2a', hat: '#e0b040', pants: '#3a3540' }, pos: c.drv, sched: [[0, c.drv[0], c.drv[1], 0]], coach: s, map: c.map,
  lines: COACH_LINES[s] || COACH_LINES.hy }; }));
for (const d of GD_NPCS) { DEF[d.id] = d; AFF_GIFT[d.id] = d.shop ? [SHOPS[d.shop].stock[0][0], 1] : GIFT_JOB[d.job] || GIFT_JOB.drifter; }

/* ---------- 驛站茶攤（第二版自訂：粗茶 2 兩、長凳小睡 2 兩兩個時辰；05–20 照舊版茶攤的營業時段） ---------- */
const YZ = { tea: 2, nap: 2 };
const teaOpen = () => TM.inHours(TM.hoursOf(SHL_DATA.BUILDINGS.yz_tea), S.t);
function teaCheck(e) {
  const R = LAWS.refuse, W = LAWS.why, name = DEF[e.def].n;
  if (!teaOpen()) return `${name}：「爐子封了，明早五更再來。」`;
  if ((P.wanted || 0) >= 3) return fill(R.official, { name, why: P.wanted >= 4 ? W.t4 : W.t3 });
  if (kTier(P.karma) === 'xiong') return fill(R.shop, { name, why: W.xiong });   // 舊版茶攤照藥鋪、鐵鋪：兇名不做生意
  return '';
}
function teaDrink(e) {
  const no = teaCheck(e); if (no) return log(no, 'npc');
  if (P.gold < YZ.tea) return log('銀兩不夠。', 'bad');
  P.gold -= YZ.tea; P.fat = Math.max(0, P.fat - 10); P.sat = Math.min(100, P.sat + 10);
  log(`${DEF[e.def].n}倒了一碗粗茶給你。茶又苦又燙，喝下去整個人醒了一半。疲累 −10、飽食 +10。`, 'good'); endTurn(10);
}
function teaNap(e) {
  const no = teaCheck(e); if (no) { log(no, 'npc'); return false; }
  if (P.gold < YZ.nap) { log('銀兩不夠。', 'bad'); return false; }
  P.gold -= YZ.nap; const f0 = P.fat;
  P._away = 1; passTime(120, { sleep: 1, safe: 1 }); P._away = 0;
  P.fat = Math.max(0, f0 - 20); log('你在茶攤的長凳上躺了 2 小時，醒來時壺裡的水又開了。疲累 −20。', 'good'); UI.refresh();
  return true;
}
// 關樓的丁老七：問獸潮（灰窯原的獸潮，關上聽得到消息）
const tideAsk = () => `${DEF.np_ding.n}：「灰窯原那邊的動靜，關上也聽得到。${tideRumor()}」`;

/* ---------- 乘黃車（第二版自訂）：三站，07–17 發車，颶風、紅霧潮來襲的日子停駛，通緝不載；上車一段一個時辰，路上不出事、不看負重 ---------- */
const coachHere = (e) => DEF[e.def].coach;
const coachLeg = (a, b) => { const L = COACH_LEGS[a + '-' + b] || COACH_LEGS[b + '-' + a]; return { fare: L[0], hours: L[1] }; };
function coachWhy() {
  const ev = SHL_TIME.wxEventAt(S.t);
  if (ev && ev.phase === 'strike' && (ev.kind === 'typhoon' || ev.kind === 'redmist')) return ev.kind === 'typhoon' ? '颶風天，今天不跑車' : '紅霧潮來了，今天不跑車';
  const h = hour(); if (h < COACH_HOURS[0] || h > COACH_HOURS[1]) return `收車了，明早 ${String(COACH_HOURS[0]).padStart(2, '0')}:00 發車`;
  if ((P.wanted || 0) > 0) return '吃著官司，車把式不載';
  return '';
}
// 個別路段走不走得了（全線的原因在 coachWhy）：回原因或 ''；春汛斷橋包這個（evt_flood.js）
function coachLegWhy(from, to) { return ''; }
// 這一段要不要過官道的石橋：石橋在官道驛站與渡陰驛站之間，往鎮西走石橋西頭的岔路，所以灰窯、官道驛站在東岸，渡陰、鎮西在西岸
const coachBridge = (a, b) => ['hy', 'yz'].includes(a) !== ['hy', 'yz'].includes(b);
const coachNote = () => coachWhy() || `${String(COACH_HOURS[0]).padStart(2, '0')}–${COACH_HOURS[1]} 發車`;
// 馬一起上車的加價（mount.js；沒有馬或馬不在這站時是 0）
const coachHaul = (from) => (typeof mountHaul === 'function' ? mountHaul(from) : 0);
// 選目的地：每個城鎮一格（名字、票價、要多久）；不能去的灰掉並寫原因
function coachMenu(e) {
  const from = coachHere(e), name = DEF[e.def].n;
  openPanel({ e, render() {
    const why = coachWhy(), haul = coachHaul(from);
    const cells = COACH_ORDER.map(s => {
      const c = COACH_STOPS[s], L = s === from ? null : coachLeg(from, s), cost = L ? L.fare + haul : 0;
      const no = !L ? '你在這裡' : why || coachLegWhy(from, s) || (P.gold < cost ? '銀兩不夠' : '');
      return `<button class="cg${s === from ? ' here' : ''}" type="button" data-act="go" data-arg="${s}"${no ? ' disabled' : ''}><img src="${icoURL(c.ic)}" alt=""><b>${c.town}</b>`
        + (L ? `<span>${cost} 兩${haul ? `<small>（含馬 ${haul}）</small>` : ''}</span><span>約 ${L.hours} 小時</span>` : '<span>　</span><span>　</span>') + `<em>${no}</em></button>`;
    }).join('');
    return { title: '乘黃車・往哪裡', cls: 'coach', body: `<p class="say">${hl(why ? `${name}：「${why}。」` : `${name}：「上哪兒？${haul ? '馬也一起拉過去。' : ''}」`)}</p><div class="cgrid">${cells}</div>` };
  }, on: { go(s) { coachGo(from, s); } } });
}
function coachGo(from, to) {
  if (S.over || S.arrest) return false;
  const why = coachWhy() || coachLegWhy(from, to), L = coachLeg(from, to), haul = coachHaul(from);
  if (why) { log(why + '。', 'bad'); return false; }
  if (P.gold < L.fare + haul) { log('銀兩不夠。', 'bad'); return false; }
  P.gold -= L.fare + haul; headClose(); closePanel();
  coachScene();
  P._away = 1; passTime(L.hours * 60, { safe: 1, fat: 0 }); P._away = 0;   // 坐車不累、路上不跑戰鬥
  if (S.over) return false;
  const c = COACH_STOPS[to];
  if (mapId() !== c.map) gotoMap(c.map, c.arr[0], c.arr[1]); else { P.x = c.arr[0]; P.y = c.arr[1]; P._path = null; }
  unstick();
  if (haul && typeof mountArrive === 'function') mountArrive(to);   // 馬拴到這一站的拴馬樁（mount.js）
  log(`車輪轆轆，搖了約 ${L.hours} 小時，到了${c.n}。${haul ? '馬拴在驛站的拴馬樁上。' : ''}`, 'sys'); save(); UI.refresh();
  return true;
}
// 過場：畫面轉暗，車輪聲的字，再亮起來（只是畫面；時間、換圖在 coachGo 裡一次做完）
function coachScene() {
  const el = document.createElement('div');
  el.style.cssText = 'position:fixed;inset:0;background:#0c0a10;color:#e8dcc0;display:flex;align-items:center;justify-content:center;font-size:22px;letter-spacing:.3em;z-index:9999;opacity:0;transition:opacity .4s;pointer-events:none';
  el.textContent = '轆轆……轆轆……'; document.body.appendChild(el);
  const ms = window.ACT_FAST ? 0 : 1;
  requestAnimationFrame(() => { el.style.opacity = '1'; });
  setTimeout(() => { el.textContent = '車輪壓過官道的石子，一路往' + (P.x < 60 && mapId() === 'guandao' ? '西' : '前') + '。'; }, 600 * ms);
  setTimeout(() => { el.style.opacity = '0'; }, 1400 * ms);
  setTimeout(() => el.remove(), 1900 * ms + 50);
}
// 灰窯原那一站的車把式：開局、讀舊存檔都補上（maps.js mapTick、mapLoad）
function coachSync() {
  for (const s of COACH_ORDER) { const c = COACH_STOPS[s], id = 'coach_' + s; if (c.map !== mapId() || S.ents.some(e => e.def === id)) continue;
    const e = mkNpc(DEF[id]); refreshBag(e); placeNear(e, c.drv[0], c.drv[1]); S.ents.push(e); }
}
// 生成函式叫：這張圖上的候車處（車、牌子；周圍清空）
function coachPlace(id) {
  for (const s of COACH_ORDER) { const c = COACH_STOPS[s]; if (c.map !== id) continue;
    for (let y = c.cart[1] - 1; y <= c.cart[1] + 1; y++) for (let x = c.cart[0] - 1; x <= c.cart[0] + 2; x++) if (inb(x, y)) { OB[K(x, y)] = 0; if (id === 'wild' && GR[K(x, y)] === G.GRASS) GR[K(x, y)] = G.PATH; }
    if (id === 'wild') for (let y = c.cart[1] - 1; y <= c.cart[1] + 1; y++) if (GR[K(c.cart[0] - 2, y)] === G.GRASS) GR[K(c.cart[0] - 2, y)] = G.PATH;   // 接到南門外的路
    for (const p of [c.sign, c.drv, c.arr]) OB[K(p[0], p[1])] = 0;
    OB[K(c.cart[0], c.cart[1])] = O.COACH; OB[K(c.cart[0] + 1, c.cart[1])] = O.WIDE; OB[K(c.sign[0], c.sign[1])] = O.CSIGN; OVAR[K(c.cart[0], c.cart[1])] = 0; }
}
const coachDriverNear = (x, y) => S.ents.find(e => !e.dead && e.k === 'npc' && DEF[e.def].coach && mdist(e, { x, y }) <= 3);
Object.assign(ODEF[O.COACH], {
  use(x, y) { const e = coachDriverNear(x, y); if (e) coachMenu(e); else UI.info('乘黃車', '車把式不在，車停著。'); },
  hint(k, x, y) { return { how: '撞上去', act: '乘黃車', t: '', st: coachWhy(), off: !!coachWhy() }; }
});
Object.assign(ODEF[O.CSIGN], {
  use() { UI.info('乘黃車', `「乘黃車」\n灰窯—官道驛站—渡陰關—鎮西城，四站互通\n官道上一站 ${COACH_FARE['hy-yz']} 兩、約 1 小時；渡陰往鎮西 ${COACH_FARE['dy-zx']} 兩、約 3 小時。\n馬可隨車，加 ${typeof MOUNT !== 'undefined' ? MOUNT.haul : 4} 兩。\n每日 07:00 至 17:00 發車。颶風、紅霧潮停駛。\n吃官司者恕不載客。`); },
  hint() { return { how: '撞上去', act: '看牌子', t: '', st: '', off: false }; }
});

/* ---------- 物件的用法與提示 ---------- */
const GD_READ = {
  [O.MILE]: ['里碑', '「東距灰窯鎮十里　西距渡陰關三十里」\n碑腳被車輪磕掉了一角。'],
  [O.NOTICE]: ['告示', '「奉州府令：凡過關貨物，按值抽一；鹽、鐵加倍。私販者，貨沒官，人杖八十。」\n旁邊一張舊的被撕了一半，只剩「……人自負」三個字。'],
  [O.ROSTER]: ['名冊牆', '牆上釘滿了紙條，每一張寫著一個名字、一個日子，有的後面畫了圈，有的打了叉。\n最底下那一層已經爛得看不出字了。'],
  [O.CARVE]: ['刻字石', '石面上刻著兩行字，筆畫深得能放進一根手指：\n「出關者，自記姓名。」\n底下密密麻麻刻滿了名字，越往下越淺。'],
  [O.DBOARD]: ['募兵榜', '榜上什麼都沒貼，只剩一圈釘痕和撕剩的紙角。\n韓百夫長說，募兵的事等軍令下來再說。'],
  [O.BEACON]: ['烽燧', '燒得焦黑的火盆，盆底結著一層硬殼。最後一次點起來是什麼時候，沒人記得了。'],
  [O.SGATE]: ['封死的關門', '朝外的大門用鐵條釘死了。守門的兵看了你一眼：「出關要軍令。」'],
  [O.MULECART]: ['天星騾車', '馬六的騾車。騾子拴在車後，正低頭嚼草。買賣找馬六。']
};
for (const id in GD_READ) Object.assign(ODEF[id], {
  use() { UI.info(GD_READ[id][0], GD_READ[id][1]); },
  hint() { return { how: '撞上去', act: +id === O.SGATE ? '出關' : '看', t: '', st: +id === O.SGATE ? '出關要軍令' : '', off: +id === O.SGATE }; }
});

/* ---------- 生成 ---------- */
// 山壁：北緣、南緣（往東退開），河谷那一段往南深
const gdNorth = (x) => x <= 37 ? 18 : 18 + Math.round(5 * vnoise(x / 7, 0, 701));
const gdSouth = (x) => x <= 37 ? 60 : Math.round(65 + 4 * vnoise(x / 6, 0, 702) + Math.max(0, 9 - Math.abs(x - 56)) * .9);
const gdRiver = (y) => 55.5 + (y < 33 || y > 46 ? 2 * Math.sin((y - 46) * .15) : 0);
function buildGuandao() {
  GR = new Uint16Array(MW * MH).fill(G.STEPPE); OB = new Uint16Array(MW * MH); ROAD = new Uint8Array(MW * MH); ZN = new Int16Array(MW * MH).fill(-1); BIN = new Int16Array(MW * MH).fill(-1);
  const put = (x, y, o) => { if (inb(x, y)) OB[K(x, y)] = o; };
  const wide = (x, y, o) => { put(x, y, o); put(x + 1, y, O.WIDE); };
  const gset = (x, y, g) => { if (inb(x, y)) GR[K(x, y)] = g; };
  const rect = (x0, y0, x1, y1, fn) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inb(x, y)) fn(x, y); };
  const cont = (x, y, o, lock, z, extra) => { put(x, y, o); CONT_INIT[K(x, y)] = Object.assign({ items: contItems(z, extra), lock, z }, extra || {}); };
  const blobAt = (cx, cy, rx, ry, x, y, sd) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + (vnoise(x / 3, y / 3, sd) - .5) * .6 < 1;   // 邊緣打亂的橢圓（踩實的空地）
  const sign = (x, y, t) => { put(x, y, O.SIGN); SIGNS[K(x, y)] = t; };
  // 地：亂石灘、山壁下的石灘、河、淺灘
  rect(0, 0, 4, MH - 1, (x, y) => gset(x, y, G.SCREE));
  for (let x = 5; x < MW; x++) { const n = gdNorth(x), s = gdSouth(x); for (let y = 0; y < MH; y++) if (y <= n || y >= s) { gset(x, y, G.SCREE); if (y < n || y > s || x <= 36) put(x, y, O.CLIFF); else if (h2(x, y, 703) < .5) put(x, y, O.ROCK); } }
  for (let y = 0; y < MH; y++) { const c = gdRiver(y); for (let x = Math.round(c - 3); x <= Math.round(c + 2); x++) { gset(x, y, G.WATER); put(x, y, 0); } }
  for (let y = 62; y <= 64; y++) for (let x = 0; x < MW; x++) if (GR[K(x, y)] === G.WATER) gset(x, y, G.FORD);
  // 關牆（三格厚，北、南伸進山壁）與封死的關門
  rect(5, 14, 7, 64, (x, y) => put(x, y, O.WALL_T));
  rect(7, 38, 7, 40, (x, y) => { put(x, y, O.SGATE); OVAR[K(x, y)] = y - 38; });
  // 渡陰關：夯土地；主街、廣場鋪石板；東牆（城門四格寬）
  rect(8, 19, 35, 59, (x, y) => { gset(x, y, G.TAMP); put(x, y, 0); });
  rect(8, 37, 36, 40, (x, y) => gset(x, y, G.FLAG)); rect(25, 30, 35, 36, (x, y) => gset(x, y, G.FLAG));
  rect(36, 18, 36, 60, (x, y) => { if (y < 37 || y > 40) put(x, y, O.WALL_S); });
  rect(8, 18, 35, 18, (x, y) => put(x, y, O.CLIFF)); rect(8, 60, 36, 60, (x, y) => put(x, y, O.CLIFF));
  // 建築
  for (const b of DY_BLD) {
    const bi = BIDX[b.id], x1 = b.x + b.w - 1, y1 = b.y + b.h - 1;
    rect(b.x, b.y, x1, y1, (x, y) => { ZN[K(x, y)] = bi; BIN[K(x, y)] = bi; gset(x, y, b.floor); put(x, y, x === b.x || x === x1 || y === b.y || y === y1 ? b.wall : 0); });
    for (const [ax, ay, bx, by] of b.iw || []) rect(ax, ay, bx, by, (x, y) => put(x, y, b.wall));
    for (const [x, y, d] of b.doors) { put(x, y, O.DOOR); DOORS[K(x, y)] = Object.assign({ b: bi }, d); }
    for (const [x, y] of b.wins) put(x, y, b.wall === O.WALL_S ? O.WIN_S : O.WIN_H);
  }
  const Z = BIDX;
  // 守關營房：牢房（草床、便桶、北牆高窗）、營床、公案、證物箱、兵器架
  put(14, 20, O.BED); put(14, 21, O.JL_PAIL);
  for (const x of [19, 20, 21, 22]) put(x, 20, O.BED);
  put(19, 23, O.TABLE); put(20, 23, O.TABLE); put(22, 25, O.BARREL); put(14, 25, O.RACK); put(14, 24, O.RACK);
  cont(22, 23, O.CHEST, 3, Z.dy_camp, { evid: 1 });
  // 關下酒肆：櫃台、爐、酒罈；客房（西邊那間可租）
  rect(25, 22, 27, 22, (x, y) => put(x, y, O.COUNTER)); put(25, 20, O.FURNACE); put(27, 20, O.BARREL); put(28, 20, O.BARREL);
  put(32, 20, O.BED); cont(30, 20, O.CABINET, 0, Z.dy_inn, { free: 1 });
  put(25, 25, O.TABLE); put(26, 25, O.CHAIR); put(32, 24, O.TABLE); put(32, 25, O.CHAIR); put(31, 24, O.CHAIR); put(29, 23, O.CANDLE);
  cont(32, 23, O.CHEST, 3, Z.dy_inn);
  // 關樓：丁老七的桌子、床；哨兵站西窗
  put(12, 31, O.BED); put(12, 33, O.TABLE); put(12, 34, O.CHAIR); put(9, 35, O.RACK); cont(9, 31, O.CHEST, 3, Z.dy_tower);
  // 天星關市：櫃台、貨架、箱子
  rect(17, 33, 19, 33, (x, y) => put(x, y, O.COUNTER)); rect(21, 31, 23, 31, (x, y) => put(x, y, O.SHELF)); put(22, 31, O.BED); put(21, 31, O.SHELF);
  cont(17, 31, O.CHEST, 2, Z.dy_market); put(23, 35, O.CRATE); put(23, 34, O.BARREL); put(17, 35, O.CRATE);
  // 軍械坊：爐、鐵砧、兵器架
  put(12, 42, O.FURNACE); put(14, 42, O.ANVIL); rect(16, 42, 18, 42, (x, y) => put(x, y, O.RACK)); put(18, 46, O.BED); cont(12, 47, O.CHEST, 2, Z.dy_smith); put(18, 47, O.BARREL);
  // 破曉募兵處：公案、旗、床；門外空的募兵榜
  put(25, 43, O.TABLE); put(26, 43, O.TABLE); put(23, 42, O.FLAGSTAND); put(29, 42, O.BED); cont(29, 47, O.CHEST, 2, Z.dy_board); put(23, 47, O.RACK);
  put(23, 49, O.DBOARD);
  // 關倉：貨箱、麻包
  for (const x of [14, 15, 17, 18, 22, 23, 25, 26, 27]) put(x, 54, h2(x, 54, 710) < .5 ? O.CRATE : O.BARREL);
  cont(14, 55, O.CHEST, 2, Z.dy_store); cont(27, 55, O.CHEST, 2, Z.dy_store);
  // 廣場：破曉旗、苦參的藥攤、井、長凳、燈
  put(30, 31, O.FLAGSTAND); wide(27, 34, O.MEDSTALL); put(33, 31, O.WELL); put(26, 31, O.BENCH);  put(25, 30, O.LAMP); put(35, 30, O.LAMP);
  put(31, 41, O.LAMP); put(8, 41, O.LAMP); put(35, 51, O.LAMP);
  // 難民棚（關內西北角）
  for (const [x, y] of [[8, 19], [12, 19], [8, 23]]) put(x, y, O.TENT);
  for (const [x, y] of [[9, 25], [11, 25], [9, 21], [11, 21], [11, 23]]) put(x, y, O.MAT);
  put(12, 27, O.FIREPAN);
  // 關牆內側：名冊牆、刻字石；牆根、巷底的雜物（靠牆不擋路）
  for (let y = 42; y <= 46; y++) { put(8, y, O.ROSTER); OVAR[K(8, y)] = y % 2; }
  put(8, 47, O.CARVE);
  for (const x of [8, 9, 11, 14, 17, 21, 24, 27, 30, 32, 35]) put(x, 59, h2(x, 59, 711) < .5 ? O.CRATE : O.BARREL);
  put(35, 52, O.CRATE); put(35, 53, O.CRATE); put(8, 52, O.BARREL); put(8, 53, O.CRATE);
  sign(35, 41, '「渡陰關」\n北街：守關營房、關下酒肆\n主街：關樓、天星關市、關市廣場（藥攤）\n南街：軍械坊、破曉募兵處\n—— 關樓');
  // 東門外：火盆、拒馬、往官道
  rect(37, 31, 49, 47, (x, y) => { if (!OB[K(x, y)] && (x < 41 || blobAt(40, 39, 8, 7, x, y, 704))) gset(x, y, G.TAMP); });
  put(37, 36, O.FIREPAN); put(37, 41, O.FIREPAN); put(39, 36, O.CHEVAL); put(40, 36, O.CHEVAL); put(39, 41, O.CHEVAL); put(40, 41, O.CHEVAL);
  // 官道：東門到東邊圖邊，三格寬；過河是石橋
  rect(37, 38, MW - 1, 40, (x, y) => { if (GR[K(x, y)] !== G.WATER) gset(x, y, G.LOESS); ROAD[K(x, y)] = 1; put(x, y, 0); });
  rect(53, 37, 58, 41, (x, y) => { gset(x, y, G.FLAG); put(x, y, y === 37 || y === 41 ? O.PARAPET : 0); });
  for (const x of [53, 55, 57]) wide(x, 42, O.ARCH);
  // 廢烽台：夯土台塌了一半，南邊敞著
  rect(43, 49, 49, 55, (x, y) => { if (Math.hypot(x - 46, y - 52) < 3.8) gset(x, y, G.TAMP); });
  for (const [x, y] of [[44, 50], [45, 50], [47, 50], [48, 50], [44, 51], [48, 51], [44, 52], [48, 53]]) put(x, y, O.WALL_R);
  put(46, 50, O.BEACON); put(45, 53, O.RUBBLE); put(47, 54, O.RUBBLE);
  put(46, 51, O.CHEST); CONT_INIT[K(46, 51)] = { items: [['dogtag', 1], ['salt', 2]], lock: 0, z: -1 };   // 無主：逃兵留下的
  for (let y = 41; y <= 48; y++) gset(46, y, G.LOESS);
  // 驛站：西半塌了（斷牆、碎瓦），東半還在（茶攤在底下），屋頂不畫
  rect(59, 27, 90, 46, (x, y) => { put(x, y, 0); if (!ROAD[K(x, y)] && blobAt(74, 37, 16, 10, x, y, 705)) gset(x, y, G.TAMP); });
  for (const [x, y] of [[62, 30], [63, 30], [65, 30], [62, 31], [62, 33], [62, 35], [67, 30], [66, 35]]) put(x, y, O.WALL_R);
  for (const [x, y] of [[63, 32], [64, 34], [65, 31], [66, 33], [63, 35]]) put(x, y, O.RUBBLE);
  rect(68, 30, 74, 35, (x, y) => { gset(x, y, G.WOOD); if (x === 68 || x === 74 || y === 30 || y === 35) put(x, y, O.WALL_H); });
  put(70, 35, 0); put(71, 35, 0); put(72, 35, 0); put(69, 30, O.WIN_H);
  put(69, 31, O.STOVE); put(70, 31, O.BARREL); put(73, 31, O.MAT); put(73, 33, O.TABLE); put(72, 33, O.BENCH); put(69, 33, O.BENCH); put(69, 34, O.BENCH);
  put(66, 37, O.TABLE); put(65, 37, O.BENCH); put(67, 37, O.BENCH); put(73, 36, O.NOTICE);
  // 馬棚：木柵三面、草垛、水槽；拴馬樁七根，沒有馬
  rect(76, 30, 83, 30, (x, y) => put(x, y, O.FENCE)); rect(76, 31, 76, 34, (x, y) => put(x, y, O.FENCE)); rect(83, 31, 83, 34, (x, y) => put(x, y, O.FENCE));
  put(77, 31, O.HAY); put(78, 31, O.HAY); put(82, 31, O.HAY); put(80, 31, O.TROUGH); put(81, 33, O.HAY);
  for (let x = 76; x <= 82; x++) { put(x, 36, O.HITCH); OVAR[K(x, 36)] = x === 79 ? 1 : 0; }
  wide(86, 37, O.BOOM); wide(86, 41, O.BOOM);
  // 天星騾車、乘黃車候車處
  wide(70, 43, O.MULECART); put(74, 44, O.MAT);
  // 驛站南邊的難民棚：帳篷、井、菜畦
  rect(60, 44, 72, 55, (x, y) => { put(x, y, 0); if (blobAt(66, 49.5, 6.5, 5.5, x, y, 706)) gset(x, y, G.TAMP); });
  for (const [x, y] of [[62, 46], [69, 46], [62, 50]]) put(x, y, O.TENT);
  for (const [x, y] of [[63, 46], [68, 46], [63, 51]]) put(x, y, O.MAT);
  put(66, 50, O.WELL); put(64, 48, O.FIREPAN);
  for (const [x, y] of [[68, 50], [69, 50], [68, 51], [69, 51], [70, 51], [65, 53], [66, 53], [67, 53]]) { put(x, y, O.SPROUT); OVAR[K(x, y)] = (x + y) % 2; gset(x, y, G.FIELD); }
  for (let y = 41; y <= 61; y++) gset(65, y, G.TAMP);   // 驛站往南下到淺灘的小路
  rect(58, 61, 65, 61, (x, y) => { if (GR[K(x, y)] !== G.WATER) gset(x, y, G.TAMP); });
  // 東段荒坡：十里亭（四根柱子、石桌石凳，亭頂沒了）、里碑
  rect(94, 29, 98, 33, (x, y) => { gset(x, y, G.FLAG); put(x, y, 0); });
  for (const [x, y] of [[94, 29], [98, 29], [94, 33], [98, 33]]) { put(x, y, O.PILLAR); OVAR[K(x, y)] = x > 95 ? 1 : 0; }
  put(96, 31, O.STABLE); put(95, 31, O.STOOL); put(97, 31, O.STOOL); put(96, 30, O.STOOL);
  for (let y = 34; y <= 37; y++) gset(96, y, G.LOESS);
  put(101, 41, O.MILE);
  sign(108, 37, '「官道西段」\n東：灰窯原（約 1 小時）\n西：官道驛站、石橋、渡陰關\n乘黃車：灰窯、官道驛站、渡陰關、鎮西城四站互通\n—— 州府驛傳');
  coachPlace('guandao');
  // 往鎮西的岔路（V2-IA）：石橋西頭往北，鑿過北邊的山壁到圖邊（出口在 map_zhenxi.js 登記）
  rect(47, 0, 48, 37, (x, y) => { gset(x, y, G.LOESS); ROAD[K(x, y)] = 1; put(x, y, 0); });
  sign(46, 36, '「往鎮西」\n北：鎮西城東口關（約 3 小時）\n過關每人二兩\n—— 鎮西將軍府');
  // 植被：荒坡上稀疏的樹、灌木、石頭（路、房子、驛站、關城附近不長）
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const k = K(x, y), g = GR[k], r = h2(x, y, 720); if (OB[k] || ROAD[k] || g !== G.STEPPE) continue;
    if (Math.abs(y - 39) <= 2 || (x >= 58 && x <= 89 && y >= 28 && y <= 55) || (x >= 92 && x <= 100 && y >= 27 && y <= 38) || (x >= 37 && x <= 46 && y >= 33 && y <= 45) || (x >= 42 && x <= 50 && y >= 47 && y <= 57)) continue;
    if (r < .045) put(x, y, x > 88 && h2(x, y, 721) < .5 ? O.TREE : O.DEADTREE); else if (r < .08) put(x, y, O.BUSH); else if (r < .1) put(x, y, O.ROCK);
  }
  for (let y = 0; y < MH; y++) for (let x = 0; x <= 4; x++) if (h2(x, y, 722) < .25) put(x, y, O.ROCK); else if (h2(x, y, 723) < .04) put(x, y, O.BONES);
  // 第 38 批 8C：東牆往外推（DY_EXT）：北、東、南三面夯土色的 WALL_S 接回原本的東牆；原本東牆 x36 的 y31–33 拆開，關市廣場的石板往東鋪成三排的巷子到宅子門前；
  // 巷底靠南牆一盞燈、一個木桶
  { const [x0, y0, x1, y1] = DY_EXT[0];
    rect(x0 + 1, y0, x1, y1, (x, y) => { gset(x, y, G.TAMP); put(x, y, x === x1 || y === y0 || y === y1 ? O.WALL_S : 0); });
    rect(x0, y1 - 3, x1 - 1, y1 - 1, (x, y) => { gset(x, y, G.FLAG); put(x, y, 0); });
    rect(x0 + 1, 18, x1, y0 - 1, (x, y) => put(x, y, O.CLIFF));   // 北牆外跟山壁之間的那一條填成山壁（不留死角）
    put(x1 - 1, y1 - 1, O.LAMP); put(x1 - 2, y1 - 1, O.BARREL); }   // 南牆外 (42,35) 是黑水盯稅卡的土堆（evil_hs.js），牆不壓到
  if (typeof xbkDuyin === 'function') xbkDuyin();   // 關前市（mk_duyin.js）
  // 窩、人站的格子清空
  for (const l of LAIRS) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const k = K(l.x + dx, l.y + dy); if (OB[k] === O.RUBBLE || OB[k] === O.TREE || OB[k] === O.BUSH) OB[k] = 0; }
  for (const d of GD_NPCS) if (d.map === 'guandao') for (const p of [d.pos].concat(d.sched.map(s => [s[1], s[2]]))) { const k = K(p[0], p[1]); if (OB[k] && OB[k] !== O.MAT && OB[k] !== O.BED && !isWallObj(OB[k])) OB[k] = 0; }
  exitPlace('guandao');
  placeNodes(GD_ENTRY);
  LIGHTS.length = 0;
  for (let k = 0; k < MW * MH; k++) { const o = OB[k]; if (o && ODEF[o].l) LIGHTS.push({ x: k % MW, y: (k / MW) | 0, r: ODEF[o].l, o }); }
}

MAPS.guandao = {
  out: 1, name: '官道西段', desc: SHL_LORE.VISIT.yizhan, wx: 'duyin', entry: GD_ENTRY,
  dawn: '天亮了，關樓上換了哨，驛站的茶爐已經冒煙。',
  areas: GD_AREAS, lairs: GD_LAIRS, layout: GD_LAYOUT, exits: [{ to: 'wild', x: 111, y: 39, hours: 1 }],
  town: { id: 'duyin', name: '渡陰關', rect: DY_RECT, ext: DY_EXT, gates: [[36, 37], [36, 38], [36, 39], [36, 40]], jail: { pos: DY_JAIL, b: 'dy_camp', evid: DY_EVID }, inn: { pos: DY_ROOM, bed: DY_BED }, label: [22, 28],
    where: (x, y) => (x >= 25 && y >= 30 && y <= 36 ? '關市廣場' : y >= 37 && y <= 40 ? '關城主街' : x <= 12 && y <= 29 ? '難民棚' : '') },
  marks: [['十里亭', 96, 26], ['關牆', 6, 66]],   // 地點的名字大地圖自己標（areas）
  ground: roadGround, fx: roadFx, build: buildGuandao,
  init() {
    for (const k in CONT_INIT) { const c = CONT_INIT[k]; S.cont[k] = { items: c.items.map(([id, n]) => ({ id, n: Array.isArray(n) ? ri(n[0], n[1]) : n })), lock: c.lock, lock0: c.lock, z: c.z, free: c.free || 0, holy: c.holy || 0, evid: c.evid || 0 }; }
    for (const d of GD_NPCS) if (d.map === 'guandao') { const e = mkNpc(d); S.ents.push(e); refreshBag(e); }
    for (const id of ['dy_market', 'dy_smith', 'dy_apoth', 'dy_inn', 'yz_peddler']) if (!S.shops[id]) { S.shops[id] = SHOPS[id].daily ? SHOPS[id].daily() : SHOPS[id].stock.map(([i, n]) => ({ id: i, n })); shopCash(id); }   // 舊存檔沒有這幾家的貨
    beastInit();
  }
};
