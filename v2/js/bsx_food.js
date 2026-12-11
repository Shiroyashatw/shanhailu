'use strict';
/* 第 36 批 VA 北山的吃的：單狐、鎮北城、寒淵（含冰窟）本地的魚、肉、草木與菜。
 *   魚：滑魚（單狐公洞、官洞，清早黃昏多）、鰼鰼魚（單狐冰部的洞，只在夜裡）、鮨魚（寒淵冰下獵，要拉竿）。
 *   肉：雪狼肉（雪狼剝的）、諸懷肉（諸懷剝的）、海獸肉（寒淵冰下獵拉上海獸、海獸上冰圍獵分到的；冰部生吃）。
 *   草木：山韭（單狐邊春村）、寒莓（單狐南口雪道、鎮北城牆根雪原、寒淵冰原）、樺樹茸（單狐南口雪道、鎮北城西口雪道的枯樺）。
 *   菜：何羅魚湯（單狐驛教，解毒）、狼肉燉山韭（自己試得出，四個時辰禦寒 +2）、凍魚生（寒淵火塘屋教，生的不鬧肚子、安神）、寒莓粥（自己試得出，鎮北城的窮吃法）。
 *   下廚：單狐驛、鎮北客店、寒淵火塘屋各有一口灶（撞上去，主人在屋裡才借得到）。鎮北客店、火塘屋另開一個賣吃的小櫃。
 * 物件 6600–6603（art_bsx.js）。存檔不加新鍵（心事的回報記在 S.bsx.food）。 */

/* ---------- 物品 ---------- */
const BSX_FD = {
  bsx_hua: { n: '滑魚', t: 'material', v: 6, w: 1, desc: '單狐冰湖的滑魚，背上一道赤紅，像鱔，滑得抓不住。清早黃昏好釣。老漁人說吃了去疣。' },
  bsx_xi: { n: '鰼鰼魚', t: 'valuable', v: 50, w: 1, gift: 8, desc: '長著十隻翅膀的怪魚，鱗像羽毛。夜裡才上冰部的洞。炎州人說帶在身上不怕火，肯出大價錢。' },
  bsx_yi: { n: '鮨魚', t: 'material', v: 16, w: 2, desc: '寒淵冰下的怪魚，魚身狗頭，叫起來像嬰兒哭。冰部說吃了心不亂，夜裡聽見淵裡的聲音也不慌。' },
  bsx_langrou: { n: '雪狼肉', t: 'material', v: 4, w: 2, desc: '雪狼的肉，柴、筋多，要燉上 2 小時。配山韭最好，驅寒。' },
  bsx_zhurou: { n: '諸懷肉', t: 'material', v: 12, w: 3, desc: '諸懷的肉，牛一樣肥，帶一層白膘。獵戶說一塊頂三塊狼肉。' },
  bsx_shourou: { n: '海獸肉', t: 'food', v: 6, w: 2, sat: 12, cold: -8, desc: '海獸的紅肉，腥。冰部切了生吃，說吃了不怕冷；漢人多半烤了才敢下口。飽食 +12、寒意 −8。' },
  bsx_jiucai: { n: '山韭', t: 'material', v: 2, w: 0, desc: '邊春村旁雪底下挖的山韭，細、辣，帶蒜味。燉肉、煮魚湯都放，當蔥用。' },
  bsx_mei: { n: '寒莓', t: 'food', v: 2, w: 0, sat: 4, fat: -4, desc: '雪地裡的小紅果，凍著吃，越凍越甜，化了就酸。冰部拿它做莓凍。' },
  bsx_rong: { n: '樺樹茸', t: 'food', v: 5, w: 0, fat: -10, cold: -4, desc: '枯樺樹上長的黑疙瘩，掰開裡頭金黃。泡水喝解乏；冰部拿它引火，不冒煙。' }
};
for (const id in BSX_FD) ITEMS[id] = Object.assign({ ic: id }, BSX_FD[id]);
Object.assign(SHL_DATA.ITEM_CLASS, { bsx_hua: 'beast', bsx_yi: 'beast', bsx_langrou: 'beast', bsx_zhurou: 'beast', bsx_shourou: 'beast', bsx_jiucai: 'crop', bsx_mei: 'crop', bsx_rong: 'herb' });
Object.assign(CK.peng.mats, {
  bsx_hua: [['xian', 2], ['bu', 1]], bsx_yi: [['xian', 2], ['bao', 2]], bsx_xi: [['xian', 3], ['bu', 2]], dh_heluo: [['xian', 3], ['bu', 2]],
  bsx_langrou: [['bao', 2], ['nuan', 1]], bsx_zhurou: [['bao', 3], ['ni', 1]], bsx_shourou: [['bao', 2], ['nuan', 2], ['ni', 1]],
  bsx_jiucai: [['nuan', 1]], bsx_mei: [['liang', 1]], bsx_rong: [['bu', 1]]
});
for (const id of ['bsx_hua', 'bsx_yi']) { SICK_RAW[id] = SICK_RAW.river_fish; FEEL_RAW.push(id); FISH_SELL.add(id); }
for (const id of ['bsx_langrou', 'bsx_zhurou']) { SICK_RAW[id] = SICK_RAW.meat; FEEL_RAW.push(id); }   // 海獸肉冰部生吃：不鬧肚子
CK_FISH.push('bsx_hua', 'bsx_yi', 'bsx_xi'); CK_MEAT.push('bsx_langrou', 'bsx_zhurou', 'bsx_shourou');
Object.assign(DRY_IN, { bsx_hua: ['fish', 1], bsx_langrou: ['meat', 1] });
// 山韭當蔥：魚湯的「蔥或薑」那一組也收
{ const R = CK.peng.recipes.find(x => x.id === 'r_ck_fish'); if (R) R.anyOf[1].push('bsx_jiucai'); }

/* ---------- 魚：單狐的冰洞多兩種，寒淵冰下獵多一種 ---------- */
Object.assign(FISH_KINDS, {
  bsx_hua: { w: 0, xp: 4, ok: () => false },
  bsx_xi: { w: 0, xp: 20, big: { d: 4, r: 5, dash: 0.5 }, ok: () => false },
  bsx_yi: { w: 0, xp: 12, big: { d: 4, r: 5, dash: 0.4 }, ok: () => false }
});
// map_danhu.js dhFish 加在原本的表後面：滑魚清早黃昏多；鰼鰼魚只在夜裡的冰部洞
function bsxHoleFish(z) {
  const h = hour(), edge = (h >= 5 && h < 8) || (h >= 16 && h < 19), night = h >= 19 || h < 5;
  return z === 'bb' ? (night ? [['bsx_xi', 8]] : []) : [['bsx_hua', edge ? 30 : 8]];
}
HYN_CATCH.push(['bsx_yi', 15]);

/* ---------- 肉：各獸自己的肉 ---------- */
FOE.dh_wolf.meatId = 'bsx_langrou'; FOE.dh_zhuhuai.meatId = 'bsx_zhurou';

/* ---------- 草木：採集點（物件在 art_bsx.js） ---------- */
Object.assign(GN, { [O.GN_BSX_JIU]: { item: 'bsx_jiucai', kind: 'herb' }, [O.GN_BSX_MEI]: { item: 'bsx_mei', kind: 'herb' }, [O.GN_BSX_RONG]: { item: 'bsx_rong', kind: 'herb' } });
DH_LAYOUT['邊春村'].push([O.GN_BSX_JIU, 3]); DH_LAYOUT['南口雪道'].push([O.GN_BSX_MEI, 2], [O.GN_BSX_RONG, 2]);
ZB_LAYOUT['牆根雪原'].push([O.GN_BSX_MEI, 2]); ZB_LAYOUT['西口雪道'].push([O.GN_BSX_RONG, 2]);
HYN_LAYOUT['寒淵冰原'].push([O.GN_BSX_MEI, 2]);

/* ---------- 菜 ---------- */
const BSX_DISH = [
  ['r_bsx_heluo', '何羅魚湯', '羅', { main: null, min: 0, method: 'zhu', mats: {}, items: { dh_heluo: 1, bsx_jiucai: 1 }, yield: 2, src: Object.assign({ at: 'dh_yi' }, CK_INN) },
    { sat: 40, heal: 25, cold: -30, cure: 1, v: 30, eff: '解毒', desc: '何羅魚加山韭熬的白湯，十個身子熬成一鍋。北山經說食之已癰；單狐人喝了說一冬不生瘡。寒意 −30、解毒。' }],
  ['r_bsx_langdun', '狼肉燉山韭', '燉', { main: null, min: 0, method: 'zhu', mats: {}, anyOf: [['bsx_langrou', 'bsx_zhurou'], ['bsx_jiucai']], src: CK_SELF },
    { sat: 55, heal: 10, cold: -35, v: 9, eff: '4 小時禦寒 +2', desc: '狼肉（或諸懷肉）跟山韭燉到筋都爛了。北山人出湖前吃一碗，4 小時禦寒 +2。' }],
  ['r_bsx_yusheng', '凍魚生', '生', { main: null, min: 0, method: null, mats: {}, anyOf: [['bsx_yi', 'bsx_xi', 'bsx_hua', 'dh_zun'], ['hyn_fat']], src: Object.assign({ at: 'hyn_b_inn' }, CK_INN) },
    { sat: 25, fat: -20, anshen: 1, v: 8, eff: '安神', desc: '冰部的吃法：凍透的魚刨成薄片，蘸化開的鯨脂吃。生的，不鬧肚子。解乏，心定。' }],
  ['r_bsx_meizhou', '寒莓粥', '莓', { main: null, min: 0, method: 'zhu', mats: {}, items: { zb_zhuan: 1, bsx_mei: 2 }, yield: 2, src: CK_SELF },
    { sat: 45, cold: -15, fat: -15, v: 4, desc: '軍糧磚掰碎了熬，丟一把寒莓，酸甜。鎮北城的窮吃法，兵說比配給的好嚥。' }]
];
BSX_DISH.forEach(ckDish);
// 客棧教的只在自己那間教（src.at）
{ const t0 = craftTeachable; craftTeachable = function (c) { return t0(c).filter(R => !R.src.at || R.src.at === c.place); }; }
// 狼肉燉山韭：跟燒酒同一個禦寒（map_danhu.js 的 P.dhJiu），四個時辰
const BSX_STEW_H = 4;
{ const ui0 = useItem; useItem = function (idx) { const it = P.inv[idx]; if (it && it.id === 'r_bsx_langdun') P.dhJiu = Math.max(P.dhJiu || 0, S.t + BSX_STEW_H * 60); return ui0(idx); }; }

/* ---------- 灶：單狐驛、鎮北客店、寒淵火塘屋（主人在屋裡才借得到） ---------- */
const BSX_KITCHEN = { dh_yi: ['dh_yicheng', [46, 66]], zb_b_inn: ['zb_innkeep', [42, 41]], hyn_b_inn: ['hyn_host', [21, 63]] };
for (const b in BSX_KITCHEN) PLACE_ST.peng[b] = 'inn';
{ const f0 = craftSkAt; craftSkAt = function (x, y, o) { return o === O.BSX_STOVE && BLD[ZN[K(x, y)]] && BSX_KITCHEN[BLD[ZN[K(x, y)]].id] ? 'peng' : f0(x, y, o); }; }
{ const cs0 = craftStation; craftStation = function (c) {
  const K0 = c.sk === 'peng' && BSX_KITCHEN[c.place]; if (!K0) return cs0(c);
  const who = K0[0], here = S.ents.some(e => e.def === who && !e.dead && e.st === 'n' && !(e.ko > S.t) && ZN[K(e.x, e.y)] === BIDX[c.place]);
  return Object.assign({}, CK.peng.stations.find(s => s.id === 'inn'), { name: BLD[BIDX[c.place]].n + '的灶', why: here ? '' : `${DEF[who].n}不在，借不了` });
}; }
const bsxStoveAt = (m) => Object.entries(BSX_KITCHEN).filter(([b]) => BLD[BIDX[b]].map === m).map(([, k]) => k[1]);
for (const m of ['danhu', 'zhenbei', 'hanyuan']) { const B0 = MAPS[m].build; MAPS[m].build = function () { B0(); for (const [x, y] of bsxStoveAt(m)) { OB[K(x, y)] = O.BSX_STOVE; } }; }

/* ---------- 店：賣菜、收本地的東西 ---------- */
SHOPS.dh_post.stock.push(['r_bsx_langdun', 2, 9], ['r_bsx_heluo', 1, 28], ['bsx_mei', 4, 2]);
SHOPS.dh_hunt.stock.push(['bsx_langrou', 2, 4]);
SHOPS.zb_inn = { n: '鎮北客店的櫃', stock: [['r_bsx_meizhou', 4, 3], ['bsx_mei', 6, 2], ['zb_li', 4, 2]] };
SHOPS.hyn_inn = { n: '火塘屋的櫃', stock: [['r_bsx_yusheng', 3, 8], ['bsx_shourou', 3, 6], ['dh_jiu', 2, 5]] };
SHOPS.hyn_star.stock.push(['bsx_shourou', 3, 7]);
Object.assign(SHOP_CASH, { zb_inn: 60, hyn_inn: 60 });
DEF.zb_innkeep.shop = 'zb_inn'; DEF.hyn_host.shop = 'hyn_inn';
// 舊存檔沒有這兩個櫃：補上
{ const fs0 = festSync; festSync = function () { fs0(); if (!S || !S.shops) return; for (const id of ['zb_inn', 'hyn_inn']) if (!S.shops[id]) { S.shops[id] = SHOPS[id].stock.map(([i, n]) => ({ id: i, n })); shopCash(id); } }; }

/* ---------- 特產：本區賣得便宜、越遠越貴 ---------- */
MAPS.danhu.spec.push('bsx_hua', 'bsx_xi', 'bsx_zhurou', 'bsx_jiucai');
MAPS.zhenbei.spec.push('bsx_mei', 'bsx_rong', 'bsx_langrou');
MAPS.hanyuan.spec.push('bsx_yi', 'bsx_shourou');

if (!SHL_LORE.CODEX.c_bsx_xi) SHL_LORE.CODEX.c_bsx_xi = { cat: '異獸', title: '鰼鰼魚', text: '北山經：「涿光之山，囂水出焉……其中多鰼鰼之魚，其狀如鵲而十翼，鱗皆在羽端，其音如鵲，可以禦火，食之不癉。」單狐冰部說牠夜裡才上洞，翅膀拍得冰面直響。' };
if (!SHL_LORE.CODEX.c_bsx_yi) SHL_LORE.CODEX.c_bsx_yi = { cat: '異獸', title: '鮨魚', text: '北山經：「北嶽之山……諸懷之水出焉……其中多鮨魚，魚身而犬首，其音如嬰兒，食之已狂。」寒淵冰下拉上來的時候，牠一直在哭。' };
{ const fl0 = fishLand; fishLand = function (id, sp) { fl0(id, sp); if (id === 'bsx_xi') loreAdd('c_bsx_xi', '冰釣'); if (id === 'bsx_yi') loreAdd('c_bsx_yi', '冰下獵'); }; }
