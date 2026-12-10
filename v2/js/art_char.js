'use strict';
/* 小人的新零件（SPEC-V2-LOOK 第 3 節）：16 種頭與頭上的附加、13 種身體與身形、手上背上的東西、狀態層。
 * 介面：charSprite(look, back) 照舊回 16×16（主體，c.legs 照舊）；往上多出的（斗笠、髮髻、冠、槍尖、扁擔…）
 * 另由 charTop(look, back) 回一張 16 寬、c.h 高（≤6）的小圖，畫在主體正上方；沒有就回 null。
 * 只有舊欄位的 look 不經過這裡（照舊由 art.js 畫），所以舊的樣子逐像素不變。
 * 座標：主體左上是 (0,0)，往上多出的是負的 y；人臉朝右（鏡射由 drawEnt 做），持物在右手邊（x 12 那隻手）。 */

// 字母：o 外框、e 眼、h/H 髮、s/S 膚、y/Y 帽巾（look.hat，各頭有自己的預設色）、c/C 衣、p 褲、b 鞋、w/W 飾邊（look.trim）、
// m/M 金屬、r 紅、g/G 金、f/F 毛、t/T 草、k/K 黑紗、n/N 儺面木、v 白（眼白、牙）、q/Q 袈裟、a/A 腰帶（look.sash）、l/L 皮、z 補丁
const CH_FIX = { m: '#c3c7d4', M: '#8e92a3', r: '#d8433b', g: '#ecc85a', G: '#a8842e', f: '#ece2cc', F: '#b8a688', t: '#d6b866', T: '#a08640', k: '#2e2a36', K: '#4a4556', n: '#d89a48', N: '#9a5a26', v: '#f4ecd8', l: '#9a6a3e', L: '#6e4a2a', z: '#b8a27a', b: '#4a3528' };

/* ---------- 頭：f 正面 9 列（前面可再多 top 列，在第 0 列之上）；ov 疊在身體上（第 9 列起）；b／bov 背面；bc 背面臉換成什麼 ---------- */
const CH_HEADS = {
  topknot: { top: 2, hat: '#6a4a2a', f: ['......oooo......', '.....ohhHho.....', '.....oHyyHo.....', '....oooooooo....', '...ohhhhhhhho...', '..ohhhhhhhhhho..', '..ohhhhhhhhhho..', '..ohssssssssho..', '..ohsessssesho..', '..ossessssesso..', '...osssssssso...'] },
  pony: { hat: '#c2402e', f: ['................', '....oooooooo....', '...ohhhhhhhho...', '..ohhhhhhhhhho..', '.oohhhhhhhhhho..', 'ohyohsssssshho..', 'ohhohsessssesho.', 'oHhossessssesso.', 'oHHoosssssssoo..'],
    ov: ['.oHo............', '..o.............'],
    b: ['................', '....oooooooo....', '...ohhhhhhhho...', '..ohhhhhhhhhho..', '..ohhhhyyhhhho..', '..ohhhoHhohhho..', '..ohhhohHohhho..', '..ohhhoHhohhho..', '...ohhohHohho...'],
    bov: ['.....ohHho......', '......oHo.......', '......oho.......', '.......o........'] },
  braid: { hat: '#c2402e', f: ['................', '....oooooooo....', '...ohhhhhhhho...', '..ohhhhhhhhhho..', '..ohhhhhhhhhho..', '..ohhsssssshho..', '..ohsessssesho..', '..ohsessssesho..', '...osssssssoho..'],
    ov: ['..........ohHo..', '..........oHho..', '..........ohHo..', '..........oyyo..', '...........oo...'],
    b: ['................', '....oooooooo....', '...ohhhhhhhho...', '..ohhhhhhhhhho..', '..ohhhhhhhhhho..', '..ohhhhhhhhhho..', '..ohhhhHHhhhho..', '..ohhhoHhohhho..', '...ohhohHohho...'],
    bov: ['......ohHo......', '......oHho......', '......ohHo......', '......oHho......', '......oyyo......', '.......oo.......'] },
  twin: { top: 1, hat: '#c2402e', f: ['..ooo......ooo..', '.ohhho....ohhho.', '.ohHhooooooHhho.', '..oyohhhhhhoyo..', '..ohhhhhhhhhho..', '..ohhhhhhhhhho..', '..ohhsssssshho..', '..ohsessssesho..', '..ossessssesso..', '...osssssssso...'] },
  kerchief: { hat: '#5a6e8e', f: ['................', '....oooooooo....', '...oyyyyyyyyo...', '..oyyyyyyyyyyo..', '..oYYYYYYYYYYo..', '..ohssssssssho..', '..ohsessssesho..', '..ossessssesso..', '...osssssssso...'],
    b: ['................', '....oooooooo....', '...oyyyyyyyyo...', '..oyyyyyyyyyyo..', '..oYYYYYYYYYYo..', '..ohhhhyyhhhho..', '..ohhhoYYohhho..', '..ohhhhYYhhhho..', '...ohhhhhhhho...'] },
  douli: { top: 3, hat: '#d6b866', f: ['.......oo.......', '.....ooyYoo.....', '...ooyyyyYYoo...', '.ooyyyyyyyyYYoo.', 'oyyyyyyyyyyyyYYo', 'oYYYYYYYYYYYYYYo', '.ooohhhhhhhhooo.', '..ohSSSSSSSSho..', '..ohsessssesho..', '..ossessssesso..', '...osssssssso...'],
    bc: 'h' },
  cap: { top: 1, hat: '#3a3442', f: ['.......oo.......', '......orro......', '....oooooooo....', '...oyyyYyyyyo...', '..oyyyyYyyyyyo..', '..oYYYYYYYYYYo..', '..ohssssssssho..', '..ohsessssesho..', '..ossessssesso..', '...osssssssso...'] },
  futou: { top: 2, f: ['.....oooooo.....', '....okkkkKko....', '....okkkkKko....', '...okkkkkkkko...', 'ooookkkkkkkkoooo', 'kkkkKKKKKKKKkkkk', 'ooooKKKKKKKKoooo', '..ohssssssssho..', '..ohsessssesho..', '..ossessssesso..', '...osssssssso...'] },
  crown: { top: 3, f: ['......oooo......', '.....oggGgo.....', '...vvoGgGgovv...', '.....ohhhho.....', '....oooooooo....', '...ohhhhhhhho...', '..ohhhhhhhhhho..', '..ohhhhhhhhhho..', '..ohssssssssho..', '..ohsessssesho..', '..ossessssesso..', '...osssssssso...'] },
  furcap: { top: 1, hat: '#6e4a2e', f: ['.....oooooo.....', '....oyyyyyyo....', '...oyyyyyyyYo...', '..oyyyyyyyyYYo..', '.offffffffffffo.', '.ofFffFfFffFffo.', '..ofSSSSSSSSfo..', '..ofsessssesfo..', '..ofsessssesfo..', '...oFssssssFo...'] },
  turban: { top: 1, hat: '#e6dcc4', f: ['....oooooooo....', '...oyyyyYyyyo...', '..oyyyYyyyyYyo..', '.oyyYyyyyYyyyyo.', '.oYyyyyrryyyYyo.', '..oYYYYYYYYYYo..', '..ohssssssssho..', '..ohsessssesho..', '..ossessssesso..', '...osssssssso...'],
    b: ['...oyyyyYyyyo...', '..oyyyYyyyyYyo..', '.oyyYyyyyYyyyyo.', '.oYyyyYyyyyYyyo.', '..oYYYYYYYYYYo..', '..ohhhhhhhhhho..', '..ohhhhhhhhhho..', '..ohhhhhhhhhho..', '...ohhhhhhhho...'] },
  veil: { hat: '#5a4a72', f: ['................', '....oooooooo....', '...ohhhhhhhho...', '..ohhhhhhhhhho..', '..ohhhhhhhhhho..', '..ohhsssssshho..', '..ohsessssesho..', '..ohyyyyyyyyho..', '...oyyyyyyyyo...'],
    ov: ['....oyyyyyyo....', '.....oYyyYo.....', '......oYYo......', '.......oo.......'], b: ['................', '....oooooooo....', '...ohhhhhhhho...', '..ohhhhhhhhhho..', '..ohhhhhhhhhho..', '..ohhhhhhhhhho..', '..ohhhhhhhhhho..', '..oyyyyyyyyyyo..', '...ohhhyyhhho...'], bov: ['.......yy.......', '.......Yo.......'] },
  nuo: { top: 2, f: ['..oo........oo..', '..oNo......oNo..', '...oNo....oNo...', '....oooooooo....', '...ohhhhhhhho...', '..ohonnnnnnoho..', '..oonNNnnNNnoo..', '..onvvnnnnvvno..', '..onvonnnnovno..', '..onrnnnnnnrno..', '...onovovovno...'],
    b: ['................', '....oooooooo....', '...ohhhhhhhho...', '..ohhhhhhhhhho..', '..ohhhhhhhhhho..', '..oNNNNNNNNNNo..', '..ohhhhhhhhhho..', '..ohhhhhhhhhho..', '...ohhhhhhhho...'] },
  band: { hat: '#b83a2e', f: ['....o.o..o.o....', '...ohohhohoho...', '...ohhhhhhhho...', '..ohhhhhhhhhho..', '.oyyyyyyyyyyyo..', 'oYohssssssssho..', '.o.ohsessssesho.', '..ossessssesso..', '...osssssssso...'],
    b: ['....o.o..o.o....', '...ohohhohoho...', '...ohhhhhhhho...', '..ohhhhhhhhhho..', '..oyyyyyyyyyyo..', '..ohhhhyYhhhho..', '..ohhhoYoYhhho..', '..ohhhhhhhhhho..', '...ohhhhhhhho...'] },
  tonsure: { bc: 's', f: ['................', '....oooooooo....', '...osssssssso...', '..osssDsDsDsso..', '..ossDsDsDssso..', '..osssssssssso..', '..ossessssesso..', '..ossessssesso..', '...osssssssso...'] },
  wild: { top: 1, f: ['....o...o...o...', '...oho.oho.oho..', '..ohhhohhhohhho.', '.ohhhhhhhhhhhhho', 'ohhhhhhhhhhhhho.', '.ohhHhhhHhhhHho.', '.ohhsHssHsHhho..', '.ohhsessssesho..', '.ohssessssesshho', '.oHossssssssoHo.'],
    ov: ['.oHo........oHo.', '..o..........o..'] }
};

/* ---------- 身體：f 7 列（第 9–15 列）；b 背面；legs 有沒有分開的兩條腿；w 腰在哪一列 ---------- */
const CH_BODIES = {
  short: { legs: 1, w: 12, f: ['....oooooooo....', '...occcccccco...', '..osccccccccso..', '..osCbbbbbbCso..', '...oppppppppo...', '....ovvoovvo....', '....obboobbo....'] },
  gown: { w: 12, f: ['....oooooooo....', '...occccCccco...', '..occcccCcccco..', '..osccccCcccso..', '...occccCccco...', '...occccCccco...', '...obCCCCCCbo...'],
    b: ['....oooooooo....', '...occcccccco...', '..occcccccccco..', '..osccccccccso..', '...occcccccco...', '...occcccccco...', '...obCCCCCCbo...'] },
  vest: { legs: 1, w: 13, f: ['....oooooooo....', '...owwwccwwwo...', '..ocwwwccwwwco..', '..oswwwccwwwso..', '...oWWWCCWWWo...', '....oppooppo....', '....obboobbo....'],
    b: ['....oooooooo....', '...owwwwwwwwo...', '..ocwwwwwwwwco..', '..oswwwwwwwwso..', '...oWWWWWWWWo...', '....oppooppo....', '....obboobbo....'] },
  furcoat: { legs: 1, w: 12, f: ['...offffffffo...', '..occFffffFcco..', '..occcccccccco..', '.offccccccccffo.', '..offffffffffo..', '....oppooppo....', '....obboobbo....'] },
  leather: { legs: 1, w: 13, f: ['....oooooooo....', '...olbllllblo...', '..ocllbllbllco..', '..osLLLbbLLLso..', '...obbbgbbbbo...', '....oppooppo....', '....obboobbo....'],
    b: ['....oooooooo....', '...olbllllblo...', '..ocllbllbllco..', '..osLLLbbLLLso..', '...obbbbbbbbo...', '....oppooppo....', '....obboobbo....'] },
  plate: { legs: 1, w: 13, f: ['..oooooooooooo..', '.ommmommmmommmo.', '.oMMMomMMmoMMMo.', '..osommmmmmoso..', '...oMMcMMcMMo...', '....oppooppo....', '....obboobbo....'] },
  kasaya: { w: 12, f: ['....oooooooo....', '...ocQqqqqqqo...', '..occcQqqqqqqo..', '..oscccQqqqqso..', '...oqqqqqqgqo...', '...oqqqqqqqqo...', '...oQQQQQQQQo...'],
    b: ['....oooooooo....', '...oqqqqqqQco...', '..oqqqqqqqQcco..', '..osqqqqqQcccso.', '...oqqqqqqqqo...', '...oqqqqqqqqo...', '...oQQQQQQQQo...'] },
  rag: { legs: 1, w: 12, f: ['....oooooooo....', '...occcccCcco...', '..occzzcccccco..', '..oscczzcCccso..', '...oCCoCCCoCo...', '....opsoopso....', '....ossoosso....'] },
  silk: { w: 12, f: ['....oooooooo....', '...owccccccwo...', '..occwccccwcco..', '..osaaaaaaaaso..', '..occCccccCcco..', '..occcccccccco..', '..owwwwwwwwwwo..'],
    b: ['....oooooooo....', '...owwwwwwwwo...', '..occcccccccco..', '..osaaaaaaaaso..', '..occcccccccco..', '..occcccccccco..', '..owwwwwwwwwwo..'] },
  bare: { legs: 1, w: 13, f: ['....oooooooo....', '...osssssssso...', '..ossSssssSsso..', '..osSssssssSso..', '...oaaaaaaaao...', '....oppooppo....', '....obboobbo....'] },
  skirt: { w: 12, f: ['....oooooooo....', '...occcccccco...', '..occcccccccco..', '..oswwwwwwwwso..', '...oppppppppo...', '..opppPppppPpo..', '..oPPPPPPPPPPo..'] },
  cloak: { legs: 1, w: 12, f: ['..oooooooooooo..', '.owwwwccccwwwwo.', '.owwwwccccwwwwo.', '.owwwwccccwwwwo.', '.oWWWWCCCCWWWWo.', '..oWoppooppoWo..', '....obboobbo....'],
    b: ['..oooooooooooo..', '.owwwwwwwwwwwwo.', '.owwwwwwwwwwwwo.', '.owwwwwwwwwwwwo.', '.oWWWWWWWWWWWWo.', '..oWWWWWWWWWWo..', '....obboobbo....'] },
  suoyi: { legs: 1, w: 0, f: ['...otttttttto...', '..ottTttttTtto..', '.otttTttttTttto.', '.otTtTtTtTtTtTo.', '..oToToToToToo..', '....oppooppo....', '....obboobbo....'] }
};
// 舊身體的腰在哪一列（畫 sash 用）
const CH_OLDW = { tunic: 13, dress: 12, apron: 13, robe: 12, armor: 13, kid: 0, bones: 0 };

const CH_NEWF = ['arm', 'fem', 'gc', 'beardStyle', 'brow', 'eye', 'scar', 'mole', 'wrinkle', 'paint', 'earring', 'hairpin', 'flower', 'build', 'sash', 'waist', 'hand', 'back', 'wet', 'snowy', 'dirty', 'blood', 'pale'];
function chIsNew(look) {
  if (CH_HEADS[look.head] || CH_BODIES[look.body]) return true;
  for (const k of CH_NEWF) if (look[k]) return true;
  return false;
}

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
const CH_SPR = new Map();
// 回 { c: 16×16 主體（c.legs）, top: 往上多出的那張或 null }
function chDraw(look, back) {
  const key = (back ? 'B' : 'F') + JSON.stringify(look);
  const hit = CH_SPR.get(key); if (hit) return hit;
  const Y0 = 6, [cv, g] = mkc(16, 16 + Y0); g.translate(0, Y0);
  let skin = SKIN[look.skin || 0]; if (look.pale) skin = chMix(skin, '#c6cfc0', .55);
  let hair = look.hair || '#3a2a22'; if (look.wet) hair = shade(hair, .68);
  const hd = CH_HEADS[look.head], hatc = look.hat || (hd && hd.hat) || '#d9b45a', cloth = look.cloth || '#888', trim = look.trim || '#f1ead8', sash = look.sash || (look.body === 'bare' ? '#6a4a2a' : '#c2402e');
  const kasaya = look.trim || '#b84a2e';
  const pal = Object.assign({}, CH_FIX, { o: OUT, e: OUT, h: hair, H: shade(hair, .78), s: skin, S: shade(skin, .8), D: shade(skin, .6), c: cloth, C: shade(cloth, .76), p: look.pants || '#4a4458', w: trim, W: shade(trim, .76), y: hatc, Y: shade(hatc, .78), a: sash, A: shade(sash, .76), q: kasaya, Q: shade(kasaya, .76) });
  if (CH_BODIES[look.body] === CH_BODIES.kasaya) { pal.w = pal.q; }
  const kid = !!look.kid, hy = kid ? 3 : 0;
  const build = kid ? '' : look.build || (look.fem ? 'thin' : '');   // fem：女身形換了甲（plook.js），肩照瘦的窄一格
  const hdx = build === 'stoop' ? 1 : 0, hdy = hy + (build === 'stoop' ? 1 : build === 'tall' ? -1 : 0);
  const bx = build === 'stout' ? 1 : build === 'thin' ? -1 : 0;   // 右手往外（stout）或往內（thin）多少
  const hand = !kid && look.hand && CH_HAND[look.hand], bk = look.back && CH_BACK[look.back], ky = kid ? 3 : 0, kx = kid ? -2 : 0;
  const at = (dx, dy, f) => { g.save(); g.translate(dx, dy); f(); g.restore(); };

  // 1. 背後的東西（正面）、拿著的東西（背面：被身體擋住）
  if (bk && !back && bk.bk) at(0, ky, () => { bk.bk(g); chAcc(g, (CH_GC.back[look.back] || {}).f, look.gc); });
  if (bk && bk.all && !kid) bk.all(g);
  if (hand && back) at(bx, 0, () => { hand(g, skin); chAcc(g, CH_GC.hand[look.hand], look.gc); });
  // 2. 身體
  const bd = CH_BODIES[look.body], obody = !bd;
  let rows = kid ? BODIES.kid : bd ? (back && bd.b) || bd.f : BODIES[look.body] || BODIES.tunic;
  if (back && obody && (look.body === 'apron' || look.body === 'robe')) rows = rows.map((r) => r.replace(/w/g, 'c'));
  if (!kid && (build === 'thin' || build === 'stout')) {
    const [tc, tg] = mkc(16, 7); PX(tg, rows, pal, 0, 0);
    if (build === 'stout') { g.drawImage(tc, 0, 9); g.drawImage(tc, 0, 0, 8, 7, -1, 9, 8, 7); g.drawImage(tc, 8, 0, 8, 7, 9, 9, 8, 7); }
    else { g.drawImage(tc, 0, 0, 8, 7, 1, 9, 8, 7); g.drawImage(tc, 8, 0, 8, 7, 7, 9, 8, 7); }
  } else if (build === 'tall') { PX(g, rows.slice(0, 3), pal, 0, 8); PX(g, rows.slice(2), pal, 0, 11); }
  else if (build === 'stoop') { PX(g, rows.slice(0, 2), pal, 0, 10); PX(g, rows.slice(3), pal, 0, 12); R(g, OUT, 2, 9, 3, 2); R(g, pal.C, 3, 10, 2, 1); }   // 背上拱起一塊
  else PX(g, rows, pal, 0, 9 + hy);
  // 腰帶、腰上的東西、衣上的血、肩上的雪
  const wy = kid ? 0 : bd ? bd.w : CH_OLDW[look.body] || 0;
  if (look.sash && wy && !(bd && /a/.test(bd.f.join('')))) chTint(g, Y0, wy, pal.a);
  if (look.waist && CH_WAIST[look.waist] && wy) at(-bx, 0, () => { CH_WAIST[look.waist](g, 12); chAcc(g, CH_GC.waist[look.waist], look.gc); });
  if (look.blood) { R(g, '#7a1c22', 9 + bx, 11, 2, 2); R(g, '#5a1218', 10 + bx, 12, 1, 2); R(g, '#7a1c22', 8 + bx, 12, 1, 1); }
  if (look.dirty) { R(g, '#6a625a', 5, 13, 2, 1); R(g, '#6a625a', 9, 11, 1, 1); }
  // 3. 頭
  const head = hd || HEADS[look.head] ? chHeadRows(look.head, back) : chHeadRows('short', back);
  at(hdx, hdy, () => {
    PX(g, head.rows, pal, 0, -head.top);
    if (!kid && head.ov) PX(g, head.ov, pal, 0, 9);
    if (!hd && HEAD_OVER[look.head] && !kid) PX(g, HEAD_OVER[look.head], pal, 0, 9);
    if (look.fem && !kid && /^(helmet|cap|douli|hat)$/.test(look.head)) { if (back) PX(g, CH_HEADS.pony.bov, pal, 0, 9); else { R(g, OUT, 0, 6, 3, 7); R(g, pal.h, 1, 7, 1, 5); R(g, pal.H, 1, 10, 1, 2); } }   // 帽盔底下露一束馬尾（正面垂在左肩）
    const r2 = head.rows[head.top + 2];
    if (r2 && r2[5] === 'h') { R(g, shade(hair, 1.25), 5, 2, 4, 1); R(g, shade(hair, 1.25), 4, 3, 2, 1); }
    if (back) { if (head.bc === 'h') { R(g, pal.H, 4, 7, 8, 1); R(g, pal.H, 7, 5, 1, 2); } }
    else {
      const r7 = head.rows[head.top + 7];
      if (r7[3] === 's' && r7[12] === 's') { const q = rgb(skin), bl = `rgb(${q[0]},${q[1] * .8 | 0},${q[2] * .84 | 0})`; R(g, bl, 3, 7, 1, 1); R(g, bl, 12, 7, 1, 1); }
      chFace(g, look, head, pal);
    }
    chHeadAdd(g, look, back, head, pal);
  });
  // 4. 舊的配件（同 art.js）
  if (look.plume) { R(g, '#d8433b', 7 + hdx, hdy - hy, 2, 2); R(g, '#f08a7a', 7 + hdx, hdy - hy, 1, 1); }
  if (look.mask && !back) R(g, '#8c2f32', 4 + hdx, 8 + hdy - hy, 8, 1), R(g, '#8c2f32', 3 + hdx, 7 + hdy - hy, 1, 1), R(g, '#8c2f32', 12 + hdx, 7 + hdy - hy, 1, 1);
  if (look.scarf) { R(g, '#d8433b', 4, 9, 8, 1); R(g, '#b3322c', back ? 5 : 10, 10, 2, 3); }
  if (look.patch) at(hdx, hdy - hy, () => { if (!back) R(g, OUT, 4, 6, 3, 2); R(g, OUT, 3, 5, 10, 1); });
  if (look.snowy) { for (const [x, y] of [[4, 9], [5, 9], [10, 9], [11, 9], [3, 10]]) R(g, '#f4f6fa', x, y, 1, 1); at(hdx, hdy, () => { R(g, '#f4f6fa', 6, 1 - (head.top ? head.top : 0), 3, 1); }); }
  // 5. 前面的東西
  if (bk && !back && bk.fw) at(0, ky, () => bk.fw(g));
  if (hand && !back) at(bx + kx, ky, () => { hand(g, skin); chAcc(g, CH_GC.hand[look.hand], look.gc); });
  if (bk && back && bk.bb) at(0, ky, () => { bk.bb(g); chAcc(g, (CH_GC.back[look.back] || {}).b, look.gc); });
  if (look.arm && CH_ARM[look.arm] && !kid) at(-bx, 0, () => CH_ARM[look.arm](g));
  // 切成主體與上面多出的
  g.setTransform(1, 0, 0, 1, 0, 0);
  const [c, cg] = mkc(16, 16); cg.drawImage(cv, 0, -Y0);
  c.legs = kid ? 15 : bd ? (bd.legs ? 14 : 0) : LEGGED[look.body] ? 14 : 0;
  let top = null; const td = g.getImageData(0, 0, 16, Y0).data;
  let first = Y0; for (let i = 3; i < td.length; i += 4) if (td[i]) { first = (i >> 2) / 16 | 0; break; }
  if (first < Y0) { const h = Y0 - first, [tc, tg] = mkc(16, h); tg.drawImage(cv, 0, -first); tc.h = h; top = tc; }
  const out = { c, top }; CH_SPR.set(key, out); return out;
}
function chMix(a, b, t) { const x = rgb(a), y = rgb(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); }
// 腰帶：那一列上不是外框、不是空的像素換成帶子色
function chTint(g, Y0, y, col) {
  const d = g.getImageData(0, y + Y0, 16, 1).data, o = rgb(OUT);
  g.fillStyle = col; for (let x = 1; x < 15; x++) { const i = x * 4; if (d[i + 3] && !(d[i] === o[0] && d[i + 1] === o[1] && d[i + 2] === o[2])) g.fillRect(x, y, 1, 1); }
}
// 頭的列（正面或背面），回 { rows, top, ov, bc }
function chHeadRows(id, back) {
  const hd = CH_HEADS[id];
  if (!hd) { const bc = BACKCH[id] || 'h', f = HEADS[id]; return { rows: back ? f.map((r, i) => i < 4 ? r : r.replace(/[seS]/g, bc)) : f, top: 0, bc }; }
  const top = hd.top || 0, bc = hd.bc || 'h';
  if (!back) return { rows: hd.f, top, ov: hd.ov, bc };
  if (hd.b) return { rows: hd.top ? hd.f.slice(0, top).concat(hd.b) : hd.b, top, ov: hd.bov, bc: 0 };
  return { rows: hd.f.map((r, i) => i < top + 4 ? r : r.replace(/[seSvnNr]/g, bc)), top, ov: hd.bov, bc };
}
// 臉上的：眼、眉、鬍、疤、痣、皺紋、面紋、臉上的灰
function chFace(g, look, head, pal) {
  const r6 = head.rows[head.top + 6], face = r6 && r6[5] === 'e' && r6[10] === 'e', sk = r6 && r6[4];
  if (!face) return;
  const S = pal[sk] || pal.s, D = pal.S;
  if (look.eye === 'narrow') { R(g, S, 5, 6, 1, 1); R(g, S, 10, 6, 1, 1); }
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
// 頭上的：耳環、髮簪、花（正面背面都畫）
function chHeadAdd(g, look, back, head, pal) {
  if (look.earring) { const xs = back ? [] : [2, 13]; for (const x of xs) { R(g, '#ecc85a', x, 8, 1, 1); } }
  if (look.hairpin) { chLine(g, back ? 5 : 10, 1, back ? 3 : 12, -1, '#d9b45a'); R(g, look.hairpin, back ? 2 : 13, -2, 1, 1); R(g, look.hairpin, back ? 3 : 12, -2, 1, 1); }
  if (look.flower) { const x = back ? 3 : 12, y = 3; R(g, OUT, x - 1, y - 1, 3, 3); R(g, look.flower, x - 1, y, 3, 1); R(g, look.flower, x, y - 1, 1, 3); R(g, '#ffe27a', x, y, 1, 1); }
}
// 往上多出的那張（沒有就 null）
function charTop(look, back) { return look && !look.spr && !look.mist && !look.zz && chIsNew(look) ? chDraw(look, back).top : null; }
{ const CS0 = charSprite; charSprite = function (look, back) { return look && !look.spr && !look.mist && chIsNew(look) ? chDraw(look, back).c : CS0(look, back); }; }
// 做事的動畫進行中（drawEnt）：同一個人拿掉 hand 的樣子，記住免得每幀新建
const CH_NOHAND = new WeakMap();
function chNoHand(look) { let v = CH_NOHAND.get(look); if (!v) { v = Object.assign({}, look); delete v.hand; CH_NOHAND.set(look, v); } return v; }
