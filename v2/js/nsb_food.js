'use strict';
/* 第 36 批 VC 南山南半的吃的（鎮南城、招搖鎮）：招搖港的海水能釣魚了、本地獸有自己的肉、灘上礁上田邊採得到、四道本地菜、兩間客店能下廚。
 *   水產：石斑（招搖港，白天常見）、文鰩魚（招搖港，只在夜裡上鉤，要拉竿）、海蠣（南灘的石頭上撿）、海蛇段（長右村礁邊的海蛇、沉船灣的海蛇）。
 *   肉：長右肉（柢山的長右；本地人忌口，說吃了要發大水，北邊的人不管）、猾褢肉（紅土坡的猾褢）、赤蛇段（紅土坡的赤蛇）。
 *   草木：海菜（南灘礁上）、芭蕉（長右村）、南薑（招搖山林下）、甘蔗（成山村田邊；解暑，治輕的熱症）。
 *   菜：祝餘飯糰（一天不餓）、清蒸文鰩（食之不狂：安神）、蛇段酒燜（解乏）、乾貝粥（補，治輕的熱症）。辣串不補做法：肉＋辣椒烤是辣子肉（cook.js），會搶掉。
 *   下廚：招搖客店（阮嫂）、鎮南客店（裴絲雨）的灶，掌櫃在店裡就借得到（借灰窯客棧那一套灶）。兩位掌櫃、夜市的攤也賣。
 * 測試：tests/nsb_food.js。 */

/* ---------- 物品 ---------- */
const NSB_FOOD = {
  nsb_banyu: { n: '石斑', t: 'material', v: 6, w: 1, cls: 'beast', taste: [['xian', 2], ['bao', 1]], raw: 'fish', desc: '招搖港礁邊的家常海魚，褐身黑斑。白天就咬鉤，清蒸、煮湯都好。生吃鬧肚子。' },
  nsb_wenyao: { n: '文鰩魚', t: 'material', v: 16, w: 1, cls: 'beast', gift: 6, taste: [['xian', 3], ['bu', 1]], raw: 'fish', desc: '魚身鳥翼，夜裡貼著海面飛。只有天黑才上鉤。老人說吃了不發狂，清蒸最好。' },
  nsb_oyster: { n: '海蠣', t: 'material', v: 3, w: 0, cls: 'beast', taste: [['xian', 2], ['bu', 1]], raw: 'fish', desc: '南灘石頭上一片片的疙瘩殼，撬開是白肉。退潮撿，煮湯鮮。生吃要看運氣。' },
  nsb_seasnake: { n: '海蛇段', t: 'material', v: 5, w: 1, cls: 'beast', taste: [['bu', 2], ['xian', 1]], raw: 'meat', desc: '藍白環紋的海蛇切成段。牙有毒，肉沒有。漁家拿來燜酒，說補腰。' },
  nsb_cymeat: { n: '長右肉', t: 'material', v: 7, w: 1, cls: 'beast', taste: [['bao', 2], ['ni', 1]], raw: 'meat', desc: '柢山長右的肉，瘦，帶腥。南山人不吃，說吃了那年要發大水；北邊的人不信這個，收得貴。' },
  nsb_hhmeat: { n: '猾褢肉', t: 'material', v: 9, w: 2, cls: 'beast', taste: [['bao', 3], ['ni', 2]], raw: 'meat', desc: '紅土坡猾褢的肉，肥，像豬。脖子上那圈硬鬃要先燎掉。燉久了才爛。' },
  nsb_shed: { n: '赤蛇段', t: 'material', v: 4, w: 0, cls: 'beast', taste: [['bu', 2], ['nuan', 1]], raw: 'meat', desc: '紅土坡赤蛇的肉，一段一段。烤了下酒，夜市的人說吃了夜裡不睏。' },
  nsb_haicai: { n: '海菜', t: 'material', v: 2, w: 0, cls: 'herb', taste: [['xian', 1], ['liang', 1]], desc: '南灘礁石上刮下來的海菜，曬乾了又韌又不吸潮。煮湯、包東西都用得上。' },
  nsb_jiao: { n: '芭蕉', t: 'food', v: 2, w: 1, cls: 'crop', sat: 10, fat: -2, taste: [['bao', 1], ['liang', 1]], desc: '長右村屋後的芭蕉，一串十幾根，青的放兩天就黃。剝了就吃。' },
  nsb_jiang: { n: '南薑', t: 'material', v: 3, w: 0, cls: 'herb', taste: [['nuan', 2]], desc: '招搖山林下的南薑，根粉紅、帶節，比北邊的薑衝。蒸魚去腥。' },
  nsb_cane: { n: '甘蔗', t: 'food', v: 2, w: 1, cls: 'crop', sat: 4, fat: -6, taste: [['liang', 1]], desc: '成山村田邊的紫皮甘蔗，啃一節，汁甜，解暑。中了輕的熱症，嚼兩節就好些。' }
};
for (const id in NSB_FOOD) {
  const I = NSB_FOOD[id];
  ITEMS[id] = Object.assign({ ic: id }, ...['n', 't', 'v', 'w', 'sat', 'fat', 'gift', 'desc'].filter(k => I[k] !== undefined).map(k => ({ [k]: I[k] })));
  SHL_DATA.ITEMS[id] = { name: I.n, g: I.n[0], wt: I.w, type: I.t === 'material' ? 'mat' : I.t, desc: I.desc };
  SHL_DATA.ITEM_CLASS[id] = I.cls; CK.peng.mats[id] = I.taste;
  if (I.raw) { SICK_RAW[id] = SICK_RAW[I.raw === 'fish' ? 'river_fish' : 'meat']; FEEL_RAW.push(id); }
}
CK_FISH.push('nsb_banyu', 'nsb_wenyao', 'nsb_oyster');
CK_MEAT.push('nsb_cymeat', 'nsb_hhmeat', 'nsb_shed', 'nsb_seasnake');
Object.assign(DRY_IN, { nsb_banyu: ['fish', 1], nsb_wenyao: ['fish', 2], nsb_cymeat: ['meat', 1], nsb_hhmeat: ['meat', 2], nsb_shed: ['meat', 1], nsb_seasnake: ['meat', 1] });
SICK_MED.nsb_cane = { re: 0 };   // 甘蔗解暑：輕的熱症

/* ---------- 釣：招搖港是海水 ---------- */
FISH_WATER.zhaoyao = 'zysea';
Object.assign(FISH_KINDS, {
  nsb_banyu: { w: 30, xp: 4, ok: c => c.kind === 'zysea' && !c.night },
  nsb_wenyao: { w: 16, xp: 10, big: { d: 4, r: 5, dash: 0.4 }, ok: c => c.kind === 'zysea' && c.night }
});
FISH_SELL.add('nsb_banyu'); FISH_SELL.add('nsb_oyster');
SHL_LORE.CODEX.c_nsb_wenyao = SHL_LORE.CODEX.c_nsb_wenyao || { cat: '異獸', title: '文鰩魚', text: '西山經：「是多文鰩魚，狀如鯉魚，魚身而鳥翼，蒼文而白首赤喙，常行西海，遊於東海，以夜飛。其音如鸞雞，其味酸甘，食之已狂。」招搖港的人夜裡在棧橋上等牠。' };
{ const fl0 = fishLand; fishLand = function (id, sp) { fl0(id, sp); if (id === 'nsb_wenyao') loreAdd('c_nsb_wenyao', '夜釣'); }; }

/* ---------- 肉：本地的獸剝出自己的肉 ---------- */
FOE.zn_changyou.meatId = 'nsb_cymeat'; FOE.zn_changyou.meat = [1, 1];
FOE.zn_huahuai.meatId = 'nsb_hhmeat';
FOE.zn_snake.meatId = 'nsb_shed'; FOE.zn_snake.meat = [1, 1];
FOE.nsb_snake.meatId = 'nsb_seasnake'; FOE.nsb_snake.meat = [1, 1];
// 長右村礁邊多一窩海蛇（咬漁網的就是牠們）
ZY_LAIRS.push({ x: 93, y: 19, m: 'nsb_snake', max: 2, label: '礁縫裡的海蛇', rad: 4, tr: [90, 18] });

/* ---------- 採：南灘、長右村、招搖山、成山村 ---------- */
Object.assign(GN, {
  [O.GN_NSB_OYSTER]: { item: 'nsb_oyster', kind: 'pick' }, [O.GN_NSB_HAICAI]: { item: 'nsb_haicai', kind: 'herb' },
  [O.GN_NSB_JIAO]: { item: 'nsb_jiao', kind: 'pick' }, [O.GN_NSB_JIANG]: { item: 'nsb_jiang', kind: 'herb' }, [O.GN_NSB_CANE]: { item: 'nsb_cane', kind: 'pick' }
});
ZY_LAYOUT.南灘.push([O.GN_NSB_OYSTER, 3], [O.GN_NSB_HAICAI, 2]);
ZY_LAYOUT.長右村.push([O.GN_NSB_JIAO, 2]);
ZY_LAYOUT.招搖山.push([O.GN_NSB_JIANG, 3]);
ZN2_LAYOUT['東門外・成山村'].push([O.GN_NSB_CANE, 3]);

/* ---------- 菜 ---------- */
const NSB_DISH = [
  ['r_nsb_fan', '祝餘飯糰', '糰', { main: null, min: 0, method: 'zhu', mats: {}, anyOf: [['zy_zhuyu'], ['millet', 'zd_mi']], yield: 2, src: CK_SELF },
    { sat: 50, heal: 6, v: 12, eff: '一天不餓', desc: '祝餘切碎拌進飯裡捏成糰，荷葉包著。出遠海的人一人帶兩顆，吃一顆一整天不餓。' }],
  ['r_nsb_zheng', '清蒸文鰩', '蒸', { main: null, min: 0, method: 'zhu', mats: {}, anyOf: [['nsb_wenyao'], ['nsb_jiang', 'ginger']], src: CK_SELF },
    { sat: 30, heal: 10, anshen: 4, v: 26, gift: 8, eff: '安神', desc: '文鰩魚鋪上南薑絲清蒸，肉白，帶點酸甜。老人說食之不狂：吃了睡得沉，心裡不慌。' }],
  ['r_nsb_shemen', '蛇段酒燜', '燜', { main: null, min: 0, method: 'zhu', mats: {}, anyOf: [['nsb_shed', 'nsb_seasnake'], ['zy_wine']], src: CK_SELF },
    { sat: 35, heal: 10, fat: -25, v: 22, gift: 6, desc: '蛇段下鍋，倒半罈陳桂燜到收汁。夜市的人吃了熬一整夜，漁家吃了出海不腰痠。' }],
  ['r_nsb_zhou', '乾貝粥', '粥', { main: null, min: 0, method: 'zhu', mats: {}, anyOf: [['zy_scallop'], ['millet', 'zd_mi']], src: CK_SELF },
    { sat: 45, heal: 15, fat: -6, v: 10, eff: '治輕的熱症', desc: '乾貝泡開了跟米一起熬，熬到米開花。招搖人說熱天喝這個不中暑。' }]
];
NSB_DISH.forEach(ckDish);
SICK_MED.r_nsb_zhou = { re: 0 };
// 祝餘飯糰：跟祝餘草一樣，吃了一天不餓（map_zhaoyao.js 的 zyS().full）
{ const UI0 = useItem; useItem = function (idx) {
  const it = P.inv[idx], fan = it && it.id === 'r_nsb_fan'; UI0(idx);
  if (fan && S && !S.over) { zyS().full = S.t + 1440; UI.float(P.x, P.y, '不飢', '#8ad0a0'); }
}; }

/* ---------- 下廚：兩間客店的灶（借灰窯客棧那一套；掌櫃在店裡、醒著才借得到） ---------- */
const NSB_KITCHEN = { zy_innb: 'zy_inn', zn_b_inn: 'zn_innkeep' }, NSB_STOVE = { zhaoyao: [57, 45], zhennan: [42, 39] };
for (const b in NSB_KITCHEN) PLACE_ST.peng[b] = 'inn';
const nsbCookHere = (b) => S.ents.find(e => e.def === NSB_KITCHEN[b] && !e.dead && e.st === 'n' && ZN[K(e.x, e.y)] === BIDX[b]);
{ const CS0 = craftStation; craftStation = function (c) {
  if (!NSB_KITCHEN[c.place]) return CS0(c);
  const st = CS0(Object.assign({}, c, { place: 'hy_inn' }));
  return Object.assign(st, { name: BLD[BIDX[c.place]].n + '的灶', why: nsbCookHere(c.place) ? '' : `${DEF[NSB_KITCHEN[c.place]].n}不在，借不了` });
}; }
{ const SK0 = craftSkAt; craftSkAt = function (x, y, o) { const z = ZN[K(x, y)]; if (o === O.FURNACE && Object.keys(NSB_KITCHEN).some(b => BIDX[b] === z)) return 'peng'; return SK0(x, y, o); }; }
for (const m in NSB_STOVE) { const B0 = MAPS[m].build; MAPS[m].build = function () { B0(); const k = K(...NSB_STOVE[m]); if (!OB[k]) OB[k] = O.FURNACE; }; }

/* ---------- 賣：魚市、兩位掌櫃、夜市的攤 ---------- */
SHOPS.zy_fish.only.push('nsb_banyu', 'nsb_wenyao', 'nsb_oyster', 'nsb_seasnake', 'nsb_haicai');
SHOPS.zy_fish.stock.push(['nsb_banyu', 4, 8], ['nsb_oyster', 6, 4], ['nsb_haicai', 6, 3]);
Object.assign(SHOPS, {
  nsb_s_ruan: { n: '招搖客店', buys: ['beast', 'crop'], stock: [['r_nsb_zhou', 4, 12], ['r_nsb_fan', 4, 14], ['nsb_jiao', 6, 3]] },
  nsb_s_pei: { n: '鎮南客店', buys: ['beast', 'crop'], stock: [['r_nsb_shemen', 3, 26], ['r_nsb_zhou', 3, 13], ['nsb_cane', 6, 3]] }
});
Object.assign(SHOP_CASH, { nsb_s_ruan: 80, nsb_s_pei: 80 });
DEF.zy_inn.shop = 'nsb_s_ruan'; DEF.zn_innkeep.shop = 'nsb_s_pei';
// 夜市的攤各多一樣本地吃的（算命、套圈沒有攤架，不賣）
SHOPS.zn_s_chuan.stock.push(['nsb_cane', 8, 3]); SHOPS.zn_s_tang.stock.push(['nsb_jiao', 6, 3]); SHOPS.zn_s_vtong.stock.push(['zy_scallop', 4, 8]);
SHOPS.zn_s_pao.stock.push(['r_nsb_fan', 3, 15]); SHOPS.zn_s_huo.stock.push(['nsb_haicai', 3, 4], ['nsb_jiang', 3, 4]);
{ const MT0 = mapTick; mapTick = function (o) { MT0(o); if (!S || !S.shops) return; for (const id of ['nsb_s_ruan', 'nsb_s_pei']) if (!S.shops[id]) { S.shops[id] = SHOPS[id].stock.map(([i, n]) => ({ id: i, n })); shopCash(id); } }; }

/* ---------- 特產：本區便宜、越遠越貴 ---------- */
MAPS.zhaoyao.spec.push('nsb_wenyao', 'nsb_banyu', 'nsb_haicai', 'nsb_oyster', 'nsb_jiao', 'nsb_jiang', 'r_nsb_fan');
MAPS.zhennan.spec.push('nsb_cymeat', 'nsb_hhmeat', 'nsb_cane', 'r_nsb_shemen');
