'use strict';
/* V2-CB 動態地點與路上的事的畫：破帳、破旗、營火（借 camp.js 的營火圖）、騾車、布幡、獸窩、裂開的洞口、殘石、燒黑的樑柱、瓦礫、地窖口、
 * 野壇（石壇綁紅布條）、翻倒的鏢車、小地城的出口與下樓梯（借 art_dun.js 的樓梯圖）。
 * 畫法照 art.js（俯視、16×16、左上受光、外框 OUT）。色調跟灰窯原：褪色的麻布、焦褐的木頭、灰石、一點暗紅。
 * 物件編號 190–209（V2-CB）。寬兩格的（騾車、獸窩、鏢車）右邊那格放 O.WIDE。 */
Object.assign(O, { DTENT: 190, DFLAG: 191, DFIRE: 192, DCART: 193, DBANNER: 194, DDEN: 195, DHOLE: 196, DSTONE: 197, DBEAM: 198, DRUBBLE: 199,
  DCELLAR: 200, DALTAR: 201, DESCORT: 202, DYUP: 203, DYDN: 204 });
(function () {
  const d = (id, n, b, t) => { ODEF[id] = { n, b: !!b, s: false, l: 0, t: t || '' }; };
  d(O.DTENT, '破帳', 1, '補了又補的麻布帳，裡頭一股汗酸和劣酒的味道。'); d(O.DFLAG, '破旗', 1, '竹竿上綁著一面撕爛的旗，看不出原本是誰家的。');
  d(O.DFIRE, '營火', 1, '一堆沒人顧的營火，柴是從路邊拆來的籬笆。'); d(O.DCART, '騾車', 1, '篷布掀了一半的騾車，車上堆著貨箱。');
  d(O.DBANNER, '布幡', 1, '布幡上寫著「遊方百貨」，邊角都被風扯毛了。'); d(O.DDEN, '獸窩', 1, '草和枯枝胡亂堆起來的窩，裡頭全是獸毛和啃剩的骨頭。');
  d(O.DHOLE, '裂開的洞口', 0); d(O.DSTONE, '殘石', 1, '刻過字的石頭，字已經磨平了。'); d(O.DBEAM, '燒黑的樑柱', 1, '燒得只剩一截的樑柱，一碰就掉炭渣。');
  d(O.DRUBBLE, '瓦礫', 0, '碎瓦和燒焦的木片。'); d(O.DCELLAR, '地窖口', 0); d(O.DALTAR, '野壇', 1);
  d(O.DESCORT, '翻倒的鏢車', 1, '鏢車翻在路邊，車輪還在空轉，鏢旗折成兩截。'); d(O.DYUP, '出口', 0); d(O.DYDN, '下樓梯', 0);
})();

function buildDynSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(20,16,30,.2)', x + 1, y - 1, w - 2, 1); R(g, 'rgba(20,16,30,.24)', x, y, w, 2); R(g, 'rgba(20,16,30,.2)', x + 1, y + 2, w - 2, 1); };
  const CLOTH = ['#5e5240', '#8a7a5a', '#a8966a', '#c2b084'], WOOD = ['#3e2a1a', '#5a3c24', '#7a5434', '#9a6e44'];
  // 破帳：斜的麻布、中間撐一根杆子、門簾半開、有補丁和一道裂口
  defObj(O.DTENT, 20, 20, 2, 1, (g, v) => {
    shadow(g, 1, 17, 18);
    for (let y = 0; y < 15; y++) {
      const w = 1 + y * .6, l = Math.round(10 - w), r = Math.round(10 + w);
      for (let x = l; x <= r; x++) { const lit = x < 10, n = h2(x, y, 190 + v); R(g, n > .9 ? CLOTH[0] : lit ? CLOTH[2 + (n > .55 ? 1 : 0)] : CLOTH[1], x, y + 2, 1, 1); }
      R(g, OUT, l - 1, y + 2, 1, 1); R(g, OUT, r + 1, y + 2, 1, 1);
    }
    R(g, OUT, 1, 17, 19, 1);
    for (let y = 0; y < 7; y++) R(g, '#241c22', 9 - (y >> 1), 10 + y, 2 + y, 1);   // 門洞
    R(g, CLOTH[1], 12, 10, 2, 7); R(g, CLOTH[0], 12, 15, 2, 2);   // 掀起的門簾
    R(g, WOOD[1], 9, 0, 2, 3); R(g, WOOD[3], 9, 0, 1, 2);   // 杆頭
    if (v) { R(g, '#7a6a8a', 4, 11, 3, 3); R(g, '#5a4a6a', 4, 13, 3, 1); } else { R(g, '#8a5a3a', 14, 7, 2, 3); R(g, '#6a442a', 14, 9, 2, 1); }   // 補丁
    R(g, '#3a2e28', v ? 13 : 5, 5, 1, 4); R(g, '#3a2e28', v ? 14 : 6, 8, 1, 2);   // 裂口
  });
  // 破旗：竹竿、撕成條的灰紅旗，風吹兩格
  defObj(O.DFLAG, 16, 26, 1, 2, (g, v, f) => {
    shadow(g, 4, 23, 8);
    R(g, OUT, 5, 1, 3, 24); R(g, '#8a7a4a', 6, 2, 1, 22); R(g, '#b0a068', 6, 2, 1, 8);
    for (let x = 0; x < 8; x++) {
      const y0 = 3 + (f ? (x > 3 ? 1 : 0) : (x % 3 === 2 ? 1 : 0)), h = x > 5 ? 3 : x > 3 ? 4 : 6;
      if (x === 4 && !f) continue;   // 撕開的一條縫
      R(g, OUT, 7 + x, y0 - 1, 1, 1); R(g, x < 3 ? '#9a3e30' : '#7e3228', 7 + x, y0, 1, h); R(g, '#5a2420', 7 + x, y0 + h, 1, 1);
      if (x < 6 && h2(x, f, 191) > .6) R(g, '#c4a476', 7 + x, y0 + 2, 1, 1);
    }
    R(g, '#3e3028', 4, 22, 5, 2);   // 壓桿的石頭
  });
  // 營火：camp.js 的營火圖（換季會重畫，所以用取值的方式指過去）；光在 dyn.js 加進 LIGHTS
  Object.defineProperty(OBJSPR, O.DFIRE, { configurable: true, get: () => OBJSPR[O.CAMPFIRE] });
  // 騾車：兩格寬，篷車＋貨箱，車轅朝左
  const cartBody = (g, ox, tilt) => {
    shadow(g, ox + 2, 17, 28);
    R(g, OUT, ox + 4, 8, 24, 8); R(g, WOOD[2], ox + 5, 9, 22, 6); R(g, WOOD[3], ox + 5, 9, 22, 1); R(g, WOOD[1], ox + 5, 13, 22, 2);
    for (let x = 9; x < 27; x += 6) R(g, WOOD[1], ox + x, 9, 1, 5);
    R(g, OUT, ox, 12, 5, 2); R(g, WOOD[2], ox, 12, 5, 1);   // 車轅
    for (const wx of [8, 22]) { R(g, OUT, ox + wx - 1, 13 + tilt, 6, 6); R(g, '#4a3a2a', ox + wx, 14 + tilt, 4, 4); R(g, '#8a6a44', ox + wx + 1, 15 + tilt, 2, 2); }
  };
  defObj(O.DCART, 32, 20, 2, 1, (g, v) => {
    cartBody(g, 0, 0);
    if (!v) {   // 篷布拱頂
      for (let x = 6; x < 27; x++) { const y0 = 1 + Math.round(Math.abs(x - 16) * .2); R(g, OUT, x, y0 - 1, 1, 1); R(g, x < 14 ? '#d4c49a' : '#b0a07a', x, y0, 1, 8 - y0); }
      R(g, OUT, 5, 2, 1, 7); R(g, OUT, 27, 2, 1, 7); for (let x = 10; x < 26; x += 5) R(g, '#8a7a5a', x, 2, 1, 6);
    } else {   // 貨箱疊在車上
      for (const [x, y, w, h, c] of [[7, 3, 7, 6, '#9a7044'], [15, 1, 8, 8, '#8a6038'], [23, 4, 4, 5, '#a07848']]) { R(g, OUT, x - 1, y - 1, w + 2, h + 1); R(g, c, x, y, w, h); R(g, shade(c, 1.25), x, y, w, 1); R(g, shade(c, .7), x + w - 1, y, 1, h); R(g, shade(c, .8), x, y + (h >> 1), w, 1); }
    }
  });
  OBJSPR[O.DCART].ox = 0;
  // 布幡：竹竿挑著直幅布，上頭三個墨點代字
  defObj(O.DBANNER, 16, 28, 2, 2, (g, v, f) => {
    shadow(g, 4, 25, 8);
    R(g, OUT, 4, 1, 3, 26); R(g, '#8a7a4a', 5, 2, 1, 24); R(g, OUT, 4, 2, 10, 2); R(g, '#9a8a5a', 5, 2, 8, 1);
    const c = v ? ['#3f5a7a', '#5a7898'] : ['#a8443a', '#c45a48'];
    for (let y = 4; y < 19; y++) { const sway = f && y > 12 ? 1 : 0; R(g, OUT, 6 + sway, y, 1, 1); R(g, OUT, 13 + sway, y, 1, 1); R(g, c[0], 7 + sway, y, 6, 1); R(g, c[1], 7 + sway, y, 2, 1); }
    for (let x = 7; x < 13; x += 2) R(g, c[0], x + (f ? 1 : 0), 19, 1, 2);   // 流蘇
    for (const y of [6, 10, 14]) R(g, '#efe6cf', 9 + (f && y > 12 ? 1 : 0), y, 2, 2);
    R(g, '#3e3028', 3, 24, 5, 2);
  });
  // 獸窩：兩格寬，壓扁的草窩、中間一個黑洞，邊上骨頭和毛
  defObj(O.DDEN, 32, 18, 2, 1, (g, v) => {
    shadow(g, 1, 15, 30);
    const grass = v ? ['#5a5034', '#7a6a42', '#948250'] : ['#4a4a30', '#6a6a3e', '#86844e'];
    for (let y = 0; y < 13; y++) for (let x = 0; x < 32; x++) {
      const dx = (x - 15.5) / 15, dy = (y - 7.5) / 6.5, dd = dx * dx + dy * dy + (h2(x >> 1, y, 195) - .5) * .25; if (dd > 1) continue;
      const hole = ((x - 15) / 7) ** 2 + ((y - 8) / 3.5) ** 2 < 1;
      R(g, hole ? (y < 7 ? '#1c1614' : '#2a201c') : dd > .8 ? OUT : (x + y * 2) % 5 === 0 ? grass[2] : y < 6 ? grass[1] : grass[0], x, y + 2, 1, 1);
    }
    for (const [x, y] of [[4, 10], [25, 6], [27, 11]]) { R(g, OUT, x - 1, y, 5, 3); R(g, '#e0d6bc', x, y + 1, 3, 1); R(g, '#e0d6bc', x - 1 + 0, y, 1, 1); R(g, '#e0d6bc', x + 3, y + 2, 1, 1); }   // 骨頭
    R(g, v ? '#7a5a44' : '#8e8c9a', 10, 5, 3, 1); R(g, v ? '#7a5a44' : '#8e8c9a', 20, 4, 2, 1);   // 毛
    R(g, '#b8402e', 15, 9, 1, 1); R(g, '#b8402e', 17, 9, 1, 1);   // 洞裡的兩點眼光
  });
  OBJSPR[O.DDEN].ox = 0;
  // 裂開的洞口：地面塌下一個黑口（比一格大，蓋過四周的草），邊緣翻起的土石、往外裂的縫
  defObj(O.DHOLE, 26, 22, 1, 1, (g) => {
    for (let y = 0; y < 22; y++) for (let x = 0; x < 26; x++) {
      const dx = (x - 12.5) / 12, dy = (y - 11) / 9, dd = dx * dx + dy * dy + (h2(x >> 1, y >> 1, 196) - .5) * .35; if (dd > 1) continue;
      R(g, dd > .78 ? (h2(x, y, 296) > .5 ? '#7a6448' : '#6b5638') : dd > .55 ? (y < 11 ? '#4a3a2c' : '#5a4834') : dd > .4 ? (y < 11 ? '#1e1618' : '#2e2420') : '#0a0708', x, y, 1, 1);
    }
    for (const [x0, y0, ddx, ddy, n] of [[2, 8, -1, -1, 3], [23, 6, 1, -1, 3], [21, 18, 1, 1, 2], [4, 17, -1, 1, 3]]) for (let i = 0; i < n; i++) R(g, '#241c1a', x0 + ddx * i, y0 + ddy * (i >> 1), 1, 1);   // 往外裂的縫
    for (const [x, y] of [[4, 5], [18, 3], [20, 15], [5, 15], [11, 2]]) { R(g, OUT, x, y + 2, 4, 1); R(g, '#8d8a94', x, y, 4, 2); R(g, '#b2b0ba', x, y, 2, 1); R(g, '#5f5c69', x + 3, y + 1, 1, 1); }
    R(g, '#5a4a38', 10, 12, 5, 1); R(g, '#4a3a2c', 11, 14, 4, 1); R(g, '#3a2e24', 12, 16, 3, 1);   // 往下的土階
  });
  OBJSPR[O.DHOLE].oy = -3;
  // 殘石：歪著的刻字石，兩種
  defObj(O.DSTONE, 16, 18, 2, 1, (g, v) => {
    shadow(g, 2, 15, 12);
    const h = v ? 10 : 13, top = 15 - h;
    R(g, OUT, 4, top, 9, h + 1); R(g, '#7c7985', 5, top + 1, 7, h - 1); R(g, '#a5a4b0', 5, top + 1, 3, h - 1); R(g, '#5f5c69', 11, top + 1, 1, h - 1);
    if (v) { R(g, OUT, 9, top, 4, 3); R(g, '#5f5c69', 10, top + 1, 2, 1); } else { R(g, '#5f5c69', 6, top + 3, 4, 1); R(g, '#5f5c69', 6, top + 6, 3, 1); R(g, '#5f5c69', 7, top + 9, 2, 1); }
    R(g, '#4e6a3a', 4, 14, 3, 1); R(g, '#5e7a44', 11, 14, 2, 1);   // 根上的苔
  });
  // 燒黑的樑柱：斜插在地上的焦木，頂端炭化裂開
  defObj(O.DBEAM, 16, 22, 2, 1, (g, v) => {
    shadow(g, 2, 19, 12);
    const lean = v ? -1 : 1;
    for (let y = 2; y < 20; y++) { const x = 6 + Math.round((20 - y) * .18 * lean); R(g, OUT, x - 1, y, 5, 1); R(g, y < 7 ? '#1a1416' : '#2e2420', x, y, 3, 1); R(g, y < 7 ? '#3a2e2a' : '#4a3a30', x, y, 1, 1); if (y % 4 === 1) R(g, '#140e10', x, y, 3, 1); }
    R(g, '#e8672e', 7 + lean, 5, 1, 1); R(g, '#8a2a1a', 8 + lean, 8, 1, 1);   // 還有一點火星
    R(g, '#2a2224', v ? 9 : 2, 17, 5, 2); R(g, '#3a2e2a', v ? 9 : 2, 17, 5, 1);   // 倒在腳邊的一截
  });
  // 瓦礫：燒黑的地（整格，相鄰幾格連成一片焦土）上散著碎瓦、焦木片、灰（走得過）
  const scorch = (g, v) => {
    R(g, 'rgba(38,28,26,.62)', 0, 0, 16, 16);   // 燒過的屋基：相鄰幾格接成一整片
    for (let i = 0; i < 7; i++) R(g, i % 2 ? 'rgba(120,112,112,.45)' : 'rgba(20,14,14,.5)', (h2(i, v, 498) * 14) | 0, (h2(i, v, 499) * 15) | 0, 2 + (i % 2), 1);
  };
  defObj(O.DRUBBLE, 16, 16, 3, 1, (g, v) => {
    scorch(g, v);
    for (let i = 0; i < 6; i++) {
      const x = 1 + (h2(i, v, 199) * 12 | 0), y = 3 + (h2(i, v, 299) * 10 | 0), w = 2 + (h2(i, v, 399) * 3 | 0), c = i % 3 === 0 ? '#2a2224' : i % 3 === 1 ? '#8a4a3a' : '#8d8a94';
      R(g, OUT, x, y + 1, w, 1); R(g, c, x, y, w, 1); R(g, shade(c, 1.3), x, y, 1, 1);
    }
    if (v === 2) { R(g, OUT, 3, 6, 9, 4); R(g, '#6a5a50', 4, 6, 7, 3); R(g, '#857468', 4, 6, 7, 1); R(g, '#4a3e38', 7, 7, 1, 2); }   // 半截矮牆
  });
  // 地窖口：焦土上一塊掀開的木板蓋，底下黑的
  defObj(O.DCELLAR, 16, 16, 1, 1, (g) => {
    scorch(g, 3);
    R(g, OUT, 3, 5, 10, 9); R(g, '#0d0a0c', 4, 6, 8, 7); R(g, '#2a2026', 4, 6, 8, 1);
    for (let i = 0; i < 3; i++) R(g, '#3e3028', 5, 8 + i * 2, 6, 1);   // 梯子
    R(g, OUT, 2, 1, 12, 5); R(g, WOOD[1], 3, 2, 10, 3); R(g, WOOD[2], 3, 2, 10, 1); R(g, '#1a1416', 3, 4, 4, 1);   // 掀開靠在後面的蓋板（燒了一角）
  });
  // 野壇：三層疊石的壇（比一格大），頂上香爐插著香，壇面鋪紅布、四角垂紅布條，風吹兩格；兩邊插竹竿掛紅布條
  defObj(O.DALTAR, 28, 30, 1, 2, (g, v, f) => {
    shadow(g, 3, 27, 22);
    const stone = (x, y, w, h) => { R(g, OUT, x - 1, y - 1, w + 2, h + 2); R(g, '#7c7985', x, y, w, h); R(g, '#a5a4b0', x, y, w, 1); R(g, '#5f5c69', x, y + h - 1, w, 1); for (let i = x + 3; i < x + w - 1; i += 5) R(g, '#6c6975', i, y + 1, 1, h - 2); };
    stone(4, 20, 20, 7); stone(6, 14, 16, 6); stone(9, 9, 10, 5);
    R(g, '#b02e26', 8, 14, 12, 2); R(g, '#d0463a', 8, 14, 12, 1);   // 壇面的紅布
    for (const [x, y, l] of [[8, 16, 4], [19, 16, 4], [5, 20, 3], [22, 20, 3]]) for (let i = 0; i < l; i++) R(g, i % 2 ? '#c4392e' : '#a82a24', x + (f && i > 1 ? (x < 14 ? -1 : 1) : 0), y + i, 1, 1);
    R(g, OUT, 11, 5, 6, 5); R(g, '#6a5a3a', 12, 6, 4, 3); R(g, '#9a8a5a', 12, 6, 2, 1);   // 香爐
    for (const x of [12, 14, 15]) { R(g, '#c8a060', x, 1, 1, 5); R(g, '#ff9a3a', x, 1, 1, 1); }
    R(g, 'rgba(220,220,230,.55)', 13 + f, 0, 1, 1);
    for (const x of [1, 26]) { R(g, OUT, x - 1, 4, 3, 23); R(g, '#8a7a4a', x, 5, 1, 21); for (let i = 0; i < 6; i++) R(g, i % 2 ? '#c4392e' : '#a82a24', x + (x < 14 ? 1 : -1) * (1 + (f && i > 2 ? 1 : 0)), 5 + i, 1, 1); }
  });
  // 翻倒的鏢車：兩格寬。車身側翻、車板朝外，一個輪子翹在半空（兩格轉動），另一個脫了軸倒在地上；
  // 鏢箱摔開、箱蓋翻在後面，銀錠、銅錢、一匹紅綢散了一地；鏢旗連桿折斷
  defObj(O.DESCORT, 32, 22, 1, 2, (g, v, f) => {
    shadow(g, 1, 19, 30);
    const disc = (cx, cy, rx, ry, fn) => { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) { const d = Math.hypot((x + .5 - cx) / rx, (y + .5 - cy) / ry); if (d <= 1) fn(x, y, d); } };
    // 翹起來的輪子：在車身後面，輪框、六根輻條、輪轂；兩格錯開半格像在空轉
    disc(9.5, 5.5, 5.5, 5.5, (x, y, d) => {
      const a = Math.atan2(y + .5 - 5.5, x + .5 - 9.5) + (f ? Math.PI / 6 : 0), spoke = Math.abs(Math.sin(a * 3)) < .28;
      if (d > .86) R(g, OUT, x, y, 1, 1); else if (d > .66) R(g, x + y < 13 ? WOOD[3] : WOOD[2], x, y, 1, 1); else if (d < .26) R(g, '#8a8a92', x, y, 1, 1); else if (spoke) R(g, WOOD[2], x, y, 1, 1); else if (d > .58) R(g, OUT, x, y, 1, 1);
    });
    R(g, '#c8c8d0', 9, 5, 1, 1);   // 輪轂的鐵帽
    // 側翻的車身：車板朝外（直條木板、兩道橫檔），上緣是車欄的邊，右端斷了一塊
    R(g, OUT, 1, 9, 20, 8); R(g, WOOD[1], 2, 10, 18, 6);
    for (let x = 2; x < 20; x += 3) R(g, WOOD[2], x, 10, 2, 6);
    R(g, WOOD[3], 2, 10, 18, 1); R(g, WOOD[0], 2, 15, 18, 1);
    for (const x of [6, 15]) { R(g, '#6a6a72', x, 10, 1, 6); R(g, '#9a9aa2', x, 10, 1, 1); }   // 鐵箍的橫檔
    R(g, OUT, 18, 12, 3, 4); R(g, '#4a6a2a', 19, 13, 2, 3); R(g, WOOD[2], 21, 14, 2, 1);   // 斷口
    R(g, OUT, 9, 15, 3, 2); R(g, '#3a3a42', 10, 15, 1, 2);   // 車軸
    // 摔開的鏢箱：箱身、鐵角，箱蓋翻在後面露出裡面的銀錠
    R(g, OUT, 23, 7, 7, 5); R(g, WOOD[1], 24, 8, 5, 3); R(g, WOOD[0], 26, 8, 1, 3); R(g, '#9a9aa2', 24, 10, 5, 1);   // 往後翻開的箱蓋（看到的是蓋子裡面）
    R(g, OUT, 21, 11, 11, 7); R(g, '#2a1c14', 22, 12, 9, 2); R(g, WOOD[2], 22, 14, 9, 3); R(g, WOOD[3], 22, 14, 9, 1);
    for (const x of [22, 30]) R(g, '#9a9aa2', x, 14, 1, 3); R(g, '#d8b04a', 26, 15, 1, 1);   // 鐵角、鎖扣
    for (const x of [23, 26]) { R(g, '#c8ccd4', x, 12, 2, 1); R(g, '#f0f2f6', x, 12, 1, 1); }   // 箱裡剩的銀錠
    // 散在地上的貨：一匹紅綢拖開、銀錠、銅錢
    R(g, OUT, 11, 17, 9, 3); R(g, '#a82e30', 12, 18, 7, 1); R(g, '#d0504a', 12, 17, 7, 1); R(g, OUT, 19, 16, 3, 4); R(g, '#c43a36', 20, 17, 1, 2);
    for (const [x, y] of [[24, 19], [29, 18], [15, 20]]) { R(g, OUT, x - 1, y - 1, 4, 3); R(g, '#c8ccd4', x, y, 2, 1); R(g, f && x === 24 ? '#ffffff' : '#eef0f4', x, y - 1 + 1, 1, 1); }
    for (const [x, y] of [[21, 20], [27, 20], [10, 20], [31, 15], [0, 14]]) R(g, '#d8a83a', x, y, 1, 1);
    // 折斷的鏢旗：桿子斜躺在車後，紅旗角落著地
    for (let i = 0; i < 9; i++) R(g, '#8a7a4a', 16 + i, 2 + (i >> 2), 1, 1);
    R(g, '#5a4a2a', 25, 4, 2, 1);   // 折斷的桿頭
    PX(g, ['ooooo.', 'oRRRRo', 'orYrro', 'orrro.', 'oro...', 'o.....'], { o: OUT, R: '#e0584a', r: '#c4392e', Y: '#f2c94d' }, 26, 0);
    // 脫了軸倒在地上的輪子（扁的橢圓，缺一段輪框）
    disc(5, 19, 4.6, 2.2, (x, y, d) => { if (x > 6 && y < 19) return; if (d > .7) R(g, y < 19 ? WOOD[3] : WOOD[1], x, y, 1, 1); else if (d > .5 || x === 5 || y === 19) R(g, d < .3 ? '#8a8a92' : WOOD[0], x, y, 1, 1); });
  });
  OBJSPR[O.DESCORT].ox = 0;
  // 小地城的出口、下樓梯：借古窯的樓梯圖
  Object.defineProperty(OBJSPR, O.DYUP, { configurable: true, get: () => OBJSPR[O.DSTAIR_OUT] });
  Object.defineProperty(OBJSPR, O.DYDN, { configurable: true, get: () => OBJSPR[O.DSTAIR_DN] });
}
buildDynSprites();
