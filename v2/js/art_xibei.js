'use strict';
/* V2-IC 鎮西北郊的畫：地（乾裂的田、兩道土坡、灰白的滷水池、長苔的泥塘；路、荒地、夯土照 art_road.js roadGround）、
 * 物件（枯柳、石磨、村攤、鹽井的井架與轆轤、熬鹽的大鍋、粗鹽堆、瞭望台、破旗、塌掉的營柵、鏽兵器架、半埋的軍旗、枯井、營碑、遺骸、
 * 封死的關門、枯苗、農具、兩軍的旗、柴堆），土屋的牆（WALL_S 在這張圖換成土坯色），畫面特效（鍋上的白汽、瞭望台上的人影）。
 * 畫法照 art.js（俯視、16×16、左上受光、不畫屋頂）。物件編號 650–679；地 66、67。 */
Object.assign(G, { XBCRACK: 66, XBSLOPE: 67 });
Object.assign(O, { XB_WILLOW: 650, XB_MILL: 651, XB_STALL: 652, XB_WELLFRAME: 653, XB_PAN: 654, XB_SALT: 655, XB_LOOKOUT: 656, XB_RAGFLAG: 657,
  XB_PALISADE: 658, XB_RACK: 659, XB_FLAG: 660, XB_DRYWELL: 661, XB_STELE: 662, XB_REMAINS: 663, XB_GATE: 664, XB_DRYCROP: 665, XB_TOOLS: 666,
  XB_ARMYFLAG: 667, XB_WOODPILE: 668 });
(function () {
  const d = (id, n, b, t, mini) => { ODEF[id] = { n, b: !!b, s: false, l: 0, t: t || '' }; if (mini) ODEF[id].mini = mini; };
  d(O.XB_WILLOW, '枯柳', 1, '柳樹早死了，枝子全禿，垂下來像一把插在地上的掃帚。');
  d(O.XB_MILL, '石磨', 1, '石磨的槽裡還剩一點磨碎的粟殼。推磨的木杆磨得發亮。');
  d(O.XB_STALL, '村攤', 1, '', '#b08a5a');
  d(O.XB_WELLFRAME, '鹽井', 1, '', '#8a6a44');
  d(O.XB_PAN, '熬鹽的大鍋', 1, '', '#5a5a62');
  d(O.XB_SALT, '粗鹽堆', 1, '堆成小山的粗鹽，灰白色，摸一把手上全是鹹味。', '#e8e4d8');
  d(O.XB_LOOKOUT, '瞭望台', 1, '', '#6a4a30');
  d(O.XB_RAGFLAG, '破旗', 1, '一面黑底的破旗，上頭畫著一隻長翅膀的老虎——窮奇寨的記號。', '#3a2a2a');
  d(O.XB_PALISADE, '塌掉的營柵', 1, '削尖的木樁一根根倒在地上，還立著的也爛了一半。', '#5a4430');
  d(O.XB_RACK, '鏽兵器架', 1, '架上的長槍、腰刀全鏽成了一個顏色，碰一下就掉渣。', '#8a5a3a');
  d(O.XB_FLAG, '半埋的軍旗', 1, '旗桿斜插在土裡，旗面一半埋在沙下，露出來的那半截褪成了灰紅色。', '#8a4a3a');
  d(O.XB_DRYWELL, '枯井', 1, '井口的石圈裂了，往下看是乾的，扔顆石子下去，半天才聽到一聲悶響。', '#6a6a70');
  d(O.XB_STELE, '營碑', 1, '', '#c8c0b0');
  d(O.XB_REMAINS, '披甲的遺骸', 1, '', '#d8d0b8');
  d(O.XB_GATE, '封死的關門', 1, '', '#2a1c14');
  d(O.XB_DRYCROP, '枯苗', 0, '粟苗沒長到膝蓋就枯了，一碰就斷。');
  d(O.XB_TOOLS, '農具', 1, '鋤頭、耙子靠著牆，刃口上沾著乾土。');
  d(O.XB_ARMYFLAG, '軍旗', 1, '', '#d8d8d0');
  d(O.XB_WOODPILE, '柴堆', 1, '劈好的柴碼得整整齊齊，熬鹽一天要燒掉一大垛。', '#7a5a3a');
})();
// 小地圖的地色（render.js GC）
GC[G.XBCRACK] = '#8a6a48'; GC[G.XBSLOPE] = '#9e8058';

/* ---------- 形狀（地圖生成與畫地共用） ---------- */
const XB_HILLS = [[45, 19, 10, 8.5], [66, 19, 10.5, 8.5]];   // 北坡劫道口的兩道土坡：中心、半寬、半高（格）
function xbHill(X, Y) { let h = -1; for (const [cx, cy, rx, ry] of XB_HILLS) h = Math.max(h, 1 - ((X - cx) / rx) ** 2 - ((Y - cy) / ry) ** 2); return h + (vnoise(X / 3, Y / 3, 661) - .5) * .25; }
const xbRoadX = (y) => 56 + Math.round(Math.sin(y / 8));   // 土路中線（三格寬）
const XB_BRINE = [32, 33, 37, 36];   // 滷水池 x0, y0, x1, y1

/* ---------- 地：路、荒地、夯土照官道；田、土坡、水自己畫 ---------- */
const XBC = { crack: ['#8a6a48', '#96764f', '#7e6040', '#a08058'], crackLine: '#4e3a28', ridge: '#6e5438',
  slope: ['#6a5238', '#7e6444', '#94784e', '#a88a5c', '#b89a68'], brine: ['#8aa4a0', '#9ab2ac', '#7a9490'], pond: ['#3a4630', '#46523a', '#526044'] };
function xbGround(g) {
  roadGround(g);
  const W = MW * 16, H = MH * 16, img = g.getImageData(0, 0, W, H), dd = img.data, cache = {};
  const col = (h) => cache[h] || (cache[h] = rgb(h));
  const put = (o, c, k) => { dd[o] = c[0] * k; dd[o + 1] = c[1] * k; dd[o + 2] = c[2] * k; dd[o + 3] = 255; };
  const winter = SEASON === 3;
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const tx = px >> 4, ty = py >> 4, t = GR[K(tx, ty)];
    if (t !== G.XBCRACK && t !== G.XBSLOPE && t !== G.WATER) continue;
    const o = (py * W + px) * 4, X = px / 16, Y = py / 16, n = vnoise(X / 1.4, Y / 1.4, 662) * .6 + h2(px, py, 663) * .4;
    if (t === G.WATER) {
      const brine = tx >= XB_BRINE[0] && tx <= XB_BRINE[2] && ty >= XB_BRINE[1] && ty <= XB_BRINE[3];
      const edge = Math.min(px - XB_BRINE[0] * 16, (XB_BRINE[2] + 1) * 16 - 1 - px, py - XB_BRINE[1] * 16, (XB_BRINE[3] + 1) * 16 - 1 - py);
      if (brine) {
        if (edge < 2) { put(o, col(edge < 1 ? '#5a5048' : '#7a6e60'), 1); continue; }   // 池邊的木框
        if (edge < 5 && h2(px >> 1, py >> 1, 664) > .35) { put(o, col(h2(px, py, 665) > .5 ? '#f0ece0' : '#dcd8cc'), 1); continue; }   // 結在池邊的鹽霜
        const c = XBC.brine[n < .4 ? 2 : n < .75 ? 0 : 1]; put(o, col(vnoise(X * 2, Y * 6, 666) > .78 ? '#c8d8d4' : c), 1); continue;
      }
      const c = XBC.pond[n < .45 ? 0 : n < .8 ? 1 : 2]; put(o, col(vnoise(X * 1.5, Y * 1.5, 667) > .7 ? '#5e6a3e' : c), 1); continue;   // 泥塘：浮著一層綠苔
    }
    if (t === G.XBCRACK) {   // 乾裂的田：一壟一壟、裂成多邊形的泥塊
      let c = XBC.crack[n < .3 ? 2 : n < .6 ? 0 : n < .85 ? 1 : 3];
      if ((py % 8) < 2) c = shade(c, .86);   // 壟溝
      const cs = 19, gx = Math.floor(px / cs), gy = Math.floor(py / cs); let d1 = 1e9, d2 = 1e9, ax = 0, ay = 0, bx = 0, by = 0;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const cx = gx + i, cy = gy + j, fx = (cx + .15 + h2(cx, cy, 668) * .7) * cs - px, fy = (cy + .15 + h2(cx, cy, 669) * .7) * cs - py, dq = fx * fx + fy * fy; if (dq < d1) { d2 = d1; bx = ax; by = ay; d1 = dq; ax = fx; ay = fy; } else if (dq < d2) { d2 = dq; bx = fx; by = fy; } }
      const gap = (d2 - d1) / (2 * Math.hypot(bx - ax, by - ay) || 1);
      if (gap < .8 && vnoise(X * 2, Y * 2, 676) > .25) c = XBC.crackLine; else if (gap < 1.8) c = shade(c, 1.08);
      if (winter && n > .78) c = '#d8dce0';
      put(o, col(c), 1); continue;
    }
    // 土坡：越高越亮，左上受光；坡腳一圈暗
    const h = xbHill(X, Y), lit = (xbHill(X - .4, Y - .4) - xbHill(X + .4, Y + .4)) * 3;
    let i = clamp(Math.round(h * 3 + 1 + lit + (n - .5)), 0, 4);
    let c = XBC.slope[i];
    if (h < .12) c = shade(c, .85);
    if (((h * 9) % 1) < .06) c = shade(c, .82);   // 等高的土紋
    if (h2(px >> 1, py >> 1, 670) > .985) c = '#c8b48a';
    if (winter && n > .82) c = '#d8dce0';
    put(o, col(c), 1);
  }
  g.putImageData(img, 0, 0);
}

/* ---------- 土屋的牆：WALL_S 在這張圖換成土坯色，牆面帶裂縫與草筋 ---------- */
const XB_MUD = { top: '#7e5e40', top2: '#9a7854', top3: '#5e4430', face: '#b0906a', face2: '#94744f' };
{
  const dw = drawWall;
  drawWall = function (g, type, sx, sy, tx, ty, southWall, win) {
    if (CUR_MAP !== 'xibei' || (type !== O.WALL_S && type !== O.WIN_S)) return dw(g, type, sx, sy, tx, ty, southWall, win);
    const P0 = WALLPAL[O.WALL_S]; WALLPAL[O.WALL_S] = XB_MUD;
    try { dw(g, type, sx, sy, tx, ty, southWall, win); } finally { WALLPAL[O.WALL_S] = P0; }
    if (southWall) return;
    const H = (i) => h2(tx, ty, 671 + i);
    if (H(0) < .5) { const x = sx + 2 + (H(1) * 10 | 0); R(g, '#6a4e34', x, sy + 2, 1, 4); R(g, '#6a4e34', x + 1, sy + 5, 1, 4); }   // 裂縫
    for (let i = 0; i < 3; i++) if (H(2 + i) < .5) R(g, '#d8c08a', sx + (H(5 + i) * 14 | 0), sy + 2 + (H(8 + i) * 12 | 0), 2, 1);   // 草筋
  };
}

/* ---------- 物件 ---------- */
function buildXibeiSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(20,16,30,.2)', x + 1, y, w - 2, 1); R(g, 'rgba(20,16,30,.26)', x, y + 1, w, 1); };
  const wood = ['#4a3322', '#6e4a33', '#8a6145', '#a87a54'], stone = ['#5c5e68', '#7a7c86', '#9a9ca6', '#b8bac2'], rust = ['#5a3424', '#7a4a2e', '#9a5e36', '#b8784a'];
  // 枯柳：粗短歪扭的樹幹，頂上一叢禿枝，細枝垂到半腰
  defObj(O.XB_WILLOW, 28, 42, 2, 2, (g, v, f) => {
    R(g, 'rgba(20,16,30,.25)', 6, 39, 16, 3);
    const bark = ['#3e3024', '#5a4636', '#76604a'];
    for (let y = 18; y < 41; y++) { const w = 3 + (y > 34 ? (y - 34) >> 1 : 0), x = 12 + Math.round(Math.sin(y / 6 + v) * 1.5); R(g, OUT, x - w - 1, y, w * 2 + 3, 1); R(g, bark[1], x - w, y, w * 2 + 1, 1); R(g, bark[2], x - w, y, 2, 1); R(g, bark[0], x + w - 1, y, 1, 1); }
    R(g, bark[0], 11, 26, 2, 3);   // 樹洞
    // 樹冠的禿枝：從頂上往四邊散
    for (let i = 0; i < 9; i++) { const a = -Math.PI + i * Math.PI / 8 + (v ? .15 : 0), L = 7 + (i % 3) * 2; for (let s = 0; s < L; s++) { const x = Math.round(13 + Math.cos(a) * s * 1.1), y = Math.round(18 + Math.sin(a) * s * .8); R(g, OUT, x, y, 2, 2); R(g, bark[1], x, y, 1, 1); } }
    // 垂下來的細枝（風吹時擺一下）
    for (let i = 0; i < 11; i++) { const x0 = 2 + i * 2 + (h2(i, v, 672) * 2 | 0), y0 = 10 + (h2(i, v, 673) * 6 | 0), L = 8 + (h2(i, v, 674) * 12 | 0); for (let s = 0; s < L; s++) R(g, s % 3 ? '#5a4a38' : '#6e5c48', x0 + (f && s > L / 2 ? 1 : 0), y0 + s, 1, 1); }
  });
  // 石磨：兩片圓石疊著，上面插一根推杆
  defObj(O.XB_MILL, 16, 18, 1, 1, (g) => {
    shadow(g, 1, 16, 14);
    for (let y = 6; y < 16; y++) { const w = Math.round(Math.sqrt(Math.max(0, 1 - ((y - 11) / 5.5) ** 2)) * 7); R(g, OUT, 8 - w - 1, y, w * 2 + 2, 1); R(g, y < 11 ? stone[2] : stone[1], 8 - w, y, w * 2, 1); }
    R(g, stone[0], 2, 11, 12, 1); R(g, stone[3], 5, 7, 4, 1); R(g, OUT, 7, 8, 2, 2);   // 兩片之間的縫、磨眼
    R(g, OUT, 10, 1, 3, 9); R(g, wood[2], 11, 2, 1, 7); R(g, '#c8a868', 3, 13, 2, 1); R(g, '#c8a868', 12, 14, 2, 1);   // 推杆、灑出來的粟殼
  });
  // 村攤（寬兩格）：木架子一張；v0 雜糧（麻袋、竹筐、串起來的乾菜），v1 粗鹽（竹筐裡的鹽、一把秤）
  defObj(O.XB_STALL, 32, 28, 2, 1, (g, v) => {
    shadow(g, 1, 26, 30);
    for (const x of [2, 28]) { R(g, OUT, x, 4, 3, 22); R(g, wood[1], x + 1, 5, 1, 20); }
    R(g, OUT, 0, 2, 32, 4); R(g, v ? '#8a8478' : '#9a6a3a', 1, 3, 30, 2);   // 遮陽的棚布
    R(g, OUT, 1, 14, 30, 8); R(g, wood[2], 2, 15, 28, 5); R(g, wood[3], 2, 15, 28, 1); R(g, wood[0], 2, 20, 28, 1);
    for (const x of [4, 26]) { R(g, OUT, x, 21, 2, 6); R(g, wood[1], x, 21, 1, 5); }
    if (!v) {
      R(g, OUT, 3, 8, 8, 8); R(g, '#c8b48a', 4, 9, 6, 6); R(g, '#e0cea4', 4, 9, 6, 1); R(g, '#d8b84a', 5, 8, 4, 1);   // 粟
      R(g, OUT, 12, 10, 8, 6); R(g, '#a8844e', 13, 11, 6, 4); R(g, '#7a5a34', 13, 13, 6, 1); R(g, '#6a7a3a', 14, 10, 4, 1);   // 竹筐裡的乾菜
      R(g, OUT, 21, 9, 7, 7); R(g, '#b89a6a', 22, 10, 5, 5); R(g, '#8a6a3a', 22, 10, 5, 1);   // 豆
      for (let x = 6; x < 27; x += 3) { R(g, '#5a6a32', x, 6, 2, 3); R(g, '#7a6a3a', x + 1, 7, 1, 2); }   // 掛著的乾菜串
    } else {
      for (const x of [3, 12]) { R(g, OUT, x, 9, 8, 7); R(g, '#a8844e', x + 1, 12, 6, 3); R(g, '#e8e4d8', x + 1, 10, 6, 3); R(g, '#f8f6ee', x + 2, 9, 3, 1); }
      R(g, OUT, 22, 6, 1, 10); R(g, wood[2], 20, 6, 8, 1); R(g, OUT, 19, 9, 3, 3); R(g, '#9a9ca6', 20, 10, 1, 1); R(g, '#3a3a3a', 26, 7, 2, 3);   // 秤
    }
  });
  // 鹽井（寬兩格）：石砌的井口，上面一座木頭井架，架上一具轆轤，繩子垂進井裡；兩格動畫：轆轤轉
  defObj(O.XB_WELLFRAME, 32, 44, 1, 2, (g, v, f) => {
    shadow(g, 2, 41, 28);
    for (let y = 28; y < 42; y++) { const w = Math.round(Math.sqrt(Math.max(0, 1 - ((y - 35) / 7) ** 2)) * 11); R(g, OUT, 16 - w - 1, y, w * 2 + 2, 1); R(g, y < 34 ? stone[2] : stone[1], 16 - w, y, w * 2, 1); }
    for (let y = 31; y < 38; y++) { const w = Math.round(Math.sqrt(Math.max(0, 1 - ((y - 34.5) / 3.6) ** 2)) * 7); R(g, '#1a1e22', 16 - w, y, w * 2, 1); }   // 井口
    R(g, 'rgba(150,180,170,.35)', 12, 36, 8, 1);
    for (const x of [3, 27]) { R(g, OUT, x, 6, 3, 30); R(g, wood[1], x + 1, 7, 1, 28); R(g, wood[3], x + 1, 7, 1, 2); }   // 兩根柱
    R(g, OUT, 2, 4, 28, 3); R(g, wood[2], 3, 5, 26, 1);   // 橫樑
    R(g, OUT, 8, 10, 16, 7); R(g, wood[2], 9, 11, 14, 5); R(g, wood[3], 9, 11, 14, 1);   // 轆轤（捲著繩子的木軸）
    for (let x = 10; x < 23; x += 2) R(g, '#c8b48a', x + f, 12, 1, 3);
    R(g, OUT, 23, 12, 6, 2); R(g, wood[1], 24, 12, 4, 1); R(g, OUT, f ? 27 : 28, f ? 8 : 14, 2, 5); R(g, wood[2], f ? 27 : 28, f ? 9 : 15, 1, 3);   // 搖把
    R(g, '#c8b48a', 15, 16, 1, 16); R(g, OUT, 13, 27 - f * 3, 5, 4); R(g, wood[1], 14, 28 - f * 3, 3, 2);   // 繩、滷水桶
  });
  // 熬鹽的大鍋：泥砌的灶，上頭一口大鐵鍋，鍋裡白濁的滷水；灶口的火（兩格閃）
  defObj(O.XB_PAN, 16, 18, 1, 2, (g, v, f) => {
    shadow(g, 0, 16, 16);
    R(g, OUT, 0, 7, 16, 10); R(g, '#8a6a4a', 1, 8, 14, 8); R(g, '#a07a54', 1, 8, 14, 1); R(g, '#6a4e34', 1, 14, 14, 2);   // 灶
    R(g, OUT, 5, 11, 6, 5); R(g, f ? '#e8672e' : '#d8542a', 6, 12, 4, 4); R(g, '#f6b23c', 7, 13 + f, 2, 2);   // 灶口
    for (let y = 1; y < 9; y++) { const w = Math.round(Math.sqrt(Math.max(0, 1 - ((y - 5) / 4.2) ** 2)) * 8); R(g, OUT, 8 - w - 1, y, w * 2 + 2, 1); R(g, '#3a3a40', 8 - w, y, w * 2, 1); }
    for (let y = 3; y < 8; y++) { const w = Math.round(Math.sqrt(Math.max(0, 1 - ((y - 5) / 2.6) ** 2)) * 6); R(g, y < 5 ? '#dcd8cc' : '#c4c8c0', 8 - w, y, w * 2, 1); }   // 滷水
    R(g, '#f4f2ea', 5, 4, 3, 1); R(g, '#6a6a72', 2, 2, 3, 1);
  });
  // 粗鹽堆：灰白的小山；v1 矮一點，插一把木鍬
  defObj(O.XB_SALT, 16, 20, 2, 1, (g, v) => {
    shadow(g, 0, 18, 16);
    const top = v ? 8 : 3;
    for (let y = top; y < 19; y++) { const w = Math.round(Math.min(8, (y - top + 1) * (v ? .8 : .6) + 1)); R(g, OUT, 8 - w - 1, y, w * 2 + 2, 1); R(g, '#d8d4c8', 8 - w, y, w * 2, 1); R(g, '#f2efe6', 8 - w, y, Math.max(1, w - 1), 1); R(g, '#b8b4a8', 8 + w - 2, y, 2, 1); }
    for (let i = 0; i < 6; i++) R(g, '#a8a498', 4 + (h2(i, v, 675) * 8 | 0), top + 4 + (h2(i, v, 676) * 10 | 0), 1, 1);
    if (v) { R(g, OUT, 12, 2, 2, 10); R(g, wood[2], 12, 3, 1, 8); R(g, OUT, 10, 10, 5, 3); R(g, wood[3], 11, 11, 3, 1); }
  });
  // 瞭望台（寬兩格）：四根木柱撐起一塊平台，台邊一圈插著樹枝的欄；台上的人影在 xbFx 畫
  defObj(O.XB_LOOKOUT, 32, 40, 1, 1, (g) => {
    shadow(g, 2, 37, 28);
    for (const x of [3, 26]) { R(g, OUT, x, 14, 4, 25); R(g, wood[1], x + 1, 15, 2, 23); R(g, wood[3], x + 1, 15, 1, 23); }
    for (let i = 0; i < 4; i++) { R(g, wood[0], 6 + i * 5, 20 + i * 4, 4, 1); R(g, wood[0], 22 - i * 5, 20 + i * 4, 4, 1); }   // 斜撐
    R(g, OUT, 0, 9, 32, 7); R(g, wood[2], 1, 10, 30, 5); for (let x = 2; x < 31; x += 4) R(g, wood[1], x, 10, 1, 5); R(g, wood[3], 1, 10, 30, 1);   // 台面
    for (let x = 1; x < 31; x += 3) { R(g, OUT, x, 3 + (x % 2), 2, 8); R(g, '#5a5a3a', x, 4 + (x % 2), 1, 6); }   // 插著樹枝的欄
    R(g, OUT, 6, 30, 6, 9); for (let y = 31; y < 39; y += 2) R(g, wood[2], 7, y, 4, 1);   // 梯子
  });
  // 破旗：黑底，畫著一隻長翅膀的老虎；旗面撕成一條一條
  defObj(O.XB_RAGFLAG, 16, 38, 1, 2, (g, v, f) => {
    shadow(g, 4, 36, 6);
    R(g, OUT, 4, 2, 3, 35); R(g, wood[1], 5, 3, 1, 33);
    for (let y = 4; y < 16; y++) { const L = y > 11 ? 5 + ((y * 7) % 5) : 10, sw = Math.round(Math.sin(y / 3 + f * 2) * .8); R(g, OUT, 7 + sw, y, L + 1, 1); R(g, '#2a2224', 7 + sw, y, L, 1); }
    R(g, '#a83a2a', 10, 7, 4, 2); R(g, '#a83a2a', 9, 6, 2, 1); R(g, '#a83a2a', 13, 5, 3, 2);   // 紅的翅膀與虎頭
  });
  // 塌掉的營柵：v0 還立著幾根尖木樁、v1 歪了、v2 倒在地上
  defObj(O.XB_PALISADE, 16, 28, 3, 1, (g, v) => {
    shadow(g, 0, 26, 16);
    if (v === 2) { for (let i = 0; i < 3; i++) { const y = 18 + i * 3; R(g, OUT, 0, y, 16, 3); R(g, wood[i % 2 ? 1 : 2], 1, y + 1, 13, 1); R(g, '#8a7a5a', 14, y + 1, 2, 1); } return; }
    for (let i = 0; i < 4; i++) {
      if (h2(i, v, 677) < .3) continue;
      const x = 1 + i * 4, top = 4 + (h2(i, v, 678) * 8 | 0), lean = v ? 3 : 0;
      for (let y = top; y < 27; y++) { const dx = Math.round((27 - y) / 23 * lean); R(g, OUT, x + dx - 1, y, 4, 1); R(g, wood[1], x + dx, y, 2, 1); R(g, wood[3], x + dx, y, 1, 1); }
      R(g, '#3a2a1a', x + Math.round((27 - top) / 23 * lean), top - 1, 2, 2);   // 削尖的頂
    }
    R(g, OUT, 0, 14, 16, 2); R(g, wood[0], 0, 14, 16, 1);   // 綁樁的橫木
  });
  // 鏽兵器架：木架上三把鏽成一個顏色的長槍、一把腰刀
  defObj(O.XB_RACK, 16, 28, 1, 1, (g) => {
    shadow(g, 1, 26, 14);
    for (const x of [1, 13]) { R(g, OUT, x, 8, 3, 19); R(g, wood[1], x + 1, 9, 1, 17); }
    R(g, OUT, 0, 10, 16, 3); R(g, wood[2], 1, 11, 14, 1); R(g, OUT, 0, 20, 16, 3); R(g, wood[2], 1, 21, 14, 1);
    for (const x of [4, 7, 10]) { R(g, OUT, x, 1, 2, 25); R(g, rust[1], x, 3, 1, 22); R(g, OUT, x - 1, 0, 4, 4); R(g, rust[2], x, 1, 2, 2); R(g, rust[3], x, 1, 1, 1); }
    R(g, rust[0], 5, 15, 1, 3); R(g, rust[3], 8, 8, 1, 2);
  });
  // 半埋的軍旗：斜插在土裡，旗面一半埋著；v1 只剩一截旗桿和一角布
  defObj(O.XB_FLAG, 16, 30, 2, 1, (g, v) => {
    R(g, 'rgba(20,16,30,.25)', 1, 27, 14, 2);
    if (v) { R(g, OUT, 6, 14, 3, 15); R(g, wood[1], 7, 15, 1, 13); R(g, OUT, 2, 24, 10, 5); R(g, '#8a4a3a', 3, 25, 8, 3); R(g, '#b8a080', 3, 27, 8, 1); return; }
    for (let y = 2; y < 28; y++) { const x = 3 + Math.round((28 - y) / 26 * 8); R(g, OUT, x - 1, y, 3, 1); R(g, wood[2], x, y, 1, 1); }
    for (let y = 4; y < 22; y++) { const x = 4 + Math.round((28 - y) / 26 * 8), L = Math.min(9, 3 + (y - 4)); R(g, OUT, x - L, y, L + 1, 1); R(g, y < 12 ? '#9a5040' : '#7a4434', x - L + 1, y, L - 1, 1); }
    R(g, '#c8a070', 4, 12, 3, 3);   // 半個「征」
    R(g, '#b89a6a', 0, 22, 16, 6); R(g, '#a88a5a', 1, 23, 14, 1);   // 蓋上來的沙
  });
  // 枯井：裂開的石圈，井口黑的，兩根斷掉的轆轤柱
  defObj(O.XB_DRYWELL, 16, 22, 1, 1, (g) => {
    shadow(g, 0, 20, 16);
    for (let y = 8; y < 21; y++) { const w = Math.round(Math.sqrt(Math.max(0, 1 - ((y - 14.5) / 6.5) ** 2)) * 8); R(g, OUT, 8 - w - 1, y, w * 2 + 2, 1); R(g, y < 14 ? stone[2] : stone[1], 8 - w, y, w * 2, 1); }
    for (let y = 11; y < 17; y++) { const w = Math.round(Math.sqrt(Math.max(0, 1 - ((y - 13.5) / 3.2) ** 2)) * 5); R(g, '#0e0c10', 8 - w, y, w * 2, 1); }
    R(g, OUT, 12, 14, 1, 6); R(g, '#3a3640', 13, 15, 1, 4);   // 裂縫
    for (const x of [0, 14]) { R(g, OUT, x, 2, 2, 10); R(g, wood[1], x, 3, 1, 8); }
  });
  // 營碑：風化的青石碑，刻著幾行字，碑頂缺了一角
  defObj(O.XB_STELE, 16, 28, 1, 1, (g) => {
    shadow(g, 1, 26, 14);
    R(g, OUT, 2, 4, 12, 22); R(g, '#8a8a84', 3, 5, 10, 20); R(g, '#a8a8a0', 3, 5, 2, 20); R(g, '#6a6a64', 12, 5, 1, 20);
    R(g, OUT, 3, 2, 7, 3); R(g, '#8a8a84', 4, 3, 5, 2);   // 缺角
    for (let x = 5; x < 12; x += 3) for (let y = 8; y < 22; y += 2) if (h2(x, y, 679) > .25) R(g, '#4a4a46', x, y, 2, 1);
    R(g, '#5f7a4a', 2, 22, 4, 3); R(g, '#4a463e', 1, 24, 14, 2);
  });
  // 封死的關門：三格一組（v0 左、v1 中、v2 右）；門洞裡兩扇大門，橫釘著木板與鐵條
  defObj(O.XB_GATE, 16, 40, 3, 1, (g, v) => {
    const T = WALLPAL[O.WALL_T];
    R(g, T.top, 0, 0, 16, 14); R(g, T.top2, 0, 0, 16, 2); R(g, T.top3, 0, 12, 16, 2);
    for (let x = (v === 1 ? 0 : v ? 0 : 4); x < 16; x += 8) { R(g, T.top3, x, 0, 4, 4); }   // 門樓的垛口
    R(g, T.face, 0, 14, 16, 26);
    if (v !== 1) { const x = v ? 0 : 10; R(g, T.face2, x, 14, 6, 26); for (let y = 18; y < 40; y += 5) R(g, T.top3, x, y, 6, 1); }
    const x0 = v === 0 ? 10 : 0, x1 = v === 2 ? 6 : 16;
    R(g, '#1c140e', x0, 18, x1 - x0, 22);
    R(g, '#5a3a24', x0 + (v ? 0 : 1), 20, x1 - x0 - (v === 1 ? 0 : 1), 20);
    for (let x = x0 + 2; x < x1; x += 4) R(g, '#4a2e1c', x, 20, 1, 20);
    for (const y of [24, 31, 37]) { R(g, OUT, x0, y, x1 - x0, 3); R(g, '#5a5e66', x0, y + 1, x1 - x0, 1); }   // 鐵條
    if (v === 1) { R(g, '#2a1a10', 7, 20, 2, 20); R(g, OUT, 0, 27, 16, 3); R(g, '#8a6a44', 0, 28, 16, 1); }   // 兩扇門的縫、釘死的橫木
    R(g, 'rgba(20,16,30,.3)', 0, 39, 16, 1);
  });
  // 枯苗：一叢枯黃的粟苗（走得過去）
  defObj(O.XB_DRYCROP, 16, 12, 3, 1, (g, v) => {
    for (let i = 0; i < 4 + v; i++) { const x = 2 + (h2(i, v, 680) * 12 | 0), hgt = 4 + (h2(i, v, 681) * 6 | 0); R(g, '#8a7a4a', x, 11 - hgt, 1, hgt); R(g, '#b8a060', x + 1, 11 - hgt, 1, 2); if (hgt > 7) R(g, '#a08a50', x - 1, 12 - hgt, 1, 1); }
  });
  // 農具：鋤頭、耙子靠在牆邊，一只竹籃
  defObj(O.XB_TOOLS, 16, 26, 1, 1, (g) => {
    shadow(g, 1, 24, 14);
    for (const [x, y0] of [[3, 2], [9, 4]]) { for (let y = y0; y < 24; y++) { const dx = Math.round((24 - y) / 22 * 2); R(g, OUT, x + dx - 1, y, 3, 1); R(g, wood[2], x + dx, y, 1, 1); } }
    R(g, OUT, 2, 1, 6, 3); R(g, '#7a7c86', 3, 2, 4, 1);   // 鋤頭
    R(g, OUT, 7, 3, 8, 3); for (let x = 8; x < 14; x += 2) R(g, '#5a5e66', x, 4, 1, 2);   // 耙
    R(g, OUT, 8, 17, 8, 7); R(g, '#a8844e', 9, 18, 6, 5); R(g, '#7a5a34', 9, 20, 6, 1);   // 竹籃
  });
  // 軍旗：v0 白虎（白底黑紋）、v1 玄武（黑底青邊）；兩格動畫
  defObj(O.XB_ARMYFLAG, 16, 42, 2, 2, (g, v, f) => {
    shadow(g, 4, 40, 6);
    R(g, OUT, 3, 2, 3, 39); R(g, wood[1], 4, 3, 1, 37); R(g, '#c8a040', 3, 1, 3, 2);
    for (let y = 4; y < 17; y++) { const sw = Math.round(Math.sin(y / 3 + f * 2) * .8); R(g, OUT, 6 + sw, y, 10, 1); R(g, v ? '#1e2228' : '#e8e6dc', 6 + sw, y, 9, 1); R(g, v ? '#3a6a5a' : '#c8c6bc', 6 + sw, y, 9, y === 4 || y === 16 ? 1 : 0); }
    if (v) { R(g, '#4a8a6a', 9, 8, 4, 4); R(g, '#1e2228', 10, 9, 2, 2); }   // 龜殼紋
    else for (const y of [7, 10, 13]) R(g, '#2a2a2a', 8 + (y % 2), y, 6, 1);   // 虎紋
  });
  // 柴堆：碼起來的劈柴
  defObj(O.XB_WOODPILE, 16, 16, 1, 1, (g) => {
    shadow(g, 0, 14, 16);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - (r === 2 ? 1 : 0); i++) { const x = 1 + i * 4 + (r === 2 ? 2 : 0), y = 10 - r * 4; R(g, OUT, x - 1, y - 1, 5, 5); R(g, wood[2], x, y, 3, 3); R(g, '#c8a070', x + 1, y + 1, 1, 1); }
  });
  for (const id of [O.XB_STALL, O.XB_WELLFRAME, O.XB_LOOKOUT]) OBJSPR[id].ox = 0;   // 寬兩格的：從左邊那格畫起（右邊那格放 O.WIDE）
  OBJSPR[O.XB_WILLOW].ox = -6;
  if (OBJSPR[O.NH_REMAINS]) OBJSPR[O.XB_REMAINS] = OBJSPR[O.NH_REMAINS];   // 遺骸照南荒的畫
}
{ const BR0 = buildRoadSprites; buildRoadSprites = function () { BR0(); buildXibeiSprites(); }; }

/* ---------- 畫面特效：白天鍋上的白汽、瞭望台上的人影 ---------- */
function xbFx(now, x0, y0, x1, y1, na, post) {
  if (post) return;
  const h = hour();
  if (h >= 6 && h < 18) for (const [x, y] of XB_PANS) {   // 白汽：一團團往上冒、往東飄、慢慢淡掉
    if (x < x0 - 2 || x > x1 + 2 || y < y0 - 2 || y > y1 + 4) continue;
    for (let i = 0; i < 7; i++) {
      const T = 2800, t = ((now + h2(x, i, 682) * T) % T) / T, r = 4 + t * 9, a = .75 * (1 - t);
      const cx = x * 16 + 8 + t * 10 + Math.sin(now / 700 + i) * 2 - camx, cy = y * 16 + 2 - t * 30 - camy;
      const gr = vg.createRadialGradient(cx, cy, 0, cx, cy, r); gr.addColorStop(0, `rgba(240,240,236,${a})`); gr.addColorStop(1, 'rgba(240,240,236,0)');
      vg.fillStyle = gr; vg.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
  }
  // 瞭望台上的人影：伏擊的嘍囉衝下來了就空著；夜裡只剩一點菸頭的火
  const [lx, ly] = XB_LOOKOUT_AT;
  if (lx < x0 - 3 || lx > x1 + 3 || ly < y0 - 3 || ly > y1 + 3 || S.ents.some(e => e.xbAmb && !e.dead)) return;
  for (let i = 0; i < 2; i++) {
    const sx = Math.round(lx * 16 + 6 + i * 14 - camx + Math.sin(now / 1800 + i * 2) * 2), sy = Math.round(ly * 16 - 22 - camy), a = .85 - na * .4;
    vg.fillStyle = `rgba(28,22,26,${a})`; vg.fillRect(sx + 1, sy, 4, 4); vg.fillRect(sx, sy + 4, 6, 7); vg.fillRect(sx + 1, sy + 11, 1, 3); vg.fillRect(sx + 4, sy + 11, 1, 3);
    if (i === 1) { vg.fillRect(sx + 6, sy - 6, 1, 14); }   // 扛著一根槍
    if (na > .4 && i === 0 && ((now / 900) | 0) % 3) { vg.fillStyle = 'rgba(255,140,60,.9)'; vg.fillRect(sx + 5, sy + 3, 1, 1); }
  }
}
