'use strict';
/* V2-4D 元素來源的畫：四張符、油罐、冰魄的物品圖示（16×16，直接放進 ICON16）；怪的提示框上「怕／不吃」兩個小記號；
 * 瘴澤的沼氣（會動的淡綠氣泡，物件 O.EX_GAS）；丟出去的東西飛過去、落點那一格閃一下；炎州地火口被壓熄時的悶煙。只畫，規則在 elem_src.js。 */
Object.assign(O, { EX_GAS: 8080 });
ODEF[O.EX_GAS] = { n: '沼氣', b: false, s: false, l: 0, t: '泥裡一串一串往上冒的泡，聞著一股臭蛋味。碰到火會炸開。', mini: '#9ac86a' };

/* ---------- 物品圖示（16×16；o 描邊） ---------- */
const EX_ICP = { o: '#1a1410', y: '#e8d48a', Y: '#c8a850', r: '#c8402c', R: '#ff8a3a', f: '#ffd84a', b: '#5aa8f0', B: '#d8f0ff', c: '#bfe6ff', C: '#7fbcd8', t: '#ffe23a', k: '#4a3a2a', K: '#7a5a3a', g: '#b89a5a', w: '#f4f0e6', s: '#8a6a4a' };
const EX_FU_BODY = ['....oooooooo....', '....oyyyyyyo....', '....oyYYYYyo....'];
const EX_FU_TAIL = ['....oyYYYYyo....', '....oyyyyyyo....', '....oyyrryyo....', '....oyyyyyyo....', '....oooooooo....', '................'];
// 一張黃符，中間畫那個元素的記號（六列）
const exFu = (mid) => EX_FU_BODY.concat(mid.map(r => '....oy' + r + 'yo....'), EX_FU_TAIL, ['................']);
const EX_ICONS = {
  ex_fu_fire: exFu(['..r.','.rr.', '.rRr', 'rRfR', 'rffr', '.rr.']),
  ex_fu_ice: exFu(['.c..', 'cCCc', '.CC.', 'cCCc', '.c..', '....']),
  ex_fu_water: exFu(['.b..', '.bb.', 'bBbb', 'bbbb', '.bb.', '....']),
  ex_fu_thunder: exFu(['..t.', '.tt.', 'tttt', '.tt.', '.t..', '....']),
  ex_oil: ['................', '......oooo......', '.....ossso......', '......oKKo......', '....oooooooo....', '...okkkkkkkko...', '..okkKKkkkkkko..', '..okKggKkkkkko..',
    '..okkKKkkkkkko..', '..okkkkkkkkkko..', '..okkkkkkkkkko..', '...okkkkkkkko...', '....oooooooo....', '................', '................', '................'],
  ex_po: ['................', '.......oo.......', '......oBco......', '.....oBccCo.....', '....oBcccCCo....', '...oBccwcCCCo...', '...oBcwwcCCCo...', '..oBcccwcCCCCo..',
    '...occcccCCCo...', '...oCccccCCCo...', '....oCcccCCo....', '.....oCCCCo.....', '......oCCo......', '.......oo.......', '................', '................']
};
for (const id in EX_ICONS) { const [c, g] = mkc(16, 16); PX(g, EX_ICONS[id].map(r => r.padEnd(16, '.').slice(0, 16)), EX_ICP, 0, 0); ICON16.set(id, c); }

/* ---------- 提示框的小記號：怕（紅色裂開的盾）、不吃（灰盾） ---------- */
const EX_MARK_ROWS = {
  weak: [['.######.', '#aa#aaa#', '#aa#aaa#', '#aaa#aa#', '#aa#aaa#', '.#aa#a#.', '..#a##..', '...##...'], { '#': '#ff7a6b', a: '#5a1a14' }],
  imm: [['.######.', '#aaaaaa#', '#abbbba#', '#abbbba#', '#aabbaa#', '.#abba#.', '..#aa#..', '...##...'], { '#': '#cfd8dc', a: '#4a5258', b: '#8a949a' }]
};
const EX_MARK_URL = {};
function exMarkURL(k) {
  if (EX_MARK_URL[k]) return EX_MARK_URL[k];
  const [rows, pal] = EX_MARK_ROWS[k], [c, g] = mkc(16, 16);
  rows.forEach((r, j) => { for (let i = 0; i < 8; i++) if (r[i] !== '.') R(g, pal[r[i]], i * 2, j * 2, 2, 2); });
  return (EX_MARK_URL[k] = c.toDataURL());
}
const EX_ELICO = { fire: 'fire', ice: 'chill', water: 'wet', thunder: 'shock' };   // 元素 → 4A 的狀態小圖

/* ---------- 沼氣：泥泡鼓起、破掉，上頭一縷縷淡綠的氣（四格動畫） ---------- */
defObj(O.EX_GAS, 16, 16, 1, 4, (g, v, f) => {
  const mud = ['..aaaaaaa...', '.abbbbbbbba.', 'abbcbbbbbbba', 'abbbbbbcbbba', '.abbbbbbbba.', '...aaaaaa...'];
  PX(g, mud, { a: '#3a4424', b: '#4e5a2c', c: '#6a7838' }, 2, 10);
  for (const [x, y, p] of [[4, 11, 0], [10, 12, 2], [7, 14, 1]]) {   // 三個泡輪流：小、鼓、大、破
    const q = (f + p) % 4;
    if (q === 0) { R(g, '#8a9c48', x, y, 2, 1); R(g, '#c8dc80', x, y, 1, 1); }
    else if (q < 3) { const r = q + 1; R(g, '#2c361c', x - 1, y - r + 1, r + 2, r); R(g, '#8fa64a', x, y - r, r, r); R(g, '#c0d878', x, y - r, r - 1 || 1, 1); R(g, '#f4ffd0', x, y - r, 1, 1); }
    else { R(g, '#d8ec9a', x - 1, y - 2, 1, 1); R(g, '#d8ec9a', x + 2, y - 3, 1, 1); R(g, '#2c361c', x, y, 2, 1); }
  }
  for (let i = 0; i < 2; i++) for (let r = 0; r < 5; r++) { const y = 8 - r - ((f + i * 2) % 4); if (y < 0) continue; R(g, r & 1 ? '#a8c468' : '#c8e08c', 5 + i * 5 + Math.round(Math.sin(r * 1.1 + f * 1.57 + i * 2)), y, 1, 1); }
});

/* ---------- 一下子的特效：飛過去的東西、落地、沼氣炸開 ---------- */
// f：{ x0, y0, x, y, k, c 顏色, it 丟的是什麼（art_fx2.js 記的物品代號，火矢是 'arrow'）, t0 }；t 0–1。fly 的前四成是飛，後六成是落地
const CD_EL = { '#ff8a3a': 'fire', '#bfe6ff': 'ice', '#7ab8f0': 'water', '#ffe23a': 'thunder', '#c8a870': 'oil' };   // EX_COL 的顏色 → 元素
const CD_RUNE = { fire: ['#ffe27a', '#ff7a2e'], ice: ['#ffffff', '#7cc8f0'], water: ['#d8f0ff', '#4a9ae8'], thunder: ['#fffbd0', '#f0c020'], oil: ['#e8c878', '#8a6a3a'] };
const CD_JAR = ['..ooo..', '.ossso.', '..oko..', '.okkko.', 'okgKkko', 'okKkkko', '.okkko.', '..ooo..'];
const CD_SOUL = ['...o...', '..oBo..', '.oBwco.', 'oBwccCo', 'oBccCCo', '.ocCCo.', '..oCo..', '...o...'];
const CD_JP = { o: OUT, k: '#6a4a2e', K: '#96703f', g: '#e8c070', s: '#c0a070', B: '#e8faff', w: '#ffffff', c: '#a0dcf8', C: '#4f9ccc' };
function exDrawFx(g, f, t) {
  const sx = f.x * 16 - camx, sy = f.y * 16 - camy;
  if (f.k === 'boom') return cdBoom(g, sx + 8, sy + 8, t);
  const el = CD_EL[f.c] || 'thunder', it = f.it || '';
  if (t < .4 && f.x0 !== undefined) return cdFly(g, f, el, it, t / .4);
  cdLand(g, f, sx + 8, sy + 9, el, it, (t - .4) / .6);
}
function cdFly(g, f, el, it, p) {
  const X0 = f.x0 * 16 - camx + 8, Y0 = f.y0 * 16 - camy + 5, X1 = f.x * 16 - camx + 8, Y1 = f.y * 16 - camy + 7, dx = X1 - X0, dy = Y1 - Y0, L = Math.hypot(dx, dy) || 1;
  const arc = it === 'ex_oil' ? 20 : it === 'waterskin' ? 11 : it === 'arrow' ? 2 : 7, at = (q) => [X0 + dx * q, Y0 + dy * q - Math.sin(q * Math.PI) * arc], [x, y] = at(p).map(Math.round), [hi, lo] = CD_RUNE[el];
  R(g, 'rgba(20,16,30,.28)', Math.round(X0 + dx * p) - 2, Math.round(Y0 + dy * p) + 7, 5, 2);
  if (it === 'waterskin') {   // 潑出去的一道水弧：前頭粗、後頭散成水珠
    for (let i = 0; i < 16; i++) { const q = p - i * .035; if (q < 0) break; const [a, b] = at(q).map(Math.round), w = i < 4 ? 4 : i < 9 ? 3 : 2; if (i > 9 && i & 1) continue; R(g, '#3f8cd8', a - 1, b - 1, w, w); R(g, i < 9 ? '#a8dcfa' : '#6fb8f0', a - 1, b - 1, w - 1, w - 1); if (i % 3 === 0) R(g, '#ffffff', a - 1, b - 1, 1, 1); } return;
  }
  if (it === 'arrow') {   // 火矢：箭頭包著火，後面拖一條
    const ux = dx / L, uy = dy / L;
    for (let i = 13; i > 0; i--) { const j = Math.sin(i * 1.7 + p * 30) * (i / 6), w = i < 4 ? 3 : i < 8 ? 2 : 1; R(g, i < 4 ? '#ffde5c' : i < 8 ? '#ff962e' : '#d8461c', Math.round(x - ux * i * 1.5 - uy * j) - (w >> 1), Math.round(y - uy * i * 1.5 + ux * j) - (w >> 1), w, w); }
    for (let i = 0; i < 9; i++) R(g, i < 2 ? '#fff8d4' : i > 6 ? '#f4f0e6' : '#5a3a24', Math.round(x + ux * (3 - i)), Math.round(y + uy * (3 - i)), 1, 1);
    R(g, '#fff8d4', x - 1, y - 1, 3, 3); return;
  }
  for (let i = 1; i < 6; i++) { const q = p - i * .075; if (q < 0) break; const [a, b] = at(q).map(Math.round); if (it === 'ex_oil') { if (i < 4) R(g, '#4a3a2a', a + (i & 1), b + 2, 1, 1); } else { R(g, i < 3 ? hi : lo, a, b, i < 3 ? 2 : 1, i < 3 ? 2 : 1); } }   // 尾巴
  const r = ((p * 8) | 0) % 4;
  if (it === 'ex_oil' || it === 'ex_po') {
    const im = cdSpr('fj' + it, 7, 8, (h) => PX(h, it === 'ex_oil' ? CD_JAR : CD_SOUL, CD_JP, 0, 0));
    g.save(); g.translate(x, y); g.rotate(r * Math.PI / 2); g.drawImage(im, -4, -4); g.restore();
    if (it === 'ex_po') for (let i = 0; i < 4; i++) { const a = i * 1.57 + p * 9; R(g, i & 1 ? '#ffffff' : '#a8e0f8', Math.round(x + Math.cos(a) * 7), Math.round(y + Math.sin(a) * 6), 1, 1); }
    return;
  }
  // 符：正、斜、側、斜轉著飛，外面一圈亮
  g.drawImage(cdSpr('fu' + el + r, 13, 13, (h) => {
    const w = [7, 5, 2, 5][r], x0 = 6 - (w >> 1); R(h, lo, x0 - 1, 1, w + 2, 11); R(h, hi, x0 - 1, 0, w + 2, 1); R(h, hi, x0 - 1, 12, w + 2, 1);
    R(h, '#e8d48a', x0, 2, w, 9); R(h, '#fff4c0', x0, 2, 1, 9); if (w > 2) { R(h, '#b89a48', x0 + w - 1, 2, 1, 9); R(h, '#c8402c', 6, 4, 1, 5); R(h, '#c8402c', 5, 5, w > 5 ? 3 : 2, 1); R(h, '#c8402c', 5, 8, w > 5 ? 3 : 2, 1); }
  }), x - 6, y - 6);
}
// 落地：符散成一圈符文、罐子碎、冰魄炸成冰晶、火矢釘下去；雷直接從天上劈下來
function cdLand(g, f, cx, cy, el, it, t) {
  const [hi, lo] = CD_RUNE[el], i = (t * 6) | 0;
  if (el === 'thunder') { cdBolt(g, cx, cy + 2, cy - 90, t * .8, (f.t0 | 0) % 991, 0); if (elWater(K(f.x, f.y))) for (let j = 0; j < 3; j++) { const u = t * 1.3 - j * .2; if (u > 0 && u < 1) cdRing(g, cx, cy + 2, 4 + u * 44, 2 + u * 24, u < .5 ? '#f4fbff' : '#8fb8ff', u * .8, j + 3); } }
  if (it === 'ex_oil') {   // 陶片四濺、油往外灑
    for (let j = 0; j < 12; j++) { const a = j / 12 * 6.28 + .3, v = 9 + h2(j, 1, 4501) * 9, x = Math.round(cx + Math.cos(a) * v * t), y = Math.round(cy + Math.sin(a) * v * .55 * t - Math.sin(Math.min(1, t * 1.3) * Math.PI) * (5 + h2(j, 2, 4501) * 6)); if (t > .85) continue; if (j & 1) { R(g, OUT, x, y, 3, 3); R(g, j & 2 ? '#96703f' : '#c0a070', x, y, 2, 2); } else { R(g, '#221e2a', x, y, 2, 2); R(g, '#d0a850', x, y, 1, 1); } }
    if (t < .7) cdRing(g, cx, cy + 1, 4 + t * 20, 2 + t * 11, '#2e2838', t, 4); return;
  }
  if (it === 'ex_po') {   // 冷光一閃、冰晶四散到旁邊一格
    if (t < .2) { R(g, '#ffffff', cx - 5, cy - 2, 11, 5); R(g, '#ffffff', cx - 2, cy - 6, 5, 13); }
    for (let j = 0; j < 14; j++) { const a = j / 14 * 6.28, v = (15 + (j % 3) * 5) * Math.pow(t, .6), x = Math.round(cx + Math.cos(a) * v), y = Math.round(cy + Math.sin(a) * v * .65), L = t < .7 ? 3 : 1; if (t > .9) continue; for (let q = 0; q < L; q++) { const X = x + Math.round(Math.cos(a) * q), Y = y + Math.round(Math.sin(a) * q * .65); R(g, '#5fb0dc', X, Y + 1, 2, 1); R(g, q === L - 1 ? '#ffffff' : '#c0e8fa', X, Y, 1, 1); } }
    cdRing(g, cx, cy, 3 + t * 22, 2 + t * 14, '#d8f4ff', t, 6); return;
  }
  if (it === 'waterskin') { if (i < 6) g.drawImage(cdSpr('xw' + i, 36, 32, (h) => cdSplash(h, i)), cx - 18, cy - 19); return; }
  if (it === 'arrow') {
    if (t < .8) { const s = Math.sign(f.x - f.x0) || 1; for (let j = 0; j < 6; j++) R(g, j > 3 ? '#f4f0e6' : '#5a3a24', cx - s * j, cy - j, 1, 1); }
    for (let j = 0; j < 9; j++) { const a = -Math.PI * (j + .5) / 9, v = 13 * t + 2; R(g, t < .4 ? '#ffe27a' : '#ff7a2e', Math.round(cx + Math.cos(a) * v), Math.round(cy + Math.sin(a) * v + t * t * 10), 1, 1); } return;
  }
  // 符紙燒成光：一圈小符文往外推、轉半圈、散掉
  const r = 5 + t * 9; if (t > .9) return;
  if (t < .15) R(g, '#ffffff', cx - 3, cy - 3, 7, 6);
  if (t < .65) cdRing(g, cx, cy, r, r * .6, lo, t * .9, 8);
  for (let j = 0; j < 8; j++) { const a = j / 8 * 6.28 + t * 2, x = Math.round(cx + Math.cos(a) * (r + 3)), y = Math.round(cy + Math.sin(a) * (r + 3) * .6) - Math.round(t * 3); if (t > .55 && j & 1) continue; if (j & 1) { R(g, hi, x - 1, y, 3, 1); R(g, hi, x, y - 1, 1, 3); } else { R(g, hi, x - 1, y - 1, 1, 3); R(g, hi, x + 1, y - 1, 1, 3); R(g, lo, x, y, 1, 1); } }
}
// 炸開（半徑兩格）：白光 → 橘火球 → 火裡翻黑煙 → 煙圈帶餘火 → 散。前 0.6 秒演完
function cdBoom(g, cx, cy, t) {
  const i = (t / .7 * 6) | 0; if (i > 5) return;
  if (i < 5) cdRing(g, cx, cy + 6, 14 + i * 7, 8 + i * 4, i < 2 ? '#fff4c0' : i < 3 ? '#ffae48' : '#8a6a58', i * .16, 11);   // 貼地的氣浪：推到兩格外
  g.drawImage(cdSpr('bm' + i, 96, 88, (h) => {
    const ring = (n, R0, r, s, up) => Array.from({ length: n }, (_, j) => { const a = j / n * 6.28 + s; return [48 + Math.cos(a) * R0, 48 - (up || 0) + Math.sin(a) * R0 * .72, r * (.8 + h2(j, s * 10, 4511) * .45)]; });
    const F = ['#c83a1c', '#f0701e', '#ffa830', '#ffdc5c', '#fff8d4'], K0 = ['#3a323a', '#4c434a', '#62575c', '#7c7072'], K1 = ['#5e555a', '#74696c', '#8c8282', '#a69c98'];
    if (i === 0) { cdBlobs(h, 96, 88, ring(7, 10, 9, .3).concat([[48, 48, 16]]), ['#ffd850', '#fff0a0', '#ffffff', '#ffffff'], 91, 3); for (let j = 0; j < 10; j++) { const a = j / 10 * 6.28 + .2; for (let q = 18; q < 27 + (j % 3) * 4; q++) R(h, q < 24 ? '#ffffff' : '#ffe27a', Math.round(48 + Math.cos(a) * q), Math.round(48 + Math.sin(a) * q * .75), q < 23 ? 2 : 1, 1); } }
    if (i === 1) { cdBlobs(h, 96, 88, ring(9, 18, 11, .5).concat([[48, 46, 20]]), F, 92, 5); cdBlobs(h, 96, 88, [[46, 45, 11], [54, 48, 8]], ['#ffe880', '#ffffff'], 93, 4); }
    if (i === 2) { cdBlobs(h, 96, 88, ring(9, 26, 11, .2, 3), K0, 94, 5); cdBlobs(h, 96, 88, ring(8, 20, 10, .9, 1).concat([[48, 46, 16]]), F.slice(0, 4), 95, 6); }
    if (i === 3) { cdBlobs(h, 96, 88, ring(11, 26, 13, .6, 8), K0, 96, 4); cdBlobs(h, 96, 88, ring(6, 17, 7, .1, 4), F.slice(0, 3), 97, 7); }
    if (i === 4) { cdBlobs(h, 96, 88, ring(11, 28, 10, .8, 14), K1, 98, 4); for (let j = 0; j < 12; j++) R(h, j & 1 ? '#ff8a2e' : '#c8401c', 20 + ((h2(j, 1, 4512) * 56) | 0), 22 + ((h2(j, 2, 4512) * 44) | 0), 2, 1); }
    if (i === 5) cdBlobs(h, 96, 88, ring(9, 32, 6, 1.1, 20), K1.slice(1), 99, 6);
  }), Math.round(cx) - 48, Math.round(cy) - 48);
  for (let j = 0; j < 14 && i < 5; j++) { const a = j / 14 * 6.28 + .3, v = 12 + t * (46 + h2(j, 1, 4513) * 26); R(g, i < 2 ? '#ffe27a' : '#ff7a2e', Math.round(cx + Math.cos(a) * v), Math.round(cy + Math.sin(a) * v * .72 - Math.sin(Math.min(1, t * 1.6) * Math.PI) * 9), i < 3 ? 2 : 1, i < 3 ? 2 : 1); }   // 飛出去的火星
}
// 壓熄的地火口：一片暗紅的炭、上頭一縷白煙（快燒回來時炭會一閃一閃）
function exDrawVentOff(g, sx, sy, k, now, soon) {
  elDrawAsh(g, sx, sy, k, now);
  if (soon && ((now / 220) | 0) % 2) { R(g, '#ff7a2e', sx + 5, sy + 9, 3, 1); R(g, '#c8401c', sx + 7, sy + 11, 4, 1); R(g, '#ffde5c', sx + 9, sy + 8, 1, 1); }
  const i = ((now / 260 + k * 3) | 0) % 6; g.drawImage(cdSpr('vs' + i, 12, 20, (h) => cdBlobs(h, 12, 20, [[6 + Math.sin(i) * 1.4, 16 - i * 2.2, [1.6, 2.4, 3, 2.8, 2.2, 1.4][i]]], ['#93a9ba', '#c4d4de', '#eef4f7'], 85 + i, 1.4)), sx + 2, sy - 10);
}
// 單狐冰湖登記成天生的冰（elem_src.js），湖面本來就畫成冰：不再疊一層 4A 的冰面
{ const D0 = elDrawIce; elDrawIce = function (g, sx, sy, k) { if (CUR_MAP === 'danhu' && !EL_AT.has(k) && EL_NAT.has(k)) return; return D0.apply(this, arguments); }; }
