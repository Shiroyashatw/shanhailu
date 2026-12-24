'use strict';
/* V2-8B 灰窯鎮窯市、渡陰關關前市的畫（物件 8200–8215）與地面疊畫。規則在 mk_huiyao.js、mk_duyin.js。
 * 畫法接 art_land2.js、art_prop2.js 的共用零件：ccL 描外框、CCT／DDT 五階色、光從左上；放在外頭的冬天積雪（ccDef 最後一個參數）。 */
Object.assign(O, { XBK_ARCH: 8200, XBK_PIL: 8201, XBK_KILN: 8202, XBK_RACK: 8203, XBK_JARS: 8204, XBK_LAMP: 8205, XBK_FLAG: 8206, XBK_BOXES: 8207,
  XBK_HITCH: 8208, XBK_PASS: 8209, XBK_SHELF: 8210, XBK_WHEEL: 8211, XBK_STOVE: 8212, XBK_SCALE: 8213, XBK_WOOD: 8214, XBK_LOAD: 8215 });
(function () {
  const d = (id, n, l, t) => { ODEF[id] = { n, b: true, s: false, l: l || 0, t }; };
  d(O.XBK_ARCH, '市集牌樓', 0, '市集口的牌樓，柱腳被來往的車磨得發亮。');
  d(O.XBK_KILN, '小窯', 3.2, '燒碗用的小圓窯，窯口整天透著紅光。站近了，臉上熱烘烘的。');
  d(O.XBK_RACK, '曬坯架', 0, '一層一層晾著還沒進窯的泥坯，風一吹就乾得快。');
  d(O.XBK_JARS, '瓦罐堆', 0, '出窯的瓦罐一個疊一個，敲起來噹噹響。');
  d(O.XBK_LAMP, '市集的燈', 3.6, '市集的燈，天一黑就有人來點。');
  d(O.XBK_FLAG, '布招', 0, '鋪子的布招，上頭畫著裡面賣什麼。');
  d(O.XBK_BOXES, '箱籠', 0, '疊好的箱籠，每一只都捆了兩道繩，貼著貨主的紅條。');
  d(O.XBK_HITCH, '拴馬樁', 0, '一排木樁，繩子勒出一道道的溝。');
  d(O.XBK_PASS, '過關號牌架', 0, '一格一格掛著木號牌。車隊領了號，在這裡等著叫。');
  d(O.XBK_SHELF, '貨架', 0, '擺得滿滿的貨架。');
  d(O.XBK_WHEEL, '拉坯輪', 0, '腳踩的拉坯輪，上頭還有一只沒拉完的碗。');
  d(O.XBK_STOVE, '茶灶', 2.6, '小泥灶上坐著一把大茶壺，壺嘴一直冒著白煙。');
  d(O.XBK_SCALE, '大秤', 0, '秤貨的大秤，秤砣磨得圓圓的。');
  d(O.XBK_WOOD, '柴垛', 0, '劈好的窯柴，碼得整整齊齊。');
  d(O.XBK_LOAD, '貨堆', 0, '等著上車的布綑和麻包。');
  ODEF[O.XBK_PIL] = Object.assign({}, ODEF[O.XBK_ARCH]);
})();
// 門上的小招牌（8×8）
Object.assign(ICONS, {
  xbk_jar: [['..oooo..', '..obbo..', '.obbbbo.', 'obLbbbbo', 'obLbbbbo', 'obbbbbbo', '.obbbbo.', '..oooo..'], { b: '#b86238', L: '#e8a070' }],
  xbk_tea: [['..w..w..', '.w..w...', '........', 'oooooo..', 'oLbbboo.', 'oLbbbo.o', '.obboo..', '..oo....'], { b: '#3f8a80', L: '#8ad0c0', w: '#8a7a70' }],
  xbk_cart: [['........', 'oooooo..', 'obLbbo..', 'obbbbooo', 'oooooo..', '.o..o...', 'o.oo.o..', '.o..o...'], { b: '#b5804f', L: '#e0b080' }],
  xbk_box: [['........', '.oooooo.', 'obLrbbbo', 'obbrbbbo', 'orrrrrro', 'obbrbbbo', 'obbrbbbo', '.oooooo.'], { b: '#b5804f', L: '#e0b080', r: '#c04030' }]
});
Object.assign(BSIGN, { hy_xbtao: 'xbk_jar', hy_xbcha: 'xbk_tea', dy_xbche: 'xbk_cart', dy_xbcang: 'xbk_box' });

const XBK_BK = ramp('#b0583c');   // 窯市的紅磚
// 罐：矮胖、束口、上半一道釉
function xbkPot(g, cx, by, w, T, lid) {
  const h = Math.round(w * .95), p = []; for (let j = 0; j < h; j++) { const u = j / (h - 1); p.push(Math.max(3, Math.round(w * (u < .16 ? .58 : .62 + .38 * Math.sin(Math.min(1, u * 1.15) * Math.PI))))); }
  ccL(g, (q) => { ddPot(q, cx, by - h, p, T); R(q, T[4], Math.round(cx - w * .3), by - h, Math.max(2, Math.round(w * .5)), 1); });
  if (lid) { R(g, CCT.cl[3], Math.round(cx - w * .28), by - h - 1, Math.round(w * .56), 2); R(g, CCT.rd[2], Math.round(cx - w * .28), by - h + 1, Math.round(w * .56), 1); } else R(g, T[0], Math.round(cx - w * .2), by - h, Math.max(1, Math.round(w * .4)), 1);
}
ccDef('XBK_ARCH', 0, (g, v) => {   // v0 窯市：紅磚柱、瓦頂、橫匾上一排小罐，寬五格；v1 關前市：石柱、木匾、兩面小旗，寬四格
  const W = v ? 64 : 80, P = v ? CCT.st : XBK_BK, wd = CCT.wd;
  for (const x of [1, W - 13]) { ccSh(g, x - 1, 61, 14); ccL(g, (q) => { ccBrick(q, x + 1, 18, 10, 41, P, 4, 6, 81 + x); R(q, P[4], x + 1, 18, 1, 41); ccBox(q, x, 57, 12, 5, CCT.st); ccBox(q, x, 17, 12, 3, CCT.st); }); }
  ccL(g, (q) => { ccLog(q, 4, 13, W - 8, 4, wd); ddBox(q, 14, 14, W - 28, 13, v ? CCT.dk : DDT.dl, 1); R(q, DDT.br[3], 15, 15, W - 30, 1); R(q, DDT.br[1], 15, 25, W - 30, 1); });
  ccL(g, (q) => {   // 瓦頂：兩端微微翹
    for (let x = 0; x < W; x++) { const e = Math.abs(x + .5 - W / 2) / (W / 2), up = e > .86 ? 2 : e > .72 ? 1 : 0, T = CCT.sl, k = x % 4; R(q, T[k === 0 ? 1 : k === 1 ? 4 : 3], x, 5 - up, 1, 6); R(q, T[k === 0 ? 0 : 2], x, 11 - up, 1, 2); }
    ccLog(q, 6, 2, W - 12, 3, v ? CCT.bk : XBK_BK);
  });
  const m = W >> 1;
  if (!v) { [[-15, 6, DDT.po], [-6, 8, DDT.py], [5, 8, DDT.po], [15, 6, DDT.cd]].forEach(([a, w, T]) => xbkPot(g, m + a, 24, w, T)); }
  else { ccL(g, (q) => { ddBox(q, m - 9, 17, 14, 6, DDT.wh); R(q, CCT.rd[2], m - 5, 17, 1, 6); R(q, CCT.rd[2], m + 1, 17, 1, 6); R(q, DDT.wh[2], m + 5, 21, 5, 1); }); for (const x of [m - 5, m + 2]) ccL(g, (q) => ddBall(q, x, 23, 2, 2, DDT.yl)); }
  for (const [x, c] of [[8, v ? DDT.bl : CCT.rd], [W - 16, v ? CCT.rd : DDT.yl]]) ccL(g, (q) => { for (let j = 0; j < 12; j++) R(q, c[j < 1 ? 4 : 2], x, 20 + j, 8 - (j > 9 ? (j - 9) * 2 : 0), 1); R(q, c[3], x, 20, 2, 10); });
}, 1);
ccDef('XBK_KILN', 260, (g, v, f) => {
  const B = XBK_BK; ccSh(g, 1, 45, 30);
  ccL(g, (q) => ccMask(q, (m) => { ccBrick(m, 2, 15, 28, 31, B, 4, 6, 91); for (let y = 15; y < 46; y++) { R(m, B[4], 3, y, 1, 1); R(m, B[1], 26, y, 4, 1); } }, (x, y) => { const u = (x + .5 - 16) / 14; return y > 29 || (1 - u * u) * 15 > 30 - y; }));
  ccL(g, (q) => { ccBrick(q, 12, 6, 8, 11, B, 3, 5, 92); ccBox(q, 11, 5, 10, 3, CCT.st); ccBox(q, 1, 43, 30, 3, CCT.st); });
  ccL(g, (q) => { for (let a = 0; a <= 10; a++) { const t = Math.PI * a / 10; R(q, a % 2 ? '#e8a884' : B[3], Math.round(16 - Math.cos(t) * 8) - 1, Math.round(35 - Math.sin(t) * 7) - 1, 3, 3); } });
  ccArch(g, 9, 31, 14, 13, '#22100e'); for (const [x, w, h, p] of [[12, 6, 6, 0], [20, 6, 6, 2], [16, 8, 9, 1]]) ccFire(g, x, 44, w, h, (f + p) % 4);
  R(g, 'rgba(255,170,80,.4)', 7, 45, 18, 1); ccWisp(g, 15, 6, f); ccWisp(g, 18, 7, f + 2);
}, 1);
ccDef('XBK_RACK', 0, (g, v) => {
  const W = DDT.wh, C = ramp('#b8a890'); ccSh(g, 0, 29, 32);
  ccL(g, (q) => { for (const x of [1, 15, 29]) ddLeg(q, x, 4, 26, DDT.wb); for (const y of [9, 18, 26]) { R(q, W[4], 0, y, 32, 1); R(q, W[2], 0, y + 1, 32, 1); R(q, W[0], 0, y + 2, 32, 1); } });
  for (const y of [9, 18, 26]) for (let i = 0; i < 4; i++) {
    const x = 3 + i * 7 + (i > 1 ? 1 : 0), k = (i + y + v) % 3;
    ccL(g, (q) => { if (k === 0) { R(q, C[4], x, y - 3, 6, 1); R(q, C[3], x, y - 2, 4, 1); R(q, C[2], x + 4, y - 2, 2, 1); R(q, C[2], x + 1, y - 1, 4, 1); } else if (k === 1) ddPot(q, x + 3, y - 5, [3, 4, 5, 5, 4], C); else { ddPot(q, x + 3, y - 4, [4, 6, 6, 5], C); R(q, C[4], x + 2, y - 5, 2, 1); } }, '#6a5a50');
  }
}, 1);
ccDef('XBK_JARS', 0, (g, v) => {
  ccSh(g, 0, 25, 16); const a = [DDT.po, DDT.py, DDT.cd, DDT.nb];
  if (v === 2) { xbkPot(g, 8, 26, 14, a[1], 1); return; }
  xbkPot(g, 4, 21, 8, a[v ? 2 : 1]); xbkPot(g, 12, 21, 8, a[0]); xbkPot(g, 8, 13, 8, a[v ? 3 : 0], 1); xbkPot(g, 5, 26, 9, a[0]); xbkPot(g, 12, 26, 7, a[v ? 1 : 2]);
}, 1);
ccDef('XBK_LAMP', 300, (g, v, f) => {   // v0 陶燈柱：一節節的陶筒頂一只陶燈；v1 馬燈柱
  ccSh(g, 3, 37, 10);
  if (!v) {
    ccL(g, (q) => { ddPot(q, 8, 33, [8, 10, 10, 8], CCT.st); for (let i = 0; i < 3; i++) { ccCyl(q, 5, 16 + i * 6, 6, 6, DDT.po); R(q, DDT.po[4], 4, 16 + i * 6, 7, 1); R(q, DDT.po[1], 4, 17 + i * 6, 8, 1); } });
    ccL(g, (q) => { ddPot(q, 8, 5, [6, 8, 10, 12, 12, 12, 10, 8], DDT.po); ddPot(q, 8, 2, [2, 4, 8], DDT.py); });
    R(g, OUT, 5, 7, 6, 6); R(g, f & 1 ? '#ffd070' : '#f8b850', 5, 8, 6, 4); R(g, f & 1 ? '#fff4c4' : '#ffe8a0', 7, 9, 2, 3); return;
  }
  ccL(g, (q) => { ccBox(q, 2, 34, 9, 4, CCT.st); ccCyl(q, 5, 3, 3, 31, CCT.wd); ccLog(q, 5, 4, 10, 2, CCT.wd); });
  R(g, OUT, 11, 6, 1, 3); ccL(g, (q) => { ddBox(q, 8, 9, 7, 9, CCT.ir); R(q, CCT.ir[3], 9, 8, 5, 1); });
  R(g, f & 1 ? '#ffd070' : '#f8b850', 9, 11, 5, 5); R(g, '#fff4c4', 11, 12 + (f === 2 ? 1 : 0), 2, 3);
}, 1);
ccDef('XBK_FLAG', 380, (g, v, f) => {   // v0 陶、v1 茶、v2 車、v3 貨：布面畫圖不寫字
  const C = [CCT.rd, DDT.gn, DDT.bl, DDT.yl][v]; ccSh(g, 1, 37, 8); ccL(g, (q) => { ccCyl(q, 2, 2, 2, 35, DDT.wb); R(q, DDT.br[4], 2, 1, 2, 1); ccBox(q, 0, 35, 6, 3, CCT.st); });
  const pic = [['..www..', '...w...', '..www..', '.wwwww.', '.wwwww.', '..www..'], ['..w.w..', '.w.w...', '.......', 'wwwww..', 'wwwwww.', '.www...'], ['.......', 'wwwww..', 'wwwwww.', 'wwwww..', '.w.w...', '.......'], ['wwwwww.', 'w.ww.w.', 'wwwwww.', 'w.ww.w.', 'wwwwww.', '.......']][v];
  ccL(g, (q) => { ccLog(q, 3, 4, 12, 2, DDT.wb); for (let j = 0; j < 19; j++) { const s = Math.round(Math.sin(j * .32 - f * Math.PI / 2) * j / 18); R(q, C[2], 5 + s, 6 + j, 9, 1); R(q, C[3], 5 + s, 6 + j, 2, 1); R(q, C[1], 13 + s, 6 + j, 1, 1); if (j === 1 || j === 17) R(q, CCT.cl[3], 5 + s, 6 + j, 9, 1); if (j >= 6 && j < 12) for (let i = 0; i < 7; i++) if (pic[j - 6][i] === 'w') R(q, CCT.cl[4], 6 + s + i, 6 + j, 1, 1); } });
}, 1);
const xbkBox = (g, x, y, w, h, T, tag) => { ccL(g, (q) => { ddBox(q, x, y, w, h, T); R(q, T[4], x + 1, y, w - 2, 1); R(q, T[3], x + 1, y + 1, w - 2, 2); R(q, T[0], x + 1, y + 3, w - 2, 1); for (const a of [.24, .7]) { R(q, CCT.cl[3], x + Math.round(w * a), y, 1, h); R(q, CCT.cl[1], x + Math.round(w * a) + 1, y, 1, h); } }); if (tag) { R(g, CCT.rd[2], x + (w >> 1) - 1, y + 4, 3, Math.min(4, h - 5)); R(g, CCT.rd[4], x + (w >> 1) - 1, y + 4, 1, 1); } };
ccDef('XBK_BOXES', 0, (g, v) => {
  ccSh(g, 0, 37, 32); const A = DDT.wb, B = CCT.rd, C = DDT.tl;
  if (!v) { xbkBox(g, 1, 24, 15, 14, A, 1); xbkBox(g, 16, 26, 15, 12, C); xbkBox(g, 3, 13, 14, 12, B, 1); xbkBox(g, 17, 16, 12, 11, A, 1); xbkBox(g, 6, 4, 12, 10, DDT.wh, 1); }
  else { xbkBox(g, 1, 26, 13, 12, C, 1); xbkBox(g, 14, 23, 17, 15, A, 1); xbkBox(g, 15, 13, 14, 11, DDT.wh); dbSack(g, 3, 17, 10, 9); }
}, 1);
ccDef('XBK_HITCH', 0, (g) => {
  ccSh(g, 0, 25, 32); const W = CCT.wd;
  ccL(g, (q) => { ccLog(q, 1, 9, 30, 3, W); for (const x of [2, 14, 26]) { ccCyl(q, x, 5, 4, 21, W); R(q, W[4], x + 1, 4, 2, 1); } });
  for (const x of [2, 14, 26]) { R(g, CCT.cl[4], x, 13, 3, 1); R(g, CCT.cl[2], x + 1, 14, 3, 1); R(g, CCT.cl[3], x, 15, 3, 1); }
  ccL(g, (q) => { for (const [x, y] of [[7, 11], [7, 12], [8, 14], [9, 15], [10, 14], [11, 12], [20, 11], [20, 13], [20, 15], [21, 17], [22, 17], [23, 15]]) R(q, CCT.cl[3], x, y, 1, 2); }, '#7a6a5a');
}, 1);
ccDef('XBK_PASS', 0, (g) => ddBoard(g, DDT.wb, 7, 17, 29, (g) => { R(g, CCT.dk[1], 2, 9, 12, 13); for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { if (i + j === 4) continue; const x = 3 + i * 4, y = 10 + j * 4; R(g, DDT.wh[3], x, y, 3, 3); R(g, DDT.wh[4], x, y, 2, 1); R(g, [CCT.rd[2], DDT.nb[2]][(i + j) & 1], x + 1, y + 1, 1, 2); } }, CCT.rd), 1);
ccDef('XBK_WOOD', 0, (g) => {
  ccSh(g, 0, 25, 32);
  for (const [x, y] of [[4, 22], [10, 22], [16, 22], [22, 22], [28, 22], [7, 17], [13, 17], [19, 17], [25, 17], [10, 12], [16, 12], [22, 12]]) ccL(g, (q) => ddLogEnd(q, x, y));
  ccL(g, (q) => { ccLog(q, 9, 5, 13, 3, CCT.wd); R(q, DDT.wh[3], 21, 5, 2, 3); });
}, 1);
ccDef('XBK_LOAD', 0, (g, v) => {
  ccSh(g, 0, 21, 16);
  if (!v) { dbSack(g, 0, 11, 8, 10); dbSack(g, 8, 12, 8, 9, DDT.sk); dbSack(g, 4, 4, 9, 8); return; }
  const roll = (x, y, w, T) => ccL(g, (q) => { ccLog(q, x, y, w, 6, T); R(q, T[4], x, y + 1, 2, 4); R(q, T[1], x, y + 2, 1, 2); R(q, CCT.cl[3], x + (w >> 1), y, 1, 6); });
  roll(1, 15, 14, DDT.bl); roll(2, 9, 13, CCT.rd); roll(3, 3, 11, DDT.gn);
}, 1);
// 屋裡的：不積雪
ccDef('XBK_SHELF', 0, (g, v) => {   // v0 陶器、v1 茶罐茶餅、v2 鞍具燈籠、v3 紙包箱籠
  ccSh(g, 0, 29, 16); ddShelfBody(g, 1, 2, 14, 27, DDT.wb, 3, 9);
  for (let r = 0; r < 3; r++) { const y = 11 + r * 9;
    if (v === 0) { xbkPot(g, 5, y, r === 1 ? 5 : 6, [DDT.po, DDT.cd, DDT.py][r]); xbkPot(g, 11, y, r === 1 ? 6 : 5, [DDT.nb, DDT.po, DDT.cd][r]); }
    else if (v === 1) { if (r === 1) { ccL(g, (q) => { for (const x of [3, 8]) { ddBall(q, x + 2.5, y - 3, 2.5, 2.5, DDT.gn); } }); } else for (const [x, T] of [[3, DDT.gn], [7, CCT.rd], [11, DDT.cd]]) ddJar(g, x - (x > 10 ? 1 : 0), y - 6, T); }
    else if (v === 2) { if (r === 0) ccL(g, (q) => { ddBox(q, 4, y - 5, 8, 4, CCT.wd, 2); R(q, CCT.wd[4], 5, y - 5, 5, 1); R(q, DDT.br[3], 7, y - 2, 2, 1); }); else if (r === 1) { for (const x of [3, 9]) { ccL(g, (q) => ddBox(q, x, y - 5, 4, 5, CCT.ir)); R(g, '#ffd070', x + 1, y - 4, 2, 3); } } else { ddRoll(g, 3, y - 6, 6, DDT.bl); ddRoll(g, 7, y - 6, 6, CCT.rd); ddRoll(g, 11, y - 6, 6, DDT.sk); } }
    else { xbkBox(g, 3, y - 6, 6, 6, r === 1 ? CCT.cl : DDT.wh); ccL(g, (q) => { ddBox(q, 9, y - 5, 4, 5, r === 1 ? DDT.wh : CCT.cl); R(q, CCT.rd[2], 10, y - 5, 1, 5); }); } }
});
ccDef('XBK_WHEEL', 260, (g, v, f) => {
  ccSh(g, 1, 17, 14); const C = ramp('#b8a890');
  ccL(g, (q) => { ddPot(q, 8, 13, [6, 8, 12, 14, 14], CCT.dk); ccCyl(q, 7, 9, 2, 5, CCT.wd); ddPot(q, 8, 7, [12, 14, 12], DDT.wh); });
  ccL(g, (q) => ddPot(q, 8, 1, [9, 8, 8, 7, 6, 6], C), '#6a5a50'); R(g, C[1], 5, 1, 6, 1); R(g, '#fff4dc', 5 + f, 4, 2, 1); R(g, DDT.wh[1], [3, 6, 9, 11][f], 8, 2, 1);
});
ccDef('XBK_STOVE', 300, (g, v, f) => {
  ccSh(g, 0, 25, 16); ddOven(g, 1, 13, 14, 13, DDT.py, f, 6, 6);
  ccL(g, (q) => { ddPot(q, 8, 5, [6, 10, 12, 12, 10, 8], CCT.ir); R(q, CCT.ir[3], 1, 7, 2, 1); R(q, CCT.ir[4], 6, 4, 3, 1); }); R(g, CCT.wd[2], 5, 1, 6, 1); R(g, CCT.wd[2], 4, 2, 1, 3); R(g, CCT.wd[2], 11, 2, 1, 3); ccWisp(g, 2, 6, f); ccWisp(g, 8, 3, f + 2);
});
ccDef('XBK_SCALE', 0, (g) => {
  ccSh(g, 1, 29, 14);
  ccL(g, (q) => { ccCyl(q, 7, 3, 2, 27, CCT.wd); ccBox(q, 3, 28, 10, 3, CCT.wd); ccLog(q, 0, 6, 16, 2, DDT.wh); R(q, DDT.br[3], 7, 2, 2, 2); });
  for (let i = 1; i < 15; i += 2) R(g, DDT.br[1], i, 6, 1, 1); for (const x of [1, 5]) R(g, CCT.ir[3], x, 9, 1, 8);
  ccL(g, (q) => { ddPot(q, 3.5, 17, [7, 7, 5], DDT.br); ddPot(q, 13, 12, [2, 4, 5, 5, 4], CCT.ir); }); R(g, CCT.ir[3], 13, 8, 1, 4);
});
function xbkSprites() {
  const wide = (o, w, h, v, f, n) => { defObj(o, w, h, v, f, CCD[n]); OBJSPR[o].ox = 0; };
  wide(O.XBK_ARCH, 80, 64, 2, 1, 'XBK_ARCH'); defObj(O.XBK_PIL, 16, 16, 1, 1, () => {});   // 另一邊的柱子畫在本體裡
  wide(O.XBK_KILN, 32, 48, 1, 4, 'XBK_KILN'); wide(O.XBK_RACK, 32, 32, 2, 1, 'XBK_RACK'); wide(O.XBK_BOXES, 32, 40, 2, 1, 'XBK_BOXES'); wide(O.XBK_HITCH, 32, 28, 1, 1, 'XBK_HITCH'); wide(O.XBK_WOOD, 32, 28, 1, 1, 'XBK_WOOD');
  for (const [n, h, v, f] of [['XBK_JARS', 28, 3, 1], ['XBK_LAMP', 40, 2, 4], ['XBK_FLAG', 40, 4, 4], ['XBK_PASS', 32, 1, 1], ['XBK_LOAD', 24, 2, 1], ['XBK_SHELF', 32, 4, 1], ['XBK_WHEEL', 20, 1, 4], ['XBK_STOVE', 28, 1, 4], ['XBK_SCALE', 32, 1, 1]]) defObj(O[n], 16, h, v, f, CCD[n]);
}
{ const b0 = buildObjSprites; buildObjSprites = function () { b0.apply(this, arguments); xbkSprites(); }; }
/* ---------- 地面疊畫：窯市的紅磚街與灰燼地（底下是 G.PATH） ---------- */
function xbkBrickFloor(g) {
  const B = XBK_BK, [x0, y0, x1, y1] = XBK_YARD;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const k = K(x, y); if (ZN[k] >= 0 || (OB[k] && isWallObj(OB[k])) || OB[k] === O.PALISADE || !inTown(x, y) || (x <= 61 && y < 49)) continue;
    const px = x * 16, py = y * 16, brick = xbkBrickAt(x, y);
    if (brick) for (let j = 0; j < 4; j++) for (let i = -1; i < 2; i++) {   // 橫鋪的磚：一皮錯半塊；邊上缺幾塊
      const bx = i * 8 + (j % 2) * 4, a = Math.max(0, bx), b = Math.min(16, bx + 7), n = h2(x * 2 + i + (j % 2 ? 40 : 0), y * 4 + j, 821); if (b <= a) continue;
      if (n < .1) continue; const t = n < .3 ? 1 : n > .82 ? 3 : 2; R(g, B[0], px + a, py + j * 4, Math.min(16, bx + 8) - a, 4); R(g, B[t], px + a, py + j * 4, b - a, 3); R(g, B[Math.min(4, t + 1)], px + a, py + j * 4, b - a, 1);
    } else {
      for (let i = 0; i < 4; i++) { const u = h2(x, y, 830 + i), v = h2(y, x, 840 + i); if (u > .62) continue; const a = px + (v * 11 | 0), b = py + (h2(x + i, y, 850) * 13 | 0); R(g, i < 2 ? 'rgba(96,90,100,.3)' : 'rgba(214,208,204,.4)', a, b, 4 + (u * 8 | 0) - i, 2); R(g, i < 2 ? 'rgba(96,90,100,.3)' : 'rgba(214,208,204,.4)', a + 1, b - 1, 3, 1); }
      if (h2(x, y, 860) < .22) { const a = px + (h2(x, y, 861) * 11 | 0), b = py + (h2(x, y, 862) * 11 | 0); R(g, B[1], a, b, 4, 3); R(g, B[3], a, b, 3, 2); R(g, B[4], a, b, 2, 1); }   // 碎陶片
    }
  }
}
function xbkFloor(g) {
  if (CUR_MAP !== 'wild' && CUR_MAP !== 'guandao') return;
  if (CUR_MAP === 'wild') xbkBrickFloor(g);
  for (const [x, y] of MAPS[CUR_MAP].town.market.slots) {   // 攤位：地上用石灰畫的四個角
    const a = x * 16, b = y * 16; for (const [px, dx] of [[a + 1, 1], [a + 30, -1]]) for (const [py, dy] of [[b + 1, 1], [b + 14, -1]]) { R(g, 'rgba(244,238,224,.55)', Math.min(px, px + dx * 4), py, 5, 1); R(g, 'rgba(244,238,224,.55)', px, Math.min(py, py + dy * 3), 1, 4); }
  }
}
{ const F0 = floorPass; floorPass = function (g) { const r = F0.apply(this, arguments); xbkFloor(g); return r; }; }
