'use strict';
/* 第 38 批 8C 西山的宅子：渡陰關（中宅）、鎮西城（大宅）、鹽井村（鎮西北郊的小屋）的宅地、牆與地的樣式、各兩樣當地家具與它們的畫。
 * 骨架在 home.js／home_furn.js（8A，介面見 docs/specs/batch38/api_8A.md）；鎮的外框推出去的那幾塊在 map_guandao.js DY_EXT、map_zhenxi.js ZX_EXT，鹽井村門前接過去的夯土巷在 map_xibei.js。
 * 物件編號 6880–6885（8C 這一段到 6899）。 */
Object.assign(O, { HM_DY_RACK: 6880, HM_DY_MAP: 6881, HM_ZX_CHAIR: 6882, HM_ZX_SHELF: 6883, HM_YJ_DRY: 6884, HM_YJ_SALT: 6885 });

/* ---------- 牆與地 ---------- */
Object.assign(HOME_STYLE, {
  rammed: { wall: { top: '#7a6448', top2: '#907858', top3: '#5a4834', face: '#a88c68', face2: '#86704e' }, floor: G.FLAG, yard: G.TAMP, band: 1 },   // 渡陰關：夯土牆、石板地
  qingzhuan: { wall: { top: '#4a5662', top2: '#5e6b78', top3: '#36404a', face: '#7a8896', face2: '#5e6c7a' }, floor: G.WOOD, yard: G.FLAG },   // 鎮西城：青磚牆、木地板，院子鋪石
  yj_mud: { wall: XB_MUD, floor: G.TAMP, yard: G.TAMP, mud: 1 }   // 鹽井村：跟村裡的土屋一樣的土坯牆（art_xibei.js XB_MUD）、夯土地
});
// 牆面再加一層：夯土一層一層的色帶與夯痕；土坯牆的裂縫與草筋（照 art_xibei.js 的土屋；宅子的格子那邊不畫，這裡補）（窗、從南邊看的那一面照原樣）
{ const dw = drawWall; drawWall = function (g, type, sx, sy, tx, ty, southWall, win) {
  const r = dw(g, type, sx, sy, tx, ty, southWall, win), st = type === O.WALL_S && !southWall && homeStyleAt(tx, ty);
  if (!st || !(st.band || st.mud)) return r;
  const W = st.wall, H = (i) => h2(tx, ty, 880 + i);
  if (st.band) {
    for (let i = 0; i < 4; i++) { const y = sy + i * 4, gap = H(10 + i) * 14 | 0; R(g, (i + ty) % 2 ? W.face : shade(W.face, 1.07), sx, y, 16, 4); R(g, W.face2, sx, y + 3, gap, 1); R(g, W.face2, sx + gap + 2, y + 3, 14 - gap, 1); }   // 一版一版夯上去，每版底下一道夯痕（斷斷續續）
    for (let i = 0; i < 7; i++) R(g, i % 3 ? shade(W.face2, .8) : shade(W.face, 1.15), sx + (H(i) * 15 | 0), sy + 1 + (H(20 + i) * 14 | 0), i % 2 + 1, 1);   // 土裡的碎石、草筋
  } else {
    const M = (i) => h2(tx, ty, 671 + i);
    if (M(0) < .5) { const x = sx + 2 + (M(1) * 10 | 0); R(g, '#6a4e34', x, sy + 2, 1, 4); R(g, '#6a4e34', x + 1, sy + 5, 1, 4); }   // 裂縫
    for (let i = 0; i < 3; i++) if (M(2 + i) < .5) R(g, '#d8c08a', sx + (M(5 + i) * 14 | 0), sy + 2 + (M(8 + i) * 12 | 0), 2, 1);   // 草筋
  }
  return r;
}; }

/* ---------- 畫 ---------- */
function xsSprites() {
  const sh = (g, x, y, w) => { R(g, 'rgba(20,16,30,.2)', x + 1, y - 1, w - 2, 1); R(g, 'rgba(20,16,30,.26)', x, y, w, 2); };
  const WD = ['#3d2a3a', '#6e4a33', '#8a6145', '#a87a52', '#c99a68'], LQ = ['#1e1418', '#3a2224', '#562e2a', '#74403a', '#94584a'];   // 木頭、黑紅漆
  // 軍用兵器架（渡陰關）：兩根立柱、上下兩道橫木、底座，橫木上一排插槽，柱頭綁一條紅布（空架子：擺兵器 8B 做）。0 橫放（佔左右兩格）、1 直放（佔上下兩格）
  defObj(O.HM_DY_RACK, 32, 40, 2, 1, DDD.HM_DY_RACK);
  OBJSPR[O.HM_DY_RACK].ox = 0;
  // 關防圖掛軸（渡陰關）：木架上垂一幅黃絹，畫著關牆、官道、河與往北的岔路
  defObj(O.HM_DY_MAP, 16, 30, 1, 1, DDD.HM_DY_MAP);
  // 太師椅（鎮西城）：黑紅漆，高椅背上一塊雕花板，寬扶手
  defObj(O.HM_ZX_CHAIR, 16, 28, 1, 1, DDD.HM_ZX_CHAIR);
  // 博古架（鎮西城）：格子高低錯落的黑木架（空架子：擺東西 8B 做）。0 橫放、1 直放
  const BG = (g, x0, y0, w, h, cuts) => {
    R(g, OUT, x0, y0, w, h); R(g, LQ[2], x0 + 1, y0 + 1, w - 2, h - 2); R(g, LQ[4], x0 + 1, y0 + 1, w - 2, 1);
    for (const [x, y, ww, hh] of cuts) { R(g, LQ[0], x0 + x, y0 + y, ww, hh); R(g, LQ[1], x0 + x, y0 + y + hh - 1, ww, 1); }
  };
  defObj(O.HM_ZX_SHELF, 32, 44, 2, 1, DDD.HM_ZX_SHELF);
  OBJSPR[O.HM_ZX_SHELF].ox = 0;
  // 鹽晶擺件（鹽井村）：井底帶上來的一大塊鹽晶，方方的晶塊疊在一起，墊在一塊黑木座上
  defObj(O.HM_YJ_SALT, 16, 18, 1, 1, DDD.HM_YJ_SALT);
}
{ const b0 = buildObjSprites; buildObjSprites = function () { b0(); xsSprites(); }; }
hmAlias(O.HM_YJ_DRY, O.DRY_RACK, 0);   // 鹽風晾架：圖上由 drySync 換成曬架物件（看得到掛著的肉魚乾到哪），店裡與擺放時也畫成同一副架子

/* ---------- 當地家具 ---------- */
// 坐下歇著（太師椅）：撞第一下說明、再撞一下（或 F）才坐，走現成的 rest(1)（一小時，疲累 −10）
let XS_ASK = null;
function xsSit(x, y, k) {
  const a = XS_ASK; XS_ASK = null;
  if (!BUMP_F && !(a && a.k === k && a.t === S.t && a.x === P.x && a.y === P.y)) { XS_ASK = { k, t: S.t, x: P.x, y: P.y }; stopHold(); say([x, y], '再撞一下或按 F：坐下歇著・約 1 小時', { info: 1 }); return; }
  rest(1);
}
// 鹽風晾架：只寫 dry: 1，照 8B 的曬架（home_furn2.js：dry.js 的一座、own 'home'、沒野獸叼、掛著東西收不起來；圖上那格由 drySync 換成曬架物件，撞了開曬架面板）
const XS_ROADS = '關防圖上畫著：出東門順官道走一小時，是灰窯原；石橋西頭往北的岔路，三小時到鎮西城的東口關；河谷往南有淺灘過得了河；西邊的關門早就封死了，老卒在旁邊批了一行小字：「關外無路，自記姓名。」';

homeFurn({ id: 'dy_rack', n: '軍用兵器架', o: O.HM_DY_RACK, size: [2, 1], rot: true, price: 120, comfort: 5, cat: 'show', local: true, show: 2, showKind: 'weapon', t: '關上換下來的兵器架，插得下兩件兵器' });
homeFurn({ id: 'dy_map', n: '關防圖掛軸', o: O.HM_DY_MAP, price: 80, comfort: 6, cat: 'decor', local: true, t: '老卒抄的關防圖，關外幾條路畫得清清楚楚',
  use() { log(XS_ROADS); }, hint() { return { how: '撞上去', act: '看關防圖', t: '', st: '關外幾條路', off: false }; } });
homeFurn({ id: 'zx_chair', n: '太師椅', o: O.HM_ZX_CHAIR, price: 140, comfort: 10, cat: 'seat', local: true, t: '黑漆太師椅，扶手寬，坐得穩',
  use: xsSit, hint() { return { how: '撞上去', act: '坐下歇著', t: '1 小時', st: '疲累 −10', off: false }; } });
homeFurn({ id: 'zx_shelf', n: '博古架', o: O.HM_ZX_SHELF, size: [2, 1], rot: true, price: 180, comfort: 8, cat: 'show', local: true, show: 3, showKind: 'any', t: '格子高低錯落的黑木架，擺得下三件' });
homeFurn({ id: 'yj_dry', n: '鹽風晾架', o: O.HM_YJ_DRY, price: 60, comfort: 2, cat: 'craft', dry: 1, local: true, t: '井邊鹹風吹著的晾架：掛生肉、鮮魚曬乾（跟野外的曬架一樣），放在自己家沒東西來叼' });
homeFurn({ id: 'yj_salt', n: '鹽晶擺件', o: O.HM_YJ_SALT, price: 45, comfort: 4, cat: 'decor', local: true, t: '九丈深的井底帶上來的一大塊鹽晶，墊在黑木座上，屋裡亮了一角' });

/* ---------- 宅地 ---------- */
homeAdd({ id: 'dy', map: 'guandao', town: 'duyin', fac: 'dawn', place: '渡陰關', tier: 'mid', x: 36, y: 23, style: 'rammed', local: ['dy_rack', 'dy_map'] });   // 關市廣場東邊（DY_EXT）
homeAdd({ id: 'zx', map: 'zhenxi', town: 'zhenxi', fac: 'warlord', place: '鎮西城', tier: 'big', x: 1, y: 57, style: 'qingzhuan', local: ['zx_chair', 'zx_shelf'], fields: [[1, 9], [2, 9], [1, 10], [2, 10]] });   // 南城西牆外推出去那塊（ZX_EXT）
homeAdd({ id: 'yj', map: 'xibei', town: 'zhenxi', fac: 'warlord', place: '鹽井村', tier: 'small', x: 8, y: 38, style: 'yj_mud', local: ['yj_dry', 'yj_salt'] });   // 鹽戶那排土屋（S2）的西邊；門口朝南，接 S2、S3 中間那條夯土巷到井邊（map_xibei.js）；村子的好感算鎮西城（season3.js S3_VTOWN）
