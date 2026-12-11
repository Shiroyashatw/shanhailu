'use strict';
/* V2-RA 新手村「溪口村」：開新局（從開場面板）先在這裡醒來，跟村裡的人學走路、說話、撿柴、買吃的、採藥煉藥、打鬥、剝皮、烤肉、歇腳，
 * 搭乘黃車到灰窯驛站（教學的流程在 tut.js）。圖照共用的 MW×MH，村子在中間約 60×40 的林間空地，其餘是密林。
 * 由西往東：山路進村 → 獵戶木屋與木人樁 → 雜貨棚 → 老槐樹下的小廣場（井、佈告牌）→ 藥婆草屋 → 溪邊的車棚（乘黃車）→ 木橋。
 * 路南：村長家、小客店（開局在這裡醒來）、晾衣裳的竹竿；再往南兩塊菜地、雞舍。北邊是林子（撿柴、止血草）。
 * 這張圖沒有鎮（townHere 是 null）：沒有律法、門不鎖；天候固定晴或陰，不出天象、不開大事件。
 * shortcut: 到了灰窯就回不來（S.maps.xikou 刪掉、沒有出口），要讓人回村時加出口並照常存這張圖 */

const XK_ENTRY = [47, 46];   // 客店裡、自己那張床邊
const XK_FIRE = [37, 27];   // 教學生火的空地（獵戶屋後、林子邊）
const XK_WOLF = [29, 23];   // 教學那隻狼從林子邊出來的地方

/* ---------- 房子（沒有屋頂，看得到屋裡） ---------- */
const XK_BLD = [
  { id: 'xk_hunter', n: '獵戶木屋', x: 31, y: 30, w: 6, h: 6, wall: O.WALL_H, floor: G.WOOD, doors: [[33, 35, {}]], wins: [[35, 35]] },
  { id: 'xk_shop', n: '雜貨棚', x: 42, y: 30, w: 6, h: 6, wall: O.WALL_H, floor: G.WOOD, doors: [[44, 35, {}]], wins: [[46, 35]] },
  { id: 'xk_herb', n: '藥婆草屋', x: 58, y: 30, w: 7, h: 6, wall: O.WALL_H, floor: G.WOOD, doors: [[61, 35, {}]], wins: [[59, 35], [63, 35]] },
  { id: 'xk_chief', n: '村長家', x: 34, y: 42, w: 8, h: 6, wall: O.WALL_H, floor: G.WOOD, doors: [[37, 42, {}]], wins: [[39, 42]] },
  { id: 'xk_inn', n: '溪口客店', x: 45, y: 42, w: 10, h: 7, wall: O.WALL_H, floor: G.WOOD, doors: [[49, 42, {}]], wins: [[47, 42], [52, 42]] }
];
for (const b of XK_BLD) { b.map = 'xikou'; BIDX[b.id] = BLD.length; BLD.push(b); }
Object.assign(BUSE, { xk_hunter: ['獵', '獵戶家：學打鬥、剝皮'], xk_shop: ['市', '買吃的、火絨、木柴'], xk_herb: ['藥', '買藥、屋裡的灶可以煉藥'], xk_chief: ['長', '村長家'], xk_inn: ['棧', '歇腳'] });   // 小地圖上的字（see.js）
Object.assign(BSIGN, { xk_shop: 'parcel', xk_herb: 'herb', xk_inn: 'ale' });

/* ---------- 人 ---------- */
const XK_NPCS = (function () {
  const nm = NPC_GEN.nameOf, fl = NPC_GEN.folkLines;
  const folk = (id, role, job, sex, temper, o) => Object.assign({ id, n: nm(id, job, sex, o.look.kid), role, job: o.look.kid ? 'kid' : job, temper, lvl: 2, per: 3, map: 'xikou', sleep: [21, 5] }, o,
    { lines: o.lines || fl(o.look.kid ? null : job, temper) });   // 第 36 批：每個人自己的話（xsb_talk.js 有人設），不再接通用句
  return [
    folk('xk_driver', '乘黃車的車把式', 'drifter', 'm', 'frank', { lvl: 4, look: { head: 'hat', hair: '#3a3028', skin: 2, body: 'tunic', cloth: '#a87a2a', hat: '#e0b040', pants: '#3a3540' },
      pos: [69, 37], bed: [47, 47], sleep: [22, 5], sched: [[5, 69, 37, 0]],
      lines: ['車軸換好了就走，誤不了你的事。', '這條路我跑了十幾年，溪口村是最後一站，再往裡就沒路了。', '桂香姐的酒錢，下趟一定還。一定。', '三順托我帶的鹽，壓得車都歪了。', '灰窯那邊人多，你下了車別發愣。', '乘黃跑得穩，比牛車強多了。'],
      warm: ['你坐前頭，看得遠。', '到了灰窯，找驛站的人，報我柳阿來。', '下回見，我請你一碗。真請。'] }),
    folk('xk_chief', '村長', 'drifter', 'm', 'mild', { n: '溫守田', lvl: 3, look: { head: 'beard', hair: '#c8c4b8', skin: 1, body: 'tunic', cloth: '#5a4a6a', pants: '#3a3540' },
      pos: [54, 34], bed: [35, 46], sched: [[6, 38, 44, 1], [8, 54, 34, 1], [12, 38, 44, 1], [14, 54, 34, 1], [18, 38, 44, 1]],
      lines: ['溪口村十來戶人，靠山吃山。', '老槐樹比村子還老。', '山洪沖了西邊的路……得修，得修。', '桃兒洗衣裳去了……溪邊。', '小柏又跑哪去了……追大田的雞吧。', '紀巖跟三順……又吵了？由他們。'],
      warm: ['你是溪口出去的人了……常回來。', '桃兒說要給你縫雙鞋……', '坐，坐……我跟你說說這村子。'] }),
    folk('xk_innwife', '客店大娘', 'trader', 'f', 'frank', { n: '段桂香', look: { head: 'bun', hair: '#3a3028', skin: 1, body: 'dress', cloth: '#8a5a4a' }, lodge: 3,
      pos: [51, 44], bed: [53, 47], sleep: [22, 5], sched: [[5, 51, 44, 1]],
      lines: ['住店三兩，炕是熱的。', '客人少，就你一個等車的。', '阿來欠我六碗酒錢，車一到就跑。', '大田種的蘿蔔，我燉了一鍋，吃不？', '舅舅又坐在槐樹下，一坐一天。', '蕨菜溪蝦湯，咱村的，外頭喝不到。'],
      warm: ['你那碗湯，我多舀了兩隻蝦。', '出了村，記著桂香的炕。', '走前說一聲，給你包兩個餅。'] }),
    folk('xk_herbwoman', '藥婆', 'herb', 'f', 'quiet', { n: '簡秋芝', lvl: 3, look: { head: 'bun', hair: '#d8d4cc', skin: 2, body: 'dress', cloth: '#5a6a4a' }, shop: 'xk_herb',
      pos: [61, 32], bed: [63, 31], sched: [[5, 61, 32, 0]],
      lines: ['止血草要挑葉子背面帶紅的。', '藥爐的火別讓它斷。', '巖子又進北林了。', '桃兒的手凍裂了。藥膏給了。', '三順的價，別信。', '藥苦。苦才有用。'],
      warm: ['這包帶著。路上用。', '你手巧。可惜要走。', '巖子說你膽大。好。'] }),
    folk('xk_hunter', '獵戶', 'hunter', 'm', 'alert', { lvl: 6, look: { head: 'short', hair: '#2a2420', skin: 3, body: 'tunic', cloth: '#6a5238', pants: '#4a3a2a' },
      pos: [39, 35], bed: [32, 31], sched: [[5, 34, 33, 1], [6, 39, 35, 1], [19, 34, 33, 1]],
      lines: ['林子裡的狼今年多，走路眼睛放亮。', '剝皮趁熱，放涼了肉就腥。', '尤三順收皮，壓我三成。三成！', '姨說我早晚死在林子裡。我不死。', '大田家的雞，被狐狸叼過兩隻。', '溪邊石縫裡有蝦簍，天亮收。'],
      warm: ['出了村，林子裡都是一樣的狼。記著。', '你剝的皮，比我剝的齊。', '這塊磨刀石給你。我有兩塊。'] }),
    folk('xk_peddler', '雜貨郎', 'trader', 'm', 'stingy', { n: '尤三順', look: { head: 'hat', hair: '#4a3a2a', skin: 1, body: 'tunic', cloth: '#7a6a3a', hat: '#8a6a3a', pants: '#3a3540' }, shop: 'xk_shop',
      pos: [45, 32], bed: [46, 31], sched: [[5, 45, 32, 0]],
      lines: ['乾餅、火折子、柴，出遠門的人都要。', '貨是從灰窯鎮背回來的，貴一文是腳錢。', '紀巖的皮子割得跟抹布似的，我收是給面子。', '阿來的車錢又漲了，我的貨只好跟著漲。', '大田的蘿蔔，我一文收三個。', '竹竿子八文，溪裡的石斑肯咬。'],
      warm: ['給你算便宜一文。就一文。', '你要的，我下回托阿來帶。', '你這人實在，買賣好做。'] }),
    folk('xk_farmer', '種菜的', 'herb', 'm', 'frank', { n: '衛大田', look: { head: 'hat', hair: '#3a3028', skin: 2, body: 'tunic', cloth: '#6a5a3a', hat: '#b89a5c', pants: '#4a4034' },
      pos: [40, 53], bed: [51, 47], sched: [[6, 40, 53, 2], [11, 47, 53, 2], [12, 55, 36, 1], [13, 47, 53, 2], [18, 50, 45, 1]],
      lines: ['今年的蘿蔔長得好。', '雞又跑進菜地了，回頭得補籬笆。', '桂香嫌我挑水慢。我腿短。', '三順一文收三個蘿蔔，心黑。', '小柏又來追我的雞了！'],
      warm: ['拔兩根蘿蔔給你帶著。', '出了村，想吃菜了就回來。'] }),
    folk('xk_wash', '洗衣裳的', 'herb', 'f', 'mild', { look: { head: 'bun', hair: '#2a2420', skin: 0, body: 'dress', cloth: '#6a7a8a' },
      pos: [65, 45], bed: [40, 46], sched: [[6, 65, 45, 1], [10, 58, 52, 2], [14, 65, 45, 1], [18, 39, 44, 1]],
      lines: ['溪水涼，洗衣裳手都凍紅了。', '村長是我家那口子，說話慢，你別急。', '秋芝姐給的藥膏，抹了手就不疼。', '小柏又不見了，你看見沒？', '溪裡的石斑，撈兩條晚上煎。'],
      warm: ['你衣裳破了，脫下來我補。', '守田說你好。他很少說人好。'] }),
    folk('xk_old', '老漢', 'drifter', 'm', 'quiet', { look: { head: 'bald', hair: '#c8c4b8', skin: 2, body: 'tunic', cloth: '#6a6252', pants: '#4a4440' },
      pos: [55, 36], bed: [50, 47], sleep: [20, 6], sched: [[6, 55, 36, 1], [11, 50, 45, 1], [14, 55, 36, 1], [18, 50, 45, 1]],
      lines: ['年輕人，出去了常回來看看。', '我年輕時也搭過乘黃車，一路睡到灰窯。', '桂香是我外甥女。灶上的事，她管。', '守田那孩子，從小就慢。', '西邊那段路，五十年前是我鋪的。'],
      warm: ['坐。槐樹底下涼。', '你像我年輕時。腿快。'] }),
    folk('xk_kid', '孩子', 'herb', 'm', 'muddle', { lvl: 1, per: 1, look: { head: 'short', hair: '#3a2a22', skin: 1, body: 'kid', cloth: '#8a6a3f', kid: 1 }, lively: 1,
      pos: [52, 36], bed: [36, 46], sleep: [20, 7], sched: [[7, 52, 36, 3], [12, 58, 52, 2], [15, 52, 36, 3], [18, 37, 45, 1]],
      lines: ['我抓到一隻蝦！這麼大！', '大田伯的雞追我！', '娘在溪邊洗衣裳，不許我下水。', '紀巖哥說我長大能打狼。'] })
  ];
})();
const XK_HENS = [[57, 53], [58, 54], [56, 52]].map(([x, y], i) => ({ id: 'xk_hen' + i, n: '母雞', role: '家禽', spr: 'hen', lvl: 1, pos: [x, y], rad: 2, hen: 1, lines: ['咯咯。', '咯咯咯。', '咯。'][i], map: 'xikou' }));
for (const d of XK_NPCS) { DEF[d.id] = d; AFF_GIFT[d.id] = GIFT_JOB[d.job] || GIFT_JOB.drifter; }
for (const d of XK_HENS) DEF[d.id] = d;

/* ---------- 店：雜貨棚、藥婆（煉藥借她的藥爐） ---------- */
SHOPS.xk_shop = { n: '雜貨棚', buys: 'all', stock: [['bread', 8, 3], ['tinder', 4, 2], ['wood', 8, 1], ['salt', 3, 4], ['torch', 2, 3]].filter(r => ITEMS[r[0]]) };
SHOPS.xk_herb = { n: '藥婆草屋', buys: ['herb', 'potion'], stock: [['herb_zx', 4, 3], ['pot_hp', 2, 12]].filter(r => ITEMS[r[0]]) };
Object.assign(SHOP_CASH, { xk_shop: 80, xk_herb: 40 });
PLACE_ST.yao.xk_herb = 'apoth';
{ const f0 = craftSkAt; craftSkAt = function (x, y, o) { return o === O.XK_STOVE && ZN[K(x, y)] === BIDX.xk_herb ? 'yao' : f0(x, y, o); }; }
// 屋裡有水缸：煉藥的引子（水）在村裡的屋子都有
{ const w0 = waterHere; waterHere = function () { return (mapId() === 'xikou' && BIN[K(P.x, P.y)] >= 0) || w0(); }; }
// 客店大娘的通鋪
{ const L0 = fzLodge; fzLodge = function (e) {
  if (mapId() !== 'xikou') return L0(e);
  const c = lodgeCost(DEF[e.def].lodge); if (P.gold < c) { log('銀兩不夠。', 'bad'); return false; }
  P.gold -= c; log(`你付了 ${c} 兩，在客店的炕上躺下。`, 'sys'); sleepUntilMorning({ bunk: 1 }); return true;
}; }

/* ---------- 天候、大事件：村裡固定晴或陰，不出天象；天亮不擲大事件 ---------- */
{ const W0 = SHL_TIME.weatherHere; SHL_TIME.weatherHere = (t, loc) => (S && mapId() === 'xikou' && !loc ? (h2(Math.floor(t / 1440), 7, 1090) < .7 ? 'clear' : 'overcast') : W0(t, loc)); }
{ const E0 = SHL_TIME.wxEventAt; SHL_TIME.wxEventAt = (a, b) => (b === undefined && S && mapId() === 'xikou' ? null : E0(a, b)); }
{ const D0 = dawn; dawn = function () {
  if (mapId() !== 'xikou') return D0();
  const o = window.EVT_OFF; window.EVT_OFF = 1;
  try { return D0(); } finally { window.EVT_OFF = o; }
}; }

/* ---------- 生成 ---------- */
const xkCreekX = (y) => 76 + Math.round(Math.sin(y / 6) * 1.5);
function buildXikou() {
  GR = new Uint16Array(MW * MH).fill(G.GRASS); OB = new Uint16Array(MW * MH); ROAD = new Uint8Array(MW * MH); ZN = new Int16Array(MW * MH).fill(-1); BIN = new Int16Array(MW * MH).fill(-1);
  const put = (x, y, o, v) => { if (!inb(x, y)) return; const k = K(x, y); OB[k] = o; if (v !== undefined) OVAR[k] = v; };
  const wide = (x, y, o, v) => { put(x, y, o, v); put(x + 1, y, O.WIDE); };
  const gset = (x, y, g) => { if (inb(x, y)) GR[K(x, y)] = g; };
  const rect = (x0, y0, x1, y1, fn) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inb(x, y)) fn(x, y); };
  const sign = (x, y, t) => { put(x, y, O.SIGN); SIGNS[K(x, y)] = t; };
  const road = (x, y) => { gset(x, y, G.PATH); ROAD[K(x, y)] = 1; };
  // 林間空地：橢圓加一點雜訊；外面是密林
  const open = (x, y) => ((x - 54) / 33) ** 2 + ((y - 39) / 22) ** 2 + (vnoise(x / 4, y / 4, 1094) - .5) * .35 < 1;
  // 溪：南北貫穿，兩岸沙；木橋
  for (let y = 0; y < MH; y++) { const c = xkCreekX(y); for (let x = c - 1; x <= c + 1; x++) gset(x, y, G.WATER); gset(c - 2, y, G.SAND); gset(c + 2, y, G.SAND); }
  // 路：西邊山路進村，一路往東到車棚、過橋；村裡的小徑
  rect(20, 38, 86, 39, (x, y) => { if (GR[K(x, y)] === G.WATER) gset(x, y, G.BRIDGE); else road(x, y); });
  rect(53, 22, 53, 37, road);   // 往北林
  rect(49, 40, 49, 41, road); rect(37, 40, 37, 41, road);   // 客店、村長家門前
  rect(44, 36, 44, 37, road); rect(61, 36, 61, 37, road); rect(33, 36, 33, 37, road);   // 雜貨棚、藥婆、獵戶門前
  rect(25, 36, 25, 37, road);   // 第 38 批 8C：獵戶木屋西邊待售的小屋（home_xishan.js，外框 x22–28、y30–35）門前
  rect(43, 40, 43, 49, road); rect(43, 49, 44, 56, road); rect(43, 49, 58, 49, road);   // 往菜地、雞舍
  rect(48, 30, 57, 37, (x, y) => gset(x, y, G.PATH));   // 槐樹下的空場
  // 房子
  for (const b of XK_BLD) {
    const bi = BIDX[b.id], x1 = b.x + b.w - 1, y1 = b.y + b.h - 1;
    rect(b.x, b.y, x1, y1, (x, y) => { ZN[K(x, y)] = bi; BIN[K(x, y)] = bi; gset(x, y, b.floor); put(x, y, x === b.x || x === x1 || y === b.y || y === y1 ? b.wall : 0); });
    for (const [x, y, d] of b.doors) { put(x, y, O.DOOR); DOORS[K(x, y)] = Object.assign({ b: bi }, d); }
    for (const [x, y] of b.wins) put(x, y, O.WIN_H);
  }
  // 獵戶木屋：床、皮架、兵器架、箱子；門外木人樁、柴堆
  put(32, 31, O.BED); put(34, 31, O.HIDERACK); put(35, 31, O.HIDERACK); put(35, 33, O.RACK); put(32, 34, O.CRATE);
  put(39, 33, O.XK_DUMMY); put(31, 37, O.FIREWOOD); put(36, 37, O.FIREWOOD);
  // 雜貨棚：貨架、床、貨箱、桶
  put(43, 31, O.SHELF); put(44, 31, O.SHELF); put(45, 31, O.SHELF); put(46, 31, O.BED); put(46, 34, O.CRATE); put(43, 34, O.BARREL); put(47, 37, O.CRATE);
  // 藥婆草屋：藥爐、晾藥架、床、水缸、桌
  put(62, 31, O.XK_STOVE); put(59, 31, O.ZX_DRYRACK); put(60, 31, O.ZX_DRYRACK); put(63, 31, O.BED); put(63, 33, O.WATERJAR); put(59, 33, O.TABLE); put(59, 34, O.CHAIR);
  put(64, 37, O.POT); put(58, 37, O.POT);
  // 村長家：桌椅、櫃、兩張床、孩子的草蓆
  put(38, 44, O.TABLE); put(39, 44, O.CHAIR); put(40, 43, O.CABINET); put(35, 46, O.BED); put(40, 46, O.BED); put(36, 46, O.MAT); put(35, 43, O.WATERJAR);
  // 客店：灶、水缸、兩張桌、長凳、櫃、一排床
  put(46, 43, O.FURNACE); put(47, 43, O.WATERJAR); put(53, 43, O.CABINET); put(52, 43, O.BARREL);
  put(49, 45, O.TABLE); put(50, 45, O.TABLE); put(49, 44, O.BENCH); put(50, 44, O.BENCH);
  for (const x of [46, 47, 50, 51, 53]) put(x, 47, O.BED);
  // 槐樹下：老槐樹、井、佈告牌、長凳、燈
  wide(51, 32, O.XK_HUAI); put(56, 32, O.WELL); put(54, 36, O.BENCH); put(55, 36, O.BENCH);
  sign(49, 36, '佈告\n\n「乘黃車　三日一班　往灰窯鎮驛站」\n「藥婆收止血草」\n「北林有狼，天黑莫進。—— 村長」');
  put(57, 37, O.LAMP); put(48, 41, O.LAMP);
  // 車棚：三面籬笆、乘黃車、拆下的車輪、草垛、水槽
  rect(66, 32, 72, 32, (x, y) => put(x, y, O.FENCE)); rect(66, 33, 66, 35, (x, y) => put(x, y, O.FENCE)); rect(72, 33, 72, 35, (x, y) => put(x, y, O.FENCE));
  wide(68, 34, O.XK_CART); put(67, 33, O.HAY); put(71, 33, O.HAY, 1); put(70, 36, O.XK_AXLE); put(71, 35, O.TROUGH);
  // 晾衣裳的竹竿、菜地、稻草人、雞舍
  put(64, 44, O.XK_CLOTH); put(65, 44, O.XK_CLOTH); put(66, 44, O.XK_CLOTH);
  for (const [x0, x1] of [[36, 42], [46, 52]]) rect(x0, 51, x1, 55, (x, y) => { gset(x, y, G.FIELD); if (y % 2) put(x, y, O.CROP); });
  put(43, 55, O.SCARECROW);
  rect(55, 50, 61, 55, (x, y) => { if ((x === 55 || x === 61 || y === 50 || y === 55) && !(y === 50 && (x === 57 || x === 58))) put(x, y, O.FENCE); });
  wide(59, 51, O.XK_COOP);
  // 路牌
  sign(23, 37, '「溪口村」\n往西是進山的路，今年山洪沖壞了好幾段。');
  sign(84, 37, '「往灰窯鎮」\n乘黃車 2 小時。走路？山裡沒有路，別走。');
  sign(54, 29, '「北林」\n撿柴、採藥往這邊。有狼。');
  // 林子：空地外是密林（擋路）；空地裡北林、西林稀疏一些，花草灌木隨意
  rect(0, 0, MW - 1, MH - 1, (x, y) => {
    const k = K(x, y), g = GR[k]; if (OB[k] || ROAD[k] || ZN[k] >= 0 || g === G.WATER || g === G.BRIDGE || g === G.FIELD) return;
    const r = h2(x, y, 1095);
    if (!open(x, y)) { put(x, y, r < .6 ? O.TREE : O.PINE); gset(x, y, G.DGRASS); return; }
    if (g === G.PATH || g === G.SAND) return;
    const north = y < 29, nearR = DIRS.some(([dx, dy]) => ROAD[K(x + dx, y + dy)] || OB[K(x + dx, y + dy)] === O.DOOR);
    if (north) { gset(x, y, G.DGRASS); if (!nearR && r < .2) put(x, y, r < .12 ? O.TREE : O.PINE); else if (r < .24) put(x, y, O.BUSH); else if (r < .3) put(x, y, O.FLOWER); return; }
    if (nearR) return;
    if (r < .05) put(x, y, O.FLOWER); else if (r < .07) put(x, y, O.BUSH); else if (r < .08 && (x < 30 || x > 66 || y > 56)) put(x, y, O.TREE);
  });
  rect(22, 36, 28, 37, (x, y) => { if ([O.BUSH, O.FLOWER, O.TREE, O.PINE].includes(OB[K(x, y)])) OB[K(x, y)] = 0; });   // 第 38 批 8C：待售小屋門前不長樹叢（村口路牌在 (23,37)，待售木牌立在門右邊 (26,36)）
  // 人站的、教學要用的格子清空；屋與屋、籬笆之間別留一格寬的死巷（tests/reach.js、town.js）
  for (const d of XK_NPCS.concat(XK_HENS)) for (const p of [d.pos].concat((d.sched || []).map(s => [s[1], s[2]]))) { const k = K(p[0], p[1]); if (OB[k] && OB[k] !== O.MAT && OB[k] !== O.BED && !isWallObj(OB[k])) OB[k] = 0; }
  for (const [x, y] of [XK_FIRE, XK_WOLF]) rect(x - 1, y - 1, x + 1, y + 1, (a, b) => { const k = K(a, b); if (OB[k] === O.TREE || OB[k] === O.PINE || OB[k] === O.BUSH || OB[k] === O.FLOWER) OB[k] = 0; });
  placeNodes(XK_ENTRY);
  LIGHTS.length = 0;
  for (let k = 0; k < MW * MH; k++) { const o = OB[k]; if (o && ODEF[o].l) LIGHTS.push({ x: k % MW, y: (k / MW) | 0, r: ODEF[o].l, o }); }
}

MAPS.xikou = {
  out: 1, name: '溪口村', desc: '山裡的小村子，乘黃車的最後一站。', entry: XK_ENTRY,
  dawn: '天亮了，雞叫了兩遍，客店的灶上冒起了炊煙。',
  areas: [['北林', 53, 24, 13, 4, { wood: '多' }], ['村裡', 53, 40, 40, 30, { wood: '多' }]],
  lairs: [], layout: { 北林: [[O.GN_ZX, 3]], 村裡: [] }, exits: [],
  marks: [['北林', 53, 22], ['車棚', 69, 31]],
  build: buildXikou,
  init() {
    for (const d of XK_NPCS) { const e = mkNpc(d); S.ents.push(e); refreshBag(e); }
    for (const d of XK_HENS) S.ents.push(mkAni(d));
    for (const id of ['xk_shop', 'xk_herb']) if (!S.shops[id]) { S.shops[id] = SHOPS[id].stock.map(([i, n]) => ({ id: i, n })); shopCash(id); }
  }
};
// 乘黃車（借官道的畫）：撞車＝找車把式
Object.assign(ODEF[O.XK_CART], { use() { const e = S.ents.find(x => x.def === 'xk_driver' && !x.dead); if (e) interactPanel(e); else UI.info('乘黃車', '車把式不在，車停著。'); } });
{ const OH0 = objHint; objHint = function (k) { return OB[k] === O.XK_CART ? { how: '撞上去', act: '找車把式', t: '', st: '往灰窯鎮的乘黃車', off: false } : OH0(k); }; }   // 提示列與滑鼠說明（hint.js）
