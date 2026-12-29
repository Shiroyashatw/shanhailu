'use strict';
/* V2-8A 市集：市況（四級）、攤販、行商、外地客商、逛街的人。地點由各鎮的地圖給：MAPS[圖].town.market = { rect, slots: [[x, y, lv, tag]…], spots: [[x, y]…], night: [索引…] }
 * （docs/specs/batch48/README.md「市集的介面」）；沒有 market 的鎮這支檔什麼都不做，臨時小攤照 towns.js 的 TW_STALL。
 * 市況 xaTier(鎮)：1 冷清、2 平常、3 熱鬧、4 鼎盛。灰窯、渡陰、鎮西看城況的繁榮 P（towns.js）；鎮北、鎮東、鎮南這裡自己記一個 v（S.xam.p），每天清晨往基準回一點。
 * 誰擺哪一攤由「鎮＋旬＋日」定死（xamPlan）：一旬裡同一個攤主守同一個位子，偶爾請一天假、換個同行來顧。
 * 臨時的人（e.xam）存檔不留，回到圖上照時辰重新生。攤子是真的店：SHOPS、DEF 的代號 xam_<鎮>_<貨><0|1>，用到才登記；貨每天補一次（S.xam.sd 記哪天補的）。
 * 存檔 S.xam = { lv: {鎮: 上次看到的市況}, p: {鎮: { v, d }}, push: {鎮: { d, n }}, pu: {鎮: n}, sd: {店: 日}, out: {攤主: 日}, bd: {鎮: 告示上的那一句} }，用到才建。 */

Object.assign(ITEMS, {
  xam_bing: { n: '芝麻燒餅', t: 'food', v: 3, w: 0, sat: 20, ic: 'xam_bing', desc: '爐壁上剛鏟下來的，咬一口掉一身芝麻。' },
  xam_mian: { n: '熱湯麵', t: 'food', v: 5, w: 1, sat: 32, ic: 'xam_mian', desc: '骨頭熬的湯，臥一顆蛋，撒一把蔥。' },
  xam_hulu: { n: '糖葫蘆', t: 'food', v: 2, w: 0, sat: 8, gift: 4, ic: 'xam_hulu', desc: '山楂裹糖，外頭脆，裡頭酸。' },
  xam_chuan: { n: '羊肉串', t: 'food', v: 5, w: 0, sat: 24, ic: 'xam_chuan', desc: '炭火烤得滋滋響，油滴下去冒一股煙。' },
  xam_guofu: { n: '什錦果脯', t: 'food', v: 3, w: 0, sat: 14, ic: 'xam_guofu', desc: '杏、李、桃曬乾了拌糖，路上解饞。' },
  xam_fengche: { n: '紙風車', t: 'goods', v: 3, w: 0, gift: 5, ic: 'xam_fengche', desc: '四色的紙葉，風一來就轉。' },
  xam_bolang: { n: '撥浪鼓', t: 'goods', v: 4, w: 0, gift: 6, ic: 'xam_bolang', desc: '搖起來咚咚響，哄孩子的。' },
  xam_hebao: { n: '花布荷包', t: 'goods', v: 7, w: 0, gift: 8, ic: 'xam_hebao', desc: '繡一朵小花，裡面塞了香草。' }
});

const xamS = () => S.xam || (S.xam = { lv: {}, p: {}, push: {}, pu: {}, sd: {}, out: {} });

/* ---------- 市況 ---------- */
const XAM_TH = [40, 60, 65], XAM_HYS = 2;   // 平常、熱鬧、鼎盛的門檻；掉下來要多掉 2 才算（不然每天在門檻上跳）
const XAM_LV = ['', '冷清', '平常', '熱鬧', '鼎盛'];
// 沒有城況的三個鎮：base 平日、ssn 春夏秋冬加減、bad 當地出事時加減（revt.js 的事）
const XAM_P = {
  zhenbei: { base: 50, ssn: [0, 8, 2, -8], bad: { bsx_grain: -40, bsx_wall: -22 } },
  zhendong: { base: 55, ssn: [5, -2, 6, -4], bad: { dsx_flood: -38 } },
  zhennan: { base: 60, ssn: [0, -4, 2, 5], bad: { nsb_pirate: -45, nsb_search: -22 } }
};
const XAM_BACK = .1, XAM_BACK_BAD = .25, XAM_FEST = 15;   // 一天往目標走幾成；當地出事時走得快；過節（當天與前後一天）的加成
const XAM_CAP = 1.5, XAM_TRADE = .5, XAM_QUEST = .5;      // 玩家一天最多推多少；買賣每 100 兩、交一件委託各推多少
const xamMap = (id) => TW_MAP[id] || id;
function xamFest(map, d) {
  const SD0 = SHL_DATA.TIME.SEASON_DAYS, Y = SD0 * 4, y = (d - 1) % Y;
  return FEST_EXTRA.some(F => { if (F.map !== map || !F.at) return false; const k = (y - (F.at[0] * SD0 + F.at[1] - 1) + 1 + Y) % Y; return k <= (F.days || 1) + 1; });
}
function xamStep(id, L, d) {
  const D = XAM_P[id], ev = revtAt(MAPS[id].region, d), bad = (ev && D.bad[ev.id]) || 0;
  const to = D.base + D.ssn[SHL_TIME.seasonOf((d - 1) * 1440)] + bad + (xamFest(id, d) ? XAM_FEST : 0), pu = xamS().pu[id] || 0;
  L.v = r2(clamp(L.v + (to - L.v) * (bad ? XAM_BACK_BAD : XAM_BACK) + Math.floor(wr('xam-' + id, d, 0) * 3) - 1 + pu, 15, 85)); xamS().pu[id] = 0;
}
function xamP(id) {
  if (!XAM_P[id]) return twOf(id).P;
  const L = xamS().p[id] || (xamS().p[id] = { v: XAM_P[id].base, d: day() });
  for (let n = 0; L.d < day() && n < 60; n++) xamStep(id, L, ++L.d);
  L.d = Math.max(L.d, day()); return L.v;
}
function xaTier(id) {
  const p = xamP(id), was = xamS().lv[id];
  return 1 + XAM_TH.filter((th, i) => p >= th - (was > i + 1 ? XAM_HYS : 0)).length;
}
// 玩家的買賣、交委託：城況的鎮走 twShift（隔天日結時算進去），其餘記在 pu
function xamPush(id, n) {
  if (!XAM_P[id] && !TW_IDS.includes(id)) return;
  const L = xamS().push[id], q = L && L.d === day() ? L : (xamS().push[id] = { d: day(), n: 0 }), k = Math.min(n, XAM_CAP - q.n); if (k <= 0) return;
  q.n += k; if (XAM_P[id]) xamS().pu[id] = (xamS().pu[id] || 0) + k; else twShift('P', k, id);
}
const xamDeal = (g) => { const T = townHere(); if (g > 0 && T) xamPush(T.id, g / 100 * XAM_TRADE); };
{ const B0 = buy, S0 = sell;
  buy = function () { const g = P.gold, r = B0.apply(this, arguments); xamDeal(g - P.gold); return r; };
  sell = function () { const g = P.gold, r = S0.apply(this, arguments); xamDeal(P.gold - g); return r; }; }
{ const Q0 = questClaim; questClaim = function (q) { const was = q.status, r = Q0.apply(this, arguments); if (was !== 'claimed' && q.status === 'claimed') xamPush(qTown(q), XAM_QUEST); return r; }; }

/* ---------- 十六種攤 ---------- */
// n 攤名、v 攤主的稱呼（後面接老／阿＋姓）、tag 哪一類的位子、g 平常的貨、buys 收什麼（照 SHOPS；'food'＝收吃的）、L 兩個攤主的樣子、s 四句吆喝（一人兩句）
const xamLk = (o) => Object.assign({ hair: '#2e2620', skin: 1, pants: '#3a3430' }, o);
const XAM = {
  bing: { n: '餅攤', v: '賣餅', tag: 'food', buys: 'food', g: ['xam_bing', 'bread', 'r_ck_corn', 'r_ck_sp', 'fs_niangao'], L: [{ head: 'kerchief', hat: '#e8dcc0', body: 'apron', cloth: '#c07a3a' }, { head: 'bun', skin: 0, body: 'apron', cloth: '#b85a4a', hand: 'fan' }],
    s: ['剛出爐的燒餅，燙嘴！', '芝麻撒得多，不香不要錢。', '麵是今早揉的。', '帶兩個上路，頂餓。'] },
  mian: { n: '湯麵攤', v: '煮麵', tag: 'food', buys: 'food', g: ['xam_mian', 'r_ck_ginger', 'r_ck_mush', 'se_douhua', 'r_ck_nangua'], L: [{ head: 'band', hat: '#c8d0dc', body: 'apron', cloth: '#4a6a8a', hand: 'ladle' }, { head: 'kerchief', hat: '#8a4a5a', skin: 0, body: 'apron', cloth: '#7a8a5a', hand: 'ladle' }],
    s: ['熱湯麵，加蛋不加價！', '湯是大骨熬的，喝完再添。', '坐，先喝口湯暖暖。', '蔥花自己抓，別客氣。'] },
  tang: { n: '糖食攤', v: '糖人', tag: 'food', buys: 'food', g: ['se_candy', 'xam_hulu', 'honey', 'fs_niangao', 'fs_cake'], L: [{ head: 'topknot', body: 'short', cloth: '#c8503a', trim: '#f0d8a0' }, { head: 'braid', skin: 0, body: 'dress', cloth: '#d8788a' }],
    s: ['吹糖人！要龍要虎都有。', '糖葫蘆，又酸又甜！', '看好了，一口氣吹成。', '小的二兩，大的照樣二兩。'] },
  kao: { n: '烤串攤', v: '烤串', tag: 'food', buys: 'food', g: ['xam_chuan', 'se_skewer', 'dry_jerky', 'r_ck_xun', 'egg'], L: [{ head: 'band', hat: '#b83a2e', skin: 2, body: 'vest', cloth: '#7a4a32', hand: 'fan' }, { head: 'turban', skin: 2, body: 'vest', cloth: '#5a6a4a' }],
    s: ['炭火正旺，現烤現拿！', '多撒辣子還是少撒？', '油滴下去那一聲，聽見沒？', '三串起賣，五串划算。'] },
  guo: { n: '果子攤', v: '賣果', tag: 'food', buys: 'food', g: ['berry', 'xam_guofu', 'sweet_potato', 'corn'], L: [{ head: 'douli', body: 'short', cloth: '#7a9a4a', hand: 'basket' }, { head: 'bun', skin: 0, body: 'skirt', cloth: '#d89a4a', pants: '#8a5a3a', hand: 'basket' }],
    s: ['果子甜，不甜包退！', '挑大的拿，都是今早摘的。', '酸的在左，甜的在右。', '嚐一顆再買。'] },
  yu: { n: '魚攤', v: '賣魚', tag: 'fresh', buys: 'fish', g: ['river_fish', 'fish_small', 'dry_fish', 'dry_salted'], L: [{ head: 'douli', skin: 2, body: 'vest', cloth: '#4a7a9a', hand: 'rod' }, { head: 'kerchief', hat: '#5a7a8a', skin: 2, body: 'apron', cloth: '#4a6a7a', hand: 'rod' }],
    s: ['魚還在跳，你看你看！', '要清燉的還是要曬乾的？', '天沒亮就下網了。', '手別伸進盆裡，會咬人。'] },
  rou: { n: '肉攤', v: '賣肉', tag: 'fresh', buys: 'meat', g: ['meat', 'dry_larou', 'smoked', 'egg'], L: [{ head: 'beard', skin: 2, body: 'apron', cloth: '#a8483a' }, { head: 'bald', skin: 1, body: 'apron', cloth: '#8a4a3a' }],
    s: ['肥瘦各半，今天的好肉！', '臘肉掛了一冬，香得很。', '要幾斤？我這刀準。', '骨頭白送，回去熬湯。'] },
  cai: { n: '菜攤', v: '賣菜', tag: 'fresh', buys: 'veg', g: ['ye_cai', 'radish', 'cabbage', 'scallion', 'yam', 'chili', 'pumpkin'], L: [{ head: 'kerchief', hat: '#6a8a4a', body: 'short', cloth: '#8a9a5a', hand: 'basket' }, { head: 'braid', skin: 1, body: 'dress', cloth: '#6a9a5a', hand: 'hoe' }],
    s: ['露水還沒乾的菜！', '蘿蔔賽人參，來兩條。', '自家田裡種的，沒兌水。', '買菜送蔥，老規矩。'] },
  bu: { n: '布攤', v: '賣布', tag: 'goods', buys: 'none', g: ['xam_hebao', 'cap', 'gloves', 'cotton', 'wn_strip'], L: [{ head: 'cap', body: 'gown', cloth: '#5a6aa0' }, { head: 'bun', skin: 0, body: 'dress', cloth: '#a05a8a' }],
    s: ['新到的花色，摸摸看！', '這塊做衣裳，那塊做被面。', '荷包是我自己繡的。', '尺頭足，不短你一寸。'] },
  tao: { n: '陶攤', v: '賣罐', tag: 'goods', buys: 'none', g: ['se_jar', 'xj_bowl', 'pot_walk', 'bxn_jar', 'waterskin'], L: [{ head: 'band', hat: '#8a6a4a', body: 'short', cloth: '#a8683f', dirty: 1 }, { head: 'kerchief', hat: '#b87a4a', skin: 1, body: 'apron', cloth: '#6a5a5a', hand: 'bowl' }],
    s: ['敲敲看，聲音脆的才是好罐！', '輕拿輕放，碎了算你的。', '這一窯燒得最勻。', '裝酒裝醬都不漏。'] },
  zhu: { n: '竹編攤', v: '編竹', tag: 'goods', buys: 'none', g: ['hat', 'straw', 'xam_fengche', 'xam_bolang', 'rod_bamboo'], L: [{ head: 'douli', body: 'vest', cloth: '#7a8a4a' }, { head: 'topknot', hair: '#8a8478', skin: 1, body: 'short', cloth: '#6a7a6a', hand: 'broom' }],
    s: ['斗笠、籃子、小風車！', '竹子是後山砍的，韌得很。', '編一頂斗笠要半天呢。', '風車拿去，跑起來才轉。'] },
  tie: { n: '鐵器攤', v: '打鐵', tag: 'goods', buys: ['ore'], g: ['shovel', 'hoe', 'hunt_knife', 'wi_whet', 'pig_iron'], L: [{ head: 'band', hat: '#5a4a3a', skin: 2, body: 'apron', cloth: '#4a4a54', hand: 'hammer' }, { head: 'bald', skin: 2, body: 'vest', cloth: '#5a5a64', hand: 'hammer' }],
    s: ['鍋子補好了，下一位！', '這口鐵硬，用十年。', '鋤頭鏟子，下田的都來看。', '敲兩下你聽，沒雜音。'] },
  yao: { n: '藥材攤', v: '賣藥', tag: 'goods', buys: ['herb'], g: ['herb_zx', 'mint', 'ginger', 'che_qian', 'antidote', 's3_xionghuang'], L: [{ head: 'topknot', hair: '#a8a49c', body: 'gown', cloth: '#5a7a4a', waist: 'gourd', hand: 'cane' }, { head: 'bun', skin: 1, body: 'gown', cloth: '#7a8a6a', hand: 'bowl' }],
    s: ['山上採的，曬足三天。', '哪裡不舒服？先說來聽聽。', '薑和薄荷，家裡常備。', '藥不能亂吃，問清楚再買。'] },
  shu: { n: '舊書攤', v: '賣書', tag: 'goods', buys: 'none', g: ['ink', 'huangzhi', 'bk_peng_jia', 'bk_ying_yu', 'fs_candle'], L: [{ head: 'topknot', body: 'gown', cloth: '#5a6a8a', hand: 'book' }, { head: 'cap', hair: '#8a8478', body: 'gown', cloth: '#6a5a4a', hand: 'fan' }],
    s: ['舊書不貴，字一個沒少。', '翻可以，別沾口水。', '這本缺了末頁，結局我講給你聽。', '紙墨都有，寫信也代筆。'] },
  pi: { n: '皮貨攤', v: '皮貨', tag: 'goods', buys: ['beast', 'bark'], g: ['hide', 'leather_t', 'bark', 'belt', 'boots'], L: [{ head: 'furcap', skin: 2, body: 'leather', cloth: '#6a4a2a' }, { head: 'pony', skin: 2, body: 'leather', cloth: '#7a5a3a' }],
    s: ['摸摸這毛，密不透風！', '獵戶送來的，我親手鞣。', '有好皮子也收，價錢好說。', '一張皮縫一雙靴，穿三年。'] },
  yan: { n: '鹽香攤', v: '賣鹽', tag: 'goods', buys: 'none', g: ['salt', 'jiang', 'veg_oil', 'chili', 'wine'], L: [{ head: 'turban', skin: 2, body: 'short', cloth: '#c8a878', hand: 'abacus' }, { head: 'veil', hat: '#8a5a6a', skin: 1, body: 'dress', cloth: '#a87a4a' }],
    s: ['鹽白、醬香、油清！', '一撮下鍋，整條街都聞得到。', '秤桿翹得高，你看仔細。', '少買一點也行，用完再來。'] }
};
// 各鎮的當家攤（先佔一級的位子）與當地才有的貨
const XAM_TOWN = {
  huiyao: { sh: 'hy', best: ['tao', 'bing', 'cai', 'kao', 'tie'], g: { bing: ['r_xsa_kengbing'], kao: ['r_xsa_xunrou'], rou: ['xsa_boar'], yu: ['fish_carp'], yan: ['tea'], zhu: ['straw'] } },
  duyin: { sh: 'dy', best: ['mian', 'pi', 'bu', 'rou', 'yan'], g: { mian: ['xsb_chaomian', 'xsb_jiu'], guo: ['xsb_gua'], yu: ['xsb_sao', 'fish_silver'], yao: ['xsb_xuncao'], yan: ['tea', 'honey'], cai: ['xsb_jue'], pi: ['smoked'] }, no: ['salt'] },
  zhenxi: { sh: 'zx', best: ['bing', 'pi', 'yan', 'kao', 'bu'], g: { bing: ['xsb_subing'], mian: ['r_xsb_maifan'], kao: ['fl_jerky'], guo: ['xsb_gua'], yu: ['xsb_shiban'], rou: ['s3_bird'], yao: ['zhang_ai', 'fl_sachet'], pi: ['sinew'], cai: ['xsb_jue'] } },
  zhenbei: { sh: 'zb', best: ['mian', 'yu', 'pi', 'rou', 'bu'], g: { bing: ['zb_zhuan', 'bsx_bing'], mian: ['bsx_tang', 'r_bsx_meizhou'], guo: ['zb_li', 'bsx_mei'], yu: ['dh_zun', 'dh_dongyu', 'bsx_hua'], rou: ['bsx_langrou'], pi: ['dh_pelt', 'dh_boots'], cai: ['bsx_jiucai', 'bsx_rong'], yao: ['snow_herb'], yan: ['zb_jiu'] } },
  zhendong: { sh: 'zd', best: ['shu', 'zhu', 'cai', 'guo', 'tao'], g: { bing: ['zd_tuan', 'ds_cake'], mian: ['r_dsx_chafan'], guo: ['dsx_shen'], yu: ['dsx_zhuxi', 'dsx_zhen'], rou: ['dsx_qiurou'], cai: ['dsx_sun', 'dsx_jiao', 'dsx_xun'], bu: ['fsg_silk'], tao: ['zd_ci'], shu: ['fsg_paper', 'zd_tuo'], yao: ['ds_herb'], yan: ['zd_cha', 'zd_mi'] } },
  zhennan: { sh: 'zn', best: ['guo', 'tie', 'yan', 'kao', 'tang'], g: { bing: ['yzu_cake', 'r_nsb_fan'], mian: ['nsb_yuanxiao', 'r_nsa_liangfen'], tang: ['zn_candy'], kao: ['zn_chuan', 'nsb_xiabing'], guo: ['nsb_jiao', 'nsb_cane', 'hwx_orange'], yu: ['nsb_oyster', 'nsb_banyu', 'zy_scallop'], rou: ['nsa_goose'], cai: ['nsb_haicai', 'nsa_rzsun'], zhu: ['zn_lantern', 'nsb_huadeng'], tie: ['zn_mirror'], yao: ['nsa_baigao'], yan: ['nsb_jiang', 'nsa_huojiao', 'zy_salt'] } }
};
const XAM_SUR = '趙孫李周吳鄭王馮陳衛蔣沈韓楊朱秦許何呂張孔曹嚴華金魏陶姜謝鄒柏竇章蘇潘葛范彭魯韋馬苗方袁柳史唐薛雷賀湯羅'.split('');
// 挑擔行商賣外地貨（避開本區自己產的）；客商帶平常難買到的
const XAM_FAR = { bei: ['zb_li', 'zb_jiu', 'dh_dongyu', 'dh_boots', 'bsx_rong'], dong: ['zd_cha', 'zd_tuan', 'ds_xiang', 'fsg_tea', 'fsg_paper', 'zd_ci'], nan: ['zn_candy', 'zy_scallop', 'zy_salt', 'nsa_huojiao', 'zn_lantern', 'nsa_suncake'], xi: ['tea', 'smoked', 'xsb_subing', 'fl_sachet', 'xj_bowl'], hai: ['hwx_kelp', 'hwx_flyfish', 'qg_cake', 'hs2_dried'] };
const XAM_SIDE = { huiyao: 'xi', duyin: 'xi', zhenxi: 'xi', zhenbei: 'bei', zhendong: 'dong', zhennan: 'nan' };
const XAM_RARE = ['yzu_cloth', 'nsa_fur', 'hwx_toybird', 'kl_jadebit', 'dsx_tuancha', 'sw3_honey', 'sw3_pelt', 'hyn_stone', 'silver_sand', 'qg_bird', 'nsa_pearl', 'hwx_mirror', 'klx_lamp', 'ex_po', 'qg_lamp'];
// 逛街的人：各有樣子與話；最後一個是孩子（只逛，不買賣）
const XAM_WALK = [
  ['提籃大嬸', { head: 'bun', body: 'skirt', cloth: '#a86a5a', pants: '#5a4a6a', hand: 'basket' }, ['這把菜昨天才賣一兩。', '家裡等著下鍋呢，快些。']],
  ['逛街書生', { head: 'topknot', skin: 0, body: 'gown', cloth: '#7a9ab8', hand: 'fan' }, ['書攤在哪邊來著？', '錢帶少了，先看看。']],
  ['辦貨的', { head: 'cap', body: 'gown', cloth: '#6a5a8a', hand: 'abacus' }, ['這個價，我得再算算。', '一次要十個，便宜點？']],
  ['挑水漢子', { head: 'bald', skin: 2, body: 'vest', cloth: '#8a7a5a', back: 'pole' }, ['讓一讓，水要灑了。', '歇口氣，聞聞餅香。']],
  ['愛俏姑娘', { head: 'braid', skin: 0, body: 'dress', cloth: '#e08aa0' }, ['這花色襯不襯我？', '荷包要那個繡花的。']],
  ['拄杖老伯', { head: 'beard', hair: '#d8d4cc', body: 'robe', cloth: '#7a7a6a', trim: '#5a5a4a', hand: 'cane' }, ['我年輕時，這裡只有兩攤。', '走不動了，坐坐看看。']],
  ['下工的', { head: 'kerchief', hat: '#8a6a4a', skin: 2, body: 'short', cloth: '#6a5a4a', dirty: 1 }, ['領了工錢，先吃碗麵。', '今天肉怎麼賣？']],
  ['外鄉人', { head: 'douli', body: 'cloak', cloth: '#5a6a5a', trim: '#8a7a5a', back: 'bundle' }, ['頭一回來，挺熱鬧。', '住店往哪邊走？']],
  ['嚐鮮的', { head: 'topknot', skin: 1, body: 'silk', cloth: '#c89a4a' }, ['這家我吃過，那家沒有。', '再來一串，少放辣。']],
  ['抱布大娘', { head: 'kerchief', hat: '#a85a6a', skin: 1, body: 'dress', cloth: '#5a8a8a' }, ['扯三尺布，給老頭子做褲子。', '線也要，青的。']],
  ['獵戶', { head: 'furcap', skin: 2, body: 'leather', cloth: '#6a4a2a', back: 'bow' }, ['皮子賣了，換點鹽回去。', '山裡靜慣了，這裡吵。']],
  ['夥計', { head: 'kerchief', hat: '#4a6a8a', skin: 1, body: 'short', cloth: '#8ab07a', pants: '#5a5a4a' }, ['掌櫃要的東西別買錯了。', '還差一樣……是什麼來著？']],
  ['閒逛的', { head: 'short', skin: 1, body: 'tunic', cloth: '#b8783a' }, ['看看不要錢。', '人多，錢袋收好。']],
  ['出家人', { head: 'tonsure', body: 'kasaya', cloth: '#b8783a' }, ['化一碗素麵，善哉。', '市聲也是經聲。']],
  ['逛街的孩子', { head: 'twin', skin: 0, body: 'kid', cloth: '#e0a040', kid: 1 }, ['風車轉起來了！', '我要那個老虎的糖人！']]
];
const XAM_NW = [0, 3, 5, 8, 12];   // 四級各幾個逛街的（熱鬧以上再加一個孩子）
const XAM_HOURS = [7, 19], XAM_NIGHT = 23;

/* ---------- 今天誰擺哪一攤、哪一攤開著 ---------- */
let XAM_PL = null;
// 相鄰的兩攤：同一排七格內，或上下緊挨著
const xamNear = (a, b) => (Math.abs(a[1] - b[1]) <= 2 && Math.abs(a[0] - b[0]) <= 7) || (Math.abs(a[0] - b[0]) <= 3 && Math.abs(a[1] - b[1]) <= 6);
function xamPlan(town, M) {
  const d = day(), per = Math.floor(d / 10), key = [town, d, M.slots.length].join(); if (XAM_PL && XAM_PL.key === key && XAM_PL.m === M) return XAM_PL.v;
  const best = XAM_TOWN[town].best, used = new Set(), v = [];
  const order = M.slots.map((s, i) => i).sort((a, b) => M.slots[a][2] - M.slots[b][2] || a - b);
  for (const i of order) {
    const tag = M.slots[i][3]; let top = null, hi = -1;
    for (const j of [0, 1]) XAM_TYPES.forEach((t, n) => {
      const id = t + j; if (used.has(id) || (tag !== 'any' && XAM[t].tag !== tag)) return;
      const b = best.indexOf(t), w = wr('xam-plan-' + town, per, i * 40 + n) + (b < 0 ? 0 : 2 - b * .1) + (j ? 0 : 5) + (tag === 'any' && (M.night || []).includes(i) && XAM[t].tag === 'food' ? 3 : 0) - (v.some((q, z) => q && q.slice(0, -1) === t && xamNear(M.slots[z], M.slots[i])) ? 20 : 0); if (w > hi) { hi = w; top = id; }
    });
    if (top) { used.add(top); v[i] = top; }
  }
  // 請假的：一成二的機會，換同行的另一個人來顧
  for (const i of order) { const id = v[i], alt = id && id.slice(0, -1) + '1'; if (id && alt !== id && !used.has(alt) && wr('xam-off-' + town, d, i) < .12) { used.add(alt); v[i] = alt; } }
  XAM_PL = { key, m: M, v }; return v;
}
const xamOut = (def) => { const d = xamS().out[def]; return d !== undefined && day() - d < 10; };   // 出了事的攤主十天不來，位子空著
function xamOpen(town, M, i, tier) {
  const h = hour(), s = M.slots[i]; if (!s || s[2] > (tier || xaTier(town))) return false;
  if (h >= XAM_HOURS[0] && h < XAM_HOURS[1]) return true;
  return h >= XAM_HOURS[1] && h < XAM_NIGHT && (tier || xaTier(town)) >= 3 && (M.night || []).includes(i);
}

/* ---------- 店與人：用到才登記 ---------- */
const xamHas = (id) => !!ITEMS[id];
function xamPrice(town, id) {
  const pre = XAM_TOWN[town].sh + '_', own = [], all = [];
  for (const s in SHOPS) { if (s.startsWith('xam_') || SHOPS[s].fence) continue; for (const r of SHOPS[s].stock || []) if (r[0] === id) (s.startsWith(pre) ? own : all).push(r[2]); }
  if (own.length) return Math.min(...own);   // 跟鎮上的店同價
  if (SHL_DATA.BASES[id] && all.length) return Math.min(...all);
  return Math.max(2, Math.ceil(((SHL_DATA.PRICES[town] || {})[id] || ITEMS[id].v) * 1.5));   // 收價最多是行情 ×1.15，標 1.5 倍就不會壓到「收價不超過買價八成」（trade.js）
}
const XAM_BUYS = { fish: (id) => FISH_SELL.has(id) || XAM.yu.g.includes(id) || Object.values(XAM_TOWN).some(T => (T.g.yu || []).includes(id)), meat: (id) => XAM.rou.g.includes(id) || Object.values(XAM_TOWN).some(T => (T.g.rou || []).includes(id)) || id === 'beast_meat',
  veg: (id) => XAM.cai.g.includes(id) || Object.values(XAM_TOWN).some(T => (T.g.cai || []).includes(id)), food: (id) => ITEMS[id].t === 'food', none: () => false };
const XAM_ONLY = {};   // 每一類收哪些：第一攤開張時算一次，不必每攤把所有物品翻一遍
function xamShop(sh, n, ids, prices, buys, own) {
  const stock = ids.map(([id, k, p]) => [id, k, p]);
  const o = { n, xam: 1, stock, daily: () => S.shops[sh] || [] };   // 貨由 xamStock 照天補，restock 不動它
  if (prices) o.prices = prices;
  if (Array.isArray(buys)) o.buys = buys;
  else if (buys) { o.buys = 'all'; const f = XAM_ONLY[buys] || (XAM_ONLY[buys] = Object.keys(ITEMS).filter(XAM_BUYS[buys])); o.only = [...new Set(f.concat(own))]; }   // 自己賣的那幾樣也收
  SHOPS[sh] = o; SHOP_CASH[sh] = 80;
}
function xamDef(town, slot) {   // slot 'bing0'
  const id = `xam_${town}_${slot}`; if (DEF[id]) return DEF[id];
  const t = slot.slice(0, -1), j = +slot.slice(-1), X = XAM[t], T = XAM_TOWN[town], ti = XAM_TOWNS.indexOf(town);
  const ids = [...new Set((T.g[t] || []).concat(X.g))].filter(x => xamHas(x) && !(T.no || []).includes(x));
  xamShop(id, X.n, ids.map(x => [x, SHL_DATA.BASES[x] || ITEMS[x].v >= 20 ? 1 : 4, xamPrice(town, x)]), SHL_DATA.PRICES[town], X.buys, ids);
  let look = xamLk(X.L[j]);
  if (town === 'zhenbei') look = Object.assign(look, { body: 'furcoat' }, look.head === 'douli' || look.head === 'topknot' || look.head === 'bald' ? { head: 'furcap', hat: '#7a5a3a' } : null);
  if (town === 'zhennan') look = Object.assign(look, { skin: Math.min(3, look.skin + 1) }, look.head === 'cap' || look.head === 'furcap' ? { head: 'douli', hat: '#d6b866' } : null);
  const sur = XAM_SUR[(XAM_TYPES.indexOf(t) * 2 + j + ti * 7) % XAM_SUR.length];
  AFF_GIFT[id] = [ids[0], 1];
  return (DEF[id] = { id, n: X.v + (j ? '阿' : '老') + sur, role: X.n, job: 'trader', temper: ['frank', 'mild', 'stingy', 'alert'][(ti + XAM_TYPES.indexOf(t) + j) % 4], lvl: 2, per: 4, look, lookAsIs: 1, map: xamMap(town), shop: id, pos: [0, 0], sched: [[0, 0, 0, 0]], lines: X.s.slice(j * 2, j * 2 + 2), xam: 1 });
}
function xamWalkDef(town, i) {
  const id = `xam_${town}_w${i}`; if (DEF[id]) return DEF[id];
  const [n, L, lines] = XAM_WALK[i], kid = !!L.kid, look = xamLk(L);
  if (town === 'zhenbei' && !kid && L.body !== 'kasaya') Object.assign(look, { body: 'furcoat' }, i % 2 ? { head: 'furcap', hat: ['#7a5a3a', '#5a5a6a', '#8a6a4a'][i % 3] } : null);
  if (town === 'zhennan') look.skin = Math.min(3, look.skin + 1);
  AFF_GIFT[id] = kid ? GIFT_JOB.kid : GIFT_JOB.drifter;
  return (DEF[id] = { id, n: '看貨的', role: n, job: kid ? 'kid' : 'drifter', temper: FK.TEMPERS[strH(id) % FK.TEMPERS.length], lvl: 1, look, lookAsIs: 1, map: xamMap(town), pos: [0, 0], sched: [[0, 0, 0, 1]], lines, twd: 1, xamw: 30 + i * 3 });
}
function xamHawkDef(town, i) {   // 0–2 挑擔的行商、3 外地客商
  const id = `xam_${town}_h${i}`; if (DEF[id]) return DEF[id];
  const rare = i === 3, side = XAM_SIDE[town], ids = rare ? XAM_RARE.filter(xamHas) : [...new Set(Object.keys(XAM_FAR).filter(k => k !== side).flatMap(k => XAM_FAR[k]))].filter(x => xamHas(x) && !(XAM_TOWN[town].no || []).includes(x));
  xamShop(id, rare ? '客商的箱籠' : '行商的擔子', ids.map(x => [x, rare ? 1 : 3, rare ? Math.max(ITEMS[x].v * 2, 6) : Math.max(xamPrice(town, x), Math.ceil(ITEMS[x].v * 1.8))]), SHL_DATA.PRICES[town], rare ? null : 'none', []);
  const look = xamLk(rare ? { head: 'turban', hat: '#e8c86a', skin: 2, body: 'cloak', cloth: '#8a3a5a', trim: '#e8c86a', back: 'box' } : [{ head: 'douli', body: 'short', cloth: '#6a8a9a', back: 'pole' }, { head: 'band', hat: '#3f8a90', skin: 2, body: 'vest', cloth: '#a87a4a', back: 'pole' }, { head: 'kerchief', hat: '#c8783a', skin: 0, body: 'skirt', cloth: '#7a6a9a', back: 'pole' }][i]);
  AFF_GIFT[id] = [ids[0], 1];
  return (DEF[id] = { id, n: rare ? '外地客商' : ['挑擔的老柴', '賣貨的阿廉', '貨擔三姐'][i], role: rare ? '遠道來的客商' : '走街的行商', job: 'trader', temper: 'frank', lvl: rare ? 4 : 2, per: 4, look, lookAsIs: 1, map: xamMap(town), shop: id, pos: [0, 0], sched: [[0, 0, 0, 0]],
    lines: rare ? ['這幾樣，別處你找不到。', '我只待今天，明早就走。'] : [['外地的貨，走過路過看一眼！', '肩膀都磨出繭了。'], ['挑了三天才挑到這裡。', '數量不多，賣完就走。'], ['針線、乾貨、小吃都有！', '這條街人多，好做生意。']][i], xam: 1, xamw: rare ? 0 : 40 + i * 7 });
}
// 今天的貨：當地的全上，平常的挑幾樣；一天只補一次。貨列第四格是 1 的只有趕集日才擺（market2.js）
function xamStock(sh, slotted) {
  const X = xamS(); if (X.sd[sh] === day() && S.shops[sh]) return;
  const all = SHOPS[sh].stock.filter(q => !q[3]), r = (i) => wr('xam-st-' + sh, day(), i), n = slotted ? 5 : 4;
  const keep = slotted ? Math.min(2, all.length) : 0, rest = all.slice(keep).map((q, i) => [r(i), q]).sort((a, b) => a[0] - b[0]).map(q => q[1]);
  S.shops[sh] = all.slice(0, keep).concat(rest.slice(0, n - keep)).map(([id, k], i) => ({ id, n: k > 1 ? k + Math.floor(r(20 + i) * 4) : 1 }));
  if (S.cash) S.cash[sh] = SHOP_CASH[sh];
  for (const k in X.sd) if (X.sd[k] < day()) delete X.sd[k];
  X.sd[sh] = day();
}
SELL_MULTS.push((e) => (e && DEF[e.def] && DEF[e.def].xam && !Array.isArray(SHOPS[shopOf(e)].buys) ? 1 / 1.15 : 1));   // 攤子收自己那類貨照行情，不加專門店的一成五
// 收了攤、走在回家路上的不做買賣
{ const C0 = canTrade; canTrade = function (e) { if (e && e.xam && e.xam.bye) return '收攤了，明早七點再來。'; return C0(e); }; }
KILL_HOOKS.push((e) => { if (e.xam) xamS().out[e.def] = day(); });

/* ---------- 同步：攤子、攤主、行商、逛街的人（npcSync 每格叫，時間沒動就不做） ---------- */
const xamIs = (e) => !!e.xam;
let XAM_K = {};
const xamMine = (o) => o >= O.XAM_S0 && o <= O.XAM_RACK;
// 位子空著（或已經是攤子）；過節的東西佔著的那天，這一攤就不擺
const xamFree = (M, i) => { const k = K(M.slots[i][0], M.slots[i][1]); return xamMine(OB[k]) || (!OB[k] && !OB[k + 1]); };
function xamPut(M, i, o, v) {
  const [x, y] = M.slots[i], k = K(x, y);
  if (OB[k] === o && OVAR[k] === v) return true;
  if (!xamMine(OB[k])) {
    if (!xamFree(M, i) || (P.y === y && (P.x === x || P.x === x + 1))) return false;   // 你站在上面：等你走開再搭
    OB[k + 1] = O.WIDE; miniPaint(k + 1);
  }
  OB[k] = o; OVAR[k] = v; miniPaint(k);
  for (const a of [0, 1]) { const e = entAt(x + a, y); if (e && e !== P) placeNear(e, x + a, y + 1); }   // 別人站在上面（舊存檔、剛好路過）：挪到攤前
  return true;
}
function xamWx() { const w = SHL_TIME.weatherHere(S.t); return /downpour|blizzard|heavyfog/.test(w) ? .3 : /rain|fog|snow/.test(w) ? .6 : 1; }
function xamWant(town, M, tier) {   // 該在的人：[DEF, x, y, 哪一攤]
  const h = hour(), out = [], pl = xamPlan(town, M);
  M.slots.forEach((s, i) => { if (pl[i] && xamFree(M, i) && xamOpen(town, M, i, tier)) { const D = xamDef(town, pl[i]); if (!xamOut(D.id)) out.push([D, s[0], s[1] - 1, i]); } });
  const at = (i) => M.spots[(i * 7 + day()) % M.spots.length], late = h >= XAM_HOURS[1];
  if (h >= 8 && (!late || (tier >= 3 && (M.night || []).length && h < 22))) {
    const n = Math.max(1, Math.round(XAM_NW[tier] * xamWx() * (late ? .5 : 1)));
    for (let i = 0; i < n; i++) out.push([xamWalkDef(town, (i + day()) % 14), ...at(i)]);
    if (tier >= 3 && !late && xamWx() === 1) out.push([xamWalkDef(town, 14), ...at(n)]);
    if (tier >= 3 && !late && xamWx() > .3) {
      const m = tier === 3 ? 1 + (wr('xam-hk-' + town, day(), 0) < .5 ? 1 : 0) : 2 + (wr('xam-hk-' + town, day(), 0) < .5 ? 1 : 0);
      for (let i = 0; i < m; i++) { const D = xamHawkDef(town, i); if (!xamOut(D.id)) out.push([D, ...at(i * 3 + 5)]); }
      if (tier === 4 && xamRareDay(town)) { const D = xamHawkDef(town, 3); if (!xamOut(D.id)) out.push([D, ...M.spots[0]]); }
    }
  }
  return out;
}
function xamDayTier(town, tier) { return tier; }   // 今天照幾級擺攤：趕集日多一級（market2.js 包）
const xamRareDay = (town) => (day() + XAM_TOWNS.indexOf(town)) % 5 === 0;   // 五天來一回，各鎮錯開
function xamSync() {
  if (!S || !S.ents) return;
  const T = townHere(), M = T && T.market && XAM_TOWN[T.id] ? T.market : null;
  if (XAM_K.s === S && XAM_K.t === S.t && XAM_K.ob === OB && XAM_K.m === M && XAM_K.es === S.ents) return;
  const fresh = XAM_K.s !== S || XAM_K.ob !== OB;
  if (!M) { if (S.ents.some(xamIs)) S.ents = S.ents.filter(e => !xamIs(e)); XAM_K = { s: S, t: S.t, ob: OB, m: M, es: S.ents }; return; }
  const town = T.id, lv0 = xaTier(town), tier = xamDayTier(town, lv0); xamTell(town, lv0);
  const want = xamWant(town, M, tier), by = new Map(want.map(w => [w[0].id, w])), on = new Set();
  // 攤子：開著的擺貨、沒人的留空架子；夜裡開著的有燈
  const pl = xamPlan(town, M), si = XAM_TOWNS.indexOf(town);
  for (let i = LIGHTS.length - 1; i >= 0; i--) if (LIGHTS[i].xam) LIGHTS.splice(i, 1);
  M.slots.forEach(([x, y], i) => {
    const w = want.find(q => q[3] === i);
    if (xamPut(M, i, w ? O['XAM_S' + si] : O.XAM_RACK, w ? XAM_TYPES.indexOf(pl[i].slice(0, -1)) : si) && w) LIGHTS.push({ x, y, r: 3, o: O['XAM_S' + si], xam: 1 });
  });
  // 人：不該在的收攤走人（你看不到了才拿掉），缺的補上
  for (const e of S.ents) {
    if (!e.xam || e.dead) continue;
    if (by.has(e.def)) { on.add(e.def); e.xam.bye = 0; continue; }
    if (!e.xam.bye) { e.xam.bye = S.t; const g = T.gates[0]; DEF[e.def].sched = [[0, g[0], g[1], 2]]; if (PANEL && PANEL.e === e) closePanel(); }
    if (!e.follow && (P._away || mdist(e, P) > 12 || S.t - e.xam.bye > 40)) e.gone = 1;
  }
  if (S.ents.some(e => e.gone && e.xam)) S.ents = S.ents.filter(e => !(e.gone && e.xam));
  for (const [D, x, y, i] of want) {
    if (D.shop) xamStock(D.shop, i !== undefined);
    if (i !== undefined || !on.has(D.id)) { D.pos = [x, y]; D.sched = [[0, x, y, i === undefined ? 1 : 0]]; }
    if (on.has(D.id) || S.ents.some(e => e.def === D.id && e.xam)) continue;
    const e = mkNpc(D); e.xam = { i }; S.ents.push(e); placeNear(e, x, y);
    if (S.ents.some(o => o !== e && !o.dead && o.x === e.x && o.y === e.y)) { S.ents.pop(); continue; }   // 那一帶站滿了：晚一步再來，不跟人疊在同一格
    if (D.id.endsWith('_h3') && mdist(e, P) < 40 && !P._away && S.flags.xamRare !== day()) { S.flags.xamRare = day(); log('市集來了個外地客商，只待今天。', 'sys'); }
  }
  XAM_K = { s: S, t: S.t, ob: OB, m: M, es: S.ents }; if (fresh) XAM_K.es = null;
}
{ const NS0 = npcSync; npcSync = function () { NS0(); xamSync(); }; }
// 逛街的、行商每隔一陣換一個地方站
{ const NT0 = npcTurn; npcTurn = function (e) {
  const D = e.xam && DEF[e.def], M = D && D.xamw && !e.xam.bye && townHere() && townHere().market;
  if (M) { const b = Math.floor((S.t + D.xamw * 5) / D.xamw); if (e.xam.b !== b) { if (e.xam.b !== undefined) { const p = M.spots[Math.floor(wr(D.id, b, 1) * M.spots.length)]; D.sched = [[0, p[0], p[1], 1]]; } e.xam.b = b; } }
  return NT0(e);
}; }
// 臨時的人不進存檔、不帶過圖
{ const SER0 = serialize; serialize = function () {
  if (S.xam) for (const k in S.shops) if (k.startsWith('xam_') && S.xam.sd[k] !== day()) { delete S.shops[k]; if (S.cash) delete S.cash[k]; }   // 不是今天的攤子不必記
  const es = S.ents; if (!es.some(xamIs)) return SER0(); S.ents = es.filter(e => !xamIs(e)); try { return SER0(); } finally { S.ents = es; } }; }
{ const GM0 = gotoMap; gotoMap = function () { S.ents = S.ents.filter(e => !xamIs(e) || e.follow); return GM0.apply(this, arguments); }; }

/* ---------- 撞攤子 ---------- */
function xamAt(x, y) {   // 這一攤的攤主（在攤子後面、醒著）
  const T = townHere(), M = T && T.market, i = M ? M.slots.findIndex(s => s[1] === y && (s[0] === x || s[0] + 1 === x)) : -1; if (i < 0) return null;
  return { i, e: S.ents.find(e => e.xam && !e.dead && e.xam.i === i && !e.xam.bye) || null };
}
const xamType = (k) => XAM[XAM_TYPES[OVAR[k] || 0]];
for (let t = 0; t < 6; t++) ODEF[O['XAM_S' + t]] = { n: '攤子', b: true, s: false, l: 0, t: '棚子底下擺滿了貨。',
  use(x, y) {
    const a = xamAt(x, y), e = a && a.e; if (!e || mdist(e, { x, y }) > 3) return log('攤主走開了，等他回來再說。');
    if (e.st !== 'n' || e.down || isHostile(e)) return UI.interact(e);
    const no = canTrade(e); if (no) { UI.emote(e, no); return log(no, 'bad'); }
    headClose(); tradePanel(e);
  },
  hint(k, x, y) { const a = xamAt(x, y), e = a && a.e; return { how: '撞上去', act: '看貨', t: xamType(k).n + (e ? '・' + DEF[e.def].n : ''), st: e ? '' : '攤主走開了', off: !e, need: '' }; } };
const xamWhy = () => { const T = townHere(), a = xamAt(P.x, P.y - 1); return T && T.market && a && T.market.slots[a.i][2] > xaTier(T.id) ? `市面${XAM_LV[xaTier(T.id)]}，這個位子沒人擺。` : '空攤架，棚布捲著。攤販早上七點來、傍晚七點收。'; };
ODEF[O.XAM_RACK] = { n: '空攤架', b: true, s: false, l: 0, t: '空著的攤架，棚布捲起來綁著。', use() { log(xamWhy()); }, hint() { return { how: '撞上去', act: '看看', t: '', st: '沒人擺攤', off: false, need: '' }; } };

/* ---------- 看得出變了：升降那天的一行、告示牌 ---------- */
const XAM_UP = ['', '', '市集又有人來擺攤了。', '市集熱鬧起來，多了好些攤子，還有挑擔的行商。', '市集鼎盛，攤子擺滿了，外地的客商也來了。'];
const XAM_DN = ['', '市集冷清了，只剩兩三個攤子還擺著。', '市集沒前些天熱鬧，有幾攤不來了。', '市集的人少了些，外地客商不來了。'];
function xamTell(town, tier) {
  const X = xamS(), was = X.lv[town]; if (was === tier) return; X.lv[town] = tier; if (was === undefined) return;
  const s = (tier > was ? XAM_UP : XAM_DN)[tier];
  if (!P._away) log(townHere().name + s, tier > was ? 'good' : 'sys');
  if (TW_IDS.includes(town)) twNews(town, s); else X.bd = Object.assign(X.bd || {}, { [town]: { d: day(), t: s } });
}
// 沒有城況告示的三個鎮：城裡的牌子底下多一句市況
{ const IO0 = interactObj; interactObj = function (x, y) {
  const T = townHere(), k = K(x, y); if (!T || !T.market || !XAM_P[T.id] || OB[k] !== O.SIGN || !inTown(x, y)) return IO0(x, y);
  const s0 = SIGNS[k], b = (xamS().bd || {})[T.id]; SIGNS[k] = `${s0 || ''}\n\n市集：${XAM_LV[xaTier(T.id)]}。${b ? `第 ${b.d} 天，${b.t}` : ''}`;
  try { return IO0(x, y); } finally { SIGNS[k] = s0; }
}; }
