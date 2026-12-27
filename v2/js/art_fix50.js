'use strict';
/* V2-B4 天氣與牆的修補（第 50 批）。GR、OB、OVAR、能不能走一格都不動，沒有新物件。
 *   vdRoof(x, y, w, h)  畫面上這一小塊有沒有碰到屋裡：雨、雪、水花、葉子、風沙、暴風雪共用（render.js、wx.js、bliz.js 叫）
 *   vdRain(…)        雨：大雨條數加倍、近的加長（render.js wxParticles 叫）；vdPuddles 大雨時硬地上的淺水窪，雨停後兩小時收完
 *   vdNh(…)          南荒的地：大塊的裂紋、兩階深淺、沙窩、枯草根（art_nanhuang.js nhGround 叫）
 *   隔牆不積雪直接寫在 art_wall3.js zaSnow。其餘是包一層：夯土咬進草地的那一圈跟著換色、崑崙石壘接鄰格、殘牆的壓頂與碎石、冰牆中關與裂隙的底、鎮東南門的匾、單狐圓帳、舊攤子的布棚。
 * 開關 window.VD_OFF：畫回原樣；中途切換要叫一次 vdRe()。 */

/* ---------- 雨雪不進屋 ---------- */
// 哪幾格有頂：六鎮看建築表，外區用 art_wall4.js 量出來的那份，前線與崑崙的帆布帳照帳角（西北角畫法 2、東北 5、西南 6、東南 7；哨塔會佔掉一個角）圈出來
let VD_ROB = null, VD_RV = null;
function vdBin() {
  if (YJ_T[CUR_MAP]) return BIN; if (VD_ROB === OB) return VD_RV; VD_ROB = OB; const V = VD_RV = zfBin().slice(), T = (x, y, v) => OB[K(x, y)] === O.FR_CANVAS && (OVAR[K(x, y)] | 0) === v;
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { if (!T(x, y, 2)) continue; let r = x + 1, d = y + 1; while (d < MH && !T(x, d, 6)) d++; if (d < MH) while (r < MW && !T(r, y, 5) && !T(r, d, 7)) r++; if (r < MW && d < MH) for (let j = y; j <= d; j++) for (let i = x; i <= r; i++) V[K(i, j)] = 0; }
  return V;
}
function vdRoof(x, y, w = 1, h = 1) {
  if (window.VD_OFF) return false; const V = vdBin(), x0 = (x + camx) >> 4, x1 = (x + w - 1 + camx) >> 4, y0 = (y + camy) >> 4, y1 = (y + h - 1 + camy) >> 4;
  for (let b = Math.max(0, y0); b <= y1 && b < MH; b++) for (let a = Math.max(0, x0); a <= x1 && a < MW; a++) if (V[b * MW + a] >= 0) return true;
  return false;
}
// 同一種深淺的一起畫，不用每條換一次筆色；落的速度、斜度照原來的
const VD_DROP = Array.from({ length: 520 }, (_, i) => [h2(i, 1, 81), h2(i, 2, 81), h2(i, 4, 81) < .3, (.17 + h2(i, 3, 81) * .08) * (h2(i, 4, 81) < .3 ? 1.3 : 1)]);
function vdRain(now, dim, big, slant) {
  const n = big ? 520 : 120, SW = VW + 32, SH = VH + 32, wrap = (v, m) => ((v % m) + m) % m - 16, dx = Math.abs(slant) > .2 ? Math.sign(slant) : 0;
  for (const near of [false, true]) {
    vg.fillStyle = `rgba(196,214,238,${(near ? .62 : .4) * dim})`; const L = big ? 3 : 2, k = big && near ? 3 : 2;
    for (let i = 0; i < n; i++) {
      const d = VD_DROP[i]; if (d[2] !== near) continue; const fy = d[1] * SH + now * d[3] - camy, y = Math.round(wrap(fy, SH)), x = Math.round(wrap(d[0] * SW - camx - fy * slant, SW));
      if (vdRoof(dx > 0 ? x - dx * (k - 1) : x, y, dx ? k : 1, L * k)) continue; if (!dx) vg.fillRect(x, y, 1, L * k); else for (let j = 0; j < k; j++) vg.fillRect(x - dx * j, y + L * j, 1, L);
    }
  }
  if (!big) return;
  for (let i = 0; i < 80; i++) {   // 打在地上的水花
    const b = ((now / 140) | 0) + i * 7, x = Math.round(h2(b, i, 82) * VW), y = Math.round(h2(i, b, 83) * VH); if (vdRoof(x - 1, y - 1, 3, 2)) continue;
    vg.fillStyle = `rgba(214,228,244,${.55 * dim})`; vg.fillRect(x - 1, y, 1, 1); vg.fillRect(x + 1, y, 1, 1); vg.fillRect(x, y - 1, 1, 1);
  }
}

/* ---------- 大雨的水窪：位置照格子雜湊固定；看最近一次大雨是多久以前，不用存檔 ---------- */
const VD_DRY = 120, VD_WET = { t: -1, m: '', v: 0 };
function vdWet() {
  if (VD_WET.t === S.t && VD_WET.m === CUR_MAP) return VD_WET.v; let v = 0;
  for (let d = 0; d <= VD_DRY && !v; d += 10) if (SHL_TIME.weatherHere(S.t - d) === 'downpour') v = 1 - d / (VD_DRY + 10);
  return Object.assign(VD_WET, { t: S.t, m: CUR_MAP, v }).v;
}
const VD_HARD = new Set([...'STONE FLAG PATH LOESS TAMP'.split(' '), ...Object.values(YJ_T).flatMap((T) => Object.keys(T.pave || {}))].map((n) => G[n]).filter((g) => g !== undefined && g !== G.WATER && g !== G.WOOD));
const VD_PUD = [];
function vdPuddle(v) {
  if (VD_PUD[v]) return VD_PUD[v]; const [c, g] = mkc(24, 12), B = [[[9, 6, 8, 4.4], [16, 7, 6, 3.2]], [[12, 6, 10, 4], [7, 7, 5, 3.4]], [[8, 5, 6, 3.4], [14, 6.6, 8, 4]]][v];
  const at = (x, y) => Math.min(...B.map(([a, b, r, s]) => ((x + .5 - a) / r) ** 2 + ((y + .5 - b) / s) ** 2));
  for (let y = 0; y < 12; y++) for (let x = 0; x < 24; x++) { if (at(x, y) > 1) continue; R(g, at(x, y - 1) > 1 ? 'rgba(44,52,72,.62)' : at(x, y + 1) > 1 ? 'rgba(214,232,244,.6)' : y < 6 && x < 13 ? 'rgba(164,196,218,.66)' : 'rgba(118,154,184,.62)', x, y, 1, 1); }
  R(g, 'rgba(240,250,255,.8)', 6 + v, 4, 4, 1); return (VD_PUD[v] = c);
}
function vdPuddles(now, x0, y0, x1, y1) {
  const wet = vdWet(); if (!wet) return; const rain = wxNow() === 'downpour';
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const h = h2(x, y, 10360), k = K(x, y); if (h > .07 * wet || OB[k] || !VD_HARD.has(GR[k]) || vdRoof(x * 16 - camx, y * 16 - camy)) continue;
    // 往兩邊各伸四像素：旁邊那格要一樣是硬地、沒東西
    if (![k - 1, k + 1].every((n) => VD_HARD.has(GR[n]) && !(OB[n] && isWallObj(OB[n])) && BIN[n] < 0)) continue;
    const sx = x * 16 - camx - 4, sy = y * 16 - camy + 2, v = (h * 3e4 | 0) % 3; vg.drawImage(vdPuddle(v), sx, sy);
    if (rain) { const f = (now / 160 + h * 5e3) % 5 | 0; if (f < 3) { const cx = sx + 9 + (v * 3), cy = sy + 6; R(vg, 'rgba(236,248,255,.75)', cx - f, cy, 1, 1); R(vg, 'rgba(236,248,255,.75)', cx + f, cy, 1, 1); if (f) { R(vg, 'rgba(236,248,255,.6)', cx - f + 1, cy - 1, f * 2 - 1, 1); R(vg, 'rgba(236,248,255,.6)', cx - f + 1, cy + 1, f * 2 - 1, 1); } } }
  }
}
// 影子是地面之後、東西之前畫的第一樣（render.js），水窪墊在它下面
{ const F0 = xwShadows; xwShadows = function (now, x0, y0, x1, y1) { if (!window.VD_OFF && outdoors()) vdPuddles(now, x0, y0, x1, y1); return F0.apply(this, arguments); }; }

/* ---------- 夯土、官道咬進草地的那一圈：地換過色（yjFloor），那一圈還是舊色，看起來就是一塊直邊 ---------- */
{ const F0 = yjFloor; yjFloor = function (g) {
  const r = F0.apply(this, arguments); if (window.VD_OFF) return r;
  const soil = yjSoilMap(yjTown() || (typeof ymHere === 'function' && ymHere())), L = [G.TAMP, G.LOESS].map((t) => [t, soil.get(t)]), own = new Set([...(STEPPESEASON[SEASON] || RDC[G.STEPPE]), ...RDC[G.SCREE]].map(yjC));
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) {
    const k = K(tx, ty); if ((GR[k] !== G.STEPPE && GR[k] !== G.SCREE) || BIN[k] >= 0) continue;
    const S1 = L.filter(([t]) => { for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (inb(tx + a, ty + b) && GR[k + a + b * MW] === t) return true; return false; }); if (!S1.length) continue;
    const im = g.getImageData(tx * 16, ty * 16, 16, 16), d = new Uint32Array(im.data.buffer);
    for (let i = 0; i < 256; i++) { if (own.has(d[i])) continue; const s = S1.find(([, q]) => q.old.has(d[i])); if (s) d[i] = yjSoil(tx * 16 + (i & 15), ty * 16 + (i >> 4), s[1].pal); }
    g.putImageData(im, tx * 16, ty * 16);
  }
  return r;
}; }

/* ---------- 南荒的地 ---------- */
const VD_NH = { sand: ['#a39680', '#b5a88f', '#c5b89d', '#d6caaf'], root: ['#6e5f44', '#94815a', '#b8a274'], tuft: ['..b...c.', '.b.b.c..', 'a.bab.c.', '.abab.a.', '..aaaa..'] };
const VD_SH = new Map(), vdSh = (c, f) => { const k = c + f; let r = VD_SH.get(k); if (!r) VD_SH.set(k, r = shade(c, f)); return r; };
const VD_NHC = { gx: -1e9, gy: 0, c: null };
// 沙窩：一大塊裡最多一個，圓圓扁扁的；回 0–1 是在裡面多深，負的在外面
function vdNhSand(px, py) {
  const a = Math.floor(px / 168), b = Math.floor(py / 128), q = h2(a, b, 10361); if (q > .55) return -1;
  const cx = a * 168 + 44 + h2(a, b, 10362) * 80, cy = b * 128 + 32 + h2(a, b, 10363) * 64, r = 24 + q * 34; const e = 1 - ((px - cx) / r) ** 2 - ((py - cy) / (r * .56)) ** 2; return e < -.8 ? e : e + (vnoise(px / 15, py / 12, 10364) - .5) * .6 + (dcN8(px, py, 83) - .5) * .16;
}
function vdNh(c, px, py) {
  if (c === NHC.path[1]) return c;   // 路邊踩散的土留著，路的邊才不會齊
  const s = vdNhSand(px, py);
  if (s > 0) {   // 沙窩：北緣有影、南緣亮，裡面幾道彎彎的風紋
    if (s < .16) return VD_NH.sand[vdNhSand(px, py - 3) < 0 ? 0 : vdNhSand(px, py + 3) < 0 ? 3 : 1]; const w = Math.floor(py + Math.sin(px / 5.5) * 1.6 + Math.sin(px / 23) * 3 + 400) % 8; return VD_NH.sand[w > 1 || vnoise(px / 10, py / 6, 10371) < .52 ? 2 : w ? 3 : 1];
  }
  // 枯草根
  const tx = Math.floor(px / 30), ty = Math.floor(py / 24), q = h2(tx, ty, 10365);
  if (q < .13) { const x = px - tx * 30 - (q * 991 % 20 | 0), y = py - ty * 24 - (q * 577 % 16 | 0), r = VD_NH.tuft[y], ch = r && r[x]; if (ch && ch !== '.') return VD_NH.root['abc'.indexOf(ch)]; }
  // 裂紋：一塊是原來的兩倍寬，線彎一點、有些地方斷掉
  const cs = 42, X = px + (vnoise(px / 11, py / 11, 10366) - .5) * 9, Y = py + (vnoise(px / 11, py / 11, 10367) - .5) * 9, gx = Math.floor(X / cs), gy = Math.floor(Y / cs), C = VD_NHC;
  if (gx !== C.gx || gy !== C.gy) { C.gx = gx; C.gy = gy; C.c = Float64Array.from(ydCrack(gx, gy, cs, 370, 372)); }
  let d1 = 1e9, d2 = 1e9, ax = 0, ay = 0, bx = 0, by = 0; for (let m = 0; m < 18; m += 2) { const fx = C.c[m] - X, fy = C.c[m + 1] - Y, d = fx * fx + fy * fy; if (d < d1) { d2 = d1; bx = ax; by = ay; d1 = d; ax = fx; ay = fy; } else if (d < d2) { d2 = d; bx = fx; by = fy; } }
  const gap = (d2 - d1) / (2 * Math.hypot(bx - ax, by - ay) || 1), on = gap < 2.2 && s < -.3 && vnoise(px / 26, py / 26, 10368) > .3;
  if (on) return gap < 1 ? NHC.crack : vdSh(c, 1.08);
  // 兩階大片深淺：交界抖一點
  return vnoise(px / 92, py / 70, 10369) + (dcN8(px, py, 82) - .5) * .12 > .52 ? vdSh(c, 1.05) : vdSh(c, .93);
}

/* ---------- 崑崙的石壘：一塊塊圓石疊起來，看鄰格接（畫法接在 art_wall4.js 的 ZF_FD） ---------- */
ZF_FD.vdrock = (g, m, v) => {
  const T = ['#b89c88', '#a48c80', '#c4aa92'].map(ramp), U = m & 1, Rt = m & 2, D = m & 4, L = m & 8, x0 = L ? 0 : 1, x1 = Rt ? 16 : 15;
  // 一塊石：跨到隔壁格的那塊兩邊同色；切在格子邊上的不收角
  const st = (x, y, w, h, i) => { const C = T[i], a = Math.max(x0, x), b = Math.min(x1, x + w); if (b - a < 1) return; const l = a === x ? 1 : 0, r = b === x + w ? 1 : 0; R(g, C[2], a, y + 1, b - a, h - 2); R(g, C[3], a + l, y, b - a - l - r, 1); R(g, C[1], a + l, y + h - 1, b - a - l - r, 1); if (l) { R(g, C[4], a + 1, y + 1, Math.min(3, b - a - 1), 1); R(g, C[3], a, y + 1, 1, h - 3); } if (r) R(g, C[1], b - 1, y + 2, 1, h - 3); };
  const pick = (i) => (h2(i, v, 10370) * 3) | 0, E = '#4e4048';
  if (D) {   // 直的：從上面看下去的石頂，兩邊露一點側面
    const y0 = U ? 0 : 6; R(g, E, x0 - (L ? 0 : 1), y0 - (U ? 0 : 1), x1 - x0 + (L ? 0 : 1) + (Rt ? 0 : 1), 32 - y0 + (U ? 0 : 1));
    for (let r = 0; r < 4; r++) { const y = r * 8, o = r & 1 ? 9 : 6; if (y < y0 - 2) continue; const t = Math.max(y0, y), h = y + 7 - t; if (h < 3) continue; st(x0 + (L ? -4 : 0), t, o + (L ? 4 : 0), h, r & 1 ? 1 : pick(r)); st(x0 + o + 1, t, x1 - x0 - o - 1 + (Rt ? 4 : 0), h, r & 1 ? pick(r + 9) : 2); }
    if (zaSnowy()) for (let y = y0; y < 32; y++) { const a = 3 + (yjWave(y & 15, 3, 1) & 1); R(g, '#f2f7fb', a, y, 8, 1); R(g, '#c2d2e4', a + 8, y, 1, 1); }
    else if (v % 3 === 1) { R(g, '#6e8a58', x0 + 2, 19, 4, 2); R(g, '#94b070', x0 + 2, 19, 3, 1); } return;
  }
  R(g, 'rgba(20,16,30,.25)', 0, 30, 16, 2); R(g, E, x0 - (L ? 0 : 1), U ? 0 : 7, x1 - x0 + (L ? 0 : 1) + (Rt ? 0 : 1), U ? 31 : 24);
  if (U) for (const [x, w, i] of [[x0, 6, 0], [x0 + 7, 7, 2]]) st(x, 0, w, 7, i);
  // 壓頂的扁石，下面三排，隔排錯縫
  st(-3, 8, 9, 5, 2); st(7, 8, 8, 5, pick(1) ? 0 : 2); st(13 + 3, 8, 9, 5, 2); R(g, T[2][4], x0 + 1, 8, x1 - x0 - 2, 1);
  for (let r = 0; r < 3; r++) { const y = 14 + r * 6, h = r === 2 ? 4 : 5; if (r & 1) { st(0, y, 8, h, pick(2)); st(9, y, 7, h, pick(3)); } else { st(-4, y, 8, h, r ? 0 : 1); st(5, y, 6, h, pick(4 + r)); st(12, y, 8, h, r ? 0 : 1); } }
  if (zaSnowy()) for (let x = x0; x < x1; x++) { const n = 3 + (yjWave(x, 3, 1) & 1); R(g, '#f2f7fb', x, 7, 1, n); R(g, '#c2d2e4', x, 7 + n, 1, 1); }
  else if (v % 3 === 0) { const x = 3 + v; R(g, '#6e8a58', x, 12, 5, 2); R(g, '#94b070', x, 12, 4, 1); R(g, '#6e8a58', x + 1, 14, 2, 2); }
};

/* ---------- 殘牆：接著牆的那一邊還留著當地的壓頂，腳下掉一堆碎石 ---------- */
if (!YM_RUIN.zhangze) YM_RUIN.zhangze = ['#93a090', '#879584', '#a0ab96'];
const VD_CAP = { guandao: '#6d7787', miaoqun: '#a8846a', zhangze: '#7c8a5c' };
{ const F0 = ymRuin; ymRuin = function (g, sx, sy, tx, ty, south) {
  const P0 = YM_RUIN.zhangze; if (window.VD_OFF) { delete YM_RUIN.zhangze; try { return F0.apply(this, arguments); } finally { YM_RUIN.zhangze = P0; } }
  F0.apply(this, arguments); const H = (i) => h2(tx, ty, 9730 + i), W = (a) => inb(tx + a, ty) && (isWallObj(OB[K(tx + a, ty)]) || OB[K(tx + a, ty)] === O.WALL_R), J = [W(-1), W(1)], T = ramp(VD_CAP[CUR_MAP] || '#8a8f86'), C = ramp((YM_RUIN[CUR_MAP] || ['#8c9688'])[0]);
  // 壓頂：石頂的高低照 ymRuin 的算法；一塊蓋兩欄，斷口那一塊歪一點
  const top = [0, 1, 2, 3].map((i) => { const e = (i < 2 ? inb(tx - 1, ty) && isWallObj(OB[K(tx - 1, ty)]) : inb(tx + 1, ty) && isWallObj(OB[K(tx + 1, ty)])) || south; return sy + (e ? -9 : -3) + (H(i) * (e ? 6 : 9) | 0); });
  // 北邊還是牆的，頂不在這一格
  const N = inb(tx, ty - 1) && (isWallObj(OB[K(tx, ty - 1)]) || OB[K(tx, ty - 1)] === O.WALL_R);
  if (!N) for (const s of [0, 1]) if (J[s] || H(24 + s) < .35) { const y = Math.min(top[s * 2], top[s * 2 + 1]) - 1, x = sx + s * 8; for (const i of [0, 1]) if (top[s * 2 + i] > y + 3) R(g, C[2], x + i * 4, y + 4, 4, top[s * 2 + i] - y - 3); R(g, OUT, x, y - 1, 8, 5); R(g, T[2], x, y, 8, 3); R(g, T[4], x, y, 7, 1); R(g, T[1], x, y + 2, 8, 1); R(g, T[0], x + 3 + (H(26 + s) * 3 | 0), y, 1, 3); if (SEASON === 3) R(g, '#f4f8fb', x, y - 1, 8, 2); }
  if (south) return;
  for (let i = 0; i < 3; i++) { if (H(30 + i) > .75) continue; const x = sx + 2.5 + i * 5 + H(33 + i) * 1.5, r = 1.8 + H(36 + i) * 1.1; ccL(g, (q) => ddBall(q, x, sy + 14.2 - r * .3, r, r * .8, C), C[0]); }
}; }

/* ---------- 冰牆中關、冰牆裂隙：原圖自己帶的舊冰磚底拿掉，墊旁邊那種新冰牆 ---------- */
const vdIce = () => !window.VD_OFF && !window.ZD_OFF;
{ const F0 = CCD.ZB_MGATE; CCD.ZB_MGATE = Object.assign(function (g, v, f) {
  F0(g, v, f); if (!vdIce()) return;
  // 留下石拱（6–41 欄、8 列以下，頂是圓的）與兩支火把
  const im = g.getImageData(0, 0, 48, 32), d = im.data, [c, q] = mkc(48, 32); ccArch(q, 5, 7, 38, 31, '#000'); const a = q.getImageData(0, 0, 48, 32).data, I = new Set([...[...CCT.ic, '#eef8fc'].map((h) => rgb(h).join()), ...CC_SNW.map((h) => rgb(h).join())]);
  for (let y = 0; y < 32; y++) for (let x = 0; x < 48; x++) { const o = (y * 48 + x) * 4; if (!a[o + 3] && (y < 13 && x > 7 && x < 40 || I.has([d[o], d[o + 1], d[o + 2]].join()))) d[o + 3] = 0; }
  g.putImageData(im, 0, 0);
}, F0); }
const VD_BSX = (g, v, f) => {   // 裂隙：深色的一道，邊上一圈亮冰，腳下一撮雪（原來的畫法去掉方塊的底）
  const I = XGT.ice, w = (y) => 3 + Math.round(Math.sin(y * .4) * 1.2 + (y > 18 ? (y - 18) * .3 : 0)), x = (y) => 8 - (w(y) >> 1) + Math.round(Math.sin(y * .7));
  for (let y = 1; y < 31; y++) R(g, I[4], x(y) - 2, y, w(y) + 4, 1); for (let y = 1; y < 31; y++) { R(g, OUT, x(y) - 1, y, w(y) + 2, 1); R(g, '#141f3a', x(y), y, w(y), 1); R(g, '#263a66', x(y), y, 1, 1); }
  for (const [a, b, n] of [[2, 9, 3], [12, 5, 3], [12, 19, 2], [2, 22, 2]]) for (let i = 0; i < n; i++) R(g, i ? I[3] : '#ffffff', a < 8 ? a + i : a - i + 1, b + i, 1, 1);
  ccL(g, (q) => ddBall(q, 8, 31, 6, 2.4, XGT.sn), XG_IR); R(g, 'rgba(255,255,255,.8)', 12 + f, 14 - f, 2, 2);
};
{ const F0 = XGD.BSX_CRACK; XGD.BSX_CRACK = Object.assign(function (g, v, f) { return (vdIce() ? VD_BSX : F0)(g, v, f); }, F0); }
let VD_MG = null;
function vdGateIce(x, y) {
  if (VD_MG) return VD_MG; const [lip, bot] = zdLip(x - 1, y), im = new ImageData(48, 32), p = new Uint32Array(im.data.buffer); for (let j = 0; j < 32; j++) for (let i = 0; i < 48; i++) p[j * 48 + i] = zdIcePx(x * 16 + i, y * 16 - 16 + j, lip, bot);
  const [c, g] = mkc(48, 32); g.putImageData(im, 0, 0); return (VD_MG = c);
}
{ const D0 = drawObj; drawObj = function (o, x, y, k, fr) { if (o === O.ZB_MGATE && vdIce()) vg.drawImage(vdGateIce(x, y), x * 16 - camx, y * 16 - camy - 16); return D0.apply(this, arguments); }; }

/* ---------- 城門的匾：門左邊被路燈、碑擋住的，挪到門的另一側第一段空著的牆 ---------- */
const VD_PQ = { ob: null, m: '', at: new Map() };
{ const F0 = zaPlaqueAt; zaPlaqueAt = function (tx, ty) {
  if (window.VD_OFF || !ZA_NAME[zaMap()]) return F0(tx, ty);
  if (VD_PQ.ob !== OB || VD_PQ.m !== zaMap()) {
    Object.assign(VD_PQ, { ob: OB, m: zaMap(), at: new Map() }); const clear = (x, y) => { const s = OBJSPR[OB[K(x, y + 1)]]; return !(s && s.oy < 0); }, face = (x, y) => zaT(x, y) && inb(x, y + 1) && !isWallObj(OB[K(x, y + 1)]);
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW - 1; x++) {
      if (F0(x, y) !== 0) continue; let a = x; if (!clear(x, y) || !clear(x + 1, y)) { let r = x + 2; while (r < MW && !face(r, y)) r++; for (let i = 0; i < 8; i++) if (face(r + i, y) && face(r + i + 1, y) && clear(r + i, y) && clear(r + i + 1, y)) { a = r + i; break; } }
      VD_PQ.at.set(K(a, y), 0); VD_PQ.at.set(K(a + 1, y), 1);
    }
  }
  const p = VD_PQ.at.get(K(tx, ty)); return p === undefined ? -1 : p;
}; }

/* ---------- 單狐的獸皮圓帳：拉繩、地樁、捲起綁著的門簾、頂上厚厚一層雪 ---------- */
{ const F0 = CCD.DH_YURT; CCD.DH_YURT = Object.assign(function (g, v, f) {
  if (window.VD_OFF) return F0(g, v, f); const T = ramp(v ? '#b08a6c' : '#a8906e'), B = ramp(v ? '#c8583c' : '#4a8a94'), hw = (y) => (y < 6 ? 0 : y < 15 ? 4 + Math.sqrt((y - 5) / 10) * 7 : 11);
  R(g, 'rgba(60,80,110,.24)', 1, 27, 30, 3);
  for (const d of [-1, 1]) { for (let i = 0; i < 12; i++) R(g, YN_ROPE[i & 1 ? 1 : 3], (d < 0 ? 5 : 26) + Math.round(d * i * .4), 12 + i, 1, 2); ccL(g, (q) => { const x = d < 0 ? 1 : 29; R(q, CCT.wd[4], x, 24, 1, 4); R(q, CCT.wd[1], x + 1, 24, 1, 4); }); }
  ccL(g, (q) => {
    for (let y = 6; y < 28; y++) { const w = Math.round(hw(y)); for (let i = -w; i < w; i++) { const k = i / w, p = h2((i + 20) / 6 | 0, y / 7 | 0, 160 + v); R(q, T[k < -.6 ? 4 : k > .6 ? 1 : p < .3 ? 3 : p > .8 ? 1 : 2], 16 + i, y, 1, 1); } }
    for (let i = -11; i < 11; i++) { R(q, B[i < -4 ? 4 : i < 6 ? 3 : 2], 16 + i, 16, 1, 1); R(q, B[2], 16 + i, 17, 1, 1); if ((i + 30) % 3 !== 2) R(q, B[1], 16 + i, 18, 1, 1); if ((i + 30) % 4 === 0) R(q, CCT.cl[3], 16 + i, 22, 1, 2); }
    R(q, CCT.wd[3], 12, 1, 1, 6); R(q, CCT.wd[1], 19, 1, 1, 6); R(q, CCT.wd[2], 15, 0, 1, 6); R(q, '#2a1e24', 13, 5, 6, 1);
  });
  // 頂上的雪：下緣圓圓的，左邊厚
  for (let i = -10; i < 10; i++) { const y = 6 + Math.round(i * i * .064), n = 4 + [0, 1, 1, 0, -1, -1][(i + 12) % 6] - (Math.abs(i) > 8 ? 2 : 0); R(g, i > 6 ? CC_SNW[2] : '#ffffff', 16 + i, y, 1, n); R(g, CC_SNW[1], 16 + i, y + n - 1, 1, 1); }
  // 門：尖頂的口，簾子往左掀、中間紮一道
  for (let j = 0; j < 11; j++) { const k = Math.min(5, 1 + Math.round(j * .7)), y = 17 + j; R(g, OUT, 16 - k - 1, y, k * 2 + 2, 1); if (j) { R(g, j > 7 ? '#5a3a44' : '#2c2032', 16 - k, y, k * 2, 1); const l = j < 6 ? Math.max(1, k - (j > 4 ? 2 : 0)) : k - 2; R(g, T[4], 16 - k, y, l, 1); R(g, T[1], 16 - k + l - 1, y, 1, 1); } }
  R(g, B[3], 11, 22, 4, 1); R(g, '#ffb85a', 18, 25, 2, 3); R(g, '#fff0b0', 18, 26, 1, 2);
  R(g, CC_SNW[2], 3, 27, 7, 1); R(g, '#ffffff', 4, 26, 4, 1); R(g, CC_SNW[2], 23, 27, 6, 1); ccWisp(g, 16, 5, f);
}, F0); }

/* ---------- 舊攤子的棚：攤子自己的兩色條紋布，頂上一道鎮的料當滾邊 ---------- */
// 鎮西的夜市攤、書攤跟布攤都是藍白，一眼分不出來：夜市換藍黃，書攤換深淺藍
const VD_AWN = { '#4a709a': '#efc860', '#3a5a88': '#8fb8d4' };
{ const F0 = zcAwn; zcAwn = function (q, x, y, w, a, b) {
  if (window.VD_OFF || YNK.st === 'oth') return F0.apply(this, arguments); const A = ramp(a), B = ramp(VD_AWN[a] || b), T = ZC_T[YNK.st];
  for (let i = 0; i < w; i++) { const C = (i >> 2) & 1 ? B : A, k = i & 3, e = i < 1 || i > w - 2 ? 1 : 0; for (let j = 1 + e; j < 9; j++) { if (j === 8 && (k === 0 || k === 3)) continue; R(q, C[j < 4 ? 3 : j === 6 ? 1 : j === 7 ? 3 : k === 3 ? 1 : 2], x + i, y + j, 1, 1); } }
  // 滾邊照鎮：瓦一節一節、石板一塊一塊、草泥、雪、竹節、葉
  for (let i = 1; i < w - 1; i++) { const p = i % (YNK.st === 'guandao' ? 5 : 4); R(q, T[p === 0 ? 1 : 4], x + i, y, 1, 1); R(q, T[p === 0 ? 0 : p === 1 ? 3 : 2], x + i, y + 1, 1, 1); }
  if (YNK.st === 'zhenbei' || ZC_COLD) for (let i = 1; i < w - 1; i++) { const l = 2 + (i % 5 < 2 ? 1 : 0); R(q, ZC_SN[2], x + i, y, 1, l); R(q, ZC_SN[0], x + i, y + l - 1, 1, 1); }
}; }

/* ---------- 開關 ---------- */
function vdRe() {
  if (window.VD_OFF) delete ZF_FENCE[O.KL_RAMPART]; else ZF_FENCE[O.KL_RAMPART] = 'vdrock';
  VD_PQ.ob = VD_MG = null; VD_WET.t = -1; GCACHE.clear(); WALLC.clear(); GSEASON = -1;
}
vdRe();
