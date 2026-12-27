'use strict';
/* V2-A1 六鎮的屋簷、牆面、城牆、院牆與柵（第 49 批）。只換畫法：GR、OB、OVAR、能不能走一格都不動；ZA_OFF = true 時畫回原樣（要清 WALLC、GCACHE）。
 * 接法：yjCap（牆頂）、yjFaceDraw（牆面）、dcGround／renderGround（挑出牆外的簷與影子，畫進地面底圖，所以人、物、招牌、名牌都在它上面）、drawObj（柵）各包一層。
 * 屋簷：牆頂當成一圈往外斜的簷，脊在靠屋裡那一邊。每一點先算「離簷口幾像素、沿著簷走幾像素、朝哪一面」（zaAt），再交給料（ZA_MAT）決定顏色；
 * 轉角、丁字口、兩棟相貼都是同一套算法，不用一種一種畫。
 * 六鎮以外的料在 art_wall4.js：牆料填 ZF_M、簷料填 ZF_T（ZF_OFF = true 時那邊畫回原樣），其餘照 YJ_T 的 cap 自動配（zaStyle）。 */

/* ---------- 料 ---------- */
// 畫玩家的宅子時 art_home.js 會先把 CUR_MAP 拿掉
const zaMap = () => CUR_MAP || mapId(), zaOn = () => !window.ZA_OFF && !!zaTab(zaMap());
// 外區：ZF_M 牆料（欄位同 YJ_T 的 wall、kind）、ZF_T 簷料（欄位同 ZA_T）、ZF_FENCE 外區的柵（同 ZA_FENCE）、ZF_SNOW 終年積雪的圖；art_wall4.js 填
const ZF_M = {}, ZF_T = {}, ZF_FENCE = {}, ZF_SNOW = new Set(), zaTab = (m) => ZA_T[m] || (window.ZF_OFF ? null : ZF_T[m]);
const zaPal = (hex) => ramp(hex).map(yjC);
// 每種料：(v 離簷口, u 沿著簷, S 顏色, s 朝向：0 上 1 右 2 下 3 左, len 斜面多長) → 顏色；0 是透明（簷口的缺口）
const ZA_MAT = {
  // 陶瓦：一壟一壟的筒瓦，簷口一排圓瓦當
  tile(v, u, S) {
    const i = u & 3, n = u >> 2, r = (v + (n & 1)) / 5 | 0, q = h2(n, r, S.sd);
    if (v === 0) return i === 3 ? 0 : S.E[0];
    if (v < 3) return i === 3 ? S.T[0] : S.E[v === 2 ? (i === 0 ? 4 : i === 1 ? 3 : 2) : (i === 2 ? 1 : 2)];
    if (i === 3) return S.T[0];
    if (v === 3) return S.T[1];
    const j = (v + (n & 1)) % 5 === 0, k = (i === 0 ? 3 : i === 1 ? (q > .8 ? 3 : 2) : q < .25 ? 1 : 2);
    if (q > .965) return S.E[k];
    return S.T[j ? Math.max(0, k - 1) : k];
  },
  // 石板瓦：一片片寬石板，隔排錯半片，邊角缺一點
  slate(v, u, S) {
    const r = (v + 1) >> 2, x = u + (r & 1) * 4 + 1024, n = x >> 3, i = x & 7, j = (v + 1) & 3, q = h2(n, r, S.sd);
    if (v === 0) return i === 7 || (q < .3 && i > 4) ? 0 : S.T[0];
    if (i === 7) return S.T[0];
    if (j === 0) return S.T[0];
    const k = q < .3 ? 1 : q > .82 ? 3 : 2;
    return j === 3 || i === 0 ? S.T[Math.min(4, k + 1)] : q > .93 ? S.E[k] : S.T[k];
  },
  // 草泥：簷口露一排圓木椽頭，壓一條草邊，上面是一抹一抹的泥
  mud(v, u, S) {
    const i = u & 7;
    if (v < 4) {
      if (i > 5) return v < 3 ? 0 : S.T[0];
      if (i === 0 || i === 5 || v === 0) return v === 0 && (i === 0 || i === 5) ? 0 : S.E[0];
      return v === 3 ? S.E[i < 3 ? 4 : 3] : v === 1 ? S.E[1] : S.E[i === 2 ? 4 : i === 3 ? 3 : 2];
    }
    if (v === 4) return S.L[h2(u >> 1, 1, S.sd) < .4 ? 0 : 1];
    if (v === 5) return S.L[h2(u >> 1, 2, S.sd) < .55 ? 2 : 1];
    if (v === 6) return S.T[1];
    const n = Math.floor((u + (v >> 2) * 5) / 9), r = v >> 2, q = h2(n, r, S.sd), e = (u + r * 5) - n * 9;
    if (h2(u >> 1, v, S.sd + 1) > .965) return S.L[2];
    return (v & 3) === 3 && e < 6 && q < .6 ? S.T[1] : (v & 3) === 0 && e > 1 && q < .6 ? S.T[3] : S.T[2];
  },
  // 茅草：一束一束往下梳，草尖參差
  straw(v, u, S) {
    const n = u >> 1, q = h2(n, 0, S.sd), cut = q * 3 | 0;
    if (v < cut) return 0; if (v === cut) return S.T[0];
    const r = (v + (h2(n, 7, S.sd) * 3 | 0)) / 5 | 0, p = h2(n, r, S.sd + 1), j = (v + (h2(n, 7, S.sd) * 3 | 0)) % 5;
    if (j === 0) return S.T[1]; const k = p < .25 ? 2 : p > .7 ? 4 : 3; return S.T[(u & 1) && k > 2 ? k - 1 : k];
  },
  // 棕櫚葉：寬葉一片壓一片，葉尖垂下來，葉脈一道亮
  palm(v, u, S) {
    const x = u + 1024, n = x / 6 | 0, i = x % 6, d = Math.abs(i - 2.5) | 0, q = h2(n, 0, S.sd), cut = d + (q > .6 ? 0 : 1);
    if (v < cut) return d === 2 && v > 0 ? S.T[0] : 0; if (v === cut) return S.T[0];
    const r = (v + (n & 1) * 3 - d) / 6 | 0, j = (v + (n & 1) * 3 - d + 6) % 6, p = h2(n, r, S.sd + 1), B = p < .3 ? S.L : p > .88 ? S.E : S.T;
    if (j === 0) return S.T[0]; if (i === 5) return S.T[1]; return B[i === 2 ? 4 : d === 0 ? 3 : j === 5 ? 3 : 2];
  },
  // 厚雪：簷口露出一線石板，上面厚厚一層圓邊的雪
  snow(v, u, S) {
    const w = yjWave(u, 3, 1);
    if (v === 0) return (u & 7) === 7 ? 0 : S.T[0]; if (v < 1 + w) return S.T[(u & 7) === 7 ? 0 : (u & 7) === 0 ? 3 : 2];
    if (v === 1 + w) return S.L[0]; if (v === 2 + w) return S.L[1];
    const n = vnoise(u / 11, v / 6, S.sd); return n > .74 ? S.L[1] : n < .3 ? S.L[3] : S.L[2];
  }
};
// 樣式：m 料、c 主色、e 簷口（瓦當、椽頭、金邊）、l 草／葉／雪的第三色、ridge 脊、lip 牆的厚度（靠屋裡的亮邊）、corner 角飾、beam 屋裡隔牆的頂
const ZA_SNOWC = ['#8fa8c4', '#cfdeec', '#f2f7fb', '#ffffff'];
const ZA_T = {
  wild: {
    shop: { m: 'tile', c: '#8f8b9c', e: '#d0785a', ridge: '#76728a', lip: '#cc7c62', corner: 'kiln', beam: '#a06a48' },
    home: { m: 'tile', c: '#a48a80', e: '#c0705a', ridge: '#8a6e68', lip: '#d8c8b0', corner: 'kiln', beam: '#a06a48' },
    hall: { m: 'tile', c: '#757c94', e: '#b8bed0', ridge: '#5c6280', lip: '#b4b8c8', corner: 'kiln', beam: '#8c6450' }
  },
  guandao: {
    shop: { m: 'slate', c: '#6d7787', e: '#8a6a58', ridge: '#7a5648', lip: '#b08866', corner: 'strap', beam: '#7a5648' },
    hall: { m: 'slate', c: '#5f6b7a', e: '#7e8f94', ridge: '#525d6c', lip: '#aab2b4', corner: 'strap', beam: '#6a5048' }
  },
  zhenxi: {
    shop: { m: 'mud', c: '#b98054', e: '#a86c3c', l: YJ_STRAW, ridge: '#a87444', lip: '#ecd0a0', corner: 'bell', beam: '#b07c4a' },
    hall: { m: 'mud', c: '#a06e4c', e: '#8a5c3a', l: ['#b08a4c', '#cca45c', '#e0c07c'], ridge: '#7e5638', lip: '#dcc4a0', corner: 'bell', beam: '#8e6240' },
    shed: { m: 'straw', c: '#cfa458', ridge: '#a07848', lip: '#dcc08a', corner: 'bell', beam: '#a07848' }
  },
  zhenbei: { shop: { m: 'snow', c: '#66779a', l: ZA_SNOWC, ridge: '#cfdeec', lip: '#a0a6b6', corner: 'pier', beam: '#8a6a58' } },
  zhendong: {
    shop: { m: 'tile', c: '#5f9490', e: '#a8d0c0', ridge: '#e6efe6', lip: '#f8f4e8', corner: 'beast', beam: '#a0905c' },
    hall: { m: 'tile', c: '#4c7e80', e: '#8cc0b0', ridge: '#dce8e0', lip: '#f2f2ea', corner: 'beast', beam: '#7a8a7e' },
    shed: { m: 'straw', c: '#c8b468', ridge: '#8ca058', lip: '#d8d29a', corner: 'bam', beam: '#a89a62' }
  },
  zhennan: {
    shop: { m: 'palm', c: '#7ea446', l: ['#527a34', '#6a9038', '#96b850', '#b0cc62', '#ccdc82'], e: '#c0a850', ridge: '#e0c078', lip: '#eaa274', corner: 'bam', beam: '#a85436' },
    hall: { m: 'tile', c: '#8e4038', e: '#f0c04c', ridge: '#f0c860', lip: '#e08a60', corner: 'gold', beam: '#8a3428' }
  }
};
// 院牆的壓頂：各鎮一種（不屬於任何一棟的石牆）
const ZA_YARD = {
  guandao: { m: 'slate', c: '#747f8e', e: '#8a9a9e', ridge: '#8c98a4' }, zhenxi: { m: 'mud', c: '#b48258', e: '#8a6040', l: YJ_STRAW, ridge: '#a87a4c' },
  zhenbei: { m: 'snow', c: '#66779a', l: ZA_SNOWC, ridge: '#cfdeec' }, zhendong: { m: 'tile', c: '#5f9490', e: '#a8d0c0', ridge: '#e6efe6' }
};
// 沒寫在表上的（玩家的宅子）：照牆頂的樣子自動配
const ZA_AUTO = {
  tile: (C) => ({ m: 'tile', c: C[1], e: C[2], ridge: ramp(C[1])[3] }), brick: (C) => ({ m: 'tile', c: C[1], e: C[2], ridge: C[2] }), log: (C) => ({ m: 'mud', c: C[2] || C[1], e: C[1], l: YJ_STRAW, ridge: C[1] }),
  beam: (C) => ({ m: 'slate', c: ramp(C[2] || C[1])[2], e: C[1], ridge: C[1] }), thatch: (C) => ({ m: 'straw', c: C[1][1], ridge: C[2] }), snow: (C) => ({ m: 'snow', c: C[1], l: ZA_SNOWC, ridge: '#cfdeec' }), slab: (C) => ({ m: 'slate', c: C[1], e: C[1], ridge: ramp(C[1])[3] })
};
const ZA_SC = new Map();
function zaCook(s, key) {
  let S = ZA_SC.get(key); if (S) return S;
  S = { m: s.m, T: zaPal(s.c), E: zaPal(s.e || s.c), L: (s.l || ramp(s.c)).map(yjC), R: zaPal(s.ridge), P: zaPal(s.lip || s.c), B: zaPal(s.beam || '#8a6244'), sd: 10000 + ZA_SC.size * 7, corner: s.corner || 'strap', s };
  // 四個面的明暗：上、左亮一點，右暗一點；下（看得最清楚的）照原色
  S.dim = [.97, .9, 1, 1.03]; ZA_SC.set(key, S); return S;
}
function zaStyle(M, tx, ty) {
  const m = zaMap(), T = Object.assign({}, ZA_T[m], ZF_T[m]), W = Object.assign({}, YJ_T[m] && YJ_T[m].wall, ZF_M[m] && ZF_M[m].wall); for (const n in W) if (W[n] === M) return BIN[K(tx, ty)] < 0 ? zaCook(ZA_YARD[m] || T[n], m + ':yard') : zaCook(T[n], m + ':' + n);
  const C = M.cap, k = 'auto:' + C.join(); return ZA_SC.get(k) || zaCook(Object.assign({ lip: (M.inn || M.face)[1][0], beam: M.wain || '#8a6244', corner: Object.values(T)[0].corner }, (ZA_AUTO[C[0]] || ZA_AUTO.slab)(C)), k);
}

/* ---------- 牆頂的形狀 ---------- */
// 一格牆的接法：哪幾邊連著牆（相貼的兩道牆不算連）、敞開的那一邊是屋外（1）還是屋裡（0）、相貼（2）
function zaShape(tx, ty) {
  const k = K(tx, ty), me = BIN[k], W = (a, b) => inb(tx + a, ty + b) && isWallObj(OB[k + a + b * MW]);
  const u = W(0, -1), d = W(0, 1), l = W(-1, 0), r = W(1, 0), ul = W(-1, -1), ur = W(1, -1), dl = W(-1, 1), dr = W(1, 1);
  // 同一棟（或都是院牆）才算連著；兩棟的牆相貼就各收各的簷
  const same = (w, n) => w && BIN[n] === me && (me >= 0 || OB[n] !== O.WALL_T), L = same(l, k - 1), Rt = same(r, k + 1), U = same(u, k - MW), D = same(d, k + MW);
  const side = (a, b, w, c) => { if (w && !c) return 2; if (w) return -1; if (!inb(tx + a, ty + b)) return 1; return BIN[k + a + b * MW] >= 0 ? 0 : 1; };
  const s = { L, R: Rt, U, D, sl: side(-1, 0, l, L), sr: side(1, 0, r, Rt), su: side(0, -1, u, U), sd: side(0, 1, d, D) };
  // 那一邊接著牆：看斜角是屋裡還是屋外
  const diag = (list) => { for (const [on, a, b, w] of list) if (on && !w && inb(tx + a, ty + b)) return BIN[k + a + b * MW] >= 0 ? 0 : 1; return me < 0 ? 1 : 0; };
  if (s.sl < 0) s.sl = diag([[D, -1, 1, dl], [U, -1, -1, ul]]); if (s.sr < 0) s.sr = diag([[D, 1, 1, dr], [U, 1, -1, ur]]);
  if (s.su < 0) s.su = diag([[L, -1, -1, ul], [Rt, 1, -1, ur]]); if (s.sd < 0) s.sd = diag([[Rt, 1, 1, dr], [L, -1, 1, dl]]);
  s.below = d; s.V = U || D || !(L || Rt); s.H = L || Rt; return s;
}
const ZA_EV = 4, ZA_EN = 3;
// 一條牆頂的斷面：t 是從小的那一邊數來第幾像素、w 寬、a／b 兩邊的狀況、e 挑出幾像素。
// 回傳 [種類, v, 朝哪邊(0 小的那邊、1 大的那邊), 進度 0–1（簷口到脊）]；種類 0 斜面 1 脊亮 2 脊暗 3 內緣亮 4 內緣暗 5 平頂
function zaCut(t, w, a, b, e) {
  const A = a !== 0, B = b !== 0;
  if (A && B) { const m = w >> 1; if (t === m - 1) return [1, 0, 0, 1]; if (t === m) return [2, 0, 1, 1]; const lo = t < m; return [0, lo ? t + (a === 1 ? e : 0) : w - 1 - t + (b === 1 ? e : 0), lo ? 0 : 1, lo ? (t + e) / (m + e) : (w - 1 - t + e) / (m + e)]; }
  if (!A && !B) return [t === 0 || t === w - 1 ? 4 : t === 1 ? 3 : 5, t, 0, .5];
  const z = A ? t : w - 1 - t, o = A ? a : b;
  if (z === w - 1) return [4, 0, 0, 1.2]; if (z === w - 2) return [3, 0, 0, 1.15]; if (z === w - 3) return [2, 0, A ? 0 : 1, 1.05]; if (z === w - 4) return [1, 0, A ? 0 : 1, 1];
  return [0, z + (o === 1 ? e : 0), A ? 0 : 1, (z + e) / (w - 4 + e)];
}
// (x, y) 是牆頂那一塊裡的位置（x 0–15、y 0 起；挑出去的可以是負的或超過）→ 顏色；0 是沒有畫
function zaAt(S, s, x, y, tx, ty) {
  const wx = tx * 16 + x, wy = ty * 16 + y, hh = s.below && !s.D ? 16 : 8;
  let v = null, h = null;
  if (s.V) v = zaCut(x, 16, s.sl, s.sr, ZA_EV); if (s.H || (!s.D && !s.below)) h = zaCut(y, hh, s.su, s.sd, ZA_EN);
  let c = v, dir = v ? (v[2] ? 1 : 3) : 0, vert = true;
  if (h && s.H) {
    const inH = y < hh + (hh === 8 && !s.below ? ZA_EN : 0);
    if (!v) { c = h; vert = false; }
    else if (s.L && s.R) { if (inH) { c = h; vert = false; } }
    else if (!(s.U && s.D)) {
      // 轉角：凸角取低的那一面（折成斜脊），凹角取高的
      const out = s.L ? s.sr : s.sl, oh = s.U ? s.sd : s.su, vex = out !== 0 && oh !== 0, hv = inH ? h[3] : 9;
      if (vex ? hv < v[3] : inH && hv > v[3]) { c = h; vert = false; }
    }
  } else if (h && !s.H && s.U && !s.D && !s.below && s.sd !== 0) {
    // 直牆到底：尾端也收一個斜面
    if (h[3] < v[3]) { c = h; vert = false; }
  }
  if (!c) return 0; if (!vert) dir = c[2] ? 2 : 0;
  const u = vert ? wy : wx;
  switch (c[0]) {
    case 1: return S.R[4];
    case 2: return S.R[(u & 15) === 15 && S.m !== 'snow' ? 1 : 2];
    case 3: return S.P[4]; case 4: return S.P[0];
    case 5: return zaBeam(S, c[1], u, vert);
  }
  if (c[1] < 0) return 0;
  const q = ZA_MAT[S.m](c[1], u, S, dir), k = S.dim[dir]; if (!q) return 0;
  return k === 1 ? q : yjMul(q, k);
}
// 屋裡隔牆的頂：一根平的木樑，隔一段一個榫頭
function zaBeam(S, t, u, vert) { const B = S.B, i = u & 15; if (i === 15) return B[0]; if (i === 3 && (t === 3 || t === 4 || (vert && t > 9 && t < 12))) return B[0]; return B[t === 2 ? 3 : (h2(u >> 2, t, S.sd) > .86 ? 1 : 2)]; }

/* ---------- 角飾、脊飾、煙囪：各畫一次留著 ---------- */
const ZA_IMG = new Map();
function zaImg(key, w, h, fn) { const k = key + (SEASON === 3 ? '*' : ''); let c = ZA_IMG.get(k); if (!c) { let g; [c, g] = mkc(w, h); fn(g); ZA_IMG.set(k, c); } return c; }
const zaBalls = (q, L) => { for (const [x, y, rx, ry, T] of L) ddBall(q, x, y, rx, ry, T); };
// 角飾 14×12，貼在轉角的簷上
const ZA_CORNERS = {
  // 灰窯：磚墩上一只小窯罐
  kiln(g) { ccL(g, (q) => { ddBox(q, 2, 7, 10, 4, ramp('#c06a50')); R(q, '#8e4a3c', 5, 9, 1, 2); R(q, '#8e4a3c', 9, 9, 1, 2); }); ccL(g, (q) => { ddPot(q, 7, 2, [4, 6, 8, 8, 6], ramp('#d08a4c')); R(q, '#6a4030', 5, 1, 4, 1); }); },
  // 渡陰：鐵箍的木角柱
  strap(g) { ccL(g, (q) => { ddBox(q, 2, 1, 10, 10, ramp('#8e6450'), 2); R(q, ramp('#8e6450')[1], 5, 4, 4, 1); R(q, ramp('#8e6450')[1], 5, 7, 5, 1); }); for (const y of [2, 9]) { R(g, '#4e5a68', 2, y, 10, 2); R(g, '#8c9cac', 2, y, 9, 1); for (const x of [3, 10]) R(g, '#dce6ec', x, y, 1, 1); } },
  // 鎮西：木樁掛風鈴
  bell(g) { ccL(g, (q) => { ddBox(q, 2, 2, 5, 9, ramp('#a06a40')); R(q, '#e8c890', 3, 2, 3, 1); ccLog(q, 6, 3, 6, 2, ramp('#8a5a38')); }); ccL(g, (q) => { ddPot(q, 10.5, 6, [2, 4, 4], DDT.br); }); R(g, OUT, 10, 9, 1, 1); R(g, '#e85a40', 10, 10, 1, 2); },
  // 鎮北：石墩積雪
  pier(g) { ccL(g, (q) => { ddBox(q, 2, 5, 10, 6, ramp('#7c88a0'), 1); R(q, ramp('#7c88a0')[1], 6, 8, 1, 2); }); ccL(g, (q) => { ddBall(q, 7, 4.5, 6, 3.6, [ZA_SNOWC[0], ZA_SNOWC[1], ZA_SNOWC[2], '#fbfdff', '#ffffff']); }, '#7e96b4'); },
  // 鎮東：小脊獸，尾巴翹起來
  beast(g) { const T = ramp('#8cc4b0'); ccL(g, (q) => { zaBalls(q, [[6, 8, 4.4, 3, T], [4, 4.6, 3, 2.8, T]]); R(q, T[3], 9, 4, 2, 5); R(q, T[4], 10, 2, 2, 3); R(q, T[3], 2, 1, 1, 2); R(q, T[3], 5, 1, 1, 2); }); R(g, OUT, 3, 4, 1, 1); R(g, OUT, 5, 4, 1, 1); R(g, '#f8d060', 4, 6, 1, 1); },
  // 竹竿綁一束葉
  bam(g) { const T = ramp('#e0c468'), L = ramp('#6a9a3e'); ccL(g, (q) => { for (const [x, y, w] of [[1, 3, 4], [9, 3, 4], [2, 1, 4], [8, 1, 4]]) { R(q, L[2], x, y, w, 2); R(q, L[4], x, y, w - 1, 1); } }); ccL(g, (q) => { ccLog(q, 1, 7, 12, 3, T); ccCyl(q, 5, 1, 4, 11, T); }); R(g, '#e8603c', 4, 6, 6, 2); R(g, '#a83a2c', 4, 8, 6, 1); R(g, '#ffa078', 5, 6, 2, 1); },
  // 官署：金頂寶珠
  gold(g) { const T = ramp('#e8b43c'); ccL(g, (q) => { ddBox(q, 2, 7, 10, 4, ramp('#a03c30')); R(q, T[4], 2, 7, 10, 1); }); ccL(g, (q) => { ddBall(q, 7, 4.2, 3.4, 3.2, T); R(q, T[4], 6, 0, 2, 1); }); }
};
// 長牆中段的脊飾 14×10
const ZA_CREST = {
  kiln(g) { ccL(g, (q) => { ddPot(q, 4, 3, [3, 5, 5, 3], ramp('#d08a4c')); ddPot(q, 10, 3, [3, 5, 5, 3], ramp('#8a90a4')); }); ccL(g, (q) => { ddPot(q, 7, 1, [3, 6, 7, 7, 5], ramp('#c0644a')); R(q, '#6a4030', 6, 1, 3, 1); }); },
  strap(g) { ccL(g, (q) => { ddBox(q, 2, 2, 10, 7, ramp('#7a5648')); R(q, '#4e5a68', 1, 1, 12, 2); R(q, '#8c9cac', 1, 1, 11, 1); }); R(g, OUT, 4, 4, 6, 4); R(g, '#f8d070', 5, 5, 4, 2); R(g, '#8a5c3c', 7, 4, 1, 4); },
  bell(g) { ccL(g, (q) => { ddBox(q, 2, 3, 10, 6, ramp('#a06a40')); R(q, '#ecd08c', 1, 1, 12, 2); R(q, '#c49a50', 1, 3, 12, 1); }); R(g, OUT, 5, 4, 4, 4); R(g, '#8cc4dc', 6, 5, 2, 2); },
  // 雪團上停一隻小胖鳥
  pier(g) { ccL(g, (q) => { ddBall(q, 7, 8, 6.4, 3, ZA_SNOWC.concat('#ffffff')); }, '#7e96b4'); ccL(g, (q) => { ddBall(q, 7, 4.4, 3, 2.7, ramp('#d8a06a')); R(q, '#fff4e0', 5, 5, 3, 2); }); R(g, OUT, 6, 4, 1, 1); R(g, '#f0a030', 4, 5, 1, 1); },
  beast(g) { const T = ramp('#8cc4b0'); ccL(g, (q) => { R(q, T[2], 1, 6, 12, 3); R(q, T[4], 1, 6, 12, 1); for (const [x, d] of [[1, 1], [11, -1]]) { R(q, T[3], x, 3, 2, 4); R(q, T[4], x + (d > 0 ? 1 : -1), 2, 2, 2); } }); ccL(g, (q) => { ddBall(q, 7, 4.4, 2.8, 2.8, ramp('#f0c050')); }); },
  bam(g) { const L = ramp('#6a9a3e'); ccL(g, (q) => { for (let i = 0; i < 5; i++) { const x = 1 + i * 2.6 | 0, y = [4, 2, 1, 2, 4][i]; R(q, L[i & 1 ? 2 : 3], x, y, 2, 8 - y); R(q, L[4], x, y, 1, 3); } }); R(g, '#e0c078', 2, 7, 11, 1); R(g, '#c08048', 2, 8, 11, 1); ccL(g, (q) => { ddBall(q, 7, 6, 1.8, 1.8, ramp('#e8603c')); }); },
  gold(g) { const T = ramp('#e8b43c'); ccL(g, (q) => { R(q, T[2], 1, 7, 12, 2); R(q, T[4], 1, 7, 12, 1); for (const x of [2, 10]) { R(q, T[3], x, 4, 2, 3); R(q, T[4], x, 3, 1, 1); } }); ccL(g, (q) => { ddBall(q, 7, 4.4, 3, 3, ramp('#e0503c')); }); R(g, '#fff0b0', 6, 3, 1, 1); }
};
// 煙囪 12×14：照鎮的牆料；顏色 [身, 口]
const ZA_CHIM = { wild: ['brick', '#c0664e', '#8c8898'], guandao: ['stone', '#8e9aa4', '#5e6a78'], zhenxi: ['earth', '#d2a06a', '#8e6240'], zhenbei: ['stone', '#7c88a0', '#dce8f2'], zhendong: ['brick', '#a4b2ae', '#5f9490'], zhennan: ['earth', '#d4744a', '#8a4a30'] };
function zaChimney(g, m) {
  const [k, c, t] = ZA_CHIM[m] || ZA_CHIM.wild, T = ramp(c), C = ramp(t);
  ccL(g, (q) => { ccCyl(q, 2, 3, 8, 10, T); if (k === 'earth') { R(q, T[1], 3, 9, 4, 1); R(q, T[4], 4, 6, 2, 1); } else for (let y = 5, i = 0; y < 13; y += 3, i++) { R(q, T[0], 2, y, 8, 1); R(q, T[0], i & 1 ? 4 : 7, y + 1, 1, 2); } });
  ccL(g, (q) => { ddBox(q, 1, 1, 10, 3, C); }); R(g, '#241c2c', 3, 1, 6, 1); R(g, '#4a3e4c', 3, 2, 6, 1);
  if (m === 'zhenbei' || SEASON === 3 && m !== 'zhennan') { R(g, '#f4f8fc', 1, 0, 2, 2); R(g, '#f4f8fc', 9, 0, 2, 2); }
}
// 灶、爐靠著哪一格牆：先看北邊，再看西、東（掃一次留著，換圖或擺設變了再掃）
let ZA_CK = '', ZA_CS = new Set();
function zaStoves() {
  const key = zaMap() + BLD.length + ':' + S.t; if (key === ZA_CK) return ZA_CS; ZA_CK = key; ZA_CS = new Set(); const C = atCls();
  for (let k = 0; k < MW * MH; k++) { const c = C[OB[k]]; if (BIN[k] < 0 || !/^(cook|forge|med|kiln)$/.test(c || '')) continue; const W = (n) => (isWallObj(OB[n]) && OB[n] !== O.DOOR && OB[n] !== O.WALL_T); const n = [k - MW, k - 1, k + 1].find(W); if (n !== undefined) ZA_CS.add(n); }
  return ZA_CS;
}

/* ---------- 牆頂：畫進牆的小圖 ---------- */
const zaBldAt = (tx, ty) => { const n = BIN[K(tx, ty)]; return BLD[n] || ZF_B[n - ZF_B0] || null; };
// 外區沒有建築表的屋子：art_wall4.js 現算的（編號從 ZF_B0 起）
let ZF_B = []; const ZF_B0 = 20000;
// 是不是一棟屋子的外角：回傳 0 不是、1 左上 2 右上 3 左下 4 右下
function zaCorner(tx, ty) {
  const b = zaBldAt(tx, ty); if (!b) return 0; const l = tx === b.x, r = tx === b.x + b.w - 1, u = ty === b.y, d = ty === b.y + b.h - 1;
  return u && l ? 1 : u && r ? 2 : d && l ? 3 : d && r ? 4 : 0;
}
// 畫過角飾的格子（測試查這個）：圖:格 → 哪一種
const ZA_CORN = new Map();
{ const C0 = yjCap; yjCap = function (g, M, sx, sy, tx, ty, h) {
  if (!zaOn() || !inb(tx, ty)) return C0.apply(this, arguments);
  if (M.cap[0] === 'tower') return zaTower(g, M, sx, sy, tx, ty, h);
  const S = zaStyle(M, tx, ty), s = zaShape(tx, ty), k = K(tx, ty), o = OB[k], y0 = sy - 8;
  // 門（牢房的柵欄中間）左右沒有牆的、測試拿來畫樣子的空地：照一道東西向的牆
  if (!isWallObj(o) || (o === O.DOOR && !s.L && !s.R && !s.U && !s.D)) Object.assign(s, { L: true, R: true, U: false, D: false, V: false, H: true, su: 0, sd: isWallObj(o) ? 0 : 1, below: h > 8 });
  const n = h > 8 ? 24 : s.sd === 0 && s.H ? 8 : 8 + ZA_EN;
  const [c, q] = zaScr(), im = q.createImageData(16, 24), d = new Uint32Array(im.data.buffer);
  // 兩道牆相貼的縫：花邊凹進去的地方補深色，不要透出底下的地
  for (let y = 0; y < n; y++) for (let x = 0; x < 16; x++) d[y * 16 + x] = zaAt(S, s, x, y, tx, ty) || (y < 8 || h > 8 ? S.T[0] : 0);
  if (zaSnowy() && S.m !== 'snow') zaSnow(d, s, n, tx, ty);
  q.putImageData(im, 0, 0); g.drawImage(c, 0, 0, 16, n, sx, y0, 16, n);
  if (h <= 8 && s.sd !== 0) zaDrip(g, S, sx, y0 + n, tx, ty, o);
  // 簷下的影
  if (h <= 8 && s.sd !== 0 && o !== O.DOOR && o !== O.WIN_H && o !== O.WIN_S) { R(g, 'rgba(40,26,60,.2)', sx, y0 + n, 16, 1); R(g, 'rgba(40,26,60,.1)', sx, y0 + n + 1, 16, 1); }
  const at = zaCorner(tx, ty), b = zaBldAt(tx, ty);
  if (at) { const t = S.s.fall && at === 1 + (h2(b.x, b.y, 10113) * 4 | 0) ? 'fall' : S.corner; ZA_CORN.set(zaMap() + ':' + k, t); g.save(); if (at === 2 || at === 4) { g.translate(sx * 2 + 16, 0); g.scale(-1, 1); } g.drawImage(zaImg('c' + t, 14, 12, (q) => { ZA_CORNERS[t](q); if (SEASON === 3 && zaSnowy()) snowCap(q.canvas, 7); }), sx, sy - 12); g.restore(); }
  else if (b && o !== O.DOOR) {
    const mx = b.x + (b.w >> 1), my = b.y + (b.h >> 1), t = S.corner;
    if (zaStoves().has(k)) g.drawImage(zaImg('m' + zaMap(), 12, 14, (q) => zaChimney(q, zaMap())), sx + 2, sy - 12);
    else if ((b.w >= 8 && tx === mx && ty === b.y) || (b.h >= 8 && ty === my && (tx === b.x || tx === b.x + b.w - 1))) g.drawImage(zaImg('r' + t, 14, 10, (q) => ZA_CREST[t](q)), sx + 1, sy - 12 + (ty === b.y ? 0 : 5));
    else zaBit(g, S, s, sx, y0, tx, ty, h);
  }
}; }
let ZA_SCR = null;
const zaScr = () => ZA_SCR || (ZA_SCR = mkc(16, 24));
const zaSnowy = () => (SEASON === 3 && !!MAPS[zaMap()] && MAPS[zaMap()].region !== 'nanshan') || ZF_SNOW.has(zaMap());
// 簷口垂下來的：鎮北的冰凌、鎮南的長葉尖。門窗那一格不垂
function zaDrip(g, S, sx, y, tx, ty, o) {
  if (o === O.DOOR || o === O.WIN_H || o === O.WIN_S) return;
  if (S.m === 'snow' || (SEASON === 3 && S.m === 'tile' && zaSnowy())) for (let i = 1; i < 15; i += 3) { const n = (h2(tx * 16 + i, ty, 10101) * (S.m === 'snow' ? 6 : 4)) | 0; if (!n) continue; R(g, '#9cc4e0', sx + i, y, 2, n); R(g, '#eaf8ff', sx + i, y, 1, n); R(g, '#c4e2f2', sx + i, y + n, 1, 1); }
  if (S.m === 'palm') for (let i = 1; i < 15; i += 4) { const n = 1 + (h2(tx * 16 + i, ty, 10102) * 3 | 0), c = yjHex(S.T[2]); R(g, c, sx + i, y, 2, n); R(g, yjHex(S.T[1]), sx + i, y + n, 1, 1); }
}
const yjHex = (c) => '#' + ((c & 255) << 16 | (c & 0xff00) | (c >> 16 & 255)).toString(16).padStart(6, '0');
// 簷上低頻的小東西：缺一片瓦、一撮苔、一窩小鳥、幾片落葉
function zaBit(g, S, s, sx, y0, tx, ty, h) {
  const q = h2(tx, ty, 10110), x = sx + 3 + (h2(tx, ty, 10111) * 5 | 0), y = y0 + (h > 8 ? 4 + (h2(tx, ty, 10112) * 8 | 0) : s.sd !== 0 ? 4 : 1); if (S.m === 'snow') return;
  if (q < .04) { const P = ramp(SEASON === 3 ? '#8c9a84' : SEASON === 2 ? '#a89a4c' : '#76a052'); R(g, P[1], x, y + 1, 5, 2); R(g, P[2], x, y, 4, 2); R(g, P[4], x + 1, y, 2, 1); }
  else if (q < .065) { ccL(g, (c) => { R(c, '#c89a58', x, y + 1, 6, 2); R(c, '#e8c484', x, y + 1, 5, 1); }); R(g, '#fff4e0', x + 1, y, 2, 1); R(g, '#bfe0e8', x + 3, y, 2, 1); }
  else if (q < .1 && S.m === 'tile') { R(g, yjHex(S.T[0]), x, y, 3, 3); R(g, yjHex(S.R[1]), x, y, 3, 1); }
  else if (q < .13 && SEASON === 2) for (const [a, b] of [[0, 0], [3, 2], [5, 0]]) { R(g, '#e8a040', x + a, y + b, 2, 1); R(g, '#b86028', x + a + 1, y + b + 1, 1, 1); }
}
// 冬天：脊上一條軟軟的雪，簷口露出來；兩邊都是屋裡的那一段（隔牆）不積
const ZA_SN = ['#c2d2e4', '#f4f8fc', '#ffffff'].map(yjC);
function zaSnow(d, s, n, tx, ty) {
  for (let y = 0; y < n; y++) for (let x = 0; x < 16; x++) {
    if (!d[y * 16 + x]) continue;
    const v = s.V && (window.VD_OFF || s.sl || s.sr) ? zaCut(x, 16, s.sl, s.sr, ZA_EV) : null, h = s.H && y < 11 && (window.VD_OFF || s.su || s.sd) ? zaCut(y, s.below && !s.D ? 16 : 8, s.su, s.sd, ZA_EN) : null;
    const p = v && h ? (s.L && s.R ? h[3] : Math.min(v[3], h[3])) : (v || h || [0, 0, 0, 0])[3]; if (p > 1.1) continue;
    const lim = .52 + (yjWave(tx * 16 + x, ty, 0) + yjWave(ty * 16 + y, tx, 2) - 2) * .09;
    if (p > lim) d[y * 16 + x] = ZA_SN[p > lim + .3 ? 2 : p > lim + .12 ? 1 : 0];
  }
}

/* ---------- 挑出牆外的簷、簷影：畫進地面底圖 ---------- */
function zaEave(gs) {
  const w = 16 + ZA_EV * 2, h = 16 + ZA_EN, [c, q] = mkc(w, h), im = q.createImageData(w, h), d = new Uint32Array(im.data.buffer);
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) {
    const k = K(tx, ty), o = OB[k]; if (!isWallObj(o) || o === O.WALL_T) continue;
    const s = zaShape(tx, ty); if (s.sl !== 1 && s.sr !== 1 && s.su !== 1) continue;
    const base = o === O.WIN_H ? O.WALL_H : o === O.WIN_S ? O.WALL_S : o === O.DOOR ? (DOORS[k] && BLD[DOORS[k].b] ? BLD[DOORS[k].b].wall : O.WALL_H) : o; if (base === O.WALL_T) continue;
    const st = yjHomeHere(tx, ty), S = zaStyle(st ? yjGen(st.wall) : yjMat(base, tx, ty, WALLPAL[base]), tx, ty), bot = s.below ? 16 : 8 + ZA_EN;
    const L = !s.L && s.sl === 1, Rt = !s.R && s.sr === 1, U = !s.U && s.su === 1, x0 = L ? -ZA_EV : 0, x1 = Rt ? 16 + ZA_EV : 16;
    d.fill(0);
    for (let y = U ? -ZA_EN : 0; y < bot; y++) for (let x = x0; x < x1; x++) { if (y >= 0 && x >= 0 && x < 16) { x = 15; continue; } d[(y + ZA_EN) * w + x + ZA_EV] = zaAt(S, s, x, y, tx, ty); }
    q.putImageData(im, 0, 0); for (const g of gs) g.drawImage(c, tx * 16 - ZA_EV, ty * 16 - 8 - ZA_EN);
  }
}
// 影子：東邊、南邊各兩三像素
function zaShade(g) {
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) {
    const k = K(tx, ty), o = OB[k]; if (!isWallObj(o)) continue; const px = tx * 16, py = ty * 16, open = (a, b) => inb(tx + a, ty + b) && !isWallObj(OB[k + a + b * MW]) && BIN[k + a + b * MW] < 0;
    if (o !== O.WALL_T && open(1, 0)) { R(g, 'rgba(30,22,54,.18)', px + 20, py - 4, 2, 16); R(g, 'rgba(30,22,54,.09)', px + 22, py - 3, 1, 16); }
    if (open(0, 1)) { R(g, 'rgba(30,22,54,.13)', px, py + 19, 16, 2); R(g, 'rgba(30,22,54,.07)', px, py + 21, 16, 1); }
  }
}
{ const D0 = dcGround; dcGround = function (g, g2) { const r = D0.apply(this, arguments); if (zaOn()) for (const q of [g, g2]) zaShade(q); return r; }; }
{ const R0 = renderGround; renderGround = function () { const r = R0.apply(this, arguments); if (GROUND && zaOn() && !GROUND.za) { zaEave(GROUND.map(c => c.getContext('2d'))); GROUND.za = true; } return r; }; }

/* ---------- 城牆 ---------- */
// face 牆面的石、top 走道、mer 垛口的料、band 牆腰的一道、flag 掛的長旗 [底, 邊]、at 角台中間擺什麼、studs 銅釘
const ZA_CITY = {
  guandao: { face: ['stone', ['#74828e', '#6a7884', '#7e8c98']], top: ['#8b98a4', '#7d8a98', '#96a4ae'], mer: '#8492a0', band: '#5c6876', flag: ['#c8702e', '#f4d088'], at: 'lamp', moss: .1, n: 1 },
  zhenxi: { face: ['earth', ['#d6ae6c', '#ccA262', '#deb878']], top: ['#c8ae84', '#bca278', '#d2ba92'], mer: '#a8703e', wood: 1, band: '#8e5e38', flag: ['#f0ece0', '#3a3846'], at: 'drum', moss: 0, n: 2 },
  zhenbei: { face: ['boulder', ['#8fa9c0', '#829db6', '#9cb5ca']], top: ['#a2b2c4', '#94a6ba', '#aebccc'], mer: '#9cb4ca', band: '#6c86a2', flag: ['#2e6a68', '#c8e4dc'], at: 'fire', moss: 0, snow: 1, n: 3 },
  zhendong: { face: ['brick', ['#9cada6', '#90a29a', '#a8b8b0']], top: ['#aab8ae', '#9cacA2', '#b6c2b8'], mer: '#9cb0a6', band: '#6e857c', flag: ['#3e8a72', '#e8d48c'], at: 'flag', moss: .3, n: 4 },
  zhennan: { face: ['stone', ['#cc6a4a', '#c05e40', '#d67a58']], top: ['#d28a68', '#c67c5c', '#dc9878'], mer: '#c8644a', band: '#8a3830', flag: ['#b8342c', '#f4c04c'], at: 'torch', moss: 0, studs: 1, n: 5 }
};
const zaT = (x, y) => inb(x, y) && OB[K(x, y)] === O.WALL_T;
const zaRun = (x, y, dx, dy) => { let n = 1; for (const s of [1, -1]) for (let i = 1; i < 8 && zaT(x + dx * i * s, y + dy * i * s); i++) n++; return n; };
// 角台：橫、直兩道牆碰頭的那 2×2 格；回傳 [第幾欄, 第幾列]
function zaTurret(tx, ty) {
  const on = (x, y) => zaT(x, y) && zaRun(x, y, 1, 0) >= 4 && zaRun(x, y, 0, 1) >= 4; if (!on(tx, ty)) return null;
  const i = on(tx - 1, ty) ? 1 : 0, j = on(tx, ty - 1) ? 1 : 0; return on(tx - i, ty - j) && on(tx - i + 1, ty - j) && on(tx - i, ty - j + 1) && on(tx - i + 1, ty - j + 1) && !on(tx - i + 2, ty - j) && !on(tx - i, ty - j + 2) ? [i, j] : null;
}
// 一個垛口：上面看得到頂，前面看得到面；描邊用同色的深階，不用黑的（一排黑框會像鐵鍊）
function zaMerlon(g, C, x, y, w, h, top) {
  const T = ramp(C.mer), E = shade(T[0], .72); R(g, E, x, y, w, h + 1); R(g, T[2], x + 1, y + 1, w - 2, h - 1); R(g, T[4], x + 1, y + 1, w - 2, top); R(g, T[3], x + 1, y + top, w - 2, 1); R(g, T[1], x + 1, y + h - 1, w - 2, 1); R(g, T[1], x + w - 2, y + top + 1, 1, h - top - 1);
  if (C.wood) { for (let i = 3; i < w - 2; i += 3) R(g, T[1], x + i, y + top + 1, 1, h - top - 1); }
  if (C.snow || zaSnowy()) { R(g, '#f6fafd', x, y - 1, w, 2); R(g, '#ffffff', x + 1, y - 2, w - 3, 1); R(g, '#c2d6e6', x, y + 1, w, 1); }
}
function zaTower(g, M, sx, sy, tx, ty, h) {
  const m = zaMap(), C = ZA_CITY[m] || ZA_CITY.guandao, y0 = sy - 8, low = h > 8 ? 24 : 8, U = !zaT(tx, ty - 1), D = !zaT(tx, ty + 1), L = !zaT(tx - 1, ty), Rt = !zaT(tx + 1, ty), T = ramp(C.mer), E = shade(T[0], .72);
  // 走道
  const P = yjPat('slab', C.top), a = (tx * 16) & 127, b = (ty * 16 - 8) & 127, n = Math.min(low, 128 - b); g.drawImage(yjCanvas(P), a, b, 16, n, sx, y0, 16, n); if (n < low) g.drawImage(yjCanvas(P), a, 0, 16, low - n, sx, y0 + n, 16, low - n);
  if (C.snow || zaSnowy()) for (let j = 0; j < low; j++) for (let i = 0; i < 16; i++) { const v = vnoise((tx * 16 + i) / 15, (ty * 16 + j) / 8, 9705); if (v > .6) R(g, v > .65 ? '#f4f8fc' : '#cddbe8', sx + i, y0 + j, 1, 1); }
  // 女牆內側的影
  const sh = 'rgba(40,30,66,.2)'; if (U) R(g, sh, sx, y0 + 4, 16, 2); if (L) R(g, sh, sx + 5, y0, 2, low);
  // 四邊的女牆，每格一個大垛口
  if (U) { R(g, E, sx, y0, 16, 4); R(g, T[2], sx, y0 + 1, 16, 2); R(g, T[3], sx, y0 + 1, 16, 1); zaMerlon(g, C, sx + 3, y0 - 3, 10, 7, 3); }
  if (L) { R(g, E, sx, y0, 5, low); R(g, T[2], sx + 1, y0, 3, low); R(g, T[3], sx + 1, y0, 1, low); if (low > 8) zaMerlon(g, C, sx, y0 + (U ? 7 : 3), 6, 10, 7); }
  if (Rt) { R(g, E, sx + 11, y0, 5, low); R(g, T[2], sx + 12, y0, 3, low); R(g, T[1], sx + 14, y0, 1, low); if (low > 8) zaMerlon(g, C, sx + 10, y0 + (U ? 7 : 3), 6, 10, 7); }
  if (D && h <= 8) { R(g, E, sx, sy - 2, 16, 4); R(g, T[3], sx, sy - 1, 16, 1); R(g, T[2], sx, sy, 16, 1); zaMerlon(g, C, sx + 3, sy - 6, 10, 9, 4); }
  const q = zaTurret(tx, ty); if (q) { const y = q[1] * 16 + (q[1] ? 4 : 0), hh = q[1] ? 8 : 20; g.drawImage(zaImg('t' + m, 32, 28, (c) => zaTurretImg(c, C, m)), q[0] * 16, y, 16, hh, sx, y0 - (q[1] ? 0 : 4), 16, hh); }
}
// 角台 32×28：加高的一塊方台，四角大垛口，中間照鎮擺一樣
function zaTurretImg(g, C, m) {
  const T = ramp(C.mer), F = C.top.map((c) => shade(c, 1.06)); R(g, OUT, 0, 2, 32, 26); g.drawImage(yjCanvas(yjPat('slab', F)), 0, 0, 30, 20, 1, 4, 30, 20);
  R(g, T[3], 1, 3, 30, 2); R(g, T[2], 1, 4, 30, 1); R(g, T[2], 1, 4, 3, 20); R(g, T[1], 28, 4, 3, 20); R(g, T[2], 1, 21, 30, 6); R(g, T[4], 1, 21, 30, 1); for (let x = 5; x < 30; x += 7) { R(g, T[1], x, 22, 1, 3); R(g, T[1], x + 3, 25, 1, 2); } R(g, T[1], 1, 24, 30, 1); R(g, 'rgba(40,30,66,.18)', 4, 6, 24, 2);
  for (const [x, y] of [[0, 1], [12, 1], [24, 1], [0, 16], [24, 16]]) zaMerlon(g, C, x, y, 8, 9, 4);
  const fire = (x, y) => { R(g, '#e8602c', x - 2, y - 5, 5, 6); R(g, '#e8602c', x - 1, y - 7, 2, 2); R(g, '#f8b040', x - 1, y - 4, 3, 5); R(g, '#fff0a8', x, y - 2, 1, 3); };
  if (C.at === 'fire') { ccL(g, (q) => { ddBox(q, 10, 13, 12, 7, ramp('#7488a0')); R(q, ZA_SNOWC[2], 10, 13, 3, 1); R(q, ZA_SNOWC[2], 19, 13, 3, 1); }); ccL(g, (q) => { fireBig(q, 16, 13); }); }
  else if (C.at === 'drum') ccL(g, (q) => { ddBox(q, 11, 10, 11, 9, ramp('#b83c30'), 2); R(q, '#f4e4c0', 12, 10, 9, 3); R(q, '#fff8e4', 13, 10, 7, 1); for (const x of [12, 15, 18, 20]) R(q, '#f0c050', x, 14, 1, 1); R(q, '#7a4a30', 12, 19, 2, 1); R(q, '#7a4a30', 19, 19, 2, 1); });
  else if (C.at === 'lamp') { ccL(g, (q) => { ccCyl(q, 15, 12, 2, 8, ramp('#7a5648')); ddBox(q, 12, 18, 8, 2, ramp('#8a96a2')); }); ddLantern(g, 16, 7, 8, 8, ramp('#e08a3c'), 0); }
  else if (C.at === 'flag') ccL(g, (q) => { ccCyl(q, 12, 3, 2, 17, ramp('#8a6a48')); R(q, C.flag[0], 14, 5, 9, 7); R(q, shade(C.flag[0], 1.2), 14, 5, 9, 1); R(q, C.flag[1], 14, 11, 8, 1); R(q, C.flag[1], 17, 7, 3, 3); ddBox(q, 10, 18, 7, 2, ramp('#9cb0a6')); });
  else { ccL(g, (q) => { ddBox(q, 11, 14, 10, 5, ramp('#d09038')); R(q, ramp('#d09038')[4], 10, 13, 12, 1); R(q, '#8a3830', 13, 19, 6, 1); }); ccL(g, (q) => fireBig(q, 16, 13)); }
}
function fireBig(q, x, y) { R(q, '#e8602c', x - 4, y - 4, 8, 5); R(q, '#e8602c', x - 3, y - 7, 5, 4); R(q, '#e8602c', x - 1, y - 9, 2, 2); R(q, '#f8b040', x - 2, y - 4, 5, 5); R(q, '#f8b040', x - 1, y - 6, 2, 3); R(q, '#fff0a8', x - 1, y - 2, 3, 3); }

/* ---------- 匾：城門左邊兩格牆面，寫鎮名 ---------- */
const ZA_CH = {
  鎮: ['..#.....#..', '.#.#..#####', '#...#...#..', '.###..#####', '..#...#...#', '#####.#####', '..#...#...#', '#.#.#.#####', '#####.#...#'],
  渡: ['#...#....', '..#######', '#.#.#..#.', '..#######', '#.#.#..#.', '..#..##..', '..######.', '##..#.#..', '#.##...##'],
  陰: ['###..#...', '#.#.#.#..', '##.#.#.#.', '#.#.###..', '#.#...#..', '#.#####..', '##..#..#.', '#..#.#.#.', '#.######.'],
  西: ['#########', '...#.#...', '.#######.', '.#.#.#.#.', '.#.#.#.#.', '.##..###.', '.#.....#.', '.#######.', '.........'],
  北: ['...#.#...', '...#.#...', '...#.#.#.', '####.##..', '...#.#...', '...#.#...', '..##.#..#', '##.#.####', '...#.....'],
  東: ['....#....', '#########', '....#....', '.#######.', '.#..#..#.', '.#######.', '...###...', '.##.#.##.', '#...#...#'],
  南: ['....#....', '#########', '....#....', '#########', '#..#.#..#', '#.#####.#', '#...#...#', '#.#####.#', '#...#..##']
};
const ZA_NAME = { guandao: '渡陰', zhenxi: '鎮西', zhenbei: '鎮北', zhendong: '鎮東', zhennan: '鎮南' };
// 這一格是匾的第幾半：門洞（2–5 格寬、對面又是城牆）左邊數來第一、二格朝南的牆
function zaPlaqueAt(tx, ty) {
  if (!ZA_NAME[zaMap()]) return -1; const face = (x) => zaT(x, ty) && inb(x, ty + 1) && !isWallObj(OB[K(x, ty + 1)]); if (!face(tx)) return -1;
  let e = tx; while (e - tx < 2 && zaT(e + 1, ty)) e++; if (e - tx > 1) return -1;
  // 牆頭到門洞中間可能立著門樓（1–2 格）
  let g = e + 1, n = 0; while (n < 3 && inb(g, ty) && OB[K(g, ty)] && !zaT(g, ty)) { g++; n++; } let w = 0; while (w < 6 && inb(g + w, ty) && !zaT(g + w, ty)) w++; if (w < 2 || w > 5) return -1;
  return face(e - 1) && face(e) ? 1 - (e - tx) : -1;
}
function zaPlaque(g, sx, sy, i, m) {
  const im = zaImg('q' + m, 32, 13, (q) => {
    const Z = [...ZA_NAME[m]].map((c) => ZA_CH[c]), w = Z[0][0].length + Z[1][0].length + 1, x = (32 - w) >> 1; R(q, OUT, x - 3, 0, w + 6, 13); R(q, '#e0a838', x - 2, 1, w + 4, 11); R(q, '#fbe08c', x - 2, 1, w + 4, 1); R(q, m === 'zhennan' ? '#5c1e1c' : '#24304a', x - 1, 2, w + 2, 9);
    Z.forEach((G, z) => G.forEach((r, j) => { for (let k = 0; k < r.length; k++) if (r[k] === '#') R(q, '#fff0b8', x + (z ? Z[0][0].length + 1 : 0) + k, 2 + j, 1, 1); }));
  });
  g.drawImage(im, i * 16, 0, 16, 13, sx, sy + 3, 16, 13);
}
// 城牆的面
function zaCityFace(g, sx, sy, tx, ty) {
  const m = zaMap(), C = ZA_CITY[m] || ZA_CITY.guandao, H = (i) => h2(tx, ty, 10200 + i), B = ramp(C.band), F = ramp(C.face[1][0]);
  yjFill(g, C.face, sx, sy, 16, tx, ty);
  R(g, 'rgba(40,26,60,.3)', sx, sy + 3, 16, 2); R(g, 'rgba(40,26,60,.14)', sx, sy + 5, 16, 1);
  // 牆腳一排大石
  yjFill(g, ['stone', [shade(C.band, 1.12), C.band, shade(C.band, 1.2)]], sx, sy + 12, 4, tx, ty); R(g, B[4], sx, sy + 11, 16, 1); R(g, 'rgba(40,26,60,.34)', sx, sy + 15, 16, 1);
  if (C.wood && tx % 2 === 0) { R(g, OUT, sx + 6, sy + 5, 3, 3); R(g, ramp(C.mer)[3], sx + 7, sy + 6, 1, 1); }
  if (C.studs) for (const x of [3, 11]) { R(g, B[1], sx + x, sy + 7, 3, 3); R(g, '#e0a040', sx + x, sy + 7, 2, 2); R(g, '#fff0b0', sx + x, sy + 7, 1, 1); }
  const p = zaPlaqueAt(tx, ty); if (p >= 0) return zaPlaque(g, sx, sy, p, m);
  const r = tx % 8; if (r === 2 || r === 6) return void g.drawImage(zaImg('f' + m + r, 16, 14, (q) => (r === 2 ? zaTorch(q) : zaPennon(q, C))), sx, sy + 2);
  if (H(0) < C.moss) zaMoss(g, sx + 1 + (H(1) * 7 | 0), sy + 9, 6, H(2));
  else if (H(3) < .06) zaCrack(g, sx + 4 + (H(4) * 7 | 0), sy + 5, F);
  else if (H(3) < .16) { const x = sx + 2 + (H(5) * 8 | 0); R(g, F[3], x, sy + 6, 5, 3); R(g, F[4], x, sy + 6, 5, 1); R(g, F[1], x, sy + 9, 5, 1); }
  if (C.snow || zaSnowy()) { const x = sx + (H(6) * 6 | 0); R(g, '#cddbe8', x, sy + 14, 9, 1); R(g, '#f6fafd', x + 1, sy + 13, 7, 1); R(g, '#f6fafd', x, sy + 14, 8, 1); }
}
function zaTorch(g) { ccL(g, (q) => { ccCyl(q, 7, 7, 2, 6, ramp('#7a5036')); ddBox(q, 5, 6, 6, 2, CCT.ir); R(q, CCT.ir[2], 6, 10, 4, 1); }); R(g, '#e8602c', 6, 2, 4, 4); R(g, '#e8602c', 7, 0, 2, 2); R(g, '#f8b040', 7, 2, 2, 4); R(g, '#fff0a8', 7, 4, 2, 2); }
function zaPennon(g, C) { const T = ramp(C.flag[0]), E = ramp(C.flag[1]); ccL(g, (q) => { R(q, '#8a6040', 3, 1, 10, 1); R(q, T[2], 4, 2, 8, 8); R(q, T[3], 4, 2, 2, 8); R(q, T[1], 11, 2, 1, 8); R(q, T[2], 5, 10, 2, 1); R(q, T[2], 9, 10, 2, 1); R(q, E[2], 4, 9, 8, 1); }); ccSkip(g, E, C.n); }
// 旗上的花：一鎮一個
function ccSkip(g, E, n) { const P = { 1: ['.##.', '####', '####', '.##.'], 2: ['#..#', '####', '#.##', '.##.'], 3: ['.##.', '#..#', '####', '#..#'], 4: ['##..', '.##.', '..##', '.##.'], 5: ['#.#.', '####', '.##.', '#..#'] }[n]; P.forEach((r, j) => { for (let i = 0; i < 4; i++) if (r[i] === '#') R(g, E[3], 6 + i, 4 + j, 1, 1); }); }
function zaMoss(g, x, y, w, q) { const P = ramp(SEASON === 3 ? '#8c9a84' : SEASON === 2 ? '#a0964a' : '#76a052'), n = 3 + (q * 4 | 0); for (let i = 0; i < w; i++) { const hh = n - Math.abs(i - (w >> 1)) + (h2(i, x, 3) * 2 | 0); if (hh < 1) continue; R(g, P[2], x + i, y + 6 - hh, 1, hh); R(g, P[4], x + i, y + 6 - hh, 1, 1); } R(g, P[1], x, y + 5, w, 1); }
function zaCrack(g, x, y, F) { for (const [a, b] of [[0, 0], [1, 1], [0, 2], [1, 3], [2, 4], [1, 5]]) R(g, F[0], x + a, y + b, 1, 1); R(g, F[4], x + 2, y + 2, 1, 2); }

/* ---------- 屋子的牆面 ---------- */
// 掛物 12×11：每樣一張，用到才畫
const ZA_HANG = {
  hat: (g) => ccL(g, (q) => { const T = ramp('#d8ac5c'); ddBall(q, 6, 6, 5.4, 4.6, T); R(q, T[1], 3, 6, 6, 1); R(q, T[4], 5, 3, 2, 2); R(q, '#c0483a', 5, 10, 1, 1); }),
  coat: (g) => ccL(g, (q) => { const T = ramp('#a8844c'); for (let j = 0; j < 10; j++) { const w = 4 + Math.min(6, j); for (let i = 0; i < w; i++) R(q, T[(i + (j >> 2)) % 3 + 1], 6 - (w >> 1) + i, j + 1, 1, 1); } R(q, T[4], 4, 1, 4, 1); }),
  chili: (g) => ccL(g, (q) => { for (let j = 0; j < 9; j++) { const w = [2, 3, 3, 3, 3, 3, 2, 2, 1][j]; R(q, '#d83c2c', 6 - w, j + 1, w * 2, 1); R(q, '#f87850', 6 - w + (j & 1), j + 1, 1, 1); R(q, '#a02420', 6 + (j & 1), j + 1, 1, 1); } R(q, '#6a9a3e', 5, 0, 2, 2); }),
  garlic: (g) => ccL(g, (q) => { for (const [x, y] of [[4, 3], [8, 4], [4, 6], [8, 7], [6, 9]]) { ddBall(q, x, y, 1.9, 1.7, ramp('#f0e4d4')); } R(q, '#b89a58', 5, 0, 2, 2); }),
  corn: (g) => ccL(g, (q) => { for (const [x, y] of [[2, 2], [5, 3], [8, 2]]) { R(q, '#f0b83c', x, y, 2, 7); R(q, '#ffe07c', x, y, 1, 6); R(q, '#d08a28', x + 1, y + 3, 1, 1); R(q, '#e8dca0', x, y - 1, 2, 1); } R(q, '#8a6a40', 2, 0, 8, 1); }),
  net: (g) => { R(g, '#7a5a40', 0, 0, 12, 2); R(g, '#b88a60', 0, 0, 12, 1); for (let j = 0; j < 8; j++) for (let i = 0; i < 12; i++) if (((i + j) % 3 === 0 || (i - j + 12) % 3 === 0) && j < 8 - Math.abs(i - 5.5) * .5) R(g, '#e8dcb8', i, j + 2, 1, 1); for (const [x, y] of [[1, 7], [5, 9], [10, 7]]) { R(g, '#d8603c', x, y, 2, 2); R(g, '#f8a070', x, y, 1, 1); } },
  pan: (g) => ccL(g, (q) => { const T = ramp('#d88c44'); ddBall(q, 6, 5.5, 4.8, 4.6, T); ddBall(q, 6, 5.5, 2.6, 2.4, ramp('#c07434')); R(q, '#fff0c0', 3, 3, 2, 1); }),
  fish: (g) => { R(g, '#7a5a40', 0, 0, 12, 1); for (const [x, c] of [[1, '#9cb8c8'], [5, '#c8a080'], [9, '#a8c4b8']]) ccL(g, (q) => { const T = ramp(c); R(q, T[2], x, 3, 2, 6); R(q, T[4], x, 3, 1, 5); R(q, T[1], x + 1, 8, 1, 2); R(q, T[3], x, 1, 1, 2); }); },
  gourd: (g) => ccL(g, (q) => { const T = ramp('#d8a048'); ddBall(q, 6, 7.4, 3.2, 3, T); ddBall(q, 6, 3.6, 2, 1.9, T); R(q, '#6a8a3e', 6, 0, 1, 2); R(q, '#c83c34', 4, 5, 4, 1); }),
  pelt: (g) => ccL(g, (q) => { const T = ramp('#b8805a'); R(q, T[2], 3, 1, 6, 9); R(q, T[2], 1, 1, 10, 2); R(q, T[2], 1, 7, 10, 2); R(q, T[4], 4, 2, 2, 6); R(q, T[1], 8, 3, 1, 6); R(q, '#f4e8d4', 5, 9, 2, 2); }),
  antler: (g) => ccL(g, (q) => { ddBox(q, 4, 5, 4, 5, ramp('#8a5a3c')); for (const s of [0, 1]) { const x = (a) => (s ? 11 - a : a); R(q, '#f0e0c0', x(3), 4, 1, 2); R(q, '#f0e0c0', x(2), 2, 1, 3); R(q, '#f0e0c0', x(1), 0, 1, 3); R(q, '#f0e0c0', x(4), 1, 1, 2); } }),
  lantern: (g) => { R(g, OUT, 5, 0, 2, 2); ddLantern(g, 6, 2, 8, 7, CCT.rd, 0); },
  shield: (g) => ccL(g, (q) => { const T = ramp('#5a7ca4'); ddBall(q, 6, 5.5, 5, 5, ramp('#c8ccd8')); ddBall(q, 6, 5.5, 3.8, 3.8, T); ddBall(q, 6, 5.5, 1.5, 1.5, ramp('#f0c450')); }),
  spear: (g) => { for (const x of [2, 6, 10]) ccL(g, (q) => { R(q, '#a0704a', x, 3, 1, 8); R(q, '#e4e8f0', x, 0, 1, 3); R(q, '#d0483c', x, 3, 1, 1); }); R(g, '#7a5036', 0, 7, 12, 1); R(g, '#b98556', 0, 6, 12, 1); },
  note: (g) => ccL(g, (q) => { R(q, '#8a5c3c', 0, 1, 12, 9); R(q, '#b98556', 0, 1, 12, 1); R(q, '#f8f0d8', 2, 3, 4, 6); R(q, '#f0dca8', 7, 3, 4, 4); for (const y of [4, 6]) R(q, '#8c7c6c', 3, y, 2, 1); R(q, '#d04838', 8, 5, 2, 1); }),
  tool: (g) => { R(g, OUT, 0, 0, 12, 3); R(g, '#a0704a', 0, 1, 12, 1); ccL(g, (q) => { R(q, '#9a6a44', 2, 3, 1, 7); R(q, '#8c94a4', 1, 8, 3, 2); R(q, '#dce0e8', 1, 8, 3, 1); R(q, '#8c94a4', 6, 3, 1, 7); R(q, '#8c94a4', 7, 7, 1, 3); R(q, '#dce0e8', 6, 3, 1, 3); R(q, '#9a6a44', 10, 3, 1, 4); R(q, '#b4bac8', 9, 7, 3, 3); }); },
  shoe: (g) => { for (const x of [1, 7]) ccL(g, (q) => { R(q, '#a4acbc', x, 2, 1, 6); R(q, '#a4acbc', x + 3, 2, 1, 6); R(q, '#dce2ec', x, 1, 4, 1); }); },
  gua: (g) => ccL(g, (q) => { ddBox(q, 1, 0, 10, 11, ramp('#c8963c'), 3); ddBox(q, 3, 2, 6, 7, ramp('#a83830'), 1); ddBall(q, 6, 5.5, 2.2, 2.2, ramp('#c8e4ec')); }),
  fu: (g) => ccL(g, (q) => { for (let j = -5; j <= 5; j++) { const w = 5 - Math.abs(j); R(q, '#d03c30', 6 - w, 5 + j, w * 2 + 1, 1); } R(q, '#f8d060', 5, 3, 3, 1); R(q, '#f8d060', 6, 3, 1, 5); R(q, '#f8d060', 4, 5, 5, 1); }),
  herb: (g) => { R(g, '#7a5a40', 0, 0, 12, 1); for (const [x, c, d] of [[1, '#7cae52', '#f0c0d0'], [5, '#5c9a58', '#f8e08c'], [9, '#98b45c', '#c8b0e8']]) ccL(g, (q) => { const T = ramp(c); R(q, T[2], x, 2, 2, 5); R(q, T[4], x, 2, 1, 4); R(q, T[3], x - 1 < 0 ? 0 : x - 1, 5, 4 - (x === 9 ? 1 : 0), 3); R(q, d, x, 7, 2, 2); }); },
  bask: (g) => ccL(g, (q) => { const T = ramp('#cc9c58'); ddBox(q, 1, 4, 10, 6, T, 1); for (let i = 2; i < 10; i += 2) R(q, T[1], i, 6 + (i & 2 ? 0 : 1), 1, 2); R(q, T[3], 2, 1, 1, 3); R(q, T[3], 9, 1, 1, 3); R(q, T[4], 3, 0, 6, 1); }),
  fan: (g) => ccL(g, (q) => { const T = ramp('#e4d494'); ddBall(q, 6, 4.4, 4.6, 4.2, T); R(q, T[1], 6, 2, 1, 6); R(q, '#6ea46c', 4, 4, 2, 1); R(q, '#a0704a', 6, 8, 1, 3); }),
  sheaf: (g) => ccL(g, (q) => { const T = ramp('#e0b858'); for (let i = 0; i < 8; i++) { R(q, T[(i % 3) + 2], 2 + i, 1 + (i & 1), 1, 4); R(q, T[(i % 3) + 1], 2 + i, 6, 1, 4 - (i & 1)); } R(q, '#b0483a', 3, 5, 6, 1); })
};
// 用途 → 掛什麼；民居照鎮
const ZA_HOUSE = { wild: ['hat', 'chili', 'bask', 'garlic'], guandao: ['net', 'fish', 'hat', 'coat'], zhenxi: ['corn', 'chili', 'garlic', 'sheaf'], zhenbei: ['pelt', 'antler', 'fish', 'garlic'], zhendong: ['coat', 'hat', 'fan', 'herb'], zhennan: ['pan', 'corn', 'gourd', 'chili'] };
const ZA_USE = { shop: ['bask', 'lantern', 'gourd'], med: ['herb', 'gourd', 'herb'], cu: ['pan', 'tool', 'pan'], inn: ['lantern', 'gourd', 'chili', 'fish'], office: ['note', 'shield', 'lantern'], camp: ['spear', 'shield', 'note'], temple: ['gua', 'fu', 'lantern'], forge: ['tool', 'shoe', 'tool'], store: ['bask', 'sheaf', 'coat'] };
function zaUse(b) {
  const d = b.id; if (/^home_/.test(d)) return null;
  return /smith|forge/.test(d) ? 'forge' : /tong$/.test(d) ? 'cu' : /shrine|b_yi$|yizhuang|jihun|jing$/.test(d) ? 'temple' : /inn|jiuwei|cha$|tang$|bing$|xbche|bxn|dice/.test(d) ? 'inn' : /apoth|yao$/.test(d) ? 'med' : /bar\d?$|barr|camp|dawn|_ars|_jun|tower/.test(d) ? 'camp' : /fu$|board|jail/.test(d) ? 'office' : /store|granary|ration|cang$|salt|tan$/.test(d) ? 'store' : b.house || /_[a-z]*h\d+$|hut|_v\d|_s\d|ghost/.test(d) ? 'house' : 'shop';
}
// 牆上爬藤的比例
const ZA_VINE = { zhendong: .24, wild: .08, guandao: .08, zhenbei: 0 };
{ const F0 = yjFaceDraw; yjFaceDraw = function (g, M, sx, sy, tx, ty, L, Rt) {
  if (!zaOn() || !inb(tx, ty)) return F0.apply(this, arguments);
  if (M.cap[0] === 'tower') return zaCityFace(g, sx, sy, tx, ty);
  const r = F0.apply(this, arguments), k = K(tx, ty), b = zaBldAt(tx, ty), o = OB[k], use = b && isWallObj(o) && zaUse(b), inn = ty < MH - 1 && BIN[k + MW] >= 0, F = ramp((inn && M.inn || M.face)[1][0]), H = (i) => h2(tx, ty, 10300 + i), m = zaMap();
  if (b && !use) return r;
  if (use === 'forge') for (let i = 0; i < 3; i++) { const x = sx + (H(20 + i) * 12 | 0), w = 3 + (H(23 + i) * 3 | 0); R(g, 'rgba(50,38,52,.2)', x, sy + 2, Math.min(w, sx + 16 - x), 3 + (H(26 + i) * 5 | 0)); }
  const hole = o === O.DOOR || o === O.WIN_H || o === O.WIN_S; if (hole || !isWallObj(o)) return r;
  // 掛一樣：隔一格才掛，左右相鄰的不會同一樣
  let on = (tx + ty) % 2 === 0 && H(0) < (inn ? .5 : .62), Ls = use && (use === 'house' || (ZF_M[m] && !/^zfh/.test(use) && H(9) < .6) ? ZA_HOUSE[m] : ZA_USE[use]);
  // 屋裡：貨架行當的那幾家 art_goods2.js 已經掛了，只補官署、營房、廟、鐵鋪；前面擺著高東西的不掛
  if (inn && on) { const f = OB[k + MW]; on = /office|camp|temple|forge/.test(use || '') && !(typeof ykBldKinds === 'function' && ykBldKinds(BIN[k])) && !(f && OBJSPR[f] && OBJSPR[f].oy < 0); }
  if (!b || (m === 'qingqiu' && qkEave(tx, ty))) on = false;
  if (on) { const n = Ls[((tx >> 1) + ty) % Ls.length]; g.drawImage(zaImg('h' + n, 12, 12, ZA_HANG[n]), sx + 2, sy + (inn ? 2 : 4)); return r; }
  if (inn) { if (H(1) < .06) zaCrack(g, sx + 6, sy + 3, F); return r; }
  const q = H(2), vine = m in ZA_VINE ? ZA_VINE[m] : .03;
  if (q < vine && SEASON !== 3) zaVine(g, sx, sy, tx, ty);
  else if (q < vine + .08) zaPatch(g, m, sx + 3 + (H(3) * 5 | 0), sy + 5, F);
  else if (q < vine + .13) zaCrack(g, sx + 4 + (H(4) * 7 | 0), sy + 5, F);
  else if (q < vine + .19) zaMoss(g, sx + 2 + (H(5) * 6 | 0), sy + 9, 6, H(6));
  if ((zaSnowy() || m === 'zhenbei') && H(7) < .6) { const x = sx + (H(8) * 6 | 0); R(g, '#cddbe8', x, sy + 14, 9, 1); R(g, '#f6fafd', x + 1, sy + 13, 7, 1); R(g, '#f6fafd', x, sy + 14, 8, 1); }
  return r;
}; }
// 補過的地方：磚牆補泥、泥牆露磚
function zaPatch(g, m, x, y, F) {
  if (m === 'wild' || m === 'guandao' || m === 'zhenbei') { R(g, '#e4d4b4', x, y, 6, 4); R(g, '#f4e8cc', x, y, 5, 1); R(g, '#c4b08c', x + 1, y + 4, 5, 1); R(g, '#c4b08c', x + 6, y + 1, 1, 3); return; }
  const T = ramp(m === 'zhendong' ? '#a4b2ae' : '#c8705a'); R(g, T[0], x, y, 7, 5); for (const [a, b, w] of [[0, 0, 3], [4, 0, 3], [0, 2, 1], [2, 2, 3], [6, 2, 1], [1, 4, 3], [5, 4, 2]]) { R(g, T[2], x + a, y + b, w, 1); R(g, T[4], x + a, y + b, 1, 1); } R(g, F[4], x, y - 1, 7, 1);
}
// 爬藤：從牆腳往上，三兩朵小花
function zaVine(g, sx, sy, tx, ty) {
  const P = ramp(SEASON === 2 ? '#c8783c' : '#5c9a4c'), c = ['#f8f0f8', '#f4a8c0', '#f8d868'][(h2(tx, ty, 5) * 3) | 0];
  for (let i = 0; i < 9; i++) { const y = sy + 13 - i, x = sx + 6 + Math.round(Math.sin(i * .9 + tx) * 3); R(g, P[0], x + 1, y, 1, 1); if (i % 2 === 0) { R(g, P[1], x - 1, y + 1, 5, 1); R(g, P[2], x - 1, y - 1, 4, 2); R(g, P[4], x - 1, y - 1, 2, 1); } }
  if (SEASON < 2) for (const [a, b] of [[4, 6], [9, 10], [6, 12]]) { R(g, c, sx + a, sy + b, 2, 2); R(g, '#fff8d0', sx + a, sy + b, 1, 1); }
}

/* ---------- 柵、籬 ---------- */
// 看上下左右接不接得到，決定畫樁還是橫木；m：k 種類、w 木色
const ZA_FENCE = { [O.FENCE]: 'rail', [O.PALISADE]: 'pale', [O.GFENCE]: 'wattle', [O.XD_FENCE]: 'bam' };
const ZA_FW = { wild: '#a8703e', guandao: '#8e6450', zhenxi: '#b07c4a', zhenbei: '#8a7064', zhendong: '#a89058', zhennan: '#a8623e' };
function zaFenceMask(x, y, k) { const o = OB[k], J = (a, b) => { if (!inb(x + a, y + b)) return 0; const q = OB[K(x + a, y + b)]; return q === o || ZA_FENCE[q] || ZF_FENCE[q] || isWallObj(q) ? 1 : 0; }; return J(0, -1) | J(1, 0) << 1 | J(0, 1) << 2 | J(-1, 0) << 3; }
function zaFenceImg(o, m, v) {
  const kind = ZA_FENCE[o] || ZF_FENCE[o], town = zaMap(); return zaImg(['F', o, town, m, v].join(), 16, 32, (g) => {
    const U = m & 1, Rt = m & 2, D = m & 4, L = m & 8, hz = L || Rt || !(U || D), W = ramp(kind === 'bam' && !ZF_T[town] ? '#9ab058' : kind === 'wattle' ? '#b89a5c' : ZA_FW[town]), j = v % 3 - 1, by = 31;
    const x0 = L ? 0 : hz && Rt ? 7 : 0, x1 = Rt ? 16 : hz && L ? 9 : 16;
    if (hz) R(g, 'rgba(20,16,30,.2)', x0, by, x1 - x0, 1);
    // 直的那一段：從上面看下去的橫木
    const beam = (x, w, y0, y1) => { R(g, OUT, x, y0, w, y1 - y0); R(g, W[3], x + 1, y0, 1, y1 - y0); R(g, W[2], x + 2, y0, w - 4, y1 - y0); R(g, W[1], x + w - 2, y0, 1, y1 - y0); };
    const post = (x, y, w, T = W) => { ccL(g, (q) => { ccCyl(q, x, y + 1, w, by - y - 1, T); ddBox(q, x - 1, y - 1, w + 2, 3, T, 1); }); if (zaSnowy() || town === 'zhenbei') { R(g, '#f6fafd', x - 1, y - 2, w + 2, 2); R(g, '#c2d6e6', x - 1, y, w + 2, 1); } };
    if (kind === 'pale') {
      if (hz) { for (let i = 0; i < 4; i++) if (i * 4 + 4 > x0 && i * 4 < x1) { const t = 12 + (h2(i, v, 46) * 3 | 0); efPale(g, i * 4, t, by, W); if (zaSnowy()) { R(g, '#f6fafd', i * 4, t, 4, 2); R(g, '#c2d6e6', i * 4, t + 2, 4, 1); } } for (const y of [19, 26]) { R(g, OUT, x0, y - 1, x1 - x0, 4); R(g, W[3], x0, y, x1 - x0, 1); R(g, W[1], x0, y + 1, x1 - x0, 1); for (let x = x0 + 1; x < x1; x += 4) { R(g, DDT.st[3], x, y - 1, 2, 4); R(g, DDT.st[1], x + 1, y + 1, 1, 2); } } }
      else for (let i = 0; i < 3; i++) { const y = 6 + i * 5 + (h2(i, v, 47) * 2 | 0); for (const x of [4, 8]) { efPale(g, x - (i & 1), y + (x >> 3), by, W); if (zaSnowy()) R(g, '#f6fafd', x - (i & 1), y + (x >> 3), 4, 2); } }
      if (!(L && Rt) && !(U && D) || (L || Rt) && (U || D) || v % 4 === 3) { ccL(g, (q) => { ccCyl(q, 5, 9, 6, by - 9, ramp(shade(ZA_FW[town], .86))); ddBox(q, 5, 7, 6, 3, ramp('#d8a870'), 1); }); for (const y of [15, 24]) { R(g, '#4a4a58', 5, y, 6, 2); R(g, '#a0a4b4', 5, y, 5, 1); } if (zaSnowy()) { R(g, '#f6fafd', 5, 6, 6, 2); } }
      return;
    }
    if (kind === 'wattle') {
      const wv = (a, b, t, n) => { for (let y = t; y < t + n; y++) for (let x = a; x < b; x++) { const i = (x >> 1) + (y >> 1); R(g, W[(i & 1 ? 3 : 1) + (y & 1 ? 0 : 1) - (i & 1 ? 0 : 0)], x, y, 1, 1); } R(g, OUT, a, t - 1, b - a, 1); R(g, OUT, a, t + n, b - a, 1); };
      if (U || D) { const a = U ? 8 : 20, b = D ? 28 : 24; R(g, OUT, 5, a, 6, b - a); for (let y = a; y < b; y++) for (let x = 6; x < 10; x++) R(g, W[((x >> 1) + (y >> 1)) & 1 ? 3 : 2], x, y, 1, 1); }
      if (hz) wv(x0, x1, 21, 6); for (const x of hz ? [2, 11] : [6]) if (x >= x0 - 2 && x < x1) post(x, 18 + (x > 5 ? j : 0), 2); return;
    }
    if (kind === 'bam') {
      if (U || D) beam(5, 5, U ? 8 : 20, D ? 26 : 22);
      if (hz) { for (let x = 1; x < 16; x += 4) if (x >= x0 && x < x1) ccL(g, (q) => { ccCyl(q, x, 16 + (h2(x, v, 9) * 4 | 0), 2, by - 16 - (h2(x, v, 9) * 4 | 0), W); R(q, W[0], x, 24, 2, 1); }); for (const y of [20, 27]) { R(g, OUT, x0, y - 1, x1 - x0, 3); R(g, '#d8c080', x0, y, x1 - x0, 1); } } else post(6, 16 + j, 3);
      if (v % 3 === 0 && !zaSnowy()) { const P = ramp('#5c9a4c'); for (const [x, y] of [[2, 17], [6, 20], [10, 18], [12, 23]]) { R(g, P[1], x, y + 1, 4, 1); R(g, P[2], x, y, 3, 1); R(g, P[4], x, y - 1, 2, 1); } R(g, '#ffd84a', 7, 18, 2, 2); R(g, '#fff4b0', 7, 18, 1, 1); }
      return;
    }
    // 柵欄：兩道橫木、圓頭樁；直的看到橫木的頂
    if (U || D) { const a = U ? 5 : 21, b = D ? 28 : 23; R(g, OUT, 4, a + 4, 8, Math.max(0, b - a - 2)); beam(5, 6, a, b); if (v % 3 === 1 && U && D) R(g, W[1], 7, 12, 1, 5); }
    if (hz) for (const y of [20, 26]) { R(g, OUT, x0, y - 1, x1 - x0, 5); R(g, W[4], x0, y, x1 - x0, 1); R(g, W[3], x0, y + 1, x1 - x0, 1); R(g, W[1], x0, y + 2, x1 - x0, 1); if (v & 1) R(g, W[1], 12, y + 1, 3, 1); }
    post(6, 16 + j, 4);
    if (zaSnowy() && hz) for (const [a, b] of [[0, 5], [11, 5]]) if (a >= x0 - 1 && a < x1) R(g, '#f6fafd', a, 19, Math.min(b, x1 - a), 2);
  });
}
function zaFencePut(o, x, y, k) {
  const im = zaFenceImg(o, zaFenceMask(x, y, k), (h2(x, y, 10400) * 6) | 0, k), sx = x * 16 - camx + taJolt(k) + 8 - (im.width >> 1), sy = y * 16 - camy + 16 - im.height, a = hintEdge(x, y, k);
  if (a) { const e = edgeOf(im); vg.globalAlpha = a; for (const [dx, dy] of DIRS) vg.drawImage(e, sx + dx, sy + dy); vg.globalAlpha = 1; }
  vg.drawImage(im, sx, sy);
}
{ const D0 = drawObj; drawObj = function (o, x, y, k, fr) { return ZA_FENCE[o] && zaOn() ? zaFencePut(o, x, y, k) : D0.apply(this, arguments); }; }
