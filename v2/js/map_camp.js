'use strict';
/* V2-EA 破曉營：官道西段北邊、石橋與驛站之間的台地（從北山壁裡挖出一塊）。木柵方營 x60–89、y7–26，南面轅門 (74–75, 26)，
 * 一條車轍土路從轅門往西、再往南接到官道 (60–61, 37)，路口立一根破曉旗。營裡：校場（點將台、隊列、木人樁、箭靶、兵器架）、
 * 營房、伙房、木籠、旗杆、軍令牌、馬樁、傷兵帳、軍需帳，四角望樓。物件 256–275；畫在 art_mil.js；規則在 mil.js。
 * 人：百夫長、伙頭、八個兵、四個望樓哨兵是生成的；教頭霍青、軍需官算盤、醫官溫姑、傳令兵小滿、傷兵、新兵照舊版 NPCS／SHL_LORE。
 * 舊存檔沒有這些人：每一步（MAPS.guandao.tick）補上。 */
Object.assign(O, { MTOWER: 256, MGATE: 257, CANVAS: 258, DAIS: 259, DUMMY: 260, TARGET: 261, FOOT: 262, CAULDRON: 263, LTABLE: 264, SACKS: 265,
  ARMOR: 266, MSTOVE: 267, CLOTH: 268, ORDERS: 269, FLAGPOLE: 270, CAGE: 271, BARS: 272, PFLAG: 273, MFALLEN: 274, WOODPILE: 275 });
(function () {
  const d = (id, n, b, l, t) => { ODEF[id] = { n, b: !!b, s: false, l: l || 0, t: t || '' }; };
  d(O.MTOWER, '望樓', 0, 0, '木頭搭的望樓，欄杆上掛著一盆火。站上去看得到官道。'); d(O.MGATE, '轅門', 1, 0, '轅門兩根粗木柱，柱頭綁著破曉的赭紅布條。');
  d(O.CANVAS, '帆布圍子', 1, 0, '帆布繃在木樁上圍成的帳子，頂掀開了，裡頭看得一清二楚。'); d(O.DAIS, '點將台', 0, 0, '夯土墊高、鋪上木板的點將台。');
  d(O.DUMMY, '木人樁', 1); d(O.TARGET, '箭靶', 1, 0, '草紮的箭靶，靶心被射得稀爛。'); d(O.FOOT, '隊列的空位', 0, 0, '地上用白灰畫了一雙腳印：隊列裡留給你的位子。');
  d(O.CAULDRON, '大鍋', 1, 2); d(O.LTABLE, '長桌', 1, 0, '一長條粗木桌，桌面被碗底磨出一圈一圈的印子。');
  d(O.SACKS, '糧袋', 1, 0, '麻袋裝的糙米和豆子，袋口用麻繩紮死，蓋著軍需的朱印。'); d(O.ARMOR, '甲架', 1, 0, '木架上掛著皮甲和鐵盔，一件一件編了號。');
  d(O.MSTOVE, '藥爐', 1, 1.5, '泥爐上的藥罐咕嘟咕嘟地響，一股苦味。'); d(O.CLOTH, '晾布條', 1, 0, '洗過的布條晾在繩子上，有幾條還帶著洗不掉的褐色。');
  d(O.ORDERS, '軍令牌', 1); d(O.FLAGPOLE, '旗杆', 1, 0, '營中央的旗杆，頂上一面旭日旗。');
  d(O.CAGE, '木籠', 0, 0, '關禁閉的木籠，地上一層爛稻草。'); d(O.BARS, '木籠', 1, 0, '粗木條釘成的籠子，門上一把大鎖。');
  d(O.PFLAG, '巡點的小旗', 1); d(O.MFALLEN, '倒下的兵', 1); d(O.WOODPILE, '柴堆', 1, 0, '劈好的柴堆得整整齊齊，伙房的。');
})();

/* ---------- 位置 ---------- */
const CAMP_RECT = [60, 7, 89, 26];   // 木柵（含）
const inCamp = (x, y) => mapId() === 'guandao' && x >= CAMP_RECT[0] && x <= CAMP_RECT[2] && y >= CAMP_RECT[1] && y <= CAMP_RECT[3];
const CAMP_TENTS = { barracks: [61, 18, 67, 23, [64, 23]], medic: [83, 11, 88, 17, [83, 15]], quarter: [81, 19, 88, 23, [81, 21]] };   // 帆布圍子：x0, y0, x1, y1, 開口
// 傷兵帳（V2-ED 行醫用：帳子範圍與六張草蓆；傷兵躺在最後一張）
const MIL_MEDIC = { id: 'px_medic', map: 'guandao', rect: [83, 11, 88, 17], door: [83, 15], mats: [[84, 12], [84, 14], [84, 16], [87, 12], [87, 14], [87, 16]] };
const MIL_QUARTER = { id: 'px_quarter', map: 'guandao', rect: [81, 19, 88, 23], door: [81, 21], counter: [83, 21] };   // 軍需帳（V2-ED 交軍械：撞櫃台找軍需官）
const CAMP_TOWERS = [[61, 8, 62], [88, 8, 87], [61, 25, 62], [88, 25, 87]];   // 望樓：哨兵站的格、守夜站的格（同一排）
const CAMP_SLOT = [78, 13];   // 隊列裡你的空位
const CAMP_FORM = [[70, 11], [72, 11], [74, 11], [76, 11], [78, 11], [70, 13], [72, 13], [74, 13], [76, 13]];
const CAMP_DUMMY = [[66, 15], [68, 15], [70, 15]];
const CAMP_CAULDRON = [[68, 19], [70, 19]];
const CAMP_BUNK = [64, 20];   // 營房歇宿：你睡的那張
const CAMP_CELL = [68, 25];   // 木籠
const PATROL_PTS = [[100, 37], [66, 41], [45, 37]];   // 巡官道：官道上的三處巡點
const FALLEN_PTS = [[96, 50], [104, 60], [66, 60], [44, 57], [80, 52]];   // 收屍還牌：倒下的兵可能在的地方

GD_AREAS.unshift(['破曉營', 74, 16, 15, 11, { nocamp: '營裡有通鋪，找百夫長歇宿。' }]); GD_LAYOUT['破曉營'] = [];

/* ---------- 生成（接在 map_guandao.js、duyin.js 的 build 後面） ---------- */
function campBuild() {
  const put = (x, y, o, v) => { const k = K(x, y); OB[k] = o; if (v === undefined) delete OVAR[k]; else OVAR[k] = v; };
  const rect = (x0, y0, x1, y1, fn) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) fn(x, y); };
  const gset = (x, y, g) => { if (GR[K(x, y)] !== G.WATER) GR[K(x, y)] = g; };
  rect(59, 6, 90, 26, (x, y) => { put(x, y, 0); delete NODE_AT[K(x, y)]; gset(x, y, x === 59 || x === 90 || y === 6 ? G.SCREE : G.TAMP); });
  const [X0, Y0, X1, Y1] = CAMP_RECT;
  rect(X0, Y0, X1, Y1, (x, y) => { if (x === X0 || x === X1 || y === Y0 || y === Y1) put(x, y, O.PALISADE); });
  put(74, 26, 0); put(75, 26, 0); put(73, 26, O.MGATE, 0); put(76, 26, O.MGATE, 1);
  // 轅門外：拒馬兩排、兩盆火；車轍土路往西再往南接官道，路口一根破曉旗
  for (const x of [69, 70, 71, 78, 79, 80]) put(x, 27, O.CHEVAL);
  put(72, 27, O.FIREPAN); put(77, 27, O.FIREPAN);
  const road = (x, y) => { gset(x, y, G.LOESS); ROAD[K(x, y)] = 1; put(x, y, 0); };
  rect(74, 27, 75, 29, road); rect(60, 28, 75, 29, road); rect(60, 30, 61, 37, road);
  put(62, 37, O.FLAGSTAND);
  // 校場：沙地、點將台、隊列的空位、兵器架、木人樁、箭靶
  rect(64, 10, 82, 17, (x, y) => gset(x, y, G.SAND));
  rect(73, 8, 76, 9, (x, y) => put(x, y, O.DAIS, (x === 73 ? 1 : 0) | (x === 76 ? 2 : 0) | (y === 8 ? 4 : 0) | (y === 9 ? 8 : 0)));
  put(CAMP_SLOT[0], CAMP_SLOT[1], O.FOOT);
  put(65, 10, O.RACK); put(66, 10, O.RACK);
  for (const [x, y] of CAMP_DUMMY) put(x, y, O.DUMMY, (x >> 1) % 2);
  put(82, 16, O.TARGET);
  put(61, 11, O.BARREL); put(61, 12, O.BARREL);
  // 望樓
  CAMP_TOWERS.forEach(([sx, y, wx]) => { const left = sx < wx; put(sx, y, O.MTOWER, left ? 0 : 3); put(wx, y, O.MTOWER, left ? 1 : 2); });
  // 帆布圍子（頂掀開）：營房、傷兵帳、軍需帳
  for (const [x0, y0, x1, y1, door] of Object.values(CAMP_TENTS)) rect(x0, y0, x1, y1, (x, y) => {
    if (x === door[0] && y === door[1]) return;
    if (x === x0 || x === x1 || y === y0 || y === y1) put(x, y, O.CANVAS, (x === x0 || x === x1) && (y === y0 || y === y1) ? 2 : x === x0 || x === x1 ? 1 : 0);
  });
  for (const [x, y] of [[62, 19], [62, 20], [62, 21], [62, 22], [66, 19], [66, 20], [66, 21], [66, 22], [64, 19], [64, 20]]) put(x, y, O.MAT);
  for (const [x, y] of MIL_MEDIC.mats) put(x, y, O.MAT);
  put(85, 12, O.CLOTH); put(86, 12, O.MSTOVE);
  for (let y = 20; y <= 22; y++) put(83, y, O.COUNTER);
  for (const x of [85, 86, 87]) { put(x, 20, O.CRATE); put(x, 22, O.SACKS, x % 2); }
  put(87, 21, O.ARMOR);
  // 伙房：兩口大鍋、柴堆、長桌與凳子
  for (const [x, y] of CAMP_CAULDRON) put(x, y, O.CAULDRON);
  put(71, 19, O.WOODPILE);
  for (const y of [20, 22]) for (let x = 77; x <= 79; x++) { put(x, y, O.LTABLE, x - 77); put(x, y + 1, O.STOOL); }
  // 旗杆、軍令牌、馬樁、木籠
  put(73, 18, O.FLAGPOLE); put(76, 25, O.ORDERS);
  for (const x of [80, 81, 82]) put(x, 25, O.HITCH, 0);
  put(CAMP_CELL[0], CAMP_CELL[1], O.CAGE); put(67, 25, O.BARS, 0); put(69, 25, O.BARS, 0); put(68, 24, O.BARS, 1);
  // 燈：自己這幾樣的（不重算整張，渡陰關鬼市的燈留著）
  for (let i = LIGHTS.length - 1; i >= 0; i--) if (LIGHTS[i].mil) LIGHTS.splice(i, 1);
  rect(59, 6, 90, 27, (x, y) => { const o = OB[K(x, y)]; if (o && ODEF[o].l) LIGHTS.push({ x, y, r: ODEF[o].l, o, mil: 1 }); });
  for (const [sx, y] of CAMP_TOWERS) LIGHTS.push({ x: sx, y, r: 3.4, o: O.MTOWER, mil: 1 });
  MIL_KEY = ''; if (S) milMapSync();
}
{ const b0 = MAPS.guandao.build; MAPS.guandao.build = function () { b0(); campBuild(); }; }
// 巡點的小旗、倒下的兵：照手上的軍令擺（mil.js 改了軍令就叫）
let MIL_KEY = '';
function milMapSync() {
  if (!S || CUR_MAP !== 'guandao') return;
  const X = S.mil || {}, o = X.ord, key = (o ? o.op + (o.flags || []).join('') + (o.at || '') + (o.got ? 'g' : '') : '') + (X.circ ? 'c' : '');
  if (key === MIL_KEY) return; MIL_KEY = key;
  for (const [x, y] of PATROL_PTS.concat(FALLEN_PTS)) { const k = K(x, y); if (OB[k] === O.PFLAG || OB[k] === O.MFALLEN) { OB[k] = 0; delete OVAR[k]; } }
  if (o && o.op === 'patrol') PATROL_PTS.forEach(([x, y], i) => { const k = K(x, y); if (!OB[k]) { OB[k] = O.PFLAG; OVAR[k] = o.flags[i] ? 1 : 0; } });
  if (o && o.op === 'tag' && !o.got) { const [x, y] = FALLEN_PTS[o.at], k = K(x, y); if (!OB[k]) { OB[k] = O.MFALLEN; OVAR[k] = o.at % 2; } }
  OVAR[K(76, 25)] = X.circ ? 1 : 0;   // 軍令牌：沒點卯的隔天，你的名字被圈起來
}
{ const t0 = MAPS.guandao.tick; MAPS.guandao.tick = function (o) { t0(o); campSync(); milMapSync(); }; }

/* ---------- 人 ---------- */
const MIL_RED = '#7a3a2a';
const MIL_NPCS = (function () {
  const D = SHL_DATA, LORE = SHL_LORE.NPC, npName = (s) => s.replace(/\{np:(\w+)\}/g, (_, k) => (D.NPCS[k] || { name: '' }).name);
  const L = (lvl, per, o) => Object.assign({ lvl, per, map: 'guandao', camp: 1, brave: 1 }, o);
  // 舊版的話照留，o.add 接在後面（第 36 批，人設在 xsb_talk.js）
  const old = (id, temper, o) => { const seat = D.SEATS[D.SEAT_OF[id]], T = LORE[id], { add, ...r } = o;
    return Object.assign({ id, n: D.NPCS[id].name, role: seat.title, job: 'soldier', temper, lines: T.greet.concat(T.chat).map(npName).concat(add || []) }, r); };
  const folk = (id, role, temper, o) => Object.assign({ id, n: NPC_GEN.nameOf(id, 'soldier', 'm'), role, job: 'soldier', temper, lines: NPC_GEN.folkLines('soldier', temper) }, o);
  const SOLD = (skin, o) => Object.assign({ head: 'helmet', hair: '#333', body: 'armor', cloth: MIL_RED, skin }, o);
  // 兵的一天：06 列隊、07 操練、08 排隊打飯、09 操練、12 校場上歇、13 操練、17 坐長桌、18 打飯、19 營裡走走、21–05 營房睡
  const Q = [[68, 20], [68, 21], [68, 22], [70, 20], [70, 21], [70, 22], [70, 23], [68, 23], [70, 24]];
  const DR = [[66, 16], [68, 16], [70, 16], [74, 16], [75, 16], [78, 16], [72, 15]];
  const SEAT = [[77, 21], [78, 21], [79, 21], [77, 23], [78, 23], [79, 23], [76, 22]];
  const BED = [[62, 19], [62, 20], [62, 21], [62, 22], [66, 19], [66, 20], [66, 21]];
  const day = (i) => [[6, ...CAMP_FORM[i], 0], [7, ...DR[i], i === 6 ? 1 : 0], [8, ...Q[i], 0], [9, ...DR[i], i === 6 ? 1 : 0], [12, 73, 14, 4], [13, ...DR[i], i === 6 ? 1 : 0], [17, ...SEAT[i], i === 6 ? 1 : 0], [18, ...Q[i], 0], [19, 74, 21, 3]];
  const tm = ['alert', 'hot', 'frank', 'quiet', 'alert', 'frank'];
  // 兵卒各說各的：家書、餉、輪換、下一仗（第 36 批）
  const PXL = {
    px_s1: ['營門口站住。來找誰？', '看見那排墳沒有？少看。', '下一仗在哪，上頭還沒說。'],
    px_s2: ['再操一輪，我把木樁劈了。', '北郊來的。地乾了，只好來吃糧。', '別問餉。問了也沒有。'],
    px_s3: ['家書是〔小滿〕念的。我娘說豬生了。', '輪換還有四十天，我數著。', '伙頭今天有肉，信我。'],
    px_s4: ['……排隊。', '刀磨了。', '芮家的。北郊鹽井村。'],
    px_s5: ['轅門外不許逗留。', '教頭說防住再打。我防住了。', '夜裡數三遍箭，少一支要寫條子。'],
    px_s6: ['你也來入營？吃得飽，睡不好。', '營裡的鹽是驛站買的，九文一斤。', '我寄回家的餉，夠買一頭驢了。'],
    px_s7: ['夜裡我站轅門。', '白天睡。別吵。', '燈油省著用。'],
    px_s8: ['口令？……你不是營裡的，走遠點。', '夜裡霧會往這邊挪。', '有東西在叫，別應。'],
    px_t1: ['望樓上看得到廢烽台。今晚有火。', '西邊霧牆，比昨天近。', '下面的，別靠著望樓腳。'],
    px_t2: ['河谷有人影。是採藥的，算了。', '一個時辰換一班。我還差半個。', '風往東吹，聞得到關市的餅香。'],
    px_t3: ['白虎的車隊過去了，三輛。', '看到了就敲鑼，沒看到就站著。', '冷。望樓上沒遮。'],
    px_t4: ['我眼睛好，所以在這。', '十里亭今天冒煙，有人煮粥。', '看久了，霧好像在動。']
  };
  const out = [];
  for (let i = 0; i < 6; i++) out.push(folk('px_s' + (i + 1), '破曉兵卒', tm[i], L(6, 4, { look: SOLD(i % 4), pos: CAMP_FORM[i], bed: BED[i], sleep: [21, 5], sched: day(i), drill: DR[i], lines: PXL['px_s' + (i + 1)] })));
  out.push(old('np_recruit', 'timid', L(3, 3, { n: '范栓', warm: ['你、你也覺得我不是膽小吧？', '今天霍教頭誇我了。一句。'], look: SOLD(1, { head: 'short', hair: '#3a3028' }), pos: CAMP_FORM[6], bed: BED[6], sleep: [21, 5], sched: day(6), drill: DR[6] })));
  // 守夜的兩個：夜裡站轅門外，白天睡（借 s1、s2 的鋪）
  for (const [i, px] of [[7, 73], [8, 76]]) out.push(folk('px_s' + i, '破曉兵卒', i === 7 ? 'quiet' : 'alert', L(6, 6, { look: SOLD(i - 5), pos: CAMP_FORM[i], bed: BED[i - 7], sleep: [9, 17], lantern: 1,
    sched: [[6, ...CAMP_FORM[i], 0], [7, 73, 14, 3], [8, ...Q[i], 0], [17, 74, 21, 3], [18, ...Q[i], 0], [19, 74, 21, 3], [21, px, 27, 0]], lines: PXL['px_s' + i] })));
  CAMP_TOWERS.forEach(([x, y], i) => out.push(folk('px_t' + (i + 1), '望樓哨兵', 'alert', L(6, 7, { look: SOLD((i + 2) % 4), pos: [x, y], sched: [[0, x, y, 0]], lines: PXL['px_t' + (i + 1)] }))));
  out.push(folk('px_bai', '破曉營百夫長', 'alert', L(12, 6, { look: SOLD(2, { head: 'beard', hair: '#4a4038', trim: '#d9b45a' }), pos: [74, 9], sched: [[0, 74, 9, 0], [9, 74, 13, 4], [17, 74, 9, 1]], bai: 1,
    lines: ['點卯不到，名字畫圈。', '營裡三百人，我記得每一張臉。', '韓厲在關上招人，我在這兒養人。', '祭旗那天，旗得我扛。'], warm: ['你點卯從沒遲過。好。', '你的名字，我沒畫過圈。'] })));
  out.push(old('np_huo', 'hot', L(11, 5, { look: SOLD(0, { head: 'beard', hair: '#2a2420' }), pos: [67, 13], sched: [[0, 67, 13, 2]], drillMaster: 1,
    add: ['范栓那小子手抖，可他每天第一個到。', '韓厲要兵，我要活兵。不一樣。'], warm: ['握刀的手對了。練到不用想。', '今天不收錢，陪我練一輪。', '活著回來。我就這一個要求。'] })));
  out.push(old('np_suanpan', 'stingy', L(4, 6, { look: { head: 'hat', hair: '#3a3028', skin: 1, body: 'robe', cloth: '#5a3a2a', trim: '#a8482a', hat: '#4a3322' }, pos: [84, 21], sched: [[0, 84, 21, 0]], shop: 'px_quarter', quarter: 1,
    add: ['姚纓又多舀一勺肉。一勺二兩，我記著。', '帳上欠天星四百七十兩。睡不著就數這個。'], warm: ['多算你一文。別說出去，一文也是錢。', '你的餉我先撥了，帳晚上補。', '坐。這筆帳你幫我看看，我眼花了。'] })));
  out.push(old('np_wen', 'mild', L(5, 6, { look: { head: 'bun', hair: '#4a4038', skin: 0, body: 'robe', cloth: '#d8ccb0', trim: '#a8482a' }, pos: [85, 14], sched: [[0, 85, 14, 1]], medic: 1,
    add: ['苦參又來抄我的病例。抄吧，總比沒人看強。', '老褚那條腿，我保了三回了。'], warm: ['你的指甲乾淨，好。坐下喝口水。', '我留了一包藥，給你的。', '下回出霧，先來我這兒。'] })));
  out.push(folk('px_cook', '伙頭', 'frank', L(5, 4, { n: NPC_GEN.nameOf('px_cook', 'soldier', 'm'), look: { head: 'bald', hair: '#888', skin: 2, body: 'apron', cloth: '#c8b898' }, pos: [69, 19], sched: [[0, 69, 19, 0]], cook: 1,
    lines: ['「吃飯排隊！插隊的沒肉。」', '「鍋裡是糙米和豆子，愛吃不吃。」', '「八點、十八點，鍋蓋一掀就開飯。」', '〔算盤〕又來數我的肉了。數吧，少不了。', '炒麵一包兩文，出營的都揣兩包。'],
    warm: ['給你留了鍋巴。', '多舀你一勺。別跟〔算盤〕說。'] })));
  out.push(old('np_xiaoman', 'frank', L(2, 5, { look: SOLD(1, { head: 'short', hair: '#222', body: 'tunic', cloth: '#a8482a', pants: '#3a3540' }), pos: [77, 24], sched: [[0, 77, 24, 1]], runner: 1, warm: ['你要送信？我跑得比騾車快！', '我爹的名字，你要聽嗎？'] })));
  out.push(old('np_wounded', 'quiet', L(4, 3, { look: SOLD(3, { head: 'short', hair: '#3a3028', body: 'tunic', cloth: '#d8ccb0' }), pos: [87, 16], bed: [87, 16], sleep: [20, 9], sched: [[0, 87, 16, 0]], n: '褚三川', warm: ['你又來了。坐，水在那邊。', '腿好些了。溫姑說的。'] })));
  return out;
})();
for (const d of MIL_NPCS) { DEF[d.id] = d; AFF_GIFT[d.id] = GIFT_JOB.soldier || GIFT_JOB.drifter; }
// 這張圖上沒有的就補（新開局第一次來、舊存檔）；死了的不補
function campSync() {
  if (mapId() !== 'guandao') return;
  for (const d of MIL_NPCS) if (!S.ents.some(e => e.def === d.id)) { const e = mkNpc(d); refreshBag(e); placeNear(e, d.pos[0], d.pos[1]); S.ents.push(e); }
  if (!S.shops.px_quarter) { S.shops.px_quarter = SHOPS.px_quarter.stock.map(([i, n]) => ({ id: i, n })); shopCash('px_quarter'); }
}

/* ---------- 軍需帳的貨（舊版 px_quarter；賣價照渡陰關行情） ---------- */
{ const B = SHL_DATA.BUILDINGS.px_quarter; SHOPS.px_quarter = { n: B.name, buys: B.buys, prices: SHL_DATA.PRICES.duyin, stock: B.stock.map(rowOf) }; SHOP_CASH.px_quarter = 300; }

for (const [id, c] of [[O.MTOWER, '#6e4a33'], [O.CANVAS, '#c8b898'], [O.DAIS, '#8a6145'], [O.DUMMY, '#a87a54'], [O.TARGET, '#c8b060'], [O.CAULDRON, '#3a3a40'], [O.LTABLE, '#8a6145'],
  [O.SACKS, '#b8a070'], [O.ARMOR, '#6e4a33'], [O.MSTOVE, '#8a5a3a'], [O.ORDERS, '#a8482a'], [O.FLAGPOLE, '#a8482a'], [O.BARS, '#5a4028'], [O.PFLAG, '#a8482a'], [O.MFALLEN, MIL_RED], [O.WOODPILE, '#8a6145'], [O.MGATE, '#6e4a33']]) ODEF[id].mini = c;
