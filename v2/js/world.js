'use strict';
/* 地圖生成:灰窯鎮與鎮外(鎮在東北,野外在西與南) */
const TOWN_NAME = '灰窯鎮';   // 灰窯鎮（委託榜、地方好感、節慶、人事只在這裡）；現在這張圖的鎮是 townHere()（maps.js MAPS[id].town）
const MW = 112, MH = 80;
let GR, OB, ZN, BIN, ROAD;   // ROAD：鎮外道路（trail 鋪的土路）
const DOORS = {};      // key -> {b, night, always, room, inner}
const CONT_INIT = {};  // key -> {items, lock, z, free, holy, evid}
const GITEM_INIT = [];
const LIGHTS = [];
const SIGNS = {};
const K = (x, y) => y * MW + x;
const inb = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH;
const TOWN = [60, 2, 107, 43];   // 灰窯鎮木柵的外框(含柵)
// 第 38 批 8A：木柵往西南推出去的一塊（宅地，home.js）；外框含柵，東邊貼著原本的西柵。鎮的範圍＝rect 加上 ext 的每一塊
const TOWN_EXT = [[48, 34, 60, 45]];
// 在不在這張圖的鎮上（V2-CA：鎮跟著地圖換，MAPS[id].town.rect；8A：加上 town.ext）
const inR4 = (r, x, y) => x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3];
const inTown = (x, y) => { const T = MAPS[mapId()].town; return !!T && (inR4(T.rect, x, y) || !!(T.ext && T.ext.some(r => inR4(r, x, y)))); };
const GATE_X = 83, FORK = [83, 56];
// 鎮外地點:[名稱, 中心 x, 中心 y, 半寬, 半高, 選填 { wood 柴多中少蓋過舊版、nocamp 不能紮營的理由 }];邊緣用雜訊打亂,不是方塊。換圖時換成那張圖的（maps.js）
let AREAS = [
  ['野徑岔口', 84, 57, 6, 4],
  ['赤石廢礦', 65, 70, 15, 10],
  ['枯骨獸徑', 14, 71, 14, 9],
  ['青霧藥林', 19, 53, 18, 12],
  ['亂葬古窯', 41, 20, 11, 8]
];
const inArea = (a, x, y) => ((x - a[1]) / a[3]) ** 2 + ((y - a[2]) / a[4]) ** 2 + (vnoise(x / 4, y / 4, 33) - .5) * .7 < 1;
const areaAt = (x, y) => AREAS.find(a => inArea(a, x, y));
const creekX = (y) => Math.round(22 + y * .2 + 3 * Math.sin(y * .12));   // 小溪中心線:西北往南
const D0 = SHL_DATA.BUILDINGS;
// 門一律開在南面(下緣)。iw:室內隔牆 [x0, y0, x1, y1]
const BLD = [
  { id: 'hy_market', x: 62, y: 8, w: 12, h: 9, wall: O.WALL_H, floor: G.WOOD, doors: [[67, 16, { night: 2 }]], wins: [[64, 16], [71, 16]] },
  { id: 'hy_board', x: 77, y: 8, w: 14, h: 11, wall: O.WALL_S, floor: G.STONE, doors: [[83, 18, {}], [80, 13, { always: 3, inner: 1 }]], wins: [[79, 18], [88, 18]], iw: [[82, 9, 82, 13], [78, 13, 82, 13]] },
  { id: 'hy_inn', x: 93, y: 8, w: 14, h: 12, wall: O.WALL_H, floor: G.WOOD, doors: [[99, 19, {}], [95, 13, { always: 2, room: 'r1', inner: 1 }], [99, 13, { always: 2, inner: 1 }], [103, 13, { always: 2, inner: 1 }]], wins: [[95, 19], [103, 19]], iw: [[94, 13, 105, 13], [97, 9, 97, 12], [101, 9, 101, 12]] },
  { id: 'hy_shrine', x: 62, y: 19, w: 9, h: 9, wall: O.WALL_S, floor: G.STONE, doors: [[66, 27, {}]], wins: [[63, 27], [69, 27]] },
  { id: 'hy_smith', x: 96, y: 22, w: 11, h: 7, wall: O.WALL_S, floor: G.STONE, doors: [[101, 28, { night: 2 }]], wins: [[98, 28], [104, 28]] },
  { id: 'hy_apoth', x: 62, y: 31, w: 11, h: 8, wall: O.WALL_H, floor: G.WOOD, doors: [[67, 38, { night: 2 }]], wins: [[64, 38], [70, 38]] },
  { id: 'hy_leather', x: 74, y: 32, w: 7, h: 7, wall: O.WALL_H, floor: G.WOOD, doors: [[77, 38, { night: 2 }]], wins: [[75, 38]] },
  // 棚戶背靠背：北排門朝北開向大街、南排往上挪一格，門前留兩排（原本兩排中間只剩一格寬的巷子、南排門口直接頂著木柵）
  { id: 'hut1', n: '窯工棚戶', x: 87, y: 31, w: 7, h: 5, wall: O.WALL_H, floor: G.WOOD, doors: [[90, 31, { night: 1 }]], wins: [[88, 31]] },
  { id: 'hut2', n: '窯工棚戶', x: 95, y: 31, w: 7, h: 5, wall: O.WALL_H, floor: G.WOOD, doors: [[98, 31, { night: 1 }]], wins: [[100, 31]] },
  { id: 'hut3', n: '窯工棚戶', x: 87, y: 36, w: 7, h: 5, wall: O.WALL_H, floor: G.WOOD, doors: [[90, 40, { night: 1 }]], wins: [[92, 40]] },
  { id: 'hut4', n: '窯工棚戶', x: 95, y: 36, w: 7, h: 5, wall: O.WALL_H, floor: G.WOOD, doors: [[98, 40, { night: 1 }]], wins: [[96, 40]] }
];
BLD.forEach(b => { if (!b.n) b.n = D0[b.id].name; });
const BIDX = {}; BLD.forEach((b, i) => BIDX[b.id] = i);
// V2-CA：BLD 收所有鎮的建築（別張圖的帶 map，例如渡陰關的在 map_guandao.js 加進來）；BIN、ZN、DOORS 存的是 BLD 的索引
const bldOn = (b, id) => (b.map || 'wild') === (id || mapId());
const EVID_KEY = K(89, 9);
const JAIL_POS = [79, 10], TEMPLE_POS = [66, 23], ROOM_POS = [95, 11], ROOM_BED = [94, 9], START_POS = [100, 20];

function buildWorld() {
  GR = new Uint16Array(MW * MH); OB = new Uint16Array(MW * MH); ROAD = new Uint8Array(MW * MH); ZN = new Int16Array(MW * MH).fill(-1); BIN = new Int16Array(MW * MH).fill(-1);
  const put = (x, y, o) => { OB[K(x, y)] = o; };
  const wide = (x, y, o) => { put(x, y, o); put(x + 1, y, O.WIDE); };
  const gset = (x, y, g) => { GR[K(x, y)] = g; };
  const rect = (x0, y0, x1, y1, fn) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inb(x, y)) fn(x, y); };
  const cont = (x, y, o, lock, z, extra) => { put(x, y, o); CONT_INIT[K(x, y)] = Object.assign({ items: contItems(z, extra), lock, z }, extra || {}); };   // 內容由 folk.js 照屋主與貨表產生
  const dirt = (x, y) => { if (GR[K(x, y)] !== G.COBBLE && GR[K(x, y)] !== G.WATER) gset(x, y, G.PATH); };
  // 依序走過各點的土路(先橫後直)
  const road = (x, y) => { dirt(x, y); ROAD[K(x, y)] = 1; };
  const trail = (pts, wdt) => { for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i]; rect(Math.min(ax, bx), ay, Math.max(ax, bx), ay + wdt - 1, road); rect(bx, Math.min(ay, by), bx + wdt - 1, Math.max(ay, by), road); } };

  // 地表:鎮內灰土多、草少;野外草地;藥林深草;獸徑與廢礦岩地
  rect(0, 0, MW - 1, MH - 1, (x, y) => {
    const a = areaAt(x, y), r = vnoise(x / 3, y / 3, 31);
    let g = G.GRASS;
    if (inTown(x, y)) g = r < .6 ? G.PATH : G.GRASS;
    else if (a && a[0] === '青霧藥林') g = G.DGRASS;
    else if (a && a[0] === '枯骨獸徑') g = r < .6 ? G.SAND : G.DGRASS;
    else if (a && a[0] === '赤石廢礦') g = r < .65 ? G.PATH : G.GRASS;
    else if (a && a[0] === '亂葬古窯') g = r < .55 ? G.PATH : G.GRASS;
    gset(x, y, g);
  });
  // 小溪
  for (let y = 0; y < MH; y++) { const cx = creekX(y); for (let x = cx - 1; x <= cx + 1; x++) gset(x, y, G.WATER); gset(cx - 2, y, G.SAND); gset(cx + 2, y, G.SAND); }

  // 鎮內街道:主街石板(南門到鎮衙)、廣場、東西大街;巷子土路
  rect(GATE_X, 19, GATE_X + 1, 43, (x, y) => gset(x, y, G.COBBLE));
  rect(76, 20, 91, 28, (x, y) => gset(x, y, G.COBBLE));
  rect(61, 29, 106, 30, (x, y) => gset(x, y, G.COBBLE));
  rect(61, 3, 106, 7, dirt);                       // 北緣窯場
  rect(61, 17, 106, 17, dirt); rect(92, 8, 92, 30, dirt); rect(74, 8, 76, 30, dirt); rect(71, 18, 76, 28, dirt);
  rect(93, 20, 106, 21, dirt); rect(61, 39, 82, 39, dirt); rect(85, 41, 106, 42, dirt); rect(85, 31, 86, 42, dirt); rect(94, 31, 94, 42, dirt);
  rect(81, 18, 82, 19, dirt); rect(66, 28, 66, 28, dirt);

  // 鎮外道路:南門→岔口,岔口往西過橋進藥林、再往西南下獸徑;往南偏西到廢礦
  trail([[GATE_X, 44], [GATE_X, FORK[1]]], 2);
  trail([[FORK[0], FORK[1]], [20, FORK[1]]], 2);
  trail([[20, 56], [20, 60], [14, 60], [14, 67], [9, 67], [9, 76]], 1);
  trail([[GATE_X, 57], [GATE_X, 61], [66, 61], [66, 68]], 2);
  trail([[46, 56], [46, 18], [41, 17]], 1);   // 岔口西路往北上古窯（dun.js）
  trail([[84, 61], [84, 66], [97, 66], [97, MH - 1]], 1);   // 岔口往東南的小路，走到底是往腐骨沼的出口（maps.js MAPS.wild.exits）
  trail([[46, 38], [0, 38]], 2);   // V2-CA：古窯路從青霧藥林北緣往西接官道，走到圖邊是往官道西段的出口
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (GR[K(x, y)] === G.WATER && (y === 56 || y === 57 || y === 38 || y === 39)) gset(x, y, G.BRIDGE);
  rect(17, 52, 24, 59, (x, y) => { if ((x - 20.5) ** 2 / 14 + (y - 55.5) ** 2 / 10 < 1 && GR[K(x, y)] === G.DGRASS) gset(x, y, G.GRASS); });   // 藥林間空地

  // 木柵與南門
  rect(TOWN[0], TOWN[1], TOWN[2], TOWN[3], (x, y) => { if (x === TOWN[0] || x === TOWN[2] || y === TOWN[1] || y === TOWN[3]) put(x, y, O.PALISADE); });
  put(GATE_X, TOWN[3], 0); put(GATE_X + 1, TOWN[3], 0); gset(GATE_X, TOWN[3], G.COBBLE); gset(GATE_X + 1, TOWN[3], G.COBBLE);
  // 西南推出去的宅地（8A）：西、北、南三面圍柵，原本西柵的那一段拆掉；南柵跟原本的南柵在 (61,44)、(61,45) 接上。
  // 宅子門前兩排鋪土路接回鎮裡的西南巷（y 39–42）；新的那段街擺一盞街燈、一個木桶、牆角一棵枯樹
  { const [x0, y0, x1, y1] = TOWN_EXT[0];
    rect(x0, y0, x1, y1, (x, y) => { if (x === x0 || y === y0 || y === y1) put(x, y, O.PALISADE); else if (x === x1) put(x, y, 0); });
    put(61, 44, O.PALISADE); put(61, 45, O.PALISADE);
    rect(x0 + 1, y1 - 2, x1, y1 - 1, dirt); rect(x1 - 1, y0 + 1, x1, y1 - 1, dirt); rect(61, 40, 62, 43, dirt);
    put(x0 + 1, y1 - 2, O.LAMP); put(x1, y0 + 1, O.DEADTREE); put(x0 + 1, y1 - 1, O.BARREL);
    put(61, y0, O.CRATE); }   // 藥鋪西牆外原本封起來的夾縫，北頭還接著舊柵：堆一箱封住

  // 建築
  BLD.forEach((b, bi) => {
    if (b.map) return;   // 別張圖的鎮
    const x1 = b.x + b.w - 1, y1 = b.y + b.h - 1;
    rect(b.x, b.y, x1, y1, (x, y) => {
      ZN[K(x, y)] = bi; BIN[K(x, y)] = bi; gset(x, y, b.floor);
      put(x, y, x === b.x || x === x1 || y === b.y || y === y1 ? b.wall : 0);
    });
    for (const [ax, ay, bx, by] of b.iw || []) rect(ax, ay, bx, by, (x, y) => put(x, y, b.wall));
    for (const [x, y, d] of b.doors) { put(x, y, O.DOOR); DOORS[K(x, y)] = Object.assign({ b: bi }, d); }
    for (const [x, y] of b.wins) put(x, y, b.wall === O.WALL_S ? O.WIN_S : O.WIN_H);
  });
  const Z = BIDX;
  // 北緣:窯、煤堆、礦車
  // 窯貼著北柵一排，煤堆、礦車夾在窯與窯之間，窯場留下四排空地（動線：tests/town.js）
  for (const x of [62, 67, 72, 79, 86, 93, 98, 103]) wide(x, 3, O.KILN);
  for (const [x, y] of [[64, 3], [65, 3], [69, 3], [74, 3], [81, 3], [82, 3], [88, 3], [95, 3], [100, 3], [105, 3], [106, 3], [64, 4], [81, 4], [105, 4]]) put(x, y, O.COAL);
  for (const [x, y] of [[70, 3], [77, 3], [91, 3], [101, 3]]) put(x, y, O.CART);
  // 天星分號:櫃台、貨架、門外貨箱與旗
  rect(63, 9, 69, 9, (x, y) => put(x, y, O.SHELF)); rect(63, 12, 67, 12, (x, y) => put(x, y, O.COUNTER));   // 櫃台靠西牆，不留一格寬的縫
  cont(71, 9, O.CHEST, 2, Z.hy_market); put(72, 9, O.BED); put(63, 15, O.CRATE); put(64, 15, O.CRATE); put(72, 15, O.BARREL); put(72, 13, O.SHELF);
  // 門外的貨箱與旗收到店西側的牆角（門前只有兩排寬，放在那裡會擋路）；順便封住屋後一格寬的夾縫
  put(61, 8, O.CRATE); put(61, 15, O.CRATE); put(61, 16, O.CRATE); put(61, 17, O.BANNER); put(61, 18, O.BARREL); put(61, 19, O.CRATE);
  // 鎮衙:差役的桌、牢房、證物箱;門外委託榜
  put(81, 19, O.BOARD);
  put(78, 9, O.BED); put(81, 9, O.JL_PAIL); put(80, 8, O.WIN_S);   // 牢房的草床、便桶（judge.js）、北牆一扇高窗
  put(85, 11, O.TABLE); put(85, 12, O.CHAIR); put(86, 11, O.TABLE); put(86, 12, O.CHAIR); put(83, 9, O.RACK); put(84, 9, O.RACK); put(89, 17, O.CANDLE);   // 兩張桌併成一張公案
  cont(89, 9, O.CHEST, 3, Z.hy_board, { evid: 1 }); put(89, 12, O.BED); put(78, 15, O.BED); put(78, 17, O.BED); put(89, 16, O.BARREL);
  // 老窯客棧:大堂、櫃台、爐、客房三間(西邊那間可租)
  put(94, 9, O.BED); cont(96, 9, O.CABINET, 0, Z.hy_inn, { free: 1 });
  put(98, 9, O.BED); put(100, 10, O.CHAIR);
  put(105, 9, O.BED); cont(102, 9, O.CHEST, 3, Z.hy_inn);
  rect(102, 16, 105, 16, (x, y) => put(x, y, O.COUNTER)); put(94, 14, O.FURNACE); put(105, 17, O.BARREL); put(105, 18, O.BARREL); put(105, 14, O.SHELF);
  put(94, 16, O.TABLE); put(95, 16, O.CHAIR); put(97, 16, O.TABLE); put(96, 16, O.CHAIR); put(98, 16, O.CHAIR); put(94, 18, O.CANDLE);   // 桌子放中排，上下各留兩排走道
  // 窯神廟:神案、燭、長凳
  put(66, 20, O.ALTAR); put(65, 20, O.CANDLE); put(67, 20, O.CANDLE); put(63, 20, O.KILNGOD); put(69, 20, O.KILNGOD);
  rect(66, 21, 66, 26, (x, y) => gset(x, y, G.CARPET));
  for (const x of [63, 64, 68, 69]) { put(x, 23, O.BENCH); if (x > 63) put(x, 26, O.BENCH); }   // 後排長凳靠南牆，兩排之間留兩格
  cont(69, 21, O.CHEST, 1, Z.hy_shrine, { holy: 1 }); put(63, 26, O.BED);
  // 石記鐵鋪:爐、鐵砧、兵器架
  put(97, 23, O.FURNACE); put(99, 23, O.ANVIL); put(102, 23, O.RACK); put(103, 23, O.RACK); put(104, 23, O.RACK); put(105, 27, O.BARREL);
  put(105, 23, O.BED); cont(97, 27, O.CHEST, 2, Z.hy_smith);
  // 回春藥鋪:櫃台、藥架、門外藥圃
  rect(63, 32, 67, 32, (x, y) => put(x, y, O.SHELF)); rect(63, 35, 67, 35, (x, y) => put(x, y, O.COUNTER));   // 櫃台前後各兩排
  put(71, 32, O.BED); cont(70, 32, O.CABINET, 0, Z.hy_apoth); put(63, 37, O.POT); put(71, 37, O.POT); put(71, 35, O.TABLE);
  rect(69, 40, 72, 42, (x, y) => { gset(x, y, G.FIELD); ZN[K(x, y)] = Z.hy_apoth; if (y !== 41) put(x, y, O.HERB); });
  // 皮匠鋪:皮架、桶
  put(75, 33, O.HIDERACK); put(76, 33, O.HIDERACK); put(79, 33, O.VAT); put(79, 34, O.VAT); put(77, 33, O.TABLE); put(75, 37, O.BED); cont(79, 37, O.CHEST, 2, Z.hy_leather);
  // 棚戶:每間四張床
  for (const b of BLD) if (b.id.startsWith('hut')) { const n = b.doors[0][1] === b.y, by = n ? b.y + 3 : b.y + 1, cy = n ? b.y + 1 : b.y + 3; for (const dx of [1, 2, 4, 5]) put(b.x + dx, by, O.BED); put(b.x + 5, cy, O.POT); cont(b.x + 1, cy, O.CABINET, 0, BIDX[b.id]); }   // 床靠在門的對面
  rect(102, 34, 106, 38, (x, y) => { if ((y === 34 || y === 38) && (x < 104 || x > 105)) put(x, y, O.FENCE); });   // 棚戶旁的雞圈：柵欄頂到牆，柵門兩格寬
  put(94, 31, O.CRATE); put(94, 40, O.BARREL);   // 兩排棚戶之間一格寬的縫：兩頭堆東西封起來
  put(106, 31, O.CRATE); put(106, 39, O.COAL); put(106, 40, O.CART);
  // 廣場:水井、早市小攤(菜、魚、肉)、長凳、告示牌
  put(GATE_X, 24, O.WELL);
  // 小攤兩兩併排、貼著鎮衙南牆；長凳兩兩併排；告示與路牌靠在榜邊。廣場中間只留水井
  [77, 78, 88, 89].forEach((x, i) => { put(x, 19, O.MSTALL); OVAR[K(x, 19)] = i % 3; });   // 菜、魚、肉、菜
  put(77, 27, O.BENCH); put(78, 27, O.BENCH); put(89, 27, O.BENCH); put(90, 27, O.BENCH);
  put(85, 19, O.SIGN); SIGNS[K(85, 19)] = `「${TOWN_NAME}」\n北：鎮衙、窯場　西北：天星分號　東北：老窯客棧\n西：窯神廟　東：石記鐵鋪　西南：回春藥鋪　南：皮匠鋪、南門`;
  put(80, 19, O.SIGN); SIGNS[K(80, 19)] = '告示：\n入夜鎖門。窯火之事，由各窯自理。\n鎮外野徑天黑後勿行。\n—— 鎮衙';
  // 燈:主街、廣場、南門內外
  for (const [x, y] of [[76, 20], [91, 20], [76, 28], [91, 28], [81, 33], [86, 33], [81, 38], [86, 38], [81, 42], [86, 42], [81, 44], [86, 44], [72, 30], [95, 30], [74, 18], [61, 30], [106, 30]]) put(x, y, O.LAMP);   // 街燈貼著牆邊（客棧門前原本在 (94,20) 的那盞拿掉：跟鐵鋪牆角夾出一格寬的口子，挪到 (92,20) 又跟 (91,20) 並排像門柱）
  // 鎮內零星的枯樹與灌木
  put(61, 28, O.DEADTREE); put(95, 27, O.BUSH); put(71, 28, O.BUSH);   // (61,40) 原本的枯樹拿掉：8A 把西柵推出去以後這裡是通往宅地的路，留著會夾出一格寬的夾道
  put(61, 27, O.BARREL); put(61, 31, O.COAL); put(61, 38, O.CRATE); put(73, 31, O.BARREL); put(73, 38, O.CRATE);   // 屋與柵、屋與屋之間一格寬的夾縫：兩頭堆雜物封起來

  // 野徑岔口:路牌
  put(FORK[0] + 2, FORK[1] - 1, O.SIGN); SIGNS[K(FORK[0] + 2, FORK[1] - 1)] = `「野徑岔口」\n北：${TOWN_NAME}南門\n西：過橋是青霧藥林，再往西南是枯骨獸徑（有灰髯狼）\n南：赤石廢礦（坑口已封）\n西北：亂葬古窯`;
  // 赤石廢礦:赤岩壁、礦口、棄置礦車
  rect(50, 64, 80, 78, (x, y) => { const d = Math.abs(x - 65.5); if (y >= 70.5 + (vnoise(x / 5, 3, 62) - .5) * 5 + Math.max(0, d - 10) * .9) put(x, y, O.CLIFF); });   // 岩壁:中段是不規則的一道稜,兩側才往下收
  rect(63, 64, 68, 69, (x, y) => put(x, y, 0)); rect(63, 70, 68, 78, (x, y) => put(x, y, O.CLIFF));
  wide(65, 70, O.MINE);   put(62, 67, O.CART); put(70, 66, O.CART); put(60, 66, O.ROCK); put(72, 68, O.ROCK);
  put(68, 67, O.SIGN); SIGNS[K(68, 67)] = '「赤石廢礦」\n坑口塌了一半，用木條釘死。';
  // 枯骨獸徑:枯樹與骨頭在下面隨機撒

  if (typeof xbkHuiyao === 'function') xbkHuiyao();   // 窯市（mk_huiyao.js）

  // 野外植被
  const free = (x, y) => !OB[K(x, y)] && ZN[K(x, y)] < 0;
  const nearRoad = (x, y) => { for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [0, 0]]) { const g = GR[K(x + dx, y + dy)]; if (g === G.PATH || g === G.COBBLE || g === G.BRIDGE || OB[K(x + dx, y + dy)] === O.DOOR) return true; } return false; };
  rect(1, 1, MW - 2, MH - 2, (x, y) => {
    if (!free(x, y)) return; const g = GR[K(x, y)]; if (g === G.WATER || g === G.PATH || g === G.BRIDGE || g === G.COBBLE) return;
    const r = h2(x, y, 11), a = areaAt(x, y), nr = nearRoad(x, y), nm = a ? a[0] : '';
    if (inTown(x, y)) { if (g === G.GRASS && !nr && r < .015) put(x, y, O.FLOWER); return; }
    if (nm === '青霧藥林') {
      if (g === G.GRASS) { if (r < .1) put(x, y, O.HERB); else if (r < .16) put(x, y, O.FLOWER); return; }
      if (r < .08) put(x, y, O.HERB); else if (r < .13) put(x, y, O.MUSHROOM); else if (nr) return; else if (r < .36) put(x, y, O.TREE); else if (r < .5) put(x, y, O.PINE); else if (r < .54) put(x, y, O.BUSH);
    } else if (nm === '枯骨獸徑') {
      if (r < .1) put(x, y, O.BONES); else if (nr) return; else if (r < .2) put(x, y, O.DEADTREE); else if (r < .3) put(x, y, O.ROCK);
    } else if (nm === '赤石廢礦') {
      if (!nr && r < .06) put(x, y, O.ROCK);
    } else if (nm === '亂葬古窯') {
      if (r < .05) put(x, y, O.BONES); else if (nr) return; else if (r < .08) put(x, y, O.DEADTREE);
    } else if (nm === '野徑岔口') {
      if (!nr && r < .08) put(x, y, O.BUSH);
    } else {
      if (r < .05) put(x, y, O.FLOWER); else if (r < .06) put(x, y, O.HERB); else if (nr) return;
      else if (r < .1) put(x, y, O.TREE); else if (r < .12) put(x, y, O.PINE); else if (r < .15) put(x, y, O.BUSH); else if (r < .16) put(x, y, O.ROCK); else if (r < .165) put(x, y, O.BERRY);
    }
  });
  // 地圖邊界樹林
  rect(0, 0, MW - 1, MH - 1, (x, y) => {
    if (!(x < 2 || y < 2 || x >= MW - 2 || y >= MH - 2) || OB[K(x, y)] || GR[K(x, y)] === G.WATER) return;
    const a = areaAt(x, y); put(x, y, a && a[0] === '枯骨獸徑' ? O.DEADTREE : h2(x, y, 13) > .35 ? O.TREE : O.PINE);
  });
  // 清出居民、動物與野獸的站位
  const natural = (o) => o === O.TREE || o === O.PINE || o === O.BUSH || o === O.ROCK || o === O.BERRY || o === O.DEADTREE;
  const clear = (x, y, r) => rect(x - r, y - r, x + r, y + r, (xx, yy) => { if (natural(OB[K(xx, yy)]) && xx > 1 && xx < MW - 2 && yy > 1 && yy < MH - 2) put(xx, yy, 0); });
  for (const d of NPCS) { for (const s of d.sched) clear(s[1], s[2], 1); clear(d.pos[0], d.pos[1], 1); }
  for (const d of ANIMALS) clear(d.pos[0], d.pos[1], 1);
  for (const l of LAIRS) { clear(l.x, l.y, 2); if (l.tr) put(l.tr[0], l.tr[1], O.TRACK); if (l.shed) { put(l.shed[0], l.shed[1], O.SHED); put(l.shed[0] + 1, l.shed[1], O.WIDE); } }   // 野外的窩（beast.js）
  for (let y = 66; y < MH; y++) OB[K(97, y)] = 0;   // 小路穿過邊界樹林
  rect(0, 38, 3, 39, (x, y) => put(x, y, 0)); put(3, 36, O.SIGN); SIGNS[K(3, 36)] = '「往官道西段」\n官道往西，1 小時到驛站，再往西是渡陰關。\n官道上有天星的騾車，也有乘黃車往來。\n—— 鎮衙';
  exitPlace('wild'); put(98, 76, O.SIGN); SIGNS[K(98, 76)] = '「往腐骨沼」\n往南 2 小時。棧道年久失修，下水當心沼蛭。\n—— 鎮衙';
  stallPlace();   // 岔口黑攤（stall.js）
  if (typeof coachPlace === 'function') coachPlace('wild');   // 南門外的乘黃車候車處（map_guandao.js）
  placeNodes();   // 採集點（gather.js）
  guyaoPlace();   // 亂葬古窯地表（dun.js）

  groundItems();   // 地上物（folk.js）
  LIGHTS.length = 0;
  for (let k = 0; k < MW * MH; k++) { const o = OB[k]; if (o && ODEF[o].l) LIGHTS.push({ x: k % MW, y: (k / MW) | 0, r: ODEF[o].l, o }); }
}
function regionName(x, y) {
  for (const b of BLD) if (bldOn(b) && x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) return b.n;
  if (!onWild()) { const m = MAPS[mapId()], T = m.town, a = m.out && areaAt(x, y); if (T && inTown(x, y)) return (T.where && T.where(x, y)) || T.name; return a ? m.name + '・' + a[0] : m.name; }
  if (inTown(x, y)) {
    if (x >= 76 && x <= 91 && y >= 20 && y <= 28) return '水井廣場';
    if (y <= 7) return '窯場';
    if (x >= 85 && y >= 31) return '窯工棚戶';
    return TOWN_NAME;
  }
  const a = areaAt(x, y); if (a) return a[0];
  if (Math.abs(x - creekX(y)) <= 2) return '小溪';
  return y < TOWN[3] ? '鎮西荒野' : '鎮南荒野';
}
