'use strict';
/* V2-KB 前線哨的畫：地（冰冷的泥、踩扁的枯草、積水的坑；橫貫全圖的壕溝，溝底鋪著踏板）、
 * 物件（紅霧牆、拒馬、削尖的木樁、營柵、灰帆布帳的帳壁、掛紅十字布的帳壁、營火、新舊墳、草蓆、牢飯碗、槍架、破曉軍旗、殘骸），
 * 畫面特效（北緣的紅霧牆：照 map_nanhuang.js nhFx 的作法，改成橫的一道）。
 * 畫法照 art.js（俯視、16×16、左上受光、不畫屋頂：帳篷只畫帳壁，裡頭看得見）。物件編號 790–802；地 81、82。 */
Object.assign(G, { FRMUD: 81, FRTRENCH: 82 });
Object.assign(O, { FR_MIST: 790, FR_CHEVAL: 791, FR_STAKE: 792, FR_PALI: 793, FR_CANVAS: 794, FR_REDCROSS: 795, FR_FIRE: 796, FR_GRAVE: 797,
  FR_MAT: 798, FR_BOWL: 799, FR_RACK: 800, FR_FLAG: 801, FR_BONES: 802 });
(function () {
  const d = (id, n, b, l, t, mini) => { ODEF[id] = { n, b: !!b, s: false, l: l || 0, t: t || '' }; if (mini) ODEF[id].mini = mini; };
  d(O.FR_MIST, '紅霧牆', 1, 0, '紅霧貼著地翻，裡頭有東西在走。再往前一步就回不來了。', '#8a2a22');
  d(O.FR_CHEVAL, '拒馬', 1, 0, '三根削尖的木頭交叉綁成一個叉，一個挨一個排開，尖頭朝北。', '#6a4a30');
  d(O.FR_STAKE, '尖木樁', 1, 0, '一排斜插在泥裡的木樁，頭削得很尖，上面掛著發黑的布條。', '#5a4430');
  d(O.FR_PALI, '營柵', 1, 0, '', '#5a4430');
  d(O.FR_CANVAS, '帳壁', 1, 0, '灰帆布繃在木杆上，補了又補，被雨打得發硬。', '#8a8c88');
  d(O.FR_REDCROSS, '傷兵帳', 1, 0, '帳壁上掛著一塊白布，用紅漆畫了一個十字。裡頭有人在哼。', '#c84a3a');
  d(O.FR_FIRE, '營火', 1, 4, '幾根濕柴悶燒著，煙多火少。圍著的人把手伸得很近。', '#e8672e');
  d(O.FR_GRAVE, '墳', 1, 0, '', '#6a5a44');
  d(O.FR_MAT, '草蓆', 0, 0, '鋪在泥上的草蓆，底下墊了兩塊木板，還是濕的。');
  d(O.FR_BOWL, '飯碗', 0, 0, '一只粗陶碗，裡頭是糙米飯和幾根鹹菜。');
  d(O.FR_RACK, '槍架', 1, 0, '一排制式長槍，槍頭磨得發亮，槍桿上刻著編號。', '#8a6a44');
  d(O.FR_FLAG, '破曉軍旗', 1, 0, '紅底的旗，上頭一個「曉」字。旗角被霧燻黑了。', '#b83a2a');
  d(O.FR_BONES, '殘骸', 1, 0, '說不出是人還是獸的骨頭，泡在泥裡，旁邊一截斷槍。', '#c8c0a8');
})();
GC[G.FRMUD] = '#5e5648'; GC[G.FRTRENCH] = '#3a3228';

/* ---------- 形狀（地圖生成與畫地共用） ---------- */
const frMistY = (x) => 4.5 + 2.4 * vnoise(x / 6, 0, 791);   // 紅霧牆的南緣（格）
const FR_TRENCH = [19, 21];   // 壕溝的上下兩列（整排都走得過去）

/* ---------- 地：冷泥、枯草；壕溝 ---------- */
const FRC = { mud: ['#4e4638', '#5a5242', '#665c4a', '#72684f'], grass: ['#6a6a48', '#7a7854', '#5a5c3e'], pool: ['#3a4048', '#4a525a'],
  trench: ['#2e2820', '#382f26', '#42382c'], plank: ['#6a5034', '#7e6040', '#54402a'], rim: '#8a7a5a' };
function frGround(g) {
  roadGround(g);
  const W = MW * 16, H = MH * 16, img = g.getImageData(0, 0, W, H), dd = img.data, cache = {};
  const col = (h) => cache[h] || (cache[h] = rgb(h));
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const tx = px >> 4, ty = py >> 4, t = GR[K(tx, ty)];
    if (t !== G.FRMUD && t !== G.FRTRENCH) continue;
    const o = (py * W + px) * 4, X = px / 16, Y = py / 16, n = vnoise(X / 1.6, Y / 1.6, 792) * .6 + h2(px, py, 793) * .4;
    let c;
    if (t === G.FRTRENCH) {   // 溝壁暗、溝底爛泥，中間一條橫鋪的踏板
      const ry = Y - FR_TRENCH[0], wall = ry < .35 || ry > FR_TRENCH[1] - FR_TRENCH[0] + .65;
      c = FRC.trench[n < .4 ? 0 : n < .75 ? 1 : 2];
      if (wall) c = ry < .35 ? (ry < .12 ? FRC.rim : FRC.trench[0]) : shade(FRC.trench[2], 1.1);
      else if (Math.abs(Y - (FR_TRENCH[0] + FR_TRENCH[1] + 1) / 2) < .55) { c = FRC.plank[(px >> 3) % 2]; if (px % 8 === 0) c = FRC.plank[2]; if (h2(px >> 3, 1, 794) > .85) c = FRC.trench[1]; }
      else if (vnoise(X * 2, Y * 2, 795) > .72) c = FRC.pool[n < .5 ? 0 : 1];   // 積水
    } else if (typeof FR_TENTS === 'object' && FR_TENTS.concat([FR_MED]).some(b => tx > b[0] && tx < b[2] && ty > b[1] && ty < b[3])) {
      c = (px + (py >> 1)) % 4 === 0 ? '#444a3a' : n < .5 ? '#4a5040' : '#525a46';   // 帳裡鋪著的綠油布（跟帳壁的米色、外頭的泥分得開）
    } else {
      const gr = vnoise(X / 3, Y / 3, 796), pit = vnoise(X / 2.2, Y / 2.2, 797);
      c = FRC.mud[n < .3 ? 0 : n < .6 ? 1 : n < .85 ? 2 : 3];
      if (gr > .58 && h2(px, py >> 1, 798) > .35) c = FRC.grass[(h2(px >> 1, py, 799) * 3) | 0];   // 被踩扁的枯草，一撮一撮
      if (pit > .84) c = pit > .88 ? FRC.pool[1] : FRC.pool[0];   // 坑裡的積水
      if (h2(px >> 1, py, 800) > .997 && (py & 3) < 2) c = shade(c, .8);   // 腳印
      if (ty > FR_TRENCH[1] && ty < 26 && Math.abs(((px / 16 + Y * .2) % 3) - 1.5) < .1) c = shade(c, .85);   // 營門前的車轍
    }
    let q = col(c);
    const dm = Y - frMistY(X);
    if (dm < 4) { const a = (1 - dm / 4) * .45; dd[o] = q[0] * (1 - a) + 130 * a; dd[o + 1] = q[1] * (1 - a) + 44 * a; dd[o + 2] = q[2] * (1 - a) + 36 * a; dd[o + 3] = 255; continue; }   // 霧邊的泥染紅
    if (SEASON === 3 && n > .82 && t === G.FRMUD) q = col('#d8dce0');
    dd[o] = q[0]; dd[o + 1] = q[1]; dd[o + 2] = q[2]; dd[o + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  // 帳篷的骨架：帳頂拿掉了，留一根橫跨的脊梁（影子落在油布上），一眼看得出是帳篷
  if (typeof FR_TENTS === 'object') for (const b of FR_TENTS.concat([FR_MED])) {
    const ax = (b[0] + 1) * 16 - 3, bx = b[2] * 16 + 3, y = ((b[1] + b[3] + 1) / 2) * 16 - 10;
    R(g, 'rgba(20,16,30,.3)', ax + 4, y + 9, bx - ax - 4, 2);
    R(g, OUT, ax, y - 1, bx - ax, 4); R(g, '#7a5a3e', ax, y, bx - ax, 2); R(g, '#98744e', ax, y, bx - ax, 1);
  }
}

/* ---------- 物件 ---------- */
function buildFrontSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(20,16,30,.22)', x + 1, y, w - 2, 1); R(g, 'rgba(20,16,30,.28)', x, y + 1, w, 1); };
  const wood = ['#3e2c1e', '#5e4430', '#7a5a3e', '#98744e'];
  // 一根斜放的圓木：先描一圈外框，再填兩格寬的木色、上緣一條亮
  const log2 = (g, x0, y0, x1, y1, c) => {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)), pts = [];
    for (let i = 0; i <= n; i++) pts.push([Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n)]);
    for (const [x, y] of pts) R(g, OUT, x - 1, y - 1, 4, 4);
    for (const [x, y] of pts) { R(g, c, x, y, 2, 2); R(g, shade(c, 1.25), x, y, 1, 1); }
  };
  // 拒馬：三根木頭交叉，頭削尖；v1 歪一點
  defObj(O.FR_CHEVAL, 16, 20, 2, 1, (g, v) => {
    shadow(g, 0, 18, 16);
    log2(g, 1, 18, 13 + v, 3, wood[2]); log2(g, 14, 18, 2, 4 - v, wood[1]); log2(g, 0, 11, 15, 11, wood[2]);
    for (const [x, y] of [[13 + v, 3], [2, 4 - v], [0, 11], [15, 11]]) R(g, '#c8b48a', x, y, 1, 1);   // 削白的尖頭
    R(g, '#3a2a1a', 6, 10, 4, 3);   // 綁繩
  });
  // 尖木樁：三根斜插的樁，尖頭朝北，掛布條
  defObj(O.FR_STAKE, 16, 22, 2, 1, (g, v) => {
    shadow(g, 0, 20, 16);
    for (let i = 0; i < 3; i++) { const x = 2 + i * 5, top = 3 + ((i + v) % 2) * 3; log2(g, x, 20, x + 2, top, wood[1 + (i % 2)]); R(g, '#c8b48a', x + 2, top, 1, 1); }
    R(g, '#3a3030', 8 + v, 9, 2, 4); R(g, '#5a2a24', 8 + v, 12, 1, 2);
  });
  // 營柵：一排直立的圓木，頂削尖；v1 門柱（高一點、綁了一道布）
  defObj(O.FR_PALI, 16, 30, 2, 1, (g, v) => {
    shadow(g, 0, 28, 16);
    for (let i = 0; i < 4; i++) { const x = i * 4, top = 4 + ((i * 3) % 4) - (v ? 3 : 0); R(g, OUT, x, top, 4, 29 - top); R(g, wood[1], x + 1, top + 1, 2, 27 - top); R(g, wood[3], x + 1, top + 1, 1, 27 - top); R(g, '#2a1e14', x + 1, top - 1, 2, 2); }
    R(g, OUT, 0, 16, 16, 2); R(g, wood[0], 0, 16, 16, 1);
    if (v) { R(g, '#b83a2a', 2, 8, 12, 3); R(g, '#8a2a22', 2, 10, 12, 1); }
  });
  // 帳壁：帳頂捲起來綁在帳緣（不畫頂，裡頭看得見），外側是斜下去貼地的帆布裙、拉到地上的繩與地樁——看得出是帳篷，不是矮牆。
  // 先照「外側朝上」畫，再轉到四個方向：0 北、1 西、3 南、4 東（外側朝哪）；2、5、6、7 西北、東北、西南、東南的角杆
  const can = ['#5a5440', '#746c52', '#8e8666', '#aaa27e', '#c8c09a'], rope = '#a89a6e', peg = '#3e2c1e';
  const tentSide = (P) => {
    for (const x of [3, 11]) { P(x - 1, 0, 2, 2, peg); P(x - 1, 0, 1, 1, wood[3]); P(x, 2, 1, 1, rope); P(x + 1, 3, 1, 1, rope); }   // 地樁、拉繩
    P(0, 4, 16, 1, OUT); P(0, 5, 16, 1, can[1]); P(0, 6, 16, 2, can[2]); P(0, 8, 16, 2, can[3]);   // 帆布裙：貼地的外緣暗、往裡往上亮
    for (const x of [7, 15]) P(x, 5, 1, 5, can[1]);   // 布的接縫
    P(0, 10, 16, 1, OUT); P(0, 11, 16, 1, can[4]); P(0, 12, 16, 1, can[3]); P(0, 13, 16, 1, can[1]); P(0, 14, 16, 1, OUT);   // 捲起來的帳頂
    for (const x of [3, 11]) P(x, 10, 1, 5, '#5e4026');   // 綁繩
  };
  const XF = { 0: (x, y) => [x, y], 1: (x, y) => [y, x], 3: (x, y) => [x, 15 - y], 4: (x, y) => [15 - y, x], 2: (x, y) => [x, y], 5: (x, y) => [15 - x, y], 6: (x, y) => [x, 15 - y], 7: (x, y) => [15 - x, 15 - y] };
  const canvasWall = (g, v) => {
    const f = XF[v], P = (lo) => (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { if (x + i < lo) continue; const [a, b] = f(x + i, y + j); R(g, c, a, b, 1, 1); } };
    if (v === 0 || v === 1 || v === 3 || v === 4) { tentSide(P(0)); if (v < 2) { const [a, b] = v ? [15, 0] : [0, 15], [w, h] = v ? [1, 16] : [16, 1]; R(g, 'rgba(20,16,30,.3)', a, b, w, h); } return; }
    // 角：兩邊的帆布裙在外角接起來，捲起的帳頂在角杆收住
    const Q = P(0);
    tentSide(P(10)); tentSide((x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (x + i >= 10) Q(y + j, x + i, 1, 1, c); });   // 北邊一段、西邊一段（行列對調）
    Q(4, 4, 6, 1, OUT); Q(4, 4, 1, 6, OUT); Q(5, 5, 5, 5, can[2]); Q(7, 7, 3, 3, can[3]); Q(5, 5, 1, 1, can[1]);
    Q(1, 1, 2, 2, peg); Q(3, 3, 1, 1, rope); Q(4, 4, 1, 1, rope);
    Q(10, 10, 5, 5, OUT); Q(11, 11, 3, 3, wood[2]); Q(11, 11, 1, 1, wood[3]); Q(12, 12, 1, 1, '#c8b48a');   // 角杆的頭
  };
  defObj(O.FR_CANVAS, 16, 16, 8, 1, canvasWall);
  // 傷兵帳的帳壁：帆布裙上掛一塊白布畫紅十字（0 北、1 西）
  defObj(O.FR_REDCROSS, 16, 16, 2, 1, (g, v) => {
    canvasWall(g, v);
    const [x, y, w, h] = v ? [3, 3, 8, 10] : [3, 3, 10, 8]; R(g, OUT, x, y, w, h); R(g, '#e8e4d8', x + 1, y + 1, w - 2, h - 2); R(g, '#c8c4b8', x + 1, y + h - 2, w - 2, 1);
    const cx = x + (w >> 1), cy = y + (h >> 1); R(g, '#c8322a', cx - 1, cy - 3, 2, 6); R(g, '#c8322a', cx - 3, cy - 1, 6, 2);
  });
  // 營火：石頭圍一圈，濕柴，火兩格閃
  defObj(O.FR_FIRE, 16, 18, 1, 2, (g, v, f) => {
    shadow(g, 1, 16, 14);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, x = Math.round(8 + Math.cos(a) * 6), y = Math.round(12 + Math.sin(a) * 3.5); R(g, OUT, x - 2, y - 1, 4, 3); R(g, '#7a7c86', x - 1, y - 1, 2, 2); }
    R(g, wood[0], 4, 12, 8, 2); R(g, wood[1], 6, 11, 4, 1);
    flame(g, 6, 12, f, 1); R(g, '#9a9a9a', 7 + f, 2, 2, 2); R(g, '#7a7a7a', 8 - f, 0, 2, 2);   // 煙
  });
  // 墳：v0 舊（長了枯草的土包、歪掉的木牌）、v1 半新、v2 新（濕黑的土、白木牌）
  defObj(O.FR_GRAVE, 16, 20, 3, 1, (g, v) => {
    shadow(g, 0, 18, 16);
    const soil = [['#7a6a50', '#8a7a5c', '#5e5040'], ['#6a5a42', '#7a6a4e', '#4e4232'], ['#3e342a', '#4a3e32', '#2a241e']][v];
    for (let y = 8; y < 19; y++) { const w = Math.round(Math.sqrt(Math.max(0, 1 - ((y - 13.5) / 5.5) ** 2)) * 7.5); R(g, OUT, 8 - w - 1, y, w * 2 + 2, 1); R(g, y < 11 ? soil[1] : soil[0], 8 - w, y, w * 2, 1); R(g, soil[2], 8 + w - 2, y, 2, 1); }   // 長條的土包
    if (v === 0) for (let i = 0; i < 8; i++) R(g, i % 2 ? '#8a8a5a' : '#6e7048', 2 + (h2(i, 0, 803) * 12 | 0), 9 + (h2(i, 1, 803) * 8 | 0), 1, 2);   // 舊墳長滿了枯草
    if (v === 2) for (let i = 0; i < 5; i++) R(g, '#5a4c3c', 3 + (h2(i, 4, 803) * 10 | 0), 10 + (h2(i, 5, 803) * 7 | 0), 2, 1);   // 新翻的土塊
    const pc = v === 2 ? ['#e0d4b8', '#c4b694'] : v === 1 ? ['#a08a62', '#84704e'] : ['#7a6a52', '#62543e'], lean = v === 0 ? 1 : 0;
    R(g, OUT, 5 + lean, 1, 6, 10); R(g, pc[0], 6 + lean, 2, 4, 8); R(g, pc[1], 9 + lean, 2, 1, 8); R(g, OUT, 5 + lean, 1, 6, 1);   // 木牌
    if (v) for (let y = 3; y < 9; y += 2) R(g, '#3a2e22', 7 + lean, y, 2, 1);   // 炭寫的名字
    if (v === 2) { R(g, '#e8e4d8', 2, 16, 2, 1); R(g, '#e8e4d8', 12, 15, 2, 1); R(g, '#b83a2a', 11, 9, 2, 3); }   // 紙錢、繫在牌上的一截紅布
  });
  // 草蓆（走得過去）
  defObj(O.FR_MAT, 16, 16, 2, 1, (g, v) => {
    R(g, OUT, 2, 3, 12, 11); R(g, '#a8925e', 3, 4, 10, 9); for (let y = 5; y < 13; y += 2) R(g, '#8a7648', 3, y, 10, 1);
    if (v) { R(g, '#5a5a52', 3, 4, 10, 4); R(g, '#6a6a62', 3, 4, 10, 1); }   // 蓋著一條灰毯
  });
  // 飯碗：糙米、鹹菜
  defObj(O.FR_BOWL, 16, 16, 1, 1, (g) => {
    R(g, 'rgba(20,16,30,.25)', 4, 13, 9, 2);
    R(g, OUT, 4, 7, 9, 7); R(g, '#8a6a4a', 5, 10, 7, 3); R(g, '#a07a54', 5, 10, 7, 1); R(g, '#e8e0c8', 5, 8, 7, 2); R(g, '#f4eed8', 6, 7, 4, 1); R(g, '#5a7a3a', 8, 8, 2, 1);
  });
  // 槍架
  defObj(O.FR_RACK, 16, 28, 1, 1, (g) => {
    shadow(g, 1, 26, 14);
    for (const x of [1, 13]) { R(g, OUT, x, 8, 3, 19); R(g, wood[1], x + 1, 9, 1, 17); }
    R(g, OUT, 0, 12, 16, 3); R(g, wood[2], 1, 13, 14, 1); R(g, OUT, 0, 21, 16, 3); R(g, wood[2], 1, 22, 14, 1);
    for (const x of [4, 7, 10]) { R(g, OUT, x, 2, 2, 24); R(g, wood[3], x, 4, 1, 21); R(g, OUT, x - 1, 0, 4, 5); R(g, '#b8bac2', x, 1, 2, 3); R(g, '#e8e8f0', x, 1, 1, 1); }
  });
  // 破曉軍旗：紅底、白「曉」的一角；兩格動畫
  defObj(O.FR_FLAG, 16, 42, 1, 2, (g, v, f) => {
    shadow(g, 4, 40, 6);
    R(g, OUT, 3, 2, 3, 39); R(g, wood[1], 4, 3, 1, 37); R(g, '#c8a040', 3, 1, 3, 2);
    for (let y = 4; y < 17; y++) { const sw = Math.round(Math.sin(y / 3 + f * 2) * .8); R(g, OUT, 6 + sw, y, 10, 1); R(g, '#b83a2a', 6 + sw, y, 9, 1); if (y > 13) R(g, '#3a2a2a', 12 + sw, y, 3, 1); }
    R(g, '#e8e0c8', 9, 7, 4, 1); R(g, '#e8e0c8', 10, 8, 1, 4); R(g, '#e8e0c8', 9, 10, 4, 1);
  });
  // 殘骸：泡在泥裡的骨頭、斷槍
  defObj(O.FR_BONES, 16, 16, 2, 1, (g, v) => {
    R(g, 'rgba(40,30,30,.3)', 1, 9, 14, 5);
    R(g, OUT, 2, 8, 9, 3); R(g, '#d8d0b8', 3, 9, 7, 1); R(g, OUT, 9 - v * 6, 5, 5, 5); R(g, '#e0d8c0', 10 - v * 6, 6, 3, 3); R(g, '#2a2228', 10 - v * 6, 7, 1, 1);
    log2(g, 4 + v * 4, 14, 14, 3 + v * 3, wood[1]); R(g, '#8a8c96', 14, 2 + v * 3, 1, 2);
  });
}
{ const BR0 = buildRoadSprites; buildRoadSprites = function () { BR0(); buildFrontSprites(); }; }

/* ---------- 畫面特效：北緣的紅霧牆（照 nhFx：一張三分之一格一點的小圖，雜訊往東慢慢翻，放大抹平；夜裡自己會亮） ---------- */
let FR_MISTC = null;
function frFx(now, x0, y0, x1, y1, na, post) {
  const wy1 = 10, bw = (x1 - x0 + 3) * 3, bh = wy1 * 3;
  if (y0 > wy1) return;
  if (!post) {
    if (!FR_MISTC || FR_MISTC[0].width !== bw) FR_MISTC = mkc(bw, bh);
    const g = FR_MISTC[1], im = g.createImageData(bw, bh), dd = im.data, tt = now / 5200;
    for (let j = 0; j < bh; j++) for (let i = 0; i < bw; i++) {
      const tx = x0 - 1 + i / 3, ty = j / 3, edge = frMistY(tx) + (vnoise(tx / 1.5 - tt * 1.3, ty / 1.5, 804) - .5) * 2.2 + 1.6 - ty;
      if (edge <= 0) continue;
      const n = vnoise(tx / 2.2 - tt * 2, ty / 2.2 + Math.sin(tt) * .3, 805), m = vnoise(tx / .9 - tt * 3.5, ty / .9, 806);
      const hot = clamp((n - .35) * 2.4 + (m - .5) * .8, 0, 1), o = (j * bw + i) * 4;
      dd[o] = 106 + 110 * hot; dd[o + 1] = 42 + 28 * hot; dd[o + 2] = 34 + 8 * hot; dd[o + 3] = 255 * Math.min(.96, edge * .5 + .1) * Math.min(1, edge / .6);   // 邊上從 0 淡進來（不在 edge＝0 一下跳到 .1，放大後才不會一格一格）
    }
    g.putImageData(im, 0, 0);
    vg.imageSmoothingEnabled = true; vg.drawImage(FR_MISTC[0], (x0 - 1) * 16 - camx, -camy, bw * 16 / 3, bh * 16 / 3); vg.imageSmoothingEnabled = false;
    for (let i = 0; i < 24; i++) {   // 一團團往南鼓的霧
      const cx = ((h2(i, 1, 807) * MW * 16 + now * (.006 + h2(i, 2, 807) * .01)) % (MW * 16)), wy = frMistY(cx / 16) * 16, cy = wy + Math.sin(now / 2600 + i) * 10 - 6, r = 18 + h2(i, 3, 807) * 20;
      if (cx - camx < -r || cx - camx > VW + r) continue;
      const gr = vg.createRadialGradient(cx - camx, cy - camy, 0, cx - camx, cy - camy, r); gr.addColorStop(0, `rgba(216,70,42,${.32 - na * .1})`); gr.addColorStop(1, 'rgba(216,70,42,0)');
      vg.fillStyle = gr; vg.fillRect(cx - camx - r, cy - camy - r, r * 2, r * 2);
    }
  } else if (na > .05 && FR_MISTC) {
    vg.globalCompositeOperation = 'lighter'; vg.globalAlpha = na * .45; vg.imageSmoothingEnabled = true;
    vg.drawImage(FR_MISTC[0], (x0 - 1) * 16 - camx, -camy, bw * 16 / 3, bh * 16 / 3); vg.imageSmoothingEnabled = false; vg.globalAlpha = 1; vg.globalCompositeOperation = 'source-over';
  }
}
