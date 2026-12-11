'use strict';
/* V2-UE 崑崙丘・三危的地城、節、事的畫（物件 6400–6499；地 360–374）。
 * 地：帝之下都的白玉階地（上兩層）、青銅嵌地（往下三層）、清明台；鴟巢穴的岩地、木平台、深井、繩梯。牆：O.DWALL 照舊（視線、小地圖都認得），在這兩處換成白玉／青銅與青灰岩壁。
 * 物件：下都青銅門、玉階上下、清明台、玉柱、青銅鼎、上一隊的木牌、陸吾的玉台；鴟巢穴口、繩梯、岩凹、亮東西堆、鴟蛋窩、羽毛、洞口天光；
 *   霧散日的陣亡木牌、曬甲架、霧裡的古碑、古鏡台；放鴉日的鴉籠、賽鴉榜；事件的青鳥銜物、朝聖隊的旗、隘口拒馬。
 * 敵人（16×16 朝右）：守台石人、開明獸、陸吾、幼鴟、雪貂、三身鴟王、赤影。物品圖示 12 樣。畫面：下都的紅霧從上滲下、清明台一圈乾淨的光；鴟巢的風。 */
Object.assign(G, { KLXD_JADE: 360, KLXD_BRONZE: 361, KLXD_TAI: 362, KLXN_ROCK: 363, KLXN_PLANK: 364, KLXN_SHAFT: 365, KLXN_ROPE: 366 });
Object.assign(GC, { [G.KLXD_JADE]: '#d8dccc', [G.KLXD_BRONZE]: '#5a7466', [G.KLXD_TAI]: '#eef2e8', [G.KLXN_ROCK]: '#6a6e78', [G.KLXN_PLANK]: '#8a6a44', [G.KLXN_SHAFT]: '#1a1620', [G.KLXN_ROPE]: '#a88a5a' });
Object.assign(O, { KLX_DOOR: 6400, KLX_UP: 6401, KLX_DN: 6402, KLX_TAI: 6403, KLX_PILLAR: 6404, KLX_DING: 6405, KLX_TAG: 6406, KLX_ALTAR: 6407,
  KLX_NEST: 6408, KLX_LADDER: 6409, KLX_VOID: 6410, KLX_NICHE: 6411, KLX_SHINY: 6412, KLX_EGGS: 6413, KLX_FEATHERS: 6414, KLX_OUT: 6415,
  KLX_PLAQUE: 6420, KLX_ARMOR: 6421, KLX_RUIN: 6422, KLX_RELIQ: 6423, KLX_CAGE: 6424, KLX_RACEBD: 6425,
  KLX_BBTHING: 6430, KLX_PGFLAG: 6431, KLX_BAR: 6432 });
(function () {
  const d = (id, n, b, l, t, mini) => { ODEF[id] = { n, b: !!b, s: false, l: l || 0, t: t || '' }; if (mini) ODEF[id].mini = mini; };
  d(O.KLX_DOOR, '下都青銅門', 1, 0, '', '#4a7a6a'); d(O.KLX_UP, '往上的玉階', 0, 0, '', '#f0f2e8'); d(O.KLX_DN, '往下的玉階', 0, 0, '', '#a8b0a0');
  d(O.KLX_TAI, '清明台', 1, 3, '', '#f6f8ee'); d(O.KLX_PILLAR, '玉柱', 1, 0, '白玉的柱子，柱身刻著雲氣與不認得的獸。越往下，柱子越完整。', '#dfe3d6');
  d(O.KLX_DING, '青銅鼎', 1, 0, '三足的大鼎，綠鏽底下還看得出饕餮紋。鼎裡積著一層紅霧，像煮著什麼。', '#4a7a6a');
  d(O.KLX_TAG, '木牌', 1, 0, '', '#c8a070'); d(O.KLX_ALTAR, '玉台', 1, 0, '', '#e8ece0');
  d(O.KLX_NEST, '鴟巢穴', 1, 0, '', '#2a2630'); d(O.KLX_LADDER, '繩梯', 0, 0, '', '#a88a5a'); d(O.KLX_VOID, '深井', 1, 0, '', '#1a1620');
  d(O.KLX_NICHE, '岩凹', 0, 0, '岩壁上凹進去一塊，剛好擠得下一個人。鴟撲不進來。', '#3a3640'); d(O.KLX_SHINY, '亮東西堆', 1, 0, '', '#e8c050');
  d(O.KLX_EGGS, '鴟蛋窩', 1, 0, '枯枝圈著三顆灰白的蛋，有一顆裂了。', '#c8c4b8'); d(O.KLX_FEATHERS, '羽毛', 0, 0, '');
  d(O.KLX_OUT, '洞口', 0, 0, '', '#c8d8e8');
  d(O.KLX_PLAQUE, '陣亡木牌', 1, 0, '', '#a8845a'); d(O.KLX_ARMOR, '曬甲架', 1, 0, '木架上攤著一副副舊甲，甲片在太陽底下發亮。一年就曬這一天。', '#8a7a6a');
  d(O.KLX_RUIN, '霧裡的古碑', 1, 0, '', '#e8ece0'); d(O.KLX_RELIQ, '古鏡台', 1, 0, '', '#c8d8d0');
  d(O.KLX_CAGE, '鴉籠', 1, 0, '竹籠裡擠著十幾隻鴉，腿上都綁好了竹管。', '#3a3030'); d(O.KLX_RACEBD, '賽鴉榜', 1, 0, '', '#a88a5a');
  d(O.KLX_BBTHING, '青鳥丟下的東西', 1, 0, '', '#6ad0e0'); d(O.KLX_PGFLAG, '朝聖隊的幡', 1, 0, '竹竿上一條紅布，寫著「見神」兩個字。底下圍坐著上山的人。', '#c8282e');
  d(O.KLX_BAR, '拒馬', 1, 0, '幾根削尖的木樁交叉綁著，擋在路上。', '#7a5a3a');
})();

/* ---------- 地：地城與巢穴，一格一格畫（地圖載入時畫一次） ---------- */
const KLXC = { jade: ['#b8beb0', '#c8cec0', '#d6dccc', '#e2e6da', '#eef0e6'], br: ['#2e4a40', '#3a5a4e', '#4a6e5e', '#5a806e', '#7a9a84'], rock: ['#4a4e58', '#565a64', '#62666f', '#6e727c', '#7a7e88'],
  plank: ['#4a3322', '#6e4a33', '#8a6145', '#a87a54'] };
function klxTile(g, t, px, py, tx, ty) {
  const H = (i) => h2(tx, ty, 6400 + i);
  if (t === G.KLXD_JADE || t === G.KLXD_TAI) {   // 白玉磚：交錯的縫、亮邊；清明台更白，磚縫裡嵌一圈金
    const P5 = KLXC.jade; R(g, P5[2], px, py, 16, 16);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const bx = (x + ((ty * 2 + (y >> 3)) % 2) * 4) % 8, by = y % 8;
      let c = bx === 0 || by === 0 ? P5[0] : bx === 1 || by === 1 ? P5[4] : (h2(px + x, py + y, 6401) > .9 ? P5[3] : null); if (t === G.KLXD_TAI && (bx === 0 || by === 0)) c = '#d8c070'; if (c) R(g, c, px + x, py + y, 1, 1); }
    if (t === G.KLXD_JADE && H(2) < .18) { const x = px + 2 + (H(3) * 10 | 0), y = py + 3 + (H(4) * 9 | 0); R(g, '#a8ae9e', x, y, 3, 1); R(g, '#9a7a70', x + 1, y + 1, 2, 1); }   // 碎角、滲下來的紅
    if (t === G.KLXD_JADE && H(5) < .12) R(g, 'rgba(150,40,30,.35)', px + (H(6) * 8 | 0), py + (H(7) * 8 | 0), 8, 6);
    return;
  }
  if (t === G.KLXD_BRONZE) {   // 青銅嵌地：大方磚，磚心嵌著雲紋，綠鏽
    const P5 = KLXC.br; R(g, P5[1], px, py, 16, 16); R(g, P5[0], px, py + 15, 16, 1); R(g, P5[0], px + 15, py, 1, 16); R(g, P5[3], px, py, 16, 1); R(g, P5[3], px, py, 1, 16);
    R(g, P5[2], px + 4, py + 4, 8, 8); R(g, '#b89a4a', px + 5, py + 5, 6, 1); R(g, '#b89a4a', px + 5, py + 10, 6, 1); R(g, '#b89a4a', px + 5, py + 5, 1, 6); R(g, '#b89a4a', px + 10, py + 5, 1, 6);
    R(g, '#d8b85a', px + 7, py + 7, 2, 2); if (H(1) < .3) R(g, P5[4], px + 1 + (H(2) * 12 | 0), py + 2 + (H(3) * 10 | 0), 2, 2);
    if (H(4) < .25) R(g, 'rgba(160,36,28,.3)', px, py, 16, 16);
    return;
  }
  if (t === G.KLXN_ROCK) { const P5 = KLXC.rock; R(g, P5[2], px, py, 16, 16); for (let i = 0; i < 18; i++) R(g, P5[(H(10 + i) * 5) | 0], px + (H(40 + i) * 15 | 0), py + (H(70 + i) * 15 | 0), 2, 1);
    if (H(1) < .3) { R(g, '#d8d4cc', px + 3 + (H(2) * 9 | 0), py + 4 + (H(3) * 8 | 0), 2, 1); }   // 鳥糞
    return; }
  if (t === G.KLXN_PLANK) { const P4 = KLXC.plank; R(g, P4[2], px, py, 16, 16); for (let y = 0; y < 16; y += 4) { R(g, P4[0], px, py + y + 3, 16, 1); R(g, P4[3], px, py + y, 16, 1); } R(g, P4[1], px + ((tx * 5 + ty) % 3) * 5 + 2, py + 1, 1, 14); return; }
  if (t === G.KLXN_ROPE) { R(g, '#18141c', px, py, 16, 16); for (const x of [3, 12]) { R(g, '#6a5034', px + x, py, 2, 16); R(g, '#a88a5a', px + x, py, 1, 16); } for (let y = 2; y < 16; y += 5) { R(g, '#5a4028', px + 3, py + y + 1, 11, 1); R(g, '#c8a070', px + 3, py + y, 11, 1); } return; }
  if (t === G.KLXN_SHAFT) { R(g, '#14101a', px, py, 16, 16); if (H(1) < .15) R(g, '#2a2430', px + (H(2) * 12 | 0), py + (H(3) * 12 | 0), 3, 1); }
}
function klxGround(g) { for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const t = GR[K(x, y)]; if (t >= G.KLXD_JADE && t <= G.KLXN_ROPE) klxTile(g, t, x * 16, y * 16, x, y); } }
// 牆：下都上兩層白玉、往下青銅；巢穴青灰岩壁
{ const DW0 = drawDunWall; drawDunWall = function (g, sx, sy, tx, ty, k) {
  const m = typeof CUR_MAP === 'string' ? CUR_MAP : ''; if (!m.startsWith('klx')) return DW0(g, sx, sy, tx, ty, k);
  const floor = (kk) => kk >= 0 && kk < MW * MH && OB[kk] !== O.DWALL && GR[kk] !== G.DROCK;
  let near = false; for (const dd of [-MW - 1, -MW, -MW + 1, -1, 1, MW - 1, MW, MW + 1]) if (floor(k + dd)) { near = true; break; }
  if (!near) return;
  const f = m === 'klxnest' ? 0 : +m.slice(4), nest = m === 'klxnest', jade = f && f <= 2;
  const top = nest ? ['#3a3e48', '#5a5e68'] : jade ? ['#a8ae9e', '#f2f4ec'] : ['#2a4038', '#6a8a7a'], south = ty < MH - 1 && !floor(k + MW);
  const cap = (h) => { R(g, top[0], sx, sy - 8, 16, h); if (floor(k - MW)) R(g, top[1], sx, sy - 8, 16, 2); if (floor(k - 1)) R(g, top[1], sx, sy - 8, 2, h); if (floor(k + 1)) R(g, '#101014', sx + 14, sy - 8, 2, h); };
  if (south) { cap(24); return; }
  cap(8);
  if (nest) { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const n = vnoise((tx * 16 + x) / 5, (ty * 16 + y) / 9, 6410); R(g, KLXC.rock[Math.min(4, n * 5 | 0)], sx + x, sy + y, 1, 1); }
    if (h2(tx, ty, 6411) < .3) R(g, '#e0dcd4', sx + 4 + (h2(tx, ty, 6412) * 8 | 0), sy + 4, 1, 8);   // 牆上流下的白鳥糞
    R(g, 'rgba(0,0,0,.4)', sx, sy + 15, 16, 1); return; }
  if (jade) {   // 白玉牆：大塊砌石，一層一層，接縫亮
    for (let r = 0; r < 2; r++) for (let q = -1; q < 2; q++) { const x0 = q * 10 + (r % 2 ? 5 : 0), a = Math.max(0, x0), b = Math.min(16, x0 + 9); if (b <= a) continue; R(g, KLXC.jade[2 + ((h2(tx * 2 + q, ty * 2 + r, 6413) * 2) | 0)], sx + a, sy + r * 8, b - a, 7); R(g, KLXC.jade[4], sx + a, sy + r * 8, b - a, 1); }
    if (h2(tx, ty, 6414) < .35) { const x = sx + 3 + (h2(tx, ty, 6415) * 9 | 0); R(g, 'rgba(160,40,30,.55)', x, sy, 2, 6 + (h2(tx, ty, 6416) * 8 | 0)); }   // 紅霧從上面滲下來的痕
  } else {   // 青銅牆：一整面鑄的，雲雷紋，越往下越完整
    R(g, KLXC.br[1], sx, sy, 16, 16); R(g, KLXC.br[3], sx, sy, 16, 1);
    for (let y = 3; y < 14; y += 5) for (let x = (y % 2) * 3; x < 16; x += 6) { R(g, '#b89a4a', sx + x, sy + y, 4, 1); R(g, '#b89a4a', sx + x + 3, sy + y, 1, 3); R(g, '#7a6a3a', sx + x, sy + y + 1, 1, 2); }
    if (f >= 4 && h2(tx, ty, 6417) < .25) { R(g, '#d8b85a', sx + 6, sy + 5, 4, 4); R(g, '#f0e0a0', sx + 7, sy + 6, 1, 1); }
  }
  R(g, 'rgba(0,0,0,.4)', sx, sy + 15, 16, 1);
}; }

/* ---------- 物件 ---------- */
function buildKlxSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(20,10,10,.22)', x + 1, y, w - 2, 1); R(g, 'rgba(20,10,10,.28)', x, y + 1, w, 1); };
  const J = KLXC.jade, B = KLXC.br, WD = ['#3a2a1e', '#5a4230', '#7a5a40', '#9a7652'];
  // 下都青銅門：兩扇青銅門板嵌在白玉門框裡，門縫滲紅霧；兩格寬
  defObj(O.KLX_DOOR, 32, 36, 1, 2, (g, v, f) => {
    R(g, 'rgba(20,10,10,.3)', 1, 33, 30, 3);
    R(g, OUT, 0, 2, 32, 33); R(g, J[2], 1, 3, 30, 31); R(g, J[4], 1, 3, 30, 2); R(g, J[0], 1, 32, 30, 2);
    R(g, OUT, 4, 8, 24, 26); R(g, B[1], 5, 9, 11, 25); R(g, B[2], 16, 9, 11, 25); R(g, B[3], 5, 9, 1, 25);
    for (const x of [7, 19]) for (let y = 12; y < 32; y += 5) { R(g, '#b89a4a', x, y, 6, 1); R(g, '#b89a4a', x + 2, y + 1, 1, 2); }
    for (const x of [13, 18]) { R(g, OUT, x, 19, 2, 4); R(g, '#d8b85a', x, 20, 2, 2); }   // 門環
    R(g, '#1a0c0a', 15, 9, 2, 25); R(g, f ? '#c83a2a' : '#a82a22', 15, 10 + f * 3, 2, 18);   // 門縫的紅霧
    R(g, J[1], 2, 0, 28, 3); R(g, OUT, 0, 0, 32, 1); for (let x = 4; x < 28; x += 6) R(g, '#a8ae9e', x, 1, 3, 1);
  });
  // 玉階：往上（亮、天光）、往下（暗、紅霧湧上來）
  defObj(O.KLX_UP, 16, 16, 1, 1, (g) => { for (let i = 0; i < 4; i++) { R(g, OUT, 1, 2 + i * 3, 14, 3); R(g, J[4 - (i >> 1)], 2, 3 + i * 3, 12, 2); } R(g, 'rgba(255,250,220,.4)', 2, 0, 12, 4); });
  defObj(O.KLX_DN, 16, 16, 1, 2, (g, v, f) => { R(g, OUT, 1, 1, 14, 14); for (let i = 0; i < 4; i++) R(g, ['#c8cec0', '#8a9080', '#5a5e54', '#2a2a26'][i], 2, 2 + i * 3, 12, 3); R(g, f ? 'rgba(200,50,36,.6)' : 'rgba(170,40,30,.45)', 3, 10, 10, 4); });
  // 清明台：一圈白玉圓盤，盤心一點不熄的白光
  defObj(O.KLX_TAI, 16, 18, 1, 2, (g, v, f) => {
    R(g, 'rgba(20,10,10,.2)', 1, 15, 14, 3); R(g, OUT, 1, 6, 14, 11); R(g, J[3], 2, 7, 12, 9); R(g, J[4], 2, 7, 12, 2); R(g, J[1], 2, 14, 12, 2);
    R(g, '#d8c070', 4, 9, 8, 1); R(g, '#d8c070', 4, 13, 8, 1); R(g, '#d8c070', 4, 9, 1, 5); R(g, '#d8c070', 11, 9, 1, 5);
    R(g, '#fffef0', 6, 10 - f, 4, 3); R(g, '#ffffff', 7, 9 - f, 2, 2); R(g, 'rgba(255,255,240,.5)', 7, 3 - f, 2, 6);
  });
  defObj(O.KLX_PILLAR, 16, 38, 2, 1, (g, v) => {
    R(g, 'rgba(20,10,10,.25)', 1, 35, 14, 3); R(g, OUT, 3, 2, 10, 34); R(g, J[2], 4, 3, 8, 32); R(g, J[4], 4, 3, 2, 32); R(g, J[0], 10, 3, 2, 32);
    for (let y = 8; y < 30; y += 6) { R(g, J[0], 5, y, 4, 1); R(g, J[0], 7, y + 2, 4, 1); } R(g, OUT, 1, 0, 14, 4); R(g, J[3], 2, 1, 12, 2); R(g, OUT, 1, 33, 14, 3); R(g, J[1], 2, 34, 12, 1);
    if (v) R(g, 'rgba(170,40,30,.45)', 4, 3, 3, 14);
  });
  defObj(O.KLX_DING, 18, 20, 1, 2, (g, v, f) => {
    R(g, 'rgba(20,10,10,.25)', 2, 17, 14, 3); for (const x of [3, 8, 13]) { R(g, OUT, x, 12, 3, 7); R(g, B[1], x + 1, 13, 1, 5); }
    R(g, OUT, 1, 4, 16, 11); R(g, B[2], 2, 5, 14, 9); R(g, B[4], 2, 5, 14, 1); for (let x = 3; x < 15; x += 4) { R(g, '#b89a4a', x, 8, 3, 1); R(g, '#b89a4a', x + 1, 9, 1, 2); }
    for (const x of [1, 15]) { R(g, OUT, x, 1, 2, 4); } R(g, f ? 'rgba(210,60,40,.7)' : 'rgba(180,40,30,.6)', 4, 3, 10, 2);
  });
  // 上一隊的木牌：拴著繩的木牌，半埋在地上
  defObj(O.KLX_TAG, 16, 16, 1, 1, (g) => { shadow(g, 3, 13, 10); R(g, OUT, 4, 4, 8, 10); R(g, '#a8845a', 5, 5, 6, 8); R(g, '#c8a070', 5, 5, 6, 1); for (const y of [7, 9, 11]) R(g, '#5a3a22', 6, y, 4, 1); chLine(g, 8, 4, 11, 0, '#c8b890', 0); R(g, '#e8d070', 12, 1, 2, 2); });
  // 陸吾的玉台：一方白玉台，台面一個淺淺的凹（放回東西的地方）
  defObj(O.KLX_ALTAR, 16, 18, 2, 1, (g, v) => { R(g, 'rgba(20,10,10,.25)', 0, 15, 16, 3); R(g, OUT, 1, 5, 14, 11); R(g, J[3], 2, 6, 12, 9); R(g, J[4], 2, 6, 12, 2); R(g, J[0], 2, 13, 12, 2);
    R(g, J[1], 5, 8, 6, 3); if (v) { R(g, OUT, 5, 6, 6, 5); R(g, '#f4f6ee', 6, 7, 4, 3); R(g, '#c8cec0', 8, 9, 2, 1); } });
  // 鴟巢穴口：針峰腳下一道黑洞，洞口掛著羽毛與白糞
  defObj(O.KLX_NEST, 16, 24, 1, 2, (g, v, f) => {
    R(g, '#5a5e6a', 0, 0, 16, 24); R(g, OUT, 2, 6, 12, 18); R(g, '#0e0c12', 3, 7, 10, 17); R(g, '#1e1a24', 4, 8, 8, 4);
    for (const [x, y] of [[2, 5], [12, 8], [3, 12]]) { R(g, '#1e1c24', x, y + f, 2, 4); R(g, '#4a3a5e', x, y + f, 1, 2); }
    R(g, '#e0dcd4', 5, 4, 1, 3); R(g, '#e0dcd4', 10, 3, 1, 4); R(g, '#7a7e88', 0, 20, 3, 4); R(g, '#7a7e88', 13, 19, 3, 5);
  });
  defObj(O.KLX_LADDER, 16, 16, 1, 1, (g) => { for (const x of [3, 12]) { R(g, '#5a4028', x, 0, 2, 16); R(g, '#a88a5a', x, 0, 1, 16); } for (let y = 1; y < 16; y += 5) { R(g, OUT, 3, y + 1, 11, 1); R(g, '#c8a070', 3, y, 11, 1); } });
  defObj(O.KLX_NICHE, 16, 16, 1, 1, (g) => { R(g, 'rgba(10,8,14,.55)', 1, 0, 14, 15); R(g, 'rgba(10,8,14,.35)', 0, 2, 16, 12); R(g, '#7a7e88', 1, 0, 14, 1); });
  // 亮東西堆：鴟撿回來的亮東西：銅錢、碎鏡、鈴鐺、玉片
  defObj(O.KLX_SHINY, 16, 16, 2, 2, (g, v, f) => {
    shadow(g, 1, 13, 14); blob(g, 8, 11, 7, 4, 6420, ['#3a2a1e', '#5a4230', '#7a5a40', '#9a7652']);
    if (v) return;
    for (const [x, y, c] of [[3, 9, '#e8c050'], [7, 7, '#c8d8e8'], [10, 10, '#e8c050'], [12, 7, '#b8e0c0'], [5, 11, '#d8a040']]) { R(g, OUT, x - 1, y - 1, 3, 3); R(g, c, x, y, 2, 2); }
    R(g, '#ffffff', 7 + f * 5, 7 + f * 3, 1, 1);
  });
  defObj(O.KLX_EGGS, 16, 14, 1, 1, (g) => { blob(g, 8, 9, 7, 4, 6421, ['#3a2a1e', '#5a4230', '#6a5038', '#7a5a40']); for (const [x, y] of [[4, 6], [8, 5], [11, 7]]) { R(g, OUT, x - 1, y - 1, 4, 5); R(g, '#d8d4c8', x, y, 2, 3); R(g, '#f0ece0', x, y, 1, 1); } R(g, '#5a4a3a', 9, 6, 1, 2); });
  defObj(O.KLX_FEATHERS, 16, 16, 3, 1, (g, v) => { for (let i = 0; i < 3; i++) { const x = 2 + ((v * 5 + i * 4) % 11), y = 4 + ((v * 3 + i * 5) % 9); chLine(g, x, y + 3, x + 4, y, '#1e1c24', 0); R(g, '#4a3a5e', x + 1, y + 1, 2, 1); } });
  defObj(O.KLX_OUT, 16, 16, 1, 2, (g, v, f) => { R(g, '#c8d8e8', 2, 0, 12, 10); R(g, '#e8f0f8', 4, 0, 8, 6); R(g, 'rgba(200,216,232,.4)', 0, 8, 16, 8); R(g, '#7a7e88', 0, 0, 2, 16); R(g, '#7a7e88', 14, 0, 2, 16); R(g, '#ffffff', 6 + f, 2, 2, 1); });
  // 陣亡木牌：一排削平的木牌，正面刻名字；v1 沒刻字的、v2 認出名字的（新刻）、v3 前面點了名火
  defObj(O.KLX_PLAQUE, 16, 26, 4, 2, (g, v, f) => {
    shadow(g, 3, 24, 10); R(g, OUT, 5, 4, 6, 21); R(g, '#8a6a44', 6, 5, 4, 19); R(g, '#a8845a', 6, 5, 1, 19); R(g, OUT, 4, 3, 8, 2);
    if (v !== 1) for (let y = 8; y < 20; y += 3) R(g, v === 2 ? '#2a1a10' : '#4a3020', 7, y, 2, 2);
    if (v === 2) R(g, '#e8dcc0', 6, 5, 4, 2);
    if (v === 3) { R(g, OUT, 6, 21, 4, 4); R(g, '#e8dcc0', 7, 22, 2, 2); R(g, '#e8672e', 7, 18 - f, 2, 4); R(g, '#fff4c8', 7, 20 - f, 1, 2); }
  });
  defObj(O.KLX_ARMOR, 16, 30, 2, 1, (g, v) => {
    shadow(g, 1, 28, 14); R(g, OUT, 1, 4, 2, 25); R(g, OUT, 13, 4, 2, 25); R(g, WD[2], 0, 4, 16, 2);
    const c = v ? '#3a5a7a' : '#7a3a2e'; R(g, OUT, 3, 6, 10, 14); R(g, c, 4, 7, 8, 12); for (let y = 8; y < 18; y += 2) R(g, '#c8c4b8', 4, y, 8, 1); R(g, '#e8e4d8', 4, 8, 2, 1);
  });
  defObj(O.KLX_RUIN, 16, 34, 1, 1, (g) => { R(g, 'rgba(20,10,10,.25)', 1, 31, 14, 3); R(g, OUT, 2, 2, 12, 30); R(g, J[3], 3, 3, 10, 28); R(g, J[4], 3, 3, 2, 28); for (let y = 7; y < 28; y += 3) for (let x = 5; x < 11; x += 2) R(g, '#7a7e70', x, y, 1, 2); R(g, '#d8c070', 3, 3, 10, 2); });
  defObj(O.KLX_RELIQ, 16, 22, 2, 2, (g, v, f) => { R(g, 'rgba(20,10,10,.25)', 1, 19, 14, 3); R(g, OUT, 3, 12, 10, 8); R(g, J[2], 4, 13, 8, 6); R(g, J[4], 4, 13, 8, 1);
    if (!v) { R(g, OUT, 4, 2, 8, 10); R(g, '#c8d8d0', 5, 3, 6, 8); R(g, '#f0fff8', 6, 4, 2, 4); R(g, '#ffffff', 6 + f * 3, 4 + f, 1, 1); } });
  // 鴉籠：竹籠，籠裡黑壓壓的鴉，翅膀在動
  defObj(O.KLX_CAGE, 16, 20, 1, 2, (g, v, f) => { shadow(g, 1, 18, 14); R(g, OUT, 1, 3, 14, 16); R(g, '#c8a870', 2, 4, 12, 14); R(g, '#1a1a1e', 3, 6, 10, 11);
    for (const [x, y] of [[4, 8], [8, 7], [6, 12], [10, 11]]) { R(g, '#3a3440', x, y - (f && x % 4 === 0 ? 1 : 0), 3, 2); R(g, '#e8c040', x + 2, y, 1, 1); } for (let x = 3; x < 14; x += 3) R(g, '#a88a5a', x, 4, 1, 14); R(g, '#8a6a44', 1, 2, 14, 2); });
  defObj(O.KLX_RACEBD, 16, 30, 1, 1, (g) => { shadow(g, 3, 28, 10); R(g, OUT, 7, 12, 2, 17); R(g, WD[2], 7, 13, 1, 15); R(g, OUT, 1, 1, 14, 13); R(g, '#e8dcc0', 2, 2, 12, 11);
    for (let i = 0; i < 5; i++) { R(g, '#1e1c24', 3, 3 + i * 2, 2, 1); R(g, '#8a7a5a', 6, 3 + i * 2, 4 + (i * 3) % 5, 1); } R(g, '#c83a2a', 12, 3, 1, 1); });
  // 青鳥丟下的東西：一枚白玉勝，壓著一根青羽，微微發光
  defObj(O.KLX_BBTHING, 16, 16, 1, 2, (g, v, f) => { shadow(g, 2, 13, 12); R(g, OUT, 3, 7, 10, 5); R(g, J[3], 4, 8, 8, 3); R(g, J[4], 4, 8, 3, 1); R(g, OUT, 6, 5, 4, 9); R(g, J[2], 7, 6, 2, 7);
    chLine(g, 2, 12, 12, 3 - f, '#3aa8b8', 0); R(g, '#6ad0e0', 11, 3 - f, 2, 1); R(g, 'rgba(160,230,240,.35)', 1, 2, 14, 13); });
  defObj(O.KLX_PGFLAG, 16, 38, 1, 2, (g, v, f) => { shadow(g, 3, 36, 8); R(g, OUT, 2, 1, 3, 36); R(g, WD[2], 3, 2, 1, 34);
    for (let y = 3; y < 20; y++) { const sw = Math.round(Math.sin(y / 3 + f * 2)); R(g, OUT, 5, y, 9, 1); R(g, y % 5 ? '#c8282e' : '#8a1a1e', 5, y + (y > 8 ? sw : 0), 8, 1); } R(g, '#e8dcc0', 8, 6, 3, 2); R(g, '#e8dcc0', 8, 12, 3, 2); });
  defObj(O.KLX_BAR, 16, 18, 1, 1, (g) => { shadow(g, 0, 16, 16); for (const [a, b] of [[0, 14], [15, 1], [3, 15], [12, 2]]) { chLine(g, a, 3, b, 15, OUT, 0); chLine(g, a, 2, b, 14, WD[2], 0); } R(g, '#e8dcc0', 6, 4, 4, 1); });
  if (SEASON === 3) for (const id of [O.KLX_PLAQUE, O.KLX_ARMOR, O.KLX_CAGE, O.KLX_RACEBD, O.KLX_PGFLAG]) for (const fs of OBJSPR[id].v) for (const c of fs) snowCap(c, id);
  // 節攤的兩種（變體 30 河燈攤、31 鴉食攤）：接在 art_festloc.js 的節攤後面
  if (OBJSPR[O.FL_STALL]) { const mk = (draw) => { const [c, g] = mkc(16, 28); R(g, 'rgba(20,16,30,.26)', 0, 26, 16, 1); R(g, WD[1], 0, 8, 2, 18); R(g, WD[1], 14, 8, 2, 18); R(g, OUT, 0, 0, 16, 1); draw(g); R(g, WD[2], 0, 16, 16, 10); R(g, WD[3], 0, 16, 16, 2); return [c]; };
    OBJSPR[O.FL_STALL].v[30] = mk((g) => { for (let i = 0; i < 4; i++) R(g, i % 2 ? '#e8dcc0' : '#3a3442', i * 4, 1, 4, 7); for (const x of [2, 7, 11]) { R(g, OUT, x, 11, 4, 5); R(g, '#e8dcc0', x + 1, 12, 2, 3); R(g, '#f0a040', x + 1, 11, 2, 1); } });
    OBJSPR[O.FL_STALL].v[31] = mk((g) => { for (let i = 0; i < 4; i++) R(g, i % 2 ? '#4a3a5e' : '#1e1c24', i * 4, 1, 4, 7); for (const x of [2, 9]) { R(g, OUT, x, 10, 6, 6); R(g, '#8a6a44', x + 1, 11, 4, 4); R(g, '#c8a050', x + 1, 11, 4, 1); } R(g, '#1e1c24', 7, 8, 2, 3); });
    OBJSPR[O.FL_STALL].v[32] = mk((g) => { for (let i = 0; i < 4; i++) R(g, i % 2 ? '#c8a050' : '#1e1c24', i * 4, 1, 4, 7); for (const x of [1, 6, 11]) { R(g, OUT, x, 11, 4, 5); R(g, '#d8c8a0', x + 1, 12, 2, 3); } R(g, '#1e1c24', 7, 9, 2, 2); }); }
}
{ const BR0 = buildRoadSprites; buildRoadSprites = function () { BR0(); buildKlxSprites(); }; }

/* ---------- 敵人（16×16，朝右） ---------- */
const KLX_SPR = {
  tai: ['................', '.....oooooo.....', '....oJJJJJJo....', '....oJrJJrJo....', '....oJJJJJJo....', '...oooJJJJooo...', '..oJJooooooJJo..', '..oJjJJJJJJjJo..', '..oJjJJjjJJjJo..', '..ojjJJJJJJjjo..', '...ooJJJJJJoo...', '....oJjJJjJo....', '....oJjooJjo....', '....oJJooJJo....', '...oooo..oooo...', '................'],
  kaiming: ['...o.o.o........', '..oHoHoHo.......', '.oHhHhHhHo......', 'oHhHeHeHhHo.....', 'oHhHhHhHhHo.....', '.oHhHhHhHo......', '..ooHhHoo.......', '....oHHooooooo..', '...oHhHHHHHHHHo.', '..oHHhhHHhHHHHHo', '..oHhHHHHHHHHHo.', '...oHHhHHHHhHo..', '...okHo...okHo..', '...ok.o...ok.o..', '..ooo....ooo....', '................'],
  luwu: ['.........ooo....', '........oFFFo...', '........oFeFeo..', '..t.t.t.oFFFFo..', '.tTtTtTtoFmFo...', 'tTtTtTtooooo....', '.t.oooooYYYYo...', '...oYKYYKYYKYo..', '..oYYYKYYYKYYo..', '..oYKYYYKYYYYo..', '...oYYYYYYYYo...', '...okYo..okYo...', '..okkYo..okkYo..', '..ooooo..ooooo..', '................', '................'],
  chick: ['................', '................', '................', '.......oo.......', '......oGGo......', '.....oGgeGo.....', '....oGGGGGoyo...', '...oGgGGgGGoo...', '...oGGgGGGGo....', '....oGGGgGo.....', '.....oGGGo......', '......oyo.......', '.....oy.yo......', '................', '................', '................'],
  marten: ['................', '................', '................', '................', '...........oo...', '..........oWWo..', '.........oWeWKo.', '.oo.....oWWWWo..', 'oWWoooooWWWWo...', '.oWWWWWWWWWo....', '..oWwWWwWWWo....', '...oWWWWWWo.....', '...oKo..oKo.....', '...oo...oo......', '................', '................'],
  chiwang: ['......oooo......', '.....oAAAAo.....', '....oAaeaeAo....', '....oAAyyAAo....', '.oo.ooAAAAoo.oo.', 'oAAooAaaaaAooAAo', 'oAaAoAaAAaAoAaAo', 'oAAaAaAAAAaAaAAo', '.oAAAAaAAaAAAAo.', '..oAAaAAAAaAAo..', '..oAAAAAAAAAAo..', '...oAaAAAAaAo...', '....oyo..oyo....', '...oyoyo.oyoyo..', '................', '................'],
  shade: ['................', '......oooo......', '.....oRRRRo.....', '....oRwRRwRo....', '....oRRRRRRo....', '...ooRRRRRRoo...', '..oRRoRRRRoRRo..', '.oRRRRrRRrRRRRo.', 'oRRrRRRRRRRRrRRo', '.oRRRRRRRRRRRRo.', '..oRRrRRRRrRRo..', '...oRRRRRRRRo...', '....oRRoRRRo....', '.....oo.ooo.....', '................', '................']
};
const KLX_PAL = {
  tai: { o: OUT, J: '#b8b4a8', j: '#8a867c', r: '#e84a2a' },
  kaiming: { o: OUT, H: '#c8a050', h: '#8a6a30', e: '#e84a2a', k: '#3a2a1a' },
  luwu: { o: OUT, F: '#e0c8a8', e: '#1e1a1c', m: '#a83a2a', t: '#c8a050', T: '#8a6a30', Y: '#d8b050', K: '#3a2a1a', k: '#2a1e14' },
  chick: { o: OUT, G: '#6a6e78', g: '#4a4e58', e: '#e8c040', y: '#c8a050' },
  marten: { o: OUT, W: '#f0eee8', w: '#c8c4bc', e: '#1e1a1c', K: '#3a3430' },
  chiwang: { o: OUT, A: '#2a2a34', a: '#4a4a5a', e: '#e84a2a', y: '#d8b040' },
  shade: { o: 'rgba(30,4,4,.9)', R: '#8a1a16', r: '#5a0a0a', w: '#ffb0a0' }
};
const KLX_SPRC = {};
function klxSprite(id, now) {
  const key = id + (((now / 300) | 0) % 2);
  if (!KLX_SPRC[key]) { const [c, g] = mkc(16, 16); PX(g, KLX_SPR[id], KLX_PAL[id], 0, (((now / 300) | 0) % 2) && id !== 'tai' ? 1 : 0); KLX_SPRC[key] = c; }
  return KLX_SPRC[key];
}
{ const ZS0 = zzSprite; zzSprite = function (id, now) { return /^klx_/.test(id) && KLX_SPR[id.slice(4)] ? klxSprite(id.slice(4), now) : ZS0(id, now); }; }
// 赤影：半透明、腳下一團血光
{ const DE0 = drawEnt; drawEnt = function (e, p, now) {
  if (e.k !== 'mon' || e.dead || !/^klx_shade/.test(e.mon)) return DE0(e, p, now);
  const sx = p[0] * 16 - camx, sy = p[1] * 16 - camy; vg.save(); vg.globalAlpha = .82; DE0(e, p, now); vg.restore();
  const gr = vg.createRadialGradient(sx + 8, sy + 14, 0, sx + 8, sy + 14, 12); gr.addColorStop(0, 'rgba(220,30,20,.45)'); gr.addColorStop(1, 'rgba(220,30,20,0)'); vg.fillStyle = gr; vg.fillRect(sx - 4, sy + 2, 24, 24);
}; }

/* ---------- 物品圖示（16×16，畫的） ---------- */
const klxIc = (fn) => () => { const [c, g] = mkc(16, 16); fn(g); return c; };
Object.assign(ICON_FIX, {
  klx_jade: klxIc((g) => { R(g, OUT, 3, 2, 10, 12); R(g, '#d6dccc', 4, 3, 8, 10); R(g, '#f6f8f0', 4, 3, 3, 4); R(g, '#a8ae9e', 10, 4, 2, 8); R(g, '#b89a4a', 6, 7, 4, 1); R(g, '#b89a4a', 7, 6, 2, 3); R(g, 'rgba(160,40,30,.5)', 9, 10, 3, 3); }),
  klx_leaf: klxIc((g) => { R(g, OUT, 5, 2, 7, 11); R(g, '#4a9a5a', 6, 3, 5, 9); R(g, '#8ad08a', 6, 3, 2, 5); R(g, '#e8d070', 8, 4, 1, 9); R(g, OUT, 8, 12, 1, 3); R(g, '#f0e8a0', 7, 6, 1, 1); R(g, '#f0e8a0', 9, 8, 1, 1); }),
  klx_tag: klxIc((g) => { R(g, OUT, 4, 4, 8, 11); R(g, '#a8845a', 5, 5, 6, 9); R(g, '#c8a070', 5, 5, 6, 1); for (const y of [7, 9, 11]) R(g, '#5a3a22', 6, y, 4, 1); R(g, '#c8b890', 7, 1, 2, 3); R(g, '#3a2a1a', 7, 3, 2, 1); }),
  klx_plume: klxIc((g) => { chLine(g, 2, 14, 13, 1, OUT, 0); for (let i = 0; i < 10; i++) { R(g, '#2a2a34', 3 + i, 12 - i, 2, 2); R(g, '#5a5a6e', 4 + i, 11 - i, 1, 1); } R(g, '#d8b040', 2, 13, 2, 2); R(g, '#8a7ab0', 11, 3, 2, 1); }),
  klx_scroll: klxIc((g) => { R(g, OUT, 3, 3, 10, 10); R(g, '#8a6a44', 4, 4, 8, 8); R(g, '#a8845a', 4, 4, 8, 2); R(g, '#1e1c24', 5, 6, 6, 1); R(g, OUT, 6, 1, 4, 3); R(g, '#2a2a2a', 7, 2, 2, 1); R(g, '#c83a2a', 7, 9, 2, 2); }),
  klx_lamp: klxIc((g) => { R(g, OUT, 2, 8, 12, 6); R(g, '#e8dcc0', 3, 9, 10, 4); R(g, '#c8b890', 3, 12, 10, 1); R(g, OUT, 7, 4, 2, 5); R(g, '#e8672e', 7, 3, 2, 4); R(g, '#fff4c8', 7, 5, 1, 2); R(g, '#3a6a9a', 1, 14, 14, 1); }),
  klx_mirror: klxIc((g) => { R(g, OUT, 3, 2, 10, 11); R(g, '#d6dccc', 4, 3, 8, 9); R(g, '#c8e0d8', 5, 4, 6, 7); R(g, '#f8fffc', 6, 5, 2, 3); R(g, OUT, 6, 13, 4, 2); R(g, '#b89a4a', 7, 13, 2, 1); }),
  klx_food: klxIc((g) => { R(g, OUT, 3, 6, 10, 8); R(g, '#8a6a44', 4, 7, 8, 6); R(g, '#a8845a', 4, 7, 8, 1); for (const [x, y] of [[5, 9], [8, 8], [10, 10], [6, 11]]) R(g, '#d8b050', x, y, 2, 1); R(g, '#c83a2a', 7, 5, 2, 2); }),
  klx_pin: klxIc((g) => { chLine(g, 3, 13, 12, 4, '#8a6a44', 0); for (const [x, y] of [[9, 2], [11, 4], [12, 1]]) { R(g, OUT, x - 1, y, 3, 5); R(g, '#2a2630', x, y + 1, 1, 3); R(g, '#6a5a8a', x, y + 1, 1, 1); } R(g, '#d8b040', 4, 11, 2, 2); }),
  klx_charm: klxIc((g) => { R(g, OUT, 4, 3, 8, 11); R(g, '#e8d070', 5, 4, 6, 9); R(g, '#c83a2a', 6, 6, 4, 1); R(g, '#c83a2a', 7, 5, 2, 5); R(g, '#c83a2a', 6, 9, 4, 1); R(g, '#a8ae9e', 7, 1, 2, 3); }),
  klx_moongem: klxIc((g) => { R(g, OUT, 4, 3, 8, 10); R(g, '#a81a16', 5, 4, 6, 8); R(g, '#e83a2a', 5, 4, 2, 4); R(g, '#ffb0a0', 6, 5, 1, 1); R(g, '#5a0a0a', 9, 8, 2, 4); R(g, OUT, 6, 13, 4, 1); }),
  klx_sheng: klxIc((g) => { R(g, OUT, 1, 6, 14, 5); R(g, '#e8ece0', 2, 7, 12, 3); R(g, '#ffffff', 2, 7, 4, 1); R(g, OUT, 6, 3, 4, 11); R(g, '#d6dccc', 7, 4, 2, 9); R(g, '#3aa8b8', 3, 8, 2, 1); R(g, '#3aa8b8', 11, 8, 2, 1); })
});

/* ---------- 畫面：下都的紅霧（越下越濃）、清明台一圈乾淨的光；鴟巢的風與天光 ---------- */
const inKlxD = () => typeof CUR_MAP === 'string' && /^klxd\d$/.test(CUR_MAP);
const inKlxN = () => CUR_MAP === 'klxnest';
{ const DD0 = dunDark; dunDark = function (now, pp, x0, y0, x1, y1) {
  if (!inKlxD() && !inKlxN()) return DD0(now, pp, x0, y0, x1, y1);
  if (inKlxD()) { const f = +CUR_MAP.slice(4), tt = now / 3000;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const k = K(x, y); if (!VIS[k] || OB[k] === O.DWALL || GR[k] === G.DROCK || GR[k] === G.KLXD_TAI) continue;
      const n = vnoise(x / 2.5 - tt, y / 2.5 + tt * .4, 6430), a = (.06 + f * .05) * clamp(n * 1.6 - .2, 0, 1); if (a < .03) continue;
      const sx = x * 16 - camx, sy = y * 16 - camy, gr = vg.createRadialGradient(sx + 8, sy + 8, 0, sx + 8, sy + 8, 14); gr.addColorStop(0, `rgba(190,44,32,${a})`); gr.addColorStop(1, 'rgba(190,44,32,0)'); vg.fillStyle = gr; vg.fillRect(sx - 6, sy - 6, 28, 28); }
    vg.fillStyle = `rgba(110,16,12,${[0, .03, .06, .09, .13, .17][f] || 0})`; vg.fillRect(0, 0, VW, VH);
  }
  DD0(now, pp, x0, y0, x1, y1);
  vg.globalCompositeOperation = 'lighter';
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const k = K(x, y); if (!SEEN[k]) continue;
    if (OB[k] === O.KLX_TAI) { const cx = x * 16 + 8 - camx, cy = y * 16 + 6 - camy, r = 52 + Math.sin(now / 700) * 4, gr = vg.createRadialGradient(cx, cy, 0, cx, cy, r); gr.addColorStop(0, 'rgba(255,250,220,.32)'); gr.addColorStop(.7, 'rgba(255,250,220,.12)'); gr.addColorStop(1, 'rgba(255,250,220,0)'); vg.fillStyle = gr; vg.fillRect(cx - r, cy - r, r * 2, r * 2); }
    if (OB[k] === O.KLX_OUT || OB[k] === O.KLX_SHINY) { const cx = x * 16 + 8 - camx, cy = y * 16 + 8 - camy, r = OB[k] === O.KLX_OUT ? 60 : 10, gr = vg.createRadialGradient(cx, cy, 0, cx, cy, r); gr.addColorStop(0, OB[k] === O.KLX_OUT ? 'rgba(200,220,240,.3)' : 'rgba(240,200,80,.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); vg.fillStyle = gr; vg.fillRect(cx - r, cy - r, r * 2, r * 2); }
  }
  vg.globalCompositeOperation = 'source-over';
  if (inKlxN() && typeof klxWind === 'function') {   // 風：一道道往風去的方向飛的白線
    const w = klxWind(), dy = w === 'up' ? -1 : 1;
    vg.strokeStyle = 'rgba(230,236,244,.35)'; vg.lineWidth = 1;
    for (let i = 0; i < 40; i++) { const x = (h2(i, 1, 6440) * VW) | 0, y = ((h2(i, 2, 6440) * VH + dy * now * (.12 + h2(i, 3, 6440) * .1)) % VH + VH) % VH; vg.beginPath(); vg.moveTo(x, y); vg.lineTo(x, y - dy * 10); vg.stroke(); }
    if (typeof klxDiveWarn === 'function' && klxDiveWarn()) { const pq = rpos(P, now), cx = pq[0] * 16 + 8 - camx, cy = pq[1] * 16 + 8 - camy; vg.fillStyle = 'rgba(10,8,14,.45)'; vg.beginPath(); vg.ellipse(cx, cy + 4, 14 + Math.sin(now / 90) * 3, 5, 0, 0, Math.PI * 2); vg.fill(); }
  }
}; }

/* ---------- 第 36 批 VE：崑崙・三危的吃的（物件 6680–6683：採集點；圖示 14 樣，klx_food.js 用） ---------- */
Object.assign(O, { GN_KLX_SHATANG: 6680, GN_KLX_PINCAO: 6681, GN_KLX_DANMU: 6682, GN_KLX_YAER: 6683 });
(function () {
  const d = (id, n, mini) => { ODEF[id] = { n, b: true, s: false, l: 0, t: '', mini }; };
  d(O.GN_KLX_SHATANG, '沙棠樹', '#c84a2a'); d(O.GN_KLX_PINCAO, '薲草', '#7aa84a'); d(O.GN_KLX_DANMU, '丹木', '#d8402a'); d(O.GN_KLX_YAER, '崖耳', '#8a6a5a');
})();
{ const BR0 = buildRoadSprites; buildRoadSprites = function () { BR0();
  const sh = (g, x, y, w) => { R(g, 'rgba(20,10,10,.22)', x + 1, y, w - 2, 1); R(g, 'rgba(20,10,10,.28)', x, y + 1, w, 1); };
  // 沙棠：矮樹，黃花紅果；採過只剩葉
  defObj(O.GN_KLX_SHATANG, 16, 24, 2, 1, (g, v) => { sh(g, 2, 21, 12); R(g, OUT, 7, 13, 3, 9); R(g, '#6a4a2e', 8, 14, 1, 8);
    blob(g, 8, 9, 7, 6, 6680, ['#2a4a26', '#3a6a32', '#4e8a3e', '#6aa64e'], 1);
    for (const [x, y] of [[4, 6], [11, 5], [9, 10]]) R(g, '#f0d050', x, y, 1, 1);
    if (!v) for (const [x, y] of [[5, 9], [10, 7], [7, 12], [12, 11]]) { R(g, OUT, x - 1, y - 1, 3, 3); R(g, '#d8382a', x, y, 1, 1); } });
  // 薲草：葵一樣的大圓葉，中間抽一根蔥樣的莖
  defObj(O.GN_KLX_PINCAO, 16, 14, 2, 1, (g, v) => { sh(g, 2, 11, 12); blob(g, 8, 9, 6, 3.5, 6681, ['#2a4a1e', '#3e6a2a', '#5a8a3a', '#7aa84a']);
    if (v) return; R(g, OUT, 7, 1, 3, 8); R(g, '#8ac86a', 8, 2, 1, 7); R(g, '#e8f0c0', 8, 1, 1, 1); for (const [x, y] of [[4, 8], [11, 8]]) R(g, '#a8d070', x, y, 2, 1); });
  // 丹木：紅幹圓葉，果子赤紅；稀有，一天不一定結
  defObj(O.GN_KLX_DANMU, 16, 26, 2, 1, (g, v) => { sh(g, 2, 23, 12); R(g, OUT, 7, 12, 3, 12); R(g, '#a8321e', 8, 13, 1, 11);
    blob(g, 8, 8, 7, 6.5, 6682, ['#3a2a1a', '#5a4a26', '#7a6a2e', '#9a8a3e'], 1);
    if (!v) for (const [x, y] of [[4, 7], [11, 6], [8, 10], [6, 4]]) { R(g, OUT, x - 1, y - 1, 3, 3); R(g, '#e83a2a', x, y, 1, 1); } });
  // 崖耳：灰岩縫裡一疊褐色的耳朵菌
  defObj(O.GN_KLX_YAER, 16, 16, 2, 1, (g, v) => { sh(g, 1, 13, 14); blob(g, 8, 10, 7, 5, 6683, ['#4a4e58', '#5c606a', '#6e727c', '#82868e']); R(g, '#2a2a30', 6, 6, 1, 8);
    if (v) return; for (const [x, y, w] of [[3, 7, 4], [8, 9, 5], [4, 11, 4]]) { R(g, OUT, x - 1, y - 1, w + 2, 3); R(g, '#7a5a42', x, y, w, 1); R(g, '#b88a62', x, y, w - 1, 1); R(g, '#4a3424', x, y + 1, w, 1); } });
}; }
Object.assign(ICON_FIX, {
  // 霧鱒：灰綠背、身上一排白點
  klx_wuzun: klxIc((g) => { R(g, OUT, 2, 6, 11, 5); R(g, OUT, 12, 5, 3, 7); R(g, '#7a9a8a', 3, 7, 9, 3); R(g, '#a8c0b0', 3, 9, 9, 1); R(g, '#5a7a6a', 13, 6, 1, 5); for (const x of [5, 7, 9]) R(g, '#f0f4f0', x, 7, 1, 1); R(g, '#1a1a1a', 4, 8, 1, 1); R(g, '#d8e8e0', 2, 8, 1, 1); }),
  // 冷水石斑：粗短、褐身黑斑
  klx_banyu: klxIc((g) => { R(g, OUT, 2, 5, 11, 7); R(g, OUT, 12, 4, 3, 9); R(g, '#a88a5a', 3, 6, 9, 5); R(g, '#d8c090', 3, 10, 9, 1); R(g, '#8a6a3a', 13, 5, 1, 7); for (const [x, y] of [[5, 7], [8, 6], [10, 8], [7, 9]]) R(g, '#3a2a1a', x, y, 2, 1); R(g, '#f0e0c0', 4, 7, 1, 1); }),
  // 鰠魚：細長像鱣，青黑，鬚
  klx_sao: klxIc((g) => { for (let i = 0; i < 12; i++) { const y = 8 + Math.round(Math.sin(i / 2) * 1.5); R(g, OUT, 2 + i, y - 1, 1, 4); R(g, '#2a3a44', 2 + i, y, 1, 2); R(g, '#5a7a8a', 2 + i, y, 1, 1); } R(g, '#c8d0d8', 3, 8, 1, 1); R(g, '#a8b0b8', 1, 10, 2, 1); R(g, '#a8b0b8', 1, 6, 2, 1); }),
  // 土螻肉：帶骨的大塊，紅肉白筋
  klx_tulou: klxIc((g) => { R(g, OUT, 3, 4, 9, 9); R(g, '#a83a2e', 4, 5, 7, 7); R(g, '#d85a4a', 4, 5, 3, 3); R(g, '#f0e0d0', 5, 9, 5, 1); R(g, OUT, 11, 9, 4, 3); R(g, '#ece4d4', 12, 10, 3, 1); R(g, '#ece4d4', 14, 9, 1, 3); }),
  // 雪豹肉：淡色細肉，一撮白毛
  klx_bao: klxIc((g) => { R(g, OUT, 2, 5, 12, 8); R(g, '#c86a5a', 3, 6, 10, 6); R(g, '#e89a8a', 3, 6, 4, 2); R(g, '#f4f0ea', 9, 6, 4, 2); R(g, '#3a3a3a', 10, 7, 1, 1); R(g, '#3a3a3a', 12, 6, 1, 1); R(g, '#8a3a30', 4, 11, 8, 1); }),
  // 披蓑獸肉：厚厚一塊肥膘
  klx_ao: klxIc((g) => { R(g, OUT, 2, 4, 12, 10); R(g, '#f0e4c8', 3, 5, 10, 3); R(g, '#9a2e24', 3, 8, 10, 5); R(g, '#c84a3a', 3, 8, 4, 2); R(g, '#e0d0b0', 3, 11, 10, 1); R(g, '#d8c8a8', 11, 5, 2, 1); }),
  // 沙棠果：紅果、黃蒂、一片葉
  klx_shatang: klxIc((g) => { R(g, OUT, 3, 5, 10, 10); R(g, '#c8281e', 4, 6, 8, 8); R(g, '#f05a3a', 5, 7, 3, 3); R(g, '#ffd0b0', 5, 7, 1, 1); R(g, '#8a1a14', 10, 10, 2, 3); R(g, OUT, 7, 2, 2, 4); R(g, '#e8c040', 7, 4, 2, 1); R(g, '#4a8a3a', 9, 2, 4, 2); }),
  // 薲草：葵葉一片，蔥白的莖
  klx_pincao: klxIc((g) => { R(g, OUT, 2, 2, 10, 8); R(g, '#4e8a3a', 3, 3, 8, 6); R(g, '#7ab858', 3, 3, 4, 2); R(g, '#2e5a22', 7, 4, 1, 5); R(g, OUT, 7, 9, 3, 6); R(g, '#e8f0d0', 8, 9, 1, 5); R(g, '#a8d070', 8, 13, 1, 1); }),
  // 丹木實：兩粒紅實，像糖
  klx_danmu: klxIc((g) => { for (const [x, y] of [[3, 6], [8, 8]]) { R(g, OUT, x, y, 6, 6); R(g, '#e8402a', x + 1, y + 1, 4, 4); R(g, '#ffb070', x + 1, y + 1, 2, 1); R(g, '#a81e14', x + 4, y + 3, 1, 2); } R(g, OUT, 6, 3, 1, 3); R(g, '#6a4a2a', 6, 3, 1, 2); R(g, '#d8b040', 5, 2, 3, 1); }),
  // 崖耳：一疊褐色耳朵菌
  klx_yaer: klxIc((g) => { for (const [x, y, w] of [[3, 4, 7], [6, 8, 8], [2, 11, 7]]) { R(g, OUT, x - 1, y - 1, w + 2, 4); R(g, '#8a6044', x, y, w, 2); R(g, '#c8926a', x, y, w - 2, 1); R(g, '#4a3022', x + 1, y + 2, w - 2, 1); } }),
  // 薲草土螻湯：粗碗、綠葉浮著、帶骨肉
  r_klx_tang: klxIc((g) => { R(g, OUT, 1, 7, 14, 7); R(g, '#8a6a4a', 2, 8, 12, 5); R(g, '#c8a070', 2, 8, 12, 1); R(g, '#d8b878', 3, 7, 10, 2); R(g, '#a83a2e', 5, 7, 3, 2); R(g, '#5a9a3a', 9, 7, 3, 1); R(g, '#ece4d4', 7, 5, 1, 3); R(g, 'rgba(240,240,240,.7)', 5, 2, 1, 3); R(g, 'rgba(240,240,240,.7)', 10, 3, 1, 3); }),
  // 沙棠蜜餞：小碟上一堆裹蜜的紅果
  r_klx_mijian: klxIc((g) => { R(g, OUT, 1, 11, 14, 3); R(g, '#d8dccc', 2, 11, 12, 2); for (const [x, y] of [[3, 8], [6, 6], [9, 8], [6, 9], [11, 9]]) { R(g, OUT, x - 1, y - 1, 4, 4); R(g, '#b8301e', x, y, 2, 2); R(g, '#f0a848', x, y, 1, 1); } }),
  // 崖耳燉雪豹：黑陶罐，菌與肉
  r_klx_dun: klxIc((g) => { R(g, OUT, 2, 5, 12, 10); R(g, '#3a3036', 3, 6, 10, 8); R(g, '#5a4a50', 3, 6, 10, 1); R(g, '#b07850', 4, 6, 8, 2); R(g, '#8a6044', 5, 6, 2, 1); R(g, '#c86a5a', 9, 6, 2, 1); R(g, OUT, 1, 7, 2, 2); R(g, OUT, 13, 7, 2, 2); R(g, 'rgba(240,240,240,.7)', 7, 1, 1, 4); }),
  // 雪茶泡軍糧：碗裡泡開的炒米，茶色
  r_klx_paofan: klxIc((g) => { R(g, OUT, 1, 7, 14, 7); R(g, '#e8ece0', 2, 8, 12, 5); R(g, '#a8ae9e', 2, 12, 12, 1); R(g, '#b89a5a', 3, 7, 10, 2); for (const [x, y] of [[4, 7], [7, 8], [10, 7], [6, 7]]) R(g, '#f4ecd0', x, y, 1, 1); R(g, '#5a8a4a', 9, 8, 2, 1); R(g, 'rgba(240,240,240,.7)', 6, 3, 1, 3); })
});
