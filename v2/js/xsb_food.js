'use strict';
/* 第 36 批 VI：西山本區二的吃的。每一樣至少兩個去處（自己弄得到＋哪家店有），都記在 MAPS.<圖>.spec，帶到別的大區賣得貴（farprice.js）。
 * 渡陰關／官道：蠃魚（河谷夜裡或雨天釣）、薰草（河谷、東段荒坡）、關後燒（關上私釀）；菜：鹽焗魚。
 * 鎮西城：白虎酥（貴點心）；菜：冉遺魚羹（客棧，卓通寶的心事了了才上架）、白虎大鍋燴（客棧教）。
 * 鎮西北郊：冉遺魚（冷水，清晨黃昏）、旱麥、沙瓜（乾田）、蟾腿（剝瘴蟾）；菜：豆麥飯。
 * 溪口村：溪石斑（溪裡釣）、溪蝦（溪邊的蝦簍，也釣得到）、蕨菜（北林）；菜：蕨菜溪蝦湯。
 * 前線：炒麵（軍糧）；菜：壕溝亂燉（炒麵＋肉）。 */
Object.assign(ITEMS, {
  xsb_sao: { n: '蠃魚', t: 'material', v: 7, w: 1, ic: 'xsb_sao', gift: 3, desc: '河谷夜裡才出來的大魚，鰭寬得像鳥翼，叫起來像鴛鴦。肉緊，鹽焗最好。' },
  xsb_ranyi: { n: '冉遺魚', t: 'material', v: 8, w: 1, ic: 'xsb_ranyi', gift: 3, desc: '北郊冷水裡的怪魚，蛇頭，肚下六隻小腳。山經說吃了不做噩夢。' },
  xsb_shiban: { n: '溪石斑', t: 'material', v: 3, w: 1, ic: 'xsb_shiban', desc: '溪口溪裡的小魚，一身黑斑，躲石縫。刺少，煎了香。' },
  xsb_xia: { n: '溪蝦', t: 'material', v: 1, w: 0, ic: 'xsb_xia', desc: '溪邊石縫裡的小蝦，青灰色，煮了才紅。下湯最鮮。' },
  xsb_chantui: { n: '蟾腿', t: 'material', v: 3, w: 1, ic: 'xsb_chantui', desc: '瘴蟾剝了皮的後腿，肉白。北郊人說比雞肉嫩，生的別碰。' },
  xsb_xuncao: { n: '薰草', t: 'material', v: 3, w: 0, ic: 'xsb_xuncao', desc: '河谷長的香草，葉子細長，開紫花，聞著像蘼蕪。佩在身上定神；渡陰關的藥攤收。' },
  xsb_mai: { n: '旱麥', t: 'material', v: 2, w: 1, ic: 'xsb_mai', desc: '北郊乾田種的麥，穗小粒硬，耐旱。煮飯要泡一夜。' },
  xsb_gua: { n: '沙瓜', t: 'food', v: 2, w: 1, ic: 'xsb_gua', sat: 10, fat: -6, desc: '乾田裡結的小瓜，皮綠瓤黃，水多。北郊人下田帶一顆，渴了就啃。' },
  xsb_jue: { n: '蕨菜', t: 'material', v: 1, w: 0, ic: 'xsb_jue', desc: '北林坡上的嫩蕨，頭捲著。焯過水就不澀，溪口家家都吃。' },
  xsb_jiu: { n: '關後燒', t: 'food', v: 6, w: 1, ic: 'xsb_jiu', sat: 4, cold: -25, fat: -10, eff: '寒 −25・疲累 −10', desc: '渡陰關後巷私釀的燒酒，黑陶罈紅布封口。一口下去，風吹不進骨頭。' },
  xsb_subing: { n: '白虎酥', t: 'food', v: 9, w: 0, ic: 'xsb_subing', sat: 25, heal: 5, desc: '鎮西的點心，油酥烙得起層，皮上烙三道黑紋算虎紋。城裡人送禮用的，貴。' },
  xsb_chaomian: { n: '炒麵', t: 'food', v: 2, w: 1, ic: 'xsb_chaomian', sat: 30, desc: '炒熟的麵粉，一包兩文。兌水就是一頓，出營的都揣兩包。' }
});
Object.assign(SHL_DATA.ITEM_CLASS, { xsb_sao: 'beast', xsb_ranyi: 'beast', xsb_shiban: 'beast', xsb_xia: 'beast', xsb_chantui: 'beast', xsb_xuncao: 'herb' });
Object.assign(CK.peng.mats, { xsb_sao: [['xian', 3], ['bao', 1]], xsb_ranyi: [['xian', 2], ['bu', 2]], xsb_shiban: [['xian', 2]], xsb_xia: [['xian', 2]],
  xsb_chantui: [['bao', 2], ['ni', 1]], xsb_mai: [['bao', 2]], xsb_gua: [['xian', 1]], xsb_jue: [['xian', 1], ['bu', 1]], xsb_chaomian: [['bao', 2]] });
for (const id of ['xsb_sao', 'xsb_ranyi', 'xsb_shiban', 'xsb_xia']) { SICK_RAW[id] = SICK_RAW.river_fish; FEEL_RAW.push(id); }
SICK_RAW.xsb_chantui = SICK_RAW.meat; FEEL_RAW.push('xsb_chantui');
CK_FISH.push('xsb_sao', 'xsb_shiban');   // 魚湯也認得（冉遺魚不算：它有自己的羹）
CK_MEAT.push('xsb_chantui');

/* ---------- 釣：蠃魚（官道河谷，夜裡或雨天、大魚）、冉遺魚（北郊、鎮西的冷水，清晨黃昏）、溪口的溪是新的一種水 ---------- */
FISH_WATER.xikou = 'creek';
Object.assign(FISH_KINDS, {
  xsb_sao: { w: 18, xp: 8, big: { d: 3, r: 4 }, ok: c => c.kind === 'river' && mapId() === 'guandao' && (c.night || c.rain) },
  xsb_ranyi: { w: 14, xp: 8, ok: c => c.kind === 'cold' && c.edge },
  xsb_shiban: { w: 40, xp: 3, ok: c => c.kind === 'creek' },
  xsb_xia: { w: 20, xp: 1, ok: c => c.kind === 'creek' }
});
for (const id of ['xsb_sao', 'xsb_ranyi', 'xsb_shiban']) FISH_SELL.add(id);

/* ---------- 採：薰草（官道）、旱麥與沙瓜（北郊乾田，夏秋）、蕨菜（溪口北林）、蝦簍（溪口村裡，天亮收） ---------- */
Object.assign(GN, {
  [O.GN_XSB_XUN]: { item: 'xsb_xuncao', kind: 'herb', when: { season: [0, 1, 2] } },
  [O.GN_XSB_MAI]: { item: 'xsb_mai', kind: 'herb', many: 1, when: { season: [1, 2] } },
  [O.GN_XSB_GUA]: { item: 'xsb_gua', kind: 'herb', when: { season: [1, 2] } },
  [O.GN_XSB_JUE]: { item: 'xsb_jue', kind: 'herb', many: 1 },
  [O.GN_XSB_XIA]: { item: 'xsb_xia', kind: 'pick' }
});
MAPS.guandao.layout.河谷.push([O.GN_XSB_XUN, 2]); MAPS.guandao.layout.東段荒坡.push([O.GN_XSB_XUN, 1]);
MAPS.xibei.layout.乾田.push([O.GN_XSB_MAI, 3], [O.GN_XSB_GUA, 2]);
MAPS.xikou.layout.北林.push([O.GN_XSB_JUE, 2]); MAPS.xikou.layout.村裡.push([O.GN_XSB_XIA, 2]);

/* ---------- 打：北郊的瘴蟾剝得出蟾腿（瘴澤的不給，那邊的蟾是另一回事） ---------- */
SKIN_HOOKS.push((e) => { if (mapId() === 'xibei' && (FOE[e.mon] ? FOE[e.mon].base || e.mon : e.mon) === 'zz_toad') { e.inv = e.inv || []; e.inv.push({ id: 'xsb_chantui', n: 2 }); } });

/* ---------- 菜（props: {} 只為了比同料的魚湯、蘿蔔燉肉更「指定」：craft.js craftPlan 料多的方子優先） ---------- */
[
  ['r_xsb_yanji', '鹽焗魚', '焗', { main: null, min: 0, method: 'kao', mats: { salt: 1 }, anyOf: [['xsb_sao', 'xsb_shiban', 'fish_carp'], ['salt']], src: CK_SELF },
    { sat: 40, fat: -15, v: 8, desc: '整條魚埋進粗鹽裡烤，敲開鹽殼，肉是白的。走長路的人帶一條，三天不壞。' }],
  ['r_xsb_ranyi', '冉遺魚羹', '羹', { main: null, min: 0, method: 'zhu', mats: {}, anyOf: [['xsb_ranyi'], ['scallion', 'ginger']], props: {}, src: CK_SELF },
    { sat: 30, anshen: 5, v: 12, eff: '安神', desc: '冉遺魚熬的羹，粉白，蔥花浮在上頭。山經說吃了不做噩夢：當晚睡得沉。' }],
  ['r_xsb_daguo', '白虎大鍋燴', '燴', { main: null, min: 0, method: 'zhu', mats: {}, anyOf: [CK_MEAT, ['cabbage', 'radish'], ['xsb_mai', 'millet']], props: {}, src: CK_INN },
    { sat: 70, heal: 20, v: 10, desc: '白虎營校閱那天的大鍋菜：肉、菜、麥一鍋燴。鎮西客棧照營裡的方子煮，一碗頂一天。' }],
  ['r_xsb_maifan', '豆麥飯', '麥', { main: null, min: 0, method: 'zhu', mats: { xsb_mai: 2, soybean: 1 }, items: { xsb_mai: 2, soybean: 1 }, src: CK_SELF },
    { sat: 45, fat: -5, v: 3, desc: '旱麥泡一夜，摻黃豆煮。粗，耐餓。北郊人下田前吃一碗，撐到天黑。' }],
  ['r_xsb_xiatang', '蕨菜溪蝦湯', '湯', { main: null, min: 0, method: 'zhu', mats: { xsb_xia: 2, xsb_jue: 1 }, items: { xsb_xia: 2, xsb_jue: 1 }, src: CK_SELF },
    { sat: 25, heal: 10, cold: -10, v: 3, desc: '溪口的家常湯：溪蝦煮紅了，丟一把蕨菜。段桂香說外頭喝不到。' }],
  ['r_xsb_luan', '壕溝亂燉', '燉', { main: null, min: 0, method: 'zhu', mats: { xsb_chaomian: 1 }, anyOf: [['xsb_chaomian'], CK_MEAT.concat(['xsb_chantui'])], src: CK_SELF },
    { sat: 55, cold: -20, v: 4, desc: '炒麵兌水，丟進打來的野味一起燉，糊成一鍋。前線的兵說，熱的就是好的。' }]
].forEach(ckDish);

/* ---------- 店：哪家有 ---------- */
const xsbStock = (sh, rows) => { if (SHOPS[sh]) for (const r of rows) if (ITEMS[r[0]] && !SHOPS[sh].stock.some(x => x[0] === r[0])) SHOPS[sh].stock.push(r); };
xsbStock('dy_inn', [['xsb_jiu', 6, 9], ['xsb_sao', 2, 12]]);                       // 老葛：關上私釀、當天的蠃魚
xsbStock('dy_apoth', [['xsb_xuncao', 4, 5]]);                                      // 苦參收的薰草，也賣
xsbStock('gd12_0', [['r_xsb_yanji', 3, 12]]);                                      // 十里亭譚婆的鹽焗魚
xsbStock('zx_inn', [['r_xsb_daguo', 4, 16], ['xsb_subing', 4, 14], ['xsb_jiu', 3, 15]]);   // 鎮西：樣樣貴
xsbStock('zx_market', [['xsb_subing', 6, 13]]);
xsbStock('zx_camp', [['xsb_chaomian', 10, 3]]);
xsbStock('px_quarter', [['xsb_chaomian', 12, 2], ['r_xsb_luan', 2, 6]]);   // 破曉軍需：伙頭姚纓多燉的一鍋
xsbStock('xb_grain', [['xsb_mai', 8, 3], ['xsb_gua', 4, 3], ['xsb_ranyi', 1, 12], ['xsb_chantui', 2, 5], ['r_xsb_maifan', 3, 6]]);
xsbStock('xk_shop', [['rod_bamboo', 1, 8], ['xsb_shiban', 3, 4], ['xsb_jue', 4, 2], ['r_xsb_xiatang', 2, 5]]);
// 冉遺魚羹：卓通寶的心事了了（xsb_heart.js）才上架
xsbStock('zx_inn', [['r_xsb_ranyi', 2, 18]]);
{ const D0 = SHOPS.zx_inn.daily; SHOPS.zx_inn.daily = () => D0().filter(r => r.id !== 'r_xsb_ranyi' || (S.xsb && S.xsb.ranyi)); }
PLACE_ST.peng.zx_inn = 'inn';   // 鎮西客棧的灶借得到

/* ---------- 特產：帶到別的大區賣得貴 ---------- */
const XSB_SPEC = { guandao: ['xsb_sao', 'xsb_jiu', 'xsb_xuncao'], zhenxi: ['xsb_subing', 'r_xsb_ranyi'], xibei: ['xsb_mai', 'xsb_gua', 'xsb_ranyi', 'xsb_chantui'],
  xikou: ['xsb_shiban', 'xsb_xia', 'xsb_jue'], front: ['xsb_chaomian'] };
for (const m in XSB_SPEC) MAPS[m].spec = (MAPS[m].spec || []).concat(XSB_SPEC[m]);
