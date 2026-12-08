'use strict';
/* 地圖生成:霧鈴鎮與東郊 */
const MW = 72, MH = 49;
let GR, OB, ZN, BIN;
const DOORS = {};      // key -> {b, night, always, room, inner}
const CONT_INIT = {};  // key -> {items, lock, z, free, holy, evid}
const GITEM_INIT = [];
const LIGHTS = [];
const SIGNS = {};
const K = (x, y) => y * MW + x;
const inb = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH;
const BLD = [
  { id: 'store', n: '雜貨店', x: 4, y: 15, w: 8, h: 8, wall: O.WALL_H, floor: G.WOOD, roof: '#3f7f86', doors: [[8, 22, { night: 2 }]], wins: [[6, 22], [10, 22]] },
  { id: 'smith', n: '鐵匠鋪', x: 13, y: 16, w: 6, h: 7, wall: O.WALL_S, floor: G.STONE, roof: '#5a5866', doors: [[16, 22, { night: 2 }]], wins: [[14, 22]] },
  { id: 'houseA', n: '安婆的家', x: 4, y: 5, w: 6, h: 6, wall: O.WALL_H, floor: G.WOOD, roof: '#a8483f', doors: [[7, 10, { night: 1 }]], wins: [[5, 10]] },
  { id: 'houseB', n: '書記的家', x: 12, y: 5, w: 7, h: 6, wall: O.WALL_H, floor: G.WOOD, roof: '#8a5c34', doors: [[15, 10, { night: 1 }]], wins: [[13, 10], [17, 10]] },
  { id: 'temple', n: '晨鈴神殿', x: 28, y: 3, w: 9, h: 8, wall: O.WALL_S, floor: G.STONE, roof: '#b8b5c8', doors: [[32, 10, {}]], wins: [[30, 10], [34, 10]] },
  { id: 'manor', n: '男爵府', x: 38, y: 3, w: 8, h: 8, wall: O.WALL_H, floor: G.WOOD, roof: '#6a3d8a', doors: [[41, 10, { always: 3 }]], wins: [[39, 10], [44, 10]] },
  { id: 'inn', n: '睡鈴亭', x: 31, y: 13, w: 13, h: 10, wall: O.WALL_H, floor: G.WOOD, roof: '#b3423a', doors: [[36, 22, {}], [33, 17, { always: 2, room: 'r1', inner: 1 }], [37, 17, { inner: 1 }], [41, 17, { always: 2, inner: 1 }]], wins: [[33, 22], [39, 22]] },
  { id: 'houseC', n: '漁夫的家', x: 4, y: 27, w: 6, h: 6, wall: O.WALL_H, floor: G.WOOD, roof: '#4a7a9a', doors: [[7, 32, { night: 1 }]], wins: [[5, 32]] },
  { id: 'guard', n: '衛兵所', x: 12, y: 27, w: 7, h: 7, wall: O.WALL_S, floor: G.STONE, roof: '#4f4d5c', doors: [[15, 33, {}]], wins: [[13, 33], [17, 33]] },
  { id: 'farm', n: '農舍', x: 14, y: 36, w: 7, h: 6, wall: O.WALL_H, floor: G.WOOD, roof: '#b08a3a', doors: [[17, 41, { night: 1 }]], wins: [[15, 41], [19, 41]] },
  { id: 'herbs', n: '藥草舖', x: 30, y: 27, w: 7, h: 7, wall: O.WALL_H, floor: G.WOOD, roof: '#5d7a3a', doors: [[33, 33, { night: 2 }]], wins: [[31, 33], [35, 33]] },
  { id: 'den', n: '沒有窗戶的屋子', x: 39, y: 27, w: 6, h: 6, wall: O.WALL_H, floor: G.WOOD, roof: '#3a3a48', doors: [[42, 32, {}]], wins: [] }
];
const BIDX = {}; BLD.forEach((b, i) => BIDX[b.id] = i);
const EVID_KEY = K(13, 28);
const JAIL_POS = [15, 31], TEMPLE_POS = [32, 8], ROOM_POS = [33, 15], START_POS = [25, 27];

function buildWorld() {
  GR = new Uint8Array(MW * MH); OB = new Uint8Array(MW * MH); ZN = new Int8Array(MW * MH).fill(-1); BIN = new Int8Array(MW * MH).fill(-1);
  const put = (x, y, o) => { OB[K(x, y)] = o; };
  const gset = (x, y, g) => { GR[K(x, y)] = g; };
  const rect = (x0, y0, x1, y1, fn) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) fn(x, y); };
  const cont = (x, y, o, lock, items, z, extra) => { put(x, y, o); CONT_INIT[K(x, y)] = Object.assign({ items, lock, z }, extra || {}); };
  const gi = (x, y, id, n, z) => GITEM_INIT.push({ x, y, id, n, z });

  // 地表
  rect(0, 0, MW - 1, MH - 1, (x, y) => gset(x, y, x < 48 ? G.GRASS : G.DGRASS));
  for (let y = 0; y < MH; y++) { const cx = 56 + Math.round(1.6 * Math.sin(y * .35)); for (let x = cx - 1; x <= cx + 1; x++) gset(x, y, G.WATER); }
  rect(3, 24, 47, 25, (x, y) => gset(x, y, G.COBBLE));
  rect(48, 24, 70, 25, (x, y) => gset(x, y, GR[K(x, y)] === G.WATER ? G.BRIDGE : G.PATH));
  rect(24, 3, 25, 45, (x, y) => gset(x, y, G.COBBLE));
  rect(3, 12, 46, 12, (x, y) => { if (GR[K(x, y)] === G.GRASS) gset(x, y, G.PATH); });
  rect(3, 34, 46, 34, (x, y) => { if (GR[K(x, y)] === G.GRASS) gset(x, y, G.PATH); });
  rect(20, 20, 29, 29, (x, y) => gset(x, y, G.COBBLE));
  for (const [x, y] of [[7, 11], [15, 11], [32, 11], [41, 11], [8, 23], [16, 23], [36, 23], [7, 33], [42, 33], [17, 42]]) gset(x, y, G.PATH);

  // 城牆
  rect(2, 2, 47, 46, (x, y) => { if (x === 2 || x === 47 || y === 2 || y === 46) put(x, y, O.WALL_T); });
  put(47, 24, 0); put(47, 25, 0);

  // 建築
  BLD.forEach((b, bi) => {
    const x1 = b.x + b.w - 1, y1 = b.y + b.h - 1;
    rect(b.x, b.y, x1, y1, (x, y) => {
      ZN[K(x, y)] = bi; BIN[K(x, y)] = bi;
      if (x === b.x || x === x1 || y === b.y || y === y1) { put(x, y, b.wall); gset(x, y, b.floor); }
      else { gset(x, y, b.floor); put(x, y, 0); }
    });
    if (b.id === 'inn') {
      rect(32, 17, 42, 17, (x, y) => put(x, y, O.WALL_H));
      for (const x of [35, 39]) rect(x, 14, x, 16, (xx, yy) => put(xx, yy, O.WALL_H));
    }
    for (const [x, y, d] of b.doors) { put(x, y, O.DOOR); DOORS[K(x, y)] = Object.assign({ b: bi }, d); }
    for (const [x, y] of b.wins) put(x, y, b.wall === O.WALL_S ? O.WIN_S : O.WIN_H);
  });
  const Z = BIDX;
  // 雜貨店
  rect(5, 16, 9, 16, (x, y) => put(x, y, O.SHELF)); rect(5, 18, 8, 18, (x, y) => put(x, y, O.COUNTER));
  cont(5, 17, O.CHEST, 2, [['gold', [90, 160]], ['ring', 1]], Z.store); put(10, 16, O.SHELF); put(10, 17, O.BED);
  put(5, 21, O.CRATE); put(10, 21, O.BARREL);
  gi(5, 20, 'bread', 2, Z.store); gi(6, 20, 'apple', 3, Z.store); gi(10, 20, 'cheese', 1, Z.store); gi(9, 20, 'ale', 1, Z.store);
  // 鐵匠鋪
  put(14, 17, O.FURNACE); put(15, 18, O.ANVIL); put(16, 17, O.RACK); put(17, 17, O.RACK); put(17, 21, O.BARREL); put(14, 20, O.BED);
  cont(14, 21, O.CHEST, 2, [['gold', [60, 120]], ['dagger', 1]], Z.smith); gi(17, 19, 'dagger', 1, Z.smith);
  // 安婆的家
  put(5, 6, O.BED); cont(8, 6, O.CABINET, 0, [['ring', 1], ['book', 1], ['bread', 1], ['gold', [15, 30]]], Z.houseA); put(5, 9, O.POT); put(8, 9, O.TABLE); put(7, 8, O.CHAIR);
  // 書記的家
  put(13, 6, O.BED); put(17, 6, O.BED); put(14, 6, O.SHELF); put(15, 6, O.SHELF); put(13, 9, O.TABLE); put(14, 9, O.CHAIR);
  cont(17, 9, O.CABINET, 0, [['watch', 1], ['book', 1], ['gold', [30, 60]]], Z.houseB); gi(16, 7, 'book', 1, Z.houseB);
  // 神殿
  put(32, 4, O.ALTAR); put(30, 4, O.STATUE); put(34, 4, O.STATUE); put(31, 4, O.CANDLE); put(33, 4, O.CANDLE);
  rect(32, 5, 32, 9, (x, y) => gset(x, y, G.CARPET));
  for (const x of [30, 31, 33, 34]) put(x, 7, O.BENCH);
  cont(35, 5, O.CHEST, 1, [['gold', [60, 120]]], Z.temple, { holy: 1 }); put(29, 9, O.BED); put(35, 9, O.POT);
  // 男爵府
  put(44, 4, O.BED); cont(39, 4, O.CABINET, 0, [['necklace', 1], ['perfume', 1], ['gold', [80, 140]]], Z.manor); put(40, 4, O.SHELF); put(41, 4, O.SHELF);
  put(41, 7, O.TABLE); put(40, 7, O.CHAIR); put(42, 7, O.CHAIR); put(39, 9, O.CANDLE); put(43, 9, O.STATUE);
  cont(44, 9, O.CHEST, 4, [['crest', 1], ['gem', 1], ['gold', [250, 350]]], Z.manor);
  rect(40, 6, 43, 8, (x, y) => gset(x, y, G.CARPET)); gi(39, 6, 'candle', 1, Z.manor); gi(43, 5, 'perfume', 1, Z.manor);
  // 旅店
  put(32, 14, O.BED); cont(34, 14, O.CABINET, 0, [], Z.inn, { free: 1 }); put(36, 14, O.BED); put(38, 14, O.BED); put(42, 14, O.BED);
  cont(40, 14, O.CHEST, 3, [['gold', [120, 200]], ['ale', 2]], Z.inn);
  rect(39, 19, 42, 19, (x, y) => put(x, y, O.COUNTER)); put(42, 21, O.BARREL); put(41, 21, O.BARREL); put(32, 18, O.FURNACE);
  put(33, 20, O.TABLE); put(32, 20, O.CHAIR); put(34, 20, O.CHAIR); put(37, 20, O.TABLE); put(38, 20, O.CHAIR); put(36, 18, O.CANDLE);
  // 漁夫的家
  put(5, 31, O.BED); put(8, 31, O.BED); put(5, 29, O.TABLE); cont(8, 29, O.CABINET, 0, [['fish', 2], ['gold', [10, 25]]], Z.houseC); put(5, 28, O.BARREL);
  // 衛兵所
  put(14, 29, O.TABLE); put(17, 28, O.RACK); put(16, 28, O.RACK); put(13, 32, O.BED); put(17, 32, O.BED); put(17, 30, O.CANDLE);
  cont(13, 28, O.CHEST, 3, [['ssword', 1], ['gold', [40, 80]]], Z.guard, { evid: 1 });
  // 農舍
  put(15, 37, O.BED); put(19, 37, O.BED); put(19, 40, O.BED); put(17, 39, O.TABLE); put(16, 39, O.CHAIR);
  cont(15, 40, O.CABINET, 0, [['bread', 2], ['egg', 3], ['gold', [10, 25]]], Z.farm);
  rect(4, 36, 11, 43, (x, y) => { gset(x, y, G.FIELD); ZN[K(x, y)] = Z.farm; if (y % 2 === 1) put(x, y, O.CROP); });
  put(6, 40, O.SCARECROW); put(13, 44, O.WELL); gi(12, 40, 'egg', 1, Z.farm); gi(13, 42, 'egg', 1, Z.farm);
  // 藥草舖
  rect(31, 30, 33, 30, (x, y) => put(x, y, O.COUNTER)); rect(32, 28, 34, 28, (x, y) => put(x, y, O.SHELF));
  cont(34, 32, O.CABINET, 0, [['heal', 2], ['herb', 3], ['gold', [30, 60]]], Z.herbs); put(35, 32, O.BED); put(35, 28, O.POT); put(31, 28, O.POT);
  // 沒有窗戶的屋子
  put(40, 28, O.CRATE); put(40, 29, O.CRATE); put(43, 28, O.BED); put(40, 31, O.BARREL);
  cont(43, 31, O.CHEST, 3, [['gem', 1], ['pick', 3], ['shadow', 1], ['gold', [150, 250]]], Z.den);
  // 廣場
  put(24, 24, O.FOUNTAIN); put(25, 24, O.BLOCK); put(24, 25, O.BLOCK); put(25, 25, O.BLOCK);
  put(27, 21, O.BOARD); put(21, 21, O.STALL); put(22, 21, O.STALL);
  for (const [x, y] of [[20, 20], [29, 20], [20, 29], [29, 29], [45, 23], [45, 26], [10, 23], [38, 26], [23, 13], [26, 33], [10, 13], [45, 13], [12, 35], [38, 35]]) put(x, y, O.LAMP);
  put(27, 28, O.BENCH); put(22, 28, O.BENCH); put(26, 22, O.SIGN); SIGNS[K(26, 22)] = '「霧鈴鎮中央廣場」\n北:神殿、男爵府　東:東門、森林\n西:雜貨店、鐵匠鋪　南:農場、墓園';
  put(49, 23, O.SIGN); SIGNS[K(49, 23)] = '「東郊」\n草原有史萊姆出沒。過橋後的森林有狼群與盜賊,後果自負。\n—— 霧鈴鎮衛兵所';
  // 池塘
  rect(28, 36, 38, 44, (x, y) => { const d = ((x - 33.5) / 3.4) ** 2 + ((y - 40.5) / 2.5) ** 2; if (d < 1) gset(x, y, G.WATER); else if (d < 1.9) gset(x, y, G.SAND); });
  put(35, 37, O.BENCH);
  // 墓園
  rect(40, 36, 45, 43, (x, y) => { if (x === 40 || x === 45 || y === 36 || y === 43) put(x, y, O.FENCE); });
  put(40, 40, 0); put(43, 36, 0);
  for (const y of [38, 40, 42]) { put(42, y, O.TOMB); put(44, y, O.TOMB); }

  // 東郊:營地與遺跡先保留空地
  const reserved = new Uint8Array(MW * MH);
  rect(60, 4, 69, 12, (x, y) => reserved[K(x, y)] = 1); rect(60, 36, 69, 44, (x, y) => reserved[K(x, y)] = 1);
  for (let y = 12; y <= 37; y++) { if (GR[K(64, y)] === G.DGRASS) gset(64, y, G.PATH); }
  put(62, 6, O.TENT); put(67, 6, O.TENT); put(68, 10, O.TENT); put(65, 9, O.FIRE); put(69, 7, O.CRATE); put(60, 9, O.CRATE);
  rect(63, 7, 67, 10, (x, y) => { if (h2(x, y, 5) > .4) gset(x, y, G.PATH); });
  cont(62, 10, O.CHEST, 3, [['gold', [200, 300]], ['gem', 1], ['ssword', 1]], -1);
  rect(61, 37, 68, 43, (x, y) => {
    if (h2(x, y, 8) > .2) gset(x, y, G.STONE);
    if ((x === 61 || x === 68 || y === 37 || y === 43) && h2(x, y, 9) > .28) put(x, y, O.WALL_R);
  });
  for (const [x, y] of [[64, 37], [64, 43], [65, 43], [61, 40], [68, 39]]) put(x, y, 0);
  put(65, 38, O.STATUE); cont(67, 42, O.CHEST, 2, [['watch', 1], ['heal', 2], ['gold', [100, 160]]], -1, { v: 1 });

  // 隨機植被
  const free = (x, y) => !OB[K(x, y)] && ZN[K(x, y)] < 0 && !reserved[K(x, y)];
  rect(3, 3, 46, 45, (x, y) => {
    if (!free(x, y) || GR[K(x, y)] !== G.GRASS) return;
    let near = false; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const g = GR[K(x + dx, y + dy)], o = OB[K(x + dx, y + dy)]; if (g === G.PATH || g === G.COBBLE || o === O.DOOR) near = true; }
    const r = h2(x, y, 11);
    if (r < .07) put(x, y, O.FLOWER);
    else if (near) return;
    else if (r < .13) put(x, y, O.TREE); else if (r < .15) put(x, y, O.BUSH); else if (r < .16) put(x, y, O.PINE);
  });
  rect(48, 1, 70, 47, (x, y) => {
    if (!free(x, y) || GR[K(x, y)] !== G.DGRASS) return;
    const r = h2(x, y, 12);
    if (x <= 53) { if (r < .03) put(x, y, O.TREE); else if (r < .10) put(x, y, O.FLOWER); else if (r < .135) put(x, y, O.HERB); else if (r < .155) put(x, y, O.BUSH); else if (r < .17) put(x, y, O.ROCK); }
    else if (x <= 58) { if (r < .07) put(x, y, O.HERB); else if (r < .14) put(x, y, O.FLOWER); else if (r < .16) put(x, y, O.ROCK); }
    else { if (r < .15) put(x, y, O.TREE); else if (r < .25) put(x, y, O.PINE); else if (r < .28) put(x, y, O.MUSHROOM); else if (r < .295) put(x, y, O.HERB); else if (r < .315) put(x, y, O.BERRY); else if (r < .33) put(x, y, O.ROCK); }
  });
  // 邊界樹林
  rect(0, 0, MW - 1, MH - 1, (x, y) => {
    const edge = x < 2 || y < 2 || y > 46 || x === MW - 1 || (x >= 48 && (y === 0 || y === MH - 1));
    if (edge && GR[K(x, y)] !== G.WATER && !(x >= 48 && (y === 24 || y === 25) && x < MW - 1)) put(x, y, h2(x, y, 13) > .35 ? O.TREE : O.PINE);
  });
  // 清出居民與怪物的站位
  const natural = (o) => o === O.TREE || o === O.PINE || o === O.BUSH || o === O.ROCK || o === O.BERRY;
  const clear = (x, y, r) => rect(x - r, y - r, x + r, y + r, (xx, yy) => { if (inb(xx, yy) && natural(OB[K(xx, yy)]) && xx > 2 && xx < MW - 1 && yy > 2 && yy < MH - 2) put(xx, yy, 0); });
  for (const d of NPCS) { for (const s of d.sched) clear(s[1], s[2], 1); clear(d.pos[0], d.pos[1], 1); }
  for (const d of ANIMALS) clear(d.pos[0], d.pos[1], 1);
  for (const m of MONSTER_SPAWNS) clear(m[1], m[2], 1);

  LIGHTS.length = 0;
  for (let k = 0; k < MW * MH; k++) { const o = OB[k]; if (o && ODEF[o].l) LIGHTS.push({ x: k % MW, y: (k / MW) | 0, r: ODEF[o].l, o }); }
}
function regionName(x, y) {
  for (const b of BLD) if (x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) return b.n;
  if (x >= 20 && x <= 29 && y >= 20 && y <= 29) return '中央廣場';
  if (x >= 4 && x <= 13 && y >= 35 && y <= 45) return '麥田';
  if (x >= 40 && x <= 45 && y >= 36 && y <= 43) return '墓園';
  if (x >= 28 && x <= 38 && y >= 36 && y <= 44) return '池塘';
  if (x < 48) return '霧鈴鎮';
  if (x >= 60 && y >= 4 && y <= 12) return '盜賊營地';
  if (x >= 60 && y >= 36 && y <= 44) return '古老遺跡';
  if (x <= 54) return '東郊草原';
  if (x <= 58) return '鈴河';
  return '幽暗森林';
}
