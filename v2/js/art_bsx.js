'use strict';
/* V2-UA 北山的地城、節、活動、事件的畫（第 35 批）。物件 6000–6099、地表 300–314（V2-UA 分到的段）。
 * 地城的地與牆畫進地圖底圖（bsxDunGround）：凍兵道是青黑的磚、白霜、亮的滑冰地（斜斜的反光線）；子神裂口是黑冰、冷藍的反光。
 * 物件：冰牆裂隙、冰裡封著的東西、冰柱、鼠洞、燈台、繩梯、鼠啃的骨堆、子神台；大閱的方陣、玄武大旗、鼓、石鎖；長夜火的大火堆、
 * 圍火的木頭、冰燈陣；冰釣會的秤、圍觀的人；事件的牆破口、徵人的桌、排隊的人、陷住的糧隊、囤糧、海獸、封門的板子、路上碰到的人與物、送上牆的箭油。
 * 敵人：凍兵、凍將（人形）；冰蝨、子鼠群、盲鼬、子神殘影（手畫）。物品圖示七樣。 */
Object.assign(G, { BSX_DFLOOR: 300, BSX_DPATH: 301, BSX_SLICK: 302, BSX_RFLOOR: 303 });
Object.assign(GC, { [G.BSX_DFLOOR]: '#3a4652', [G.BSX_DPATH]: '#2c343c', [G.BSX_SLICK]: '#a8d8ea', [G.BSX_RFLOOR]: '#12161c' });
Object.assign(O, { BSX_CRACK: 6000, BSX_FROZE: 6001, BSX_PILLAR: 6002, BSX_WALL: 6003, BSX_UP: 6004, BSX_DN: 6005, BSX_RHOLE: 6006, BSX_LAMPST: 6007, BSX_BONES: 6008, BSX_ZALTAR: 6009,
  BSX_RANK: 6010, BSX_FLAG: 6011, BSX_DRUM: 6012, BSX_STONE: 6013, BSX_FIRE: 6014, BSX_LOG: 6015, BSX_LAMPS: 6016, BSX_SCALE: 6017, BSX_CROWD: 6018,
  BSX_BREACH: 6019, BSX_RECRUIT: 6020, BSX_QUEUE: 6021, BSX_CONVOY: 6022, BSX_HOARD: 6023, BSX_SEAL: 6024, BSX_BOARD: 6025, BSX_MEET: 6026, BSX_SUPPLY: 6027 });
Object.assign(O, { BSX_STOVE: 6600, GN_BSX_JIU: 6601, GN_BSX_MEI: 6602, GN_BSX_RONG: 6603 });   // 第 36 批 VA：灶、三種採集點
(function () {
  const d = (id, n, b, l, t, mini) => { ODEF[id] = { n, b: !!b, s: false, l: l || 0, t: t || '' }; if (mini) ODEF[id].mini = mini; };
  d(O.BSX_CRACK, '冰牆裂隙', 1, 0, '', '#0e1820'); d(O.BSX_FROZE, '冰裡封著的東西', 1, 0, '', '#9cc4d4'); d(O.BSX_PILLAR, '冰柱', 1, 0, '一根從地上長到頂的冰柱，滑溜溜的。', '#cfeaf4');
  d(O.BSX_WALL, '牆', 1, 0, '', '#1a222a'); d(O.BSX_UP, '往上', 1, 0, '', '#e8d8a0'); d(O.BSX_DN, '往下', 1, 0, '', '#e8d8a0');
  d(O.BSX_RHOLE, '鼠洞', 1, 0, '', '#3a0a0a'); d(O.BSX_LAMPST, '燈台', 1, 0, '', '#8ac4dc'); d(O.BSX_BONES, '啃過的骨頭', 1, 0, '一堆骨頭，每一根都被啃得發亮。', '#c8c0b0');
  d(O.BSX_ZALTAR, '子神台', 1, 0, '', '#2a1a1a');
  d(O.BSX_RANK, '列陣的玄武兵', 1, 0, '黑甲黑盔，排得跟尺量過一樣。一動也不動，只有呼出的白氣在飄。', '#1e1e26'); d(O.BSX_FLAG, '玄武大旗', 1, 0, '一丈多高的黑旗，龜蛇盤在當中。', '#1e1e26');
  d(O.BSX_DRUM, '閱兵鼓', 1, 0, '牛皮大鼓架在木架上，鼓面畫著龜蛇。一敲，整片雪原都在震。', '#8a2a22'); d(O.BSX_STONE, '石鎖', 1, 0, '', '#5a5a62');
  d(O.BSX_FIRE, '長夜的大火', 1, 6, '', '#f2a040'); d(O.BSX_LOG, '圍火的木頭', 1, 0, '劈開的一截樹幹，給守夜的人坐。', '#6a4a32'); d(O.BSX_LAMPS, '冰燈陣', 1, 3.4, '', '#cfeaf4');
  d(O.BSX_SCALE, '冰釣會的秤', 1, 0, '', '#8a6a4a'); d(O.BSX_CROWD, '圍觀的人', 1, 0, '裹得只露兩隻眼睛的人，跺著腳看熱鬧。', '#6a5a4a');
  d(O.BSX_BREACH, '冰牆破口', 1, 0, '冰牆塌了一段，碎冰堆成坡，風從牆外直灌進來。', '#3a4a5a'); d(O.BSX_RECRUIT, '徵人上牆的桌子', 1, 0, '', '#6a4a32');
  d(O.BSX_QUEUE, '排隊領糧的人', 1, 0, '一個挨一個，手裡捏著糧牌，沒人說話。', '#4a5a6a'); d(O.BSX_CONVOY, '陷住的糧隊', 1, 0, '', '#6a5a4a');
  d(O.BSX_HOARD, '一堆糧袋', 1, 0, '', '#8a7a5a'); d(O.BSX_SEAL, '海獸', 1, 0, '', '#5a5a5e'); d(O.BSX_BOARD, '釘上的門板', 1, 0, '店門口橫釘了兩塊木板：鬧過事，暫不開門。', '#6a5040');
  d(O.BSX_MEET, '路上碰到的', 1, 0, '', '#e8c080'); d(O.BSX_SUPPLY, '送上牆的箭油', 1, 0, '', '#6a5a3a');
  d(O.BSX_STOVE, '灶', 1, 3, '', '#8a4a32'); d(O.GN_BSX_JIU, '山韭', 1); d(O.GN_BSX_MEI, '寒莓', 1); d(O.GN_BSX_RONG, '枯樺', 1);
})();

/* ---------- 地城的地與牆（畫進底圖） ---------- */
const BSXG = { brick: ['#34404c', '#3c4856', '#2e3a46', '#46525e'], path: ['#262e36', '#2c343c', '#323a42', '#22282e'], slick: ['#a8d8ea', '#bce4f2', '#cdeef8', '#98cce0'],
  rift: ['#0e1216', '#12161c', '#161c22', '#0a0e12'] };
function bsxDunGround(g) {
  const rift = CUR_MAP === 'bsxz', W = (x, y) => !inb(x, y) || OB[K(x, y)] === O.BSX_WALL;
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) {
    const px = tx * 16, py = ty * 16, t = GR[K(tx, ty)];
    if (W(tx, ty)) {
      let near = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!W(tx + dx, ty + dy)) near = 1;
      if (!near) { R(g, '#05070a', px, py, 16, 16); continue; }
      if (!W(tx, ty + 1)) {   // 南面牆：凍兵道是青黑磚帶霜；裂口是黑冰，洞裡密密的小紅眼
        if (rift) { for (let i = 0; i < 16; i++) { const v = vnoise((px + i) / 4, ty, 6011); R(g, v < .5 ? '#0c1218' : '#16222c', px + i, py, 1, 14); } R(g, 'rgba(140,200,230,.35)', px, py, 16, 1);
          if (h2(tx, ty, 6012) < .35) for (let i = 0; i < 3; i++) { const x = px + 2 + (h2(tx, ty, 6013 + i) * 11 | 0), y = py + 3 + (h2(tx, ty, 6016 + i) * 8 | 0); R(g, '#050505', x - 1, y - 1, 3, 3); R(g, '#d83a2a', x, y, 1, 1); } }
        else { R(g, '#1a2028', px, py, 16, 16); for (let r = 0; r < 4; r++) for (let q = -1; q < 2; q++) { const x0 = q * 8 + (r % 2 ? 4 : 0), a = Math.max(0, x0), b = Math.min(16, x0 + 7); if (b > a) R(g, h2(tx * 2 + q, ty * 4 + r, 6020) < .5 ? '#3a4a5a' : '#2e3c4a', px + a, py + r * 4, b - a, 3); }
          R(g, '#e8f2f6', px, py, 16, 1); for (let i = 0; i < 16; i += 3) if (h2(tx * 16 + i, ty, 6021) < .5) R(g, 'rgba(232,242,246,.7)', px + i, py + 1, 2, 1 + (h2(i, ty, 6022) * 3 | 0)); }
        R(g, '#06080a', px, py + 14, 16, 2);
      } else for (let j = 0; j < 16; j += 4) for (let i = 0; i < 16; i += 4) R(g, rift ? ['#06080a', '#0a0e12', '#080a0e'][(h2(tx * 4 + i, ty * 4 + j, 6023) * 3) | 0] : ['#10161c', '#161e26', '#0c1216'][(h2(tx * 4 + i, ty * 4 + j, 6024) * 3) | 0], px + i, py + j, 4, 4);
      continue;
    }
    if (t === G.BSX_DFLOOR) {   // 青黑的方磚，磚縫積霜
      R(g, '#1e262e', px, py, 16, 16);
      for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) R(g, BSXG.brick[(h2(tx * 2 + i, ty * 2 + j, 6030) * 4) | 0], px + i * 8 + 1, py + j * 8 + 1, 7, 7);
      for (let i = 0; i < 16; i++) if (vnoise((px + i) / 5, py / 5, 6031) > .55) R(g, 'rgba(226,238,244,.55)', px + i, py + (i % 2 ? 8 : 0), 1, 1);
      if (h2(tx, ty, 6032) < .12) R(g, 'rgba(232,242,246,.4)', px + 2 + (h2(tx, ty, 6033) * 9 | 0), py + 4, 4, 3);
    } else if (t === G.BSX_DPATH) {
      for (let j = 0; j < 16; j += 2) for (let i = 0; i < 16; i += 2) R(g, BSXG.path[(vnoise((px + i) / 6, (py + j) / 6, 6034) * 4) | 0], px + i, py + j, 2, 2);
      if (h2(tx, ty, 6035) < .2) R(g, '#8a929a', px + 4 + (h2(tx, ty, 6036) * 8 | 0), py + 9, 2, 1);
    } else if (t === G.BSX_SLICK) {   // 滑冰地：亮，斜的反光線，一眼看得出
      for (let j = 0; j < 16; j += 2) for (let i = 0; i < 16; i += 2) R(g, BSXG.slick[(vnoise((px + i) / 8, (py + j) / 8, 6037) * 4) | 0], px + i, py + j, 2, 2);
      for (let i = 0; i < 16; i++) { const y = (i + tx * 5 + ty * 3) % 16; R(g, 'rgba(255,255,255,.75)', px + i, py + y, 1, 1); if (y + 1 < 16) R(g, 'rgba(255,255,255,.35)', px + i, py + y + 1, 1, 1); }
      R(g, 'rgba(120,170,200,.5)', px, py + 15, 16, 1); R(g, 'rgba(120,170,200,.5)', px + 15, py, 1, 16);
    } else if (t === G.BSX_RFLOOR) {   // 黑冰：底下偶爾一點冷藍的反光
      for (let j = 0; j < 16; j += 2) for (let i = 0; i < 16; i += 2) R(g, BSXG.rift[(vnoise((px + i) / 7, (py + j) / 7, 6038) * 4) | 0], px + i, py + j, 2, 2);
      if (h2(tx, ty, 6039) < .16) R(g, 'rgba(120,190,230,.45)', px + 2 + (h2(tx, ty, 6040) * 10 | 0), py + 3 + (h2(tx, ty, 6041) * 9 | 0), 3, 1);
      if (h2(tx, ty, 6042) < .08) R(g, '#3a2a22', px + 4 + (h2(tx, ty, 6043) * 7 | 0), py + 10, 2, 1);   // 鼠屎
    }
  }
}

/* ---------- 物件 ---------- */
function buildBsxSprites() {
  const sh = (g, x, y, w) => { R(g, 'rgba(20,24,40,.22)', x + 1, y, w - 2, 1); R(g, 'rgba(20,24,40,.28)', x, y + 1, w, 1); };
  const man = (g, x, y, body, helm, f) => {   // 一個小兵：盔、臉、甲、腿（俯視偏斜）
    R(g, OUT, x, y, 6, 11); R(g, helm, x + 1, y + 1, 4, 2); R(g, '#e8c8a8', x + 2, y + 3, 2, 2); R(g, body, x + 1, y + 5, 4, 4); R(g, shade(body, .7), x + 1, y + 8, 4, 1);
    R(g, '#14141a', x + 1, y + 9, 1, 2); R(g, '#14141a', x + 4, y + 9, 1, 2); R(g, 'rgba(240,244,248,.6)', x + 4 + (f ? 1 : 0), y + 2, 1, 1);
  };
  // 冰牆裂隙：牆面上一道黑縫，縫口結霜，裡頭吹出白氣
  defObj(O.BSX_CRACK, 16, 32, 1, 2, (g, v, f) => {
    R(g, '#cfe6f2', 0, 0, 16, 32); for (let i = 0; i < 16; i++) R(g, i % 5 ? '#b8d6e6' : '#dceef6', i, 0, 1, 30);
    for (let y = 2; y < 30; y++) { const w = 2 + Math.round(Math.sin(y * .4) * 1.5 + (y > 18 ? (y - 18) * .3 : 0)), x = 8 - (w >> 1) + Math.round(Math.sin(y * .7)); R(g, OUT, x - 1, y, w + 2, 1); R(g, '#0a1218', x, y, w, 1); }
    R(g, '#f4fafc', 5, 28, 6, 2); R(g, 'rgba(240,246,250,.55)', 6 + f, 10 - f, 3, 2); R(g, 'rgba(240,246,250,.35)', 7 - f, 6, 2, 2);
  });
  // 冰裡封著的東西：一塊冰，裡頭一團看不清的暗影（0 人形、1 方的、2 蜷著）
  defObj(O.BSX_FROZE, 16, 20, 3, 1, (g, v) => {
    sh(g, 1, 18, 14); R(g, OUT, 1, 2, 14, 17); blob(g, 8, 10, 6.5, 8, 6050 + v, ['#8ab8cc', '#a8d0e0', '#c4e2ee', '#e4f4fa']);
    const c = 'rgba(30,44,60,.7)';
    if (v === 0) { R(g, c, 6, 5, 3, 3); R(g, c, 5, 8, 5, 6); R(g, c, 4, 9, 1, 3); R(g, c, 10, 9, 1, 4); R(g, c, 6, 14, 1, 3); R(g, c, 8, 14, 1, 3); }
    else if (v === 1) { R(g, c, 4, 7, 8, 7); R(g, 'rgba(120,90,50,.6)', 4, 9, 8, 1); }
    else { blob(g, 8, 11, 4, 3, 6053, [c, c, c, c]); R(g, c, 11, 8, 2, 2); }
    R(g, 'rgba(255,255,255,.7)', 3, 4, 1, 5); R(g, 'rgba(255,255,255,.5)', 4, 3, 3, 1);
  });
  defObj(O.BSX_PILLAR, 16, 26, 2, 1, (g, v) => {
    sh(g, 2, 24, 12); R(g, OUT, 3, 1, 10, 25);
    for (let x = 4; x < 12; x++) R(g, x < 6 ? '#f2fafd' : x < 9 ? '#c4e2ee' : '#8ab8cc', x, 2, 1, 23);
    R(g, '#e8f4fa', 4, 2, 8, 2); if (v) R(g, 'rgba(30,44,60,.4)', 7, 10, 2, 6);
  });
  // 樓梯：往上是一道冰階加繩，往下是黑的口子
  defObj(O.BSX_UP, 16, 16, 1, 1, (g) => { R(g, OUT, 2, 1, 12, 14); for (let i = 0; i < 4; i++) { R(g, ['#5a6a7a', '#6a7a8a', '#7a8a9a', '#8a9aaa'][i], 3, 2 + i * 3, 10, 3); R(g, '#dceef6', 3, 2 + i * 3, 10, 1); } R(g, '#a8844a', 8, 0, 1, 15); });
  defObj(O.BSX_DN, 16, 16, 1, 1, (g) => { R(g, OUT, 2, 2, 12, 12); R(g, '#06080a', 3, 3, 10, 10); for (let i = 0; i < 3; i++) R(g, ['#2a343e', '#1e262e', '#141a20'][i], 4 + i, 4 + i * 3, 8 - i * 2, 2); R(g, '#e8f2f6', 3, 3, 10, 1); });
  // 鼠洞：0 開著，洞裡幾點紅眼；1 用石頭堵上了
  defObj(O.BSX_RHOLE, 16, 16, 2, 2, (g, v, f) => {
    R(g, OUT, 3, 6, 10, 8); R(g, '#050404', 4, 7, 8, 6);
    if (!v) { for (const [x, y] of [[5, 9], [8, 8], [10, 11]]) { R(g, '#d83a2a', x + (f && x === 8 ? 1 : 0), y, 1, 1); R(g, '#d83a2a', x + 2 + (f && x === 8 ? 1 : 0), y, 1, 1); } }
    else { blob(g, 8, 10, 4, 3, 6060, ['#4a4a52', '#5a5a62', '#6a6a72', '#7a7a82']); }
  });
  // 燈台：0 冷的空盞；1 點著的鯨脂燈，冷白的光
  defObj(O.BSX_LAMPST, 16, 24, 2, 2, (g, v, f) => {
    sh(g, 3, 22, 10); R(g, OUT, 6, 8, 4, 15); R(g, '#5a6a7a', 7, 9, 2, 13); R(g, OUT, 3, 5, 10, 4); R(g, '#8ac4dc', 4, 6, 8, 2);
    if (v) { R(g, '#e8f6fc', 6, 1 + f, 4, 5 - f); R(g, '#ffffff', 7, 2 + f, 2, 3); R(g, 'rgba(200,240,255,.4)', 3, 0, 10, 6); }
  });
  defObj(O.BSX_BONES, 16, 12, 2, 1, (g, v) => { sh(g, 1, 10, 14); for (let i = 0; i < 5; i++) { const x = 2 + i * 2 + v, y = 4 + (i * 3) % 5; R(g, OUT, x - 1, y - 1, 6, 3); R(g, '#e8e0d0', x, y, 4, 1); R(g, '#c8bca8', x, y + 1, 4, 0.5); } });
  // 子神台：黑石台，台上一枚鼠頭骨
  defObj(O.BSX_ZALTAR, 32, 24, 1, 2, (g, v, f) => {
    sh(g, 2, 22, 28); R(g, OUT, 2, 8, 28, 15); R(g, '#1a1a1e', 3, 9, 26, 13); R(g, '#2a2a30', 3, 9, 26, 2);
    R(g, OUT, 11, 1, 10, 9); R(g, '#e8e0d0', 12, 2, 8, 6); R(g, '#e8e0d0', 15, 7, 2, 2); R(g, '#050505', 13, 4, 2, 2); R(g, '#050505', 17, 4, 2, 2); R(g, f ? '#d83a2a' : '#8a2a22', 13, 4, 1, 1); R(g, f ? '#d83a2a' : '#8a2a22', 17, 4, 1, 1);
  });
  // 列陣的玄武兵：一格兩個，持戟
  defObj(O.BSX_RANK, 16, 22, 2, 2, (g, v, f) => {
    sh(g, 0, 20, 16);
    for (const x of [1, 9]) { man(g, x, 8, '#1e1e26', '#2a2a34', f); R(g, '#8a8a92', x + 5, 1, 1, 18); R(g, '#c8c8d0', x + 4, 0, 3, 2); }
    if (v) R(g, '#6a2a22', 4, 13, 2, 1);
  });
  defObj(O.BSX_FLAG, 16, 44, 1, 2, (g, v, f) => {
    sh(g, 2, 42, 8); R(g, OUT, 2, 1, 3, 42); R(g, '#3a2e24', 3, 2, 1, 40); R(g, '#c8a840', 2, 0, 3, 2);
    for (let x = 0; x < 12; x++) { const dy = Math.round(Math.sin(x * .45 + f * 1.6) * 1.4); R(g, OUT, 4 + x, 3 + dy, 1, 18); R(g, x % 5 === 4 ? '#14141a' : '#24242c', 4 + x, 4 + dy, 1, 16); }
    blob(g, 10, 12, 3.4, 2.6, 6061, ['#2a4a2a', '#3e6a3a', '#5a8a46', '#7aa85a']); for (let i = 0; i < 7; i++) R(g, '#c8a840', 6 + i, 10 + Math.round(Math.sin(i * .9) * 2) + 2, 1, 1);
  });
  defObj(O.BSX_DRUM, 16, 22, 1, 2, (g, v, f) => {
    sh(g, 1, 20, 14); for (const x of [1, 13]) R(g, '#5a3a24', x, 6, 2, 14);
    R(g, OUT, 2, 3 + f, 12, 13); R(g, '#8a2a22', 3, 4 + f, 10, 11); R(g, '#e8dcc0', 3, 4 + f, 10, 3); R(g, '#c8a840', 3, 9 + f, 10, 1);
    blob(g, 8, 5.5 + f, 2.4, 1, 6062, ['#3e6a3a', '#5a8a46', '#5a8a46', '#7aa85a']);
  });
  defObj(O.BSX_STONE, 16, 14, 1, 1, (g) => { sh(g, 1, 12, 14); R(g, OUT, 2, 4, 12, 9); R(g, '#6a6a72', 3, 5, 10, 7); R(g, '#8a8a92', 3, 5, 10, 2); R(g, OUT, 5, 0, 6, 5); R(g, '#4a4a52', 6, 1, 4, 1); R(g, '#4a4a52', 6, 1, 1, 4); R(g, '#4a4a52', 9, 1, 1, 4); });
  // 長夜的大火：兩格寬，柴架成塔，火舌高；0 旺、1 快滅了
  defObj(O.BSX_FIRE, 32, 36, 2, 3, (g, v, f) => {
    sh(g, 2, 34, 28); for (let i = 0; i < 7; i++) { R(g, OUT, 4 + i * 3, 24 - (i % 2) * 2, 4, 10); R(g, i % 2 ? '#6a4a32' : '#7a5a3a', 5 + i * 3, 25 - (i % 2) * 2, 2, 8); }
    R(g, '#3a2418', 5, 31, 22, 3);
    const H = v ? 8 : 22, cols = ['#e8672e', '#f6b23c', '#fff1b0'];
    for (let x = 6; x < 26; x++) { const h = Math.max(2, Math.round(H * (1 - Math.abs(x - 16) / 11) + Math.sin(x * 1.3 + f * 2.1) * 3)); for (let j = 0; j < h; j++) { const t = j / h; R(g, t < .45 ? cols[0] : t < .8 ? cols[1] : cols[2], x, 28 - j, 1, 1); } }
    if (!v) for (let i = 0; i < 4; i++) R(g, '#ffe08a', 8 + i * 5 + f, 4 + ((i * 7 + f * 3) % 8), 1, 1);
  });
  defObj(O.BSX_LOG, 16, 10, 2, 1, (g, v) => { sh(g, 0, 8, 16); R(g, OUT, 0, 2, 16, 7); R(g, v ? '#6a4a32' : '#7a5a3a', 1, 3, 14, 5); R(g, '#9a7a5a', 1, 3, 14, 1); R(g, '#c8a878', 1, 3, 3, 5); R(g, '#8a6a4a', 2, 4, 1, 3); R(g, '#f2f6f9', 5, 2, 8, 1); });
  // 冰燈陣：一圈冰燈，中間空著（0）；1 多一盞你的
  defObj(O.BSX_LAMPS, 32, 24, 2, 2, (g, v, f) => {
    const lamp = (x, y, on) => { R(g, OUT, x - 1, y - 1, 6, 7); R(g, '#a8d0e0', x, y, 4, 5); R(g, on ? (f ? '#ffffff' : '#e8f6fc') : '#5a7a8a', x + 1, y + 1, 2, 3); R(g, 'rgba(200,240,255,.35)', x - 1, y - 3, 6, 3); };
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, x = 14 + Math.round(Math.cos(a) * 11), y = 11 + Math.round(Math.sin(a) * 7); lamp(x, y, 1); }
    if (v) lamp(14, 10, 1);
  });
  // 冰釣會的秤：木架吊大秤，秤盤上一尾魚
  defObj(O.BSX_SCALE, 16, 30, 1, 2, (g, v, f) => {
    sh(g, 1, 28, 14); R(g, OUT, 1, 2, 3, 27); R(g, OUT, 12, 2, 3, 27); R(g, '#7a5a3a', 2, 3, 1, 25); R(g, '#7a5a3a', 13, 3, 1, 25); R(g, OUT, 1, 1, 14, 3); R(g, '#8a6a4a', 2, 2, 12, 1);
    R(g, '#3a3a40', 8, 4, 1, 6); R(g, '#3a3a40', 3 + f, 10, 11, 1); R(g, '#c8a840', 12 + f, 9, 2, 3);
    R(g, OUT, 5, 14, 7, 1); R(g, '#8a8a92', 4, 15, 9, 2); R(g, '#aab8c2', 5, 13, 6, 2); R(g, '#e8eef2', 6, 13, 3, 1);
  });
  // 圍觀的人：一格兩三個裹著皮襖的人
  defObj(O.BSX_CROWD, 16, 18, 3, 2, (g, v, f) => {
    sh(g, 0, 16, 16); const C = [['#6a5a4a', '#8a4a3a'], ['#4a5a6a', '#5a4a6a'], ['#8a7a62', '#5a6a5a']][v];
    for (const [i, x] of [[0, 1], [1, 9]]) { const y = 5 + ((i + f + v) % 2); R(g, OUT, x, y, 7, 11); R(g, '#e8e4d8', x + 1, y + 1, 5, 2); R(g, '#e8c8a8', x + 2, y + 3, 3, 2); R(g, C[i], x + 1, y + 5, 5, 5); R(g, '#2a2420', x + 1, y + 9, 2, 2); R(g, '#2a2420', x + 4, y + 9, 2, 2); R(g, 'rgba(240,244,248,.7)', x + 6, y + 2 - f, 1, 1); }
  });
  defObj(O.BSX_BREACH, 16, 20, 2, 1, (g, v) => { sh(g, 0, 18, 16); blob(g, 8, 12, 7.5, 6, 6063 + v, ['#7aa8bc', '#a8d0e0', '#c4e2ee', '#e4f4fa']); for (let i = 0; i < 4; i++) R(g, OUT, 2 + i * 3, 6 + (i * 5) % 7, 3, 2); R(g, '#3a3a40', 5, 9, 1, 6); });
  defObj(O.BSX_RECRUIT, 16, 18, 1, 2, (g, v, f) => { sh(g, 0, 16, 16); R(g, OUT, 0, 6, 16, 8); R(g, '#7a5a3a', 1, 7, 14, 4); R(g, '#e8e0c8', 3, 7, 6, 3); R(g, '#2a2a30', 4, 8, 4, 1); R(g, '#5a3a24', 1, 11, 2, 5); R(g, '#5a3a24', 13, 11, 2, 5); R(g, '#24242c', 11, 0, 4, 7); R(g, '#c8a840', 12, 2 + f, 2, 2); });
  defObj(O.BSX_QUEUE, 16, 18, 2, 2, (g, v, f) => { sh(g, 0, 16, 16); for (const [i, x] of [[0, 2], [1, 9]]) { const y = 5 + ((i + f) % 2 ? 0 : 1); R(g, OUT, x, y, 6, 11); R(g, '#2a2a30', x + 1, y + 1, 4, 2); R(g, '#e8c8a8', x + 1, y + 3, 4, 2); R(g, v ? '#4a5a6a' : '#5a6a7a', x + 1, y + 5, 4, 5); R(g, '#c8a878', x + 4, y + 6, 2, 2); } });
  // 陷住的糧隊：一輛蓋油布的糧車，輪子陷在雪裡，車邊一頭凍僵的騾子
  defObj(O.BSX_CONVOY, 32, 24, 1, 1, (g) => { sh(g, 0, 22, 32); R(g, OUT, 2, 6, 22, 12); R(g, '#5a5048', 3, 7, 20, 10); R(g, '#4a5a4a', 3, 7, 20, 4); R(g, '#3a4a3a', 3, 10, 20, 1); for (const x of [5, 18]) { R(g, OUT, x, 15, 6, 6); R(g, '#6a4a32', x + 1, 16, 4, 4); } R(g, '#f2f6f9', 2, 17, 26, 4); R(g, OUT, 25, 9, 6, 9); R(g, '#6a5a4a', 26, 10, 4, 6); R(g, '#f2f6f9', 2, 5, 22, 2); });
  defObj(O.BSX_HOARD, 16, 18, 1, 1, (g) => { sh(g, 0, 16, 16); for (const [x, y] of [[1, 7], [8, 7], [4, 2]]) { R(g, OUT, x, y, 8, 9); R(g, '#a89a72', x + 1, y + 1, 6, 7); R(g, '#c8b88a', x + 1, y + 1, 6, 2); R(g, '#2a2a30', x + 3, y + 4, 2, 2); } });
  // 海獸：灰褐油亮的胖身子，0 大的、1 帶著崽
  defObj(O.BSX_SEAL, 16, 12, 2, 2, (g, v, f) => {
    sh(g, 0, 10, 16); R(g, OUT, 1, 3 + f, 13, 7); R(g, '#5a5a5e', 2, 4 + f, 11, 5); R(g, '#7a7a80', 2, 4 + f, 11, 2); R(g, OUT, 11, 1 + f, 5, 5); R(g, '#6a6a70', 12, 2 + f, 3, 3); R(g, '#0a0a0c', 13, 2 + f, 1, 1); R(g, '#3a3a40', 0, 7, 2, 2);
    if (v) { R(g, OUT, 2, 8, 6, 4); R(g, '#c8c8cc', 3, 9, 4, 2); R(g, '#0a0a0c', 6, 9, 1, 1); }
  });
  defObj(O.BSX_BOARD, 16, 16, 1, 1, (g) => { for (const y of [4, 10]) { R(g, OUT, 0, y, 16, 4); R(g, '#8a6a4a', 1, y + 1, 14, 2); R(g, '#3a3a40', 3, y + 1, 1, 1); R(g, '#3a3a40', 12, y + 1, 1, 1); } });
  // 路上碰到的：0 斥候、1 凍住的商人與貨、2 小兵、3 冰下的影子、4 兩個少年、5 雪橇狗
  defObj(O.BSX_MEET, 16, 20, 6, 2, (g, v, f) => {
    sh(g, 1, 18, 14);
    if (v === 0) { man(g, 5, 7, '#3a4a3a', '#2a2a30', f); R(g, '#e8e8e8', 6, 9, 4, 1); }
    else if (v === 1) { R(g, OUT, 8, 9, 8, 9); R(g, '#7a5a3a', 9, 10, 6, 7); R(g, '#f2f6f9', 9, 10, 6, 2); man(g, 1, 7, '#6a4a5a', '#5a4a3a', 0); R(g, 'rgba(200,230,245,.6)', 1, 7, 6, 11); }
    else if (v === 2) { man(g, 5, 7, '#1e1e26', '#2a2a34', f); R(g, '#c8a878', 2, 12, 4, 3); }
    else if (v === 3) { blob(g, 8, 12, 7, 4, 6064, ['#7aa8bc', '#94c3d4', '#a6cfdd', '#c8e4ed']); R(g, 'rgba(14,24,34,.65)', 4 + f, 11, 8, 3); R(g, 'rgba(14,24,34,.65)', 11 + f, 10, 3, 2); }
    else if (v === 4) { man(g, 1, 8, '#8a7a62', '#e8e4d8', f); man(g, 9, 8, '#5a5a52', '#d8d4c8', 1 - f); R(g, '#eef2f4', 3, 11, 2, 1); R(g, '#eef2f4', 11, 11, 2, 1); }
    else { R(g, OUT, 2, 9, 12, 6); R(g, '#c8c8cc', 3, 10, 10, 4); R(g, '#5a5a62', 3, 10, 5, 2); R(g, OUT, 11, 6, 5, 5); R(g, '#d8d8dc', 12, 7, 3, 3); R(g, '#0a0a0c', 14, 8, 1, 1); R(g, '#c83a2a', 10, 11, 2, 1); R(g, OUT, 3 + f, 14, 2, 3); R(g, OUT, 10 - f, 14, 2, 3); }
  });
  defObj(O.BSX_SUPPLY, 16, 16, 1, 1, (g) => { sh(g, 0, 14, 16); R(g, OUT, 1, 6, 8, 9); R(g, '#7a5a3a', 2, 7, 6, 7); for (let i = 0; i < 4; i++) R(g, '#c8c8d0', 3 + i, 2, 1, 6); R(g, OUT, 9, 5, 6, 10); R(g, '#3a3a30', 10, 6, 4, 8); R(g, '#c8a840', 10, 8, 4, 1); });
  // 第 36 批 VA：灶（磚砌，灶口的火，頂上一口鐵鍋冒白氣）
  defObj(O.BSX_STOVE, 16, 20, 1, 2, (g, v, f) => {
    sh(g, 0, 18, 16); R(g, OUT, 0, 6, 16, 13); R(g, '#8a4a32', 1, 7, 14, 11); for (let y = 9; y < 18; y += 3) R(g, '#6a3a26', 1, y, 14, 1);
    R(g, OUT, 4, 12, 8, 6); R(g, '#1a0e08', 5, 13, 6, 5); flame(g, 6, 17, f, 0);
    R(g, OUT, 2, 3, 12, 5); R(g, '#3a3a40', 3, 4, 10, 3); R(g, '#5a5a62', 3, 4, 10, 1); R(g, 'rgba(236,240,244,.7)', 5 + f, 0, 2, 3); R(g, 'rgba(236,240,244,.5)', 9 - f, 1, 2, 2);
  });
  // 山韭：雪裡冒出一叢細綠葉；採過剩一個雪窩
  defObj(O.GN_BSX_JIU, 16, 16, 2, 1, (g, v) => {
    sh(g, 3, 13, 10); R(g, '#f2f6f8', 3, 12, 10, 2); R(g, '#c8d4dc', 4, 13, 8, 1);
    if (v) { R(g, '#8a9aa4', 6, 12, 4, 1); return; }
    for (const [x, h] of [[5, 7], [7, 9], [8, 6], [10, 8], [11, 5]]) { R(g, OUT, x - 1, 12 - h, 3, h + 1); R(g, '#5a9a3a', x, 12 - h, 1, h); }
    R(g, '#8ac85a', 7, 4, 1, 2); R(g, '#f0ece0', 6, 11, 5, 1);
  });
  // 寒莓：雪上一叢矮灌木掛紅果；採過只剩枝
  defObj(O.GN_BSX_MEI, 16, 16, 2, 1, (g, v) => {
    sh(g, 2, 13, 12); blob(g, 8, 9, 6, 4, 6602, [OUT, '#2e4a34', '#3a6a44', '#5a8a5a']); R(g, '#eef4f8', 3, 6, 4, 1); R(g, '#eef4f8', 9, 5, 4, 1);
    if (v) return;
    for (const [x, y] of [[4, 9], [7, 8], [10, 10], [12, 8], [6, 11], [9, 6]]) { R(g, OUT, x - 1, y - 1, 3, 3); R(g, '#d8323a', x, y, 1, 1); }
  });
  // 枯樺：白皮黑紋的樹樁，側面一顆黑疙瘩（樺樹茸）；採過只剩樹樁
  defObj(O.GN_BSX_RONG, 16, 20, 2, 1, (g, v) => {
    sh(g, 2, 18, 12); R(g, OUT, 4, 2, 8, 17); R(g, '#e8e4dc', 5, 3, 6, 15); R(g, '#c8c4bc', 9, 3, 2, 15);
    for (const [x, y] of [[5, 5], [8, 8], [6, 12], [9, 15], [7, 3]]) R(g, '#2a2a2a', x, y, 2, 1);
    R(g, OUT, 4, 1, 8, 2); R(g, '#b8b0a4', 5, 1, 6, 1);
    if (v) return;
    R(g, OUT, 10, 8, 5, 6); R(g, '#2a2420', 11, 9, 3, 4); R(g, '#c8902a', 12, 10, 1, 2);
  });
}
{ const BR0 = buildRoadSprites; buildRoadSprites = function () { BR0(); buildBsxSprites(); }; }

/* ---------- 敵人 ---------- */
const BSX_SPR = {
  louse: [[   // 冰蝨：一群半透明的白蟲
    '................', '..o.....o.......', '.oWo...oWo...o..', '.oWWo..oWWo.oWo.', '..ok....ok..oWWo', '...........ok...', '....o.......o...', '...oWo.....oWo..',
    '...oWWo....oWWo.', '....ok.....ok...', '.o......o.......', 'oWo....oWo......', 'oWWo...oWWo..o..', '.ok.....ok..oWo.', '............oWWo', '.............ok.'], [
    '................', '.o.....o........', 'oWo...oWo....o..', 'oWWo..oWWo..oWo.', '.ok....ok...oWWo', '............ok..', '.....o.......o..', '....oWo.....oWo.',
    '....oWWo....oWWo', '.....ok.....ok..', '..o......o......', '.oWo....oWo.....', '.oWWo...oWWo..o.', '..ok.....ok..oWo', '.............oWW', '..............ok']],
  rats: [[   // 子鼠群：黑黑一團，好多紅眼
    '................', '...oo.....oo....', '..oBBo...oBBo...', '..oRBBo.oBRBo...', '...oBBBoBBBBo.o.', '.oo.oBBBBBBo.oBo', 'oBBo.oBBBBo.oBRo', 'oRBBooBBBBBooBBo',
    '.oBBBBBBRBBBBBo.', '..oBBBBBBBBBBo..', '.oBBRBBBBBBRBBo.', 'oBBBBBBoBBBBBBBo', 'oBBo.oBBo.oBBBo.', '.oo..oBBo..ooo..', '.....o..o.......', '................'], [
    '................', '..oo.....oo.....', '.oBBo...oBBo....', '.oRBBo.oBRBo....', '..oBBBoBBBBo..o.', 'oo..oBBBBBBo.oBo', 'BBo..oBBBBo.oBRo', 'RBBooBBBBBBooBBo',
    'oBBBBBBRBBBBBBo.', '.oBBBBBBBBBBBo...', 'oBBRBBBBBBRBBo..', 'BBBBBBBoBBBBBBo.', 'BBo.oBBo.oBBBo..', 'oo..oBBo..ooo...', '....o..o........', '................']],
  weasel: [[   // 盲鼬：細長白身子，閉著的眼
    '................', '................', '..........oo....', '.........oWWo...', '........oWWWWo..', '.......oWWWkWWo.', '.ooo..oWWWWWWo..', 'oWWWooWWWWWo....',
    '.oWWWWWWWWWo....', '..oWWWWWWWo.....', '...oWWoWWo......', '...oWo.oWo......', '...oo..oo.......', '................', '................', '................'], [
    '................', '................', '...........oo...', '..........oWWo..', '.........oWWWWo.', '........oWWWkWWo', '.ooo...oWWWWWWo.', 'oWWWoooWWWWWo...',
    '.oWWWWWWWWWWo...', '..ooWWWWWWWo....', '....oWo.oWWo....', '....oo...oWo....', '..........oo....', '................', '................', '................']],
  zishen: [[   // 子神殘影：一團黑影，鼠的輪廓，滿身紅眼
    '.....oooooo.....', '...ooSSSSSSoo...', '..oSSRSSSSRSSo..', '.oSSSSSSSSSSSSo.', 'oSSRSSSSSSSSRSSo', 'oSSSSSRRSRRSSSSo', 'oSSSSSSSSSSSSSSo', '.oSSRSSSSSSRSSo.',
    '.oSSSSSSSSSSSSo.', 'oSSSSRSSSSRSSSSo', 'oSRSSSSSSSSSSRSo', '.oSSSSSSSSSSSSo.', '..oSSo.SS.oSSo..', '..oSo..SS..oSo..', '...o...oo...o...', '................'], [
    '................', '.....oooooo.....', '...ooSSSSSSoo...', '..oSSRSSSSRSSo..', '.oSSSSSSSSSSSSo.', 'oSSRSSSSSSSSRSSo', 'oSSSSSRRSRRSSSSo', 'oSSSSSSSSSSSSSSo',
    '.oSSRSSSSSSRSSo.', '.oSSSSSSSSSSSSo.', 'oSSSSRSSSSRSSSSo', 'oSRSSSSSSSSSSRSo', '.oSSSSSSSSSSSSo.', '..oSSo.SS.oSSo..', '..oSo..SS..oSo..', '...o...oo...o...']]
};
const BSX_PAL = { louse: { o: '#4a6a7a', W: '#e4f2f8', k: '#1a2a34' }, rats: { o: '#050505', B: '#2a2224', R: '#e83a2a' }, weasel: { o: '#3a3a40', W: '#eeeae0', k: '#8a8a90' },
  zishen: { o: 'rgba(0,0,0,.85)', S: 'rgba(14,10,14,.82)', R: '#ff4a32' } };
const BSX_SPRC = {};
function bsxSprite(id, now) {
  const fs = BSX_SPR[id], f = ((now / 380) | 0) % fs.length, key = id + f;
  if (!BSX_SPRC[key]) { const [c, g] = mkc(16, 16); PX(g, fs[f], BSX_PAL[id], 0, 0); BSX_SPRC[key] = c; }
  return BSX_SPRC[key];
}
{ const CS0 = charSprite; charSprite = function (look, back) { return look && look.bsx ? bsxSprite(look.bsx, performance.now()) : CS0(look, back); }; }

/* ---------- 物品圖示 ---------- */
const BSX_ICON = {
  bsx_jia: [['................', '...oooooooooo...', '..oKKKKKKKKKKo..', '.oKkKKKKKKKKkKo.', '.oKKKgKKKKgKKKo.', '.oKKKKKKKKKKKKo.', '..oKkKKKKKKkKo..', '..oKKKKKKKKKKo..', '..oKKKgKKgKKKo..', '..oKKKKKKKKKKo..', '..oKkKKKKKKkKo..', '...oKKKKKKKKo...', '...oKKKKKKKKo...', '....oooooooo....', '................', '................'], { K: '#2a2e36', k: '#5a6270', g: '#c8a840' }],
  bsx_sui: [['................', '.......oo.......', '......oWWo......', '.....oWBBWo.....', '....oWBBBBWo....', '...oWBBwBBBWo...', '...oWBBBBBBWo...', '..oWBBBBwBBBWo..', '..oWBwBBBBBBWo..', '..oWBBBBBBBBWo..', '...oWBBBBBBWo...', '....oWWBBWWo....', '.....ooWWoo.....', '.......oo.......', '................', '................'], { W: '#e8f6fc', B: '#8ac4dc', w: '#ffffff' }],
  bsx_qi: [['................', '..o.............', '..oKKKKKKKKo....', '..oKKKKKKKKKo...', '..oKKgGGgKKKKo..', '..oKKGGGGGKKKo..', '..oKKgGGgKKKo...', '..oKKKKKKKKo....', '..oWWWWWWo......', '..o.............', '..o.............', '..o.............', '..o.............', '..o.............', '.ooo............', '................'], { K: '#24242c', g: '#c8a840', G: '#5a8a46', W: '#e8f2f6' }],
  bsx_zigu: [['................', '................', '.....oooo.......', '....oWWWWo......', '...oWWkWWWo.....', '...oWWWWWWWo....', '..oWWWWkWWWWo...', '..oWWWWWWWWWo...', '...oWWWkWWWo....', '....oWWWWWo.....', '.....oWWWo..o...', '......oWo..oRo..', '.......o....o...', '................', '................', '................'], { W: '#e8e0d0', k: '#8a7a6a', R: '#d83a2a' }],
  bsx_shumu: [['................', '......oooo......', '.....o....o.....', '....o......o....', '.....o....o.....', '......oooo......', '.....oKKKKo.....', '....oKKRRKKo....', '...oKKRrrRKKo...', '...oKKRrrRKKo...', '....oKKRRKKo....', '.....oKKKKo.....', '......oooo......', '................', '................', '................'], { K: '#1a1a1e', R: '#c83a2a', r: '#ff8a6a' }],
  bsx_bing: [['................', '................', '....oooooooo....', '...oYYYYYYYYo...', '..oYyYYYYYYyYo..', '..oYYYYKKYYYYo..', '..oYYYKKKKYYYo..', '..oYYYYKKYYYYo..', '..oYyYYYYYYyYo..', '...oYYYYYYYYo...', '....oooooooo....', '................', '................', '................', '................', '................'], { Y: '#d8b878', y: '#b8945a', K: '#24242c' }],
  bsx_supply: [['................', '..I.I.I.........', '..I.I.I.........', '..ooooooo.......', '..oWoWoWo.......', '..oWoWoWo..ooo..', '..oWoWoWo.oJJJo.', '..oRRRRRo.oJjJo.', '..oWoWoWo.oJJJo.', '..oWoWoWo.oJJJo.', '..oWoWoWo.oJJJo.', '..oRRRRRo.oJJJo.', '..oWoWoWo..ooo..', '..ooooooo.......', '................', '................'], { I: '#c8c8d0', W: '#a87a54', R: '#8a2a22', J: '#6a5a3a', j: '#e8c060' }],
  bsx_tang: [['................', '.....w...w......', '......w...w.....', '.....w...w......', '................', '..oooooooooooo..', '..oSSSSSSSSSSo..', '..oSsSSSSSsSSo..', '...oSSSSSSSSo...', '...oBBBBBBBBo...', '....oBBBBBBo....', '.....oooooo.....', '................', '................', '................', '................'], { S: '#c89a5a', s: '#e8c88a', B: '#7a5a3a', w: '#e8eef2' }]
};
// 第 36 批 VA：北山的魚、肉、草木與菜
Object.assign(BSX_ICON, {
  bsx_hua: [['................', '................', '................', '................', '..........ooo...', '.oo....oooRRRo..', 'oRRoooRRRRRRRRo.', '.oRRRRRRRRRRkRRo', '.oSSSSSSSSSSSSSo', 'oSSoooSSSSSSSSo.', '.oo...oooSSSoo..', '.........ooo....', '................', '................', '................', '................'], { R: '#c8462e', S: '#c8b89a', k: '#0d0c0a' }],
  bsx_xi: [['................', '....o.o.o.o.....', '...oFoFoFoFo....', '...oFFFFFFFFo...', 'oo.oBBBBBBBBBo..', 'oBooBBBBBBBBBBo.', 'oBBBBbBBbBBBkBBo', 'oBooBBBBBBBBBBo.', 'oo.oBBBBBBBBBo..', '...oFFFFFFFFo...', '...oFoFoFoFo....', '....o.o.o.o.....', '................', '................', '................', '................'], { F: '#9ac0e0', B: '#5a7a9a', b: '#3a5a7a', k: '#0d0c0a' }],
  bsx_yi: [['................', '................', '..........o.o...', '.........oEoEo..', '.oo.....oHHHHHo.', 'oSSoooooHHkHHHo.', '.oSSSSSSSHHHHHHo', '.oSSsSSsSHHHHNNo', 'oSSoooooHHHHHHo.', '.oo.....oHHHHo..', '.........oooo...', '................', '................', '................', '................', '................'], { S: '#7a8a96', s: '#5a6a76', H: '#a88a62', E: '#6a4a32', N: '#2a1a10', k: '#0d0c0a' }],
  bsx_langrou: [['................', '................', '.....oooooo.....', '...ooMMMMMMoo...', '..oMMMmMMMMMMo..', '.oMMMMMMMmMMMMo.', '.oMmMMMMMMMMMWo.', 'oMMMMMMmMMMMWWo.', 'oMMMMMMMMMMMWWoo', '.oMMmMMMMMMWWoWo', '..oMMMMMMMWWo.oo', '...ooMMMMWWo....', '.....oooooo.....', '................', '................', '................'], { M: '#9a4a42', m: '#7a3a34', W: '#e8e0d0' }],
  bsx_zhurou: [['................', '................', '................', '..oooooooooooo..', '.oWWWWWWWWWWWWo.', '.oWWWwWWWWWwWWo.', '.oMMMMMMMMMMMMo.', '.oMMmMMMMMmMMMo.', '.oWWWWWWWWWWWWo.', '.oMMMMMMmMMMMMo.', '.oMmMMMMMMMMMMo.', '..oooooooooooo..', '................', '................', '................', '................'], { M: '#b85a4a', m: '#8a3a30', W: '#f0e8d8', w: '#d8ccb8' }],
  bsx_shourou: [['................', '................', '................', '....oooooooo....', '..ooGGGGGGGGoo..', '.oGGRRRRRRRRGGo.', 'oGRRRrRRRRRRRRGo', 'oGRRRRRRRrRRRRGo', 'oGRRrRRRRRRRRRGo', 'oGRRRRRRRRRrRRGo', '.oGRRRRRRRRRRGo.', '..ooGGGGGGGGoo..', '....oooooooo....', '................', '................', '................'], { G: '#5a5a5e', R: '#8a2a2a', r: '#6a1a1e' }],
  bsx_jiucai: [['................', '....o..o..o.....', '...oGo.oGooGo...', '...oGooGGoGo....', '....oGoGoGGo....', '....oGGGGGo.....', '.....oGGGGo.....', '.....oGgGGo.....', '.....ogGgGo.....', '.....oRRRRo.....', '.....oGgGgo.....', '.....oWWWWo.....', '.....oWWWWo.....', '......oWWo......', '......o..o......', '................'], { G: '#5a9a3a', g: '#3a7a2a', R: '#c84a3a', W: '#f0ece0' }],
  bsx_mei: [['................', '................', '.......oo.......', '......oLLo......', '.....oLLo.......', '...ooo.ooo......', '..oRRro.oRRo....', '..oRwRoooRwRo...', '..oRRRooRRRRo...', '...oooRRwRRoo...', '.....oRRRRRo....', '......ooooo.....', '....WWWWWWWW....', '................', '................', '................'], { R: '#d8323a', r: '#a82028', w: '#ffd8d8', L: '#3a7a4a', W: '#e8f0f4' }],
  bsx_rong: [['................', '..oooooooooo....', '..oWWWWWWWWo....', '..oWkWWWWkWo....', '..oWWWWWWWWoo...', '..oWWoooooKKo...', '..oWoKKKKKKKKo..', '..oWoKkKKYKKKKo.', '..oWoKKKKKKkKKo.', '..oWoKKYKKKKKo..', '..oWWoKKKKKKo...', '..oWWWooooooo...', '..oWkWWWWkWo....', '..oWWWWWWWWo....', '..oooooooooo....', '................'], { W: '#e8e4dc', k: '#3a3a3a', K: '#2a2420', Y: '#c8902a' }],
  r_bsx_heluo: [['................', '....w...w.......', '.....w...w......', '....w...w.......', '................', '.oooooooooooooo.', '.oSSSSSSSSSSSSo.', '.oSRRSSgSSRRSSo.', '..oSSSgSSSSSSo..', '..oBBBBBBBBBBo..', '...oBbBBBBBbo...', '....oBBBBBBo....', '.....oooooo.....', '................', '................', '................'], { S: '#f0ece0', R: '#dc6350', g: '#5fa04a', B: '#5a6a7a', b: '#8a9aaa', w: '#e8eef2' }],
  r_bsx_langdun: [['................', '.....w..w.......', '......w..w......', '.....w..w.......', '..oooooooooooo..', '.oBBMMgBBMMgBBo.', '.oBMMBBgMMBBBBo.', 'ooJJJJJJJJJJJJoo', 'oJJjJJJJJJJJjJJo', '.oJJJJJJJJJJJJo.', '.oJJJJJJJJJJJJo.', '..oJJJJJJJJJJo..', '...oooooooooo...', '................', '................', '................'], { B: '#8a5a32', M: '#6a3020', g: '#5fa04a', J: '#7a5a44', j: '#a07a5a', w: '#e8eef2' }],
  r_bsx_yusheng: [['................', '................', '................', '................', '................', '...oooooooooo...', '..oPPPPPPPPPPo..', '.oPpWpWpWpWPPPo.', 'oPPWpWpWpWpPYYPo', 'oPPpWpWpWpWPYYPo', '.oPPPPPPPPPPPPo.', '..oooooooooooo..', '................', '................', '................', '................'], { P: '#c8d4dc', p: '#f0b8a8', W: '#f8f0ec', Y: '#f0e0a0' }],
  r_bsx_meizhou: [['................', '....w...w.......', '.....w...w......', '....w...w.......', '................', '.oooooooooooooo.', '.oCCCCCCCCCCCCo.', '.oCRCCCRCCCRCCo.', '..oCCRCCCCRCCo..', '..oBBBBBBBBBBo..', '...oBBBBBBBBo...', '....oBBBBBBo....', '.....oooooo.....', '................', '................', '................'], { C: '#c8a878', R: '#d8323a', B: '#6a5a4a', w: '#e8eef2' }]
});
for (const id in BSX_ICON) ICON_FIX[id] = () => fixPX(BSX_ICON[id][0].map(r => r.slice(0, 16)), Object.assign({ o: '#0d0c0a' }, BSX_ICON[id][1]));
