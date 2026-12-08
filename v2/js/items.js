'use strict';
/* 物品與店鋪貨表：載入時由舊版 SHL_DATA（ITEMS、BASES、PRICES、BUILDINGS）轉出，欄位照第二版程式用的形狀
 * n 名稱、t 類別、v 價值、w 重量、sat 飽食、heal 回生命、fat 疲累、裝備欄位見下、gift 送禮好感、ic 圖示代號（SHL_ICONS 或本檔 ICONS） */
const ITEMS = (() => {
  const D = SHL_DATA, out = {};
  // 基本價：灰窯鎮行情，沒有就取任一家店的標價
  const listed = {};
  for (const b of Object.values(D.BUILDINGS)) for (const r of [].concat(b.stock || [], b.pool || [], b.fixed || [])) if (!(r[0] in listed)) listed[r[0]] = r[1];
  const price = (id, val) => D.PRICES.huiyao[id] ?? val ?? listed[id] ?? 1;
  for (const [id, I] of Object.entries(D.ITEMS)) {
    const u = I.use || {}, t = I.type === 'use' ? (u.food ? 'food' : u.hp ? 'potion' : 'drug') : { mat: 'material', goods: 'goods', quest: 'quest', scroll: 'scroll', tool: 'tool' }[I.type] || 'material';
    out[id] = { n: I.name, t, v: price(id, I.val), w: I.wt, ic: I.ic || id };
    if (u.food) out[id].sat = u.food;
    if (u.hp) out[id].heal = u.hp;
    if (u.fat) out[id].fat = u.fat;
  }
  for (const [id, B] of Object.entries(D.BASES)) {
    const it = out[id] = { n: B.name, t: B.dmg ? 'weapon' : B.armor ? 'armor' : B.slot === 'ring' || B.slot === 'amulet' ? 'valuable' : 'gear', v: price(id, B.val), w: B.wt, ic: B.ic };
    // 裝備照舊版十格：slot 部位、dmg 傷害範圍、armor 護甲、wtype 武器類別、ac 輕重甲、shield 盾、cap 加負重、req 素質門檻、two 雙手
    for (const k of ['slot', 'dmg', 'armor', 'wtype', 'ac', 'shield', 'cap', 'req']) if (B[k] !== undefined) it[k] = B[k];
    if (B.twoHanded) it.two = 1;
    if (it.t === 'valuable') it.gift = 8;
  }
  // 第二版自有物品（舊資料沒有，現有玩法要用）
  Object.assign(out, {
    gold: { n: '銀兩', t: 'gold', v: 1, w: 0, ic: 'ui_coin' },
    pick: { n: '開鎖針', t: 'tool', v: 15, w: 0, ic: 'pick' },
    shadow: { n: '影行藥水', t: 'potion', v: 90, w: 1, buff: 'shadow', ic: 'potion', c: '#8a63d2' },
    egg: { n: '雞蛋', t: 'food', v: 2, w: 0, sat: 10, ic: 'egg' },
    berry: { n: '野莓', t: 'food', v: 1, w: 0, sat: 8, ic: 'berry' },
    wheat: { n: '麥穗', t: 'material', v: 1, w: 0, ic: 'wheat' },
    mush_stone: { n: '石菇', t: 'food', v: 3, w: 1, sat: 6, ic: 'mush_stone' }, // 代號與名稱照舊版 craft_data.js（第二版未載入）
    // 符：照舊版 craft_fu.js 的 ITEMS（那支檔還掛製符的合成引擎，第二版不載），收購價 6 照它的 PRICES；用法在 combat.js useFu
    fu_dingpo: { n: '定魄符', t: 'fu', v: 6, w: 0, fu: 'dingpo', ic: 'st_stagger', desc: '戰鬥中用：敵人失衡，打斷蓄力與吟唱。' },
    fu_hushen: { n: '護身符', t: 'fu', v: 6, w: 0, fu: 'hushen', ic: 'st_guard', desc: '戰鬥中用：擋 16 點傷害，3 息。' },
    // 採集用（V2-M）：照抄舊版 craft_cook.js、craft_forge.js 的定義與灰窯行情。那兩檔一載入會改市集貨表、多一項打造熟練，所以不整檔載入
    ye_cai: { n: '野菜', t: 'material', v: 1, w: 1, ic: 'ye_cai' },
    snow_water: { n: '雪水', t: 'material', v: 1, w: 1, ic: 'snow_water' },
    pickaxe: { n: '礦鎬', t: 'tool', v: 12, w: 3, ic: 'pickaxe' }
  });
  return out;
})();
const TYPE_NAME = { food: '食物', potion: '藥水', drug: '藥品', weapon: '武器', armor: '防具', gear: '裝備', tool: '工具', valuable: '飾品', material: '素材', goods: '貨物', scroll: '殘卷', fu: '符', quest: '任務', gold: '錢' };

/* 貨表：[物品, 數量, 標價]；buys 收購哪幾類（照舊版 BUILDINGS）。
   舊版每列是 [代號, 標價, 數量或稀有度]：裝備一件，物品沒寫數量的照舊版 stockRow 算 5 件 */
const SHOPS = {};
for (const id of ['hy_market', 'hy_apoth', 'hy_smith', 'hy_leather', 'hy_inn']) {
  const B = SHL_DATA.BUILDINGS[id];
  SHOPS[id] = { n: B.name, buys: B.buys, stock: (B.stock || []).map(r => [r[0], SHL_DATA.BASES[r[0]] ? 1 : typeof r[2] === 'number' ? r[2] : 5, r[1]]) };
}
SHOPS.hy_inn.stock.push(['wood', 10, SHL_DATA.CAMP.INN_WOOD]); // 舊版客棧賣柴（1 兩一根），不在 stock 表裡
// 野徑岔口的黑攤（V2-O，規則在 stall.js）：舊版 black_data.js YJ-03 的 stock 是空的，架上只有 wild_data.js 熟面多賣的那一樣（提神湯藥 11 兩 ×2）；
// 收價照渡陰關行情（舊版 black.js：黑攤的貨銷往渡陰關）。麻布袋（hand_data.js 上架 3 個）第二版沒有這樣物品，不上架
SHOPS.heitan_0 = { n: '岔口黑攤', buys: 'all', fence: 1, prices: SHL_DATA.PRICES.duyin, stock: [['pot_ft', 2, 11]] };
