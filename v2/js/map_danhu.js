'use strict';
/* V2-RA 北山・單狐與冰牆：鎮西北郊北口關往北十個時辰的戶外圖（大區 beishan）。終年積雪：
 * 北緣一整道冰牆（烽台、冰牆西關關著）、牆下的難民棚與諸懷出沒的荒坡；中間一大片冰湖：南半邊玄武軍的官漁場（要漁牌）、北半邊北海冰部的漁場（要有交情），
 * 中間「漁場爭界」兩面旗相隔十格；東北是冰部營帳（獸皮圓帳、冰雕，以物易物）；西南是單狐（凍魚行、凍魚醃場、單狐驛、有火炕的客店、皮貨鋪、天星貨攤）；
 * 東南一個小雪村邊春村；南緣南口雪道接回鎮西北郊。
 * 招牌玩法「冷，和冰上的日子」：這張圖 cold +4（鎮上、村裡 +1）；皮貨鋪的皮帽、厚襖、氈靴合起來禦寒 4；燒酒三個時辰禦寒 +2；屋裡挨著火炕、火塘回暖快。
 *   冰洞：鑿開（冰鑹、礦鎬或鋤頭，20 分）當天能釣，天亮又凍上；一洞一天 4 尾；公洞誰都能釣，官漁場要漁牌（玄武兵睡了沒人管），冰部漁場要交情 2。
 *   薄冰：顏色深，第一次踩上去只吱吱響，之後一步五成裂開，掉進冰水寒意 +40，爬回冰面；裂口到天亮凍回去。
 *   凍魚行收魚；醃場幫工（2 小時 6 兩，一天一次）、自己的冰鱒三尾加粗鹽一包醃成三條凍魚。
 *   漁場之爭：幫玄武什長巡冰洞趕走偷釣的（冰部交情 −2、玄武 +2、給漁牌）；幫冰部頭人從扣押棚把漁具拿回來（守兵醒著拿不走；冰部 +3、玄武 −2、漁牌漲價）。
 * 存檔 S.dh = { open {格: 哪天鑿開}, used {格: [日, 尾]}, brk [裂開的格], brkD 那是哪天, thinTip, xw 玄武, bb 冰部, q1 巡冰洞, q2 要回漁具, salt 幫工的日子, trade 換貨記了幾次交情 }。
 * 測試鉤：window.DH_FORCE = { crack: 0/1 踩薄冰裂不裂 }；冰釣上鉤照 fish.js 的 window.FISH_FORCE（bite、id）。 */
const DH = { cold: 4, coldIn: 1, toll: 10, hours: 10, tag: 15, per: 4, chisel: 20, fishMins: 30, bite: 0.75, crackP: 0.5, crackCold: 40, kang: -12, hearth: -4, jiuH: 3, jiuWarm: 2,
  bbFish: 2, salt: { mins: 120, pay: 6, from: 6, to: 16 }, pickle: 60, lodge: 6 };
const DH_ENTRY = [56, 78];
function dhSt() { if (!S.dh) S.dh = {}; return Object.assign(S.dh, Object.assign({ open: {}, used: {}, brk: [], brkD: -1, thinTip: 0, xw: 0, bb: 0, q1: null, q2: null, salt: -1, trade: 0 }, S.dh)); }
const dhHere = () => S && mapId() === 'danhu' && CUR_MAP === 'danhu';

/* ---------- 物品 ---------- */
const DH_ITEMS = {
  dh_zun: { n: '冰鱒', t: 'material', v: 5, w: 1, desc: '冰湖底下的鱒魚，肉白、刺少。凍得住，運得遠。' },
  dh_huang: { n: '白鰉', t: 'material', v: 14, w: 3, desc: '冰洞裡拉上來的大魚，渾身銀白，要拉竿才上得來。' },
  dh_heluo: { n: '何羅魚', t: 'valuable', v: 60, w: 2, gift: 10, desc: '一個頭、十個身子的怪魚，叫起來像狗。北山經說吃了不生癰。冰洞裡偶爾才上來一尾。' },
  dh_dongyu: { n: '凍魚', t: 'material', v: 10, w: 1, desc: '單狐醃場醃過、凍透的魚，硬得能當棍子。放上一季也不壞，越往南越值錢。' },
  dh_pelt: { n: '雪狼皮', t: 'material', v: 14, w: 2, desc: '雪狼的白皮，毛又密又長。皮貨鋪拿它縫帽子與襖領。' },
  dh_lian: { n: '雪蓮', t: 'potion', v: 12, w: 0, heal: 15, cold: -20, desc: '冰牆下石縫裡長的白花。嚼一朵，身子從裡頭暖起來。生命 +15、寒意 −20。' },
  dh_jiu: { n: '燒酒', t: 'food', v: 4, w: 1, sat: 2, cold: -15, desc: '單狐驛燒的高粱酒，一口下去喉嚨著火。寒意 −15，三個時辰內禦寒 +2。' },
  dh_bone: { n: '骨雕', t: 'valuable', v: 18, w: 0, gift: 6, desc: '北海冰部用獸骨刻的小魚，刀工細，眼睛嵌著一粒黑石。' },
  dh_hat: { n: '皮帽', t: 'armor', v: 8, w: 1, slot: 'head', armor: 1, ac: 'light', warm: 1, desc: '雪狼皮縫的帽子，兩片護耳垂下來。禦寒 1。' },
  dh_coat: { n: '厚襖', t: 'armor', v: 28, w: 4, slot: 'chest', armor: 4, ac: 'light', warm: 2, desc: '裡外三層、塞滿羊毛的襖子，領口一圈狼毛。禦寒 2。' },
  dh_boots: { n: '氈靴', t: 'armor', v: 10, w: 2, slot: 'boots', armor: 1, ac: 'light', warm: 1, desc: '羊毛擀的氈靴，到膝蓋。踩雪不濕。禦寒 1。' },
  dh_pick: { n: '冰鑹', t: 'tool', v: 6, w: 2, desc: '一根鐵頭的長鑹子，鑿冰洞用。' },
  dh_tag: { n: '漁牌', t: 'tool', v: 0, w: 0, desc: '玄武軍發的竹牌，烙著龜蛇。帶在身上，官漁場的冰洞就能下竿。' }
};
for (const id in DH_ITEMS) {
  const I = DH_ITEMS[id]; ITEMS[id] = Object.assign({ ic: id }, I);
  SHL_DATA.ITEMS[id] = { name: I.n, g: I.n[0], wt: I.w, type: I.t === 'armor' ? 'mat' : 'mat', desc: I.desc };
  if (I.slot) Object.defineProperty(SHL_DATA.BASES, id, { value: { name: I.n, slot: I.slot, g: I.n[0], ic: id, ac: I.ac, wt: I.w, armor: I.armor, warm: I.warm, val: I.v, plain: true, noLoot: true }, enumerable: false, writable: true, configurable: true });   // 跟棉襖一樣不列舉：不進掉寶池
}
Object.assign(SHL_DATA.ITEM_CLASS, { dh_zun: 'beast', dh_huang: 'beast', dh_dongyu: 'beast', dh_pelt: 'beast', dh_lian: 'herb' });
for (const id of ['dh_zun', 'dh_huang']) { SICK_RAW[id] = SICK_RAW.river_fish; FEEL_RAW.push(id); }
Object.assign(CK.peng.mats, { dh_zun: [['xian', 2]], dh_huang: [['bao', 2], ['xian', 2]], dh_dongyu: [['xian', 2], ['bao', 1]] });
// 冰洞上來的大魚走 fish.js 的拉竿；權重 0、條件不成立：平常的水面釣不到
Object.assign(FISH_KINDS, { dh_zun: { w: 0, xp: 4, ok: () => false }, dh_huang: { w: 0, xp: 10, big: { d: 4, r: 5, dash: 0.35 }, ok: () => false }, dh_heluo: { w: 0, xp: 25, big: { d: 5, r: 6, dash: 0.45 }, ok: () => false } });
if (!SHL_LORE.CODEX.c_dh_heluo) SHL_LORE.CODEX.c_dh_heluo = { cat: '異獸', title: '何羅魚', text: '北山經：「譙明之山，譙水出焉，西流注于河。其中多何羅之魚，一首而十身，其音如吠犬，食之已癰。」單狐的老漁人說，冰洞裡拉上來的時候，十條身子還在一齊擺。' };
if (!SHL_LORE.CODEX.c_dh_zhuhuai) SHL_LORE.CODEX.c_dh_zhuhuai = { cat: '異獸', title: '諸懷', text: '北山經：「北嶽之山……有獸焉，其狀如牛，而四角、人目、彘耳，其名曰諸懷，其音如鳴雁，是食人。」冰牆下的荒坡上有牠的蹄印。' };
{ const fl0 = fishLand; fishLand = function (id, sp) {
  fl0(id, sp); if (id === 'dh_heluo') loreAdd('c_dh_heluo', '冰釣');
}; }
// 燒酒：喝下去三個時辰禦寒 +2
{ const ui0 = useItem; useItem = function (idx) { const it = P.inv[idx]; if (it && it.id === 'dh_jiu') P.dhJiu = S.t + DH.jiuH * 60; return ui0(idx); }; }
{ const wp0 = warmPts; warmPts = function () { return wp0() + (P.dhJiu > S.t ? DH.jiuWarm : 0); }; }

/* ---------- 敵人 ---------- */
Object.assign(SHL_DATA.ENEMIES, {
  dh_wolf: { name: '雪狼', g: '狼', lv: 12, hp: 30, dmg: [5, 8], spd: 13, armor: 0, beast: true, pat: ['atk', 'bleed', 'atk', 'guard'], skin: [1, 1], meat: [1, 1], extra: 'dh_pelt' },
  dh_zhuhuai: { name: '諸懷', g: '懷', lv: 45, hp: 95, dmg: [9, 13], heavy: [22, 28], spd: 9, armor: 4, beast: true, rare: true, pat: ['atk', 'charge', 'atk', 'guard', 'charge'], skin: [2, 3], meat: [2, 3] },
  dh_frozen: { name: '冰屍', g: '屍', lv: 30, hp: 52, dmg: [7, 10], heavy: [16, 20], spd: 6, armor: 3, pat: ['atk', 'charge', 'atk'], drop: ['dogtag', 0.5] }
});
Object.assign(THREAT, { dh_frozen: ['……冷……好冷……', '（凍硬的手指喀喀作響）', '……軍令……還沒下來……'] });
KILL_HOOKS.push((e) => { if (e.k === 'mon' && e.mon === 'dh_zhuhuai') loreAdd('c_dh_zhuhuai', '獵殺'); });

/* ---------- 地點、天候、窩、採集 ---------- */
const DH_AREAS = [
  ['凍魚醃場', 21, 72, 12, 4, { wood: '少' }],
  ['單狐', 31, 59, 24, 10, { wood: '少' }],
  ['邊春村', 94, 66, 11, 7, { wood: '少' }],
  ['冰部營帳', 97, 26, 10, 7, { nocamp: '冰部的人不讓外人在帳邊過夜。' }],
  ['冰湖漁場', 58, 34, 31, 12, { nocamp: '冰面上睡不得，一覺醒來就凍在冰上了。' }],
  ['冰牆下', 56, 10, 60, 8, { nocamp: '牆上的烽台看得見你，守兵會下來趕。' }],
  ['南口雪道', 56, 68, 60, 14]
];
for (const a of DH_AREAS) AREA_ID[a[0]] = 'danhu';
SHL_DATA.WILDS.danhu = { risk: '中', wood: '少', scene: '終年積雪的冰湖，北邊一道冰牆。', points: [{ id: 't1', kind: 'track', enemy: 'dh_wolf', max: 2, label: '狼跡' }, { id: 'h1', kind: 'herb', item: 'dh_lian', max: 1, label: '雪蓮' }],
  wxOverride: { from: ['clear', 'overcast'], to: 'snow', p: 0.45 } };
// 北山的天：雨落下來是雪、大雨是大雪；冬天的雪三成是大雪
{ const W0 = SHL_TIME.weatherHere; SHL_TIME.weatherHere = function (t, loc) {
  let w = W0(t, loc); if ((loc || (MAPS[mapId()] || {}).wx) !== 'danhu') return w;
  if (w === 'rain') w = 'snow'; else if (w === 'downpour') w = 'blizzard';
  if (w === 'snow' && SHL_TIME.seasonOf(t) === 3 && h2(SHL_TIME.wdayOf(t), 7, 951) < 0.3) w = 'blizzard';
  return w;
}; }
GPACE[G.DH_SNOW] = 0.85;   // 雪深：離了路每步慢一點
const DH_LAIRS = [
  { x: 14, y: 34, m: 'dh_wolf', max: 3, label: '狼跡', rad: 5, tr: [15, 33], night: 1 },
  { x: 103, y: 48, m: 'dh_wolf', max: 1, label: '狼跡', rad: 4, tr: [102, 47] },
  { x: 94, y: 12, m: 'dh_zhuhuai', max: 1, label: '蹄印', rad: 4, tr: [95, 14] },
  { x: 45, y: 15, m: 'dh_frozen', max: 2, label: '冰屍', rad: 4, night: 1 }
];
Object.assign(GN, { [O.GN_DH_LIAN]: { item: 'dh_lian', kind: 'herb' } });
const DH_LAYOUT = { 凍魚醃場: [], 單狐: [], 邊春村: [], 冰部營帳: [], 冰湖漁場: [], 冰牆下: [[O.GN_DH_LIAN, 3]], 南口雪道: [] };

/* ---------- 位置 ---------- */
// 冰洞：[x, y, 誰的]（pub 公洞、xw 官漁場、bb 冰部漁場）
const DH_HOLES = [[36, 40, 'pub'], [40, 42, 'pub'],
  [46, 40, 'xw'], [52, 42, 'xw'], [58, 40, 'xw'], [64, 42, 'xw'], [70, 40, 'xw'], [76, 38, 'xw'],
  [44, 28, 'bb'], [50, 26, 'bb'], [56, 28, 'bb'], [62, 26, 'bb'], [68, 28, 'bb'], [74, 30, 'bb']];
const DH_HOLEZ = {}; for (const [x, y, z] of DH_HOLES) DH_HOLEZ[K(x, y)] = z;
const DH_ZNAME = { pub: '公洞', xw: '玄武軍官漁場', bb: '冰部漁場' };
const DH_POACH_AT = [71, 40], DH_SEIZE_AT = [70, 49], DH_FLAGS = [[53, 34, 0], [63, 34, 1]];
const DH_YURTS = [[92, 22], [98, 21], [103, 24], [94, 28], [100, 29]];
let DH_SMOKE = [];
// 屋子：門洞照 BLD 的門（不上鎖）
const DH_BLD = [
  { id: 'dh_fur', n: '皮貨鋪', x: 10, y: 51, w: 10, h: 7, doors: [[14, 57, {}]], wins: [[12, 57], [17, 57]] },
  { id: 'dh_inn', n: '單狐客店', x: 22, y: 50, w: 12, h: 8, doors: [[27, 57, {}]], wins: [[24, 57], [31, 57]] },
  { id: 'dh_fish', n: '凍魚行', x: 36, y: 50, w: 12, h: 8, doors: [[41, 57, {}]], wins: [[38, 57], [45, 57]] },
  { id: 'dh_yi', n: '單狐驛', x: 38, y: 61, w: 12, h: 7, doors: [[43, 61, {}]], wins: [[40, 61], [47, 61]] },
  { id: 'dh_h1', n: '漁家', x: 24, y: 61, w: 8, h: 6, doors: [[27, 61, {}]], wins: [[30, 61]] },
  { id: 'dh_h2', n: '醃工的屋', x: 12, y: 61, w: 8, h: 6, doors: [[15, 61, {}]], wins: [[18, 61]] },
  { id: 'dh_xw', n: '玄武漁場哨', x: 60, y: 47, w: 9, h: 5, doors: [[64, 51, {}]], wins: [[62, 51]] },
  { id: 'dh_b1', n: '邊春村的木屋', x: 86, y: 61, w: 7, h: 5, doors: [[89, 65, {}]], wins: [] },
  { id: 'dh_b2', n: '邊春村的木屋', x: 96, y: 60, w: 7, h: 5, doors: [[99, 64, {}]], wins: [] },
  { id: 'dh_b3', n: '邊春村的木屋', x: 91, y: 68, w: 7, h: 5, doors: [[94, 68, {}]], wins: [] }
];
for (const b of DH_BLD) { Object.assign(b, { map: 'danhu', wall: O.WALL_H, floor: G.WOOD }); BIDX[b.id] = BLD.length; BLD.push(b); }

/* ---------- 人 ---------- */
const DH_LOOK = {
  folk: (cloth, hat, skin, o) => Object.assign({ head: 'furcap', hat, hair: '#2a2420', skin, body: 'furcoat', cloth, pants: '#3a342e', blush: 1 }, o),
  xw: (o) => Object.assign({ head: 'helmet', hair: '#222', skin: 1, body: 'leather', cloth: '#1e1e26', pants: '#1e1e24', hand: 'spear' }, o),   // 玄武軍：黑甲
  bb: (o) => Object.assign({ head: 'furcap', hat: '#e8e4d8', hair: '#1a1a1e', skin: 2, body: 'furcoat', cloth: '#8a7a62', trim: '#e8e4d8', pants: '#5a4a38', earring: 1, paint: '#3a6a9a' }, o)   // 冰部：獸皮、骨飾、臉上一道藍紋
};
const DH_NPCS = (function () {
  const nm = NPC_GEN.nameOf, L = DH_LOOK;
  const p = (id, role, job, sex, temper, o) => Object.assign({ id, n: o.n || nm(id + '#dh', job, sex, job === 'kid'), role, job, temper, lvl: 4, per: 5, map: 'danhu', lookAsIs: 1 }, o);
  return [
    p('dh_fishboss', '凍魚行掌櫃', 'trader', 'm', 'stingy', { n: '廖利往', shop: 'dh_fishhall', look: L.folk('#5a6a7a', '#6a4a32', 2, { head: 'beard', beardStyle: 'full', build: 'stout' }), pos: [42, 53], bed: [46, 51], sleep: [21, 5], sched: [[5, 42, 53, 1]],
      lines: ['冰鱒五兩，白鰉十四。秤在這兒，你自己看。', '凍魚九兩一條，往南走一站，多一兩。', '冰鑹六兩。鑿洞不用它，你拿牙啃？', '靳石生那缸鹽，鹹得能把魚醃活過來。', '欠我魚錢的，帳上記著，死了也記著。', '滑魚另算。赤背的，三兩一尾，不還價。', '兩面旗往哪挪我不管，魚別少就行。'], warm: ['你的帳我沒記。……記了，記在心裡。', '今天的冰鱒肥，給你挑尾帶籽的。', '算你四兩半。別跟靳石生說。'] }),
    p('dh_salter', '醃場的老醃工', 'miner', 'm', 'frank', { n: '靳石生', look: L.folk('#4a4a52', '#5a5048', 3, { head: 'bald', wrinkle: 1 }), pos: [21, 72], bed: [13, 62], sleep: [20, 5], sched: [[6, 21, 72, 2], [12, 40, 54, 1], [13, 21, 72, 2], [17, 15, 63, 1]],
      lines: ['來醃一缸，兩個時辰六兩，手凍掉不賠。', '三尾冰鱒一包鹽，醃成三條凍魚。懂不懂？', '這缸鹽水用了二十年，比我兒子還老。', '廖利往收的魚，有一半是隔夜的。', '鹽下少了，凍魚過不了冬，臭的。', '田錨那小子，當年在這兒偷吃過我的魚。'], warm: ['你手腳穩，鹽撒得勻。比我徒弟強。', '缸底那層老鹵，別人我不給看。', '寒淵的田錨要是見了，替我罵他兩句。'] }),
    p('dh_innwife', '客店老闆娘', 'trader', 'f', 'mild', { n: '滕繡屏', lodge: DH.lodge, look: { head: 'bun', hair: '#2a2420', skin: 1, body: 'furcoat', cloth: '#8a4a3a', pants: '#3a2e28', blush: 1, fem: 1 }, pos: [28, 54], bed: [32, 51], sleep: [22, 5], sched: [[5, 28, 54, 2], [14, 43, 63, 1], [15, 28, 54, 2]],
      lines: ['火炕燒得燙，一晚六兩。被子曬過的。', '進屋先挨著炕坐，手腳一會兒就回來了。', '你打南邊來？路上見著玄武的兵沒有？', '牆上換防了沒？西段是誰在守？', '炕我燒兩鋪。另一鋪？……有人要回來睡。', '荀驛丞捎的信，這個月又沒有。', '外頭睡一夜沒穿暖？天亮就抬回來了。'], warm: ['他叫郁大川，上牆三年了。你記個名字。', '那鋪炕不收錢了，你累了就躺。', '你跟我說說牆上的事，假的也行。'] }),
    p('dh_furrier', '皮貨鋪皮匠', 'trader', 'm', 'quiet', { n: '薛茶路', shop: 'dh_furs', look: L.folk('#6a4a32', '#d8ccb4', 2, { beardStyle: 'stubble', waist: 'knife' }), pos: [15, 54], bed: [11, 52], sleep: [21, 5], sched: [[6, 15, 54, 1]],
      lines: ['皮帽、厚襖、氈靴，三樣齊了能過夜。', '雪狼皮我收，毛口要順，縫帽子。', '你那身衣裳，在這兒撐不過半天。', '針腳一寸七針。少一針，風就進來。', '吳綺羅換皮子，從不讓價。好皮子。'], warm: ['你那件襖，領口我給你補一圈狼毛。', '量一下腳。……沒事，順手量的。'] }),
    p('dh_yicheng', '驛丞', 'trader', 'm', 'mild', { n: '荀路平', shop: 'dh_post', look: L.folk('#3a4a6a', '#3a3a44', 1, { head: 'cap', beardStyle: 'goatee' }), pos: [43, 64], bed: [39, 62], sleep: [22, 5], sched: [[6, 43, 64, 1], [12, 50, 60, 2], [14, 43, 64, 1]],
      lines: ['驛裡燒的燒酒，一口暖三個時辰。', '往鎮北城六個時辰，雪深就加兩個。', '矮馬叫墩子。跑不快，雪再深也走得動。', '灶能借。何羅魚湯我教，四兩。', '滕家的信，我每趟都問。每趟都沒有。'], warm: ['墩子認你了，牠只對熟人噴鼻子。', '鎮北城來的公文，我先念給你聽一段。'] }),
    p('dh_star', '天星的夥計', 'trader', 'm', 'frank', { n: '孔行遠', shop: 'dh_star', look: L.folk('#2f4a7a', '#2f4a7a', 0, { build: 'thin' }), pos: [53, 55], bed: [41, 66], sleep: [20, 6], sched: [[6, 53, 55, 0], [19, 41, 65, 1]],
      lines: ['天星的貨，山南山北一個價。', '釣竿、蚯蚓、柴、火折，出湖都在我這兒買。', '在這兒三年，算盤珠子凍裂了兩顆。', '廖掌櫃的秤，我是不敢看。'], warm: ['鰼鰼魚你要是釣著，帶去炎州，翻三倍。', '你先拿，錢下回一起算。'] }),
    p('dh_oldfish', '老漁人', 'hunter', 'm', 'quiet', { n: '衛壑', look: L.folk('#4a5a5a', '#5a4a3a', 2, { wrinkle: 1, beardStyle: 'long' }), pos: [37, 41], bed: [25, 62], sleep: [20, 5], sched: [[6, 37, 41, 1], [16, 30, 59, 2], [19, 26, 63, 1]],
      lines: ['你說，顏色深的冰，踩不踩得？', '公洞誰都能下，官洞要漁牌，冰部的洞要交情。', '冰洞夜裡凍上，天亮再鑿。這還用教？', '十個身子那條是何羅魚，別扔，值錢。', '滑魚清早咬，背上一道紅，滑得抓不住。', '封什長懂規矩，不懂冰。', '冰會叫。叫得悶的地方，別站。'], warm: ['你考過了。明早跟我去東邊那排洞。', '我年輕時喝過一碗何羅魚湯，暖了一冬。', '冰多厚？你自己說，我不告訴你了。'] }),
    p('dh_kid', '漁家的孩子', 'kid', 'f', 'mild', { n: '小毛豆', look: { head: 'twin', hair: '#2a2420', skin: 1, body: 'furcoat', cloth: '#b85a4a', kid: 1, blush: 1 }, pos: [30, 60], bed: [25, 64], sleep: [19, 7], sched: [[7, 30, 60, 3], [12, 34, 46, 2], [17, 27, 63, 1]],
      lines: ['我爹說冰牆那邊住著吃人的牛。', '你的鼻子凍紅了！', '我會數冰洞！一、二、……十四！', '范婆婆的湯有甜味，她放了寒莓。'] }),
    p('dh_xwchief', '玄武軍什長', 'soldier', 'm', 'alert', { n: '封守成', dhSide: 'xw', brave: 1, lvl: 9, look: L.xw({ hand: 'flag', beardStyle: 'full' }), pos: [66, 53], bed: [61, 48], sleep: [21, 5], sched: [[5, 66, 53, 1], [9, 39, 42, 1], [10, 66, 53, 1]],
      lines: ['官漁場的洞，有漁牌才許下竿。照例。', '冰部越界，旗插得一天比一天近。', '北口關開了，牆這邊還是玄武說了算。', '衛老頭冰看得準。就是嘴硬。', '旗桿上一道痕，是冰部挪一步。我刻的。'], warm: ['漁牌你帶著，弟兄們不會攔你。', '端木網那人，其實守信。別說是我說的。'] }),
    p('dh_xwsold', '守漁場的玄武兵', 'soldier', 'm', 'quiet', { n: '荀尚武', dhSide: 'xw', brave: 1, lvl: 8, look: L.xw({}), pos: [58, 43], bed: [63, 48], sleep: [21, 6], sched: [[6, 52, 43, 2], [9, 64, 43, 2], [12, 46, 42, 2], [15, 70, 42, 2], [18, 58, 44, 1]],
      lines: ['漁牌呢？沒有就離洞遠點。', '天一黑就回哨，這冰上待不住人。', '（他跺腳，跺一下咧一下嘴）凍瘡。', '換班的還沒來，我腳趾頭先沒了。'] }),
    p('dh_wallg', '西關守兵', 'soldier', 'm', 'alert', { n: '蕭定西', dhSide: 'xw', brave: 1, lvl: 10, look: L.xw({ beardStyle: 'stubble', build: 'stout' }), pos: [22, 6], sched: [[0, 22, 6, 0]],
      lines: ['牆外的事，不是你該問的。', '關門不開。軍令下來前，鳥也別想過。', '今天牆頭落了十一隻烏鴉。昨天十二。', '少一隻，就是有東西靠過牆。'] }),
    p('dh_bbchief', '冰部頭人', 'hunter', 'm', 'quiet', { n: '端木網', dhSide: 'bb', brave: 1, lvl: 9, look: L.bb({ beardStyle: 'full', hand: 'spear' }), pos: [97, 24], bed: [98, 22], sleep: [21, 5], sched: [[5, 97, 24, 1]],
      lines: ['湖是北海的。', '玄武扣了冰部的網。三張。', '外人。換東西，可以。', '旗往北挪一步，冰部記一步。', '吳綺羅心軟。冰部不軟。', '冰下有魚，夠吃。不夠賣。'], warm: ['你。冰部認得。坐火邊。', '鰼鰼魚夜裡上。十隻翅膀。冰部的洞有。', '封守成不壞。他的旗壞。'] }),
    p('dh_bbtrade', '冰部換貨的人', 'trader', 'f', 'quiet', { n: '吳綺羅', dhSide: 'bb', look: L.bb({ fem: 1, head: 'braid', hat: undefined }), pos: [95, 26], bed: [92, 23], sleep: [21, 5], sched: [[5, 95, 26, 1], [15, 36, 14, 1], [16, 95, 26, 1]],
      lines: ['不要銀子。拿東西換。', '冰鱒三尾，換一個骨雕。少一尾不換。', '燒酒？一罈換一張狼皮。你賺了。', '你那幾條魚，凍得不夠硬。再加一條。', '漢人的鍋好。漢人的秤不好。', '牆下那孩子？不認得。別問。'], warm: ['多給你一個。別說出去。', '童阿平那孩子的腳，長凍瘡了。', '你不算外人了。算半個。'] }),
    p('dh_bbfish', '冰部的漁人', 'hunter', 'm', 'quiet', { n: '洪熊', dhSide: 'bb', look: L.bb({}), pos: [62, 27], bed: [94, 29], sleep: [20, 5], sched: [[5, 98, 27, 1], [7, 62, 27, 1], [17, 98, 27, 1]],
      lines: ['……', '冰部的洞。', '（他把竿子往懷裡收了收）', '魚，沉。'], warm: ['（他往旁邊挪，讓出半個洞）', '這洞。你。'] }),
    p('dh_refugee', '冰牆下的難民', 'drifter', 'm', 'timid', { n: '童阿平', look: { head: 'wild', hair: '#4a4038', skin: 2, body: 'rag', cloth: '#6a6258', pants: '#3a342e', scarf: 1 }, pos: [35, 13], bed: [34, 11], sleep: [20, 6], sched: [[6, 35, 13, 2]],
      lines: ['我們從牆外來的。關門一關，就……（他回頭看）', '夜裡別靠近牆根，凍死的人會……站起來。', '牆外也有村子。有，有過。', '冰部那個姐姐，罵我，可給我吃的。', '（他縮在火邊，眼睛一直盯著牆）'], warm: ['我娘說，開關那天，牆會先響三聲。', '你要是去牆外，替我看看……算了。'] }),
    p('dh_hunter', '邊春村的獵戶', 'hunter', 'm', 'frank', { n: '連豹', shop: 'dh_hunt', look: L.folk('#5a5a3a', '#6a4a32', 2, { hand: 'bow', back: 'pack' }), pos: [90, 67], bed: [87, 62], sleep: [21, 5], sched: [[6, 90, 67, 2], [10, 100, 52, 3], [16, 90, 67, 2], [19, 88, 63, 1]],
      lines: ['雪狼夜裡成群下來。上回我一個打七隻。', '諸懷叫起來像大雁，聽見了……我不跑。', '雪狼肉柴，得燉兩個時辰。我燉三個。', '諸懷肉肥，一塊頂三塊狼肉。', '我腿上這道？狼咬的。不，熊。都有。', '我姨又說我吹牛了吧？她說的不算。', '狼皮十八兩，肉三兩，要不要隨你。'], warm: ['我跟你說實話：那晚我是爬樹上去的。', '那頭咬我的狼，左耳缺一塊。我記得。', '你打狼比我利索。這話別傳。'] }),
    p('dh_granny', '邊春村的老婆婆', 'herb', 'f', 'mild', { n: '范桃', look: { head: 'bun', hair: '#d8d4cc', skin: 1, body: 'furcoat', cloth: '#6a5a72', pants: '#3a342e', wrinkle: 1, blush: 1, fem: 1 }, pos: [97, 62], bed: [101, 61], sleep: [20, 6], sched: [[6, 97, 62, 1], [11, 95, 66, 2], [15, 97, 62, 1], [16, 91, 66, 1], [17, 97, 62, 1]],
      lines: ['冰牆底下石縫裡長雪蓮，嚼一朵渾身熱。', '西邊第三條縫那朵叫小七，別摘它。', '雪蓮跟孩子一樣，你看它，它才長。', '煙囪冒煙的人家，敲門就有一碗熱湯。', '寒莓凍著吃，越凍越甜，化了就酸。', '我那姪子連豹，嘴比弓還硬。', '山韭得在雪底下挖，挖出來是綠的。'], warm: ['小七開了。你去看了沒有？', '來，坐。湯在鍋裡，自己舀。', '大丫頭那朵給你摘吧，她老了。'] })
  ];
})();
for (const d of DH_NPCS) { DEF[d.id] = d; AFF_GIFT[d.id] = GIFT_JOB[d.job] || GIFT_JOB.drifter; }

/* ---------- 店 ---------- */
Object.assign(SHOPS, {
  dh_fishhall: { n: '凍魚行', buys: ['x'], only: ['dh_zun', 'dh_huang', 'dh_heluo', 'dh_dongyu', 'fish_small', 'fish_silver'], stock: [['dh_dongyu', 4, 9], ['dh_pick', 2, 6], ['salt', 4, 4]] },
  dh_furs: { n: '皮貨鋪', buys: ['beast'], stock: [['dh_hat', 2, 8], ['dh_coat', 2, 28], ['dh_boots', 2, 10]] },
  dh_post: { n: '單狐驛', stock: [['dh_jiu', 6, 4], ['bread', 6, 2], ['ration', 4, 4]] },
  dh_star: { n: '天星貨攤', stock: [['rod_bamboo', 2, 10], ['worm', 10, 1], ['wood', 10, 2], ['tinder', 4, 3], ['pot_hp', 3, 7]] },
  dh_hunt: { n: '獵戶', buys: ['beast'], stock: [['dh_pelt', 1, 18], ['meat', 3, 3]] }
});
for (const id of ['dh_fishhall', 'dh_furs', 'dh_post', 'dh_star', 'dh_hunt']) { SHOPS[id].stock = SHOPS[id].stock.filter(r => ITEMS[r[0]]); SHOP_CASH[id] = id === 'dh_fishhall' ? 160 : 80; }
const DH_SHOPS = ['dh_fishhall', 'dh_furs', 'dh_post', 'dh_star', 'dh_hunt'];

/* ---------- 冷 ---------- */
// 鎮上、村裡、冰部帳邊擋得住風：寒意 +1；其餘 +4（MAPS.danhu.cold 是 getter，clime.js mapCold 讀）
const DH_WARMA = ['凍魚醃場', '單狐', '邊春村', '冰部營帳'];
const dhSheltered = (x, y) => { const a = areaAt(x, y); return !!a && DH_WARMA.includes(a[0]); };
const dhFireNear = (r, kinds) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const x = P.x + dx, y = P.y + dy; if (inb(x, y) && kinds.includes(OB[K(x, y)])) return true; } return false; };
// 屋裡挨著火炕、火塘：每小時 −12（一般屋裡 −6）；屋外靠著火塘：最多 −4
{ const C0 = coldRate; coldRate = function () {
  const r = C0(); if (!dhHere()) return r;
  if (exposure() === 'indoor') return dhFireNear(3, [O.DH_KANG, O.DH_HEARTH]) ? Math.min(r, DH.kang) : r;
  return dhFireNear(2, [O.DH_HEARTH]) ? Math.min(r, DH.hearth) : r;
}; }

/* ---------- 薄冰 ---------- */
function dhBrkList() { const st = S && S.dh; if (!st) return []; if (st.brkD !== gday()) { st.brk = []; st.brkD = gday(); } return st.brk; }
const dhBroken = (k) => CUR_MAP === 'danhu' && !!(S && S.dh) && dhBrkList().includes(k);
{ const p0 = passable; passable = function (x, y, e) { if (inb(x, y) && dhBroken(K(x, y))) return false; return p0(x, y, e); }; }
{ const tm0 = tryMove; tryMove = function (dx, dy, atk) {
  const x = P.x + dx, y = P.y + dy;
  if (S && !S.over && inb(x, y) && dhBroken(K(x, y)) && !entAt(x, y)) { log('冰窟窿，黑水冒著白氣。過不去。'); return false; }
  return tm0(dx, dy, atk);
}; }
{ const MS0 = mapStepped; mapStepped = function () { const r = MS0(); if (dhHere() && !S.over && !S.arrest && !P._away) dhStep(); return r; }; }
function dhStep() {
  const k = K(P.x, P.y); if (GR[k] !== G.DH_THIN) return;
  const st = dhSt();
  if (!st.thinTip) { st.thinTip = 1; UI.emote(P, '!'); UI.float(P.x, P.y, '吱——', '#bfe4ff'); log('腳下的冰吱吱作響，往下一沉。顏色深的那片是薄冰：再踩下去會裂，繞著走。', 'bad'); UI.stopAuto(); return; }
  const f = window.DH_FORCE ? window.DH_FORCE.crack : undefined;
  if (!(f !== undefined ? f : rnd() < DH.crackP * [1, 1, 1.3, 1.6][loadTier()])) return;
  dhFall(k);
}
function dhFall(k) {
  dhBrkList().push(k);
  P.cold = clamp((P.cold || 0) + DH.crackCold, 0, 100);
  UI.float(P.x, P.y, '喀啦！', '#bfe4ff'); edgeFlash('rgba(150,200,240,.7)'); UI.emote(P, '!'); UI.stopAuto();
  log(`腳下的薄冰「喀」一聲裂開，你整個人掉進冰水裡！寒意 +${DH.crackCold}。`, 'bad');
  let best = null;
  for (let r = 1; r <= 8 && !best; r++) for (let dy = -r; dy <= r && !best; dy++) for (let dx = -r; dx <= r; dx++) {
    const x = P.x + dx, y = P.y + dy; if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || !inb(x, y) || GR[K(x, y)] === G.DH_THIN || !passable(x, y) || entAt(x, y)) continue;
    best = [x, y]; break;
  }
  if (best) { P.x = best[0]; P.y = best[1]; P._path = null; }
  log('你手腳並用爬回冰面，渾身濕透、衣裳結了冰——趕緊找火塘或屋裡的火炕烤一烤。', 'bad');
  passTime(20, {}); UI.refresh();
}

/* ---------- 冰洞：鑿、釣 ---------- */
const dhHoleOpen = (k) => dhSt().open[k] === gday();
const dhLeft = (k) => { const u = dhSt().used[k]; return DH.per - (u && u[0] === gday() ? u[1] : 0); };
const dhTool = () => ['dh_pick', 'pickaxe', 'hoe'].find(id => ITEMS[id] && countItem(id)) || null;
const dhWatch = (side, r) => S.ents.find(e => e.k === 'npc' && !e.dead && DEF[e.def] && DEF[e.def].dhSide === side && e.st !== 's' && mdist(e, P) <= r) || null;
function dhPermitWhy(z) {
  if (z === 'xw' && !countItem('dh_tag') && dhWatch('xw', 14)) return '玄武兵盯著官漁場：沒有漁牌不許下竿・湖南岸的什長賣漁牌';
  if (z === 'bb' && dhSt().bb < DH.bbFish) return `冰部的漁場，外人不許下竿・先跟冰部換換東西、攢點交情（現在 ${dhSt().bb}，要 ${DH.bbFish}）`;
  return '';
}
const DH_FISH = {
  pub: [['fish_small', 35], ['dh_zun', 55], ['dh_huang', 8], ['dh_heluo', 2]],
  xw: [['dh_zun', 55], ['dh_huang', 30], ['fish_silver', 10], ['dh_heluo', 5]],
  bb: [['dh_zun', 40], ['dh_huang', 40], ['fish_silver', 10], ['dh_heluo', 10]]
};
function dhChisel(k, go) {
  const tool = dhTool(); if (!tool) return log(needLine('冰洞', needItem('dh_pick', '單狐凍魚行有')), 'bad');
  if (!go) return actRing(DH.chisel, '鑿冰洞', () => dhChisel(k, 1));
  if (!passTime(DH.chisel, { fat: 2 })) return;
  dhSt().open[k] = gday(); OVAR[k] = 1;
  log(`你用${ITEMS[tool].n}把夜裡凍上的冰一下一下鑿開，露出黑沉沉的湖水。`, 'good'); UI.refresh();
}
function dhFish(k, go) {
  const z = DH_HOLEZ[k];
  if (dhLeft(k) <= 0) return log('這個冰洞今天釣不到了，魚都散了。');
  if (!go) return actRing(DH.fishMins, '冰釣', () => dhFish(k, 1));
  if (z === 'xw' && !countItem('dh_tag')) log('四下沒有玄武兵，你偷偷在官洞下了竿。');
  if (!passTime(DH.fishMins, { fat: 2 })) return;
  const bait = fishBaitId(), F = window.FISH_FORCE || {};
  if (!(F.bite !== undefined ? F.bite : rnd() < DH.bite * (bait ? 1 : 0.8))) { gainProf('diao', 1); log('冰洞裡的浮漂一動也不動，手倒凍僵了。'); UI.refresh(); return; }
  if (bait) takeItems(bait, 1);
  const u = dhSt().used; u[k] = [gday(), (u[k] && u[k][0] === gday() ? u[k][1] : 0) + 1];
  const id = F.id || pickWt(DH_FISH[z].concat(typeof bsxHoleFish === 'function' ? bsxHoleFish(z) : []));   // 本地魚（bsx_food.js）
  if (FISH_KINDS[id] && FISH_KINDS[id].big) fishFight(id, null); else fishLand(id, null);
}
Object.assign(ODEF[O.DH_HOLE], {
  use(x, y, k) {
    const why = dhPermitWhy(DH_HOLEZ[k]); if (why) { log(needLine('冰洞', why), 'bad'); const w = dhWatch(DH_HOLEZ[k], 14); if (w) say(w, DH_HOLEZ[k] === 'xw' ? '沒漁牌？離洞遠點！' : '外人。走開。'); return; }
    if (!dhHoleOpen(k)) return dhChisel(k);
    if (!fishRod()) return log(needLine('冰洞', needItem('rod_bamboo', '單狐天星貨攤有')), 'bad');
    dhFish(k);
  },
  hint(k) {
    const z = DH_HOLEZ[k], why = dhPermitWhy(z), open = dhHoleOpen(k);
    if (why) return { how: '撞上去', act: open ? '冰釣' : '鑿冰洞', t: '', st: DH_ZNAME[z] + '・' + why, off: true };
    if (!open) return { how: '撞上去', act: '鑿冰洞', t: DH.chisel + ' 分', st: `${DH_ZNAME[z]}・夜裡凍上了`, off: !dhTool(), need: dhTool() ? '' : needItem('dh_pick', '單狐凍魚行有') };
    return { how: '撞上去', act: '冰釣', t: '半小時', st: `${DH_ZNAME[z]}・今天還有 ${Math.max(0, dhLeft(k))} 尾`, off: !fishRod() || dhLeft(k) <= 0 };
  }
});

/* ---------- 漁場之爭、換貨、醃場、漁牌 ---------- */
const dhStand = (side, n, why) => { const st = dhSt(); st[side] += n; log(`${side === 'xw' ? '玄武軍' : '北海冰部'}${n > 0 ? '記下了你的好' : '記下了這筆帳'}（${n > 0 ? '+' : ''}${n}，現在 ${st[side]}）${why ? '：' + why : ''}。`, n > 0 ? 'good' : 'bad'); };
const dhTagPrice = () => dhSt().xw < 0 ? DH.tag * 2 : DH.tag;
const DH_TRADE = [['dh_zun', 3, 'dh_bone', 1], ['dh_jiu', 1, 'dh_pelt', 1], ['ration', 2, 'dh_huang', 1]];
function dhBarter(i) {
  const [g, n, t, m] = DH_TRADE[i], st = dhSt();
  if (st.bb < -1 || countItem(g) < n) return false;
  takeItems(g, n); addItem(t, m); log(`你拿 ${n} 個${ITEMS[g].n}換了 ${m} 個${ITEMS[t].n}。`, 'good');
  if (st.trade < 3) { st.trade++; dhStand('bb', 1, '換了東西'); }
  UI.refresh(); return true;
}
function dhSaltWhy() { const h = hour(), B = DH.salt; if (h < B.from || h >= B.to) return '缸都封了，明天一早再來'; if (dhSt().salt === day()) return '今天的工做過了'; return ''; }
function dhSaltWork(e, go) {
  const why = dhSaltWhy(); if (why) return log(why + '。', 'bad');
  if (!go) return actRing(DH.salt.mins, '醃魚', () => dhSaltWork(e, 1));
  if (!passTime(DH.salt.mins, { fat: 4 })) { if (!S.over) log('你被打斷了，這缸沒醃完，老醃工不給錢。', 'bad'); return; }
  dhSt().salt = day(); P.gold += DH.salt.pay;
  log(`你把一筐筐冰鱒剖開、抹鹽、碼進缸裡，手凍得沒了知覺。老醃工數了 ${DH.salt.pay} 兩給你。`, 'good');
  if (e && !e.dead) say(e, '手腳俐落！明天還來？'); UI.refresh();
}
function dhPickle(e, go) {
  if (countItem('dh_zun') < 3 || !countItem('salt')) return log('要冰鱒三尾、粗鹽一包。', 'bad');
  if (!go) return actRing(DH.pickle, '醃凍魚', () => dhPickle(e, 1));
  if (!passTime(DH.pickle, { fat: 2 })) return;
  takeItems('dh_zun', 3); takeItems('salt', 1); addItem('dh_dongyu', 3);
  log('你把三尾冰鱒抹了鹽，在鹽水池裡泡過，掛到外頭一凍，成了三條硬邦邦的凍魚。', 'good'); UI.refresh();
}
function dhBuyTag() {
  const c = dhTagPrice(); if (countItem('dh_tag')) return '「你已經有一塊了。」'; if (P.gold < c) return '「銀子不夠。」';
  P.gold -= c; addItem('dh_tag', 1); log(`你付了 ${c} 兩，領了一塊漁牌。`, 'good'); UI.refresh();
  return dhSt().xw < 0 ? '「幫冰部搬東西的人，價錢加倍。拿去。」' : '「帶在身上，官洞隨你下竿。」';
}
function dhQ1() {
  const st = dhSt(), q = st.q1;
  if (!q) { st.q1 = { st: 'on' }; dhSync(); return '「冰部的小子又摸到官洞來了，東邊那排。去把他趕走。」'; }
  if (q.st === 'on' && !q.chased) return '「人還在東邊那排冰洞邊，去趕。」';
  if (q.st === 'on') {
    q.st = 'done'; P.gold += 10; const tag = !countItem('dh_tag'); if (tag) addItem('dh_tag', 1);
    log(`什長給了你 10 兩${tag ? '，還有一塊漁牌' : ''}。`, 'good'); dhStand('xw', 2, '巡了冰洞'); UI.refresh();
    return '「好。以後官洞隨你下竿。」';
  }
  return '「漁場這陣子安靜多了。」';
}
function dhQ2() {
  const st = dhSt(), q = st.q2;
  if (!q) { st.q2 = { st: 'on' }; return '「玄武把我們的網和竿子扣在湖南岸的棚子裡。拿回來。」'; }
  if (q.st === 'on' && !q.got) return '「棚子在玄武的哨旁邊。兵睡了再去。」';
  if (q.st === 'on') { q.st = 'done'; addItem('dh_bone', 1); log('頭人收下漁具，從懷裡摸出一個骨雕給你。', 'good'); dhStand('bb', 3, '要回了漁具'); UI.refresh(); return '「北海記得你。」'; }
  return '「冰部的洞，你可以下竿。」';
}
Object.assign(HB, { dh_tag: ['dogtag', '漁牌'], dh_q1: ['ui_quest', '巡冰洞'], dh_q2: ['ui_quest', '要回漁具'], dh_salt: ['salt', '醃魚'], dh_pickle: ['salt', '醃凍魚'], dh_wall: ['ui_rumor', '問牆外'],
  dh_t0: ['parcel', '換貨'], dh_t1: ['parcel', '換貨'], dh_t2: ['parcel', '換貨'] });
{ const to0 = talkOpts; talkOpts = function (e, sub, atk) {
  const o = to0(e, sub, atk); if (sub || e.k !== 'npc' || e.st === 's' || !/^dh_/.test(e.def)) return o;
  const i0 = o.findIndex(x => x.act === 'gift' || x.act === 'crime'), at = i0 < 0 ? o.length : i0, add = (x) => o.splice(at, 0, x), st = dhSt();
  if (e.def === 'dh_xwchief') {
    add({ act: 'dh_tag', label: '買漁牌', extra: countItem('dh_tag') ? '已經有了' : `${dhTagPrice()} 兩`, dis: !!countItem('dh_tag') || P.gold < dhTagPrice() });
    if (!st.q1 || st.q1.st === 'on') add({ act: 'dh_q1', label: !st.q1 ? '幫忙巡冰洞' : st.q1.chased ? '回報：趕走了' : '巡冰洞', extra: !st.q1 ? '趕走偷釣的・冰部會記得' : st.q1.chased ? '10 兩・漁牌' : '人在東邊那排冰洞' });
  }
  if (e.def === 'dh_bbchief' && (!st.q2 || st.q2.st === 'on')) add({ act: 'dh_q2', label: !st.q2 ? '幫忙要回漁具' : st.q2.got ? '交還漁具' : '要回漁具', extra: !st.q2 ? '玄武會記得' : st.q2.got ? '骨雕・冰部交情 +3' : '扣押棚在玄武的哨邊' });
  if (e.def === 'dh_bbtrade') DH_TRADE.forEach(([g, n, t, m], i) => add({ act: 'dh_t' + i, label: `${ITEMS[g].n} ×${n} 換 ${ITEMS[t].n} ×${m}`, extra: st.bb < -1 ? '他們不跟你換' : `身上 ${countItem(g)}・交情 ${st.bb}`, dis: st.bb < -1 || countItem(g) < n }));
  if (e.def === 'dh_salter') {
    const w = dhSaltWhy(); add({ act: 'dh_salt', label: '幫醃一缸', extra: w || `${DH.salt.mins / 60} 小時・工錢 ${DH.salt.pay} 兩`, dis: !!w });
    add({ act: 'dh_pickle', label: '醃自己的魚', extra: `冰鱒 3＋粗鹽 1 → 凍魚 3・身上冰鱒 ${countItem('dh_zun')}`, dis: countItem('dh_zun') < 3 || !countItem('salt') });
  }
  if (e.def === 'dh_wallg') add({ act: 'dh_wall', label: '問牆外', extra: '冰牆西關' });
  return o;
}; }
{ const ip0 = interactPanel; interactPanel = function (e, line) {
  ip0(e, line); if (!HEAD || HEAD.e !== e || !HEAD.on || !/^dh_/.test(e.def)) return;
  const H = HEAD.on, done = function (s) { if (HEAD === this) this.line = s; };
  H.dh_tag = function () { done.call(this, dhBuyTag()); };
  H.dh_q1 = function () { done.call(this, dhQ1()); };
  H.dh_q2 = function () { done.call(this, dhQ2()); };
  H.dh_salt = function () { dhSaltWork(e); done.call(this, lastLog()); };
  H.dh_pickle = function () { dhPickle(e); done.call(this, lastLog()); };
  H.dh_wall = function () { done.call(this, '「牆外的事，不是你該問的。」他朝牆上的烽台看了一眼，不再說話。'); };
  DH_TRADE.forEach((r, i) => { H['dh_t' + i] = function () { done.call(this, dhBarter(i) ? '她點點頭，把東西推過來。' : '她搖頭。'); }; });
}; }
// 偷釣的人、扣押棚
Object.assign(ODEF[O.DH_POACHER], {
  use() {
    UI.choice('偷釣的人', '一個冰部的年輕人縮在官洞邊，竿子插在冰裡，看見你就往後縮。', [['趕走他（冰部交情 −2）', () => {
      const q = dhSt().q1; if (q) q.chased = 1; dhSync(); dhStand('bb', -2, '趕走了冰部的人');
      log('你一揮手，他抓起竿子就往北邊跑，邊跑邊回頭瞪你。回去跟什長說一聲。', 'sys'); UI.refresh();
    }], ['不管他']]);
  },
  hint() { return { how: '撞上去', act: '趕走偷釣的', t: '', st: '巡冰洞', off: false }; }
});
Object.assign(ODEF[O.DH_SEIZE], {
  use(x, y, k) {
    const q = dhSt().q2;
    if (!q || q.st !== 'on' || q.got) return UI.info('扣押棚', '油布底下堆著漁網、竿子、冰鑹，掛著一塊木牌：「越界者，漁具沒入。—— 玄武」');
    const w = dhWatch('xw', 9); if (w) { log('守兵就在旁邊，拿不走。等天黑他們回哨裡睡了再來。', 'bad'); say(w, '那是扣下的東西，別碰。'); return; }
    actRing(20, '翻出漁具', () => { if (!passTime(20, {})) return; q.got = 1; dhSync(); log('你從油布底下抽出冰部的網和竿子，捆成一捆扛在背上。送回冰部營帳。', 'good'); UI.refresh(); });
  },
  hint() { const q = dhSt().q2, on = q && q.st === 'on' && !q.got; return { how: '撞上去', act: on ? '拿回漁具' : '看扣押棚', t: on ? '20 分' : '', st: on && dhWatch('xw', 9) ? '守兵醒著' : '', off: !!(on && dhWatch('xw', 9)) }; }
});
const dhInfo = (act) => ({ how: '撞上去', act, t: '', st: '', off: false });
Object.assign(ODEF[O.DH_WGATE], { use() { UI.info('冰牆西關', '關門嵌在冰裡，兩扇鐵皮門上橫著三道鐵鍊。門縫裡吹出來的風，比這邊還冷。\n守兵說：「牆外的事，不是你該問的。」\n\n（關門不開。）'); }, hint() { return { how: '撞上去', act: '看關門', t: '', st: '關著', off: true }; } });
for (const o of [O.DH_WALL, O.DH_BEACON]) Object.assign(ODEF[o], { use() { UI.info('冰牆', '數丈高的冰壁，從東到西看不到頭。冰裡凍著石塊、斷槍，還有說不清是什麼的黑影。牆頂每隔一段一座烽台，夜裡亮著火。'); }, hint() { return dhInfo('看冰牆'); } });
Object.assign(ODEF[O.DH_FLAG], { use(x, y, k) { UI.info('漁場的旗', (OVAR[k] | 0) ? '白底藍魚骨，北海冰部的旗。旗桿底下堆著一圈冰磚，凍得跟湖連成一塊。' : '黑底的龜蛇旗，玄武軍的。旗桿上刻著一道道新痕——每往北挪一步，就刻一道。'); }, hint() { return dhInfo('看旗'); } });
Object.assign(ODEF[O.DH_CARVE], { use(x, y, k) { UI.info('冰雕', ['一尾立起來的魚，鱗片一片片刻出來，眼睛是一粒黑石。', '一頭站起來的熊，張著嘴。冰部的人說那是北海的守護。', '一根冰柱，上上下下刻滿了人臉，每張臉都閉著眼。'][OVAR[k] | 0]); }, hint() { return dhInfo('看冰雕'); } });
Object.assign(ODEF[O.DH_STALL], { use(x, y) { const e = S.ents.find(q => !q.dead && q.def === 'dh_star' && mdist(q, { x, y }) <= 3); if (e) UI.interact(e); else UI.info('天星貨攤', '藍布棚底下堆著貨箱。夥計不在。'); }, hint() { return dhInfo('找夥計買賣'); } });

/* ---------- 生成 ---------- */
function buildDanhu() {
  GR = new Uint16Array(MW * MH).fill(G.DH_SNOW); OB = new Uint16Array(MW * MH); ROAD = new Uint8Array(MW * MH); ZN = new Int16Array(MW * MH).fill(-1); BIN = new Int16Array(MW * MH).fill(-1);
  const put = (x, y, o, v) => { if (!inb(x, y)) return; const k = K(x, y); OB[k] = o; if (v !== undefined) OVAR[k] = v; };
  const wide = (x, y, o, v) => { put(x, y, o, v); put(x + 1, y, O.WIDE); };
  const gset = (x, y, g) => { if (inb(x, y)) GR[K(x, y)] = g; };
  const rect = (x0, y0, x1, y1, fn) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inb(x, y)) fn(x, y); };
  const road = (x, y) => { gset(x, y, G.DH_PACK); ROAD[K(x, y)] = 1; };
  const sign = (x, y, t) => { put(x, y, O.SIGN); SIGNS[K(x, y)] = t; };
  const st = S && S.dh;
  // 冰湖：橢圓加雜訊；薄冰一片片散在湖裡（冰洞、旗、岸邊兩格不結薄冰）
  rect(26, 21, 90, 47, (x, y) => { if (((x - 58) / 30) ** 2 + ((y - 34) / 11) ** 2 + (vnoise(x / 4, y / 4, 941) - .5) * .3 < 1) gset(x, y, G.DH_ICE); });
  for (const [x, y] of DH_HOLES.concat(DH_FLAGS, [DH_POACH_AT])) rect(x - 1, y - 1, x + 1, y + 1, (a, b) => gset(a, b, G.DH_ICE));
  const nearKeep = (x, y) => DH_HOLES.concat(DH_FLAGS, [DH_POACH_AT]).some(([a, b]) => Math.abs(a - x) <= 2 && Math.abs(b - y) <= 2);
  rect(26, 21, 90, 47, (x, y) => {
    if (GR[K(x, y)] !== G.DH_ICE || nearKeep(x, y) || (y >= 33 && y <= 35 && x >= 50 && x <= 66)) return;
    let shore = false; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (inb(x + dx, y + dy) && GR[K(x + dx, y + dy)] !== G.DH_ICE && GR[K(x + dx, y + dy)] !== G.DH_THIN) shore = true;
    if (!shore && vnoise(x / 4.5, y / 3.5, 942) > .66) gset(x, y, G.DH_THIN);
  });
  // 冰牆：北緣四排牆頂、第五排牆面；烽台、西關
  rect(0, 0, MW - 1, 3, (x, y) => { gset(x, y, G.DH_WALLTOP); put(x, y, O.DH_WALLB); });
  for (let x = 0; x < MW; x++) put(x, 4, O.DH_WALL, (h2(x, 4, 943) * 4) | 0);
  for (const x of [10, 34, 58, 82, 104]) put(x, 4, O.DH_BEACON);
  put(18, 4, O.DH_WGATE); put(19, 4, O.WIDE); put(20, 4, O.WIDE);
  // 凍土：牆根一條、荒坡一大塊
  rect(0, 5, MW - 1, 6, (x, y) => { if (vnoise(x / 3, y, 944) > .45) gset(x, y, G.DH_SOIL); });
  rect(76, 6, 108, 18, (x, y) => { if (vnoise(x / 5, y / 5, 945) > .5) gset(x, y, G.DH_SOIL); });
  // 路：南口進來直通湖岸；鎮上的街；往邊春村；往冰牆下
  rect(55, 46, 56, MH - 1, road); rect(9, 58, 54, 59, road); rect(57, 66, 104, 66, road); rect(94, 67, 94, 67, road);
  rect(22, 7, 22, 20, road); rect(22, 20, 30, 20, road);
  // 屋子
  for (const b of DH_BLD) {
    const bi = BIDX[b.id], x1 = b.x + b.w - 1, y1 = b.y + b.h - 1;
    rect(b.x, b.y, x1, y1, (x, y) => { ZN[K(x, y)] = bi; BIN[K(x, y)] = bi; gset(x, y, b.floor); put(x, y, x === b.x || x === x1 || y === b.y || y === y1 ? b.wall : 0); });
    for (const [x, y, d] of b.doors) { put(x, y, O.DOOR); DOORS[K(x, y)] = Object.assign({ b: bi }, d); }
    for (const [x, y] of b.wins) put(x, y, O.WIN_H);
  }
  // 屋裡：火炕、床、桌、皮架、凍魚、缸
  wide(23, 51, O.DH_KANG); wide(29, 51, O.DH_KANG); put(32, 51, O.BED); put(31, 55, O.TABLE); put(30, 55, O.CHAIR); put(32, 55, O.CHAIR);   // 客店
  put(11, 52, O.BED); put(12, 52, O.HIDERACK); put(13, 52, O.HIDERACK); put(17, 52, O.TABLE); put(18, 52, O.SHELF);   // 皮貨鋪
  put(46, 51, O.BED); for (const x of [37, 39]) put(x, 51, O.DH_RACK, x % 2); put(37, 55, O.DH_VAT, 1); put(37, 56, O.DH_VAT, 0); put(44, 51, O.DH_HEARTH);   // 凍魚行
  put(39, 62, O.BED); put(41, 66, O.BED); wide(46, 62, O.DH_KANG); put(48, 66, O.TABLE);   // 驛
  put(25, 62, O.BED); put(25, 64, O.BED); wide(29, 65, O.DH_KANG);   // 漁家
  put(13, 62, O.BED); wide(17, 65, O.DH_KANG);   // 醃工
  put(61, 48, O.BED); put(63, 48, O.BED); put(67, 48, O.DH_HEARTH); put(66, 50, O.RACK);   // 玄武的哨
  put(87, 62, O.BED); wide(90, 62, O.DH_KANG); put(101, 61, O.BED); wide(99, 61, O.DH_KANG); wide(92, 71, O.DH_KANG); put(96, 69, O.BED);   // 邊春村
  // 屋與屋之間的橫桿，掛滿凍魚
  rect(20, 51, 21, 56, (x, y) => { if ((x + y) % 2 === 0) put(x, y, O.DH_RACK, y % 2); });
  rect(34, 50, 35, 56, (x, y) => { if ((x + y) % 2 === 0) put(x, y, O.DH_RACK, y % 2); });
  for (const [x, y] of [[21, 62], [22, 64], [33, 62], [35, 64], [36, 62], [9, 60], [50, 57], [48, 58 + 2]]) put(x, y, O.DH_RACK, (x + y) % 2);
  // 天星貨攤、驛的矮馬、火塘
  wide(51, 55, O.DH_STALL); put(51, 63, O.DH_PONY); put(34, 60, O.DH_HEARTH); put(53, 61, O.DH_HEARTH);
  // 凍魚醃場：鹽水池、醃缸、一圈矮柵
  rect(10, 69, 33, 75, (x, y) => { if (y === 75 || x === 10 || x === 33) put(x, y, O.FENCE); });
  for (let x = 12; x <= 17; x++) put(x, 70, O.DH_BRINE); for (let x = 24; x <= 31; x += 2) { put(x, 70, O.DH_VAT, (x / 2) % 2); put(x, 73, O.DH_VAT, 1 - (x / 2) % 2); }
  for (let x = 12; x <= 18; x += 3) put(x, 73, O.DH_RACK, x % 2); put(20, 69, O.FENCE);
  // 漁場：冰洞、兩面旗、玄武的扣押棚
  for (const [x, y] of DH_HOLES) put(x, y, O.DH_HOLE, st && st.open && st.open[K(x, y)] === gday() ? 1 : 0);
  for (const [x, y, v] of DH_FLAGS) put(x, y, O.DH_FLAG, v);
  put(...DH_SEIZE_AT, O.DH_SEIZE, st && st.q2 && st.q2.got ? 1 : 0);
  // 冰部營帳：圓帳、冰雕、火塘、旗
  for (const [x, y] of DH_YURTS) wide(x, y, O.DH_YURT, (x + y) % 2);
  put(96, 24, O.DH_CARVE, 0); put(102, 27, O.DH_CARVE, 1); put(91, 25, O.DH_CARVE, 2); put(98, 25, O.DH_HEARTH); put(90, 31, O.DH_FLAG, 1);
  // 冰牆下：難民棚（獸皮頂、冰磚邊，南邊敞著）、火塘；荒坡上的黑石
  for (const sx of [26, 32, 38]) { for (let x = sx; x <= sx + 3; x++) put(x, 9, O.DH_HIDEW, x % 2); for (const y of [10, 11]) { put(sx, y, O.DH_ICEB, y % 2); put(sx + 3, y, O.DH_ICEB, (y + 1) % 2); } put(sx + 1, 10, O.MAT); }
  put(35, 14, O.DH_HEARTH);
  // 南口雪道：石堆路標、埋了一半的車
  for (const [x, y] of [[53, 72], [58, 68], [57, 56], [58, 50]]) put(x, y, O.DH_CAIRN);
  wide(58, 75, O.DH_CART);
  // 路牌
  sign(54, 76, `「單狐」\n北：單狐鎮、冰湖漁場（湖南岸是玄武軍的哨）\n東：邊春村\n南：回鎮西北郊・北口關（約 ${DH.hours} 個時辰）\n—— 單狐驛`);
  sign(54, 47, '「冰湖漁場」\n南半邊：玄武軍官漁場，憑漁牌下竿\n北半邊：北海冰部的漁場\n顏色深的是薄冰，別踩！\n西邊兩個公洞，誰都能釣');
  sign(24, 7, '「冰牆西關」\n關門不開。\n—— 玄武軍');
  sign(57, 64, '「往邊春村」');
  // 植被：西邊、東邊兩片雲杉林，其餘稀稀的禿樹與黑石；荒坡黑石多
  const busy = (x, y) => (x >= 8 && x <= 54 && y >= 48 && y <= 76) || (x >= 84 && x <= 105 && y >= 58 && y <= 73) || (x >= 88 && x <= 106 && y >= 19 && y <= 32) || (x >= 24 && x <= 44 && y >= 7 && y <= 15) || (x >= 58 && x <= 72 && y >= 46 && y <= 54);
  for (let y = 5; y < MH; y++) for (let x = 0; x < MW; x++) {
    const k = K(x, y), g = GR[k], r = h2(x, y, 946); if (OB[k] || ROAD[k] || ZN[k] >= 0) continue;
    if (x < 2 || x > MW - 3 || y === MH - 1) { if (Math.abs(x - 55.5) > 1) put(x, y, r < .6 ? O.DH_SPRUCE : O.DH_BROCK, (r * 7 | 0) % (r < .6 ? 2 : 3)); continue; }
    if (g !== G.DH_SNOW && g !== G.DH_SOIL || busy(x, y)) continue;
    const roadNear = DIRS.some(([dx, dy]) => inb(x + dx, y + dy) && ROAD[K(x + dx, y + dy)]); if (roadNear) continue;
    const west = x < 24 && y > 17 && y < 50, east = x > 86 && y > 33 && y < 58, slope = x > 76 && y < 19;
    if (west || east) { if (r < .28) put(x, y, O.DH_SPRUCE, (r * 100 | 0) % 2); else if (r < .32) put(x, y, O.DH_BARE, (r * 100 | 0) % 2); }
    else if (slope) { if (r < .1) put(x, y, O.DH_BROCK, (r * 100 | 0) % 3); else if (r < .13) put(x, y, O.DH_BARE, 0); }
    else if (r < .025) put(x, y, O.DH_SPRUCE, (r * 1000 | 0) % 2); else if (r < .04) put(x, y, O.DH_BARE, (r * 1000 | 0) % 2); else if (r < .05) put(x, y, O.DH_BROCK, (r * 1000 | 0) % 3);
  }
  // 窩、人站的格子清空；獸跡
  const natural = (o) => o === O.DH_SPRUCE || o === O.DH_BARE || o === O.DH_BROCK;
  for (const l of DH_LAIRS) { rect(l.x - 2, l.y - 2, l.x + 2, l.y + 2, (x, y) => { if (natural(OB[K(x, y)])) OB[K(x, y)] = 0; }); if (l.tr) put(...l.tr, O.TRACK); }
  for (const d of DH_NPCS) for (const q of [d.pos].concat(d.sched.map(s => [s[1], s[2]]))) rect(q[0] - 1, q[1] - 1, q[0] + 1, q[1] + 1, (x, y) => { if (natural(OB[K(x, y)])) OB[K(x, y)] = 0; });
  dhSync();
  exitPlace('danhu');
  placeNodes(DH_ENTRY);
  DH_SMOKE = DH_YURTS.map(([x, y]) => [x + 1, y - 1]);
  for (let k = 0; k < MW * MH; k++) if (OB[k] === O.DH_KANG || OB[k] === O.DH_HEARTH) DH_SMOKE.push([k % MW, ((k / MW) | 0) - 1]);   // 火炕的煙囪、火塘冒煙
  LIGHTS.length = 0;
  for (let k = 0; k < MW * MH; k++) { const o = OB[k]; if (o && ODEF[o].l) LIGHTS.push({ x: k % MW, y: (k / MW) | 0, r: ODEF[o].l, o }); }
}
// 冰洞的樣子跟著今天鑿沒鑿；偷釣的人、扣押棚跟著兩件事
function dhSync() {
  if (CUR_MAP !== 'danhu' || !S) return; const st = dhSt();
  for (const [x, y] of DH_HOLES) OVAR[K(x, y)] = st.open[K(x, y)] === gday() ? 1 : 0;
  const pk = K(...DH_POACH_AT), want = st.q1 && st.q1.st === 'on' && !st.q1.chased;
  if (want && !OB[pk]) OB[pk] = O.DH_POACHER; else if (!want && OB[pk] === O.DH_POACHER) OB[pk] = 0;
  OVAR[K(...DH_SEIZE_AT)] = st.q2 && st.q2.got ? 1 : 0;
}
function danhuTick() {
  if (!S.shops.dh_fishhall) for (const id of DH_SHOPS) { S.shops[id] = SHOPS[id].stock.map(([i, n]) => ({ id: i, n })); shopCash(id); }
  dhSync();
}
// 客店的火炕：六兩，睡到天亮
{ const L0 = fzLodge; fzLodge = function (e) {
  if (e.def !== 'dh_innwife') return L0(e);
  const no = lawRefuse(e); if (no) { log(no, 'npc'); return false; }
  const c = lodgeCost(DH.lodge); if (P.gold < c) { log('銀兩不足。', 'bad'); return false; }
  P.gold -= c; P.x = 25; P.y = 52; P._path = null; log(`你付了 ${c} 兩，脫了靴子爬上火炕。炕面燙得人直哼哼，外頭的風聲一下子遠了。`, 'sys'); sleepUntilMorning({ bunk: 1 }); return true;
}; }

const DH_EXITS = [{ to: 'xibei', x: 56, y: MH - 1, hours: DH.hours }];
MAPS.danhu = {
  out: 1, name: '單狐與冰牆', region: 'beishan', wx: 'danhu', entry: DH_ENTRY,
  desc: `過了北口關，雪道往北一走就是一整天：約 ${DH.hours} 個時辰，路上沒有人家。乾糧帶夠，衣裳穿厚——到了北山，沒有禦寒的衣物在野外撐不過半天。`,
  dawn: '天亮了。冰洞夜裡又凍上了，單狐的煙囪一根根冒起白煙。',
  areas: DH_AREAS, lairs: DH_LAIRS, layout: DH_LAYOUT, exits: DH_EXITS,
  marks: [['冰牆西關', 19, 6], ['漁場爭界', 58, 30], ['難民棚', 32, 7]],
  spec: ['dh_dongyu', 'dh_zun', 'dh_huang', 'dh_pelt', 'dh_lian', 'dh_jiu', 'dh_bone'],
  get cold() { return P && dhSheltered(P.x, P.y) ? DH.coldIn : DH.cold; },
  ground: dhGround, fx: (...a) => danhuFx(...a), tick: danhuTick, build: buildDanhu,
  init() { dhSt(); for (const d of DH_NPCS) { const e = mkNpc(d); S.ents.push(e); refreshBag(e); } danhuTick(); beastInit(); }
};

/* ---------- 鎮西北郊的北口關開關：出口、過關錢、守關兵的話（包一層，不改 map_xibei.js） ---------- */
MAPS.xibei.exits.push({ to: 'danhu', x: 56, y: 0, hours: DH.hours });
{ const B0 = MAPS.xibei.build; MAPS.xibei.build = function () {
  B0();
  for (let y = 0; y <= 4; y++) { const k = K(56, y); if (OB[k] !== O.EXIT) OB[k] = 0; GR[k] = G.SCREE; ROAD[k] = 1; }
  OB[K(58, 5)] = 0; OB[K(54, 5)] = 0; OB[K(58, 5)] = O.SIGN; SIGNS[K(58, 5)] = `「北口關」\n往北：北山・單狐（約 ${DH.hours} 個時辰）\n過關錢 ${DH.toll} 兩，白虎、玄武各抽一份。\n—— 白虎軍・玄武軍`;
  exitPlace('xibei');
}; }
{ const EA0 = exitAsk; exitAsk = function (x, y) {
  const e = mapId() === 'xibei' && exitAt(x, y); if (!e || e.to !== 'danhu') return EA0(x, y);
  const T = MAPS.danhu, ok = P.gold >= DH.toll;
  UI.choice('北口關', `${T.desc}\n\n過關錢 ${DH.toll} 兩，白虎、玄武各抽一份。`, [[ok ? `繳 ${DH.toll} 兩，動身（約 ${e.hours} 小時）` : `過關錢 ${DH.toll} 兩（銀兩不足）`, ok ? () => { P.gold -= DH.toll; log(`你繳了 ${DH.toll} 兩過關錢。守關的兵把門推開半扇。`, 'sys'); exitGo(e); } : null], ['留下']]);
}; }
Object.assign(ODEF[O.XB_GATE], { use() { UI.info('北口關', `關門開了半扇，白虎旗和玄武旗各插一邊。門外是往北山的雪道。\n守關的兵說：「過關錢 ${DH.toll} 兩，兩邊各抽一份。」`); }, hint() { return { how: '撞上去', act: '看關門', t: '', st: '開了半扇・往北從中間走', off: true }; } });
if (DEF.xb_g1) DEF.xb_g1.lines = ['兩邊談妥了，門開半扇。過關錢十兩。', '往北走一天到單狐。沒有皮襖別去。'];
if (DEF.xb_g2) DEF.xb_g2.lines = ['錢交了就過，白虎、玄武各抽一份。', '北邊冷得能把人凍成柱子。'];
{ const ip0 = interactPanel; interactPanel = function (e, line) {
  ip0(e, line); if (!HEAD || HEAD.e !== e || !HEAD.on || !DEF[e.def] || !DEF[e.def].north) return;
  HEAD.on.xb_north = function () { this.line = `「北邊？兩邊的軍爺談妥了：門開半扇，過關錢 ${DH.toll} 兩，白虎、玄武各抽一份。往北走一天，就是單狐。」`; };
}; }

/* ---------- 說明頁 ---------- */
HELP_CAT['單狐與冰牆'] = 4; HELP_LEAD['單狐與冰牆'] = '北山的冰湖與冰牆：鎮西北郊北口關往北一天。冷得要命，穿皮貨鋪的衣帽靴、喝燒酒、睡火炕；冰洞冰釣，兩邊軍民搶漁場。';
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(); p.push(['單狐與冰牆', kv([
    ['怎麼去', `鎮西北郊北口關，繳 ${DH.toll} 兩過關錢，往北約 ${DH.hours} 個時辰`],
    ['冷', `野外每小時寒意 +${DH.cold}（鎮上、村裡、冰部帳邊 +${DH.coldIn}）。皮貨鋪的皮帽、厚襖、氈靴合起來禦寒 4；燒酒三個時辰禦寒 +2；屋裡挨著火炕、火塘每小時 −12，屋外靠著火塘最多 −4`],
    ['冰洞', `撞冰洞：先用冰鑹（凍魚行）、礦鎬或鋤頭鑿開（${DH.chisel} 分，天亮又凍上），再冰釣（半小時，一洞一天 ${DH.per} 尾）。西邊兩個公洞誰都能釣；南半邊官漁場要漁牌（什長賣 ${DH.tag} 兩），玄武兵睡了沒人管；北半邊冰部漁場要冰部交情 ${DH.bbFish}`],
    ['魚', '冰鱒最多；白鰉、何羅魚要拉竿；凍魚行收'],
    ['薄冰', `顏色深的冰。第一次踩上去只會吱吱響；之後每步五成裂開，掉進冰水寒意 +${DH.crackCold}，爬回冰面要找火烤。裂口天亮凍回去`],
    ['醃場', `老醃工那裡幫醃一缸：${DH.salt.from}–${DH.salt.to} 點，${DH.salt.mins / 60} 小時 ${DH.salt.pay} 兩，一天一次；冰鱒 3＋粗鹽 1 醃成凍魚 3`],
    ['漁場之爭', '玄武什長：巡冰洞趕走偷釣的（10 兩、漁牌；冰部交情 −2）。冰部頭人：從玄武哨邊的扣押棚拿回漁具，守兵醒著拿不走（骨雕、冰部交情 +3；玄武記仇，漁牌漲價）'],
    ['冰部', '換貨的人不收銀子：冰鱒 3 換骨雕、燒酒換雪狼皮、乾糧 2 換白鰉。前三次各加交情 1'],
    ['住', `單狐客店的火炕 ${DH.lodge} 兩，睡到天亮`],
    ['敵人', '雪狼（夜裡成群，西邊林子；掉雪狼皮）、諸懷（荒坡，很強）、冰屍（夜裡難民棚外）'],
    ['特產', '凍魚、冰鱒、白鰉、雪狼皮、雪蓮、燒酒、骨雕']])]);
  return p;
}; }
