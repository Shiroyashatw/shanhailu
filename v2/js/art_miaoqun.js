'use strict';
/* V2-RC 東山・廢廟群的畫：地（青綠的山坡往雨後的綠偏、廟裡的破石板縫裡長草、石階、蜚走過的那一條枯草），
 * 物件（朱漆剝落的柱子、破瓦堆、神像（擦亮的／積灰結網的／夜裡空了的座）、供桌、香爐（有香火的冒煙）、蒲團、鐘架與倒地的鐘、廟碑、蛛網、
 * 竹叢、香草、箭竹、茶棚、青龍軍木塔與旗、香案、曬香架、杜父廟新鑿的牆、地窖口、牛蹄印、山道口的竹柵、稅卡橫木與兵棚、新栽的樹、竹器攤、地窖的梯子與血碗），
 * 四種敵人（被棄的神像、從從、朱獳；盜廟賊是人形，走 charSprite），八樣物品圖示（16×16，ICON_FIX），
 * 畫面特效（白霧貼著山腰慢慢飄；有香火的香爐冒一縷煙、夜裡一點橘紅）。
 * 物件編號 2600–2649；地 130–132（第 32 批 RC 自選的段落，別的工項不用）。 */
Object.assign(G, { DSFLAG: 130, DSSTEP: 131, DSWITHER: 132 });
Object.assign(GC, { [G.DSFLAG]: '#8a8c82', [G.DSSTEP]: '#a2a298', [G.DSWITHER]: '#8a7e5a' });
Object.assign(O, { DS_PILLAR: 2600, DS_TILES: 2601, DS_IDOL: 2602, DS_ALTAR: 2603, DS_CENSER: 2604, DS_MAT: 2605, DS_BELL: 2606, DS_STELE: 2607, DS_WEB: 2608,
  DS_BAMBOO: 2609, GN_DSHERB: 2610, GN_DSBAMBOO: 2611, DS_TEASHED: 2612, DS_TOWER: 2613, DS_FLAG: 2614, DS_INCBENCH: 2615, DS_RACK: 2616, DS_CRACK: 2617,
  DS_HATCH: 2618, DS_HOOF: 2619, DS_BLOCK: 2620, DS_TOLL: 2621, DS_BOOTH: 2622, DS_SAPLING: 2623, DS_STALL: 2624, DS_LADDER: 2625, DS_BOWL: 2626, DS_WITHER: 2627 });
(function () {
  const d = (id, n, b, l, t, mini) => { ODEF[id] = { n, b: !!b, s: false, l: l || 0, t: t || '' }; if (mini) ODEF[id].mini = mini; };
  d(O.DS_PILLAR, '廟柱', 1, 0, '朱漆一片一片翹起來，底下是發黑的木頭。', '#9a3a2a');
  d(O.DS_TILES, '破瓦堆', 0, 0, '屋頂塌下來的瓦，掃成一堆靠在牆角。');
  d(O.DS_IDOL, '神像', 1, 0, '', '#c8c0a8');
  d(O.DS_ALTAR, '供桌', 1, 0, '', '#8a4a2e');
  d(O.DS_CENSER, '香爐', 1, 0, '', '#7a6a4a');
  d(O.DS_MAT, '蒲團', 0, 0, '草編的蒲團，膝蓋的地方磨得發亮。');
  d(O.DS_BELL, '鐘', 1, 0, '', '#6a7a6a');
  d(O.DS_STELE, '廟碑', 1, 0, '', '#a8a898');
  d(O.DS_WEB, '蛛網', 0, 0, '牆角一張大蛛網，上頭黏著香灰。');
  d(O.DS_BAMBOO, '竹叢', 1, 0, '一叢青竹，竿上有白粉，風一吹沙沙地響。');
  d(O.GN_DSHERB, '香草', 1); d(O.GN_DSBAMBOO, '箭竹', 1);
  d(O.DS_TEASHED, '茶棚', 1, 0, '', '#a8905c');
  d(O.DS_TOWER, '木塔哨', 1, 0, '', '#6a5a40');
  d(O.DS_FLAG, '青龍旗', 1, 0, '青底的旗，繡一條盤著的龍。旗角收得整整齊齊。', '#2e7a78');
  d(O.DS_INCBENCH, '香案', 1, 0, '', '#8a6a44');
  d(O.DS_RACK, '曬香架', 1, 0, '竹架上一排排插著線香在晾，紅腳、青身，滿屋辛香。');
  d(O.DS_CRACK, '龕後的牆', 1, 0, '', '#8a3a2e');
  d(O.DS_HATCH, '地窖口', 0, 0, '', '#6a6458');
  d(O.DS_HOOF, '枯草裡的蹄印', 0, 0, '');
  d(O.DS_BLOCK, '竹柵', 1, 0, '', '#8aa060');
  d(O.DS_TOLL, '稅卡', 1, 0, '', '#c8b088');
  d(O.DS_BOOTH, '兵棚', 1, 0, '', '#8a7a5a');
  d(O.DS_SAPLING, '新栽的樹', 1, 0, '一棵手腕粗的小柏樹，根上的土還是新的，有人澆過水。');
  d(O.DS_STALL, '竹器攤', 1, 0, '', '#a89058');
  d(O.DS_LADDER, '梯子', 0, 0, '', '#e8c45a');
  d(O.DS_BOWL, '血碗', 1, 0, '', '#8a1e1e');
  d(O.DS_WITHER, '枯了的草', 0, 0, '');
})();

/* ---------- 地：先照預設畫，整張往雨後的青綠偏；破石板、石階、枯草自己畫 ---------- */
const DSG = {
  [G.DSFLAG]: ['#6e716a', '#7c7f76', '#8a8c82', '#9a9b90'],
  [G.DSSTEP]: ['#7a7a72', '#8e8e84', '#a2a298', '#b4b4a8'],
  [G.DSWITHER]: ['#6e6244', '#807250', '#94845c', '#a8986a']
};
function dsGround(g) {
  const W = MW * 16, img = g.getImageData(0, 0, W, MH * 16), dd = img.data, col = {}, C = (h) => col[h] || (col[h] = rgb(h));
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) {
    const t = GR[K(tx, ty)], own = DSG[t];
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
      const px = tx * 16 + i, py = ty * 16 + j, o = (py * W + px) * 4;
      if (own) {
        let q;
        if (t === G.DSFLAG) {   // 破石板：一塊一塊錯開的板，縫是暗的、縫裡冒草；有的板裂了
          const row = py >> 3, ox = (row % 2) * 5, cx = ((px + ox) / 10) | 0, ex = (px + ox) % 10, ey = py % 8, hv = h2(cx, row, 2631);
          if (ex === 0 || ey === 0) q = -1; else q = hv < .3 ? 1 : hv < .7 ? 2 : 3;
          if (q > 0 && ex === 1 || q > 0 && ey === 1) q = Math.min(3, q + 1);
          if (q > 0 && hv > .85 && Math.abs(ex - ey - 2) < 1) q = 0;   // 裂紋
          const c = q < 0 ? (h2(px, py, 2632) < .5 ? '#4f8a3e' : '#3e6a34') : own[q], v = C(c);
          dd[o] = v[0]; dd[o + 1] = v[1]; dd[o + 2] = v[2]; dd[o + 3] = 255;
          continue;
        }
        if (t === G.DSSTEP) {   // 石階：一級一級橫的，前緣亮、下一級的影子暗
          const ey = py % 6; q = ey === 0 ? 3 : ey === 5 ? 0 : ey === 4 ? 1 : 2;
          if (h2(px >> 2, py, 2633) > .9) q = Math.max(0, q - 1);
          const v = C(own[q]); dd[o] = v[0]; dd[o + 1] = v[1]; dd[o + 2] = v[2]; dd[o + 3] = 255; continue;
        }
        // 枯草：一條灰黃的死草，跟旁邊的草地咬在一起
        const n = vnoise(px / 3, py / 3, 2634); q = n < .3 ? 0 : n < .55 ? 1 : n < .8 ? 2 : 3;
        const e = Math.min(i, j, 15 - i, 15 - j), nb = (dx, dy) => GR[K(clamp(tx + dx, 0, MW - 1), clamp(ty + dy, 0, MH - 1))] === t;
        const edge = (i < 4 && !nb(-1, 0)) || (i > 11 && !nb(1, 0)) || (j < 4 && !nb(0, -1)) || (j > 11 && !nb(0, 1));
        if (edge && h2(px, py, 2635) < .45 + e * .08) q = -1;   // 邊上一撮一撮留著綠草
        const v = C(q < 0 ? (h2(px, py, 2636) < .5 ? '#4f8745' : '#5f9a50') : own[q]); dd[o] = v[0]; dd[o + 1] = v[1]; dd[o + 2] = v[2]; dd[o + 3] = 255; continue;
      }
      if (SEASON === 3 || BIN[K(tx, ty)] >= 0) continue;
      if (t === G.GRASS || t === G.DGRASS) {   // 雨後的山：草往青綠偏一點，山腰（北半邊）再暗一點
        const f = .16, hill = clamp((40 - ty) / 40, 0, 1) * .1;
        dd[o] = dd[o] * (1 - f - hill); dd[o + 1] = Math.min(255, dd[o + 1] * (1 + f * .4) * (1 - hill)); dd[o + 2] = Math.min(255, dd[o + 2] * (1 + f * .6) * (1 - hill * .5));
      }
    }
  }
  g.putImageData(img, 0, 0);
  // 破石板上的青苔點、石階兩頭的草
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) {
    const t = GR[K(tx, ty)], px = tx * 16, py = ty * 16, H = (i) => h2(tx, ty, 2640 + i);
    if (t === G.DSFLAG && H(0) < .3) { const x = px + 2 + (H(1) * 11 | 0), y = py + 2 + (H(2) * 11 | 0); R(g, '#5a8a48', x, y, 2, 1); R(g, '#76a85a', x + 1, y - 1, 1, 1); }
    if (t === G.DSFLAG && SEASON === 3 && H(3) < .5) R(g, '#e4e8ec', px + (H(4) * 10 | 0), py + (H(5) * 12 | 0), 5, 2);
    if (t === G.DSSTEP) for (const x of [0, 15]) if (GR[K(tx + (x ? 1 : -1), ty)] !== G.DSSTEP) for (let y = 1; y < 16; y += 3) R(g, SEASON === 3 ? '#dfe4e8' : '#4f8a3e', px + x, py + y, 1, 2);
    if (t === G.DSWITHER && H(6) < .25) { const x = px + 2 + (H(7) * 11 | 0), y = py + 3 + (H(8) * 10 | 0); R(g, '#5a5038', x, y, 1, 3); R(g, '#5a5038', x + 2, y + 1, 1, 2); }
  }
}

/* ---------- 物件 ---------- */
function buildMiaoqunSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(12,18,14,.22)', x + 1, y, w - 2, 1); R(g, 'rgba(12,18,14,.28)', x, y + 1, w, 1); };
  const STONE = ['#5a5c56', '#7a7c74', '#9a9c92', '#b8b8ac'], RED = ['#6a2418', '#9a3a2a', '#b8503a', '#d06a4e'], WOOD = ['#4a3424', '#6a4a30', '#86603e', '#a07a52'];
  const DUST = '#a8a090', WEB = 'rgba(230,230,224,.7)';
  // 廟柱：朱漆剝落，底下一塊石礎
  defObj(O.DS_PILLAR, 16, 30, 3, 1, (g, v) => {
    shadow(g, 2, 28, 12);
    R(g, OUT, 2, 24, 12, 6); R(g, STONE[1], 3, 25, 10, 4); R(g, STONE[2], 3, 25, 10, 1); R(g, STONE[0], 3, 28, 10, 1);
    R(g, OUT, 4, 0, 8, 25); R(g, RED[1], 5, 0, 6, 25); R(g, RED[2], 5, 0, 2, 25); R(g, RED[0], 10, 0, 1, 25);
    for (let i = 0; i < 7 + v * 3; i++) { const y = 1 + (h2(i, v, 2650) * 22 | 0), x = 5 + (h2(i, v, 2651) * 5 | 0); R(g, '#3a2a20', x, y, 1 + (i % 2), 2); R(g, '#c8b89a', x, y - 1, 1, 1); }
  });
  // 破瓦堆：一疊灰瓦，有的碎成片
  defObj(O.DS_TILES, 16, 12, 3, 1, (g, v) => {
    shadow(g, 1, 10, 14);
    for (let i = 0; i < 6; i++) { const x = 1 + (h2(i, v, 2652) * 10 | 0), y = 3 + (h2(i, v, 2653) * 6 | 0); R(g, OUT, x - 1, y - 1, 6, 4); R(g, '#5a6068', x, y, 4, 2); R(g, '#7a8088', x, y, 4, 1); R(g, '#3e444c', x + 3, y + 1, 1, 1); }
    if (v === 2) { R(g, '#4f8a3e', 3, 8, 1, 2); R(g, '#4f8a3e', 11, 7, 1, 3); }
  });
  // 神像：坐在石座上的泥塑。0 擦得發亮（金面、紅袍），1 積灰結網、顏色褪了，2 座空了（只剩一圈印子與碎泥）
  defObj(O.DS_IDOL, 16, 30, 3, 1, (g, v) => {
    shadow(g, 1, 28, 14);
    R(g, OUT, 1, 21, 14, 8); R(g, STONE[1], 2, 22, 12, 6); R(g, STONE[2], 2, 22, 12, 1); R(g, STONE[0], 2, 27, 12, 1);   // 石座
    if (v === 2) { R(g, '#3a3428', 4, 20, 8, 2); R(g, '#8a7a5a', 3, 20, 2, 1); R(g, '#8a7a5a', 11, 19, 2, 2); R(g, '#6a5a44', 6, 18, 1, 2); return; }
    const robe = v ? ['#5a4a42', '#7a6458', '#8a7466'] : RED, face = v ? ['#8a8070', '#a89a84'] : ['#b8862a', '#e8c050'];
    R(g, OUT, 2, 10, 12, 12); R(g, robe[1], 3, 11, 10, 10); R(g, robe[2], 3, 11, 3, 10); R(g, robe[0], 11, 12, 2, 9);   // 身
    R(g, OUT, 4, 19, 8, 3); R(g, robe[0], 5, 19, 6, 2);   // 盤腿
    R(g, OUT, 4, 2, 8, 9); R(g, face[0], 5, 3, 6, 7); R(g, face[1], 5, 3, 3, 5);   // 頭
    R(g, OUT, 3, 1, 10, 2); R(g, v ? '#5a5048' : '#2a2a3a', 4, 0, 8, 2);   // 冠
    R(g, OUT, 6, 6, 1, 1); R(g, OUT, 9, 6, 1, 1); R(g, v ? '#6a6050' : '#8a5a1a', 7, 8, 2, 1);
    R(g, OUT, 7, 13, 2, 5); R(g, face[1], 7, 14, 2, 3);   // 合掌
    if (!v) { R(g, '#fff6c8', 6, 3, 1, 2); R(g, '#fff6c8', 4, 12, 1, 3); }   // 擦亮的光
    else { R(g, DUST, 4, 2, 8, 1); R(g, DUST, 3, 10, 10, 1); for (let i = 0; i < 5; i++) R(g, WEB, 12 - i, 1 + i * 2, 1, 1); R(g, WEB, 13, 1, 1, 9); }
  });
  // 供桌（兩格寬）：0 擺著供果、清水、燭；1 積了厚灰，空的
  defObj(O.DS_ALTAR, 32, 18, 2, 1, (g, v) => {
    shadow(g, 1, 16, 30);
    R(g, OUT, 1, 5, 30, 12); R(g, WOOD[0], 2, 6, 28, 10); R(g, RED[v ? 0 : 1], 2, 6, 28, 3); R(g, RED[2], 2, 6, 28, 1);
    R(g, WOOD[1], 3, 9, 26, 6); R(g, WOOD[0], 3, 13, 26, 1); for (const x of [4, 15, 26]) R(g, WOOD[2], x, 10, 2, 2);
    if (v) { R(g, DUST, 2, 5, 28, 2); R(g, '#c8c0ae', 6, 5, 9, 1); R(g, '#8a8070', 20, 4, 3, 2); return; }
    R(g, OUT, 4, 0, 7, 6); R(g, '#c84a3a', 5, 1, 2, 2); R(g, '#e0a040', 7, 2, 2, 2); R(g, '#c84a3a', 6, 3, 3, 2); R(g, '#e8e0d0', 4, 5, 7, 1);   // 供果
    R(g, OUT, 21, 1, 6, 5); R(g, '#d8d0c0', 22, 2, 4, 3); R(g, '#8ab8d8', 22, 2, 4, 1);   // 清水碗
    R(g, '#f0e8d8', 14, 1, 2, 4); R(g, '#ff9a3a', 14, 0, 2, 1);
  });
  // 香爐：三足銅爐。0 插著香、冒一縷煙（兩格動），1 冷的，2 冷的、積灰
  defObj(O.DS_CENSER, 16, 22, 3, 2, (g, v, f) => {
    shadow(g, 2, 20, 12);
    R(g, OUT, 3, 18, 2, 3); R(g, OUT, 11, 18, 2, 3); R(g, '#4a3e2a', 4, 18, 1, 2); R(g, '#4a3e2a', 11, 18, 1, 2);
    R(g, OUT, 1, 11, 14, 9); R(g, '#6a5a3a', 2, 12, 12, 7); R(g, '#8a7a4a', 2, 12, 4, 6); R(g, '#4a3e2a', 11, 13, 3, 6);
    R(g, OUT, 0, 10, 16, 3); R(g, '#9a8a5a', 1, 11, 14, 1); R(g, OUT, 0, 9, 2, 2); R(g, OUT, 14, 9, 2, 2);
    if (v === 2) { R(g, DUST, 2, 10, 12, 1); return; }
    if (v === 1) { R(g, '#5a5048', 5, 10, 6, 1); for (const x of [6, 9]) R(g, '#6a3a2a', x, 7, 1, 3); return; }
    for (const x of [5, 8, 11]) { R(g, '#6a3a2a', x, 2, 1, 8); R(g, '#ff8a2a', x, 2, 1, 1); R(g, '#ffd27a', x, 1, 1, 1); }
    const sx = f ? 9 : 8; R(g, 'rgba(230,230,240,.55)', sx, 0, 1, 1);
  });
  // 蒲團
  defObj(O.DS_MAT, 16, 10, 2, 1, (g, v) => { R(g, OUT, 2, 2, 12, 7); R(g, v ? '#8a7e60' : '#b89a5a', 3, 3, 10, 5); R(g, v ? '#9a8e70' : '#d0b46a', 3, 3, 10, 2); R(g, v ? '#6a6048' : '#8a6e3a', 5, 5, 6, 1); if (v) R(g, DUST, 3, 3, 10, 1); });
  // 鐘：0 吊在木架上的青銅鐘；1 鐘樓倒了，鐘歪在地上長草
  defObj(O.DS_BELL, 16, 30, 2, 1, (g, v) => {
    shadow(g, 1, 28, 14);
    const bell = (x, y) => { R(g, OUT, x, y, 10, 12); R(g, '#4a6a5a', x + 1, y + 1, 8, 10); R(g, '#6a8a72', x + 1, y + 1, 3, 9); R(g, '#3a4e42', x + 7, y + 2, 2, 9); R(g, OUT, x - 1, y + 10, 12, 2); R(g, '#5a7a66', x, y + 10, 10, 1); R(g, '#a8b890', x + 4, y + 4, 2, 2); };
    if (v) { bell(3, 15); R(g, '#4f8a3e', 1, 26, 2, 2); R(g, '#4f8a3e', 13, 25, 2, 3); R(g, OUT, 0, 13, 16, 2); R(g, WOOD[1], 0, 13, 9, 1); R(g, WOOD[0], 10, 13, 6, 1); return; }
    R(g, OUT, 0, 0, 2, 29); R(g, OUT, 14, 0, 2, 29); R(g, WOOD[2], 0, 1, 1, 27); R(g, WOOD[2], 14, 1, 1, 27);
    R(g, OUT, 0, 0, 16, 3); R(g, WOOD[1], 1, 1, 14, 1); R(g, OUT, 7, 3, 2, 3);
    bell(3, 6);
  });
  // 廟碑：一塊青石，頂上刻兩個地支
  defObj(O.DS_STELE, 16, 24, 1, 1, (g) => {
    shadow(g, 2, 22, 12);
    R(g, OUT, 3, 2, 10, 21); R(g, STONE[1], 4, 3, 8, 19); R(g, STONE[2], 4, 3, 3, 18); R(g, STONE[0], 11, 4, 1, 18);
    R(g, OUT, 2, 19, 12, 4); R(g, STONE[0], 3, 20, 10, 2);
    for (let y = 6; y < 17; y += 3) R(g, '#4a4c46', 6, y, 4, 1);
    R(g, '#4f8a3e', 4, 18, 2, 1);
  });
  // 蛛網：牆角斜拉的一張網
  defObj(O.DS_WEB, 16, 16, 2, 1, (g, v) => {
    if (v) return;   // 掃過了
    for (let i = 0; i < 14; i++) { R(g, WEB, i, 0, 1, 1); R(g, WEB, 0, i, 1, 1); R(g, WEB, i >> 1, i >> 1, 1, 1); }
    for (const r of [4, 8, 12]) for (let a = 0; a <= r; a++) R(g, 'rgba(230,230,224,.5)', a, r - a, 1, 1);
    R(g, '#2a2a2a', 6, 5, 2, 2);
  });
  // 竹叢：幾根青竹，節是白的，竿頂一蓬葉
  defObj(O.DS_BAMBOO, 16, 34, 3, 1, (g, v) => {
    shadow(g, 1, 32, 14);
    const stems = [[2, 30], [6, 33], [10, 29], [13, 31]].slice(v === 2 ? 1 : 0);
    for (const [x, h] of stems) { const y0 = 33 - h; R(g, OUT, x - 1, y0, 3, h); R(g, '#4a8a4a', x, y0, 1, h); for (let y = y0 + 3; y < 32; y += 5 + (x % 2)) { R(g, '#c8d8a8', x, y, 1, 1); R(g, OUT, x - 1, y + 1, 3, 1); } }
    const leaf = SEASON === 2 ? ['#5a7a3a', '#7a9a4a', '#a8a85a'] : ['#2e6a34', '#3e8a40', '#62a852'];
    for (let i = 0; i < 26; i++) { const x = (h2(i, v, 2654) * 15) | 0, y = (h2(i, v, 2655) * 14) | 0, c = leaf[(h2(i, v, 2656) * 3) | 0]; R(g, OUT, x, y + 1, 3, 1); R(g, c, x, y, 3, 1); R(g, c, x + 1, y + 1, 1, 1); }
    if (SEASON === 3) for (let i = 0; i < 8; i++) R(g, '#eef2f4', (h2(i, v, 2657) * 14) | 0, (h2(i, v, 2658) * 10) | 0, 3, 1);
  });
  // 香草：細長的一叢，葉帶紫紅的穗；採過只剩短莖
  defObj(O.GN_DSHERB, 16, 20, 2, 1, (g, v) => {
    shadow(g, 3, 18, 10);
    if (v) { for (const x of [5, 8, 11]) { R(g, OUT, x - 1, 14, 3, 5); R(g, '#5a7a3a', x, 15, 1, 4); } return; }
    for (let i = 0; i < 6; i++) { const x = 3 + i * 2, h = 10 + (i % 3) * 3; R(g, OUT, x - 1, 19 - h, 3, h); R(g, '#4a7a3a', x, 19 - h, 1, h); R(g, '#7aa852', x, 20 - h, 1, h - 4); R(g, OUT, x - 1, 17 - h, 3, 3); R(g, i % 2 ? '#a85a8a' : '#c87aa8', x, 17 - h, 1, 2); }
  });
  // 箭竹：細細的一排竹，竿直；砍過只剩幾截斜口
  defObj(O.GN_DSBAMBOO, 16, 30, 2, 1, (g, v) => {
    shadow(g, 1, 28, 14);
    for (const x of [2, 5, 8, 11, 14]) {
      const h = v ? 4 + (x % 3) : 22 + (x * 7) % 6, y0 = 29 - h;
      R(g, OUT, x - 1, y0, 3, h); R(g, '#6a9a4a', x, y0, 1, h); for (let y = y0 + 3; y < 28; y += 4) R(g, '#c8d8a0', x, y, 1, 1);
      if (v) R(g, '#e8d8a0', x, y0, 1, 1); else { R(g, '#3e8a40', x - 2, y0 + 2, 2, 1); R(g, '#3e8a40', x + 1, y0 + 4, 2, 1); }
    }
  });
  // 茶棚（兩格寬）：四根竹柱撐一片竹簾，底下一張桌、一把大茶壺
  defObj(O.DS_TEASHED, 32, 30, 1, 1, (g) => {
    shadow(g, 1, 28, 30);
    for (const x of [1, 29]) { R(g, OUT, x, 6, 2, 23); R(g, '#7a9a50', x, 7, 1, 21); }
    R(g, OUT, 0, 2, 32, 7); for (let x = 1; x < 31; x++) R(g, x % 2 ? '#c8b070' : '#a89058', x, 3, 1, 5); R(g, '#e0c888', 1, 3, 30, 1);
    R(g, OUT, 6, 18, 20, 4); R(g, WOOD[2], 7, 19, 18, 2); R(g, OUT, 8, 22, 2, 6); R(g, OUT, 22, 22, 2, 6);
    R(g, OUT, 12, 12, 8, 7); R(g, '#3a3a3a', 13, 13, 6, 5); R(g, '#5a5a5a', 13, 13, 2, 4); R(g, OUT, 19, 14, 3, 2);
    R(g, 'rgba(240,240,240,.5)', 15, 9, 1, 3);
    R(g, OUT, 24, 10, 6, 3); R(g, '#c83a2a', 25, 11, 4, 1);   // 旗招「茶」
  });
  // 木塔哨（兩格寬）：四腳木塔，頂上一圈欄杆
  defObj(O.DS_TOWER, 32, 44, 1, 1, (g) => {
    shadow(g, 3, 42, 26);
    for (const [x0, x1] of [[5, 9], [26, 22]]) for (let y = 14; y < 42; y++) { const x = Math.round(x0 + (x1 - x0) * (y - 14) / 28 * -1 + (x1 - x0) * 0); R(g, OUT, x - 1 + (x0 < 16 ? -((y - 14) / 7 | 0) : ((y - 14) / 7 | 0)), y, 3, 1); R(g, WOOD[2], x + (x0 < 16 ? -((y - 14) / 7 | 0) : ((y - 14) / 7 | 0)), y, 1, 1); }
    for (const y of [24, 34]) { R(g, OUT, 4, y, 24, 2); R(g, WOOD[1], 4, y, 24, 1); }
    R(g, OUT, 2, 8, 28, 8); R(g, WOOD[1], 3, 9, 26, 6); R(g, WOOD[2], 3, 9, 26, 1); for (let x = 4; x < 28; x += 4) R(g, WOOD[0], x, 10, 1, 5);
    R(g, OUT, 2, 4, 2, 5); R(g, OUT, 28, 4, 2, 5); R(g, OUT, 2, 3, 28, 2); R(g, WOOD[2], 3, 3, 26, 1);
    R(g, OUT, 15, 0, 1, 8); R(g, '#2e7a78', 16, 0, 7, 4); R(g, '#e8e0a0', 18, 1, 2, 1);
  });
  // 青龍旗
  defObj(O.DS_FLAG, 16, 34, 2, 2, (g, v, f) => {
    shadow(g, 3, 32, 8); R(g, OUT, 4, 0, 2, 33); R(g, WOOD[2], 4, 1, 1, 31);
    const w = f ? 1 : 0; R(g, OUT, 6, 2, 10, 13); R(g, '#2e7a78', 6, 3, 9 - w, 11); R(g, '#3e9a94', 6, 3, 3, 11); R(g, '#1e5a58', 14 - w, 4, 1, 10);
    R(g, '#e8d890', 9, 6, 3, 1); R(g, '#e8d890', 11, 7, 1, 2); R(g, '#e8d890', 9, 9, 3, 1); R(g, '#e8d890', 8, 10, 1, 2);   // 盤龍
  });
  // 香案（兩格寬）：做香的長桌：一盆香泥、一排竹芯、搓好的香
  defObj(O.DS_INCBENCH, 32, 20, 1, 1, (g) => {
    shadow(g, 1, 18, 30);
    R(g, OUT, 1, 6, 30, 7); R(g, WOOD[2], 2, 7, 28, 5); R(g, WOOD[3], 2, 7, 28, 1); for (const x of [3, 27]) { R(g, OUT, x, 13, 2, 6); R(g, WOOD[0], x, 13, 1, 5); }
    R(g, OUT, 3, 2, 9, 6); R(g, '#6a5a4a', 4, 3, 7, 4); R(g, '#8a5a3a', 5, 3, 5, 2);   // 香泥盆
    for (let x = 14; x < 22; x++) { R(g, '#d8c890', x, 4, 1, 4); }   // 竹芯
    for (let x = 23; x < 29; x++) { R(g, '#3a6a4a', x, 5, 1, 3); R(g, '#b83a2a', x, 8, 1, 1); }   // 搓好的香
  });
  // 曬香架
  defObj(O.DS_RACK, 16, 28, 1, 1, (g) => {
    shadow(g, 0, 26, 16); for (const x of [0, 14]) { R(g, OUT, x, 2, 2, 25); R(g, '#9a9a62', x, 3, 1, 23); }
    for (const y of [6, 16]) { R(g, OUT, 0, y, 16, 2); R(g, '#a8a870', 1, y, 14, 1); for (let x = 2; x < 14; x++) { R(g, x % 2 ? '#3a6a4a' : '#4a7a5a', x, y - 6, 1, 6); R(g, '#b83a2a', x, y - 1, 1, 1); } }
  });
  // 龕後的牆：0 磚上一片新鑿的白痕，地上一撮新鮮的碎石；1 補過了（灰泥抹平、貼一張封條）
  defObj(O.DS_CRACK, 16, 28, 2, 1, (g, v) => {
    R(g, OUT, 0, 0, 16, 28); R(g, '#8a7a6a', 1, 1, 14, 26);
    for (let y = 1; y < 27; y += 4) for (let x = (y % 8 ? 1 : 4); x < 15; x += 6) { R(g, '#6a5a4a', x, y + 3, 5, 1); R(g, '#6a5a4a', x + 5, y, 1, 4); }
    R(g, RED[1], 1, 1, 14, 3); R(g, RED[0], 1, 4, 14, 1);
    if (v) { R(g, '#c8c0b0', 4, 10, 8, 9); R(g, '#e8e0c8', 6, 9, 3, 12); R(g, '#c83a2a', 7, 12, 1, 6); return; }
    R(g, '#2a221c', 5, 11, 6, 8); R(g, '#e0d8c8', 4, 10, 8, 1); R(g, '#e0d8c8', 4, 10, 1, 9); R(g, '#e0d8c8', 11, 12, 1, 6);
    for (const [x, y] of [[3, 20], [6, 21], [10, 20], [12, 22]]) R(g, '#d8d0c0', x, y, 1, 1);
    R(g, '#c8c0b0', 2, 25, 12, 2); R(g, '#e8e0d0', 4, 24, 3, 1);
  });
  // 地窖口：石板蓋著，板縫透出暗紅；1 封死了（壓了石頭、貼了封條）
  defObj(O.DS_HATCH, 16, 14, 2, 1, (g, v) => {
    R(g, OUT, 1, 1, 14, 12); R(g, STONE[1], 2, 2, 12, 10); R(g, STONE[2], 2, 2, 12, 1); R(g, STONE[0], 2, 11, 12, 1);
    if (v) { R(g, OUT, 5, 3, 7, 6); R(g, STONE[2], 6, 4, 5, 4); R(g, '#e8e0c8', 2, 6, 12, 2); R(g, '#c83a2a', 7, 6, 2, 2); return; }
    R(g, '#5a1a14', 2, 6, 12, 1); R(g, '#8a2a1e', 6, 6, 4, 1); R(g, OUT, 3, 8, 2, 2);
  });
  // 蹄印：枯草裡一行牛蹄，蹄印邊上的草也是黑的
  defObj(O.DS_HOOF, 16, 16, 2, 1, (g, v) => { for (const [x, y] of v ? [[3, 9], [9, 3]] : [[3, 3], [9, 9]]) { R(g, '#2a241a', x, y, 2, 3); R(g, '#2a241a', x + 3, y, 2, 3); R(g, '#4a3e2a', x - 1, y + 3, 7, 1); } });
  // 竹柵：山道口橫著的一道竹柵，綁著一塊木牌
  defObj(O.DS_BLOCK, 16, 26, 1, 1, (g) => {
    shadow(g, 0, 24, 16);
    for (const x of [1, 5, 9, 13]) { R(g, OUT, x - 1, 4, 3, 21); R(g, '#7a9a4a', x, 5, 1, 19); }
    for (const y of [9, 18]) { R(g, OUT, 0, y, 16, 3); R(g, '#a8b870', 0, y + 1, 16, 1); }
    R(g, OUT, 3, 11, 10, 6); R(g, '#c8b088', 4, 12, 8, 4); R(g, '#3a2a20', 5, 13, 6, 1); R(g, '#3a2a20', 5, 14, 4, 1);
  });
  // 稅卡（兩格寬）：兩根木樁架一根紅白橫木，抬起著、靠在一邊
  defObj(O.DS_TOLL, 32, 24, 1, 1, (g) => {
    shadow(g, 0, 22, 8); shadow(g, 24, 22, 8);
    for (const x of [2, 26]) { R(g, OUT, x, 6, 4, 17); R(g, WOOD[1], x + 1, 7, 2, 15); R(g, WOOD[2], x + 1, 7, 1, 15); }
    for (let i = 0; i < 26; i++) { const x = 4 + i, y = 5 - (i / 5 | 0); R(g, OUT, x, y - 1, 1, 4); R(g, (i / 3 | 0) % 2 ? '#e8e0d0' : '#c83a2a', x, y, 1, 2); }
  });
  // 兵棚：白虎軍的小棚，白布帘
  defObj(O.DS_BOOTH, 16, 26, 1, 1, (g) => {
    shadow(g, 0, 24, 16);
    R(g, OUT, 0, 4, 16, 21); R(g, '#8a7a5a', 1, 5, 14, 19); R(g, '#e0dcd0', 3, 9, 10, 15); R(g, '#c8c4b8', 8, 9, 1, 15);
    R(g, OUT, 0, 2, 16, 4); R(g, '#a89a72', 1, 3, 14, 2); R(g, '#d8d4c8', 4, 5, 8, 3); R(g, '#3a3a3a', 7, 6, 2, 1);
  });
  // 新栽的樹：細柏，根上一圈新土
  defObj(O.DS_SAPLING, 16, 22, 2, 1, (g, v) => {
    R(g, '#5a4632', 3, 19, 10, 2); R(g, '#6a5440', 4, 19, 8, 1);
    R(g, OUT, 7, 10, 2, 10); R(g, WOOD[2], 7, 11, 1, 8);
    blob(g, 8, 8 - v, 4.5, 7 + v, 2659 + v, SEASON === 3 ? ['#2e4a38', '#4a6a54', '#e8eef0', '#ffffff'] : ['#1e4a2e', '#2a6a3a', '#3a8a48', '#5aa85a']);
  });
  // 竹器攤（兩格寬）：竹架上掛竹簍、竹箭一捆捆
  defObj(O.DS_STALL, 32, 26, 1, 1, (g) => {
    shadow(g, 1, 24, 30);
    R(g, OUT, 1, 12, 30, 6); R(g, '#a89058', 2, 13, 28, 4); R(g, '#c8b070', 2, 13, 28, 1); for (const x of [3, 27]) { R(g, OUT, x, 17, 2, 7); R(g, '#7a9a50', x, 17, 1, 6); }
    for (const x of [1, 29]) { R(g, OUT, x, 0, 2, 13); R(g, '#7a9a50', x, 1, 1, 11); } R(g, OUT, 1, 0, 30, 2); R(g, '#9aba6a', 2, 0, 28, 1);
    for (const x of [5, 13]) { R(g, OUT, x, 3, 7, 8); R(g, '#b89a5a', x + 1, 4, 5, 6); for (let y = 5; y < 10; y += 2) R(g, '#8a6e3a', x + 1, y, 5, 1); }   // 竹簍
    for (let x = 20; x < 27; x++) { R(g, '#c8b880', x, 4, 1, 8); R(g, '#e8e0d0', x, 3, 1, 1); } R(g, '#c83a2a', 20, 8, 7, 1);   // 竹箭一捆
  });
  // 梯子（地窖往上）
  defObj(O.DS_LADDER, 16, 16, 1, 1, (g) => { R(g, '#1a1410', 1, 1, 14, 14); for (const x of [3, 11]) R(g, WOOD[2], x, 0, 2, 16); for (let y = 2; y < 16; y += 4) R(g, WOOD[3], 3, y, 10, 1); });
  // 血碗：拜裂教的祭台：一只黑陶碗，碗裡是乾掉的血，碗邊一圈蠟燭頭
  defObj(O.DS_BOWL, 16, 16, 1, 1, (g) => {
    R(g, OUT, 2, 6, 12, 8); R(g, '#2a2420', 3, 7, 10, 6); R(g, '#5a1414', 4, 7, 8, 2); R(g, '#8a1e1e', 5, 7, 4, 1);
    for (const [x, y] of [[0, 10], [14, 10], [7, 14], [7, 3]]) { R(g, '#e8e0c8', x, y, 2, 2); R(g, '#ff9a3a', x, y - 1, 1, 1); }
  });
  // 枯了的草（地上那一條另外畫在地表上，這個是走過去看得到的說明格）
  defObj(O.DS_WITHER, 16, 12, 1, 1, (g) => { for (let i = 0; i < 6; i++) { const x = 2 + i * 2; R(g, '#5a5038', x, 4 + (i % 3), 1, 7); R(g, '#7a6e4e', x + 1, 6, 1, 5); } });
}
{ const BR0 = buildRoadSprites; buildRoadSprites = function () { BR0(); buildMiaoqunSprites(); }; }

/* ---------- 敵人（16×16，朝右）：被棄的神像、從從（六足的犬）、朱獳（狐身魚翼） ---------- */
const DS_SPR = {
  idol: [[
    '................', '.....oooooo.....', '....okkkkkko....', '....oyYyyyyo....', '....oyoyyoyo....', '....oyyyyyyo....', '...oorrrrrroo...',
    '..oRrrrrrrrrRo..', '..oRrrryyrrrRo..', '..oorrryyrrroo..', '...orrrrrrrro...', '...orrrrrrrro...', '...odddoodddo...', '...osso..osso...', '...osso..osso...', '...oooo..oooo...'], [
    '................', '.....oooooo.....', '....okkkkkko....', '....oyYyyyyo....', '....oyoyyoyo....', '....oyyyyyyo....', '...oorrrrrroo...',
    '..oRrrrrrrrrRo..', '..oRrrryyrrrRo..', '..oorrryyrrroo..', '...orrrrrrrro...', '...orrrrrrrro...', '...odddoodddo...', '..osso....osso..', '..osso....osso..', '..oooo....oooo..']],
  cong: [[
    '................', '................', '................', '.............oo.', '...........ooWWo', '..oo.......oWwwo', '.oWwoooooooowewo',
    '.owwwwwwwwwwwwno', '..owwbwwwbwwwoo.', '..owwwwwwwwwwo..', '..ooooooooooooo.', '..ob.ob.ob.ob.o.', '..o..o..o..o..o.', '.oo.oo.oo.oo.oo.', '................', '................'], [
    '................', '................', '................', '.............oo.', '...........ooWWo', '..oo.......oWwwo', '.oWwoooooooowewo',
    '.owwwwwwwwwwwwno', '..owwbwwwbwwwoo.', '..owwwwwwwwwwo..', '..ooooooooooooo.', '..o.bo.bo.bo.b..', '..o..o..o..o..o.', '..oo.oo.oo.oo.o.', '................', '................']],
  zhu: [[
    '................', '................', '..........o...o.', '.........oRo.oRo', '.....ss..oRRoRRo', '....sSSs.orrrrro', '...sSSSssorrerro',
    '.ooosSSsorrrrrno', 'oRRRosssorrrrrro', '.orrrrrrrrrrrro.', '..orrrrrrrrrro..', '..orRoooooorRo..', '..oro......oro..', '..oo.......oo...', '................', '................'], [
    '................', '................', '..........o...o.', '.........oRo.oRo', '..........oRRoRRo', '.....ssssorrrrro', '...sSSSSsorrerro',
    '.ooosSSSorrrrrno', 'oRRRossssrrrrrro', '.orrrrrrrrrrrro.', '..orrrrrrrrrro..', '..orRoooooorRo..', '...oro....oro...', '...oo.....oo....', '................', '................']]
};
const DS_PAL = {
  idol: { o: OUT, k: '#3a3a42', y: '#a89a7a', Y: '#d8ccaa', r: '#8a6a5a', R: '#a8887a', d: '#6a5a4e', s: '#7a7c74' },
  cong: { o: OUT, w: '#d8c8a8', W: '#f0e6cc', b: '#a8946a', e: '#2a1a10', n: '#3a2a22' },
  zhu: { o: OUT, r: '#c8682a', R: '#e8a050', e: '#1a1410', n: '#2a1a14', s: '#4a8aa8', S: '#8ac8e0' }
};
const DS_SPRC = {};
function dsSprite(id, now) {
  const fs = DS_SPR[id], f = fs.length > 1 ? ((now / 420) | 0) % fs.length : 0, key = id + f;
  if (!DS_SPRC[key]) { const [c, g] = mkc(16, 16); PX(g, fs[f].map(r => r.slice(0, 16)), DS_PAL[id], 0, 0); DS_SPRC[key] = c; }
  return DS_SPRC[key];
}
Object.assign(FOE_SPR, { ds_idol: { ds: 'idol' }, ds_cong: { ds: 'cong' }, ds_zhuru: { ds: 'zhu' },
  ds_thief: { head: 'band', hair: '#2a2622', skin: 2, body: 'tunic', cloth: '#5a4a3a', pants: '#3a3430', mask: 1 } });
{ const CS0 = charSprite; charSprite = function (look, back) { return look && look.ds ? dsSprite(look.ds, performance.now()) : CS0(look, back); }; }

/* ---------- 物品圖示（16×16；字母照舊版 SHL_ICONS 的調色盤，icons_fix.js fixPX） ---------- */
Object.assign(ICON_FIX, {
  // 香草：一把紮起來的細葉，穗是紫紅的
  ds_herb: ['................', '...p..P...p.....', '..pP.pPp.pP.....', '..lp.Plp.pl..P..', '...l..l..l..pP..', '..kl.kl.kl.kpl..', '..klLklLklLk.l..', '...kLlkLlkLlkl..', '....kLlLlLlLk...', '.....kllLllk....', '......rrrr......', '......kllk......', '......kllk......', '.....kl..lk.....', '....kl....lk....', '................'],
  // 箭竹：三根細竹竿，白節
  ds_bamboo: ['............kl..', '...........klk..', '..........klk...', '.....kl..klk.kl.', '....klk.kLk.klk.', '....kWk.kWk.kWk.', '...klk.klk.klk..', '...kLk.kLk.kLk..', '..klk.klk.klk...', '..kWk.kWk.kWk...', '.klk.klk.klk....', '.kLk.kLk.kLk....', 'klk.klk.klk.....', 'kWk.kWk.kWk.....', 'kk..kk..kk......', '................'],
  // 竹箭：一捆竹箭，紅繩綁著，白羽
  ds_arrow: ['..W.W.W.W.......', '..WwWwWwW.......', '..wtwtwtw.......', '...t.t.t.t......', '...t.t.t.t......', '...rrrrrrr......', '....t.t.t.t.....', '....t.t.t.t.....', '.....t.t.t.t....', '.....rrrrrrr....', '......t.t.t.t...', '......t.t.t.t...', '.......3.3.3.3..', '.......4.4.4.4..', '........3.3.3.3.', '................'],
  // 東山線香：一束青身紅腳的香，香頭點著
  ds_xiang: ['.......F........', '......fFf.......', '.......f.f......', '.....gg.f.......', '....gGggg.......', '....gGgjg.......', '....gGgjg.......', '....gGgjg.......', '....gGgjg.......', '....gGgjg.......', '....gGgjg.......', '....rrrrr.......', '....rRrdr.......', '....rRrdr.......', '....rrrrr.......', '................'],
  // 沉山香：一只紙盒裝的上品香，盒上一道金籤
  ds_xiang2: ['................', '...F...F........', '...f...f........', '..jgj.jgj.......', '..jGj.jGj.......', '.nnnnnnnnnnnn...', '.nBBBBBBBBBBn...', '.nBByYYyBBBBn...', '.nBByYYyBBBBn...', '.nBByooyBBBBn...', '.nBByYYyBBBBn...', '.nBBBBBBBBBBn...', '.nbbbbbbbbbbn...', '.nnnnnnnnnnnn...', '................', '................'],
  // 神牌：一塊朱漆木牌，金字，頂上兩耳
  ds_tablet: ['................', '....dd....dd....', '....drddddrd....', '.....drrrrd.....', '....dRrrrrrd....', '....dRryyrrd....', '....dRrrrrrd....', '....dRryyrrd....', '....dRrrrrrd....', '....dRryyrrd....', '....dRrrrrrd....', '....dddddddd....', '...nbbbbbbbbn...', '...nBBBBBBBBn...', '...nnnnnnnnnn...', '................'],
  // 祭餅：圓餅，上面壓一個紅印
  ds_cake: ['................', '................', '.....nnnnnn.....', '...nnBBBBBBnn...', '..nBBttttttBBn..', '..nBttttttttBn..', '.nBttrrrrrrtBBn.', '.nBttrRrrRrttBn.', '.nBttrrRRrrttBn.', '.nBttrrrrrrttbn.', '..nBttttttttbn..', '..nbBttttttbbn..', '...nnbbbbbbnn...', '.....nnnnnn.....', '................', '................'],
  // 青龍傷藥：一只青瓷小瓶，塞子是紅布，瓶身一條龍紋
  ds_salve: ['................', '......rRr.......', '......rrr.......', '.......j........', '......jgj.......', '.....jgGgj......', '....jgGGggj.....', '...jgGGgggjj....', '...jgGYgggjj....', '...jgYgYggjj....', '...jgggYggjj....', '...jgggggggj....', '....jgggggj.....', '.....jjjjj......', '................', '................']
});

/* ---------- 畫面特效：白霧貼著山腰慢慢飄；有香火的香爐一縷煙，夜裡一點橘紅 ---------- */
function dsFx(now, x0, y0, x1, y1, na, post) {
  if (!post) {
    const span = MW * 16 + 400, wet = /fog|rain/.test(wxHere()) ? 1.5 : 1;
    for (let i = 0; i < 22; i++) {   // 山腰的雲：扁長的白團，北半邊多
      const r = 60 + h2(i, 4, 2670) * 70, wy = 4 + h2(i, 3, 2670) * 44, cx = ((h2(i, 1, 2670) * span + now * (.003 + h2(i, 2, 2670) * .004)) % span) - 200 - camx, cy = wy * 16 + Math.sin(now / 9000 + i) * 8 - camy;
      if (cx < -r * 2.4 || cx > VW + r * 2.4 || cy < -r || cy > VH + r) continue;
      const a = (.06 + (1 - wy / 48) * .06) * wet * (1 - na * .5);
      vg.save(); vg.translate(cx, cy); vg.scale(2.4, .45); const gr = vg.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, `rgba(236,242,240,${a})`); gr.addColorStop(1, 'rgba(236,242,240,0)'); vg.fillStyle = gr; vg.fillRect(-r, -r, r * 2, r * 2); vg.restore();
    }
    return;
  }
  // 香爐的煙與夜裡的香頭
  for (let y = Math.max(0, y0); y <= Math.min(MH - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(MW - 1, x1); x++) {
    const k = K(x, y); if (OB[k] !== O.DS_CENSER || variantOf(O.DS_CENSER, x, y, k) !== 0) continue;
    const sx = x * 16 + 8 - camx, sy = y * 16 - 6 - camy;
    for (let i = 0; i < 6; i++) { const t = ((now / 1800 + i / 6) % 1), a = (1 - t) * .35; R(vg, `rgba(230,232,236,${a})`, Math.round(sx + Math.sin(t * 6 + i) * 2 + t * 3), Math.round(sy - t * 18), 1, 2); }
    if (na > .2) { vg.globalCompositeOperation = 'lighter'; const gr = vg.createRadialGradient(sx, sy + 4, 0, sx, sy + 4, 9); gr.addColorStop(0, `rgba(255,150,60,${.45 * na})`); gr.addColorStop(1, 'rgba(255,150,60,0)'); vg.fillStyle = gr; vg.fillRect(sx - 9, sy - 5, 18, 18); vg.globalCompositeOperation = 'source-over'; }
  }
}
