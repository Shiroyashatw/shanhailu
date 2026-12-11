'use strict';
/* V2-RB 南山・青丘（圖 qingqiu，大區 nanshan）：鎮西城南口關往南約十二個小時的戶外圖。終年紅葉的林子裡一座掛滿燈籠的小鎮。
 * 地點：北口紅葉道（進來的路，路邊燈籠柱）、青丘鎮（白牆木格窗、簷下紙燈：客店、酒坊、玉作坊、當鋪、兩間民居；中間的青石板空場夜裡是狐市）、
 * 九尾石（西邊林中，石前擺供品）、狐火林（鎮子四周，夜裡藍火遊走）、堂庭村（東邊竹籬笆圍的棪木果園，兩間屋）、英水（南邊的小河，赤鱬、水玉）。
 * 往南（炎州）、往東（甘淵）先封著，路口擺木牌。鎮子做成「聚落」：有店、有地方睡，沒有律法（沒有 town 欄）。
 * 招牌玩法：狐市（19:00–05:00，三個戴狐面的攤主；貨有一部分是障眼法，天亮變紅葉；身上帶灌灌羽或鑑定熟練 20 看得穿，看穿了可以點破）、
 * 狐火（夜裡撞上去跟著走：水玉、九尾石後的小徑、繞回原地、白猿窩；帶灌灌羽或當晚在九尾石上過供就不會被帶偏）、
 * 白天的酒坊掌櫃、玉匠就是夜裡的攤主（說破了不認）、堂庭村守果園一夜（趕、放、分）。
 * 存檔 S.qq2 = { wisp {格: 哪一夜} 跟過的狐火, gone {攤: 哪一夜} 惱了收攤, nst {攤: 哪一夜} 這一夜的貨擺了沒, met {攤主: 1}, watch 守夜的日子, bless 上供的那一夜, path 小徑拿過狐面, last 狐火最後的結果 }。
 * 測試鉤：window.QQ2_FORCE（數字＝狐火、點破、狐迷那一擲的骰值）。 */
const QQ2 = { jian: 20, lodge: 6, polish: 3, see: 'qq2_feather', hours: 12 };
const QQ2_ENTRY = [56, 1];
const qq2S = () => { if (!S.qq2) S.qq2 = {}; return Object.assign(S.qq2, Object.assign({ wisp: {}, gone: {}, nst: {}, met: {}, watch: -1, bless: -1, path: 0, last: '' }, S.qq2)); };
const qq2Roll = () => (typeof window.QQ2_FORCE === 'number' ? window.QQ2_FORCE : rnd());
const qq2Night = (t) => { const h = Math.floor((t === undefined ? S.t : t) / 60) % 24; return h >= 19 || h < 5; };
const qq2NightId = () => Math.floor((S.t - 300) / 1440);   // 哪一夜（19:00 到隔天 05:00 算同一夜）
const qq2See = () => countItem(QQ2.see) > 0 || profLv('jian') >= QQ2.jian || P.nsaGuan > S.t;   // 烤灌灌（nsa_food.js）吃了半天   // 佩之不惑：帶著灌灌羽、或眼力夠
const qq2Cy = (x) => 64 + Math.round(2 * Math.sin(x / 9));   // 英水的中線

/* ---------- 物品（特產八樣；狐市的幻貨在下面另外生） ---------- */
Object.assign(SHL_DATA.ITEMS, {
  qq2_jade_raw: { name: '水玉（生）', g: '玉', reg: 'qq', wt: 1, stack: 10, type: 'mat', desc: '英水河灘上撿的青石，敲開一角透綠。磨過才值錢。' },
  qq2_jade: { name: '水玉', g: '玉', reg: 'qq', wt: 1, stack: 10, type: 'valuable', desc: '磨好的水玉，透光、溫潤。青丘的玉作坊才磨得出來。' },
  qq2_wine: { name: '桂酒', g: '酒', reg: 'qq', wt: 1, stack: 10, type: 'food', desc: '青丘酒坊的桂花酒，甜，後勁慢。' },
  qq2_fruit: { name: '棪木果', g: '果', reg: 'qq', wt: 0, stack: 20, type: 'food', desc: '堂庭村的果子，紅紫色，像小棗。白猿最愛偷。' },
  qq2_leaf: { name: '紅葉', g: '葉', reg: 'qq', wt: 0, stack: 50, type: 'mat', desc: '青丘四季不落色的紅葉。做染料、夾書，很便宜。' },
  qq2_feather: { name: '灌灌羽', g: '羽', reg: 'qq', wt: 0, stack: 10, type: 'mat', desc: '「佩之不惑。」帶在身上，狐市的障眼法、林裡的狐火都騙不了你。' },
  qq2_ru: { name: '赤鱬', g: '鱬', reg: 'qq', wt: 1, stack: 5, type: 'food', desc: '英水裡人面的紅魚。「食之不疥」：吃了治創口化膿。' }
});
SHL_DATA.BASES.qq2_mask = { name: '狐面', slot: 'head', g: '面', ic: 'qk_mask', ac: 'light', wt: 1, armor: 0, val: 15, plain: true, reg: 'qq', desc: '白底紅紋的狐面。戴著逛狐市，攤主當你是自己人，算便宜一成五。' };
Object.assign(ITEMS, {
  qq2_jade_raw: { n: '水玉（生）', t: 'material', v: 8, w: 1, ic: 'qk_jade_raw', desc: SHL_DATA.ITEMS.qq2_jade_raw.desc },
  qq2_jade: { n: '水玉', t: 'valuable', v: 30, w: 1, ic: 'qk_jade', desc: SHL_DATA.ITEMS.qq2_jade.desc },
  qq2_wine: { n: '桂酒', t: 'food', v: 10, w: 1, sat: 4, fat: -8, ic: 'qk_wine', desc: SHL_DATA.ITEMS.qq2_wine.desc },
  qq2_fruit: { n: '棪木果', t: 'food', v: 3, w: 0, sat: 10, ic: 'qk_fruit', desc: SHL_DATA.ITEMS.qq2_fruit.desc },
  qq2_leaf: { n: '紅葉', t: 'material', v: 1, w: 0, ic: 'qk_leaf', desc: SHL_DATA.ITEMS.qq2_leaf.desc },
  qq2_feather: { n: '灌灌羽', t: 'material', v: 15, w: 0, ic: 'qk_feather', desc: SHL_DATA.ITEMS.qq2_feather.desc },
  qq2_ru: { n: '赤鱬', t: 'food', v: 9, w: 1, sat: 10, ic: 'qk_ru', desc: SHL_DATA.ITEMS.qq2_ru.desc },
  qq2_mask: { n: '狐面', t: 'gear', v: 15, w: 1, ic: 'qk_mask', slot: 'head', armor: 0, ac: 'light', desc: SHL_DATA.BASES.qq2_mask.desc }
});
SICK_MED.qq2_ru = { nong: 1 };   // 食之不疥
FISH_WATER.qingqiu = 'river';
FISH_KINDS.qq2_ru = { w: 12, xp: 6, ok: () => mapId() === 'qingqiu' };
const QQ2_SPEC = ['qq2_jade_raw', 'qq2_jade', 'qq2_wine', 'qq2_fruit', 'qq2_leaf', 'qq2_feather', 'qq2_ru', 'qq2_mask'];

/* ---------- 狐市的貨：真貨與幻貨。幻貨是另一個代號（qq2_f_真貨），名字圖示一樣、不值錢；看得穿時名字後面多「（障眼法）」，天亮變紅葉 ---------- */
const QQ2_POOL = [['jade', 14], ['relic_hi', 18], ['beast_core', 15], ['ring_jade', 12], ['shadow', 30], ['bone_relic', 12]].filter(([id]) => ITEMS[id]);
const QQ2_REAL = [['qq2_mask', 12], ['saber', 26], ['m2_bow', 40]].filter(([id]) => ITEMS[id]);
for (const [id] of QQ2_POOL) {
  const B = ITEMS[id], f = 'qq2_f_' + id;
  ITEMS[f] = { t: B.t === 'potion' ? 'material' : B.t, v: 1, w: B.w || 0, ic: B.ic, qqFake: id };
  Object.defineProperty(ITEMS[f], 'n', { get: () => B.n + (qq2See() ? '（障眼法）' : ''), enumerable: true });
  Object.defineProperty(ITEMS[f], 'desc', { get: () => qq2See() ? '看久了，邊上有點發虛，像是隔著一層水。天一亮就不是這個樣子了。' : (B.desc || ''), enumerable: true });
  SHL_DATA.ITEMS[f] = { name: B.n, g: '幻', wt: B.w || 0, stack: 10, type: 'mat', desc: '' };
}
const QQ2_FOXES = [0, 1, 2].map(i => 'qq2_fox' + (i + 1));
QQ2_FOXES.forEach((sh, i) => {
  SHOPS[sh] = { n: ['狐市・青布攤', '狐市・燈下攤', '狐市・角落攤'][i], stock: QQ2_POOL.concat(QQ2_REAL).flatMap(([id, p]) => [[id, 0, p], ['qq2_f_' + id, 0, p]]).filter(r => ITEMS[r[0]]), daily: () => [] };
  SHOP_CASH[sh] = 0;
});
// 這一夜的貨：三樣雜貨（各半成是幻貨）加一樣真貨（狐面、兵器）
function qq2Stock(i) {
  const pool = QQ2_POOL.slice(), out = [];
  for (let n = 0; n < 3 && pool.length; n++) { const [id] = pool.splice(Math.floor(rnd() * pool.length), 1)[0]; out.push({ id: (typeof window.QQ2_FAKE === 'number' ? window.QQ2_FAKE : rnd()) < .5 ? 'qq2_f_' + id : id, n: 1 }); }
  if (QQ2_REAL[i]) out.push({ id: QQ2_REAL[i][0], n: 1 });
  return out;
}
PRICE_MULTS.push((e) => (e && e.qqFox && P.eq.head === 'qq2_mask' ? 0.85 : 1));   // 戴狐面逛狐市
// 天亮：身上的幻貨變成紅葉
function qq2Dawn() {
  const h = hour(); if (h < 5 || h >= 19) return;
  let n = 0; const names = [];
  for (let i = P.inv.length - 1; i >= 0; i--) { const it = P.inv[i], I = ITEMS[it.id]; if (!I || !I.qqFake) continue; n += it.n; names.push(ITEMS[I.qqFake].n); P.inv.splice(i, 1); }
  if (!n) return;
  addItem('qq2_leaf', n); log(`天亮了。你包裡的${[...new Set(names)].join('、')}，摸起來不對——打開一看，是一把紅葉。`, 'bad'); UI.refresh();
}
{ const TP0 = tickPlayer; tickPlayer = function (o) { TP0(o); if (P.inv.length && P.inv.some(it => ITEMS[it.id] && ITEMS[it.id].qqFake)) qq2Dawn(); }; }

/* ---------- 敵人 ---------- */
Object.assign(SHL_DATA.ENEMIES, {
  qq2_fox: { name: '九尾狐（幼）', g: '狐', lv: 30, hp: 40, dmg: [5, 9], spd: 13, armor: 1, beast: true, pat: ['atk', 'bleed', 'guard', 'atk'], skin: [0, 0], meat: [0, 0], extra: 'qq2_jade_raw' },
  qq2_ape: { name: '白猿', g: '猿', lv: 20, hp: 34, dmg: [4, 8], spd: 11, armor: 1, beast: true, pat: ['atk', 'atk', 'guard'], skin: [0, 0], meat: [0, 0], extra: 'qq2_fruit' },
  qq2_guan: { name: '灌灌', g: '灌', lv: 8, hp: 14, dmg: [2, 4], spd: 14, armor: 0, beast: true, pat: ['atk', 'atk', 'guard'], skin: [0, 0], meat: [0, 0], extra: 'qq2_feather' },
  qq2_ru: { name: '赤鱬', g: '鱬', lv: 15, hp: 26, dmg: [3, 6], spd: 8, armor: 2, beast: true, pat: ['atk', 'guard', 'atk'], skin: [0, 0], meat: [0, 0], extra: 'qq2_ru' }
});
THREAT.qq2_fox = ['（像嬰兒在哭）', '嚶……嚶……', '（九條尾巴在暗處一晃）'];
THREAT.qq2_ape = ['吱——！', '（白猿抓起一顆果子朝你扔過來）'];

/* ---------- 地點、天候、窩、採集 ---------- */
const QQ2_AREAS = [
  ['北口紅葉道', 56, 9, 9, 9],
  ['九尾石', 18, 31, 8, 6, { nocamp: '石前供著東西，在這裡躺下不大恭敬。' }],
  ['青丘鎮', 57, 31, 19, 12, { nocamp: '鎮上不興露宿。客店有通鋪。' }],
  ['堂庭村', 93, 49, 15, 10, { nocamp: '果農不讓生人睡在園子裡。' }],
  ['英水', 56, 64, 58, 4],
  ['狐火林', 56, 40, 70, 50, { wood: '多' }]
];
Object.assign(AREA_ID, { 北口紅葉道: 'qq_road', 九尾石: 'qq_stone', 青丘鎮: 'qq_town', 堂庭村: 'qq_tangting', 英水: 'qq_ying', 狐火林: 'qingqiu' });
Object.assign(SHL_DATA.WILDS, {
  qingqiu: { risk: '中', wood: '多', scene: '紅葉鋪地的林子，夜裡有藍火在樹間遊走。', points: [{ id: 'h1', kind: 'herb', item: 'qq2_leaf', max: 3, label: '紅葉' }, { id: 't1', kind: 'track', enemy: 'qq2_guan', max: 1, label: '灌灌' }],
    wxOverride: { from: ['rain', 'downpour', 'overcast', 'snow', 'blizzard'], to: 'fog', p: 0.45 } },   // 少雨、多薄霧、幾乎不下雪
  qq_road: { risk: '低', wood: '多', points: [] }, qq_stone: { risk: '中', wood: '中', points: [] }, qq_town: { risk: '低', wood: '少', points: [] },
  qq_tangting: { risk: '低', wood: '少', points: [] }, qq_ying: { risk: '低', wood: '少', points: [] }
});
const QQ2_LAIRS = [
  { x: 22, y: 52, m: 'qq2_fox', max: 1, label: '狐穴', rad: 4, tr: [24, 51], night: 1 },
  { x: 88, y: 16, m: 'qq2_fox', max: 1, label: '狐穴', rad: 4, tr: [90, 15], night: 1 },
  { x: 98, y: 32, m: 'qq2_ape', max: 2, label: '白猿窩', rad: 4, tr: [96, 34] },
  { x: 30, y: 15, m: 'qq2_guan', max: 2, label: '灌灌', rad: 5, tr: [32, 14] },
  { x: 70, y: 73, m: 'qq2_guan', max: 1, label: '灌灌', rad: 5, tr: [72, 72] },
  { x: 30, y: qq2Cy(30) - 2, m: 'qq2_ru', max: 1, label: '赤鱬', rad: 3 },
  { x: 84, y: qq2Cy(84) + 2, m: 'qq2_ru', max: 1, label: '赤鱬', rad: 3 }
];
Object.assign(GN, { [O.GN_QKLEAF]: { item: 'qq2_leaf', kind: 'herb', many: 1 }, [O.GN_QKJADE]: { item: 'qq2_jade_raw', kind: 'herb' }, [O.GN_QKFEATHER]: { item: 'qq2_feather', kind: 'herb' }, [O.GN_QKYAN]: { item: 'qq2_fruit', kind: 'herb', many: 1 } });
const QQ2_LAYOUT = { 北口紅葉道: [[O.GN_QKLEAF, 1]], 九尾石: [[O.GN_QKFEATHER, 1]], 青丘鎮: [], 堂庭村: [], 英水: [[O.GN_QKJADE, 3]], 狐火林: [[O.GN_QKLEAF, 2], [O.GN_QKYAN, 1]] };
// 夜裡才有的：狐市三個攤（攤主站攤子北邊）、狐火七處
const QQ2_STALLS = [[49, 31], [60, 31], [64, 34]];
const QQ2_WISPS = [[30, 22], [80, 24], [24, 44], [40, 55], [74, 54], [88, 72], [30, 72]];

/* ---------- 建築（青丘鎮六間、堂庭村兩間；白牆木格窗，牆在 art_qingqiu.js 換色） ---------- */
const QQ2_B = (id, n, x, y, w, h, door, wins, north) => ({ id, n, map: 'qingqiu', x, y, w, h, wall: O.WALL_H, floor: G.WOOD, doors: [[door, north ? y : y + h - 1, {}]], wins: wins.map(wx => [wx, north ? y : y + h - 1]) });
const QQ2_BLD = [
  QQ2_B('qq2_inn', '青丘客店', 40, 19, 11, 8, 45, [42, 48]),
  QQ2_B('qq2_wineb', '桂酒坊', 59, 19, 9, 8, 63, [61, 65]),
  QQ2_B('qq2_h1', '燈籠匠的家', 69, 20, 7, 7, 72, [74]),
  QQ2_B('qq2_jadeb', '玉作坊', 40, 36, 10, 7, 45, [42, 48], 1),
  QQ2_B('qq2_pawnb', '當鋪', 59, 36, 9, 7, 63, [61, 65], 1),
  QQ2_B('qq2_h2', '民居', 69, 36, 7, 7, 72, [70], 1),
  QQ2_B('qq2_hutA', '果農的屋', 83, 41, 6, 5, 85, [87]),
  QQ2_B('qq2_hutB', '漁人的屋', 92, 41, 6, 5, 94, [96])
];
for (const b of QQ2_BLD) { BIDX[b.id] = BLD.length; BLD.push(b); }
Object.assign(BUSE, { qq2_inn: ['棧', '借宿、吃食'], qq2_wineb: ['酒', '桂酒'], qq2_jadeb: ['玉', '水玉、磨玉'], qq2_pawnb: ['當', '什麼都收'] });
Object.assign(BUSE_COL, { 酒: '#f2c94d', 玉: '#9fe08a', 當: '#f2c94d' });
Object.assign(BSIGN, { qq2_inn: 'ale', qq2_wineb: 'ale', qq2_pawnb: 'star' });

/* ---------- 人 ---------- */
const QQ2_SHOPS = {
  qq2_inn: { n: '青丘客店', stock: [['bread', 6, 3], ['qq2_fruit', 6, 4], ['qq2_wine', 3, 12]] },
  qq2_wine: { n: '桂酒坊', stock: [['qq2_wine', 8, 10]] },
  qq2_jade: { n: '玉作坊', buys: ['x'], only: ['qq2_jade_raw', 'qq2_jade'], stock: [['qq2_jade', 2, 40], ['qq2_jade_raw', 2, 12]] },
  qq2_pawn: { n: '青丘當鋪', buys: 'all', buyMul: 0.7, stock: [['qq2_mask', 2, 15], ['qq2_leaf', 10, 1]] },
  qq2_farm: { n: '堂庭果攤', stock: [['qq2_fruit', 10, 3]] },
  qq2_fish: { n: '英水漁人', stock: [['qq2_ru', 2, 9], ['rod_bamboo', 1, 6]] }
};
for (const id in QQ2_SHOPS) { const s = QQ2_SHOPS[id]; s.stock = s.stock.filter(r => ITEMS[r[0]]); SHOPS[id] = s; SHOP_CASH[id] = id === 'qq2_pawn' ? 150 : 60; }
const QQ2_NPCS = (function () {
  const P_ = (id, n, role, job, temper, lvl, o) => Object.assign({ id, n, role, job, temper, lvl, per: 5, map: 'qingqiu' }, o);
  const robe = (cloth, hair, skin, o) => Object.assign({ head: 'short', hair, skin, body: 'robe', cloth, trim: '#e8e2d4', pants: '#4a4450' }, o);   // 白天素衣
  return [
    P_('qq2_inn', '蘇晚棠', '客店老闆娘', 'trader', 'mild', 3, { shop: 'qq2_inn', lodge: QQ2.lodge, look: robe('#d8d0c0', '#2a2228', 0, { head: 'bun', body: 'dress' }), pos: [47, 24], bed: [49, 20], sleep: [22, 6], sched: [[6, 47, 24, 1]],
      lines: ['通鋪六兩一晚，被子曬過的。', '夜裡空場上熱鬧，買東西看清楚了再給錢。', '客人夜裡出不出門，我是不問的呢。', '灶上溫著桂酒，要喝自己舀，記帳就好。', '二樓靠窗那間的包袱，擱了三年了……不說這個。', '月明的燈，我要點到天亮，錢我出。', '英水的赤鱬拿來，我用桂酒替你醉一盤。'], warm: ['你昨夜也出去了呢。我看見的，沒跟誰說。', '灶給你留著，要煮什麼，自己動手就是。', '蘭姥說我心太軟……可那包袱，總不能扔了。'] }),
    P_('qq2_scholar', '溫硯秋', '借住的書生', 'drifter', 'quiet', 2, { look: robe('#c8ccc4', '#1a1a22', 0, { head: 'long' }), pos: [44, 24], bed: [42, 20], sleep: [23, 7], sched: [[7, 44, 24, 1], [10, 52, 33, 2], [14, 21, 33, 2], [18, 44, 24, 1]],
      lines: ['書上說九尾。我來了三個月，一根尾巴也沒見著。', '九尾石前的供品，第二天一早總是不見了。', '南山經第一卷，青丘排第三座山。我抄了七遍。', '書上說赤鱬人面、音如鴛鴦。江浦不肯帶我去看。', '書上說灌灌其音若呵。我聽到的像人在咳嗽。', '桂掌櫃說我三杯就倒。我記下了，是兩杯半。', '書上沒寫的，我不記。不記，就不算有。'], warm: ['昨夜我好像……不，書上沒有。我再想想。', '你說的我也記進去了，寫在書頁邊上。', '越住越覺得，書是在林子外頭寫的。'] }),
    P_('qq2_winer', '桂守成', '桂酒坊掌櫃', 'trader', 'frank', 3, { shop: 'qq2_wine', look: robe('#d8d4c8', '#3a2a22', 1, { head: 'beard' }), pos: [63, 23], bed: [66, 20], sleep: [19, 7], sched: [[7, 63, 23, 1]],
      lines: ['桂酒十兩一罈，甜，後勁慢。', '我天一黑就睡，夜裡的事別問我。', '先喝一杯再說。喝不了一杯的，不配買罈的。', '地窖裡那罈十年的，不賣生客。', '那書生兩杯半就倒，還硬說是三杯。', '桂花九月打，泡到開春才開罈。'], warm: ['你喝得過三杯，地窖那罈給你開一罈。', '昨夜？我睡了。……你別這樣看我。', '好酒要配赤鱬，晚棠那裡醉得最好。'] }),
    P_('qq2_lamp', '程月明', '糊燈籠的', 'trader', 'mild', 2, { lantern: 1, look: robe('#c8b898', '#4a3a2a', 2, { head: 'hat', hat: '#b89a5c', hand: 'lantern' }), pos: [71, 23], bed: [74, 21], sleep: [1, 9],
      sched: [[9, 71, 23, 1], [16, 56, 28, 3], [18, 56, 14, 3], [20, 57, 30, 3], [23, 71, 23, 1]],
      lines: ['鎮上每一盞燈都是我糊的。入夜前得一盞一盞點上。', '空場上那幾盞青白的燈，不是我糊的。', '還差四盞沒點，天就要黑了。', '紙要桑皮的，竹篾要青丘的，別處的不經燒。', '晚棠要燈點到天亮，全鎮就她一家。', '我怕黑。糊燈的怕黑，說出去沒人信。'], warm: ['你幫我扶著梯子，我點得快些。', '空場那盞……今晚又滅了。你也看見了吧。', '給你一盞小燈，夜裡走林子，別讓它滅。'] }),
    P_('qq2_kid', '小葉', '青丘鎮', 'herb', 'muddle', 1, { lively: 1, look: { head: 'short', hair: '#2a2220', skin: 1, body: 'kid', cloth: '#d8a878', kid: 1 }, pos: [72, 23], bed: [70, 21], sleep: [20, 7],
      sched: [[7, 72, 23, 1], [9, 52, 33, 3], [12, 72, 30, 3], [18, 72, 23, 1]],
      lines: ['娘說晚上不准去空場。', '我看過狐火！藍藍的，追不上。', '月明舅舅糊的燈，我數過，一百零三盞。', '九尾石前的果子，是誰吃掉的？'] }),
    P_('qq2_jader', '連水生', '磨玉師傅', 'smith', 'quiet', 4, { shop: 'qq2_jade', look: robe('#b8c0c8', '#2a2a2a', 0, { head: 'bald' }), pos: [45, 39], bed: [48, 41], sleep: [19, 7], sched: [[7, 45, 39, 1]],
      lines: ['英水河灘的青石，敲開一角是綠的，那就是水玉。', `生的拿來，${QQ2.polish} 兩我替你磨。`, '我跟你講，杜蘅收玉只給三成，自己賣十成。', '磨玉要水要慢，還要閉嘴。閉嘴我做不到。', '這塊透，那塊悶，你看不出來，我看得出來。', '玉別放當鋪，放久了沾一身銅臭。'], warm: ['我跟你講，那個杜蘅，昨天又壓了人家一半。', '你的玉我磨慢一點、磨透一點，不加錢。', '夜裡？夜裡我在家磨玉，一個人，真的。'] }),
    P_('qq2_pawner', '杜蘅', '當鋪朝奉', 'trader', 'stingy', 3, { shop: 'qq2_pawn', look: robe('#9a9aa8', '#1a1a1a', 1, { head: 'hat', hat: '#3a3a44' }), pos: [63, 39], bed: [66, 41], sleep: [21, 7], sched: [[7, 63, 39, 1]],
      lines: ['什麼都收，價錢我說了算。', '常有人一早拿一把紅葉來當，說昨晚明明是玉珮。', '七折。不還價。嫌少，去找連水生哭。', '這把梳子，三年前一位客人當的，沒回來贖。', '每一樣東西，我都記得是誰拿來的。', '連水生磨的玉薄，一摔就是兩塊。'], warm: ['你當過的那件，我還沒賣，給你留著。', '架上那個鈴鐺，原主是甘淵來的，人走了。', '跟你說實話，七折是對外人的。'] }),
    P_('qq2_oldw', '蘭姥', '守石的老嫗', 'herb', 'mild', 2, { look: robe('#a8a296', '#c8c4b8', 1, { head: 'bun', body: 'dress' }), pos: [72, 39], bed: [74, 41], sleep: [20, 5],
      sched: [[5, 72, 39, 1], [7, 20, 33, 1], [11, 72, 39, 1], [14, 20, 33, 1], [17, 72, 39, 1]],
      lines: ['九尾石前擺一顆果子、一盞酒，夜裡林子就不會騙你。', '狐火領你走，是看你順不順眼。', '石頭前那位不喜歡人回頭。走了就走。', '供品第二天不見，是收下了。別多問。', '晚棠那丫頭心軟，什麼都替人收著。', '規矩老了，可老的規矩護人。'], warm: ['你供過的那顆果子，那位收了。我看得出來。', '我年輕時也跟過一回隊。……不說了。', '走夜路，口袋裡揣一片紅葉，別丟。'] }),
    P_('qq2_farmer', '李棗生', '堂庭村的果農', 'herb', 'frank', 4, { shop: 'qq2_farm', look: { head: 'hat', hair: '#3a3028', skin: 2, body: 'tunic', cloth: '#8a8a6a', hat: '#b89a5c', pants: '#4a4034' }, pos: [90, 47], bed: [87, 42], sleep: [23, 6],
      sched: [[6, 90, 47, 3], [12, 86, 44, 1], [13, 95, 53, 3], [19, 90, 47, 1]],
      lines: ['白猿天天夜裡來偷果子，籬笆補了又扒。', '誰肯替我守一夜園子，我給錢。', '那些猴崽子，一夜摘我半棵樹。', '杏娘老說分牠們幾顆。分了牠們更來！', '棪木果三兩，吃了不餓，走山路的都揣幾顆。'], warm: ['你守過夜，我信你。園子的事你說了算一半。', '杏娘……她是不是又往籬笆外扔果子了？'] }),
    P_('qq2_fwife', '杏娘', '果農的媳婦', 'herb', 'quiet', 2, { look: { head: 'bun', hair: '#2a2420', skin: 1, body: 'dress', cloth: '#9a7a6a' }, pos: [85, 43], bed: [84, 42], sleep: [21, 5], sched: [[5, 85, 43, 1], [8, 88, 52, 3], [17, 85, 43, 1]],
      lines: ['堂庭山的白猿聰明，你趕牠，牠記仇。', '分牠們幾顆，牠們就不鬧了。', '棗生脾氣大，心不壞。別跟他說我說的。', '白猿裡有一隻老的，一隻眼睛是白的。'], warm: ['那隻老的，昨晚在籬笆外頭坐了好久。', '給你留了兩顆最紅的，別讓棗生看見。'] }),
    P_('qq2_fisher', '江浦', '英水的漁人', 'trader', 'quiet', 3, { shop: 'qq2_fish', look: { head: 'hat', hair: '#4a4038', skin: 2, body: 'apron', cloth: '#6a7a7a', hat: '#a8955c' }, pos: [53, 60], bed: [96, 42], sleep: [21, 5],
      sched: [[5, 94, 43, 1], [7, 53, 60, 2], [17, 94, 43, 1]],
      lines: ['赤鱬長著人臉，叫起來像鴛鴦。吃了長瘡的地方會收口。', '河灘上的青石別亂扔，敲開看看。', '看水。水渾了，鯥就上來了。', '鯥只有夏天有。冬天牠死在泥裡，夏天又活。', '赤鱬叫的那一夜，我不下網。', '書生天天問赤鱬長什麼樣。自己看嘛。', '灌灌叼網，一張網補三天。'], warm: ['清早水涼，鯥咬得勤。帶肉屑。', '赤鱬晚上靠岸，叫你也別應。', '這根竿子你拿去用，我削過的。'] })
  ];
})();
// 狐市的攤主（夜裡才在）：戴狐面、披斗篷、提一盞青白的燈；twin＝白天是誰
const QQ2_FOXDEF = QQ2_FOXES.map((sh, i) => ({ id: sh, n: ['青布攤的狐面人', '燈下攤的狐面人', '角落攤的狐面人'][i], role: '青丘狐市', job: 'trader', temper: 'mild', lvl: 6, per: 6, map: 'qingqiu', shop: sh, brave: 1,
  twin: ['qq2_winer', 'qq2_jader', ''][i], look: { head: 'hood', hair: '#2a2228', skin: i % 3, body: 'robe', cloth: ['#2e3a4a', '#3a2e3a', '#2e3a2e'][i], trim: '#c8c0a8', qqfox: 1, hand: 'lantern' },
  pos: [QQ2_STALLS[i][0], QQ2_STALLS[i][1] - 1], sched: [[0, QQ2_STALLS[i][0], QQ2_STALLS[i][1] - 1, 0]],
  lines: [['天亮前收攤。要就快。', '這價錢，別處沒有，你再走一圈也一樣。', '嫌貴？那你白天去桂家買呀。'],
    ['你從哪裡來？走了幾天？', '你看見燈了嗎？那盞燈，是誰的？', '你問價錢？那你先說，你要它做什麼。'],
    ['嘻。', '嘻嘻，看什麼呢。', '嘻……天快亮了喲。']][i] }));
for (const d of QQ2_NPCS.concat(QQ2_FOXDEF)) { DEF[d.id] = d; AFF_GIFT[d.id] = GIFT_JOB[d.job] || GIFT_JOB.drifter; }
// 客店借宿
{ const L0 = fzLodge; fzLodge = function (e) {
  if (e.def !== 'qq2_inn') return L0(e);
  const c = lodgeCost(DEF[e.def].lodge); if (P.gold < c) { log('銀兩不足。', 'bad'); return false; }
  P.gold -= c; log(`你付了 ${c} 兩。通鋪的窗紙透著外頭燈籠的光，你躺下了。`, 'sys'); sleepUntilMorning({ bunk: 1 }); return true;
}; }

/* ---------- 夜裡的狐市與狐火：擺攤、收攤，攤主出來、回去 ---------- */
function qq2Sync() {
  if (CUR_MAP !== 'qingqiu' || !S) return;
  const st = qq2S(), night = qq2Night(), nid = qq2NightId(); let ch = false;
  QQ2_STALLS.forEach(([x, y], i) => {
    const want = night && st.gone[i] !== nid ? O.QK_STALL : 0, k = K(x, y);
    if (OB[k] !== want) { OB[k] = want; if (want) OVAR[k] = i; else delete OVAR[k]; ch = true; }
    const sh = QQ2_FOXES[i], e = S.ents.find(q => q.def === sh);
    if (want) {
      if (st.nst[i] !== nid) { st.nst[i] = nid; S.shops[sh] = qq2Stock(i); S.cash = S.cash || {}; S.cash[sh] = 0; }
      if (!e) { const n = mkNpc(DEF[sh]); n.qqFox = 1; S.ents.push(n); placeNear(n, n.x, n.y); }
      else if (e.dead) { /* 打死了就不再出來 */ }
    } else if (e && !e.dead) S.ents.splice(S.ents.indexOf(e), 1);
  });
  QQ2_WISPS.forEach(([x, y]) => {
    const k = K(x, y), want = night && hour() !== 19 && st.wisp[k] !== nid ? O.QK_WISP : 0;
    if (OB[k] !== want && (!OB[k] || OB[k] === O.QK_WISP)) { OB[k] = want; ch = true; }
  });
  if (ch) qq2Lights();
}
function qq2Lights() { LIGHTS.length = 0; for (let k = 0; k < MW * MH; k++) { const o = OB[k]; if (o && ODEF[o].l) LIGHTS.push({ x: k % MW, y: (k / MW) | 0, r: ODEF[o].l, o }); }
  for (const b of BLD) if (bldOn(b, 'qingqiu')) for (let x = b.x; x < b.x + b.w; x++) if (qkEave(x, b.y + b.h - 1)) LIGHTS.push({ x, y: b.y + b.h - 1, r: 1.6, o: 0 }); }

/* ---------- 狐火：跟不跟是你的事 ---------- */
function qq2WispGo(x, y) {
  const st = qq2S(), k = K(x, y), nid = qq2NightId(); st.wisp[k] = nid; OB[k] = 0; qq2Lights();
  const truth = qq2See() || st.bless === nid, r = qq2Roll();
  const out = truth ? (r < .5 ? 'jade' : 'path') : r < .35 ? 'jade' : r < .5 ? 'path' : r < .8 ? 'circle' : 'ape';
  st.last = out;
  if (out === 'circle') { passTime(60, { safe: 1 }); log('你跟著那團藍火在樹間走了一個時辰，火一晃滅了——你又站在原來的地方。', 'bad'); }
  else if (out === 'jade') { passTime(40, { safe: 1 }); const n = 1 + (r < .15 ? 1 : 0); addItem('qq2_jade_raw', n); log(`藍火停在一棵樹根下，一閃就沒了。你扒開落葉，土裡埋著${n > 1 ? '兩塊' : '一塊'}水玉。`, 'good'); UI.float(P.x, P.y, '水玉（生）', '#8ad8c8'); }
  else if (out === 'path') {
    passTime(40, { safe: 1 }); P.x = 17; P.y = 34; P._path = null;
    if (!st.path) { st.path = 1; addItem('qq2_mask', 1); log('藍火領你繞到九尾石後頭一條沒人走的小徑，小徑盡頭的樹杈上掛著一張狐面。', 'good'); }
    else { const g = ri(5, 12); P.gold += g; log(`藍火領你到九尾石後頭的小徑。石縫裡塞著一串銅錢，折了 ${g} 兩。`, 'good'); }
  } else {
    passTime(30, { safe: 1 }); const l = QQ2_LAIRS.find(q => q.m === 'qq2_ape');
    P.x = l.x - 3; P.y = l.y + 3; P._path = null; unstick();
    for (let i = 0; i < 2; i++) { const e = spawnFoe('qq2_ape', l.x + i, l.y); placeNear(e, e.x, e.y); e.hx = l.x; e.hy = l.y; alertFoe(e, false); }
    log('藍火一路往東北飄，你追到一片亂石——是白猿窩！兩隻白猿跳了起來。', 'bad'); UI.stopAuto();
  }
  UI.refresh(); save();
}

/* ---------- 每刻：狐市的時辰、九尾狐迷人 ---------- */
function qingqiuTick(o) {
  qq2S();
  for (const id in QQ2_SHOPS) if (!S.shops[id]) { S.shops[id] = SHOPS[id].stock.map(([i, n]) => ({ id: i, n })); shopCash(id); }
  qq2Sync();
  if (P._away || (o && o.sleep) || qq2See()) return;
  const st = S.qq2;
  for (const e of S.ents) {
    if (e.dead || e.mon !== 'qq2_fox' || mdist(e, P) > 1 || (st.charm || 0) > S.t) continue;
    st.charm = S.t + 30; if (qq2Roll() >= .3) continue;
    const eq = new Set(Object.values(P.eq || {})), pool = P.inv.filter(it => !eq.has(it.id) && ITEMS[it.id] && ITEMS[it.id].t !== 'quest');
    if (!pool.length) continue;
    const it = pick(pool); S.gitems.push({ x: e.x, y: e.y, id: it.id, n: 1, z: -1, st: it.st || 0 }); removeItem(P.inv.indexOf(it), 1);
    log(`九尾狐抬頭看了你一眼，你一陣恍神——手裡的${ITEMS[it.id].n}不知什麼時候掉在牠腳邊。`, 'bad'); UI.refresh(); break;
  }
}

/* ---------- 頭上按鈕：守果園（果農）、磨水玉（玉匠）、點破（狐市攤主）、說破昨夜（白天的掌櫃、玉匠） ---------- */
Object.assign(HB, { qq2_watch: ['ui_explore', '守夜'], qq2_polish: ['ui_coin', '磨玉'], qq2_expose: ['ui_rumor', '點破'], qq2_accuse: ['ui_rumor', '說破'] });
const qq2WatchWhy = () => { const h = hour(); return h < 18 || h >= 23 ? '天黑了再來（18–23 點）' : qq2S().watch === day() ? '今晚已經守過了' : ''; };
const qq2FakeRows = (sh) => (S.shops[sh] || []).filter(r => ITEMS[r.id] && ITEMS[r.id].qqFake);
{ const to0 = talkOpts; talkOpts = function (e, sub, atk) {
  const o = to0(e, sub, atk); if (sub || e.k !== 'npc' || e.st === 's') return o;
  const d = DEF[e.def], i0 = o.findIndex(x => x.act === 'gift' || x.act === 'crime'), at = i0 < 0 ? o.length : i0;
  if (e.def === 'qq2_farmer') { const w = qq2WatchWhy(); o.splice(at, 0, { act: 'qq2_watch', label: '幫忙守一夜', extra: w || '守到天亮・有工錢', dis: !!w }); }
  if (e.def === 'qq2_jader') { const n = countItem('qq2_jade_raw'); o.splice(at, 0, { act: 'qq2_polish', label: '請他磨水玉', extra: n ? `${QQ2.polish} 兩・半個時辰` : '身上沒有生的水玉', dis: !n }); }
  if (e.qqFox && qq2See() && qq2FakeRows(d.shop).length) o.splice(at, 0, { act: 'qq2_expose', label: '點破障眼法', extra: '看得出哪幾樣是假的' });
  if (QQ2_FOXDEF.some(f => f.twin === e.def && qq2S().met[f.id])) o.splice(at, 0, { act: 'qq2_accuse', label: '說破昨夜', extra: '夜裡在空場擺攤的是你吧' });
  return o;
}; }
{ const ip0 = interactPanel; interactPanel = function (e, line) {
  const d = e && DEF[e.def];
  if (e && e.qqFox) { qq2S().met[e.def] = 1; if (!line && qq2See() && d.twin) line = `（狐面底下的身形、說話的腔調……是白天${DEF[d.twin].n}。）「${pick(d.lines)}」`; }
  ip0(e, line); if (!HEAD || HEAD.e !== e || !HEAD.on) return;
  HEAD.on.qq2_watch = function () { qq2Watch(e); };
  HEAD.on.qq2_polish = function () { qq2Polish(e); this.line = lastLog(); };
  HEAD.on.qq2_expose = function () { this.line = qq2Expose(e); };
  HEAD.on.qq2_accuse = function () { this.line = pick(['「夜裡？我天一黑就睡了。你喝多了吧。」', '「狐市？那是孩子嚇唬人的話。」', '（他笑了笑，低頭擦櫃台，不接話。）']); };
}; }
function qq2Polish(e) {
  if (!countItem('qq2_jade_raw')) return log('身上沒有生的水玉。', 'bad');
  if (P.gold < QQ2.polish) return log('銀兩不足。', 'bad');
  if (!passTime(30, {})) return log('你被打斷了。', 'bad');
  P.gold -= QQ2.polish; takeItems('qq2_jade_raw', 1); addItem('qq2_jade', 1); gainProf('jian', 1);
  log(`玉匠踩著砣，水一遍一遍澆上去。半個時辰後，石皮磨掉了，透出一塊青綠的水玉。（${QQ2.polish} 兩）`, 'good'); UI.refresh();
}
// 點破：一半惱了收攤；一半服氣，幻貨換成真貨，還白送你一樣
function qq2Expose(e) {
  const i = QQ2_FOXES.indexOf(e.def), sh = e.def, st = qq2S(), rows = qq2FakeRows(sh); if (!rows.length) return '「都是真的。」';
  gainProf('jian', 3);
  if (qq2Roll() < .5) {
    st.gone[i] = qq2NightId(); S.shops[sh] = []; say(e, '哼，掃興。');
    log('攤主把狐面往下一拉，燈一吹，桌布一捲——攤子連人都不見了。', 'bad');
    S.ents.splice(S.ents.indexOf(e), 1); qq2Sync(); headClose(); return '（攤子沒了。）';
  }
  for (const r of rows) r.id = ITEMS[r.id].qqFake;
  const gift = rows[0].id; S.shops[sh].splice(S.shops[sh].indexOf(rows[0]), 1); addItem(gift, 1);
  log(`攤主盯著你看了半天，笑出聲來：「好眼力。」他把桌上幾樣東西換了，又把${ITEMS[gift].n}塞到你手裡。`, 'good'); UI.refresh();
  return '「好眼力。這個送你，別聲張。」';
}
// 守果園：天黑後守到天亮，半夜白猿翻籬笆
function qq2Watch(e) {
  const why = qq2WatchWhy(); if (why) { log(why + '。', 'bad'); return; }
  headClose(); qq2S().watch = day();
  P.x = 92; P.y = 51; P._path = null; passTime(Math.max(2, ((25 - hour()) % 24) * 60), { safe: 1 });
  if (S.over || S.arrest) return;
  const pay = (g, extra) => { P.gold += g; if (extra) addItem(extra[0], extra[1]); };
  UI.choice('果園裡有動靜', '半夜，兩隻白猿翻過竹籬，直奔樹上的棪木果。牠們看見你，停住了，嘴裡吱吱叫。', [
    ['趕牠們走', () => {
      for (let i = 0; i < 2; i++) { const s = spawnFoe('qq2_ape', 95 + i, 52); placeNear(s, s.x, s.y); s.hx = 98; s.hy = 32; alertFoe(s, false); }
      pay(10, ['qq2_fruit', 2]); qq2S().last = 'drive'; log('你抄起竹竿衝過去，白猿齜牙撲了上來！（果農答應天亮給你 10 兩、兩顆果子，先付了）', 'bad'); UI.refresh();
    }],
    ['由牠們去', () => { passTime(240, { safe: 1 }); pay(3); qq2S().last = 'let'; log('白猿摘了一兜果子，翻籬笆走了。天亮果農嘆口氣，還是給了你 3 兩。', 'sys'); UI.refresh(); }],
    ['分牠們一點', () => {
      if (countItem('qq2_fruit')) takeItems('qq2_fruit', 1);
      passTime(240, { safe: 1 }); pay(5, ['qq2_jade_raw', 1]); qq2S().last = 'share';
      log('你扔了幾顆果子到籬笆外，白猿撿了就走，沒再進來。天亮時，籬笆樁上擺著一塊濕漉漉的青石——是水玉。果農給了你 5 兩。', 'good'); UI.refresh();
    }]
  ]);
}

/* ---------- 物件 ---------- */
const qq2Hint = (act, st, t, off) => ({ how: '撞上去', act, t: t || '', st: st || '', off: !!off });
Object.assign(ODEF[O.QK_WISP], {
  use(x, y) { UI.choice('狐火', '一團藍火停在樹間，離你幾步遠。你一動，它也往前飄了一點，像在等你。' + (qq2See() || qq2S().bless === qq2NightId() ? '\n\n（你心裡很清楚：它不會騙你。）' : ''), [['跟上去', () => qq2WispGo(x, y)], ['不跟']]); },
  hint() { return qq2Hint('跟著狐火', qq2See() ? '帶著灌灌羽' : '有好有壞', '約一個時辰'); }
});
Object.assign(ODEF[O.QK_STONE9], {
  use() {
    const st = qq2S(), nid = qq2NightId(), id = ['qq2_fruit', 'qq2_wine'].find(i => countItem(i));
    if (st.bless === nid) return UI.info('九尾石', '石前的供品還在。今晚林子不會騙你。');
    if (!id) return UI.info('九尾石', '一塊灰白的大石，九道裂縫從頂上往下散開，像九條尾巴。石前擺著供品，香還沒燒完。\n\n（擺一顆棪木果或一盞桂酒上供，今晚的狐火不會把你帶偏。）');
    takeItems(id, 1); st.bless = nid; log(`你在九尾石前擺了一份${ITEMS[id].n}，拜了三拜。林子裡起了一陣風，紅葉沙沙地響。`, 'good'); UI.refresh();
  },
  hint() { return qq2Hint('上供', '今晚狐火不騙你'); }
});
Object.assign(ODEF[O.QK_OFFER], { use() { UI.info('供品', '一只粗碗盛著棪木果，一盞小酒，一炷香。是守石的老嫗擺的。'); }, hint() { return qq2Hint('看'); } });
Object.assign(ODEF[O.QK_STALL], { use(x, y) { const e = S.ents.find(q => q.qqFox && !q.dead && mdist(q, { x, y }) <= 2); if (e) UI.interact(e); else UI.info('狐市的攤子', '攤主不在。'); }, hint() { return qq2Hint('找攤主'); } });
Object.assign(ODEF[O.QK_SEALED], {
  use(x) { UI.info('封路的木牌', x > 100 ? '木牌上寫：\n「往東是甘淵。前頭山崩，路斷了。」' : '木牌上寫：\n「往南是火山，路被灰埋了。」\n灰白的火山灰堆得比人還高，踩上去陷到膝蓋。'); },
  hint() { return qq2Hint('看木牌', '路不通', '', true); }
});
Object.assign(ODEF[O.QK_REFUGEE], {
  use(x, y) { UI.info('流民', ['「從南邊逃上來的。火山一響，整個村子都埋了。」', '「排了三天了，關上說要等文書。」', '（婦人摟緊懷裡的孩子，沒抬頭。）', '「往南？往南只剩灰了。你要去青丘，倒還走得通。」'][(h2(x, y, 2290) * 4) | 0]); },
  hint() { return qq2Hint('問話'); }
});
Object.assign(ODEF[O.QK_PASSGATE], { use() { UI.info('南口關', '兩根門柱撐一道橫樑，匾上兩個字：「南口」。白虎旗插在北邊，朱雀旗插在南邊。\n往南約十二個小時是青丘，路上沒有人家，帶夠乾糧。'); }, hint() { return qq2Hint('看'); } });

/* ---------- 生成 ---------- */
function buildQingqiu() {
  GR = new Uint16Array(MW * MH).fill(G.QK_LEAF); OB = new Uint16Array(MW * MH); ROAD = new Uint8Array(MW * MH); ZN = new Int16Array(MW * MH).fill(-1); BIN = new Int16Array(MW * MH).fill(-1);
  const put = (x, y, o, v) => { if (!inb(x, y)) return; OB[K(x, y)] = o; if (v !== undefined) OVAR[K(x, y)] = v; };
  const gset = (x, y, g) => { if (inb(x, y)) GR[K(x, y)] = g; };
  const rect = (x0, y0, x1, y1, fn) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inb(x, y)) fn(x, y); };
  const road = (g) => (x, y) => { gset(x, y, g); ROAD[K(x, y)] = 1; };
  const sign = (x, y, t) => { put(x, y, O.SIGN); SIGNS[K(x, y)] = t; };
  // 英水：中線兩邊各一格水、再外一格河灘
  for (let x = 0; x < MW; x++) { const c = qq2Cy(x); for (let y = c - 1; y <= c + 1; y++) gset(x, y, G.WATER); gset(x, c - 2, G.SAND); gset(x, c + 2, G.SAND); }
  // 路：北口紅葉道（苔徑）、鎮上空場（青石板）、往南過橋、往九尾石、往堂庭村；南端一段火山灰
  rect(55, 0, 56, 26, road(G.QK_MOSS)); rect(40, 27, 75, 35, road(G.QK_SLATE)); rect(55, 36, 56, 77, road(G.QK_MOSS));
  rect(20, 32, 39, 33, road(G.QK_MOSS)); rect(57, 46, 80, 47, road(G.QK_MOSS)); rect(81, 46, 105, 47, road(G.QK_MOSS)); rect(104, 48, 105, 50, road(G.QK_MOSS)); rect(106, 49, 110, 50, road(G.QK_MOSS));
  rect(50, 72, 61, 79, (x, y) => { if (((x - 55.5) / 6) ** 2 + ((y - 78) / 6) ** 2 + (vnoise(x / 2, y / 2, 2291) - .5) * .5 < 1) gset(x, y, G.SAND); });
  for (let x = 55; x <= 56; x++) for (let y = qq2Cy(x) - 1; y <= qq2Cy(x) + 1; y++) gset(x, y, G.BRIDGE);   // 苔徑先蓋掉了河，這三格補回橋
  // 堂庭村：籬笆裡是苔地
  rect(81, 40, 105, 57, (x, y) => { if (!ROAD[K(x, y)]) gset(x, y, G.QK_MOSS); });
  // 建築
  for (const b of QQ2_BLD) {
    const bi = BIDX[b.id], x1 = b.x + b.w - 1, y1 = b.y + b.h - 1;
    rect(b.x, b.y, x1, y1, (x, y) => { ZN[K(x, y)] = bi; BIN[K(x, y)] = bi; gset(x, y, b.floor); put(x, y, x === b.x || x === x1 || y === b.y || y === y1 ? b.wall : 0); });
    for (const [x, y, d] of b.doors) { put(x, y, O.DOOR); DOORS[K(x, y)] = Object.assign({ b: bi }, d); }
    for (const [x, y] of b.wins) put(x, y, O.WIN_H);
  }
  // 屋裡
  put(49, 20, O.BED); for (const x of [41, 42, 43]) put(x, 20, O.MAT); put(46, 21, O.TABLE); put(47, 21, O.CHAIR); put(49, 23, O.BARREL); put(41, 25, O.STOVE);
  for (const x of [60, 61, 62, 64]) put(x, 20, O.QK_WINEJAR); put(66, 20, O.BED); put(60, 24, O.BARREL); put(66, 24, O.QK_WINEJAR);
  put(74, 21, O.BED); put(70, 21, O.MAT); put(70, 25, O.TABLE); put(74, 25, O.SHELF);
  put(42, 38, O.QK_JADEWHEEL); put(48, 41, O.BED); put(41, 41, O.TABLE); put(43, 41, O.SHELF);
  put(66, 41, O.BED); put(60, 41, O.SHELF); put(61, 41, O.SHELF); put(60, 38, O.CRATE);
  put(74, 41, O.BED); put(70, 41, O.TABLE); put(74, 38, O.POT);
  put(87, 42, O.BED); put(84, 42, O.BED); put(86, 44, O.STOVE); put(96, 42, O.BED); put(93, 44, O.BARREL); put(93, 42, O.TABLE);
  // 空場：燈籠柱、井、長凳；北口紅葉道兩旁每隔五格一盞燈
  for (const [x, y] of [[41, 27], [74, 27], [41, 35], [74, 35], [54, 27], [57, 35]]) put(x, y, O.QK_LANTERN);
  for (let y = 3; y <= 23; y += 5) { put(54, y, O.QK_LANTERN); put(57, y + 2, O.QK_LANTERN); }
  put(68, 33, O.WELL); put(45, 34, O.BENCH); put(46, 34, O.BENCH); put(70, 29, O.BENCH);
  sign(53, 25, '「青丘」\n客店、桂酒坊在北，玉作坊、當鋪在南。\n西：九尾石　東南：堂庭村　南：英水\n入夜空場上有人擺攤——買東西，看清楚。');
  sign(57, 1, '「往鎮西城南口關」\n往北約十二個小時。路上沒有人家，帶夠乾糧。');
  // 九尾石、供品
  put(17, 30, O.QK_STONE9); put(18, 30, O.WIDE); put(19, 31, O.QK_OFFER); rect(14, 29, 22, 35, (x, y) => { if (!ROAD[K(x, y)] && GR[K(x, y)] === G.QK_LEAF && h2(x, y, 2292) < .5) gset(x, y, G.QK_MOSS); });
  // 堂庭村：竹籬笆（西、東各留缺口給路）、棪木果樹
  rect(80, 39, 106, 58, (x, y) => { if ((x === 80 || x === 106 || y === 39 || y === 58) && !ROAD[K(x, y)]) put(x, y, O.QK_FENCE, (x + y) % 2 + (y > 39 && y < 58 ? 2 : 0)); });
  for (let y = 50; y <= 56; y += 3) for (let x = 84; x <= 102; x += 3) put(x, y, O.QK_YAN, (x + y) % 2);
  sign(79, 45, '「堂庭村」\n棪木果三兩。\n夜裡莫翻籬笆——白猿也翻。');
  // 封路：南端火山灰、東邊甘淵
  put(55, 78, O.QK_SEALED); put(56, 78, O.QK_SEALED); rect(55, 79, 56, 79, (x, y) => put(x, y, O.ROCK)); put(110, 49, O.QK_SEALED); put(110, 50, O.QK_SEALED); put(111, 49, O.ROCK); put(111, 50, O.ROCK);
  // 林子：紅葉樹、紅葉矮叢、石頭；鎮上、村裡、路邊不長；圖邊一圈
  const nearRoad = (x, y) => DIRS.concat([[0, 0]]).some(([dx, dy]) => inb(x + dx, y + dy) && ROAD[K(x + dx, y + dy)]);
  const town = (x, y) => (x >= 38 && x <= 77 && y >= 17 && y <= 44) || (x >= 79 && x <= 107 && y >= 38 && y <= 59);
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const k = K(x, y), g = GR[k], r = h2(x, y, 2293); if (OB[k] || ROAD[k] || ZN[k] >= 0 || g === G.WATER || g === G.BRIDGE) continue;
    if (x < 2 || y < 2 || x > MW - 3 || y > MH - 3) { if (!(Math.abs(x - 55.5) <= 1 && y < 2)) put(x, y, r < .75 ? O.QK_MAPLE : O.QK_MAPLES); continue; }
    if (town(x, y) || g === G.SAND || nearRoad(x, y)) continue;
    if (r < .17) put(x, y, O.QK_MAPLE); else if (r < .22) put(x, y, O.QK_MAPLES); else if (r < .235) put(x, y, O.ROCK);
  }
  // 窩、人站的格子、狐火與攤子的格子清空
  const natural = (o) => o === O.QK_MAPLE || o === O.QK_MAPLES || o === O.ROCK;
  const clear = (x, y, r) => rect(x - r, y - r, x + r, y + r, (a, b) => { if (a > 1 && b > 1 && a < MW - 2 && b < MH - 2 && natural(OB[K(a, b)])) OB[K(a, b)] = 0; });
  for (const l of QQ2_LAIRS) { clear(l.x, l.y, 2); if (l.tr && GR[K(l.tr[0], l.tr[1])] !== G.WATER) put(l.tr[0], l.tr[1], O.TRACK); }
  for (const d of QQ2_NPCS.concat(QQ2_FOXDEF)) for (const s of d.sched.concat([[0, ...d.pos]])) { const k = K(s[1], s[2]); if (natural(OB[k])) OB[k] = 0; }
  for (const [x, y] of QQ2_WISPS) clear(x, y, 1);
  exitPlace('qingqiu');
  placeNodes(QQ2_ENTRY);
  qq2Lights();
}

const QQ2_EXIT = { to: 'zhenxi', x: 56, y: 0, hours: QQ2.hours };
MAPS.qingqiu = {
  out: 1, name: '青丘', region: 'nanshan', cold: -2, spec: QQ2_SPEC,
  desc: '往南約十二個小時（六個時辰），路上沒有人家，帶夠乾糧和水。走到頭是一片四季不落的紅葉林，林子裡有座掛滿燈籠的小鎮——青丘。', wx: 'qingqiu', fog: 0.8, entry: QQ2_ENTRY,
  dawn: '天亮了。空場上乾乾淨淨，昨夜的攤子一個也不剩，只有幾片紅葉。',
  areas: QQ2_AREAS, lairs: QQ2_LAIRS, layout: QQ2_LAYOUT, exits: [QQ2_EXIT],
  marks: [['狐市', 56, 30], ['往南：路斷', 56, 76]],
  ground: qingqiuGround, fx: qingqiuFx, tick: qingqiuTick, build: buildQingqiu,
  init() { qq2S(); for (const d of QQ2_NPCS) { const e = mkNpc(d); S.ents.push(e); refreshBag(e); } qingqiuTick({}); beastInit(); }
};
TW_NAME.qingqiu = '青丘';

/* ---------- 鎮西城南緣東段：南口關（包一層 zhenxi 的 build，不動 map_zhenxi.js） ---------- */
const QQ2_ZX_EXIT = { to: 'qingqiu', x: 100, y: MH - 1, hours: QQ2.hours };
const QQ2_ZXDEF = [
  { id: 'qq2_zxg1', n: '守關的白虎兵', role: '南口關', job: 'soldier', temper: 'alert', lvl: 9, per: 5, map: 'zhenxi', brave: 1, look: { head: 'helmet', hair: '#333', body: 'armor', cloth: '#d8d4c8', skin: 0 }, pos: [97, 70], sched: [[0, 97, 70, 0]],
    lines: ['往南十二個小時是青丘，紅葉林裡的鎮子。再往南是火山，過不去。', '流民要等文書，你不用。走吧。'] },
  { id: 'qq2_zxg2', n: '朱雀軍的傳令兵', role: '南口關', job: 'soldier', temper: 'frank', lvl: 8, per: 5, map: 'zhenxi', brave: 1, look: { head: 'helmet', hair: '#333', body: 'armor', cloth: '#c84a3a', skin: 2, plume: 1 }, pos: [102, 70], sched: [[0, 102, 70, 0]],
    lines: ['火山那頭灰還在落，朱雀軍的人也撤上來了。', '去青丘？夜裡別跟著藍火走。'] }
];
for (const d of QQ2_ZXDEF) { DEF[d.id] = d; AFF_GIFT[d.id] = GIFT_JOB[d.job] || GIFT_JOB.drifter; }
{ const B0 = MAPS.zhenxi.build; MAPS.zhenxi.build = function () {
  B0();
  const put = (x, y, o, v) => { OB[K(x, y)] = o; if (v !== undefined) OVAR[K(x, y)] = v; else delete OVAR[K(x, y)]; };
  // 路從東口大道往南：先沿鎮西驛站的柵欄外（東邊）下去，繞過驛站再折回 x=99–100（直直往南會壓到乘黃車、拴馬樁與柵欄）
  const pave = (x, y) => { GR[K(x, y)] = G.LOESS; ROAD[K(x, y)] = 1; OB[K(x, y)] = 0; };
  for (let y = 42; y <= 51; y++) for (let x = 109; x <= 110; x++) pave(x, y);
  for (let y = 50; y <= 51; y++) for (let x = 99; x <= 108; x++) pave(x, y);
  for (let y = 52; y < MH; y++) for (let x = 99; x <= 100; x++) pave(x, y);
  for (let y = 60; y < MH; y++) for (let x = 92; x <= 108; x++) if (!ROAD[K(x, y)] && OB[K(x, y)] !== O.WALL_T) { if (y >= 66) GR[K(x, y)] = G.TAMP; if (OB[K(x, y)] === O.TREE || OB[K(x, y)] === O.BUSH || OB[K(x, y)] === O.DEADTREE || OB[K(x, y)] === O.ROCK) OB[K(x, y)] = 0; }
  for (let x = 92; x <= 107; x++) if (x < 98 || x > 101) put(x, 68, O.WALL_T);
  put(98, 68, O.QK_PASSGATE); put(101, 68, O.WIDE);
  put(96, 66, O.BHFLAG); put(103, 66, O.QK_ZQFLAG); put(97, 69, O.FIREPAN); put(102, 69, O.FIREPAN); put(96, 70, O.CHEVAL); put(103, 70, O.CHEVAL);
  [[101, 72, 0], [102, 73, 1], [101, 74, 2], [102, 75, 3], [101, 76, 1], [102, 77, 0], [101, 78, 2]].forEach(([x, y, v]) => put(x, y, O.QK_REFUGEE, v));
  put(108, 42, O.SIGN); SIGNS[K(108, 42)] = '「南口關」\n往南：南口關，出關約十二個小時到青丘。\n關下流民多，莫擠。';
  OB[K(QQ2_ZX_EXIT.x, QQ2_ZX_EXIT.y)] = O.EXIT;
  for (const d of QQ2_ZXDEF) OB[K(d.pos[0], d.pos[1])] = 0;
  LIGHTS.length = 0; for (let k = 0; k < MW * MH; k++) { const o = OB[k]; if (o && ODEF[o].l) LIGHTS.push({ x: k % MW, y: (k / MW) | 0, r: ODEF[o].l, o }); }
}; }
{ const d0 = Object.getOwnPropertyDescriptor(MAPS.zhenxi, 'exits'); Object.defineProperty(MAPS.zhenxi, 'exits', { get() { return (d0.get ? d0.get.call(this) : d0.value).concat([QQ2_ZX_EXIT]); }, configurable: true, enumerable: true }); }
const qq2ZxGuards = () => { for (const d of QQ2_ZXDEF) if (!S.ents.some(e => e.def === d.id)) { const e = mkNpc(d); S.ents.push(e); refreshBag(e); } };
{ const T0 = MAPS.zhenxi.tick; MAPS.zhenxi.tick = function (o) { if (T0) T0(o); qq2ZxGuards(); }; }
{ const I0 = MAPS.zhenxi.init; MAPS.zhenxi.init = function () { I0.call(this); qq2ZxGuards(); }; }

/* ---------- 說明頁「青丘」 ---------- */
HELP_CAT['青丘'] = 4; HELP_LEAD['青丘'] = '鎮西城南口關外十二小時的紅葉狐鄉：白天是水玉與桂酒的小鎮，夜裡有狐市和狐火，貨與路都不一定是真的。';
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(); p.push(['青丘', kv([
    ['怎麼去', `鎮西城東門出去往南，南口關出關約 ${QQ2.hours} 小時。帶夠乾糧`],
    ['青丘鎮', `客店（通鋪 ${QQ2.lodge} 兩、吃食）、桂酒坊、玉作坊（收生水玉，${QQ2.polish} 兩替你磨）、當鋪（什麼都收，七折）`],
    ['狐市', `19–5 點，鎮中空場有三個戴狐面的攤主。貨便宜，但有一部分是障眼法，天亮變紅葉。身上帶灌灌羽、或鑑定熟練 ${QQ2.jian} 以上，看得出哪幾樣是假的，還能當面點破。走近了看影子`],
    ['狐火', '夜裡林子裡的藍火，撞上去可以跟著走：可能挖到水玉、找到九尾石後的小徑，也可能繞回原地、或被帶到白猿窩。帶著灌灌羽、或當晚在九尾石上過供，就不會被帶偏'],
    ['堂庭村', '東邊竹籬笆圍的果園。果農 18–23 點請人守夜：趕、放、分都行，各有報酬'],
    ['英水', '南邊的小河。河灘撿水玉；赤鱬釣得到、也會上岸，吃了治創口化膿'],
    ['敵人', '九尾狐（幼，夜裡，貼身會迷你掉東西）、白猿、灌灌（掉灌灌羽）、赤鱬'],
    ['特產', '水玉（生、磨好）、桂酒、棪木果、紅葉、灌灌羽、赤鱬、狐面'],
    ['往南、往東', '炎州、甘淵的路還不通']])]);
  return p;
}; }
