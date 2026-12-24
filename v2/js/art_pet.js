'use strict';
/* 第 44 批 4B 寵物的畫：狗、貓各三種毛色（側身、朝下、朝上各站一格走四格，坐、睡各兩格，被摸一格）、頭像、頭上的心與小烏雲、
 * 詞綴圖示（狗八、貓八、小毛病四，12×12）、頭上按鈕的小圖、貓狗販的攤子（O.PW_STALL 8030）。規則在 pet.js。
 * 畫法照 art.js：16×16、外框 OUT；身體用字串一塊一塊拼，外框由 cbPaint 描（art_beast2.js）。主人養的戴紅項圈，流浪的沒有。 */
Object.assign(O, { PW_STALL: 8030 });
ODEF[O.PW_STALL] = { n: '貓狗攤', b: true, s: false, l: 0, t: '' };

// 毛色：a 底、A 暗、b 亮、w 口鼻與肚子、s 花紋色、st 花紋（spot 斑塊、stripe 虎斑）、e 眼睛
const PW_FUR = {
  dog: [{ n: '黃', a: '#c9955a', A: '#9a6c3c', b: '#e0b47a', w: '#f0dcb8', e: '#241a14' },
    { n: '黑', a: '#3a3434', A: '#262224', b: '#55504e', w: '#e8e0d4', e: '#f0c060' },
    { n: '花', a: '#ece2d0', A: '#c4b49c', b: '#fbf6ec', w: '#fbf6ec', s: '#8a5a3a', st: 'spot', e: '#241a14' }],
  cat: [{ n: '橘', a: '#d8873a', A: '#a85e22', b: '#eeaa5e', w: '#f6e2c4', s: '#a85e22', st: 'stripe', e: '#5a8a2a' },
    { n: '黑', a: '#2e2a30', A: '#1c1a20', b: '#48444c', w: '#48444c', e: '#e8c840' },
    { n: '三花', a: '#f0e8da', A: '#c8bca8', b: '#fffaf0', w: '#fffaf0', s: '#d8873a', st: 'spot', e: '#3a6a8a' }]
};
// 戴了銅鈴項圈（pwSpr 的 col 給 2）
const XM_GOLD = '#f4c22e';
const PW_RED = '#c83a2a', PW_PINK = '#e89aa8';

const pwShadow = (g, x, w) => { R(g, 'rgba(20,16,30,.22)', x + 1, 14, w - 2, 1); R(g, 'rgba(20,16,30,.28)', x, 15, w, 1); };

/* ---------- 每一面畫在 16×16 的格子上（字母、外框、腿照 art_beast2.js 的 cbPut、cbQuad）：
 * 0–3 由 A 暗、a 底、b 亮推；w 口鼻與肚子、s 花紋、e 眼、h 眼裡的亮點、p 粉、k 鼻、C 項圈（流浪的沒有，畫成毛色） ---------- */
const pwLetters = (F, col) => ({ 0: cbRamp(F.A)[1], 1: F.A, 2: F.a, 3: F.b, 4: cbRamp(F.b)[3], w: F.w, W: cbRamp(F.w)[1], s: F.s || F.A, e: F.e, h: '#fffdf6', o: OUT, p: PW_PINK, k: '#241a20', r: '#e06a70', C: col || F.a, y: '#f0b838', Y: '#b87c20', H: F.h || F.a, I: F.h ? cbRamp(F.h)[3] : F.b, J: F.h ? cbRamp(F.h)[1] : F.A });
// 花紋：只蓋在毛上（不蓋眼鼻與外框）；st 有就畫、沒有跳過
function pwCoat(G, F, spot, stripe) {
  const L = F.st === 'spot' ? spot : F.st === 'stripe' ? stripe : null; if (!L) return;
  for (const [x, y, w = 1, h = 1] of L) for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if ('1234w'.includes(G.c[j * 16 + i] || '-')) cbSet(G, i, j, 's');
}
const pwUp1 = (G) => { G.c = G.c.slice(16).concat(new Array(16).fill('')); };   // 四足的零件腳底在第 14 列，寵物往上一格留給影子
const PW_STEP = { w0: [0, 0], w1: [1, 0], w2: [0, 0], w3: [0, 1] };   // 正面、背面走路：左右腳輪流抬
function pwLegs(G, x0, x1, y, pose, ft) { const u = PW_STEP[pose] || [0, 0]; [x0, x1].forEach((x, i) => { for (let j = y; j < 14 - u[i]; j++) { cbSet(G, x, j, j === 13 - u[i] ? ft || '2' : '2'); cbSet(G, x + 1, j, '1'); } }); }

/* ----- 狗：垂耳、寬吻、尾巴翹著 ----- */
const PW_DOGH = ['..333322..', '.13333221.', '1133222211', '11e2222e11', '1122ww2211', '.12wkkw21.', '..2wwww2..'];
function pwDogSide(G, F, pose) {
  cbQuad(G, Object.assign({}, CB.dog, { over: null, top(H, q, dx, dy) { if (q !== 'z0') { cbSet(H, 8, 8 + dy, 'C'); cbSet(H, 9, 8 + dy, 'C'); cbSet(H, 10, 8 + dy, 'C'); } } }), pose);
  pwCoat(G, F, [[5, 7, 3, 3], [9, 3, 2, 2]]); pwUp1(G);
}
function pwDogDown(G, F, pose) {
  cbPut(G, pose === 'w1' || pose === 'w2' ? ['.33', '.2.'] : ['33.', '.2.'], 11, 8);
  cbPut(G, ['..CCCC..', '.32ww21.', '.32ww21.', '.2wwww1.'], 4, 8); pwLegs(G, 5, 9, 12, pose, 'w'); cbPut(G, PW_DOGH, 3, 1);
  pwCoat(G, F, [[9, 1, 2, 3], [5, 10, 2, 2]]);
}
function pwDogUp(G, F, pose) {
  pwLegs(G, 5, 9, 11, pose, 'w'); cbPut(G, ['..CCCC..', '.332221.', '.322221.', '.222211.', '..2211..'], 4, 7);
  cbPut(G, ['..333322..', '.13332221.', '1133322211', '1132222211', '1122222211', '.12222221.', '...2222...'], 3, 1);
  cbPut(G, pose === 'w1' || pose === 'w2' ? ['.33', '33.', '2..'] : ['33.', '.33', '.2.'], 7, 8); pwCoat(G, F, [[5, 2, 3, 2], [8, 10, 2, 2]]);
}
function pwDogSit(G, F, pose) {
  const f = pose === 's1', pat = pose === 'pat';
  cbPut(G, f || pat ? ['..3', '.33', '22.'] : ['...', '.33', '222'], 11, f || pat ? 9 : 10);
  cbPut(G, ['..CCCC..', '.32ww21.', '332ww221', '332ww221', '3wwwwww1', '.w1..w1.'].slice(0, 5), 4, 8); cbSet(G, 6, 13, 'w'); cbSet(G, 9, 13, 'w'); cbSet(G, 7, 13, '1'); cbSet(G, 8, 13, '1'); cbPut(G, ['22'], 4, 13); cbPut(G, ['21'], 10, 13);
  cbPut(G, pat ? PW_DOGH.map((r, i) => i === 3 ? '1200220021' : i === 6 ? '..2wrrw2..' : r) : PW_DOGH.map((r, i) => i === 6 && f ? '..2wrww2..' : r), 3, 1);
  pwCoat(G, F, [[9, 1, 2, 3], [5, 10, 2, 2]]);
}
/* ----- 貓：尖耳、圓臉、長尾 ----- */
const PW_CATH = ['3......2', '33....22', '3p3322p2', '33222222', '2e2222e2', '22wppw21', '.2wwww1.'];
function pwCatSide(G, F, pose) {
  cbQuad(G, Object.assign({}, CB.cat, { over: null, top(H, q, dx, dy) { if (q !== 'z0') { cbSet(H, 9, 9 + dy, 'C'); cbSet(H, 10, 9 + dy, 'C'); cbSet(H, 11, 9 + dy, 'C'); } } }), pose);
  pwCoat(G, F, [[5, 8, 3, 2], [9, 5, 2, 2]], [[5, 8, 1, 2], [7, 8, 1, 2], [9, 9, 1, 2], [2, 5], [2, 7], [3, 7], [11, 6]]); pwUp1(G);
}
function pwCatTail(G, f, y) { cbPut(G, f ? ['.3', '.3', '32', '2.'] : ['3.', '32', '.2', '2.'], 11, y); }
function pwCatDown(G, F, pose) {
  pwCatTail(G, pose === 'w1' || pose === 'w2', 6); cbPut(G, ['..CCCC..', '.32ww21.', '.32ww21.', '.2wwww1.'], 4, 8); pwLegs(G, 5, 9, 12, pose, 'w'); cbPut(G, PW_CATH, 4, 1);
  pwCoat(G, F, [[4, 2, 3, 3], [9, 10, 2, 2]], [[7, 3], [8, 3], [7, 4], [4, 5], [11, 5], [5, 9], [10, 9], [5, 11], [10, 11], [12, 7]]);
}
function pwCatUp(G, F, pose) {
  pwLegs(G, 5, 9, 11, pose, 'w'); cbPut(G, ['..CCCC..', '.332221.', '.322221.', '.222211.', '..2211..'], 4, 7);
  cbPut(G, ['3......2', '33....22', '33333222', '33322222', '32222222', '22222221', '.222221.'], 4, 1);
  cbPut(G, pose === 'w1' || pose === 'w2' ? ['.3', '3.', '32', '.2'] : ['3.', '.3', '32', '2.'], 7, 7); pwCoat(G, F, [[5, 2, 3, 3], [8, 9, 3, 2]], [[7, 3], [8, 3], [6, 9], [9, 9], [5, 10], [10, 10], [7, 5], [8, 5]]);
}
function pwCatSit(G, F, pose) {
  const f = pose === 's1', pat = pose === 'pat';
  cbPut(G, f ? ['.3', '.3', '32', '2.'] : ['..', '33', '32', '2.'], 12, 10); cbPut(G, ['..CCCC..', '.32ww21.', '332ww221', '332ww221', '32wwww21', '2wwwwww1'].slice(0, 6), 4, 8);
  cbPut(G, pat ? PW_CATH.map((r, i) => i === 4 ? '00222200' : i === 6 ? '.2wkkw1.' : r) : PW_CATH, 4, 1);
  pwCoat(G, F, [[4, 2, 3, 3], [9, 10, 3, 2]], [[7, 3], [8, 3], [7, 4], [4, 5], [11, 5], [4, 10], [11, 10], [4, 12], [11, 12], [13, 11]]);
}
// 睡：身子捲成一團，頭擱在前面，尾巴繞過來；第二格吸氣、背高一格。朝右畫，出圖時翻
function pwSleep(G, F, pose, kind) {
  const u = pose === 's1' ? 1 : 0; cbPut(G, ['...aaaaa...', '..aaaaaaaa.', '.aaaaaaaaaa', 'aaaaaaaaaaa', 'aaaaaaaaaaa'].slice(u ? 0 : 1), 1, u ? 8 : 9);
  pwCoat(G, F, [[4, 9, 4, 3]], [[3, 9, 1, 3], [5, 9, 1, 3], [7, 9, 1, 3]]);
  const H = { cat: ['3..2..', '33322.', '32222.', '200200', '.2wpw.'], dog: ['.3333..', '1133222', '1102002', '112wwwk', '.1.www.'], diao: ['.3..2.', '.33222', '320020', '.2wwwk'], hou: ['.3333.', '333222', 'w2ww2w', '.0ww0.', '.wkkw.'] }[kind], hx = kind === 'dog' ? 8 : 9, hy = kind === 'diao' ? 10 : 9;
  const o = H.map(r => r.replace(/[^.]/g, 'o')); cbPut(G, o, hx - 1, hy); cbPut(G, o, hx, hy - 1); cbPut(G, H, hx, hy);   // 頭後面墊一圈外框色，跟身子分開
  cbPut(G, kind === 'hou' ? ['.33333..', '3......2'] : ['333322', '222221'], 1, 12); if (kind !== 'hou') cbPut(G, kind === 'cat' && F.st === 'stripe' ? ['3s3s'] : ['33w'], 5, 12);
  for (let x = 6; x < 10; x++) cbSet(G, x, 13, '1');
}
// 頭像（16×16 的臉）：卡片、頭上按鈕的泡泡
const PW_FACE = {
  dog: ['...33333322...', '.113333322211.', '11133322222111', '11132222222111', '1112he22he2111', '1112ee22ee2111', '11122wkkw22111', '.112wwkkww211.', '..12wwwwww21..', '...2wwkkww2...', '...22wrrw22...', '....CCCCCC....'],
  cat: ['.3..........2.', '.33........22.', '.3p33333322p2.', '.333333222222.', '.332222222221.', '.32he2222he21.', '.32ee2222ee21.', 'W222wwppww222W', '.W22wwkkww22W.', '..22wwwwww21..', '...22wwww21...', '....CCCCCC....'],
  diao: ['..33......22..', '.3p3333322p22.', '.333333222222.', '.332222222221.', '.32he2222he21.', '.32ee2222ee21.', '..22wwwwww21..', '..2wwwkkwww1..', '...wwwkkwww...', '....wwwwww....', '.....wwww.....', '....CCCCCC....'],
  hou: ['....333322....', '..3333332222..', '.333333222222.', '.33ww3322ww21.', 'w3wwww22wwww2w', 'wwwhewwwwhewww', 'w3weewwwweew2w', '.2wwwwkkwwww1.', '..wwwwwwwwww..', '..2wwkkkkww1..', '...2wwwwww1...', '....CCCCCC....'],
  ying: ['....IIIIHH....', '...IIIIHHHHH..', '..IIIIHHHHHH..', '..IkkkHHkkkH..', '..IIheHHheHJ..', '..IHeeyyeeHJ..', '..IHHyyyyHHJ..', '...HHyyyYHJ...', '...HHJyYJHJ...', '..32HHYJHH21..', '.3322HHHH2211.', '..322CCCC221..']
};
function pwFace(G, F, pose, kind) {
  cbPut(G, PW_FACE[kind] || PW_FACE.dog, 1, 2);
  if (kind === 'dog') pwCoat(G, F, [[9, 2, 4, 4], [3, 9, 2, 2]]); else if (kind === 'cat') pwCoat(G, F, [[2, 4, 4, 4], [10, 9, 3, 2]], [[6, 4, 1, 2], [8, 4, 1, 2], [10, 4, 1, 1], [2, 7, 1, 1], [13, 7, 1, 1], [3, 10, 1, 1], [12, 10, 1, 1]]);
}

/* ---------- 第 48 批 8M：各區本地的寵物四種（xm）。鴨：扁嘴圓身；兔：長耳短尾；九節貍：白臉、一圈一圈的大尾巴；龜：圓殼。側身朝右畫 ---------- */
Object.assign(PW_FUR, {
  xmya: [{ n: '綠頭', a: '#c8b498', A: '#947c60', b: '#e4d4bc', w: '#f6efe2', h: '#2f9a68', s: '#4a76b8', e: '#1a1210' },
    { n: '白', a: '#f0ebe0', A: '#c6beb0', b: '#fffdf6', w: '#fffdf6', s: '#dcd4c6', e: '#1a1210' },
    { n: '麻', a: '#b4854e', A: '#7e5830', b: '#d2a670', w: '#e8d0a4', h: '#8a6038', s: '#7e5830', e: '#1a1210' }],
  xmtu: [{ n: '白', a: '#ece8ee', A: '#bcb4c6', b: '#fffdff', w: '#fffdff', e: '#4a1a2c' },
    { n: '灰', a: '#9a9aa8', A: '#6c6c7c', b: '#bcbcc8', w: '#eeeef2', e: '#1a1210' },
    { n: '褐', a: '#b88a5c', A: '#855e3a', b: '#d4ac80', w: '#f4e6d0', e: '#1a1210' }],
  xmli: [{ n: '紅', a: '#cc6a34', A: '#94441c', b: '#e88f54', w: '#fbf0de', s: '#6a3018', e: '#1a1210' },
    { n: '棕', a: '#9a6240', A: '#6a3e26', b: '#ba8260', w: '#f4e4d0', s: '#4a2c1e', e: '#1a1210' },
    { n: '金', a: '#e0a040', A: '#a87020', b: '#f4c470', w: '#fff4dc', s: '#94581e', e: '#1a1210' }],
  xmgui: [{ n: '綠', a: '#8cb85a', A: '#5e8638', b: '#b0d680', w: '#e4e4a8', h: '#4e8a5a', e: '#1a1210' },
    { n: '褐', a: '#c0a468', A: '#8c7440', b: '#dcc48c', w: '#f0e2b4', h: '#94623a', e: '#1a1210' },
    { n: '青', a: '#7ab0a8', A: '#4e8078', b: '#a4d2ca', w: '#dcece0', h: '#3e6e9a', e: '#1a1210' }]
});
// 走路：抬腳那兩格身子高一格
const xmBob = (p) => (p === 'w1' || p === 'w3' ? 1 : 0);
// 側身的腳：第 1、3 格輪流抬
function xmFeet(G, xs, y, pose, c, d) { xs.forEach((x, i) => { const up = (pose === 'w1' && i % 2 === 0) || (pose === 'w3' && i % 2 === 1) ? 1 : 0; for (let j = y; j < 14 - up; j++) { cbSet(G, x, j, c); cbSet(G, x + 1, j, d); } }); }
/* ----- 鴨 ----- */
const XM_YAH = ['.IIHH.', 'IIHHHH', 'IeHHeJ', 'IyyyyJ', '.yYYy.'];
const XM_YA = { sh: [3, 10],
  side(G, F, pose) {
    const u = xmBob(pose); xmFeet(G, [6, 9], 12, pose, 'y', 'Y');
    cbPut(G, ['3.........', '33.aaaaaa.', '.aaaaaaaaa', '.aaaaaaaaa', '..aaaaawww', '...awwww..'], 2, 7 - u);
    cbPut(G, ['11111', 'ssss.', '.11..'], 5, 9 - u); cbPut(G, ['.IIH..', 'IIHHH.', 'IHeHyy', 'HHHJyY', '.CCC..'], 9, 3 - u);
  },
  down(G, F, pose) { const u = xmBob(pose); pwLegs(G, 5, 9, 12, pose, 'y'); for (const x of [5, 6, 9, 10]) if (G.c[12 * 16 + x]) cbSet(G, x, 12, 'y');
    cbPut(G, ['..CCCC..', '.3wwww1.', '32wwww11', '32wwww11', '.2wwww1.'], 4, 8 - u); cbPut(G, XM_YAH, 5, 3 - u); },
  up(G, F, pose) { const u = xmBob(pose); for (const [i, x] of [6, 9].entries()) if (!(PW_STEP[pose] || [0, 0])[i]) cbSet(G, x, 13, 'y');
    cbPut(G, ['..CCCC..', '.332221.', '3s2222s1', '3ss22ss1', '.223321.', '...33...'], 4, 7 - u); cbPut(G, ['.IIHH.', 'IIHHHH', 'IHHHHJ', 'IHHHJJ', '.HHJJ.'], 5, 2 - u); },
  sit(G, F, pose) { const f = pose === 's1', W = f ? 1 : 0; cbPut(G, ['..CCCC..', '.3wwww1.', '32wwww11', '32wwww11', '32wwww11', '.2wwww1.'], 4, 8); if (W) { cbPut(G, ['33', '33', '.2'], 3, 8); cbPut(G, ['11', '11', '1.'], 11, 8); }
    cbPut(G, ['yy', 'yy'], 5, 13); cbPut(G, ['yy'], 9, 13); cbPut(G, XM_YAH.map((r, i) => i === 2 && pose === 'pat' ? 'I0HH0J' : r), 5, 3); },
  sleep(G, F, pose) { const u = pose === 's1' ? 1 : 0; cbPut(G, ['3..........', '33.aaaaaa..', '.aaaaaaaaa.', 'aaaaaaaaaaa', '.aaaaawwwa.'].concat(u ? ['..awwwwaa..'] : []), 2, 9 - u); cbPut(G, ['1111', 'sss.'], 5, 11 - u); cbPut(G, ['.IIH.', 'IIHHH', 'I00HJ', '.yyHJ'], 8, 7 - u); }
};
PW_FACE.xmya = ['....IIIHHH....', '...IIIHHHHH...', '..IIIHHHHHHJ..', '..IIHHHHHHHJ..', '..IheHHHheHJ..', '..IeeHHHeeHJ..', '..IHyyyyyyHJ..', '..HyyyyyyyyJ..', '...YyyYYyyY...', '...HHYYYYJJ...', '....HHHHJJ....', '....CCCCCC....'];
/* ----- 兔 ----- */
const XM_TUE = ['33.22', '3p.p2', '3p.p2', '3p.p2', '3p.p2'], XM_TUH = ['.333222.', '33322222', '3e2222e2', '22wkkw21', '.wwwwww.'];
const XM_TU = { sh: [3, 10],
  side(G, F, pose) {
    // 一跳一跳：中間那格四腳離地
    const u = { w1: 1, w2: 2, w3: 1 }[pose] || 0, air = pose === 'w2';
    cbPut(G, air ? ['22', '11'] : ['221', 'ww1'], 3, 12); cbPut(G, air ? ['.22', '..2'] : ['22', 'ww'], 10, 12 - (air ? 1 : 0));
    cbPut(G, ['..aaaaa..', '.aaaaaaaa', 'aaaaaaaaa', 'aaaaaaaaa', '.aaaawww.'], 3, 8 - u); cbPut(G, ['.w', 'ww', 'ww'], 1, 9 - u);
    cbPut(G, pose === 's0' ? ['3..2.', '33.22', '3p.22', '.3p22', '.3322'] : ['.....', '333..', '3pp3.', '.3p32', '..322'], 7, 1 - Math.min(u, 1)); cbPut(G, ['.3322.', '333222', '332e2k', '222www', '.CCC..'], 9, 5 - Math.min(u, 1));
  },
  down(G, F, pose) { const u = xmBob(pose); pwLegs(G, 5, 9, 12, pose, 'w'); cbPut(G, ['..CCCC..', '.3wwww1.', '32wwww21', '.2wwww1.'], 4, 9 - u); cbPut(G, XM_TUE.slice(u), 5, 1); cbPut(G, XM_TUH, 4, 5 - u); },
  up(G, F, pose) { const u = xmBob(pose); pwLegs(G, 5, 9, 12, pose, 'w'); cbPut(G, ['..CCCC..', '.332221.', '33222211', '.222221.'], 4, 9 - u); cbPut(G, ['33.22', '33.21', '33.21', '32.21', '32.21'].slice(u), 5, 1); cbPut(G, ['.333222.', '33322222', '33222221', '32222221', '.222221.'], 4, 5 - u); cbPut(G, ['www', 'www', '.w.'], 6, 10 - u); },
  sit(G, F, pose) { const f = pose === 's1'; cbPut(G, ['..CCCC..', '.3wwww1.', '32wwww21', '32wwww21'], 4, 9); cbPut(G, ['ww1..ww1'], 4, 13);
    // 第二格折一隻耳朵
    cbPut(G, f ? ['33...', '3p...', '3p.22', '3p.pp', '3p.p2'] : XM_TUE, 5, 1); if (f) cbPut(G, ['2', '2'], 10, 3); cbPut(G, XM_TUH.map((r, i) => i === 2 && pose === 'pat' ? '30222202' : r), 4, 5); },
  // 耳朵往後貼
  sleep(G, F, pose) { const u = pose === 's1' ? 1 : 0; cbPut(G, ['..aaaaa..', '.aaaaaaaa', 'aaaaaaaaa', 'aaaaaaaaa', 'aaaaaaaaa', '.aaaawwww'].slice(u ? 0 : 1), 1, u ? 8 : 9); cbPut(G, ['ww', 'ww'], 0, 11); const H = ['33333...', '3ppp3322', '.3333222', '...30022', '...22wwk', '...wwww.'], o = H.map(r => r.replace(/[^.]/g, 'o')); cbPut(G, o, 6, 7); cbPut(G, o, 5, 8); cbPut(G, H, 6, 8); }
};
PW_FACE.xmtu = ['..333...222...', '..3p3...2p2...', '..3p3...2p2...', '..3pp3.22p2...', '...333332222..', '..3333322222..', '..3ee332ee21..', '..3ee222ee21..', '..pp2wkkw2pp..', '..22wwkkww21..', '...2wwwwww1...', '....CCCCCC....'];
/* ----- 九節貍 ----- */
const XM_LIH = ['w3....2w', 'w333222w', '33w22w22', '3we22ew2', '.swkkws.', '..wwww..'];
const XM_LIT = [['.333..', '33332.', 'sssss.', '.33322', '..ssss', '...322'], ['......', '3333..', '33sss.', '3s3322', '.s33ss', '...322']];
const XM_LI = { sh: [2, 12],
  side(G, F, pose) {
    const u = xmBob(pose); xmFeet(G, [6, 12], 11, pose === 'w1' ? 'w3' : pose === 'w3' ? 'w1' : pose, '0', '0'); xmFeet(G, [4, 10], 11, pose, 's', 's');
    cbPut(G, XM_LIT[pose === 'w1' || pose === 'w2' ? 1 : 0], 0, 4 - u); cbPut(G, ['.aaaaaaaa', 'aaaaaaaaa', 'aaaaaaaaa', 's.ssss.ss'], 4, 7 - u);
    cbPut(G, ['.w3.2w.', '.33322.', '333222w', '33w2e2w', '33wwwwk', '.CCww..'], 9, 3 - u);
  },
  down(G, F, pose) { const u = xmBob(pose), f = pose === 'w1' || pose === 'w2'; cbPut(G, f ? ['.333', '.sss', '.333', 'sss.', '33..'] : ['333.', 'sss.', '.333', '.sss', '33..'], 11, 6); xmFeet(G, [5, 9], 12, pose, 's', '0'); cbPut(G, ['..CCCC..', '.2ssss1.', '.2ssss1.', '.2ssss1.'], 4, 9 - u); cbPut(G, XM_LIH, 4, 3 - u); },
  up(G, F, pose) { const u = xmBob(pose), f = pose === 'w1' || pose === 'w2'; xmFeet(G, [5, 9], 12, pose, 's', '0'); cbPut(G, ['..CCCC..', '.332221.', '33222211', '.222221.'], 4, 8 - u); cbPut(G, ['w3....2w', 'w333222w', '33332222', '33222221', '.222221.'], 4, 3 - u); cbPut(G, ['3332', 'ssss', '3322', 'ssss', '.32.'], f ? 7 : 6, 9); },
  sit(G, F, pose) { const f = pose === 's1'; cbPut(G, f ? ['.33.', '3333', 'ssss', '3322', 'sss.', '32..'] : ['....', '.333', 'ssss', '3322', 'ssss', '32..'], 11, 8); cbPut(G, ['..CCCC..', '.2ssss1.', '32ssss21', '32ssss21', 'ss2ss2ss'], 4, 9); cbPut(G, XM_LIH.map((r, i) => i === 3 && pose === 'pat' ? '3w0220w2' : r), 4, 3); },
  // 抱著尾巴睡
  sleep(G, F, pose) { const u = pose === 's1' ? 1 : 0; cbPut(G, ['...aaaaaa..', '..aaaaaaaa.', '.aaaaaaaaaa', 'aaaaaaaaaaa'].slice(u ? 0 : 1), 1, u ? 7 : 8); const H = ['w3..2w', '333222', '3w22w2', '300220', '.swkks'], o = H.map(r => r.replace(/[^.]/g, 'o')); cbPut(G, o, 8, 7); cbPut(G, o, 9, 6); cbPut(G, H, 9, 7); cbPut(G, ['33ss33ss33sw', '32ss22ss21s.'], 1, 12); }
};
PW_FACE.xmli = ['.ww3......2ww.', '.www333322www.', '.wp333332222w.', '..3333332222..', '..3ww3322ww2..', '..whew22whew..', '.3wee2222eew2.', '.wwssww3wssww.', '..wsswkkwssw..', '...wwwkkwww...', '....wwwwww....', '....CCCCCC....'];
/* ----- 龜 ----- */
const XM_GUIH = ['.3333.', '333222', '3e22e2', '322222', '.wwww.'];
const XM_KE = ['...IIHH...', '.IIJJJJHH.', 'IIJIIHHJHH', 'IJIIHHHHJH', 'IJIHHHHHJJ', 'HHJHHHHJJJ', 'wwwwwwwwww'];
const XM_GUI = { sh: [2, 12],
  side(G, F, pose) {
    const u = xmBob(pose), h = pose === 'w2' ? 1 : 0; xmFeet(G, [3, 9], 12, pose, '2', '1'); cbPut(G, ['32'], 0, 11); cbPut(G, ['.332', '3322', '32e2', '22ww', 'C1..'], 11, 7 - h); cbSet(G, 11, 11, 'C'); cbSet(G, 11, 12, 'C');
    cbPut(G, ['...IIIH...', '.IIIIJHHH.', '.IIJJIJHHH', 'IIJIIHJJHH', 'IJHHHHJHJJ', 'JHHHHJHHHJ', 'wwwwwwwwww'], 1, 6 - u);
  },
  down(G, F, pose) { const u = xmBob(pose); xmFeet(G, [3, 11], 11, pose, '2', '1'); cbPut(G, XM_KE, 3, 4 - u); cbPut(G, XM_GUIH, 5, 9 - u); cbPut(G, ['CCCC'], 6, 13 - u); },
  up(G, F, pose) { const u = xmBob(pose); cbPut(G, ['.32.', '3322', '3222'], 6, 2 - u); cbPut(G, ['CCCC'], 6, 5 - u); xmFeet(G, [3, 11], 11, pose, '2', '1'); cbPut(G, ['..IIIIHH..', '.IIJJJJHH.', 'IIJIIHHJHH', 'IJIIHHHHJH', 'IJIHHHHHJJ', 'HHJHHHHJJJ', '.HHJJJJJJ.'], 3, 6 - u); cbPut(G, ['32', '.2'], 7, 13 - u); },
  // 第二格伸長脖子
  sit(G, F, pose) { const f = pose === 's1' ? 1 : 0; cbPut(G, XM_KE, 3, 5); cbPut(G, ['32', '22'], 3, 12); cbPut(G, ['22', '21'], 11, 12); cbPut(G, XM_GUIH.map((r, i) => i === 2 && pose === 'pat' ? '002200' : r), 5, 9 + f); },
  // 頭縮進殼裡，只露一點
  sleep(G, F, pose) { const u = pose === 's1' ? 1 : 0; cbPut(G, ['....IIIIH....', '..IIIIIJHHH..', '.IIIJJJIJHHH.', 'IIIJIIIHJJHHH', 'IJJHIIHHHJHJJ', 'JHHJHHHHJHHHJ'].concat(u ? ['JHHHJHHJHHHJJ'] : []), 1, 7 - u); cbPut(G, ['wwwwwwwwwwwww'], 1, 13); cbPut(G, ['oooo', 'oooo', 'oooo'], 10, 10); cbPut(G, ['.33.', '3002', '2222', 'wwww'], 11, 10); }
};
PW_FACE.xmgui = ['...IIIIIHHH...', '..IIJJJJJHHH..', '.IIJ333322JHH.', '.IJ33333222JH.', '.J3333322222J.', '.J3he2222he1J.', '..3ee2222ee1..', '..2p222222p1..', '..22w0ww0w21..', '...2ww00ww1...', '....2wwww1....', '....CCCCCC....'];

// 圖：PW_SPR[種類][毛色][有沒有項圈] = { side、down、up: [站, 走四步], sit: [兩格], sleep: [兩格], pat: [被摸瞇眼], face }；畫過就留著
const PW_SPR = {}, PW_DIRF = ['s0', 'w0', 'w1', 'w2', 'w3'];
const PW_DRAW = { dog: { side: pwDogSide, down: pwDogDown, up: pwDogUp, sit: pwDogSit }, cat: { side: pwCatSide, down: pwCatDown, up: pwCatUp, sit: pwCatSit }, xmya: XM_YA, xmtu: XM_TU, xmli: XM_LI, xmgui: XM_GUI };
function pwSpr(kind, c, col) {
  const key = kind + c + (+col || 0); if (PW_SPR[key]) return PW_SPR[key];
  const k = PW_DRAW[kind] ? kind : 'dog', F = (PW_FUR[kind] || PW_FUR.dog)[c] || (PW_FUR[kind] || PW_FUR.dog)[0], D = PW_DRAW[k], pal = pwLetters(F, col ? (col === 2 ? XM_GOLD : PW_RED) : null), out = {};
  const one = (fn, pose, flip, sh) => {   // 側身與睡相朝右畫，翻成朝左；影子墊在底下
    const G = cbNew(16, 16); fn(G, F, pose, k); const im = cbPaint(G, pal, OUT), [cv, g] = mkc(16, 16);
    if (sh) pwShadow(g, sh[0], sh[1]); if (flip) { g.translate(16, 0); g.scale(-1, 1); } g.drawImage(im, 0, 0); return cv;
  };
  const W = D.sh || [2, 12];
  out.side = PW_DIRF.map(q => one(D.side, q, 1, D.fly && q !== 's0' ? [5, 6] : W));
  for (const p of ['down', 'up']) out[p] = PW_DIRF.map(q => one(D[p], q, 0, D.fly && q !== 's0' ? [5, 6] : [4, 8]));
  out.sit = ['s0', 's1'].map(q => one(D.sit, q, 0, [3, 10])); out.pat = [one(D.sit, 'pat', 0, [3, 10])];
  out.sleep = ['s0', 's1'].map(q => one(D.sleep || pwSleep, q, 1, [1, 13])); out.face = one(pwFace, '', 0);
  return (PW_SPR[key] = out);
}
const PW_FACEU = {};
function pwFaceURL(kind, c, col, sc) {
  sc = sc || 4; const key = kind + c + (+col || 0) + 'x' + sc; if (PW_FACEU[key]) return PW_FACEU[key];
  const [cv, g] = mkc(16 * sc, 16 * sc); g.imageSmoothingEnabled = false; g.drawImage(pwSpr(kind, c, col).face, 0, 0, 16 * sc, 16 * sc);
  return (PW_FACEU[key] = cv.toDataURL());
}

// 頭上：心（被摸、開了新詞綴，跳一下）與小烏雲（悶悶不樂，滴雨）
function pwHeartPx(g, x, y) {
  R(g, OUT, x, y + 1, 7, 3); R(g, OUT, x + 1, y, 2, 1); R(g, OUT, x + 4, y, 2, 1); R(g, OUT, x + 1, y + 4, 5, 1); R(g, OUT, x + 2, y + 5, 3, 1); R(g, OUT, x + 3, y + 6, 1, 1);
  R(g, '#f05a78', x + 1, y + 1, 2, 3); R(g, '#f05a78', x + 4, y + 1, 2, 3); R(g, '#f05a78', x + 3, y + 2, 1, 3); R(g, '#f05a78', x + 2, y + 4, 3, 1);
  R(g, '#ffc0cc', x + 1, y + 1, 1, 1);
}
function pwCloudPx(g, x, y, f) {
  R(g, '#4a5260', x + 1, y + 1, 8, 3); R(g, '#4a5260', x + 2, y, 3, 1); R(g, '#4a5260', x + 5, y, 2, 1);
  R(g, '#8a94a4', x + 2, y + 1, 6, 2); R(g, '#a8b2c0', x + 3, y + 1, 2, 1);
  R(g, '#7ab0e0', x + 3, y + 5 + f, 1, 1); R(g, '#7ab0e0', x + 6, y + 6 - f, 1, 1);
}

// 貓狗攤（一格；木箱圍欄、鋪稻草、一隻小狗探頭、竹竿上掛一張畫著爪印的布招）
defObj(O.PW_STALL, 16, 24, 1, 2, (g, v, f) => {
  R(g, 'rgba(20,16,30,.25)', 1, 22, 14, 2);
  R(g, '#3e2a1a', 1, 2, 1, 20); R(g, '#7a5434', 2, 2, 1, 20);   // 竹竿
  R(g, OUT, 2, 1, 9, 7); R(g, '#e8dcc0', 3, 2, 7, 5); R(g, '#c8b898', 3, 6, 7, 1);   // 布招
  R(g, '#8a4a2a', 5, 4, 3, 2); R(g, '#8a4a2a', 4, 3, 1, 1); R(g, '#8a4a2a', 6, 2, 1, 1); R(g, '#8a4a2a', 8, 3, 1, 1);   // 爪印
  R(g, OUT, 2, 12, 13, 10); R(g, '#9a6e44', 3, 13, 11, 8); R(g, '#c8a858', 3, 13, 11, 2);   // 木箱與稻草
  for (let x = 4; x < 14; x += 3) R(g, '#6a4a2a', x, 15, 1, 6);
  R(g, '#7a5434', 3, 17, 11, 1);
  const F = PW_FUR.dog[0], y0 = f ? 8 : 9;   // 探頭的小狗：頭一上一下
  R(g, OUT, 5, y0 - 1, 6, 6); R(g, F.a, 6, y0, 4, 4); R(g, F.A, 5, y0, 1, 3); R(g, F.A, 10, y0, 1, 3); R(g, F.w, 7, y0 + 2, 2, 2);
  R(g, OUT, 6, y0 + 1, 1, 1); R(g, OUT, 9, y0 + 1, 1, 1); R(g, OUT, 7, y0 + 2, 2, 1);
  R(g, OUT, 11, 11, 3, 3); R(g, '#e8dcc0', 12, 12, 1, 1);   // 碗
});

/* ---------- 圖示：詞綴（12×12）、頭上按鈕（16×16） ---------- */
const PW_ICP = { o: '#1a1410', w: '#f4ecd8', y: '#e8c050', Y: '#a8802a', r: '#c8402c', b: '#8a5c34', B: '#5a3a20', g: '#9aa4a8', G: '#6fbf5a', u: '#5a9ad6', p: '#f08aa0', d: '#3d4652', k: '#2a2030', v: '#b080e0', n: '#e8803a', c: '#a8e0f0' };
const PW_ICONS = {
  pwa_xiu: ['............', '..o.o.o.....', '...o.o......', '....ooooo...', '...obbbbbo..', '..obBbbBbbo.', '..obbyybbbo.', '..obbbbbbbo.', '..obBbbbBbo.', '...obbbbbo..', '....ooooo...', '............'],
  pwa_hu: ['............', '..oooooooo..', '..ouuuuuuo..', '..ouwwwwuo..', '..ouwwwwuo..', '..ouuwwuuo..', '..ouuwwuuo..', '...ouuuuo...', '....ouuo....', '.....oo.....', '............', '............'],
  pwa_jing: ['............', '............', '....oooo....', '..oowwwwoo..', '.owwwkkwwwo.', 'owwwkuukwwwo', 'owwwkuukwwwo', '.owwwkkwwwo.', '..oowwwwoo..', '....oooo....', '............', '............'],
  pwa_gan: ['............', '.o...o...o..', 'obo.obo.obo.', 'obooobooobo.', 'obbbbbbbbbo.', 'obooobooobo.', 'obo.obo.obo.', 'obooobooobo.', 'obbbbbbbbbo.', 'obooobooobo.', 'obo.obo.obo.', 'ooo.ooo.ooo.'],
  pwa_zong: ['............', '.......oo...', '......obbo..', '.......oo...', '............', '...oo.......', '..obbo......', '...oo...oo..', '.......obbo.', '........oo..', '..oo........', '.obbo.......'],
  pwa_diao: ['..........o.', '.........owo', '........owo.', '.......owo..', '......owo...', '.....owo....', '....owo.....', '...owo......', '.oooo.......', '.orro.......', 'orro........', 'oro.........'],
  pwa_lie: ['............', '.....oooo...', '....onnnno..', '...onnnnnno.', '...onnrnnno.', '...onnnnnno.', '....onnnno..', '...owoooo...', '..owo.......', '.owwo.......', '.oww........', '..oo........'],
  pwa_kan: ['............', '.....oo.....', '....obbo....', '...obbbbo...', '..obbbbbbo..', '.oooooooooo.', '..owwwwwwo..', '..owwbbwwo..', '..owwbbwwo..', '..owwbbwwo..', '..oooooooo..', '............'],
  pwa_shu: ['............', '............', '............', '.oo.........', 'oggo..oo....', 'oggooogggo..', '.oogggggggo.', '..okggggggo.', '..opgggggo.o', '...ooooooo.o', '..........o.', '............'],
  pwa_ye: ['............', '....oooo....', '...oyyyyo...', '..oyyoo.....', '..oyo.......', '.oyyo.......', '.oyyo.......', '..oyo.......', '..oyyoo.....', '...oyyyyo...', '....oooo....', '............'],
  pwa_cai: ['............', '...oooooo...', '..oyyyyyyo..', '.oyyYyyYyyo.', '.oyyooooyyo.', '.oyYo..oYyo.', '.oyYo..oYyo.', '.oyyooooyyo.', '.oyyYyyYyyo.', '..oyyyyyyo..', '...oooooo...', '............'],
  pwa_an: ['............', '........ooo.', '.........o..', '........ooo.', '............', '.oooooooooo.', 'owwwwwwwwwwo', 'owgwwwwwwgwo', 'owwwwwwwwwwo', '.oooooooooo.', '............', '............'],
  pwa_nie: ['............', '..o..o..o...', '.ogo.ogo.og.', '..o..o..o...', '............', '...oooooo...', '..ogggggggo.', '.oggggggggo.', '.oggggggggo.', '..oggggggo..', '...oooooo...', '............'],
  pwa_ling: ['............', '.....o......', '....ovo.....', '....ovvo....', '...ovvvo....', '..ovvwvvo...', '..ovwwwvo...', '..ovvwvvo...', '...ovvvo....', '....ooo.....', '..o.....o...', '...o...o....'],
  pwa_nuan: ['............', '.....o......', '....ono.....', '....onno....', '...onnyno...', '..onnyyno...', '..onyyyyno..', '..onyyyyno..', '...onyyno...', '..oooooooo..', '..obbbbbbo..', '...oooooo...'],
  pwa_jian: ['............', '....oooo....', '...oGGGGo...', '..oGwGGGGo..', '.oGwGGGGGGo.', '.oGGGGGGGGo.', '..oGGGGGGo..', '...oGGGGo...', '....oGGo....', '.....oo.....', '............', '............'],
  pwa_tan: ['............', '..w.w.......', '...w.w......', '............', '.oooooooooo.', 'onnnnnnnnnno', '.oyyyyyyyyo.', '.oyYyyyyYyo.', '..oyyyyyyo..', '...oooooo...', '............', '............'],
  pwa_dan: ['............', '.....o......', '....ouo.....', '....ouo.....', '...oucuo....', '...oucuo....', '..oucuuuo...', '..ouuuuuo...', '..ouuuuuo...', '...ouuuo....', '....ooo.....', '............'],
  pwa_nian: ['............', '.oo.oo......', 'oppoppo.....', 'opppppo.....', '.opppo......', '..opo..oo.oo', '...o..oppoppo', '......opppppo', '.......opppo.', '........opo..', '.........o...', '............'],
  pwa_jiao: ['............', '.o.......o..', '..o.....o...', '...oo.oo....', '..oyyoyyo...', '.oyyyyyyyo..', '.oyyyyyyyo..', '..oyyoyyo...', '...oo.oo....', '..o.....o...', '.o.......o..', '............'],
  pwi_heart: ['................', '................', '...oooo..oooo...', '..oppppoopppppo.', '.opwwpppppppppo.', '.opwppppppppppo.', '.oppppppppppppo.', '.oppppppppppppo.', '..oppppppppppo..', '...oppppppppo...', '....oppppppo....', '.....oppppo.....', '......oppo......', '.......oo.......', '................', '................'],
  pwi_cloud: ['................', '................', '................', '.....oooo.......', '....oggggo.ooo..', '..ooggwwggoggo..', '.oggggggggggggo.', 'ogggggggggggggo.', 'ogggggggggggggo.', '.oooooooooooooo.', '................', '...u...u...u....', '..u...u...u.....', '................', '................', '................'],
  pwi_name: ['................', '................', '..ooooooooo.....', '..owwwwwwwwo....', '..owkkwkkwwwo...', '..owwwwwwwwwwo..', '..owkwkkwkwwwko.', '..owwwwwwwwwwo..', '..owwwwwwwwwo...', '..ooooooooooo...', '...........o....', '............o...', '.............oo.', '................', '................', '................']
};
for (const k of Object.keys(PW_ICONS)) PW_ICONS[k] = PW_ICONS[k].map(r => (r + '................').slice(0, PW_ICONS[k][0].length));   // 有幾列手打長了一格：照第一列的寬裁齊
{ const RAW0 = SHL_ICONS.raw; SHL_ICONS.raw = (id) => (PW_ICONS[id] ? { rows: PW_ICONS[id], palette: Object.assign({}, PW_ICP), size: PW_ICONS[id][0].length } : RAW0(id));
  const HAS0 = SHL_ICONS.has; SHL_ICONS.has = (id) => !!PW_ICONS[id] || HAS0(id); }
