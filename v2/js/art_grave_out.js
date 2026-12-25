'use strict';
/* V2-9U 的畫：外區四處墓的外觀（冰葬崖、懸棺壁、銅槨、潮間石墓）、刻字的碑、四種墓磚（包 dunGround、drawDunWall：只在 yug 開頭的圖換色）、
 * 封門四種、絞盤、瘴口、陪葬、擺設、機關、守墓俑四種與守墓的四位、三十二件陪葬品的圖示。
 * 物件 9820–9831（V2-9U 分到 9820–9869）。外框由 ccL 沿剪影描，光從左上；規則在 grave_out.js。 */
Object.assign(O, { YUG_BEI: 9820, YUG_DONG: 9821, YUG_NAN: 9822, YUG_HAI: 9823, YUG_STELE: 9824, YUG_GATE: 9826, YUG_WINCH: 9827, YUG_VENT: 9828, YUG_SLOT: 9829, YUG_TRAP: 9830, YUG_ORN: 9831 });
(function () {
  const d = (id, n, mini, l, t) => { ODEF[id] = { n, b: true, s: false, l: l || 0, t: t || '', mini }; };
  d(O.YUG_BEI, '冰葬崖', '#9ccbe0', 1.6); d(O.YUG_DONG, '懸棺壁', '#7a8a78'); d(O.YUG_NAN, '銅槨', '#c07c44'); d(O.YUG_HAI, '潮間石墓', '#8a9a94'); d(O.YUG_STELE, '刻字的碑', '#b4ad9c');
  d(O.YUG_GATE, '封住的門', '#e8bc4c'); d(O.YUG_WINCH, '絞盤', '#b5804f'); d(O.YUG_VENT, '瘴口', '#a8c040'); d(O.YUG_SLOT, '陪葬', '#c8a050'); d(O.YUG_TRAP, '機關', '#c84a3a'); d(O.YUG_ORN, '擺設', '#6a7484');
})();
const yugSite = () => (typeof CUR_MAP === 'string' && CUR_MAP.startsWith('yug') ? CUR_MAP.slice(3, -1) : '');
const YUG_I = { bei: 0, dong: 1, nan: 2, hai: 3 };

/* ---------- 四種墓室的地與牆：f 地磚、m 縫、p 墓道、w 牆面、t 牆頭 ---------- */
const YUG_PAL = {
  bei: { f: ['#86b4cc', '#94c2d8', '#a4d0e2', '#7aa6c0'], m: '#5c86a4', p: ['#6a8ea8', '#7498b0', '#5e829c'], w: ['#a8d4e6', '#bce2f0'], wm: '#6a9ab8', t: ['#22405a', '#c8eaf6'] },
  dong: { f: ['#8a6c4a', '#967654', '#a2825e', '#7e6242'], m: '#54402c', p: ['#5e5a48', '#686450', '#545040'], w: ['#6e7c68', '#7e8c76'], wm: '#465244', t: ['#262e26', '#93a184'] },
  nan: { f: ['#94523c', '#a05c42', '#ac684a', '#884a36'], m: '#542a22', p: ['#6e4234', '#784a3a', '#643a2e'], w: ['#b87844', '#cc8c52'], wm: '#6e3e26', t: ['#341a18', '#e0a868'] },
  hai: { f: ['#5c7e82', '#688a8c', '#749698', '#527278'], m: '#34505a', p: ['#8a8468', '#948e70', '#7e785e'], w: ['#86968e', '#96a69c'], wm: '#4e605e', t: ['#1c2c34', '#b4c4b4'] }
};
{ const D0 = dunGround; dunGround = function (g, t, px, py, tx, ty, nb) {
  const p = YUG_PAL[yugSite()]; if (!p || t === G.DROCK) return D0(g, t, px, py, tx, ty, nb);
  if (t === G.ASH) { for (let y = 0; y < 16; y += 2) for (let x = 0; x < 16; x += 2) R(g, p.p[(vnoise((px + x) / 9, (py + y) / 9, 9802) * 3) | 0], px + x, py + y, 2, 2); if (h2(tx, ty, 9803) < .25) { const x = px + 3 + (h2(tx, ty, 9804) * 9 | 0), y = py + 4 + (h2(tx, ty, 9805) * 8 | 0); R(g, p.m, x, y + 1, 3, 1); R(g, p.f[2], x, y, 3, 1); } return; }
  // 墓室：兩列大石板錯縫，每塊左上亮、右下暗
  R(g, p.m, px, py, 16, 16);
  for (let r = 0; r < 2; r++) for (let q = -1; q < 2; q++) { const x0 = q * 16 + ((ty * 2 + r) % 2 ? 8 : 0), a = Math.max(0, x0), b = Math.min(16, x0 + 15); if (b <= a) continue;
    const c = p.f[(h2(tx + q + (x0 < 0 ? 0 : 0), ty * 2 + r, 9806) * 4) | 0]; R(g, c, px + a, py + r * 8, b - a, 7); R(g, shade(c, 1.1), px + a, py + r * 8, b - a, 1); R(g, shade(c, .86), px + a, py + r * 8 + 6, b - a, 1); }
}; }
// 滑冰地：亮、斜的反光線（代號在 G.MUD 之後，drawGround 不畫，掛在圖的 ground）
function yugIceGround(g) {
  for (let k = 0; k < MW * MH; k++) { if (GR[k] !== G.BSX_SLICK) continue; const tx = k % MW, ty = (k / MW) | 0, px = tx * 16, py = ty * 16;
    for (let j = 0; j < 16; j += 2) for (let i = 0; i < 16; i += 2) R(g, BSXG.slick[(vnoise((px + i) / 8, (py + j) / 8, 9801) * 4) | 0], px + i, py + j, 2, 2);
    for (let i = 0; i < 16; i++) R(g, 'rgba(255,255,255,.75)', px + i, py + (i + tx * 5 + ty * 3) % 16, 1, 1); }
}
{ const D0 = drawDunWall; drawDunWall = function (g, sx, sy, tx, ty, k) {
  const s = yugSite(), p = YUG_PAL[s]; if (!p) return D0(g, sx, sy, tx, ty, k);
  const floor = (kk) => kk >= 0 && kk < MW * MH && OB[kk] !== O.DWALL && GR[kk] !== G.DROCK;
  if (![-MW - 1, -MW, -MW + 1, -1, 1, MW - 1, MW, MW + 1].some(d => floor(k + d))) return;
  const south = ty < MH - 1 && !floor(k + MW), h = south ? 24 : 8;
  R(g, p.t[0], sx, sy - 8, 16, h); if (floor(k - MW)) R(g, p.t[1], sx, sy - 8, 16, 2); if (floor(k - 1)) R(g, p.t[1], sx, sy - 8, 2, h); if (floor(k + 1)) R(g, shade(p.t[0], .7), sx + 14, sy - 8, 2, h);
  if (south) return;
  R(g, p.wm, sx, sy, 16, 16);
  if (s === 'dong') for (let i = 0; i < 16; i += 4) { R(g, p.w[(h2(tx * 4 + i, ty, 9807) * 2) | 0], sx + i, sy, 3, 15); R(g, shade(p.w[1], 1.12), sx + i, sy, 1, 13); }   // 岩壁的直紋
  else for (let r = 0; r < 2; r++) for (let q = -1; q < 2; q++) { const x0 = q * 12 + (r ? 5 : 0) + (tx % 3) * 4 - 4, a = Math.max(0, x0), b = Math.min(16, x0 + 11); if (b <= a) continue; R(g, p.w[(h2(tx * 2 + q, ty * 2 + r, 9808) * 2) | 0], sx + a, sy + r * 8, b - a, 7); R(g, shade(p.w[1], 1.1), sx + a, sy + r * 8, b - a, 1); }
  R(g, 'rgba(30,20,50,.3)', sx, sy, 16, 2); R(g, 'rgba(20,14,30,.35)', sx, sy + 15, 16, 1);
  const n = h2(tx, ty, 9809);
  if (s === 'bei' && n > .5) ccIce(g, sx + 2 + (n * 40 | 0) % 7, sy, 6, tx);
  if (s === 'dong' && n > .6) { R(g, '#5f8a4a', sx + 4, sy + 1, 5, 2); R(g, '#7caa5a', sx + 5, sy + 3, 2, 4 + (n * 30 | 0) % 4); }
  if (s === 'nan') { R(g, '#f0c080', sx + 3, sy + 3, 2, 2); R(g, '#6e3e26', sx + 4, sy + 4, 1, 1); R(g, '#f0c080', sx + 11, sy + 11, 2, 2); R(g, '#6e3e26', sx + 12, sy + 12, 1, 1); if (n > .8) R(g, '#5aac8a', sx + 6, sy + 9, 3, 4); }
  if (s === 'hai' && n > .55) { R(g, '#3f8a80', sx + 9, sy + 6, 2, 8); R(g, '#5aac7a', sx + 10, sy + 4, 1, 6); R(g, '#f0ece0', sx + 3, sy + 11, 2, 2); R(g, '#a8a498', sx + 4, sy + 12, 1, 1); }
}; }

/* ---------- 物件 ---------- */
const YUGT = { ro: ramp('#7c8a7c'), rock: ramp('#8b86a0'), red: ramp('#a8543c'), sea: ramp('#8a9c98'), cor: ramp('#e87a78'), pat: ramp('#5aac8a') };
function yugBuildArt() {
  // 冰葬崖：一整片藍白的冰崖，中間一道拱門；0 冰封著、1 化開了
  defObj(O.YUG_BEI, 48, 60, 2, 1, (g, v) => {
    ccSh(g, 1, 56, 46); const I = CCT.ic;
    ccL(g, (q) => { ddBall(q, 10, 34, 10, 24, I); ddBall(q, 38, 32, 10, 27, I); ddBall(q, 24, 22, 15, 20, I); R(q, I[2], 4, 34, 40, 23); R(q, I[3], 4, 34, 2, 23); R(q, I[1], 41, 34, 3, 23); R(q, I[1], 4, 56, 40, 1); });
    for (const [x, y, h] of [[9, 20, 16], [14, 12, 9], [36, 12, 15], [31, 8, 8], [41, 30, 12]]) { R(g, I[4], x, y, 2, h); R(g, '#ffffff', x, y, 1, h >> 1); }
    ccDrift(g, 13, 4, 21, 1); ccDrift(g, 4, 13, 8, 2); ccDrift(g, 33, 8, 11, 3);
    ccL(g, (q) => { ccArch(q, 14, 28, 20, 29, CCT.ws[1]); ccArch(q, 14, 28, 19, 28, CCT.ws[3]); });
    ccArch(g, 17, 31, 14, 26, OUT);
    if (!v) { ccArch(g, 18, 32, 12, 25, I[3]); R(g, I[4], 20, 36, 2, 14); R(g, '#ffffff', 20, 36, 1, 8); R(g, I[4], 26, 42, 1, 11); R(g, I[2], 27, 36, 2, 18); R(g, I[1], 23, 38, 1, 5); R(g, I[1], 24, 43, 1, 4); }
    else { ccArch(g, 18, 32, 12, 25, '#24304a'); for (let i = 0; i < 3; i++) R(g, ['#33486a', '#4a6a90', '#6a94b8'][i], 18, 48 + i * 3, 12, 3); R(g, 'rgba(200,236,250,.8)', 17, 56, 14, 2); }
    ccIce(g, 17, 32, 13, 5);
    for (const x of [8, 37]) { ccL(g, (q) => ddPot(q, x + 1, 50, [4, 6, 6, 6, 4], CCT.ic)); R(g, '#ffd070', x, 52, 2, 2); R(g, '#fff0b4', x, 52, 1, 1); }
    ccDrift(g, 2, 57, 12, 7); ccDrift(g, 33, 57, 13, 8);
  });
  // 懸棺壁：岩壁上三具船形的木棺架在木樁上，一條繩梯垂到地；0
  defObj(O.YUG_DONG, 48, 66, 1, 1, (g) => {
    ccSh(g, 1, 62, 46); const T = YUGT.ro, W = DDT.wh;
    ccL(g, (q) => { ddBall(q, 13, 26, 13, 24, T); ddBall(q, 34, 22, 14, 21, T); R(q, T[2], 1, 26, 46, 37); R(q, T[3], 1, 26, 3, 37); R(q, T[1], 43, 24, 4, 39); R(q, T[1], 1, 61, 46, 2); });
    for (const [x, y, h] of [[8, 16, 18], [22, 30, 12], [40, 14, 20], [30, 8, 9], [6, 44, 12], [36, 48, 11]]) { R(g, T[1], x, y, 2, h); R(g, T[3], x - 1, y, 1, h); }
    ccL(g, (q) => { ddBall(q, 12, 4, 7, 4, CCT.gr); ddBall(q, 34, 3, 9, 4, CCT.gr); ddBall(q, 23, 9, 4, 3, CCT.gr); });
    const boat = (x, y) => { for (const a of [3, 13]) ccL(g, (q) => ccBox(q, x + a, y + 6, 2, 5, CCT.dk)); ccL(g, (q) => { R(q, W[4], x + 2, y, 14, 1); R(q, W[3], x + 1, y + 1, 16, 2); R(q, W[2], x, y + 3, 18, 2); R(q, W[1], x + 2, y + 5, 14, 2); R(q, W[4], x, y + 2, 1, 1); R(q, W[4], x + 17, y + 2, 1, 1); }); R(g, W[1], x + 5, y + 1, 1, 5); R(g, W[1], x + 11, y + 1, 1, 5); R(g, '#d8503c', x + 8, y + 2, 2, 2); };
    boat(4, 17); boat(26, 26); boat(5, 39);
    for (let i = 0; i < 27; i++) { R(g, '#f0d8a0', 30, 36 + i, 1, 1); R(g, '#c8a868', 36, 36 + i, 1, 1); if (i % 4 === 1) { R(g, OUT, 30, 37 + i, 7, 1); R(g, '#e0b878', 30, 36 + i, 7, 1); } }
    ccL(g, (q) => { ddBall(q, 6, 61, 5, 3, CCT.gr); ddBall(q, 43, 61, 4, 3, CCT.gr); });
  });
  // 銅槨：紅土裡半埋一口大銅箱，圓鼓的蓋、銅釘、一對環；0 封著、1 撬開一道
  defObj(O.YUG_NAN, 48, 48, 2, 1, (g, v) => {
    ccSh(g, 1, 44, 46); const C = DDT.cu, B = DDT.br, P2 = YUGT.pat;
    ccL(g, (q) => { ddBall(q, 24, 30, 23.8, 18, YUGT.red); });
    ccL(g, (q) => { ddBox(q, 6, 20, 36, 22, C, 1); });
    ccL(g, (q) => { ddBox(q, 3, 9 - (v ? 2 : 0), 42, 13, C, 4); R(q, C[4], 8, 10 - (v ? 2 : 0), 24, 2); });
    if (v) { R(g, OUT, 8, 20, 32, 4); R(g, '#40203a', 9, 21, 30, 2); }
    for (const x of [8, 22, 37]) { R(g, B[1], x, 9 - (v ? 2 : 0), 4, 12); R(g, B[3], x, 9 - (v ? 2 : 0), 3, 12); R(g, B[4], x, 10 - (v ? 2 : 0), 1, 10); }
    for (let x = 9; x < 40; x += 5) for (const y of [26, 39]) { R(g, C[0], x, y + 1, 2, 1); R(g, B[4], x, y, 2, 1); }
    for (const x of [13, 31]) { ccL(g, (q) => { R(q, B[3], x, 30, 5, 1); R(q, B[3], x, 31, 1, 4); R(q, B[1], x + 4, 31, 1, 4); R(q, B[1], x, 35, 5, 1); }); R(g, B[4], x + 1, 28, 3, 2); }
    ccL(g, (q) => { ddBall(q, 24, 32, 4, 4, B); }); R(g, '#fff0b4', 22, 30, 2, 1); R(g, '#d8503c', 23, 31, 2, 3);
    for (const [x, y, w, h] of [[7, 36, 4, 4], [35, 23, 5, 3], [29, 13, 4, 3], [16, 22, 3, 2]]) { R(g, P2[2], x, y, w, h); R(g, P2[4], x, y, w - 1, 1); }
    ccL(g, (q) => { ddBall(q, 7, 40, 7, 7.5, YUGT.red); ddBall(q, 41, 40, 7, 7.5, YUGT.red); ddBall(q, 17, 45, 9, 4.5, YUGT.red); ddBall(q, 32, 45, 9, 4.5, YUGT.red); });
    R(g, CCT.gr[3], 3, 40, 1, 3); R(g, CCT.gr[4], 5, 39, 1, 4); R(g, CCT.gr[3], 44, 40, 1, 3);
  });
  // 潮間石墓：礁石砌的矮墓，藤壺、海草；0 露出來、1 泡在水裡（只剩墓頂）
  defObj(O.YUG_HAI, 48, 46, 2, 4, (g, v, f) => {
    const T = YUGT.sea, dy = v ? 10 : 0; if (!v) ccSh(g, 1, 42, 46);
    ccMask(g, (m) => {
      ccL(m, (q) => { ddBall(q, 24, 20 + dy, 22, 17, T); R(q, T[2], 3, 20 + dy, 42, 23); R(q, T[3], 3, 20 + dy, 2, 23); R(q, T[1], 42, 20 + dy, 3, 23); });
      for (let r = 0; r < 4; r++) for (let x = 4 + (r % 2) * 6; x < 44; x += 12) { R(m, T[1], x, 14 + dy + r * 8, 1, 7); R(m, T[1], 5, 20 + dy + r * 8, 38, 1); }
      ccL(m, (q) => { ddBox(q, 13, 20 + dy, 22, 23, CCT.st2, 2); }); ccArch(m, 16, 24 + dy, 16, 19, OUT); ccArch(m, 17, 25 + dy, 14, 18, '#28465a'); for (let i = 0; i < 3; i++) R(m, ['#33586a', '#44707e', '#5c8c94'][i], 17, 34 + dy + i * 3, 14, 3);
      ccL(m, (q) => { ddBall(q, 24, 12 + dy, 5, 5, CCT.cl); }); R(m, CCT.cl[1], 24, 9 + dy, 1, 6); R(m, CCT.cl[1], 21, 11 + dy, 1, 3); R(m, CCT.cl[1], 27, 11 + dy, 1, 3);   // 門楣上一枚扇貝
      for (const [x, y] of [[8, 12], [38, 14], [6, 30], [39, 32], [36, 24]]) { ccL(m, (q) => ddBall(q, x, y + dy, 2, 2, DDT.wt)); R(m, OUT, x, y + dy, 1, 1); }
      for (const [x, y, h] of [[10, 18, 10], [33, 5, 9], [42, 20, 12], [14, 4, 7]]) { R(m, DDT.tl[2], x, y + dy, 2, h); R(m, DDT.jd[3], x, y + dy, 1, h - 2); }
    }, (x, y) => !v || y < 34);
    if (v) { for (let x = 0; x < 48; x++) { const w = Math.round(Math.sin(x / 4 + f * Math.PI / 2)); R(g, '#d8f0f4', x, 33 + w, 1, 2); R(g, 'rgba(70,130,160,.75)', x, 35 + w, 1, 6); } }
    else { ccL(g, (q) => { ddBall(q, 5, 42, 4, 3, YUGT.cor); }); R(g, '#9adce4', 34, 43, 9, 1); R(g, '#d8f0f4', 36, 42, 4, 1); }
  });
  // 刻字的碑：0 冰碑、1 木牌、2 銅牌、3 礁石
  defObj(O.YUG_STELE, 16, 24, 4, 1, (g, v) => {
    const T = [CCT.ic, DDT.wb, DDT.cu, YUGT.sea][v]; ccSh(g, 2, 21, 12);
    ccL(g, (q) => { if (v === 1) { ddLeg(q, 7, 12, 10, CCT.dk); ddBox(q, 2, 3, 12, 11, T, 1); } else { ddBox(q, 3, 3, 10, 18, T, 3); ddBox(q, 1, 19, 14, 3, T, 1); } });
    for (let r = 0; r < (v === 1 ? 2 : 4); r++) for (let i = 0; i < 2; i++) R(g, T[0], 5 + i * 4, 6 + r * 3, 2, 2);
    if (!v) ccDrift(g, 4, 2, 8, 4); if (v === 1) { R(g, '#d8503c', 7, 1, 2, 2); } if (v === 3) { R(g, DDT.jd[3], 11, 14, 1, 5); R(g, '#f4f0e4', 4, 17, 2, 2); }
  });
  // 封住的門：0 冰、1 吊著的木柵、2 銅釘門、3 刻著四個潮字的石門
  defObj(O.YUG_GATE, 16, 28, 4, 1, (g, v) => {
    if (v === 0) { ccL(g, (q) => { ddBox(q, 0, 2, 16, 25, CCT.ic, 2); }); R(g, '#ffffff', 3, 5, 1, 12); R(g, CCT.ic[4], 4, 5, 2, 17); R(g, CCT.ic[1], 9, 8, 1, 6); R(g, CCT.ic[1], 10, 14, 1, 5); R(g, CCT.ic[4], 12, 12, 1, 10); ccDrift(g, 1, 2, 14, 2); }
    if (v === 1) { ccL(g, (q) => { for (const x of [1, 6, 11]) ccCyl(q, x, 4, 4, 23, DDT.wb); R(q, CCT.dk[2], 0, 9, 16, 2); R(q, CCT.dk[2], 0, 20, 16, 2); }); R(g, CCT.dk[4], 1, 9, 14, 1); R(g, CCT.dk[4], 1, 20, 14, 1); R(g, '#e0c080', 7, 0, 2, 5); }
    if (v === 2) { ccL(g, (q) => ddBox(q, 0, 2, 16, 25, DDT.cu, 1)); R(g, DDT.cu[0], 7, 3, 1, 23); R(g, DDT.cu[4], 8, 3, 1, 23); for (let y = 6; y < 26; y += 5) for (const x of [2, 5, 10, 13]) { R(g, DDT.br[4], x, y, 2, 1); R(g, DDT.br[1], x, y + 1, 2, 1); } R(g, YUGT.pat[3], 1, 21, 3, 3); }
    if (v === 3) { ccL(g, (q) => ddBox(q, 0, 2, 16, 25, YUGT.sea, 2)); for (const [x, y] of [[8, 7], [13, 13], [8, 19], [3, 13]]) { ccL(g, (q) => ddBall(q, x, y, 2.4, 2.4, CCT.cl)); R(g, '#3a7a9a', x - 1, y - 1, 2, 2); } R(g, '#ffe8a0', 7, 12, 2, 2); }
  });
  // 絞盤：0 柵門放著、1 收起來了
  defObj(O.YUG_WINCH, 16, 20, 2, 1, (g, v) => { ccSh(g, 1, 17, 14); ccL(g, (q) => { ddLeg(q, 2, 5, 13, CCT.dk); ddLeg(q, 12, 5, 13, CCT.dk); ccLog(q, 1, 7, 14, 6, DDT.wb); }); for (let x = v ? 4 : 6; x < (v ? 12 : 9); x += 2) { R(g, '#f0d8a0', x, 7, 1, 6); R(g, '#b89058', x + 1, 7, 1, 6); } ccL(g, (q) => { R(q, DDT.br[3], 13, v ? 2 : 10, 2, 6); }); });
  // 瘴口：0 冒著黃綠的氣、1 拿泥封住了
  defObj(O.YUG_VENT, 16, 22, 2, 4, (g, v, f) => {
    ccSh(g, 1, 19, 14); ccL(g, (q) => { ddPot(q, 8, 11, [8, 10, 12, 12, 14, 14, 14, 12], DDT.cu); });
    if (v) { ccL(g, (q) => ddBall(q, 8, 11, 4, 2.4, DDT.py)); return; }
    R(g, OUT, 4, 11, 8, 2); R(g, '#c8e05a', 5, 11, 6, 1);
    for (let i = 0; i < 3; i++) { const t = ((i + f / 4) % 3) / 3, w = 5 + Math.round(t * 5), x = Math.round(8 - w / 2 + Math.sin(t * 5 + i) * 2), y = Math.round(9 - t * 9), a = .85 - t * .5; R(g, `rgba(206,222,110,${a})`, x + 1, y, w - 2, 4); R(g, `rgba(178,200,84,${a})`, x, y + 1, w, 2); R(g, `rgba(240,250,180,${a})`, x + 2, y, 2, 1); }
  });
  // 陪葬：每處一種（冰匣、船形木箱、銅箱、石匣），v＝處×2＋空了
  defObj(O.YUG_SLOT, 16, 18, 8, 1, (g, v) => {
    const s = v >> 1, e = v & 1, T = [CCT.ic, DDT.wh, DDT.cu, CCT.st2][s]; ccSh(g, 0, 15, 16);
    ccL(g, (q) => { ddBox(q, 1, 6, 14, 10, T, 1); }); R(g, OUT, 2, 6, 12, 4); R(g, e ? '#3a3048' : '#6a4a3a', 3, 7, 10, 2);
    if (!e) { R(g, DDT.br[3], 4, 5, 3, 3); R(g, DDT.br[4], 4, 5, 2, 1); R(g, DDT.jd[3], 8, 6, 2, 2); R(g, '#d8503c', 11, 5, 2, 3); R(g, '#ffd0c0', 11, 5, 1, 1); }
    ccL(g, (q) => ddBox(q, e ? 0 : 1, 1, 14, 4, T, 1)); R(g, [CCT.ic[1], '#d8503c', DDT.br[4], CCT.cl[4]][s], 7, 12, 2, 2);
  });
  // 機關：0 薄冰坑、1 朽板、2 銅弩匣、3 鬆石階
  defObj(O.YUG_TRAP, 16, 16, 4, 1, (g, v) => {
    if (v === 0) { ccL(g, (q) => ddBall(q, 8, 9, 7, 5.5, CCT.ic)); ddBall(g, 8, 9, 5, 3.6, ramp('#4a86a8')); R(g, '#e8f8fc', 4, 7, 3, 1); R(g, '#e8f8fc', 8, 8, 1, 3); R(g, '#e8f8fc', 9, 10, 3, 1); }
    if (v === 1) { ccL(g, (q) => { ddBox(q, 1, 3, 14, 4, DDT.wb, 0); ddBox(q, 1, 9, 14, 4, DDT.wb, 0); }); R(g, OUT, 6, 3, 1, 3); R(g, OUT, 7, 5, 2, 2); R(g, OUT, 9, 9, 1, 2); R(g, OUT, 8, 11, 1, 2); R(g, CCT.gr[3], 12, 4, 2, 1); }
    if (v === 2) { ccL(g, (q) => { ddBox(q, 3, 5, 10, 8, DDT.cu, 1); }); R(g, DDT.br[4], 2, 4, 12, 1); R(g, DDT.br[1], 2, 5, 1, 2); R(g, DDT.br[1], 13, 5, 1, 2); R(g, OUT, 6, 7, 4, 4); R(g, '#e8ecf4', 7, 8, 2, 2); }
    if (v === 3) { ccL(g, (q) => { ddBox(q, 2, 4, 12, 9, YUGT.sea, 2); }); R(g, OUT, 3, 9, 6, 1); R(g, OUT, 8, 8, 4, 1); R(g, '#9adce4', 4, 11, 7, 1); R(g, DDT.jd[3], 11, 5, 2, 2); }
  });
  // 擺設（每處兩樣）：冰柱、冰燈；藤架、陶罐；銅樹、銅鼓；珊瑚、大貝
  defObj(O.YUG_ORN, 16, 26, 8, 1, (g, v) => {
    ccSh(g, 2, 22, 12);
    [() => { ccL(g, (q) => { ddPot(q, 8, 4, [2, 2, 4, 4, 6, 6, 6, 8, 8, 8, 8, 10, 10, 10, 10, 12, 12, 12, 10], CCT.ic); }); R(g, '#fff', 6, 9, 1, 9); },
      () => { ccL(g, (q) => ddPot(q, 8, 11, [6, 8, 10, 12, 12, 12, 12, 10, 10, 8, 8], CCT.ic)); ddFlm(g, 8, 20, 0); R(g, '#ffd070', 6, 18, 4, 2); },
      () => { ccL(g, (q) => { ddLeg(q, 2, 6, 17, CCT.dk); ddLeg(q, 12, 6, 17, CCT.dk); ccLog(q, 0, 5, 16, 3, DDT.wb); }); for (const x of [4, 8, 11]) { R(g, '#5f8a4a', x, 8, 1, 7); R(g, '#8ac060', x - 1, 11, 2, 2); } },
      () => { ccL(g, (q) => ddPot(q, 8, 9, [6, 6, 8, 10, 12, 14, 14, 14, 12, 12, 10, 8, 8], DDT.po)); R(g, CCT.cl[4], 3, 14, 10, 1); R(g, CCT.cl[3], 3, 16, 10, 1); },
      () => { ccL(g, (q) => { ddBox(q, 4, 20, 8, 3, DDT.cu, 1); R(q, DDT.cu[2], 7, 5, 2, 16); R(q, DDT.cu[3], 3, 9, 10, 1); R(q, DDT.cu[3], 4, 14, 8, 1); for (const [x, y] of [[2, 7], [12, 7], [3, 12], [11, 12], [7, 3]]) ddBall(q, x + 1, y + 1, 1.6, 1.6, DDT.br); }); },
      () => { ccL(g, (q) => ddPot(q, 8, 10, [14, 14, 12, 10, 10, 10, 10, 12, 12, 14, 14, 14, 12], DDT.cu)); R(g, DDT.br[4], 3, 11, 9, 1); R(g, '#fff0b4', 6, 10, 3, 1); },
      () => { ccL(g, (q) => { for (const [x, y, h] of [[7, 6, 17], [3, 11, 7], [11, 9, 8]]) ccCyl(q, x, y, 3, h, YUGT.cor); R(q, YUGT.cor[2], 4, 17, 8, 2); }); R(g, '#ffd8d0', 7, 6, 1, 3); },
      () => { ccL(g, (q) => { ddBall(q, 8, 17, 7, 6, CCT.cl); }); for (const x of [4, 7, 10]) R(g, CCT.cl[1], x, 13, 1, 7); ccL(g, (q) => ddBall(q, 8, 20, 2.4, 2.2, DDT.wt)); }][v]();
  });
}
{ const br0 = buildRoadSprites; buildRoadSprites = function () { br0(); yugBuildArt(); }; }

/* ---------- 守墓的：俑四種、守墓的四位（畫法照 art_beast2.js 的石人） ---------- */
CB['zz:yug_b1'] = daM({ eye: 'e', fur: '#a4d4ea', mat: { A: '#7ab0d0', B: '#f4fcff' }, pal: { K: '#2c4a6a', e: '#ffe27a' }, stiff: 1,
  head: [['..BBBBBB..', '.BaaaaaaB.', 'aaaaaaaaaa', 'aaKKaaKKaa', 'aaKeaaKeaa', 'aaaaaaaaaa', '.aaaKKaaa.'], 3, 2], body: [['AaaaaaaA', 'AAaaaaAA', 'BAAAAAAB', '.AAAAAA.'], 4, 9], arm: { c: '', h: '3' }, leg: { x: [5, 8], w: 3, c: 'A' } });
CB['zz:yug_d1'] = daM({ fur: '#cf9f68', mat: { A: '#9a6844', B: '#6aa04e' }, pal: { K: '#4a2e24', p: '#e8705a', r: '#d8503c' }, stiff: 1,
  head: [['...BB.B...', '..aBBBaa..', '.aaaaaaaa.', 'aaaaaaaaaa', 'aaKaaaaKaa', 'aapaaaapaa', '.aaaKKaaa.'], 3, 2], body: [['ArAAAArA', 'AArAArAA', 'AAArrAAA', '.AAAAAA.'], 4, 9], arm: { c: 'A', h: '3' }, leg: { x: [5, 8], c: 'A' } });
CB['zz:yug_n1'] = daM({ eye: 'e', fur: '#d0884c', mat: { A: '#a85e34', B: '#5aac8a', C: '#e8bc4c' }, pal: { K: '#4a2420', e: '#ff9a3a' }, stiff: 1,
  head: [['...CCCC...', '.CaaaaaaC.', 'CaaaaaaaaC', 'aaKKaaKKaa', 'aaKeaaKeaa', 'aBaaaaaaaa', '.CCCCCCCC.'], 3, 2], body: [['CAAAAAAC', 'AACAACAA', 'AAACCAAB', '.AAAAAA.'], 4, 9], arm: { c: 'A', h: 'C2' }, leg: { x: [5, 8], w: 3, c: 'A' } });
CB['zz:yug_h1'] = daM({ fur: '#a8b8b0', mat: { A: '#7c908c', B: '#3f8a80', C: '#f4e8d8' }, pal: { K: '#2a4250', p: '#e87a78' }, stiff: 1,
  head: [['..C....p..', '.CCaaaappp', '.aaaaaaap.', 'aaaaaaaaaa', 'aaKaaaaKaa', 'Baaaaaaaaa', 'BBaaKKaaa.'], 3, 2], body: [['BAAAAAAA', 'ABAACAAA', 'AAAAAABA', '.AAAAAB.'], 4, 9], arm: { c: '', h: 'C2' }, leg: { x: [5, 8], w: 3, c: 'A' } });
CB['zz:yug_b2'] = daM({ eye: 'e', fur: '#bce4f4', mat: { A: '#5a80b4', B: '#f4fcff', C: '#e8bc4c' }, pal: { K: '#24385a', e: '#ffd850' }, stiff: 1,
  head: [['.B..BB..B.', 'BBBBBBBBBB', 'aaaaaaaaaa', 'aaKKaaKKaa', 'aaKeaaKeaa', 'BBaaaaaaBB', 'BBBBBBBBBB', '.BBBBBBBB.'], 3, 1], body: [['BAAAAAAAAB', 'AAACAACAAA', 'AAAACCAAAA', '.AAAAAAAA.'], 3, 9], arm: { c: 'A', h: '3' }, leg: { x: [4, 9], w: 3, c: 'A' },
  hold(G, x, y) { cbPut(G, ['.BB.', 'BBBB', 'BBBB', '.CC.', '.CC.', '.CC.'], x - 2, Math.max(1, y - 5)); } });
CB['zz:yug_d2'] = daM({ fur: '#b07a4c', mat: { A: '#6a4a34', B: '#5f9a4a', C: '#e8d090' }, pal: { K: '#38241c', p: '#f09070', r: '#d8503c' }, stiff: 1,
  head: [['.B.BBBB.B.', 'BBBBBBBBBB', 'BAAAAAAAAB', 'AAKKaaKKAA', 'AAKKaaKKAA', 'AAAaaaaAAA', 'CAAAKKAAAC', '.CAAAAAAC.'], 3, 1], body: [['AArAAAArAA', 'AAArrrrAAA', 'AAAAAAAAAA', '.AAAAAAAA.'], 3, 9], arm: { c: 'A', h: '3' }, leg: { x: [4, 9], w: 3, c: 'A' },
  hold(G, x, y) { for (let i = 0; i < 9; i++) cbSet(G, x, Math.max(1, y - 5) + i, i ? 'A3' : 'B3'); } });
CB['zz:yug_n2'] = daM({ eye: 'eE', fur: '#d8904c', mat: { A: '#8a4030', B: '#f0c050', C: '#5aac8a' }, pal: { K: '#3a1a20', e: '#ff7a2a', E: '#ffe27a', r: '#d8503c' }, stiff: 1,
  head: [['B...BB...B', 'BB.BrrB.BB', 'BBBBBBBBBB', 'aaKKaaKKaa', 'aaKeaaKeaa', 'aCaaaaaaaa', 'BBaKKKKaBB', '.BBBBBBBB.'], 3, 1], body: [['BBAAAAAABB', 'AABAAAABAA', 'AAABrrBAAA', '.AAABBAAA.'], 3, 9], arm: { c: 'B', h: 'B3' }, leg: { x: [4, 9], w: 3, c: 'A' } });
CB['zz:yug_h2'] = daM({ fur: '#94b8b4', mat: { A: '#4a6a8a', B: '#f4e8d0', C: '#e87a78' }, pal: { K: '#20384a', j: '#8ae8e0', w: '#ffffff' }, stiff: 1,
  head: [['.C..BB..C.', '.CCBBBBCC.', 'BBBBBBBBBB', 'aaaaaaaaaa', 'aaKwaaKwaa', 'aaKKaaKKaa', 'aaaaKKaaaa', '.aaaaaaaa.'], 3, 1], body: [['BAAAAAAAAB', 'ABAAjjAABA', 'AABAjjABAA', '.AABBBBAA.'], 3, 9], arm: { c: 'A', h: 'C2' }, leg: { x: [4, 9], w: 3, c: 'A' } });

/* ---------- 圖示（EBI：16×16） ---------- */
{
const I = CCT.ic, W = DDT.wb, WH = DDT.wh, CU = DDT.cu, BR = DDT.br, PO = DDT.po, WT = DDT.wt, JD = DDT.jd, CR = YUGT.cor, CL = CCT.cl, TL = DDT.tl, DK = CCT.dk, RD = CCT.rd, GR = CCT.gr;
const pot = (cx, y, p, T) => (q) => ddPot(q, cx, y, p, T), box = (x, y, w, h, T, r = 1) => (q) => ddBox(q, x, y, w, h, T, r), ball = (x, y, rx, ry, T) => (q) => ddBall(q, x, y, rx, ry === undefined ? rx : ry, T);
const N0 = Object.keys(EBI).length;
Object.assign(EBI, {
  // 冰葬崖
  yug_bei1(g) { ccL(g, pot(8, 3, [10, 12, 12, 14, 14, 14, 14, 12, 10, 8, 8], PO)); R(g, OUT, 4, 3, 8, 2); R(g, '#7ac8e8', 5, 4, 6, 1); ddBall(g, 8, 9.5, 2.4, 2.4, BR); R(g, BR[4], 8, 6, 1, 1); R(g, BR[4], 4, 9, 1, 1); R(g, BR[4], 11, 9, 1, 1); },
  yug_bei2(g) { ccL(g, (q) => { ddBox(q, 4, 3, 5, 7, DK, 1); ddBox(q, 4, 8, 9, 4, DK, 1); }); R(g, CL[4], 4, 3, 5, 2); ccL(g, (q) => { R(q, CL[4], 2, 13, 12, 1); R(q, CL[2], 3, 14, 10, 1); R(q, CL[4], 14, 12, 1, 1); }); },
  yug_bei3(g) { ccL(g, pot(8, 8, [12, 12, 10, 8, 6, 8], CCT.st)); R(g, '#f0d070', 4, 8, 8, 1); ddFlm(g, 8, 8, 0, 1); },
  yug_bei4(g) { ccL(g, (q) => { for (const [x, y, w, h] of [[2, 3, 1, 4], [3, 6, 1, 2], [4, 7, 8, 1], [12, 6, 1, 2], [13, 3, 1, 4], [3, 2, 10, 1]]) R(q, RD[3], x, y, w, h); }); for (const [x, y, h] of [[4, 8, 4], [7, 9, 5], [10, 8, 4]]) ccL(g, (q) => { R(q, WT[4], x, y, 2, h - 2); R(q, WT[3], x, y + h - 2, 1, 2); }); },
  yug_bei5(g) { ccL(g, (q) => { for (let i = 0; i < 11; i++) { R(q, WH[i % 4 === 2 ? 1 : 3], 3 + i, 13 - i, 2, 2); } ddBall(q, 12.5, 3.5, 2.6, 2.4, WH); }); R(g, '#f090a4', 9, 5, 2, 2); R(g, '#ffd0dc', 9, 5, 1, 1); },
  yug_bei6(g) { ccL(g, ball(8, 8, 6, 6, BR)); for (const [x, y] of [[7, 3], [7, 10], [3, 7], [10, 7]]) { R(g, WT[4], x, y, 3, 3); } R(g, WT[4], 6, 6, 5, 5); R(g, I[3], 7, 7, 3, 3); R(g, BR[4], 8, 8, 1, 1); },
  yug_bei7(g) { ccL(g, pot(8, 3, [4, 6, 8, 10, 10, 12, 12, 12, 14], ramp('#7a92b4'))); R(g, WT[4], 4, 7, 2, 1); R(g, WT[4], 7, 8, 2, 1); R(g, WT[4], 10, 7, 2, 1); R(g, WT[4], 3, 11, 10, 1); ccL(g, ball(8, 13, 1.6, 1.4, BR)); ccL(g, (q) => R(q, RD[3], 7, 1, 2, 2)); },
  yug_bei8(g) { ccL(g, (q) => { ddPot(q, 8, 5, [6, 8, 10, 12, 12, 12, 10, 8], DK); R(q, CL[4], 6, 2, 4, 2); }); R(g, RD[3], 5, 5, 6, 1); R(g, CL[3], 6, 8, 4, 3); R(g, DK[1], 7, 9, 2, 1); },
  // 懸棺壁
  yug_dong1(g) { ccL(g, (q) => { ddBox(q, 2, 3, 12, 5, WH, 2); for (let x = 2; x < 14; x += 2) R(q, WH[x % 4 ? 3 : 2], x, 8, 1, 6); }); R(g, WH[0], 5, 5, 2, 1); R(g, WH[0], 9, 5, 2, 1); R(g, GR[3], 7, 4, 2, 2); },
  yug_dong2(g) { ccL(g, (q) => { R(q, WH[4], 2, 5, 12, 1); R(q, WH[3], 1, 6, 14, 2); R(q, WH[2], 1, 8, 14, 2); R(q, WH[1], 3, 10, 10, 2); R(q, WH[4], 1, 4, 1, 2); R(q, WH[4], 14, 4, 1, 2); }); R(g, WH[1], 4, 7, 8, 1); R(g, RD[3], 7, 9, 2, 1); },
  yug_dong3(g) { ccL(g, (q) => { ccCyl(q, 5, 3, 6, 11, GR); }); R(g, GR[4], 5, 3, 5, 1); R(g, GR[0], 5, 7, 6, 1); R(g, GR[0], 5, 11, 6, 1); R(g, WH[3], 6, 1, 4, 2); R(g, '#f0d8a0', 12, 4, 1, 7); R(g, '#f0d8a0', 11, 4, 1, 1); R(g, '#f0d8a0', 11, 11, 1, 1); },
  yug_dong4(g) { ccL(g, box(2, 3, 12, 11, W, 1)); ddBall(g, 8, 8.5, 4.4, 4.2, DK); R(g, GR[3], 7, 6, 2, 5); R(g, GR[3], 5, 8, 6, 1); R(g, GR[4], 7, 6, 1, 2); },
  yug_dong5(g) { ccL(g, (q) => { ddBall(q, 8, 9, 5.5, 4.2, PO); ddBall(q, 4.5, 6, 3, 2.8, PO); R(q, BR[3], 1, 6, 1, 1); R(q, PO[3], 12, 5, 3, 2); }); R(g, OUT, 4, 5, 1, 1); for (const x of [7, 9, 11]) R(g, OUT, x, 8, 1, 1); R(g, CL[4], 5, 11, 5, 1); },
  yug_dong6(g) { ccL(g, (q) => { R(q, W[3], 4, 3, 8, 1); R(q, W[3], 3, 4, 1, 4); R(q, W[1], 12, 4, 1, 4); ddWeave(q, 2, 7, 12, 7, ramp('#b8a058'), 1); }); R(g, GR[3], 6, 6, 3, 1); },
  yug_dong7(g) { const T = ramp('#3f7a68'); ccL(g, (q) => { ddBox(q, 2, 8, 12, 6, T, 1); ddBox(q, 2, 4, 12, 4, T, 1); }); R(g, BR[3], 3, 8, 10, 1); R(g, RD[3], 7, 5, 2, 2); R(g, BR[4], 5, 10, 6, 1); R(g, BR[4], 7, 11, 2, 1); },
  yug_dong8(g) { ccL(g, (q) => { R(q, CU[3], 7, 4, 3, 5); R(q, CU[2], 9, 8, 2, 4); R(q, CU[2], 4, 12, 6, 2); R(q, CU[3], 3, 9, 2, 4); R(q, CU[4], 4, 8, 1, 1); ddBall(q, 8.5, 3, 2.5, 2.2, CU); }); R(g, OUT, 8, 3, 1, 1); R(g, '#f0d8a0', 11, 2, 3, 1); R(g, '#f0d8a0', 13, 3, 1, 4); },
  // 銅槨
  yug_nan1(g) { ccL(g, (q) => { ddPot(q, 7, 3, [10, 10, 10, 10, 8, 6, 4, 4, 8, 8], CU); R(q, CU[2], 12, 5, 2, 1); R(q, CU[1], 13, 6, 1, 3); }); R(g, '#ff8a3a', 5, 6, 1, 2); R(g, '#ffd060', 7, 5, 1, 3); R(g, '#ff8a3a', 9, 6, 1, 2); },
  yug_nan2(g) { ccL(g, (q) => { ccCyl(q, 6, 2, 4, 8, CU); R(q, CU[3], 6, 10, 4, 2); R(q, CU[4], 7, 12, 2, 2); ddBox(q, 5, 1, 6, 2, BR, 0); }); R(g, YUGT.pat[3], 6, 8, 2, 2); },
  yug_nan3(g) { ccL(g, (q) => { ddBall(q, 8, 8.5, 5.4, 4.6, CU); ddBall(q, 4, 5, 2.6, 2.4, CU); R(q, BR[3], 1, 5, 1, 1); R(q, CU[2], 13, 6, 2, 1); ddBall(q, 8, 14, 1.4, 1.2, BR); }); R(g, OUT, 4, 4, 1, 1); R(g, OUT, 5, 11, 7, 1); R(g, RD[3], 8, 2, 1, 2); },
  yug_nan4(g) { ccL(g, (q) => { R(q, BR[3], 2, 4, 12, 1); R(q, BR[2], 7, 2, 2, 3); }); for (const x of [3, 12]) R(g, '#8a7a70', x, 5, 1, 4); ccL(g, pot(3.5, 9, [6, 6, 4], CU)); ccL(g, pot(12.5, 9, [6, 6, 4], CU)); R(g, RD[3], 11, 8, 2, 1); },
  yug_nan5(g) { ccL(g, ball(8, 8, 6.4, 6, CU)); ddBall(g, 8, 8, 3.8, 3.4, [OUT, OUT, OUT, OUT, OUT]); g.clearRect(5, 6, 6, 4); g.clearRect(6, 5, 4, 6); for (const [x, y] of [[7, 2], [2, 7], [12, 7], [7, 12]]) { R(g, '#ff8a3a', x, y, 2, 2); R(g, '#ffe27a', x, y, 1, 1); } },
  yug_nan6(g) { ccL(g, pot(8, 3, [6, 6, 8, 10, 12, 12, 12, 12, 10, 8, 8], RD)); R(g, CL[4], 5, 3, 6, 1); R(g, '#f8b03c', 4, 9, 8, 1); R(g, '#f8b03c', 5, 8, 1, 1); R(g, '#f8b03c', 8, 8, 1, 1); R(g, '#f8b03c', 11, 8, 1, 1); },
  yug_nan7(g) { ccL(g, (q) => { for (let i = 0; i < 11; i++) R(q, i % 3 ? CU[3] : CU[1], 2 + i, 12 - i, 3, 2); }); for (let i = 0; i < 4; i++) R(g, BR[4], 4 + i * 3, 11 - i * 3, 1, 1); },
  yug_nan8(g) { ccL(g, (q) => { R(q, BR[3], 5, 2, 6, 1); R(q, BR[3], 4, 3, 1, 4); R(q, BR[1], 11, 3, 1, 4); ddBox(q, 2, 6, 12, 8, CU, 2); }); ddBall(g, 5.5, 10, 2.4, 1.8, BR); ddBall(g, 10.5, 10, 2.4, 1.8, BR); R(g, OUT, 4, 9, 1, 1); R(g, OUT, 11, 9, 1, 1); R(g, OUT, 8, 10, 1, 2); },
  // 潮間石墓
  yug_hai1(g) { ccL(g, (q) => ccLog(q, 2, 2, 12, 2, WH)); for (const [x, h, T] of [[3, 3, CR], [7, 6, CL], [11, 4, TL]]) { R(g, '#8a7a70', x + 1, 4, 1, h); ccL(g, ball(x + 1.5, 5 + h, 2, 1.8, T)); ccL(g, ball(x + 1.5, 9 + h * .6, 1.4, 1.2, WT)); } },
  yug_hai2(g) { ccL(g, ball(8, 8, 6.6, 6.2, YUGT.sea)); ddBall(g, 8, 8, 4.4, 4, ramp('#a8bcb4')); R(g, YUGT.sea[0], 8, 4, 1, 4); R(g, YUGT.sea[0], 8, 8, 3, 1); R(g, '#3a7a9a', 7, 2, 2, 1); R(g, '#3a7a9a', 7, 13, 2, 1); R(g, '#ffe27a', 2, 7, 1, 2); R(g, '#ffe27a', 13, 7, 1, 2); },
  yug_hai3(g) { ccL(g, (q) => { for (let i = 0; i < 9; i++) { R(q, WT[i < 4 ? 4 : 3], 5 + (i >> 1), 2 + i, 5 - (i >> 2), 1); } ddBall(q, 9, 12, 2.6, 2.2, BR); }); R(g, WT[1], 7, 4, 1, 6); R(g, '#7ac8e8', 8, 11, 2, 2); },
  yug_hai4(g) { ccL(g, (q) => { for (let i = 0; i < 8; i++) R(q, BR[3], 2 + i, 13 - i, 1, 2); for (const [x, y, w, h] of [[10, 3, 2, 5], [12, 1, 1, 4], [8, 2, 2, 2], [13, 5, 2, 1]]) R(q, CR[3], x, y, w, h); }); R(g, CR[4], 10, 3, 1, 3); ccL(g, ball(10, 9, 1.5, 1.4, WT)); },
  yug_hai5(g) { ccL(g, (q) => { R(q, CCT.st[3], 7, 4, 2, 9); R(q, CCT.st[3], 4, 6, 8, 1); R(q, CCT.st[2], 3, 10, 2, 2); R(q, CCT.st[1], 11, 10, 2, 2); R(q, CCT.st[2], 4, 12, 8, 2); }); R(g, '#f0d8a0', 7, 1, 2, 3); R(g, '#f0d8a0', 5, 1, 6, 1); },
  yug_hai6(g) { ccL(g, (q) => { ddBall(q, 7, 9, 5.8, 4.4, CL); ddBall(q, 11.5, 5.5, 2.8, 2.6, CL); R(q, CL[3], 13, 3, 2, 2); }); ddBall(g, 5.5, 10, 3, 2, CR); R(g, CL[1], 9, 6, 1, 4); R(g, CL[1], 11, 4, 1, 3); },
  yug_hai7(g) { ccL(g, box(2, 3, 12, 11, ramp('#c89a78'), 1)); R(g, '#3a7a9a', 4, 5, 3, 1); R(g, '#3a7a9a', 6, 6, 3, 1); R(g, '#3a7a9a', 4, 11, 4, 1); ddBall(g, 10.5, 9.5, 2, 1.6, GR); R(g, RD[3], 5, 8, 1, 1); R(g, RD[3], 7, 9, 1, 1); },
  yug_hai8(g) { ccL(g, (q) => { ddBox(q, 3, 2, 10, 3, WH, 1); ddBox(q, 3, 11, 10, 3, WH, 1); }); ccL(g, (q) => { for (let j = 0; j < 6; j++) R(q, ['#f4f0e4', '#7ac8d8'][j & 1], 4, 5 + j, 8, 1); }); for (const y of [6, 9]) { ccL(g, ball(9, y, 1.4, 1.3, WT)); } }
});
let n = 0; for (const id in EBI) if (n++ >= N0) { ICON_FIX[id] = EBI[id]; ICONC.delete(id); ICONURL.delete(id); }
}
