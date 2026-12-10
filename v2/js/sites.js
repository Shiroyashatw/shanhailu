'use strict';
/* V2-KC 小地點模板：路邊的棚子、小攤、小祠、看一眼的東西與採集小點。照舊版 js/sites_data.js（4.1–4.4）、js/sites.js act（五種「看」）、js/sites_hunt.js（獵棚）、
 * js/dark_data.js 與 js/dark_hunt.js（馴獸棚、沼蠱草棚、籠中獸、引薦三種方式）、js/wild_data.js（分店的本地貨、收購上限、本地委託、對頭）、js/wild_shop.js（獵、守、討香）。
 * 不改地圖檔：包 placeNodes（各圖蓋到最後都會叫）先把場景擺上去；人每一步補；地上的陰影包 renderGround 畫進地表；草簷、炊煙、做事的手勢包 MAPS[id].fx。
 * 接 V2-JC（wildx.js）：WJ_SHOP／WJ_T／WJ_LOCAL 加上新分店（本地委託木牌、風物頁跟著有）；包 wjMake／wjTake／wjClaim／wjBoard／wjBoardPanel／wjPageHTML 補「獵」「守一夜」、關門、對頭。
 *   勒索藥農不管：藥農棚的本地貨 ×0.9（JC 暫代的回春藥鋪 ×0.9 在這裡從 SELL_MULTS 拿掉）；獸群夜襲不管：獵棚關門（不買賣、不掛委託）。
 * 接 V2-FC（guild_dark.js）：GKL 多兩條黑買主（馴獸棚收籠中獸、沼蠱草棚收毒材），都要引薦。
 * 存檔 S.sites ＝ { pk: {小點: [{p 期, n 用了幾份}]}, cap: {店: {d, n 兩}}, intro: {xunshou, gucao}, inc 討香那天, alms 施粥那天, seen: {場景: 日}, fv: {店: 上次看到的好感} }；舊存檔沒有就補（S.v 不動）。
 * 測試：ksX()、KS_SCENES、KS_PICKS、ksPick(i, go)、ksLook(kind, go)、ksBuilt[圖]（擺上去的格子）。 */

/* ---------- 資料 ---------- */
const KSW = SHL_DATA.WILD, KSN = KSW.N, KSQ = KSN.wq;
const ksX = () => { const X = S.sites || (S.sites = {}); for (const k of ['pk', 'cap', 'intro', 'seen', 'fv', 'xr']) if (!X[k]) X[k] = {}; return X; };
// 場景：box 清空的範圍、shed 棚子（四角是柱子）、objs [x, y, 物件, 變體]、npcs、bid 分店、board 本地委託木牌
const KS_SCENES = [
  { id: 'yaonong', map: 'wild', loc: 'qingwu', n: '藥農棚', bid: 'yj15_0', box: [20, 47, 27, 52], shed: [21, 48, 25, 50], board: [27, 51],
    objs: [[22, 48, 'ST_DRY'], [23, 48, 'ST_DRY'], [24, 48, 'ST_HBASK'], [21, 49, 'MAT'], [25, 49, 'MAT'], [26, 50, 'ST_STOVE'], [27, 48, 'ST_HBASK'], [20, 51, 'ST_DRY']] },
  { id: 'kuanghu', map: 'wild', loc: 'chishi', n: '赤石礦戶', bid: 'yk08_0', box: [51, 64, 58, 69], shed: [52, 65, 55, 67],
    objs: [[53, 65, 'MAT'], [54, 65, 'MAT'], [57, 66, 'ST_CART'], [57, 68, 'ST_ORE'], [56, 69, 'ST_ORE'], [51, 68, 'BARREL']] },
  { id: 'shrine', map: 'wild', loc: 'chakou', n: '岔口小祠', bid: 'yj02_0', box: [96, 47, 101, 51], board: [101, 50],
    objs: [[98, 48, 'ST_NICHE'], [99, 48, 'ST_OFFER'], [97, 48, 'ST_OFFER'], [98, 50, 'ST_CENSER'], [100, 47, 'MAT']] },
  { id: 'liepeng', map: 'wild', loc: 'kugu', n: '山獵盟獵棚', bid: 'liepeng_0', box: [18, 66, 25, 71], shed: [19, 67, 23, 69], board: [25, 70],
    objs: [[20, 67, 'ST_HIDE'], [21, 67, 'MAT'], [22, 67, 'ST_BOW'], [18, 68, 'ST_HIDE'], [24, 68, 'ST_TRAPS'], [24, 66, 'ST_TRAPS']] },
  { id: 'xunshou', map: 'wild', loc: 'kugu', n: '馴獸棚', bid: 'xunshou_0', box: [31, 65, 35, 68], shed: [31, 65, 34, 67], board: [31, 68],
    objs: [[32, 65, 'ST_CAGE', 1], [33, 65, 'ST_WHIP'], [33, 67, 'ST_CAGE', 2], [32, 67, 'MAT'], [32, 68, 'ST_FEED'], [34, 68, 'ST_CAGE', 0]] },
  { id: 'tanpu', map: 'guandao', n: '棚戶小攤', bid: 'gd12_0', box: [102, 42, 108, 46], shed: [103, 42, 106, 44],
    objs: [[104, 42, 'ST_SALT'], [105, 42, 'ST_BUNS'], [103, 43, 'MAT'], [106, 43, 'MAT'], [104, 46, 'BENCH'], [105, 46, 'BENCH'], [108, 43, 'ST_SALT'], [102, 45, 'ST_BUNS']] },
  { id: 'zhou', map: 'guandao', n: '施粥棚', box: [73, 45, 80, 50], shed: [74, 46, 78, 48],
    objs: [[75, 46, 'ST_LTAB', 0], [76, 46, 'ST_LTAB', 1], [77, 46, 'ST_LTAB', 2], [76, 48, 'ST_POT'], [74, 47, 'MAT'], [80, 46, 'ST_SALT']] },
  { id: 'gucao', map: 'fuzhao', loc: 'fuzhao', n: '沼蠱草棚', bid: 'gucao_0', box: [29, 8, 35, 11], shed: [30, 9, 33, 11], board: [35, 11],
    objs: [[31, 9, 'ST_JARS'], [32, 9, 'ST_HANG'], [32, 11, 'MAT'], [34, 10, 'ST_FIRE'], [35, 9, 'ST_JARS'], [29, 10, 'ST_HANG']] }
];
// 地標（看）與涼亭：kind 照舊版 acts 的 k；at 目標格（就近找空地）
const KS_LOOKS = [
  { k: 'ways', map: 'guandao', at: [92, 36], o: 'ST_ARROW', label: '看石' },
  { k: 'read', map: 'guandao', at: [106, 36], o: 'ST_STELE', label: '看碑' },
  { k: 'tracks', map: 'wild', at: [23, 76], o: 'ST_STAKE', label: '看蹄痕' },
  { k: 'mist', map: 'nanhuang', at: [7, 24], o: 'ST_MISTPOST', label: '看霧牆' }
];
// 採集小點（舊版 4.1）：pts [種類, 物品或敵人, 每期上限, 每幾日補（0＝每天）]；v 是貼圖
const KS_PICKS = [
  { id: 'YJ-11', map: 'wild', at: [39, 60], v: 0, n: '溪邊的止血草', pts: [['herb', 'herb_zx', 2]] },
  { id: 'YJ-12', map: 'wild', at: [40, 46], v: 1, n: '清心葉叢', pts: [['herb', 'leaf_qx', 2]] },
  { id: 'YJ-13', map: 'wild', at: [45, 52], v: 2, n: '露頭的鐵礦', pts: [['ore', 'ore_fe', 2]] },
  { id: 'YK-06', map: 'wild', at: [57, 63], v: 3, n: '玄石坡', pts: [['ore', 'ore_xs', 1], ['ore', 'ore_fe', 1]] },
  { id: 'YK-11', map: 'wild', at: [52, 71], v: 2, n: '舊坑道口', pts: [['ore', 'ore_fe', 2]] },
  { id: 'YK-12', map: 'wild', at: [80, 69], v: 2, n: '塌了半邊的坑道', pts: [['ore', 'ore_fe', 1], ['ore', 'ore_cu', 1]] },
  { id: 'FZ-03', map: 'fuzhao', at: [39, 62], v: 4, n: '毒藤叢', pts: [['herb', 'vine_du', 1]] },
  { id: 'FZ-04', map: 'fuzhao', at: [50, 69], v: 5, n: '蛭水窪', pts: [['herb', 'leech_gland', 1], ['track', 'leech', 1]] },
  { id: 'GD-41', map: 'guandao', at: [50, 45], v: 2, n: '路邊的鐵礦石', pts: [['ore', 'ore_fe', 1]] },
  { id: 'SJ-10', map: 'nanhuang', at: [14, 44], v: 6, n: '神骨堆', pts: [['ore', 'bone_relic', 1, 15]] },
  { id: 'SJ-05', map: 'nanhuang', at: [46, 8], v: 7, n: '獸潮道口的狼跡', pts: [['track', 'wolf', 1]] }
];

/* ---------- 人 ---------- */
const KS_LOOK = {
  yao: { head: 'hat', hair: '#3a3028', skin: 2, body: 'tunic', cloth: '#5a6a3a', pants: '#4a4438', hat: '#b8a46a' },
  yaoniang: { head: 'bun', hair: '#a09a90', skin: 1, body: 'dress', cloth: '#5a5a42' },
  kuangfu: { head: 'bun', hair: '#2a2420', skin: 3, body: 'dress', cloth: '#6a4a3a' },
  kuanglao: { head: 'bald', hair: '#888', skin: 3, body: 'tunic', cloth: '#4a4440', pants: '#2a2a2a' },
  cipo: { head: 'bun', hair: '#c8c4bc', skin: 1, body: 'robe', cloth: '#5a4a4a', trim: '#8a3a2a' },
  lietou: { head: 'beard', hair: '#3a2a22', skin: 2, body: 'tunic', cloth: '#6a5434', pants: '#3a3430' },
  liehu: { head: 'hood', hair: '#3a3028', skin: 2, body: 'tunic', cloth: '#5a5434', pants: '#3a3430' },
  xunshou: { head: 'short', hair: '#2a2622', skin: 1, body: 'tunic', cloth: '#4a3a3a', pants: '#2e2a2a', mask: 1 },
  tanpo: { head: 'bun', hair: '#5a4a3a', skin: 2, body: 'dress', cloth: '#7a5a4a' },
  tanlao: { head: 'bald', hair: '#999', skin: 2, body: 'tunic', cloth: '#5a5048', pants: '#3a3430' },
  zhoulao: { head: 'beard', hair: '#c8c4bc', skin: 1, body: 'robe', cloth: '#6a6050' },
  nan: [{ head: 'short', hair: '#2a2622', skin: 2, body: 'tunic', cloth: '#5a5248', pants: '#3a3430' }, { head: 'bun', hair: '#3a3028', skin: 1, body: 'dress', cloth: '#5a4a42' }, { head: 'bald', hair: '#777', skin: 3, body: 'tunic', cloth: '#4a4440', pants: '#33302c' }],
  tiaofu: { head: 'hat', hair: '#2a2622', skin: 3, body: 'tunic', cloth: '#6a6a5a', pants: '#3a3430', hat: '#a8955c' },
  gumu: { head: 'hood', hair: '#1a1a1a', skin: 1, body: 'robe', cloth: '#3a3a4a', trim: '#6a3a6a' }
};
// work：在旁邊做的事（畫在 ksFx）；face：面朝哪一格
const ksDef = (id, n, role, job, look, at, lines, o) => Object.assign({ id, n, role, job, temper: 'quiet', lvl: 3, look, pos: at, sched: [[0, at[0], at[1], 1]], lines, ks: 1 }, o || {});
const KS_NPCS = {
  wild: [
    ksDef('ks_yaonong', '藥農家的漢子', '藥農棚', 'herb', KS_LOOK.yao, [23, 49], ['藥材我收，止血草、清心葉都要。', '林子裡的霧一濃，就別往裡走了。', '前陣子有生面孔來收「份子錢」，呸。'],
      { shop: 'yj15_0', bed: [25, 49], sleep: [21, 5], work: 'sort', face: [23, 48] }),
    ksDef('ks_yaoniang', '藥農的老娘', '藥農棚', 'herb', KS_LOOK.yaoniang, [26, 49], ['棚子小，打個地鋪還是有的。', '爐上熬的是給我兒子的，你別碰。', '藥要曬透了才收得久。'],
      { bed: [21, 49], sleep: [20, 5], sched: [[0, 26, 49, 0]], work: 'fan', face: [26, 50], lodge2: 5 }),
    ksDef('ks_kuangfu', '礦工媳婦', '赤石礦戶', 'miner', KS_LOOK.kuangfu, [56, 67], ['礦我收，別的拿去鎮上。', '男人下坑去了，天黑才上來。', '這一堆是好的，那一堆只配拿去煉。'],
      { shop: 'yk08_0', bed: [54, 65], sleep: [21, 5], work: 'sort', face: [57, 68] }),
    ksDef('ks_kuanglao', '老礦戶', '赤石礦戶', 'miner', KS_LOOK.kuanglao, [56, 66], ['坑道裡的木樑，十根有三根是爛的。', '睡一晚五兩，地鋪，別嫌硬。', '當年這礦還開的時候，赤石鎮可熱鬧了。'],
      { bed: [53, 65], sleep: [20, 4], sched: [[0, 56, 66, 0]], work: 'hammer', face: [57, 66], lodge2: 5 }),
    ksDef('ks_cipo', '祠婆', '岔口小祠', 'priest', KS_LOOK.cipo, [97, 50], ['山神爺不挑香，誠心就好。', '常來的人，討一炷香不打緊。', '路口的事，山神爺都看著呢。'],
      { bed: [100, 47], sleep: [20, 5], sched: [[0, 97, 50, 2]], work: 'sweep' }),
    ksDef('ks_lietou', SHL_DATA.NPCS.np_lietou ? SHL_DATA.NPCS.np_lietou.name : '獵頭', '山獵盟獵棚', 'hunter', KS_LOOK.lietou, [21, 68], ['皮子、肉、內丹都收，一天收夠就不收了。', '夾子八兩，獸腦三兩，自己挑。', '馴獸棚那幫人，別跟他們走太近。'],
      { shop: 'liepeng_0', bed: [21, 67], sleep: [22, 5], work: 'scrape', face: [20, 67], brave: 1, lvl: 6 }),
    ksDef('ks_liehu', '年輕獵戶', '山獵盟獵棚', 'hunter', KS_LOOK.liehu, [23, 70], ['箭桿要削得直，差一點就偏一尺。', '夜裡我守著，你睡你的。', '獸潮一來，棚子就是第一道柵。'],
      { sched: [[6, 23, 70, 1], [20, 20, 68, 0]], work: 'whittle', brave: 1, lvl: 5 }),
    ksDef('ks_xunshou', '看棚的', '合獸門', 'hunter', KS_LOOK.xunshou, [32, 66], ['你籠子裡裝了什麼？', '這裡的獸身上都有疤，別問是誰縫的。', '要買夾子，十兩，嫌貴就去獵棚。'],
      { shop: 'xunshou_0', bed: [32, 67], sleep: [23, 5], work: 'feed', face: [32, 65], brave: 1, lvl: 6, temper: 'cold' })
  ],
  guandao: [
    ksDef('ks_tanpo', '窯工婆子', '棚戶小攤', 'trader', KS_LOOK.tanpo, [104, 43], ['鹽、餅、柴，就這三樣。', '官道上走的人多，餅烙得快賣得也快。', '後頭有地鋪，五兩一晚。'],
      { shop: 'gd12_0', bed: [103, 43], sleep: [21, 5], work: 'sort', face: [105, 42] }),
    ksDef('ks_tanlao', '老窯工', '棚戶小攤', 'trader', KS_LOOK.tanlao, [107, 45], ['我在窯上燒了三十年，燒壞了一隻眼。', '地鋪五兩，跟客棧比，便宜一半。', '夜裡官道上有馬蹄聲，別出去看。'],
      { bed: [106, 43], sleep: [21, 5], sched: [[0, 107, 45, 1]], work: 'whittle', lodge2: 5 }),
    ksDef('ks_zhoulao', '施粥的老漢', '關外難民營', 'drifter', KS_LOOK.zhoulao, [76, 47], ['粥是稀了點，總比沒有好。', '茶一兩，打聽事情請碗茶就行。', '施捨一碗，一兩銀子，夠一個孩子吃一天。'],
      { bed: [74, 47], sleep: [21, 5], sched: [[0, 76, 47, 0]], work: 'stir', face: [76, 48] }),
    ...[0, 1, 2].map((i) => ksDef('ks_nan' + i, ['抱孩子的婦人', '拄棍的老人', '瘦高的漢子'][i], '關外難民', 'drifter', KS_LOOK.nan[i], [77 + i, 49], ['……', '輪到我了沒？', '聽說關裡不收人了。'],
      { sched: [[6, 77 + i, 49, 0], [20, 64 + i * 2, 48, 1]], work: 'bowl', face: [76, 49], lvl: 1 })),
    ksDef('ks_tiaofu', '歇腳的挑夫', '十里亭', 'drifter', KS_LOOK.tiaofu, [95, 32], ['走了十里，腿都直了。', '亭子底下涼快，下雨也淋不著。', '馬是過路的官差拴的，別碰。'],
      { sched: [[0, 95, 32, 0]], work: 'fan' })
  ],
  fuzhao: [
    ksDef('ks_gumu', '沼蠱師', '蠱母堂', 'herb', KS_LOOK.gumu, [31, 10], ['……', '毒藤、蛭腺，我都收。', '別跟我握手。'],
      { shop: 'gucao_0', bed: [32, 11], sleep: [1, 7], work: 'stir', face: [31, 9], temper: 'cold', lvl: 7 })
  ]
};
for (const m in KS_NPCS) for (const d of KS_NPCS[m]) { d.map = m; DEF[d.id] = d; AFF_GIFT[d.id] = GIFT_JOB[d.job] || GIFT_JOB.drifter; }

/* ---------- 店（舊版 sites_data.js、sites_hunt.js、dark_data.js 的貨表與收購） ---------- */
Object.assign(SHOPS, {
  yj15_0: { n: '藥農棚', buys: ['herb'], stock: [] },
  yk08_0: { n: '赤石礦戶', buys: ['ore'], stock: [] },
  gd12_0: { n: '棚戶小攤', stock: [['salt', 4, 4], ['bread', 6, 3], ['wood', 8, 1]] },
  liepeng_0: { n: '山獵盟獵棚', buys: ['beast'], stock: [['trap', 6, 8], ['beast_brain', 4, 3]] },
  xunshou_0: { n: '馴獸棚', buys: 'all', stock: [['trap', 4, 10]] },
  gucao_0: { n: '沼蠱草棚', buys: 'all', stock: [] },
  yj02_0: { n: '岔口小祠', stock: [] }   // 小祠沒有買賣；本地委託木牌要這一筆的名字
});
Object.assign(SHOP_CASH, { yj15_0: 120, yk08_0: 120, gd12_0: 60, liepeng_0: 200, xunshou_0: 150, gucao_0: 150 });
// 收價：m 同類的倍率（藥農收草 ×0.9；同類但不是本地貨照舊版 ×0.9）；all 全收；本地貨照好感（wild_data.js wq.mult）、上限照 WILD.LOCS 的 cap
const KS_SHOP = { yj15_0: { loc: 'qingwu', cls: ['herb'], m: 0.9 }, yk08_0: { cls: ['ore'], m: 1 }, liepeng_0: { loc: 'kugu', cls: ['beast'], m: KSN.other },
  xunshou_0: { loc: 'kugu', all: 1 }, gucao_0: { loc: 'fuzhao', all: 1, intro: 'gucao' } };
let KS_SHELF = null;
const ksShelf = () => KS_SHELF || (KS_SHELF = new Set(Object.keys(SHOPS).filter((s) => !KS_SHOP[s] && s !== 'wj_caravan').flatMap((s) => (SHOPS[s].stock || []).map((r) => r[0]))));
const ksLocalList = (bid) => { const o = KS_SHOP[bid], L = o && o.loc && KSW.LOCS[o.loc].shops[bid]; return L ? L.local.filter((id) => ITEMS[id] && !ksShelf().has(id)) : []; };
const ksCapOf = (bid) => { const o = KS_SHOP[bid], L = o && o.loc && KSW.LOCS[o.loc].shops[bid]; return L ? L.cap : Infinity; };
function ksLocalM(bid) {
  if (bid === 'yj15_0' && wjBad('qingwu')) return KSN.ev.badBuy;   // 勒索藥農沒人管：藥農這幾天不給好價
  return KSQ.mult[wjTierOf(bid)] || KSN.local;
}
const ksIsLocal = (bid, it) => !it.st && ksLocalList(bid).includes(it.id);
{ const BM0 = buysMult; buysMult = function (sh, it) {
  const o = KS_SHOP[sh]; if (!o) return BM0(sh, it);
  const t = ITEMS[it.id].t; if (it.st || t === 'quest' || t === 'gold' || it.id.startsWith('live_')) return 0;   // 籠中獸走黑貨那一條（guild_dark.js GKL）
  if (typeof ZZ_LOCAL !== 'undefined' && ZZ_LOCAL.includes(it.id) && !ZZ_LOCAL_SHOPS.includes(sh)) return 0;   // 瘴艾、蟾酥只有鎮西一帶收（map_zhangze.js）
  if (ksIsLocal(sh, it)) return ksLocalM(sh);
  if (o.all) return 1;
  return !SHL_DATA.BASES[it.id] && o.cls.includes(SHL_DATA.ITEM_CLASS[it.id]) ? o.m : 0;
}; }
const ksCapLeft = (bid) => { const c = ksX().cap[bid]; return Math.max(0, ksCapOf(bid) - (c && c.d === day() ? c.n : 0)); };
{ const SL0 = stallLeft; stallLeft = function (sh, it, p) { return KS_SHOP[sh] && ksIsLocal(sh, it) ? Math.floor(ksCapLeft(sh) / p) : SL0(sh, it, p); }; }
{ const SD0 = stallSold; stallSold = function (sh, it, k, p) {
  if (!(KS_SHOP[sh] && ksIsLocal(sh, it))) return SD0(sh, it, k, p);
  const X = ksX(), c = X.cap[sh] && X.cap[sh].d === day() ? X.cap[sh] : (X.cap[sh] = { d: day(), n: 0 }); c.n += p * k;
}; }
// JC 暫代的「回春藥鋪收草 ×0.9」拿掉（藥農棚有了，後果落在藥農棚）
{ const i = SELL_MULTS.findIndex((f) => /hy_apoth/.test(String(f)) && /wjBad\('qingwu'\)/.test(String(f))); if (i >= 0) SELL_MULTS.splice(i, 1); }

/* ---------- 接 V2-JC：分店、木牌、本地貨 ---------- */
Object.assign(WJ_SHOP, { yj15_0: { loc: 'qingwu', keeper: 'ks_yaonong', at: [27, 51] }, liepeng_0: { loc: 'kugu', keeper: 'ks_lietou', at: [25, 70] },
  xunshou_0: { loc: 'kugu', keeper: 'ks_xunshou', at: [31, 68] }, gucao_0: { loc: 'fuzhao', keeper: 'ks_gumu', at: [35, 11] }, yj02_0: { loc: 'chakou', keeper: 'ks_cipo', at: [101, 50] } });
for (const bid of ['yj15_0', 'liepeng_0', 'xunshou_0', 'gucao_0', 'yj02_0']) { const o = WJ_SHOP[bid]; WJ_T[WJ_MAP[o.loc]]['board_' + bid] = o.at; WJ_LOCAL[bid] = ksLocalList(bid); }
const KS_RIVAL = KSQ.rival;   // 獵棚、馴獸棚此消彼長（好感一邊升，另一邊降同樣的量）
const ksRivalOf = (bid) => { const r = KS_RIVAL[bid.replace('_0', '')]; return r ? r + '_0' : null; };
function ksRival() {
  if (!S || !S.wj || !S.wj.fav) return;
  const X = ksX(), F = S.wj.fav;
  for (const bid of ['liepeng_0', 'xunshou_0']) {
    const v = F[bid] || 0, v0 = X.fv[bid] === undefined ? v : X.fv[bid], r = ksRivalOf(bid);
    if (v > v0) { F[r] = clamp(Math.round(((F[r] || 0) - (v - v0)) * 10) / 10, FV.MIN, FV.MAX); log(`${SHOPS[r].n}那邊聽說了，好感 −${Math.round((v - v0) * 10) / 10}。`, 'bad'); }
  }
  for (const bid of ['liepeng_0', 'xunshou_0']) X.fv[bid] = F[bid] || 0;
}
const ksShut = (bid) => bid === 'liepeng_0' && wjBad('kugu');   // 獸群夜襲沒人管：獵棚關門修柵欄
// 熟面多賣一樣（舊版 wild_shop.js extraRow，貨與價照 wild_data.js 的 extra [物品, 價, 件數]）：好感到熟面，那天頭一次開買賣多拿出來，一天一次
const ksExtra = (bid) => { const o = WJ_SHOP[bid], L = o && KSW.LOCS[o.loc].shops[bid]; return (L && L.extra) || null; };
const KS_EXTRA_ONLY = new Set();   // 平常不上架、只給熟面的那一樣（價錢要在 stock 裡 listPrice 才查得到）
for (const bid in WJ_SHOP) { const ex = ksExtra(bid); if (ex && SHOPS[bid] && ITEMS[ex[0]] && !SHOPS[bid].stock.some((r) => r[0] === ex[0])) { SHOPS[bid].stock.push([ex[0], 0, ex[1]]); KS_EXTRA_ONLY.add(bid + ':' + ex[0]); } }
{ const F0 = shelfOk; shelfOk = function (sh, id, t) { return KS_EXTRA_ONLY.has(sh + ':' + id) ? false : F0(sh, id, t); }; }
function ksExtraRow(bid) {
  const ex = ksExtra(bid), X = ksX(); if (!ex || !ITEMS[ex[0]] || !S.shops[bid] || X.xr[bid] === day() || FV_ORDER.indexOf(wjTierOf(bid)) < FV_ORDER.indexOf('known')) return false;
  X.xr[bid] = day(); const r = S.shops[bid].find((x) => x.id === ex[0] && !x.q); if (r) r.n += ex[2]; else S.shops[bid].push({ id: ex[0], n: ex[2] });
  log(`${SHOPS[bid].n}當你是熟面，從底下多拿出${ITEMS[ex[0]].n} ×${ex[2]}。`, 'good'); return true;
}
{ const TP0 = tradePanel; tradePanel = function (e) { const sh = shopOf(e); if (sh && WJ_SHOP[sh] && ksExtraRow(sh)) UI.float(e.x, e.y, '熟面多一樣', '#ffd27a'); return TP0(e); }; }
// 獵、守一夜（舊版 wild_shop.js make：獵照地點的獸跡、數量 y～2y；守是那一帶的每種獸各一隻）
const ksTracks = (loc) => { const o = {}; for (const p of (SHL_DATA.WILDS[loc] || { points: [] }).points) if (p.kind === 'track' && p.enemy && FOE[p.enemy]) o[p.enemy] = (o[p.enemy] || 0) + p.max; return Object.entries(o); };
function ksPerHead(m) { const P0 = SHL_DATA.QUEST_GEN.kill.pool.filter((x) => x[0] === m); return P0.length ? P0.reduce((a, x) => a + x[2] / x[1], 0) / P0.length : FOE[m].hp / 2; }
{ const MK0 = wjMake; wjMake = function (bid, r, key, i, cnt) {
  const o = WJ_SHOP[bid], q = KSW.LOCS[o.loc].shops[bid].wq;
  if (key === 'f') return MK0(bid, r, key, i, cnt);
  const st = wjPick(q.st, wjR('wq:' + bid + ':st', r), i);
  if (st !== 'hunt' && st !== 'guard') return MK0(bid, r, key, i, cnt);
  const tag = bid + ':' + r + ':' + key, sp = { key, bid, r, gift: wjPick(q.gift, wjR('wq:' + tag + ':gift', r)), fav: KSQ.fav, kin: key === 'k' }, T = ksTracks(o.loc);
  if (!T.length) return null;
  const j = cnt[st] = cnt[st] === undefined ? 0 : cnt[st] + 1;
  if (st === 'hunt') {
    const [m, y] = wjPick(T, wjR('wq:' + bid + ':c', r), j), n = y + Math.floor(wjR('wq:' + tag + ':n', r) * y);
    return Object.assign(sp, { st, kind: 'wkill', item: m, enemy: m, need: n, pay: Math.round(ksPerHead(m) * n * KSQ.pay), title: fill(KSW.STR.wq.t.hunt, { loc: WJ_NAME[o.loc], foe: FOE[m].name, n }) });
  }
  const foes = T.map((x) => x[0]);
  return Object.assign(sp, { st, kind: 'wguard', item: 'guard', foes, need: 1, pay: Math.round(foes.reduce((a, m) => a + ksPerHead(m), 0) * KSQ.pay), title: fill(KSW.STR.wq.t.guard, { shop: SHOPS[bid].n }) });
}; }
{ const TK0 = wjTake; wjTake = function (bid, key) {
  const sp = wjBoard(bid).find((x) => x.key === key), n0 = S.quests.length; TK0(bid, key);
  const q = S.quests.length > n0 && S.quests[S.quests.length - 1];
  if (q && sp && (sp.kind === 'wkill' || sp.kind === 'wguard')) Object.assign(q, { enemy: sp.enemy, foes: sp.foes, wjloc: WJ_SHOP[bid].loc });
}; }
{ const BD0 = wjBoard; wjBoard = function (bid) { return ksShut(bid) ? [] : BD0(bid); }; }
{ const CL0 = wjClaim; wjClaim = function (q) { if (ksShut(q.wj)) return; CL0(q); ksRival(); }; }
{ const SE0 = sell; sell = function (e, idx, n) { const r = SE0(e, idx, n); ksRival(); return r; }; }
// 木牌面板：「獵」「守」的字樣與進度（wildx.js 只寫了收與找）
{ const BP0 = wjBoardPanel; wjBoardPanel = function (bid) {
  if (ksShut(bid)) return UI.info(SHOPS[bid].n, fill(KSW.STR.wq.shut, { why: KSW.LOCS.kugu.ev.bad, n: wjE('kugu').bad - day() + 1 }));
  BP0(bid); if (!PANEL) return;
  const r0 = PANEL.render;
  PANEL.render = function () {
    const out = r0.call(this), c = this.cur(), v = c && (c.q || c.sp);
    if (!v || (v.kind !== 'wkill' && v.kind !== 'wguard')) return out;
    const hunt = v.kind === 'wkill', loc = WJ_NAME[WJ_SHOP[bid].loc];
    out.body = out.body.replace(/<small>undefined/, `<small>${hunt ? '獵' : '守'}`)
      .replace(/<p class="note">到[^<]*<\/p>/, `<p class="note">${hunt ? `在${loc}一帶打${FOE[v.enemy] ? FOE[v.enemy].name : "野獸"}，打夠了回這塊木牌交。` : `跟${DEF[WJ_SHOP[bid].keeper].n}說一聲，在棚子守到後半夜；天亮前那一波打退了，回這塊木牌交。`}</p>`)
      .replace(/到[^<]*找（地上有記號的地方）/, hunt ? `已獵 ${c.q ? c.q.prog : 0}／${v.need}` : '還沒守');
    return out;
  };
  renderPanel();
}; }
KILL_HOOKS.push((e) => {
  if (e.k !== 'mon' || !S.quests) return;
  const m = FOE[e.mon].base || e.mon, a = areaAt(e.x, e.y), loc = a ? AREA_ID[a[0]] : null;
  for (const q of S.quests) {
    if (q.kind !== 'wkill' || q.status !== 'active' || q.enemy !== m || WJ_MAP[q.wjloc] !== mapId() || loc !== q.wjloc) continue;
    q.prog = Math.min(q.need, (q.prog || 0) + 1);
    if (q.prog >= q.need) { q.status = 'done'; q.due = null; log(fill(KSW.STR.wq.findDone, { title: q.title, shop: SHOPS[q.wj].n }), 'good'); }
  }
  if (e.ksq) { const q = S.quests.find((x) => x.id === e.ksq); if (q && q.status === 'active' && !S.ents.some((o) => o !== e && o.ksq === e.ksq && !o.dead)) { q.status = 'done'; q.due = null; log(fill(KSW.STR.wq.guardDone, { title: q.title, shop: SHOPS[q.wj].n }), 'good'); } }
});
// 守一夜：守到 03:00（至少兩個時辰），天亮前來一波那一帶的獸
const ksGuardQ = (bid) => S.quests.find((q) => q.kind === 'wguard' && q.wj === bid && q.status === 'active') || null;
function ksGuard(bid, go) {
  const q = ksGuardQ(bid), sc = KS_SCENES.find((s) => s.bid === bid); if (!q || !sc) return;
  if (!go) return actRing(60, '守夜', () => ksGuard(bid, 1), { still: 1 });
  const m = S.t % 1440, mins = Math.max(120, (180 - m + 1440) % 1440);
  P._away = 1; passTime(mins, { safe: 1 }); P._away = 0; if (S.over) return;
  log(fill(KSW.STR.wq.guardCome, { loc: SHOPS[bid].n }), 'bad');
  const [x0, y0, x1, y1] = sc.box;
  q.foes.forEach((f, i) => { const e = spawnFoe(f, x1 + 2, y0 + i); placeNear(e, x1 + 2 + i, y1); e.ksq = q.id; alertFoe(e, false); });
  UI.stopAuto(); UI.refresh();
}

/* ---------- 引薦（舊版 dark_hunt.js：馴獸棚三種、沼蠱草棚在水寨請酒打聽） ---------- */
const KS_INTRO = { stall: 3, rep: 10 };
const ksIntro = (k) => !!(S && S.sites && S.sites.intro[k]);
function ksOpen(k, line) { const X = ksX(); if (X.intro[k]) return; X.intro[k] = 1; log(line, 'good'); }
function ksIntroTick() {
  if (!S || ksIntro('xunshou')) return;
  if (blk().deals >= KS_INTRO.stall) return ksOpen('xunshou', '黑攤攤主多看了你一眼：「手腳利索。獸徑底下有座馴獸棚，帶活的去，他們出價比我高。就說是我讓你去的。」（馴獸棚那邊有人替你引薦過了）');
  if (gkHs() >= KS_INTRO.rep) ksOpen('xunshou', '黑水的牙郎順口提了一句：獸徑底下的馴獸棚收活獸，他替你打過招呼了。（馴獸棚那邊有人替你引薦過了）');
}
{ const SW0 = stWin; stWin = function (e, text, fl) { SW0(e, text, fl); if (e && e.def === 'je_hes') ksOpen('xunshou', '合獸門的人記住了你：「枯骨獸徑底下有座木柵，帶活的來，報我的名字。」（馴獸棚那邊有人替你引薦過了）'); }; }
// 黑買主兩條（guild_dark.js 的 GKL）：籠中獸照鬥坑的價、一天兩頭；毒材照渡陰關行情 ×1.5、一天六份（舊版 route_heal.js GU）
DEED.aid_gumu = { cls: 'evil', base: 8 }; DEED_N.aid_gumu = '通邪';
Object.assign(GKL, {
  xs_live: { who: 'ks_xunshou', n: '籠中獸', ic: 'live_wolf', price: { live_wolf: 36, live_boar: 54, live_redboar: 160 }, cap: 2, deed: 'sell_live', f: 'shanlie', eye: 0.15, evil: '中惡', say: '「活的？牙口好的一頭五十四，赤鬃的一百六。」',
    need: () => ksIntro('xunshou') ? '' : '要有人引薦' },
  gu: { who: 'ks_gumu', n: '蠱母堂的價', ic: 'vine_du', price: { vine_du: Math.round(SHL_DATA.PRICES.duyin.vine_du * 1.5), leech_gland: Math.round(SHL_DATA.PRICES.duyin.leech_gland * 1.5) }, cap: 6, deed: 'aid_gumu', f: 'xuanhu', eye: 0.10, evil: '中惡', say: '「毒藤、蛭腺。不問你從哪來。」',
    need: () => ksIntro('gucao') ? '' : '要有人引薦' }
});
{ const GD0 = gkDeal; gkDeal = function (e, k, idx) {
  const id = k === 'xs_live' && P.inv[idx] && P.inv[idx].id, r = GD0(e, k, idx);
  if (r && id) { const X = gkX(), c = X.cage.findIndex((x) => x.id === id.slice(5)); if (c >= 0) X.cage.splice(c, 1); }   // 籠子三日會跑的那一筆一起銷掉
  return r;
}; }

/* ---------- 場景擺上去（包 placeNodes：各圖 build 最後都會叫，這時 CUR_MAP 還是上一張，用 AREAS 認圖） ---------- */
const ksMapNow = () => Object.keys(MAPS).find((id) => MAPS[id].areas === AREAS && MAPS[id].out) || null;
const ksBuilt = {};   // 圖 → { cells: [[k, o]], looks: [[x, y, 種類]], picks: [[x, y, i]], sheds: [[x0, y0, x1, y1]] }
const ksWet = (g) => g === G.WATER || g === G.BRIDGE || g === G.DEEP || (typeof wetGround === 'function' && wetGround(g)) || g === G.BOARD;
const ksWalk = (x, y) => inb(x, y) && !ksWet(GR[K(x, y)]) && (!OB[K(x, y)] || !ODEF[OB[K(x, y)]].b);
// 就近找一格：本格空、不在路上、四鄰都走得到
function ksSpot(x, y) {
  for (let r = 0; r <= 6; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    const a = x + dx, b = y + dy, k = K(a, b);
    if (!inb(a, b) || a < 2 || b < 2 || a > MW - 3 || b > MH - 3 || ROAD[k] || ksWet(GR[k]) || ZN[k] >= 0) continue;
    if (OB[k] && ODEF[OB[k]].b === false && OB[k] !== O.FLOWER) continue;
    if (OB[k] && ![O.TREE, O.PINE, O.BUSH, O.ROCK, O.DEADTREE, O.FLOWER].includes(OB[k])) continue;
    if (DIRS.every(([ex, ey]) => ksWalk(a + ex, b + ey))) return [a, b];
  }
  return null;
}
function ksPlace() {
  const id = ksMapNow(); if (!id) return;
  if (!OBJSPR[O.ST_POST]) buildSiteSprites();
  const B = ksBuilt[id] = { cells: [], looks: [], picks: [], sheds: [] }, set = (x, y, o, v) => { const k = K(x, y); OB[k] = o; if (v !== undefined) OVAR[k] = v; else delete OVAR[k]; B.cells.push([k, o]); };
  const keep = new Set([O.SIGN, O.EXIT]);
  for (const sc of KS_SCENES.filter((s) => s.map === id)) {
    const [x0, y0, x1, y1] = sc.box;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const k = K(x, y); if (!ROAD[k] && !keep.has(OB[k])) { OB[k] = 0; delete OVAR[k]; if (ksWet(GR[k])) GR[k] = G.PATH; } }
    if (sc.shed) { const [a, b, c, d] = sc.shed; for (const [x, y] of [[a, b], [c, b], [a, d], [c, d]]) set(x, y, O.ST_POST); B.sheds.push(sc.shed); }
    for (const [x, y, o, v] of sc.objs) set(x, y, O[o], v);
  }
  for (const L of KS_LOOKS.filter((l) => l.map === id)) { const p = ksSpot(...L.at); if (p) { set(p[0], p[1], O[L.o]); B.looks.push([p[0], p[1], L.k]); } }
  KS_PICKS.forEach((pk, i) => { if (pk.map !== id) return; const p = ksSpot(...pk.at); if (p) { set(p[0], p[1], O.ST_PICK, pk.v); B.picks.push([p[0], p[1], i]); } });
  if (id === 'guandao') { const k = K(99, 32); if (!OB[k]) { set(99, 32, O.HITCH, 1); } }   // 十里亭的拴馬樁（過路官差的馬）
}
// 場景範圍裡的空格先墊一個不擋路的佔位（採集點不會擺進棚子裡、人站的地方），擺完再拿掉
{ const PN0 = placeNodes; placeNodes = function (from) {
  ksPlace(); const id = ksMapNow(), hold = [];
  for (const sc of KS_SCENES) if (sc.map === id) for (let y = sc.box[1] - 1; y <= sc.box[3] + 1; y++) for (let x = sc.box[0] - 1; x <= sc.box[2] + 1; x++) { const k = K(x, y); if (inb(x, y) && !OB[k]) { OB[k] = O.FLOWER; hold.push(k); } }
  PN0(from);
  for (const k of hold) if (OB[k] === O.FLOWER) OB[k] = 0;
}; }
// 大地圖上的名字
for (const sc of KS_SCENES) { const M = MAPS[sc.map]; if (!M) continue; (M.marks || (M.marks = [])).push([sc.n, (sc.box[0] + sc.box[2]) / 2, sc.box[1] - 1]); }

/* ---------- 每一步：人、採過的樣子、關門的柵欄、去過哪 ---------- */
const ksHere = () => ksBuilt[CUR_MAP] || null;
function ksSync() {
  if (!S || !OB || !outdoors() || P._away) return;
  ksX();
  const B = ksHere(); if (!B) return;
  for (const d of KS_NPCS[CUR_MAP] || []) if (!S.ents.some((e) => e.ksid === d.id && !e.dead)) {
    if (S.ents.some((e) => e.ksid === d.id && e.dead)) continue;   // 死了就沒了（不補）
    const e = mkNpc(d); e.ksid = d.id; S.ents.push(e); placeNear(e, d.pos[0], d.pos[1]);
  }
  for (const [x, y, i] of B.picks) OVAR[K(x, y)] = KS_PICKS[i].v + (ksLeft(i) > 0 ? 0 : 8);
  const lp = KS_SCENES.find((s) => s.id === 'liepeng');
  if (CUR_MAP === lp.map) for (const [x, y] of [[24, 69], [18, 70]]) { const k = K(x, y), sh = ksShut('liepeng_0'); if (sh && !OB[k]) OB[k] = O.ST_BROKEN; else if (!sh && OB[k] === O.ST_BROKEN) OB[k] = 0; }
  const X = ksX(); for (const sc of KS_SCENES) if (sc.map === CUR_MAP && P.x >= sc.box[0] - 3 && P.x <= sc.box[2] + 3 && P.y >= sc.box[1] - 3 && P.y <= sc.box[3] + 3) X.seen[sc.id] = day();
  ksIntroTick();
}
{ const MT0 = mapTick; mapTick = function (o) { MT0(o); ksSync(); }; }
{ const GM0 = gotoMap; gotoMap = function (id, x, y) { GM0(id, x, y); if (S) ksSync(); }; }

/* ---------- 頭上的按鈕：借宿、茶、打聽、施粥、討香、上香、守一夜、打聽沼蠱師；店主在主打或出事時提一句 ---------- */
Object.assign(HB, { ks_lodge: ['bedroll', '借宿'], ks_tea: ['tea', '喝茶'], ks_hear: ['ui_rumor', '打聽'], ks_alms: ['bread', '施粥'], ks_inc: ['incense', '討香'], ks_pray: ['incense', '上香'], ks_guard: ['a_attack', '守夜'], ks_gumu: ['ui_coin', '打聽'] });
const KS_TEA = 1, KS_ALMS = 1;
WK_TALK.push((e) => {
  const d = DEF[e.def], o = []; if (!d) return o;
  if (d.lodge2) o.push({ act: 'ks_lodge', label: '借宿一晚', extra: lodgeCost(d.lodge2) + ' 兩・地鋪', dis: P.gold < lodgeCost(d.lodge2) });
  if (e.def === 'ks_zhoulao') {
    o.push({ act: 'ks_tea', label: '喝碗粗茶', extra: `${KS_TEA} 兩・疲累 −10、飽食 +10`, dis: P.gold < KS_TEA });
    o.push({ act: 'ks_hear', label: '聽過路人說', extra: '請碗茶' });
    o.push({ act: 'ks_alms', label: '施捨一碗', extra: ksX().alms === day() ? '今天施過了' : `${KS_ALMS} 兩・小善`, dis: ksX().alms === day() || P.gold < KS_ALMS });
  }
  if (e.def === 'ks_cipo') {
    const known = FV_ORDER.indexOf(wjTierOf('yj02_0')) >= FV_ORDER.indexOf('known');
    o.push({ act: 'ks_inc', label: KSW.STR.wq.incense, extra: !known ? '熟面才給' : ksX().inc === day() ? '今天討過了' : KSW.STR.wq.incenseNote, dis: !known || ksX().inc === day() });
    o.push({ act: 'ks_pray', label: '上香祭祀', extra: countItem('incense') ? '半小時・線香 ×1' : '身上沒有線香', dis: !countItem('incense') });
  }
  if (e.def === 'ks_lietou' && ksGuardQ('liepeng_0')) o.push({ act: 'ks_guard', label: '守一夜', extra: '守到後半夜・天亮前來一波', cls: 'danger' });
  if (e.def === 'fz_daughter' && !ksIntro('gucao')) o.push({ act: 'ks_gumu', label: '打聽〈沼蠱師〉', extra: `請酒 ${rumorCost()} 兩`, dis: P.gold < rumorCost() });
  return o;
});
WK_ON.ks_lodge = function (e) {
  const d = DEF[e.def], no = lawRefuse(e); if (no) { this.line = no; return; }
  const c = lodgeCost(d.lodge2); if (P.gold < c) { this.line = '銀兩不足。'; return; }
  P.gold -= c; headClose(); log(`你付了 ${c} 兩，在${d.role}的地鋪上躺下。`, 'sys'); sleepUntilMorning({ bunk: 1 });
};
WK_ON.ks_tea = function (e) {
  if (P.gold < KS_TEA) { this.line = '銀兩不足。'; return; }
  P.gold -= KS_TEA; P.fat = Math.max(0, P.fat - 10); P.sat = Math.min(100, P.sat + 10); endTurn(30);
  this.line = '老漢從大鍋邊的壺裡倒了一碗粗茶。疲累 −10、飽食 +10。'; UI.float(P.x, P.y, '粗茶', '#8fd07f');
};
WK_ON.ks_hear = function (e) { rumorPanel(e); };
WK_ON.ks_alms = function (e) {
  const X = ksX(); if (X.alms === day() || P.gold < KS_ALMS) return;
  P.gold -= KS_ALMS; X.alms = day(); lawDeed('alms', true);
  const n = S.ents.find((x) => x.ksid === 'ks_nan0' && !x.dead); if (n) { say(n, '謝謝恩人……'); UI.emote && UI.emote(n, '♥'); }
  this.line = '老漢多舀了一碗，遞給排在最前面的婦人。'; log('你施了一碗粥。', 'good');
};
WK_ON.ks_inc = function (e) {
  const X = ksX(); if (X.inc === day()) return;
  X.inc = day(); addItem('incense', KSQ.incense); this.line = KSW.STR.wq.incenseGot; log(KSW.STR.wq.incenseGot, 'good');
};
WK_ON.ks_pray = function (e) { headClose(); ksPray(); };
WK_ON.ks_guard = function (e) { headClose(); ksGuard('liepeng_0'); };
WK_ON.ks_gumu = function (e) {
  const c = rumorCost(); if (P.gold < c) { this.line = '銀兩不足，請不起酒。'; return; }
  P.gold -= c; endTurn(30); ksOpen('gucao', '寨主的女兒壓低聲音：「沼子北岸那座草棚，住著戴手套的人。毒藤、蛭腺，他們什麼都收。別跟他們握手。」（沼蠱草棚那邊有人替你引薦過了）');
  this.line = '「別跟他們握手。」';
};
// 小祠上香（舊版 game.js offer：線香 ×1、半小時，香點不著；見聞「廟香」）
function ksPray(go) {
  if (!countItem('incense')) return log('身上沒有線香。', 'bad');
  if (!go) return actRing(30, '上香', () => ksPray(1));
  takeItems('incense', 1); if (!passTime(30, { fat: 0 })) { if (!S.over && !S.arrest) log('香還沒燒完，你就被打斷了。', 'bad'); return; }
  log('你把線香插進小祠前的冷灰裡，點了三次。香點不著。', ''); UI.float(P.x, P.y, '香點不著', '#c8c0b0');
  loreAdd('c_question', '岔口小祠上香'); UI.refresh();
}
// 店主：主打期間、出事的時候提一句（wild_data.js STR.flag.shop、STR.ev.shop）
{ const IP0 = interactPanel; interactPanel = function (e, line) {
  const d = DEF[e.def], sh = d && d.ks && d.shop, o = sh && WJ_SHOP[sh];
  if (!line && o && e.st !== 's') {
    const f = wjF(o.loc), ev = wjE(o.loc), L = KSW.LOCS[o.loc];
    if (f && f.st !== 'cool') { line = fill(KSW.STR.flag.shop, { npc: d.n, what: L.flag.hear[f.st === 'omen' ? 0 : 1] }); f.heard = true; if (!f.knew) f.knew = f.st; }
    else if (ev && ev.on != null) { line = fill(KSW.STR.ev.shop, { npc: d.n, what: L.ev.heard }); ev.heard = 1; }
    else if (ksShut(sh)) line = `${d.n}：「${KSW.LOCS.kugu.ev.bad}。」`;
  }
  return IP0(e, line);
}; }
// 買賣：沒引薦的沼蠱草棚不做；關門的獵棚不做
{ const CT0 = canTrade; canTrade = function (e) {
  const sh = shopOf(e);
  if (ksShut(sh)) return `${DEF[e.def].n}擺擺手：「柵欄還沒修好，這幾天不做買賣。」`;
  if (KS_SHOP[sh] && KS_SHOP[sh].intro && !ksIntro(KS_SHOP[sh].intro)) return fill(KSW.STR.introCheck, { name: DEF[e.def].n });
  return CT0(e);
}; }
{ const TO0 = talkOpts; talkOpts = function (e, sub, atk) {
  const o = TO0(e, sub, atk), sh = !sub && shopOf(e), t = sh && o.find((x) => x.act === 'trade');
  if (t && ksShut(sh)) t.extra = '<span class="shut">關門修柵欄</span>';
  else if (t && KS_SHOP[sh] && KS_SHOP[sh].intro && !ksIntro(KS_SHOP[sh].intro)) t.extra = '<span class="shut">要有人引薦</span>';
  else if (t && KS_SHOP[sh] && ksLocalList(sh).length) t.extra += `・本地貨 ×${ksLocalM(sh)}・今天還收 ${ksCapLeft(sh)} 兩`;
  return o;
}; }

/* ---------- 物件：看、採集小點、小祠、涼亭 ---------- */
const ksLookAt = (x, y) => { const B = ksHere(); const l = B && B.looks.find((p) => p[0] === x && p[1] === y); return l ? l[2] : null; };
const ksPickAt = (x, y) => { const B = ksHere(); const l = B && B.picks.find((p) => p[0] === x && p[1] === y); return l ? l[2] : -1; };
const KS_LOOK_TXT = {
  ways: ['刻著箭頭的石頭', '附近三個地點的方向與時數'],
  read: ['刮花的界碑', '一條見聞'],
  tracks: ['獸道口的斷樁', '下一波獸潮幾天後'],
  mist: ['霧邊的石樁', '侵蝕 +2・見聞'],
  pole: ['量水標竿', '今天往腐骨沼的路險 ×0.9']
};
const KS_DIR = ['東', '東南', '南', '西南', '西', '西北', '北', '東北'];
const ksDirName = (dx, dy) => KS_DIR[((Math.round(Math.atan2(dy, dx) * 180 / Math.PI / 45) % 8) + 8) % 8];
// 半小時的「看」（舊版 sites.js act）：進度圈、看完寫一段
function ksLook(kind, go, x, y) {
  if (!go) return actRing(30, KS_LOOK_TXT[kind][0].slice(-2) === '標竿' ? '看標竿' : '看', () => ksLook(kind, 1, x, y));
  if (!passTime(30, { fat: 1 })) { if (!S.over && !S.arrest) log('你被打斷了。', 'bad'); return; }
  let t = '';
  if (kind === 'ways') {
    const here = [x || P.x, y || P.y], a0 = areaAt(...here);
    const c = AREAS.filter((a) => a !== a0).map((a) => [a[0], a[1], a[2]]).concat((MAPS[mapId()].exits || []).map((e) => [MAPS[e.to].name, e.x, e.y, e.hours]));
    const near = c.map(([n, ax, ay, eh]) => ({ n, d: ksDirName(ax - here[0], ay - here[1]), h: Math.max(0.5, Math.round((Math.abs(ax - here[0]) + Math.abs(ay - here[1])) * 2 / 30) / 2) + (eh || 0) })).sort((p, q) => p.h - q.h).slice(0, 3);
    t = '石頭上刻的箭頭：' + near.map((o) => `${o.d}・${o.n} 約 ${o.h} 小時`).join('；') + '。';
  } else if (kind === 'read') { t = '碑面被人刮過，里數看不清。碑腳壓著一張發黃的告示。'; loreAdd('c_warlord', '看碑'); }
  else if (kind === 'tracks') {
    const w = S.tide;
    t = tideOn() ? '蹄痕新鮮，一層踩著一層，全往灰窯鎮的方向去。獸潮已經到了。' : `蹄痕一層疊一層，都往東。照痕跡的新舊看，下一波大概 ${w && !w.end ? Math.max(1, w.next - day()) : '—'} 天後。`;
  } else if (kind === 'mist') { t = '霧牆就在一步之外，紅得發暗。看久了，耳朵裡有細細的雞啼。'; corruptAdd(2, '看霧牆'); loreAdd('c_mist', '看霧牆'); }
  log(t, kind === 'mist' || (kind === 'tracks' && tideOn()) ? 'bad' : '');
  UI.info(KS_LOOK_TXT[kind][0], t); UI.refresh();
}
for (const [o, kind] of [['ST_ARROW', 'ways'], ['ST_STELE', 'read'], ['ST_STAKE', 'tracks'], ['ST_MISTPOST', 'mist']]) Object.assign(ODEF[O[o]], {
  use(x, y) { ksLook(kind, 0, x, y); },
  hint() { return { how: '撞上去', act: { ways: '看石', read: '看碑', tracks: '看蹄痕', mist: '看霧牆' }[kind], t: '半小時', st: KS_LOOK_TXT[kind][1], off: false }; }
});
// 腐骨沼的量水標竿（map_fuzhao.js）：改成半小時、進度圈，看完照原本的寫
{ const u0 = ODEF[O.POLE].use, h0 = ODEF[O.POLE].hint;
  ODEF[O.POLE].use = function (x, y, k) { actRing(30, '看標竿', () => { if (passTime(30, { fat: 1 })) u0.call(this, x, y, k); else if (!S.over && !S.arrest) log('你被打斷了。', 'bad'); }); };
  ODEF[O.POLE].hint = function (...a) { const h = h0.apply(this, a); return Object.assign(h, { t: '半小時', st: h.st || KS_LOOK_TXT.pole[1] }); };
}
// 採集小點：每期（每天或每 N 天）照上限採
const ksPer = (pt) => pt[3] ? Math.floor(day() / pt[3]) : day();
function ksUsed(i, j) { const r = (S.sites && S.sites.pk[KS_PICKS[i].id] || [])[j]; return r && r.p === ksPer(KS_PICKS[i].pts[j]) ? r.n : 0; }
const ksLeft = (i) => KS_PICKS[i].pts.reduce((a, pt, j) => a + Math.max(0, pt[2] - ksUsed(i, j)), 0);
// 採光了的小點什麼時候補（S.t 的分鐘）：下一期的第一天 0 點（V2-UB 顯示用，規則照 ksPer）
const ksNextAt = (i) => Math.min(...KS_PICKS[i].pts.map((pt) => ((pt[3] ? (Math.floor(day() / pt[3]) + 1) * pt[3] : day() + 1) - 1) * 1440));
function ksPick(i, go) {
  const pk = KS_PICKS[i], j = pk.pts.findIndex((pt, jj) => ksUsed(i, jj) < pt[2]);
  if (j < 0) return log(pk.pts[0][3] ? `${pk.n}已經被翻過了，要過一陣子才有。` : `${pk.n}今天採過了，明天再來。`);
  if (S.over || S.arrest) return;
  if (dangerNear()) return log('附近有敵人，沒辦法專心。', 'bad');
  const [kind, what] = pk.pts[j], track = kind === 'track', h = track ? 1 : gatherHours(kind === 'ore' ? 'ore' : 'herb');
  if (!go) return actRing(h * 60, track ? '追蹤' : kind === 'ore' ? '挖' : '採集', () => ksPick(i, 1), { anim: kind === 'ore' ? 'mine' : '' });
  if (!passTime(h * 60, { fat: (track ? 3 : gatherFat(kind)) / h })) { if (!S.over && !S.arrest) log('你被打斷了。', 'bad'); return; }
  const X = ksX(), r = X.pk[pk.id] || (X.pk[pk.id] = []), per = ksPer(pk.pts[j]); if (!r[j] || r[j].p !== per) r[j] = { p: per, n: 0 }; r[j].n++;
  if (track) {
    gainProf('zong', 5, 30);
    const e = spawnFoe(what, P.x, P.y); placeNear(e, P.x + 2, P.y + 1); alertFoe(e, false);
    log(`你順著${pk.n}追了一陣——${FOE[what].name}就在前面！`, 'bad'); UI.stopAuto();
  } else gatherYield({ item: what, kind: kind === 'ore' ? 'ore' : 'herb', n: 1 });
  ksSync(); UI.refresh();
}
Object.assign(ODEF[O.ST_PICK], {
  use(x, y) { const i = ksPickAt(x, y); if (i >= 0) ksPick(i); },
  hint(k, x, y) {
    const i = ksPickAt(x, y); if (i < 0) return null; const pk = KS_PICKS[i], n = ksLeft(i), t = pk.pts.find((pt) => pt[0] !== 'track');
    return { how: '撞上去', act: (t ? (t[0] === 'ore' ? '挖' : '採') : '追') + pk.n, t: pk.pts.some((pt) => pt[0] === 'ore') ? '2 小時' : pk.pts[0][0] === 'track' ? '1 小時' : '半小時', st: n ? `還有 ${n} 份${pk.pts[0][3] ? `（每 ${pk.pts[0][3]} 天補一次）` : '（每天補）'}` : '採過了・' + regrowWord(ksNextAt(i)), off: !n };
  }
});
{ const CG0 = canGather; canGather = function (k) { return OB[k] === O.ST_PICK ? ksPickAt(k % MW, (k / MW) | 0) >= 0 && ksLeft(ksPickAt(k % MW, (k / MW) | 0)) > 0 : CG0(k); }; }
// 小祠的石龕、香爐：上香、討香（祠婆在旁邊才給）
function ksShrine(x, y) {
  const cp = S.ents.find((e) => e.ksid === 'ks_cipo' && !e.dead && mdist(e, P) <= 6);
  headOpen({ kind: 'obj', at: [x, y], title: '岔口小祠', text: '疊石砌的小龕，裡面供著一尊看不清臉的山神。龕前的香爐裡插著幾截冷了的香。',
    opts: [{ label: `上香祭祀・${countItem('incense') ? '半小時・線香 ×1' : '身上沒有線香'}`, dis: !countItem('incense'), fn: () => ksPray() },
      { label: cp ? '找祠婆說話' : '祠婆不在', dis: !cp, fn: () => UI.interact(cp) }, { label: '離開', fn: () => {} }] });
}
for (const o of [O.ST_NICHE, O.ST_CENSER]) Object.assign(ODEF[o], { use(x, y) { ksShrine(x, y); }, hint() { return { how: '撞上去', act: '岔口小祠', t: '', st: '上香、討香', off: false }; } });
// 十里亭：石桌那一格歇腳（舊版 GD-20：2 小時、疲累 −20、不收錢；亭子有遮蔽，雨雪天照樣歇）
const KS_NAP = [96, 31];
function ksNap(go) {
  if (!go) return actRing(120, '歇腳', () => ksNap(1));
  const f0 = P.fat; P._away = 1; passTime(120, { sleep: 1, safe: 1 }); P._away = 0; if (S.over) return;
  P.fat = Math.max(0, f0 - 20); log('你在十里亭的石凳上歇了兩個小時。亭子底下風雨不侵。疲累 −20。', 'good'); UI.float(P.x, P.y, '疲累 −20', '#8fd07f'); UI.refresh();
}
{ const IO0 = interactObj; interactObj = function (x, y) { if (mapId() === 'guandao' && x === KS_NAP[0] && y === KS_NAP[1]) return ksNap(); return IO0(x, y); }; }
// 露宿的遮蔽（舊版 sites_data.js 的 shelter：YK-11、YK-12 坑道，GD-20 涼亭）：坑道口旁一格、十里亭四根柱子圍起來的那塊
const KS_TING = [94, 29, 98, 33];
SHELTER_AT.push((x, y) => {
  const B = ksHere(); if (!B) return '';
  if (mapId() === 'guandao' && x >= KS_TING[0] && x <= KS_TING[2] && y >= KS_TING[1] && y <= KS_TING[3]) return '十里亭';
  return B.picks.some(([a, b, i]) => ['YK-11', 'YK-12'].includes(KS_PICKS[i].id) && Math.max(Math.abs(a - x), Math.abs(b - y)) <= 1) ? '坑道口' : '';
});
{ const OH0 = objHint; objHint = function (k) { if (mapId() === 'guandao' && k === K(...KS_NAP)) return { how: '撞上去', act: '在十里亭歇腳', t: '2 小時', st: '疲累 −20・不收錢・有遮蔽', off: false }; return OH0(k); }; }

/* ---------- 畫：地上的棚影（畫進地表）、草簷、炊煙、香煙、做事的手勢 ---------- */
{ const RG0 = renderGround; renderGround = function () {
  RG0(); const B = ksHere(); if (!B || !GROUND || !GROUND[0] || GROUND[0]._ks) return;
  for (const c of GROUND) { const g = c.getContext('2d'); c._ks = 1;
    for (const [x0, y0, x1, y1] of B.sheds) {
      const px = x0 * 16, py = y0 * 16, w = (x1 - x0 + 1) * 16, h = (y1 - y0 + 1) * 16;
      R(g, 'rgba(30,22,16,.30)', px + 2, py + 4, w - 4, h - 4); R(g, 'rgba(30,22,16,.14)', px + 6, py + h, w - 4, 5);   // 草頂的影子（往東南斜一點）
      for (let i = 0; i < w * h / 40; i++) { const sx = px + 4 + h2(i, x0, 831) * (w - 8), sy = py + 4 + h2(i, y0, 832) * (h - 8); R(g, h2(i, 1, 833) < .5 ? '#a8925a' : '#7a6a3e', sx | 0, sy | 0, 2, 1); }   // 地上的碎草
    }
  }
}; }
const KS_WORK = {
  sort: (g, x, y, t, f) => { R(g, '#6aa04a', x + (f ? 12 : 2), y + 8 + ((t / 300) | 0) % 3, 2, 1); R(g, '#a89058', x + (f ? 13 : 1), y + 10, 1, 1); },
  fan: (g, x, y, t, f) => { const a = ((t / 180) | 0) % 2; R(g, '#d8c8a0', x + (f ? 13 : 0), y + 6 + a, 3, 3); },
  hammer: (g, x, y, t, f) => { const up = ((t / 260) | 0) % 2; R(g, '#5a3a22', x + (f ? 13 : 2), y + (up ? 2 : 6), 1, 5); R(g, '#8a8a94', x + (f ? 12 : 1), y + (up ? 1 : 5), 3, 2); if (!up) R(g, '#ffd84a', x + (f ? 15 : -1), y + 10, 1, 1); },
  sweep: (g, x, y, t, f) => { const a = ((t / 300) | 0) % 2; R(g, '#8a6a3a', x + 3 + a * 2, y + 5, 1, 9); R(g, '#c8b47a', x + 1 + a * 3, y + 13, 5, 2); if (a) R(g, 'rgba(200,190,170,.5)', x - 2, y + 14, 3, 1); },
  scrape: (g, x, y, t, f) => { const a = ((t / 220) | 0) % 3; R(g, '#c8c0b0', x + (f ? 12 : 1), y + 6 + a, 3, 1); if (a === 2) R(g, '#a07850', x + (f ? 14 : 0), y + 11, 1, 1); },
  whittle: (g, x, y, t, f) => { const a = ((t / 250) | 0) % 2; R(g, '#c8a878', x + 5, y + 9, 6, 1); if (a) R(g, '#e8d8b0', x + 11 + ((t / 90) | 0) % 2, y + 12, 1, 1); },
  feed: (g, x, y, t, f) => { const a = ((t / 400) | 0) % 3; if (a < 2) R(g, '#c85a48', x + (f ? 12 : 2), y + 8 - a * 3, 2, 2); },
  stir: (g, x, y, t, f) => { const a = ((t / 200) | 0) % 4; R(g, '#7a5232', x + 6 + [0, 2, 3, 1][a], y + 5, 1, 8); },
  bowl: (g, x, y) => { R(g, OUT, x + 5, y + 9, 6, 3); R(g, '#c8c0b0', x + 6, y + 9, 4, 2); }
};
function ksFx(now, x0, y0, x1, y1, na, ph) {
  const B = ksHere(); if (!B || ph !== 0) return;
  for (const [a, b, c, d] of B.sheds) {   // 草簷：柱子之間一圈半透的草邊
    if (c < x0 - 1 || a > x1 + 1 || d < y0 - 2 || b > y1 + 1) continue;
    const px = a * 16 + 8 - camx, py = b * 16 - 14 - camy, w = (c - a) * 16, h = (d - b) * 16;
    vg.fillStyle = 'rgba(176,150,84,.42)'; vg.fillRect(px, py, w, 5); vg.fillRect(px, py + h, w, 5); vg.fillRect(px - 2, py, 5, h + 5); vg.fillRect(px + w - 3, py, 5, h + 5);
    vg.fillStyle = 'rgba(120,98,50,.5)'; for (let i = 0; i < w; i += 3) { vg.fillRect(px + i, py + 5, 1, 2); vg.fillRect(px + i + 1, py + h + 5, 1, 2); }
  }
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {   // 炊煙、香煙
    const o = OB[K(x, y)]; if (o !== O.ST_STOVE && o !== O.ST_POT && o !== O.ST_CENSER && o !== O.ST_FIRE) continue;
    const cx = x * 16 + 8 - camx, cy = y * 16 - camy + (o === O.ST_CENSER ? 2 : 0), thin = o === O.ST_CENSER;
    for (let i = 0; i < (thin ? 3 : 5); i++) { const t = (now / (thin ? 2600 : 1800) + i / 5) % 1; vg.fillStyle = `rgba(${thin ? '220,214,200' : '200,200,206'},${(thin ? .35 : .3) * (1 - t)})`; vg.fillRect(Math.round(cx + Math.sin(t * 6 + i) * (2 + t * 5) - (thin ? 0 : 2)), Math.round(cy - t * (thin ? 18 : 26)), thin ? 1 : 4 + t * 4, thin ? 2 : 3); }
  }
  for (const e of S.ents) {   // 做事：站在自己的位子附近、沒在走、醒著
    if (!e.ksid || e.dead || e.st === 's' || ANIM.has(e.id) || e.x < x0 || e.x > x1 || e.y < y0 || e.y > y1) continue;
    const d = DEF[e.def], a = anchorOf(d, hour()); if (!d.work || Math.abs(e.x - a[1]) + Math.abs(e.y - a[2]) > Math.max(1, a[3])) continue;
    if (d.face) e.fx = d.face[0] < e.x ? -1 : d.face[0] > e.x ? 1 : e.fx;
    KS_WORK[d.work](vg, e.x * 16 - camx, e.y * 16 - 3 - camy, now + (e._seed || 0) * 50, e.fx > 0);
  }
}
for (const id of ['wild', 'guandao', 'fuzhao', 'nanhuang']) { const M = MAPS[id]; if (!M) continue; const FX0 = M.fx; M.fx = function (...a) { if (FX0) FX0.apply(this, a); ksFx(...a); }; }

/* ---------- 風物頁：路邊的小地方 ---------- */
{ const PH0 = wjPageHTML; wjPageHTML = function () {
  const h = PH0().replace(/：・/g, '：（不收本地貨）・'), X = S.sites;
  const seen = X ? KS_SCENES.filter((s) => X.seen[s.id] !== undefined) : [];
  if (!seen.length) return h;
  const what = { yaonong: '收草、借宿', kuanghu: '收礦、借宿', shrine: '上香、熟面討香', liepeng: '皮肉內丹、夾子、獸腦', xunshou: '全收、夾子；引薦後收籠中獸', tanpu: '鹽、餅、柴、地鋪', zhou: '粗茶、打聽、施粥', gucao: '全收；引薦後收毒材' };
  return h + `<h3 class="ks-h">路邊的小地方</h3><div class="ks-rows">${seen.map((s) => `<div><b>${s.n}</b><small>${MAPS[s.map].name}・上次來：第 ${X.seen[s.id]} 日</small><span>${what[s.id]}${s.bid && ksShut(s.bid) ? '・<em>關門中</em>' : ''}${s.id === 'xunshou' || s.id === 'gucao' ? (ksIntro(s.id) ? '・已引薦' : '・沒人引薦') : ''}</span></div>`).join('')}</div>`;
}; }
document.head.insertAdjacentHTML('beforeend', `<style>
.fac .ks-h { margin: 8px 0 4px; font: 700 14px var(--f-story); }
.fac .ks-rows { display: grid; grid-template-columns: 1fr 1fr; gap: 2px 12px; font-size: 13px; }
.fac .ks-rows small { margin: 0 6px; color: var(--muted); } .fac .ks-rows em { color: #e0806a; font-style: normal; }
</style>`);

/* ---------- 說明 ---------- */
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0();
  p.push(['路邊的小地方', kv([
    ['棚子與小攤', '藥農棚（青霧藥林，收草 ×0.9、借宿 5 兩）、赤石礦戶（只收礦、借宿 5 兩）、棚戶小攤（官道東段，粗鹽、乾餅、柴，地鋪 5 兩）、施粥棚（驛站南，粗茶 1 兩、打聽、施捨一碗）'],
    ['十里亭', '撞石桌歇腳 2 小時、疲累 −20、不收錢；亭子底下下雨也淋不著，大雨大雪在這裡露宿不算沒遮蔽。舊坑道口旁一格也一樣'],
    ['五種「看」', '各半小時：看石（附近三處的方向與時數）、看碑（一條見聞）、看蹄痕（下一波獸潮）、看霧牆（侵蝕 +2）、看標竿（今天腐骨沼的路險 ×0.9）'],
    ['岔口小祠', '線香上香；跟小祠混成熟面，祠婆每天給一炷香。祠前的木牌有人託找東西'],
    ['獵棚與馴獸棚', `枯骨獸徑。獵棚收皮肉內丹（本地貨每天收 ${ksCapOf('liepeng_0')} 兩為止）、賣夾子與獸腦；馴獸棚全收、夾子 10 兩。兩邊此消彼長：一邊好感升，另一邊降`],
    ['引薦', '馴獸棚收籠中獸（36／54／160，一天兩頭）要引薦：黑攤成交三次、黑水聲望 10、或幫合獸門套過活獸。沼蠱草棚要在水寨請酒打聽〈沼蠱師〉'],
    ['本地委託', '藥農棚、獵棚、馴獸棚、沼蠱草棚、小祠門口都有木牌；獵棚多了「獵」與「守一夜」（跟獵頭說，守到後半夜打退一波）'],
    ['熟面', '跟分店混成熟面（好感）以後，每天頭一次跟店主買賣，他會從底下多拿出一樣：' + Object.keys(WJ_SHOP).filter((b) => ksExtra(b) && ITEMS[ksExtra(b)[0]]).map((b) => SHOPS[b].n + ITEMS[ksExtra(b)[0]].n).join('、')],
    ['出事不管', '勒索藥農沒人管：藥農棚的本地貨 ×0.9。獸群夜襲沒人管：獵棚關門修柵欄'],
    ['採集小點', '十一處，每處每天 1–2 份；神骨堆十五天才補一次；狼跡、蛭水窪是追蹤，追到就打']])]);
  return p;
}; }
HELP_CAT['路邊的小地方'] = 1;
// 小地點的棚子邊上不給生火露宿、下夾子（camp.js 的 campBan）：要歇就跟主人借宿
{ const CB0 = campBan; campBan = function (x, y) {
  const m = mapId(), sc = KS_SCENES.find((s) => s.map === m && x >= s.box[0] && x <= s.box[2] && y >= s.box[1] && y <= s.box[3]);
  return sc ? `這是${sc.n}的地方，不好在這裡生火紮營。要歇就跟主人借宿。` : CB0(x, y);
}; }
