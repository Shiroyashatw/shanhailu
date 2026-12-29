'use strict';
/* V2-ZD 半身像與一句話（docs/specs/SPEC-V2-LOOK.md 第 5 節）。
 * 原生 32×32、肩以上，照同一份 look 畫（第 3 節全部欄位都認得；只有舊欄位的 look 也畫得出來）；不靠 16×16 小人圖。
 * 畫法：一層一層畫（背後的東西 → 背後的頭髮 → 身子 → 頭臉 → 臉前的東西），每層畫完自己描一圈深色外框（OUT）再疊上去。
 * 動物（spr）、紅霧（mist）、瘴澤的怪（zz）不是人：小人放大兩倍，太黑的在 bustURL 描一圈淡邊。骷髏（skull／bones）照人畫。
 * 給別人用：
 *   bustCanvas(look, mood) → 32×32 canvas（快取）；bustURL(look, mood, sc = 2) → 放大 sc 倍的 dataURL（快取）
 *   神情後面加 '~' ＝閉著眼的那張（眨眼用）；孩子只有平常、笑、驚訝、難過（BST_KIDM）；deFace(e) → 對話框頭像 <img> 的屬性（會眨眼）
 *   moodOf(e) → 'calm'|'smile'|'angry'|'fear'|'sad'|'sick'|'drunk'|'surprise'；lookDesc(e) → 一句話的樣子（≤14 字） */

const BST_MOODS = ['calm', 'smile', 'angry', 'fear', 'sad', 'sick', 'drunk', 'surprise'];
// 孩子的臉只有平常、笑、驚訝、難過
const BST_KIDM = { angry: 'sad', fear: 'surprise', sick: 'sad', drunk: 'calm' };
const BST_C = new Map(), BST_U = new Map();
const BST_EYEW = '#f4f0e6', BST_PUP = '#2a2233', BST_GOLD = '#e3b84a', BST_GOLDD = '#a8842e', BST_TEAR = '#9fd0f0';
// 顏色：接受 #rgb、#rrggbb；舊資料偶有陣列（範本），取第一個
function bstHex(c, d) { c = Array.isArray(c) ? c[0] : c; if (typeof c !== 'string' || c[0] !== '#') return d; return c.length === 4 ? '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3] : c.slice(0, 7); }
function bstMix(a, b, t) { const p = rgb(a), q = rgb(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join(''); }
const bstLum = (h) => { const [r, g, b] = rgb(h); return (r * 3 + g * 6 + b) / 2550; };

/* ---------- 畫筆：一層 32×32 ---------- */
function bstLayer() {
  const [c, g] = mkc(32, 32);
  const L = {
    c, g,
    r(col, x, y, w = 1, h = 1) { g.fillStyle = col; g.fillRect(x, y, w, h); },
    sym(col, y, hw) { if (hw > 0) L.r(col, 16 - hw, y, hw * 2, 1); },   // 以中線（15、16 之間）左右對稱的一列
    mir(col, x, y, w = 1, h = 1) { L.r(col, x, y, w, h); L.r(col, 32 - x - w, y, w, h); },   // 左右鏡射
    pts(col, a) { for (let i = 0; i < a.length; i += 2) L.r(col, a[i], a[i + 1]); },
    line(col, x0, y0, x1, y1) {
      const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx - dy;
      for (;;) { L.r(col, x0, y0); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 > -dy) { e -= dy; x0 += sx; } if (e2 < dx) { e += dx; y0 += sy; } }
    },
    rows(col, y0, hws) { hws.forEach((hw, i) => L.sym(col, y0 + i, hw)); }
  };
  return L;
}
// 描外框：透明格的上下左右有東西就塗 OUT，再疊到底圖上
function bstFlat(dst, L) {
  const d = L.g.getImageData(0, 0, 32, 32).data, on = (x, y) => x >= 0 && y >= 0 && x < 32 && y < 32 && d[(y * 32 + x) * 4 + 3] > 0;
  L.g.fillStyle = OUT;
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) L.g.fillRect(x, y, 1, 1);
  dst.drawImage(L.c, 0, 0);
}

/* ---------- 不是人的：小人放大兩倍 ---------- */
const bstHuman = (k) => !(k.spr || k.mist || k.zz || k.head === 'skull' || k.body === 'bones' || !k.head || !k.body);
function bstLegacy(look) { const [c, g] = mkc(32, 32); g.imageSmoothingEnabled = false; g.drawImage(charSprite(look), 0, 0, 32, 32); return c; }

/* ---------- 形與色 ----------
 * 第 46 批 6E 重畫：大頭小身，跟地圖上的小人（art_char.js）同一張臉放大兩倍再加細。
 * 直的分法（一般人）：髮頂 HT 4、臉 FT 7、眼 EY 13–16、嘴 MY 19、下巴 CH 22、肩 TY 23；臉半寬 W 9（孩子與胖的 10、瘦的 8），頭髮比臉寬 1。
 * 顏色三階照小人用的 caTone／caSkin（暗的往紫、亮的往黃；皮膚的暗階往紅）。 */
function bstGeo(k) {
  const kid = !!(k.kid || k.body === 'kid'), kf = k.race === 'kuafu', b = kid ? '' : kf ? (k.build === 'thin' ? '' : 'stout') : k.build || (k.fd && k.fd.big === 2 ? 'stout' : '');
  const fem = !!k.fem || /^(dress|skirt)$/.test(k.body) || /^(bun|braid|twin)$/.test(k.head);
  const dy = kid ? 1 : b === 'stoop' ? 2 : b === 'tall' || kf ? -1 : 0, FT = 7 + dy, W = kid || b === 'stout' ? 10 : b === 'thin' ? 8 : 9;
  const face = kid ? [8, 9, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 9, 8, 6] : b === 'stout' ? [8, 9, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 9, 7]
    : b === 'thin' ? [6, 7, 8, 8, 8, 8, 8, 8, 8, 8, 8, 7, 6, 5, 4, 3] : [7, 8, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 8, 8, 7, 5];
  const EY = FT + 6, TY = kid ? 25 : b === 'stoop' ? 23 : 23;
  let sh = kid ? [5, 7, 8, 8, 8, 8, 8] : b === 'stout' ? [9, 12, 13, 14, 14, 14, 14, 14, 14] : b === 'thin' ? [6, 8, 9, 10, 10, 10, 10, 10, 10]
    : b === 'stoop' ? [9, 11, 12, 12, 12, 12, 12, 12, 12] : b === 'tall' ? [7, 10, 11, 12, 12, 12, 12, 12, 12] : [7, 10, 11, 12, 12, 12, 12, 12, 12];
  if (fem && !kid) sh = sh.map(v => v - 1);
  if (k.fd && k.fd.big === 1) sh = sh.map(v => v + 1);
  return (kf ? xjrBustGeo : (_, G) => G)(k, { kid, b, fem, W, FT, HT: FT - 3, face, EY, BY: EY - 2, MY: EY + 6, CH: FT + face.length - 1, TY, sh, fw: (y) => face[y - FT] || 0 });
}
function bstPal(k, mood) {
  let sk = xjrOf(k) ? xjrSkin(k) : SKIN[k.skin || 0] || SKIN[0];
  if (k.pale) sk = bstMix(sk, '#d8d4cc', .45);
  if (mood === 'sick') sk = bstMix(sk, '#b8cc9c', .4);
  else if (mood === 'fear') sk = bstMix(sk, '#dfe4ee', .3);
  else if (mood === 'angry') sk = bstMix(sk, '#f0705a', .14);
  let hr = bstHex(k.hair, '#3a2a22'); if (k.wet) hr = shade(hr, .7);
  const cl = bstHex(k.cloth, '#888888'), tr = bstHex(k.trim, ''), S = caSkin(sk), H = caTone(hr), C = caTone(cl), T = caTone(tr || '#f1ead8'), q = rgb(sk);
  // 黑髮的亮階拉開一點，不然看不出一束一束
  const P = { sk, skD: S[0], skL: S[2], skDD: shade(S[0], .8), hr, hrD: H[0], hrL: bstLum(hr) < .3 ? bstMix(H[2], '#8a7a90', .22) : H[2],
    cl, clD: C[0], clL: C[2], tr: T[1], trD: T[0], trL: T[2], trOn: !!tr, pn: bstHex(k.pants, '#4a4458'),
    ht: bstHex(k.hat, ''), m: '#c3c7d4', M: '#8e92a3', mL: '#eef0f4', lip: bstMix(shade(sk, .6), '#a83838', .5),
    bl: bstMix(sk, '#f0605a', .34), blD: bstMix(sk, '#e84848', .55) };
  P.brow = k.race === 'baimin' ? '#ffffff' : bstLum(hr) > .72 ? shade(hr, .78) : P.hrD;
  return P;
}
const bstHat = (P, d) => { const t = caTone(P.ht || d); return [t[1], t[0], t[2]]; };
// 一塊圓的東西（帽頂、髮髻）：左右對稱的幾列，右邊一道暗、左上一塊亮
function deDome(L, [c, cD, cL], y0, hws, dk = 2) {
  hws.forEach((w, i) => { const y = y0 + i; L.sym(c, y, w); L.r(cD, 16 + w - Math.min(dk, w), y, Math.min(dk, w), 1); if (w > 4 && i && i < 5) L.r(cL, 16 - w + 2 + (i === 1 ? 1 : 0), y, i < 3 ? 3 : 1, 1); });
}

/* ---------- 背上的東西（頭兩邊、肩後露出來的）、手上的長傢伙 ---------- */
function bstBack(L, k, G, P) {
  const back = (/^yi_/.test(k.back) ? 'pole' : k.back) || (k.fd && k.fd.f !== undefined ? 'flag' : ''), T = G.TY;
  if (back === 'basket') {   // 背簍：竹編，簍口在耳邊
    const y0 = G.FT + 4, [b, bD, bL] = ['#d6b866', '#a08640', '#f0d68c'];
    L.r(b, 2, y0, 28, T + 5 - y0); for (let y = y0 + 3; y < T + 5; y++) for (let x = 2; x < 30; x++) if (((x >> 1) + ((y - y0) / 2 | 0)) % 2) L.r(bD, x, y);
    L.r(bL, 1, y0, 30, 2); L.r(bD, 1, y0 + 2, 30, 1);
  } else if (back === 'box') {   // 書箱／藥箱：高過頭，頂上一片簷，木板、銅角
    const b = '#9a6a3e', bD = '#6e4a2a';
    L.r(b, 2, 2, 28, T); for (let y = 8; y < T + 2; y += 5) L.r(bD, 2, y, 28, 1); L.r(bD, 28, 2, 2, T);
    L.r('#5a3a22', 1, 1, 30, 2); L.r('#c08c50', 2, 1, 27, 1); L.mir(BST_GOLD, 2, 4, 2, 2); L.mir(BST_GOLDD, 3, 5, 1, 1);
  } else if (back === 'pack') { const b = '#b9a27a', bD = '#8e7a58'; deDome(L, [b, bD, '#d8c498'], T - 6, [7, 11, 13, 14, 14, 14, 14, 13]); L.r('#c2602e', 24, T - 4, 6, 2); }
  else if (back === 'pole') {   // 扁擔：橫過肩後，兩頭各吊一只籃
    L.r('#c08c50', 0, T - 1, 32, 2); L.r('#8a5c34', 0, T, 32, 1);
    L.mir('#6a4a2a', 2, T + 1, 1, 3); L.mir('#d6b866', 0, T + 4, 5, 6); L.mir('#f0d68c', 0, T + 4, 5, 1); L.mir('#a08640', 0, T + 7, 5, 1); }
  else if (back === 'bow') { L.line('#a07448', 4, 6, 1, 11); L.line('#a07448', 1, 11, 1, 18); L.line('#a07448', 1, 18, 4, T + 1); L.r('#e8dcc0', 4, 7, 1, T - 7);
    L.r('#7a5232', 27, 9, 4, T - 6); L.r('#a07448', 27, 9, 1, T - 6); L.r(BST_GOLD, 27, 11, 4, 1); L.r('#d8433b', 26, 4, 2, 4); L.r('#f4ecd8', 28, 3, 2, 5); L.r('#d8433b', 30, 5, 2, 3); }
  else if (back === 'sword') { L.r('#5a2a22', 28, 2, 2, 7); L.r('#8a4a34', 28, 2, 1, 7); L.r(BST_GOLD, 26, 9, 6, 2); L.r(BST_GOLDD, 29, 10, 3, 1); L.r('#3a3048', 27, 11, 4, T - 6); L.r('#5c5070', 27, 11, 1, T - 6); L.r('#d8433b', 28, 1, 2, 1); L.r('#d8433b', 30, 3, 1, 4); }
  else if (back === 'spear') { L.r('#a07448', 28, 7, 2, 25); L.r('#7a5232', 29, 7, 1, 25); L.r('#d8433b', 27, 6, 4, 3); L.r('#f0685a', 27, 6, 1, 2); L.pts('#c3c7d4', [28, 5, 29, 5, 28, 4, 29, 4, 28, 3, 29, 3, 28, 2]); L.r('#eef0f4', 28, 1, 1, 4); }
  else if (back === 'shield') {   // 圓盾：頭後露出大半圈
    for (let y = T - 11; y < 32; y++) { const dy = y - (T + 1), hw = Math.round(Math.sqrt(Math.max(0, 210 - dy * dy))); L.sym('#9a6a3e', y, hw); L.r('#6e4a2a', 13 + hw, y, 2, 1); L.r('#eef0f4', 16 - hw, y, 1, 1); L.r('#c3c7d4', 17 - hw, y, 1, 1); L.r('#8e92a3', 15 + hw, y, 1, 1); } L.sym('#c3c7d4', T - 12, 6); }
  else if (back === 'bundle') {   // 柴捆：一根根柴從頭後面冒出來，切口淺色
    for (let i = 0; i < 9; i++) { const x = 2 + i * 3 + (i > 4 ? 1 : 0), y = 2 + (i * 5) % 4; L.r(i % 2 ? '#7a5232' : '#a07448', x, y, 3, T + 4 - y); L.r('#e8cfa0', x, y, 3, 2); L.r('#c8a26a', x + 1, y, 1, 1); } L.r('#d6b866', 1, T - 7, 30, 2); }
  else if (back === 'qin') {   // 琴：布囊裹著，從右肩後豎出來，頂上一束穗
    L.r('#3f4f86', 26, 5, 5, T - 2); L.r('#6a7cb8', 26, 5, 1, T - 2); L.r('#2c3560', 30, 5, 1, T - 2); L.r('#3f4f86', 27, 3, 3, 2); L.r(BST_GOLD, 26, 9, 5, 1); L.r(BST_GOLD, 26, 18, 5, 1); L.r('#d8433b', 28, 1, 2, 3); }
  else if (back === 'flag') { const c = k.fd && k.fd.f ? '#e3b84a' : '#c8402a', [d, , l] = caTone(c); L.r('#7a5232', 24, 0, 1, T); L.r(c, 25, 1, 7, 7); L.r(d, 25, 7, 7, 1); L.r(d, 28, 2, 1, 4); L.r(l, 25, 1, 7, 1); }
}

// 手上的長傢伙：右手邊露出上半截（畫在身子前面），底下一隻手
function bstHand(L, k, G, P) {
  const T = G.TY;
  const hd = k.hand || (k.fd && /^(spear|staff|flag)$/.test(k.fd.w) ? k.fd.w : '');
  if (/^(staff|spear|flag|rod|broom|hoe|cane)$/.test(hd) && !(k.back && /^(spear|bow|sword|qin|bundle)$/.test(k.back))) {
    const x = 29, top = hd === 'cane' ? T + 1 : hd === 'hoe' ? 5 : hd === 'broom' ? 9 : 6;
    L.r('#a07448', x, top, 2, 32 - top); L.r('#7a5232', x + 1, top, 1, 32 - top);
    if (hd === 'spear') { L.r('#c3c7d4', x, 1, 2, 5); L.r('#eef0f4', x, 0, 1, 5); L.r('#d8433b', x - 1, top - 1, 4, 3); L.r('#f0685a', x - 1, top - 1, 1, 2); }
    if (hd === 'flag') { L.r('#d8433b', 23, 1, 6, 7); L.r('#a83028', 23, 7, 6, 1); L.r('#ecc85a', 23, 1, 6, 1); L.r('#a07448', x, 0, 2, 7); }
    if (hd === 'rod') { L.r('#c08c50', x + 1, 0, 1, 7); L.r('#e6e8f0', x - 1, 1, 1, 15); L.r('#d8433b', x - 2, 16, 2, 2); }
    if (hd === 'hoe') { L.r('#c3c7d4', x - 5, top - 1, 6, 2); L.r('#8e92a3', x - 5, top, 6, 1); L.r('#eef0f4', x - 5, top - 1, 2, 1); }
    if (hd === 'broom') { L.r('#d6b866', x - 1, top - 7, 4, 8); L.r('#a08640', x, top - 6, 1, 7); L.r('#d8433b', x - 1, top, 4, 1); }
    if (hd === 'staff' || hd === 'cane') { L.r('#7a5232', x - 1, top - 2, 4, 3); L.r('#c08c50', x - 1, top - 2, 2, 1); }
    if (hd !== 'cane') { L.r(P.sk, x - 1, T + 4, 3, 3); L.r(P.skD, x - 1, T + 6, 3, 1); }
  }
}

/* ---------- 背後的頭髮與兜帽 ---------- */
function bstHairBack(L, k, G, P) {
  const h = k.head, F = G.FT, H = G.HT, W = G.W + 1, T = G.TY;
  if (h === 'long' || h === 'veil') for (let y = F; y < T + 6; y++) { const w = y > T + 4 ? W - 1 : W; L.sym(P.hr, y, w); L.r(P.hrD, 16 + w - 3, y, 3, 1); if (y > G.EY && y < T + 2) L.r(P.hrL, 17 - w, y, 1, 1); }
  if (h === 'wild' || h === 'nuo') for (let y = F; y < T + 4; y++) { const j = y % 4, w = W + (j === 0 ? 2 : j === 1 ? 1 : 0); L.sym(P.hr, y, w); L.r(P.hrD, 16 + w - 3, y, 3, 1); }
  if (h === 'pony') {   // 高馬尾：甩在左邊（跟小人同一邊），紅繩
    [3, 4, 5, 5, 5, 5, 5, 4, 4, 4, 3, 3, 2, 1].forEach((n, i) => { const x = 1 + (i < 2 ? 1 : 0), y = H + 4 + i; L.r(P.hr, x, y, n, 1); L.r(P.hrD, x + n - 1, y, 1, 1); if (i > 1 && i < 8) L.r(P.hrL, x + 1, y, 1, 1); }); }
  if (h === 'hood') for (let y = F; y < T + 3; y++) L.sym(P.clD, y, W);
  // 盔帽底下露一束馬尾（女身形換了甲：plook.js 的 fem），垂在左肩
  if (k.fem && !k.under && !G.kid && /^(helmet|cap|douli|hat)$/.test(h)) for (let y = G.EY; y < T + 5; y++) { L.r(P.hr, 3, y, 4, 1); L.r(P.hrL, 4, y, 1, 1); }
}

/* ---------- 身子：肩、領口、衣料 ---------- */
function bstBody(L, k, G, P) {
  const T = G.TY, sh = G.sh, B = k.body, hw = (y) => sh[y - T] !== undefined ? sh[y - T] : sh[sh.length - 1];
  const fill = (c, from = T) => { for (let y = from; y < 32; y++) L.sym(c, y, hw(y)); };
  const edge = (c, n = 2) => { for (let y = T; y < 32; y++) L.r(c, 16 + hw(y) - n, y, n, 1); };   // 右側（背光）一道暗
  const top = (c) => { L.r(c, 16 - hw(T + 1) + 1, T + 1, 3, 1); L.r(c, 16 - hw(T + 2) + 1, T + 2, 2, 1); };   // 左肩頭一點亮
  const arms = (c) => { const x = hw(31) - 3; for (let y = T + 4; y < 32; y++) { L.r(c, 16 - x, y, 1, 1); L.r(c, 15 + x, y, 1, 1); } };   // 袖子跟身子的分界
  const nw = G.kid ? 3 : 4;
  for (let y = G.CH - 1; y < T + 3; y++) L.sym(P.skD, y, nw);
  // 交領（右衽）：左領壓右領，斜到右腋
  const cross = (c, cD, skin) => {
    if (skin) for (let i = 0; i < 4; i++) L.sym(skin, T + i, nw - i);
    for (let i = 0; i < 5; i++) L.r(cD, 15 - nw + i, T + i, 2, 1);
    for (let i = 0; i < 9 && T + i < 32; i++) { L.r(c, 15 + nw - i, T + i, 2, 1); L.r(cD, 17 + nw - i, T + i, 1, 1); }
  };
  const cl = P.cl, clD = P.clD, clL = P.clL, trC = P.trOn ? P.tr : shade(clD, .85), trD = P.trOn ? P.trD : shade(clD, .72);
  if (B === 'bones') {   // 骨頭架子
    const w = P.trOn ? P.tr : '#f1ead8', d = caTone(w)[0]; L.sym(d, T + 1, 9); L.sym(w, T + 1, 8); L.r(w, 15, T, 2, 9); for (let y = T + 3; y < 32; y += 2) { L.sym(w, y, 7 - (y - T >> 1)); L.r(d, 20 - (y - T >> 1), y, 2, 1); } L.mir(w, 6, T + 2, 2, 7);
    return;
  }
  if (B === 'bare') {
    fill(P.sk); edge(P.skD); top(P.skL); arms(P.skD);
    L.mir(P.skD, 11, T + 2, 3, 1); L.mir(P.skD, 10, T + 6, 5, 1);   // 鎖骨、胸
    if (!P.trOn) return; for (let i = 0; i < 3; i++) L.sym(P.tr, T + i, nw + 2 - (i >> 1)); L.r(P.tr, 18, T + 3, 3, 4); L.r(P.trD, 20, T + 2, 1, 5); L.r(P.trD, 18, T + 6, 3, 1);   // 給了 trim：頸上一條汗巾
    return;
  }
  if (B === 'plate') {
    fill(cl); edge(clD);
    for (let y = T; y < 32; y++) { L.sym(P.m, y, 8); L.r(P.M, 21, y, 3, 1); } L.r(P.mL, 10, T + 3, 3, 2); L.sym(P.M, T + 6, 8); L.r(P.mL, 9, T + 7, 5, 1); L.r(P.M, 16, T + 2, 1, 4); L.r(BST_GOLD, 15, T + 3, 2, 2); L.r(BST_GOLDD, 16, T + 4, 1, 1);
    for (const s of [0, 1]) { const x0 = s ? 32 - 3 - 8 : 3; [5, 7, 8, 8, 8, 7].forEach((w, j) => { const x = x0 + (8 - w >> 1); L.r(j > 3 ? P.M : P.m, x, T + j, w, 1); L.r(P.M, x + w - (s ? 2 : 1), T + j, s ? 2 : 1, 1); }); L.r(P.mL, x0 + 2, T + 1, 3, 1); L.r(P.mL, x0 + 1, T + 2, 1, 1); }   // 圓肩甲
    return;
  }
  if (B === 'armor') {   // 鱗甲：一片片圓鱗，肩頭露布
    fill(cl); edge(clD); top(clL);
    for (let y = T; y < 32; y++) { const w = Math.min(9, hw(y) - 2); L.sym(P.m, y, w); L.r(P.M, 14 + w, y, 2, 1); for (let x = 16 - w; x < 16 + w; x++) if ((y - T) % 2 && (x + ((y - T) >> 1)) % 3 === 0) L.r(P.M, x, y); }
    L.r(P.mL, 8, T + 2, 3, 1); L.r(P.mL, 9, T + 4, 2, 1); L.sym(P.M, T + 1, nw + 2); L.sym(P.mL, T, nw + 2);
    return;
  }
  // 布衣類：底色、暗邊、亮肩、袖線
  fill(cl); edge(clD); top(clL); arms(clD);
  if (B === 'cloak') { const [cD, c, cL] = caTone(bstHex(k.trim, '#3a3048'));
    for (let y = T; y < 32; y++) { L.sym(c, y, hw(y)); L.r(cD, 14 + hw(y), y, 2, 1); const gap = Math.min(4, y - T - 2); if (gap > 0) { L.sym(cl, y, gap); L.r(cD, 16 + gap, y, 1, 1); } }
    L.r(cL, 16 - hw(T + 1) + 1, T + 1, 4, 1); L.r(cL, 16 - hw(T + 2) + 1, T + 2, 2, 1); L.r(cD, 8, T + 5, 1, 4); L.r(BST_GOLD, 14, T + 1, 4, 2); L.r(BST_GOLDD, 16, T + 2, 2, 1); return; }
  if (B === 'suoyi') { const [s, sD, sL] = ['#d6b866', '#a08640', '#f0d68c'];   // 蓑衣：三層草，每層底下參差
    for (let y = T; y < 32; y++) { L.sym(s, y, Math.min(14, hw(y) + 1)); L.r(sD, 14 + Math.min(14, hw(y) + 1), y, 2, 1); }
    for (let y = T + 2; y < 32; y += 3) for (let x = 4; x < 28; x++) { if ((x + y) % 3) L.r(sD, x, y); if ((x + y) % 6 === 0) L.r(sD, x, y - 1); if ((x + y) % 6 === 3) L.r(sL, x, y - 2, 1, 2); }
    for (const y of [T, T + 1]) for (const s2 of [0, 1]) L.g.clearRect(s2 ? 31 : 0, y, 2, 1);
    L.r('#8a5c34', 13, T + 1, 6, 1); L.r('#8a5c34', 15, T + 2, 2, 3); return; }
  if (B === 'kasaya') { const [kD, kc, kL] = caTone(P.trOn ? P.tr : '#b84a2e');
    for (let y = T; y < 32; y++) { const r = 16 + hw(y), l = Math.max(16 - hw(y), 15 - (y - T)); L.r(kc, l, y, r - l, 1); L.r(kL, l, y, 1, 1); L.r(kD, r - 2, y, 2, 1); }   // 從右肩斜披到左腋
    L.r(kD, 14, T + 5, 13, 1); L.r(kD, 21, T + 1, 1, 8); L.r(BST_GOLD, 16, T + 3, 3, 3); L.r(kD, 17, T + 4, 1, 1); L.r(P.skD, 12, T + 1, 3, 1); return; }
  if (B === 'gown') { L.sym(trC, T, nw + 2); L.sym(trC, T + 1, nw + 1); L.r(trD, 15, T + 2, 1, 7); for (let y = T + 3; y < 32; y += 3) { L.r(P.trOn ? P.tr : BST_GOLD, 13, y, 5, 1); L.r(P.trOn ? P.trD : BST_GOLDD, 17, y, 1, 1); } return; }
  if (B === 'kid') { L.sym(P.trOn ? P.tr : clL, T, nw + 2); L.sym(P.trOn ? P.tr : clL, T + 1, nw); L.r(clD, 15, T + 2, 1, 5); L.r(BST_GOLD, 15, T + 2, 2, 2); L.r(BST_GOLDD, 16, T + 3, 1, 1); return; }
  if (B === 'vest') { const [vD, v, vL] = caTone(P.trOn ? P.tr : '#8a6a42');
    for (let y = T; y < 32; y++) { const w = Math.min(8, hw(y) - 2); L.sym(v, y, w); L.r(vD, 14 + w, y, 2, 1); L.sym(cl, y, Math.max(2, nw + 1 - (y - T))); } for (let y = T; y < 32; y++) { const g = Math.max(2, nw + 1 - (y - T)); L.r(vL, 15 - g, y, 1, 1); L.r(vD, 16 + g, y, 1, 1); }
    for (let i = 0; i < 3; i++) L.sym(P.skD, T + i, nw - 1 - i); L.r(clD, 15, T + 3, 1, 6); return; }
  if (B === 'leather') { const [sD, s, sL] = caTone('#9a6a3e');   // 皮甲：胸前一片皮、斜背帶、銅釘
    for (let y = T; y < 32; y++) { const w = Math.min(9, hw(y) - 2); L.sym(s, y, w); L.r(sD, 14 + w, y, 2, 1); } L.r(sL, 8, T + 2, 4, 1); L.r(sL, 8, T + 3, 1, 3);
    for (let i = 0; i < 9; i++) { L.r('#5a3f2c', 7 + i * 2, T + i, 3, 1); } L.sym(cl, T, nw + 2); L.sym(clD, T + 1, nw + 1); L.r('#5a3f2c', 7, T + 7, 18, 2); L.r(BST_GOLD, 14, T + 6, 4, 3); L.r('#5a3f2c', 15, T + 7, 2, 1); L.pts(BST_GOLD, [8, T + 5, 23, T + 3, 23, T + 5]);
    return; }
  if (B === 'furcoat') {   // 皮襖：一大圈毛領、對襟的毛邊
    const f = CH_FIX.f, fD = CH_FIX.F, fL = CH_FIX['5']; for (const [i, w] of [[0, 8], [1, 11], [2, 11], [3, 10], [4, 7]]) { L.sym(f, T + i, Math.min(w, hw(T + i) + 1)); }
    for (let x = 6; x < 26; x += 3) { L.r(fD, x, T + 3 - (x % 2), 1, 1); L.r(fL, x + 1, T + 1 + (x % 2), 2, 1); } L.r(fD, 21, T + 3, 4, 1); L.r(fD, 19, T + 4, 4, 1);
    L.r(f, 14, T + 5, 4, 4); L.r(fD, 17, T + 5, 1, 4); L.r(fD, 15, T + 6, 1, 1); L.r(fD, 14, T + 8, 1, 1); return; }
  if (B === 'rag') {
    cross(clD, clD, P.skD);
    L.r('#b8a27a', 7, T + 4, 4, 4); L.pts(shade(clD, .7), [7, T + 4, 10, T + 4, 7, T + 7, 10, T + 7, 8, T + 4]); L.r('#8c6e58', 20, T + 5, 4, 3); L.pts('#e8d8b0', [20, T + 5, 23, T + 7, 22, T + 5]);   // 兩塊補丁、縫線
    L.r(P.sk, 24, T + 3, 2, 1); L.g.clearRect(16 + hw(T + 4) - 1, T + 4, 1, 1); L.g.clearRect(16 - hw(T + 6), T + 6, 1, 1); L.g.clearRect(16 + hw(T + 7) - 1, T + 7, 1, 1);
    return;
  }
  if (B === 'silk') { const [bD, b, bL] = caTone(P.trOn ? P.tr : BST_GOLD), sa = caTone(bstHex(k.sash, '#c2402e'));
    L.pts(clL, [7, T + 4, 8, T + 3, 8, T + 5, 9, T + 4, 22, T + 4, 23, T + 3, 23, T + 5, 24, T + 4]);   // 織的花
    cross(b, bD, P.skD); for (let i = 0; i < 6; i++) L.r(bL, 15 + nw - i, T + i, 1, 1);
    L.sym(sa[1], 30, hw(30) - 1); L.sym(sa[0], 31, hw(31) - 1); L.r(sa[2], 6, 30, 5, 1); L.r(BST_GOLD, 14, 30, 4, 2); L.r('#4aa88a', 15, 30, 2, 2); return; }
  // tunic／dress／apron／robe／short／skirt：交領
  if (B === 'robe') { cross(P.tr, P.trD, P.skD); L.r(P.tr, 14, T + 5, 4, 4); L.r(P.trD, 17, T + 5, 1, 4); return; }
  if (B === 'dress' || B === 'skirt') cross(P.tr, P.trD, P.sk); else cross(trC, trD, B === 'short' ? P.sk : P.skD);
  if (B === 'dress') { L.pts(clL, [8, T + 5, 7, T + 6, 9, T + 6, 8, T + 7, 22, T + 5, 21, T + 6, 23, T + 6, 22, T + 7]); }   // 小花
  if (B === 'short') { L.r(CH_FIX.L, 16 - hw(31) + 4, 30, hw(31) * 2 - 8, 2); L.r(CH_FIX.l, 16 - hw(31) + 4, 30, hw(31) * 2 - 10, 1); L.mir(P.sk, 16 - hw(31), 30, 3, 2); }   // 捲袖、皮腰帶
  if (B === 'apron') { L.r(P.tr, 10, T + 4, 12, 5); L.r(P.trL, 10, T + 4, 12, 1); L.r(P.trD, 20, T + 5, 2, 4); L.r(P.trD, 12, T + 7, 6, 1); L.line(P.tr, 10, T + 4, 9, T + 1); L.line(P.trD, 21, T + 4, 22, T + 1); }
  if (B === 'skirt') { const sa = caTone(bstHex(k.sash, P.tr)), s = caTone(P.pn), w = hw(31) - 3; L.sym(sa[1], T + 5, w); L.sym(sa[0], T + 6, w); L.r(sa[2], 16 - w, T + 5, 4, 1); for (let y = T + 7; y < 32; y++) { L.sym(s[1], y, w); for (let x = 16 - w + 2; x < 16 + w; x += 4) L.r(s[0], x, y, 1, 1); } }
}

/* ---------- 頭臉 ---------- */
function bstFace(L, k, G, P, mood) {
  const F = G.FT, fw = G.fw, W = G.W;
  L.mir(P.sk, 15 - W, G.EY + 1, 2, 4); L.r(P.skD, 15 - W, G.EY + 2, 1, 2); L.r(P.skD, 15 + W, G.EY + 1, 2, 4);   // 耳朵
  G.face.forEach((w, i) => L.sym(P.sk, F + i, w));
  for (let y = F + 3; y <= G.CH; y++) L.r(P.skD, 16 + fw(y) - (y > G.MY ? 2 : 1), y, y > G.MY ? 2 : 1, 1);   // 右臉背光
  L.r(P.skD, 17 - fw(G.CH), G.CH, fw(G.CH) * 2 - 2, 1);                  // 下巴底
  if (G.b === 'thin') L.mir(P.skD, 17 - fw(G.MY - 1), G.MY - 1, 1, 2);   // 瘦：顴下凹
  if (G.b === 'stout') L.r(P.skD, 12, G.CH - 1, 8, 1);                   // 胖：雙下巴
}
// 眼睛：一整顆深色的大眼，左上一點亮、底下一階淺的（跟小人的 E 同色）。x0 左上角（左眼），w 寬、h 高
function deEye(L, G, P, right, kind) {
  const w = G.kid ? 4 : 3, h = G.kid ? 5 : 4, y = G.EY, x = right ? 32 - (G.W < 10 ? 10 : 9) - w : G.W < 10 ? 10 : 9, D = BST_PUP, I = '#6a5474';
  const out = right ? x + w : x - 1;   // 外眼角
  const orb = (yy, hh) => { L.r(D, x, yy, w, hh); L.r(I, x + 1, yy + hh - 1, w > 3 ? 2 : w - 1, 1); L.r('#ffffff', x, yy + 1, w > 3 ? 2 : 1, hh > 4 ? 2 : 1); if (w > 3) L.r('#d8cce0', x + 2, yy + hh - 2, 1, 1); };
  const lid = (yy) => { L.r(D, x - 1, yy, w + 2, 1); };
  if (kind === 'happy') { L.r(D, x, y + 1, w, 1); L.r(D, x - 1, y + 2, 1, 2); L.r(D, x + w, y + 2, 1, 2); return; }
  if (kind === 'closed') { lid(y + 2); L.r(D, out, y + 1, 1, 1); L.r(P.skD, x, y + 3, w, 1); return; }
  if (kind === 'droop') { L.r(P.skD, x, y, w, 2); lid(y + 1); L.r(D, x, y + 2, w, h - 2); L.r(I, x + 1, y + h - 1, w - 1, 1); L.r('#ffffff', x, y + 2, 1, 1); return; }
  if (kind === 'narrow') { lid(y + 1); L.r(D, x, y + 2, w, 1); L.r('#ffffff', right ? x + w - 1 : x, y + 2, 1, 1); L.r(P.skD, x, y + 3, w, 1); return; }
  if (kind === 'wide') { orb(y - 1, h + 1); L.r(BST_EYEW, out, y, 1, h - 1); L.r(D, x, y - 1, w, 1); return; }
  if (kind === 'shock') { L.r(BST_EYEW, x - 1, y - 1, w + 2, h + 1); L.r(D, x, y - 2, w, 1); L.r(D, x, y, w, h - 1); L.r('#ffffff', x, y, 1, 2); L.r(I, x + 1, y + h - 2, w - 1, 1); return; }   // 驚：睜得圓圓的，四周露一圈白
  if (kind === 'tiny') { L.r(BST_EYEW, x, y - 1, w, h + 1); L.r(BST_EYEW, x - 1, y, w + 2, h - 1); L.r(D, x, y - 2, w, 1); L.r(D, x + (right || w > 3 ? 1 : 0), y + 1, 2, 2); return; }   // 怕：瞳縮成一點
  if (kind === 'glare') { orb(y, h); L.r(P.sk, right ? x + w - 1 : x, y, 1, 1); L.r(D, x, y + 1, w, 1); L.r('#ffffff', x, y + 2, 1, 1); return; }   // 瞪：外眼角切掉一角，眉壓下來
  if (kind === 'wet') { orb(y, h); L.r('#ffffff', x, y + 1, 2, 1); L.r('#a8d4f0', x, y + h - 1, w, 1); return; }
  orb(y, h); if (G.fem || G.kid) L.r(D, out, y, 1, 1);   // 女子與小孩：眼角一撇睫毛
}
function bstFeatures(L, k, G, P, mood, shut) {
  const E = G.EY, B = G.BY, M = G.MY, eye = k.eye || 'dot', thinF = G.W < 10 ? 1 : 0, lx = 9 + thinF, ew = G.kid ? 4 : 3;
  L.r(P.skD, 15, E + 4, 2, 1);   // 鼻子只點一下
  // 臉頰：平常就有一點紅
  const cy = E + (G.kid ? 5 : 4), cheek = (c, h) => L.mir(c, 7 + thinF, cy, 3, h);
  if (mood === 'drunk') { cheek(P.blD, 2); L.r(P.blD, 14, E + 3, 4, 2); } else if (mood !== 'sick' && mood !== 'fear') cheek(k.blush || mood === 'smile' ? P.blD : P.bl, k.blush || mood === 'smile' || G.kid ? 2 : 1);
  // 眼
  let ek = { calm: eye, smile: 'happy', angry: 'glare', surprise: 'shock', fear: 'tiny', sad: 'wet', sick: 'droop', drunk: 'droop' }[mood];
  if (eye === 'closed' && !/^(smile|surprise|fear)$/.test(mood)) ek = 'closed';
  if (shut && ek !== 'happy') ek = 'closed';
  deEye(L, G, P, 0, ek); if (!k.patch) deEye(L, G, P, 1, ek);
  if (mood === 'sick') L.mir(bstMix(P.skD, '#6a5a8a', .4), lx, E + 4, ew, 1);   // 黑眼圈
  if (mood === 'fear') { L.r(BST_TEAR, 24 - thinF, B, 1, 3); L.r('#ffffff', 24 - thinF, B + 1, 1, 1); }   // 冷汗
  if (mood === 'sad') { L.r(BST_TEAR, lx, E + 4, 1, 3); L.r('#ffffff', lx, E + 6, 1, 1); L.r(BST_TEAR, lx + 1, E + 5, 1, 2); }   // 一滴淚
  // 皺紋（兩筆）、疤、痣、面紋、煤灰
  if (k.wrinkle) { L.mir(P.skDD, 11 + thinF, M - 1, 1, 1); L.mir(P.skDD, 10 + thinF, M, 1, 2); L.r(P.skD, 13, B - 1, 6, 1); }
  if (k.paint) { const c = bstHex(k.paint, '#c8402a'); L.mir(c, 7 + thinF, cy, 4, 1); L.mir(c, 7 + thinF, cy + 2, 3, 1); L.r(c, 15, B - 1, 2, 3); }
  if (k.scar) { L.line('#b85a52', 23 - thinF, B - 1, 19, E + 5); L.pts('#f0a898', [22, E + 1, 20, E + 5]); }
  if (k.mole) L.r('#4a2a22', 20, M, 1, 1);
  if (k.dirty) { const a = bstMix(P.sk, '#5a5048', .5); L.r(a, 7 + thinF, cy, 4, 2); L.r(a, 8 + thinF, cy + 2, 2, 1); L.r(a, 18, B - 1, 4, 1); L.r(a, 20, cy + 1, 3, 2); L.r(a, 15, E + 4, 1, 1); }
  // 嘴
  const lip = P.lip, IN = '#7a2c34', TG = '#f08a80', TW = '#ffffff';
  ({
    calm() { L.r(lip, 14, M, 4, 1); if (G.fem || G.kid) L.pts(P.sk, [14, M, 17, M]), L.r('#d0584e', 15, M, 2, 1); },
    smile() { L.r(IN, 13, M - 1, 6, 1); L.r(IN, 13, M, 6, 1); L.r(IN, 14, M + 1, 4, 1); L.r(TW, 14, M - 1, 4, 1); L.r(TG, 15, M + 1, 2, 1); },
    angry() { L.r(IN, 13, M - 1, 6, 3); L.r(TW, 14, M - 1, 4, 1); L.r(TW, 14, M + 1, 4, 1); L.r(lip, 12, M + 1, 1, 1); L.r(lip, 19, M + 1, 1, 1); },
    surprise() { L.r(IN, 14, M - 1, 4, 4); L.pts(P.sk, [14, M - 1, 17, M - 1, 14, M + 2, 17, M + 2]); L.r(TG, 15, M + 1, 2, 1); },
    fear() { L.pts(IN, [12, M, 13, M - 1, 14, M, 15, M - 1, 16, M, 17, M - 1, 18, M, 19, M - 1]); L.pts(lip, [13, M, 15, M, 17, M]); },
    sad() { L.r(lip, 14, M, 4, 1); L.r(lip, 13, M + 1, 1, 1); L.r(lip, 18, M + 1, 1, 1); },
    sick() { L.pts(lip, [13, M, 14, M + 1, 15, M, 16, M + 1, 17, M, 18, M + 1]); },
    drunk() { L.r(IN, 14, M, 5, 1); L.r(IN, 15, M + 1, 3, 1); L.r(TG, 16, M + 1, 1, 1); L.r(lip, 13, M - 1, 1, 1); }
  })[mood]();
}
// 眉：畫在頭髮上面（瀏海蓋不住），戴帽的不高過帽簷。從外往內三格各自高低，右眉鏡射；thick 與生氣兩列、thin 少一格
function deBrow(L, k, G, P, mood) {
  const B = G.BY, lx = 9 + (G.W < 10 ? 1 : 0) + (G.kid ? 1 : 0), th = k.brow === 'thick' || mood === 'angry' ? 2 : 1, tn = k.brow === 'thin';
  const lo = /^(short|long|bald|beard|bun|topknot|pony|braid|twin|tonsure|wild|crown|veil)$/.test(k.head) ? G.FT : G.FT + 4;
  const dl = { calm: [0, 0, 0], smile: [0, -1, -1], angry: [-2, -1, 0], surprise: [-2, -3, -2], fear: [0, -1, -2], sad: [1, 0, -1], sick: [1, 0, 0], drunk: [-1, -1, 0] }[mood];
  for (let i = tn ? 1 : 0; i < 3; i++) for (let j = 0; j < th; j++) { const y = B + dl[i] - j; if (y >= lo) L.mir(k.race === 'baimin' && !j ? P.hrD : P.brow, lx + i, y, 1, 1); }
  if (mood === 'angry') { L.mir(P.brow, lx + 3, B, 1, 2); L.r(P.skD, 15, B + 1, 2, 1); }
}
// 鬍子：五種形（舊的 beard 頭＝滿臉）
function bstBeard(L, k, G, P) {
  const st = k.beardStyle || (k.head === 'beard' ? 'full' : ''); if (!st || G.kid) return;
  const c = P.hr, cD = P.hrD, cL = P.hrL, M = G.MY, fw = G.fw, CH = G.CH;
  if (st === 'stubble') { const s = bstMix(P.sk, cD, .4); for (let y = M - 1; y <= CH; y++) for (let x = 17 - fw(y); x < 15 + fw(y); x++) if ((x + y * 2) % 4 === 0 && !(Math.abs(y - M) < 2 && x > 12 && x < 19)) L.r(s, x, y); return; }
  const mus = () => { L.mir(c, 12, M - 1, 4, 1); L.mir(c, 11, M, 2, 1); L.mir(cL, 13, M - 1, 1, 1); L.r(cD, 15, M - 1, 2, 1); };
  if (st === 'mustache') { L.mir(c, 11, M - 1, 5, 1); L.mir(c, 10, M, 3, 1); L.mir(c, 10, M + 1, 1, 1); L.r(cD, 15, M - 1, 2, 1); L.mir(cL, 12, M - 1, 2, 1); return; }
  if (st === 'goatee') { mus(); L.sym(c, CH - 1, 2); L.sym(c, CH, 3); L.sym(c, CH + 1, 3); L.sym(c, CH + 2, 2); L.sym(c, CH + 3, 1); L.r(cD, 17, CH, 2, 2); L.r(cD, 17, CH + 2, 1, 1); L.r(cL, 14, CH, 1, 2); return; }
  // full（滿臉，兩頰到下巴）、long（再垂到胸口）
  for (let y = G.EY + 3; y <= CH; y++) { const w = fw(y), n = y < M - 1 ? 2 : y === M - 1 ? 4 : w; L.r(c, 16 - w, y, Math.min(w, n), 1); L.r(c, 16 + w - Math.min(w, n), y, Math.min(w, n), 1); L.r(cD, 14 + w, y, 2, 1); }
  L.sym(P.sk, M, 3); L.sym(c, CH + 1, fw(CH) + 1); L.sym(c, CH + 2, fw(CH) - 1); mus();
  if (st === 'long') for (let i = 0; i < 9; i++) { const w = [6, 6, 5, 5, 4, 4, 3, 2, 1][i], y = CH + 1 + i; L.sym(c, y, w); L.r(cD, 16 + w - 2, y, Math.min(2, w), 1); }
  const lo = st === 'long' ? CH + 6 : CH + 1; for (let y = M + 2; y < lo; y++) { L.r(cL, 12 + (y > CH + 2 ? 1 : 0), y, 1, 1); if (y > M + 2) L.r(cD, 15, y, 1, 1); if (y < CH + 3) L.r(cD, 19, y, 1, 1); }
}

/* ---------- 頭髮、帽子 ---------- */
// 一般頭髮的頂；fringe：jag 瀏海幾撮、part 中分、back 往後梳。頭髮比臉寬一格，左上兩道成束的高光
function bstCap(L, G, P, fringe) {
  const F = G.FT, H = G.HT, W = G.W + 1, hs = [W - 5, W - 3, W - 2, W - 1, W, W];
  hs.forEach((w, i) => { L.sym(P.hr, H + i, w); L.r(P.hrD, 16 + w - (i < 2 ? 2 : 3), H + i, i < 2 ? 2 : 3, 1); });
  for (let y = H + 6; y < G.EY + 1; y++) { L.r(P.hr, 16 - W, y, 2, 1); L.r(P.hrD, 14 + W, y, 2, 1); }   // 鬢角
  L.r(P.hr, 16 - W, G.EY + 1, 1, 2); L.r(P.hrD, 15 + W, G.EY + 1, 1, 2);
  if (fringe === 'jag') {
    L.sym(P.hr, F + 3, W - 1); L.r(P.hrD, 13 + W, F + 3, 2, 1);
    for (const [x, n] of [[16 - W + 1, 4], [12, 5], [19, 3], [14 + W - 3, 2]]) { L.r(P.hr, x, F + 4, n, 1); L.r(P.hr, x + 1, F + 5, Math.max(1, n - 3), 1); }
    L.pts(P.hrD, [11, F + 3, 17, F + 3, 18, F + 3, 22, F + 3, 17, F + 2, 16, F + 4, 21, F + 4, 11, F + 2]);
  } else if (fringe === 'part') {   // 中分：額頭開一個尖
    L.r(P.hrD, 16, H, 1, 4);
    for (let i = 0; i < 4; i++) { const w = [1, 3, 5, 7][i]; L.sym(i < 3 ? P.skD : P.sk, F + i, w); if (i === 3) { L.r(P.hr, 16 - W, F + i, W - w, 1); L.r(P.hrD, 16 + w, F + i, W - w, 1); } L.r(P.hrD, 15 - w, F + i, 1, 1); L.r(P.hrD, 16 + w, F + i, 1, 1); }
    L.r(P.hr, 16 - W, F + 4, 3, 2); L.r(P.hrD, 13 + W, F + 4, 3, 2);
  } else {   // 往後梳：髮際露出額頭，幾道梳痕
    L.sym(P.sk, F + 2, W - 3); L.sym(P.sk, F + 3, W - 3); L.sym(P.skD, F + 1, W - 5); L.sym(P.skD, F + 2, W - 3);
    L.pts(P.hrD, [12, H + 1, 12, H + 2, 19, H + 1, 20, H + 2, 16, H + 1, 16, H + 2, 16, H + 3, 11, H + 3, 21, H + 3]);
  }
  L.r(P.hrL, 10, H + 2, 4, 1); L.r(P.hrL, 8, H + 3, 3, 1); L.r(P.hrL, 12, H + 3, 1, 1); L.r(P.hrL, 7, H + 4, 2, 1); L.r(P.hrL, 17, H + 2, 2, 1);
}
// 帽子底下露出來的頭髮：兩鬢與額前一道影子
function deUnder(L, G, P, y0) {
  const W = G.W + 1; for (let y = y0; y < G.EY + 2; y++) { L.r(P.hr, 16 - W, y, 2, 1); L.r(P.hrD, 14 + W, y, 2, 1); }
  L.sym(P.skD, y0, G.W - 1);
}
function bstHead(L, k, G, P) {
  const h = k.head, F = G.FT, H = G.HT, E = G.EY, W = G.W + 1, hair3 = [P.hr, P.hrD, P.hrL];
  if (h === 'long' || h === 'veil') { bstCap(L, G, P, 'part'); for (let y = E; y < G.TY + 4; y++) { const n = y < G.MY ? 2 : 3; L.r(P.hr, 16 - W, y, n, 1); L.r(P.hrD, 16 + W - n, y, n, 1); if (y > E + 1 && y < G.TY) L.r(P.hrL, 17 - W, y, 1, 1); } }
  else if (h === 'bald' || h === 'beard' || h === 'tonsure') {
    [W - 6, W - 3, W - 2, W - 1, W - 1, W - 1].forEach((w, i) => { L.sym(P.sk, H + i, w); L.r(P.skD, 15 + w - (i < 2 ? 1 : 0), H + i, i < 2 ? 2 : 1, 1); });
    L.r(P.skL, 11, H + 1, 4, 1); L.r(P.skL, 9, H + 2, 3, 1); L.r('#ffffff', 11, H + 2, 1, 1);
    if (h === 'tonsure') { const d = bstMix(P.skDD, '#8a3a3a', .3); for (const y of [H + 1, H + 4]) L.mir(d, 11, y, 2, 2), L.r(d, 15, y, 2, 2); }
    if (h === 'beard') for (let y = E - 2; y < E + 4; y++) { L.r(P.hr, 16 - W, y, 2, 1); L.r(P.hrD, 14 + W, y, 2, 1); }
  }
  else if (h === 'skull') { const w = '#f4ecd8', d = caTone('#e6dcc4')[0], D = BST_PUP;   // 骷髏：圓頭、大眼窩（可愛地兇）
    for (let y = H; y <= G.CH; y++) { const r = y < F + 3 ? [5, 8, 9, 10, 10, 10][y - H] || 10 : y > G.MY - 1 ? 7 : y > E + 4 ? 8 : 10; L.sym(w, y, r); L.r(d, 14 + r, y, 2, 1); }
    L.r('#ffffff', 9, H + 2, 5, 1); L.r('#ffffff', 8, H + 3, 2, 1); L.mir(D, 8, E - 1, 6, 5); L.mir(w, 8, E - 1, 1, 1); L.mir(w, 13, E + 3, 1, 1); L.mir('#e0503a', 10, E + 1, 2, 2); L.mir('#ffd86a', 10, E + 1, 1, 1);
    L.r(D, 15, E + 4, 2, 2); L.r(d, 10, G.MY, 12, 1); for (const x of [11, 14, 17, 20]) L.r(D, x, G.MY + 1, 1, 2); }
  else if (h === 'hood') { const c = P.cl, cD = P.clD, cL = P.clL;
    [W - 6, W - 3, W - 1, W, W + 1, W + 1].forEach((w, i) => { L.sym(c, H - 1 + i, w); L.r(cD, 14 + w, H - 1 + i, 2, 1); });
    for (let y = F + 2; y < G.TY + 1; y++) { const n = y > G.MY ? 5 : 4; L.r(c, 15 - W, y, n, 1); L.r(cD, 17 + W - n, y, n, 1); L.r(cD, 15 - W + n - 1, y, 1, 1); }
    L.sym(cD, F + 2, W - 3); L.sym(P.skD, F + 3, W - 3); L.sym(P.skD, F + 4, W - 3);
    L.r(cL, 10, H, 4, 1); L.r(cL, 8, H + 1, 3, 1); L.r(cL, 7, H + 2, 2, 1); L.r(cL, 6, H + 4, 1, 5);
    L.sym(c, G.TY, 8); L.sym(c, G.TY + 1, 7); L.sym(cD, G.TY + 2, 4); L.r(cD, 19, G.TY, 5, 2); L.sym(cD, G.CH, 6); }
  else if (h === 'helmet') { const s = [P.m, P.M, P.mL];
    deDome(L, s, H - 1, [W - 7, W - 4, W - 2, W - 1, W, W], 3); L.r(P.mL, 11, H, 4, 1); L.r(P.mL, 9, H + 1, 4, 1); L.r(P.M, 16, H - 1, 1, 6);
    L.sym(P.M, F + 2, W + 1); L.sym(P.m, F + 1, W + 1); L.r(P.mL, 6, F + 1, 8, 1); L.pts(BST_GOLD, [8, F + 2, 15, F + 2, 16, F + 2, 23, F + 2]); L.sym(P.skD, F + 3, G.W - 1);
    for (let y = F + 3; y < G.MY + 1; y++) { L.r(P.m, 15 - W, y, 3, 1); L.r(P.M, 14 + W, y, 3, 1); if (y < E + 3) L.r(P.mL, 15 - W, y, 1, 1); }   // 護頰
    if (k.plume) { L.r('#d8433b', 14, H - 4, 5, 4); L.r('#d8433b', 18, H - 3, 3, 3); L.r('#f08a7a', 14, H - 4, 2, 2); L.r('#a83028', 18, H - 1, 3, 1); L.r('#a83028', 20, H - 2, 1, 3); } else { L.r(BST_GOLD, 15, H - 3, 2, 2); L.r(BST_GOLDD, 16, H - 2, 1, 1); }
  }
  else if (h === 'hat') { const t = bstHat(P, '#d9b45a');
    deUnder(L, G, P, F + 3); deDome(L, t, H - 3, [5, 7, 7, 7, 7, 7]); L.sym('#c2402e', H + 1, 8); L.sym('#c2402e', H + 2, 8); L.r('#8e2c22', 21, H + 1, 3, 2);
    L.sym(t[0], F, 13); L.sym(t[0], F + 1, 14); L.sym(t[1], F + 2, 13); L.r(t[2], 4, F, 8, 1); }
  else if (h === 'bun') { bstCap(L, G, P, 'part'); deDome(L, hair3, H - 4, [3, 5, 5, 5, 4]); L.r(P.hrL, 13, H - 3, 3, 1); L.sym(bstHex(k.hat, '#d8433b'), H, 4); }
  else if (h === 'topknot' || h === 'crown') {
    bstCap(L, G, P, 'back');
    if (h === 'topknot') { deDome(L, hair3, H - 4, [2, 4, 4, 3]); L.r(P.hrL, 13, H - 3, 2, 1); const t = bstHat(P, '#6a4a2a'); L.sym(t[0], H - 1, 3); L.r(t[1], 17, H - 1, 2, 1); }
    else { L.r('#f4ecd8', 6, H - 2, 20, 1); L.mir(bstHex(k.hairpin, '#f4ecd8'), 5, H - 3, 2, 2); L.pts(BST_GOLD, [12, H - 4, 15, H - 4, 16, H - 4, 19, H - 4]); L.r(BST_GOLD, 12, H - 3, 8, 4); L.r(BST_GOLDD, 18, H - 3, 2, 4); L.r('#fff0b0', 12, H - 3, 2, 2); L.r(BST_GOLDD, 12, H, 8, 1); L.r('#d8433b', 15, H - 2, 2, 2); L.r('#ff9a8a', 15, H - 2, 1, 1); }
  }
  else if (h === 'pony') { bstCap(L, G, P, 'jag'); const t = bstHat(P, '#c2402e'); L.r(t[0], 16 - W, H + 2, 2, 4); L.r(t[2], 16 - W, H + 2, 1, 2); }
  else if (h === 'braid') bstCap(L, G, P, 'part');
  else if (h === 'twin') { bstCap(L, G, P, 'jag'); const t = bstHat(P, '#c2402e');   // 兩團髻
    for (const x of [3, 23]) { L.r(P.hr, x + 1, H - 4, 4, 6); L.r(P.hr, x, H - 3, 6, 4); L.r(P.hrD, x + 4, H - 3, 2, 4); L.r(P.hrD, x + 1, H + 1, 4, 1); L.r(P.hrL, x + 1, H - 3, 2, 2); } L.mir(t[0], 6, H + 1, 3, 2); L.mir(t[1], 6, H + 2, 3, 1); }
  else if (h === 'kerchief') { const t = bstHat(P, '#5a6e8e');   // 包頭巾：貼著頭包到額上
    deUnder(L, G, P, F + 3); deDome(L, t, H - 1, [W - 6, W - 3, W - 2, W - 1, W, W, W], 3); L.sym(t[1], F + 3, W); L.sym(t[0], F + 2, W); L.r(t[2], 6, F + 2, 7, 1); L.line(t[1], 14, H, 11, F + 1); L.line(t[1], 18, H, 21, F + 1); L.r(t[2], 10, H + 1, 3, 1); L.r(t[2], 8, H + 2, 3, 1); }
  else if (h === 'douli') { const t = bstHat(P, '#d6b866'), y0 = Math.max(0, F - 7);
    deUnder(L, G, P, F + 3); const ws = [2, 4, 6, 8, 10, 12, 14, 15, 15];   // 斗笠：竹篾一圈圈
    ws.forEach((w, i) => { const y = y0 + i; L.sym(t[0], y, w); L.r(t[1], 16 + Math.floor(w * .45), y, w - Math.floor(w * .45), 1); if (i < 7) for (let x = 16 - w; x < 16; x++) if ((x + i * 2) % 4 === 0) L.r(t[1], x, y); if (i && i < 7) L.r(t[2], 17 - w, y, 2, 1); });
    for (let i = 1; i < 7; i++) for (let x = 17 + ((i * 2) % 4); x < 15 + ws[i]; x += 4) L.r(t[0], x, y0 + i); L.sym(t[1], y0 + 8, 15); L.r(t[2], 14, y0, 2, 1); L.r(t[0], 1, y0 + 8, 12, 1);
    for (let y = y0 + 9; y < F + 4; y++) L.sym(P.skD, y, G.W - 1); L.mir('#8a5c34', 17 - W, E + 2, 1, G.CH - E - 2); }
  else if (h === 'cap') { const t = bstHat(P, '#3a3442');   // 瓜皮帽：六瓣、紅頂
    deUnder(L, G, P, F + 3); deDome(L, t, H - 1, [W - 7, W - 4, W - 2, W - 1, W - 1, W, W], 3); L.line(t[1], 13, H - 1, 11, F + 1); L.r(t[1], 16, H - 1, 1, 6); L.line(t[1], 19, H - 1, 21, F + 1); L.r(t[2], 9, H + 1, 2, 2); L.sym(t[1], F + 3, W); L.r(t[2], 6, F + 2, 5, 1);
    L.r('#d8433b', 14, H - 3, 4, 2); L.r('#ff9a8a', 14, H - 3, 2, 1); L.r('#a83028', 17, H - 2, 1, 1); }
  else if (h === 'futou') { const t = P.ht ? bstHat(P) : ['#2e2a36', '#221e2a', '#5a5468'];   // 烏紗：兩層、兩翅、額前一塊金
    deUnder(L, G, P, F + 3); deDome(L, t, H - 4, [6, 7, 7, 7, 7], 3); deDome(L, t, H + 1, [W - 1, W, W, W], 3); L.sym(t[2], H + 1, W - 3); L.sym(t[1], F + 2, W); L.r(t[2], 10, H - 3, 3, 1);
    L.mir(t[0], 0, F - 1, 6, 3); L.mir(t[2], 0, F - 1, 5, 1); L.mir(t[1], 0, F + 1, 6, 1); L.r(BST_GOLD, 14, F, 4, 2); L.r(BST_GOLDD, 17, F, 1, 2); }
  else if (h === 'furcap') { const t = bstHat(P, '#6e4a2e'), f = CH_FIX.f, fD = CH_FIX.F, fL = CH_FIX['5'];
    deUnder(L, G, P, F + 3); deDome(L, t, H - 2, [W - 6, W - 3, W - 2, W - 1, W - 1], 3);
    for (let i = 0; i < 4; i++) L.sym(f, F - 1 + i, W + (i % 3 ? 2 : 1)); for (let x = 5; x < 28; x += 3) { L.r(fD, x, F + 1 + (x % 2), 1, 1); L.r(fL, x - 1, F - 1 + (x % 2), 2, 1); } L.r(fD, 24, F, 4, 3); L.sym(fD, F + 2, W - 1); for (let x = 6; x < 25; x += 3) L.r(f, x, F + 2, 2, 1);
    for (let y = F + 3; y < G.MY + 1; y++) { L.r(f, 14 - W, y, 4, 1); L.r(fD, 14 + W, y, 4, 1); L.r(y % 3 ? fL : fD, 15 - W, y, 1, 1); L.r(f, 14 + W, y, y % 3 ? 2 : 1, 1); } }
  else if (h === 'turban') { const t = bstHat(P, '#e6dcc4');
    deUnder(L, G, P, F + 3); deDome(L, t, H - 3, [W - 5, W - 3, W - 1, W, W + 1, W + 1, W + 1, W, W - 1], 3); L.line(t[1], 6, F + 1, 18, H - 3); L.line(t[1], 8, F + 2, 24, H - 1); L.line(t[1], 14, F + 2, 27, H + 2); L.r(t[2], 9, H - 1, 4, 1); L.r(t[2], 7, H + 1, 3, 1); L.sym(t[1], F + 2, W - 1);
    L.r(BST_GOLD, 14, H + 1, 4, 4); L.r('#d8433b', 15, H + 2, 2, 2); L.r('#ff9a8a', 15, H + 2, 1, 1);
    for (let y = F + 3; y < G.TY + 3; y++) L.r(y % 4 ? t[0] : t[1], 14 - W, y, 3, 1); }
  else if (h === 'nuo') { const w = CH_FIX.n, wD = CH_FIX.N, wL = CH_FIX['7'], D = BST_PUP;   // 儺面：木色的臉、金角、大眼、一排牙（跟小人同一張）
    bstCap(L, G, P, 'back'); for (let y = F; y <= G.CH + 1; y++) { const r = Math.min(W, (G.fw(y) || 5) + 1); L.sym(w, y, r); L.r(wD, 14 + r, y, 2, 1); }
    L.mir(wD, 4, H - 3, 3, 5); L.mir(wL, 5, H - 4, 2, 5); L.mir(w, 6, H, 3, 3); L.r(wL, 7, F + 1, 6, 1); L.r(wL, 6, F + 2, 2, 3);
    L.mir('#d8433b', 7, F + 3, 7, 2); L.mir('#d8433b', 6, F + 2, 3, 1); L.r('#ecc85a', 15, F + 1, 2, 4);
    L.mir('#fbf4e2', 8, E - 1, 6, 4); L.mir(D, 10, E, 3, 3); L.mir('#ffffff', 11, E, 1, 1); L.r(wD, 14, E + 3, 4, 3); L.r(wL, 14, E + 2, 4, 2); L.mir('#d8433b', 6, E + 4, 3, 2);
    L.r(D, 9, G.MY, 14, 3); for (let x = 9; x < 23; x += 3) L.r('#fbf4e2', x, G.MY, 2, 1), L.r('#fbf4e2', x + 1, G.MY + 2, 1, 1); L.mir('#fbf4e2', 9, G.MY, 2, 2); }
  else if (h === 'band') { bstCap(L, G, P, 'jag'); const t = bstHat(P, '#b83a2e');   // 抹額：紅帶、頂上幾撮翹髮、結在左邊
    for (const x of [10, 14, 19]) { L.r(P.hr, x, H - 1, 3, 1); L.r(P.hr, x + 1, H - 2, 1, 1); } for (let i = 0; i < 3; i++) { L.sym(t[i ? (i === 2 ? 1 : 0) : 2], F + 1 + i, W); L.r(t[1], 14 + W, F + 1 + i, 2, 1); } L.r(t[0], 9, F + 1, 16, 1);
    L.r(t[0], 3, F + 1, 3, 3); L.line(t[0], 3, F + 4, 1, F + 8); L.line(t[1], 4, F + 4, 3, F + 9); L.line(t[0], 2, F + 4, 0, F + 7); }
  else if (h === 'wild') { bstCap(L, G, P, 'jag'); L.pts(P.hr, [9, H, 9, H - 1, 8, H - 1, 14, H - 1, 15, H - 1, 14, H - 2, 20, H - 1, 21, H - 1, 21, H - 2, 24, H + 1, 25, H + 1, 25, H, 6, H + 2, 5, H + 2, 5, H + 1]);
    L.mir(P.hr, 14 - W + 1, F + 2, 2, 2); for (const [x, n] of [[7, 3], [13, 3], [20, 3], [23, 2]]) { L.r(P.hr, x, F + 4, 2, n); L.r(P.hrD, x + 1, F + 4 + n - 1, 1, 1); }
    for (let y = E; y < G.TY + 2; y++) { L.r(P.hr, 16 - W - (y % 4 === 0 ? 1 : 0), y, 3 - (y % 2), 1); L.r(P.hrD, 13 + W + (y % 2), y, 3 - (y % 2) + (y % 4 === 2 ? 1 : 0), 1); } }
  else bstCap(L, G, P, 'jag');
}
// 臉前的東西：辮子、面紗、面罩、眼罩、圍巾、耳環、髮簪、鬢花、蒙口鼻
function bstFront(L, k, G, P) {
  const E = G.EY, H = G.HT, F = G.FT, W = G.W;
  const cloth = (c, y0, y1) => { const [cD, , cL] = caTone(c); for (let y = y0; y <= y1; y++) { const r = Math.min(W, (G.fw(y) || G.fw(G.CH) - 1) + (y > E + 6 ? 1 : 0)); L.sym(c, y, r); L.r(cD, 13 + r, y, 3, 1); } L.r(cL, 17 - W, y0, W + 2, 1); return cD; };
  if (k.head === 'braid') { const t = bstHat(P, '#c2402e'); for (let i = 0; i < 11; i++) { const y = G.MY - 2 + i, w = i % 3 === 2 ? 2 : 4, x = 23 + (i % 3 === 2 ? 1 : 0); L.r(P.hr, x, y, w, 1); L.r(P.hrD, x + w - 1, y, 1, 1); if (w > 2) L.r(P.hrL, x + (i % 3), y, 1, 1); } L.r(t[0], 23, G.MY + 9, 4, 2); L.r(t[1], 25, G.MY + 10, 2, 1); }
  if (k.head === 'veil') { const c = bstHex(k.hat, '#5a4a72'), cD = cloth(c, E + 4, G.CH + 1); for (let i = 0; i < 4; i++) { L.sym(c, G.CH + 2 + i, 6 - i); L.r(cD, 18, G.CH + 2 + i, 4 - i, 1); } for (const x of [11, 16, 20]) L.r(cD, x, E + 6, 1, G.CH - E - 4); for (let x = 7; x < 26; x += 3) L.r(BST_GOLD, x, E + 4, 1, 1); }
  if (k.mask) { const cD = cloth('#b03a3a', E + 4, G.CH + 1); L.line(cD, 11, E + 7, 15, E + 8); L.line(cD, 20, E + 7, 16, E + 8); L.r(cD, 12, E + 10, 7, 1); }
  if (k.yimask) { const c = '#f1ead8', cD = cloth(c, E + 4, G.MY + 2); L.r(cD, 10, E + 6, 11, 1); L.r(cD, 10, E + 8, 11, 1); L.mir(c, 16 - W, E + 3, 1, 2); }
  if (k.patch) { L.r(OUT, 18, E - 1, 6, 5); L.r(OUT, 19, E + 4, 4, 1); L.r('#4a4458', 19, E, 3, 1); for (let x = 7; x < 19; x++) L.r(OUT, x, E - 1 - Math.floor((18 - x) / 5), 1, 1); L.r(OUT, 24, E - 1, 2, 1); }
  if (k.scarf) { const y = G.TY; L.sym('#d8433b', y, 8); L.sym('#d8433b', y + 1, 9); L.sym('#a83028', y + 2, 7); L.r('#f0685a', 8, y + 1, 7, 1); L.r('#d8433b', 19, y + 2, 4, 6); L.r('#a83028', 22, y + 2, 1, 6); L.r('#a83028', 19, y + 7, 4, 1); }
  if (k.earring) L.mir(BST_GOLD, 15 - W, E + 5, 2, 2), L.mir(BST_GOLDD, 15 - W, E + 6, 1, 1);
  if (k.hairpin && !/^(douli|helmet|futou|furcap|turban|nuo|hood|cap|crown)$/.test(k.head)) { const c = bstHex(k.hairpin, BST_GOLD), t = caTone(c); L.line('#d9b45a', 20, H + 2, 26, H - 2); L.r(c, 26, H - 4, 3, 3); L.r(t[2], 26, H - 4, 1, 1); L.r(t[0], 28, H - 2, 1, 1); L.r(c, 28, H - 1, 1, 3); }
  if (k.flower) { const c = bstHex(k.flower, '#e87aa0'), t = caTone(c), x = 22, y = F - 1; L.r(c, x + 1, y, 3, 5); L.r(c, x, y + 1, 5, 3); L.r(t[2], x + 1, y, 2, 1); L.r(t[0], x + 3, y + 4, 1, 1); L.r(t[0], x + 4, y + 3, 1, 1); L.r('#ffe27a', x + 2, y + 2, 1, 1); L.r('#5fa04a', x + 4, y + 4, 2, 1); }
  if (k.hand === 'pipe') { L.line('#8a5c34', 18, G.MY, 23, G.MY + 3); L.r('#c3c7d4', 23, G.MY + 1, 3, 3); L.r('#8e92a3', 25, G.MY + 2, 1, 2); L.r('#f0685a', 23, G.MY + 1, 2, 1); }
}
// 狀態層：雪、血（只在衣上）、濕（髮色已在色盤暗一階）
function bstState(g, k, G) {
  const L = { r(c, x, y, w = 1, h = 1) { g.fillStyle = c; g.fillRect(x, y, w, h); } }, T = G.TY, hy = k.head === 'douli' ? Math.max(0, G.FT - 7) : k.head === 'helmet' || k.head === 'cap' || k.head === 'kerchief' ? G.HT - 1 : /^(hat|turban)$/.test(k.head) ? G.HT - 3 : k.head === 'futou' ? G.HT - 4 : k.head === 'furcap' ? G.HT - 2 : G.HT;
  if (k.snowy) { const w = '#f8fafe', d = '#cfdcec', n = k.head === 'douli' || k.head === 'futou' ? 0 : 2; L.r(w, 13 - n, hy, 6 + n, 1); L.r(w, 11 - n, hy + 1, 5 + n, 1); L.r(d, 17, hy + 1, 3, 1); for (const x of [5, 22]) { L.r(w, x, T + 1, 5, 1); L.r(d, x + 1, T + 2, 4, 1); } }
  if (k.blood) { L.r('#7a1c22', 8, T + 4, 4, 3); L.r('#a83038', 8, T + 4, 2, 1); L.r('#7a1c22', 10, T + 7, 2, 1); }
  if (k.wet) for (const [x, y] of [[3, G.FT + 3], [28, G.FT + 8], [8, T + 4]]) { L.r(BST_TEAR, x, y, 1, 3); L.r('#ffffff', x, y + 1, 1, 1); }
}

/* ---------- 對外 ---------- */
function bstNorm(look) {   // 陣列欄位（範本）取第一個；不改傳進來的 look
  const k = {}; for (const key in look) k[key] = Array.isArray(look[key]) ? look[key][0] : look[key];
  return k;
}
function bustCanvas(look, mood) {
  const shut = /~$/.test(mood || ''); if (shut) mood = mood.slice(0, -1);
  mood = BST_MOODS.includes(mood) ? mood : 'calm';
  if (look && (look.kid || look.body === 'kid')) mood = BST_KIDM[mood] || mood;
  const key = mood + (shut ? '~' : '') + JSON.stringify(look); if (BST_C.has(key)) return BST_C.get(key);
  let k = bstNorm(look || {}), c;
  const rc = xjrOf(k); if (rc) k = xjrLook(k);
  if (!bstHuman(k) && (k.spr || k.mist || k.zz || !k.head || !k.body)) c = bstLegacy(look);
  else {
    const G = bstGeo(k), P = bstPal(k, mood); let g; [c, g] = mkc(32, 32);
    let L = bstLayer(); bstBack(L, k, G, P); bstFlat(g, L);
    if (rc) { L = bstLayer(); xjrBustUnder(L, k, G); bstFlat(g, L); }
    L = bstLayer(); bstHairBack(L, k, G, P); if (rc) xjrBustFire(L, k, P, G); bstFlat(g, L);
    L = bstLayer(); bstBody(L, k, G, P); bstFlat(g, L);
    if (rc) { L = bstLayer(); xjrBustMid(L, k, G); bstFlat(g, L); }
    L = bstLayer(); bstHand(L, k, G, P); bstFlat(g, L);
    L = bstLayer(); if (k.head !== 'skull') bstFace(L, k, G, P);
    if (k.head !== 'nuo' && k.head !== 'skull') { bstBeard(L, k, G, P); bstFeatures(L, k, G, P, mood, shut); }
    bstHead(L, k, G, P); if (k.head !== 'nuo' && k.head !== 'skull') deBrow(L, k, G, P, mood); bstFront(L, k, G, P);
    if (rc) { xjrBustFire(L, k, P, G); xjrBustTop(L, k, G, P, mood, shut); }
    bstFlat(g, L);
    bstState(g, k, G);
  }
  if (BST_C.size > 600) BST_C.clear();
  BST_C.set(key, c); return c;
}
// 太黑的怪（影子、水鬼）放在深底的格子裡看不出形：外面描一圈淡藍
function deRim(look, c) {
  if (!look || !(look.spr || look.mist || look.zz)) return c;
  const d = c.getContext('2d').getImageData(0, 0, 32, 32).data, on = (x, y) => x >= 0 && y >= 0 && x < 32 && y < 32 && d[(y * 32 + x) * 4 + 3] > 0; let n = 0, s = 0;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3]) { n++; s += (d[i] * 3 + d[i + 1] * 6 + d[i + 2]) / 2550; }
  if (n < 200 || s / n > .2) return c;   // 蟲群那種零零碎碎的不描
  const [o, g] = mkc(32, 32); g.fillStyle = '#6f8fa8';
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) g.fillRect(x, y, 1, 1);
  g.drawImage(c, 0, 0); return o;
}
function bustURL(look, mood, sc = 2) {
  const key = sc + (mood || 'calm') + JSON.stringify(look); if (BST_U.has(key)) return BST_U.get(key);
  const [c, g] = mkc(32 * sc, 32 * sc); g.imageSmoothingEnabled = false; g.drawImage(deRim(look, bustCanvas(look, mood)), 0, 0, 32 * sc, 32 * sc);
  if (BST_U.size > 400) BST_U.clear();
  const u = c.toDataURL(); BST_U.set(key, u); return u;
}

/* ---------- 眨眼：只有對話框的頭像。睜、閉兩張並排成一條，CSS 換格 ---------- */
document.head.appendChild(document.createElement('style')).textContent = `
.rgs .rgp.deb { object-fit: cover; object-position: 0 0; animation: deBlink 4.4s step-end infinite; }
@keyframes deBlink { 0%, 49%, 95% { object-position: 0 0; } 46%, 92% { object-position: 100% 0; } }
@media (prefers-reduced-motion: reduce) { .rgs .rgp.deb { animation: none; } }`;
function deFace(e) {
  const lk = eLook(e), m = moodOf(e), k = bstNorm(lk || {});
  if (!bstHuman(k) || k.head === 'nuo' || k.eye === 'closed' || m === 'smile') return `class="rgp" src="${portraitURL(e)}"`;
  const key = 'b' + m + JSON.stringify(lk); let u = BST_U.get(key);
  if (!u) { const [c, g] = mkc(128, 64); g.imageSmoothingEnabled = false; g.drawImage(bustCanvas(lk, m), 0, 0, 64, 64); g.drawImage(bustCanvas(lk, m + '~'), 64, 0, 64, 64); if (BST_U.size > 400) BST_U.clear(); BST_U.set(key, u = c.toDataURL()); }
  return `class="rgp deb" style="animation-delay:-${performance.now() % 4400 | 0}ms" src="${u}"`;   // 重畫時接著原來的拍子，不從頭算
}

/* ---------- 神情：由當下決定 ---------- */
// 讀得到的：好感（e.aff）、敵對（isHostile）、記仇（ties.js tyC）、你握著兵器（P.stance）站在兩格內的平民、
// 生病（時疫的病人與先兆、藥鋪來看病的：evt_plague.js、guild_heal.js）、在家養傷（e.hurt）或家裡剛死人、酒客（職位帶「酒」）
const BST_SAD_DAYS = 7;
// 家人（同一個位子、同姓的接班：fest2.js fjKin）或師徒、副手（SEAT.dep）死了不到七天；墳上的 sid 是 fest2.js 記的
function bstGrief(e) {
  const N = S.npc, G = N && N.graves, mine = N && N.seats[e.def]; if (!G || !mine || !mine.p) return false;
  for (let i = G.length - 1; i >= 0 && day() - G[i].died <= BST_SAD_DAYS; i--) {
    const g = G[i], s = g.sid; if (!s || !SEAT[s]) continue;
    if (typeof fjKin === 'function' && fjKin(g) === e.def) return true;
    if ((mine.since || 0) <= g.died && (SEAT[s].dep === e.def || (SEAT[e.def] && SEAT[e.def].dep === s))) return true;
  }
  return false;
}
function moodOf(e) {
  if (!e || e.k !== 'npc') return e && e.k === 'mon' ? 'angry' : 'calm';
  const d = DEF[e.def] || {};
  if (isHostile(e) || (e.aff || 0) <= -20 || (typeof tyC === 'function' && tyC(e.def) > 0)) return 'angry';
  if ((e.yi && typeof pgPt === 'function' && (pgPt(e) || e.yr === 'vom' || e.yr === 'wall')) || (e.pat && typeof healPatOf === 'function' && healPatOf(e))) return 'sick';
  if (P && P.stance && !d.guard && d.job !== 'soldier' && typeof mdist === 'function' && mdist(e, P) <= 2) return 'fear';
  if (e.hurt >= day() || (SEAT[e.def] && bstGrief(e))) return 'sad';
  if (/酒客|醉|帶酒/.test(d.role || '')) return 'drunk';
  if ((e.aff || 0) >= 40) return 'smile';
  if (P && P.wanted >= 3 && !d.guard && d.job !== 'soldier') return 'surprise';   // 平民認出你是告示上的重犯
  return 'calm';
}

/* ---------- 一句話的樣子 ---------- */
// 越前面越顯眼；挑兩樣講，接上「的＋人」；超過 14 字就只講一樣
const BST_DESC = [
  [k => k.head === 'nuo', '戴著儺面'], [k => k.head === 'veil', '蒙著面紗'], [k => k.mask, '蒙著臉'], [k => k.yimask, '蒙著口鼻'],
  [k => k.patch, '戴著眼罩'], [k => k.scar, '臉上一道疤'], [k => k.paint, '臉上畫著紋'], [k => k.dirty, '滿臉煤灰'], [k => k.blood, '身上帶血'],
  [k => k.head === 'douli', '戴斗笠'], [k => k.head === 'futou', '戴烏紗'], [k => k.head === 'crown', '束著金冠'], [k => k.head === 'turban', '纏著頭'],
  [k => k.head === 'furcap', '戴皮帽'], [k => k.head === 'tonsure', '光頭有戒疤'],
  [k => k.back === 'basket', '背著竹簍'], [k => k.back === 'pole', '挑著扁擔'], [k => k.back === 'bundle', '背著柴'], [k => k.back === 'bow', '背著弓'],
  [k => k.back === 'spear', '扛著槍'], [k => k.back === 'sword', '背著刀'], [k => k.back === 'shield', '背著盾'], [k => k.back === 'box', '背著箱子'],
  [k => k.back === 'qin', '背著琴'], [k => k.back === 'pack', '背著行囊'],
  [k => k.body === 'plate', '穿重甲'], [k => k.body === 'kasaya', '披袈裟'], [k => k.body === 'rag', '衣衫破爛'], [k => k.body === 'bare', '赤著膊'],
  [k => k.body === 'suoyi', '披蓑衣'], [k => k.body === 'silk', '穿錦袍'], [k => k.body === 'furcoat', '穿皮襖'], [k => k.body === 'cloak', '披斗篷'],
  [k => k.beardStyle === 'long', '留長鬚'], [k => k.head === 'wild', '頭髮蓬亂'],
  [k => k.hand === 'pipe', '叼著菸桿'], [k => k.hand === 'lantern', '提著燈籠'], [k => k.hand === 'cane' || k.hand === 'staff', '拄著杖'], [k => k.hand === 'fan', '搖著扇'],
  [k => k.head === 'helmet', '戴盔'], [k => k.body === 'armor', '披甲'], [k => k.body === 'leather', '穿皮甲'], [k => k.head === 'hood', '罩著兜帽'],
  [k => k.head === 'kerchief', '包著頭巾'], [k => k.head === 'band', '綁著抹額'], [k => k.head === 'cap', '戴小帽'], [k => k.head === 'hat', '戴帽'],
  [k => k.flower, '鬢邊插花'], [k => k.earring, '戴耳環'], [k => k.scarf, '圍紅巾'],
  [k => k.beardStyle === 'full' || k.head === 'beard', '滿臉鬍子'], [k => k.beardStyle === 'goatee' || k.beardStyle === 'mustache', '留鬍子'],
  [k => k.build === 'stout' || (k.fd && k.fd.big === 2), '胖胖'], [k => k.build === 'thin', '瘦瘦'],
  [k => k.head === 'bald', '光頭'], [k => k.head === 'braid', '梳粗辮'], [k => k.head === 'twin', '梳雙髻'], [k => k.head === 'bun', '挽著髻'],
  [k => k.head === 'long', '披著長髮'], [k => k.body === 'apron', '繫圍裙'], [k => k.body === 'gown' || k.body === 'robe', '穿長衫']
];
// 衣色的說法（找最近的一個）
const BST_HUE = [['#2f4a6a', '藍'], ['#2f6f8f', '藍'], ['#8a3a34', '紅'], ['#b3322c', '紅'], ['#5d7a3a', '綠'], ['#3f5a3a', '綠'], ['#6a6a6a', '灰'], ['#2a2733', '黑'],
  ['#e8e2d0', '白'], ['#7a5a3a', '褐'], ['#4a3a32', '褐'], ['#c8a040', '黃'], ['#5a3a6a', '紫']];
function bstHueName(h) { const q = rgb(bstHex(h, '#888888')); let b = null, bd = 1e9; for (const [c, n] of BST_HUE) { const p = rgb(c), d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2; if (d < bd) { bd = d; b = n; } } return b; }
// 職位取一個短稱：短的直接用（「路人」這類不算），長的看結尾是不是常見的行當
const BST_JOBS = '掌櫃 老闆 鐵匠 藥師 郎中 大夫 獵戶 獵手 礦工 皮匠 差役 獄卒 伍長 什長 百夫長 同袍 新兵 傷兵 逃兵 書辦 里正 保正 驛丞 帳房 牙人 夥計 酒保 廚子 樵夫 漁夫 船家 挑夫 農夫 藥農 村婦 大娘 巫祝 和尚 乞丐 說書人 更夫 鏢師 行商 貨郎 商人 守墓人 礦頭 窯工 窯首 軍官 校尉 軍需官 閒漢 屠戶 車夫 拳師 道士 繡娘 媒婆 先生 學徒 掌班 莊家 荷官 管事 主簿 縣令 將軍 匪'.split(' ');
function bstWho(role) {
  if (!role || /^(路人|鎮民|村民|看貨的|麻布袋|路倒的人|怪物)$/.test(role) || /的$/.test(role)) return '';
  if (role.length <= 3) return role;
  return BST_JOBS.find(j => role.endsWith(j)) || '';
}
function lookDesc(e) {
  const isP = typeof P !== 'undefined' && e === P, raw = isP ? plook() : eLook(e), k = bstNorm(raw || {});
  const d = !isP && e.k === 'npc' ? DEF[e.def] || {} : {};
  if (!bstHuman(k)) return isP ? '' : eName(e);
  const hair = bstHex(k.hair, '#3a2a22'), old = k.wrinkle || k.build === 'stoop' || (bstLum(hair) > .55 && Math.max(...rgb(hair)) - Math.min(...rgb(hair)) < 40);
  const fem = e.sex ? e.sex === 'f' : d.sex ? d.sex === 'f' : !isP && e.k === 'npc' && typeof lwFemOf === 'function' ? lwFemOf(e) : /^(dress|skirt)$/.test(k.body) || /^(bun|braid|twin)$/.test(k.head);   // 推出來的樣子分男女照 look_who.js
  const kid = k.kid || k.body === 'kid' || (d.job === 'kid');
  let who = kid ? (fem ? '小姑娘' : '孩子') : old ? (fem ? '老婦' : '老人') : '';
  if (!who) who = bstWho(isP ? '' : String(d.role || '')) || (fem ? '婦人' : '漢子');
  const got = BST_DESC.filter(([f]) => f(k)).map(x => x[1]);
  if (!got.length) got.push('穿' + bstHueName(k.cloth) + '衣');
  if (got.length < 2 && !/穿/.test(got[0]) && k.cloth) got.push('穿' + bstHueName(k.cloth) + '衣');
  let s = got.slice(0, 2).join('、') + '的' + who;
  if (s.length > 14) s = got[0] + '的' + who;
  return s.length > 14 ? got[0] + '的人' : s;
}
