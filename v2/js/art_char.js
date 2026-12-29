'use strict';
/* 小人的零件（SPEC-V2-LOOK 第 3 節）：頭與頭上的附加、身體與身形、手上背上的東西、狀態層。所有的人都由這裡的 chDraw 畫。
 * 介面：charSprite(look, dir) 回 16×16（主體，c.legs：腿從哪一列起，長衣 0）；往上多出的（斗笠、髮髻、冠、槍尖、扁擔…）
 * 另由 charTop(look, dir) 回一張 16 寬、c.h 高（≤6）的小圖，畫在主體正上方；沒有就回 null。dir 的寫法與側身、背面的圖在 art_char2.js。
 * 座標：主體左上是 (0,0)，往上多出的是負的 y；人臉朝右（鏡射由 drawEnt 做），持物在右手邊（x 12 那隻手）。 */

// 字母（中／暗／亮）：o 外框、e/E 眼、h/H/i 髮、s/S/u 膚（D 戒疤）、y/Y/x 帽巾（look.hat，各頭有自己的預設色）、c/C/d 衣、p/P/1 褲、b/B 鞋、w/W/V 飾邊（look.trim）、
// m/M/2 金屬、r 紅、g/G 金、f/F/5 毛、t/T/6 草、k/K/8 黑紗（K 是亮的）、n/N/7 儺面木、v 白（眼白、牙）、q/Q/3 袈裟、a/A 腰帶（look.sash）、l/L/4 皮、z 補丁
const CH_FIX = { m: '#c3c7d4', M: '#8e92a3', r: '#d8433b', g: '#ecc85a', G: '#a8842e', f: '#ece2cc', F: '#b8a688', t: '#d6b866', T: '#a08640', k: '#2e2a36', K: '#4a4556', n: '#d89a48', N: '#9a5a26', v: '#f4ecd8', l: '#9a6a3e', L: '#6e4a2a', z: '#b8a27a', b: '#5a3f2c', B: '#48333a', '2': '#eef0f4', '4': '#c08c50', '5': '#fbf4e2', '6': '#f0d68c', '7': '#f2be6e', '8': '#746e86' };

/* ---------- 頭：f 正面 9 列（前面可再多 top 列，在第 0 列之上）；ov 疊在身體上（第 9 列起）；b／bov 背面；bc 背面臉換成什麼 ---------- */
const CH_EYE = ['..oHsessssesHo..', '..osuEssssEsso..', '...osssssSSSo...'], CH_SHD = '..ohSSSSSSSSHo..';   // 多數的臉共用：眼、眼下、下巴；帽簷底下的額頭
const CH_HEADS = {
  topknot: { hat: '#6a4a2a', f: ['......oooo......', '.....ohiHHo.....', '.....oHyyHo.....', '....oooooooo....', '...ohiihhhhho...', '..ohihhhhhhhHo..', '..ohhhhhhhhHHo..', '..ohsusssssSHo..', ...CH_EYE] },
  pony: { hat: '#c2402e', f: ['................', '....oooooooo....', '...ohiiihhhho...', '..ohiihhhhhhho..', '.oohihhhhhhhHo..', 'ohyhhssssshHHo..', 'ohhosessssesHo..', 'oHhosEssssESso..', 'oHHosssssSSSo...'], ov: ['.oHo............', '..o.............'] },
  braid: { hat: '#c2402e', f: ['................', '....oooooooo....', '...ohiiihhhho...', '..ohiihhhhhhho..', '..ohihhhhhhhHo..', '..ohhsssssShHo..', '..ohsessssesHo..', '..ohsEssssESHo..', '...ossssSSSoho..'], ov: ['..........oiHo..', '..........ohho..', '..........oHio..', '..........oyyo..', '...........oo...'] },
  twin: { hat: '#c2402e', f: ['..ooo......ooo..', '.ohiho....ohiho.', '.ohhHooooooihHo.', '..oyohiihhhoyo..', '..ohiihhhhhhho..', '..ohihhhhhhhHo..', '..ohhshhsshHHo..', ...CH_EYE] },
  kerchief: { hat: '#5a6e8e', f: ['................', '....oooooooo....', '...oxxyyyyyYo...', '..oxxyyyyyyyYo..', '..oxYYYYYYYYYo..', CH_SHD, ...CH_EYE] },
  douli: { hat: '#d6b866', f: ['.......oo.......', '.....ooxYoo.....', '...ooxxyyYYoo...', '.ooxxyyYyyyYYoo.', 'oxxyyYyyyyYyyYYo', 'oYYYYYYYYYYYYYYo', '.oooHHHHHHHHooo.', '..ohSSSSSSSSHo..', '..ohsSSSSSSSHo..', ...CH_EYE] },
  cap: { hat: '#3a3442', f: ['.......oo.......', '......orro......', '....oooooooo....', '...oxxyYyyyYo...', '..oxxyyYyyyyYo..', '..oxYYYYYYYYYo..', CH_SHD, ...CH_EYE] },
  futou: { f: ['.....oooooo.....', '....oK8kkkko....', '....oKKkkkko....', '...oK8Kkkkkko...', 'ooooKkkkkkkkoooo', 'K8KKkkkggkkkKKKk', 'ooookkkkkkkkoooo', CH_SHD, ...CH_EYE] },
  crown: { f: ['......oooo......', '.....ovggGo.....', '...vvoGgGgovv...', '.....ohiHHo.....', '....oooooooo....', '...ohiihhhhho...', '..ohihhhhhhhHo..', '..ohhhhhhhhHHo..', '..ohsusssssSHo..', ...CH_EYE] },
  furcap: { hat: '#6e4a2e', f: ['.....oooooo.....', '....oxxyyyYo....', '...oxxyyyyyYo...', '..oxyyyyyyyyYo..', '.o5fffffffffFFo.', '.of5ffFffFffFFo.', '..ofSSSSSSSSFo..', '..ofsessssesFo..', '..ofsEssssESFo..', '...oFssssSSFo...'] },
  turban: { hat: '#e6dcc4', f: ['....oooooooo....', '...oxxyyYyyyo...', '..oxxyyYyyyyYo..', '.oxyyYyyyyYyyYo.', '.oYxyyyrryyyYYo.', '..oYYYYYYYYYYo..', CH_SHD, ...CH_EYE] },
  veil: { hat: '#5a4a72', f: ['................', '....oooooooo....', '...ohiiihhhho...', '..ohiihhhhhhho..', '..ohihhhhhhhHo..', '..ohhsssssShHo..', '..ohsessssesHo..', '..oHxyyyyyyYHo..', '...oxyyyyyYYo...'], ov: ['....oxyyyyYo....', '.....oyyYYo.....', '......oYYo......', '.......oo.......'] },
  nuo: { f: ['..oo........oo..', '..o7o......o7o..', '...oNo....oNo...', '....oooooooo....', '...ohiihhhhho...', '..oho77nnnNoHo..', '..oo7NNnnNNNoo..', '..o7vvnnnnvvNo..', '..o7vonNNnovNo..', '..onrnNnnNnrNo..', '...oNovovovNo...'] },
  band: { hat: '#b83a2e', f: ['....o.o..o.o....', '...ohoihohoho...', '...ohiihhhhho...', '..ohihhhhhhhHo..', '.oyxxyyyyyyyYo..', 'oYohsusssssSHo..', '.oohsessssesHo..', ...CH_EYE.slice(1)] },
  tonsure: { f: ['................', '....oooooooo....', '...ouuussssso...', '..osuDsDsDssSo..', '..ousDsDsDssSo..', '..osssssssssSo..', '..ossessssesSo..', '..osuEssssEsSo..', '...osssssSSSo...'] },
  wild: { f: ['....o...o...o...', '...oho.oio.oho..', '..ohihohhhohhho.', '.ohiihhhhhhhhhHo', 'ohihhhhhhhhhHHo.', '.ohhHhihHhihHHo.', '.oHhsHssHsHhHo..', '.ohhsessssesHo..', '.oHsuEssssESHho.', '.oHossssSSSSoHo.'], ov: ['.oHo........oHo.', '..o..........o..'] }
};

/* ---------- 身體正面：7 列（第 9–15 列）；背面、側面在 art_char2.js；legs 有沒有分開的兩條腿；w 腰在哪一列；sw 0 走路時手臂不擺（披風、蓑衣、毛袖） ---------- */
const CH_LEG = ['....oppooPPo....', '....obbooBBo....'], CH_HEM = '...oooooooooo...';
const CH_BODIES = {
  short: { legs: 1, w: 12, f: ['....oooooooo....', '...oddcSSccCo...', '..osddccccCCso..', '..oscLLLLLLCso..', '...o1ppppPPPo...', '....ovFoovFo....', '....obbooBBo....'] },
  gown: { w: 12, f: ['....oooooooo....', '...oddcVSccCo...', '..oddcccCccCCo..', '..osdcccCccCso..', '...oddccCcCCo...', '...oCccCcCCCo...', CH_HEM] },
  vest: { legs: 1, w: 13, f: ['....oooooooo....', '...oVwwSSwwWo...', '..ocVwwccwwWCo..', '..osVwwccwwWso..', '...oWWWCCWWWo...', ...CH_LEG] },
  furcoat: { legs: 1, w: 12, sw: 0, f: ['...o5ffffffFo...', '..odcFfSSfFcCo..', '..oddccffccCCo..', '.o5fdccffccCfFo.', '..of5ffffffFFo..', ...CH_LEG] },
  leather: { legs: 1, w: 13, f: ['....oooooooo....', '...o4bllLLbLo...', '..od4lbllbLLCo..', '..osLllbbLLLso..', '...obbbgGbbbo...', ...CH_LEG] },
  plate: { legs: 1, w: 13, sw: 0, f: ['..oooooooooooo..', '.o22mommmmoMMMo.', '.oMMMo2mmMoMMMo.', '..oso2mmmmMoso..', '...oMmcMMcmMo...', '....omMooMMo....', '....obbooBBo....'] },
  kasaya: { w: 12, f: ['....oooooooo....', '...ocCQ3qqqQo...', '..odccQ3qqqqQo..', '..osdccQ3qqQso..', '...o3qqqqqgQo...', '...oqQqqQqQQo...', CH_HEM] },
  rag: { legs: 1, w: 12, f: ['....oooooooo....', '...odccSSccCo...', '..odczzccccCCo..', '..osczzcCcccso..', '...oCCoCcCoCo...', '....opSoosPo....', '....osSoosSo....'] },
  silk: { w: 12, f: ['....oooooooo....', '...oVwdSScwWo...', '..oddcVwwWcCCo..', '..osaaaaaAAAso..', '..odccCccCcCCo..', '..oVwwwwwwwwWo..', CH_HEM] },
  bare: { legs: 1, w: 13, f: ['....oooooooo....', '...ouusssssSo...', '..ouusSsssSsSo..', '..osSusssSsSso..', '...oaaaaaAAAo...', ...CH_LEG] },
  skirt: { w: 12, f: ['....oooooooo....', '...oddcSSccCo...', '..oddccccccCCo..', '..osVwwwwwWWso..', '...o1pppppPPo...', '..o1pPppPppPPo..', CH_HEM] },
  cloak: { legs: 1, w: 12, sw: 0, f: ['..oooooooooooo..', '.oVwwwcggCwwWWo.', '.oVwwWccccWwwWo.', '.oVwwWccccWwwWo.', '.oWwwWCCCCWwWWo.', '..oWoppooPPoWo..', '....obbooBBo....'] },
  suoyi: { legs: 1, w: 0, sw: 0, f: ['...o6tttttTTo...', '..o6tTttttTtTo..', '.o6ttTtttTttTTo.', '.otTtTtTtTtTtTo.', '..oToToToTToTo..', ...CH_LEG] }
};
// 舊身體的腰在哪一列（畫 sash 用）
const CH_OLDW = { tunic: 13, dress: 12, apron: 13, robe: 12, armor: 13, kid: 0, bones: 0 }, CH_OLDLEG = { tunic: 1, apron: 1, armor: 1, bones: 1 };

/* ---------- 手上的東西：畫在右手（主體 x 12–15），正面在身體前、背面在身體後 ---------- */
// 一根桿子：從 (x,y0) 直直到 y1，一像素寬，左右描框
function chPole(g, x, y0, y1, c, d) { R(g, OUT, x - 1, y0 - 1, 3, y1 - y0 + 3); R(g, c, x, y0, 1, y1 - y0 + 1); if (d) R(g, d, x, y0 + ((y1 - y0) >> 1), 1, (y1 - y0 + 1) >> 1); }
// 一條斜線（Bresenham），每點描框
function chLine(g, x0, y0, x1, y1, c, ol) {
  const pts = [], dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy, x = x0, y = y0;
  for (;;) { pts.push([x, y]); if (x === x1 && y === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x += sx; } if (e2 <= dx) { e += dx; y += sy; } }
  if (ol !== 0) for (const [px, py] of pts) R(g, OUT, px - 1, py - 1, 3, 3);
  for (const [px, py] of pts) R(g, c, px, py, 1, 1);
}
const WOOD = ['#4a3020', '#7a5232', '#a07448'], STEEL = ['#6e7282', '#b8bcc8', '#eef0f4'];
function chFist(g, x, y, skin) { R(g, OUT, x - 1, y - 1, 3, 3); R(g, skin, x, y, 1, 1); }
const CH_HAND = {
  staff: (g, s) => { chPole(g, 13, -3, 15, WOOD[2], WOOD[1]); R(g, OUT, 12, -4, 3, 2); R(g, WOOD[1], 13, -4, 1, 1); chFist(g, 13, 11, s); },
  cane: (g, s) => { chPole(g, 14, 10, 15, WOOD[1]); R(g, OUT, 11, 8, 5, 3); R(g, WOOD[2], 12, 9, 3, 1); R(g, WOOD[1], 14, 9, 1, 1); chFist(g, 13, 10, s); },
  fan: (g, s) => { const P = ['#f4ecd8', '#cfc4a8']; R(g, OUT, 10, 7, 6, 5); R(g, P[0], 11, 8, 4, 2); R(g, P[1], 12, 10, 2, 1); R(g, OUT, 12, 8, 1, 2); R(g, OUT, 14, 8, 1, 1); R(g, '#c2402e', 11, 8, 1, 1); chFist(g, 13, 11, s); },
  lantern: (g, s) => { R(g, OUT, 12, 9, 3, 3); R(g, '#3a2a1a', 13, 10, 1, 2); R(g, OUT, 11, 11, 5, 6); R(g, '#e0503a', 12, 12, 3, 3); R(g, '#ffd86a', 13, 12, 1, 2); R(g, '#a8302a', 12, 14, 3, 1); R(g, '#3a2a1a', 12, 11, 3, 1); R(g, '#3a2a1a', 12, 15, 3, 1); chFist(g, 13, 9, s); },
  pipe: (g, s) => { chLine(g, 9, 9, 13, 11, '#5a3a22'); R(g, OUT, 12, 9, 4, 4); R(g, STEEL[1], 13, 10, 2, 2); R(g, STEEL[0], 14, 11, 1, 1); R(g, '#d8d4cc', 14, 7, 1, 1); R(g, '#d8d4cc', 15, 5, 1, 1); chFist(g, 12, 12, s); },
  broom: (g, s) => { chPole(g, 13, 1, 11, WOOD[2], WOOD[1]); R(g, OUT, 11, 12, 5, 4); R(g, CH_FIX.t, 12, 12, 3, 3); R(g, CH_FIX.T, 12, 14, 3, 1); R(g, CH_FIX.T, 13, 12, 1, 2); chFist(g, 13, 9, s); },
  hoe: (g, s) => { chPole(g, 13, -2, 15, WOOD[2], WOOD[1]); R(g, OUT, 9, -3, 6, 4); R(g, STEEL[1], 10, -2, 4, 1); R(g, STEEL[0], 10, -1, 3, 1); R(g, WOOD[1], 13, -2, 1, 2); chFist(g, 13, 11, s); },
  hammer: (g, s) => { chPole(g, 13, 8, 14, WOOD[2], WOOD[1]); R(g, OUT, 10, 5, 6, 4); R(g, STEEL[1], 11, 6, 4, 2); R(g, STEEL[0], 11, 7, 4, 1); R(g, STEEL[2], 11, 6, 1, 1); chFist(g, 13, 12, s); },
  ladle: (g, s) => { chPole(g, 13, 6, 12, WOOD[2], WOOD[1]); R(g, OUT, 11, 2, 5, 5); R(g, OUT, 10, 3, 7, 3); R(g, STEEL[2], 11, 3, 5, 1); R(g, '#2a2630', 12, 3, 3, 1); R(g, STEEL[1], 11, 4, 5, 1); R(g, STEEL[0], 12, 5, 3, 1); chFist(g, 13, 11, s); },
  book: (g, s) => { R(g, OUT, 10, 10, 5, 6); R(g, '#3a5a8a', 11, 11, 3, 4); R(g, '#28406a', 11, 14, 3, 1); R(g, '#f1ead8', 14, 11, 1, 4); R(g, '#e8d8a6', 12, 11, 1, 1); chFist(g, 13, 13, s); },
  abacus: (g, s) => { R(g, OUT, 9, 11, 7, 5); R(g, '#5a3a22', 10, 12, 5, 3); for (const [x, y] of [[10, 12], [12, 12], [11, 13], [14, 13], [10, 14], [13, 14]]) R(g, '#e0b040', x, y, 1, 1); chFist(g, 13, 11, s); },
  spear: (g, s) => { chPole(g, 13, -2, 15, WOOD[2], WOOD[1]); R(g, OUT, 12, -6, 3, 4); R(g, OUT, 11, -4, 5, 1); R(g, STEEL[2], 13, -6, 1, 3); R(g, STEEL[1], 13, -4, 1, 1); R(g, '#c8302a', 12, -2, 3, 2); R(g, '#e0503a', 12, -2, 1, 1); chFist(g, 13, 11, s); },
  sword: (g, s) => { R(g, OUT, 12, 2, 3, 10); R(g, STEEL[1], 13, 3, 1, 8); R(g, STEEL[2], 13, 3, 1, 4); R(g, OUT, 11, 10, 5, 3); R(g, '#d9b45a', 12, 11, 3, 1); R(g, WOOD[0], 13, 13, 1, 2); R(g, OUT, 12, 13, 3, 3); R(g, '#5a2a22', 13, 13, 1, 2); chFist(g, 13, 13, s); R(g, '#c2402e', 14, 14, 1, 2); },
  saber: (g, s) => { R(g, OUT, 12, 3, 4, 9); R(g, OUT, 13, 2, 2, 1); R(g, STEEL[1], 13, 3, 2, 8); R(g, STEEL[2], 14, 4, 1, 6); R(g, STEEL[0], 13, 3, 1, 1); R(g, OUT, 11, 11, 5, 2); R(g, '#d9b45a', 12, 11, 3, 1); chFist(g, 13, 13, s); },
  axe: (g, s) => { chPole(g, 13, 4, 15, WOOD[2], WOOD[1]); R(g, OUT, 13, 3, 3, 6); R(g, OUT, 10, 4, 3, 4); R(g, STEEL[1], 14, 4, 1, 4); R(g, STEEL[0], 11, 5, 2, 2); R(g, STEEL[1], 13, 5, 1, 2); chFist(g, 13, 11, s); },
  bow: (g, s) => { R(g, OUT, 11, 1, 5, 15); g.clearRect(11, 2, 1, 13); g.clearRect(12, 3, 1, 11); R(g, OUT, 11, 1, 2, 1); R(g, OUT, 11, 15, 2, 1); R(g, WOOD[2], 13, 2, 1, 2); R(g, WOOD[2], 14, 4, 1, 8); R(g, WOOD[2], 13, 12, 1, 2); R(g, WOOD[1], 14, 8, 1, 4); R(g, '#e6dfcf', 12, 2, 1, 13); chFist(g, 14, 9, s); },
  club: (g, s) => { R(g, OUT, 11, 3, 5, 6); R(g, OUT, 12, 9, 3, 6); R(g, WOOD[1], 12, 4, 3, 4); R(g, WOOD[2], 12, 4, 1, 3); R(g, WOOD[0], 14, 6, 1, 2); R(g, WOOD[1], 13, 8, 1, 6); R(g, OUT, 13, 5, 1, 1); chFist(g, 13, 12, s); },
  flag: (g, s) => { chPole(g, 13, -5, 15, WOOD[2], WOOD[1]); R(g, OUT, 7, -5, 6, 6); R(g, '#c2402e', 8, -4, 5, 4); R(g, '#8e2c22', 8, -1, 5, 1); R(g, '#ecc85a', 8, -4, 1, 4); R(g, '#ecc85a', 10, -3, 2, 1); R(g, OUT, 12, -6, 3, 1); chFist(g, 13, 11, s); },
  bowl: (g, s) => { R(g, OUT, 10, 10, 6, 4); R(g, OUT, 11, 13, 4, 1); R(g, '#8a6a4a', 11, 11, 4, 2); R(g, '#b08a5e', 11, 11, 4, 1); R(g, '#4a3a2a', 12, 11, 2, 1); chFist(g, 13, 13, s); },
  rod: (g, s) => { chPole(g, 13, 4, 14, WOOD[2], WOOD[1]); chLine(g, 13, 3, 15, -5, '#8a6a3a', 1); R(g, '#d8d8e0', 15, -4, 1, 7); R(g, '#c2402e', 15, 3, 1, 1); chFist(g, 13, 11, s); },
  basket: (g, s) => { R(g, OUT, 11, 8, 5, 1); R(g, OUT, 11, 8, 1, 5); R(g, OUT, 15, 8, 1, 5); R(g, OUT, 10, 12, 6, 5); R(g, CH_FIX.t, 11, 13, 4, 2); R(g, CH_FIX.T, 11, 14, 4, 1); R(g, CH_FIX.T, 12, 13, 1, 1); R(g, CH_FIX.T, 14, 13, 1, 1); chFist(g, 13, 9, s); }
};

/* ---------- 背上的東西：bk 正面（畫在人後面）、fw 正面（畫在人前面：帶子之類）、bb 背面（畫在人上面） ---------- */
const CH_BACK = {
  basket: { bk: (g) => { R(g, OUT, 1, 4, 14, 10); R(g, CH_FIX.t, 2, 5, 12, 8); R(g, CH_FIX.T, 2, 5, 12, 1); for (let y = 7; y < 13; y += 2) R(g, CH_FIX.T, 2, y, 12, 1); },
    fw: (g) => { R(g, '#5a3a22', 5, 10, 1, 3); R(g, '#5a3a22', 10, 10, 1, 3); },
    bb: (g) => { R(g, OUT, 2, 4, 12, 11); R(g, OUT, 3, 15, 10, 1); R(g, CH_FIX.t, 3, 5, 10, 9); R(g, '#efd488', 3, 5, 10, 1); R(g, CH_FIX.T, 3, 6, 10, 1); for (let y = 8; y < 14; y += 2) R(g, CH_FIX.T, 3, y, 10, 1); for (let x = 5; x < 13; x += 3) R(g, CH_FIX.T, x, 7, 1, 7); } },
  pack: { bk: (g) => { R(g, OUT, 10, 7, 5, 6); R(g, '#8a7a5a', 11, 8, 3, 4); },
    fw: (g) => { chLine(g, 4, 10, 11, 13, '#5a3a22', 0); R(g, OUT, 10, 8, 3, 3); R(g, '#a8987a', 11, 9, 1, 1); },
    bb: (g) => { R(g, OUT, 3, 7, 10, 8); R(g, '#a8987a', 4, 8, 8, 6); R(g, '#8a7a5a', 4, 12, 8, 2); R(g, '#c8b898', 5, 8, 3, 1); R(g, OUT, 6, 6, 4, 2); R(g, '#8a7a5a', 7, 6, 2, 1); R(g, '#5a3a22', 4, 10, 8, 1); } },
  pole: { all: (g) => { R(g, OUT, -1, 8, 18, 3); R(g, WOOD[2], 0, 9, 16, 1); for (const x of [0, 13]) { R(g, '#3a2a1a', x + 1, 10, 1, 2); R(g, OUT, x - 1, 11, 5, 5); R(g, CH_FIX.t, x, 12, 3, 3); R(g, CH_FIX.T, x, 14, 3, 1); R(g, '#efd488', x, 12, 3, 1); } } },
  bow: { bk: (g) => { R(g, OUT, 1, 1, 3, 13); R(g, WOOD[2], 2, 2, 1, 11); R(g, OUT, 11, -2, 4, 6); R(g, '#e6dfcf', 12, -1, 1, 2); R(g, '#c2402e', 13, -1, 1, 2); R(g, '#7a5232', 12, 1, 2, 2); },
    fw: (g) => { chLine(g, 4, 10, 11, 13, '#5a3a22', 0); },
    bb: (g) => { R(g, OUT, 9, 2, 5, 12); R(g, '#7a5232', 10, 5, 3, 8); R(g, '#5a3a22', 10, 9, 3, 1); R(g, '#e6dfcf', 10, 2, 1, 3); R(g, '#c2402e', 11, 2, 1, 3); R(g, '#e6dfcf', 12, 2, 1, 3); chLine(g, 2, 2, 8, 14, WOOD[2]); chLine(g, 3, 2, 3, 14, '#e6dfcf', 0); } },
  sword: { bk: (g) => { R(g, OUT, 1, -1, 3, 7); R(g, '#5a2a22', 2, 0, 1, 4); R(g, '#c2402e', 2, -1, 1, 1); R(g, OUT, 0, 4, 5, 3); R(g, '#d9b45a', 1, 5, 3, 1); },
    fw: (g) => { chLine(g, 4, 10, 11, 13, '#3a2a22', 0); },
    bb: (g) => { chLine(g, 3, 3, 12, 14, '#3a2a30'); chLine(g, 4, 4, 11, 13, '#5a4a5a', 0); R(g, OUT, 2, 5, 4, 2); R(g, '#d9b45a', 3, 5, 2, 1); R(g, '#5a2a22', 2, 3, 1, 2); R(g, '#c2402e', 1, 2, 1, 2); } },
  spear: { bk: (g) => chSpearBack(g), bb: (g) => chSpearBack(g) },
  shield: { bk: (g) => { R(g, OUT, 0, 7, 4, 8); R(g, '#8a5c34', 1, 8, 2, 6); R(g, STEEL[1], 1, 8, 1, 6); },
    bb: (g) => { R(g, OUT, 3, 6, 10, 10); R(g, OUT, 2, 8, 12, 6); R(g, '#8a5c34', 3, 8, 10, 6); R(g, '#8a5c34', 4, 7, 8, 8); R(g, '#a87446', 4, 7, 8, 1); R(g, STEEL[1], 3, 10, 10, 1); R(g, STEEL[1], 7, 7, 2, 8); R(g, OUT, 7, 10, 2, 1); R(g, STEEL[2], 7, 10, 1, 1); } },
  box: { bk: (g) => { R(g, OUT, 2, -2, 12, 13); R(g, '#7a5232', 3, -1, 10, 11); R(g, '#a07448', 3, -1, 10, 1); R(g, '#4a3020', 1, -3, 14, 2); R(g, OUT, 1, -3, 14, 1); },
    fw: (g) => { R(g, '#5a3a22', 5, 10, 1, 3); R(g, '#5a3a22', 10, 10, 1, 3); },
    bb: (g) => { R(g, OUT, 2, -2, 12, 17); R(g, '#7a5232', 3, -1, 10, 15); R(g, '#a07448', 3, -1, 10, 1); R(g, '#4a3020', 3, 4, 10, 1); R(g, '#4a3020', 3, 9, 10, 1); R(g, '#4a3020', 7, 0, 1, 14); R(g, '#d9b45a', 5, 2, 1, 1); R(g, '#d9b45a', 10, 2, 1, 1); R(g, '#d9b45a', 5, 7, 1, 1); R(g, '#d9b45a', 10, 7, 1, 1); R(g, '#d9b45a', 5, 12, 1, 1); R(g, '#d9b45a', 10, 12, 1, 1); R(g, OUT, 1, -4, 14, 3); R(g, '#4a3020', 2, -3, 12, 1); } },
  bundle: { bk: (g) => { R(g, OUT, 2, -4, 12, 16); for (let x = 3; x < 13; x++) { R(g, x & 1 ? WOOD[1] : WOOD[2], x, -3 + (x * 7 % 3), 1, 14); R(g, WOOD[0], x, -3 + (x * 7 % 3), 1, 1); } R(g, '#c8a868', 3, 1, 10, 1); },
    fw: (g) => { R(g, '#8a6a3a', 5, 10, 1, 3); R(g, '#8a6a3a', 10, 10, 1, 3); },
    bb: (g) => { R(g, OUT, 2, -4, 12, 18); for (let x = 3; x < 13; x++) { R(g, x & 1 ? WOOD[1] : WOOD[2], x, -3 + (x * 7 % 3), 1, 16 - (x * 7 % 3)); R(g, WOOD[0], x, -3 + (x * 7 % 3), 1, 1); } R(g, '#c8a868', 3, 1, 10, 1); R(g, '#c8a868', 3, 9, 10, 1); } },
  qin: { bk: (g) => { chLine(g, 12, -4, 3, 13, '#5a3a5a'); chLine(g, 13, -4, 4, 13, '#7a5a7a', 0); R(g, '#c2402e', 14, -3, 1, 3); },
    fw: (g) => { chLine(g, 4, 10, 11, 13, '#5a3a22', 0); },
    bb: (g) => { for (let i = 0; i < 3; i++) chLine(g, 12 - i, -4, 3 - i, 14, '#5a3a5a'); for (let i = 0; i < 3; i++) chLine(g, 12 - i, -4, 3 - i, 14, i === 1 ? '#8a6a8a' : '#5a3a5a', 0); R(g, '#d9b45a', 8, 4, 2, 1); R(g, '#c2402e', 13, -4, 1, 3); } }
};

function chSpearBack(g) { chLine(g, 13, -2, 2, 15, WOOD[2]); R(g, OUT, 12, -6, 4, 5); R(g, STEEL[2], 13, -5, 1, 1); R(g, STEEL[1], 13, -4, 2, 1); R(g, STEEL[2], 14, -6, 1, 1); R(g, STEEL[1], 14, -5, 1, 2); R(g, '#c8302a', 12, -2, 2, 2); }

// 兵器的品級色（look.gc，玩家的良品以上：plook.js）：刃或柄上一點，不整把換色。[x, y, w, h]…；背上的分正面 f、背面 b
const CH_GC = {
  hand: { sword: [12, 11, 3, 1], saber: [12, 11, 3, 1], spear: [12, -2, 3, 2], axe: [13, 9, 1, 2], bow: [14, 8, 1, 2], hammer: [13, 9, 1, 2], staff: [13, 0, 1, 2] },
  back: { sword: { f: [1, 5, 3, 1], b: [3, 5, 2, 1] }, spear: { f: [12, -2, 2, 2], b: [12, -2, 2, 2] }, bow: { f: [12, 1, 2, 1], b: [10, 9, 3, 1] } },
  waist: { knife: [4, 12, 1, 1] }
};
function chAcc(g, r, col) { if (r && col) for (let i = 0; i < r.length; i += 4) R(g, col, r[i], r[i + 1], r[i + 2], r[i + 3]); }
// 掛在手臂上的（look.arm）：背上已經有長兵、或動武時盾在左臂（左邊 x 0–4），正背面都看得到
const CH_ARM = {
  shield: (g) => { R(g, OUT, 0, 9, 5, 7); R(g, OUT, -1, 10, 7, 5); R(g, '#8a5c34', 0, 10, 5, 5); R(g, '#8a5c34', 1, 9, 3, 7); R(g, '#a87446', 1, 10, 3, 1); R(g, '#6a4424', 1, 14, 3, 1); R(g, STEEL[1], 2, 11, 1, 3); R(g, STEEL[2], 2, 12, 1, 1); }
};

/* ---------- 腰上：畫在左邊腰側（x 1–4） ---------- */
const CH_WAIST = {
  gourd: (g, y) => { R(g, OUT, 2, y - 2, 3, 3); R(g, OUT, 1, y, 5, 5); R(g, '#d8a040', 3, y - 1, 1, 1); R(g, '#d8a040', 2, y + 1, 3, 3); R(g, '#a87028', 2, y + 3, 3, 1); R(g, '#c2402e', 2, y, 3, 1); },
  pouch: (g, y) => { R(g, OUT, 1, y, 4, 4); R(g, '#8a6a4a', 2, y + 1, 2, 2); R(g, '#c8a868', 2, y + 1, 2, 1); },
  keys: (g, y) => { R(g, OUT, 2, y, 3, 3); R(g, OUT, 1, y + 2, 4, 3); R(g, STEEL[1], 2, y + 2, 1, 2); R(g, STEEL[2], 3, y + 3, 1, 1); R(g, STEEL[1], 3, y, 1, 1); },
  token: (g, y) => { R(g, OUT, 1, y, 4, 5); R(g, '#d9b45a', 2, y + 1, 2, 3); R(g, '#a8842e', 2, y + 2, 2, 1); R(g, '#c2402e', 2, y + 4, 1, 2); },
  knife: (g, y) => { chLine(g, 4, y, 2, y + 3, '#3a2a22'); R(g, '#d9b45a', 4, y, 1, 1); }
};

/* ---------- 畫 ---------- */
const CH_SPR = new Map(), CA_DRAWN = { look: null, dir: 0, out: null };   // CA_DRAWN：剛畫的那張，緊接著的 charTop 直接拿，不用再組一次鍵
// 回 { c: 16×16 主體（c.legs）, top: 往上多出的那張或 null }；dir 見 art_char2.js 檔頭。用到哪個方向、哪一格才畫
function chDraw(look, dir) { CA_DRAWN.look = look; CA_DRAWN.dir = dir; return CA_DRAWN.out = chMake(look, dir); }
function chMake(look, dir) {
  let d = caDir(dir), fr = d >> 2; d &= 3; const kid = !!look.kid, side = d === 2, back = d === 1;
  if (!side && !(fr & 1) || fr === 5 && !side) fr = 0;   // 正面背面：併腳就是站著的那張（起伏由 drawEnt 做）
  const key = 'FBS'[d] + fr + JSON.stringify(look);
  const hit = CH_SPR.get(key); if (hit) return hit;
  const noarm = fr === 6; if (noarm) fr = 0;
  // 種族（art_race.js）：rc 空的就照人族畫；tl 夸父高幾格
  const rc = xjrOf(look), tl = rc ? xjrTall(look) : 0; if (rc) look = xjrLook(look);
  const Y0 = 6, [cv, g] = mkc(16, 16 + Y0); g.translate(0, Y0);
  let skin = rc ? xjrSkin(look) : SKIN[look.skin || 0]; if (look.pale) skin = chMix(skin, '#c6cfc0', .55);
  let hair = look.hair || '#3a2a22'; if (look.wet) hair = shade(hair, .68);
  const hd = CH_HEADS[look.head], hid = hd || HEADS[look.head] ? look.head : 'short', bid = kid ? 'kid' : CA_BSD[look.body] ? look.body : 'tunic', bd = CH_BODIES[bid];
  const T = (a, b, c, col) => { const t = caTone(col); pal[a] = t[1]; pal[b] = t[0]; pal[c] = t[2]; };
  const pal = Object.assign({}, CH_FIX, { o: OUT, e: OUT, E: '#5a4a62', D: shade(skin, .6) }), sk = caSkin(skin); pal.s = sk[1]; pal.S = sk[0]; pal.u = sk[2];
  T('h', 'H', 'i', hair); T('c', 'C', 'd', look.cloth || '#888'); T('p', 'P', '1', look.pants || '#4a4458'); T('w', 'W', 'V', look.trim || '#f1ead8');
  T('y', 'Y', 'x', look.hat || (hd && hd.hat) || '#d9b45a'); T('a', 'A', 'A0', look.sash || (bid === 'bare' ? '#6a4a2a' : '#c2402e')); T('q', 'Q', '3', look.trim || '#b84a2e');
  const hy = kid ? 3 : 0;
  const build = kid ? '' : look.build || (look.fem ? 'thin' : '');   // fem：女身形換了甲（plook.js），肩照瘦的窄一格
  const hdx = build === 'stoop' ? 1 : 0, hdy = hy + (build === 'stoop' ? 1 : build === 'tall' && !tl ? -1 : 0) - tl;
  const bx = side ? 0 : tl ? (build === 'thin' || kid ? 0 : 1) : build === 'stout' ? 1 : build === 'thin' ? -1 : 0;   // 右手往外（stout）或往內（thin）多少
  const hand = !kid && look.hand && CH_HAND[look.hand], bk = look.back && CH_BACK[look.back], ky = kid ? 3 : 0, kx = kid ? -2 : 0;
  const hx = bx + (side ? CA_HDX[look.hand] || 0 : 0);
  const at = (dx, dy, f) => { g.save(); g.translate(dx, dy); f(); g.restore(); };
  const drawHand = () => { hand(g, rc === 'qigong' ? QG_CU[3] : skin); chAcc(g, CH_GC.hand[look.hand], look.gc); };

  const bu = tl && !kid && look.back !== 'spear' ? 2 : 0, RC = rc && { g, look, d, fr, kid, bx, head: chHeadRows(hid, d) };

  // 1. 背後的東西（正面、側面）、拿著的東西（背面：被身體擋住）、側身時遠的那隻手上的盾
  if (bk && !back) at(0, ky - bu, () => {
    if (side && CA_BACKS[look.back]) { CA_BACKS[look.back](g); chAcc(g, CA_GCB[look.back], look.gc); }
    else if (bk.bk) { bk.bk(g); chAcc(g, (CH_GC.back[look.back] || {}).f, look.gc); }
  });
  if (bk && bk.all && !kid) bk.all(g);
  if (hand && back) at(bx, 0, drawHand);
  if (side && look.arm && CH_ARM[look.arm] && !kid) at(9, 0, () => CH_ARM[look.arm](g));
  if (rc) xjrUnder(RC);
  // 2. 身體：先在一張小圖上畫好（腰帶、腳、擺手），再照身形拉寬、拉高
  const sd = CA_BSD[bid], wy = kid ? 0 : bd ? bd.w : CH_OLDW[bid] || 0, legs = bd ? bd.legs : CH_OLDLEG[bid];
  let rows = kid ? (side ? CA_KID[2][fr === 5 ? 0 : fr] : CA_KID[0][fr] || (back ? CA_BBK.kid : BODIES.kid)) : side ? sd.r : back ? CA_BBK[bid] : bd ? bd.f : BODIES[bid];
  if (look.sash && wy && bid !== 'silk' && bid !== 'bare') rows = rows.map((r, i) => i === wy - 9 ? chSash(r) : r);
  if (side && legs) rows = rows.slice(0, 5).concat(CA_LEGS[fr === 5 ? 0 : fr].map((r) => sd.leg ? r.replace(/[pb]/g, 'w').replace(/[PB]/g, 'W') : sd.bare ? r.replace(/b/g, 's').replace(/B/g, 'S') : r));
  if (side && sd && sd.wrap) rows[5] = rows[5].replace(/p/g, 'v').replace(/P/g, 'F');
  const bpal = look.zqRed && !kid ? Object.assign({}, pal, { m: '#c8402e', M: '#8a2a1e', '2': '#ec8a5a' }) : look.mail && !kid ? Object.assign({}, pal, { m: look.mail[0], M: look.mail[1], '2': look.mail[2] }) : pal;   // mail：外區三軍的甲色（art_mil_out.js）
    // 朱雀兵的紅甲：身上的鐵色換朱紅，盔照舊
  const [tc, tg] = mkc(16, 7); PX(tg, rows, bpal, 0, 0);
  if (!kid && !legs) { const F = CA_FEET[side ? 2 : 0][fr === 5 ? 0 : fr]; for (let i = 0; i < F.length; i += 3) R(tg, F[i + 2] ? pal.B : pal.b, F[i], 6, F[i + 1], 1); }
  if (!kid && fr) {
    const cp = document.createElement('canvas'); cp.width = 16; cp.height = 7; cp.getContext('2d').drawImage(tc, 0, 0);
    const mv = (x, y, w, h, dx, dy) => { tg.clearRect(x + dx, y + dy, w, h); tg.drawImage(cp, x, y, w, h, x + dx, y + dy, w, h); };
    if (side) {   // 長衣的下襬跟著步子張開；站著時衣襬往後飄一格
      if (fr === 5) mv(0, 4, 8, legs ? 1 : 2, -1, 0); else if (!legs && fr & 1 && rows[5][4] === 'o') { mv(0, 5, 8, 1, -1, 0); mv(8, 5, 8, 1, 1, 0); }
    } else {
      const L = fr === 1;   // 1 抬左腳、3 抬右腳；手跟腳相反
      if (legs) { const x = L ? 3 : 8; tg.clearRect(x, 5, 5, 2); mv(x, 5, 5, 2, 0, -1); } else { const a = rows[5].indexOf('o') + 1, n = 15 - a * 2; tg.drawImage(cp, L ? a : a + 1, 5, n, 1, L ? a + 1 : a, 5, n, 1); }   // 長衣：下襬裡的褶子跟著晃，外框不動
      if (!(bd && bd.sw === 0)) for (const [x, up] of [[0, !L], [12, L]]) {
        if (x ? hand || (back && look.arm) : look.arm && !back) continue;   // 手上有東西的那隻不擺
        if (up) { tg.clearRect(x, 2, 4, 2); tg.drawImage(cp, x, 3, 4, 2, x, 2, 4, 2); } else { tg.clearRect(x, 3, 4, 2); tg.drawImage(cp, x, 2, 4, 3, x, 3, 4, 3); }
      }
    }
  }
  if (tl) {   // 夸父：身長多三列（孩子兩列）、肩往兩邊各寬一格（瘦的不寬、孩子照寬）
    const L = kid ? [0, 1, 1, 2, 2, 3] : build === 'stoop' ? [0, 1, 1, 2, 2, 3, 4, 5, 6] : [0, 1, 1, 2, 2, 3, 4, 5, 5, 6], w = build === 'thin' ? 0 : 1;
    L.forEach((s, i) => { const y = 16 - L.length + i; g.drawImage(tc, 0, s, 16, 1, 0, y, 16, 1); if (w) { g.drawImage(tc, 0, s, 8, 1, -w, y, 8, 1); g.drawImage(tc, 8, s, 8, 1, 8 + w, y, 8, 1); } });
  }
  else if (build === 'stout') { g.drawImage(tc, 0, 9); g.drawImage(tc, 0, 0, 8, 7, -1, 9, 8, 7); g.drawImage(tc, 8, 0, 8, 7, 9, 9, 8, 7); }
  else if (build === 'thin') { g.drawImage(tc, 0, 0, 8, 7, 1, 9, 8, 7); g.drawImage(tc, 8, 0, 8, 7, 7, 9, 8, 7); }
  else if (build === 'tall') { g.drawImage(tc, 0, 0, 16, 3, 0, 8, 16, 3); g.drawImage(tc, 0, 2, 16, 5, 0, 11, 16, 5); }
  else if (build === 'stoop') { g.drawImage(tc, 0, 0, 16, 2, 0, 10, 16, 2); g.drawImage(tc, 0, 3, 16, 4, 0, 12, 16, 4); if (side) { R(g, OUT, 2, 9, 4, 5); R(g, pal.d, 3, 10, 2, 1); R(g, pal.c, 3, 11, 3, 2); } else { R(g, OUT, 2, 9, 3, 2); R(g, pal.C, 3, 10, 2, 1); } }   // 背上拱起一塊
  else g.drawImage(tc, 0, 9 + hy);
  // 腰上的東西、衣上的血
  if (look.waist && CH_WAIST[look.waist] && wy) at(side ? 2 : -bx, side ? -2 : 0, () => { CH_WAIST[look.waist](g, 12); chAcc(g, CH_GC.waist[look.waist], look.gc); });
  if (side && bk && CA_STRAP[look.back]) R(g, CA_STRAP[look.back], 6, 10 + ky, 1, kid ? 2 : 3);
  if (look.blood) { const x = side ? 8 : 9 + bx; R(g, '#7a1c22', x, 11, 2, 2); R(g, '#5a1218', x + 1, 12, 1, 2); R(g, '#7a1c22', x - 1, 12, 1, 1); }
  if (look.dirty) { R(g, '#6a625a', 5, 13, 2, 1); R(g, '#6a625a', 9, 11, 1, 1); }
  if (rc) xjrMid(RC);
  if (side && !kid && (sd.sl || rc === 'qigong') && !noarm) {   // 側身的手臂：拿東西就往前伸、不擺
    const ay = build === 'tall' ? -1 : build === 'stoop' ? 1 : 0;
    if (!hand && CA_FAR[fr] && !look.arm && sd.sl) caArm(g, CA_FAR[fr], pal, sd, ay);
    const A = hand ? CA_ARM.hold : fr === 1 ? CA_ARM.back : fr === 3 ? CA_ARM.fwd : CA_ARM.hang;
    if (tl) caArm(g, A.filter((q) => q[1] < 12 && q[2] !== 's' && q[2] !== 'o'), pal, sd, -2);   // 手臂也長
    if (rc === 'qigong') { caArm(g, A, Object.assign({}, pal, xjrCuPal()), { sl: 'c' }, ay); R(g, QG_PAT[2], 7, 11 + ay, 1, 1); } else caArm(g, A, rc === 'maomin' ? Object.assign({}, pal, { s: xjrMane(look.hair).m }) : pal, sd, ay);
    if (sd.pad) at(0, -tl, () => { R(g, OUT, 5, 9, 6, 3); R(g, bpal['2'], 6, 9, 3, 1); R(g, bpal.m, 6, 10, 4, 1); R(g, bpal.M, 9, 9, 1, 2); R(g, OUT, 6, 12, 4, 1); R(g, bpal.M, 6, 11, 4, 1); });   // 肩甲蓋在手臂上
  }
  // 3. 頭
  const head = chHeadRows(hid, d);
  at(hdx, hdy, () => {
    (rc === 'yanhuo' ? xjrFlamePX : PX)(g, head.rows, pal, 0, -head.top);
    const sway = side && fr === 5 && CA_SWAY[hid] ? -1 : 0;
    if (!kid && head.ov) { PX(g, sway ? head.ov.slice(0, 1) : head.ov, pal, 0, 9); if (sway) PX(g, head.ov.slice(1), pal, hid === 'pony' || hid === 'wild' ? 1 : sway, 10); }
    if (look.under && !kid) pcxUnder(g, look, d, pal);   // 主角戴帽時露出來的頭髮（art_pc.js）
    else if (look.fem && !kid && /^(helmet|cap|douli|hat)$/.test(look.head)) {   // 帽盔底下露一束馬尾（正面垂在左肩）
      if (back) PX(g, CA_HBOV.pony, pal, 0, 9); else if (side) { R(g, OUT, 1, 7, 3, 6); R(g, pal.h, 2, 7, 1, 4); R(g, pal.i, 2, 8, 1, 1); R(g, pal.H, 2, 11, 1, 1); } else { R(g, OUT, 0, 6, 3, 7); R(g, pal.h, 1, 7, 1, 5); R(g, pal.H, 1, 10, 1, 2); }
    }
    if (side) caFace(g, look, head, pal);
    else if (!back) {
      const r7 = head.rows[head.top + 7];
      if (r7[3] === 's' && r7[12] === 's') { const q = rgb(skin), bl = `rgb(${q[0]},${q[1] * .8 | 0},${q[2] * .84 | 0})`; R(g, bl, 3, 7, 1, 1); R(g, bl, 12, 7, 1, 1); }
      chFace(g, look, head, pal);
    }
    if (rc) xjrTop(RC);
    chHeadAdd(g, look, d);
  });
  // 4. 配件：盔纓、面罩、圍巾、眼罩、肩上的雪
  const oy = hdy - hy;
  if (look.plume) { R(g, '#d8433b', 7 + hdx, oy, 2, 2); R(g, '#f08a7a', 7 + hdx, oy, 1, 1); if (side) { R(g, '#d8433b', 5 + hdx, oy, 2, 1); R(g, '#a82c2a', 4 + hdx, oy + 1, 2, 1); } }
  if (look.mask && !back) { const M = '#8c2f32', m = '#6a2030'; if (side) at(hdx, oy, () => { R(g, M, 7, 7, 6, 2); R(g, m, 7, 8, 5, 1); R(g, OUT, 12, 8, 1, 1); R(g, m, 4, 7, 3, 1); }); else { R(g, M, 4 + hdx, 8 + oy, 8, 1); R(g, m, 9 + hdx, 8 + oy, 3, 1); R(g, M, 3 + hdx, 7 + oy, 1, 1); R(g, M, 12 + hdx, 7 + oy, 1, 1); } }
  if (look.scarf) at(0, -tl, () => {
    if (side) { R(g, '#f0685a', 5, 9, 2, 1); R(g, '#d8433b', 7, 9, 4, 1); R(g, OUT, 2, 9, 3, fr & 1 ? 3 : 4); R(g, '#d8433b', 3, 9, 2, 1); if (fr & 1) { R(g, OUT, 0, 9, 3, 3); R(g, '#b3322c', 1, 10, 3, 1); } else R(g, '#b3322c', 3, 10, 1, 2); }   // 走起來尾巴往後飄
    else { R(g, '#d8433b', 4, 9, 8, 1); R(g, '#f0685a', 4, 9, 3, 1); R(g, '#b3322c', back ? 5 : 10, 10, 2, 3); R(g, '#d8433b', back ? 5 : 10, 10, 1, 2); }
  });
  if (look.patch) at(hdx, oy, () => { if (side) { R(g, OUT, 9, 6, 3, 2); R(g, OUT, 3, 5, 9, 1); return; } if (!back) R(g, OUT, 4, 6, 3, 2); R(g, OUT, 3, 5, 10, 1); });
  if (look.snowy) { for (const [x, y] of side ? [[5, 9], [6, 9], [4, 10], [9, 9]] : [[4, 9], [5, 9], [10, 9], [11, 9], [3, 10]]) R(g, '#f4f6fa', x, y - tl, 1, 1); at(hdx, hdy, () => { R(g, '#f4f6fa', 6, 1 - head.top, 3, 1); }); }
  // 5. 前面的東西
  if (rc) xjrOver(RC, 0);
  if (bk && !back && !side && bk.fw) at(0, ky - bu, () => bk.fw(g));
  if (hand && !back) at(hx + kx, ky, drawHand);
  if (bk && back && bk.bb) at(0, ky - bu, () => { bk.bb(g); chAcc(g, (CH_GC.back[look.back] || {}).b, look.gc); });
  if (rc) xjrOver(RC, 1);
  if (!side && look.arm && CH_ARM[look.arm] && !kid) at(-bx, 0, () => CH_ARM[look.arm](g));
  // 切成主體與上面多出的
  g.setTransform(1, 0, 0, 1, 0, 0);
  const [c, cg] = mkc(16, 16); cg.drawImage(cv, 0, -Y0);
  c.legs = kid ? 15 : legs ? 14 : 0;
  let top = null; const td = g.getImageData(0, 0, 16, Y0).data;
  let first = Y0; for (let i = 3; i < td.length; i += 4) if (td[i]) { first = (i >> 2) / 16 | 0; break; }
  if (first < Y0) { const h = Y0 - first, [tc2, tg2] = mkc(16, h); tg2.drawImage(cv, 0, -first); tc2.h = h; top = tc2; }
  const out = { c, top }; CH_SPR.set(key, out); return out;
}
// 腰帶：那一列除了外框、手、空的，換成帶子色（右邊兩格暗）
function chSash(r) { const s = r.replace(/[^.osSu]/g, 'a'); return s.replace(/a(a?)(?=[^a]*$)/, (m) => 'A'.repeat(m.length)); }
function chMix(a, b, t) { const x = rgb(a), y = rgb(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); }
// 頭的列：d 0 正面、1 背面、2 側面，回 { rows, top, ov }；9 列以上的往上凸
function chHeadRows(id, d) {
  const hd = CH_HEADS[id], f = hd ? hd.f : HEADS[id], rows = d === 2 ? CA_HS[id] : d ? f.slice(0, f.length - 9).concat(CA_HB[id]) : f;
  return { rows, top: rows.length - 9, ov: d === 2 ? CA_HSOV[id] : d ? CA_HBOV[id] : hd ? hd.ov : HEAD_OVER[id] };
}
// 臉上的：眼、眉、鬍、疤、痣、皺紋、面紋、臉上的灰
function chFace(g, look, head, pal) {
  const r6 = head.rows[head.top + 6], face = r6 && r6[5] === 'e' && r6[10] === 'e', sk = r6 && r6[4];
  if (!face) return;
  const S = pal[sk] || pal.s, D = pal.S;
  if (look.eye === 'narrow') { if (head.rows[head.top + 7][5] === 'E') { R(g, S, 5, 6, 1, 1); R(g, S, 10, 6, 1, 1); } }
  else if (look.eye === 'wide') { R(g, '#f4f0e6', 4, 6, 1, 2); R(g, '#f4f0e6', 11, 6, 1, 2); }
  else if (look.eye === 'closed') { R(g, S, 5, 6, 1, 2); R(g, S, 10, 6, 1, 2); R(g, OUT, 4, 7, 2, 1); R(g, OUT, 10, 7, 2, 1); }
  if (look.brow === 'thick') { R(g, pal.H, 4, 5, 3, 1); R(g, pal.H, 9, 5, 3, 1); }
  else if (look.brow === 'thin') { R(g, pal.H, 5, 5, 1, 1); R(g, pal.H, 10, 5, 1, 1); }
  if (look.wrinkle) { R(g, D, 5, 8, 1, 1); R(g, D, 10, 8, 1, 1); }
  if (look.paint) { R(g, look.paint, 4, 7, 1, 2); R(g, look.paint, 11, 7, 1, 2); R(g, look.paint, 7, 5, 2, 1); }
  if (look.scar) { R(g, '#b85a52', 9, 5, 1, 1); R(g, '#b85a52', 11, 6, 1, 1); R(g, '#b85a52', 11, 7, 1, 1); R(g, '#b85a52', 9, 4, 1, 1); }
  if (look.mole) R(g, '#4a2a22', 9, 8, 1, 1);
  if (look.dirty) { R(g, '#7a7068', 4, 7, 1, 2); R(g, '#7a7068', 5, 8, 1, 1); }
  const bs = look.beardStyle, B = pal.h, BH = pal.H;
  if (bs === 'stubble') { const st = chMix(pal.s, BH, .45); for (const [x, y] of [[3, 7], [12, 7], [4, 8], [6, 8], [9, 8], [11, 8]]) R(g, st, x, y, 1, 1); }
  else if (bs === 'mustache') { R(g, BH, 7, 7, 2, 1); R(g, BH, 5, 8, 2, 1); R(g, BH, 9, 8, 2, 1); }
  else if (bs === 'goatee') { R(g, BH, 7, 7, 2, 1); R(g, OUT, 6, 8, 4, 3); R(g, B, 7, 8, 2, 2); }
  else if (bs === 'full' || bs === 'long') {
    R(g, B, 3, 7, 1, 1); R(g, B, 12, 7, 1, 1); R(g, B, 4, 8, 8, 1); R(g, BH, 6, 7, 4, 1); R(g, OUT, 3, 9, 10, 1);
    if (bs === 'long') { R(g, OUT, 5, 9, 6, 4); R(g, OUT, 6, 13, 4, 1); R(g, B, 6, 9, 4, 3); R(g, BH, 7, 11, 2, 2); R(g, B, 4, 8, 8, 1); }
    else { R(g, OUT, 4, 9, 8, 1); R(g, B, 5, 9, 6, 1); }
  }
}
// 頭上的：耳環、髮簪、花（三個方向都畫）
function chHeadAdd(g, look, d) {
  const back = d === 1;
  if (d === 2) {
    if (look.earring) R(g, '#ecc85a', 6, 8, 1, 1);
    if (look.hairpin) { chLine(g, 5, 1, 3, -1, '#d9b45a'); R(g, look.hairpin, 2, -2, 2, 1); R(g, look.hairpin, 2, -1, 1, 1); }
    if (look.flower) { R(g, OUT, 4, 2, 3, 3); R(g, look.flower, 4, 3, 3, 1); R(g, look.flower, 5, 2, 1, 3); R(g, '#ffe27a', 5, 3, 1, 1); }
    return;
  }
  if (look.earring && !back) for (const x of [2, 13]) R(g, '#ecc85a', x, 8, 1, 1);
  if (look.hairpin) { chLine(g, back ? 5 : 10, 1, back ? 3 : 12, -1, '#d9b45a'); R(g, look.hairpin, back ? 2 : 13, -2, 1, 1); R(g, look.hairpin, back ? 3 : 12, -2, 1, 1); }
  if (look.flower) { const x = back ? 3 : 12, y = 3; R(g, OUT, x - 1, y - 1, 3, 3); R(g, look.flower, x - 1, y, 3, 1); R(g, look.flower, x, y - 1, 1, 3); R(g, '#ffe27a', x, y, 1, 1); }
}
// 往上多出的那張（沒有就 null）
function charTop(look, dir) { return look && !look.spr && !look.mist && !look.zz && (look.head || look.body) ? (CA_DRAWN.look === look && CA_DRAWN.dir === dir ? CA_DRAWN.out : chDraw(look, dir)).top : null; }
// 做事的動畫進行中（drawEnt）：同一個人拿掉 hand 的樣子，記住免得每幀新建
const CH_NOHAND = new WeakMap();
function chNoHand(look) { let v = CH_NOHAND.get(look); if (!v) { v = Object.assign({}, look); delete v.hand; CH_NOHAND.set(look, v); } return v; }
