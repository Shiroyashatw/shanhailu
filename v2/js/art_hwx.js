'use strict';
/* V2-UF 海內・海外（黑水渡、奇肱國、三身國）第 35 批的畫：千機試煉塔（銅塔外觀、銅榜、黃銅齒輪牆、各層的機關：銅塊、機括、順序地磚、齒輪台、斷橋、銅鏡、光源、受光座、
 *   千機鎖與四個扳手）、廢料井（井口、白瓷磚牆、蓋布、碎瓷、還會說話的、繩梯）、節（彩旗、小飛車、百工展的攤、競速起點台、水燈、做燈的桌、漂回來的燈、面具架、機關鬥台）、
 *   事（路障、那筆貨、沖上來的東西、要搬的貨、亂走的木人、夜裡走的東西、路遇的東西、街角的白布）、敵人十種、物品圖示、地表。
 * 畫法照 art.js（俯視、16×16、左上受光、不畫屋頂）。物件號段 6500–6599、地表 375–389（第 35 批分配）。 */
Object.assign(G, { HWX_BRASS: 375, HWX_BRIDGE: 376, HWX_TILEW: 377, HWX_CLOTHF: 378, HWX_SHARD: 379, HWX_WDARK: 380 });
Object.assign(GC, { [G.HWX_BRASS]: '#8a6a3a', [G.HWX_BRIDGE]: '#a88a5a', [G.HWX_TILEW]: '#c8c8c0', [G.HWX_CLOTHF]: '#d8d6cc', [G.HWX_SHARD]: '#b8bab4', [G.HWX_WDARK]: '#8a8c88' });
Object.assign(O, {
  HWX_TOWER: 6500, HWX_BOARD: 6501, HWX_TWALL: 6502, HWX_TEXIT: 6503, HWX_TUP: 6504, HWX_TDN: 6505, HWX_BLOCK: 6506, HWX_PLATE: 6507, HWX_TILE: 6508, HWX_GATE: 6509,
  HWX_CONSOLE: 6510, HWX_CHASM: 6511, HWX_MIRROR: 6512, HWX_EMIT: 6513, HWX_RECV: 6514, HWX_LEVER: 6515, HWX_LOCK: 6516, HWX_LAMP: 6517, HWX_IDLE: 6518, HWX_PLAQUE: 6519,
  HWX_WELL: 6520, HWX_WWALL: 6521, HWX_VOICE: 6523, HWX_WUP: 6524, HWX_WDN: 6525, HWX_PILE: 6526,
  HWX_BUNT: 6527, HWX_KITE: 6528, HWX_EXPO: 6529, HWX_RACE: 6530, HWX_WLAMP: 6531, HWX_LDESK: 6532, HWX_DRIFT: 6533, HWX_MASKST: 6534, HWX_ARENA: 6535,
  HWX_BARRI: 6536, HWX_DISPUTE: 6537, HWX_FLOT: 6538, HWX_HCRATE: 6539, HWX_WBOT: 6540, HWX_RUNNER: 6541, HWX_ENC: 6542, HWX_RAG: 6543
});
(function () {
  const d = (id, n, b, l, t, mini, s) => { ODEF[id] = { n, b: !!b, s: !!s, l: l || 0, t: t || '' }; if (mini) ODEF[id].mini = mini; };
  d(O.HWX_TOWER, '千機試煉塔', 1, 0, '', '#e0a868'); d(O.HWX_BOARD, '試煉塔的銅榜', 1, 0, '', '#c8843e');
  d(O.HWX_TWALL, '齒輪牆', 1, 0, '', '#5a3418', 1); d(O.HWX_TEXIT, '塔門', 1, 0, '', '#e0a868'); d(O.HWX_TUP, '往上的銅梯', 0, 0, '', '#f0c070'); d(O.HWX_TDN, '往下的銅梯', 0, 0, '', '#b87a44');
  d(O.HWX_BLOCK, '銅塊', 1, 0, '一塊實心的銅，底下有輪子，推得動。', '#c8843e'); d(O.HWX_PLATE, '機括', 0, 0, '地上一塊方銅板，壓下去會喀一聲。', '#8a5428');
  d(O.HWX_TILE, '刻字的地磚', 0, 0, '', '#7a6448'); d(O.HWX_GATE, '守關的銅閘', 1, 0, '', '#e0a868', 1);
  d(O.HWX_CONSOLE, '齒輪台', 1, 0, '', '#b87a44'); d(O.HWX_CHASM, '斷橋的空處', 1, 0, '底下是黑的，看不到底。風從下面吹上來，帶著油味。', '#0a0806');
  d(O.HWX_MIRROR, '銅鏡', 1, 0, '', '#f6dc7a'); d(O.HWX_EMIT, '光源', 1, 3, '一盞罩著銅筒的燈，光從筒口直直地射出去。', '#fff4c0'); d(O.HWX_RECV, '受光座', 1, 0, '', '#7cc4b0');
  d(O.HWX_LEVER, '機括扳手', 1, 0, '', '#c3c7d4'); d(O.HWX_LOCK, '千機鎖', 1, 2, '', '#e0a868', 1);
  d(O.HWX_LAMP, '銅燈', 1, 3.2, '齒輪托著的一盞油燈，燈罩是磨亮的銅。', '#f6dc7a'); d(O.HWX_IDLE, '停擺的守關機關', 1, 0, '守關的機關垂著手，胸口的齒輪不轉了。你解得漂亮，它認了。', '#7a5a3a');
  d(O.HWX_PLAQUE, '題板', 1, 0, '', '#e8dcc0');
  d(O.HWX_WELL, '廢料井', 1, 0, '', '#e8e8e0'); d(O.HWX_WWALL, '白瓷磚牆', 1, 0, '', '#9a9c96', 1);
  d(O.HWX_VOICE, '還會說話的', 1, 0, '', '#e8e6de'); d(O.HWX_WUP, '往上的繩梯', 0, 0, '', '#c8b898'); d(O.HWX_WDN, '往下的井道', 0, 0, '', '#3a3c3a');
  d(O.HWX_PILE, '換下來的東西', 1, 0, '一堆蓋著白布的東西，布底下的形狀說不上來。布角上縫著編號。', '#d8d6cc');
  d(O.HWX_BUNT, '彩旗', 1, 0, '竿上掛著一串三角彩旗，風一吹嘩啦啦響。', '#d84a3a'); d(O.HWX_KITE, '小飛車', 1, 0, '竿頂拴著一架木頭小飛車，翅膀跟著風轉。', '#e8dcc0');
  d(O.HWX_EXPO, '百工展的攤', 1, 0, '', '#c8a46a'); d(O.HWX_RACE, '競速的起點台', 1, 0, '', '#d84a3a');
  d(O.HWX_WLAMP, '水燈', 1, 1.6, '一盞紙燈浮在黑水上，裡頭一點火。', '#ffc870'); d(O.HWX_LDESK, '做燈的桌子', 1, 0, '', '#a88a5a');
  d(O.HWX_DRIFT, '漂回來的燈', 1, 1.2, '', '#ffd890'); d(O.HWX_MASKST, '面具架', 1, 0, '', '#f4f4f0'); d(O.HWX_ARENA, '機關鬥台', 1, 0, '', '#8a5428');
  d(O.HWX_BARRI, '路障', 1, 0, '幾口空箱子、一根橫木，把棧橋堵死了。', '#5a4a36'); d(O.HWX_DISPUTE, '那筆貨', 1, 0, '', '#3a4a5a');
  d(O.HWX_FLOT, '沖上來的東西', 1, 0, '', '#c8b088'); d(O.HWX_HCRATE, '泡在水裡的貨', 1, 0, '', '#8a6a44');
  d(O.HWX_WBOT, '亂走的木人', 1, 0, '', '#a8845a'); d(O.HWX_RUNNER, '蓋著布走的東西', 1, 0, '', '#e8e6de'); d(O.HWX_ENC, '路上的東西', 1, 0, '', '#c8a46a');
  d(O.HWX_RAG, '街角的白布', 0, 0, '一塊白布落在街角，邊上沾著沙。沒有人去撿。', '#f0f0ea');
})();
const HWX_CU = ['#5a3418', '#8a5428', '#b87a44', '#e0a868', '#fff0c0'];   // 黃銅：暗到亮
const HWX_PAT = ['#2e6a5e', '#4a9a8a', '#7cc4b0'];                         // 銅鏽
const HWX_WH = ['#8a8c86', '#b8bab4', '#d8dad4', '#eeeee8', '#ffffff'];     // 白：暗到亮
const HWX_FLOOR_TINT = ['#c8843e', '#4a9a8a', '#c8402e', '#7a6ab0', '#e0a868'];   // 試煉塔一層一個主色

/* ---------- 物件 ---------- */
function buildHwxSprites() {
  const sh = (g, x, y, w) => { R(g, 'rgba(20,14,8,.22)', x + 1, y, w - 2, 1); R(g, 'rgba(20,14,8,.28)', x, y + 1, w, 1); };
  const gear = (g, cx, cy, r, f, c, n) => {
    n = n || 8;
    for (let y = -r - 1; y <= r + 1; y++) for (let x = -r - 1; x <= r + 1; x++) {
      const dd = Math.hypot(x, y), a = (Math.atan2(y, x) / (Math.PI * 2) + 1 + f / (n * 4)) % 1, th = (a * n) % 1 < .5;
      if (dd <= r - 1) R(g, dd < r * .35 ? c[0] : (x + y < 0 ? c[3] : c[2]), cx + x, cy + y, 1, 1);
      else if (dd <= r) R(g, c[1], cx + x, cy + y, 1, 1);
      else if (dd <= r + 1.2 && th) R(g, c[1], cx + x, cy + y, 1, 1);
    }
  };
  // 千機試煉塔（寬兩格、三格半高）：八角的銅塔，一圈圈齒輪腰帶，門上一把大鎖
  defObj(O.HWX_TOWER, 32, 58, 1, 4, (g, v, f) => {
    R(g, 'rgba(20,14,8,.3)', 1, 54, 30, 4);
    for (let y = 4; y < 56; y++) { const w = y < 10 ? 8 + (y - 4) * 2 : 20; const x0 = 16 - w / 2;
      R(g, OUT, x0 - 1, y, w + 2, 1); for (let x = 0; x < w; x++) R(g, x < 3 ? HWX_CU[3] : x > w - 4 ? HWX_CU[1] : HWX_CU[2], x0 + x, y, 1, 1); }
    R(g, OUT, 14, 0, 4, 5); R(g, HWX_CU[3], 15, 1, 2, 3);
    for (const y of [16, 30, 44]) { R(g, OUT, 5, y, 22, 3); R(g, HWX_CU[0], 6, y + 1, 20, 1); for (let i = 0; i < 5; i++) R(g, HWX_CU[3], 7 + ((i * 4 + f) % 20), y + 1, 2, 1); }
    gear(g, 16, 23, 4, f, [HWX_PAT[0], HWX_PAT[0], HWX_PAT[1], HWX_PAT[2]], 8);
    R(g, OUT, 11, 45, 10, 11); R(g, '#2a1a10', 12, 46, 8, 10); R(g, HWX_CU[0], 15, 46, 2, 10);
    R(g, OUT, 13, 49, 6, 5); R(g, HWX_CU[3], 14, 50, 4, 3); R(g, OUT, 15, 51, 2, 1);   // 大鎖
    R(g, '#fff4c0', 9, 36, 2, 3); R(g, '#fff4c0', 21, 36, 2, 3);
  });
  OBJSPR[O.HWX_TOWER].ox = 0;
  // 銅榜：一塊銅牌，刻著名字與步數
  defObj(O.HWX_BOARD, 16, 26, 1, 1, (g) => {
    sh(g, 2, 24, 12); R(g, OUT, 3, 14, 2, 11); R(g, OUT, 11, 14, 2, 11); R(g, HWX_CU[1], 4, 15, 1, 9); R(g, HWX_CU[1], 12, 15, 1, 9);
    R(g, OUT, 1, 2, 14, 13); R(g, HWX_CU[2], 2, 3, 12, 11); R(g, HWX_CU[3], 2, 3, 12, 1);
    for (let i = 0; i < 4; i++) { R(g, HWX_CU[0], 3, 5 + i * 2, 6, 1); R(g, HWX_CU[0], 10, 5 + i * 2, 3, 1); }
  });
  // 塔門（裡面）：兩扇銅門
  defObj(O.HWX_TEXIT, 16, 24, 1, 1, (g) => { R(g, OUT, 1, 2, 14, 22); R(g, HWX_CU[1], 2, 3, 12, 21); R(g, HWX_CU[2], 2, 3, 5, 21); R(g, HWX_CU[2], 9, 3, 5, 21); R(g, OUT, 7, 3, 2, 21); R(g, HWX_CU[4], 6, 12, 1, 2); R(g, HWX_CU[4], 9, 12, 1, 2); });
  // 銅梯：上（亮）、下（暗的洞口）
  defObj(O.HWX_TUP, 16, 16, 1, 1, (g) => { for (let i = 0; i < 4; i++) { R(g, OUT, 1, 1 + i * 4, 14, 4); R(g, HWX_CU[3 - (i >> 1)], 2, 2 + i * 4, 12, 2); R(g, HWX_CU[4], 2, 2 + i * 4, 12, 1); } });
  defObj(O.HWX_TDN, 16, 16, 1, 1, (g) => { R(g, OUT, 1, 1, 14, 14); R(g, '#1a120a', 2, 2, 12, 12); for (let i = 0; i < 3; i++) R(g, HWX_CU[1 - (i > 1 ? 1 : 0)], 3, 3 + i * 4, 10, 2); });
  // 銅塊：方的實心銅，四角鉚釘
  defObj(O.HWX_BLOCK, 16, 18, 1, 1, (g) => { sh(g, 1, 16, 14); R(g, OUT, 1, 2, 14, 14); R(g, HWX_CU[2], 2, 3, 12, 12); R(g, HWX_CU[3], 2, 3, 12, 2); R(g, HWX_CU[1], 2, 12, 12, 3); for (const [x, y] of [[3, 5], [11, 5], [3, 11], [11, 11]]) R(g, HWX_CU[4], x, y, 2, 2); R(g, HWX_CU[0], 6, 7, 4, 3); });
  // 機括：地上的方板，0 沒壓、1 壓下（亮青）
  defObj(O.HWX_PLATE, 16, 16, 2, 1, (g, v) => { R(g, OUT, 2, 2, 12, 12); R(g, v ? HWX_PAT[1] : HWX_CU[1], 3, 3, 10, 10); R(g, v ? HWX_PAT[2] : HWX_CU[2], 3, 3, 10, 1); R(g, v ? '#e8fff8' : HWX_CU[0], 6, 6, 4, 4); });
  // 刻字的地磚：四種刻紋（齒、鳥、魚、弓）；第五種是踩對了亮起來
  const GLY = [['.oo.oo.', 'oCCCCCo', '.CoooC.', 'oCo.oCo', '.CoooC.', 'oCCCCCo', '.oo.oo.'], ['..oo...', '.oCCo..', 'oCCCCoo', '.oCCCCC', '..oCCo.', '..o..o.', '.......'],
    ['.......', '.oo..o.', 'oCCooCo', 'CCCCCC.', 'oCCooCo', '.oo..o.', '.......'], ['..oo...', '.o..o..', 'o....oC', 'CCCCCCC', 'o....oC', '.o..o..', '..oo...']];
  defObj(O.HWX_TILE, 16, 16, 8, 1, (g, v) => {
    const lit = v >= 4, gl = GLY[v % 4];
    R(g, '#3a2a1a', 0, 0, 16, 16); R(g, lit ? '#e0c070' : '#7a6448', 1, 1, 14, 14); R(g, lit ? '#fff0c0' : '#8a7458', 1, 1, 14, 1);
    PX(g, gl, { o: lit ? '#8a5428' : '#5a4430', C: lit ? '#c8402e' : '#2a1e14' }, 4, 4);
  });
  // 守關的銅閘：一排銅柵
  defObj(O.HWX_GATE, 16, 26, 1, 1, (g) => { R(g, OUT, 0, 2, 16, 3); R(g, HWX_CU[3], 0, 3, 16, 1); for (let x = 1; x < 16; x += 4) { R(g, OUT, x, 4, 3, 22); R(g, HWX_CU[2], x + 1, 5, 1, 20); } });
  // 齒輪台：一張台子上嵌著齒輪盤面
  defObj(O.HWX_CONSOLE, 16, 22, 1, 4, (g, v, f) => { sh(g, 1, 20, 14); R(g, OUT, 1, 8, 14, 13); R(g, '#5e4630', 2, 9, 12, 11); R(g, OUT, 0, 4, 16, 6); R(g, HWX_CU[1], 1, 5, 14, 4); gear(g, 5, 7, 2, f, HWX_CU, 6); gear(g, 11, 7, 2, -f, HWX_CU, 6); });
  // 斷橋的空處：黑洞，邊上碎銅
  defObj(O.HWX_CHASM, 16, 16, 1, 1, (g) => { R(g, '#0a0806', 0, 0, 16, 16); R(g, '#1a120a', 0, 0, 16, 2); R(g, '#3a2a1a', 0, 0, 16, 1); for (let i = 0; i < 4; i++) R(g, 'rgba(200,132,62,.25)', 2 + i * 4, 8 + (i % 2) * 3, 1, 1); });
  // 銅鏡：0「╱」、1「╲」；立在小架上
  defObj(O.HWX_MIRROR, 16, 20, 2, 1, (g, v) => {
    sh(g, 3, 18, 10); R(g, OUT, 6, 13, 4, 6); R(g, HWX_CU[1], 7, 14, 2, 4);
    for (let i = 0; i < 12; i++) { const x = 2 + i, y = v ? 1 + i : 12 - i; R(g, OUT, x - 1, y - 1, 3, 3); }
    for (let i = 0; i < 12; i++) { const x = 2 + i, y = v ? 1 + i : 12 - i; R(g, i % 3 ? '#f6dc7a' : '#fff4c0', x, y, 1, 1); R(g, HWX_CU[2], x + (v ? -1 : 1), y, 1, 1); }
  });
  defObj(O.HWX_EMIT, 16, 20, 1, 2, (g, v, f) => { sh(g, 2, 18, 12); R(g, OUT, 2, 6, 12, 12); R(g, HWX_CU[1], 3, 7, 10, 10); R(g, OUT, 11, 8, 5, 8); R(g, HWX_CU[2], 12, 9, 4, 6); R(g, f ? '#fff4c0' : '#f6dc7a', 14, 10, 2, 4); R(g, '#f6dc7a', 5, 9, 4, 4); });
  defObj(O.HWX_RECV, 16, 20, 2, 2, (g, v, f) => { sh(g, 2, 18, 12); R(g, OUT, 3, 4, 10, 14); R(g, HWX_CU[1], 4, 5, 8, 12); R(g, OUT, 5, 7, 6, 6); R(g, v ? (f ? '#e8fff8' : HWX_PAT[2]) : HWX_PAT[0], 6, 8, 4, 4); });
  // 扳手：0 立著、1 扳下（亮）
  defObj(O.HWX_LEVER, 16, 22, 3, 1, (g, v) => {
    sh(g, 3, 20, 10); R(g, OUT, 3, 15, 10, 6); R(g, '#4a4a52', 4, 16, 8, 4);
    if (v === 1) { R(g, OUT, 7, 9, 8, 3); R(g, '#c3c7d4', 8, 10, 6, 1); R(g, OUT, 13, 8, 3, 3); R(g, HWX_PAT[2], 14, 9, 1, 1); }
    else { R(g, OUT, 7, 2, 3, 14); R(g, '#c3c7d4', 8, 3, 1, 12); R(g, OUT, 6, 1, 5, 4); R(g, v === 2 ? '#fff4c0' : '#d84a3a', 7, 2, 3, 2); }
  });
  // 千機鎖（寬四格、三格高）：一整面牆的齒輪、四個鎖眼；v：0 待著、1 要出手（紅）、2 停了
  defObj(O.HWX_LOCK, 64, 48, 3, 4, (g, v, f) => {
    R(g, OUT, 0, 2, 64, 46); R(g, '#3a2a1a', 1, 3, 62, 44); for (let y = 6; y < 46; y += 8) R(g, '#2a1e14', 1, y, 62, 1);
    const c = v === 2 ? ['#3a3a3a', '#5a5a5a', '#6a6a6a', '#8a8a8a'] : HWX_CU, ff = v === 2 ? 0 : f;
    gear(g, 32, 22, 12, ff, c, 14); gear(g, 12, 14, 6, -ff, c, 8); gear(g, 52, 14, 6, -ff, c, 8); gear(g, 12, 36, 5, ff, [HWX_PAT[0], HWX_PAT[0], HWX_PAT[1], HWX_PAT[2]], 7); gear(g, 52, 36, 5, ff, [HWX_PAT[0], HWX_PAT[0], HWX_PAT[1], HWX_PAT[2]], 7);
    R(g, OUT, 29, 19, 6, 6); R(g, v === 1 ? (f % 2 ? '#ff5a3a' : '#ffd060') : v === 2 ? '#3a3a3a' : '#f6dc7a', 30, 20, 4, 4);
    for (const x of [6, 24, 38, 56]) { R(g, OUT, x - 1, 42, 4, 5); R(g, '#1a120a', x, 43, 2, 3); }
  });
  OBJSPR[O.HWX_LOCK].ox = 0;
  defObj(O.HWX_LAMP, 16, 26, 1, 2, (g, v, f) => { sh(g, 4, 24, 8); R(g, OUT, 7, 10, 2, 15); R(g, HWX_CU[1], 7, 11, 1, 13); gear(g, 8, 24, 2, f, HWX_CU, 6); R(g, OUT, 4, 2, 8, 9); R(g, f ? '#fff4c0' : '#f6dc7a', 5, 3, 6, 7); R(g, HWX_CU[2], 4, 2, 8, 1); });
  defObj(O.HWX_IDLE, 16, 24, 1, 1, (g) => { sh(g, 2, 22, 12); PX(g, ['....oooo....', '...owwwwo...', '...oeeewo...', '....oooo....', '..oooooooo..', '.owwwggwwwo.', '.owowgggwowo', '.oo.owwwo.oo', '....oooo....', '...owo.owo..', '...owo.owo..', '..oooo.oooo.'], { o: OUT, w: '#8a6a44', e: '#3a3a3a', g: '#5a5a5a' }, 2, 6); });
  defObj(O.HWX_PLAQUE, 16, 24, 1, 1, (g) => { sh(g, 2, 22, 12); R(g, OUT, 7, 14, 2, 9); R(g, OUT, 1, 3, 14, 12); R(g, '#e8dcc0', 2, 4, 12, 10); for (let i = 0; i < 4; i++) R(g, '#8a7a5a', 3, 6 + i * 2, 4 + (i * 3) % 7, 1); R(g, HWX_CU[2], 2, 4, 12, 1); });
  // 廢料井：白石井欄，蓋板掀開一半，繩子垂下去
  defObj(O.HWX_WELL, 16, 22, 1, 1, (g) => {
    sh(g, 0, 20, 16); R(g, OUT, 0, 6, 16, 14); R(g, HWX_WH[2], 1, 7, 14, 12); R(g, HWX_WH[3], 1, 7, 14, 2); R(g, '#0e0e10', 3, 9, 10, 8);
    R(g, OUT, 2, 3, 7, 6); R(g, '#a8a8a0', 3, 4, 5, 4); R(g, '#c8b898', 11, 2, 1, 13); R(g, OUT, 10, 1, 3, 2);
  });
  // 還會說話的：一團蓋著布的東西靠牆坐著，布下伸出一隻手（v：0、1 兩種）
  defObj(O.HWX_VOICE, 16, 20, 2, 2, (g, v, f) => {
    sh(g, 1, 18, 14); R(g, OUT, 2, 6, 12, 13); R(g, HWX_WH[3], 3, 7, 10, 11); R(g, HWX_WH[2], 3, 13, 10, 5); R(g, HWX_WH[4], 4, 7, 4, 2);
    if (v) { R(g, OUT, 11, 14 - f, 5, 3); R(g, '#c8a088', 12, 15 - f, 3, 1); } else { R(g, OUT, 0, 15, 4, 3); R(g, '#8e96a0', 1, 16, 2, 1); R(g, '#c8a088', 2, 16 - f, 1, 1); }
    R(g, '#8a8c86', 6, 10, 1, 1); R(g, '#8a8c86', 9, 10, 1, 1);
  });
  defObj(O.HWX_WUP, 16, 16, 1, 1, (g) => { R(g, 'rgba(255,255,240,.25)', 2, 0, 12, 16); for (let y = 1; y < 16; y += 3) { R(g, OUT, 3, y, 10, 2); R(g, '#c8b898', 4, y, 8, 1); } R(g, '#8a7a5a', 3, 0, 1, 16); R(g, '#8a7a5a', 12, 0, 1, 16); });
  defObj(O.HWX_WDN, 16, 16, 1, 1, (g) => { R(g, OUT, 1, 1, 14, 14); R(g, '#08080a', 2, 2, 12, 12); R(g, HWX_WH[1], 1, 1, 14, 1); R(g, '#c8b898', 8, 2, 1, 8); });
  defObj(O.HWX_PILE, 16, 20, 2, 1, (g, v) => {
    sh(g, 0, 18, 16); const h = v ? 9 : 12; R(g, OUT, 1, 18 - h, 14, h); R(g, HWX_WH[2], 2, 19 - h, 12, h - 2); R(g, HWX_WH[3], 2, 19 - h, 6, 2);
    R(g, HWX_WH[1], 5, 12, 1, 5); R(g, HWX_WH[1], 10, 11, 1, 6); R(g, '#3a3c3a', 11, 16, 3, 1); R(g, '#8e96a0', v ? 12 : 3, 15, 2, 2);
  });
  // 彩旗：竹竿頂一串三角小旗（v 三種顏色），四格擺
  const BC = [['#d84a3a', '#f6dc7a', '#4a9a8a'], ['#3a5a9a', '#f0f0ea', '#d84a3a'], ['#e0a868', '#7cc4b0', '#c8402e']];
  defObj(O.HWX_BUNT, 16, 34, 3, 4, (g, v, f) => {
    sh(g, 5, 32, 6); R(g, OUT, 7, 4, 2, 29); R(g, '#c8b898', 7, 5, 1, 27);
    for (let i = 0; i < 4; i++) { const y = 6 + i * 6, w = (f + i) % 2; R(g, BC[v][i % 3], 9, y, 6 - w, 2); R(g, BC[v][i % 3], 9, y + 2, 3 - w, 2); R(g, OUT, 9, y - 1, 1, 1); }
  });
  // 小飛車：竿頂一架木鳥，翅膀上下拍
  defObj(O.HWX_KITE, 16, 36, 1, 4, (g, v, f) => {
    sh(g, 5, 34, 6); R(g, OUT, 7, 12, 2, 23); R(g, '#8a6a44', 7, 13, 1, 21);
    const w = [0, 1, 2, 1][f]; R(g, OUT, 2, 6 - w, 12, 3); R(g, '#e8dcc0', 3, 7 - w, 10, 1); R(g, OUT, 6, 4, 4, 8); R(g, '#a88a62', 7, 5, 2, 6); R(g, '#e0a868', 10, 6, 2, 1);
    R(g, '#c3c7d4', 6 + (f % 2) * 2, 12, 2, 1);
  });
  // 百工展的攤（v：0 會走的木鳥、1 算命的銅人、2 澆水的機括、3 會唱的風箱、4 自己剝殼的蚌機）
  defObj(O.HWX_EXPO, 16, 28, 5, 2, (g, v, f) => {
    sh(g, 0, 26, 16); R(g, OUT, 0, 14, 16, 12); R(g, '#8a6a44', 1, 15, 14, 10); R(g, '#a88a62', 1, 15, 14, 2);
    R(g, OUT, 0, 0, 16, 2); for (let i = 0; i < 4; i++) R(g, i % 2 ? '#e8dcc0' : ['#d84a3a', '#4a9a8a', '#3a5a9a', '#e0a868', '#7a6ab0'][v], i * 4, 1, 4, 5);
    R(g, '#8a6a44', 0, 6, 1, 9); R(g, '#8a6a44', 15, 6, 1, 9);
    if (v === 0) { R(g, OUT, 4 + f, 8, 7, 6); R(g, HWX_CU[2], 5 + f, 9, 5, 4); R(g, '#e8dcc0', 3 + f, 9 - f, 3, 1); R(g, OUT, 10 + f, 9, 2, 2); }
    if (v === 1) { R(g, OUT, 5, 4, 6, 11); R(g, HWX_CU[2], 6, 5, 4, 9); R(g, '#fff4c0', 7, 7, 1, 1); R(g, '#fff4c0', 9, 7, 1, 1); R(g, OUT, 7, 10 + f, 2, 1); }
    if (v === 2) { R(g, OUT, 3, 8, 6, 6); R(g, HWX_PAT[1], 4, 9, 4, 4); R(g, OUT, 9, 9, 5, 2); R(g, '#7ad0e0', 13, 11 + f, 1, 2); R(g, '#3e7a3a', 12, 13, 3, 1); }
    if (v === 3) { R(g, OUT, 3, 7, 10, 7); R(g, '#7a4a2a', 4, 8 + f, 8, 5 - f); R(g, '#e8dcc0', 12, 5 - f, 2, 1); R(g, '#e8dcc0', 13, 3, 1, 1); }
    if (v === 4) { R(g, OUT, 4, 8, 8, 6); R(g, '#3a3a44', 5, 9, 6, 4); R(g, '#e8e0d0', 6 + f, 10, 3, 2); R(g, HWX_CU[3], 3, 8, 1, 6); }
  });
  // 競速的起點台：紅白的台子，上頭一面方旗
  defObj(O.HWX_RACE, 16, 32, 1, 2, (g, v, f) => { sh(g, 0, 30, 16); R(g, OUT, 0, 20, 16, 10); for (let i = 0; i < 4; i++) R(g, i % 2 ? '#e8e8e0' : '#d84a3a', 1 + i * 4 - (i === 0 ? 0 : 0), 21, 4, 8); R(g, OUT, 7, 2, 2, 19); R(g, OUT, 9, 2 + f, 7, 6); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) R(g, (i + j) % 2 ? '#1a1a1a' : '#f0f0ea', 10 + i * 2, 3 + f + j * 2, 2, 2); });
  // 水燈：浮在水上的紙燈（v 兩種），火一閃一閃
  defObj(O.HWX_WLAMP, 16, 16, 3, 2, (g, v, f) => {
    R(g, 'rgba(255,190,100,.25)', 2, 11, 12, 3); R(g, OUT, 4, 5, 8, 8); R(g, ['#f0e0c0', '#f0c8a8', '#e8e0f0'][v], 5, 6, 6, 6); R(g, ['#d84a3a', '#e0a868', '#7cc4b0'][v], 5, 6, 6, 1);
    R(g, f ? '#fff4c0' : '#ffc870', 7, 8, 2, 3); R(g, 'rgba(255,220,140,.5)', 6, 13, 4, 1);
  });
  defObj(O.HWX_LDESK, 16, 22, 1, 1, (g) => { sh(g, 0, 20, 16); R(g, OUT, 0, 8, 16, 7); R(g, '#a88a5a', 1, 9, 14, 5); R(g, OUT, 1, 14, 2, 7); R(g, OUT, 13, 14, 2, 7); R(g, OUT, 3, 4, 5, 5); R(g, '#f0e0c0', 4, 5, 3, 3); R(g, OUT, 9, 5, 5, 4); R(g, '#f0c8a8', 10, 6, 3, 2); R(g, '#2a2420', 9, 10, 4, 1); });
  defObj(O.HWX_DRIFT, 16, 16, 1, 2, (g, v, f) => { R(g, 'rgba(255,190,100,.3)', 1, 11 + f, 14, 3); R(g, OUT, 3, 5 + f, 9, 7); R(g, '#e8d8b8', 4, 6 + f, 7, 5); R(g, '#c8402e', 4, 6 + f, 7, 1); R(g, '#ffe0a0', 6, 8 + f, 3, 2); R(g, '#f6f0e0', 11, 7 + f, 3, 2); });
  // 面具架：一排一模一樣的白面具
  defObj(O.HWX_MASKST, 16, 28, 1, 1, (g) => {
    sh(g, 0, 26, 16); R(g, OUT, 1, 4, 2, 22); R(g, OUT, 13, 4, 2, 22); R(g, OUT, 0, 4, 16, 2);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const x = 3 + j * 5, y = 7 + i * 9; R(g, OUT, x, y, 5, 7); R(g, '#f8f8f4', x + 1, y + 1, 3, 5); R(g, '#1a1a1a', x + 1, y + 2, 1, 1); R(g, '#1a1a1a', x + 3, y + 2, 1, 1); R(g, '#d8d8d0', x + 2, y + 4, 1, 1); }
  });
  // 機關鬥台（寬兩格）：一圈銅欄的方台
  defObj(O.HWX_ARENA, 32, 22, 1, 2, (g, v, f) => {
    sh(g, 0, 20, 32); R(g, OUT, 0, 4, 32, 16); R(g, '#8a5428', 1, 5, 30, 14); R(g, '#a86a38', 1, 5, 30, 2); for (let x = 2; x < 30; x += 4) R(g, HWX_CU[3], x, 3, 1, 3);
    R(g, OUT, 6, 9 + f, 6, 6); R(g, HWX_CU[2], 7, 10 + f, 4, 4); R(g, OUT, 20, 10 - f, 6, 6); R(g, HWX_PAT[1], 21, 11 - f, 4, 4); R(g, '#fff4c0', 14 + f * 2, 11, 2, 1);
  });
  OBJSPR[O.HWX_ARENA].ox = 0;
  defObj(O.HWX_BARRI, 16, 22, 1, 1, (g) => { sh(g, 0, 20, 16); R(g, OUT, 0, 11, 7, 9); R(g, '#6e4a33', 1, 12, 5, 7); R(g, OUT, 8, 9, 8, 11); R(g, '#8a6145', 9, 10, 6, 9); R(g, OUT, 0, 6, 16, 3); R(g, '#a87a54', 1, 7, 14, 1); R(g, '#e8dcc0', 6, 7, 3, 1); });
  // 那筆貨：油布蓋著的一大口箱，一邊貼水紋、一邊貼金星
  defObj(O.HWX_DISPUTE, 16, 22, 1, 1, (g) => { sh(g, 0, 20, 16); R(g, OUT, 0, 5, 16, 15); R(g, '#3a4a5a', 1, 6, 14, 13); R(g, '#4a5a6a', 1, 6, 14, 3); R(g, '#e8e8e0', 2, 12, 4, 3); R(g, '#1a1a1a', 3, 13, 2, 1); R(g, '#f2d040', 10, 12, 4, 3); R(g, '#3a5a9a', 11, 13, 2, 1); R(g, '#8a7a5a', 7, 6, 1, 13); });
  // 沖上來的東西（v：0 一口箱、1 一捆網、2 一隻異國的瓶子）
  defObj(O.HWX_FLOT, 16, 16, 3, 1, (g, v) => {
    sh(g, 1, 14, 14);
    if (v === 0) { R(g, OUT, 2, 6, 12, 8); R(g, '#8a6a44', 3, 7, 10, 6); R(g, '#3e6a4a', 3, 7, 10, 1); R(g, '#5a4430', 8, 7, 1, 6); }
    if (v === 1) { R(g, OUT, 1, 7, 14, 7); R(g, '#a89a7a', 2, 8, 12, 5); for (let i = 2; i < 14; i += 2) R(g, '#7a6a4a', i, 8, 1, 5); R(g, '#3e7a3a', 4, 9, 6, 1); }
    if (v === 2) { R(g, OUT, 4, 5, 9, 8); R(g, '#7cc4b0', 5, 6, 7, 6); R(g, '#e8fff8', 6, 7, 2, 1); R(g, OUT, 12, 7, 3, 3); R(g, '#a88a62', 13, 8, 1, 1); }
  });
  defObj(O.HWX_HCRATE, 16, 18, 1, 2, (g, v, f) => { R(g, 'rgba(140,200,210,.35)', 0, 12, 16, 5); R(g, OUT, 2, 3, 12, 12); R(g, '#8a6a44', 3, 4, 10, 10); R(g, '#a88a62', 3, 4, 10, 2); R(g, '#e8e8e0', 5, 8, 6, 2); R(g, 'rgba(200,240,250,.5)', 1 + f * 2, 14, 5, 1); });
  // 亂走的木人：歪著頭，一隻手轉個不停
  defObj(O.HWX_WBOT, 16, 22, 1, 4, (g, v, f) => {
    sh(g, 3, 20, 10); const tilt = [0, 1, 0, -1][f];
    R(g, OUT, 4 + tilt, 1, 8, 7); R(g, '#a8845a', 5 + tilt, 2, 6, 5); R(g, '#ffd86a', 6 + tilt + (f % 2) * 3, 3, 2, 2);
    R(g, OUT, 3, 8, 10, 8); R(g, '#7a5a3a', 4, 9, 8, 6); gear(g, 8, 12, 2, f, HWX_CU, 6);
    const a = f * Math.PI / 2; R(g, OUT, 12 + Math.round(Math.cos(a) * 2), 9 + Math.round(Math.sin(a) * 2), 3, 3);
    R(g, OUT, 5, 16, 2, 4 + (f % 2)); R(g, OUT, 9, 16, 2, 5 - (f % 2));
  });
  // 蓋著布走的東西：布底下鼓起幾個不對稱的形狀，兩格動畫晃
  defObj(O.HWX_RUNNER, 16, 22, 2, 2, (g, v, f) => {
    sh(g, 2, 20, 12); R(g, OUT, 3, 4 + f, 10, 16 - f); R(g, HWX_WH[3], 4, 5 + f, 8, 14 - f); R(g, HWX_WH[2], 4, 14, 8, 5); R(g, HWX_WH[4], 5, 5 + f, 3, 2);
    if (v) { R(g, OUT, 11, 8, 4, 4); R(g, HWX_WH[3], 12, 9, 2, 2); } else { R(g, OUT, 1, 10, 4, 3); R(g, HWX_WH[3], 2, 11, 2, 1); }
    R(g, '#8e96a0', 5 + f, 19, 2, 2); R(g, '#8e96a0', 10 - f, 19, 2, 2);
  });
  // 路上的東西（v：0 發條雞、1 走路鞋的攤、2 沙裡的手、3 鬼市的小攤）
  defObj(O.HWX_ENC, 16, 22, 4, 2, (g, v, f) => {
    sh(g, 2, 20, 12);
    if (v === 0) { R(g, OUT, 3, 9 - f, 10, 8); R(g, '#e8e0c8', 4, 10 - f, 8, 6); R(g, '#d84a3a', 10, 7 - f, 3, 3); R(g, OUT, 12, 9 - f, 1, 1); R(g, '#e0a868', 13, 10 - f, 2, 1); gear(g, 6, 13 - f, 2, f, HWX_CU, 6); R(g, OUT, 6, 17, 1, 3); R(g, OUT, 9, 17, 1, 3); }
    if (v === 1) { R(g, OUT, 0, 12, 16, 8); R(g, '#8a6a44', 1, 13, 14, 6); for (let i = 0; i < 2; i++) { R(g, OUT, 2 + i * 7, 7 + (f ^ i), 6, 5); R(g, '#5a3a22', 3 + i * 7, 8 + (f ^ i), 4, 3); gear(g, 5 + i * 7, 11 + (f ^ i), 1, f, HWX_CU, 4); } }
    if (v === 2) { R(g, '#d8ccae', 0, 14, 16, 6); R(g, '#b8ac8e', 2, 16, 12, 1); R(g, OUT, 6, 8 + f, 4, 7); R(g, '#c8a088', 7, 9 + f, 2, 6); R(g, OUT, 5, 8 + f, 1, 2); R(g, '#c8a088', 9, 7 + f, 1, 2); for (let i = 0; i < 4; i++) R(g, '#8a7a5a', 2 + i * 3, 18, 2, 1); }
    if (v === 3) { R(g, OUT, 0, 10, 16, 10); R(g, '#1e2a24', 1, 11, 14, 8); R(g, '#3a5a44', 1, 11, 14, 1); R(g, '#c8a46a', 3, 13, 3, 3); R(g, '#8a8c86', 8, 13, 4, 2); R(g, f ? '#ffc870' : '#e0a868', 12, 6, 2, 3); R(g, OUT, 12, 9, 2, 2); }
  });
  defObj(O.HWX_RAG, 16, 16, 1, 1, (g) => { R(g, 'rgba(20,20,20,.15)', 2, 10, 12, 4); R(g, OUT, 2, 7, 12, 6); R(g, '#f0f0ea', 3, 8, 10, 4); R(g, '#d8d8d0', 4, 11, 8, 1); R(g, '#c8b898', 10, 9, 2, 1); });
  defObj(O.HWX_WWALL, 16, 16, 1, 1, () => {}); defObj(O.HWX_TWALL, 16, 16, 1, 1, () => {});   // 牆畫在地表（hwxTowerGround、hwxWellGround）
}
{ const BR0 = buildRoadSprites; buildRoadSprites = function () { BR0(); buildHwxSprites(); }; }

/* ---------- 地表：試煉塔（黃銅地板、齒輪牆）、廢料井（剝落的白瓷磚、蓋布、碎瓷、暗的井道） ---------- */
function hwxPaint(g, wall, floor, top, face, voidc) {
  const W = (x, y) => !inb(x, y) || OB[K(x, y)] === wall;
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) {
    const px = tx * 16, py = ty * 16;
    if (W(tx, ty)) {
      let near = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!W(tx + dx, ty + dy)) near = 1;
      if (!near) { R(g, voidc, px, py, 16, 16); continue; }
      if (!W(tx, ty + 1)) face(g, px, py, tx, ty); else top(g, px, py, tx, ty);
      continue;
    }
    const f = floor[GR[K(tx, ty)]]; if (f) f(g, px, py, tx, ty);
  }
}
const hwxTint = () => { const m = typeof mapId === 'function' && S ? mapId() : ''; const n = +String(m).replace(/^hwx_t/, ''); return HWX_FLOOR_TINT[(n || 1) - 1] || HWX_FLOOR_TINT[0]; };
function hwxTowerGround(g) {
  const tint = hwxTint();
  hwxPaint(g, O.HWX_TWALL, {
    [G.HWX_BRASS]: (g, px, py, tx, ty) => {   // 黃銅地板：一格四塊，鉚釘；每層一個主色的鑲邊
      for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) R(g, ['#8a6a3a', '#94743f', '#7e6034', '#9a7a46'][(h2(tx * 2 + i, ty * 2 + j, 6501) * 4) | 0], px + i * 8, py + j * 8, 8, 8);
      R(g, '#5a4020', px, py, 16, 1); R(g, '#5a4020', px, py, 1, 16); R(g, 'rgba(255,240,200,.12)', px + 1, py + 1, 14, 1);
      R(g, '#c8a060', px + 2, py + 2, 1, 1); R(g, '#c8a060', px + 13, py + 13, 1, 1);
      if ((tx + ty) % 6 === 0) { R(g, tint, px + 6, py + 6, 4, 4); R(g, 'rgba(255,255,255,.25)', px + 6, py + 6, 4, 1); }
    },
    [G.HWX_BRIDGE]: (g, px, py, tx, ty) => { R(g, '#0a0806', px, py, 16, 16); for (let j = 0; j < 16; j += 4) { R(g, OUT, px, py + j, 16, 4); R(g, '#a88a5a', px + 1, py + j + 1, 14, 2); } R(g, tint, px, py, 2, 16); R(g, tint, px + 14, py, 2, 16); }
  }, (g, px, py, tx, ty) => {   // 牆頂：暗銅，壓著一排齒
    R(g, '#3a2414', px, py, 16, 16); for (let i = 0; i < 16; i += 4) R(g, '#5a3418', px + i, py + ((tx + i) % 8 < 4 ? 2 : 10), 3, 3);
  }, (g, px, py, tx, ty) => {   // 牆面：嵌著齒輪的黃銅板，下緣一條主色
    R(g, '#6a4422', px, py, 16, 16); R(g, '#8a5428', px, py, 16, 2); R(g, tint, px, py + 13, 16, 3);
    const cx = px + 8, cy = py + 7, r = 4 + (h2(tx, ty, 6502) < .4 ? 1 : 0);
    for (let y = -r - 1; y <= r + 1; y++) for (let x = -r - 1; x <= r + 1; x++) { const d = Math.hypot(x, y), a = (Math.atan2(y, x) + Math.PI) / (Math.PI * 2), th = (a * 8) % 1 < .5; if (d <= r) R(g, d < 1.5 ? '#3a2414' : x + y < 0 ? '#e0a868' : '#b87a44', cx + x, cy + y, 1, 1); else if (d <= r + 1.2 && th) R(g, '#8a5428', cx + x, cy + y, 1, 1); }
  }, '#0c0806');
}
function hwxWellGround(g) {
  hwxPaint(g, O.HWX_WWALL, {
    [G.HWX_TILEW]: (g, px, py, tx, ty) => {   // 白瓷磚：一格四塊，有的剝落露出灰泥
      for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const h = h2(tx * 2 + i, ty * 2 + j, 6511); R(g, h < .12 ? '#7a7c76' : ['#c8c8c0', '#d0d0c8', '#bcbcb4'][(h * 3) | 0], px + i * 8, py + j * 8, 8, 8); }
      R(g, '#8a8c86', px, py, 16, 1); R(g, '#8a8c86', px, py, 1, 16); R(g, 'rgba(138,140,134,.6)', px + 8, py, 1, 16); R(g, 'rgba(138,140,134,.6)', px, py + 8, 16, 1);
      if (h2(tx, ty, 6512) < .1) R(g, 'rgba(90,100,96,.3)', px + 3, py + 5, 6, 3);
    },
    [G.HWX_CLOTHF]: (g, px, py, tx, ty) => {   // 地上鋪著的蓋布：踩上去沒有聲音
      R(g, '#d8d6cc', px, py, 16, 16); for (let j = 2; j < 16; j += 5) R(g, '#c8c6bc', px, py + j + ((tx + ty) % 2), 16, 1); R(g, '#e8e6dc', px + 1, py + 1, 6, 1);
      if (h2(tx, ty, 6513) < .3) R(g, '#b8b6ac', px + 9, py + 9, 4, 1);
    },
    [G.HWX_SHARD]: (g, px, py, tx, ty) => {   // 碎瓷：一地白的尖角，踩上去嘩啦響
      R(g, '#9a9c96', px, py, 16, 16); for (let i = 0; i < 9; i++) { const x = px + (h2(tx, ty * 9 + i, 6514) * 14 | 0), y = py + (h2(tx * 9 + i, ty, 6515) * 14 | 0); R(g, '#f0f0ea', x, y, 2, 1); R(g, '#5a5c58', x, y + 1, 2, 1); }
    },
    [G.HWX_WDARK]: (g, px, py, tx, ty) => { R(g, ['#7e807a', '#86887e', '#787a74'][(h2(tx, ty, 6516) * 3) | 0], px, py, 16, 16); R(g, '#6a6c66', px, py, 16, 1); if (h2(tx, ty, 6517) < .15) R(g, 'rgba(60,70,66,.35)', px + 4, py + 6, 5, 2); }
  }, (g, px, py, tx, ty) => { R(g, '#4a4c48', px, py, 16, 16); R(g, '#5a5c58', px + ((tx * 5) % 8), py + 3, 6, 1); }, (g, px, py, tx, ty) => {
    for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) { const h = h2(tx * 4 + i, ty * 2 + j, 6518); R(g, h < .2 ? '#6a6c66' : '#e4e4dc', px + i * 4, py + j * 7, 4, 7); R(g, '#9a9c96', px + i * 4, py + j * 7, 1, 7); }
    R(g, '#9a9c96', px, py + 7, 16, 1); R(g, '#3a3c3a', px, py + 14, 16, 2);
  }, '#060707');
}

/* ---------- 敵人（16×16，朝右） ---------- */
const HWX_SPR = {
  // 巡塔木人：方頭兩眼、肩上兩根銅臂，胸口一顆齒輪（比巡林木人細長）
  tpatrol: ['.....oooooo.....', '.....owEwEwo....', '.....owwwwwo....', '......oooo......', '..oo.oooooo.oo..', '.oCCowwggwwoCCo.', '.oCo.owgGgwo.oCo', '.oCo.owwggwo.oCo', '..o..owwwwwo..o.', '......oooooo....', '......oWooWo....', '......oWooWo....', '......oWooWo....', '.....ooWooWoo...', '.....oooooooo...', '................'],
  // 弩機：三腳架上一具連弩，弩臂兩邊張開
  xbow: ['................', '................', '...oo......oo...', '..oCCo....oCCo..', '...oCCo..oCCo...', '....oCCooCCo....', '..ooooooooooooo.', '.oWWWWWWWWWWWmmo', '..ooooooooooooo.', '.....oCCCCo.....', '......oCCo......', '.....o.oo.o.....', '....oC.oo.Co....', '...oC..oo..Co...', '..oo...oo...oo..', '................'],
  // 發條蜂：銅身、玻璃翅、尾巴一根發條針
  bee: ['................', '................', '...oo....oo.....', '..oggo..oggo....', '..ogggooggo.....', '...oogoogo......', '....oCCCCoo.....', '...oCyCyCCCo....', '..oEoCyCyCCCoo..', '..ooCyCyCCCCMMo.', '...oCCCCCCCoo...', '....oooooooo....', '.....o.o.o......', '................', '................', '................'],
  // 多臂的：布底下伸出好多隻手（白、灰）
  arms: ['................', '.......oooo.....', '......owwwwo....', '..oo..owewwo..oo', '.ohho.owwwwo.ohho', '..oho.oooooo.oho.', '...oooWWWWWWooo..', '.ohhoWwwwwwwWoho.', 'ohhooWwwwwwwWoohh', '.oo.oWwwwwwwWo.oo', '....oWwwwwwwWo...', '..ohoWwwwwwwWoho.', '.ohhooWWWWWWoohho', '..oo..oo..oo..oo.', '.....oho..oho....', '.....oo....oo....'],
  // 沒有腿的：一截身子，用兩隻手撐著往前拖
  crawl: ['................', '................', '................', '................', '......oooo......', '.....owwwwo.....', '.....owewwo.....', '......oooo......', '....oooooooo....', '...oWwwwwwwWo...', '..oWwwwwwwwwWo..', '.ohoWwwwwwwWoho.', 'ohho.oooooooohho', '.oo..........oo.', '................', '................'],
  // 只剩一隻手的：一隻手用指頭走路
  hand: ['................', '................', '................', '................', '................', '.......oo.......', '......ohho......', '.....ohhhhoo....', '....ohhhhhhhoo..', '....ohhhhhhhhho.', '....oohhhhhoooo.', '...o.oho.oho....', '..oh.oh..oh.....', '..oo.oo..oo.....', '................', '................'],
  // 散件：幾塊骨與鐵，拖在地上找彼此
  bits: ['................', '................', '................', '................', '................', '................', '................', '................', '.....oo.....oo..', '....ohho...oMMo.', '.oo.ohho..oMMo..', 'ohhooooo..ooo...', '.oo...ohho...oo.', '.....ohhhho.oMo.', '......oooo..oo..', '................'],
  // 拼成的：一大團不對稱的白，三隻手兩條腿長在不同的地方
  heap: ['......oooo......', '..oo.owwwwo.....', '.ohhoowewwwoooo.', '..ohWWwwwwwWhhho', '...oWwwwwwwWoo..', '.ooWwwwwwwwwWo..', 'ohhWwwMMwwwwwWo.', '.ooWwwMMwwwwwWho', '...oWwwwwwwwWhho', '...oWwwwwwwwWoo.', '....oWWWWWWWo...', '....ooMo.oMMo...', '....oMMo..oMo...', '...ooMo...oMMo..', '...ooo....oooo..', '................'],
  // 第一個換的人：高高的一個人形，全身是接縫，三隻顏色不一樣的手
  first: ['.....oooooo.....', '....owwwwwwo....', '....oweweEwo....', '....owwwwwwo....', '.....oooooo.....', '..oooWWWWWWooo..', '.ohhoWwwmmwWoMMo', '.ohhoWwmmwwWoMMo', '..ooWwwwwwwwWoo.', '..ohoWwwmwwWoho.', '..oo.WwwwwwW.oo.', '.....oWWWWWo....', '.....oMo.oho....', '.....oMo.oho....', '....ooMo.ohoo...', '....oooo.oooo...']
};
const HWX_PAL = {
  tpatrol: { o: OUT, w: '#c8a070', W: '#8a6a44', E: '#7cc4b0', g: '#b87a44', G: '#e0a868', C: '#b87a44' },
  xbow: { o: OUT, W: '#8a6a44', C: '#b87a44', m: '#e8ecf4' },
  bee: { o: OUT, g: '#cfe8f0', C: '#e0a868', y: '#5a3418', E: '#ff5a3a', M: '#c3c7d4' },
  arms: { o: OUT, w: '#e8e6de', W: '#c8c6bc', e: '#5a5c58', h: '#c8a088' },
  crawl: { o: OUT, w: '#e8e6de', W: '#c8c6bc', e: '#5a5c58', h: '#c8a088' },
  hand: { o: OUT, h: '#c8a088' },
  bits: { o: OUT, h: '#e8e6de', M: '#8e96a0' },
  heap: { o: OUT, w: '#e8e6de', W: '#c8c6bc', e: '#5a5c58', h: '#c8a088', M: '#8e96a0' },
  first: { o: OUT, w: '#f4f2ea', W: '#c8c6bc', e: '#3a3c3a', E: '#7cc4b0', h: '#c8a088', M: '#8e96a0', m: '#a8a49a' }
};
const HWX_SPRC = {};
function hwxSprite(id) {
  if (!HWX_SPRC[id]) { const [c, g] = mkc(16, 16); PX(g, HWX_SPR[id].map(r => r.slice(0, 16)), HWX_PAL[id], 0, 0); c.legs = 0; HWX_SPRC[id] = c; }
  return HWX_SPRC[id];
}
Object.assign(FOE_SPR, { hwx_tpatrol: { hwx: 'tpatrol' }, hwx_xbow: { hwx: 'xbow' }, hwx_bee: { hwx: 'bee' }, hwx_arms: { hwx: 'arms' }, hwx_crawl: { hwx: 'crawl' }, hwx_hand: { hwx: 'hand' },
  hwx_bits: { hwx: 'bits' }, hwx_heap: { hwx: 'heap' }, hwx_first: { hwx: 'first' } });
{ const CS0 = charSprite; charSprite = function (look, back) { return look && look.hwx ? hwxSprite(look.hwx) : CS0(look, back); }; }

/* ---------- 物品圖示（16×16） ---------- */
const HWX_ICP = { o: OUT, c: '#8a5428', C: '#b87a44', h: '#e0a868', H: '#fff0c0', p: '#2e6a5e', P: '#4a9a8a', q: '#7cc4b0', w: '#e8e6de', W: '#ffffff', g: '#9a9c96', G: '#c8c8c0',
  k: '#1a1a1a', y: '#f6dc7a', Y: '#fff4c0', r: '#d84a3a', R: '#f08a6a', b: '#5e4630', B: '#a88a62', m: '#8e96a0', M: '#c3c7d4', s: '#c8a088', l: '#3a5a9a', L: '#8ab0e0' };
const HWX_ICONS = {
  hwx_cog: ['................', '......oooo......', '...oo.oHHo.oo...', '..oHhooqqoohHo..', '..ohhqqqqqqhho..', '...oqqPPPPqqo...', '.ooqqPpppPqqqoo.', 'oHhqqPpkkpPqqhHo', 'oHhqqPpkkpPqqhHo', '.ooqqPpppPqqqoo.', '...oqqPPPPqqo...', '..ohhqqqqqqhho..', '..oHhooqqoohHo..', '...oo.oHHo.oo...', '......oooo......', '................'],
  hwx_blue: ['................', '..oooooooooooo..', '.oLLLLLLLLLLLLo.', 'oBlLLLLLLlLLLLBo', 'oBlWWWWlLlWWWLBo', 'oBlLLLWlLlLLWLBo', 'oBlLLLWlllLLWLBo', 'oBlLWWWLLLWWWLBo', 'oBlLLLLLLLLLLLBo', 'oBlLlllllllLLLBo', 'oBlLLLLLLLLLLLBo', 'oBLLLLLLLLLLLLBo', '.oLLLLLLLLLLLLo.', '..oooooooooooo..', '................', '................'],
  hwx_mirror: ['................', '.....oooooo.....', '....oHHHHHHo....', '...oHYYYYYYho...', '..oHYWWYYYYYho..', '..oHYWYYYYYYho..', '..oHYYYYYYYYho..', '..oHYYYYYYYYho..', '..oHYYYYYYYYho..', '...ohYYYYYYho...', '....ohhhhhho....', '.....oCCCCo.....', '......oCCo......', '.....oCCCCo.....', '....oooooooo....', '................'],
  hwx_badge: ['................', '....oo....oo....', '...orro..orro...', '....orroorro....', '.....orrrro.....', '......oooo......', '.....oHHHHo.....', '....oHhCChHo....', '...oHhCooChHo...', '...oHCo..oCHo...', '...oHhCooChHo...', '....oHhCChHo....', '.....oHHHHo.....', '......oooo......', '................', '................'],
  hwx_oldpart: ['................', '................', '.....oo.........', '....oMMo........', '...oMMMMo..oo...', '...oMoMMoooMMo..', '....ooMMMMMMMo..', '......oMMooMo...', '.....oMMo..o....', '....oMMo........', '...ogMo....oo...', '..oggo....owwo..', '..ooo....owwwo..', '.........owwo...', '..........oo....', '................'],
  hwx_brace: ['................', '................', '....oooooooo....', '...oMMMMMMMMo...', '..oMwwwwwwwwMo..', '..oMwMMwwMMwMo..', '..oMwwwwwwwwMo..', '..ommmmmmmmmmo..', '..oMwwwwwwwwMo..', '..oMwMMwwMMwMo..', '..oMwwwwwwwwMo..', '...oMMMMMMMMo...', '....oCCooCCo....', '....oooooooo....', '................', '................'],
  hwx_notes: ['................', '...oooooooooo...', '..owwwwwwwwwwo..', '..owgggwggggwo..', '..owwwwwwwwwwo..', '..owggggwgggwo..', '..owwwwwwwwwwo..', '..owgggggwggwo..', '..owwwwwwwwwwo..', '..owggwggggwwo..', '..owwwwwwwwwwo..', '..owgggwgggwwo..', '..owwwwwwwwwwo..', '..obbbbbbbbbbo..', '...oooooooooo...', '................'],
  hwx_wrap: ['................', '................', '...oooooooooo...', '..owwwwWWwwwwo..', '.owwwwwwwwwwwwo.', '.owGwwwwwwwwGwo.', '.owwGGwwwwGGwwo.', '.owwwwGGGGwwwwo.', '.owwwwwwwwwwwwo.', '.owGwwwwwwwwGwo.', '.owwGGwwwwGGwwo.', '..owwwwGGwwwwo..', '...oooooooooo...', '................', '................', '................'],
  hwx_button: ['................', '................', '................', '.....oooooo.....', '....oBBBBBBo....', '...oBhBBBBhBo...', '...oBBkBBkBBo...', '...oBBBBBBBBo...', '...oBBkBBkBBo...', '...oBhBBBBhBo...', '....oBBBBBBo....', '.....oooooo.....', '................', '................', '................', '................'],
  hwx_letter: ['................', '................', '..ooooooooo.....', '..owwwwwwwwo....', '..owggwgggwwo...', '..owwwwwwwwwo...', '..owgggwggwwo...', '..owwwwwwwwwo...', '..owggwwwwwo....', '..owwwwwwwo.....', '..owwwwwwo......', '..oooooo........', '................', '................', '................', '................'],
  hwx_toybird: ['................', '................', '..........oo....', '.........oRRo...', '..oo....oCCCko..', '.owwo..oCCCCCoh.', '..owwooCCCCCCo..', '...oCCCCCCCCo...', '...oCChCCCCo....', '....ooCCCCoo....', '......oCCo......', '.....oMooMo.....', '.....oMo.oMo....', '....ooo..ooo....', '................', '................'],
  hwx_waterer: ['................', '................', '....oooooo......', '...oPPPPPPo.....', '...oPqqqqPoooo..', '...oPPPPPPPPPPo.', '...oPPPPPPoooLo.', '...oPPhPPPo..oLo', '...oPPPPPPo...L.', '...oPPPPPPo..L..', '....oooooo......', '.....oCCo.......', '....oCCCCo......', '....oooooo......', '................', '................'],
  hwx_kmodel: ['................', '................', '.......oo.......', '......oBBo......', '.oooooBBBBooooo.', 'owwwwwBBBBwwwwwo', '.ooowwBkkBwwooo.', '....ooBBBBoo....', '......oBBo......', '.....oowwoo.....', '....owwwwwwo....', '.....oooooo.....', '......oMMo......', '.......oo.......', '................', '................'],
  hwx_lantern: ['................', '.......oo.......', '......oCCo......', '....oooooooo....', '...owrrrrrrwo...', '...owwwwwwwwo...', '...owwwYYwwwo...', '...owwYyyYwwo...', '...owwYyyYwwo...', '...owwwYYwwwo...', '...owwwwwwwwo...', '...owrrrrrrwo...', '....oooooooo....', '......oCCo......', '.......oo.......', '................'],
  hwx_lampnote: ['................', '................', '................', '....oooooooo....', '...owwwwwwwwo...', '...owggggwwwo...', '...owwwwwwwwo...', '...owgggwggwo...', '...owwwwwwwwo...', '...owggwwrrwo...', '...owwwwwrrwo...', '....oooooooo....', '................', '................', '................', '................'],
  hwx_mask: ['................', '....oooooooo....', '...oWWWWWWWWo...', '..oWWWWWWWWWWo..', '..oWWWWWWWWWWo..', '..oWkkWWWWkkWo..', '..oWkkWWWWkkWo..', '..oWWWWWWWWWWo..', '..oWWWWGWWWWWo..', '..oWWWWGWWWWWo..', '...oWWWWWWWWo...', '...oWWGGGGWWo...', '....oWWWWWWo....', '.....oooooo.....', '................', '................'],
  hwx_medal: ['................', '.....oo..oo.....', '....oloo.olo....', '....olloollo....', '.....olllllo....', '......oooo......', '....ooHHHHoo....', '...oHHooooHHo...', '..oHHoCCCCoHHo..', '..oHoCChhCCoHo..', '..oHoCChhCCoHo..', '..oHHoCCCCoHHo..', '...oHHooooHHo...', '....ooHHHHoo....', '......oooo......', '................'],
  hwx_trinket: ['................', '................', '.......oo.......', '......oqqo......', '.....oqWqqo.....', '....oqqqqqqo....', '....oqPPPPqo....', '...oqPqqqqPqo...', '...oqPqWWqPqo...', '...oqPqqqqPqo...', '....oqPPPPqo....', '....oqqqqqqo....', '.....oqqqqo.....', '......oooo......', '................', '................'],
  hwx_shoes: ['................', '................', '................', '..oooo....oooo..', '.obbbbo..obbbbo.', '.obBBbo..obBBbo.', '.obbbbo..obbbbo.', 'obbbbbooobbbbbbo', 'obbbbbbobbbbbbbo', 'ooooCoooooooCooo', '...oCo.....oCo..', '..oChCo...oChCo.', '...oCo.....oCo..', '....o.......o...', '................', '................']
};
{ const RAW0 = SHL_ICONS.raw; SHL_ICONS.raw = (id) => HWX_ICONS[id] ? { rows: HWX_ICONS[id].map(r => r.slice(0, 16)), palette: Object.assign({}, HWX_ICP), size: 16 } : RAW0(id);
  const HAS0 = SHL_ICONS.has; SHL_ICONS.has = (id) => !!HWX_ICONS[id] || HAS0(id); }

/* ---------- 第 36 批 VF：海內・海外的食材與菜（16×16 圖示）、四種採集點（物件 6700–6703） ---------- */
Object.assign(HWX_ICP, { d: '#2a2a22', D: '#5a5a3a', n: '#2e5a2e', N: '#6aa04a', a: '#c86a1a', A: '#f6a840', v: '#4a3050', V: '#7a5a8a', e: '#8a2a20', E: '#c84a3a' });
Object.assign(HWX_ICONS, {
  hwx_eel: ['................', '...........oo...', '..........oDDo..', '.........oDdko..', '........oDddo...', '.......oDddo....', '......oDddo.....', '.....oDddo......', '....oDddo.......', '...oDddo........', '..oDddo.........', '.oDddo..........', '.oddo...........', '..oo............', '................', '................'],
  hwx_puffer: ['................', '.....o.o.o......', '....oooooooo....', '..o.oAAAAAAoo.o.', '..ooAAyAAyAAAo..', '.oAAAAkAAAAAAAo.', 'o.oAAAAAAAoAyAo.', '.oAyAAAAAAAAAAoo', '.oAAAAAyAAAyAAo.', 'o.oAAWWWWWWAAo.o', '..oAWWWWWWWWAo..', '..ooWWWWWWWWoo..', '....oooooooo....', '....o.o..o.o....', '................', '................'],
  hwx_flyfish: ['................', '................', '......o.........', '.....oLo........', '....oLLLo.......', '...oLLLLLo......', '..ooooooooooo...', '.oLllllllllllo.o', 'okWllllllllllLoL', '.oWWWWWWWWWWWo.o', '..ooooooooooo...', '....oLLLo.......', '.....oLo........', '......o.........', '................', '................'],
  hwx_squid: ['................', '.......oo.......', '......oRRo......', '.....oRRRRo.....', '....oRRWRRRo....', '....oRRRRRRo....', '....oRkRRkRo....', '....oRRRRRRo....', '....oooooooo....', '...oRoRooRoRo...', '...oRoRooRoRo...', '..oRo.oRRo.oRo..', '..oo..oRRo..oo..', '.......oo.......', '................', '................'],
  hwx_bfmeat: ['................', '................', '....ooooooo.....', '...oeEEEEEEo....', '..oeEEEWEEEEo...', '..oEEWWWEEEEEo..', '.oeEEEWEEEEWEo..', '.oeEEEEEEEWWEEo.', '.oeEWEEEEEEWEEo.', '.oeWWWEEEEEEEo..', '..oeWEEEEWEEEo..', '...oeeEEEEEeo...', '....ooooooooo...', '................', '................', '................'],
  hwx_crab: ['................', '..oo........oo..', '.oEEo......oEEo.', '.oEo........oEo.', '..oEo.oooo.oEo..', '...oooEEEEooo...', '....oEEkkEEo....', '..ooEEEEEEEEoo..', '.oEoEEEREEEEoEo.', '..ooEEEEEEEEoo..', '..oEoEEEEEEoEo..', '..o..oooooo..o..', '................', '................', '................', '................'],
  hwx_turtle: ['................', '................', '.....oooooo.....', '....onnnnnno....', '...onNNnnNNno...', '..oneEEEEEEeno..', '..oeEEEWEEEEeo..', '..oeEEEEEEWEeo..', '..oeEWEEEEEEeo..', '..oeEEEEEWEEeo..', '...oeEEEEEEeo...', '....oeeeeeeo....', '.....oooooo.....', '................', '................', '................'],
  hwx_caltrop: ['................', '................', '.o............o.', '.ovo........ovo.', '..oVvo....ovVo..', '...ovvooooovvo..', '....ovVVVVVvo...', '...ovVvvvvvvVo..', '...ovvvVvvvvvo..', '....ovvvvvvvo...', '.....ovvvvvo....', '......ovvvo.....', '.......ovo......', '........o.......', '................', '................'],
  hwx_kelp: ['................', '.....o....o.....', '....oNo..oNo....', '....onNo.onNo...', '...onNo..oNno...', '...oNno.onNo....', '....onNo.oNno...', '....oNno..onNo..', '...onNo...oNno..', '...oNno..onNo...', '....onNo.oNno...', '....oNnooonNo...', '.....onnnnno....', '......ooooo.....', '................', '................'],
  hwx_orange: ['................', '.......oo.......', '......onNo......', '.....onNNNo.....', '....ooooooo.....', '...oaAAAAAAao...', '..oaAAYAAAAAao..', '..oaAYAAAAAAao..', '..oaAAAAAAAAao..', '..oaAAAAAAAAao..', '..oaaAAAAAAaao..', '...oaaaAAaaao...', '....ooooooo.....', '................', '................', '................'],
  hwx_bitter: ['................', '.......o........', '......oNo.......', '..o...oNo...o...', '.oNo.onNno.oNo..', '.onNoonNnooNno..', '..onNoonnoNno...', '...onNNnnNno....', '....onnnnno.....', '.....ooBoo......', '.......oBo......', '.......oBo......', '......ooBoo.....', '.....obbbbbo....', '......ooooo.....', '................'],
  hwx_puffpot: ['................', '....o..o..o.....', '.....o..o..o....', '...oooooooooo...', '..oGGGGGGGGGGo..', '.okyyAyyyyyAyko.', '.okyAAyyNyyyyko.', '.okyyyyyyyAAyko.', '.okkkkkkkkkkkko.', '.okkkkkkkkkkkko.', '..okkkkkkkkkko..', '...okkkkkkkko...', '....oooooooo....', '................', '................', '................'],
  hwx_eelstew: ['................', '.....o...o......', '......o...o.....', '..oooooooooooo..', '.oBBBBBBBBBBBBo.', '.obDDdDDvDDbDbo.', '.obDvDDdDDDvDbo.', '..obDDDDddDDbo..', '..obbbbbbbbbbo..', '...obbbbbbbbo...', '....obbbbbbo....', '.....oooooo.....', '................', '................', '................', '................'],
  hwx_roast: ['................', '................', '..............o.', '.............oc.', '....oooooooooc..', '..ooAAAAAAAAco..', '.oAyyAAAAAAcAAo.', 'okAAAAAAAAcAAAAo', '.oaaaaaaaacaaao.', '..oooooooocooo..', '........oc......', '.......oc.......', '......oc........', '.....oc.........', '....oo..........', '................'],
  hwx_glj: ['................', '................', '................', '...oooooooooo...', '..oWWWWWWWWWWo..', '.okkkkkkkkkkkko.', '.okdkkkkkkkdkko.', '.okkkkdkkkkkkko.', '.oWkkkkkkkkkkWo.', '.oWWkkkkkkkkWWo.', '..oWWWWWWWWWWo..', '...oWWWWWWWWo...', '....oooooooo....', '................', '................', '................']
});
{ const BR1 = buildRoadSprites; buildRoadSprites = function () { BR1(); buildHwxFoodSprites(); }; }
Object.assign(O, { HWX_GN_CALTROP: 6700, HWX_GN_KELP: 6701, HWX_GN_ORANGE: 6702, HWX_GN_BITTER: 6703 });
(function () {
  const d = (id, n) => { ODEF[id] = { n, b: true, s: false, l: 0, t: '' }; };
  d(O.HWX_GN_CALTROP, '水菱'); d(O.HWX_GN_KELP, '海藻'); d(O.HWX_GN_ORANGE, '酸橘樹'); d(O.HWX_GN_BITTER, '苦浴草');
})();
function buildHwxFoodSprites() {
  // 水菱：淺水上一叢菱葉，葉下吊著紫黑的菱角；採過剩幾片葉
  defObj(O.HWX_GN_CALTROP, 16, 14, 2, 1, (g, v) => {
    for (const [x, y] of [[2, 5], [8, 3], [7, 8]]) { R(g, OUT, x, y, 6, 5); R(g, '#3a6a3a', x + 1, y + 1, 4, 3); R(g, '#6aa04a', x + 1, y + 1, 4, 1); }
    if (v) return; for (const [x, y] of [[4, 10], [10, 8]]) { R(g, OUT, x - 1, y, 4, 3); R(g, '#4a3050', x, y + 1, 2, 1); R(g, '#7a5a8a', x, y, 1, 1); }
  });
  // 海藻：礁上一叢綠帶子，隨浪擺；採過只剩根
  defObj(O.HWX_GN_KELP, 16, 14, 2, 1, (g, v) => {
    R(g, OUT, 2, 11, 12, 3); R(g, '#5a5c58', 3, 12, 10, 1);
    if (v) { R(g, '#2e5a2e', 5, 10, 1, 2); R(g, '#2e5a2e', 9, 10, 1, 2); return; }
    for (const x of [4, 7, 10]) for (let y = 2; y < 11; y++) { const s = (y + x) % 3 === 0 ? 1 : 0; R(g, OUT, x + s - 1, y, 3, 1); R(g, y % 2 ? '#6aa04a' : '#2e5a2e', x + s, y, 1, 1); }
  });
  // 酸橘樹：矮樹，綠葉裡掛著幾顆橘；採過只剩葉
  defObj(O.HWX_GN_ORANGE, 16, 14, 2, 1, (g, v) => {
    R(g, OUT, 7, 9, 3, 5); R(g, '#6a4a2a', 8, 10, 1, 4);
    R(g, OUT, 2, 1, 12, 9); R(g, '#2e5a2e', 3, 2, 10, 7); R(g, '#4a8a3a', 3, 2, 8, 3);
    if (v) return; for (const [x, y] of [[4, 4], [9, 3], [7, 6], [11, 6]]) { R(g, '#c86a1a', x, y, 2, 2); R(g, '#f6a840', x, y, 1, 1); }
  });
  // 苦浴草：一叢灰綠的硬草，頂上淡白的小花；採過剩短茬
  defObj(O.HWX_GN_BITTER, 16, 14, 2, 1, (g, v) => {
    if (v) { for (const x of [5, 8, 11]) R(g, '#5a6a4a', x, 11, 1, 2); return; }
    for (const [x, h] of [[4, 8], [6, 10], [8, 9], [10, 11], [12, 7]]) { R(g, OUT, x - 1, 13 - h, 3, h); R(g, '#6a7a5a', x, 13 - h, 1, h); R(g, '#e8e8d8', x, 12 - h, 1, 1); }
  });
}
