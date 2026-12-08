'use strict';
/* 物品與店鋪貨表：載入時由舊版 SHL_DATA（ITEMS、BASES、PRICES、BUILDINGS）轉出，欄位照第二版程式用的形狀
 * n 名稱、t 類別、v 價值、w 重量、sat 飽食、heal 回體力、atk 攻、def 防、gift 送禮好感、ic 圖示代號（SHL_ICONS 或本檔 ICONS） */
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
  }
  for (const [id, B] of Object.entries(D.BASES)) {
    // shortcut: 攻取傷害下限、防取護甲三分之一，只為接上現有單一武器／防具欄；V2-D 照舊版十格裝備重做
    const it = out[id] = { n: B.name, t: B.dmg ? 'weapon' : B.armor ? 'armor' : B.slot === 'ring' || B.slot === 'amulet' ? 'valuable' : 'gear', v: price(id, B.val), w: B.wt, ic: B.ic };
    if (B.dmg) it.atk = B.dmg[0];
    if (B.armor && !B.dmg) it.def = Math.max(1, Math.round(B.armor / 3));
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
    mush_stone: { n: '石菇', t: 'food', v: 3, w: 1, sat: 6, ic: 'mush_stone' } // 代號與名稱照舊版 craft_data.js（第二版未載入）
  });
  // 待刪：霧鈴鎮舊代號別名，只給 people.js／world.js／委託段落與舊存檔用，V2-B 合併後刪
  const OLD = { apple: 'bread', cheese: 'bread', stew: 'ration', fish: 'ration', ale: 'tea', mushroom: 'mush_stone', heal: 'pot_hp',
    dagger: 'offblade', ssword: 'blade_short', isword: 'saber', club: 'blade_rust', halberd: 'spear', chain: 'mail',
    necklace: 'jade', gem: 'ring_jade', candle: 'jade', book: 'amulet', perfume: 'amulet', watch: 'ring_jade', crest: 'jade',
    herb: 'herb_zx', jelly: 'leech_gland', pelt: 'hide', flower: 'leaf_qx', bone: 'meat' };
  for (const k in OLD) out[k] = out[OLD[k]];
  return out;
})();
const TYPE_NAME = { food: '食物', potion: '藥水', drug: '藥品', weapon: '武器', armor: '防具', gear: '裝備', tool: '工具', valuable: '飾品', material: '素材', goods: '貨物', scroll: '殘卷', quest: '任務', gold: '錢' };

/* 貨表：[物品, 數量]。舊版每列是 [代號, 標價, 數量或稀有度]，數量不是數字的（裝備）算 1 件 */
const SHOPS = {};
for (const id of ['hy_market', 'hy_apoth', 'hy_smith', 'hy_leather', 'hy_inn']) {
  const B = SHL_DATA.BUILDINGS[id];
  SHOPS[id] = { n: B.name, stock: (B.stock || []).map(r => [r[0], typeof r[2] === 'number' ? r[2] : 1]) };
}
SHOPS.hy_inn.stock.push(['wood', 10]); // 舊版客棧賣柴（SHL_DATA.CAMP.INN_WOOD），不在 stock 表裡
SHOPS.fence = { n: '黑市', stock: [['pick', 6], ['shadow', 3], ['offblade', 1], ['pot_hp', 2]], fence: 1 };
// 待刪：霧鈴鎮舊店鍵別名（people.js 的 shop 欄位用），V2-B 合併後刪
Object.assign(SHOPS, { general: SHOPS.hy_market, smith: SHOPS.hy_smith, inn: SHOPS.hy_inn, herbs: SHOPS.hy_apoth, flowers: SHOPS.hy_market });
