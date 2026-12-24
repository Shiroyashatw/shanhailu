'use strict';
/* V2-SD 北山・鎮北城：單狐東邊雪道走六個時辰（包一層單狐的生成，鋪出往東的路）。玄武軍的治所，一座照規矩過日子的軍城。
 * 北緣接著單狐那道冰牆：冰牆中關（關門不開；兩道階梯上牆頭木棧，弩台、瞭望口），牆下是中關前場；兩側烽燧線（西烽燧、東烽燧）；
 * 中間方方正正的鎮北城：黑石城牆四座門、門樓、正中鼓樓。西北角內城（將軍府、兵舍、校場，要腰牌）；配給所、軍法處、澡堂、甲坊、客店、天星分號、民居、破曉分營；
 * 城外東邊義莊；西口雪道一路小烽燧接回單狐；南邊是牆根的雪原（冰窟窿、野獸、夜裡出來的東西）；東邊往寒淵的路封著。
 * 招牌玩法「規矩與烽火」：
 *   宵禁：21:00 擂鼓關城門，05:00 開；宵禁時在街上被巡夜兵看見，沒有腰牌或客店的房，照律法盤查「犯夜」（law.js 的盤查）。城門關著有腰牌走側門。
 *   配給：有糧牌每天到配給所領一份平價軍糧；夜裡巷口的黑市販子賣軍需，貴，被兵看見照「私買軍需」辦，玄武聲望 −3。
 *   守烽燧：找牆頭校尉接夜班，21:00 起在烽燧上看三次動靜（迷路的人、狼群、翻牆的影子、鹿、風雪），點 0／1／2／3 把火；
 *     報對了城裡出兵（看得到），報錯、漏報掉聲望；天亮找校尉領餉。
 *   澡堂：泡半個時辰，寒意清光、疲累 −30。
 * 差事：守烽燧、押糧車（西口雪道把陷住的糧車拉回配給所，路上逃兵劫車）、查偷糧（軍法官；三條線索，指認書吏、挑夫或黑市販子）、牆頭夜巡（聲望 30＋上牆令；三個瞭望口，回報要實在；冰部的探子報不報）。
 * 玄武軍聲望：10 入籍（糧牌、腰牌：進內城、宵禁不攔）；20 軍需處賣牆弩、牆弩矢、烽火藥；30 上牆令、將軍教〈龜蛇勢〉。
 * 存檔 S.zb = { mem 入籍, ration 領過配給的日, cf 被宵禁攔過的夜, drum 擂過鼓的夜, q1 守烽燧, q2 押糧, q3 查偷糧, q4 夜巡, q5 破曉的託付 }。
 * 測試鉤：window.ZB_FORCE = { ev: [動靜…], amb: 0／1 押糧遇劫, look: [三個瞭望口的影子數], bbAt: 冰部探子在哪個瞭望口（−1 沒有） }。 */
const ZB = { cold: 5, coldIn: 2, hours: 6, brazier: -10, bath: { mins: 30, fee: 4, fat: 30 }, wind: 3, ration: { fee: 2 }, nightW: 3, blackW: 4,
  shut: [21, 5], watchAt: [30, 150, 270], miss: 90, pay: 6, payOk: 3, cart: { pay: 10, rep: 3 }, thief: { pay: 12, rep: 4 }, patrol: { pay: 10, rep: 3 } };
const ZB_ENTRY = [2, 35];
const ZB_RECT = [30, 12, 82, 58];
// 第 38 批 8E：城牆往西推出去的一坊（宅地，home_beishan.js 的大宅）：外框含兩層城牆，東邊貼著原本的西牆（那一段拆掉）。鎮的範圍＝rect 加上 ext
const ZB_EXT = [[13, 38, 31, 58]];
function zbS() { if (!S.zb) S.zb = {}; return Object.assign(S.zb, Object.assign({ mem: 0, ration: -1, cf: -1, drum: -1, q1: null, q2: null, q3: null, q4: null, q5: null }, S.zb)); }
const zbHere = () => S && mapId() === 'zhenbei' && CUR_MAP === 'zhenbei';
const zbF = (k) => (window.ZB_FORCE || {})[k];
const zbNight = () => Math.floor((S.t - ZB.shut[1] * 60) / 1440);   // 哪一夜（05:00 換日）
const zbCurfew = (t) => SHL_TIME.inHours([ZB.shut[0] * 60, ZB.shut[1] * 60], t === undefined ? S.t : t);
const zbPass = () => countItem('zb_yaopai') > 0 || P.room > S.t;

/* ---------- 物品 ---------- */
const ZB_ITEMS = {
  zb_coat: { n: '玄武軍衣', t: 'armor', v: 30, w: 4, slot: 'chest', armor: 4, ac: 'light', warm: 3, desc: '兩層厚氈夾一層羊毛，黑布面，領口縫著龜蛇。玄武軍冬衣。禦寒 3。' },
  zb_nu: { n: '牆弩', t: 'weapon', v: 60, w: 4, slot: 'main', dmg: [8, 13], wtype: 'gong', two: 1, desc: '牆頭守兵用的腳踏弩，比獵弓沉，射得遠也穿得透。配牆弩矢，每支多三成傷害。' },
  zb_bolt: { n: '牆弩矢', t: 'material', v: 2, w: 0, desc: '鐵頭的短矢。拿弓弩射出去時自動用上一支，傷害多三成。' },
  zb_yao: { n: '烽火藥', t: 'material', v: 12, w: 1, verb: '點燃', desc: '硫磺、狼糞、松脂拌的藥，點著了冒一股黑煙、一聲爆響。身邊六格內的野獸會逃開。' },
  zb_yan: { n: '黑石硯', t: 'valuable', v: 24, w: 1, gift: 8, desc: '冰牆底下的黑石磨的硯台，涼、沉，呵一口氣就出墨。往南越遠越值錢。' },
  zb_li: { n: '凍梨', t: 'food', v: 2, w: 0, sat: 10, desc: '凍得發黑的梨，泡在冷水裡化開，咬一口全是冰碴子和甜水。' },
  zb_zhuan: { n: '軍糧磚', t: 'food', v: 3, w: 1, sat: 30, desc: '炒麵、油、鹽壓成的磚，硬得要掰。兵出牆一天就靠一塊。' },
  zb_jiu: { n: '鎮北燒刀子', t: 'food', v: 5, w: 1, sat: 2, cold: -20, desc: '鎮北城燒的烈酒，喝下去像吞了一把火。寒意 −20，3 小時內禦寒 +2。' },
  zb_pai: { n: '糧牌', t: 'quest', v: 0, w: 0, desc: '一塊烙著龜蛇的木牌。帶著它，每天能到配給所領一份平價軍糧。' },
  zb_yaopai: { n: '腰牌', t: 'quest', v: 0, w: 0, desc: '玄武軍的銅腰牌。進內城、宵禁時在街上走、城門關了走側門，都憑它。' },
  zb_ling: { n: '上牆令', t: 'quest', v: 0, w: 0, desc: '將軍府發的令牌，一面黑漆一面紅字。憑它上冰牆中關的牆頭。' },
  zb_tiao: { n: '住店憑條', t: 'quest', v: 0, w: 0, desc: '鎮北客店的木條，寫著房號和日子。宵禁時巡夜兵問起，拿它說是回客店的。' }
};
for (const id in ZB_ITEMS) {
  const I = ZB_ITEMS[id]; ITEMS[id] = Object.assign({ ic: id }, I);
  SHL_DATA.ITEMS[id] = { name: I.n, g: I.n[0], wt: I.w, type: 'mat', desc: I.desc };
  if (I.slot === 'chest') Object.defineProperty(SHL_DATA.BASES, id, { value: { name: I.n, slot: I.slot, g: I.n[0], ic: id, ac: I.ac, wt: I.w, armor: I.armor, warm: I.warm, val: I.v, plain: true, noLoot: true }, enumerable: false, writable: true, configurable: true });
}
Object.defineProperty(SHL_DATA.BASES, 'zb_nu', { value: { name: '牆弩', slot: 'main', g: '弩', ic: 'zb_nu', wtype: 'gong', wt: 4, dmg: [8, 13], val: 60, twoHanded: true, desc: ZB_ITEMS.zb_nu.desc, noLoot: true }, enumerable: false, writable: true, configurable: true });
// 燒刀子：跟單狐的燒酒一樣，三個時辰禦寒 +2（map_danhu.js 的 P.dhJiu）；烽火藥：點了嚇走身邊的野獸
{ const ui0 = useItem; useItem = function (idx) {
  const it = P.inv[idx];
  if (it && it.id === 'zb_jiu') P.dhJiu = S.t + 180;
  if (it && it.id === 'zb_yao') return zbYao(idx);
  return ui0(idx);
}; }
function zbYao(idx) {
  removeItem(idx, 1); let n = 0;
  for (const e of S.ents) if (e.k === 'mon' && !e.dead && mdist(e, P) <= 6 && (FOE[e.mon].beast || e.mon === 'zb_shadow')) { e.zbScare = S.t + 60; e.aw = 0; e.ret = 1; e._path = null; n++; UI.emote(e, '!'); }
  UI.float(P.x, P.y, '砰！', '#f2b04a'); edgeFlash('rgba(240,160,60,.5)');
  log(n ? `你點著烽火藥，一聲爆響、一股黑煙，${n} 頭東西掉頭就跑。` : '你點著烽火藥，一聲爆響，黑煙往天上竄。四下沒有東西。', n ? 'good' : 'sys');
  endTurn(); UI.refresh();
}
{ const mt0 = monTurn; monTurn = function (e) { if (e.zbScare > S.t) { e.aw = 0; e.ret = 1; } return mt0(e); }; }
// 牆弩矢：拿弓弩射出時用上一支，傷害 ×1.3
let ZB_BOLT = 0;
{ const PS0 = playerShoot; playerShoot = function (e) { if (countItem('zb_bolt')) { takeItems('zb_bolt', 1); ZB_BOLT = 1; } try { return PS0(e); } finally { ZB_BOLT = 0; } }; }
{ const H0 = hitOn; hitOn = function (e, o) { if (ZB_BOLT) { ZB_BOLT = 0; o = Object.assign({}, o, { mult: ((o && o.mult) || 1) * 1.3 }); } return H0(e, o); }; }

/* ---------- 敵人 ---------- */
Object.assign(SHL_DATA.ENEMIES, {
  zb_yayu: { name: '窫窳', g: '窫', lv: 50, hp: 110, dmg: [10, 14], heavy: [24, 30], spd: 9, armor: 4, beast: true, rare: true, pat: ['atk', 'charge', 'atk', 'bleed', 'charge'], skin: [2, 3], meat: [2, 3] },
  zb_shanhui: { name: '山揮', g: '揮', lv: 28, hp: 34, dmg: [4, 7], spd: 15, armor: 1, beast: true, pat: ['spell', 'atk', 'spell', 'guard'], spell: { name: '擲石', dmg: [5, 8] }, verbs: { spell: '抓起石頭一扔' }, skin: [1, 1], meat: [0, 1] },
  zb_shadow: { name: '霧影', g: '影', lv: 40, hp: 48, dmg: [7, 10], spd: 11, armor: 0, rare: true, pat: ['atk', 'drain', 'atk', 'guard'] },
  zb_desert: { name: '逃兵', g: '逃', lv: 20, hp: 34, dmg: [5, 8], heavy: [12, 16], spd: 10, armor: 3, pat: ['atk', 'charge', 'guard', 'atk'], silver: [3, 9], drop: ['zb_zhuan', 0.5] }
});
Object.assign(THREAT, { zb_desert: ['糧車留下！', '別逼我……牆上那種日子我過不下去了。', '玄武的狗！'], zb_shanhui: ['嘻……嘻嘻嘻……', '（咯咯咯地笑）'], zb_yayu: ['哇——哇——（像嬰兒在哭）', '（嬰兒的哭聲越來越近）'] });
SHL_LORE.CODEX.c_zb_yayu = SHL_LORE.CODEX.c_zb_yayu || { cat: '異獸', title: '窫窳', text: '北山經：「少咸之山……有獸焉，其狀如牛，而赤身、人面、馬足，名曰窫窳，其音如嬰兒，是食人。」鎮北城的兵說，夜裡雪原上聽見嬰兒哭，別去找。' };
SHL_LORE.CODEX.c_zb_shanhui = SHL_LORE.CODEX.c_zb_shanhui || { cat: '異獸', title: '山揮', text: '北山經：「獄法之山……有獸焉，其狀如犬而人面，善投，見人則笑，其名山揮，其行如風，見則天下大風。」牠一笑，雪就颳起來了。' };
KILL_HOOKS.push((e) => {
  if (e.k !== 'mon') return;
  if (e.mon === 'zb_yayu') loreAdd('c_zb_yayu', '獵殺');
  if (e.mon === 'zb_shanhui') { loreAdd('c_zb_shanhui', '獵殺'); const q = S.zb && S.zb.q5; if (q && q.st === 'on') { q.n = (q.n || 0) + 1; if (q.n >= 1) log('打死了一隻山揮。回破曉分營跟什長說一聲。', 'sys'); } }
});

/* ---------- 地點、天候、窩、採集 ---------- */
const ZB_AREAS = [
  ['西烽燧', 15, 10, 5, 4, { nocamp: '烽燧上不許睡，守夜的兵會把你叫起來。' }],
  ['東烽燧', 97, 10, 5, 4, { nocamp: '烽燧上不許睡，守夜的兵會把你叫起來。' }],
  ['義莊', 91, 45, 6, 5, { nocamp: '義莊門口不是睡覺的地方。' }],
  ['冰牆中關', 56, 5, 26, 6, { nocamp: '牆頭的弩台看得見你，守兵會下來趕。' }],
  ['城中', 56, 35, 27, 24, { nocamp: '城裡不許露宿。去客店。' }],
  ['西口雪道', 14, 35, 16, 8],
  ['牆根雪原', 56, 68, 58, 14]
];
for (const a of ZB_AREAS) AREA_ID[a[0]] = 'zhenbei';
SHL_DATA.WILDS.zhenbei = { risk: '中', wood: '少', scene: '冰牆下一座黑石軍城，四面是雪原。', points: [{ id: 't1', kind: 'track', enemy: 'dh_wolf', max: 2, label: '狼跡' }],
  wxOverride: { from: ['clear', 'overcast'], to: 'snow', p: 0.55 } };
// 北山的天：雨落下來是雪；冬天的雪三成是大雪
{ const W0 = SHL_TIME.weatherHere; SHL_TIME.weatherHere = function (t, loc) {
  let w = W0(t, loc); if ((loc || (MAPS[mapId()] || {}).wx) !== 'zhenbei') return w;
  if (w === 'rain') w = 'snow'; else if (w === 'downpour') w = 'blizzard';
  if (w === 'snow' && SHL_TIME.seasonOf(t) === 3 && h2(SHL_TIME.wdayOf(t), 9, 3551) < 0.3) w = 'blizzard';
  return w;
}; }
const ZB_LAIRS = [
  { x: 98, y: 70, m: 'zb_yayu', max: 1, label: '蹄印', rad: 5, tr: [96, 68] },
  { x: 104, y: 52, m: 'zb_shanhui', max: 2, label: '怪笑聲', rad: 5, tr: [102, 51] },
  { x: 40, y: 8, m: 'zb_shadow', max: 1, label: '黑霜', rad: 4, night: 1 },
  { x: 14, y: 66, m: 'zb_desert', max: 2, label: '逃兵的火堆', rad: 4, tr: [16, 65] },
  { x: 26, y: 70, m: 'dh_wolf', max: 3, label: '狼跡', rad: 5, tr: [27, 68], night: 1 }
];
const ZB_LAYOUT = { 西烽燧: [], 東烽燧: [], 義莊: [], 冰牆中關: [[O.GN_DH_LIAN, 2]], 城中: [], 西口雪道: [], 牆根雪原: [[O.GN_DH_LIAN, 1]] };

/* ---------- 位置 ---------- */
const ZB_GATES = { n: [[55, 12], [56, 12], [57, 12]], s: [[55, 58], [56, 58], [57, 58]], w: [[30, 34], [30, 35], [30, 36]], e: [[82, 34], [82, 35], [82, 36]] };
const ZB_GSIDE = { n: [[0, -1], [0, 2]], s: [[0, 1], [0, -2]], w: [[-1, 0], [2, 0]], e: [[1, 0], [-2, 0]] };   // 門外、門內各一格（相對門扇）
const ZB_INNER = [[41, 30], [42, 30]];   // 內城門
const ZB_STAIRS = [[44, 3], [44, 4], [68, 3], [68, 4]];
const ZB_LOOKS = [[40, 0], [56, 0], [72, 0]];
const ZB_POTS = { w: [15, 9], e: [97, 9] };
const ZB_SIGNALS = [[5, 32], [12, 32], [19, 32], [26, 32]];
const ZB_CART_AT = [5, 38], ZB_RATION = [64, 21];
const ZB_CLUES = [[70, 18, 0], [50, 49, 1], [44, 51, 2]];
const ZB_JAIL = [74, 15], ZB_EVID = K(78, 18);
const ZB_INN = { pos: [36, 42], bed: [35, 41] };
const zbWhere = (x, y) => (x >= 32 && x <= 50 && y >= 14 && y <= 29 ? '內城' : x >= 52 && x <= 60 && y >= 31 && y <= 39 ? '鼓樓前' : x >= 55 && x <= 57 ? '南北大街' : y >= 34 && y <= 36 ? '東西大街' : x > 57 && y < 34 ? '東北坊' : x > 57 ? '東南坊' : y > 36 ? '西南坊' : '');
// 屋子（BLD 收所有圖的，帶 map）：黑石牆、方磚地
const ZB_BLD = [
  { id: 'zb_b_fu', n: '將軍府', x: 33, y: 14, w: 14, h: 8, doors: [[39, 21, { night: 2 }]], wins: [[35, 21], [43, 21]] },
  { id: 'zb_b_bar', n: '玄武營兵舍', x: 33, y: 23, w: 10, h: 6, doors: [[37, 28, {}]], wins: [[40, 28]] },
  { id: 'zb_b_ration', n: '配給所', x: 60, y: 14, w: 10, h: 7, doors: [[64, 20, { night: 2 }]], wins: [[62, 20], [67, 20]] },
  { id: 'zb_jail', n: '軍法處', x: 72, y: 14, w: 8, h: 9, doors: [[75, 22, { night: 2 }], [75, 17, { always: 3, inner: 1 }]], wins: [[77, 14]] },
  { id: 'zb_b_bath', n: '澡堂', x: 60, y: 23, w: 10, h: 7, doors: [[64, 29, { night: 2 }]], wins: [[61, 23], [68, 23]] },
  { id: 'zb_b_smith', n: '鐵匠與甲坊', x: 72, y: 24, w: 9, h: 6, doors: [[76, 29, { night: 2 }]], wins: [[73, 29]] },
  { id: 'zb_b_inn', n: '鎮北客店', x: 33, y: 40, w: 12, h: 8, doors: [[38, 47, {}], [36, 44, { always: 2, room: 'r1', inner: 1 }]], wins: [[41, 47]], iw: [[34, 44, 43, 44]] },
  { id: 'zb_b_star', n: '天星商號鎮北分號', x: 46, y: 40, w: 6, h: 7, doors: [[48, 40, { night: 2 }]], wins: [[50, 40]] },
  { id: 'zb_b_h1', n: '民居', x: 33, y: 50, w: 6, h: 5, doors: [[35, 50, { night: 1 }]], wins: [[37, 50]], house: 1 },
  { id: 'zb_b_h2', n: '民居', x: 41, y: 50, w: 6, h: 5, doors: [[43, 50, { night: 1 }]], wins: [[45, 50]], house: 1 },
  { id: 'zb_b_h3', n: '民居', x: 60, y: 41, w: 6, h: 5, doors: [[62, 41, { night: 1 }]], wins: [[64, 41]], house: 1 },
  { id: 'zb_b_h4', n: '民居', x: 68, y: 41, w: 6, h: 5, doors: [[70, 41, { night: 1 }]], wins: [[72, 41]], house: 1 },
  { id: 'zb_b_dawn', n: '破曉分營', x: 74, y: 51, w: 7, h: 6, doors: [[77, 51, {}]], wins: [[79, 51]] },
  { id: 'zb_b_yi', n: '停靈屋', x: 88, y: 42, w: 8, h: 7, doors: [[91, 42, {}]], wins: [] }
];
for (const b of ZB_BLD) { Object.assign(b, { map: 'zhenbei', wall: O.WALL_S, floor: G.ZB_FLOOR }); BIDX[b.id] = BLD.length; BLD.push(b); }

/* ---------- 人 ---------- */
// 黑甲黑氈的兵、灰藍棉布的百姓；凍得臉紅（blush）
const ZB_LOOK = {
  xw: (o) => Object.assign({ head: 'helmet', hair: '#1e1e22', skin: 1, body: 'armor', cloth: '#1e1e26', pants: '#1a1a20', blush: 1 }, o),
  felt: (o) => Object.assign({ head: 'furcap', hat: '#2a2a30', hair: '#1e1e22', skin: 2, body: 'furcoat', cloth: '#26262e', trim: '#4a4a52', pants: '#1e1e24', blush: 1 }, o),
  folk: (o) => Object.assign({ hair: '#2a2622', skin: 1, body: 'tunic', cloth: '#5a6a7a', pants: '#3a4450', blush: 1 }, o)
};
const ZB_NPCS = (function () {
  const nm = NPC_GEN.nameOf, L = ZB_LOOK;
  const p = (id, role, job, sex, temper, o) => Object.assign({ id, n: o.n || nm(id + '#zb', job, sex, job === 'kid'), role, job, temper, lvl: 5, per: 5, map: 'zhenbei', lookAsIs: 1 }, o);
  const sol = (id, role, temper, o) => p(id, role, 'soldier', 'm', temper, Object.assign({ guard: 1, brave: 1, lvl: 10 }, o));
  return [
    p('zb_general', '鎮北將軍', 'soldier', 'm', 'alert', { n: '冉玄策', brave: 1, lvl: 16, look: L.xw({ build: 'tall', hand: 'sword', beardStyle: 'full', hair: '#5a5a5e', scar: 1 }), pos: [39, 17], bed: [44, 15], sleep: [22, 5],
      sched: [[5, 56, 2, 2], [7, 39, 17, 1], [15, 47, 26, 2], [18, 39, 17, 1]],
      lines: ['活著的牆才是牆。牆上的人死光，冰再厚也沒用。', '玄武的規矩不是給你看的，是給你守的。', '牆今天叫了兩聲。西段。', '牆也會累。夜裡多派兩個人陪它。', '鄧邊嗓門大。牆根出事，他來得快。', '牆外的東西不等你準備好。', '奚懷正點火的手，比我穩。'], warm: ['上牆去看看。它認得你了。', '東段第四垛，冰裡有條縫。你記住。', '你守過的那一夜，我記在牆上。'] }),
    p('zb_captain', '牆頭校尉', 'soldier', 'm', 'frank', { n: '奚懷正', brave: 1, lvl: 12, look: L.xw({ build: 'stout', hand: 'flag', back: 'bow', beardStyle: 'stubble' }), pos: [56, 8], bed: [34, 26], sleep: [11, 17],
      sched: [[1, 56, 8, 2], [17, 56, 8, 2], [21, 56, 2, 2]],
      lines: ['一把火是警，兩把來敵，三把破牆。', '沒事不許點火。點錯一把，挨十棍。', '烽燧上的人眼睛要尖，嘴要實。', '我三十年沒睡過整夜。睡不著。', '牆頭的霧看久了，會看見不該有的東西。'], warm: ['我第一把火點在東烽燧。那年我十六。', '上來坐，火邊看雪，比睡覺好。'] }),
    p('zb_quarter', '軍需官', 'trader', 'm', 'stingy', { n: '朱行遠', shop: 'zb_jun', look: L.felt({ head: 'cap', build: 'stout', hand: 'abacus', beardStyle: 'goatee' }), pos: [62, 17], bed: [61, 15], sleep: [21, 5], sched: [[5, 62, 17, 1]],
      lines: ['軍衣、乾糧、柴，這裡發的都有數。', '軍糧磚四兩。不賒。賒了我睡不著。', '想入玄武的籍？先讓弟兄們認得你。', '糧車又陷在西口雪道上了。第三回。', '柴少了三捆。崔車馬說我記錯。我沒錯。', '一件軍衣三十兩，穿壞了心疼的是我。', '發出去一塊，就少一塊。你懂嗎？'], warm: ['多一塊糧磚，塞懷裡，別聲張。', '你穿的那件，我替你記成損耗了。', '崔書吏那人……帳是真記得好。'] }),
    p('zb_rationer', '配給所老兵', 'soldier', 'm', 'mild', { n: '閔疆', look: L.felt({ head: 'band', build: 'thin', hand: 'ladle', wrinkle: 1 }), pos: [66, 17], bed: [68, 15], sleep: [21, 5], sched: [[5, 66, 17, 1]],
      lines: ['有糧牌的，一天一份。沒有的，找軍需。', '我這條腿是在牆外凍掉的。現在發糧。', '一份一塊糧磚。多一塊，帳上就差一塊。', '排隊。別擠。擠了也是一塊。'], warm: ['你那份，給你挑塊沒碎的。', '腿？早不疼了。天冷才想起它。'] }),
    p('zb_clerk', '配給所書吏', 'trader', 'm', 'timid', { n: '崔車馬', look: L.folk({ head: 'futou', build: 'thin', hand: 'book', cloth: '#4a5a6a' }), pos: [68, 17], bed: [45, 53], sleep: [21, 6], sched: [[6, 68, 17, 1], [10, 63, 17, 1], [11, 68, 17, 1], [18, 43, 52, 1]],
      lines: ['帳、帳上記得清清楚楚，一粒不差。', '別、別擋著，我還有帳要對。', '柴帳差三捆。三捆，十二兩四錢。', '朱軍需說我錯了。我、我沒錯。', '今天發糧二百一十七份。昨天二百二十。', '筆凍住了，得哈氣。哈三口寫一個字。', '有人說我穿得暖。這襖是我娘縫的。'], warm: ['你、你幫我數數這一頁，我眼花了。', '帳平了那天，我睡了一整夜。', '朱行遠其實……發東西手很穩。'] }),
    p('zb_judge', '軍法官', 'soldier', 'm', 'alert', { n: '郎塞', brave: 1, lvl: 12, look: L.xw({ head: 'futou', hand: 'book', cloth: '#22222a' }), pos: [76, 20], bed: [73, 18], sleep: [22, 6], sched: [[6, 76, 20, 1]],
      lines: ['犯夜、偷糧、私買軍需，都歸我管。', '規矩寫在門口。看不懂，進來我念給你聽。', '一、問清楚。二、再問一遍。三、才判。', '人犯了錯，多半是因為冷，或餓。', '鄧邊那張嘴，我記了三次，一次沒罰。', '巷口的事，我知道。等他自己出錯。', '凍梨？……我不吃甜的。'], warm: ['凍梨。……是，我吃。別讓人知道。', '你守規矩，我就省事。坐吧。', '規矩是給冷天裡的人一條路走。'] }),
    p('zb_star', '天星分號掌櫃', 'trader', 'm', 'frank', { n: '杭季航', shop: 'zb_starshop', look: L.folk({ head: 'cap', hand: 'abacus', cloth: '#2f4a7a' }), pos: [48, 43], bed: [50, 45], sleep: [21, 6], sched: [[6, 48, 43, 1]],
      lines: ['天星的貨，山南山北一個價。', '黑石硯往南帶，越遠越值錢。', '凍梨兩兩，泡冷水化開了再吃。', '鎮北城的帳好收。玄武的人不賴帳。'], warm: ['山韭、寒莓，你採了拿來，我收。', '南邊捎來的茶，給你留了一包。'] }),
    p('zb_innkeep', '客店掌櫃', 'trader', 'm', 'mild', { n: '賴利涉', inn: 1, look: L.folk({ head: 'kerchief', hand: 'ladle', cloth: '#6a5a4a', beardStyle: 'stubble' }), pos: [35, 46], bed: [34, 45], sleep: [23, 5], sched: [[5, 35, 46, 1], [20, 63, 26, 1], [21, 35, 46, 1]],
      lines: ['住店有憑條，宵禁時巡夜兵不攔。', '屋裡火盆燒著，外頭再冷也凍不著。', '澡堂那水？溫的。我這炕，燙的。', '灶借你。寒莓粥我教，四兩。', '寒莓粥三兩一碗，軍糧磚煮的，頂飽。', '解老闆娘又說我炕不燙？她摸過嗎？', '兵下了牆，先來我這兒的，比去澡堂多。'], warm: ['靠窗那鋪最暖，給你留著。', '解通匯其實……水是真熱。別告訴她。', '今晚粥多熬了一碗，你的。'] }),
    p('zb_bathlady', '澡堂老闆娘', 'trader', 'f', 'frank', { n: '解通匯', look: L.folk({ head: 'bun', build: 'stout', cloth: '#7a5a5a', fem: 1 }), pos: [64, 27], bed: [68, 28], sleep: [22, 6], sched: [[6, 64, 27, 1]],
      lines: ['泡半個時辰，骨頭縫裡的寒氣都出來。', '牆上下來的兵，頭一件事就是來我這兒。', '賴利涉的炕？燙屁股不燙心。', '鍾青藤一天挑十八擔，少一擔水就涼。', '四兩一回。泡睡著了，我拿瓢潑醒你。', '男池女池，別走錯。走錯了我潑你。'], warm: ['水給你加一瓢熱的，別聲張。', '你肩膀那麼硬，扛過什麼？', '老賴那人……他的粥還行。'] }),
    p('zb_smith', '甲坊鐵匠', 'trader', 'm', 'quiet', { n: '繆貨通', shop: 'zb_armor', look: L.folk({ head: 'band', build: 'stout', hand: 'hammer', body: 'apron', cloth: '#3a3a40' }), pos: [75, 27], bed: [79, 26], sleep: [21, 5], sched: [[5, 75, 27, 1]],
      lines: ['黑甲一片一片打，冬天鐵脆，要慢。', '槍頭、盾，舊的拿來我收。', '鐵冷得黏手。打一片甲，要烤三回手。', '氈靴我也賣，單狐薛家縫的。'], warm: ['你那甲，扣子我替你換成銅的。', '冬天打的甲，比夏天的硬。'] }),
    p('zb_dawnsgt', '破曉分營什長', 'soldier', 'm', 'frank', { n: '鄧邊', brave: 1, lvl: 11, look: L.xw({ hand: 'spear', back: 'shield', cloth: '#6a4a2a', pants: '#3a2e24' }), pos: [77, 53], bed: [75, 55], sleep: [22, 5], sched: [[5, 77, 53, 1], [12, 75, 23, 1], [13, 77, 53, 1]],
      lines: ['玄武嫌我們不守規矩！牆根出事，誰先到？', '寫在紙上的規矩，比雪還厚！', '郎塞又記我一筆？記吧！記滿一本送他！', '破曉的人，天不亮就起，起來就跑！', '牆根那兩隻會笑的，學我哨兵的聲音！', '冉將軍話少，可他說的都算數！'], warm: ['你跟我們跑過一趟，就是自家人！', '郎塞那人……講理。我服。別傳。', '晚上來分營，有燉狼肉！'] }),
    p('zb_mortician', '義莊殮師', 'drifter', 'm', 'quiet', { n: '尤阿壽', look: L.folk({ head: 'hood', build: 'thin', hand: 'cane', cloth: '#4a4a4a', wrinkle: 1 }), pos: [91, 45], bed: [89, 43], sleep: [21, 5], sched: [[5, 91, 45, 1]],
      lines: ['凍死的、牆外抬回來的，都先放我這兒。', '土凍得挖不動，等開春再埋。', '左邊第三個，昨晚又跟我抱怨冷。', '躺著的人好相處，不吵，也不欠帳。', '有個身上帶單狐漁牌的，沒人來認。'], warm: ['你來看他們，他們知道。', '我給每個都起了名字。你要聽嗎？'] }),
    p('zb_black', '巷口的黑市販子', 'drifter', 'm', 'stingy', { n: '尹樹', shop: 'zb_blackshop', look: L.felt({ head: 'hood', back: 'bundle', cloth: '#2a2a2a' }), pos: [67, 47], bed: [72, 44], sleep: [3, 19], sched: [[0, 67, 47, 0]],
      lines: ['小聲點。軍糧、燒刀子、烽火藥……都有。', '價錢另說。看你……看你要多少。', '巡夜的兩個兩個走，看見燈籠就——散。', '軍法處那位，我知道他知道。', '凍梨我也有。給誰吃的……不問。', '糧磚九兩。外頭賣四兩？那你去外頭。'], warm: ['你嘛……算熟客。少一兩。', '有件事，你聽聽就好……', '別在白天找我。白天我不在。'] }),
    p('zb_porter', '挑夫', 'drifter', 'm', 'frank', { n: '譚粿仔', look: L.folk({ head: 'band', back: 'pole', cloth: '#5a5a62' }), pos: [58, 22], bed: [61, 44], sleep: [21, 5], sched: [[5, 58, 22, 2], [12, 53, 45, 2], [16, 58, 22, 2]],
      lines: ['糧車一到，我們就有活。一擔兩錢。', '配給所那個書吏，最近穿得挺暖和。', '黑市的貨誰扛的？反正不是我。', '鄧什長嗓門一響，整條街都醒了。'], warm: ['下回扛貨叫我，給你算半價。', '鍾大姐說的，不一定準，八成準。'] }),
    p('zb_water', '打水的婦人', 'herb', 'f', 'mild', { n: '鍾青藤', look: L.folk({ head: 'kerchief', hand: 'basket', cloth: '#6a7a8a', fem: 1 }), pos: [44, 68], bed: [69, 44], sleep: [20, 6], sched: [[6, 44, 68, 2], [10, 63, 31, 1], [12, 44, 68, 2], [16, 63, 31, 1], [18, 70, 43, 1]],
      lines: ['澡堂的水是我從冰窟窿一桶桶挑的。', '雪原上聽見小孩哭，千萬別過去。', '一天十八擔。解老闆娘說十七，她數錯了。', '書吏那件新襖子，針腳是城裡的。', '水桶裡什麼都聽得見。誰家吵、誰家斷炊。'], warm: ['我跟你說，你別跟別人說。', '前些天多挑的三擔熱水，我好像沒報。'] }),
    p('zb_kid', '兵家的孩子', 'kid', 'm', 'mild', { n: '小陌', look: { head: 'twin', hair: '#2a2420', skin: 1, body: 'kid', cloth: '#4a5a6a', kid: 1, blush: 1 }, pos: [53, 41], bed: [36, 53], sleep: [19, 7], lively: 1, sched: [[7, 53, 41, 3], [11, 47, 27, 2], [15, 53, 41, 3]],
      lines: ['我爹在牆上！他說牆外有會笑的狗。', '鼓一響就要回家，不然巡夜的會抓人。', '大閱那天我要騎在我爹脖子上看！', '凍梨要泡冷水，泡熱水會爛。我試過。'] }),
    // 兵：四座城門、內城門、兩座烽燧、兩對巡夜兵
    sol('zb_gn', '北門守兵', 'alert', { n: '穆克勤', look: L.xw({ hand: 'spear' }), pos: [54, 14], sched: [[0, 54, 14, 0]], lines: ['北門外是中關前場，牆頭校尉在那裡。', '條令第七：鼓響關門……還是第八？', '晨鼓開門，暮鼓關門。這條我背得出。'] }),
    sol('zb_gs', '南門守兵', 'quiet', { n: '潘征', look: L.xw({ hand: 'spear', build: 'thin' }), pos: [54, 56], sched: [[0, 54, 56, 0]], lines: ['雪原上夜裡有東西，天黑前回城。', '我家在南邊，那裡這時候有桃花。', '鼓響關門。關了我就想家。'] }),
    sol('zb_gw', '西門守兵', 'alert', { n: '尚守正', look: L.xw({ hand: 'spear', build: 'stout', beardStyle: 'full' }), pos: [33, 33], sched: [[0, 33, 33, 0]], lines: ['進城先看告示。玄武的城，照玄武的規矩。', '鼓響之後街上不許走人。腰牌、憑條除外。', '你靴子上的雪，在門外跺乾淨。'] }),
    sol('zb_ge', '東門守兵', 'quiet', { n: '羅儉', look: L.xw({ hand: 'spear', build: 'tall' }), pos: [79, 33], sched: [[0, 79, 33, 0]], lines: ['往東是寒淵，路封了。', '義莊在東門外，往北拐。'] }),
    sol('zb_gi', '內城門衛', 'alert', { n: '羅端', look: L.xw({ hand: 'saber', back: 'shield', build: 'tall' }), pos: [43, 31], sched: [[0, 43, 31, 0]], lines: ['內城，憑腰牌進。', '沒腰牌？去配給所找軍需官。', '（他猛一抬頭）我沒睡。我在聽。'] }),
    sol('zb_bw', '西烽燧兵', 'quiet', { n: '喬盔', look: L.felt({ hand: 'bow' }), pos: [16, 10], bed: [13, 11], sleep: [9, 15], sched: [[0, 16, 10, 1]], lines: ['天晴時站這兒，看得見單狐的煙。', '火藥、柴都在這兒，沒事別碰。', '單狐今天冒了九股煙。少一股，就有一家沒起火。'] }),
    sol('zb_be', '東烽燧兵', 'quiet', { n: '穆恪誠', look: L.felt({ hand: 'bow', build: 'stout' }), pos: [96, 10], bed: [99, 11], sleep: [9, 15], sched: [[0, 96, 10, 1]], lines: ['東邊過去就是寒淵，那邊的霧是黑的。', '霧裡有聲音。我沒聽見。我什麼都沒聽見。', '換班的時候，我背對著東邊走。'] }),
    sol('zb_p1', '巡夜兵', 'alert', { n: '荀秉正', zbPat: 1, lantern: 1, look: L.xw({ hand: 'lantern', back: 'spear' }), pos: [37, 26], bed: [34, 24], sleep: [7, 15],
      sched: [[15, 46, 25, 2], [21, 56, 38, 1], [22, 40, 48, 1], [23, 56, 52, 1], [0, 66, 47, 1], [1, 70, 37, 1], [2, 56, 22, 1], [3, 40, 35, 1], [4, 56, 38, 1]], lines: ['宵禁了，回家去。', '腰牌呢？', '這條街一百四十步。我走了一千遍。'] }),
    sol('zb_p2', '巡夜兵', 'alert', { n: '趙義', zbPat: 1, look: L.xw({ hand: 'saber', back: 'shield', build: 'thin' }), pos: [38, 26], bed: [36, 24], sleep: [7, 15],
      sched: [[15, 47, 26, 2], [21, 57, 38, 1], [22, 41, 48, 1], [23, 57, 52, 1], [0, 67, 48, 1], [1, 71, 37, 1], [2, 57, 22, 1], [3, 41, 35, 1], [4, 57, 38, 1]], lines: ['站住，哪裡去？', '犯夜要記上一筆的。', '筆凍住了……你先記住，回頭我再記。'] }),
    sol('zb_p3', '巡夜兵', 'alert', { n: '鄭正言', zbPat: 1, lantern: 1, look: L.xw({ hand: 'lantern', back: 'spear', build: 'stout' }), pos: [39, 26], bed: [38, 24], sleep: [7, 15],
      sched: [[15, 48, 27, 2], [21, 70, 32, 1], [22, 75, 48, 1], [23, 60, 48, 1], [0, 45, 36, 1], [1, 53, 47, 1], [2, 66, 22, 1], [3, 76, 36, 1], [4, 58, 31, 1]], lines: ['燈籠照得到的地方，都歸玄武管。', '回去睡吧。', '照不到的地方？……那歸牆管。'] }),
    sol('zb_p4', '巡夜兵', 'alert', { n: '韋規', zbPat: 1, look: L.xw({ hand: 'saber', back: 'shield' }), pos: [40, 26], bed: [40, 24], sleep: [7, 15],
      sched: [[15, 49, 26, 2], [21, 71, 32, 1], [22, 76, 48, 1], [23, 61, 48, 1], [0, 46, 37, 1], [1, 54, 47, 1], [2, 67, 22, 1], [3, 77, 37, 1], [4, 59, 31, 1]], lines: ['夜裡街上只有我們。', '沒事別出門。', '你身上有吃的味道。……沒事，走吧。'] })
  ];
})();
for (const d of ZB_NPCS) { DEF[d.id] = d; AFF_GIFT[d.id] = GIFT_JOB[d.job] || GIFT_JOB.drifter; }
// 地方色（look_who.js）：黑、深藍、灰藍
LW_REG.zhenbei = { c: ['#26262e', '#3a4a5a', '#5a6a7a', '#2e3a4a', '#4a5560'], p: ['#1e1e24', '#2e3440', '#3a4450'], y: ['#2a2a30', '#5a6a7a', '#e8eef2'], h: ['furcap', 'helmet'], b: ['furcoat'] };
{ const st0 = stepTo; stepTo = function (e, tx, ty, maxN) { return st0(e, tx, ty, maxN || (CUR_MAP === 'zhenbei' && e && e.k === 'npc' ? 12000 : undefined)); }; }

/* ---------- 店 ---------- */
Object.assign(SHOPS, {
  zb_jun: { n: '玄武軍需處', buys: ['beast'], stock: [['zb_coat', 2, 30], ['zb_zhuan', 6, 4], ['zb_nu', 1, 60], ['zb_bolt', 20, 2], ['zb_yao', 3, 12], ['wood', 10, 2], ['ration', 4, 4]] },
  zb_starshop: { n: '天星商號鎮北分號', buys: 'all', stock: [['zb_yan', 2, 24], ['zb_li', 8, 2], ['zb_jiu', 6, 5], ['bread', 6, 2], ['tinder', 4, 3], ['pot_hp', 3, 7], ['rod_bamboo', 1, 10]] },
  zb_armor: { n: '鐵匠與甲坊', buys: ['ore', 'eq'], stock: [['spear', 2, 40], ['buckler', 2, 18], ['helm', 1, 30], ['dh_boots', 2, 10]] },
  zb_blackshop: { n: '黑市', stock: [['zb_zhuan', 6, 9], ['zb_jiu', 4, 11], ['zb_yao', 2, 30], ['zb_bolt', 10, 6]] }
});
const ZB_SHOPS = ['zb_jun', 'zb_starshop', 'zb_armor', 'zb_blackshop'];
for (const id of ZB_SHOPS) { SHOPS[id].stock = SHOPS[id].stock.filter(r => ITEMS[r[0]] || SHL_DATA.BASES[r[0]]); SHOP_CASH[id] = id === 'zb_starshop' ? 200 : 100; }
// 軍需處：聲望門檻（軍衣 10、牆弩矢烽火藥 20）
const ZB_NEED = { zb_coat: 10, zb_nu: 20, zb_bolt: 20, zb_yao: 20 };
Object.assign(CHARGE, { zb_night: { wang: ZB.nightW }, zb_black: { wang: ZB.blackW } }); Object.assign(CHARGE_N, { zb_night: '犯夜（宵禁）', zb_black: '私買軍需' });
{ const b0 = buy; buy = function (e, i, n) {
  const sh = shopOf(e), s = sh && S.shops[sh] && S.shops[sh][i];
  if (sh === 'zb_jun' && s && ZB_NEED[s.id] && repOf('xuanwu') < ZB_NEED[s.id]) return `要玄武軍聲望 ${ZB_NEED[s.id]}（現在 ${Math.floor(repOf('xuanwu'))}）。`;
  const r = b0(e, i, n);
  if (r === '' && sh === 'zb_blackshop') zbBlackSeen(e);
  return r;
}; }
// 私買軍需：附近醒著的兵看見了才算（巡夜兵兩個兩個走）
function zbBlackSeen(e) {
  const g = S.ents.find(x => !x.dead && x.k === 'npc' && DEF[x.def].guard && x.st !== 's' && sees(x));
  if (!g) return false;
  const s = lawSt(); s.pend = { t: S.t, c: (s.pend ? s.pend.c : []).concat([{ id: 'zb_black', dw: ZB.blackW }]) };
  UI.emote(g, '!'); log(`${eName(g)}看見你從黑市販子手裡接過東西：「站住！」`, 'bad');
  facRep('xuanwu', -3, '私買軍需');
  if (e && !e.dead) { e.st = 'f'; e.anger = 20; }
  return true;
}

/* ---------- 冷：城裡擋風；屋裡挨著火盆回暖；山揮出來時颳大風 ---------- */
const zbNear = (r, kinds) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const x = P.x + dx, y = P.y + dy; if (inb(x, y) && kinds.includes(OB[K(x, y)])) return true; } return false; };
const zbWindy = () => S.ents.some(e => e.k === 'mon' && !e.dead && e.mon === 'zb_shanhui' && e.aw && mdist(e, P) <= 8);
{ const C0 = coldRate; coldRate = function () {
  let r = C0(); if (!zbHere()) return r;
  if (exposure() === 'indoor' && zbNear(4, [O.ZB_BRAZIER, O.ZB_TUB])) r = Math.min(r, ZB.brazier);
  if (zbWindy()) r += ZB.wind;
  return r;
}; }

/* ---------- 城門：21:00 關、05:00 開；有腰牌走側門 ---------- */
let ZB_KEY = '';
function zbGateSync() {
  if (!S || CUR_MAP !== 'zhenbei') return;
  const shut = zbCurfew(), key = shut ? 's' : 'o'; if (key === ZB_KEY) return; ZB_KEY = key;
  for (const side in ZB_GATES) for (const [x, y] of ZB_GATES[side]) { const k = K(x, y);
    if (shut) { if (!OB[k] && !entAt(x, y) && !(P.x === x && P.y === y)) { OB[k] = O.ZB_GATE; OVAR[k] = side === 'w' || side === 'e' ? 1 : 0; } }
    else if (OB[k] === O.ZB_GATE) { OB[k] = 0; delete OVAR[k]; } }
  if (typeof mapRedraw === 'function' && typeof MINI_G !== 'undefined' && MINI_G) for (const side in ZB_GATES) for (const [x, y] of ZB_GATES[side]) miniPaint(K(x, y));
}
function zbGateSide(x, y) { for (const s in ZB_GATES) if (ZB_GATES[s].some(g => g[0] === x && g[1] === y)) return s; return null; }
function zbGateUse(x, y) {
  const side = zbGateSide(x, y), [o, i] = ZB_GSIDE[side], out = [x + o[0], y + o[1]], inn = [x + i[0], y + i[1]];
  const inside = mdist(P, { x: inn[0], y: inn[1] }) < mdist(P, { x: out[0], y: out[1] }), to = inside ? out : inn;
  const wait = () => { const m = (ZB.shut[1] * 60 - S.t % 1440 + 1440) % 1440; if (m && passTime(m, { safe: 1 })) log('晨鼓響了，城門吱呀一聲開了。', 'sys'); zbGateSync(); UI.refresh(); };
  const opts = [];
  if (countItem('zb_yaopai')) opts.push(['亮腰牌，走側門', () => { P.x = to[0]; P.y = to[1]; P._path = null; unstick(); log('守兵就著火把看了看你的腰牌，拉開側門讓你過去。', 'sys'); UI.refresh(); }]);
  opts.push([`等到天亮（${hhmm(ZB.shut[1] * 60)} 開門）`, wait], ['算了']);
  UI.choice('城門關了', '暮鼓擂過，城門上了閂。門樓上的兵探頭：「宵禁了。有腰牌走側門，沒有的等晨鼓。」', opts);
}
Object.assign(ODEF[O.ZB_GATE], { use(x, y) { zbGateUse(x, y); }, hint() { return { how: '撞上去', act: '叫門', t: '', st: countItem('zb_yaopai') ? '有腰牌・走側門' : `宵禁・${hhmm(ZB.shut[1] * 60)} 開`, off: false }; } });

/* ---------- 內城、牆頭：要腰牌、上牆令（只擋玩家；鎮民照走） ---------- */
function zbBlockWhy(x, y) {
  if (ZB_INNER.some(g => g[0] === x && g[1] === y) && P.y > y && !countItem('zb_yaopai')) return ['內城門衛', '「內城，憑腰牌進。」（玄武軍聲望 10 到配給所找軍需官入籍，領腰牌）'];
  if (ZB_STAIRS.some(g => g[0] === x && g[1] === y) && P.y > y && !countItem('zb_ling')) return ['守階梯的兵', '「牆頭憑上牆令。」（玄武軍聲望 30，將軍府給令）'];
  return null;
}
{ const tm0 = tryMove; tryMove = function (dx, dy, atk) {
  if (zbHere() && !atk && !S.over) {
    const x = P.x + dx, y = P.y + dy, why = zbBlockWhy(x, y);
    if (why && !entAt(x, y)) { const g = S.ents.find(e => e.def === (why[0] === '內城門衛' ? 'zb_gi' : 'zb_captain') && !e.dead && mdist(e, P) <= 6); if (g) say(g, why[1].replace(/（.*$/, '')); log(why[1], 'bad'); UI.stopAuto(); return false; }
  }
  return tm0(dx, dy, atk);
}; }

/* ---------- 宵禁：巡夜兵看見你在街上，照律法盤查犯夜 ---------- */
const zbOnStreet = () => inTown(P.x, P.y) && ZN[K(P.x, P.y)] < 0;
{ const gt0 = guardTurn; guardTurn = function (e) {
  if (zbHere() && DEF[e.def].zbPat && e.st !== 's' && !P._away && !S.arrest && zbCurfew() && zbOnStreet() && !zbPass()) {
    const s = lawSt(), st = zbS();
    if (!s.pend && !s.case && st.cf !== zbNight() && sees(e)) {
      st.cf = zbNight(); s.pend = { t: S.t, c: [{ id: 'zb_night', dw: ZB.nightW }] };
      UI.emote(e, '站住！'); log(`${eName(e)}舉起燈籠照過來：「站住！鼓響過了還在街上晃？」`, 'npc'); UI.stopAuto();
    }
  }
  return gt0(e);
}; }

/* ---------- 守烽燧：夜裡三次動靜，點幾把火 ---------- */
const ZB_WK = {
  lost: { a: 1, n: '迷路的人', t: ['西邊雪原上一點火光，搖搖晃晃，走幾步停一下。', '是個人，舉著火把，走一步跌一下，在雪裡繞圈子。'] },
  wolf: { a: 2, n: '狼群', t: ['雪原上一串黑點，低低地往城這邊挪。', '五六頭雪狼，一頭跟著一頭，嘴裡呼著白氣，朝城牆根過來。'] },
  shadow: { a: 3, n: '翻牆的影子', t: ['冰牆上有東西在動，沒有聲音。', '幾個灰影子貼著冰牆往下爬，爬過的地方結了一層黑霜。牆外的東西過來了。'] },
  deer: { a: 0, n: '一頭鹿', t: ['雪原上一個黑點，停一停、走一走。', '是頭鹿，低頭刨雪找草根。'] },
  wind: { a: 0, n: '風雪', t: ['一陣大風捲著雪撲過來，白茫茫一片，什麼都看不清。', '風過去了，雪原上空空的，什麼也沒有。'] }
};
const ZB_FIRE = ['不點', '一把（警）', '兩把（來敵）', '三把（破牆）'];
// 動靜在烽燧前方哪裡（相對烽火盆；東烽燧左右相反）
const ZB_WPOS = { lost: [-10, 7], wolf: [11, 6], shadow: [5, -6], deer: [-7, 5], wind: [0, 4] };
let ZB_SORTIE = null;   // 出兵的畫面：{ t0, from, to, k }
function zbWatchNew() {
  const f = zbF('ev'), pool = ['lost', 'wolf', 'shadow', 'deer', 'wind'];
  let ks = f ? f.slice(0, 3) : null;
  if (!ks) { ks = []; const real = ['lost', 'wolf', 'shadow']; ks.push(pick(real)); ks.push(pick(pool)); ks.push(pick(pool)); ks.sort(() => rnd() - .5); }
  return ks;
}
function zbQ1Start() {
  const st = zbS(); let base = S.t - S.t % 1440 + ZB.shut[0] * 60;   // 今晚 21:00；已經過了第一次動靜的時辰就排明晚
  if (S.t > base + ZB.watchAt[0] - 10) base += 1440;
  const n = Math.floor(base / 1440);
  st.q1 = { st: 'on', n, side: n % 2 ? 'e' : 'w', base, evs: zbWatchNew().map((k, i) => ({ k, t: base + ZB.watchAt[i], ans: -1 })), ok: 0, bad: 0 };
  return st.q1;
}
const zbPotSide = (x) => (x === ZB_POTS.e[0] ? 'e' : 'w');
function zbWPos(q, k) { const [px, py] = ZB_POTS[q.side], [dx, dy] = ZB_WPOS[k]; return [px + (q.side === 'e' ? -dx : dx), py + dy]; }
function zbFires(n) { for (const s in ZB_POTS) OVAR[K(...ZB_POTS[s])] = n; for (const [x, y] of ZB_SIGNALS) OVAR[K(x, y)] = n > 0 ? 1 : 0; }
function zbWatchAnswer(i, n) {
  const q = zbS().q1, ev = q.evs[i], W = ZB_WK[ev.k], right = n === W.a;
  ev.ans = n; zbFires(n); if (right) q.ok++; else q.bad++;
  if (n > 0) { UI.float(P.x, P.y - 1, ZB_FIRE[n], '#f2b04a'); edgeFlash('rgba(240,140,60,.35)'); }
  if (right && n > 0) {
    const to = zbWPos(q, ev.k), from = q.side === 'e' ? [83, 35] : [29, 35];
    ZB_SORTIE = { t0: performance.now(), from, to, k: ev.k };
    log(`你點了${ZB_FIRE[n].replace(/（.*/, '')}火。${{ lost: '城門開了一條縫，兩個兵舉著火把出去，把那人架了回來。', wolf: '城門大開，一隊玄武兵舉著火把、敲著鑼衝出去，狼群掉頭散了。', shadow: '牆頭的弩台一齊響了，牆上點起一長排火，灰影子一個一個縮回霧裡。' }[ev.k]}`, 'good');
    facRep('xuanwu', 1, '烽火報得準');
  } else if (right) log('你盯著看了一會兒，沒點火。是對的。', 'good');
  else {
    log(n > 0 ? `你點了${ZB_FIRE[n].replace(/（.*/, '')}火——${W.a ? '報的不對：' : '那只是'}${W.n}。${W.a ? '城裡出的兵不對路。' : '城門白開了一趟，校尉會記下來。'}` : `你沒點火。可那是${W.n}。`, 'bad');
    facRep('xuanwu', -2, n > 0 ? '烽火報錯' : '該點火沒點');
  }
  zbWatchNext(); UI.refresh();
}
function zbWatchNext() {
  const q = zbS().q1; if (!q || q.st !== 'on') return;
  if (q.evs.every(e => e.ans !== -1)) { q.st = 'done'; log('三更過了，換班的兵爬上烽燧來。天亮去找牆頭校尉回報、領餉。', 'sys'); }
}
function zbWatchAsk(i, look) {
  const q = zbS().q1, ev = q.evs[i], W = ZB_WK[ev.k];
  ev.seen = Math.max(ev.seen || 0, look ? 2 : 1);
  const opts = ZB_FIRE.map((t, n) => [n ? `點${t}` : '不點火', () => zbWatchAnswer(i, n)]);
  if (!look) opts.push(['再看一會兒（10 分）', () => { passTime(10, { safe: 1 }); if (!S.over) zbWatchAsk(i, 1); }]);
  UI.choice(`烽燧・第 ${i + 1} 次動靜`, `${W.t[look ? 1 : 0]}\n\n一把是警（有人要救），兩把是來敵，三把是破牆。沒事不許點。`, opts);
}
function zbPotUse(x, y) {
  const st = zbS(), q = st.q1;
  if (!q || q.st !== 'on' || q.side !== zbPotSide(x)) return UI.info('烽火盆', q && q.st === 'on' ? `你的班在${q.side === 'w' ? '西' : '東'}烽燧。` : '鐵盆裡碼著松柴和烽火藥，旁邊立著三根火把。守烽燧的差事找牆頭校尉（中關前場）。');
  if (S.t < q.base) return UI.choice('烽燧', `夜班 ${hhmm(ZB.shut[0] * 60)} 擊鼓後才開始。`, [['等到換班', () => { passTime(q.base - S.t, { safe: 1 }); if (!S.over) { log('鼓樓上擂起暮鼓。你接了班，盯著北邊的雪原和冰牆。', 'sys'); zbPotUse(x, y); } }], ['先不等']]);
  const i = q.evs.findIndex(e => e.ans === -1); if (i < 0) return zbWatchNext();
  const ev = q.evs[i];
  if (S.t < ev.t) return UI.choice('烽燧', '雪原上靜悄悄的，冰牆上掛著霧。', [['盯著看（等到有動靜）', () => { passTime(ev.t - S.t, { safe: 1 }); if (!S.over) { UI.emote(P, '!'); zbWatchAsk(i, 0); } }], ['先不看']]);
  zbWatchAsk(i, ev.seen >= 2 ? 1 : 0);
}
// 過了九十分鐘沒點火：算漏報（真有事才扣）
function zbWatchTick() {
  const q = S.zb && S.zb.q1; if (!q || q.st !== 'on') return;
  for (const ev of q.evs) if (ev.ans === -1 && S.t > ev.t + ZB.miss) {
    ev.ans = -2; const W = ZB_WK[ev.k];
    if (W.a) { q.bad++; log(`${W.n}過去了，烽燧上沒有點火。漏報了。`, 'bad'); facRep('xuanwu', -2, '漏報'); } else q.ok++;
  }
  zbWatchNext();
  if (hour() === ZB.shut[1] && q.st !== 'on') zbFires(0);
}
Object.assign(ODEF[O.ZB_FPOT], {
  use(x, y) { zbPotUse(x, y); },
  hint(k, x, y) {
    const q = S.zb && S.zb.q1, mine = q && q.st === 'on' && q.side === zbPotSide(x);
    if (!mine) return { how: '撞上去', act: '看烽火盆', t: '', st: q && q.st === 'on' ? '你的班在另一座' : '守烽燧找牆頭校尉', off: false };
    const i = q.evs.findIndex(e => e.ans === -1), ev = q.evs[i];
    return { how: '撞上去', act: S.t < q.base ? '等換班' : ev && S.t >= ev.t ? '看動靜・點火' : '盯著看', t: '', st: `第 ${i + 1}／3 次・報對 ${q.ok}`, off: false };
  }
});

/* ---------- 押糧車 ---------- */
function zbCartSync() {
  const q = S.zb && S.zb.q2, k = K(...ZB_CART_AT), k2 = k + 1, want = q && q.st === 'on';
  if (want && !OB[k]) { OB[k] = O.ZB_GCART; OB[k2] = O.WIDE; } else if (!want && OB[k] === O.ZB_GCART) { OB[k] = 0; if (OB[k2] === O.WIDE) OB[k2] = 0; }
}
Object.assign(ODEF[O.ZB_GCART], {
  use() {
    const q = zbS().q2; if (!q || q.st !== 'on') return UI.info('糧車', '一輛蓋著油布的糧車。');
    actRing(20, '把糧車挖出來', () => {
      if (!passTime(20, { fat: 4 })) return;
      q.st = 'pull'; zbCartSync(); log('你把輪子底下的雪刨開，套上繩子，糧車吱吱嘎嘎地動了。拉回鎮北城的配給所。', 'good'); UI.refresh();
    });
  },
  hint() { const q = S.zb && S.zb.q2; return { how: '撞上去', act: q && q.st === 'on' ? '挖出糧車' : '看糧車', t: q && q.st === 'on' ? '20 分' : '', st: '押糧', off: false }; }
});
let ZB_TRAIL = null, ZB_PREV = null;
function zbCartStep() {
  const q = S.zb && S.zb.q2; ZB_TRAIL = ZB_PREV; ZB_PREV = [P.x, P.y];
  if (!q || q.st !== 'pull') return;
  const f = zbF('amb');
  if (!q.amb && P.x >= 18 && P.x <= 26 && (f === undefined ? true : !!f)) {
    q.amb = 1; let n = 0;
    for (const [dx, dy] of [[4, -2], [5, 2]]) { const x = P.x + dx, y = P.y + dy; if (passable(x, y) && !entAt(x, y)) { const e = spawnFoe('zb_desert', x, y); if (e) { alertFoe(e, false); n++; } } }
    if (n) { log('路邊的雪堆裡跳出兩個裹著黑氈的人——玄武的逃兵：「糧車留下！」', 'bad'); UI.stopAuto(); }
  }
  if (!q.amb && f === 0 && P.x >= 18) q.amb = 1;
  if (mdist(P, { x: ZB_RATION[0], y: ZB_RATION[1] }) <= 2) {
    q.st = 'done'; P.gold += ZB.cart.pay; addItem('zb_zhuan', 2);
    log(`糧車停在配給所門口。老兵點過數，給了你 ${ZB.cart.pay} 兩、兩塊軍糧磚。`, 'good'); facRep('xuanwu', ZB.cart.rep, '押糧車'); UI.refresh();
  }
}

/* ---------- 查偷糧 ---------- */
const ZB_CLUE_T = [
  ['配給所後牆', '配給所後牆根的雪上兩道拖痕，往南去了。牆上那扇小窗的栓子是從裡面拔開的——只有屋裡的人開得了。'],
  ['巷口', '巷口的雪裡撒著一溜糧粒，一粒一粒，一直到南邊那排民居。'],
  ['民居的草堆', '牆角草堆底下藏著半袋糧，袋上的龜蛇印還在。袋口夾著一張領糧單，字是配給所書吏的筆跡。這是書吏的家。']
];
const ZB_SUSPECT = [['zb_clerk', '配給所書吏'], ['zb_porter', '挑夫'], ['zb_black', '黑市販子']];
function zbClueSync() {
  const q = S.zb && S.zb.q3, on = q && q.st === 'on';
  for (const [x, y, v] of ZB_CLUES) { const k = K(x, y); if (on && !OB[k]) { OB[k] = O.ZB_CLUE; OVAR[k] = v; } else if (!on && OB[k] === O.ZB_CLUE) OB[k] = 0; }
}
Object.assign(ODEF[O.ZB_CLUE], {
  use(x, y, k) { const v = OVAR[k] | 0, q = zbS().q3; if (q && q.st === 'on') { q.c = q.c || {}; if (!q.c[v]) { q.c[v] = 1; log(`記下一條線索（${Object.keys(q.c).length}／3）。`, 'good'); } } UI.info(ZB_CLUE_T[v][0], ZB_CLUE_T[v][1]); },
  hint(k) { const q = S.zb && S.zb.q3, v = OVAR[k] | 0; return { how: '撞上去', act: '查看', t: '', st: q && q.c && q.c[v] ? '看過了' : '查偷糧', off: false }; }
});
function zbAccuse(i) {
  const q = zbS().q3, [id, n] = ZB_SUSPECT[i]; q.st = 'done'; q.who = id; zbClueSync();
  if (id === 'zb_clerk') {
    q.ok = 1; P.gold += ZB.thief.pay; facRep('xuanwu', ZB.thief.rep, '查出偷糧的');
    return `「書吏？」他翻出領糧單對了半天，一拍桌子。「拿人！」\n當天書吏就被押進了軍法處。軍法官給了你 ${ZB.thief.pay} 兩。`;
  }
  facRep('xuanwu', -2, '冤枉了人');
  return `「${n}？」軍法官把人叫來問了半天，什麼也問不出。「你這是拿我當猴耍。」\n糧照樣少。這案子就這麼結了。`;
}
// 書吏查出來之後關在軍法處
function zbClerkSync() {
  const q = S.zb && S.zb.q3, d = DEF.zb_clerk, jailed = !!(q && q.ok);
  if (jailed && !d._jail) { d._jail = { pos: d.pos, sched: d.sched, sleep: d.sleep, bed: d.bed }; Object.assign(d, { pos: ZB_JAIL.slice(), sched: [[0, ZB_JAIL[0], ZB_JAIL[1], 0]], sleep: null, bed: null }); d.lines = ['……我也是一時糊塗。', '家裡五張嘴啊……'];
    const e = S.ents.find(x => x.def === 'zb_clerk' && !x.dead); if (e && CUR_MAP === 'zhenbei') { e.x = ZB_JAIL[0]; e.y = ZB_JAIL[1]; e._path = null; } }
  else if (!jailed && d._jail) { Object.assign(d, d._jail); delete d._jail; d.lines = ['帳上記得清清楚楚，一粒不差。', '別、別擋著，我還有帳要對。']; }
}

/* ---------- 牆頭夜巡 ---------- */
function zbLookUse(x) {
  const q = zbS().q4, i = ZB_LOOKS.findIndex(l => l[0] === x);
  if (!q || q.st !== 'on' || !zbCurfew()) return UI.info('瞭望口', '垛口之間一個木框，往外是白茫茫的霧。霧裡偶爾一個影子，一晃就沒了。');
  if (q.seen[i] !== null) return UI.info('瞭望口', `這個口子看過了：霧裡有 ${q.seen[i]} 個影子${q.bbAt === i ? '，還有冰部的探子' : ''}。`);
  actRing(10, '往霧裡看', () => {
    if (!passTime(10, { safe: 1 })) return;
    const f = zbF('look'), n = f ? f[i] : ri(0, 3); q.seen[i] = n;
    const txt = n ? `霧裡有 ${n} 個灰影子，貼著牆根，一動不動。` : '霧裡什麼也沒有，只有風聲。';
    if (q.bbAt === i) {
      UI.choice('瞭望口', `${txt}\n牆外的雪坡上，還有兩個披白皮子的人趴著往這邊看——北海冰部的探子。`, [
        ['記下，往上報', () => { q.bb = 1; log('你把冰部的探子也記下了。', 'sys'); UI.refresh(); }],
        ['當沒看見', () => { q.bb = 0; log('你轉開眼睛，沒記冰部的人。', 'sys'); UI.refresh(); }]]);
    } else UI.info('瞭望口', txt);
    log(`瞭望口 ${i + 1}：${txt}`, 'sys'); UI.refresh();
  });
}
Object.assign(ODEF[O.ZB_LOOK], {
  use(x) { zbLookUse(x); },
  hint(k, x) { const q = S.zb && S.zb.q4, i = ZB_LOOKS.findIndex(l => l[0] === x), on = q && q.st === 'on'; return { how: '撞上去', act: '往霧裡看', t: on ? '10 分' : '', st: on ? (q.seen[i] === null ? '牆頭夜巡' : '看過了') : '', off: false }; }
});
function zbQ4Report(n) {
  const q = zbS().q4, tot = q.seen.reduce((a, b) => a + b, 0); q.st = 'done';
  let line;
  if (n === tot) { P.gold += ZB.patrol.pay; facRep('xuanwu', ZB.patrol.rep, '牆頭夜巡'); line = `「${tot} 個，對得上牆上別的弟兄報的。」他記進冊子，給了你 ${ZB.patrol.pay} 兩。`; }
  else { facRep('xuanwu', -2, '夜巡報得不實'); line = `「${n} 個？」他皺起眉頭。「別人報的不是這個數。下回看仔細，看不清就說看不清。」`; }
  if (q.bb) { if (typeof dhStand === 'function' && S.dh !== undefined) dhStand('bb', -2, '你把冰部的探子報給了玄武'); else log('冰部的人會記得是誰報的。', 'bad'); facRep('xuanwu', 1, '報了冰部的探子'); line += '\n「冰部的探子？好。明天牆外多派一隊。」'; }
  return line;
}

/* ---------- 澡堂、配給、入籍、上牆令 ---------- */
function zbBath(e) {
  const c = ZB.bath.fee; if (P.gold < c) return '「四兩。沒錢就在門口烤烤火吧。」';
  P.gold -= c; actRing(ZB.bath.mins, '泡澡', () => {
    passTime(ZB.bath.mins, { safe: 1 }); if (S.over) return;
    P.cold = 0; P.fat = clamp(P.fat - ZB.bath.fat, 0, 100);
    log(`你泡進冒著白氣的熱水池，凍僵的手腳一點一點回來了。寒意清了，疲累 −${ZB.bath.fat}。`, 'good'); UI.refresh();
  });
  return '「水剛換的，燙。慢慢下。」';
}
function zbRation() {
  const st = zbS();
  if (!countItem('zb_pai')) return '「糧牌呢？沒糧牌不發。」';
  if (st.ration === day()) return '「今天領過了。明天再來。」';
  if (P.gold < ZB.ration.fee) return `「${ZB.ration.fee} 兩，一份。」`;
  P.gold -= ZB.ration.fee; st.ration = day(); addItem('zb_zhuan', 2); addItem('zb_li', 1);
  log(`你付了 ${ZB.ration.fee} 兩，領了兩塊軍糧磚、一個凍梨。`, 'good'); UI.refresh();
  return '「拿好。一天一份，多了沒有。」';
}
function zbJoin() {
  const st = zbS();
  if (repOf('xuanwu') < 10) return `「玄武不收不認得的人。先替弟兄們做點事。」（要玄武軍聲望 10，現在 ${Math.floor(repOf('xuanwu'))}）`;
  if (st.mem && countItem('zb_pai') && countItem('zb_yaopai')) return '「你的名字在冊子上了。」';
  const again = st.mem; st.mem = 1;
  if (!countItem('zb_pai')) addItem('zb_pai', 1); if (!countItem('zb_yaopai')) addItem('zb_yaopai', 1);
  log(again ? '軍需官補發了糧牌和腰牌。' : '你的名字記進了玄武軍的冊子。領了糧牌、腰牌：每天到配給所領平價糧；進內城、宵禁走街都憑腰牌。', 'good'); UI.refresh();
  return again ? '「又丟了？最後一次。」' : '「從今天起，你也是牆的一塊磚。」';
}
function zbLing() {
  if (repOf('xuanwu') < 30) return `「牆頭不是誰都能上的。」（要玄武軍聲望 30，現在 ${Math.floor(repOf('xuanwu'))}）`;
  if (countItem('zb_ling')) return '「令在你身上。」';
  addItem('zb_ling', 1); log('將軍給了你一塊上牆令。冰牆中關的兩道階梯，從此你上得去。', 'good'); UI.refresh();
  return '「上去看看。看了，你就知道這道牆為什麼要人守。」';
}

/* ---------- 本事：龜蛇勢（將軍教） ---------- */
skDef({ id: 'zb_guishe', prof: 'dun', lv: 0, kind: 'act', use: 'fight', way: 'teach', tgt: 'self', n: '龜蛇勢', ic: 'sk_guard', cd: 5, fat: 4, hv: 120,
  d: '玄武軍的守勢：縮身如龜，照防禦算；之後三息內，貼身的敵人每出手一次，你像蛇一樣回咬一口（七成傷害，必中）。打鬥中用。冷卻 5、疲累 +4。',
  teach: [{ who: 'zb_general', fee: 30, hrs: 4, why: () => (repOf('xuanwu') < 30 ? '要玄武軍聲望 30' : '') }],
  run(ctx) { ctx.def = 1; P.zbGs = S.t + 6; gainProf('dun', 2); log('你沉肩縮身，兵器橫在胸前——龜蛇勢。', 'sys'); UI.float(P.x, P.y, '龜蛇勢', '#8fb8a0'); } });
{ const FA0 = foeAct; foeAct = function (e) {
  const k = foeIntent(e), adj = mdist(e, P) === 1, r = FA0(e);
  if (r && P.zbGs > S.t && adj && ['atk', 'heavy', 'bleed', 'drain', 'poison'].includes(k) && !e.dead && e.hp > 0 && P.hp > 0 && !S.over) {
    log('你借著守勢，像蛇一樣回咬一口。', 'good'); hitOn(e, { mult: 0.7, label: '龜蛇勢・回咬', sure: 1 });
  }
  return r;
}; }

/* ---------- 對話：頭上的按鈕 ---------- */
Object.assign(HB, { zb_q1: ['ui_quest', '守烽燧'], zb_q2: ['ui_quest', '押糧車'], zb_q3: ['ui_quest', '查偷糧'], zb_q4: ['ui_quest', '牆頭夜巡'], zb_q5: ['ui_quest', '破曉的託付'],
  zb_join: ['dogtag', '入籍'], zb_ling: ['dogtag', '上牆令'], zb_ration: ['bread', '領配給'], zb_bath: ['soup_qh', '泡澡'], zb_tiao: ['bedroll', '訂房'], zb_rules: ['ui_rumor', '問規矩'],
  zb_acc0: ['ui_quest', '指認'], zb_acc1: ['ui_quest', '指認'], zb_acc2: ['ui_quest', '指認'], zb_r0: ['ui_quest', '回報'], zb_r1: ['ui_quest', '回報'], zb_r2: ['ui_quest', '回報'] });
const ZB_RULES = '「進城看告示：一、鼓響宵禁，街上不許走人，腰牌、住店的不攔；二、城裡不許動刀；三、軍糧憑糧牌，私買私賣同罪；四、內城、牆頭外人不得入。犯了，軍法處見。」';
function zbQ4Opts(q) { const tot = q.seen.reduce((a, b) => a + b, 0), c = [Math.max(0, tot - 1), tot, tot + 1].filter((v, i, a) => a.indexOf(v) === i); c.sort((a, b) => (h2(a, day(), 3557) - h2(b, day(), 3557))); return c; }
{ const to0 = talkOpts; talkOpts = function (e, sub, atk) {
  const o = to0(e, sub, atk); if (sub || e.k !== 'npc' || e.st === 's' || !/^zb_/.test(e.def)) return o;
  const i0 = o.findIndex(x => x.act === 'gift' || x.act === 'crime'), at = i0 < 0 ? o.length : i0, add = (x) => o.splice(at, 0, x), st = zbS(), rep = Math.floor(repOf('xuanwu'));
  if (e.def === 'zb_captain') {
    const q = st.q1;
    if (!q || q.st === 'paid') add({ act: 'zb_q1', label: '接守烽燧的班', extra: `今晚 ${hhmm(ZB.shut[0] * 60)} 起・三次動靜` });
    else if (q.st === 'on') add({ act: 'zb_q1', label: '守烽燧', extra: `${q.side === 'w' ? '西' : '東'}烽燧・報對 ${q.ok}・報錯 ${q.bad}` });
    else if (q.st === 'done') add({ act: 'zb_q1', label: '回報守烽燧', extra: `報對 ${q.ok}／3・領餉` });
    const w = st.q4;
    if (!w || w.st === 'done') add({ act: 'zb_q4', label: '牆頭夜巡', extra: rep < 30 || !countItem('zb_ling') ? '聲望 30・上牆令' : '夜裡看三個瞭望口', dis: rep < 30 || !countItem('zb_ling') });
    else if (w.seen.every(v => v !== null)) zbQ4Opts(w).forEach((n, i) => add({ act: 'zb_r' + i, label: `回報：霧裡 ${n} 個影子`, extra: w.bb ? '連冰部的探子' : '' }));
    else add({ act: 'zb_q4', label: '牆頭夜巡', extra: `看了 ${w.seen.filter(v => v !== null).length}／3 個瞭望口` });
  }
  if (e.def === 'zb_quarter') {
    add({ act: 'zb_join', label: st.mem ? '補領糧牌腰牌' : '入籍', extra: rep < 10 ? `聲望 10（現在 ${rep}）` : st.mem ? '' : '糧牌・腰牌', dis: rep < 10 || (st.mem && countItem('zb_pai') && countItem('zb_yaopai')) });
    const q = st.q2; if (!q || q.st !== 'done') add({ act: 'zb_q2', label: !q ? '押糧車' : '押糧車', extra: !q ? '西口雪道陷了一輛車' : q.st === 'pull' ? '拉回配給所門口' : '車在西口雪道上' });
  }
  if (e.def === 'zb_rationer') add({ act: 'zb_ration', label: '領配給', extra: !countItem('zb_pai') ? '要糧牌' : st.ration === day() ? '今天領過了' : `${ZB.ration.fee} 兩・軍糧磚 2、凍梨 1`, dis: !countItem('zb_pai') || st.ration === day() });
  if (e.def === 'zb_judge') {
    const q = st.q3;
    if (!q) add({ act: 'zb_q3', label: '查偷糧', extra: '配給所少了糧' });
    else if (q.st === 'on') { const n = Object.keys(q.c || {}).length; if (n >= 2) ZB_SUSPECT.forEach(([, nm], i) => add({ act: 'zb_acc' + i, label: `指認：${nm}`, extra: `線索 ${n}／3` })); else add({ act: 'zb_q3', label: '查偷糧', extra: `線索 ${n}／3・兩條起能指認` }); }
    add({ act: 'zb_rules', label: '問規矩', extra: '宵禁・軍糧・內城' });
  }
  if (e.def === 'zb_general') add({ act: 'zb_ling', label: '求上牆令', extra: countItem('zb_ling') ? '已經有了' : rep < 30 ? `聲望 30（現在 ${rep}）` : '上冰牆中關的牆頭', dis: rep < 30 || !!countItem('zb_ling') });
  if (e.def === 'zb_bathlady') add({ act: 'zb_bath', label: '泡澡', extra: `${ZB.bath.fee} 兩・半小時・寒意清光、疲累 −${ZB.bath.fat}`, dis: P.gold < ZB.bath.fee });
  if (e.def === 'zb_innkeep') add({ act: 'zb_tiao', label: '訂房（晚點再睡）', extra: P.room > S.t ? '房還留著' : `${lodgeCost(INN.rest)} 兩・給住店憑條`, dis: P.room > S.t || P.gold < lodgeCost(INN.rest) });
  if (e.def === 'zb_dawnsgt') { const q = st.q5; if (!q || q.st !== 'done') add({ act: 'zb_q5', label: !q ? '有什麼要幫忙' : q.n ? '回報：山揮打死了' : '打山揮', extra: !q ? '牆根的事・玄武會不高興' : q.n ? '12 兩・破曉聲望' : '東邊雪原上，會笑的那種' }); }
  if (DEF[e.def].guard && !DEF[e.def].zbPat && /門/.test(DEF[e.def].role)) add({ act: 'zb_rules', label: '問規矩', extra: '進城的規矩' });
  return o;
}; }
{ const ip0 = interactPanel; interactPanel = function (e, line) {
  ip0(e, line); if (!HEAD || HEAD.e !== e || !HEAD.on || !/^zb_/.test(e.def)) return;
  const H = HEAD.on, done = function (s) { if (HEAD === this) this.line = s; };
  H.zb_q1 = function () {
    const st = zbS(), q = st.q1;
    if (!q || q.st === 'paid') { const n = zbQ1Start(); return done.call(this, `「今晚${n.side === 'w' ? '西' : '東'}烽燧缺人。${hhmm(ZB.shut[0] * 60)} 擂鼓以後上去，盯著北邊。看見動靜，一把是警，兩把是來敵，三把是破牆，沒事不許點。天亮來找我。」`); }
    if (q.st === 'on') return done.call(this, `「班還沒完。回${q.side === 'w' ? '西' : '東'}烽燧去。」`);
    const pay = ZB.pay + ZB.payOk * q.ok; q.st = 'paid'; P.gold += pay; facRep('xuanwu', 1, '守完一夜烽燧'); UI.refresh();
    done.call(this, q.bad ? `「報錯了 ${q.bad} 回。」他把 ${pay} 兩拍在你手上。「下回眼睛睜大點。」` : `「一回都沒錯。」他數了 ${pay} 兩給你。「這才是守烽燧的。」`);
  };
  H.zb_q4 = function () {
    const st = zbS(); if (st.q4 && st.q4.st === 'on') return done.call(this, '「三個瞭望口，一個一個看。看清楚了再來。」');
    const f = zbF('bbAt'); st.q4 = { st: 'on', d: zbNight(), seen: [null, null, null], bb: 0, bbAt: f !== undefined ? f : (rnd() < 0.5 ? ri(0, 2) : -1) };
    done.call(this, '「夜裡上牆，三個瞭望口一個一個看，霧裡有幾個影子，回來照實說。看不清就說看不清，報多報少都要命。」');
  };
  [0, 1, 2].forEach(i => { H['zb_r' + i] = function () { const q = zbS().q4; done.call(this, zbQ4Report(zbQ4Opts(q)[i])); }; });
  H.zb_join = function () { done.call(this, zbJoin()); };
  H.zb_ling = function () { done.call(this, zbLing()); };
  H.zb_ration = function () { done.call(this, zbRation()); };
  H.zb_bath = function () { const s = zbBath(e); done.call(this, s); };
  H.zb_rules = function () { done.call(this, ZB_RULES); };
  H.zb_tiao = function () {
    const c = lodgeCost(INN.rest); if (P.gold < c) return done.call(this, '「銀子不夠。」');
    P.gold -= c; P.room = S.t - S.t % 1440 + 720 + (S.t % 1440 >= 720 ? 1440 : 0); if (!countItem('zb_tiao')) addItem('zb_tiao', 1);
    log(`你付了 ${c} 兩訂了房，拿了一根住店憑條。房留到明天中午。`, 'good'); UI.refresh(); done.call(this, '「憑條收好。巡夜的問起，拿給他看。」');
  };
  H.zb_q2 = function () {
    const st = zbS(), q = st.q2;
    if (!q) { st.q2 = { st: 'on', amb: 0 }; zbCartSync(); return done.call(this, '「一輛糧車陷在西口雪道上，快到圖邊的地方。車夫凍傷了先回來。去把車挖出來，拉到配給所門口。路上小心，牆上跑下來的逃兵就盯著糧車。」'); }
    done.call(this, q.st === 'pull' ? '「拉到配給所門口就行。」' : '「車在西口雪道，往西走到頭。」');
  };
  H.zb_q3 = function () {
    const st = zbS(); if (!st.q3) { st.q3 = { st: 'on', c: {} }; zbClueSync(); return done.call(this, '「配給所的糧一天少一袋。帳是對的，糧是少的。去配給所前後看看，找到兩條以上線索再來，告訴我是誰。」'); }
    done.call(this, '「配給所後頭、巷子裡、民居，都去看看。」');
  };
  ZB_SUSPECT.forEach((s, i) => { H['zb_acc' + i] = function () { done.call(this, zbAccuse(i)); }; });
  H.zb_q5 = function () {
    const st = zbS(), q = st.q5;
    if (!q) { st.q5 = { st: 'on', n: 0 }; return done.call(this, '「東邊雪原有隻山揮，一笑就颳風，昨天把我們一個弟兄颳下了坡。玄武說牆根的事歸他們管——可他們不出城。你去打了牠。」'); }
    if (!q.n) return done.call(this, '「東邊雪原，聽見怪笑就是牠。」');
    q.st = 'done'; P.gold += 12; facRep('dawn', 2, '替破曉打了山揮'); facRep('xuanwu', -1, '玄武嫌你替破曉越權'); UI.refresh();
    done.call(this, '「好！」他塞給你 12 兩。「玄武那邊要是說話，就說是我叫的。」');
  };
}; }

/* ---------- 物件：告示、中關、牆、弩台、鼓樓、冰窟窿、沙盤、路障 ---------- */
const zbInfo = (act) => ({ how: '撞上去', act, t: '', st: '', off: false });
const ZB_READ = {
  [O.ZB_BOARD]: ['告示', `「鎮北城告示\n一、${hhmm(ZB.shut[0] * 60)} 擂鼓宵禁，${hhmm(ZB.shut[1] * 60)} 晨鼓開門。宵禁時街上不許走人，憑腰牌、住店憑條者不攔。\n二、城內不許動刀。\n三、軍糧憑糧牌，每日一份；私買私賣軍需，同罪。\n四、內城憑腰牌，牆頭憑上牆令。\n五、外人入籍，找配給所軍需官。\n—— 鎮北將軍府・軍法處」`],
  [O.ZB_MGATE]: ['冰牆中關', '兩扇包鐵的大門嵌在冰牆裡，門上結著半尺厚的冰。門縫裡吹出來的風帶著一股鐵鏽味。\n守兵說：「中關不開。要看牆外，上牆頭去。」'],
  [O.ZB_WALLF]: ['冰牆', '數丈高的冰壁，冰裡凍著石塊、斷槍，還有說不清是什麼的黑影。鎮北城這一段，牆上搭了木棧，每隔一段一座弩台。'],
  [O.ZB_MERLON]: ['冰垛', '冰磚砌的垛口，頂上壓著雪。垛口外面是霧。'],
  [O.ZB_BALLISTA]: ['弩台', ODEF[O.ZB_BALLISTA].t],
  [O.ZB_DRUM]: ['鼓樓', `黑石砌的鼓樓，樓上一面大鼓。${hhmm(ZB.shut[0] * 60)} 擂暮鼓，城門關、宵禁；${hhmm(ZB.shut[1] * 60)} 擂晨鼓，開城門。`],
  [O.ZB_SAND]: ['沙盤', ODEF[O.ZB_SAND].t],
  [O.ZB_BLOCK]: ['路障', '拒馬橫在路上，掛著木牌：「往冰牆東關、寒淵。路封了。—— 玄武軍」'],
  [O.ZB_SIGNAL]: ['烽燧', ODEF[O.ZB_SIGNAL].t], [O.ZB_ARMOR]: ['黑甲架', ODEF[O.ZB_ARMOR].t], [O.ZB_GRAIN]: ['糧袋', ODEF[O.ZB_GRAIN].t],
  [O.ZB_FLAG]: ['玄武旗', ODEF[O.ZB_FLAG].t], [O.ZB_GTOWER]: ['門樓', ODEF[O.ZB_GTOWER].t], [O.ZB_PARA]: ['烽燧的女牆', ODEF[O.ZB_PARA].t]
};
for (const id in ZB_READ) Object.assign(ODEF[id], { use() { UI.info(ZB_READ[id][0], ZB_READ[id][1]); }, hint() { return zbInfo('看'); } });
Object.assign(ODEF[O.ZB_ICEHOLE], {
  use() {
    actRing(10, '鑿冰取水', () => {
      if (!passTime(10, { fat: 1 })) return;
      P.fat = clamp(P.fat - 8, 0, 100); P.cold = clamp((P.cold || 0) + 8, 0, 100);
      log('你砸開窟窿上的薄冰，捧起冰水洗了把臉。一下子醒了，也凍得直哆嗦。疲累 −8、寒意 +8。', 'sys'); UI.refresh();
    });
  },
  hint() { return { how: '撞上去', act: '鑿冰取水', t: '10 分', st: '洗把臉・醒神', off: false }; }
});
Object.assign(ODEF[O.ZB_TUB], { use() { const e = S.ents.find(q => q.def === 'zb_bathlady' && !q.dead && q.st !== 's'); if (e) UI.interact(e); else UI.info('熱水池', '池子冒著白氣。老闆娘不在。'); }, hint() { return zbInfo('找老闆娘泡澡'); } });

/* ---------- 生成 ---------- */
function buildZhenbei() {
  GR = new Uint16Array(MW * MH).fill(G.DH_SNOW); OB = new Uint16Array(MW * MH); ROAD = new Uint8Array(MW * MH); ZN = new Int16Array(MW * MH).fill(-1); BIN = new Int16Array(MW * MH).fill(-1);
  const put = (x, y, o, v) => { if (!inb(x, y)) return; const k = K(x, y); OB[k] = o; if (v !== undefined) OVAR[k] = v; };
  const wide = (x, y, o, v) => { put(x, y, o, v); put(x + 1, y, O.WIDE); };
  const gset = (x, y, g) => { if (inb(x, y)) GR[K(x, y)] = g; };
  const rect = (x0, y0, x1, y1, fn) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inb(x, y)) fn(x, y); };
  const road = (x, y) => { gset(x, y, G.DH_PACK); ROAD[K(x, y)] = 1; };
  const slab = (x, y) => { gset(x, y, G.ZB_SLAB); ROAD[K(x, y)] = 1; };
  const sign = (x, y, t) => { put(x, y, O.SIGN); SIGNS[K(x, y)] = t; };
  const cont = (x, y, o, lock, z, extra) => { put(x, y, o); CONT_INIT[K(x, y)] = Object.assign({ items: contItems(z, extra), lock, z }, extra || {}); };
  // 凍土：牆根一條、雪原上幾塊
  rect(0, 5, MW - 1, 7, (x, y) => { if (vnoise(x / 3, y, 3561) > .45) gset(x, y, G.DH_SOIL); });
  rect(0, 60, MW - 1, MH - 1, (x, y) => { if (vnoise(x / 6, y / 6, 3562) > .62) gset(x, y, G.DH_SOIL); });
  // 冰牆：牆頂三排、牆面兩排；中間一段牆頭的木棧、冰垛、瞭望口、弩台；兩道階梯；中關
  rect(0, 0, MW - 1, 4, (x, y) => { gset(x, y, G.DH_WALLTOP); put(x, y, y <= 2 ? O.DH_WALLB : O.ZB_WALLF, y <= 2 ? undefined : y - 3); });
  rect(36, 1, 76, 2, (x, y) => { gset(x, y, G.ZB_PLANK); put(x, y, 0); });
  for (let x = 36; x <= 76; x++) put(x, 0, O.ZB_MERLON, x % 2);
  for (const [x, y] of ZB_LOOKS) put(x, y, O.ZB_LOOK);
  for (const x of [48, 64]) put(x, 0, O.ZB_FLAG);
  wide(46, 1, O.ZB_BALLISTA); wide(65, 1, O.ZB_BALLISTA); put(38, 1, O.ZB_BRAZIER); put(74, 1, O.ZB_BRAZIER);
  for (const [x, y] of ZB_STAIRS) { gset(x, y, G.ZB_PLAT); put(x, y, O.ZB_STAIR, y - 3); }
  put(55, 4, O.ZB_MGATE); for (const [x, y] of [[56, 4], [57, 4], [55, 3], [56, 3], [57, 3]]) put(x, y, O.WIDE);
  // 中關前場：往北門的石板路、火盆、玄武旗
  rect(55, 5, 57, 11, slab); put(53, 6, O.ZB_BRAZIER); put(59, 6, O.ZB_BRAZIER); put(52, 9, O.ZB_FLAG); put(60, 9, O.ZB_FLAG);
  sign(59, 10, '「冰牆中關」\n中關不開。牆頭憑上牆令，從兩邊的階梯上。\n守烽燧、牆頭夜巡，找牆頭校尉。\n—— 玄武軍');
  // 城：裡面雪地，大街鋪黑石板（雪掃到兩邊）
  const [X0, Y0, X1, Y1] = ZB_RECT;
  rect(X0, Y0, X1, Y1, (x, y) => { if (x <= X0 + 1 || x >= X1 - 1 || y <= Y0 + 1 || y >= Y1 - 1) put(x, y, O.WALL_T); });
  rect(55, 12, 57, 13, (x, y) => { put(x, y, 0); slab(x, y); }); rect(55, 57, 57, 58, (x, y) => { put(x, y, 0); slab(x, y); });
  rect(30, 34, 31, 36, (x, y) => { put(x, y, 0); slab(x, y); }); rect(81, 34, 82, 36, (x, y) => { put(x, y, 0); slab(x, y); });
  for (const [x, y] of [[54, 12], [58, 12], [54, 58], [58, 58], [30, 33], [30, 37], [82, 33], [82, 37]]) put(x, y, O.ZB_GTOWER);
  // 8E：西南推出去的一坊。西、北、南三面兩層城牆，原本西牆 y40–56 那一段拆掉；宅子（home_beishan.js）蓋在 x15–29、y40–51，
  // 門前一條石板街（y53–54）往東接回西南坊的石板路（y48–49），街上兩個火盆、牆根的雪堆、一垛柴
  { const [ex0, ey0, ex1, ey1] = ZB_EXT[0];
    rect(ex0, ey0, ex1, ey1, (x, y) => { if (x <= ex0 + 1 || y <= ey0 + 1 || y >= ey1 - 1) put(x, y, O.WALL_T); else if (x >= ex1 - 1) put(x, y, 0); });
    rect(ex0 + 4, 53, ex1, 54, slab); rect(ex1 - 1, 48, ex1, 52, slab); slab(22, 52);
    put(16, 54, O.ZB_BRAZIER); put(28, 52, O.ZB_BRAZIER); put(15, 53, O.FIREWOOD);
    for (let x = ex0 + 2; x <= ex1 - 2; x++) if (h2(x, 56, 3566) < .45) put(x, 56, O.ZB_SNOWPILE, x % 3); }
  rect(55, 14, 57, 56, slab); rect(32, 34, 80, 36, slab); rect(52, 31, 60, 39, slab);
  rect(32, 48, 54, 49, slab); rect(58, 21, 71, 22, slab); rect(70, 23, 71, 33, slab); rect(58, 37, 80, 39, slab); rect(39, 22, 43, 22, slab); rect(43, 22, 43, 29, slab); rect(38, 29, 50, 29, slab);
  // 鼓樓：十字口正中
  put(55, 36, O.ZB_DRUM); for (const [x, y] of [[56, 36], [57, 36], [55, 35], [56, 35], [57, 35]]) put(x, y, O.WIDE);
  // 內城：坊牆（x51、y30），門在 41–42
  rect(51, 14, 51, 30, (x, y) => put(x, y, O.WALL_S)); rect(32, 30, 51, 30, (x, y) => { if (x !== 41 && x !== 42) put(x, y, O.WALL_S); });
  rect(41, 30, 42, 30, slab); rect(44, 23, 50, 29, (x, y) => gset(x, y, G.ZB_YARD));
  // 屋子
  for (const b of ZB_BLD) {
    const bi = BIDX[b.id], x1 = b.x + b.w - 1, y1 = b.y + b.h - 1;
    rect(b.x, b.y, x1, y1, (x, y) => { ZN[K(x, y)] = bi; BIN[K(x, y)] = bi; gset(x, y, b.floor); put(x, y, x === b.x || x === x1 || y === b.y || y === y1 ? b.wall : 0); });
    for (const [ax, ay, bx, by] of b.iw || []) rect(ax, ay, bx, by, (x, y) => put(x, y, b.wall));
    for (const [x, y, d] of b.doors) { put(x, y, O.DOOR); DOORS[K(x, y)] = Object.assign({ b: bi }, d); }
    for (const [x, y] of b.wins) put(x, y, O.WIN_S);
  }
  const Z = BIDX;
  // 將軍府：沙盤、令旗、黑甲架、兵器架、火盆
  wide(38, 16, O.ZB_SAND); put(35, 15, O.ZB_FLAG); put(44, 17, O.ZB_FLAG); put(34, 18, O.ZB_ARMOR); put(45, 19, O.RACK); put(44, 15, O.BED); put(41, 19, O.TABLE); put(41, 18, O.CHAIR);
  put(34, 15, O.ZB_BRAZIER); put(45, 15, O.ZB_BRAZIER); cont(34, 20, O.CHEST, 3, Z.zb_b_fu);
  // 兵舍：一排通鋪
  for (const x of [34, 36, 38, 40]) put(x, 24, O.BED); put(34, 26, O.BED); put(41, 24, O.RACK); put(41, 27, O.ZB_BRAZIER); put(35, 27, O.ZB_ARMOR);
  // 校場：木人樁、箭靶、兵器架
  for (const [x, y] of [[45, 24], [47, 24]]) put(x, y, O.DUMMY, x % 2); put(50, 24, O.TARGET); put(50, 27, O.TARGET); put(44, 28, O.RACK); put(49, 23, O.ZB_FLAG);
  // 配給所：糧袋、桌、火盆
  for (const x of [62, 64, 66]) put(x, 15, O.ZB_GRAIN, (x >> 1) % 2); put(68, 15, O.BED); put(61, 15, O.BED); put(66, 18, O.TABLE); put(68, 18, O.TABLE); put(61, 19, O.ZB_BRAZIER);
  // 軍法處：鐵柵隔出牢房（柵門鎖著）、便桶；前面辦公的一間；證物箱
  rect(73, 17, 78, 17, (x, y) => { if (x !== 75) put(x, y, O.ZX_IRON); }); put(73, 15, O.BED); put(78, 16, O.JL_PAIL);
  put(73, 18, O.BED); put(76, 19, O.TABLE); cont(78, 18, O.CHEST, 3, Z.zb_jail, { evid: 1 }); put(73, 21, O.ZB_BRAZIER); put(78, 21, O.ZB_BOARD);
  // 澡堂：兩個熱水池、長凳、火盆
  wide(61, 25, O.ZB_TUB); wide(65, 25, O.ZB_TUB); put(61, 28, O.BENCH); put(67, 28, O.BENCH); put(68, 24, O.ZB_BRAZIER); put(68, 28, O.BED);
  // 甲坊：爐、砧、黑甲架
  put(73, 25, O.FURNACE); put(74, 26, O.ANVIL); put(78, 25, O.ZB_ARMOR); put(79, 25, O.ZB_ARMOR); put(79, 27, O.RACK); put(79, 26, O.BED); put(73, 28, O.ZB_BRAZIER);
  // 客店：客房（北半，通鋪）、堂屋
  for (const x of [35, 38, 40, 42]) put(x, 41, O.BED); put(34, 45, O.BED); put(40, 45, O.TABLE); put(39, 45, O.CHAIR); put(41, 45, O.CHAIR); put(43, 46, O.ZB_BRAZIER); put(43, 42, O.ZB_BRAZIER);
  // 天星分號
  put(47, 45, O.SHELF); put(50, 45, O.BED); put(50, 42, O.SHELF); put(50, 41, O.ZB_BRAZIER); cont(47, 41, O.CHEST, 2, Z.zb_b_star);
  // 民居
  put(34, 53, O.BED); put(36, 53, O.BED); put(37, 51, O.ZB_BRAZIER);
  put(45, 53, O.BED); put(42, 53, O.ZB_BRAZIER);
  put(61, 44, O.BED); put(64, 44, O.ZB_BRAZIER);
  put(72, 44, O.BED); put(69, 44, O.BED); put(69, 42, O.ZB_BRAZIER);
  // 破曉分營
  put(75, 55, O.BED); put(76, 55, O.BED); put(79, 53, O.TABLE); put(79, 55, O.ZB_BRAZIER); put(75, 52, O.RACK);
  // 義莊：一排薄棺、燭台
  for (const [x, y] of [[89, 46], [89, 47], [94, 45], [94, 46], [94, 47]]) put(x, y, O.ZX_COFFIN); put(89, 43, O.BED); put(92, 47, O.CANDLE); put(94, 43, O.ZB_BRAZIER);
  // 街口的火盆、掃到路邊的雪堆、告示
  for (const [x, y] of [[53, 32], [59, 32], [53, 38], [59, 38], [54, 16], [58, 16], [54, 54], [58, 54], [33, 32], [33, 38], [79, 32], [79, 38], [44, 31], [62, 22]]) put(x, y, O.ZB_BRAZIER);
  for (let y = 15; y <= 55; y++) for (const x of [54, 58]) if (!OB[K(x, y)] && !ROAD[K(x, y)] && ZN[K(x, y)] < 0 && h2(x, y, 3563) < .45) put(x, y, O.ZB_SNOWPILE, (x + y) % 3);
  for (let x = 33; x <= 79; x++) for (const y of [33, 37]) if (!OB[K(x, y)] && !ROAD[K(x, y)] && ZN[K(x, y)] < 0 && h2(x, y, 3564) < .4) put(x, y, O.ZB_SNOWPILE, (x + y) % 3);
  put(28, 33, O.ZB_BOARD); put(59, 15, O.ZB_BOARD);
  // 城外的路：西口雪道（一路小烽燧）、往兩座烽燧、南門外、東邊封路、義莊的岔路
  rect(0, 34, 29, 36, road); rect(83, 34, 104, 36, road); rect(55, 59, 57, 66, road);
  rect(15, 14, 15, 33, road); rect(97, 14, 97, 33, road); rect(91, 37, 91, 41, road);
  for (const [x, y] of ZB_SIGNALS) put(x, y, O.ZB_SIGNAL, 0);
  wide(105, 35, O.ZB_BLOCK); put(105, 34, O.FENCE); put(106, 34, O.FENCE); put(105, 36, O.FENCE); put(106, 36, O.FENCE);
  sign(103, 33, '「往冰牆東關・寒淵」\n路封了。\n—— 玄武軍');
  sign(4, 33, `「西口雪道」\n東：鎮北城（玄武軍治所）\n西：回單狐（約 ${ZB.hours} 小時）\n—— 玄武軍`);
  sign(58, 60, '「牆根雪原」\n夜裡聽見小孩哭，別去找。\n—— 鎮北城南門');
  // 烽燧：方台、女牆、烽火盆、柴堆
  for (const s of ['w', 'e']) {
    const [px, py] = ZB_POTS[s], x0 = px - 3, x1 = px + 3, y0 = py - 2, y1 = py + 4;
    rect(x0, y0, x1, y1, (x, y) => { gset(x, y, G.ZB_PLAT); if (x === x0 || x === x1 || y === y0 || y === y1) { if (y === y1 && x === px) return; put(x, y, O.ZB_PARA, (x === x0 || x === x1) && (y === y0 || y === y1) ? 2 : x === x0 || x === x1 ? 1 : 0); } });
    put(px, py, O.ZB_FPOT, 0); put(px - 2, py - 1, O.FIREWOOD); put(px + 2, py - 1, O.FIREWOOD); put(s === 'w' ? x0 + 1 : x1 - 1, py + 2, O.BED); put(s === 'w' ? x1 - 1 : x0 + 1, py + 3, O.ZB_FLAG);
  }
  // 牆根雪原：取水的冰窟窿
  rect(38, 67, 50, 73, (x, y) => { if (((x - 44) / 6) ** 2 + ((y - 70) / 3) ** 2 < 1) gset(x, y, G.DH_ICE); });
  put(44, 70, O.ZB_ICEHOLE); rect(44, 67, 56, 67, road); rect(56, 66, 56, 67, road);
  // 植被：雲杉、禿樹、黑石；城、路、烽燧、義莊周圍空著
  const busy = (x, y) => (x >= 11 && x <= 84 && y >= 36 && y <= 60) || (x >= 28 && x <= 84 && y >= 5 && y <= 60) || (x >= 10 && x <= 20 && y >= 5 && y <= 15) || (x >= 92 && x <= 102 && y >= 5 && y <= 15) || (x >= 86 && x <= 97 && y >= 37 && y <= 50) || (x >= 36 && x <= 52 && y >= 65 && y <= 75);
  for (let y = 5; y < MH; y++) for (let x = 0; x < MW; x++) {
    const k = K(x, y), g = GR[k], r = h2(x, y, 3565); if (OB[k] || ROAD[k] || ZN[k] >= 0) continue;
    if (x < 2 || x > MW - 3 || y === MH - 1) { if (Math.abs(y - 35) > 1) put(x, y, r < .6 ? O.DH_SPRUCE : O.DH_BROCK, (r * 7 | 0) % (r < .6 ? 2 : 3)); continue; }
    if ((g !== G.DH_SNOW && g !== G.DH_SOIL) || busy(x, y)) continue;
    if (DIRS.some(([dx, dy]) => inb(x + dx, y + dy) && ROAD[K(x + dx, y + dy)])) continue;
    const wood = (y > 40 && (x < 26 || x > 86)) || (y > 72);
    if (wood) { if (r < .22) put(x, y, O.DH_SPRUCE, (r * 100 | 0) % 2); else if (r < .26) put(x, y, O.DH_BARE, (r * 100 | 0) % 2); }
    else if (r < .02) put(x, y, O.DH_SPRUCE, (r * 1000 | 0) % 2); else if (r < .035) put(x, y, O.DH_BARE, (r * 1000 | 0) % 2); else if (r < .05) put(x, y, O.DH_BROCK, (r * 1000 | 0) % 3);
  }
  const natural = (o) => o === O.DH_SPRUCE || o === O.DH_BARE || o === O.DH_BROCK;
  for (const l of ZB_LAIRS) { rect(l.x - 2, l.y - 2, l.x + 2, l.y + 2, (x, y) => { if (natural(OB[K(x, y)])) OB[K(x, y)] = 0; }); if (l.tr) put(...l.tr, O.TRACK); }
  for (const d of ZB_NPCS) for (const q of [d.pos].concat(d.sched.map(s => [s[1], s[2]]))) rect(q[0] - 1, q[1] - 1, q[0] + 1, q[1] + 1, (x, y) => { if (natural(OB[K(x, y)])) OB[K(x, y)] = 0; });
  exitPlace('zhenbei');
  placeNodes(ZB_ENTRY);
  ZB_KEY = ''; zbSync(1);
  LIGHTS.length = 0;
  for (let k = 0; k < MW * MH; k++) { const o = OB[k]; if (o && ODEF[o].l) LIGHTS.push({ x: k % MW, y: (k / MW) | 0, r: ODEF[o].l, o }); }
}
function zbSync(force) {
  if (!S || (!force && CUR_MAP !== 'zhenbei')) return;
  zbCartSync(); zbClueSync(); zbClerkSync(); zbGateSync();
  const q = S.zb && S.zb.q1; zbFires(q && q.st === 'on' ? Math.max(0, ...q.evs.filter(e => e.ans > 0 && S.t - e.t < 120).map(e => e.ans), 0) : 0);
}
function zhenbeiTick() {
  if (!S.shops.zb_jun) for (const id of ZB_SHOPS) { S.shops[id] = SHOPS[id].stock.map(([i, n]) => ({ id: i, n })); shopCash(id); }
  const st = zbS();
  zbGateSync(); zbWatchTick(); zbClerkSync();
  if (P.room <= S.t && countItem('zb_tiao')) takeItems('zb_tiao', countItem('zb_tiao'));
  // 擂鼓：21:00 暮鼓、05:00 晨鼓（一夜各一次）
  const n = zbNight(), h = hour();
  if (h === ZB.shut[0] && st.drum !== n) { st.drum = n; log('鼓樓上擂起暮鼓，咚——咚——咚。城門關了，宵禁。', 'sys'); }
  if (h === ZB.shut[1] && st.drum !== -n - 2) { st.drum = -n - 2; log('晨鼓響了。城門開了，巡夜兵回營。', 'sys'); }
}
{ const MS0 = mapStepped; mapStepped = function () { const r = MS0(); if (zbHere() && !S.over && !P._away) zbCartStep(); return r; }; }

/* ---------- 畫面特效：巡夜兵的燈籠、澡堂的熱氣、牆頭的霧、烽燧上看見的動靜、出兵、糧車、山揮的風 ---------- */
const ZB_TMP = [];
function zbFx(now, x0, y0, x1, y1, na, post) {
  const at = (tx, ty) => [tx * 16 - camx, ty * 16 - camy];
  if (!post) {
    // 澡堂的熱氣
    const smoke = (tx, ty, a) => { for (let i = 0; i < 4; i++) { const t = (now / 1800 + i / 4 + tx * .13) % 1, sx = tx * 16 + 16 - camx + Math.sin(t * 6 + i) * 4, sy = ty * 16 - 4 - camy - t * 30; if (sy < -20 || sy > VH || sx < -20 || sx > VW + 20) continue; vg.fillStyle = `rgba(240,244,248,${(a * (1 - t)).toFixed(3)})`; vg.beginPath(); vg.arc(sx, sy, 3 + t * 6, 0, 7); vg.fill(); } };
    if (x0 <= 70 && x1 >= 60 && y0 <= 29 && y1 >= 23) { smoke(61, 25, .35); smoke(65, 25, .35); }
    // 拉著的糧車：跟在你後面一格
    const q2 = S.zb && S.zb.q2;
    if (q2 && q2.st === 'pull' && OBJSPR[O.ZB_GCART]) { const tr = ZB_TRAIL || [P.x - 1, P.y], [sx, sy] = at(tr[0], tr[1]); vg.drawImage(OBJSPR[O.ZB_GCART].v[0][0], sx - 8, sy + OBJSPR[O.ZB_GCART].oy); }
    // 巡夜兵的燈籠
    if (na > .2) for (const e of S.ents) {
      if (e.dead || e.k !== 'npc' || e.st === 's' || !DEF[e.def].lantern || e.x < x0 - 4 || e.x > x1 + 4 || e.y < y0 - 4 || e.y > y1 + 4) continue;
      const [ax, ay] = rpos(e, now); LIGHTS.push({ x: ax, y: ay, r: 3.2, o: 0 }); ZB_TMP.push([Math.round(ax * 16 + 12 - camx), Math.round(ay * 16 + 6 - camy)]);
    }
    return;
  }
  LIGHTS.splice(LIGHTS.length - ZB_TMP.length, ZB_TMP.length);
  for (const [sx, sy] of ZB_TMP) { R(vg, 'rgba(255,220,140,.9)', sx, sy, 2, 3); R(vg, OUT, sx, sy - 1, 2, 1); }
  ZB_TMP.length = 0;
  // 牆外的霧：牆頂那一排上飄著
  if (y0 <= 2) for (let i = 0; i < 10; i++) { const t = (now / 9000 + i / 10) % 1, sx = ((i * 97 + t * 400) % (VW + 200)) - 100, sy = -camy + 2 + Math.sin(t * 6 + i) * 4; vg.fillStyle = `rgba(220,228,236,${(.18 + na * .12).toFixed(3)})`; vg.beginPath(); vg.ellipse(sx, sy, 40, 10, 0, 0, 7); vg.fill(); }
  // 山揮醒著：身邊颳風
  for (const e of S.ents) if (e.k === 'mon' && !e.dead && e.mon === 'zb_shanhui' && e.aw && e.x >= x0 - 6 && e.x <= x1 + 6 && e.y >= y0 - 6 && e.y <= y1 + 6) {
    for (let i = 0; i < 14; i++) { const t = (now / 500 + i / 14) % 1, [ex, ey] = at(e.x, e.y), sx = ex - 90 + t * 200 + (i * 37) % 40, sy = ey - 60 + (i * 53) % 130; R(vg, `rgba(240,246,250,${(.5 * (1 - t)).toFixed(2)})`, sx, sy, 10 + (i % 3) * 4, 1); }
  }
  // 守烽燧：看見的動靜
  const q = S.zb && S.zb.q1;
  if (q && q.st === 'on') for (const ev of q.evs) {
    if (S.t < ev.t || (ev.ans !== -1 && S.t - ev.t > 30) || ev.ans === -2) continue;
    const [tx, ty] = zbWPos(q, ev.k), [sx, sy] = at(tx, ty), f = ((now / 300) | 0) % 2;
    if (sx < -60 || sx > VW + 60 || sy < -60 || sy > VH + 60) continue;
    if (ev.k === 'lost') { R(vg, OUT, sx + 6, sy + 4, 4, 10); R(vg, '#4a4a52', sx + 7, sy + 5, 2, 8); R(vg, '#f2b04a', sx + 10, sy + 1 - f, 2, 3); R(vg, 'rgba(255,200,120,.35)', sx + 6, sy - 3, 10, 10); }
    else if (ev.k === 'wolf') for (let i = 0; i < 5; i++) { const wx = sx + i * 9 - ((now / 120) % 4), wy = sy + (i % 2) * 5; R(vg, '#3a3c44', wx, wy, 7, 3); R(vg, '#3a3c44', wx + 5, wy - 2, 3, 3); R(vg, '#f2d040', wx + 7, wy - 1, 1, 1); }
    else if (ev.k === 'shadow') for (let i = 0; i < 3; i++) { const yy = sy + ((now / 60 + i * 20) % 28); vg.fillStyle = 'rgba(70,76,90,.75)'; vg.beginPath(); vg.ellipse(sx + i * 12, yy, 3, 7, 0, 0, 7); vg.fill(); }
    else if (ev.k === 'deer') { R(vg, '#5a4030', sx, sy + 4, 9, 4); R(vg, '#5a4030', sx + 8, sy, 2, 5); R(vg, '#3a2a20', sx + 7, sy - 3, 5, 1); R(vg, '#5a4030', sx + 1, sy + 8, 1, 3); R(vg, '#5a4030', sx + 7, sy + 8, 1, 3); }
    else if (ev.k === 'wind' && ev.ans === -1) for (let i = 0; i < 24; i++) { const t = (now / 700 + i / 24) % 1; R(vg, 'rgba(240,246,250,.6)', ((i * 71 + t * VW) % VW), (i * 43) % VH, 14, 1); }
  }
  // 出兵：一串火把從城門跑向那裡
  if (ZB_SORTIE) {
    const t = (performance.now() - ZB_SORTIE.t0) / 7000; if (t > 1) ZB_SORTIE = null;
    else { const [fx, fy] = ZB_SORTIE.from, [tx, ty] = ZB_SORTIE.to; for (let i = 0; i < 5; i++) { const u = clamp(t * 1.4 - i * .06, 0, 1), [sx, sy] = at(fx + (tx - fx) * u, fy + (ty - fy) * u); R(vg, OUT, sx + 6, sy + 2, 4, 12); R(vg, '#1e1e26', sx + 7, sy + 3, 2, 10); R(vg, '#f2b04a', sx + 9, sy - 1 - ((now / 150 + i) % 2), 2, 3); } }
  }
}

/* ---------- 圖 ---------- */
const ZB_EXITS = [{ to: 'danhu', x: 0, y: 35, hours: ZB.hours }];
MAPS.zhenbei = {
  out: 1, name: '鎮北城', region: 'beishan', wx: 'zhenbei', entry: ZB_ENTRY,
  desc: `單狐往東，沿著冰牆走雪道，約 ${ZB.hours} 小時到鎮北城，玄武軍的治所。路上只有一座座小烽燧。城裡照規矩過日子：鼓響宵禁，軍糧憑牌。`,
  dawn: '晨鼓響了，城門吱呀一聲開了。巡夜兵提著燈籠回營，烽燧上的火熄了。',
  areas: ZB_AREAS, lairs: ZB_LAIRS, layout: ZB_LAYOUT, exits: ZB_EXITS,
  marks: [['鼓樓', 56, 33]],
  spec: ['zb_coat', 'zb_bolt', 'zb_yao', 'zb_yan', 'zb_li', 'zb_zhuan', 'zb_jiu'],
  get cold() { return P && inTown(P.x, P.y) ? ZB.coldIn : ZB.cold; },
  town: { id: 'zhenbei', name: '鎮北城', rect: ZB_RECT, ext: ZB_EXT, gates: ZB_GATES.n.concat(ZB_GATES.s, ZB_GATES.w, ZB_GATES.e), jail: { pos: ZB_JAIL, b: 'zb_jail', evid: ZB_EVID }, inn: ZB_INN, label: [56, 30], where: zbWhere },
  ground: zbGround, fx: zbFx, tick: zhenbeiTick, build: buildZhenbei,
  init() {
    for (const k in CONT_INIT) { const c = CONT_INIT[k]; S.cont[k] = { items: c.items.map(([id, n]) => ({ id, n: Array.isArray(n) ? ri(n[0], n[1]) : n })), lock: c.lock, lock0: c.lock, z: c.z, free: c.free || 0, holy: c.holy || 0, evid: c.evid || 0 }; }
    zbS(); for (const d of ZB_NPCS) { const e = mkNpc(d); S.ents.push(e); refreshBag(e); }
    zhenbeiTick(); ZB_KEY = ''; zbSync(); beastInit();
  }
};
TW_NAME.zhenbei = '鎮北城';
// 城況（律法的治安、守備讀 twNow）：鎮北城不進灰窯原的城況日結，只給一份起手值
{ const tw0 = twS; twS = function () {
  const W = tw0();
  if (!W.zhenbei) { W.zhenbei = { P: 45, O: 85, T: 500, Gnom: 3, Geff: 3, F: 0, debt: 0, rescueCd: 0, taxCut: 0, news: [], lv: '' }; W.zhenbei.lv = twLv(W.zhenbei); }
  return W;
}; }
// 大地圖：民居不一間一間標名字
{ const bm0 = bigMapURL; bigMapURL = function () {
  const hid = ZB_BLD.filter(b => b.house), n0 = hid.map(b => b.n);
  if (mapId() === 'zhenbei') hid.forEach(b => { b.n = ''; });
  try { return bm0(); } finally { hid.forEach((b, i) => { b.n = n0[i]; }); }
}; }

/* ---------- 玄武軍的聲望卡（fac_more.js） ---------- */
facOpen('xuanwu', { name: '玄武軍', col: '#587888', emblem: [ZB_EMB, ZB_EMB_PAL],
  perks: [[10, 'dogtag', '入籍：糧牌與腰牌', '到鎮北城配給所找軍需官入籍：糧牌每天領一份平價軍糧；腰牌進內城、宵禁時街上不攔、城門關了走側門。'],
    [20, 'zb_nu', '牆弩與烽火藥', '軍需處肯賣牆弩、牆弩矢、烽火藥。'],
    [30, 'zb_ling', '上牆頭', '將軍給上牆令：上冰牆中關的牆頭，接牆頭夜巡；將軍教〈龜蛇勢〉。']],
  how: [['ui_quest', '守烽燧 報準 +1'], ['parcel', '押糧車 +3'], ['ui_rumor', '查偷糧 +4'], ['ui_quest', '牆頭夜巡 +3']] });

/* ---------- 單狐：往東的雪道（包一層，不改 map_danhu.js） ---------- */
MAPS.danhu.exits.push({ to: 'zhenbei', x: MW - 1, y: 66, hours: ZB.hours });
{ const B0 = MAPS.danhu.build; MAPS.danhu.build = function () {
  B0();
  for (let x = 103; x < MW; x++) { const k = K(x, 66); OB[k] = 0; GR[k] = G.DH_PACK; ROAD[k] = 1; }
  for (let x = 104; x < MW; x++) for (const y of [65, 67]) { const k = K(x, y); if (OB[k] === O.DH_SPRUCE || OB[k] === O.DH_BROCK || OB[k] === O.DH_BARE) OB[k] = 0; }
  const s = K(106, 65); OB[s] = O.SIGN; SIGNS[s] = `「往鎮北城」\n東：沿冰牆的雪道，約 ${ZB.hours} 小時到鎮北城（玄武軍治所）。\n路上只有小烽燧，乾糧帶夠。\n—— 單狐驛`;
  exitPlace('danhu');
}; }

/* ---------- 說明頁 ---------- */
HELP_CAT['鎮北城'] = 4; HELP_LEAD['鎮北城'] = '北山的玄武軍城：單狐往東 6 小時。照規矩過日子：鼓響宵禁、軍糧憑牌；守烽燧看夜裡的動靜點火。';
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(); p.push(['鎮北城', kv([
    ['怎麼去', `單狐東邊（邊春村再往東）的雪道走到圖邊，約 ${ZB.hours} 小時`],
    ['冷', `野外每小時寒意 +${ZB.cold}（城裡 +${ZB.coldIn}）；屋裡挨著火盆每小時 ${ZB.brazier}；山揮醒著時身邊颳風，寒意再 +${ZB.wind}。澡堂泡半小時 ${ZB.bath.fee} 兩：寒意清光、疲累 −${ZB.bath.fat}`],
    ['宵禁', `${hhmm(ZB.shut[0] * 60)} 擂鼓關城門、宵禁，${hhmm(ZB.shut[1] * 60)} 開。宵禁時在街上被巡夜兵看見，照律法盤查「犯夜」；身上有腰牌、或客店訂了房（住店憑條）的不攔。城門關了：有腰牌走側門，沒有就等天亮`],
    ['暖市', '東大街北邊：裘衣鋪、湯鋪、炭行與攤子；擂鼓宵禁前收市'],
    ['配給', `有糧牌每天到配給所領一份：${ZB.ration.fee} 兩，軍糧磚 2、凍梨 1。夜裡巷口的黑市販子賣軍需，貴；被醒著的兵看見照「私買軍需」辦，玄武軍聲望 −3`],
    ['守烽燧', `找牆頭校尉（中關前場）接夜班：${hhmm(ZB.shut[0] * 60)} 起在烽燧上撞烽火盆，看三次動靜。迷路的人點一把（警）、狼群兩把（來敵）、翻牆的影子三把（破牆）、鹿和風雪不點。報對了城裡出兵、聲望 +1；報錯或過了 1.5 小時沒報 −2。天亮回報領 ${ZB.pay} 兩、每報對一次多 ${ZB.payOk} 兩`],
    ['差事', `押糧車（軍需官：西口雪道把陷住的車挖出來拉回配給所，${ZB.cart.pay} 兩、聲望 +${ZB.cart.rep}）；查偷糧（軍法官：三條線索、指認，對了 ${ZB.thief.pay} 兩、聲望 +${ZB.thief.rep}）；牆頭夜巡（聲望 30＋上牆令：三個瞭望口，照實回報；報了冰部的探子，冰部記仇）；破曉什長託你打山揮（破曉 +2，玄武 −1）`],
    ['玄武軍', '聲望 10：入籍（糧牌、腰牌）；20：軍需處賣牆弩、牆弩矢、烽火藥；30：上牆令，將軍教〈龜蛇勢〉（守勢＋回咬）'],
    ['敵人', '窫窳（雪原東南，很強，哭聲像嬰兒）、山揮（東邊，會扔石頭、一笑就颳風）、霧影（夜裡中關前場，從牆外來）、逃兵、雪狼（夜裡）'],
    ['特產', '玄武軍衣、牆弩矢、烽火藥、黑石硯、凍梨、軍糧磚、鎮北燒刀子']])]);
  return p;
}; }
