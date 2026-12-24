'use strict';
/* V2-8C 西市（鎮西城）與暖市（鎮北城）的畫：皮毛架、鹽包、烤餅的土爐、布幌子、遮陽的布棚、乾草；
 * 掛棉簾的暖棚、炭盆、熱湯大鍋、凍魚架、掃到棚邊的雪堆、炭簍、風燈；六間鋪子的貨架與門口的布招。
 * 冬天（SEASON 3）暖棚的棉簾放下、炭盆燒旺，其他季節簾子捲起、盆裡只留餘燼；鎮北的東西一年四季都壓著雪。
 * 畫法接在 art_land2.js（cc…）與 art_prop2.js（dd…）後面，光從左上。物件編號 8250–8274。 */
Object.assign(O, { XC_PELTS: 8250, XC_SALT: 8251, XC_OVEN: 8252, XC_FLAGZ: 8253, XC_SIGNZ: 8254, XC_STRAW: 8255, XC_STACK: 8256, XC_SHADE: 8257,
  XC_SHED: 8260, XC_CHAR: 8261, XC_POT: 8262, XC_FISH: 8263, XC_SNOW: 8264, XC_COAL: 8265, XC_FLAGB: 8266, XC_SIGNB: 8267, XC_FURS: 8268, XC_WLAMP: 8269, XC_SHELF: 8270 });
(function () {
  const d = (id, n, b, l, t, mini) => { ODEF[id] = { n, b: !!b, s: false, l: l || 0, t: t || '', mini }; };
  d(O.XC_PELTS, '皮毛架', 1, 0, '木架上繃著剛鞣好的皮，毛面朝外，風一吹一股羶味。', '#b88a5a');
  d(O.XC_SALT, '鹽包', 1, 0, '北郊鹽井來的粗鹽，一包一包碼好，袋口蓋著紅印。', '#e4e2dc');
  d(O.XC_OVEN, '烤餅的土爐', 1, 3.2, '黃泥糊的大肚爐，餅貼在爐壁上烤，芝麻一熟半條街都聞得到。', '#c8864a');
  d(O.XC_FLAGZ, '布幌子', 1, 0, '', '#d89a38'); d(O.XC_SIGNZ, '西市的牌子', 1, 0, '「西市」。底下刻著一行小字：秤要平，路要讓。', '#b0402e');
  d(O.XC_STRAW, '乾草', 0, 0, ''); d(O.XC_STACK, '堆貨', 1, 0, '', '#9a6844');
  d(O.XC_SHADE, '遮陽的布棚', 1, 0, '兩根木桿撐著一塊粗布，底下歇著等開市的貨。', '#d8bc78');
  d(O.XC_SHED, '暖棚', 1, 0, '厚棉簾的棚子。天冷就把簾子放下，人擠在裡頭烤手。', '#8a4a4a');
  d(O.XC_CHAR, '炭盆', 1, 3.4, '銅沿的炭盆，誰路過都能伸手烤一烤。', '#e8672e');
  d(O.XC_POT, '熱湯大鍋', 1, 3.2, '半人高的鐵鍋架在石灶上，從天亮滾到打烊，羊骨換了三回。', '#c8662e');
  d(O.XC_FISH, '凍魚架', 1, 0, '單狐來的魚，掛在架上就凍硬了，敲起來像木頭。', '#8fb4c8');
  d(O.XC_SNOW, '雪堆', 1, 0, '街上掃過來的雪，拍實了堆在棚邊擋風。', '#eef3f6');
  d(O.XC_COAL, '炭簍', 1, 0, '一簍一簍的黑炭，簍口蓋著草蓆。', '#3a3644');
  d(O.XC_FLAGB, '布招', 1, 0, '', '#8a3a4a'); d(O.XC_SIGNB, '暖市的牌子', 1, 0, '「暖市」。底下刻著一行小字：手凍了先烤火，再談價。', '#2a2c34');
  d(O.XC_FURS, '裘衣架', 1, 0, '架上掛著一件翻毛大裘，領口的毛有三指厚。', '#c8b090');
  d(O.XC_WLAMP, '風燈', 1, 4.4, '', '#e8b84a'); d(O.XC_SHELF, '貨架', 1, 0, '', '#8a6448');
})();

const XC_BIG = [   // 招牌上的大字
  ['#########', '...#.#...', '.#######.', '.#.#.#.#.', '.##..###.', '.#.....#.', '.#######.'],
  ['....#....', '#########', '....#....', '.#######.', '.#..#..#.', '.#..#..#.', '.#..#.##.', '....#....'],
  ['###.#####', '#.#..#.#.', '###.#####', '#.#..#...', '###.#####', '...#.###.', '..#..#.#.', '.....#.##']
];
const xcGlyph = (g, i, x, y, c) => XC_BIG[i].forEach((r, j) => { for (let k = 0; k < r.length; k++) if (r[k] === '#') R(g, c, x + k, y + j, 1, 1); });
const XC_HIDE = [ramp('#b88a5a'), ramp('#e0d0b0'), ramp('#8a8a94'), ramp('#d8944a')], XC_MUD = ramp('#c89a62'), XC_COAL = ramp('#3c3846'), XC_ICEF = ramp('#8fb4c8');
// 一張皮：四隻短腳、頸口窄，毛邊
function xcHide(q, cx, y, w, h, T) {
  const p = []; for (let j = 0; j < h; j++) p.push(j < 2 ? w * .42 | 0 : j < 4 || j > h - 4 && j < h - 1 ? w : j === h - 1 ? w * .3 | 0 : w - 3);
  p.forEach((n, j) => { const x = Math.round(cx - n / 2); R(q, T[2], x, y + j, n, 1); R(q, T[3], x, y + j, Math.max(1, n >> 2), 1); R(q, T[1], x + n - 2, y + j, 2, 1); });
  for (let i = 0; i < 5; i++) R(q, T[i & 1 ? 1 : 4], Math.round(cx - w * .25 + (i * 5) % (w * .5)), y + 4 + (i * 3) % Math.max(1, h - 7), 1, 2);
}
// 行當的小圖：0 皮 1 鹽 2 餅 3 市（西市通用）4 裘 5 湯 6 炭 7 魚
function xcMark(g, i, x, y) {
  if (i === 0) xcHide(g, x + 4, y, 8, 9, XC_HIDE[0]);
  if (i === 1) { for (const [a, b, s] of [[0, 5, 4], [4, 4, 5], [2, 1, 4]]) { R(g, '#8aa0b4', x + a, y + b, s, s); R(g, '#f6f8fa', x + a, y + b, s - 1, s - 1); } }
  if (i === 2) { ddBall(g, x + 4.5, y + 4.5, 4.4, 4.4, ramp('#e0a04a')); for (const [a, b] of [[2, 3], [5, 2], [4, 5], [6, 5], [3, 6]]) R(g, '#fff0c8', x + a, y + b, 1, 1); }
  if (i === 3) xcGlyph(g, 1, x, y + 1, '#8a2a20');
  if (i === 4) { R(g, '#a8763e', x + 1, y + 1, 7, 8); R(g, '#a8763e', x - 1, y + 2, 11, 3); R(g, '#f2e6cc', x + 2, y, 5, 2); R(g, '#f2e6cc', x + 4, y, 1, 9); R(g, '#f2e6cc', x + 1, y + 8, 7, 1); }
  if (i === 5) { ddPot(g, x + 4.5, y + 4, [9, 9, 7, 5], ramp('#d8d0c0')); R(g, '#e89a3c', x + 1, y + 4, 7, 1); for (const a of [2, 5]) { R(g, '#fff', x + a, y + 1, 1, 1); R(g, '#fff', x + a + 1, y + 2, 1, 1); } }
  if (i === 6) { ddFlm(g, x + 4, y + 7, 1, 1); R(g, '#1c1820', x + 1, y + 7, 7, 2); }
  if (i === 7) { R(g, '#cfe4ee', x + 1, y + 3, 6, 3); R(g, '#cfe4ee', x + 7, y + 2, 2, 5); R(g, OUT, x + 2, y + 4, 1, 1); }
}
// 掛在桿上的長布招：f 讓下襬擺一格
function xcBanner(g, T, trim, mark, f, H) {
  ccSh(g, 3, H - 4, 9);
  ccL(g, (q) => { ddLeg(q, 2, 2, H - 5, CCT.dk); ccLog(q, 1, 4, 14, 2, CCT.wd); });
  ccL(g, (q) => { for (let j = 0; j < 25; j++) { const s = j > 14 ? [0, 1, 0, -1][f] * (j > 20 ? 1 : (j & 1)) : 0; if (j > 21) { R(q, T[2], 4 + s, 6 + j, 3, 1); R(q, T[1], 10 + s, 6 + j, 4, 1); continue; } R(q, T[2], 4 + s, 6 + j, 10, 1); R(q, T[3], 4 + s, 6 + j, 2, 1); R(q, T[1], 13 + s, 6 + j, 1, 1); } R(q, trim, 4, 7, 10, 1); });
  R(g, '#f4e8cc', 4, 10, 10, 11); xcMark(g, mark, 5, 11);
}
// 兩腳的大招牌（32 寬）
function xcBoard(g, a, b, W, face, ink) {
  ccSh(g, 2, 37, 28);
  ccL(g, (q) => { for (const x of [4, 25]) ccCyl(q, x, 8, 3, 30, W); });
  ccL(g, (q) => { ddBox(q, 2, 9, 28, 16, W, 1); R(q, face, 4, 11, 24, 12); });
  ccL(g, (q) => { R(q, W[4], 1, 5, 30, 1); R(q, W[2], 0, 6, 32, 2); R(q, W[1], 0, 8, 32, 1); });
  xcGlyph(g, a, 6, 13, ink); xcGlyph(g, b, 17, 13, ink);
}

function buildXcSprites() {
  const W2 = (id, h, v, f, fn) => { defObj(id, 32, h, v, f, fn); OBJSPR[id].ox = 0; };
  const sn = (fn, ms, all) => { const F = (g, v, f) => { fn(g, v, f); if (all || SEASON === 3) snowCap(g.canvas, 8200 + v); }; F.sn = true; if (ms) F.ms = ms; return F; };
  /* ---------- 西市 ---------- */
  defObj(O.XC_PELTS, 16, 32, 4, 1, sn((g, v) => { ccSh(g, 0, 29, 16); ccL(g, (q) => { ddLeg(q, 0, 4, 26, CCT.wd); ddLeg(q, 14, 4, 26, CCT.wd); ccLog(q, 0, 3, 16, 2, CCT.wd); ccLog(q, 0, 25, 16, 2, CCT.wd); }); ccL(g, (q) => xcHide(q, 8, 6, 12, 18, XC_HIDE[v])); }));
  W2(O.XC_SALT, 30, 2, 1, sn((g, v) => { ccSh(g, 1, 27, 30); ccL(g, (q) => ccPlank(q, 1, 25, 30, 3, CCT.wd, 6, 3)); const s = (x, y) => ccL(g, (q) => ddSack(q, x, y, 10, 9, ramp('#ece6d6'), 1)); s(16, 16); if (v) s(9, 15); s(6, 25); s(16, 26); s(26, 25); R(g, '#fbfdff', 12, 26, 7, 1); }));
  const oven = sn((g, v, f) => { ccSh(g, 1, 35, 30);
    ccL(g, (q) => { ddPot(q, 16, 12, [12, 16, 20, 22, 24, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 26, 26, 24], XC_MUD); ccBrick(q, 2, 31, 28, 5, CCT.br, 3, 6, 8); });
    ccL(g, (q) => { ddPot(q, 16, 9, [14, 14, 12], CCT.br); }); R(g, '#2a1420', 10, 9, 12, 1); R(g, f & 1 ? '#f8b03c' : '#e8662a', 12, 9, 8, 1);
    ccArch(g, 10, 19, 12, 12, XC_MUD[0]); ccArch(g, 11, 20, 10, 11, '#2a1420'); ccFire(g, 16, 31, 8, 9, f);
    for (const [x, y] of [[4, 17], [25, 18], [5, 25], [26, 26]]) { ddBall(g, x + 1.5, y + 1.5, 2.2, 2.2, ramp('#e0a04a')); R(g, '#fff0c8', x + 1, y + 1, 1, 1); }
    ccWisp(g, 14, 8, f); ccWisp(g, 19, 7, (f + 2) % 4); }, 220); W2(O.XC_OVEN, 40, 1, 4, oven);
  const FZ = [[ramp('#c8743c'), '#f0e0c0', 0], [ramp('#4a86a0'), '#f0e8d8', 1], [ramp('#d89a38'), '#a8382c', 2], [ramp('#c8503a'), '#e8c45a', 3]];
  { const fn = sn((g, v, f) => xcBanner(g, FZ[v][0], FZ[v][1], FZ[v][2], f, 46), 320); defObj(O.XC_FLAGZ, 16, 46, 4, 4, fn); }
  W2(O.XC_SIGNZ, 42, 1, 1, sn((g) => xcBoard(g, 0, 1, CCT.rd, '#2a1c20', '#f0c860')));
  defObj(O.XC_STRAW, 16, 16, 4, 1, (g, v) => { for (let i = 0; i < 11; i++) { const x = 1 + (h2(i, v, 8205) * 11 | 0), y = 3 + (h2(i, v, 8206) * 10 | 0), l = 2 + (h2(i, v, 8207) * 3 | 0); R(g, i % 3 ? '#d8bc78' : '#b8944e', x, y, i % 4 ? l : 1, i % 4 ? 1 : l); } if (v === 3) for (let i = 0; i < 9; i++) R(g, '#f6f4ee', 3 + (h2(i, 3, 8208) * 10 | 0), 5 + (h2(i, 3, 8209) * 7 | 0), 1, 1); });
  defObj(O.XC_STACK, 16, 28, 4, 1, sn((g, v) => { ccSh(g, 0, 25, 16);
    if (v === 0) { ddWood(g, 1, 15, 11); ddWood(g, 4, 5, 9); }
    else if (v === 1) { for (const [x, y, T] of [[8, 8, DDT.po], [4, 16, DDT.py], [12, 16, DDT.po]]) ccL(g, (q) => { ddPot(q, x, y, [4, 6, 7, 7, 7, 6, 5, 4], T); R(q, CCT.cl[3], x - 2, y - 1, 4, 1); }); }
    else if (v === 2) { [[0, 20, DDT.bl], [1, 15, DDT.lq], [0, 10, DDT.yl]].forEach(([x, y, T]) => ccL(g, (q) => { ccLog(q, 1 + x, y, 13, 5, T); R(q, T[4], 1 + x, y + 1, 1, 3); R(q, CCT.cl[3], 5 + x, y, 1, 5); R(q, CCT.cl[3], 11 + x, y, 1, 5); })); }
    else { ccL(g, (q) => { ddWeave(q, 1, 14, 14, 11, DDT.st, 2); }); for (const [x, y] of [[4, 13], [8, 12], [12, 13], [6, 11], [10, 11]]) ccL(g, (q) => ddBall(q, x, y, 2.6, 2.4, DDT.gn)); } }));
  W2(O.XC_SHADE, 44, 3, 1, sn((g, v) => { const C = [['#efe0ba', '#c8503a'], ['#efe0ba', '#d89a38'], ['#efe0ba', '#3f8a90']][v]; ccSh(g, 1, 41, 30);
    ccL(g, (q) => { for (const x of [2, 28]) ddLeg(q, x, 9, 33, CCT.wd); }); R(g, 'rgba(30,20,40,.25)', 4, 17, 24, 6);
    if (v === 1) ccL(g, (q) => { for (const [x, y] of [[9, 40], [18, 41], [24, 39]]) ddSack(q, x, y, 8, 8, DDT.sk, 1); }); else if (v === 0) { ccL(g, (q) => { ccLog(q, 5, 26, 22, 2, CCT.wd); }); ccL(g, (q) => { xcHide(q, 11, 28, 9, 12, XC_HIDE[3]); xcHide(q, 21, 28, 9, 12, XC_HIDE[1]); }); } else { ddWood(g, 6, 31, 10); ddWood(g, 17, 32, 9); ddWood(g, 11, 24, 8); }
    ccL(g, (q) => { ccAwn(q, 0, 4, 32, C[0], C[1], 4); for (let i = 0; i < 32; i++) { const d = Math.round(Math.sin(i / 31 * Math.PI) * 3); R(q, ramp(((i >> 2) % 2) ? C[1] : C[0])[2], i, 10, 1, d + 2); } }); }));

  /* ---------- 暖市（一年四季壓著雪） ---------- */
  const QUI = [ramp('#8a3a4a'), ramp('#3f5a94'), ramp('#4a6a6a')];
  W2(O.XC_SHED, 46, 3, 2, sn((g, v, f) => { const T = QUI[v], cold = SEASON === 3; ccSh(g, 0, 43, 32);
    ccL(g, (q) => { ccPlank(q, 3, 12, 26, 31, CCT.dk, 5, 7); for (const x of [1, 28]) ccCyl(q, x, 8, 3, 36, CCT.dk); });
    R(g, 'rgba(16,10,24,.55)', 4, 15, 24, 27);
    if (!cold) { ddTop(g, 6, 31, 20, 7, CCT.wd); for (const x of [8, 13, 18]) ddBowl(g, x, 28, DDT.wt, '#e8a04a'); }
    R(g, f ? '#ffd878' : '#f8b850', 14, 18, 4, 5); R(g, '#fff0b4', 15, 20, 2, 2);
    ccL(g, (q) => { if (cold) { for (const x of [3, 17]) { ddQuilt(q, x, 14, 12, 27, T, [[4, 6], [6, 13], [3, 20]]); } } else for (const x of [3, 24]) { ddQuilt(q, x, 14, 5, 11, T, []); R(q, DDT.yl[3], x, 22, 5, 1); } if (!cold) ccLog(q, 3, 13, 26, 4, T); });
    ccL(g, (q) => { R(q, T[4], 1, 5, 30, 1); R(q, T[3], 0, 6, 32, 3); R(q, T[2], 0, 9, 32, 3); for (let x = 0; x < 32; x += 4) { R(q, T[1], x, 12, 3, 2); R(q, '#e8d8b8', x, 11, 4, 1); } }); }, 400, 1));
  { const fn = sn((g, v, f) => { const hot = SEASON === 3; ccSh(g, 2, 19, 12); ccL(g, (q) => { for (const x of [3, 11]) ddLeg(q, x, 14, 6, CCT.ir); ddPot(q, 8, 11, [14, 14, 12, 10, 6], DDT.br); });
    R(g, '#4a1c18', 3, 11, 10, 1); for (let i = 0; i < 5; i++) { R(g, XC_COAL[i & 1 ? 1 : 2], 3 + i * 2, 9 + (i & 1), 2, 2); if ((i + f) % 3 !== 0) R(g, (i + f) & 1 ? '#f8a03c' : '#e0562a', 3 + i * 2, 10, 1, 1); }
    if (hot) ccFire(g, 8, 11, 9, 9, f); else ccWisp(g, 8, 8, f, 'rgba(236,236,240,.4)'); }, 240); defObj(O.XC_CHAR, 16, 22, 1, 4, fn); }
  W2(O.XC_POT, 42, 1, 4, sn((g, v, f) => { ccSh(g, 1, 38, 30);
    ccL(g, (q) => { ccBrick(q, 3, 27, 26, 12, CCT.sl, 4, 7, 5); }); ccArch(g, 11, 29, 10, 10, '#1c1420'); ccFire(g, 16, 39, 8, 8, f);
    ccL(g, (q) => { ddPot(q, 16, 15, [28, 28, 26, 26, 26, 24, 24, 22, 20, 18, 14], CCT.bk); R(q, CCT.bk[4], 3, 15, 24, 1); for (const x of [0, 29]) R(q, CCT.ir[3], x, 18, 3, 2); });
    R(g, '#c8803a', 4, 16, 24, 2); R(g, '#f0c878', 6, 16, 9, 1); for (const [x, c] of [[8, '#f8f0dc'], [14, '#7fae4e'], [20, '#f8f0dc'], [24, '#d8482e']]) R(g, c, x + (f & 1), 16 + ((x + f) & 1), 2, 1);
    ccL(g, (q) => { for (let i = 0; i < 10; i++) R(q, CCT.wd[3], 22 + i * .6 | 0, 16 - i, 2, 1); });
    for (const [x, i] of [[9, 0], [15, 2], [21, 1]]) ccWisp(g, x, 13, (f + i) % 4, 'rgba(248,250,252,.75)'); }, 220));
  defObj(O.XC_FISH, 16, 32, 2, 1, sn((g, v) => { ddFrame(g, 5, 29, CCT.dk); for (const [x, h] of v ? [[2, 17], [7, 13], [11, 16]] : [[2, 14], [6, 17], [11, 14]]) { R(g, CCT.cl[2], x + 1, 7, 1, 2); ddFish(g, x, 9, h, XC_ICEF); R(g, '#f4fafd', x, 11, 1, 3); } ccIce(g, 1, 7, 14, 8213 + v); }, 0, 1));
  W2(O.XC_SNOW, 20, 3, 1, (g, v) => { ccSh(g, 1, 16, 30); const S = ramp('#dfe8ee'); ccL(g, (q) => { ddBall(q, 9 + v, 15, 9, 8, S); ddBall(q, 21, 16, 10, 7 + v, S); ddBall(q, 15, 12, 8, 7, S); R(q, 'rgba(0,0,0,0)', 0, 18, 32, 2); q.clearRect(0, 18, 32, 2); }, '#8a9cb0'); for (let i = 0; i < 9; i++) R(g, i % 3 ? '#ffffff' : '#b4c6d4', 5 + (h2(i, v, 8214) * 22 | 0), 9 + (h2(i, v, 8215) * 7 | 0), 2, 1); if (v === 1) { ccL(g, (q) => { ddLeg(q, 24, 0, 11, CCT.wd); ddBox(q, 21, 10, 8, 6, CCT.wd); }); } });
  defObj(O.XC_COAL, 16, 26, 2, 1, sn((g, v) => { ccSh(g, 0, 23, 16); if (v) { ccL(g, (q) => { for (const [x, y] of [[2, 18], [7, 18], [12, 18], [4, 14], [9, 14], [7, 10]]) ddBall(q, x + .5, y + 2, 2.8, 2.6, XC_COAL); }); return; }
    ccL(g, (q) => { for (const [x, y] of [[4, 10], [8, 9], [11, 10]]) ddBall(q, x, y, 3, 2.6, XC_COAL); }); ccL(g, (q) => ddWeave(q, 1, 11, 14, 13, DDT.st, 2)); R(g, DDT.st[1], 1, 17, 14, 1); }, 0, 1));
  const FB = [[ramp('#8a3a4a'), '#e8d8b8', 4], [ramp('#3f5a94'), '#e8b850', 5], [ramp('#4a4452'), '#d8662e', 6], [ramp('#4a6a6a'), '#e8b850', 7]];
  defObj(O.XC_FLAGB, 16, 46, 4, 4, sn((g, v, f) => xcBanner(g, FB[v][0], FB[v][1], FB[v][2], f, 46), 300, 1));
  W2(O.XC_SIGNB, 42, 1, 1, sn((g) => xcBoard(g, 2, 1, CCT.dk, '#22283a', '#f4d890'), 0, 1));
  defObj(O.XC_FURS, 16, 32, 3, 1, sn((g, v) => { const T = [ramp('#a8763e'), ramp('#7a7a86'), ramp('#e0d6c4')][v], M = v === 2 ? ramp('#8a6a4a') : ramp('#f0e4cc'); ccSh(g, 1, 29, 14); ccL(g, (q) => { ddLeg(q, 7, 3, 27, CCT.dk); R(q, CCT.dk[2], 3, 29, 10, 2); });
    ccL(g, (q) => { ddBox(q, 2, 8, 12, 17, T, 1); ddBox(q, 0, 9, 4, 11, T, 1); ddBox(q, 12, 9, 4, 11, T, 1); }); ccL(g, (q) => { ddBall(q, 8, 8, 6, 3, M); R(q, M[3], 7, 9, 2, 16); R(q, M[2], 2, 24, 12, 2); R(q, M[2], 0, 19, 4, 2); R(q, M[1], 12, 19, 4, 2); }); }));
  { const fn = sn((g, v, f) => { ccSh(g, 4, 43, 8); ccL(g, (q) => { ddLeg(q, 7, 4, 39, CCT.dk); ddPot(q, 8, 40, [4, 6, 8], CCT.sl); ccLog(q, 3, 5, 11, 2, CCT.dk); }); ddLantern(g, 12, 9, 7, 8, DDT.og, f); }, 420, 1); defObj(O.XC_WLAMP, 16, 46, 1, 4, fn); }
  /* ---------- 六間鋪子的貨架：皮、鹽、餅、裘、湯、炭 ---------- */
  defObj(O.XC_SHELF, 16, 30, 6, 1, (g, v) => {
    ccSh(g, 0, 27, 16); ddShelfBody(g, 0, 2, 16, 25, v > 2 ? CCT.dk : CCT.wd, 3, 8);
    for (let r = 0; r < 3; r++) { const by = 10 + r * 8;
      if (v === 0) { ddRoll(g, 2, by - 5, 5, XC_HIDE[r]); ddRoll(g, 6, by - 5, 5, XC_HIDE[(r + 1) % 4]); ddRoll(g, 10, by - 5, 5, XC_HIDE[(r + 2) % 4]); }
      if (v === 1) { if (r === 1) for (const x of [2, 6, 10]) { ddJar(g, x, by - 5, DDT.wt, DDT.bl[2]); } else for (const x of [4.5, 11]) ddSack(g, x, by, 6, 4, ramp('#ece6d6')); }
      if (v === 2) for (const x of [2, 6, 10]) { ddPot(g, x + 2, by - 4, [4, 5, 5, 4], ramp('#e0a04a')); R(g, '#fff0c8', x + 1, by - 3, 1, 1); R(g, '#fff0c8', x + 3, by - 2, 1, 1); }
      if (v === 3) { R(g, XC_HIDE[r][2], 2, by - 4, 5, 4); R(g, XC_HIDE[r][4], 2, by - 4, 5, 1); ddBall(g, 11, by - 2.5, 3, 2.6, XC_HIDE[(r + 2) % 4]); }
      if (v === 4) for (const x of [2, 6, 10]) r === 1 ? ddJar(g, x, by - 5, DDT.po) : ddBowl(g, x - .5, by - 3, DDT.wt, '#f0e4cc');
      if (v === 5) for (const x of [4, 8, 12]) { ddBall(g, x, by - 2.4, 2.4, 2.4, XC_COAL); R(g, XC_COAL[4], x - 1, by - 4, 1, 1); } }
  });
}
{ const b0 = buildRoadSprites; buildRoadSprites = function () { b0(); buildXcSprites(); }; }
Object.assign(BSIGN, { xc_fur: 'hide', xc_salt: 'star', xc_bing: 'ale', xc_qiu: 'hide', xc_tang: 'ale', xc_tan: 'flame' });
