'use strict';
/* V2-SC 東山・扶桑坡與萬神堂（圖代號 fusang，大區 dongshan）。廢廟群東緣的山道口清通了，往東走 8 個時辰到這張圖的西緣。
 * 由西往東爬坡：西口坡道（路邊小神龕、繫布條的樹越走越密、坡下神龕）→ 難民棚（草棚、晾的破衣、排隊的人）→ 施粥棚（大鍋、長桌、功德箱、糧袋）
 * → 萬神堂（萬神教總壇：四面開的萬神殿、無名神位、抄經房、醫棚、長老的靜室、鐘樓）→ 坡頂扶桑神木（樹根、樹洞小室、布條繩）。
 *   坡下西南是救苦隊營，東南是盧其村（桑田、蠶房、繅絲鍋）。東緣往鎮東城有青龍軍的拒馬，還不放行。
 * 勢力：萬神教（wanshen）的聲望卡（facOpen）。生人／受過一碗（入門）／自己人（聲望 15）能進的地方、能買的東西不同，門口木牌寫著。
 *   大長老石延年：受一碗（入門）、說游方客的事。三位執事：管糧盧四娘（捐糧）、管醫葉蘅（藥粥、傳授〈扶傷〉）、管救苦隊韓直（出一趟、說游方客的事）。
 * 差事（招牌「救苦」）：施粥（一鍋粥有限，隊裡有老弱、有插隊、有騙第二碗的，怎麼分有後果）、跟救苦隊出一趟（坡下找一個傷者背回來）、
 *   替無名神立神格（問難民三句家鄉小神的事 → 抄經房寫牌位 → 立在萬神殿；立了的神有一個小庇佑；從廢廟搬來的那位，祀社記得）、捐糧捐錢。
 *   晨禮：五點鐘響，全坡的人走到神木下站著（anchorOf）；你在場回精神。神木的布條：花兩兩繫一條，之後回來看得到自己那條。
 * 暗線：難民棚裡的游方客溫先生是拜裂教的人，在勸人去裂口朝聖。聽他說話、打量他（白天、夜裡）、晨禮時他不在：兩個以上的細節就能告訴大長老或韓直；
 *   告了，隔天他不見了，難民棚裡多一句傳聞。只寫勸人朝聖，不寫別的。
 * 異獸：犰狳（夜裡啃神龕的供品；見人則眠：看見人就裝死，打牠才醒）、獙獙（少見；看見之後兩天這張圖不下雨）、蠪蛭（夜裡東南林子；哭聲像嬰兒）；坡下搶糧的饑民（給一口吃的就散）。
 * 存檔 S.fsg（fsgSt 補預設）：join 受過一碗、dole 今天的施粥、doleD、res 救苦、gods {代號: n 問了幾句 / st 'w' 寫好 's' 立了}、strip {w, x, y, d}、
 *   mole { c 看到的細節, st 0／'told'／'gone', d, gd }、don {d, r}、rite 站過晨禮的日、bell、fu {d, n}、leaf {d, st}、dry 獙獙的旱到幾時、cry、seen 見聞過的異獸、si 祀社記住了。 */
const FSG_ENTRY = [1, 40], FSG_ROAD_Y = 40;
const FSGC = { lodge: 2, strip: 2, fee: 20, pot: 9, resPay: 6, leafN: 6, leafPay: 8, dry: 2880, tier2: 15, tier3: 30, join: 3, donCap: 3 };
function fsgSt() {
  if (!S.fsg) S.fsg = {};
  const d = { join: 0, dole: null, doleD: -1, res: null, gods: {}, strip: null, mole: { c: {}, st: 0, d: 0, gd: 0 }, don: { d: -1, r: 0 }, rite: -1, bell: -1, fu: { d: -1, n: 0 }, leaf: null, dry: 0, cry: -1, seen: {}, si: 0, bowl: -1 };
  for (const k in d) if (S.fsg[k] === undefined) S.fsg[k] = d[k];
  return S.fsg;
}
// 身分：0 生人、1 受過一碗、2 自己人、3 堂裡的人
const fsgTier = () => { const st = S && S.fsg; if (!st || !st.join) return 0; const r = repOf('wanshen'); return r >= FSGC.tier3 ? 3 : r >= FSGC.tier2 ? 2 : 1; };
const FSG_TIER_N = ['生人', '受過一碗', '自己人', '堂裡的人'];

/* ---------- 物品 ---------- */
Object.assign(ITEMS, {
  fsg_tea: { n: '扶桑葉茶', t: 'food', v: 6, w: 0, sat: 2, fat: -8, desc: '神木底下那幾棵小扶桑的葉子，焙乾了泡水，一口下去人就醒了。' },
  fsg_paper: { n: '桑皮紙', t: 'goods', v: 5, w: 0, desc: '桑樹皮漚爛了抄的紙，韌，透光看得見纖維。萬神堂寫牌位都用它。' },
  fsg_silk: { n: '生絲', t: 'goods', v: 12, w: 0, desc: '盧其村繅的一絞生絲，白得發亮。出了東山很值錢。' },
  fsg_fu: { n: '平安符', t: 'valuable', v: 15, w: 0, slot: 'amulet', gift: 5, desc: '黃紙紅字，對折了穿一條五色繩。萬神堂的人說：不保證什麼，保個心安。' },
  fsg_zhou: { n: '藥粥', t: 'food', v: 6, w: 0, sat: 30, heal: 15, desc: '施粥棚的大鍋裡多放了幾味草藥、兩顆紅棗。給病人吃的。' },
  fsg_bell: { n: '願鈴', t: 'valuable', v: 10, w: 0, gift: 5, desc: '一只小銅鈴，鈴下垂一條紅布，布上寫一句願。掛在神木上，風一吹就響。' },
  fsg_twig: { n: '神木落枝', t: 'material', v: 8, w: 1, desc: '扶桑神木自己掉下來的枝，木心有一道金紋。做法器的人肯出好價。' },
  fsg_leaf: { n: '桑葉', t: 'material', v: 1, w: 0, desc: '寬大的桑葉，盧其村的蠶一天要吃好幾籮。' }
});
SHL_DATA.BASES.fsg_fu = { name: '平安符', slot: 'amulet', g: '符', ic: 'fsg_fu', wt: 0, val: 15, desc: ITEMS.fsg_fu.desc };
for (const id in ITEMS) if (id.startsWith('fsg_') && !ITEMS[id].ic) ITEMS[id].ic = id;
Object.assign(SHL_DATA.ITEM_CLASS, { fsg_leaf: 'herb', fsg_zhou: 'crop', fsg_tea: 'herb' });
const FSG_SPEC = ['fsg_tea', 'fsg_paper', 'fsg_silk', 'fsg_fu', 'fsg_bell', 'fsg_twig'];   // 特產的價差由 farprice.js 照 MAPS.fusang.spec 統一算

/* ---------- 敵人 ---------- */
Object.assign(SHL_DATA.ENEMIES, {
  fsg_qiuyu: { name: '犰狳', g: '狳', lv: 14, hp: 24, dmg: [3, 6], spd: 8, armor: 4, beast: true, pat: ['atk', 'guard', 'atk'], skin: [1, 1], meat: [1, 1] },
  fsg_bibi: { name: '獙獙', g: '獙', lv: 24, hp: 30, dmg: [5, 8], spd: 15, armor: 1, beast: true, pat: ['atk', 'atk', 'guard'], skin: [1, 1], meat: [0, 1] },
  fsg_longzhi: { name: '蠪蛭', g: '蛭', lv: 42, hp: 96, dmg: [9, 14], heavy: [18, 26], spd: 9, armor: 5, beast: true, pat: ['atk', 'charge', 'bleed', 'atk'], skin: [2, 2], meat: [1, 2] },
  fsg_hungry: { name: '坡下的饑民', g: '饑', lv: 12, hp: 24, dmg: [3, 6], spd: 9, armor: 1, pat: ['atk', 'guard', 'atk'], silver: [0, 2] }
});
Object.assign(THREAT, { fsg_hungry: ['把吃的留下……', '萬神堂的粥輪不到我們，你身上有吧？', '餓死也是死，打死也是死。'] });
const FSG_CODEX = {
  fsg_qiuyu: ['c_fsg_qiuyu', '犰狳', '扶桑坡的神龕前，夜裡常有供品被啃。守夜的人說是犰狳：狀如菟而鳥喙，鴟目蛇尾，見人則眠。一照燈牠就四腳朝天，跟死了一樣。'],
  fsg_bibi: ['c_fsg_bibi', '獙獙', '坡頂林子邊見過一隻生了翅膀的狐。山裡的老人說那是獙獙，見則天下大旱。看見牠的那幾天，坡上果真一滴雨也沒下。'],
  fsg_longzhi: ['c_fsg_longzhi', '蠪蛭', '東南的林子裡，夜裡有嬰兒在哭。救苦隊的人不許人循聲去找：那是蠪蛭，九尾九首，虎爪，其音如嬰兒，是食人。']
};
for (const m in FSG_CODEX) { const [id, title, text] = FSG_CODEX[m]; if (!SHL_LORE.CODEX[id]) SHL_LORE.CODEX[id] = { cat: '異獸', title, text }; }
function fsgCodex(m) { const id = FSG_CODEX[m][0], cx = S.codex || (S.codex = []); if (!cx.includes(id)) { cx.push(id); log(`【見聞・${FSG_CODEX[m][1]}】記下了。`, 'good'); } }

/* ---------- 地點、天候、窩、採集 ---------- */
const FSG_AREAS = [
  ['萬神堂', 72, 31, 12, 9, { nocamp: '知客說：堂裡不紮營，要睡去通鋪。' }],
  ['扶桑神木', 96, 16, 15, 12, { nocamp: '神木底下不許生火。' }],
  ['施粥棚', 50, 48, 7, 7, { nocamp: '棚下排著隊，沒地方紮營。' }],
  ['難民棚', 32, 52, 10, 9, { nocamp: '棚子挨著棚子，沒有空地了。' }],
  ['救苦隊營', 19, 66, 10, 7],
  ['盧其村', 80, 65, 19, 11, { wood: '中' }],
  ['西口坡道', 11, 40, 11, 9, { wood: '少' }],
  ['扶桑坡', 56, 40, 56, 40]
];
Object.assign(AREA_ID, { 萬神堂: 'fsg_hall', 扶桑神木: 'fsg_tree', 施粥棚: 'fsg_dole', 難民棚: 'fsg_huts', 救苦隊營: 'fsg_camp', 盧其村: 'fsg_village', 西口坡道: 'fsg_road', 扶桑坡: 'fusang' });
Object.assign(SHL_DATA.WILDS, {
  fusang: { risk: '低', wood: '中', scene: '一面向日的長坡，坡頂一棵大得遮住半邊天的神木。滿坡的人，滿坡的布條。', points: [{ id: 't1', kind: 'track', enemy: 'fsg_qiuyu', max: 2, label: '小爪印' }] },
  fsg_hall: { risk: '低', wood: '少', points: [] }, fsg_tree: { risk: '低', wood: '多', points: [] }, fsg_dole: { risk: '低', wood: '少', points: [] },
  fsg_huts: { risk: '低', wood: '少', points: [] }, fsg_camp: { risk: '低', wood: '少', points: [] }, fsg_village: { risk: '低', wood: '中', points: [] }, fsg_road: { risk: '低', wood: '少', points: [] }
});
// 向日的坡：晴多雨少，清早起霧；看見獙獙之後兩天不下雨
{ const W0 = SHL_TIME.weatherHere; SHL_TIME.weatherHere = function (t, loc) {
  const w = W0(t, loc), l = loc || (S && MAPS[mapId()] && MAPS[mapId()].wx);
  if (l !== 'fusang') return w;
  if (/rain|storm/.test(w) && ((S && S.fsg && S.fsg.dry > t) || h2(Math.floor(t / 120), 5, 3490) < .35)) return 'clear';
  const hh = (t / 60) % 24; if (w === 'clear' && hh >= 4 && hh < 7 && h2(Math.floor(t / 1440), 1, 3491) < .5) return 'fog';
  return w;
}; }
const FSG_LAIRS = [
  { x: 6, y: 55, m: 'fsg_hungry', max: 2, label: '亂腳印', rad: 4, tr: [8, 53] },
  { x: 20, y: 35, m: 'fsg_qiuyu', max: 2, label: '小爪印', rad: 4, night: 1, tr: [22, 34] },
  { x: 44, y: 30, m: 'fsg_qiuyu', max: 1, label: '小爪印', rad: 3, night: 1 },
  { x: 104, y: 72, m: 'fsg_longzhi', max: 1, label: '九道尾痕', rad: 5, night: 1, tr: [101, 70] }
];
// 獙獙：少見，十天裡大概三天在坡頂林子邊
{ const l = { x: 105, y: 5, m: 'fsg_bibi', label: '狐跡', rad: 6, tr: [102, 7], fix: 1 }; Object.defineProperty(l, 'max', { get: () => (S && h2(day(), 4, 3492) < .35 ? 1 : 0), enumerable: true }); FSG_LAIRS.push(l); }
Object.assign(GN, { [O.GN_FSGLEAF]: { item: 'fsg_leaf', kind: 'herb', many: 1 }, [O.GN_FSGTWIG]: { item: 'fsg_twig', kind: 'herb' } });
const FSG_LAYOUT = { 萬神堂: [], 扶桑神木: [[O.GN_FSGTWIG, 4]], 施粥棚: [], 難民棚: [], 救苦隊營: [], 盧其村: [[O.GN_FSGLEAF, 7]], 西口坡道: [[O.GN_ZX, 1]], 扶桑坡: [[O.GN_ZX, 2], [O.GN_FSGLEAF, 1]] };

/* ---------- 位置 ---------- */
const FSG_HALL = [64, 26, 80, 36], FSG_SCRIBE = [55, 28, 61, 33], FSG_MED = [81, 31, 86, 37], FSG_QUIET = [66, 19, 72, 24];
const FSG_QUEUE = [[48, 46], [48, 47], [48, 48], [48, 49], [48, 50], [48, 51], [47, 52], [46, 52]];
const FSG_TREE_AT = [96, 19], FSG_HOLLOW_AT = [96, 20], FSG_TREE_FRONT = [96, 24];
const FSG_STRIPS = [[88, 22], [91, 23], [101, 23], [104, 22]];
const FSG_TABLET_AT = [70, 28];
const FSG_HUTS = [[24, 46], [29, 46], [35, 46], [40, 46], [26, 50], [32, 50], [38, 50], [24, 54], [30, 54], [36, 54], [27, 58], [33, 58], [39, 58]];
const FSG_RES_SPOTS = [[4, 47], [7, 63], [30, 75], [3, 30]];
const fsgIn = (r, x, y) => x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3];
// 晨禮站位：神木前的空地，三排
const FSG_RITE = []; for (let i = 0; i < 27; i++) FSG_RITE.push([88 + (i % 9) * 2, 24 + ((i / 9) | 0) * 2]);

/* ---------- 人 ---------- */
// 長相手配（lookAsIs）：教眾粗白布衣、腰繫一條五色裡的一色；難民衣衫雜亂；同圖每個人的頭／身形／持物／背至少一樣不同
const FSG_W = (o) => Object.assign({ body: 'robe', cloth: '#ece4cc', trim: '#c8c0aa', pants: '#8a8070' }, o);
const FSG_NPCS = (function () {
  const mk = (id, n, role, job, temper, o) => Object.assign({ id, n, role, job, temper, lvl: 4, per: 5, map: 'fusang', lookAsIs: 1, sleep: [21, 5] }, o);
  return [
    mk('fsg_elder', '石延年', '萬神堂的大長老', 'drifter', 'mild', { lvl: 8, per: 8, look: FSG_W({ head: 'beard', hair: '#d8d4cc', skin: 1, sash: '#e0b040', hand: 'staff', build: 'tall', beardStyle: 'long', wrinkle: 1 }),
      pos: [72, 30], bed: [67, 20], sched: [[6, 72, 30, 1], [10, 50, 47, 2], [12, 72, 30, 1], [16, 30, 52, 3], [18, 72, 30, 1], [20, 69, 22, 1]],
      lines: ['萬神堂誰都收。山上山下的神也好、沒名字的也好，都在這座殿裡。', '神明不在乎煙，在乎人。這話我信一半，另一半拿去扶人。', '粥夠喝到月底。月底以後，再想辦法。', '先讓他進來，名字等喝完粥再問。', '四娘又來算帳了。你等一下——四娘，我知道。', '昨天又收了七個。床呢？先睡殿裡，再說。', '鎮東的顏典籍託人來問一本書，我想不起放哪了。'],
      warm: ['說實話，我撐不住了。這話你聽聽就好。', '你來了，我就不用自己扛那袋米。', '堂裡的人叫我長老，其實我只是收得比較多。'] }),
    mk('fsg_grain', '盧四娘', '管糧的執事', 'trader', 'stingy', { look: FSG_W({ head: 'bun', hair: '#3a3028', skin: 2, body: 'apron', cloth: '#e0d8c0', sash: '#3a8a4a', hand: 'abacus', build: 'stout' }),
      pos: [44, 46], bed: [44, 49], sched: [[6, 44, 46, 1], [12, 51, 48, 2], [14, 44, 46, 1], [19, 44, 49, 1]],
      lines: ['一袋米四十碗，一天要出三袋。你算算，還剩幾天。', '捐錢我記帳，捐糧我也記帳。賬上沒有的，我不認。', '長老一天收七個，就是一天多七碗。他不算，我算。', '阿嬤又給稠的了。稠的一碗，抵稀的一碗半。', '你也要吃？那就是今天第三百零九碗。', '我叔在盧其村繅絲，他的米我也按市價記。'],
      warm: ['你那份我記在「進」那一欄了，少見。', '帳上說撐到月底。帳上不說的，我自己掏。', '你要是捐米，記你名字，不記也行。'] }),
    mk('fsg_doc', '葉蘅', '管醫的執事', 'herb', 'frank', { look: FSG_W({ head: 'kerchief', hat: '#3a8a4a', hair: '#2a2420', skin: 0, body: 'gown', sash: '#3a5a9a', back: 'box', build: 'thin' }), shop: 'fsg_med',
      pos: [84, 34], bed: [82, 33], sched: [[6, 84, 34, 1], [11, 26, 52, 3], [13, 84, 34, 1]],
      lines: ['醫棚只有六張床，躺了十一個人。你沒病就別往裡擠。', '神保不保佑我不知道，傷口洗乾淨是真的會好。', '坐下。舌頭。……行了，回去多喝水。', '韓直又背回來兩個。床呢？讓他自己躺地上。', '鎮東城的梅河大夫捎過兩回藥，不夠。', '燒過的布才能包傷口，別拿你的衣角。'],
      warm: ['你手穩，幫我按著他的腿。', '韓直那人嘴臭，背人倒是沒摔過一個。', '我上回罵你，是你差點把病氣帶進棚。'] }),
    mk('fsg_team', '韓直', '管救苦隊的執事', 'hunter', 'hot', { lvl: 7, per: 6, look: FSG_W({ head: 'band', hat: '#c8402a', hair: '#2a2420', skin: 3, body: 'short', cloth: '#d8d0b8', pants: '#4a4438', sash: '#c8402a', back: 'pack', build: 'stout', beardStyle: 'stubble', scar: 1 }),
      pos: [17, 66], bed: [19, 64], sched: [[6, 17, 66, 1], [9, 8, 46, 3], [11, 17, 66, 1], [17, 14, 42, 2], [19, 17, 66, 1]], brave: 1,
      lines: ['救苦隊一天出兩趟。坡下躺著的，背得回來就背。', '嘴上念神有什麼用，扛擔架的手不夠。', '今天第二趟！有手的跟我走！', '葉蘅嫌我背得多。背少了，她又要罵誰？', '小滿那小子腿短，跑得倒比誰都快。', '東南林子夜裡學孩子哭，誰去我打斷誰的腿。'],
      warm: ['兄弟，下回出趟你走前頭，我信你。', '你背過人，就知道人有多沉。', '葉蘅那張嘴……你別往心裡去，她是急。'] }),
    mk('fsg_porridge', '阿嬤', '施粥棚的粥婆', 'trader', 'mild', { look: FSG_W({ head: 'kerchief', hat: '#e8e2d0', hair: '#d8d4cc', skin: 2, body: 'apron', cloth: '#c8c0aa', hand: 'ladle', build: 'stoop', wrinkle: 1 }),
      pos: [48, 44], bed: [44, 48], sched: [[5, 48, 44, 0]],
      lines: ['這鍋粥煮了三年，沒停過一天火。', '稠的給老的小的，稀的給有力氣的。插隊的，我認得。', '吃了沒？沒吃先來一碗，話等喝完再說。', '你這臉色，像米下得少的粥，稀。', '四娘說我舀得太滿。滿的才叫一碗。', '柴老漢不愛說話，喝粥倒是一口不剩。', '鍋底那層焦的最香，留給乾活的。'],
      warm: ['鍋巴給你留了一塊，揣著，別讓人看見。', '孩子，你瘦了。來，稠的。', '我家鄉的粥放紅棗，這裡沒有，放桑葚也行。'] }),
    mk('fsg_guest', '善兒', '萬神堂的知客', 'drifter', 'quiet', { look: FSG_W({ head: 'topknot', hair: '#1e1a1e', skin: 1, sash: '#e0b040', hand: 'book' }), shop: 'fsg_hall', lodge: FSGC.lodge,
      pos: [70, 38], bed: [73, 34], sched: [[6, 70, 38, 0]],
      lines: ['規矩在木牌上：生人看殿、領粥。', '受過一碗的進抄經房、醫棚；自己人才進靜室。', '兇名在外的、身上有火印的，萬神堂不收。', '長老又收了人。通鋪的蓆子我再去借。', '鞋脫在門外。殿裡的地是早上擦的。'],
      warm: ['你是自己人了。靜室的門，你推得開。', '長老今天沒吃飯。你勸勸他。'] }),
    mk('fsg_scribe', '阿竹', '抄經房的抄經生', 'drifter', 'timid', { look: FSG_W({ head: 'cap', hat: '#5a4a38', hair: '#2a2420', skin: 1, body: 'gown', cloth: '#e8e2d0', sash: '#3a5a9a', build: 'thin' }), shop: 'fsg_scribe',
      pos: [58, 30], bed: [56, 32], sched: [[6, 58, 30, 1]],
      lines: ['一位神一塊牌。名字、管什麼、怎麼供，缺一樣寫不下去。', '桑皮紙寫了不會爛，比人活得久。', '如果……一位神沒有名字，它聽得見人叫它嗎？', '這個「霽」字我練了三天，給雨後那位用的。', '堂主說牌子不能亂寫。所、所以我寫得很小。', '石頭帶來的那塊石頭上有字，我看不全。'],
      warm: ['你看，這塊牌子是我取的名：「守門小神」。', '只給你看。這疊沒名字的，我都替它們想好了。', '如果我寫錯了字，神會不會怪我？你說呢。'] }),
    mk('fsg_old', '柴老漢', '從北山逃來的老漢', 'drifter', 'quiet', { look: { head: 'furcap', hat: '#6a5a44', hair: '#c8c4bc', skin: 2, body: 'rag', cloth: '#7a6a56', pants: '#4a4038', hand: 'cane', build: 'stoop', wrinkle: 1, beardStyle: 'full' }, fsgGod: 'bei',
      pos: [26, 48], bed: [25, 48], sched: [[6, 26, 48, 1], [7, ...FSG_QUEUE[6], 0], [9, 26, 48, 1]],
      lines: ['俺們單狐那邊，雪蓋過房頂，燒的是松明。', '這兒暖和是暖和，就是人太多，晚上睡不著。', '俺們那兒的雪是乾的，抓一把不黏手。', '阿嬤的粥，稠。俺不說，她也知道。', '北邊的路，誰知道通了沒。', '這裡的雨，下到骨頭裡。俺寧可要雪。'],
      warm: ['你要往北走？記著，雪亮的地方別踩，底下是冰。', '俺孫子跟你一般高。在冰牆那邊。', '坐。俺這兒沒什麼，有口熱水。'] }),
    mk('fsg_wife', '紅姑', '從南山逃來的嫂子', 'drifter', 'frank', { look: { head: 'bun', hair: '#2a2018', skin: 1, body: 'dress', cloth: '#a8482a', pants: '#4a3430', back: 'bundle', hairpin: '#e0b040' }, fsgGod: 'nan',
      pos: [36, 52], bed: [35, 52], sched: [[6, 36, 52, 1], [16, ...FSG_QUEUE[7], 0], [18, 36, 52, 1]],
      lines: ['青丘的紅葉這時候該落了，滿山都是。', '我家那口子跟救苦隊出去了。他說，人家救過咱，咱也得還。', '韓直罵人兇，我家那口子就服他。', '青丘的狐狸偷雞，這裡的犰狳偷供品，一個樣。', '你喝過桂酒沒有？青丘的，一口就醉。'],
      warm: ['你人好。回青丘那天，我請你喝桂酒。', '我家那口子說你背人背得穩。'] }),
    mk('fsg_boy', '石頭', '從廢廟群逃上來的少年', 'drifter', 'muddle', { look: { head: 'short', hair: '#2a2420', skin: 2, body: 'rag', cloth: '#5a6a4a', pants: '#3a3430', back: 'basket', build: 'thin' }, fsgGod: 'dong',
      pos: [31, 56], bed: [30, 56], sched: [[6, 31, 56, 2], [11, 21, 66, 2], [14, 31, 56, 2]],
      lines: ['我背簍裡那塊石頭是從杜父廟搬來的，祀社的人不知道。', '溫先生說，往西走到裂口那邊，有火、有飯，不用排隊。', '阿竹哥說石頭上的字是「子」，還是「丑」？我忘了。', '我家在廢廟群，竹山村再往東。……還是往北？', '犰狳一見人就裝死。我抓過一隻，牠現在還在裝。'],
      warm: ['你要不要摸摸這塊石頭？杜父廟的神，很靈。', '溫先生說的那個裂口，你去過嗎？'] }),
    mk('fsg_mole', '溫先生', '難民棚裡的游方客', 'drifter', 'mild', { look: { head: 'hood', hair: '#2a2420', skin: 1, body: 'robe', cloth: '#4a4048', trim: '#7a1e1e', pants: '#2e2a2c', hand: 'staff', build: 'tall', eye: 'narrow' }, sleep: [23, 6], norite: 1,
      pos: [40, 50], bed: [41, 52], sched: [[6, 40, 50, 1], [12, 34, 48, 2], [15, 40, 50, 1], [20, 30, 52, 2]],
      lines: ['這裡的粥，喝得了一時，喝不了一世。', '上面的不要我們了，底下的還要。……人總得有個去處。', '長老收人收得歡，米從哪來，他想過沒有？', '萬神都保佑，那就是哪位都不管。', '排隊排了三年，隊伍越排越長。這叫有盼頭？', '石頭那孩子問我裂口有什麼。我說，有飯。'],
      warm: ['你倒是個肯動手的。這坡上不多。', '我說話難聽。可你也沒走。', '我在等一個人。……別問是誰。'] }),
    mk('fsg_silkwife', '桑嫂', '盧其村養蠶的', 'farm', 'frank', { look: { head: 'kerchief', hat: '#8a9a5a', hair: '#2a2420', skin: 2, body: 'apron', cloth: '#7a8a5a', pants: '#4a4434', hand: 'basket' }, shop: 'fsg_silk',
      pos: [90, 73], bed: [88, 61], sched: [[5, 90, 73, 1], [9, 72, 65, 3], [12, 90, 73, 1], [19, 88, 61, 1]],
      lines: ['家家門前掛小神牌。萬神堂的人來收過，我們自己留著。', '蠶一天吃好幾籮葉子，採不完的。', '難民可憐是可憐，桑葉少了一籮，我找誰去？', '公公繅絲一輩子，手比蠶絲還細。', '夏天桑葚紫了，誰摘都行，別折枝。'],
      warm: ['你幫我採過葉子，桑葚隨你摘。', '公公說你手腳勤快，這話他很少說。'] }),
    mk('fsg_reeler', '老盧頭', '盧其村繅絲的老翁', 'farm', 'quiet', { look: { head: 'bald', hair: '#aaaaaa', skin: 3, body: 'vest', cloth: '#6a5a44', pants: '#3a3430', hand: 'pipe', build: 'thin', beardStyle: 'long', wrinkle: 1 },
      pos: [95, 73], bed: [95, 61], sched: [[5, 95, 73, 1], [19, 95, 61, 1]],
      lines: ['生絲往西賣，到灰窯翻一倍。路上有命走才算。', '萬神堂的人吃我們的米，也替我們扛過病人。扯平。', '四丫頭在堂裡管糧。算帳，像她娘。', '水要熱，不能滾。繭一滾就爛。'],
      warm: ['絲頭你拿去，紮傷口比布好。', '四丫頭跟我說起你。她很少說人。'] }),
    mk('fsg_rescuer', '小滿', '救苦隊的隊員', 'porter', 'alert', { look: { head: 'douli', hat: '#c8b880', hair: '#2a2420', skin: 1, body: 'short', cloth: '#d8d0b8', pants: '#4a4438', back: 'pole', sash: '#3a8a4a' },
      pos: [15, 65], bed: [12, 64], sched: [[6, 15, 65, 1], [9, 6, 47, 3], [11, 15, 65, 1]],
      lines: ['擔架兩個人扛，坡又陡，下來一趟腿就軟了。', '晚上別往東南的林子去。那裡有東西學孩子哭。', '韓頭說，背人先看腳，腳冷了的先背。', '我數過，坡道一共兩百一十三級。'],
      warm: ['下回出趟叫上你，你扛前頭。', '韓頭罵你了沒？他罵誰就是看得起誰。'] }),
    mk('fsg_qing', '祁小山', '鎮東路口的哨兵', 'soldier', 'alert', { lvl: 8, look: { head: 'helmet', hair: '#222222', skin: 2, body: 'armor', cloth: '#2e7a78', hand: 'spear' }, sleep: null, norite: 1, brave: 1,
      pos: [107, 44], sched: [[0, 107, 44, 0]],
      lines: ['往鎮東城的路還沒開。上頭有令，過幾天再說。', '萬神堂的人好，軍裡的糧也是他們募的。', '（吸了吸鼻子）阿嬤的粥，今天放了什麼？', '站崗不能喝粥。上頭有令。……可是好香。'] }),
    // 排隊的人：飯點（7～9、16～18）真的排在施粥棚前
    ...[['q1', { head: 'wild', hand: 'bowl', build: 'thin', body: 'rag', cloth: '#6a5a44' }, '排隊的難民'], ['q2', { head: 'kerchief', hat: '#7a6a4a', hand: 'bowl', back: 'bundle', body: 'dress', cloth: '#6a5a8a' }, '排隊的婦人'],
      ['q3', { head: 'twin', body: 'kid', cloth: '#c85a4a', kid: 1 }, '排隊的孩子'], ['q4', { head: 'long', hair: '#d8d4cc', hand: 'cane', build: 'stoop', body: 'rag', cloth: '#5a4a3a', wrinkle: 1 }, '排隊的老婦'],
      ['q5', { head: 'band', hat: '#5a4a38', hand: 'bowl', back: 'pack', build: 'stout', body: 'tunic', cloth: '#7a6a4a' }, '排隊的漢子']].map(([k, lk, role], i) => {
      const hut = FSG_HUTS[i * 2 + 1], home = [hut[0], hut[1] + 2], q = FSG_QUEUE[i + 1];
      return mk('fsg_' + k, ['喬二', '穆三嫂', '豆子', '梁婆', '雷大柱'][i], role, lk.kid ? 'kid' : 'drifter', ['timid', 'quiet', 'muddle', 'mild', 'hot'][i], { lvl: 2, per: 3, look: Object.assign({ hair: '#3a3028', skin: i % 4, pants: '#3a3430' }, lk),
        pos: home, bed: home, sched: [[5, ...home, 2], [7, ...q, 0], [9, ...home, 3], [16, ...q, 0], [18, ...home, 2]],
        lines: [['北山來的、南山來的，排在一條隊裡，誰也不比誰多一碗。', '昨天輪到我，鍋見底了。', '我、我是灰窯原來的。窯裡還有一窯碗沒出。', '那窯碗……現在大概都裂了吧。'], ['孩子他爹在救苦隊，我排兩個人的份……不，我只拿一碗。', '這包是炎州的稻種。有了地，就種下去。', '出來第一百一十二天。我每天數。'], ['阿嬤給我的是稠的！', '我排第三個！前面是梁婆婆。', '我會數到一百，可是隊伍有兩百個人。', '犰狳會裝死，我也會，你看！'], ['老了，走不動了，在這裡等著就好。', '我孫子在鎮西城當兵，白虎軍的。信半年沒來了。', '醫棚裡躺著一個鎮西的老魏，跟我同鄉。', '鎮西的冬天乾，這兒的冬天濕，膝蓋受不了。'], ['有力氣的該去扛擔架，我知道。先喝了這碗。', '我在招搖打了二十年魚，這坡上連條溝都沒有！', '鎮東城外有海，等路開了，我去那邊撒網。', '這粥稀得照見我的臉！……算了，謝了阿嬤。']][i] });
    })
  ];
})();
for (const d of FSG_NPCS) { DEF[d.id] = d; AFF_GIFT[d.id] = GIFT_JOB[d.job] || GIFT_JOB.drifter; }
// 救苦的傷者（出一趟才有）
DEF.fsg_hurt = { id: 'fsg_hurt', n: '倒在坡下的人', role: '走不動的傷者', job: 'drifter', temper: 'timid', lvl: 2, per: 2, map: 'fusang', lookAsIs: 1, fsgHurt: 1,
  look: { head: 'short', hair: '#3a3028', skin: 3, body: 'tunic', cloth: '#6a6250', pants: '#3a3430', blood: 1, build: 'stoop' }, pos: FSG_RES_SPOTS[0], sched: [[0, ...FSG_RES_SPOTS[0], 0]], lines: ['……水……', '腿……動不了了……', '你是萬神堂的？……帶我上去……'] };
AFF_GIFT.fsg_hurt = GIFT_JOB.drifter;
LW_REG.fusang = { c: ['#ece4cc', '#c8c0aa', '#a8482a', '#6a5a44', '#7a8a5a'], p: ['#4a4038', '#3a3430'], y: ['#ece4cc', '#c8402a', '#e0b040'], h: ['kerchief'], b: [] };
LW_FAC.unshift([/萬神|執事|大長老|知客|粥婆|抄經|救苦/, { c: ['#ece4cc', '#e0d8c0'], y: ['#e8e2d0', '#c8402a'], t: '#c8402a' }]);
// 借宿：難民棚邊的通鋪
{ const L0 = fzLodge; fzLodge = function (e) {
  if (e.def !== 'fsg_guest') return L0(e);
  const no = lawRefuse(e); if (no) { log(no, 'npc'); return false; }
  const c = lodgeCost(DEF[e.def].lodge); if (P.gold < c) { log('銀兩不夠。', 'bad'); return false; }
  P.gold -= c; log(`你付了 ${c} 兩。通鋪擠了二十幾個人，各地的口音，打呼的、說夢話的；可是暖和。`, 'sys'); sleepUntilMorning({ bunk: 1 }); return true;
}; }

/* ---------- 晨禮：五點鐘響，全坡的人走到神木下站一刻 ---------- */
const FSG_RITE_IDS = FSG_NPCS.filter(d => !d.norite).map(d => d.id);
const fsgRiteNow = (h) => h === 5 && mapId() === 'fusang';
{ const A0 = anchorOf; anchorOf = function (d, h) { if (d && d.map === 'fusang' && fsgRiteNow(h)) { const i = FSG_RITE_IDS.indexOf(d.id); if (i >= 0) return [5, ...FSG_RITE[i], 0]; } return A0(d, h); }; }

/* ---------- 店 ---------- */
Object.assign(SHOPS, {
  fsg_hall: { n: '萬神堂法物處', buys: [], stock: [['fsg_fu', 4, 15], ['fsg_bell', 4, 10], ['fsg_tea', 6, 6]] },
  fsg_med: { n: '萬神堂醫棚', buys: ['herb'], stock: [['fsg_zhou', 6, 6], ['pot_hp', 3, 12]].filter(r => ITEMS[r[0]]) },
  fsg_scribe: { n: '抄經房', buys: [], stock: [['fsg_paper', 8, 5]] },
  fsg_silk: { n: '盧其村的蠶房', buys: ['herb'], stock: [['fsg_silk', 4, 12], ['fsg_leaf', 8, 1], ['fsg_tea', 4, 6]] }
});
Object.assign(SHOP_CASH, { fsg_hall: 60, fsg_med: 50, fsg_scribe: 30, fsg_silk: 80 });
const FSG_SHOPS = ['fsg_hall', 'fsg_med', 'fsg_scribe', 'fsg_silk'];
// 專賣要身分：平安符、桑皮紙要受過一碗；藥粥要自己人
const FSG_LOCK = { fsg_fu: 1, fsg_paper: 1, fsg_zhou: 2 };
{ const B0 = buy; buy = function (e, i, n) {
  const sh = shopOf(e), s = sh && S.shops[sh] && S.shops[sh][i];
  if (s && FSG_SHOPS.includes(sh) && FSG_LOCK[s.id] && fsgTier() < FSG_LOCK[s.id]) return `「${ITEMS[s.id].n}只給${FSG_TIER_N[FSG_LOCK[s.id]]}的人。」（現在：${FSG_TIER_N[fsgTier()]}）`;
  return B0(e, i, n);
}; }
PRICE_MULTS.push((e, id) => (fsgTier() >= 3 && FSG_LOCK[id] && FSG_SHOPS.includes(shopOf(e)) ? 0.8 : 1));
{ const C0 = canTrade; canTrade = function (e) { if (shopOf(e) === 'fsg_hall' && typeof cultIn === 'function' && cultIn()) return '善兒看了一眼你手腕上的火印，搖搖頭：「萬神堂的東西，不賣給淵門的人。」'; return C0(e); }; }

/* ---------- 勢力：萬神教的聲望卡 ---------- */
facOpen('wanshen', { col: '#e8dcb8', emblem: FSG_EMB,
  perks: [[FSGC.join, 'ui_rep', '受一碗', `做過一件差事（施粥、救苦、捐），聲望 ${FSGC.join} 起就能找大長老受一碗：進抄經房與醫棚、買平安符與桑皮紙、替無名神立神格。`],
    [FSGC.tier2, 'potion', '自己人', '受過一碗、聲望 15：進長老的靜室、在醫棚買藥粥、跟葉執事學〈扶傷〉。'],
    [FSGC.tier3, 'ui_coin', '堂裡的人', '平安符、桑皮紙、藥粥八折；晨禮站在神木下多回一點精神。']],
  how: [['ui_quest', '施粥 +1～4'], ['potion', '救苦 +3'], ['star', '立神格 +3'], ['ui_coin', '捐糧捐錢'], ['ui_rumor', '說游方客的事 +3']] });

/* ---------- 施粥：一鍋粥有限，隊裡有老弱、插隊的、騙第二碗的 ---------- */
const FSG_DOLE_T = {
  old: ['一個老人，手抖得端不穩碗。', 'need'], sick: ['一個咳個不停的婦人，臉黃得像蠟。', 'need'], kid: ['一個孩子，踮著腳把碗舉得高高的。', 'need'],
  man: ['一個壯年漢子，餓得兩頰都凹了。', 'man'], cut: ['一個人從旁邊擠進來，後頭的人罵開了。', 'cut'], twice: ['一個人遞上碗——碗是濕的，嘴角還黏著米粒。', 'twice']
};
const FSG_DOLE_ACT = { thick: ['給稠的', 1.5], full: ['給一碗', 1], half: ['給半碗', .5], back: ['請他回隊尾', 0], no: ['不給', 0] };
const FSG_DOLE_PTS = { need: { thick: 2, full: 1, half: 0, no: -2, back: -1 }, man: { thick: 0, full: 1, half: 1, no: -1, back: -1 }, cut: { thick: -1, full: -1, half: -1, no: 0, back: 1 }, twice: { thick: -2, full: -2, half: -2, no: 2, back: 1 } };
function fsgDoleWhy() { const st = fsgSt(), h = hour(); if (st.doleD === day()) return '今天幫過了'; if (h < 6 || h >= 19) return '飯點才施粥（6～19 點）'; return ''; }
function fsgDoleStart() {
  const st = fsgSt(), w = fsgDoleWhy(); if (w) return log(w + '。', 'bad');
  const q = ['old', 'sick', 'kid', 'man', 'man', 'man', 'cut', 'twice'];
  for (let i = q.length - 1; i > 0; i--) { const j = Math.floor(h2(day(), i, 3493) * (i + 1)); [q[i], q[j]] = [q[j], q[i]]; }
  st.doleD = day(); st.dole = { pot: FSGC.pot, q, i: 0, score: 0, moved: {} };
  log(`粥婆把大勺塞到你手裡：「一鍋 ${FSGC.pot} 勺，排了 ${q.length} 個人。你看著分。」`, 'sys'); fsgDoleNext();
}
function fsgDoleNext() {
  const D = fsgSt().dole; if (!D) return;
  if (D.i >= D.q.length || D.pot < .5) return fsgDoleEnd();
  const t = D.q[D.i], [desc] = FSG_DOLE_T[t], front = S.ents.find(e => e.def === 'fsg_q1' && !e.dead);
  if (front) UI.emote(front, '…');
  const opts = Object.keys(FSG_DOLE_ACT).filter(a => a !== 'back' || !D.moved[D.i]).map(a => { const [n, c] = FSG_DOLE_ACT[a]; return [c ? `${n}（${c} 勺）` : n, c > D.pot ? null : () => fsgDoleAct(a)]; });
  UI.choice(`施粥（鍋裡還有 ${D.pot} 勺）`, `排在第 ${D.i + 1} 個，後頭還有 ${D.q.length - D.i - 1} 個。\n${desc}`, opts);
}
function fsgDoleAct(a) {
  const D = fsgSt().dole; if (!D || D.i >= D.q.length) return;
  const t = D.q[D.i], k = FSG_DOLE_T[t][1], c = FSG_DOLE_ACT[a][1]; if (c > D.pot) return;
  D.pot = Math.round((D.pot - c) * 10) / 10; D.score += FSG_DOLE_PTS[k][a];
  if (a === 'back') { D.moved[D.q.length] = 1; D.q.push(k === 'cut' ? 'man' : t); }   // 插隊的回到隊尾，照一般人排
  const say = { thick: '你從鍋底撈了一勺稠的。', full: '你舀了滿滿一碗。', half: '你舀了半碗。', back: '你指了指隊尾。', no: '你把勺子收了回來。' }[a];
  log(say + (k === 'twice' && c ? '後頭有人喊：「他剛喝過了！」' : k === 'need' && a === 'no' ? '粥婆在旁邊嘆了一口氣。' : ''), k === 'twice' && c ? 'bad' : 'sys');
  D.i++; fsgDoleNext();
}
function fsgDoleEnd() {
  const st = fsgSt(), D = st.dole; if (!D || D.done) return;
  let left = 0; for (let i = D.i; i < D.q.length; i++) { const k = FSG_DOLE_T[D.q[i]][1]; if (k === 'need') { D.score -= 2; left++; } else if (k === 'man') { D.score -= 1; left++; } }
  D.done = 1; D.left = left;
  const r = D.score >= 9 ? 4 : D.score >= 6 ? 2 : D.score >= 3 ? 1 : 0;   // 全給一碗、不給喝過的大約 6～7 分
  if (r) { facRep('wanshen', r, '幫著施粥'); addItem('fsg_zhou', 1); }
  log(left ? `鍋見底了，還有 ${left} 個人沒喝到。${r ? '' : '粥婆什麼也沒說，把空鍋拖去洗。'}` : `一鍋粥分完了，排隊的人都喝上了。${r ? '粥婆塞給你一碗藥粥：「留著。」' : ''}`, r ? 'good' : 'bad');
  UI.refresh();
}

/* ---------- 救苦：跟救苦隊出一趟 ---------- */
function fsgResWhy() { const r = fsgSt().res; if (r && r.d === day() && r.st === 'done') return '今天出過了'; if (r && r.st === 'go') return '人還在坡下等'; if (r && r.st === 'carry') return '先把人交給韓直'; return ''; }
function fsgResStart() {
  const st = fsgSt(), w = fsgResWhy(); if (w) return log(w + '。', 'bad');
  const at = FSG_RES_SPOTS[(day() + (st.resN || 0)) % FSG_RES_SPOTS.length];
  st.res = { d: day(), st: 'go', at }; st.resN = (st.resN || 0) + 1;
  if (mapId() === 'fusang') fsgHurtSpawn();
  return `「${fsgSpot(at)}那邊躺著一個，爬不動了。小滿腳崴了，你替他去。背回來交給我。」`;
}
const fsgSpot = (at) => at[0] < 10 && at[1] < 50 ? '西口坡道往廟群的路邊' : at[1] > 70 ? '坡下的溝裡' : at[1] < 35 ? '西北的林子邊' : '坡下的亂石堆';
function fsgHurtSpawn() {
  const r = fsgSt().res; if (!r || r.st !== 'go' || S.ents.some(e => e.def === 'fsg_hurt' && !e.dead)) return;
  DEF.fsg_hurt.pos = r.at.slice(); DEF.fsg_hurt.sched = [[0, r.at[0], r.at[1], 0]];
  const e = mkNpc(DEF.fsg_hurt); placeNear(e, r.at[0], r.at[1]); S.ents.push(e);
  if (h2(day(), 2, 3494) < .5) { const f = spawnFoe('fsg_hungry', e.x + 3, e.y); placeNear(f, f.x, f.y); f.hx = f.x; f.hy = f.y; }
}
function fsgCarry(e) {
  const r = fsgSt().res; if (!r || r.st !== 'go') return '';
  if (!passTime(15, { fat: 6 })) return '你被打斷了。';
  r.st = 'carry'; const i = S.ents.indexOf(e); if (i >= 0) S.ents.splice(i, 1);
  log('你替他把腿上的傷紮緊，背上肩。他輕得像一捆柴。', 'sys'); UI.refresh(); return '';
}

/* ---------- 立神格：問難民三句家鄉小神的事 → 抄經房寫牌位 → 立在萬神殿 ---------- */
const FSG_GODS = {
  bei: { who: 'fsg_old', n: '火塘婆', home: '北山單狐', k: 'hp', v: 8, fx: '生命上限 +8', q: ['「火塘婆？管灶膛那口火的。冬天夜裡，火不能滅。」', '「長什麼樣誰也沒見過。灶上留一撮鹽，就是給她的。」', '「不用香。臘月往灶裡添一塊松明，就算供過了。」'] },
  nan: { who: 'fsg_wife', n: '紅葉郎', home: '南山青丘', k: 'spd', v: 4, fx: '腳程 +4%', q: ['「紅葉郎是管山路的。紅葉落滿山的時候，人最容易走迷。」', '「他是個年輕後生的樣子，背一捆柴，走在人前頭。」', '「進山前在路口的樹上綁一片紅葉，說一聲『借路』。」'] },
  dong: { who: 'fsg_boy', n: '石頭公', home: '東山杜父山', k: 'armor', v: 1, fx: '護甲 +1', si: 1, q: ['「石頭公？就是我背簍裡這塊。杜父廟旁邊供了好多年。」', '「他管擋。山上滾石頭下來，他先擋著。」', '「供他就是摸一摸，跟他說今天平安。……祀社的人不知道我搬走了他。」'] }
};
const fsgGod = (id) => fsgSt().gods[id] || (fsgSt().gods[id] = { n: 0, st: 0 });
function fsgAsk(id) {
  const g = fsgGod(id), G0 = FSG_GODS[id]; if (g.n >= 3) return `「${G0.n}的事，我都跟你說了。」`;
  passTime(10, {}); const line = G0.q[g.n]; g.n++;
  if (g.n === 3) log(`問全了：${G0.home}的「${G0.n}」——名字、管什麼、怎麼供。可以拿去抄經房寫牌位了。`, 'good');
  return line;
}
function fsgWriteWhy(id) { const g = fsgGod(id); if (fsgTier() < 1) return '要受過一碗'; if (g.n < 3) return `還沒問全（${g.n}／3）`; if (g.st) return '寫過了'; if (!countItem('fsg_paper')) return '要一張桑皮紙'; return ''; }
function fsgWrite(id) {
  const w = fsgWriteWhy(id); if (w) return w + '。';
  takeItems('fsg_paper', 1); passTime(30, { fat: 2 }); fsgGod(id).st = 'w';
  return `阿竹磨了墨，照你說的一句一句寫：「${FSG_GODS[id].home}・${FSG_GODS[id].n}」。寫好了，拿去殿裡立。`;
}
function fsgSet(id) {
  const g = fsgGod(id), G0 = FSG_GODS[id]; if (g.st !== 'w') return;
  g.st = 's'; passTime(10, {}); facRep('wanshen', 3, '立了神格');
  const n = fsgSetN(); if (CUR_MAP === 'fusang') mapSet(K(...FSG_TABLET_AT), O.FSG_TABLETS, n);
  const who = DEF[G0.who].n;
  log(`你把「${G0.n}」的牌位立在萬神殿的架上。${who}跪下去，磕了三個頭。往後每天早上，他都在牌位前替你念一句。（${G0.fx}）`, 'good');
  if (G0.si) { const ds = dsSt(); ds.rep = Math.max(0, ds.rep - 2); fsgSt().si = 1; log('石頭公是從杜父廟搬來的。廢廟群的祀社會記得這件事（祀社好感 −2）。', 'bad'); }
  UI.float(FSG_TABLET_AT[0], FSG_TABLET_AT[1], G0.n, '#e0b040'); UI.refresh();
}
const fsgSetN = () => Object.keys(FSG_GODS).filter(id => S && S.fsg && S.fsg.gods[id] && S.fsg.gods[id].st === 's').length;
// 小庇佑：立了的神各一樣（接在 affixSum）
function fsgBless(k) { if (!S || !S.fsg) return 0; let v = 0; for (const id in FSG_GODS) { const G0 = FSG_GODS[id]; if (G0.k === k && S.fsg.gods[id] && S.fsg.gods[id].st === 's') v += G0.v; } return v; }
{ const AS0 = affixSum; affixSum = function (k) { return AS0(k) + fsgBless(k); }; }
// 祀社的社正記得石頭公
{ const A0 = dsAct; dsAct = function (e, act) {
  if (act === 'ds_east') return '「山道清通了。往東八個時辰是扶桑坡，萬神堂在那裡；再過去才是鎮東城，那段還沒開。」';
  const r = A0(e, act); return act === 'ds_rep' && S.fsg && S.fsg.si ? r + '「……聽說杜父山的石頭公，被人搬去扶桑坡立了牌。什麼都拜，等於什麼都不敬。」' : r;
}; }

/* ---------- 暗線：游方客 ---------- */
const fsgClues = () => Object.keys(fsgSt().mole.c).length;
function fsgEye(e) {
  const M = fsgSt().mole, h = hour();
  if (h >= 20 || h < 5) { M.c.night = 1; return '夜裡他沒睡，蹲在一個棚子口，跟裡頭的人小聲說話。你聽見「裂口」「長明的火」幾個字。'; }
  M.c.cord = 1; return '他的衣裳比難民乾淨。袖口底下，手腕上纏著一圈暗紅的繩，打的結你在別處見過——拜裂教的人這樣綁。';
}
function fsgTell(e) {
  const M = fsgSt().mole; if (M.st || fsgClues() < 2) return '';
  M.st = 'told'; M.d = day(); facRep('wanshen', 3, '說了游方客的事');
  if (typeof cultIn === 'function' && cultIn()) log('……淵門的人遲早會知道，是誰開的口。', 'bad');
  return e.def === 'fsg_elder' ? '大長老聽完，閉了一會兒眼睛：「不趕人，萬神堂不趕人。……我去跟他說幾句話。」' : '韓直把擔架往地上一擱：「我就說那人不對勁。今晚我去找他。」';
}

/* ---------- 頭上按鈕 ---------- */
Object.assign(HB, { fsg_join: ['ui_rep', '受一碗'], fsg_dole: ['ui_quest', '施粥'], fsg_bowl: ['potion', '領粥'], fsg_res: ['ui_quest', '出一趟'], fsg_give: ['potion', '交人'],
  fsg_carry: ['potion', '背回去'], fsg_ask: ['ui_rumor', '問家鄉的神'], fsg_write: ['star', '寫牌位'], fsg_eye: ['ui_rumor', '打量他'], fsg_listen: ['ui_rumor', '聽他說'],
  fsg_tell: ['ui_rumor', '說游方客的事'], fsg_leaf: ['ui_quest', '採桑葉'], fsg_rule: ['ui_rumor', '問規矩'], fsg_qing: ['ui_rumor', '問東邊'] });
function fsgOpt(e) {
  const st = fsgSt(), id = e.def, d = DEF[id], o = [];
  if (id === 'fsg_elder') { if (!st.join) o.push({ act: 'fsg_join', label: '受一碗', extra: fsgJoinWhy() || '入萬神教', dis: !!fsgJoinWhy() }); }
  if ((id === 'fsg_elder' || id === 'fsg_team') && !st.mole.st && fsgClues() >= 2) o.push({ act: 'fsg_tell', label: '說游方客的事', extra: `看到 ${fsgClues()} 處不對` });
  if (id === 'fsg_porridge') { o.push({ act: 'fsg_dole', label: '幫忙施粥', extra: fsgDoleWhy() || `一鍋 ${FSGC.pot} 勺`, dis: !!fsgDoleWhy() }); o.push({ act: 'fsg_bowl', label: '領一碗粥', extra: st.bowl === day() ? '今天領過了' : '飽食 +25', dis: st.bowl === day() }); }
  if (id === 'fsg_team') { const r = st.res; if (r && r.st === 'carry') o.push({ act: 'fsg_give', label: '把人交給他', extra: `救苦 +3・藥粥 2・${FSGC.resPay} 兩` }); else o.push({ act: 'fsg_res', label: '跟救苦隊出一趟', extra: fsgResWhy() || '坡下有人', dis: !!fsgResWhy() }); }
  if (d.fsgHurt) o.push({ act: 'fsg_carry', label: '紮好傷、背回去', extra: '15 分鐘' });
  if (d.fsgGod) { const g = fsgGod(d.fsgGod); o.push({ act: 'fsg_ask', label: '問家鄉的神', extra: g.n >= 3 ? '問全了' : `${g.n}／3・10 分鐘`, dis: g.n >= 3 }); }
  if (id === 'fsg_scribe') for (const gid in FSG_GODS) { const g = fsgGod(gid); if (g.n >= 3 && !g.st) o.push({ act: 'fsg_write', gid, label: `寫「${FSG_GODS[gid].n}」的牌位`, extra: fsgWriteWhy(gid) || '桑皮紙 1・30 分鐘', dis: !!fsgWriteWhy(gid) }); }
  if (id === 'fsg_mole') { o.push({ act: 'fsg_listen', label: '聽他說', extra: st.mole.c.talk ? '聽過了' : '' }); o.push({ act: 'fsg_eye', label: '打量他', extra: hour() >= 20 || hour() < 5 ? '夜裡' : '白天' }); }
  if (id === 'fsg_silkwife') { const L = st.leaf; o.push({ act: 'fsg_leaf', label: L && L.d === day() && L.st === 1 ? '交桑葉' : '幫忙採桑葉', extra: L && L.d === day() && L.st === 2 ? '今天交過了' : `${FSGC.leafN} 片・${FSGC.leafPay} 兩、生絲 1`, dis: !!(L && L.d === day() && L.st === 2) }); }
  if (id === 'fsg_guest') o.push({ act: 'fsg_rule', label: '問規矩', extra: FSG_TIER_N[fsgTier()] });
  if (id === 'fsg_qing') o.push({ act: 'fsg_qing', label: '問東邊', extra: '鎮東城' });
  return o;
}
function fsgJoinWhy() {
  if (fsgSt().join) return '受過了';
  if (typeof cultIn === 'function' && cultIn()) return '身上有火印的不收';
  if ((P.wanted || 0) >= 2) return '被通緝的不收';
  if (repOf('wanshen') < FSGC.join) return `先做一件差事（聲望 ${Math.floor(repOf('wanshen'))}／${FSGC.join}）`;
  return '';
}
{ const to0 = talkOpts; talkOpts = function (e, sub, atk) {
  const o = to0(e, sub, atk); if (sub || e.k !== 'npc' || e.st === 's' || !/^fsg_/.test(e.def)) return o;
  const i0 = o.findIndex(x => x.act === 'gift' || x.act === 'crime'); o.splice(i0 < 0 ? o.length : i0, 0, ...fsgOpt(e)); return o;
}; }
function fsgAct(e, act, gid) {
  const st = fsgSt();
  if (act === 'fsg_join') { const w = fsgJoinWhy(); if (w) return `「${w}。」`; st.join = 1; facRep('wanshen', 2, '受了一碗'); if (typeof facBanner === 'function') facBanner('萬神教・受一碗'); UI.refresh();
    return '大長老親手盛了一碗粥遞給你：「喝了，就是一家人。往後有人倒在路邊，你扶一把。」（受過一碗：抄經房、醫棚進得去了）'; }
  if (act === 'fsg_dole') { headClose(); fsgDoleStart(); return ''; }
  if (act === 'fsg_bowl') { if (st.bowl === day()) return '「明天再來。」'; st.bowl = day(); P.sat = Math.min(100, P.sat + 25); UI.refresh(); return '粥婆舀了一碗給你：「不問你是誰，喝吧。」（飽食 +25）'; }
  if (act === 'fsg_res') return fsgResStart() || '';
  if (act === 'fsg_give') { const r = st.res; if (!r || r.st !== 'carry') return ''; r.st = 'done'; facRep('wanshen', 3, '救苦'); addItem('fsg_zhou', 2); P.gold += FSGC.resPay; UI.refresh(); log(`救苦隊收下了傷者：藥粥 2、${FSGC.resPay} 兩。`, 'good'); return '韓直把人接過去，往擔架上一放：「活的。好。」'; }
  if (act === 'fsg_carry') { const w = fsgCarry(e); return w || '（他趴在你背上，一路沒說話。到救苦隊營交給韓直。）'; }
  if (act === 'fsg_ask') return fsgAsk(DEF[e.def].fsgGod);
  if (act === 'fsg_write') return fsgWrite(gid);
  if (act === 'fsg_listen') { st.mole.c.talk = 1; return '「萬神堂好是好，粥一天兩碗。往西走，裂口那邊的火是長明的，聽說去了的人，再也不用排隊。」他看了你一眼：「你也想想。」'; }
  if (act === 'fsg_eye') return fsgEye(e);
  if (act === 'fsg_tell') return fsgTell(e);
  if (act === 'fsg_leaf') {
    const L = st.leaf;
    if (!L || L.d !== day()) { st.leaf = { d: day(), st: 1 }; return `「桑田裡的葉子，採 ${FSGC.leafN} 片回來。別扯枝。」`; }
    if (countItem('fsg_leaf') < FSGC.leafN) return `「還差 ${FSGC.leafN - countItem('fsg_leaf')} 片。」`;
    takeItems('fsg_leaf', FSGC.leafN); L.st = 2; P.gold += FSGC.leafPay; addItem('fsg_silk', 1); UI.refresh(); log(`交了桑葉：${FSGC.leafPay} 兩、生絲 1。`, 'good'); return '桑嫂把葉子倒進蠶籮，沙沙一片響。';
  }
  if (act === 'fsg_rule') return `「生人：看殿、領粥、繫布條、幫施粥、出救苦。受過一碗：進抄經房、醫棚，買平安符、桑皮紙。自己人：進長老的靜室，買藥粥，學扶傷。」你現在是${FSG_TIER_N[fsgTier()]}。`;
  if (act === 'fsg_qing') return '「往東是鎮東城。上頭有令，這段路先不放人。等著吧。」';
  return '';
}
{ const ip0 = interactPanel; interactPanel = function (e, line) {
  ip0(e, line); if (!HEAD || HEAD.e !== e || !HEAD.on || !/^fsg_/.test(e.def)) return;
  for (const o of fsgOpt(e)) HEAD.on[o.act] = function () { const t = fsgAct(e, o.act, o.gid); if (HEAD) this.line = t; };
}; }

/* ---------- 傳授：〈扶傷〉（管醫的葉蘅教，自己人才教） ---------- */
function fsgFuWhy() { const f = P.fsgFu; if (f && f.d === day() && f.n >= 2) return '今天扶過兩回了'; if (P.hp >= maxHp()) return '沒受傷'; if (dangerNear()) return '附近有敵人'; return ''; }
function fsgFu() {
  const w = fsgFuWhy(); if (w) return log(w + '。', 'bad');
  actRing(20, '扶傷', () => {
    if (!passTime(20, { fat: 4 })) { if (!S.over) log('你被打斷了。', 'bad'); return; }
    const f = P.fsgFu && P.fsgFu.d === day() ? P.fsgFu : (P.fsgFu = { d: day(), n: 0 }); f.n++;
    const h = 20 + Math.round(profLv('yao') * .3); P.hp = Math.min(maxHp(), P.hp + h); if (typeof P.bleed === 'number') P.bleed = 0;
    log(`你照葉蘅教的，先洗、再壓、再紮。（生命 +${h}）`, 'good'); UI.float(P.x, P.y, '+' + h, '#8ae08a'); UI.refresh();
  });
}
skDef({ id: 'yao_fsgfu', prof: 'yao', lv: 0, kind: 'act', use: 'field', way: 'teach', n: '扶傷', ic: 'sk_needle', tgt: 'self',
  teach: [{ who: 'fsg_doc', fee: FSGC.fee, why: () => (fsgTier() >= 2 ? '' : '要是萬神教的自己人（受過一碗、聲望 15）') }],
  d: '戰鬥外在技能列上按：花 20 分鐘替自己洗傷、壓住、紮好：生命 +20（煉藥熟練越高回越多）、止血。一天兩回。', can: () => fsgFuWhy(), run: () => fsgFu() });

/* ---------- 物件 ---------- */
const fsgHint = (act, st, t, off) => ({ how: '撞上去', act, t: t || '', st: st || '', off: !!off });
Object.assign(ODEF[O.FSG_TRUNK], { use() { UI.info('扶桑神木', '樹身要二十個人手拉手才圍得住。腰上繞一圈白繩，繩上垂滿五色布條；樹皮上釘著各地來的人寫的小木牌。\n風一吹，滿樹的鈴一起響。'); }, hint() { return fsgHint('看'); } });
Object.assign(ODEF[O.FSG_HOLLOW], { use() { gotoMap('fsg_hollow', 7, 9); log('你彎腰鑽進樹洞。裡頭比外面看起來大，木壁是暖的。', 'sys'); }, hint() { return fsgHint('進樹洞'); } });
Object.assign(ODEF[O.FSG_STRIP], {
  use(x, y, k) {
    const st = fsgSt(), s = st.strip;
    if (s && s.x === x && s.y === y) return UI.info('你繫的布條', `第 ${s.d} 天繫的。布條已經被太陽曬淡了一點，字還看得清：\n「${s.w}」`);
    if (s) return UI.info('布條繩', '滿滿的布條，每一條上頭一句願。你自己那條繫在別根繩上。');
    const W = ['平安回家', '找到走散的人', '今年有收成', '病快點好'];
    UI.choice('布條繩', `花 ${FSGC.strip} 兩，在繩上繫一條自己的布條。寫什麼？`, W.map(w => [`「${w}」`, P.gold >= FSGC.strip ? () => { P.gold -= FSGC.strip; st.strip = { w, x, y, d: day() }; mapSet(k, O.FSG_STRIP, 1); log(`你在布條上寫了「${w}」，繫在繩上。`, 'good'); UI.refresh(); } : null]));
  },
  hint(k, x, y) { const s = S && S.fsg && S.fsg.strip; return s && s.x === x && s.y === y ? fsgHint('看', '你繫的那條') : fsgHint(s ? '看' : '繫一條布條', s ? '' : `${FSGC.strip} 兩`); }
});
Object.assign(ODEF[O.FSG_SHRINE], { use(x, y, k) { UI.info('小神龕', ['山石鑿的小龕，裡頭一尊看不出是誰的神。碗裡供著半個窩頭。', '木頭釘的龕，蓋著紅布。布角寫著：「北山來的人供」。', '一堆石頭，頂上一顆畫了眼睛的卵石。', '泥捏的小屋子，門口插一根綠枝。', '一根刻了臉的木樁，臉被摸得發亮。', '木框裡一塊牌，寫著一個你沒聽過的神名。'][variantOf(O.FSG_SHRINE, x, y, k) % 6] + '\n碗邊有細細的爪印。'); }, hint() { return fsgHint('看'); } });
Object.assign(ODEF[O.FSG_BIGSHRINE], { use() { passTime(5, {}); log('你學著旁人，在案前點了一炷香。火柴劃了三根，香頭黑了，就是點不著。跪在旁邊的老婦人說：「這裡的香，從來沒點著過。萬神堂的人說，神不在乎煙。」', ''); UI.float(P.x, P.y, '香點不著', '#c8c0b0'); }, hint() { return fsgHint('上香'); } });
Object.assign(ODEF[O.FSG_POLE], { use(x, y, k) { UI.info('殿柱', '每根柱子上的神都不一樣：' + ['一隻赤狐，是南山人刻的。', '一條青龍，鱗片一片片描過金。', '一輪日頭，是海邊的人畫的。', '一張山的臉，眉毛是兩道山脊。', '一條魚，說是黑水渡的漁家供的。', '一塊牌，上頭寫著四個字，你只認得一個「山」。', '一張黃符，紅字已經褪了。', '一隻紅鳥，翅膀張開。'][variantOf(O.FSG_POLE, x, y, k) % 8]); }, hint() { return fsgHint('看'); } });
Object.assign(ODEF[O.FSG_IDOLS], { use(x, y, k) { UI.info('各地的神像', ['灰石的，從北山背下來的。', '木雕的，漆掉光了。', '紅陶的，裂了一道，用繩子綁著。', '鍍金的，金早被刮過一遍。', '藍臉的面具，眼眶是空的。', '一疊小牌，一家一塊。', '一塊包紅布的石頭。', '一隻木鳥。'][variantOf(O.FSG_IDOLS, x, y, k) % 8] + '\n誰帶來的、從哪裡來的，木台上用炭寫著。'); }, hint() { return fsgHint('看'); } });
Object.assign(ODEF[O.FSG_NAMELESS], { use() { UI.info('無名神位', '殿中央空著一座石座，座上一塊白木牌，一個字也沒有。\n知客說：「給還沒有名字的神留的。也給那些名字沒人記得了的。」\n大長老說：「也給你。」他沒解釋是什麼意思。'); }, hint() { return fsgHint('看'); } });
Object.assign(ODEF[O.FSG_TABLETS], {
  use() {
    const w = Object.keys(FSG_GODS).filter(id => fsgGod(id).st === 'w'), set = Object.keys(FSG_GODS).filter(id => fsgGod(id).st === 's');
    const tx = set.length ? '架上立著：' + set.map(id => `${FSG_GODS[id].home}的${FSG_GODS[id].n}`).join('、') + '。' : '架上還是空的，等著新的神格。';
    if (!w.length) return UI.info('新立的牌位', tx + '\n（問難民家鄉的小神，問全了三句，拿去抄經房寫成牌位，再來這裡立。）');
    UI.choice('新立的牌位', tx, w.map(id => [`立「${FSG_GODS[id].n}」的牌位`, () => fsgSet(id)]));
  },
  hint() { return fsgHint('立神格', fsgSetN() + ' 位'); }
});
Object.assign(ODEF[O.FSG_POT], { use() { const e = S.ents.find(x => x.def === 'fsg_porridge' && !x.dead); if (e && mdist(e, P) < 6) UI.interact(e); else UI.info('大鍋', '鍋裡的粥咕嘟咕嘟冒泡。粥婆不在。'); }, hint() { return fsgHint('找粥婆', fsgDoleWhy() || '施粥'); } });
Object.assign(ODEF[O.FSG_BOX], {
  use() {
    const st = fsgSt(); if (st.don.d !== day()) st.don = { d: day(), r: 0 };
    const food = P.inv.findIndex(it => ITEMS[it.id] && ITEMS[it.id].t === 'food' && it.id !== 'fsg_zhou'), left = FSGC.donCap - st.don.r;
    const give = (r, why) => { const n = Math.min(r, Math.max(0, FSGC.donCap - st.don.r)); st.don.r += n; if (n) facRep('wanshen', n, why); else log('盧四娘記下了：「今天捐的夠多了，心意我記著。」', 'sys'); UI.refresh(); };
    UI.choice('功德箱', `盧四娘在旁邊記帳。今天還能記 ${left} 點聲望。`, [
      [P.gold >= 5 ? '投 5 兩' : '投 5 兩（不夠）', P.gold >= 5 ? () => { P.gold -= 5; give(.5, '捐了 5 兩'); } : null],
      [P.gold >= 20 ? '投 20 兩' : '投 20 兩（不夠）', P.gold >= 20 ? () => { P.gold -= 20; give(2, '捐了 20 兩'); } : null],
      [food >= 0 ? `捐一份${ITEMS[P.inv[food].id].n}給施粥棚` : '捐糧（身上沒吃的）', food >= 0 ? () => { const id = P.inv[food].id; removeItem(food, 1); give(Math.max(.5, Math.round((ITEMS[id].v || 2) / 4 * 2) / 2), '捐了糧'); } : null]]);
  },
  hint() { return fsgHint('捐糧捐錢'); }
});
Object.assign(ODEF[O.FSG_GRAIN], { use(x, y, k) { UI.info('糧袋', variantOf(O.FSG_GRAIN, x, y, k) ? '最後一袋，癟了一半。' : '幾袋米靠在一起，袋口用紅繩紮著。盧四娘說，這是三天的量。'); }, hint() { return fsgHint('看'); } });
Object.assign(ODEF[O.FSG_MEDBOX], { use() { UI.info('藥箱', '木頭藥箱，裡頭一卷卷布條、幾個小瓷瓶、一把剪刀。蓋子內側刻著萬神教的徽記。'); }, hint() { return fsgHint('看'); } });
Object.assign(ODEF[O.FSG_HERBS], { use() { const e = S.ents.find(x => x.def === 'fsg_doc' && !x.dead && mdist(x, P) < 6); if (e) UI.interact(e); else UI.info('藥櫃', '一格一格的小抽屜，紅籤上寫著藥名。'); }, hint() { return fsgHint('找葉執事'); } });
Object.assign(ODEF[O.FSG_DESK], { use() { const e = S.ents.find(x => x.def === 'fsg_scribe' && !x.dead && mdist(x, P) < 6); if (e) UI.interact(e); else UI.info('抄經桌', '一張寫到一半的牌位，墨還沒乾。'); }, hint() { return fsgHint('找阿竹', '寫牌位'); } });
Object.assign(ODEF[O.FSG_BELLT], { use() { passTime(2, {}); log('噹——鐘聲順著坡滾下去，坡下排隊的人都回頭看了一眼。', 'sys'); UI.float(P.x, P.y, '噹——', '#e8e0c8'); }, hint() { return fsgHint('敲鐘', '五點晨禮'); } });
Object.assign(ODEF[O.FSG_PLAQUE], { use() { UI.info('門額', '米白的匾上一個圖：一圈各色的小點，圍著一個空心的圓。知客說：萬神圍著無名位。'); }, hint() { return fsgHint('看'); } });
Object.assign(ODEF[O.FSG_FLAG], { use() { UI.info('五色布條旗', '赤、黃、青、藍、白五條布，旗面是萬神教的徽記。各山來的人，各認得其中一色。'); }, hint() { return fsgHint('看'); } });
Object.assign(ODEF[O.FSG_RACK], { use() { UI.info('蠶架', '一層層扁籮，白白的蠶趴在桑葉上，沙沙地吃。最上層已經結了繭。'); }, hint() { return fsgHint('看'); } });
Object.assign(ODEF[O.FSG_REEL], { use() { const e = S.ents.find(x => x.def === 'fsg_silkwife' && !x.dead && mdist(x, P) < 8); if (e) UI.interact(e); else UI.info('繅絲鍋', '繭在熱水裡滾，絲頭一根根挑出來，繞上木輪。'); }, hint() { return fsgHint('找桑嫂'); } });
Object.assign(ODEF[O.FSG_BARRIER], { use() { UI.info('拒馬', '青龍軍的拒馬橫在路上。木牌：「往鎮東城，暫不放行。—— 青龍軍」'); }, hint() { return fsgHint('往鎮東城', '暫不放行', '', true); } });
Object.assign(ODEF[O.FSG_CARVE], { use() { UI.info('刻字', '樹洞的木壁上刻滿了名字，一個疊一個。有的旁邊刻著一座山，有的刻一條魚，有的什麼也沒刻。最新的一個，刀口還是白的。'); }, hint() { return fsgHint('看'); } });
Object.assign(ODEF[O.FSG_OUT], { use() { gotoMap('fusang', FSG_HOLLOW_AT[0], FSG_HOLLOW_AT[1] + 1); log('你從樹洞鑽出來，外頭的光一下子刺眼。', 'sys'); }, hint() { return { how: '走上去', act: '出樹洞', t: '', st: '', off: false }; } });
// 樹洞小室：木壁刻滿名字，一座小小的無名位，一口箱子
function buildFsgHollow() {
  const N = MW * MH; GR = new Uint16Array(N).fill(G.FSG_ROOTG); OB = new Uint16Array(N).fill(O.DWALL); ZN = new Int16Array(N).fill(-1); BIN = new Int16Array(N).fill(-1); ROAD = new Uint8Array(N);
  for (let y = 3; y <= 9; y++) for (let x = 3; x <= 11; x++) if (Math.hypot((x - 7) / 4.6, (y - 6) / 3.8) < 1.05) { OB[K(x, y)] = 0; GR[K(x, y)] = G.FSG_FLOOR; }
  OB[K(7, 10)] = O.FSG_OUT; GR[K(7, 10)] = G.FSG_FLOOR;
  for (const [x, y, v] of [[4, 4, 0], [10, 4, 1], [3, 6, 1], [11, 7, 0]]) { OB[K(x, y)] = O.FSG_CARVE; OVAR[K(x, y)] = v; }
  OB[K(7, 3)] = O.FSG_NAMELESS; OB[K(6, 4)] = O.CANDLE; OB[K(8, 4)] = O.CANDLE; OB[K(10, 8)] = O.CHEST;
  CONT_INIT[K(10, 8)] = { items: [{ id: 'fsg_twig', n: 2 }, { id: 'fsg_bell', n: 1 }], lock: 0, z: -1 };
  LIGHTS.length = 0; for (let k = 0; k < N; k++) { const o = OB[k]; if (o && ODEF[o].l) LIGHTS.push({ x: k % MW, y: (k / MW) | 0, r: ODEF[o].l, o }); }
}
MAPS.fsg_hollow = { name: '神木的樹洞', build: buildFsgHollow, ground: fsgGround, key: () => 'fsg_hollow', init() {} };
// 樹洞不大，木縫透光：整間看得見（不像古窯只看得見身邊兩格）
{ const DS0 = dunSee; dunSee = function () { if (S && mapId() === 'fsg_hollow') { VIS.fill(0); for (let y = 2; y <= 11; y++) for (let x = 2; x <= 12; x++) { const k = K(x, y); VIS[k] = 1; SEEN[k] = 1; } VIS_KEY = ''; return; } return DS0(); }; }
// 洞口那格走上去就出洞（跟地城樓梯一樣在 mapStepped 接）
{ const MS0 = mapStepped; mapStepped = function () { if (S && !S.over && !PANEL && mapId() === 'fsg_hollow' && OB[K(P.x, P.y)] === O.FSG_OUT) return ODEF[O.FSG_OUT].use(); return MS0(); }; }

/* ---------- 異獸與饑民 ---------- */
// 犰狳見人則眠：一看見人就四腳朝天裝死，不追；挨打才醒；打到一半再裝一次
// 饑民：貼上來先討吃的；給一口就散
function fsgFeed(e) {
  const i = P.inv.findIndex(it => ITEMS[it.id] && ITEMS[it.id].t === 'food'); if (i < 0) return false;
  const id = P.inv[i].id; removeItem(i, 1);
  for (const o of S.ents) if (!o.dead && o.mon === 'fsg_hungry' && (o === e || (e.lair !== undefined && o.lair === e.lair) || mdist(o, e) <= 4)) { o.dead = o.hid = 1; }
  log(`你把一份${ITEMS[id].n}遞過去。他們搶著分了，一句話也沒說，散進了坡下的林子。`, 'good'); facRep('wanshen', 1, '給饑民一口吃的'); UI.refresh(); return true;
}
{ const M0 = monTurn; monTurn = function (e) {
  if (e.mon === 'fsg_qiuyu' && !e.dun) {
    const hit = e._hp !== undefined && e.hp < e._hp;
    if (e.feign > S.t && !hit) return;
    if (hit && e.feign > S.t) { e.feign = 0; log('犰狳挨了一下，一骨碌翻起來——原來是裝的！', 'sys'); }
    if (!e.aw && !e.feign && notices(e)) { e.feign = S.t + 40; UI.emote(e, 'z'); log('犰狳看見了你，一翻身四腳朝天，不動了。（見人則眠：牠在裝死）', 'sys'); fsgCodex('fsg_qiuyu'); return; }
    if (e.aw && !e.feign2 && e.hp <= e.mhp * .5) { e.feign2 = 1; e.feign = S.t + 30; e.aw = 0; e._hp = e.hp; UI.emote(e, 'z'); log('犰狳一翻身倒在地上，又不動了。', 'sys'); return; }
  }
  if (e.mon === 'fsg_hungry' && e.aw && !e.asked && !P._away && mdist(e, P) <= 2) {
    e.asked = 1; UI.stopAuto && UI.stopAuto();
    const has = P.inv.some(it => ITEMS[it.id] && ITEMS[it.id].t === 'food');
    UI.choice('坡下的饑民', '「給口吃的吧……三天沒吃了。給了我們就走。」', [[has ? '給一份吃的' : '（身上沒吃的）', has ? () => fsgFeed(e) : null], ['不給']]);
  }
  return M0(e);
}; }

/* ---------- 每步 ---------- */
function fsgTick(o) {
  if (!S.shops.fsg_hall) for (const id of FSG_SHOPS) { S.shops[id] = SHOPS[id].stock.map(([i, n]) => ({ id: i, n })); shopCash(id); }
  const st = fsgSt(), M = st.mole;
  // 告發的游方客：隔天不見了
  if (M.st === 'told' && day() > M.d) { M.st = 'gone'; M.gd = day(); const i = S.ents.findIndex(e => e.def === 'fsg_mole'); if (i >= 0) S.ents.splice(i, 1); if (!P._away) log('難民棚裡有人說：那個游方客溫先生，半夜背著包袱往西走了。沒人看見誰送他。', 'sys'); }
  if (M.st === 'gone') { const i = S.ents.findIndex(e => e.def === 'fsg_mole'); if (i >= 0) S.ents.splice(i, 1); }
  if (st.res && st.res.st === 'go') fsgHurtSpawn();
  if (P._away || (o && o.sleep)) return;
  const h = hour();
  // 晨禮：五點鐘響；你在神木前回精神
  if (h === 5 && st.bell !== day()) { st.bell = day(); log('噹——萬神堂的鐘響了。坡上的人從棚子裡、屋裡走出來，一個個往神木底下去。', 'sys'); }
  if (h === 5 && st.rite !== day() && mdist(P, { x: FSG_TREE_FRONT[0], y: FSG_TREE_FRONT[1] }) <= 9) {
    st.rite = day(); const f = fsgTier() >= 3 ? 15 : 10; P.fat = Math.max(0, P.fat - f);
    log(`你跟著全坡的人朝神木站著。沒有人說話，只有滿樹的鈴在響。站完一刻，你覺得身上鬆了。（疲累 −${f}）`, 'good');
    if (!M.st && S.ents.some(e => e.def === 'fsg_mole' && !e.dead)) { M.c.rite = 1; log('人群裡少了一個人——那個游方客溫先生沒來。', 'sys'); }
  }
  // 身分管的門：抄經房、醫棚要受過一碗，靜室要自己人；不夠的請你出去
  for (const [r, need, out, who] of [[[56, 29, 60, 32], 1, [58, 34], '阿竹'], [FSG_MED, 1, [84, 39], '葉蘅'], [[67, 20, 71, 23], 2, [69, 25], '知客']]) {
    if (fsgIn(r, P.x, P.y) && fsgTier() < need) { P.x = out[0]; P.y = out[1]; log(`${who}把你攔了出來：「這裡要${FSG_TIER_N[need]}才進得來。規矩寫在門口的木牌上。」`, 'bad'); break; }
  }
  // 異獸：見聞、獙獙的旱、蠪蛭的哭聲
  for (const e of S.ents) {
    if (e.dead || e.k !== 'mon' || !FSG_CODEX[e.mon] || mdist(e, P) > 8 || !los(e.x, e.y, P.x, P.y)) continue;
    if (e.mon === 'fsg_bibi' && !(st.dry > S.t)) { st.dry = S.t + FSGC.dry; log('一隻生了翅膀的狐從林梢滑過去——獙獙。坡上的老人說，見了牠，要旱了。', 'bad'); UI.emote(e, '!'); }
    if (e.mon !== 'fsg_qiuyu') fsgCodex(e.mon);
  }
  if (nightOut() && st.cry !== day() && S.ents.some(e => !e.dead && e.mon === 'fsg_longzhi' && mdist(e, P) <= 16)) { st.cry = day(); log('東南的林子裡，有嬰兒在哭。哭一聲，停一下，又近了一點。', 'bad'); fsgCodex('fsg_longzhi'); }
}

/* ---------- 地名 ---------- */
{ const RN0 = regionName; regionName = function (x, y) {
  if (mapId() === 'fusang') { if (fsgIn(FSG_SCRIBE, x, y)) return '萬神堂・抄經房'; if (fsgIn(FSG_MED, x, y)) return '萬神堂・醫棚'; if (fsgIn(FSG_QUIET, x, y)) return '萬神堂・長老的靜室'; if (fsgIn(FSG_HALL, x, y)) return '萬神堂・萬神殿'; }
  return RN0(x, y);
}; }

/* ---------- 生成 ---------- */
function buildFusang() {
  GR = new Uint16Array(MW * MH).fill(G.GRASS); OB = new Uint16Array(MW * MH); ROAD = new Uint8Array(MW * MH); ZN = new Int16Array(MW * MH).fill(-1); BIN = new Int16Array(MW * MH).fill(-1);
  const put = (x, y, o, v) => { if (!inb(x, y)) return; const k = K(x, y); OB[k] = o; if (v !== undefined) OVAR[k] = v; };
  const wide = (x, y, o, v) => { put(x, y, o, v); put(x + 1, y, O.WIDE); };
  const gset = (x, y, g) => { if (inb(x, y)) GR[K(x, y)] = g; };
  const rect = (x0, y0, x1, y1, fn) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inb(x, y)) fn(x, y); };
  const sign = (x, y, t) => { put(x, y, O.SIGN); SIGNS[K(x, y)] = t; };
  const road = (x, y, g) => { if (!inb(x, y)) return; const k = K(x, y); GR[k] = g || G.FSG_DIRT; ROAD[k] = 1; };
  const trail = (pts, w, g) => { for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i]; rect(Math.min(ax, bx), ay, Math.max(ax, bx), ay + w - 1, (x, y) => road(x, y, g)); rect(bx, Math.min(ay, by), bx + w - 1, Math.max(ay, by), (x, y) => road(x, y, g)); } };
  const walls = (x0, y0, x1, y1, door) => rect(x0, y0, x1, y1, (x, y) => { gset(x, y, G.FSG_FLOOR); put(x, y, (x === x0 || x === x1 || y === y0 || y === y1) && !(x === door[0] && y === door[1]) ? O.WALL_H : 0); });
  // 坡：西低東高，北坡林子深一點
  rect(0, 0, MW - 1, MH - 1, (x, y) => { if (vnoise(x / 7, y / 7, 3495) + (y < 16 && x < 80 ? .2 : 0) + (x > 98 && y > 50 ? .2 : 0) > .78) gset(x, y, G.DGRASS); });
  // 神木的樹蔭、樹根盤結的地
  rect(78, 0, MW - 1, 30, (x, y) => { const d = Math.hypot((x - 96) / 18, (y - 14) / 13); if (d < 1) gset(x, y, Math.hypot((x - 96) / 8.5, (y - 18) / 5.5) + (h2(x, y, 3497) - .5) * .25 < 1 ? G.FSG_ROOTG : G.FSG_SHADE); });
  // 路：西口到施粥棚前的廣場；廣場往東到東緣拒馬；往北上神木；往西南救苦隊營；往東南盧其村
  trail([[0, FSG_ROAD_Y], [56, FSG_ROAD_Y]], 2);
  rect(54, 37, 64, 46, (x, y) => road(x, y)); rect(70, 37, 74, 38, (x, y) => road(x, y));
  trail([[62, 42], [MW - 1, 42]], 2); trail([[89, 43], [89, 24]], 2); rect(86, 21, 106, 28, (x, y) => { if (GR[K(x, y)] !== G.FSG_ROOTG) gset(x, y, G.FSG_SHADE); });
  trail([[16, 41], [16, 60]], 2); trail([[60, 46], [60, 56], [98, 56]], 2); trail([[58, 34], [58, 37]], 1); trail([[69, 25], [72, 25]], 1); trail([[81, 31], [88, 31]], 1);
  // 萬神殿：木地板、四面開（每面當中留口）、柱子一根一根刻不同的神；四壁擺各地的神像，當中無名神位
  { const [x0, y0, x1, y1] = FSG_HALL; let pv = 0;
    rect(x0, y0, x1, y1, (x, y) => gset(x, y, G.FSG_FLOOR));
    for (let x = x0; x <= x1; x += 2) for (const y of [y0, y1]) if (x < 71 || x > 73) put(x, y, O.FSG_POLE, pv++ % 8);
    for (let y = y0 + 2; y < y1; y += 2) for (const x of [x0, x1]) if (y < 30 || y > 32) put(x, y, O.FSG_POLE, pv++ % 8);
    let iv = 0; for (let x = x0 + 1; x <= x1 - 1; x++) if (x < 71 || x > 73) put(x, y0 + 1, O.FSG_IDOLS, iv++ % 8);
    for (const y of [y0 + 2, y0 + 3, y1 - 3, y1 - 2]) for (const x of [x0 + 1, x1 - 1]) put(x, y, O.FSG_IDOLS, iv++ % 8);
    put(72, y0 + 2, O.FSG_NAMELESS); put(...FSG_TABLET_AT, O.FSG_TABLETS, fsgSetN()); put(74, y0 + 2, O.FSG_IDOLS, 5);
    for (const x of [69, 71, 73, 75]) put(x, 32, O.DS_MAT); for (const x of [68, 76]) put(x, 31, O.FSG_POLE, x % 8);
    wide(71, 38, O.FSG_PLAQUE); OB[K(72, 38)] = 0; put(69, 38, O.FSG_FLAG); put(75, 38, O.FSG_FLAG);
    sign(67, 38, '「萬神堂」\n生人：看殿、領粥、繫布條；施粥、救苦隊都缺人手。\n受過一碗：進抄經房、醫棚；買平安符、桑皮紙；替無名神立神格。\n自己人（萬神教聲望 15）：進長老的靜室、買藥粥、學扶傷。\n兇名在外、身上有火印的，不收。\n—— 知客善兒'); }
  // 長老的靜室、抄經房（牆）；醫棚（四根柱子的棚）；鐘樓
  walls(...FSG_QUIET, [69, 24]); put(67, 20, O.BED); put(70, 20, O.TABLE); put(69, 22, O.DS_MAT); put(71, 22, O.FSG_IDOLS, 2);
  walls(...FSG_SCRIBE, [58, 33]); put(57, 31, O.FSG_DESK); put(59, 31, O.FSG_DESK); put(56, 29, O.FSG_PAPERRACK); put(60, 29, O.FSG_PAPERRACK); put(56, 32, O.BED);
  sign(60, 34, '「抄經房」\n寫牌位、賣桑皮紙。受過一碗的才進。');
  { const [x0, y0, x1, y1] = FSG_MED; rect(x0, y0, x1, y1, (x, y) => gset(x, y, G.FSG_FLOOR)); for (const [x, y] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) put(x, y, O.FSG_POLE, (x + y) % 8);
    put(82, 33, O.BED); put(82, 35, O.BED); put(85, 32, O.FSG_HERBS); put(85, 36, O.FSG_MEDBOX); sign(87, 38, '「醫棚」\n受過一碗的才進。藥粥只賣自己人。'); }
  wide(84, 27, O.FSG_BELLT);
  // 神木：樹幹（看不見的實心格擋住），樹洞、樹根、布條繩
  { const [tx, ty] = FSG_TREE_AT; rect(92, 15, 100, 19, (x, y) => put(x, y, O.WIDE)); put(tx, ty, O.FSG_TRUNK); put(...FSG_HOLLOW_AT, O.FSG_HOLLOW);
    for (const [x, y, v] of [[91, 20, 0], [101, 20, 1], [93, 21, 2], [99, 21, 3], [90, 18, 1], [102, 17, 0], [91, 15, 3], [101, 14, 2]]) put(x, y, O.FSG_ROOT, v);
    const s = S && S.fsg && S.fsg.strip; for (const [x, y] of FSG_STRIPS) put(x, y, O.FSG_STRIP, s && s.x === x && s.y === y ? 1 : 0);
    sign(87, 25, '「扶桑神木」\n五點鐘響，全坡的人在這裡站一刻。\n布條繩上可以繫一條自己的願，兩兩。\n樹下不許生火。'); }
  // 施粥棚：兩口大鍋、打粥的桌、吃粥的長桌、功德箱、糧袋；隊伍從桌前排下去
  rect(43, 42, 57, 55, (x, y) => { if (!ROAD[K(x, y)]) gset(x, y, G.FSG_DIRT); });
  wide(45, 44, O.FSG_POT); wide(51, 44, O.FSG_POT); wide(47, 45, O.FSG_LTABLE); wide(53, 48, O.FSG_LTABLE); wide(53, 51, O.FSG_LTABLE);
  put(56, 44, O.FSG_BOX); put(43, 43, O.FSG_GRAIN, 0); put(44, 43, O.FSG_GRAIN, 0); put(43, 44, O.FSG_GRAIN, 1); put(55, 47, O.FSG_FLAG);
  sign(57, 42, '「扶桑施粥棚」\n一日兩頓：辰時、申時。老的小的病的先。\n插隊的、喝過還來的，阿嬤認得。\n捐糧捐錢，投功德箱，盧執事記帳。');
  // 難民棚：一排排草棚、晾衣繩
  rect(23, 44, 42, 61, (x, y) => { if (!ROAD[K(x, y)]) gset(x, y, G.FSG_STRAW); });
  FSG_HUTS.forEach(([x, y], i) => wide(x, y, O.FSG_HUT, i % 3));
  for (const [x, y] of [[27, 52], [37, 56], [33, 60], [41, 48]]) put(x, y, O.FSG_RAGS, (x + y) % 2);
  // 西口坡道：路邊的小神龕，往東越來越密；坡下神龕、山腰神龕
  for (const x of [5, 11, 16, 20, 23, 26, 29, 31, 33, 35, 37, 39, 41, 43, 45, 47, 49, 51]) { const y = x % 2 ? 38 : 43; if (y === 43 && x > 41) continue; if (!OB[K(x, y)] && !ROAD[K(x, y)] && !ROAD[K(x, y + 1)] && !ROAD[K(x, y - 1)]) put(x, y, O.FSG_SHRINE, (x * 7) % 6); }
  put(8, 37, O.FSG_BIGSHRINE); put(46, 33, O.FSG_BIGSHRINE); trail([[46, 34], [46, 39]], 1);
  sign(2, 38, '「扶桑坡」\n往東上坡：難民棚、施粥棚、萬神堂；坡頂扶桑神木。\n西南：救苦隊營。東南：盧其村。\n西：廢廟群（約 8 小時，帶夠乾糧）。');
  // 救苦隊營：帳篷、擔架、藥箱、旗
  rect(10, 60, 28, 72, (x, y) => { if (!ROAD[K(x, y)]) gset(x, y, G.FSG_DIRT); });
  wide(11, 62, O.FSG_TENT); wide(20, 62, O.FSG_TENT); wide(24, 66, O.FSG_TENT);
  for (const [x, y] of [[12, 67], [14, 67], [12, 69], [14, 69]]) put(x, y, O.FSG_STRETCH); put(19, 69, O.FSG_MEDBOX); put(20, 69, O.FSG_MEDBOX); put(23, 61, O.FSG_FLAG);
  sign(18, 59, '「救苦隊營」\n要出一趟的，找韓執事。擔架靠牆，別坐。');
  // 盧其村：桑田、三戶、蠶房
  rect(62, 60, 82, 74, (x, y) => gset(x, y, G.FSG_MULB));
  for (const y of [61, 64, 67, 70, 73]) for (let x = 63; x <= 81; x += 3) put(x, y, O.FSG_MULB, (x + y) % 2);
  const house = (x, y) => { walls(x, y, x + 6, y + 4, [x + 3, y]); put(x + 1, y + 1, O.BED); put(x + 5, y + 3, O.STOVE); put(x + 1, y + 3, O.BARREL); };
  house(86, 59); house(93, 59); house(86, 65);
  rect(86, 70, 98, 75, (x, y) => gset(x, y, G.FSG_FLOOR)); for (const [x, y] of [[87, 71], [89, 71], [91, 71], [87, 74]]) put(x, y, O.FSG_RACK); put(96, 71, O.FSG_REEL); put(97, 74, O.FSG_REEL);
  trail([[84, 58], [84, 64]], 1);
  sign(84, 55, '「盧其村」\n桑、蠶、生絲。家家門前掛小神牌。');
  // 東緣：往鎮東城的拒馬
  put(109, 42, O.FSG_BARRIER); put(109, 43, O.FSG_BARRIER); sign(106, 41, '「往鎮東城」\n暫不放行。\n—— 青龍軍');
  // 植被：圖邊一圈林子；北坡樹多；路邊掛布條的樹越往東越密；東南林子深
  const free = (x, y) => !OB[K(x, y)] && !ROAD[K(x, y)] && GR[K(x, y)] === G.GRASS || (!OB[K(x, y)] && !ROAD[K(x, y)] && GR[K(x, y)] === G.DGRASS);
  const nearRoad = (x, y) => DIRS.some(([dx, dy]) => inb(x + dx, y + dy) && ROAD[K(x + dx, y + dy)]);
  rect(0, 0, MW - 1, MH - 1, (x, y) => {
    const k = K(x, y), r = h2(x, y, 3496);
    if (GR[k] === G.FSG_SHADE && !OB[k] && !ROAD[k] && (y < 13 || x < 84 || x > 108) && r < .06) return put(x, y, r < .03 ? O.TREE : O.BUSH);
    if (!free(x, y)) return;
    if (x < 2 || y < 2 || x > MW - 3 || y > MH - 3) { if (!(Math.abs(y - FSG_ROAD_Y) <= 1 && x < 2) && !(x > MW - 3 && (y === 42 || y === 43))) put(x, y, r < .5 ? O.TREE : r < .8 ? O.PINE : O.ROCK); return; }
    if (nearRoad(x, y)) { if (x < 55 && y > 32 && y < 48 && r < .04 + x / 55 * .14) put(x, y, O.FSG_RIBTREE, (r * 30 | 0) % 3); return; }
    if (y < 18 && x < 80) { if (r < .12) put(x, y, O.TREE); else if (r < .17) put(x, y, O.PINE); else if (r < .19) put(x, y, O.ROCK); return; }
    if (x > 98 && y > 50) { if (r < .16) put(x, y, O.TREE); else if (r < .2) put(x, y, O.BUSH); return; }
    if (r < .04) put(x, y, O.TREE); else if (r < .06) put(x, y, O.BUSH); else if (r < .08) put(x, y, O.FLOWER); else if (r < .09) put(x, y, O.ROCK); else if (r < .1 && x < 60) put(x, y, O.FSG_RIBTREE, 1);
  });
  // 窩、獸跡、人站的格子、晨禮的站位、攔人出去的格子清空
  const natural = (o) => [O.TREE, O.PINE, O.BUSH, O.ROCK, O.FLOWER, O.FSG_RIBTREE].includes(o);
  for (const l of FSG_LAIRS) { rect(l.x - 2, l.y - 2, l.x + 2, l.y + 2, (x, y) => { if (natural(OB[K(x, y)])) OB[K(x, y)] = 0; }); if (l.tr) put(l.tr[0], l.tr[1], O.TRACK); }
  const spots = FSG_RITE.concat(FSG_QUEUE, FSG_RES_SPOTS, [[58, 34], [84, 39], [69, 25]]);
  for (const d of FSG_NPCS.concat([DEF.fsg_hurt])) for (const p of [d.pos, d.bed].concat(d.sched.map(s => [s[1], s[2]]))) if (p) spots.push(p);
  for (const p of spots) { const k = K(p[0], p[1]); if (OB[k] && natural(OB[k])) OB[k] = 0; }
  exitPlace('fusang');
  { const tmp = []; for (let k = 0; k < MW * MH; k++) if (!ROAD[k] && [G.FSG_FLOOR, G.FSG_DIRT, G.FSG_STRAW].includes(GR[k])) { ROAD[k] = 1; tmp.push(k); }   // 屋裡、棚下、營地不擺採集點
    placeNodes(FSG_ENTRY); for (const k of tmp) ROAD[k] = 0; }
  LIGHTS.length = 0;
  for (let k = 0; k < MW * MH; k++) { const o = OB[k]; if (o && ODEF[o].l) LIGHTS.push({ x: k % MW, y: (k / MW) | 0, r: ODEF[o].l, o }); }
}

MAPS.fusang = {
  out: 1, name: '東山・扶桑坡', region: 'dongshan', desc: '山道往東爬上一面向日的長坡。坡頂一棵神木大得遮住半邊天，樹下是萬神堂；難民從坡頂一路排到山腳。',
  wx: 'fusang', fog: 1, entry: FSG_ENTRY,
  dawn: '天亮了。萬神堂的鐘一響，坡上的人一個個往神木底下走。',
  areas: FSG_AREAS, lairs: FSG_LAIRS, layout: FSG_LAYOUT, exits: [{ to: 'miaoqun', x: 0, y: FSG_ROAD_Y, hours: 8 }],
  spec: FSG_SPEC.slice(),
  marks: [['萬神堂', 72, 25], ['扶桑神木', 96, 8], ['施粥棚', 50, 42], ['難民棚', 32, 44], ['救苦隊營', 19, 59], ['盧其村', 88, 54], ['往鎮東城', 106, 40]],
  ground: fsgGround, fx: (...a) => fsgFx(...a), tick: fsgTick, build: buildFusang,
  init() { const st = fsgSt(); for (const d of FSG_NPCS) { if (d.id === 'fsg_mole' && st.mole.st === 'gone') continue; const e = mkNpc(d); S.ents.push(e); refreshBag(e); } fsgTick({}); beastInit(); }
};

/* ---------- 廢廟群：山道口清通，往東接扶桑坡（包一層 build，不改 map_miaoqun.js） ---------- */
MAPS.miaoqun.exits.push({ to: 'fusang', x: MW - 1, y: DS_ROAD_Y, hours: 8 });
DEF.ds_gatekeep.lines = ['路清通了。往東是扶桑坡，萬神堂在那裡；再過去才是鎮東城。', '往扶桑坡約八個時辰，帶夠乾糧。坡上人多，看好自己的包袱。', '塌方的石頭，我搬了四百一十二塊。', '（揉著腰）別問，搬石頭搬的。'];
for (const m of MAPS.miaoqun.marks) if (m[0] === '山道口') m[0] = '往扶桑坡';
Object.assign(ODEF[O.DS_BLOCK], { hint() { return fsgHint('看', '清開了'); } });
function fsgOpenMiaoqun() {
  for (const y of [DS_ROAD_Y, DS_ROAD_Y + 1]) { const k = K(MW - 1, y); if (OB[k] === O.DS_BLOCK) OB[k] = 0; ROAD[k] = 1; }
  OB[K(MW - 1, DS_ROAD_Y)] = O.EXIT; OB[K(108, 43)] = O.DS_BLOCK;   // 拆下來的竹柵靠在路邊
  SIGNS[K(105, 38)] = '「往扶桑坡」\n山道清通了。往東約 8 小時到扶桑坡（萬神堂），帶夠乾糧。\n再過去才是鎮東城，那一段還沒開。\n—— 青龍軍';
}
{ const B0 = MAPS.miaoqun.build; MAPS.miaoqun.build = function () { const r = B0.apply(this, arguments); fsgOpenMiaoqun(); return r; }; }

/* ---------- 說明頁 ---------- */
HELP_CAT['東山・扶桑坡'] = 2; HELP_LEAD['東山・扶桑坡'] = '廢廟群往東 8 小時：萬神教總壇萬神堂、扶桑神木、施粥棚與難民棚。施粥、救苦、立神格。';
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(); p.push(['東山・扶桑坡', kv([
    ['怎麼去', '廢廟群東緣的山道口往東，約 8 小時。再往東是鎮東城，青龍軍的拒馬還不放行'],
    ['規矩', `萬神堂門口的木牌：生人看殿、領粥、繫布條；做一件差事、聲望 ${FSGC.join} 起找大長老受一碗；聲望 ${FSGC.tier2} 是自己人。受過一碗進抄經房、醫棚，買平安符、桑皮紙；自己人進靜室、買藥粥、學〈扶傷〉`],
    ['施粥', `找粥婆幫忙：一鍋 ${FSGC.pot} 勺、八個人。老的小的病的給稠的，壯的一碗或半碗；插隊的請回隊尾，喝過還來的別給。分得好漲聲望、拿藥粥`],
    ['救苦', `找救苦隊營的韓直出一趟：坡下有人倒著，紮好傷背回來交給他。聲望 +3、藥粥 2、${FSGC.resPay} 兩`],
    ['立神格', '問三個難民家鄉的小神（一人三句），到抄經房用桑皮紙寫成牌位，再到萬神殿的牌位架上立。立了的神，那家人天天替你念一句（各有一樣小庇佑）'],
    ['晨禮與布條', `五點鐘響，全坡的人到神木前站一刻；你在場疲累 −10。神木前的布條繩，${FSGC.strip} 兩繫一條自己的願`],
    ['盧其村', `桑嫂賣生絲、桑葉；幫她採 ${FSGC.leafN} 片桑葉換 ${FSGC.leafPay} 兩與生絲。救苦隊營旁、神木下都能撿東西`],
    ['異獸', '犰狳（夜裡啃神龕的供品，見人就裝死）、獙獙（有翼的狐，見了兩天不下雨）、蠪蛭（東南林子，夜裡學嬰兒哭，別去）。坡下的饑民給口吃的就散'],
    ['特產', '扶桑葉茶、桑皮紙、生絲、平安符、願鈴、神木落枝。東山收得便宜，出了東山值錢']])]);
  return p;
}; }
