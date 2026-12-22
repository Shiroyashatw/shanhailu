'use strict';
/* V2-4C 多種坐騎與捕捉的畫：驢、騾與七種野外坐騎（照 art_mount.js 馬的三個朝向，換毛色、加耳角紋；騎著、拴著的有鞍，野外的沒有）、
 * 頭像（16×16，沒見過的是剪影）、套索的物品圖示、打聽卡的小圖示（時段、天氣），馴服小遊戲的三個預告（甩、衝、停）與三個對應（抓緊、順著、安撫）。
 * 預告與對應：同一組同一個顏色（紅、黃、藍），形狀各不一樣，一眼對得上。規則在 tame.js。 */
const ZQ_STR = '#3a2018';
// 直條紋：身上每隔幾格一道，上寬下尖；只畫在有身子的格子
function zqStripe(G, d, by, ch) {
  const on = (x, y) => { if (G.c[y * G.w + x] && '1234w'.includes(G.c[y * G.w + x])) cbSet(G, x, y, ch); };
  if (d === 0) for (const x of [5, 8, 11, 14]) for (let i = 0; i < 4; i++) on(x + (i > 2 ? 1 : 0), 7 + by + i);
  else for (const y of d === 2 ? [6, 11, 13] : [2, 9, 11]) for (let x = 6; x < 16; x++) if (x < 9 || x > 12) on(x, y);
}
const zqDots = (G, L, ch) => { for (const [x, y, c] of L) cbSet(G, x, y, c || ch); };
/* b：暗到亮四階；mane 鬃尾；blaze 鼻樑；其餘照 mtSide 的欄位：sk 身形、leg 腿長、ear 耳、wild 亂鬃、pal 字母、
 * face 頭像上加的、under 畫在身子後面（尾）、coat 身上的紋、deco 頭上與背上的（角、長毛）。面：0 側、2 背、3 正 */
const ZQ_LOOK = {
  donkey: { b: ['#3a3844', '#5c5a66', '#83818c', '#a5a3a8'], mane: '#2c2832', blaze: '#eee8de', leg: 5, ear: 4 },
  mule: { b: ['#38282a', '#5a4238', '#7c5c48', '#a07e60'], mane: '#2a1e1e', blaze: '#dccfb8', leg: 6, ear: 2 },
  yema: { b: ['#5a3c2c', '#8a6234', '#b48a4c', '#d4ae6c'], mane: '#33221a', blaze: '#d4ae6c', wild: 1 },
  maoniu: { b: ['#17121a', '#2c242a', '#453a3a', '#645650'], face(G, y) { zqDots(G, [[11, y, 'H'], [11, y - 1, 'h'], [10, y - 2, 'h'], [10, y - 3, 'h'], [11, y - 4, 'h'], [12, y, 'H'], [12, y - 1, 'h'], [16, y + 1, 'H'], [17, y, 'h'], [18, y - 1, 'h'], [18, y - 2, 'h'], [18, y - 3, 'h'], [17, y - 4, 'h'], [17, y - 1, 'H']], 'h'); for (let x = 0; x < 14; x++) { cbSet(G, x, 20, x % 3 ? '1' : '0'); if (x % 2) cbSet(G, x, 19, '1'); } for (const x of [12, 14, 15]) cbSet(G, x, y + 1, '1'); }, mane: '#17121a', blaze: '#8e8078', sk: 'ox', pal: { h: '#f2e8cc', H: '#b4a68c', e: '#f0d8a0' },
    coat(G, d, pose, by) {   // 長毛垂到膝下，一撮一撮
      const s = { w1: 1, w3: 1, r1: 1, r3: 1, s1: 1 }[pose] ? 1 : 0;
      if (d === 0) for (let x = 4; x < 17; x++) { cbSet(G, x, 13 + by, '1'); cbSet(G, x, 14 + by, (x + s) % 3 ? '1' : '2'); cbSet(G, x, 15 + by, (x + s) % 3 ? '0' : '2'); if ((x + s) % 2) cbSet(G, x, 16 + by, '0'); }
      else for (let x = 5; x < 17; x++) { cbSet(G, x, 14, '1'); cbSet(G, x, 15, (x + s) % 3 ? '0' : '1'); if ((x + s) % 2) cbSet(G, x, 16, '0'); } },
    deco(G, d, pose, hx, hy) { zqDots(G, d === 0 ? [[17 + hx, 5 + hy, 'h'], [16 + hx, 4 + hy, 'h'], [16 + hx, 3 + hy, 'H'], [20 + hx, 5 + hy, 'h'], [21 + hx, 4 + hy, 'h'], [21 + hx, 3 + hy, 'h'], [20 + hx, 2 + hy, 'H']]
      : [[7, d === 2 ? 1 : hy], [6, d === 2 ? 1 : hy], [5, d === 2 ? 0 : hy - 1], [14, d === 2 ? 1 : hy], [15, d === 2 ? 1 : hy], [16, d === 2 ? 0 : hy - 1]], 'h'); } },
  jingjing: { b: ['#4c2c24', '#7a4c32', '#a26c46', '#c4925e'], face(G, y) { zqDots(G, [[11, y, 'H'], [11, y - 1, 'h'], [10, y - 2, 'h'], [10, y - 3, 'h'], [11, y - 4, 'h'], [12, y, 'H'], [12, y - 1, 'h'], [16, y + 1, 'H'], [17, y, 'h'], [18, y - 1, 'h'], [18, y - 2, 'h'], [18, y - 3, 'h'], [17, y - 4, 'h'], [17, y - 1, 'H']], 'h'); for (let i = 0; i < 9; i++) cbSet(G, i > 5 ? 0 : 1, y + 5 + i, 'm'); }, mane: '#2a1a18', blaze: '#e2c8a4', sk: 'ox', pal: { h: '#f2e8cc', H: '#b4a68c' }, tail: 1,
    under(G, d, pose, by) { const t = MT_SK.eq.tail[MT_POSE[pose].t]; cbPut(G, t[0], t[1], t[2] + by); },   // 牛的身、馬的尾
    deco(G, d, pose, hx, hy) {
      if (d === 2) for (let y = 10; y < 18; y++) { cbSet(G, 10, y, 'm'); cbSet(G, 11, y, 'M'); }
      zqDots(G, d === 0 ? [[17 + hx, 5 + hy], [17 + hx, 4 + hy], [18 + hx, 3 + hy, 'H'], [20 + hx, 5 + hy], [21 + hx, 4 + hy], [21 + hx, 3 + hy, 'H']] : [[7, d === 2 ? 1 : hy - 1], [7, d === 2 ? 0 : hy - 2], [14, d === 2 ? 1 : hy - 1], [14, d === 2 ? 0 : hy - 2]], 'h'); } },
  lushu: { b: ['#7a4c20', '#b07c2c', '#d4a444', '#ecca72'], face(G, y) { for (let j = y - 4; j < y + 13; j++) for (let x = 7; x < 24; x++) { const c = G.c[j * 24 + x]; if (j < y + 9 || x > 13) { if (c && '23w'.includes(c)) cbSet(G, x, j, 'u'); else if (c === '1') cbSet(G, x, j, 'v'); } } for (const [x, j] of [[5, 11], [6, 11], [7, 12], [5, 14], [6, 14], [7, 15], [8, 15], [11, 13], [12, 13]]) cbSet(G, x, y + j, 'q'); }, mane: '#d8402e', blaze: '#fffaf0', pal: { q: ZQ_STR, u: '#fffaf0', v: '#d8d0cc' },
    coat: (G, d, pose, by) => zqStripe(G, d, by, 'q'),
    deco(G, d, pose, hx, hy) {   // 白首：整個頭換成白的
      const [x0, x1, y0, y1] = d === 0 ? [16 + hx, 22 + hx, hy + 1, hy + 7] : d === 2 ? [8, 13, 0, 3] : [7, 14, hy - 1, hy + 9];
      for (let y = Math.max(0, y0); y <= y1; y++) for (let x = x0; x <= Math.min(23, x1); x++) { const c = G.c[y * G.w + x]; if (c && '234'.includes(c)) cbSet(G, x, y, 'u'); else if (c === '1') cbSet(G, x, y, 'v'); } } },
  bo: { b: ['#6c6a80', '#a4a4b4', '#d4d4dc', '#f8f6f2'], face(G, y) { zqDots(G, [[15, y, 'H'], [16, y, 'H'], [16, y - 1, 'h'], [17, y - 1, 'H'], [17, y - 2, 'h'], [18, y - 3, 'h'], [18, y - 2, 'h'], [19, y - 4, 'h'], [17, y + 12, 'T'], [19, y + 13, 'T'], [21, y + 12, 'T']]); }, mane: '#1e1a26', blaze: '#fffdf8', pal: { h: '#f6dc8c', H: '#c49a4c', T: '#ffffff' },
    deco(G, d, pose, hx, hy) { if (d === 0) hy = Math.max(0, hy); zqDots(G, d === 0 ? [[20 + hx, 1 + hy, 'H'], [21 + hx, 1 + hy, 'h'], [21 + hx, hy, 'h'], [22 + Math.min(1, hx), hy, 'h'], [22 + Math.min(1, hx), hy - 1, 'h'], [21 + hx, 7 + hy, 'T'], [19 + hx, 7 + hy, 'T']]   // 一角、鋸牙
      : d === 2 ? [[10, 0, 'h'], [11, 0, 'H']] : [[10, hy - 1, 'h'], [11, hy - 1, 'H'], [10, hy - 2, 'h'], [9, hy + 9, 'T'], [12, hy + 9, 'T']]); } },
  zouwu: { b: ['#8a3c22', '#c2602a', '#e8903e', '#f8bc64'], face(G, y) { [[2, 14], [1, 13], [0, 12], [0, 11], [0, 10], [0, 9], [0, 8], [0, 7], [0, 6], [1, 5], [1, 4]].forEach(([x, j], i) => { const c = 'ABCEF'[(i >> 1) % 5]; cbSet(G, x, y + j, c); cbSet(G, x + 1, y + j, c); }); }, mane: '#3a6ab0', blaze: '#fff4e0', sk: 'cat', paw: 'w', tail: 1, pal: { q: ZQ_STR, p: '#c85a5a', A: '#d83a30', B: '#f2cc48', C: '#48a05a', E: '#4a80cc', F: '#f8f4ec', e: '#2a6a3a' },
    under(G, d, pose, by) {   // 尾比身子長：從臀後甩上來、彎過背後，五色一節一節
      const t = MT_POSE[pose].t, P = t === 2 ? [[3, 9], [2, 8], [1, 7], [0, 6], [0, 5], [1, 4], [2, 3], [3, 3], [4, 4]] : t ? [[3, 9], [2, 8], [1, 7], [1, 6], [1, 5], [1, 4], [2, 3], [3, 2], [4, 1], [5, 1], [6, 2]] : [[3, 9], [2, 8], [1, 7], [1, 6], [1, 5], [2, 4], [2, 3], [3, 2], [4, 2], [5, 2], [6, 3]];
      P.forEach(([x, y], i) => { const c = 'ABCEF'[(i >> 1) % 5]; cbSet(G, x, y + by, c); cbSet(G, x + 1, y + by, c); }); },
    coat: (G, d, pose, by) => { zqStripe(G, d, by, 'q'); if (d === 0) zqDots(G, [[6, 10 + by, 'E'], [9, 10 + by, 'C'], [13, 11 + by, 'E'], [10, 12 + by, 'A']]); },
    deco(G, d, pose, hx, hy) { zqDots(G, d === 0 ? [[17 + hx, 4 + hy], [19 + hx, 4 + hy], [18 + hx, 5 + hy]] : d === 3 ? [[10, hy + 1], [11, hy + 1], [10, hy + 2]] : [[9, 1], [12, 1], [10, 2], [11, 2]], 'q');
      if (d === 2) for (let i = 0; i < 9; i++) { const c = 'ABCEF'[(i >> 1) % 5], x = 10 + (i > 3 ? (MT_POSE[pose].t ? 1 : 0) + (i > 6 ? 1 : 0) : 0); cbSet(G, x, 11 + i - (i > 7 ? 1 : 0), c); cbSet(G, x + 1, 11 + i - (i > 7 ? 1 : 0), c); } } },
  chenghuang: { b: ['#96601c', '#d0982c', '#f2c440', '#ffe680'], face(G, y) { zqDots(G, [[1, y + 13, 'H'], [1, y + 12, 'h'], [0, y + 11, 'h'], [0, y + 10, 'h'], [0, y + 9, 'h'], [1, y + 8, 'H']]); }, mane: '#fff4d0', blaze: '#fff6d8', sk: 'fox', paw: '1', pal: { h: '#fffaf0', H: '#c4a47c' },
    deco(G, d, pose, hx, hy, by) {   // 狐身，背上有角：兩根往後彎的大角，在鞍的前後
      if (d === 0) zqDots(G, [[6, 8 + by, 'H'], [6, 7 + by, 'h'], [5, 6 + by, 'h'], [5, 5 + by, 'h'], [4, 4 + by, 'H'], [15, 8 + by, 'H'], [15, 7 + by, 'h'], [15, 6 + by, 'h'], [14, 5 + by, 'h'], [13, 4 + by, 'H']]);
      else zqDots(G, d === 2 ? [[10, 5, 'H'], [11, 5, 'H'], [10, 4, 'h'], [10, 13, 'H'], [11, 13, 'H'], [10, 12, 'h']] : [[10, 2, 'H'], [11, 2, 'H'], [10, 1, 'h'], [10, 0, 'h']]); } }
};
// 調色盤：照 MT_C 的欄位；bare＝野的不上鞍
const zqPal = (k, bare) => Object.assign({}, MT_C, ZQ_LOOK[k], { mane2: ZQ_LOOK[k].mane, bare });
const ZQ_WSPR = {};   // 野外的那一隻：ZQ_WSPR[種類][d][f]
function buildTameSprites() {
  const base = OBJSPR[O.MT_HORSE];
  for (const k in ZQ_LOOK) {
    MT_SPRK[k] = [0, 1, 2, 3].map(d => [0, 1].map(s => ['s0', 's1'].map(q => mtFrame(k, d, s, q))));
    ZQ_WSPR[k] = [0, 1].map(d => ['s0', 's1'].map(q => mtFrame(k, d, 0, q, 1)));
  }
  // 地圖上拴著的：OVAR 每 8 格一種（tame.js zqKi）
  if (base) for (const k of ZQ_ORDER) { const i = zqKi(k); if (!i || !MT_SPRK[k]) continue; for (let j = 0; j < 8; j++) base.v[i * 8 + j] = MT_SPRK[k][j & 3][j >> 2]; }
}
{ const B0 = buildMountSprites; buildMountSprites = function () { B0(); buildTameSprites(); }; }

/* ---------- 頭像：側臉（24×21，朝左；格子朝右畫再翻）；sil＝沒見過的剪影 ---------- */
const ZQ_FACE = {   // 各種身形的臉；眼睛 e、亮點 W
  eq: ['......mm3332222..........', '.....mmm33333222........', '....mmmM333333222.......', '...mmmMM3333ee322w......', '...mmmM33332eW222ww.....', '..mmmMM333322222222w....', '..mmmM33332222222222w...', '..mmMM333222222222222w..', '.mmmM33332222222222222w.', '.mmmM33322222212222222k2', '.mmmM3332222221.22222kk2', '.mmM33332222211..222222.', '.mmM33322222211...12211.', 'mmmM33322222211....111..', 'mmM33332222221..........', 'mmM33332222221..........', 'mmM33322222221..........'],
  ox: ['...........33332........', '.33.....333333322.......', '3333.33333333322........', '333313333333ee322.......', '333331113333eW2222......', '33333333333222222222....', '3333333332222222222ww...', '333333332222222222wwww..', '3333333222222222221wwkw.', '333333222222222211.wwww.', '333332222222221..11wwkw.', '33332222222221.....111..', '3332222222221...........', '332222222221............'],
  cat: ['.....33.......33........', '....3pp3.....3pp3.......', '....3pp333q3333p3.......', '....3333q3q3q3332.......', '...33q333q3q333222......', '...3q3333333332q22......', '...33Wee333Wee2222......', '...q3ee3333ee322q2......', '...333333ww32222222.....', '..3wwwwwpppwwwwww2......', '..3qwwwwwpwwwwwwq.......', '..33wwwwkwkwwwww........', '..q33wwkwwwkwww.........', '..3333wwwwwwww..........', '..3q33wwwwwww2..........', '..333q3wwwww22..........'],
  fox: ['......1.......1.........', '......33.....33.........', '.....3113...3113........', '.....31133333113........', '.....3333333333.........', '....333333333322........', '....3333333322222.......', '...3333333ee2222222.....', '...3333333eW222222222...', '...3333332222222222222kk', '...ww333222222wwwwwwwwk.', '..wwwww2222wwwwwwwww....', '..wwwwwwwwwwwwww........', '..33wwwwwwwwww..........', '.3333wwwwwwww...........', '.33333wwwwwww...........', '.33333wwwwwww...........']
};
const ZQ_HEAD = new Map();
function zqFace(k) {
  const C = ZQ_LOOK[k] ? zqPal(k, true) : MT_C, G = cbNew(24, 21), sk = C.sk || 'eq', F = ZQ_FACE[sk], y = 21 - F.length + (C.ear > 3 ? 2 : 0);
  cbPut(G, F, 0, y);
  if (sk === 'eq') {
    const n = [0, 3, 4, 5, 7][C.ear || 1]; for (let i = 0; i < n; i++) { const w = i > 0 && i < n - 1 ? 2 : 1; for (let j = 0; j < w; j++) { cbSet(G, 9 + j, y - 1 - i, j ? '1' : '3'); cbSet(G, 14 + j, y - 1 - i, j ? '1' : '2'); } }
    if (C.wild) for (const [x, yy] of [[5, 0], [3, 2], [2, 4], [0, 7], [0, 10], [7, -1], [12, 1], [13, 2]]) { cbSet(G, x, y + yy, 'm'); cbSet(G, x, y + yy - 1, 'm'); }   // 亂鬃
  }
  if (C.face) C.face(G, y);
  const [c, g] = mkc(24, 21); g.translate(24, 0); g.scale(-1, 1); g.drawImage(cbPaint(G, Object.assign(mtLetters(C), { W: '#fffdf6', e: '#1a1420' }), OUT), 0, 0); return c;
}
function zqHeadURL(k, sil) {
  const key = k + (sil ? '_s' : ''); if (ZQ_HEAD.has(key)) return ZQ_HEAD.get(key);
  const c = zqFace(k), g = c.getContext('2d');
  if (sil) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-in'; R(g, '#4a5a66', 0, 0, 24, 21); }
  const u = c.toDataURL(); ZQ_HEAD.set(key, u); return u;
}

/* ---------- 小圖示（12×12）：套索、時段、天氣、預告、對應 ---------- */
const ZQ_ICP = { o: OUT, r: '#d84a3a', R: '#f08a7a', y: '#e8b830', Y: '#fff0a0', b: '#4a8ad8', B: '#a8d0f8', w: '#f4f0e6', g: '#8a9aa6', k: '#c8a060', K: '#8a6a3a', s: '#f2c040', m: '#e8e0b0', n: '#7ac06a' };
const ZQ_ICON = {
  lasso: ['............', '...KKKKK....', '..K.....K...', '.K.......K..', '.K.......K..', '.K.......K..', '..K.....K...', '...KKKKKK...', '........K...', '.........K..', '.........kK.', '..........k.'],
  day: ['.....s......', '..s..s..s...', '...s...s....', '....sss.....', '.s.sssss.s..', '...sssss....', '....sss.....', '...s...s....', '..s..s..s...', '.....s......', '............', '............'],
  night: ['............', '....mmm.....', '...mm.......', '..mm........', '..mm........', '..mm........', '..mm........', '...mm.......', '....mmm.....', '..........w.', '.........www', '..........w.'],
  dusk: ['............', '............', '............', '....sss.....', '...sssss....', '..sssssss...', 'oooooooooooo', '.KKKKKKKKKK.', '..KKKKKKKK..', '............', '............', '............'],
  clear: ['.....s......', '..s..s..s...', '...s...s....', '....sss.....', '.s.sssss.s..', '...sssss....', '....sss.....', '...s...s....', '..s..s..s...', '.....s......', '............', '............'],
  snow: ['.....B......', '..B..B..B...', '...B.B.B....', '....BBB.....', '.BBBBwBBBB..', '....BBB.....', '...B.B.B....', '..B..B..B...', '.....B......', '............', '............', '............'],
  any: ['............', '...gggg.....', '..gwwwwg....', '.gwwwwwwgg..', '.gwwwwwwwwg.', '..gggggggg..', '....s.......', '...sss......', '..sssss.....', '...sss......', '....s.......', '............'],
  // 特性：馱（布袋）、涉水（水波）、威（虎牙）
  pack: ['............', '....oooo....', '...oKkKo....', '..oooooooo..', '.okkkkkkkko.', '.okKkkkkKko.', '.okkkkkkkko.', '.okkkkkkkko.', '.okKkkkkKko.', '.okkkkkkkko.', '..oooooooo..', '............'],
  wade: ['............', '............', '............', '..b...b...b.', '.bBb.bBb.bBb', 'b...b...b...', '............', '..b...b...b.', '.bBb.bBb.bBb', 'b...b...b...', '............', '............'],
  awe: ['............', '.oooooooooo.', '.owwwwwwwwo.', '.oowowwowoo.', '..owowwowo..', '..ow.oo.wo..', '..ow....wo..', '...w....w...', '...o....o...', '............', '............', '............'],
  ask: ['............', '...oooooo...', '..owwwwwwo..', '..owoooowo..', '...o..owwo..', '.....owwo...', '....owwo....', '....owo.....', '.....o......', '....owo.....', '....owo.....', '.....o......'],
  ok: ['............', '..........nn', '.........nn.', '........nn..', '.......nn...', 'nn....nn....', '.nn..nn.....', '..nnnn......', '...nn.......', '............', '............', '............'],
  no: ['............', 'rr......rr..', '.rr....rr...', '..rr..rr....', '...rrrr.....', '....rr......', '...rrrr.....', '..rr..rr....', '.rr....rr...', 'rr......rr..', '............', '............'],
  // 預告：甩（紅色鋸齒）、衝（黃色雙箭頭）、停（藍色馬蹄釘地）
  shake: ['............', '.r.......r..', 'rRr.....rRr.', '.rRr...rRr..', '..rRr.rRr...', '...rRrRr....', '....rRr.....', '...rRrRr....', '..rRr.rRr...', '.rRr...rRr..', 'rRr.....rRr.', '.r.......r..'],
  charge: ['............', '.y....y.....', '.yy...yy....', '.yYy..yYy...', '.yYYy.yYYy..', '.yYYYyyYYYy.', '.yYYYyyYYYy.', '.yYYy.yYYy..', '.yYy..yYy...', '.yy...yy....', '.y....y.....', '............'],
  halt: ['............', '..bbbbbbbb..', '..bBBBBBBb..', '..bbbbbbbb..', '....bBBb....', '....bBBb....', '....bBBb....', '....bBBb....', '...bbBBbb...', '..bBBBBBBb..', '.bbbbbbbbbb.', '............'],
  // 對應：抓緊（紅：拳頭握繩）、順著（黃：彎箭頭）、安撫（藍：手掌與心）
  grip: ['............', '.KK.........', '..KK........', '...KrrrrK...', '...rRRRRrK..', '..rRrRrRr.K.', '..rRRRRRr..K', '..rRRRRRr...', '...rRRRr....', '...rrrrr....', '...rRRRr....', '............'],
  follow: ['............', '.......y....', '.......yy...', '..yyyyyyYy..', '.yYYYYYYYYy.', 'yY.yyyyyYy..', 'yY.....yy...', 'yY.....y....', 'yY..........', '.yY.........', '..yyyy......', '............'],
  soothe: ['............', '..b.b.b.....', '.bBbBbBb....', '.bBBBBBb.b..', '.bBBBBBbbBb.', '.bBBBBBBBb..', '..bBBBBBb...', '...bBBBb....', '....bbb..rr.', '........rRRr', '.........rr.', '............']
};
const ZQ_ICU = {};
function zqIco(k) {
  if (ZQ_ICU[k]) return ZQ_ICU[k];
  const [c, g] = mkc(12, 12); PX(g, ZQ_ICON[k], ZQ_ICP, 0, 0); ZQ_ICU[k] = c; return c;
}
const ZQ_ICUU = {}, zqIcoURL = (k) => ZQ_ICUU[k] || (ZQ_ICUU[k] = zqIco(k).toDataURL());
// 套索的物品圖示：16×16（icons.js 先查 ICON16）
{ const [c, g] = mkc(16, 16); g.drawImage(zqIco('lasso'), 2, 2); ICON16.set('zq_lasso', c); }
// 野外的那一隻：畫 24×21 的身子（照朝左右、走路換步、吃餌時低頭嚼）；挨打一樣閃
{ const DE0 = drawEnt; drawEnt = function (e, p, now) {
  const c = e.zq && typeof ZQ_CATCH !== 'undefined' && ZQ_CATCH[e.zq], W = c && ZQ_WSPR[c.spr || e.zq];
  if (!W) return DE0(e, p, now);
  const sx = Math.round(p[0] * 16 - camx), sy = Math.round(p[1] * 16 - camy), mv = ANIM.get(e.id), fl = FLASH.get(e.id);
  if (fl && fl >= now && ((now / 55) | 0) % 2) return;
  const go = mv && mv.type === 'move', d = e.fx > 0 ? 1 : 0, fr = go ? ((now - mv.t0) / mv.dur < 0.5 ? 0 : 1) + (((e.x + e.y) & 1) << 1) : ((now / 450) | 0) % 2;
  vg.drawImage(ZQ_LOOK[c.spr || e.zq] ? mtFrame(c.spr || e.zq, d, 0, (go ? (e.fl ? 'r' : 'w') : 's') + fr, 1) : cbPetWild(c.spr || e.zq, d, go, fr), sx - 4, sy - 5 - Math.round(p[2] || 0) + (e.eat > S.t && !fr ? 1 : 0));
  if (typeof seeBang === 'function') seeBang(e, sx, sy - 3, now);
}; }
