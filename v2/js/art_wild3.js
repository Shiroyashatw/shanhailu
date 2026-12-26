'use strict';
/* V2-A5 野外的岩壁、崖、冰牆、霧牆與樹石：只換畫，GR、OB、OVAR、擋不擋路都不動。window.ZD_OFF = true 再叫 zdRe() 畫回原樣。
 *   岩壁：一整片連著的格子算成一座山（zdH 一點多高），頂面、一階一階的台、朝南的立面一起畫；一格畫一次存著（ZDC），鄰格變了才重算。
 *   冰牆：zdIce，一整面，照世界座標接。  霧：zdPuffs，邊上一團一團捲起來的霧。  樹石：ZDT，同樣大小、同樣錨點，樣子變多。
 * 加一種岩壁：ZDR 加一筆。加一種樹石：zdDef('代號', 幾個樣子, 畫法)。 */
const ZDW_N = 128;
/* ---------- 紋路：128×128 接得起來，每一點記 0–5 階（0 縫、1 暗 … 4 亮、5 反光） ---------- */
const ZDX = new Map();
// 圓石頭堆：cw、ch 一顆多大，gap 縫多寬
function zdTex(cw, ch, gap, s) {
  const key = cw + ',' + ch + ',' + gap + ',' + s; let t = ZDX.get(key); if (t) return t;
  t = new Uint8Array(ZDW_N * ZDW_N); const nx = ZDW_N / cw, ny = ZDW_N / ch, C = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) C.push([(i + .5 + (j & 1 ? .5 : 0) + (h2(i, j, s) - .5) * .62) * cw, (j + .5 + (h2(i, j, s + 1) - .5) * .5) * ch]);
  const w = (d) => (d > 64 ? d - 128 : d < -64 ? d + 128 : d);
  for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
    let a = 1e9, b = 1e9, ax = 0, ay = 0; const jy = Math.floor(y / ch), ix = Math.floor(x / cw);
    for (let j = jy - 2; j <= jy + 2; j++) for (let i = ix - 2; i <= ix + 2; i++) { const c = C[((j + ny) % ny) * nx + (i + nx * 2) % nx], dx = w(x + .5 - c[0] % 128) / cw, dy = w(y + .5 - c[1]) / ch, d = Math.hypot(dx, dy); if (d < a) { b = a; a = d; ax = dx; ay = dy; } else if (d < b) b = d; }
    const l = ax * .7 + ay * 1.1; t[y * 128 + x] = b - a < gap ? 0 : l < -.42 && b - a < gap + .34 ? 5 : l < -.2 ? 4 : l < .12 ? 3 : l < .42 ? 2 : 1;
  }
  ZDX.set(key, t); return t;
}
const zdC = (h) => { const n = parseInt(h.slice(1), 16); return (255 << 24 | (n & 255) << 16 | (n & 0xff00) | n >> 16) >>> 0; }, ZDCC = new Map();
const zdCol = (h) => { let c = ZDCC.get(h); if (c === undefined) ZDCC.set(h, c = zdC(h)); return c; };

/* ---------- 岩壁 ---------- */
// T 立面由暗到亮五階；P 頂面四階；f 立面石頭的大小；g 頂上的草 [暗, 亮]（'s' 跟著季節）；snow 終年有雪；hot 縫裡有火；warm 南邊冬天不積雪；ice 掛冰；ore 礦脈閃點的顏色
const ZDR = {
  YZU_CLIFF: { T: ['#33263a', '#574458', '#755e70', '#957c86', '#b89e9e'], P: ['#6c5866', '#8a7480', '#9c8690', '#b8a4a6'], f: [16, 16, .1], hot: 1, ore: '#ffb84a' },
  CLIFF: { T: ['#5a2c34', '#8a4636', '#b0623f', '#cc8452', '#eab07a'], P: ['#a25c40', '#c07a50', '#d09060', '#e6b482'], f: [16, 16, .1], g: 's', ore: '#f4d878' },
  SW3_CLIFF: { T: ['#454a66', '#666c88', '#8a90a8', '#aab2c4', '#d0d8e2'], P: ['#8a92a8', '#a4acbe', '#b8c0ce', '#d4dce4'], f: [8, 16, .12], snow: 1, ore: '#a8e8ff' },
  HYN_CLIFF: { T: ['#2c3654', '#44547a', '#5e7094', '#8094b2', '#aac0d4'], P: ['#6a7c9c', '#8494b0', '#9aaac2', '#bccada'], f: [16, 16, .1], snow: 1, ore: '#a8e8ff' },
  GY2_CLIFF: { T: ['#7a6450', '#a68c66', '#c8b084', '#e0cc9e', '#f6e8c0'], P: ['#c2ac80', '#d6c294', '#e2d2a6', '#f2e6c4'], f: [16, 8, .12], g: 's', ore: '#ffd84a' },
  ZN2_CLIFF: { T: ['#6a2a2e', '#96402e', '#bc5a3a', '#d87c50', '#f2aa76'], P: ['#ae5236', '#ca7048', '#da8656', '#eeb07c'], f: [16, 8, .12], g: ['#6a8a34', '#a4c050'], warm: 1, ore: '#7ae0c0' },
  DH_ICEB: { T: ['#5e94b8', '#8abede', '#b4dcee', '#d4eef8', '#f0fafe'], P: ['#c2dcea', '#d8eaf4', '#e8f4fa', '#ffffff'], f: [8, 8, .14], snow: 1, wall: 1, ore: '#ffffff' },
  QQ3_CRAG: { T: ['#523a34', '#7c5e44', '#a08058', '#c09e70', '#e0c294'], P: ['#96764f', '#b08e60', '#c2a272', '#dcc094'], f: [16, 8, .12], g: ['#9a8a40', '#ccb85c'], ore: '#f4d878' }
};
const ZDM = {};   // 物件編號 → 岩壁的料
for (const n in ZDR) if (O[n]) ZDM[O[n]] = Object.assign(ZDR[n], { o: O[n], F: zdTex(ZDR[n].f[0], ZDR[n].f[1], ZDR[n].f[2], O[n]) });
const ZD_CAVE = new Set([O.YZU_CAVE]);   // 山腳的洞：後面的山接過去
const ZD_NB = [[0, -1], [1, 0], [0, 1], [-1, 0], [1, -1], [1, 1], [-1, 1], [-1, -1]];
const ZD_MOUTH = new Set(['EBDOOR', 'GK_PIT', 'GDOOR', 'YHDOOR', 'QLDOOR'].map(n => O[n]).filter(Boolean));   // 開在赤岩上的門與洞：原圖底下墊著赤岩
let ZDMAP = null, ZDC = new Map(), ZDK = new Map();   // ZDMAP { map, t 每格的料, d 離山邊幾格 }；ZDC 畫好的格；ZDK 每格的高
function zdThemeAt(k) {
  const o = OB[k]; if (!o) return null; if (ZDM[o]) return ZDM[o];
  if (NODE_AT[k]) return NODE_AT[k].cliff ? ZDM[O.CLIFF] : null;
  if (ZD_MOUTH.has(o)) return ZDM[O.CLIFF];
  const x = k % MW, c = ZD_CAVE.has(o) ? k : o === O.WIDE && x && ZD_CAVE.has(OB[k - 1]) ? k - 1 : o === O.WIDE && x < MW - 1 && ZD_CAVE.has(OB[k + 1]) ? k + 1 : -1;
  return c < 0 ? null : ZDM[O.YZU_CLIFF];
}
function zdBuild() {
  const n = MW * MH, t = new Array(n), d = new Uint8Array(n); let any = 0;
  for (let k = 0; k < n; k++) { t[k] = zdThemeAt(k); d[k] = t[k] ? (any = 5) : 0; }
  if (any) for (let i = 1; i < 5; i++) for (let k = 0; k < n; k++) if (d[k] === 5) { const x = k % MW, y = (k / MW) | 0; for (const [a, b] of ZD_NB) if (inb(x + a, y + b) && d[k + a + b * MW] === i - 1) { d[k] = i; break; } }
  ZDMAP = { map: CUR_MAP, t, d, ob: OB.slice() }; ZDC.clear(); ZDK.clear();
}
const zdIn = (x, y) => x < 0 || y < 0 || x >= MW || y >= MH || !!ZDMAP.t[y * MW + x];
const zdD = (x, y) => ZDMAP.d[clamp(y, 0, MH - 1) * MW + clamp(x, 0, MW - 1)];
const ZD_0 = new Uint8Array(256);
// 一格裡每一點多高（0 是地面）：邊上照雜訊縮進幾點、轉角磨圓，往裡一階一階高上去
function zdH(cx, cy) {
  if (cx < 0 || cy < 0 || cx >= MW || cy >= MH) { cx = clamp(cx, 0, MW - 1); cy = clamp(cy, 0, MH - 1); }
  const k = cy * MW + cx; if (!ZDMAP.t[k]) return ZD_0; let a = ZDK.get(k); if (a) return a;
  a = new Uint8Array(256); const T = ZDMAP.t[k], no = ZD_NB.map(([p, q]) => !zdIn(cx + p, cy + q)), any = no.some(Boolean), hole = ZD_MOUTH.has(OB[k]) || !!NODE_AT[k];
  const D = []; for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) D.push(zdD(cx + p, cy + q));
  for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
    const px = cx * 16 + i, py = cy * 16 + j;
    if (any) {
      let e = 99; for (let n = 0; n < 8; n++) if (no[n]) e = Math.min(e, ydNbDist(n, i, j));
      for (let n = 0; n < 4; n++) if (no[n] && no[n + 1 & 3]) { const p = ydNbDist(n, i, j), q = ydNbDist(n + 1 & 3, i, j); if (p < 7 && q < 7) e = Math.min(e, 7 - Math.hypot(7 - p, 7 - q)); }
      if (hole ? e < 1 : T.wall ? e < 1.6 || no[0] && j < 8 : e < 1 + vnoise(px / 5, py / 5, 9101) * 3 + (no[0] && no[2] || no[1] && no[3] ? 0 : vnoise(px / 17, py / 17, 9100) * 5)) continue;
    }
    if (hole) { a[j * 16 + i] = i > 1 && i < 14 ? 20 : i > 0 && i < 15 ? 18 : 15; continue; }
    if (T.wall) { a[j * 16 + i] = 10; continue; }
    const u = (i + 8.5) / 16, v = (j + 8.5) / 16, p = u < 1 ? 0 : 1, q = v < 1 ? 0 : 1, fu = u - p, fv = v - q, b = q * 3 + p;
    const f = (D[b] * (1 - fu) + D[b + 1] * fu) * (1 - fv) + (D[b + 3] * (1 - fu) + D[b + 4] * fu) * fv + (vnoise(px / 30, py / 24, 9102) - .5) * 2;
    a[j * 16 + i] = 9 + (no[0] ? Math.min(6, j * .45) | 0 : 6) + (!(no[0] && j < 9) && vnoise(px / 15, py / 12, 9103) > .6 ? 3 : 0) + (f > 2.1 ? 9 : 0) + (f > 3.4 ? 9 : 0) + (f > 4.5 ? 6 : 0) ;
  }
  ZDK.set(k, a); return a;
}
const ZD_UP = 40, ZD_IM = new ImageData(16, 16 + ZD_UP), ZD_PX = new Uint32Array(ZD_IM.data.buffer);
const zdHx = (L, i, j) => (i < 0 ? L[3][j * 16 + 15] : i > 15 ? L[1][j * 16] : j < 0 ? L[0][240 + i] : j > 15 ? L[2][i] : L[4][j * 16 + i]);
// 頂上草的顏色跟著季節；冬天蓋雪
const zdGrass = (T) => (T.g === 's' ? [GHEX[G.GRASS][1], GHEX[G.GRASS][3]] : T.g);
// 孤零零一格的冰磚牆：塌剩的幾塊冰磚，頂上一撮雪
function zdIceLump(g, v) {
  const b = 14 + ZD_UP, T = ['#5c8eb8', '#90c0dd', '#bcdff0', '#dff4fb', '#ffffff']; zdSh(g, 8, b - 1, 15);
  for (const [x, y, w, h] of [[[1, 0, 8, 6], [8, 0, 7, 5], [3, 6, 8, 6]], [[1, 0, 7, 5], [7, 0, 8, 7]], [[2, 0, 12, 6], [2, 6, 7, 5], [8, 6, 5, 3]]][v]) { const t = b - y - h; ccL(g, (q) => { R(q, T[2], x, t + 1, w, h - 1); R(q, T[1], x + w - 2, t + 1, 2, h - 1); R(q, T[0], x + 1, b - y - 1, w - 1, 1); R(q, T[4], x + 1, t, w - 2, 1); R(q, T[4], x, t + 1, w - 1, 1); }); R(g, T[4], x + 1, t + 3, 1, Math.max(1, h - 5)); R(g, T[3], x + 2, t + 2, w - 5, 1); }
  R(g, '#ffffff', 1, b, 5, 1); R(g, '#f0f6fa', 9, b, 5, 1);
}
function zdCell(x, y) {
  const k = y * MW + x; let c = ZDC.get(k); if (c) return c;
  if (ZDC.size > 5000) ZDC.clear();
  if (ZDMAP.t[k].wall && ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => inb(x + a, y + b) && zdThemeAt(k + a + b * MW))) { let g; [c, g] = mkc(16, 16 + ZD_UP); zdIceLump(g, h2(x, y, 9118) * 3 | 0); ZDC.set(k, c); return c; }
  const T = ZDMAP.t[k], L = [zdH(x, y - 1), zdH(x + 1, y), zdH(x, y + 1), zdH(x - 1, y), zdH(x, y)], P = ZD_PX; P.fill(0);
  const S1 = SEASON === 3 && !T.hot && !T.warm || T.snow, gr = !S1 && T.g && zdGrass(T), out = zdCol(OUT), W = 16;
  const F = T.T.map(zdCol), F5 = zdCol(shade(T.T[4], 1.06)), Q = T.P.map(zdCol), sn = ['#b4c6dc', '#d6e2ee', '#eaf1f7', '#ffffff'].map(zdCol), GG = gr && gr.map(zdCol), pick = [F[0], F[1], F[2], F[2], F[3], F[4]];
  const put = (i, s, c1) => { if (s >= -ZD_UP && s < 16) P[(s + ZD_UP) * W + i] = c1; };
  // 旁邊那一直排的山腳到哪：立面比它低的那一截才是輪廓
  const foot = (i, j) => { for (let q = j; q > j - 10 && q >= -1; q--) if (zdHx(L, i, q)) return q; return -99; };
  for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
    const px = x * 16 + i, py = y * 16 + j, h = L[4][j * 16 + i];
    if (!h) {   // 山腳露出來的一條地：影子、碎石、草根
      const up = zdHx(L, i, j - 1), le = zdHx(L, i - 1, j), r = h2(px >> 1, py >> 1, 9110);
      if (up || j > 1 && L[4][(j - 2) * 16 + i]) put(i, j, r < .3 ? F[2] : r < .42 ? F[4] : 0x70281218); else if (le) put(i, j, 0x50281218);
      continue;
    }
    const s = j - h, hs = zdHx(L, i, j + 1), hn = zdHx(L, i, j - 1), hw = zdHx(L, i - 1, j), he = zdHx(L, i + 1, j), n = vnoise(px / 13, py / 10, 9104);
    // 頂面：一塊一塊的底色，零星小石；靠著後面高一階的地方有影子，南邊的稜最亮
    let c1; const t = n < .3 ? 0 : n < .66 ? 1 : 2, m = vnoise(px / 8, py / 6, 9105);
    if (S1 && (T.wall || SEASON === 3 && !T.snow || n + m * .4 < .86)) c1 = sn[n < .3 ? 1 : n < .42 ? 2 : n < .62 ? 3 : 2]; else if (GG && n + m * .3 > .86) c1 = GG[m > .56 ? 1 : 0]; else c1 = Q[t];
    const q = h2(px >> 1, py >> 1, 9106); if (!S1 && q > .985) c1 = Q[3]; else if (q < .012) c1 = S1 ? sn[0] : Q[0];
    if (T.wall && ((zdIn(x, y - 1) || zdIn(x, y + 1) ? py : px + 4) & 7) === 0 && vnoise(px / 5, py / 5, 9119) > .3) c1 = F[2];
    if (T.hot && Math.abs(vnoise(px / 9, py / 8, 9107) - .5) < .035 && vnoise(px / 26, py / 22, 9108) > .64) c1 = zdCol(h2(px, py, 9109) > .6 ? '#ff9a3c' : '#d8482a');
    if (hn > h + 2 || j > 0 && (j > 1 ? L[4][(j - 2) * 16 + i] : zdHx(L, i, -1)) > h + 2) c1 = S1 ? sn[0] : Q[0];
    if (hs < h - 2) c1 = S1 ? sn[3] : Q[3]; 
    if (!hn || !hw || !he) c1 = out; else if (hw < h - 5 || he < h - 5) c1 = S1 ? sn[0] : F[1];
    put(i, s, c1);
    if (hs >= h) continue;
    // 立面：圓石頭一顆一顆，越往下越暗；稜上垂下來的草、雪、冰柱
    const e = j - hs, wf = foot(i - 1, j), ef = foot(i + 1, j), dep = h - hs;
    const lip = T.wall ? 2 + (vnoise(px / 3, y, 9111) * 2 | 0) : S1 ? 1 + (vnoise(px / 3.2, y + j / 16, 9111) * 4.4 | 0) : GG && vnoise(px / 9, y * 2, 9112) > .42 ? 1 + (vnoise(px / 2.1, y, 9113) * 4 | 0) : 0;
    const ice = T.snow && !T.wall && h2(px, y, 9114) < .2 && dep > 7 ? lip + 2 + (h2(px, y, 9115) * 4 | 0) : 0;
    for (let v = s + 1; v <= e; v++) {
      const d = v - s, wy = y * 16 + v, X = T.F[(wy & 127) * 128 + (px & 127)]; let c2 = X === 5 ? F5 : pick[X];
      if (X === 0 && T.hot && vnoise(px / 18, wy / 14, 9116) > .6) c2 = zdCol(vnoise(px / 5, wy / 5, 9117) > .55 ? '#ffa040' : '#d8482a');
      else if (d === 1 && !S1) c2 = F[4]; else if (dep > 5 && v > e - 2) c2 = X > 3 ? F[2] : X > 1 ? F[1] : F[0];
      if (d <= lip) c2 = S1 ? (d === lip ? sn[0] : sn[d > 1 ? 2 : 3]) : GG[d === lip ? 0 : 1]; else if (d <= ice) c2 = zdCol(d < ice - 1 ? '#e8f8ff' : '#a8dcf0');
      if (v > wf || v > ef || !hs && v === e) c2 = out;
      put(i, v, c2);
    }
  }
  let g; [c, g] = mkc(16, 16 + ZD_UP); g.putImageData(ZD_IM, 0, 0); zdDeco(g, x, y, T, L, S1); ZDC.set(k, c); return c;
}
// 低頻的小東西：南面有整片立面的才放（每種 ≤ 6%）
function zdDeco(g, x, y, T, L, S1) {
  const r = h2(x, y, 9120), z = ZD_UP, A = L[4], full = (a, b) => { for (let i = a; i < b; i++) if (A[240 + i] < 9 && !A[224 + i]) return 0; return 1; };
  const front = !zdIn(x, y + 1) && full(4, 12), top = !front && zdIn(x, y - 1) && zdIn(x, y + 1) && zdIn(x - 1, y) && zdIn(x + 1, y);
  if (front && r < .24) {
    const b = z + 13;
    if (r < .06) { for (const [a, d, h] of [[7, -7, 3], [8, -5, 3], [7, -3, 2], [9, -3, 2]]) R(g, T.T[0], a, b + d, 1, h); R(g, T.T[4], 9, b - 6, 1, 2); }
    else if (r < .12) for (const [a, d] of [[5, -5], [8, -3], [10, -6]]) { R(g, T.T[0], a - 1, b + d - 1, 4, 3); R(g, T.ore, a, b + d - 1, 2, 2); R(g, '#ffffff', a, b + d - 1, 1, 1); }
    else if (r < .18) { const c = S1 ? ['#7f9a92', '#c8dcd8'] : T.g ? zdGrass(T) : ['#8a5a4a', '#d89060']; for (const [a, h] of [[5, 3], [7, 5], [9, 4], [11, 2]]) { R(g, c[0], a, b - 4 - h, 1, h); R(g, c[1], a, b - 4 - h, 1, 1); } R(g, T.T[0], 4, b - 4, 9, 1); }
    else if (!T.hot) { ccL(g, (q) => { ddBall(q, 8, b - 5, 4, 2.4, DDT.wb); }); R(g, '#5a3c34', 5, b - 6, 6, 1); for (const a of [5, 8]) { R(g, '#f8f4e4', a, b - 7, 2, 2); R(g, '#c8d8d8', a + 1, b - 6, 1, 1); } }   // 鳥巢：兩顆蛋
  } else if (top && r > .9) {   // 頂上的圓石、小叢
    const h = A[8 * 16 + 8], b = z + 8 - h; if (Math.min(A[5 * 16 + 4], A[5 * 16 + 11], A[11 * 16 + 4], A[11 * 16 + 11]) !== h) return;
    if (r > .95 || T.hot || S1) efRocks(g, [[8, b, 3.6, 2.8], [11.4, b + 1.6, 2, 1.6]], T.T); else dcCrown(g, 16, 56, [[6.4, b, 2.6], [9.8, b - .6, 3]], [shade(zdGrass(T)[0], .8), zdGrass(T)[0], zdGrass(T)[1], shade(zdGrass(T)[1], 1.12)], 9);
  }
}

/* ---------- 冰牆：照世界座標畫，lip 牆頭、bot 牆腳（像素） ---------- */
const ZDI = { on: new Set([O.DH_WALL, O.DH_WALLB, O.ZB_WALLF]), tall: new Set([O.DH_WALL, O.DH_BEACON, O.DH_WGATE, O.BSX_CRACK].filter(Boolean)) };
const ZDI_F = zdTex(16, 16, .07, 3100), ZDI_C = [['#7fb4d4', '#9ccbe2', '#b8dff0', '#d0ecf7', '#e6f7fc', '#ffffff'], ['#6a9fc6', '#86b9d8', '#a2cfe6', '#bcdff0', '#d6eef8', '#f4fcff'], ['#5c8eb8', '#76a9cd', '#90c0dd', '#a9d2e8', '#c4e4f2', '#e8f7fd']].map(r => r.map(zdCol));
const ZDI_S = ['#b8cce0', '#d4e2ee', '#e6eff6', '#f6fafd', '#ffffff'].map(zdCol);
const zdIceAt = (k) => ZDI.on.has(OB[k]) || ZDI.tall.has(OB[k]);
function zdLip(x, y) {
  for (let j = y; j < Math.min(MH, y + 6); j++) { const o = OB[K(x, j)]; if (ZDI.tall.has(o) || o === O.WIDE && x > 1 && (OB[K(x - 1, j)] === O.DH_WGATE || OB[K(x - 2, j)] === O.DH_WGATE)) return [j * 16 - 36, j * 16 + 16]; if (o === O.ZB_WALLF) { let a = j, b = j; while (a > 0 && OB[K(x, a - 1)] === o) a--; while (b < MH - 1 && OB[K(x, b + 1)] === o) b++; return [a * 16, b * 16 + 16]; } }
  return [(y + 9) * 16, (y + 10) * 16];
}
function zdIcePx(px, py, lip, bot) {
  const H = bot - lip, w = vnoise(px / 7, lip, 9130) * 2.6 | 0, v = py - lip;
  if (v < 0) {   // 牆頂：積雪、牆頭一排圓角的冰垛
    const m = ((px + (lip & 7)) % 24 + 24) % 24, c = v + 13;
    if (v >= -13 && m < 14 && !(c === 0 && (m < 1 || m > 12))) return c === 0 || m === 0 || m === 13 ? ZDI_C[1][0] : c < 5 ? ZDI_S[c < 3 ? 4 : 3] : v > -2 ? ZDI_C[1][1] : ZDI_C[0][m < 3 ? 4 : m > 10 ? 1 : c === 5 ? 1 : 3];
    if (v >= -2) return ZDI_S[0];
    const n = vnoise(px / 17, py / 9, 9131), q = h2(px >> 1, py >> 1, 9132); return ZDI_S[q > .97 ? 4 : n < .28 ? 1 : n < .62 ? 2 : 3];
  }
  const foot = 3 + (vnoise(px / 6, bot, 9133) * 5 | 0);
  if (py >= bot - foot) return py === bot - foot ? ZDI_S[4] : py > bot - 2 ? ZDI_S[1] : ZDI_S[vnoise(px / 5, py / 3, 9134) > .5 ? 3 : 2];
  if (py === bot - foot - 1) return ZDI_C[2][0];
  const cap = 4 + w; if (v < cap) return v === cap - 1 ? ZDI_S[0] : ZDI_S[v < 2 ? 4 : 3];
  // 掛冰：三點寬一根，尖的
  const ig = Math.floor(px / 4), il = h2(ig, lip, 9135) < .5 ? 3 + h2(ig, lip, 9136) * Math.min(11, H * .3) : 0, iu = ((px % 4) + 4) % 4, iv = v - cap;
  if (iu < 3 && iv < il - (iu === 1 ? 0 : il * .45)) return iu === 0 ? ZDI_S[4] : iu === 1 ? ZDI_C[0][4] : ZDI_C[1][1];
  const f = v / H + (vnoise(px / 8, py / 5, 9137) - .5) * .3, C = ZDI_C[f < .4 ? 0 : f < .74 ? 1 : 2]; let t = ZDI_F[(py & 127) * 128 + (px & 127)];
  const gl = ((px + py * 1.0) % 74 + 74) % 74; if (t && t < 5 && (gl < 5 || gl > 7 && gl < 9) && vnoise(px / 40, py / 40, 9138) > .4) t++;   // 斜斜一道反光
  return C[t];
}
// 冰裡凍著的影子：石塊、斷槍、一尾魚（牆夠高才有）
function zdFrozen(g, x, z, H) {
  const r = h2(x, 7, 9140); if (H < 40 || r > .18) return; const c = '#7aa8c6', d = '#6a98ba', b = z - 20 - (h2(x, 8, 9141) * 8 | 0);
  if (r < .06) { ddBall(g, 8, b, 4.4, 3.4, [c, c, d, c, c]); } else if (r < .12) { for (let i = 0; i < 11; i++) R(g, c, 3 + i, b + 4 - i, 1, 2); R(g, d, 13, b - 9, 2, 4); R(g, d, 12, b - 8, 4, 2); } else { ddBall(g, 7, b, 4.4, 2.4, [c, c, d, c, c]); R(g, c, 11, b - 2, 3, 4); R(g, '#d8f0fa', 5, b - 1, 1, 1); }
}
function zdIceCell(x, y) {
  const k = y * MW + x; let c = ZDC.get(k); if (c) return c; const tall = ZDI.tall.has(OB[k]) || !ZDI.on.has(OB[k]), up = tall ? 48 : 0, h = 16 + up, [lip, bot] = zdLip(x, tall ? y : y), im = new ImageData(16, h), p = new Uint32Array(im.data.buffer);
  for (let j = 0; j < h; j++) for (let i = 0; i < 16; i++) p[j * 16 + i] = zdIcePx(x * 16 + i, y * 16 - up + j, lip, bot);
  let g; [c, g] = mkc(16, h); g.putImageData(im, 0, 0); if (tall) zdFrozen(g, x, h, bot - lip); for (const [a, i] of [[-1, 0], [1, 15]]) if (inb(x + a, y) && !OB[k + a] && !zdIceAt(k + a)) R(g, '#4a7aa4', i, 0, 1, h); ZDC.set(k, c); return c;
}

/* ---------- 接上去 ---------- */
// 礦脈、岩壁上的門：原圖底下墊的那塊赤岩去掉，換成這裡的山
const ZDCUT = new WeakMap();
function zdCut(s) {
  let r = ZDCUT.get(s); if (r) return r;
  const old = ZD_CLF(), pal = old.map(c => c.getContext('2d').getImageData(0, 0, 16, 28).data);
  r = { ox: s.ox, oy: s.oy, ms: s.ms, w: s.w, v: s.v.map(fs => fs.map(im => {
    const [c, g] = mkc(im.width, im.height); g.drawImage(im, 0, 0); if (im.height !== 28) return c; const dx = (im.width - 16) >> 1, D = g.getImageData(0, 0, c.width, 28), d = D.data;
    let best = null, bn = 60; for (const P of pal) for (const f of [1, .75]) { const hit = []; for (let y = 0; y < 28; y++) for (let x = 0; x < 16; x++) { const a = (y * 16 + x) * 4, b = (y * c.width + x + dx) * 4; if (P[a + 3] && Math.abs(P[a] * f + 20 * (1 - f) - d[b]) < 3 && Math.abs(P[a + 1] * f + 16 * (1 - f) - d[b + 1]) < 3 && Math.abs(P[a + 2] * f + 30 * (1 - f) - d[b + 2]) < 3) hit.push(b); } if (hit.length > bn) { bn = hit.length; best = hit; } }
    if (best) { for (const b of best) d[b + 3] = 0; g.putImageData(D, 0, 0); } return c;
  })) };
  ZDCUT.set(s, r); return r;
}
const ZD_CLF = () => { const v = OBJSPR[O.CLIFF].v; return [v[0][0], v[1][0]]; };
const ZD_TMP = { ox: 0, oy: -ZD_UP, v: [[null]] };
function zdFresh(k) {   // 鄰格的東西換過（鑿開、探到礦）：山重算
  if (!ZDMAP || ZDMAP.map !== CUR_MAP) return zdBuild();
  for (const [a, b] of ZD_NB) { const q = k + a + b * MW; if (q >= 0 && q < OB.length && OB[q] !== ZDMAP.ob[q]) { if (zdThemeAt(q) !== ZDMAP.t[q] || ZDI.on.has(OB[q]) !== ZDI.on.has(ZDMAP.ob[q])) return zdBuild(); ZDMAP.ob[q] = OB[q]; } }
}
function zdSwap(o, s, fn) { const s0 = OBJSPR[o]; OBJSPR[o] = s; try { fn(); } finally { OBJSPR[o] = s0; } }
{ const D0 = drawObj; drawObj = function (o, x, y, k, fr) {
  if (window.ZD_OFF) return D0.apply(this, arguments);
  if (ZDI.on.has(o) || ZDI.tall.has(o)) {
    zdFresh(k); if (o === O.DH_WALL || o === O.DH_WALLB || o === O.ZB_WALLF) { const c = zdIceCell(x, y); ZD_TMP.v[0][0] = c; ZD_TMP.oy = 16 - c.height; return zdSwap(o, ZD_TMP, () => D0(o, x, y, k, fr)); }
    const n = o === O.DH_WGATE ? 3 : 1; for (let i = 0; i < n; i++) { const c = zdIceCell(x + i, y); vg.drawImage(c, (x + i) * 16 - camx, y * 16 - camy - 48); } return D0(o, x, y, k, fr);
  }
  const T = ZDM[o] || NODE_AT[k] || ZD_MOUTH.has(o) || o === O.WIDE || ZD_CAVE.has(o) ? zdThemeAt(k) : null; if (!T) return D0.apply(this, arguments);
  zdFresh(k); if (o === O.WIDE) return D0(o, x, y, k, fr);
  if (ZDM[o]) { ZD_TMP.v[0][0] = zdCell(x, y); ZD_TMP.oy = -ZD_UP; return zdSwap(o, ZD_TMP, () => D0(o, x, y, k, fr)); }
  const cave = ZD_CAVE.has(o); for (let i = cave ? -1 : 0; i <= (cave ? 1 : 0); i++) if (zdThemeAt(k + i)) vg.drawImage(zdCell(x + i, y), (x + i) * 16 - camx, y * 16 - camy - ZD_UP);
  if (cave) return D0(o, x, y, k, fr); zdSwap(o, zdCut(OBJSPR[o]), () => D0(o, x, y, k, fr));
}; }
{ const R0 = renderGround; renderGround = function () { const r = R0.apply(this, arguments); ZDMAP = null; return r; }; }
// 開關換過以後重畫一次貼圖
function zdRe() { for (const f of [buildObjSprites, buildTownSprites, buildWildSprites, buildCampSprites, buildSwampSprites, buildMistSprites, buildRoadSprites]) f(); ZDMAP = null; }

/* ---------- 霧牆、雲海、深谷、深井：邊上一團一團捲起來的霧（兩格慢慢換，跟著原來的流向飄） ---------- */
// 顏色由暗到亮四階；每種霧三種捲法、兩格
const ZDP_C = { mist: ['#a43c30', '#bc4a38', '#d05c44', '#e67c5c'], deep: ['#6e2a28', '#80322c', '#943c32', '#ac4a3a'], blood: ['#8a2826', '#9e322c', '#b23e34', '#cc5644'], cloud: ['#b4c4dc', '#d4e0ee', '#eef3f8', '#ffffff'], sea: ['#b04a4c', '#c65e58', '#d87468', '#ee9a84'], chasm: ['#4a262e', '#582e34', '#68363a', '#7a4040'], well: ['#3a3450', '#4a4266', '#60587e', '#7c7498'] };
const ZDP_S = [[[8, 14, 6], [25, 14, 6.4], [17, 10, 7.6], [13, 16, 5], [21, 17, 5]], [[7, 15, 5], [14, 11, 6.6], [23, 12, 6], [28, 16, 4], [18, 16, 5.6]], [[10, 13, 7], [21, 14, 7], [28, 16, 4.4], [5, 17, 3.6], [15, 17, 5]]], ZDP_K = { mist: 1.9, deep: 1.9, blood: 1.9, sea: 1.35, chasm: 1.35, cloud: 1, well: 1 }, ZDP = new Map();
function zdPuff(kind, v, f) {
  const key = kind + v + f; let c = ZDP.get(key); if (c) return c; let g; const k = ZDP_K[kind], W = 34 * k | 0, H = 24 * k | 0; [c, g] = mkc(W, H); const C = ZDP_C[kind], B = ZDP_S[v].map(([x, y, r], i) => [x * k + (f ? (i & 1 ? 1 : -1) : 0), y * k + (f && i === 2 ? -1 : 0), r * k]);
  const at = (x, y) => { for (let i = B.length - 1; i >= 0; i--) { const [a, b, r] = B[i]; if ((x + .5 - a) ** 2 + (y + .5 - b) ** 2 <= r * r) return i; } return -1; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = at(x, y); if (i < 0) { if (at(x - 1, y) >= 0 || at(x + 1, y) >= 0 || at(x, y + 1) >= 0 || at(x, y - 1) >= 0) { g.globalAlpha = .35; R(g, C[1], x, y, 1, 1); g.globalAlpha = 1; } continue; }
    const [a, b, r] = B[i], l = ((x + .5 - a) * .6 + (y + .5 - b)) / r, d = Math.hypot(x + .5 - a, y + .5 - b) / r;
    const u = y / k; g.globalAlpha = u > 18.5 ? .25 : u > 16.5 ? .5 : u > 14 ? .75 : .94; R(g, C[l < -.55 ? 3 : l < .15 ? 2 : l < .7 ? 1 : 0], x, y, 1, 1);
    // 捲邊：大的兩團裡面繞一圈
    const an = Math.atan2(y + .5 - b, x + .5 - a) / Math.PI; if (r > 6 * k && l > -.5 && Math.abs(d - .5 - an * .16) < .1 / Math.sqrt(k) && an > -.75) R(g, C[l < .1 ? 1 : 0], x, y, 1, 1);
  }
  g.globalAlpha = 1; ZDP.set(key, c); return c;
}
const zdPut = (kind, i, x, y, now) => { if (x < -33 || y < -24 || x > VW + 33 || y > VH + 24) return; const c = zdPuff(kind, (h2(i, 3, 9150) * 3) | 0, ((now / 900 + h2(i, 4, 9150) * 2) | 0) & 1); vg.drawImage(c, Math.round(x) - (c.width >> 1), Math.round(y) - (c.height >> 1)); };
// 一道霧牆：edge(格) 給霧邊的位置，along 'y' 直的、'x' 橫的；一排一排往裡疊，越裡面越暗；dir 往哪邊飄
function zdBank(now, kind, along, edge, dir, rows) {
  const len = (along === 'y' ? VH : VW) + 80, c0 = along === 'y' ? camy : camx, off = now * .004 * dir;
  for (let r = rows - 1; r >= 0; r--) { const st = (along === 'y' ? 27 : 40) + r * 3, o = off * (1 - r * .15) + r * 13, n0 = Math.floor((c0 - 40 - o) / st); for (let n = n0; n * st + o < c0 + len; n++) { const a = n * st + o, i = n * 7 + r, e = edge(a / 16) * 16 - 7 - r * 21 + Math.sin(now / 2400 + i) * 2.4 + (h2(i, 1, 9150) - .5) * 11; if (along === 'y') zdPut(r ? 'deep' : kind, i, e - camx, a - camy, now); else zdPut(r ? 'deep' : kind, i, a - camx, e - camy, now); } }
}
// 照格子的虛空：靠岸的那一圈每格一團、裡面零星幾團；岸在哪邊就往反方向讓開，不蓋到地
function zdShore(now, x0, y0, x1, y1, kinds) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const g = GR[y * MW + x], kind = kinds[g]; if (!kind) continue; let a = 0, b = 0, n = 0; for (const [p, q] of ZD_NB) if (inb(x + p, y + q) && !kinds[GR[(y + q) * MW + x + p]]) { a -= p; b -= q; n++; }
    const i = y * 131 + x; if (!n && h2(x, y, 9151) > .1) continue; if (n && h2(x, y, 9152) < (kind === 'cloud' ? .25 : .5)) continue;
    zdPut(kind, i, x * 16 + 8 + Math.sign(a) * (4 + 6 * ZDP_K[kind]) + Math.sin(now / 2600 + i) * 3 - camx, y * 16 + 8 + Math.sign(b) * 7 + Math.cos(now / 3100 + i) * 1.5 - camy, now);
  }
}
const ZDFX = {
  nanhuang: (n) => zdBank(n, 'mist', 'y', nhWallX, -1, 4), front: (n) => zdBank(n, 'mist', 'x', frMistY, 1, 4), kunlun: (n) => zdBank(n, 'blood', 'y', klWallX, -1, 3),
  ganyuan: (n, ...a) => zdShore(n, ...a, { [G.GY2_CLOUD]: 'cloud' }), sanwei: (n, ...a) => zdShore(n, ...a, { [G.SW3_SEA]: 'sea', [G.SW3_CHASM]: 'chasm' })
};
for (const m in ZDFX) if (MAPS[m] && MAPS[m].fx) { const f = MAPS[m].fx; MAPS[m].fx = function (now, x0, y0, x1, y1, na, post) { const r = f.apply(this, arguments); if (!post && !window.ZD_OFF) ZDFX[m](now, x0, y0, x1, y1); return r; }; }
// 鴟巢穴的深井：地城沒有 fx，蓋暗以前先飄上來
{ const D1 = dunDark; dunDark = function (now, pp, x0, y0, x1, y1) { if (CUR_MAP === 'klxnest' && !window.ZD_OFF) zdShore(now, x0, y0, x1, y1, { [G.KLXN_SHAFT]: 'well' }); return D1.apply(this, arguments); }; }

/* ---------- 樹、石、灌木 ---------- */
// ZDT：代號 → { n 幾個樣子, fn(g, 第幾個, 第幾格) }。大小、錨點、幾格動畫照原來那一檔登記的；snow 冬天由這裡蓋雪（art.js 自己會蓋的那幾種不要給）
const ZDT = {}, ZDTO = {};   // ZDTO：物件編號 → ZDT 那一筆
function zdDef(name, n, fn, snow, st) { if (O[name] === undefined) return; ZDTO[O[name]] = ZDT[name] = { o: O[name], n, st, fn: Object.assign((g, v, f) => { fn(g, v, f); if (snow && SEASON === 3) snowCap(g.canvas, O[name]); }, { sn: true }) }; }
const zdSh = (g, cx, y, w) => { cx -= w >> 1; R(g, 'rgba(24,18,40,.18)', cx + 1, y - 1, w - 2, 1); R(g, 'rgba(24,18,40,.28)', cx, y, w, 2); R(g, 'rgba(24,18,40,.18)', cx + 2, y + 2, w - 4, 1); };
// 葉色：春、夏、秋、冬各四階（暗到亮）
const ZDL = {
  oak: [['#3f7a48', '#549a50', '#76ba5c', '#aedc80'], ['#2e6a48', '#3f8450', '#58a45a', '#8cc870'], ['#94501f', '#c07a2c', '#e0a03c', '#f8d070'], ['#5a6a62', '#74867a', '#94a498', '#c0ccc0']],
  mulb: [['#467e3c', '#62a048', '#88c058', '#bce07c'], ['#2f6e3c', '#458c44', '#66aa50', '#98cc6c'], ['#8a7424', '#b49a30', '#d8c048', '#f2e484'], ['#5a6a4a', '#74865a', '#94a474', '#c0ccA0'.toLowerCase()]],
  birch: [['#6aa040', '#8cc050', '#b0dc68', '#dcf498'], ['#4f9440', '#6cb44a', '#94d05c', '#c4ec84'], ['#b8801e', '#dca42c', '#f4c848', '#fcec94'], null],
  white: [['#6e9a78', '#8cb68e', '#b0d0a6', '#dcecc8'], ['#54866a', '#70a480', '#94c096', '#c4dcb8'], ['#a88a50', '#c8aa66', '#e0c884', '#f6e8b4'], ['#70808a', '#8c9ca4', '#b0bec4', '#dce6ea']],
  south: [['#2f7a48', '#449a50', '#68b85c', '#a4dc7c'], ['#2a6e48', '#3a8a50', '#58a858', '#90cc70'], ['#4a7434', '#689440', '#90b450', '#c4d878'], ['#3a6a58', '#4c8468', '#6ca07e', '#a4c8a4']],
  bush: [['#3f7e46', '#569c4e', '#7cbc5e', '#b4de84'], ['#2f6a46', '#40864e', '#5ca45a', '#8ec672'], ['#8a4428', '#b86a30', '#dc963e', '#f4c86c'], ['#4a5c5a', '#62766e', '#82968a', '#b0c0b0']],
  sea: [['#547a3c', '#709a48', '#98bc5c', '#ccdf88'], ['#4a7238', '#649044', '#8ab256', '#bcd47c'], ['#7a7430', '#9c963c', '#c0b850', '#e4da84'], ['#5a6e5a', '#768a70', '#98aa8c', '#c4d0b4']],
  red: [['#8e2a34', '#c04238', '#e86a44', '#ffa468'], ['#862432', '#b43634', '#de5c40', '#ff9460'], ['#8a3022', '#c0502a', '#ec8038', '#ffc068'], ['#702a3a', '#94404a', '#ba6464', '#dca49c']],
  maple: [['#9a3030', '#cc4c34', '#ee7c44', '#ffb86c'], ['#90282e', '#c04032', '#e4683e', '#ffa45e'], ['#8a2420', '#c03a28', '#e86032', '#ffa050'], ['#782a34', '#a04040', '#c66454', '#e8a48c']]
};
const zdL = (k) => ZDL[k][SEASON];
const ZDB = { brown: ramp('#8e6444'), grey: ramp('#86786e'), dark: ramp('#5e4c50'), ash: ramp('#62505a'), pale: ramp('#a08c78'), bone: ramp('#7c6c62') };
// 樹幹：左亮右暗、腳下張開的根、樹冠落下來的影
function zdTrunk(g, cx, y, w, by, T, shade1) {
  const x = cx - (w >> 1); ccL(g, (q) => { for (let j = y; j <= by; j++) { const k = by - j < 3 ? 3 - (by - j) >> 1 : 0, W = w + k * 2; for (let i = 0; i < W; i++) { const u = (i + .5) / W; R(q, T[u < .3 ? 3 : u < .7 ? 2 : 1], x - k + i, j, 1, 1); } } R(q, T[1], x - 2, by, 1, 1); R(q, T[1], x + w + 1, by, 1, 1); }); if (shade1) R(g, T[0], x, y, w, shade1); R(g, T[1], x + (w >> 1), y + (by - y) * .55 | 0, 1, 2); R(g, T[4], x, y + shade1 + 1, 1, 2);
}
// 樹冠：dcCrown 疊兩層，頂上零星幾片反光的葉
function zdCrown(g, L, C, s) { dcCrown(g, g.canvas.width, g.canvas.height, L, C, s); const hi = shade(C[3], 1.1); for (let i = 0; i < L.length; i++) { const [a, b, r] = L[i]; if (r > 3) { R(g, hi, Math.round(a - r * .45), Math.round(b - r * .55), 2, 1); R(g, hi, Math.round(a - r * .1), Math.round(b - r * .7), 1, 1); } } }
const zdFruit = (g, P, c, o) => { for (const [x, y] of P) { R(g, o, x, y, 3, 3); R(g, c[0], x, y, 2, 2); R(g, c[1], x, y, 1, 1); } };
const zdBloom = (g, P, c, m) => { for (const [x, y] of P) { R(g, c, x - 1, y, 3, 1); R(g, c, x, y - 1, 1, 3); R(g, m, x, y, 1, 1); } };
// 枯枝：B 一枝 [[點…], 起頭粗, 尾巴粗]；座標照 20×30 畫，縮放到自己的大小
const ZD_BR = [
  [[[[10, 28], [10, 18], [9, 12]], 6, 4], [[[10, 15], [5, 10], [4, 4]], 3, 1], [[[9, 13], [12, 7], [11, 2]], 3, 1], [[[11, 15], [16, 11], [17, 5]], 3, 1], [[[5, 9], [2, 8]], 1, 1], [[[15, 11], [18, 11]], 1, 1], [[[12, 7], [15, 4]], 1, 1]],
  [[[[10, 28], [11, 20], [8, 14], [9, 9]], 6, 3], [[[9, 10], [13, 5], [18, 6], [18, 9]], 3, 1], [[[9, 10], [6, 5], [7, 2]], 2, 1], [[[10, 17], [15, 14], [17, 15]], 2, 1], [[[13, 5], [14, 2]], 1, 1], [[[8, 13], [3, 12], [2, 9]], 2, 1]],
  [[[[10, 28], [10, 17]], 7, 6], [[[8, 18], [6, 12], [3, 9], [3, 5]], 4, 1], [[[12, 18], [14, 11], [13, 6], [15, 2]], 4, 1], [[[6, 12], [8, 8]], 1, 1], [[[14, 11], [17, 9], [17, 6]], 2, 1], [[[13, 7], [10, 4]], 1, 1]],
  [[[[9, 28], [9, 20], [12, 13], [11, 8]], 6, 3], [[[11, 9], [7, 6], [3, 7], [2, 11], [4, 12]], 3, 1], [[[11, 9], [13, 4], [12, 1]], 2, 1], [[[12, 14], [16, 12], [18, 8]], 2, 1], [[[9, 20], [5, 17], [4, 14]], 2, 1]]
];
function zdBare(g, v, T, o = {}) {
  const W = g.canvas.width, H = g.canvas.height, kx = W / 20, ky = H / 30, m = o.flip, X = (x) => (m ? W - 1 - x * kx : x * kx), S = ZD_BR[v % 4], P = (x, y) => [Math.round(X(x) + (o.lean || 0) * (28 - y) * .3), Math.round(y * ky)];
  zdSh(g, Math.round(X(10)), H - 3, W - 5 | 0);
  ccL(g, (q) => { for (const [L, a, b] of S.slice().reverse()) dbLimb(q, L.map(([x, y]) => P(x, y)), a > 4 ? a - 1 : a > 2 ? a - .6 : a, b > 2 ? b - .6 : b, T); const [cx, cy] = P(S[0][0][0][0], 27); for (const [a, b] of [[-4, 1], [4, 1], [-2, 2], [2, 2]]) dbLimb(q, [[cx, cy - 3], [cx + a, cy + b - 1]], 3, 2, T); });
  const [hx, hy] = P(S[0][0][0][0], 21); R(g, T[0], hx - 1, hy, 2, 3); R(g, OUT, hx, hy, 1, 2); R(g, T[4], hx - 2, hy + 4, 1, 2);
  return S.slice(1).map(([L]) => P(...L[L.length - 1]));
}
// 針葉樹：k 層圓鼓鼓的枝，一層一層壓著；sn 每層頂上多少雪（0–1）
function zdConifer(g, o) {
  const W = g.canvas.width, H = g.canvas.height, cx = W / 2 - .5 + (o.cx || 0), C = o.C, ed = shade(C[0], .62), n = o.k, y1 = H - 6, y0 = o.top || 1, hg = (y1 - y0) / (n * .72 + .28);
  zdSh(g, W >> 1, H - 3, Math.min(W - 2, o.w * 2 - 2 | 0)); zdTrunk(g, W >> 1, H - 9, 3, H - 3, ZDB.brown, 3);
  for (let i = n - 1; i >= 0; i--) {
    const a = y0 + i * hg * .72, b = Math.min(y1, a + hg), hw1 = o.w * (o.taper + (1 - o.taper) * (i + 1) / n), sg = i === 0 ? o.sway || 0 : 0;
    for (let y = Math.floor(a); y <= b; y++) { const t = (y - a) / (b - a), hw = Math.max(.7, Math.pow(t, o.pw || .7) * hw1 - (t > .85 ? (t - .85) * 7 : 0)), c0 = cx + sg * (1 - t);
      for (let x = Math.ceil(c0 - hw); x <= c0 + hw; x++) { const w3 = (x + i * 2 + 40) % 5, lip = b - y < (w3 < 3 ? 1.6 : .8); if (b - y < 1 && w3 > 2) continue; const u = (x - c0) / hw, q = u + t * .7 + (h2(x >> 1, y >> 1, o.s + i) - .5) * .5, e = x - 1 < c0 - hw || x + 1 > c0 + hw || y === Math.floor(a) && i === 0 || b - y < 1;
        let c = e ? ed : lip ? C[0] : q < -.3 ? C[3] : q < .42 ? C[2] : C[1]; if (o.sn && !e && t < o.sn + (h2(x >> 1, i, o.s + 9) - .5) * .28 && (i === 0 || t > .12 || Math.abs(u) > .5)) c = q < .5 ? '#f8fcff' : '#cfdeea'; R(g, c, x, y, 1, 1); } }
  }
}
// 圓石一塊：平底、上圓；T 五階
function zdBoulder(g, cx, by, rx, h, T, s) {
  ccL(g, (q) => { for (let y = Math.floor(by - h); y < by; y++) for (let x = Math.floor(cx - rx); x < cx + rx; x++) {
    const a = (x + .5 - cx) / rx, b = (by - y - .5) / h, w = Math.pow(Math.abs(a), 2.4) + Math.pow(Math.max(0, b), 2.2); if (w > 1 || b < .12 && Math.abs(a) > .9) continue;
    const l = a * .55 - b * 1.25 + .72 + (h2(x >> 1, y >> 1, s) - .5) * .2; R(q, T[l < -.42 ? 4 : l < -.02 ? 3 : l < .52 ? 2 : l < .86 ? 1 : 0], x, y, 1, 1); } });
  if (rx > 3.4) { const x = Math.round(cx + rx * .15), y = Math.round(by - h * .55); R(g, T[1], x, y, 1, 2); R(g, T[1], x + 1, y + 2, 1, 1); R(g, T[4], x + 1, y, 1, 1); if (h2(s, 3, 9201) < .5) { R(g, T[1], Math.round(cx - rx * .5), Math.round(by - h * .3), 2, 1); } }
}
const ZD_RS = [[[8, 13, 6.4, 9]], [[11.6, 13, 3.6, 5], [6, 13, 4.8, 8]], [[8, 13, 7, 6]], [[4.4, 13, 3.4, 5], [10.2, 13, 4.8, 10]], [[8, 12, 5, 9], [3.6, 13, 2.6, 3.6], [12.8, 13.4, 2.6, 3]], [[7.4, 13, 5, 11], [12.6, 13.4, 2.4, 3.4]]];
// 一組石頭：k 縮放到這張圖的高；o.moss 苔兩色、o.snow 雪帽、o.grass 腳邊的草
function zdRocks(g, v, T, o = {}) {
  const H = g.canvas.height, dy = H - 16 + (o.dy || 0), k = Math.min(1, (H - 3) / 12); zdSh(g, 8, H - 3, 14);
  const B = ZD_RS[v % 6].map(([x, y, a, h]) => [x, H - 2 - (14 - y) , a, h * k]);
  for (const [x, y, a, h] of B.slice().sort((p, q) => q[3] - p[3])) zdBoulder(g, x, y, a, h, T, v * 7 + (x | 0));
  const M = B.slice().sort((p, q) => q[3] - p[3])[0], tx = Math.round(M[0] - M[2] * .5), ty = Math.round(M[1] - M[3]);
  if (o.moss) { const w = Math.max(3, M[2] | 0); R(g, o.moss[1], tx + 1, ty, w, 1); R(g, o.moss[1], tx, ty + 1, w + 1, 1); R(g, o.moss[0], tx, ty + 2, w - 1, 1); R(g, o.moss[0], tx + 1, ty + 3, 1, 1); R(g, o.moss[0], tx + w - 1, ty + 2, 1, 2); }
  if (o.snow) for (const [x, y, a, h] of B) { for (let i = -a + 1; i < a - 1; i++) { const e = Math.pow(1 - Math.pow(Math.abs(i / a), 2.4), 1 / 2.2) * h, X = Math.round(x + i), Y = Math.round(y - e), d = 1 + (h * .24 | 0) + (h2(X, v, 9202) * 2 | 0); R(g, '#ffffff', X, Y, 1, d); R(g, '#c4d6e6', X, Y + d, 1, 1); } }
  if (o.grass) for (const x of [1, 13]) { R(g, o.grass[0], x, H - 5, 1, 3); R(g, o.grass[1], x + 1, H - 4, 1, 2); }
  return M;
}
const zdMoss = () => (SEASON === 3 ? 0 : SEASON === 2 ? ['#7a7a34', '#b0a84c'] : ['#4e8a48', '#8cc860']);
// 灌木：一叢 3–4 團
const ZD_BS = [[[4.6, 8.6, 3.8], [11.4, 8.4, 3.9], [8, 5.6, 4.6], [8, 9.2, 3.6]], [[4.8, 8, 4.2], [11.4, 6.8, 4.4], [8.4, 9.2, 3.6]], [[8, 6.4, 5.4], [3.8, 9.4, 3], [12.2, 9.6, 2.8]], [[4.4, 6.8, 4], [10.6, 8, 4.8], [6, 9.6, 3]]];
const zdBush = (g, v, C, s) => { zdSh(g, 8, g.canvas.height - 3, 13); zdCrown(g, ZD_BS[v % 4], C, s + v); };

// 針葉
const zdPineC = (v) => [['#1f5048', '#2e6e54', '#439064', '#7cbc7c'], ['#24544a', '#33745c', '#4a946c', '#84c088'], ['#2a5a3e', '#3c7a48', '#569a56', '#90c470'], ['#1e4c50', '#2c6860', '#408874', '#78b494']][v % 4];
zdDef('PINE', 4, (g, v, f) => zdConifer(g, { C: zdPineC(v), k: [3, 4, 3, 3][v], w: [9, 8.6, 9.4, 7.6][v], top: [1, 0, 4, 2][v], taper: [.3, .28, .42, .3][v], s: 300 + v, sway: f ? .8 : 0, sn: SEASON === 3 ? .42 : 0 })); ZDT.PINE.fn.ms = 1300;
zdDef('GY2_PINE', 4, (g, v) => { const s = SEASON === 3 ? .42 : 0; zdConifer(g, { C: zdPineC(v), k: 2 + (v & 1), w: [10, 9.6, 10.4, 8.4][v], top: [2, 1, 6, 1][v], taper: .5, pw: .55, s: 320 + v, sn: s }); });
zdDef('SW3_PINE', 4, (g, v) => zdConifer(g, { C: ['#1f4c52', '#2c6864', '#408878', '#78b498'].map(c => shade(c, 1 + v * .03)), k: [2, 3, 2, 2][v], w: [9, 8.4, 9.4, 7.4][v], top: [1, 0, 4, 2][v], taper: .46, pw: .58, s: 340 + v, sn: .5 }));
zdDef('DH_SPRUCE', 4, (g, v) => zdConifer(g, { C: ['#1c4a48', '#286458', '#3a846c', '#70b08c'].map(c => shade(c, 1 + v * .03)), k: [4, 3, 4, 3][v], w: [10.4, 10, 8.8, 9.6][v], top: [0, 3, 1, 7][v], taper: .26, s: 360 + v, sn: .5 }));

// 枯樹
zdDef('DEADTREE', 4, (g, v) => { zdBare(g, v, ZDB.grey); if (SEASON < 2) { const [c0, c1] = SEASON ? ['#4e8a48', '#8cc860'] : ['#5a9a4c', '#a8dc78']; R(g, c0, 8, 25, 3, 1); R(g, c1, 8, 24, 2, 1); } });
zdDef('NH_DEADTREE', 4, (g, v) => { const T = ZDB.dark, tip = zdBare(g, v, T, { lean: .2 }); if (v === 1) { const [x, y] = tip[0]; R(g, '#c8402e', Math.min(12, x - 2), y + 1, 3, 1); R(g, '#e8705a', Math.min(12, x - 2), y + 2, 1, 4); R(g, '#c8402e', Math.min(13, x - 1), y + 2, 1, 3); } }, 1);
zdDef('KL_DEADTREE', 4, (g, v) => { const tip = zdBare(g, v, ZDB.pale, { flip: v > 1 }); for (const [x, y] of tip.slice(0, 2)) { R(g, '#b84a3c', x, y + 1, 1, 3); R(g, '#e88468', x, y + 1, 1, 1); } }, 1);
zdDef('ZZ_DEADTREE', 4, (g, v) => { const tip = zdBare(g, v, ZDB.grey), C = SEASON === 3 ? ['#5c6a50', '#8a9878'] : SEASON === 2 ? ['#76703a', '#a89c50'] : ['#4c7a44', '#84b058']; tip.forEach(([x, y], i) => { const n = 5 + (h2(i, v, 9210) * 6 | 0); for (let j = 0; j < n; j++) R(g, C[j < 2 || j % 3 === 0 ? 1 : 0], x + (j % 4 === 3 ? 1 : 0), y + 1 + j, 1, 1); if (i & 1) R(g, C[0], x - 1, y + 2, 1, n >> 1); }); R(g, C[1], 9, 29, 4, 1); R(g, C[0], 9, 30, 5, 1); }, 1);
zdDef('YZU_DEADTREE', 4, (g, v) => { const tip = zdBare(g, v, ZDB.ash, { flip: v === 2 }); tip.forEach(([x, y], i) => { if (i > 3) return; R(g, '#c8402a', x, y, 2, 2); R(g, '#ffb850', x, y, 1, 1); }); const [a, b] = [9 + (v & 1), 17]; R(g, '#e8662a', a, b, 1, 3); R(g, '#ffc860', a, b + 1, 1, 1); });
zdDef('DH_BARE', 4, (g, v) => { zdBare(g, v, ZDB.dark, { flip: v === 1 }); snowCap(g.canvas, 77 + v); snowCap(g.canvas, 90 + v); for (const [x, w] of [[5, 5], [12, 5]]) { R(g, '#ffffff', x, 29, w, 1); R(g, '#c4d6e6', x - 1, 30, w + 2, 1); } });
// 停鴉的枯樹：枝頭三隻圓滾滾的鴉，第二格轉頭
zdDef('SW3_CROWTREE', 4, (g, v, f) => { const tip = zdBare(g, v, ZDB.bone), K1 = ['#24223a', '#2e2c48', '#38365a', '#4c4a74', '#5c5a88']; tip.slice(0, 3).forEach(([x, y], i) => { const X = clamp(x, 3, 16), Y = Math.max(5, y), d = (i + f) & 1 ? 1 : -1; ccL(g, (q) => { R(q, K1[2], X - 1 + d, Y - 3, 3, 3); R(q, K1[3], X - 1 + d, Y - 3, 2, 1); R(q, K1[2], X - 2, Y - 1, 4, 3); R(q, K1[3], X - 1, Y - 1, 2, 1); R(q, K1[1], X - 1, Y + 1, 3, 1); R(q, K1[1], d > 0 ? X - 4 : X + 2, Y + 1, 2, 1); }); R(g, '#ffffff', X + d, Y - 2, 1, 1); R(g, '#f8b838', X + (d > 0 ? 3 : -3), Y - 2, 1, 1); }); }, 1);

// 闊葉
const ZD_CR = [[[-4.6, 3.4, .52], [4.6, 3, .52], [0, -2, .66], [0, 4.4, .6]], [[-4, 4, .5], [4.4, 1.4, .58], [-2.4, -2.6, .56], [1, 5, .56]], [[0, -4, .56], [-3.4, 1, .56], [3.8, 1.6, .56], [0, 5, .62]], [[-5, 1, .5], [0, -2.6, .62], [5, 1.6, .5], [-1.6, 5, .56], [3, 5, .5]]];
// cx、cy、r：樹冠的中心與大小；四種輪廓
const zdBlobs = (v, cx, cy, r) => ZD_CR[v % 4].map(([x, y, k]) => [cx + x * r / 8.4, cy + y * r / 8.4, k * r]);
zdDef('QK_YAN', 4, (g, v) => { zdSh(g, 10, 25, 13); zdTrunk(g, 10, 16, 3, 25, ZDB.brown, 3); zdCrown(g, zdBlobs(v, 10, 9.6, 9), zdL('oak'), 400 + v); if (SEASON !== 3) (SEASON ? zdFruit : (g, P) => zdBloom(g, P, '#fff0f4', '#f8c84a'))(g, [[4, 9], [10, 4], [13, 11], [8, 13], [15, 6]].slice(v & 1), ['#c03a68', '#ff9cb8'], '#5e1c3c'); }, 1);
zdDef('FSG_MULB', 4, (g, v) => { zdSh(g, 8, 21, 11); zdTrunk(g, 8, 14, 3, 21, ZDB.brown, 2); zdCrown(g, zdBlobs(v, 8, 8, 7.4), zdL('mulb'), 410 + v); if (SEASON === 1 || SEASON === 0) for (const [x, y] of [[4, 8], [9, 5], [11, 10], [7, 12]].slice(v & 1)) { R(g, SEASON ? '#4c1e54' : '#a8386c', x, y, 2, 3); R(g, SEASON ? '#9a5cb0' : '#f088a4', x, y, 1, 1); } }, 1);
zdDef('ZN2_GUI', 4, (g, v) => { zdSh(g, 8, 27, 11); zdTrunk(g, 8, 17, 3, 27, ZDB.brown, 3); zdCrown(g, zdBlobs(v, 8, 9.4, 7.5).map(([a, b, r]) => [a, b * 1.12 - 1, r]), zdL('south'), 420 + v); if (SEASON !== 3) for (let i = 0; i < 7; i++) { const x = 3 + (h2(i, v, 9220) * 10 | 0), y = 4 + (h2(i, v, 9221) * 13 | 0); R(g, '#f09c2c', x, y, 2, 2); R(g, '#ffe078', x, y, 1, 1); } if (SEASON === 2) for (const x of [2, 6, 12]) R(g, '#f6b83c', x, 28, 1, 1); });
// 白樺、白皮樹：白幹、黑的橫紋、直的一長團葉
const zdBirch = (g, v, C, top, w) => { const W = g.canvas.width, H = g.canvas.height, cx = W >> 1, T = ['#6c6c80', '#a4a4b4', '#dcdce0', '#f4f2ee', '#ffffff']; zdSh(g, cx, H - 3, 11); ccL(g, (q) => { ccCyl(q, cx - 2, top + 4, 3, H - 6 - top, T); R(q, T[3], cx - 3, H - 3, 5, 1); if (!C) { dbLimb(q, [[cx, top + 9 - (v & 1) * 3], [cx - 5, top + 3 - (v & 1)], [cx - 5 + (v >> 1), top]], 2, 1, T); dbLimb(q, [[cx, top + 5 + (v & 1) * 4], [cx + 4, top + 2 + (v & 1) * 2], [cx + 5, top - 1 < 1 ? 1 : top - 1]], 2, 1, T); dbLimb(q, [[cx, top + 5], [cx - 1, top + 1 < 1 ? 1 : top]], 2, 1, T); } }); for (let i = 0, y = H - 7; y > top + (C ? 15 : 5); y -= 4, i++) R(g, '#4a4458', cx - 2 + ((i + v) & 1), y, 2, 1); if (C) zdCrown(g, [[[cx - 2.6, 12, w * .56], [cx + 2.6, 11, w * .56], [cx, 6, w * .62], [cx, 14, w * .56]], [[cx, 5.4, w * .58], [cx - 2.4, 10, w * .6], [cx + 2.6, 13, w * .54]], [[cx + 1.6, 6, w * .6], [cx - 2.8, 9, w * .52], [cx + .6, 13, w * .64]], [[cx, 5, w * .5], [cx + 1.4, 9, w * .62], [cx - 1.6, 14, w * .62]]][v % 4], C, 430 + v); };
zdDef('GY2_BIRCH', 4, (g, v) => zdBirch(g, v, zdL('birch'), 2, 8.4), 1);
zdDef('SS3_TREE', 4, (g, v) => zdBirch(g, v, zdL('white'), 2, 7.4), 1);
// 迷穀：黑紋的幹、會亮的四瓣白花（四格輪流亮）
zdDef('ZY_MIGUT', 4, (g, v, f) => { zdSh(g, 8, 31, 11); zdTrunk(g, 8, 17, 4, 31, ramp('#6e6a64'), 3); for (const y of [22, 25, 28]) R(g, OUT, 6, y, 3, 1); zdCrown(g, zdBlobs(v, 8, 9.6, 7.6).map(([a, b, r]) => [a, b * 1.1 - .8, r]), SEASON === 2 ? ['#3c5a40', '#52744a', '#74925a', '#a8b87c'] : ['#1f4a48', '#2e6458', '#44826a', '#7cb088'], 440 + v); [[4, 7], [10, 5], [7, 11], [12, 12], [3, 14]].slice(SEASON === 3 ? 3 : v & 1).forEach(([x, y], i) => zdBloom(g, [[x, y]], (i + f) % 4 ? '#eef4dc' : '#ffffff', (i + f) % 4 ? '#f0d470' : '#ffe890')); }); ZDT.ZY_MIGUT.fn.ms = 420;
// 老槐：合抱的幹、一大片雲一樣的冠；夏天一串串白花，冬天只剩枝
zdDef('XK_HUAI', 1, (g, v) => { zdSh(g, 16, 41, 26); zdTrunk(g, 16, 22, 8, 41, ZDB.brown, 4); if (SEASON === 3) { const T = ZDB.brown; ccL(g, (q) => { for (const [P, a, b] of [[[[16, 24], [8, 16], [3, 13]], 4, 1], [[[16, 24], [24, 15], [29, 13]], 4, 1], [[[16, 22], [13, 10], [10, 4]], 4, 1], [[[16, 22], [20, 9], [22, 3]], 4, 1], [[[10, 17], [7, 9]], 2, 1], [[[23, 16], [27, 8]], 2, 1], [[[16, 31], [16, 20]], 7, 6]]) dbLimb(q, P, a, b, T); }); R(g, T[3], 13, 31, 3, 1); R(g, T[2], 15, 31, 3, 1); R(g, T[1], 18, 31, 2, 1); } R(g, ZDB.brown[0], 15, 32, 3, 4); R(g, OUT, 16, 33, 1, 2); if (SEASON === 3) return; zdCrown(g, [[7, 17, 6.4], [25, 17, 6.4], [9, 9.6, 7], [23, 9, 7], [16, 7, 6.8], [16, 16, 8.6], [11, 21, 4.6], [21.4, 21, 4.6]], zdL('oak'), 450); if (SEASON < 2) for (let i = 0; i < 9; i++) { const x = 4 + i * 3, y = 11 + (h2(i, 1, 9222) * 11 | 0); R(g, '#fffbe8', x, y, 1, 3); R(g, '#e8f0c0', x + 1, y + 1, 1, 1); } R(g, '#c8402e', 13, 30, 7, 1); R(g, '#ff8a6a', 13, 30, 3, 1); R(g, '#c8402e', 19, 31, 1, 3); }, 1);
// 竹：粗細不一的竿、兩節一段、頂上一簇一簇的葉
const zdBamboo = (g, v, T, C, dense) => { const H = g.canvas.height; zdSh(g, 8, H - 3, 14); const S = [[2, 6, 3], [6, 2, 3], [10, 5, 3], [13, 9, 2]]; if (dense) S.splice(2, 0, [8, 11, 2]);
  S.forEach(([x, y, w], i) => { const X = x + (i + v) % 2 - (x > 11 ? 1 : 0), Y = y + (h2(i, v, 9230) * 6 | 0), t = i === 3 || dense && i === 2 ? [T[0], T[0], T[1], T[2], T[3]] : T; ccL(g, (q) => { ccCyl(q, X, Y, w, H - 3 - Y, t); }, '#24503c'); for (let y1 = H - 6 - i * 2; y1 > Y + 3; y1 -= 6) { R(g, T[0], X, y1, w, 1); R(g, T[4], X, y1 + 1, w - 1, 1); } });
  const lf = (x, y, d, c, e) => { R(g, e, x, y - 1, 1, 1); for (let i = 0; i < 4; i++) { R(g, e, x + i * d, y + (i >> 1) + 1, 1, 1); R(g, c, x + i * d, y + (i >> 1), 1, 1); } }; for (const [a, b, r] of [[4, 6, 3.4], [11.4, 4.8, 3.6], [8, 10, 3.2]]) dcCrown(g, 16, H, [[a + (v & 1), b + (v >> 1 & 1) * 2, r], [a - 1 + (v & 1) * 2, b + 2.4, r * .8]], C, 600 + v); for (let i = 0; i < 6; i++) { const x = clamp(3 + (h2(i, v, 9231) * 11 | 0), 4, 11), y = 4 + (i * 1.7 | 0) + (h2(i, v, 9232) * 3 | 0), d = i & 1 ? 1 : -1; lf(x, y, d, C[i & 1 ? 3 : 2], C[0]); } };
const zdBamC = () => (SEASON === 2 ? [ramp('#a0a044'), ['#6e7030', '#98983c', '#bcb850', '#e0d878']] : SEASON === 3 ? [ramp('#6a9468'), ['#3e6450', '#568068', '#7ca488', '#b4d0b8']] : [ramp(SEASON ? '#64a450' : '#7cb858'), ['#2c6a40', '#44904c', '#6cb85c', '#a8e080']]);
zdDef('DS_BAMBOO', 4, (g, v) => zdBamboo(g, v, ...zdBamC(), 0), 1); zdDef('ZN2_BAMBOO', 4, (g, v) => zdBamboo(g, v + 5, ...zdBamC(), 1));
zdDef('DS_SAPLING', 3, (g, v) => { zdSh(g, 8, 19, 12); ccL(g, (q) => ddBall(q, 8, 19, 5.4, 1.8, ramp('#a07a50'))); ccL(g, (q) => ccCyl(q, 7, 9, 2, 10, CCT.wd)); zdCrown(g, [[[8, 9, 4.6], [8, 4.8, 3.4]], [[5.4, 8.6, 3.6], [10.6, 8.2, 3.6], [8, 4.8, 3.8]], [[7, 5, 3.6], [9.2, 8.8, 4.2]]][v], zdL('south'), 460 + v); ccL(g, (q) => ccCyl(q, 12, 8, 2, 11, DDT.st)); R(g, '#e05a44', 8, 14, 5, 1); R(g, '#ff9a80', 8, 14, 2, 1); }, 1);

// 灌木、草、花
zdDef('BUSH', 4, (g, v) => { zdBush(g, v, zdL('bush'), 470); if (v === 1 && SEASON < 2) zdBloom(g, [[5, 7], [11, 5], [9, 9]], SEASON ? '#fff6e0' : '#ffc4d8', '#f4c040'); if (v === 3 && SEASON === 2) zdFruit(g, [[5, 6], [10, 7], [8, 4]], ['#d83c34', '#ff9a7a'], '#6e1c28'); });
zdDef('YZU_REDBUSH', 4, (g, v) => { zdBush(g, v, zdL('red'), 480); for (const [x, y] of [[4, 6], [10, 4], [8, 9]].slice(v & 1)) R(g, '#ffe08a', x, y, 1, 1); });
zdDef('QK_MAPLES', 4, (g, v) => { zdBush(g, v, zdL('maple'), 490); for (const [x, y] of [[3, 7], [7, 4], [11, 6], [8, 9]].slice(v & 1)) { R(g, '#ffd070', x, y, 1, 1); R(g, '#ffb050', x + 1, y + 1, 1, 1); } if (v > 1) R(g, '#e86a3a', v === 2 ? 1 : 13, 12, 2, 1); });
zdDef('QG_SHRUB', 4, (g, v) => { zdBush(g, v, zdL('sea'), 500); for (const [x, y] of [[4, 8], [8, 3], [12, 7]]) { const c = zdL('sea'); R(g, c[3], x, y - 2, 1, 3); R(g, c[3], x + 1, y - 1, 1, 1); } if (v === 2 && SEASON < 2) zdBloom(g, [[5, 5], [10, 8]], '#ffe07a', '#e89030'); });
zdDef('ZY_SHRUB', 4, (g, v) => { zdBush(g, v, zdL('south'), 510); if (SEASON !== 3) zdBloom(g, [[[4, 7], [9, 4], [11, 9]], [[6, 5], [12, 6]], [[8, 5], [4, 9], [12, 9]], [[5, 5], [10, 7]]][v], SEASON === 2 ? '#d8a8e0' : '#f4c8f0', '#f8d860'); });
zdDef('SE_TEA', 3, (g, v) => { zdSh(g, 8, 13, 11); zdTrunk(g, 8, 10, 2, 13, ZDB.brown, 1); zdCrown(g, zdBlobs(v, 8, 6.6, 6.4), zdL('south'), 520 + v); for (const [x, y] of [[5, 4], [9, 2], [11, 6], [7, 8]]) { R(g, '#c8ec90', x, y, 1, 2); R(g, '#e8fcb8', x, y, 1, 1); } if (SEASON > 1) zdBloom(g, [[6, 6], [11, 8]], '#ffffff', '#f0b840'); }, 1);
// 野花：四朵一叢，花有大小、有葉；秋天結籽，冬天枯梗
zdDef('FLOWER', 8, (g, v) => {
  const C = [['#f0604e', '#ffb0a0'], ['#f8cc48', '#fff2a8'], ['#ffffff', '#ffe6ec'], ['#b884e4', '#e4c8ff'], ['#74b0f0', '#cce6ff'], ['#f490b4', '#ffd4e2'], ['#f89a40', '#ffd8a0'], ['#f8f4e0', '#ffffff']][v], gr = SEASON === 2 ? ['#77763a', '#aca452'] : ['#3f8040', '#74b454'];
  for (let i = 0; i < 4; i++) { const x = 2 + (i % 2) * 7 + (h2(i, v, 9240) * 4 | 0), y = 2 + (i >> 1) * 6 + (h2(i, v, 9241) * 4 | 0);
    if (SEASON === 3) { R(g, '#8a7454', x + 1, y + 1, 1, 4); R(g, '#c8b48c', x + 1, y, 1, 1); R(g, '#8a7454', x, y + 3, 1, 1); continue; }
    R(g, 'rgba(24,40,20,.22)', x - 1, y + 5, 4, 1); R(g, gr[0], x + 1, y + 2, 1, 3); R(g, gr[1], x, y + 4, 1, 1); R(g, gr[1], x + 2, y + 3, 1, 1);
    if (SEASON === 2 && i > 1) { R(g, '#a87c40', x, y, 3, 2); R(g, '#d8b068', x, y, 2, 1); continue; }
    if (i === 3) { R(g, C[0], x + 1, y + 1, 1, 1); R(g, C[1], x + 1, y, 1, 1); continue; }
    R(g, C[0], x, y, 3, 3); R(g, C[1], x, y, 1, 1); R(g, C[1], x + 2, y, 1, 1); R(g, v === 1 ? '#e08a28' : '#ffe06a', x + 1, y + 1, 1, 1);
  }
});
// 蘆葦：彎彎的葉、胖胖的蒲棒；秋冬換成白絮
zdDef('REED', 5, (g, v) => {
  const C = [['#4f8a48', '#76b058', '#a8d47c'], ['#457c44', '#669e50', '#96c468'], ['#8e7a38', '#b8a04c', '#e0cc78'], ['#a08c60', '#c4b084', '#e8dab0']][SEASON]; zdSh(g, 8, 20, 13);
  for (let i = 0; i < 7; i++) { const x = 1 + i * 2 + (h2(i, v, 9250) * 2 | 0), h = 8 + (h2(i, v, 9251) * 8 | 0), d = i < 3 ? -1 : 1; for (let j = 0; j < h; j++) { const X = clamp(x + (j > h * .55 ? Math.round((j - h * .55) * .45) * d : 0), 0, 15); R(g, C[j > h * .7 ? 2 : j < 3 ? 0 : 1], X, 20 - j, 1, 1); if (j < h * .4) R(g, C[0], X + 1, 20 - j, 1, 1); } }
  for (let i = 0; i < 2 + (v & 1); i++) { const x = 3 + i * 5 - (v === 4 ? 1 : 0), y = 2 + (h2(i, v, 9252) * 5 | 0); R(g, C[0], x + 1, y + 4, 1, 16 - y); if (SEASON > 1) { ccL(g, (q) => { R(q, '#e8dcc0', x, y + 1, 3, 5); R(q, '#fffaf0', x, y, 2, 3); }, '#9a8460'); } else { ccL(g, (q) => { R(q, '#a4683c', x, y + 1, 3, 5); R(q, '#d09458', x, y + 1, 1, 4); R(q, '#74442c', x + 2, y + 2, 1, 4); }); R(g, C[2], x + 1, y - 1 < 0 ? 0 : y - 1, 1, 1); } }
});
zdDef('DS_WITHER', 3, (g, v) => { zdSh(g, 8, 9, 12); for (let i = 0; i < 7; i++) { const x = 2 + i * 2, h = 4 + (h2(i, v, 9253) * 5 | 0), d = i < 3 ? -1 : i > 3 ? 1 : 0; for (let j = 0; j < h; j++) R(g, ['#8a6c40', '#b8965a', '#e0c488'][j > h - 2 ? 2 : j < 2 ? 0 : 1], clamp(x + (j > 2 ? d : 0) + (j > 5 ? d : 0), 0, 15), 9 - j, 1, 1); if (i % 3 === v) { R(g, '#d8b070', clamp(x + d, 0, 14), 9 - h, 2, 1); } } }, 1);
zdDef('STAKE', 3, (g, v) => { zdSh(g, 8, 11, 13); [[[2, 4], [9, 1]], [[3, 1], [10, 6]], [[1, 6], [6, 0], [11, 4]]][v].forEach(([x, y]) => { ccL(g, (q) => ccCyl(q, x, y + 1, 4, 11 - y, ZDB.brown)); R(g, '#e8c48c', x, y + 1, 4, 1); R(g, '#b88a58', x + 1, y + 1, 2, 1); R(g, '#5a9a50', x, 9, 3, 1); R(g, '#8cc860', x, 8, 2, 1); }); }, 1);

// 石頭
const ZD_STN = ramp('#9c98a8');
zdDef('ROCK', 6, (g, v) => zdRocks(g, v, ZD_STN, { moss: v % 3 === 1 ? 0 : zdMoss(), grass: v % 2 || SEASON === 3 || CUR_MAP === 'sanwei' ? 0 : [GHEX[G.GRASS][0], GHEX[G.GRASS][3]] }));
zdDef('ZY_ROCK', 5, (g, v) => zdRocks(g, v, ramp('#aaa294'), { moss: v & 1 ? zdMoss() : 0, grass: v === 2 && SEASON < 3 ? ['#4c8a44', '#8cc860'] : 0 }), 1);
zdDef('YZU_BOULDER', 5, (g, v) => { const M = zdRocks(g, v, ramp('#6e5c6a')), x = Math.round(M[0]), y = Math.round(M[1] - M[3] * .45); for (const [a, b, c] of [[-2, 0, '#d8482a'], [-1, 1, '#ff9a3c'], [0, 1, '#d8482a'], [1, 2, '#ff9a3c'], [1, 3, '#d8482a']]) R(g, c, x + a, y + b, 1, 1); });
zdDef('ZN2_REDROCK', 5, (g, v) => { const M = zdRocks(g, v, ramp('#c05c40')), y = Math.round(M[1] - M[3] * .36); R(g, '#e8946a', Math.round(M[0] - M[2] * .6), y, Math.max(3, M[2] | 0), 1); if (v === 1 || v === 4) { R(g, '#7a9a3c', 1, 11, 1, 3); R(g, '#b4cc5c', 2, 12, 1, 2); } });
zdDef('DH_BROCK', 5, (g, v) => zdRocks(g, v, ramp('#5a5e76'), { snow: 1 }));
zdDef('QG_ROCK', 5, (g, v) => { const M = zdRocks(g, v, ramp('#5a7480')); R(g, '#f4fbff', 1, 14, 5, 1); R(g, '#d4ecf4', 8, 15, 6, 1); R(g, '#f4fbff', 11, 14, 3, 1); if (v & 1) { const x = Math.round(M[0]) - 2, y = Math.round(M[1] - 4); R(g, OUT, x - 1, y, 4, 3); R(g, '#f8d0b8', x, y, 2, 2); R(g, '#ffffff', x, y, 1, 1); } else { R(g, '#4c8a68', Math.round(M[0] - 2), Math.round(M[1] - M[3]), 4, 1); R(g, '#7cba84', Math.round(M[0] - 2), Math.round(M[1] - M[3]) + 1, 1, 2); } });
zdDef('SS3_ROCK', 5, (g, v) => { zdRocks(g, v, ramp('#d4d4d8')); R(g, '#f8ffff', 1, 14, 5, 1); R(g, '#d8eef4', 9, 15, 6, 1); if (v === 2) { R(g, '#f08a78', 11, 11, 3, 2); R(g, '#ffd0c0', 11, 11, 1, 1); } });
zdDef('GY2_FALLEN', 4, (g, v) => zdRocks(g, [1, 3, 4, 0][v], ramp('#d0b884'), { grass: SEASON === 3 ? 0 : [GHEX[G.GRASS][0], GHEX[G.GRASS][3]] }), 1);
zdDef('ZN2_FROCK', 3, (g, v) => { zdSh(g, 8, 15, 14); zdBoulder(g, 8, 16, [7, 6.6, 7.4][v], [11, 13, 9][v], ramp('#b08a76'), 540 + v); const y = [10, 9, 11][v]; for (const [x, dy, w, h] of [[4, 0, 8, 1], [5, -1, 1, 3], [7, -2, 1, 5], [9, -1, 1, 3], [11, -1, 1, 1], [12, -2, 1, 1], [12, 2, 1, 1], [11, 1, 1, 1], [3, -1, 1, 3]]) R(g, '#fff0d8', x, y + dy, w, h); R(g, '#7a5650', 3, y, 1, 1); });
// 風化石柱：一疊圓石，中間風蝕得細細的
zdDef('NH_STONE', 4, (g, v) => { const T = ramp('#b0a08a'), S = [[[8, 30, 6, 6], [7.4, 25, 4.4, 5], [8.4, 20.6, 5.4, 5.4], [7.8, 15.6, 3.6, 4.6], [8.4, 11.4, 4.4, 5], [8, 7, 2.4, 4]], [[8, 30, 6.4, 7], [8.6, 24, 4, 6], [7.8, 18.6, 5.8, 5], [8.4, 14, 3, 4]], [[8, 30, 5.6, 5.4], [8, 25.4, 3.6, 8], [8, 17.8, 6.6, 5.6], [6.8, 12.6, 4, 4]], [[6.4, 30, 4.8, 9], [11.6, 30, 3.6, 5], [6.8, 21.6, 3.6, 5], [6.4, 17, 4.6, 5], [7, 12.4, 2.6, 4]]][v]; zdSh(g, 8, 29, 14); S.forEach(([x, y, a, h], i) => zdBoulder(g, x, y, a, h, T, 550 + i + v)); if (v & 1) { R(g, T[0], 6, 26, 4, 1); R(g, T[0], 8, 24, 1, 5); } }, 1);
zdDef('HYN_VIGIL', 1, (g) => { zdSh(g, 8, 15, 14); const T = ['#4a86ac', '#74b0d0', '#a4d6ea', '#d0f0fa', '#ffffff']; zdBoulder(g, 8, 16, 6.8, 13, T, 560); ddBall(g, 8, 4.8, 4.8, 1.8, ['#d8f4fc', '#e4f8fe', '#f0fcff', '#ffffff', '#ffffff']); R(g, '#ffffff', 4, 8, 1, 5); R(g, '#ffffff', 5, 10, 1, 2); R(g, '#5c98bc', 9, 9, 1, 3); R(g, '#5c98bc', 10, 11, 1, 2); R(g, '#f4faff', 1, 15, 14, 2); R(g, '#c4d6e6', 2, 17, 12, 1); });

// 採集點：0 可採、1 採過
const zdDug = (g, y) => { zdSh(g, 8, y, 12); ccL(g, (q) => ddBall(q, 8, y, 5, 1.8, ramp('#8a6444'))); };
zdDef('GN_DSXSHEN', 2, (g, v) => { zdSh(g, 8, g.canvas.height - 3, 11); const H = g.canvas.height; zdTrunk(g, 8, H - 8, 3, H - 3, ZDB.brown, 1); zdCrown(g, zdBlobs(3, 8, H - 11, 6.6), zdL('mulb'), 570); if (!v) for (const [x, y] of [[3, -12], [7, -15], [11, -12], [6, -9], [10, -8]]) { R(g, '#4c1e54', x, H + y, 2, 3); R(g, '#a868c0', x, H + y, 1, 1); } }, 0, 1);
zdDef('GN_DSXSUN', 2, (g, v) => { const H = g.canvas.height; zdDug(g, H - 3); for (const [x, h] of [[3, 7], [7, 10], [11, 6]]) { const k = v ? 2 : Math.min(h, H - 4); ccL(g, (q) => { for (let j = 0; j < k; j++) { const w = v ? 3 : Math.min(3, 1 + (j >> 1)); R(q, ['#d8b070', '#b07a48', '#8a5838'][j % 3], x + 1 - (w >> 1), H - 3 - k + j, w, 1); R(q, '#f0d898', x + 1 - (w >> 1), H - 3 - k + j, 1, 1); } }); if (v) R(g, '#f8ecc4', x, H - 5, 3, 1); else R(g, '#8cc860', x + 1, H - 4 - k < 0 ? 0 : H - 4 - k, 1, 1); } }, 0, 1);
zdDef('GN_DSXXUN', 2, (g, v) => { const H = g.canvas.height; zdSh(g, 8, H - 3, 13); ccL(g, (q) => { ccLog(q, 1, H - 7, 13, 5, ZDB.brown); }); ccL(g, (q) => ddBall(q, 13, H - 4.6, 1.8, 2.5, ramp('#d8ac74'))); R(g, '#7ab860', 3, H - 7, 4, 1); if (v) { for (const x of [4, 8]) R(g, '#f0dcb8', x, H - 7, 2, 1); return; } for (const [x, y, r] of [[4, 7.8, 2.4], [9.4, 8.4, 3]]) { R(g, '#f4e4c4', x - 1 | 0, H - y + 1 | 0, 2, 3); ccL(g, (q) => ddBall(q, x, H - y, r, r * .72, ramp('#a86a40'))); R(g, '#ffe0b0', x - 1 | 0, H - y - 1 | 0, 1, 1); } }, 0, 1);
zdDef('HWX_GN_BITTER', 2, (g, v) => { const H = g.canvas.height, C = ['#4a8a78', '#74b498', '#b0dcb8']; zdSh(g, 8, H - 3, 12); for (let i = 0; i < 6; i++) { const x = 2 + i * 2 + (i > 2 ? 1 : 0), h = v ? 3 : 6 + (h2(i, 1, 9254) * 4 | 0), d = i < 3 ? -1 : 1; for (let j = 0; j < h; j++) { R(g, C[j > h - 3 ? 2 : j < 2 ? 0 : 1], clamp(x + (j > 4 ? d : 0), 0, 15), H - 3 - j, 1, 1); if (j & 1) R(g, C[1], x + 1, H - 3 - j, 1, 1); } if (!v && i % 2 === 0) zdBloom(g, [[clamp(x + d, 1, 14), Math.max(1, H - 3 - h)]], '#ffffff', '#f8d048'); } }, 0, 1);

// 牆上另外嵌著的：烽台、西關、裂隙，底下的冰牆由 zdIceCell 畫，這裡只留自己
zdDef('DH_BEACON', 1, (g, v, f) => CCD.DH_BEACON(g, v, f), 0, 1); ZDT.DH_BEACON.fn.ms = 300;
zdDef('DH_WGATE', 1, (g) => {   // 石框圓拱、兩扇鐵皮大門、三道鐵鍊、一把金鎖
  ccL(g, (q) => ccArch(q, 3, 16, 42, 48, ramp('#6a7c96')[2])); for (let y = 24; y < 64; y += 7) for (const x of [3, 41]) { R(g, '#94a8c0', x, y, 4, 1); R(g, '#4a5a78', x, y + 6, 4, 1); }
  ccArch(g, 7, 20, 34, 44, OUT); ccMask(g, (q) => { ccPlank(q, 8, 21, 32, 43, ramp('#4c5670'), 5, 3); for (const y of [30, 46, 60]) { R(q, '#8492ac', 8, y, 32, 1); R(q, '#2c3248', 8, y + 1, 32, 1); for (let x = 10; x < 40; x += 5) R(q, '#d0dcec', x, y, 1, 1); } R(q, OUT, 23, 21, 2, 43); }, (x, y) => { const d = y < 38 ? Math.hypot((x + .5 - 24) / 16, (38 - y) / 17) : 0; return d <= 1 && x > 7 && x < 40; });
  for (const y of [36, 42, 53]) for (let x = 8; x < 40; x += 3) { R(g, OUT, x, y - 1, 3, 4); R(g, (x / 3 | 0) % 2 ? '#c0ccdc' : '#8a98b0', x, y, 2, 2); }
  ccL(g, (q) => { ddBox(q, 20, 41, 8, 8, CCT.gd, 2); R(q, CCT.ir[3], 22, 38, 1, 3); R(q, CCT.ir[3], 25, 38, 1, 3); R(q, CCT.ir[3], 22, 38, 4, 1); }); R(g, OUT, 23, 44, 2, 3); R(g, '#fff4c0', 21, 42, 2, 1);
  for (let x = 6; x < 42; x += 1) { const u = Math.abs(x - 24) / 21, y = 16 + (1 - Math.sqrt(1 - u * u)) * 20 | 0; R(g, '#ffffff', x, y - 1, 1, 2); R(g, '#c4d6e6', x, y + 1, 1, 1); if (x % 6 === 1) { R(g, '#e8f8ff', x, y + 2, 1, 4); R(g, '#a8dcf0', x, y + 6, 1, 1); } }
}, 0, 1);

// 枯柳：枝條一條一條彎下來，尾巴隨風擺（四格）
zdDef('XB_WILLOW', 3, (g, v, f) => {
  const W = g.canvas.width, H = g.canvas.height, C = ['#7a6444', '#b09a60', '#ccb478', '#e8d8a4']; zdBare(g, [0, 2, 3][v], ZDB.brown);
  for (let i = 0; i < 9; i++) { const x0 = 3 + i * (W - 7) / 8, u = Math.abs(i - 4) / 4, y0 = Math.round(7 + u * 3), n = 14 + (h2(i, v, 9260) * 9 | 0) + (u > .6 ? 4 : 0) - (u < .3 ? 5 : 0), sw = Math.sin((f / 4 + i * .13) * Math.PI * 2);
    for (let j = 0; j < n && y0 + j < H - 5; j++) R(g, C[(j + i) % 3 === 0 ? 3 : j % 2 ? 1 : 2], clamp(Math.round(x0 + Math.sign(i - 4) * Math.sin(j / n * 1.8) * 1.6 + sw * (j / n) * (j / n) * 1.6), 0, W - 2), y0 + j, 1, 1); }
}, 1); if (ZDT.XB_WILLOW) ZDT.XB_WILLOW.fn.ms = 480;
// 海棕：一節一節彎的幹、七片大羽葉、兩顆椰子
zdDef('QG_PALM', 3, (g, v, f) => {
  const m = v === 1 ? -1 : 1, tx = 16 + m * [3, 3, 0][v], ty = [12, 12, 10][v], T = ramp('#b08656'), C = SEASON === 2 ? ['#4a7a34', '#6c9c40', '#98c050', '#d0e07c'] : ['#256a48', '#3a8c50', '#5cb05c', '#a0dc7c'], sw = Math.sin(f / 4 * Math.PI * 2) * .8; zdSh(g, 16 - m * 2, 41, 16);
  ccL(g, (q) => { for (let y = ty; y < 42; y++) { const t = (42 - y) / (42 - ty), x = Math.round(16 - m * 3 * (1 - t) + (tx - 16) * t * t), w = y > 39 ? 6 : y > 28 ? 4 : 3; for (let i = 0; i < w; i++) R(q, T[i < 1 ? 4 : i < w - 1 ? 3 - (y % 4 === 0) : 1], x - (w >> 1) + i, y, 1, 1); if (y % 4 === 0) R(q, T[1], x - (w >> 1) + 1, y, w - 1, 1); } });
  for (const [a, l, b] of [[-2.9, 11, 1], [-.25, 11, 1], [-2.3, 11, .7], [-.85, 11, .7], [-1.57, 9, .3], [2.7, 10, 1.1], [.45, 10, 1.1]]) ccL(g, (q) => { for (let i = 1; i <= l; i++) { const t = i / l, x = tx + Math.cos(a) * i, y = ty + Math.sin(a) * i * .75 + b * t * t * 8 + sw * t * t * (a < -1.57 || a > 2 ? 1 : -1), w = t < .2 ? 1 : t < .75 ? 2.6 : 1.4; R(q, C[1], x | 0, y + 1 | 0, 1, Math.ceil(w)); R(q, C[2], x | 0, y | 0, 1, 1); if (i % 3 !== 0) R(q, C[3], x | 0, y - .6 | 0, 1, 1); } }, C[0]);
  for (const x of [-2, 2]) { ccL(g, (q) => ddBall(q, tx + x + .5, ty + 2.5, 1.7, 1.7, ramp('#a06c40'))); }
}); if (ZDT.QG_PALM) ZDT.QG_PALM.fn.ms = 480;

/* 接上去：各區照舊登記，換成這裡的畫法；樣子照座標挑 */
{ const d0 = defObj; defObj = function (id, w, h, variants, frames, fn) { const s = window.ZD_OFF ? null : ZDTO[id]; return s ? d0(id, w, h, Math.max(s.n, s.st ? variants : 0), frames, s.fn) : d0.apply(this, arguments); }; }
{ const V0 = variantOf; variantOf = function (o, x, y, k) { const s = ZDTO[o]; return s && !s.st && !window.ZD_OFF && !NODE_AT[k] ? (h2(x, y, 9200) * s.n) | 0 : V0.apply(this, arguments); }; }
// dsx_food.js 只在載入時登記一次的三種採集點：這裡換掉，開關切換時換回來
const ZDS1 = ['GN_DSXSUN', 'GN_DSXSHEN', 'GN_DSXXUN'].filter((n) => ZDT[n] && OBJSPR[O[n]]).map((n) => { const id = O[n], a = OBJSPR[id], c = a.v[0][0]; defObj(id, c.width, c.height, 2, 1, ZDT[n].fn); return [id, a, Object.assign(OBJSPR[id], { ox: a.ox, oy: a.oy })]; });
{ const r0 = zdRe; zdRe = function () { r0(); for (const [id, a, b] of ZDS1) OBJSPR[id] = window.ZD_OFF ? a : b; }; }
