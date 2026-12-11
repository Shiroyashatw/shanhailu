/* 南山北半（青丘、炎州、甘淵）的吃的：魚與水產、獸肉、地上採的、九道本地菜，三家客店的灶下得了廚。
 * 魚：鯥（青丘英水，只有夏天，要拉竿）、日斑魚（甘淵，晨昏才咬）；溫泉蝦（炎州熱泉眼撿的）。
 * 肉：灌灌肉（青丘灌灌）、火鼠肉（炎州火鼠）、虎蛟肉（甘淵虎蛟）、山鵝（甘淵大鵰爪下的野鵝）。
 * 採：白蒿（青丘九尾石、甘淵崖上林地）、紅葉根（炎州基山村）、火椒（炎州祝融山）、日照筍（甘淵崖上林地）。
 * 菜：桂酒醉赤鱬、棪木果羹、烤灌灌（青丘）；灰燜火鼠、涼石粉、火椒溫泉蝦（炎州）；日照筍燜日斑魚、白蒿鵝湯、炭烤虎蛟（甘淵）。
 * 事情看得見：堂庭村的羊圈（狐火引路沒守住，少兩頭羊）、基山村的根床（火山噴了，埋在灰裡）。
 * 物件 6620–6639。 */
const NSA_FOOD = { guanSee: 720, sunH: 360, cool: 40 };

/* ---------- 物品 ---------- */
const NSA_RAW = {
  nsa_lu: { n: '鯥', t: 'material', v: 14, w: 2, gift: 4, desc: '英水的怪魚，牛的模樣，蛇尾，脅下兩片翅。冬天死在泥裡，夏天又活過來，只有夏天釣得到。吃了不生腫。' },
  nsa_riban: { n: '日斑魚', t: 'material', v: 5, w: 1, desc: '浴日潭裡的小魚，背上一塊金斑，像日頭照的。清早黃昏才咬鉤，正午躲進石縫。' },
  nsa_xia: { n: '溫泉蝦', t: 'material', v: 4, w: 0, desc: '炎州熱泉眼裡撿的小蝦，殼一撈上來就是紅的。石頭說是燙熟的，其實得再烤一回。' },
  nsa_guanrou: { n: '灌灌肉', t: 'material', v: 5, w: 1, desc: '灌灌的肉，像斑鳩。青丘人說吃了不惑，看得穿障眼法；吃多了反而犯暈。' },
  nsa_shurou: { n: '火鼠肉', t: 'material', v: 4, w: 1, desc: '火鼠的肉，生的就帶焦味。礦工說用不著火候，埋進熱灰裡燜熟就成。' },
  nsa_jiaorou: { n: '虎蛟肉', t: 'material', v: 9, w: 2, desc: '虎蛟的肉，魚身蛇尾，肉白有虎紋。膠房只要鰾，肉是魯嬸拿去烤的。' },
  nsa_goose: { n: '山鵝', t: 'material', v: 7, w: 2, desc: '崖上的野鵝，大鵰抓了藏在爪下的。弓戶村的鵝不能殺，要吃鵝就靠這個。' },
  nsa_baigao: { n: '白蒿', t: 'food', v: 3, w: 0, sat: 6, fat: -4, desc: '山坡上的草，根白，嚼起來像糖。走山路的嚼一根，不餓、不累。熬湯、做羹都好。' },
  nsa_genroot: { n: '紅葉根', t: 'material', v: 2, w: 1, desc: '基山村紅葉灌木的根。生的苦，煮久了能吃；磨粉放涼切塊，熱天吃最好。根要挖深，淺的是苦的。' },
  nsa_huojiao: { n: '火椒', t: 'material', v: 3, w: 0, desc: '祝融山灰堆邊長的小紅椒，極辣，舔一下舌頭腫一天。撒一顆，什麼都燒得起來。' },
  nsa_rzsun: { n: '日照筍', t: 'material', v: 4, w: 1, desc: '甘淵崖上向陽長的筍，筍殼是金的。剝了燜魚，甜。' }
};
for (const id in NSA_RAW) {
  const I = NSA_RAW[id]; ITEMS[id] = Object.assign({ ic: id }, I);
  SHL_DATA.ITEMS[id] = { name: I.n, g: I.n[0], wt: I.w, type: I.t === 'food' ? 'food' : 'mat', desc: I.desc };
}
Object.assign(SHL_DATA.ITEM_CLASS, { nsa_lu: 'beast', nsa_riban: 'beast', nsa_xia: 'beast', nsa_guanrou: 'beast', nsa_shurou: 'beast', nsa_jiaorou: 'beast', nsa_goose: 'beast',
  nsa_baigao: 'herb', nsa_genroot: 'herb', nsa_huojiao: 'herb', nsa_rzsun: 'herb' });
// 生吃會鬧肚子；味性（bao 飽、xian 鮮、bu 補、nuan 暖、liang 涼、ni 膩）
for (const id of ['nsa_lu', 'nsa_riban', 'nsa_xia']) SICK_RAW[id] = SICK_RAW.river_fish;
for (const id of ['nsa_guanrou', 'nsa_shurou', 'nsa_jiaorou', 'nsa_goose']) SICK_RAW[id] = SICK_RAW.meat || SICK_RAW.river_fish;
FEEL_RAW.push('nsa_lu', 'nsa_riban', 'nsa_xia', 'nsa_guanrou', 'nsa_shurou', 'nsa_jiaorou', 'nsa_goose');   // 赤鱬本來就生吃治瘡，不算
Object.assign(CK.peng.mats, { qq2_ru: [['xian', 2], ['bu', 1]], nsa_lu: [['bao', 2], ['xian', 2], ['bu', 1]], nsa_riban: [['xian', 2]], nsa_xia: [['xian', 2], ['nuan', 1]],
  nsa_guanrou: [['bao', 1], ['xian', 1]], nsa_shurou: [['bao', 2], ['nuan', 1]], nsa_jiaorou: [['bao', 2], ['bu', 1]], nsa_goose: [['bao', 2], ['bu', 1], ['ni', 1]],
  nsa_baigao: [['bu', 1], ['liang', 1]], nsa_genroot: [['bao', 1], ['liang', 2]], nsa_huojiao: [['nuan', 3]], nsa_rzsun: [['xian', 1], ['liang', 1]] });
CK_FISH.push('qq2_ru', 'nsa_lu', 'nsa_riban');   // 家常的魚湯也用得上
for (const id of ['nsa_lu', 'nsa_riban', 'qq2_ru']) FISH_SELL.add(id);
SICK_MED.nsa_lu = { nong: 0 };   // 食之無腫疾

/* ---------- 釣：鯥（青丘，夏天，拉竿）、日斑魚（甘淵，晨昏） ---------- */
FISH_WATER.ganyuan = FISH_WATER.ganyuan || 'river';
Object.assign(FISH_KINDS, {
  nsa_lu: { w: 10, xp: 9, big: { d: 3, r: 4, dash: 0.3 }, ok: c => mapId() === 'qingqiu' && c.se === 1 },
  nsa_riban: { w: 30, xp: 4, ok: c => mapId() === 'ganyuan' && c.edge }
});

/* ---------- 打：獸的肉（beast.js 的 meatId） ---------- */
for (const [mon, id, n] of [['qq2_guan', 'nsa_guanrou', [1, 1]], ['yzu_rat', 'nsa_shurou', [1, 1]], ['gy2_jiao', 'nsa_jiaorou', [1, 2]], ['gy2_diao', 'nsa_goose', [0, 1]]])
  for (const E of [SHL_DATA.ENEMIES[mon], FOE[mon]]) if (E) { E.meat = n; E.meatId = id; }

/* ---------- 採：地上看得到的四樣、熱泉眼、羊圈、根床（物件與畫） ---------- */
Object.assign(O, { NSA_GN_BAIGAO: 6620, NSA_GN_ROOT: 6621, NSA_GN_JIAO: 6622, NSA_GN_XIA: 6623, NSA_GN_SUN: 6624, NSA_PEN: 6625, NSA_ROOTBED: 6626 });
(function () {
  const d = (id, n, b, t, mini) => { ODEF[id] = { n, b: !!b, s: false, l: 0, t: t || '', mini }; };
  d(O.NSA_GN_BAIGAO, '白蒿', 0, '', '#d8e0b0'); d(O.NSA_GN_ROOT, '紅葉根', 1, '', '#a84a2a'); d(O.NSA_GN_JIAO, '火椒', 1, '', '#e0402a');
  d(O.NSA_GN_XIA, '熱泉眼', 1, '', '#e88a5a'); d(O.NSA_GN_SUN, '日照筍', 0, '', '#e0b040');
  d(O.NSA_PEN, '羊圈', 1, '', '#c8b898'); d(O.NSA_ROOTBED, '根床', 0, '', '#6a3a2a');
})();
Object.assign(GN, {
  [O.NSA_GN_BAIGAO]: { item: 'nsa_baigao', kind: 'herb', many: 1 }, [O.NSA_GN_ROOT]: { item: 'nsa_genroot', kind: 'herb', many: 1 },
  [O.NSA_GN_JIAO]: { item: 'nsa_huojiao', kind: 'herb' }, [O.NSA_GN_XIA]: { item: 'nsa_xia', kind: 'herb', many: 1 }, [O.NSA_GN_SUN]: { item: 'nsa_rzsun', kind: 'herb', when: { season: [0, 1, 2] } }
});
QQ2_LAYOUT.九尾石.push([O.NSA_GN_BAIGAO, 2]);
YZU_LAYOUT.基山村.push([O.NSA_GN_ROOT, 2]); YZU_LAYOUT.祝融山.push([O.NSA_GN_JIAO, 2]); YZU_LAYOUT.岩漿河.push([O.NSA_GN_XIA, 2]);
GY2_LAYOUT.崖上林地.push([O.NSA_GN_SUN, 2], [O.NSA_GN_BAIGAO, 1]);
function buildNsaFoodSprites() {
  const sh = (g, x, y, w) => { R(g, 'rgba(20,16,30,.2)', x + 1, y, w - 2, 1); R(g, 'rgba(20,16,30,.26)', x, y + 1, w, 1); };
  // 白蒿：一叢細長的草，根部露出白
  defObj(O.NSA_GN_BAIGAO, 16, 14, 2, 1, (g, v) => { sh(g, 3, 12, 10); for (const [x, h] of [[4, 7], [6, 10], [8, 8], [10, 11], [12, 6]]) { R(g, OUT, x - 1, 12 - h, 3, h); R(g, v ? '#7a8a4a' : '#8ab048', x, 13 - h, 1, h - 1); } if (!v) { R(g, OUT, 5, 10, 7, 3); R(g, '#f0ecd8', 6, 11, 5, 1); } });
  // 紅葉根：灰地上一叢紅葉矮灌，根從土裡拱出來
  defObj(O.NSA_GN_ROOT, 16, 14, 2, 1, (g, v) => { sh(g, 2, 12, 12); blob(g, 8, 6, 6, 4.5, 6621, ['#5a1a14', '#7a2a1a', '#a8401e', '#c8602a'], 1); if (v) return; for (const x of [4, 9]) { R(g, OUT, x, 9, 4, 4); R(g, '#a85a3a', x + 1, 10, 2, 2); R(g, '#d88a5a', x + 1, 10, 1, 1); } });
  // 火椒：矮枝上掛著幾顆小紅椒
  defObj(O.NSA_GN_JIAO, 16, 14, 2, 1, (g, v) => { sh(g, 3, 12, 10); R(g, '#3a5a2a', 7, 4, 2, 9); R(g, '#3a5a2a', 4, 6, 8, 1); if (v) return; for (const [x, y] of [[3, 7], [6, 9], [10, 7], [12, 9]]) { R(g, OUT, x, y, 3, 4); R(g, '#e83a1a', x + 1, y, 1, 3); R(g, '#ff8a5a', x + 1, y, 1, 1); } });
  // 熱泉眼：一圈黃白的硫垢，中間冒泡的水，蝦是紅點
  defObj(O.NSA_GN_XIA, 16, 14, 2, 2, (g, v, f) => { R(g, OUT, 2, 5, 12, 8); R(g, '#d8c070', 3, 6, 10, 6); R(g, '#4a9aa8', 4, 7, 8, 4); R(g, '#8ad0d8', 5 + f, 7, 2, 1); R(g, 'rgba(240,240,240,.5)', 6 - f, 2, 2, 3); if (v) return; for (const [x, y] of [[5, 9], [9, 8], [10, 10]]) R(g, '#ff6a3a', x, y, 2, 1); });
  // 日照筍：土裡冒出兩根金殼的筍
  defObj(O.NSA_GN_SUN, 16, 14, 2, 1, (g, v) => { sh(g, 3, 12, 10); for (const [x, h] of v ? [[6, 3]] : [[5, 8], [10, 6]]) { R(g, OUT, x - 1, 13 - h, 4, h); R(g, '#d8a030', x, 14 - h, 2, h - 2); R(g, '#f0d070', x, 14 - h, 1, h - 2); R(g, '#8a5a20', x, 12 - h + h / 2 | 0, 2, 1); } });
  // 羊圈：竹欄裡的羊（變體＝幾頭：0–2）
  defObj(O.NSA_PEN, 16, 16, 3, 1, (g, v) => {
    R(g, '#8a7a4a', 0, 13, 16, 2); R(g, '#8a7a4a', 0, 6, 16, 1); for (const x of [0, 5, 10, 15]) R(g, '#6a5a32', x, 5, 1, 10);
    for (let i = 0; i < v; i++) { const x = 2 + i * 7; R(g, OUT, x, 7, 6, 5); R(g, '#efeae0', x + 1, 8, 4, 3); R(g, OUT, x + 4, 6, 3, 3); R(g, '#3a3436', x + 5, 7, 1, 1); R(g, OUT, x + 1, 12, 1, 2); R(g, OUT, x + 4, 12, 1, 2); }
  });
  // 根床：一畦紅葉根（0 綠的、1 埋在灰裡）
  defObj(O.NSA_ROOTBED, 16, 16, 2, 1, (g, v) => {
    R(g, '#4a2a1e', 1, 4, 14, 10); R(g, '#5e3626', 1, 4, 14, 1);
    if (v) { blob(g, 8, 8, 7, 5, 6626, ['#6a6460', '#8a847e', '#a8a29a', '#c0bab0']); R(g, '#7a2a1a', 4, 6, 1, 2); return; }
    for (const [x, y] of [[3, 6], [7, 9], [11, 6], [4, 11], [11, 11]]) { R(g, '#2e5a26', x, y, 2, 2); R(g, '#c8502a', x + 1, y - 1, 1, 1); }
  });
}
{ const BR0 = buildRoadSprites; buildRoadSprites = function () { BR0(); buildNsaFoodSprites(); }; }

/* ---------- 事情的痕跡：堂庭村的羊圈、基山村的根床 ---------- */
const NSA_PEN_AT = [[100, 43], [101, 43], [102, 43]], NSA_BED_AT = [[34, 52], [37, 53], [39, 55], [34, 57]];   // 挨著 NSA_VO.field（噴了那裡堆灰）
const nsaPenLost = () => { const r = mapId() === 'qingqiu' && !nsaFx() ? nsaFxRes() : null; return !!(r && r.res === 'lost'); };
const nsaBedBuried = () => { const r = mapId() === 'yanzhou' && !nsaVo() ? nsaVoRes() : null; return !!(r && r.res === 'erupt'); };
function nsaFoodSync() {
  const m = mapId(), lost = m === 'qingqiu' && nsaPenLost(), bur = m === 'yanzhou' && nsaBedBuried();
  nsaDeco('pen', m === 'qingqiu' ? NSA_PEN_AT.map(([x, y], i) => [x, y, O.NSA_PEN, lost ? [2, 1, 0][i] : [2, 2, 1][i]]) : null);
  nsaDeco('bed', m === 'yanzhou' ? NSA_BED_AT.map(([x, y]) => [x, y, O.NSA_ROOTBED, bur ? 1 : 0]) : null);
}
{ const fs0 = festSync; festSync = function () { fs0(); if (S && P) nsaFoodSync(); }; }
Object.assign(ODEF[O.NSA_PEN], {
  use() { UI.info('羊圈', nsaPenLost() ? '竹欄圍的羊圈，比上個月空了兩格。地上還有羊被拖出去的印子，一路往林子那頭。' : '竹欄圍的羊圈，五頭羊擠在一起嚼草。欄上掛著一枝乾了的桂枝。'); },
  hint() { return { how: '撞上去', act: '看', t: '', st: nsaPenLost() ? '少了兩頭' : '', off: false }; }
});
Object.assign(ODEF[O.NSA_ROOTBED], {
  use() { UI.info('根床', nsaBedBuried() ? '一畦紅葉根埋在火山灰底下，只露出幾片焦了的葉尖。紅葉嬸說，挖出來的也是苦的。' : '一畦紅葉根，葉子紅綠相間。紅葉嬸說，根要長滿一季才挖，淺的是苦的。'); },
  hint() { return { how: '撞上去', act: '看', t: '', st: nsaBedBuried() ? '埋在灰裡' : '', off: false }; }
});

/* ---------- 菜 ---------- */
const NSA_DISH = [
  ['r_nsa_zuiru', '桂酒醉赤鱬', '醉', { main: null, min: 0, method: null, mats: {}, anyOf: [['qq2_ru', 'nsa_lu'], ['qq2_wine']], src: CK_SELF },
    { sat: 30, heal: 10, v: 12, eff: '治膿瘡', desc: '活赤鱬泡進桂酒裡醉一夜，切片生吃。甜、鮮、後勁慢。青丘人說吃了長瘡的地方會收口。' }],
  ['r_nsa_yangeng', '棪木果羹', '羹', { main: null, min: 0, method: 'zhu', mats: { qq2_fruit: 2, nsa_baigao: 1 }, items: { qq2_fruit: 2, nsa_baigao: 1 }, src: CK_SELF },
    { sat: 35, fat: -25, v: 6, desc: '棪木果去核，加白蒿熬的甜羹。走了一夜林子回來喝一碗，腳就不沉了。三日就壞。' }],
  ['r_nsa_kaoguan', '烤灌灌', '灌', { main: null, min: 0, method: 'kao', mats: { nsa_guanrou: 1, qq2_leaf: 1 }, items: { nsa_guanrou: 1, qq2_leaf: 1 }, src: CK_SELF },
    { sat: 30, v: 7, eff: '半天看得穿障眼法', desc: '灌灌肉裹紅葉烤的。青丘人說吃了不惑，夜裡逛狐市前吃一隻，攤上的障眼法看得出來。別多吃。' }],
  ['r_nsa_menshu', '灰燜火鼠', '燜', { main: null, min: 0, method: 'kao', mats: { nsa_shurou: 1, nsa_genroot: 1 }, items: { nsa_shurou: 1, nsa_genroot: 1 }, src: CK_SELF },
    { sat: 50, heal: 8, fat: -10, v: 8, desc: '火鼠肉和紅葉根一起埋進熱灰裡燜，不用看火候。礦工下礦前吃的，一塊頂半天。' }],
  ['r_nsa_liangfen', '涼石粉', '涼', { main: null, min: 0, method: 'zhu', mats: { nsa_genroot: 2 }, items: { nsa_genroot: 2 }, yield: 2, src: CK_SELF },
    { sat: 18, v: 5, eff: '熱 −40・治熱病', desc: '紅葉根磨粉煮稠，放進石槽涼透切塊。炎州最涼的東西，一塊下去身上的熱退一大截。' }],
  ['r_nsa_jiaoxia', '火椒溫泉蝦', '蝦', { main: null, min: 0, method: 'kao', mats: { nsa_xia: 2, nsa_huojiao: 1 }, items: { nsa_xia: 2, nsa_huojiao: 1 }, src: CK_SELF },
    { sat: 28, cold: -35, v: 7, desc: '溫泉蝦撒火椒烤的，辣得冒汗。炎州人不吃，倒是往北山去的客人一買一大包。' }],
  ['r_nsa_banzun', '日照筍燜日斑魚', '斑', { main: null, min: 0, method: 'zhu', mats: { nsa_riban: 1, nsa_rzsun: 1 }, items: { nsa_riban: 1, nsa_rzsun: 1 }, src: CK_SELF },
    { sat: 40, fat: -10, v: 9, eff: `6 小時內命中 +${Math.round(GY2.sun * 100)}%`, desc: '日斑魚和日照筍一鍋燜的，湯是金的。弓戶村的人說吃了眼睛亮，射箭前吃一碗。' }],
  ['r_nsa_etang', '白蒿鵝湯', '鵝', { main: null, min: 0, method: 'zhu', mats: { nsa_goose: 1, nsa_baigao: 1 }, items: { nsa_goose: 1, nsa_baigao: 1 }, src: CK_SELF },
    { sat: 55, heal: 15, cold: -15, fat: -10, v: 11, eff: '治風寒', desc: '山鵝加白蒿燉的湯，又甜又補。浴日潭泡完、風一吹打噴嚏，喝這個。' }],
  ['r_nsa_jiaokao', '炭烤虎蛟', '蛟', { main: null, min: 0, method: 'kao', mats: { nsa_jiaorou: 1, nsa_huojiao: 1 }, items: { nsa_jiaorou: 1, nsa_huojiao: 1 }, src: CK_SELF },
    { sat: 45, heal: 15, v: 10, desc: '虎蛟肉抹火椒在炭上烤，皮焦肉白。魯嬸熬完膠剩下的肉，弓房的人都等著。' }]
];
NSA_DISH.forEach(ckDish);
Object.assign(SICK_MED, { r_nsa_zuiru: { nong: 1 }, r_nsa_liangfen: { re: 1 }, r_nsa_etang: { fenghan: 1 } });
// 吃了的效果：涼石粉退熱、烤灌灌看得穿、日照筍燜日斑魚眼睛亮
{ const U0 = useItem; useItem = function (idx) {
  const it = P.inv[idx], id = it && it.id;
  if (id === 'r_nsa_liangfen') { const y = yzuS(); y.heat = Math.max(0, y.heat - NSA_FOOD.cool); log('涼石粉一塊滑下喉嚨，從胸口涼到肚子。', 'good'); }
  if (id === 'r_nsa_kaoguan') { P.nsaGuan = S.t + NSA_FOOD.guanSee; log('吃完烤灌灌，眼前像擦過一遍。', 'good'); }
  if (id === 'r_nsa_banzun') { P.gy2Sun = Math.max(P.gy2Sun || 0, S.t + NSA_FOOD.sunH); log('一碗金湯下肚，眼睛亮了起來。', 'good'); }
  return U0(idx);
}; }

/* ---------- 店裡賣、別區賣得貴 ---------- */
SHOPS.qq2_inn.stock.push(['r_nsa_zuiru', 2, 14], ['r_nsa_yangeng', 3, 8]);
SHOPS.qq2_fish.stock.push(['nsa_baigao', 4, 4]);
SHOPS.yzu_inn.stock.push(['r_nsa_menshu', 2, 10], ['r_nsa_jiaoxia', 2, 9]);
SHOPS.yzu_cake.stock.push(['r_nsa_liangfen', 4, 6], ['nsa_huojiao', 4, 4]);
SHOPS.gy2_inn.stock.push(['r_nsa_banzun', 2, 12], ['r_nsa_etang', 2, 14]);
SHOPS.gy2_tea.stock.push(['nsa_rzsun', 3, 5]);
QQ2_SPEC.push('nsa_lu', 'nsa_guanrou', 'nsa_baigao');
YZU_SPEC.push('nsa_xia', 'nsa_shurou', 'nsa_genroot', 'nsa_huojiao');
GY2_SPEC.push('nsa_riban', 'nsa_jiaorou', 'nsa_goose', 'nsa_rzsun');

/* ---------- 三家客店的灶：借灶做菜（照灰窯客棧的灶） ---------- */
const NSA_STOVE = { qq2_inn: 'qq2_inn', yzu_inn: 'yzu_inn', gy2_innb: 'gy2_inn' };   // 屋子 → 店
const nsaStoveShop = (x, y, o) => { if (o !== O.STOVE) return null; const z = ZN[K(x, y)], b = BLD[z]; return b && NSA_STOVE[b.id] || null; };
for (const sh of Object.values(NSA_STOVE)) PLACE_ST.peng[sh] = 'inn';
// 提示列（hint.js）拿屋子的 id 來問灶：屋子跟店不同名的（甘淵客店）在這裡換成店
{ const CS0 = craftStation; craftStation = function (c) { return CS0(c.sk === 'peng' && NSA_STOVE[c.place] && NSA_STOVE[c.place] !== c.place ? Object.assign({}, c, { place: NSA_STOVE[c.place] }) : c); }; }
{ const SK0 = craftSkAt; craftSkAt = function (x, y, o) { return nsaStoveShop(x, y, o) ? 'peng' : SK0(x, y, o); }; }
{ const CO0 = craftObj; craftObj = function (x, y, o) { const sh = nsaStoveShop(x, y, o); if (!sh) return CO0(x, y, o); craftPanel('peng', sh); return true; }; }
{ const CS0 = craftStation; craftStation = function (c) {
  if (!Object.values(NSA_STOVE).includes(c.place)) return CS0(c);
  const st = CS0(Object.assign({}, c, { place: 'hy_inn' })), d = Object.values(DEF).find(q => q.shop === c.place);
  const here = S.ents.some(e => e.k === 'npc' && e.def === d.id && !e.dead && e.st === 'n' && mdist(e, P) <= 12);
  return Object.assign(st, { name: SHOPS[c.place].n + '的灶', why: !isOpen(c.place) ? closedLine(c.place) : !here ? `${d.n}不在，借不了` : '' });
}; }

/* ---------- 圖示：16×16（物品格）與 8×8（菜，地上的小圖） ---------- */
const nsaIc = (f) => () => { const [c, g] = mkc(16, 16); f(g); return c; };
const NK = '#0d0c0a';
// 魚：身體、肚子、鰭；多畫的東西另外傳
function nsaFish(g, body, belly, fin, more) {
  R(g, NK, 1, 5, 12, 7); R(g, NK, 12, 3, 3, 11); R(g, body, 2, 6, 10, 5); R(g, belly, 3, 9, 8, 2); R(g, fin, 13, 4, 1, 9); R(g, fin, 6, 4, 3, 2); R(g, NK, 6, 3, 3, 1);
  R(g, '#f4f0e8', 3, 7, 2, 1); R(g, NK, 4, 7, 1, 1); if (more) more(g);
}
function nsaBowl(g, soup, hi, bits) {
  R(g, NK, 1, 6, 14, 2); R(g, NK, 2, 8, 12, 5); R(g, NK, 4, 13, 8, 2); R(g, soup, 2, 6, 12, 2); R(g, hi, 4, 6, 4, 1);
  R(g, '#8a5a3a', 3, 8, 10, 4); R(g, '#a8784a', 3, 8, 10, 1); R(g, '#6a4028', 5, 12, 6, 1);
  for (const [x, y, w, h, c] of bits) R(g, c, x, y, w, h);
  R(g, 'rgba(240,240,240,.6)', 5, 2, 1, 3); R(g, 'rgba(240,240,240,.6)', 9, 1, 1, 3);
}
function nsaPlate(g, bits) {
  R(g, NK, 0, 10, 16, 4); R(g, '#e8e0cc', 1, 11, 14, 2); R(g, '#b8ae98', 2, 12, 12, 1);
  for (const [x, y, w, h, c] of bits) R(g, c, x, y, w, h);
}
Object.assign(ICON_FIX, {
  nsa_lu: nsaIc(g => nsaFish(g, '#7a8a4a', '#c8c088', '#d8a830', g => { R(g, NK, 5, 11, 5, 3); R(g, '#d8a830', 6, 12, 3, 1); R(g, '#5a6a3a', 9, 6, 1, 4); })),
  nsa_riban: nsaIc(g => nsaFish(g, '#4a6a8a', '#a8c0d0', '#6a8aa8', g => { R(g, NK, 7, 5, 4, 3); R(g, '#f0c040', 8, 6, 2, 1); R(g, '#ffe080', 8, 6, 1, 1); })),
  nsa_xia: nsaIc(g => { for (let i = 0; i < 6; i++) { R(g, NK, 3 + i * 2, 4 + Math.abs(i - 2) * 1, 3, 6); } for (let i = 0; i < 6; i++) { R(g, i % 2 ? '#e8603a' : '#ff8a5a', 4 + i * 2, 5 + Math.abs(i - 2), 2, 4); } R(g, NK, 1, 3, 3, 3); R(g, '#e8603a', 2, 4, 1, 1); R(g, '#e8603a', 0, 2, 2, 1); R(g, '#e8603a', 14, 9, 2, 3); for (const x of [5, 8, 11]) R(g, '#c83a1a', x, 10, 1, 2); }),
  nsa_guanrou: nsaIc(g => { R(g, NK, 3, 3, 9, 9); R(g, '#e8b8a0', 4, 4, 7, 7); R(g, '#f4d8c8', 5, 4, 3, 2); R(g, '#c88870', 9, 8, 2, 3); R(g, NK, 10, 10, 4, 4); R(g, '#f0ece0', 11, 11, 3, 2); R(g, '#6a7a9a', 4, 4, 1, 1); }),
  nsa_shurou: nsaIc(g => { R(g, NK, 2, 4, 12, 9); R(g, '#a83a2a', 3, 5, 10, 7); R(g, '#d85a3a', 4, 5, 6, 2); R(g, '#3a1a14', 3, 11, 10, 1); R(g, '#3a1a14', 12, 5, 1, 7); R(g, '#f0d0b8', 6, 8, 4, 1); }),
  nsa_jiaorou: nsaIc(g => { R(g, NK, 1, 4, 14, 8); R(g, '#e8d8c0', 2, 5, 12, 6); for (const x of [4, 7, 10, 13]) R(g, '#6a4a2a', x, 5, 1, 6); R(g, '#f4ece0', 2, 5, 12, 1); R(g, '#c8a888', 2, 10, 12, 1); }),
  nsa_goose: nsaIc(g => { R(g, NK, 2, 5, 10, 8); R(g, '#f0e0c8', 3, 6, 8, 6); R(g, '#fff4e0', 4, 6, 4, 2); R(g, NK, 10, 2, 3, 5); R(g, '#f0e0c8', 11, 3, 1, 3); R(g, NK, 12, 2, 3, 2); R(g, '#e8902a', 13, 2, 2, 1); R(g, '#c8b098', 4, 11, 6, 1); }),
  nsa_baigao: nsaIc(g => { for (const [x, h] of [[4, 9], [7, 12], [10, 10]]) { R(g, NK, x - 1, 13 - h, 3, h); R(g, '#7ab048', x, 14 - h, 1, h - 3); } R(g, NK, 3, 10, 10, 5); R(g, '#f4f0e0', 4, 11, 8, 3); R(g, '#d8d0b8', 4, 13, 8, 1); }),
  nsa_genroot: nsaIc(g => { R(g, NK, 5, 1, 6, 4); R(g, '#c8402a', 6, 2, 4, 2); for (const [x, y, h] of [[3, 4, 9], [7, 4, 11], [11, 4, 8]]) { R(g, NK, x, y, 3, h); R(g, '#a85a3a', x + 1, y, 1, h - 1); } R(g, '#d88a5a', 8, 5, 1, 4); }),
  nsa_huojiao: nsaIc(g => { R(g, NK, 4, 1, 5, 4); R(g, '#3a7a2a', 5, 2, 3, 2); R(g, NK, 3, 4, 7, 6); R(g, NK, 5, 9, 6, 4); R(g, NK, 8, 12, 4, 3); R(g, '#e8301a', 4, 5, 5, 4); R(g, '#e8301a', 6, 9, 4, 3); R(g, '#c8200a', 9, 12, 2, 2); R(g, '#ff8a6a', 5, 5, 1, 3); }),
  nsa_rzsun: nsaIc(g => { R(g, NK, 5, 1, 6, 14); R(g, NK, 4, 6, 8, 9); R(g, '#d8a030', 6, 2, 4, 12); R(g, '#d8a030', 5, 7, 6, 7); R(g, '#f0d070', 6, 3, 2, 10); R(g, '#8a5a20', 5, 9, 6, 1); R(g, '#8a5a20', 6, 5, 4, 1); R(g, '#f4ecd8', 6, 13, 4, 1); }),
  r_nsa_zuiru: nsaIc(g => nsaPlate(g, [[2, 6, 12, 5, NK], [3, 7, 10, 3, '#e86a5a'], [4, 7, 3, 1, '#ffb0a0'], [12, 5, 3, 7, NK], [13, 6, 1, 5, '#c84a3a'], [4, 8, 1, 1, NK], [6, 9, 6, 1, '#e8c060']])),
  r_nsa_yangeng: nsaIc(g => nsaBowl(g, '#c84a6a', '#e8809a', [[5, 6, 2, 1, '#6a1a3a'], [10, 7, 2, 1, '#6a1a3a'], [8, 6, 1, 1, '#f4f0e0']])),
  r_nsa_kaoguan: nsaIc(g => nsaPlate(g, [[3, 5, 10, 6, NK], [4, 6, 8, 4, '#b86a3a'], [5, 6, 4, 1, '#e8a060'], [11, 3, 4, 4, NK], [12, 4, 2, 2, '#b86a3a'], [2, 9, 3, 2, '#c8401e'], [11, 9, 3, 2, '#e8602a']])),
  r_nsa_menshu: nsaIc(g => nsaPlate(g, [[2, 4, 12, 7, NK], [3, 5, 10, 5, '#5a5450'], [4, 5, 5, 3, '#8a3a2a'], [5, 5, 2, 1, '#c8602a'], [9, 7, 3, 2, '#a85a3a'], [3, 9, 10, 1, '#8a847e']])),
  r_nsa_liangfen: nsaIc(g => nsaPlate(g, [[2, 5, 5, 5, NK], [7, 5, 5, 5, NK], [3, 6, 3, 3, '#c8a8a0'], [8, 6, 3, 3, '#c8a8a0'], [3, 6, 3, 1, '#e8d8d0'], [8, 6, 3, 1, '#e8d8d0'], [11, 7, 4, 4, NK], [12, 8, 2, 2, '#d8c0b8']])),
  r_nsa_jiaoxia: nsaIc(g => nsaPlate(g, [[2, 5, 12, 6, NK], [3, 6, 4, 4, '#ff7a4a'], [8, 6, 5, 4, '#ff7a4a'], [4, 6, 2, 1, '#ffb090'], [9, 6, 2, 1, '#ffb090'], [7, 7, 1, 2, '#e8301a'], [12, 4, 2, 2, '#3a7a2a']])),
  r_nsa_banzun: nsaIc(g => nsaBowl(g, '#e0b040', '#f8e080', [[4, 6, 5, 1, '#4a6a8a'], [10, 6, 2, 2, '#d8a030'], [6, 7, 2, 1, '#f0c040']])),
  r_nsa_etang: nsaIc(g => nsaBowl(g, '#e8dcc0', '#fff4e0', [[4, 6, 4, 2, '#d8b890'], [10, 6, 2, 1, '#7ab048'], [9, 7, 2, 1, '#f4f0e0']])),
  r_nsa_jiaokao: nsaIc(g => nsaPlate(g, [[1, 5, 14, 6, NK], [2, 6, 12, 4, '#c89870'], [2, 6, 12, 1, '#e8c8a0'], [4, 6, 1, 4, '#5a3a1a'], [8, 6, 1, 4, '#5a3a1a'], [12, 6, 1, 4, '#5a3a1a'], [6, 8, 1, 1, '#e8301a'], [10, 7, 1, 1, '#e8301a']]))
});
Object.assign(ICONS, {
  nsa_zuiru: [['........', '..oooo..', '.orrrrfo', 'orRrrrfo', 'oyyyyyyo', 'oppppppo', '.oooooo.', '........'], { r: '#e86a5a', R: '#ffb0a0', f: '#c84a3a', y: '#e8c060', p: '#e8e0cc' }],
  nsa_yangeng: [['..w..w..', '...w..w.', '.oooooo.', 'okkKkkko', 'obkkKkbo', '.obbbbo.', '..oooo..', '........'], { k: '#c84a6a', K: '#6a1a3a', b: '#8a5a3a', w: '#d8e0e8' }],
  nsa_kaoguan: [['........', '.....oo.', '..ooobbo', '.obbbbo.', 'ollbbbro', 'oppppppo', '.oooooo.', '........'], { b: '#b86a3a', l: '#e8a060', r: '#c8401e', p: '#e8e0cc' }],
  nsa_menshu: [['........', '..oooo..', '.oggmgo.', 'oggmmggo', 'oggggggo', 'oppppppo', '.oooooo.', '........'], { g: '#6a6460', m: '#8a3a2a', p: '#e8e0cc' }],
  nsa_liangfen: [['........', '........', '.oo.oo..', 'oLLoLLo.', 'oLLoLLoo', 'oppppppo', '.oooooo.', '........'], { L: '#c8a8a0', p: '#e8e0cc' }],
  nsa_jiaoxia: [['........', '......g.', '.oooooo.', 'orrRrrro', 'orRrrcro', 'oppppppo', '.oooooo.', '........'], { r: '#ff7a4a', R: '#ffb090', c: '#e8301a', g: '#3a7a2a', p: '#e8e0cc' }],
  nsa_banzun: [['..w..w..', '...w..w.', '.oooooo.', 'oyyfyyso', 'obyyyybo', '.obbbbo.', '..oooo..', '........'], { y: '#e0b040', f: '#4a6a8a', s: '#d8a030', b: '#8a5a3a', w: '#d8e0e8' }],
  nsa_etang: [['..w..w..', '...w..w.', '.oooooo.', 'ommMmmgo', 'obmmmmbo', '.obbbbo.', '..oooo..', '........'], { m: '#e8dcc0', M: '#d8b890', g: '#7ab048', b: '#8a5a3a', w: '#d8e0e8' }],
  nsa_jiaokao: [['........', '........', 'oooooooo', 'ocscscso', 'occrccco', 'oppppppo', '.oooooo.', '........'], { c: '#c89870', s: '#5a3a1a', r: '#e8301a', p: '#e8e0cc' }]
});
