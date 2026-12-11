'use strict';
/* V2-IC 鎮西北郊：鎮西城北門出去一個時辰的戶外圖（MW×MH）。一條南北向的土路貫穿全圖，由南往北：
 * 枯柳村（路東：八間土屋、一排枯柳、曬穀場與石磨、雜糧攤、借宿；東邊乾裂的田，村民白天下田、傍晚回屋）、
 * 鹽井村（路西：鹽井的井架與轆轤、滷水池、一排熬鹽的大鍋、粗鹽堆；粗鹽三兩是全區最低、借宿、幫忙熬鹽換工錢）、
 * 北坡劫道口（路穿過兩道土坡；東坡的瞭望點有人影與破旗，走過三成被伏擊，巡路的白虎兵在附近時不伏擊）、
 * 遠征軍舊營（東北角：塌掉的營柵、鏽兵器架、半埋的軍旗、枯井、營碑記一條見聞、披甲的遺骸翻得到軍牌）、
 * 北口關（北緣：封死的關門與牆、兩個守關的白虎兵，只能看與問一句）。
 * 照舊版：js/region_zz.js 的 ZZ-14、17、18、28、31（攤的貨與價、借宿 5 兩、劫道口 0.3、看營柱的見聞、土裡的軍牌）、敵人 zz_bandit／zz_toad。
 * 敵人代號由 V2-IB 登記；不在時退回第二版的劫匪（bandit）與沼蛭（leech），這張圖單獨也能跑。
 * 路上的事（本區的表）：每天清晨可能有兩個窮奇嘍囉在路上攔路（劫匪攔路），或瘴蟾爬到路邊（異獸蹤跡）。
 * 存檔 S.xb = { ruin {格: 1} 翻過的遺骸, boil 最後一次幫忙熬鹽的日子, pass 人在劫道口裡（已擲過）}，舊存檔沒有就補。
 * 測試鉤：window.XIBEI_FORCE（數字＝伏擊那一擲的骰值，< 0.3 就伏擊）。 */
const XB = { amb: 0.3, ambR: 12, lodge: 5, boil: { mins: 120, pay: 6, fat: 4, from: 6, to: 16 }, hours: 1 };
const XB_ENTRY = [56, 78];
function xbSt() { if (!S.xb) S.xb = {}; return Object.assign(S.xb, Object.assign({ ruin: {}, boil: -1, pass: 0 }, S.xb)); }
// 敵人：鎮西的代號（V2-IB）在就用，不在就用第二版現有的
const xbFoe = (k) => (k === 'bandit' ? (FOE.zz_bandit ? 'zz_bandit' : 'bandit') : (FOE.zz_toad ? 'zz_toad' : 'leech'));
const xbThreat = (m) => { if (!THREAT[m]) THREAT[m] = THREAT.bandit; };   // 嘍囉察覺你時喊的話（beast.js）

const XB_AREAS = [
  ['北口關', 56, 7, 20, 6, { nocamp: '關前不讓人紮營，守關的兵會來趕。' }],
  ['北坡劫道口', 56, 19, 18, 9, { nocamp: '坡上有人盯著，躺下來等於送上門。' }],
  ['遠征軍舊營', 94, 18, 13, 10],
  ['鹽井村', 32, 41, 19, 11],
  ['枯柳村', 76, 64, 17, 14],
  ['乾田', 100, 62, 10, 17],
  ['北郊荒地', 56, 40, 60, 45]
];
// 獸跡：兩處泥塘邊的瘴蟾（代號跟著 xbFoe 走）
const XB_LAIRS = [{ x: 12, y: 66, max: 2, label: '蟾跡', rad: 3, tr: [15, 63] }, { x: 90, y: 40, max: 1, label: '蟾跡', rad: 3, tr: [93, 38] }];
for (const l of XB_LAIRS) Object.defineProperty(l, 'm', { get: () => xbFoe('toad'), enumerable: true });
const XB_LAYOUT = { 北口關: [], 北坡劫道口: [[O.GN_FE, 1]], 遠征軍舊營: [], 鹽井村: [], 枯柳村: [], 乾田: [], 北郊荒地: [[O.GN_ZX, 1]] };   // 舊版 ZZ-28 的粗鐵

/* ---------- 位置 ---------- */
const XB_PANS = [26, 28, 30, 32, 34, 36, 38].map(x => [x, 42]);
const XB_LOOKOUT_AT = [63, 15];
const XB_AMB_AT = [[62, 17], [64, 17], [66, 17]];   // 嘍囉從瞭望台下衝出來的地方
const xbInPass = (x, y) => y >= 12 && y <= 25 && Math.abs(x - xbRoadX(y)) <= 2;
// 土屋：外框 x, y, w, h；門開在南牆中間（一個門洞，沒有門板）
const XB_HOUSES = {
  A: [62, 51, 7, 6], B: [71, 51, 7, 6], C: [80, 51, 7, 6], D: [62, 66, 7, 6], E: [71, 66, 7, 6], F: [80, 66, 7, 6], G: [62, 73, 6, 5], H: [70, 73, 6, 5],
  S1: [16, 30, 7, 6], S2: [16, 38, 7, 6], S3: [16, 46, 7, 6], K: [61, 6, 8, 6]
};
const xbIn = (h, dx, dy) => [XB_HOUSES[h][0] + dx, XB_HOUSES[h][1] + dy];   // 屋裡第幾格（1 起算）

/* ---------- 人 ---------- */
const XB_NPCS = (function () {
  const nm = NPC_GEN.nameOf, fl = NPC_GEN.folkLines;
  const folk = (id, role, job, sex, temper, o) => Object.assign({ id, n: nm(id, job, sex, o.look.kid), role, job: o.look.kid ? 'kid' : job, temper, map: 'xibei' }, o, { lines: o.lines || fl(o.look.kid ? null : job, temper) });   // 第 36 批：各人自己的話（人設在 xsb_talk.js），不再接通用句
  const SOLDIER = (skin, o) => Object.assign({ head: 'helmet', hair: '#333', body: 'armor', cloth: '#d8d4c8', skin }, o);   // 白虎軍：白號衣
  const farm = (cloth, hair, skin, o) => Object.assign({ head: 'hat', hair, skin, body: 'tunic', cloth, hat: '#b89a5c', pants: '#4a4034' }, o);
  const salt = (cloth, hair, skin, o) => Object.assign({ head: 'short', hair, skin, body: 'tunic', cloth, pants: '#4a4440', mask: 1 }, o);   // 鹽井村的人用麻布蒙著口鼻
  const P = (lvl, per, o) => Object.assign({ lvl, per }, o);
  const field = (home, f, r) => [[5, ...home, 1], [7, 78, 62, 3], [8, ...f, r], [17, 76, 61, 3], [19, ...home, 1]];   // 先到曬穀場再下田（路太遠，人找不到路）
  return [
    // 枯柳村
    folk('xb_grain', '柳下雜糧攤', 'trader', 'm', 'stingy', P(2, 4, { look: farm('#7a5a3a', '#6a6050', 2, { head: 'beard' }), shop: 'xb_grain', pos: [64, 59], bed: xbIn('E', 1, 1), sleep: [20, 5], sched: [[5, ...xbIn('E', 3, 2), 1], [6, 64, 59, 0], [18, ...xbIn('E', 3, 2), 1]],
      lines: ['粟、豆、乾菜，就這些。田裂成那樣，能收這些算老天開眼。', '要柴、火折也有。往北去的人都在我這兒買。', '倉官收一斗二十文，城裡賣三十。十文去哪了？', '常倉官說我斗小。我斗小，他秤大。', '旱麥一斗十八文。等開秤，再漲兩文。', '芮家媳婦的通鋪，被子是乾的，我作保。'],
      warm: ['給你多一把豆。一把，算我的。', '旱麥我給你留了半斗。半斗。', '今年的帳跟你說實話：賠了兩成。'] })),
    folk('xb_wife', '村婦', 'herb', 'f', 'mild', P(2, 4, { look: { head: 'bun', hair: '#3a3028', skin: 1, body: 'dress', cloth: '#7a6a52' }, lodge: XB.lodge, pos: xbIn('C', 3, 2), bed: xbIn('C', 5, 1), sleep: [21, 5], sched: [[5, ...xbIn('C', 3, 2), 1], [7, 72, 61, 3], [16, ...xbIn('C', 3, 2), 1]],
      lines: ['借宿五兩，通鋪，被子是乾的。', '柳樹是那年大旱死的，砍了怕不吉利，就這麼留著。', '爹在鹽井熬了一輩子。一輩子。', '雨會來的。會來的。', '閔家的斗，你別跟他計較。他也難。', '水缸見底了。見底了。'],
      warm: ['你睡靠灶那邊，暖。暖。', '給你煮了麥飯，趁熱。趁熱。', '你的被子我曬過了，曬過了。'] })),
    folk('xb_f1', '種田的', 'herb', 'm', 'frank', P(3, 3, { look: farm('#6a5a3a', '#3a3028', 2), pos: xbIn('A', 3, 2), bed: xbIn('A', 1, 1), sleep: [21, 5], sched: field(xbIn('A', 3, 2), [98, 54], 3),
      lines: ['井水都拿去熬鹽了，田裡一滴也沒有。', '北坡那邊別一個人走，坡上有人看著。', '古馱隊一天抽四十擔水。四十擔！', '穀雨不雨，今年又白種。', '朱苗罵官，我罵鹽。罵完一起喝。', '一畝地交三斗租，收不到五斗。'],
      warm: ['你見著古馱隊，替我罵一句。', '田邊的沙瓜熟了，摘一個去。', '坐田埂上，我跟你算算這一年。'] })),
    folk('xb_f2', '種田的', 'herb', 'f', 'quiet', P(2, 3, { look: farm('#5a6a4a', '#2a2420', 1, { head: 'bun', body: 'dress' }), pos: xbIn('B', 3, 2), bed: xbIn('B', 1, 1), sleep: [21, 5], sched: field(xbIn('B', 3, 2), [102, 64], 3),
      lines: ['挖開一尺都是乾的。', '孩子他爹去鹽井做工了，一天六兩。', '錨子三天沒回家。', '許栗說他手又裂了。', '豆子點了。出不出，看天。', '鹽井的錢比田裡多。命比田裡短。'],
      warm: ['你見著錨子，叫他回來吃飯。', '這把豆，你拿著。', '坐。我不太會說話。'] })),
    folk('xb_f3', '種田的', 'herb', 'm', 'hot', P(3, 3, { look: farm('#7a6a4a', '#4a4038', 3), pos: xbIn('D', 3, 2), bed: xbIn('D', 1, 1), sleep: [21, 5], sched: field(xbIn('D', 3, 2), [97, 71], 3),
      lines: ['窮奇寨上月又下來搶糧，白虎軍來了也只是看看。', '這田再不下雨，明年全村都得去鹽井。', '康秉信說巡過了？巡過了糧怎麼沒了？', '交租交給白虎，搶糧的是窮奇，我們算什麼？', '卜克勤那張臉，看了就來氣。'],
      warm: ['你肯聽我罵，我請你吃瓜。', '北坡那條路，我告訴你怎麼繞。'] })),
    folk('xb_old', '老漢', 'drifter', 'm', 'quiet', P(2, 3, { look: { head: 'bald', hair: '#c8c4b8', skin: 2, body: 'tunic', cloth: '#6a6252', pants: '#4a4440' }, pos: [77, 61], bed: xbIn('F', 1, 1), sleep: [20, 6], sched: [[6, ...xbIn('F', 3, 2), 1], [8, 77, 61, 1], [12, 60, 63, 2], [15, 77, 61, 1], [18, ...xbIn('F', 3, 2), 1]],
      lines: ['我年輕的時候，北口關還開著，駝隊一天過好幾撥。', '東北那片空地，是當年遠征軍紮營的地方。回來的人不多。', '那年……我哥也在營裡。', '芮牛跟我同年，他熬鹽，我種地。都熬到頭了。', '那年雨水多……算了，不說了。', '那年北口關一開，駝鈴響到半夜。'],
      warm: ['坐。那年的事，跟你說一段。', '我哥叫萬阿去。你記著。', '你說話的樣子，像他。'] })),
    folk('xb_kid1', '孩子', 'herb', 'm', 'muddle', P(1, 1, { look: { head: 'short', hair: '#3a2a22', skin: 1, body: 'kid', cloth: '#8a6a3f', kid: 1 }, pos: [74, 62], bed: xbIn('B', 5, 1), sleep: [20, 7], lively: 1,
      sched: [[7, 74, 62, 4], [12, 61, 66, 2], [15, 80, 61, 3], [18, ...xbIn('B', 3, 2), 1]],
      lines: ['我在田埂上抓到一隻蟾！', '柳樹底下有螞蟻搬家，要下雨了吧？', '祈雨那天我要敲鑼！', '芮嬸的麥飯最香。'] })),
    folk('xb_kid2', '孩子', 'herb', 'f', 'timid', P(1, 1, { look: { head: 'long', hair: '#2a2622', skin: 0, body: 'kid', cloth: '#6a7a5a', kid: 1 }, pos: [70, 63], bed: xbIn('D', 5, 1), sleep: [20, 7], lively: 1,
      sched: [[7, 70, 63, 3], [11, 76, 60, 3], [17, ...xbIn('D', 3, 2), 1]],
      lines: ['我、我不敢去北坡。', '朱伯伯又在罵人了。', '鹽井那邊好鹹，眼睛會疼。', '下雨的話，我要在院子裡轉圈。'] })),
    // 鹽井村
    folk('xb_salt', '鹽頭', 'trader', 'm', 'frank', P(4, 5, { look: salt('#6a6a5a', '#3a3028', 2, { head: 'beard' }), shop: 'xb_salt', pos: [50, 41], bed: xbIn('S1', 1, 1), sleep: [21, 5], sched: [[5, ...xbIn('S1', 3, 2), 1], [6, 50, 41, 0], [19, ...xbIn('S1', 3, 2), 1]],
      lines: ['粗鹽三兩，全鎮西找不到更便宜的。', '缺人手。想賺幾兩，就來鍋邊添柴、攪滷。', '說話悶？蒙著口，鹽氣嗆肺。', '陸楠說我抽他的水？他的瓜也得鹹著吃！', '芮老爹熬的鹽，白得像雪。我學了十年。', '鹽比金子實在。金子不能吃。'],
      warm: ['你攪過滷，算鹽井的人了。', '這包細鹽送你，城裡賣十文。', '開秤那天來，我請你喝酒。'] })),
    folk('xb_w1', '鹽工', 'miner', 'm', 'quiet', P(3, 3, { look: salt('#5a5248', '#2a2420', 1), pos: [27, 43], bed: xbIn('S2', 1, 1), sleep: [21, 5], sched: [[5, ...xbIn('S2', 3, 2), 1], [6, 27, 43, 1], [12, 31, 37, 1], [13, 33, 43, 1], [18, ...xbIn('S2', 3, 2), 1]],
      lines: ['一鍋滷熬六個時辰，才刮得下一層鹽。', '火不能斷，斷了鍋底就結死。', '柚子在田裡。我在鍋邊。', '一天六兩。夠了。'],
      warm: ['替我跟柚子說，今晚回。', '你手穩，攪滷合適。'] })),
    folk('xb_w2', '鹽工', 'miner', 'f', 'timid', P(2, 3, { look: salt('#6a5a4a', '#3a3028', 0, { head: 'bun' }), pos: [37, 43], bed: xbIn('S2', 5, 1), sleep: [21, 5], sched: [[5, ...xbIn('S2', 3, 2), 1], [6, 37, 43, 1], [18, ...xbIn('S2', 3, 2), 1]],
      lines: ['手上的口子，泡過滷水就不會好了。', '白天鍋邊熱，晚上又冷得要命。', '我、我替卓嫂帶過話，錨哥說今晚回。', '古頭兒人好，就是嗓門大。'],
      warm: ['你、你的手也裂了？抹點豬油。', '謝謝你上回幫我攪滷。'] })),
    folk('xb_saltold', '老鹽戶', 'miner', 'm', 'mild', P(2, 4, { look: salt('#5a5a52', '#c8c4b8', 2, { head: 'bald' }), lodge: XB.lodge, pos: [30, 37], bed: xbIn('S3', 5, 1), sleep: [20, 5], sched: [[5, ...xbIn('S3', 3, 2), 1], [6, 30, 37, 1], [17, ...xbIn('S3', 3, 2), 1]],
      lines: ['鹽戶的通鋪，五兩一晚。', '這口井打了三代人，越打越深，滷越來越淡。', '我爺爺那代，一丈見滷。我這代，九丈。', '孫子芮儉在破曉營。一年一封信。', '芙兒是好媳婦。可惜嫁到鹽井來。', '萬阿來那老頭，天天坐我井邊。'],
      warm: ['你攪過滷？手給我看看。', '這是我爺爺留的鹽勺。你摸摸。', '孫子的信，你幫我念念？'] })),
    // 北口關：守關兩名（站崗）；巡路的白虎兵兩名（白天沿路往南走到枯柳村再回來，夜裡睡關房）
    folk('xb_g1', '守關兵', 'soldier', 'm', 'alert', P(9, 5, { look: SOLDIER(0), pos: [54, 6], sched: [[0, 54, 6, 0]], brave: 1, north: 1,
      lines: ['北邊不通。關門封了，軍令下來之前誰也別想過。'] })),
    folk('xb_g2', '守關兵', 'soldier', 'm', 'quiet', P(9, 5, { look: SOLDIER(2), pos: [58, 6], sched: [[0, 58, 6, 0]], brave: 1, north: 1,
      lines: ['看什麼看？玄武那邊的人就在牆後頭，誰也不讓誰。'] })),
    folk('xb_p1', '巡路的白虎兵', 'soldier', 'm', 'frank', P(8, 5, { look: SOLDIER(1), bed: xbIn('K', 1, 1), pos: xbIn('K', 3, 2), sleep: [20, 6], brave: 1, patrol: 1,
      sched: [[6, 56, 9, 1], [7, 55, 22, 1], [8, 55, 38, 1], [9, 55, 54, 1], [10, 55, 68, 1], [11, 55, 52, 1], [12, 55, 36, 1], [13, 55, 22, 1], [14, 55, 10, 1], [15, 55, 24, 1], [16, 55, 42, 1], [17, 55, 58, 1], [18, 55, 40, 1], [19, 55, 22, 1]],
      lines: ['一天巡兩趟，北口關到枯柳村。我們在，坡上的人不敢下來。', '朱苗又罵我了吧？罵吧，罵完糧還是交。', '北郊的瓜，比城裡甜。'] })),
    folk('xb_p2', '巡路的白虎兵', 'soldier', 'm', 'alert', P(8, 5, { look: SOLDIER(3), bed: xbIn('K', 6, 1), pos: xbIn('K', 4, 2), sleep: [20, 6], brave: 1, patrol: 1,
      sched: [[6, 57, 9, 1], [7, 57, 22, 1], [8, 57, 38, 1], [9, 57, 54, 1], [10, 57, 68, 1], [11, 57, 52, 1], [12, 57, 36, 1], [13, 57, 22, 1], [14, 57, 10, 1], [15, 57, 24, 1], [16, 57, 42, 1], [17, 57, 58, 1], [18, 57, 40, 1], [19, 57, 22, 1]],
      lines: ['窮奇嘍囉？抓了也是放，上頭不讓追上山。', '別在北坡下停腳。', '鹽車過了沒？數清楚幾輛。'] }))
  ];
})();
for (const d of XB_NPCS) { DEF[d.id] = d; AFF_GIFT[d.id] = GIFT_JOB[d.job] || GIFT_JOB.drifter; }

/* ---------- 攤（舊版 ZZ-17 柳下小攤、ZZ-18 井邊鹽攤的貨與價；乾菜是第二版加的醃菜、野菜） ---------- */
SHOPS.xb_grain = { n: '柳下雜糧攤', stock: [['bread', 6, 3], ['food_yan', 4, 3], ['ye_cai', 5, 1], ['wood', 8, 1], ['tinder', 3, 2]].filter(r => ITEMS[r[0]]) };
SHOPS.xb_salt = { n: '井邊鹽攤', stock: [['salt', 6, 3], ['mask', 3, 8]].filter(r => ITEMS[r[0]]) };   // 蒙面巾由 V2-IB 加；不在就只賣鹽
Object.assign(SHOP_CASH, { xb_grain: 60, xb_salt: 60 });

/* ---------- 頭上按鈕：幫忙熬鹽（鹽頭）、問北邊（守關兵） ---------- */
Object.assign(HB, { xb_boil: ['salt', '熬鹽'], xb_north: ['ui_rumor', '問北邊'] });
function xbBoilWhy() {
  const h = hour(), B = XB.boil;
  if (h < B.from || h >= B.to) return '鍋子快封火了，明天一早再來';
  if (xbSt().boil === day()) return '今天的工做過了';
  return '';
}
function xbBoil(e, go) {
  if (S.over || S.arrest) return;
  const why = xbBoilWhy(); if (why) return log(why + '。', 'bad');
  const B = XB.boil;
  if (!go) return actRing(B.mins, '熬鹽', () => xbBoil(e, 1));
  if (!passTime(B.mins, { fat: B.fat })) { if (!S.over && !S.arrest) log('你被打斷了，這趟工沒做完，鹽頭不給錢。', 'bad'); return; }
  xbSt().boil = day(); P.gold += B.pay;
  log(`你在鍋邊添了 2 小時的柴、攪了 2 小時的滷，眼睛被白汽燻得直流淚。鹽頭數了 ${B.pay} 兩給你。`, 'good');
  if (e && !e.dead) say(e, '手腳挺俐落。明天還來？');
  UI.refresh();
}
{ const to0 = talkOpts;
  talkOpts = function (e, sub, atk) {
    const o = to0(e, sub, atk); if (sub || e.k !== 'npc' || e.st === 's') return o;
    const d = DEF[e.def], i0 = o.findIndex(x => x.act === 'gift' || x.act === 'crime'), at = i0 < 0 ? o.length : i0;
    if (e.def === 'xb_salt') { const w = xbBoilWhy(); o.splice(at, 0, { act: 'xb_boil', label: '幫忙熬鹽', extra: w || `${XB.boil.mins / 60} 小時・工錢 ${XB.boil.pay} 兩`, dis: !!w }); }
    if (d.north) o.splice(at, 0, { act: 'xb_north', label: '問北邊', extra: '北口關' });
    return o;
  };
}
{ const ip0 = interactPanel; interactPanel = function (e, line) {
  ip0(e, line); if (!HEAD || HEAD.e !== e || !HEAD.on) return;
  if (e.def === 'xb_salt') HEAD.on.xb_boil = function () { xbBoil(e); if (HEAD === this) this.line = lastLog(); };
  if (DEF[e.def].north) HEAD.on.xb_north = function () { this.line = '「北邊？白虎旗跟玄武旗插在同一道關上，兩邊的兵各守半邊門洞，誰也不讓誰過。軍令沒下來，這門不開。」'; };
}; }

/* ---------- 物件的用法 ---------- */
const xbHint = (act, st, t, off) => ({ how: '撞上去', act, t: t || '', st: st || '', off: !!off });
if (!SHL_LORE.CODEX.c_zz_camp) SHL_LORE.CODEX.c_zz_camp = { cat: '地理', title: '遠征軍舊營', text: '鎮西城北郊的空地，當年西征的大軍在這裡紮過營。營柱拔了，洞還在。枯柳村的老人說那一年出去的人很多，回來的只夠坐滿一張桌。沒回來的，軍牌有的還埋在營地的土裡。' };
const XB_STELE_T = '營碑\n\n「西征第二營駐此。」\n下面一排排刻著人名，風沙磨得只剩一半認得出來。最後一行刻的是日子，日子後面什麼也沒寫。';
Object.assign(ODEF[O.XB_STELE], {
  use() { const C = SHL_LORE.CODEX.c_zz_camp, cx = S.codex || (S.codex = []), fresh = !cx.includes('c_zz_camp'); if (fresh) cx.push('c_zz_camp');
    UI.info('營碑', XB_STELE_T + (fresh ? `\n\n【見聞・${C.title}】${C.text}` : '')); },
  hint() { return xbHint('看營碑', S.codex && S.codex.includes('c_zz_camp') ? '' : '記一條見聞'); }
});
// 披甲的遺骸：照南荒的翻找（半個時辰、一塊軍牌、四分之一的機會多一把舊兵器，翻過就沒了）
Object.assign(ODEF[O.XB_REMAINS], {
  use(x, y, k) {
    if (xbSt().ruin[k]) return UI.info('披甲的遺骸', '甲片翻開過了，骨頭散在一邊。身上沒有別的東西了。');
    if (dangerNear()) return log('附近有敵人，沒辦法專心。', 'bad');
    actRing(30, '翻找遺骸', () => {
      if (!passTime(30, {})) { if (!S.over) log('你被打斷了。', 'bad'); return; }
      xbSt().ruin[k] = 1; mapSet(k, O.XB_REMAINS, 1); addItem('dogtag', 1); const got = ['軍牌'];
      if (rnd() < .25) { const pool = EQ_TIER.white.concat(EQ_TIER.blue).filter(id => ITEMS[id].t === 'weapon'), w = pick(pool.length ? pool : EQ_TIER.white); addItem(w, 1); got.push(ITEMS[w].n); }
      log(`你掀開鏽死的甲片，摸到了${got.join('、')}。`, 'good'); UI.float(x, y, got.join('・'), '#e8c890'); UI.refresh();
    });
  },
  hint(k) { const done = S.xb && S.xb.ruin[k]; return xbHint('翻找', done ? '翻過了' : '', '半小時', done); }
});
// 還沒翻過的遺骸：跟採集點一樣閃星、描黃邊
{ const CG0 = canGather; canGather = function (k) { if (OB[k] === O.XB_REMAINS && CUR_MAP === 'xibei') return !(S.xb && S.xb.ruin[k]); return CG0(k); }; }
Object.assign(ODEF[O.XB_GATE], { use() { UI.info('封死的關門', '大門用木板橫著釘死，外頭再箍了三道鐵條。門縫裡看得到另一邊插著黑旗。\n守關的兵瞪了你一眼：「北邊不通。」'); }, hint() { return xbHint('看關門', '北邊不通', '', true); } });
Object.assign(ODEF[O.XB_WELLFRAME], { use() { UI.info('鹽井', '井架上的轆轤吱吱地響，一桶桶灰白的滷水拉上來，倒進旁邊的池子。往井裡看，深得看不到底，一股鹹味衝上來。'); }, hint() { return xbHint('看'); } });
Object.assign(ODEF[O.XB_PAN], { use() { const h = hour(); UI.info('熬鹽的大鍋', h >= 6 && h < 18 ? '鍋裡的滷水滾著，白汽一陣一陣往上冒，鍋邊結了一圈白鹽。找鹽頭能幫忙熬鹽換工錢。' : '灶口封了，鍋裡剩一層白濁的滷，明天天亮再生火。'); }, hint() { return xbHint('看'); } });
Object.assign(ODEF[O.XB_STALL], { use(x, y) { const e = S.ents.find(q => !q.dead && q.k === 'npc' && DEF[q.def].shop && mdist(q, { x, y }) <= 3); if (e) UI.interact(e); else UI.info('村攤', '攤主不在。'); }, hint() { return xbHint('找攤主買賣'); } });
Object.assign(ODEF[O.XB_LOOKOUT], { use() { UI.info('瞭望台', S.ents.some(e => e.xbAmb && !e.dead) ? '台上空了，人全衝下去了。' : '台上站著兩三個人影，朝路上指指點點。旁邊插著一面黑底的破旗。'); }, hint() { return xbHint('看'); } });
// 沒有路的出口：鎮西城還沒做（V2-IA）時，南緣的路口只說路還沒通
const XB_EXIT = { to: 'zhenxi', x: 56, y: MH - 1, hours: XB.hours }, XB_EXITS = [XB_EXIT], XB_NOEXIT = [];
{ const EA0 = exitAsk; exitAsk = function (x, y) { if (mapId() === 'xibei' && !exitAt(x, y)) return UI.info('往鎮西城', '路還沒通。往南的土路到這裡就被沖斷了，前頭還在修。'); return EA0(x, y); }; }
{ const H0 = ODEF[O.EXIT].hint; ODEF[O.EXIT].hint = function (k, x, y) { if (mapId() === 'xibei' && !exitAt(x, y)) return { how: '走上去', act: '往鎮西城', t: '', st: '路還沒通', off: true }; return H0(k, x, y); }; }
// 鎮西城那邊沒有通回北郊的出口：到北門內（60,11）
{ const EG0 = exitGo; exitGo = function (e) {
  if (e !== XB_EXIT || (MAPS.zhenxi.exits || []).some(b => b.to === 'xibei')) return EG0(e);
  if (S.over || S.arrest) return;
  P._away = 1; passTime(e.hours * 60, { safe: 1 }); P._away = 0; if (S.over || S.arrest) return;
  gotoMap('zhenxi', 60, 11); log(`走了約 ${e.hours} 小時，到了${regionName(P.x, P.y)}。`, 'sys'); save();
}; }

/* ---------- 每步：北坡劫道口的伏擊 ---------- */
const xbPatrolNear = () => S.ents.some(e => !e.dead && e.k === 'npc' && DEF[e.def].patrol && e.st !== 's' && mdist(e, P) <= XB.ambR);
function xibeiTick(o) {
  if (S.over || S.arrest) return;
  const st = xbSt();
  if (!S.shops.xb_grain) for (const id of ['xb_grain', 'xb_salt']) { S.shops[id] = SHOPS[id].stock.map(([i, n]) => ({ id: i, n })); shopCash(id); }
  // 回到坡上、沒人看見的嘍囉：收掉（下次走過再擲）
  S.ents = S.ents.filter(e => !(e.xbAmb && !e.dead && !e.aw && mdist(e, { x: e.hx, y: e.hy }) <= 1 && !(mdist(e, P) < HIDE_R && los(e.x, e.y, P.x, P.y))));
  if (P._away || (o && o.sleep)) return;
  if (!xbInPass(P.x, P.y)) { st.pass = 0; return; }
  if (st.pass) return; st.pass = 1;
  if (S.ents.some(e => e.xbAmb && !e.dead)) return;
  const r = typeof window.XIBEI_FORCE === 'number' ? window.XIBEI_FORCE : rnd();
  if (r >= XB.amb * jiaoRisk()) return;   // 腳力 25 眼觀六路：被伏擊 −20%
  if (xbPatrolNear()) return log('坡上的人影動了一下，看見路上巡過來的白虎兵，又縮了回去。', 'sys');
  xbAmbush();
}
function xbAmbush() {
  const m = xbFoe('bandit'), n = rnd() < .5 ? 2 : 3; xbThreat(m);
  for (let i = 0; i < n; i++) {
    const [x, y] = XB_AMB_AT[i], e = spawnFoe(m, x, y); placeNear(e, x, y);
    e.hx = XB_LOOKOUT_AT[0]; e.hy = XB_LOOKOUT_AT[1] + 2; e.xbAmb = 1; e.camp = 1; alertFoe(e, false);
  }
  log('坡上一聲呼哨，窮奇嘍囉從瞭望台底下衝了下來！', 'bad'); UI.stopAuto();
}

/* ---------- 路上的事（本區的表：劫匪換成窮奇嘍囉、獸跡換成瘴蟾）：每天清晨擲一次 ---------- */
function xbRoadEvent(kind, y) {
  S.ents = S.ents.filter(e => !(e.xbEv && !e.dead && !e.aw));
  if (y === undefined) { for (let i = 0; i < 20; i++) { const yy = ri(28, 50); if (Math.abs(yy - P.y) > 10 || mapId() !== 'xibei') { y = yy; break; } } if (y === undefined) return null; }
  const x = xbRoadX(y), out = [];
  if (kind === 'rob') { const m = xbFoe('bandit'); xbThreat(m); for (const dx of [-1, 1]) out.push(spawnFoe(m, x + dx, y)); }
  else { const m = xbFoe('toad'); for (const dy of [0, 2]) out.push(spawnFoe(m, x + 3, y + dy)); }
  for (const e of out) { placeNear(e, e.x, e.y); e.hx = e.x; e.hy = e.y; e.xbEv = 1; e.camp = 1; }
  return out;
}
{ const BD0 = beastDawn; beastDawn = function () {
  BD0(); if (CUR_MAP !== 'xibei') return;
  const u = rnd(); if (u < .5) return;   // 自訂：一半的日子沒事；有事時六成攔路、四成瘴蟾
  xbRoadEvent(u < .8 ? 'rob' : 'toad');
}; }

/* ---------- 生成 ---------- */
function buildXibei() {
  GR = new Uint16Array(MW * MH).fill(G.STEPPE); OB = new Uint16Array(MW * MH); ROAD = new Uint8Array(MW * MH); ZN = new Int16Array(MW * MH).fill(-1); BIN = new Int16Array(MW * MH).fill(-1);
  const put = (x, y, o, v) => { if (!inb(x, y)) return; const k = K(x, y); OB[k] = o; if (v !== undefined) OVAR[k] = v; };
  const wide = (x, y, o, v) => { put(x, y, o, v); put(x + 1, y, O.WIDE); };
  const gset = (x, y, g) => { if (inb(x, y)) GR[K(x, y)] = g; };
  const rect = (x0, y0, x1, y1, fn) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inb(x, y)) fn(x, y); };
  const sign = (x, y, t) => { put(x, y, O.SIGN); SIGNS[K(x, y)] = t; };
  const blobAt = (cx, cy, rx, ry, x, y, sd) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + (vnoise(x / 3, y / 3, sd) - .5) * .6 < 1;
  // 北緣：山崖；關牆一道橫在路上
  rect(0, 0, MW - 1, 3, (x, y) => { gset(x, y, G.SCREE); put(x, y, O.CLIFF); });
  rect(0, 4, MW - 1, 5, (x, y) => { if (x < 30 || x > 82) { gset(x, y, G.SCREE); put(x, y, O.CLIFF); } });
  rect(30, 4, 82, 4, (x, y) => put(x, y, O.WALL_T));
  for (let i = 0; i < 3; i++) put(55 + i, 4, O.XB_GATE, i);
  // 兩道土坡
  rect(30, 8, 80, 30, (x, y) => { if (xbHill(x + .5, y + .5) > 0) gset(x, y, G.XBSLOPE); });
  // 乾田：路東、村子東邊
  rect(91, 46, 108, 78, (x, y) => gset(x, y, G.XBCRACK));
  // 泥塘、滷水池
  for (const l of XB_LAIRS) rect(l.x - 5, l.y - 4, l.x + 5, l.y + 4, (x, y) => { if (blobAt(l.x + 1, l.y - 2, 3.2, 2.2, x, y, 690 + l.x)) gset(x, y, G.WATER); });
  rect(XB_BRINE[0], XB_BRINE[1], XB_BRINE[2], XB_BRINE[3], (x, y) => gset(x, y, G.WATER));
  // 村子、營地、關前：夯土
  rect(59, 49, 89, 78, (x, y) => { if (blobAt(74, 64, 16, 15, x, y, 691)) gset(x, y, G.TAMP); });
  rect(14, 28, 52, 52, (x, y) => { if (GR[K(x, y)] !== G.WATER && blobAt(33, 40, 19, 12, x, y, 692)) gset(x, y, G.TAMP); });
  rect(36, 5, 76, 9, (x, y) => { if (GR[K(x, y)] === G.STEPPE) gset(x, y, G.TAMP); });
  rect(84, 10, 104, 26, (x, y) => { if (blobAt(94, 18, 11, 9, x, y, 693)) gset(x, y, G.TAMP); });
  // 土路：三格寬，貫穿全圖；往舊營的岔路
  for (let y = 5; y < MH; y++) { const c = xbRoadX(y); for (let x = c - 1; x <= c + 1; x++) { gset(x, y, G.LOESS); ROAD[K(x, y)] = 1; } }
  for (let x = 58; x <= 93; x++) { gset(x, 31, G.LOESS); ROAD[K(x, 31)] = 1; }
  for (let y = 26; y <= 31; y++) { gset(93, y, G.LOESS); ROAD[K(93, y)] = 1; }
  for (let x = 58; x <= 64; x++) gset(x, 17, G.TAMP);   // 瞭望台下到路上的小徑
  // 土屋：土坯牆（WALL_S，art_xibei.js 換顏色）、夯土地、南牆中間一個門洞
  const house = (h) => { const [x, y, w, hh] = XB_HOUSES[h]; rect(x, y, x + w - 1, y + hh - 1, (a, b) => { gset(a, b, G.TAMP); put(a, b, a === x || a === x + w - 1 || b === y || b === y + hh - 1 ? O.WALL_S : 0); }); put(x + (w >> 1), y + hh - 1, 0); };
  for (const h in XB_HOUSES) house(h);
  const at = (h, dx, dy, o, v) => put(...xbIn(h, dx, dy), o, v);
  // 枯柳村：農家（床、桌凳、灶、水缸、米缸、農具）
  for (const h of ['A', 'B', 'D']) { at(h, 1, 1, O.BED); at(h, 2, 1, O.CRATE); at(h, 5, 2, O.STOVE); at(h, 5, 3, O.BARREL); at(h, 3, 1, O.TABLE); at(h, 4, 1, O.CHAIR); at(h, 1, 4, O.XB_TOOLS); }
  at('B', 5, 1, O.MAT); at('D', 5, 1, O.MAT); at('A', 5, 1, O.HAY, 1);   // 孩子睡草蓆
  // 借宿的通鋪：一排草蓆、灶、水缸、主人的床
  for (const dx of [1, 2, 3, 4]) at('C', dx, 4, O.MAT); at('C', 5, 1, O.BED); at('C', 1, 1, O.STOVE); at('C', 2, 1, O.BARREL); at('C', 1, 2, O.BENCH);
  // 雜糧攤主的家：糧袋、米缸、床、灶
  at('E', 1, 1, O.BED); at('E', 4, 1, O.CRATE); at('E', 5, 1, O.CRATE); at('E', 5, 2, O.HAY, 0); at('E', 1, 4, O.STOVE); at('E', 5, 4, O.BARREL);
  // 老漢的家：床、桌凳、灶、一張空椅子
  at('F', 1, 1, O.BED); at('F', 4, 1, O.TABLE); at('F', 5, 1, O.CHAIR); at('F', 1, 4, O.STOVE); at('F', 5, 4, O.BARREL); at('F', 3, 1, O.XB_TOOLS);
  // 空屋（人走了）：塌了的床、碎瓦；糧倉：空糧袋、草垛
  at('G', 1, 1, O.RUBBLE); at('G', 3, 1, O.BED); at('G', 4, 2, O.RUBBLE); at('H', 1, 1, O.HAY, 1); at('H', 2, 1, O.HAY, 0); at('H', 4, 1, O.CRATE); at('H', 4, 3, O.CRATE); at('H', 1, 3, O.XB_TOOLS);
  // 曬穀場：石磨、井、草垛、晾著的空篩子；雜糧攤
  put(76, 62, O.XB_MILL); put(69, 62, O.WELL); put(85, 60, O.HAY, 0); put(85, 63, O.HAY, 1); put(66, 60, O.HAY, 1);
  wide(62, 59, O.XB_STALL, 0);
  for (let y = 49; y <= 78; y += 3) if (y < 58 || y > 65) put(59, y, O.XB_WILLOW, y % 2);
  // 乾田：田埂、枯苗、稻草人
  for (let y = 46; y <= 78; y++) for (let x = 91; x <= 108; x++) {
    if ((y - 46) % 8 === 0) { gset(x, y, G.TAMP); continue; }
    if (x === 91) continue;
    if (h2(x, y, 694) < .22) put(x, y, O.XB_DRYCROP, (x + y) % 3);
  }
  put(100, 58, O.SCARECROW); put(96, 69, O.SCARECROW);
  // 鹽井村：井架與轆轤、滷水池、熬鹽的大鍋、柴堆、粗鹽堆、鹽攤
  wide(28, 34, O.XB_WELLFRAME);
  for (const [x, y] of XB_PANS) put(x, y, O.XB_PAN);
  for (const x of [27, 33, 39]) put(x, 45, O.XB_WOODPILE); put(25, 45, O.XB_WOODPILE);
  for (const [x, y, v] of [[42, 37, 0], [44, 37, 1], [42, 40, 1], [44, 40, 0], [43, 44, 0]]) put(x, y, O.XB_SALT, v);
  wide(48, 41, O.XB_STALL, 1);
  // 鹽戶的屋子：鹽頭（床、帳桌、鹽袋）、鹽工（兩張床、灶、鹽耙）、老鹽戶的通鋪
  at('S1', 1, 1, O.BED); at('S1', 3, 1, O.TABLE); at('S1', 4, 1, O.CHAIR); at('S1', 5, 1, O.CRATE); at('S1', 5, 2, O.CRATE); at('S1', 1, 4, O.STOVE); at('S1', 5, 4, O.BARREL);
  at('S2', 1, 1, O.BED); at('S2', 5, 1, O.BED); at('S2', 3, 1, O.STOVE); at('S2', 1, 4, O.XB_TOOLS); at('S2', 5, 4, O.BARREL);
  for (const dx of [1, 2, 3, 4]) at('S3', dx, 4, O.MAT); at('S3', 5, 1, O.BED); at('S3', 1, 1, O.STOVE); at('S3', 2, 1, O.BARREL);
  rect(7, 37, 15, 45, (x, y) => { put(x, y, 0); if (y >= 44 || x === 15) gset(x, y, G.TAMP); });   // 第 38 批 8C：S2 西邊待售的小屋（home_xishan.js，外框 x8–14、y38–43），S2、S3 中間那條巷往西接到它門口
  // 北口關：兩面軍旗、關房（三張床、桌、兵器架、水缸）
  put(53, 5, O.XB_ARMYFLAG, 0); put(59, 5, O.XB_ARMYFLAG, 1);
  at('K', 1, 1, O.BED); at('K', 6, 1, O.BED); at('K', 3, 1, O.BED); at('K', 6, 4, O.RACK); at('K', 1, 4, O.TABLE); at('K', 2, 4, O.CHAIR); at('K', 4, 1, O.BARREL);
  // 北坡劫道口：瞭望台、破旗；坡上的石頭與枯樹
  wide(...XB_LOOKOUT_AT, O.XB_LOOKOUT); put(XB_LOOKOUT_AT[0] + 2, XB_LOOKOUT_AT[1] - 1, O.XB_RAGFLAG);
  // 遠征軍舊營：塌掉的營柵（留出缺口）、鏽兵器架、半埋的軍旗、枯井、營碑、遺骸
  for (let x = 84; x <= 104; x++) for (const y of [10, 26]) { if (y === 26 && x >= 92 && x <= 94) continue; if (h2(x, y, 695) < .3) continue; put(x, y, O.XB_PALISADE, (h2(x, y, 696) * 3) | 0); }
  for (let y = 11; y <= 25; y++) for (const x of [84, 104]) { if (h2(x, y, 695) < .3) continue; put(x, y, O.XB_PALISADE, (h2(x, y, 696) * 3) | 0); }
  for (const [x, y] of [[88, 13], [89, 13], [101, 22]]) put(x, y, O.XB_RACK);
  put(90, 19, O.XB_FLAG, 0); put(99, 13, O.XB_FLAG, 1); put(96, 16, O.XB_DRYWELL); put(91, 24, O.XB_STELE); put(100, 18, O.TENT);
  for (const [x, y] of [[87, 18], [92, 12], [97, 21], [102, 14], [95, 23]]) put(x, y, O.XB_REMAINS, S && S.xb && S.xb.ruin[K(x, y)] ? 1 : 0);
  for (const [x, y] of [[89, 22], [98, 11], [103, 19]]) put(x, y, O.RUBBLE);
  // 路牌
  sign(53, 76, '「鎮西北郊」\n南：回鎮西城北門（約 1 小時）\n路東：枯柳村　路西往北：鹽井村\n再往北：北坡劫道口、北口關\n東北：遠征軍舊營\n—— 白虎軍');
  sign(60, 60, '「枯柳村」\n雜糧、借宿');
  sign(53, 40, '「鹽井村」\n粗鹽、借宿；鍋邊缺人手');
  sign(59, 30, '「往遠征軍舊營」');
  sign(53, 27, '「前有劫道，結伴而行」\n—— 白虎軍巡路');
  // 植被與石頭：坡上多石頭、荒地稀稀的枯樹與灌木；圖邊一圈擋住
  for (let y = 6; y < MH; y++) for (let x = 0; x < MW; x++) {
    const k = K(x, y), g = GR[k], r = h2(x, y, 697); if (OB[k] || ROAD[k]) continue;
    if (x < 2 || x > MW - 3 || y === MH - 1) { if (Math.abs(x - 56) > 2) put(x, y, r < .5 ? O.ROCK : O.DEADTREE); continue; }
    if (g === G.XBSLOPE) { if (r < .07 && Math.abs(y - 17) > 1 && !(x >= 61 && x <= 67 && y >= 14 && y <= 19)) put(x, y, r < .05 ? O.ROCK : O.DEADTREE); continue; }
    if (g !== G.STEPPE || Math.abs(x - xbRoadX(y)) <= 3) continue;
    if (r < .025) put(x, y, O.DEADTREE); else if (r < .045) put(x, y, O.BUSH); else if (r < .06) put(x, y, O.ROCK);
  }
  // 窩、人站的格子清空；獸跡
  for (const l of XB_LAIRS) { rect(l.x - 2, l.y - 2, l.x + 2, l.y + 2, (x, y) => { const k = K(x, y); if (OB[k] === O.ROCK || OB[k] === O.DEADTREE || OB[k] === O.BUSH) OB[k] = 0; }); put(...l.tr, O.TRACK); }
  for (const d of XB_NPCS) for (const p of [d.pos].concat(d.sched.map(s => [s[1], s[2]]))) { const k = K(p[0], p[1]); if (OB[k] && OB[k] !== O.MAT && OB[k] !== O.BED && !isWallObj(OB[k])) OB[k] = 0; }
  OB[K(XB_EXIT.x, XB_EXIT.y)] = O.EXIT; exitPlace('xibei');
  placeNodes(XB_ENTRY);
  LIGHTS.length = 0;
  for (let k = 0; k < MW * MH; k++) { const o = OB[k]; if (o && ODEF[o].l) LIGHTS.push({ x: k % MW, y: (k / MW) | 0, r: ODEF[o].l, o }); }
}

MAPS.xibei = {
  out: 1, name: '鎮西北郊', desc: '鎮西城北門外一條土路往北，路邊是乾裂的田和一排枯死的柳樹，再往北是兩道土坡夾著的劫道口。', entry: XB_ENTRY,
  dawn: '天亮了，鹽井村的鍋底生了火，白汽一縷一縷往上冒。',
  areas: XB_AREAS, lairs: XB_LAIRS, layout: XB_LAYOUT,
  get exits() { return typeof MAPS.zhenxi === 'object' ? XB_EXITS : XB_NOEXIT; },   // 鎮西城（V2-IA）還沒有時，南緣只是一個路還沒通的路口
  marks: [['瞭望點', XB_LOOKOUT_AT[0], XB_LOOKOUT_AT[1] - 2], ['往鎮西城', 56, 76]],
  ground: xbGround, fx: (...a) => xbFx(...a), tick: xibeiTick, build: buildXibei,
  init() {
    xbSt();
    for (const d of XB_NPCS) { const e = mkNpc(d); S.ents.push(e); refreshBag(e); }
    for (const id of ['xb_grain', 'xb_salt']) if (!S.shops[id]) { S.shops[id] = SHOPS[id].stock.map(([i, n]) => ({ id: i, n })); shopCash(id); }
    beastInit();
  }
};

/* ---------- 說明 ---------- */
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0();
  p.push(['鎮西北郊', kv([['怎麼去', `鎮西城北門出去，約 ${XB.hours} 小時。一條土路從南走到北口關`],
    ['枯柳村', `路東。柳下雜糧攤賣乾餅、醃菜、野菜、柴、火折；村婦那裡借宿 ${XB.lodge} 兩（通鋪）。村民白天下東邊的乾田，傍晚回屋`],
    ['鹽井村', `路西。井邊鹽攤的粗鹽 3 兩，全區最便宜；老鹽戶的通鋪 ${XB.lodge} 兩。找鹽頭「幫忙熬鹽」：${XB.boil.from}–${XB.boil.to} 點開工，${XB.boil.mins / 60} 小時，工錢 ${XB.boil.pay} 兩，一天一次`],
    ['北坡劫道口', `路從兩道土坡中間擠過去，東坡的瞭望台上有窮奇寨的人盯著。走進去三成會被伏擊（兩三個嘍囉從坡上衝下來）；巡路的白虎兵在 ${XB.ambR} 格內時他們不敢下來。白虎兵白天沿路巡兩趟`],
    ['遠征軍舊營', '東北角，從路上往東的岔路進去。看營碑記一條見聞；披甲的遺骸翻一具半小時，給軍牌、偶爾一把舊兵器，翻過就沒了'],
    ['北口關', '北緣的關門封死了。守關的兵只說北邊不通'],
    ['路上', '路上偶爾有窮奇嘍囉攔路，泥塘邊有瘴蟾的蟾跡']])]);
  return p;
}; }
HELP_CAT['鎮西北郊'] = 4;
