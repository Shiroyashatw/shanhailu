'use strict';
/* 山海錄 第二版：鎮南城「南市」（第 48 批 8D）。
 * 東牆北段（東門以上）往外推，圍進荒掉的梯田：x83–101 y1–25；原本的東牆 y14–23 拆開，接天星商號旁邊那條巷子。
 * 三間常設的鋪子、兩間民居、十二個攤位（夜裡能開的八個）。共用的工具在 mk_zhendong.js。 */
const XD_ZN_EXT = [83, 1, 101, 25];
const XD_ZN_BLD = [
  { id: 'xd_b_guo', n: '多汁果行', x: 85, y: 3, w: 7, h: 6, doors: [[87, 8, {}]], wins: [[89, 8]] },
  { id: 'xd_b_xiang', n: '打噴嚏香料鋪', x: 92, y: 3, w: 8, h: 6, doors: [[94, 8, {}]], wins: [[96, 8], [98, 8]] },
  { id: 'xd_b_tong', n: '叮噹銅鋪', x: 85, y: 18, w: 5, h: 6, doors: [[87, 18, {}]], wins: [[88, 18]] },
  { id: 'xd_b_h3', n: '民居', x: 90, y: 18, w: 5, h: 6, doors: [[92, 18, {}]], wins: [[93, 18]], house: 1 },
  { id: 'xd_b_h4', n: '民居', x: 95, y: 18, w: 5, h: 6, doors: [[97, 18, {}]], wins: [[98, 18]], house: 1 }
].map(b => Object.assign(b, { wall: O.WALL_S, floor: G.ZN2_FLOOR }));
const XD_ZN_NPCS = [
  { id: 'xd_guo', n: '黎多汁', role: '果行老闆娘', job: 'trader', sex: 'f', temper: 'frank', shop: 'xd_s_guo', look: ZN2_LOOK.silk({ head: 'kerchief', fem: 1, hand: 'basket', build: 'stout', cloth: '#e08a3c', trim: '#4c8a48' }),
    pos: [89, 5], bed: [91, 22], sleep: [22, 6], sched: [[6, 90, 14, 1], [8, 89, 5, 0], [20, 91, 17, 1]],
    lines: ['先聞再買。聞不出甜味的，別賴我。', '這裡在城東，偏叫南市。鎮南的市，懂了吧。', '芭蕉要挑起了斑的，光滑的還要放三天。', '甘蔗我替你削，皮留給我燒火。', '對面香料鋪一開蓋，我這邊就有人打噴嚏。'],
    warm: ['這顆不賣相，可是最甜。你拿去。', '叮噹睡覺都在敲，我早就聽慣了。'] },
  { id: 'xd_tong', n: '秦叮噹', role: '銅鋪師傅', job: 'smith', sex: 'm', temper: 'mild', shop: 'xd_s_tong', look: ZN2_LOOK.folk({ head: 'bald', body: 'apron', build: 'stout', hand: 'hammer', cloth: '#a8582a', beardStyle: 'full' }),
    pos: [87, 21], bed: [93, 22], sleep: [2, 10], sched: [[0, 91, 17, 1], [10, 87, 16, 1], [12, 87, 21, 0]],
    lines: ['你說什麼？大聲點，我敲了二十年的銅。', '一口鍋敲三千下。少一下，煮湯就偏一邊。', '亮不算本事，敲得勻才算。', '照得見人的都是新的。舊的才煮得香。', '器行那位賣鏡子，我賣鍋。飯總要吃。'],
    warm: ['多汁嫌我吵。可我一停手，她就來問怎麼了。', '你那口鍋拿來，我替你把底敲平。'] },
  { id: 'xd_xiang', n: '花三椒', role: '香料鋪掌櫃', job: 'herb', sex: 'f', temper: 'quiet', shop: 'xd_s_xiang', look: ZN2_LOOK.folk({ head: 'long', hairpin: 1, fem: 1, build: 'thin', hand: 'fan', cloth: '#7a2a5a', pants: '#3a1a16' }),
    pos: [97, 5], bed: [96, 22], sleep: [4, 12], sched: [[3, 98, 14, 1], [12, 98, 14, 1], [14, 97, 5, 0]],
    lines: ['別湊太近……我說了吧。', '火椒看顏色，暗紅的比鮮紅的辣。', '夜市的攤子都跟我拿料，一天要磨兩斗。', '南薑不是薑。拿錯了，一鍋湯就毀了。', '桂皮是招搖來的，聞起來有海的味道。'],
    warm: ['手帕給你。常來的人我都送一條。', '我自己吃得很淡。舌頭要留著試味。'] }
].map(d => Object.assign({ lvl: 5, per: 5, map: 'zhennan', lookAsIs: 1 }, d));
xdRegister('zhennan', XD_ZN_BLD, ZN2_BLD, XD_ZN_NPCS, ZN2_NPCS, {
  xd_s_guo: { n: '多汁果行', buys: ['crop'], stock: [['nsb_jiao', 10, 3], ['nsb_cane', 8, 3], ['hwx_orange', 8, 3], ['klx_shatang', 4, 4], ['qq2_fruit', 4, 4], ['zn_candy', 4, 2]] },
  xd_s_tong: { n: '叮噹銅鋪', buys: ['ore'], stock: [['yzu_pot', 1, 52], ['zn_mirror', 2, 30], ['pot_walk', 1, 20], ['yzu_ingot', 3, 32], ['zn_lantern', 2, 8]] },
  xd_s_xiang: { n: '打噴嚏香料鋪', buys: ['herb'], stock: [['nsa_huojiao', 8, 4], ['nsb_jiang', 8, 4], ['ginger', 6, 4], ['chili', 8, 4], ['zy_gui', 4, 7], ['salt', 6, 3], ['zy_salt', 3, 5]] }
});
Object.assign(XD_HOURS, { xd_s_guo: [8, 20], xd_s_tong: [12, 24], xd_s_xiang: [14, 3] });
Object.assign(BUSE, { xd_b_guo: ['果', '果子、甘蔗'], xd_b_xiang: ['香', '火椒、南薑、桂皮'], xd_b_tong: ['銅', '銅鍋、銅壺'] });
Object.assign(BUSE_COL, { 果: '#f0a040', 香: '#e87a5a' });
Object.assign(LN_NP, lnBook({
  xd_guo: { 'wx.rain': '下雨果子不怕，怕的是沒人出門。', 'wx.fog': '霧裡看果子，每顆都像熟的。小心挑。', summer: '熱成這樣，甘蔗一早就賣光了。', winter: '冬天也有橘子。南邊就這點好。', noon: '中午日頭毒，來棚子底下坐。', close: '收了收了，剩的今晚自己吃。' },
  xd_tong: { 'wx.rain': '雨打在銅鍋上，比我敲的好聽。', 'wx.fog': '霧天銅面會起一層水，得一口口擦。', summer: '爐子旁邊過夏天，汗比銅水多。', winter: '冬天好，靠著爐子敲，不冷。', night: '夜裡敲銅傳得遠，鄰居罵得也遠。', 'you.hurt': '傷成這樣？坐下，別碰我的爐子。' },
  xd_xiang: { 'wx.rain': '雨天香料會潮，今天只開一條縫。', 'wx.fog': '霧重的時候，味道走不遠。', summer: '夏天吃辣，出一身汗就涼了。', winter: '冬天買南薑的最多，都說燉湯。', night: '夜市開了，等一下整條街都來補料。', autumn: '新桂下來了，一整屋子都是香的。' }
}));

const XD_ZN_LAY = {
  ext: [XD_ZN_EXT], g: G.XD_NS, bld: XD_ZN_BLD,
  wall: [[83, 1, 101, 2], [83, 3, 84, 13], [100, 3, 101, 25], [83, 24, 99, 25]],
  pave: [[[81, 14, 82, 23], G.XD_NS]],
  put: [
    // 果行
    [86, 4, O.XD_FRUIT, 4], [87, 4, O.XD_FRUIT, 5], [88, 4, O.SHELF], [89, 4, O.XD_FRUIT, 6], [90, 4, O.XD_FRUIT, 7], [88, 6, O.COUNTER], [89, 6, O.COUNTER], [90, 6, O.COUNTER], [86, 6, O.XD_FRUIT, 5],
    // 香料鋪
    [93, 4, O.XD_SPICE, 3], [94, 4, O.XD_SPICE, 4], [95, 4, O.SHELF], [96, 4, O.SHELF], [97, 4, O.XD_SPICE, 5], [98, 4, O.XD_SPICE, 3], [96, 6, O.COUNTER], [97, 6, O.COUNTER], [98, 6, O.COUNTER], [93, 6, O.XD_SPICE, 5],
    // 銅鋪：櫃台右邊（88,19–21）留一條走道，師傅和鐵砧才走得到
    [86, 19, O.XD_COPPOT, 2], [88, 22, O.XD_COPPOT, 3], [86, 20, O.COUNTER], [87, 20, O.COUNTER], [86, 22, O.ANVIL],
    // 民居
    [91, 22, O.BED], [93, 22, O.BED], [91, 19, O.STOVE], [93, 19, O.TABLE], [96, 22, O.BED], [98, 22, O.XD_SPICE, 3], [98, 19, O.STOVE],
    // 鋪子門前
    [85, 9, O.XD_FRUIT, 0], [86, 9, O.XD_ZNSIGN, 0], [85, 10, O.XD_FRUIT, 2], [85, 11, O.XD_FRUIT, 3], [93, 9, O.XD_ZNSIGN, 2], [96, 9, O.XD_SPICE, 0], [97, 9, O.XD_SPICE, 1], [98, 9, O.XD_SPICE, 2],
    [86, 16, O.XD_ZNSIGN, 1], [88, 16, O.XD_COPRACK, 0],
    // 榕樹：樹下一張長凳
    [92, 13, O.XD_BANYAN], [93, 13, O.BENCH], [92, 14, O.XD_FRUIT, 1],
    [98, 10, O.XD_LEAF, 1], [99, 10, O.XD_SPICE, 0], [99, 11, O.XD_FENCE, 1], [99, 12, O.XD_FENCE, 0], [99, 13, O.XD_FENCE, 1],
    [99, 9, O.XD_LSTR, 0], [85, 12, O.XD_LSTR, 1], [91, 13, O.XD_LSTR, 0], [99, 14, O.XD_LSTR, 0], [79, 26, O.SIGN]
  ]
};
const XD_ZN_STR = [[81, 14, 84, 14], [80, 24, 84, 23]];   // 紅繩燈籠串的柱子
{ const B0 = MAPS.zhennan.build; MAPS.zhennan.build = function () {
  const r = B0.apply(this, arguments);
  xdBuild(XD_ZN_LAY);
  for (const [ax, ay, bx, by] of XD_ZN_STR) { for (const [x, y] of [[ax, ay], [bx, by]]) { OB[K(x, y)] = O.ZN2_LPOST; OVAR[K(x, y)] = 0; if (ODEF[O.ZN2_LPOST].l) LIGHTS.push({ x, y, r: ODEF[O.ZN2_LPOST].l, o: O.ZN2_LPOST }); } ZN2_STR.push([ax, ay, bx, by]); }
  SIGNS[K(79, 26)] = '「南市」\n城東北角，叫南市：鎮南的市。\n果子、香料、銅器，榕樹下見。\n白天擺，夜裡也擺。不許動刀，不許強買。\n—— 夜市市令';
  SIGNS[K(48, 25)] = SIGNS[K(48, 25)].replace('南邊夜市街。', '南邊夜市街，東北角南市（天星商號旁邊的巷子進去）。');
  ZN2_KEY = '?'; znSync(1); return r;   // 新柱子跟著照一次現在的時辰
}; }
{ const g0 = MAPS.zhennan.ground; MAPS.zhennan.ground = function (g) { g0.apply(this, arguments); xdGround(g); }; }
{ const T = MAPS.zhennan.town, w0 = T.where;
  T.ext = T.ext.concat([XD_ZN_EXT]);
  T.where = (x, y) => (inR4(XD_ZN_EXT, x, y) || (x >= 81 && x <= 82 && y >= 14 && y <= 23) ? '南市' : w0(x, y));
  T.market = {
    rect: [81, 1, 101, 25],
    slots: [[86, 11, 1, 'fresh'], [95, 10, 1, 'food'], [88, 14, 1, 'food'], [90, 10, 2, 'fresh'], [97, 11, 2, 'food'], [95, 14, 2, 'goods'], [91, 15, 3, 'food'], [85, 14, 3, 'goods'], [81, 17, 3, 'any'], [98, 15, 4, 'any'], [93, 15, 4, 'food'], [81, 20, 4, 'goods']],
    spots: [[88, 9], [92, 10], [92, 12], [94, 12], [86, 13], [82, 14], [82, 15], [83, 14], [82, 22], [89, 10]],
    night: [0, 1, 2, 4, 5, 6, 8, 10]
  };
}
MAPS.zhennan.marks.push(['南市', 92, 12]);
for (const [id, h, x, y] of [['zn_p1', 21, 90, 14], ['zn_p2', 21, 96, 15]]) { DEF[id].sched.push([h, x, y, 2]); DEF[id].sched.sort((a, b) => a[0] - b[0]); }
XD_MAPS.zhennan = { ext: [XD_ZN_EXT], npcs: XD_ZN_NPCS, shops: ['xd_s_guo', 'xd_s_tong', 'xd_s_xiang'] };
{ const t0 = MAPS.zhennan.tick; MAPS.zhennan.tick = function () { const r = t0.apply(this, arguments); xdMigrate(); return r; }; }
