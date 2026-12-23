'use strict';
/* V2-SB 大事件三件（春汛、旱年、獸王出山）的畫法（俯視、左上受光、不畫屋頂；照 art_evt.js 的筆法）。物件 1170–1184：
 * 1170 沙包堤、1171 沙包堆、1172 木筏、1173 淤泥、1174 泡水的家當、1175 斷橋、1176 水桶、1177 新井工地（變體 1＝挖好的井）、1178 水缸、
 * 1179 祈雨壇、1180 運水車、1181 熱症病人、1182 大腳印、1183 獸王的巢、1184 空營的軍需箱。
 * 獸王「山君」的立繪是 BEAST.bk_king（16×16，地圖上與頭像共用）。
 * 光影前的特效（evt_flood.js 的 EV2_FX 叫）：淹水的水面（人站在水裡只蓋腳）、乾裂的地與枯黃的草、河床露出、城牆上的兵、被困的人腳下的屋脊。 */
Object.assign(O, { EV2_BAG: 1170, EV2_PILE: 1171, EV2_RAFT: 1172, EV2_MUD: 1173, EV2_GOODS: 1174, EV2_BROKE: 1175, EV2_BUCKET: 1176, EV2_DIG: 1177,
  EV2_JAR: 1178, EV2_ALTAR: 1179, EV2_WCART: 1180, EV2_COT: 1181, EV2_PAW: 1182, EV2_NEST: 1183, EV2_CBOX: 1184 });
ODEF[O.EV2_BAG] = { n: '沙包堤', b: true, s: false, l: 0, t: '麻袋裝滿河沙，一層壓一層疊成矮堤。' };
ODEF[O.EV2_PILE] = { n: '沙包堆', b: true, s: false, l: 0, t: '一堆裝好的沙包，旁邊插著兩把鏟子。' };
ODEF[O.EV2_RAFT] = { n: '木筏', b: true, s: false, l: 0, t: '幾根圓木用麻繩綁成的筏子，擱著一根撐篙。' };
ODEF[O.EV2_MUD] = { n: '淤泥', b: true, s: false, l: 0, t: '水退了留下的一灘爛泥，夾著樹枝和碎瓦。' };
ODEF[O.EV2_GOODS] = { n: '泡水的家當', b: true, s: false, l: 0, t: '一口木箱泡在水裡，箱蓋被水頂開了一條縫。' };
ODEF[O.EV2_BROKE] = { n: '斷橋', b: true, s: false, l: 0, t: '橋面被水沖垮了一段，底下是翻著黃浪的河。' };
ODEF[O.EV2_BUCKET] = { n: '水桶', b: false, s: false, l: 0, t: '排隊打水的人放在地上占位的木桶。' };
ODEF[O.EV2_DIG] = { n: '新井工地', b: true, s: false, l: 0, t: '地上挖開一個圓坑，架著轆轤。' };
ODEF[O.EV2_JAR] = { n: '水缸', b: true, s: false, l: 0, t: '人家門口的大水缸，蓋著木蓋。' };
ODEF[O.EV2_ALTAR] = { n: '祈雨壇', b: true, s: false, l: 0, t: '供桌上擺著一碗清水、柳枝，插著一面黑旗。' };
ODEF[O.EV2_WCART] = { n: '運水車', b: true, s: false, l: 0, t: '板車上綁著三個大木桶，停在河邊。' };
ODEF[O.EV2_COT] = { n: '中暑的人', b: true, s: false, l: 0, t: '躺在草蓆上，額頭蓋著濕布。' };
ODEF[O.EV2_PAW] = { n: '大腳印', b: false, s: false, l: 0, t: '比臉盆還大的獸爪印，深深陷進土裡。' };
ODEF[O.EV2_NEST] = { n: '獸王的巢', b: true, s: false, l: 0, t: '亂石間一個黑洞，洞口堆著啃剩的骨頭。' };
ODEF[O.EV2_CBOX] = { n: '軍需箱', b: true, s: false, l: 0, t: '釘著破曉營火印的木箱。' };

function buildEv2Sprites() {
  const sh = (g, x, y, w) => R(g, 'rgba(20,16,30,.24)', x, y, w, 2);
  const sack = (g, x, y, c) => { R(g, OUT, x, y, 7, 4); R(g, c || '#a89060', x + 1, y + 1, 5, 2); R(g, '#c9b78a', x + 1, y + 1, 4, 1); R(g, '#7a6440', x + 5, y + 2, 1, 1); };
  defObj(O.EV2_BAG, 16, 12, 1, 1, (g) => { sh(g, 0, 10, 16); sack(g, 0, 6); sack(g, 7, 6, '#9a8456'); sack(g, 3, 2, '#b09a68'); sack(g, 9, 2); });
  defObj(O.EV2_PILE, 16, 18, 1, 1, (g) => {
    sh(g, 0, 16, 16); sack(g, 0, 12); sack(g, 8, 12, '#9a8456'); sack(g, 2, 8, '#b09a68'); sack(g, 8, 8); sack(g, 5, 4, '#a89060');
    R(g, OUT, 13, 0, 2, 9); R(g, '#8a5c34', 13, 1, 1, 7); R(g, OUT, 12, 8, 4, 3); R(g, '#9aa0aa', 13, 9, 2, 1);   // 插著的鏟子
  });
  defObj(O.EV2_RAFT, 16, 14, 1, 2, (g, v, f) => {
    const y = f; R(g, 'rgba(20,40,60,.35)', 0, 11 + y, 16, 2);
    for (let i = 0; i < 4; i++) { R(g, OUT, 0, 2 + y + i * 3, 16, 3); R(g, '#8a5c34', 1, 3 + y + i * 3, 14, 1); R(g, '#6b4424', 1, 4 + y + i * 3, 14, 1); }
    R(g, '#c9a070', 3, 2 + y, 1, 12); R(g, '#c9a070', 12, 2 + y, 1, 12);   // 綁的麻繩
    R(g, OUT, 1, 1 + y, 14, 2); R(g, '#a87446', 2, 1 + y, 12, 1);   // 撐篙
  });
  defObj(O.EV2_MUD, 16, 12, 2, 1, (g, v) => {
    blob(g, 8, 7, 7, 4, 1170 + v, ['#2e241a', '#4a3a28', '#5e4a32', '#76603e']);
    R(g, '#6b4424', 3 + v * 4, 4, 6, 1); R(g, '#6b4424', 5 + v * 4, 3, 1, 1); R(g, '#8a7e70', 10 - v * 5, 6, 2, 1); R(g, '#9aa8b8', 4, 9, 3, 1);   // 樹枝、碎瓦、水光
  });
  defObj(O.EV2_GOODS, 16, 14, 1, 2, DDD.EV2_GOODS);
  defObj(O.EV2_BROKE, 16, 16, 2, 2, (g, v, f) => {
    R(g, '#5a5440', 0, 0, 16, 16); R(g, '#6e664a', 0, 0, 16, 5);   // 翻黃浪的河面
    for (let i = 0; i < 4; i++) { R(g, '#e8e4d8', (i * 5 + f * 3) % 13, 2 + i * 4, 3, 1); R(g, '#a89a70', (i * 7 + 5 - f * 2 + 16) % 13, 4 + i * 4, 4, 1); }
    if (v === 0) { R(g, OUT, 0, 0, 6, 16); R(g, '#7a7468', 0, 0, 5, 16); R(g, '#9a9488', 0, 0, 5, 1); for (const y of [3, 9, 14]) R(g, OUT, 4 + (y % 2), y, 3, 2); R(g, OUT, 5, 6, 6, 3); R(g, '#8a5c34', 5, 7, 5, 1); }   // 斷口的石板（參差的邊）、懸著的木樑
    else { R(g, OUT, 10, 0, 6, 16); R(g, '#7a7468', 11, 0, 5, 16); R(g, '#9a9488', 11, 0, 5, 1); for (const y of [2, 8, 13]) R(g, OUT, 9 - (y % 2), y, 3, 2); R(g, OUT, 4, 10, 6, 3); R(g, '#8a5c34', 5, 11, 5, 1); }
  });
  defObj(O.EV2_BUCKET, 16, 12, 1, 1, (g) => {
    sh(g, 3, 10, 10); R(g, OUT, 4, 2, 8, 9); R(g, '#8a5c34', 5, 3, 6, 7); R(g, '#a87446', 5, 3, 2, 7); R(g, '#4a3a2a', 5, 5, 6, 1); R(g, '#4a3a2a', 5, 8, 6, 1);
    R(g, '#3a4a5a', 5, 3, 6, 1); R(g, OUT, 3, 0, 10, 1); R(g, OUT, 3, 0, 1, 3); R(g, OUT, 12, 0, 1, 3);   // 桶底一點點水、提把
  });
  defObj(O.EV2_DIG, 16, 18, 2, 1, (g, v) => {
    sh(g, 0, 16, 16);
    if (v) { R(g, OUT, 2, 7, 12, 10); R(g, '#8a8a8a', 3, 8, 10, 8); R(g, '#a8a8a8', 3, 8, 10, 1); R(g, '#24323e', 5, 10, 6, 4); R(g, '#3a5a72', 6, 11, 3, 1); }   // 砌好的井欄、井裡有水
    else { blob(g, 8, 13, 7, 4, 1177, ['#2e241e', '#4a3a2e', '#5e4a3a', '#76604a']); R(g, '#140f0c', 5, 11, 6, 4); R(g, '#76604a', 12, 9, 3, 2); }   // 圓坑、翻出來的土
    R(g, OUT, 1, 1, 2, 12); R(g, OUT, 13, 1, 2, 12); R(g, '#8a5c34', 1, 2, 1, 10); R(g, '#8a5c34', 13, 2, 1, 10);   // 轆轤架
    R(g, OUT, 1, 2, 14, 3); R(g, '#a87446', 2, 3, 12, 1); R(g, '#c9a070', 7, 5, 1, v ? 6 : 8);   // 橫樑、吊繩
  });
  defObj(O.EV2_JAR, 16, 16, 1, 1, DDD.EV2_JAR);
  defObj(O.EV2_ALTAR, 16, 26, 1, 2, (g, v, f) => {
    sh(g, 0, 23, 16); R(g, OUT, 0, 13, 16, 10); R(g, '#5a4a3a', 1, 14, 14, 8); R(g, '#7a6a52', 1, 14, 14, 1); R(g, '#2a2622', 1, 17, 14, 5); R(g, '#e6dfcf', 6, 18, 4, 1);
    R(g, OUT, 3, 10, 5, 4); R(g, '#e6dfcf', 4, 11, 3, 2); R(g, '#5a8ac8', 4, 11, 3, 1);   // 一碗清水
    R(g, '#5a8a4a', 10, 9, 1, 5); R(g, '#7aa85a', 9, 9, 3, 1); R(g, '#7aa85a', 11, 11, 2, 1);   // 柳枝
    R(g, OUT, 14, 0, 1, 14); R(g, OUT, 8 + f, 1, 6, 6); R(g, '#2a2a32', 9 + f, 2, 5, 4); R(g, '#e6dfcf', 10 + f, 3, 2, 1);   // 黑旗
  });
  defObj(O.EV2_WCART, 16, 18, 1, 1, DDD.EV2_WCART);
  defObj(O.EV2_COT, 16, 12, 1, 1, (g) => {
    sh(g, 0, 10, 16); R(g, OUT, 0, 2, 16, 9); R(g, '#a89060', 1, 3, 14, 7); for (let y = 4; y < 10; y += 2) R(g, '#8a7448', 1, y, 14, 1);
    R(g, OUT, 1, 3, 5, 6); R(g, '#d8a07a', 2, 4, 3, 4); R(g, '#e8e4d8', 2, 4, 3, 1);   // 頭、額上的濕布
    R(g, OUT, 6, 3, 9, 6); R(g, '#6a7a8a', 7, 4, 7, 4); R(g, '#8a9aaa', 7, 4, 7, 1);   // 身上蓋的單衣
  });
  defObj(O.EV2_PAW, 16, 16, 2, 1, (g, v) => {
    const c = 'rgba(40,28,20,.55)', d = 'rgba(30,20,14,.7)', m = v ? 1 : 0;
    R(g, c, 4 + m, 8, 8, 6); R(g, d, 5 + m, 9, 6, 4); R(g, c, 3 + m, 6, 2, 3);   // 掌墊
    for (const [x, y] of [[3, 2], [6, 0], [9, 0], [12, 2]]) { R(g, c, x + m, y + 1, 3, 4); R(g, d, x + m, y, 1, 2); }   // 四個趾頭與爪痕
  });
  defObj(O.EV2_NEST, 16, 22, 1, 1, (g) => {
    sh(g, 0, 20, 16);
    blob(g, 8, 13, 8, 8, 1183, ['#2e2a28', '#4a4440', '#6a625a', '#8a8278']);
    R(g, '#0c0a0a', 4, 11, 8, 8); R(g, '#0c0a0a', 5, 10, 6, 1); R(g, '#1a1412', 4, 18, 8, 1);   // 洞口
    R(g, '#c8bfa8', 2, 19, 3, 1); R(g, '#c8bfa8', 3, 18, 1, 3); R(g, '#e6dfcf', 11, 19, 4, 1); R(g, '#e6dfcf', 13, 18, 1, 1);   // 骨頭
    R(g, '#8a3a2a', 7, 20, 2, 1);
  });
  defObj(O.EV2_CBOX, 16, 14, 1, 1, (g) => {
    sh(g, 1, 12, 14); R(g, OUT, 1, 2, 14, 11); R(g, '#6b5a3a', 2, 3, 12, 9); R(g, '#8a7650', 2, 3, 12, 2); R(g, '#4a3e28', 2, 8, 12, 1);
    R(g, '#2a2420', 6, 5, 4, 3); R(g, '#b03a3a', 7, 6, 2, 1);   // 火印
  });
}

/* ---------- 獸王「山君」：灰黑斑紋的大貓，額上一道白（BEAST 色盤：o 外框、a 身、A 暗、w 白、y 黃、r 紅） ---------- */
Object.assign(BEAST, {
  bk_king: [
    '................',
    '..oo.......oo...',
    '.oaAo.....oAao..',
    '.oaaooooooooao..',
    '..oawwaaaaaAo...',
    '..oayoaaaoyAo...',
    '..oaaaaaaaaAo...',
    '...oaarrraAo....',
    '..oooaawaaoooo..',
    '.oaAaaaaaaaaAAo.',
    'oaAaAaaAaaAaaAAo',
    'oaaaAaaAaaAaaAAo',
    'oaAaaaaaaaaaAAo.',
    '.oaao.oaao.oaao.',
    '.owwo.oaao.owwo.',
    '..oo...oo...oo..']
});
FOE_SPR.bk_king = { spr: 'bk_king', fur: '#6a6260' };

/* ---------- 光影前的特效（座標是地圖格） ---------- */
// 淹水：半透明的水面、兩道波光；有人站著只蓋到小腿
function ev2Water(x, y, now, wade) {
  const sx = x * 16 - camx, sy = y * 16 - camy, t = ((now / 400) | 0) + x * 3 + y;
  if (wade) { R(vg, 'rgba(46,104,160,.7)', sx, sy + 11, 16, 5); R(vg, 'rgba(210,235,250,.75)', sx + 2 + (t % 3), sy + 11, 6, 1); return; }
  R(vg, 'rgba(46,104,160,.62)', sx, sy, 16, 16); R(vg, 'rgba(120,100,60,.12)', sx, sy, 16, 16);   // 帶一點泥色的大水
  R(vg, 'rgba(210,235,250,.65)', sx + (t % 5) * 2, sy + 4, 5, 1); R(vg, 'rgba(210,235,250,.5)', sx + 9 - (t % 4), sy + 11, 4, 1);
}
// 乾裂的地：草色枯黃，一部分格子裂開
function ev2Dry(x, y, crack) {
  const sx = x * 16 - camx, sy = y * 16 - camy;
  R(vg, 'rgba(196,160,72,.5)', sx, sy, 16, 16);
  if (!crack) return;
  const c = 'rgba(60,40,20,.55)', v = (h2(x, y, 1176) * 4) | 0;
  R(vg, c, sx + 2, sy + 3 + v, 6, 1); R(vg, c, sx + 7, sy + 4 + v, 1, 5); R(vg, c, sx + 8, sy + 8 + v % 2, 6, 1); R(vg, c, sx + 4, sy + 9, 1, 4); R(vg, c, sx + 12, sy + 2, 1, 6);
}
// 河床露出：靠岸的水格蓋上卵石灘
function ev2Bed(x, y) {
  const sx = x * 16 - camx, sy = y * 16 - camy; R(vg, '#9a8a6a', sx, sy, 16, 16); R(vg, '#b8a882', sx, sy, 16, 2);
  for (let i = 0; i < 5; i++) { const a = (h2(x, y, 1170 + i) * 13) | 0, b = (h2(y, x, 1180 + i) * 13) | 0; R(vg, '#7a7060', sx + a, sy + b, 3, 2); R(vg, '#c8bca0', sx + a, sy + b, 2, 1); }
  R(vg, 'rgba(60,40,20,.4)', sx + 3, sy + 8, 7, 1);
}
// 城牆上的兵：木柵上探出頭盔與槍尖
function ev2Wallman(x, y, now) {
  const sx = x * 16 - camx, sy = y * 16 - camy, b = ((now / 700 + x) | 0) % 2;
  R(vg, OUT, sx + 4, sy - 7 + b, 8, 7); R(vg, '#8e92a3', sx + 5, sy - 6 + b, 6, 3); R(vg, '#c3c7d4', sx + 5, sy - 6 + b, 3, 1); R(vg, '#c79a7a', sx + 5, sy - 3 + b, 6, 2);
  R(vg, OUT, sx + 12, sy - 13, 2, 14); R(vg, '#8a5c34', sx + 12, sy - 12, 1, 12); R(vg, '#c3c7d4', sx + 12, sy - 14, 2, 2);
}
// 被困的人腳下：屋脊（坍了半截的棚頂）
function ev2Ridge(x, y) {
  const sx = x * 16 - camx, sy = y * 16 - camy;
  R(vg, OUT, sx - 2, sy + 10, 20, 6); R(vg, '#6a5a4a', sx - 1, sy + 11, 18, 4); R(vg, '#8a7a62', sx - 1, sy + 11, 18, 1); for (let i = 0; i < 18; i += 4) R(vg, '#4a3e32', sx - 1 + i, sy + 12, 1, 3);
}
// 田裡、藥圃的淤泥：一層灰褐的泥蓋上去，幾道乾掉的裂紋、半截斷枝
function ev2Silt(x, y) {
  const sx = x * 16 - camx, sy = y * 16 - camy, v = (h2(x, y, 1440) * 3) | 0;
  R(vg, 'rgba(98,80,58,.82)', sx + 1, sy + 2, 14, 12); R(vg, 'rgba(128,108,80,.85)', sx + 2, sy + 3, 11, 4); R(vg, 'rgba(70,56,40,.7)', sx + 1, sy + 13, 14, 1);
  R(vg, 'rgba(50,38,26,.6)', sx + 4 + v, sy + 8, 5, 1); R(vg, 'rgba(50,38,26,.6)', sx + 8 + v, sy + 9, 1, 3);
  R(vg, '#6a4a2a', sx + 9 - v, sy + 5, 4, 1); R(vg, '#8a6a42', sx + 9 - v, sy + 4, 1, 1);   // 斷枝
}
