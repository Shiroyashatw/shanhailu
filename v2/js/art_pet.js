'use strict';
/* 第 44 批 4B 寵物的畫：狗、貓各三種毛色（側身左右走、朝下走、朝上走、坐、睡，各兩格）、頭像、頭上的心與小烏雲、
 * 詞綴圖示（狗八、貓八、小毛病四，12×12）、頭上按鈕的小圖、貓狗販的攤子（O.PW_STALL 8030）。規則在 pet.js。
 * 畫法照 art.js：16×16、外框 OUT；身體用幾塊方塊拼，外框由程式往外描一圈（pwShape）。主人養的戴紅項圈，流浪的沒有。 */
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
const PW_RED = '#c83a2a', PW_PINK = '#e89aa8';

// 方塊拼身體：先畫每塊往外一格的外框，再填色（相鄰的塊外框互相蓋掉，只剩外圈）
function pwShape(g, rects) {
  for (const [x, y, w, h] of rects) R(g, OUT, x - 1, y - 1, w + 2, h + 2);
  for (const [x, y, w, h, c] of rects) R(g, c, x, y, w, h);
}
function pwPatt(g, F, rs) { if (F.st) for (const [x, y, w, h] of rs) R(g, F.s, x, y, w, h); }
const pwShadow = (g, x, w) => { R(g, 'rgba(20,16,30,.22)', x + 1, 14, w - 2, 1); R(g, 'rgba(20,16,30,.28)', x, 15, w, 1); };

// 側身朝左；f 第幾步
function pwDogSide(g, F, f, col) {
  pwShadow(g, 3, 11);
  const leg = (x, up) => [x, 12, 1, up ? 1 : 2, F.A];
  pwShape(g, [[5, 8, 8, 4, F.a], [2, 5, 5, 4, F.a], [1, 7, 2, 2, F.w], f ? [13, 5, 1, 3, F.a] : [13, 6, 2, 2, F.a],
    leg(5, f), leg(7, !f), leg(10, !f), leg(12, f)]);
  R(g, F.b, 6, 8, 6, 1); R(g, F.A, 5, 11, 8, 1); R(g, F.w, 7, 11, 4, 1);
  pwPatt(g, F, F.st === 'spot' ? [[8, 8, 3, 2], [3, 5, 2, 1]] : [[7, 8, 1, 3], [9, 8, 1, 3], [11, 8, 1, 3]]);
  R(g, F.A, 4, 5, 2, 3); R(g, OUT, 4, 4, 2, 1);   // 垂耳
  R(g, F.e, 3, 6, 1, 1); R(g, OUT, 1, 7, 1, 1);   // 眼、鼻頭
  if (f) R(g, PW_PINK, 2, 9, 1, 1);   // 吐舌
  if (col) R(g, col, 6, 8, 1, 2);
}
function pwCatSide(g, F, f, col) {
  pwShadow(g, 3, 10);
  const leg = (x, up) => [x, 11, 1, up ? 2 : 3, F.A];
  pwShape(g, [[5, 8, 7, 3, F.a], [2, 5, 4, 4, F.a], leg(5, f), leg(7, !f), leg(9, !f), leg(11, f), [12, 4, 1, 5, F.a], [13, f ? 3 : 4, 1, 2, F.a]]);
  R(g, OUT, 2, 3, 1, 2); R(g, F.a, 2, 4, 1, 1); R(g, OUT, 5, 3, 1, 2); R(g, F.a, 5, 4, 1, 1);   // 尖耳
  R(g, F.b, 6, 8, 5, 1); R(g, F.w, 6, 10, 5, 1); R(g, F.w, 2, 7, 2, 2);
  pwPatt(g, F, F.st === 'stripe' ? [[7, 8, 1, 2], [9, 8, 1, 2], [3, 5, 1, 1], [12, 5, 1, 1], [12, 7, 1, 1]] : [[8, 8, 3, 2], [4, 5, 2, 1]]);
  R(g, F.e, 3, 6, 1, 1); R(g, PW_PINK, 2, 7, 1, 1);
  if (col) R(g, col, 5, 8, 1, 2);
}
// 朝下（看得到臉）
function pwDogDown(g, F, f, col) {
  pwShadow(g, 4, 8);
  pwShape(g, [[5, 8, 6, 4, F.a], [5, 3, 6, 5, F.a], [6, 12, 1, f ? 1 : 2, F.A], [9, 12, 1, f ? 2 : 1, F.A]]);
  R(g, F.A, 3, 4, 2, 4); R(g, OUT, 3, 3, 2, 1); R(g, OUT, 2, 4, 1, 4); R(g, F.A, 11, 4, 2, 4); R(g, OUT, 11, 3, 2, 1); R(g, OUT, 13, 4, 1, 4);   // 垂耳
  R(g, F.w, 6, 6, 4, 2); R(g, F.b, 6, 3, 4, 1); R(g, F.w, 6, 9, 4, 3);
  pwPatt(g, F, F.st === 'spot' ? [[9, 3, 2, 2], [5, 10, 1, 2]] : []);
  R(g, F.e, 6, 5, 1, 1); R(g, F.e, 9, 5, 1, 1); R(g, OUT, 7, 6, 2, 1);
  if (col) R(g, col, 5, 8, 6, 1);
}
function pwCatDown(g, F, f, col) {
  pwShadow(g, 4, 8);
  pwShape(g, [[5, 8, 6, 4, F.a], [5, 4, 6, 4, F.a], [6, 12, 1, f ? 1 : 2, F.A], [9, 12, 1, f ? 2 : 1, F.A], [11, f ? 7 : 8, 1, 4, F.a]]);
  R(g, OUT, 5, 2, 1, 2); R(g, F.a, 5, 3, 1, 1); R(g, OUT, 10, 2, 1, 2); R(g, F.a, 10, 3, 1, 1); R(g, PW_PINK, 5, 4, 1, 1); R(g, PW_PINK, 10, 4, 1, 1);
  R(g, F.w, 6, 6, 4, 2); R(g, F.w, 6, 9, 4, 3);
  pwPatt(g, F, F.st === 'stripe' ? [[7, 4, 1, 1], [8, 4, 1, 1], [5, 9, 1, 1], [10, 9, 1, 1]] : [[5, 4, 2, 2], [9, 9, 2, 2]]);
  R(g, F.e, 6, 5, 1, 1); R(g, F.e, 9, 5, 1, 1); R(g, PW_PINK, 7, 6, 2, 1);
  if (col) R(g, col, 5, 8, 6, 1);
}
// 朝上（看得到背與尾巴）
function pwDogUp(g, F, f, col) {
  pwShadow(g, 4, 8);
  pwShape(g, [[5, 7, 6, 5, F.a], [5, 3, 6, 4, F.a], [6, 12, 1, f ? 1 : 2, F.A], [9, 12, 1, f ? 2 : 1, F.A], f ? [7, 11, 2, 2, F.a] : [8, 11, 2, 2, F.a]]);
  R(g, F.A, 3, 4, 2, 3); R(g, OUT, 2, 4, 1, 3); R(g, F.A, 11, 4, 2, 3); R(g, OUT, 13, 4, 1, 3);
  R(g, F.b, 6, 4, 4, 2); R(g, F.A, 7, 8, 2, 3);
  pwPatt(g, F, F.st === 'spot' ? [[6, 8, 2, 2], [9, 3, 2, 1]] : []);
  if (col) R(g, col, 5, 7, 6, 1);
}
function pwCatUp(g, F, f, col) {
  pwShadow(g, 4, 8);
  pwShape(g, [[5, 7, 6, 5, F.a], [5, 3, 6, 4, F.a], [6, 12, 1, f ? 1 : 2, F.A], [9, 12, 1, f ? 2 : 1, F.A], [f ? 7 : 8, 12, 1, 2, F.a], [f ? 6 : 9, 13, 1, 1, F.a]]);
  R(g, OUT, 5, 1, 1, 2); R(g, F.a, 5, 2, 1, 1); R(g, OUT, 10, 1, 1, 2); R(g, F.a, 10, 2, 1, 1);
  R(g, F.b, 6, 4, 4, 1);
  pwPatt(g, F, F.st === 'stripe' ? [[6, 8, 4, 1], [6, 10, 4, 1], [7, 4, 2, 1]] : [[6, 8, 3, 2], [9, 4, 1, 2]]);
  if (col) R(g, col, 5, 7, 6, 1);
}
// 坐（朝下）：屁股坐地、前腳直、尾巴繞在一邊；f 尾巴擺
function pwDogSit(g, F, f, col) {
  pwShadow(g, 3, 10);
  pwShape(g, [[4, 9, 8, 4, F.a], [5, 2, 6, 5, F.a], [6, 7, 4, 3, F.a], f ? [12, 10, 2, 2, F.a] : [12, 11, 2, 1, F.a]]);
  R(g, F.A, 3, 3, 2, 4); R(g, OUT, 3, 2, 2, 1); R(g, OUT, 2, 3, 1, 4); R(g, F.A, 11, 3, 2, 4); R(g, OUT, 11, 2, 2, 1); R(g, OUT, 13, 3, 1, 4);
  R(g, F.w, 6, 5, 4, 2); R(g, F.b, 6, 2, 4, 1); R(g, F.w, 7, 8, 2, 3); R(g, F.A, 4, 12, 8, 1);
  R(g, F.A, 6, 10, 1, 3); R(g, F.A, 9, 10, 1, 3); R(g, F.w, 6, 12, 1, 1); R(g, F.w, 9, 12, 1, 1);   // 前腳
  pwPatt(g, F, F.st === 'spot' ? [[9, 2, 2, 2], [4, 10, 2, 2]] : []);
  R(g, F.e, 6, 4, 1, 1); R(g, F.e, 9, 4, 1, 1); R(g, OUT, 7, 5, 2, 1); R(g, PW_PINK, 7, 6, 1, 1);
  if (col) R(g, col, 6, 7, 4, 1);
}
function pwCatSit(g, F, f, col) {
  pwShadow(g, 3, 10);
  pwShape(g, [[4, 9, 7, 4, F.a], [5, 3, 6, 4, F.a], [6, 7, 4, 2, F.a], [11, 12, 2, 1, F.a], [12, f ? 9 : 10, 1, f ? 3 : 2, F.a]]);
  R(g, OUT, 5, 1, 1, 2); R(g, F.a, 5, 2, 1, 1); R(g, OUT, 10, 1, 1, 2); R(g, F.a, 10, 2, 1, 1); R(g, PW_PINK, 5, 3, 1, 1); R(g, PW_PINK, 10, 3, 1, 1);
  R(g, F.w, 6, 5, 4, 2); R(g, F.w, 7, 8, 2, 4);
  R(g, F.A, 6, 10, 1, 3); R(g, F.A, 9, 10, 1, 3);
  pwPatt(g, F, F.st === 'stripe' ? [[7, 3, 2, 1], [4, 10, 1, 1], [4, 12, 1, 1], [12, 10, 1, 1]] : [[5, 3, 2, 2], [8, 10, 2, 2]]);
  R(g, F.e, 6, 4, 1, 1); R(g, F.e, 9, 4, 1, 1); R(g, PW_PINK, 7, 5, 2, 1);
  if (col) R(g, col, 6, 7, 4, 1);
}
// 睡：捲成一團，頭擱在前腳上，尾巴圍一圈；f 呼吸起伏
function pwSleep(g, F, f, col, cat) {
  pwShadow(g, 2, 12);
  const up = f ? 0 : 1;
  pwShape(g, [[6, 8 + up, 7, 5 - up, F.a], [5, 9 + up, 1, 4 - up, F.a], [2, 10, 4, 3, F.a]]);
  R(g, F.b, 7, 8 + up, 5, 1); R(g, F.A, 6, 12, 7, 1);
  pwPatt(g, F, F.st === 'spot' ? [[8, 9 + up, 3, 2]] : F.st === 'stripe' ? [[7, 9 + up, 1, 3], [9, 9 + up, 1, 3], [11, 9 + up, 1, 3]] : []);
  if (cat) { R(g, OUT, 2, 8, 1, 2); R(g, F.a, 2, 9, 1, 1); R(g, OUT, 5, 8, 1, 2); R(g, F.a, 5, 9, 1, 1); R(g, PW_PINK, 2, 12, 1, 1); }
  else { R(g, OUT, 3, 9, 3, 1); R(g, F.A, 3, 10, 3, 2); R(g, F.w, 2, 12, 2, 1); R(g, OUT, 1, 12, 1, 1); }
  R(g, OUT, 3, 11, 2, 1);   // 閉著的眼
  R(g, OUT, 5, 13, 8, 1); R(g, F.a, 6, 13, 6, 1); R(g, OUT, 13, 12, 1, 2);   // 尾巴繞到前腳邊
  if (col) R(g, col, 6, 10, 1, 2);
}
// 頭像（16×16 臉）：卡片、頭上按鈕的泡泡
function pwFace(g, kind, F, col) {
  if (kind === 'dog') {
    pwShape(g, [[4, 3, 8, 9, F.a], [5, 12, 6, 2, F.a]]);
    R(g, F.A, 1, 3, 3, 7); R(g, OUT, 1, 2, 3, 1); R(g, OUT, 0, 3, 1, 7); R(g, OUT, 1, 10, 3, 1); R(g, F.A, 12, 3, 3, 7); R(g, OUT, 12, 2, 3, 1); R(g, OUT, 15, 3, 1, 7); R(g, OUT, 12, 10, 3, 1);
    R(g, F.b, 5, 3, 6, 1); R(g, F.w, 5, 8, 6, 4); R(g, F.w, 6, 12, 4, 1);
    if (F.st === 'spot') { R(g, F.s, 9, 3, 3, 3); R(g, F.s, 4, 9, 1, 2); }
    R(g, F.e, 5, 6, 2, 2); R(g, F.e, 9, 6, 2, 2); R(g, '#fff', 5, 6, 1, 1); R(g, '#fff', 9, 6, 1, 1);
    R(g, OUT, 7, 8, 2, 2); R(g, OUT, 7, 10, 1, 1); R(g, OUT, 8, 10, 1, 1); R(g, PW_PINK, 7, 11, 2, 1);
  } else {
    pwShape(g, [[3, 5, 10, 8, F.a], [4, 13, 8, 1, F.a]]);
    for (const x0 of [3, 10]) { R(g, OUT, x0, 1, 3, 4); R(g, F.a, x0 + (x0 === 3 ? 0 : 1), 2, 2, 3); R(g, PW_PINK, x0 + 1, 3, 1, 2); }
    R(g, OUT, 2, 2, 1, 3); R(g, OUT, 13, 2, 1, 3);
    R(g, F.b, 4, 5, 8, 1); R(g, F.w, 5, 10, 6, 3);
    if (F.st === 'stripe') { R(g, F.s, 7, 5, 1, 2); R(g, F.s, 8, 5, 1, 2); R(g, F.s, 3, 8, 2, 1); R(g, F.s, 11, 8, 2, 1); }
    else if (F.st === 'spot') { R(g, F.s, 3, 5, 3, 3); R(g, F.s, 10, 10, 2, 2); }
    R(g, F.e, 5, 8, 2, 2); R(g, F.e, 9, 8, 2, 2); R(g, OUT, 6, 8, 1, 2); R(g, OUT, 10, 8, 1, 2);
    R(g, PW_PINK, 7, 10, 2, 1); R(g, OUT, 7, 11, 1, 1); R(g, OUT, 8, 11, 1, 1);
    R(g, '#d8d0c0', 1, 10, 3, 1); R(g, '#d8d0c0', 12, 10, 3, 1);   // 鬍鬚
  }
  if (col) R(g, col, 5, 14, 6, 1);
}

// 圖：PW_SPR[種類][毛色][有沒有項圈] = { side: [兩步], down, up, sit, sleep, face }；畫過就留著
const PW_SPR = {};
const PW_DRAW = { dog: { side: pwDogSide, down: pwDogDown, up: pwDogUp, sit: pwDogSit }, cat: { side: pwCatSide, down: pwCatDown, up: pwCatUp, sit: pwCatSit } };
function pwSpr(kind, c, col) {
  const key = kind + c + (col ? 1 : 0); if (PW_SPR[key]) return PW_SPR[key];
  const F = (PW_FUR[kind] || PW_FUR.dog)[c] || PW_FUR.dog[0], D = PW_DRAW[kind] || PW_DRAW.dog, cc = col ? PW_RED : null, out = {};
  for (const p of ['side', 'down', 'up', 'sit']) out[p] = [0, 1].map(f => { const [cv, g] = mkc(16, 16); D[p](g, F, f, cc); return cv; });
  out.sleep = [0, 1].map(f => { const [cv, g] = mkc(16, 16); pwSleep(g, F, f, cc, kind === 'cat'); return cv; });
  { const [cv, g] = mkc(16, 16); pwFace(g, kind === 'cat' ? 'cat' : 'dog', F, cc); out.face = cv; }
  return (PW_SPR[key] = out);
}
const PW_FACEU = {};
function pwFaceURL(kind, c, col, sc) {
  sc = sc || 4; const key = kind + c + (col ? 1 : 0) + 'x' + sc; if (PW_FACEU[key]) return PW_FACEU[key];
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
