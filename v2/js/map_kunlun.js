'use strict';
/* V2-RD 西山深處・崑崙丘口（圖代號 kunlun，大區 kunlun）：鎮西北郊西緣的西山深處山徑走十個時辰，到這張圖的東緣。
 * 由東往西：朝聖路・崑崙段（插裂紋木杖的山路、兩個朝聖者）→ 破曉最前線（木柵、西面石壘、火盆、哨塔；書記帳、軍需帳、營房、伙房、鐵匠棚）
 * → 前線傷兵營（營南的大帳，成排擔架）→ 亡卒霧原（夜裡成排的亡卒照固定路線走；白天散著他們的遺物）→ 崑崙丘口（一道石門，門後霧更重）
 * → 血霧深處（越往西越濃，最西一堵走不進去的紅霧）。北邊高處是三危遠望（看得到三座針峰），南邊後坡是崑崙遺址（玉階、殘柱、半懂的碑）。
 * 招牌玩法「紅霧與亡卒」：
 *   1. 霧分四級（klMistLv：營裡火盆圈內 0；東邊 1、霧原 2、丘口一帶 3、血霧 4；遺址淡一級）。待在霧裡累積侵蝕（corruptAdd，現成的）：
 *      1 級 12 小時、2 級 5 小時、3 級 2 小時、4 級 40 分鐘 +1；驅霧香 4 小時內 ×0.25、濾霧面罩 ×0.5、紅霧潮來襲 ×1.5。4 級每步兩成半被霧逼退一格。
 *      畫面上霧越濃看得越近（art_kunlun.js klFx），左上狀態列有「紅霧」牌子。
 *   2. 亡卒：天黑後一列亡卒照 KL_ROUTE 在霧原上繞；不主動找人，擋了路、點著燈靠近、或在牠們旁邊撿牠們的遺物才打。
 *      白天霧原散著遺物（名牌、斷刃、家書，拿走三天後再冒出來）；名牌交給書記官，念出名字、籍貫記進名冊，給銀子、軍功、破曉聲望。
 *   3. 衝營：每三天黃昏（19 點）霧裡衝出兩隻紅霧妖、一隻合獸，打到營西門；23 點前打光算守住：軍功 +2、破曉 +2，三天內營裡的貨九折、兵說話客氣。
 *   4. 崑崙遺址的碑：「自東數之，卯時光落第五階」——卯時（5–7 點）撞自東數來第五階，拿一塊崑崙玉（一次）。
 * 軍功（S.kl.merit）：交名牌 +1、守營 +2、送藥 +1、幫傷兵營做工 +1；在軍需官那裡換驅霧香、軍糧、濾霧面罩。
 * 傷兵營接現成的行醫（guild_heal.js HEAL_SPOTS：懸壺社社徒以上能看診）；不是社徒也能「幫忙」（兩個時辰、6 兩、一天一次）、送金創藥類的藥來換錢與軍功。
 * 狀態 S.kl = { cor 累積的侵蝕（到 1 加一點）, ward 驅霧香到幾時, lv 現在這格幾級, rel {格: 再冒出來的時刻}, reln {格: 撿過幾次},
 *   roll [[名, 籍貫]] 名冊, merit 軍功, raid 衝營的日子（0＝沒有）, held 守住後優待到哪天, help 幫忙的日子, jade 碑謎解過, warned 丘口勸過的日子, dist 撿遺物驚動的時刻 }。
 * 測試鉤：window.KL_RAID（true＝今天就衝營）、window.KL_SHOVE（數字＝霧逼退那一擲）。 */
const KL = { hours: 10, lodge: 4, rate: [0, 720, 300, 120, 40], ward: 240, mask: 0.5, shove: 0.25, march: 6, raidEvery: 3, raidH: 19, raidEnd: 23, heldDays: 3,
  help: { mins: 120, pay: 6, from: 6, to: 18 }, tagPay: 8, medMul: 1.5, relicH: 72, gateLv: 50 };
const KL_ENTRY = [110, 44], KL_CAMP = [66, 20, 90, 40], KL_MED = [70, 45, 86, 55];
const KL_LVN = ['', '淡', '中', '濃', '血霧'];
function klSt() { if (!S.kl) S.kl = {}; return Object.assign(S.kl, Object.assign({ cor: 0, ward: 0, lv: 0, rel: {}, reln: {}, roll: [], merit: 0, raid: 0, held: -1, help: -1, jade: 0, warned: -1, dist: -99 }, S.kl)); }

/* ---------- 物品（特產：崑崙玉、玉屑、青鳥羽、霧晶、破曉軍糧、驅霧香；本地裝備：濾霧面罩；事：亡卒名牌、家書） ---------- */
Object.assign(SHL_DATA.ITEMS, {
  kl_jade: { name: '崑崙玉', g: '玉', reg: 'kl', wt: 1, stack: 5, type: 'goods', desc: '崑崙遺址玉階下的整塊白玉，溫的。' },
  kl_jadebit: { name: '玉屑', g: '屑', reg: 'kl', wt: 1, stack: 20, type: 'mat', desc: '倒塌的玉階碎下來的白玉屑。' },
  kl_feather: { name: '青鳥羽', g: '羽', reg: 'kl', wt: 0, stack: 5, type: 'goods', desc: '三危飛過的青鳥掉下的羽毛，青得發亮。' },
  kl_mistgem: { name: '霧晶', g: '晶', reg: 'kl', wt: 1, stack: 20, type: 'mat', desc: '濃霧裡結出的紅色結晶，摸起來黏手。' }
});
Object.assign(SHL_DATA.ITEM_CLASS, { kl_jadebit: 'ore', kl_mistgem: 'ore' });
SHL_DATA.BASES.kl_mask = { name: '濾霧面罩', slot: 'head', g: '罩', ic: 'kl_mask', ac: 'light', wt: 1, armor: 1, val: 40, plain: true, reg: 'kl', desc: '兩層麻布夾著木炭與艾絨的面罩。戴著時紅霧的侵蝕累積減半。' };
Object.assign(ITEMS, {
  kl_jade: { n: '崑崙玉', t: 'goods', v: 120, w: 1, ic: 'kl_jade', desc: '崑崙遺址玉階下的整塊白玉，摸著是溫的。只有崑崙有。' },
  kl_jadebit: { n: '玉屑', t: 'material', v: 9, w: 1, ic: 'kl_jadebit', desc: '倒塌的玉階碎下來的白玉屑。遠處的玉匠肯收。' },
  kl_feather: { n: '青鳥羽', t: 'goods', v: 80, w: 0, ic: 'kl_feather', desc: '三危山上飛過的青鳥掉下的羽，青得發亮。沒有人敢拾，也沒有人捨得賣。' },
  kl_mistgem: { n: '霧晶', t: 'material', v: 14, w: 1, ic: 'kl_mistgem', desc: '濃霧裡結出的紅色結晶。破曉的軍需官收來磨粉做驅霧香。' },
  kl_ration: { n: '破曉軍糧', t: 'food', v: 6, w: 1, sat: 45, fat: -5, ic: 'kl_ration', desc: '炒米、肉乾、一塊鹽磚，用油紙包成一包。前線一人一天一包。' },
  kl_incense: { n: '驅霧香', t: 'drug', v: 12, w: 0, ic: 'kl_incense', desc: '霧晶粉和艾絨搓的線香。點著別在衣領上，4 小時內紅霧的侵蝕累積只剩兩成五。' },
  kl_mask: { n: '濾霧面罩', t: 'gear', v: 40, w: 1, ic: 'kl_mask', slot: 'head', armor: 1, ac: 'light', desc: '兩層麻布夾著木炭與艾絨。戴著時紅霧的侵蝕累積減半。' },
  kl_tag: { n: '亡卒名牌', t: 'quest', v: 0, w: 0, ic: 'kl_tag', desc: '霧原上撿到的木名牌，正面刻名字，背面刻籍貫。交給最前線的書記官記進名冊。' },
  kl_letter: { n: '沒寄出的家書', t: 'quest', v: 0, w: 0, ic: 'kl_letter', desc: '油紙包著的信，封口寫著收信人在鎮西城、灰窯鎮或單狐。字被霧泡得發紅。' }
});

/* ---------- 敵人（強度在瘴澤 25–40、南荒 45–50 之上） ---------- */
Object.assign(SHL_DATA.ENEMIES, {
  kl_dead: { name: '亡卒', g: '亡', lv: 70, hp: 90, dmg: [11, 14], heavy: [24, 30], spd: 9, armor: 8, pat: ['atk', 'guard', 'charge', 'atk', 'corrupt'], drop: ['kl_tag', 0.5] },
  kl_tulou: { name: '土螻', g: '螻', lv: 60, hp: 80, dmg: [10, 14], heavy: [22, 28], spd: 10, armor: 5, beast: true, pat: ['atk', 'charge', 'bleed', 'atk'], skin: [2, 3], meat: [2, 3] },
  kl_qinyuan: { name: '欽原', g: '欽', lv: 55, hp: 38, dmg: [8, 12], spd: 16, armor: 0, beast: true, pat: ['poison', 'atk', 'poison', 'bleed'], skin: [0, 0], meat: [0, 0], extra: 'vine_du' },
  kl_chimera: { name: '合獸', g: '合', lv: 65, hp: 95, dmg: [11, 15], heavy: [24, 30], spd: 11, armor: 4, beast: true, rare: true, pat: ['atk', 'bleed', 'charge', 'atk', 'guard'], skin: [2, 3], meat: [1, 2] }
});
Object.assign(THREAT, { kl_dead: ['……歸……期……', '（甲片喀喀作響）', '……名……冊……'] });

/* ---------- 地點、天候、窩、採集 ---------- */
const KL_AREAS = [
  ['破曉最前線', 78, 30, 13, 11, { wood: '少' }],
  ['前線傷兵營', 78, 50, 10, 6, { nocamp: '帳裡躺滿了傷兵，沒你的位子。' }],
  ['崑崙丘口', 36, 21, 8, 9],
  ['三危遠望', 58, 9, 11, 6],
  ['崑崙遺址', 40, 68, 15, 9],
  ['朝聖路・崑崙段', 102, 40, 12, 20],
  ['血霧深處', 12, 40, 15, 42, { nocamp: '紅霧裡躺下去，就醒不過來了。' }],
  ['亡卒霧原', 48, 44, 17, 16, { nocamp: '夜裡有隊伍從這裡走過。這裡不能睡。' }],
  ['西山深處', 56, 40, 56, 40]
];
for (const a of KL_AREAS) AREA_ID[a[0]] = 'kunlun';
Object.assign(SHL_DATA.WILDS, { kunlun: { risk: '極高', wood: '少', scene: '灰褐的碎石坡，紅霧貼著地流。', points: [], wxOverride: { from: ['clear', 'overcast'], to: 'fog', p: 0.6 } } });
const KL_LAIRS = [
  { x: 50, y: 26, m: 'kl_tulou', max: 2, label: '土螻蹄印', rad: 4, tr: [51, 25] },
  { x: 34, y: 66, m: 'kl_qinyuan', max: 2, label: '欽原', rad: 5, tr: [35, 65] },
  { x: 28, y: 48, m: 'kl_chimera', max: 1, label: '合獸爪印', rad: 4, tr: [29, 47] },
  { x: 30, y: 36, m: 'wraith', max: 2, label: '紅霧妖', rad: 4, night: 1 }
];
Object.assign(GN, { [O.GN_KLJADE]: { item: 'kl_jadebit', kind: 'ore' }, [O.GN_KLGEM]: { item: 'kl_mistgem', kind: 'ore' }, [O.GN_KLFEATHER]: { item: 'kl_feather', kind: 'herb', when: { chance: 0.15 } } });
const KL_LAYOUT = { 破曉最前線: [], 前線傷兵營: [], 崑崙丘口: [], 三危遠望: [[O.GN_KLFEATHER, 1]], 崑崙遺址: [[O.GN_KLJADE, 3]], 朝聖路・崑崙段: [[O.GN_QX, 1]], 血霧深處: [[O.GN_KLGEM, 3]], 亡卒霧原: [[O.GN_KLGEM, 1]], 西山深處: [] };

/* ---------- 紅霧的濃淡（每格 0–4；最西一堵走不進去） ---------- */
const klWallX = (y) => 11 + 3 * vnoise(y / 7, 0, 2141);
const klInR = (r, x, y, m) => x >= r[0] - m && x <= r[2] + m && y >= r[1] - m && y <= r[3] + m;
function klMistF(x, y) {   // 連續的濃度（畫霧用；格子的級數取整）
  if (x < klWallX(y)) return 5;
  const wx = x + (vnoise(x / 6, y / 6, 2142) - .5) * 6;
  let f = wx < 66 ? 1 + (66 - wx) / 14 : Math.max(.5, 1 - (wx - 66) / 60);
  if (y > 58 && x > 24) f -= 1;   // 遺址在後坡，霧稍淡
  for (const r of [KL_CAMP, KL_MED]) { if (klInR(r, x, y, 0)) return 0; for (let m = 1; m <= 3; m++) if (klInR(r, x, y, m)) { f = Math.min(f, f * m / 4); break; } }   // 營裡點著驅霧的火盆
  return clamp(f, 0, 4.99);
}
const klMistLv = (x, y) => { const f = klMistF(x, y); return f >= 5 ? 5 : f < .5 ? 0 : clamp(Math.floor(f), 1, 4); };

/* ---------- 位置 ---------- */
const KL_ROUTE = [[38, 36], [50, 33], [60, 40], [56, 54], [44, 57], [35, 49]];   // 亡卒繞霧原的路線（順著走）
const KL_GATE = [32, 21];   // 丘口石門（門洞 y 20–22）
const KL_STEPS = [42, 41, 40, 39, 38, 37, 36].map(x => [x, 70]);   // 玉階：自東數來第一到第七階
const KL_STEP_OK = 4;   // 第五階
const KL_LITTERS = [];
for (const y of [47, 50, 53]) for (let x = 72; x <= 84; x += 2) KL_LITTERS.push([x, y]);
const KL_PAT = KL_LITTERS.filter(([x, y]) => y === 47 && x <= 78 || y === 50 && x >= 80);   // 行醫的病人躺的那幾張（其餘擔架上的傷兵畫在擔架上）

/* ---------- 人 ---------- */
const KL_NPCS = (function () {
  const nm = NPC_GEN.nameOf, fl = NPC_GEN.folkLines;
  const mk = (id, role, job, sex, temper, o) => Object.assign({ id, n: o.name || nm(id, job, sex), role, job, temper, map: 'kunlun', lvl: 8, per: 5 }, o, { lines: (o.lines || []).concat(o.folk ? fl(job, temper) : []) });
  // 破曉的兵：甲是拼湊的、各色（三國的舊甲）；多半纏著繃帶
  const SOL = (cloth, skin, o) => Object.assign({ head: 'helmet', hair: '#2a2420', skin, body: 'armor', cloth, pants: '#3a3430', hand: 'spear', beardStyle: 'stubble', klband: 1 }, o);
  const PIL = (cloth, hair, skin, o) => Object.assign({ head: 'hood', hair, skin, body: 'robe', cloth, trim: '#6a5a44', pants: '#4a4034', hand: 'staff' }, o);
  return [
    mk('kl_clerk', '書記官', 'scholar', 'm', 'quiet', { name: '侯窩頭', warm: ['你的名字我記在客那一頁。客那一頁，人少。', '今天點名，我多念了一個。念的是你。', '你哪天沒回來，歸期那欄我也給你空著。'], lookAsIs: 1, look: { head: 'cap', hat: '#3a3442', hair: '#4a4038', skin: 1, body: 'robe', cloth: '#5a5a62', trim: '#c8c0a8', hand: 'book', klband: 1 },
      pos: [71, 24], bed: [69, 23], sleep: [22, 5], sched: [[5, 71, 24, 0]], lvl: 4, clerk: 1,
      lines: ['名牌拿來。我念一個，記一個。', '三年前出去的，一個都沒回來。名冊還空著。', '我報到那天，伙房只剩窩頭。詹雲帆就這麼叫我到今天。', '名冊第四百一十二行，歸期那一欄，我空了三年。', '早上點名，我照念。沒人應的，我也照念。', '一塊名牌八兩。不是買名字，是給他回家的路費。', '那邊撿回來的字，十個有三個認不出。我照描。', '戴家娘子問過名冊。我說沒有。……我記性不好。'] }),
    mk('kl_qm', '軍需官', 'trader', 'm', 'stingy', { name: '滕驛路', warm: ['拿去。帳上我寫「霧吃了」。', '你那份軍糧，我多包了一塊鹽磚。別聲張。', '外人我不給。你不算外人了，也別到處說。'], lookAsIs: 1, look: SOL('#7a3a2e', 2, { head: 'beard', hair: '#3a3028', hand: 'abacus', klband: 0 }), shop: 'kl_quarter',
      pos: [79, 24], bed: [77, 23], sleep: [22, 5], sched: [[5, 79, 24, 0]], qm: 1,
      lines: ['驅霧香、軍糧，拿銀子換，有軍功的拿軍功換。', '面罩只發給弟兄。外人要，先替營裡出點力。', '香一支十二兩，不二價。……你身上那點霧，算了。', '驛路是我爹取的。他走了一輩子驛路，我走到這兒。', '詹雲帆一鍋下去半袋米。我跟他說過八回了。', '地瓜又來要藥。我哪來的藥？……櫃底那包給她。', '帳上欠的，死了也不銷。活著回來還。'] }),
    mk('kl_smith', '鐵匠', 'smith', 'm', 'frank', { name: '阮毛豆', warm: ['你那把我淬過了，這回燒到了白。', '拿來，不收錢。自己人的刃，我順手磨。', '你要是死在那邊，刀記得帶回來。我認得我的活。'], lookAsIs: 1, look: { head: 'bald', hair: '#2a2420', skin: 3, body: 'apron', cloth: '#5a4a3a', hand: 'hammer', blood: 1, klband: 1 }, shop: 'kl_smith',
      pos: [83, 35], bed: [86, 23], sleep: [21, 5], sched: [[5, 83, 35, 0]],
      lines: ['槍頭鈍了就拿來。霧裡的東西皮厚。', '這口砧是從渡陰關扛上來的，走了十天。', '報到那天我啃了一把毛豆。名字就這麼燒死了。', '霧裡回來的刀，刃口發紅。那是霧咬的，不是火。', '這事急不得，鐵還沒燒到發白。', '歐旗腿裡那片鐵，我想看看。咬得那麼深，是好鐵。', '炭又被伙房搬了半筐。詹雲帆，鍋比槍要緊？', '打一個槍頭三個時辰。用壞它，一下。'] }),
    mk('kl_cook', '伙房老兵', 'trader', 'm', 'mild', { name: '詹雲帆', warm: ['今天鍋底給你留著，最香那一勺。', '你報到那天吃的是什麼？往後我就這麼叫你。', '鍋還熱，人就還在。常回來看看鍋。'], lookAsIs: 1, look: { head: 'band', hat: '#8a6a3a', hair: '#8a847a', skin: 2, body: 'apron', cloth: '#6a5a44', hand: 'ladle', beardStyle: 'full' }, shop: 'kl_mess', lodge: KL.lodge,
      pos: [71, 34], bed: [87, 23], sleep: [21, 5], sched: [[5, 71, 34, 0]],
      lines: ['一天兩鍋，霧再濃也得開火。', '營房的通鋪，四兩一晚，有火盆。', '吃了沒？沒吃先吃，話等鍋開了再說。', '營裡的名字是我起的。報到那天吃什麼，就叫什麼。', '軍糧泡雪茶是窮吃法。窮也得吃熱的。', '姚戈從不下來吃飯。鍋裡我每天多留一碗。', '滕驛路那袋米，數得比名冊還細。', '山上有薲草，味道像蔥。下進湯裡，累的人能多站一班。'] }),
    mk('kl_medic', '醫官', 'doctor', 'f', 'frank', { name: '孔地瓜', warm: ['跟你說實話，昨天那個沒救回來。我笑不出來。', '你手穩。往後抬擔架，我先叫你。', '你要是倒下，我給你留最好的那張擔架。'], lookAsIs: 1, look: { head: 'bun', hair: '#2a2420', skin: 1, body: 'dress', cloth: '#d8d4c8', blood: 1 },
      pos: [78, 51], bed: [85, 54], sleep: [23, 5], sched: [[5, 78, 51, 1]], lvl: 6, medic: 1,
      lines: ['缺藥，缺人手。你要是閒著，就來幫忙。', '金創藥有多少我收多少。', '報到那天我在烤地瓜。名字就這麼爛在營裡了。', '腿還連著？恭喜，今天不用鋸。', '笑一個。營裡沒藥，笑話管夠。', '歐旗那片鐵我不敢取。取出來，血就止不住。', '崖蜜抹傷口，三危的老法子。比我的藥靈，別說出去。', '滕驛路說藥沒了。我說你躺下，我看你還剩幾兩。'] }),
    mk('kl_capt', '守丘口的校尉', 'soldier', 'm', 'alert', { name: '謝恪守', warm: ['你回來的時辰都對。我記下了。', '門那邊我進去過一回。往後別問。', '要進去，先跟我說一聲。我替你看著門。'], lookAsIs: 1, look: SOL('#3a5a7a', 2, { head: 'helmet', plume: 1, hand: 'saber', klband: 0, beardStyle: 'full' }),
      pos: [35, 22], sched: [[0, 35, 22, 0]], lvl: 12, brave: 1, capt: 1,
      lines: ['門那邊的霧，比這邊濃一倍。沒本事的別進去。', '我不攔你。我只是看著。', '營裡的人愛說笑。我不說。總要有人記得這不好笑。', '姚戈守門三年，沒換過崗。他自己不肯。', '嚴小路每天站在門前看。我讓他看。只准看。', '營規三條：不應名字，不碰遺物，不睡在霧裡。', '進門前算好時辰。晚回一刻，就當你沒回來。', '破曉的旗是我縫的。縫歪了，沒人敢說。'] }),
    mk('kl_gsol', '守門兵', 'soldier', 'm', 'quiet', { name: '姚戈', warm: ['你來了。……門那邊今天很安靜。安靜才怪。', '有一個腳步……跟我爹的一樣。……我沒跟人說過。', '換你聽一會兒。……我想坐一下。'], lookAsIs: 1, look: SOL('#6a6a3a', 0), pos: [35, 19], sched: [[0, 35, 19, 0]], lvl: 9, brave: 1, capt: 1,
      lines: ['……門裡頭，夜裡有腳步聲。整齊的。', '噓。……你聽。……沒了。', '今天走了三十一步。昨天三十。……又多一個。', '詹雲帆又留飯了？……我不餓。門不能空著。', '不是怕。是……總得有人聽著。', '他們走到門後就停。……像在等口令。', '校尉問我聽見什麼。我說……沒什麼。', '你走路聲音重。……門那邊也聽得見。'] }),
    mk('kl_tower', '哨兵', 'soldier', 'f', 'alert', { name: '祁儀', warm: ['上來看吧。站我左邊，別出聲。', '鑼響兩聲是衝營。三聲是……別問三聲。'], lookAsIs: 1, look: SOL('#7a3a2e', 1, { hand: 'bow' }), pos: [68, 36], sched: [[0, 68, 36, 0]], lvl: 9, brave: 1,
      lines: ['西邊霧一翻紅，我就敲鑼。', '看見霧裡有人走路，別喊。他們不是活人。', '西北，霧色正常。東邊，你擋著我了。', '鑼槌裂了一道。再敲十回，就斷。', '牛承業睡崗，我敲鑼。他說我嚇死他。死不了。'] }),
    mk('kl_sol1', '巡營的兵', 'soldier', 'm', 'frank', { name: '牛承業', warm: ['來，半塊乾糧。我今天賺得多。', '哪天我沒巡過來，就是賠了。別難過。'], lookAsIs: 1, look: SOL('#3a5a7a', 3, { blood: 1, build: 'tall' }), pos: [74, 30], bed: [85, 25], sleep: [22, 6],
      sched: [[6, 70, 30, 1], [9, 84, 31, 1], [12, 78, 38, 1], [15, 70, 30, 1], [18, 84, 31, 1]], lvl: 9, brave: 1,
      lines: ['在這裡守了一年，命還在，算我賺的。', '破曉的旗是三面舊旗縫的。誰也不問誰以前替誰打仗。', '今天是第三百八十一天。全是賺的。', '歐旗那條腿是我背回來的。他欠我命，我欠他酒。', '祁儀那鑼一敲，魂都飛了。飛了又回來，又賺一天。'] }),
    mk('kl_sol2', '纏著繃帶的兵', 'soldier', 'm', 'quiet', { name: '歐旗', warm: ['咬我的東西三個頭。一個咬腿，兩個在看。', '鐵取出來那天，我請你喝酒。'], lookAsIs: 1, look: SOL('#6a6a3a', 2, { head: 'wild', hand: 0 }), pos: [77, 33], bed: [86, 25], sleep: [21, 6], sched: [[6, 77, 33, 1]], lvl: 7,
      lines: ['腿裡還有一片鐵，醫官說等不疼了再取。', '夜裡別往霧原走。我那一隊就是這樣沒的。', '腿疼了。要起霧。', '那一隊九個人。回來一個半。半個是我。', '牛承業背我回來，路上一直在算賺了幾步。'] }),
    mk('kl_sol3', '站西門的兵', 'soldier', 'm', 'hot', { name: '鄒饅頭', lookAsIs: 1, look: SOL('#7a3a2e', 1, { head: 'band', hat: '#5a4a3a' }), pos: [67, 28], bed: [85, 23], sleep: [22, 6], sched: [[6, 67, 28, 0], [14, 80, 37, 1]], lvl: 8, brave: 1,
      warm: ['饅頭分你一半。別看，就一半。', '我娘的信你看得懂？……念給我聽，小聲點。'],
      lines: ['嘖，站西門的又是我。', '我娘寄來一封信，我不識字。三個月了還揣著。', '鍋巴那膽子，比饅頭還軟。', '那邊來的東西，打得死就不怕。打不死再說。', '報到那天伙房蒸饅頭。我吃了五個，就叫饅頭了。'] }),
    mk('kl_sol4', '新來的兵', 'soldier', 'm', 'timid', { name: '符鍋巴', lookAsIs: 1, look: SOL('#6a6a3a', 0, { build: 'thin', hand: 'spear' }), pos: [85, 31], bed: [87, 23], sleep: [21, 6], sched: [[6, 85, 31, 1], [13, 73, 36, 1]], lvl: 6,
      warm: ['你、你走在前頭的話，我跟得上。', '我昨晚守了一整夜。沒、沒哭。'],
      lines: ['那、那個……今晚是誰守夜？', '報到那天鍋都燒糊了，只剩鍋巴。', '饅頭哥說霧裡的不可怕。他、他騙人的吧？', '我才來四十天。四十天了，還活著。', '霧原那邊有人喊我。我、我沒應。'] }),
    mk('kl_pil1', '朝聖者', 'drifter', 'f', 'timid', { name: '戴安兒', warm: ['我叫戴安兒。三年沒人叫我名字了。', '我以前在鹽井村曬鹽。手到現在還是鹹的。', '等他……不等他的話，我不知道還能做什麼。'], look: PIL('#9a8a6a', '#5a5048', 1), pos: [100, 43], bed: [104, 47], sleep: [20, 6], sched: [[6, 100, 43, 2], [12, 95, 38, 2], [16, 100, 43, 2]], lvl: 2,
      lines: ['我男人三年前跟遠征軍走了。教裡的人說，裂口裡能見到他。', '我走了四十天。腳底的泡破了又長。', '有吃的嗎？一口就好。', '他叫守義。鄭守義。你聽過這個名字嗎？', '書記官說名冊上沒有他。他說得好快。', '嚴小路說門那邊有路。他走過嗎？', '營裡的兵都不看我。看了，就得跟我說話。', '我給他縫了一雙鞋。他腳大，鞋總是先破。'] }),
    mk('kl_pil2', '拄裂紋杖的朝聖者', 'drifter', 'm', 'smug', { name: '嚴小路', warm: ['其實我怕。怕的人才要往前走，不是嗎？', '你要是先進去了，回來跟我說是什麼樣子。'], look: PIL('#6a2a2a', '#2a2420', 2, { trim: '#3a1a1a', beardStyle: 'long' }), pos: [94, 36], bed: [103, 47], sleep: [21, 5], sched: [[5, 94, 36, 2]], lvl: 6,
      lines: ['進去看看吧。門那邊，才是真的天。', '你身上那點侵蝕，算什麼？裂口會給你更多。', '杖上的裂紋，是神裂開時落在人間的影子。', '戴姐在等人，我在等門開。不都是等嗎？', '校尉擋我，是怕我先看見，不是嗎？'] })
  ];
})();
for (const d of KL_NPCS) { DEF[d.id] = d; AFF_GIFT[d.id] = GIFT_JOB[d.job] || GIFT_JOB.drifter; }
const klWho = (id) => S.ents.find(e => e.def === id && !e.dead);

/* ---------- 店：軍需帳、鐵匠棚、伙房 ---------- */
const KL_MILONLY = ['kl_mask'];   // 只發給弟兄（在役，或破曉聲望 10 以上）
SHOPS.kl_quarter = { n: '最前線軍需帳', buys: ['ore'], only: ['kl_mistgem', 'kl_jadebit'], stock: [['kl_incense', 4, 12], ['kl_ration', 6, 6], ['kl_mask', 1, 40], ['pot_hp', 3, 8]].filter(r => ITEMS[r[0]]) };
SHOPS.kl_smith = { n: '鐵匠棚', buys: ['eq'], stock: [['spear', 1, 0], ['saber', 1, 0], ['helm', 1, 0], ['leather', 1, 0], ['buckler', 1, 0]].filter(r => ITEMS[r[0]]).map(r => [r[0], r[1], Math.round(ITEMS[r[0]].v * 1.3)]) };
SHOPS.kl_mess = { n: '伙房', stock: [['kl_ration', 8, 5], ['bread', 6, 2], ['wood', 6, 1]].filter(r => ITEMS[r[0]]) };
Object.assign(SHOP_CASH, { kl_quarter: 200, kl_smith: 150, kl_mess: 40 });
const KL_SHOPS = ['kl_quarter', 'kl_smith', 'kl_mess'];
const klHeld = () => !!(S && S.kl && S.kl.held >= day());
PRICE_MULTS.push((e, id) => (KL_SHOPS.includes(shopOf(e)) && klHeld() ? 0.9 : 1));
const klMilOk = () => (typeof dawnIn === 'function' && dawnIn()) || repOf('dawn') >= 10;
{ const B0 = buy; buy = function (e, i, n) {
  const sh = shopOf(e), s = sh === 'kl_quarter' && S.shops[sh] && S.shops[sh][i];
  if (s && KL_MILONLY.includes(s.id) && !klMilOk()) return '軍需官把面罩按住：「這是發給弟兄的。替營裡出點力，或拿軍功來換。」';
  return B0(e, i, n);
}; }

/* ---------- 頭上按鈕 ---------- */
Object.assign(HB, { kl_tags: ['ui_quest', '交名牌'], kl_merit: ['w_spear', '軍功'], kl_meds: ['pot_ft', '送藥'], kl_help: ['bedroll', '幫忙'], kl_ask: ['ui_rumor', '問'] });
const KL_TRADE = [['kl_incense', 2], ['kl_ration', 1], ['kl_mask', 6]];   // 軍功換：[物品, 幾點]
const klMedsHave = () => SICK_WOUND_MED.filter(id => countItem(id) > 0);
function klHelpWhy() { const h = hour(); if (h < KL.help.from || h >= KL.help.to) return '天黑了，帳裡只留守夜的'; if (klSt().help === day()) return '今天幫過了'; return ''; }
{ const to0 = talkOpts;
  talkOpts = function (e, sub, atk) {
    const o = to0(e, sub, atk); if (sub || e.k !== 'npc' || e.st === 's' || !DEF[e.def] || DEF[e.def].map !== 'kunlun') return o;
    const d = DEF[e.def], i0 = o.findIndex(x => x.act === 'gift' || x.act === 'crime'), at = i0 < 0 ? o.length : i0, add = (x) => o.splice(at, 0, x);
    if (d.clerk) { const n = countItem('kl_tag'); add({ act: 'kl_tags', label: '交名牌', extra: n ? `${n} 塊・一塊 ${KL.tagPay} 兩、軍功 +1` : '身上沒有名牌', dis: !n }); }
    if (d.qm) add({ act: 'kl_merit', label: '以軍功換', extra: `軍功 ${klSt().merit}` });
    if (d.medic) { const n = klMedsHave().reduce((s, id) => s + countItem(id), 0), w = klHelpWhy();
      add({ act: 'kl_meds', label: '送藥', extra: n ? `金創藥類 ${n} 份・照價一倍半、軍功 +1` : '身上沒有金創藥類的藥', dis: !n });
      add({ act: 'kl_help', label: '幫忙', extra: w || `${KL.help.mins / 60} 小時・${KL.help.pay} 兩、軍功 +1`, dis: !!w }); }
    if (d.capt || e.def === 'kl_pil2') add({ act: 'kl_ask', label: '問', extra: d.capt ? '門那邊' : '裂口' });
    return o;
  };
}
{ const ip0 = interactPanel; interactPanel = function (e, line) {
  ip0(e, line); if (!HEAD || HEAD.e !== e || !HEAD.on || !DEF[e.def] || DEF[e.def].map !== 'kunlun') return;
  HEAD.on.kl_tags = function () { this.line = klTurnIn(e); UI.refresh(); };
  HEAD.on.kl_merit = function () { klMeritMenu(e); };
  HEAD.on.kl_meds = function () { this.line = klGiveMeds(e); UI.refresh(); };
  HEAD.on.kl_help = function () { klHelp(e); if (HEAD === this) this.line = lastLog(); };
  HEAD.on.kl_ask = function () { this.line = e.def === 'kl_pil2' ? '「裂口在門那邊更深的地方。你去了就知道，霧不是敵人。」他的眼睛紅得發亮。' : klAdvice(); };
}; }
// 交名牌：書記官一個一個念出來，記進名冊
const KL_SUR = '張王李趙陳劉周吳鄭孫馬朱胡郭何高林羅梁宋唐許韓馮鄧曹彭曾蕭田董袁潘蔣蔡余杜葉程蘇魏呂丁任沈姚盧姜崔鍾譚陸汪范金石廖賈夏韋付方白鄒孟熊秦邱江尹薛閻段雷侯龍史陶黎賀顧毛郝龔邵萬錢嚴覃武戴莫孔向湯'.split('');
const KL_GIV = ['阿四', '大牛', '守義', '長順', '二狗', '文遠', '小滿', '鐵柱', '有福', '青山', '承志', '老七', '秋生', '永年', '得勝', '石頭', '三郎', '德海', '水生', '福來', '懷安', '春旺', '叔平', '敬之'];
const KL_HOME = ['灰窯鎮', '鎮西城', '渡陰關', '枯柳村', '鹽井村', '單狐', '青丘', '黑水渡', '瘴口村', '官道驛站', '北口關外', '腐骨沼水寨'];
function klTagName() { const n = klSt().roll.length; return [KL_SUR[(h2(n, 7, 2161) * KL_SUR.length) | 0] + KL_GIV[(h2(n, 9, 2162) * KL_GIV.length) | 0], KL_HOME[(h2(n, 11, 2163) * KL_HOME.length) | 0]]; }
function klTurnIn(e) {
  const n = countItem('kl_tag'); if (!n) return '「沒有名牌，就沒有名字可記。」';
  const st = klSt(), got = [];
  for (let i = 0; i < n; i++) { const r = klTagName(); st.roll.push(r); got.push(`${r[0]}，${r[1]}人`); }
  if (st.roll.length > 300) st.roll.splice(0, st.roll.length - 300);
  takeItems('kl_tag', n); P.gold += KL.tagPay * n; st.merit += n; facRep('dawn', 0.5 * n, '交亡卒名牌', true);
  for (const g of got.slice(0, 4)) log(`書記官念：「${g}。」記進了名冊。`, 'npc');
  if (got.length > 4) log(`……還有 ${got.length - 4} 個名字。`, 'npc');
  log(`你交了 ${n} 塊名牌：${KL.tagPay * n} 兩、軍功 +${n}（${st.merit}）。名冊上記了 ${st.roll.length} 個人。`, 'good');
  const cx = S.codex || (S.codex = []); if (SHL_LORE.CODEX.c_army && !cx.includes('c_army')) { cx.push('c_army'); log(`【見聞・${SHL_LORE.CODEX.c_army.title}】${SHL_LORE.CODEX.c_army.text}`, 'sys'); }
  say(e, n > 1 ? '……都記下了。歸期那一欄，我還是空著。' : '記下了。');
  return `「${got[0]}。」他在名冊上添了一行，歸期那一欄空著。`;
}
function klMeritMenu(e) {
  const st = klSt();
  UI.choice('以軍功換', `你的軍功：${st.merit}\n交名牌、守營、送藥、幫傷兵營都記軍功。`, KL_TRADE.map(([id, c]) => [`${ITEMS[id].n}（軍功 ${c}）`, () => {
    if (st.merit < c) return log(`軍功不夠：要 ${c}，你有 ${st.merit}。`, 'bad');
    st.merit -= c; addItem(id, 1); log(`軍需官在冊子上劃了 ${c} 筆，遞給你一份${ITEMS[id].n}。（軍功 ${st.merit}）`, 'good'); UI.refresh();
  }]).concat([['算了']]));
}
function klGiveMeds(e) {
  const ids = klMedsHave(); if (!ids.length) return '「沒藥就別在這兒站著。」';
  let pay = 0, n = 0;
  for (const id of ids) { const c = countItem(id); pay += Math.round(ITEMS[id].v * KL.medMul) * c; n += c; takeItems(id, c); }
  P.gold += pay; klSt().merit += 1; facRep('dawn', 1, '送藥上前線');
  log(`你把 ${n} 份藥交給醫官。她數了 ${pay} 兩給你。軍功 +1（${klSt().merit}）。`, 'good');
  return '「這些夠撐三天。」她已經轉身去拆藥包了。';
}
function klHelp(e, go) {
  if (S.over || S.arrest) return;
  const w = klHelpWhy(); if (w) return log(w + '。', 'bad');
  if (!go) return actRing(KL.help.mins, '幫傷兵營', () => klHelp(e, 1));
  if (!passTime(KL.help.mins, { fat: 3 })) { if (!S.over && !S.arrest) log('你被打斷了，活沒幹完。', 'bad'); return; }
  const st = klSt(); st.help = day(); st.merit += 1; P.gold += KL.help.pay;
  log(`你抬了 2 小時的擔架、換了一桶又一桶的血水。醫官塞給你 ${KL.help.pay} 兩。軍功 +1（${st.merit}）。`, 'good');
  if (e && !e.dead) say(e, '手很穩。明天還來？');
  UI.refresh();
}
const klLevel = () => Math.max(...['dao', 'qiang', 'fu', 'gong', 'quan'].map(k => profLv(k) || 0));
function klAdvice() {
  const lv = klLevel();
  if (lv < KL.gateLv) return `「你？」校尉看了一眼你的手。「門那邊的霧，三刻鐘就吃掉你一截命。回去吧，我不攔。」（建議兵器熟練 ${KL.gateLv} 以上，你最高 ${lv}）`;
  return '「進去就往回算著時辰。香點上，面罩戴好。聽見整齊的腳步聲，就讓路。」';
}

/* ---------- 物件的用法 ---------- */
const klHint = (act, st, t, off) => ({ how: '撞上去', act, t: t || '', st: st || '', off: !!off });
Object.assign(SHL_LORE.CODEX, {
  c_kl_sanwei: { cat: '地理', title: '三危', text: '崑崙丘最高處的三座尖峰，細得像針。霧淡的早上看得見，有時一隻青色的鳥從峰頂飛過，不落地。最前線的兵說，那鳥從天裂以前就在了。' },
  c_kl_ruin: { cat: '地理', title: '崑崙遺址', text: '後坡上一段倒塌的玉階，七階，白得在紅霧裡也看得見。碑上的字一半被磨掉了。老兵說這裡是西王母住過的地方；書記官說那只是傳說，可他也不讓人在玉階上撒尿。' }
});
const klCodex = (id) => { const cx = S.codex || (S.codex = []); if (cx.includes(id)) return ''; cx.push(id); const C = SHL_LORE.CODEX[id]; return `\n\n【見聞・${C.title}】${C.text}`; };
Object.assign(ODEF[O.KL_FLAG], { use() { UI.info('破曉軍旗', '三面舊旗縫成一面：一塊紅、一塊青、一塊土黃，縫線歪歪扭扭。背面用粗線繡著一行字。' + (SHL_LORE.CODEX.c_dawn ? klCodex('c_dawn') : '')); }, hint() { return klHint('看旗', S.codex && S.codex.includes('c_dawn') ? '' : '記一條見聞'); } });
Object.assign(ODEF[O.KL_VIEW], {
  use() { const bird = rnd() < .3 && !/fog/.test(wxHere()); UI.info('三危遠望', (/fog/.test(wxHere()) ? '霧太濃，西北方只看得見三道淡淡的影子。' : '西北方的霧上露出三座山峰，細得像針，峰頂是黑的。') + (bird ? '\n一隻青色的鳥從中間那座峰頂飛過，翅膀一下也沒拍。' : '') + '\n\n（三危在血霧的那一頭，走不到。）' + klCodex('c_kl_sanwei')); if (bird) UI.float(P.x, P.y - 1, '青鳥', '#6ad0e0'); },
  hint() { return klHint('遠望', '三危：走不到'); }
});
const KL_STELE_T = '碑\n\n「……七階玉陛，□王母之□……」\n「……自東數之……卯時，日出三危，光落第五□……」\n「……按之，玉應……」\n\n下半截斷了，字到這裡為止。';
Object.assign(ODEF[O.KL_STELE], { use() { UI.info('殘碑', KL_STELE_T + klCodex('c_kl_ruin')); }, hint() { return klHint('看碑', S.codex && S.codex.includes('c_kl_ruin') ? '' : '記一條見聞'); } });
const klStepNo = (x, y) => KL_STEPS.findIndex(([a, b]) => a === x && b === y);
function klStepUse(x, y) {
  const i = klStepNo(x, y), h = hour(), st = klSt(), mao = h >= 5 && h < 7;
  if (st.jade) return UI.info('玉階', i === KL_STEP_OK ? '第五階的凹槽空了。玉你已經拿走了。' : '冷冰冰的白玉，邊上碎了一角。');
  if (i !== KL_STEP_OK) return UI.info('玉階', `自東數來第${'一二三四五六七'[i]}階。冷冰冰的白玉，你按了按，沒有動靜。`);
  if (!mao) return UI.info('玉階', '自東數來第五階。階面上有一道淺淺的凹槽，像是承光用的。現在什麼光也沒照在上面。');
  st.jade = 1; addItem('kl_jade', 1); mapSet(K(x, y), O.KL_STEP, 1);
  log('東方的光從霧縫裡斜斜照下來，正好落進第五階的凹槽。你一按，階面滑開半寸，底下躺著一塊溫熱的白玉。', 'good');
  UI.float(x, y, '崑崙玉', '#e8f0e0'); UI.refresh();
}
Object.assign(ODEF[O.KL_STEP], { use(x, y) { klStepUse(x, y); }, hint(k, x, y) { const i = klStepNo(x, y); return klHint('按玉階', i >= 0 ? `自東第${'一二三四五六七'[i]}階` : ''); } });
// 霧原上的遺物：名牌、斷刃、家書（拿走後三天再冒出來）；夜裡在亡卒旁邊撿，會驚動牠們
const KL_RELIC_N = ['名牌', '名牌', '斷刃', '家書'];
function klRelicUse(x, y, k) {
  if (dangerNear() && !klMarchers().some(e => mdist(e, P) <= 7)) return log('附近有敵人，沒辦法專心。', 'bad');
  const v = OVAR[k] || 0;
  actRing(10, '撿' + KL_RELIC_N[v], () => {
    if (!passTime(10, {})) { if (!S.over) log('你被打斷了。', 'bad'); return; }
    if (OB[k] !== O.KL_RELIC) return;
    const st = klSt(); st.rel[k] = S.t + KL.relicH * 60; st.reln[k] = (st.reln[k] || 0) + 1; OB[k] = 0; delete OVAR[k];
    if (v <= 1) { addItem('kl_tag', 1); log('霧裡撿到一塊木名牌，背面刻著籍貫。最前線的書記官收這個。', 'good'); }
    else if (v === 2) { const pool = EQ_TIER.white.concat(EQ_TIER.blue).filter(id => ITEMS[id].t === 'weapon'), w = pick(pool.length ? pool : EQ_TIER.white); addItem(w, 1); log(`一截斷刃插在土裡。拔出來，是一把還能用的${ITEMS[w].n}。`, 'good'); }
    else { addItem('kl_letter', 1); log('一封油紙包著的家書，封口的字被霧泡紅了。', 'good'); }
    UI.float(x, y, KL_RELIC_N[v], '#e8c890');
    if (nightOut() && klMarchers().some(e => mdist(e, P) <= 7)) { st.dist = S.t; log('霧裡的腳步聲停了。整列的頭，一起轉向你。', 'bad'); }
    UI.refresh();
  });
}
Object.assign(ODEF[O.KL_RELIC], { use(x, y, k) { klRelicUse(x, y, k); }, hint(k) { return klHint('撿' + KL_RELIC_N[OVAR[k] || 0], nightOut() ? '夜裡亡卒在附近' : '', '10 分鐘'); } });
{ const CG0 = canGather; canGather = function (k) { if (CUR_MAP === 'kunlun' && OB[k] === O.KL_RELIC) return true; return CG0(k); }; }
Object.assign(ODEF[O.KL_GATE], { use() { UI.info('崑崙丘口', '兩根石柱撐著一道橫石，石上刻的字被霧蝕得只剩一個「崑」。門那邊的霧，紅得發黑。\n\n（往西是血霧深處：侵蝕快、看不遠，最深處走不進去。）'); }, hint() { return klHint('看石門'); } });
Object.assign(ODEF[O.KL_STAFF], { use() { UI.info('裂紋木杖', '一根插在路邊的木杖，杖身用刀刻滿了裂紋，頂上綁著一撮紅布。拜裂教的朝聖者每走一段插一根。'); }, hint() { return klHint('看木杖'); } });
Object.assign(ODEF[O.KL_LITTER], { use(x, y, k) { const e = klWho('kl_medic'); if (OVAR[k] === 1) UI.info('擔架', pick(['擔架上的兵睡著了，額頭上一層汗。', '他的腿用木板夾著，嘴裡咬著一截布。', '蓋著的軍毯底下，一隻手還握著槍頭。'])); else if (e && mdist(e, P) < 8) say(e, '空的那張別坐，等著抬人。'); else UI.info('擔架', '空擔架，帆布上的血洗不掉了。'); }, hint() { return klHint('看'); } });

/* ---------- 生成 ---------- */
function buildKunlun() {
  GR = new Uint16Array(MW * MH).fill(G.KLSCREE); OB = new Uint16Array(MW * MH); ROAD = new Uint8Array(MW * MH); ZN = new Int16Array(MW * MH).fill(-1); BIN = new Int16Array(MW * MH).fill(-1);
  const put = (x, y, o, v) => { if (!inb(x, y)) return; const k = K(x, y); OB[k] = o; if (v !== undefined) OVAR[k] = v; };
  const rect = (x0, y0, x1, y1, fn) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inb(x, y)) fn(x, y); };
  const sign = (x, y, t) => { put(x, y, O.SIGN); SIGNS[K(x, y)] = t; };
  const free = (x, y) => inb(x, y) && !OB[K(x, y)] && !ROAD[K(x, y)];
  // 地：碎石坡；裂地一塊一塊；最西是血霧；營地、傷兵營踩實的土；遺址的白玉
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const k = K(x, y), n = vnoise(x / 5, y / 5, 2143);
    if (x < klWallX(y)) { GR[k] = G.KLDEEP; OB[k] = O.KL_MIST; continue; }
    if (n > .66) GR[k] = G.KLCRACK;
  }
  for (const r of [KL_CAMP, KL_MED]) rect(r[0] - 1, r[1] - 1, r[2] + 1, r[3] + 1, (x, y) => { GR[K(x, y)] = G.KLCAMP; });
  rect(30, 62, 50, 75, (x, y) => { if (((x - 40) / 10) ** 2 + ((y - 69) / 6) ** 2 + (vnoise(x / 3, y / 3, 2144) - .5) * .6 < 1) GR[K(x, y)] = G.KLJADE; });
  // 北緣、南緣的山崖（北緣的崖後就是三危）
  for (let x = 0; x < MW; x++) { const top = 2 + Math.round(vnoise(x / 5, 0, 2145) * 2), bot = MH - 2 - Math.round(vnoise(x / 5, 3, 2145) * 2);
    for (let y = 0; y < MH; y++) if ((y <= top || y >= bot) && OB[K(x, y)] !== O.KL_MIST) { put(x, y, O.CLIFF); GR[K(x, y)] = G.KLSCREE; } }
  // 路：東緣 → 營東門；營西門 → 丘口；岔往三危遠望；營南門 → 傷兵營；傷兵營西邊往遺址
  const path = (pts) => { for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], n = Math.max(Math.abs(bx - ax), Math.abs(by - ay));
    for (let j = 0; j <= n; j++) { const x = Math.round(ax + (bx - ax) * j / n), y = Math.round(ay + (by - ay) * j / n); for (const [dx, dy] of [[0, 0], [0, 1]]) { const k = K(x + dx, y + dy); if (!inb(x + dx, y + dy) || OB[k] === O.KL_MIST) continue; if (GR[k] !== G.KLCAMP) GR[k] = G.KLPATH; ROAD[k] = 1; if (OB[k] === O.CLIFF) OB[k] = 0; } } } };
  path([[MW - 1, 44], [102, 43], [96, 38], [91, 32]]);
  path([[65, 30], [56, 28], [46, 24], [33, 21], [28, 21]]);
  path([[56, 28], [57, 18], [58, 10]]);
  path([[78, 41], [78, 44]]);
  path([[69, 50], [60, 56], [50, 63], [44, 67]]);
  // 亡卒走出來的一圈踩實的痕
  for (let i = 0; i < KL_ROUTE.length; i++) { const [ax, ay] = KL_ROUTE[i], [bx, by] = KL_ROUTE[(i + 1) % KL_ROUTE.length], n = Math.max(Math.abs(bx - ax), Math.abs(by - ay));
    for (let j = 0; j <= n; j++) { const k = K(Math.round(ax + (bx - ax) * j / n), Math.round(ay + (by - ay) * j / n)); if (GR[k] === G.KLSCREE || GR[k] === G.KLCRACK) GR[k] = G.KLTRACK; } }
  // 破曉最前線：西面石壘、其餘木柵；三道門；帳（帆布帳壁，不畫頂）
  const [cx0, cy0, cx1, cy1] = KL_CAMP;
  rect(cx0, cy0, cx1, cy1, (x, y) => { if (x !== cx0 && x !== cx1 && y !== cy0 && y !== cy1) return; put(x, y, x === cx0 ? O.KL_RAMPART : O.FR_PALI, (x + y) % 3); });
  for (const y of [29, 30, 31]) put(cx0, y, 0); for (const y of [31, 32, 33]) put(cx1, y, 0); for (const x of [77, 78, 79]) put(x, cy1, 0);
  const tent = (x0, y0, x1, y1, door, o) => rect(x0, y0, x1, y1, (x, y) => { const ex = x === x0 || x === x1, ey = y === y0 || y === y1;   // 帳壁朝哪一面照前線哨的擺法（map_front.js）：不給方向會一格一個樣，像一截截管子
    if (ex || ey) put(x, y, o || O.FR_CANVAS, o ? undefined : ex && ey ? (y === y0 ? (x === x0 ? 2 : 5) : (x === x0 ? 6 : 7)) : ey ? (y === y0 ? 0 : 3) : x === x0 ? 1 : 4); else OB[K(x, y)] = 0; if (door.some(([a, b]) => a === x && b === y)) OB[K(x, y)] = 0; });
  tent(67, 21, 74, 26, [[71, 26], [72, 26]]);   // 書記帳
  put(69, 23, O.BED); put(72, 22, O.TABLE); put(73, 22, O.CRATE); put(68, 25, O.KL_ROLLS);
  tent(75, 21, 82, 26, [[79, 26], [80, 26]]);   // 軍需帳
  put(77, 23, O.BED); put(76, 22, O.CRATE); put(76, 25, O.CRATE); put(81, 22, O.BARREL); put(81, 25, O.BARREL); put(78, 22, O.SHELF); put(80, 22, O.SHELF);
  tent(83, 21, 89, 27, [[86, 27]]);   // 營房：通鋪
  for (const [x, y] of [[85, 25], [86, 25], [87, 25], [85, 23], [86, 23], [87, 23]]) put(x, y, O.FR_MAT, (x + y) % 2);
  put(88, 24, O.KL_BRAZIER);
  // 伙房：石壘半圍、灶、大鍋、長桌
  for (const x of [67, 68, 69, 70, 71, 72, 73]) put(x, 32, O.KL_RAMPART, x % 3); put(67, 33, O.KL_RAMPART, 1);
  put(70, 33, O.STOVE); put(72, 33, O.POT); put(68, 35, O.TABLE); put(69, 35, O.TABLE); put(72, 35, O.TABLE); put(73, 35, O.TABLE); put(68, 34, O.BARREL);
  // 鐵匠棚：砧、爐、兵器架
  put(82, 34, O.ANVIL); put(85, 34, O.FURNACE); put(86, 36, O.FR_RACK); put(87, 36, O.FR_RACK); put(84, 37, O.CRATE);
  // 旗、火盆、哨塔、槍架
  put(78, 30, O.KL_FLAG);
  for (const [x, y] of [[69, 29], [88, 34], [76, 38], [83, 28]]) put(x, y, O.KL_BRAZIER);
  put(67, 38, O.KL_TOWER); put(89, 21, O.KL_TOWER);
  put(75, 36, O.FR_RACK); put(81, 33, O.FR_RACK);
  // 營西門外：拒馬一排（留出路）
  for (const y of [24, 25, 27, 33, 35, 36]) put(63, y, O.FR_CHEVAL);
  // 前線傷兵營：大帳，北面一道門，帳壁上掛紅十字；三排擔架
  const [mx0, my0, mx1, my1] = KL_MED;
  tent(mx0, my0, mx1, my1, [[78, my0]]); for (const x of [74, 82]) put(x, my0, O.FR_REDCROSS);
  for (const [x, y] of KL_LITTERS) put(x, y, O.KL_LITTER, KL_PAT.some(([a, b]) => a === x && b === y) ? 0 : 1);
  put(85, 54, O.BED); put(71, 54, O.BARREL); put(72, 54, O.CRATE); put(85, 46, O.KL_BRAZIER); put(71, 46, O.KL_BRAZIER);
  // 崑崙丘口：石門與兩側的石脊
  for (let y = 3; y <= 33; y++) if (y < 19 || y > 23) { const x = KL_GATE[0] + Math.round(Math.sin(y / 3) * .6); put(x, y, O.CLIFF); put(x - 1, y, O.CLIFF); }
  for (const y of [19, 23]) { put(KL_GATE[0], y, O.KL_GATE, y === 19 ? 0 : 1); put(KL_GATE[0] - 1, y, O.CLIFF); }
  for (const y of [20, 21, 22]) for (const x of [KL_GATE[0] - 1, KL_GATE[0]]) { OB[K(x, y)] = 0; GR[K(x, y)] = G.KLPATH; ROAD[K(x, y)] = 1; }
  // 三危遠望：望台石；崖後的三危畫在 art_kunlun.js
  put(58, 7, O.KL_VIEW); put(59, 7, O.WIDE);
  // 崑崙遺址：七階玉陛、殘柱、碑
  KL_STEPS.forEach(([x, y], i) => put(x, y, O.KL_STEP, i === KL_STEP_OK && S && S.kl && S.kl.jade ? 1 : 0));
  for (const [x, y, v] of [[34, 66, 0], [45, 66, 1], [33, 72, 1], [47, 72, 0], [38, 64, 2], [44, 74, 2]]) put(x, y, O.KL_COLUMN, v);
  put(40, 66, O.KL_STELE);
  // 朝聖路：路邊每隔幾丈一根裂紋木杖；朝聖者的小火堆與草蓆
  for (let x = 108; x >= 92; x -= 4) { const y = x > 101 ? 42 : 36 + Math.round((x - 92) * .6); if (free(x, y)) put(x, y, O.KL_STAFF, x % 2); }
  put(103, 45, O.FR_FIRE); put(104, 47, O.FR_MAT, 0); put(103, 47, O.FR_MAT, 1);
  // 路牌
  sign(108, 41, '「崑崙丘」\n東：西山深處山徑，回鎮西北郊（約 10 小時，帶夠乾糧）\n西：破曉最前線\n—— 破曉軍團');
  sign(92, 30, '「破曉最前線」\n營裡點著驅霧的火盆，霧進不來。\n往西：亡卒霧原、崑崙丘口　北：三危遠望　南：傷兵營、崑崙遺址');
  sign(62, 29, '「營外是紅霧」\n越往西越濃。點香、戴面罩、算著時辰。\n夜裡霧原上有隊伍走過：讓路，熄燈，別碰地上的東西。');
  sign(37, 23, '「崑崙丘口」\n門那邊是血霧深處。\n—— 破曉軍團守');
  // 枯樹、石頭；遺址一帶多枯樹（欽原停過的樹是枯的）
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const k = K(x, y), r = h2(x, y, 2146); if (OB[k] || ROAD[k] || GR[k] === G.KLCAMP || GR[k] === G.KLTRACK) continue;
    const a = areaAt(x, y), nm = a && a[0];
    if (nm === '破曉最前線' || nm === '前線傷兵營') continue;
    if (GR[k] === G.KLJADE) { if (r < .05) put(x, y, O.KL_DEADTREE, (r * 100 | 0) % 2); else if (r < .08) put(x, y, O.RUBBLE); continue; }
    if (nm === '朝聖路・崑崙段' && r < .07) put(x, y, O.KL_DEADTREE, (r * 100 | 0) % 2);
    else if (r < .022) put(x, y, O.KL_DEADTREE, (r * 1000 | 0) % 2);
    else if (r < .045) put(x, y, O.ROCK);
    else if (nm === '亡卒霧原' && r < .052) put(x, y, O.NH_STONE, (r * 1000 | 0) % 2);
  }
  // 遺物：霧原上十二處（照地形固定；拿走的照存檔空著）
  KL_RELICS.length = 0;
  const onRoute = new Set(); for (let k = 0; k < MW * MH; k++) if (GR[k] === G.KLTRACK) for (const [dx, dy] of [[0, 0], ...DIRS]) onRoute.add(k + dx + dy * MW);
  const cand = []; for (let y = 30; y < 60; y++) for (let x = 33; x < 63; x++) { const k = K(x, y); if (free(x, y) && !onRoute.has(k) && (areaAt(x, y) || [])[0] === '亡卒霧原' && klMistLv(x, y) >= 2) cand.push(k); }
  cand.sort((a, b) => h2(a % MW, (a / MW) | 0, 2147) - h2(b % MW, (b / MW) | 0, 2147));
  for (const k of cand) { if (KL_RELICS.length >= 12) break; if (KL_RELICS.some(q => Math.abs(q % MW - k % MW) + Math.abs(((q / MW) | 0) - ((k / MW) | 0)) < 5)) continue; KL_RELICS.push(k); }
  for (const k of KL_RELICS) klRelicPut(k);
  // 窩、人站的格子清空；獸跡
  for (const l of KL_LAIRS) { rect(l.x - 2, l.y - 2, l.x + 2, l.y + 2, (x, y) => { const k = K(x, y); if ([O.ROCK, O.KL_DEADTREE, O.NH_STONE, O.RUBBLE].includes(OB[k])) OB[k] = 0; }); if (l.tr) put(l.tr[0], l.tr[1], O.TRACK); }
  for (const d of KL_NPCS) for (const p of [d.pos, d.bed].concat(d.sched.map(s => [s[1], s[2]]))) { if (!p) continue; const k = K(p[0], p[1]); if (OB[k] && ![O.BED, O.FR_MAT].includes(OB[k])) OB[k] = 0; }
  exitPlace('kunlun');
  placeNodes(KL_ENTRY);
  LIGHTS.length = 0;
  for (let k = 0; k < MW * MH; k++) { const o = OB[k]; if (o && ODEF[o].l) LIGHTS.push({ x: k % MW, y: (k / MW) | 0, r: ODEF[o].l, o }); }
}
const KL_RELICS = [];
function klRelicPut(k) {
  const st = S && S.kl; if (st && st.rel[k] > S.t) return;
  if (OB[k] || (P && P.x === k % MW && P.y === ((k / MW) | 0)) || (S && entAt(k % MW, (k / MW) | 0))) return;
  OB[k] = O.KL_RELIC; OVAR[k] = Math.floor(h2(k % MW, (k / MW) | 0, 2150 + ((st && st.reln[k]) || 0)) * 4);
}

/* ---------- 亡卒行軍 ---------- */
const klMarchers = () => S.ents.filter(e => e.klm && !e.dead);
function klMarchSpawn() {
  const n = KL.march + (mistPhase() === 'strike' ? 2 : 0), [ax, ay] = KL_ROUTE[KL_ROUTE.length - 1], [bx, by] = KL_ROUTE[0], L = Math.hypot(bx - ax, by - ay);
  for (let i = 0; i < n; i++) {
    const t = Math.max(0, 1 - (i * 2) / L), x = Math.round(ax + (bx - ax) * t), y = Math.round(ay + (by - ay) * t);
    const e = spawnFoe('kl_dead', x, y); placeNear(e, x, y); e.klm = 1; e.wi = 0; e.hx = e.x; e.hy = e.y; e.camp = 1;
  }
}
// 擋了路（站在牠和下一個路點之間、貼著牠）、點著燈靠近、剛在旁邊撿了遺物：才打
function klProvoked(e) {
  if (!playerOut()) return null;
  const d = mdist(e, P), w = KL_ROUTE[e.wi % KL_ROUTE.length];
  if (d <= 1 && mdist(P, { x: w[0], y: w[1] }) < mdist(e, { x: w[0], y: w[1] })) return '你擋了亡卒的路。';
  if (d <= 4 && lightVal() > 0) return '燈光照到了霧裡的隊伍。';
  if (d <= 7 && S.t - klSt().dist <= 10) return '';   // 撿遺物時已經說過了
  return null;
}
function klMarchAlert(e, why) {
  if (why) log(why, 'bad');
  const fresh = !foeChasing();
  for (const o of klMarchers()) if (!o.aw && mdist(o, e) <= 3) { alertFoe(o, false); o.hx = o.x; o.hy = o.y; }
  if (fresh) fightOpen(e, 0);
}
{ const MT0 = monTurn; monTurn = function (e) {
  if (!e.klm || e.aw || e.ret || e.dun || e.hp < (e._hp === undefined ? e.mhp : e._hp)) return MT0(e);   // 挨了打：照原本的（伏擊、失衡）
  const why = klProvoked(e); if (why !== null) return klMarchAlert(e, why);
  const w = KL_ROUTE[e.wi % KL_ROUTE.length];
  if (Math.abs(e.x - w[0]) + Math.abs(e.y - w[1]) <= 1) e.wi = (e.wi + 1) % KL_ROUTE.length;
  const n = KL_ROUTE[e.wi % KL_ROUTE.length]; stepTo(e, n[0], n[1]); e.hx = e.x; e.hy = e.y;
}; }

/* ---------- 衝營 ---------- */
const klRaidDay = (d) => window.KL_RAID === true || d % KL.raidEvery === 2;
function klRaidStart() {
  const st = klSt(); st.raid = day();
  const foes = ['wraith', 'wraith', 'kl_chimera'];
  foes.forEach((m, i) => { const e = spawnFoe(m, 58 - i, 29 + i * 2); placeNear(e, e.x, e.y); e.klRaid = 1; e.hx = 64; e.hy = 30; e.camp = 1; if (mdist(e, P) <= 30) { alertFoe(e, false); } });
  log('哨塔上的鑼響了：西邊的霧裡有東西衝營！', 'bad'); UI.stopAuto();
  const t = klWho('kl_tower'); if (t) say(t, '霧裡有東西！西門！');
  if (typeof facBanner === 'function') facBanner('衝營：守住西門');
}
function klRaidCheck() {
  const st = klSt(); if (!st.raid) return;
  const left = S.ents.filter(e => e.klRaid && !e.dead);
  if (!left.length) {
    st.raid = 0; st.held = day() + KL.heldDays; st.merit += 2;
    log(`衝營的東西全倒了。營裡的人朝你點頭。軍功 +2（${st.merit}），三天內營裡的貨九折。`, 'good'); facRep('dawn', 2, '守住最前線');
    const s = klWho('kl_sol1'); if (s && mdist(s, P) < 12) say(s, '多虧你了。');
    return;
  }
  if (st.raid !== day() || hour() >= KL.raidEnd) {
    st.raid = 0; S.ents = S.ents.filter(e => !(e.klRaid && !e.dead));
    log('霧裡的東西退回去了。營裡又抬了兩個人進傷兵營。', 'sys');
  }
}

/* ---------- 每步：紅霧侵蝕、逼退、丘口勸回、遺物冒出、補店 ---------- */
function klMistMul() { return (klSt().ward > S.t ? 0.25 : 1) * (P.eq && P.eq.head === 'kl_mask' ? KL.mask : 1) * (mistPhase() === 'strike' ? 1.5 : 1); }
function kunlunTick(o) {
  if (S.over || S.arrest) return;
  const st = klSt();
  for (const id of KL_SHOPS) if (!S.shops[id]) { S.shops[id] = SHOPS[id].stock.map(([i, n]) => ({ id: i, n })); shopCash(id); }
  if (S.t % 60 === 0) for (const k of KL_RELICS) if (!OB[k]) klRelicPut(k);
  klRaidCheck();
  if (P._away || (o && o.sleep)) return;
  const lv = klMistLv(P.x, P.y);
  if (lv !== st.lv) { if (lv > st.lv && lv) log(['', '霧薄薄地貼著地流。', '霧濃起來了，十來步外就看不清人。', '霧紅得發黑，吸一口喉嚨就發甜。', '血霧。伸手看不見五指，侵蝕一陣一陣地往上竄。'][lv], lv >= 3 ? 'bad' : 'sys'); else if (!lv) log('進了火盆圈，霧退到圈外去了。', 'good'); st.lv = lv; }
  if (!lv) return;
  st.cor += 2 * klMistMul() / KL.rate[Math.min(lv, 4)];
  if (st.cor >= 1) { st.cor -= 1; corruptAdd(1, `${KL_LVN[Math.min(lv, 4)]}紅霧滲進身子`); }
  if (lv >= 4) { const r = typeof window.KL_SHOVE === 'number' ? window.KL_SHOVE : rnd();
    if (r < KL.shove && passable(P.x + 1, P.y) && !entAt(P.x + 1, P.y)) { P.x += 1; P._path = null; UI.stopAuto(); log('紅霧灌進眼睛，什麼也看不見。你踉蹌著，又退回了一步。', 'bad'); } }
  if (P.x <= KL_GATE[0] + 1 && P.x >= KL_GATE[0] - 1 && Math.abs(P.y - KL_GATE[1]) <= 1 && st.warned !== day() && klLevel() < KL.gateLv) {
    st.warned = day(); const c = klWho('kl_capt'); if (c && c.st !== 's') say(c, '回去吧。門那邊不是你待的地方。'); log(klAdvice(), 'npc');
  }
}
// 每小時：亡卒隊伍天黑出來、天亮散；衝營
{ const BH0 = beastHour; beastHour = function () {
  BH0(); if (CUR_MAP !== 'kunlun') return;
  if (nightOut()) { if (!klMarchers().length && !P._away) klMarchSpawn(); }
  else if (klMarchers().length) { S.ents = S.ents.filter(e => !(e.klm && !e.aw)); if (!P._away) log('天亮了。霧原上的隊伍不見了，只留下一圈踩實的痕。', 'sys'); }
  if (!P._away && hour() === KL.raidH && klRaidDay(day()) && klSt().raid !== day() && !S.ents.some(e => e.klRaid && !e.dead)) klRaidStart();
}; }
// 驅霧香：4 小時內侵蝕累積只剩兩成五
{ const U0 = useItem; useItem = function (idx) {
  const it = P.inv[idx]; if (!it || it.id !== 'kl_incense') return U0(idx);
  removeItem(idx, 1); klSt().ward = S.t + KL.ward; passTime(2, { w: actW('item') });
  log('你點著一支驅霧香，別在衣領上。一股苦辣的煙繞著你轉：4 小時內紅霧的侵蝕累積只剩兩成五。', 'good'); UI.refresh();
}; }
// 狀態列：紅霧幾級、累積幾成、香還燒多久
{ const ST0 = stirTags; stirTags = function () {
  const s = ST0(); if (!S || !P || mapId() !== 'kunlun') return s;
  const lv = klMistLv(P.x, P.y), st = klSt(), w = st.ward > S.t;
  return s + `<span class="tag" style="color:${['#c8c0b0', '#e8b0a0', '#f0907a', '#ff6a5a', '#ff3a3a'][Math.min(lv, 4)]}"${tipAt('klmist')}>紅霧・${lv ? KL_LVN[Math.min(lv, 4)] : '火盆圈內'}${lv ? '・' + Math.floor(st.cor * 100) + '%' : ''}${w ? '・香' : ''}</span>`;
}; }
TIPS.klmist = () => {
  const st = klSt(), lv = Math.min(klMistLv(P.x, P.y), 4), m = klMistMul(), per = lv ? KL.rate[lv] / m : 0;
  return { t: `紅霧・${lv ? KL_LVN[lv] : '火盆圈內'}`, what: '崑崙丘的紅霧分四級，越往西越濃。待在霧裡會一點一點累積侵蝕（生命上限往下掉）；最濃的血霧裡還會被霧逼退。營裡與傷兵營點著驅霧的火盆，霧進不來。',
    now: lv ? `約每 ${tDur(per)}侵蝕 +1（這一點已累積 ${Math.floor(st.cor * 100)}%）。${st.ward > S.t ? '驅霧香還燒著（×0.25）。' : ''}${P.eq && P.eq.head === 'kl_mask' ? '戴著濾霧面罩（×0.5）。' : ''}` : '這裡沒有霧。',
    left: '', fix: '驅霧香（軍需帳 12 兩，或軍功 2）4 小時內只累積兩成五；濾霧面罩減半（弟兄才買得到，或軍功 6）；避霧散能退侵蝕。' };
};

/* ---------- 傷兵營：接現成的行醫（懸壺社社徒以上能看診） ---------- */
{ const sp = { shop: 'kl_medic', map: 'kunlun', n: 3, pose: 'lie', at: KL_PAT, w: { wound: 3, poison: 2 }, who: ['前線傷兵', '斥候', '抬擔架的民夫', '守夜的兵', '火頭軍', '傳令兵'] };
  HEAL_SPOTS.push(sp);
  sp.who.forEach((n, i) => { const id = 'wk_pt_' + n; if (!DEF[id]) DEF[id] = { id, n, role: '病人', job: 'drifter', temper: 'quiet', lvl: 1, look: healLooks[(i + sp.n) % healLooks.length], pos: sp.at[0], sched: [[0, ...sp.at[0], 0]], lines: ['哎喲……'] }; }); }

/* ---------- 借宿：伙房老兵的營房通鋪 ---------- */
{ const L0 = fzLodge; fzLodge = function (e) {
  if (e.def !== 'kl_cook') return L0(e);
  const c = lodgeCost(KL.lodge); if (P.gold < c) { log('銀兩不夠。', 'bad'); return false; }
  P.gold -= c; log(`你付了 ${c} 兩。伙房老兵指了指營房：「火盆邊那張草蓆空著。」`, 'sys'); sleepUntilMorning({ bunk: 1 }); P.cold = 0; UI.refresh(); return true;
}; }

/* ---------- 地圖登記 ---------- */
MAPS.kunlun = {
  out: 1, name: '崑崙丘', desc: '霧從西邊的山口流下來，紅的，貼著地。山徑兩邊全是枯樹，路邊每隔幾丈插著一根刻滿裂紋的木杖。帶夠乾糧，帶香。', wx: 'kunlun', fog: 1.35, entry: KL_ENTRY,
  region: 'kunlun', cold: 1, spec: ['kl_jade', 'kl_jadebit', 'kl_feather', 'kl_mistgem', 'kl_ration', 'kl_incense'],
  dawn: '天亮了，可天還是暗紅的。最前線換了一班崗，伙房的煙往東飄。',
  areas: KL_AREAS, lairs: KL_LAIRS, layout: KL_LAYOUT, exits: [{ to: 'xibei', x: MW - 1, y: 44, hours: KL.hours }],
  marks: [['崑崙丘口', KL_GATE[0], KL_GATE[1] - 3], ['三危遠望', 58, 5], ['玉階', 39, 72]],
  ground: (g) => klGround(g), fx: (...a) => klFx(...a), tick: kunlunTick, build: buildKunlun,
  init() { klSt(); for (const d of KL_NPCS) { const e = mkNpc(d); S.ents.push(e); refreshBag(e); } kunlunTick({}); beastInit(); }
};

/* ---------- 鎮西北郊：西緣開西山深處山徑（不動 map_xibei.js：包一層 build、補出口） ---------- */
const KL_XB_EXIT = { to: 'kunlun', x: 0, y: 20, hours: KL.hours };
for (const a of [XB_EXITS, XB_NOEXIT]) a.push(KL_XB_EXIT);   // 北郊的出口是 getter（看鎮西城在不在回不同的陣列）：兩邊都補
{ const B0 = MAPS.xibei.build; MAPS.xibei.build = function () {
  const r = B0.apply(this, arguments);
  const road = (x, y) => { if (!inb(x, y)) return; const k = K(x, y); GR[k] = G.LOESS; ROAD[k] = 1; if (OB[k] && OB[k] !== O.EXIT && OB[k] !== O.SIGN) OB[k] = 0; };
  const seg = (ax, ay, bx, by) => { const n = Math.max(Math.abs(bx - ax), Math.abs(by - ay)); for (let j = 0; j <= n; j++) { const x = Math.round(ax + (bx - ax) * j / n), y = Math.round(ay + (by - ay) * j / n); road(x, y); road(x, y + 1); } };
  seg(54, 27, 34, 27); seg(34, 27, 20, 21); seg(20, 21, 0, 20);   // 從劫道口南邊的土路往西，斜上到西緣
  for (let x = 4; x <= 32; x += 5) { const y = x < 20 ? 18 : 18 + Math.round((x - 20) * .43); if (inb(x, y) && !OB[K(x, y)] && !ROAD[K(x, y)]) { OB[K(x, y)] = O.KL_STAFF; OVAR[K(x, y)] = x % 2; } }   // 拜裂教插的裂紋木杖
  for (let x = 2; x <= 30; x++) for (const dy of [-2, 3]) { const y = (x < 20 ? 20 : 20 + Math.round((x - 20) * .43)) + dy, k = K(x, y); if (inb(x, y) && !OB[k] && !ROAD[k] && h2(x, y, 2151) < .45) OB[k] = O.KL_DEADTREE; }   // 兩側全是枯樹
  OB[K(KL_XB_EXIT.x, KL_XB_EXIT.y)] = O.EXIT;
  OB[K(3, 18)] = O.SIGN; SIGNS[K(3, 18)] = '「西山深處山徑」\n往西約 10 小時，到崑崙丘的破曉最前線。\n路上沒有人煙，帶夠乾糧；霧是紅的，別在路上睡。\n—— 破曉軍團';
  return r;
}; }

/* ---------- 說明頁 ---------- */
HELP_CAT['崑崙丘'] = 4; HELP_GROUP[6].push('崑崙丘'); HELP_LEAD['崑崙丘'] = '破曉最前線與紅霧最濃的霧原；從鎮西北郊西緣的西山深處山徑往西走。';
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(); p.push(['崑崙丘', kv([
    ['怎麼去', `鎮西北郊西緣的西山深處山徑，約 ${KL.hours} 小時。全大陸紅霧最濃的地方，給練到後面的人`],
    ['紅霧', '分四級，越往西越濃：淡（12 小時侵蝕 +1）、中（5 小時）、濃（2 小時）、血霧（40 分鐘，還會被霧逼退）。營裡、傷兵營有火盆，沒有霧。驅霧香 4 小時內只累積兩成五，濾霧面罩減半'],
    ['破曉最前線', `軍需帳（驅霧香、軍糧、面罩只發給弟兄；收霧晶、玉屑）、鐵匠棚、伙房（營房通鋪 ${KL.lodge} 兩）。書記官收亡卒名牌：一塊 ${KL.tagPay} 兩、軍功 +1。軍功在軍需官那裡換東西`],
    ['亡卒', '天黑後一列亡卒在霧原上繞圈。不主動找人：擋了路、點著燈靠近、在牠們旁邊撿遺物才打。白天霧原散著名牌、斷刃、家書'],
    ['衝營', `每三天 ${KL.raidH} 點，霧裡衝出紅霧妖與合獸打營西門。${KL.raidEnd} 點前打光算守住：軍功 +2、破曉聲望 +2，三天內營裡的貨九折`],
    ['傷兵營', `懸壺社社徒以上能看診。誰都能「幫忙」（${KL.help.mins / 60} 小時、${KL.help.pay} 兩、一天一次），或把金創藥類的藥送來（照價一倍半）`],
    ['其他', '崑崙丘口有校尉守著，本事不夠的會勸回（不攔）。三危遠望看得見三危；遺址的碑上有個謎，解了拿一塊崑崙玉'],
    ['敵人', '亡卒、土螻（霧原北邊，成對）、欽原（遺址，快、毒重）、合獸（霧深處）、夜裡的紅霧妖'],
    ['特產', '崑崙玉、玉屑、青鳥羽（極少）、霧晶、破曉軍糧、驅霧香']])]);
  return p;
}; }
