'use strict';
/* V2-M3 成親的畫：喜綢、喜燈、喜桌、喜毯、門口綢花、八族行禮的地方、彩帶樁，兩塊玉佩的圖示，飄上去的燈與飛出去的機關鳥。
 * 畫法接 art_land2.js、art_prop2.js 的共用零件（圓、亮、左上來光、ccL 描外框）。變體＝族的序號（XI_IDS 的順序）；行禮的地方是 族×4＋行到第幾禮。 */
// 每族的主色、配色：喜綢、桌巾、毯子、喜服都照這一組
const HUN_C = { human: ['#cc3a34', '#f4c84a'], fox: ['#dc6038', '#fff0d0'], kuafu: ['#b8482c', '#f0cc80'], baimin: ['#4a86b8', '#fff4dc'], yanhuo: ['#e2702a', '#ffe07a'], yumin: ['#6aa8d0', '#ffffff'], qigong: ['#b8584a', '#e0b050'], maomin: ['#6a9a48', '#f4d060'] };
const HUN_T = XI_IDS.map(r => HUN_C[r].map(c => ramp(c)));
// 大綢花：一圈圓瓣，中間一點亮
const hunRose = (q, x, y, T, r = 3) => { for (let i = 0; i < 6; i++) ddBall(q, x + Math.cos(i * 1.05) * r * .8, y + Math.sin(i * 1.05) * r * .7, r * .62, r * .58, T); ddBall(q, x, y, r * .62, r * .56, T); R(q, T[1], Math.round(x) - 2, Math.round(y) + 1, 4, 1); R(q, T[4], Math.round(x) - 1, Math.round(y) - 1, 1, 1); };
// 兩個套在一起的圈（毯子、背板、爐身上的花樣）
const hunPair = (g, x, y, c) => { for (const o of [0, 3]) { R(g, c, x + o + 1, y, 3, 1); R(g, c, x + o + 1, y + 4, 3, 1); R(g, c, x + o, y + 1, 1, 3); R(g, c, x + o + 4, y + 1, 1, 3); } };
// 一圈暈光（不是方塊）
const hunGlow = (g, x, y, r) => { for (let j = -r; j <= r; j++) { const w = Math.round(Math.sqrt(r * r - j * j)); R(g, 'rgba(255,214,120,.28)', x - w, y + j, w * 2 + 1, 1); } };
const HUN_ALT = [
  // 人族：紅背板、金圓、兩支紅燭（行一禮點一支）、供果
  (g, n, f, A, B) => {
    ccL(g, (q) => { ddBox(q, 7, 4, 26, 24, A, 3); ddBall(q, 20, 13, 7, 7, B); ddBox(q, 3, 22, 34, 14, A, 2); R(q, B[3], 4, 25, 32, 1); for (let i = 0; i < 8; i++) R(q, B[2 + (i & 1)], 5 + i * 4, 33, 2, 3); });
    hunPair(g, 16, 8, A[2]); ccL(g, (q) => { ddBall(q, 17, 20, 2.6, 2.2, DDT.pk); ddBall(q, 23, 20, 2.6, 2.2, DDT.pk); ddBall(q, 20, 18, 2.6, 2.2, DDT.og); });
    for (const [i, x] of [[0, 9], [1, 30]]) { ccL(g, (q) => { ddBox(q, x - 1, 13, 4, 8, A); R(q, B[3], x - 2, 21, 6, 2); }); if (n > i) ddFlm(g, x + 1, 13, f, n === 3); }
    if (n === 3) for (const x of [13, 27]) ddFlower(g, x - 1, 28, B[4], A[3]);
  },
  // 狐民：燈架上三盞燈，行一禮亮一盞
  (g, n, f, A, B) => {
    ccL(g, (q) => { ddLeg(q, 4, 8, 29, CCT.wd); ddLeg(q, 34, 8, 29, CCT.wd); ddBox(q, 1, 5, 38, 4, CCT.wd); hunRose(q, 4, 7, A, 3); hunRose(q, 35, 7, A, 3); });
    for (let i = 0; i < 3; i++) { const x = 11 + i * 9; R(g, OUT, x, 9, 1, 4); if (i < n) { hunGlow(g, x, 18, 7); ddLantern(g, x, 13, 9, 10, A, f); } else ccL(g, (q) => { ddBall(q, x, 18, 4.5, 5, CCT.sl); R(q, CCT.sl[1], x - 2, 12, 4, 1); }); }
    ccL(g, (q) => { ddBox(q, 8, 30, 24, 7, CCT.wd); }); for (let i = 0; i < 5; i++) R(g, i & 1 ? '#f6b4c0' : B[4], 10 + i * 4, 31, 2, 1);
  },
  // 夸父：石圈火塘，前面一塊大餅，一分為二
  (g, n, f, A, B) => {
    ccFire(g, 20, 26, 14 + n * 2, 15 + n * 3, f);
    ccL(g, (q) => { for (const [x, y] of [[6, 24], [12, 27], [20, 28], [28, 27], [34, 24]]) ddBall(q, x, y, 4.2, 3.4, CCT.st); });
    ccL(g, (q) => { ddBox(q, 7, 31, 26, 6, CCT.wd, 2); });
    if (n < 2) ccL(g, (q) => { const o = n ? 2 : 0; ddBall(q, 16.5 - o, 31, 5, 3.4, DDT.wh); ddBall(q, 23.5 + o, 31, 5, 3.4, DDT.wh); if (!n) ddBall(q, 20, 31, 6, 3.4, DDT.wh); });
    if (n === 2) ccL(g, (q) => ddBall(q, 15, 31, 5, 3.4, DDT.wh)); if (n < 2) for (const x of [14, 19, 25]) R(g, DDT.wh[4], x, 29, 1, 1);
    if (n > 1) for (const [x, y] of [[24, 32], [27, 33], [21, 34]]) R(g, DDT.wh[3], x, y, 1, 1);
  },
  // 白民：拴白獸的彩樁與一堆草料
  (g, n, f) => {
    ccL(g, (q) => { ddWeave(q, 4, 27, 32, 10, DDT.st, 3); for (let i = 0; i < 7; i++) ddBall(q, 8 + i * 4, 27 + (i & 1), 3, 2.4, DDT.yl); });
    ccL(g, (q) => { ddPot(q, 20, 6, [4, 6, 6, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5], CCT.wd); ddBall(q, 20, 5, 4, 3.4, DDT.br); });
    for (let i = 0; i < 3; i++) { const c = WNC5[i], y = 11 + i * 5; if (i < n) { R(g, OUT, 16, y - 1, 9, 5); R(g, c, 17, y, 7, 3); R(g, OUT, 24, y, 8, 4); R(g, c, 24, y + ((f + i) & 1), 7, 2); R(g, '#ffffff', 17, y, 2, 1); } else R(g, CCT.wd[1], 18, y + 1, 5, 1); }
  },
  // 厭火：銅爐，一人一把火，越行越旺
  (g, n, f, A, B) => {
    if (n) ccFire(g, 20, 17, 8 + n * 4, 7 + n * 3, f); else R(g, 'rgba(180,180,190,.5)', 19 + (f & 1), 8, 2, 4);
    ccL(g, (q) => { ddPot(q, 20, 16, [28, 30, 30, 28, 26, 24, 22, 18, 16, 16, 20, 24], DDT.cu); for (const x of [6, 30]) ddLeg(q, x, 26, 11, DDT.cu); ddBall(q, 4, 20, 2.4, 3, DDT.br); ddBall(q, 36, 20, 2.4, 3, DDT.br); });
    hunPair(g, 16, 19, B[4]); R(g, n ? '#ffd860' : '#4a3438', 8, 17, 24, 1);
    ccL(g, (q) => { ddBox(q, 9, 32, 22, 5, CCT.st, 1); });
  },
  // 羽民：木架上兩根大羽，互贈了才插上去
  (g, n, f, A, B) => {
    ccL(g, (q) => { ddBox(q, 6, 26, 28, 11, CCT.wd, 2); R(q, A[2], 6, 28, 28, 4); R(q, A[4], 6, 28, 26, 1); });
    const big = (x, s, c) => ccL(g, (q) => { for (let i = 0; i < 20; i++) { const w = i < 3 ? i + 1 : i > 16 ? 1 : 5, X = Math.round(x + s * (10 - i) * .45); R(q, c[i > 13 ? 1 : 3], X - (w >> 1), 6 + i, w, 1); R(q, c[4], X, 6 + i, 1, 1); } });
    if (n > 0) big(15, -1, ramp('#dfe9f4')); if (n > 1) big(25, 1, ramp('#f0a8bc'));
    if (n === 3) { ccL(g, (q) => hunRose(q, 20, 25, A, 3.4)); for (const [x, y] of [[20, 5 + f % 2], [10, 9 - f % 2], [30, 9 + f % 2]]) { R(g, '#fff6c0', x, y - 1, 1, 3); R(g, '#fff6c0', x - 1, y, 3, 1); } }
    if (!n) for (const x of [15, 24]) R(g, OUT, x, 26, 2, 2);
  },
  // 奇肱：發射台上的機關鳥：上弦、張翅、飛走
  (g, n, f, A, B) => {
    ccL(g, (q) => { ddBox(q, 5, 27, 30, 10, CCT.wd, 2); R(q, CCT.ir[3], 6, 29, 28, 1); }); ddGear(g, 11, 33, 3, n ? f : 0, DDT.br); ddGear(g, 29, 33, 3, n ? 3 - f : 0, DDT.br);
    ccL(g, (q) => { ddLeg(q, 19, 21, 7, CCT.ir); });
    if (n < 3) ccL(g, (q) => { const w = n === 2 ? 1 : 0, u = w && f & 1 ? 3 : 0; ddBall(q, 20, 17, 7, 5, DDT.cu); ddBall(q, 27, 12, 4, 3.6, DDT.cu); R(q, DDT.br[3], 30, 12, 4, 2); R(q, A[3], 8, 14, 6, 3); if (w) { ddBox(q, 10, 8 + u, 9, 5, CCT.cl); ddBox(q, 6, 6 + u, 8, 4, CCT.cl); } else ddBox(q, 14, 14, 9, 5, CCT.cl); });
    if (n < 3) { R(g, OUT, 28, 11, 1, 2); if (n) { R(g, DDT.br[3], 17, 21, 6, 1); } } else for (let i = 0; i < 4; i++) R(g, 'rgba(255,255,255,.6)', 14 + i * 4, 17 - ((i * 3 + f) % 6), 2, 1);
  },
  // 毛民：老樹，一禮繫一圈藤
  (g, n, f, A, B) => {
    ccL(g, (q) => { ddPot(q, 20, 17, [10, 10, 10, 10, 10, 10, 10, 11, 11, 12, 12, 13, 14, 15, 17, 20, 23, 24, 22], CCT.wd); });
    R(g, CCT.wd[0], 17, 24, 2, 4); R(g, CCT.wd[1], 23, 28, 2, 3);
    ccL(g, (q) => { for (const [x, y, r] of [[8, 13, 7], [32, 13, 7], [14, 8, 7.5], [26, 8, 7.5], [20, 12, 8]]) ddBall(q, x, y, r, r * .85, DDT.lf); });
    for (let i = 0; i < n; i++) { const y = 21 + i * 4; ccL(g, (q) => { for (let x = 0; x < 13; x++) R(q, DDT.gn[x & 1 ? 4 : 3], 14 + x, y + (x > 3 && x < 9 ? 1 : 0), 1, 2); }); ddFlower(g, 15 + i * 4, y, ['#fff4dc', '#f8a8b8', '#f8d060'][i], '#e86a5a'); }
    if (n === 3) for (const [x, y] of [[8, 11], [19, 6], [31, 11], [25, 15], [13, 16]]) ddFlower(g, x, y, '#f8b0c0');
  }
];
function buildHunSprites() {
  const def = (id, w, h, v, f, fn, ms) => { fn.ms = ms || 260; defObj(id, w, h, v, f, fn); };
  def(O.HUN_SILK, 20, 36, 8, 2, (g, v, f) => { const [A, B] = HUN_T[v]; ccSh(g, 4, 33, 12);
    ccL(g, (q) => { ddLeg(q, 9, 6, 28, CCT.wd); for (const s of [0, 1]) for (let i = 0; i < 16; i++) R(q, A[i & 4 ? 2 : 3], s ? 12 + ((i + f * 3) >> 3) : 5 - ((i + f * 3) >> 3), 9 + i, 3, 1); });
    ccL(g, (q) => hunRose(q, 10, 7, A, 4.6)); R(g, B[4], 9, 6, 2, 2); });
  def(O.HUN_LAMP, 16, 32, 8, 4, (g, v, f) => { const [A] = HUN_T[v]; ccSh(g, 2, 29, 9); ccL(g, (q) => { ddLeg(q, 3, 3, 27, CCT.wd); R(q, CCT.wd[3], 3, 4, 8, 1); });
    hunGlow(g, 10, 12, 7); ddLantern(g, 10, 7, 10, 10, A, f); });
  // 喜桌：0–7 照族；8–15 下雨撐起布棚
  def(O.HUN_TABLE, 24, 40, 16, 1, (g, v) => { const [A, B] = HUN_T[v & 7], wet = v > 7; ccSh(g, 1, 37, 22);
    if (wet) ccL(g, (q) => { for (const x of [1, 21]) ddLeg(q, x, 10, 28, CCT.wd); });
    ccL(g, (q) => { ddBox(q, 2, 24, 20, 14, A, 2); ddTop(q, 1, 22, 22, 6, CCT.wd, 2); R(q, B[3], 3, 30, 18, 1); for (let i = 0; i < 5; i++) R(q, B[2 + (i & 1)], 3 + i * 4, 35, 2, 2); });
    ccL(g, (q) => { for (const [x, y] of [[5, 22], [9, 22], [7, 19]]) ddBall(q, x, y, 2.3, 2, DDT.wt); ddPot(q, 15, 15, [3, 3, 5, 7, 7, 7, 5], A); }); ddFlower(g, 6, 18, '#f07a88');
    for (const x of [19, 12]) { R(g, OUT, x - 1, 22, 4, 3); R(g, '#fffbe6', x, 22, 2, 2); }
    if (wet) ccL(g, (q) => { for (let x = 0; x < 24; x++) { const c = (x >> 2) & 1 ? B : A; R(q, c[3], x, 5, 1, 5); R(q, c[4], x, 5, 1, 1); R(q, c[1], x, 10, 1, x % 4 === 1 || x % 4 === 2 ? 2 : 1); } }); });
  def(O.HUN_MAT, 16, 16, 8, 1, (g, v) => { const [A, B] = HUN_T[v]; R(g, A[2], 0, 0, 16, 16); R(g, A[3], 0, 0, 16, 1); R(g, A[1], 0, 15, 16, 1); for (let y = 1; y < 16; y += 4) { R(g, B[3], 1, y, 1, 2); R(g, B[3], 14, y, 1, 2); } hunPair(g, 4, 5, A[4]); });
  def(O.HUN_DOOR, 16, 28, 8, 2, (g, v, f) => { const [A, B] = HUN_T[v]; ccSh(g, 3, 25, 10); ccL(g, (q) => { ddLeg(q, 7, 6, 20, CCT.wd); for (const x of [4, 10]) for (let i = 0; i < 9; i++) R(q, A[i & 2 ? 2 : 3], x + (f && i > 5 ? 1 : 0), 9 + i, 2, 1); hunRose(q, 8, 7, A, 4); }); R(g, B[4], 7, 6, 2, 2); });
  // 樁：0 還沒繫、1 繫上了
  def(O.HUN_POST, 18, 30, 2, 2, (g, v, f) => { ccSh(g, 3, 27, 11); ccL(g, (q) => { ddPot(q, 8, 5, Array(22).fill(5), CCT.wd); ddBall(q, 8, 5, 3.4, 3, DDT.br); }); if (!v) return R(g, CCT.wd[1], 6, 12, 5, 1);
    for (let i = 0; i < 3; i++) { const y = 9 + i * 5; R(g, OUT, 4, y - 1, 9, 5); R(g, WNC5[i], 5, y, 7, 3); R(g, OUT, 11, y, 6, 4); R(g, WNC5[i], 11, y + ((f + i) & 1), 5, 2); } });
  def(O.HUN_PART, 16, 16, 1, 1, () => {});
  def(O.HUN_ALTAR, 40, 40, 32, 4, (g, v, f) => { ccSh(g, 2, 37, 36); const [A, B] = HUN_T[v >> 2]; HUN_ALT[v >> 2](g, v & 3, f, A, B); }, 200);
  // 佔兩格寬：畫在兩格中間
  OBJSPR[O.HUN_ALTAR].ox += 8;
}
{ const B0 = buildRoadSprites; buildRoadSprites = function () { B0.apply(this, arguments); buildHunSprites(); }; }

/* ---------- 飛起來的：喜燈往天上飄、機關鳥往遠處飛、羽毛順風 ---------- */
let HUN_FLY = [];
// k 'lamp'｜'bird'｜'plume'；x、y 格子，n 幾個（間隔放出去）
function hunFly(k, x, y, n) { const t = performance.now(); for (let i = 0; i < n; i++) HUN_FLY.push([k, x + ((i * 7) % 9 - 4) * (k === 'lamp' ? .8 : .1), y + ((i * 5) % 4) * (k === 'lamp' ? .6 : 0), t + i * 300, i]); }
const hunFlySpr = (k, f) => cdSpr('hun:' + k + f, 24, 18, (g) => {
  if (k === 'lamp') { hunGlow(g, 11, 8, 8); ccL(g, (q) => { ddBox(q, 7, 3, 9, 10, DDT.og, 2); R(q, DDT.br[1], 8, 13, 7, 1); }); R(g, f ? '#fff0b0' : '#ffe08a', 9, 7, 5, 5); return; }
  if (k === 'plume') { ccL(g, (q) => { for (let i = 0; i < 9; i++) R(q, i < 7 ? '#ffffff' : '#f4e4c0', 6 + i, 8 + ((i + f * 2) >> 2), 1, i < 7 ? 4 : 1); }); return; }
  ccL(g, (q) => { ddBall(q, 12, 10, 5, 3.4, DDT.cu); ddBall(q, 17, 7, 3, 2.6, DDT.cu); R(q, DDT.br[3], 20, 7, 3, 1); R(q, CCT.rd[3], 4, 9, 4, 2); ddBox(q, 6, f ? 11 : 2, 9, 4, CCT.cl); }); R(g, OUT, 17, 6, 1, 1);
});
WK_FX.push((now) => {
  if (!HUN_FLY.length) return; HUN_FLY = HUN_FLY.filter(q => now - q[3] < 8000);
  for (const [k, x, y, t0, i] of HUN_FLY) { const t = (now - t0) / 1000; if (t < 0) continue;
    const dx = k === 'lamp' ? Math.sin(t * 1.1 + i) * .5 + t * .15 : t * (k === 'bird' ? 2.6 : 1.5), dy = k === 'lamp' ? -t * 1.1 : k === 'bird' ? -t * 1.2 + Math.sin(t * 5) * .15 : t * -.5 + Math.sin(t * 2) * .5;
    vg.globalAlpha = Math.max(0, Math.min(1, (8 - t) / 2)); vg.drawImage(hunFlySpr(k, ((now / 180 + i) | 0) & 1), Math.round((x + dx) * 16 - camx) - 4, Math.round((y + dy) * 16 - camy) - 4); vg.globalAlpha = 1; }
});

/* ---------- 白民的白獸：白牛披彩繩、頸下一顆鈴 ---------- */
const hunBeast = (d, fr) => cdSpr('hun:beast' + d + fr, 28, 26, (g) => {
  const im = charSprite({ spr: 's3cow', fur: '#f4efe4' }); g.save(); if (!d) { g.translate(28, 0); g.scale(-1, 1); } g.drawImage(im, 6, 25 - im.height - fr); g.restore();
  // 背上搭一條五色毯，頸下一顆鈴
  const y = 25 - im.height - fr, x = d ? 6 : 28 - 6 - im.width; for (let i = 0; i < 5; i++) R(g, WNC5[i], x + (d ? 2 : im.width - 8) + i, y + 4, 1, 5); R(g, DDT.br[4], d ? x + im.width - 5 : x + 4, y + im.height - 5, 1, 2);
});
WK_DRAW.push((e, p, now) => {
  if (e.def !== 'hun_beast') return 0; const x = Math.round(p[0] * 16 - camx), y = Math.round(p[1] * 16 - camy), mv = ANIM.get(e.id);
  wnrSh(vg, x + 1, y + 12, 15); vg.drawImage(hunBeast(e.fx > 0 ? 1 : 0, mv && mv.type === 'move' ? (now / 140 | 0) & 1 : 0), x - 6, y - 10); return 1;
});

/* ---------- 物品小圖 ---------- */
{ const half = (q, x, y, s) => { for (let j = -5; j < 6; j++) { const w = Math.round(Math.sqrt(30 - j * j)); R(q, DDT.jd[j < -2 ? 4 : j < 2 ? 3 : 2], s < 0 ? x - w : x, y + j, w, 1); } R(q, DDT.jd[1], s < 0 ? x - 2 : x, y - 1, 2, 3); };
  const I = {
    hun_pei(g) { ccL(g, (q) => { R(q, CCT.rd[3], 3, 0, 1, 4); R(q, CCT.rd[3], 12, 0, 1, 4); half(q, 6, 9, -1); }); ccL(g, (q) => half(q, 9, 9, 1)); R(g, CCT.rd[3], 4, 0, 8, 1); R(g, '#f0fff4', 3, 6, 1, 2); R(g, '#f0fff4', 10, 6, 1, 1); },
    hun_yu(g) { ccL(g, (q) => { R(q, CCT.rd[3], 7, 0, 1, 4); half(q, 11, 8, -1); for (const x of [6, 8]) R(q, CCT.rd[3], x, 14, 1, 2); }); R(g, '#f0fff4', 7, 5, 1, 2); } };
  for (const id in I) { ICON_FIX[id] = dsxIcon(I[id]); ICONC.delete(id); ICONURL.delete(id); } }
