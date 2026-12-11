'use strict';
/* 第 34 批 TC 東山・鎮東城：扶桑坡東緣挪開青龍軍的拒馬，往東走六個時辰（包一層扶桑坡的生成）。青龍軍的治所，一座刻滿經文的城。
 * 西門外是青龍軍屯田（水田、水車、瞭望台）與東山驛茶棚；城裡一橫一豎兩條水渠，石拱橋常年走得過，矮石板橋下雨就淹；
 * 西北經閣、將軍府、軍法所、天星商號，東北是青龍營（營房、校場兼講堂、鐘架、長廊），西南客店、藥局，東南貧民坊與萬神教神龕；
 * 城外東邊無皋村（矮房、石欄、老井、望得到海），南邊過了青溪是鎮東義莊。往東（海）與往南先擋著。
 * 招牌玩法「文與雨」：
 *   經文牆與考校：城牆外的經文碑一塊一段（天裂、十二神、四象、十日、裂口……），經閣書架上是東山經的志書。經閣老典籍出題考校：
 *     題庫 15 題、每次抽 5 題三選一，答對 4 題過關（青龍軍聲望 +5、賞銀）；過了才能找將軍投軍領營牌。
 *   經閣：查書（花錢查一種異獸的弱處，之後打牠傷害 +25%；或查一個地方的來歷）；抄書（聲望 10 進內室，一天一回）。
 *   雨：這張圖雨多，春末到夏天是梅雨。下雨天水渠漲、矮石板橋淹了（要繞石拱橋），水面起漣漪、石板反光；穿蓑衣斗笠不淋濕、雨不添寒。
 *   護送：聲望 25 找護廟都尉，護一尊神像出西門送到東山驛茶棚；抬神像的兵跟著你，路上拜裂教徒搶神像。
 * 差事：屯田幫工（屯田校尉：拔五叢稗草）、除水匪（破曉什長：青溪的水匪打兩個）、捐米（萬神神龕）。
 * 青龍軍聲望：考校過關＋找將軍投軍領營牌（進青龍營）；10 經閣內室抄書、買拓本；20 軍需處賣青龍鱗甲；25 護送；30 將軍教〈穩紮〉。
 * 朋友與對頭：幫萬神教、破曉，青龍軍也記一半；護送打退拜裂教，拜裂教記仇；投軍時白虎軍不高興；十二祀社嫌青龍軍不讓開廟門（說明頁、都尉的話）。
 * 存檔 S.zd = { read 讀過的碑, exam 考校過了, examD 考過的日, mem 投軍, farmD/farm 屯田, copyD 抄書的日, know 查過弱處的獸, q2 護送, q3 除水匪, feiDead 蜚死了, rice 捐米的日 }。
 * 測試鉤：window.ZD_FORCE = { rain: 1／0 強制下不下雨, q: [題號…], amb: 1／0 護送遇劫 }。 */
const ZD = { hours: 6, exam: { n: 5, pass: 4, rep: 5, pay: 10 }, farm: { pay: 6, rep: 2, mins: 10 }, copy: { mins: 60, pay: 6, rep: 1 }, look: 3, know: 1.25,
  esc: { pay: 15, rep: 4 }, pirate: { n: 2, pay: 12 }, rice: 2, rainP: [0.28, 0.6], need: { tuo: 10, jia: 20, esc: 25, skill: 30 } };
const ZD_ENTRY = [1, 36];
const ZD_RECT = [34, 12, 80, 56];
function zdS() { if (!S.zd) S.zd = {}; return Object.assign(S.zd, Object.assign({ read: {}, exam: 0, examD: -1, mem: 0, farmD: -1, farm: null, copyD: -1, know: {}, q2: null, q3: null, feiDead: 0, rice: -1 }, S.zd)); }
const zdHere = () => S && mapId() === 'zhendong' && CUR_MAP === 'zhendong';
const zdF = (k) => (window.ZD_FORCE || {})[k];
const zdRep = () => Math.floor(repOf('qinglong'));
function zdRain(t) { const f = zdF('rain'); if (f !== undefined) return !!f; return /rain|downpour|storm|typhoon/.test(SHL_TIME.weatherHere(t === undefined ? S.t : t, 'zhendong')); }

/* ---------- 物品 ---------- */
const ZD_ITEMS = {
  zd_lin: { n: '青龍鱗甲片', t: 'valuable', v: 18, w: 1, gift: 6, desc: '青銅打的甲片，一片一片魚鱗一樣，背面鑿著小孔好穿線。青龍軍的甲就是這個綴成的。出了東山值錢。' },
  zd_jia: { n: '青龍鱗甲', t: 'armor', v: 70, w: 5, slot: 'chest', armor: 6, ac: 'heavy', desc: '青銅鱗片綴成的甲，從肩到膝一片壓一片，走起來沙沙響。青龍軍需處只賣給自己人。' },
  zd_suoyi: { n: '蓑衣斗笠', t: 'armor', v: 12, w: 2, slot: 'head', armor: 1, ac: 'light', desc: '棕櫚皮編的蓑衣，配一頂竹斗笠。雨天戴著不淋濕：不會淋出風寒，雨也不添寒意。' },
  zd_tuo: { n: '經文拓本', t: 'valuable', v: 14, w: 0, gift: 8, desc: '從鎮東城牆上拓下來的一段經文，白字黑底。讀書人、廟裡都肯收，越往外越值錢。' },
  zd_cha: { n: '東山雲霧茶', t: 'food', v: 5, w: 0, sat: 2, fat: -12, desc: '北坡霧裡長的茶，炒得捲起來。泡一壺，清苦，喝完眼睛就亮了。疲累 −12。' },
  zd_xiang: { n: '祭香', t: 'material', v: 3, w: 0, desc: '東山祭品坊做的線香，摻了柏木粉，燒起來辛香。天星貨單上的「東山線香」就是它。' },
  zd_mi: { n: '鎮東稻米', t: 'food', v: 3, w: 1, sat: 18, desc: '屯田裡收的米，粒長、白、透亮。生米也能嚼，煮成飯更好。' },
  zd_ci: { n: '青瓷碗', t: 'valuable', v: 22, w: 1, gift: 8, desc: '雨過天青的顏色，碗底一圈開片。東山的窯燒的，往西帶，一路漲價。' },
  zd_tuan: { n: '艾草青團', t: 'food', v: 3, w: 0, sat: 22, heal: 4, desc: '糯米和艾草汁揉的團子，裡頭包豆沙。青龍營的兵出營一天帶兩個。' },
  zd_pai: { n: '青龍營牌', t: 'quest', v: 0, w: 0, desc: '一塊青漆木牌，一面盤龍、一面寫著你的名字。憑它進青龍營。' }
};
for (const id in ZD_ITEMS) {
  const I = ZD_ITEMS[id]; ITEMS[id] = Object.assign({ ic: id }, I);
  SHL_DATA.ITEMS[id] = { name: I.n, g: I.n[0], wt: I.w, type: 'mat', desc: I.desc };
  if (I.slot) Object.defineProperty(SHL_DATA.BASES, id, { value: { name: I.n, slot: I.slot, g: I.n[0], ic: id, ac: I.ac, wt: I.w, armor: I.armor, val: I.v, plain: true, noLoot: true }, enumerable: false, writable: true, configurable: true });
}
// 蓑衣斗笠：玩家畫成戴斗笠披蓑衣；下雨不添寒、不淋出風寒（clime.js 註明「蓑衣還沒搬」，這裡只管自己的這一件）
PL_HEAD.zd_suoyi = 'douli';
{ const pl0 = plookOf; plookOf = function (L, E, Q, armed) { const o = pl0(L, E, Q, armed); if (E.head === 'zd_suoyi' && o.body !== 'plate') o.body = 'suoyi'; return o; }; }
const zdCoat = () => P && P.eq && P.eq.head === 'zd_suoyi';
const zdWet = () => /rain|downpour|storm|typhoon/.test(SHL_TIME.weatherHere(S.t));
{ const C0 = coldRate; coldRate = function () { const r = C0(); if (!zdCoat() || exposure() !== 'outdoor' || campCold() !== null || !zdWet()) return r; const w = SHL_TIME.weatherHere(S.t); return Math.max(COLD.OUT_FLOOR, r - Math.max(0, COLD.WX[w] || 0)); }; }
{ const A0 = sickAcc; sickAcc = function (key, id, lim, base, how) { if (key === 'wet' && zdCoat()) { P.sick.acc.wet = 0; return false; } return A0(key, id, lim, base, how); }; }

/* ---------- 敵人 ---------- */
Object.assign(SHL_DATA.ENEMIES, {
  zd_fei: { name: '蜚', g: '蜚', lv: 55, hp: 130, dmg: [10, 15], heavy: [22, 28], spd: 8, armor: 5, beast: true, rare: true, pat: ['atk', 'poison', 'atk', 'charge', 'poison'], skin: [2, 3], meat: [1, 2] },
  zd_ling: { name: '軨軨', g: '軨', lv: 32, hp: 56, dmg: [6, 9], heavy: [14, 18], spd: 10, armor: 2, beast: true, pat: ['atk', 'charge', 'atk', 'guard'], skin: [1, 2], meat: [2, 3] },
  zd_you: { name: '峳峳', g: '峳', lv: 24, hp: 34, dmg: [4, 7], spd: 16, armor: 1, beast: true, pat: ['atk', 'atk', 'bleed', 'guard'], skin: [1, 1], meat: [1, 2] },
  zd_pirate: { name: '水匪', g: '匪', lv: 22, hp: 36, dmg: [5, 8], heavy: [11, 15], spd: 11, armor: 2, pat: ['atk', 'charge', 'atk', 'guard'], silver: [4, 10], drop: ['zd_mi', 0.4] },
  zd_thief: { name: '偷糧賊', g: '賊', lv: 12, hp: 22, dmg: [3, 6], spd: 13, armor: 0, pat: ['atk', 'atk', 'guard'], silver: [1, 5], drop: ['zd_mi', 0.7] }
});
Object.assign(THREAT, { zd_pirate: ['船上的、岸上的，都是爺的！', '青龍的狗，管得著水上？'], zd_thief: ['別、別喊！我就拿一袋！', '（抱著米袋就跑）'],
  zd_fei: ['（一隻獨眼盯著你，四周的草一下子黃了）', '（喘氣聲又粗又濁，帶著一股病味）'], zd_ling: ['欽——欽——（像敲木魚）'], zd_you: ['汪！汪汪！（像狗在嚎）'] });
Object.assign(SHL_LORE.CODEX, {
  c_zd_fei: SHL_LORE.CODEX.c_zd_fei || { cat: '異獸', title: '蜚', text: '東山經：「太山……有獸焉，其狀如牛而白首，一目而蛇尾，其名曰蜚，行水則竭，行草則死，見則天下大疫。」鎮東城東南那片草，就是牠走過以後枯的。' },
  c_zd_ling: SHL_LORE.CODEX.c_zd_ling || { cat: '異獸', title: '軨軨', text: '東山經：「空桑之山……有獸焉，其狀如牛而虎文，其音如欽，其名曰軨軨，其鳴自叫，見則天下大水。」青溪南岸的人說，一下雨牠就出來。' },
  c_zd_you: SHL_LORE.CODEX.c_zd_you || { cat: '異獸', title: '峳峳', text: '東山經：「𥂋山……有獸焉，其狀如馬而羊目、四角、牛尾，其音如獆狗，其名曰峳峳。」北坡採茶的人聽見狗嚎，就知道該下山了。' },
  c_zd_city: SHL_LORE.CODEX.c_zd_city || { cat: '地理', title: '鎮東城', text: '鎮東城本是東山驛邊的一座兵站。天裂後第一年冬天，青龍軍把城牆加高，一面牆一面牆刻上經文。葉蒼梧說：「刀擋得住獸，擋不住忘。」' },
  c_zd_village: SHL_LORE.CODEX.c_zd_village || { cat: '地理', title: '無皋村', text: '東山經裡有「無皋之山，南望幼海，東望榑木」。村子取了這個名字：站在村口，往東看得見海。村裡那口井比鎮東城還老。' },
  c_zd_yi: SHL_LORE.CODEX.c_zd_yi || { cat: '地理', title: '鎮東義莊', text: '青溪南岸的義莊，收沒人認的死者。每具棺木前掛一條白布，等家人來認。三年了，白布越掛越多。' }
});
KILL_HOOKS.push((e) => {
  if (e.k !== 'mon') return;
  if (e.mon === 'zd_fei') { loreAdd('c_zd_fei', '獵殺'); const st = zdS(); if (!st.feiDead) { st.feiDead = 1; facRep('qinglong', 3, '除了蜚'); log('蜚倒下了。東南那片枯草地，明年開春也許會再綠。', 'good'); } }
  if (e.mon === 'zd_ling') loreAdd('c_zd_ling', '獵殺');
  if (e.mon === 'zd_you') loreAdd('c_zd_you', '獵殺');
  if (e.mon === 'zd_pirate') { const q = S.zd && S.zd.q3; if (q && q.st === 'on') { q.n = (q.n || 0) + 1; if (q.n >= ZD.pirate.n) log(`打倒了 ${q.n} 個水匪。回破曉分營跟什長說一聲。`, 'sys'); } }
});
// 查過弱處的獸：打牠傷害 ×1.25；〈穩紮〉：三息內你的出手必中、傷害 ×1.2
{ const H0 = hitOn; hitOn = function (e, o) {
  let m = 1; if (e && e.k === 'mon' && S.zd && S.zd.know && S.zd.know[e.mon]) m *= ZD.know;
  if (e && e.k === 'mon' && P.zdWz > S.t) { m *= 1.2; o = Object.assign({}, o, { sure: 1 }); }
  if (m !== 1) o = Object.assign({}, o, { mult: ((o && o.mult) || 1) * m });
  return H0(e, o);
}; }

/* ---------- 地點、天候、窩、採集 ---------- */
const ZD_AREAS = [
  ['東山驛茶棚', 6, 34, 6, 4],
  ['青龍軍屯田', 17, 49, 16, 12],
  ['城中', 57, 34, 24, 23, { nocamp: '城裡不許露宿。去客店。' }],
  ['無皋村', 94, 32, 10, 11],
  ['鎮東義莊', 51, 72, 8, 6, { nocamp: '義莊門口不是睡覺的地方。' }],
  ['枯草坡', 97, 70, 12, 8],
  ['北坡茶林', 16, 14, 16, 12],
  ['青溪南岸', 24, 72, 22, 7]
];
for (const a of ZD_AREAS) AREA_ID[a[0]] = 'zhendong';
SHL_DATA.WILDS.zhendong = { risk: '中', wood: '中', scene: '一座刻滿經文的青灰城，城裡城外都是水，雨下得多。', points: [{ id: 't1', kind: 'track', enemy: 'zd_you', max: 2, label: '蹄印' }] };
// 東山多雨：晴、陰三成改成雨；春末到夏天是梅雨，六成（三個時辰一變）
{ const W0 = SHL_TIME.weatherHere; SHL_TIME.weatherHere = function (t, loc) {
  const w = W0(t, loc); if ((loc || (S && MAPS[mapId()] || {}).wx) !== 'zhendong') return w;
  if ((w !== 'clear' && w !== 'overcast') || SHL_TIME._forced().wx) return w;   // 測試強制的天候不動
  const se = SHL_TIME.seasonOf(t), ds = SHL_TIME.dayOfSeason(t), plum = se === 1 || (se === 0 && ds > SHL_DATA.TIME.SEASON_DAYS / 2);
  return h2(Math.floor(t / 180), 7, 3931) < ZD.rainP[plum ? 1 : 0] ? 'rain' : w;
}; }
const ZD_LAIRS = [
  { x: 14, y: 12, m: 'zd_you', max: 2, label: '蹄印', rad: 5, tr: [16, 15] },
  { x: 80, y: 70, m: 'zd_pirate', max: 2, label: '泊在岸邊的破船', rad: 4, tr: [78, 68] },
  { x: 3, y: 56, m: 'zd_thief', max: 2, label: '田埂上的亂腳印', rad: 3, night: 1 }
];
// 軨軨：下雨天出來兩頭；蜚：只有一頭，打死就沒了
{ const l = { x: 22, y: 73, m: 'zd_ling', label: '虎紋的毛', rad: 5, tr: [26, 70] }; Object.defineProperty(l, 'max', { get: () => (S && zdRain() ? 2 : 1), enumerable: true }); ZD_LAIRS.push(l); }
{ const l = { x: 99, y: 71, m: 'zd_fei', label: '一路枯死的草', rad: 5, tr: [94, 68] }; Object.defineProperty(l, 'max', { get: () => (S && S.zd && S.zd.feiDead ? 0 : 1), enumerable: true }); ZD_LAIRS.push(l); }
GN[O.GN_ZDTEA] = { item: 'zd_cha', kind: 'herb' };
const ZD_LAYOUT = { 東山驛茶棚: [], 青龍軍屯田: [], 城中: [], 無皋村: [], 鎮東義莊: [], 枯草坡: [], 北坡茶林: [[O.GN_ZDTEA, 6], [O.GN_ZX, 1]], 青溪南岸: [[O.GN_ZX, 2]] };

/* ---------- 位置 ---------- */
const ZD_GATES = [[34, 35], [34, 36], [34, 37], [80, 35], [80, 36], [80, 37], [56, 56], [57, 56], [58, 56]];
const ZD_CAMP_GATE = [[70, 32], [71, 32]];   // 青龍營的門
const ZD_INNER = [[43, 19]];                  // 經閣內室的門
const ZD_JAIL = [39, 28], ZD_EVID = K(43, 31);
const ZD_INN = { pos: [40, 52], bed: [38, 53] };
const ZD_WEEDS = [[6, 48], [10, 55], [17, 49], [20, 57], [27, 54]];
const ZD_ESC_TO = [7, 36];
const zdWhere = (x, y) => (x >= 64 && y <= 32 ? '青龍營' : y >= 43 && y <= 46 ? '水渠邊' : x >= 55 && x <= 59 && y >= 34 && y <= 38 ? '十字街' : x >= 64 && y >= 46 ? '貧民坊' : y >= 46 ? '南坊' : x >= 55 && x <= 59 ? '南北大街' : y >= 34 && y <= 38 ? '東西大街' : y <= 26 ? '北坊' : '');
// 屋子（BLD 收所有圖的，帶 map）：營、經閣、將軍府、軍法所是灰綠石牆；民房、店是粉牆黑木
const ZD_BLD = [
  { id: 'zd_b_jing', n: '經閣', x: 37, y: 15, w: 13, h: 10, wall: O.WALL_S, doors: [[43, 24, { night: 2 }], [43, 19, { inner: 1 }]], wins: [[39, 24], [47, 24]], iw: [[38, 19, 48, 19]] },
  { id: 'zd_b_fu', n: '鎮東將軍府', x: 51, y: 15, w: 11, h: 9, wall: O.WALL_S, doors: [[57, 23, { night: 2 }]], wins: [[53, 23], [60, 23]] },
  { id: 'zd_jail', n: '軍法所', x: 37, y: 27, w: 8, h: 7, wall: O.WALL_S, doors: [[40, 33, { night: 2 }], [40, 29, { always: 3, inner: 1 }]], wins: [[43, 27]] },
  { id: 'zd_b_star', n: '鎮東天星商號', x: 46, y: 27, w: 8, h: 7, wall: O.WALL_H, doors: [[49, 33, { night: 2 }]], wins: [[47, 33], [52, 33]] },
  { id: 'zd_b_dawn', n: '鎮東破曉分營', x: 37, y: 39, w: 8, h: 5, wall: O.WALL_H, doors: [[40, 39, {}]], wins: [[43, 39]] },
  { id: 'zd_b_h1', n: '民居', x: 47, y: 39, w: 6, h: 5, wall: O.WALL_H, doors: [[49, 39, { night: 1 }]], wins: [[51, 39]], house: 1 },
  { id: 'zd_b_bar', n: '青龍營營房', x: 66, y: 15, w: 12, h: 6, wall: O.WALL_S, doors: [[71, 20, {}]], wins: [[68, 20], [75, 20]] },
  { id: 'zd_b_h2', n: '民居', x: 64, y: 38, w: 5, h: 5, wall: O.WALL_H, doors: [[66, 38, { night: 1 }]], wins: [[67, 42]], house: 1 },
  { id: 'zd_b_jun', n: '青龍軍需處', x: 71, y: 38, w: 8, h: 5, wall: O.WALL_H, doors: [[74, 38, { night: 2 }]], wins: [[72, 38], [77, 38]] },
  { id: 'zd_b_inn', n: '鎮東客店', x: 37, y: 47, w: 12, h: 8, wall: O.WALL_H, doors: [[42, 47, {}], [40, 51, { always: 2, room: 'r1', inner: 1 }]], wins: [[45, 47]], iw: [[38, 51, 47, 51]] },
  { id: 'zd_b_yao', n: '藥局', x: 50, y: 47, w: 6, h: 6, wall: O.WALL_H, doors: [[52, 47, { night: 2 }]], wins: [[54, 47]] },
  { id: 'zd_b_s1', n: '貧民坊的棚屋', x: 64, y: 47, w: 4, h: 4, wall: O.WALL_H, doors: [[65, 50, { night: 1 }]], wins: [], house: 1 },
  { id: 'zd_b_s2', n: '貧民坊的棚屋', x: 73, y: 47, w: 5, h: 4, wall: O.WALL_H, doors: [[75, 50, { night: 1 }]], wins: [], house: 1 },
  { id: 'zd_b_v1', n: '無皋村漁家', x: 86, y: 27, w: 6, h: 5, wall: O.WALL_S, doors: [[88, 31, { night: 1 }]], wins: [[90, 31]], house: 1 },
  { id: 'zd_b_v2', n: '無皋村農家', x: 94, y: 27, w: 6, h: 5, wall: O.WALL_S, doors: [[96, 31, { night: 1 }]], wins: [[98, 31]], house: 1 },
  { id: 'zd_b_v3', n: '無皋村人家', x: 86, y: 39, w: 6, h: 4, wall: O.WALL_S, doors: [[88, 39, { night: 1 }]], wins: [[90, 39]], house: 1 },
  { id: 'zd_b_yi', n: '鎮東義莊', x: 47, y: 69, w: 8, h: 6, wall: O.WALL_S, doors: [[51, 69, {}]], wins: [] }
];
for (const b of ZD_BLD) { Object.assign(b, { map: 'zhendong', floor: G.ZD_FLOOR }); BIDX[b.id] = BLD.length; BLD.push(b); }

/* ---------- 人 ---------- */
// 青甲束髮的兵（像寺院裡的人：規矩、話少）；百姓穿青灰、藍；村裡的人短打、斗笠
const ZD_LOOK = {
  ql: (o) => Object.assign({ head: 'topknot', hair: '#1e1e1a', skin: 1, body: 'armor', cloth: '#2e6a64', pants: '#2a3432' }, o),
  folk: (o) => Object.assign({ hair: '#2a2622', skin: 1, body: 'tunic', cloth: '#5a7a7a', pants: '#3a4644' }, o),
  vil: (o) => Object.assign({ hair: '#2a2420', skin: 3, body: 'short', cloth: '#6a7a6a', pants: '#3a4038' }, o)
};
const ZD_NPCS = (function () {
  const nm = NPC_GEN.nameOf, L = ZD_LOOK;
  const p = (id, role, job, sex, temper, o) => Object.assign({ id, n: o.n || nm(id + '#zd', job, sex, job === 'kid'), role, job, temper, lvl: 5, per: 5, map: 'zhendong', lookAsIs: 1 }, o);
  const sol = (id, role, temper, o) => p(id, role, 'soldier', 'm', temper, Object.assign({ guard: 1, brave: 1, lvl: 10 }, o));
  return [
    p('zd_general', '鎮東將軍', 'soldier', 'm', 'mild', { n: '葉蒼梧', brave: 1, lvl: 18, look: L.ql({ head: 'futou', build: 'tall', hand: 'book', back: 'sword', beardStyle: 'long', hair: '#4a4a46', cloth: '#1e5a58' }), pos: [56, 18], bed: [52, 16], sleep: [22, 5],
      sched: [[5, 72, 25, 1], [8, 56, 18, 1], [16, 74, 29, 2], [18, 56, 18, 1]],
      lines: ['刀擋得住獸……擋不住忘。所以，牆上要刻字。', '青龍軍……不抓丁。來的，都是自己走進營門的。', '廟要守，糧要守，路要守。慢慢來，一樣一樣守。', '「東望榑木」……無皋村口那一句，是我刻的。', '顏先生說我讀書讀一半。……另一半，在牆上。', '魏誠做事太緊。緊……也好。'],
      warm: ['你讀過碑。……那你也算青龍的半個人了。', '有時候我想，刻了這麼多字，誰會來讀。', '你來了，就有一個人讀。'] }),
    p('zd_tunwei', '屯田校尉', 'soldier', 'm', 'frank', { n: '連定北', brave: 1, lvl: 12, look: L.ql({ head: 'douli', hat: '#a8905a', build: 'stout', hand: 'hoe', cloth: '#3a6a5a' }), pos: [18, 47], bed: [67, 16], sleep: [21, 5],
      sched: [[5, 18, 47, 2], [18, 69, 17, 1]],
      lines: ['兵不種田，糧從天上掉？', '稗草比稻高一截，一眼就認得。拔乾淨，秋天多收一成。', '下雨好，下雨田裡不用車水。', '帶兵跟插秧一樣，插深了不發，插淺了倒。', '呂東市收我的米，價壓得比稗草還低。', '程戈插的那一行最直。他娘在廢廟群天天念他。', '今年的新稻，粒長。就不知道煮出來什麼味。'],
      warm: ['你拔的稗，乾淨。下回帶你去看新秧。', '秋收那天你來，頭一碗新米飯給你。', '說句實話，我寧可種一輩子田，不打仗。'] }),
    p('zd_dianji', '經閣老典籍', 'scholar', 'm', 'quiet', { n: '顏福兒', look: L.folk({ head: 'futou', build: 'thin', hand: 'book', cloth: '#4a5a58', beardStyle: 'goatee', hair: '#c8c8c0', wrinkle: 1 }), pos: [44, 22], bed: [39, 16], sleep: [21, 6],
      sched: [[6, 44, 22, 1]],
      lines: ['牆上的字，是讓人記得的。記不得的，我考你。', '東山經寫的獸，十樣有九樣是真的。', '書別折角。', '你這個人……缺頁。前頭幾頁，你自己也不知道。', '將軍讀書讀一半，另一半拿去刻牆。我不說他。', '《東山水志》借給萬神堂，三年了。三年。', '錯字我用朱筆圈。圈多了，書就紅了。'],
      warm: ['你這本，我讀到第三章了。字跡還行。', '這一頁給你批一句：可教。', '我考過你，現在換你考我。……不許考算學。'] }),
    p('zd_duwei', '護廟都尉', 'soldier', 'm', 'alert', { n: '魏誠', brave: 1, lvl: 13, look: L.ql({ head: 'helmet', build: 'tall', hand: 'spear', back: 'shield', cloth: '#2e6a64' }), pos: [73, 29], bed: [69, 16], sleep: [22, 5],
      sched: [[5, 73, 29, 1], [12, 72, 34, 1], [14, 73, 29, 1]],
      lines: ['廢廟群一座一座，都是我們守著的。', '祀社要開廟門辦祭，先報我。我怕的是拜裂教混進去。', '神像搬一尊少一尊。能送到萬神堂的，就送過去。', '上頭有令：廟門酉時關，卯時開。一刻不差。', '東方社正來報過三回。三回我都准了一半。', '吳肅的哨上缺兩個人，報了，還沒批。'],
      warm: ['這事我只跟你說：拜裂教的人，就在扶桑坡。', '你辦事，我放心。這話我很少寫進報告。', '社正那邊……你替我說句軟話。我說不出口。'] }),
    p('zd_quarter', '青龍軍需官', 'trader', 'm', 'stingy', { n: '呂東市', shop: 'zd_jun', look: L.ql({ head: 'cap', build: 'stout', hand: 'abacus', body: 'tunic', cloth: '#3a5a58' }), pos: [74, 40], bed: [77, 41], sleep: [21, 5], sched: [[5, 74, 40, 1]],
      lines: ['蓑衣斗笠誰都賣。鱗甲，只賣自己人。', '軍費是募來的，一文錢掰兩半花。', '這不在冊上。不在冊上的，我不批。', '連定北又來要價。米就是米，新的舊的一個價。', '姜馬幫賒的青團錢，三個月了。', '軨軨肉醃了耐放，營裡收，一斤四兩。'],
      warm: ['你這筆，我不記了。別說出去。', '營裡多出兩件蓑衣，你拿一件。冊上寫「雨淋壞」。', '我小氣，是因為我管的是別人的錢。'] }),
    p('zd_star', '天星商號掌櫃', 'trader', 'f', 'frank', { n: '駱珠玉', shop: 'zd_starshop', look: L.folk({ head: 'bun', hand: 'abacus', cloth: '#2f4a7a', fem: 1 }), pos: [49, 30], bed: [52, 29], sleep: [21, 6], sched: [[6, 49, 30, 1]],
      lines: ['祭香、茶、青瓷，東山的好東西都在我這兒。', '青瓷往西帶，到灰窯翻一倍。路上別磕了。', '珠蟞魚曬乾了，西邊的藥鋪收得貴。', '天星的分號開到海邊，我是頭一個來的。'],
      warm: ['這只碗有一道細紋，算你半價。', '下回往西走，替我捎封信去灰窯分號。'] }),
    p('zd_dawnsgt', '破曉分營什長', 'soldier', 'f', 'frank', { n: '譚菲', brave: 1, lvl: 11, look: L.ql({ head: 'pony', hand: 'saber', back: 'bow', cloth: '#6a4a2a', pants: '#3a2e24', fem: 1 }), pos: [40, 41], bed: [38, 42], sleep: [22, 5], sched: [[5, 40, 41, 1], [14, 41, 38, 1], [17, 40, 41, 1]],
      lines: ['青龍軍跟我們處得來。他們念經，我們守夜。', '青溪那頭的水匪，專劫往鎮上送米的船。', '破曉的旗上寫著：天亮以前不卸甲。我就沒卸過。', '魏都尉什麼都要報。報完了，水匪都跑了。'],
      warm: ['你打過水匪，破曉記著。', '夜裡巡溪，你要來就來，我多帶一盞燈。'] }),
    p('zd_doctor', '藥局大夫', 'doctor', 'm', 'mild', { n: '梅河', shop: 'zd_yaoshop', look: L.folk({ head: 'kerchief', hand: 'basket', cloth: '#6a7a6a', beardStyle: 'goatee' }), pos: [52, 50], bed: [54, 51], sleep: [21, 6], sched: [[6, 52, 50, 1]],
      lines: ['梅雨天，十個裡有三個是淋出來的風寒。', '買頂斗笠吧，比吃藥便宜。', '扶桑坡的葉蘅又來要藥了。我給一半，留一半。', '箴魚熬湯，喝了少染病。古書這麼寫，我試過，有點用。', '貧民坊的人看病，我收兩個銅錢，意思一下。'],
      warm: ['你身子結實，可別仗著結實淋雨。', '葉蘅那邊缺什麼，你捎話給我。'] }),
    p('zd_innkeep', '客店掌櫃', 'trader', 'm', 'mild', { n: '姜馬幫', inn: 1, look: L.folk({ head: 'band', hand: 'ladle', cloth: '#5a6a5a', beardStyle: 'stubble', build: 'stout' }), pos: [44, 49], bed: [46, 49], sleep: [23, 5], sched: [[5, 44, 49, 1]],
      lines: ['房裡乾的，鞋烘在灶邊。', '下雨天客多，都是被矮橋擋住過不了渠的。', '我年輕時跑馬幫，一站一站走到海邊。名字就這麼來的。', '腳泡了水，先烘乾再睡，不然明天走不動。', '東山驛的繡月，她爹的馬鞍還在我這兒。', '灶上燉著鱅鱅魚，大塊的，管飽。', '呂東市說我欠他青團錢。他的兵住我這兒，房錢呢？'],
      warm: ['你的鞋我替你補了。小事，別客氣。', '下一站去哪？我給你包兩個青團。', '灶你隨便用，柴錢這回算我的。'] }),
    p('zd_zhou', '神龕的施粥婆', 'herb', 'f', 'mild', { n: '尤柔', look: L.folk({ head: 'kerchief', hand: 'ladle', cloth: '#d8d0b8', pants: '#5a5040', fem: 1, wrinkle: 1, build: 'stout' }), pos: [70, 52], bed: [65, 48], sleep: [21, 5], sched: [[5, 70, 52, 1], [19, 65, 48, 1]],
      lines: ['萬神堂那邊捎了米來，我在這邊熬。', '青龍的兵吃完飯會把碗洗了再走。別的兵不會。', '扶桑坡的阿嬤是我師父，她那鍋三年沒熄。', '我這鍋才熬了一年，火候還差得遠。'],
      warm: ['你來喝一碗，不排隊。', '阿嬤說過你。說你是會添柴的人。'] }),
    p('zd_yizhuang', '義莊守莊人', 'drifter', 'm', 'quiet', { n: '莘阿福', look: L.folk({ head: 'hood', build: 'thin', hand: 'cane', cloth: '#d8d8cc', wrinkle: 1 }), pos: [52, 67], bed: [48, 73], sleep: [21, 5], sched: [[5, 52, 67, 1]],
      lines: ['白布一條一條掛著，等人來認。', '雨天別過來，青溪漲水，南岸的路滑。', '第四十七條白布。上個月掛的。', '有人來認，我就把布摘下來，交給他。'],
      warm: ['你不怕這裡？……那坐一會兒。', '認走的，三年來十一個。'] }),
    p('zd_wife', '井邊的婦人', 'farm', 'f', 'frank', { n: '簡月兒', look: L.vil({ head: 'kerchief', hand: 'basket', cloth: '#7a8a9a', fem: 1 }), pos: [93, 34], bed: [97, 28], sleep: [20, 6], sched: [[6, 93, 34, 2], [12, 97, 29, 1], [14, 93, 34, 2], [18, 97, 29, 1]],
      lines: ['這口井比鎮東城還老。水是甜的。', '站村口往東看，那片白的就是海。', '老歐陽又出海了？跟他說多少回，起霧別去。', '我家鴨子吃他的魚頭，下的蛋我分他一半。', '茭白長在溝邊，夏天割了，炒著吃最甜。'],
      warm: ['井水打一桶給你，路上喝。', '老歐陽說你人好。他很少誇人。'] }),
    p('zd_fisher', '無皋村的老漁夫', 'fisher', 'm', 'quiet', { n: '歐陽財', look: L.vil({ head: 'douli', hat: '#a8905a', hand: 'rod', back: 'basket', wrinkle: 1, beardStyle: 'stubble' }), pos: [101, 31], bed: [88, 28], sleep: [20, 4], sched: [[4, 101, 31, 1], [17, 88, 29, 1]],
      lines: ['渡口塌了三年，船只敢在岸邊打轉。', '海上起霧的時候，別出去。', '我叫歐陽財，一輩子沒摸過幾兩財。', '水位又漲了兩指。看那根樁子。', '簡月兒說我老糊塗。她家的鴨，倒是吃我的魚頭。', '箴魚嘴尖得像針，下雨天最肯咬。', '鱅鱅魚叫起來像豬，個頭也像。清早黃昏才上來。'],
      warm: ['東邊那塊礁後頭，水深，魚大。別跟人說。', '珠蟞魚？雨天的深水有。我一年見一回。', '你來了，我今天就算有個人說話。'] }),
    p('zd_kid', '村裡的孩子', 'kid', 'm', 'mild', { n: '小粿仔', look: { head: 'twin', hair: '#2a2420', skin: 3, body: 'kid', cloth: '#5a8a7a', kid: 1 }, pos: [92, 36], bed: [89, 41], sleep: [19, 7], lively: 1, sched: [[7, 92, 36, 3], [11, 100, 34, 2], [15, 92, 36, 3]],
      lines: ['我會背牆上的字！天開一縫，色如血……', '青龍的叔叔給我青團吃。', '歐陽爺爺的魚會叫，像豬！', '我在井邊撈到一隻小螃蟹，簡嬸嬸說放回海裡。'] }),
    p('zd_tea', '茶棚的老闆娘', 'trader', 'f', 'frank', { n: '甄貨通', shop: 'zd_teashop', look: L.vil({ head: 'bun', hand: 'ladle', cloth: '#8a6a4a', fem: 1, build: 'stout' }), pos: [8, 33], bed: [3, 33], sleep: [22, 5], sched: [[5, 8, 33, 1]],
      lines: ['往西是扶桑坡、廢廟群，往東進鎮東城。歇歇腳，喝碗茶。', '雲霧茶，北坡上採的。', '宮衡那張嘴，評茶評了十年，沒誇過一回。', '茶要喝第二泡。頭一泡是洗你一路的灰。', '茶泡飯？雲霧茶澆新米，兵值夜最愛。', '鬥茶的那幾個，嘴比茶還苦。'],
      warm: ['鬥茶的竅門？火候別貪，水要剛響邊。', '這壺是今春頭一批，不收錢，別聲張。', '宮衡要是又說你手爛，你就說是我教的。'] }),
    p('zd_bearer', '護廟兵', 'soldier', 'm', 'quiet', { n: '夏儉', brave: 1, lvl: 9, look: L.ql({ head: 'tonsure', build: 'stout', hand: 'staff', back: 'box', cloth: '#3a7a6a' }), pos: [76, 30], bed: [75, 16], sleep: [21, 5], sched: [[5, 76, 30, 1]],
      lines: ['神像我背得動，就是走得慢。', '……（他閉著眼在念經）', '背神像不能放地上。累了就站著歇。', '一尊神像，九十斤。我背過十一尊。'],
      warm: ['你背過神像嗎？……下回替你墊個肩。', '念經不是給神聽的，是給我自己的腿。'] }),
    p('zd_bellman', '撞鐘的兵', 'soldier', 'm', 'quiet', { n: '姚序', brave: 1, lvl: 8, look: L.ql({ head: 'tonsure', build: 'thin', hand: 'broom', cloth: '#2e6a64' }), pos: [75, 24], bed: [73, 16], sleep: [21, 5], sched: [[5, 75, 24, 1]],
      lines: ['晨一百零八下，昏一百零八下。', '鐘響的時候，營裡的人都站一下。', '我數錯過一回。一百零七下。將軍沒說話。', '鐘繩換過三根了。'],
      warm: ['你要不要敲一下？……一下就好，別讓人看見。', '我耳朵不好了。鐘聲聽得清，人話聽不清。'] }),
    p('zd_farm1', '屯田的兵', 'soldier', 'm', 'mild', { n: '程戈', lvl: 7, look: L.ql({ head: 'douli', hat: '#b8a060', body: 'short', hand: 'basket', cloth: '#4a7a6a' }), pos: [8, 41], bed: [76, 18], sleep: [21, 5], sched: [[5, 8, 41, 2], [18, 76, 18, 1]],
      lines: ['腳泡在水裡一整天，晚上念經都打瞌睡。', '這叢秧是我插的，長得最直。', '我娘在廢廟群，寅月就去空桑古廟替我上香。', '我是寅月生的，虎神管我。娘說的。', '校尉說我插秧直。我爹插秧歪，我隨我娘。'],
      warm: ['你見過我娘嗎？她是不是又瘦了？', '秋收完我想告假，回廢廟群一趟。'] }),
    p('zd_farm2', '屯田的兵', 'soldier', 'm', 'frank', { n: '賴恪勤', lvl: 7, look: L.ql({ head: 'band', body: 'short', hand: 'hoe', back: 'basket', cloth: '#4a7a6a', build: 'thin' }), pos: [26, 50], bed: [77, 18], sleep: [21, 5], sched: [[5, 26, 50, 2], [18, 77, 17, 1]],
      lines: ['夜裡有人來偷米，抓到了也就打一頓板子。都是餓的。', '我是西山來的，種麥的，來這兒才學會插秧。', '程戈的秧直，我的秧密。校尉兩個都罵。', '水田裡有螞蟥，你腳上那條自己拔。'],
      warm: ['偷米的那幾個，我後來給了他們一袋。別說。', '你下田的樣子，比我頭一年強。'] }),
    sol('zd_gw', '西門守兵', 'alert', { n: '湯序', look: L.ql({ head: 'helmet', hand: 'spear' }), pos: [37, 34], sched: [[0, 37, 34, 0]], lines: ['進城先看碑。牆上的字，能讀的就讀一讀。', '城裡不許動刀。', '第三塊碑寫什麼？……答不出就再去看。'] }),
    sol('zd_ge', '東門守兵', 'quiet', { n: '柯旗', look: L.ql({ head: 'helmet', hand: 'spear', build: 'thin' }), pos: [77, 34], sched: [[0, 77, 34, 0]], lines: ['出東門是無皋村，再過去就是海。', '（打了個呵欠）……沒睡。在看海。', '海風大，站久了耳朵嗡嗡的。'] }),
    sol('zd_gs', '南門守兵', 'alert', { n: '魏營', look: L.ql({ head: 'helmet', hand: 'spear', build: 'stout' }), pos: [55, 53], sched: [[0, 55, 53, 0]], lines: ['南門外過了青溪是義莊。', '雨天石拱橋走得過，矮橋就別想了。', '我不會游水。所以守南門，不守渠。'] }),
    sol('zd_gate', '青龍營門衛', 'alert', { n: '岳守拙', look: L.ql({ head: 'helmet', hand: 'saber', back: 'shield', build: 'tall' }), pos: [72, 34], sched: [[0, 72, 34, 0]], lines: ['營裡憑營牌進。', '沒營牌？先過經閣的考校，再找將軍。', '營牌。營牌。……沒有就是沒有。'] }),
    sol('zd_pat1', '巡街兵', 'alert', { n: '東方靖遠', lantern: 1, look: L.ql({ head: 'helmet', hand: 'lantern', back: 'spear', build: 'thin' }), pos: [58, 38], bed: [68, 16], sleep: [7, 15],
      sched: [[15, 58, 38, 2], [19, 45, 46, 2], [21, 60, 26, 2], [23, 70, 46, 2], [1, 58, 38, 2], [3, 46, 34, 2], [5, 70, 36, 2]], lines: ['夜裡巡街，見了人問一聲。', '水渠邊滑，慢點走。', '燈不能滅。滅了我就……我就再點。'] }),
    sol('zd_pat2', '巡街兵', 'alert', { n: '凌北', look: L.ql({ head: 'band', hand: 'saber', back: 'shield', build: 'stout' }), pos: [55, 38], bed: [70, 16], sleep: [7, 15],
      sched: [[15, 55, 38, 2], [19, 47, 46, 2], [21, 59, 28, 2], [23, 72, 46, 2], [1, 55, 38, 2], [3, 48, 34, 2], [5, 72, 36, 2]], lines: ['青龍的城，夜裡也是靜的。', '回去睡吧。', '「天開一縫，色如……如雪」？如血。對，如血。'] })
  ];
})();
for (const d of ZD_NPCS) { DEF[d.id] = d; AFF_GIFT[d.id] = GIFT_JOB[d.job] || GIFT_JOB.drifter; }
LW_REG.zhendong = { c: ['#2e6a64', '#5a7a7a', '#4a5a58', '#3a6a5a', '#6a7a6a'], p: ['#2a3432', '#3a4644', '#3a4038'], y: ['#2e4a46', '#5a7a7a', '#e8eee8'], h: ['douli', 'topknot'], b: ['short'] };
{ const st0 = stepTo; stepTo = function (e, tx, ty, maxN) { return st0(e, tx, ty, maxN || (CUR_MAP === 'zhendong' && e && e.k === 'npc' ? 12000 : undefined)); }; }

/* ---------- 店 ---------- */
Object.assign(SHOPS, {
  zd_jun: { n: '青龍軍需處', buys: ['beast'], stock: [['zd_suoyi', 4, 12], ['zd_jia', 1, 70], ['zd_lin', 4, 18], ['zd_tuan', 8, 3], ['ration', 4, 4]] },
  zd_starshop: { n: '鎮東天星商號', buys: 'all', stock: [['zd_xiang', 10, 3], ['zd_ci', 2, 22], ['zd_cha', 6, 5], ['zd_mi', 10, 3], ['bread', 6, 2], ['tinder', 4, 3], ['incense', 4, 5]] },
  zd_yaoshop: { n: '藥局', buys: ['herb'], stock: [['pot_hp', 4, 7], ['zd_cha', 3, 6], ['herb_zx', 4, 3]] },
  zd_jing: { n: '經閣', stock: [['zd_tuo', 3, 14]] },
  zd_teashop: { n: '東山驛茶棚', stock: [['zd_cha', 6, 5], ['zd_tuan', 6, 3], ['zd_mi', 4, 3]] }
});
const ZD_SHOPS = ['zd_jun', 'zd_starshop', 'zd_yaoshop', 'zd_jing', 'zd_teashop'];
for (const id of ZD_SHOPS) { SHOPS[id].stock = SHOPS[id].stock.filter(r => ITEMS[r[0]] || SHL_DATA.BASES[r[0]]); SHOP_CASH[id] = id === 'zd_starshop' ? 200 : 100; }
DEF.zd_dianji.shop = 'zd_jing';
// 聲望門檻：鱗甲、鱗甲片 20；拓本 10
const ZD_NEED = { zd_jia: ZD.need.jia, zd_lin: ZD.need.jia, zd_tuo: ZD.need.tuo };
{ const b0 = buy; buy = function (e, i, n) {
  const sh = shopOf(e), s = sh && S.shops[sh] && S.shops[sh][i];
  if ((sh === 'zd_jun' || sh === 'zd_jing') && s && ZD_NEED[s.id] && repOf('qinglong') < ZD_NEED[s.id]) return `要青龍軍聲望 ${ZD_NEED[s.id]}（現在 ${zdRep()}）。`;
  return b0(e, i, n);
}; }

/* ---------- 朋友與對頭：幫萬神教、破曉，青龍軍也記一半 ---------- */
let ZD_IN = 0;
{ const F0 = facRep; facRep = function (f, n, why, quiet) {
  const r = F0(f, n, why, quiet);
  if (!ZD_IN && r > 0 && (f === 'wanshen' || f === 'dawn') && FAC.qinglong) { ZD_IN = 1; try { F0('qinglong', r2(r / 2), `青龍軍聽說你幫了${FAC[f].name}`, 1); } finally { ZD_IN = 0; } }
  return r;
}; }

/* ---------- 經文牆與經閣的書：考校的出處 ---------- */
const ZD_TEXT = [
  ['天裂', '「太平千年。一夜天開一縫，色如血，自西而東，無雷無聲。」'],
  ['神墜', '「十二神自天墜，四面八方各一團火。往西那一團是金的，落地前叫了一聲，像雞啼。」'],
  ['血雨', '「神墜之後，紅雨下了七天。雨停了，西邊的樹皮紅到芯裡。」'],
  ['遠征', '「遠征軍出關，名冊上每人最末一欄印著『歸期』。那一欄，至今是空的。」'],
  ['四象印', '「當年護民的四個將領，各分得四象印的一角。軍議時四角拼起來，才蓋得了章。」'],
  ['四軍', '「白虎守西山，朱雀守南山，玄武守北山冰牆，青龍守東山。」'],
  ['東山三神', '「十二神分在四山，每山三神。東山供的是寅、卯、辰：虎、兔、龍。」'],
  ['青龍三護', '「青龍軍三護：護廟、護糧、護路。不抓丁，不擾民；犯了軍規，可以功抵過。」'],
  ['十日', '「古時天上十個日頭。甘淵崖上的射日宗說，他們是后羿的弟子之後。」'],
  ['火神之子', '「南山炎祝部說，那十個日頭是火神之子，射下來的，是他們的祖宗。」'],
  ['裂口', '「天裂之後，地上開了十二道裂口。拜裂教不拜神，拜裂口。」'],
  ['紅霧', '「裂口冒出的霧是紅的，風吹不散。站得久的人，指甲先黑。」'],
  ['破曉旗', '「破曉的軍旗上繡著：不問來處，不棄傷者，天亮以前不卸甲。」'],
  ['立格', '「萬神教講『立格』：人扶人，就替神明立一分格。總壇萬神堂，在扶桑坡。」'],
  ['刻牆', '「今年是天裂後第三年。這面牆，是第一年冬天刻起來的。」'],
  ['山海', '「天下之中曰中山。四面四山，四山之外是海，再往外叫大荒。」']
];
const ZD_BOOK = [
  ['東山經・蜚', '「太山有獸焉，其狀如牛而白首，一目而蛇尾，其名曰蜚。行水則竭，行草則死，見則天下大疫。」'],
  ['東山經・軨軨', '「空桑之山有獸焉，其狀如牛而虎文，其音如欽，其名曰軨軨，其鳴自叫，見則天下大水。」'],
  ['東山經・峳峳', '「𥂋山有獸焉，其狀如馬而羊目、四角、牛尾，其音如獆狗，其名曰峳峳。」'],
  ['鎮東城志', '「鎮東城本東山驛兵站。天裂後一年冬，青龍軍增築城牆，刻經文其上。」'],
  ['各山志・北山', '「北山有冰牆，玄武軍守之，只守不攻。冰牆外是北海冰原。」'],
  ['各山志・西山', '「西山多毒沼古墓。灰窯原在西山東麓，官道過關，十抽其二。」']
];
// 題庫：[題目, [對的, 錯的, 錯的], 出處（碑幾號或書）]
const ZD_Q = [
  ['天裂那一夜，天上的裂縫是什麼顏色、往哪邊開？', ['色如血，自西而東', '色如金，自東而西', '色如墨，自北而南'], '碑・天裂'],
  ['往西墜落的那一團神火，落地前叫聲像什麼？', ['雞啼', '狗嚎', '嬰兒哭'], '碑・神墜'],
  ['神墜之後，紅雨下了幾天？', ['七天', '三天', '十二天'], '碑・血雨'],
  ['遠征軍名冊上，每人最末一欄印著什麼？', ['歸期', '軍餉', '籍貫'], '碑・遠征'],
  ['四軍軍議，要怎樣才蓋得了章？', ['四人各拿一角四象印，拼起來蓋', '統帥輪流蓋', '記錄官一人蓋'], '碑・四象印'],
  ['守北山冰牆的是哪一軍？', ['玄武軍', '白虎軍', '朱雀軍'], '碑・四軍'],
  ['東山供的是哪三神？', ['寅、卯、辰（虎、兔、龍）', '申、酉、戌（猴、雞、狗）', '亥、子、丑（豬、鼠、牛）'], '碑・東山三神'],
  ['青龍軍的「三護」是哪三樣？', ['護廟、護糧、護路', '護城、護將、護旗', '護民、護商、護關'], '碑・青龍三護'],
  ['射日宗自稱是誰的弟子之後？', ['后羿', '祝融', '禺彊'], '碑・十日'],
  ['破曉軍旗：「不問來處，不棄傷者，……」下一句是？', ['天亮以前不卸甲', '刀在人在', '有糧同吃'], '碑・破曉旗'],
  ['萬神教講的「立格」是什麼意思？', ['人扶人，就替神明立一分格', '拜裂口換賜福', '一神一廟，不許合祀'], '碑・立格'],
  ['現在是天裂後第幾年？', ['第三年', '第一年', '第十年'], '碑・刻牆'],
  ['東山經說，蜚出現了，天下會怎樣？', ['大疫', '大水', '大旱'], '經閣・東山經・蜚'],
  ['東山經說，軨軨出現了，天下會怎樣？', ['大水', '大疫', '大風'], '經閣・東山經・軨軨'],
  ['峳峳的叫聲像什麼？', ['獆狗（狗嚎）', '欽（敲木魚）', '嬰兒'], '經閣・東山經・峳峳']
];
// 碑放哪（城牆外、營裡的長廊）：OVAR 記第幾段
const ZD_STELES = [[33, 30], [33, 31], [33, 32], [33, 33], [33, 39], [33, 40], [33, 42], [33, 43], [50, 57], [51, 57], [52, 57], [53, 57], [60, 57], [61, 57], [67, 22], [69, 22]];
function zdReadStele(k) {
  const i = OVAR[k] | 0, t = ZD_TEXT[i % ZD_TEXT.length], st = zdS();
  if (!st.read[i]) { st.read[i] = 1; const n = Object.keys(st.read).length; log(`讀了一段經文牆（${n}／${ZD_TEXT.length}）。`, 'sys'); }
  UI.info(`經文牆・${t[0]}`, `${t[1]}\n\n（字刻得很深，雨水順著筆畫往下流。經閣的老典籍考校，就從牆上出題。）`);
}
Object.assign(ODEF[O.ZD_STELE], { use(x, y, k) { zdReadStele(k); }, hint(k) { const i = OVAR[k] | 0; return { how: '撞上去', act: '讀碑', t: '', st: S.zd && S.zd.read && S.zd.read[i] ? '讀過了' : ZD_TEXT[i % ZD_TEXT.length][0], off: false }; } });
Object.assign(ODEF[O.ZD_SHELF], {
  use(x, y, k) { const b = ZD_BOOK[(OVAR[k] | 0) % ZD_BOOK.length]; UI.info(b[0], `${b[1]}\n\n（要查一樣異獸的弱處、一個地方的來歷，找老典籍。）`); },
  hint(k) { return { how: '撞上去', act: '翻書', t: '', st: ZD_BOOK[(OVAR[k] | 0) % ZD_BOOK.length][0], off: false }; }
});

/* ---------- 考校 ---------- */
function zdExamWhy() { const st = zdS(); return st.exam ? '已經過了' : st.examD === day() ? '今天考過了，明天再來' : ''; }
function zdExamPick() { const f = zdF('q'); if (f) return f.slice(0, ZD.exam.n); const ids = ZD_Q.map((q, i) => i); for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; } return ids.slice(0, ZD.exam.n); }
function zdExamStart() {
  const why = zdExamWhy(); if (why) return UI.info('考校', why === '已經過了' ? '「你考過了。去找將軍吧。」' : '「一天只考一回。回去把牆上的字再讀一遍。」');
  const st = zdS(); st.examD = day();
  zdExamAsk({ qs: zdExamPick(), i: 0, ok: 0, miss: [] });
}
function zdExamAsk(x) {
  if (x.i >= x.qs.length) return zdExamEnd(x);
  const q = ZD_Q[x.qs[x.i]], order = [0, 1, 2].sort((a, b) => h2(x.qs[x.i], a, 3933 + day()) - h2(x.qs[x.i], b, 3933 + day()));
  UI.choice(`考校・第 ${x.i + 1}／${x.qs.length} 題`, `老典籍慢慢念：\n「${q[0]}」`, order.map(j => [q[1][j], () => { if (j === 0) x.ok++; else x.miss.push(q[2]); x.i++; zdExamAsk(x); }]));
}
function zdExamEnd(x) {
  const st = zdS(), pass = x.ok >= ZD.exam.pass;
  if (pass) { st.exam = 1; P.gold += ZD.exam.pay; facRep('qinglong', ZD.exam.rep, '考校過關'); log(`考校答對 ${x.ok}／${x.qs.length}，過了。賞銀 ${ZD.exam.pay} 兩。拿著考單去將軍府找將軍投軍。`, 'good'); }
  else log(`考校答對 ${x.ok}／${x.qs.length}，沒過（要 ${ZD.exam.pass}）。`, 'bad');
  UI.refresh();
  UI.info('考校', pass ? `「${x.ok} 題。字是讀過的。」他在冊子上寫了你的名字。「拿去給將軍看。」` : `「${x.ok} 題。」他搖搖頭。「去看看：${[...new Set(x.miss)].join('、')}。明天再來。」`);
  return pass;
}

/* ---------- 查書、抄書 ---------- */
const ZD_LOOKUP = [
  ['zd_fei', '蜚', '「蜚，白頭獨眼，蛇尾。走過的草就枯——東南枯草坡就是牠的窩。牠吐病氣，打牠先備解毒的。認清牠那隻眼，往眼下打。」'],
  ['zd_ling', '軨軨', '「軨軨，牛身虎紋，在青溪南岸。晴天一頭，下雨天兩頭一起出來——挑晴天去。牠衝撞之前會低頭，退一步再打。」'],
  ['zd_you', '峳峳', '「峳峳，馬身四角，北坡茶林裡。跑得快，耐不住久打：守住牠頭兩下，後面就好打了。」'],
  ['zd_pirate', '水匪', '「青溪的水匪，船泊在南岸東段。他們怕青龍旗——看見兵就散，所以專挑雨天、夜裡。」']
];
const ZD_PLACE = [['c_zd_city', '鎮東城'], ['c_zd_village', '無皋村'], ['c_zd_yi', '鎮東義莊']];
function zdLookup(i) {
  if (P.gold < ZD.look) return `「查一回 ${ZD.look} 兩，香油錢。」`;
  P.gold -= ZD.look; const st = zdS();
  if (i < ZD_LOOKUP.length) { const [m, n, t] = ZD_LOOKUP[i]; st.know[m] = 1; if (SHL_LORE.CODEX['c_' + m]) loreAdd('c_' + m, '經閣查書'); log(`你在經閣查了${n}的弱處：之後打${n}，傷害 +${Math.round((ZD.know - 1) * 100)}%。`, 'good'); UI.refresh(); return t; }
  const [c, n] = ZD_PLACE[i - ZD_LOOKUP.length]; loreAdd(c, '經閣查書'); UI.refresh();
  return `「${n}？」他抽出一卷志書，指給你看。\n${SHL_LORE.CODEX[c].text}`;
}
function zdCopyWhy() { const st = zdS(); return repOf('qinglong') < ZD.need.tuo ? `要青龍軍聲望 ${ZD.need.tuo}` : st.copyD === day() ? '今天抄過了' : ''; }
Object.assign(ODEF[O.ZD_DESK], {
  use() {
    const w = zdCopyWhy(); if (w) return UI.info('抄書案', `案上一疊紙、一方硯。${w}。`);
    actRing(ZD.copy.mins, '抄書', () => {
      if (!passTime(ZD.copy.mins, { fat: 3 })) return;
      const st = zdS(); st.copyD = day(); P.gold += ZD.copy.pay; facRep('qinglong', ZD.copy.rep, '在經閣抄書');
      log(`你把一卷蟲蛀了的志書抄了一份新的。老典籍翻了翻，給了你 ${ZD.copy.pay} 兩。`, 'good'); UI.refresh();
    });
  },
  hint() { const w = zdCopyWhy(); return { how: '撞上去', act: '抄書', t: w ? '' : `${ZD.copy.mins} 分`, st: w || `${ZD.copy.pay} 兩・聲望 +${ZD.copy.rep}`, off: !!w }; }
});

/* ---------- 屯田幫工：拔稗草 ---------- */
function zdFarmSync() {
  const st = S.zd, on = st && st.farm;
  ZD_WEEDS.forEach(([x, y], i) => { const k = K(x, y), want = on && on[i]; if (want && !OB[k]) OB[k] = O.ZD_WEED; else if (!want && OB[k] === O.ZD_WEED) OB[k] = 0; });
}
Object.assign(ODEF[O.ZD_WEED], {
  use(x, y) {
    const st = zdS(), i = ZD_WEEDS.findIndex(w => w[0] === x && w[1] === y); if (!st.farm || i < 0 || !st.farm[i]) return;
    actRing(ZD.farm.mins, '拔稗草', () => {
      if (!passTime(ZD.farm.mins, { fat: 2 })) return;
      st.farm[i] = 0; zdFarmSync(); const left = st.farm.filter(Boolean).length;
      log(left ? `連根拔起一叢稗草，甩掉泥。還剩 ${left} 叢。` : '最後一叢稗草也拔了。回去找屯田校尉。', left ? 'sys' : 'good'); UI.refresh();
    });
  },
  hint() { return { how: '撞上去', act: '拔稗草', t: `${ZD.farm.mins} 分`, st: '屯田幫工', off: false }; }
});

/* ---------- 護送神像 ---------- */
const zdBearer = () => S.ents.find(e => e.def === 'zd_bearer' && !e.dead);
function zdEscWhy() { const q = S.zd && S.zd.q2; return repOf('qinglong') < ZD.need.esc ? `要青龍軍聲望 ${ZD.need.esc}` : q && q.st === 'on' ? '護送中' : q && q.d === day() ? '今天送過了' : ''; }
function zdEscStart() {
  const b = zdBearer(); if (!b) return '「抬神像的兵不在。改天吧。」';
  const st = zdS(); st.q2 = { st: 'on', amb: 0, d: day() }; b.follow = 1; b.st = 'n'; b._path = null;
  UI.refresh(); return '「一尊卯神的木像，萬神堂要的。他背著，你護著，出西門送到東山驛茶棚，扶桑坡的人在那裡接。路上小心拜裂教——他們專搶神像。」';
}
function zdEscStep() {
  const q = S.zd && S.zd.q2; if (!q || q.st !== 'on') return;
  const b = zdBearer();
  if (!b) { q.st = 'fail'; facRep('qinglong', -2, '護送的兵倒了'); log('抬神像的兵倒下了，神像滾進了泥裡。護送失敗。', 'bad'); return; }
  const f = zdF('amb');
  if (!q.amb && P.x >= 14 && P.x <= 26 && P.y >= 32 && P.y <= 40 && (f === undefined ? true : !!f)) {
    q.amb = 1; let n = 0;
    for (const [dx, dy] of [[-4, -2], [-5, 2]]) { const x = P.x + dx, y = P.y + dy; if (passable(x, y) && !entAt(x, y)) { const e = spawnFoe('je_cultist', x, y); if (e) { alertFoe(e, false); n++; } } }
    if (n) { log('路邊的竹叢裡鑽出兩個披紅布的人——拜裂教徒：「把神像留下！神早就掉下來了！」', 'bad'); UI.stopAuto(); }
  }
  if (!q.amb && f === 0 && P.x <= 26) q.amb = 1;
  if (mdist(P, { x: ZD_ESC_TO[0], y: ZD_ESC_TO[1] }) <= 2 && mdist(b, P) <= 3) {
    q.st = 'done'; b.follow = 0; b._path = null; P.gold += ZD.esc.pay;
    log(`神像交到了萬神教救苦隊的人手上。護廟兵合掌一拜，掏出 ${ZD.esc.pay} 兩給你。`, 'good');
    facRep('qinglong', ZD.esc.rep, '護送神像'); facRep('wanshen', 1, '神像送到了萬神堂'); if (FAC.cult) facRep('cult', -2, '你壞了拜裂教的事'); UI.refresh();
  }
}
// 帶著抬神像的兵出了這張圖：他不跟過去，護送算失敗
{ const go0 = gotoMap; gotoMap = function (id, x, y) {
  if (mapId() === 'zhendong' && id !== 'zhendong' && S.zd && S.zd.q2 && S.zd.q2.st === 'on') { const b = zdBearer(); if (b) b.follow = 0; S.zd.q2.st = 'fail'; log('護廟兵不肯出東山驛：「說好送到茶棚的。」護送沒完成。', 'bad'); }
  return go0(id, x, y);
}; }

/* ---------- 淹橋：下雨天矮石板橋上漫水，過不去 ---------- */
let ZD_FL = -1;
function zdFloodSync(force) {
  if (!S || CUR_MAP !== 'zhendong') return;
  const on = zdRain() ? 1 : 0; if (on === ZD_FL && !force) return; const was = ZD_FL; ZD_FL = on;
  for (let k = 0; k < MW * MH; k++) { if (GR[k] !== G.ZD_LOWBR) continue; const x = k % MW, y = (k / MW) | 0;
    if (on) { if (!OB[k] && !entAt(x, y) && !(P.x === x && P.y === y)) { OB[k] = O.ZD_FLOOD; } } else if (OB[k] === O.ZD_FLOOD) OB[k] = 0;
    if (typeof MINI_G !== 'undefined' && MINI_G) miniPaint(k); }
  if (was >= 0 && was !== on && !P._away) log(on ? '雨下大了。水渠漲起來，矮石板橋淹了——要過渠，走石拱橋。' : '雨停了，渠水退下去，矮石板橋又露出來了。', 'sys');
}
Object.assign(ODEF[O.ZD_FLOOD], { use() { UI.info('淹了的矮橋', '渾水漫過橋面，看不見石板在哪。硬走會被沖進渠裡。\n繞去石拱橋吧，雨停了水就退。'); }, hint() { return { how: '撞上去', act: '看', t: '', st: '淹了・走石拱橋', off: true }; } });

/* ---------- 營門、經閣內室：只擋玩家 ---------- */
function zdBlockWhy(x, y) {
  if (ZD_CAMP_GATE.some(g => g[0] === x && g[1] === y) && P.y > y && !countItem('zd_pai')) return ['zd_gate', '「營裡憑營牌進。」（先過經閣的考校，再到將軍府找將軍投軍）'];
  if (ZD_INNER.some(g => g[0] === x && g[1] === y) && P.y > y && repOf('qinglong') < ZD.need.tuo) return ['zd_dianji', `「內室是抄書的地方。」（要青龍軍聲望 ${ZD.need.tuo}，現在 ${zdRep()}）`];
  return null;
}
{ const tm0 = tryMove; tryMove = function (dx, dy, atk) {
  if (zdHere() && !atk && !S.over) {
    const x = P.x + dx, y = P.y + dy, why = zdBlockWhy(x, y);
    if (why && !entAt(x, y)) { const g = S.ents.find(e => e.def === why[0] && !e.dead && e.st !== 's' && mdist(e, P) <= 6); if (g) say(g, why[1].replace(/（.*$/, '')); log(why[1], 'bad'); UI.stopAuto(); return false; }
  }
  return tm0(dx, dy, atk);
}; }

/* ---------- 投軍、本事 ---------- */
function zdJoin() {
  const st = zdS();
  if (!st.exam) return '「先去經閣，讓老典籍考一考。」他慢慢說。「青龍軍要的兵……得先知道自己守的是什麼。」';
  if (P.karma <= -30) return '「你身上的血腥氣太重。青龍軍不收。」';
  if (st.mem && countItem('zd_pai')) return '「你的名字在冊子上了。」';
  const again = st.mem; st.mem = 1; if (!countItem('zd_pai')) addItem('zd_pai', 1);
  if (!again && FAC.warlord) facRep('warlord', -1, '白虎軍嫌你投了青龍');
  log(again ? '將軍補發了一塊營牌。' : '你的名字記進了青龍軍的冊子，領了營牌：從此進得了青龍營。', 'good'); UI.refresh();
  return again ? '「……丟了，就再寫一塊。」' : '「從今天起……廟、糧、路，也是你要守的了。」';
}
skDef({ id: 'zd_wenzha', prof: 'dun', lv: 0, kind: 'act', use: 'fight', way: 'teach', tgt: 'self', n: '穩紮', ic: 'sk_hold', cd: 5, fat: 4, hv: 120,
  d: '青龍軍的步法：腳下不動，照防禦算；之後三息內，你的出手必中、傷害 ×1.2。打鬥中用。冷卻 5、疲累 +4。',
  teach: [{ who: 'zd_general', fee: 30, hrs: 4, why: () => (repOf('qinglong') < ZD.need.skill ? `要青龍軍聲望 ${ZD.need.skill}` : '') }],
  run(ctx) { ctx.def = 1; P.zdWz = S.t + 6; gainProf('dun', 2); log('你兩腳一前一後釘在地上，呼吸放慢——穩紮。', 'sys'); UI.float(P.x, P.y, '穩紮', '#5ab88a'); } });

/* ---------- 對話：頭上的按鈕 ---------- */
Object.assign(HB, { zd_exam: ['zd_tuo', '考校'], zd_look: ['zd_tuo', '查書'], zd_join: ['zd_pai', '投軍'], zd_farm: ['zd_mi', '屯田幫工'], zd_esc: ['ui_quest', '護送'],
  zd_q3: ['ui_quest', '除水匪'], zd_rice: ['zd_mi', '捐米'], zd_rules: ['ui_rumor', '問規矩'] });
const ZD_RULES = '「鎮東城的規矩：一、城裡不許動刀；二、青龍營憑營牌進，營牌要先過經閣的考校、再找將軍；三、經閣內室抄書，要青龍軍聲望 10；四、雨天矮橋淹了，走石拱橋。犯了，軍法所見——青龍軍許你以功抵過。」';
{ const to0 = talkOpts; talkOpts = function (e, sub, atk) {
  const o = to0(e, sub, atk); if (sub || e.k !== 'npc' || e.st === 's' || !/^zd_/.test(e.def)) return o;
  const i0 = o.findIndex(x => x.act === 'gift' || x.act === 'crime'), at = i0 < 0 ? o.length : i0, add = (x) => o.splice(at, 0, x), st = zdS(), rep = zdRep();
  if (e.def === 'zd_dianji') {
    const w = zdExamWhy(); add({ act: 'zd_exam', label: '考校', extra: w || `${ZD.exam.n} 題・答對 ${ZD.exam.pass} 題過關`, dis: !!w });
    add({ act: 'zd_look', label: '查書', extra: `${ZD.look} 兩・異獸的弱處、地方的來歷`, dis: P.gold < ZD.look });
  }
  if (e.def === 'zd_general') add({ act: 'zd_join', label: st.mem ? '補領營牌' : '投軍', extra: !st.exam ? '先過考校' : st.mem && countItem('zd_pai') ? '已經投了' : '領營牌・進青龍營', dis: !st.exam || (st.mem && !!countItem('zd_pai')) });
  if (e.def === 'zd_tunwei') { const done = st.farm && !st.farm.some(Boolean); add({ act: 'zd_farm', label: done ? '回報：稗草拔完了' : '屯田幫工', extra: st.farmD === day() && !st.farm ? '今天幫過了' : st.farm ? (done ? `${ZD.farm.pay} 兩・稻米・聲望 +${ZD.farm.rep}` : `還剩 ${st.farm.filter(Boolean).length} 叢稗草`) : '拔五叢稗草', dis: st.farmD === day() && !st.farm }); }
  if (e.def === 'zd_duwei') { const w = zdEscWhy(); add({ act: 'zd_esc', label: '護送神像', extra: w || '出西門送到東山驛茶棚', dis: !!w }); add({ act: 'zd_rules', label: '問規矩', extra: '營、經閣、矮橋' }); }
  if (e.def === 'zd_dawnsgt') { const q = st.q3; if (!q || q.st !== 'done') add({ act: 'zd_q3', label: !q ? '有什麼要幫忙' : q.n >= ZD.pirate.n ? '回報：水匪打了' : '除水匪', extra: !q ? '青溪的水匪' : q.n >= ZD.pirate.n ? `${ZD.pirate.pay} 兩・破曉聲望` : `打了 ${q.n || 0}／${ZD.pirate.n}・青溪南岸東段` }); }
  if (e.def === 'zd_zhou') add({ act: 'zd_rice', label: '捐米', extra: st.rice === day() ? '今天捐過了' : `稻米 ${ZD.rice}・萬神教 +1`, dis: st.rice === day() || countItem('zd_mi') < ZD.rice });
  if (DEF[e.def].guard && /門/.test(DEF[e.def].role)) add({ act: 'zd_rules', label: '問規矩', extra: '進城的規矩' });
  return o;
}; }
{ const ip0 = interactPanel; interactPanel = function (e, line) {
  ip0(e, line); if (!HEAD || HEAD.e !== e || !HEAD.on || !/^zd_/.test(e.def)) return;
  const H = HEAD.on, done = function (s) { if (HEAD === this) this.line = s; };
  H.zd_exam = function () { headClose(); zdExamStart(); };
  H.zd_look = function () { headClose(); UI.choice('查書', `老典籍推了推眼鏡：「查什麼？一回 ${ZD.look} 兩。」`, ZD_LOOKUP.map(([, n], i) => [`查${n}的弱處`, () => UI.info('經閣・查書', zdLookup(i))]).concat(ZD_PLACE.map(([, n], j) => [`查${n}的來歷`, () => UI.info('經閣・查書', zdLookup(ZD_LOOKUP.length + j))]), [['算了']])); };
  H.zd_join = function () { done.call(this, zdJoin()); };
  H.zd_rules = function () { done.call(this, ZD_RULES); };
  H.zd_farm = function () {
    const st = zdS();
    if (!st.farm) { st.farm = ZD_WEEDS.map(() => 1); st.farmD = day(); zdFarmSync(); return done.call(this, '「田裡長了五叢稗草，比稻高一截，一眼就認得。連根拔，別踩倒秧。」'); }
    if (st.farm.some(Boolean)) return done.call(this, '「還有幾叢。比稻高的那種。」');
    st.farm = null; zdFarmSync(); P.gold += ZD.farm.pay; addItem('zd_mi', 2); facRep('qinglong', ZD.farm.rep, '屯田幫工'); UI.refresh();
    done.call(this, `「好。」他塞給你 ${ZD.farm.pay} 兩、兩把今年的米。「兵種的米，比買的香。」`);
  };
  H.zd_esc = function () { done.call(this, zdEscStart()); };
  H.zd_q3 = function () {
    const st = zdS(), q = st.q3;
    if (!q) { st.q3 = { st: 'on', n: 0 }; return done.call(this, '「青溪南岸東段泊著幾條破船，是水匪的。專劫往鎮上送米的船。去打掉兩個——青龍的兵不好下水，我們破曉不怕。」'); }
    if ((q.n || 0) < ZD.pirate.n) return done.call(this, '「南岸東段，過了南門的石拱橋往東走。」');
    q.st = 'done'; P.gold += ZD.pirate.pay; facRep('dawn', 2, '替破曉打了水匪'); UI.refresh();
    done.call(this, `「好！」她數了 ${ZD.pirate.pay} 兩給你。「青龍那邊我去說，他們會記你一筆。」`);
  };
  H.zd_rice = function () {
    const st = zdS(); if (countItem('zd_mi') < ZD.rice) return done.call(this, '「心意到了就好。」');
    takeItems('zd_mi', ZD.rice); st.rice = day(); facRep('wanshen', 1, '在鎮東神龕捐米'); UI.refresh();
    done.call(this, '「多謝。今晚的粥能稠一點了。」');
  };
}; }

/* ---------- 物件：木牌、井、鐘、神龕、施粥桌、路障 ---------- */
const zdInfo = (act, st) => ({ how: '撞上去', act, t: '', st: st || '', off: false });
const ZD_READ = {
  [O.ZD_BOARD]: ['木牌', '（每塊牌寫的不一樣，撞上去看）'],
  [O.ZD_WELL]: ['老井', '青石井欄磨得像玉，欄上有一道一道繩痕。水很甜。\n村裡人說這口井比鎮東城還老，天裂那年也沒紅過。'],
  [O.ZD_SHRINE]: ['萬神神龕', '一排小小的神像：有虎、有兔、有龍，還有幾尊叫不出名字的。龕前一碗米、兩根香。\n萬神教的人說，誰扶了人，就是替這些神立了一分格。'],
  [O.ZD_DOLE]: ['施粥桌', '大鍋裡熬著稀粥，桌邊排著幾個貧民坊的人。施粥婆說萬神堂捎了米來，她在這邊熬。'],
  [O.ZD_BLOCK]: ['路障', '拒馬橫在路上，綁著一面小青龍旗。木牌：「往南，路還沒修通。—— 青龍軍」'],
  [O.ZD_BELL]: ['鐘架', ODEF[O.ZD_BELL].t], [O.ZD_FLAG]: ['青龍旗', ODEF[O.ZD_FLAG].t], [O.ZD_TOWER]: ['瞭望台', ODEF[O.ZD_TOWER].t], [O.ZD_WHEEL]: ['水車', ODEF[O.ZD_WHEEL].t],
  [O.ZD_TEA]: ['茶棚', ODEF[O.ZD_TEA].t], [O.ZD_CENSER]: ['香爐', ODEF[O.ZD_CENSER].t], [O.ZD_PILLAR]: ['長廊', ODEF[O.ZD_PILLAR].t + '\n木牌上寫的是軍規：不抓丁，不擾民，見廟必護。'], [O.ZD_BOAT]: ['小漁船', ODEF[O.ZD_BOAT].t],
  [O.ZD_CLOTH]: ['白布幡', ODEF[O.ZD_CLOTH].t + '\n每一條底下，是一個還沒人來認的名字。'], [O.ZD_LANTERN]: ['石燈籠', ODEF[O.ZD_LANTERN].t], [O.ZD_WILLOW]: ['柳', ODEF[O.ZD_WILLOW].t]
};
const ZD_BOARD_T = {};   // 木牌各自的字（K → 字），生成時填
for (const id in ZD_READ) Object.assign(ODEF[id], { use(x, y, k) { if (+id === O.ZD_BOARD) return UI.info('木牌', ZD_BOARD_T[k] || '字被雨水沖花了。'); UI.info(ZD_READ[id][0], ZD_READ[id][1]); }, hint() { return zdInfo('看'); } });

/* ---------- 生成 ---------- */
function buildZhendong() {
  GR = new Uint16Array(MW * MH).fill(G.GRASS); OB = new Uint16Array(MW * MH); ROAD = new Uint8Array(MW * MH); ZN = new Int16Array(MW * MH).fill(-1); BIN = new Int16Array(MW * MH).fill(-1);
  for (const k in ZD_BOARD_T) delete ZD_BOARD_T[k];
  const put = (x, y, o, v) => { if (!inb(x, y)) return; const k = K(x, y); OB[k] = o; if (v !== undefined) OVAR[k] = v; };
  const wide = (x, y, o, v) => { put(x, y, o, v); put(x + 1, y, O.WIDE); };
  const gset = (x, y, g) => { if (inb(x, y)) GR[K(x, y)] = g; };
  const rect = (x0, y0, x1, y1, fn) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inb(x, y)) fn(x, y); };
  const path = (x, y) => { if (GR[K(x, y)] === G.WATER || GR[K(x, y)] === G.DEEP) return; gset(x, y, G.PATH); ROAD[K(x, y)] = 1; };
  const slab = (x, y) => { if (GR[K(x, y)] === G.WATER) return; gset(x, y, G.ZD_SLAB); ROAD[K(x, y)] = 1; };
  const bridge = (x0, y0, x1, y1, g) => rect(x0, y0, x1, y1, (x, y) => { if (GR[K(x, y)] === G.WATER) { gset(x, y, g); ROAD[K(x, y)] = 1; } });
  const board = (x, y, t) => { put(x, y, O.ZD_BOARD); ZD_BOARD_T[K(x, y)] = t; };
  const cont = (x, y, o, lock, z, extra) => { put(x, y, o); CONT_INIT[K(x, y)] = Object.assign({ items: contItems(z, extra), lock, z }, extra || {}); };
  // 草地：北坡深一點；青溪、海、水渠
  rect(0, 0, MW - 1, 30, (x, y) => { if (vnoise(x / 6, y / 6, 3941) > .55) gset(x, y, G.DGRASS); });
  const riverY = (x) => 64 + Math.round(2 * Math.sin(x * .09));
  for (let x = 0; x < MW; x++) { const c = riverY(x); for (let y = c - 1; y <= c + 1; y++) gset(x, y, G.WATER); }
  const seaX = (y) => 105 + Math.round(1.5 * Math.sin(y * .2));
  for (let y = 0; y < MH; y++) { const s = seaX(y); for (let x = s - 3; x < MW; x++) gset(x, y, x >= s + 2 ? G.DEEP : x >= s ? G.WATER : G.ZD_SHORE); }
  rect(0, 44, seaX(44), 45, (x, y) => gset(x, y, G.WATER));                       // 東西向的水渠：屯田一路穿城入海
  rect(62, 14, 63, riverY(62) - 1, (x, y) => gset(x, y, G.WATER));                 // 南北向的水渠：城北到青溪
  // 蜚的枯草坡
  rect(86, 63, 111, 79, (x, y) => { if (GR[K(x, y)] === G.GRASS && ((x - 98) / 12) ** 2 + ((y - 71) / 7) ** 2 + (vnoise(x / 3, y / 3, 3942) - .5) * .6 < 1) gset(x, y, G.ZD_DEAD); });
  // 城：青灰城牆兩格厚，城裡鋪青石板
  const [X0, Y0, X1, Y1] = ZD_RECT;
  rect(X0, Y0, X1, Y1, (x, y) => { if (x <= X0 + 1 || x >= X1 - 1 || y <= Y0 + 1 || y >= Y1 - 1) put(x, y, O.WALL_T); });
  rect(34, 35, 35, 37, (x, y) => { put(x, y, 0); slab(x, y); }); rect(79, 35, 80, 37, (x, y) => { put(x, y, 0); slab(x, y); }); rect(56, 55, 58, 56, (x, y) => { put(x, y, 0); slab(x, y); });
  rect(36, 35, 78, 37, slab); rect(56, 24, 58, 54, slab); rect(36, 34, 78, 34, (x, y) => { if (GR[K(x, y)] !== G.WATER) gset(x, y, G.ZD_SLAB); }); rect(36, 38, 78, 38, (x, y) => { if (GR[K(x, y)] !== G.WATER) gset(x, y, G.ZD_SLAB); });
  rect(36, 43, 61, 43, slab); rect(36, 46, 61, 46, slab); rect(64, 46, 78, 46, slab); rect(64, 43, 78, 43, slab); rect(69, 39, 70, 42, slab); rect(64, 51, 78, 54, slab); rect(59, 51, 61, 54, slab);
  rect(50, 15, 50, 34, slab); rect(36, 25, 61, 26, slab); rect(36, 14, 61, 14, slab);
  // 橋：石拱橋（雨天也走得過）、矮石板橋（下雨就淹）
  bridge(56, 44, 58, 45, G.ZD_ARCH); bridge(62, 35, 63, 37, G.ZD_ARCH); bridge(62, 52, 63, 53, G.ZD_ARCH);
  bridge(44, 44, 45, 45, G.ZD_LOWBR); bridge(69, 44, 70, 45, G.ZD_LOWBR); bridge(62, 25, 63, 26, G.ZD_LOWBR);
  // 屋子
  for (const b of ZD_BLD) {
    const bi = BIDX[b.id], x1 = b.x + b.w - 1, y1 = b.y + b.h - 1;
    rect(b.x, b.y, x1, y1, (x, y) => { ZN[K(x, y)] = bi; BIN[K(x, y)] = bi; gset(x, y, b.floor); ROAD[K(x, y)] = 0; put(x, y, x === b.x || x === x1 || y === b.y || y === y1 ? b.wall : 0); });
    for (const [ax, ay, bx, by] of b.iw || []) rect(ax, ay, bx, by, (x, y) => put(x, y, b.wall));
    for (const [x, y, d] of b.doors) { put(x, y, O.DOOR); DOORS[K(x, y)] = Object.assign({ b: bi }, d); }
    for (const [x, y] of b.wins) put(x, y, b.wall === O.WALL_S ? O.WIN_S : O.WIN_H);
  }
  const Z = BIDX;
  // 經閣：內室（北）書架、抄書案；前堂（南）書架、櫃台
  for (const [x, i] of [[38, 0], [40, 1], [46, 2], [48, 3]]) put(x, 16, O.ZD_SHELF, i); put(39, 16, O.BED); put(42, 17, O.ZD_DESK); put(45, 17, O.ZD_DESK); put(48, 18, O.ZD_CENSER);
  for (const [x, i] of [[38, 20], [40, 21], [46, 22], [48, 23]]) put(x, 21, O.ZD_SHELF, i % ZD_BOOK.length); put(38, 23, O.ZD_SHELF, 4); put(48, 23, O.ZD_SHELF, 5); put(44, 21, O.TABLE);
  // 將軍府：案、令旗、書架、香爐；床
  put(52, 16, O.BED); put(56, 17, O.TABLE); put(55, 17, O.CHAIR); put(54, 16, O.ZD_FLAG); put(59, 16, O.ZD_FLAG); put(60, 18, O.ZD_SHELF, 3); put(52, 20, O.ZD_SHELF, 4); put(60, 21, O.ZD_CENSER);
  cont(52, 22, O.CHEST, 3, Z.zd_b_fu);
  // 軍法所：鐵柵牢房、證物箱
  rect(38, 29, 43, 29, (x, y) => { if (x !== 40) put(x, y, O.ZX_IRON); }); put(38, 28, O.BED); put(43, 28, O.JL_PAIL); put(42, 31, O.TABLE); cont(43, 31, O.CHEST, 3, Z.zd_jail, { evid: 1 }); put(38, 32, O.ZD_BOARD);
  ZD_BOARD_T[K(38, 32)] = '「軍法所」\n青龍軍法：殺人者抵，傷人者杖，盜者償。\n立了功的，可以功抵過。';
  // 天星商號
  put(47, 28, O.SHELF); put(48, 28, O.SHELF); put(52, 29, O.BED); put(51, 31, O.COUNTER); put(52, 31, O.ZD_CENSER); cont(47, 31, O.CHEST, 2, Z.zd_b_star);
  // 破曉分營：門前一口井
  put(38, 42, O.BED); put(43, 41, O.TABLE); put(38, 40, O.RACK); put(42, 38, O.ZD_WELL);
  // 民居
  put(48, 42, O.BED); put(51, 41, O.STOVE); put(65, 41, O.BED); put(67, 40, O.STOVE);
  // 軍需處
  put(77, 41, O.BED); put(72, 40, O.SHELF); put(76, 39, O.RACK); put(73, 41, O.BARREL);
  // 客店：堂屋（北）、客房（南）
  put(46, 49, O.BED); put(39, 49, O.TABLE); put(38, 49, O.CHAIR); put(47, 48, O.STOVE); for (const x of [38, 42, 44, 46]) put(x, 53, O.BED);
  // 藥局
  put(54, 51, O.BED); put(51, 50, O.SHELF); put(54, 48, O.SHELF); put(51, 48, O.ZD_CENSER);
  // 貧民坊：棚屋、神龕、施粥桌
  put(65, 48, O.BED); put(76, 48, O.BED); put(74, 49, O.STOVE); put(76, 52, O.ZD_SHRINE); wide(71, 52, O.ZD_DOLE); put(71, 54, O.BENCH); put(72, 54, O.BENCH); put(78, 52, O.ZD_CENSER);
  // 青龍營：營牆、營門；營房的通鋪；校場兼講堂（細砂院、蒲團、木人樁）、鐘架、長廊、香爐、旗
  rect(64, 14, 64, 32, (x, y) => put(x, y, O.WALL_S)); rect(64, 32, 78, 32, (x, y) => { if (!ZD_CAMP_GATE.some(g => g[0] === x)) put(x, y, O.WALL_S); });
  rect(65, 21, 78, 31, (x, y) => gset(x, y, G.ZD_YARD)); rect(65, 14, 78, 14, (x, y) => gset(x, y, G.ZD_YARD)); for (const [x, y] of ZD_CAMP_GATE) { gset(x, y, G.ZD_SLAB); ROAD[K(x, y)] = 1; }
  for (const x of [67, 69, 73, 75, 77]) put(x, 16, O.BED); for (const x of [67, 69, 73, 75, 77]) put(x, 18, O.BED); put(76, 19, O.RACK);
  for (const x of [65, 66, 68, 72, 74, 76, 78]) put(x, 21, O.ZD_PILLAR); for (let y = 23; y <= 31; y += 2) put(65, y, O.ZD_PILLAR);
  for (let y = 24; y <= 27; y++) for (let x = 67; x <= 75; x += 2) put(x, y, O.ZD_MAT);
  wide(76, 22, O.ZD_BELL); put(72, 22, O.ZD_CENSER); put(78, 23, O.ZD_FLAG); for (const [x, y] of [[67, 30], [69, 30]]) put(x, y, O.DUMMY, x % 2); put(77, 30, O.TARGET); put(78, 27, O.RACK);
  for (const [x, y] of [[69, 33], [72, 33]]) put(x, y, O.ZD_FLAG);
  board(68, 33, '「青龍營」\n生人：在門外看，別進。\n過了經閣考校、找將軍投軍的，憑營牌進。\n青龍軍聲望 25：護廟都尉派護送；30：將軍傳〈穩紮〉。\n兇名在外的，不收。\n—— 青龍軍');
  // 經文碑（城牆外、營裡長廊下）
  ZD_STELES.forEach(([x, y], i) => put(x, y, O.ZD_STELE, i));
  // 街上的石燈籠、柳、木牌
  for (const [x, y] of [[37, 38], [53, 34], [60, 34], [66, 34], [76, 38], [55, 47], [59, 43], [36, 46], [64, 43], [78, 46], [32, 34], [32, 38], [81, 34], [81, 38], [55, 57], [59, 57]]) put(x, y, O.ZD_LANTERN);
  for (const [x, y] of [[54, 43], [60, 46], [46, 46], [36, 43], [66, 43], [77, 43], [61, 51]]) put(x, y, O.ZD_WILLOW, (x + y) % 2);
  board(44, 34, '「經閣」\n生人：前堂翻書、查書、考校。\n青龍軍聲望 10：進內室抄書，買經文拓本。\n—— 經閣');
  board(61, 34, `「鎮東城」\n城裡不許動刀。雨天水渠漲，矮石板橋會淹，過渠走石拱橋。\n西門外是屯田、東山驛；東門外是無皋村；南門外過了青溪是義莊。\n—— 鎮東將軍府`);
  // 城外：西門外的路、東山驛茶棚、屯田
  rect(0, 35, 33, 37, path); rect(81, 35, 101, 37, path); rect(56, 57, 58, 78, path); bridge(56, 60, 58, 70, G.ZD_ARCH);
  wide(5, 32, O.ZD_TEA); put(3, 33, O.BED); put(8, 31, O.BENCH); put(4, 31, O.BENCH); put(10, 33, O.ZD_FLAG);
  board(11, 34, `「東山驛」\n西：扶桑坡、廢廟群（約 ${ZD.hours} 個時辰，帶夠乾糧）。\n東：鎮東城（青龍軍治所）。\n—— 乘黃鏢局・東山驛`);
  rect(4, 39, 31, 43, (x, y) => gset(x, y, G.ZD_PADDY)); rect(4, 46, 31, 60, (x, y) => gset(x, y, G.ZD_PADDY));
  for (const x of [13, 22]) { rect(x, 38, x, 43, path); rect(x, 46, x, 60, path); } rect(4, 52, 31, 52, path); rect(4, 38, 31, 38, path);
  bridge(13, 44, 13, 45, G.ZD_ARCH); bridge(22, 44, 22, 45, G.ZD_LOWBR);
  wide(9, 44, O.ZD_WHEEL); put(33, 41, O.ZD_TOWER); put(2, 40, O.ZD_TOWER); put(32, 47, O.ZD_FLAG);
  board(30, 34, '「青龍軍屯田」\n兵種的田，別踩秧。\n夜裡有人偷米，看見了喊一聲。\n要幫工的，找屯田校尉。');
  // 東門外：無皋村（矮房、石欄、老井），望得到海
  put(93, 33, O.ZD_WELL); for (const [x, y, v] of [[92, 32, 2], [94, 32, 2], [92, 34, 2], [94, 34, 2]]) put(x, y, O.ZD_RAIL, v);
  for (let y = 25; y <= 43; y++) if (y < 34 || y > 38) put(101, y, O.ZD_RAIL, 1);
  for (let x = 85; x <= 100; x++) if (!OB[K(x, 25)]) put(x, 25, O.ZD_RAIL, 0);
  put(88, 33, O.BENCH); put(98, 41, O.BARREL); put(99, 33, O.ZD_WILLOW, 1);
  wide(102, 30, O.ZD_BOAT); wide(102, 40, O.ZD_BOAT); rect(102, 35, seaX(36) - 1, 37, path);
  board(100, 38, '「無皋村」\n東邊是海。渡口塌了，往東沒船。\n—— 無皋村');
  // 南門外：過青溪是義莊；再往南路封著
  for (const [x, y] of [[46, 68], [55, 68], [46, 75], [55, 75], [58, 72]]) put(x, y, O.ZD_CLOTH);
  for (const [x, y] of [[48, 70], [48, 72], [53, 70], [53, 72]]) put(x, y, O.ZX_COFFIN); put(48, 73, O.BED); put(52, 71, O.CANDLE);
  for (const [x, y] of [[42, 70], [42, 72], [44, 71], [42, 74], [44, 73]]) put(x, y, O.GWOOD);
  wide(56, 77, O.ZD_BLOCK); board(59, 76, '「往南」\n路還沒修通。\n—— 青龍軍'); board(59, 67, '「鎮東義莊」\n無主的人，在這裡等家人來認。');
  // 青溪：矮石板橋兩座（往軨軨、蜚那頭），岸邊蘆葦；水匪的破船
  bridge(22, 55, 23, 70, G.ZD_LOWBR); bridge(92, 55, 93, 70, G.ZD_LOWBR); bridge(88, 44, 89, 45, G.ZD_ARCH);
  rect(22, 61, 23, 61, path); rect(22, 67, 23, 67, path); rect(92, 61, 93, 61, path); rect(92, 67, 93, 67, path);
  wide(79, 67, O.ZD_BOAT);
  // 植被：圖邊一圈林子；北坡茶林、竹木；城、路、村、屯田周圍空著
  const busy = (x, y) => (x >= 32 && x <= 82 && y >= 10 && y <= 58) || (x >= 0 && x <= 34 && y >= 30 && y <= 61) || (x >= 83 && x <= 104 && y >= 24 && y <= 44) || (x >= 40 && x <= 62 && y >= 66 && y <= 79);
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const k = K(x, y), g = GR[k], r = h2(x, y, 3943); if (OB[k] || ROAD[k] || ZN[k] >= 0) continue;
    if (g !== G.GRASS && g !== G.DGRASS && g !== G.ZD_DEAD) continue;
    if (x < 1 || y < 1 || y > MH - 2) { if (!(Math.abs(y - 36) <= 1 && x < 2)) put(x, y, r < .5 ? O.TREE : r < .8 ? O.PINE : O.ROCK); continue; }
    if (busy(x, y) || DIRS.some(([dx, dy]) => inb(x + dx, y + dy) && ROAD[K(x + dx, y + dy)])) continue;
    if (g === G.ZD_DEAD) { if (r < .04) put(x, y, O.ROCK); continue; }
    const near = DIRS.some(([dx, dy]) => inb(x + dx, y + dy) && GR[K(x + dx, y + dy)] === G.WATER);
    if (near) { if (r < .05) put(x, y, O.ZD_WILLOW, (r * 100 | 0) % 2); continue; }
    if (y < 30) { if (r < .14) put(x, y, O.TREE); else if (r < .2) put(x, y, O.PINE); else if (r < .22) put(x, y, O.ROCK); else if (r < .25) put(x, y, O.BUSH); continue; }
    if (r < .05) put(x, y, O.TREE); else if (r < .07) put(x, y, O.BUSH); else if (r < .085) put(x, y, O.FLOWER); else if (r < .095) put(x, y, O.ROCK);
  }
  // 窩、獸跡、人站的格子清空
  const natural = (o) => [O.TREE, O.PINE, O.BUSH, O.ROCK, O.FLOWER, O.ZD_WILLOW].includes(o);
  for (const l of ZD_LAIRS) { rect(l.x - 2, l.y - 2, l.x + 2, l.y + 2, (x, y) => { if (natural(OB[K(x, y)])) OB[K(x, y)] = 0; }); if (l.tr) put(l.tr[0], l.tr[1], O.TRACK); }
  for (const d of ZD_NPCS) for (const q of [d.pos, d.bed].concat(d.sched.map(s => [s[1], s[2]]))) if (q) rect(q[0] - 1, q[1] - 1, q[0] + 1, q[1] + 1, (x, y) => { if (natural(OB[K(x, y)])) OB[K(x, y)] = 0; });
  exitPlace('zhendong');
  { const tmp = []; for (let k = 0; k < MW * MH; k++) if (!ROAD[k] && (GR[k] === G.ZD_PADDY || GR[k] === G.ZD_YARD || GR[k] === G.ZD_FLOOR)) { ROAD[k] = 1; tmp.push(k); }   // 水田、營院、屋裡不擺採集點
    placeNodes(ZD_ENTRY); for (const k of tmp) ROAD[k] = 0; }
  ZD_FL = -1; zdSync(1);
  LIGHTS.length = 0;
  for (let k = 0; k < MW * MH; k++) { const o = OB[k]; if (o && ODEF[o].l) LIGHTS.push({ x: k % MW, y: (k / MW) | 0, r: ODEF[o].l, o }); }
}
function zdSync(force) {
  if (!S || (!force && CUR_MAP !== 'zhendong')) return;
  zdFarmSync(); zdFloodSync(force);
}
function zhendongTick() {
  if (!S.shops.zd_jun) for (const id of ZD_SHOPS) { S.shops[id] = SHOPS[id].stock.map(([i, n]) => ({ id: i, n })); shopCash(id); }
  zdS(); zdFloodSync();
  const h = hour(), m = S.t % 60;
  if ((h === 5 || h === 18) && m < 2 && !P._away && mdist(P, { x: 76, y: 22 }) <= 30) log('青龍營的鐘響了，一下一下，傳得很遠。', 'sys');
}
{ const MS0 = mapStepped; mapStepped = function () { const r = MS0(); if (zdHere() && !S.over && !P._away) zdEscStep(); return r; }; }

/* ---------- 畫面特效：雨天水渠的漣漪、石板的反光；護送時神像在兵的背上 ---------- */
function zdFx(now, x0, y0, x1, y1, na, post) {
  const at = (tx, ty) => [tx * 16 - camx, ty * 16 - camy];
  if (!post) {
    if (zdRain()) {
      for (let ty = Math.max(0, y0); ty <= Math.min(MH - 1, y1); ty++) for (let tx = Math.max(0, x0); tx <= Math.min(MW - 1, x1); tx++) {
        const g = GR[K(tx, ty)], [sx, sy] = at(tx, ty);
        if (g === G.WATER || OB[K(tx, ty)] === O.ZD_FLOOD) { for (let i = 0; i < 2; i++) { const t = ((now / 900) + h2(tx, ty, 3950 + i)) % 1, rx = sx + 3 + (h2(tx, ty, 3952 + i) * 10 | 0), ry = sy + 3 + (h2(tx, ty, 3954 + i) * 10 | 0), rr = 1 + t * 4;
          vg.strokeStyle = `rgba(220,236,240,${(.55 * (1 - t)).toFixed(2)})`; vg.beginPath(); vg.ellipse(rx, ry, rr, rr * .5, 0, 0, 7); vg.stroke(); } }
        else if (g === G.ZD_SLAB || g === G.ZD_ARCH) { if (h2(tx, ty, 3956) < .5) { const a = .12 + .08 * Math.sin(now / 700 + tx); R(vg, `rgba(200,224,230,${a.toFixed(2)})`, sx + 2 + (h2(tx, ty, 3957) * 8 | 0), sy + 4, 5, 1); R(vg, `rgba(200,224,230,${(a * .7).toFixed(2)})`, sx + 4, sy + 10, 7, 1); } }
      }
    }
    return;
  }
  // 護送：神像綁在兵的背上
  const q = S.zd && S.zd.q2, b = q && q.st === 'on' && zdBearer();
  if (b && b.x >= x0 - 1 && b.x <= x1 + 1 && b.y >= y0 - 1 && b.y <= y1 + 1) {
    const [ax, ay] = rpos(b, now), sx = Math.round(ax * 16 - camx), sy = Math.round(ay * 16 - camy);
    R(vg, OUT, sx + 4, sy - 12, 8, 11); R(vg, '#8a6a3a', sx + 5, sy - 11, 6, 9); R(vg, '#d8b040', sx + 6, sy - 10, 4, 3); R(vg, '#5ab88a', sx + 6, sy - 6, 4, 4); R(vg, '#1a1a1a', sx + 7, sy - 9, 1, 1); R(vg, '#1a1a1a', sx + 8, sy - 9, 1, 1);
  }
}

/* ---------- 圖 ---------- */
const ZD_EXITS = [{ to: 'fusang', x: 0, y: 36, hours: ZD.hours }];
MAPS.zhendong = {
  out: 1, name: '鎮東城', region: 'dongshan', wx: 'zhendong', entry: ZD_ENTRY,
  desc: `扶桑坡往東，山路下到一片水田，約 ${ZD.hours} 個時辰到鎮東城，青龍軍的治所。城牆上刻滿了字，城裡城外都是水，雨下得多。帶夠乾糧。`,
  dawn: '青龍營的晨鐘響了。屯田的兵捲起褲腳下田，巡街的兵收了燈籠。',
  areas: ZD_AREAS, lairs: ZD_LAIRS, layout: ZD_LAYOUT, exits: ZD_EXITS,
  marks: [['青龍營', 71, 13], ['經閣', 43, 13], ['無皋村', 93, 23], ['鎮東義莊', 51, 66], ['屯田', 17, 46], ['東山驛', 6, 30]],
  spec: ['zd_lin', 'zd_tuo', 'zd_suoyi', 'zd_cha', 'zd_xiang', 'zd_mi', 'zd_ci'],
  town: { id: 'zhendong', name: '鎮東城', rect: ZD_RECT, gates: ZD_GATES, jail: { pos: ZD_JAIL, b: 'zd_jail', evid: ZD_EVID }, inn: ZD_INN, label: [57, 30], where: zdWhere },
  ground: zdGround, fx: zdFx, tick: zhendongTick, build: buildZhendong,
  init() {
    for (const k in CONT_INIT) { const c = CONT_INIT[k]; S.cont[k] = { items: c.items.map(([id, n]) => ({ id, n: Array.isArray(n) ? ri(n[0], n[1]) : n })), lock: c.lock, lock0: c.lock, z: c.z, free: c.free || 0, holy: c.holy || 0, evid: c.evid || 0 }; }
    zdS(); for (const d of ZD_NPCS) { const e = mkNpc(d); S.ents.push(e); refreshBag(e); }
    zhendongTick(); zdSync(); beastInit();
  }
};
TW_NAME.zhendong = '鎮東城';
{ const tw0 = twS; twS = function () {
  const W = tw0();
  if (!W.zhendong) { W.zhendong = { P: 55, O: 80, T: 400, Gnom: 3, Geff: 3, F: 0, debt: 0, rescueCd: 0, taxCut: 0, news: [], lv: '' }; W.zhendong.lv = twLv(W.zhendong); }
  return W;
}; }
{ const bm0 = bigMapURL; bigMapURL = function () {
  const hid = ZD_BLD.filter(b => b.house), n0 = hid.map(b => b.n);
  if (mapId() === 'zhendong') hid.forEach(b => { b.n = ''; });
  try { return bm0(); } finally { hid.forEach((b, i) => { b.n = n0[i]; }); }
}; }

/* ---------- 青龍軍的聲望卡（fac_more.js） ---------- */
facOpen('qinglong', { name: '青龍軍', col: '#5f9a7a', emblem: [ZD_EMB, ZD_EMB_PAL],
  perks: [[ZD.need.tuo, 'zd_tuo', '經閣內室', '進經閣內室抄書（一天一回，有錢拿）；買經文拓本。'],
    [ZD.need.jia, 'zd_jia', '青龍鱗甲', '青龍軍需處肯賣青龍鱗甲、鱗甲片。'],
    [ZD.need.esc, 'ui_quest', '護送神像', '護廟都尉派你護一尊神像出西門，送到東山驛茶棚。'],
    [ZD.need.skill, 'sk_hold', '將軍傳技', '葉蒼梧教〈穩紮〉：守一手，之後三息出手必中、傷害 ×1.2。']],
  how: [['zd_tuo', '考校過關 +5'], ['zd_mi', '屯田幫工 +2'], ['zd_tuo', '抄書 +1'], ['ui_quest', '護送神像 +4'], ['ui_rep', '幫萬神教、破曉 +一半']] });

/* ---------- 扶桑坡：挪開拒馬，往東的路（包一層，不改 map_fusang.js） ---------- */
MAPS.fusang.exits.push({ to: 'zhendong', x: MW - 1, y: 42, hours: ZD.hours });
for (const m of MAPS.fusang.marks) if (m[0] === '往鎮東城') m[1] = 104;
DEF.fsg_qing.lines = [`往鎮東城的路開了。東去約 ${ZD.hours} 個時辰，帶夠乾糧。`, '進了城先讀牆上的字。將軍說，讀過的人，心比較定。', '萬神堂的人好，軍裡的糧也是他們募的。'];
Object.assign(ODEF[O.FSG_BARRIER], { use() { UI.info('拒馬', '青龍軍的拒馬挪到了路邊。木牌：「往鎮東城，放行。—— 青龍軍」'); }, hint() { return fsgHint('看', '挪開了'); } });
{ const B0 = MAPS.fusang.build; MAPS.fusang.build = function () {
  const r = B0.apply(this, arguments);
  for (const y of [42, 43]) { const k = K(MW - 1, y), k2 = K(MW - 3, y); if (OB[k2] === O.FSG_BARRIER) OB[k2] = 0; if (OB[k] === O.FSG_BARRIER) OB[k] = 0; ROAD[k] = 1; }
  for (const [x, y] of [[109, 42], [109, 43]]) if (OB[K(x, y)] === O.FSG_BARRIER) OB[K(x, y)] = 0;
  for (const [x, y] of [[109, 40], [109, 45]]) if (!OB[K(x, y)]) OB[K(x, y)] = O.FSG_BARRIER;   // 拒馬挪到路邊
  SIGNS[K(106, 41)] = `「往鎮東城」\n路開了。往東約 ${ZD.hours} 個時辰到鎮東城（青龍軍治所），帶夠乾糧。\n—— 青龍軍`;
  exitPlace('fusang');
  return r;
}; }
{ const B0 = MAPS.miaoqun.build; MAPS.miaoqun.build = function () { const r = B0.apply(this, arguments); const k = K(105, 38); if (SIGNS[k]) SIGNS[k] = SIGNS[k].replace('再過去才是鎮東城，那一段還沒開。', `再過去是鎮東城，從扶桑坡往東約 ${ZD.hours} 個時辰。`); return r; }; }

/* ---------- 說明頁 ---------- */
HELP_CAT['鎮東城'] = 4; HELP_LEAD['鎮東城'] = '東山的青龍軍城：扶桑坡往東六個時辰。城牆刻滿經文，讀過的考校才過得了；雨多，矮橋會淹。';
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0();
  for (const pg of p) if (pg && pg[0] === '東山・扶桑坡' && typeof pg[1] === 'string') pg[1] = pg[1].replace('再往東是鎮東城，青龍軍的拒馬還不放行', `再往東約 ${ZD.hours} 個時辰是鎮東城`);
  p.push(['鎮東城', kv([
    ['怎麼去', `扶桑坡東緣（拒馬挪開了）往東，約 ${ZD.hours} 個時辰`],
    ['經文牆', `城牆外、青龍營長廊下的碑，一塊一段：天裂、十二神、四象、十日、裂口……共 ${ZD_TEXT.length} 段。經閣前堂的書架是東山經與各山志`],
    ['考校', `找經閣老典籍：從牆上與書裡出題，抽 ${ZD.exam.n} 題三選一，答對 ${ZD.exam.pass} 題過關（青龍軍聲望 +${ZD.exam.rep}、${ZD.exam.pay} 兩）。一天考一回。過了到將軍府找葉蒼梧投軍，領營牌進青龍營`],
    ['經閣', `查書 ${ZD.look} 兩：查異獸的弱處（之後打牠傷害 +${Math.round((ZD.know - 1) * 100)}%）或地方的來歷。聲望 ${ZD.need.tuo} 進內室抄書（一天一回，${ZD.copy.pay} 兩、聲望 +${ZD.copy.rep}），買經文拓本`],
    ['雨', '東山雨多，春末到夏天是梅雨。下雨天水渠漲、矮石板橋淹了，過渠要繞石拱橋。軍需處的蓑衣斗笠：雨天不淋出風寒、雨不添寒意'],
    ['差事', `屯田幫工（屯田校尉：拔五叢稗草，${ZD.farm.pay} 兩、稻米、聲望 +${ZD.farm.rep}）；護送神像（聲望 ${ZD.need.esc}，護廟都尉：抬神像的兵跟著你出西門到東山驛茶棚，路上拜裂教徒來搶）；除水匪（破曉什長）；神龕捐米（萬神教）`],
    ['青龍軍', `考校＋投軍：營牌；${ZD.need.tuo}：經閣內室、拓本；${ZD.need.jia}：青龍鱗甲；${ZD.need.esc}：護送；${ZD.need.skill}：將軍教〈穩紮〉。幫萬神教、破曉，青龍軍也記一半；投軍白虎軍不高興；護送打了拜裂教，拜裂教記仇。十二祀社嫌青龍軍不讓隨意開廟門`],
    ['敵人', '峳峳（北坡茶林，跑得快）、軨軨（青溪南岸，雨天兩頭）、蜚（東南枯草坡，只有一頭，很強，會吐病氣）、水匪（南岸東段）、偷糧賊（夜裡屯田）'],
    ['特產', '青龍鱗甲片、經文拓本、蓑衣斗笠、東山雲霧茶、祭香、鎮東稻米、青瓷碗']])]);
  return p;
}; }
