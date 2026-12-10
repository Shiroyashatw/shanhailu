'use strict';
/* V2-RE 黑水渡的畫：地（沿用腐骨沼的深水、淺水、泥、棧道，整張改成黑綠的水、濕成深褐的木板、灰黑的泥灘）、
 * 物件（拴船樁、舢舨、渡船、船桅、魚攤、藥攤、異國貨攤、鬼市的船艙與暗燈籠、油燈、擱淺的舊船、總壇大門、潮牌、黑水蚌、水賊的小船、兩家的旗、貨堆、水裡的木樁）、
 * 四種敵人（陵魚、水賊、蟹群、船蛭）、八樣物品圖示、撐舢舨時船身蓋住下半身、三個異國人的記號（羽、凸胸、胸口的洞）、
 * 畫面特效（水面的波紋與霧、夜裡燈的倒影、鬼市的綠光、水下巴蛇的大影子）。
 * 畫法照 art.js（俯視、16×16、左上受光、不畫屋頂）。物件編號 2500–2529（這一批沒有分配表，挑了遠離別人的一段）。 */
Object.assign(O, { HS2_POST: 2500, HS2_SAMPAN: 2501, HS2_FERRY: 2502, HS2_MAST: 2503, HS2_FSTALL: 2504, HS2_HSTALL: 2505, HS2_YSTALL: 2506, HS2_HULK: 2507,
  HS2_GLAMP: 2508, HS2_LAMP: 2509, HS2_WRECK: 2510, HS2_GATE: 2511, HS2_TIDE: 2512, GN_HS2_CLAM: 2513, HS2_SKIFF: 2514, HS2_FLAG: 2515, HS2_CARGO: 2516, HS2_PILE: 2517 });
(function () {
  const d = (id, n, b, l, t, mini) => { ODEF[id] = { n, b: !!b, s: false, l: l || 0, t: t || '' }; if (mini) ODEF[id].mini = mini; };
  d(O.HS2_POST, '拴船樁', 0, 0, '一根黑木樁釘在棧橋邊上，樁頭被纜繩磨出一圈深溝。舢舨靠這裡就能上岸。', '#8a6a44');
  d(O.HS2_SAMPAN, '舢舨', 1, 0, '', '#a8844e');
  d(O.HS2_FERRY, '渡船', 1, 0, '', '#a8844e');
  d(O.HS2_MAST, '泊著的大船', 1, 0, '船身擠著船身，桅杆一根挨一根，帆都捲著。甲板上有人在睡午覺。', '#5a4632');
  d(O.HS2_FSTALL, '魚攤', 1, 0, '', '#8aa0a0');
  d(O.HS2_HSTALL, '藥攤', 1, 0, '', '#7a8a50');
  d(O.HS2_YSTALL, '異國貨攤', 1, 0, '', '#b8a0c8');
  d(O.HS2_HULK, '鬼市的船艙', 1, 0, '', '#3a4a3a');
  d(O.HS2_GLAMP, '沒點的燈籠', 1, 0, '燈籠是綠紙糊的，裡頭的燭芯只剩一點火星。鬼市的規矩：燈不點亮。', '#4a6a4a');
  d(O.HS2_LAMP, '油燈', 1, 3, '竹竿上掛一盞油燈，燈罩燻得發黃。', '#e8c060');
  d(O.HS2_WRECK, '擱淺的舊船', 1, 0, '', '#6a5a48');
  d(O.HS2_GATE, '沒有招牌的大門', 1, 0, '', '#2a1c18');
  d(O.HS2_TIDE, '潮牌', 1, 0, '', '#d8d0b8');
  d(O.GN_HS2_CLAM, '黑水蚌', 1);
  d(O.HS2_SKIFF, '水賊的小船', 1, 0, '一條拖上泥灘的小船，船底還濕著。槳藏在船底下。', '#4a3a2a');
  d(O.HS2_FLAG, '泊位旗', 1, 0, '');
  d(O.HS2_CARGO, '貨堆', 1, 0, '', '#a88a5a');
  d(O.HS2_PILE, '水裡的木樁', 1, 0, '舊棧橋拆剩的木樁，頂上停著一隻黑鳥。', '#3a3024');
})();

/* ---------- 地：先照腐骨沼畫，再整張改成黑水的顏色 ---------- */
function heishuiGround(g) {
  swampGround(g);
  const W = MW * 16, img = g.getImageData(0, 0, W, MH * 16), dd = img.data;
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) {
    const t = GR[K(tx, ty)], wet = wetGround(t), board = t === G.BOARD, mud = t === G.MUD;
    if (!wet && !board && !mud) continue;
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
      const px = tx * 16 + i, py = ty * 16 + j, o = (py * W + px) * 4;
      let r = dd[o], gg = dd[o + 1], b = dd[o + 2];
      if (wet) {   // 黑水：墨黑帶一點青綠，一道道橫的暗紋；淺水看得到底下的泥
        const L = (r + gg + b) / 3, streak = vnoise(px / 26, py / 3, 2501) > .72 ? 1 : 0;
        r = 6 + L * .25 + streak * 6; gg = 16 + L * .48 + streak * 12; b = 16 + L * .42 + streak * 12;
        if (t === G.SHALLOW) { r += 12; gg += 10; b += 4; }
      } else if (board) {   // 濕木板：深褐，偏黑
        r *= .72; gg *= .64; b *= .6;
      } else {   // 泥灘：灰黑，偶爾一點碎貝殼
        const L = (r + gg + b) / 3; r = 30 + L * .45; gg = 30 + L * .42; b = 28 + L * .38;
        if (h2(px, py, 2502) > .993) { r = 190; gg = 188; b = 176; }
      }
      dd[o] = r; dd[o + 1] = gg; dd[o + 2] = b;
    }
  }
  g.putImageData(img, 0, 0);
}

/* ---------- 物件 ---------- */
function buildHeishuiSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(8,14,12,.24)', x + 1, y, w - 2, 1); R(g, 'rgba(8,14,12,.3)', x, y + 1, w, 1); };
  const wood = ['#2e2218', '#4a3624', '#634a32', '#7e6042'], hull = ['#2a1e16', '#46321f', '#5e462c', '#7a5c3a'];
  const wake = (g, x, y, w) => { R(g, 'rgba(150,190,170,.25)', x, y, w, 1); R(g, 'rgba(150,190,170,.12)', x + 2, y + 1, w - 4, 1); };
  // 拴船樁：棧橋邊一根矮樁，繞著纜繩
  defObj(O.HS2_POST, 16, 16, 1, 1, (g) => {
    R(g, OUT, 6, 4, 5, 10); R(g, wood[1], 7, 5, 3, 8); R(g, wood[3], 7, 5, 1, 8); R(g, '#8a7a5a', 7, 4, 3, 1);
    R(g, '#a89a6a', 6, 8, 5, 1); R(g, '#8a7c54', 6, 10, 5, 1); R(g, '#8a7c54', 11, 11, 2, 1); R(g, '#8a7c54', 13, 12, 1, 3);
  });
  // 舢舨：一條窄長的小船（寬兩格），v0 空的、v1 船裡放著一根竹篙（自己的）
  const skiff = (g, w, h, pole, c) => {
    const cx = w / 2;
    for (let x = 2; x < w - 2; x++) { const e = Math.min(x - 2, w - 3 - x), hh = Math.min(5, 1 + e * .6) | 0, top = h / 2 - hh, bot = h / 2 + hh;
      R(g, OUT, x, top - 1, 1, bot - top + 2); R(g, c[2], x, top, 1, bot - top); R(g, c[3], x, top, 1, 1); R(g, c[0], x, bot - 1, 1, 1);
      if (e > 2) R(g, c[1], x, top + 2, 1, bot - top - 4); }
    for (const x of [Math.round(cx - 5), Math.round(cx + 4)]) R(g, c[0], x, h / 2 - 3, 1, 6);   // 坐板
    if (pole) { for (let i = 0; i < w - 6; i++) R(g, i % 2 ? '#b89a5a' : '#c8aa66', 3 + i, h / 2 - 1 - Math.round(i * .08), 1, 1); }
    wake(g, 1, h / 2 + 6, w - 2);
  };
  defObj(O.HS2_SAMPAN, 32, 16, 2, 1, (g, v) => skiff(g, 32, 16, v, hull));
  OBJSPR[O.HS2_SAMPAN].ox = 0;
  // 渡船（寬三格）：平底大船，船中一個蓆篷，船尾一支長櫓；v1 繩子捆著、船工不開（還沒通的水路）
  defObj(O.HS2_FERRY, 48, 28, 2, 1, (g, v) => {
    for (let x = 2; x < 46; x++) { const e = Math.min(x - 2, 45 - x), hh = Math.min(7, 2 + e * .5) | 0, top = 16 - hh, bot = 16 + hh;
      R(g, OUT, x, top - 1, 1, bot - top + 2); R(g, hull[2], x, top, 1, bot - top); R(g, hull[3], x, top, 1, 1); R(g, hull[0], x, bot - 1, 1, 1); if (e > 3) R(g, hull[1], x, top + 2, 1, bot - top - 4); }
    for (let x = 8; x < 40; x += 6) R(g, hull[0], x, 11, 1, 10);   // 船板的縫
    R(g, OUT, 16, 4, 16, 13); for (let y = 5; y < 16; y++) for (let x = 17; x < 31; x++) R(g, (x + y) % 3 ? '#8a7a4a' : '#6a5c36', x, y, 1, 1);   // 蓆篷
    R(g, '#a8965e', 17, 5, 14, 1); R(g, '#4a3e24', 17, 15, 14, 1);
    for (let i = 0; i < 14; i++) R(g, '#c8aa66', 44 - i, 6 + Math.round(i * .5), 1, 1);   // 櫓
    if (v) { R(g, '#d8c890', 4, 14, 8, 1); R(g, '#d8c890', 6, 12, 1, 6); R(g, 'rgba(10,10,10,.25)', 2, 10, 44, 12); }   // 捆著，船身暗一點
    wake(g, 2, 25, 44);
  });
  OBJSPR[O.HS2_FERRY].ox = 0;
  // 泊著的大船：船頭一角＋一根高桅，桅上捲著帆；兩種
  defObj(O.HS2_MAST, 32, 64, 2, 1, (g, v) => {
    const y0 = 44;
    for (let x = 1; x < 31; x++) { const top = y0 + Math.abs(x - 16) * .25 | 0; R(g, OUT, x, top - 1, 1, 64 - top); R(g, hull[2], x, top, 1, 62 - top); R(g, hull[3], x, top, 1, 1); R(g, hull[1], x, top + 3, 1, 1); }
    for (let x = 4; x < 28; x += 5) R(g, hull[0], x, y0 + 6, 1, 12);
    const mx = v ? 12 : 18; R(g, OUT, mx - 1, 0, 4, y0 + 4); R(g, wood[2], mx, 1, 2, y0 + 2); R(g, wood[3], mx, 1, 1, y0 + 2);
    for (let i = 0; i < 3; i++) { const y = 8 + i * 9; R(g, OUT, mx - 9, y, 20, 4); R(g, v ? '#8a7e66' : '#a89a7a', mx - 8, y + 1, 18, 2); R(g, '#c8bca0', mx - 8, y + 1, 18, 1); }   // 捲起來的帆
    for (let y = 2; y < y0; y += 2) R(g, 'rgba(180,170,140,.35)', mx + 3 + (y >> 3), y, 1, 1);   // 繩
    R(g, v ? '#2a2a30' : '#7fb6f0', mx + 2, 2, 6, 3);   // 桅頂的小旗
  });
  // 魚攤（寬兩格）：木盆裡黑亮的魚，一盆蚌，秤；棚是灰藍的油布
  defObj(O.HS2_FSTALL, 32, 30, 1, 1, (g) => {
    shadow(g, 1, 28, 30);
    for (const x of [2, 28]) { R(g, OUT, x, 4, 3, 24); R(g, wood[1], x + 1, 5, 1, 22); }
    R(g, OUT, 0, 2, 32, 4); R(g, '#4a5a64', 1, 3, 30, 2); R(g, '#6a7a84', 1, 3, 30, 1);
    R(g, OUT, 1, 16, 30, 8); R(g, wood[2], 2, 17, 28, 5); R(g, wood[3], 2, 17, 28, 1);
    for (const [x, c] of [[4, '#1e2a2a'], [13, '#2a3430']]) { R(g, OUT, x, 12, 9, 6); R(g, '#3a3028', x + 1, 13, 7, 4); for (let i = 0; i < 3; i++) { R(g, c, x + 1 + i * 2, 13 + (i % 2), 4, 2); R(g, '#8ab0a8', x + 2 + i * 2, 13 + (i % 2), 1, 1); } }
    R(g, OUT, 23, 13, 6, 4); for (let i = 0; i < 3; i++) R(g, '#2a2a34', 24 + i * 2 - (i > 1 ? 1 : 0), 14, 2, 2);   // 一盆黑蚌
    R(g, '#c8a060', 26, 7, 1, 6); R(g, OUT, 24, 12, 5, 1);   // 秤
  });
  OBJSPR[O.HS2_FSTALL].ox = 0;
  // 藥攤（寬兩格）：一張矮桌鋪著布，一排小瓷瓶、曬乾的海藻
  defObj(O.HS2_HSTALL, 32, 24, 1, 1, (g) => {
    shadow(g, 1, 22, 30);
    R(g, OUT, 1, 10, 30, 10); R(g, '#5a6a4a', 2, 11, 28, 7); R(g, '#7a8a5a', 2, 11, 28, 1);
    for (let i = 0; i < 6; i++) { const x = 4 + i * 4; R(g, OUT, x, 6, 3, 6); R(g, i % 2 ? '#d8d0c0' : '#6a8aa0', x + 1, 7, 1, 4); R(g, '#2a2420', x + 1, 5, 1, 1); }
    for (let i = 0; i < 5; i++) R(g, '#2a4a30', 6 + i * 5, 14, 3, 2);
    R(g, OUT, 2, 19, 2, 4); R(g, OUT, 28, 19, 2, 4);
  });
  OBJSPR[O.HS2_HSTALL].ox = 0;
  // 異國貨攤（寬兩格）：v0 羽民（掛著一排白羽）、v1 結胸國（一罐罐藥膏）、v2 貫胸國（一捆長竿）
  defObj(O.HS2_YSTALL, 32, 30, 3, 1, (g, v) => {
    shadow(g, 1, 28, 30);
    const cl = ['#d8d4e8', '#c8a878', '#8a6a9a'][v];
    R(g, OUT, 1, 16, 30, 9); R(g, cl, 2, 17, 28, 6); R(g, shade(cl, 1.15), 2, 17, 28, 1); R(g, shade(cl, .7), 2, 22, 28, 1);
    if (v === 0) { R(g, OUT, 2, 2, 28, 2); R(g, wood[2], 3, 2, 26, 1); for (let i = 0; i < 7; i++) { const x = 4 + i * 4; R(g, OUT, x - 1, 4, 3, 10); R(g, '#f4f2fa', x, 4, 1, 9); R(g, '#c8c4dc', x + 1, 6, 1, 6); } }
    else if (v === 1) for (let i = 0; i < 5; i++) { const x = 3 + i * 6; R(g, OUT, x, 9, 5, 8); R(g, '#a85a3a', x + 1, 10, 3, 6); R(g, '#d8c8a0', x + 1, 9, 3, 2); }
    else { for (let i = 0; i < 5; i++) { R(g, OUT, 3, 4 + i * 2, 27, 2); R(g, i % 2 ? '#b89a5a' : '#d0b26a', 4, 4 + i * 2, 25, 1); } R(g, '#6a3a2a', 10, 3, 2, 12); R(g, '#6a3a2a', 22, 3, 2, 12); }
  });
  OBJSPR[O.HS2_YSTALL].ox = 0;
  // 鬼市的船艙（寬兩格）：一條舊船的船艙掀開了頂，艙裡塞滿貨；艙口掛一張黑布
  defObj(O.HS2_HULK, 32, 30, 2, 1, (g, v) => {
    shadow(g, 0, 28, 32);
    for (let x = 0; x < 32; x++) { const top = 8 + (Math.abs(x - 16) > 12 ? Math.abs(x - 16) - 12 : 0); R(g, OUT, x, top, 1, 29 - top); R(g, hull[1], x, top + 1, 1, 26 - top); R(g, hull[2], x, top + 1, 1, 1); }
    R(g, '#141810', 3, 11, 26, 14);
    const goods = v ? [['#6a5a3a', 4, 14, 6, 5], ['#c8c0a8', 11, 16, 4, 4], ['#3a4a5a', 16, 13, 6, 6], ['#8a2a22', 23, 15, 4, 5]] : [['#a88a5a', 4, 13, 7, 6], ['#4a5a3a', 12, 15, 5, 5], ['#d8c890', 18, 14, 3, 6], ['#5a3a5a', 22, 13, 5, 7]];
    for (const [c, x, y, w, h] of goods) { R(g, OUT, x - 1, y - 1, w + 2, h + 2); R(g, c, x, y, w, h); R(g, shade(c, 1.2), x, y, w, 1); }
    R(g, OUT, 2, 6, 28, 3); R(g, '#1a1a1e', 3, 7, 26, 1);   // 掀開的艙頂
  });
  OBJSPR[O.HS2_HULK].ox = 0;
  // 沒點的燈籠：竹竿上一盞綠紙燈籠
  defObj(O.HS2_GLAMP, 16, 36, 1, 1, (g) => {
    R(g, OUT, 7, 2, 3, 33); R(g, wood[2], 8, 3, 1, 31); R(g, OUT, 8, 6, 7, 2);
    R(g, OUT, 10, 8, 6, 9); R(g, '#2e4a34', 11, 9, 4, 7); R(g, '#4a6a4a', 11, 9, 1, 7); R(g, '#7a9a6a', 12, 12, 2, 2); R(g, '#1a1a1a', 11, 8, 4, 1); R(g, '#1a1a1a', 11, 16, 4, 1);
  });
  // 油燈：竹竿上一盞黃燈罩
  defObj(O.HS2_LAMP, 16, 36, 1, 2, (g, v, f) => {
    R(g, OUT, 7, 2, 3, 33); R(g, wood[2], 8, 3, 1, 31); R(g, OUT, 8, 6, 7, 2);
    R(g, OUT, 10, 8, 6, 8); R(g, '#e8c060', 11, 9, 4, 6); R(g, '#fff0b0', 12, 10, 2, 3 + f); R(g, '#a8783a', 11, 14, 4, 1);
  });
  // 擱淺的舊船（寬兩格）：船身斜躺在泥裡，破了個大洞，肋骨露出來；v1 翻過的（艙板掀開）
  defObj(O.HS2_WRECK, 32, 28, 2, 1, (g, v) => {
    R(g, 'rgba(8,10,8,.3)', 1, 24, 30, 3);
    for (let x = 1; x < 31; x++) { const top = 6 + Math.round(Math.abs(x - 14) * .35), bot = 25 - Math.round(Math.max(0, x - 22) * .5); R(g, OUT, x, top - 1, 1, bot - top + 2); R(g, '#4e4234', x, top, 1, bot - top); R(g, '#6a5a46', x, top, 1, 1); R(g, '#3a3028', x, bot - 1, 1, 1); }
    R(g, '#12100c', 9, 11, 12, 9);   // 破洞
    for (let x = 10; x < 21; x += 3) { R(g, '#d8d0b8', x, 10, 1, 11); R(g, '#a89e88', x, 19, 1, 2); }   // 船肋
    for (let i = 0; i < 6; i++) R(g, '#5a7a4a', 2 + (h2(i, 2, 2510) * 26 | 0), 20 + (h2(i, 3, 2510) * 4 | 0), 2, 1);   // 青苔
    if (v) { R(g, '#6a5a46', 22, 4, 7, 2); R(g, OUT, 22, 3, 7, 1); R(g, 'rgba(200,200,180,.5)', 10, 12, 10, 1); }
  });
  OBJSPR[O.HS2_WRECK].ox = 0;
  // 沒有招牌的大門（寬兩格）：黑漆的兩扇門，銅環，門楣上是空的
  defObj(O.HS2_GATE, 32, 36, 1, 1, (g) => {
    R(g, OUT, 0, 0, 32, 36); R(g, '#3a3a40', 1, 1, 30, 8); R(g, '#4a4a52', 1, 1, 30, 2);
    R(g, '#2a1c18', 6, 4, 20, 3);   // 空門楣
    R(g, '#1a1210', 2, 10, 28, 26); R(g, '#241814', 3, 11, 12, 25); R(g, '#241814', 17, 11, 12, 25); R(g, '#3a2a22', 3, 11, 1, 25); R(g, '#3a2a22', 17, 11, 1, 25);
    for (const x of [12, 19]) { R(g, '#c8a050', x, 21, 2, 2); R(g, '#8a6a30', x, 23, 2, 1); }
    for (let y = 14; y < 34; y += 5) for (let x = 5; x < 28; x += 4) if (x < 14 || x > 18) R(g, '#3a2a20', x, y, 1, 1);
  });
  OBJSPR[O.HS2_GATE].ox = 0;
  // 潮牌：木牌上刻著刻度，一根浮標頂著指針
  defObj(O.HS2_TIDE, 16, 30, 1, 1, (g) => {
    shadow(g, 2, 28, 12);
    R(g, OUT, 3, 2, 10, 24); R(g, '#c8bea0', 4, 3, 8, 22); R(g, '#e0d8bc', 4, 3, 8, 1);
    for (let y = 5; y < 24; y += 3) R(g, '#3a3028', 4, y, y % 6 ? 3 : 6, 1);
    R(g, '#b8322a', 9, 10, 3, 1); R(g, OUT, 7, 26, 2, 3);
  });
  // 黑水蚌：泥裡半埋的幾隻黑蚌；採過剩一點碎殼
  defObj(O.GN_HS2_CLAM, 16, 14, 2, 1, (g, v) => {
    if (v) { for (const x of [4, 9]) R(g, '#3a3a40', x, 10, 3, 1); return; }
    for (const [x, y] of [[2, 7], [8, 5], [7, 9]]) { R(g, OUT, x, y, 7, 5); R(g, '#24242c', x + 1, y + 1, 5, 3); R(g, '#4a4a5a', x + 1, y + 1, 5, 1); R(g, '#8a8aa8', x + 2, y + 1, 1, 1); }
  });
  // 水賊的小船：拖上岸的小船，倒扣一半
  defObj(O.HS2_SKIFF, 32, 16, 1, 1, (g) => { skiff(g, 32, 16, 0, ['#1e1a16', '#2e2620', '#3e3228', '#5a4a3a']); R(g, 'rgba(0,0,0,.3)', 4, 5, 24, 6); });
  OBJSPR[O.HS2_SKIFF].ox = 0;
  // 泊位旗：v0 黑水（黑底、一道白水紋）、v1 天星（藍底、一顆金星）；兩格動畫
  defObj(O.HS2_FLAG, 16, 40, 2, 2, (g, v, f) => {
    shadow(g, 3, 38, 6);
    R(g, OUT, 3, 2, 3, 37); R(g, wood[2], 4, 3, 1, 35);
    for (let y = 4; y < 16; y++) { const sw = Math.round(Math.sin(y / 3 + f * 2) * .8); R(g, OUT, 6 + sw, y, 10, 1); R(g, v ? '#3a5a9a' : '#18181c', 6 + sw, y, 9, 1); }
    if (v) { R(g, '#f2d040', 10, 8, 3, 3); R(g, '#f2d040', 11, 7, 1, 5); R(g, '#f2d040', 9, 9, 5, 1); }
    else for (let x = 7; x < 15; x++) R(g, '#e8e8e0', x, 10 + Math.round(Math.sin(x) * 1), 1, 1);
  });
  // 貨堆：麻包、木箱、捆好的竹筒
  defObj(O.HS2_CARGO, 16, 22, 2, 1, (g, v) => {
    shadow(g, 0, 20, 16);
    R(g, OUT, 1, 9, 9, 11); R(g, v ? '#7a8aa8' : '#8a6a44', 2, 10, 7, 9); R(g, v ? '#9aaac8' : '#a8845a', 2, 10, 7, 1); R(g, OUT, 2, 14, 7, 1);
    R(g, OUT, 8, 4, 8, 16); R(g, '#b8a070', 9, 5, 6, 14); R(g, '#d0b888', 9, 5, 6, 1); R(g, '#8a7448', 11, 5, 1, 14);
    if (v) R(g, '#f2d040', 11, 9, 2, 2); else R(g, '#e8e8e0', 10, 10, 4, 1);   // 天星的星、黑水的水紋封條
  });
  // 水裡的木樁：一截黑樁露出水面
  defObj(O.HS2_PILE, 16, 20, 2, 1, (g, v) => {
    R(g, OUT, 6, 4 + v * 3, 5, 14 - v * 3); R(g, '#2e241c', 7, 5 + v * 3, 3, 12 - v * 3); R(g, '#4a3a2a', 7, 5 + v * 3, 1, 12 - v * 3);
    wake(g, 3, 17, 10);
    if (!v) { R(g, OUT, 7, 1, 4, 4); R(g, '#141418', 8, 2, 2, 2); R(g, '#d8a040', 10, 2, 1, 1); }   // 黑鳥
  });
}
{ const BR0 = buildRoadSprites; buildRoadSprites = function () { BR0(); buildHeishuiSprites(); hs2BoatSprite(); }; }
// 瘴澤渡的渡船修好了：照黑水的渡船畫（寬三格），蓋過半沉的那張
function hs2BoatSprite() { if (OBJSPR[O.ZZ_BOAT] && OBJSPR[O.HS2_FERRY]) OBJSPR[O.ZZ_BOAT] = { ox: 0, oy: OBJSPR[O.HS2_FERRY].oy, v: [OBJSPR[O.HS2_FERRY].v[0]] }; }

/* ---------- 四種敵人（16×16，朝右） ---------- */
const HS2_SPR = {
  // 陵魚：人面、有手有腳、魚身（經文：人面，手足，魚身，在海中）
  ling: [[
    '................', '................', '................', '....ooo.........',
    '...osSso........', '..osesSso.......', '..osSSsSoooo....', '...oSmSobbbboo..',
    '..ooosbbBbbbbbo.', '.ohobbbbbbbBbffo', '.ohhbbbBbbbbbffo', '..oobbbbbbbbbo..',
    '....obboobbo....', '....ohho.ohho...', '....oooo.oooo...', '................']],
  // 水賊：斗笠、黑短打、腰上別刀
  pirate: [[
    '................', '......oooo......', '....oottttoo....', '..ootttTTtttoo..',
    '.otttttttttttto.', '..oosssssssoo...', '...osesssesoo...', '...osssssssom...',
    '....ooosooo.mo..', '..occcccccccmo..', '.osccrcccccsMo..', '.ooccccccccoo...',
    '...occcccco.....', '...oCCooCCo.....', '...obbo.obbo....', '...oooo.oooo....']],
  // 船蛭：一條黑亮的大水蛭，身上一節一節
  leech: [[
    '................', '................', '................', '................',
    '................', '................', '.......oooo.....', '.....ooLLLLoo...',
    '...ooLlllllllo..', '..oLllLllLlllro.', '.oLlllllllllrro.', '.olllLlllLlllo..',
    '..ooolllllloo...', '.....oooooo.....', '................', '................']]
};
const HS2_PAL = {
  ling: { o: OUT, s: '#c8b8a0', S: '#e0d4bc', e: '#1a1a1a', m: '#8a3a30', b: '#3a5a5a', B: '#6a9a90', f: '#2a4a4a', h: '#a89880' },
  pirate: { o: OUT, t: '#a88a50', T: '#c8aa66', s: '#a8744e', e: '#1a1410', c: '#1e2024', C: '#14161a', r: '#5a2a22', m: '#c3c7d4', M: '#8e92a3', b: '#2a2018' },
  leech: { o: OUT, l: '#1e2420', L: '#3a4a40', r: '#8a2a2a' }
};
const HS2_SPRC = {};
function hs2Sprite(id) {
  if (!HS2_SPRC[id]) { const [c, g] = mkc(16, 16); if (HS2_SPR[id]) PX(g, HS2_SPR[id][0], HS2_PAL[id], 0, 0); c.legs = 0; HS2_SPRC[id] = c; }
  return HS2_SPRC[id];
}
Object.assign(FOE_SPR, { hs2_ling: { hs2: 'ling' }, hs2_pirate: { hs2: 'pirate' }, hs2_crab: { hs2: 'crab' }, hs2_leech: { hs2: 'leech' } });
{ const CS0 = charSprite; charSprite = function (look, back) { return look && look.hs2 ? hs2Sprite(look.hs2) : CS0(look, back); }; }
// 蟹群：一團紅褐的小蟹橫著爬；撐舢舨的人：船身蓋住下半身；三個異國人：背後的羽、胸口凸起、胸口一個洞
{ const DE0 = drawEnt; drawEnt = function (e, p, now) {
  const sx = Math.round(p[0] * 16 - camx), sy = Math.round(p[1] * 16 - camy);
  if (e !== P && e.k === 'npc' && !e.down && e.st !== 's' && DEF[e.def] && DEF[e.def].hs2x === 'wing') hs2Wings(sx, sy, now, e.fx < 0);
  DE0(e, p, now);
  if (e === P && typeof hs2Riding === 'function' && hs2Riding()) return hs2Hull(sx, sy, now);
  if (e.k === 'mon' && e.mon === 'hs2_crab' && !e.dead) return hs2Crabs(e, sx, sy, now);
  const x = e.k === 'npc' && !e.down && e.st !== 's' && DEF[e.def] && DEF[e.def].hs2x;
  if (x === 'chest') { R(vg, OUT, sx + 5, sy + 6, 6, 4); R(vg, '#c8a070', sx + 6, sy + 6, 4, 3); R(vg, '#e0bc88', sx + 6, sy + 6, 2, 1); }
  else if (x === 'hole') { R(vg, OUT, sx + 6, sy + 6, 4, 4); R(vg, 'rgba(120,140,130,.55)', sx + 7, sy + 7, 2, 2); }
}; }
function hs2Wings(sx, sy, now, flip) {
  const f = ((now / 500) | 0) % 2;
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = sx + 8 + s * (6 + i) - (s < 0 ? 1 : 0), y = sy + 1 + i - f; R(vg, OUT, x, y - 1, 1, 6 - i); R(vg, i % 2 ? '#e8e6f2' : '#ffffff', x, y, 1, 4 - i); }
}
function hs2Hull(sx, sy, now) {
  const b = Math.round(Math.sin(now / 420) * 1), y = sy + 8 + b;
  for (let x = -6; x < 22; x++) { const e = Math.min(x + 6, 21 - x), hh = Math.min(4, 1 + e * .5) | 0; R(vg, OUT, sx + x, y + 4 - hh - 1, 1, hh * 2 + 2); R(vg, '#5e462c', sx + x, y + 4 - hh, 1, hh * 2); R(vg, '#7a5c3a', sx + x, y + 4 - hh, 1, 1); }
  for (let i = 0; i < 18; i++) R(vg, '#c8aa66', sx - 2 + i, y - 6 + Math.round(i * .45), 1, 1);   // 竹篙
  R(vg, 'rgba(150,190,170,.3)', sx - 6, y + 9, 28, 1);
}
function hs2Crabs(e, sx, sy, now) {
  const sp = e.aw ? 2 : 1;
  for (let i = 0; i < 7; i++) {
    const a = now / (500 - i * 30) * sp + i * 1.9 + (e._seed || 0), x = Math.round(sx + 8 + Math.cos(a) * (3 + i % 3 * 2)), y = Math.round(sy + 9 + Math.sin(a * 1.3) * 3);
    R(vg, OUT, x - 2, y - 1, 5, 3); R(vg, i % 2 ? '#a8442a' : '#c85a34', x - 1, y - 1, 3, 2); R(vg, '#e87a4a', x - 2, y - 2, 1, 1); R(vg, '#e87a4a', x + 2, y - 2, 1, 1);
  }
}

/* ---------- 物品圖示（16×16，舊版調色盤；照 icons_fix.js 登記） ---------- */
const HS2_ICONS = {
  // 墨鱗魚：黑亮的鱗，青灰的肚
  hs2_inkfish: [['................', '................', '................', '..........uu....', '.....uuuuuzuu...', '...uuzzzzzzzzu.u', '..uzz0zzszzzzuuu', '.uzzzzzszzzzzzuu', '.uSSzzszzzzzzzu.', '..uSSSSSSSSzzuuu', '...uuSSSSSSuu.uu', '.....uuuuuu....u', '................', '................', '................', '................'], {}],
  // 黑水蚌：兩片黑殼，開口露出一點白肉
  hs2_clam: [['................', '................', '................', '.....uuuuuu.....', '...uu0zuz0zuu...', '..u0zuzzuzzuzu..', '..uzuzzuzzuzzu..', '.u0zuzzuzzuzzzu.', '.uWWWWWWWWWWWWu.', '.uzzzzzzzzzzzzu.', '..uzzuzzuzzuzu..', '...uuzzuzzuzu...', '.....uuuuuu.....', '................', '................', '................'], {}],
  // 黑珍珠：一顆黑亮的珠子，帶一點青紫的光
  hs2_pearl: [['................', '................', '................', '................', '.....uuuuu......', '....uzzzzzu.....', '...uzSWzzzzu....', '...uzWPzzzzu....', '...uzzzzzpzu....', '...uzzzzpppu....', '....uzzpppu.....', '.....uuuuu......', '................', '................', '................', '................'], { P: '#a8a0c8', p: '#4a3a5a' }],
  // 船繩：一盤粗麻繩
  hs2_rope: [['................', '................', '.....nnnnnn.....', '...nnttBttBnn...', '..ntBnnnnnnBtn..', '.ntnnttttttnntn.', '.nBnttnnnnttnBn.', '.ntntnnBBnntntn.', '.ntntnBnnBntntn.', '.nBntnnBBnntnBn.', '.ntnnttttttnntn.', '..ntBnnnnnnBtn..', '...nnttBttBnn.tn', '.....nnnnnn...tn', '..............n.', '................'], {}],
  // 羽民羽飾：一根白羽綁著一顆小石，掛繩
  hs2_feather: [['................', '.........W......', '........WSW.....', '.......WSWW.....', '......WSWWW.....', '.....WSWWW......', '....WSWWW.......', '...WSWWW........', '...SWWW.........', '..aWW...........', '..ag............', '.agGg...........', '..ag............', '..a.............', '.a..............', '................'], {}],
  // 貫胸長竿：一根長竹竿，兩頭包銅
  hs2_pole: [['..............Cc', '.............Ccc', '............ooC.', '...........oyo..', '..........oyo...', '.........oyo....', '........oyo.....', '.......oyo......', '......oyo.......', '.....oyo........', '....oyo.........', '...oyo..........', '..ooo...........', '.Cco............', 'Ccc.............', 'cC..............'], {}],
  // 結胸順氣膏：一只圓陶罐，紅布封口
  hs2_balm: [['................', '................', '......rrrr......', '.....rRrrrr.....', '......1111......', '.....bBBBBb.....', '....bBtttBBb....', '...bBtBBBtBBb...', '...bBtBBBtBBb...', '...bBBtttBBBb...', '...bBBBBBBBBb...', '....bBBBBBBb....', '.....bbbbbb.....', '................', '................', '................'], {}],
  // 黑水魚乾：串在竹籤上的三條小魚乾
  hs2_dried: [['................', '...........y....', '..........y.....', '...xxxx..y......', '..xhhhhxyx......', '...xxxxy.xxxx...', '......yxhhhhx...', '.....y..xxxx....', '..xxxy..........', '.xhhyhx.........', '..xyxx..........', '..y.............', '.y..............', 'y...............', '................', '................'], {}]
};
// 照 art_fish.js 的做法接進 SHL_ICONS.raw（底色票拿舊版 herb_zx 的，字母意思跟舊圖一樣）
{ const RAW0 = SHL_ICONS.raw; SHL_ICONS.raw = (id) => HS2_ICONS[id] ? { rows: HS2_ICONS[id][0].slice(), palette: Object.assign({}, RAW0('herb_zx').palette, HS2_ICONS[id][1] || {}), size: 16 } : RAW0(id);
  const HAS0 = SHL_ICONS.has; SHL_ICONS.has = (id) => !!HS2_ICONS[id] || HAS0(id); }
// 抬頭按鈕、渡船面板的小圖（ICOURL：act.js HB、panel_bar.js icoURL）
{ const mk = (id, rows, pal) => { const [c, g] = mkc(48, 48), [s, sg] = mkc(16, 16); PX(sg, rows, Object.assign({}, SHL_ICONS.raw('herb_zx').palette, pal || {}), 0, 0); g.imageSmoothingEnabled = false; g.drawImage(s, 0, 0, 48, 48); ICOURL.set(id, c.toDataURL()); };
  mk('hs2_ic_boat', ['................', '................', '................', '..............y.', '.............y..', '............y...', '...........y....', '..........y.....', '.bbbbbbbbbybbbb.', '.nBBBBBBBByBBBn.', '..nbbbbbbbbbbn..', '...nnnnnnnnnn...', '................', '.SS..SSS...SS...', '...SS...SSS..S..', '................']);
  mk('hs2_ic_ferry', ['................', '.......tt.......', '......tttt......', '.....tTTTTt.....', '....tTttttTt....', '...ttttttttttt..', '..bbbbbbbbbbbbb.', '.nBBBBBBBBBBBBBn', '.nbbbbbbbbbbbbn.', '..nnnnnnnnnnnn..', '................', '.SS..SSSS..SSS..', '...SSS....SS....', '................', '................', '................'], { T: '#e8d8a0' });
  mk('hs2_ic_cargo', ['................', '................', '....tttttttt....', '...tTTTTTTTTt...', '...tTtttttttt...', '...tTTTTTTTTt...', '...tttttttttt...', '..bbbbbb.BBBBBB.', '.bBBBBBb.BtttttB', '.bBbbbBb.BtBBBtB', '.bBBBBBb.BtttttB', '.bbbbbbb.BBBBBBB', '................', '................', '................', '................']);
  mk('hs2_ic_eye', ['................', '................', '................', '.....000000.....', '...00WWWWWW00...', '..0WWWuuuuWWW0..', '.0WWWuuSSuuWWW0.', '.0WWuuSzzSuuWW0.', '.0WWWuuSSuuWWW0.', '..0WWWuuuuWWW0..', '...00WWWWWW00...', '.....000000.....', '................', '................', '................', '................']);
}

/* ---------- 畫面特效：水面的波紋、霧、夜裡燈的倒影、鬼市的綠光、水下巴蛇的大影子 ---------- */
function heishuiFx(now, x0, y0, x1, y1, na, post) {
  if (!post) {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {   // 波紋：深水上一道道慢慢亮起又暗下去的細紋
      const k = K(x, y); if (GR[k] !== G.DEEP || OB[k] || h2(x, y, 2520) > .1) continue;
      const a = Math.pow(Math.max(0, Math.sin(now / 1900 + h2(x, y, 2521) * 6.28)), 2) * (1 - na * .5); if (a < .08) continue;
      const sx = x * 16 - camx + (h2(x, y, 2522) * 8 | 0), sy = y * 16 - camy + 3 + (h2(x, y, 2523) * 10 | 0);
      R(vg, `rgba(140,180,160,${a * .35})`, sx, sy, 6, 1); R(vg, `rgba(190,220,200,${a * .5})`, sx + 2, sy, 2, 1);
    }
    // 滿潮泡在水裡的低棧橋：水面下看得到一條條木板（不然涉水的人不知道路在哪）
    if (typeof HS2_GR0 !== 'undefined' && HS2_GR0) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const k = K(x, y); if (GR[k] !== G.SHALLOW || HS2_GR0[k] !== G.BOARD) continue;
      const sx = x * 16 - camx, sy = y * 16 - camy, wob = Math.sin(now / 700 + y) * 1;
      for (let i = 0; i < 4; i++) R(vg, 'rgba(96,74,50,.5)', sx + 1 + wob, sy + i * 4 + 1, 14, 2);
      R(vg, 'rgba(150,190,170,.18)', sx + 2 - wob, sy + 7, 8, 1);
    }
    // 巴蛇的影子：四十秒一次，一條很長的黑影從水底滑過去（只在深水多的地方看得到）
    const T = 40000, c = Math.floor(now / T), t = (now % T) / T;
    if (t < .2) {
      const ys = y0 + 3 + Math.floor(h2(c, 1, 2524) * Math.max(1, y1 - y0 - 6)), dir = h2(c, 2, 2524) < .5 ? 1 : -1, span = (x1 - x0 + 16) * 16;
      const hx = (dir > 0 ? (x0 - 8) * 16 + t / .2 * span : (x1 + 8) * 16 - t / .2 * span);
      for (let i = 0; i < 40; i++) {
        const px = hx - dir * i * 9, py = ys * 16 + Math.sin(i / 4 + now / 500) * 10, tx = Math.floor(px / 16), ty = Math.floor(py / 16);
        if (!inb(tx, ty) || GR[K(tx, ty)] !== G.DEEP) continue;
        const r = 9 - i * .15, gr = vg.createRadialGradient(px - camx, py - camy, 0, px - camx, py - camy, r * 1.6);
        gr.addColorStop(0, 'rgba(0,6,4,.42)'); gr.addColorStop(1, 'rgba(0,6,4,0)'); vg.fillStyle = gr; vg.fillRect(px - camx - r * 2, py - camy - r * 2, r * 4, r * 4);
      }
    }
    // 霧：灰白的一團團貼著水面飄，起霧的天濃一點
    const fog = typeof wxNow === 'function' && /fog/.test(wxNow()) ? 1.8 : 1, span = MW * 16 + 400;
    for (let i = 0; i < 26; i++) {
      const r = 50 + h2(i, 4, 2525) * 60, wy = h2(i, 3, 2525) * MH, cx = ((h2(i, 1, 2525) * span + now * (.003 + h2(i, 2, 2525) * .005)) % span) - 200 - camx, cy = wy * 16 + Math.sin(now / 8000 + i) * 10 - camy;
      if (cx < -r * 2 || cx > VW + r * 2 || cy < -r || cy > VH + r) continue;
      const a = .06 * fog * (1 - na * .3);
      vg.save(); vg.translate(cx, cy); vg.scale(2, .5); const gr = vg.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, `rgba(200,210,206,${a})`); gr.addColorStop(1, 'rgba(200,210,206,0)'); vg.fillStyle = gr; vg.fillRect(-r, -r, r * 2, r * 2); vg.restore();
    }
    return;
  }
  if (na < .2) return;
  // 夜裡：油燈在水面上的倒影（黃，一抖一抖）；鬼市開的時候，綠燈籠一點暗綠的光
  vg.globalCompositeOperation = 'lighter';
  const open = typeof hs2GhostOpen === 'function' && hs2GhostOpen();
  for (const L of LIGHTS) {
    if (L.o !== O.HS2_LAMP || L.x < x0 - 2 || L.x > x1 + 2 || L.y < y0 - 2 || L.y > y1 + 4) continue;
    for (let i = 1; i <= 3; i++) { const k = K(L.x, L.y + i); if (!inb(L.x, L.y + i) || !wetGround(GR[k])) continue;
      for (let j = 0; j < 4; j++) { const w = 6 - j + Math.round(Math.sin(now / 200 + j + i) * 2); R(vg, `rgba(255,190,90,${.22 * na / i})`, L.x * 16 + 8 - w / 2 - camx, (L.y + i) * 16 + j * 4 - camy, w, 2); } }
  }
  if (open) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if (OB[K(x, y)] !== O.HS2_GLAMP) continue;
    const cx = x * 16 + 12 - camx, cy = y * 16 - 8 - camy, a = (.25 + Math.sin(now / 600 + x) * .05) * na, gr = vg.createRadialGradient(cx, cy, 0, cx, cy, 22);
    gr.addColorStop(0, `rgba(90,200,120,${a})`); gr.addColorStop(1, 'rgba(90,200,120,0)'); vg.fillStyle = gr; vg.fillRect(cx - 22, cy - 22, 44, 44);
  }
  vg.globalCompositeOperation = 'source-over';
}
