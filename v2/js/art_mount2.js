'use strict';
/* 第 48 批 8R 的畫：三座新驛站的馬廄（鎮北擋雪的木棚、鎮東白牆竹架、鎮南架高的葉棚）、草料簍、馬具三樣的圖示、名冊上的小圖。
 * 都用現成的畫筆（art_land2.js 的 cc／db、art_prop2.js 的 dd、icons_cute1.js 的 eaPen）；規則在 mount2.js。物件編號 8540–8543（8500–8504 是 art_elem2.js 的）。 */
Object.assign(O, { XR_STB_B: 8540, XR_STB_D: 8541, XR_STB_N: 8542, XR_BASKET: 8543 });
{ const M = ODEF[O.MT_STABLE], d = (id, t) => { ODEF[id] = Object.assign({}, M, { t }); };
  d(O.XR_STB_B, '厚木板釘的馬廄，簷上壓著雪，掛著一條棉簾擋風。馬在裡頭呼著白氣。');
  d(O.XR_STB_D, '白牆竹架的馬廄，壓著一道青瓦簷。梳子、刷子照大小掛成一排。');
  d(O.XR_STB_N, '架高三尺的馬廄，大葉子搭的棚，底下過風，上下走一道斜板。');
  ODEF[O.XR_BASKET] = { n: '草料簍', b: true, s: false, l: 0, t: '滿滿一簍料，最上面那根蘿蔔缺了一口。', mini: '#c8a858' }; }
// 馬廄裡那一匹：點頭嚼草（畫在 x, y）
function xrStallHorse(g, x, y, f) {
  const [c, q] = mkc(24, 21), nod = [0, 1, 0, 0][f]; mtSide(q, 0, 0, MT_C, 's0');
  g.drawImage(c, 0, 0, 8, 21, x, y + nod, 8, 21); g.drawImage(c, 8, 0, 16, 21, x + 8, y, 16, 21);
}
// 一堆乾草：圓頂，左上亮
function xrHay(q, cx, by, rx, h) {
  for (let y = 0; y < h; y++) { const hw = Math.round(Math.sqrt(1 - ((h - 1 - y) / h) ** 2) * rx); for (let i = -hw; i < hw; i++) { const n = h2(i + 9, y, 8501); R(q, CC_STRAW[i + y < 1 ? 4 : i > rx * .4 ? (n < .5 ? 1 : 2) : n < .3 ? 2 : 3], cx + i, by - h + y, 1, 1); } }
}
const xrFloor = (g, x, y, w, h) => { R(g, '#8a7444', x, y, w, h); for (let i = 0; i < 56; i++) R(g, i % 3 ? '#b89c58' : '#6e5a34', x + 1 + ((i * 13) % (w - 3)), y + 1 + ((i * 7) % (h - 1)), 2, 1); };
// 鎮北：厚木棚、雪壓的簷、冰柱、捲到一半的紅棉簾、一盞小燈
ccDef('XR_STB_B', 520, (g, v, f) => {
  const W = CCT.dk; ccSh(g, 0, 44, 48); xrFloor(g, 2, 24, 44, 21);
  ccL(g, (q) => { ccPlank(q, 2, 10, 44, 18, W, 6, 8511); ccLog(q, 2, 18, 44, 2, W); });
  xrStallHorse(g, 7, 22, f);
  ccL(g, (q) => { xrHay(q, 38, 43, 7, 12); });
  ccL(g, (q) => { for (const x of [0, 44]) { ccCyl(q, x, 9, 4, 36, CCT.wd); ddBox(q, x - (x ? 1 : 0), 40, 5, 5, CCT.sl); } });
  // 棉簾：捲起一角掛在右邊
  ccL(g, (q) => { const T = ramp('#b8453c'); ddQuilt(q, 33, 12, 11, 15, T, [[3, 4], [5, 9]]); R(q, DDT.yl[3], 33, 25, 11, 1); });
  // 小燈
  ccL(g, (q) => { R(q, CCT.ir[2], 5, 13, 1, 3); ddBox(q, 3, 16, 5, 6, CCT.ir); }); R(g, f & 1 ? '#ffe08a' : '#ffc850', 4, 17, 3, 4); R(g, '#fff6d0', 5, 18, 1, 2);
  // 食槽、橫欄
  ccL(g, (q) => { ddBox(q, 4, 38, 14, 6, CCT.wd); }); for (let i = 0; i < 12; i++) R(g, i % 3 ? '#c8b060' : '#7f9a4a', 5 + i, 37 + (i * 7) % 2, 1, 2);
  ccL(g, (q) => { ccLog(q, 18, 41, 27, 2, CCT.wd); });
  // 簷與簷上的雪
  ccL(g, (q) => { ccLog(q, 0, 7, 48, 4, W); });
  ccL(g, (q) => { for (let i = 0; i < 48; i++) { const h = 5 + Math.round(Math.sin(i / 5) * 1.2 + Math.sin(i / 2.3) * .6), e = Math.min(i, 47 - i) < 2 ? 2 : 0; R(q, CC_SNW[3], i, 1 + e + 6 - h, 1, h + 1 - e); R(q, CC_SNW[2], i, 6 + (h2(i, 3, 8512) * 2 | 0), 1, 2); } }, '#8fa4bc');
  ccIce(g, 4, 11, 40, 8513);
}, 0);
// 鎮東：白牆、青瓦簷、竹柱，牆上掛一排刷子，簷下一盞紙燈
ccDef('XR_STB_D', 520, (g, v, f) => {
  const B = ramp('#8fae52'), T = ramp('#3f8a86'); ccSh(g, 0, 40, 48); xrFloor(g, 2, 24, 44, 17);
  ccL(g, (q) => { R(q, '#e8e2d0', 2, 8, 44, 18); R(q, '#fbf6e6', 2, 8, 44, 3); R(q, '#c8c4b8', 2, 23, 44, 3); R(q, T[1], 2, 25, 44, 1); });
  // 掛著的刷子、梳子、水瓢
  ccL(g, (q) => { ccLog(q, 26, 11, 16, 2, CCT.wd); }); for (const [x, h, c] of [[27, 5, '#a8683c'], [31, 4, '#d8a050'], [35, 6, '#7a4a30'], [39, 4, '#c87a40']]) { R(g, OUT, x, 13, 3, h + 1); R(g, c, x, 13, 2, h); R(g, '#fff0cc', x, 13 + h - 1, 2, 1); }
  xrStallHorse(g, 6, 18, f);
  ccL(g, (q) => { xrHay(q, 38, 39, 7, 11); });
  ccL(g, (q) => { for (const x of [0, 45]) { ccCyl(q, x, 7, 3, 34, B); for (const y of [13, 21, 29, 37]) R(q, B[0], x, y, 3, 1); } });
  ccL(g, (q) => { ddWeave(q, 3, 33, 15, 7, DDT.st, 1); }); for (let i = 0; i < 13; i++) R(g, i % 3 ? '#9cc050' : '#e8a04a', 4 + i, 32 + (i * 7) % 2, 1, 2);
  ccL(g, (q) => { ccLog(q, 18, 37, 27, 2, B); });
  // 青瓦：一片一片的圓瓦當
  ccL(g, (q) => { R(q, T[4], 1, 1, 46, 1); R(q, T[2], 0, 2, 48, 5); for (let x = 0; x < 48; x += 4) { R(q, T[3], x, 2, 2, 4); R(q, T[1], x + 3, 2, 1, 5); R(q, T[4], x + 1, 6, 2, 2); R(q, T[1], x + 1, 8, 2, 1); } });
  ddLantern(g, 22, 10, 7, 8, DDT.og, f);
}, 1);
// 鎮南：架高的竹樓板、四根長腳、大葉棚、紅銅鈴、上下的斜板
ccDef('XR_STB_N', 520, (g, v, f) => {
  const B = ramp('#c89a4a'), L = ramp('#5a9c4a'); ccSh(g, 2, 51, 44);
  // 樓板底下：陰影、長腳、斜撐
  R(g, 'rgba(20,12,26,.45)', 4, 40, 40, 11);
  ccL(g, (q) => { for (const x of [3, 16, 29, 42]) { ccCyl(q, x, 38, 3, 14, CCT.wd); } dbLimb(q, [[6, 41], [15, 49]], 2, 2, CCT.wd); dbLimb(q, [[42, 41], [33, 49]], 2, 2, CCT.wd); });
  ccL(g, (q) => { R(q, B[1], 3, 14, 42, 14); for (let x = 3; x < 45; x += 3) { R(q, B[3], x, 14, 1, 14); R(q, B[2], x + 1, 14, 1, 14); } ccLog(q, 3, 20, 42, 2, CCT.wd); });
  xrFloor(g, 3, 27, 42, 11); xrStallHorse(g, 6, 16, f);
  ccL(g, (q) => { xrHay(q, 38, 37, 6, 10); });
  ccL(g, (q) => { ccLog(q, 0, 37, 48, 4, B); for (let x = 2; x < 47; x += 5) { R(q, B[4], x, 37, 2, 1); R(q, B[1], x + 3, 38, 1, 3); } });
  // 斜板
  ccL(g, (q) => { for (let i = 0; i < 12; i++) { const y = 40 + i; R(q, B[i % 3 === 2 ? 1 : 3], 20 - (i >> 2), y, 10 + (i >> 1), 1); } });
  ccL(g, (q) => { for (const x of [1, 44]) ccCyl(q, x, 9, 3, 30, B); });
  // 葉棚：一排大葉往兩邊垂
  ccL(g, (q) => { ccLog(q, 0, 7, 48, 3, CCT.wd); });
  ccL(g, (q) => { for (const [x, s] of [[5, 0], [15, 1], [24, 0], [33, 1], [43, 0]]) ddLeaf(q, x, 7, 7, L, s); R(q, L[4], 2, 2, 44, 1); for (let x = 1; x < 47; x += 3) R(q, L[x % 2 ? 1 : 2], x, 11 + (x % 4 ? 0 : 1), 2, 3); }, L[0]);
  // 銅鈴
  { const s = [0, 1, 0, -1][f]; for (const x of [14, 33]) { R(g, '#c83a2a', x + 1, 13, 1, 3); ccL(g, (q) => { ddBall(q, x + 1.5 + s, 18, 2.2, 2.2, DDT.cu); }); R(g, '#fff0c0', x + s, 17, 1, 1); } }
}, 1);
// 草料簍：0 蘿蔔、1 青草、2 瓜果
ccDef('XR_BASKET', 0, (g, v) => {
  ccSh(g, 1, 18, 14);
  if (v === 0) ccL(g, (q) => { for (const [x, y] of [[4, 8], [8, 6], [12, 8]]) { ddBall(q, x, y, 2.4, 3, DDT.og); R(q, '#6fae4a', x - 1, y - 5, 1, 3); R(q, '#8ccc5a', x + 1, y - 5, 1, 3); } });
  else if (v === 1) ccL(g, (q) => { const T = ramp('#7cb44e'); ddBall(q, 8, 8, 6, 4.4, T); for (let i = 0; i < 7; i++) R(q, T[i % 2 ? 4 : 1], 3 + i * 1.7 | 0, 3 + (i * 5) % 3, 1, 4); });
  else ccL(g, (q) => { ddBall(q, 5.5, 8, 3.6, 3.2, ramp('#4e9a4e')); ddBall(q, 11, 7.6, 3, 3, DDT.yl); });
  ccL(g, (q) => { ddWeave(q, 1, 10, 14, 9, DDT.st, 1); R(q, DDT.st[4], 1, 10, 14, 1); });
}, 1);
{ const B0 = buildObjSprites; buildObjSprites = function () {
  B0.apply(this, arguments);
  for (const [n, w, h, nv, fr] of [['XR_STB_B', 48, 48, 1, 4], ['XR_STB_D', 48, 44, 1, 4], ['XR_STB_N', 48, 56, 1, 4], ['XR_BASKET', 16, 22, 3, 1]]) { defObj(O[n], w, h, nv, fr, CCD[n]); if (w > 16) { OBJSPR[O[n]].ox = 0; OBJSPR[O[n]].oy = 16 - h; } }
}; }

/* ---------- 馬具：16×16 物品圖示 ---------- */
{ const I = {
    // 鞍：紅鞍墊、翹起的鞍頭、鐵鐙
    xr_an: (p) => p.e(8, 9, 6.6, 4.4, '#c8483a').o().d('#f4c44c', '3,12x10').f().e(8, 6.4, 5.4, 3, '#a8683c').e(12.4, 4.4, 1.8, 2.4, '#a8683c').o().E(6.6, 5.6, 2, .8, '#e0a468').d('S1', '7,10y2 6,12 9,12 6,13x4').d('S3', '6,12'),
    // 蹄鐵：一個大 U，四顆釘
    xr_ti: (p) => p.e(8, 8, 6.4, 6.6, '#9aa6bc').x(8, 9, 3, 4).x(8, 13.6, 2.4, 3).o().d('#4a4e62', '3,7 3,10 12,7 12,10 6,3 9,3').d('#ffffff', '4,4 5,3'),
    // 鞍袋：左右兩只、中間一條帶
    xr_dai: (p) => p.b(3, 3, 10, 3, '#8a4e30').o().b(1, 6, 6, 8, '#c8854a').o().b(9, 6, 6, 8, '#c8854a').o().d('#8a4e30', '2,8x4 10,8x4').d('#f4c44c', '3,9x2 11,9x2 3,10x2 11,10x2').d('#ecb878', '2,7x3 10,7x3')
  };
  for (const id in I) { let c = null; ICON_FIX[id] = EA_FIX[id] = () => c || (c = I[id](new eaPen()).cv()); } }

/* ---------- 名冊上的小圖 12×12：腳力（帶風的靴）、耐力（一口氣）、膽子（盾）、親近（心） ---------- */
const XR_ICP = { K: OUT, r: '#e8505a', R: '#ff9aa0', d: '#4a4a5c', D: '#33334a', y: '#f4c44c', Y: '#fff0b0', b: '#5aa8e8', B: '#c0e4ff', n: '#a8683c', N: '#d89a5c', g: '#5ab46a', G: '#b0e89a', w: '#dfe8f0' };
const XR_ICON = {
  foot: ['............', '....KKKKK...', 'ww..KNNnK...', '....KNnnK...', '.wwwKNnnK...', '....KNnnKK..', 'www.KNnnnnK.', '....KYYyyyK.', '.ww.KddddDDK', '...KdddddDDK', '...KKKKKKKKK', '............'],
  lung: ['............', '....KKKK....', '..KKBBBBKK..', '.KBBBBbbbbK.', '.KBBbbbbbbK.', 'KBBbbKKKbbbK', 'KBbbKBBbKbbK', 'KBbbKbKbKbbK', '.KbbbKbbKbK.', '.KbbbbbbbbK.', '..KKbbbbKK..', '....KKKK....'],
  nerve: ['............', '.KKKKKKKKKK.', '.KGGGGggggK.', '.KGgggggggK.', '.KGggYYgggK.', '.KGgYYYYggK.', '.KgggYYgggK.', '.KgggYYgggK.', '..KggggggK..', '...KggggK...', '....KggK....', '.....KK.....'],
  heart: ['............', '..KKK..KKK..', '.KRRrKKrrrK.', 'KRRrrrrrrrrK', 'KRrrrrrrrrrK', 'KrrrrrrrrrrK', '.KrrrrrrrrK.', '..KrrrrrrK..', '...KrrrrK...', '....KrrK....', '.....KK.....', '............'],
  heart0: ['............', '..KKK..KKK..', '.KdddKKdddK.', 'KddddddddddK', 'KddddddddddK', 'KddddddddddK', '.KddddddddK.', '..KddddddK..', '...KddddK...', '....KddK....', '.....KK.....', '............']
};
const XR_ICU = {};
function xrIcoURL(k) { if (!XR_ICU[k]) { const [c, g] = mkc(12, 12); PX(g, XR_ICON[k], XR_ICP, 0, 0); XR_ICU[k] = c.toDataURL(); } return XR_ICU[k]; }
