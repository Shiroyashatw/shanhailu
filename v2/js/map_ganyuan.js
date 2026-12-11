'use strict';
/* V2-SB 南山・甘淵與射日崖（圖 ganyuan，大區 nanshan）：青丘東口往東約八小時。太陽洗澡的地方：東邊斷崖對著雲海，每天破曉整張圖染成金色；崖頂是射日宗總壇（天工盟）。
 * 地點：西口崖道（貼著山壁的窄道，一側欄杆外是深谷，有落石；北邊山溝裡有搶弓的山賊）、弓戶村（客店、弓鋪、箭鋪、熬膠的家、茶棚、晾場、鵝欄）、
 * 射日宗山門（長石階、兩根九日石柱、門房、規矩木牌）、射日崖（大殿供巨弓、弓房、藏弓閣、觀日台）、箭場（近、中、遠三道靶，遠靶在對面崖上）、
 * 甘淵・浴日潭（崖下溫潭、羲和祠、往西的溪）。東邊三分之一是雲海，走不進去。聚落沒有律法（沒有 town 欄）。
 * 勢力：天工盟（tiangong）底下的射日宗。生人只進得了箭場、大殿、弓房（只買得到弓弦蠟）；過了近靶、在大殿見宗主「上靶」＝掛名：弓房的箭都賣、接差事、學破甲箭；
 *   天工盟聲望 30 的自己人：藏弓閣（甘淵弓）、宗主傳〈連珠〉。對頭：炎祝部（入門、送弓扣炎祝部聲望；村裡的赤銅商不賣給射日宗的人）；九幽殿、合獸門只在話裡。
 * 招牌：射藝試煉（箭場射位樁，三關各三箭：近靶、中靶有風、遠靶會動；↑↓ 瞄、空白鍵放；minigame.js 的框架）、造箭（箭鋪的箭台）、浴日（破曉在浴日潭泡）、日出（fx）。
 * 存檔 S.gy2 = { pass [三關過了沒], best [三關最高分], member 上靶的日子, fletch 學過造箭, pierce 學過破甲箭, bath 浴日的日子, pat { d 哪天接的, kill 打下幾隻, got 領過 },
 *   mat 找料交過的日子, ord 送弓的差事 { d 領的日子, done }, rock 落石最後一次的時刻 }；P.gy2Sun 浴日加成到何時、P.gy2Wax 弓弦蠟到何時。
 * 測試鉤：window.GY2_SHOT＝[分數…]（射靶不玩小遊戲，照給的分數）；window.GY2_FORCE（落石那一擲）。 */
const GY2 = { hours: 8, lodge: 5, fletch: 10, pierceFee: 0, rep: { join: 10, pat: 3, mat: 2, ord: 4, st: [2, 3, 5] }, inner: 30, sun: 0.06, wax: 0.04, waxDays: 3, rockP: 0.006 };
const GY2_ENTRY = [1, 40];
const gy2S = () => { if (!S.gy2) S.gy2 = {}; return Object.assign(S.gy2, Object.assign({ pass: [0, 0, 0], best: [0, 0, 0], member: 0, fletch: 0, pierce: 0, bath: -1, pat: null, mat: -1, ord: null, rock: -9999 }, S.gy2)); };
const gy2Member = () => !!(S && S.gy2 && S.gy2.member);
const gy2Inner = () => gy2Member() && repOf('tiangong') >= GY2.inner;
const gy2Roll = () => (typeof window.GY2_FORCE === 'number' ? window.GY2_FORCE : rnd());
const gy2Edge = (y) => (y >= 9 && y <= 14 ? 84 : 78 + Math.round(1.6 * Math.sin(y / 5.5) + Math.sin(y / 2.3 + 1)));   // 雲海從這一格起
const gy2Cy = (x) => 66 + Math.round(2 * Math.sin(x / 8));   // 溪的中線
const gy2Isle = (x, y) => x >= 85 && x <= 89 && y >= 50 && y <= 56;   // 遠靶立的那塊崖頭（雲裡）

/* ---------- 物品：特產七樣、材料、吃的、差事的弓 ---------- */
Object.assign(SHL_DATA.ITEMS, {
  gy2_arrow: { name: '白羽箭', g: '箭', reg: 'gy', wt: 0, stack: 40, type: 'tool', desc: '白鵝羽、箭竹桿、鐵鏃。射日宗的箭，飛得直、吃得深。帶在身上，用弓射出去一支少一支，每箭傷害 +40%。' },
  gy2_pierce: { name: '破甲箭', g: '箭', reg: 'gy', wt: 0, stack: 30, type: 'tool', desc: '鏃又長又窄，專鑽甲縫。每箭傷害 +40%，對披甲、硬殼的再多三成。' },
  gy2_whistle: { name: '鳴鏑', g: '鏑', reg: 'gy', wt: 0, stack: 10, type: 'tool', desc: '骨頭鏃上鑽了孔，射出去一路尖嘯。附近的野獸聽了都掉頭回窩。' },
  gy2_wax: { name: '弓弦蠟', g: '蠟', reg: 'gy', wt: 0, stack: 10, type: 'tool', desc: '蜂蠟和松脂熬的。抹在弦上，三天內弦不澀、不潮，弓弩命中 +4%。' },
  gy2_goose: { name: '鵝羽', g: '羽', reg: 'gy', wt: 0, stack: 40, type: 'mat', desc: '弓戶村養的白鵝的翅羽，做箭羽最好。' },
  gy2_water: { name: '甘淵水', g: '水', reg: 'gy', wt: 1, stack: 5, type: 'potion', desc: '浴日潭的溫水裝的瓶，喝下去暖到指尖。生命 +18、疲累 −12，治風寒。' },
  gy2_sun: { name: '日晷石', g: '石', reg: 'gy', wt: 1, stack: 10, type: 'valuable', desc: '觀日台崖邊撿的扁石，一道天生的金紋，像日晷的影子。' },
  gy2_bamboo: { name: '箭竹', g: '竹', reg: 'gy', wt: 1, stack: 20, type: 'mat', desc: '崖上長的細竹，又直又硬，削箭桿用。' },
  gy2_head: { name: '箭鏃', g: '鏃', reg: 'gy', wt: 0, stack: 40, type: 'mat', desc: '打好的鐵箭頭。' },
  gy2_horn: { name: '牛角', g: '角', reg: 'gy', wt: 1, stack: 5, type: 'mat', desc: '野牛的角，劈開貼在弓臂上。' },
  gy2_glue: { name: '鰾膠', g: '膠', reg: 'gy', wt: 1, stack: 10, type: 'mat', desc: '虎蛟的鰾熬的膠，腥，黏得牢。合弓、粘箭羽都用。' },
  gy2_cake: { name: '曬日餅', g: '餅', reg: 'gy', wt: 0, stack: 10, type: 'food', desc: '弓戶村的芝麻餅，擺在崖上曬一個早上，又香又脆。' },
  gy2_order: { name: '訂好的弓', g: '弓', reg: 'gy', wt: 2, stack: 1, type: 'quest', desc: '射日宗弓房做的一張弓，裹著油布。青丘堂庭村的果農訂的。' }
});
SHL_DATA.BASES.gy2_bow = { name: '甘淵弓', slot: 'main', g: '弓', ic: 'gy2_bow', wtype: 'gong', wt: 2, dmg: [8, 13], twoHanded: true, req: { shen: 12 }, val: 90, reg: 'gy', desc: '射日宗藏弓閣的弓：桑木胎、牛角面、筋背，弓梢包金。三年才得一張。' };
const gy2It = (id, o) => Object.assign({ desc: SHL_DATA.ITEMS[id].desc }, o);
Object.assign(ITEMS, {
  gy2_arrow: gy2It('gy2_arrow', { n: '白羽箭', t: 'tool', v: 3, w: 0, ic: 'gy2_arrow' }),
  gy2_pierce: gy2It('gy2_pierce', { n: '破甲箭', t: 'tool', v: 6, w: 0, ic: 'gy2_pierce' }),
  gy2_whistle: gy2It('gy2_whistle', { n: '鳴鏑', t: 'tool', v: 8, w: 0, ic: 'gy2_whistle' }),
  gy2_wax: gy2It('gy2_wax', { n: '弓弦蠟', t: 'tool', v: 5, w: 0, ic: 'gy2_wax' }),
  gy2_goose: gy2It('gy2_goose', { n: '鵝羽', t: 'material', v: 2, w: 0, ic: 'gy2_goose' }),
  gy2_water: gy2It('gy2_water', { n: '甘淵水', t: 'potion', v: 10, w: 1, heal: 18, fat: -12, cold: -10, ic: 'gy2_water' }),
  gy2_sun: gy2It('gy2_sun', { n: '日晷石', t: 'valuable', v: 24, w: 1, ic: 'gy2_sun' }),
  gy2_bamboo: gy2It('gy2_bamboo', { n: '箭竹', t: 'material', v: 1, w: 1, ic: 'gy2_bamboo' }),
  gy2_head: gy2It('gy2_head', { n: '箭鏃', t: 'material', v: 2, w: 0, ic: 'gy2_head' }),
  gy2_horn: gy2It('gy2_horn', { n: '牛角', t: 'material', v: 6, w: 1, ic: 'gy2_horn' }),
  gy2_glue: gy2It('gy2_glue', { n: '鰾膠', t: 'material', v: 5, w: 1, ic: 'gy2_glue' }),
  gy2_cake: gy2It('gy2_cake', { n: '曬日餅', t: 'food', v: 4, w: 0, sat: 22, ic: 'gy2_cake' }),
  gy2_order: gy2It('gy2_order', { n: '訂好的弓', t: 'quest', v: 0, w: 2, ic: 'gy2_order' }),
  gy2_bow: Object.assign({}, ITEMS.bow, { n: '甘淵弓', v: 90, dmg: [8, 13], ic: 'gy2_bow', desc: SHL_DATA.BASES.gy2_bow.desc })
});
const GY2_SPEC = ['gy2_bow', 'gy2_arrow', 'gy2_whistle', 'gy2_wax', 'gy2_goose', 'gy2_water', 'gy2_sun'];
SICK_MED.gy2_water = { fenghan: 1 };   // 溫泉水治風寒
FISH_WATER.ganyuan = 'river';

/* ---------- 箭：白羽箭、破甲箭先用（翎羽箭在 season3.js）；弓弦蠟、浴日的命中 ---------- */
let GY2_ARW = 0;
{ const PS0 = playerShoot; playerShoot = function (e) {
  const id = ['gy2_pierce', 'gy2_arrow'].find(i => countItem(i)); if (id) { takeItems(id, 1); GY2_ARW = id === 'gy2_pierce' && (FOE[e.mon] || {}).armor >= 3 ? 1.82 : 1.4; }
  try { return id ? gy2NoS3(() => PS0(e)) : PS0(e); } finally { GY2_ARW = 0; }
}; }
// 射了自己的箭，這一箭不再扣翎羽箭（season3.js 的包層在裡面）
function gy2NoS3(fn) { const c0 = countItem; countItem = (id, q) => (id === 's3_arrow' ? 0 : c0(id, q)); try { return fn(); } finally { countItem = c0; } }
{ const H0 = hitOn; hitOn = function (e, o) { if (GY2_ARW) { const m = GY2_ARW; GY2_ARW = 0; o = Object.assign({}, o, { mult: (o && o.mult || 1) * m }); } return H0(e, o); }; }
{ const H0 = hitChance; hitChance = function () { return Math.min(0.98, H0() + (isBow() && P.gy2Wax > S.t ? GY2.wax : 0) + (P.gy2Sun > S.t ? GY2.sun : 0)); }; }

/* ---------- 敵人：瞿如、虎蛟、大鵰、崖道山賊 ---------- */
Object.assign(SHL_DATA.ENEMIES, {
  gy2_quru: { name: '瞿如', g: '瞿', lv: 30, hp: 38, dmg: [5, 9], heavy: [10, 15], spd: 14, armor: 1, beast: true, pat: ['atk', 'charge', 'atk', 'guard'], verbs: { heavy: '從崖上俯衝下來啄' }, skin: [0, 0], meat: [0, 0], extra: 's3_feather' },
  gy2_jiao: { name: '虎蛟', g: '蛟', lv: 34, hp: 52, dmg: [6, 10], spd: 9, armor: 3, beast: true, pat: ['atk', 'guard', 'bleed', 'atk'], verbs: { bleed: '甩尾抽' }, skin: [0, 0], meat: [0, 0], extra: 'gy2_glue' },
  gy2_diao: { name: '大鵰', g: '鵰', lv: 28, hp: 34, dmg: [5, 8], heavy: [9, 13], spd: 15, armor: 0, beast: true, pat: ['atk', 'charge', 'atk'], verbs: { heavy: '收翅撲擊' }, skin: [0, 0], meat: [0, 0], extra: 's3_feather' },
  gy2_bandit: { name: '崖道山賊', g: '賊', lv: 26, hp: 40, dmg: [5, 9], heavy: [11, 15], spd: 11, armor: 3, pat: ['atk', 'charge', 'guard', 'atk'], silver: [4, 9] }
});
THREAT.gy2_quru = ['（像人在叫自己的名字：瞿如——瞿如——）', '（白頭一歪，那張人臉朝你笑了一下）'];
THREAT.gy2_jiao = ['（水裡傳來一聲，像鴛鴦在叫）', '（潭面一翻，露出一截帶斑的蛇尾）'];
THREAT.gy2_diao = ['（一聲長唳，影子從頭頂掠過）'];
THREAT.gy2_bandit = ['把弓留下，人可以走！', '射日宗的弓值錢，識相的放下。'];
Object.assign(FOE_SPR, { gy2_quru: { gy2: 'qu' }, gy2_jiao: { gy2: 'jiao' }, gy2_diao: { gy2: 'diao' },
  gy2_bandit: { head: 'band', hat: '#5a4a3a', hair: '#2a2420', skin: 2, body: 'leather', cloth: '#6a5a44', pants: '#3a3430', hand: 'saber', back: 'bow', mask: 1 } });
Object.assign(SHL_LORE.CODEX, {
  c_gy2_quru: { cat: '異獸', title: '瞿如', text: '「有鳥焉，其狀如鵁而白首，三足，人面，其名曰瞿如，其鳴自號也。」甘淵的崖上成群，叫起來就是自己的名字。射日宗的弟子說，聽到有人在崖上喊「瞿如」，別回頭。' },
  c_gy2_jiao: { cat: '異獸', title: '虎蛟', text: '「其中有虎蛟，其狀魚身而蛇尾，其音如鴛鴦，食者不腫。」浴日潭與溪裡都有。弓戶村熬膠用牠的鰾，腥，黏得牢。' },
  c_gy2_sheri: { cat: '勢力', title: '射日宗', text: '自稱后羿之後的弓手門派，總壇在甘淵崖頂。山門的石柱刻九個日輪，八個被箭射穿。規矩只有一條：箭不殺無名之人——不收錢替人殺人，也不射叫不出名字的東西。' }
});
KILL_HOOKS.push((e) => {
  if (!e || e.k !== 'mon') return;
  if (e.mon === 'gy2_quru') loreAdd('c_gy2_quru', '獵殺'); if (e.mon === 'gy2_jiao') loreAdd('c_gy2_jiao', '獵殺');
  if (e.gy2job && S.gy2 && S.gy2.pat && !S.gy2.pat.got) S.gy2.pat.kill = (S.gy2.pat.kill || 0) + 1;
});

/* ---------- 地點、天候、窩、採集 ---------- */
const GY2_AREAS = [
  ['西口崖道', 10, 40, 10, 12],
  ['弓戶村', 34, 43, 13, 15, { nocamp: '村裡不讓人露宿。客店有通鋪。' }],
  ['射日宗山門', 51, 33, 3, 9, { nocamp: '山門前不能躺。' }],
  ['射日崖', 67, 13, 17, 11, { nocamp: '射日宗的地方，不是給人睡的。' }],
  ['箭場', 64, 53, 14, 6, { nocamp: '箭場上躺著，等著挨箭？' }],
  ['浴日潭', 64, 68, 12, 9],
  ['崖上林地', 56, 40, 56, 40, { wood: '中' }]
];
Object.assign(AREA_ID, { 西口崖道: 'gy2_road', 弓戶村: 'gy2_cun', 射日宗山門: 'gy2_gate', 射日崖: 'gy2_ya', 箭場: 'gy2_range', 浴日潭: 'gy2_pool', 崖上林地: 'ganyuan' });
Object.assign(SHL_DATA.WILDS, {
  ganyuan: { risk: '中', wood: '中', scene: '米白的崖、矮松白樺，東邊斷崖外是一片雲海。', points: [{ id: 't1', kind: 'track', enemy: 'gy2_quru', max: 1, label: '瞿如' }],
    wxOverride: { from: ['rain', 'downpour', 'overcast'], to: 'clear', p: 0.4 } },   // 高、空、亮：雨少，晴天多
  gy2_road: { risk: '中', wood: '少', points: [] }, gy2_cun: { risk: '低', wood: '少', points: [] }, gy2_gate: { risk: '低', wood: '少', points: [] },
  gy2_ya: { risk: '低', wood: '少', points: [] }, gy2_range: { risk: '低', wood: '少', points: [] }, gy2_pool: { risk: '低', wood: '少', points: [] }
});
const GY2_LAIRS = [
  { x: 38, y: 14, m: 'gy2_quru', max: 2, label: '瞿如', rad: 5, tr: [40, 15] },
  { x: 28, y: 22, m: 'gy2_quru', max: 1, label: '瞿如', rad: 4, tr: [30, 23] },
  { x: 18, y: 9, m: 'gy2_diao', max: 1, label: '鵰', rad: 5, tr: [20, 10] },
  { x: 46, y: 6, m: 'gy2_diao', max: 1, label: '鵰', rad: 5, tr: [44, 7] },
  { x: 68, y: 75, m: 'gy2_jiao', max: 1, label: '虎蛟', rad: 3 },
  { x: 20, y: gy2Cy(20) + 3, m: 'gy2_jiao', max: 1, label: '虎蛟', rad: 3 },
  { x: 13, y: 30, m: 'gy2_bandit', max: 2, label: '山賊', rad: 4, tr: [14, 32] }
];
Object.assign(GN, { [O.GN_GY2_BAMBOO]: { item: 'gy2_bamboo', kind: 'herb', many: 1 }, [O.GN_GY2_SUN]: { item: 'gy2_sun', kind: 'herb' }, [O.GN_GY2_HORN]: { item: 'gy2_horn', kind: 'herb' } });
const GY2_LAYOUT = { 西口崖道: [], 弓戶村: [], 射日宗山門: [], 射日崖: [[O.GN_GY2_SUN, 1]], 箭場: [], 浴日潭: [], 崖上林地: [[O.GN_GY2_BAMBOO, 3], [O.GN_GY2_HORN, 2]] };
const GY2_NEST = [75, 35];   // 巡崖：偷雛的大鵰在這裡

/* ---------- 建築（弓戶村四間、射日崖三間、羲和祠；白牆木柱，牆在 art_ganyuan.js 換色） ---------- */
const GY2_B = (id, n, x, y, w, h, door, wins, north, o) => Object.assign({ id, n, map: 'ganyuan', x, y, w, h, wall: O.WALL_H, floor: G.WOOD, doors: [[door, north ? y : y + h - 1, {}]], wins: wins.map(wx => [wx, north ? y : y + h - 1]) }, o);
const GY2_BLD = [
  GY2_B('gy2_innb', '弓戶客店', 23, 29, 9, 7, 27, [25, 30]),
  GY2_B('gy2_bowb', '弓鋪', 35, 29, 8, 7, 38, [36, 41]),
  GY2_B('gy2_arrowb', '箭鋪', 23, 45, 8, 6, 26, [24, 29], 1),
  GY2_B('gy2_h1', '熬膠的家', 34, 45, 7, 6, 37, [39], 1),
  GY2_B('gy2_hall', '射日大殿', 58, 4, 13, 8, 64, [60, 68], 0, { floor: G.GY2_PAVE }),
  GY2_B('gy2_bowroom', '射日宗弓房', 55, 15, 9, 7, 59, [57, 61], 1),
  GY2_B('gy2_vault', '藏弓閣', 67, 15, 8, 7, 70, [72], 1),
  GY2_B('gy2_shrineb', '羲和祠', 55, 61, 7, 5, 58, [56, 60], 1, { floor: G.GY2_PAVE })
];
for (const b of GY2_BLD) { BIDX[b.id] = BLD.length; BLD.push(b); }
const GY2_VAULT_DOOR = [70, 15];
Object.assign(BUSE, { gy2_innb: ['棧', '借宿、吃食'], gy2_bowb: ['弓', '獵弓、弓弦蠟'], gy2_arrowb: ['箭', '箭、箭鏃、箭竹；學造箭'], gy2_bowroom: ['弓', '射日宗的箭'], gy2_vault: ['弓', '甘淵弓（自己人）'] });
Object.assign(BUSE_COL, { 弓: '#d9b45a', 箭: '#e8dcc0' });
Object.assign(BSIGN, { gy2_innb: 'ale' });

/* ---------- 人：射日宗六個、弓戶村七個、炎祝部的過路商 ---------- */
const GY2_SHOPS = {
  gy2_inn: { n: '弓戶客店', stock: [['gy2_cake', 6, 4], ['bread', 4, 3], ['gy2_water', 2, 10]] },
  gy2_bowshop: { n: '弓戶村弓鋪', stock: [['bow', 1, 30], ['gy2_wax', 3, 6], ['gy2_horn', 1, 8]] },
  gy2_arrows: { n: '弓戶村箭鋪', stock: [['s3_arrow', 10, 2], ['gy2_head', 8, 2], ['gy2_bamboo', 6, 1], ['gy2_goose', 4, 2]] },
  gy2_geese: { n: '鵝羽', stock: [['gy2_goose', 8, 2]] },
  gy2_tea: { n: '崖邊茶棚', stock: [['gy2_cake', 4, 4], ['gy2_water', 1, 10]] },
  gy2_sect: { n: '射日宗弓房', stock: [['gy2_wax', 4, 5], ['gy2_arrow', 20, 3], ['gy2_pierce', 10, 6], ['gy2_whistle', 4, 8]] },
  gy2_vault: { n: '藏弓閣', stock: [['gy2_bow', 1, 90], ['gy2_arrow', 20, 3]] },
  gy2_yzshop: { n: '赤銅商的擔子', stock: [['gy2_head', 8, 1], ['ore_cu', 2, 8]] }
};
for (const id in GY2_SHOPS) { const s = GY2_SHOPS[id]; s.stock = s.stock.filter(r => ITEMS[r[0]]); SHOPS[id] = s; SHOP_CASH[id] = id === 'gy2_sect' || id === 'gy2_vault' ? 200 : 60; }
// 宗門的貨：生人只買得到弓弦蠟；甘淵弓要自己人
const GY2_RANK = { gy2_sect: (id) => id === 'gy2_wax' || gy2Member() ? '' : '「這是給自己人的。過了近靶，去大殿見過宗主再來。」', gy2_vault: () => gy2Inner() ? '' : '「藏弓閣的弓，只給自己人。」' };
{ const B0 = buy; buy = function (e, i, n) {
  const sh = shopOf(e), f = GY2_RANK[sh], s = f && S.shops[sh] && S.shops[sh][i];
  if (s) { const why = f(s.id); if (why) return why; }
  return B0(e, i, n);
}; }
// 炎祝部的赤銅商：射日宗的人不賣（十日的舊怨）
{ const C0 = canTrade; canTrade = function (e) { if (e && e.def === 'gy2_yz' && gy2Member()) return '「射日宗的人？我的銅不賣給射太陽的。」'; return C0(e); }; }

const GY2_WHITE = '#f0ebdc', GY2_GOLD = '#d9b45a';
const GY2_NPCS = (function () {
  const P_ = (id, n, role, job, temper, lvl, o) => Object.assign({ id, n, role, job, temper, lvl, per: 5, map: 'ganyuan', lookAsIs: 1 }, o);
  const sect = (o) => Object.assign({ body: 'short', cloth: GY2_WHITE, trim: GY2_GOLD, sash: GY2_GOLD, pants: '#5a5048', arm: 'gy2guard' }, o);   // 宗門：白衣金邊、窄袖、護臂、背弓
  return [
    P_('gy2_master', '宗主羿清和', '射日宗宗主', 'drifter', 'quiet', 12, { look: sect({ head: 'topknot', hat: GY2_GOLD, hair: '#dcd8d0', skin: 1, body: 'gown', build: 'thin', hand: 'staff', back: 'bow', beardStyle: 'long', eye: 'narrow', wrinkle: 1 }),
      pos: [64, 8], bed: [69, 6], sleep: [21, 4], sched: [[4, 79, 12, 1], [7, 64, 8, 1], [16, 79, 12, 1], [18, 64, 8, 1]], brave: 1,
      lines: ['聽到風了。眼睛不中用，風從哪邊來還聽得出。', '聽到九幽殿的人上山，要買射無名之人的箭。錢退了。', '聽到炎祝部又說十日的仇。他們記他們的，我們守我們的。', '聽到你的腳步了。比上回穩。', '聽到遠靶那邊的風。好些年沒聽見箭釘上去的聲音。', '聽到遠兒在崖上嘆氣。他以為我聽不見。', '聽到晏婆在擦弓。一張一張，她都叫得出主人。'], warm: ['聽到你來，我就把茶溫上了。', '聽到了吧，崖下的鵝。日子是這樣過的。', '聽到你射的那一箭。準，就是急了一點。'] }),
    P_('gy2_gate', '風眼', '山門的門房', 'drifter', 'alert', 8, { look: sect({ head: 'band', hat: GY2_GOLD, hair: '#2a2420', skin: 2, build: 'tall', hand: 'spear', back: 'bow', beardStyle: 'mustache' }),
      pos: [53, 36], bed: [62, 20], sleep: [22, 6], sched: [[6, 53, 36, 0]], brave: 1,
      lines: ['來射箭的往下走箭場，來拜師的上大殿。規矩寫在木牌上。', '藏弓閣不是給生人看的。', '你是來看熱鬧的。手上沒繭。', '拉弓的人肩膀不一樣高。我一眼看得出。', '遠兒今天第三回往山下看了。', '上山的十個人，九個看熱鬧，一個射箭。'], warm: ['你肩膀低了一點。最近拉弓了。', '你上山不用報名字了，我認得。', '剛才那個人，我沒讓上。他袖子裡有東西。'] }),
    P_('gy2_coach', '羿弦', '箭場的箭師', 'drifter', 'frank', 9, { look: sect({ head: 'pony', hat: GY2_GOLD, hair: '#1e1a1e', skin: 1, body: 'leather', cloth: '#c8b890', hand: 'bow' }),
      pos: [55, 51], bed: [56, 20], sleep: [22, 5], sched: [[5, 55, 51, 1], [12, 60, 13, 2], [13, 55, 51, 1], [19, 58, 18, 1]], brave: 1,
      lines: ['近靶射定、中靶看風、遠靶看時候。', '風旗往哪邊飄，箭就往哪邊歪。', '再一箭。', '中了？中了就去撿回來。', '弓房欠我三張弓。韓三年說，三年。', '我不誇人。誇了手就飄。', '呼吸停一半，放。'], warm: ['你那箭……還行。別說是我說的。', '我在遠靶後頭給你綁了一面風旗。', '韓三年的弓，你要是摸得到，別撒手。'] }),
    P_('gy2_bowyer', '韓三年', '弓房的老師傅', 'drifter', 'stingy', 7, { look: { head: 'kerchief', hat: '#c8b890', hair: '#8a847a', skin: 2, body: 'apron', cloth: '#d8ccb0', build: 'stout', hand: 'hammer', beardStyle: 'full', wrinkle: 1, arm: 'gy2guard' },
      pos: [59, 18], bed: [57, 20], sleep: [21, 5], sched: [[5, 59, 18, 1]],
      lines: ['好弓要三年：一年取料、一年合膠、一年定型。', '牛角、筋、膠、竹，缺一樣都不成。', '急什麼？急的人去山下買獵弓。', '羿弦一天來問三回。問一回，多一年。', '炎州那個打鏃的，鏃是好的。我不說。', '弦蠟一塊用三個月，你用一個月，是手不對。'], warm: ['你沒催過我。看，這張弓胎，明年就成了。', '弦蠟給你一塊，別說是我給的。', '那個焦眉……他還在等我那句話吧。'] }),
    P_('gy2_disc', '羿遠', '巡崖的大弟子', 'drifter', 'hot', 9, { look: sect({ head: 'topknot', hat: GY2_GOLD, hair: '#2a2420', skin: 0, build: 'thin', hand: 'bow', waist: 'knife' }),
      pos: [72, 33], bed: [61, 20], sleep: [22, 5], sched: [[5, 72, 33, 3], [11, 60, 13, 2], [14, 74, 27, 3], [19, 59, 19, 1]], brave: 1,
      lines: ['崖上的鵰叼鵝雛，鵝雛沒了，就沒有箭羽。', '一箭一獸。射了就要拿回來，不留在山上爛。', '山下……我是說，崖下的鵝，今天少了兩隻。', '我巡崖巡了六年，每塊石頭都認得。', '師父聽得見我嘆氣。我不嘆了。', '聽說青丘的燈籠，一整條路都是。'], warm: ['你去過青丘吧？那邊的燈……是什麼顏色？', '我想下山一季。就一季。別跟師父說。', '師兄寫給阿鵲的信又射偏了。每回都偏。'] }),
    P_('gy2_keeper', '晏婆', '守閣的老嫗', 'drifter', 'mild', 6, { look: sect({ head: 'bun', hair: '#d8d4cc', skin: 1, body: 'dress', build: 'stoop', hand: 'cane', wrinkle: 1, arm: 0 }),
      pos: [70, 18], bed: [73, 20], sleep: [20, 5], sched: [[5, 70, 18, 1]], shop: 'gy2_vault',
      lines: ['這裡每一張弓都有主人，有的主人不在了。', '自己人才進得來。進來了，就別空手走。', '這一張是遠兒師兄的。人去了北邊，沒回來。', '這一張小的，主人十二歲就跑了。弦是我換的。', '清和小時候射偏過一箭，射穿了我的鞋。', '弓不用也要擦，不擦就死了。'], warm: ['你那張弓，我替你記了名字。', '那張小弓的主人……聽說在炎州挖礦。', '清和的眼睛，是看日頭看壞的。別說是我說的。'] }),
    P_('gy2_bowman', '石滿月', '弓鋪老闆', 'trader', 'frank', 4, { shop: 'gy2_bowshop', look: { head: 'cap', hat: '#5a4a3a', hair: '#3a2a22', skin: 2, body: 'short', cloth: '#a89070', pants: '#4a3e34', build: 'stout', back: 'bow', beardStyle: 'goatee', arm: 'gy2guard' },
      pos: [38, 32], bed: [41, 30], sleep: [21, 6], sched: [[6, 38, 32, 1]],
      lines: ['獵弓三十兩。好的，上山找宗門。', '弓弦蠟常抹，弦才不脆。', '我這弓是宗門師傅指點過的！指過一下。', '柳直又說我吹。他的箭還不是靠我的弓賣。', '射日宗的大人們，都在我這兒買過蠟。', '甘淵的弓天下第一，我的弓甘淵第二。'], warm: ['給你算二十八兩，別讓柳直知道。', '說實話，宗門的弓我做不出來。這張也不差。', '你要是上了靶，記得說是在我這兒練的。'] }),
    P_('gy2_fletcher', '柳直', '削箭桿的箭匠', 'trader', 'quiet', 4, { shop: 'gy2_arrows', look: { head: 'short', hair: '#2a2420', skin: 1, body: 'vest', cloth: '#8a7a5a', trim: '#5a4a3a', pants: '#4a3e34', back: 'basket', eye: 'narrow' },
      pos: [27, 48], bed: [29, 46], sleep: [21, 5], sched: [[5, 27, 48, 1], [11, 28, 52, 2], [13, 27, 48, 1]],
      lines: ['桿要直，羽要齊，鏃要正。', `學做箭 ${GY2.fletch} 兩，箭台借你用。`, '滿月說他的弓甘淵第二。第二是我。', '鵝羽要左翅的，右翅的箭會轉。', '他吹，我削。吹得再響，箭不直也沒用。'], warm: ['你削的桿，比滿月的弓直。', '炎州的鏃便宜，可是軟。焦眉打的除外。'] }),
    P_('gy2_gluew', '魯嬸', '熬膠的婦人', 'herb', 'mild', 3, { look: { head: 'kerchief', hat: '#a87a4a', hair: '#2a2018', skin: 1, body: 'apron', cloth: '#9a7a5a', hand: 'ladle' },
      pos: [40, 49], bed: [39, 46], sleep: [20, 5], sched: [[5, 40, 49, 2], [18, 36, 48, 1]],
      lines: ['熬膠要用虎蛟的鰾，腥是腥，黏得牢。', '別站在下風，味道沖。', '虎蛟的肉也能吃，抹火椒炭烤，香。', '鵝兒天天守著那些鵝，比守我還緊。', '柳直的箭羽是我的膠黏的，他從不提。'], warm: ['鍋裡的鵝湯，盛一碗給你。', '鵝兒說你人好。他說了三遍。'] }),
    P_('gy2_kid', '鵝兒', '弓戶村', 'kid', 'muddle', 1, { shop: 'gy2_geese', lively: 1, look: { head: 'twin', hair: '#2a2220', skin: 1, body: 'kid', cloth: '#d8a878', kid: 1, hand: 'basket' },
      pos: [26, 52], bed: [35, 46], sleep: [20, 7], sched: [[7, 26, 52, 2], [12, 44, 38, 3], [14, 26, 52, 2], [18, 36, 47, 1]],
      lines: ['合獸門的人夜裡來偷鵝，說要拿去餵什麼東西。', '鵝毛一根兩文，挑白的給你。', '大白會咬人！只咬壞人，也咬我。', '崖上的鵰叼了我兩隻小鵝。遠哥哥說要射牠。'] }),
    P_('gy2_inn', '曦娘', '客店老闆娘', 'trader', 'mild', 3, { shop: 'gy2_inn', lodge: GY2.lodge, look: { head: 'bun', hair: '#2a2228', skin: 0, body: 'apron', cloth: '#c8b8a0', build: 'stout', hairpin: GY2_GOLD },
      pos: [28, 32], bed: [30, 30], sleep: [22, 5], sched: [[5, 28, 32, 1]],
      lines: [`通鋪 ${GY2.lodge} 兩，早上能看日出。`, '清早去浴日潭泡一泡，一整天眼睛都亮。', '晷翁一碗茶坐一晚，講的羲和每回不一樣。', '宗門的客人我少算一兩，他們記得。', '日照筍燜日斑魚，吃了眼睛最亮。', '灶給你用，柴錢另算。不，不算。算一點。'], warm: ['你的鋪位靠窗，明早日頭先照你。', '晷翁今晚又要講了，坐近點，我給你續茶。', '說不算柴錢，其實我記著呢。記在心裡。'] }),
    P_('gy2_tea', '晷翁', '茶棚的老人', 'trader', 'muddle', 2, { shop: 'gy2_tea', look: { head: 'cap', hat: '#6a5a4a', hair: '#c8c4bc', skin: 2, body: 'gown', cloth: '#8a8070', build: 'stoop', hand: 'fan', beardStyle: 'long', wrinkle: 1 },
      pos: [46, 35], bed: [24, 30], sleep: [20, 5], sched: [[5, 46, 35, 1], [19, 25, 32, 1]],
      lines: ['書上說，甘淵是羲和替太陽洗澡的地方。', '一早起來，整座山都是金的。', '羲和洗太陽用左手。昨天說右手？記錯了。', '十個太陽排著隊洗，一天洗一個。', '曦娘嫌我坐一晚。她不知道，我在等日出。'], warm: ['你昨天聽了一半就睡了。今天從頭講。', '我年輕時在潭邊見過羲和的影子。這回是真的。'] }),
    P_('gy2_priest', '浴陽', '羲和祠的守祠人', 'priest', 'quiet', 4, { look: { head: 'topknot', hair: '#4a4038', skin: 1, body: 'robe', cloth: '#e8c870', trim: '#c85a3a', hand: 'broom' },
      pos: [60, 69], bed: [60, 63], sleep: [20, 4], sched: [[4, 60, 69, 1], [9, 58, 63, 1], [16, 60, 69, 1]],
      lines: ['羲和每天清早在這裡替太陽洗澡。', '破曉那個時辰下水，水是金的。', '炎州那個商人笑我。我掃地。', '祠裡的香，一天三炷：日出、正午、日落。'], warm: ['你清早下過水。水記得你。', '給你一把潭邊的沙，放在枕頭底下。'] }),
    P_('gy2_yz', '火九', '炎祝部的赤銅商', 'trader', 'hot', 5, { shop: 'gy2_yzshop', look: { head: 'turban', hat: '#2a2222', hair: '#1e1a1e', skin: 3, body: 'short', cloth: '#a83a22', pants: '#2a2222', build: 'tall', back: 'pack', paint: '#e0b040' },
      pos: [43, 38], bed: [25, 33], sleep: [21, 6], sched: [[6, 43, 38, 1], [19, 26, 33, 1]],
      lines: ['赤銅箭鏃，炎州來的，便宜。', '射日宗？十個太陽射掉九個，還好意思刻在柱子上。', '你們這兒說話怎麼這麼慢？我一句你三句。', '守祠的天天掃地，掃給太陽看嗎？', '這裡的水是好，就是太多了，浪費。'], warm: ['你不是射日宗的吧？不是就好，給你算便宜。', '回炎州替我跟一滴說，水價別再漲了。'] })
  ];
})();
for (const d of GY2_NPCS) { DEF[d.id] = d; AFF_GIFT[d.id] = GIFT_JOB[d.job] || GIFT_JOB.drifter; }
// 這一區的衣色（萬一有人沒寫 lookAsIs）：白、米、金、淺褐
LW_REG.ganyuan = { c: ['#f0ebdc', '#d8ccb0', '#c8b890', '#a89070', '#e8dcc0'], p: ['#5a5048', '#4a3e34'], y: ['#d9b45a', '#c8b890', '#5a4a3a'], h: ['topknot'], b: [] };
// 客店借宿
{ const L0 = fzLodge; fzLodge = function (e) {
  if (e.def !== 'gy2_inn') return L0(e);
  const c = lodgeCost(DEF[e.def].lodge); if (P.gold < c) { log('銀兩不夠。', 'bad'); return false; }
  P.gold -= c; log(`你付了 ${c} 兩。通鋪的窗朝東，老闆娘說明早別睡過頭。`, 'sys'); sleepUntilMorning({ bunk: 1 }); return true;
}; }

/* ---------- 射藝試煉：三關各三箭；minigame.js 的框架（mgameStart、MGK）加一種「射靶」 ---------- */
const GY2_STAGE = [
  { n: '近靶', d: 40, pass: 12, wind: 0, move: 0, say: '定靶，風平。瞄準了就放。' },
  { n: '中靶', d: 72, pass: 12, wind: 1, move: 0, say: '有風。看風旗往哪邊飄，往反的那邊瞄。' },
  { n: '遠靶', d: 104, pass: 10, wind: 0.6, move: 1, say: '靶在對面崖上，被繩子拉著上下晃。箭飛得到要時候，提前放。' }
];
const GY2_V = 130;   // 箭在小畫布上每秒飛幾格
let GY2_TR = null;   // 這一輪：{ st 哪一關, hits [[分, 偏]], w 風, ph 靶的相位, aim0, done, msg }
const gy2Wind = () => (GY2_TR && PANEL && PANEL.gy2 ? GY2_TR.w * GY2_STAGE[GY2_TR.st].wind : Math.sin(S.t / 37) * 0.6);
// 一箭的落點：[箭的 y, 靶心的 y, 飛行秒數]；w：風（正＝往南吹，箭往下偏）
function gy2ShotY(st, aim, tRel, w, ph) {
  const D = GY2_STAGE[st], T = (D.d - 10) / GY2_V;
  return [aim + w * D.wind * 7 * (D.d / 104), 20 + (D.move ? 7 * Math.sin((tRel + T) * 2.2 + ph) : 0), T];
}
function gy2ShotPts(st, aim, tRel, w, ph) { const [ay, ty] = gy2ShotY(st, aim, tRel, w, ph), d = Math.abs(ay - ty); return d <= 1.5 ? 10 : d <= 3.5 ? 6 : d <= 6 ? 3 : 0; }
MGAME_KIND.gy2_shot = 'gy2_shot'; MGAME_TITLE.gy2_shot = '射靶'; MGAME_HINT.gy2_shot = '↑↓ 瞄準，空白鍵放箭（五秒內）';
MGK.gy2_shot = {
  init(g) { const tr = GY2_TR; g.st = tr.st; g.w = tr.w; g.ph = tr.ph; g.aim = tr.aim0; },
  tick(g, t) {
    if (g.rel == null) return;
    const T = (GY2_STAGE[g.st].d - 10) / GY2_V;
    if (t >= g.rel + T || t > MGAME_LIMIT - 0.05) { g.pts = gy2ShotPts(g.st, g.aim, g.rel, g.w, g.ph); g.te0 = t; g.res = g.pts >= 10 ? '好' : g.pts >= 3 ? '普' : '差'; }
  },
  key(g, code, t) {
    if (g.rel != null) return;
    if (code === 'ArrowUp' || code === 'KeyW') g.aim = Math.max(3, g.aim - 1);
    else if (code === 'ArrowDown' || code === 'KeyS') g.aim = Math.min(37, g.aim + 1);
    else if (code === 'Space' || code === 'Enter') g.rel = t;
  },
  draw(x, g, t) {
    const D = GY2_STAGE[g.st], far = g.st === 2;
    x.fillStyle = '#7a9a4a'; x.fillRect(0, 0, MGW, MGH); x.fillStyle = '#8aa858'; x.fillRect(0, 14, MGW, 12);   // 草、靶道
    if (far) { x.fillStyle = '#eef0f4'; x.fillRect(84, 0, 36, MGH); x.fillStyle = '#d2c4a0'; x.fillRect(98, 6, 14, 28); x.fillStyle = '#8a7a5a'; x.fillRect(84, 0, 2, MGH); }
    x.fillStyle = '#f4f0e4'; x.fillRect(10, 2, 1, 36);   // 射線
    // 靶：動的靶照時間晃
    const tt = g.idle ? 0 : g.res ? (g.te0 || t) : t, ty = 20 + (D.move ? 7 * Math.sin(tt * 2.2 + (g.ph || 0)) : 0);
    if (D.move) { x.fillStyle = '#8a6a44'; x.fillRect(D.d, 0, 1, MGH); }
    for (const [r, c] of [[6, '#2a2418'], [5, '#e8dcc0'], [3.5, '#d84a3a'], [2.2, '#e8dcc0'], [1.2, '#d84a3a']]) { x.fillStyle = c; for (let y = -r; y <= r; y++) { const w = Math.round(Math.sqrt(Math.max(0, r * r - y * y)) * .55); x.fillRect(D.d - w, Math.round(ty + y), w * 2 + 1, 1); } }
    x.fillStyle = '#d9b45a'; x.fillRect(D.d, Math.round(ty), 1, 1);
    for (const [, dy] of (GY2_TR && GY2_TR.st === g.st ? GY2_TR.hits : [])) { if (dy == null) continue; x.fillStyle = '#f8f6f0'; x.fillRect(D.d - 3, Math.round(ty + dy), 3, 1); }   // 前幾箭插在靶上
    // 風旗：竿在靶道中間，旗往風吹去的那邊
    const w = (g.w || 0) * D.wind, fx = Math.round(D.d / 2) + 4;
    x.fillStyle = '#c8b898'; x.fillRect(fx, 2, 1, 10);
    if (Math.abs(w) > 0.05) { const len = 2 + Math.round(Math.abs(w) * 7), dir = w > 0 ? 1 : -1; for (let i = 0; i < len; i++) { x.fillStyle = i % 3 < 2 ? '#d84a3a' : '#f0e8d0'; x.fillRect(fx + 1 + (i >> 1) % 2, 6 + dir * i, 2, 1); } }
    else { x.fillStyle = '#d84a3a'; x.fillRect(fx + 1, 3, 1, 3); }
    // 射手
    const ay = g.aim != null ? g.aim : 20;
    x.fillStyle = '#f0ebdc'; x.fillRect(3, ay - 2, 4, 5); x.fillStyle = '#2a2420'; x.fillRect(3, ay - 4, 3, 2); x.fillStyle = '#d9b45a'; x.fillRect(8, ay - 5, 1, 11); x.fillStyle = '#7a4a24'; x.fillRect(9, ay - 4, 1, 2); x.fillRect(9, ay + 3, 1, 2);
    if (g.idle) return;
    if (g.rel == null) { x.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 14; i < D.d - 4; i += 4) x.fillRect(i, ay, 2, 1); x.fillStyle = '#ffe08a'; x.fillRect(D.d - 3, ay, 7, 1); return; }
    // 箭飛出去（偏是線性的）
    const T = (D.d - 10) / GY2_V, p = Math.min(1, (t - g.rel) / T), drift = w * 7 * (D.d / 104), xx = Math.round(10 + (D.d - 10) * p), yy = Math.round(ay + drift * p);
    x.fillStyle = '#f8f6f0'; x.fillRect(xx - 5, yy, 5, 1); x.fillStyle = '#9aa0aa'; x.fillRect(xx, yy, 1, 1);
  }
};
// 開試煉：射位樁、箭師
function gy2Trial(st) {
  const s = gy2S(); if (st === undefined) st = s.pass[1] ? 2 : s.pass[0] ? 1 : 0;
  GY2_TR = { st, hits: [], done: 0, msg: '' }; gy2NewArrow();
  openPanel({ gy2: 1,
    render() {
      const tr = GY2_TR, D = GY2_STAGE[tr.st], g = MGAME && MGAME.panel === this ? MGAME : null, sum = tr.hits.reduce((a, h) => a + h[0], 0);
      const tabs = GY2_STAGE.map((x, i) => `<button class="tab${i === tr.st ? ' on' : ''}" type="button" data-act="stage" data-arg="${i}"${i && !s.pass[i - 1] ? ' disabled title="先過前一關"' : ''}>${x.n}${s.pass[i] ? '・過' : ''}</button>`).join('');
      const marks = [0, 1, 2].map(i => { const h = tr.hits[i]; return `<b class="gy2-a${h ? (h[0] >= 10 ? ' r0' : h[0] ? ' r1' : ' r2') : ''}">${h ? h[0] : '－'}</b>`; }).join('');
      const wind = D.wind ? `風：${Math.abs(tr.w) < 0.4 ? '小' : Math.abs(tr.w) < 0.75 ? '中' : '大'}・往${tr.w > 0 ? '南（下）' : '北（上）'}吹` : '風：平';
      const tip = g ? (g.res ? '' : g.first ? MGAME_HINT.gy2_shot : `${D.n}・${wind}`) : tr.done ? '' : `${D.n}・${wind}・按空白鍵搭箭`;
      const body = `<div class="tabs"><span class="tl">關</span>${tabs}</div>`
        + `<p class="note">${esc(D.say)}三箭合計 ${D.pass} 分過關（靶心 10、紅圈 6、白圈 3）。最高 ${s.best[tr.st]} 分。</p>`
        + `<div class="gy2-arr">${marks}<span>合計 <b>${sum}</b>／${D.pass}</span></div>`
        + `<div class="mg" style="width:480px"><canvas class="mgc" width="${MGW}" height="${MGH}" style="width:480px;height:160px"></canvas><p class="mg-tip">${esc(tip)}</p>`
        + (g && g.res ? `<b class="mg-res r${'好普差'.indexOf(g.res)}">${g.pts === undefined ? '時間到' : g.pts ? g.pts + ' 分' : '脫靶'}</b>` : '') + '</div>'
        + (tr.msg ? `<p class="say me">${esc(tr.msg)}</p>` : '')
        + `<div class="acts">${tr.done ? '<button class="btn" type="button" data-act="again">再來一輪</button>' : `<button class="btn" type="button" data-act="go"${g ? ' disabled' : ''}>搭箭（空白鍵）</button>`}<button class="btn ghost" type="button" data-act="close">收弓</button></div>`;
      requestAnimationFrame(() => { if (PANEL === this && !MGAME) mgameDraw({ k: 'gy2_shot', idle: 1, st: GY2_TR.st, w: GY2_TR.w, ph: GY2_TR.ph, aim: GY2_TR.aim0 }, 0); });
      return { title: '射藝試煉<small>射日宗箭場・場上借你一張練習弓</small>', cls: 'wide gy2-trial' + (g ? ' playing' : ''), body };
    },
    key(code) {
      if (MGAME && MGAME.panel === this) { if (code === 'Escape') { mgameStop(); renderPanel(); return true; } return mgameKey(code); }
      if (code === 'Space' || code === 'Enter' || code === 'NumpadEnter') { (GY2_TR.done ? this.on.again : this.on.go).call(this); renderPanel(); return true; }
      const n = { Digit1: 0, Digit2: 1, Digit3: 2 }[code]; if (n !== undefined) { this.on.stage.call(this, n); renderPanel(); return true; }
      return false;
    },
    on: {
      stage(i) { i = +i; if (MGAME || (i && !s.pass[i - 1])) return; GY2_TR = { st: i, hits: [], done: 0, msg: '' }; gy2NewArrow(); },
      again() { if (MGAME) return; GY2_TR = { st: GY2_TR.st, hits: [], done: 0, msg: '' }; gy2NewArrow(); },
      go() {
        if (MGAME || GY2_TR.done || GY2_TR.hits.length >= 3) return;
        if (Array.isArray(window.GY2_SHOT) && window.GY2_SHOT.length) return void gy2Arrow(window.GY2_SHOT.shift(), 0);
        GY2_TR.msg = '';
        const g = mgameStart('gy2_shot', profLv('gong'), () => {
          if (PANEL !== this) return; const y = g.pts === undefined ? null : gy2ShotY(g.st, g.aim, g.rel, g.w, g.ph);
          gy2Arrow(g.pts || 0, y && y[0] - y[1]); renderPanel();   // 偏多少：箭插在靶上的位置
        });
      }
    } });
}
// 每一箭換風、換靶的相位、換起手的瞄點
function gy2NewArrow() { const tr = GY2_TR, sgn = rnd() < 0.5 ? -1 : 1; tr.w = sgn * (0.35 + rnd() * 0.65); tr.ph = rnd() * 6.28; tr.aim0 = 20 + (rnd() < 0.5 ? -1 : 1) * ri(3, 7); }
// 一箭射完：記分，三箭一輪結算
function gy2Arrow(pts, dy) {
  const tr = GY2_TR, s = gy2S(); tr.hits.push([pts, dy]); gainProf('gong', 1);
  if (tr.hits.length < 3) { gy2NewArrow(); return; }
  const D = GY2_STAGE[tr.st], sum = tr.hits.reduce((a, h) => a + h[0], 0); tr.done = 1; passTime(20, {});
  s.best[tr.st] = Math.max(s.best[tr.st], sum);
  if (sum < D.pass) { tr.msg = `${sum} 分，差 ${D.pass - sum} 分。箭師：「手別急，再來。」`; return; }
  if (s.pass[tr.st]) { tr.msg = `${sum} 分，過了。箭師點點頭：「穩。」`; return; }
  s.pass[tr.st] = day();
  const gift = [() => { addItem('gy2_arrow', 5); return '五支白羽箭'; }, () => { addItem('gy2_whistle', 2); return '兩支鳴鏑'; }, () => { addItem('gy2_sun', 1); P.gold += 20; return '一塊日晷石、20 兩'; }][tr.st]();
  facRep('tiangong', GY2.rep.st[tr.st], '射藝試煉・' + D.n);
  tr.msg = `${sum} 分，${D.n}過了！箭師遞給你${gift}。` + (tr.st === 0 ? (gy2Member() ? '' : '「上靶了。去大殿見宗主，就能掛名。」') : tr.st === 2 ? '「遠靶都過了，宗門裡沒幾個人。」' : '');
  log(`【射藝試煉】${tr.msg}`, 'good'); loreAdd('c_gy2_sheri', '射藝試煉'); UI.refresh();
}
document.head.insertAdjacentHTML('beforeend', `<style>
.gy2-trial .gy2-arr { display: flex; align-items: center; gap: 8px; margin: 6px 0; font: 600 13px var(--f-ui); }
.gy2-trial .gy2-arr .gy2-a { display: inline-block; min-width: 34px; padding: 2px 6px; text-align: center; background: #0f1a20; border: 1px solid var(--line); }
.gy2-trial .gy2-a.r0 { color: #9adf7a; } .gy2-trial .gy2-a.r1 { color: var(--paper); } .gy2-trial .gy2-a.r2 { color: var(--danger); }
</style>`);

/* ---------- 浴日、落石、每刻 ---------- */
function gy2Bath() {
  const s = gy2S();
  if (!gy2Dawn()) { if (!passTime(30, {})) return; P.fat = clamp(P.fat - 5, 0, 100); log('你下潭泡了半小時。水是溫的，但金霧已經散了——守祠人說，羲和只在破曉時來。（疲累 −5）', 'sys'); UI.refresh(); return; }
  if (s.bath === day()) return UI.info('浴日潭', '今天已經泡過了。日頭只洗一次澡。');
  if (!passTime(30, {})) return;
  s.bath = day(); const t = S.t % 1440; P.gy2Sun = S.t - t + 1440 + 300;   // 到明天破曉
  P.fat = clamp(P.fat - 30, 0, 100); P.hp = Math.min(maxHp(), P.hp + 10);
  log('東邊雲海上冒出日頭，潭面一下子成了金的。你泡在金霧裡，從指尖暖到眼底。（疲累 −30、生命 +10；今天看得特別清楚：命中 +6%）', 'good');
  UI.float(P.x, P.y, '浴日', '#f8d060'); loreAdd('c_gy2_sheri'); UI.refresh();
}
// 西口崖道：偶爾落石（下雨多一倍）；躲得開躲不開看身法
function gy2Rock() {
  const s = gy2S(); if (S.t - s.rock < 30) return;
  const a = areaAt(P.x, P.y); if (!a || a[0] !== '西口崖道' || BIN[K(P.x, P.y)] >= 0) return;
  const wet = /rain|downpour/.test(wxNow()); if (gy2Roll() >= GY2.rockP * (wet ? 2 : 1)) return;
  s.rock = S.t;
  if (rnd() < 0.4 + (attrVal('shen') - 10) * 0.03) { log('頭頂嘩啦一響——幾塊石頭從山壁上滾下來，你往欄杆邊一閃，擦著肩膀過去了。', 'sys'); return; }
  const d = ri(3, 6); P.hp = Math.max(1, P.hp - d); UI.float(P.x, P.y, '-' + d, '#ff7a6b'); UI.flash(P); log(`山壁上滾下一陣落石，砸在你肩上。（生命 −${d}）`, 'bad'); UI.stopAuto();
}
function ganyuanTick(o) {
  gy2S();
  for (const id in GY2_SHOPS) if (!S.shops[id]) { S.shops[id] = SHOPS[id].stock.map(([i, n]) => ({ id: i, n })); shopCash(id); }
  if (P._away || (o && o.sleep)) return;
  gy2Rock();
}

/* ---------- 頭上按鈕：上靶、問規矩、試煉、差事、學做箭、學破甲箭、交弓（青丘的果農） ---------- */
Object.assign(HB, { gy2_join: ['w_bow', '上靶'], gy2_rule: ['ui_rumor', '問規矩'], gy2_trial: ['w_bow', '射藝試煉'], gy2_pat: ['ui_explore', '巡崖'], gy2_mat: ['ui_coin', '找料'],
  gy2_ord: ['ui_quest', '送弓'], gy2_lf: ['scroll', '學造箭'], gy2_lp: ['scroll', '學破甲箭'], gy2_give: ['ui_quest', '交弓'] });
// 找料：每天一樣（牛角、獸筋、鰾膠、箭竹）
const GY2_MATS = [['gy2_horn', 1], ['sinew', 2], ['gy2_glue', 1], ['gy2_bamboo', 3]].filter(([id]) => ITEMS[id]);
const gy2MatToday = () => GY2_MATS[day() % GY2_MATS.length];
const gy2NeedMember = '要先在大殿上靶（掛名）';
function gy2Opts(e) {
  const s = gy2S(), o = [], d = e.def, mem = gy2Member();
  if (d === 'gy2_master') o.push({ act: 'gy2_join', label: '上靶（拜入射日宗）', extra: mem ? '已經是射日宗的人了' : s.pass[0] ? '過了近靶・掛名' : '先過射藝試煉的近靶', dis: mem || !s.pass[0] });
  if (d === 'gy2_gate' || d === 'gy2_master') o.push({ act: 'gy2_rule', label: '問規矩', extra: mem ? (gy2Inner() ? '自己人' : '掛了名') : '生人' });
  if (d === 'gy2_coach') o.push({ act: 'gy2_trial', label: '射藝試煉', extra: `近 ${s.pass[0] ? '✓' : '·'}　中 ${s.pass[1] ? '✓' : '·'}　遠 ${s.pass[2] ? '✓' : '·'}` });
  if (d === 'gy2_disc') { const p = s.pat, today = p && p.d === day(); o.push({ act: 'gy2_pat', label: today && !p.got ? (p.kill >= 2 ? '回報：鵰打下來了' : '巡崖（還沒打完）') : '接巡崖的差事', extra: !mem ? gy2NeedMember : today && p.got ? '今天巡過了' : today ? `打下 ${p.kill || 0}／2 隻` : '射下崖上偷雛的鵰・有賞', dis: !mem || !!(today && (p.got || p.kill < 2)) }); }
  if (d === 'gy2_bowyer') {
    const [id, n] = gy2MatToday(), done = s.mat === day();
    o.push({ act: 'gy2_mat', label: `交料：${ITEMS[id].n} ×${n}`, extra: !mem ? gy2NeedMember : done ? '今天交過了' : `身上 ${countItem(id)}／${n}`, dis: !mem || done || countItem(id) < n });
    const od = s.ord; o.push({ act: 'gy2_ord', label: '領送弓的差事', extra: !mem ? gy2NeedMember : od && !od.done ? '弓還沒送到青丘' : od && day() - od.d < 7 ? '下一張弓還沒做好' : '送到青丘堂庭村的果農・約 8 小時', dis: !mem || !!(od && (!od.done || day() - od.d < 7)) });
    o.push({ act: 'gy2_lp', label: '學破甲箭', extra: !mem ? gy2NeedMember : s.pierce ? '學過了' : '掛了名的，白教', dis: !mem || !!s.pierce });
  }
  if (d === 'gy2_fletcher') o.push({ act: 'gy2_lf', label: '學造箭', extra: s.fletch ? '學過了' : `${GY2.fletch} 兩・箭台借你用`, dis: !!s.fletch });
  if (d === 'qq2_farmer' && countItem('gy2_order')) o.push({ act: 'gy2_give', label: '交弓', extra: '射日宗弓房訂的弓' });
  return o;
}
{ const to0 = talkOpts; talkOpts = function (e, sub, atk) {
  const o = to0(e, sub, atk); if (sub || e.k !== 'npc' || e.st === 's') return o;
  const add = gy2Opts(e); if (!add.length) return o;
  const i0 = o.findIndex(x => x.act === 'gift' || x.act === 'crime'), at = i0 < 0 ? o.length : i0;
  o.splice(at, 0, ...add); return o;
}; }
{ const ip0 = interactPanel; interactPanel = function (e, line) {
  ip0(e, line); if (!HEAD || HEAD.e !== e || !HEAD.on) return;
  for (const a of ['gy2_join', 'gy2_rule', 'gy2_pat', 'gy2_mat', 'gy2_ord', 'gy2_lf', 'gy2_lp', 'gy2_give']) HEAD.on[a] = function () { this.line = gy2Act(e, a); };
  HEAD.on.gy2_trial = function () { headClose(); gy2Trial(); };
}; }
const GY2_RULE = '生人：箭場、大殿、弓房（只賣弓弦蠟）。\n過了近靶、在大殿見過宗主的（掛名）：弓房的箭都賣、接差事。\n自己人（天工盟聲望 30）：藏弓閣。\n箭不殺無名之人。';
function gy2Act(e, a) {
  const s = gy2S(), mem = gy2Member();
  if (a === 'gy2_rule') return mem ? (gy2Inner() ? '「自己人。藏弓閣的門為你開著。」' : `「掛了名，弓房的箭都賣你。天工盟那邊再多 ${Math.max(0, Math.ceil(GY2.inner - repOf('tiangong')))} 分，就是自己人。」`) : '「生人只到箭場、大殿、弓房。想掛名，先去箭場過近靶，再上來見宗主。」';
  if (a === 'gy2_join') {
    if (mem) return '「你已經是射日宗的人了。」'; if (!s.pass[0]) return '「先去箭場，過了近靶再來。」';
    s.member = day(); const n = Math.max(3, GY2.rep.join - repOf('tiangong')); facRep('tiangong', n, '上靶，拜入射日宗');
    if (FAC.yanzhu) facRep('yanzhu', -3, '入了射日宗（十日的舊怨）');
    log('宗主伸手摸了摸你的弓臂，又摸了摸你的手指上的繭：「手穩。從今天起，你的箭就是射日宗的箭。」', 'good'); loreAdd('c_gy2_sheri', '上靶'); UI.refresh();
    return '「記著：箭不殺無名之人。誰拿錢來買你的箭，你就讓他把錢拿回去。」';
  }
  if (!mem && a !== 'gy2_lf' && a !== 'gy2_give') return '「這是宗門的事。你先去大殿上靶。」';
  if (a === 'gy2_pat') {
    const p = s.pat;
    if (p && p.d === day() && !p.got && p.kill >= 2) {
      p.got = 1; P.gold += 10; addItem('gy2_arrow', 3); facRep('tiangong', GY2.rep.pat, '巡崖射鵰'); if (FAC.yanzhu) facLose('yanzhu', 1, '射日宗的差事');
      UI.refresh(); return '「兩隻都下來了？鵝雛保住了。這三支箭、十兩，拿著。」';
    }
    if (p && p.d === day()) return p.got ? '「今天巡過了。」' : `「還有 ${2 - (p.kill || 0)} 隻在崖上。往東邊崖邊走，鵰巢那一帶。」`;
    s.pat = { d: day(), kill: 0, got: 0 };
    for (let i = 0; i < 2; i++) { const f = spawnFoe('gy2_diao', GY2_NEST[0] - 2 + i * 2, GY2_NEST[1] + (i ? 2 : -1)); placeNear(f, f.x, f.y); f.hx = GY2_NEST[0]; f.hy = GY2_NEST[1]; f.gy2job = 1; }
    log('大弟子指著東邊的崖：「鵰巢在那邊，兩隻鵰天天下來叼鵝雛。射下來，帶個話回來。」', 'sys'); UI.refresh();
    return '「一箭一獸。射了就去撿，別讓牠爛在崖上。」';
  }
  if (a === 'gy2_mat') {
    const [id, n] = gy2MatToday(); if (s.mat === day()) return '「今天的料夠了。」'; if (countItem(id) < n) return `「我要的是${ITEMS[id].n}，${n} 份。」`;
    takeItems(id, n); s.mat = day(); P.gold += 12; facRep('tiangong', GY2.rep.mat, '替弓房找料'); UI.refresh();
    return `「${ITEMS[id].n}，好。十二兩，拿去。」`;
  }
  if (a === 'gy2_ord') {
    const od = s.ord; if (od && (!od.done || day() - od.d < 7)) return od.done ? '「下一張還沒做好。」' : '「弓還在你身上，青丘那邊等著呢。」';
    s.ord = { d: day(), done: 0 }; addItem('gy2_order', 1); UI.refresh();
    return '「青丘堂庭村的果農訂的，要趕白猿。往西出崖道，約八個時辰。路上別讓山賊摸了去。」';
  }
  if (a === 'gy2_lp') { if (s.pierce) return '「學過了。」'; s.pierce = 1; UI.refresh(); return '「破甲箭：鏃用兩個熔成一個長的，桿上多抹一道鰾膠。箭鋪的箭台就做得出來。」（學會做破甲箭）'; }
  if (a === 'gy2_lf') {
    if (s.fletch) return '「學過了。」'; if (P.gold < GY2.fletch) return `「學費 ${GY2.fletch} 兩。」`;
    P.gold -= GY2.fletch; s.fletch = 1; UI.refresh(); return '「箭竹一根削桿、鵝羽兩根劈開黏尾、箭鏃一個。箭台就在屋裡。」（學會做白羽箭）';
  }
  if (a === 'gy2_give') {
    if (!countItem('gy2_order')) return '「弓呢？」';
    takeItems('gy2_order', 1); if (s.ord) s.ord.done = 1; P.gold += 15; facRep('tiangong', GY2.rep.ord, '送弓下山'); if (FAC.yanzhu) facLose('yanzhu', 1, '替射日宗跑腿');
    UI.refresh(); return '「射日宗的弓！這下白猿再來，我也有傢伙了。」（果農付了 15 兩）';
  }
  return '';
}

/* ---------- 物件 ---------- */
const gy2Hint = (act, st, t, off) => ({ how: '撞上去', act, t: t || '', st: st || '', off: !!off });
Object.assign(ODEF[O.GY2_LANE], { use() { gy2Trial(); }, hint() { return gy2Hint('射藝試煉', '三關各三箭', '一輪約 20 分'); } });
Object.assign(ODEF[O.GY2_TARGET], { use(x, y, k) { UI.info('靶', ['近靶：草捆紮的圓靶，紅心比拳頭小。', '中靶：架子高一點，風一吹靶面就晃。', '遠靶：立在對面崖上，繩子拉著上下晃。'][OVAR[k] | 0] + '\n\n（到射位樁那裡射。）'); }, hint() { return gy2Hint('看'); } });
Object.assign(ODEF[O.GY2_FLAG], { use() { const w = gy2Wind(); UI.info('風旗', Math.abs(w) < 0.15 ? '旗垂著，沒什麼風。' : `旗往${w > 0 ? '南' : '北'}飄，${Math.abs(w) > 0.6 ? '風不小' : '風不大'}。箭也會往那邊偏。`); }, hint() { return gy2Hint('看風'); } });
Object.assign(ODEF[O.GY2_PILLAR], { use() { UI.info('九日石柱', '兩根石柱，從上到下刻著九個日輪，前八個都被一支刻出來的箭射穿，最底下那個完好。\n門房說：「留一個，天下才有白天。」'); }, hint() { return gy2Hint('看'); } });
Object.assign(ODEF[O.GY2_BIGBOW], { use() { UI.info('巨弓', '一張比人還長的弓供在木架上，弓背漆金，弦是新換的。\n宗主說，這張弓沒有人拉得開，也不必有人拉開。'); }, hint() { return gy2Hint('看'); } });
Object.assign(ODEF[O.GY2_SUNDIAL], { use() { UI.info('日晷', '觀日台崖邊的日晷，針影落在' + ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'][Math.floor(((hour() + 1) % 24) / 2)] + '時的刻度上。' + (gy2Dawn() ? '\n\n東邊的雲海上，日頭正冒出來。' : '')); }, hint() { return gy2Hint('看'); } });
Object.assign(ODEF[O.GY2_STATUE], { use() { UI.info('羲和像', '泥塑上彩的女神，駕著車，手裡捧一輪日。\n「羲和者，帝俊之妻，生十日。」日頭每天從這裡出去，晚上在潭裡洗了澡再回來。'); }, hint() { return gy2Hint('看'); } });
Object.assign(ODEF[O.GY2_BATH], { use() { gy2Bath(); }, hint() { return gy2Hint('浴日', gy2Dawn() ? '破曉・一天一次' : '破曉時才是金的', '半小時'); } });
Object.assign(ODEF[O.GY2_NEST], { use() { UI.info('鵰巢', '崖縫裡一團枯枝，墊著鵝毛。地上散著幾根小鵝的骨頭。'); }, hint() { return gy2Hint('看'); } });
Object.assign(ODEF[O.GY2_GOOSE], { use() { UI.info('白鵝', pick(['鵝伸長脖子朝你嘎了一聲。', '鵝低頭啄你的鞋。', '鵝張開翅膀，白得刺眼。'])); }, hint() { return gy2Hint('看'); } });
// 箭台：做白羽箭、破甲箭；換弦上蠟（修弓）
const GY2_RX = {
  gy2_arrow: { n: 4, mins: 20, need: { gy2_bamboo: 1, gy2_goose: 2, gy2_head: 1 } },
  gy2_pierce: { n: 3, mins: 30, need: { gy2_bamboo: 1, gy2_goose: 2, gy2_head: 2, gy2_glue: 1 } }
};
const gy2Lack = (need) => Object.entries(need).filter(([id, n]) => countItem(id) < n).map(([id, n]) => `${ITEMS[id].n} ${countItem(id)}／${n}`).join('、');
function gy2Make(id) {
  const R0 = GY2_RX[id], lack = gy2Lack(R0.need); if (lack) return log(needLine('做' + ITEMS[id].n, '缺' + lack), 'bad');
  actRing(R0.mins, '做' + ITEMS[id].n, () => {
    if (gy2Lack(R0.need) || !passTime(R0.mins, {})) return;
    for (const [k, n] of Object.entries(R0.need)) takeItems(k, n);
    addItem(id, R0.n); gainProf('gong', 1); log(`你在箭台上削桿、劈羽、上鏃，做成 ${R0.n} 支${ITEMS[id].n}。`, 'good'); UI.refresh();
  }, { still: 1 });
}
function gy2Wax() { if (!countItem('gy2_wax')) return log(needLine('上弦蠟', '缺弓弦蠟'), 'bad'); if (!isBow()) return log(needLine('上弦蠟', '要拿著弓'), 'bad'); takeItems('gy2_wax', 1); passTime(10, {}); P.gy2Wax = S.t + GY2.waxDays * 1440; log(`你換了根弦，抹上弓弦蠟。三天內弓弩命中 +${GY2.wax * 100}%。`, 'good'); UI.refresh(); }
Object.assign(ODEF[O.GY2_FLETCH], {
  use() {
    const s = gy2S(); if (!s.fletch) return UI.info('箭台', '桌上一捆箭竹、一盤鵝羽、一排鐵鏃。你不會做，先找箭匠學。');
    const r = (id, t) => [`${t}（${Object.entries(GY2_RX[id].need).map(([k, n]) => ITEMS[k].n + ' ' + n).join('、')} → ${GY2_RX[id].n} 支・${GY2_RX[id].mins} 分）`, () => gy2Make(id)];
    const o = [r('gy2_arrow', '做白羽箭')]; o.push(s.pierce ? r('gy2_pierce', '做破甲箭') : ['破甲箭（掛了名，找弓房的老師傅學）', null]);
    o.push([`換弦上蠟（弓弦蠟 1・三天命中 +${GY2.wax * 100}%）`, countItem('gy2_wax') ? gy2Wax : null], ['離開']);
    UI.choice('箭台', '箭竹削桿，鵝羽兩根劈開黏尾，鐵鏃套上去，纏一道筋。', o);
  },
  hint() { return gy2Hint('造箭', S && S.gy2 && S.gy2.fletch ? '' : '先找箭匠學'); }
});
// 鳴鏑：射出去，附近的野獸都掉頭回窩
{ const U0 = useItem; useItem = function (idx) {
  const it = P.inv[idx]; if (!it) return U0(idx);
  if (it.id === 'gy2_whistle') {
    const fs = S.ents.filter(e => !e.dead && e.k === 'mon' && FOE[e.mon] && FOE[e.mon].beast && mdist(e, P) <= 10);
    for (const e of fs) { e.aw = 0; e.ret = 1; }
    removeItem(idx, 1); passTime(2, {}); log(`你朝天放了一支鳴鏑，尖嘯在崖間轉了好幾圈。${fs.length ? `附近 ${fs.length} 隻野獸掉頭跑了。` : '四下沒有動靜。'}`, fs.length ? 'good' : 'sys'); UI.refresh(); return;
  }
  if (it.id === 'gy2_wax') return gy2Wax();
  return U0(idx);
}; }
{ const ia0 = itemActs; itemActs = function (it) { const a = ia0(it); if (it.id === 'gy2_whistle') a.unshift(['use', '放鳴鏑']); return a; }; }

/* ---------- 天工盟的聲望卡（射日宗這一半：門檻 10、30） ---------- */
facOpen('tiangong', {
  perks: [[10, 'w_bow', '射日宗・上靶', '過了近靶、在大殿見宗主上靶，就算掛名：射日宗弓房賣你白羽箭、破甲箭、鳴鏑；接巡崖、找料、送弓的差事；弓房的老師傅教破甲箭。'],
    [GY2.inner, 'scroll', '射日宗・自己人', '藏弓閣的門為你開：買得到甘淵弓；宗主傳〈連珠〉。']],
  how: [['w_bow', '射藝試煉 +2～5'], ['ui_quest', '射日宗差事 +2～4']], col: '#e8d08a', emblem: GY2_EMB
});
// 〈連珠〉：宗主只傳自己人
skDef({ id: 'gy2_lianzhu', prof: 'gong', lv: 20, kind: 'act', way: 'teach', n: '連珠', ic: 'sk_multi',
  d: '射日宗的射法：一口氣三箭，各 50% 傷害、各自算命中。拿弓弩，技能列上按。冷卻 4 手、疲累 6。',
  teach: [{ who: 'gy2_master', fee: 30, hrs: 4, why: () => (gy2Inner() ? '' : '要射日宗自己人（上過靶、天工盟聲望 30）') }],
  cd: 4, fat: 6, hv: 100, can() { return weArmWhy(this, 'gong'); },
  run(ctx) { for (let i = 0; i < 3; i++) { const t = weAlive(ctx.tgt) ? ctx.tgt : weTgt(ctx); if (t) ctx.hit(t, 0.5); } } });
WC_SAY.gy2_master = ['「連珠不是快。三箭是一口氣，氣不斷，箭就不斷。」', '（宗主閉著眼，聽你一箭一箭地放。4 小時後，他點了點頭。）'];

/* ---------- 生成 ---------- */
function buildGanyuan() {
  GR = new Uint16Array(MW * MH).fill(G.GY2_GRASS); OB = new Uint16Array(MW * MH); ROAD = new Uint8Array(MW * MH); ZN = new Int16Array(MW * MH).fill(-1); BIN = new Int16Array(MW * MH).fill(-1);
  const put = (x, y, o, v) => { if (!inb(x, y)) return; OB[K(x, y)] = o; if (v !== undefined) OVAR[K(x, y)] = v; };
  const gset = (x, y, g) => { if (inb(x, y)) GR[K(x, y)] = g; };
  const rect = (x0, y0, x1, y1, fn) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inb(x, y)) fn(x, y); };
  const road = (g) => (x, y) => { gset(x, y, g); ROAD[K(x, y)] = 1; };
  const sign = (x, y, t) => { put(x, y, O.SIGN); SIGNS[K(x, y)] = t; };
  const voidAt = (x, y, g) => { gset(x, y, g); put(x, y, O.GY2_VOID); };
  // 底：草地裡一片一片露出的崖石
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (vnoise(x / 7, y / 7, 3401) > .6) gset(x, y, G.GY2_ROCK);
  // 雲海（東邊）、遠靶那塊崖頭
  for (let y = 0; y < MH; y++) for (let x = gy2Edge(y); x < MW; x++) { if (gy2Isle(x, y)) gset(x, y, G.GY2_ROCK); else voidAt(x, y, G.GY2_CLOUD); }
  // 西口崖道：北邊山壁（中間一道山溝通山賊窩）、南邊欄杆外是深谷
  for (let x = 0; x <= 20; x++) { const b = 50 + Math.round(2 * Math.sin(x / 3)) - (x > 16 ? (x - 16) * 2 : 0); for (let y = 43; y <= b; y++) voidAt(x, y, G.GY2_CHASM); }
  rect(0, 39, 21, 41, road(G.GY2_SOIL));
  // 弓戶村的街、往山門、往箭場與浴日潭的路；山門的石階；射日崖的白石板；箭場
  rect(22, 37, 46, 43, road(G.GY2_SOIL)); rect(47, 39, 53, 41, road(G.GY2_SOIL));
  rect(50, 24, 53, 38, road(G.GY2_STEP)); rect(50, 22, 66, 24, road(G.GY2_PAVE));
  rect(54, 3, 76, 14, (x, y) => gset(x, y, G.GY2_PAVE)); rect(64, 15, 66, 21, road(G.GY2_PAVE)); rect(77, 9, 83, 14, (x, y) => { GR[K(x, y)] = G.GY2_PAVE; OB[K(x, y)] = 0; });
  rect(51, 42, 52, 71, road(G.GY2_SOIL)); rect(53, 51, 56, 55, road(G.GY2_SOIL)); rect(53, 70, 61, 71, road(G.GY2_SOIL)); rect(53, 59, 58, 60, road(G.GY2_SOIL));
  rect(53, 49, 78, 57, (x, y) => { if (GR[K(x, y)] !== G.GY2_CLOUD && !ROAD[K(x, y)]) gset(x, y, G.GY2_GRASS); });
  // 溪（往西到圖邊）、浴日潭
  for (let x = 0; x <= 62; x++) { const c = gy2Cy(x); for (const y of [c, c + 1]) { if (ROAD[K(x, y)]) gset(x, y, G.BRIDGE); else { gset(x, y, G.WATER); OB[K(x, y)] = 0; } } }
  for (let y = 62; y <= 76; y++) for (let x = 60; x <= 76; x++) if (((x - 68) / 5.5) ** 2 + ((y - 69) / 3.5) ** 2 < 1) voidAt(x, y, G.GY2_POOL);
  // 建築
  for (const b of GY2_BLD) {
    const bi = BIDX[b.id], x1 = b.x + b.w - 1, y1 = b.y + b.h - 1;
    rect(b.x, b.y, x1, y1, (x, y) => { ZN[K(x, y)] = bi; BIN[K(x, y)] = bi; gset(x, y, b.floor); put(x, y, x === b.x || x === x1 || y === b.y || y === y1 ? b.wall : 0); ROAD[K(x, y)] = 0; });
    for (const [x, y, d] of b.doors) { put(x, y, O.DOOR); DOORS[K(x, y)] = Object.assign({ b: bi }, d); }
    for (const [x, y] of b.wins) put(x, y, O.WIN_H);
  }
  DOORS[K(...GY2_VAULT_DOOR)].gy2v = 1;
  // 屋裡：客店、弓鋪、箭鋪（箭台）、熬膠的家、大殿（巨弓）、弓房、藏弓閣、羲和祠
  put(30, 30, O.BED); for (const x of [24, 25, 26]) put(x, 30, O.MAT); put(24, 33, O.MAT); put(29, 33, O.TABLE); put(30, 33, O.CHAIR); put(31, 31, O.STOVE); put(26, 33, O.BENCH);
  put(41, 30, O.BED); put(36, 30, O.GY2_RACK, 0); put(37, 30, O.GY2_RACK, 1); put(40, 33, O.TABLE); put(36, 33, O.SHELF);
  put(24, 47, O.GY2_FLETCH); put(29, 46, O.BED); put(24, 49, O.BARREL); put(29, 49, O.SHELF);
  put(39, 46, O.BED); put(35, 46, O.BED); put(35, 49, O.STOVE); put(38, 49, O.TABLE);
  put(64, 5, O.GY2_BIGBOW); put(63, 5, O.WIDE); put(65, 5, O.WIDE); put(69, 6, O.BED); put(59, 5, O.GY2_BANNER); put(69, 9, O.GY2_BANNER);
  put(56, 20, O.BED); put(57, 20, O.BED); put(61, 20, O.BED); put(62, 20, O.BED); put(56, 17, O.GY2_FLETCH); put(62, 17, O.GY2_RACK, 0); put(62, 18, O.GY2_RACK, 1);
  put(73, 20, O.BED); put(68, 17, O.GY2_RACK, 1); put(68, 19, O.GY2_RACK, 0); put(73, 17, O.SHELF);
  put(58, 64, O.GY2_STATUE); put(60, 63, O.BED); put(56, 63, O.TABLE);   // 神像在裡牆，門進來直走就是
  // 山門：兩根九日石柱、規矩木牌；射日崖：旗、觀日台的日晷
  put(49, 37, O.GY2_PILLAR); put(54, 37, O.GY2_PILLAR); put(55, 39, O.GY2_BANNER); put(48, 41, O.GY2_BANNER);
  sign(48, 38, '「射日宗」\n' + GY2_RULE);
  put(61, 12, O.GY2_BANNER); put(67, 12, O.GY2_BANNER); put(80, 11, O.GY2_SUNDIAL);
  for (const x of [77, 83]) for (const y of [9, 14]) put(x, y, O.GY2_RAIL);
  // 弓戶村：茶棚、晾場、熬膠鍋、鵝欄
  put(45, 34, O.GY2_KETTLE); put(43, 35, O.TABLE); put(43, 36, O.BENCH); put(45, 36, O.BENCH);
  for (const [x, y, v] of [[42, 45, 0], [44, 45, 1], [42, 47, 1], [44, 47, 0], [46, 45, 0]]) put(x, y, O.GY2_RACK, v);
  put(41, 50, O.GY2_GLUE);
  rect(22, 53, 31, 58, (x, y) => { if ((x === 22 || x === 31 || y === 53 || y === 58) && !(x === 26 && y === 53)) put(x, y, O.GY2_PEN); });
  for (const [x, y, v] of [[24, 55, 0], [27, 56, 1], [29, 54, 0], [25, 57, 1]]) put(x, y, O.GY2_GOOSE, v);
  sign(21, 38, '「弓戶村」\n客店、弓鋪在北；箭鋪、熬膠的在南。\n東：射日宗山門　東南：箭場、浴日潭');
  sign(2, 38, '「往青丘」\n往西約 8 小時，出了崖道是紅葉林。路上沒有人家，帶夠乾糧。');
  // 西口崖道：山壁、欄杆、落石
  for (let x = 0; x <= 20; x++) for (let y = 35; y <= 38; y++) if (!(x >= 11 && x <= 15) && !(x <= 3 && y === 38)) put(x, y, O.GY2_CLIFF);
  for (let x = 0; x <= 21; x++) put(x, 42, O.GY2_RAIL);
  put(7, 40, O.GY2_FALLEN, 0); put(17, 39, O.GY2_FALLEN, 1); put(13, 41, O.GY2_FALLEN, 1);
  // 箭場：射位樁、三道靶、風旗
  put(55, 53, O.GY2_LANE); put(62, 53, O.GY2_TARGET, 0); put(69, 53, O.GY2_TARGET, 1); put(87, 53, O.GY2_TARGET, 2);
  put(65, 50, O.GY2_FLAG); put(72, 50, O.GY2_FLAG); put(58, 56, O.GY2_FLAG);
  sign(53, 50, '「箭場」\n射位樁上射：近靶、中靶、遠靶各三箭。\n場上借弓，不收錢。');
  // 浴日潭：入水的石階；巡崖的鵰巢
  put(62, 70, O.GY2_BATH); put(GY2_NEST[0], GY2_NEST[1], O.GY2_NEST);
  sign(60, 72, '「浴日潭」\n破曉那個時辰下水，一天一次。');
  // 林子：矮松、白樺、石頭；聚落、路邊、崖邊不長；圖邊一圈
  const nearRoad = (x, y) => DIRS.concat([[0, 0]]).some(([dx, dy]) => inb(x + dx, y + dy) && ROAD[K(x + dx, y + dy)]);
  const open = (x, y) => (x >= 21 && x <= 47 && y >= 28 && y <= 59) || (x >= 47 && x <= 84 && y >= 2 && y <= 25) || (x >= 47 && x <= 56 && y >= 25 && y <= 44) || (x >= 50 && x <= 80 && y >= 45 && y <= 78) || (x >= 68 && x <= 80 && y >= 28 && y <= 44) || (x <= 21 && y >= 35 && y <= 53);
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const k = K(x, y), g = GR[k], r = h2(x, y, 3402); if (OB[k] || ROAD[k] || ZN[k] >= 0 || g === G.WATER || g === G.BRIDGE || g === G.GY2_CLOUD || g === G.GY2_CHASM || g === G.GY2_POOL || g === G.GY2_PAVE) continue;
    if (x < 2 || y < 2 || y > MH - 3) { if (!(y >= 38 && y <= 41 && x < 2) && !(y >= gy2Cy(x) && y <= gy2Cy(x) + 1)) put(x, y, r < .7 ? O.GY2_PINE : O.GY2_BIRCH); continue; }
    if (open(x, y) || nearRoad(x, y) || x >= gy2Edge(y) - 2) continue;
    if (r < .13) put(x, y, O.GY2_PINE); else if (r < .19) put(x, y, O.GY2_BIRCH); else if (r < .215) put(x, y, O.ROCK);
  }
  // 窩、人站的格子清空
  const natural = (o) => o === O.GY2_PINE || o === O.GY2_BIRCH || o === O.ROCK;
  const clear = (x, y, r) => rect(x - r, y - r, x + r, y + r, (a, b) => { if (a > 1 && b > 1 && a < MW - 2 && b < MH - 2 && natural(OB[K(a, b)])) OB[K(a, b)] = 0; });
  for (const l of GY2_LAIRS) { clear(l.x, l.y, 2); if (l.tr && GR[K(l.tr[0], l.tr[1])] !== G.WATER) put(l.tr[0], l.tr[1], O.TRACK); }
  clear(GY2_NEST[0] - 1, GY2_NEST[1] + 1, 2);
  for (const d of GY2_NPCS) for (const s of d.sched.concat([[0, ...d.pos]])) { const k = K(s[1], s[2]); if (natural(OB[k])) OB[k] = 0; }
  exitPlace('ganyuan');
  placeNodes(GY2_ENTRY);
  LIGHTS.length = 0; for (let k = 0; k < MW * MH; k++) { const o = OB[k]; if (o && ODEF[o].l) LIGHTS.push({ x: k % MW, y: (k / MW) | 0, r: ODEF[o].l, o }); }
}
// 藏弓閣：自己人才開；撬鎖也不行（門房說過了）
{ const lf0 = lockFor; lockFor = function (k) { return CUR_MAP === 'ganyuan' && DOORS[k] && DOORS[k].gy2v && !gy2Inner() && ZN[K(P.x, P.y)] !== DOORS[k].b ? 9 : lf0(k); }; }
{ const lp0 = UI.lockPrompt; UI.lockPrompt = function (kind, k, L) { if (kind === 'door' && CUR_MAP === 'ganyuan' && DOORS[k] && DOORS[k].gy2v) return UI.info('藏弓閣', '門從裡頭閂著。門上貼著一張紙：\n「自己人才進。」\n（射日宗掛名、天工盟聲望 ' + GY2.inner + '）'); return lp0(kind, k, L); }; }

const GY2_EXIT = { to: 'qingqiu', x: 0, y: 40, hours: GY2.hours };
MAPS.ganyuan = {
  out: 1, name: '甘淵', region: 'nanshan', cold: -1, spec: GY2_SPEC,
  desc: '往東約 8 小時，路越走越高，紅葉漸漸換成矮松白樺。走到頭是一道斷崖，崖外是雲海——甘淵，太陽洗澡的地方。崖頂是射日宗。路上沒有人家，帶夠乾糧。', wx: 'ganyuan', fog: 0.5, entry: GY2_ENTRY,
  dawn: '天亮了。東邊雲海上冒出日頭，整座崖一下子染成金的。',
  areas: GY2_AREAS, lairs: GY2_LAIRS, layout: GY2_LAYOUT, exits: [GY2_EXIT],
  marks: [['雲海', 96, 40]],
  ground: ganyuanGround, fx: ganyuanFx, tick: ganyuanTick, build: buildGanyuan,
  init() { gy2S(); for (const d of GY2_NPCS) { const e = mkNpc(d); S.ents.push(e); refreshBag(e); } ganyuanTick({}); beastInit(); }
};
TW_NAME.ganyuan = '甘淵';

/* ---------- 青丘東口：清開山崩、鋪到圖邊、加出口（包一層 qingqiu 的 build，不動 map_qingqiu.js） ---------- */
const GY2_QQ_EXIT = { to: 'ganyuan', x: 111, y: 49, hours: GY2.hours };
MAPS.qingqiu.exits.push(GY2_QQ_EXIT);
{ const B0 = MAPS.qingqiu.build; MAPS.qingqiu.build = function () {
  B0();
  for (const y of [49, 50]) { OB[K(110, y)] = 0; OB[K(111, y)] = 0; GR[K(110, y)] = GR[K(111, y)] = G.QK_MOSS; ROAD[K(110, y)] = ROAD[K(111, y)] = 1; }
  OB[K(111, 50)] = O.ROCK; OB[K(GY2_QQ_EXIT.x, GY2_QQ_EXIT.y)] = O.EXIT;
  OB[K(108, 48)] = O.SIGN; SIGNS[K(108, 48)] = '「往甘淵」\n往東約 8 小時，路一直往上走。\n崖上是射日宗。路上沒有人家，帶夠乾糧。';
}; }

/* ---------- 說明頁「甘淵」 ---------- */
HELP_CAT['甘淵'] = 4; HELP_LEAD['甘淵'] = '青丘東口外 8 小時的斷崖與雲海：破曉整座山染金，崖頂是射日宗——射藝試煉、上靶拜師、造箭、浴日。';
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(), qq = p.find(x => x && x[0] === '青丘');   // 青丘說明頁「往東路還不通」改掉
  if (qq && typeof qq[1] === 'string') qq[1] = qq[1].replace('炎州、甘淵的路還不通', '炎州的路還不通；甘淵：東口出去約 8 小時');
  p.push(['甘淵', kv([
    ['怎麼去', `青丘東口（堂庭村往東）出去，約 ${GY2.hours} 小時。帶夠乾糧`],
    ['弓戶村', `客店（通鋪 ${GY2.lodge} 兩、曬日餅、甘淵水）、弓鋪（獵弓、弓弦蠟）、箭鋪（箭、箭鏃、箭竹；${GY2.fletch} 兩學造箭，屋裡的箭台做白羽箭）、茶棚、養鵝的孩子賣鵝羽`],
    ['射日宗的規矩', '生人只到箭場、大殿、弓房（只買得到弓弦蠟）。過了近靶、到大殿見宗主「上靶」就算掛名：弓房的箭都賣、接差事。天工盟聲望 30 是自己人：藏弓閣（甘淵弓）、宗主傳〈連珠〉'],
    ['射藝試煉', '箭場的射位樁：近靶、中靶（有風，看風旗修正）、遠靶（在對面崖上會動，提前放）各三箭。↑↓ 瞄準、空白鍵放箭，五秒內要放。過關有獎、漲天工盟聲望'],
    ['差事', '掛了名才接：巡崖（大弟子，射下兩隻偷鵝雛的鵰）、找料（弓房的老師傅，每天要一樣）、送弓（送到青丘堂庭村的果農）'],
    ['箭', '白羽箭每箭傷害 +40%、破甲箭對披甲的更狠，身上有就先用；鳴鏑放出去附近的野獸掉頭回窩；弓弦蠟抹了三天命中 +4%'],
    ['浴日', '破曉（5–7 點）在浴日潭的石階下水：疲累 −30、生命 +10，到隔天破曉命中 +6%。一天一次'],
    ['西口崖道', '窄道貼著山壁，偶爾落石（下雨更多）；北邊山溝有搶弓的山賊'],
    ['敵人', '瞿如（崖上，會俯衝）、虎蛟（潭與溪裡，掉鰾膠）、大鵰、崖道山賊'],
    ['特產', '甘淵弓、白羽箭、鳴鏑、弓弦蠟、鵝羽、甘淵水、日晷石'],
    ['對頭', '炎祝部記恨射日宗（十日的舊怨）：上靶、替宗門跑腿扣炎祝部聲望；村裡的炎祝部赤銅商不賣給射日宗的人']])]);
  return p;
}; }
