'use strict';
/* V2-RC 東山・官道東段與廢廟群（圖代號 miaoqun，大區 dongshan）。灰窯原東緣的灰礦坡稅卡往東走 12 個時辰，到這張圖的西緣。
 * 由西往東一條官道貫穿：東山驛（茶棚、馬廄、驛舍通鋪）→ 西南的竹山村（竹林裡四戶、竹器攤、祭餅）與東山祭品坊（做香的作坊、祭品田）
 * → 山坡上散著六座廟（每座供兩位神：十二神位對十二個月）與中間的祀社總壇 → 東南的護廟哨（青龍軍、餘峨廟前）→ 東緣山道口（封著，清路中）。
 * 招牌玩法「廟與香」：每座廟能打掃、上香、敲鐘；對的月份給對的廟上香有一天的小庇佑（dsBless 接在 affixSum），不對的月份漲祀社的好感；
 *   沒人管的廟（高氏、葛山、杜父）夜裡神像會下座（ds_idol，夜窩）；掃過又上過香的廟四天內夜裡是空的、可以過夜。
 *   祭品坊的香師教做線香（香草＋箭竹，在香案上做），做滿五次會做沉山香（庇佑兩天）。線香等特產西邊收得貴（SELL_MULTS）。
 * 小事：杜父廟龕後的新鑿痕（拜裂教的地窖，告訴祀社或青龍軍各有後續，或自己下地窖 ds_cellar）；青龍軍哨長包紮、巡廟換工錢。
 * 異獸：從從（白天成群）、朱獳（少見；看見後六個時辰附近的店不做買賣）、蜚只留一條枯草的痕跡與傳聞；夜裡盜廟賊。
 * 存檔 S.ds = { tp { 廟: { sw 掃的日, inc 上香的時刻, bell 敲鐘的日 } }, rep 祀社好感, bless { br, until, id }, learn 學過做香, made 做香次數,
 *   crack 0 沒發現／1 發現／'si' 告訴祀社／'qing' 告訴青龍軍, cellar 下過地窖, pat { d, seen } 巡廟, bind 包紮的日, fear 朱獳的驚慌到幾時, gift 社正給過神牌 }。
 * 測試鉤：window.DS_FORCE = { amb 繞小路伏擊那一擲 }。 */
const DS_ENTRY = [1, 40];
const DSC = { toll: 3, tollP: 0.2, detour: 2, amb: 0.35, sweep: 40, bless: 1440, bless2: 2880, care: 4, lodge: 4, learn: 10, pay: 10 };
function dsSt() { if (!S.ds) S.ds = {}; return Object.assign(S.ds, Object.assign({ tp: {}, rep: 0, bless: null, learn: 0, made: 0, crack: 0, cellar: 0, pat: null, bind: 0, fear: 0, gift: 0 }, S.ds)); }

/* ---------- 物品 ---------- */
Object.assign(ITEMS, {
  ds_herb: { n: '香草', t: 'material', v: 2, w: 0, ic: 'herb', desc: '東山坡上的細葉香草，揉碎了一股辛香。做線香的料。' },
  ds_bamboo: { n: '箭竹', t: 'material', v: 1, w: 1, ic: 'herb', desc: '細直的竹竿。做箭桿、做香芯都用它。' },
  ds_arrow: { n: '竹箭', t: 'goods', v: 3, w: 1, ic: 'sword', desc: '竹山村削的一捆竹箭，便宜耐用。' },
  ds_xiang: { n: '東山線香', t: 'goods', v: 6, w: 0, ic: 'flame', desc: '青身紅腳的線香。在東山的廟裡上香用；西邊的人也收。' },
  ds_xiang2: { n: '沉山香', t: 'goods', v: 16, w: 0, ic: 'flame', desc: '上品的線香，燒得久。上了香，神的庇佑多留一天。' },
  ds_tablet: { n: '神牌', t: 'goods', v: 14, w: 1, ic: 'crest', gift: 6, desc: '朱漆木牌，金字寫著一位神的名號。東山人家家門前掛一塊。' },
  ds_cake: { n: '祭餅', t: 'food', v: 3, w: 0, sat: 25, ic: 'berry', desc: '供過神的米餅，上頭壓一個紅印。拿下來分給人吃。' },
  ds_salve: { n: '青龍傷藥', t: 'potion', v: 9, w: 0, heal: 30, ic: 'potion', desc: '青龍軍自己配的傷藥，青瓷小瓶。' }
});
Object.assign(SHL_DATA.ITEM_CLASS, { ds_herb: 'herb', ds_salve: 'potion', ds_cake: 'crop' });
const DS_SPEC = ['ds_xiang', 'ds_xiang2', 'ds_herb', 'ds_arrow', 'ds_tablet', 'ds_salve'];
// 特產的價差（產地便宜、出了東山貴）由 farprice.js 照 MAPS.miaoqun.spec 統一算

/* ---------- 敵人 ---------- */
Object.assign(SHL_DATA.ENEMIES, {
  ds_idol: { name: '被棄的神像', g: '像', lv: 35, hp: 70, dmg: [7, 11], heavy: [16, 22], spd: 4, armor: 8, pat: ['guard', 'atk', 'charge', 'atk'], skin: [0, 0], meat: [0, 0] },
  ds_cong: { name: '從從', g: '從', lv: 20, hp: 28, dmg: [4, 7], spd: 13, armor: 1, beast: true, pat: ['atk', 'bleed', 'atk'], skin: [0, 0], meat: [1, 1] },
  ds_zhuru: { name: '朱獳', g: '獳', lv: 25, hp: 34, dmg: [5, 8], spd: 15, armor: 1, beast: true, pat: ['atk', 'atk', 'guard'], skin: [0, 0], meat: [0, 0] },
  ds_thief: { name: '盜廟賊', g: '盜', lv: 25, hp: 36, dmg: [6, 9], heavy: [14, 18], spd: 10, armor: 3, pat: ['atk', 'charge', 'guard', 'atk'], silver: [4, 9], drop: ['ds_tablet', 1] }
});
Object.assign(THREAT, { ds_thief: ['看什麼？這尊像早沒人要了。', '多管閒事，連你一起埋在廟裡。'], ds_idol: ['（石頭磨著石頭，咯吱一聲）', '……'] });

/* ---------- 十二神位與月份 ---------- */
// 一年四季、一季三十天：一個月十天。春寅卯辰、夏巳午未、秋申酉戌、冬亥子丑（舊版 data.js 十二神祭的排法）
const DS_BR = ['yin', 'mao', 'chen', 'si', 'wu', 'wei', 'shen', 'you', 'xu', 'hai', 'zi', 'chou'];
const DS_GOD = {
  yin: ['寅', '虎', 'a_li', 1, '膂力 +1'], mao: ['卯', '兔', 'spd', 6, '腳程 +6%'], chen: ['辰', '龍', 'hp', 10, '生命上限 +10'],
  si: ['巳', '蛇', 'bleedres', 20, '流血抗性 +20'], wu: ['午', '馬', 'cap', 8, '負重 +8'], wei: ['未', '羊', 'fatred', 10, '疲累累積 −10%'],
  shen: ['申', '猴', 'acc', 3, '命中 +3%'], you: ['酉', '雞', 'gather', 15, '採集多得 15%'], xu: ['戌', '狗', 'armor', 2, '護甲 +2'],
  hai: ['亥', '豬', 'a_ti', 1, '體魄 +1'], zi: ['子', '鼠', 'a_ling', 1, '靈覺 +1'], chou: ['丑', '牛', 'a_xin', 1, '心志 +1']
};
const dsMonth = (t) => { t = t === undefined ? S.t : t; return DS_BR[SHL_TIME.seasonOf(t) * 3 + Math.min(2, Math.floor((SHL_TIME.dayOfSeason(t) - 1) / 10))]; };
const dsGodName = (br) => DS_GOD[br][0] + '位' + DS_GOD[br][1] + '神';
// 廟：x0, y0 外框左上（10×8），gods 供的兩位，tend 祀社的人照管著
const DS_TEMPLES = [
  { id: 'kongsang', n: '空桑古廟', x0: 32, y0: 22, gods: ['yin', 'mao'], tend: 1, desc: '半倒的大殿，神像被擦得發亮。' },
  { id: 'caoxi', n: '曹夕廟', x0: 52, y0: 8, gods: ['chen', 'si'], tend: 1, desc: '牆頭長滿了草，院子卻掃得乾乾淨淨。' },
  { id: 'gaoshi', n: '高氏廟', x0: 76, y0: 10, gods: ['wu', 'wei'], desc: '供桌上積著厚灰，好久沒人來了。' },
  { id: 'geshan', n: '葛山廟', x0: 92, y0: 24, gods: ['shen', 'you'], desc: '鐘樓倒了，鐘歪在地上，草從鐘口長出來。' },
  { id: 'gengshan', n: '耿山廟', x0: 58, y0: 50, gods: ['xu', 'hai'], tend: 1, desc: '殿前新栽了一圈小柏樹。' },
  { id: 'dufu', n: '杜父廟', x0: 78, y0: 58, gods: ['zi', 'chou'], desc: '龕後的牆上有一片新鑿的白痕。' }
];
const DS_ZT = { id: 'zongtan', n: '祀社總壇', x0: 46, y0: 22, x1: 67, y1: 36, tend: 1 };
const DS_TP = {}; for (const T of DS_TEMPLES) { T.x1 = T.x0 + 9; T.y1 = T.y0 + 7; DS_TP[T.id] = T; } DS_TP.zongtan = DS_ZT;
const dsTempleAt = (x, y) => { for (const id in DS_TP) { const T = DS_TP[id]; if (x >= T.x0 && x <= T.x1 && y >= T.y0 && y <= T.y1) return T; } return null; };
const dsTp = (id) => dsSt().tp[id] || (dsSt().tp[id] = { sw: -99, inc: -1e9, bell: -1 });
// 照管著：祀社管的那幾座永遠是；別的掃過、又上過香，四天內算
function dsCared(id) { const T = DS_TP[id]; if (T.tend) return true; const p = dsTp(id); return p.sw >= day() - DSC.care + 1 && p.inc >= S.t - DSC.care * 1440; }
const dsLit = (id) => DS_TP[id].tend || dsTp(id).inc > S.t - 1440;
// 庇佑：接在 affixSum（膂力、腳程、命中…都從這裡加）
function dsBless(k) { const b = S && S.ds && S.ds.bless; return b && b.until > S.t && DS_GOD[b.br][2] === k ? DS_GOD[b.br][3] : 0; }
{ const AS0 = affixSum; affixSum = function (k) { return AS0(k) + dsBless(k); }; }
{ const CT0 = campTags; campTags = function () { const b = S && S.ds && S.ds.bless; return CT0() + (b && b.until > S.t ? `<span class="tag" style="color:#ffb46a"${tipAt('dsbless')}>${DS_GOD[b.br][0]}神庇佑</span>` : ''); }; }
TIPS.dsbless = () => { const b = S.ds.bless; return { t: `${dsGodName(b.br)}的庇佑`, what: `在${DS_TP[b.id].n}對的月份上了香。`, now: DS_GOD[b.br][4] + '。', left: `還有 ${tDur(b.until - S.t)}。`, fix: '時間到自己散；下個月要換一座廟上香。' }; };

/* ---------- 地點、天候、窩、採集 ---------- */
const DS_AREAS = [
  ['東山驛', 11, 36, 11, 7, { wood: '少' }],
  ['竹山村', 17, 62, 15, 12, { wood: '多' }],
  ['東山祭品坊', 43, 62, 10, 10],
  ['祀社總壇', 57, 29, 12, 9, { nocamp: '院裡有人掃地，總壇不讓人紮營。' }],
  ['護廟哨', 100, 60, 10, 9, { nocamp: '哨上的兵不讓人在這裡露宿。' }],
  ['廢廟群', 64, 36, 60, 44]
];
Object.assign(AREA_ID, { 東山驛: 'ds_yi', 竹山村: 'ds_cun', 東山祭品坊: 'ds_fang', 祀社總壇: 'ds_zong', 護廟哨: 'ds_shao', 廢廟群: 'miaoqun' });
Object.assign(SHL_DATA.WILDS, {
  miaoqun: { risk: '中', wood: '中', scene: '青山一座接一座，雲霧貼著山腰，荒廟散在坡上。', points: [{ id: 'h1', kind: 'herb', item: 'ds_herb', max: 3, label: '香草' }, { id: 't1', kind: 'track', enemy: 'ds_cong', max: 3, label: '從從的爪印' }] },
  ds_yi: { risk: '低', wood: '少', points: [] }, ds_cun: { risk: '低', wood: '多', points: [] }, ds_fang: { risk: '低', wood: '中', points: [] },
  ds_zong: { risk: '低', wood: '少', points: [] }, ds_shao: { risk: '低', wood: '少', points: [] }
});
// 多雨多霧：晴、陰的時辰兩成多轉雨、兩成轉霧（兩個時辰一換）
{ const W0 = SHL_TIME.weatherHere; SHL_TIME.weatherHere = function (t, loc) {
  const w = W0(t, loc), l = loc || (S && MAPS[mapId()] && MAPS[mapId()].wx);
  if (l !== 'miaoqun' || !['clear', 'overcast'].includes(w)) return w;
  const r = h2(Math.floor(t / 120), 7, 2690); return r < .22 ? (SHL_TIME.seasonOf(t) === 3 ? 'snow' : 'rain') : r < .42 ? 'fog' : w;
}; }
const dsIdolLair = (T) => { const l = { x: T.x0 + 4, y: T.y0 + 5, m: 'ds_idol', label: '神像', rad: 3, night: 1, fix: 1, temple: T.id }; Object.defineProperty(l, 'max', { get: () => (S && dsCared(T.id) ? 0 : 1), enumerable: true }); return l; };
const DS_LAIRS = [
  { x: 36, y: 10, m: 'ds_cong', max: 3, label: '從從的爪印', rad: 5, tr: [38, 12] },
  { x: 86, y: 46, m: 'ds_cong', max: 2, label: '從從的爪印', rad: 5, tr: [88, 45] },
  { x: 96, y: 14, m: 'ds_thief', max: 1, label: '亂腳印', rad: 4, tr: [93, 16] },
  { x: 74, y: 66, m: 'ds_thief', max: 2, label: '亂腳印', rad: 4, night: 1 }
].concat(DS_TEMPLES.filter(T => !T.tend).map(dsIdolLair));
// 朱獳：少見，十天裡大概四天在東北的林子邊
{ const l = { x: 102, y: 10, m: 'ds_zhuru', label: '狐跡', rad: 6, tr: [100, 12], fix: 1 }; Object.defineProperty(l, 'max', { get: () => (S && h2(day(), 3, 2691) < .4 ? 1 : 0), enumerable: true }); DS_LAIRS.push(l); }
Object.assign(GN, { [O.GN_DSHERB]: { item: 'ds_herb', kind: 'herb', many: 1 }, [O.GN_DSBAMBOO]: { item: 'ds_bamboo', kind: 'herb', many: 1 } });
const DS_LAYOUT = { 東山驛: [], 竹山村: [[O.GN_DSBAMBOO, 4]], 東山祭品坊: [[O.GN_DSHERB, 6]], 祀社總壇: [], 護廟哨: [], 廢廟群: [[O.GN_DSHERB, 4], [O.GN_ZX, 2], [O.GN_DSBAMBOO, 1]] };

/* ---------- 位置 ---------- */
const DS_ROAD_Y = 40, DS_EXIT = { to: 'wild', x: 0, y: DS_ROAD_Y, hours: 12 };
const DS_HOUSES = { A: [5, 54], B: [15, 54], C: [5, 64], D: [15, 64] };   // 竹山村四戶，7×5，門在南牆中間
const dsIn = (h, dx, dy) => [DS_HOUSES[h][0] + dx, DS_HOUSES[h][1] + dy];
const DS_INN = [3, 29, 11, 34], DS_FANG = [35, 50, 46, 57];   // 驛舍、祭品坊的外框
const dsDufuWall = () => [DS_TP.dufu.x0 + 6, DS_TP.dufu.y0], dsHatchAt = () => [DS_TP.dufu.x0 + 7, DS_TP.dufu.y0 + 1];

/* ---------- 人 ---------- */
const DS_NPCS = (function () {
  const nm = NPC_GEN.nameOf, fl = NPC_GEN.folkLines;
  const folk = (id, role, job, sex, temper, o) => Object.assign({ id, n: nm(id, job, sex, o.look.kid), role, job: o.look.kid ? 'kid' : job, temper, map: 'miaoqun' }, o, { lines: o.lines || fl(o.look.kid ? null : job, temper) });   // 第 36 批：每個人的話都自己寫了，不再接通用的行當話
  const SI = (cloth, hair, skin, o) => Object.assign({ head: 'bun', hair, skin, body: 'robe', cloth, trim: '#e8e4da', pants: '#6a6660' }, o);   // 祀社：素白、灰袍、挽髻
  const QL = (skin, o) => Object.assign({ head: 'helmet', hair: '#222', body: 'armor', cloth: '#2e7a78', skin }, o);   // 青龍軍：青甲
  const P = (lvl, per, o) => Object.assign({ lvl, per }, o);
  const TP = (id, dx, dy) => [DS_TP[id].x0 + dx, DS_TP[id].y0 + dy];
  return [
    // 東山驛
    folk('ds_tea', '東山驛的茶棚老闆娘', 'trader', 'f', 'frank', P(3, 4, { look: { head: 'bun', hair: '#2a2420', skin: 1, body: 'apron', cloth: '#5a7a6a' }, tea: 1, lodge: DSC.lodge,
      pos: [10, 38], bed: [5, 30], sleep: [21, 5], sched: [[5, 10, 38, 1], [20, 7, 32, 1]],
      lines: ['驛舍是通鋪，四兩一晚。東邊山上的廟，天黑了別進。', '這條路斷了兩年，今年開春才修通。', '背神像趕路的？不稀奇，上個月就過了三個。',
        '往來簿上記著，這旬過了十一個人，你第十二。', '鎮東城的姜馬幫也開店，他那兒的被子潮。', '牛馳那個人，跟馬說的話比跟我說的多。',
        '灶上燉著竹溪小魚，要吃自己盛，碗自己洗。', '驛上的灶借人用，柴錢照算，鍋刷乾淨。'],
      warm: ['靠窗那張鋪我替你留著，別人問，我說有人了。', '你上回走後，有個賣鹽的打聽你，我說沒見過。', '往來簿上你那一行，我畫了個圈。熟客才有。'] })),
    folk('ds_groom', '驛站的馬夫', 'hunter', 'm', 'quiet', P(4, 4, { look: { head: 'hat', hair: '#3a3028', skin: 2, body: 'tunic', cloth: '#6a5a44', hat: '#8a9a5a', pants: '#3e3a2e' },
      pos: [17, 38], bed: [9, 30], sleep: [21, 5], sched: [[5, 17, 38, 2], [12, 11, 39, 1], [13, 17, 38, 2], [20, 9, 32, 1]],
      lines: ['馬怕霧。山腰的雲一壓下來，牠們就不肯走。', '前些天有人說在東北看見一頭白頭的牛，走過的草全枯了。', '（對著馬）別嚼了，那是繡月的竹簾。',
        '繡月話多，我話少，加起來剛好。', '（拍拍馬脖子）你也不想走霧路，我知道。'],
      warm: ['（對著馬）這個人可以。你讓他摸。', '霧散了。往東的路，馬走得動。'] })),
    // 竹山村
    folk('ds_bamboo', '竹器攤的匠人', 'trader', 'm', 'stingy', P(3, 4, { look: { head: 'douli', hair: '#3a3028', skin: 2, body: 'vest', cloth: '#7a8a5a', pants: '#4a4434' }, shop: 'ds_bam',
      pos: [24, 57], bed: dsIn('B', 1, 1), sleep: [21, 5], sched: [[5, ...dsIn('B', 3, 2), 1], [7, 24, 57, 0], [18, ...dsIn('B', 3, 2), 1]],
      lines: ['竹箭三兩一捆，全東山最便宜。', '箭竹在村外林子邊，自己砍也行。', '鎮東軍需賣四兩，我三兩。你算算省多少。',
        '楊汀洲送來的竹子三根歪一根，我還照價收。', '箭桿要直，削一捆費我半夜燈油。', '春筍一斤兩兩，到了灰窯賣四兩。', '我這攤子從不賒帳，神來了也不賒。'],
      warm: ['這捆是挑過的，一根不歪，算你三兩。別說出去。', '你要的話，我月底多削一捆給你留著。', '楊汀洲那邊你替我說說，下回竹子砍直一點。'] })),
    folk('ds_cutter', '砍竹的', 'herb', 'm', 'hot', P(4, 3, { look: { head: 'band', hair: '#2a2420', skin: 3, body: 'vest', cloth: '#5a6a3a', pants: '#3e3a2e' },
      pos: dsIn('A', 3, 2), bed: dsIn('A', 1, 1), sleep: [21, 5], sched: [[5, ...dsIn('A', 3, 2), 1], [7, 4, 62, 1], [12, 13, 60, 1], [13, 27, 62, 1], [18, ...dsIn('A', 3, 2), 1]],
      lines: ['村子靠竹子活。竹子開花那年，全村餓了一冬。', '林子深處有從從，六條腿，叫起來像喊自己名字。', '竹子我一刀一根，砍歪了也是竹子！',
        '潘駝鈴那摳門鬼，一根竹子給我半文。', '別踩筍！踩斷一根，就少一根竹。', '從從肉燜筍，什麼都比不上，可惜不常有。'],
      warm: ['林子東頭那叢最直，你要箭竹去那兒砍。', '筍要挖帶泥的，剝了殼放半天就老。', '你這人實在，跟砍竹子一樣，不拐彎。'] })),
    folk('ds_cakewife', '做祭餅的村婦', 'trader', 'f', 'mild', P(2, 4, { look: { head: 'bun', hair: '#3a3028', skin: 1, body: 'dress', cloth: '#8a7a5a' }, shop: 'ds_cakes',
      pos: [12, 61], bed: dsIn('C', 1, 1), sleep: [21, 5], sched: [[5, ...dsIn('C', 3, 2), 1], [7, 12, 61, 1], [18, ...dsIn('C', 3, 2), 1]],
      lines: ['祭餅三兩一個，供過神的，吃了保平安。', '家家門前掛神牌，認得自己是誰管的。', '供一夜的三兩，供三夜的三兩半，神多看了幾眼。',
        '萱嬸子一個月來買十個，供完分給掃廟的。', '香蕈雨後長在廟牆根，摻進餅裡又香一層。'],
      warm: ['這個餅壓的是寅位的印，給你，不收錢。', '你常來，供得最久的那個我留給你。'] })),
    folk('ds_kid', '孩子', 'herb', 'f', 'muddle', P(1, 1, { look: { head: 'twin', hair: '#2a2420', skin: 1, body: 'kid', cloth: '#6a8a5a', kid: 1 }, lively: 1,
      pos: [14, 60], bed: dsIn('D', 1, 1), sleep: [20, 7], sched: [[7, 14, 60, 3], [12, 22, 62, 2], [15, 10, 60, 3], [18, ...dsIn('D', 3, 2), 1]],
      lines: ['廟裡的神像晚上會走路，我娘說的。', '我數過，山上的廟有六座，加上總壇是七座。', '楊叔叔給我削了一隻竹蜻蜓！', '竹林裡的從從在叫，牠在喊自己的名字。'] })),
    // 東山祭品坊
    folk('ds_master', '祭品坊的香師', 'herb', 'm', 'mild', P(5, 5, { look: { head: 'topknot', hair: '#8a847a', skin: 2, body: 'apron', cloth: '#6a5a4a' }, shop: 'ds_xiang',
      pos: [41, 55], bed: [45, 51], sleep: [21, 5], sched: [[5, 41, 55, 1], [11, 43, 64, 2], [13, 41, 55, 1]],
      lines: ['香草兩份、箭竹一根，搓得勻才燒得直。', '這香到了灰窯，一束能多換一半的錢。', '香粉要三錢二分，多一分嗆，少一分斷。',
        '梅溪那孩子手重，一根香搓得像擀麵棍。', '這方子我師父傳我，他師父傳他。不改。', '對的月份點對的香。寅月摻柏，卯月摻蘭。', '架上的香要晾足七天才賣。'],
      warm: ['你搓一根給我看看。……嗯，比梅溪勻。', '改方子的事，梅溪又找你說了吧？我知道。', '不改方子，是我年輕時改過，三座廟的香一起燒斷。'] })),
    folk('ds_appr', '祭品坊的學徒', 'herb', 'f', 'timid', P(2, 3, { look: { head: 'kerchief', hair: '#2a2420', skin: 1, body: 'tunic', cloth: '#7a8a6a', pants: '#4a4434' },
      pos: [40, 63], bed: [36, 51], sleep: [21, 5], sched: [[5, 37, 53, 1], [7, 40, 63, 3], [12, 44, 55, 1], [13, 46, 66, 3], [18, 37, 53, 1]],
      lines: ['田裡的香草一天採不完，山坡上也有野的。', '師父說，香燒得歪，是心不正。', '師父說三錢二分……可、可是三錢也點得著。',
        '我想過加一點外地的香料，就一點點……', '後頭的田是我在澆，師父不知道我澆幾回。', '你、你從西邊來？西邊的香是什麼味的？'],
      warm: ['這是我偷偷搓的，加了別的料。你聞聞，別告訴師父。', '師父其實也試過，我看見他半夜在案上搓。', '你上回帶的料，我還收著一點，捨不得用。'] })),
    // 祀社總壇
    folk('ds_head', '十二祀社的社正', 'drifter', 'm', 'mild', P(6, 6, { look: SI('#d8d4c8', '#c8c4b8', 2, { head: 'beard' }),
      pos: [57, 30], bed: [48, 24], sleep: [21, 5], sched: [[5, 57, 30, 1], [12, 52, 33, 1], [14, 57, 30, 1], [20, 49, 26, 1]],
      lines: ['十二位神，一月一位。對的月份上香，神才聽得見。', '高氏、葛山、杜父三座，人手不夠，顧不上了。', '這個月輪到哪位，總壇門口的燈籠寫著。',
        '青龍軍不讓開廟門，說是防賊。防得也對，就是冷了神。', '萱嬸子是我堂嬸。她數落神像，祀社不好管。',
        '供品三樣：餅、香、時令的果子。少一樣，神不說，人會說。', '祀社的帳一年比一年薄，神還是十二位。'],
      warm: ['那三座廟，你若路過，替祀社看一眼就好。', '說句不該說的，魏都尉的話也有道理。只是我不能說。', '你上的香，我都記在祀社的簿子上了。'] })),
    folk('ds_sweeper', '掃廟的廟祝', 'drifter', 'm', 'quiet', P(4, 4, { look: SI('#a8a49a', '#3a3028', 1),
      pos: [56, 34], bed: [48, 28], sleep: [21, 5], sched: [[5, 56, 34, 2], [7, ...TP('kongsang', 5, 6), 1], [9, ...TP('caoxi', 5, 6), 1], [11, ...TP('gengshan', 5, 6), 1], [13, 56, 34, 2], [15, ...TP('kongsang', 5, 6), 1], [17, ...TP('gengshan', 5, 6), 1], [19, 56, 34, 1]],
      lines: ['一天掃三座廟。掃得動的就掃，掃不動的就看著它倒。', '沒人管的廟，晚上神像會下座。別在那裡睡。', '空桑掃完了。落葉四簍。',
        '曹夕的瓦又掉兩片。撿了。', '社正說了半天。我掃完一座。', '萱嬸子給的餅。吃了。好吃。'],
      warm: ['耿山廟東牆，第三塊磚鬆了。別踩。', '你掃的那座，我看過。乾淨。', '葛山廟門口那兩個，我打不過。'] })),
    folk('ds_oldwife', '上香的老婦', 'herb', 'f', 'muddle', P(2, 3, { look: SI('#e8e4da', '#d8d4c8', 1),
      pos: [58, 31], bed: [50, 34], sleep: [20, 6], sched: [[6, 58, 31, 1], [10, ...TP('gengshan', 4, 6), 1], [14, 58, 31, 1], [19, 50, 34, 1]],
      lines: ['我兒子是寅月生的，寅月我就去空桑古廟。', '神掉下來的那年，廟裡的鐘一起不響了。', '卯位那位兔神，懶，跟我小叔一個樣。',
        '辰位龍神脾氣大，雨下多下少都看他高興。', '我家戈兒在鎮東城種田，種的是青龍軍的田。', '祭餅我買了幾個？三個？還是五個……',
        '申位猴神手腳不乾淨，供果老是少一個。'],
      warm: ['孩子，吃過沒有？這餅拿去，供過的。', '你跟我戈兒差不多大，他也這樣不愛說話。', '我跟寅位虎神說過你了，他記性好。'] })),
    // 護廟哨（青龍軍）
    folk('ds_sgt', '護廟哨的哨長', 'soldier', 'm', 'frank', P(9, 6, { look: QL(1, { head: 'helmet' }), shop: 'ds_qing',
      pos: [100, 62], bed: [104, 64], sleep: [22, 5], sched: [[5, 100, 62, 1]], brave: 1,
      lines: ['受了傷就過來，哨上替你包紮。', '夜裡別進沒人掃的廟。神像下了座，不認人。', '上頭有令，廟門天黑就關。社正不高興，我也沒法子。',
        '魏都尉一個月來點一次卯，點完就走。', '弟兄們巡一趟廟，腳底磨掉一層皮。'],
      warm: ['你幫過哨上，哨上記著。包紮不收錢。', '說實話，那三座廟我也想開。上頭不准。'] })),
    folk('ds_guard', '護廟哨的哨兵', 'soldier', 'm', 'alert', P(8, 5, { look: QL(2), bed: [96, 64], sleep: [22, 5], brave: 1,
      pos: [97, 60], sched: [[5, 97, 60, 1], [8, ...TP('dufu', 5, 9), 1], [10, 70, 41, 1], [12, ...TP('gaoshi', 5, 9), 1], [14, 97, 60, 1], [16, ...TP('geshan', 5, 9), 1], [18, 97, 60, 1]],
      lines: ['一天巡兩趟廟。哨長說了，廟前不許喧嘩。', '盜廟的專挑沒人管的廟，刮神像上的金漆。', '你從哪條路來的？我記一下。', '杜父廟龕後那片白痕，誰鑿的？你看見沒？'],
      warm: ['你走的路我不記了。熟人。', '高氏廟後頭有條小路，賊從那兒來。'] })),
    folk('ds_gatekeep', '山道口的哨兵', 'soldier', 'm', 'quiet', P(8, 5, { look: QL(0), pos: [107, 41], sched: [[0, 107, 41, 0]], brave: 1, east: 1,
      lines: ['前面在清路，過幾天再來。', '往東是鎮東城。塌方壓斷了路，弟兄們正在搬石頭。'] }))
  ];
})();
for (const d of DS_NPCS) { DEF[d.id] = d; AFF_GIFT[d.id] = GIFT_JOB[d.job] || GIFT_JOB.drifter; }
// 長相：東山的布色；祀社素白灰袍、青龍軍青甲（look_who.js）
LW_REG.miaoqun = { c: ['#5a7a6a', '#6a8a5a', '#8a8a6a', '#4a6a5a', '#c8c4b0'], p: ['#3e4a3a', '#4a4434'], y: ['#7a9a6a', '#c8c4b0', '#5a6a4a'], h: ['douli'], b: [] };
LW_FAC.unshift([/祀社|廟祝|上香/, { c: ['#d8d4c8', '#a8a49a', '#e8e4da'], y: ['#a8a49a'], t: '#e8e4da' }], [/青龍|護廟哨|山道口/, { c: ['#2e7a78', '#2a6a6a'], y: ['#2e7a78'], t: '#1e5a58' }]);
// 驛舍借宿
{ const L0 = fzLodge; fzLodge = function (e) {
  if (e.def !== 'ds_tea') return L0(e);
  const no = lawRefuse(e); if (no) { log(no, 'npc'); return false; }
  const c = lodgeCost(DEF[e.def].lodge); if (P.gold < c) { log('銀兩不足。', 'bad'); return false; }
  P.gold -= c; log(`你付了 ${c} 兩。驛舍的通鋪上鋪著乾草，窗外的雨聲沒停過。`, 'sys'); sleepUntilMorning({ bunk: 1 }); return true;
}; }

/* ---------- 店 ---------- */
Object.assign(SHOPS, {
  ds_bam: { n: '竹器攤', buys: ['crop'], stock: [['ds_arrow', 6, 3], ['ds_bamboo', 8, 1], ['wood', 6, 1]].filter(r => ITEMS[r[0]]) },
  ds_cakes: { n: '祭餅攤', buys: ['crop'], stock: [['ds_cake', 8, 3], ['ds_tablet', 2, 14]] },
  ds_xiang: { n: '東山祭品坊', buys: ['herb'], stock: [['ds_xiang', 6, 6], ['ds_herb', 6, 2], ['ds_xiang2', 1, 18]] },
  ds_qing: { n: '護廟哨', buys: [], stock: [['ds_salve', 4, 9], ['ration', 4, 3]].filter(r => ITEMS[r[0]]) }
});
Object.assign(SHOP_CASH, { ds_bam: 50, ds_cakes: 40, ds_xiang: 90, ds_qing: 40 });
const DS_SHOPS = ['ds_bam', 'ds_cakes', 'ds_xiang', 'ds_qing'];
// 朱獳出現之後：附近的店都不做買賣
{ const C0 = canTrade; canTrade = function (e) { if (DS_SHOPS.includes(shopOf(e)) && S.ds && S.ds.fear > S.t) return `${DEF[e.def].n}直搖頭：「山上見了朱獳，今天不做買賣。」`; return C0(e); }; }

/* ---------- 廟：打掃、上香、敲鐘 ---------- */
function dsSweep(T) {
  if (S.over || S.arrest) return;
  if (dsTp(T.id).sw === day()) return log('今天掃過了。', 'sys');
  if (dangerNear()) return log('附近有敵人，沒辦法專心。', 'bad');
  actRing(DSC.sweep, '打掃', () => {
    if (!passTime(DSC.sweep, { fat: 4 })) { if (!S.over) log('你被打斷了。', 'bad'); return; }
    dsTp(T.id).sw = day(); log(`你把${T.n}的落葉、碎瓦掃到牆角，供桌擦了一遍。${dsCared(T.id) ? '廟裡看起來像有人管的了。' : '再上一炷香，這廟就算有人照管了。'}`, 'good');
    if (!T.tend) dsSt().rep++;
    UI.float(T.x0 + 4, T.y0 + 3, '掃乾淨了', '#e8e0c8'); UI.refresh();
  });
}
function dsIncense(T, id) {
  if (S.over || S.arrest) return;
  const i = invPick(id); if (i < 0) return log(`沒有${ITEMS[id].n}。`, 'bad');
  removeItem(i, 1); passTime(10, {});
  const st = dsSt(), br = dsMonth(); dsTp(T.id).inc = S.t;
  if (T.gods && T.gods.includes(br)) {
    st.bless = { br, until: S.t + (id === 'ds_xiang2' ? DSC.bless2 : DSC.bless), id: T.id };
    log(`你點了一炷${ITEMS[id].n}插進爐裡。煙直直地往上走——這個月是${dsGodName(br)}的月份。（${DS_GOD[br][4]}，${id === 'ds_xiang2' ? '兩天' : '一天'}）`, 'good');
    UI.float(T.x0 + 4, T.y0 + 2, DS_GOD[br][0] + '神庇佑', '#ffb46a');
  } else {
    st.rep++; log(`你點了一炷${ITEMS[id].n}。煙在爐口打了個轉就散了。${T.gods ? `這座廟供的是${T.gods.map(dsGodName).join('、')}，這個月是${dsGodName(br)}。` : ''}（祀社的人記下了你的香火）`, 'sys');
    UI.float(T.x0 + 4, T.y0 + 2, '祀社好感 +1', '#e8e0c8');
  }
  UI.refresh();
}
function dsBell(T, k) {
  if (OVAR[k] === 1) return UI.info('倒在地上的鐘', '鐘樓塌了，鐘歪在地上，口朝天，裡頭長了草。一個人扶不起來，敲也只是悶悶一聲。');
  passTime(2, {}); const p = dsTp(T.id), first = p.bell !== day(); p.bell = day();
  log(`噹——鐘聲在山谷裡轉了好幾圈才散。${first && dsCared(T.id) ? '總壇那邊也敲了一聲回應。' : ''}`, 'sys');
  if (first && dsCared(T.id)) dsSt().rep++;
  UI.float(k % MW, (k / MW) | 0, '噹——', '#e8e0c8');
  for (const e of S.ents) if (!e.dead && e.mon === 'ds_cong' && mdist(e, P) <= 10) { e.aw = 0; e.ret = 1; }   // 從從怕鐘聲，掉頭回窩
}
function dsTempleMenu(T) {
  const br = dsMonth(), p = dsTp(T.id), sw = p.sw === day(), opts = [];
  opts.push([sw ? '打掃（今天掃過了）' : `打掃（${DSC.sweep} 分鐘）`, sw ? null : () => dsSweep(T)]);
  for (const id of ['ds_xiang', 'ds_xiang2']) if (countItem(id)) opts.push([`上一炷${ITEMS[id].n}`, () => dsIncense(T, id)]);
  const tx = T.gods ? `供：${T.gods.map(dsGodName).join('、')}。這個月是${dsGodName(br)}。` : `十二神位都在這裡。這個月是${dsGodName(br)}。`;
  const state = T.tend ? '祀社的人照管著。' : dsCared(T.id) ? '你照管過，這幾天夜裡是安靜的。' : '沒人管，夜裡不乾淨。';
  if (!countItem('ds_xiang') && !countItem('ds_xiang2')) opts.push(['（沒有線香：祭品坊有賣，也能學著做）', null]);
  UI.choice(T.n, `${T.desc || ''}\n${tx}\n${state}`, opts.length ? opts : [['看', null]]);
}
const dsHint = (act, st, t, off) => ({ how: '撞上去', act, t: t || '', st: st || '', off: !!off });
for (const o of [O.DS_ALTAR, O.DS_CENSER]) Object.assign(ODEF[o], {
  use(x, y) { const T = dsTempleAt(x, y); if (T) dsTempleMenu(T); },
  hint(k, x, y) { const T = dsTempleAt(x, y); return dsHint('打掃・上香', T && T.gods && T.gods.includes(dsMonth()) ? '這個月的神在這裡' : ''); }
});
Object.assign(ODEF[O.DS_BELL], { use(x, y, k) { const T = dsTempleAt(x, y); if (T) dsBell(T, k); }, hint(k) { return OVAR[k] === 1 ? dsHint('看', '鐘倒了，敲不響', '', true) : dsHint('敲鐘'); } });
Object.assign(ODEF[O.DS_STELE], {
  use(x, y) {
    const T = dsTempleAt(x, y - 1) || dsTempleAt(x, y - 2) || dsTempleAt(x, y + 1);
    if (!T || !T.gods) return UI.info('總壇碑', '「十二祀社總壇」\n' + DS_TEMPLES.map(t => `${t.n}：${t.gods.map(g => DS_GOD[g][0] + DS_GOD[g][1]).join('、')}`).join('\n') + `\n一年十二月，一月一位神。這個月是${dsGodName(dsMonth())}。`);
    UI.info('廟碑', `「${T.n}」\n供奉${T.gods.map(dsGodName).join('、')}。\n${T.gods.map(g => `${DS_GOD[g][0]}月上香：${DS_GOD[g][4]}`).join('；')}`);
  },
  hint() { return dsHint('看碑', '哪位神、哪個月'); }
});
Object.assign(ODEF[O.DS_IDOL], { use(x, y, k) {
  const v = variantOf(O.DS_IDOL, x, y, k);
  UI.info('神像', v === 0 ? '泥塑的神像，臉上的金漆擦得發亮，眼睛半閉著。' : v === 1 ? '神像蒙著一層灰，蛛網從冠上垂到膝頭。眼珠子好像跟著你轉。' : '石座上空了。座上一圈泥印，地上幾塊碎泥，一路往殿外去。');
}, hint() { return dsHint('看神像'); } });
// 廟裡的東西長什麼樣：照廟有沒有人管（擦亮／積灰），夜裡沒人管的神像下了座
{ const V0 = variantOf; variantOf = function (o, x, y, k) {
  if (CUR_MAP === 'miaoqun' && o >= O.DS_IDOL && o <= O.DS_WEB && o !== O.DS_BELL && o !== O.DS_STELE) {
    const T = dsTempleAt(x, y); if (T && S) {
      const c = dsCared(T.id);
      if (o === O.DS_IDOL) return c ? 0 : nightOut() ? 2 : 1;
      if (o === O.DS_ALTAR) return c ? 0 : 1;
      if (o === O.DS_CENSER) return dsLit(T.id) ? 0 : c ? 1 : 2;
      if (o === O.DS_MAT) return c ? 0 : 1;
      if (o === O.DS_WEB) return c ? 1 : 0;
    }
  }
  return V0(o, x, y, k);
}; }

/* ---------- 祭品坊：學做香、在香案上做 ---------- */
const DS_RX = { ds_xiang: { herb: 2, bam: 1, out: 2, mins: 30 }, ds_xiang2: { herb: 4, bam: 1, out: 1, mins: 60, need: 5 } };
function dsMake(id) {
  const R0 = DS_RX[id], st = dsSt();
  if (countItem('ds_herb') < R0.herb || countItem('ds_bamboo') < R0.bam) return log(`料不夠：要香草 ${R0.herb}、箭竹 ${R0.bam}。`, 'bad');
  actRing(R0.mins, '做香', () => {
    if (!passTime(R0.mins, { fat: 3 })) { if (!S.over) log('你被打斷了。', 'bad'); return; }
    takeItems('ds_herb', R0.herb); takeItems('ds_bamboo', R0.bam); addItem(id, R0.out); st.made++;
    log(`你把香草搗成泥、裹上竹芯，搓了${R0.out > 1 ? R0.out + '支' : '一支'}${ITEMS[id].n}。（做過 ${st.made} 回）${st.made === DS_RX.ds_xiang2.need ? '香師看了點點頭：「手穩了。沉山香，你也能做了。」' : ''}`, 'good');
    UI.float(P.x, P.y, ITEMS[id].n + ' +' + R0.out, '#ffb46a'); UI.refresh();
  });
}
Object.assign(ODEF[O.DS_INCBENCH], {
  use() {
    const st = dsSt();
    if (!st.learn) return UI.info('香案', '桌上一盆香泥、一排竹芯。你不會做，先找香師學。');
    const o = [[`做東山線香（香草 2、箭竹 1 → 2 支・30 分）`, () => dsMake('ds_xiang')]];
    o.push(st.made >= DS_RX.ds_xiang2.need ? ['做沉山香（香草 4、箭竹 1 → 1 支・1 小時）', () => dsMake('ds_xiang2')] : [`沉山香（再做 ${DS_RX.ds_xiang2.need - st.made} 回線香才會）`, null]);
    UI.choice('香案', `手上：香草 ${countItem('ds_herb')}、箭竹 ${countItem('ds_bamboo')}`, o);
  },
  hint() { return dsHint('做香', S && S.ds && S.ds.learn ? '' : '先找香師學'); }
});

/* ---------- 杜父廟的牆、地窖 ---------- */
Object.assign(ODEF[O.DS_CRACK], {
  use(x, y, k) {
    const st = dsSt();
    if (st.crack === 'si' || st.crack === 'qing') return UI.info('龕後的牆', '鑿開的地方抹了灰泥，貼上了封條。');
    if (!st.crack) { st.crack = 1; const [hx, hy] = dsHatchAt(); mapSet(K(hx, hy), O.DS_HATCH, 0); log('牆上的白痕是新的，碎石還沒落灰。順著痕跡往下看，龕腳的地磚被撬起來過——底下一塊石板，板縫透著血腥味。', 'sys'); }
    UI.info('龕後的牆', '新鑿的痕跡，一鑿一鑿往下挖。龕腳那塊石板底下是空的。\n\n（可以告訴祀社的社正、或護廟哨的哨長；也可以自己掀開石板下去看。）');
  },
  hint() { const c = S && S.ds && S.ds.crack; return dsHint('察看', c === 'si' || c === 'qing' ? '補過了' : c ? '有人在挖' : '新鑿的痕跡'); }
});
Object.assign(ODEF[O.DS_HATCH], {
  use(x, y, k) {
    if (OVAR[k] === 1) return UI.info('地窖口', '石板上壓了兩塊大石，貼著封條。');
    UI.choice('地窖口', '掀開石板，一道土梯往下，底下有燭光。', [['下去看看', () => { dsSt().cellar = 1; gotoMap('ds_cellar', 5, 6); log('你順著土梯爬下去。地窖不大，牆上塗著暗紅的手印。', 'bad'); }]]);
  },
  hint(k) { return OVAR[k] === 1 ? dsHint('看', '封死了', '', true) : dsHint('掀開石板', '下地窖'); }
});
function dsSeal(who) {
  const st = dsSt(); st.crack = who;
  if (CUR_MAP === 'miaoqun') { const [wx, wy] = dsDufuWall(), [hx, hy] = dsHatchAt(); mapSet(K(wx, wy), O.DS_CRACK, 1); mapSet(K(hx, hy), O.DS_HATCH, 1); }
}
Object.assign(ODEF[O.DS_LADDER], { use() { const [hx, hy] = dsHatchAt(); gotoMap('miaoqun', hx, hy + 1); log('你爬回杜父廟。', 'sys'); }, hint() { return { how: '走上去', act: '爬回杜父廟', t: '', st: '', off: false }; } });
Object.assign(ODEF[O.DS_BOWL], { use() { UI.info('血碗', '黑陶碗裡是乾掉的血，碗邊一圈蠟燭頭。牆上用血寫著：「上面的不要我們了，底下的還要。」'); }, hint() { return dsHint('看'); } });
// 地窖：一間小房（不是地城）：兩個拜裂教徒守著血碗，牆角一口箱子
function buildDsCellar() {
  const N = MW * MH; GR = new Uint16Array(N).fill(G.DROCK); OB = new Uint16Array(N).fill(O.DWALL); ZN = new Int16Array(N).fill(-1); BIN = new Int16Array(N).fill(-1); ROAD = new Uint8Array(N);
  for (let y = 3; y <= 9; y++) for (let x = 3; x <= 13; x++) { OB[K(x, y)] = 0; GR[K(x, y)] = G.ASH; }
  OB[K(5, 5)] = O.DS_LADDER; OB[K(11, 4)] = O.DS_BOWL; OB[K(12, 8)] = O.CHEST; OB[K(9, 4)] = O.CANDLE; OB[K(13, 4)] = O.CANDLE; OB[K(4, 9)] = O.BONES;
  CONT_INIT[K(12, 8)] = { items: [{ id: 'ds_tablet', n: 2 }, { id: 'gold', n: 25 }], lock: 0, z: -1 };
  LIGHTS.length = 0; for (let k = 0; k < N; k++) { const o = OB[k]; if (o && ODEF[o].l) LIGHTS.push({ x: k % MW, y: (k / MW) | 0, r: ODEF[o].l, o }); }
}
MAPS.ds_cellar = { name: '杜父廟地窖', build: buildDsCellar, key: () => 'ds_cellar',
  init() { for (const [x, y] of [[10, 6], [12, 5]]) { const e = spawnFoe('je_cultist', x, y); e.hx = x; e.hy = y; } } };

/* ---------- 頭上按鈕：學做香、包紮、巡廟、報杜父廟、問祀社、問東邊 ---------- */
Object.assign(HB, { ds_learn: ['flame', '學做香'], ds_bind: ['potion', '包紮'], ds_pat: ['star', '巡廟'], ds_tell: ['ui_rumor', '報杜父廟'], ds_rep: ['ui_rumor', '問祀社'], ds_east: ['ui_rumor', '問東邊'] });
const DS_NEG = () => DS_TEMPLES.filter(T => !T.tend).map(T => T.id);
function dsPatWhy() { const p = dsSt().pat; if (p && p.d === day() && p.done) return '今天巡過了'; return ''; }
function dsOpt(e) {
  const st = dsSt(), id = e.def, o = [];
  if (id === 'ds_master') o.push({ act: 'ds_learn', label: '學做香', extra: st.learn ? '學過了' : `${DSC.learn} 兩`, dis: !!st.learn });
  if (id === 'ds_sgt') {
    o.push({ act: 'ds_bind', label: '請他包紮', extra: st.bind === day() ? '今天包過了' : P.hp >= maxHp() ? '沒受傷' : '回生命 40', dis: st.bind === day() || P.hp >= maxHp() });
    const p = st.pat, on = p && p.d === day() && !p.done, w = dsPatWhy();
    o.push({ act: 'ds_pat', label: on ? '交差' : '幫忙巡廟', extra: w || (on ? `巡過 ${Object.keys(p.seen).length}／3` : `高氏、葛山、杜父三座・${DSC.pay} 兩`), dis: !!w });
  }
  if ((id === 'ds_sgt' || id === 'ds_head') && st.crack === 1) o.push({ act: 'ds_tell', label: '說杜父廟的事', extra: id === 'ds_sgt' ? '青龍軍去封' : '祀社去補' });
  if (id === 'ds_head') o.push({ act: 'ds_rep', label: '問祀社的事', extra: `好感 ${st.rep}` });
  if (DEF[id].east) o.push({ act: 'ds_east', label: '問東邊', extra: '山道口' });
  return o;
}
{ const to0 = talkOpts; talkOpts = function (e, sub, atk) {
  const o = to0(e, sub, atk); if (sub || e.k !== 'npc' || e.st === 's' || !/^ds_/.test(e.def)) return o;
  const i0 = o.findIndex(x => x.act === 'gift' || x.act === 'crime'); o.splice(i0 < 0 ? o.length : i0, 0, ...dsOpt(e)); return o;
}; }
function dsAct(e, act) {
  const st = dsSt();
  if (act === 'ds_learn') { if (P.gold < DSC.learn) return '「學費十兩，先回去湊吧。」'; P.gold -= DSC.learn; st.learn = 1; UI.refresh(); return '「香草兩份、箭竹一根，在香案上搓。搓滿五回，我教你沉山香。」（學會做東山線香）'; }
  if (act === 'ds_bind') { st.bind = day(); P.hp = Math.min(maxHp(), P.hp + 40); if (typeof P.bleed === 'number') P.bleed = 0; UI.refresh(); return '「別動。」他用青龍軍的傷藥替你包好，紮得一絲不苟。（生命 +40）'; }
  if (act === 'ds_pat') {
    const p = st.pat;
    if (!p || p.d !== day()) { st.pat = { d: day(), seen: {} }; return '「高氏、葛山、杜父三座，進廟裡看一眼，回來告訴我。天黑前回來。」'; }
    if (Object.keys(p.seen).length < 3) return `「還差${DS_NEG().filter(i => !p.seen[i]).map(i => DS_TP[i].n).join('、')}。」`;
    p.done = 1; P.gold += DSC.pay; addItem('ds_salve', 1); UI.refresh(); log(`巡廟交差：${DSC.pay} 兩、青龍傷藥 1。`, 'good'); return '「辛苦。」哨長在簿子上記了一筆。';
  }
  if (act === 'ds_tell') {
    if (e.def === 'ds_sgt') { dsSeal('qing'); P.gold += 25; addItem('ds_salve', 2); UI.refresh(); log('青龍軍去封了杜父廟的地窖：25 兩、青龍傷藥 2。', 'good'); return '「拜裂教的？」他立刻點了兩個兵：「去把那塊石板壓死。」'; }
    dsSeal('si'); st.rep += 3; addItem('ds_tablet', 1); UI.refresh(); log('祀社去補了杜父廟的牆：祀社好感 +3、神牌 1。', 'good'); return '「神龕後面？」社正嘆口氣：「我讓人去補。這塊神牌你收著。」';
  }
  if (act === 'ds_rep') {
    let gift = ''; if (st.rep >= 5 && !st.gift) { st.gift = 1; addItem('ds_tablet', 1); gift = '社正取下一塊神牌給你：「掛在門前，神認得你。」'; }
    return `「這個月是${dsGodName(dsMonth())}，供在${(DS_TEMPLES.find(T => T.gods.includes(dsMonth())) || {}).n}。」${gift || (st.rep < 5 ? '「多替沒人管的廟上幾炷香吧。」' : '「你替祀社做的，我們都記著。」')}`;
  }
  if (act === 'ds_east') return '「往東是鎮東城。山道塌了一段，弟兄們在清，過幾天再來。」';
  return '';
}
{ const ip0 = interactPanel; interactPanel = function (e, line) {
  ip0(e, line); if (!HEAD || HEAD.e !== e || !HEAD.on || !/^ds_/.test(e.def)) return;
  for (const a of ['ds_learn', 'ds_bind', 'ds_pat', 'ds_tell', 'ds_rep', 'ds_east']) HEAD.on[a] = function () { this.line = dsAct(e, a); };
}; }

/* ---------- 其餘物件 ---------- */
Object.assign(ODEF[O.DS_TEASHED], { use() { const e = S.ents.find(x => x.def === 'ds_tea' && !x.dead); if (e && mdist(e, P) < 6) UI.interact(e); else UI.info('茶棚', '竹簾下一張桌、一把燻黑的大壺。'); }, hint() { return dsHint('喝茶・借宿'); } });
Object.assign(ODEF[O.DS_STALL], { use(x, y) { const e = S.ents.find(q => !q.dead && q.def === 'ds_bamboo' && mdist(q, { x, y }) <= 3); if (e) UI.interact(e); else UI.info('竹器攤', '攤主不在。'); }, hint() { return dsHint('找攤主買賣'); } });
Object.assign(ODEF[O.DS_TOWER], { use() { UI.info('木塔哨', '塔上一個兵朝山上看，腰板挺得筆直。塔腳的石頭上刻著「護廟」兩個字。'); }, hint() { return dsHint('看'); } });
Object.assign(ODEF[O.DS_BLOCK], { use() { UI.info('山道口', '竹柵橫在路上，後頭是塌下來的石頭。木牌上寫：「清路中，閒人止步。—— 青龍軍」'); }, hint() { return dsHint('往鎮東城', '前面在清路', '', true); } });
Object.assign(ODEF[O.DS_HOOF], { use() { UI.info('蹄印', '一行牛蹄印，蹄印邊的草全黑了，一碰就碎。順著看過去，一路的草都枯成一條。驛站的馬夫說過：白頭的牛，一隻眼，走過的草就死。'); }, hint() { return dsHint('看'); } });
Object.assign(ODEF[O.DS_WITHER], { use() { UI.info('枯了的草', '別處的草還是綠的，只有這一條全枯了，像被什麼東西拖過去。'); }, hint() { return dsHint('看'); } });
if (!SHL_LORE.CODEX.c_ds_fei) SHL_LORE.CODEX.c_ds_fei = { cat: '異獸', title: '蜚', text: '東山北坡有一條枯草，一路往東去。山裡人說那是蜚走過的路：狀如牛而白首，一目而蛇尾，行水則竭，行草則死，見則天下大疫。沒人見過牠，只見過牠走過的地方。' };
{ const H0 = ODEF[O.DS_HOOF].use; ODEF[O.DS_HOOF].use = function () { const cx = S.codex || (S.codex = []); if (!cx.includes('c_ds_fei')) { cx.push('c_ds_fei'); log('【見聞・蜚】記下了。', 'good'); } H0(); }; }
// 稅卡（灰窯原那邊）
Object.assign(ODEF[O.DS_TOLL], { use() { UI.info('灰礦坡稅卡', '紅白橫木抬著，旁邊的白虎兵瞄了你一眼：「往東過卡，十抽其二。東段官道剛修通，路上當心。」'); }, hint() { return dsHint('看'); } });
Object.assign(ODEF[O.DS_BOOTH], { use() { UI.info('兵棚', '白虎軍的兵棚，布帘上蓋著白虎印。告示：「過卡貨物，十抽其二。」'); }, hint() { return dsHint('看'); } });

/* ---------- 出口：稅卡（兩邊都過卡：交稅，或繞小路多兩個時辰、有劫匪） ---------- */
const dsTollCost = () => DSC.toll + Math.floor(P.inv.reduce((a, it) => a + (DS_SPEC.includes(it.id) || (ITEMS[it.id] && ITEMS[it.id].t === 'goods') ? (ITEMS[it.id].v || 0) * it.n : 0), 0) * DSC.tollP);
const dsTollExit = (e) => (mapId() === 'wild' && e.to === 'miaoqun') || (mapId() === 'miaoqun' && e.to === 'wild');
function dsDetour(e) {
  exitGo(Object.assign({}, e, { hours: e.hours + DSC.detour }));
  if (S.over || S.arrest) return;
  const r = window.DS_FORCE && typeof window.DS_FORCE.amb === 'number' ? window.DS_FORCE.amb : rnd();
  if (r >= DSC.amb) return log('小路上沒遇見人。', 'sys');
  for (let i = 0; i < 2; i++) { const f = spawnFoe('bandit', P.x + 2, P.y + (i ? 1 : -1)); placeNear(f, f.x, f.y); f.hx = f.x; f.hy = f.y; alertFoe(f, false); }
  log('繞小路的人不少，攔路的也不少——兩個劫匪從樹後跳了出來！', 'bad'); UI.stopAuto();
}
{ const EA0 = exitAsk; exitAsk = function (x, y) {
  const e = exitAt(x, y); if (!e || !dsTollExit(e)) return EA0(x, y);
  const T = MAPS[e.to], c = dsTollCost();
  UI.choice(`往${T.name}`, `${exitDesc(e)}約 ${e.hours} 個時辰，帶夠乾糧。灰礦坡稅卡：每人 ${DSC.toll} 兩，貨物十抽其二，這回要 ${c} 兩。`, [
    [P.gold >= c ? `交稅過卡・動身（${c} 兩・約 ${e.hours} 小時）` : `交稅過卡（要 ${c} 兩，不夠）`, P.gold >= c ? () => { P.gold -= c; log(`你在稅卡交了 ${c} 兩。`, 'sys'); exitGo(e); } : null],
    [`繞小路（不交稅・約 ${e.hours + DSC.detour} 小時・有劫匪）`, () => dsDetour(e)]]);
}; }

/* ---------- 每步：店的貨、巡廟、朱獳 ---------- */
function dsTick(o) {
  if (!S.shops.ds_bam) for (const id of DS_SHOPS) { S.shops[id] = SHOPS[id].stock.map(([i, n]) => ({ id: i, n })); shopCash(id); }
  if (P._away || (o && o.sleep)) return;
  const st = dsSt(), T = dsTempleAt(P.x, P.y);
  if (T && st.pat && st.pat.d === day() && !st.pat.done && DS_NEG().includes(T.id) && !st.pat.seen[T.id]) { st.pat.seen[T.id] = 1; log(`巡過${T.n}了。（${Object.keys(st.pat.seen).length}／3）`, 'sys'); }
  if (!(st.fear > S.t)) for (const e of S.ents) if (!e.dead && e.mon === 'ds_zhuru' && mdist(e, P) <= 8 && los(e.x, e.y, P.x, P.y)) {
    st.fear = S.t + 360; log('一隻狐狸似的東西從林邊竄過，背上張著一對魚鰭似的翅——朱獳。山裡人說見了牠，國有大恐。', 'bad'); UI.emote(e, '!'); break;
  }
}

/* ---------- 地名：廟裡報廟名 ---------- */
{ const RN0 = regionName; regionName = function (x, y) { if (mapId() === 'miaoqun') { const T = dsTempleAt(x, y); if (T) return '廢廟群・' + T.n; } return RN0(x, y); }; }

/* ---------- 生成 ---------- */
function buildMiaoqun() {
  GR = new Uint16Array(MW * MH).fill(G.GRASS); OB = new Uint16Array(MW * MH); ROAD = new Uint8Array(MW * MH); ZN = new Int16Array(MW * MH).fill(-1); BIN = new Int16Array(MW * MH).fill(-1);
  const put = (x, y, o, v) => { if (!inb(x, y)) return; const k = K(x, y); OB[k] = o; if (v !== undefined) OVAR[k] = v; };
  const wide = (x, y, o, v) => { put(x, y, o, v); put(x + 1, y, O.WIDE); };
  const gset = (x, y, g) => { if (inb(x, y)) GR[K(x, y)] = g; };
  const rect = (x0, y0, x1, y1, fn) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inb(x, y)) fn(x, y); };
  const sign = (x, y, t) => { put(x, y, O.SIGN); SIGNS[K(x, y)] = t; };
  const road = (x, y, g) => { if (!inb(x, y)) return; const k = K(x, y); if (GR[k] === G.WATER) GR[k] = G.BRIDGE; else GR[k] = g || G.PATH; ROAD[k] = 1; };
  const trail = (pts, w, g) => { for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i]; rect(Math.min(ax, bx), ay, Math.max(ax, bx), ay + w - 1, (x, y) => road(x, y, g)); rect(bx, Math.min(ay, by), bx + w - 1, Math.max(ay, by), (x, y) => road(x, y, g)); } };
  // 林子：北坡與東邊的山深一點
  rect(0, 0, MW - 1, MH - 1, (x, y) => { if (vnoise(x / 7, y / 7, 2692) + (y < 20 ? .2 : 0) + (x > 90 ? .1 : 0) > .78) gset(x, y, G.DGRASS); });
  // 溪：北往南流過驛站東邊
  const creekX = (y) => Math.round(28 + 3 * Math.sin(y * .15));
  for (let y = 0; y < MH; y++) { const c = creekX(y); gset(c, y, G.WATER); gset(c + 1, y, G.WATER); gset(c - 1, y, G.SAND); gset(c + 2, y, G.SAND); }
  // 蜚走過的那一條：北坡往東南的枯草
  for (let i = 0; i <= 60; i++) { const x = Math.round(62 + i * .75), y = Math.round(3 + i * .4 + Math.sin(i * .3) * 2); for (const dx of [0, 1]) if (GR[K(x + dx, y)] !== G.WATER) gset(x + dx, y, G.DSWITHER); }
  // 官道：西緣到東緣；驛站往南到竹山村、往祭品坊；各廟的石階
  trail([[0, DS_ROAD_Y], [MW - 1, DS_ROAD_Y]], 2);
  trail([[13, 42], [13, 60], [27, 60]], 2); trail([[27, 60], [40, 60], [40, 58]], 2); trail([[40, 60], [48, 60], [48, 42]], 1);
  trail([[4, 60], [13, 60]], 1); trail([[8, 59], [8, 63]], 1); trail([[18, 59], [18, 63]], 1);
  // 廟：牆（照管的是石牆，沒人管的是殘牆）、破石板地、殿裡的東西；南面兩格寬的廟門，門外石階接到路上
  const temple = (T) => {
    const { x0, y0, x1, y1 } = T, ruin = !T.tend || T.id === 'kongsang', gx = x0 + 4;
    rect(x0, y0, x1, y1, (x, y) => { gset(x, y, G.DSFLAG); const edge = x === x0 || x === x1 || y === y0 || y === y1; put(x, y, edge ? (ruin && h2(x, y, 2693) < .45 ? O.WALL_R : O.WALL_S) : 0); });
    put(gx, y1, 0); put(gx + 1, y1, 0);
    for (const [dx, dy] of [[2, 2], [7, 2], [2, 5], [7, 5]]) put(x0 + dx, y0 + dy, O.DS_PILLAR, (dx + dy) % 3);
    put(x0 + 4, y0 + 1, O.DS_IDOL); put(x0 + 5, y0 + 1, O.DS_IDOL);
    wide(x0 + 4, y0 + 3, O.DS_ALTAR); put(x0 + 5, y0 + 5, O.DS_CENSER); put(x0 + 4, y0 + 5, O.DS_MAT); put(x0 + 6, y0 + 5, O.DS_MAT);
    put(x0 + 8, y0 + 1, O.DS_BELL, T.id === 'geshan' ? 1 : 0);
    put(x0 + 1, y0 + 6, O.DS_TILES, 0); put(x0 + 8, y0 + 6, O.DS_TILES, 2); put(x0 + 1, y0 + 1, O.DS_WEB);
    put(x0 + 3, y1 + 1, O.DS_STELE);
  };
  for (const T of DS_TEMPLES) temple(T);
  // 石階：廟門往下接官道或最近的路
  const steps = (x, y0, y1) => rect(x, Math.min(y0, y1), x + 1, Math.max(y0, y1), (xx, yy) => { if (!OB[K(xx, yy)]) road(xx, yy, G.DSSTEP); });
  steps(36, 30, 39); steps(56, 16, 19); trail([[57, 19], [44, 19], [44, 39]], 1); steps(80, 18, 27); trail([[80, 27], [80, 39]], 2); steps(96, 32, 39);
  trail([[53, 42], [53, 60], [62, 60]], 2); steps(62, 58, 59); trail([[62, 61], [74, 61], [74, 68], [82, 68]], 1); steps(82, 66, 67);
  // 曹夕廟：牆頭長草；耿山廟：殿前一圈新樹；杜父廟：龕後新鑿的牆
  { const T = DS_TP.caoxi; for (let x = T.x0; x <= T.x1; x += 2) put(x, T.y0 - 1, O.BUSH); }
  { const T = DS_TP.gengshan; for (const [x, y] of [[T.x0 - 2, T.y0 + 2], [T.x0 - 2, T.y0 + 5], [T.x1 + 2, T.y0 + 2], [T.x1 + 2, T.y0 + 5], [T.x0 + 1, T.y1 + 2], [T.x1 - 1, T.y1 + 2], [T.x0 + 2, T.y0 - 2], [T.x1 - 2, T.y0 - 2]]) put(x, y, O.DS_SAPLING, (x + y) % 2); }
  { const st = S && S.ds, [wx, wy] = dsDufuWall(), [hx, hy] = dsHatchAt(), sealed = st && (st.crack === 'si' || st.crack === 'qing'); put(wx, wy, O.DS_CRACK, sealed ? 1 : 0); if (st && st.crack) put(hx, hy, O.DS_HATCH, sealed ? 1 : 0); }
  // 祀社總壇：一圈石牆，北邊大殿（供桌、大香爐、鐘、兩排柱），西邊寮房（床），東邊井與柴；門外總壇碑
  { const { x0, y0, x1, y1 } = DS_ZT;
    rect(x0, y0, x1, y1, (x, y) => { gset(x, y, x < x0 + 6 && y < y0 + 8 ? G.WOOD : G.DSFLAG); put(x, y, x === x0 || x === x1 || y === y0 || y === y1 ? O.WALL_S : 0); });
    put(56, y1, 0); put(57, y1, 0);
    rect(x0 + 1, y0 + 8, x0 + 5, y0 + 8, (x, y) => put(x, y, O.WALL_S)); put(x0 + 3, y0 + 8, 0);   // 寮房的牆、門洞
    for (const [x, y] of [[48, 24], [48, 26], [48, 28], [51, 24]]) put(x, y, O.BED);
    put(51, 28, O.TABLE); put(50, 34, O.BED);
    for (const x of [53, 60]) for (const y of [24, 27]) put(x, y, O.DS_PILLAR, (x + y) % 3);
    for (const x of [55, 56, 58]) put(x, y0 + 1, O.DS_IDOL); put(57, y0 + 1, O.DS_IDOL);
    wide(56, y0 + 3, O.DS_ALTAR); put(57, y0 + 5, O.DS_CENSER); for (const x of [55, 56, 58]) put(x, y0 + 6, O.DS_MAT);
    put(65, y0 + 1, O.DS_BELL); put(64, 32, O.WELL); put(65, 35, O.BARREL); put(62, 35, O.DS_TILES, 1); put(47, 35, O.DS_TILES, 0);
    put(58, y1 + 1, O.DS_STELE);
    trail([[56, y1 + 1], [56, DS_ROAD_Y]], 2); }
  // 東山驛：驛舍（通鋪）、茶棚、馬廄、拴馬樁、長凳
  { const [x0, y0, x1, y1] = DS_INN;
    rect(x0, y0, x1, y1, (x, y) => { gset(x, y, G.WOOD); put(x, y, x === x0 || x === x1 || y === y0 || y === y1 ? O.WALL_H : 0); }); put(7, y1, 0);
    for (const x of [4, 5, 9, 10]) put(x, 30, O.MAT); put(4, 33, O.STOVE); put(10, 33, O.BARREL); put(7, 30, O.TABLE);
    rect(5, 35, 20, 38, (x, y) => gset(x, y, G.PATH));
    wide(9, 36, O.DS_TEASHED); put(12, 37, O.BENCH); put(7, 37, O.BENCH);
    put(15, 35, O.MT_STABLE); put(16, 35, O.WIDE); put(17, 35, O.WIDE); put(19, 37, O.HAY); put(14, 37, O.TROUGH);
    sign(3, 38, '「東山驛」\n西：灰窯原（過灰礦坡稅卡，約十二個時辰）\n南：竹山村、東山祭品坊\n東：廢廟群、祀社總壇；再東是護廟哨、山道口\n—— 乘黃鏢局'); }
  // 竹山村：四戶（床、灶、竹簍）、井、竹器攤；外圍一圈竹林
  { const house = (h) => { const [x, y] = DS_HOUSES[h]; rect(x, y, x + 6, y + 4, (a, b) => { gset(a, b, G.WOOD); put(a, b, a === x || a === x + 6 || b === y || b === y + 4 ? O.WALL_H : 0); }); put(x + 3, y > 60 ? y : y + 4, 0); };   // 街北的兩戶門朝南、街南的朝北
    for (const h in DS_HOUSES) { house(h); const at = (dx, dy, o) => put(...dsIn(h, dx, dy), o); at(1, 1, O.BED); at(5, 1, O.BED); at(5, 3, O.STOVE); at(1, 3, O.BARREL); }
    put(...dsIn('B', 3, 1), O.CRATE); put(...dsIn('C', 3, 3), O.TABLE);
    rect(3, 59, 27, 61, (x, y) => { if (!ROAD[K(x, y)]) gset(x, y, G.PATH); });
    put(10, 61, O.WELL); wide(23, 58, O.DS_STALL);
    sign(26, 57, '「竹山村」\n竹器、祭餅'); }
  // 東山祭品坊：作坊（香案、曬香架、香泥缸）、門外祭品田
  { const [x0, y0, x1, y1] = DS_FANG;
    rect(x0, y0, x1, y1, (x, y) => { gset(x, y, G.WOOD); put(x, y, x === x0 || x === x1 || y === y0 || y === y1 ? O.WALL_H : 0); }); put(40, y1, 0); put(41, y1, 0);
    wide(38, 54, O.DS_INCBENCH); put(43, 52, O.DS_RACK); put(44, 52, O.DS_RACK); put(36, 56, O.BARREL); put(45, 56, O.POT); put(45, 51, O.BED); put(36, 51, O.MAT); put(39, 51, O.DS_RACK);
    rect(34, 62, 51, 71, (x, y) => { if (!ROAD[K(x, y)] && (y - 62) % 3 !== 2) gset(x, y, G.FIELD); });
    sign(43, 59, '「東山祭品坊」\n線香、香草；學做香找香師'); }
  // 護廟哨：木塔、青龍旗、營帳；餘峨廟（小龕）
  { rect(94, 56, 106, 66, (x, y) => gset(x, y, G.PATH)); wide(99, 58, O.DS_TOWER); put(97, 58, O.DS_FLAG); put(102, 58, O.DS_FLAG, 1);
    put(104, 64, O.BED); put(96, 64, O.BED); put(105, 62, O.RACK); put(103, 66, O.BARREL);
    rect(99, 52, 103, 55, (x, y) => gset(x, y, G.DSFLAG)); put(101, 52, O.DS_IDOL, 0); put(100, 54, O.DS_CENSER, 0); put(102, 54, O.CANDLE);
    trail([[96, DS_ROAD_Y + 2], [96, 56]], 2);
    sign(98, 67, '「護廟哨」\n餘峨廟前。廟前不許喧嘩，夜裡勿入無人看管之廟。\n—— 青龍軍'); }
  // 山道口：竹柵、碎石
  for (const y of [DS_ROAD_Y, DS_ROAD_Y + 1]) put(MW - 1, y, O.DS_BLOCK); put(109, 38, O.ROCK); put(110, 43, O.ROCK); put(108, 43, O.RUBBLE);
  sign(105, 38, '「往鎮東城」\n山道塌方，清路中。\n—— 青龍軍');
  // 蜚：枯草上的蹄印
  for (const i of [6, 22, 40]) { const x = Math.round(62 + i * .75), y = Math.round(3 + i * .4 + Math.sin(i * .3) * 2); put(x, y, O.DS_HOOF, i % 2); }
  // 植被：竹山村外一圈竹林，山坡的樹與石頭，圖邊一圈林子
  const free = (x, y) => !OB[K(x, y)] && !ROAD[K(x, y)] && GR[K(x, y)] !== G.WATER && GR[K(x, y)] !== G.BRIDGE && GR[K(x, y)] !== G.DSFLAG && GR[K(x, y)] !== G.WOOD && GR[K(x, y)] !== G.FIELD && GR[K(x, y)] !== G.PATH && GR[K(x, y)] !== G.DSSTEP;
  const nearRoad = (x, y) => DIRS.some(([dx, dy]) => inb(x + dx, y + dy) && (ROAD[K(x + dx, y + dy)] || GR[K(x + dx, y + dy)] === G.DSFLAG));
  rect(0, 0, MW - 1, MH - 1, (x, y) => {
    if (!free(x, y)) return; const r = h2(x, y, 2694), a = areaAt(x, y), nm = a ? a[0] : '';
    if (x < 2 || y < 2 || x > MW - 3 || y > MH - 3) { if (!(y === DS_ROAD_Y || y === DS_ROAD_Y + 1)) put(x, y, r < .5 ? O.PINE : r < .8 ? O.TREE : O.ROCK); return; }
    if (nearRoad(x, y)) return;
    const dv = Math.hypot((x - 16) / 15, (y - 62) / 11);
    if (nm === '竹山村' && dv > .72 && r < .55) return put(x, y, O.DS_BAMBOO, (r * 30 | 0) % 3);
    if (GR[K(x, y)] === G.DSWITHER) { if (r < .06) put(x, y, O.DS_WITHER); return; }
    if (nm === '東山驛' || nm === '祀社總壇' || nm === '護廟哨') { if (r < .03) put(x, y, O.FLOWER); return; }
    if (y < 20 || x > 92) { if (r < .1) put(x, y, O.PINE); else if (r < .16) put(x, y, O.TREE); else if (r < .2) put(x, y, O.ROCK); else if (r < .23) put(x, y, O.DS_BAMBOO, (r * 90 | 0) % 3); return; }
    if (r < .05) put(x, y, O.TREE); else if (r < .08) put(x, y, O.PINE); else if (r < .1) put(x, y, O.ROCK); else if (r < .12) put(x, y, O.BUSH); else if (r < .15) put(x, y, O.FLOWER); else if (r < .165) put(x, y, O.DS_BAMBOO, 1);
  });
  // 窩、獸跡、人站的格子清空
  const natural = (o) => [O.TREE, O.PINE, O.BUSH, O.ROCK, O.FLOWER, O.DS_BAMBOO, O.DS_WITHER].includes(o);
  for (const l of DS_LAIRS) { if (!l.temple) rect(l.x - 2, l.y - 2, l.x + 2, l.y + 2, (x, y) => { if (natural(OB[K(x, y)])) OB[K(x, y)] = 0; }); if (l.tr) put(l.tr[0], l.tr[1], O.TRACK); }
  for (const d of DS_NPCS) for (const p of [d.pos].concat(d.sched.map(s => [s[1], s[2]]))) { const k = K(p[0], p[1]); if (OB[k] && natural(OB[k])) OB[k] = 0; }
  exitPlace('miaoqun');
  { const tmp = [];   // 屋裡、廟裡的地板不擺採集點：placeNodes 不擺在路上，先暫時把這些格子當路
    for (let k = 0; k < MW * MH; k++) if (!ROAD[k] && [G.WOOD, G.DSFLAG, G.DSSTEP].includes(GR[k])) { ROAD[k] = 1; tmp.push(k); }
    placeNodes(DS_ENTRY); for (const k of tmp) ROAD[k] = 0; }
  LIGHTS.length = 0;
  for (let k = 0; k < MW * MH; k++) { const o = OB[k]; if (o && ODEF[o].l) LIGHTS.push({ x: k % MW, y: (k / MW) | 0, r: ODEF[o].l, o }); }
}

MAPS.miaoqun = {
  out: 1, name: '東山・廢廟群', region: 'dongshan', desc: '官道往東進了山。山是青的，雲霧貼著山腰，坡上一座接一座的荒廟，鐘都不響了。', wx: 'miaoqun', fog: 1.3, entry: DS_ENTRY,
  dawn: '天亮了。山腰的霧還沒散，總壇那邊有人在掃地，掃帚聲一下一下。',
  areas: DS_AREAS, lairs: DS_LAIRS, layout: DS_LAYOUT, exits: [DS_EXIT],
  spec: DS_SPEC.slice(),
  marks: [['空桑古廟', 36, 21], ['曹夕廟', 56, 7], ['高氏廟', 80, 9], ['葛山廟', 96, 23], ['耿山廟', 62, 49], ['杜父廟', 82, 57], ['山道口', 107, 37]],
  ground: dsGround, fx: (...a) => dsFx(...a), tick: dsTick, build: buildMiaoqun,
  init() { dsSt(); for (const d of DS_NPCS) { const e = mkNpc(d); S.ents.push(e); refreshBag(e); } dsTick({}); beastInit(); }
};

/* ---------- 灰窯原：野徑岔口往東鋪一段官道，東緣灰礦坡稅卡 ---------- */
const DS_WILD_Y = 65;   // 接在往沼地那條路的岔口往東（原本排在 y=58，壓到 dyn.js 兩個動態地點的空位）
MAPS.wild.exits.push({ to: 'miaoqun', x: MW - 1, y: DS_WILD_Y, hours: 12 });
function dsWildRoad() {
  const nat = (o) => [O.TREE, O.PINE, O.BUSH, O.ROCK, O.FLOWER, O.HERB, O.BERRY, O.DEADTREE].includes(o);
  for (let x = 97; x < MW; x++) for (const y of [DS_WILD_Y, DS_WILD_Y + 1]) { const k = K(x, y); if (NODE_AT[k] || (OB[k] && !nat(OB[k]))) continue; OB[k] = 0; if (GR[k] !== G.WATER) GR[k] = G.PATH; ROAD[k] = 1; }
  const Y = DS_WILD_Y; for (const [x, y] of [[104, Y - 2], [105, Y - 2], [104, Y + 3], [102, Y - 1]]) { const k = K(x, y); if (OB[k] && nat(OB[k])) OB[k] = 0; }
  OB[K(104, Y - 2)] = O.DS_TOLL; OB[K(105, Y - 2)] = O.WIDE; OB[K(104, Y + 3)] = O.DS_BOOTH;
  OB[K(102, Y - 1)] = O.SIGN; SIGNS[K(102, Y - 1)] = '「灰礦坡稅卡」\n往東：東山官道，到東山驛約十二個時辰。帶夠乾糧。\n過卡每人三兩，貨物十抽其二。\n東段官道斷了兩年，今春修通。\n—— 白虎軍';
  OB[K(MW - 1, DS_WILD_Y)] = O.EXIT;
}
{ const B0 = buildWorld; buildWorld = function () { const r = B0.apply(this, arguments); dsWildRoad(); return r; }; }   // 開局直接叫 buildWorld
{ const W0 = MAPS.wild.build; MAPS.wild.build = function () { const r = W0.apply(this, arguments); dsWildRoad(); return r; }; }   // 換回灰窯（不重設 buildWorld：別的檔已經包過 MAPS.wild.build）

/* ---------- 說明頁 ---------- */
HELP_CAT['東山・廢廟群'] = 2; HELP_LEAD['東山・廢廟群'] = '灰窯原往東十二個時辰的山裡：六座荒廟、祀社總壇、竹山村。每月一位神，對了月份上香有庇佑。';
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(); p.push(['東山・廢廟群', kv([
    ['怎麼去', `灰窯鎮南門外往沼地的路，到岔口往東走到東緣的灰礦坡稅卡，約 12 個時辰。稅卡：每人 ${DSC.toll} 兩、貨物十抽其二；不交就繞小路，多 ${DSC.detour} 個時辰，常有劫匪`],
    ['東山驛', `西緣第一站。茶棚喝茶、小睡；老闆娘的驛舍通鋪 ${DSC.lodge} 兩`],
    ['竹山村', '西南的竹林裡。竹器攤賣竹箭、箭竹；村婦賣祭餅、神牌。林子邊能砍箭竹'],
    ['祭品坊', `做線香的作坊。香師賣線香、香草，${DSC.learn} 兩教你做香：香案上用香草 2、箭竹 1 做兩支東山線香；做滿五回會做沉山香`],
    ['廟與香', '六座廟各供兩位神，十二神一月一位（一個月十天）。撞供桌或香爐：打掃、上香。對的月份上香得一天的庇佑（沉山香兩天），不對的月份漲祀社的好感。廟碑寫著供誰'],
    ['夜裡的廟', `空桑、曹夕、耿山有祀社的人照管。高氏、葛山、杜父沒人管：夜裡神像會下座。掃過、又上過香，${DSC.care} 天內夜裡是安靜的`],
    ['祀社總壇', '社正說這個月是哪位神；祀社好感夠了給神牌。廟祝每天輪著掃三座廟'],
    ['護廟哨', `青龍軍。哨長一天替你包紮一次、賣傷藥；幫忙巡高氏、葛山、杜父三座廟，回來交差 ${DSC.pay} 兩`],
    ['異獸', '從從（六足的犬，白天成群）、朱獳（狐身魚翼，少見；見了牠，附近的店半天不做買賣）。北坡一條枯草，聽說是蜚走過的'],
    ['特產', '東山線香、沉山香、香草、竹箭、神牌、青龍傷藥。在東山收得便宜，出了東山收價高六成']])]);
  return p;
}; }
