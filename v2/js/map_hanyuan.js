'use strict';
/* 第 34 批 TD 北山・寒淵與冰窟（圖代號 hanyuan，大區 beishan）：北山的盡頭。鎮北城東關外走八個時辰。
 * 北半張是寒淵：一大片不結冰的黑水，冒著白氣，岸邊一圈冰；看不到對岸。淵上伸出一條冰舌，舌尖是寒淵祭壇與北海神像（寒淵祀者守著）。
 * 西口・冰牆東關外（冰牆到這裡斷了）→ 蔓聯村（凍土上的雪磚矮屋：冰部換貨的婆子、天星收貨棧、火塘屋、熬脂棚）→ 冰部營帳（冰磚圍的一圈獸皮圓帳、鯨骨門柱）→
 * 東邊山腹的冰窟（北海冰部總壇，室內圖 hyn_cave：大廳、議事冰台、冰室、工坊，冰階往下是冰窟深層）。淵東緣是冰部漁場（冰下獵的冰洞），岸上有封著的子神裂口。
 * 北海冰部（beihai）：不收銀子，以物易物。生人只到蔓聯村；有交情（聲望 5，或帶見面禮）進營帳；過了冰試才進冰窟（lair_sf.js 的框架：生人／熟客／自己人）。
 * 招牌「冰與黑水」：最冷（野外每小時寒意 +6）；冰試（雪窩過一夜不生火、冰下獵拉上一頭海獸、淵邊站到天亮不退）；冰下獵（接 fish.js 的拉竿，海獸會把人拖到冰邊，也會拉上不該拉的東西）；
 *   寒淵（不能下水；在岸邊待久了疲累、聽見聲音）。
 * 存檔 S.hyn = { arrived 第一次來過, toll 交過關錢的日子, trade 換過幾次, used {洞: [日, 次]}, q1 冰下獵, q2 鯨脂橇, q3 供品, trial 冰試 {st, night, hunt, vigil}, member 過了冰試,
 *   mark 受了白紋, deep 深層（1 鎮住、2 報過大母）, store 冰室領過的日子, near 在岸邊待了幾分鐘, voice 聽見幾回 }。
 * 測試鉤：window.HYN_FORCE = { catch: 冰下獵拉上什麼 }。 */
const HYN = { hours: 8, cold: 6, coldIn: 3, hearthIn: -10, hearthOut: -4, den: 3, toll: 10, lodge: 5, regular: 5, trialRep: 10, teachRep: 15,
  shore: 2, voiceMins: 40, voiceFat: 4, per: 2, wait: 30, lampMins: 360, coatPlus: 1, xuewo: 2 };
const HYN_ENTRY = [2, 56];
function hynS() { if (!S.hyn) S.hyn = {}; return Object.assign(S.hyn, Object.assign({ arrived: 0, toll: -1, trade: 0, used: {}, q1: null, q2: null, q3: null, trial: null, member: 0, mark: 0, deep: 0, store: -1, near: 0, voice: 0 }, S.hyn)); }
const hynHere = () => !!S && mapId() === 'hanyuan' && CUR_MAP === 'hanyuan';
const hynF = (k) => (window.HYN_FORCE || {})[k];
const hynTier = () => sflTier('hyn');   // −1 翻臉、0 生人、1 有交情、2 自己人
const hynShore = (x) => 29 + Math.round(2.5 * Math.sin(x * .09) + 1.5 * Math.sin(x * .23 + 1));   // 這一欄寒淵的岸在哪一列（以北是黑水）
const HYN_HOLES = [70, 75, 80].map(x => [x, hynShore(x) + 1]);
const HYN_OFFER_AT = [106, hynShore(106) + 1];
const HYN_CAMP = [66, 46, 90, 62];   // 冰部營帳的冰磚圈（含）
const hynInCamp = (x, y) => x > HYN_CAMP[0] && x < HYN_CAMP[2] && y > HYN_CAMP[1] && y < HYN_CAMP[3];
const HYN_DEN = [58, 70], HYN_VIGIL = [54, 21], HYN_RIFT = [83, 37], HYN_MOUTH = [101, 45], HYN_OUT = [102, 46];

/* ---------- 物品 ---------- */
const HYN_ITEMS = {
  hyn_coat: { n: '海獸皮衣', t: 'armor', v: 90, w: 5, slot: 'chest', armor: 4, ac: 'light', warm: 4, desc: '整張海獸皮縫的長袍，毛朝裡、油皮朝外，風雪打不透。只有冰部的冰匠做得出。禦寒 4，還能越過禦寒的上限再擋一分——最暖的一件。' },
  hyn_spear: { n: '骨矛', t: 'weapon', v: 45, w: 3, slot: 'main', dmg: [7, 12], wtype: 'qiang', desc: '鯨骨磨的矛頭，綁在一根硬木上。冰部獵海獸用的，扎得進冰，也扎得進皮。' },
  hyn_lamp: { n: '冰燈', t: 'tool', v: 35, w: 1, verb: '點燈', desc: `鑿空的冰塊裡嵌一盞鯨脂燈，冷白的光，風吹不滅。每點一次燒一塊鯨脂，亮 ${HYN.lampMins / 60} 個時辰（照明 +2）。` },
  hyn_fat: { n: '鯨脂', t: 'food', v: 8, w: 1, sat: 12, cold: -10, desc: '海獸的白脂，熬過一遍凝成一塊。冰部拿它點燈、下餌、生吃禦寒。吃一塊：飽食 +12、寒意 −10。' },
  hyn_stone: { n: '寒淵黑石', t: 'valuable', v: 20, w: 1, gift: 7, desc: '寒淵岸上撿的黑石，黑得像沒有底，摸著比冰還涼。往南越遠越值錢。' },
  hyn_urchin: { n: '凍海膽', t: 'food', v: 4, w: 0, sat: 8, desc: '凍成一顆紫黑刺球的海膽。敲開了，裡頭是一勺冰沙似的黃，又鮮又甜。冰部的零嘴。' },
  hyn_hide: { n: '海獸皮', t: 'material', v: 30, w: 3, desc: '海獸的整張皮，又厚又油，凍得像鐵板。冰匠拿它縫皮衣、做燈罩。' },
  hyn_seal: { n: '海獸', t: 'material', v: 40, w: 8, desc: '冰下拉上來的海獸，渾身油亮。就地剝了皮、割了脂。' },
  hyn_token: { n: '白紋骨牌', t: 'quest', v: 0, w: 0, desc: '大母在你臉上畫過白紋之後給的骨牌，刻著一條銜尾的魚。冰部的人認它：半個自己人。' },
  hyn_offer: { n: '寒淵的供品', t: 'quest', v: 0, w: 0, desc: '一隻石碗，碗裡是凍住的魚和一撮鹽。祀者要你送到淵東的供冰台。' },
  hyn_cargo: { n: '冰部的鯨脂桶', t: 'quest', v: 0, w: 0, desc: '桶上烙著銜尾的魚。玄武軍在東關扣下的，冰部要它回來。' }
};
for (const id in HYN_ITEMS) {
  const I = HYN_ITEMS[id]; ITEMS[id] = Object.assign({ ic: id }, I);
  SHL_DATA.ITEMS[id] = { name: I.n, g: I.n[0], wt: I.w, type: 'mat', desc: I.desc };
}
Object.defineProperty(SHL_DATA.BASES, 'hyn_coat', { value: { name: '海獸皮衣', slot: 'chest', g: '皮', ic: 'hyn_coat', ac: 'light', wt: 5, armor: 4, warm: 4, val: 90, plain: true, noLoot: true }, enumerable: false, writable: true, configurable: true });
Object.defineProperty(SHL_DATA.BASES, 'hyn_spear', { value: { name: '骨矛', slot: 'main', g: '矛', ic: 'hyn_spear', wtype: 'qiang', wt: 3, dmg: [7, 12], val: 45, desc: HYN_ITEMS.hyn_spear.desc, noLoot: true }, enumerable: false, writable: true, configurable: true });
Object.assign(SHL_DATA.ITEM_CLASS, { hyn_fat: 'beast', hyn_hide: 'beast', hyn_urchin: 'beast', hyn_seal: 'beast' });
// 海獸皮衣越過禦寒上限再擋一分；〈雪臥〉在北山的野外禦寒 +2
{ const wp0 = warmPts; warmPts = function () {
  let w = wp0(); if (!P || !S) return w;
  if (P.eq && P.eq.chest === 'hyn_coat') w += HYN.coatPlus;
  if (typeof hasSk === 'function' && hasSk('hyn_xuewo') && outdoors() && MAPS[mapId()].region === 'beishan' && exposure() === 'outdoor') w += HYN.xuewo;
  return w;
}; }
// 冰燈：燒一塊鯨脂，亮六個時辰
{ const LU0 = lightUse; lightUse = function (id) {
  if (id !== 'hyn_lamp') return LU0(id);
  if (!countItem('hyn_fat')) { log('冰燈裡要嵌一塊鯨脂才點得著。', 'bad'); return true; }
  takeItems('hyn_fat', 1); lightAdd('hyn_lamp', 2, HYN.lampMins); log('你把一塊鯨脂嵌進冰燈點上。冷白的光從冰裡透出來。', 'good'); passTime(2, { w: actW('item') }); return true;
}; }
{ const LL0 = lightLabel; lightLabel = function (id) { return id === 'hyn_lamp' ? '點燈' : LL0(id); }; }
LIGHT_NAME.hyn_lamp = '冰燈';

/* ---------- 敵人 ---------- */
Object.assign(SHL_DATA.ENEMIES, {
  hyn_shuhu: { name: '孰湖', g: '孰', lv: 45, hp: 84, dmg: [8, 12], heavy: [20, 26], spd: 12, armor: 2, beast: true, rare: true, pat: ['atk', 'charge', 'atk', 'guard', 'charge'], verbs: { heavy: '一把抓起你往冰上摔' }, skin: [1, 2], meat: [1, 2] },
  hyn_yao: { name: '狕', g: '狕', lv: 32, hp: 46, dmg: [7, 10], spd: 15, armor: 1, beast: true, pat: ['atk', 'bleed', 'atk', 'atk', 'guard'], skin: [1, 1], meat: [1, 1] },
  hyn_yuan: { name: '淵影', g: '淵', lv: 55, hp: 92, dmg: [10, 14], spd: 10, armor: 2, rare: true, pat: ['atk', 'drain', 'guard', 'atk', 'drain'], drop: ['hyn_stone', 0.5] },
  hyn_frozen: { name: '凍醒的東西', g: '凍', lv: 42, hp: 64, dmg: [8, 12], heavy: [18, 22], spd: 7, armor: 4, pat: ['atk', 'charge', 'atk', 'guard'] },
  hyn_lord: { name: '冰中影', g: '影', lv: 60, hp: 210, dmg: [12, 16], heavy: [28, 34], spd: 9, armor: 5, boss: true, pat: ['atk', 'charge', 'drain', 'guard', 'charge'], verbs: { heavy: '帶著整面冰壁撞過來' }, drop: ['hyn_stone', 1] },
  hyn_warrior: { name: '冰部戰士', g: '戰', lv: 40, hp: 60, dmg: [8, 12], heavy: [16, 20], spd: 11, armor: 3, pat: ['atk', 'guard', 'charge', 'atk'] }
});
Object.assign(THREAT, { hyn_yuan: ['……（水從它身上一直往下滴）', '……過來……', '（黑水的氣味）'], hyn_frozen: ['（冰殼喀喀地裂開）', '……冷……'], hyn_lord: ['（整座深層的冰都在響）', '……誰……醒了……'],
  hyn_warrior: ['北海不饒你。', '外人！'], hyn_shuhu: ['（翅膀一拍，雪捲起來）'] });
Object.assign(SHL_LORE.CODEX, {
  c_hyn_shuhu: { cat: '異獸', title: '孰湖', text: '山海經：「有獸焉，其狀馬身而鳥翼，人面蛇尾，是好舉人，名曰孰湖。」寒淵冰原上的人說，牠喜歡把人抓上天再放手。' },
  c_hyn_yao: { cat: '異獸', title: '狕', text: '北山經：「隄山……有獸焉，其狀如豹而文首，名曰狕。」頭上的花紋像一張攤開的地圖。冰部的人說，跟著花紋走會迷路。' },
  c_hyn_yuanying: { cat: '異獸', title: '淵影', text: '夜裡從寒淵爬上岸的東西，一身黑水，沒有臉，只有兩點白。祀者說它們是淵底下的北海派上來看人的。' },
  c_hyn_yuan: { cat: '地理', title: '寒淵', text: '北山的盡頭，一大片不結冰的黑水，終年冒著白氣，看不到對岸。寒淵祀者說，淵底下連著北海，北海神禺彊的一口氣就吐在這裡。' },
  c_hyn_voice: { cat: '異象', title: '淵邊的聲音', text: '在寒淵岸邊待久了，會聽見水底下有人說話：有時候是你的名字，有時候是你認得的人。祀者說，不要應。' },
  c_hyn_eye: { cat: '異象', title: '淵裡的眼睛', text: '站在淵邊守到天亮的人說，半夜黑水會鼓起來，浮上一隻比屋子還大、沒有眼皮的眼睛。它只是看。冰部的孩子成年，都要讓它看一夜。' },
  c_hyn_rift: { cat: '天裂', title: '子神裂口', text: '寒淵岸上一道冰裂，底下黑得什麼也照不見，邊上釘著三根封樁、拉著草繩。冰部不許人靠近，也不說為什麼。' },
  c_sfl_hyn: { cat: '勢力', title: '冰窟', text: '寒淵東邊山腹裡的冰洞，北海冰部的總壇。洞壁是藍冰，冰燈的光在冰裡映成一片。大母禺姜坐在議事的冰台上；冰階往下是深層，冰裡凍著看不清的影子。' }
});
KILL_HOOKS.push((e) => {
  if (e.k !== 'mon') return;
  const L = { hyn_shuhu: 'c_hyn_shuhu', hyn_yao: 'c_hyn_yao', hyn_yuan: 'c_hyn_yuanying' }[e.mon]; if (L) loreAdd(L, '獵殺');
  if (e.mon === 'hyn_lord' && S.hyn && !S.hyn.deep) { S.hyn.deep = 1; log('冰中影碎成一地冰碴。深層的冰不響了。回去跟大母說一聲。', 'good'); }
});

/* ---------- 地點、天候、窩、採集 ---------- */
const HYN_AREAS = [
  ['寒淵祭壇', 54, 22, 5, 6, { nocamp: '祭壇邊不許睡。祀者會把你叫起來。' }],
  ['子神裂口', 84, 37, 5, 3, { nocamp: '冰部的人不許人在裂口邊過夜。' }],
  ['冰部漁場', 75, 31, 9, 3, { nocamp: '冰上睡不得，一覺醒來就凍在冰上了。' }],
  ['冰部營帳', 78, 54, 12, 8, { nocamp: '冰部的人不讓外人在帳邊過夜。' }],
  ['冰窟口', 101, 48, 7, 5, { nocamp: '守窟人瞪著你。' }],
  ['蔓聯村', 34, 56, 17, 10, { wood: '少', nocamp: '村裡有火塘屋，去那裡睡。' }],
  ['西口・冰牆東關外', 8, 50, 9, 8],
  ['寒淵', 56, 15, 56, 18, { nocamp: '冰上睡不得，一覺醒來就凍在冰上了。' }],
  ['寒淵冰原', 56, 71, 56, 10]
];
for (const a of HYN_AREAS) AREA_ID[a[0]] = 'hanyuan';
SHL_DATA.WILDS.hanyuan = { risk: '高', wood: '少', scene: '北山的盡頭：一大片冒白氣的黑水，岸邊結著冰。', points: [{ id: 't1', kind: 'track', enemy: 'hyn_yao', max: 1, label: '花斑爪印' }],
  wxOverride: { from: ['clear', 'overcast'], to: 'snow', p: 0.6 } };
// 北山的天：雨落下來是雪、大雨是大雪；冬天的雪四成是大雪
{ const W0 = SHL_TIME.weatherHere; SHL_TIME.weatherHere = function (t, loc) {
  let w = W0(t, loc); if ((loc || (MAPS[mapId()] || {}).wx) !== 'hanyuan') return w;
  if (w === 'rain') w = 'snow'; else if (w === 'downpour') w = 'blizzard';
  if (w === 'snow' && SHL_TIME.seasonOf(t) === 3 && h2(SHL_TIME.wdayOf(t), 11, 3981) < 0.4) w = 'blizzard';
  return w;
}; }
const HYN_LAIRS = [
  { x: 28, y: 73, m: 'hyn_shuhu', max: 1, label: '翅膀拍過的雪', rad: 5, tr: [30, 72] },
  { x: 94, y: 72, m: 'hyn_yao', max: 2, label: '花斑的爪印', rad: 5, tr: [92, 71] },
  { x: 40, y: 34, m: 'hyn_yuan', max: 1, label: '岸上的濕腳印', rad: 4, night: 1 },
  { x: 95, y: 33, m: 'hyn_yuan', max: 1, label: '冰上的黑水痕', rad: 4, night: 1 },
  { x: 70, y: 74, m: 'dh_wolf', max: 3, label: '狼跡', rad: 5, tr: [71, 72], night: 1 }
];
Object.assign(GN, { [O.GN_HYN_STONE]: { item: 'hyn_stone', kind: 'ore' } });
const HYN_LAYOUT = { 寒淵祭壇: [], 子神裂口: [], 冰部漁場: [], 冰部營帳: [], 冰窟口: [], 蔓聯村: [], '西口・冰牆東關外': [], 寒淵: [[O.GN_HYN_STONE, 3]], 寒淵冰原: [[O.GN_DH_LIAN, 2]] };

/* ---------- 屋子（凍土上的雪磚矮屋；BLD 收所有圖的，帶 map） ---------- */
const HYN_BLD = [
  { id: 'hyn_b_trade', n: '換貨屋', x: 20, y: 48, w: 9, h: 7, doors: [[24, 54, {}]], wins: [[22, 54]] },
  { id: 'hyn_b_star', n: '天星收貨棧', x: 31, y: 48, w: 8, h: 7, doors: [[34, 54, { night: 2 }]], wins: [[37, 54]] },
  { id: 'hyn_b_inn', n: '火塘屋', x: 20, y: 58, w: 10, h: 7, doors: [[24, 58, {}]], wins: [[27, 58]] },
  { id: 'hyn_b_oil', n: '熬脂棚', x: 32, y: 58, w: 8, h: 6, doors: [[35, 58, {}]], wins: [[38, 58]] },
  { id: 'hyn_b_h1', n: '凍土屋', x: 41, y: 49, w: 7, h: 6, doors: [[44, 54, { night: 1 }]], wins: [[46, 54]], house: 1 },
  { id: 'hyn_b_h2', n: '凍土屋', x: 42, y: 58, w: 7, h: 6, doors: [[45, 58, { night: 1 }]], wins: [[47, 58]], house: 1 }
];
for (const b of HYN_BLD) { Object.assign(b, { map: 'hanyuan', wall: O.WALL_S, floor: G.HYN_FLOOR }); BIDX[b.id] = BLD.length; BLD.push(b); }

/* ---------- 人 ---------- */
// 冰部：海獸皮（灰褐油亮）、白毛滾邊、臉上白紋、骨耳飾；祀者：薄薄一層灰白衣、赤腳、頭髮全白；村裡的人：皮襖、頭巾
const HYN_LOOK = {
  bb: (o) => Object.assign({ head: 'furcap', hat: '#d8d4c8', hair: '#1a1a1e', skin: 2, body: 'furcoat', cloth: '#5a5a52', trim: '#eef2f4', pants: '#3a3830', earring: 1, paint: '#eef2f4', blush: 1 }, o),
  sisi: (o) => Object.assign({ head: 'long', hair: '#e8eef2', skin: 1, body: 'robe', cloth: '#c8d4dc', pants: '#a8b4bc', pale: 1 }, o),
  folk: (o) => Object.assign({ head: 'kerchief', hair: '#2a2420', skin: 2, body: 'furcoat', cloth: '#6a7480', trim: '#c8c0b0', pants: '#3a3a40', blush: 1 }, o)
};
const HYN_NPCS = (function () {
  const nm = NPC_GEN.nameOf, L = HYN_LOOK;
  const p = (id, role, job, sex, temper, o) => Object.assign({ id, n: o.n || nm(id + '#hyn', job, sex, job === 'kid'), role, job, temper, lvl: 6, per: 5, map: 'hanyuan', lookAsIs: 1 }, o);
  return [
    p('hyn_barter', '冰部換貨的婆子', 'trader', 'f', 'quiet', { n: '牛墨雲', look: L.bb({ fem: 1, head: 'braid', hat: undefined, wrinkle: 1, build: 'stout' }), pos: [24, 51], bed: [27, 52], sleep: [21, 5], sched: [[5, 24, 51, 1]],
      lines: ['不要銀子。', '拿東西來。', '冰鱒三尾，鯨脂一塊。', '柴四捆，海膽兩顆。', '寒莓。有就要。三顆起。', '狼皮一張，海膽三顆。不改。'], warm: ['你的東西，好。', '多一顆。拿著。', '大母愛吃寒莓凍。冰部都知道。'] }),
    p('hyn_star', '天星的收貨人', 'trader', 'm', 'frank', { n: '賴駝鈴', shop: 'hyn_star', look: L.folk({ head: 'cap', cloth: '#2f4a7a', trim: '#d9b45a', hand: 'abacus', build: 'thin' }), pos: [34, 51], bed: [37, 52], sleep: [21, 6], sched: [[6, 34, 51, 1]],
      lines: ['天星收鯨脂、黑石，也賣南邊來的貨。', '冰部的人不收銀子。我收。', '冷得連算盤珠子都凍住。', '海獸肉我收，往南一站漲一成。'], warm: ['黑石你撿著了拿來，我給好價。', '算盤凍住，我心裡算。你放心。'] }),
    p('hyn_host', '火塘屋的主人', 'trader', 'm', 'mild', { n: '馬利行', lodge: HYN.lodge, look: L.folk({ head: 'furcap', hat: '#6a5a4a', beardStyle: 'full', build: 'stout', hand: 'ladle' }), pos: [26, 60], bed: [28, 63], sleep: [23, 5], sched: [[5, 26, 60, 1]],
      lines: [`火塘燒一夜，${HYN.lodge} 兩。柴是我背來的。`, '冰部的人不住屋，嫌悶。我嫌外頭。', '我來十年了。冷了十年。明年就走。', '這件襖第三層了，還是冷。', '凍魚生是冰部教的。生的，不鬧肚子。', '灶能借。凍魚生我教你，四兩。', '外頭睡一夜？明天就硬了。'], warm: ['我娘家在南邊，院子裡有棵桂樹。', '你坐靠火那邊。我坐門口，習慣了。', '明年真走。……去年也這麼說。'] }),
    p('hyn_oiler', '熬脂的漢子', 'miner', 'm', 'frank', { n: '田錨', look: L.folk({ head: 'band', body: 'apron', cloth: '#5a4a3a', build: 'tall', hand: 'hammer' }), pos: [35, 61], bed: [38, 62], sleep: [21, 5], sched: [[5, 35, 61, 1], [12, 40, 56, 2], [14, 35, 61, 1], [18, 27, 61, 1], [19, 35, 61, 1]],
      lines: ['鯨脂熬三遍，點燈不冒煙！', '冰部拿脂換我的鐵鍋。一口換三桶。', '味道？什麼味道？我聞不到。', '我師父是單狐的靳石生，醃魚的。', '海獸肉腥，冰部生吃，我得烤。', '熬脂的火不能停，停了脂就結塊。'], warm: ['你站上風口，我身上的味兒我知道。', '這塊脂熬了四遍，給你點燈。', '靳老頭還活著吧？他嘴硬，命也硬。'] }),
    p('hyn_kid', '村裡的孩子', 'kid', 'f', 'mild', { n: '小雀兒', look: { head: 'twin', hair: '#1a1a1e', skin: 2, body: 'furcoat', cloth: '#8a7a62', kid: 1, blush: 1, paint: '#eef2f4' }, pos: [40, 56], bed: [42, 52], sleep: [19, 7], lively: 1,
      sched: [[7, 40, 56, 3], [11, 48, 42, 2], [15, 40, 56, 3]], lines: ['寒淵會說話！我聽見過。', '冰部的哥哥臉上有白道道。我也要。', '鯨脂點的燈，有一點點魚味。', '海獸寶寶是灰的，眼睛好大！'] }),
    p('hyn_guard', '守營門的冰部人', 'soldier', 'm', 'alert', { n: '葉立功', brave: 1, lvl: 10, look: L.bb({ hand: 'spear', build: 'tall', beardStyle: 'stubble' }), pos: [64, 56], sched: [[0, 64, 56, 0]],
      lines: ['外人。止步。', '有交情，進。帶禮來，也行。', '（骨矛一橫，又收回去）', '玄武的人來，不進。你，看情形。'] }),
    p('hyn_hunter', '獵頭・朔', 'hunter', 'm', 'quiet', { n: '朔', brave: 1, lvl: 12, look: L.bb({ head: 'wild', hand: 'spear', back: 'bow', build: 'stout', scar: 1 }), pos: [76, 54], bed: [72, 53], sleep: [21, 4],
      sched: [[4, 76, 32, 1], [10, 76, 54, 1], [12, 99, 50, 1], [13, 76, 54, 1], [16, 76, 32, 1], [19, 76, 54, 1]], lines: ['冰下有肉。', '鑿、等、拉。', '玄武扣了冰部的橇。', '今早東邊冰裂了一道。三步長。', '淵邊有腳印。不是人的。', '鮨魚叫，像小孩哭。別怕。是魚。', '雪狼往南走了。牠們聞到了什麼。'], warm: ['你拉的那頭，冰部吃了三天。', '明天天亮。冰部漁場。你來。', '我聽見冰下有聲音。……不是魚。'] }),
    p('hyn_campw', '營帳的女人', 'trader', 'f', 'mild', { n: '舒通匯', look: L.bb({ fem: 1, head: 'braid', hat: undefined, hand: 'basket' }), pos: [81, 56], bed: [85, 52], sleep: [21, 5], sched: [[5, 81, 56, 1]],
      lines: ['脂、皮、骨，換得到燈。', '火塘別讓它滅。', '孩子們臉上的白紋，是大母畫的。', '海獸上冰那幾天，營裡沒人睡。'], warm: ['你帳邊的雪，我替你掃了。', '冰燈點著了，就不怕黑。'] }),
    p('hyn_keeper', '守窟人・石牙', 'soldier', 'm', 'quiet', { n: '石牙', brave: 1, lvl: 14, look: L.bb({ head: 'hood', hand: 'spear', back: 'shield', build: 'stout', beardStyle: 'full', wrinkle: 1 }), pos: [100, 48], sched: [[0, 100, 48, 0]],
      lines: ['冰窟。自己人進。', '冰試。三件事。', '淵看著你。', '雪窩一夜，冰下一頭，淵邊到天亮。', '手伸出來。……還軟。不行。', '大母說進，就進。我說了不算。'], warm: ['你的臉，冰部記得。', '進吧。火在左邊。', '朔說你拉得穩。朔不誇人。'] }),
    p('hyn_priest', '祀者・寒衣', 'herb', 'f', 'quiet', { n: '寒衣', look: L.sisi({ fem: 1, wrinkle: 1, hand: 'staff' }), pos: [52, 24], bed: [51, 26], sleep: [1, 6], sched: [[6, 52, 24, 1]],
      lines: ['寒淵底下連著北海。', '冰部不冷。底下那位分了一口氣。', '夜裡別一個人站在岸邊。', '淵裡有人叫你，別應。不是人。', '供品是魚和鹽。底下那位不吃銀子。', '卓渭那孩子，腳還怕冰。', '鮨魚吃了，心不亂。夜裡聽聲音的人要吃。'], warm: ['你在岸邊站過一夜，底下那位記得。', '大母問起過你。', '赤腳站一會兒吧。冰不咬自己人。'] }),
    p('hyn_priest2', '年輕的祀者', 'herb', 'm', 'timid', { n: '卓渭', look: L.sisi({ hair: '#2a2420', head: 'short', build: 'thin', hand: 'bowl' }), pos: [53, 25], bed: [57, 27], sleep: [22, 5], sched: [[5, 53, 25, 1], [11, 50, 40, 2], [13, 53, 25, 1]],
      lines: ['赤腳？冰不咬我們。……還是有點咬。', '供品要送到淵東的供冰台。', '寒衣說我腳還怕冰。我在練。', '淵邊的聲音，我、我還沒聽過。'], warm: ['你的腳也凍紅了。跟我一樣。', '寒衣其實誇過你。小聲誇的。'] })
  ];
})();
for (const d of HYN_NPCS) { DEF[d.id] = d; AFF_GIFT[d.id] = GIFT_JOB[d.job] || GIFT_JOB.drifter; }
// 地方色（look_who.js）：海獸皮的灰褐、白毛、祀者的灰白
LW_REG.hanyuan = { c: ['#5a5a52', '#6a6458', '#8a7a62', '#6a7480', '#c8d4dc'], p: ['#3a3830', '#3a3a40', '#a8b4bc'], y: ['#eef2f4', '#5a5a52', '#2e6a9a'], h: ['furcap', 'hood'], b: ['furcoat'], paint: ['#eef2f4'] };
LW_REG.hyn_cave = LW_REG.hanyuan;

/* ---------- 店（天星收貨棧收銀子；冰部只換東西） ---------- */
SHOPS.hyn_star = { n: '天星收貨棧', buys: ['beast'], stock: [['hyn_fat', 4, 10], ['hyn_urchin', 6, 5], ['hyn_stone', 2, 24], ['hyn_hide', 1, 34], ['bread', 6, 2], ['wood', 8, 3], ['tinder', 4, 3], ['pot_hp', 2, 8]] };
SHOPS.hyn_star.stock = SHOPS.hyn_star.stock.filter(r => ITEMS[r[0]]); SHOP_CASH.hyn_star = 160;
// 以物易物：[[交的, 幾件]…], 換到的, 幾件, 誰換, 交情（0 生人、1 有交情、2 自己人）, 要白紋骨牌
const HYN_TRADE = [
  [[['dh_zun', 3]], 'hyn_fat', 1, 'hyn_barter', 0], [[['wood', 4]], 'hyn_urchin', 2, 'hyn_barter', 0], [[['ration', 2]], 'hyn_fat', 1, 'hyn_barter', 0], [[['dh_pelt', 1]], 'hyn_urchin', 3, 'hyn_barter', 0],
  [[['hyn_hide', 1], ['hyn_fat', 1]], 'hyn_lamp', 1, 'hyn_campw', 1], [[['hyn_stone', 2]], 'dh_bone', 1, 'hyn_campw', 1],
  [[['hyn_hide', 1], ['hyn_stone', 1]], 'hyn_spear', 1, 'hyn_smith', 2, 1], [[['hyn_hide', 3], ['hyn_fat', 2]], 'hyn_coat', 1, 'hyn_smith', 2, 1]
].filter(r => r[0].every(([i]) => ITEMS[i]) && ITEMS[r[1]]);
const hynTradeTxt = (r) => r[0].map(([i, n]) => `${ITEMS[i].n} ×${n}`).join('、');
function hynTradeWhy(i) {
  const r = HYN_TRADE[i];
  if (hynTier() < r[4]) return ['生人', '要有交情', '要過冰試'][r[4]];
  if (r[5] && !countItem('hyn_token')) return '要大母給的白紋骨牌';
  const miss = r[0].filter(([id, n]) => countItem(id) < n); return miss.length ? `身上 ${miss.map(([id, n]) => `${ITEMS[id].n} ${countItem(id)}／${n}`).join('、')}` : '';
}
function hynBarter(i) {
  const r = HYN_TRADE[i], why = hynTradeWhy(i); if (why) { log(`換不了：${why}。`, 'bad'); return '「……不夠。」'; }
  for (const [id, n] of r[0]) takeItems(id, n); addItem(r[1], r[2]);
  log(`你拿${hynTradeTxt(r)}換了 ${r[2]} 個${ITEMS[r[1]].n}。`, 'good'); UI.float(P.x, P.y, ITEMS[r[1]].n + ' +' + r[2], '#bfe2f0');
  const s = hynS(); if (s.trade < 4) { s.trade++; facRep('beihai', 1, '換了東西'); }
  UI.refresh(); return pick(['「好。」', '「換。」', '「公道。」']);
}
const hynTradeOpts = (who) => HYN_TRADE.map((r, i) => [r, i]).filter(([r]) => r[3] === who).map(([r, i]) => { const why = hynTradeWhy(i); return { act: 'hyn_t' + i, label: `${hynTradeTxt(r)} 換 ${ITEMS[r[1]].n}${r[2] > 1 ? ' ×' + r[2] : ''}`, extra: why || '換', dis: !!why }; });

/* ---------- 冷：野外最冷；村裡、營帳邊擋風；屋裡挨著火塘回暖；雪窩裡背風 ---------- */
const hynNear = (r, kinds) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const x = P.x + dx, y = P.y + dy; if (inb(x, y) && kinds.includes(OB[K(x, y)])) return true; } return false; };
{ const C0 = coldRate; coldRate = function () {
  let r = C0(); if (!hynHere()) return r;
  if (exposure() === 'indoor') return hynNear(3, [O.DH_HEARTH]) ? Math.min(r, HYN.hearthIn) : r;
  if (hynNear(2, [O.DH_HEARTH, O.HYN_FATPOT])) r = Math.min(r, HYN.hearthOut);
  if (P._hynDen) r = Math.max(COLD.OUT_FLOOR, r - HYN.den);
  return r;
}; }

/* ---------- 走路：黑水碰不得；生人進不了營帳 ---------- */
{ const tm0 = tryMove; tryMove = function (dx, dy, atk) {
  if (hynHere() && !S.over && !atk) {
    const x = P.x + dx, y = P.y + dy;
    if (inb(x, y) && GR[K(x, y)] === G.DEEP && !entAt(x, y)) { P.face = [dx, dy]; hynTouchWater(); return false; }
    if (inb(x, y) && hynInCamp(x, y) && !hynInCamp(P.x, P.y) && hynTier() < 1 && !entAt(x, y)) {
      const g = S.ents.find(e => e.def === 'hyn_guard' && !e.dead && mdist(e, P) <= 10);
      if (g) say(g, hynTier() < 0 ? '滾。' : '外人。止步。');
      log(hynTier() < 0 ? '冰部的人不讓你進營帳了。' : `冰部營帳：生人不能進。要有交情（北海冰部聲望 ${HYN.regular}），或給守營門的人一份像樣的見面禮。`, 'bad'); UI.stopAuto(); return false;
    }
  }
  return tm0(dx, dy, atk);
}; }
function hynTouchWater() {
  if (fishRod()) log('你把竿子往黑水裡一放，線像被什麼一把攥住，直往下墜。你趕緊鬆了手——竿子沒丟，線斷了。寒淵釣不得。', 'bad');
  else log('黑水冒著白氣，看不見底。手一伸過去，指尖就麻了。這水碰不得。', 'bad');
  UI.stopAuto(); UI.refresh();
}

/* ---------- 寒淵邊：待久了疲累、聽見聲音 ---------- */
const HYN_VOICES = ['水底下有人喊你的名字。很輕，像隔著一層冰。', '你聽見有人在笑，就在你背後的水裡。回頭，只有白氣。', '「……過來……下面不冷……」', '水裡一個聲音在數數，數到一半停了，像在等你接下去。'];
function hynShoreTick() {
  const s = hynS(); let near = false;
  for (let dy = -HYN.shore; dy <= HYN.shore && !near; dy++) for (let dx = -HYN.shore; dx <= HYN.shore; dx++) { const x = P.x + dx, y = P.y + dy; if (inb(x, y) && GR[K(x, y)] === G.DEEP) { near = true; break; } }
  if (!near) { s.near = Math.max(0, s.near - 2); return; }
  s.near += 2; if (s.near < HYN.voiceMins) return;
  s.near = 0; s.voice++; P.fat = clamp(P.fat + HYN.voiceFat, 0, 100);
  log(HYN_VOICES[(s.voice - 1) % HYN_VOICES.length] + `（疲累 +${HYN.voiceFat}）`, 'bad'); UI.emote(P, '?'); loreAdd('c_hyn_voice', '寒淵邊');
}

/* ---------- 冰下獵：撞冰洞，下餌、等，拉上來的是什麼說不準 ---------- */
const HYN_BAIT = ['hyn_fat', 'dh_zun', 'fish_small', 'bait_meat', 'meat'];
const HYN_CATCH = [['dh_zun', 30], ['dh_huang', 15], ['hyn_seal', 30], ['hyn_urchin', 10], ['thing', 15]];
Object.assign(FISH_KINDS, { hyn_seal: { w: 0, xp: 12, big: { d: 5, r: 6, dash: 0.45 }, ok: () => false }, hyn_urchin: { w: 0, xp: 3, ok: () => false } });
const hynHoleLeft = (k) => { const u = hynS().used[k]; return HYN.per - (u && u[0] === gday() ? u[1] : 0); };
const hynBait = () => HYN_BAIT.find(id => ITEMS[id] && countItem(id)) || null;
function hynHoleWhy(k) {
  if (hynTier() < 1) return `冰部的獵場・要有交情（北海冰部聲望 ${HYN.regular}）`;
  if (hynHoleLeft(k) <= 0) return '這個洞今天驚過了・明天再來';
  if (!hynBait()) return '要餌：鯨脂、冰鱒、小雜魚或肉';
  return '';
}
function hynHoleUse(k) {
  const why = hynHoleWhy(k); if (why) return log(needLine('冰下獵', why), 'bad');
  actRing(HYN.wait, '下餌、等', () => hynHunt(k));
}
function hynHunt(k) {
  if (!passTime(HYN.wait, { fat: 2 })) return;
  const bait = hynBait(); if (!bait) return; takeItems(bait, 1);
  const u = hynS().used; u[k] = [gday(), (u[k] && u[k][0] === gday() ? u[k][1] : 0) + 1]; OVAR[k] = 1;
  const id = hynF('catch') || pickWt(HYN_CATCH);
  if (id === 'thing') return hynThing(k);
  log('繩子一沉，冰洞裡的水翻起來——有東西咬了。', 'good');
  if (FISH_KINDS[id] && FISH_KINDS[id].big) fishFight(id, null); else fishLand(id, null);
}
// 拉上來的不是魚：淵影從冰洞裡爬出來
function hynThing(k) {
  const x = k % MW, y = (k / MW) | 0, sp = DIRS.map(([dx, dy]) => [x + dx, y + dy]).find(([a, b]) => passable(a, b) && !entAt(a, b) && !(a === P.x && b === P.y));
  log('繩子越拉越沉，拉上來的不是魚——是一隻手，黑的，濕的，抓著繩子往上爬。', 'bad'); edgeFlash('rgba(20,40,60,.6)'); UI.stopAuto();
  if (sp) { const e = spawnFoe('hyn_yuan', sp[0], sp[1]); alertFoe(e, false); }
  loreAdd('c_hyn_yuanying', '冰下獵'); UI.refresh();
}
// 海獸：就地剝皮割脂；冰試、獵頭的差事記上
{ const fl0 = fishLand; fishLand = function (id, sp) {
  fl0(id, sp); if (id !== 'hyn_seal') return;
  takeItems('hyn_seal', countItem('hyn_seal')); addItem('hyn_hide', 1); addItem('hyn_fat', 2); if (ITEMS.bsx_shourou) addItem('bsx_shourou', 2);
  log(`你在冰上把海獸剝了：一張海獸皮、兩塊鯨脂${ITEMS.bsx_shourou ? '、兩塊海獸肉' : ''}。`, 'good');
  const s = hynS(); if (s.trial && s.trial.st === 'on' && !s.trial.hunt) { s.trial.hunt = 1; log('冰試：從冰下獵回一頭東西——成了。', 'good'); }
  if (s.q1 && s.q1.st === 'on') s.q1.got = 1;
  UI.refresh();
}; }
// 海獸掙斷了線：把你拖到冰邊，半身濕透
{ const ft0 = fishTurn; fishTurn = function (p, ch) {
  ft0(p, ch); const F = p.F;
  if (F && F.id === 'hyn_seal' && F.end === 'snap' && !F.hynHurt) { F.hynHurt = 1; P.cold = clamp((P.cold || 0) + 15, 0, 100); P.hp = Math.max(1, P.hp - 6); log('海獸一頭扎回水裡，把你拖到冰邊，半邊身子都濕了。寒意 +15、生命 −6。', 'bad'); }
}; }
Object.assign(ODEF[O.HYN_HOLE], {
  use(x, y, k) { hynHoleUse(k); },
  hint(k) { const why = hynHoleWhy(k); return { how: '撞上去', act: '冰下獵', t: why ? '' : HYN.wait + ' 分', st: why || `今天還能下 ${hynHoleLeft(k)} 回`, off: !!why }; }
});

/* ---------- 冰試：雪窩過一夜、冰下獵一頭、淵邊站到天亮 ---------- */
const hynTrial = () => { const t = hynS().trial; return t && t.st === 'on' ? t : null; };
const hynNightOk = () => { const h = hour(); return h >= 19 || h < 3; };
function hynDenUse() {
  const t = hynTrial();
  if (!t) return UI.info('雪窩', '冰部的人在雪堆裡掏出的窩，背風，躺得下一個人。冰試的第一件事：在這裡躺一夜，不生火。');
  if (t.night) return UI.info('雪窩', '你在這裡熬過一夜了。');
  if (!hynNightOk()) return UI.info('雪窩', '天黑了再來（晚上七點以後）。躺到天亮，不生火。');
  UI.choice('雪窩', '躺進去，到天亮不出來、不生火。冷，會很冷。身上穿暖一點、肚子填飽。', [['躺下（到天亮）', hynDenNight], ['算了']]);
}
function hynDenNight() {
  const t = hynTrial(); if (!t) return;
  const end = S.t - S.t % 1440 + 360 + (S.t % 1440 >= 360 ? 1440 : 0);
  log('你縮進雪窩，把領口拉緊。風聲一下子遠了，冷一點一點往骨頭裡鑽。', 'sys');
  P._hynDen = 1; let ok; try { ok = passTime(end - S.t, {}); } finally { P._hynDen = 0; }
  if (!ok || S.over) { if (!S.over) log('你被驚醒，爬出了雪窩。這一夜不算。', 'bad'); return; }
  t.night = 1; log('天亮了。你從雪窩裡爬出來，手腳僵得像別人的。冰試：雪窩過一夜——成了。', 'good'); UI.refresh();
}
let HYN_VIG = null;   // 淵邊守夜的畫面：{ t0, st 第幾段 }
const HYN_VIG_T = [
  ['白氣散開了一塊。黑水鼓起來，浮上一隻眼睛——比屋子還大，沒有眼皮。它看著你。', [['站著，看回去', 1], ['閉上眼，站著', 1], ['往後退', 0]]],
  ['水底下有人喊你的名字。是你認得的聲音，一聲比一聲近。', [['不應，站著', 1], ['應一聲', -1], ['往後退', 0]]],
  ['那東西往岸邊靠過來，冰在你腳下喀喀地響。它的眼睛裡映著你。', [['站到天亮', 2], ['往後退', 0]]]
];
function hynVigilUse() {
  const t = hynTrial();
  if (!t) return UI.info('淵邊的冰石', '冰石上被人站出兩個腳窩，正對著寒淵。冰試的最後一件事：夜裡站在這裡，到天亮不退。');
  if (t.vigil) return UI.info('淵邊的冰石', '你在這裡站過一夜了。');
  if (!(hour() >= 21 || hour() < 3)) return UI.info('淵邊的冰石', '要等夜深（晚上九點以後）。');
  P.x = HYN_VIGIL[0]; P.y = HYN_VIGIL[1] + 1; P._path = null; P.face = [0, -1];
  log('你踩進冰石上的腳窩，面對寒淵站好。白氣一團一團從黑水上冒起來。', 'sys'); hynVigil(0);
}
function hynVigil(st) {
  HYN_VIG = { t0: performance.now(), st }; const [txt, opts] = HYN_VIG_T[st];
  UI.choice(`淵邊守夜・${st + 1}／3`, txt, opts.map(([lb, r]) => [lb, () => hynVigilPick(st, r)]));
}
function hynVigilPick(st, r) {
  const t = hynTrial(); if (!t) { HYN_VIG = null; return; }
  if (r <= 0) {
    HYN_VIG = null; P.cold = clamp((P.cold || 0) + 15, 0, 100);
    log(r < 0 ? '你一開口，腳就往水邊走了一步——年輕的祀者從後面一把拽住你：「不能應！」' : '你退了一步，又一步。水面平了，那東西沉下去了。祀者過來扶住你：「明晚再來。」', 'bad');
    UI.refresh(); return;
  }
  if (r === 1) { passTime(60, { safe: 1 }); if (!S.over) hynVigil(st + 1); return; }
  const end = S.t - S.t % 1440 + 360 + (S.t % 1440 >= 360 ? 1440 : 0); passTime(end - S.t, { safe: 1 });
  HYN_VIG = null; if (S.over) return;
  t.vigil = 1; loreAdd('c_hyn_eye', '淵邊守夜'); log('天邊發白，那隻眼睛閉上似的沉了下去。冰試：淵邊站到天亮——成了。', 'good'); UI.refresh();
}
function hynTrialLine() {
  const s = hynS(), t = s.trial;
  if (s.member) return '「你是冰部的人了。進去。大母在裡頭。」';
  if (hynTier() < 1 || repOf('beihai') < HYN.trialRep) return `「冰試不給生人。」（要北海冰部聲望 ${HYN.trialRep}，現在 ${Math.floor(repOf('beihai'))}）`;
  if (!t) { s.trial = { st: 'on', night: 0, hunt: 0, vigil: 0 }; log('接了冰試：雪窩過一夜（不生火）、冰下獵回一頭海獸、夜裡在淵邊的冰石上站到天亮。', 'sys'); UI.refresh(); return '「三件事。雪窩躺一夜，不生火。冰下拉一頭海獸。淵邊站到天亮，不退。」'; }
  if (!(t.night && t.hunt && t.vigil)) return `「還差${[!t.night && '雪窩', !t.hunt && '冰下獵', !t.vigil && '淵邊'].filter(Boolean).join('、')}。」`;
  t.st = 'done'; s.member = 1; facRep('beihai', 5, '過了冰試'); log('守窟人用骨矛在冰上敲了三下。你過了冰試，算半個冰部的人：冰窟進得去了。', 'good'); UI.refresh();
  return '「淵看過你了。進去吧。讓大母給你畫白紋。」';
}

/* ---------- 差事：冰下獵（獵頭）、要回鯨脂橇（獵頭，玄武記仇）、送供品（祀者） ---------- */
function hynQ1() {
  const s = hynS(), q = s.q1;
  if (hynTier() < 1) return '「外人。不帶。」';
  if (!q || (q.st === 'done' && q.d < day())) { s.q1 = { st: 'on', got: 0 }; return `「冰部漁場。鑿好的洞，下餌，等。拉上一頭海獸來。」（冰部漁場在淵東岸，要帶餌）`; }
  if (q.st === 'done') return '「今天夠了。」';
  if (!q.got) return '「海獸。還沒有。」';
  q.st = 'done'; q.d = day(); facRep('beihai', q.n ? 1 : 3, '跟獵頭冰下獵'); q.n = (q.n || 0) + 1; addItem('hyn_urchin', 2); UI.refresh();
  return '「好手。」他丟給你兩顆凍海膽。';
}
function hynQ2() {
  const s = hynS(), q = s.q2;
  if (hynTier() < 1) return '「外人。不說。」';
  if (!q) { s.q2 = { st: 'on' }; return '「玄武在東關扣了我們一架鯨脂橇。就擺在木欄邊。拿回來。」（鎮北城東門外往寒淵的路上，玄武會記仇）'; }
  if (q.st === 'done') return '「橇回來了。北海記得你。」';
  if (!countItem('hyn_cargo')) return '「橇在東關。鎮北城東邊。」';
  takeItems('hyn_cargo', 1); q.st = 'done'; facRep('beihai', 4, '要回了鯨脂橇'); addItem('hyn_fat', 2); UI.refresh();
  return '「好。」他把一桶的蓋子撬開，挖兩塊脂給你。';
}
function hynQ3() {
  const s = hynS(), q = s.q3;
  if (!q) { s.q3 = { st: 'on' }; addItem('hyn_offer', 1); UI.refresh(); return '「淵東的岸上有一座供冰台。這碗供品送過去，擺在石圈當中。別回頭看水。」'; }
  if (q.st === 'on') return countItem('hyn_offer') ? '「淵東的供冰台。石圈當中。」' : '「供品丟了？」她又遞給你一碗。' + (addItem('hyn_offer', 1), '');
  if (q.st === 'placed') {
    q.st = 'done'; addItem('hyn_stone', 2); facRep('beihai', 1, '替祀者送供品'); loreAdd('c_hyn_yuan', '祀者'); UI.refresh();
    return '「北海收下了。」她從袖子裡摸出兩塊黑石給你。「淵給的。」';
  }
  return '「北海記得你。」';
}
function hynOfferUse(k) {
  const q = hynS().q3;
  if (q && q.st === 'on' && countItem('hyn_offer')) {
    return actRing(10, '擺供品', () => { if (!passTime(10, { safe: 1 })) return; takeItems('hyn_offer', 1); q.st = 'placed'; OVAR[k] = 1; log('你把石碗擺在石圈當中。背後的水響了一聲。你沒回頭。回去跟祀者說。', 'good'); UI.refresh(); });
  }
  UI.info('供冰台', (OVAR[k] | 0) ? '石圈當中擺著一隻石碗，碗裡的魚凍得發亮。' : '冰上一圈小黑石。祀者每隔幾天來擺一碗供品。');
}
// 見面禮：一件像樣的貴重東西（送禮值 6 以上）
const hynGiftItem = () => { const it = P.inv.find(i => ITEMS[i.id] && (ITEMS[i.id].gift || 0) >= 6 && ITEMS[i.id].t === 'valuable'); return it ? it.id : null; };
function hynGift() {
  if (hynTier() >= 1) return '「你有交情。進。」';
  const id = hynGiftItem(); if (!id) return '「空手。」（帶一件像樣的貴重東西來：骨雕、黑石硯、寒淵黑石之類）';
  takeItems(id, 1); facRep('beihai', Math.max(1, HYN.regular - repOf('beihai')), `見面禮：${ITEMS[id].n}`); UI.refresh();
  return `他把${ITEMS[id].n}翻過來看了看，收進懷裡，側身讓開。「進。」`;
}
const HYN_RULES = '「冰部的規矩：一、不收銀子，拿東西換。二、生人到蔓聯村為止；有交情、或帶了見面禮，進營帳。三、過了冰試，才進冰窟。四、寒淵的水不能碰，淵邊的聲音不能應。」';

/* ---------- 對話：頭上的按鈕（圖上的人；冰窟裡的人走 lair_sf.js） ---------- */
Object.assign(HB, { hyn_rules: ['ui_rumor', '問規矩'], hyn_gift: ['dh_bone', '見面禮'], hyn_q1: ['ui_quest', '冰下獵'], hyn_q2: ['ui_quest', '鯨脂橇'], hyn_q3: ['ui_quest', '供品'], hyn_trial: ['hyn_token', '冰試'],
  hyn_ask: ['ui_rumor', '問寒淵'], hyn_mark: ['hyn_token', '白紋'], hyn_ask2: ['ui_rumor', '問北海'], hyn_deep: ['hyn_stone', '深層'], hyn_food: ['hyn_urchin', '領口糧'] });
HYN_TRADE.forEach((r, i) => { HB['hyn_t' + i] = [r[1], '換'] ; });
{ const to0 = talkOpts; talkOpts = function (e, sub, atk) {
  const o = to0(e, sub, atk); if (sub || e.k !== 'npc' || e.st === 's' || !/^hyn_/.test(e.def) || DEF[e.def].sfl) return o;
  const i0 = o.findIndex(x => x.act === 'gift' || x.act === 'crime'), at = i0 < 0 ? o.length : i0, add = (x) => o.splice(at, 0, x), s = hynS(), tr = hynTier(), rep = Math.floor(repOf('beihai'));
  if (tr < 0) return o;
  if (e.def === 'hyn_guard') { add({ act: 'hyn_rules', label: '問規矩', extra: '營帳・冰窟' }); if (tr < 1) add({ act: 'hyn_gift', label: '送見面禮', extra: hynGiftItem() ? ITEMS[hynGiftItem()].n : '要一件像樣的貴重東西', dis: !hynGiftItem() }); }
  if (e.def === 'hyn_barter' || e.def === 'hyn_campw') hynTradeOpts(e.def).forEach(add);
  if (e.def === 'hyn_hunter') {
    const q = s.q1; add({ act: 'hyn_q1', label: q && q.st === 'on' ? (q.got ? '回報：拉上一頭海獸' : '冰下獵') : '跟獵頭冰下獵', extra: q && q.st === 'on' ? (q.got ? '交差' : '冰部漁場・帶餌') : q && q.d === day() ? '明天再來' : '拉一頭海獸', dis: !!(q && q.st === 'done' && q.d === day()) });
    if (!s.q2 || s.q2.st !== 'done') add({ act: 'hyn_q2', label: !s.q2 ? '有什麼事' : countItem('hyn_cargo') ? '交還鯨脂桶' : '要回鯨脂橇', extra: !s.q2 ? '玄武扣了東西・玄武會記仇' : countItem('hyn_cargo') ? '北海冰部 +4' : '鎮北城東關的木欄邊' });
  }
  if (e.def === 'hyn_keeper') { add({ act: 'hyn_rules', label: '問規矩', extra: '冰窟' }); add({ act: 'hyn_trial', label: s.member ? '冰試' : s.trial ? '回報冰試' : '求冰試', extra: s.member ? '過了' : s.trial ? `雪窩 ${s.trial.night ? '✓' : '—'}・冰下獵 ${s.trial.hunt ? '✓' : '—'}・淵邊 ${s.trial.vigil ? '✓' : '—'}` : rep < HYN.trialRep ? `聲望 ${HYN.trialRep}（現在 ${rep}）` : '三件事', dis: !!s.member || (!s.trial && rep < HYN.trialRep) }); }
  if (e.def === 'hyn_priest') { add({ act: 'hyn_ask', label: '問寒淵', extra: '祀者的話' }); if (!s.q3 || s.q3.st !== 'done') add({ act: 'hyn_q3', label: !s.q3 ? '幫得上忙嗎' : s.q3.st === 'placed' ? '回報：供品擺好了' : '送供品', extra: !s.q3 ? '送一碗供品' : s.q3.st === 'placed' ? '交差' : '淵東的供冰台' }); }
  if (e.def === 'hyn_priest2') add({ act: 'hyn_ask', label: '問寒淵', extra: '祀者的話' });
  return o;
}; }
{ const ip0 = interactPanel; interactPanel = function (e, line) {
  ip0(e, line); if (!HEAD || HEAD.e !== e || !HEAD.on || !/^hyn_/.test(e.def) || DEF[e.def].sfl) return;
  const H = HEAD.on, done = function (s) { if (HEAD === this) this.line = s; };
  H.hyn_rules = function () { done.call(this, HYN_RULES); };
  H.hyn_gift = function () { done.call(this, hynGift()); };
  H.hyn_q1 = function () { done.call(this, hynQ1()); };
  H.hyn_q2 = function () { done.call(this, hynQ2()); };
  H.hyn_q3 = function () { done.call(this, hynQ3()); };
  H.hyn_trial = function () { done.call(this, hynTrialLine()); };
  H.hyn_ask = function () { loreAdd('c_hyn_yuan', '祀者'); done.call(this, pick(['「淵底下連著北海。北海神禺彊吐一口氣，這裡就冒一團白。」', '「水不結冰，是因為底下有東西在呼吸。」', '「岸邊聽見人喊你，別應。應了，你就是它的了。」', '「東邊那道裂口，冰部不讓看。我們也不看。」'])); };
  HYN_TRADE.forEach((r, i) => { H['hyn_t' + i] = function () { done.call(this, hynBarter(i)); }; });
}; }
// 火塘屋：五兩，挨著火塘睡到天亮
{ const L0 = fzLodge; fzLodge = function (e) {
  if (e.def !== 'hyn_host') return L0(e);
  const c = lodgeCost(HYN.lodge); if (P.gold < c) { log('銀兩不足。', 'bad'); return false; }
  P.gold -= c; P.x = 22; P.y = 61; P._path = null; log(`你付了 ${c} 兩，在火塘邊的獸皮上躺下。火劈啪響，外頭的風像在敲門。`, 'sys'); sleepUntilMorning({ bunk: 1 }); return true;
}; }

/* ---------- 物件 ---------- */
const hynInfo = (act, st) => ({ how: '撞上去', act, t: '', st: st || '', off: false });
Object.assign(ODEF[O.HYN_DEN], { use() { hynDenUse(); }, hint() { const t = hynTrial(); return hynInfo(t && !t.night ? '躺一夜' : '看', t ? (t.night ? '過了' : '冰試・晚上七點以後') : ''); } });
Object.assign(ODEF[O.HYN_VIGIL], { use() { hynVigilUse(); }, hint() { const t = hynTrial(); return hynInfo(t && !t.vigil ? '站上去' : '看', t ? (t.vigil ? '過了' : '冰試・晚上九點以後') : ''); } });
Object.assign(ODEF[O.HYN_OFFER], { use(x, y, k) { hynOfferUse(k); }, hint() { const q = S.hyn && S.hyn.q3; return hynInfo(q && q.st === 'on' ? '擺供品' : '看', q && q.st === 'on' ? '祀者的差事' : ''); } });
Object.assign(ODEF[O.HYN_MOUTH], {
  use() { sflDoor('hyn'); },
  hint() { const s = S && S.sfl && S.sfl.hyn, tr = S ? hynTier() : 0; return { how: '撞上去', act: s && s.war ? '闖進去' : '進冰窟', t: '', st: s && s.war ? '翻臉了' : tr >= 2 ? '自己人' : '過了冰試才進', off: false }; }
});
const HYN_READ = {
  [O.HYN_ALTAR]: ['寒淵祭壇', '冰磚砌的方壇，壇上一隻石碗，碗裡的魚凍成了冰。壇邊的冰被赤腳踩得發亮。'],
  [O.HYN_STATUE]: ['北海神像', '半身的冰雕，肩膀很寬，臉卻是一團磨不平的霧——不管從哪邊看，都看不清。祀者說，北海神的臉不給人看。'],
  [O.HYN_RIFT]: ['子神裂口', '冰面裂開一道黑口，往下看什麼也看不見，連自己的影子都照不出來。三根封樁拉著草繩，繩上掛著骨片。\n（封著。冰部的人不許人靠近。）']
};
for (const id in HYN_READ) Object.assign(ODEF[id], { use() { UI.info(HYN_READ[id][0], HYN_READ[id][1]); if (+id === O.HYN_RIFT) loreAdd('c_hyn_rift', '看了裂口'); if (+id === O.HYN_STATUE) loreAdd('c_hyn_yuan', '北海神像'); }, hint() { return hynInfo('看'); } });
for (const o of [O.HYN_CLIFF, O.HYN_BANNER, O.HYN_RIB, O.HYN_FATPOT, O.HYN_RACKS, O.HYN_PILLAR, O.HYN_ILAMP, O.HYN_STORE]) Object.assign(ODEF[o], { use() { UI.info(ODEF[o].n, ODEF[o].t || ODEF[o].n); }, hint() { return hynInfo('看'); } });
Object.assign(ODEF[O.HYN_FATPOT], { t: '石灶上一口大鐵鍋，鍋裡黃澄澄的鯨脂翻著泡，一股腥香。靠著它取暖。' });

/* ---------- 生成 ---------- */
function buildHanyuan() {
  GR = new Uint16Array(MW * MH).fill(G.HYN_SNOW); OB = new Uint16Array(MW * MH); ROAD = new Uint8Array(MW * MH); ZN = new Int16Array(MW * MH).fill(-1); BIN = new Int16Array(MW * MH).fill(-1);
  const put = (x, y, o, v) => { if (!inb(x, y)) return; const k = K(x, y); OB[k] = o; if (v !== undefined) OVAR[k] = v; };
  const wide = (x, y, o, n, v) => { put(x, y, o, v); for (let i = 1; i < (n || 2); i++) put(x + i, y, O.WIDE); };
  const gset = (x, y, g) => { if (inb(x, y)) GR[K(x, y)] = g; };
  const rect = (x0, y0, x1, y1, fn) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inb(x, y)) fn(x, y); };
  const road = (x, y) => { if (!inb(x, y)) return; gset(x, y, G.HYN_PACK); ROAD[K(x, y)] = 1; };
  const sign = (x, y, t) => { put(x, y, O.SIGN); SIGNS[K(x, y)] = t; };
  // 寒淵：岸以北是黑水，岸邊三格冰；淵上伸出一條冰舌（祭壇）；子神裂口一片冰
  for (let x = 0; x < MW; x++) { const s = hynShore(x); for (let y = 0; y < MH; y++) { if (y < s) gset(x, y, G.DEEP); else if (y < s + 3 + (h2(x, 1, 3982) < .4 ? 1 : 0)) gset(x, y, G.HYN_RIM); } }
  rect(48, 14, 60, 32, (x, y) => { if (((x - 54) / 4.6) ** 2 + ((y - 23) / 7.2) ** 2 < 1) gset(x, y, G.HYN_RIM); });
  rect(77, 34, 91, 40, (x, y) => { if (((x - 84) / 6) ** 2 + ((y - 37) / 2.6) ** 2 < 1) gset(x, y, G.HYN_RIM); });
  // 西邊：冰牆到這裡斷了（牆頂、牆面兩列），斷口一堆冰磚
  rect(0, 40, 12, 42, (x, y) => { if (x >= 5 && x <= 7) return; gset(x, y, G.DH_WALLTOP); put(x, y, y === 40 ? O.DH_WALLB : O.ZB_WALLF, y === 40 ? undefined : y - 41); });
  for (const [x, y, v] of [[5, 42, 0], [7, 41, 1], [13, 41, 0], [14, 42, 1], [15, 40, 0], [16, 42, 1]]) put(x, y, O.DH_ICEB, v);
  // 村：凍土；大路
  rect(16, 46, 52, 66, (x, y) => { if (vnoise(x / 4, y / 4, 3983) > .3) gset(x, y, G.HYN_SOIL); });
  rect(0, 55, 66, 57, road);   // 西口→村→營帳西門
  rect(49, 33, 50, 54, road);   // 村北→祭壇
  rect(52, 64, 97, 65, road); rect(51, 58, 52, 65, road); rect(96, 50, 97, 64, road); rect(90, 49, 99, 50, road);   // 村南繞過營帳→冰窟口
  rect(78, 34, 78, 45, road);   // 營帳北門→冰部漁場
  // 屋子
  for (const b of HYN_BLD) {
    const bi = BIDX[b.id], x1 = b.x + b.w - 1, y1 = b.y + b.h - 1;
    rect(b.x, b.y, x1, y1, (x, y) => { ZN[K(x, y)] = bi; BIN[K(x, y)] = bi; gset(x, y, b.floor); ROAD[K(x, y)] = 0; put(x, y, x === b.x || x === x1 || y === b.y || y === y1 ? b.wall : 0); });
    for (const [x, y, d] of b.doors) { put(x, y, O.DOOR); DOORS[K(x, y)] = Object.assign({ b: bi }, d); }
    for (const [x, y] of b.wins) put(x, y, O.WIN_S);
  }
  // 屋裡：火塘、床、架子
  put(21, 52, O.DH_HEARTH); put(27, 49, O.SHELF); put(27, 52, O.BED); put(21, 49, O.DH_RACK);
  put(32, 52, O.DH_HEARTH); put(32, 49, O.SHELF); put(37, 49, O.SHELF); put(37, 52, O.BED);
  put(25, 61, O.DH_HEARTH); for (const [x, y] of [[21, 59], [21, 63], [23, 63], [28, 63], [28, 59]]) put(x, y, O.BED);
  put(37, 60, O.HYN_FATPOT); put(33, 62, O.DH_VAT); put(38, 62, O.BED); put(33, 59, O.DH_VAT);
  put(46, 50, O.DH_HEARTH); put(42, 50, O.BED); put(42, 53, O.BED);
  put(43, 62, O.DH_HEARTH); put(47, 62, O.BED);
  // 村裡：曬魚架、曬皮架、路標、牌子
  put(17, 52, O.DH_RACK, 0); put(17, 60, O.DH_RACK, 1); put(50, 61, O.HYN_RACKS, 0); put(40, 66, O.HYN_RACKS, 1);
  for (const [x, y] of [[8, 54], [58, 54], [49, 44], [70, 66], [94, 62]]) put(x, y, O.DH_CAIRN);
  sign(3, 54, `「西口・冰牆東關外」\n冰牆到這裡斷了，再往北沒有牆。\n西：回鎮北城（約 ${HYN.hours} 個時辰，乾糧帶夠）\n東：蔓聯村、冰部營帳、冰窟`);
  sign(15, 54, '「蔓聯村」\n冰部跟外人換東西的地方。\n外人到這裡為止。往東是冰部營帳，要有交情。');
  sign(51, 34, '「寒淵」\n水不能碰。岸邊的聲音不能應。\n冰舌上是寒淵祭壇。\n—— 寒淵祀者');
  // 冰部營帳：冰磚圍一圈，三個門（西門、北門、東門）兩邊立鯨骨；獸皮圓帳、火塘、冰雕、旗、曬皮架
  const [cx0, cy0, cx1, cy1] = HYN_CAMP, gate = (x, y) => (x === cx0 && y >= 55 && y <= 57) || (y === cy0 && x >= 77 && x <= 79) || (x === cx1 && y >= 49 && y <= 51);
  rect(cx0, cy0, cx1, cy1, (x, y) => { if ((x === cx0 || x === cx1 || y === cy0 || y === cy1) && !gate(x, y)) put(x, y, O.DH_ICEB, (x + y) % 2); });
  for (const [x, y, v] of [[cx0, 54, 0], [cx0, 58, 1], [76, cy0, 0], [80, cy0, 1], [cx1, 48, 0], [cx1, 52, 1]]) put(x, y, O.HYN_RIB, v);
  for (const [x, y] of [[69, 50], [74, 49], [84, 49], [69, 60], [76, 60], [84, 60]]) wide(x, y, O.DH_YURT, 2, (x + y) % 2);
  put(78, 55, O.DH_HEARTH); put(73, 55, O.DH_CARVE, 0); put(83, 55, O.DH_CARVE, 1); put(78, 52, O.DH_CARVE, 2);
  put(68, 54, O.HYN_BANNER); put(88, 57, O.HYN_BANNER); put(77, 48, O.HYN_BANNER); put(87, 53, O.HYN_RACKS, 0); put(87, 55, O.HYN_RACKS, 1);
  sign(63, 54, '「冰部營帳」\n生人止步。有交情、或帶了見面禮的，進。\n—— 北海冰部');
  // 冰部漁場：冰下獵的冰洞；子神裂口；供冰台；寒淵祭壇、神像、淵邊的冰石
  for (const [x, y] of HYN_HOLES) put(x, y, O.HYN_HOLE, 0);
  wide(HYN_RIFT[0], HYN_RIFT[1], O.HYN_RIFT, 3);
  put(HYN_OFFER_AT[0], HYN_OFFER_AT[1], O.HYN_OFFER, S && S.hyn && S.hyn.q3 && S.hyn.q3.st !== 'on' ? 1 : 0);
  put(54, 17, O.HYN_STATUE); wide(53, 19, O.HYN_ALTAR, 2); put(HYN_VIGIL[0], HYN_VIGIL[1], O.HYN_VIGIL);
  // 冰原上的雪窩
  wide(HYN_DEN[0], HYN_DEN[1], O.HYN_DEN, 2);
  // 東邊的山與冰窟口
  rect(94, 33, MW - 1, 60, (x, y) => { if (((x - 108) / 12) ** 2 + ((y - 47) / 12) ** 2 < 1 && GR[K(x, y)] === G.HYN_SNOW && !(x >= 99 && x <= 105 && y >= 46 && y <= 52) && !ROAD[K(x, y)]) put(x, y, O.HYN_CLIFF, (h2(x, y, 3984) * 3) | 0); });
  rect(99, 46, 105, 52, (x, y) => { OB[K(x, y)] = 0; }); rect(97, 49, 104, 50, road); rect(101, 46, 103, 48, road);
  wide(HYN_MOUTH[0], HYN_MOUTH[1], O.HYN_MOUTH, 3); put(99, 46, O.HYN_BANNER); put(104, 47, O.HYN_ILAMP);
  // 雲杉、禿樹、黑石：冰原上稀稀落落，南邊與西邊多一點；村、營帳、路、窩周圍空著
  const busy = (x, y) => (x >= 14 && x <= 54 && y >= 44 && y <= 68) || (x >= 62 && x <= 92 && y >= 44 && y <= 64) || (x >= 54 && x <= 64 && y >= 66 && y <= 74) || (x >= 94 && y >= 33 && y <= 62);
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const k = K(x, y), r = h2(x, y, 3985); if (OB[k] || ROAD[k] || ZN[k] >= 0 || GR[k] !== G.HYN_SNOW) continue;
    if (x < 2 || x > MW - 3 || y === MH - 1) { if (Math.abs(y - 56) > 1) put(x, y, r < .55 ? O.DH_SPRUCE : O.DH_BROCK, (r * 7 | 0) % (r < .55 ? 2 : 3)); continue; }
    if (busy(x, y) || DIRS.some(([dx, dy]) => inb(x + dx, y + dy) && (ROAD[K(x + dx, y + dy)] || GR[K(x + dx, y + dy)] === G.HYN_RIM))) continue;
    const wood = y > 72 || (x < 14 && y > 44);
    if (wood) { if (r < .16) put(x, y, O.DH_SPRUCE, (r * 100 | 0) % 2); else if (r < .2) put(x, y, O.DH_BARE, (r * 100 | 0) % 2); }
    else if (r < .012) put(x, y, O.DH_SPRUCE, (r * 1000 | 0) % 2); else if (r < .03) put(x, y, O.DH_BROCK, (r * 1000 | 0) % 3);
  }
  const natural = (o) => o === O.DH_SPRUCE || o === O.DH_BARE || o === O.DH_BROCK;
  for (const l of HYN_LAIRS) { rect(l.x - 2, l.y - 2, l.x + 2, l.y + 2, (x, y) => { if (natural(OB[K(x, y)])) OB[K(x, y)] = 0; }); if (l.tr) put(...l.tr, O.TRACK); }
  for (const d of HYN_NPCS) for (const q of [d.pos].concat(d.sched.map(s => [s[1], s[2]]))) rect(q[0] - 1, q[1] - 1, q[0] + 1, q[1] + 1, (x, y) => { if (natural(OB[K(x, y)])) OB[K(x, y)] = 0; });
  exitPlace('hanyuan');
  placeNodes(HYN_ENTRY);
  LIGHTS.length = 0;
  for (let k = 0; k < MW * MH; k++) { const o = OB[k]; if (o && ODEF[o].l) LIGHTS.push({ x: k % MW, y: (k / MW) | 0, r: ODEF[o].l, o }); }
}
function hanyuanTick() {
  if (!S.shops.hyn_star) { S.shops.hyn_star = SHOPS.hyn_star.stock.map(([i, n]) => ({ id: i, n })); shopCash('hyn_star'); }
  hynS(); if (!P._away) hynShoreTick();
}

/* ---------- 畫面特效：極光、淵上的白氣、冰洞的水紋、守夜時淵裡浮上來的眼睛 ---------- */
function hynFx(now, x0, y0, x1, y1, na, post) {
  const at = (tx, ty) => [tx * 16 - camx, ty * 16 - camy];
  if (!post) {
    // 淵上的白氣：水面一團一團往上飄
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      if (!inb(tx, ty) || GR[K(tx, ty)] !== G.DEEP || h2(tx, ty, 3986) > .12) continue;
      const t = (now / 4200 + h2(tx, ty, 3987)) % 1, [sx, sy] = at(tx, ty);
      vg.fillStyle = `rgba(226,236,242,${(.28 * Math.sin(t * Math.PI)).toFixed(3)})`; vg.beginPath(); vg.ellipse(sx + 8 + Math.sin(t * 5 + tx) * 5, sy + 8 - t * 26, 6 + t * 8, 3 + t * 3, 0, 0, 7); vg.fill();
    }
    return;
  }
  // 極光：夜裡畫面上緣一條淡綠
  if (na > .25) {
    const a = Math.min(1, (na - .25) * 1.6);
    for (let b = 0; b < 3; b++) {
      const base = 30 + b * 22;
      for (let sx = 0; sx < VW; sx += 4) {
        const y = base + Math.sin(sx / 90 + now / 5200 + b * 1.7) * 16 + Math.sin(sx / 37 + now / 3100 + b) * 5, h = 28 + Math.sin(sx / 60 + now / 4000 + b) * 10;
        const g = vg.createLinearGradient(0, y - h, 0, y); g.addColorStop(0, 'rgba(90,255,170,0)'); g.addColorStop(1, `rgba(110,255,180,${(.16 * a * (b === 1 ? 1 : .6)).toFixed(3)})`);
        vg.fillStyle = g; vg.fillRect(sx, y - h, 4, h);
      }
    }
  }
  // 守夜：黑水鼓起來，一隻沒有眼皮的眼睛
  if (HYN_VIG) {
    const t = Math.min(1, (performance.now() - HYN_VIG.t0) / 2500), [sx, sy] = at(HYN_VIGIL[0], HYN_VIGIL[1] - 4), cx = sx + 8, cy = sy + 8 + (1 - t) * 30 - HYN_VIG.st * 10, r = 44 + HYN_VIG.st * 14;
    vg.fillStyle = `rgba(2,6,10,${(.45 * t).toFixed(3)})`; vg.fillRect(0, 0, VW, VH);
    vg.fillStyle = `rgba(16,34,44,${(.9 * t).toFixed(3)})`; vg.beginPath(); vg.ellipse(cx, cy + 8, r * 1.5, r * .55, 0, 0, 7); vg.fill();
    vg.fillStyle = `rgba(214,226,220,${(.92 * t).toFixed(3)})`; vg.beginPath(); vg.ellipse(cx, cy, r, r * .42, 0, 0, 7); vg.fill();
    const lk = Math.sin(now / 900) * r * .12;
    vg.fillStyle = `rgba(60,90,70,${t.toFixed(3)})`; vg.beginPath(); vg.arc(cx + lk, cy, r * .3, 0, 7); vg.fill();
    vg.fillStyle = `rgba(4,6,8,${t.toFixed(3)})`; vg.beginPath(); vg.ellipse(cx + lk, cy, r * .07, r * .27, 0, 0, 7); vg.fill();
    vg.fillStyle = `rgba(255,255,255,${(.7 * t).toFixed(3)})`; vg.fillRect(cx + lk - r * .14, cy - r * .16, 4, 3);
  }
}

/* ---------- 圖 ---------- */
MAPS.hanyuan = {
  out: 1, name: '寒淵', region: 'beishan', wx: 'hanyuan', entry: HYN_ENTRY, noWxTalk: 1,
  desc: `出了鎮北城的東關，沿著斷掉的冰牆往東走，約 ${HYN.hours} 個時辰到寒淵：北山的盡頭，一大片不結冰的黑水。北海冰部的地方——不收銀子，只認東西與本事。比鎮北城還冷，沒有厚皮衣撐不住。`,
  dawn: '天亮了。寒淵上的白氣還在冒，冰部營帳的火塘添了柴。',
  areas: HYN_AREAS, lairs: HYN_LAIRS, layout: HYN_LAYOUT, exits: [{ to: 'zhenbei', x: 0, y: 56, hours: HYN.hours }],
  marks: [['冰窟', 102, 42]],
  spec: ['hyn_coat', 'hyn_fat', 'hyn_stone', 'hyn_lamp', 'hyn_spear', 'hyn_urchin'],
  get cold() { const a = P && areaAt(P.x, P.y); return a && (a[0] === '蔓聯村' || a[0] === '冰部營帳') ? HYN.coldIn : HYN.cold; },
  ground: hynGround, fx: hynFx, tick: hanyuanTick, build: buildHanyuan,
  init() {
    const s = hynS(); for (const d of HYN_NPCS) { const e = mkNpc(d); S.ents.push(e); refreshBag(e); }
    if (!s.arrived) { s.arrived = 1; const bb = S.dh && S.dh.bb; if (bb > 0) facRep('beihai', Math.min(4, bb), '單狐那邊的冰部捎了話'); }
    hanyuanTick(); beastInit();
  }
};
// 大地圖：凍土屋不一間一間標名字
{ const bm0 = bigMapURL; bigMapURL = function () {
  const hid = HYN_BLD.filter(b => b.house), n0 = hid.map(b => b.n);
  if (mapId() === 'hanyuan') hid.forEach(b => { b.n = ''; });
  try { return bm0(); } finally { hid.forEach((b, i) => { b.n = n0[i]; }); }
}; }

/* ---------- 冰窟（室內圖 hyn_cave，lair_sf.js 的框架）：大廳、議事冰台、冰室、工坊；冰階下去是深層 ---------- */
const HYN_CAVE_NPCS = [
  { id: 'hyn_mother', n: '大母・禺姜', role: '北海冰部的大母', job: 'herb', temper: 'proud', lvl: 14, look: HYN_LOOK.bb({ fem: 1, head: 'long', hat: undefined, hair: '#e8eef2', wrinkle: 1, hand: 'staff', build: 'tall', cloth: '#e8e4d8', trim: '#5a5a52' }),
    pos: [30, 19], bed: [34, 18], sleep: [22, 5], sched: [[5, 30, 19, 1], [12, 30, 28, 2], [14, 30, 19, 1]], lines: ['北海不急。', '冰會說話。聽得懂的，才是冰部的人。', '玄武守牆。我們守淵。', '禺彊吐一口氣，冰部醒一冬。', '朔是好獵人。話少，眼睛多。', '寒莓凍，要凍三夜才好吃。'], warm: ['坐近一點。冰不咬你了。', '你身上有淵邊的氣味。好。', '骨老說你的衣裳快好了。'] },
  { id: 'hyn_smith', n: '骨老', role: '冰部的冰匠', job: 'trader', temper: 'quiet', lvl: 8, look: HYN_LOOK.bb({ head: 'bald', hat: undefined, hand: 'hammer', build: 'stout', beardStyle: 'long' }),
    pos: [51, 30], bed: [54, 33], sleep: [21, 5], sched: [[5, 51, 30, 1]], lines: ['皮三張，脂兩塊，一件衣。', '骨頭比鐵聽話。', '銀子？融了也不暖。', '樺樹茸燒的火，不冒煙，骨不裂。'], warm: ['你的衣裳，針腳我多縫了一道。', '骨頭裡有聲音。你聽。'] },
  { id: 'hyn_store', n: '阿洄', role: '冰室的守糧人', job: 'hunter', temper: 'mild', lvl: 6, look: HYN_LOOK.bb({ head: 'band', hat: undefined, hand: 'bowl', build: 'thin' }),
    pos: [10, 31], bed: [12, 33], sleep: [21, 5], sched: [[5, 10, 31, 1]], lines: ['一冬的口糧，都在這裡。', '自己人，一天一份。', '海獸肉一百二十塊，鯨脂八十。我天天數。', '冰室不能點火。點了，肉就醒了。'], warm: ['今天的海膽大，給你挑一顆。', '朔每回打獵回來，先來我這兒。'] }
];
for (const d of HYN_CAVE_NPCS) { DEF[d.id] = Object.assign({ map: 'hyn_cave', sfl: 'hyn', brave: 1, foe: 'hyn_warrior', per: 5, lookAsIs: 1 }, d); AFF_GIFT[d.id] = GIFT_JOB[d.job] || GIFT_JOB.drifter; }
const HYN_IN = [29, 41], HYN_DEEP_IN = [53, 6], HYN_DEEP_UP = [54, 5], HYN_STAIR_AT = [50, 13];
SFL.hyn = {
  n: '冰窟', fac: 'beihai', map: 'hyn_cave', out: ['hanyuan', HYN_OUT[0], HYN_OUT[1]], inside: HYN_IN, lore: 'c_sfl_hyn',
  t: {
    near: '山腹上一道藍冰的拱門，冷光從裡頭透出來。一個披海獸皮的人拄著骨矛站在門口——冰窟，北海冰部的總壇。',
    war: '洞口的冰燈都滅了。裡頭有骨矛碰冰的聲音。', razed: '冰窟空了。', enter: '一進洞，風就沒了。藍冰的洞壁裡映著一片冷光，比外頭暖。',
    inWar: '「外人動了手！」洞裡一片骨矛頓地的聲音。', inRazed: '冰窟空了。冰燈一盞盞滅著。', leave: '你走出冰窟。風一下子撲上來，臉像被刀刮。',
    raze: '', noLearn: ''
  },
  rule: {
    text: (tr) => tr >= 2 ? '守窟人朝你點點頭，側身讓開。' : tr === 1 ? '守窟人橫過骨矛：「冰試。過了再進。」' : '守窟人看都不看你：「外人。」\n（冰窟只讓自己人進：先跟冰部攢交情，再找守窟人求冰試。）',
    shut: (tr) => tr >= 2 ? '' : '過了冰試才進得去。',
    label: () => '進冰窟',
    pay() { return true; }
  },
  war: [['hyn_warrior', 30, 30], ['hyn_warrior', 24, 31], ['hyn_warrior', 36, 31], ['hyn_warrior', 30, 22]],
  jobs: {},
  acts: ['hyn_mark', 'hyn_ask2', 'hyn_deep', 'hyn_food'].concat(HYN_TRADE.map((r, i) => 'hyn_t' + i)),
  opts(e, s, tr) {
    const o = [], h = hynS();
    if (e.def === 'hyn_mother') {
      o.push({ act: 'hyn_ask2', label: '問北海', extra: '大母的話' });
      o.push({ act: 'hyn_mark', label: '白紋禮', extra: h.mark ? '畫過了' : '畫白紋・給骨牌', dis: !!h.mark && countItem('hyn_token') > 0 });
      if (h.deep === 1) o.push({ act: 'hyn_deep', label: '回報：深層鎮住了', extra: '北海冰部 +5' });
    }
    if (e.def === 'hyn_smith') hynTradeOpts('hyn_smith').forEach(x => o.push(x));
    if (e.def === 'hyn_store') o.push({ act: 'hyn_food', label: '領口糧', extra: h.store === day() ? '今天領過了' : '凍海膽一顆', dis: h.store === day() });
    return o;
  },
  act(e, a) {
    const h = hynS();
    if (a.startsWith('hyn_t')) return hynBarter(+a.slice(5));
    if (a === 'hyn_ask2') return pick(['「我們是禺彊的孫子。北海神吐一口氣，我們就醒一冬。」', '「冰語：敲三下是『來』，敲兩下是『走』，敲一下……是有人沒回來。」', '「深層凍著的，是很早以前的東西。它們醒了，冰就響。」', '「玄武說牆擋著外頭。我說，淵擋著底下。」']);
    if (a === 'hyn_mark') {
      if (h.mark) { if (!countItem('hyn_token')) { addItem('hyn_token', 1); UI.refresh(); return '「又丟了。」她又刻了一塊給你。'; } return '「白紋在你臉上了。」'; }
      h.mark = 1; addItem('hyn_token', 1); log('大母用指頭沾了白泥，在你兩頰各畫一道、額上一點，又把一塊骨牌塞進你手裡。冰匠肯跟你換海獸皮衣、骨矛了。', 'good'); UI.refresh();
      return '「冰認你了。去找骨老，他給你做衣裳。」';
    }
    if (a === 'hyn_deep') {
      if (h.deep !== 1) return '「深層還響著。」';
      h.deep = 2; facRep('beihai', 5, '鎮住了冰窟深層'); addItem('hyn_hide', 3); UI.refresh();
      return '「冰不響了。」她看了你很久，讓人抬來三張海獸皮。「北海記得你。」';
    }
    if (a === 'hyn_food') {
      if (h.store === day()) return '「明天。」';
      h.store = day(); addItem('hyn_urchin', 1); UI.refresh(); return '「拿去。」';
    }
    return '';
  },
  member: () => !!(S && S.hyn && S.hyn.member),
  onWar() { facRep('beihai', -repOf('beihai'), '在冰窟動了手'); },
  dark: { amb: 46, tint: [4, 16, 30], glow: 'rgba(150,220,255,.24)' }
};
function buildHynCave() {
  const IC = G.HYN_CICE, DI = G.HYN_DEEPICE;
  sflBlank(O.HYN_CWALL, IC);
  sflRect(29, 36, 30, 41, IC); sflWide(29, 42, O.HYN_CEXIT, 2);   // 洞口
  sflBlob(30, 30, 13, 6, IC, 3988);   // 大廳
  sflRect(23, 15, 37, 23, IC); sflRect(28, 23, 32, 25, IC);   // 議事的冰台
  sflBlob(9, 30, 5, 4, IC, 3989); sflDig([[17, 30], [13, 30]], IC, 2);   // 冰室
  sflBlob(51, 30, 5, 4, IC, 3990); sflDig([[42, 30], [47, 30]], IC, 2);   // 工坊
  sflDig([[41, 26], [45, 21], [49, 16]], IC, 2); sflRect(48, 13, 52, 16, IC);   // 往下的冰階
  sflRect(4, 3, 55, 8, DI); sflBlob(10, 5, 6, 3, DI, 3991); sflBlob(30, 5, 7, 3.4, DI, 3992);   // 深層（跟上面不相連，走冰階下去）
  // 大廳：冰柱、冰燈、獸皮鋪；冰台
  for (const [x, y, v] of [[22, 28, 0], [38, 28, 1], [24, 33, 1], [36, 33, 0]]) sflPut(x, y, O.HYN_PILLAR, v);
  for (const [x, y] of [[19, 30], [41, 30], [27, 26], [33, 26], [26, 35], [34, 35]]) sflPut(x, y, O.HYN_ILAMP);
  for (const [x, y] of [[20, 33], [40, 33], [34, 18], [12, 33], [54, 33]]) sflPut(x, y, O.HYN_HIDE);
  sflWide(29, 16, O.HYN_DAIS, 3); for (const x of [24, 36]) sflPut(x, 16, O.HYN_BANNER); for (const x of [25, 35]) sflPut(x, 21, O.HYN_ILAMP);
  // 冰室、工坊
  for (const [x, y, v] of [[6, 27, 0], [8, 27, 1], [10, 27, 0], [5, 31, 1], [6, 33, 0]]) sflPut(x, y, O.HYN_STORE, v); sflPut(13, 28, O.HYN_ILAMP);
  sflWide(50, 27, O.HYN_BENCH, 2); sflPut(55, 29, O.HYN_ILAMP); sflPut(48, 33, O.HYN_RACKS, 1);
  // 冰階；深層：冰裡凍著影子
  sflPut(HYN_STAIR_AT[0], HYN_STAIR_AT[1], O.HYN_STAIR); sflPut(50, 16, O.HYN_ILAMP);
  sflPut(55, 5, O.HYN_STAIRUP);
  for (let i = 0; i < 8; i++) { const x = 6 + i * 6; if (!OB[K(x, 3)]) sflPut(x, 3, O.HYN_FROZEN, i % 3); }
  for (const x of [12, 24, 36, 46]) if (!OB[K(x, 8)]) sflPut(x, 8, O.HYN_FROZEN, x % 3);
  sflPut(52, 7, O.HYN_ILAMP);
  sflLights();
}
MAPS.hyn_cave = { name: '冰窟', build: buildHynCave, key: () => 'hyn_cave', ground: hynCaveGround,
  spec: ['hyn_coat', 'hyn_spear', 'hyn_lamp'],
  init() {
    for (const d of HYN_CAVE_NPCS) { const e = mkNpc(DEF[d.id]); S.ents.push(e); refreshBag(e); }
    if (!(S.hyn && S.hyn.deep)) for (const [m, x, y] of [['hyn_frozen', 40, 5], ['hyn_frozen', 28, 6], ['hyn_frozen', 18, 5], ['hyn_lord', 7, 5]]) { const e = spawnFoe(m, x, y); placeNear(e, x, y); e.hx = e.x; e.hy = e.y; }
  } };
Object.assign(ODEF[O.HYN_CEXIT], { use() { sflLeave('hyn'); }, hint() { return { how: '撞上去', act: '出冰窟', t: '', st: '', off: false }; } });
Object.assign(ODEF[O.HYN_STAIR], { use() { log('你扶著冰壁一級一級往下走。越往下越暗，冰裡的影子越來越近。', 'sys'); passTime(4, { safe: 1 }); sflHop(...HYN_DEEP_IN); }, hint() { return { how: '撞上去', act: '下冰階', t: '', st: S && S.hyn && S.hyn.deep ? '深層・鎮住了' : '深層・冰裡有東西醒了', off: false }; } });
Object.assign(ODEF[O.HYN_STAIRUP], { use() { passTime(4, { safe: 1 }); sflHop(HYN_STAIR_AT[0], HYN_STAIR_AT[1] + 1); log('你爬回冰窟。冰燈的光暖得像火。', 'sys'); }, hint() { return { how: '撞上去', act: '上冰階', t: '', st: '回冰窟', off: false }; } });
Object.assign(ODEF[O.HYN_FROZEN], { use(x, y, k) { UI.info('冰裡的影子', ['冰裡凍著一個彎著腰的人形，手伸向冰外，指頭比人長。', '冰裡一團黑，像一頭蜷著的獸，可是有太多條腿。', '冰裡一張臉貼著冰面，眼睛是閉著的——你一轉身，又像是睜著的。'][OVAR[k] | 0]); }, hint() { return hynInfo('看'); } });
Object.assign(ODEF[O.HYN_DAIS], { use() { UI.info('議事的冰台', '三級冰階上一張鋪著白皮的冰座，背後立著一塊刻著銜尾魚的冰。冰部的人有事，就在台下用骨矛敲冰——冰語。'); }, hint() { return hynInfo('看'); } });
Object.assign(ODEF[O.HYN_BENCH], { use() { const e = S.ents.find(q => q.def === 'hyn_smith' && !q.dead && q.st !== 's'); if (e) UI.interact(e); else UI.info('骨器台', '鯨骨案上擺著骨矛頭、刮刀、半張皮。冰匠不在。'); }, hint() { return hynInfo('找冰匠'); } });

/* ---------- 大母教〈雪臥〉 ---------- */
skDef({ id: 'hyn_xuewo', prof: 'ying', lv: 0, way: 'teach', n: '雪臥', ic: 'sk_tent', d: `冰部不靠火過夜的本事：挖雪窩、背風躺、把呼吸放慢。在北山的野外禦寒 +${HYN.xuewo}。`,
  teach: [{ who: 'hyn_mother', hrs: 4, take: { hyn_fat: 2 }, why: () => (!(S.hyn && S.hyn.member) ? '要過了冰試' : repOf('beihai') < HYN.teachRep ? `要北海冰部聲望 ${HYN.teachRep}` : '') }] });

/* ---------- 北海冰部的聲望卡 ---------- */
facOpen('beihai', { name: '北海冰部', col: '#8fb0bc', emblem: [HYN_EMB, HYN_EMB_PAL],
  perks: [[HYN.regular, 'hyn_fat', '有交情', '進冰部營帳；營帳的女人換冰燈、骨雕；獵頭帶你冰下獵、託你要回鯨脂橇。'],
    [HYN.trialRep, 'hyn_token', '冰試', '守窟人給冰試：過了算半個冰部的人，進冰窟；大母畫白紋、給骨牌，冰匠才肯換海獸皮衣、骨矛。'],
    [HYN.teachRep, 'hyn_coat', '雪臥', `大母教〈雪臥〉（要過了冰試）：北山野外禦寒 +${HYN.xuewo}。`]],
  how: [['dh_bone', '見面禮・到 5'], ['hyn_urchin', '換東西 +1'], ['ui_quest', '冰下獵 +3'], ['hyn_cargo', '要回鯨脂橇 +4'], ['hyn_token', '冰試 +5'], ['hyn_stone', '鎮住深層 +5']] });

/* ---------- 鎮北城：東關開了（包一層，不改 map_zhenbei.js）：拒馬挪到路邊，木欄後頭玄武兵查人 ---------- */
MAPS.zhenbei.exits.push({ to: 'hanyuan', x: MW - 1, y: 35, hours: HYN.hours });
const HYN_SLED_AT = [108, 38];
{ const B0 = MAPS.zhenbei.build; MAPS.zhenbei.build = function () {
  B0();
  for (const [x, y] of [[105, 34], [106, 34], [105, 35], [106, 35], [105, 36], [106, 36]]) OB[K(x, y)] = 0;
  for (let x = 104; x < MW; x++) for (const y of [34, 35, 36]) { const k = K(x, y); if (OB[k] === O.DH_SPRUCE || OB[k] === O.DH_BROCK || OB[k] === O.DH_BARE) OB[k] = 0; GR[k] = G.DH_PACK; ROAD[k] = 1; }
  for (const [x, y] of [[104, 38], [105, 38], [109, 38], [107, 32], [104, 32]]) { const k = K(x, y); if (OB[k] === O.DH_SPRUCE || OB[k] === O.DH_BROCK || OB[k] === O.DH_BARE) OB[k] = 0; }
  if (!OB[K(104, 38)] && !OB[K(105, 38)]) { OB[K(104, 38)] = O.ZB_BLOCK; OB[K(105, 38)] = O.WIDE; }
  for (const y of [34, 35, 36]) OB[K(106, y)] = O.HYN_BAR;
  const q = S && S.hyn && S.hyn.q2; if (q && q.st === 'on' && !OB[K(...HYN_SLED_AT)] && !OB[K(HYN_SLED_AT[0] + 1, HYN_SLED_AT[1])]) { OB[K(...HYN_SLED_AT)] = O.HYN_SLED; OB[K(HYN_SLED_AT[0] + 1, HYN_SLED_AT[1])] = O.WIDE; }
  SIGNS[K(103, 33)] = `「往冰牆東關・寒淵」\n東關開了。過關憑腰牌，或玄武軍的熟人（聲望 10）；都不是的交 ${HYN.toll} 兩過關錢。\n寒淵約 ${HYN.hours} 個時辰，路上沒有人家。\n—— 玄武軍`;
  exitPlace('zhenbei');
}; }
DEF.zb_ge.lines = ['往東是寒淵。東關開了，過關要查。', '義莊在東門外，往北拐。', '寒淵那邊是冰部的地方，他們不收銀子。', '今天出關六個，回來四個。照例。'];   // 東門守兵羅儉：數出關的人
Object.assign(ODEF[O.ZB_BLOCK], { use() { UI.info('路障', '拒馬挪到了路邊，上頭的木牌還掛著。往寒淵的路開了，木欄那裡玄武兵查過往的人。'); } });
const hynBarOk = () => countItem('zb_yaopai') > 0 || repOf('xuanwu') >= 10 || (S.hyn && S.hyn.toll === day());
function hynBarAsk(then) {   // then：交了錢接著動身（第 37 批 7F：不用再走上路口一次）
  const c = HYN.toll;
  UI.choice('東關的木欄', `一個玄武兵橫過長槍：「往寒淵？憑腰牌，或是玄武的熟人。都不是的，交 ${c} 兩過關錢。」`, [
    ...(P.gold >= c ? [[`交 ${c} 兩，動身（今天來回都算）`, () => { P.gold -= c; hynS().toll = day(); log(`你交了 ${c} 兩過關錢。玄武兵在冊子上記了一筆，抬起了木欄。`, 'sys'); UI.refresh(); if (then) then(); }]] : []), [P.gold >= c ? '算了' : `銀兩不足（要 ${c} 兩）`]]);
}
{ const EA0 = exitAsk; exitAsk = function (x, y) {
  const e = exitAt(x, y);
  if (e && mapId() === 'zhenbei' && e.to === 'hanyuan' && !hynBarOk()) { UI.stopAuto(); return hynBarAsk(() => exitGo(e)); }
  return EA0(x, y);
}; }
Object.assign(ODEF[O.HYN_BAR], { use() { UI.info('東關的木欄', hynBarOk() ? '木欄抬著。玄武兵看了你一眼，揮手放行。' : `玄武兵守著木欄。過關憑腰牌、玄武軍聲望 10，或交 ${HYN.toll} 兩。`); }, hint() { return hynInfo('看', hynBarOk() ? '放行' : `過關 ${HYN.toll} 兩`); } });
Object.assign(ODEF[O.HYN_SLED], {
  use() {
    const q = S.hyn && S.hyn.q2; if (!q || q.st !== 'on') return UI.info('鯨脂橇', '一架雪橇，綁著三個烙了銜尾魚的木桶。');
    actRing(10, '解下鯨脂桶', () => {
      if (!passTime(10, {})) return;
      addItem('hyn_cargo', 1); q.st = 'got'; OB[K(...HYN_SLED_AT)] = 0; OB[K(HYN_SLED_AT[0] + 1, HYN_SLED_AT[1])] = 0;
      facRep('xuanwu', -3, '從東關拿走了扣下的鯨脂橇'); log('你把冰部的鯨脂桶解下來扛上肩。木欄那邊的玄武兵喊了一聲，你沒停。拿回寒淵給獵頭。', 'good'); UI.refresh();
    });
  },
  hint() { const q = S.hyn && S.hyn.q2; return hynInfo(q && q.st === 'on' ? '解下鯨脂桶' : '看', q && q.st === 'on' ? '玄武軍 −3' : ''); }
});

/* ---------- 說明頁 ---------- */
HELP_CAT['寒淵'] = 4; HELP_LEAD['寒淵'] = `北山的盡頭：鎮北城東關外走 ${HYN.hours} 個時辰。北海冰部的地方，不收銀子只換東西；最冷。冰試、冰下獵、淵邊守夜。`;
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(); p.push(['寒淵', kv([
    ['怎麼去', `鎮北城東門外的路往東，過東關的木欄（腰牌、玄武軍聲望 10，或交 ${HYN.toll} 兩），約 ${HYN.hours} 個時辰`],
    ['冷', `野外每小時寒意 +${HYN.cold}（村裡、營帳邊 +${HYN.coldIn}）；屋裡挨著火塘每小時 ${HYN.hearthIn}，屋外靠火塘、熬脂鍋 ${HYN.hearthOut}。冰窟裡不冷。海獸皮衣禦寒 4，還能越過上限再多 ${HYN.coatPlus}`],
    ['住', `蔓聯村的火塘屋 ${HYN.lodge} 兩，睡到天亮`],
    ['北海冰部', `不收銀子：換貨的婆子（生人也換）、營帳的女人（要交情）、冰匠（要白紋骨牌）。生人只到蔓聯村；聲望 ${HYN.regular} 或給守營門的人一件像樣的貴重東西當見面禮，進營帳；過了冰試進冰窟`],
    ['冰試', `聲望 ${HYN.trialRep} 找守窟人：①晚上七點後在冰原的雪窩躺到天亮（不生火）②冰下獵拉上一頭海獸 ③晚上九點後在祭壇冰舌的冰石上站到天亮，不退、不應。過了，大母畫白紋給骨牌`],
    ['冰下獵', `淵東岸的冰部漁場（要交情）：撞冰洞、下餌（鯨脂、冰鱒、小雜魚、肉），等 ${HYN.wait} 分。拉上來的可能是魚、海獸（要拉竿；斷線會被拖到冰邊）、也可能是不該拉的東西。一洞一天 ${HYN.per} 回`],
    ['寒淵', '黑水碰不得、釣不得。在岸邊待久了疲累會漲，會聽見聲音。祀者：問寒淵、送供品到淵東的供冰台'],
    ['差事', '獵頭：冰下獵（+3）、去鎮北城東關要回鯨脂橇（冰部 +4、玄武軍 −3）。祀者：送供品。冰窟深層：冰中影，鎮住了回報大母（+5，三張海獸皮）'],
    ['敵人', '孰湖（冰原西南，會把人抓起來摔）、狕（冰原東南，快）、淵影（夜裡岸邊、冰下獵拉上來的，很強）、雪狼（夜裡）；冰窟深層：凍醒的東西、冰中影'],
    ['特產', '海獸皮衣、鯨脂、寒淵黑石、冰燈、骨矛、凍海膽']])]);
  return p;
}; }
