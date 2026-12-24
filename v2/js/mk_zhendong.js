'use strict';
/* 山海錄 第二版：鎮東城「東市」（第 48 批 8D）。
 * 東門外、無皋村北邊的空地推出去一塊：市集 x79–100 y0–24，南邊接一段甕城 x79–85 y23–40；舊東門留成裡面那道門，新東門開在 x85。
 * 三間常設的鋪子、兩間民居、十二個攤位（MAPS.zhendong.town.market，攤販由 8A 擺）。
 * 前半是兩座城共用的小工具（mk_zhennan.js 也用），全域用 xd 開頭。 */

/* ---------- 兩座城共用 ---------- */
// 在城裡蓋一塊：圍牆、地、屋子、擺設。c = { ext:[方塊…], open:(x,y)=>要不要留空（門、接舊城的口）, clear:[x0,y0,x1,y1]…, g 地, floor, bld, put:[[x,y,物件,樣子]…] }
function xdBuild(c) {
  const each = (r, fn) => { for (let y = r[1]; y <= r[3]; y++) for (let x = r[0]; x <= r[2]; x++) if (inb(x, y)) fn(x, y, K(x, y)); };
  const wipe = (k) => { OB[k] = 0; delete OVAR[k]; delete NODE_AT[k]; delete SIGNS[k]; };
  for (const r of c.ext) each(r, (x, y, k) => { wipe(k); GR[k] = c.g; ROAD[k] = 1; ZN[k] = -1; BIN[k] = -1; });
  for (const r of c.wall) each(r, (x, y, k) => { wipe(k); OB[k] = O.WALL_T; ROAD[k] = 0; });
  for (const [r, g] of c.pave) each(r, (x, y, k) => { wipe(k); GR[k] = g; ROAD[k] = g === G.WATER ? 0 : 1; });
  for (const b of c.bld) {
    const bi = BIDX[b.id], x1 = b.x + b.w - 1, y1 = b.y + b.h - 1;
    each([b.x, b.y, x1, y1], (x, y, k) => { ZN[k] = BIN[k] = bi; GR[k] = b.floor; ROAD[k] = 0; OB[k] = x === b.x || x === x1 || y === b.y || y === y1 ? b.wall : 0; });
    for (const [x, y, d] of b.doors) { OB[K(x, y)] = O.DOOR; DOORS[K(x, y)] = Object.assign({ b: bi }, d); }
    for (const [x, y] of b.wins) OB[K(x, y)] = b.wall === O.WALL_S ? O.WIN_S : O.WIN_H;
  }
  for (const [x, y, o, v] of c.put) { const k = K(x, y); OB[k] = o; delete OVAR[k]; if (v !== undefined) OVAR[k] = v; if (XD_W32.includes(o)) OB[k + 1] = O.WIDE; }
  // 燈：這一塊原本的拿掉，照現在的物件重算
  const inExt = (x, y) => c.ext.some(r => inR4(r, x, y));
  for (let i = LIGHTS.length - 1; i >= 0; i--) if (inExt(LIGHTS[i].x, LIGHTS[i].y)) LIGHTS.splice(i, 1);
  for (const r of c.ext) each(r, (x, y, k) => { const o = OB[k]; if (o && ODEF[o].l && !LIGHTS.some(l => l.x === x && l.y === y)) LIGHTS.push({ x, y, r: ODEF[o].l, o }); });
}
const XD_W32 = [O.XD_SCROLLS, O.XD_DRY, O.XD_SHED, O.XD_INK, O.XD_LEAF, O.XD_COPRACK];
// 屋子、人、店登記進各圖原本的表（蓋圖、第一次來擺人、小地圖藏民居名都照原本的走）
function xdRegister(map, bld, list, npcs, npcList, shops) {
  for (const b of bld) { b.map = map; BIDX[b.id] = BLD.length; BLD.push(b); list.push(b); }
  for (const d of npcs) { DEF[d.id] = d; AFF_GIFT[d.id] = GIFT_JOB[d.job] || GIFT_JOB.drifter; npcList.push(d); }
  for (const id in shops) { SHOPS[id] = shops[id]; SHOPS[id].stock = SHOPS[id].stock.filter(r => ITEMS[r[0]] || SHL_DATA.BASES[r[0]]); SHOP_CASH[id] = 120; }
}
// 開店的鐘點（收店可以過午夜，用法同 inHours）
const XD_HOURS = {};
{ const c0 = canTrade; canTrade = function (e) {
  const h = XD_HOURS[shopOf(e)]; if (h && !inHours(hour(), h)) return `「還沒開門。${hhmm(h[0] * 60)} 開，${hhmm(h[1] % 24 * 60)} 收，到時候再來。」`;
  return c0.apply(this, arguments);
}; }
// 舊存檔：補上新的人和店；站在新牆裡、新屋裡的人（含玩家）、掉在那裡的東西挪到旁邊走得到的地方
const XD_MAPS = {};   // 圖 → { ext, npcs, shops }
function xdMigrate() {
  const m = S && mapId(), c = XD_MAPS[m]; if (!c) return;
  for (const id of c.shops) if (!S.shops[id]) { S.shops[id] = SHOPS[id].stock.map(([i, n]) => ({ id: i, n })); shopCash(id); }
  const done = S.xd || (S.xd = {}); if (done[m]) return; done[m] = 1;
  const inExt = (x, y) => c.ext.some(r => inR4(r, x, y)), bad = (x, y, e) => inExt(x, y) && (!passable(x, y, e) || OB[K(x, y)] === O.WALL_T);
  const near = (x, y) => { for (let r = 1; r < 20; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r && inb(x + dx, y + dy) && ROAD[K(x + dx, y + dy)] && passable(x + dx, y + dy) && !entAt(x + dx, y + dy)) return [x + dx, y + dy]; return null; };
  const move = (e) => { const p = near(e.x, e.y); if (p) { e.x = p[0]; e.y = p[1]; e._path = null; } };
  if (bad(P.x, P.y, P)) move(P);
  for (const e of S.ents) if (!e.dead && bad(e.x, e.y, e) && !(DEF[e.def] && /^xd_/.test(e.def))) move(e);
  for (const g of S.gitems) if (bad(g.x, g.y)) move(g);
  for (const d of c.npcs) if (!S.ents.some(e => e.def === d.id)) { const e = mkNpc(d); S.ents.push(e); refreshBag(e); const a = d.sleep && inHours(hour(), d.sleep) ? d.bed : d.pos; placeNear(e, a[0], a[1]); }
}
{ const l0 = mapLoad; mapLoad = function () { const r = l0.apply(this, arguments); xdMigrate(); return r; }; }

/* ---------- 鎮東城的東市 ---------- */
const XD_ZD_EXT = [[79, 0, 100, 24], [79, 25, 85, 40]];
const XD_ZD_BLD = [
  { id: 'xd_b_shu', n: '半卷書肆', x: 81, y: 2, w: 6, h: 6, wall: O.WALL_H, floor: G.ZD_FLOOR, doors: [[83, 7, { night: 2 }]], wins: [[85, 7]] },
  { id: 'xd_b_zhi', n: '新箋紙墨鋪', x: 87, y: 2, w: 6, h: 6, wall: O.WALL_H, floor: G.ZD_FLOOR, doors: [[89, 7, { night: 2 }]], wins: [[91, 7]] },
  { id: 'xd_b_gan', n: '大同乾貨行', x: 93, y: 2, w: 6, h: 6, wall: O.WALL_H, floor: G.ZD_FLOOR, doors: [[95, 7, { night: 2 }]], wins: [[97, 7]] },
  { id: 'xd_b_h1', n: '民居', x: 87, y: 18, w: 6, h: 5, wall: O.WALL_H, floor: G.ZD_FLOOR, doors: [[89, 18, { night: 1 }]], wins: [[91, 18]], house: 1 },
  { id: 'xd_b_h2', n: '民居', x: 93, y: 18, w: 6, h: 5, wall: O.WALL_H, floor: G.ZD_FLOOR, doors: [[95, 18, { night: 1 }]], wins: [[97, 18]], house: 1 }
];
const XD_ZD_NPCS = [
  { id: 'xd_shu', n: '顧半卷', role: '書肆掌櫃', job: 'scholar', sex: 'm', temper: 'quiet', shop: 'xd_s_shu', look: ZD_LOOK.folk({ head: 'futou', build: 'thin', hand: 'book', cloth: '#3f6a6e', beardStyle: 'goatee' }),
    pos: [84, 4], bed: [88, 21], sleep: [22, 6], sched: [[6, 91, 14, 1], [7, 84, 4, 0], [19, 88, 17, 1]],
    lines: ['書可以翻，別折角。折了就是你的了。', '經閣的書只能看，我這裡的能帶走。', '梅雨一來，我整天在翻書。不是讀，是怕霉。', '抄書的人越來越少，都嫌手酸。', '我叫半卷，因為每本都只讀到一半。'],
    warm: ['後半卷？有人讀完了，會回來講給我聽。', '你下回來，我留一本沒折過角的給你。'] },
  { id: 'xd_zhi', n: '陶新箋', role: '紙墨鋪掌櫃', job: 'trader', sex: 'f', temper: 'mild', shop: 'xd_s_zhi', look: ZD_LOOK.folk({ head: 'bun', hairpin: 1, fem: 1, hand: 'fan', cloth: '#4a6a94', pants: '#3a4644' }),
    pos: [90, 4], bed: [91, 21], sleep: [21, 5], sched: [[5, 92, 15, 1], [7, 90, 4, 0], [18, 91, 17, 1]],
    lines: ['摸摸看，正面滑、背面澀，那才是好紙。', '桑皮紙從扶桑坡來，走六個時辰，得包兩層油布。', '池底黑黑一層？寫招牌的都在那洗筆。', '墨要慢慢磨。急的人磨出來是灰的。', '半卷欠我三刀紙。他說寫完就還。'],
    warm: ['你的字給我看看？……紙沒有錯，紙是好紙。', '我娘說，會挑紙的人，字不會太差。'] },
  { id: 'xd_gan', n: '海大同', role: '乾貨行老闆', job: 'trader', sex: 'm', temper: 'frank', shop: 'xd_s_gan', look: ZD_LOOK.vil({ head: 'band', hand: 'basket', cloth: '#7a6a42', build: 'stout', beardStyle: 'stubble' }),
    pos: [96, 4], bed: [94, 21], sleep: [21, 5], sched: [[5, 83, 32, 1], [7, 96, 4, 0], [18, 92, 14, 1]],
    lines: ['曬魚要看風，不看日頭。海風一轉就得收。', '無皋村的魚、竹山村的香蕈，都掛在我這。', '下雨天別問我價錢，問我貨乾不乾。', '那群貓天天來，我當牠們是來看店的。', '聞不慣？站一炷香就聞不到了。'],
    warm: ['來，這條給你路上啃，算我的。', '我兒子跑船去了，回來會帶外海的海菜。'] }
].map(d => Object.assign({ lvl: 5, per: 5, map: 'zhendong', lookAsIs: 1 }, d));
xdRegister('zhendong', XD_ZD_BLD, ZD_BLD, XD_ZD_NPCS, ZD_NPCS, {
  xd_s_shu: { n: '半卷書肆', buys: ['book'], stock: [['rx_r_qh', 1, 43], ['rx_r_zhang', 1, 43], ['rx_r_wen', 1, 43], ['fsg_paper', 3, 6], ['zd_cha', 2, 6]] },
  xd_s_zhi: { n: '新箋紙墨鋪', stock: [['fsg_paper', 8, 5], ['ink', 6, 2], ['huangzhi', 10, 2], ['fubi', 1, 14], ['zb_yan', 1, 27]] },
  xd_s_gan: { n: '大同乾貨行', buys: ['beast'], stock: [['dry_fish', 6, 5], ['dsx_xun', 8, 5], ['nsb_haicai', 8, 3], ['zy_scallop', 4, 8], ['salt', 6, 3], ['zd_mi', 8, 3]] }
});
Object.assign(XD_HOURS, { xd_s_shu: [7, 19], xd_s_zhi: [7, 18], xd_s_gan: [7, 18] });
Object.assign(BUSE, { xd_b_shu: ['書', '書、方子抄本'], xd_b_zhi: ['紙', '紙、墨、硯'], xd_b_gan: ['乾', '魚乾、香蕈、海味'] });
Object.assign(BUSE_COL, { 書: '#9ad0c8', 紙: '#efe6cf', 乾: '#e0b060' });
Object.assign(LN_NP, lnBook({
  xd_shu: { 'wx.rain': '下雨天，買書的沒有，躲雨看書的一堆。', 'wx.fog': '霧天紙會軟，我把窗都關了。', 'fest.dsx_shaijing.on': '曬經那天，經閣的人來借我的竹架。', 'revt.dsx_flood.on': '大水？先搬最底下那一排書。', winter: '冬天手凍，翻一頁要呵一口氣。', dusk: '再看完這一頁就關門。你也是？' },
  xd_zhi: { 'wx.rain': '雨天不賣大張的紙，你還沒走到家就軟了。', 'wx.fog': '霧把紙都泡鬆了，今天只賣墨。', 'fest.dsx_shaijing.on': '今天經閣曬經，來補封皮的排到池邊。', 'revt.dsx_flood.on': '水來了，紙先上樓。人自己會走。', spring: '開春訂紅紙的多，都是要寫招牌的。', dawn: '我每天早上去池邊看一眼，水黑不黑。' },
  xd_gan: { 'wx.rain': '下雨！快，幫我把那排魚收進來！', 'wx.fog': '霧天曬什麼都是白曬。', 'fest.dsx_shaijing.on': '他們曬書，我曬魚，風向得先講好。', 'revt.dsx_flood.on': '渠水漲了，無皋村的船全拉上岸了。', summer: '夏天蒼蠅多，我一手扇子一手算帳。', noon: '中午日頭最毒，正好翻魚。' }
}));

const XD_ZD_LAY = {
  ext: XD_ZD_EXT, g: G.XD_DN, bld: XD_ZD_BLD,
  wall: [[79, 0, 100, 1], [79, 2, 80, 34], [99, 2, 100, 24], [85, 23, 98, 24], [85, 25, 85, 34], [79, 38, 80, 40], [85, 38, 85, 40], [81, 40, 84, 40]],
  pave: [[[79, 35, 85, 37], G.ZD_SLAB], [[81, 34, 84, 34], G.ZD_SLAB], [[81, 38, 84, 39], G.ZD_SLAB], [[88, 12, 91, 13], G.WATER], [[90, 13, 91, 13], G.XD_DN]],
  put: [
    // 書肆：後牆一幅掛軸架，兩邊書架；櫃台後面站掌櫃
    [82, 3, O.SHELF], [83, 3, O.XD_SCROLLS, 2], [85, 3, O.SHELF], [84, 5, O.COUNTER], [85, 5, O.COUNTER], [82, 5, O.XD_JAR, 2], [85, 6, O.STOOL],
    [88, 3, O.XD_PAPER, 2], [89, 3, O.XD_PAPER, 3], [90, 3, O.SHELF], [91, 3, O.XD_JAR, 3], [90, 5, O.COUNTER], [91, 5, O.COUNTER], [88, 5, O.XD_PAPER, 3], [91, 6, O.TABLE],
    [94, 3, O.XD_DRY, 2], [96, 3, O.XD_DRY, 3], [96, 5, O.COUNTER], [97, 5, O.COUNTER], [94, 5, O.XD_BASK, 3], [97, 6, O.XD_BASK, 4],
    // 民居：掌櫃們的家
    [88, 21, O.BED], [91, 21, O.BED], [91, 19, O.STOVE], [90, 21, O.XD_JAR, 2], [94, 21, O.BED], [97, 19, O.STOVE], [96, 21, O.TABLE], [97, 21, O.XD_BASK, 3],
    // 鋪子門前：市招、樣品
    [84, 8, O.XD_ZDSIGN, 0], [85, 8, O.XD_SCROLLS, 0], [87, 8, O.XD_JAR, 1], [88, 8, O.XD_PAPER, 0], [90, 8, O.XD_ZDSIGN, 1], [91, 8, O.XD_JAR, 0], [93, 8, O.XD_BASK, 1], [94, 8, O.XD_BASK, 0], [96, 8, O.XD_ZDSIGN, 2], [97, 8, O.XD_DRY, 0],
    // 洗墨池：石硯、柳、涼棚
    [90, 13, O.XD_INK], [98, 13, O.ZD_WILLOW, 1], [81, 12, O.ZD_WILLOW, 0], [97, 12, O.XD_SHED, 0],
    [81, 9, O.XD_ZDLAMP], [98, 10, O.XD_ZDLAMP], [81, 17, O.XD_ZDLAMP], [98, 16, O.XD_ZDLAMP], [81, 10, O.BENCH], [81, 11, O.BENCH],
    [85, 17, O.ZD_BOARD], [86, 18, O.XD_BASK, 2], [86, 19, O.XD_BASK, 1], [81, 23, O.XD_ZDLAMP], [84, 23, O.XD_ZDLAMP],
    // 甕城
    [81, 34, O.ZD_LANTERN], [81, 38, O.ZD_LANTERN], [84, 33, O.ZD_FLAG], [84, 38, O.ZD_FLAG], [84, 26, O.XD_BASK, 0], [84, 27, O.CRATE], [81, 29, O.BENCH], [81, 30, O.BENCH], [84, 30, O.ZD_WILLOW, 1]
  ]
};
{ const B0 = MAPS.zhendong.build; MAPS.zhendong.build = function () {
  const r = B0.apply(this, arguments); xdBuild(XD_ZD_LAY);
  ZD_BOARD_T[K(85, 17)] = '「東市」\n書、紙、乾貨在北邊；攤子繞著洗墨池。\n池邊洗筆，別洗腳。\n不許動刀，不許賭錢。敲昏鐘就收市。\n—— 鎮東將軍府';
  ZD_BOARD_T[K(61, 34)] = ZD_BOARD_T[K(61, 34)].replace('東門外是無皋村', '東門出去是甕城，往北進東市，往東是無皋村');
  return r;
}; }
{ const g0 = MAPS.zhendong.ground; MAPS.zhendong.ground = function (g) { g0.apply(this, arguments); xdGround(g); }; }
{ const T = MAPS.zhendong.town, w0 = T.where;
  T.ext = T.ext.concat(XD_ZD_EXT);
  T.gates = T.gates.map(([x, y]) => (x === 80 ? [85, y] : [x, y]));   // 東門往外挪到甕城
  T.where = (x, y) => (inR4(XD_ZD_EXT[0], x, y) && x >= 81 ? '東市' : inR4(XD_ZD_EXT[1], x, y) && x >= 81 ? '東甕城' : w0(x, y));
  T.market = {
    rect: XD_ZD_EXT[0],
    slots: [[83, 11, 1, 'any'], [92, 11, 1, 'food'], [82, 15, 1, 'fresh'], [87, 10, 2, 'goods'], [95, 11, 2, 'food'], [86, 16, 2, 'any'], [90, 16, 3, 'food'], [93, 14, 3, 'goods'], [85, 13, 3, 'goods'], [96, 15, 4, 'fresh'], [82, 20, 4, 'any'], [85, 20, 4, 'goods']],
    spots: [[82, 8], [85, 9], [90, 9], [93, 10], [81, 13], [92, 13], [88, 14], [85, 15], [93, 16], [82, 17], [91, 11]],
    night: [0, 1, 4, 5, 6, 10]
  };
}
for (const m of MAPS.zhendong.marks) if (m[0] === '無皋村') { m[1] = 94; m[2] = 34; }
MAPS.zhendong.marks.push(['東市', 90, 12]);
// 巡街兵傍晚多走一趟東市
for (const [id, h, x, y] of [['zd_pat1', 17, 84, 9], ['zd_pat2', 17, 94, 15]]) { DEF[id].sched.push([h, x, y, 2]); DEF[id].sched.sort((a, b) => (a[0] < 7 ? a[0] + 24 : a[0]) - (b[0] < 7 ? b[0] + 24 : b[0])); }
XD_MAPS.zhendong = { ext: XD_ZD_EXT, npcs: XD_ZD_NPCS, shops: ['xd_s_shu', 'xd_s_zhi', 'xd_s_gan'] };
{ const t0 = MAPS.zhendong.tick; MAPS.zhendong.tick = function () { const r = t0.apply(this, arguments); xdMigrate(); return r; }; }
