'use strict';
/* V2-R2b 族的節（docs/specs/batch51/b51_R2b.md、b51_R2_common.md；八族總表 num_R2b.md）。字首 wo，物件 9950–9979。
 *   既有的節改成那一族自己的過法：狐嫁女（掛燈、撒花瓣、主持喜宴、排進迎親隊）、祝火節（請火回家、大家一起點火盆、吐火戲）、
 *     飛車會（推出門口的小玩意、落選的飛車、你也能參展）、長夜火（守一整夜、輪流添柴、講祖上、天亮朝東喊）、輪值神祭與萬神大會（揹山貨來獻、樹下搭棚）。
 *   新的節：月市（青丘，秋 14–15 夜）、開山祭（廟群，春 6 日；扶桑坡同一天有小的一場）。
 *   開山祭不排在春 5 日：廟群每個初五、十五、廿五是輪值神祭（dsx_lunzhi），一張圖一天只擺得下一個節；隔天「供完歲首的神才進山」。
 * 壞天氣：開山祭遇大雨延一天（毛民濕了難乾）；月市的攤子有棚、其餘室外的節照過（飛車競速下雨不飛是 hwx_fest.js 原本的）。
 * 做法：一支 woTurn 登記在 npcActAdd（15），woNow() 一刻只算一次，沒有節就回 null。找路每刻全圖最多一個人。
 * 存檔 S.wo（用到才建）：y 哪一年、各節做過的（換年清掉），gb 採集祝福到、rp 草繩到、mk 毛民的「山認得你」到（fix52.js）、yb 月市的歌友到、qg 百工頭名的折扣到、ln 坐進守夜圈的年與次數、st 節攤今天賣掉幾份。
 * 人身上的 e._wo、e._wos、e._wop 不存檔（底線開頭，serialize 會丟）。 */

Object.assign(O, { WO_STALL: 9950, WO_MAT: 9951, WO_LAMP: 9952, WO_DOOR: 9953, WO_FIREPOT: 9954, WO_GADG: 9955, WO_OFFER: 9956, WO_HUT: 9957, WO_PILE: 9958, WO_ROCK: 9959, WO_PETAL: 9960 });
for (const [id, n, b, mini, t] of [
  [O.WO_STALL, '月市的攤', 1, '#5a5a98'], [O.WO_MAT, '席子', 1, '#d8bc78'], [O.WO_LAMP, '月燈', 1, '#f4e8b0', '竹竿上一盞圓紙燈，糊得薄，亮起來像一小塊月亮。'],
  [O.WO_DOOR, '門口掛的東西', 0, '#d86a4a'], [O.WO_FIREPOT, '門口的小火盆', 1, '#e8672e'], [O.WO_GADG, '推出門口的小玩意', 1, '#c8a050'],
  [O.WO_OFFER, '獻山貨的席子', 1, '#6f8f4a'], [O.WO_HUT, '樹下的小棚', 1, '#8a9a4a', '幾根枝子搭的小棚，頂上鋪著帶葉的藤。毛民嫌廟裡擠，趕廟會都睡這裡。'],
  [O.WO_PILE, '頭山', 1, '#8a9a4a'], [O.WO_ROCK, '進山的山石', 1, '#8a8894'], [O.WO_PETAL, '花瓣', 0, '#f0a0b0']
]) ODEF[id] = { n, b: !!b, s: false, l: 0, t: t || '', mini };

/* ---------- 存檔 ---------- */
const WO_YEAR = () => SHL_DATA.TIME.YEAR_DAYS * 1440;
// 一年一次的都記在 y 那一年底下，換年整包清掉；跨年的（祝福到幾時）另外放
function woS() {
  const s = S.wo || (S.wo = {}), y = flYear(S.t); if (s.y !== y) { s.y = y; s.d = {}; }
  return s;
}
const woOn = (k) => !!(S && S.wo && S.wo[k] > S.t);
const woMin = () => SHL_TIME.minOfDay(S.t);

/* ---------- 兩個新的節 ---------- */
const WO_KAI = { ji: 450, go: 480, back: 780, rank: 1020, share: 1050, end: 1200, at: [48, 38], rock: [41, 38], more: 1 };
// 大雨延一天：照 dsx_fest.js 曬經的算法（看正午的天、不受測試強制天候影響），每年算一次
const WO_KC = {};
function woKaiAt(t) {
  const y = flYear(t), key = (S.seed || 0) + ':' + y; if (WO_KC[key]) return WO_KC[key];
  const f0 = SHL_TIME._forced(); SHL_TIME._force({}); let wet = false;
  try { wet = /downpour|storm|typhoon/.test(SHL_TIME.weatherHere((y * SHL_DATA.TIME.YEAR_DAYS + 5) * 1440 + 720, 'miaoqun')); } finally { SHL_TIME._force(f0); }
  return (WO_KC[key] = [0, wet ? 7 : 6]);
}
const woIsRace = (d, r) => !!d && !!d.look && raceOf(d) === r;
const WO_YN = [[62, 44, 0], [65, 44, 1], [71, 44, 2], [74, 44, 3], [77, 44, 6], [63, 49, 4], [67, 49, 5], [71, 49, 7]];   // 月市的八個攤：格子、第幾攤
const WO_RENT = [75, 49], WO_YMAT = [[65, 52]];
Object.assign(FLX, {
  wo_yue: { n: '月市', where: '青丘・堂庭村', map: 'qingqiu', at: [2, 14], days: 2, night: 1, hours: [1140, 120], crowd: [69, 46, 5, 1140, 1380], who: (d) => d.map === 'qingqiu' && !d.patrol && !woIsRace(d, 'fox'),
    deco: WO_YN.map(([x, y, v]) => [x, y, O.WO_STALL, v]).concat(WO_YMAT.map(([x, y]) => [x, y, O.WO_MAT, 1]), [[...WO_RENT, O.WO_MAT, 0]],
      [[60, 44], [67, 44], [69, 44], [76, 45], [61, 49], [65, 49], [69, 49], [73, 49], [79, 49], [67, 53], [73, 52]].map(([x, y]) => [x, y, O.WO_LAMP, 0])) },
  wo_kai: { n: '開山祭', where: '廢廟群・東山驛外的路口', map: 'miaoqun', get at() { return S ? woKaiAt(S.t) : [0, 6]; }, days: 1, hours: [360, WO_KAI.end], crowd: [47, 42, 4, 480, 1140], who: (d) => /^ds_/.test(d.id) && !d.shop && !woIsRace(d, 'maomin') && strH(d.id) % 2 === 0,
    deco: [[...WO_KAI.rock, O.WO_ROCK, 0], [51, 37, O.WO_STALL, 8]] },
  wo_kaif: { n: '開山祭', where: '扶桑坡・萬神堂南邊', map: 'fusang', get at() { return S ? woKaiAt(S.t) : [0, 6]; }, days: 1, hours: [360, WO_KAI.end],
    deco: [[66, 46, O.WO_ROCK, 0], [74, 45, O.WO_STALL, 8]] }
});
const WO_NEW = ['wo_yue', 'wo_kai', 'wo_kaif'];
for (const id of WO_NEW) { FL_IDS.push(id); flExtra(id); }
FL_LIT.set(O.WO_LAMP, 2.7);
Object.assign(FL_STR.today, {
  wo_yue: '今晚是月市：四方的狐民都來擺攤，入夜以後堂庭村的路兩邊全是燈，擺到下半夜。',
  wo_kai: '今天開山祭：毛民清早在東山驛外的路口祭山，早上八點全族進山，下午揹回來堆「頭山」，傍晚分山貨。',
  wo_kaif: '今天開山祭：盧其村的毛民在萬神堂南邊擺了山石與席子，進山採了東西都往那裡堆。' });
Object.assign(FL_STR.eve, { wo_yue: '明晚月市，村裡的狐民在路邊立燈竿、鋪席子。', wo_kai: '明天開山祭，路口搬來了一塊山石，毛民在編草繩。', wo_kaif: '明天開山祭，桑林邊有人在編草繩。' });
Object.assign(FL_STR.talk, { wo_yue: ['攤子一年就擺這兩夜，看上了別猶豫。', '面具後頭是誰，猜中三個有彩頭。', '唱得上來就接一句，唱不上來就鼓掌。'],
  wo_kai: ['第一趟的東西不賣，都倒在頭山上。', '交得最多的，長者給頭把刀。', '沒進山的老人也有一份，這是規矩。'], wo_kaif: ['進山先跟山說一聲，走路都穩。', '草繩繫著別剪，自己斷了才算數。'] });
Object.assign(UD_AT, { wo_yue: '青丘堂庭村', wo_kai: '廢廟群', wo_kaif: '扶桑坡' });
Object.assign(UD_DO, { wo_yue: '四方狐民的攤子；猜面具、月下對歌、租張席子賣自己的東西', wo_kai: '跟毛民進山採集，交到頭山比多少，前三名得頭把刀；傍晚分山貨', wo_kaif: '交山貨到小頭山，繫一圈草繩' });
// 這幾張圖不是鎮，festDawn 不說：換日那一句自己說
{ const D0 = dawn; dawn = function () {
  D0.apply(this, arguments); if (!S || P._away || !outdoors()) return;
  for (const id of WO_NEW) { const F = FLX[id]; if (F.map !== mapId()) continue; const d = flDoy(S.t) - flStart(F); if (d >= 0 && d < F.days) log(FL_STR.today[id], 'good'); else if (d === -1) log(FL_STR.eve[id], 'sys'); }
}; }

/* ---------- 節裡才來的人 ---------- */
const woFx = (race, o) => flL(Object.assign({ race }, o));
const WO_YF = [
  ['白三娘', '賣面具的', 1, 'bun', '#e8e0d8', '#5a5a98', ['「猜猜看，面具後頭是誰？」', '「你也是狐？那別說話，你一開口我就認出來了。」', '「面具是紙的，尾巴是真的。」']],
  ['塗小滿', '糊燈的', 2, 'topknot', '#c87a3a', '#a85a3a', ['「南邊帶來的紙，薄，透光。」', '「自己人啊？燈竿幫我扶一下。」', '「月亮圓不圓不要緊，燈圓就行。」']],
  ['蘇問月', '唱歌的', 1, 'long', '#3a2a22', '#7a4a78', ['「我唱上句，你接下句。」', '「小時候聽過這首吧？自己人接得最順。」', '「唱錯了也不要緊，月亮又不收錢。」']],
  ['桂十一', '賣月糕的', 2, 'bun', '#a86a3a', '#c89a4a', ['「月糕，咬開是桂花的。」', '「老家的灶頭味道，你一聞就知道。」', '「買兩塊，回去的路上才不會想。」']],
  ['胡老貨', '走海的行商', 3, 'hat', '#8a847a', '#3a5a6a', ['「從鎮南一路走來，鞋都換了三雙。」', '「在外頭十年，一聽這口音就想坐下。」', '「看看，不買也看看，我陪你看。」']],
  ['尾生', '賣尾鈴的', 1, 'short', '#d89a5a', '#4a6a4a', ['「鈴繫在尾巴根，走路就響。」', '「沒尾巴的繫腰上也行。」', '「你尾巴蓬，要大一號的。」']]
];
WO_YF.forEach(([n, role, skin, head, hair, cloth, lines], i) => { const [x, y] = WO_YN.find(q => q[2] === [0, 1, 2, 3, 6, 5][i]); FL_NPC['wo_yf' + i] = ['wo_yue', n, '月市・' + role, 'trader', ['frank', 'mild', 'mild', 'frank', 'stingy', 'hot'][i], [x, y < 47 ? y - 1 : y + 1], woFx('fox', { head, hair, skin, body: 'robe', cloth, trim: '#f0e0c0', fem: i === 0 || i === 2 }), lines]; });
FL_NPC.wo_ksh = ['wo_kai', '桑阿公', '開山祭・長者', 'herb', 'mild', [42, 39], woFx('maomin', { head: 'beard', hair: '#d8d0c0', skin: 2, body: 'robe', cloth: '#6f7a4a', trim: '#c8ac74' }), ['「進山之前，先跟山說一聲。」', '「自己人，手伸出來，繩子繫緊點。」', '「外頭來的也繫，山不認人，認繩子。」']];
FL_NPC.wo_ks1 = ['wo_kai', '盧大竹', '從扶桑坡來的', 'herb', 'frank', [45, 39], woFx('maomin', { head: 'band', hair: '#6a4a2a', skin: 3, body: 'vest', cloth: '#8a6a3a' }), ['「我們那邊的頭山小，我來看大的。」', '「你也去？跟著我走，路我熟。」']];
FL_NPC.wo_ks2 = ['wo_kai', '葛滿籮', '從鎮東來的', 'herb', 'hot', [46, 39], woFx('maomin', { head: 'bun', hair: '#8a5a32', skin: 1, body: 'tunic', cloth: '#5a7a4a', fem: 1 }), ['「今年頭把刀是我的。」', '「城裡待久了，聞到這個味道才像過年。」']];
FL_NPC.wo_fcm = ['hwx_feiche', '肱阿歪', '飛車會・落選的匠人', 'smith', 'mild', [38, 23], woFx('qigong', { head: 'band', hair: '#5a4a3a', skin: 2, body: 'apron', cloth: '#6a7a8a' }), ['「試飛的時候翅膀掉了，司令說下回再來。」', '「你也懂？那你說是不是左邊那根筋。」', '「孩子們喜歡，那就不算白做。」']];
for (const [id, n, x, y, cloth, kin] of [['wo_fk0', '小榫', 35, 23, '#c87a3a', 1], ['wo_fk1', '小卯', 36, 24, '#5a8a9a', 1]]) FL_NPC[id] = ['hwx_feiche', n, '匠人家的孩子', 'kid', 'mild', [x, y], woFx('qigong', { head: 'short', hair: '#4a3a2e', skin: 1, body: 'tunic', cloth, kid: 1 }), ['「它還會轉！你看你看！」', '「掉翅膀的才好看，裡面全露出來了。」']];
for (const id of Object.keys(FL_NPC)) if (/^wo_/.test(id)) flDefNpc(id);

/* ---------- 東西 ---------- */
Object.assign(ITEMS, {
  wo_xijie: { n: '喜結', t: 'valuable', v: 20, w: 0, gift: 8, desc: '紅繩打的狐尾結。狐嫁女那一夜，喜婆只給自家人。' },
  wo_moonlamp: { n: '小月燈', t: 'goods', v: 8, w: 0, gift: 5, desc: '巴掌大的圓紙燈，月市上才有。送人很體面。' },
  wo_moongao: { n: '月糕', t: 'food', v: 4, w: 0, sat: 16, desc: '圓圓一塊，咬開是桂花餡。月市那兩夜現蒸的。' },
  wo_halfmask: { n: '半面', t: 'valuable', v: 24, w: 0, gift: 8, desc: '只遮一半臉的狐面，另一半留給認得你的人。' },
  wo_tailbell: { n: '尾鈴', t: 'goods', v: 10, w: 0, gift: 5, desc: '一顆小銅鈴繫在絨繩上。狐民繫在尾巴根，走路輕輕響。' },
  wo_shancake: { n: '山菜餅', t: 'food', v: 4, w: 0, sat: 20, desc: '野菜剁碎了和麵烙的餅。開山祭那天，進山的人一人揣兩塊。' },
  wo_braid: { n: '草編小鹿', t: 'goods', v: 6, w: 0, gift: 5, desc: '毛民用藤草編的小鹿，耳朵一長一短。' },
  wo_knife: { n: '頭把刀', t: 'tool', v: 60, w: 1, desc: '開山祭頭山前三名才有的採刀，刀背刻著那一年的記號。帶在身上採集收成 +8%（帶幾把都算一把）。' },
  wo_medal: { n: '百工銅牌', t: 'valuable', v: 30, w: 0, gift: 8, desc: '飛車會百工展頭名的銅牌，背面一圈小齒輪，撥一下還會轉。' }
});
const WO_GOODS = [[['wo_halfmask', 2, 24]], [['wo_moonlamp', 6, 8]], [['qq2_leaf', 6, 2]], [['wo_moongao', 10, 4]], [['qq2_jade', 2, 34]], [['wo_tailbell', 5, 10]], [['zn_candy', 6, 4], ['zy_salt', 4, 6]], [['qq2_wine', 6, 11]], [['wo_shancake', 10, 4], ['wo_braid', 4, 6]]]
  .map(g => g.filter(x => ITEMS[x[0]]));
const WO_ST = [['面具攤', '一排紙面具，每張笑得都不一樣。攤主說猜中三個有彩頭。'], ['月燈攤', '大大小小的圓紙燈，照得攤主一臉亮。'], ['歌攤', '一張席子、一把舊琴，旁邊擱著撿來壓歌本的紅葉。'], ['月糕攤', '蒸籠一掀，整條路都是桂花味。'],
  ['玉攤', '磨玉師傅把鋪子搬到了路邊，燈底下看玉更透。'], ['尾鈴攤', '竹架上掛滿小銅鈴，風一過就響成一片。'], ['遠貨攤', '走海的行商從南邊帶來的零碎東西。'], ['桂酒攤', '掌櫃的把酒罈搬到月亮底下，說這樣喝比較香。'], ['山菜餅攤', '現烙的山菜餅，旁邊一排草編的小鹿。']];
// 每樣一天賣幾份（flStallBuy 的那一格存貨換一攤就重算，這裡攤子多，自己記）
function woStallBuy(v) {
  const [h0, h1] = FLX[v === 8 ? 'wo_kai' : 'wo_yue'].hours, m0 = woMin(); if (h0 < h1 ? m0 < h0 || m0 >= h1 : m0 < h0 && m0 >= h1) return UI.info(WO_ST[v][0], '布蓋著，擺攤的人不在。');
  const s = woS(), st = s.st && s.st.d === day() ? s.st : (s.st = { d: day(), n: {} }), key = (id) => v + id;
  UI.choice(WO_ST[v][0], WO_ST[v][1], WO_GOODS[v].map(([id, n0, pr]) => { const left = n0 - (st.n[key(id)] || 0);
    return [`${ITEMS[id].n}（${pr} 兩・剩 ${left}）`, () => {
      if (left <= 0) return log('這一樣今天賣完了。'); if (P.gold < pr) return log('銀兩不夠。', 'bad');
      P.gold -= pr; st.n[key(id)] = (st.n[key(id)] || 0) + 1; addItem(id, 1); log(`你買了一份${ITEMS[id].n}。`, 'good'); UI.refresh();
    }]; }).concat([['離開']]));
}
const woHint = (act, st, off) => ({ how: '撞上去', act, t: '', st: st || '', off: !!off });
Object.assign(ODEF[O.WO_STALL], { use(x, y, k) { woStallBuy(OVAR[k] | 0); }, hint(k) { return woHint('買東西', WO_ST[OVAR[k] | 0][0]); } });
Object.assign(ODEF[O.WO_LAMP], { use() { UI.info('月燈', ODEF[O.WO_LAMP].t); }, hint() { return woHint('看燈'); } });
Object.assign(ODEF[O.WO_HUT], { use() { UI.info('樹下的小棚', ODEF[O.WO_HUT].t); }, hint() { return woHint('看小棚'); } });
const WO_GT = [['發條鴨', '一隻銅輪子的木鴨，上一次弦能從門口走到路對面。'], ['九葉風車', '九片葉子兩個方向轉，主人說這叫「互相讓一讓」。'], ['會走的茶壺', '壺底四隻小腳，水開了自己走過來。就是不會停。'], ['落選的飛車', '翅膀掉了一邊，螺旋葉還在慢慢轉。落選了，圍著看的孩子比哪一台都多。']];
Object.assign(ODEF[O.WO_GADG], { use(x, y, k) { const g = WO_GT[OVAR[k] | 0]; UI.info(g[0], g[1]); }, hint(k) { return woHint('看' + WO_GT[OVAR[k] | 0][0]); } });
// 頭把刀只算一把；採集祝福（毛民獻山貨、開山祭的草繩）一成，兩邊都有也只算一次
{ const AS0 = affixSum; affixSum = function (k) { const v = AS0.apply(this, arguments); return k !== 'gather' || !S ? v : v + (woOn('gb') ? 10 : 0) + (woOn('mk') ? 10 : 0) + (countItem('wo_knife') ? 8 : 0); }; }
{ const M0 = miasmaTick; miasmaTick = function () {
  if (!P || !S || S.over || !woOn('rp')) return M0.apply(this, arguments);
  const z = mzSt(), p0 = z.p; M0.apply(this, arguments); if (z.p > p0) z.p = p0 + (z.p - p0) * .85;
}; }
{ const U0 = useItem; useItem = function (idx) { const it = P.inv[idx]; if (it && it.id === 'wo_knife') return log('頭把刀帶在身上就有用：採集收成 +8%。'); return U0.apply(this, arguments); }; }
SELL_MULTS.push(() => (woOn('yb') && mapId() === 'qingqiu' ? 1.1 : 1));
PRICE_MULTS.push(() => (woOn('qg') && mapId() === 'qigong' ? .9 : 1));

/* ---------- 一刻只算一次：現在這張圖在過哪個節 ---------- */
// 外地同族：[族, 節, 門口掛第幾種]；同一族一天只會有一個
const WO_RF = [['fox', 'nsa_huj', 0], ['fox', 'wo_yue', 0], ['yanhuo', 'nsa_zhuhuo', 1], ['qigong', 'hwx_feiche', 2], ['kuafu', 'bsx_lnf', 3], ['maomin', 'wo_kai', 4]];
let WO_C = { t: -1 };
const WO_ROLE = { nsa_huj: 'fox', wo_yue: 'fox', nsa_zhuhuo: 'yanhuo', hwx_feiche: 'qigong', bsx_lnf: 'kuafu', bsx_lnl: 'kuafu', dsx_lunzhi: 'maomin', dsx_wanshen: 'maomin', wo_kai: 'maomin', wo_kaif: 'maomin' };
const woFolk = (e, race) => e.k === 'npc' && !e.dead && !e.follow && !childIs(e) && raceOf(e) === race;
function woNow() {
  if (WO_C.t === S.t && WO_C.m === CUR_MAP) return WO_C.F;
  let id = outdoors() ? flHere() : null, race = id && WO_ROLE[id], away = 0;
  if (!race && outdoors()) { const a = WO_RF.find(([r, f]) => FLX[f].map !== CUR_MAP && !RACES[r].at.includes(CUR_MAP) && flIs(f)); if (a) { id = a[1]; race = a[0]; away = 1; } else id = null; }
  if (!race) { WO_C = { t: S.t, m: CUR_MAP, F: null }; return null; }
  const key = CUR_MAP + id + Math.floor(S.t / 60); let F = WO_C.last && WO_C.last.key === key ? WO_C.last : null;
  if (!F) {   // 名單每小時重排一次；照代號排，順序不會變
    const L = S.ents.filter(e => woFolk(e, race) && !DEF[e.def].flF && !DEF[e.def].guard).map(e => e.def).sort();
    F = { key, id, race, away, ix: new Map(L.map((d, i) => [d, i])), sp: WO_C.last && WO_C.last.id === id && WO_C.last.key.startsWith(CUR_MAP) ? WO_C.last.sp : {} };
  }
  WO_C = { t: S.t, m: CUR_MAP, F, last: F }; return F;
}
// 門口：床所在那間屋子的門外一格；沒有屋子的回 null
function woDoor(d) {
  const b0 = d.bed; if (!b0 || (d.map && d.map !== CUR_MAP)) return null; const b = BLD[BIN[K(b0[0], b0[1])]]; if (!b || !b.doors || !b.doors.length) return null;
  const [x, y] = b.doors[0], o = [[0, 1], [0, -1], [1, 0], [-1, 0]].find(([a, c]) => inb(x + a, y + c) && BIN[K(x + a, y + c)] < 0); return o ? { x: x + o[0], y: y + o[1], dx: x, dy: y, b: b.id } : null;
}
// 門邊擺得下東西的一格（不堵門口那一格）
function woBeside(w) { const s = [[1, 0], [-1, 0], [2, 0], [-2, 0]].map(([a, c]) => [w.x + a, w.y + c]).find(([x, y]) => inb(x, y) && !OB[K(x, y)] && BIN[K(x, y)] < 0 && passable(x, y)); return s || null; }
// 找一格空地（不壓路、不壓採集點），一個節期只找一次
function woFree(F, key, x, y) {
  if (F.sp[key]) return F.sp[key];
  for (let r = 0; r < 7; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const k = K(x + dx, y + dy); if (inb(x + dx, y + dy) && !OB[k] && !ROAD[k] && !NODE_AT[k] && BIN[k] < 0 && !DIRS.some(([a, b]) => OB[k + a + b * MW] === O.WO_PILE) && passable(x + dx, y + dy) && !Object.values(F.sp).some(([a, b]) => Math.abs(a - x - dx) + Math.abs(b - y - dy) < 2)) return (F.sp[key] = [x + dx, y + dy]); }
  return (F.sp[key] = [x, y]);
}

/* ---------- 各節：第 i 個人現在該在哪（回 [x, y, { it 手上的東西, fx 朝向, up 背對, snap 直接站上去 }]；null＝照平常） ---------- */
const WO_HJ = { qq2_oldw: 'host', qq2_inn: 'door', qq2_jader: 'petal', qq2_winer: 'walk', qq2_fisher: 'walk' };
const woHjWait = { qq2_winer: [95, 48, 3], qq2_fisher: [92, 48, 11] };   // 等隊伍的路邊、排在隊頭後面第幾格（狐隔一格一個，單數格是空的）
const WO_ZSPIT = [[75, 40], [72, 40], [69, 40]];
const WO_ZL = [[4, 'yzu_taihuo', 1150], [2, 'nsa_zhap0', 1200], [5, 'nsa_zhap1', 1240]];   // 別的厭火人點的三盆：第幾盆、誰、幾點
const WO_ZQ = { yzu_menzhu: 0, yzu_buzhu: 1, yzu_cakewife: 2, yzu_villw: 3, yzu_elder: 4 };
const WO_LNP = { danhu: [[98, 69], [98, 71], [102, 67], [104, 70], [104, 67], [99, 66], [103, 66]], hanyuan: [[33, 68], [35, 68], [30, 67]] };
const woBraz = (i) => { const [x, y] = NSA_ZH_BRAZ[i]; const q = FL_KS.find(([k, o]) => o === O.NSA_ZBRAZ && Math.abs(k % MW - x) + Math.abs((k / MW | 0) - y) <= 1); return q ? q[0] : -1; };
const WO_PLAY = {
  nsa_huj(e, i, m) {
    const r = WO_HJ[e.def], st = nsaHjStep(); if (!r) return null;
    if (r === 'host') return [88, 33, { fx: 1, line: st >= 0 ? '人齊了就開席，別急。' : '紅燈都點上，今晚有人出嫁。' }];
    if (r === 'door') { const w = woDoor(DEF[e.def]); return w && (m >= 1200 && m < 1350) ? [w.x, w.y, { it: 'lamp', line: '燈掛高一點，讓牠們看得見。' }] : null; }
    if (r === 'petal') return [86, 48, { it: 'petal', up: 1, line: '花瓣撒路邊，新娘子腳下軟。' }];
    const [wx, wy, off] = woHjWait[e.def], L = nsaHjLead(Math.max(0, st)); if (st < 0) return [wx, wy, { it: 'lamp' }];
    if (L.end) return [87, e.def === 'qq2_winer' ? 32 : 34, { it: 'lamp', fx: 1, line: '總算送到了，酒呢？' }];
    const R0 = nsaHjRoute(), s = R0[Math.max(0, L.idx - off)], near = Math.abs(e.x - s[0]) + Math.abs(e.y - s[1]);
    return near <= 2 ? [s[0], s[1], { it: 'lamp', snap: 1 }] : L.idx - off > R0.findIndex(([x, y]) => x === wx && y === wy - 1) + 1 ? [s[0], s[1], { it: 'lamp' }] : [wx, wy, { it: 'lamp', up: 1, line: '隊伍到這兒，我就跟上。' }];
  },
  wo_yue(e) {
    const at = { qq2_jader: [63, 50], qq2_winer: [71, 50], qq2_fisher: [65, 53], qq2_oldw: [66, 46] }[e.def];
    return at ? [at[0], at[1], { up: at[1] > 47, line: { qq2_oldw: '四方的人都回來了，好。', qq2_winer: '月亮底下，酒不上頭。', qq2_jader: '燈下看玉，看得到水。', qq2_fisher: '曬的小魚乾，配酒正好。' }[e.def] }] : null;
  },
  nsa_zhuhuo(e, i, m) {
    const lit = WO_ZL.find(q => q[1] === e.def), s = woS().d;
    if (lit) { const k = woBraz(lit[0]); return k >= 0 && m >= 1112 && m < lit[2] + 6 ? [...woFree(woNow(), 'z' + lit[0], k % MW, (k / MW | 0) + 1), { it: 'fire', up: 1 }] : null; }
    const q = WO_ZQ[e.def]; if (q === undefined || m < (q > 2 ? 950 : 1040)) return null;   // 住基山村的要走兩個小時
    if (m < 1112 + q * 8) return [82 + Math.min(q, 3), q > 3 ? 37 : 36, { it: m >= 1110 ? 'fire' : 'bowl', fx: -1 }];
    const w = woDoor(DEF[e.def]), home = s.zh || (s.zh = {}); if (!w) return null;
    if (!home[e.def]) { if (e.x === w.x && e.y === w.y) home[e.def] = S.t; return [w.x, w.y, { it: 'fire' }]; }
    if (S.t - home[e.def] < 14) return [w.x, w.y, { line: '火到家了，今年暖。' }];
    if (q < 3 && m >= 1160 && m < 1320) return [...WO_ZSPIT[q], { spit: q }];
    return null;
  },
  hwx_feiche(e, i, m) {
    if (m < 480 || m >= 1080) return null; const at = [21, 24, 27, 30, 33], h = m / 30 | 0;
    switch (e.def) {
      case 'qg_boss': return [at[h % 5], 19, { up: 1, line: '齒距不勻。重做。' }];
      case 'qg_plan': return [at[(h + 2) % 5] + 1, 19, { up: 1, line: '圖紙呢？沒圖紙不算數。' }];
      case 'qg_test': return [36, 21, { fx: 1, line: WO_NIT[h % WO_NIT.length] }];
      case 'qg_shuang': return [37, 22, { fx: -1, line: WO_NIT[(h + 3) % WO_NIT.length] }];
    } return null;
  },
  bsx_lnf(e, i, m) { return woLnPos(e, i, m, 'danhu'); },
  bsx_lnl(e, i, m) { return woLnPos(e, i, m, 'hanyuan'); },
  dsx_lunzhi(e, i, m) { const T = lzTemple(); return woMao(e, i, m, T.x0 + 5, T.y0 + 11); },
  dsx_wanshen(e, i, m) { return woMao(e, i, m, 79, 46); },
  wo_kai(e, i, m) { return woKaiPos(e, i, m, WO_KAI.at, WO_KAI.rock); },
  wo_kaif(e, i, m) { return woKaiPos(e, i, m, [70, 46], [66, 46]); }
};
const WO_NIT = ['左邊那根筋細了半分。', '榫頭鬆，風一大就散。', '好看是好看，飛不飛？', '你去年那台也這樣。', '這顆釘子誰敲的？歪的。', '機關這種事，要讓三分。'];
const WO_LNS = ['祖上追日，走壞幾雙鞋？', '他渴了，河都喝淺了。', '杖插下去，長成一片林。', '夏天追太陽，冬天等它。', '腿長不是拿來逃的。', '守到天亮，它就回來。'];
const woLnElder = (m) => (m === 'danhu' ? 'dh_granny' : 'hyn_barter');
function woLnPos(e, i, m, map) {
  if (DEF[e.def].map !== map || /keeper|guard/.test(e.def)) return null; const p = WO_LNP[map][i]; if (!p) return null;
  const F = woNow(), n = Math.min(F.ix.size, WO_LNP[map].length), h = m / 30 | 0;
  if (e.def === woLnElder(map) && m >= 352 && m < 360) return [p[0], p[1], { fx: 1 }];
  if (map === 'danhu' && [1260, 0, 180].includes(m) && ((m / 180 | 0) + 3) % n === i) return [p[0], p[1], { it: 'wood', line: '換我添柴。' }];
  return [p[0], p[1], { fx: p[0] < (map === 'danhu' ? 101 : 34) ? 1 : -1, line: h % n === i ? WO_LNS[(h + i) % WO_LNS.length] : 0 }];
}
// 毛民趕廟會：早上揹山貨來獻，其餘時間坐在廟外的樹下編東西
function woMao(e, i, m, x, y) {
  if (/kid|boy/.test(e.def) || m < 420 || m >= 1140) return null; const F = woNow(), o = woFree(F, 'of', x + 3, y);
  // 樹下的位子：排在兩邊，那一格是樹、是牆就在旁邊另找；第七個人起也另找（不然走不到，或兩個人搶同一格，站在旁邊等一天）
  const at = (j) => { const c = woFree(F, j % 2 ? 'h1' : 'h0', x + (j % 2 ? 9 : -6), y + 3); return [c[0] + (j > 1 ? -1 : 1), c[1] + (j > 3 ? 1 : 0)]; }, q = at(i);
  // 前六個位子先記著，另找的人才不會找到別人的
  for (let j = 0; j < 6; j++) F.sp['q' + j] = at(j);
  const s = i > 5 || !passable(...q) ? woFree(F, 'm' + i, ...q) : q;
  if (m < 480 + i * 20) return [...s, { it: 'basket' }];
  if (m < 540 + i * 20) return [...woFree(F, 'o' + i, o[0] + (i % 2 ? 2 : -2), o[1] + (i >> 1)), { it: 'basket', line: '山裡帶下來的，給神嚐嚐。' }];
  return [...s, { it: 'grass', line: i % 2 ? '廟裡擠，樹下涼快。' : '這根藤軟，編得密。' }];
}
function woKaiPos(e, i, m, pile, rock) {
  // 天沒亮（05:00 前）還在床上睡，不要半夜站到山石前
  if (m < 300) return null;
  const F = woNow(); if (m < WO_KAI.go) return [...woFree(F, 'r' + i, rock[0] - 2 + i % 5, rock[1] + 1 + (i > 4 ? 1 : 0)), { it: 'grass', up: 1, line: m < WO_KAI.ji ? '山啊，我們要進來了。' : '繩子繫好了，走！' }];
  if (m < WO_KAI.back - (F.id === 'wo_kaif' ? 60 : 0)) {
    if (!F.nd) F.nd = Object.keys(NODE_AT).map(Number).filter(k => GN[NODE_AT[k].o].kind === 'herb' && (k / MW | 0) > 45).sort((a, b) => strH('wo' + a) - strH('wo' + b));
    if (!F.nd.length) return null; const k = F.nd[(i * 3 + (m / 150 | 0)) % F.nd.length]; return [...woFree(F, 'n' + i + (m / 150 | 0), k % MW + 1, k / MW | 0), { it: 'basket', line: '留兩顆，明年還要來。' }];
  }
  if (m < WO_KAI.rank) return [...woFree(F, 'p' + i, pile[0] + [-3, -2, 2, 3][i % 4], pile[1] + (i > 3 ? 4 : 1)), { it: 'basket', up: 1, line: '嘩——倒上去！' }];
  return [...woFree(F, 'p' + i, pile[0] + [-3, -2, 2, 3][i % 4], pile[1] + (i > 3 ? 4 : 1)), { it: 'grass', line: m < WO_KAI.share ? '今年的山，比去年高。' : '這份給沒進山的阿婆。' }];
}
// 外地同族：那天有一個小時站在自家門口，朝老家的方向看
const WO_AWAY = { fox: ['青丘今晚該亮燈了。', 0], yanhuo: ['灶裡的火，今晚不能熄。', 0], qigong: ['今年誰的翅膀又掉了？', 0], kuafu: ['老家的火，現在正旺吧。', 1], maomin: ['山開了，我人在這裡。', 0] };
function woAwayPos(e, F) {
  const m = woMin(), a = FLX[F.id].night || F.race === 'yanhuo' ? 1200 : 1080; if (m < a || m >= a + 60) return null;
  const w = woDoor(DEF[e.def]) || { x: DEF[e.def].pos[0], y: DEF[e.def].pos[1] }; return [w.x, w.y, { it: F.race === 'qigong' ? 'gear' : F.race === 'maomin' ? 'grass' : '', up: WO_AWAY[F.race][1], line: WO_AWAY[F.race][0] }];
}

let WO_PF = -1;   // 這一刻已經有人找過路
function woTurn(e, d) {
  const F = woNow(); if (!F) return false;
  let i = F.ix.get(e.def); if (i === undefined) { if (!d.flF || d.nsaProc || (d.flF !== 'wo_kai' && !WO_ZL.some(q => q[1] === e.def))) return false; i = Math.max(5, F.ix.size) + ['wo_ksh', 'wo_ks1', 'wo_ks2'].indexOf(e.def); }
  if (e.hurt >= day() || (HEAD && HEAD.e === e) || (PANEL && PANEL.e === e) || (d.shop && !/^(nsa_|wo_yue|bsx_)/.test(F.id) && isOpen(d.shop))) return false;
  const q = F.away ? woAwayPos(e, F) : e.def === 'wo_ksh' && woMin() >= WO_KAI.go ? [WO_KAI.rock[0] + 1, WO_KAI.rock[1] + 1, { it: 'grass' }] : WO_PLAY[F.id](e, i, woMin());
  if (!q) { e._wo = null; return false; }
  const [x, y, o] = q; if (e.st === 's') e.st = 'n'; e._wo = o;
  if (e.x === x && e.y === y) { if (o.fx) e.fx = o.fx; e.up = o.up ? 1 : 0; if (o.line) woSay(e, o.line); return true; }
  // 排隊走的那一格剛好站著路人：跟他換位子。疊著會被 live_fix.js 的 ljUnstack 擠出隊伍
  if (o.snap) { if (!(P.x === x && P.y === y)) { const q = entAt(x, y); if (q && q.k === 'npc' && !DEF[q.def].nsaProc) { q.x = e.x; q.y = e.y; q._path = null; } e.fx = Math.sign(x - e.x) || e.fx; e.x = x; e.y = y; e._path = null; } return true; }
  if (e._wop > S.t) return true;
  // 一刻只替一個人找路；等了五刻還輪不到（有人被擋住、每一刻都在重找）就不等了
  if (!e._path || e._pt !== K(x, y) || !e._path.length) { if (WO_PF === S.t && (e._woq = (e._woq || 0) + 1) < 5) return true; e._woq = 0; WO_PF = S.t; }
  const nk = e._path && e._pt === K(x, y) && e._path.length ? e._path[e._path.length - 1] : -1;
  // 手上還留著往上一個地方的路，也算沒路（不然每一刻重找、站著不動一整天）
  if (!stepTo(e, x, y, 12000) && (!e._path || e._pt !== K(x, y))) {
    e._path = null;   // 被站著的人擋住就繞開那一格；真的走不到，十分鐘後再找，不每一刻重找
    if (nk >= 0 && nk !== K(x, y)) { FP_AVOID = nk; e._path = findPath(e, e.x, e.y, x, y, 12000); FP_AVOID = -1; e._pt = K(x, y); WO_PF = S.t; }
    if (!e._path) e._wop = S.t + 10;
  }
  return true;
}
// 同一個人兩個小時內只說一次；看得到的人才說
function woSay(e, t) { if (P._away || (e._wos || 0) > S.t || mdist(e, P) > 9) return; e._wos = S.t + 120; say(e, t, { chat: 1 }); }
addEventListener('DOMContentLoaded', () => npcActAdd(15, woTurn));   // folk_act.js 比這支晚載入

/* ---------- 擺設：一張清單（節裡加的、前一天預備的、過後兩天留著的、門口掛的），一刻排一次 ---------- */
let WO_SK = '', WO_DR = null;
function woDoors(F) {   // 同族的門口（一天只找一次）
  const key = CUR_MAP + F.id + day(); if (WO_DR && WO_DR.key === key) return WO_DR.L;
  const seen = {}, L = []; WO_DR = { key, L };
  for (const e of S.ents) {
    if (!woFolk(e, F.race) || DEF[e.def].flF) continue; const w = woDoor(DEF[e.def]); if (!w) continue;
    const z = seen[w.b] = seen[w.b] || { w, at: 0, who: [] }; z.who.push(e.def); if (z.at) continue; z.at = woBeside(w); if (z.at) L.push(z);
  }
  return L;
}
function woList() {
  const out = [], F = woNow(), m = woMin(), y = flYear(S.t);
  const since = (id) => { const X = FLX[id]; return X.map === CUR_MAP ? flDoy(S.t) - flStart(X) - (X.days - 1) - (X.night && m < X.hours[1] ? 1 : 0) : -9; };   // 0 節的最後一天，1–2 節後
  if (F) {
    const rf = WO_RF.find(q => q[0] === F.race), d = woS().d;
    woDoors(F).forEach((z, i) => {
      if (F.id === 'nsa_zhuhuo' && !F.away) { const on = z.who.some(id => d.zh && d.zh[id]) || (d.send === z.w.b); out.push([...z.at, O.WO_FIREPOT, on ? 1 : 0, on ? 2.4 : 0]); return; }
      if (F.id === 'hwx_feiche' && !F.away) { out.push([...z.at, O.WO_GADG, i % 3]); return; }
      if (F.id !== 'bsx_lnl' && F.id !== 'dsx_lunzhi' && F.id !== 'dsx_wanshen') out.push([...z.at, O.WO_DOOR, rf[2], rf[2] === 1 || rf[2] === 3 || rf[2] === 0 ? 1.8 : 0]);
    });
    if (F.id === 'nsa_huj') { const st = nsaHjStep(), idx = st < 0 ? 0 : nsaHjLead(st).idx; if (idx > 45) out.push([84, 48, O.WO_PETAL, 0], [87, 48, O.WO_PETAL, 1], [89, 48, O.WO_PETAL, 2]); }
    if (F.id === 'hwx_feiche') out.push([36, 22, O.WO_GADG, 3]);
    if ((F.id === 'dsx_lunzhi' || F.id === 'dsx_wanshen') && F.sp.of && m >= 420) out.push([...F.sp.of, O.WO_OFFER, m >= 560 ? 1 : 0], ...['h0', 'h1'].filter(k => F.sp[k]).map(k => [...F.sp[k], O.WO_HUT, 0]));
    if (F.id === 'wo_kai' || F.id === 'wo_kaif') { const p = F.id === 'wo_kai' ? WO_KAI.at : [70, 46]; out.push([...p, O.WO_PILE, m < WO_KAI.back ? 0 : m < 880 ? 1 : m < 960 || F.id === 'wo_kaif' ? 2 : m < WO_KAI.share + 60 ? 3 : 1]); }
  }
  // 前一天預備、過後兩天還在
  const yue = since('wo_yue'), kai = since('wo_kai'), kaf = since('wo_kaif');
  if ((yue === -2 && m >= 600) || ((yue === 1 || yue === 2) && !F)) out.push(...[[60, 44], [67, 44], [69, 49], [73, 49]].map(([x, yy]) => [x, yy, O.WO_LAMP, 1]), [...WO_RENT, O.WO_MAT, 0]);
  if ((kai === -1 && m >= 600 && !(F && F.id === 'wo_kai')) || kai === 1 || kai === 2) out.push([...WO_KAI.rock, O.WO_ROCK, kai > 0 ? 0 : 1], [...WO_KAI.at, O.WO_PILE, 0]);
  if (kaf === 1 || kaf === 2) out.push([66, 46, O.WO_ROCK, 0]);
  return out.length ? out : null;
}
{ const L0 = loadState; loadState = function () { WO_SK = ''; const r = L0.apply(this, arguments); WO_SK = ''; return r; }; }
function woSync() {
  const key = S.t + CUR_MAP; if (key === WO_SK) return; WO_SK = key;
  const F = woNow(), L = outdoors() ? woList() : null; if (!L && !NSA_DK.wo && !F && !WO_MV) return;
  nsaDeco('wo', L);
  for (let i = LIGHTS.length - 1; i >= 0; i--) if (LIGHTS[i].nsa === 'womv') LIGHTS.splice(i, 1);
  WO_MV = 0; if (!F) return;
  for (const e of S.ents) if (e._wo && /lamp|fire/.test(e._wo.it || '')) { LIGHTS.push({ x: e.x, y: e.y, r: 1.9, o: 0, nsa: 'womv' }); WO_MV = 1; }
  if (F.id === 'nsa_zhuhuo' && !F.away) for (const [b, , t] of WO_ZL) { const k = woBraz(b); if (k < 0 || woMin() < t || woMin() >= FLX.nsa_zhuhuo.hours[1]) continue; if (OVAR[k] !== 1) OVAR[k] = 1; if (!nsaZh().lit.includes(k)) { LIGHTS.push({ x: k % MW, y: k / MW | 0, r: 3.4, o: O.NSA_ZBRAZ, nsa: 'womv' }); WO_MV = 1; } }
}
let WO_MV = 0;
{ const FS0 = festSync; festSync = function () { FS0.apply(this, arguments); if (S && P) woSync(); }; }

// 青丘的狐市開收時會整個重排燈光（qq2Lights 只認 ODEF.l），節的燈會一起不見：重排完叫擺設再擺一次。狐嫁女原本的紅燈也是這樣暗掉的
{ const L0 = qq2Lights; qq2Lights = function () { L0.apply(this, arguments); FL_KEY = null; for (const c in NSA_DK) NSA_DK[c].sig = null; WO_SK = ''; }; }

/* ---------- 到點的事：齊聲一喊、添柴、天亮、唱名 ---------- */
{ const MT0 = mapTick; mapTick = function () {
  MT0.apply(this, arguments); if (!S || S.over) return; const F = woNow(); if (!F || F.away) return; const m = woMin();
  if (F.id === 'nsa_zhuhuo' && m === 1110 && !P._away) { for (const e of S.ents) if (raceOf(e) === 'yanhuo' && mdist(e, P) < 16) UI.float(e.x, e.y, '火來——！', '#ffb04a'); log('大殿前的長明火「轟」地竄起來，厭火人齊聲一喊：「火來——！」', 'good'); }
  if (F.id === 'bsx_lnf' && (m === 1260 || m === 0 || m === 180)) { const s = bsxLnS('danhu'); if (!s.out && s.fire < BSX_LN.max) { s.fire++; bsxLnSync(); } }
  if ((F.id === 'bsx_lnf' || F.id === 'bsx_lnl') && m === 354 && !P._away) { const e = S.ents.find(q => q.def === woLnElder(CUR_MAP) && !q.dead); if (e && mdist(e, P) <= 14) { e.fx = 1; say(e, '回來了——！'); log(`天邊剛有一線白，${DEF[e.def].n}站起來，朝東喊了一聲：「回來了——！」圈子裡的人都跟著抬頭。`, 'good'); } }
  if (F.id === 'wo_kai' && m >= WO_KAI.rank) woKaiSettle();
}; }

/* ---------- 狐民：不戴面具，走在隊伍中段旁邊幫忙提燈 ---------- */
// 隊伍裡的空格下一步就有狐踏進來，人站不進去，所以算「走在中段旁邊兩格內」
function woHjFox() {
  const h = nsaHj(), st = nsaHjStep(); if (st < 0) return; const L = nsaHjLead(st);
  if (h.st !== '' && h.st !== 'on') return;
  if (L.end) { if (h.st === 'on') { h.st = 'feast'; log('隊伍走進林間空地。你把燈掛上樹，喜婆朝你招手：「自家人，過來喝一杯。」', 'good'); UI.stopAuto(); } return; }
  const R0 = nsaHjRoute(); let d = 99; for (let i = Math.max(0, L.idx - 10); i <= Math.max(0, L.idx - 3); i++) d = Math.min(d, Math.max(Math.abs(P.x - R0[i][0]), Math.abs(P.y - R0[i][1])));
  if (h.st === '') { if (d <= 1) { h.st = 'on'; h.lag = 0; log('抬轎的狐往旁邊讓了讓，塞給你一盞紅燈：「來得正好，中間缺一盞。」', 'good'); UI.float(P.x, P.y, '提燈', '#ff9a8a'); } return; }
  if (d <= 3) { h.lag = 0; return; }
  if (++h.lag === 1) log('你離隊伍遠了，走回隊伍旁邊（三格內）。', 'bad');
  if (h.lag > 6) { h.st = ''; h.lag = 0; log('你落下太遠，燈先交回去了。追上隊伍還能再提。', 'bad'); UI.stopAuto(); }
}
{ const C0 = nsaHjCheck; nsaHjCheck = function () { return xiIs('fox') ? woHjFox() : C0.apply(this, arguments); }; }
{ const O0 = nsaHjOut; nsaHjOut = function () { if (xiIs('fox')) { log('你碰到了隊伍，前頭的狐往旁邊讓了讓。', 'sys'); return; } return O0.apply(this, arguments); }; }
{ const D0 = nsaHjDrink; nsaHjDrink = function () {
  const was = nsaHj().st; D0.apply(this, arguments);
  if (was === 'feast' && nsaHj().st === 'done' && xiIs('fox')) { addItem('wo_xijie', 1); this.line += '\n喜婆又往你手裡塞了一只紅繩結：「自家人才有。」'; log('喜婆多給了你一只喜結。', 'good'); }
}; }

/* ---------- 月市：猜面具、對歌、擺一夜攤 ---------- */
const WO_MQ = [['面具後頭一股桂花酒香，袖口還沾著酒糟。', '桂守成'], ['他接過杯子先對著燈照了照，像在看玉有沒有裂。', '連水生'], ['手上有繩子勒出來的老繭，身上一股河水味。', '江浦'], ['她先問你「住店還是打尖」，才想起自己戴著面具。', '蘇晚棠'], ['走得慢，開口就叫你「孩子」，說那塊石頭又長青苔了。', '蘭姥']];
const WO_GE = [['月亮上來呀——照哪一家？', '照山前山後，照你門口的花。', '照得太亮，睡不著。'], ['尾巴長來呀——掃什麼？', '掃落葉三層，掃出一條路來。', '掃完了誰付工錢？'], ['走遠的人呀——幾時回？', '燈籠紅了就回，月糕熱著就回。', '回不回，寫封信來。'], ['林子深呀——誰在笑？', '是風笑，是狐笑，是你自己在笑。', '別嚇人，我膽子小。']];
// 三輪：題目照日子抽，每輪的選項順序也照日子；done(對幾個)
function woRounds(n, title, ask, done) { let hit = 0; const go = (i) => { if (i >= n) return done(hit); const [text, opts] = ask(i); UI.choice(`${title}（${i + 1}／${n}）`, text, opts.map(([t, ok]) => [t, () => { if (ok) hit++; go(i + 1); }]).concat([['算了']])); }; go(0); }
const woShuf = (L, k) => L.map((x, i) => [h2(day(), i, k), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
function woMask() {
  const d = woS().d; if (d.mask === day()) return log('今晚猜過了。'); const Q = woShuf(WO_MQ, 61);
  woRounds(3, '猜面具', (i) => [Q[i][0] + '\n是誰？', woShuf([[Q[i][1], 1], [Q[(i + 1) % 5][1], 0], [Q[(i + 3) % 5][1], 0]], 70 + i)], (n) => {
    d.mask = day(); passTime(20, {});
    if (n === 3) { addItem('wo_halfmask', 1); log('三個都猜中了。白三娘把一張半面推過來：「好眼力。」', 'good'); } else if (n === 2) { addItem('wo_moongao', 1); log('猜中兩個，白三娘掰了一塊月糕給你。', 'good'); } else log(`猜中 ${n} 個。白三娘笑得面具都歪了。`);
    UI.refresh();
  });
}
function woSing() {
  const d = woS().d; if (d.sing) return log('今年對過歌了。'); const Q = woShuf(WO_GE, 62);
  woRounds(3, '月下對歌', (i) => [`蘇問月唱：「${Q[i][0]}」`, woShuf([[Q[i][1], 1], [Q[i][2], 0]], 80 + i)], (n) => {
    d.sing = 1; passTime(30, {}); if (typeof wkrGain === 'function') wkrGain('fox');
    if (n < 3) log(`對上了 ${n} 句。圍著的人拍手笑成一團，明年再來。`, 'sys');
    else { woS().yb = S.t + WO_YEAR(); log('三句都接上了，一條路的狐民跟著哼起來。往後一年，你在青丘賣東西多得一成。', 'good'); }
    UI.refresh();
  });
}
const WO_RT = { fee: 5, max: 5, cap: 120 };
const woRentable = (it) => { const I = ITEMS[it.id]; return !it.st && !it.u && I.v > 0 && !/quest|drug|gold/.test(I.t) && !EQ_SLOTS.some(s => P.eq[s] === it.id); };
// 一件賣多少：物品的價 × 品級，照口才（10 平、每點 2%）與那一件的運氣上下一成五；太貴的東西夜市上沒人出得起
const woAsk = (it, i) => Math.max(1, Math.round(Math.min(WO_RT.cap, ITEMS[it.id].v * gradeMult(it)) * clamp(1 + (attrVal('kou') - 10) * .02, .7, 1.4) * (.85 + h2(day(), i, 63) * .3)));
function woRent(pick) {
  const d = woS().d; if (!flOn('wo_yue')) return UI.info('席子', '一張捲起來的空席子。'); if (d.rent === day()) return UI.info('席子', '今晚擺過了，席子讓給別人了。');
  pick = pick || []; if (!pick.length && P.gold < WO_RT.fee) return log('銀兩不夠。', 'bad');
  const left = (it) => it.n - pick.filter(q => q === it).length, L = P.inv.filter(it => woRentable(it) && left(it) > 0).slice(0, 7);
  UI.choice('擺一夜攤', `租席子 ${WO_RT.fee} 兩，從背包裡挑 ${WO_RT.max} 件來賣（擺兩個小時）。` + (pick.length ? `\n已經擺上：${pick.map(it => ITEMS[it.id].n).join('、')}` : ''),
    L.filter(() => pick.length < WO_RT.max).map(it => [`擺上${itemName(it)}（剩 ${left(it)}）`, () => woRent(pick.concat([it]))]).concat(pick.length ? [[`開始賣（${pick.length} 件）`, () => woSell(pick)]] : [], [['離開']]));
}
function woSell(pick) {
  actRing(120, '擺攤', () => {
    if (!passTime(120, { safe: 1 })) return; const d = woS().d, back = []; let sum = -WO_RT.fee; d.rent = day();
    pick.forEach((it, i) => { if (!P.inv.includes(it)) return; if (h2(day(), i, 64) > .55 + attrVal('kou') * .025) return back.push(ITEMS[it.id].n); sum += woAsk(it, i); removeItem(P.inv.indexOf(it), 1); });
    P.gold = Math.max(0, P.gold + sum); gainProf('yi', 4); log(`你在月市上擺了兩個小時，賣掉 ${pick.length - back.length} 件，扣掉席子錢${sum >= 0 ? '賺' : '虧'} ${Math.abs(sum)} 兩。${back.length ? `沒賣掉的收回來：${back.join('、')}。` : ''}`, sum >= 0 ? 'good' : 'sys'); UI.refresh();
  }, { anim: 'carry' });
}
Object.assign(ODEF[O.WO_MAT], { use(x, y, k) { if (OVAR[k] === 1) return UI.info('鋪地的攤子', '一張席子，擺著小魚乾、紅葉、幾串乾果。賣的人說看看不要錢。'); woRent(); }, hint(k) { return OVAR[k] === 1 ? woHint('看攤子') : woHint('租席子擺攤', flIs('wo_yue') ? `${WO_RT.fee} 兩` : '', !flIs('wo_yue')); } });

/* ---------- 厭火人：火把燒得久、替一戶送火上門 ---------- */
{ const T0 = nsaZhTorch; nsaZhTorch = function () { const z = nsaZh(), a = z.tu; T0.apply(this, arguments); if (xiIs('yanhuo') && z.tu !== a && z.tu > S.t) { z.tu += 30; log('火把在你手裡燒得特別穩（多燒 30 分鐘）。', 'sys'); } }; }
{ const E = ODEF[O.NSA_ZBRAZ], H0 = E.hint; E.hint = function (k) { const r = H0.apply(this, arguments); if (S && OVAR[k] === 1 && r.act === '點火' && !r.off) r.st = '別人點過，添上你的火'; return r; }; }
Object.assign(ODEF[O.WO_FIREPOT], {
  use(x, y, k) {
    const s = woS().d; if (OVAR[k] === 1) return UI.info('門口的小火盆', '大殿請回來的火，一小團，燒得很安穩。');
    if (!xiIs('yanhuo')) return UI.info('門口的小火盆', '一只空的小火盆，等這家的人請火回來。送火上門是厭火人自己的事。');
    if (s.send) return UI.info('門口的小火盆', '你今年送過火了，這一盆留給他們自己。'); if (!nsaTorchOn()) return log('手上沒有火。先去大殿接火把。', 'bad');
    const z = WO_DR && WO_DR.L.find(q => q.at[0] === x && q.at[1] === y); if (!z) return; s.send = z.w.b; passTime(4, {}); facRep('yanzhu', 2, '替人送火上門'); addItem('nsa_zhcake', 1);
    for (const e of S.ents) if (z.who.includes(e.def)) e.aff = Math.min(100, (e.aff || 0) + 5);
    log(`你把火撥進${DEF[z.who[0]].n}家門口的火盆。屋裡的人塞給你一塊祝火餅：「火有人送到家，這年好過。」`, 'good'); WO_SK = ''; UI.refresh();
  },
  hint(k) { return OVAR[k] === 1 ? woHint('看') : woHint('送火', xiIs('yanhuo') ? nsaTorchOn() ? '手上有火' : '要火把' : '厭火人才送'); }
});

/* ---------- 奇肱人：百工展參展 ---------- */
const WO_XR = [['機括世家的水鐘', 0], ['三代同堂的門軸', 1], ['會打噴嚏的風箱', 2]];
const woMade = (it) => ITEMS[it.id] && !it.st && !it.u && /weapon|armor|gear|fu|potion|tool/.test(ITEMS[it.id].t) && (gdMine(it) || (!ITEMS[it.id].slot && madeOf(it.id) > 0));
const woXScore = (it) => gIdx(gradeOf(it)) * 3 + ({ gear: 4, tool: 4, weapon: 3, armor: 3 }[ITEMS[it.id].t] || 1) + (it.af ? 1 : 0);
function woExpo() {
  const d = woS().d; if (d.expo) return log('今年參展過了。'); const L = P.inv.filter(woMade).sort((a, b) => woXScore(b) - woXScore(a)).slice(0, 7);
  if (!L.length) return UI.info('百工展', '司令看了看你的手：「要自己做的。買來的不算。」');
  UI.choice('擺上百工展', '拿一樣自己做的東西出來給大家看。看完會還你。', L.map(it => [itemName(it), () => {
    d.expo = 1; passTime(30, {}); const me = woXScore(it), R1 = WO_XR.map(([n, i]) => ({ n, s: 4 + wr('wo:expo', flYear(S.t), i) * 5 })).concat([{ n: '你', s: me, me: 1 }]).sort((a, b) => b.s - a.s), p = R1.findIndex(r => r.me) + 1, g = gIdx(gradeOf(it));
    const say1 = g >= 2 ? '「……這條縫呢？縫在哪？」匠人們湊上來找了半天，沒找到。' : g === 1 ? '「料好，手也穩。就是太老實，不會自己動。」' : '「能用。能用就是還不夠好。」說完三個人同時點頭。';
    P.gold += [0, 30, 15, 8, 0][p]; if (p === 1) { addItem('wo_medal', 1); woS().qg = S.t + WO_YEAR(); }
    log(`百工展：你的${ITEMS[it.id].n}第 ${p} 名${[0, 30, 15, 8, 0][p] ? `，得 ${[0, 30, 15, 8, 0][p]} 兩` : ''}。${say1}${p === 1 ? '司令給你一面百工銅牌，奇肱國的店這一年給你九折。' : ''}`, p < 4 ? 'good' : 'sys'); UI.refresh();
  }]).concat([['離開']]));
}

/* ---------- 夸父：坐進守夜的圈 ---------- */
function woSit() {
  const s = bsxLnS(CUR_MAP), hy = CUR_MAP === 'hanyuan';
  actRing(60, '守夜', () => {
    const tend = !hy && !s.out && s.fire < BSX_LN.max;
    if (tend) { const own = countItem('wood') > 0; if (own) takeItems('wood', 1); s.fire = Math.min(BSX_LN.max, s.fire + (own ? 2 : 1)); bsxLnSync(); log(own ? '輪到你了。你把自己帶的柴架上去，火舌竄起來。' : '輪到你了。旁邊的人遞來一根柴，你把它推進火裡。', 'good'); }
    if (!passTime(60, { safe: 1 })) return; const l = woS().ln && woS().ln.y === s.y ? woS().ln : (S.wo.ln = { y: s.y, n: 0 }); l.n++;
    if (!tend) log(hy ? '你跟著圈子裡的人把冰燈一盞一盞護了一遍，風沒吹滅半盞。' : '你坐在圈子裡，聽完了一段祖上的事。', 'good');
    if (l.n === 3) log('長夜裡你坐滿了三輪。守到天亮，這個冬天的禦寒會比別人多一層。', 'good'); UI.refresh();
  }, { anim: 'carry' });
}
{ const W0 = warmPts; warmPts = function () { const w = W0.apply(this, arguments), l = S && S.wo && S.wo.ln; return l && l.n >= 3 && xiIs('kuafu') && bsxLnBuff() && l.y === flYear(S.t) && MAPS[mapId()] && MAPS[mapId()].region === 'beishan' && outdoors() && exposure() === 'outdoor' ? w + 1 : w; }; }

/* ---------- 毛民：獻山貨、開山祭 ---------- */
const WO_WILD = new Set(Object.values(GN).filter(g => g.kind === 'herb').map(g => g.item));
const woWild = () => P.inv.filter(it => !it.st && WO_WILD.has(it.id)).sort((a, b) => ITEMS[a.id].v - ITEMS[b.id].v), woWildN = () => woWild().reduce((n, it) => n + it.n, 0);
function woTake(n) { while (n > 0) { const it = woWild()[0]; if (!it) return; const t = Math.min(n, it.n); n -= t; removeItem(P.inv.indexOf(it), t); } }
const WO_OF = 5;
Object.assign(ODEF[O.WO_OFFER], {
  use() {
    const d = woS().d, mao = xiIs('maomin'); if (d.offer) return UI.info('獻山貨的席子', '席子上又多了幾樣。你今年獻過了。');
    if (woWildN() < WO_OF) return UI.info('獻山貨的席子', `藥草、繭、果乾，一樣一樣擺得很整齊，底下墊著藤編的墊子。（獻山貨要 ${WO_OF} 份自己採的東西，你有 ${woWildN()} 份）`);
    UI.choice('獻山貨', mao ? '自己人的席子。山裡採來的擺上去，山神會記得這一年你去過。' : '守席子的毛民往旁邊挪了挪：「外頭的客人也可以擺。」', [[`獻 ${WO_OF} 份採來的東西`, () => {
      woTake(WO_OF); d.offer = 1; passTime(10, {}); if (mao) { woS().gb = S.t + WO_YEAR(); log('你把山貨擺在族人的旁邊。長輩抓了一把草屑撒在你肩上。（往後一年採集收成 +10%）', 'good'); }
      else { addItem('wo_braid', 1); log('守席子的毛民遞給你一隻草編小鹿：「帶回去，好運氣。」', 'good'); } UI.refresh();
    }], ['離開']]);
  },
  hint() { return woHint('獻山貨', S && S.wo && S.wo.d && S.wo.y === flYear(S.t) && S.wo.d.offer ? '今年獻過了' : `${WO_OF} 份`); }
});
const woKaiHere = () => { const F = woNow(); return !!F && !F.away && (F.id === 'wo_kai' || F.id === 'wo_kaif'); };
const woKd = () => { const d = woS().d; return d.kai || (d.kai = { got: 0, give: 0, rank: 0, share: 0 }); };
// 那一天山上長得多：這張圖平常藏著的藥草點全開，每採一回多一份；採到的記下來（只有今天採的才能倒上頭山）
{ const N0 = nodeShown; nodeShown = function (k) { return N0.apply(this, arguments) || (S && GN[NODE_AT[k].o].kind === 'herb' && !GN[NODE_AT[k].o].skill && woKaiHere()); }; }
{ const G0 = gatherYield; gatherYield = function (d) {
  const n = G0.apply(this, arguments); if (d.kind !== 'herb' || !woKaiHere()) return n;
  addItem(d.item, WO_KAI.more); woKd().got += (n || 1) + WO_KAI.more; log(`開山的日子，多採到 ${WO_KAI.more} 份。`, 'good'); return n;
}; }
const WO_KR = ['牛馳', '楊汀洲', '解阿麥', '夏侯梅溪', '盧大竹', '葛滿籮'];
const woKaiRows = () => WO_KR.map((n, i) => ({ n, s: 8 + Math.floor(wr('wo:kai', flYear(S.t), i) * 15) })).concat([{ n: '你', s: woKd().give, me: 1 }]).sort((a, b) => b.s - a.s || (a.me ? -1 : 1));
function woKaiSettle() {
  const d = woS().d; if (!d.kai || d.kai.rank || !d.kai.give) return; const p = woKaiRows().findIndex(r => r.me) + 1; d.kai.rank = p;
  if (p <= 3) { addItem('wo_knife', 1); log(`頭山堆好了，長者照數唱名：你交了 ${d.kai.give} 份，第 ${p} 名。桑阿公把今年的頭把刀放進你手裡。`, 'good'); } else log(`頭山堆好了，長者照數唱名：你交了 ${d.kai.give} 份，第 ${p} 名。`, 'sys');
  if (p === 1) loreAdd('c_wo_kai', '開山祭'); UI.refresh();
}
Object.assign(ODEF[O.WO_PILE], {
  use() {
    if (!woKaiHere()) return UI.info('空席子', '一張好大的草席，席縫裡還卡著葉子。'); const s = woKd(), m = woMin(), big = CUR_MAP === 'miaoqun', n = Math.min(s.got - s.give, woWildN());
    const T = big ? `頭山：全族今天第一趟採的東西都倒在這裡。${m < WO_KAI.rank ? '下午五點唱名。' : '今天已經唱過名了。'}\n你今天採了 ${s.got} 份，交了 ${s.give} 份。` : `小頭山。這邊不比多少，交了就繫草繩。\n你今天採了 ${s.got} 份，交了 ${s.give} 份。`;
    if (n <= 0 || (big && m >= WO_KAI.rank)) return UI.info('頭山', T);
    const give = (q) => { woTake(q); s.give += q; const first = !(S.wo.rp > S.t && s.rope); s.rope = 1; woS().gb = S.wo.rp = S.t + WO_YEAR(); passTime(4, {}); log(`你把 ${q} 份山貨倒上頭山。${first ? '長者拿草繩在你手腕上繫了一圈。（往後一年採集收成 +10%、瘴氣累積少一成五）' : ''}`, 'good'); if (first && xiIs('maomin')) wqKin(); UI.refresh(); };
    UI.choice('頭山', T, [[`全部倒上去（${n} 份）`, () => give(n)], ...(n > 3 ? [[`先倒 3 份`, () => give(3)]] : []), ['離開']]);
  },
  hint() { const on = S && woKaiHere(); return woHint('交山貨', on ? `採了 ${woKd().got}・交了 ${woKd().give}` : '', !on); }
});
Object.assign(ODEF[O.WO_ROCK], { use() { UI.info('進山的山石', '一塊齊腰高的石頭，纏著新搓的草繩。石前擺著去年最好的一把藥草、一塊繭、一捧果乾。'); }, hint() { return woHint('看山石'); } });

/* ---------- 跟人：輪盤 ---------- */
Object.assign(HB, { wo_mask: ['wo_halfmask', '猜面具'], wo_sing: ['ui_rumor', '對歌'], wo_expo: ['wo_medal', '參展'], wo_sit: ['wood', '守夜'], wo_share: ['wo_shancake', '領一份'], wo_rank: ['ui_rumor', '名次'] });
WK_TALK.push((e) => {
  const d = e.def, o = [], y = S.wo && S.wo.y === flYear(S.t) ? S.wo.d : {};
  if (d === 'wo_yf0') o.push({ act: 'wo_mask', label: '猜面具', extra: y.mask === day() ? '今晚猜過了' : '三個・猜中有彩頭', dis: y.mask === day() });
  if (d === 'wo_yf2') o.push({ act: 'wo_sing', label: '月下對歌', extra: y.sing ? '今年對過了' : '三句', dis: !!y.sing });
  if (d === 'hwx_fcoff' && xiIs('qigong')) o.push({ act: 'wo_expo', label: '擺上百工展', extra: y.expo ? '今年參展過了' : '一樣自己做的東西', dis: !!y.expo });
  if ((d === 'bsx_ln0' || d === 'bsx_ll1') && xiIs('kuafu') && (flOn('bsx_lnf') || flOn('bsx_lnl'))) o.push({ act: 'wo_sit', label: '坐進守夜的圈', extra: '1 小時・輪你添柴' });
  if (d === 'wo_ksh') { const k = y.kai || {}, sh = woMin() >= WO_KAI.share; o.push({ act: 'wo_share', label: '領一份山貨', extra: k.share ? '領過了' : sh ? '人人有份' : '17:30 起', dis: !!k.share || !sh }, { act: 'wo_rank', label: '看頭山的名次', extra: k.give ? `你交了 ${k.give} 份` : '' }); }
  return o;
});
Object.assign(WK_ON, {
  wo_mask() { headClose(); woMask(); }, wo_sing() { headClose(); woSing(); }, wo_expo() { headClose(); woExpo(); }, wo_sit() { headClose(); woSit(); },
  wo_share() { const s = woKd(); if (s.share || woMin() < WO_KAI.share) return; s.share = 1; const n = xiIs('maomin') ? 4 : 2; addItem('herb_zx', n); addItem('wo_shancake', 1); UI.refresh(); this.line = xiIs('maomin') ? '「自己人，多抓一把。家裡老人那份也帶上。」' : '「來了就有份，山不分你我。」'; log(`你分到 ${n} 份${ITEMS.herb_zx.n}、一塊山菜餅。`, 'good'); },
  wo_rank() { this.line = woMin() < WO_KAI.back ? '「人都還在山上，急什麼。」' : '「今年的頭山：\n' + woKaiRows().slice(0, 5).map((r, i) => `${i + 1}. ${r.n}　${r.s} 份`).join('\n') + '」'; }
});

/* ---------- 閒話：節前一天、當天、過後兩天，那一族的人在哪張圖都會提 ---------- */
const WO_SAY = {
  nsa_huj: ['明晚老家有人出嫁，紅燈備好了。', '今晚看到紅燈別追，那是我們的喜事。', '昨夜的喜酒，到現在尾巴還軟的。'], wo_yue: ['月市快到了，攤子的席子先曬一曬。', '今晚青丘整條路都是燈。', '月市散了，鞋底還沾著桂花。'],
  nsa_zhuhuo: ['明天祝火節，自家的火盆擦亮了沒？', '今晚的火要從大殿請，別的不算。', '請回來的火還燒著呢，你看。'], hwx_feiche: ['明天飛車會，我那台還差一顆釘。', '今天誰栽進海裡，我壓肱十三。', '飛車會看完了，沒有一台我滿意。'],
  bsx_lnf: ['明晚長夜，柴要多劈一捆。', '夏天追太陽，冬天守著等它回來。', '守完長夜，睡了整整一天。'], wo_kai: ['要開山了，草繩先搓起來。', '今天進山的人，回來都有草繩。', '今年的頭山堆得比人高。']
};
{ const X0 = xoSay; xoSay = function (race) {
  const L = X0.apply(this, arguments); if (!S) return L; const o = [];
  for (const [r, f] of WO_RF) if (r === race) { const X = FLX[f], n = flDoy(S.t) - flStart(X); if (n >= -1 && n < X.days + 2) o.push(WO_SAY[f][n < 0 ? 0 : n < X.days ? 1 : 2]); }
  return o.length ? L.concat(o) : L;
}; }

// 「在自己那族的地方過節」（link9x.js 的 YXX_RF：找同族的大人一起做一件事，半小時、解乏）也有新的兩個節
Object.assign(YXX_RF, {
  wo_yue: ['fox', '跟族人一起巡燈', 30, '你們一人扶竿、一人添油，沿著路把每盞月燈都看過一遍。走到頭回身看，整條路是亮的。', '在外頭的都回來了，燈才算點齊。'],
  wo_kai: ['maomin', '跟族人一起搓草繩', 30, '你們坐在山石邊，一人抓草、一人搓。搓好的繩子越堆越長，手背上的毛沾滿草屑。', '爺爺那輩就在搓，從來沒斷過。'],
  wo_kaif: ['maomin', '跟族人一起搓草繩', 30, '你們坐在桑樹底下搓草繩，搓著搓著哼起同一首歌，誰也沒先開口。', '這邊人少，手更不能停。'] });
Object.assign(SHL_LORE.CODEX, { c_wo_kai: { cat: '勢力', title: '開山祭', text: '東山的毛民冬天不進深山。開春頭一次進山以前，先在路口的山石前擺上去年最好的藥草、繭與果乾，跟山說一聲。那天採的東西不賣，全倒在大草席上，叫「頭山」，傍晚一戶一份，沒進山的老人也有。' } });
FL_HELP2.push(['月市', '青丘堂庭村，秋 14–15 日夜 19 時到下半夜 2 時。猜面具、對歌（三句全對，一年內在青丘賣東西多一成）、租席子擺一夜攤'],
  ['開山祭', '廢廟群與扶桑坡，春 6 日（大雨延一天）。08 時進山採集，17 時前交到頭山，前三名得頭把刀；17:30 起分山貨。毛民交了頭山，另有 5 天採集收成再 +10%'],
  ['乘黃祭', '鎮西北郊枯柳村，春 25–26 日。頭一天 13 時帶寵物或坐騎排到隊尾跟巡行（得彩繩），第二天 09 時起喚獸會，17 時放歸'],
  ['逐日祭', '寒淵冰部營地，夏 20–21 日。天亮前迎日，08 時起逐日跑（到西頭紅日旗下報名），下午插木杖許願；第二天 17 時大鍋宴'],
  ['歸羽節', '黑水渡碼頭，秋 5–6 日。頭一天 17:30 放羽，第二天 09 時起踏竿會；下雨改在屋簷下聽故事']);

/* ---------- 說明頁「種族」：每族一行祭典 ---------- */
const WO_HELP = [['human', '十二神祭（三鎮，每旬輪一位神）、開窯日（灰窯鎮，春 8）、白虎校閱（鎮西城，春 20）'], ['fox', '狐嫁女（青丘，夏 7 夜）、月市（青丘，秋 14–15 夜）'], ['kuafu', '逐日祭（寒淵與單狐，夏 20–21）、長夜火（單狐與寒淵，冬 15 夜）'], ['baimin', '乘黃祭（西北郊枯柳村，春 25–26）'],
  ['yanhuo', '祝火節（炎州，冬 15）'], ['yumin', '歸羽節（黑水渡，秋 5–6）'], ['qigong', '飛車會（奇肱國，夏 10）、機關鬥（奇肱國，每旬逢五）'], ['maomin', '開山祭（廢廟群與扶桑坡，春 6，大雨延一天）、輪值神祭（廢廟群，每旬逢五）、萬神大會（扶桑坡，秋 9–11）']];
{ const H0 = helpPages; helpPages = function () {
  const p = H0.apply(this, arguments), q = p.find(x => x[0] === '種族'); if (q) q[1] += kv(WO_HELP.map(([r, t]) => [RACES[r].n, '祭典：' + t + '。']), 1); return p;
}; }

/* ---------- 畫：人手上的東西、朝天的火 ---------- */
const WO_IT = {
  lamp(g) { R(g, CCT.dk[2], 2, 1, 6, 1); ddLantern(g, 5, 3, 7, 7, CCT.rd, 1); },
  petal(g) { ccL(g, (q) => { ddWeave(q, 1, 7, 9, 5, DDT.st); for (const [x, y] of [[3, 6], [6, 5], [8, 6]]) ddBall(q, x, y, 1.6, 1.5, DDT.pk); }); },
  bowl(g) { ccL(g, (q) => ddPot(q, 5, 7, [8, 8, 6, 4], DDT.br)); },
  basket(g) { ccL(g, (q) => { ddWeave(q, 1, 5, 9, 8, DDT.sk); for (const [x, y] of [[3, 4], [6, 3], [8, 4]]) ddBall(q, x, y, 2, 2, DDT.lf); }); },
  grass(g) { ccL(g, (q) => { for (let i = 0; i < 4; i++) { R(q, DDT.st[3], 2 + i * 2, 7 + (i & 1), 2, 2); R(q, DDT.lf[3], 3 + i * 2, 9 - (i & 1), 1, 1); } }); },
  wood(g) { ccL(g, (q) => { ccLog(q, 0, 6, 11, 3, CCT.wd); ccLog(q, 1, 9, 10, 3, CCT.wd); }); },
  gear(g) { ddGear(g, 5, 8, 3.2, 0, DDT.br); }
};
const woIt = (k, f) => cdSpr('wo:' + k + (f || 0), 12, 14, (g) => { if (k === 'fire') { WO_IT.bowl(g); ccFire(g, 5, 7, 6, 6, f); } else WO_IT[k](g); });
const woFlame = (f) => cdSpr('wo:spit' + f, 16, 30, (g) => ccFire(g, 8, 30, 10, 25, f));
{ const D0 = drawEnt; drawEnt = function (e, p, now) {
  D0.apply(this, arguments); const w = e._wo; if (!w || e.st !== 'n' || e.dead || !woNow()) return;
  const sx = Math.round(p[0] * 16 - camx), sy = Math.round(p[1] * 16 - camy);
  if (w.it) { const s = woIt(w.it, w.it === 'fire' ? (now / 140 | 0) % 4 : 0); vg.drawImage(s, w.it === 'basket' ? sx + (e.fx < 0 ? 7 : -3) : sx + (e.fx < 0 ? -5 : 9), sy + (w.it === 'basket' ? -2 : 0)); return; }
  // 吐火戲：輪流，一人一秒半，火往上；兩格內有人（包括你）就含著不吐
  if (w.spit !== undefined && (now / 1500 | 0) % 3 === w.spit && e.x === WO_ZSPIT[w.spit][0] && e.y === WO_ZSPIT[w.spit][1] && woClear(e)) vg.drawImage(woFlame((now / 110 | 0) % 4), sx, sy - 32);
}; }
// 過節守夜的人不冒睏字、也不喊餓
{ const M0 = yaMood; yaMood = function (e) { const k = M0.apply(this, arguments); return (k === 'zzz' || k === 'hungry') && e._wo && woNow() ? 'note' : k; }; }
const woClear = (e) => Math.max(Math.abs(P.x - e.x), Math.abs(P.y - e.y)) > 2 && !S.ents.some(o => o !== e && !o.dead && Math.max(Math.abs(o.x - e.x), Math.abs(o.y - e.y)) <= 2);

/* ---------- 畫：擺設 ---------- */
const WO_SC = [['#5a4a88', '#f0e4c8'], ['#d8a848', '#fdf4d8'], ['#7a4a78', '#e8d0e0'], ['#c88a3a', '#fbf0d0'], ['#4a8a78', '#e0f0e4'], ['#b84a3a', '#f4e0c0'], ['#3a5a7a', '#d8e4ec'], ['#a86a3a', '#f0dcb0'], ['#5a8a4a', '#eee6c0']];
const woMask1 = (q, x, y, c) => { R(q, c, x, y, 1, 2); R(q, c, x + 4, y, 1, 2); ddBox(q, x, y + 1, 5, 4, DDT.wt); R(q, OUT, x + 1, y + 3, 1, 1); R(q, OUT, x + 3, y + 3, 1, 1); R(q, '#e0503c', x + 2, y + 1, 1, 1); };
const WO_SG = [
  (q) => { for (const [x, c] of [[0, '#fbf4e2'], [5, '#e8a04a'], [10, '#fbf4e2']]) woMask1(q, x, 10, c); },
  (q) => { for (const x of [3, 8, 13]) { ddBall(q, x, 12.6, 2.4, 2.4, DDT.yl); R(q, '#fff6cc', x - 1, 11, 2, 2); } },
  (q) => { ddBox(q, 2, 12, 9, 3, DDT.wh); R(q, OUT, 5, 13, 3, 1); R(q, DDT.wh[1], 10, 10, 5, 2); ddFlower(q, 12, 12, '#d8583a'); },
  (q) => { ddWeave(q, 1, 12, 14, 4, DDT.st, 0); for (const x of [3, 8, 13]) ddBall(q, x, 11.4, 2.1, 1.8, DDT.wt); },
  (q) => { for (const [x, y] of [[3, 13], [8, 12], [12, 13]]) ddBall(q, x, y, 2.2, 2.2, DDT.jd); R(q, '#e8fff0', 7, 11, 1, 1); },
  (q) => { R(q, CCT.wd[3], 1, 9, 14, 1); for (const x of [2, 6, 10, 13]) { R(q, CCT.rd[3], x, 10, 1, 2); ddBall(q, x + .5, 13.4, 1.6, 1.7, DDT.br); } },
  (q) => { ddSack(q, 4, 16, 7, 5, DDT.st); ddPot(q, 11, 11, [3, 5, 6, 6, 4], DDT.bl); },
  (q) => { for (const x of [4, 11]) { ddPot(q, x + .5, 10, [4, 5, 6, 6, 6, 4], DDT.py); R(q, CCT.rd[3], x - 1, 9, 3, 2); } },
  (q) => { for (const x of [3, 7]) { ddBall(q, x, 14, 2.3, 1.8, DDT.wh); R(q, DDT.lf[2], x - 1, 13, 2, 1); } ddBall(q, 12, 13, 2, 1.6, DDT.st); R(q, DDT.st[1], 11, 14, 1, 2); R(q, DDT.st[1], 13, 14, 1, 2); R(q, DDT.st[3], 13, 10, 1, 2); }
];
function buildWoSprites() {
  const def = (id, w, h, v, f, fn, ms) => { fn.ms = ms || 260; defObj(id, w, h, v, f, fn); };
  def(O.WO_STALL, 16, 26, 9, 1, (g, v) => ddStall(g, WO_SC[v][0], WO_SC[v][1], DDT.wb, WO_SG[v]));
  // 席子：空的捲一角；擺了貨的
  def(O.WO_MAT, 22, 16, 2, 1, (g, v) => { ccSh(g, 1, 14, 20); ccL(g, (q) => ddWeave(q, 1, 4, 20, 10, DDT.st)); if (!v) { ccL(g, (q) => ddPot(q, 18, 3, [4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4], DDT.st)); return; } ccL(g, (q) => { ddBall(q, 5, 8, 2.4, 2, DDT.og); ddBall(q, 9, 9.5, 2.2, 1.8, DDT.lq); R(q, CCT.ws[3], 12, 7, 6, 2); R(q, CCT.ws[2], 12, 10, 6, 2); R(q, CCT.ws[1], 18, 7, 1, 2); }); });
  // 月燈：竹竿挑一盞圓燈
  def(O.WO_LAMP, 16, 30, 2, 4, (g, v, f) => {
    ccSh(g, 3, 27, 9); ccL(g, (q) => { ddLeg(q, 4, 2, 26, DDT.gn); R(q, DDT.gn[3], 4, 3, 8, 1); });
    ccL(g, (q) => { ddBall(q, 10.5, 11, 4.6, 4.8, v ? CCT.cl : DDT.yl); R(q, DDT.br[2], 9, 5, 3, 1); R(q, DDT.br[1], 9, 16, 3, 1); });
    if (!v) { R(g, f & 1 ? '#fff4c0' : '#ffeaa0', 9, 8, 3, 5); R(g, '#fffbe6', 10, 9, 1, 3); }
  });
  // 門口掛的：0 紅燈 1 懸著的小火盆 2 風車 3 獸皮燈 4 草編的穗
  def(O.WO_DOOR, 14, 26, 5, 4, (g, v, f) => {
    ccSh(g, 2, 23, 8); ccL(g, (q) => { ddLeg(q, 3, 3, 21, v === 4 ? DDT.lf : CCT.wd); R(q, CCT.wd[3], 3, 4, 7, 1); });
    if (v === 0) ddLantern(g, 9, 7, 8, 8, CCT.rd, f);
    if (v === 1) { ccL(g, (q) => { R(q, CCT.ir[3], 6, 5, 1, 7); R(q, CCT.ir[3], 11, 5, 1, 7); ddPot(q, 9, 12, [8, 8, 6], DDT.br); }); ccFire(g, 9, 12, 6, 7, f); }
    if (v === 2) { const T = [[0, -4], [4, 0], [0, 4], [-4, 0]]; ccL(g, (q) => { T.forEach(([x, y], i) => ddBall(q, 8 + x * (f & 1 ? .75 : 1) + (f & 1 ? y * .5 : 0), 9 + y * (f & 1 ? .75 : 1) - (f & 1 ? x * .5 : 0), 2.1, 2.1, [CCT.rd, DDT.yl, DDT.bl, DDT.gn][i])); ddBall(q, 8, 9, 1.4, 1.4, DDT.br); }); }
    if (v === 3) { ccL(g, (q) => { ddBox(q, 5, 6, 8, 10, DDT.sk); R(q, CCT.dk[2], 5, 6, 8, 1); R(q, CCT.dk[1], 5, 15, 8, 1); }); R(g, f & 1 ? '#ffd070' : '#f8b850', 7, 8, 4, 6); R(g, '#fff0b0', 8, 10, 2, 3); }
    if (v === 4) ccL(g, (q) => { for (let i = 0; i < 6; i++) { R(q, DDT.st[i & 1 ? 3 : 2], 7 + (i & 1), 5 + i * 2, 3, 2); } for (const x of [6, 8, 10]) R(q, DDT.lf[3], x + (f === 1 ? 1 : 0), 17, 1, 4); ddFlower(q, 7, 9, '#e86a7a'); });
  });
  def(O.WO_FIREPOT, 14, 18, 2, 4, (g, v, f) => { ccSh(g, 2, 15, 10); ccL(g, (q) => { for (const x of [3, 9]) ddLeg(q, x, 12, 4, DDT.br); ddPot(q, 7, 9, [11, 11, 9, 7], DDT.br); }); if (v) ccFire(g, 7, 9, 8, 9, f); else R(g, '#6a6266', 3, 9, 8, 1); }, 150);
  def(O.WO_GADG, 22, 22, 4, 4, (g, v, f) => {
    ccSh(g, 3, 19, 16);
    if (v === 0) { ccL(g, (q) => { ddBall(q, 10, 13, 6, 4, DDT.wh); ddBall(q, 15, 8, 3, 3, DDT.wh); R(q, DDT.og[3], 18, 8, 3, 2); R(q, DDT.wh[1], 6, 12, 5, 1); }); R(g, OUT, 16, 7, 1, 1); ddGear(g, 6, 18, 2.4, f, DDT.br); ddGear(g, 14, 18, 2.4, f, DDT.br); }
    if (v === 1) { ccL(g, (q) => ddLeg(q, 10, 8, 12, CCT.wd)); ddGear(g, 11, 7, 6, f, DDT.tl); ddGear(g, 11, 7, 3, 3 - f, DDT.br); }
    if (v === 2) { ccL(g, (q) => { ddPot(q, 10, 7, [5, 8, 10, 11, 11, 9, 7], DDT.cu); R(q, DDT.cu[3], 15, 9, 4, 2); R(q, DDT.cu[4], 18, 7, 2, 2); R(q, DDT.br[3], 9, 5, 2, 2); for (const x of [6, 9, 12]) R(q, DDT.br[1], x + ((f + x) & 1), 14, 1, 5); }); if (f & 1) { R(g, 'rgba(255,255,255,.8)', 19, 4, 2, 2); R(g, 'rgba(255,255,255,.5)', 20, 1, 1, 2); } }
    if (v === 3) { ccL(g, (q) => { ddBox(q, 4, 11, 13, 6, DDT.wb, 2); R(q, CCT.cl[4], 0, 9, 9, 2); R(q, CCT.cl[2], 0, 11, 9, 1); R(q, CCT.wd[2], 10, 5, 1, 6); }); ccL(g, (q) => { R(q, CCT.cl[3], 13, 17, 8, 2); R(q, CCT.cl[1], 13, 19, 8, 1); }); R(g, DDT.br[3], f & 1 ? 8 : 6, 4, f & 1 ? 5 : 9, 1); for (const x of [6, 14]) ddGear(g, x, 18, 2.2, 0, DDT.br); }
  }, 220);
  // 獻山貨的席子：藤墊上藥草、繭、果乾
  const goods = (q, n) => { for (const [i, [x, y, T, r]] of [[4, 9, DDT.lf, 2.6], [10, 9, DDT.wt, 2], [15, 9, DDT.og, 2], [7, 6, DDT.lq, 2], [13, 5.6, DDT.lf, 2.4], [17, 6, DDT.wt, 1.8]].entries()) if (i < n) ddBall(q, x, y, r, r * .85, T); };
  def(O.WO_OFFER, 22, 16, 2, 1, (g, v) => { ccSh(g, 1, 14, 20); ccL(g, (q) => ddWeave(q, 1, 7, 20, 7, DDT.sk)); ccL(g, (q) => goods(q, v ? 6 : 2)); });
  def(O.WO_HUT, 28, 26, 1, 1, (g) => { ccSh(g, 2, 23, 24); ccL(g, (q) => { for (const x of [4, 21]) ddLeg(q, x, 10, 14, CCT.wd); ddWeave(q, 7, 20, 14, 4, DDT.st); }); R(g, 'rgba(30,20,40,.32)', 6, 12, 15, 8); ccL(g, (q) => { for (const [x, y] of [[5, 9], [11, 6], [17, 6], [23, 9], [8, 10], [14, 9], [20, 10]]) ddBall(q, x, y, 4.6, 3.6, DDT.lf); for (const x of [9, 16]) R(q, DDT.st[3], x, 5, 1, 6); }); });
  // 頭山：空席子、一小堆、半人高、滿滿一座
  def(O.WO_PILE, 32, 28, 4, 1, (g, v) => {
    ccSh(g, 1, 26, 30); ccL(g, (q) => ddWeave(q, 1, 18, 30, 8, DDT.st, 2)); if (!v) return;
    const T = [DDT.lf, DDT.gn, DDT.og, DDT.lf, DDT.wt, DDT.lq, DDT.gn], h = [0, 2, 4, 6][v];
    ccL(g, (q) => { for (let r = 0; r < h; r++) { const w = (h - r) * 2 + 1; for (let i = 0; i < w; i++) ddBall(q, 16 + (i - (w - 1) / 2) * 2.1, 21 - r * 3, 2.7, 2.4, T[(i * 3 + r * 2) % 7]); } if (v === 3) { R(q, CCT.rd[3], 15, 1, 3, 2); R(q, CCT.wd[2], 15, 2, 1, 4); } });
  });
  // 山石：纏一道草繩，前面三樣供品（1＝前一天，還沒擺供）
  def(O.WO_ROCK, 26, 28, 2, 1, (g, v) => {
    ccSh(g, 2, 25, 22); ccL(g, (q) => { ddBall(q, 13, 13, 9.5, 11, CCT.st); ddBall(q, 7, 18, 5, 6, CCT.st); ddBall(q, 9, 7, 3.6, 2.4, CCT.gr); for (let x = 4; x < 22; x += 2) { R(q, DDT.st[x & 2 ? 3 : 2], x, 13 + (Math.abs(x - 13) < 5 ? 1 : 0), 2, 2); } for (const x of [9, 13, 17]) R(q, DDT.st[3], x, 16, 1, 3); });
    if (!v) ccL(g, (q) => { ddBall(q, 6, 24, 2.6, 1.8, DDT.lf); ddBall(q, 13, 24.4, 2.4, 1.7, DDT.wt); ddBall(q, 19, 24.2, 2.4, 1.7, DDT.og); });
  });
  def(O.WO_PETAL, 16, 16, 3, 1, (g, v) => { for (let i = 0; i < 7; i++) { const x = 1 + h2(i, v, 91) * 13 | 0, y = 3 + h2(i, v, 92) * 11 | 0; R(g, i % 3 ? '#f0a0b4' : '#fbd4dc', x, y, 2, 1); R(g, '#d87890', x, y + 1, 1, 1); } });
}
{ const BR0 = buildRoadSprites; buildRoadSprites = function () { BR0.apply(this, arguments); buildWoSprites(); }; }

/* ---------- 物品小圖 ---------- */
const WO_IC = {
  wo_xijie(g) { ccL(g, (q) => { ddBall(q, 5, 6, 3, 3, CCT.rd); ddBall(q, 11, 6, 3, 3, CCT.rd); ddBall(q, 8, 7, 2, 2, DDT.br); for (const x of [6, 9]) R(q, CCT.rd[3], x, 9, 2, 5); }); },
  wo_moonlamp(g) { ccL(g, (q) => { ddBall(q, 8, 8, 5.4, 5.4, DDT.yl); R(q, DDT.br[2], 6, 1, 4, 2); R(q, DDT.br[1], 6, 13, 4, 1); }); R(g, '#fffbe6', 6, 5, 3, 4); },
  wo_moongao(g) { ccL(g, (q) => { ddBall(q, 8, 9, 6, 4.6, DDT.wt); }); ddFlower(g, 7, 7, DDT.yl[3]); },
  wo_halfmask(g) { ccL(g, (q) => { ddBall(q, 8, 9, 6, 5, DDT.wt); R(q, DDT.wt[3], 2, 2, 3, 4); R(q, 'rgba(0,0,0,0)', 0, 0, 1, 1); }); R(g, '#e0503c', 3, 3, 1, 2); R(g, OUT, 4, 8, 3, 1); R(g, OUT, 10, 8, 3, 1); R(g, '#e0503c', 7, 5, 2, 2); R(g, '#e0503c', 3, 11, 3, 1); },
  wo_tailbell(g) { ccL(g, (q) => { R(q, CCT.rd[3], 7, 1, 2, 4); ddBall(q, 8, 9, 4.6, 4.6, DDT.br); }); R(g, OUT, 5, 11, 6, 1); R(g, OUT, 7, 12, 2, 1); },
  wo_shancake(g) { ccL(g, (q) => ddBall(q, 8, 9, 6.4, 4.8, DDT.wh)); for (const [x, y] of [[5, 7], [9, 6], [11, 9], [7, 11], [4, 10]]) R(g, DDT.lf[2], x, y, 2, 1); },
  wo_braid(g) { ccL(g, (q) => { ddWeave(q, 3, 7, 8, 5, DDT.st); ddWeave(q, 10, 3, 4, 5, DDT.st); for (const x of [4, 9]) R(q, DDT.st[1], x, 12, 1, 3); R(q, DDT.st[3], 10, 1, 1, 3); R(q, DDT.st[3], 13, 2, 1, 2); }); R(g, OUT, 12, 5, 1, 1); },
  wo_knife(g) { ccL(g, (q) => { for (let i = 0; i < 8; i++) { R(q, CCT.ws[3], 5 + i, 9 - i, 3, 2); R(q, CCT.ws[4], 5 + i, 9 - i, 1, 1); } R(q, CCT.wd[2], 1, 11, 5, 3); R(q, DDT.lf[3], 4, 10, 2, 2); }); },
  wo_medal(g) { ddGear(g, 8, 8, 5.6, 0, DDT.br); ccL(g, (q) => ddBall(q, 8, 8, 3, 3, DDT.cu)); R(g, '#fff0b0', 7, 6, 2, 1); }
};
for (const id in WO_IC) { ITEMS[id].ic = id; ICON_FIX[id] = dsxIcon(WO_IC[id]); }
