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
  defObj(O.YU_SCALE, 16, 32, 1, 1, XGD.YU_SCALE);
  // 報名檯：一張小桌，攤著帳簿、一枝筆、一疊竹號牌；右邊架著一面小銅鑼
  defObj(O.YU_TABLE, 16, 22, 1, 1, XGD.YU_TABLE);
  // 名次牌：兩根柱子撐一塊木板，三排「魚＋紅記」；冬天頂上積雪
  defObj(O.YU_BOARD, 16, 28, 2, 1, XGD.YU_BOARD);
  // 號樁：木樁上一塊白牌寫號、樁腳一隻竹魚簍、旁邊一張小板凳
  defObj(O.YU_STAKE, 16, 24, 6, 1, XGD.YU_STAKE);
  // 冰洞：一片泛白的冰面，中間一個黑沉沉的圓洞，洞邊一圈碎冰；旁邊插一根寫號的竹籤
  defObj(O.YU_HOLE, 16, 16, 6, 1, XGD.YU_HOLE);
  // 節攤：照節攤的樣子（兩根柱撐一張條紋棚），0 餌攤（藍白棚、蚯蚓罐與肉屑碗）、1 吃食攤（黃白棚、烤魚串與一口冒氣的鍋）
  defObj(O.YU_STALL, 16, 28, 2, 4, DDD.YU_STALL);
  // 魚旗：竹竿上一面藍旗，白魚頭朝上；兩格會飄
  defObj(O.YU_FLAG, 16, 36, 1, 2, XGD.YU_FLAG);
  // 告示：一塊板上貼一張紙，畫著一尾魚；1 冰釣會多一朵雪花；2 停辦：紙上斜一道紅槓
  defObj(O.YU_NOTICE, 16, 24, 3, 1, XGD.YU_NOTICE);
  // 掛魚的橫木：兩根木叉撐一根橫木，吊著三尾魚
  defObj(O.YU_RACK, 16, 26, 1, 1, XGD.YU_RACK);
  // 火盆：三隻腳撐一口鐵盆，盆裡的炭燒著
  defObj(O.YU_FIRE, 16, 18, 1, 2, XGD.YU_FIRE);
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
