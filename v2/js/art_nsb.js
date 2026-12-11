'use strict';
/* V2-UC 南山南半（鎮南城、招搖鎮）的畫：兩座地城（沉船灣、私銅地道）的地與牆、物件，節慶與事件的佈置，七種敵人、物品圖示。
 * 物件 6200–6299；地 330–344（G）。玩法在 nsb_dun.js、nsb_fest.js、nsb_evt.js。 */
Object.assign(G, { NSB_DECK: 330, NSB_FLOOD: 331, NSB_TUN: 332, NSB_TUNR: 333, NSB_WET: 334 });
GC[G.NSB_DECK] = '#6a5038'; GC[G.NSB_FLOOD] = '#1c3a5a'; GC[G.NSB_TUN] = '#7a3a24'; GC[G.NSB_TUNR] = '#8a4a30'; GC[G.NSB_WET] = '#4a5a50';
Object.assign(O, {
  NSB_WRECK: 6200, NSB_TIDEP: 6201, NSB_MAST: 6202, NSB_HATCH: 6203, NSB_WELL: 6204, NSB_LADDER: 6205, NSB_GRATE: 6206, NSB_UP: 6207, NSB_DN: 6208,
  NSB_BARN: 6209, NSB_CARGO: 6210, NSB_SHAFT: 6211, NSB_KEG: 6212, NSB_WIRE: 6213, NSB_MARK: 6214, NSB_PROP: 6215, NSB_FUSE: 6216, NSB_COPPER: 6217,
  NSB_RIDDLE: 6220, NSB_SKYT: 6221, NSB_ALTAR: 6222, NSB_DRUM: 6223, NSB_FLAGS: 6224, NSB_DBOAT: 6225, NSB_INCENSE: 6226, NSB_ROPE: 6227, NSB_AUCT: 6228,
  NSB_BIGSHIP: 6230, NSB_PSHIP: 6231, NSB_CHECK: 6232, NSB_BURNT: 6233, NSB_GULL: 6234
});
(function () {
  const d = (id, n, b, l, t, mini) => { ODEF[id] = { n, b: !!b, s: false, l: l || 0, t: t || '' }; if (mini) ODEF[id].mini = mini; };
  d(O.NSB_WRECK, '擱淺的沉船', 1, 0, '', '#8a6a44'); d(O.NSB_TIDEP, '潮牌', 1, 0, '', '#c8b890'); d(O.NSB_MAST, '斷桅', 1, 0, '半截桅杆斜插在水裡，掛著爛帆。', '#6a5038');
  d(O.NSB_HATCH, '攤後的木板', 1, 0, '', '#5a3a24'); d(O.NSB_WELL, '枯井', 1, 0, '', '#6a6460'); d(O.NSB_LADDER, '往上的梯子', 1, 2, '', '#e8c45a'); d(O.NSB_GRATE, '鐵格蓋', 1, 0, '', '#4a4a52');
  d(O.NSB_UP, '出口', 0, 2, '', '#e8c45a'); d(O.NSB_DN, '往下', 0, 0, '', '#e8c45a');
  d(O.NSB_BARN, '藤壺', 1, 0, '船板上結了厚厚一層藤壺，殼口一開一合。', '#8a9a90'); d(O.NSB_CARGO, '沉貨', 1, 0, '泡爛的貨箱，箱上的封條早就看不清了。', '#7a5a3a');
  d(O.NSB_SHAFT, '破口的光', 0, 3, '', 0); d(O.NSB_KEG, '火藥桶', 1, 0, '', '#c83a2a'); d(O.NSB_WIRE, '絆線', 0, 0, '', '#e0503a');
  d(O.NSB_MARK, '畫了記號的牆', 1, 0, '', '#d8d0c0'); d(O.NSB_PROP, '木撐', 1, 0, '一根粗木撐著土頂，木頭被壓得裂了縫。', '#6a4a2a'); d(O.NSB_FUSE, '點著的引線', 0, 2, '', '#ff8a2a');
  d(O.NSB_COPPER, '私銅', 1, 0, '一摞沒有官印的銅錠，用草繩紮著。', '#d8804a');
  d(O.NSB_RIDDLE, '燈謎', 1, 2, '', '#f0c040'); d(O.NSB_SKYT, '天燈案', 1, 2, '', '#f8d070'); d(O.NSB_ALTAR, '祭海台', 1, 1, '', '#c83a2a'); d(O.NSB_DRUM, '大鼓', 1, 0, '', '#a8302a');
  d(O.NSB_FLAGS, '開洋旗', 1, 0, '竹竿上一串彩旗、一面白帆布，寫著「開洋大吉」。', '#f2eee2'); d(O.NSB_DBOAT, '龍舟', 1, 0, '', '#c8402e'); d(O.NSB_INCENSE, '香爐', 1, 2, '', '#c8a050');
  d(O.NSB_ROPE, '繩梯', 1, 0, '', '#c8a870'); d(O.NSB_AUCT, '拍賣台', 1, 1, '', '#2f4a7a');
  d(O.NSB_BIGSHIP, '遠洋大船', 1, 1, '', '#8a6a44'); d(O.NSB_PSHIP, '海盜船', 1, 0, '', '#1a1a20'); d(O.NSB_CHECK, '查驗的柵欄', 1, 1, '', '#c83a2a'); d(O.NSB_BURNT, '燒焦的貨', 1, 0, '一堆燒黑的貨箱，還冒著煙。上頭天星的封條燒剩一半。', '#3a2a22');
  d(O.NSB_GULL, '海鳥', 0, 0, '', 0);
})();

/* ---------- 地：濕船板（斜的）、淹水、赤土地道、地道裡的房 ---------- */
function nsbGround(g) {
  const W = MW * 16, H = MH * 16, img = g.getImageData(0, 0, W, H), dd = img.data, cache = {}, col = (h) => cache[h] || (cache[h] = rgb(h));
  const own = (t) => t >= G.NSB_DECK && t <= G.NSB_WET;
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const tx = px >> 4, ty = py >> 4, t = GR[K(tx, ty)]; if (!own(t)) continue;
    const o = (py * W + px) * 4, n = vnoise(px / 6, py / 6, 6201) * .6 + h2(px, py, 6202) * .4; let c;
    if (t === G.NSB_DECK || t === G.NSB_WET) {   // 斜著鋪的船板：船倒向一邊，板縫往右下斜
      const s = (px + (py >> 1)) % 12, wet = t === G.NSB_WET;
      c = s === 0 ? '#2a1e16' : n < .35 ? (wet ? '#3e4a40' : '#5a4230') : n < .7 ? (wet ? '#4a564a' : '#6a5038') : (wet ? '#566252' : '#7a5c40');
      if (s === 1) c = wet ? '#62705e' : '#8a6a48';
      if (h2(px >> 1, py >> 1, 6203) > .985) c = '#c8d0c0';   // 鹽花
      if (!wet && h2(px >> 2, py >> 2, 6204) > .93) c = '#3a4a3e';   // 濕斑
    } else if (t === G.NSB_FLOOD) {   // 淹了：深藍，一道道浪紋
      const w = Math.sin(px / 5 + py / 9 + (h2(tx, ty, 6205) * 6)) > .85;
      c = w ? '#4a7aa0' : n < .5 ? '#14304e' : '#1c3a5a'; if (h2(px, py, 6206) > .992) c = '#a0c8e0';
    } else {   // 赤土地道：碎土、腳印；房裡鋪了幾塊板
      c = n < .3 ? '#6a3020' : n < .6 ? '#7a3a24' : n < .85 ? '#8a4630' : '#9a5238';
      if (t === G.NSB_TUNR && ((py >> 3) % 2 === 0 ? (px % 32 < 30) : (px % 32 > 2)) && (py & 7) && ((px >> 4) + (py >> 4)) % 3 === 0) c = n < .5 ? '#6a4a2e' : '#7a5636';
      if (h2(px >> 1, py >> 1, 6207) > .985) c = '#c8784a';
    }
    dd[o] = col(c)[0]; dd[o + 1] = col(c)[1]; dd[o + 2] = col(c)[2]; dd[o + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  // 淹水的邊：一道白浪線（潮位看得清楚）
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) {
    if (GR[K(tx, ty)] !== G.NSB_FLOOD) continue; const px = tx * 16, py = ty * 16, dry = (dx, dy) => inb(tx + dx, ty + dy) && GR[K(tx + dx, ty + dy)] !== G.NSB_FLOOD && OB[K(tx + dx, ty + dy)] !== O.DWALL;
    if (dry(0, -1)) R(g, '#d8ecf4', px, py, 16, 2); if (dry(0, 1)) R(g, '#a8d0e4', px, py + 14, 16, 2); if (dry(-1, 0)) R(g, '#c8e0ec', px, py, 2, 16); if (dry(1, 0)) R(g, '#c8e0ec', px + 14, py, 2, 16);
  }
}

/* ---------- 牆：沉船灣是船殼（彎的肋骨木、藤壺），私銅地道是赤土牆加木撐 ---------- */
const nsbDunKind = () => (typeof CUR_MAP === 'string' && CUR_MAP.startsWith('nsbwb') ? 'wb' : typeof CUR_MAP === 'string' && CUR_MAP.startsWith('nsbcu') ? 'cu' : '');
{ const DW0 = drawDunWall; drawDunWall = function (g, sx, sy, tx, ty, k) {
  const kd = nsbDunKind(); if (!kd) return DW0(g, sx, sy, tx, ty, k);
  const floor = (kk) => kk >= 0 && kk < MW * MH && OB[kk] !== O.DWALL && GR[kk] !== G.DROCK;
  let near = false; for (const dd of [-MW - 1, -MW, -MW + 1, -1, 1, MW - 1, MW, MW + 1]) if (floor(k + dd)) { near = true; break; }
  if (!near) return;
  const wb = kd === 'wb', south = ty < MH - 1 && !floor(k + MW);
  const top = wb ? ['#2a2018', '#4a3828'] : ['#3a1a10', '#5a2a1a'];
  R(g, top[0], sx, sy - 8, 16, south ? 24 : 8); if (floor(k - MW)) R(g, top[1], sx, sy - 8, 16, 2); if (floor(k - 1)) R(g, top[1], sx, sy - 8, 2, south ? 24 : 8);
  if (south) return;
  if (wb) {   // 船殼：一條條斜的板，每四格一根肋骨木；藤壺、滴水
    for (let r = 0; r < 4; r++) { const v = h2(tx, ty * 4 + r, 6210); R(g, v < .5 ? '#5a4430' : '#4a3828', sx, sy + r * 4, 16, 3); R(g, '#2a1e14', sx, sy + r * 4 + 3, 16, 1); R(g, '#6a5038', sx + (r * 5 + tx * 3) % 14, sy + r * 4, 2, 1); }
    if (tx % 4 === 0) { R(g, '#2a1e14', sx + 5, sy, 5, 16); R(g, '#6a4e34', sx + 6, sy, 3, 16); }
    if (h2(tx, ty, 6211) > .6) for (let i = 0; i < 3; i++) { const x = sx + 2 + (h2(tx, ty, 6212 + i) * 11 | 0), y = sy + 8 + (h2(tx, ty, 6215 + i) * 6 | 0); R(g, '#c8d0c4', x, y, 2, 2); R(g, '#5a6a60', x, y + 1, 1, 1); }
    R(g, 'rgba(160,200,220,.35)', sx + 3 + (tx * 7) % 10, sy + 2, 1, 12);
  } else {   // 赤土牆、木撐、粉筆的劃痕
    R(g, '#7a3a24', sx, sy, 16, 16); for (let i = 0; i < 6; i++) R(g, h2(tx, ty, 6220 + i) < .5 ? '#6a2e1c' : '#8e4a2e', sx + (h2(tx, ty, 6230 + i) * 14 | 0), sy + (h2(tx, ty, 6240 + i) * 14 | 0), 3, 2);
    if (tx % 5 === 0) { R(g, '#2a1a10', sx + 6, sy, 4, 16); R(g, '#7a5432', sx + 7, sy, 2, 16); R(g, '#2a1a10', sx, sy, 16, 2); R(g, '#6a4a2a', sx, sy, 16, 1); }
    R(g, 'rgba(20,8,4,.45)', sx, sy, 16, 3);
  }
  R(g, 'rgba(10,6,6,.4)', sx, sy + 15, 16, 1);
}; }

/* ---------- 物件 ---------- */
function buildNsbSprites() {
  const sh = (g, x, y, w) => { R(g, 'rgba(20,16,30,.22)', x + 1, y, w - 2, 1); R(g, 'rgba(20,16,30,.28)', x, y + 1, w, 1); };
  const lant = (g, x, y, c, lit) => { if (lit) R(g, 'rgba(255,200,100,.25)', x - 2, y - 1, 9, 10); R(g, OUT, x, y, 5, 7); R(g, c, x + 1, y + 1, 3, 5); R(g, '#ffe08a', x + 2, y + 2, 1, 3); R(g, '#1a1214', x + 1, y, 3, 1); R(g, '#e0b040', x + 2, y + 7, 1, 2); };
  // 擱淺的沉船：歪在沙上的船殼，船肚破了個口（入口）；v 0 退潮露出、1 漲潮泡在水裡
  defObj(O.NSB_WRECK, 32, 26, 2, 1, (g, v) => {
    sh(g, 2, 23, 28);
    R(g, OUT, 1, 8, 30, 15); for (let x = 2; x < 30; x++) { const y0 = 9 + Math.round(Math.abs(x - 16) / 5); R(g, x % 5 ? '#6a5038' : '#4a3828', x, y0, 1, 22 - y0); }
    for (let y = 11; y < 22; y += 3) R(g, '#3a2a1c', 2, y, 28, 1);
    R(g, OUT, 4, 2, 3, 9); R(g, '#5a4430', 5, 3, 1, 8); R(g, '#c8c0a8', 7, 3, 6, 5); R(g, '#a8a088', 7, 7, 6, 1);   // 斷桅、破帆
    R(g, '#0a0806', 13, 13, 7, 8); R(g, '#1a1410', 14, 14, 5, 6); R(g, '#8a6a44', 12, 12, 9, 1);   // 破口
    for (const [x, y] of [[4, 19], [8, 20], [24, 18], [27, 20], [22, 21]]) { R(g, '#c8d0c4', x, y, 2, 2); R(g, '#5a6a60', x, y + 1, 1, 1); }
    if (v) { R(g, 'rgba(40,90,140,.75)', 0, 16, 32, 10); for (let x = 0; x < 32; x += 4) R(g, '#d8ecf4', x + 1, 16, 2, 1); }
  });
  OBJSPR[O.NSB_WRECK].ox = -8;
  // 潮牌：木樁上一塊刻度板，浮標的指針；v 0 退 1 漲 2 滿
  defObj(O.NSB_TIDEP, 16, 26, 3, 1, (g, v) => {
    sh(g, 5, 23, 6); R(g, OUT, 6, 8, 3, 16); R(g, '#6a4a2a', 7, 9, 1, 14); R(g, OUT, 2, 1, 12, 9); R(g, '#c8b890', 3, 2, 10, 7);
    for (let y = 3; y < 9; y += 2) R(g, '#6a5a3a', 4, y, 3, 1); R(g, '#3a6a9a', 9, 8 - v * 2 - 1, 3, 2); R(g, '#c83a2a', 8, 8 - v * 2, 1, 1);
  });
  // 斷桅（水裡）
  defObj(O.NSB_MAST, 16, 30, 2, 1, (g, v) => { R(g, OUT, 6 + v, 2, 3, 24); R(g, '#5a4430', 7 + v, 3, 1, 22); R(g, OUT, 2, 6, 12, 2); R(g, '#c8c0a8', 9 + v, 8, 5, 8 - v * 3); R(g, 'rgba(40,90,140,.6)', 0, 24, 16, 6); R(g, '#d8ecf4', 4, 24, 8, 1); });
  // 攤後的木板：油布蓋著一塊方木板，邊上透一點風（v 1 掀開）
  defObj(O.NSB_HATCH, 16, 16, 2, 1, (g, v) => {
    R(g, OUT, 1, 3, 14, 12); R(g, '#5a3a24', 2, 4, 12, 10); for (let x = 4; x < 14; x += 3) R(g, '#3a2414', x, 4, 1, 10); R(g, '#8a8070', 10, 6, 2, 2);
    if (!v) { R(g, '#5a5040', 1, 2, 9, 9); R(g, '#6e6450', 1, 2, 9, 1); R(g, '#3a3226', 4, 3, 1, 7); } else { R(g, '#0a0604', 3, 5, 10, 8); R(g, '#c8a870', 6, 6, 1, 6); R(g, '#c8a870', 9, 6, 1, 6); for (let y = 7; y < 13; y += 2) R(g, '#c8a870', 6, y, 4, 1); }
  });
  // 枯井：石圈、轆轤；v 1 繩子垂下去（通了）
  defObj(O.NSB_WELL, 16, 26, 2, 1, (g, v) => {
    sh(g, 1, 23, 14); R(g, OUT, 1, 12, 14, 12); R(g, '#7a7470', 2, 13, 12, 10); R(g, '#5a5450', 2, 17, 12, 1); R(g, '#0a0808', 4, 13, 8, 3);
    for (const x of [1, 13]) { R(g, OUT, x, 2, 2, 12); R(g, '#5a3a24', x, 3, 1, 10); } R(g, OUT, 1, 2, 14, 3); R(g, '#6a4a2a', 2, 3, 12, 1);
    if (v) R(g, '#c8a870', 7, 5, 1, 10);
  });
  // 往上的梯子（地道裡通城裡的出口）
  defObj(O.NSB_LADDER, 16, 26, 2, 1, (g, v) => {
    R(g, v ? 'rgba(255,230,160,.35)' : 'rgba(0,0,0,.3)', 3, 0, 10, 8); for (const x of [4, 11]) { R(g, OUT, x, 0, 2, 25); R(g, '#8a6a44', x, 1, 1, 23); }
    for (let y = 3; y < 24; y += 4) R(g, '#a8845a', 5, y, 6, 1); if (!v) { R(g, '#3a3a44', 3, 0, 10, 3); R(g, '#5a5a66', 3, 0, 10, 1); }
  });
  // 鐵格蓋（城裡的出口）
  defObj(O.NSB_GRATE, 16, 16, 2, 1, (g, v) => { R(g, OUT, 1, 2, 14, 13); R(g, v ? '#1a1410' : '#2a2a30', 2, 3, 12, 11); for (let x = 3; x < 14; x += 3) R(g, '#5a5a66', x, 3, 1, 11); for (let y = 5; y < 14; y += 3) R(g, '#5a5a66', 2, y, 12, 1); });
  // 出口（地城裡往上）與往下：一道光、一個洞
  defObj(O.NSB_UP, 16, 16, 2, 1, (g, v) => { R(g, 'rgba(255,236,180,.45)', 2, 0, 12, 16); R(g, 'rgba(255,250,220,.6)', 5, 0, 6, 16); for (const x of [4, 11]) R(g, v ? '#8a6a44' : '#6a5038', x, 2, 1, 14); for (let y = 4; y < 16; y += 4) R(g, v ? '#a8845a' : '#7a5c40', 4, y, 8, 1); });
  defObj(O.NSB_DN, 16, 16, 2, 1, (g, v) => { R(g, OUT, 1, 3, 14, 11); R(g, '#0a0806', 2, 4, 12, 9); R(g, v ? '#5a4430' : '#6a3020', 2, 4, 12, 1); for (let y = 6; y < 13; y += 3) R(g, v ? '#6a5038' : '#7a4a2a', 5, y, 6, 1); });
  // 藤壺團
  defObj(O.NSB_BARN, 16, 16, 2, 1, (g, v) => { for (let i = 0; i < 7; i++) { const x = 1 + (h2(i, v, 6250) * 12 | 0), y = 3 + (h2(i, v, 6251) * 10 | 0); R(g, OUT, x, y, 4, 4); R(g, '#a8b0a4', x + 1, y + 1, 2, 2); R(g, '#3a4a40', x + 1, y + 1, 1, 1); } });
  // 沉貨：泡爛的木箱，掛著海草
  defObj(O.NSB_CARGO, 16, 18, 2, 1, (g, v) => { sh(g, 1, 15, 14); R(g, OUT, 1, 4, 14, 12); R(g, '#5a4430', 2, 5, 12, 10); R(g, '#3a2a1c', 2, 9, 12, 1); R(g, '#3a2a1c', 7, 5, 1, 10); R(g, '#3a6a4a', 3 + v * 6, 5, 2, 8); R(g, '#4a7a5a', 4 + v * 6, 5, 1, 5); });
  // 破口的光：斜斜一道光柱落在地上
  defObj(O.NSB_SHAFT, 16, 32, 1, 2, (g, v, f) => { for (let y = 0; y < 30; y++) R(g, `rgba(220,240,255,${(.08 + y / 300).toFixed(3)})`, 2 + (y >> 2), y, 6, 1); R(g, 'rgba(240,250,255,.3)', 8, 28, 8, 3); R(g, '#f4faff', 4 + f * 3, 10 + f * 6, 1, 1); });
  // 火藥桶（紅圈標記）
  defObj(O.NSB_KEG, 16, 20, 1, 1, (g) => {
    sh(g, 2, 17, 12); R(g, OUT, 2, 3, 12, 15); R(g, '#6a4630', 3, 4, 10, 13); R(g, '#8a6040', 3, 4, 3, 13); for (const y of [5, 15]) R(g, '#3a3a44', 3, y, 10, 1);
    R(g, '#e0503a', 4, 7, 8, 7); R(g, '#6a4630', 6, 9, 4, 3); R(g, '#e0503a', 7, 10, 2, 1); R(g, '#c8a870', 8, 0, 1, 4);
  });
  // 絆線：兩根小釘之間一條細麻繩
  defObj(O.NSB_WIRE, 16, 16, 1, 2, (g, v, f) => { R(g, '#3a2a1c', 0, 8, 2, 3); R(g, '#3a2a1c', 14, 8, 2, 3); R(g, '#d8c090', 1, 9, 14, 1); R(g, f ? '#ff8a5a' : '#e0503a', 7, 9, 2, 1); });
  // 畫了記號的牆：赤土牆上白粉筆一個圈、三道槓；v 1 推開了（一道暗門洞）
  defObj(O.NSB_MARK, 16, 24, 2, 1, (g, v) => {
    R(g, '#3a1a10', 0, 0, 16, 8); R(g, OUT, 0, 8, 16, 16); R(g, '#7a3a24', 0, 8, 16, 16); R(g, '#2a1a10', 6, 8, 4, 16); R(g, '#7a5432', 7, 8, 2, 16);
    if (v) { R(g, '#0a0604', 2, 10, 12, 14); return; }
    R(g, '#e8e0d0', 2, 11, 4, 1); R(g, '#e8e0d0', 1, 12, 1, 3); R(g, '#e8e0d0', 6, 12, 1, 3); R(g, '#e8e0d0', 2, 15, 4, 1); for (let i = 0; i < 3; i++) R(g, '#e8e0d0', 11 + i, 12 + i, 3, 1);
  });
  // 木撐
  defObj(O.NSB_PROP, 16, 28, 1, 1, (g) => { sh(g, 3, 25, 10); R(g, OUT, 5, 2, 6, 24); R(g, '#7a5432', 6, 3, 4, 22); R(g, '#5a3a24', 8, 3, 1, 22); R(g, OUT, 1, 1, 14, 3); R(g, '#6a4a2a', 2, 2, 12, 1); });
  // 點著的引線：嘶嘶冒火星
  defObj(O.NSB_FUSE, 16, 16, 1, 2, (g, v, f) => { R(g, '#3a2a1c', 2, 11, 12, 1); R(g, '#ff8a2a', 3 + f * 2, 9, 2, 2); R(g, '#fff1b0', 4 + f * 2, 8 - f, 1, 1); R(g, '#ffd070', 2 + f * 3, 7 + f, 1, 1); });
  // 私銅一摞
  defObj(O.NSB_COPPER, 16, 18, 1, 1, (g) => { sh(g, 1, 15, 14); for (let r = 0; r < 3; r++) for (let i = 0; i < 3 - (r > 1); i++) { const x = 2 + i * 4 + r * 2, y = 11 - r * 3; R(g, OUT, x, y, 5, 4); R(g, '#d8804a', x + 1, y + 1, 3, 2); R(g, '#ffd0a0', x + 1, y + 1, 1, 1); } R(g, '#c8a870', 2, 13, 12, 1); });

  // ---- 節慶 ----
  // 燈謎：一盞大花燈底下吊著一張紅紙條（v 0 還沒猜、1 猜過）
  defObj(O.NSB_RIDDLE, 16, 34, 2, 2, (g, v, f) => {
    sh(g, 5, 31, 6); R(g, OUT, 6, 8, 3, 24); R(g, '#1e1618', 7, 9, 1, 22); R(g, OUT, 2, 6, 12, 3); R(g, '#2a1e1e', 3, 7, 10, 1);
    R(g, 'rgba(255,200,100,.3)', 0, 6, 16, 16); R(g, OUT, 3, 9, 10, 10); R(g, '#f0c040', 4, 10, 8, 8); R(g, '#e84a30', 4, 12, 8, 4); R(g, '#fff0b0', 6, 11, 2, 2);
    R(g, '#1a1214', 4, 9, 8, 1); R(g, '#1a1214', 4, 18, 8, 1);
    const sw = f ? 1 : 0; R(g, OUT, 6 + sw, 19, 4, 9); R(g, v ? '#9a6a50' : '#e0503a', 7 + sw, 20, 2, 7); if (!v) R(g, '#2a1a14', 7 + sw, 22, 2, 1);
  });
  // 天燈案：長桌上一摞紙糊的天燈、筆墨
  defObj(O.NSB_SKYT, 32, 26, 1, 2, (g, v, f) => {
    R(g, 'rgba(40,10,10,.25)', 1, 23, 30, 3); R(g, OUT, 0, 12, 32, 8); R(g, '#7a2a20', 1, 13, 30, 6); for (const x of [2, 28]) { R(g, OUT, x, 19, 3, 6); R(g, '#3a1410', x + 1, 19, 1, 5); }
    for (let i = 0; i < 3; i++) { const x = 3 + i * 7, y = 3 + (i % 2); R(g, OUT, x, y, 6, 9); R(g, '#f8e8c0', x + 1, y + 1, 4, 7); R(g, i === f ? '#ffd070' : '#f0c890', x + 2, y + 6, 2, 2); }
    R(g, '#e8dcc0', 24, 9, 6, 4); R(g, '#1a1214', 25, 10, 3, 1); R(g, '#3a2a1c', 29, 6, 1, 6);
  });
  OBJSPR[O.NSB_SKYT].ox = 0;
  // 祭海台：紅布長案，三牲（豬頭、雞、魚）、香
  defObj(O.NSB_ALTAR, 32, 26, 1, 2, (g, v, f) => {
    R(g, 'rgba(40,10,10,.25)', 1, 23, 30, 3); R(g, OUT, 0, 11, 32, 10); R(g, '#c83a2a', 1, 12, 30, 8); R(g, '#e0b040', 1, 18, 30, 1);
    R(g, OUT, 3, 5, 9, 7); R(g, '#e8a8a0', 4, 6, 7, 5); R(g, '#1a1214', 6, 7, 1, 1); R(g, '#c87870', 9, 9, 2, 1);
    R(g, OUT, 13, 6, 7, 6); R(g, '#f0e0b0', 14, 7, 5, 4); R(g, '#c83a2a', 18, 5, 2, 2);
    R(g, OUT, 21, 8, 9, 4); R(g, '#a8c0c8', 22, 9, 7, 2); R(g, '#a8c0c8', 29, 8, 1, 4);
    for (let i = 0; i < 3; i++) { R(g, '#8a3a2a', 14 + i * 2, 0, 1, 6); R(g, '#ffd070', 14 + i * 2, f + i % 2, 1, 1); }
  });
  OBJSPR[O.NSB_ALTAR].ox = 0;
  // 大鼓
  defObj(O.NSB_DRUM, 16, 26, 1, 2, (g, v, f) => {
    sh(g, 1, 23, 14); for (const x of [2, 13]) { R(g, OUT, x, 14, 2, 10); R(g, '#4a3020', x, 15, 1, 8); }
    R(g, OUT, 1, 2 + f, 14, 13); R(g, '#a8302a', 2, 3 + f, 12, 11); R(g, '#e8d8b0', 4, 5 + f, 8, 7); for (const [x, y] of [[2, 3], [13, 3], [2, 13], [13, 13]]) R(g, '#e0b040', x, y + f, 1, 1);
  });
  // 開洋旗：竹竿上白帆布、一串彩旗
  defObj(O.NSB_FLAGS, 16, 44, 1, 2, (g, v, f) => {
    sh(g, 1, 41, 8); R(g, OUT, 1, 1, 3, 42); R(g, '#c8a870', 2, 2, 1, 40);
    for (let x = 0; x < 11; x++) { const dy = Math.round(Math.sin(x * .5 + f * 1.6)); R(g, OUT, 3 + x, 3 + dy, 1, 15); R(g, '#f2eee2', 3 + x, 4 + dy, 1, 13); }
    R(g, '#c8402e', 6, 7, 5, 1); R(g, '#3a6a9a', 6, 10, 5, 1); R(g, '#c8402e', 6, 13, 5, 1);
    const C = ['#c8402e', '#f2d040', '#3a6a9a', '#5a9a4a']; for (let i = 0; i < 6; i++) R(g, C[i % 4], 4 + i * 2, 20 + (i % 2) + f, 2, 3);
  });
  // 龍舟：長船，龍頭、鼓手、一排槳（三格寬）；v 0 紅、1 青、2 黃
  defObj(O.NSB_DBOAT, 48, 20, 3, 2, (g, v, f) => {
    const c = ['#c8402e', '#3a8a6a', '#e0a030'][v];
    R(g, OUT, 2, 8, 42, 7); R(g, c, 3, 9, 40, 5); R(g, '#f2d040', 3, 9, 40, 1); for (let x = 6; x < 40; x += 4) R(g, '#2a1a14', x, 11, 1, 1);
    R(g, OUT, 42, 3, 5, 8); R(g, c, 43, 4, 3, 6); R(g, '#f2d040', 44, 5, 1, 1); R(g, '#f2eee2', 46, 6, 2, 1);   // 龍頭
    R(g, OUT, 0, 6, 4, 6); R(g, c, 1, 7, 2, 4);   // 龍尾
    for (let i = 0; i < 6; i++) { const x = 8 + i * 6; R(g, '#d8b898', x, 5, 3, 3); R(g, '#1a1214', x, 4, 3, 1); R(g, '#8a6a44', x + (f ? 3 : -1), 13, 1, 5); }
    R(g, '#a8302a', 34, 4, 4, 4);   // 鼓
    R(g, 'rgba(216,236,244,.7)', 0, 16, 48, 1);
  });
  OBJSPR[O.NSB_DBOAT].ox = -16;
  // 香爐（望海石上）
  defObj(O.NSB_INCENSE, 16, 24, 2, 2, (g, v, f) => {
    sh(g, 2, 21, 12); R(g, OUT, 2, 10, 12, 11); R(g, '#8a6a3a', 3, 11, 10, 9); R(g, '#c8a050', 3, 11, 10, 2); for (const x of [3, 11]) R(g, OUT, x, 20, 2, 2);
    if (v) { for (let i = 0; i < 3; i++) { R(g, '#8a3a2a', 5 + i * 3, 4, 1, 7); R(g, '#ff8a3a', 5 + i * 3, 4, 1, 1); } R(g, 'rgba(220,220,220,.5)', 6 + f, 0, 2, 4); }
  });
  // 繩梯（望海石的近路）
  defObj(O.NSB_ROPE, 16, 30, 1, 1, (g) => { for (const x of [4, 11]) { R(g, OUT, x, 0, 2, 29); R(g, '#c8a870', x, 0, 1, 28); } for (let y = 2; y < 28; y += 4) R(g, '#a88a58', 5, y, 6, 1); R(g, '#6a6a70', 2, 0, 12, 2); });
  // 拍賣台：藍布桌、一面天星的牌、小木槌
  defObj(O.NSB_AUCT, 32, 30, 1, 1, (g) => {
    R(g, 'rgba(20,20,40,.25)', 1, 27, 30, 3); R(g, OUT, 0, 14, 32, 10); R(g, '#2f4a7a', 1, 15, 30, 8); R(g, '#f2d040', 1, 15, 30, 1); for (const x of [2, 28]) { R(g, OUT, x, 23, 3, 6); R(g, '#3a2a1c', x + 1, 23, 1, 5); }
    R(g, OUT, 11, 1, 10, 12); R(g, '#2f4a7a', 12, 2, 8, 10); R(g, '#f2d040', 15, 5, 2, 2); R(g, '#f2d040', 14, 6, 4, 1); R(g, '#f2d040', 15, 4, 2, 4);
    R(g, '#8a6a44', 24, 11, 5, 2); R(g, '#5a4430', 26, 13, 1, 2);
  });
  OBJSPR[O.NSB_AUCT].ox = 0;
  // 遠洋大船：五格長，三根桅、白帆（v 0 一般、1 掛黃旗）
  defObj(O.NSB_BIGSHIP, 80, 48, 2, 2, (g, v, f) => {
    R(g, OUT, 4, 32, 72, 11); for (let x = 5; x < 75; x++) { const y0 = 33 + Math.round(Math.abs(x - 40) / 12); R(g, x % 6 ? '#6a4a2e' : '#4a3020', x, y0, 1, 42 - y0); } R(g, '#c8a050', 5, 33, 70, 1);
    for (const [mx, h] of [[20, 26], [40, 30], [60, 24]]) { R(g, OUT, mx, 33 - h, 2, h); R(g, '#5a4430', mx, 34 - h, 1, h - 1); R(g, OUT, mx - 8, 36 - h, 18, h - 10); R(g, '#f4f0e4', mx - 7, 37 - h, 16, h - 12); R(g, '#d8d0c0', mx - 7, 36 - h + (h - 12), 16, 1); }
    R(g, v ? '#f2d040' : '#c8402e', 41, 2 + f, 6, 3);
    R(g, 'rgba(216,236,244,.7)', 2, 44, 76, 1);
  });
  OBJSPR[O.NSB_BIGSHIP].ox = 0;
  // 海盜船：黑帆、骷髏不畫，帆上一道紅叉
  defObj(O.NSB_PSHIP, 64, 44, 1, 2, (g, v, f) => {
    R(g, OUT, 4, 30, 56, 10); for (let x = 5; x < 59; x++) { const y0 = 31 + Math.round(Math.abs(x - 32) / 10); R(g, x % 5 ? '#2a2420' : '#1a1410', x, y0, 1, 39 - y0); }
    for (const [mx, h] of [[22, 26], [42, 22]]) { R(g, OUT, mx, 31 - h, 2, h); R(g, OUT, mx - 8, 33 - h, 18, h - 9); R(g, '#1e1e24', mx - 7, 34 - h, 16, h - 11); R(g, '#a8302a', mx - 5 + f, 36 - h, 12, 1); R(g, '#a8302a', mx - 5 + f, 28 - Math.round(h / 2), 12, 1); }
    R(g, 'rgba(216,236,244,.6)', 2, 41, 60, 1);
  });
  OBJSPR[O.NSB_PSHIP].ox = 0;
  // 查驗的柵欄：紅白拒馬、一盞燈
  defObj(O.NSB_CHECK, 16, 24, 1, 1, (g) => { sh(g, 0, 21, 16); for (let i = 0; i < 4; i++) { R(g, OUT, i * 4, 8 + (i % 2) * 2, 4, 3); R(g, i % 2 ? '#f2eee2' : '#c83a2a', i * 4 + 1, 9 + (i % 2) * 2, 3, 1); } for (const x of [2, 12]) { R(g, OUT, x, 10, 2, 12); R(g, '#4a3020', x, 11, 1, 10); } lant(g, 6, 0, '#e84a30', 1); });
  // 燒焦的貨
  defObj(O.NSB_BURNT, 16, 20, 2, 2, (g, v, f) => { sh(g, 1, 17, 14); R(g, OUT, 1, 6, 14, 12); R(g, '#2a1e18', 2, 7, 12, 10); R(g, '#4a3a2a', 2, 11, 12, 1); R(g, '#2f4a7a', 4 + v * 4, 8, 4, 3); R(g, '#ff6a2a', 6 + f * 3, 14, 2, 2); R(g, 'rgba(120,110,110,.55)', 4 + f * 2, 0, 5, 6); });
  // 節攤 20–22（fest_local.js 的 FL_STALL 用 OVAR 當第幾攤）：20 燈會的湯圓攤、21 開洋祭的香燭攤、22 開洋祭的蝦餅攤
  const ST = OBJSPR[O.FL_STALL]; if (ST) {
    for (let i = 0; i < 25; i++) if (!ST.v[i]) ST.v[i] = ST.v[i % 8];
    const AWN = { 20: ['#c83a2a', '#f0c040'], 21: ['#a8302a', '#f2eee2'], 22: ['#3a6a9a', '#f2eee2'] };
    for (const v of [20, 21, 22]) { const [c, g] = mkc(16, 28);
      R(g, 'rgba(20,16,30,.2)', 1, 25, 14, 1); R(g, 'rgba(20,16,30,.26)', 0, 26, 16, 1); R(g, '#6e4a33', 0, 8, 2, 18); R(g, '#6e4a33', 14, 8, 2, 18);
      R(g, OUT, 0, 0, 16, 1); for (let i = 0; i < 4; i++) R(g, AWN[v][i % 2], i * 4, 1, 4, 7); R(g, 'rgba(0,0,0,.25)', 0, 8, 16, 2);
      R(g, '#8a6145', 0, 16, 16, 10); R(g, '#a87a54', 0, 16, 16, 2); R(g, '#4a3322', 0, 21, 16, 1);
      if (v === 20) { lant(g, 5, 0, '#e84a30', 1); for (const x of [2, 7, 11]) { R(g, OUT, x, 12, 4, 4); R(g, '#f4f0e4', x + 1, 13, 2, 2); } }   // 湯圓碗、一盞燈
      if (v === 21) for (const x of [2, 6, 10]) { R(g, OUT, x, 10, 4, 6); R(g, '#c83a2a', x + 1, 11, 2, 4); R(g, '#f0c040', x + 1, 12, 2, 1); R(g, '#d8d0c0', x + 1, 8, 1, 2); }   // 紅蠟燭、香
      if (v === 22) { R(g, OUT, 2, 11, 12, 5); R(g, '#e8b070', 3, 12, 10, 3); for (let x = 4; x < 13; x += 3) R(g, '#e86a4a', x, 12, 2, 1); }   // 蝦餅
      ST.v[v] = [c];
    }
  }
}
{ const BR0 = buildRoadSprites; buildRoadSprites = function () { BR0(); buildNsbSprites(); }; }

/* ---------- 敵人：海蛇、藤壺人、淹死的水手、旋龜王、惡犬（16×16 兩格）；打手、銅老鼠、海盜頭目是人 ---------- */
const NSB_SPR = {
  snake: [[
    '................', '................', '...........ooo..', '..........oTTTo.', '..........oTkTTo', '...........oTTo.', '.....ooo...oTo..', '....oTtTo..oTo..',
    '...oTo.oTooTo...', '...oTo..oTTo....', '....oTo..oo.....', '.....oTooo......', '......oTTTTo....', '.......ooooo....', '..~~~~~~~~~~~~..', '................'], [
    '................', '................', '............ooo.', '...........oTTTo', '...........oTkTo', '...........oTTo.', '.....ooo...oTo..', '....oTtTo..oTo..',
    '...oTo.oTooTo...', '..oTo...oTTo....', '..oTo....oo.....', '...oTooo........', '....oTTTTTo.....', '.....oooooo.....', '..~~~~~~~~~~~~..', '................']],
  barn: [[
    '....oooooo......', '...oBbBbbBo.....', '..oBbWbbWbBo....', '..obbbkkbbbo....', '..oBbbbbbbBo....', '...obbbbbbo.....', '..ooBbBbBboo....', '.oBbbbbbbbbBo...',
    '.obBbWbbWbBbo...', '.obbbbbbbbbbo...', '..oBbBbbBbBo....', '...obbbbbbo.....', '...obo..obo.....', '...oBo..oBo.....', '...ooo..ooo.....', '................'], [
    '....oooooo......', '...oBbBbbBo.....', '..oBbWbbWbBo....', '..obbkkkkbbo....', '..oBbbbbbbBo....', '...obbbbbbo.....', 'oooBbBbBbBooo...', 'oBbbbbbbbbbbBo..',
    '.obBbWbbWbBbo...', '.obbbbbbbbbbo...', '..oBbBbbBbBo....', '...obbbbbbo.....', '..obo....obo....', '..oBo....oBo....', '..ooo....ooo....', '................']],
  drown: [[
    '.....oooo.......', '....oHHHHo......', '...oHffffHo.....', '...offkfkfo.....', '...offffffo..o..', '....offMfo..oGo.', '...ooCCCCoo.oGo.', '..oCCcCCcCCooo..',
    '..ofCCCCCCCfo...', '..oo.CCCCC.oo...', '....oCCcCCo.....', '....oPPPPPo.....', '....oPo.oPo.....', '....oPo.oPo.....', '...offo.offo....', '...ooo...ooo....'], [
    '.....oooo.......', '....oHHHHo......', '...oHffffHo.....', '...ofkffkfo.....', '...offffffo.....', '....offMfo...o..', '...ooCCCCoo.oGo.', '..oCCcCCcCCooGo.',
    '..ofCCCCCCCfoo..', '..oo.CCCCC.oo...', '....oCCcCCo.....', '....oPPPPPo.....', '...oPo..oPo.....', '...oPo..oPo.....', '..offo..offo....', '..ooo....ooo....']],
  turtle: [[
    '..........ooo...', '.........oYYYo..', '........oYkYYYo.', '...ooooooYYYYo..', '..oSsSsSsSoYYo...', '.oSsSSsSSsSoo....', 'oSsSSSsSSSsSo....', 'oSSsSSSSSsSSo....',
    'oSsSSsSsSSsSo....', 'oSSSsSSSsSSSo....', '.oSsSSsSSsSo.....', '..oSsSsSsSo......', 'oRRooooooooRRo...', 'oRRo......oRRo...', '.oo..ooooo..oo...', '....oTTTTTo......'], [
    '...........ooo..', '..........oYYYo.', '.........oYkYYYo', '...oooooooYYYYo.', '..oSsSsSsSoYYo...', '.oSsSSsSSsSoo....', 'oSsSSSsSSSsSo....', 'oSSsSSSSSsSSo....',
    'oSsSSsSsSSsSo....', 'oSSSsSSSsSSSo....', '.oSsSSsSSsSo.....', '..oSsSsSsSo......', '.oRRoooooooRRo...', '.oRRo.....oRRo...', '..oo.ooooo.oo....', '...oTTTTTTo......']],
  dog: [[
    '................', '................', '..oo........oo..', '.oDDo......oDDo.', '.oDDDooooooDDo..', '.oDkDDDDDDDDo...', 'oDDDDDDDDDDDDo..', 'oNNDDDDDDDDDDDo.',
    '.oWoDDDDDDDDDDo.', '..ooDDdDDdDDDo.o', '...oDDDDDDDDDoDo', '...oDDooooDDo.o.', '...oDo....oDo...', '...oDo....oDo...', '...ooo....ooo...', '................'], [
    '................', '................', '..oo........oo..', '.oDDo......oDDo.', '.oDDDooooooDDo..', '.oDkDDDDDDDDo...', 'oDDDDDDDDDDDDo..', 'oNNDDDDDDDDDDDo.',
    '.ooWDDDDDDDDDDoo', '..ooDDdDDdDDDoDo', '...oDDDDDDDDDo.o', '...oDDooooDDo...', '..oDo......oDo..', '..oDo......oDo..', '..ooo......ooo..', '................']]
};
const NSB_PAL = {
  snake: { o: OUT, T: '#2a7a8a', t: '#e0d070', k: '#f0f0f0', '~': '#6aa0c8' },
  barn: { o: OUT, B: '#8a9a90', b: '#6a7a70', W: '#e8ece4', k: '#1a1a20' },
  drown: { o: OUT, H: '#3a4a3a', f: '#9ab0a8', k: '#e8f0e8', M: '#3a4a48', C: '#4a5a6a', c: '#6a8a5a', P: '#3a3a44', G: '#4a8a5a' },
  turtle: { o: OUT, Y: '#c8a050', k: '#1a1214', S: '#5a6a4a', s: '#8a9a5a', R: '#6a5a3a', T: '#7a6a4a' },
  dog: { o: OUT, D: '#5a3a28', d: '#3a2418', k: '#ff6a3a', N: '#2a1a14', W: '#f0f0e0' }
};
const NSB_SPRC = {};
function nsbSprite(id, now) {
  const fs = NSB_SPR[id], sp = id === 'snake' ? 260 : id === 'dog' ? 200 : 420, f = ((now / sp) | 0) % fs.length, key = id + f;
  if (!NSB_SPRC[key]) { const [c, g] = mkc(16, 16); PX(g, fs[f].map(r => r.slice(0, 16)), NSB_PAL[id], 0, 0); NSB_SPRC[key] = c; }
  return NSB_SPRC[key];
}
Object.assign(FOE_SPR, { nsb_snake: { zz: 'nsb_snake' }, nsb_barn: { zz: 'nsb_barn' }, nsb_drown: { zz: 'nsb_drown' }, nsb_turtle: { zz: 'nsb_turtle' }, nsb_turtle_t: { zz: 'nsb_turtle' }, nsb_dog: { zz: 'nsb_dog' },
  nsb_thug: { head: 'bald', hair: '#1e1614', skin: 3, body: 'bare', cloth: '#8a3a2a', pants: '#2a1a14', hand: 'club', build: 'stout', beardStyle: 'stubble', scar: 1 },
  nsb_rat: { head: 'hood', hair: '#2a2420', skin: 1, body: 'robe', cloth: '#b8602a', trim: '#e0b040', pants: '#3a2a20', hand: 'lantern', build: 'thin', beardStyle: 'goatee' },
  nsb_pcap: { head: 'kerchief', hat: '#1a1a20', hair: '#2a2420', skin: 3, body: 'vest', cloth: '#a8302a', pants: '#1a1a20', hand: 'saber', build: 'tall', scar: 1, beardStyle: 'full' } });
{ const ZS0 = zzSprite; zzSprite = function (id, now) { return /^nsb_/.test(id) && NSB_SPR[id.slice(4)] ? nsbSprite(id.slice(4), now) : ZS0(id, now); }; }

/* ---------- 物品圖示 ---------- */
const NSB_ICON = {
  nsb_chart: [['................', '..oooooooooooo..', '.oPPPPPPpPPPPPo.', '.oPbbPPPPPPPPPo.', '.oPbbbPPPrPPPpo.', '.oPPbbPPPPrPPPo.', '.oPPPPPPPPPrPPo.', '.opPPPgPPPPPrro.', '.oPPPggPPPPPPPo.',
    '.oPPPPPPPpPPPPo.', '.oPPPPPPPPPPPo..', '..ooooooooooo...', '................', '................', '................', '................'], { P: '#e8d8b0', p: '#b89a6a', b: '#5a8ab0', r: '#c83a2a', g: '#5a8a4a' }],
  nsb_cbox: [['................', '................', '..oooooooooooo..', '.oWWWWWWWWWWWWo.', '.oWwwwwwwwwwwWo.', '.oCCCCCCCCCCCCo.', '.oCcCcCcCcCcCco.', '.oWwwwwwwwwwwWo.', '.oWwwwwwwwwwwWo.',
    '.oWWWWWWWWWWWWo.', '.ooooooooooooo..', '................', '................', '................', '................', '................'], { W: '#7a5432', w: '#6a4a2a', C: '#d8804a', c: '#ffd0a0' }],
  nsb_recipe: [['................', '...oooooooooo...', '..oPPPPPPPPPPo..', '..oPkkkPkkPPPo..', '..oPPPPPPPPPPo..', '..oPkkPkkkkPPo..', '..oPPPPPPPrPPo..', '..oPkkkkPPrrPo..', '..oPPPPPPPPPPo..',
    '..oPkkPkkkPPPo..', '..oPPPPPPPPPpo..', '..oPPPPPPPPpo...', '...ooooooooo....', '................', '................', '................'], { P: '#d8c8a0', p: '#8a7050', k: '#2a2018', r: '#c83a2a' }],
  nsb_ledger: [['................', '..ooooooooooo...', '..oRRRRRRRRRRo..', '..oRYYYYYYYYRo..', '..oRYkkkkkkYRo..', '..oRYYYYYYYYRo..', '..oRRRRRRRRRRo..', '..oRRRRRRRRRRo..', '..oRRRYYRRRRRo..',
    '..oRRRYYRRRRRo..', '..oRRRRRRRRRRo..', '..oWWWWWWWWWWo..', '..ooooooooooo...', '................', '................', '................'], { R: '#4a2a22', Y: '#e8d8b0', k: '#2a2018', W: '#f0e8d0' }],
  nsb_huadeng: [['.......oo.......', '......oYYo......', '.....oooooo.....', '....oRRRRRRo....', '...oRYYRRYYRo...', '...oRYWYYWYRo...', '...oRRYYYYRRo...', '...oRRRRRRRRo...', '....oRRRRRRo....',
    '.....oooooo.....', '.......oo.......', '.......YY.......', '......Y..Y......', '................', '................', '................'], { R: '#e84a30', Y: '#f0c040', W: '#fff0b0' }],
  nsb_qlamp: [['.......oo.......', '......oYYo......', '...oooooooooo...', '..oRRRRRRRRRRo..', '.oRRYYYRRYYYRRo.', '.oRYYWYYYYWYYRo.', '.oRRYYYYYYYYRRo.', '.oRRRYYYYYYRRRo.', '..oRRRRYYRRRRo..',
    '...ooooooooooo..', '......oYYo......', '.....YY..YY.....', '....Y......Y....', '................', '................', '................'], { R: '#c83a2a', Y: '#f0c040', W: '#fff8d0' }],
  nsb_compass: [['................', '.....oooooo.....', '...ooYYYYYYoo...', '..oYYWWWWWWYYo..', '..oYWWWRWWWWYo..', '.oYWWWRRWWWWWYo.', '.oYWWWWRoWWWWYo.', '.oYWWWWoBWWWWYo.', '.oYWWWWWBBWWWYo.',
    '..oYWWWWWBWWYo..', '..oYYWWWWWWYYo..', '...ooYYYYYYoo...', '.....oooooo.....', '................', '................', '................'], { Y: '#c8a050', W: '#e8e0d0', R: '#c83a2a', B: '#3a6a9a' }],
  nsb_hidebox: [['................', '................', '....oooooooo....', '...oBBBBBBBBo...', '..oBbBbBbBbBbo..', '..oBBBBBBBBBBo..', '..oBbBbYYbBbBo..', '..oBBBBYYBBBBo..', '..oBbBbBbBbBbo..',
    '..oBBBBBBBBBBo..', '...oooooooooo...', '................', '................', '................', '................', '................'], { B: '#5a5a7a', b: '#4a4a6a', Y: '#d8b040' }],
  nsb_dscale: [['................', '......oooo......', '.....oRRRRo.....', '....oRYYYYRo....', '...oRYWWWYYRo...', '...oRYWYYYYRo...', '...oRYYYYYYRo...', '....oRYYYYRo....', '.....oRYYRo.....',
    '......oRRo......', '.......oo.......', '................', '................', '................', '................', '................'], { R: '#e86a2a', Y: '#f8b040', W: '#fff0b0' }],
  nsb_xiang: [['................', '......oooo......', '.....oRRRRo.....', '....oRYYYYRo....', '....oRRRRRRo....', '....oRYkkYRo....', '....oRYYYYRo....', '....oRYkkYRo....', '....oRYYYYRo....',
    '....oRRRRRRo....', '.....oooooo.....', '......o..o......', '.....YY..YY.....', '................', '................', '................'], { R: '#c83a2a', Y: '#f0c040', k: '#2a1a14' }],
  nsb_fakemap: [['................', '..oooooooooooo..', '.oPPPPPPPPPPPPo.', '.oPbbPPPPPrPPPo.', '.oPbPPPPPPPrPPo.', '.oPPPPgPPPPPrPo.', '.oPPPPggPPPPPPo.', '.oPPPPPPPPPPPPo.', '.oPPPPPPPPPPPPo.',
    '.oPPPPPPPPPPPPo.', '..oooooooooooo..', '................', '................', '................', '................', '................'], { P: '#f0e8d0', b: '#8ab0d0', r: '#d86a5a', g: '#8ab07a' }],
  // 主線補：兩樣節攤吃食原本借別人的圖示（借來的鍵查不到，湯圓掉成通用替代圖）
  nsb_yuanxiao: [['................', '................', '................', '....WW...WW.....', '...WWWW.WWWW....', '...WWwW.WWwW....', '..oooooooooooo..', '..oBBBBBBBBBBo..', '..oBbBBBBBBbBo..',
    '...oBBBBBBBBo...', '....oBBBBBBo....', '.....oooooo.....', '................', '................', '................', '................'], { W: '#f4f0e4', w: '#c8c0b0', B: '#5a8ab0', b: '#8ab0d0' }],
  nsb_xiabing: [['................', '................', '.....oooooo.....', '...ooYYYYYYoo...', '..oYYyYYRYYYYo..', '..oYYYYRRYyYYo..', '.oYyYYRRYYYYYYo.', '.oYYYYYYYYRYYYo.', '.oYYYyYYYRRYyYo.',
    '..oYYYYYRRYYYo..', '..oYyYYYYYYYYo..', '...ooYYYYYYoo...', '.....oooooo.....', '................', '................', '................'], { Y: '#e8b050', y: '#c88a30', R: '#e86a5a' }]
};
for (const id in NSB_ICON) ICON_FIX[id] = () => fixPX(NSB_ICON[id][0].map(r => r.slice(0, 16)), Object.assign({ o: '#0d0c0a' }, NSB_ICON[id][1]));

/* ---------- 第 36 批 VC：本地食材與菜（nsb_food.js）——採集點 6640–6644、16×16 圖示、菜的 8×8 ---------- */
Object.assign(O, { GN_NSB_OYSTER: 6640, GN_NSB_HAICAI: 6641, GN_NSB_JIAO: 6642, GN_NSB_JIANG: 6643, GN_NSB_CANE: 6644 });
(function () {
  const d = (id, n) => { ODEF[id] = { n, b: true, s: false, l: 0, t: '' }; };
  d(O.GN_NSB_OYSTER, '海蠣'); d(O.GN_NSB_HAICAI, '海菜'); d(O.GN_NSB_JIAO, '芭蕉'); d(O.GN_NSB_JIANG, '南薑'); d(O.GN_NSB_CANE, '甘蔗');
})();
{ const BR0 = buildRoadSprites; buildRoadSprites = function () { BR0();
  // 海蠣：灘上一塊灰石，石面上一片片疙瘩殼
  defObj(O.GN_NSB_OYSTER, 16, 13, 2, 1, (g, v) => {
    R(g, 'rgba(20,16,30,.25)', 2, 11, 12, 2); R(g, OUT, 1, 3, 14, 9); R(g, '#6e6a62', 2, 4, 12, 7); R(g, '#8a867c', 2, 4, 12, 1);
    for (const [x, y] of [[3, 6], [7, 5], [10, 7], [5, 8]]) { R(g, OUT, x + v, y, 4, 3); R(g, '#b8b2a4', x + v, y, 3, 2); R(g, '#e8e4da', x + 1 + v, y, 1, 1); }
  });
  // 海菜：礁石上垂著一縷縷深綠帶紫的海菜
  defObj(O.GN_NSB_HAICAI, 16, 15, 2, 1, (g, v) => {
    R(g, OUT, 2, 8, 12, 6); R(g, '#5a5650', 3, 9, 10, 4); R(g, '#76726a', 3, 9, 10, 1);
    for (let i = 0; i < 5; i++) { const x = 3 + i * 2 + (v && i % 2), h = 6 + ((i * 5 + v) % 3); R(g, OUT, x, 9 - h + 3, 2, h); R(g, i % 2 ? '#2e5a3a' : '#4a3a5a', x, 10 - h + 3, 1, h - 1); }
  });
  // 芭蕉：一株大葉，葉下吊一串青黃的芭蕉
  defObj(O.GN_NSB_JIAO, 16, 22, 2, 1, (g, v) => {
    R(g, 'rgba(20,16,30,.22)', 4, 20, 8, 2); R(g, OUT, 7, 8, 3, 13); R(g, '#7a8a3a', 8, 9, 1, 11);
    R(g, OUT, 0, 2, 8, 5); R(g, '#3e7a32', 1, 3, 6, 3); R(g, '#5a9a42', 1, 3, 6, 1); R(g, OUT, 8, 0, 8, 5); R(g, '#3e7a32', 9, 1, 6, 3); R(g, '#5a9a42', 9, 1, 6, 1);
    R(g, OUT, 9, 8, 5, 6); for (let i = 0; i < 3; i++) R(g, v ? '#e8d050' : '#b8c850', 10 + i, 9 + (i % 2), 1, 4);
  });
  // 南薑：一叢長葉，根頭露出土，粉紅帶節
  defObj(O.GN_NSB_JIANG, 16, 16, 2, 1, (g, v) => {
    for (let i = 0; i < 5; i++) { const x = 3 + i * 2, h = 8 + ((i * 3 + v) % 3); R(g, OUT, x, 12 - h, 2, h); R(g, '#4a8a3a', x, 13 - h, 1, h - 1); }
    R(g, OUT, 2, 11, 12, 4); R(g, '#d8a090', 3, 12, 10, 2); R(g, '#f0c8b8', 3, 12, 10, 1); for (const x of [5, 8, 11]) R(g, '#9a6050', x, 12, 1, 2);
  });
  // 甘蔗：田邊幾根紫皮的甘蔗，一節一節
  defObj(O.GN_NSB_CANE, 16, 24, 2, 1, (g, v) => {
    R(g, 'rgba(20,16,30,.22)', 2, 22, 12, 2);
    for (let i = 0; i < 4; i++) { const x = 2 + i * 3 + (v && i === 2 ? 1 : 0), top = 4 + (i * 3) % 5; R(g, OUT, x, top, 3, 23 - top); R(g, '#6a3a5a', x + 1, top + 1, 1, 22 - top); for (let y = top + 3; y < 22; y += 4) R(g, '#c8b8a0', x + 1, y, 1, 1);
      R(g, OUT, x - 1, top - 3, 5, 3); R(g, '#5a9a42', x, top - 2, 3, 1); }
  });
}; }
const NSB_FOOD_ICON = {
  nsb_wenyao: [['................', '.....oo.........', '....oWWo........', '...oWwWWo.......', '...oWWwWWo......', '....oWWwWWoooo..', '.oo..oooBBBBBBo.', 'oSSoooBBBBBBkBBo',
    '.oSSBBbBbBbBBBBo', 'oSSoooBBBBBBBBo.', '.oo..oooBBBBoo..', '....oWWwWWo.....', '...oWWwWWo......', '...oWwWWo.......', '....oWWo........', '.....oo.........'], { W: '#e8eef4', w: '#a8b8c8', B: '#4a7aa8', b: '#2a4a78', S: '#7aa0c8', k: '#f8f0d0' }],
  nsb_banyu: [['................', '................', '................', '........oooo....', '.o....ooRRRRoo..', 'oRo..oRRRRRRRRo.', 'oRRooRrRRrRRRkRo', '.oRRRRRRRRRRRRRo', '.oRRRrRRrRRrRRo.', 'oRRooRRRRRRRRo..',
    'oRo..ooRRRRoo...', '.o.....oooo.....', '................', '................', '................', '................'], { R: '#a8704a', r: '#4a2a1a', k: '#f8e8c0' }],
  nsb_oyster: [['................', '................', '.....oooooo.....', '...ooGGgGGGoo...', '..oGgGGGGgGGGo..', '.oGGGooooooGGGo.', '.oGGoWWWWWWoGGo.', '.oGoWWwWWwWWoGo.', '.oGoWWWwWWWWoGo.', '.oGGoWWWWWWoGGo.',
    '..oGGoooooooGo..', '...ooGGgGGGoo...', '.....oooooo.....', '................', '................', '................'], { G: '#7a766a', g: '#5a564c', W: '#f0ece0', w: '#c8c0a8' }],
  nsb_seasnake: [['................', '................', '................', '..oooo..........', '.oBWBWo.oooo....', '.oBWBWooBWBWo...', '..oooo.oBWBWo...', '........oooo....', '.....oooo.......', '....oBWBWo..oooo',
    '....oBWBWo.oBWBW', '.....oooo..oBWBW', '............oooo', '................', '................', '................'], { B: '#2a4a7a', W: '#e8e8f0' }],
  nsb_cymeat: [['................', '................', '....ooooooo.....', '...oRRRRRRRoo...', '..oRRrRRRRRRRo..', '..oRRRRRrRRRRRo.', '.oRRRrRRRRRrRRo.', '.oRRRRRRRRRRRRo.', '.oFFFFFFFFFFFFo.', '..oFfFFfFFfFFo..',
    '...ooooooooooo..', '................', '................', '................', '................', '................'], { R: '#a83a30', r: '#e88070', F: '#8a8478', f: '#5a5650' }],
  nsb_hhmeat: [['................', '....k.k.k.k.....', '...okkkkkkkko...', '..oPPPPPPPPPPo..', '.oPPPpPPPPpPPPo.', '.oPPPPPPPPPPPPo.', '.oPpPPPPpPPPPPo.', '.oWWWWWWWWWWWWo.', '.oPPPPPPPPPPPPo.', '..oPPPpPPPPPPo..',
    '...oooooooooo...', '................', '................', '................', '................', '................'], { P: '#d88a7a', p: '#a85a4a', W: '#f4e8e0', k: '#2a2420' }],
  nsb_shed: [['................', '...............o', '..............oS', '.............oSo', '...oooo.....oSo.', '..oRYRYo...oSo..', '..oRYRYo..oSo...', '...oooooooSo....', '....oRYRYoo.....', '....oRYRYo......',
    '.....oooo.......', '................', '................', '................', '................', '................'], { R: '#c83a2a', Y: '#e8a040', S: '#c8a870' }],
  nsb_haicai: [['................', '.....o....o.....', '....oGo..oPo....', '....oGo.oPPo....', '...oGGo.oPo..o..', '...oGo.oPPo.oGo.', '..oGGo.oPo.oGGo.', '..oGo.oPPo.oGo..', '..oGGooPo.oGGo..', '...oGGoPPoGGo...',
    '....oGGPPGGo....', '....oooooooo....', '................', '................', '................', '................'], { G: '#2e6a42', P: '#5a3a6a' }],
  nsb_jiao: [['................', '.......oo.......', '......oGGo......', '......oGGo......', '....ooyYYoo.....', '...oyYYoyYYo....', '..oyYYo.oyYYo...', '..oYYo..oYYYo...', '.oyYYo..oyYYo...', '.oYYo....oYYo...',
    '.oYYo....oYYo...', '..oo......oo....', '................', '................', '................', '................'], { G: '#4a7a32', Y: '#e8d050', y: '#a8b040' }],
  nsb_jiang: [['................', '......o..o......', '.....oGooGo.....', '.....oGooGo.....', '......oGGo......', '...ooooGGoooo...', '..oPPPpPPPpPPo..', '.oPPpPPPPpPPPPo.', '.oPPPPoooPPPpo..', '..oPPo...oPPo...',
    '...oo.....oo....', '................', '................', '................', '................', '................'], { G: '#4a8a3a', P: '#e0b0a0', p: '#9a6050' }],
  nsb_cane: [['............oGo.', '...........oGGo.', '..........oPPo..', '.........oPWo...', '........oPPo....', '.......oPPo.....', '......oWPo......', '.....oPPo.......', '....oPPo........', '...oPWo.........',
    '..oPPo..........', '.oPPo...........', 'oPPo............', 'ooo.............', '................', '................'], { P: '#6a3a5a', W: '#d8c8a8', G: '#5a9a42' }],
  r_nsb_fan: [['................', '................', '.......oo.......', '......oWWo......', '.....oWWWWo.....', '....oWWWWWWo....', '...oWWWBWWWWo...', '...oWWGGGWWWo...', '..oWWGGGGGWWWo..', '..oWWWGGGWWWWo..',
    '.oWWWWWWWWWWWWo.', '.oooooooooooooo.', '................', '................', '................', '................'], { W: '#f4f0e6', G: '#4a9a5a', B: '#6ac8f0' }],
  r_nsb_zheng: [['................', '................', '................', '...oooooooooo...', '..oWWWWWWWWWWo..', '.oWWoooooooWWWo.', '.oWoBBBBBBBoWWo.', '.oWoBByByBBkoWo.', '.oWoBBBBByBBoWo.', '.oWWoooooooWWWo.',
    '..oWWWWWWWWWWo..', '...oooooooooo...', '................', '................', '................', '................'], { W: '#e8eef0', B: '#8ab0c8', y: '#e8c060', k: '#2a2a2a' }],
  r_nsb_shemen: [['................', '......oooo......', '.....oKKKKo.....', '...oooooooooo...', '..oCRRYRRYRRCo..', '.oCCRRRRRRRRCCo.', '.oCCCRYRRRYCCCo.', '.oCCCCCCCCCCCCo.', '.oCcCCCCCCCcCCo.', '..oCCCCCCCCCCo..',
    '...oooooooooo...', '................', '................', '................', '................', '................'], { C: '#8a4a2a', c: '#5a2e1a', K: '#6a3a24', R: '#a83a20', Y: '#e8a040' }],
  r_nsb_zhou: [['................', '................', '......w..w......', '.......w..w.....', '...oooooooooo...', '..oWWYWWWWYWWo..', '.oWWWWWYWWWWWWo.', '.oBoWWWWWWYWoBo.', '..oBoooooooooBo.', '...oBBBBBBBBBo..',
    '....ooooooooo...', '................', '................', '................', '................', '................'], { W: '#f4f0e6', Y: '#e8b040', B: '#3a6a9a', w: '#d8e0e8' }]
};
for (const id in NSB_FOOD_ICON) ICON_FIX[id] = () => fixPX(NSB_FOOD_ICON[id][0].map(r => r.padEnd(16, '.').slice(0, 16)), Object.assign({ o: '#0d0c0a' }, NSB_FOOD_ICON[id][1]));
// 菜的 8×8（地上、鍋子面板；照 cook.js 的 ck_ 那幾個）
Object.assign(ICONS, {
  nsb_fan: [['...oo...', '..oWWo..', '.oWBWWo.', '.oGGGWo.', 'oWGGGWWo', 'oWWWWWWo', 'oooooooo', '........'], { W: '#f4f0e6', G: '#4a9a5a', B: '#6ac8f0' }],
  nsb_zheng: [['........', '.oooooo.', 'oWoooooW', 'oWBByBkW', 'oWBBBByW', 'oWoooooW', '.oooooo.', '........'], { W: '#e8eef0', B: '#8ab0c8', y: '#e8c060', k: '#2a2a2a' }],
  nsb_shemen: [['..oooo..', '.oKKKKo.', 'oooooooo', 'oCRYRYCo', 'oCRRRRCo', 'oCCCCCCo', '.oooooo.', '........'], { C: '#8a4a2a', K: '#6a3a24', R: '#a83a20', Y: '#e8a040' }],
  nsb_zhou: [['..w..w..', '...w..w.', '.oooooo.', 'oWYWWYWo', 'oBWWYWBo', '.oBBBBo.', '..oooo..', '........'], { W: '#f4f0e6', Y: '#e8b040', B: '#3a6a9a', w: '#d8e0e8' }]
});
