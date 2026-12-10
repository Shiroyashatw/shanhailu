'use strict';
/* V2-YA 釣魚大賽的畫（物件 1560–1569，fishmeet.js）：大秤（秤鉤掛著一尾鯉魚）、報名檯（帳簿、一疊號牌、一面小鑼）、名次牌（0 夏、1 冬頂上積雪）、
 * 號樁（0–5：木樁上的白牌寫一到六、腳邊魚簍與小板凳）、冰洞（0–5：冰面上的圓洞、插一根號籤）、節攤（0 餌攤、1 吃食攤）、魚旗（藍底白魚，兩格會飄）、
 * 告示（0 魚會、1 冰釣會、2 停辦：紙上一道紅槓）、掛魚的橫木、火盆（兩格火）；
 * 畫面特效：號樁前那格水的樣子（淺灘、水草、迴水灣、深水、樹蔭）、冰釣會那段河面結的冰、釣手的竿子・線・浮標、釣上來舉著的魚。畫法照 art.js（俯視、16 格、左上受光、外框 OUT）。 */
function buildFishmeetSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(20,16,30,.2)', x + 1, y, w - 2, 1); R(g, 'rgba(20,16,30,.26)', x, y + 1, w, 1); };
  const wood = ['#4a3322', '#6e4a33', '#8a6145', '#a87a54'], blue = ['#1f3a52', '#2f5a7a', '#4a7fa0', '#7fb0c8'], paper = ['#c8b898', '#e6dcc0', '#f4ecd6'];
  const fish = (g, x, y, c, l) => { R(g, OUT, x, y - 1, l + 1, 4); R(g, c, x + 1, y, l - 2, 2); R(g, shade(c, 1.25), x + 1, y, l - 2, 1); R(g, c, x + l - 1, y - 1, 1, 4); R(g, '#1a1820', x + 2, y, 1, 1); };   // 橫躺的魚，頭朝左
  const hang = (g, x, y, c, h) => { R(g, OUT, x - 1, y, 4, h + 1); R(g, c, x, y, 2, h - 1); R(g, shade(c, 1.25), x, y, 1, h - 1); R(g, c, x - 1, y + h - 1, 1, 2); R(g, c, x + 2, y + h - 1, 1, 2); R(g, '#1a1820', x + 1, y + 1, 1, 1); };   // 頭朝上吊著的魚
  // 3×5 的數字（號樁、冰洞的號籤）
  const DIG = ['.#.##..#..#.###', '###..#####..###', '###..####..####', '#.##.####..#..#', '####..###..####', '####..####.####'];
  const digit = (g, n, x, y, c) => { const s = DIG[n]; for (let i = 0; i < 15; i++) if (s[i] === '#') R(g, c, x + (i % 3), y + ((i / 3) | 0), 1, 1); };

  // 大秤：兩根柱子一根橫梁，吊一桿大秤，秤鉤掛著一尾鯉魚，秤砣在右
  defObj(O.YU_SCALE, 16, 32, 1, 1, (g) => {
    shadow(g, 1, 29, 14);
    R(g, OUT, 1, 3, 3, 28); R(g, wood[2], 2, 4, 1, 26); R(g, OUT, 12, 3, 3, 28); R(g, wood[1], 13, 4, 1, 26); R(g, OUT, 0, 1, 16, 3); R(g, wood[3], 1, 2, 14, 1);
    R(g, '#8a8a90', 7, 4, 1, 4); R(g, OUT, 2, 7, 12, 2); R(g, '#c9a45a', 3, 7, 10, 1); for (let x = 5; x < 12; x += 2) R(g, '#5a4a2a', x, 7, 1, 1);   // 秤桿、星
    R(g, '#8a8a90', 11, 9, 1, 2); R(g, OUT, 10, 11, 3, 3); R(g, '#3a3a44', 11, 12, 1, 1);   // 秤砣
    R(g, '#8a8a90', 4, 9, 1, 2); hang(g, 4, 11, '#c8a04a', 12);   // 鯉魚
  });
  // 報名檯：一張小桌，攤著帳簿、一枝筆、一疊竹號牌；右邊架著一面小銅鑼
  defObj(O.YU_TABLE, 16, 22, 1, 1, (g) => {
    shadow(g, 0, 20, 16);
    R(g, OUT, 0, 9, 13, 8); R(g, wood[2], 1, 10, 11, 3); R(g, wood[3], 1, 10, 11, 1); R(g, wood[1], 1, 13, 11, 3); R(g, wood[0], 1, 16, 2, 4); R(g, wood[0], 10, 16, 2, 4);
    R(g, OUT, 2, 8, 6, 4); R(g, paper[2], 3, 8, 4, 3); R(g, '#5a4a3a', 4, 9, 2, 1); R(g, '#1a1820', 7, 7, 1, 4);   // 帳簿、筆
    for (let i = 0; i < 3; i++) { R(g, OUT, 8, 8 - i, 3, 2); R(g, '#d8c078', 8, 8 - i, 2, 1); }   // 號牌
    R(g, OUT, 12, 2, 1, 18); R(g, OUT, 15, 2, 1, 18); R(g, wood[1], 12, 2, 4, 1);   // 鑼架
    R(g, OUT, 12, 4, 4, 6); R(g, '#c8963a', 13, 5, 2, 4); R(g, '#f0c860', 13, 5, 1, 1); R(g, '#8a5a2a', 14, 7, 1, 1);   // 鑼
  });
  // 名次牌：兩根柱子撐一塊木板，三排「魚＋紅記」；冬天頂上積雪
  defObj(O.YU_BOARD, 16, 28, 2, 1, (g, v) => {
    shadow(g, 1, 26, 14);
    for (const x of [2, 12]) { R(g, OUT, x - 1, 10, 4, 17); R(g, wood[1], x, 11, 2, 15); R(g, wood[2], x, 11, 1, 15); }
    R(g, OUT, 0, 2, 16, 17); R(g, wood[2], 1, 3, 14, 15); R(g, wood[3], 1, 3, 14, 1); R(g, wood[0], 1, 17, 14, 1);
    R(g, OUT, 0, 0, 16, 3); R(g, blue[1], 1, 1, 14, 1); R(g, blue[2], 1, 0, 14, 1);
    [[5, 11, '#d8a040'], [9, 9, '#a8b8c0'], [13, 7, '#c08060']].forEach(([y, l, c], i) => { R(g, '#b8392f', 2, y - 1, 2, 3); R(g, '#f0d080', 2, y - 1, 1, 1); fish(g, 5, y, c, l - i); });
    if (v) { R(g, '#eef3f6', 0, 0, 16, 2); R(g, '#c4d0da', 1, 2, 5, 1); R(g, '#c4d0da', 10, 2, 4, 1); }
  });
  // 號樁：木樁上一塊白牌寫號、樁腳一隻竹魚簍、旁邊一張小板凳
  defObj(O.YU_STAKE, 16, 24, 6, 1, (g, v) => {
    shadow(g, 1, 22, 14);
    R(g, OUT, 3, 4, 4, 19); R(g, wood[1], 4, 5, 2, 17); R(g, wood[2], 4, 5, 1, 17); R(g, wood[0], 4, 4, 2, 1);
    R(g, OUT, 1, 6, 8, 8); R(g, paper[2], 2, 7, 6, 6); R(g, paper[1], 2, 12, 6, 1); digit(g, v, 3, 7, '#8f2a26');
    R(g, OUT, 9, 14, 6, 9); R(g, '#a8843a', 10, 15, 4, 7); R(g, '#c8a450', 10, 15, 1, 7); for (let y = 16; y < 22; y += 2) R(g, '#7a5a2a', 10, y, 4, 1); R(g, '#5a4020', 10, 14, 4, 1);   // 魚簍
    R(g, OUT, 0, 18, 4, 3); R(g, wood[3], 1, 18, 2, 1); R(g, wood[1], 0, 20, 1, 3); R(g, wood[1], 3, 20, 1, 3);   // 小板凳
  });
  // 冰洞：一片泛白的冰面，中間一個黑沉沉的圓洞，洞邊一圈碎冰；旁邊插一根寫號的竹籤
  defObj(O.YU_HOLE, 16, 16, 6, 1, (g, v) => {
    R(g, '#c8dce6', 0, 0, 16, 16); R(g, '#e4eef3', 0, 0, 16, 2); R(g, '#e4eef3', 0, 0, 2, 16); R(g, '#a8c0cc', 1, 14, 15, 2);
    R(g, '#9ab4c2', 3, 12, 5, 1); R(g, '#9ab4c2', 11, 3, 3, 1);
    R(g, '#eef6fa', 3, 5, 10, 8); R(g, '#eef6fa', 4, 4, 8, 10); R(g, OUT, 4, 6, 8, 6); R(g, OUT, 5, 5, 6, 8); R(g, '#0e2230', 5, 6, 6, 6); R(g, '#16364a', 6, 7, 3, 2); R(g, '#3a6a84', 6, 7, 1, 1);
    R(g, OUT, 12, 0, 1, 10); R(g, OUT, 12, 1, 4, 5); R(g, paper[2], 13, 1, 3, 5); digit(g, v, 13, 1, '#8f2a26');
  });
  // 節攤：照節攤的樣子（兩根柱撐一張條紋棚），0 餌攤（藍白棚、蚯蚓罐與肉屑碗）、1 吃食攤（黃白棚、烤魚串與一口冒氣的鍋）
  defObj(O.YU_STALL, 16, 28, 2, 2, (g, v, f) => {
    const AW = [[blue[2], '#e6e2d6'], ['#c8a040', '#f0e8d0']][v];
    shadow(g, 0, 25, 16); R(g, wood[1], 0, 8, 2, 18); R(g, wood[1], 14, 8, 2, 18);
    R(g, OUT, 0, 0, 16, 1); for (let i = 0; i < 4; i++) { R(g, AW[i % 2], i * 4, 1, 4, 7); R(g, shade(AW[i % 2], .7), i * 4, 8, 4, 2); }
    R(g, wood[2], 0, 16, 16, 10); R(g, wood[3], 0, 16, 16, 2); R(g, wood[0], 0, 21, 16, 1);
    if (!v) { for (const x of [2, 7]) { R(g, OUT, x, 11, 4, 5); R(g, '#8a6a44', x + 1, 12, 2, 3); R(g, '#c87a7a', x + 1, 11, 2, 1); R(g, '#e09a9a', x + 2, 12, 1, 1); }   // 蚯蚓罐
      R(g, OUT, 11, 13, 4, 3); R(g, '#e6dfcf', 12, 13, 2, 2); R(g, '#b84a3a', 12, 13, 2, 1); }   // 肉屑碗
    else { for (const x of [2, 5]) { R(g, wood[3], x, 9, 1, 7); R(g, OUT, x - 1, 11, 3, 3); R(g, '#c87a3a', x, 11, 1, 3); }   // 烤魚串
      R(g, OUT, 8, 12, 7, 4); R(g, '#3a3a44', 9, 13, 5, 3); R(g, '#e6dfcf', 9, 12, 5, 1);   // 湯鍋
      R(g, 'rgba(240,240,240,.7)', 10 + f, 8, 1, 3); R(g, 'rgba(240,240,240,.55)', 12 - f, 6, 1, 4); }   // 熱氣
  });
  // 魚旗：竹竿上一面藍旗，白魚頭朝上；兩格會飄
  defObj(O.YU_FLAG, 16, 36, 1, 2, (g, v, f) => {
    shadow(g, 4, 34, 8); R(g, OUT, 6, 2, 3, 33); R(g, wood[2], 7, 3, 1, 31); R(g, wood[3], 7, 3, 1, 4); R(g, wood[0], 5, 33, 5, 2);
    for (let y = 4; y < 20; y++) { const dx = f && y > 11 ? 1 : 0; R(g, OUT, 9 + dx, y, 7, 1); R(g, y < 6 ? blue[3] : blue[2], 9 + dx, y, 6, 1); }
    R(g, OUT, 9 + f, 19, 7, 1);
    hang(g, 11 + f, 7, '#eef3f6', 9);
  });
  // 告示：一塊板上貼一張紙，畫著一尾魚；1 冰釣會多一朵雪花；2 停辦：紙上斜一道紅槓
  defObj(O.YU_NOTICE, 16, 24, 3, 1, (g, v) => {
    shadow(g, 1, 22, 14);
    for (const x of [2, 12]) { R(g, OUT, x - 1, 10, 3, 13); R(g, wood[1], x, 11, 1, 11); }
    R(g, OUT, 0, 2, 16, 11); R(g, wood[2], 1, 3, 14, 9); R(g, wood[3], 1, 3, 14, 1);
    R(g, paper[1], 3, 4, 10, 7); R(g, paper[2], 3, 4, 10, 1); fish(g, 4, 7, v === 1 ? '#7fa8c0' : '#d8a040', 8);
    if (v === 1) { R(g, '#ffffff', 11, 4, 1, 3); R(g, '#ffffff', 10, 5, 3, 1); }
    if (v === 2) for (let i = 0; i < 8; i++) R(g, '#c8302a', 4 + i, 10 - i, 2, 1);
  });
  // 掛魚的橫木：兩根木叉撐一根橫木，吊著三尾魚
  defObj(O.YU_RACK, 16, 26, 1, 1, (g) => {
    shadow(g, 0, 24, 16);
    R(g, OUT, 0, 2, 3, 23); R(g, wood[2], 1, 3, 1, 21); R(g, OUT, 13, 2, 3, 23); R(g, wood[1], 14, 3, 1, 21); R(g, OUT, 0, 2, 16, 2); R(g, wood[3], 1, 2, 14, 1);
    [[4, '#c8a04a', 11], [8, '#a8b8c0', 8], [11, '#c08060', 6]].forEach(([x, c, h]) => { R(g, '#d8d0b8', x, 4, 1, 1); hang(g, x, 5, c, h); });
  });
  // 火盆：三隻腳撐一口鐵盆，盆裡的炭燒著
  defObj(O.YU_FIRE, 16, 18, 1, 2, (g, v, f) => {
    shadow(g, 2, 16, 12);
    R(g, OUT, 3, 12, 2, 5); R(g, OUT, 11, 12, 2, 5); R(g, OUT, 7, 13, 2, 4);
    R(g, OUT, 2, 8, 12, 6); R(g, '#3a3a44', 3, 9, 10, 4); R(g, '#5a5a66', 3, 9, 10, 1); R(g, '#c8502a', 4, 9, 8, 1);
    flame(g, 4, 9, f, 1); flame(g, 8, 9, 1 - f, 0);
  });
}
{ const br0 = buildRoadSprites; buildRoadSprites = function () { br0(); buildFishmeetSprites(); }; }

/* ---------- 畫面特效 ---------- */
// 號樁前那格水：k 位子的樣子；sx, sy 那格的左上角
function yuWaterDraw(sx, sy, now, k) {
  const t = now / 1000;
  if (k === 'qian') { vg.fillStyle = 'rgba(180,214,200,.35)'; vg.fillRect(sx, sy + 2, 16, 12); for (const [x, y] of [[2, 4], [7, 9], [11, 5], [4, 11], [13, 11]]) { R(vg, 'rgba(120,110,90,.7)', sx + x, sy + y, 2, 1); R(vg, 'rgba(230,225,205,.7)', sx + x, sy + y - 1, 1, 1); } }
  else if (k === 'cao') for (const [x, h] of [[2, 6], [5, 8], [9, 5], [12, 7], [14, 4]]) { const sw = Math.round(Math.sin(t * 1.6 + x) * 1.2); for (let i = 0; i < h; i++) R(vg, i > h - 3 ? '#6f9a4a' : '#3f6a36', sx + x + (i > h / 2 ? sw : 0), sy + 14 - i, 1, 1); }
  else if (k === 'wan') for (let j = 0; j < 2; j++) { const r = 3 + j * 3, a0 = t * (1.4 - j * .4); vg.fillStyle = 'rgba(220,240,250,.6)'; for (let i = 0; i < 10; i++) { const an = a0 + i * .45; vg.fillRect(Math.round(sx + 8 + Math.cos(an) * r), Math.round(sy + 8 + Math.sin(an) * r * .55), 1, 1); } }
  else if (k === 'shen') { vg.fillStyle = 'rgba(6,16,40,.32)'; vg.beginPath(); vg.ellipse(sx + 4, sy + 8, 14, 7, 0, 0, Math.PI * 2); vg.fill(); vg.beginPath(); vg.ellipse(sx + 4, sy + 8, 8, 4, 0, 0, Math.PI * 2); vg.fill(); }
  else if (k === 'yin') { vg.fillStyle = 'rgba(8,24,18,.3)'; vg.beginPath(); vg.ellipse(sx + 14, sy + 6, 15, 9, 0, 0, Math.PI * 2); vg.fill(); for (const [x, y] of [[6, 3], [16, 8], [10, 10], [20, 2]]) R(vg, 'rgba(230,240,200,.25)', sx + x, sy + y, 2, 1); }
}
// 冰釣會的那段河面：冰（淡藍白、一兩道裂紋、零星的雪），冰洞那格不蓋（冰洞物件自己畫）
function yuIceDraw(x0, y0, x1, y1) {
  for (let y = Math.max(y0, YU_ICE[1]); y <= Math.min(y1, YU_ICE[3]); y++) for (let x = Math.max(x0, YU_ICE[0]); x <= Math.min(x1, YU_ICE[2]); x++) {
    const k = K(x, y); if (!fishWaterAt(x, y) || OB[k] === O.YU_HOLE) continue;
    const sx = x * 16 - camx, sy = y * 16 - camy, h = (x * 7 + y * 13) % 5;
    R(vg, '#c8dce6', sx, sy, 16, 16); R(vg, '#d8e8ee', sx, sy, 16, 3);
    if (h === 1) { R(vg, '#9ab4c2', sx + 3, sy + 7, 6, 1); R(vg, '#9ab4c2', sx + 8, sy + 8, 4, 1); }
    if (h === 3) { R(vg, '#9ab4c2', sx + 10, sy + 2, 1, 5); R(vg, '#9ab4c2', sx + 9, sy + 7, 3, 1); }
    R(vg, '#eef6fa', sx + (x * 5) % 13, sy + (y * 3) % 11 + 2, 2, 1); R(vg, '#eef6fa', sx + (x * 11) % 14, sy + (y * 7) % 13 + 1, 1, 1);
  }
}
// 釣手的竿子：人站在 sx, sy（那格左上角），面朝 dir（−1 西）；up＞0 剛釣上來（竿子挑高、魚吊在竿頭）
function yuRodDraw(sx, sy, now, dir, up, fid, seed) {
  const hx = sx + 8 + dir * 3, hy = sy + 6, tx = hx + dir * (up ? 10 : 16), ty = sy + (up ? -14 : -6);
  vg.strokeStyle = OUT; vg.lineWidth = 2; vg.beginPath(); vg.moveTo(hx, hy); vg.lineTo(tx, ty); vg.stroke();
  vg.strokeStyle = '#c8b070'; vg.lineWidth = 1; vg.beginPath(); vg.moveTo(hx, hy); vg.lineTo(tx, ty); vg.stroke();
  if (up) {   // 竿頭吊著魚，左右晃
    const w = Math.round(Math.sin(now / 120) * 2), fx = tx + w - 4, fy = ty + 6;
    vg.strokeStyle = 'rgba(240,240,240,.8)'; vg.beginPath(); vg.moveTo(tx + .5, ty); vg.lineTo(fx + 4.5, fy); vg.stroke();
    vg.save(); vg.translate(fx + 4, fy + 4); vg.rotate(Math.PI / 2); vg.drawImage(itemIcon(fid), -4, -4); vg.restore();
    return;
  }
  const bob = ((now + seed * 37) / 700 | 0) % 3 === 0 ? 1 : 0, bx = tx + dir * 2, by = sy + 10 + bob;
  vg.strokeStyle = 'rgba(235,235,225,.55)'; vg.beginPath(); vg.moveTo(tx + .5, ty + .5); vg.lineTo(bx + .5, by); vg.stroke();
  R(vg, OUT, bx - 1, by - 1, 3, 4); R(vg, '#e2574c', bx, by - 1, 1, 2); R(vg, '#f4ecd6', bx, by + 1, 1, 1);
  if (bob) { vg.fillStyle = 'rgba(220,240,250,.5)'; vg.fillRect(bx - 3, by + 3, 7, 1); }
}
