'use strict';
/* 第 38 批 8C 西山的宅子：渡陰關（中宅）、鎮西城（大宅）、溪口村（小屋）的宅地、牆與地的樣式、各兩樣當地家具與它們的畫。
 * 骨架在 home.js／home_furn.js（8A，介面見 docs/specs/batch38/api_8A.md）；鎮的外框推出去的那幾塊在 map_guandao.js DY_EXT、map_zhenxi.js ZX_EXT，溪口村門前的路在 map_xikou.js。
 * 物件編號 6880–6885（8C 這一段到 6899）。 */
Object.assign(O, { HM_DY_RACK: 6880, HM_DY_MAP: 6881, HM_ZX_CHAIR: 6882, HM_ZX_SHELF: 6883, HM_XK_DRY: 6884, HM_XK_JAR: 6885 });

/* ---------- 牆與地 ---------- */
Object.assign(HOME_STYLE, {
  rammed: { wall: { top: '#7a6448', top2: '#907858', top3: '#5a4834', face: '#a88c68', face2: '#86704e' }, floor: G.FLAG, yard: G.TAMP, band: 1 },   // 渡陰關：夯土牆、石板地
  qingzhuan: { wall: { top: '#4a5662', top2: '#5e6b78', top3: '#36404a', face: '#7a8896', face2: '#5e6c7a' }, floor: G.WOOD, yard: G.FLAG },   // 鎮西城：青磚牆、木地板，院子鋪石
  plank: { wall: { top: '#6e4a33', top2: '#8a6145', top3: '#553725', face: '#9a7048', face2: '#7a5434' }, floor: G.PATH, yard: G.PATH, plank: 1 }   // 溪口村：木板牆、泥地
});
// 牆面再加一層：夯土一層一層的色帶與夯痕；木板牆一條一條的直板與釘子（窗、從南邊看的那一面照原樣）
{ const dw = drawWall; drawWall = function (g, type, sx, sy, tx, ty, southWall, win) {
  const r = dw(g, type, sx, sy, tx, ty, southWall, win), st = type === O.WALL_S && !southWall && homeStyleAt(tx, ty);
  if (!st || !(st.band || st.plank)) return r;
  const W = st.wall, H = (i) => h2(tx, ty, 880 + i);
  if (st.band) {
    for (let i = 0; i < 4; i++) { const y = sy + i * 4, gap = H(10 + i) * 14 | 0; R(g, (i + ty) % 2 ? W.face : shade(W.face, 1.07), sx, y, 16, 4); R(g, W.face2, sx, y + 3, gap, 1); R(g, W.face2, sx + gap + 2, y + 3, 14 - gap, 1); }   // 一版一版夯上去，每版底下一道夯痕（斷斷續續）
    for (let i = 0; i < 7; i++) R(g, i % 3 ? shade(W.face2, .8) : shade(W.face, 1.15), sx + (H(i) * 15 | 0), sy + 1 + (H(20 + i) * 14 | 0), i % 2 + 1, 1);   // 土裡的碎石、草筋
  } else {
    R(g, W.face, sx, sy, 16, 16);
    for (let x = 0; x < 16; x += 4) { R(g, W.face2, sx + x, sy, 1, 16); R(g, shade(W.face, 1.08), sx + x + 1, sy, 1, 16); R(g, '#3d2a1e', sx + x + 2, sy + 2 + ((tx + x) % 3), 1, 1); }
    R(g, W.face2, sx, sy + 15, 16, 1);
  }
  return r;
}; }

/* ---------- 畫 ---------- */
function xsSprites() {
  const sh = (g, x, y, w) => { R(g, 'rgba(20,16,30,.2)', x + 1, y - 1, w - 2, 1); R(g, 'rgba(20,16,30,.26)', x, y, w, 2); };
  const WD = ['#3d2a3a', '#6e4a33', '#8a6145', '#a87a52', '#c99a68'], LQ = ['#1e1418', '#3a2224', '#562e2a', '#74403a', '#94584a'];   // 木頭、黑紅漆
  // 軍用兵器架（渡陰關）：兩根立柱、上下兩道橫木、底座，橫木上一排插槽，柱頭綁一條紅布（空架子：擺兵器 8B 做）。0 橫放（佔左右兩格）、1 直放（佔上下兩格）
  defObj(O.HM_DY_RACK, 32, 40, 2, 1, (g, v) => {
    if (!v) {
      sh(g, 1, 38, 30); R(g, OUT, 0, 33, 32, 6); R(g, WD[1], 1, 34, 30, 4); R(g, WD[2], 1, 34, 30, 1);   // 底座
      for (const x of [2, 27]) { R(g, OUT, x, 14, 4, 21); R(g, WD[2], x + 1, 15, 2, 20); R(g, WD[3], x + 1, 15, 1, 20); }
      for (const y of [18, 26]) { R(g, OUT, 4, y, 24, 3); R(g, WD[2], 5, y + 1, 22, 1); for (let x = 7; x < 26; x += 4) R(g, OUT, x, y, 2, 1); }   // 橫木與插槽
      R(g, '#c8402a', 3, 12, 3, 3); R(g, '#e0603a', 3, 12, 1, 1); R(g, '#a02a20', 5, 15, 1, 4);   // 紅布
      return;
    }
    sh(g, 1, 38, 14); R(g, OUT, 2, 8, 12, 31); R(g, WD[1], 3, 9, 10, 29); R(g, WD[2], 3, 9, 10, 1);
    for (const y of [12, 36]) { R(g, OUT, 0, y - 3, 16, 4); R(g, WD[2], 1, y - 2, 14, 2); R(g, WD[3], 1, y - 2, 14, 1); }
    for (let y = 14; y < 34; y += 4) { R(g, OUT, 5, y, 6, 2); R(g, WD[0], 6, y, 4, 1); }   // 一排插槽
    R(g, '#c8402a', 12, 6, 3, 3); R(g, '#a02a20', 13, 9, 1, 4);
  });
  OBJSPR[O.HM_DY_RACK].ox = 0;
  // 關防圖掛軸（渡陰關）：木架上垂一幅黃絹，畫著關牆、官道、河與往北的岔路
  defObj(O.HM_DY_MAP, 16, 30, 1, 1, (g) => {
    sh(g, 2, 28, 12); for (const x of [1, 13]) { R(g, OUT, x, 2, 3, 27); R(g, WD[2], x + 1, 3, 1, 25); } R(g, OUT, 0, 1, 16, 3); R(g, WD[3], 1, 2, 14, 1);
    R(g, OUT, 3, 4, 10, 20); R(g, '#e8d8a8', 4, 5, 8, 18); R(g, '#f4e8c0', 4, 5, 8, 1);
    R(g, '#6a5a44', 5, 7, 1, 14);   // 關牆
    R(g, '#a8803a', 6, 13, 6, 1); R(g, '#a8803a', 9, 7, 1, 6);   // 官道、往北的岔路
    R(g, '#5a8ab0', 10, 15, 1, 7); R(g, '#5a8ab0', 11, 14, 1, 2);   // 河
    R(g, '#c8402a', 5, 12, 2, 2);   // 關
    R(g, OUT, 3, 23, 10, 3); R(g, WD[1], 4, 24, 8, 1); R(g, '#d9b45a', 2, 24, 1, 1); R(g, '#d9b45a', 13, 24, 1, 1);   // 下軸
  });
  // 太師椅（鎮西城）：黑紅漆，高椅背上一塊雕花板，寬扶手
  defObj(O.HM_ZX_CHAIR, 16, 28, 1, 1, (g) => {
    sh(g, 1, 26, 14); R(g, OUT, 2, 1, 12, 14); R(g, LQ[2], 3, 2, 10, 12); R(g, LQ[4], 3, 2, 10, 1); R(g, LQ[1], 5, 4, 6, 8); R(g, '#c89a4a', 6, 6, 4, 1); R(g, '#c89a4a', 7, 7, 2, 3); R(g, '#c89a4a', 6, 10, 4, 1);   // 椅背、雕花
    R(g, OUT, 0, 12, 16, 5); R(g, LQ[3], 1, 13, 14, 3); R(g, LQ[4], 1, 13, 14, 1);   // 扶手
    R(g, OUT, 2, 16, 12, 4); R(g, LQ[2], 3, 16, 10, 3); R(g, '#7a2a2a', 4, 16, 8, 2);   // 椅面、墊子
    for (const x of [2, 12]) { R(g, OUT, x, 19, 2, 8); R(g, LQ[2], x, 19, 1, 7); } R(g, LQ[1], 4, 23, 8, 1);
  });
  // 博古架（鎮西城）：格子高低錯落的黑木架（空架子：擺東西 8B 做）。0 橫放、1 直放
  const BG = (g, x0, y0, w, h, cuts) => {
    R(g, OUT, x0, y0, w, h); R(g, LQ[2], x0 + 1, y0 + 1, w - 2, h - 2); R(g, LQ[4], x0 + 1, y0 + 1, w - 2, 1);
    for (const [x, y, ww, hh] of cuts) { R(g, LQ[0], x0 + x, y0 + y, ww, hh); R(g, LQ[1], x0 + x, y0 + y + hh - 1, ww, 1); }
  };
  defObj(O.HM_ZX_SHELF, 32, 44, 2, 1, (g, v) => {
    if (!v) { sh(g, 1, 42, 30); BG(g, 0, 12, 32, 31, [[2, 2, 12, 8], [16, 2, 6, 12], [24, 2, 6, 6], [2, 12, 6, 9], [10, 12, 4, 9], [24, 10, 6, 11], [16, 16, 6, 5], [2, 23, 14, 6], [18, 23, 12, 6]]); return; }
    sh(g, 1, 42, 14); BG(g, 0, 0, 16, 43, [[2, 2, 12, 6], [2, 10, 5, 9], [9, 10, 5, 5], [9, 17, 5, 8], [2, 21, 5, 7], [2, 30, 12, 5], [9, 27, 5, 1]]);
  });
  OBJSPR[O.HM_ZX_SHELF].ox = 0;
  // 晾藥竹架（溪口村）：竹竿搭的架子，三層圓竹匾攤著藥草
  defObj(O.HM_XK_DRY, 16, 28, 1, 1, (g) => {
    sh(g, 1, 26, 14); const BB = ['#6a7a3a', '#9aaa5a', '#c8c880'];
    for (const x of [1, 13]) { R(g, OUT, x, 2, 2, 25); R(g, BB[1], x, 3, 1, 23); for (let y = 6; y < 26; y += 6) R(g, BB[0], x, y, 2, 1); }   // 竹竿與竹節
    for (const y of [4, 11, 18]) { R(g, OUT, 0, y, 16, 4); R(g, '#b89a5a', 1, y + 1, 14, 2); R(g, '#d8c080', 2, y + 1, 12, 1); for (let x = 3; x < 13; x += 2) R(g, ['#5a8a3a', '#7aa84a', '#a87a4a'][(x + y) % 3], x, y + 1, 1, 1); }
  });
  // 溪石水缸（溪口村）：溪邊撿的圓石頭砌一圈，缸裡的水清得見底
  defObj(O.HM_XK_JAR, 16, 18, 1, 1, (g) => {
    sh(g, 1, 16, 14); const ST = ['#5e626c', '#7a7e88', '#969aa2', '#8a7e6a'];
    for (let y = 3; y < 16; y++) { const w = y < 5 ? 12 : y < 12 ? 14 : 14 - (y - 11) * 2, x0 = 8 - (w >> 1); R(g, OUT, x0 - 1, y, w + 2, 1);
      for (let x = x0; x < x0 + w; x++) { const c = h2(x >> 1, (y + (x >> 2)) >> 1, 885); R(g, (x + y) % 4 === 0 || y % 3 === 0 && c < .4 ? '#3e4048' : ST[c * 4 | 0], x, y, 1, 1); } }   // 一圈大小不一的圓石頭
    R(g, OUT, 2, 1, 12, 5); R(g, '#7a7e88', 3, 2, 10, 3); R(g, '#2e5a76', 4, 2, 8, 2); R(g, '#8ac0d8', 5, 2, 3, 1); R(g, '#c8a872', 9, 3, 1, 1);   // 缸口、清水、缸底一顆黃石
  });
}
{ const b0 = buildObjSprites; buildObjSprites = function () { b0(); xsSprites(); }; }

/* ---------- 當地家具 ---------- */
// 坐下歇著（太師椅）：撞第一下說明、再撞一下（或 F）才坐，走現成的 rest(1)（一小時，疲累 −10）
let XS_ASK = null;
function xsSit(x, y, k) {
  const a = XS_ASK; XS_ASK = null;
  if (!BUMP_F && !(a && a.k === k && a.t === S.t && a.x === P.x && a.y === P.y)) { XS_ASK = { k, t: S.t, x: P.x, y: P.y }; stopHold(); say([x, y], '再撞一下或按 F：坐下歇著・約 1 小時', { info: 1 }); return; }
  rest(1);
}
// 晾藥竹架：接現成的曬架（dry.js）。架子記在 S.dry.racks（own 'home'），位置就是擺著的那一格；自己家的不被叼、不引狼
const xsRack = (x, y) => { const D = dryS(); let r = D.racks.find(q => q.own === 'home' && q.m === mapId() && q.x === x && q.y === y); if (!r) D.racks.push(r = { m: mapId(), x, y, own: 'home', slots: [], news: [] }); return r; };
{ const p0 = dryPut; dryPut = function (id) { if (!S) return p0(id); const D = dryS(), all = D.racks; D.racks = all.filter(r => r.own !== 'home'); try { p0(id); } finally { D.racks = all; } }; }   // 圖上不另擺曬架物件（家具就是架子）
{ const n0 = dryNight; dryNight = function (r, t) { if (r.own !== 'home') n0(r, t); }; }
{ const t0 = homeTake; homeTake = function (sid, i) {   // 收起竹架：架上還掛著東西不收；收了把架子的記錄拿掉
  const s = HOME_BY[sid], f = homeRec(sid) && homeRec(sid).f[i]; if (!f || f[0] !== 'xk_dry') return t0(sid, i);
  const x = s.x + f[1], y = s.y + f[2], D = dryS(), r = D.racks.find(q => q.own === 'home' && q.m === s.map && q.x === x && q.y === y);
  if (r && r.slots.length) return '竹架上還掛著東西，先收下來才收得起來';
  const why = t0(sid, i); if (!why && r) D.racks.splice(D.racks.indexOf(r), 1); return why;
}; }
const XS_ROADS = '關防圖上畫著：出東門順官道走一小時，是灰窯原；石橋西頭往北的岔路，三小時到鎮西城的東口關；河谷往南有淺灘過得了河；西邊的關門早就封死了，老卒在旁邊批了一行小字：「關外無路，自記姓名。」';

homeFurn({ id: 'dy_rack', n: '軍用兵器架', o: O.HM_DY_RACK, size: [2, 1], rot: true, price: 120, comfort: 5, cat: 'show', local: true, show: 2, showKind: 'weapon', t: '關上換下來的兵器架，插得下兩件兵器' });
homeFurn({ id: 'dy_map', n: '關防圖掛軸', o: O.HM_DY_MAP, price: 80, comfort: 6, cat: 'decor', local: true, t: '老卒抄的關防圖，關外幾條路畫得清清楚楚',
  use() { log(XS_ROADS); }, hint() { return { how: '撞上去', act: '看關防圖', t: '', st: '關外幾條路', off: false }; } });
homeFurn({ id: 'zx_chair', n: '太師椅', o: O.HM_ZX_CHAIR, price: 140, comfort: 10, cat: 'seat', local: true, t: '黑漆太師椅，扶手寬，坐得穩',
  use: xsSit, hint() { return { how: '撞上去', act: '坐下歇著', t: '1 小時', st: '疲累 −10', off: false }; } });
homeFurn({ id: 'zx_shelf', n: '博古架', o: O.HM_ZX_SHELF, size: [2, 1], rot: true, price: 180, comfort: 8, cat: 'show', local: true, show: 3, showKind: 'any', t: '格子高低錯落的黑木架，擺得下三件' });
homeFurn({ id: 'xk_dry', n: '晾藥竹架', o: O.HM_XK_DRY, price: 60, comfort: 2, cat: 'craft', local: true, t: '竹匾一層一層：掛生肉、鮮魚曬乾（跟野外的曬架一樣），放在自己家沒東西來叼',
  use(x, y) { dryPanel(xsRack(x, y)); },
  hint(k, x, y) { const r = dryAt(mapId(), x, y); return { how: '撞上去', act: r ? dryLine(r) : '空的・掛魚肉', t: '', st: '自家的曬架', off: false }; } });
homeFurn({ id: 'xk_jar', n: '溪石水缸', o: O.HM_XK_JAR, price: 45, comfort: 4, cat: 'decor', local: true, t: '溪邊撿的圓石頭砌的水缸，水清得見底' });

/* ---------- 宅地 ---------- */
homeAdd({ id: 'dy', map: 'guandao', town: 'duyin', fac: 'dawn', place: '渡陰關', tier: 'mid', x: 36, y: 23, style: 'rammed', local: ['dy_rack', 'dy_map'] });   // 關市廣場東邊（DY_EXT）
homeAdd({ id: 'zx', map: 'zhenxi', town: 'zhenxi', fac: 'warlord', place: '鎮西城', tier: 'big', x: 1, y: 57, style: 'qingzhuan', local: ['zx_chair', 'zx_shelf'], fields: [[1, 9], [2, 9], [1, 10], [2, 10]] });   // 南城西牆外推出去那塊（ZX_EXT）
homeAdd({ id: 'xk', map: 'xikou', place: '溪口村', tier: 'small', x: 22, y: 30, sign: [26, 36], style: 'plank', local: ['xk_dry', 'xk_jar'] });   // 獵戶木屋西邊，門口接村路
