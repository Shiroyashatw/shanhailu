'use strict';
/* V2-ZD 半身像與一句話（docs/specs/SPEC-V2-LOOK.md 第 5 節）。
 * 原生 32×32、肩以上，照同一份 look 畫（第 3 節全部欄位都認得；只有舊欄位的 look 也畫得出來）；不靠 16×16 小人圖。
 * 畫法：一層一層畫（背後的東西 → 背後的頭髮 → 身子 → 頭臉 → 臉前的東西），每層畫完自己描一圈深色外框（OUT）再疊上去。
 * 動物（spr）、紅霧（mist）、瘴澤的怪（zz）、骷髏（skull／bones）不是人：回退成小人放大兩倍。
 * 給別人用：
 *   bustCanvas(look, mood) → 32×32 canvas（快取）；bustURL(look, mood, sc = 2) → 放大 sc 倍的 dataURL（快取）
 *   moodOf(e) → 'calm'|'smile'|'angry'|'fear'|'sad'|'sick'|'drunk'；lookDesc(e) → 一句話的樣子（≤14 字） */

const BST_MOODS = ['calm', 'smile', 'angry', 'fear', 'sad', 'sick', 'drunk'];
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

/* ---------- 形與色 ---------- */
function bstGeo(k) {
  const kid = !!(k.kid || k.body === 'kid'), b = kid ? '' : k.build || (k.fd && k.fd.big === 2 ? 'stout' : '');
  const fem = /^(dress|skirt)$/.test(k.body) || /^(bun|braid|twin)$/.test(k.head);
  const dy = kid ? 2 : b === 'stoop' ? 3 : b === 'tall' ? -1 : 0, FT = 6 + dy;
  const face = kid ? [5, 6, 7, 7, 7, 7, 7, 7, 7, 7, 7, 6, 5, 4] : b === 'stout' ? [5, 6, 7, 7, 7, 7, 7, 7, 7, 7, 7, 6, 6, 5, 4]
    : b === 'thin' ? [4, 5, 6, 6, 6, 6, 6, 5, 5, 5, 5, 4, 4, 3, 2] : [4, 5, 6, 6, 6, 6, 6, 6, 6, 6, 6, 5, 5, 4, 3];
  const EY = FT + (kid ? 7 : 6), MY = EY + (kid ? 4 : 5), CH = FT + face.length - 1;
  const TY = kid ? 25 : b === 'stoop' ? 22 : 23;
  let sh = kid ? [5, 7, 8, 9, 9, 10, 10] : b === 'stout' ? [7, 10, 12, 13, 14, 15, 15, 15, 15] : b === 'thin' ? [5, 8, 10, 11, 12, 12, 12, 13, 13]
    : b === 'stoop' ? [8, 11, 12, 13, 13, 14, 14, 14, 14, 14] : [6, 9, 11, 12, 13, 13, 14, 14, 14];
  if (fem && !kid) sh = sh.map(v => v - 1);
  if (k.fd && k.fd.big === 1) sh = sh.map(v => v + 1);
  return { kid, b, fem, FT, HT: FT - 3, face, EY, BY: EY - 2, MY, CH, TY, sh, fw: (y) => face[y - FT] || 0 };
}
function bstPal(k, mood) {
  let sk = SKIN[k.skin || 0] || SKIN[0];
  if (k.pale) sk = bstMix(sk, '#d8d4cc', .45);
  if (mood === 'sick') sk = bstMix(sk, '#b4c49c', .5);
  else if (mood === 'fear') sk = bstMix(sk, '#e8e4dc', .3);
  else if (mood === 'angry') sk = bstMix(sk, '#e0705a', .14);
  let hr = bstHex(k.hair, '#3a2a22'); if (k.wet) hr = shade(hr, .7);
  const cl = bstHex(k.cloth, '#888888'), tr = bstHex(k.trim, ''), ht = bstHex(k.hat, '');
  const P = { sk, skD: shade(sk, .8), skL: shade(sk, 1.07), skDD: shade(sk, .64), hr, hrD: shade(hr, .7), hrL: bstLum(hr) > .7 ? shade(hr, .88) : shade(hr, 1.35),
    cl, clD: shade(cl, .74), clL: shade(cl, 1.22), tr: tr || '#f1ead8', trOn: !!tr, pn: bstHex(k.pants, '#4a4458'),
    ht, m: '#c3c7d4', M: '#8e92a3', mL: '#e8ebf2', lip: bstMix(shade(sk, .55), '#8a3030', .35) };
  P.trD = shade(P.tr, .76); P.brow = bstLum(hr) > .72 ? shade(hr, .78) : P.hrD;
  return P;
}
const bstHat = (P, d) => { const c = P.ht || d; return [c, shade(c, .74), shade(c, 1.22)]; };

/* ---------- 背上的東西（肩後露一角）、手上的長傢伙 ---------- */
function bstBack(L, k, G, P) {
  const back = k.back || (k.fd && k.fd.f !== undefined ? 'flag' : ''), T = G.TY;
  if (back === 'basket') {   // 背簍：竹編，簍口在耳下，肩兩邊露出來
    const y0 = G.FT + 4, b = '#9a7a42', bD = '#6a5028', bL = '#c8a462';
    L.r(b, 4, y0, 24, T + 3 - y0); for (let y = y0 + 2; y < T + 3; y++) for (let x = 4; x < 28; x++) if ((x >> 1) % 2 === (((y - y0) / 3 | 0) % 2)) L.r(bD, x, y);
    for (let y = y0 + 4; y < T + 3; y += 3) L.r(bL, 4, y, 24, 1);
    L.r(bL, 3, y0, 26, 1); L.r(bD, 3, y0 + 1, 26, 1);
  } else if (back === 'box') {   // 書箱／藥箱：高過頭，頂上一片簷，木板、銅角
    const b = '#8a5c34', bD = '#6a4426';
    L.r(b, 6, 3, 20, T); for (let y = 7; y < T + 3; y += 4) L.r(bD, 6, y, 20, 1); L.r(bD, 15, 3, 1, 4);
    L.r('#5a3a22', 3, 1, 26, 2); L.r('#a8743e', 4, 1, 24, 1); L.r(BST_GOLD, 6, 3, 2, 2); L.r(BST_GOLD, 24, 3, 2, 2); L.r(BST_GOLDD, 7, 4, 1, 1); L.r(BST_GOLDD, 24, 4, 1, 1);
  } else if (back === 'pack') { const b = '#b9a27a', bD = '#8e7a58'; [3, 4, 5, 5, 5, 5, 5, 5, 4].forEach((w, i) => { L.r(b, 23 - w, T - 8 + i, w * 2, 1); L.r(bD, 21 + w, T - 8 + i, 2, 1); }); L.r(bD, 18, T - 5, 10, 1); L.r('#d4c098', 20, T - 7, 3, 1); }
  else if (back === 'pole') {   // 扁擔：斜擱在右肩上，左頭垂一條繩
    for (let x = 0; x < 32; x++) { const y = T - 10 + Math.round(x * 11 / 31); L.r(x % 7 ? '#c8a24a' : '#8a6a2a', x, y, 1, 2); L.r('#9a7a32', x, y + 1, 1, 1); }
    L.r('#6a5a3a', 2, T - 8, 1, 10); L.r('#8a6a3a', 0, T + 1, 5, 3); }
  else if (back === 'bow') { L.line('#8a5c34', 5, T - 11, 3, T - 4); L.line('#8a5c34', 3, T - 4, 4, T + 2); L.line('#e8dcc0', 6, T - 11, 6, T + 2);
    L.r('#6a4426', 21, T - 6, 4, 8); for (const [x, c] of [[21, '#d8433b'], [23, '#f1ead8'], [25, '#d8433b']]) { L.r('#8a6a3a', x, T - 8, 1, 3); L.r(c, x - 1, T - 11, 2, 3); } }
  else if (back === 'sword') { L.line('#3a3048', 18, T + 4, 25, T - 8); L.line('#3a3048', 19, T + 4, 26, T - 8); L.r(BST_GOLD, 23, T - 5, 4, 1); L.line('#5a3a22', 25, T - 6, 27, T - 10); L.r(BST_GOLDD, 27, T - 11, 2, 1); }
  else if (back === 'spear') { L.line('#8a5c34', 6, 31, 26, 3); L.line('#6a4426', 7, 31, 27, 3); L.r('#d8433b', 25, 4, 3, 2); L.pts('#c3c7d4', [27, 2, 28, 1, 28, 0, 29, 0, 27, 0, 29, 1]); L.r('#8e92a3', 28, 2, 1, 1); }
  else if (back === 'shield') {
    for (let y = T - 12; y < 32; y++) { const dy = y - (T + 1), hw = Math.round(Math.sqrt(Math.max(0, 169 - dy * dy))); L.sym('#8a5c34', y, hw); if (hw) { L.r('#8e92a3', 16 - hw, y, 2, 1); L.r('#8e92a3', 14 + hw, y, 2, 1); } } L.sym('#8e92a3', T - 12, 3); }
  else if (back === 'bundle') {   // 柴捆：五根柴從右肩後斜出來，切口淺色，中間一道繩
    for (let i = 0; i < 5; i++) { const x0 = 17 + i * 2, x1 = 21 + i * 2, y1 = 3 + (i % 2) * 2 + Math.abs(i - 2); L.line(i % 2 ? '#6a4a2a' : '#8a6438', x0, T + 3, x1, y1); L.line(i % 2 ? '#8a6438' : '#a87c48', x0 + 1, T + 3, x1 + 1, y1); L.r('#e0c898', x1, y1, 2, 1); }
    L.line('#c8b07a', 18, T - 6, 30, T - 8); }
  else if (back === 'qin') {   // 琴：布囊裹著，從右肩後豎出來，頂上一束穗
    for (let i = 0; i < 4; i++) L.line(i === 1 ? '#4a5a7a' : '#2a3450', 21 + i, T + 3, 25 + i, 2); L.r(BST_GOLD, 22, T - 8, 5, 1); L.r('#d8433b', 26, 0, 2, 2); L.r('#a83028', 28, 1, 1, 3); }
  else if (back === 'flag') { const c = k.fd && k.fd.f ? '#e3b84a' : '#c8402a'; L.r('#6a4426', 25, 2, 1, T); L.r(c, 26, 3, 5, 6); L.r(shade(c, .75), 26, 8, 5, 1); L.r(shade(c, .75), 28, 4, 1, 3); }
}

// 手上的長傢伙：右手邊露出上半截（畫在身子前面）
function bstHand(L, k, G, P) {
  const T = G.TY;
  const hd = k.hand || (k.fd && /^(spear|staff|flag)$/.test(k.fd.w) ? k.fd.w : '');
  if (/^(staff|spear|flag|rod|broom|hoe|cane)$/.test(hd) && !(k.back && /^(spear|bow|sword|qin|bundle)$/.test(k.back))) {
    const x = 28, top = hd === 'cane' ? T + 3 : hd === 'hoe' || hd === 'broom' ? T - 6 : 4;
    L.r('#8a5c34', x, top, 1, 32 - top); L.r('#b07c4f', x - 1, top, 1, 32 - top);
    if (hd === 'spear') { L.r('#c3c7d4', x - 1, top - 4, 2, 4); L.r('#e8ebf2', x - 1, top - 4, 1, 3); L.r('#d8433b', x - 2, top, 4, 2); }
    if (hd === 'flag') { L.r('#c8402a', x - 6, top, 5, 7); L.r('#8e2c22', x - 6, top + 6, 5, 1); }
    if (hd === 'rod') { L.line('#d8d0bc', x, top, x - 3, top + 14); }
    if (hd === 'hoe') { L.r('#8e92a3', x - 4, top, 4, 2); }
    if (hd === 'broom') { L.r('#c8a85a', x - 2, top - 5, 5, 6); L.r('#9a7a3a', x - 1, top - 4, 1, 5); }
    if (hd === 'staff' || hd === 'cane') L.r('#6a4426', x - 1, top - 1, 3, 2);
  }
}

/* ---------- 背後的頭髮與兜帽 ---------- */
function bstHairBack(L, k, G, P) {
  const h = k.head, F = G.FT, H = G.HT;
  if (h === 'long' || h === 'veil') { for (let y = F; y < G.TY + 4; y++) L.sym(y > G.TY ? P.hrD : P.hr, y, y < F + 2 ? 8 : 9 - (y > G.TY + 1 ? 1 : 0)); }
  if (h === 'wild' || h === 'nuo') for (let y = H; y < G.TY + 4; y++) { const j = (y * 7) % 3; L.sym(P.hr, y, Math.min(10, 7 + (y - H)) - j); if (j === 0) L.sym(P.hrD, y, 3); }
  if (h === 'pony') { for (let i = 0; i < 12; i++) L.r(i > 8 ? P.hrD : P.hr, 22 + (i < 4 ? i >> 1 : 2 - (i > 8 ? 1 : 0)), H + 2 + i, 3, 1); L.r(P.hrL, 23, H + 3, 1, 4); }
  if (h === 'hood') { const [c] = [P.cl]; for (let y = H - 1; y < G.TY + 3; y++) L.sym(y < G.TY ? c : P.clD, y, Math.min(9 + Math.max(0, y - G.MY), 12)); }
  if (k.body === 'cloak') for (let y = G.CH; y < G.TY + 2; y++) L.sym(bstHex(k.trim, '#3a3048'), y, 5 + (y - G.CH));
}

/* ---------- 身子：肩、領口、衣料 ---------- */
function bstBody(L, k, G, P) {
  const T = G.TY, sh = G.sh, B = k.body, hw = (y) => sh[y - T] !== undefined ? sh[y - T] : sh[sh.length - 1];
  const fill = (c, from = T) => { for (let y = from; y < 32; y++) L.sym(c, y, hw(y)); };
  const edge = (c, n = 2) => { for (let y = T; y < 32; y++) { L.r(c, 16 + hw(y) - n, y, n, 1); } };   // 右側（背光）一道暗
  const top = (c) => { for (let y = T; y < T + 2; y++) { L.r(c, 16 - hw(y) + 1, y, 3, 1); } };      // 左肩頭一點亮
  const nw = G.kid ? 2 : G.b === 'stout' ? 4 : 3;
  // 脖子（身子這一層：下緣不描線，跟領口接得上）
  for (let y = G.CH - 1; y < T + 3; y++) L.sym(P.skD, y, nw);
  const V = (c, depth, w = 1) => { for (let i = 0; i < depth; i++) { L.r(c, 16 - nw - 1 + Math.floor(i / 2) + 0, T + i, w, 1); L.r(c, 15 + nw + 1 - Math.floor(i / 2) - w + 1, T + i, w, 1); } };
  // 交領（右衽）：左領壓右領，斜到右腋
  const cross = (c, cD, skin) => {
    if (skin) for (let i = 0; i < 4; i++) L.r(skin, 16 - nw + Math.floor(i / 2), T + i, (nw - Math.floor(i / 2)) * 2, 1);
    L.line(c, 16 - nw - 1, T, 16, T + 4); L.line(c, 16 - nw, T, 16, T + 3);
    L.line(c, 15 + nw + 1, T, 16 - nw - 3, T + 9); L.line(cD, 15 + nw + 2, T, 16 - nw - 2, T + 9);
  };
  const cl = P.cl, clD = P.clD, clL = P.clL, trC = P.trOn ? P.tr : shade(cl, .6), trD = P.trOn ? P.trD : shade(cl, .5);
  if (B === 'bare') {
    fill(P.sk); edge(P.skD); top(P.skL);
    L.line(P.skD, 16 - 7, T + 1, 14, T + 2); L.line(P.skD, 22, T + 1, 17, T + 2);   // 鎖骨
    L.line(P.skD, 9, T + 6, 14, T + 7); L.line(P.skD, 22, T + 6, 17, T + 7); L.r(P.skD, 15, T + 5, 2, 3);   // 胸
    L.r(P.skD, 16 - hw(T + 3) + 2, T + 3, 1, 4); L.r(P.skD, 15 + hw(T + 3) - 2, T + 3, 1, 4);   // 肩膀與手臂的分界
    if (!P.trOn) return; L.sym(P.tr, T, nw + 2); L.r(P.tr, 18, T + 1, 2, 4); L.r(P.trD, 19, T + 2, 1, 3);   // 給了 trim：頸上一條汗巾
    return;
  }
  if (B === 'plate') {
    fill(cl); edge(clD);
    L.rows(P.m, T + 2, [9, 9, 9, 9, 9, 9, 9, 9]); for (let y = T + 4; y < 32; y += 2) L.sym(P.M, y, 9); L.r(P.mL, 15, T + 2, 1, 32 - T); L.r(P.M, 16, T + 2, 1, 32 - T);
    for (const s of [-1, 1]) { const cx = s < 0 ? 16 - hw(T + 3) + 2 : 15 + hw(T + 3) - 2;
      for (let j = 0; j < 7; j++) { const w = [3, 5, 6, 6, 6, 5, 4][j]; L.r(j > 4 ? P.M : P.m, cx - (w >> 1), T - 1 + j, w, 1); }
      L.r(P.mL, cx - 2, T, 2, 1); L.r(P.M, cx - 3, T + 3, 7, 1); L.r(P.mL, cx, T + 1, 1, 1); }
    L.sym(P.M, T, nw + 1); L.sym(P.m, T + 1, nw + 1); L.sym(P.mL, T + 1, 1);   // 護頸
    return;
  }
  if (B === 'armor') {   // 舊的甲：鱗片、肩頭露布
    fill(cl); edge(clD); top(clL);
    for (let y = T + 2; y < 32; y++) { const w = hw(y) - 3; L.sym(P.m, y, w); if ((y - T) % 2 === 0) L.sym(P.M, y, w); else for (let x = 16 - w + ((y >> 1) % 2); x < 16 + w; x += 2) L.r(P.M, x, y); }
    L.r(P.mL, 16 - hw(T + 3) + 4, T + 3, 2, 1); V(P.M, 2, 2); L.sym(P.M, T + 1, nw + 2);
    return;
  }
  // 布衣類：底色、暗邊、亮肩
  fill(cl); edge(clD); top(clL);
  if (B === 'cloak') { const c = bstHex(k.trim, '#3a3048'), cD = shade(c, .72); for (let y = T; y < 32; y++) { L.sym(c, y, hw(y)); const gap = Math.max(0, y - T - 3); if (gap) L.sym(cl, y, Math.min(gap, 5)); }
    for (let y = T; y < 32; y++) L.r(cD, 16 + hw(y) - 2, y, 2, 1); L.r(cD, 9, T + 3, 1, 7); L.r(cD, 22, T + 3, 1, 7); L.sym(BST_GOLD, T + 1, 1); L.sym(BST_GOLDD, T + 2, 1); return; }
  if (B === 'suoyi') { const s = '#a89858', sD = '#786a38', sL = '#c8b878'; for (let y = T; y < 32; y++) L.sym(s, y, hw(y) + (y > T + 2 ? 1 : 0));
    for (let y = T + 2; y < 32; y += 3) for (let x = 16 - hw(y) - 1; x < 16 + hw(y) + 1; x++) { L.r(((x + y) % 2) ? sD : s, x, y); if ((x * 3 + y) % 5 === 0) L.r(sL, x, y - 1); }
    L.sym(sD, T, nw + 1); L.line('#6a5a3a', 16 - nw, T + 1, 15, T + 3); L.line('#6a5a3a', 15 + nw, T + 1, 16, T + 3); return; }
  if (B === 'kasaya') { const kc = P.trOn ? P.tr : '#b0502e', kD = shade(kc, .72);
    for (let y = T; y < 32; y++) { const r = 16 + hw(y), l = Math.max(16 - hw(y), 13 - (y - T)); if (r > l) L.r(kc, l, y, r - l, 1); }   // 從右肩斜披到左腋
    for (let y = T + 3; y < 32; y += 4) { const l = Math.max(16 - hw(y), 13 - (y - T)); L.r(kD, l, y, 16 + hw(y) - l, 1); }
    for (let x = 18; x < 30; x += 4) L.r(kD, x, T + 1, 1, 31 - T); L.line(kD, 16 - nw - 1, T, 13 - 9, T + 9);
    L.r(BST_GOLD, 19, T + 3, 2, 2); L.r(BST_GOLDD, 20, T + 4, 1, 1); V(clD, 3); return; }
  if (B === 'furcoat' || B === 'leather' || B === 'vest' || B === 'gown' || B === 'kid') {
    if (B === 'gown') { L.sym(trC, T, nw + 1); L.sym(trD, T + 1, nw + 1); L.r(trD, 15, T + 2, 1, 30 - T); for (let y = T + 3; y < 32; y += 3) L.r(trC, 14, y, 3, 1); return; }
    if (B === 'kid') { L.sym(trC, T, nw + 2); L.sym(P.skD, T, nw); L.r(trD, 15, T + 1, 2, 2); return; }
    if (B === 'vest') { const v = P.trOn ? P.tr : '#4a3a2a', vD = shade(v, .72); for (let y = T + 1; y < 32; y++) { const w = hw(y) - 3; L.sym(v, y, w); L.sym(cl, y, Math.max(0, 2 - (y - T) / 4 | 0) + (y < T + 6 ? 1 : 0)); L.r(vD, 15 + w - 1, y, 1, 1); }
      cross(clD, clD, P.skD); L.r(vD, 16 - hw(T + 4) + 3, T + 1, 1, 31 - T); return; }
    if (B === 'leather') { const s = '#3a2a20', sL = '#6a4a30'; cross(clD, clD);
      L.line(s, 16 - hw(T + 1) + 2, T + 1, 22, 31); L.line(s, 16 - hw(T + 1) + 3, T + 1, 23, 31); L.line(s, 15 + hw(T + 1) - 2, T + 1, 9, 31); L.line(sL, 15 + hw(T + 1) - 3, T + 1, 8, 31);
      L.r('#8e92a3', 14, T + 6, 4, 3); L.r('#e8ebf2', 14, T + 6, 1, 1);
      for (const x of [16 - hw(T + 2) + 1, 15 + hw(T + 2) - 4]) { L.r(clD, x, T + 1, 4, 1); L.r(clD, x, T + 3, 4, 1); } return; }
    // 皮襖：一圈毛領
    const f = '#d8c8a8', fD = '#a8957a'; for (let y = T - 1; y < T + 4; y++) L.sym(f, y, nw + 3 + (y - T + 1) * 2 - (y === T + 3 ? 3 : 0)); for (let x = 16 - nw - 9; x < 16 + nw + 9; x++) if ((x * 5) % 3 === 0) L.r(fD, x, T + 3 - (x % 2)); L.r(fD, 13, T, 1, 1); L.r(fD, 18, T + 1, 1, 1); L.sym(P.skD, T - 1, nw);
    L.r(clD, 15, T + 4, 1, 28 - T); for (let y = T + 6; y < 32; y += 3) L.r('#d8c8a8', 16, y, 2, 1);
    return;
  }
  if (B === 'rag') {
    cross(clD, clD, P.skD);
    L.r(bstMix(cl, '#a89870', .5), 9, T + 4, 4, 4); L.pts(shade(cl, .5), [9, T + 4, 12, T + 4, 9, T + 7, 12, T + 7]);   // 補丁
    L.r(bstMix(cl, '#6a5a4a', .6), 19, T + 6, 4, 3); L.pts(P.sk, [20, T + 3, 24, T + 8]);   // 破洞
    for (let y = T; y < 32; y += 2) { L.g.clearRect(16 + hw(y) - 1, y, 1, 1); } L.g.clearRect(16 - hw(T + 1), T + 1, 2, 1);
    return;
  }
  if (B === 'silk') { const b = P.trOn ? P.tr : BST_GOLD, bD = shade(b, .72), sa = bstHex(k.sash, shade(cl, .55));
    for (let y = T + 2; y < 32; y += 2) for (let x = 16 - hw(y) + 2 + (y % 4 ? 2 : 0); x < 16 + hw(y) - 2; x += 4) L.r(clL, x, y);   // 織紋
    for (let i = 0; i < 10; i++) { L.r(b, 15 + nw + 1 - i, T + i, 2, 1); L.r(bD, 15 + nw + 2 - i, T + i, 1, 1); } L.line(b, 16 - nw - 1, T, 16, T + 4);
    for (let y = T; y < T + 4; y++) L.r(P.skD, 16 - nw + (y - T), y, 1, 1);
    L.sym(sa, 30, hw(30)); L.sym(sa, 31, hw(31)); L.sym(shade(sa, .72), 31, hw(31)); L.r(BST_GOLD, 15, 30, 2, 2); return; }
  // tunic／dress／apron／robe／short／skirt：交領
  if (B === 'robe') { L.r(P.tr, 15, T + 4, 2, 28 - T); L.r(P.trD, 16, T + 4, 1, 28 - T); }
  cross(B === 'dress' || B === 'skirt' || B === 'robe' ? P.tr : trC, B === 'dress' || B === 'skirt' || B === 'robe' ? P.trD : trD, B === 'short' ? P.sk : P.skD);
  if (B === 'short') { L.r(trD, 17, T + 4, 2, 1); L.r(trC, 17, T + 5, 1, 1); }   // 盤扣
  if (B === 'apron') { const a = P.tr; L.r(a, 12, T + 5, 8, 27 - T); L.r(P.trD, 18, T + 5, 2, 27 - T); L.line(a, 12, T + 5, 16 - nw - 1, T); L.line(a, 19, T + 5, 15 + nw + 1, T); }
  if (B === 'skirt') { const s = P.pn, sa = bstHex(k.sash, P.tr); L.sym(sa, T + 6, hw(T + 6) - 1); L.sym(shade(sa, .75), T + 7, hw(T + 7) - 1); for (let y = T + 8; y < 32; y++) { L.sym(s, y, hw(y) - 1); L.r(shade(s, .72), 15 + hw(y) - 3, y, 2, 1); } for (let x = 12; x < 22; x += 3) L.r(shade(s, .72), x, T + 9, 1, 31 - T - 8); }
}

/* ---------- 頭臉 ---------- */
function bstFace(L, k, G, P, mood) {
  const F = G.FT, fw = G.fw;
  G.face.forEach((w, i) => L.sym(P.sk, F + i, w));
  for (let y = F + 1; y <= G.CH; y++) L.r(P.skD, 15 + fw(y), y, 1, 1);   // 右臉背光
  L.r(P.skD, 15 - fw(G.CH) + 1, G.CH, (fw(G.CH) - 1) * 2, 1);              // 下巴底
  if (G.b === 'thin') { L.r(P.skD, 16 - fw(G.EY + 3) + 1, G.EY + 3, 1, 2); L.r(P.skD, 15 + fw(G.EY + 3) - 1, G.EY + 3, 1, 2); }   // 瘦：顴下凹
  if (G.b === 'stout') L.r(P.skD, 13, G.CH + 1, 6, 1);   // 胖：雙下巴
  const ex = fw(G.EY);   // 耳朵
  for (const s of [-1, 1]) { const x = s < 0 ? 15 - ex : 16 + ex; L.r(P.sk, x, G.EY, 1, 3); L.r(P.skD, x, G.EY + 1, 1, 1); }
}
function bstFeatures(L, k, G, P, mood) {
  const E = G.EY, B = G.BY, M = G.MY, lx = 11, rx = 18, eye = k.eye || 'dot', D = BST_PUP;
  // 鼻
  L.r(P.skD, 16, E + 1, 1, 2); L.r(P.skDD, 16, E + 3, 1, 1); L.r(P.skD, 15, E + 3, 1, 1); L.r(P.skL, 15, E + 1, 1, 1);
  // 眼
  const look = (x, kind) => {
    if (kind === 'happy') { L.r(D, x + 1, E, 1, 1); L.r(D, x, E + 1, 1, 1); L.r(D, x + 2, E + 1, 1, 1); return; }
    if (kind === 'closed') { L.r(D, x, E + 1, 3, 1); return; }
    if (kind === 'droop') { L.r(P.skDD, x, E, 3, 1); L.r(D, x, E + 1, 3, 1); L.r(BST_EYEW, x + (x < 16 ? 0 : 2), E + 1, 1, 1); return; }
    if (kind === 'narrow') { L.r(D, x, E + 1, 3, 1); L.r(P.skD, x, E, 3, 1); L.r(BST_EYEW, x + (x < 16 ? 0 : 2), E + 1, 1, 1); return; }
    if (kind === 'wide') { L.r(D, x, E - 1, 3, 1); L.r(BST_EYEW, x, E, 3, 2); L.r(D, x + 1, E + 1, 1, 1); L.r(BST_EYEW, x, E + 2, 3, 0); return; }
    if (kind === 'stare') { L.r(D, x, E - 1, 3, 1); L.r(BST_EYEW, x, E, 3, 2); L.r(D, x + 1, E, 1, 1); return; }
    L.r(D, x, E, 3, 1); L.r(BST_EYEW, x, E + 1, 3, 1); L.r(D, x + 1, E + 1, 1, 1);   // 預設：上眼線、眼白、瞳
    if (G.kid && kind === 'dot') L.r(D, x + 1, E + 2, 1, 1);   // 小孩：瞳大一格
    if (kind === 'down') { L.r(BST_EYEW, x + 1, E + 1, 1, 1); L.r(D, x + 1, E + 2, 1, 1); L.r(P.skD, x, E + 2, 0, 0); }
  };
  let ek = { calm: eye, smile: 'happy', angry: eye === 'closed' ? 'closed' : 'stare', fear: 'wide', sad: 'down', sick: 'droop', drunk: 'droop' }[mood] || eye;
  if (mood === 'calm' && eye === 'dot') ek = 'dot';
  if (eye === 'closed' && mood !== 'smile') ek = mood === 'fear' ? 'narrow' : 'closed';
  if (eye === 'narrow' && mood === 'calm') ek = 'narrow';
  if (eye === 'wide' && mood === 'calm') ek = 'wide';
  look(lx, ek); if (!k.patch) look(rx, ek);
  if (mood === 'angry') { L.r(D, lx + 2, E, 1, 1); L.r(D, rx, E, 1, 1); }
  if (mood === 'sick') { L.r(bstMix(P.skDD, '#5a4a6a', .4), lx, E + 2, 3, 1); L.r(bstMix(P.skDD, '#5a4a6a', .4), rx, E + 2, 3, 1); }   // 黑眼圈
  // 眉：左眉 x 11–13，右眉 18–20；thick 兩列、thin 兩格
  const bc = P.brow, th = k.brow === 'thick', tn = k.brow === 'thin';
  const brow = (dl) => {   // dl：左眉三格各自的高低（右眉鏡射）
    for (let i = 0; i < 3; i++) { if (tn && i === 0) continue; L.r(bc, lx + i, B + dl[i], 1, th ? 2 : 1); L.r(bc, rx + 2 - i, B + dl[i], 1, th ? 2 : 1); }
  };
  brow({ calm: [0, 0, 0], smile: [0, -1, -1], angry: [-1, 0, 1], fear: [0, -1, -2], sad: [0, 0, -1], sick: [0, 0, -1], drunk: [-1, -1, 0] }[mood] || [0, 0, 0]);
  if (mood === 'angry') L.r(P.skDD, 15, B, 2, 1);   // 眉心皺
  // 臉頰
  const cheek = (c) => { L.r(c, lx - 1, E + 2, 2, 1); L.r(c, rx + 2, E + 2, 2, 1); };
  if (mood === 'drunk') { cheek('#e0705e'); L.r('#d0604e', 15, E + 2, 2, 2); }
  else if (k.blush || mood === 'smile') { const q = rgb(P.sk); cheek(`rgb(${q[0]},${q[1] * .8 | 0},${q[2] * .82 | 0})`); }
  if (mood === 'fear') { L.r(BST_TEAR, 22 - (G.fw(B) < 6 ? 1 : 0), B, 1, 2); }   // 冷汗
  if (mood === 'sad') L.r(BST_TEAR, lx + 1, E + 2, 1, 2);   // 一滴淚
  // 皺紋、疤、痣、面紋
  if (k.wrinkle) { L.r(P.skD, lx, E + 2, 2, 1); L.r(P.skD, rx + 1, E + 2, 2, 1); L.r(P.skD, 13, M, 1, 2); L.r(P.skD, 18, M, 1, 2); L.r(P.skD, 13, B - 2, 2, 1); L.r(P.skD, 17, B - 2, 2, 1); }
  if (k.paint) { const c = bstHex(k.paint, '#c8402a'); L.r(c, lx - 1, E + 3, 3, 1); L.r(c, lx - 1, E + 5, 2, 1); L.r(c, rx + 1, E + 3, 3, 1); L.r(c, rx + 2, E + 5, 2, 1); L.r(c, 15, B - 2, 2, 2); }
  if (k.scar) { L.line('#9a4a44', 20, B, 18, E + 4); L.line('#e0a090', 21, B, 19, E + 4); }
  if (k.mole) L.r('#4a2a20', 19, M - 1, 1, 1);
  if (k.dirty) { const a = bstMix(P.sk, '#3a3838', .55), b = bstMix(P.sk, '#3a3838', .3); L.r(a, lx - 1, E + 3, 3, 2); L.r(b, lx + 2, E + 4, 2, 1); L.r(a, 18, B - 2, 4, 1); L.r(b, 19, B - 3, 2, 1); L.r(b, 19, E + 4, 2, 2); L.r(a, 16, E + 3, 1, 1); }
  // 嘴
  const lip = P.lip, mouth = {
    calm: () => L.r(lip, 14, M, 4, 1),
    smile: () => { L.r(lip, 14, M, 4, 1); L.r(lip, 13, M - 1, 1, 1); L.r(lip, 18, M - 1, 1, 1); L.r('#f4f0e6', 15, M, 2, 0); },
    angry: () => { L.r(lip, 14, M - 1, 4, 1); L.r('#f4f0e6', 14, M, 4, 1); L.r(lip, 13, M, 1, 1); L.r(lip, 18, M, 1, 1); L.r(lip, 14, M + 1, 4, 1); },
    fear: () => { L.r(lip, 15, M - 1, 2, 1); L.r('#5a2424', 15, M, 2, 1); L.r(lip, 14, M, 1, 1); L.r(lip, 17, M, 1, 1); L.r(lip, 15, M + 1, 2, 1); },
    sad: () => { L.r(lip, 15, M, 2, 1); L.r(lip, 14, M + 1, 1, 1); L.r(lip, 17, M + 1, 1, 1); },
    sick: () => { L.pts(lip, [14, M, 15, M + 1, 16, M, 17, M + 1]); },
    drunk: () => { L.r(lip, 14, M + 1, 3, 1); L.r(lip, 17, M, 1, 1); L.r(lip, 18, M - 1, 1, 1); }
  };
  (mouth[mood] || mouth.calm)();
}
// 鬍子：五種形（舊的 beard 頭＝滿臉）
function bstBeard(L, k, G, P) {
  const st = k.beardStyle || (k.head === 'beard' ? 'full' : ''); if (!st || G.kid) return;
  const c = P.hr, cD = P.hrD, M = G.MY, fw = G.fw, CH = G.CH;
  if (st === 'stubble') { for (let y = M - 1; y <= CH; y++) for (let x = 16 - fw(y) + 1; x < 16 + fw(y) - 1; x++) if ((x + y) % 2 && y % 2 && !(y === M && x > 12 && x < 19)) L.r(bstMix(P.skD, c, .45), x, y); return; }
  if (st === 'goatee') { L.r(c, 14, CH - 1, 4, 2); L.r(c, 15, CH + 1, 2, 2); L.r(cD, 16, CH, 1, 3); L.r(c, 13, M - 1, 2, 1); L.r(c, 17, M - 1, 2, 1); return; }
  // mustache（嘴上兩撇）、full（滿臉，兩頰到下巴）、long（滿臉再垂到胸口）
  if (st !== 'mustache') {
    for (let y = G.EY + 3; y <= CH + 1; y++) { const w = fw(y) || fw(CH) - 1; L.r(c, 16 - w - (y > G.EY + 3 ? 0 : 0), y, Math.min(w, y < M - 1 ? 2 : w), 1); L.r(c, 16 + w - Math.min(w, y < M - 1 ? 2 : w), y, Math.min(w, y < M - 1 ? 2 : w), 1); }
    L.sym(c, CH + 1, fw(CH) + 1); L.sym(cD, CH + 1, 2);
    for (let y = M; y <= CH; y++) L.r(cD, 15 + fw(y) - 1, y, 1, 1);
    if (st === 'long') for (let i = 0; i < 9; i++) { const w = Math.max(1, 4 - (i >> 1)); L.sym(c, CH + 2 + i, w); L.r(cD, 16 + w - 1, CH + 2 + i, 1, 1); if (i % 3 === 1) L.r(P.hrL, 15, CH + 2 + i, 1, 1); }
  }
  L.r(c, 13, M - 1, 6, 1); L.r(c, 13, M, 1, 2); L.r(c, 18, M, 1, 2); L.r(cD, 15, M - 1, 2, 1);
}

/* ---------- 頭髮、帽子 ---------- */
function bstCap(L, G, P, fringe) {   // 一般頭髮的頂：H..F+2；fringe：瀏海的樣子
  const F = G.FT, H = G.HT;
  L.rows(P.hr, H, [4, 6, 7, 7, 7, 7]);
  if (fringe === 'jag') { L.pts(P.hr, [11, F + 3, 12, F + 3, 14, F + 3, 17, F + 3, 19, F + 3, 20, F + 3]); L.r(P.hrD, 10, F + 2, 12, 1); L.pts(P.hr, [12, F + 2, 15, F + 2, 18, F + 2]); }
  else if (fringe === 'part') { L.r(P.hrD, 15, H, 1, 3); L.g.clearRect(13, F + 2, 6, 1); L.r(P.hrD, 11, F + 1, 4, 1); L.r(P.hrD, 17, F + 1, 4, 1); L.r(P.hrD, 12, F + 2, 1, 1); L.r(P.hrD, 19, F + 2, 1, 1); }
  else if (fringe === 'back') { L.g.clearRect(11, F + 1, 10, 2); L.r(P.hrD, 11, F, 10, 1); L.r(P.hr, 10, F + 1, 1, 2); L.r(P.hr, 21, F + 1, 1, 2); }
  L.r(P.hrL, 12, H + 1, 3, 1); L.r(P.hrL, 11, H + 2, 2, 1);
  for (let y = F + 3; y < G.EY; y++) { L.r(P.hr, 9, y, 2, 1); L.r(P.hrD, 21, y, 2, 1); }   // 鬢角
}
function bstHead(L, k, G, P) {
  const h = k.head, F = G.FT, H = G.HT, E = G.EY;
  const sideTufts = () => { L.r(P.hr, 9, E - 2, 1, 3); L.r(P.hrD, 22, E - 2, 1, 3); };
  if (h === 'short') bstCap(L, G, P, 'jag');
  else if (h === 'long' || h === 'veil') { bstCap(L, G, P, 'part'); for (let y = F + 2; y < G.TY + 3; y++) { L.r(P.hr, 8, y, 2, 1); L.r(P.hrD, 22, y, 2, 1); } }
  else if (h === 'bald' || h === 'beard' || h === 'tonsure') {
    L.rows(P.sk, H, [4, 6, 7, 7, 7, 7]); L.r(P.skL, 12, H + 1, 2, 1); L.r(P.skL, 11, H + 2, 1, 1); L.r(P.skD, 21, H + 3, 1, 3);
    if (h === 'tonsure') L.pts(bstMix(P.skDD, '#8a3a3a', .3), [13, H + 1, 16, H + 1, 19, H + 1, 14, H + 3, 17, H + 3]);
    else sideTufts();
    if (h === 'beard') { for (let y = F + 1; y < E + 3; y++) { L.r(P.hr, 9, y, 2, 1); L.r(P.hrD, 21, y, 2, 1); } }
  }
  else if (h === 'hood') {
    const c = P.cl, cD = P.clD; L.rows(c, H - 1, [4, 6, 8, 9, 9]);
    for (let y = F + 1; y < G.TY + 1; y++) { L.r(c, 7, y, 4, 1); L.r(c, 21, y, 4, 1); L.r(cD, 10, y, 1, 1); L.r(cD, 21, y, 1, 1); }
    L.sym(cD, F + 1, 6); L.r(P.skDD, 11, F + 2, 10, 1); L.r(P.skD, 11, F + 3, 10, 1); L.r(shade(c, 1.2), 11, H, 3, 1);
    for (let y = G.CH; y < G.TY + 2; y++) L.sym(y === G.CH ? cD : c, y, Math.min(10, 6 + (y - G.CH)));
    L.sym(cD, G.TY + 1, 4);
  }
  else if (h === 'helmet') {
    L.rows(P.m, H - 1, [3, 5, 7, 8, 8, 8]); for (let y = H - 1; y < F + 3; y++) L.r(P.M, 16 + Math.min(8, y - H + 4) - 2, y, 2, 1);
    L.r(P.mL, 11, H, 3, 1); L.r(P.mL, 10, H + 1, 2, 1); L.r(P.mL, 15, H - 1, 1, 5); L.sym(P.M, F + 2, 8); L.pts(P.mL, [10, F + 2, 15, F + 2, 21, F + 2]);
    for (let y = F + 3; y < G.MY + 1; y++) { L.r(P.m, 8, y, 3, 1); L.r(P.M, 21, y, 3, 1); } L.r(P.M, 10, F + 3, 1, G.MY - F - 2);
    if (!G.kid) { L.r(P.m, 15, F + 3, 2, 4); L.r(P.M, 16, F + 3, 1, 4); }   // 護鼻
    L.r(BST_GOLDD, 15, H - 2, 2, 1);
    if (k.plume) { L.r('#d8433b', 14, H - 5, 4, 3); L.r('#f08a7a', 14, H - 5, 2, 1); L.r('#a83028', 17, H - 4, 1, 2); }
  }
  else if (h === 'hat') { const [c, cD, cL] = bstHat(P, '#d9b45a');
    bstCap(L, G, P, 'back'); L.rows(c, H - 3, [4, 4, 5, 5, 5, 5]); L.r(cL, 12, H - 3, 3, 1); L.r(cD, 19, H - 2, 2, 4); L.sym(cD, F - 1, 5);
    L.sym(c, F, 10); L.sym(cD, F + 1, 9); L.r(cL, 7, F, 5, 1); L.r(P.skD, 11, F + 2, 10, 1); }
  else if (h === 'bun') { bstCap(L, G, P, 'part'); L.rows(P.hr, H - 4, [2, 3, 3, 3]); L.r(P.hrL, 14, H - 4, 2, 1); L.sym(bstHex(k.hat, P.hrD), H - 1, 3); }
  else if (h === 'topknot' || h === 'crown') {
    bstCap(L, G, P, 'back'); L.rows(P.hr, H - 3, [1, 2, 2]); L.r(P.hrL, 15, H - 3, 1, 1);
    if (h === 'topknot') L.sym(bstHex(k.hat, P.hrD), H - 1, 2);
    else { L.rows(BST_GOLD, H - 4, [3, 3, 3]); L.pts(BST_GOLD, [13, H - 5, 15, H - 5, 18, H - 5]); L.sym(BST_GOLDD, H - 2, 3); L.r('#fff0b0', 14, H - 4, 1, 1); L.r(bstHex(k.hairpin, BST_GOLDD), 9, H - 3, 14, 1); L.r('#d8433b', 15, H - 3, 2, 1); }
  }
  else if (h === 'pony') { bstCap(L, G, P, 'back'); L.r(bstHex(k.hat, '#d8433b'), 21, H + 1, 2, 2); }
  else if (h === 'braid') { bstCap(L, G, P, 'part'); }
  else if (h === 'twin') { bstCap(L, G, P, 'jag'); for (const x of [10, 22]) { L.r(P.hr, x - 2, H - 2, 4, 4); L.r(P.hr, x - 1, H - 3, 2, 6); L.r(P.hrL, x - 1, H - 2, 1, 1); L.r(bstHex(k.hat, '#d8433b'), x - 2, H + 1, 4, 1); } }
  else if (h === 'kerchief') { const [c, cD, cL] = bstHat(P, '#b9a37a');   // 包頭巾：貼著頭包到額上，額前打一個結
    for (let y = F + 3; y < E; y++) { L.r(P.hr, 9, y, 2, 1); L.r(P.hrD, 21, y, 2, 1); }
    L.rows(c, H, [5, 6, 7, 7, 7, 7]); L.sym(cD, F + 2, 7); L.line(cD, 9, F + 1, 13, H + 1); L.line(cD, 22, F + 1, 18, H + 1); L.r(cL, 11, H + 1, 3, 1);
    L.r(c, 14, H - 1, 4, 2); L.r(cD, 15, H, 2, 1); L.r(c, 13, H - 2, 2, 1); L.r(c, 17, H - 2, 2, 1); }
  else if (h === 'douli') { const [c, cD, cL] = bstHat(P, '#c8a85a'), BR = F + 2;
    L.r(P.hr, 9, F + 3, 2, 3); L.r(P.hrD, 21, F + 3, 2, 3);
    const ws = [1, 2, 4, 5, 7, 8, 10, 12, 14];
    for (let i = 0; i < 9; i++) { const y = BR - 8 + i; if (y < 0) continue; L.sym(c, y, ws[i]); for (let x = 16 - ws[i]; x < 16 + ws[i]; x++) if (((x - 16) * 2 + i * 3 + 64) % 5 === 0) L.r(cD, x, y); L.r(cD, 15 + ws[i], y, 1, 1); }
    L.r(cL, 11, BR - 3, 4, 1); L.r(cL, 13, BR - 5, 3, 1); L.sym(cD, BR - 2, 9); L.sym(shade(c, .6), BR, 15); L.sym(shade(c, .45), BR + 1, 13);
    L.r(P.skDD, 10, F + 3, 12, 1); L.r(P.skD, 10, F + 4, 12, 1);
    L.line('#4a3a28', 10, BR + 2, 11, G.CH); L.line('#4a3a28', 21, BR + 2, 20, G.CH); }
  else if (h === 'cap') { const [c, cD, cL] = bstHat(P, '#2a2733');
    for (let y = F + 2; y < E; y++) { L.r(P.hr, 9, y, 2, 1); L.r(P.hrD, 21, y, 2, 1); }
    L.rows(c, H - 1, [3, 5, 6, 7, 7, 7]); L.r(cL, 12, H, 1, 4); L.r(cL, 16, H - 1, 1, 5); L.r(cL, 20, H + 1, 1, 3); L.sym(cD, F + 1, 7); L.r(cL, 11, H, 1, 1);
    L.r('#c0392b', 15, H - 2, 2, 1); L.r('#e05a4a', 15, H - 2, 1, 1); }
  else if (h === 'futou') { const [c, cD, cL] = bstHat(P, '#2a2733');
    for (let y = F + 2; y < E; y++) { L.r(P.hr, 9, y, 2, 1); L.r(P.hrD, 21, y, 2, 1); }
    L.rows(c, H - 3, [3, 4, 4, 5, 6, 7, 7, 7, 7]); L.r(cL, 13, H - 3, 2, 1); L.r(cL, 10, H + 1, 3, 1); L.sym(cD, H + 1, 5); L.sym(cD, F + 1, 7);
    L.r(c, 0, F - 1, 9, 2); L.r(c, 23, F - 1, 9, 2); L.r(cL, 1, F - 1, 7, 1); L.r(cL, 24, F - 1, 7, 1); L.r(c, 0, F - 2, 1, 1); L.r(c, 31, F - 2, 1, 1); }
  else if (h === 'furcap') { const [c, cD, cL] = bstHat(P, '#6a4a32'), f = '#d8c8a8', fD = '#a8957a';
    L.rows(c, H - 1, [4, 6, 7, 7]); L.r(cL, 12, H - 1, 3, 1); L.r(cD, 19, H, 2, 3);
    L.rows(f, F - 1, [8, 8, 8]); for (let x = 8; x < 24; x++) { if ((x * 7) % 3 === 0) L.r(fD, x, F - 1 + (x % 3)); if (x % 2) L.r(f, x, F + 2); }
    for (let y = F + 2; y < E + 4; y++) { L.r(f, 7, y, 3, 1); L.r(f, 22, y, 3, 1); L.r(fD, y % 2 ? 7 : 8, y, 1, 1); L.r(fD, 24, y, 1, 1); } }
  else if (h === 'turban') { const [c, cD, cL] = bstHat(P, '#e8dcc0');
    L.rows(c, H - 2, [4, 6, 8, 8, 9, 9, 8, 8]); L.line(cD, 8, F + 1, 20, H - 1); L.line(cD, 11, F + 3, 23, H + 1); L.line(cD, 7, H + 2, 13, H - 2); L.r(cL, 10, H, 3, 1);
    L.r(BST_GOLD, 15, H + 1, 2, 2); L.r('#c83a5a', 15, H + 1, 1, 1);
    for (let y = F + 3; y < G.TY + 1; y++) { L.r(y % 3 ? c : cD, 6 + ((y >> 2) % 2), y, 2, 1); } }
  else if (h === 'nuo') { const w = '#c8402a', wD = '#8e2c22', y0 = F - 1;
    for (let y = y0; y <= G.CH + 1; y++) L.sym(y === G.CH + 1 ? wD : w, y, Math.min(8, (G.fw(y) || 3) + 1));
    L.r(wD, 22, y0, 2, G.CH - y0 + 2);
    L.line('#2a2233', 9, G.BY - 1, 13, G.BY - 3); L.line('#2a2233', 14, G.BY - 2, 13, G.BY - 3); L.line('#2a2233', 22, G.BY - 1, 18, G.BY - 3); L.line('#2a2233', 17, G.BY - 2, 18, G.BY - 3);
    for (const x of [10, 18]) { L.r('#f4f0e6', x, E - 1, 4, 3); L.r('#2a2233', x + 1, E, 2, 1); L.r(BST_GOLD, x, E - 1, 4, 1); }
    L.r(BST_GOLD, 14, E + 1, 4, 3); L.r('#a8842e', 14, E + 3, 4, 1);
    L.r('#2a2233', 11, G.MY, 10, 2); L.pts('#f4f0e6', [12, G.MY, 19, G.MY, 13, G.MY + 1, 18, G.MY + 1]); L.pts('#f4f0e6', [9, E + 3, 22, E + 3, 10, E + 4, 21, E + 4]);
    L.r('#f4f0e6', 15, y0, 2, 2); L.pts('#e8dcc0', [10, H - 1, 11, H - 2, 21, H - 1, 20, H - 2]); }
  else if (h === 'band') { bstCap(L, G, P, 'jag'); L.pts(P.hr, [12, H - 1, 15, H - 1, 19, H - 1]); const [c, cD] = bstHat(P, '#b3322c');
    L.sym(c, F + 1, 7); L.sym(cD, F + 2, 7); L.r(c, 23, F + 1, 2, 2); L.line(c, 24, F + 3, 26, F + 6); L.line(cD, 25, F + 3, 27, F + 5); }
  else if (h === 'wild') { bstCap(L, G, P, 'jag'); L.pts(P.hr, [10, H - 1, 13, H - 2, 14, H - 1, 18, H - 2, 21, H - 1, 22, H, 9, H + 1, 8, F]);
    for (const [x, n] of [[11, 4], [13, 3], [18, 4], [20, 3]]) L.r(P.hrD, x, F + 2, 1, n); for (let y = F + 3; y < G.TY; y++) { L.r(P.hr, 8, y, 2, 1); L.r(P.hrD, 22, y, 2, 1); } }
  else bstCap(L, G, P, 'jag');
}
// 臉前的東西：辮子、面紗、面罩、眼罩、圍巾、耳環、髮簪、鬢花、蒙口鼻
function bstFront(L, k, G, P) {
  const E = G.EY, H = G.HT, F = G.FT;
  if (k.head === 'braid') { for (let i = 0; i < 12; i++) { const y = E + 2 + i, x = 20 + Math.min(3, i >> 2); L.r(i % 2 ? P.hrD : P.hr, x, y, 3, 1); L.r(i % 2 ? P.hr : P.hrL, x + (i % 2 ? 2 : 0), y, 1, 1); } L.r(bstHex(k.hat, '#d8433b'), 23, E + 14, 3, 1); }
  if (k.head === 'veil') { const c = bstHex(k.hat, '#5a3a6a'), cD = shade(c, .72); for (let y = E + 2; y <= G.CH + 2; y++) L.sym(c, y, Math.min(7, (G.fw(y) || 3) + 1)); for (const x of [12, 15, 19]) L.r(cD, x, E + 3, 1, G.CH - E); L.pts(BST_GOLD, [10, E + 2, 13, E + 2, 16, E + 2, 19, E + 2, 21, E + 2]); }
  if (k.mask) { const c = '#8c2f32'; for (let y = E + 2; y <= G.CH + 1; y++) L.sym(y === E + 2 ? shade(c, 1.2) : c, y, Math.min(7, (G.fw(y) || 3) + 1)); L.r(shade(c, .7), 13, E + 4, 6, 1); }
  if (k.yimask) { const c = '#e8e2d0'; for (let y = E + 2; y <= G.MY + 2; y++) L.sym(c, y, Math.min(6, G.fw(y))); L.sym('#b8b0a0', E + 4, 4); L.sym('#b8b0a0', G.MY + 1, 3); L.r('#b8b0a0', 9, E + 2, 1, 1); L.r('#b8b0a0', 22, E + 2, 1, 1); }
  if (k.patch) { L.r(OUT, 18, E - 1, 4, 3); L.line(OUT, 10, G.BY - 1, 18, E - 1); L.r('#4a4458', 19, E, 1, 1); }
  if (k.scarf) { const c = '#d8433b'; L.sym(c, G.TY, 5); L.sym(shade(c, .76), G.TY + 1, 5); L.r(shade(c, .76), 19, G.TY + 2, 3, 5); L.r(c, 19, G.TY + 2, 1, 4); }
  if (k.earring) { const ex = G.fw(E); L.r(BST_GOLD, 15 - ex, E + 3, 1, 2); L.r(BST_GOLD, 16 + ex, E + 3, 1, 2); }
  if (k.hairpin && !/^(douli|helmet|futou|furcap|turban|nuo|hood|cap)$/.test(k.head)) { const c = bstHex(k.hairpin, BST_GOLD); L.line(shade(c, .8), 18, H + 2, 24, H - 1); L.r(c, 24, H - 2, 2, 2); }
  if (k.flower) { const c = bstHex(k.flower, '#e87aa0'), x = 8, y = F + 2; L.r(c, x, y, 3, 3); L.r(shade(c, .75), x + 2, y + 2, 1, 1); L.r('#f6dc6a', x + 1, y + 1, 1, 1); L.r('#5fa04a', x + 2, y + 3, 2, 1); }
  if (k.hand === 'pipe') { L.line('#5a3a22', 18, G.MY, 22, G.MY + 3); L.r('#3a2a20', 22, G.MY + 2, 2, 3); L.r('#d8433b', 22, G.MY + 2, 1, 1); }
}
// 狀態層：雪、灰、血、濕（髮色已在色盤暗一階）
function bstState(g, k, G) {
  const L = { r(c, x, y, w = 1, h = 1) { g.fillStyle = c; g.fillRect(x, y, w, h); } };
  if (k.snowy) { for (let x = 4; x < 28; x += 2) L.r('#f4f8fc', x + ((x >> 1) % 2), G.TY + 1 + ((x * 3) % 2), 2, 1); L.r('#f4f8fc', 12, G.HT - (k.head === 'douli' ? 5 : 0), 4, 1); L.r('#dce8f0', 17, G.HT - (k.head === 'douli' ? 4 : -1), 3, 1); }
  if (k.blood) { L.r('#7a1a1a', 9, G.TY + 5, 4, 3); L.r('#a02a22', 10, G.TY + 5, 2, 1); L.r('#7a1a1a', 12, G.TY + 8, 2, 1); }
  if (k.wet) { L.r(BST_TEAR, 7, G.FT + 4, 1, 2); L.r(BST_TEAR, 24, G.FT + 8, 1, 2); L.r(BST_TEAR, 21, G.TY + 3, 1, 1); }
}

/* ---------- 對外 ---------- */
function bstNorm(look) {   // 陣列欄位（範本）取第一個；不改傳進來的 look
  const k = {}; for (const key in look) k[key] = Array.isArray(look[key]) ? look[key][0] : look[key];
  return k;
}
function bustCanvas(look, mood) {
  mood = BST_MOODS.includes(mood) ? mood : 'calm';
  const key = mood + JSON.stringify(look); if (BST_C.has(key)) return BST_C.get(key);
  const k = bstNorm(look || {});
  let c;
  if (!bstHuman(k)) c = bstLegacy(look);
  else {
    const G = bstGeo(k), P = bstPal(k, mood); let g; [c, g] = mkc(32, 32);
    let L = bstLayer(); bstBack(L, k, G, P); bstFlat(g, L);
    L = bstLayer(); bstHairBack(L, k, G, P); bstFlat(g, L);
    L = bstLayer(); bstBody(L, k, G, P); bstFlat(g, L);
    L = bstLayer(); bstHand(L, k, G, P); bstFlat(g, L);
    L = bstLayer(); bstFace(L, k, G, P, mood);
    if (k.head !== 'nuo') { bstBeard(L, k, G, P); bstFeatures(L, k, G, P, mood); }
    bstHead(L, k, G, P); bstFront(L, k, G, P); bstFlat(g, L);
    bstState(g, k, G);
  }
  if (BST_C.size > 600) BST_C.clear();
  BST_C.set(key, c); return c;
}
function bustURL(look, mood, sc = 2) {
  const key = sc + (mood || 'calm') + JSON.stringify(look); if (BST_U.has(key)) return BST_U.get(key);
  const [c, g] = mkc(32 * sc, 32 * sc); g.imageSmoothingEnabled = false; g.drawImage(bustCanvas(look, mood), 0, 0, 32 * sc, 32 * sc);
  if (BST_U.size > 400) BST_U.clear();
  const u = c.toDataURL(); BST_U.set(key, u); return u;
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
