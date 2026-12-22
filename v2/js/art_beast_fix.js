'use strict';
/* 第 44 批 4E 的畫：野外的寵物三種（貂、猴、鷹）的走、坐、睡、頭像，牠們的詞綴圖示（12×12），說明頁「元素」那張表的小圖。
 * 畫法照 art_pet.js（16×16、方塊拼身體、外框 pwShape）；野外沒套住時借 ZQ_WSPR（tame.js 畫野外那一隻、馴服小遊戲都讀它）。規則在 beast_fix.js。 */

// 毛色：欄位照 PW_FUR（a 底、A 暗、b 亮、w 臉與肚子、e 眼睛）；h 鷹的頭色
const SY_FUR = {
  diao: [{ n: '褐', a: '#8a5a32', A: '#5e3a1e', b: '#a87444', w: '#e8d4b0', e: '#1a1210' },
    { n: '黑', a: '#3a302c', A: '#26201c', b: '#544640', w: '#d8c8a8', e: '#e8c060' },
    { n: '雪', a: '#ece8e0', A: '#c4bcb0', b: '#fffcf4', w: '#fffcf4', e: '#1a1210' }],
  hou: [{ n: '黃', a: '#9a6a3a', A: '#6e4a26', b: '#b8844c', w: '#e8c0a0', e: '#1a1210' },
    { n: '灰', a: '#7a7670', A: '#56524e', b: '#98948c', w: '#e0c4b0', e: '#1a1210' },
    { n: '金', a: '#d0962e', A: '#a0701e', b: '#ecb850', w: '#f0d0b0', e: '#1a1210' }],
  ying: [{ n: '褐', a: '#6a4a2a', A: '#4a321c', b: '#8a643a', w: '#c8a878', h: '#7a5a34', e: '#f0c030' },
    { n: '黑', a: '#2e2a2a', A: '#1c1a1a', b: '#4a4444', w: '#8a8078', h: '#3a3434', e: '#f0c030' },
    { n: '白頭', a: '#5a4028', A: '#3e2c1a', b: '#7a5a38', w: '#c8a878', h: '#f0ece0', e: '#f0c030' }]
};
const SY_BEAK = '#e8b830';

/* ---------- 貂：長身子、短腿、蓬尾巴 ---------- */
function syDiaoSide(g, F, f, col) {
  pwShadow(g, 2, 13);
  const leg = (x, up) => [x, 12, 1, up ? 1 : 2, F.A];
  pwShape(g, [[4, 9, 10, 3, F.a], [2, 8, 3, 3, F.a], [1, 9, 1, 2, F.w], f ? [14, 6, 2, 4, F.a] : [14, 7, 2, 4, F.a], leg(5, f), leg(7, !f), leg(11, !f), leg(13, f)]);
  R(g, F.b, 5, 9, 8, 1); R(g, F.w, 5, 11, 8, 1); R(g, F.A, 14, f ? 6 : 7, 2, 1);
  R(g, OUT, 3, 7, 1, 1); R(g, F.e, 3, 9, 1, 1); R(g, OUT, 1, 9, 1, 1);
  if (col) R(g, col, 5, 9, 1, 3);
}
function syDiaoDown(g, F, f, col) {
  pwShadow(g, 5, 7);
  pwShape(g, [[6, 5, 4, 3, F.a], [6, 8, 4, 5, F.a], [6, 13, 1, f ? 1 : 2, F.A], [9, 13, 1, f ? 2 : 1, F.A], [10, 11, 3, 2, F.a]]);
  R(g, OUT, 5, 4, 1, 1); R(g, OUT, 10, 4, 1, 1); R(g, F.w, 7, 7, 2, 1); R(g, F.w, 7, 9, 2, 3);
  R(g, F.e, 6, 6, 1, 1); R(g, F.e, 9, 6, 1, 1); R(g, OUT, 7, 7, 2, 1);
  if (col) R(g, col, 6, 8, 4, 1);
}
function syDiaoUp(g, F, f, col) {
  pwShadow(g, 5, 7);
  pwShape(g, [[6, 3, 4, 3, F.a], [6, 6, 4, 6, F.a], [6, 12, 1, f ? 1 : 2, F.A], [9, 12, 1, f ? 2 : 1, F.A], [f ? 7 : 8, 12, 2, 3, F.a]]);
  R(g, OUT, 5, 2, 1, 1); R(g, OUT, 10, 2, 1, 1); R(g, F.b, 7, 6, 2, 5); R(g, F.A, f ? 7 : 8, 14, 2, 1);
  if (col) R(g, col, 6, 6, 4, 1);
}
function syDiaoSit(g, F, f, col) {   // 後腳站起來張望
  pwShadow(g, 4, 8);
  pwShape(g, [[6, 6, 4, 7, F.a], [6, 2, 4, 4, F.a], [10, 11, 4, 2, F.a], [6, 13, 1, 1, F.A], [9, 13, 1, 1, F.A]]);
  R(g, OUT, 5, 1, 1, 1); R(g, OUT, 10, 1, 1, 1); R(g, F.w, 7, 4, 2, 2); R(g, F.w, 7, 7, 2, 5);
  R(g, F.e, 6, 3, 1, 1); R(g, F.e, 9, 3, 1, 1); R(g, OUT, 7, 4, 2, 1);
  R(g, F.A, 7, 8, 1, 1); R(g, F.A, 8, 8, 1, 1);   // 縮在胸前的前爪
  R(g, F.A, 13, f ? 11 : 12, 1, 1);
  if (col) R(g, col, 6, 6, 4, 1);
}
function syDiaoFace(g, F, col) {
  pwShape(g, [[3, 5, 10, 8, F.a], [5, 13, 6, 1, F.a]]);
  R(g, OUT, 3, 3, 2, 2); R(g, F.A, 3, 4, 2, 1); R(g, OUT, 11, 3, 2, 2); R(g, F.A, 11, 4, 2, 1);
  R(g, F.b, 4, 5, 8, 1); R(g, F.w, 5, 9, 6, 4);
  R(g, F.e, 5, 7, 2, 2); R(g, F.e, 9, 7, 2, 2); R(g, '#fff', 5, 7, 1, 1); R(g, '#fff', 9, 7, 1, 1);
  R(g, OUT, 7, 9, 2, 1); R(g, OUT, 7, 11, 2, 1);
  if (col) R(g, col, 5, 14, 6, 1);
}

/* ---------- 猴：圓臉、彎腰、捲尾巴 ---------- */
function syHouSide(g, F, f, col) {
  pwShadow(g, 3, 10);
  pwShape(g, [[6, 7, 5, 4, F.a], [3, 4, 5, 5, F.a], [6, 11, 1, f ? 2 : 3, F.A], [10, 11, 1, f ? 3 : 2, F.A], [4, 9, 1, f ? 3 : 4, F.A], [11, 4, 1, 6, F.a], [12, f ? 2 : 3, 2, 1, F.a]]);
  R(g, F.w, 3, 6, 3, 3); R(g, F.b, 7, 7, 3, 1); R(g, OUT, 6, 4, 1, 1);
  R(g, F.e, 4, 6, 1, 1); R(g, OUT, 3, 8, 1, 1);
  if (col) R(g, col, 6, 8, 1, 2);
}
function syHouDown(g, F, f, col) {
  pwShadow(g, 4, 8);
  pwShape(g, [[5, 2, 6, 5, F.a], [5, 7, 6, 5, F.a], [4, 8, 1, f ? 3 : 4, F.A], [11, 8, 1, f ? 4 : 3, F.A], [6, 12, 1, f ? 1 : 2, F.A], [9, 12, 1, f ? 2 : 1, F.A], [4, 4, 1, 2, F.w], [11, 4, 1, 2, F.w]]);
  R(g, F.w, 6, 4, 4, 3); R(g, F.w, 7, 8, 2, 3);
  R(g, F.e, 6, 4, 1, 1); R(g, F.e, 9, 4, 1, 1); R(g, OUT, 7, 6, 2, 1);
  if (col) R(g, col, 5, 7, 6, 1);
}
function syHouUp(g, F, f, col) {
  pwShadow(g, 4, 8);
  pwShape(g, [[5, 2, 6, 5, F.a], [5, 7, 6, 5, F.a], [4, 8, 1, 3, F.A], [11, 8, 1, 3, F.A], [6, 12, 1, f ? 1 : 2, F.A], [9, 12, 1, f ? 2 : 1, F.A], [12, 6, 1, 6, F.a], [13, f ? 5 : 6, 1, 2, F.a]]);
  R(g, F.b, 6, 3, 4, 1); R(g, F.A, 7, 8, 2, 3);
  if (col) R(g, col, 5, 7, 6, 1);
}
function syHouSit(g, F, f, col) {   // 蹲著抓癢
  pwShadow(g, 3, 10);
  pwShape(g, [[5, 8, 6, 4, F.a], [5, 3, 6, 5, F.a], [4, 4, 1, 2, F.w], [11, 4, 1, 2, F.w], [11, 11, 3, 1, F.a], [13, 9, 1, 2, F.a], [f ? 3 : 4, f ? 4 : 8, 1, 3, F.A]]);
  R(g, F.w, 6, 5, 4, 3); R(g, F.w, 7, 9, 2, 2); R(g, F.A, 5, 11, 6, 1);
  R(g, F.e, 6, 5, 1, 1); R(g, F.e, 9, 5, 1, 1); R(g, OUT, 7, 7, 2, 1);
  if (col) R(g, col, 5, 8, 6, 1);
}
function syHouFace(g, F, col) {
  pwShape(g, [[3, 2, 10, 11, F.a], [1, 6, 2, 3, F.w], [13, 6, 2, 3, F.w]]);
  R(g, F.w, 4, 5, 8, 7); R(g, F.a, 7, 5, 2, 2); R(g, F.b, 4, 2, 8, 1);
  R(g, F.e, 5, 6, 2, 2); R(g, F.e, 9, 6, 2, 2); R(g, '#fff', 5, 6, 1, 1); R(g, '#fff', 9, 6, 1, 1);
  R(g, OUT, 7, 9, 1, 1); R(g, OUT, 8, 9, 1, 1); R(g, OUT, 6, 11, 4, 1);
  if (col) R(g, col, 5, 13, 6, 1);
}

/* ---------- 鷹：勾嘴、收著的翅膀、黃腳 ---------- */
function syYingSide(g, F, f, col) {
  pwShadow(g, 4, 9);
  pwShape(g, [[6, 5, 5, 7, F.a], [4, 3, 4, 3, F.h || F.a], [11, 9, 3, 3, F.A]]);
  R(g, OUT, 2, 4, 2, 2); R(g, SY_BEAK, 3, 4, 1, 2); R(g, SY_BEAK, 2, 5, 1, 1);   // 勾嘴
  R(g, F.A, 8, 6, 4, 5); R(g, F.b, 8, 6, 3, 1); R(g, F.w, 6, 8, 2, 3);
  R(g, F.e, 5, 4, 1, 1);
  R(g, SY_BEAK, 7, 12, 1, f ? 1 : 2); R(g, SY_BEAK, 9, 12, 1, f ? 2 : 1);
  if (col) R(g, col, 6, 6, 1, 2);
}
function syYingDown(g, F, f, col) {
  pwShadow(g, 4, 8);
  pwShape(g, [[6, 2, 4, 4, F.h || F.a], [5, 6, 6, 6, F.a], [3, 6, 2, f ? 4 : 5, F.A], [11, 6, 2, f ? 4 : 5, F.A]]);
  R(g, SY_BEAK, 7, 5, 2, 1); R(g, OUT, 7, 6, 2, 1); R(g, F.w, 6, 7, 4, 4);
  R(g, F.e, 6, 3, 1, 1); R(g, F.e, 9, 3, 1, 1);
  R(g, SY_BEAK, 6, 12, 1, 2); R(g, SY_BEAK, 9, 12, 1, 2);
  if (col) R(g, col, 5, 6, 6, 1);
}
function syYingUp(g, F, f, col) {
  pwShadow(g, 4, 8);
  pwShape(g, [[6, 2, 4, 4, F.h || F.a], [5, 6, 6, 6, F.a], [3, 6, 2, 5, F.A], [11, 6, 2, 5, F.A], [6, 12, 4, f ? 2 : 3, F.A]]);
  R(g, F.b, 6, 7, 4, 1); R(g, F.A, 7, 8, 2, 3);
  if (col) R(g, col, 5, 6, 6, 1);
}
function syYingSit(g, F, f, col) {   // 張一下翅膀
  pwShadow(g, 3, 10);
  pwShape(g, [[6, 2, 4, 4, F.h || F.a], [5, 6, 6, 6, F.a], f ? [1, 4, 4, 4, F.A] : [3, 6, 2, 5, F.A], f ? [11, 4, 4, 4, F.A] : [11, 6, 2, 5, F.A]]);
  R(g, SY_BEAK, 7, 5, 2, 1); R(g, OUT, 7, 6, 2, 1); R(g, F.w, 6, 7, 4, 4);
  R(g, F.e, 6, 3, 1, 1); R(g, F.e, 9, 3, 1, 1);
  R(g, SY_BEAK, 6, 12, 1, 2); R(g, SY_BEAK, 9, 12, 1, 2);
  if (col) R(g, col, 5, 6, 6, 1);
}
function syYingFace(g, F, col) {
  pwShape(g, [[4, 2, 8, 10, F.h || F.a], [5, 12, 6, 2, F.a]]);
  R(g, F.b, 5, 2, 6, 1);
  R(g, OUT, 4, 5, 3, 3); R(g, F.e, 5, 6, 1, 1); R(g, OUT, 9, 5, 3, 3); R(g, F.e, 10, 6, 1, 1);
  R(g, OUT, 6, 8, 4, 5); R(g, SY_BEAK, 7, 8, 2, 3); R(g, SY_BEAK, 7, 11, 1, 1);
  if (col) R(g, col, 5, 14, 6, 1);
}
// 睡：縮成一團（貂捲尾巴；猴抱膝；鷹把頭埋進翅膀）
function sySleep(kind) {
  return (g, F, f, col) => {
    pwShadow(g, 3, 10); const up = f ? 0 : 1;
    if (kind === 'diao') { pwShape(g, [[4, 9 + up, 9, 4 - up, F.a], [3, 11, 3, 2, F.a]]); R(g, F.b, 5, 9 + up, 7, 1); R(g, F.A, 9, 11, 4, 2); R(g, OUT, 4, 11, 1, 1); }
    else if (kind === 'hou') { pwShape(g, [[5, 7 + up, 6, 6 - up, F.a], [5, 4 + up, 6, 4, F.a], [11, 12, 3, 1, F.a]]); R(g, F.w, 6, 6 + up, 4, 2); R(g, OUT, 6, 6 + up, 1, 1); R(g, OUT, 9, 6 + up, 1, 1); R(g, F.A, 5, 10, 6, 1); }
    else { pwShape(g, [[5, 5 + up, 6, 7 - up, F.a], [6, 4 + up, 3, 2, F.h || F.a]]); R(g, F.A, 5, 6 + up, 6, 3); R(g, F.b, 6, 6 + up, 4, 1); R(g, SY_BEAK, 6, 12, 1, 2); R(g, SY_BEAK, 9, 12, 1, 2); }
    if (col) R(g, col, 6, 10, 1, 2);
  };
}
const SY_DRAW = {
  diao: { side: syDiaoSide, down: syDiaoDown, up: syDiaoUp, sit: syDiaoSit, sleep: sySleep('diao'), face: syDiaoFace },
  hou: { side: syHouSide, down: syHouDown, up: syHouUp, sit: syHouSit, sleep: sySleep('hou'), face: syHouFace },
  ying: { side: syYingSide, down: syYingDown, up: syYingUp, sit: syYingSit, sleep: sySleep('ying'), face: syYingFace }
};
// pwSpr 只畫得出貓狗的睡相與臉：有自己的 sleep、face 就換掉
{ const S0 = pwSpr; pwSpr = function (kind, c, col) {
  const key = kind + c + (col ? 1 : 0), fresh = !PW_SPR[key], out = S0.apply(this, arguments), D = SY_DRAW[kind];
  if (fresh && D) {
    const F = SY_FUR[kind][c] || SY_FUR[kind][0], cc = col ? PW_RED : null;
    out.sleep = [0, 1].map(f => { const [cv, g] = mkc(16, 16); D.sleep(g, F, f, cc); return cv; });
    { const [cv, g] = mkc(16, 16); D.face(g, F, cc); out.face = cv; }
  }
  return out;
}; }
// 剪影的頭像（貓狗攤「野外的」那一排，沒見過的）
const SY_SIL = {};
function syFaceURL(kind, sil) {
  if (!sil) return pwFaceURL(kind, 0, 0);
  if (SY_SIL[kind]) return SY_SIL[kind];
  const [cv, g] = mkc(64, 64); g.imageSmoothingEnabled = false; g.drawImage(pwSpr(kind, 0, 0).face, 0, 0, 64, 64);
  g.globalCompositeOperation = 'source-in'; R(g, '#4a5a66', 0, 0, 64, 64);
  return (SY_SIL[kind] = cv.toDataURL());
}
// 野外那一隻、馴服小遊戲：借 tame.js 的 ZQ_WSPR（24×21，0 朝左、1 朝右；兩步）
function syWildSpr(kind) {
  const s = pwSpr(kind, 0, 0);
  ZQ_WSPR[kind] = [0, 1].map(d => [0, 1].map(f => { const [cv, g] = mkc(24, 21); if (d) { g.translate(24, 0); g.scale(-1, 1); } g.drawImage(s.side[f], 4, 5); return cv; }));
}

/* ---------- 詞綴圖示（12×12，色盤照 PW_ICP） ---------- */
Object.assign(PW_ICONS, {
  pwa_sy_nj: ['............', '....oooo....', '...owwwwo...', '...owwwwo...', '..orrrrrro..', '.orprprprro.', '..orrrrrro..', '.....orro...', '.....orpo...', '.....orro...', '......oo....', '............'],
  pwa_sy_xx: ['.....c......', '..c..c..c...', '...c.c.c....', '....ccc.....', '.ccccwcccc..', '....ccc.....', '...c.c.c.oo.', '..c..c..obbo', '.....c...oo.', '......oo....', '.....obbo...', '......oo....'],
  pwa_sy_tun: ['............', '....oooo....', '...oyyyyo...', '..oooooooo..', '..obbbbbbo..', '.obbYbbYbbo.', '.obbbbbbbbo.', '.obYbbbbYbo.', '.obbbbbbbbo.', '..obbbbbbo..', '...oooooo...', '............'],
  pwa_sy_zd: ['............', '.ooooo......', 'ogggggo.....', '.ooo.ogo....', '.....oBo....', '......oBo...', '.......oBo..', '....oo..oBo.', '...occo..oo.', '..occcco....', '...occo.....', '....oo......'],
  pwa_sy_zg: ['............', '......oo....', '.....oGo....', '....oGGo....', '...ooooo....', '..orrrrro...', '.orprrrrro..', '.orprrrrro..', '.orrrrrrro..', '..orrrrro...', '...ooooo....', '............'],
  pwa_sy_xy: ['............', '.oooo..oooo.', '.owwwo.owwo.', '.owkwo.owwo.', '.owwwo.owko.', '.owkwo.owwo.', '.owwwo.owwo.', '.oooo..oooo.', '...o....o...', '....o..o....', '.....oo.....', '............'],
  pwa_sy_wf: ['............', '............', '....oooo....', '..oowwwwoo..', '.owwwkkwwwo.', 'owwwkuukwwwo', '.owwwkkwwwo.', '..oowwwwoo..', '....oooo....', '..oGGo.oGo..', '.oGGGGoGGGo.', 'oGGGGGGGGGGo'],
  pwa_sy_fb: ['............', '.....oo.....', '....oyyo....', '...ooooo....', '..obbbbbo...', '.obbbbbbbo..', '.obbyyybbo..', '.obbyYybbo..', '.obbyyybbo..', '.obbbbbbbo..', '..ooooooo...', '............'],
  pwa_sy_yy: ['............', '............', '..oooooooo..', '.oyyyyyyyyo.', 'oyyyooooyyyo', 'oyyokkkkoyyo', 'oyyokwkkoyyo', 'oyyyooooyyyo', '.oyyyyyyyyo.', '..oooooooo..', '............', '............'],
  pwa_sy_fc: ['.....oo.....', '....owwo....', '....owwo....', '....owwo....', '....owwo....', '....owwo....', '.oo.owwo.oo.', '.oyoowwooyo.', '..oyywwyyo..', '...oyyyyo...', '....oyyo....', '.....oo.....'],
  pwa_sy_bx: ['............', '.oooooooooo.', 'owwwwwwwwwwo', 'owkkkkwkkkwo', 'owwwwwwwwwwo', 'owkkwkkkkwwo', 'owwwwwwwwwwo', 'owkkkkwkkwwo', 'owwwwwwwwwwo', '.oooooooooo.', '..or........', '..orr.......'],
  pwa_sy_xt: ['............', 'o..........o', 'oo........oo', 'obo......obo', 'obbo.oo.obbo', 'obbbobbobbbo', '.obbbbbbbbo.', '..obbbbbbo..', '...oowwoo...', '.....oo.....', '............', '............']
});
// 說明頁「元素」那張表的小圖（12×12）：草、水面、雨、加號
const SY_HPIC = {
  grass: ['............', '..G...G.....', '..G..GG..G..', '.GG..G..GG..', '.G..GG..G...', '.GG.G..GG.G.', '..GGG..G..GG', '..G.GGGG.GG.', '.GG..GG..G..', 'BBBBBBBBBBBB', 'BbBBbBBbBBbB', '............'],
  water: ['............', '............', 'uuuuuuuuuuuu', 'ucuuuuucuuuu', 'uuuuuuuuuuuu', 'uuuucuuuuucu', 'uuuuuuuuuuuu', 'ucuuuuuucuuu', 'uuuuuuuuuuuu', 'uuuuucuuuuuu', 'uuuuuuuuuuuu', '............'],
  rain: ['............', '...gggg.....', '..gwwwwg....', '.gwwwwwwgg..', '.gwwwwwwwwg.', '..gggggggg..', '..u..u..u...', '.u..u..u....', '............', '...u..u..u..', '..u..u..u...', '............'],
  plus: ['............', '....oooo....', '....owwo....', '....owwo....', '.oooowwoooo.', '.owwwwwwwwo.', '.owwwwwwwwo.', '.oooowwoooo.', '....owwo....', '....owwo....', '....oooo....', '............']
};
const SY_HPU = {};
function syHpIco(k) { if (SY_HPU[k]) return SY_HPU[k]; const [c, g] = mkc(12, 12); PX(g, SY_HPIC[k], PW_ICP, 0, 0); return (SY_HPU[k] = c.toDataURL()); }
