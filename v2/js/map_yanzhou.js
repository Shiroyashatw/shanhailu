'use strict';
/* V2-SA 南山・炎州與祝融山（圖 yanzhou，大區 nanshan）：青丘南口往南約八個小時的戶外圖。火山腳下的黑石地，天上一直落灰。
 * 地點：北口灰道（進來的路，半埋的車、灰裡的腳印、朱雀軍的關卡）、炎州鎮（西半朱雀軍營：紅旗、拒馬、木柵；東半炎祝部的祝火台；
 *   中間一條街：石屋客店、赤銅坊、水鋪、灰餅攤）、赤銅礦場（西：礦道口、礦車、渣堆、赤銅礦）、基山村（南：兩間石屋、蓋著的井、火塘）、
 *   火山祝壇（東：炎祝部總壇。黑石階一層層上去：山門、祝火大殿、祝者石舍、火卜台、藏火窟）、岩漿河（南緣，走不過去，河上一座斷橋）。
 * 鎮子做成「聚落」：有店、有地方睡，沒有律法（沒有 town 欄）。往南焚獄、往西火口西關先不通。
 * 招牌玩法「熱與灰」：
 *   熱（S.yzu.heat 0–100）：白天在黑石地上、靠近熔岩、穿得厚會一直往上漲；進屋、站在避灰棚下、夜裡會降；喝水 −35。40 燥熱（累得快）、70 中暑（掉生命）、90 灼傷。
 *     火浣布衣把漲的一半擋掉。這張圖 cold −4（寒意一直退）。
 *   落灰：這張圖的天候平常是「落灰」（引擎裡的 fog，看得略近），雨雪與一成半的時段是「灰雨」（heavyfog，看不遠）；
 *     灰雨裡在外頭不蒙口鼻會嗆（疲累多漲）。
 *   赤銅：礦場挖赤銅礦，赤銅坊的爐頭替你冶成銅錠（兩塊礦、一塊黑炭）、打赤銅壺（兩塊錠）。
 *   護送祝火：大殿的司火給一盞火種，送到鎮上祝火台或基山村火塘；路上落灰壓火（灰雨壓得更快），添黑炭、躲棚子，滅了就失敗。
 * 勢力：炎祝部（yanzhu，總壇在這裡；大祝赤嬰：掛火入部、傳〈祝火掌〉）與朱雀軍（zhuque，鎮上的營與關卡；校尉程烈：守關查貨、清礦道）。
 *   兩家分治：守關時扣下祝部的火藥（朱雀 +2、炎祝 −2）、把赤銅錠私賣給守窟人（炎祝 +1、朱雀 −1）。
 * 存檔 S.yzu = { heat 熱, hacc 掉血的零頭, st 熱的級, esc {to, f 火, warn} 護送中, escD 領過火種那天, watch 守夜那天, bone 交卜骨幾回, bu 火卜那天,
 *   joined 掛了火, gift 藏火窟拿過見面禮, gate 守關那天, rat {st, n} 清礦道, well 清井那天, fl {格: 熄的時刻} 地火, choke 嗆過那天, last 最後一件事的結果 }。
 * 測試鉤：window.YZU_FORCE = { gate: 'merchant'|'powder'|'copper' 守關遇上誰 }。 */
const YZU = { hours: 8, lodge: 6, smelt: 4, pot: 8, water: 35, coal: 40, escPay: 10, watchPay: 8, bonePay: 12, gatePay: 6, ratPay: 20, wellPay: 6,
  heat: { day: 6, warm: 3, night: -6, rock: 2, lava2: 20, lava5: 8, shed: -4, rain: -2, warmPt: 4, inside: -15 }, esc: { fog: 2, rain: 6 }, join: 10, teach: 20 };
const YZU_ENTRY = [56, 1];
const yzuS = () => { if (!S.yzu) S.yzu = {}; return Object.assign(S.yzu, Object.assign({ heat: 0, hacc: 0, st: 0, esc: null, escD: -1, watch: -1, bone: 0, bu: -1, joined: 0, gift: 0, gate: -1, rat: { st: 0, n: 0 }, well: -99, fl: {}, choke: -1, last: '' }, S.yzu)); };
const yzuHere = () => typeof S !== 'undefined' && S && mapId() === 'yanzhou' && CUR_MAP === 'yanzhou';
const yzuF = (k) => (window.YZU_FORCE || {})[k];
const yzuCy = (x) => 71 + Math.round(2 * Math.sin(x / 10));   // 岩漿河的中線

/* ---------- 物品（特產七樣，另有吃的、用的、差事用的） ---------- */
const YZU_ITEMS = {
  yzu_ore: { n: '赤銅礦', t: 'material', v: 7, w: 3, g: '礦', desc: '炎州礦場挖的赤色礦石，帶一層銅綠。赤銅坊冶得成銅錠。' },
  yzu_ingot: { n: '赤銅錠', t: 'material', v: 26, w: 2, g: '錠', desc: '炎州赤銅坊冶的銅錠，紅得發亮。朱雀軍收稅收這個，祝部的守窟人私下也收。' },
  yzu_sulfur: { n: '硫磺', t: 'material', v: 5, w: 1, g: '磺', desc: '噴氣孔邊刮下來的黃結晶，一股臭蛋味。做火藥、驅蟲都用得上。' },
  yzu_cake: { n: '灰餅', t: 'food', v: 2, w: 0, sat: 14, g: '餅', desc: '粗麥摻豆粉在鐵鍋上烙的餅，烙完撒一層草木灰防潮。炎州人一天三頓都是它。' },
  yzu_obsid: { n: '火山玻璃', t: 'valuable', v: 18, w: 1, g: '曜', desc: '熔岩河邊撿的黑玻璃，對著光看透出一點紫。磨成刀片比鐵還利，只是脆。' },
  yzu_cloth: { n: '火浣布', t: 'material', v: 36, w: 1, g: '布', desc: '火鼠毛織的布。「髒了不洗，往火裡一扔，燒乾淨了拿出來」，越燒越白。' },
  yzu_lamp: { n: '祝火燈', t: 'tool', v: 24, w: 1, g: '燈', desc: '祝部的銅燈，添一塊黑炭能燒 6 小時，比火把亮，灰雨裡也不滅。護送火種時帶著，灰雨壓火慢一半。' },
  yzu_water: { n: '水囊', t: 'food', v: 4, w: 1, sat: 2, g: '水', desc: '一囊從青丘挑來的水。炎州的水要買。喝了熱退一大截（−35）。' },
  yzu_coal: { n: '黑炭', t: 'material', v: 2, w: 1, g: '炭', desc: '燒過的硬木炭。冶銅要它，護送的火種也靠它續命。' },
  yzu_bone: { n: '卜骨', t: 'material', v: 4, w: 1, g: '骨', desc: '灰裡半埋的獸肩骨，乾透了。卜祝拿去燒，看裂紋說話。' },
  yzu_pot: { n: '赤銅壺', t: 'valuable', v: 48, w: 2, g: '壺', desc: '赤銅坊打的提梁壺，壺身一道銅綠的火紋。南山人家嫁女兒要一把。' },
  yzu_powder: { n: '火藥', t: 'material', v: 18, w: 1, g: '藥', desc: '祝部配的火藥：硫磺、硝、炭。只賣給掛了火的自己人，朱雀軍的關卡見了要扣。' },
  yzu_feather: { n: '畢方羽', t: 'material', v: 20, w: 0, g: '羽', desc: '青底紅紋的長羽，摸上去是燙的。畢方飛過的地方會起火。' },
  yzu_ember: { n: '火種燈', t: 'quest', v: 0, w: 1, g: '火', desc: '大殿祝火分出來的一盞火種。路上落灰會壓小它；背包裡點黑炭可以添火，躲進屋或棚子下就不壓。' }
};
for (const [id, d] of Object.entries(YZU_ITEMS)) {
  SHL_DATA.ITEMS[id] = { name: d.n, g: d.g, reg: 'yzu', wt: d.w, stack: d.t === 'quest' || d.t === 'tool' ? 1 : 10, type: d.t === 'material' ? 'mat' : d.t, desc: d.desc };
  ITEMS[id] = { n: d.n, t: d.t, v: d.v, w: d.w, ic: id, desc: d.desc }; if (d.sat) ITEMS[id].sat = d.sat;
}
SHL_DATA.BASES.yzu_robe = { name: '火浣布衣', slot: 'chest', g: '衣', ic: 'yzu_robe', ac: 'light', wt: 3, armor: 2, val: 90, plain: true, reg: 'yzu', desc: '火浣布縫的長衣。穿著在熱裡走，熱漲得慢一半；也擋地火。只有祝部的守窟人賣，掛了火的才買得到。' };
ITEMS.yzu_robe = { n: '火浣布衣', t: 'gear', v: 90, w: 3, ic: 'yzu_robe', slot: 'chest', armor: 2, ac: 'light', desc: SHL_DATA.BASES.yzu_robe.desc };
Object.assign(SHL_DATA.ITEM_CLASS, { yzu_ore: 'ore', yzu_sulfur: 'ore', yzu_obsid: 'ore', yzu_bone: 'herb' });
const YZU_SPEC = ['yzu_ore', 'yzu_ingot', 'yzu_cloth', 'yzu_sulfur', 'yzu_cake', 'yzu_lamp', 'yzu_obsid'];
LIGHT_NAME.yzu = '祝火燈';

/* ---------- 敵人 ---------- */
Object.assign(SHL_DATA.ENEMIES, {
  yzu_rat: { name: '火鼠', g: '鼠', lv: 15, hp: 22, dmg: [3, 6], spd: 13, armor: 0, beast: true, pat: ['atk', 'bleed', 'atk'], skin: [0, 0], meat: [0, 0], extra: 'yzu_cloth' },
  yzu_ash: { name: '灰屍', g: '屍', lv: 25, hp: 46, dmg: [5, 9], heavy: [12, 16], spd: 6, armor: 3, pat: ['atk', 'charge', 'atk'], drop: ['yzu_bone', 1] },
  yzu_bifang: { name: '畢方', g: '畢', lv: 32, hp: 38, dmg: [6, 10], spd: 14, armor: 1, beast: true, pat: ['atk', 'bleed', 'atk', 'guard'], skin: [0, 0], meat: [0, 0], extra: 'yzu_feather' },
  yzu_gudiao: { name: '蠱雕', g: '雕', lv: 48, hp: 96, dmg: [9, 14], heavy: [18, 24], spd: 11, armor: 3, beast: true, pat: ['atk', 'charge', 'bleed', 'atk'], skin: [0, 0], meat: [0, 0], extra: 'yzu_obsid' }
});
Object.assign(THREAT, { yzu_ash: ['……灰……好重……', '（灰從他身上一層一層往下掉）'], yzu_gudiao: ['（像嬰兒在哭）', '哇——哇——', '（角在灰裡一閃）'], yzu_bifang: ['（一聲尖鳴，翅膀底下竄起火星）'] });
if (!SHL_LORE.CODEX.c_yzu_bifang) SHL_LORE.CODEX.c_yzu_bifang = { cat: '異獸', title: '畢方', text: '西山經：「有鳥焉，其狀如鶴，一足，赤文青質而白喙，名曰畢方，其鳴自叫也，見則其邑有譌火。」炎州的人說，牠飛過的地方，灰底下會自己燒起來。' };
if (!SHL_LORE.CODEX.c_yzu_gudiao) SHL_LORE.CODEX.c_yzu_gudiao = { cat: '異獸', title: '蠱雕', text: '南山經：「水有獸焉，名曰蠱雕，其狀如雕而有角，其音如嬰兒之音，是食人。」岩漿河邊的礦工夜裡聽見嬰兒哭，誰也不出門。' };
if (!SHL_LORE.CODEX.c_yzu_yanzhu) SHL_LORE.CODEX.c_yzu_yanzhu = { cat: '勢力', title: '炎祝部', text: '自稱祝融的後人，守著祝融山的火與赤銅。總壇在火山南坡，殿裡一盆火據說從天裂那年就沒熄過。入部叫「掛火」。' };
KILL_HOOKS.push((e) => {
  if (e.k !== 'mon') return;
  if (e.mon === 'yzu_bifang') loreAdd('c_yzu_bifang', '獵殺'); if (e.mon === 'yzu_gudiao') loreAdd('c_yzu_gudiao', '獵殺');
  if (e.mon === 'yzu_rat' && S.yzu && S.yzu.rat.st === 1 && ++S.yzu.rat.n >= 3) { S.yzu.rat.st = 2; log('礦道口的火鼠清得差不多了。回鎮上找朱雀軍校尉。', 'good'); }
});

/* ---------- 地點、天候、窩、採集 ---------- */
const YZU_AREAS = [
  ['北口灰道', 56, 8, 9, 8],
  ['炎州鎮', 52, 28, 26, 11, { nocamp: '鎮上不興露宿。石屋客店有涼炕。' }],
  ['赤銅礦場', 14, 50, 12, 12],
  ['基山村', 40, 58, 11, 7, { nocamp: '村裡人不讓生人睡在屋外，說灰會把人埋了。' }],
  ['火山祝壇', 92, 29, 15, 16, { nocamp: '祝壇上不許露宿。' }],
  ['岩漿河', 56, 71, 58, 5, { nocamp: '熱得睡不著，灰還會把你埋了。' }],
  ['祝融山', 56, 40, 70, 50]
];
Object.assign(AREA_ID, { 北口灰道: 'yzu_road', 炎州鎮: 'yzu_town', 赤銅礦場: 'yzu_mine', 基山村: 'yzu_jishan', 火山祝壇: 'yzu_altar', 岩漿河: 'yzu_lava', 祝融山: 'yanzhou' });
Object.assign(SHL_DATA.WILDS, {
  yanzhou: { risk: '中', wood: '少', scene: '火山腳下的黑石地，天上一直落灰。', points: [{ id: 'h1', kind: 'herb', item: 'yzu_sulfur', max: 2, label: '硫磺' }, { id: 't1', kind: 'track', enemy: 'yzu_bifang', max: 1, label: '畢方' }] },
  yzu_road: { risk: '低', wood: '少', points: [] }, yzu_town: { risk: '低', wood: '少', points: [] }, yzu_mine: { risk: '中', wood: '少', points: [] },
  yzu_jishan: { risk: '低', wood: '少', points: [] }, yzu_altar: { risk: '低', wood: '少', points: [] }, yzu_lava: { risk: '高', wood: '少', points: [] }
});
// 炎州的天：平常落細灰（fog）；雨雪與一成半的時段是灰雨（heavyfog）。名字在這張圖換成「落灰」「灰雨」
{ const W0 = SHL_TIME.weatherHere; SHL_TIME.weatherHere = function (t, loc) {
  const w = W0(t, loc); if ((loc || (typeof S !== 'undefined' && S && MAPS[mapId()] || {}).wx) !== 'yanzhou') return w;
  return /rain|downpour|snow|blizzard|heavyfog/.test(w) || h2(Math.floor(t / 180), 7, 3290) < 0.15 ? 'heavyfog' : 'fog';
}; }
{ const TSW = SHL_DATA.TIME_STR.weather, f0 = TSW.fog, h0 = TSW.heavyfog;
  Object.defineProperty(TSW, 'fog', { get: () => (yzuHere() ? '落灰' : f0), enumerable: true, configurable: true });
  Object.defineProperty(TSW, 'heavyfog', { get: () => (yzuHere() ? '灰雨' : h0), enumerable: true, configurable: true }); }
const YZU_LAIRS = [
  { x: 9, y: 46, m: 'yzu_rat', max: 2, label: '鼠洞', rad: 3, tr: [11, 47] },
  { x: 6, y: 57, m: 'yzu_rat', max: 1, label: '鼠洞', rad: 3, tr: [8, 56] },
  { x: 48, y: 9, m: 'yzu_ash', max: 1, label: '灰裡的人形', rad: 4, night: 1 },
  { x: 26, y: 64, m: 'yzu_ash', max: 2, label: '灰裡的人形', rad: 4, night: 1 },
  { x: 70, y: 55, m: 'yzu_bifang', max: 1, label: '畢方', rad: 5, tr: [72, 54] },
  { x: 16, y: 10, m: 'yzu_bifang', max: 1, label: '畢方', rad: 5, tr: [18, 9] },
  { x: 100, y: 58, m: 'yzu_gudiao', max: 1, label: '蠱雕的巢', rad: 4, tr: [97, 57] }
];
Object.assign(GN, { [O.GN_YZU_ORE]: { item: 'yzu_ore', kind: 'ore' }, [O.GN_YZU_OBS]: { item: 'yzu_obsid', kind: 'ore' }, [O.GN_YZU_SULF]: { item: 'yzu_sulfur', kind: 'herb' }, [O.GN_YZU_BONE]: { item: 'yzu_bone', kind: 'herb' } });
const YZU_LAYOUT = { 北口灰道: [[O.GN_YZU_BONE, 2]], 炎州鎮: [], 赤銅礦場: [[O.GN_YZU_ORE, 4], [O.GN_YZU_SULF, 1]], 基山村: [], 火山祝壇: [], 岩漿河: [[O.GN_YZU_OBS, 3]], 祝融山: [[O.GN_YZU_SULF, 2], [O.GN_YZU_BONE, 2]] };

/* ---------- 建築（黑石砌的矮屋、厚牆小窗；牆在 art_yanzhou.js 換色） ---------- */
const YZU_B = (id, n, x, y, w, h, door, wins, north, lock) => ({ id, n, map: 'yanzhou', x, y, w, h, wall: O.WALL_S, floor: G.STONE, doors: [[door, north ? y : y + h - 1, lock ? { always: 2 } : {}]], wins: wins.map(wx => [wx, north ? y : y + h - 1]) });
const YZU_BLD = [
  YZU_B('yzu_inn', '石屋客店', 34, 18, 11, 8, 39, [36, 42]),
  YZU_B('yzu_h1', '烙餅人家', 46, 19, 7, 7, 49, [51]),
  YZU_B('yzu_forge', '赤銅坊', 58, 18, 11, 8, 63, [60, 66]),
  YZU_B('yzu_waterb', '水鋪', 70, 19, 7, 7, 73, [75]),
  YZU_B('yzu_camp', '朱雀營房', 28, 32, 9, 6, 32, [30, 34], 0, 1),
  YZU_B('yzu_v1', '基山村的石屋', 32, 54, 7, 5, 35, [37]),
  YZU_B('yzu_v2', '基山村的石屋', 44, 53, 7, 5, 47, [45]),
  YZU_B('yzu_hall', '祝火大殿', 79, 21, 15, 13, 86, [82, 90]),
  YZU_B('yzu_house', '祝者石舍', 95, 37, 9, 5, 99, [97, 101])
];
for (const b of YZU_BLD) { BIDX[b.id] = BLD.length; BLD.push(b); }
Object.assign(BUSE, { yzu_inn: ['棧', '借宿、灰餅、水'], yzu_forge: ['銅', '冶銅、銅器'], yzu_waterb: ['水', '水、蒙面巾'], yzu_hall: ['火', '祝火、掛火'] });
Object.assign(BUSE_COL, { 銅: '#e8804a', 水: '#7ab8d8', 火: '#ff9a3a' });
Object.assign(BSIGN, { yzu_inn: 'ale', yzu_forge: 'star', yzu_waterb: 'star' });
// 營房：朱雀令（聲望 8）才讓進，平常閂著
const yzuCampOk = () => repOf('zhuque') >= 8;
{ const L0 = lockFor; lockFor = function (k) { const d = DOORS[k]; if (d && BLD[d.b] && BLD[d.b].id === 'yzu_camp' && yzuCampOk()) return 0; return L0(k); }; }

/* ---------- 店 ---------- */
const YZU_SHOPS = {
  yzu_inn: { n: '石屋客店', stock: [['yzu_cake', 8, 3], ['yzu_water', 4, 5], ['ration', 3, 4]] },
  yzu_water: { n: '水鋪', stock: [['yzu_water', 12, 4], ['mask', 3, 8]] },
  yzu_cake: { n: '灰餅攤', stock: [['yzu_cake', 12, 2]] },
  yzu_forge: { n: '赤銅坊', buys: ['x'], only: ['yzu_ore', 'yzu_ingot', 'ore_cu'], stock: [['yzu_ingot', 3, 32], ['yzu_pot', 1, 56], ['yzu_coal', 10, 2]] },
  yzu_mine: { n: '礦工頭', buys: ['x'], only: ['yzu_ore'], stock: [['yzu_coal', 6, 2], ['yzu_water', 3, 5]] },
  yzu_cave: { n: '藏火窟・守窟人', buys: ['x'], only: ['yzu_ingot', 'yzu_sulfur', 'yzu_obsid'], stock: [['yzu_sulfur', 6, 6], ['yzu_coal', 8, 2], ['yzu_lamp', 2, 26], ['yzu_cloth', 2, 44], ['yzu_robe', 1, 96], ['yzu_powder', 3, 20]] },
  yzu_zq: { n: '朱雀軍需', stock: [['yzu_water', 6, 4], ['ration', 6, 4], ['pot_hp', 2, 8]] }
};
for (const id in YZU_SHOPS) { const s = YZU_SHOPS[id]; s.stock = s.stock.filter(r => ITEMS[r[0]]); SHOPS[id] = s; SHOP_CASH[id] = id === 'yzu_cave' || id === 'yzu_forge' ? 200 : 60; }
// 守窟人的貨分三等：生人只買得到硫磺、黑炭；有交情（5）買祝火燈；掛了火的買火浣布、火浣布衣、火藥
const YZU_NEED = { yzu_lamp: 5, yzu_cloth: 'join', yzu_robe: 'join', yzu_powder: 'join' };
const yzuNeedWhy = (id) => { const n = YZU_NEED[id]; if (!n) return ''; if (n === 'join') return yzuS().joined ? '' : '「掛了火的自己人才賣。」'; return repOf('yanzhu') >= n ? '' : `「跟祝部還不熟（炎祝部聲望 ${n}）。」`; };
{ const B0 = buy; buy = function (e, i, n) {
  const sh = shopOf(e), s = sh && S.shops[sh] && S.shops[sh][i];
  if (sh === 'yzu_cave' && s) { const w = yzuNeedWhy(s.id); if (w) return w; }
  return B0(e, i, n);
}; }
{ const C0 = canTrade; canTrade = function (e) { if (shopOf(e) === 'yzu_zq' && repOf('zhuque') < 3) return '「軍需不賣外人。」（朱雀軍聲望 3）'; return C0(e); }; }
PRICE_MULTS.push((e) => (e && shopOf(e) === 'yzu_zq' && repOf('zhuque') >= 8 ? 0.9 : 1));
// 赤銅錠私賣給守窟人：祝部記你的好，朱雀軍少收一份稅
{ const S0 = sell; sell = function (e, idx, n) {
  const it = P.inv[idx], id = it && it.id, c0 = id ? countItem(id) : 0, r = S0(e, idx, n);
  if (id === 'yzu_ingot' && shopOf(e) === 'yzu_cave' && countItem(id) < c0) { facRep('yanzhu', 1, '赤銅賣給守窟人'); facRep('zhuque', -1, '私銅沒過稅'); }
  return r;
}; }

/* ---------- 人 ---------- */
const YZU_NPCS = (function () {
  const P_ = (id, n, role, job, temper, lvl, o) => Object.assign({ id, n, role, job, temper, lvl, per: 5, map: 'yanzhou', lookAsIs: 1 }, o);
  const zhu = (o) => Object.assign({ body: 'robe', cloth: '#8a3a1e', trim: '#e8a040', pants: '#3a2a22', paint: '#8a8274', skin: 2 }, o);   // 祝者：赭紅長袍、額上一點灰
  const zq = (o) => Object.assign({ zqRed: 1, head: 'helmet', hair: '#2a2420', body: 'armor', cloth: '#b5382c', pants: '#3a2a22', skin: 1 }, o);   // 朱雀兵：紅甲
  return [
    // 炎州鎮
    P_('yzu_inn', '石嫂', '石屋客店老闆娘', 'trader', 'frank', 3, { shop: 'yzu_inn', lodge: YZU.lodge, look: { head: 'bun', hair: '#2a2420', skin: 2, body: 'apron', cloth: '#6a5a4a', pants: '#3a3430', build: 'stout', hand: 'ladle', mask: 1 },
      pos: [39, 22], bed: [43, 19], sleep: [22, 5], sched: [[5, 39, 22, 1]], lines: ['涼炕六兩一晚。石頭是涼的，睡得著。', '灰雨天別出門，嗆了肺，喝十囊水也沒用。', '成家沒？沒有？我這兒有個好姑娘，會烙餅。', '一滴那老光棍，我說了八回媒，他嫌人家喝水多。', '騙你我讓火不認：這炕是北坡的青石。', '灶給你用，火是祝部的火，別糟蹋。', '灰燜火鼠一天燜一鍋，賣完就沒了。'], warm: ['你那塊炕，我給換了塊新石頭，更涼。', '說真的，紅葉嬸的妹子，你見見？', '一滴昨天多給我一囊水，你說他是不是有意思？'] }),
    P_('yzu_waterman', '涂一滴', '水鋪掌櫃', 'trader', 'stingy', 3, { shop: 'yzu_water', look: { head: 'kerchief', hat: '#5a7a8a', hair: '#3a3028', skin: 2, body: 'short', cloth: '#4a5a62', pants: '#3a3430', back: 'pole', mask: 1 },
      pos: [73, 22], bed: [75, 20], sleep: [21, 5], sched: [[5, 73, 22, 1]], lines: ['水是從青丘挑來的，八個時辰的路。四兩一囊，不還價。', '熱上頭了就喝，別省。省水的人都躺著出去。', '一囊是一囊，一滴也不多。', '罵我黑心的，渴了還是來我這兒。', '挑水的路上有口歇腳井，那井乾了我就完了。', '石嫂又來蹭水，蹭完還要給我說媒。'], warm: ['給你的那囊，我多灌了一口。別聲張。', '你從青丘來？那口井……下回再說。', '石嫂說的那姑娘，你見過沒？喝水多不多？'] }),
    P_('yzu_cakewife', '炭姑', '烙灰餅的', 'trader', 'mild', 2, { shop: 'yzu_cake', look: { head: 'kerchief', hat: '#a39a88', hair: '#2a2420', skin: 2, body: 'dress', cloth: '#8a6a4a', build: 'thin', hand: 'basket', mask: 1 },
      pos: [48, 29], bed: [51, 20], sleep: [20, 4], sched: [[4, 48, 29, 0], [14, 49, 22, 1], [16, 48, 29, 0]], lines: ['灰餅兩兩一個，撒灰是防潮，不是摻的。', '當兵的跟祝部的人都在我這兒買，吃的時候倒是不吵。', '吃飽了再吵，餓著吵傷身。', '程校尉一次買十個，說給弟兄，自己吃三個。', '紅葉根磨的粉，煮了放涼切塊，熱天吃最好。'], warm: ['給你挑個邊上焦的，香。', '涼石粉我多切一塊，你帶著路上吃。'] }),
    P_('yzu_jiaomei', '爐頭焦眉', '赤銅坊爐頭', 'smith', 'hot', 6, { shop: 'yzu_forge', look: { head: 'bald', hair: '#2a2420', skin: 3, body: 'bare', pants: '#3a2a22', sash: '#c83a1a', build: 'stout', hand: 'hammer', dirty: 1 },
      pos: [63, 22], bed: [67, 19], sleep: [22, 6], sched: [[6, 63, 22, 1]], lines: ['眉毛？早燒光了。爐子比你脾氣大。', `兩塊礦一塊炭，${YZU.smelt} 兩手工，我替你冶一錠。`, '銅是祝部的山出的，稅是朱雀軍收的。我？我只管爐子。', '朱雀的官造鏃？軟得像灰餅，一射就捲。', '火候差一口氣，銅就是死的。你懂？你不懂。', '程烈要我替營裡打鏃，給的價夠買炭嗎？', '甘淵那個弓匠，用了我的鏃，一句話也沒有。'], warm: ['站近點，看我怎麼看火。看會了算你的。', '你那把刀拿來，我給回一回火，不收錢。', '那個姓韓的……他到底說了沒？'] }),
    P_('yzu_minehead', '銅墩', '礦工頭', 'miner', 'frank', 5, { shop: 'yzu_mine', look: { head: 'band', hat: '#c83a1a', hair: '#1a1416', skin: 3, body: 'bare', pants: '#3a3028', build: 'tall', hand: 'pipe', dirty: 1, mask: 1 },
      pos: [16, 46], bed: [45, 54], sleep: [21, 5], sched: [[5, 16, 46, 2], [18, 45, 55, 1]], lines: ['礦道口那幾窩火鼠，咬了我三個人。', '赤銅礦我收，價錢不如赤銅坊，勝在不用排隊。', '大牛、老六、阿栓，都咬在腿上，躺了半個月。', '礦上拿命換錢，錢少一分，命就賤一分。', '石頭那小子想走。走就走，可他走不了。', '火鼠肉燜著香，我那三個弟兄看了就吐。'], warm: ['你下過礦道口，你就是我弟兄。', '有活先找你，錢照弟兄的算。', '石頭跟你說過什麼？他嘴上說走，心還在這。'] }),
    P_('yzu_miner', '石頭', '年輕的礦工', 'miner', 'muddle', 2, { look: { head: 'kerchief', hat: '#8a3a22', hair: '#1a1416', skin: 3, body: 'bare', pants: '#3a3028', build: 'thin', back: 'basket', dirty: 1, mask: 1 },
      pos: [9, 51], bed: [47, 54], sleep: [21, 5], sched: [[5, 9, 51, 3], [12, 48, 30, 1], [13, 9, 51, 3], [18, 47, 55, 1]], lines: ['夜裡岩漿河那邊有嬰兒在哭。我娘說那不是嬰兒。', '礦是祝部的，稅是朱雀的，力氣是我的。', '我、我想去青丘。那邊有水，有樹。', '我小時候拉過弓。拉不開，就跑了。', '銅頭兒罵我膽小。他說得對。'], warm: ['你走過那麼多地方……怕不怕？', '我攢了二十兩。再攢十兩，我就走。'] }),
    P_('yzu_cap', '朱雀軍校尉程烈', '朱雀軍校尉', 'soldier', 'alert', 12, { shop: 'yzu_zq', brave: 1, look: zq({ plume: 1, body: 'plate', hand: 'saber', build: 'tall', beardStyle: 'full' }),
      pos: [41, 33], bed: [29, 33], sleep: [23, 5], sched: [[5, 41, 33, 0]], lines: ['朱雀軍不抓丁，可也不白養閒人。想吃軍糧，就替我守一班關。', '祝部的火藥，沒朱雀令一斤也別想過關。', '調令我遞了三回，三回都壓在鎮南城。', '熱。甲裡能燜熟一個灰餅。', '營裡二十七人，能上關的十九個，其餘熱倒了。', '焦眉脾氣比爐子大，價錢比脾氣還大。', '私銅一個月比一個月多，我一個人查不過來。'], warm: ['你守過關，算半個營裡的人。', '調令下來，我就走。……下來再說吧。', '炭姑的餅，我其實每回自己吃三個。'] }),
    P_('yzu_zqg1', '守關卡的朱雀兵', '北口關卡', 'soldier', 'quiet', 8, { brave: 1, look: zq({ hand: 'spear', mask: 1 }), pos: [57, 16], bed: [31, 33], sleep: [22, 6], sched: [[6, 57, 16, 0]],
      lines: ['過關的貨要查。你的包袱？沒火藥就走吧。', '蒙臉的濕布一個時辰換一次，不然嗆死。', '我家在鎮南，那邊的灰沒這麼多。', '站一班關，出的汗能裝一囊。'] }),
    P_('yzu_zqg2', '營門的朱雀兵', '朱雀營', 'soldier', 'frank', 8, { brave: 1, look: zq({ hand: 'spear', back: 'shield', build: 'stout', mask: 1 }), pos: [35, 29], bed: [33, 33], sleep: [0, 6], sched: [[6, 35, 29, 0]],
      lines: ['營房閒人不進。拿得出朱雀令的，另說。', '校尉在裡頭，要差事找他。', '炭姑的餅，是營裡最好的東西。', '再熬八個月就換防。我數著呢。'] }),
    P_('yzu_taihuo', '燼生', '祝火台的守火人', 'priest', 'quiet', 4, { look: zhu({ head: 'hood', hair: '#2a2420', hand: 'staff', mask: 1 }), pos: [66, 36], sched: [[0, 66, 36, 0]],
      lines: ['這台上的火，是從山上大殿分下來的。三天得續一回。', '灰雨一來，火就矮。火矮了，鎮上的人心就慌。', '我弟弟在山門，一天說不到十句話。', '鎮上的人來供灰餅，一碗一碗，我都記得是誰。'], warm: ['你送過火，台上的火認你。', '我弟弟說你好。他說了兩個字：可以。'] }),
    // 基山村
    P_('yzu_elder', '灰老九', '基山村的老村長', 'herb', 'mild', 3, { look: { head: 'topknot', hair: '#c8c4b8', skin: 2, body: 'tunic', cloth: '#5a5048', pants: '#3a3430', hand: 'cane', build: 'stoop', wrinkle: 1, mask: 1 },
      pos: [37, 61], bed: [33, 55], sleep: [21, 5], sched: [[5, 37, 61, 1], [11, 40, 62, 2], [17, 37, 61, 1]], lines: ['井天天被灰堵。年輕的都去礦上了，誰來清？', '火塘的火是祝部送來的。沒了它，冬天的夜裡也冷。', '以前村裡二十戶，現在九戶。', '我這輩子，沒喝過一口不帶灰的水。', '紅葉根是窮人的糧。兒媳婦會做，我教的。', '石頭那孩子想走。走吧，總得有一個走出去。'], warm: ['你清過井，村裡記著你。', '留下吃頓飯吧，灰燜的，不嫌棄。', '甘淵的水，聽說是甜的？'] }),
    P_('yzu_villw', '紅葉嬸', '基山村的婦人', 'herb', 'quiet', 2, { look: { head: 'bun', hair: '#2a2420', skin: 2, body: 'dress', cloth: '#7a5a4a', back: 'basket', mask: 1 }, pos: [45, 60], bed: [49, 54], sleep: [21, 5],
      sched: [[5, 45, 60, 1], [9, 30, 47, 3], [15, 45, 60, 1]], lines: ['灰裡也長得出東西：紅葉灌木的根，煮久了能吃。', '別往河那邊去。', '根要挖深，淺的是苦的。', '男人在礦上，跟銅頭兒的。'], warm: ['給你兩根，煮半天，丟一顆火椒。', '老九說你是好人。他很少說人好。'] }),
    P_('yzu_kid', '小銅子', '基山村', 'kid', 'muddle', 1, { lively: 1, look: { head: 'twin', hair: '#1a1416', skin: 3, body: 'kid', cloth: '#a85a3a', kid: 1, hand: 'basket' }, pos: [41, 63], bed: [35, 55], sleep: [20, 6],
      sched: [[6, 41, 63, 3], [12, 22, 50, 3], [16, 41, 63, 3]], lines: ['渣堆裡有亮亮的銅屑，撿一籃換一個餅。', '我看過畢方！一條腿的鳥，牠飛過去，地上就著火了。', '火椒好辣！我舔一下，舌頭腫了一天。', '熱泉邊有紅紅的蝦，石頭說是燙熟的。'] }),
    // 火山祝壇
    P_('yzu_dazhu', '大祝赤嬰', '炎祝部大祝', 'priest', 'quiet', 14, { brave: 1, look: zhu({ head: 'bald', hair: '#e8e2d0', cloth: '#7a2a14', trim: '#ffc84a', sash: '#ffc84a', hand: 'staff', build: 'thin', wrinkle: 1, beardStyle: 'long', paint: '#e8501a' }),
      pos: [86, 24], sched: [[0, 86, 24, 0]], lines: ['火碰到我不燙。不是我命硬，是火認得我。', '十個太陽是祝融的孩子。射日的那家，欠我們十條命。', '想掛火？先替這盆火做幾件事。', '我沒有冷過。你們說的冷，是什麼樣子？', '燭陽把規矩背得比我熟。熟有什麼用。', '火不吃人。吃人的是怕火的人。'], warm: ['你的手是涼的。……再讓我握一下。', '射日的那家，宗主眼睛壞了？……是嗎。', '你身上有灰。灰是火睡著了。'] }),
    P_('yzu_sihuo', '燭陽', '祝火大殿的司火', 'priest', 'frank', 8, { look: zhu({ head: 'veil', hair: '#2a2420', hand: 'lantern' }), pos: [84, 29], bed: [96, 38], sleep: [0, 6], sched: [[6, 84, 29, 1]],
      lines: ['火種要護著走。灰落在燈上，火就悶。', '入夜以後殿裡要有人添炭守著，人手總是不夠。', '火在人在，火滅人散。', '添炭三塊，撥灰一回，不多不少。', '大祝說規矩無用。規矩不是給大祝的，是給我們的。', '入殿脫鞋，近鼎垂手，出殿倒退。'], warm: ['你護過火。火記得，我也記得。', '守夜那晚你擋的那陣風，我看見了。', '大祝問起你。她很少問人。'] }),
    P_('yzu_buzhu', '玄燼', '火卜台的卜祝', 'priest', 'muddle', 7, { look: zhu({ head: 'topknot', hair: '#1a1416', hand: 'book', build: 'tall', mask: 1 }), pos: [82, 39], bed: [99, 38], sleep: [22, 6], sched: [[6, 82, 39, 1]],
      lines: ['骨頭燒裂的紋，比人說的話老實。', '灰裡埋著獸骨，乾透了的最好。拿三塊來。', '紋往東走，事從東來。你從哪來？', '銅叟數錢的聲音，蓋過骨頭裂的聲音。', '我卜過自己一回。紋斷了，就不卜了。'], warm: ['你的紋我看過。不說。說了就不準了。', '下回帶骨頭來，我替你卜一回路。'] }),
    P_('yzu_kuzhu', '銅叟', '藏火窟的守窟人', 'priest', 'stingy', 10, { shop: 'yzu_cave', brave: 1, look: zhu({ head: 'band', hat: '#1a1416', hair: '#1a1416', body: 'leather', cloth: '#5a2a1a', build: 'stout', back: 'box', mask: 1 }),
      pos: [100, 19], sched: [[0, 100, 19, 0]], lines: ['硫磺、黑炭，誰都能買。別的，看你是不是自己人。', '赤銅錠我也收，價錢比坊裡好。朱雀那邊……你不說，我不說。', '祝也要吃飯。吃飯要錢。', '卜祝那套，裂幾道紋就不用幹活了。', '火浣布一年就那幾匹，火鼠一窩才出一尺。'], warm: ['自己人，價錢好說。好說就是便宜一點點。', '窟裡你那盞燈，我替你擦過。這回不收錢。'] }),
    P_('yzu_menzhu', '石默', '祝壇山門的門祝', 'priest', 'alert', 6, { look: zhu({ head: 'pony', hair: '#2a2420', hand: 'broom', mask: 1 }), pos: [87, 46], bed: [102, 38], sleep: [22, 6], sched: [[6, 87, 46, 0]],
      lines: ['生人只到大殿前。殿裡的火，誰也不准碰。', '要進藏火窟，先掛火。掛火找大祝，大祝要看你替這盆火做過什麼。', '嗯。', '我哥在祝火台。話都讓他說了。'], warm: ['可以。', '……進去吧。（他往旁邊讓了一步。）'] })
  ];
})();
for (const d of YZU_NPCS) { DEF[d.id] = d; AFF_GIFT[d.id] = GIFT_JOB[d.job] || GIFT_JOB.drifter; }
// 人的地方色（沒有這一筆會被歸到渡陰關那一群）：灰、赭紅、黑
LW_REG.yanzhou = { c: ['#8a3a1e', '#6a5a4a', '#5a5048', '#a39a88', '#7a5a4a'], p: ['#3a2a22', '#3a3430'], y: ['#a39a88', '#c83a1a', '#5a5048'], h: [], b: [], dirty: .4 };
// 客店借宿：涼石炕；朱雀營房：朱雀令才讓睡
{ const L0 = fzLodge; fzLodge = function (e) {
  if (e.def !== 'yzu_inn') return L0(e);
  const c = lodgeCost(DEF[e.def].lodge); if (P.gold < c) { log('銀兩不夠。', 'bad'); return false; }
  P.gold -= c; log(`你付了 ${c} 兩。石炕摸上去是涼的，外頭的灰落在瓦上沙沙響，你躺下了。`, 'sys'); sleepUntilMorning({ bunk: 1 }); return true;
}; }

/* ---------- 勢力：炎祝部（總壇在這裡）、朱雀軍（鎮上的營） ---------- */
facOpen('yanzhu', { col: '#e07a2a', emblem: YZU_EMB.yanzhu,
  perks: [[5, 'yzu_lamp', '有交情', '守窟人肯賣祝火燈；卜祝替你火卜不收錢。'], [YZU.join, 'yzu_ember', '掛火', '可以找大祝掛火入部（帶一塊赤銅錠當供）：藏火窟開門，買得到火浣布、火浣布衣、火藥。'],
    [YZU.teach, 'sk_fire', '傳火', '掛了火、聲望 20，大祝肯傳〈祝火掌〉。']],
  how: [['yzu_ember', '護送祝火 +3'], ['yzu_coal', '守夜添炭 +1'], ['yzu_bone', '交卜骨 +2'], ['yzu_ingot', '赤銅私賣守窟人 +1']] });
facOpen('zhuque', { col: '#b5382c', emblem: YZU_EMB.zhuque,
  perks: [[3, 'ration', '軍需', '炎州營的校尉肯賣你水、乾糧、金創藥。'], [8, 'ui_coin', '朱雀令', '炎州軍需九折；營房的門讓你進，借宿不收錢。']],
  how: [['ui_coin', '守關查貨 +1～2'], ['yzu_rat', '清礦道 +2']] });

/* ---------- 熱 ---------- */
const YZU_HEAT_ST = [[90, '灼傷', '你身上燙得發疼，每走一步都在掉生命。快進屋、喝水。'], [70, '中暑', '你頭重腳輕，汗都流不出來了。找陰涼的地方、喝水。'], [40, '燥熱', '熱上來了，走得比平常累。喝口水，或者躲進屋裡、棚子下。'], [0, '', '']];
const yzuHeatSt = (v) => YZU_HEAT_ST.findIndex(s => v >= s[0]);   // 0 灼傷 1 中暑 2 燥熱 3 沒事
const yzuNear = (o, r, x, y) => { x = x === undefined ? P.x : x; y = y === undefined ? P.y : y; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (inb(x + dx, y + dy) && OB[K(x + dx, y + dy)] === o) return true; return false; };
const yzuShade = () => BIN[K(P.x, P.y)] >= 0 || yzuNear(O.YZU_SHED, 2);
function yzuHeatRate() {
  const H = YZU.heat, k = K(P.x, P.y); if (BIN[k] >= 0) return H.inside;
  const h = hour(), sun = h >= 10 && h < 16 ? H.day : h >= 7 && h < 19 ? H.warm : H.night, g = GR[k];
  let r = sun;
  if (sun > 0 && (g === G.YZU_BASALT || g === G.YZU_FLAG || g === G.YZU_STEP || g === G.YZU_CRUST)) r += H.rock;
  if (yzuNear(O.YZU_LAVA, 2)) r += H.lava2; else if (yzuNear(O.YZU_LAVA, 5)) r += H.lava5;
  if (yzuNear(O.YZU_SHED, 2)) r += H.shed;
  if (SHL_TIME.weatherHere(S.t) === 'heavyfog') r += H.rain;
  r += warmPts() * H.warmPt;
  if (r > 0 && P.eq.chest === 'yzu_robe') r *= 0.5;
  return r;
}
function yzuHeatTick(o) {
  const s = yzuS(), sleep = o && o.sleep, r = sleep ? YZU.heat.inside : yzuHeatRate();
  s.heat = clamp(s.heat + r * STEP_H, 0, 100);
  const st = yzuHeatSt(s.heat);
  if (st !== s.st) { if (st < s.st && YZU_HEAT_ST[st][1] && !P._away) { log(YZU_HEAT_ST[st][2], 'bad'); UI.float(P.x, P.y, YZU_HEAT_ST[st][1], '#ff8a4a'); } else if (st > s.st && st === 3 && !P._away) log('身上的熱退下去了。', 'good'); s.st = st; }
  if (sleep) return;
  if (st <= 2) P.fat = clamp(P.fat + (st === 2 ? 1.5 : 3) * STEP_H, 0, 100);
  if (st <= 1) { s.hacc += (st === 0 ? 6 : 2) * STEP_H; if (s.hacc >= 1) { const d = Math.floor(s.hacc); s.hacc -= d; P.hp = Math.max(1, P.hp - d); } }
}
// 喝水退熱；祝火燈點燈；黑炭添火種
{ const U0 = useItem; useItem = function (idx) {
  const it = P.inv[idx], id = it && it.id;
  if (id === 'yzu_lamp') {
    const L = P.lights && P.lights.yzu; if (L && L.until > S.t) { lightAdd('yzu', 0); log('你把祝火燈的蓋子扣上，火悶在裡頭。'); return; }
    if (!countItem('yzu_coal')) { log('祝火燈裡沒有炭。添一塊黑炭才點得起來。', 'bad'); return; }
    takeItems('yzu_coal', 1); lightAdd('yzu', SHL_DATA.DUN_LIGHT.torch.add + 1, 360); log('你往燈膛裡添了一塊黑炭，吹了兩口，燈亮了，紅紅的一團。', 'good'); passTime(2, {}); return;
  }
  if (id === 'yzu_coal' && S.yzu && S.yzu.esc) { removeItem(idx, 1); S.yzu.esc.f = Math.min(100, S.yzu.esc.f + YZU.coal); S.yzu.esc.warn = 0; log(`你掀開火種燈，添了一塊黑炭。火苗慢慢立起來了（火 ${Math.round(S.yzu.esc.f)}）。`, 'good'); passTime(2, {}); UI.refresh(); return; }
  const r = U0(idx);
  if (id === 'yzu_water' && S.yzu) { S.yzu.heat = Math.max(0, S.yzu.heat - YZU.water); log('涼水下肚，身上的熱退了一截。', 'good'); }
  return r;
}; }

/* ---------- 護送祝火 ---------- */
const YZU_DEST = { tai: ['鎮上的祝火台', O.YZU_ALTAR], cun: ['基山村的火塘', O.YZU_HEARTH] };
const yzuEscWhy = () => { const s = yzuS(); return s.esc ? '火種還在你手上' : s.escD === day() ? '今天的火種已經分過了' : ''; };
function yzuEscStart(to) {
  const s = yzuS(); if (yzuEscWhy()) return log(yzuEscWhy() + '。', 'bad');
  s.esc = { to, f: 100, warn: 0 }; s.escD = day(); addItem('yzu_ember', 1);
  log(`司火從祝火裡夾出一塊紅炭放進銅燈，交到你手上：「送到${YZU_DEST[to][0]}。灰落多了火就悶，記得添炭、躲棚子。」`, 'sys'); UI.refresh();
}
function yzuEscFail(why) { const s = yzuS(); s.esc = null; takeItems('yzu_ember', 9); s.last = 'esc_fail'; log(why, 'bad'); facLose('yanzhu', 1, '火種滅了'); UI.refresh(); }
function yzuEscTick() {
  const s = yzuS(), E = s.esc; if (!E) return;
  if (yzuShade()) return;
  let r = SHL_TIME.weatherHere(S.t) === 'heavyfog' ? YZU.esc.rain * (countItem('yzu_lamp') ? 0.5 : 1) : YZU.esc.fog;
  E.f -= r;
  if (E.f <= 0) return yzuEscFail('火種燈裡最後一點紅光被灰蓋住了。火滅了。');
  if (E.f < 35 && !E.warn) { E.warn = 1; log('火種的火苗矮下去了。背包裡點黑炭添火，或者躲進屋裡、棚子下。', 'bad'); UI.float(P.x, P.y, '火要滅了', '#ff8a4a'); }
}
function yzuEscArrive(to) {
  const s = yzuS(), E = s.esc; if (!E || E.to !== to) return false;
  const bonus = E.f >= 60 ? 5 : 0; s.esc = null; takeItems('yzu_ember', 9); s.last = 'esc_ok';
  P.gold += YZU.escPay + bonus; facRep('yanzhu', 3, '護送祝火');
  if (to === 'cun') addItem('yzu_cake', 2);
  log(`你把火種倒進${YZU_DEST[to][0]}，火「呼」地一聲竄起來。${to === 'cun' ? '村長塞給你兩個灰餅。' : '守火人朝你拱了拱手。'}司火答應的 ${YZU.escPay + bonus} 兩${bonus ? '（火還旺，多給 5 兩）' : ''}也到了手。`, 'good');
  UI.refresh(); return true;
}
// 帶著火種離開炎州：火滅
{ const G0 = gotoMap; gotoMap = function (id, x, y) { if (S && S.yzu && S.yzu.esc && id !== 'yanzhou') yzuEscFail('出了炎州，路上沒有棚子，火種燈半路就滅了。'); return G0(id, x, y); }; }

/* ---------- 地火（畢方走過的地方）、灰雨嗆人 ---------- */
function yzuFlames() {
  const s = yzuS(); let ch = false;
  for (const k in s.fl) { if (s.fl[k] <= S.t) { if (OB[k] === O.YZU_FLAME) OB[k] = 0; delete s.fl[k]; ch = true; } else if (!OB[k]) { OB[k] = O.YZU_FLAME; OVAR[k] = k % 2; ch = true; } }
  for (const e of S.ents) {
    if (e.dead || e.mon !== 'yzu_bifang' || !e.aw || rnd() >= 0.5) continue;
    const k = K(e.x, e.y); if (OB[k] || ROAD[k] || BIN[k] >= 0) continue;
    s.fl[k] = S.t + 20; OB[k] = O.YZU_FLAME; OVAR[k] = k % 2; ch = true;
  }
  if (ch) yzuLights();
  const pk = K(P.x, P.y); if (OB[pk] === O.YZU_FLAME && !P._away) { const d = xiFire(P.eq.chest === 'yzu_robe' ? 1 : 3); P.hp = Math.max(1, P.hp - d); s.heat = Math.min(100, s.heat + 4); UI.float(P.x, P.y, '-' + d, '#ff7a2a'); log('腳底下的灰燒起來了！', 'bad'); }
}
function yzuChoke() {
  const s = yzuS(); if (P._away || SHL_TIME.weatherHere(S.t) !== 'heavyfog' || yzuShade() || P.eq.head === 'mask') return;
  P.fat = clamp(P.fat + 3 * STEP_H, 0, 100);
  if (s.choke !== day()) { s.choke = day(); log('灰雨落下來了，灰往鼻子裡鑽，嗆得你直咳。蒙上口鼻（水鋪有蒙面巾）、或者找個棚子躲一躲。', 'bad'); }
}
function yzuLights() { LIGHTS.length = 0; for (let k = 0; k < MW * MH; k++) { const o = OB[k]; if (o && ODEF[o].l) LIGHTS.push({ x: k % MW, y: (k / MW) | 0, r: ODEF[o].l, o }); } }

/* ---------- 每刻 ---------- */
function yanzhouTick(o) {
  yzuS();
  for (const id in YZU_SHOPS) if (!S.shops[id]) { S.shops[id] = SHOPS[id].stock.map(([i, n]) => ({ id: i, n })); shopCash(id); }
  yzuFlames();
  if (P._away && !(o && o.sleep)) { S.yzu.heat = Math.max(0, S.yzu.heat - 6 * STEP_H); return; }   // 路上（出口、跟著別人走）不算
  yzuHeatTick(o);
  if (o && o.sleep) return;
  yzuEscTick(); yzuChoke();
}

/* ---------- 頭上按鈕 ---------- */
Object.assign(HB, { yzu_esc: ['yzu_ember', '火種'], yzu_watch: ['yzu_coal', '守夜'], yzu_bone: ['yzu_bone', '卜骨'], yzu_bu: ['ui_rumor', '火卜'], yzu_join: ['yzu_ember', '掛火'],
  yzu_smelt: ['yzu_ingot', '冶銅'], yzu_pot: ['yzu_pot', '打壺'], yzu_gate: ['ui_coin', '守關'], yzu_rat: ['yzu_rat', '清礦道'], yzu_well: ['ui_explore', '清井'] });
const yzuWatchWhy = () => { const h = hour(); return h < 20 ? '入夜再來（20 點以後）' : yzuS().watch === day() ? '今晚已經守過了' : ''; };
const yzuGateWhy = () => { const h = hour(); return h < 8 || h >= 18 ? '白天才守關（8–18 點）' : yzuS().gate === day() ? '今天已經守過一班了' : ''; };
const yzuWellWhy = () => (SHL_TIME.weatherHere(S.t) === 'heavyfog' ? '灰雨天清不了，清了又堵' : day() - yzuS().well < 3 ? '前兩天才清過' : '');
{ const to0 = talkOpts; talkOpts = function (e, sub, atk) {
  const o = to0(e, sub, atk); if (sub || e.k !== 'npc' || e.st === 's' || !/^yzu_/.test(e.def)) return o;
  const s = yzuS(), i0 = o.findIndex(x => x.act === 'gift' || x.act === 'crime'), at = i0 < 0 ? o.length : i0, add = (x) => o.splice(at, 0, x);
  if (e.def === 'yzu_sihuo') { const w = yzuEscWhy(); add({ act: 'yzu_esc', label: '領火種護送', extra: w || '送到祝火台或基山村・炎祝部 +3', dis: !!w }); const w2 = yzuWatchWhy(); add({ act: 'yzu_watch', label: '守夜添炭', extra: w2 || '守到天亮・有工錢', dis: !!w2 }); }
  if (e.def === 'yzu_buzhu') { const n = countItem('yzu_bone'); add({ act: 'yzu_bone', label: '交三塊卜骨', extra: n >= 3 ? '炎祝部 +2・有賞' : `身上 ${n}／3 塊`, dis: n < 3 }); const free = repOf('yanzhu') >= 5; add({ act: 'yzu_bu', label: '請他火卜', extra: s.bu === day() ? '今天卜過了' : free ? '不收錢' : '3 兩', dis: s.bu === day() }); }
  if (e.def === 'yzu_dazhu' && !s.joined) { const w = repOf('yanzhu') < YZU.join ? `炎祝部聲望 ${YZU.join}（現在 ${Math.floor(repOf('yanzhu'))}）` : !countItem('yzu_ingot') ? '要一塊赤銅錠當供' : ''; add({ act: 'yzu_join', label: '掛火入部', extra: w || '供一塊赤銅錠', dis: !!w }); }
  if (e.def === 'yzu_jiaomei') { const n = countItem('yzu_ore'), c = countItem('yzu_coal'); add({ act: 'yzu_smelt', label: '冶銅錠', extra: n >= 2 && c ? `${YZU.smelt} 兩・1 小時` : `要兩塊赤銅礦、一塊黑炭（${n}／2、${c}／1）`, dis: !(n >= 2 && c) });
    const g = countItem('yzu_ingot'); add({ act: 'yzu_pot', label: '打赤銅壺', extra: g >= 2 ? `${YZU.pot} 兩・2 小時` : `要兩塊赤銅錠（${g}／2）`, dis: g < 2 }); }
  if (e.def === 'yzu_cap') { const w = yzuGateWhy(); add({ act: 'yzu_gate', label: '守一班關', extra: w || '2 小時・朱雀軍 +1～2', dis: !!w });
    const r = s.rat; add({ act: 'yzu_rat', label: r.st === 2 ? '回報：礦道清了' : '清礦道的火鼠', extra: r.st === 1 ? `打了 ${r.n}／3 隻` : r.st === 2 ? `${YZU.ratPay} 兩・朱雀軍 +2` : '打三隻火鼠', dis: r.st === 1 }); }
  if (e.def === 'yzu_elder') { const w = yzuWellWhy(); add({ act: 'yzu_well', label: '幫忙清井', extra: w || `2 小時・${YZU.wellPay} 兩`, dis: !!w }); }
  return o;
}; }
{ const ip0 = interactPanel; interactPanel = function (e, line) {
  ip0(e, line); if (!e || !HEAD || HEAD.e !== e || !HEAD.on) return;
  HEAD.on.yzu_esc = function () { UI.choice('護送火種', '司火指了指兩條路：鎮上的祝火台近一點；基山村遠，村裡的火塘也等著。\n落灰會壓火，灰雨壓得更快。背包裡點黑炭添火，躲進屋或棚子下就不壓。帶著祝火燈，灰雨裡壓得慢一半。', [['送祝火台', () => yzuEscStart('tai')], ['送基山村', () => yzuEscStart('cun')], ['再想想']]); };
  HEAD.on.yzu_watch = function () { yzuWatch(); };
  HEAD.on.yzu_bone = function () { this.line = yzuBoneGive(); };
  HEAD.on.yzu_bu = function () { this.line = yzuBu(); };
  HEAD.on.yzu_join = function () { this.line = yzuJoin(); };
  HEAD.on.yzu_smelt = function () { yzuSmelt(); this.line = lastLog(); };
  HEAD.on.yzu_pot = function () { yzuPot(); this.line = lastLog(); };
  HEAD.on.yzu_gate = function () { yzuGate(); };
  HEAD.on.yzu_rat = function () { this.line = yzuRat(); };
  HEAD.on.yzu_well = function () { yzuWell(); this.line = lastLog(); };
}; }
// 守夜添炭：入夜到天亮守在大殿，半夜風灌進來，三個選項
function yzuWatch() {
  const w = yzuWatchWhy(); if (w) return log(w + '。', 'bad');
  headClose(); const s = yzuS(); s.watch = day();
  P.x = 85; P.y = 30; P._path = null; passTime(Math.max(2, (24 - hour()) * 60), { safe: 1 });
  if (S.over || S.arrest) return;
  const end = (pay, rep, t, k) => { passTime(Math.max(2, ((29 - hour()) % 24) * 60), { safe: 1 }); P.gold += pay; if (rep) facRep('yanzhu', rep, '守夜添炭'); s.last = k; log(t, rep ? 'good' : 'sys'); UI.refresh(); };
  UI.choice('殿裡起風了', '半夜，一陣風從殿門灌進來，灰撲進鼎裡，祝火一下矮了一截。', [
    ['添炭', () => { if (!countItem('yzu_coal')) return end(3, 0, '你身上沒有黑炭，只能看著火矮下去，等司火來添。天亮她給了你 3 兩，臉色不大好看。', 'watch_none'); takeItems('yzu_coal', 1); end(YZU.watchPay, 1, `你往鼎裡添了一塊黑炭，火又竄了起來。天亮司火給了你 ${YZU.watchPay} 兩。`, 'watch_coal'); }],
    ['用身子擋風', () => { P.hp = Math.max(1, P.hp - 6); s.heat = Math.min(100, s.heat + 20); end(YZU.watchPay, 1, `你張開手站在殿門口，擋了半小時的風，背上燙得起泡。火保住了。天亮司火給了你 ${YZU.watchPay} 兩。`, 'watch_body'); }],
    ['不管它', () => end(3, 0, '火矮了一半，天亮前司火自己起來添了炭。她給了你 3 兩，一句話也沒說。', 'watch_none')]
  ]);
}
function yzuBoneGive() {
  if (countItem('yzu_bone') < 3) return '「三塊。少一塊，紋就看不全。」';
  takeItems('yzu_bone', 3); const s = yzuS(); s.bone++; P.gold += YZU.bonePay; facRep('yanzhu', 2, '交卜骨'); s.last = 'bone';
  log(`卜祝收下三塊卜骨，給了你 ${YZU.bonePay} 兩。`, 'good'); UI.refresh(); return '「乾透了，好骨。」';
}
// 火卜：明後兩天的天（落灰還是灰雨）、蠱雕在不在巢裡
function yzuBu() {
  const s = yzuS(); if (s.bu === day()) return '「一天只卜一回。」';
  const free = repOf('yanzhu') >= 5; if (!free) { if (P.gold < 3) return '「三兩。」'; P.gold -= 3; }
  s.bu = day(); const nm = (d) => (SHL_TIME.weatherHere((day() + d) * 1440 + 720, 'yanzhou') === 'heavyfog' ? '灰雨' : '落灰');
  const gd = S.ents.some(e => e.mon === 'yzu_gudiao' && !e.dead);
  UI.refresh();
  return `（卜祝把骨頭放進銅盤，裂紋「啪」地一聲走開。）「明天${nm(1)}，後天${nm(2)}。${gd ? '河邊有東西在哭，別往東南去。' : '河邊那東西，這幾天不在。'}」`;
}
// 掛火：只有大祝能做
function yzuJoin() {
  const s = yzuS(); if (s.joined) return '「你已經是火裡的人了。」';
  if (repOf('yanzhu') < YZU.join) return '「火還不認得你。替這盆火多做幾件事再來。」';
  if (!countItem('yzu_ingot')) return '「掛火要供一塊赤銅。山給我們銅，我們還山一塊。」';
  takeItems('yzu_ingot', 1); s.joined = 1; facRep('yanzhu', 2, '掛火'); s.last = 'join';
  log('大祝把赤銅錠放進祝火裡，拿炭在你額上點了一點灰：「從今天起，你是火裡的人。」藏火窟的門對你開了。', 'good');
  UI.float(P.x, P.y, '掛火', '#ff9a3a'); UI.refresh(); return '「火認得你了。去吧。」';
}
// 冶銅、打壺（赤銅坊的爐頭）
function yzuSmelt() {
  if (countItem('yzu_ore') < 2 || !countItem('yzu_coal')) return log('要兩塊赤銅礦、一塊黑炭。', 'bad');
  if (P.gold < YZU.smelt) return log('銀兩不夠。', 'bad');
  if (!passTime(60, {})) return log('你被打斷了。', 'bad');
  P.gold -= YZU.smelt; takeItems('yzu_ore', 2); takeItems('yzu_coal', 1); addItem('yzu_ingot', 1); gainProf('duan', 2);
  log(`焦眉把礦砸碎丟進爐裡，拉了 1 小時的風箱。銅水倒進模子，冷下來是一塊紅亮的赤銅錠。（${YZU.smelt} 兩）`, 'good'); UI.refresh();
}
function yzuPot() {
  if (countItem('yzu_ingot') < 2) return log('要兩塊赤銅錠。', 'bad');
  if (P.gold < YZU.pot) return log('銀兩不夠。', 'bad');
  if (!passTime(120, {})) return log('你被打斷了。', 'bad');
  P.gold -= YZU.pot; takeItems('yzu_ingot', 2); addItem('yzu_pot', 1); gainProf('duan', 4);
  log(`2 小時的敲打，焦眉在壺身上鏨了一道火紋：「拿去。南山人家嫁女兒，就要這個。」（${YZU.pot} 兩）`, 'good'); UI.refresh();
}
// 守關查貨：站兩個時辰，過來一個人，三種
const YZU_GATE = {
  merchant: ['一個從青丘來的行商，趕著一頭驢，貨單上寫著紅葉、桂酒。', [['放行', 'zq1'], ['翻一翻', 'zq1s']]],
  powder: ['炎祝部的挑夫挑著兩擔東西，用油布蓋著，一股硫磺味。他拿不出朱雀令：「是大殿要的，祝火台等著用。」', [['扣下火藥', 'take'], ['放他過去', 'let']]],
  copper: ['一個趕板車的漢子，車上是一捆捆柴。你一腳踢到車底，聲音不對——底板夾層裡是赤銅錠。他塞過來一個錢袋：「十兩，就當沒看見。」', [['扣下私銅', 'seize'], ['收錢放行', 'bribe']]]
};
function yzuGate() {
  const w = yzuGateWhy(); if (w) return log(w + '。', 'bad');
  headClose(); const s = yzuS(); s.gate = day();
  P.x = 56; P.y = 16; P._path = null;
  if (!passTime(120, { safe: 1 })) return;
  const kind = yzuF('gate') || pick(['merchant', 'merchant', 'powder', 'copper']), G0 = YZU_GATE[kind];
  const res = {
    zq1: () => { P.gold += YZU.gatePay; facRep('zhuque', 1, '守關'); log(`行商謝了一聲走了。一班守完，校尉給了你 ${YZU.gatePay} 兩。`, 'good'); },
    zq1s: () => { P.gold += YZU.gatePay; facRep('zhuque', 1, '守關'); log(`翻了一遍，全是紅葉跟酒。行商嘀咕著走了。一班守完，校尉給了你 ${YZU.gatePay} 兩。`, 'good'); },
    take: () => { P.gold += YZU.gatePay + 6; facRep('zhuque', 2, '扣下祝部的火藥'); facRep('yanzhu', s.joined ? -3 : -2, '扣了祝部的火藥'); log(`你叫人把兩擔火藥扣進營裡。挑夫狠狠看了你一眼，往山上去了。校尉多給了你 6 兩。`, 'good'); },
    let: () => { P.gold += YZU.gatePay; facRep('yanzhu', 1, '放祝部的挑夫過關'); log(`挑夫朝你點點頭，挑著擔子進鎮了。這一班的錢照給：${YZU.gatePay} 兩。`, 'sys'); },
    seize: () => { P.gold += YZU.gatePay + 12; facRep('zhuque', 2, '扣下私銅'); log(`私銅扣下了，漢子被押進營房。校尉拍拍你的肩：「好眼力。」多給了你 12 兩。`, 'good'); },
    bribe: () => { P.gold += YZU.gatePay + 10; if (rnd() < 0.5 || yzuF('bribeSeen')) { facRep('zhuque', -2, '收錢放走私銅'); log('你收了錢。過了半小時，營門的兵把這件事告訴了校尉。', 'bad'); } else log('你收了錢，漢子趕著車走了。沒人看見。', 'sys'); }
  };
  UI.choice('守關', G0[0], G0[1].map(([t, k]) => [t, () => { s.last = 'gate_' + k; res[k](); UI.refresh(); }]));
}
function yzuRat() {
  const r = yzuS().rat;
  if (r.st === 0) { r.st = 1; r.n = 0; log('校尉要你清掉礦道口的火鼠：三隻。', 'sys'); return '「礦道口的火鼠咬傷了三個礦工。去打三隻回來，我給你二十兩。」'; }
  if (r.st === 1) return `「還有 ${3 - r.n} 隻。」`;
  r.st = 0; r.n = 0; P.gold += YZU.ratPay; facRep('zhuque', 2, '清礦道'); yzuS().last = 'rat'; UI.refresh();
  log(`校尉給了你 ${YZU.ratPay} 兩。`, 'good'); return '「礦工明天可以下坑了。朱雀軍記你一份。」';
}
function yzuWell() {
  const w = yzuWellWhy(); if (w) return log(w + '。', 'bad');
  if (!passTime(120, {})) return log('你被打斷了。', 'bad');
  yzuS().well = day(); P.gold += YZU.wellPay; addItem('yzu_cake', 2); yzuS().last = 'well';
  log(`你掀開井蓋，一桶一桶把灰泥吊上來，2 小時後井底見了水。老村長給了你 ${YZU.wellPay} 兩、兩個灰餅。`, 'good'); UI.refresh();
}

/* ---------- 傳授：大祝傳〈祝火掌〉（掛了火、炎祝部聲望 20） ---------- */
skDef({ id: 'yzu_zhuhuo', prof: 'quan', lv: 15, kind: 'act', way: 'teach', n: '祝火掌', ic: 'sk_fire',
  d: '掌心先在祝火上過一過再拍出去：90% 傷害、不看護甲，對方灼燒三息（每息 −3）。技能列上按。冷卻 4 手、疲累 4。',
  teach: [{ who: 'yzu_dazhu', fee: 40, hrs: 4, why: () => (yzuS().joined ? '' : '要先掛火入部') || (repOf('yanzhu') >= YZU.teach ? '' : `要炎祝部聲望 ${YZU.teach}（現在 ${Math.floor(repOf('yanzhu'))}）`) }],
  cd: 4, fat: 4, hv: 100,
  run(ctx) { const t = weTgt(ctx); if (!t) return; const d = ctx.hit(t, 0.9, { noArmor: true, label: '祝火掌' }); if (d > 0 && weAlive(t)) { t.poison = Math.max(t.poison || 0, 3); log(`${FOE[t.mon] ? FOE[t.mon].name : '對方'}身上燒了起來。`, 'good'); } } });   // shortcut: 灼燒借用中毒的每息扣血（−3），圖示也是中毒的；要分開時在 combat.js 的每息結算加一種
WC_SAY.yzu_dazhu = ['「火不是拿來打人的。可有人要滅火，你得讓他知道燙。」', '（大祝握著你的手腕，在祝火上一過、一拍，一遍一遍，4 小時。你的掌心紅了，沒起泡。）'];

/* ---------- 物件 ---------- */
const yzuHint = (act, st, t, off) => ({ how: '撞上去', act, t: t || '', st: st || '', off: !!off });
Object.assign(ODEF[O.YZU_LAVA], { use() { yzuS().heat = Math.min(100, yzuS().heat + 10); UI.info('熔岩', '橘紅的岩漿慢慢往東流，表面浮著一層黑殼，一碰就碎。熱浪撲到臉上，眉毛都要燒起來。\n\n（過不去。靠近熔岩熱漲得很快。）'); }, hint() { return yzuHint('看', '過不去，很燙', '', true); } });
Object.assign(ODEF[O.YZU_BRIDGE], { use() { UI.info('斷橋', '一座黑石拱橋，中間塌了一大截，斷口底下就是岩漿。\n對岸往南是焚獄的方向，冒著黑煙。\n\n（橋斷了，過不去。）'); }, hint() { return yzuHint('看斷橋', '過不去', '', true); } });
Object.assign(ODEF[O.YZU_ETERNAL], { use() { UI.info('祝火', '三足銅鼎裡的火有一人高，紅裡透金。鼎身鑄著一團火紋。\n門祝說，這盆火從天裂那年就沒熄過。\n\n（殿裡的火，誰也不准碰。要護送火種，找司火。）'); }, hint() { return yzuHint('看'); } });
Object.assign(ODEF[O.YZU_ALTAR], { use() { if (yzuEscArrive('tai')) return; UI.info('祝火台', '方石台頂上一團火，四角的小柱刻著火紋。台下擺著幾碗灰餅、一盞水，是鎮上人供的。' + (yzuS().esc ? '\n\n（你的火種是送去基山村的。）' : '')); }, hint() { const e = S.yzu && S.yzu.esc; return yzuHint(e && e.to === 'tai' ? '把火種倒進去' : '看', e && e.to === 'tai' ? '護送的終點' : ''); } });
Object.assign(ODEF[O.YZU_HEARTH], { use() { if (yzuEscArrive('cun')) return; UI.info('火塘', '一圈黑石圍著炭火，村裡人輪流守著。牆上掛著幾張祝火符。' + (yzuS().esc ? '\n\n（你的火種是送去祝火台的。）' : '')); }, hint() { const e = S.yzu && S.yzu.esc; return yzuHint(e && e.to === 'cun' ? '把火種倒進去' : '看', e && e.to === 'cun' ? '護送的終點' : ''); } });
Object.assign(ODEF[O.YZU_GATE], { use() { UI.info('祝壇山門', '兩根黑石柱，門額上一團紅金的火——炎祝部的徽。\n\n柱上刻著三行字：\n「生人：到大殿前、火卜台。守窟人只賣硫磺、黑炭。」\n「有交情（炎祝部聲望 5）：祝火燈。」\n「掛了火的自己人：藏火窟。火浣布、火浣布衣、火藥。」'); }, hint() { return yzuHint('看門上的字'); } });
Object.assign(ODEF[O.YZU_CAVE], {
  use() {
    const s = yzuS();
    if (!s.joined) return UI.info('藏火窟', '洞口橫著一道銅閂，兩只火盆燒得正旺。裡頭黑沉沉的，有一股熱風往外吹。\n守窟人：「掛了火的才進得去。」');
    if (!s.gift) { s.gift = 1; addItem('yzu_lamp', 1); log('守窟人拉開銅閂讓你進去。洞裡一排排石龕，每一龕裡一盞燈。他取下一盞塞給你：「掛火的見面禮。」', 'good'); UI.refresh(); return; }
    UI.info('藏火窟', '洞裡一排排石龕，每一龕一盞燈，燈下壓著一張寫了名字的布條。守窟人說，那是每一個掛過火的人。\n你的那一盞也在裡頭。');
  },
  hint() { return yzuHint(yzuS().joined ? '進窟' : '看', yzuS().joined ? '' : '掛了火的才進得去', '', !yzuS().joined); }
});
Object.assign(ODEF[O.YZU_DIVINE], { use() { const e = S.ents.find(q => q.def === 'yzu_buzhu' && !q.dead); if (e && mdist(e, P) <= 4) UI.interact(e); else UI.info('火卜台', '圓石台上一塊燒裂的肩骨，一只銅盤。卜祝不在。'); }, hint() { return yzuHint('找卜祝'); } });
Object.assign(ODEF[O.YZU_ADIT], { use() { UI.info('礦道口', '木框撐著的黑洞，熱氣一陣一陣往外噴，裡頭有吱吱聲。\n礦工頭說：「裡頭的火鼠沒清乾淨，誰也不准下去。」\n\n（礦道進不去；礦石在礦場地上挖。）'); }, hint() { return yzuHint('看', '進不去', '', true); } });
Object.assign(ODEF[O.YZU_CAKESTALL], { use() { const e = S.ents.find(q => q.def === 'yzu_cakewife' && !q.dead); if (e && mdist(e, P) <= 3) UI.interact(e); else UI.info('灰餅攤', '鐵鍋還是溫的，攤主不在。'); }, hint() { return yzuHint('找攤主'); } });
Object.assign(ODEF[O.YZU_SHED], { use() { UI.info('避灰棚', '四根木柱撐一張舊氈子，氈子上積了一寸厚的灰。\n\n（站在棚子底下：灰雨嗆不到你，熱漲得慢，火種也不會被灰壓。）'); }, hint() { return yzuHint('看', '底下能躲灰'); } });
Object.assign(ODEF[O.YZU_CHECK], { use() { UI.info('北口關卡', '一道紅白相間的橫桿，一面小朱雀旗。\n木牌：「過關之貨，一律查驗。火藥、私銅，扣。朱雀令者免查。」'); }, hint() { return yzuHint('看'); } });

/* ---------- 生成 ---------- */
function buildYanzhou() {
  GR = new Uint16Array(MW * MH).fill(G.YZU_ASH); OB = new Uint16Array(MW * MH); ROAD = new Uint8Array(MW * MH); ZN = new Int16Array(MW * MH).fill(-1); BIN = new Int16Array(MW * MH).fill(-1);
  const put = (x, y, o, v) => { if (!inb(x, y)) return; OB[K(x, y)] = o; if (v !== undefined) OVAR[K(x, y)] = v; };
  const gset = (x, y, g) => { if (inb(x, y)) GR[K(x, y)] = g; };
  const rect = (x0, y0, x1, y1, fn) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inb(x, y)) fn(x, y); };
  const road = (g) => (x, y) => { gset(x, y, g); ROAD[K(x, y)] = 1; };
  const sign = (x, y, t) => { put(x, y, O.SIGN); SIGNS[K(x, y)] = t; };
  // 地：灰地上一片片黑石、焦土；南邊熔岩殼；礦場赤土
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const n = vnoise(x / 7, y / 7, 3291);
    if (n > .64) gset(x, y, G.YZU_BASALT); else if (y > 56 && n < .3) gset(x, y, G.YZU_SCORCH);
    if (((x - 14) / 11) ** 2 + ((y - 50) / 10) ** 2 + (vnoise(x / 3, y / 3, 3292) - .5) * .6 < 1) gset(x, y, G.YZU_ORE);
  }
  // 岩漿河：中線上下各兩格熔岩，北岸一格熔岩殼；南岸往下全是熔岩殼與岩壁
  for (let x = 0; x < MW; x++) { const c = yzuCy(x); gset(x, c - 3, G.YZU_CRUST); for (let y = c - 2; y <= c + 1; y++) { gset(x, y, G.YZU_LAVAG); put(x, y, O.YZU_LAVA, (x * 3 + y) % 4); } for (let y = c + 2; y < MH; y++) gset(x, y, G.YZU_CRUST); }
  // 路：北口灰道、鎮上兩條街、往南的路、往祝壇、往礦場、往基山村
  rect(55, 0, 56, 16, road(G.YZU_BASALT)); rect(55, 17, 56, 39, road(G.YZU_FLAG)); rect(28, 27, 76, 28, road(G.YZU_FLAG));
  rect(55, 40, 56, 45, road(G.YZU_BASALT)); rect(41, 46, 86, 47, road(G.YZU_BASALT)); rect(41, 48, 42, 60, road(G.YZU_BASALT));
  rect(12, 27, 27, 28, road(G.YZU_BASALT)); rect(13, 29, 14, 46, road(G.YZU_BASALT));
  // 火山祝壇：黑石台地，兩道石階，中路往上到大殿；東路往藏火窟
  rect(78, 13, 105, 43, (x, y) => gset(x, y, G.YZU_BASALT)); rect(78, 36, 105, 36, (x, y) => gset(x, y, G.YZU_STEP)); rect(78, 42, 105, 42, (x, y) => gset(x, y, G.YZU_STEP));
  rect(85, 34, 86, 45, road(G.YZU_STEP)); rect(87, 34, 100, 35, road(G.YZU_FLAG)); rect(100, 18, 101, 33, road(G.YZU_FLAG)); rect(87, 42, 99, 43, (x, y) => { ROAD[K(x, y)] = 1; });
  // 鎮上：祝火台的石坪、朱雀營的夯土
  rect(62, 31, 74, 38, (x, y) => gset(x, y, G.YZU_FLAG)); rect(27, 31, 45, 38, (x, y) => gset(x, y, G.YZU_SCORCH));
  // 建築
  for (const b of YZU_BLD) {
    const bi = BIDX[b.id], x1 = b.x + b.w - 1, y1 = b.y + b.h - 1;
    rect(b.x, b.y, x1, y1, (x, y) => { ZN[K(x, y)] = bi; BIN[K(x, y)] = bi; gset(x, y, b.floor); put(x, y, x === b.x || x === x1 || y === b.y || y === y1 ? b.wall : 0); });
    for (const [x, y, d] of b.doors) { put(x, y, O.DOOR); DOORS[K(x, y)] = Object.assign({ b: bi }, d); }
    for (const [x, y] of b.wins) put(x, y, O.WIN_S);
  }
  // 屋裡
  put(43, 19, O.BED); for (const x of [35, 36, 37, 38]) put(x, 19, O.QQ_MAT); put(40, 20, O.TABLE); put(41, 20, O.CHAIR); put(35, 23, O.STOVE); put(43, 23, O.YZU_WATERJAR);   // 客店：涼石炕
  put(51, 20, O.BED); put(47, 20, O.STOVE); put(47, 23, O.BARREL);
  put(60, 20, O.YZU_FURNACE); put(62, 20, O.ANVIL); put(67, 19, O.BED); put(65, 19, O.SHELF); put(59, 23, O.YZU_SLAG, 0); put(67, 23, O.CRATE);
  for (const x of [71, 72, 73]) put(x, 20, O.YZU_WATERJAR); put(75, 20, O.BED);
  for (const x of [29, 31, 33]) put(x, 33, O.BED); put(35, 35, O.CRATE); put(29, 36, O.BARREL);
  put(33, 55, O.BED); put(35, 55, O.BED); put(37, 57, O.STOVE); for (const x of [45, 47, 49]) put(x, 54, O.BED); put(45, 56, O.TABLE);
  for (const [x, y] of [[81, 23], [91, 23], [81, 31], [91, 31]]) put(x, y, O.YZU_PILLAR); put(86, 27, O.YZU_ETERNAL); put(85, 27, O.WIDE); put(87, 27, O.WIDE);
  for (const [x, y] of [[80, 22], [92, 22]]) put(x, y, O.YZU_FIREBOWL);
  for (const x of [96, 99, 102]) put(x, 38, O.BED); put(97, 40, O.TABLE); put(101, 40, O.SHELF);
  // 北口灰道：半埋的車、腳印、關卡；入口木牌
  put(51, 6, O.YZU_CART); put(57, 9, O.YZU_PRINT, 0); put(54, 12, O.YZU_PRINT, 1); put(57, 5, O.YZU_PRINT, 1);
  put(53, 16, O.YZU_CHECK); put(57, 13, O.YZU_SHED);
  sign(57, 1, '「往青丘」\n往北約 8 小時。路上沒有人家，帶夠乾糧和水。');
  sign(54, 17, '「炎州」\n西：朱雀營　東：祝火台　北街：客店、赤銅坊、水鋪\n西去赤銅礦場，南下基山村，東上火山祝壇。\n水要買。灰雨天蒙上口鼻。');
  // 朱雀營：木柵（橫、直、轉角），營門兩邊拒馬、營裡兩面朱雀旗、校尉的桌子
  rect(26, 30, 46, 39, (x, y) => { const edge = x === 26 || x === 46 || y === 30 || y === 39; if (!edge || (y === 30 && (x === 36 || x === 37))) return; put(x, y, O.YZU_PALI, (x === 26 || x === 46) && (y === 30 || y === 39) ? 2 : x === 26 || x === 46 ? 1 : 0); });
  put(33, 29, O.CHEVAL); put(39, 29, O.CHEVAL); put(39, 31, O.QK_ZQFLAG); put(44, 31, O.QK_ZQFLAG); put(41, 34, O.TABLE); put(43, 36, O.YZU_FIREBOWL);
  sign(40, 29, '「朱雀軍炎州營」\n營房閒人不進（朱雀令者可）。\n差事找校尉：守關、清礦道。');
  // 祝火台：石台、兩盆火、兩面炎祝部旗
  put(68, 35, O.YZU_ALTAR); put(67, 35, O.WIDE); put(69, 35, O.WIDE); put(63, 32, O.YZU_FIREBOWL); put(73, 32, O.YZU_FIREBOWL); put(62, 31, O.YZU_ZFLAG); put(74, 31, O.YZU_ZFLAG);
  // 街上：灰餅攤、蓋著的井、避灰棚
  put(48, 30, O.YZU_CAKESTALL); put(47, 30, O.WIDE); put(49, 30, O.WIDE); put(59, 32, O.YZU_WELL); put(51, 33, O.YZU_SHED); put(50, 33, O.WIDE); put(52, 33, O.WIDE);
  // 往南的路上兩個避灰棚
  put(50, 44, O.YZU_SHED); put(70, 44, O.YZU_SHED);
  // 基山村：火塘、蓋著的井、避灰棚、村口木牌
  put(39, 61, O.YZU_HEARTH); put(38, 57, O.YZU_WELL); put(45, 63, O.YZU_SHED);
  sign(43, 51, '「基山村」\n火塘的火是祝部送的。\n井口的石板別掀——灰會掉進去。');
  // 赤銅礦場：岩壁、礦道口、礦車、渣堆、避灰棚、噴氣孔
  rect(2, 37, 12, 39, (x, y) => put(x, y, O.YZU_CLIFF, (x + y) % 3)); rect(2, 40, 6, 41, (x, y) => put(x, y, O.YZU_CLIFF, (x + y) % 3)); rect(10, 40, 12, 41, (x, y) => put(x, y, O.YZU_CLIFF, (x + y) % 3));
  put(8, 41, O.YZU_ADIT); put(7, 41, O.WIDE); put(9, 41, O.WIDE);
  put(11, 44, O.YZU_MINECART); put(17, 43, O.YZU_MINECART); put(20, 44, O.YZU_SLAG, 0); put(21, 52, O.YZU_SLAG, 1); put(4, 49, O.YZU_SLAG, 1); put(16, 49, O.YZU_SHED);
  sign(15, 30, '「赤銅礦場」\n礦道口火鼠未清，不准下。\n赤銅礦：赤銅坊冶，礦工頭收。');
  // 火山祝壇：山門那一排是岩壁，只留中路；山門、旗、火盆；藏火窟在東北的岩壁上
  rect(77, 44, 106, 44, (x, y) => { if (x < 84 || x > 87) put(x, y, O.YZU_CLIFF, (x + y) % 3); });
  put(84, 44, O.YZU_GATE); put(87, 44, O.WIDE); put(83, 45, O.YZU_ZFLAG); put(88, 45, O.YZU_ZFLAG);
  rect(77, 12, 77, 43, (x, y) => put(x, y, O.YZU_CLIFF, (x + y) % 3)); rect(106, 12, 106, 43, (x, y) => put(x, y, O.YZU_CLIFF, (x + y) % 3)); rect(77, 12, 106, 12, (x, y) => put(x, y, O.YZU_CLIFF, (x + y) % 3));
  rect(78, 13, 105, 16, (x, y) => { if (x < 98 || x > 102 || y < 15) put(x, y, O.YZU_CLIFF, (x + y) % 3); });
  rect(98, 15, 102, 16, (x, y) => put(x, y, O.YZU_CLIFF, (x + y) % 3)); put(100, 17, O.YZU_CAVE); put(99, 17, O.WIDE); put(101, 17, O.WIDE);
  for (const [x, y] of [[84, 40], [87, 40], [84, 37], [87, 37], [98, 21], [103, 21], [83, 35]]) put(x, y, O.YZU_FIREBOWL);
  put(80, 39, O.YZU_DIVINE); put(79, 39, O.WIDE); put(81, 39, O.WIDE);
  for (const [x, y] of [[79, 41], [92, 41], [104, 41], [79, 34], [104, 34]]) put(x, y, O.YZU_PILLAR);
  sign(83, 46, '「火山祝壇」\n生人到大殿前、火卜台為止。\n掛了火的自己人，藏火窟開門。\n殿裡的祝火，誰也不准碰。');
  // 斷橋
  { const c = yzuCy(56); put(56, c - 2, O.YZU_BRIDGE); put(55, c - 2, O.WIDE); put(57, c - 2, O.WIDE); }
  // 野地：焦枯木、紅葉灌木、黑石、噴氣孔；鎮上、村裡、祝壇、路邊不擺；圖邊一圈岩壁
  const nearRoad = (x, y) => DIRS.concat([[0, 0]]).some(([dx, dy]) => inb(x + dx, y + dy) && ROAD[K(x + dx, y + dy)]);
  const busy = (x, y) => (x >= 25 && x <= 78 && y >= 16 && y <= 41) || (x >= 76 && x <= 107 && y >= 11 && y <= 47) || (x >= 29 && x <= 52 && y >= 50 && y <= 66) || (x >= 2 && x <= 24 && y >= 36 && y <= 50);
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const k = K(x, y), r = h2(x, y, 3293); if (OB[k] || ROAD[k] || ZN[k] >= 0 || GR[k] === G.YZU_LAVAG) continue;
    if (GR[k] === G.YZU_CRUST && y > yzuCy(x)) { put(x, y, O.YZU_CLIFF, (x + y) % 3); continue; }   // 河南岸：岩壁
    if (x < 1 || y < 1 || x > MW - 2) { if (!(Math.abs(x - 55.5) <= 1 && y < 1)) put(x, y, O.YZU_CLIFF, (x + y) % 3); continue; }
    if (busy(x, y) || nearRoad(x, y) || GR[k] === G.YZU_CRUST) continue;
    if (r < .05) put(x, y, O.YZU_DEADTREE); else if (r < .065) put(x, y, O.YZU_REDBUSH); else if (r < .09) put(x, y, O.YZU_BOULDER); else if (r < .094) put(x, y, O.YZU_VENT);
  }
  // 窩、人站的格子、地火的格子清空
  const natural = (o) => o === O.YZU_DEADTREE || o === O.YZU_REDBUSH || o === O.YZU_BOULDER || o === O.YZU_VENT;
  const clear = (x, y, r) => rect(x - r, y - r, x + r, y + r, (a, b) => { if (a > 1 && b > 1 && a < MW - 2 && b < MH - 2 && natural(OB[K(a, b)])) OB[K(a, b)] = 0; });
  for (const l of YZU_LAIRS) { clear(l.x, l.y, 2); if (l.tr && !OB[K(l.tr[0], l.tr[1])]) put(l.tr[0], l.tr[1], O.TRACK); }
  for (const d of YZU_NPCS) for (const s of d.sched.concat([[0, ...d.pos]])) { const k = K(s[1], s[2]); if (natural(OB[k])) OB[k] = 0; }
  exitPlace('yanzhou');
  placeNodes(YZU_ENTRY);
  yzuLights();
}

const YZU_EXIT = { to: 'qingqiu', x: 56, y: 0, hours: YZU.hours };
MAPS.yanzhou = {
  out: 1, name: '炎州', region: 'nanshan', cold: -4, spec: YZU_SPEC, noWxTalk: 1,   // 這裡的「霧」是落灰，通用的天氣閒話不合用（lines.js）
  desc: '往南約 8 小時，一路越走灰越厚，路上沒有人家，帶夠乾糧和水。走到頭是火山腳下的黑石地，天上一直落灰——炎州。', wx: 'yanzhou', fog: 0.001, entry: YZU_ENTRY,
  dawn: '天亮了。灰還在落，鎮上的人拿掃帚把門口的灰掃成一堆一堆。',
  areas: YZU_AREAS, lairs: YZU_LAIRS, layout: YZU_LAYOUT, exits: [YZU_EXIT],
  marks: [['炎州鎮', 52, 26], ['火山祝壇', 92, 30], ['赤銅礦場', 14, 48], ['基山村', 40, 59], ['往南：岩漿河', 56, 66]],
  ground: yanzhouGround, fx: yanzhouFx, tick: yanzhouTick, build: buildYanzhou,
  init() { yzuS(); for (const d of YZU_NPCS) { const e = mkNpc(d); S.ents.push(e); refreshBag(e); } yanzhouTick({}); beastInit(); }
};
TW_NAME.yanzhou = '炎州';
function yzuHud(now) {
  if (!yzuHere()) return;
  const s = S.yzu; if (!s) return;
  let y = 4; const x = Math.round(VW / 2 - 37);
  if (s.heat >= 1) { yzuBar(x, y, 'fire', s.heat, ['#e8c040', '#ff8a2a', '#e83a1a'], '熱'); y += 16; }
  if (s.esc) yzuBar(x, y, 'yzu_ember', s.esc.f, ['#e83a1a', '#ff8a2a', '#ffd060'], '火種');
  if (s.heat >= 70) { const a = (s.heat - 60) / 100 * (.8 + Math.sin(now / 300) * .2); vg.fillStyle = `rgba(200,40,10,${a * .5})`; vg.fillRect(0, 0, VW, 6); vg.fillRect(0, VH - 6, VW, 6); vg.fillRect(0, 0, 6, VH); vg.fillRect(VW - 6, 0, 6, VH); }
}

/* ---------- 青丘南緣：清開被灰埋的路（包一層 qingqiu 的 build，不動 map_qingqiu.js；東口是別人的，不碰） ---------- */
const YZU_QQ_EXIT = { to: 'yanzhou', x: 56, y: MH - 1, hours: YZU.hours };
MAPS.qingqiu.exits.push(YZU_QQ_EXIT);
MAPS.qingqiu.marks = MAPS.qingqiu.marks.map(m => (m[0] === '往南：路斷' ? ['往南：炎州', m[1], m[2]] : m));
{ const B0 = MAPS.qingqiu.build; MAPS.qingqiu.build = function () {
  B0();
  for (let y = 76; y < MH; y++) for (const x of [55, 56]) { const k = K(x, y); if (OB[k] === O.QK_SEALED || OB[k] === O.ROCK) OB[k] = 0; GR[k] = G.QK_MOSS; ROAD[k] = 1; }
  OB[K(YZU_QQ_EXIT.x, YZU_QQ_EXIT.y)] = O.EXIT;
  OB[K(54, 77)] = O.SIGN; SIGNS[K(54, 77)] = '「往炎州」\n往南約 8 小時。灰清開了，路還是越走越灰。\n炎州的水要買，帶夠。';
}; }

/* ---------- 說明頁「炎州」 ---------- */
HELP_CAT['炎州'] = 4; HELP_LEAD['炎州'] = '青丘往南 8 小時的火山腳下：天上一直落灰，白天曬得發燙。炎祝部的總壇在山上，朱雀軍的營在鎮上，兩家分治。';
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(); p.push(['炎州', kv([
    ['怎麼去', `青丘鎮往南出英水的橋，南口約 ${YZU.hours} 小時。帶夠乾糧和水`],
    ['熱', '白天在黑石地上、靠近熔岩、穿得厚，熱會一直漲（右上角）：40 燥熱、70 中暑掉生命。進屋、站在避灰棚下、入夜會退；喝水 −35。火浣布衣擋一半'],
    ['落灰與灰雨', '平常落細灰；灰雨時看不遠，在外頭不蒙口鼻會嗆（水鋪有蒙面巾）'],
    ['炎州鎮', `石屋客店（涼炕 ${YZU.lodge} 兩）、水鋪、灰餅攤、赤銅坊（兩塊赤銅礦＋一塊黑炭＋${YZU.smelt} 兩冶一錠；兩錠打一把赤銅壺）`],
    ['炎祝部', '火山祝壇。司火：護送火種、守夜添炭；卜祝：交卜骨、火卜；聲望 10 帶一塊赤銅錠找大祝掛火：藏火窟的貨、〈祝火掌〉'],
    ['朱雀軍', '鎮西的營。校尉：守關查貨、清礦道的火鼠。扣下祝部的火藥、私賣赤銅錠，兩家都記得'],
    ['敵人', '火鼠（礦道口）、灰屍（夜裡）、畢方（走過的地方起地火）、蠱雕（岩漿河東南，像嬰兒在哭）'],
    ['特產', '赤銅礦、赤銅錠、火浣布、硫磺、灰餅、祝火燈、火山玻璃'],
    ['往南、往西', '岩漿河上的橋斷了；往西火口西關朱雀軍不放行']])]);
  return p;
}; }
