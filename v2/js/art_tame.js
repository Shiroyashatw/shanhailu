'use strict';
/* V2-4C 多種坐騎與捕捉的畫：驢、騾與七種野外坐騎（照 art_mount.js 馬的三個朝向，換毛色、加耳角紋；騎著、拴著的有鞍，野外的沒有）、
 * 頭像（16×16，沒見過的是剪影）、套索的物品圖示、打聽卡的小圖示（時段、天氣），馴服小遊戲的三個預告（甩、衝、停）與三個對應（抓緊、順著、安撫）。
 * 預告與對應：同一組同一個顏色（紅、黃、藍），形狀各不一樣，一眼對得上。規則在 tame.js。 */
const ZQ_LOOK = {   // b：暗到亮四階；mane 鬃尾；blaze 鼻樑；x 額外的樣子（ear 長耳、horn 角、one 一角、hump 背角、shag 長毛、stripe 虎紋、white 白頭、tail 長尾）
  donkey: { b: ['#3a3a40', '#56565e', '#7a7a82', '#9a9aa2'], mane: '#26262c', blaze: '#e8e4dc', x: ['ear'] },
  mule: { b: ['#3a2c22', '#564232', '#725a44', '#8e745a'], mane: '#2a1e16', blaze: '#d8ccb4', x: ['ear2'] },
  yema: { b: ['#5a3e1c', '#7e5a2c', '#a07a40', '#c09a58'], mane: '#2a1c10', blaze: '#a07a40', x: [] },
  maoniu: { b: ['#16120f', '#2a231e', '#3e342c', '#54483e'], mane: '#16120f', blaze: '#3e342c', x: ['horn', 'shag'] },
  jingjing: { b: ['#4a2e18', '#6e4628', '#8e603a', '#ae7e52'], mane: '#2a1a10', blaze: '#c8a070', x: ['horn'] },
  lushu: { b: ['#7a5a18', '#a88028', '#c8a040', '#e4c060'], mane: '#c0382a', blaze: '#f0ece0', x: ['stripe', 'white'] },
  bo: { b: ['#7e8088', '#a8aab2', '#d0d2d8', '#f0f0f4'], mane: '#1a1a20', blaze: '#f0f0f4', x: ['one'] },
  zouwu: { b: ['#7a3e14', '#a85a22', '#cc7a32', '#eca050'], mane: '#3a6ab0', blaze: '#f0e8d8', x: ['stripe', 'tail'] },
  chenghuang: { b: ['#8a620c', '#b88814', '#dcae2c', '#f4d450'], mane: '#f0e0a0', blaze: '#fff0b0', x: ['hump'] }
};
const ZQ_HORN = '#ece4cc', ZQ_DARK = '#20140c';
// 加在馬身上的樣子：d 0 側身（朝左）、2 背面、3 正面
function zqDeco(L) {
  return (g, d, f) => {
    const c = L.b, x = L.x;
    if (d === 0) {
      if (x.includes('white')) { R(g, '#f0ece0', 1, 4, 4, 3); R(g, '#e0dccc', 2, 2, 3, 2); }
      if (x.includes('stripe')) for (let i = 8; i < 21; i += 3) R(g, ZQ_DARK, i, 8, 1, 4 + (i % 2));
      if (x.includes('shag')) { R(g, OUT, 7, 12, 15, 4); R(g, c[1], 8, 12, 13, 3); for (let i = 8; i < 21; i += 2) R(g, c[0], i, 14, 1, 2); }
      if (x.includes('ear')) { R(g, OUT, 5, 0, 3, 1); R(g, OUT, 7, 0, 1, 3); R(g, c[2], 6, 0, 1, 2); }
      if (x.includes('ear2')) { R(g, OUT, 6, 0, 2, 2); R(g, c[2], 6, 1, 1, 1); }
      if (x.includes('horn')) { R(g, ZQ_HORN, 4, 1, 1, 2); R(g, ZQ_HORN, 3, 0, 1, 1); R(g, ZQ_HORN, 7, 1, 1, 2); R(g, ZQ_HORN, 8, 0, 1, 1); }
      if (x.includes('one')) { R(g, ZQ_HORN, 3, 1, 1, 3); R(g, ZQ_HORN, 2, 0, 1, 1); }
      if (x.includes('hump')) for (const i of [13, 16, 19]) { R(g, OUT, i - 1, 4, 3, 3); R(g, ZQ_HORN, i, 4, 1, 2); }
      if (x.includes('tail')) { R(g, OUT, 22, 13, 2, 7); for (let j = 0; j < 6; j++) R(g, ['#c83a2a', '#e8c040', '#3a8a4a', '#3a6ab0', '#f0f0f0', '#c83a2a'][j], 22 + (j + f) % 2, 13 + j, 1, 1); }
    } else {
      const hy = d === 2 ? 0 : 9;   // 頭頂那一排
      if (x.includes('white') && d === 3) R(g, '#f0ece0', 9, 11, 4, 6);
      if (x.includes('stripe')) for (let j = d === 2 ? 7 : 4; j < (d === 2 ? 16 : 12); j += 3) R(g, ZQ_DARK, 7, j, 8, 1);
      if (x.includes('shag')) { R(g, OUT, 5, d === 2 ? 6 : 3, 12, 10); R(g, c[1], 6, d === 2 ? 7 : 4, 10, 8); }
      if (x.includes('ear')) { R(g, OUT, 7, hy - (d === 2 ? 0 : 2), 2, 3); R(g, OUT, 13, hy - (d === 2 ? 0 : 2), 2, 3); }
      if (x.includes('horn')) { R(g, ZQ_HORN, 7, hy, 1, 2); R(g, ZQ_HORN, 14, hy, 1, 2); }
      if (x.includes('one')) R(g, ZQ_HORN, 10, d === 2 ? 0 : 9, 2, 2);
      if (x.includes('hump')) for (const j of [8, 11, 14]) R(g, ZQ_HORN, 10, d === 2 ? j : j - 4, 2, 1);
    }
  };
}
// 調色盤：照 MT_C 的欄位；bare＝野的不上鞍
const zqPal = (k, bare) => { const L = ZQ_LOOK[k]; return Object.assign({}, MT_C, { b: L.b, mane: L.mane, mane2: L.mane, blaze: L.blaze, deco: zqDeco(L), bare }); };
const ZQ_WSPR = {};   // 野外的那一隻：ZQ_WSPR[種類][d][f]
function buildTameSprites() {
  const base = OBJSPR[O.MT_HORSE];
  for (const k in ZQ_LOOK) {
    const mk = (bare) => [0, 1, 2, 3].map(d => [0, 1].map(s => [0, 1].map(f => {
      const [c, g] = mkc(24, 21), C = zqPal(k, bare);
      if (d === 1) { g.translate(24, 0); g.scale(-1, 1); } else if (d > 1) g.translate(1, 1);
      (d < 2 ? mtSide : d === 2 ? mtUp : mtDown)(g, f, s, C);
      if (SEASON === 3 && !s) snowCap(c, 950 + d);
      return c;
    })));
    MT_SPRK[k] = mk(false); ZQ_WSPR[k] = mk(true).map(d => d[0]);
  }
  // 地圖上拴著的：OVAR 每 8 格一種（tame.js zqKi）
  if (base) for (const k of ZQ_ORDER) { const i = zqKi(k); if (!i || !MT_SPRK[k]) continue; for (let j = 0; j < 8; j++) base.v[i * 8 + j] = MT_SPRK[k][j & 3][j >> 2]; }
}
{ const B0 = buildMountSprites; buildMountSprites = function () { B0(); buildTameSprites(); }; }

/* ---------- 頭像：側身的樣子（24×21，野的不上鞍）；sil＝沒見過的剪影 ---------- */
const ZQ_HEAD = new Map();
function zqHeadURL(k, sil) {
  const key = k + (sil ? '_s' : ''); if (ZQ_HEAD.has(key)) return ZQ_HEAD.get(key);
  const [c, g] = mkc(24, 21); mtSide(g, 0, 0, ZQ_LOOK[k] ? zqPal(k, true) : Object.assign({}, MT_C, { bare: k !== 'horse' }));
  if (sil) { g.globalCompositeOperation = 'source-in'; R(g, '#4a5a66', 0, 0, 24, 21); }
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
  const fr = mv && mv.type === 'move' ? ((now - mv.t0) / mv.dur < 0.5 ? 0 : 1) : e.eat > S.t ? ((now / 450) | 0) % 2 : 0;
  vg.drawImage(W[e.fx > 0 ? 1 : 0][fr], sx - 4, sy - 5 - Math.round(p[2] || 0) + (e.eat > S.t && !fr ? 1 : 0));
  if (typeof seeBang === 'function') seeBang(e, sx, sy - 3, now);
}; }
