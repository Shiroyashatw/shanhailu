'use strict';
/* 第 38 批 8D 南山的宅子：青丘、炎州（中宅）、甘淵（小屋）、鎮南城（大宅，城牆往東南推出去一塊）。
 * 宅地、樣式、當地家具八樣都在這裡；畫在 art_home_nanshan.js。骨架是 8A 的 home.js、home_furn.js（docs/specs/batch38/api_8A.md）。 */

/* ---------- 樣式：跟那個地方現成的牆同一個色系 ---------- */
Object.assign(HOME_STYLE, {
  qq_white: { wall: QK_WALL, floor: G.HM_LWOOD, yard: G.QK_MOSS },   // 青丘：白牆黑柱（跟鎮上的屋子同一種），淺木地
  yz_basalt: { wall: { top: '#8a8274', top2: '#a39a88', top3: '#5a544a', face: '#4a3430', face2: '#5a2a24' }, floor: G.HM_REDE, yard: G.YZU_ASH },   // 炎州：火山石牆黑褐帶暗紅、牆頭積灰，赤土地
  gy_bamboo: { wall: { top: '#5a4a3a', top2: '#6e5c48', top3: '#3e3228', face: '#9ab870', face2: '#7a9a58', beam: '#8a6a44', kind: 'tile', tile: '#7a7468' }, floor: G.WOOD, yard: G.GY2_SOIL },   // 甘淵：竹青的牆面、木柱木樑相間
  zn_brick: { wall: { top: '#3a1a16', top2: '#5a2a22', top3: '#24100e', face: '#b8483a', face2: '#94342a' }, floor: G.WOOD, yard: G.ZN2_RED }   // 鎮南城：紅磚牆、木地板，院子紅土
});

/* ---------- 當地家具 ---------- */
homeFurn({ id: 'qq_screen', n: '狐面屏風', o: O.HM_QQ_SCREEN, size: [2, 1], price: 120, comfort: 7, cat: 'decor', local: true, t: '三扇白紙屏，中間畫著青丘的狐面' });
homeFurn({ id: 'qq_jade', n: '青丘玉擺件', o: O.HM_QQ_JADE, price: 220, comfort: 12, cat: 'decor', local: true, t: '英水的青玉雕成蜷著的九尾狐，透光' });
homeFurn({ id: 'yz_hearth', n: '火塘', o: O.HM_YZ_HEARTH, price: 160, comfort: 4, cat: 'craft', local: true, warm: 5, light: 3, craft: 'peng', station: 'inn', t: '火山石圍的火塘：取暖、照亮，吊鍋能煮東西' });
homeFurn({ id: 'yz_cloth', n: '火浣布掛毯', o: O.HM_YZ_CLOTH, size: [2, 1], price: 150, comfort: 9, cat: 'decor', local: true, t: '火浣布織的掛毯，髒了丟進火裡燒一燒就乾淨' });
homeFurn({ id: 'gy_rack', n: '弓架', o: O.HM_GY_RACK, price: 80, comfort: 4, cat: 'show', show: 2, showKind: 'weapon', local: true, t: '射日宗弓戶家家都有的弓架，擺得下兩張弓' });
homeFurn({ id: 'gy_dial', n: '日晷石', o: O.HM_GY_DIAL, price: 120, comfort: 5, cat: 'decor', local: true, t: '崖石打平刻的日晷：有太陽時看得出幾時',
  use() { log(hmDial()); },
  hint() { return { how: '撞上去', act: '看時辰', t: '', st: '', off: false }; } });
homeFurn({ id: 'zn_couch', n: '藤榻', o: O.HM_ZN_COUCH, size: [2, 1], rot: true, price: 150, comfort: 7, cat: 'bed', sleep: 1, local: true, t: '南方的藤榻，涼快：夜裡睡到天亮，白天坐著歇',
  use(x, y, k) { return hmNight() ? homeSleep(x, y, k) : hmSit(x, y, k); },
  hint() { return hmNight() ? { how: '撞上去', act: '在家睡到天亮', t: '到天亮', st: '', off: false } : { how: '撞上去', act: '坐著歇一會兒', t: '1 小時', st: '', off: false }; } });
homeFurn({ id: 'zn_drum', n: '銅鼓', o: O.HM_ZN_DRUM, price: 140, comfort: 8, cat: 'decor', local: true, t: '鎮南的青銅鼓，鼓面一顆太陽紋',
  use() { if (typeof sfx === 'function') sfx('dusk'); log('你敲了一下銅鼓。「咚——」嗡嗡的餘音在屋裡繞了好一會兒。'); },
  hint() { return { how: '撞上去', act: '敲一下', t: '', st: '', off: false }; } });

// 日晷：白天（天還亮、晴天）說幾時、離天黑還有幾小時；夜裡、陰雨看不出來（天黑照 render.js nightAlpha：19 點起）
function hmDial() {
  const hh = (S.t % 1440) / 60, wx = SHL_TIME.weatherHere(S.t);
  if (hh < 6.5 || hh >= 19) return '日晷石：天黑了，針沒有影子，看不出來。';
  if (wx !== 'clear') return '日晷石：沒有太陽，針的影子淡得看不見，看不出來。';
  const left = Math.max(0, Math.round(19 - hh));
  return `日晷石：針影落在${['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'][Math.floor(((Math.floor(hh) + 1) % 24) / 2)]}時（約 ${Math.floor(hh)} 點），離天黑還有${left ? ` ${left} 小時` : '不到 1 小時'}。`;
}
// 藤榻：天黑以後睡（走 homeSleep），白天坐著歇一小時（走現成的 rest(1)）；坐也先說一句、再撞一下才坐（跟 homeSleep 一樣）
const hmNight = () => { const h = hour(); return h >= 19 || h < 5; };
let HM_SIT = null;
function hmSit(x, y, k) {
  const a = HM_SIT; HM_SIT = null;
  if (!BUMP_F && !(a && a.k === k && a.t === S.t && a.x === P.x && a.y === P.y)) { HM_SIT = { k, t: S.t, x: P.x, y: P.y }; stopHold(); say([x, y], '再撞一下或按 F：坐著歇一會兒・約 1 小時', { info: 1 }); return; }
  rest(1);
}

/* ---------- 宅地 ---------- */
// 青丘：燈籠匠的家（69–75, 20–26）東邊，門朝狐市空場往東接出來的石板路
homeAdd({ id: 'qq', map: 'qingqiu', place: '青丘', tier: 'mid', x: 76, y: 19, style: 'qq_white', local: ['qq_screen', 'qq_jade'] });
// 炎州：石屋客店（34–44, 18–25）西邊，門口就是鎮上的東西大路（y 27–28）
homeAdd({ id: 'yz', map: 'yanzhou', fac: 'yanzhu', place: '炎州', tier: 'mid', x: 24, y: 18, style: 'yz_basalt', local: ['yz_hearth', 'yz_cloth'] });
// 甘淵：弓戶村南排、熬膠的家（34–40, 45–50）與晾場東邊，門朝南接一條小巷到往箭場的路（x 51–52）
homeAdd({ id: 'gy', map: 'ganyuan', fac: 'tiangong', place: '甘淵', tier: 'small', x: 44, y: 44, style: 'gy_bamboo', local: ['gy_rack', 'gy_dial'] });
// 鎮南城：東城牆南段往東推出去（ZN_HM_EXT），挨著貧民區的民居；院門朝南，門前一條新街往西接回城裡
const ZN_HM_EXT = [83, 41, 99, 58];
homeAdd({ id: 'zn', map: 'zhennan', town: 'zhennan', fac: 'zhuque', place: '鎮南城', tier: 'big', x: 83, y: 43, style: 'zn_brick', local: ['zn_couch', 'zn_drum'], fields: [[2, 9], [3, 9], [2, 10], [3, 10]] });
MAPS.zhennan.town.ext = [ZN_HM_EXT];

/* ---------- 圖上的路與牆（包各圖的 build；宅子本身 homeAdd 會蓋） ---------- */
const hmPave = (x0, y0, x1, y1, g) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const k = K(x, y); OB[k] = 0; delete OVAR[k]; GR[k] = g; ROAD[k] = 1; } };
const hmPut = (x, y, o) => { OB[K(x, y)] = o; delete OVAR[K(x, y)]; const l = ODEF[o] && ODEF[o].l; if (l) LIGHTS.push({ x, y, r: l, o }); };
// 青丘：空場石板路往東接兩排到宅子門前；路邊一盞燈籠柱
{ const B0 = MAPS.qingqiu.build; MAPS.qingqiu.build = function () {
  B0(); hmPave(76, 27, 86, 28, G.QK_SLATE); hmPut(86, 27, O.QK_LANTERN);
}; }
// 炎州：門前那排（y 26）鋪石板接到大路
{ const B0 = MAPS.yanzhou.build; MAPS.yanzhou.build = function () {
  B0(); hmPave(26, 26, 33, 26, G.YZU_FLAG);
}; }
// 甘淵：門前小巷兩排接到往箭場的路（x 51）；巷口一個木桶
{ const B0 = MAPS.ganyuan.build; MAPS.ganyuan.build = function () {
  B0(); hmPave(43, 50, 50, 51, G.GY2_SOIL); hmPut(43, 51, O.BARREL);
}; }
// 鎮南城：東牆南段（x 83–84、y 43–56）拆掉，外圍三面砌同樣兩排厚的赤牆；宅子門前（y 55–56）鋪青石板往西接回城裡；街尾一盞燈、一棵桂樹、一口井
{ const B0 = MAPS.zhennan.build; MAPS.zhennan.build = function () {
  B0();
  const [x0, y0, x1, y1] = ZN_HM_EXT;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const k = K(x, y), wall = (y <= y0 + 1 || y >= y1 - 1 || x >= x1 - 1) && !(x <= x0 + 1 && y > y0 + 1 && y < y1 - 1);
    OB[k] = wall ? O.WALL_T : 0; delete OVAR[k]; ROAD[k] = 0; GR[k] = G.ZN2_RED;
  }
  hmPave(x0, 55, x1 - 2, 56, G.ZN2_SLAB);
  hmPut(97, 55, O.LAMP); hmPut(97, 56, O.ZN2_GUI); hmPut(93, 56, O.WELL);
}; }

/* ---------- 說明頁「自己的家」：南山四處 ---------- */
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(), h = p.find(x => x && x[0] === '自己的家');
  if (h && typeof h[1] === 'string') h[1] += kv([['南山', '青丘（中宅，燈籠匠家東邊）：狐面屏風、青丘玉擺件。炎州（中宅，客店西邊）：火塘（取暖、照亮、能煮）、火浣布掛毯。甘淵（小屋，熬膠的家東邊）：弓架、日晷石（白天晴天看時辰）。鎮南城（大宅，東城牆南段推出去的那一塊）：藤榻（夜裡睡、白天坐）、銅鼓']]);
  return p;
}; }
