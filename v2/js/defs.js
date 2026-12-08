'use strict';
/* 霧鈴鎮物語 — 常數、物品、居民資料 */
const G = { GRASS: 0, PATH: 1, COBBLE: 2, WATER: 3, WOOD: 4, STONE: 5, FIELD: 6, BRIDGE: 7, CARPET: 8, SAND: 9, DGRASS: 10 };
const O = {
  NONE: 0, WALL_H: 1, WALL_S: 2, WALL_T: 3, WALL_R: 4, DOOR: 5, WIN_H: 6, WIN_S: 7, TREE: 8, PINE: 9, BUSH: 10,
  FLOWER: 11, ROCK: 12, FENCE: 13, FOUNTAIN: 14, BLOCK: 15, WELL: 16, STALL: 17, CRATE: 18, BARREL: 19, CHEST: 20,
  BED: 21, TABLE: 22, CHAIR: 23, SHELF: 24, COUNTER: 25, ANVIL: 26, FURNACE: 27, ALTAR: 28, STATUE: 29, SIGN: 30,
  LAMP: 31, CROP: 32, HERB: 33, TOMB: 34, FIRE: 35, TENT: 36, BENCH: 37, BOARD: 38, CABINET: 39, POT: 40, RACK: 41,
  SCARECROW: 42, MUSHROOM: 43, CANDLE: 44, BERRY: 45
};
// n 名稱, b 阻擋移動, s 阻擋視線, l 光源半徑(格), t 檢視文字
const ODEF = [];
(function () {
  const d = (id, n, b, s, l, t) => { ODEF[id] = { n, b: !!b, s: !!s, l: l || 0, t: t || '' }; };
  d(O.NONE, '', 0, 0);
  d(O.WALL_H, '牆壁', 1, 1); d(O.WALL_S, '石牆', 1, 1); d(O.WALL_T, '城牆', 1, 1);
  d(O.WALL_R, '殘牆', 1, 1, 0, '長滿青苔的殘牆,不知道立在這裡多少年了。');
  d(O.DOOR, '門', 0, 0); d(O.WIN_H, '窗戶', 1, 0, 1.6); d(O.WIN_S, '窗戶', 1, 0, 1.6);
  d(O.TREE, '樹', 1, 0); d(O.PINE, '松樹', 1, 0); d(O.BUSH, '灌木', 1, 0);
  d(O.FLOWER, '野花', 0, 0); d(O.ROCK, '岩石', 1, 0, 0, '一塊普通的石頭。');
  d(O.FENCE, '柵欄', 1, 0); d(O.FOUNTAIN, '噴水池', 1, 0); d(O.BLOCK, '噴水池', 1, 0);
  d(O.WELL, '水井', 1, 0); d(O.STALL, '攤位', 1, 0, 0, '擺滿鮮花和水果的攤位,是莉莉的。');
  d(O.CRATE, '木箱', 1, 0, 0, '釘死的木箱,裡面是些不值錢的雜物。');
  d(O.BARREL, '木桶', 1, 0, 0, '木桶裡飄出麥酒的氣味。');
  d(O.CHEST, '寶箱', 1, 0); d(O.BED, '床', 1, 0);
  d(O.TABLE, '桌子', 1, 0, 0, '桌上有幾道刀痕和乾掉的酒漬。');
  d(O.CHAIR, '凳子', 0, 0); d(O.SHELF, '架子', 1, 0, 0, '架上的東西擺得整整齊齊。');
  d(O.COUNTER, '櫃台', 1, 0, 0, '櫃台後面沒有人。');
  d(O.ANVIL, '鐵砧', 1, 0, 0, '老霍的鐵砧,表面被敲得發亮。');
  d(O.FURNACE, '爐火', 1, 0, 3.2, '爐火燒得正旺,靠近就覺得暖。');
  d(O.ALTAR, '祭壇', 1, 0, 2.6); d(O.STATUE, '石像', 1, 0, 0, '一尊手持鈴鐺的石像,臉已經被風雨磨平。');
  d(O.SIGN, '路牌', 1, 0); d(O.LAMP, '街燈', 1, 0, 3.6); d(O.CROP, '小麥', 0, 0);
  d(O.HERB, '藥草', 0, 0); d(O.TOMB, '墓碑', 1, 0); d(O.FIRE, '營火', 1, 0, 4.2, '營火劈啪作響。');
  d(O.TENT, '帳篷', 1, 0, 0, '破舊的帳篷,裡面只有發臭的毯子。');
  d(O.BENCH, '長椅', 1, 0, 0, '可以坐下來歇腳的長椅。');
  d(O.BOARD, '委託告示板', 1, 0); d(O.CABINET, '櫃子', 1, 0);
  d(O.POT, '盆栽', 1, 0, 0, '照顧得很好的盆栽。');
  d(O.RACK, '武器架', 1, 0, 0, '架上的武器都用鐵鍊鎖著。');
  d(O.SCARECROW, '稻草人', 1, 0, 0, '稻草人盯著你看。至少感覺上是這樣。');
  d(O.MUSHROOM, '蘑菇', 0, 0); d(O.CANDLE, '燭台', 1, 0, 3); d(O.BERRY, '野莓叢', 1, 0);
})();

const SKILLS = {
  melee: ['格鬥', '近身攻擊的命中與傷害'], evade: ['閃避', '躲開敵人的攻擊'],
  pick: ['扒竊', '從別人身上摸走東西'], stealth: ['隱密', '行竊時不被目擊'],
  lock: ['開鎖', '撬開上鎖的門與箱子'], barter: ['交涉', '買賣價格與賄賂'],
  gather: ['採集', '採得更多藥草與作物']
};

const SKIN = ['#f3c9a5', '#e0a67e', '#b97a56', '#f7dcc4'];

/* 居民:sched = [開始小時, x, y, 活動半徑],sleep = [就寢, 起床] */
