'use strict';
/* V2-GC 的畫：窯首椅（物件 480）、出缺的店門上掛的「暫停營業」牌、點將台上你的位子、推舉時每位候選人頭上的票數、
 * 人物面板的三格小圖示（熟識、人情、仇）、交談時頭上的態度記號。畫法照 art.js（俯視、16×16、左上受光、不畫頂）。 */
Object.assign(O, { YBCHAIR: 480 });
ODEF[O.YBCHAIR] = { n: '窯首的椅子', b: false, s: false, l: 0, t: '窯場邊一張寬木椅，椅背刻著窯神的火紋。窯首坐在這裡看窯、議事。' };
function buildTiesSprites() {
  const wood = ['#3a2618', '#5e3e28', '#7e5638', '#a07048'], red = ['#7a2a1a', '#a8482a', '#d0683a'];
  // 窯首椅：寬木椅（椅背在北）、扶手、椅面一塊紅墊，旁邊一個小炭盆
  defObj(O.YBCHAIR, 16, 16, 1, 1, (g) => {
    R(g, 'rgba(20,16,30,.25)', 3, 14, 12, 2);
    R(g, OUT, 2, 1, 12, 13); R(g, wood[2], 3, 2, 10, 4); R(g, wood[3], 3, 2, 10, 1);   // 椅背
    for (const x of [5, 8, 11]) R(g, red[2], x, 3, 1, 2);   // 火紋
    R(g, wood[1], 3, 6, 2, 7); R(g, wood[1], 11, 6, 2, 7); R(g, wood[3], 3, 6, 1, 6);   // 扶手
    R(g, red[0], 5, 7, 6, 5); R(g, red[1], 5, 7, 6, 4); R(g, red[2], 5, 7, 3, 1);   // 紅墊
    R(g, wood[0], 3, 13, 2, 1); R(g, wood[0], 11, 13, 2, 1);
  });
}
{ const b0 = buildObjSprites; buildObjSprites = function () { b0(); buildTiesSprites(); }; }

// 「暫停營業」的牌：門楣上掛一塊木牌，紅字一豎
function tySignDraw(sx, sy, now) {
  const sw = Math.sin(now / 700) > .6 ? 1 : 0;
  R(vg, '#2a2233', sx + 7, sy - 3, 1, 3); R(vg, '#2a2233', sx + 4 + sw, sy, 8, 9); R(vg, '#c8a46a', sx + 5 + sw, sy + 1, 6, 7); R(vg, '#e0c48a', sx + 5 + sw, sy + 1, 6, 1);
  R(vg, '#a8322a', sx + 7 + sw, sy + 2, 2, 1); R(vg, '#a8322a', sx + 7 + sw, sy + 4, 2, 1); R(vg, '#a8322a', sx + 7 + sw, sy + 6, 2, 1);
}
// 推舉、考績的票數牌：候選人頭上一塊小木牌寫人數
function tyCountDraw(sx, sy, n, me) {
  const s = String(n), w = 4 + s.length * 4;
  R(vg, '#0d141a', sx + 8 - (w >> 1) - 1, sy - 1, w + 2, 9); R(vg, me ? '#f2b441' : '#e8e0c8', sx + 8 - (w >> 1), sy, w, 7);
  ctx0Digits(sx + 8 - (w >> 1) + 2, sy + 1, s);
}
const TY_DIGIT = { 0: ['###', '#.#', '#.#', '#.#', '###'], 1: ['.#.', '##.', '.#.', '.#.', '###'], 2: ['###', '..#', '###', '#..', '###'], 3: ['###', '..#', '.##', '..#', '###'], 4: ['#.#', '#.#', '###', '..#', '..#'],
  5: ['###', '#..', '###', '..#', '###'], 6: ['###', '#..', '###', '#.#', '###'], 7: ['###', '..#', '..#', '.#.', '.#.'], 8: ['###', '#.#', '###', '#.#', '###'], 9: ['###', '#.#', '###', '..#', '###'] };
function ctx0Digits(x, y, s) { [...s].forEach((c, i) => TY_DIGIT[c].forEach((r, j) => { for (let k = 0; k < 3; k++) if (r[k] === '#') R(vg, '#2a2233', x + i * 4 + k, y + j, 1, 1); })); }

// 頭上的態度：老交情一顆心、熟人一個笑、嫌隙一撇、結怨青筋、血仇一個紅叉
Object.assign(GLYPH, {
  ty_old: [['.#.#.', '#####', '#####', '.###.', '..#..'], '#f08a9a'],
  ty_known: [['#...#', '.....', '#...#', '.###.'], '#f2c94d'],
  ty_rift: [['.....', '#####', '.....'], '#a9b3b8'],
  ty_feud: [['#.#', '.#.', '#.#', '.#.'], '#f0a04b'],
  ty_blood: [['#...#', '.#.#.', '..#..', '.#.#.', '#...#'], '#ff4a3a']
});

// 人物面板的三格小圖示（12×12，放大兩倍）：熟識＝兩隻手握著、人情＝一串紅繩錢、仇＝一把斜刀
const TY_ICON = {};
function tyIcon(k, on) {
  const key = k + (on ? 1 : 0); if (TY_ICON[key]) return TY_ICON[key];
  const [c, g] = mkc(12, 12), dim = (col) => (on ? col : '#4a5560');
  if (k === 'f') { R(g, OUT, 1, 4, 10, 5); R(g, dim('#e0b48a'), 2, 5, 4, 3); R(g, dim('#c8946a'), 6, 5, 4, 3); R(g, dim('#f0cca0'), 2, 5, 4, 1); R(g, OUT, 6, 5, 1, 3); R(g, dim('#5a7aa8'), 0, 5, 1, 3); R(g, dim('#8a5a3a'), 11, 5, 1, 3); }
  if (k === 'q') { R(g, dim('#c8322a'), 5, 0, 2, 12); for (const y of [2, 6]) { R(g, OUT, 3, y, 6, 3); R(g, dim('#e8c060'), 4, y, 4, 2); R(g, dim('#fff0a0'), 4, y, 2, 1); R(g, OUT, 6, y + 1, 1, 1); } R(g, dim('#c8322a'), 4, 10, 4, 2); }
  if (k === 'c') { for (let i = 0; i < 9; i++) { R(g, OUT, 1 + i, 9 - i, 2, 2); R(g, dim('#d8dde2'), 2 + i, 9 - i, 1, 1); } R(g, dim('#ff4a3a'), 9, 1, 2, 1); R(g, OUT, 1, 9, 3, 3); R(g, dim('#8a5a3a'), 1, 10, 2, 2); R(g, dim('#c8a050'), 3, 8, 2, 2); }
  return (TY_ICON[key] = c.toDataURL());
}
// 腳印記號（推舉時你的位子、點將台上百夫長站的地方）
function tyFootDraw(sx, sy, col) { for (const [x, y] of [[4, 4], [9, 7]]) { R(vg, 'rgba(0,0,0,.3)', sx + x, sy + y + 1, 3, 5); R(vg, col, sx + x, sy + y, 3, 4); R(vg, col, sx + x, sy + y + 5, 3, 1); } }
// 每格畫面：出缺的店門掛牌、場面裡候選人頭上的票數、你該站的位子
{ const FX0 = stirFx; stirFx = function (now, x0, y0, x1, y1) {
  FX0(now, x0, y0, x1, y1); if (!S || !S.npc || typeof tyVacant !== 'function') return;
  const vis = (x, y) => x >= x0 - 1 && x <= x1 + 1 && y >= y0 - 2 && y <= y1 + 1, at = (x, y) => [x * 16 - camx, y * 16 - camy];
  if (townHere()) for (const b of BLD) { if (!b.id || !bldOn(b) || !tyVacant(b.id)) continue; for (const [x, y, d] of b.doors) if (!d.inner && vis(x, y)) { const [sx, sy] = at(x, y); tySignDraw(sx, sy, now); } }
  const sc = S.seatp && S.seatp.scene;
  if (sc && sc.map === mapId()) {
    if (sc.me && vis(sc.me[0], sc.me[1])) { const [sx, sy] = at(sc.me[0], sc.me[1]); tyFootDraw(sx, sy, '#f2b441'); }
    if (sc.heads) sc.cs.forEach((c, i) => { const [x, y] = sc.at[i]; if (vis(x, y)) { const [sx, sy] = at(x, y); tyCountDraw(sx, sy - 22, sc.heads[i], c.k === 'me'); } });
  }
  if (S.seatp && S.seatp.seat === 'np_han' && mapId() === 'guandao' && vis(75, 9)) { const [sx, sy] = at(75, 9); tyFootDraw(sx, sy, '#e8e0c8'); }
}; }
