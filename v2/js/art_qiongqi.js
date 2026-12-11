'use strict';
/* 第 33 批 SF 窮奇洞（窮奇寨）的畫：火把的橘、木頭的褐、虎皮的黃黑條；雜亂、堆滿東西。
 * 外面：鎮西北郊東坡瞭望點後面的上坡小路、岩壁上的洞口、窮奇旗。物件 3740–3769；地 217。 */
Object.assign(G, { QQ3_ROCK: 217 });
Object.assign(GC, { [G.QQ3_ROCK]: '#5a4a3c' });
Object.assign(O, { QQ3_WALL: 3740, QQ3_EXIT: 3741, QQ3_MOUTH: 3742, QQ3_THRONE: 3743, QQ3_MURAL: 3744, QQ3_TORCH: 3745, QQ3_CASK: 3746, QQ3_LOOT: 3747,
  QQ3_BARS: 3748, QQ3_DICE: 3749, QQ3_TABLE: 3750, QQ3_VAULT: 3751, QQ3_FLAG: 3752, QQ3_BENCH: 3753, QQ3_FIRE: 3754, QQ3_STRAW: 3755, QQ3_CRAG: 3756 });
(function () {
  const d = (id, n, b, l, t, mini, s) => { ODEF[id] = { n, b: !!b, s: !!s, l: l || 0, t: t || '' }; if (mini) ODEF[id].mini = mini; };
  d(O.QQ3_WALL, '岩壁', 1, 0, '', '#1a1410', 1);
  d(O.QQ3_EXIT, '洞口', 1, 0, '', '#e8c45a');
  d(O.QQ3_MOUTH, '窮奇洞', 1, 0, '', '#e0a030');
  d(O.QQ3_THRONE, '虎皮椅', 1, 0, '一張大木椅，鋪著整張虎皮，虎頭垂在扶手上。', '#e0a030');
  d(O.QQ3_MURAL, '窮奇大畫', 1, 0, '', '#c8783a');
  d(O.QQ3_TORCH, '火把', 1, 3, '插在岩縫裡的火把，油煙把洞頂燻得漆黑。', '#f6b23c');
  d(O.QQ3_CASK, '酒桶', 1, 0, '一人高的酒桶，桶上用炭寫著「燒」。旁邊的地是濕的，一股酒氣。', '#8a5a32');
  d(O.QQ3_LOOT, '贓物堆', 1, 0, '箱子、布匹、鍋子、一副馬鞍，堆得比人高。箱子上的封條全被撕了。', '#a87a4a');
  d(O.QQ3_BARS, '牢柵', 1, 0, '粗木柵用鐵鏈鎖著，裡頭鋪著爛草。', '#4a3a2a');
  d(O.QQ3_DICE, '賭桌', 1, 0, '', '#8a5a32');
  d(O.QQ3_TABLE, '長桌', 1, 0, '長條木桌上一片狼藉：啃了一半的羊腿、倒著的碗、一把插在桌上的刀。', '#6a4a2e');
  d(O.QQ3_VAULT, '贓物庫的門', 1, 0, '', '#e0a030');
  d(O.QQ3_FLAG, '窮奇旗', 1, 0, '黑底的大旗，畫著一顆生翅膀的虎頭。旗角被火燎過。', '#e0a030');
  d(O.QQ3_BENCH, '石灰案', 1, 0, '', '#d8d4c8');
  d(O.QQ3_FIRE, '火塘', 1, 3, '石頭圍的火塘，上頭吊著一鍋肉，咕嘟咕嘟地滾。', '#f6b23c');
  d(O.QQ3_STRAW, '草鋪', 0, 0, '一片爛草鋪，散著幾件破襖、一隻空酒碗。');
  d(O.QQ3_CRAG, '岩壁', 1, 0, '黃褐的岩壁，岩縫裡長著幾叢枯草。', '#6a5238');
})();

/* ---------- 地與牆：洞底的褐土、碎石，木台用現成的木地板；岩壁是一塊一塊的黃褐石頭 ---------- */
const QQ3C = { rock: ['#5a4a3c', '#64523f', '#4e4034', '#6a5844'], pebble: '#8a7a64', top: ['#2e2620', '#3a3028', '#241e18'], face: ['#6a5644', '#5a4838', '#7a6450', '#4a3a2e'] };
function qq3Ground(g) {
  sflPaint(g, { wall: O.QQ3_WALL, void: '#0c0a08',
    floor: {
      [G.QQ3_ROCK]: (g, px, py, tx, ty) => {
        for (let j = 0; j < 16; j += 2) for (let i = 0; i < 16; i += 2) { const n = vnoise((px + i) / 6, (py + j) / 6, 2301); R(g, QQ3C.rock[Math.min(3, (n * 4) | 0)], px + i, py + j, 2, 2); }
        for (let i = 0; i < 3; i++) if (h2(tx, ty, 2302 + i) < .4) { const x = px + 1 + (h2(tx, ty, 2310 + i) * 13 | 0), y = py + 1 + (h2(tx, ty, 2320 + i) * 13 | 0); R(g, QQ3C.pebble, x, y, 2, 1); R(g, '#3a2e24', x, y + 1, 2, 1); }
        if (h2(tx, ty, 2330) < .06) { R(g, '#d8d0b8', px + 5, py + 8, 4, 1); R(g, '#d8d0b8', px + 4, py + 7, 1, 3); }   // 啃過的骨頭
        if (h2(tx, ty, 2331) < .05) R(g, 'rgba(120,70,30,.35)', px + 3, py + 4, 8, 5);   // 灑出來的酒
      }
    },
    top: (g, px, py, tx, ty) => {
      for (let j = 0; j < 16; j += 4) for (let i = 0; i < 16; i += 4) R(g, QQ3C.top[(h2(tx * 4 + i, ty * 4 + j, 2340) * 3) | 0], px + i, py + j, 4, 4);
    },
    face: (g, px, py, tx, ty) => {   // 南面：一塊一塊的石頭，岩縫裡的黑影，底下一圈碎石
      for (let j = 0; j < 14; j += 4) for (let i = -((j >> 2) % 2) * 3; i < 16; i += 6) { const x = Math.max(0, i), w = Math.min(16, i + 6) - x; R(g, QQ3C.face[(h2(tx * 4 + (i + 3), ty * 4 + j, 2341) * 4) | 0], px + x, py + j, w, 4); R(g, '#3a2e24', px + x, py + j + 3, w, 1); if (i >= 0) R(g, '#3a2e24', px + i, py + j, 1, 4); }
      R(g, '#2a2018', px, py + 14, 16, 2); if (h2(tx, ty, 2342) < .3) R(g, '#8a7a64', px + 4, py + 14, 3, 1);
    }
  });
}

/* ---------- 物件 ---------- */
function buildQq3Sprites() {
  const sh = (g, x, y, w) => { R(g, 'rgba(10,8,4,.26)', x + 1, y, w - 2, 1); R(g, 'rgba(10,8,4,.32)', x, y + 1, w, 1); };
  const WD = '#6a4a2e', WD2 = '#8a6a44', WD3 = '#4a3220', TY = '#e0a030', TK = '#1a1410';
  // 洞口（裡面看）：一道岩縫外頭是天光
  defObj(O.QQ3_EXIT, 32, 26, 1, 1, (g) => {
    R(g, OUT, 3, 2, 26, 24); for (let y = 3; y < 26; y++) { const w = Math.round(11 - Math.abs(y - 16) * .35); R(g, y < 8 ? '#e8e0c8' : '#c8bc98', 16 - w, y, w * 2, 1); }
    R(g, '#8a7a5a', 5, 20, 22, 6); R(g, '#e8c45a', 13, 23, 6, 2);
  });
  OBJSPR[O.QQ3_EXIT].ox = 0;
  // 洞口（外面看）：寬兩格；黃褐岩壁上一個黑洞，洞頂橫一根木樑掛著獸骨，旁邊插一支火把
  defObj(O.QQ3_MOUTH, 32, 34, 1, 2, (g, v, f) => {
    R(g, OUT, 0, 6, 32, 28); for (let y = 7; y < 34; y++) for (let x = 1; x < 31; x++) R(g, QQ3C.face[(h2(x >> 2, y >> 2, 2350) * 4) | 0], x, y, 1, 1);
    for (let y = 12; y < 34; y++) { const w = Math.round(Math.sqrt(Math.max(0, 1 - ((y - 34) / 22) ** 2)) * 10); R(g, '#0c0a08', 16 - w, y, w * 2, 1); }
    R(g, OUT, 3, 10, 26, 4); R(g, WD, 4, 11, 24, 2); R(g, WD2, 4, 11, 24, 1);
    for (const x of [9, 16, 22]) { R(g, '#5a4030', x, 13, 1, 3); R(g, '#e0d8c0', x - 1, 16, 3, 3); R(g, TK, x, 17, 1, 1); }
    R(g, OUT, 27, 14, 3, 18); R(g, '#5a4030', 28, 15, 1, 16); flame(g, 27, 15, f, 0);
  });
  OBJSPR[O.QQ3_MOUTH].ox = 0;
  // 虎皮椅：寬兩格；大木椅鋪整張虎皮，虎頭垂在扶手上
  defObj(O.QQ3_THRONE, 32, 30, 1, 1, (g) => {
    sh(g, 3, 28, 26); R(g, OUT, 4, 0, 24, 28); R(g, WD, 5, 1, 22, 26); R(g, WD2, 5, 1, 22, 1);
    for (let y = 4; y < 26; y++) for (let x = 7; x < 25; x++) R(g, ((x + Math.round(Math.sin(y / 3) * 2)) % 5 < 2) ? TK : TY, x, y, 1, 1);
    R(g, OUT, 1, 14, 9, 9); R(g, TY, 2, 15, 7, 7); R(g, TK, 3, 16, 1, 1); R(g, TK, 7, 16, 1, 1); R(g, '#f0ece0', 3, 20, 1, 2); R(g, '#f0ece0', 7, 20, 1, 2); R(g, TK, 4, 18, 3, 1);
  });
  OBJSPR[O.QQ3_THRONE].ox = 0;
  // 窮奇大畫：寬三格，掛在岩壁上；一頭生翅的猛虎，張口撲人
  defObj(O.QQ3_MURAL, 48, 32, 1, 1, (g) => {
    R(g, OUT, 1, 0, 46, 30); R(g, '#d8c8a0', 2, 1, 44, 28); R(g, '#c8b48a', 2, 26, 44, 3); R(g, WD3, 0, 0, 48, 2); R(g, WD3, 0, 29, 48, 2);
    PX(g, ['..........nnnn.................', '.......nnnbbbbn..........nn....', '.....nnbbbbbbbbn.......nnbbn...', '...nnbbbbbbbbbbbn....nnbbbbn...', '..nbbbbbbbbbbbbbbnnnnbbbbbn....', '..nnnnnnbbbbbbbbbbbbbbbbbn.....',
      '.......nnyyyyyyyyyyyyyyyy......', '......nyyKyyKyyyKyyyKyyyyyy....', '.....yyKyyyKyyyKyyyKyyyyyyyyy..', '....yyyyyyyyyyyyyyyyyyyyyeyKyy.', '....yKyyyyKyyyyyKyyyyyyyyyyyyyy', '...yyyyKyyyyyKyyyyyyyyyyyyWkWWy',
      '...yy.yyy....yyy.....yyyy.Wkk..', '..yy..yy......yy.....yy..yy....', '..K...K........K......K...K....'], { n: '#3a2414', b: '#8a5a32', y: TY, K: TK, e: '#f6e070', W: '#f0ece0', k: '#8a1a10' }, 8, 6);
  });
  OBJSPR[O.QQ3_MURAL].ox = 0;
  // 火把：插在岩縫的火把，三格火光
  defObj(O.QQ3_TORCH, 16, 26, 1, 3, (g, v, f) => { R(g, OUT, 6, 10, 4, 15); R(g, '#5a4030', 7, 11, 2, 13); R(g, '#3a2a1e', 6, 9, 4, 2); flame(g, 6, 10, f % 2, 1); if (f === 2) R(g, '#fff1b0', 8, 2, 1, 1); });
  // 酒桶：大酒桶，鐵箍，桶上炭寫「燒」
  defObj(O.QQ3_CASK, 16, 24, 2, 1, (g, v) => {
    sh(g, 1, 22, 14); R(g, OUT, 1, 3, 14, 20); R(g, '#8a5a32', 2, 4, 12, 18); R(g, '#a87a4a', 2, 4, 3, 18); R(g, '#6a4220', 11, 4, 3, 18);
    for (const y of [6, 19]) R(g, '#4a4a50', 1, y, 14, 2); R(g, '#5a3a22', 3, 3, 10, 2);
    if (!v) PX(g, ['k.k', '.k.', 'kkk', '.k.'], { k: TK }, 6, 10); else { R(g, OUT, 6, 22, 4, 2); R(g, 'rgba(120,70,30,.6)', 4, 22, 8, 2); }
  });
  // 贓物堆：箱子、布匹、鍋、馬鞍堆成一堆
  defObj(O.QQ3_LOOT, 16, 24, 2, 1, (g, v) => {
    sh(g, 0, 22, 16); R(g, OUT, 0, 12, 10, 11); R(g, '#a87a4a', 1, 13, 8, 9); R(g, '#c89a5a', 1, 13, 8, 1); R(g, '#5a3a22', 1, 17, 8, 1);
    R(g, OUT, 7, 6, 9, 8); R(g, v ? '#3a5a8a' : '#8a3a2a', 8, 7, 7, 6); R(g, '#e0c860', 8, 9, 7, 1);
    R(g, OUT, 9, 15, 7, 8); R(g, '#4a4a50', 10, 16, 5, 6); R(g, '#6a6a72', 10, 16, 5, 1);
    R(g, OUT, 2, 4, 7, 9); R(g, '#7a5a32', 3, 5, 5, 7); R(g, '#e0c860', 5, 7, 1, 2);
  });
  // 牢柵：粗木柵，一道鐵鏈
  defObj(O.QQ3_BARS, 16, 28, 1, 1, (g) => {
    for (const x of [0, 5, 10, 14]) { R(g, OUT, x, 2, 3, 26); R(g, WD, x + 1, 3, 1, 24); }
    R(g, OUT, 0, 5, 16, 3); R(g, WD3, 0, 6, 16, 1); R(g, OUT, 0, 20, 16, 3); R(g, WD3, 0, 21, 16, 1);
    for (let x = 1; x < 15; x += 2) R(g, '#8a8a92', x, 13 + (x % 4 ? 1 : 0), 2, 1);
  });
  // 賭桌：寬兩格；圓木桌上一只大碗、三顆骰子、一堆銅錢
  defObj(O.QQ3_DICE, 32, 22, 1, 2, (g, v, f) => {
    sh(g, 2, 20, 28); for (let y = 4; y < 18; y++) { const w = Math.round(Math.sqrt(1 - ((y - 11) / 7.5) ** 2) * 14); R(g, OUT, 16 - w - 1, y, w * 2 + 2, 1); R(g, y < 6 ? WD2 : WD, 16 - w, y, w * 2, 1); }
    R(g, OUT, 7, 6, 10, 7); R(g, '#d8d0c0', 8, 7, 8, 5); R(g, '#3a3040', 9, 8, 6, 3);
    for (const [x, y] of [[19, 8], [22, 10], [20, 12]]) { R(g, OUT, x - 1 + f, y - 1, 4, 4); R(g, '#f0ece0', x + f, y, 2, 2); R(g, '#b5382c', x + f, y, 1, 1); }
    for (let i = 0; i < 6; i++) R(g, '#c9a24a', 8 + i * 2, 14 - (i % 2), 2, 1);
  });
  OBJSPR[O.QQ3_DICE].ox = 0;
  // 長桌：寬兩格；羊腿、倒著的碗、插在桌上的刀
  defObj(O.QQ3_TABLE, 32, 20, 1, 1, (g) => {
    sh(g, 1, 18, 30); R(g, OUT, 1, 6, 30, 9); R(g, WD, 2, 7, 28, 7); R(g, WD2, 2, 7, 28, 1); R(g, WD3, 3, 14, 2, 5); R(g, WD3, 27, 14, 2, 5);
    R(g, OUT, 4, 3, 9, 6); R(g, '#a85a30', 5, 4, 7, 4); R(g, '#e0d8c0', 11, 5, 3, 2);
    R(g, OUT, 16, 6, 5, 4); R(g, '#c8b898', 17, 7, 3, 2); R(g, OUT, 23, 0, 3, 10); R(g, '#c3c7d4', 24, 1, 1, 7); R(g, '#5a3a22', 23, 8, 3, 2);
  });
  OBJSPR[O.QQ3_TABLE].ox = 0;
  // 贓物庫的門：木柵門，掛一把大鐵鎖，門上釘一塊虎皮
  defObj(O.QQ3_VAULT, 16, 30, 1, 1, (g) => {
    R(g, OUT, 0, 0, 16, 30); R(g, WD, 1, 1, 14, 28); for (const x of [4, 8, 12]) R(g, WD3, x, 1, 1, 28); R(g, WD3, 1, 6, 14, 2); R(g, WD3, 1, 22, 14, 2);
    for (let y = 9; y < 19; y++) for (let x = 3; x < 13; x++) R(g, (x + y) % 4 < 2 ? TY : TK, x, y, 1, 1);
    R(g, OUT, 6, 18, 5, 6); R(g, '#6a6a72', 7, 19, 3, 4); R(g, '#8a8a92', 7, 17, 3, 2);
  });
  // 窮奇旗：竹竿上一面黑旗，畫著徽記；兩格飄
  defObj(O.QQ3_FLAG, 16, 38, 1, 2, (g, v, f) => {
    sh(g, 0, 36, 6); R(g, OUT, 0, 1, 3, 36); R(g, '#8a7a4a', 1, 2, 1, 34);
    for (let y = 2; y < 21; y++) { const s = Math.round(Math.sin(y / 4 + f * 1.5) * .8); R(g, OUT, 2, y, 14 + s, 1); R(g, '#1e1a1a', 3, y, 12 + s, 1); }
    PX(g, SFL_EMB.qiongqi[0].slice(1, 13).map(r => r.slice(2, 14)), SFL_EMB.qiongqi[1], 3, 5);
  });
  // 石灰案：寬兩格；木案上一袋袋石灰、一疊油紙、一捆麻繩
  defObj(O.QQ3_BENCH, 32, 20, 1, 1, (g) => {
    sh(g, 1, 18, 30); R(g, OUT, 1, 8, 30, 7); R(g, WD, 2, 9, 28, 5); R(g, WD2, 2, 9, 28, 1); R(g, WD3, 3, 14, 2, 5); R(g, WD3, 27, 14, 2, 5);
    for (const x of [4, 10]) { R(g, OUT, x, 1, 6, 9); R(g, '#d8d4c8', x + 1, 2, 4, 7); R(g, '#a8a498', x + 1, 2, 4, 1); }
    R(g, OUT, 17, 5, 7, 5); R(g, '#c8a86a', 18, 6, 5, 3); R(g, OUT, 25, 3, 5, 6); R(g, '#a8844a', 26, 4, 3, 4); R(g, 'rgba(240,240,230,.6)', 5, 15, 8, 2);
  });
  OBJSPR[O.QQ3_BENCH].ox = 0;
  // 火塘：石頭圍一圈，火上吊著一鍋肉
  defObj(O.QQ3_FIRE, 16, 26, 1, 3, (g, v, f) => {
    for (const [x, y] of [[1, 20], [5, 22], [10, 22], [13, 19]]) { R(g, OUT, x, y, 4, 4); R(g, '#7a6a5a', x + 1, y + 1, 2, 2); }
    flame(g, 6, 21, f % 2, 1); R(g, OUT, 2, 2, 1, 12); R(g, OUT, 13, 2, 1, 12); R(g, OUT, 2, 2, 12, 1);
    R(g, OUT, 4, 9, 8, 6); R(g, '#3a3436', 5, 10, 6, 4); R(g, '#a85a30', 5, 10, 6, 1); for (let i = 0; i < 2; i++) R(g, 'rgba(230,230,220,.5)', 6 + i * 3 + (f % 2), 6 - i - (f >> 1), 1, 2);
  });
  // 草鋪：一片爛草，散著破襖
  defObj(O.QQ3_STRAW, 16, 16, 2, 1, (g, v) => {
    for (let i = 0; i < 40; i++) R(g, ['#b8a060', '#a08848', '#8a7438'][i % 3], 1 + (h2(i, v, 2360) * 13 | 0), 3 + (h2(i, v, 2361) * 11 | 0), 3, 1);
    R(g, v ? '#5a4a6a' : '#6a3a2a', 5, 6, 6, 4); R(g, 'rgba(10,8,4,.3)', 5, 10, 6, 1);
  });
  // 外面的岩壁（鎮西北郊東坡）：一塊塊黃褐的石頭
  defObj(O.QQ3_CRAG, 16, 22, 2, 1, (g, v) => {
    R(g, OUT, 0, 2, 16, 20); for (let y = 3; y < 21; y++) for (let x = 1; x < 15; x++) R(g, QQ3C.face[(h2((x >> 2) + v, y >> 2, 2362) * 4) | 0], x, y, 1, 1);
    R(g, '#8a7a5a', 1, 3, 14, 2); R(g, '#3a2e24', 5 + v * 3, 8, 1, 8); if (v) R(g, '#7a8a4a', 11, 4, 3, 2);
  });
}
{ const BR0 = buildRoadSprites; buildRoadSprites = function () { BR0(); buildQq3Sprites(); }; }

/* ---------- 物品圖示 ---------- */
Object.assign(ICON_FIX, {
  // 買路牌：一塊黑木牌，燒著窮奇寨的虎頭印，繫一條紅繩
  qq3_pass: ['.....r..........', '....r.r.........', '.....r..........', '...nnnnnnnnn....', '..n111111111n...', '..n1y1yyy1y1n...', '..n1yyyyyyy1n...', '..n1y0yyy0y1n...', '..n1yyyyyyy1n...', '..n11yWWWy11n...', '..n111yyy111n...', '..n111111111n...', '..n111111111n...', '...nnnnnnnnn....', '................', '................'],
  // 窮奇燒：一只大陶罈，紅紙上一個黑字
  qq3_wine: ['................', '.....bbbbbb.....', '....nBBBBBBn....', '.....nnnnnn.....', '....neeeeeen....', '...neeeeeeeen...', '..neerrrrrreen..', '..neer0rr0reen..', '..neerr00rreen..', '..neer0rr0reen..', '..neerrrrrreen..', '...neeeeeeeen...', '....neeeeeen....', '.....nnnnnn.....', '................', '................'],
  // 石灰包：油紙包著一團石灰，麻繩紮口，漏出一點白粉
  qq3_lime: ['................', '.......tt.......', '......t..t......', '.......tt.......', '.....aaWWaa.....', '....aWWWWWWa....', '...aWWWwWWWWa...', '...aWwWWWwWWa...', '...aWWWWWWWwa...', '...aWWwWWWWWa...', '....aWWWWwWa....', '.....aaaaaa.....', '..W.......W.....', '...W..W.....W...', '................', '................'],
  // 白虎軍糧包：麻袋，印著白虎軍的白字號
  qq3_grain: ['................', '......tttt......', '.....t....t.....', '......bbbb......', '....bBBBBBBb....', '...bBBBBBBBBb...', '...bBWWWWWWBb...', '...bBW5WW5WBb...', '...bBWWWWWWBb...', '...bBWW55WWBb...', '...bBWWWWWWBb...', '...bBBBBBBBBb...', '....bbbbbbbb....', '................', '................', '................'],
  // 天星貨包：藍布包，金星封記
  qq3_goods: ['................', '................', '...uuuuuuuuuu...', '..usssssssssssu.', '..usSsssssssssu.', '..ussssyYysssu..', '..usssyYYYysssu.', '..ussssyYysssu..', '..usSsssysssssu.', '..usssssssssssu.', '..uzzzzzzzzzzzu.', '...uuuuuuuuuuu..', '................', '................', '................', '................']
});
