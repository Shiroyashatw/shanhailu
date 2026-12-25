'use strict';
/* V2-9K 貨架、櫃台、桌上與地上的貨、牆上掛的、店門口的幌子：照那家店賣什麼選樣子。
 * 物件、佔的格、擋不擋路、互動都不變：只在原來的物件後面多接幾種變體（ykExt），畫的時候照 ykScan 排好的表挑。
 *   ykShopKinds(店)  那家店的貨 → [主要賣什麼, 還賣什麼…]（YK_NAME 照店名、ykItemKind 照貨）
 *   ykScan()         換圖時排一次：每一格貨架、櫃台、桌、桶、箱、麻袋、兵器架用第幾種；哪一格牆掛東西；哪一扇門掛哪種幌子
 *   YK_SHELF／YK_CTR／YK_SIGN[貨類]  畫法。貨類代號見 YK_KINDS
 * 零件接 art_land2.js、art_prop2.js（ccL 描外框、ddPot、ddBall…），小貨用 ykS 的字母格。第一次用到才畫，畫一次就留著。 */
const YK_KINDS = { yao: '藥', za: '雜貨', bu: '布', tie: '鐵器兵器', tao: '陶瓷', shu: '書', shi: '吃的', jiu: '酒', cha: '茶', pi: '皮貨', zhen: '珍玩', yu: '魚', guo: '果子香料', liang: '糧鹽', tan: '炭柴', ma: '車馬', jian: '弓箭', tong: '銅器', jia: '家用' };

/* ---------- 小貨：字母格。0–4 第一組五階、a–e 第二組，其餘固定色；靠左下角放（x, by 是最底那一列的下面） ---------- */
const YKC = { D: OUT, W: '#fff8ec', w: '#dccfae', R: '#dc4a38', r: '#9a2c28', Y: '#f4c84c', y: '#b88a30', L: '#fff0b0', G: '#6cb850', g: '#3c7e40', k: '#8a5c3a', K: '#5a3a2c', B: '#5a90d8', b: '#35609c', O: '#f09040', o: '#b8622c', P: '#a078d0', C: '#7ad0c0', S: '#d4dae6', s: '#8c94a6' };
function ykS(g, x, by, rows, A, B) {
  const P = Object.assign({}, YKC); if (A) for (let i = 0; i < 5; i++) P[i] = A[i]; if (B) for (let i = 0; i < 5; i++) P['abcde'[i]] = B[i];
  PX(g, rows, P, x, by - rows.length);
}
const YKT = { red: ramp('#d0463a'), teal: ramp('#45ae9e'), grn: ramp('#62ac4c'), clay: ramp('#c0744a'), tan: ramp('#d0a470'), lea: ramp('#a86c40'), fe: ramp('#a3adc2'), jade: ramp('#62b88a'), wj: ramp('#eef0ea'), cu: ramp('#d8763e'), sad: ramp('#b86a38'), bam: ramp('#c4b450'), coal: ramp('#4c4a5c'), navy: ramp('#465688'), org: ramp('#f08c34'), yel: ramp('#f4c44c'), blu: ramp('#5590dc'), pur: ramp('#9460c4'), pnk: ramp('#f096a6'), fur: ramp('#8a6a4a'), snow: ramp('#e6e8ee') };
const YKG = {
  // ---- 藥 ----
  gourd: (g, x, y, T = YKT.red) => ykS(g, x, y, ['..kk..', '..32..', '.4332.', '..31..', '.4332.', '443321', '433321', '433221', '.2211.'], T),
  mjar: (g, x, y, c = 'R') => ykS(g, x, y, ['.RRRR.', 'RRRRRr', '.4332.', '443321', `4${c}${c}${c}21`, `4${c}${c}${c}21`, '433321', '.3221.'], YKT.wj),
  herb: (g, x, y) => ykS(g, x, y, ['..RR..', '.RRRr.', '..Rr..', 'GG.gGG', '.GGgG.', 'GG.g.G', '.GGgG.', '...g..']),
  pills: (g, x, y, T = YKT.grn) => ykS(g, x, y, ['..43..', '..31..', '43.243', '31.131', 'WWWWWW', '.wwww.'], T),
  heap: (g, x, y, T = YKT.org) => ykS(g, x, y, ['..44..', '.4332.', '.4332.', '433321', 'WWWWWW', '.wwww.'], T),
  mortar: (g, x, y) => ykS(g, x, y, ['....kk', '...kk.', '444444', '.3332.', '.3322.', '..22..', '.4332.'], CCT.st),
  // ---- 雜貨 ----
  cpot: (g, x, y, T = YKT.clay) => ykS(g, x, y, ['..kk..', '.4432.', '..32..', '.4332.', '443321', '433321', '433221', '.2211.'], T),
  pack: (g, x, y) => ykS(g, x, y, ['..RR..', '444443', '44R433', 'RRRRRR', '44R433', '444433', '333322'], CCT.cl),
  rope: (g, x, y) => ykS(g, x, y, ['.4433.', '43..32', '3.44.2', '4.33.2', '34..21', '.3322.', '...332'], YKT.tan),
  lamp: (g, x, y) => ykS(g, x, y, ['..kk..', '.k..k.', 'kkkkkk', 'kYLLYk', 'kLWWLk', 'kLWWLk', 'kYLLYk', 'KKKKKK']),
  hat: (g, x, y) => ykS(g, x, y, ['....44....', '...4433...', '..443332..', '.44333322.', '4433332221', '.R......R.'], YKT.yel),
  broom: (g, x, y) => ykS(g, x, y, ['..k..', '..k..', '..k..', '..k..', '.RRR.', '.433.', '43432', '43432', '43432'], YKT.bam),
  incense: (g, x, y) => ykS(g, x, y, ['R.R.R.', 'k.k.k.', 'k.k.k.', 'k.k.k.', 'YYYYYY', 'RRRRRr', 'RRRRRr', '.rrrr.']),
  wskin: (g, x, y) => ykS(g, x, y, ['...kk.', '...32.', '.4432.', '443321', '43BB21', '43BB21', '433221', '.2211.'], YKT.lea),
  // ---- 吃的、酒 ----
  wine: (g, x, y) => ykS(g, x, y, ['..RRRR..', '.RRRRRr.', '..k44k..', '.443332.', '44RRRR21', '43RYYR21', '43RYYR21', '44RRRR21', '.332221.'], YKT.lea),
  buns: (g, x, y) => ykS(g, x, y, ['..444..', '.44433.', '4444333', 'ddddddd', 'ccccccb', 'ddddddd', 'ccccccb'], YKT.wj, DDT.wh),
  bing: (g, x, y) => ykS(g, x, y, ['.4444.', '4W33W2', '.2222.', '.4444.', '4W33W2', '.2222.'], YKT.org),
  ham: (g, x, y) => ykS(g, x, y, ['.k..', '.k..', 'RRRr', 'WWWw', 'RRRr', 'RRRr', 'WWWw', 'RRRr', 'rrrr']),
  egg: (g, x, y) => ykS(g, x, y, ['.44.44.', '4433443', 'ddddddd', 'cbcbcbc', '.ccccc.'], YKT.wj, DDT.sk),
  // ---- 陶瓷 ----
  bowls: (g, x, y, T = YKT.clay) => ykS(g, x, y, ['444433', '.4332.', '444433', '.4332.', '444433', '.4332.', '..21..'], T),
  plate: (g, x, y, T = YKT.wj, c = 'B') => ykS(g, x, y, ['.4444.', `44${c}${c}33`, `4${c}44${c}2`, `4${c}43${c}2`, `33${c}${c}22`, '.3222.'], T),
  vase: (g, x, y, T = YKT.blu) => ykS(g, x, y, ['.4433.', '..32..', '..32..', '.4332.', '443321', 'W4WW2W', '433321', '.3221.', '..21..'], T),
  urn: (g, x, y, T = YKT.clay) => ykS(g, x, y, ['..kkkkkk..', '.44333322.', '..433322..', '.44333321.', '4433333221', '4W33332221', '4433333211', '.33333221.', '..322211..'], T),
  // ---- 書 ----
  spines: (g, x, y, w, s) => { const C = [YKT.red, YKT.blu, YKT.grn, YKT.yel, YKT.pur, YKT.teal]; for (let i = 0; i < w >> 1; i++) { const h = 7 + (h2(i, s, 951) * 3 | 0), T = C[(i * 5 + s) % 6]; R(g, T[3], x + i * 2, y - h, 1, h); R(g, T[1], x + i * 2 + 1, y - h, 1, h); R(g, YKC.L, x + i * 2, y - h + 2, 2, 1); } },
  bstack: (g, x, y, a = 'B', b = 'R') => ykS(g, x, y, [`${a}${a}${a}${a}${a}.`, 'WWWWW.', `.${b}${b}${b}${b}${b}`, '.WWWWW', 'YYYYY.', 'WWWWW.', 'yyyyy.']),
  scrolls: (g, x, y) => ykS(g, x, y, ['...44...', '..4WW3..', '..3Wk2..', '.443443.', '4WW34WW3', '3Wk23Wk2', '.22..22.'], YKT.tan),
  brush: (g, x, y) => ykS(g, x, y, ['k..W..', 'k..k.k', 'D.kk.k', '4k3k32', '443332', '4B3BB2', '433332', '.3222.'], YKT.wj),
  // ---- 茶 ----
  tin: (g, x, y, T = YKT.grn) => ykS(g, x, y, ['.4433.', '443322', 'DDDDDD', '433322', '4WWWW2', '4WGGW2', '4WWWW2', '433222'], T),
  cake: (g, x, y) => ykS(g, x, y, ['.WWWWW.', 'WWWWWWw', 'WWGGGWw', 'WWGRGWw', 'WWGGGWw', 'WWWWWWw', '.wwwww.']),
  teapot: (g, x, y, T = YKT.clay) => ykS(g, x, y, ['...44...', '..4332..', '4.4433.3', '.4443332', '..43332.', '..3322..'], T),
  // ---- 皮 ----
  boots: (g, x, y, T = YKT.lea) => ykS(g, x, y, ['RRR.RRR.', '443.443.', '433.433.', '433.433.', '43324332', '44334433', 'KKKKKKKK'], T),
  saddle: (g, x, y) => ykS(g, x, y, ['.44.....44', '.443...433', '.443344332', '4443333322', '4433333321', 'RRRRRRRRRr', '.Y..Y..Y..'], YKT.sad),
  fold: (g, x, y, A = YKT.tan, B = YKT.fur) => ykS(g, x, y, ['.44444.', '4443332', '2222221', 'eeeeeed', 'ddddddc', 'bbbbbbb'], A, B),
  bag: (g, x, y) => ykS(g, x, y, ['..RRRR..', '.R....R.', '44444433', '44333332', 'KKKYYKKK', '43333322', '43333321', '.222221.'], YKT.sad),
  // ---- 珍玩 ----
  box: (g, x, y) => ykS(g, x, y, ['.YYYYYY.', 'RRRYYRRr', 'RRRYYRRr', 'yyyYYyyy', 'RRRYYRRr', 'rrrYYrrr']),
  bi: (g, x, y) => ykS(g, x, y, ['.4443.', '443332', '43DD32', '43DD21', '433221', '.3221.', '..kk..', '.kKKk.'], YKT.jade),
  pearl: (g, x, y) => ykS(g, x, y, ['..W4..', '.W443.', '.4433.', 'RR33RR', 'rRRRRr', 'yyyyyy'], YKT.pnk),
  ingot: (g, x, y) => ykS(g, x, y, ['..YLLY..', 'Y.YYYY.y', 'YYYYYYYy', '.YYYYyy.', '..yyyy..']),
  // ---- 魚 ----
  dfish: (g, x, y, T = YKT.tan) => ykS(g, x, y, ['.kk.', '.44.', '4D32', '4432', '4332', '4321', '.32.', '.31.', '3.21'], T),
  fish: (g, x, y, T = YKT.blu) => ykS(g, x, y, ['...444....', '.4443332.3', '4D44333233', 'WWWWWWW233', '.WWWWW...2'], T),
  float: (g, x, y) => ykS(g, x, y, ['..k..', '.RR..', 'RRRR.', 'WWWW.', '.WW..', '..k..']),
  net: (g, x, y, w = 12, h = 9) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if ((i + j) % 4 === 0 || (i - j + 40) % 4 === 0) R(g, (i + j) % 4 ? '#c8b078' : '#ecd9a0', x + i, y - h + j, 1, 1); for (let i = 1; i < w; i += 5) { R(g, YKC.R, x + i, y - h, 2, 2); } },
  // ---- 果子、香料、糧、炭 ----
  fruit: (g, x, y, T = YKT.org) => ykS(g, x, y, ['...g...', '..443..', '..432..', '4434433', '4324322', '.21.21.'], T),
  basket: (g, x, y, A = YKT.org) => ykS(g, x, y, ['...44.44...', '.4433443.4.', '44334433433', 'eeeeeeeeeee', 'dcdcdcdcdcb', 'cdcdcdcdcbc', '.ccccccccb.'], A, DDT.sk),
  chili: (g, x, y) => ykS(g, x, y, ['.gGg.', 'R.R.R', 'RrRrR', 'RrRrR', '.r.r.', '.r.r.']),
  sack: (g, x, y, A = YKT.wj) => ykS(g, x, y, ['...44...', '.444433.', '44444333', 'eddddddc', '.dddddc.', 'eddRRddc', 'eddRRdcb', 'edddddcb', '.cccccb.'], A, DDT.st),
  coal: (g, x, y) => ykS(g, x, y, ['....444....', '...4W332...', '...43322...', '.444324443.', '4W33214W332', '43322143322', '.2211.2211.'], YKT.coal),
  logs: (g, x, y) => ykS(g, x, y, ['...edd.....', '..e444c....', '..d424c....', '.ed444cedd.', 'e444cc444cb', 'd424cd424cb', 'c444bc444ba', '.cbb..cbb..'], DDT.wh, CCT.wd),
  // ---- 弓箭 ----
  arrows: (g, x, y) => ykS(g, x, y, ['W.R.W', 'W.R.W', 'k.k.k', 'k.k.k', '43332', '4YYY2', '43332', '43322', '.222.'], YKT.lea),
  bow: (g, x, y) => ykS(g, x, y, ['.44..', 'W.43.', 'W..32', 'W..R2', 'W..R2', 'W..32', 'W.32.', '.22..'], YKT.org),
  // ---- 銅器 ----
  kettle: (g, x, y, T = YKT.cu) => ykS(g, x, y, ['..4444..', '.4....3.', '...43...', '4.4433..', '.4444332', '..W33322', '..433321', '..33221.'], T),
  mirror: (g, x, y) => ykS(g, x, y, ['.3333.', '3CCCC2', '3CWCC2', '3WCCC2', '3CCCC1', '.2221.', '..R...', '..R...'], YKT.yel),
  rlamp: (g, x, y) => ykS(g, x, y, ['..YY..', '.RRRr.', 'RRYYRr', 'RYLLYr', 'RYLLYr', 'RRYYRr', '.RRRr.', '..YY..', '..R...'])
};

/* ---------- 貨架（16×26，三種一類）。兩層大格，一層只放一兩樣，畫大 ---------- */
// 架身：兩層；頂上可以再放東西（top 留幾列）。回傳兩層的底
function ykRack(g, W, top = 0) {
  ccSh(g, 0, 24, 16); const h = 24 - top, m = top + 2 + (h - 4 >> 1);
  ccL(g, (q) => { ddBox(q, 1, top + 1, 14, h, W); R(q, W[4], 1, top + 1, 14, 1); });
  for (const [a, b] of [[top + 3, m], [m + 2, 23]]) { R(g, CCT.dk[0], 2, a, 12, b - a); R(g, 'rgba(20,12,30,.4)', 2, a, 12, 1); R(g, W[4], 1, b, 14, 1); R(g, W[1], 1, b + 1, 14, 1); }
  return [m, 23];
}
// 橫桿架：兩根柱、一根桿，東西掛著；底下一道板
function ykPole(g, W, by = 24) { ccSh(g, 0, by, 16); ccL(g, (q) => { ddLeg(q, 1, 2, by - 1, W); ddLeg(q, 13, 2, by - 1, W); R(q, W[4], 0, 2, 16, 1); R(q, W[2], 0, 3, 16, 1); }); }
const YK_SHELF = {
  // 藥：多抽屜的藥櫃，一格一張籤；頂上擺罐、掛草
  yao(g, v) {
    const W = DDT.lq, D = DDT.wh; ccSh(g, 0, 24, 16);
    ccL(g, (q) => { ddBox(q, 0, 9, 16, 16, W); R(q, W[4], 0, 9, 16, 1); });
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) { const x = 1 + c * 5, y = 11 + r * 4 + (r ? 1 : 0), op = r === 1 && c === v; R(g, D[op ? 1 : 3], x, y, 4, 3); R(g, D[4], x, y, 4, 1); R(g, D[1], x, y + 3, 4, 1); if (op) { R(g, YKC.G, x, y - 1, 4, 2); R(g, YKC.g, x + 1, y, 1, 1); R(g, D[4], x, y + 1, 4, 2); } else { R(g, YKC.W, x + 1, y + 1, 2, 1); R(g, YKC.r, x + 1, y + 2, 1, 1); } }
    ccL(g, (q) => { if (v === 0) { YKG.mjar(q, 1, 9); YKG.gourd(q, 9, 9); } if (v === 1) { YKG.herb(q, 1, 9); YKG.mjar(q, 9, 9, 'G'); } if (v === 2) { YKG.mortar(q, 1, 9); YKG.gourd(q, 9, 9, YKT.teal); } });
  },
  // 雜貨：罐、紙包、繩、燈、掃帚、斗笠
  za(g, v) {
    const [a, b] = ykRack(g, DDT.wb);
    if (v === 0) { YKG.cpot(g, 2, a); YKG.lamp(g, 8, a); YKG.pack(g, 2, b); YKG.rope(g, 8, b); }
    if (v === 1) { YKG.hat(g, 3, a); YKG.broom(g, 2, b); YKG.incense(g, 8, b); }
    if (v === 2) { YKG.wskin(g, 2, a); YKG.pack(g, 8, a); YKG.lamp(g, 2, b); YKG.cpot(g, 8, b, YKT.blu); }
  },
  // 布：一卷卷彩布，直的插、橫的疊、掛一幅花布
  bu(g, v) {
    const C = [YKT.red, YKT.blu, YKT.yel, YKT.pur, YKT.grn, YKT.pnk], W = DDT.wh; ccSh(g, 0, 24, 16);
    if (v === 1) { ccL(g, (q) => { ddLeg(q, 0, 2, 22, W); ddLeg(q, 14, 2, 22, W); });
      for (let r = 0; r < 4; r++) { const T = C[(r * 2 + 1) % 6], y = 1 + r * 6; ccL(g, (q) => { ccLog(q, 2, y, 12, 5, T); R(q, T[4], 11, y, 3, 5); R(q, T[1], 12, y + 1, 1, 3); R(q, YKC.W, 5, y, 1, 5); }); } return; }
    if (v === 2) { ykPole(g, W); const A = C[3], B = C[2];
      ccL(g, (q) => { for (const [x, T, h] of [[2, A, 17], [8, B, 14]]) { R(q, T[2], x, 4, 6, h); R(q, T[4], x, 4, 1, h); R(q, T[1], x + 5, 4, 1, h); R(q, T[3], x + 2, 4, 2, h); for (let j = 6; j < h; j += 5) { R(q, YKC.W, x + 2, j, 2, 2); R(q, YKC.R, x + 2 + (j & 1), j + 1, 1, 1); } R(q, YKC.L, x, 2 + h, 6, 1); } }); return; }
    ccL(g, (q) => { for (let i = 0; i < 4; i++) { const T = C[i], x = 1 + i * 4 - (i > 2 ? 1 : 0), y = i & 1 ? 2 : 0; ccCyl(q, x, y + 1, 3, 18 - y, T); R(q, T[4], x, y, 3, 1); R(q, YKC.W, x + 1, y, 1, 1); R(q, T[0], x, 11, 3, 1); } });
    ccL(g, (q) => { ddBox(q, 0, 16, 16, 9, W); R(q, W[4], 0, 16, 16, 1); }); ykS(g, 5, 23, ['BB...R', '.BB.RR', '..SS..', '..SS..', '.S..S.', 'S....S']);
  },
  // 鐵器與兵器：木板上掛大件
  tie(g, v) {
    const W = DDT.wh, H = DDT.wh; ccSh(g, 0, 24, 16); ccL(g, (q) => { ddBox(q, 0, 1, 16, 24, W); R(q, W[4], 0, 1, 16, 1); }); R(g, '#3c4458', 1, 3, 14, 18); R(g, '#2c3244', 1, 3, 14, 1); for (const y of [8, 14]) R(g, '#4c566e', 1, y, 14, 1);
    if (v === 0) { ccL(g, (q) => ykS(q, 2, 20, ['..Y..', '..R..', '..r..', 'YYYYy', '.W4s.', '.W4s.', '.W4s.', '.W4s.', '.W4s.', '.W4s.', '.W4s.', '.W4s.', '.W4s.', '.W4s.', '..4..'], YKT.fe)); ccL(g, (q) => ykS(q, 9, 20, ['..R..', '..R..', '.yYy.', 'WW4s.', 'WW4s.', 'WW4s.', 'WW4s.', 'WW4s.', 'WW4s.', '.W44s', '.W44s', '..W4s', '...W4', '....W'], YKT.fe)); }
    if (v === 1) { ccL(g, (q) => { ddBall(q, 8, 10.5, 6.5, 6.5, YKT.fe); ddBall(q, 8, 10.5, 5, 5, YKT.red); ddBall(q, 8, 10.5, 2.2, 2.2, YKT.yel); }); for (const [x, y] of [[8, 5], [3, 10], [13, 10], [8, 15]]) R(g, YKC.L, x, y, 1, 1); }
    if (v === 2) { ccL(g, (q) => { R(q, H[4], 4, 3, 1, 11); R(q, H[2], 5, 3, 1, 11); ykS(q, 2, 20, ['444443', '4W333s', '4W333s', '4W333s', '.4333.', '..43..'], YKT.fe); }); ccL(g, (q) => { R(q, H[4], 11, 4, 1, 16); R(q, H[2], 12, 4, 1, 16); ykS(q, 8, 9, ['.4444433', '44s..433', '4s......', '4.......'], YKT.fe); }); }
    R(g, W[3], 0, 21, 16, 1); R(g, W[1], 0, 22, 16, 1); ccL(g, (q) => { for (const x of v ? [1, 7] : [4]) { R(q, YKT.fe[3], x, 21, 7, 2); R(q, YKT.fe[4], x, 21, 6, 1); R(q, YKT.fe[1], x + 6, 22, 1, 1); } });
  },
  // 陶瓷：碗、盤、罐、甕
  tao(g, v) {
    const [a, b] = ykRack(g, DDT.py);
    if (v === 0) { YKG.cpot(g, 2, a); YKG.cpot(g, 8, a, YKT.teal); YKG.bowls(g, 2, b); YKG.bowls(g, 8, b, YKT.wj); }
    if (v === 1) { YKG.vase(g, 2, a); YKG.vase(g, 8, a, YKT.pur); YKG.urn(g, 3, b); }
    if (v === 2) { YKG.plate(g, 2, a - 1); YKG.plate(g, 8, a - 1, YKT.yel, 'R'); R(g, YKC.k, 2, a - 1, 12, 1); YKG.cpot(g, 2, b, YKT.pur); YKG.bowls(g, 8, b, YKT.blu); }
  },
  // 書：書脊、線裝書、卷軸
  shu(g, v) {
    const [a, b] = ykRack(g, CCT.dk);
    if (v === 0) { YKG.spines(g, 2, a, 12, 1); YKG.bstack(g, 2, b); YKG.bstack(g, 8, b, 'G', 'P'); }
    if (v === 1) { YKG.scrolls(g, 4, a); YKG.spines(g, 2, b, 12, 4); }
    if (v === 2) { YKG.bstack(g, 2, a, 'R', 'B'); YKG.brush(g, 8, a); YKG.scrolls(g, 2, b); YKG.spines(g, 10, b, 4, 2); }
  },
  // 吃的：掛的臘味、蒸籠、餅、蛋
  shi(g, v) {
    if (v === 1) { const [a, b] = ykRack(g, DDT.wb); YKG.bing(g, 2, a); YKG.bing(g, 8, a); YKG.buns(g, 4, b); return; }
    ykPole(g, DDT.wb); ccL(g, (q) => { if (v) { YKG.dfish(q, 2, 13); YKG.ham(q, 6, 12); YKG.dfish(q, 10, 13); } else { YKG.ham(q, 2, 12); YKG.chili(q, 6, 11); YKG.ham(q, 11, 12); } });
    ccL(g, (q) => { ddBox(q, 0, 21, 16, 4, DDT.wb); }); ccL(g, (q) => { if (v) YKG.egg(q, 4, 22); else YKG.buns(q, 4, 22); });
  },
  // 酒：大酒罈，紅封紅籤
  jiu(g, v) {
    if (v === 1) { const [a, b] = ykRack(g, DDT.wb); YKG.gourd(g, 2, a, YKT.org); YKG.gourd(g, 8, a, YKT.org); YKG.wine(g, 4, b); return; }
    ccSh(g, 0, 24, 16); ccL(g, (q) => YKG.wine(q, v ? 7 : 4, 10)); if (v) ccL(g, (q) => YKG.gourd(q, 1, 10, YKT.org)); ccL(g, (q) => { ddBox(q, 0, 10, 16, 3, DDT.wb); ddLeg(q, 0, 12, 12, DDT.wb); ddLeg(q, 14, 12, 12, DDT.wb); });
    for (const x of v ? [0, 8] : [8, 0]) ccL(g, (q) => YKG.wine(q, x, 25));
  },
  // 茶：綠架子，茶罐、茶餅、壺
  cha(g, v) {
    const [a, b] = ykRack(g, DDT.tl);
    if (v === 0) { YKG.tin(g, 2, a); YKG.tin(g, 8, a, YKT.red); YKG.cake(g, 5, b); }
    if (v === 1) { YKG.cake(g, 2, a); YKG.tin(g, 9, a, YKT.yel); YKG.teapot(g, 4, b); }
    if (v === 2) { YKG.teapot(g, 4, a, YKT.wj); YKG.tin(g, 2, b, YKT.teal); YKG.tin(g, 8, b); }
  },
  // 皮：掛著的皮張、靴、鞍、皮囊
  pi(g, v) {
    const hide = ['.4.4333.3.', '4444333332', '.44433332.', '.44433332.', '4444433332', '4444333332', '.44333322.', '.44333322.', '4433333321', '433.33.221', '43..32..21', '4...2...1.'], W = DDT.wh;
    if (v !== 1) { ykPole(g, W); ccL(g, (q) => ykS(q, 2, 17, hide, v ? YKT.snow : YKT.sad)); if (v) for (const [x, y] of [[5, 8], [9, 7], [7, 11], [4, 12], [10, 12]]) R(g, YKT.fe[1], x, y, 2, 1); ccL(g, (q) => ddBox(q, 0, 21, 16, 4, W)); ccL(g, (q) => { if (v) YKG.fold(q, 4, 22, YKT.org, YKT.fur); else YKG.boots(q, 4, 22, YKT.tan); }); return; }
    const [a, b] = ykRack(g, W); YKG.saddle(g, 3, a); YKG.boots(g, 4, b, YKT.lea);
  },
  // 珍玩：紅漆多寶格，格子大小不一
  zhen(g, v) {
    const W = DDT.lq; ccSh(g, 0, 24, 16); ccL(g, (q) => { ddBox(q, 0, 1, 16, 24, W); R(q, DDT.br[3], 1, 1, 14, 1); }); const hole = (x, y, w, h) => { R(g, '#f0dcae', x, y, w, h); R(g, '#c8a878', x, y, w, 1); R(g, '#c8a878', x, y, 1, h); R(g, DDT.br[3], x, y + h, w, 1); };
    if (v === 0) { hole(1, 3, 7, 10); hole(9, 3, 6, 9); hole(1, 15, 14, 8); YKG.vase(g, 1, 13); YKG.bi(g, 9, 12); YKG.box(g, 4, 23); }
    if (v === 1) { hole(1, 3, 14, 8); hole(1, 13, 7, 10); hole(9, 13, 6, 10); YKG.ingot(g, 4, 11); YKG.bi(g, 1, 23); YKG.vase(g, 9, 23, YKT.jade); }
    if (v === 2) { hole(1, 3, 6, 9); hole(8, 3, 7, 9); hole(1, 14, 14, 9); YKG.pearl(g, 1, 12); YKG.mirror(g, 8, 12); YKG.box(g, 2, 23); ykS(g, 11, 23, ['.43', '4.2', '3.2', '.2.', '.R.', '.R.'], YKT.jade); }
  },
  // 魚：掛一排魚乾、網、浮漂、水桶
  yu(g, v) {
    ykPole(g, DDT.sk); if (v === 2) { YKG.net(g, 2, 15, 12, 11); ccL(g, (q) => { YKG.float(q, 2, 21); YKG.float(q, 10, 20); }); } else ccL(g, (q) => { for (const [x, T] of v ? [[2, YKT.fe], [6, YKT.blu], [10, YKT.fe]] : [[2, YKT.tan], [6, YKT.tan], [10, YKT.tan]]) YKG.dfish(q, x, 13 + (x === 6 ? 2 : 0), T); });
    ccL(g, (q) => { ddWeave(q, 1, 20, 14, 5, DDT.sk); }); ccL(g, (q) => { if (v < 2) YKG.fish(q, 3, 20, v ? YKT.red : YKT.blu); });
  },
  // 果子、香料：斜的果架
  guo(g, v) {
    ccSh(g, 0, 24, 16); const W = DDT.wh; ccL(g, (q) => { ddLeg(q, 0, 4, 21, W); ddLeg(q, 14, 4, 21, W); });
    const A = [[YKT.org, YKT.grn], [YKT.yel, YKT.red], [YKT.red, ramp('#e8b060')]][v]; ccL(g, (q) => YKG.basket(q, 2, 12, A[0])); ccL(g, (q) => YKG.basket(q, 3, 24, A[1]));
    if (v === 1) ccL(g, (q) => { YKG.chili(q, 1, 8); }); if (v === 0) R(g, YKC.g, 8, 4, 2, 1);
  },
  // 糧、鹽：敞口的麻袋、米斗
  liang(g, v) {
    ccSh(g, 0, 24, 16); const A = [YKT.wj, YKT.yel, YKT.snow][v]; ccL(g, (q) => { ddBox(q, 0, 11, 16, 3, DDT.wb); ddLeg(q, 0, 13, 11, DDT.wb); ddLeg(q, 14, 13, 11, DDT.wb); });
    ccL(g, (q) => { if (v === 1) { YKG.sack(q, 4, 11, YKT.wj); } else { YKG.cpot(q, 1, 11, v ? YKT.wj : YKT.clay); YKG.cpot(q, 9, 11, v ? YKT.blu : YKT.clay); } });
    ccL(g, (q) => YKG.sack(q, 0, 25, A)); ccL(g, (q) => YKG.sack(q, 8, 25, v === 2 ? YKT.snow : [YKT.org, YKT.wj][v]));
  },
  // 炭、柴
  tan(g, v) {
    const [a, b] = ykRack(g, DDT.wh); if (v) YKG.coal(g, 2, a); else YKG.logs(g, 2, a); if (v === 1) YKG.logs(g, 2, b); else YKG.coal(g, 2, b); if (v === 2) { R(g, YKC.O, 4, b - 2, 3, 1); R(g, YKC.O, 9, b - 2, 2, 1); R(g, YKC.Y, 5, b - 2, 1, 1); R(g, YKC.Y, 7, b - 5, 1, 1); }
  },
  // 車馬：鞍、繩、燈、鋪蓋卷
  ma(g, v) {
    const [a, b] = ykRack(g, DDT.wb); if (v === 0) { YKG.saddle(g, 3, a); YKG.lamp(g, 2, b); YKG.rope(g, 8, b); }
    if (v === 1) { YKG.rope(g, 2, a); YKG.wskin(g, 8, a); for (const [y, T] of [[b - 8, YKT.blu], [b - 4, YKT.red]]) { ccLog(g, 2, y, 12, 4, T); R(g, YKC.W, 5, y, 1, 4); R(g, YKC.W, 10, y, 1, 4); } }
    if (v === 2) { YKG.bag(g, 4, a); YKG.saddle(g, 3, b); }
  },
  // 弓箭：弓掛著、箭成排插著
  jian(g, v) {
    const W = DDT.wh; ccSh(g, 0, 24, 16); ccL(g, (q) => { ddBox(q, 0, 1, 16, 24, CCT.wd); R(q, W[4], 0, 1, 16, 1); R(q, W[2], 0, 2, 16, 1); }); R(g, CCT.wd[0], 1, 4, 14, 17);
    if (v !== 1) { ccL(g, (q) => ykS(q, 2, 21, ['..444..', 'W...43.', 'W....43', 'W....43', 'W....32', 'W....RR', 'W....RR', 'W....32', 'W....32', 'W....32', 'W...32.', '..222..'], v ? YKT.grn : YKT.org)); ccL(g, (q) => YKG.arrows(q, 10, 23)); }
    else for (let i = 0; i < 5; i++) { const x = 2 + i * 3, c = [YKC.W, YKC.R, YKC.B, YKC.W, YKC.Y][i]; R(g, c, x - 1, 5, 3, 4); R(g, YKC.k, x, 5, 1, 13);  }
    R(g, W[3], 0, 21, 16, 1); R(g, W[1], 0, 22, 16, 1);
  },
  // 銅器：壺、鏡、燈籠
  tong(g, v) {
    const [a, b] = ykRack(g, DDT.dl); if (v === 0) { YKG.kettle(g, 4, a); YKG.mirror(g, 2, b); YKG.rlamp(g, 8, b); } if (v === 1) { YKG.mirror(g, 5, a); YKG.kettle(g, 4, b, YKT.yel); } if (v === 2) { YKG.rlamp(g, 2, a); YKG.rlamp(g, 8, a); YKG.urn(g, 3, b, YKT.cu); }
  },
  // 住家：碗盤、罐、疊好的衣
  jia(g, v) {
    const [a, b] = ykRack(g, DDT.wb); if (v === 0) { YKG.bowls(g, 2, a, YKT.wj); YKG.cpot(g, 8, a); YKG.fold(g, 5, b, YKT.blu, YKT.red); R(g, YKC.k, 2, b - 5, 2, 5); }
    if (v === 1) { YKG.plate(g, 2, a - 1); YKG.plate(g, 8, a - 1); R(g, YKC.k, 2, a - 1, 12, 1); YKG.egg(g, 4, b); } if (v === 2) { YKG.fold(g, 5, a, YKT.yel, YKT.pur); YKG.cpot(g, 2, b, YKT.blu); YKG.pack(g, 8, b); }
  }
};

/* ---------- 櫃台（16×20）：檯面上擺的在 y 0–6，不會高過原本的圖（掌櫃的臉在它後面）；正面掛一塊那一類店的圖 ---------- */
const YKF = {
  yao: ['...RR...', '.GgRRgG.', 'GGGggGGG', '.GGggGG.', 'GG.gg.GG', '.GGggGG.', '...gg...'],
  za: ['..RR.RR..', '...RRR...', 'WWWWRWWWW', 'WWWWRWWWW', 'RRRRRRRRR', 'WWWWRWWWW', 'wwwwRwwww'],
  bu: ['W......W', 'SW....WS', '.SW..WS.', '..SWWS..', '...YY...', '.RRR.RRR.', '.R.R.R.R.'],
  tie: ['.WSSSSS..', 'WSSSSSSs.', 'WSSSSSSs.', '...kK....', '...kK....', '...kK....', '...kK....'],
  tao: ['..OOOO..', '...Oo...', '.LOOOOo.', 'LOOOOOoo', 'LOWWWWoo', 'OOOOOOoo', '.OOOooo.'],
  shu: ['.WWW.WWW.', 'WWWWwWWWW', 'WbbWwWbbW', 'WWWWwWWWW', 'WbbWwWbbW', 'WWWWwWWWW', 'YYYYYYYYY'],
  shi: ['..W..W...', '...W..W..', '.WWWWWWW.', 'WYOYGOYWW', 'BBBBBBBBB', '.BBBBBBb.', '...bbb...'],
  jiu: ['...kk...', '..OOo...', '..OOo...', '...O....', '.LOOOo..', 'LORROOo.', 'OORROoo.', '.OOooo..'],
  cha: ['....Y....', '..CCCC...', 'C.CCCCC.C', 'CCCCCCCCC', '.CCCCCCC.', '..CCCCC..'],
  pi: ['.LL..LL.', '.OO..OO.', '.OO..OO.', '.OO..OO.', '.OOO.OOO', 'OOOOoOOo', 'KKKKKKKK'],
  zhen: ['..YYYY..', '.LYYYYy.', 'LYDDDYYy', 'YYD.DYYy', 'YYDDDYyy', '.YYYYyy.', '..yyyy..'],
  yu: ['...WWW...W', '.WWSSSS.WS', 'WDWSSSSSS.', 'WWWWSSSSS.', '.WWWWSS.SS', '...WW....S'],
  guo: ['...kGG..', '.OOkGG..', 'OLOOOOo.', 'OLOOOOo.', 'OOOOOoo.', '.OOooo..'],
  liang: ['...WWW...', '..WWWWW..', '.WWWWWWW.', 'OOOOOOOOO', 'OLLLLLLLo', '.OLRRLLo.', '.OOOOOoo.'],
  tan: ['....R....', '...RO....', '..ROOR.R.', '.ROYOORR.', '.ROYYYOR.', '.ROLLYOR.', '..RRRRR..'],
  ma: ['..kkkkk..', '.kk.k.kk.', 'k..kkk..k', 'kkkkYkkkk', 'k..kkk..k', '.kk.k.kk.', '..kkkkk..'],
  jian: ['......WWW', '.......SW', 'R....k..W', 'RR..k....', '.RRk.....', '.RRRR....', 'RR..RR...'],
  tong: ['..YYYY..', '.Y....Y.', '..OOOo..', 'O.LOOOo.', '.OLOOOoo', '..OOOOo.', '..Oooo..'],
  jia: ['..RR.RR..', '.RRRRRRR.', '.RRRRRRR.', '..RRRRR..', '...RRR...', '....R....']
};
const YKFC = { yao: '#f4ecd8', za: '#8a5c3a', bu: '#4a5a94', tie: '#3c4458', tao: '#f4ecd8', shu: '#7a3a34', shi: '#b0402e', jiu: '#f4ecd8', cha: '#2c5a50', pi: '#5a3a2c', zhen: '#9a2c28', yu: '#2f5a8a', guo: '#f4ecd8', liang: '#7a3a34', tan: '#2f2c3a', ma: '#f4ecd8', jian: '#3c6a44', tong: '#5a2a2a', jia: '#f4ecd8' };
// 檯面上的小件：高 6 列以內
const YKTOP = {
  abacus(q, x) { ddBox(q, x, 1, 10, 5, DDT.wh); R(q, CCT.dk[0], x + 1, 2, 8, 3); for (let i = 0; i < 4; i++) { R(q, YKC.R, x + 1 + i * 2, i & 1 ? 2 : 3, 1, 2); R(q, YKC.Y, x + 1 + i * 2, i & 1 ? 4 : 2, 1, 1); } },
  scale(q, x) { const g = q; R(g, YKC.K, x + 5, 1, 1, 5); R(g, YKC.K, x + 3, 6, 5, 1); R(g, '#c04030', x, 1, 11, 1); R(g, YKC.L, x + 5, 0, 1, 1); for (const a of [0, 8]) { R(g, YKC.K, x + a + 1, 2, 1, 2); R(g, YKC.y, x + a - 1, 5, 5, 1); R(g, YKC.L, x + a - 1, 4, 5, 1); } R(g, YKC.G, x + 8, 3, 2, 1); },
  book(q, x) { ykS(q, x, 6, ['WWWW.WWWW', 'WssWwWssW', 'WWWWwWWWW', 'WssWwWsRW', 'bbbbbbbbb']); },
  till(q, x) { ddBox(q, x, 1, 8, 5, DDT.lq); R(q, YKC.Y, x + 3, 2, 2, 2); R(q, DDT.br[3], x, 3, 8, 1); R(q, YKC.L, x + 1, 0, 2, 1); R(q, YKC.Y, x + 4, 0, 2, 1); },
  pot(q, x) { ddTeapot(q, x + 1, 0, YKT.clay); ddCup(q, x + 9, 3); }
};
const YKSMP = {   // 樣品：第一格櫃台擺的
  yao: (q) => { ykS(q, 1, 6, ['..k...', '..32..', '.4332.', '..31..', '443321', '.2211.'], YKT.red); ykS(q, 8, 6, ['.44...', '4332.g', 'WWWWGG', '.wwwwg'], YKT.org); },
  za: (q) => { YKG.pack(q, 1, 7); ykS(q, 8, 6, ['..kk..', 'kkkkkk', 'kLWWLk', 'kLWWLk', 'KKKKKK']); },
  bu: (q) => { for (const [x, T] of [[1, YKT.red], [8, YKT.blu]]) { ccLog(q, x, 1, 7, 5, T); R(q, T[4], x + 5, 1, 2, 5); R(q, YKC.W, x + 2, 1, 1, 5); } },
  tie: (q) => { ykS(q, 1, 6, ['....W4s....', 'kRY.W44444s', 'kRYW4444ss.', '..y........'], YKT.fe); },
  tao: (q) => { ykS(q, 1, 6, ['444433', '.4332.', '444433', '.4332.', '..21..'], YKT.wj); ykS(q, 9, 6, ['.433.', '..3..', '44321', '43321', '.321.'], YKT.teal); },
  shu: (q) => { ykS(q, 1, 6, ['BBBBBB', 'WWWWWW', 'RRRRRR', 'WWWWWW', 'YYYYYY']); ykS(q, 9, 6, ['k..k.', 'kk.k.', '.4k32', '4BB32', '.332.'], YKT.wj); },
  shi: (q) => { ykS(q, 1, 6, ['.44.44.', '4443443', 'ddddddd', 'cbcbcbc', 'ddddddd'], YKT.wj, DDT.wh); ykS(q, 9, 6, ['.O.G..', 'OOGGO.', 'WWWWWW', '.BBBB.', '..bb..']); },
  jiu: (q) => { ykS(q, 1, 6, ['..kk..', '.4432.', '..32..', '443321', '43RR21', '.2211.'], YKT.org); ykS(q, 9, 6, ['.W.W.', 'WWWWW', '4RR32', '43321', '.322.'], YKT.lea); },
  cha: (q) => { ddTeapot(q, 2, 0, YKT.teal); ddCup(q, 10, 1); ddCup(q, 10, 4); }, pi: (q) => { YKG.fold(q, 1, 6, YKT.cu, YKT.tan); ykS(q, 9, 6, ['RRR..', '443..', '433..', '43322', 'KKKKK'], YKT.lea); },
  zhen: (q) => { ykS(q, 1, 6, ['.YYYYY.', 'RRYYYRr', 'yyYYYyy', 'RRYYYRr', 'rrYYYrr']); ykS(q, 9, 6, ['.443.', '43D32', '4D.D2', '32D21', '.221.'], YKT.jade); }, yu: (q) => YKG.fish(q, 2, 6, YKT.blu),
  guo: (q) => { ykS(q, 1, 6, ['..g...', '.443..', '4433g.', '433443', '.3433.'], YKT.org); ykS(q, 8, 6, ['..R.R..', '.RRRRr.', 'ddddddd', 'cbcbcbc', '.ccccc.'], null, DDT.sk); },
  liang: (q) => { ykS(q, 2, 6, ['...44...', '.444433.', 'eddddddc', 'eddRRddc', '.cccccc.'], YKT.wj, DDT.st); }, tan: (q) => { YKG.coal(q, 2, 7); }, ma: (q) => { YKG.rope(q, 1, 7); ykS(q, 8, 6, ['.44..44', '.443443', '4433332', 'RRRRRRr'], YKT.cu); },
  jian: (q) => { for (const y of [1, 3, 5]) { R(q, YKC.k, 4, y, 8, 1); R(q, y === 3 ? YKC.R : YKC.W, 2, y - 1, 3, 2); R(q, YKC.S, 12, y, 2, 1); } }, tong: (q) => { ykS(q, 2, 6, ['.444...', '4...3..', '.443344', '4433332', '.33221.'], YKT.cu); ykS(q, 10, 6, ['.33.', '3CC2', '3WC2', '.22.', '.R..'], YKT.yel); }
};
YKSMP.jia = YKSMP.shi;
function ykCounter(g, kind, v) {   // v 0 樣品＋圖、1 算盤、2 帳本與錢匣、3 秤（茶、酒類擺壺）
  const W = DDT.wh, D = CCT.wd; R(g, OUT, 0, 0, 16, 20); R(g, W[4], 0, 1, 16, 1); R(g, W[3], 0, 2, 16, 4); R(g, W[2], 2, 4, 5, 1); R(g, W[2], 10, 3, 4, 1); R(g, W[1], 0, 6, 16, 1); R(g, OUT, 0, 7, 16, 1);
  R(g, D[1], 0, 8, 16, 10); R(g, D[3], 0, 8, 16, 1); R(g, D[0], 0, 18, 16, 1);
  if (v === 0) { const c = YKFC[kind], T = ramp(c), F = YKF[kind], w = F[0].length; R(g, T[2], 2, 8, 12, 9); R(g, T[3], 2, 8, 1, 9); R(g, T[1], 13, 8, 1, 9); for (let x = 2; x < 14; x += 4) R(g, T[1], x, 17, 2, 1); R(g, YKC.Y, 2, 16, 12, 1); ykS(g, 8 - (w >> 1), 16 - (F.length < 7 ? 1 : 0), F); }
  else { for (const x of [1, 9]) { ddBox(g, x, 9, 6, 8, D); R(g, D[3], x + 1, 10, 4, 2); R(g, DDT.br[3], x + 2, 13, 2, 1); } }
  ccL(g, (q) => { if (v === 0) YKSMP[kind](q); else if (v === 1) YKTOP.abacus(q, 3); else if (v === 2) YKTOP[kind === 'shu' || kind === 'zhen' ? 'book' : 'till'](q, 3); else if (/shi|jiu|cha|jia/.test(kind)) YKTOP.pot(q, 1); });
  if (v === 3 && !/shi|jiu|cha|jia/.test(kind)) YKTOP.scale(g, 3);
}

/* ---------- 桌（16×16，檯面 y 4 起，菜擺在 y 0–7） ---------- */
const YK_TBL = {
  shi: [(q) => { ykS(q, 1, 8, ['.4444..', '4D443.3', 'WWWWWW3', 'wBBBBBw', '.wwwww.'], YKT.org); ddCup(q, 11, 2); ykS(q, 10, 8, ['WWWW', 'BBBB', '.bb.']); },
    (q) => { ykS(q, 1, 8, ['..44...', '.4433..', '4443443', 'ddddddd', 'cbcbcbc', 'ddddddd'], YKT.wj, DDT.wh); ykS(q, 9, 8, ['.G.O.', 'OGGOO', 'RRRRR', '.rrr.']); },
    (q) => { ykS(q, 3, 8, ['.W...W....', '..W.W.....', 'sGOWRGOOGs', 'SSSSSSSSSs', '.SSSSSSss.', '..OYOYO...'], YKT.fe); },
    (q) => { ykS(q, 1, 8, ['..R..', '.432.', '..3..', '44321', '4RR21', '.322.'], YKT.lea); ddCup(q, 7, 3); ddCup(q, 7, 6); ykS(q, 11, 8, ['.OO.', 'OOOo', 'WWWW', '.ww.']); }],
  yao: [(q) => { YKG.mortar(q, 1, 8); ykS(q, 8, 8, ['.G.G..', 'GgGgG.', '.gGg44', 'WWW443', 'wwwwww'], YKT.org); }, (q) => { YKG.gourd(q, 2, 9, YKT.teal); ykS(q, 9, 8, ['.RR.', 'WWWw', 'WRRw', 'WWWw']); }],
  shu: [(q) => { ykS(q, 1, 8, ['WWWWW.WWWWW', 'WsssWwWssRW', 'WWWWWwWWWWW', 'WssWWwWsssW', 'BBBBBBBBBBB']); R(q, YKC.k, 13, 1, 1, 5); R(q, YKC.D, 13, 5, 1, 2); }],
  cha: [(q) => { ddTeapot(q, 2, 1, YKT.teal); ddCup(q, 10, 2); ddCup(q, 11, 5); }]
};
YK_TBL.jiu = [YK_TBL.shi[3], YK_TBL.shi[0], YK_TBL.shi[1], YK_TBL.shi[2]];

/* ---------- 桶、箱、麻袋、兵器架：裡面裝什麼看得見 ---------- */
const YK_BARREL = {
  rice: (q) => { ddBall(q, 8, 4.5, 5.5, 3.5, YKT.wj); R(q, DDT.wh[3], 10, 0, 3, 2); R(q, DDT.wh[1], 9, 2, 3, 2); },
  wine: (q) => { ddPot(q, 8, 1, [6, 10, 12, 12], YKT.red); R(q, YKC.Y, 2, 5, 12, 1); },
  coal: (q) => { for (const [x, y] of [[5, 4], [11, 4], [8, 2.6]]) { ddBall(q, x, y, 3, 2.6, YKT.coal); R(q, YKC.S, x - 1, y - 1 | 0, 1, 1); } },
  fish: (q) => { ykS(q, 2, 6, ['44..4', '.444.', '.333.', '.332.', '.332.'], YKT.blu); ykS(q, 8, 6, ['4..44', '.444.', '.333.', '.332.'], YKT.red); },
  veg: (q) => { ddBall(q, 5, 4, 3, 3, YKT.grn); ddBall(q, 11, 4, 3, 3, YKT.grn); ddBall(q, 8, 3.4, 3, 3, CCT.st); },
  apple: (q) => { for (const [x, y] of [[4.5, 4], [11.5, 4], [8, 3]]) ddBall(q, x, y, 2.7, 2.7, YKT.red); R(q, YKC.G, 8, 0, 2, 1); }
};
const YK_BLBL = { rice: ['.W.', 'WWW', 'WWW'], wine: ['.O.', '.O.', 'OOO'], coal: ['.R.', 'ROR', 'RRR'], fish: ['BB.B', 'BBBB', 'BB.B'], veg: ['G.G', 'GGG', '.G.'], apple: ['.G.', 'RRR', 'RRR'] };
function ykBarrel(g, n) {
  const W = DDT.wb; ccSh(g, 2, 15, 12); ccL(g, (q) => { ddPot(q, 8, 5, [12, 14, 14, 14, 14, 14, 14, 12, 12, 12, 10], W); for (const x of [4, 7, 10]) R(q, W[1], x, 6, 1, 9); ddHoop(q, 1, 7, 14); ddHoop(q, 2, 13, 12); R(q, W[4], 2, 5, 12, 1); });
  if (n !== 'wine') R(g, CCT.dk[0], 3, 5, 10, 1); ccL(g, YK_BARREL[n]); R(g, W[4], 2, 6, 12, 1); R(g, '#f4e4bc', 5, 8, 6, 5); R(g, '#c8ac74', 5, 12, 6, 1); const L = YK_BLBL[n]; ykS(g, 8 - (L[0].length >> 1), 12, L.map(r => r.replace(/W/g, n === 'rice' ? 's' : 'W')));
}
const YK_CRATE = {
  veg: (q) => { ddBall(q, 4.5, 4, 3, 3, YKT.grn); ddBall(q, 11.5, 4, 3, 3, YKT.grn); ykS(q, 6, 7, ['.gG.', 'GgGg', 'OOOo', '.Oo.', '.O..']); },
  cloth: (q) => { for (const [x, T] of [[2, YKT.red], [6, YKT.yel], [10, YKT.blu]]) { ccCyl(q, x, 1, 4, 6, T); R(q, T[4], x, 1, 4, 1); R(q, YKC.W, x + 1, 1, 1, 1); } },
  pottery: (q) => { R(q, YKT.yel[2], 2, 4, 12, 3); for (let i = 2; i < 14; i += 2) R(q, YKT.yel[4], i, 4 - (i & 2 ? 1 : 0), 1, 2); YKG.cpot(q, 2, 7); YKG.cpot(q, 8, 7, YKT.teal); },
  iron: (q) => { ykS(q, 2, 7, ['.44444..', '4433332.', '..4444443', '.44333332', '443333322'], YKT.fe); R(q, DDT.wh[3], 12, 0, 1, 7); R(q, YKT.fe[4], 11, 0, 3, 2); },
  herb: (q) => { YKG.herb(q, 1, 8); YKG.herb(q, 9, 8); ddBall(q, 8, 5, 2.4, 2.4, YKT.org); },
  bottle: (q) => { for (const [x, T] of [[1, YKT.org], [6, YKT.red], [10, YKT.org]]) ykS(q, x, 7, ['.kk.', '.WW.', '.43.', '4432', '4332', '4332'], T); },
  paper: (q) => { YKG.pack(q, 2, 7); ykS(q, 8, 7, ['WWWWWW', 'wwwwww', 'WWWWWW', 'wwwwww', 'WWWWWW']); }
};
function ykCrate(g, n) {
  ccSh(g, 1, 13, 14); const W = DDT.wh; R(g, OUT, 1, 6, 14, 1); ccL(g, YK_CRATE[n]);
  ccL(g, (q) => { ddBox(q, 1, 6, 14, 9, W); R(q, W[4], 1, 6, 14, 1); R(q, W[1], 2, 10, 12, 1); for (const x of [2, 12]) { R(q, W[4], x, 7, 1, 7); R(q, W[1], x + 1, 7, 1, 7); R(q, YKC.K, x, 8, 1, 1); R(q, YKC.K, x, 12, 1, 1); } });
}
const YK_SACK = { rice: [YKT.wj, '#c8402a'], bean: [YKT.yel, '#3c7e40'], coal: [YKT.coal, '#3a3644'], salt: [YKT.snow, '#35609c'], chili: [YKT.red, '#9a2c28'] };
function ykSacks(g, n) {   // 前面一袋敞口看得到貨，後面一袋束口
  const [T, m] = YK_SACK[n], S = DDT.st; ccSh(g, 0, 15, 16); ccL(g, (q) => ddSack(q, 11, 14, 9, 11, S, m));
  ccL(g, (q) => { ddPot(q, 6, 9, [10, 10, 10, 10, 10, 8, 8], S); ddBall(q, 6, 8, 4.6, 2.8, T); R(q, S[4], 1, 9, 10, 1); R(q, S[1], 1, 10, 10, 1); R(q, m, 4, 12, 3, 3); R(q, YKC.W, 5, 13, 1, 1); });
}
const YK_RACK = [
  (g) => { for (const [x, c] of [[2, YKC.R], [6, YKC.B], [10, YKC.Y]]) ccL(g, (q) => ykS(q, x, 21, ['.4.', '44s', '44s', '44s', '44s', '44s', '44s', '44s', 'YYY', '.c.', '.c.', '.c.'].map(r => r.replace('c', c === YKC.R ? 'R' : c === YKC.B ? 'B' : 'O')), YKT.fe)); },
  (g) => { ccL(g, (q) => { ddBall(q, 6.5, 9, 4.6, 4.6, YKT.fe); ddBall(q, 6.5, 9, 3.3, 3.3, YKT.blu); R(q, YKC.Y, 6, 8, 1, 3); R(q, YKC.Y, 5, 9, 3, 1); }); ccL(g, (q) => { R(q, DDT.wh[3], 12, 3, 1, 19); ykS(q, 9, 10, ['.44', '444', '444', '44s', '.4s'], YKT.fe); }); ccL(g, (q) => ykS(q, 2, 22, ['.kk.....', '.kkYSSSS', '.kkY44SSS'].map(r => r.slice(0, 8)), YKT.fe)); },
  (g) => { for (const [x, y] of [[3, 2], [8, 0], [12, 3]]) ccL(g, (q) => { R(q, DDT.wh[3], x, y + 5, 1, 18 - y); R(q, YKC.W, x, y, 1, 1); R(q, YKC.S, x - 1, y + 1, 3, 3); R(q, YKC.W, x, y + 1, 1, 3); R(q, YKC.R, x - 1, y + 4, 3, 2); }); }
];
function ykRackW(g, v) { const W = DDT.wb; ccL(g, (q) => { ddBox(q, 1, 3, 14, 21, CCT.wd); R(q, '#3c4458', 2, 5, 12, 17); ddBox(q, 0, 2, 16, 3, W); R(q, W[2], 1, 13, 14, 2); R(q, W[4], 1, 13, 14, 1); }); YK_RACK[v](g); ccL(g, (q) => ddBox(q, 0, 21, 16, 4, W)); }

/* ---------- 牆上掛的（16×16，靠北的牆面） ---------- */
const ykStr = (q, x, n, f) => { R(q, YKC.k, x, 0, 1, 2); for (let i = 0; i < n; i++) f(q, x, 2 + i * 2, i); };
const YK_WALLD = {
  paint: (g) => { ccL(g, (q) => { R(q, YKC.k, 3, 1, 10, 1); R(q, YKC.W, 4, 2, 8, 10); R(q, YKC.k, 3, 12, 10, 1); }); R(g, '#8fc0b0', 4, 7, 8, 4); ykS(g, 4, 10, ['...t..b.', '..tt.bbb', '.tttbbbb'].map(r => r.replace(/t/g, 'C').replace(/b/g, 'g'))); R(g, YKC.R, 9, 3, 2, 2); },
  words: (g) => { for (const x of [3, 9]) { ccL(g, (q) => { R(q, YKC.R, x, 1, 4, 12); R(q, YKC.L, x + 1, 2, 2, 10); }); for (let y = 3; y < 11; y += 3) { R(g, OUT, x + 1, y, 2, 1); R(g, OUT, x + 1 + (y & 1), y + 1, 1, 1); } } },
  garlic: (g) => { ccL(g, (q) => { for (const x of [4, 10]) ykStr(q, x + 1, 5, (q, a, y, i) => { R(q, YKC.W, a - (i & 1 ? 1 : 2), y, 4, 2); R(q, YKC.P, a - (i & 1 ? 0 : 1), y + 1, 1, 1); }); }); },
  chili: (g) => { ccL(g, (q) => { ykStr(q, 4, 5, (q, x, y, i) => { R(q, YKC.R, x - 2, y, 2, 2); R(q, YKC.r, x + 1, y + (i & 1), 2, 2); R(q, YKC.G, x, y, 1, 2); }); ykStr(q, 11, 5, (q, x, y) => { R(q, YKC.Y, x - 1, y, 3, 2); R(q, YKC.L, x - 1, y, 1, 1); R(q, YKC.O, x + 1, y + 1, 1, 1); }); }); },
  ham: (g) => { ccL(g, (q) => { R(q, YKC.k, 1, 1, 14, 1); YKG.ham(q, 2, 11); YKG.dfish(q, 6, 12); YKG.ham(q, 11, 11); }); },
  herbs: (g) => { ccL(g, (q) => { R(q, YKC.k, 1, 1, 14, 1); for (const [x, c] of [[1, 'G'], [6, 'P'], [11, 'Y']]) ykS(q, x, 12, ['.kk.', '.RR.', '.gg.', 'GgGg', 'gGgG', 'GgGg', `${c}G${c}g`, `${c}${c}${c}${c}`, `.${c}${c}.`]); }); },
  tools: (g) => { ccL(g, (q) => { R(q, DDT.wh[3], 4, 5, 2, 8); ykS(q, 2, 6, ['44443', '4333s', '4333s'], YKT.fe); }); ccL(g, (q) => { ykS(q, 9, 13, ['.kk.', 'k..k', 'kkkk', '4433', '4433', '4432', '443.', '432.', '42..', '4...'], YKT.fe); }); },
  hats: (g) => { ccL(g, (q) => { ddBall(q, 8, 6.5, 6.5, 5.5, YKT.yel); ddBall(q, 7.5, 6, 3, 2.6, YKT.yel); }); R(g, YKC.y, 5, 9, 6, 1); R(g, YKC.R, 6, 12, 1, 2); R(g, YKC.R, 10, 12, 1, 2); },
  tags: (g) => { ccL(g, (q) => { R(q, YKC.k, 1, 1, 14, 1); for (let i = 0; i < 4; i++) { const x = 1 + i * 4, h = i & 1 ? 9 : 8; R(q, i & 1 ? YKC.Y : YKC.R, x, 2, 2, 2); R(q, DDT.wh[3], x, 4, 2, h - 1); R(q, DDT.wh[4], x, 4, 1, h - 1); } }); for (let i = 0; i < 4; i++) for (let y = 5; y < 10; y += 2) R(g, YKC.K, 1 + i * 4, y, i + y & 2 ? 2 : 1, 1); },
  cloth: (g) => { ccL(g, (q) => { R(q, YKC.k, 1, 1, 14, 1); for (const [x, T] of [[2, YKT.blu], [8, YKT.pnk]]) { R(q, T[2], x, 2, 5, 10); R(q, T[4], x, 2, 1, 10); R(q, T[1], x + 4, 2, 1, 10); R(q, YKC.W, x + 2, 4, 1, 1); R(q, YKC.W, x + 1, 7, 1, 1); R(q, YKC.W, x + 3, 9, 1, 1); R(q, YKC.Y, x, 11, 5, 1); } }); },
  rod: (g) => { ccL(g, (q) => { for (let i = 0; i < 11; i++) R(q, YKT.bam[i & 3 ? 3 : 1], 2 + i, 12 - i, 1, 1); ykS(q, 5, 14, ['..444..4', '44D4334.', 'WWWWW33.', '.WWW..33'], YKT.blu); }); },
  hides: (g) => { ccL(g, (q) => ykS(q, 3, 13, ['4.443.3.32', '4444333332', '.44433332.', '.44433332.', '4444333332', '.44333322.', '.44333322.', '4433333321', '43.332..21'], YKT.sad)); },
  bows: (g) => { ccL(g, (q) => ykS(q, 2, 13, ['..44444433..', '.44......33.', '43........32', '4..........2', 'WWWWWWWWWWWW'], YKT.org)); ccL(g, (q) => { R(q, YKC.k, 3, 4, 9, 1); R(q, YKC.W, 2, 3, 2, 3); R(q, YKC.S, 12, 3, 2, 3); }); }
};
const YK_WALLK = { yao: ['herbs', 'words'], za: ['hats', 'tags'], bu: ['cloth', 'paint'], tie: ['tools'], tao: ['paint', 'tools'], shu: ['words', 'paint'], shi: ['tags', 'ham', 'chili', 'garlic'], jiu: ['tags', 'words', 'ham'], cha: ['paint', 'words'], pi: ['hides', 'tools'], zhen: ['paint', 'words'], yu: ['rod', 'ham'], guo: ['chili', 'garlic'], liang: ['chili', 'tags'], tan: ['tools', 'tags'], ma: ['hats', 'tools'], jian: ['bows', 'tools'], tong: ['tools', 'tags'], jia: ['paint', 'chili', 'garlic'] };

/* ---------- 門口的幌子（16×17，掛在門上原本那塊招牌的位置）：一類一種形狀 ---------- */
const ykHang = (q, a, b, y = 3) => { R(q, YKC.k, 1, 0, 14, 1); R(q, YKC.K, a, 1, 1, y); R(q, YKC.K, b, 1, 1, y); };
const YK_SIGN = {
  yao: (g) => { ccL(g, (q) => { R(q, YKC.k, 7, 0, 2, 2); ddBall(q, 8, 4.6, 3.6, 3.2, YKT.grn); ddBall(q, 8, 11.6, 5.8, 4.4, YKT.grn); R(q, YKC.R, 4, 7, 8, 1); R(q, YKC.R, 11, 8, 2, 4); }); R(g, YKC.W, 7, 9, 2, 6); R(g, YKC.W, 5, 11, 6, 2); },
  jiu: (g) => { ccL(g, (q) => { R(q, YKC.k, 0, 0, 16, 1); R(q, YKC.B, 1, 1, 14, 13); R(q, YKC.b, 14, 1, 1, 13); R(q, YKC.W, 1, 2, 14, 1); for (let x = 1; x < 15; x += 5) R(q, YKC.B, x, 14, 3, 2); }); ccL(g, (q) => YKG.gourd(q, 5, 14, YKT.org)); R(g, YKC.R, 7, 10, 2, 2); },
  shi: (g) => { ccL(g, (q) => { ddBall(q, 8, 8.5, 7, 7, YKT.red); R(q, YKC.k, 7, 0, 2, 2); }); ykS(g, 3, 14, ['..W..W....', '.W..W.....', '..W..W....', '.WWWWWWWW.', 'WWOYGYOYWW', 'LLLLLLLLLL', '.LYYLYYLL.', '..LLLLLL..', '...yyyy...']); },
  bu: (g) => { ccL(g, (q) => { R(q, YKC.k, 0, 0, 16, 1); R(q, YKT.yel[3], 1, 1, 14, 13); R(q, YKT.yel[4], 1, 1, 1, 13); for (let x = 1; x < 15; x += 4) { R(q, YKT.pnk[2], x, 14, 2, 2); } }); ccL(g, (q) => ykS(q, 3, 14, ['4........3', '44......33', '.44....33.', '..44..33..', '...4433...', '....DD....', '..RRR.RRR.', '.R..R.R..R', '.R..R.R..R', '..RR...RR.'], YKT.fe)); },
  tie: (g) => { ccL(g, (q) => { ykHang(q, 3, 12); ddBox(q, 1, 3, 14, 12, ramp('#4a5068'), 3); }); ccL(g, (q) => { ykS(q, 3, 9, ['.WW4444443', 'WW44444332', 'W443333322', '.33333332.'], YKT.fe); R(q, DDT.wh[3], 7, 9, 1, 6); R(q, DDT.wh[1], 8, 9, 1, 6); }); },
  tao: (g) => { ccL(g, (q) => { ykHang(q, 5, 10, 2); ddPot(q, 8, 3, [8, 6, 6, 10, 12, 14, 14, 14, 12, 10, 8, 6], YKT.clay); }); R(g, YKC.W, 2, 8, 12, 1); R(g, YKC.C, 2, 9, 12, 2); for (let x = 3; x < 14; x += 3) R(g, YKC.W, x, 9, 1, 1); },
  shu: (g) => { ccL(g, (q) => { ykHang(q, 3, 12); R(q, YKC.B, 0, 5, 16, 10); R(q, YKC.W, 1, 4, 7, 10); R(q, YKC.W, 8, 4, 7, 10); R(q, YKC.b, 0, 14, 16, 1); }); R(g, YKC.s, 7, 4, 2, 10); for (const y of [6, 8, 10]) { R(g, OUT, 2, y, y === 10 ? 3 : 4, 1); R(g, OUT, 10, y, y === 8 ? 3 : 4, 1); } R(g, YKC.R, 11, 11, 2, 2); },
  cha: (g) => { ccL(g, (q) => { ykHang(q, 6, 9, 2); ykS(q, 0, 15, ['......44........', '.....4443....33.', '4..444444333.3.3', '444444433333.3.2', '.444444333333..2', '..44444333332222', '...444333332....', '...443333322....', '....3333222.....'], YKT.teal); }); R(g, YKC.W, 5, 9, 2, 1); R(g, YKC.W, 4, 10, 1, 1); R(g, YKC.Y, 7, 12, 3, 1); },
  pi: (g) => { ccL(g, (q) => { ykHang(q, 5, 9, 2); ykS(q, 2, 15, ['..RRRRRR....', '..WWWWWW....', '..444332....', '..444332....', '..444332....', '..4443332...', '..444433332.', '..4444333332', '..4443333322', '..KKKKKKKKKK'], YKT.sad); }); R(g, YKC.L, 5, 8, 1, 4); },
  zhen: (g) => { ccL(g, (q) => { R(q, YKC.k, 1, 0, 14, 1); R(q, YKC.R, 7, 1, 2, 2); ddBall(q, 8, 8.5, 6.2, 6, YKT.yel); R(q, YKC.R, 6, 14, 1, 3); R(q, YKC.R, 9, 14, 1, 3); }); R(g, YKC.y, 5, 4, 6, 1); R(g, YKC.y, 5, 12, 6, 1); R(g, YKC.y, 3, 6, 1, 5); R(g, YKC.y, 12, 6, 1, 5); R(g, OUT, 6, 7, 4, 4); R(g, '#7a4a2c', 7, 8, 2, 2); },
  yu: (g) => { ccL(g, (q) => { ykHang(q, 4, 9, 4); ykS(q, 0, 15, ['....44444.......', '..444444433...33', '.44444443333.333', '44WD44343433333.', '44DD4444333333..', 'WWWWWWW33333333.', '.WWWWWWW333..333', '..WWWWWW33....33', '....33..........'], YKT.blu); }); R(g, YKC.C, 7, 8, 1, 1); R(g, YKC.C, 9, 10, 1, 1); },
  guo: (g) => { ccL(g, (q) => { R(q, YKC.k, 7, 0, 2, 4); ddBall(q, 8, 9.6, 6.6, 6, YKT.org); }); ccL(g, (q) => { ykS(q, 8, 6, ['.44443', '444332', '.3322.'], YKT.grn); }); R(g, YKC.W, 4, 6, 2, 2); R(g, YKC.W, 4, 8, 1, 1); },
  liang: (g) => { ccL(g, (q) => { R(q, YKC.k, 7, 0, 2, 2); ddBall(q, 8, 6, 5.6, 4, YKT.wj); ddBox(q, 1, 7, 14, 8, DDT.wh, 0); R(q, DDT.wh[4], 0, 6, 16, 2); R(q, DDT.wh[1], 1, 8, 14, 1); }); R(g, YKC.R, 5, 9, 6, 5); R(g, YKC.L, 7, 10, 2, 3); R(g, YKC.L, 6, 11, 4, 1); },
  tan: (g) => { ccL(g, (q) => { ykHang(q, 4, 11, 2); ddBall(q, 8, 9, 6.8, 6.4, YKT.coal); }); ykS(g, 4, 15, ['...R....', '...RR...', '.R.ROR..', '.RROOR.R', 'RROYOORR', 'ROOYYORR', 'ROYLLYOR', 'RRYLLYR.', '.RRRRR..']); },
  ma: (g) => { ccL(g, (q) => { R(q, YKC.k, 7, 0, 2, 2); ddBall(q, 8, 9, 7, 7, DDT.wh); }); ddBall(g, 8, 9, 5, 5, CCT.dk); ddBall(g, 8, 9, 5, 5, ramp('#f0dcae')); for (const [x, y, w, h] of [[7, 4, 2, 10], [3, 8, 10, 2]]) R(g, DDT.wh[1], x, y, w, h); for (let i = -3; i < 4; i++) { R(g, DDT.wh[2], 8 + i - (i < 0 ? 0 : 1), 9 + i - (i < 0 ? 0 : 1), 1, 1); R(g, DDT.wh[2], 7 - i + (i < 0 ? 0 : 1), 9 + i - (i < 0 ? 0 : 1), 1, 1); } ccL(g, (q) => ddBall(q, 8, 9, 2, 2, YKT.red)); },
  jian: (g) => { ccL(g, (q) => { ykHang(q, 4, 11, 2); ddBall(q, 8, 9, 6.8, 6.8, YKT.wj); }); for (const [r, T] of [[5, YKT.red], [3.2, YKT.wj], [1.7, YKT.red]]) ddBall(g, 8, 9, r, r, T); ccL(g, (q) => { for (let i = 0; i < 7; i++) R(q, YKC.k, 8 + i, 8 - i, 1, 1); R(q, YKC.G, 13, 1, 2, 3); R(q, YKC.G, 12, 2, 3, 1); }); },
  tong: (g) => { ccL(g, (q) => { ykHang(q, 5, 11, 2); ykS(q, 1, 16, ['....44443.....', '...4....3.....', '...4.44.3.....', '4...4433...33.', '44.444433.3..3', '.444444333...3', '..W444433333.3', '..W444333332..', '..444433332...', '...4333322....', '....33222.....'], YKT.cu); }); R(g, YKC.Y, 6, 13, 5, 1); },
  chili: (g) => { ccL(g, (q) => { ykHang(q, 7, 8, 2); ykS(q, 2, 17, ['...GGGGGG..', '..GGGGGGGg.', '..RRRRRRRR.', '..RWWRRRRR.', '..RWRRRRRr.', '...RRRRRRr.', '...RRRRRr..', '....RRRRr..', '....RRRr..R', '.....RRRrRR', '......RRRr.']); }); },
  gan: (g) => { ccL(g, (q) => { ykHang(q, 3, 11, 2); ykS(q, 1, 17, ['..R....', '.44....', '4D32...', '44332..', '44332..', '43332..', '44332..', '43321..', '.332...', '..31...', '.3221..', '32.21..'], YKT.org); ykS(q, 9, 15, ['..k..', '.RRr.', 'RRRRr', 'WWWWw', 'RRRRr', 'RRRRr', 'WWWWw', 'RRRRr', '.RRr.', '..W..']); }); },
  za: (g) => { ccL(g, (q) => { R(q, YKC.k, 1, 0, 14, 1); R(q, YKC.R, 7, 1, 2, 3); ddBox(q, 1, 5, 14, 10, ramp('#f0dfb4'), 1); }); R(g, YKC.R, 7, 5, 2, 10); R(g, YKC.R, 1, 9, 14, 2); R(g, YKC.r, 1, 11, 14, 1); ccL(g, (q) => ykS(q, 4, 7, ['.RR..RR.', 'R.RRRR.R', '.RRRRRR.', '..R..R..'])); },
  guan: (g) => { ccL(g, (q) => { ykHang(q, 3, 12, 2); ddPot(q, 8, 3, [14, 14, 14, 14, 14, 14, 14, 12, 10, 8, 6, 2], YKT.navy); }); ccL(g, (q) => ykS(q, 5, 14, ['..4...', '.4433.', '.4433.', '.4433.', '.4433.', '.4433.', 'YYYYYY', '..RR..', '..RR..'], YKT.fe)); },
  miao: (g) => { ccL(g, (q) => { ykHang(q, 3, 12, 2); ddBox(q, 1, 3, 14, 12, YKT.red, 2); R(q, YKC.Y, 2, 4, 12, 1); R(q, YKC.Y, 2, 13, 12, 1); }); ykS(g, 4, 13, ['...R....', '...OO...', '..OYO.O.', '.OOYYOO.', '.OYYLYO.', '.OYLLYO.', '..OYYO..', '.kkkkkk.'].map(r => r.replace('R', 'O'))); }
};
YK_SIGN.jia = YK_SIGN.shi;

/*@HOOK*/
/* ---------- 哪家店賣什麼 ---------- */
// 物品 → 貨類：照名字（由上往下，先中先算）
const YK_ITEM = [
  ['shu', /抄本|古方|解瘴方|殘卷|殘頁|殘本|圖說|詞本|符$|符筆|拓本|紙|^墨$|石硯|神牌|路引|買路牌|密寫/], ['liang', /種子|鹽|稻米|旱麥|硫磺|粗糧/], ['cha', /茶(?!泡)/],
  ['jian', /箭|弓|鳴鏑|弩|鵝羽/], ['tan', /火藥|響炮|火箭/], ['shi', /粥|羹|燴|燉|壕溝/], ['yao', /藥|散|丸|丹|膏|草$|草子|參|芝(?!麻)|蘭$|艾$|布條|雄黃|蛭|蛇蛻|獸膽|血苔|蟾|葉$|浴|護腕|腿架|蒿|香囊/],
  ['jiu', /酒|釀|窮奇燒|關後燒|刀子|陳桂|桂$/], ['yu', /魚(?!湯|羹|生|串|石)|鱔|蚌|蠣|貝$|海膽|海菜|海藻$|竹釣竿|好釣竿|長竿|蚯蚓|銀梭|赤鱬|船鉤|船繩/],
  ['pi', /皮|裘|靴|袋|囊|背簍|腰帶|鞍|手套|獸筋|牛角/], ['tan', /炭|柴|硬木|火藥|火箭|響炮|火折/], ['tong', /銅(?!戒)|齒輪|發條|機關鳥|銅鏡|燈籠/],
  ['bu', /布|襖|絲|衣$|斗篷|紗|帽|斗笠|面巾|鋪蓋|紅繩/], ['tie', /刀|刃|劍|槍|斧|鎚|盾|甲|鐵|盔|鋤|鏟|鑹|磨石|捕獸夾|鍋$|套索/], ['tao', /碗|陶|瓷|罐$/],
  ['zhen', /玉(?!米)|戒|珠|爵|神骨|骨符|狐面|羽飾|晶|內丹|鈴$|魚石|哨$/], ['guo', /果|橘|梨|莓|菱|薑|椒|蔥|菜|瓜|番薯|山藥|蘿蔔|筍|蕈|甘蔗|芭蕉|蕨/],
  ['shi', /餅|糕|湯|羹|粥|飯|乾糧|軍糧|肉|蛋|醬|蜜|油|糖|串|粉$|花$|燴|燉|鍋|團|麵|酥/]
];
function ykItemKind(id) { const I = ITEMS[id], n = I && I.n; if (!n) return 'za'; if (I.bkPf || id.startsWith('bk_')) return 'shu'; if (id.startsWith('r_')) return 'shi'; const r = YK_ITEM.find(r => r[1].test(n)); return r ? r[0] : 'za'; }
// 店名、屋名 → 主要賣什麼（名字說得清楚的先聽名字的，不然看貨）
const YK_NAME = [['jiu', /客棧|客店|火塘屋/], ['yao', /藥|懸壺/], ['pi', /皮貨|皮匠|裘/], ['tan', /炭/], ['shu', /書|紙墨|經閣|抄經/], ['tao', /陶/], ['cha', /茶/], ['tong', /銅/], ['jian', /弓|箭/], ['tie', /鐵|軍械|甲坊|火器/], ['liang', /糧|鹽/], ['shi', /餅鋪|湯鋪|食肆/], ['jiu', /酒/], ['yu', /魚/], ['guo', /果|香料/], ['shi', /乾貨/], ['zhen', /玉|當鋪/], ['ma', /車馬/], ['zhen2', /天星|商號/], ['za', /雜貨|貨棧|貨棚|換貨|軍需/]];
const YK_EXTRA = { shi: ['jiu'], jiu: ['shi'], cha: ['shi'], ma: ['za'], tan: ['liang'], yao: ['cha'], shu: ['zhen'], pi: ['bu'], guo: ['liang'] };   // 沒有貨單的，架上另外配一點什麼
// 名字＋貨單 → [主, 次…]：占兩成以上（或四樣以上）的才上架；天星、當鋪一定擺珍玩
function ykShopKinds(name, ids) {
  const c = {}; for (const i of ids) { const k = ykItemKind(i); c[k] = (c[k] || 0) + 1; }
  const L = Object.keys(c).sort((a, b) => c[b] - c[a]).filter(k => c[k] >= 4 || c[k] >= ids.length * .2), m = (YK_NAME.find(r => r[1].test(name)) || [])[0];
  if (m === 'zhen2') return ['za', 'zhen'].concat(L.filter(k => k !== 'za' && k !== 'zhen').slice(0, 4));
  const main = m || (L.length > 3 ? 'za' : L[0]); if (!main) return null;
  return [main].concat(L.filter(k => k !== main).concat(YK_EXTRA[main] || []).filter((k, i, A) => k !== main && A.indexOf(k) === i).slice(0, 3));
}
const YK_BK = {};   // 屋 → 貨類（店名與貨單不會變，算一次）
function ykBldKinds(z) {
  const b = BLD[z]; if (!b) return null; if (b.id in YK_BK) return YK_BK[b.id];
  const m = b.map || 'wild', S1 = []; if (SHOPS[b.id]) S1.push(b.id);
  for (const d in DEF) { const D = DEF[d]; if (D.shop && SHOPS[D.shop] && D.pos && (D.map || 'wild') === m && D.pos[0] > b.x && D.pos[0] < b.x + b.w - 1 && D.pos[1] > b.y && D.pos[1] < b.y + b.h - 1 && !S1.includes(D.shop)) S1.push(D.shop); }
  const ids = [].concat(...S1.map(s => SHOPS[s].stock.map(r => r[0]))), named = YK_NAME.some(r => r[1].test(b.n));
  return YK_BK[b.id] = (S1.length || named) && !/將軍府|營房|兵舍|民居/.test(b.n) ? ykShopKinds(named ? b.n : S1.map(s => SHOPS[s].n).join(), ids) : null;
}

/* ---------- 把新樣子接在原來的變體後面 ---------- */
const YK_X = {};   // 物件 → { s 接在哪一份圖上, n0 原來幾種, ix: 名字 → 第幾個 }
function ykExt(o, list) {   // list：[[名字, 高, fn(g)]…]；原來的變體照舊排在前面（別的地方照號碼拿）
  const s = OBJSPR[o], H = 16 - s.oy, base = Object.getOwnPropertyDescriptor(s, 'v'), get0 = base.get ? () => base.get.call(s) : () => base.value; let B = null, A = null;
  const X = YK_X[o] = { s, n0: 0, ix: {} }; list.forEach((r, i) => { X.ix[r[0]] = i; });
  Object.defineProperty(s, 'v', { configurable: true, enumerable: true, set: (x) => { if (base.set) base.set.call(s, x); else base.value = x; }, get: () => {
    const b = get0(); if (b === B) return A; B = b; A = b.slice(); X.n0 = b.length;
    list.forEach(([, h, fn], i) => { let c = null; Object.defineProperty(A, b.length + i, { configurable: true, enumerable: true, get: () => { if (!c) { const [k, g] = mkc(16, H); g.translate(0, H - h); const [q, qg] = mkc(16, h); fn(qg); g.drawImage(q, 0, 0); c = [k]; } return c; } }); });
    return A;
  } });
}
const ykL = (T, h, f) => Object.keys(T).map(n => [n, h, (g) => f(g, n)]);
const YK_SHO = [O.SHELF, O.XBK_SHELF, O.XC_SHELF, O.SS3_SHELF, O.ZX_MEDCAB];
const YK_SHL = Object.keys(YK_SHELF).flatMap(k => [0, 1, 2].map(v => [k + v, 26, (g) => YK_SHELF[k](g, v)])), YK_LIST = {
  [O.COUNTER]: Object.keys(YK_SHELF).flatMap(k => [0, 1, 2, 3].map(v => [k + v, 20, (g) => ykCounter(g, k, v)])),
  [O.TABLE]: Object.keys(YK_TBL).flatMap(k => YK_TBL[k].map((f, i) => [k + i, 16, (g) => ddTable(g, DDT.wb, (q) => ccL(q, f))])),
  [O.BARREL]: ykL(YK_BARREL, 18, ykBarrel), [O.CRATE]: ykL(YK_CRATE, 16, ykCrate), [O.SACKS]: ykL(YK_SACK, 18, ykSacks), [O.RACK]: [0, 1, 2].map(v => ['r' + v, 26, (g) => ykRackW(g, v)])
};
for (const o of YK_SHO) YK_LIST[o] = YK_SHL;

/* ---------- 這一格用哪一種 ---------- */
const YK_BIN = {   // 貨類 → [桶, 箱, 麻袋] 裝什麼
  yao: ['wine', 'herb', 'bean'], za: ['apple', 'paper', 'rice'], bu: ['veg', 'cloth', 'bean'], tie: ['coal', 'iron', 'coal'], tao: ['coal', 'pottery', 'coal'], shu: ['wine', 'paper', 'rice'], shi: ['veg', 'veg', 'rice'], jiu: ['wine', 'bottle', 'rice'], cha: ['wine', 'herb', 'bean'], pi: ['coal', 'cloth', 'salt'], zhen: ['wine', 'pottery', 'rice'],
  yu: ['fish', 'bottle', 'salt'], guo: ['apple', 'veg', 'chili'], liang: ['rice', 'veg', 'rice'], tan: ['coal', 'iron', 'coal'], ma: ['apple', 'veg', 'bean'], jian: ['veg', 'iron', 'bean'], tong: ['coal', 'pottery', 'coal']
};
const YK_ANY = { b: ['wine', 'rice', 'veg', 'apple', 'coal', 'fish'], c: ['veg', 'cloth', 'pottery', 'bottle', 'paper', 'herb'], s: ['rice', 'bean', 'salt', 'chili'] };
const HOME_BID = new Set(HOME_SITES.map(s => s.bid));
let YK_M = '', YK_C = new Map(), YK_POST = null;   // 換圖就重算；一格 → [物件, 名字或 null]
function ykPosts() {   // 露天擺櫃台、貨架的攤子：八步內最近的是誰在賣東西
  if (YK_POST) return YK_POST; YK_POST = []; for (const d in DEF) { const D = DEF[d]; if (D.shop && SHOPS[D.shop] && D.pos && (D.map || 'wild') === CUR_MAP) YK_POST.push([D.pos[0], D.pos[1], ykShopKinds(SHOPS[D.shop].n, SHOPS[D.shop].stock.map(r => r[0]))]); } return YK_POST;
}
const ykIsShelf = (o) => YK_SHO.includes(o);
function ykScanB(z) {   // 一棟屋裡的貨架、櫃台一次排好：主要的貨最多，兩種輪著來，隔壁不重樣
  const b = BLD[z], Ks = ykBldKinds(z), n = {}, sh = {}; let i = 0, j = 0, ct = 0, tb = 0;
  for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) {
    const k = K(x, y), o = OB[k]; if (!YK_LIST[o] || ZN[k] !== z || HM_AT.has(k)) continue; const H = Ks && Ks[0]; let v = null;
    if (ykIsShelf(o)) {
      if (Ks) { const mix = Ks.length > 1 && (H === 'za' ? i % 2 : i % 4 === 3), q = mix ? Ks[1 + j++ % (Ks.length - 1)] : H; if (!(q in n)) n[q] = q === 'shi' && /餅/.test(b.n) ? 1 : 0; v = q + n[q]++ % 3; i++; }
      else if (o === O.SHELF || o === O.XC_SHELF) v = (/府|衙|營|閣/.test(b.n) ? 'shu' : 'jia') + (h2(x, y, 961) * 3 | 0);
    } else if (Ks && o === O.COUNTER) v = H + ct++ % 4;
    else if (o === O.TABLE) { const T = Ks && YK_TBL[H]; if (T && (!(k in OVAR) || YK_TBL.shi.includes(T[0]) || T === YK_TBL.jiu)) v = H + tb++ % T.length; }
    else if (o === O.RACK) { if (!(k in OVAR)) v = 'r' + (sh.r = (sh.r || 0) + 1, (sh.r - 1) % 3); }
    else { const c = o === O.BARREL ? 0 : o === O.CRATE ? 1 : o === O.SACKS ? 2 : -1; if (c >= 0) { const q = c + 'x' + x, A = YK_ANY['bcs'[c]]; v = Ks && !sh[c] ? YK_BIN[H][c] : A[(h2(x, y, 962) * A.length) | 0]; sh[c] = 1; } }
    YK_C.set(k, [o, v]);
  }
}
function ykName(o, x, y, k) {
  if (YK_M !== CUR_MAP) { YK_M = CUR_MAP; YK_C = new Map(); YK_POST = null; YK_WC.clear(); }
  let e = YK_C.get(k); if (e && e[0] === o) return e[1];
  const z = ZN[k]; if (HM_AT.has(k)) e = [o, null]; else if (z >= 0 && BLD[z]) { ykScanB(z); e = YK_C.get(k); if (!e || e[0] !== o) e = [o, null]; }
  else { let v = null; const h = h2(x, y, 963);
    if (ykIsShelf(o) || o === O.COUNTER) { const p = ykPosts().filter(p => p[2] && Math.abs(p[0] - x) + Math.abs(p[1] - y) < 9).sort((a, b) => Math.abs(a[0] - x) + Math.abs(a[1] - y) - Math.abs(b[0] - x) - Math.abs(b[1] - y))[0]; if (p) v = o === O.COUNTER ? p[2][0] + (x + y & 3) : p[2][(x + y) % 4 === 3 && p[2][1] ? 1 : 0] + (x + y) % 3; }
    else if (o !== O.TABLE && !(k in OVAR) && !(MAPS[CUR_MAP] && MAPS[CUR_MAP].dun)) { const A = o === O.BARREL ? YK_ANY.b : o === O.CRATE ? YK_ANY.c : o === O.SACKS ? YK_ANY.s : o === O.RACK ? ['r0', 'r1', 'r2'] : null; if (A && (o !== O.BARREL || h > .3)) v = A[(h * 997 % A.length) | 0]; }
    e = [o, v]; }
  YK_C.set(k, e); return e[1];
}
{ const V0 = variantOf; variantOf = function (o, x, y, k) {
  if (!YK_LIST[o] || NODE_AT[k] || !OBJSPR[o]) return V0.apply(this, arguments);
  if (!YK_X[o] || YK_X[o].s !== OBJSPR[o]) { ykExt(o, YK_LIST[o]); OBJSPR[o].v; return V0.apply(this, arguments) % YK_X[o].n0; }   // 換季會重建，重建過就再接一次；這一次呼叫的人手上還是舊陣列，先給原來的號碼
  const X = YK_X[o], n = ykName(o, x, y, k); return n !== null && n in X.ix ? X.n0 + X.ix[n] : V0.apply(this, arguments) % X.n0;
}; }

/* ---------- 牆上掛的 ---------- */
const YK_WC = new Map(), YK_WIMG = {};
const ykImg = (C, n, h, fn) => { if (!C[n]) { const [c, g] = mkc(16, h); fn(g); C[n] = c; } return C[n]; };
function ykWallAt(o, x, y, k) {   // 屋裡朝南的牆面，前面沒有高的東西、旁邊不是門窗，隔一格掛一樣
  const z = ZN[k + MW], b = z >= 0 && BLD[z]; if (!b || y >= MH - 1 || HOME_BID.has(b.id) || isWallObj(OB[k + MW]) || OB[k + MW] === O.DOOR) return null;
  const f = OB[k + MW], s = f && OBJSPR[f]; if (s && (s.oy < 0 || s.w > 16) || y + 1 >= b.y + b.h - 1 || (x - b.x) % 2 !== (b.x + b.y & 1)) return null;
  for (const d of [-1, 1]) { const q = OB[k + d]; if (q === O.DOOR || !isWallObj(q)) return null; } const Ks = ykBldKinds(z); if (!Ks && !/民居|家|屋|舍$/.test(b.n)) return null;
  const L = YK_WALLK[Ks ? Ks[0] : 'jia']; return L[(((x - b.x) >> 1) + b.x + b.y) % L.length];
}
{ const d0 = drawObj; drawObj = function (o, x, y, k, fr) {
  d0(o, x, y, k, fr); if (o > O.WALL_R || !o) return;
  if (YK_M !== CUR_MAP) ykName(0, 0, 0, -1);
  let n = YK_WC.get(k); if (n === undefined) YK_WC.set(k, n = ykWallAt(o, x, y, k));
  if (n) vg.drawImage(ykImg(YK_WIMG, n, 16, YK_WALLD[n]), x * 16 - camx, y * 16 - camy + 1);
}; }

/* ---------- 門口的幌子 ---------- */
const YK_SGN = { hy_board: 'guan', dy_board: 'guan', dy_tower: 'guan', hy_shrine: 'miao', xk_herb: 'yao', yzu_waterb: 'za', xd_b_xiang: 'chili', xd_b_gan: 'gan' }, YK_SIMG = {};
function ykSignOf(z) { const b = BLD[z]; if (!b) return null; if (YK_SGN[b.id]) return YK_SGN[b.id]; const Ks = ykBldKinds(z); return Ks && !HOME_BID.has(b.id) && !/工坊$/.test(b.n) ? Ks[0] : null; }
{ const D0 = drawDoor; drawDoor = function (g, sx, sy, open, tx, ty, wall, locked, sign) {
  const k = K(tx, ty), dd = DOORS[k], n = dd && !dd.inner && OB[k] === O.DOOR && (sign || OB[k - MW] !== undefined && !(ZN[k + MW] === dd.b)) && !FDS_PLQ_AT.has(CUR_MAP + ':' + k) ? ykSignOf(dd.b) : null;
  if (!n) return D0.apply(this, arguments);
  const r = D0.call(this, g, sx, sy, open, tx, ty, wall, locked, false); g.drawImage(ykImg(YK_SIMG, n, 17, YK_SIGN[n]), sx, sy - 14); if (g.canvas === view) tagKeep(sx, sy - 14, 16, 17); return r;
}; }

/* ---------- 家裡的箱櫃：裡面有東西就看得見（箱蓋掀開、櫃門開一扇、藥斗拉出來），架上的書與兵器畫清楚 ---------- */
const YK_HOPEN = {
  [O.HM_BOX_WOOD]: (g, x, y, L) => { R(g, OUT, x + 1, y + 1, 14, 7); R(g, CCT.wd[3], x + 2, y + 1, 12, 2); R(g, CCT.wd[4], x + 2, y + 1, 12, 1); R(g, '#3a2a30', x + 2, y + 3, 12, 5); L.slice(0, 2).forEach((c, i) => g.drawImage(c, 0, 0, 8, 6, x + (L.length > 1 ? i * 6 + 1 : 4), y + 2, 8, 6)); R(g, OUT, x + 1, y + 8, 14, 1); },
  [O.HM_CABINET]: (g, x, y, L) => { R(g, '#3a2a30', x + 3, y + 6, 12, 15); R(g, DDT.wb[4], x + 3, y + 13, 12, 1); L.slice(0, 2).forEach((c, i) => g.drawImage(c, x + 5, y + 6 + i * 8 - (i ? 1 : 1))); R(g, OUT, x + 1, y + 5, 3, 17); R(g, CCT.wd[3], x + 1, y + 6, 2, 15); R(g, CCT.wd[4], x + 1, y + 6, 1, 15); },
  [O.HM_MEDCAB]: (g, x, y, L) => { L.slice(0, 2).forEach((c, i) => { const a = x + 1 + i * 6, b = y + 5 + i * 6; g.drawImage(c, 0, 0, 8, 5, a, b - 5, 8, 5); R(g, OUT, a, b, 8, 4); R(g, DDT.wh[3], a + 1, b, 6, 3); R(g, DDT.wh[4], a + 1, b, 6, 1); R(g, YKC.R, a + 3, b + 1, 2, 1); }); }
};
{ const d0 = drawObj; drawObj = function (o, x, y, k, fr) {
  d0(o, x, y, k, fr); const f = YK_HOPEN[o]; if (!f || (OVAR[k] || 0) !== 0) return; const c = S.cont[k]; if (!c || !c.items.length) return;
  f(vg, x * 16 - camx, y * 16 - camy + (o === O.HM_CABINET ? -10 : o === O.HM_MEDCAB ? -3 : 0), [...new Set(c.items.map(i => i.id))].slice(0, 2).map(itemIcon));
}; }
/*@END*/
