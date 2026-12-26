'use strict';
/* V2-A4 有頂的東西：棚、亭、帳、門樓、塔、祠、井、攤。只換畫：大小、錨點、佔格、樣子數、一格幾毫秒都照原來登記的。
 *   zcDef(名字們, fn(g, v, f, 舊畫法), { town 照所在的鎮換料, sn 冬天積雪, tab 換 CCD 裡那一筆（外面還有人包著畫匾、掛燈的）})
 *   zcRoof(q, x, y, w, h, 料, { in 頂上兩邊各縮幾格, T 換色, ice 0 不掛冰 })  一片正面看的坡頂；料見 ZC_T
 *   zcAwn    攤子的棚：上面是那座鎮的頂、下面一條攤子自己顏色的布緣；舊攤子畫到 ccAwn 時借換成它，貨不動
 *   zcTent   帳篷：帳頂的褶、拉繩、地樁、捲起的門簾、補丁、一圈軍色的布緣
 * 開關 window.ZC_OFF：載入前設好就畫回原樣（中途切換要讓 render.js 重建一次物件圖：GSEASON = -1）。 */
const ZC_T = {
  oth: ramp('#d2ae60'), wild: ramp('#968ca0'), guandao: ramp('#586a84'), zhenxi: ramp('#d8ac6c'), zhenbei: ['#8fa6c4', '#b8cce2', '#dce8f4', '#f6faff', '#ffffff'],
  zhendong: ramp('#58a0a8'), zhennan: ramp('#78a842'), gold: ramp('#dea23a'), bam: ramp('#9ab052'), cloth: ramp('#d8b078')
};
const ZC_ICE = '#d8f2fc', ZC_ICE2 = '#9ccbe8', ZC_SN = ['#a8bcd6', '#d6e3f0', '#f8fcff'];
let ZC_COLD = false;   // 這一張正在畫冬天的
// 貨的顏色不跟著鎮換（ynWith 會把陶、藤換掉）
const ZC_GD = ['po', 'py', 'st', 'sk', 'lq'].map(n => [DDT, n, DDT[n]]);
const ZC = {}, ZC_TAB = [CCD, DDD, XGD];

/* ---------- 頂 ---------- */
function zcRoof(q, x, y, w, h, st = YNK.st, o = {}) {
  const T = o.T || ZC_T[st] || ZC_T.oth, tile = st === 'wild' || st === 'zhendong' || st === 'gold', rnd = st === 'zhenbei' || st === 'zhennan' || st === 'oth';
  const ins = o.in === undefined ? Math.min(6, w * .14 | 0) : o.in, mid = w >> 1, top = new Array(w).fill(-1), curl = st === 'zhendong' || st === 'gold';
  const put = (i, j, c) => { if (i < 0 || i >= w || c < 0) return; if (top[i] < 0) top[i] = j; R(q, T[Math.max(0, Math.min(4, c))], x + i, y + j, 1, 1); };
  for (let j = 0; j < h; j++) {
    const u = h > 1 ? j / (h - 1) : 1, k = Math.round(ins * (rnd ? 1 - Math.sqrt(1 - (1 - u) * (1 - u)) : st === 'zhenxi' ? (j ? 0 : 1) : 1 - Math.pow(u, 1.5)));
    for (let i = k; i < w - k; i++) {
      const e = Math.min(i, w - 1 - i), dim = i > w * .8 ? 1 : 0; let c = 2;
      if (curl && e < 4) { const lift = [3, 2, 1, 1][e]; if (j > h - 1 - lift) continue; if (j === h - 1 - lift) { put(i, j, 1); continue; } if (j === h - 2 - lift) { put(i, j, 4); continue; } }
      if (tile) {
        const p = (i - mid + 400) % 4;
        if (j < 2) c = j ? 1 : 4;
        else if (j >= h - 2) c = p < 2 ? (j === h - 2 ? 4 - p : 3 - p) : j === h - 2 ? 1 : 0;
        else c = [3, 4, 2, 1][p] - ((j + (((i - mid + 400) >> 2) & 1)) % 3 === 0 ? 1 : 0) - dim;
      } else if (st === 'guandao') {
        const r = (j - 1) / 3 | 0, s = (i + (r & 1) * 3 + 60) % 6, n = h2((i + (r & 1) * 3) / 6 | 0, r, 931 + w);
        if (!j) c = 4; else if (j === h - 1) c = s < 5 ? 1 : -1; else c = s === 5 ? 0 : (j - 1) % 3 === 0 ? 3 + (n < .3 ? 1 : 0) : (j - 1) % 3 === 2 ? 1 : n > .75 ? 3 : 2;
        if (c > 1) c -= dim;
      } else if (st === 'zhenxi') {
        if (j >= h - 3) { const p = (i - mid + 402) % 5; if (j === h - 3) c = 1; else { R(q, p === 4 ? YN_K.zhenxi.D[0] : YN_K.zhenxi.W[j === h - 2 ? (p < 2 ? 4 : 3) : p < 2 ? 3 : 1], x + i, y + j, 1, 1); if (top[i] < 0) top[i] = j; continue; } }
        else { const n = h2(i >> 1, j, 933); c = j === 0 ? 4 : n < .14 ? 4 : n > .84 ? 2 : 3; }
      } else if (st === 'zhenbei') {
        const low = h - 2 + [0, 1, 1, 1, 0, 0][(i + 3) % 6]; if (j > low) continue;
        c = j === 0 ? 4 : j >= low ? 0 : j === low - 1 ? 1 : i > w * .76 ? 2 : h2(i >> 1, j >> 1, 934) < .12 ? 2 : 3;
      } else if (st === 'zhennan') {
        const r = j >> 2, p = (i + (r & 1) * 2 + 40) % 4, jj = j & 3; c = jj === 0 ? 3 : [4, 3, 2, 1][p] - (jj === 3 ? 1 : 0); if (jj === 3 && p > 1) c = p - 2; if (!j) c = 4;
        if (j === h - 1 && p > 1) continue; c -= dim;
      } else if (st === 'bam') { const p = (i - mid + 402) % 3; c = p === 0 ? 4 : p === 1 ? 3 : 1; if ((j + (((i - mid + 402) / 3 | 0) % 3) * 2) % 7 === 3) c = 1; if (j === h - 1) c = p === 2 ? -1 : 2 - p; c = c > 0 ? c - dim : c; }
      else if (st === 'cloth') { const p = (i - mid + 408) % 8; c = !j ? 4 : p === 7 ? 1 : p < 2 ? 3 : j > h - 3 ? 1 : 2; }
      else { const n = h2(i, j >> 2, 935); c = !j ? 4 : j >= h - 2 ? ((i * 7 + 3) % 5 < 2 && j === h - 1 ? -1 : 1) : n < .28 ? 3 : (i + (j >> 2)) % 3 ? 2 : 1; if (j === (h * .55 | 0)) c = 1; if (j === (h * .55 | 0) + 1) c = 4; c = c > 1 ? c - dim : c; }
      put(i, j, c);
    }
  }
  // 頂上的壓脊與角飾
  if (tile && w > 20) { const M = curl ? YS_GD : T; for (const i of [ins, w - ins - 3]) { R(q, M[3], x + i, y - 1, 3, 1); R(q, M[4], x + i, y - 1, 1, 1); if (curl) R(q, M[4], x + (i < mid ? i : i + 2), y - 2, 1, 1); } }
  if (st === 'zhennan') { R(q, YN_ROPE[4], x + ins, y + 1, w - ins * 2, 1); for (let i = ins + 1; i < w - ins; i += 3) R(q, YN_ROPE[1], x + i, y + 1, 1, 1); }
  if (st === 'zhenbei' && o.ice !== 0) for (let i = 1; i < w - 1; i++) { const n = h2(i, w + h, 936); if (n < .34 && (i % 6) < 4) { const l = 1 + (n * 9 | 0) % (o.ice || 3); R(q, ZC_ICE, x + i, y + h - 1, 1, l); R(q, ZC_ICE2, x + i, y + h - 1 + l, 1, 1); } }
  // 冬天：從頂往下蓋一層，下緣圓圓的
  if (ZC_COLD && st !== 'zhenbei') { const d = Math.max(2, Math.round(h * .36)); for (let i = 0; i < w; i++) if (top[i] >= 0) { const l = d - (Math.min(i, w - 1 - i) < 2 ? 1 : 0) + [0, 1, 1, 0, -1, -1, 0][(i + h) % 7], t = top[i]; R(q, ZC_SN[2], x + i, y + t, 1, l); if (i > w * .75) R(q, ZC_SN[1], x + i, y + t + 1, 1, l - 1); R(q, ZC_SN[0], x + i, y + t + l - 1, 1, 1); } }
}
// 頂下面的影：接在頂的下緣
const zcShade = (g, x, y, w, h = 2) => { R(g, 'rgba(30,20,44,.42)', x, y, w, 1); if (h > 1) R(g, 'rgba(30,20,44,.24)', x, y + 1, w, h - 1); };
// 布緣：一條一條兩色，下緣剪成圓的
function zcVal(q, x, y, w, A, B, h = 3, sw = 4) { for (let i = 0; i < w; i++) { const T = (i / sw | 0) & 1 ? B : A, k = i % sw; for (let j = 0; j < h + 1; j++) if (j < h || (k && k < sw - 1)) R(q, T[j === 0 ? 1 : j < 2 ? 3 : k === sw - 1 ? 1 : 2], x + i, y + j, 1, 1); } }
// 柱：木、箍、樁腳照鎮（YNK）
const ZC_BAM = ramp('#a8b85c');
function zcPost(q, x, y, h, w = 2) {
  const s = YNK.st, W = s === 'zhendong' ? ZC_BAM : s === 'guandao' ? YNK.D : YNK.W, b = y + h; ccCyl(q, x, y, w, h, W);
  if (s === 'wild') { ccBox(q, x - 1, b - 4, w + 2, 4, YNK.BK); R(q, YNK.BK[1], x - 1, b - 2, w + 2, 1); }
  else if (s === 'guandao') for (let j = y + 3; j < b - 1; j += 8) { R(q, YNK.M[4], x, j, w, 1); R(q, YNK.M[1], x, j + 1, w, 1); }
  else if (s === 'zhenxi') for (const j of [y + 2, b - 5]) { R(q, YN_ROPE[4], x, j, w, 1); R(q, YN_ROPE[2], x, j + 1, w, 1); }
  else if (s === 'zhenbei') { ddBox(q, x - 1, b - 4, w + 2, 4, YNK.BK, 1); R(q, '#ffffff', x - 1, b - 4, w + 1, 1); }
  else if (s === 'zhendong') for (let j = y + 3; j < b; j += 5) R(q, W[0], x, j, w, 1);
  else if (s === 'zhennan') { R(q, YS_GD[4], x, y + 2, w, 1); R(q, YS_GD[2], x, b - 3, w, 1); }
  else { R(q, W[4], x, y, w, 1); R(q, W[0], x, b - 1, w, 1); }
}
// 借換一種共用的料，畫完還回去
function zcWith(L, fn) { const B = L.map(([T, n]) => T[n]); L.forEach(([T, n, v]) => { T[n] = v; }); try { return fn(); } finally { L.forEach(([T, n], i) => { T[n] = B[i]; }); } }

/* ---------- 攤子的棚 ---------- */
function zcAwn(q, x, y, w, a, b) {
  const A = ramp(a), B = ramp(b), s = YNK.st, h = 6;
  if (s === 'oth') {   // 六鎮以外：鼓鼓的布棚，前緣一道亮邊
    for (let i = 0; i < w; i++) { const T = (i >> 2) & 1 ? B : A, k = i & 3, e = Math.min(i, w - 1 - i), t0 = e < 1 ? 2 : e < 3 ? 1 : 0; for (let j = t0; j < 9; j++) { if (j === 8 && (k === 0 || k === 3)) continue; R(q, T[j === t0 ? 4 : j < 3 ? 3 : j === 5 ? 1 : j === 6 ? 4 : j > 6 ? (k === 3 ? 1 : 2) : k === 3 ? 1 : 2], x + i, y + j, 1, 1); } }
    if (ZC_COLD) for (let i = 1; i < w - 1; i++) { const l = 2 + (i % 5 < 2 ? 1 : 0); R(q, ZC_SN[2], x + i, y, 1, l); R(q, ZC_SN[0], x + i, y + l - 1, 1, 1); }
    return;
  }
  zcVal(q, x, y + h - 1, w, A, B, 3); zcRoof(q, x, y, w, h, s, { in: w > 20 ? 3 : 2, ice: 1 });
}
const zcStall = (g, v, f, old) => {
  const a0 = ccAwn, p0 = ccPlank, t = Math.max(0, YN_TOWNS.indexOf(YNK.st) - 1);
  ccAwn = zcAwn; if (YNK.st !== 'oth') ccPlank = (q, x, y, w, h, T, bw, s) => { if (w < 13 || h < 6 || h > 10) return p0(q, x, y, w, h, T, bw, s); const c = ccPlank; ccPlank = p0; yiFront(q, { t }, x, y, w, h); ccPlank = c; };
  try { zcWith(ZC_GD, () => old(g, v, f)); } finally { ccAwn = a0; ccPlank = p0; }
};

/* ---------- 帳篷 ---------- */
// cx 中心、by 帳腳那一列、r 半寬、h 高；C 帳布、B 布緣的軍色
function zcTent(g, cx, by, r, h, C, B, o = {}) {
  const top = by - h, wall = Math.max(3, h * .24 | 0), hw = (j) => { const u = j / (h - wall); return j > h - wall ? r - 1 : Math.max(.8, r * (.1 + .9 * Math.pow(u, .82))); };
  const W = g.canvas.width; ccSh(g, Math.max(0, cx - r - 1), by - 1, Math.min(W, r * 2 + 2));
  // 拉繩與地樁（畫在帳後面）
  for (const d of [-1, 1]) { const x0 = cx + d * (r - 1), y0 = by - wall - 1, n = o.rope || 3; for (let i = 0; i < n; i++) R(g, YN_ROPE[i & 1 ? 2 : 3], Math.round(x0 + d * i - (d > 0 ? 1 : 0)), y0 + Math.round(i * wall / n), 1, 2); ccL(g, (q) => { const x = Math.max(0, Math.min(W - 2, x0 + d * n - (d > 0 ? 1 : 0))); R(q, CCT.wd[4], x, by - 2, 1, 3); R(q, CCT.wd[1], x + 1, by - 2, 1, 3); }); }
  ccL(g, (q) => {
    R(q, CCT.wd[4], cx - 1, top - 2, 1, 4); R(q, CCT.wd[1], cx, top - 2, 1, 4);
    for (let j = 0; j <= h; j++) { const k = hw(j); for (let x = Math.round(cx - k); x < Math.round(cx + k); x++) { const a = (x + .5 - cx) / k, s = Math.abs(((a + 1) * 2.5) % 1), low = j > h - wall; let c = a < -.45 ? 4 : a < .1 ? 3 : a < .62 ? 2 : 1; if (s < .5 / k * 2.5) c--; if (low) c = Math.max(1, c - 1); if (j === h) c = 1; R(q, C[Math.max(0, c)], x, top + j, 1, 1); } }
    const j = h - wall, k = r; for (let x = cx - k; x < cx + k; x++) { const s = (x - cx + 300) % 3; R(q, B[x < cx - k * .3 ? 4 : x < cx + k * .5 ? 3 : 2], x, top + j - 1, 1, 1); R(q, B[2], x, top + j, 1, 1); if (s !== 2) R(q, B[1], x, top + j + 1, 1, 1); }
  });
  // 門：尖頂的三角口，裡面透一點燈光；左邊一片簾子掀起來綁著
  const dh = Math.round(h * .62), dw = Math.max(3, r * .42 | 0), dx = cx + (o.door || 0);
  for (let j = 0; j < dh; j++) { const k = Math.round(dw * Math.pow((j + 1) / dh, .75)), y = by - dh + j + 1; R(g, OUT, dx - k - 1, y, k * 2 + 2, 1); if (j) R(g, j > dh * .7 ? '#5a3a44' : '#38283e', dx - k, y, k * 2, 1); }
  for (let j = 1; j < dh; j++) { const k = Math.round(dw * Math.pow((j + 1) / dh, .75)), l = Math.max(1, Math.round(k * (j < dh * .6 ? .9 : .9 - (j / dh - .6) * 1.4))), y = by - dh + j + 1; R(g, C[4], dx - k, y, l, 1); R(g, C[1], dx - k + l - 1, y, 1, 1); }
  R(g, B[3], dx - dw, by - (dh * .4 | 0), Math.max(2, dw - 1), 1); R(g, '#ffcf6a', dx + (dw >> 1), by - 2, 1, 2); R(g, '#fff0b0', dx + (dw >> 1), by - 2, 1, 1);
  if (o.patch) for (const [x, y, T] of o.patch) { ddBox(g, x, y, 3, 3, T, 0); R(g, OUT, x - 1, y + 1, 1, 1); R(g, OUT, x + 3, y + 1, 1, 1); }
  if (ZC_COLD) for (let j = 0; j < h * .5; j++) { const k = hw(j); for (let x = Math.round(cx - k); x < cx + k * (.7 - j / h); x++) R(g, (x + j) % 4 && j < h * .4 ? ZC_SN[2] : ZC_SN[1], x, top + j, 1, 1); }
}

/* ---------- 登記 ---------- */
function zcDef(names, fn, o = {}) {
  for (const n of names.split(' ')) {
    const id = O[n]; ZC[id] = { n, o, wrap: (old) => {
      const F = (g, v, f) => { if (window.ZC_OFF) return old(g, v, f); const c0 = ZC_COLD; ZC_COLD = !!o.sn && SEASON === 3; try { fn(g, v, f, old); if (ZC_COLD) snowCap(g.canvas, id); } finally { ZC_COLD = c0; } };
      F.ms = old.ms; F.sn = true; return F;
    } };
    if (o.town && !window.ZC_OFF && !YN_S[id]) YN_S[id] = { o: id };
    if (o.tab) CCD[n] = ZC[id].wrap(CCD[n]);
  }
}
// 把上面 h 列清掉，換一片新的頂；x、y、w、rh 是頂的位置與高
function zcTop(h, x, y, w, rh, st, o = {}) {
  return (g, v, f, old) => {
    old(g, v, f); let K = null; if (o.keep) { const [a, b, c, d] = o.keep; const [k, q] = mkc(c, d); q.drawImage(g.canvas, a, b, c, d, 0, 0, c, d); K = k; }
    g.clearRect(0, 0, g.canvas.width, h); if (o.posts) ccL(g, (q) => { for (const p of o.posts) zcPost(q, p, y + rh - 2, h - y - rh + 3, o.pw || 2); });
    if (o.mid) o.mid(g, v, f); const s = typeof st === 'function' ? st(v) : st || YNK.st;
    ccL(g, (q) => zcRoof(q, x, y, w, rh, s, o)); if (o.val) ccL(g, (q) => zcVal(q, x + 2, y + rh, w - 4, ...o.val)); if (o.sh) zcShade(g, o.sh[0], o.sh[1], o.sh[2], o.sh[3]);
    if (K) g.drawImage(K, o.keep[0], o.keep[1]); if (o.end) o.end(g, v, f);
  };
}
const ZC_IN = (st, fn) => (g, v, f, old) => ynWith(st, () => fn(g, v, f, old));

zcDef('STALL MSTALL FSTALL FL_STALL JFSTALL SE_NSTALL YU_STALL TWSTALL WC_SHUTAN ZX_STALL', zcStall, { town: 1, sn: 1 });
for (const [n, t] of [['HWX_EXPO', 'oth'], ['HS2_FSTALL', 'oth'], ['XB_STALL', 'zhenxi'], ['DH_STALL', 'zhenbei'], ['ZY_STALL', 'zhendong']]) zcDef(n, ZC_IN(t, zcStall), { sn: 1 });
zcDef('ZN2_STALL', ZC_IN('zhennan', (g, v, f, old) => { zcStall(g, v, f, old); if (v & 1) return; g.clearRect(0, 0, 16, 10); ccL(g, (q) => { for (const x of [1, 13]) zcPost(q, x, 7, 6); zcRoof(q, 0, 2, 16, 6, 'zhennan', { in: 2 }); }); }), { sn: 1 });

/* ---------- 井、棚柱、馬廄 ---------- */
zcDef('WELL', (g, v, f, old) => {
  const s = YNK.st; zcWith(s === 'oth' ? [] : [[CCT, 'st', s === 'zhenxi' || s === 'wild' || s === 'zhennan' ? YNK.BK : s === 'zhendong' ? ramp('#b4c0b8') : YNK.BK]], () => old(g, v, f));
  g.clearRect(0, 0, 16, 5); ccL(g, (q) => { for (const x of [1, 13]) zcPost(q, x, 4, 8); }); R(g, CCT.cl[3], 7, 6, 1, 2);
  ccL(g, (q) => zcRoof(q, 0, 1, 16, 6, s === 'oth' ? 'oth' : s, { in: 4, ice: 2 }));
}, { town: 1, sn: 1 });
zcDef('ZD_WELL', ZC_IN('zhendong', (g, v, f, old) => { old(g, v, f); g.clearRect(0, 0, 16, 6); ccL(g, (q) => { for (const x of [1, 13]) zcPost(q, x, 5, 6); }); ccL(g, (q) => zcRoof(q, 0, 1, 16, 6, 'zhendong', { in: 4 })); }), { sn: 1 });
zcDef('ST_POST', (g) => {
  ccSh(g, 4, 25, 8); ccL(g, (q) => zcPost(q, 6, 7, 20, 4)); zcShade(g, 6, 9, 4);
  ccL(g, (q) => { for (const [x, d] of [[5, -1], [10, 1]]) for (let i = 0; i < 3; i++) R(q, YNK.W[2], x + d * i, 11 - i, 1, 2); zcRoof(q, 0, 1, 16, 8, 'oth', { in: 5, T: YI_STRAW[Math.max(0, YN_TOWNS.indexOf(YNK.st) - 1)] }); });
  R(g, YNK.C[0][3], 4, 4, 8, 1); R(g, YNK.C[0][1], 4, 5, 8, 1);
}, { town: 1, sn: 1 });
// 馬往下挪四格，頭才不會被簷蓋住
const zcBarn = (rh, posts) => (g, v, f, old) => {
  const m0 = mtSide; mtSide = (q, x, y, C) => m0(q, x, y + 4, C); try { old(g, v, f); } finally { mtSide = m0; } g.clearRect(0, 0, 48, rh); R(g, CCT.dk[1], 34, rh, 5, 3); ccL(g, (q) => { for (const x of posts) zcPost(q, x, rh - 1, g.canvas.height - rh - 2); }); ccL(g, (q) => zcRoof(q, 0, 1, 48, rh, YNK.st, { in: 4 })); };
zcDef('MT_STABLE', zcBarn(7, [1, 45]), { town: 1, sn: 1 });
zcDef('ZY_STABLE', ZC_IN('zhendong', zcBarn(7, [1, 23, 45])), { sn: 1 });

/* ---------- 棚 ---------- */
zcDef('SHED', (g, v, f, old) => {   // 破棚：草頂塌了一角、補了一塊布
  zcTop(9, 0, 1, 32, 9, 'oth', { in: 5, posts: [2, 28] })(g, v, f, old); ccL(g, (q) => { ddBox(q, 8, 4, 6, 5, CCT.rd, 0); R(q, CCT.rd[4], 9, 5, 1, 3); }); for (const [x, y] of [[7, 4], [14, 7]]) R(g, CCT.cl[4], x, y, 1, 1);
  for (const [x, y, w] of [[21, 6, 4], [22, 5, 2], [22, 7, 3]]) R(g, OUT, x, y, w, 1); for (const [x, h] of [[18, 3], [26, 2], [5, 2]]) R(g, ZC_T.oth[1], x, 10, 1, h);
}, { sn: 1 });
zcDef('HS_SHED', ZC_IN('guandao', zcTop(5, 0, 1, 32, 7, 'guandao', { in: 3, sh: [3, 9, 26] })), { sn: 1 });
zcDef('WH_SHED', (g) => {   // 草棚：圓圓的草頂、兩根歪柱，底下一堆乾草
  ccSh(g, 1, 21, 22); R(g, '#4a3830', 4, 12, 16, 9); ccL(g, (q) => { ddBall(q, 12, 19, 7, 4.6, ZC_T.oth); for (const [x, y] of [[8, 18], [13, 16], [15, 19]]) R(q, ZC_T.oth[4], x, y, 2, 1); });
  ccL(g, (q) => { for (const x of [2, 20]) zcPost(q, x, 10, 12); zcRoof(q, 0, 1, 24, 11, 'oth', { in: 8 }); }); zcShade(g, 3, 13, 18); ccL(g, (q) => { R(q, YN_ROPE[4], 9, 1, 6, 1); R(q, YN_ROPE[2], 9, 2, 6, 1); });
}, { sn: 1 });
zcDef('SN_SHED', zcTop(6, 0, 1, 16, 7, 0, { in: 3 }), { town: 1, sn: 1 });
zcDef('FEUD_SHED', (g, v, f, old) => { const C = [CCT.rd, DDT.yl][v] || DDT.bl; old(g, v, f); g.clearRect(0, 0, 20, 7); ccL(g, (q) => { for (const x of [1, 17]) zcPost(q, x, 5, 11); zcVal(q, 1, 6, 18, C, CCT.cl, 2, 3); zcRoof(q, 0, 1, 20, 6, YNK.st, { in: 4, ice: 1 }); }); }, { town: 1, sn: 1 });
zcDef('ZZ_TEASHED', zcTop(10, 0, 1, 32, 10, 'bam', { in: 4, posts: [2, 28], sh: [4, 12, 23] }), { sn: 1 });
zcDef('DS_TEASHED', ZC_IN('zhendong', zcTop(6, 0, 1, 32, 8, 'bam', { in: 4, sh: [4, 10, 24] })), { sn: 1 });
zcDef('YZU_SHED', (g, v, f, old) => {   // 避灰棚：黑石板頂上積一層灰
  zcTop(10, 0, 1, 32, 10, 'guandao', { in: 4, T: ramp('#84605a'), posts: [2, 28], sh: [4, 12, 24] })(g, v, f, old);
  for (let x = 4; x < 28; x++) { const l = 2 + [0, 1, 1, 0, 1, 2, 1, 0][x % 8]; R(g, '#d6ccc4', x, 1, 1, l); R(g, '#a89c98', x, l, 1, 1); } for (const [x, y] of [[9, 8], [22, 6]]) R(g, '#ff8a3c', x, y, 1, 1);
});
zcDef('DS_BOOTH', ZC_IN('zhendong', zcTop(5, 0, 1, 16, 7, 'zhendong', { in: 3 })), { sn: 1 });
zcDef('DH_SEIZE', ZC_IN('zhenbei', zcTop(3, 0, 1, 16, 5, 'zhenbei', { in: 2, ice: 2 })));
zcDef('SS3_HUT', (g, v, f, old) => { zcTop(6, 0, 1, 32, 8, 'guandao', { in: 3, T: ramp('#c8d0d2'), sh: [2, 10, 28] })(g, v, f, old); ccL(g, (q) => { ddBox(q, 23, 0, 4, 4, CCT.st, 0); R(q, OUT, 24, 1, 2, 1); }); }, { sn: 1 });
zcDef('ZD_TEA', ZC_IN('zhendong', (g, v, f) => {   // 青瓦茶棚：竹柱、茶爐、一張桌、茶字布招
  ccSh(g, 0, 29, 32); ccL(g, (q) => { for (const x of [2, 28]) zcPost(q, x, 9, 21); R(q, ZC_BAM[3], 3, 12, 26, 1); });
  ccL(g, (q) => { ddPot(q, 9, 23, [8, 10, 10, 10, 10, 8], DDT.po); R(q, OUT, 7, 25, 4, 3); }); ddFlm(g, 9, 28, f); ccL(g, (q) => { ddPot(q, 9, 17, [4, 6, 8, 8, 6], DDT.cu); R(q, DDT.cu[3], 13, 18, 2, 1); R(q, DDT.cu[2], 7, 16, 4, 1); });
  ccWisp(g, 14, 16, f, 'rgba(255,255,255,.7)');
  ccL(g, (q) => { ynTop(q, 16, 21, 12, 5); ynLeg(q, 17, 26, 4, -1); ynLeg(q, 25, 26, 4, 1); }); ccL(g, (q) => { ddCup(q, 18, 19); ddCup(q, 23, 19); });
  ccL(g, (q) => { const d = [0, 0, 1, 0][f]; R(q, CCT.cl[3], 19 + d, 12, 7, 6); R(q, DDT.tl[2], 19 + d, 12, 7, 1); R(q, DDT.tl[2], 21 + d, 14, 3, 1); R(q, DDT.tl[2], 22 + d, 13, 1, 4); R(q, DDT.tl[2], 20 + d, 16, 5, 1); });
  ccL(g, (q) => zcRoof(q, 0, 1, 32, 9, 'zhendong', { in: 5 })); zcShade(g, 4, 11, 24);
}), { sn: 1 });

/* ---------- 帳 ---------- */
zcDef('TENT', (g, v, f) => zcTent(g, 13, 23, 10, 19, ZC_T.cloth, YNK.C[1], { rope: 3, patch: [[16, 11, YNK.C[0]], [5, 16, YNK.C[2]]] }), { town: 1, sn: 1 });
zcDef('DTENT', (g, v, f) => { zcTent(g, 10, 17, 8, 13, ramp('#c0a888'), YNK.C[2], { rope: 2, patch: [[v ? 5 : 12, 11, v ? DDT.nb : DDT.po]] }); xgCrack(g, v ? [[12, 5], [14, 9]] : [[7, 6], [6, 9]], OUT); }, { town: 1, sn: 1 });
zcDef('ROTA_TENT', (g, v, f) => { zcTent(g, 10, 17, 8, 12, ramp(v ? '#8a7e9c' : '#8290a4'), v ? CCT.rd : DDT.nb, { rope: 2 }); ccL(g, (q) => { ccFlag(q, 11, 1, 6, 4, v ? CCT.rd : DDT.wt, f * 2, 1); }); }, { sn: 1 });
zcDef('FSG_TENT', (g, v, f) => { zcTent(g, 16, 25, 13, 20, ramp('#e8dcc0'), DDT.og, { rope: 3, patch: [[24, 17, DDT.tl]] }); [CCT.rd, DDT.yl, DDT.gn, DDT.bl].forEach((T, i) => { R(g, T[3], 6 + i * 6 - (i > 1 ? 0 : 1), 19, 3, 2); }); ccL(g, (q) => { ddBall(q, 16, 9, 2.6, 2.6, DDT.yl); }); R(g, '#e8603c', 15, 8, 2, 2); ccL(g, (q) => ccFlag(q, 17, 1, 7, 4, CCT.rd, f, 1)); }, { sn: 1 });
// 帳壁（八個方向，要跟隔壁那一格接起來）：外緣一排拉繩地樁、鼓起來的帳頂褶、軍色布緣；轉角一根包布的帳柱
function zcCanvas(g, v) {
  const F = XG_XF[v], C = XGT.cv, W = DDT.wb, Q = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const [a, b] = F(x + i, y + j); R(g, c, a, b, 1, 1); } };
  const side = (P) => {
    for (const x of [3, 11]) { P(x - 1, 0, 3, 3, OUT); P(x, 0, 1, 2, W[4]); P(x + 1, 1, 1, 1, W[2]); P(x, 2, 1, 2, YN_ROPE[4]); }
    P(0, 3, 16, 1, OUT); for (const x of [3, 11]) P(x, 3, 1, 2, YN_ROPE[4]);
    for (let i = 0; i < 16; i++) { const p = i & 7, b = p === 7 ? 1 : 0; P(i, 4 + b, 1, 7 - b, C[p === 7 ? 1 : p < 2 ? 4 : p < 5 ? 3 : 2]); if (p === 7) P(i, 4, 1, 1, OUT); if (p > 1 && p < 5) P(i, 5, 1, 2, C[4]); P(i, 9, 1, 1, C[p === 7 ? 0 : 2]); }
    P(0, 10, 16, 1, CCT.rd[1]); for (let i = 0; i < 16; i++) { const p = i & 3; P(i, 11, 1, 1, CCT.rd[p < 2 ? 4 : 3]); P(i, 12, 1, 1, p === 3 ? CCT.rd[1] : CCT.rd[2]); P(i, 13, 1, 1, p === 3 ? OUT : p === 1 ? YS_GD[4] : CCT.rd[2]); P(i, 14, 1, 1, OUT); }
  };
  if (v === 0 || v === 1 || v === 3 || v === 4) { side(Q); if (v < 2) Q(0, 15, 16, 1, 'rgba(20,16,30,.3)'); }
  else {
    const cut = (P) => (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (x + i >= 9) P(x + i, y + j, 1, 1, c); };
    side(cut(Q)); side(cut((x, y, w, h, c) => Q(y, x, h, w, c)));
    // 圓圓的轉角
    Q(4, 3, 5, 1, OUT); Q(3, 4, 1, 5, OUT); Q(4, 4, 5, 5, C[3]); Q(6, 5, 3, 2, C[4]); Q(5, 6, 2, 3, C[4]); Q(4, 4, 1, 1, OUT); Q(9, 9, 1, 1, C[1]);
    Q(0, 0, 3, 3, OUT); Q(1, 0, 1, 2, W[4]); Q(0, 1, 1, 1, W[2]); Q(2, 2, 2, 2, YN_ROPE[4]);
    Q(9, 9, 7, 7, OUT); Q(10, 10, 5, 5, CCT.rd[2]); Q(10, 10, 4, 1, CCT.rd[4]); Q(10, 10, 1, 4, CCT.rd[4]); Q(11, 11, 3, 3, W[3]); Q(11, 11, 2, 2, W[4]);
  }
  if (ZC_COLD) { const turn = v === 2 || v > 4; for (let i = turn ? 5 : 0; i < 16; i++) { const h = 2 + [0, 1, 1, 0, 1, 2, 1, 0][i & 7]; Q(i, 4, 1, h, ZC_SN[2]); Q(i, 4 + h, 1, 1, ZC_SN[0]); if (turn) { Q(4, i, h, 1, ZC_SN[2]); Q(4 + h, i, 1, 1, ZC_SN[0]); } } }
}
zcDef('FR_CANVAS', zcCanvas, { sn: 1 });
zcDef('FR_REDCROSS', (g, v) => {
  zcCanvas(g, v); const [x, y, w, h] = v ? [3, 3, 9, 10] : [3, 3, 10, 9]; ccL(g, (q) => { ddBox(q, x, y, w, h, ['#c8c0bc', '#e4dcd4', '#fffaf0', '#ffffff', '#ffffff'], 1); });
  const cx = x + (w >> 1), cy = y + (h >> 1); R(g, CCT.rd[3], cx - 1, cy - 3, 2, 6); R(g, CCT.rd[3], cx - 3, cy - 1, 6, 2); R(g, CCT.rd[4], cx - 1, cy - 3, 1, 3); R(g, CCT.rd[4], cx - 3, cy - 1, 2, 1);
}, { sn: 1 });
zcDef('CANVAS', (g, v) => {   // 破曉營的帆布圍子：木樁、鼓起來的布、赭紅布緣、補丁
  const T = CCT.cl, W = CCT.wd;
  if (v === 1) { ccL(g, (q) => { ccCyl(q, 4, 1, 8, 17, T); R(q, CCT.rd[3], 4, 0, 8, 2); R(q, CCT.rd[4], 5, 0, 3, 1); for (const y of [5, 13]) { R(q, YN_ROPE[4], 4, y, 8, 1); R(q, YN_ROPE[1], 4, y + 1, 8, 1); } }); return; }
  const a = v ? 3 : 0, b = v ? 13 : 16; ccSh(g, a, 15, b - a);
  ccL(g, (q) => { for (let x = a; x < b; x++) { const p = x & 7, s = p === 0 || p === 7 ? 1 : 0; R(q, T[p === 7 ? 0 : p < 2 ? 4 : p < 5 ? 3 : 2], x, 4 + s, 1, 12 - s * 2); R(q, CCT.rd[p === 7 ? 1 : p < 4 ? 3 : 2], x, 4 + s, 1, 2); if ((x & 3) < 3) R(q, CCT.rd[1], x, 6 + s, 1, 1); R(q, T[1], x, 14 - s, 1, 1); } });
  ccL(g, (q) => { ccCyl(q, 7, 2, 2, 14, W); ddBall(q, 8, 1.4, 1.6, 1.4, YS_GD); }); if (!v) { ddBox(g, 11, 9, 3, 3, DDT.og, 0); R(g, OUT, 10, 10, 1, 1); R(g, OUT, 14, 10, 1, 1); }
}, { sn: 1 });

/* ---------- 門樓、牌樓 ---------- */
const ZC_SANDB = ramp('#c89c62'), ZC_RED = ramp('#c4503a');
zcDef('ZX_GTOWER', ZC_IN('zhenxi', (g, v, f) => {   // 黃磚墩台、木垛口、紅黑木樓、草泥頂
  const S = ZC_SANDB; ccSh(g, 0, 51, 32);
  ccL(g, (q) => { ccBrick(q, 1, 28, 30, 21, S, 4, 8, 101); for (const x of [0, 27]) ccBrick(q, x, 28, 5, 21, ramp('#b88450'), 4, 6, 103); ccBox(q, 0, 48, 32, 4, YNK.D); ccLog(q, 0, 25, 32, 3, YNK.W); for (let x = 0; x < 32; x += 7) { ccCyl(q, x, 20, 4, 6, YNK.W); R(q, YNK.W[4], x, 20, 4, 1); } });
  ccL(g, (q) => ccArch(q, 12, 34, 8, 11, S[4])); ccArch(g, 13, 35, 6, 10, '#2c1e2c'); R(g, '#ffcf6a', 15, 39, 2, 4); R(g, '#fff0b0', 15, 39, 1, 2); for (const [x, y] of [[4, 46], [25, 47]]) { R(g, CCT.gr[2], x, y, 4, 2); R(g, CCT.gr[3], x + 1, y - 1, 2, 1); }
  R(g, '#4a2a2a', 5, 10, 22, 12); ccL(g, (q) => { for (const x of [3, 25]) ccCyl(q, x, 9, 4, 14, ZC_RED); ccBox(q, 2, 16, 28, 2, ZC_RED); for (let x = 8; x < 25; x += 3) R(q, x % 2 ? ZC_RED[2] : ZC_RED[4], x, 18, 1, 5); });
  ccL(g, (q) => zcRoof(q, 0, 1, 32, 9, 'zhenxi', { in: 2 })); zcShade(g, 7, 11, 18, 1);
  if (v) { ccL(g, (q) => { ccCyl(q, 12, 0, 2, 16, CCT.wd); ccFlag(q, 14, 1, 11, 7, ramp('#4a4458'), f, 1, ['.ww..', 'w..w.', '.ww..'], { w: '#ffffff' }); }); }
  else { ccL(g, (q) => { ccBox(q, 10, 10, 12, 6, CCT.bk); R(q, YS_GD[3], 10, 10, 12, 1); R(q, YS_GD[2], 10, 15, 12, 1); }); for (const x of [12, 17]) { R(g, YS_GD[4], x, 12, 3, 1); R(g, YS_GD[3], x + 1, 11, 1, 4); R(g, YS_GD[3], x, 14, 3, 1); } }
}), { sn: 1 });
zcDef('ZX_DRUM', ZC_IN('zhenxi', (g, v, f, old) => {
  zcWith([[CCT, 'sl', ZC_SANDB], [CCT, 'st', ramp('#d8bc8c')], [CCT, 'rd', ZC_RED]], () => old(g, v, f)); g.clearRect(0, 0, 48, 8);
  ccL(g, (q) => { for (const x of [5, 39]) ccCyl(q, x, 8, 4, 4, ZC_RED); ccBox(q, 4, 9, 40, 2, YS_GD); }); ccL(g, (q) => zcRoof(q, 0, 1, 48, 9, 'zhenxi', { in: 3 }));
  for (const [x, y] of [[4, 66], [40, 67]]) { R(g, CCT.gr[2], x, y, 5, 2); R(g, CCT.gr[3], x + 1, y - 1, 2, 1); }
}), { sn: 1 });
zcDef('ZX_ARCH', (g, v, f, old) => ynWith('zhenxi', () => {   // 三段頂：中間高、兩邊低
  zcWith([[CCT, 'st', ramp('#d8bc8c')], [CCT, 'rd', ZC_RED]], () => old(g, v, f)); g.clearRect(0, 0, 80, 10);
  ccL(g, (q) => { for (const x of [1, 55]) zcRoof(q, x, 5, 24, 7, 'zhenxi', { in: 2 }); zcRoof(q, 16, 1, 48, 9, 'zhenxi', { in: 4 }); for (const x of [18, 60]) { ddBall(q, x + 1, 1.6, 1.8, 1.6, YS_GD); } }); zcShade(g, 20, 11, 40, 1);
}), { sn: 1, tab: 1 });
zcDef('ZX_ARCHV', ZC_IN('zhenxi', (g) => {   // 從旁邊看：一道直的頂，兩邊露出椽頭
  const T = ZC_T.zhenxi; for (const y of [28, 92]) { ccSh(g, 2, y + 5, 12); ccL(g, (q) => { ccCyl(q, 5, y - 20, 6, 22, ZC_RED); ccBox(q, 3, y, 10, 3, ramp('#d8bc8c')); ccBox(q, 2, y + 3, 12, 3, ramp('#d8bc8c')); }); }
  ccL(g, (q) => { for (let y = 3; y < 85; y += 5) for (const x of [0, 13]) { R(q, YNK.W[4], x, y, 3, 1); R(q, YNK.W[3], x, y + 1, 3, 1); R(q, YNK.W[1], x, y + 2, 3, 1); } ccCyl(q, 2, 1, 12, 86, T); for (let y = 1; y < 87; y++) for (let x = 3; x < 12; x++) { const n = h2(x, y >> 1, 937); if (n < .1) R(q, T[4], x, y, 2, 1); else if (n > .92) R(q, T[1], x, y, 1, 1); } R(q, T[4], 7, 1, 1, 86); R(q, T[1], 8, 1, 1, 86); R(q, T[4], 2, 1, 12, 1); R(q, T[0], 2, 86, 12, 1); for (const y of [2, 84]) ddBall(q, 8, y + 1, 2, 2, YS_GD); });
  ccL(g, (q) => { ccBox(q, 3, 36, 10, 21, CCT.gd); R(q, '#1c1c24', 4, 37, 8, 19); }); for (const y of [40, 49]) { R(g, CCT.gd[3], 5, y, 6, 1); R(g, CCT.gd[4], 7, y, 1, 5); R(g, CCT.gd[3], 5, y + 4, 6, 1); }
  if (ZC_COLD) for (let y = 1; y < 86; y++) if (y < 34 || y > 58) { const l = 5 + [0, 1, 2, 1][(y >> 1) & 3]; R(g, ZC_SN[2], 3, y, l, 1); R(g, ZC_SN[1], 3 + l, y, 1, 1); }
}), { sn: 1 });
const ZC_ICEB = ramp('#8ba4c4');
zcDef('ZB_GTOWER', ZC_IN('zhenbei', (g, v, f, old) => zcWith([[CCT, 'bk', ZC_ICEB]], () => { old(g, v, f); R(g, ZC_SN[2], 1, 12, 14, 1); ccL(g, (q) => { for (const x of [0, 12]) { ddBall(q, x + 2, 7, 2.4, 2, ZC_T.zhenbei); } }); })));
zcDef('ZB_DRUM', (g, v, f, old) => ynWith('zhenbei', () => { zcWith([[CCT, 'bk', ZC_ICEB], [CCT, 'st', ramp('#c4d2e2')]], () => old(g, v, f)); ccL(g, (q) => zcRoof(q, 7, 0, 34, 6, 'zhenbei', { in: 5, ice: 0 })); }), { tab: 1 });
zcDef('ZN2_GTOWER', (g, v, f, old) => ynWith('zhennan', () => {   // 紅岩石基、朱柱、金邊瓦
  old(g, v, f); ccL(g, (q) => { ccBrick(q, 1, 34, 14, 9, ramp('#c86a4c'), 3, 6, 141); ccBox(q, 0, 42, 16, 3, ramp('#d8886a')); }); g.clearRect(0, 0, 16, 9); ccL(g, (q) => { ccBox(q, 2, 8, 12, 3, YS_GD); }); ccL(g, (q) => { zcRoof(q, 0, 2, 16, 7, 'gold', { in: 3, T: ramp('#cc5a40') }); R(q, YS_GD[4], 2, 7, 12, 1); ddBall(q, 8, 1.4, 1.6, 1.6, YS_GD); });
}), { sn: 1, tab: 1 });
zcDef('QK_PASSGATE', zcTop(8, 0, 1, 64, 8, 'gold', { in: 3, T: ramp('#d0704a'), keep: [22, 0, 20, 14], end: (g) => { for (const x of [2, 60]) ddBall(g, x + 1, 9, 1.4, 1.4, YS_GD); } }), { sn: 1 });
zcDef('FSG_PLAQUE', ZC_IN('zhendong', zcTop(4, 0, 1, 32, 7, 'zhendong', { in: 4, sh: [5, 9, 22, 1] })), { sn: 1 });
zcDef('ZY_BOARD', ZC_IN('zhendong', zcTop(11, 0, 2, 48, 9, 'zhendong', { in: 6, T: ramp('#4a84c0'), sh: [7, 12, 34] })), { sn: 1 });
zcDef('ZD_BELL', ZC_IN('zhendong', zcTop(5, 0, 1, 32, 8, 'zhendong', { in: 5, sh: [7, 10, 18, 1] })), { sn: 1 });

/* ---------- 塔、瞭望台、亭 ---------- */
zcDef('KL_TOWER', (g, v, f, old) => { const m = g.canvas; old(g, v, f); const [k, q] = mkc(8, 9); q.drawImage(m, 8, 4, 8, 9, 0, 0, 8, 9); g.clearRect(0, 0, 24, 4); R(g, '#4a3430', 4, 5, 16, 6); ccL(g, (r) => zcRoof(r, 0, 0, 24, 5, 'cloth', { in: 4 })); g.drawImage(k, 8, 5); R(g, OUT, 9, 4, 6, 1); for (const x of [2, 19]) R(g, CCT.rd[3], x, 5, 3, 4); }, { sn: 1 });
zcDef('DS_TOWER', ZC_IN('zhendong', (g, v, f, old) => { zcTop(7, 2, 3, 28, 8, 'bam', { in: 6, posts: [4, 26], end: (q) => { ccL(q, (r) => { R(r, CCT.wd[3], 16, 0, 1, 4); ccFlag(r, 17, 0, 8, 4, DDT.tl, f, 1); }); } })(g, v, f, old); }), { sn: 1 });
zcDef('ZD_TOWER', ZC_IN('zhendong', (g, v, f, old) => { old(g, v, f); g.clearRect(0, 0, 16, 7); R(g, '#3c3040', 3, 8, 10, 4); ccL(g, (q) => { for (const x of [1, 13]) ccCyl(q, x, 7, 2, 7, ZC_BAM); ccBox(q, 0, 12, 16, 2, ZC_BAM); }); ddLantern(g, 8, 8, 5, 5, CCT.rd, f); ccL(g, (q) => { zcRoof(q, 0, 1, 16, 6, 'zhendong', { in: 4 }); });  }), { sn: 1 });
zcDef('PILLAR', (g, v, f, old) => {   // 亭柱：柱頭斗拱、一角飛簷
  old(g, v, f); g.clearRect(0, 0, 16, 8); ccL(g, (q) => { ccCyl(q, 6, 7, 4, 4, CCT.rd); for (let i = 0; i < 2; i++) ccBox(q, 4 - i * 2, 9 - i * 2, 8 + i * 4, 2, i ? YS_GD : CCT.rd); }); ccL(g, (q) => zcRoof(q, 0, 1, 16, 7, YNK.st === 'oth' ? 'wild' : YNK.st, { in: 4 }));
}, { town: 1, sn: 1 });
zcDef('HWX_TOWER', (g, v, f) => {   // 千機試煉塔：三層銅塔，每層一圈銅瓦簷，中層一個會轉的齒輪，底層上鎖的門
  const T = ramp('#cc8a4c'), D = ramp('#8a5a3c'), P = ramp('#4aa08c'), L = [[9, 9, 14], [7, 24, 18], [5, 40, 22]]; ccSh(g, 1, 54, 30);
  ccL(g, (q) => { ccBox(q, 2, 52, 28, 4, CCT.st); L.forEach(([x, y, w], i) => { ccCyl(q, x, y, w, i === 2 ? 13 : 11, T); R(q, T[1], x, y + 5, w, 1); for (let k = x + 2; k < x + w; k += 4) R(q, T[4], k, y + 9, 1, 1); }); });
  ccL(g, (q) => { zcRoof(q, 5, 3, 22, 7, 'wild', { T: P, in: 7 }); zcRoof(q, 3, 19, 26, 6, 'wild', { T: P, in: 4 }); zcRoof(q, 1, 35, 30, 6, 'wild', { T: P, in: 4 }); ccCyl(q, 15, 0, 2, 4, YS_GD); });
  for (const [x, y, w] of [[7, 10, 18], [5, 25, 22], [3, 41, 26]]) zcShade(g, x + 2, y, w - 4, 1);
  for (const [x, y] of [[11, 12], [19, 12], [8, 28], [22, 28]]) { R(g, OUT, x - 1, y - 1, 4, 6); R(g, '#fff0b0', x, y, 2, 4); R(g, '#ffc85a', x, y + 2, 2, 2); }
  ddGear(g, 16, 30, 4.6, f, YS_GD); ccL(g, (q) => ddBall(q, 16, 30, 1.6, 1.6, P));
  ccL(g, (q) => { ccArch(q, 11, 42, 10, 12, D[2]); }); ccArch(g, 12, 43, 8, 11, '#2e1e24'); R(g, D[1], 15, 44, 2, 10); ccL(g, (q) => { ddBox(q, 13, 48, 6, 4, YS_GD, 1); }); R(g, OUT, 15, 49, 2, 2);
}, { sn: 1 });

/* ---------- 祠龕 ---------- */
zcDef('ZN2_SHRINE', ZC_IN('zhennan', zcTop(5, 0, 1, 16, 7, 'gold', { in: 3 })), { sn: 1 });
zcDef('ZD_SHRINE', ZC_IN('zhendong', zcTop(5, 0, 1, 16, 7, 'zhendong', { in: 4 })), { sn: 1 });
zcDef('FSG_SHRINE', ZC_IN('zhendong', zcTop(4, 0, 1, 16, 5, 'zhendong', { in: 4 })));
zcDef('FSG_BIGSHRINE', ZC_IN('zhendong', zcTop(6, 0, 1, 16, 8, 'zhendong', { in: 4 })));
zcDef('SW3_FOUNDER', zcTop(4, 0, 1, 16, 6, 'guandao', { in: 3 }));
zcDef('DSX_NICHE', zcTop(3, 0, 1, 16, 5, 'zhendong', { in: 3 }));
zcDef('DSX_KAN', zcTop(4, 0, 1, 16, 6, 'zhendong', { in: 4 }), { sn: 1 });

/* ---------- 換到登記表上 ---------- */
{ const d0 = defObj; defObj = function (id, w, h, variants, frames, fn) { const Z = ZC[id]; return d0.call(this, id, w, h, variants, frames, Z && !Z.o.tab ? Z.wrap(fn) : fn); }; }
// 載入時就登記過的（路上的帳篷那些）再登記一次
for (const id in ZC) { const s = OBJSPR[id]; if (!s) continue; const T = ZC_TAB.find(q => q[ZC[id].n]), { ox, oy } = s; defObj(+id, s.w, 16 - oy, s.v.length, s.v[0].length, T[ZC[id].n]); Object.assign(OBJSPR[id], { ox, oy }); }
