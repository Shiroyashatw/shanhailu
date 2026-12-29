'use strict';
/* V2-R2a 三族的祭典（docs/specs/batch51/b51_R2a.md；數字 num_R2a.md；畫 art_race_fest.js）。接在 fest_local.js 的 FLX 那一套上。
 *   逐日祭（夸父，寒原冰部營地東南，夏 20–21 日）：迎日、逐日跑（在地圖上真的跑）、立杖成林許願、大鍋宴。單狐邊春村過小的。
 *   乘黃祭（白民，鎮西北郊枯柳村，春 25–26 日）：洗獸披彩、百獸巡行（帶牲口跟隊）、喚獸會、放歸。說明寫溪口村，但那是教學圖、離開就回不去，改到白民最多的枯柳村。
 *   歸羽節（羽民，黑水渡碼頭與異國角落，秋 5–6 日）：船到、放羽、踏竿會（在水上的木樁走）、羽衣市、送船。下雨踏竿會取消，改在屋簷下說書。
 * 人站哪裡：wnrNow() 每拍算一次（以 S.t 與地圖為鍵），一個時段一份位子表；登記一個 npcActAdd，沒有節的日子第一行就回。
 * 存檔 S.wn（參加過才建）：run 跑到哪、z 木杖、p 巡行、c 彩繩、h 喚獸會、g 野馬、y 放羽、tg 踏竿會、ti 名號。都帶年份 y，隔年自然作廢；缺的欄位當沒有。
 * 測試鉤：window.WNR_ROLL（0–1，檢定一律用它）。 */

const WNR = {
  AFTER: 3, PREP: 2,
  RUN: { from: 480, to: 690, start: [76, 64], stone: [107, 64], base: [75, 85, 95, 105], max: 180, gold: [30, 20, 10], soup: 30, slow: .25 },
  ZH: { cost: 8, cap: 6, cold: .87, pace: .035 },
  PAR: { from: 780, lag: 4, near: 2 },
  CALL: { from: 540, to: 690, gold: [30, 20, 10] },
  FEAST: { from: 1020, to: 1320, sat: 70 },
  YU: { from: 1050, to: 1170, ferry: .91, shop: .91 },
  TG: { from: 540, to: 690, gold: [30, 20, 10] },
  WILD: 30, BOND: 1.2
};
const WNR_ID = { wn_zhu: ['kuafu', 0], wn_huang: ['baimin', 1], wn_gui: ['yumin', 2] };
const WNR_IDS = Object.keys(WNR_ID), WNR_MAP = { hanyuan: 'wn_zhu', xibei: 'wn_huang', heishui: 'wn_gui' };
const wnrS = () => S.wn || (S.wn = {});
const wnrY = () => flYear(S.t), wnrM = () => SHL_TIME.minOfDay(S.t);
// 今年那一筆；mk 沒有就開一筆
const wnrRec = (k, mk) => { const r = S.wn && S.wn[k]; if (r && r.y === wnrY()) return r; return mk ? (wnrS()[k] = Object.assign({ y: wnrY() }, mk)) : null; };
const wnrFx = (k) => { const r = S && S.wn && S.wn[k]; return r && r.until > S.t ? r : null; };
const wnrRoll = () => (window.WNR_ROLL !== undefined ? window.WNR_ROLL : rnd());
const wnrRain = () => /rain|downpour|storm|snow|blizzard/.test(wxNow());
const wnrGate = (id, k, m) => { const w = wnrNow(); return !!w && w.id === id && w.k === k && w.m >= m[0] && w.m < m[1]; };

/* ---------- 場地 ---------- */
const WNR_WATERS = [[84, 63], [92, 66], [100, 63]];
const WNR_POTS = [[100, 60], [105, 60], [102, 67]];
const WNR_POLES = [[73, 67], [76, 67], [79, 67], [84, 67], [87, 67], [90, 67], [74, 70], [77, 70], [80, 70], [83, 70], [86, 70], [89, 70]];
const WNR_TUBS = [[66, 62], [72, 62], [78, 62], [84, 62]];
const WNR_PILES = Array.from({ length: 10 }, (_, i) => [67 + i, 67, [0, 1, 0, 2, 1, 0, 2, 0, 1, 0][i]]);
const WNR_TAI = [72, 60];

FLX.wn_zhu = { n: '逐日祭', where: '寒原・冰部營地外', map: 'hanyuan', at: [1, 20], days: 2, hours: [240, 1380], who: () => false,
  deco: [[102, 61, O.WNR_DRUM], [108, 64, O.WNR_SUNST], [72, 63, O.WNR_FLAG, 0], [75, 66, O.WNR_FLAG, 0], [98, 55, O.WNR_FLAG, 0], [107, 68, O.WNR_FLAG, 0],
    [97, 62, O.WNR_LAMP, 0], [107, 61, O.WNR_LAMP, 0], [93, 63, O.WNR_LAMP, 0], [81, 68, O.WNR_LAMP, 0], [94, 61, O.WNR_STALL, 0]].concat(WNR_WATERS.map(([x, y]) => [x, y, O.WNR_WATER, 0])) };
FLX.wn_huang = { n: '乘黃祭', where: '鎮西北郊・枯柳村', map: 'xibei', at: [0, 25], days: 2, hours: [360, 1320], who: () => false,
  deco: WNR_TUBS.map(([x, y]) => [x, y, O.WNR_TUB, 0]).concat([[61, 58, O.WNR_FLAG, 1], [61, 64, O.WNR_FLAG, 1], [90, 58, O.WNR_FLAG, 1], [90, 65, O.WNR_FLAG, 1], [70, 65, O.WNR_LAMP, 1], [79, 65, O.WNR_LAMP, 1], [70, 58, O.WNR_LAMP, 1], [79, 58, O.WNR_LAMP, 1],
    [76, 64, O.WNR_HAY], [82, 59, O.WNR_HAY], [87, 61, O.WNR_HAY], [68, 58, O.WNR_STALL, 1]]) };
FLX.wn_gui = { n: '歸羽節', where: '黑水渡・碼頭與異國角落', map: 'heishui', at: [2, 5], days: 2, hours: [420, 1320], who: () => false,
  deco: [[WNR_TAI[0], WNR_TAI[1], O.WNR_TAI], [64, 56, O.WNR_FSTR], [69, 56, O.WNR_FSTR], [75, 56, O.WNR_FSTR], [69, 45, O.WNR_FSTR], [66, 55, O.WNR_LAMP, 2], [72, 55, O.WNR_LAMP, 2], [78, 58, O.WNR_LAMP, 2],
    [68, 51, O.WNR_STALL, 2], [63, 58, O.WNR_FLAG, 2], [80, 59, O.WNR_FLAG, 2]].concat(WNR_PILES.map(([x, y, v]) => [x, y, O.WNR_PILE, v])) };
for (const id of WNR_IDS) { FL_IDS.push(id); flExtra(id); }
FL_LIT.set(O.WNR_LAMP, 2.8);
// 節前、節裡分時段、節後的擺設（節裡固定的在 FLX.deco）；k 是節的第幾天，節前是負的
function wnrDecoList(w) {
  const { id, k, m } = w, on = k >= 0 && k < 2, pre = k < 0, L = [];
  if (id === 'wn_zhu') {
    if (pre) L.push([100, 60, O.WNR_PREP, 0], [93, 66, O.WNR_PREP, 0], ...(k === -1 ? [[98, 55, O.WNR_FLAG, 0]] : []));
    if (k === 1 && m >= 660) for (const [x, y] of WNR_POTS) L.push([x, y, O.WNR_POT, 0, 3.2]);
    const n = pre || (k === 0 && m < 780) ? 0 : k === 0 ? Math.min(11, 1 + ((m - 780) / 30 | 0)) : 11;
    for (let i = 0; i < n; i++) L.push([WNR_POLES[i][0], WNR_POLES[i][1], O.WNR_ZHANG, i % 4]);
    if (!pre && wnrRec('z')) L.push([WNR_POLES[11][0], WNR_POLES[11][1], O.WNR_ZHANG, 4]);
    if (k >= 2) L.push([98, 55, O.WNR_FLAG, 0], [100, 62, O.WNR_PREP, 0]);
  } else if (id === 'wn_huang') {
    if (pre) L.push([76, 64, O.WNR_PREP, 0], [70, 58, O.WNR_PREP, 0]);
    if (k === -1 || k >= 2) L.push([61, 58, O.WNR_FLAG, 1], [90, 58, O.WNR_FLAG, 1]);
    if (k >= 2) L.push([76, 64, O.WNR_HAY, 0]);
  } else {
    if (pre) L.push([72, 59, O.WNR_PREP, 0], ...(k === -1 ? [[69, 45, O.WNR_FSTR, 0]] : []));
    if (on && wnrBoatIn(w)) L.push([86, 61, O.WNR_BOAT, 0]);
    if (k >= 2) L.push([64, 56, O.WNR_FSTR, 0], [69, 56, O.WNR_FSTR, 0], [69, 45, O.WNR_FSTR, 0]);
  }
  return L;
}
const wnrBoatIn = (w) => (w.k === 0 && w.m >= 480) || (w.k === 1 && w.m < 1080);

/* ---------- 節裡才來的人 ---------- */
const wnrKf = (cloth, o) => flL(Object.assign({ race: 'kuafu', head: 'band', hat: '#e8603a', hair: '#3a2a22', skin: 1, body: 'leather', cloth, pants: '#4a3a34', brow: 'thick' }, o));
const wnrBm = (cloth, o) => flL(Object.assign({ race: 'baimin', head: 'long', skin: 0, body: 'gown', cloth, trim: '#f0e8d8' }, o));
const wnrYu = (cloth, o) => flL(Object.assign({ race: 'yumin', head: 'short', hair: '#e8e4f0', skin: 0, body: 'dress', cloth, trim: '#ffffff' }, o));
const wnrP = (f, id, n, role, temper, pos, look, lines, o) => { FL_NPC[id] = [f, n, role, 'drifter', temper, pos, look, lines, o]; };
wnrP('wn_zhu', 'wn_za0', '逐日長者', '敲迎日鼓的', 'frank', [101, 61], wnrKf('#a83a28', { hair: '#d8d4cc', beardStyle: 'full', body: 'furcoat' }), ['「太陽在東邊，腳在底下，夠了。」', '「祖上追到渴死，我們追一趟就回來喝湯。」', '「寒原夏天還冷，才跑得起來。別處要熱昏的。」']);
[['跑頭一批的', '#c86a3a', '「不跟你比。我跟太陽比。」'], ['大腳阿嶺', '#6a8a5a', '「三桶水，一桶都別省。」'], ['綁紅帶的', '#5a7a9a', '「去年第三，今年要第二。」'], ['慢慢跑的', '#8a6a9a', '「跑最後的，湯最濃。」']]
  .forEach(([n, c, t], i) => wnrP('wn_zhu', 'wn_za' + (i + 1), n, '逐日跑', ['hot', 'mild', 'frank', 'quiet'][i], [78 + i, 66], wnrKf(c, { head: i % 2 ? 'short' : 'band', skin: 1 + i % 2, body: 'tunic' }), [t, ['「石頭摸到了才算數。」', '「背太重的，先把包袱放下。」', '「腿借你？借不了。」', '「急什麼，太陽明天還來。」'][i]]));
[['遞水的嬸子', '「喝一口再跑，喉嚨冒煙就慢了。」'], ['遞水的大叔', '「停一步，快十步。來，喝。」'], ['敲小鼓的', '「咚咚咚！腳跟著鼓走！」']]
  .forEach(([n, t], i) => wnrP('wn_zhu', 'wn_za' + (i + 5), n, '逐日跑・水站', 'mild', [WNR_WATERS[i][0] + 1, WNR_WATERS[i][1]], wnrKf(['#d89a4a', '#5a8a8a', '#b85a6a'][i], { head: i ? 'band' : 'bun', hat: '#f0b050' }), [t]));
wnrP('wn_zhu', 'wn_za8', '掌大鍋的', '大鍋宴', 'frank', [101, 59], wnrKf('#d8b070', { head: 'hood', body: 'robe', trim: '#e8603a' }), ['「一鍋兩百碗，不夠再煮。」', '「碗小的是孩子的，那個盆才是你的。」']);
wnrP('wn_zhu', 'wn_za9', '賣肉串的', '節攤', 'stingy', [95, 61], wnrKf('#8a5a3a', { head: 'hood' }), ['「一串頂一頓，不議價。」', '「果子埋在雪裡冰過，咬著會響。」']);
wnrP('wn_zhu', 'wn_zg0', '牆下的客人', '鎮北來看熱鬧', 'timid', [92, 62], flL({ head: 'furcap', hat: '#6a5a4a', cloth: '#5a6a8a', body: 'robe' }), ['「他們給我的那個碗，我能坐進去。」']);
wnrP('wn_zhu', 'wn_zg1', '趕車的客人', '西山來的', 'mild', [91, 62], wnrBm('#8a9ac0'), ['「牲口看他們跑，也想跟著跑。」']);

wnrP('wn_huang', 'wn_ha0', '白髮長者', '乘黃祭・領隊', 'mild', [74, 60], wnrBm('#c8a050', { hair: '#ffffff', beardStyle: 'full', hand: 'cane' }), ['「小轎空著，是留給牠的。」', '「不下鞭，不拉扯。牠肯走才算數。」', '「乘黃好多年沒來了。來不來，位子都要留。」']);
[['牽馬的', '#5a7aa8', '「牠聽得懂，你小聲點說。」'], ['牽牛的', '#7a9a6a', '「牛走多快，我們就走多快。」'], ['牽驢的', '#a87a8a', '「牠只肯跟唱歌的人走。我唱得不好。」'], ['抱羊的', '#8a7ab0', '「羊毛剛洗好，先別摸。」']]
  .forEach(([n, c, t], i) => wnrP('wn_huang', 'wn_ha' + (i + 1), n, '乘黃祭', ['quiet', 'mild', 'frank', 'timid'][i], [68 + i * 6, 63], wnrBm(c, { head: i % 2 ? 'bun' : 'long', body: i % 2 ? 'dress' : 'gown' }), [t]));
for (const i of [0, 1]) wnrP('wn_huang', 'wn_ha' + (i + 5), i ? '抬轎尾的' : '抬轎頭的', '乘黃祭', 'quiet', [73 + i, 59], wnrBm('#d8c8a0', { head: 'band', hat: '#d04a38', body: 'tunic' }), [i ? '「空的，可是不能晃。」' : '「一步一步，跟牛的腳步。」']);
wnrP('wn_huang', 'wn_ha7', '賣彩繩的', '節攤', 'frank', [69, 59], wnrBm('#6a9ab0', { head: 'bun', body: 'dress' }), ['「五色編一條，響聲要輕，不嚇牠。」', '「麥餅人能吃，馬也能吃。」']);
wnrP('wn_huang', 'wn_hg0', '鎮西的馬販', '外地來的', 'stingy', [64, 61], flL({ head: 'hat', hat: '#8a6a3a', cloth: '#7a5a4a' }), ['「我出三倍，他們不賣。說牠今天過節。」']);
wnrP('wn_huang', 'wn_hg1', '看熱鬧的', '寒原來的', 'frank', [63, 60], wnrKf('#7a8a5a'), ['「那頂轎子，我一隻手就抬了。他們不讓。」']);
[['披彩的馬', 'horse', '（牠把頭湊過來，聞了聞你的手。）'], ['披彩的牛', 's3cow', '（牛慢慢眨了一下眼。）'], ['披彩的驢', 'donkey', '（驢甩甩耳朵，鈴鐺響了。）'], ['披彩的羊', 's3sheep', '（羊毛洗得蓬蓬的，像一朵雲。）'], ['空的小轎', 'jiao', '轎子裡鋪著黃墊子，沒有人坐。白民說，那是乘黃的位子。']]
  .forEach(([n, b, t], i) => wnrP('wn_huang', 'wn_hb' + i, n, '乘黃祭', 'quiet', [69 + i * 5, 64], { spr: 's3cow' }, [t], { wnrB: b }));

const WNR_YN = ['領船的羽民', '帶信的羽民', '吹笛的羽民', '曬翅的羽民', '接姊姊的', '背羽筐的', '數浪的羽民', '不走的羽民', '等船的羽民', '賣羽扇的'];
const WNR_YC = ['#6a9ac8', '#c88aa8', '#7ab89a', '#d8b06a', '#9a8ac8', '#5a8a9a', '#a8b8d8', '#b87a6a', '#8aa86a', '#d8c8e8'];
const WNR_YL = [['「風順，一夜就到。」', '「船輕，人輕，話也輕。」', '「帶兩船羽毛，換一船鹽回去。」'], ['「三十封信。有的寄了三年。」', '「她搬家了？問問。」'], ['「笛子空的，風自己會吹。」'], ['「別擋太陽。羽要曬透。」'], ['「她在這裡住了五年。今天看到了。」'],
  ['「筐是輕的，心是重的。」'], ['「一千零四下，看見碼頭。」'], ['「我住這裡。送他們，每年送。」', '「船小了。再看一會兒。」'], ['「明年輪到我回去。明年。」'], ['「扇子扇兩下就好，多了人會飄。」']];
WNR_YN.forEach((n, i) => wnrP('wn_gui', 'wn_ya' + i, n, i > 6 ? '住黑水渡的' : '坐船來的', ['mild', 'quiet', 'quiet', 'timid', 'mild', 'quiet', 'muddle', 'quiet', 'timid', 'mild'][i], [66 + i, 59],
  wnrYu(WNR_YC[i], { head: ['long', 'bun', 'short', 'band', 'bun', 'douli', 'short', 'long', 'braid', 'bun'][i], hair: ['#ffffff', '#d8d0e8', '#c8d8e8', '#f0e0d0', '#b8a8c8', '#e8e4f0', '#a8b8c8', '#d8d0e8', '#f0e8f8', '#c8b8a8'][i], hat: '#d8c890', body: i % 2 ? 'dress' : 'robe' }), WNR_YL[i]));
wnrP('wn_gui', 'wn_yg0', '寫紙條的人', '來放羽的', 'timid', [70, 59], flL({ head: 'bun', cloth: '#a86a7a', body: 'dress' }), ['「我不會寫字，請他們替我寫。寫了兩個字：平安。」']);
wnrP('wn_gui', 'wn_yg1', '看踏竿的人', '鎮上來的', 'hot', [69, 60], flL({ head: 'short', cloth: '#5a6a4a' }), ['「我去年第二根就掉下去了！」']);
for (const id of Object.keys(FL_NPC)) if (/^wn_/.test(id) && !DEF[id]) { flDefNpc(id); if (FL_NPC[id][6].race) DEF[id].race = FL_NPC[id][6].race; }
// 羽民坐船來、坐船走；放歸了的那匹馬不再回來
{ const W0 = flWant; flWant = function (id) {
  if (!W0(id)) return false; if (!id.startsWith('wn_')) return true; const w = wnrNow(); if (!w) return false;
  if (id === 'wn_hb0') return !(w.k === 1 && w.m >= 1110);
  if (/^wn_ya[0-6]$/.test(id)) return wnrBoatIn(w);
  return !(/^wn_y/.test(id) && w.k === 1 && w.m >= 1200);
}; }

const wnrWashing = () => { const w = wnrNow(); return !!w && w.k === 0; };   // 頭一天早上還沒繫彩繩

/* ---------- 今天、這一刻：每拍算一次 ---------- */
let WNR_C = { t: -1, m: '', S: null, w: null }, WNR_PL = { key: '', sp: null }, WNR_PF = -1;
function wnrNow() {
  const mp = mapId(); if (WNR_C.t === S.t && WNR_C.m === mp && WNR_C.S === S) return WNR_C.w;
  const id = WNR_MAP[mp]; let w = null;
  if (id) { const k = flDoy(S.t) - flStart(FLX[id]); if (k >= -WNR.PREP && k <= 1 + WNR.AFTER) w = { id, k, m: wnrM(), on: k >= 0 && k < 2 && wnrM() >= FLX[id].hours[0] && wnrM() < FLX[id].hours[1] }; }
  WNR_C = { t: S.t, m: mp, S, w }; return w;
}
// 圍著一點鬆鬆地站
const wnrRing = (ids, cx, cy) => ids.map((id, i) => { const r = i < 7 ? 2 : i < 16 ? 3.4 : 5, a = i * 2.4 + 1; return [id, Math.round(cx + Math.cos(a) * r * 1.3), Math.round(cy + Math.sin(a) * r * .8), i % 2 ? 1 : -1]; });
const WNR_RUNNERS = [1, 2, 3, 4].map(i => 'wn_za' + i), WNR_KF = ['hyn_hunter', 'hyn_campw', 'hyn_keeper', 'hyn_barter'], WNR_BMF = ['xb_wife', 'xb_old', 'xb_f1', 'xb_f2', 'xb_w1', 'xb_saltold'];
const wnrIds = (p, a, b) => Array.from({ length: b - a + 1 }, (_, i) => p + (a + i));
// 這一刻誰站哪：{ key 同一個鍵位子不變, L: [[代號, x, y, 朝右 1／朝左 −1]…], mv 會動的（直接擺過去） }
function wnrPlan(w) {
  const { id, k, m } = w;
  if (id === 'wn_zhu') {
    const vis = wnrIds('wn_za', 0, 8).concat('wn_zg0', 'wn_zg1'), all = vis.concat(WNR_KF, 'hyn_kid');
    const sell = ['wn_za9', 95, 61, -1];
    if (k === 0 && m < 375) return { key: 'dawn', L: [['wn_za0', 101, 61, 1], sell].concat(all.slice(1).map((e, i) => [e, 100 - i % 3, 56 + ((i / 3) | 0) * 2 + (i % 3 === 1 ? 1 : 0), 1])) };
    // 迎完日就往起跑線走，八點長者已經站在旗下
    if (k === 0 && m < WNR.RUN.to) {
      const st = [['wn_za0', 75, 63, 1], sell, ...WNR_WATERS.map(([x, y], i) => ['wn_za' + (5 + i), x + 1, y, -1]), ['wn_za8', 101, 59, 1]].concat(['wn_zg0', 'wn_zg1', ...WNR_KF, 'hyn_kid'].map((e, i) => [e, 80 + i * 3, i % 2 ? 67 : 63, i % 2 ? 1 : -1]));
      return { key: 'run', L: st, mv: WNR_RUNNERS.map((e, i) => { const p = wnrRunPos(i); return [e, p[0], p[1], p[2]]; }) };
    }
    if (k === 0 && m >= 780 && m < 1080 || k === 1 && m >= 480 && m < 900) return { key: 'zhang' + k, L: [sell].concat(all.map((e, i) => { const p = WNR_POLES[i % 12]; return [e, p[0] + (i < 12 ? 1 : -1), p[1] + (i < 12 ? 0 : 1), i < 12 ? -1 : 1]; })) };
    if (k === 1 && m >= WNR.FEAST.from && m < WNR.FEAST.to) return { key: 'feast', L: [sell].concat(all.map((e, i) => { const p = WNR_POTS[i % 3], o = [[-2, 0], [2, 0], [-2, 1], [2, 1], [0, 2], [-1, 2]][(i / 3) | 0]; return [e, p[0] + o[0], p[1] + o[1], o[0] < 0 ? 1 : -1]; })) };
    return { key: 'ring', L: [sell].concat(wnrRing(m < 1140 ? all : vis, 102, 63)) };
  }
  if (id === 'wn_huang') {
    const led = wnrIds('wn_ha', 1, 4), bs = wnrIds('wn_hb', 0, 4), oth = ['wn_ha0', 'wn_ha5', 'wn_ha6', 'wn_hg0', 'wn_hg1', ...WNR_BMF, 'xb_kid1'], sell = ['wn_ha7', 69, 59, -1];
    const jiao = [['wn_hb4', 75, 57, 1], ['wn_ha5', 74, 57, 1], ['wn_ha6', 76, 57, 1]];
    if (k === 0 && m >= 440 && m < 700) return { key: 'wash', L: [sell, ...jiao].concat(led.map((e, i) => [e, WNR_TUBS[i][0] + 1, 61, 1]), bs.slice(0, 4).map((e, i) => [e, WNR_TUBS[i][0] + 3, 62, -1]), wnrRing(oth.filter(e => !/ha[56]$/.test(e)), 75, 60)) };
    if (k === 0 && m >= WNR.PAR.from && wnrParIdx(m) < wnrRoute().length + 3) return { key: 'par', L: [sell].concat(['wn_hg0', 'wn_hg1', ...WNR_BMF, 'xb_kid1'].map((e, i) => [e, 66 + i * 2, i % 2 ? 60 : 61, -1])), mv: wnrParade(m) };
    if (k === 1 && m >= WNR.CALL.from && m < WNR.CALL.to) {
      const t = Math.floor((S.t % 40) / 2);
      return { key: 'call', L: [sell, ['wn_ha0', 72, 59, 1], ...jiao].concat(led.map((e, i) => [e, 67, 61 + i, 1]), oth.filter(e => !/ha[056]$/.test(e)).map((e, i) => [e, 66 + i * 2, i % 2 ? 58 : 57, 1])),
        mv: bs.slice(0, 4).map((e, i) => [e, Math.max(68, 85 - Math.min(t, i === 2 ? 7 : 20) * (i === 1 ? 1 : 2)), 61 + i, -1]) };
    }
    if (k === 1 && m >= 1020 && m < 1110) {
      const go = Math.max(0, Math.floor((m - 1080) / 2));
      return { key: 'free', L: [sell, ['wn_ha0', 86, 60, 1], ['wn_ha1', 86, 62, 1], ...jiao].concat(led.slice(1).concat(oth.filter(e => !/ha[056]$/.test(e))).map((e, i) => [e, 74 + (i % 6) * 2, i < 6 ? 60 : 63, 1]), bs.slice(1, 4).map((e, i) => [e, 82, 58 + i, 1])), mv: [['wn_hb0', Math.min(108, 89 + go * 2), 61, 1]] };
    }
    return { key: 'ring', L: [sell, ...jiao].concat(led.map((e, i) => [e, 72 + i * 4, 61, 1]), bs.slice(0, 4).map((e, i) => [e, 73 + i * 4, 63, -1]), wnrRing((m < 1140 ? oth : oth.slice(0, 5)).filter(e => !/ha[56]$/.test(e)), 75, 60)) };
  }
  const ya = wnrIds('wn_ya', 0, 8), ext = ['wn_yg0', 'wn_yg1'], sell = ['wn_ya9', 69, 52, -1], rain = wnrRain();
  if (rain && m >= 540 && m < 1050) return { key: 'eaves', L: [['wn_ya9', 69, 52, -1]].concat(ya.concat(ext).map((e, i) => [e, 72 + (i % 9), i < 9 ? 54 : 55, i % 2 ? 1 : -1])) };
  if (k === 0 && m < 540) return { key: 'come', L: [sell].concat(ya.concat(ext).map((e, i) => [e, 81 - (i % 5) * 2, 59 + (i % 2) + ((i / 5) | 0), -1])) };
  if (k === 0 && m >= WNR.YU.from - 20 && m < WNR.YU.to) return { key: 'yu', L: [sell].concat(wnrRing(ya.concat(ext, 'hs2_porter'), WNR_TAI[0], WNR_TAI[1])) };
  if (k === 1 && m >= WNR.TG.from && m < WNR.TG.to && !rain) {
    const T = (S.t / 2) | 0, who = 'wn_ya' + (((T / 13) | 0) % 7), st = T % 13, bad = strH('wn:tg' + ((T / 13) | 0)) % 3 === 0 ? 4 + strH('wn:tf' + ((T / 13) | 0)) % 4 : 99;
    const p = WNR_TG || st < 1 ? [66, 65] : st >= bad ? [66, 66] : st <= 10 ? WNR_PILES[st - 1] : [76, 65];
    const L = [sell].concat(ya.filter(e => e !== who).map((e, i) => (i < 2 ? [e, 66, 62 + i * 2, 1] : i < 4 ? [e, 77, 62 + (i - 2) * 2, -1] : [e, 68 + (i - 4) * 2, 61, 1])), ext.map((e, i) => [e, 69 + i * 4, 60, 1]));
    return { key: 'tg' + who, L, mv: [[who, p[0], p[1], 1]] };
  }
  if (k === 1 && m >= 990) return { key: m < 1080 ? 'board' : 'bye', L: [sell].concat(ya.concat(ext).map((e, i) => [e, 82 - (m < 1080 ? i % 5 : i - 7) * 2, 59 + (i % 2) + ((m < 1080 ? i / 5 : 0) | 0), 1])) };
  return { key: 'market', L: [sell].concat(wnrRing(ya.concat(ext), 68, 54)) };
}
// 位子表變成 代號 → [x, y, 朝哪, 會動]：找最近的空地，一格一人、不站門口、不壓擺設
function wnrSpots(w) {
  if (!w.on) return null; if (w.sp) return w.sp;
  const p = wnrPlan(w), key = [w.id, w.k, p.key, FL_KS.length].join();
  if (WNR_PL.key !== key || WNR_PL.S !== S) {
    const used = new Set((p.mv || []).map(a => K(a[1], a[2]))), sp = new Map();
    const ok = (x, y) => { const c = K(x, y); return passable(x, y) && !used.has(c) && OB[c] !== O.DOOR && !DIRS.some(([a, b]) => OB[K(x + a, y + b)] === O.DOOR); };
    for (const [e, x, y, fx] of p.L) {
      let at = null; for (let r = 0; r < 6 && !at; r++) for (let j = -r; j <= r && !at; j++) for (let i = -r; i <= r && !at; i++) if (Math.max(Math.abs(i), Math.abs(j)) === r && ok(x + i, y + j)) at = [x + i, y + j];
      if (at) { used.add(K(at[0], at[1])); sp.set(e, [at[0], at[1], fx, 0]); }
    }
    WNR_PL = { key, S, sp };
  }
  if (!p.mv) return (w.sp = WNR_PL.sp);
  const sp = new Map(WNR_PL.sp); for (const [e, x, y, fx] of p.mv) sp.set(e, [x, y, fx, 1]);
  return (w.sp = sp);
}
const wnrSpot = (defId) => { const w = wnrNow(), s = w && wnrSpots(w); return s && s.get(defId); };
function wnrTurn(e, d) {
  const w = wnrNow(); if (!w || !w.on) return false;
  const s = wnrSpots(w).get(d.id); if (!s) return false;
  const [x, y, fx, mv] = s; if (e.st === 's') e.st = 'n';
  if (e.x === x && e.y === y) { e.fx = fx; e.up = 0; e._path = null; e._wn = 1; if (!childIs(e)) wnrSay(e, w); return true; }
  if (P.x === x && P.y === y) return true;
  // 剛到這張圖、會動的、離得遠又沒人看見的：直接擺過去；其他人走過去，全圖一拍只找一條新路
  if (mv || !e._wn || (mdist(e, { x, y }) > 18 && mdist(e, P) > 16)) {
    const o = entAt(x, y); if (o && o !== e && !mv) { const f = wnrSpot(o.def); if (f && !(f[0] === x && f[1] === y) || !f) { if (o.k === 'mon') return true; const [ox, oy] = [e.x, e.y]; o.x = ox; o.y = oy; o._path = null; } else return true; }
    if (mv && e._wn && mdist(e, { x, y }) <= 3) { const ox = e.x; moveEnt(e, x, y); if (ox === x) e.fx = fx; } else { e.x = x; e.y = y; ANIM.delete(e.id); } e._wn = 1; e._path = null; return true;
  }
  const need = !e._path || e._pt !== K(x, y) || !e._path.length; if (need) { if (WNR_PF === S.t) return true; WNR_PF = S.t; }
  stepTo(e, x, y, 20000); return true;
}
npcActAdd(15, function wnrAct(e, d) { return wnrTurn(e, d); });
npcActAdd(5, function wnrAniAct(e, d) { return d.wnrB ? wnrTurn(e, d) || true : false; }, 1);
// 牲口是動物不是人
{ const E0 = flEnts; flEnts = function () { E0(); const w = wnrNow(); if (w && w.on && w.id === 'wn_huang') for (const e of S.ents) if (e.k === 'npc' && DEF[e.def].wnrB) e.k = 'ani'; }; }
// 頭上的話：同一個人兩小時一句，一拍全場最多一句
const WNR_SAY = {
  dawn: ['出來了！', '太陽，慢點走！', '腳先熱一熱。'], run: ['跑啊！', '喝口水！', '還有一半！'], zhang: ['插深一點。', '這根是我爹的。', '長成林子了。'], feast: ['再來一碗！', '坐，都坐。', '鍋底最香。'],
  wash: ['站好，刷耳後。', '水不涼吧？', '洗好了，真白。'], par: ['慢慢走。', '小轎來了。', '看那頭牛！'], call: ['過來，過來。', '別看草，看我。', '牠記得我！'], free: ['去吧。', '山裡草多。', '別回頭。'],
  come: ['到了。', '地，不晃。', '姊姊！'], yu: ['往東南。', '風接到了。', '家在那邊。'], tg: ['輕一點。', '別低頭。', '撲通！'], eaves: ['雨。等等。', '翅膀別淋。'], bye: ['看得見嗎。', '明年見。'], board: ['該走了。', '信帶好。'], market: ['摸摸看，軟的。', '這件不沾水。']
};
let WNR_SAYT = -99;
function wnrSay(e, w) {
  if (e._wnS > S.t || S.t - WNR_SAYT < 6 || HEAD || PANEL || mdist(e, P) > 9 || strH(e.id + S.t) % 9) return;
  const L = WNR_SAY[WNR_PL.key.split(',')[2].replace(/wn_ya\d|\d$/, '')]; if (!L) return;
  e._wnS = S.t + 120; WNR_SAYT = S.t; say(e, `「${L[strH(e.id + w.k + (w.m / 120 | 0)) % L.length]}」`, { ms: 1800 });
}
// 場子上有鼓、有火、有人：野獸不靠過來
{ const N0 = notices; notices = function (e) { const w = wnrNow(); return w && w.on && wnrField(P.x, P.y, w.id) && !(e.hp < e.mhp) ? false : N0(e); }; }
const wnrField = (x, y, id) => (id === 'wn_zhu' ? x >= 62 && y >= 54 && y <= 78 : id === 'wn_huang' ? x >= 58 && x <= 94 && y >= 56 && y <= 73 : y >= 42 && y <= 68 && x >= 60 && x <= 82);

/* ---------- 每格畫面：擺設；野獸退到場子外 ---------- */
let WNR_DK = 0;
{ const F0 = festSync; festSync = function () {
  F0(); if (!S || !P) return; const w = wnrNow(), h = w ? null : wnrHome();
  if (!w && !h) { if (WNR_DK) { WNR_DK = 0; nsaDeco('wn', null); } return; }
  WNR_DK = 1; const d = w || h; if (d.dl === undefined) d.dl = w ? wnrDecoList(w) : h.deco; nsaDeco('wn', d.dl);
  if (w && w.on && !w.clr) { w.clr = 1; const bad = (e) => e.k === 'mon' && !e.aw && !e.zq && wnrField(e.x, e.y, w.id); if (S.ents.some(bad)) S.ents = S.ents.filter(e => !bad(e)); }
}; }

/* ---------- 逐日跑 ---------- */
// 場上那一批幾點起跑：玩家在跑就跟玩家同一批，不然每 120 分鐘一批
const wnrRun = () => { const r = wnrRec('run'); return r && r.on ? r : null; };
const wnrRunT = (i) => Math.round(WNR.RUN.base[i] * (.95 + wr('wn:run' + i, wnrY(), 0) * .12));
function wnrRunPos(i) {
  const R = WNR.RUN, r = wnrRun(), t = r ? S.t - r.t0 : (wnrM() - R.from) % 120, L = (R.stone[0] - R.start[0]) * 2, q = Math.min(L, Math.max(0, Math.round(t * L / wnrRunT(i)))), out = q <= L / 2;
  if (q >= L) return [77 + i, 66, 1];
  return [out ? R.start[0] + q : R.stone[0] - (q - L / 2), i % 2 ? (out ? 64 : 65) : (out ? 65 : 64), out ? 1 : -1].map((v, j) => (j === 1 && q === 0 ? 63 + i : v));
}
function wnrRunGo() {
  const e = this, r = wnrRec('run');
  if (r && r.done) { e.line = '「今年跑過了。湯還有，腿歇著。」'; return; }
  if (!wnrGate('wn_zhu', 0, [WNR.RUN.from, WNR.RUN.to - 60])) { e.line = '「頭一天早上八點起跑，十點半以後不再發跑。」'; return; }
  if (mountRiding()) { e.line = '「太陽不騎馬。下來，用腳。」'; return; }
  // 長者還在走過來的路上就報名，會被當成跳過前兩桶水
  if (mdist(P, { x: WNR.RUN.start[0], y: WNR.RUN.start[1] }) > 5) { e.line = '「起跑在西頭紅日旗下。走，到那裡再報。」'; return; }
  wnrS().run = { y: wnrY(), on: 1, t0: S.t, leg: 0, w: [0, 0, 0], miss: 0 }; WNR_C.t = -1; headClose();
  log(`長者敲了一聲鼓，你跟四個夸父一起衝了出去。沿著冰道往東，三桶水都要停下來喝（撞上去），碰到東頭的日出石再跑回來。`, 'good'); UI.float(P.x, P.y, '跑！', '#ffd860'); UI.refresh();
}
function wnrRunTick() {
  const r = wnrRun(); if (!r) return; const R = WNR.RUN;
  if (S.t - r.t0 > R.max || mountRiding() || !wnrGate('wn_zhu', 0, [0, 1440])) { r.on = 0; log(mountRiding() ? '你騎上了坐騎，這一趟不算。' : '跑道上的人都回來喝湯了，這一趟不算。長者說，還早就再跑一次。', 'sys'); return; }
  if (!r.leg) {
    WNR_WATERS.forEach(([x], i) => { if (!r.w[i] && P.x >= x + 3) { r.w[i] = -1; r.miss++; log('你跳過了水桶。喉嚨開始冒煙，腳步慢了下來。', 'bad'); } });
    if ([0, 1].some(i => mdist(P, { x: R.stone[0] + i, y: R.stone[1] }) <= 1)) { r.leg = 1; WNR_WATERS.forEach((_, i) => { if (!r.w[i]) { r.w[i] = -1; r.miss++; } }); log('你一掌拍在日出石上，石頭被太陽曬得暖暖的。回頭跑！', 'good'); UI.float(P.x, P.y, '折回！', '#ffd860'); }
  } else if (P.x <= R.start[0] + 1 && P.y >= 62 && P.y <= 67) wnrRunEnd(r);
}
function wnrRunEnd(r) {
  r.on = 0; r.done = 1; r.t = S.t - r.t0; r.rank = 1 + [0, 1, 2, 3].filter(i => wnrRunT(i) < r.t).length; const n = r.rank;
  P.sat = Math.min(100, (P.sat || 0) + WNR.RUN.soup); P.fat = Math.min(100, (P.fat || 0) + 6);
  log(`你跑回紅日旗下，一共 ${r.t} 分鐘，第 ${n} 名。跑完的人都有一碗熱湯，你一口氣喝乾了。`, 'good'); UI.float(P.x, P.y, `第 ${n} 名`, '#ffd860');
  if (n <= 3) { wnrPrize(n, WNR.RUN.gold[n - 1], '逐日手', 'hanyuan'); addItem('wn_paizi', 1); log('長者把一塊畫著紅日的木牌掛到你脖子上。', 'good'); }
  loreAdd('c_wn_zhu', '逐日跑'); UI.stopAuto(); UI.refresh();
}
// 三場比賽共用：賞錢；第一名有名號，叫到明年
function wnrPrize(n, gold, title, map) { P.gold += gold; if (n === 1) wnrS().ti = { n: title, m: map, until: S.t + SHL_DATA.TIME.YEAR_DAYS * 1440 }; log(`賞銀 ${gold} 兩${n === 1 ? `，往後一年這裡的人叫你「${title}」` : ''}。`, 'good'); }
cupCallAdd(() => { const t = wnrFx('ti'); return t && t.m === mapId() ? t.n : ''; });
{ const F0 = stepMins; stepMins = function () {
  const W = S && S.wn; if (W) { const r = W.run, z = W.z; if (r && r.on && r.miss) P.pace = (P.pace || 0) + r.miss * WNR.RUN.slow; if (z && z.k === 'jiao' && z.until > S.t) P.pace = (P.pace || 0) - (z.kin ? 1.3 : 1) * WNR.ZH.pace; }
  return F0.apply(this, arguments);
}; }
const wnrHint = (act, st) => ({ how: '撞上去', act, t: '', st: st || '', off: false });
Object.assign(ODEF[O.WNR_WATER], {
  use(x, y) {
    const r = wnrRun(), i = WNR_WATERS.reduce((b, [wx], j) => (Math.abs(wx - x) < Math.abs(WNR_WATERS[b][0] - x) ? j : b), 0);
    if (!r) return UI.info('水桶', ODEF[O.WNR_WATER].t);
    if (r.w[i] === 1) return log('這一桶喝過了，快跑！'); if (r.w[i] === -1) r.miss--;
    r.w[i] = 1; passTime(2, {}); log('你停下來灌了一大口涼水，胸口舒服多了。', 'good'); UI.float(P.x, P.y, '咕嘟', '#a8e0f8');
  }, hint() { return wnrHint(wnrRun() ? '喝水' : '看水桶'); }
});
Object.assign(ODEF[O.WNR_DRUM], { use() { UI.info('大鼓', ODEF[O.WNR_DRUM].t); }, hint() { return wnrHint('看大鼓'); } });
Object.assign(ODEF[O.WNR_SUNST], { use() { wnrRunTick(); UI.info('日出石', ODEF[O.WNR_SUNST].t); }, hint() { return wnrHint('摸石頭'); } });

/* ---------- 立杖成林 ---------- */
const WNR_WISH = { li: ['力氣', '背得動更多'], han: ['耐寒', '身上冷得慢'], jiao: ['腳程', '走路快一點'] };
{ const F0 = carryCap; carryCap = function () { const z = wnrFx('z'); return F0.apply(this, arguments) + (z && z.k === 'li' ? WNR.ZH.cap + (z.kin ? 2 : 0) : 0); }; }
{ const F0 = coldRate; coldRate = function () { const v = F0.apply(this, arguments), z = wnrFx('z'); return v > 0 && z && z.k === 'han' ? v * (z.kin ? .83 : WNR.ZH.cold) : v; }; }
function wnrZhang() {
  const w = wnrNow(), t = '一根一根木杖插成了一片小林子，風一吹，頂上的葉子和布條沙沙響。';
  if (!w || w.id !== 'wn_zhu') return UI.info('木杖', t);
  if (wnrRec('z')) return UI.info('杖林', `${t}\n你那根綁著金穗，許的是「${WNR_WISH[wnrRec('z').k][0]}」。`);
  if (!w.on || w.k === 0 && w.m < 780) return UI.info('杖林', `${t}\n節裡才能插杖。`);
  const wood = countItem('wood') > 0, pay = (k) => () => {
    if (wood) takeItems('wood', 1); else if (P.gold < WNR.ZH.cost) return log('銀兩不夠。', 'bad'); else P.gold -= WNR.ZH.cost;
    const kin = xiIs('kuafu') ? 1 : 0; wnrS().z = { y: wnrY(), k, kin, until: S.t + SHL_DATA.TIME.YEAR_DAYS * 1440 }; WNR_C.t = -1; passTime(10, {}); UI.float(P.x, P.y, WNR_WISH[k][0], '#a0e070');
    log(`${wood ? '旁邊的夸父三兩下把你帶來的木料削成一根杖。' : '你買了一根木杖。'}你把它插進冰裡，許了「${WNR_WISH[k][0]}」。往後一年${WNR_WISH[k][1]}。`, 'good');
    if (kin) log('長者看了看你的手：「自家人插的，深一寸。」你的願比別人的靈一點。', 'good'); loreAdd('c_wn_zhu', '杖林'); UI.refresh();
  };
  UI.choice('插一根木杖許願', `祖上丟下的杖長成了林子。插一根，許一個願。${wood ? '用身上的柴一份，請人削。' : `買一根 ${WNR.ZH.cost} 兩。`}`, Object.keys(WNR_WISH).map(k => [`${WNR_WISH[k][0]}：${WNR_WISH[k][1]}`, pay(k)]));
}
Object.assign(ODEF[O.WNR_ZHANG], { use: wnrZhang, hint() { return wnrHint('插杖許願', '一年一根'); } });

/* ---------- 大鍋宴（單狐的小鍋也盛） ---------- */
function wnrPot() {
  const w = wnrNow(), h = !w && wnrHome(), big = w && w.id === 'wn_zhu' && w.k === 1 && w.m >= WNR.FEAST.from && w.m < WNR.FEAST.to;
  if (!big && !(h && h.m >= WNR.FEAST.from)) return UI.info('大鍋', '湯還在滾。掌鍋的說，太陽下山才開鍋。');
  if (wnrRec('pot')) return UI.info('大鍋', '你已經撐得站不直了。');
  wnrRec('pot', { n: 1 }); actRing(20, '坐下喝湯', () => {
    passTime(20, {}); P.sat = 100; P.fat = Math.max(0, (P.fat || 0) - 20); if (P.cold > 0) P.cold = Math.max(0, P.cold - 40);
    log(xiIs('kuafu') ? '族人往旁邊挪了挪，留出你的位子，遞來一個盆。「自家人用自家的碗。」你喝到盆底，渾身都熱了。' : '還沒站穩，手裡就被塞了一個臉盆大的碗。「客人先吃！」肉、蘿蔔、熱湯，你吃到腰帶鬆了兩格。', 'good');
    if (xiIs('kuafu')) addItem('bsx_tang', 1); UI.float(P.x, P.y, '飽', '#ffd860'); UI.refresh();
  });
}
Object.assign(ODEF[O.WNR_POT], { use: wnrPot, hint() { return wnrHint('盛一碗', '太陽下山開鍋'); } });

/* ---------- 百獸巡行 ---------- */
let WNR_RT = null;
// 繞村一圈：曬穀場 → 西邊的路口 → 南邊兩排屋子中間 → 東邊田埂 → 屋前回曬穀場
function wnrRoute() {
  if (WNR_RT && WNR_RT.S === S) return WNR_RT;
  const wp = [[80, 61], [59, 61], [59, 72], [92, 72], [92, 60], [78, 60]], out = [];
  for (let i = 1; i < wp.length; i++) { const a = out.length ? out[out.length - 1] : nsaNearFree(...wp[0]), b = nsaNearFree(...wp[i]), p = findPath(null, a[0], a[1], b[0], b[1], 20000) || []; if (!out.length) out.push(a); for (let j = p.length - 1; j >= 0; j--) out.push([p[j] % MW, (p[j] / MW) | 0]); }
  out.S = S; return (WNR_RT = out);
}
const WNR_LINE = ['wn_ha0', 'wn_ha5', 'wn_hb4', 'wn_ha6', 'wn_ha1', 'wn_hb0', 'wn_ha2', 'wn_hb1', 'wn_ha3', 'wn_hb2', 'wn_ha4', 'wn_hb3'];
// 隊頭走到第幾格：一分鐘一格，每走 16 分停 4 分等牲口吃口草
const wnrParIdx = (m) => { const t = Math.max(0, m - WNR.PAR.from - 20), c = Math.floor(t / 20); return WNR_LINE.length + c * 16 + Math.min(16, t % 20); };
function wnrParade(m) {
  const R = wnrRoute(), i0 = wnrParIdx(m);
  return WNR_LINE.map((e, n) => { const i = Math.min(R.length - 1 - n, Math.max(0, i0 - n)), a = R[i], b = R[Math.min(R.length - 1, i + 1)]; return [e, a[0], a[1], b[0] < a[0] ? -1 : b[0] > a[0] ? 1 : (a[0] < 75 ? 1 : -1)]; });
}
// 帶來的牲口：騎著或停在旁邊的坐騎，不然跟著的寵物。aff 0–1
function wnrMine() {
  const M = S.mount, X = xrCur(); if (M && M.own && X && (mountRiding() || (mountHere() && mtDist(mountHere()) <= 6))) return { k: 'mt', n: M.n, id: M.k || 'horse', aff: X.q / 100, face: 'mt' };
  const e = pwCur(); return e ? { k: 'pw', n: e.n, id: e.id, aff: Math.min(1, pwHearts(e) / 3), e } : null;
}
const wnrBond = (B, n) => (B.k === 'mt' ? xrBond(xrCur(), n) : pwXp(B.e, n));
const wnrTail = (m) => { const R = wnrRoute(); return R[Math.min(R.length - 1, Math.max(0, wnrParIdx(m) - WNR_LINE.length))]; };
function wnrParTick(w) {
  if (w.k !== 0 || w.m < WNR.PAR.from) return; const len = wnrRoute().length, end = wnrParIdx(w.m) >= len + 2, p = wnrRec('p'), [tx, ty] = wnrTail(w.m), far = Math.max(Math.abs(P.x - tx), Math.abs(P.y - ty));
  if (!p || p.st === '') {
    if (end || far > WNR.PAR.near) return; const B = wnrMine();
    if (!B) { if (!p) { wnrRec('p', { st: '' }); log('隊尾的人回頭看了看你身後：「帶一隻牲口來，才好排進隊裡。」（騎來的坐騎或跟著的寵物都行）', 'sys'); } return; }
    if (wnrParIdx(w.m) > len * .6) { if (!p) { wnrRec('p', { st: '' }); log('隊伍快走完了，今年來不及排進去。', 'sys'); } return; }
    const n = Math.max(0, (B.aff >= .66 ? 0 : B.aff >= .33 ? 1 : 2) - (xiIs('baimin') ? 1 : 0));
    wnrS().p = { y: wnrY(), st: 'on', lag: 0, n, bk: 0, i0: wnrParIdx(w.m) }; UI.float(P.x, P.y, '跟上了', '#ffd860');
    log(xiIs('baimin') ? `隊尾的人往前挪了挪：「自家人，來前頭一點。」你帶著${B.n}排進了隊伍。` : `你帶著${B.n}排到了隊尾。跟著走，別超前，也別落後超過四格。`, 'good'); return;
  }
  if (p.st !== 'on') return; const B = wnrMine();
  if (!B) { p.st = 'out'; log('牲口不在你身邊，你退出了隊伍。', 'bad'); return; }
  if (end) return wnrParEnd(p, B);
  const q = (wnrParIdx(w.m) - p.i0) / Math.max(1, len - p.i0);
  if (!p.bk && p.n > 0 && q > (p.n === 2 ? .25 : .6)) { p.bk = 1; stopHold(); UI.stopAuto(); UI.float(P.x, P.y, '不肯走', '#ffd27a'); log(`${B.n}忽然停下來，瞪著路邊不肯走。`, 'bad'); }
  if (p.bk) { if (!HEAD && !PANEL) wnrBalk(p, B); }
  // 隊伍跟你一樣快，落後了要等它停下來吃草才追得上：一直跟著走（沒有越離越遠）、正在哄牲口，都不算落隊；離超過 12 格照算
  const lose = far > 12 || !p.bk && far > (p.far || 0); p.far = far;
  if (far > WNR.PAR.lag) { if (lose && ++p.lag === 1) log('你離隊尾太遠了，靠回去（四格內）。隊伍走一陣會停下來讓牲口吃草。', 'bad'); if (p.lag > 4) { p.st = 'out'; log('隊伍走遠了。長者遠遠朝你揮手：「明年再來。」', 'bad'); } } else p.lag = 0;
}
function wnrBalk(p, B) {
  const go = (ch, good) => () => { headClose(); if (!p.bk) return; const ok = wnrRoll() < ch + B.aff * .3 + (xiIs('baimin') ? .15 : 0); if (ok) { p.bk = 0; p.n--; } passTime(2, {}); if (p.st !== 'on') return; if (ok) { UI.float(P.x, P.y, '好了', '#a0e070'); log(good, 'good'); wnrBond(B, 1); } else log(`${B.n}把頭扭開了。再試試。`); UI.refresh(); };
  UI.choice(`${B.n}不肯走`, '牠豎著耳朵，不看你。', [['順順牠的脖子', go(.6, `你一下一下順著毛摸，${B.n}吐了一口氣，抬腳走了。`)], ['小聲跟牠說話', go(.5, `你跟${B.n}說了幾句沒有意思的話，牠聽完就走了。`)], ['硬拉', go(.05, `${B.n}被你拉動了，可是一臉不高興。`)]]);
}
function wnrParEnd(p, B) {
  p.st = 'done'; const kin = xiIs('baimin') ? 1 : 0; wnrS().c = { y: wnrY(), k: B.k, id: B.id, n: B.n, kin, until: S.t + SHL_DATA.TIME.YEAR_DAYS * 1440 }; wnrBond(B, 4); addItem('wn_caisheng', 1);
  log(`繞了一圈回到曬穀場。長者給${B.n}繫上一條五彩繩，在牠耳邊說了句話。往後一年，牠跟你親近得快一點，也不容易受驚。`, 'good'); if (kin) log('「說的是我們那裡的話，牠聽懂了。」長者朝你眨眨眼，繩子上多打了一個結。', 'good');
  if (B.k === 'mt' && B.id === 'chenghuang') log('長者忽然跪坐下來，看著你的坐騎，半天說不出話：「……牠來了。轎子沒有白抬。」全村的人都靜了。', 'good');
  UI.float(P.x, P.y, '♥', '#f08a9a'); loreAdd('c_wn_huang', '百獸巡行'); UI.stopAuto(); UI.refresh();
}
const wnrRope = (k, id) => { const c = wnrFx('c'); return c && c.k === k && c.id === id ? c : null; };
{ const F0 = pwXp; pwXp = function (e, n) { const c = n > 0 && wnrRope('pw', e.id); return F0.call(this, e, c ? n * (WNR.BOND + c.kin * .1) : n); }; }
{ const F0 = xrBond; xrBond = function (X, n) { const c = n > 0 && X === xrCur() && wnrRope('mt', S.mount.k || 'horse'); return F0.call(this, X, c && c.n === S.mount.n ? n * (WNR.BOND + c.kin * .1) : n); }; }
{ const F0 = xrFear; xrFear = function () { const r = F0.apply(this, arguments), c = r && S.mount && wnrRope('mt', S.mount.k || 'horse'); if (c) r[0] *= .75; return r; }; }

/* ---------- 喚獸會：三回，挑一個法子把牠喚過來 ---------- */
const WNR_RIV = [['牽馬的', 7], ['牽牛的', 5], ['牽驢的', 3], ['抱羊的', 6], ['鎮西的馬販', 2]];
const WNR_SIT = { hay: ['草料堆的味道飄過去，牠的鼻子轉向那邊。', 'bag'], loud: ['旁邊的人笑得很大聲，牠耳朵往後貼。', 'whis'], calm: ['場子靜下來，牠遠遠看著你。', 'name'] };
const WNR_WAY = { bag: '拍拍口袋', whis: '吹一聲長哨', name: '喊牠的名字' };
const wnrSit = (r) => Object.keys(WNR_SIT)[(wr('wn:call' + r, wnrY(), 0) * 3) | 0];
const wnrCallP = (B, sit, way) => clamp(.32 + B.aff * .3 + profLv('qima') * .0015 + (WNR_SIT[sit][1] === way ? .28 : 0) + (xiIs('baimin') ? .08 : 0), .1, .95);
function wnrCall() {
  const e = this, B = wnrMine();
  if (wnrRec('h')) { e.line = '「你們喚過了。讓牠去吃草。」'; return; }
  if (!wnrGate('wn_huang', 1, [WNR.CALL.from, WNR.CALL.to])) { e.line = '「喚獸會在第二天早上九點到十一點半。」'; return; }
  if (!B) { e.line = '「牲口呢？騎來的、跟來的都行，帶到場邊來。」'; return; }
  const g = { r: 0, d: 6, msg: `${B.n}在場子另一頭。三回之內，看牠肯走到多近。` };
  headClose(); openPanel({
    render() {
      const sit = g.r < 3 && WNR_SIT[wnrSit(g.r)]; requestAnimationFrame(() => { const c = PANEL === this && document.querySelector('.wncv'); if (c) wnrCallDraw(c, B, g); });
      return { title: '喚獸會<small>枯柳村曬穀場</small>', cls: 'wide', body: `<p class="say">${esc(g.msg)}</p><canvas class="wncv" width="240" height="56" style="width:480px;height:112px;image-rendering:pixelated"></canvas>`
        + (sit ? `<p class="note">第 ${g.r + 1} 回：${sit[0]}</p>` : `<p class="note">${g.rows.map((r, i) => `${i + 1}. ${esc(r[0])}（${r[1]} 步）`).join('　')}</p>`)
        + `<div class="acts">${sit ? Object.keys(WNR_WAY).map((w, i) => `<button class="btn" type="button" data-act="way" data-arg="${w}">${i + 1} ${WNR_WAY[w]}</button>`).join('') : ''}<button class="btn ghost" type="button" data-act="close">${sit ? '算了' : '離開'}</button></div>` };
    },
    key(c) { const i = ['Digit1', 'Digit2', 'Digit3'].indexOf(c); if (i < 0 || g.r > 2) return false; this.on.way(Object.keys(WNR_WAY)[i]); return true; },
    on: {
      way(w) {
        if (g.r > 2) return; const sit = wnrSit(g.r), hit = wnrRoll() < wnrCallP(B, sit, w), good = WNR_SIT[sit][1] === w; if (hit) g.d -= good ? 3 : 2; g.d = Math.max(0, g.d); g.r++;
        g.msg = hit ? (g.d ? `${B.n}抬起頭，朝你走近了${good ? '三' : '兩'}步。` : `${B.n}一路走到你面前，把頭抵在你手上。`) : `${B.n}${sit === 'hay' ? '往草料堆走了兩步，低頭聞了聞' : '看了你一眼，沒有動'}。`;
        if (g.r > 2) wnrCallEnd(g, B); renderPanel();
      }, close() { closePanel(); }
    }
  });
}
function wnrCallEnd(g, B) {
  const me = 6 - g.d, rows = WNR_RIV.map(([n, s], i) => [n, clamp(Math.round(s * .72 + wr('wn:rv' + i, wnrY(), 0) * 2 - 1), 0, 6), 0]).concat([['你', me, 1]]).sort((a, b) => b[1] - a[1] || b[2] - a[2]), n = rows.findIndex(r => r[2]) + 1;
  g.rows = rows; wnrRec('h', { rank: n }); passTime(20, {}); wnrBond(B, 2);
  if (n <= 3) { wnrPrize(n, WNR.CALL.gold[n - 1], '喚獸手', 'xibei'); const id = B.k === 'mt' ? (n === 1 ? 'xr_an' : 'wn_caisheng') : (n === 1 ? 'xm_quan' : 'wn_caisheng'); addItem(id, 1); log(`喚獸會第 ${n} 名，長者送${B.n}一${id === 'xr_an' ? '副' : '條'}${ITEMS[id].n}。`, 'good'); }
  else log(`喚獸會第 ${n} 名。${B.n}不在乎，牠只想回去打盹。`); loreAdd('c_wn_huang', '喚獸會');
}
function wnrCallDraw(c, B, g) {
  const x = c.getContext('2d'), W = 240; R(x, '#a8c870', 0, 0, W, 56); R(x, '#88b058', 0, 0, W, 12); R(x, '#d8c088', 0, 24, W, 24); R(x, '#c0a468', 0, 46, W, 2);
  for (let i = 0; i < 24; i++) R(x, '#c0dc88', (i * 53) % W, 4 + (i * 7) % 16, 1, 2);
  for (let i = 0; i <= 6; i++) R(x, '#fff4dc', 34 + i * 26, 40, 8, 2);
  const im = (o, px, py) => { const v = OBJSPR[o].v[0][0]; x.drawImage(v, px, py - v.height); }; im(O.WNR_HAY, 96, 24); im(O.WNR_HAY, 160, 24); im(O.WNR_LAMP, 206, 26);
  x.drawImage(charSprite(plook(), 2), 14, 24); const bx = 34 + g.d * 26;
  if (B.k === 'mt') x.drawImage(mtFrame(ZQ_LOOK[B.id] ? B.id : 'horse', 0, 0, 's0', 1), bx, 20); else x.drawImage(charSprite({ spr: pwDefId(B.e) }), bx, 24);
  if (g.r > 2 && !g.d) { R(x, '#f08a9a', bx + 8, 14, 2, 2); R(x, '#f08a9a', bx + 11, 14, 2, 2); R(x, '#f08a9a', bx + 8, 16, 5, 2); R(x, '#f08a9a', bx + 10, 18, 1, 1); }
}

/* ---------- 放歸：一季之內，西北郊有機會遇到頸上掛彩繩的野馬 ---------- */
const wnrWild = () => { const d = S ? flDoy(S.t) * 1440 + wnrM() - (flStart(FLX.wn_huang) + 1) * 1440 - 1110 : -1; return d >= 0 && d < WNR.WILD * 1440 && !wnrRec('g'); };
zqCatchAdd({ id: 'wn_ma', n: '彩繩野馬', maps: ['xibei'], ph: ['dawn', 'day', 'dusk'], bait: 'soybean', rare: 0, rounds: 2, spr: 'yema', done: (id, e, n) => { wnrRec('g', { n: 1 }); return zqGain('yema', n || '彩繩', e); } });
Object.defineProperty(ZQ_CATCH.wn_ma, 'ph', { get: () => (wnrWild() ? ['dawn', 'day', 'dusk'] : []) });
{ const D0 = drawEnt; drawEnt = function (e, p, now) { D0(e, p, now); if (e.zq !== 'wn_ma') return; const x = Math.round(p[0] * 16 - camx) + (e.fx > 0 ? 9 : 4), y = Math.round(p[1] * 16 - camy) + 1; for (let i = 0; i < 3; i++) R(vg, WNC5[i], x + i, y, 1, 4); R(vg, '#f8d050', x + 1, y + 4, 2, 2); }; }
function wnrFree() {
  if (!wnrGate('wn_huang', 1, [1020, 1110])) { this.line = '「第二天太陽下山前，五點到六點半，我們放一匹回去。」'; return; }
  if (flDid('wn_free')) { this.line = '「牠會記得你的味道。」'; return; }
  flMark('wn_free'); passTime(20, {}); P.fat = Math.max(0, (P.fat || 0) - 10);
  log(xiIs('baimin') ? '長者把籠頭遞給你：「你來解。」你解開扣子，那匹馬蹭了蹭你的肩，慢慢往山裡走。' : '長者解下最好那匹馬的籠頭，拍拍牠。馬走了幾步，回頭看了一眼，才往山裡去。', 'good'); log('這一季在西北郊走動，也許會再遇到牠。', 'sys'); UI.refresh();
}

/* ---------- 放羽 ---------- */
const WNR_NOTE = { an: ['平安', '你寫下「平安」兩個字，繫在羽毛上。'], xiang: ['想念', '你想了很久，只寫了「想念」。羽民說，夠了。'], cai: ['發財', '你寫了「發財」。旁邊的羽民笑了：「重。看風肯不肯。」'] };
Object.assign(ODEF[O.WNR_TAI], {
  use(x, y) {
    if (!wnrGate('wn_gui', 0, [WNR.YU.from, WNR.YU.to])) return UI.info('放羽台', ODEF[O.WNR_TAI].t + '\n頭一天傍晚五點半到七點半，羽民在這裡放羽。');
    if (wnrRec('y')) { wnrFly(x, y, 3); return UI.info('放羽台', '你的那根羽毛早就看不見了。'); }
    UI.choice('放一根羽毛', '羽毛繫著紙條，從這裡放進風裡，往東南，往海那邊去。替一個人寫一句。', Object.keys(WNR_NOTE).map(k => [WNR_NOTE[k][0], () => {
      const kin = xiIs('yumin') ? 1 : 0; wnrRec('y', { k, kin, until: S.t + SHL_DATA.TIME.YEAR_DAYS * 1440 }); wnrFly(x, y, 12); passTime(10, {});
      log(`${WNR_NOTE[k][1]}一鬆手，風就接了過去。`, 'good'); log(kin ? '「自己人的羽，風認得路。」往後一年，黑水渡的船資和羽民的攤都算你便宜，比外人再少一點。' : '船工在底下看著，朝你點點頭。往後一年，黑水渡的船資和羽民的攤都算你便宜一點。', 'good'); loreAdd('c_wn_gui', '放羽'); UI.refresh();
    }]));
  }, hint() { return wnrHint('放羽', '頭一天傍晚'); }
});
{ const L0 = ferryLeg; ferryLeg = function (a, b) { const L = L0(a, b), y = L && (a === 'hs' || b === 'hs') && wnrFx('y'); return y ? Object.assign({}, L, { fare: Math.max(1, Math.round(L.fare * (y.kin ? .85 : WNR.YU.ferry))) }) : L; }; }
PRICE_MULTS.push((e) => { const y = e && e.def === 'hs2_yu' && wnrFx('y'); return y ? (y.kin ? .85 : WNR.YU.shop) : 1; });

/* ---------- 踏竿會：從短棧橋尖踏上木樁，一根一根走到東邊那座 ---------- */
let WNR_TG = null;   // { i 站在第幾根（−1 還沒上）, n 花了幾拍, st 站穩了 }
const wnrTgP = (i, st) => clamp(.62 + dodgeChance() * .6 + profLv('shan') * .001 + (xiIs('yumin') ? .1 : 0) - [0, .08, .18][WNR_PILES[i][2]] - loadTier() * .12 + (st ? .26 : 0), .15, .98);
const wnrTgScore = (i) => 11 + Math.floor(wr('wn:tgs' + i, wnrY(), 0) * 7);
Object.assign(ODEF[O.WNR_PILE], {
  use(x, y) {
    const near = P.x === 67 && P.y === 66 && x === 67;
    if (!wnrGate('wn_gui', 1, [WNR.TG.from, WNR.TG.to])) return UI.info('木樁', '立在水裡的木樁，第二天早上羽民在上頭比輕。');
    if (wnrRain()) return UI.info('木樁', '下雨，木樁滑，今天不踏了。羽民都到屋簷下聽故事去了。');
    if (!near) return UI.info('木樁', '從西邊那座短棧橋的尖上走下來，頭一根在那裡。');
    const r = wnrRec('tg'); if (r && (r.done || r.try >= 3)) return UI.info('木樁', r.done ? '今年踏過了，讓別人走。' : '掉了三回，衣裳都擰不乾了。明年再來。');
    UI.choice('踏竿會', `十根木樁，走到東邊那座棧橋。往前走一步踏一根；按空白鍵先站穩，下一步更有把握。花的步數越少名次越高。${loadTier() ? '你背得太重，會晃。' : ''}`, [['踏上去', () => { wnrTgStart(); }]]);
  }, hint() { return wnrHint('踏竿'); }
});
function wnrTgStart() { const r = wnrRec('tg') || wnrRec('tg', { try: 0 }); r.try++; WNR_TG = { i: -1, n: 0, st: 1 }; headClose(); log('羽民讓開了路。你站穩了，踏上頭一根木樁。（往東走＝踏一根，空白鍵＝先站穩）', 'sys'); wnrTgMove(0, 1); }
function wnrTgMove(dx, dy) {
  const T = WNR_TG, nx = P.x + dx, ny = P.y + dy, last = T.i === WNR_PILES.length - 1;
  if (last && nx === 76 && ny === 66) { moveEnt(P, nx, ny); WNR_TG = null; wnrTgEnd(T.n + 1); return true; }
  const j = WNR_PILES.findIndex(([x, y]) => x === nx && y === ny); if (j !== T.i + 1) { if (dx || dy) UI.float(P.x, P.y, last ? '往上跳回棧橋' : '往東踏', '#a8e0f8'); return false; }
  const o = entAt(nx, ny); if (o) { const [a, b] = nsaNearFree(66, 65); o.x = a; o.y = b; }
  const ok = wnrRoll() < wnrTgP(j, T.st); T.n++; T.st = 0; moveEnt(P, nx, ny); T.i = j;
  if (!ok) { wnrTgFall(j); return true; }
  UI.float(nx, ny, `${j + 1}`, '#ffffff'); endTurn(); return true;
}
function wnrTgFall(j) {
  WNR_TG = null; const [x, y] = nsaNearFree(67, 65); P.x = x; P.y = y; P._path = null; ANIM.delete('P'); unstick(); elOn(P, 'wet', null, {}); UI.float(x, y, '撲通！', '#a8e0f8');
  const r = wnrRec('tg'); log(`第 ${j + 1} 根滑了一下，你掉進水裡。幾個羽民笑著把你拉上來，一人幫你擰一隻袖子。${r.try < 3 ? '還可以再來。' : ''}`, 'bad'); passTime(4, {}); UI.refresh();
}
function wnrTgEnd(n) {
  const L = [0, 1, 2, 3, 4].map(wnrTgScore), rank = 1 + L.filter(v => v < n).length; Object.assign(wnrRec('tg'), { done: 1, n, rank }); addItem('wn_yushi', 1); passTime(2, {});
  log(`你踏過十根木樁，一共 ${n} 步，第 ${rank} 名。走完的人都有一個羽鈴墜。`, 'good'); UI.float(P.x, P.y, `第 ${rank} 名`, '#ffd860'); if (rank <= 3) wnrPrize(rank, WNR.TG.gold[rank - 1], '踏竿手', 'heishui');
  if (xiIs('yumin')) log('「像在家裡的枝頭上。」領船的羽民拍拍你的翅膀。', 'good'); loreAdd('c_wn_gui', '踏竿會'); UI.refresh();
}
{ const F0 = tryMove; tryMove = function (dx, dy, atk) { const k = K(P.x + dx, P.y + dy);
  if (WNR_TG && !S.over) return wnrTgMove(dx, dy);
  if (OB[k] === O.WNR_PILE && inb(P.x + dx, P.y + dy)) { ODEF[O.WNR_PILE].use(P.x + dx, P.y + dy, k); return false; }   // 樁在水裡：先擋「水太深」，撞上去＝踏竿
  return F0.apply(this, arguments); }; }
{ const F0 = waitTurn; waitTurn = function () { if (WNR_TG && !WNR_TG.st) { WNR_TG.st = 1; WNR_TG.n++; UI.float(P.x, P.y, '站穩', '#a0e070'); } return F0.apply(this, arguments); }; }
// 讀檔、換圖時人還在木樁上：放回棧橋
function wnrTgFix() { if (WNR_TG && (mapId() !== 'heishui' || WNR_TG.i >= 0 && !WNR_PILES.some(([x, y]) => x === P.x && y === P.y))) WNR_TG = null; if (!WNR_TG && mapId() === 'heishui' && P.y === 67 && P.x >= 67 && P.x <= 76 && !passable(P.x, P.y)) { const [x, y] = nsaNearFree(67, 65); P.x = x; P.y = y; } }

/* ---------- 每一步 ---------- */
for (const [m, f] of [['hanyuan', () => wnrRunTick()], ['xibei', (w) => wnrParTick(w)], ['heishui', (w) => { wnrTgFix(); if (w.k === 0 && w.m >= WNR.YU.from && w.m < WNR.YU.to && WNR_FLY.length < 24 && !P._away) wnrFly(WNR_TAI[0], WNR_TAI[1], 2); }]]) {
  const T0 = MAPS[m].tick; MAPS[m].tick = function (o) { if (T0) T0(o); if (!S || P._away) return; const w = wnrNow(); if (w && w.on) f(w); };
}

/* ---------- 頭上的選項 ---------- */
function wnrDawn() {
  if (flDid('wn_dawn')) { this.line = '「站過了。太陽看見你了。」'; return; } flMark('wn_dawn'); const kin = xiIs('kuafu'); headClose(); passTime(10, {}); P.fat = Math.max(0, (P.fat || 0) - (kin ? 20 : 12));
  log(kin ? '長者把鼓槌塞進你手裡：「頭一通，你來。」你掄圓了敲下去，整片冰原都在響，太陽從冰的邊上跳了出來。' : '你站進隊伍，兩邊的人都比你高一個頭。鼓聲一下一下，太陽從冰的邊上慢慢升起來，照得滿臉發熱。', 'good'); loreAdd('c_wn_zhu', '迎日'); UI.refresh();
}
function wnrTale() {
  if (flDid('wn_tale')) { this.line = '「講完了。雨還沒停。」'; return; } flMark('wn_tale'); headClose(); passTime(30, {}); P.fat = Math.max(0, (P.fat || 0) - 12);
  log('屋簷下，羽民說海外的故事：有一棵樹，樹上的人從來不下地，雨來了就把翅膀疊在一起，像瓦。說完，他把手邊一枝羽毛筆送給你。', 'good'); addItem('wn_yubi', 1); loreAdd('c_wn_gui', '雨天說書'); UI.refresh();
}
WK_TALK.push((e) => {
  const w = e.def && e.def.startsWith('wn_') ? wnrNow() : null; if (!w || !w.on) return [];
  if (e.def === 'wn_za0') return w.k === 0 && w.m < 375 ? [{ act: 'wn_dawn', label: xiIs('kuafu') ? '敲頭一通鼓' : '站進隊伍迎日', extra: flDid('wn_dawn') ? '站過了' : '10 分' }] : w.k === 0 && w.m < WNR.RUN.to ? [{ act: 'wn_run', label: '報名逐日跑', extra: (wnrRec('run') || {}).done ? '跑過了' : wnrRun() ? '跑著呢' : '八點起跑', dis: !!wnrRun() }] : [];
  if (e.def === 'wn_ha0') return w.k === 1 ? [{ act: 'wn_call', label: '喚獸會', extra: wnrRec('h') ? '喚過了' : '九點到十一點半' }, { act: 'wn_free', label: '看放歸', extra: '傍晚五點' }] : [];
  if (e.def === 'wn_ya0' && wnrRain() && w.m >= 540 && w.m < 1050) return [{ act: 'wn_tale', label: '坐下聽故事', extra: flDid('wn_tale') ? '聽過了' : '半小時' }];
  return [];
});
Object.assign(WK_ON, { wn_dawn(e) { wnrDawn.call(this, e); }, wn_run(e) { wnrRunGo.call(this, e); }, wn_call(e) { wnrCall.call(this, e); }, wn_free(e) { wnrFree.call(this, e); }, wn_tale(e) { wnrTale.call(this, e); } });
Object.assign(HB, { wn_dawn: ['wn_paizi', '迎日'], wn_run: ['wn_paizi', '報名'], wn_call: ['wn_caisheng', '喚獸'], wn_free: ['wn_caisheng', '放歸'], wn_tale: ['wn_yubi', '聽'] });
// 同族人一起過節（link9x.js 的那一套）
Object.assign(YXX_RF, {
  wn_zhu: ['kuafu', '跟族人削木杖', 30, '你們坐成一圈削杖，削下來的木屑堆到腳踝。沒有人說話，偶爾有人把自己那根遞給你看。', '杖不用直，站得住就好。'],
  wn_huang: ['baimin', '跟族人編彩繩', 30, '你們一人拿一色，五條線在手裡換來換去。旁邊的牛等得打瞌睡。', '結要打鬆，牠低頭吃草才不勒。'],
  wn_gui: ['yumin', '跟族人理羽', 30, '你們背對背坐著，替對方把翅膀上打結的羽一根一根理順。', '好久沒有人幫我理後面那幾根了。']
});

/* ---------- 節攤（物品在 art_race_fest.js：要排在 tune50_eco.js 之前） ---------- */
{ const U0 = useItem; useItem = function (idx) {
  const it = P.inv[idx]; if (!it || it.id !== 'wn_caisheng') return U0.apply(this, arguments);
  const B = wnrMine(); if (!B) return log('身邊沒有寵物，也沒有坐騎。'); removeItem(idx, 1); wnrBond(B, 3); UI.float(P.x, P.y, '♥', '#f08a9a'); log(`你拿彩繩鈴鐺逗${B.n}，牠玩得把繩子都咬散了，心滿意足。`, 'good'); UI.refresh();
}; }
const WNR_ST = [[40, 'wn_zhu', '大肉串攤', '架上的肉串比手臂還長，旁邊一盆雪，冰著果子。', [['wn_rou', 8, 9], ['wn_bingguo', 8, 6], ['wn_xiaozhang', 4, 12]]],
  [41, 'wn_huang', '彩繩攤', '五色的繩一條條掛著，風一過，鈴聲細細的。', [['wn_caisheng', 4, 14], ['wn_maibing', 10, 6]]],
  [42, 'wn_gui', '羽衣市', '羽織、羽扇、羽毛筆，還有幾樣叫不出名字的海外小東西。拿在手上都像沒拿。', [['wn_yushan', 3, 20], ['wn_yubi', 5, 10], ['hs2_feather', 1, 42]]]];
for (const [v, f, n, t, g] of WNR_ST) { FL_GOODS[v] = g; FL_STALL_FOR[v] = f; FL_STALL_N[v] = n; FL_STALL_T[v] = t; }
Object.assign(ODEF[O.WNR_STALL], { use(x, y, k) { const s = WNR_ST[OVAR[k] | 0]; if (!flOn(s[1])) return UI.info(s[2], '攤子還沒開。'); flStallBuy(s[0]); }, hint(k) { return wnrHint('買' + ITEMS[WNR_ST[OVAR[k] | 0][4][0][0]].n, '只有節裡買得到'); } });
for (const [o, a, t] of [[O.WNR_FLAG, '看旗', { 0: '紅布上一輪日，夸父人插的。', 1: '五條彩繩掛在竿頭，下頭一顆鈴。', 2: '白旗上畫一根羽毛，指著東南。' }], [O.WNR_TUB, '看木槽'], [O.WNR_HAY, '看草料'], [O.WNR_LAMP, '看燈籠'], [O.WNR_BOAT, '看船'], [O.WNR_FSTR, '聽風鈴'], [O.WNR_PREP, '看木料'],
  [O.WNR_HOME, '看掛物', { 0: '門口掛著一根小木杖，頂上兩片葉子。夸父人在外地也過逐日祭。', 1: '門口掛著一條五彩繩，風一來鈴就響。白民人在外地也過乘黃祭。', 2: '門口掛著一根白羽毛，羽尖朝東南。羽民在外地也過歸羽節。' }]])
  Object.assign(ODEF[o], { use(x, y, k) { UI.info(ODEF[o].n, t ? t[OVAR[k] | 0] || t[0] : ODEF[o].t); }, hint() { return wnrHint(a); } });

/* ---------- 外地的同族人：門口掛一樣東西、朝家鄉站一會兒、閒話提到 ---------- */
const WNR_KIN = {   // 站的時段、朝右 1／左 −1、閒話
  wn_zhu: [[345, 400], 1, ['「今天家裡在跑逐日。我朝東站了一會兒。」', '「門口那根杖是我爹削的，每年掛一次。」', '「大鍋湯是喝不到了。自己煮一鍋，也喝得完。」']],
  wn_huang: [[790, 830], -1, ['「這時候家裡的牲口該披彩了。」', '「我這裡沒有牛。給隔壁的狗繫了一條彩繩。」', '「小轎今年誰抬？抬的人要走得慢。」']],
  wn_gui: [[1060, 1100], 1, ['「今天放羽。我放了一根，往東南。」', '「船到黑水渡了。信應該也到了。」', '「風對。聽得見家裡的鈴。」']]
};
let WNR_H = { t: -1, m: '', S: null, h: null }, WNR_HP = { key: '' };
// 這張圖上過小的那一族：null 或 { id, m, deco, at: 代號 → [x, y] }；位子一天算一次
function wnrHome() {
  const mp = mapId(); if (WNR_H.t === S.t && WNR_H.m === mp && WNR_H.S === S) return WNR_H.h; let h = null;
  if (!P._away) for (const id of WNR_IDS) { const F = FLX[id], k = flDoy(S.t) - flStart(F); if (k < 0 || k > 1 || F.map === mp || !outdoors() || mp === 'xikou') continue; h = Object.assign({ id, k, m: wnrM() }, wnrHomeAt(id, mp)); }
  WNR_H = { t: S.t, m: mp, S, h }; return h;
}
function wnrHomeAt(id, mp) {
  const key = id + mp + day(); if (WNR_HP.key === key && WNR_HP.S === S) return WNR_HP.v;
  const deco = [], at = new Map(), used = new Set(), [race, v] = WNR_ID[id];
  // 新市區攤位的前後左右不擺（market.js 的五格）
  const M = MAPS[mp].town && MAPS[mp].town.market, stall = (x, y) => !!M && (M.slots || []).some(([a, b]) => Math.abs(a - x) < 2 && Math.abs(b - y) < 2);
  const free = (x, y) => { const c = K(x, y); return inb(x, y) && !stall(x, y) && !OB[c] && !ROAD[c] && passable(x, y) && !used.has(c) && !DIRS.some(([a, b]) => OB[K(x + a, y + b)] === O.DOOR); };
  for (const e of S.ents) {
    const d = DEF[e.def]; if (deco.length > 4 || e.k !== 'npc' || !d || !d.pos || d.flF || e.rf || e.follow || raceOf(e) !== race || childIs(e)) continue; let p = null;
    for (let r = 1; r < 4 && !p; r++) for (let j = -r; j <= r && !p; j++) for (let i = -r; i <= r && !p; i++) if (free(d.pos[0] + i, d.pos[1] + j) && free(d.pos[0] + i - 1, d.pos[1] + j)) p = [d.pos[0] + i, d.pos[1] + j];
    if (!p) continue; used.add(K(p[0], p[1])); used.add(K(p[0] - 1, p[1])); deco.push([p[0], p[1], O.WNR_HOME, v]); at.set(d.id, [p[0] - 1, p[1]]);
  }
  // 單狐邊春村人多，過個小的：一口鍋、三根杖
  if (id === 'wn_zhu' && mp === 'danhu') deco.push([101, 69, O.WNR_POT, 0, 3], [98, 68, O.WNR_ZHANG, 0], [104, 68, O.WNR_ZHANG, 2], [101, 66, O.WNR_ZHANG, 3]);
  WNR_HP = { key, S, v: { deco, at } }; return WNR_HP.v;
}
npcActAdd(16, function wnrKinAct(e, d) {
  if (!d.race) return false; const h = wnrHome(); if (!h || h.k || raceOf(e) !== WNR_ID[h.id][0]) return false;
  const p = h.at.get(d.id), T = WNR_KIN[h.id], s = (strH(d.id) % 5) * 2; if (!p || h.m < T[0][0] + s || h.m >= T[0][1] + s) return false;
  if (e.st === 's') e.st = 'n'; if (e.x === p[0] && e.y === p[1]) { e.fx = T[1]; e.up = 0; return true; }
  if (!e._path || e._pt !== K(p[0], p[1])) { if (WNR_PF === S.t) return false; WNR_PF = S.t; } return stepTo(e, p[0], p[1], 6000);
});
{ const T0 = talkLine; talkLine = function (e) { const h = e && e.k === 'npc' && !childIs(e) && DEF[e.def].race && !P.wanted && wnrHome(); return h && raceOf(e) === WNR_ID[h.id][0] && wr('wn:kin' + e.def, S.t, 0) < .5 ? WNR_KIN[h.id][2][(wr('wn:kl' + e.def, S.t, 0) * WNR_KIN[h.id][2].length) | 0] : T0.apply(this, arguments); }; }

/* ---------- 日誌、閒話、日期卡、見聞、祝福的標籤 ---------- */
Object.assign(FL_STR.today, { wn_zhu: '今天逐日祭：天沒亮，冰部的夸父就在營地東邊站成一排等太陽。早上八點跑逐日，下午立杖，明天傍晚開大鍋。', wn_huang: '今天乘黃祭：枯柳村的白民在給牲口洗澡披彩，下午一點抬著空小轎繞村。帶著坐騎或寵物，可以排進隊裡。', wn_gui: '今天歸羽節：早上八點，海外的羽民坐船到黑水渡。傍晚在碼頭放羽，明天早上踏竿。' });
Object.assign(FL_STR.eve, { wn_zhu: '營地外頭堆了木料，夸父們在試鼓。明天是逐日祭。', wn_huang: '枯柳村的人在編彩繩、刷鈴鐺。明天是乘黃祭。', wn_gui: '碼頭上有人在搭高台、掛羽毛。明天羽民的船要到。' });
Object.assign(FL_STR.talk, { wn_zhu: ['夸父怕熱，寒原夏天還冷，才辦得起來。', '三桶水都要喝，跳過一桶就跑不動了。', '杖林要插深一點，風大。'], wn_huang: ['小轎是空的，別往裡頭坐。', '牲口不肯走，順牠的毛，別拉。', '放回山裡的那匹，脖子上掛著彩繩。'], wn_gui: ['羽民怕濕，下雨就不踏竿了，改說故事。', '放羽要往東南，他們家在那邊。', '踏竿前先把包袱放下。'] });
Object.assign(UD_AT, { wn_zhu: '寒原', wn_huang: '枯柳村', wn_gui: '黑水渡' });
Object.assign(UD_DO, { wn_zhu: '頭一天早上逐日跑（找長者報名），下午起插木杖許願（一年），第二天傍晚大鍋宴。', wn_huang: '頭一天下午一點帶牲口跟巡行（牠得彩繩，一年），第二天早上喚獸會，傍晚放歸。', wn_gui: '頭一天傍晚放羽（一年船資便宜），第二天早上踏竿會；下雨改在屋簷下說書。羽衣市開兩天。' });
{ const D0 = dawn; dawn = function () {
  D0.apply(this, arguments); if (!S || P._away || !outdoors() || townHere()) return; const id = WNR_MAP[mapId()]; if (!id) return;
  const k = flDoy(S.t) - flStart(FLX[id]); if (k === 0) log(FL_STR.today[id], 'good'); else if (k === -1) log(FL_STR.eve[id], 'sys');
}; }
for (const [m, id, a, b, c] of [['hanyuan', 'wn_zhu', '營地外頭在搭鼓架，要逐日了。', '鼓聲震得冰都在抖！', '杖林還在，風一吹沙沙響。'], ['xibei', 'wn_huang', '村裡在編彩繩，牲口都洗香了。', '小轎過去了，要讓路！', '那匹馬回山裡去了，沒回頭。'], ['heishui', 'wn_gui', '碼頭在搭高台，羽民的船要到了。', '滿碼頭的羽毛，別打噴嚏。', '羽民走了，風鈴還在響。']])
  if (LN_REG[m]) Object.assign(LN_REG[m], lnBook({ [`fest.${id}.pre`]: a, [`fest.${id}.on`]: b, [`fest.${id}.post`]: c }));
Object.assign(SHL_LORE.CODEX, {
  c_wn_zhu: { cat: '勢力', title: '逐日祭', text: '「夸父與日逐走，入日。渴欲得飲，飲於河渭；河渭不足，北飲大澤。未至，道渴而死。棄其杖，化為鄧林。」寒原的夸父每年夏天跑一回，三桶水、一塊石頭，跑完回來喝湯。他們說，祖上輸在沒有人遞水。' },
  c_wn_huang: { cat: '勢力', title: '乘黃祭', text: '「白民之國……有乘黃，其狀如狐，其背上有角，乘之壽二千歲。」白民每年春天抬一頂空小轎繞村，轎裡鋪黃墊子。來不來不要緊，位子要留著。' },
  c_wn_gui: { cat: '勢力', title: '歸羽節', text: '「羽民國在其東南，其為人長頭，身生羽。」羽民的翅膀飛不過海，羽毛飛得過。每年秋天，他們在黑水渡的碼頭把寫了字的羽毛放進風裡，說風比船認得路。' }
});
{ const S0 = stirTags; stirTags = function () { const r = S0.apply(this, arguments), L = S ? wnrBless() : []; return L.length ? r + `<span class="tag" style="color:#ffe08a"${tipAt('wnfx')}>節福</span>` : r; }; }
function wnrBless() {
  const z = wnrFx('z'), c = wnrFx('c'), y = wnrFx('y'), L = [], left = (r) => `還有 ${Math.ceil((r.until - S.t) / 1440)} 天`;
  if (z) L.push(`杖林・${WNR_WISH[z.k][0]}：${WNR_WISH[z.k][1]}（${left(z)}）`); if (c) L.push(`彩繩・${c.n}：親近快一點、不易受驚（${left(c)}）`); if (y) L.push(`放羽：黑水渡船資、羽民的攤便宜（${left(y)}）`); return L;
}
TIPS.wnfx = () => ({ t: '節福', what: '在各族祭典裡得來的。', now: wnrBless().join('\n') });
