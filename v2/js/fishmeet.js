'use strict';
/* V2-YA 釣魚大賽（docs/plan/v2-workitems-1208.md 第 27 批）：夏天的「魚會」、冬天的「冰釣會」。賽事是把平常的釣魚拿出來比：
 * 同一個下竿、拉竿、同樣的餌與本事（fish.js、skx_wh.js），旁邊多了對手、秤台、名次牌。畫在 art_fishmeet.js。
 *   日子：魚會夏第 25 日、冰釣會冬第 20 日（冰釣季冬 5–28 日裡，避開鍛劍・比武大會、窯神祭、十二神祭）。登記在各地的節（fest_local.js 的 FLX），
 *     所以節前三天日期卡有提示、前一天與當天換日有一句、鎮民閒話會提；另外前三天起灰窯南門外、小溪橋頭各貼一張告示。
 *   地點：灰窯原小溪東岸、過橋大路北邊那一段（離灰窯鎮最近、現在就能釣的河）。當天 05:00–18:00 佈場、之後收掉。
 *     秤台：名次牌、報名檯（帳簿、號牌、小鑼）、主事周秤頭、大秤、掛魚的橫木、魚旗；號樁一到六沿岸排開，位子有差（YU_KIND）；
 *     後面三個看熱鬧的鎮民；路邊餌攤、吃食攤（照節攤 flStallBuy）。冰釣會同一處，號樁換成鑿好的冰洞、河面結冰、擺火盆，釣手換上棉襖。
 *   對手：江老七、錢三擔、阿蘆、賴葫蘆（YU_FOES），坐在號樁上真的拿著竿子；成績照事先擲好的時間線（世界種子＋年＋第幾竿）出現，到時間舉魚、旁人叫好。
 *   流程：找主事報名（5 兩、號牌）→ 挑空著的號樁坐下（先到先坐，對手每年擲好佔四個）→ 鑼響開竿（魚會 07–11 時、冰釣會 08–12 時）
 *     → 只算這段時間、坐在號樁上釣起來的魚，每尾擲斤兩記在賽事的帳上（物品本身不變）→ 收竿鑼響回秤台過秤、唱名、頒獎（收竿後一小時沒來就自動唱名）。
 *   名次：比最大的一尾（主獎）；總斤兩另有賞；釣到赤鱗（或冰下的銀梭以外的稀罕魚）多一句話與小賞；參加的都有一碗魚湯。
 *   停辦：灰窯有大事件（evtBusy：獸潮、春汛、時疫…）、獸潮（tideOn）、冰釣會碰上暴風雪，當天就停辦（當天第一次看到時定下來），告示換成停辦。
 * 存檔 S.yu = { cur 這一場 { key, id, y, sign 報了名, c [[魚, 兩, 時刻, 號樁]], aw 唱過名, g1/g2 開竿・收竿鑼, ch 上次閒話 }, hist [{ key, n, y, rank, rt, big, tot, of }], best 最好的名次, off { 場: 停辦 } }，缺了 yuS 補。
 * 物件 1560–1569。測試鉤：window.YU_OFF（true 停辦、false 照辦）。 */

Object.assign(O, { YU_SCALE: 1560, YU_TABLE: 1561, YU_BOARD: 1562, YU_STAKE: 1563, YU_HOLE: 1564, YU_STALL: 1565, YU_FLAG: 1566, YU_NOTICE: 1567, YU_RACK: 1568, YU_FIRE: 1569 });
(function () {
  const d = (id, n, mini, t) => { ODEF[id] = { n, b: true, s: false, l: 0, t: t || '', mini }; };
  d(O.YU_SCALE, '大秤', '#8a6145'); d(O.YU_TABLE, '報名檯', '#8a6145'); d(O.YU_BOARD, '名次牌', '#a87a54'); d(O.YU_STAKE, '號樁', '#a87a54'); d(O.YU_HOLE, '冰洞', '#c8dce6');
  d(O.YU_STALL, '節攤', '#4a7fa0'); d(O.YU_FLAG, '魚旗', '#4a7fa0'); d(O.YU_NOTICE, '告示', '#e6dcc0'); d(O.YU_RACK, '掛魚的橫木', '#8a6145'); d(O.YU_FIRE, '火盆', '#e8672e');
})();

/* ---------- 設定 ---------- */
const YU = { FEE: 5, LATE: 30, SELL: 1.3, ROD_BY: '灰窯魚會', GOSSIP: 6,
  PRIZE: { big: [30, 15, 8], worm: [0, 12, 6], tot: 15, totBait: 4, rare: 12 } };
const YU_T = { yuhui: { s: 420, e: 660 }, binghui: { s: 480, e: 720 } };   // 開竿、收竿（當天的分鐘）；唱名在收竿後一小時
const YU_IDS = ['yuhui', 'binghui'];
// 位子：[x, y, 樣子]（人坐的那格；面朝西，前面一格是水）；號樁插在東邊一格，樹蔭那個插在樹的南邊
const YU_SEATS = [[30, 21, 'qian'], [30, 23, 'cao'], [29, 25, 'wan'], [29, 27, 'shen'], [29, 30, 'yin'], [28, 32, 'shen']];
const YU_STAKE_AT = [[31, 21], [31, 23], [30, 25], [30, 27], [30, 30], [29, 32]];
const YU_ICE = [24, 19, 31, 34];   // 冰釣會結冰的那段河（x0, y0, x1, y1）
// bite 咬鉤率倍數、big 出大魚（肥鯉不挑時辰）、w 斤兩倍數、junk 掛到水草、noon 正午不打折
const YU_KIND = {
  qian: { n: '淺灘', d: '咬得勤，多是小魚', bite: 1.25, w: 0.85 },
  cao: { n: '水草邊', d: '咬得勤，偶爾掛到水草', bite: 1.15, w: 1, junk: 0.12 },
  wan: { n: '迴水灣', d: '水打旋，大魚在這裡歇', bite: 1, w: 1.15, big: 1 },
  shen: { n: '深水', d: '咬得慢，上來的多半是大的', bite: 0.8, w: 1.25, big: 1 },
  yin: { n: '樹蔭下', d: '正午也有魚咬，斤兩略好', bite: 1.05, w: 1.05, noon: 1 }
};
const yuKind = (i) => YU_KIND[YU_SEATS[i][2]];
// 斤兩（以兩計，十六兩一斤）：[最輕, 最重]
const YU_W = { fish_small: [2, 6], river_fish: [8, 24], fish_carp: [32, 128], fish_eel: [5, 19], fish_silver: [6, 19], fish_red: [48, 160] };
const yuWeigh = (id, b, mul, u) => { const [lo, hi] = YU_W[id] || [2, 6]; return Math.max(1, Math.round((lo + (hi - lo) * (1 - Math.pow(1 - u, b))) * mul)); };   // b＞1 偏重
const yuJin = (w) => (w >= 16 ? `${Math.floor(w / 16)} 斤${w % 16 ? ` ${w % 16} 兩` : ''}` : `${w} 兩`);
const yuRare = (id, ice) => id === 'fish_red' || id === 'fish_eel' || (!ice && id === 'fish_silver');
// 對手：s 本事 0–1、pace 一竿幾分鐘、big 愛釣大的、luck 運氣（偶爾一尾大的）；look 夏天、wl 冬天的棉襖
const YU_FOES = [
  { n: '江老七', role: '老漁夫・年年頭名', job: 'hunter', temper: 'quiet', s: 0.85, pace: 24, big: 1.6, luck: 0.1,
    look: { head: 'hat', hat: '#c8a860', hair: '#c8c2b8', skin: 3, cloth: '#4a5a6a', pants: '#3a3630' }, wl: { head: 'hood', hair: '#c8c2b8', skin: 3, body: 'robe', cloth: '#3a4a5a', trim: '#8a8a9a', pants: '#2a2622' },
    lines: ['「魚不咬鉤，是你心不靜。」', '「這條溪我釣了四十年。」'], brag: (w) => `「${yuJin(w)}，還行。」` },
  { n: '錢三擔', role: '貨郎・愛吹牛', job: 'trader', temper: 'hot', s: 0.35, pace: 16, big: 0.8, luck: 0.2,
    look: { head: 'short', hair: '#2a2622', skin: 2, cloth: '#8a5a2a', pants: '#4a4034' }, wl: { head: 'hat', hat: '#5a4a3a', skin: 2, body: 'robe', cloth: '#7a4a2a', trim: '#c8a060', pants: '#3a3028' },
    lines: ['「上回我一竿拉上來這——麼長的！」', '「今年頭名是我的，你們等著。」'], brag: (w) => `「少說也有 ${yuJin(w * 2)}！」` },
  { n: '阿蘆', role: '漁家的小姑娘・手很穩', job: 'herb', temper: 'mild', s: 0.65, pace: 22, big: 1, luck: 0.15,
    look: { head: 'bun', hair: '#1a1614', skin: 1, body: 'dress', cloth: '#5a8a8a', pants: '#3a3630' }, wl: { head: 'bun', hair: '#1a1614', skin: 1, body: 'robe', cloth: '#7a5a6a', trim: '#e6dfcf', pants: '#3a3630' },
    lines: ['「噓——別把魚嚇跑了。」', '「我爹說，手穩的人魚跑不掉。」'], brag: (w) => `「${yuJin(w)}。」（抿著嘴笑）` },
  { n: '賴葫蘆', role: '帶酒來的閒漢', job: 'drifter', temper: 'frank', s: 0.15, pace: 30, big: 1.2, luck: 0.6,
    look: { head: 'long', hair: '#3a3028', skin: 3, cloth: '#6a6a4a', pants: '#3a3630' }, wl: { head: 'hood', hair: '#3a3028', skin: 3, body: 'robe', cloth: '#5a5a3a', trim: '#8a7a5a', pants: '#2a2622' },
    lines: ['「喝一口，魚就來了。」', '「（打了個酒嗝）上鉤啦？沒有？再喝一口。」'], brag: (w) => `「嘿！${yuJin(w)}！這口酒沒白喝！」` }
];

/* ---------- 登記成各地的節 ---------- */
FLX.yuhui = { n: '魚會', where: '灰窯原・小溪東岸', map: 'wild', at: [1, 25], days: 1, hours: [300, 1080], deco: [] };
FLX.binghui = { n: '冰釣會', where: '灰窯原・小溪東岸', map: 'wild', at: [3, 20], days: 1, hours: [300, 1080], deco: [] };
for (const id of YU_IDS) { FL_IDS.push(id); flExtra(id); }
UD_AT.yuhui = UD_AT.binghui = '小溪東岸';
for (const id of YU_IDS) {
  const ice = id === 'binghui', T = YU_T[id], hm = (m) => udHm(m);
  Object.defineProperty(UD_DO, id, { get: () => (yuOff(id) ? '今年停辦。' : `${hm(T.s)} 開竿、${hm(T.e)} 收竿：找秤台的主事報名（${YU.FEE} 兩），坐上空著的${ice ? '冰洞' : '號樁'}比最大的一尾，總斤兩另有賞；不報名也能去看熱鬧。`) });
  Object.defineProperty(FL_STR.today, id, { get: () => (yuOff(id) ? `今年的${FLX[id].n}停辦了，小溪邊只貼了一張告示。` : `今天${FLX[id].n}：小溪東岸搭了秤台、插了號樁，${hm(T.s)} 鑼響開竿。報名找秤台的周秤頭。`) });
  Object.defineProperty(FL_STR.eve, id, { get: () => (yuOff(id) ? `明天的${FLX[id].n}，看樣子辦不成了。` : `明天${FLX[id].n}，江老七他們都在磨鉤子。`) });
  FL_STR.talk[id] = ice ? ['冰釣會一年就這一回，冰洞都鑿好了。', '江老七裹著棉襖，還是坐最深的那個洞。', '火盆邊站著看最舒服。'] : ['魚會看過沒？江老七又坐深水那頭。', '錢三擔吹的牛，比他釣的魚還大。', '那個迴水灣去年出過大的。'];
}
// 說明頁放在「賽事」那一頁（meet2.js 收），不塞進「各地的節」：那頁再加就要捲
const YU_HELP = ['魚會・冰釣會', `灰窯原小溪東岸。魚會夏第 25 日 07:00–11:00、冰釣會冬第 20 日 08:00–12:00。找秤台的周秤頭報名（${YU.FEE} 兩），坐上空著的號樁（冬天是冰洞）下竿，只算這段時間在號樁上釣起的魚，每尾當場秤斤兩。` +
  `位子有差：淺灘、水草邊咬得勤但魚小，深水、迴水灣咬得慢但出大魚。比最大的一尾：頭名青篾竿（線多撐一格）與 ${YU.PRIZE.big[0]} 兩，二、三名蚯蚓與銀兩；總斤兩頭名另賞 ${YU.PRIZE.tot} 兩。收竿後回秤台過秤唱名`];
/* ---------- 日子 ---------- */
// 某年某場：開竿 s、收竿 e、唱名 aw（絕對分鐘）、對手坐哪幾個號樁
function yuMeetOf(id, y) {
  const d0 = (y * SHL_DATA.TIME.YEAR_DAYS + flStart(FLX[id])) * 1440, T = YU_T[id], key = id + ':' + y;
  return { id, y, key, n: FLX[id].n, ice: id === 'binghui', d0, s: d0 + T.s, e: d0 + T.e, aw: d0 + T.e + 60, seats: yuSeatsOf(key) };
}
// 江老七先挑深水或迴水灣，其他三個抽
function yuSeatsOf(key) {
  const free = YU_SEATS.map((s, i) => i), big = free.filter(i => yuKind(i).big), out = [big[Math.floor(wr('yus:' + key, 0, 0) * big.length)]];
  free.splice(free.indexOf(out[0]), 1);
  for (let i = 1; i < YU_FOES.length; i++) out.push(free.splice(Math.floor(wr('yus:' + key, i, 0) * free.length), 1)[0]);
  return out;
}
let YU_MC = null;
function yuMeet() {
  if (YU_MC && YU_MC.d === day()) return YU_MC.M;
  const id = YU_IDS.find(i => flIs(i)); YU_MC = { d: day(), M: id ? yuMeetOf(id, flYear(S.t)) : null }; return YU_MC.M;
}
// 再幾天（1–3）是哪一場
function yuSoon() { const d = flDoy(S.t), Y = SHL_DATA.TIME.YEAR_DAYS; for (const id of YU_IDS) { const k = (flStart(FLX[id]) - d + Y) % Y; if (k >= 1 && k <= 3) return { id, k }; } return null; }
function yuOffNow(id) {
  if (window.YU_OFF !== undefined) return !!window.YU_OFF;
  return (typeof evtBusy === 'function' && evtBusy('huiyao')) || (typeof tideOn === 'function' && tideOn()) || (id === 'binghui' && typeof bzPh === 'function' && bzPh() === 'strike');
}
// 當天第一次看到就定下來，不會半天又辦起來
function yuOff(id) {
  const M = yuMeet(); if (!M || M.id !== id) return yuOffNow(id);
  const o = yuS().off; if (o[M.key] === undefined) o[M.key] = yuOffNow(id) ? 1 : 0; return !!o[M.key];
}
const yuLive = () => { const M = yuMeet(); return M && !yuOff(M.id) ? M : null; };
const yuMin = (M) => S.t - M.d0;

/* ---------- 存檔 ---------- */
function yuS() { const s = S.yu || (S.yu = {}); for (const [k, v] of [['hist', []], ['off', {}], ['best', 0]]) if (s[k] === undefined) s[k] = v; return s; }
function yuCur(M) { const s = yuS(); if (!s.cur || s.cur.key !== M.key) s.cur = { key: M.key, id: M.id, y: M.y, sign: 0, c: [], aw: 0 }; return s.cur; }

/* ---------- 東西 ---------- */
Object.assign(ITEMS, {
  yu_tag: { n: '魚會號牌', t: 'goods', v: 0, w: 0, ic: 'dogtag', desc: '一塊竹牌，烙著號數與一尾魚。魚會、冰釣會報了名拿的，留著當個念想。' },
  yu_soup: { n: '魚會的魚湯', t: 'food', v: 3, w: 1, ic: ITEMS.food_tang ? ITEMS.food_tang.ic : 'bread', sat: 30, heal: 5, desc: '魚會散場時秤台邊一人一碗的魚湯，參加的都有。' }
});
// 頭名的竿子：好釣竿的一支，落了「灰窯魚會」的款，叫青篾竿；拉竿線多撐一格
{ const N0 = afName; afName = function (it) { return it && it.id === 'rod_good' && it.by === YU.ROD_BY ? '青篾竿' : N0(it); }; }
const yuHasRod = () => P.inv.some(i => i.id === 'rod_good' && i.by === YU.ROD_BY);
{ const F0 = fishFight; fishFight = function (id, sp) { F0(id, sp); if (yuHasRod() && fishRod() === 'rod_good' && PANEL && PANEL.F && PANEL.F.id === id) PANEL.F.lim++; }; }
FL_GOODS.yu_bait = [['worm', 12, 1], ['bait_meat', 6, 2]];
Object.defineProperty(FL_GOODS, 'yu_food', { get: () => (yuMeet() && yuMeet().ice && ITEMS.soup_qh ? [['se_skewer', 6, 3], ['soup_qh', 4, 4]] : [['se_skewer', 6, 3], ['se_douhua', 6, 2]]).filter(g => ITEMS[g[0]]) });
FL_STALL_N.yu_bait = '餌攤'; FL_STALL_T.yu_bait = '賣蚯蚓、肉屑的小攤，魚會那天才擺。';
FL_STALL_N.yu_food = '吃食攤'; FL_STALL_T.yu_food = '炭火烤魚串，給來看熱鬧的人墊肚子。';
if (!SHL_LORE.CODEX.c_yu_jiang) SHL_LORE.CODEX.c_yu_jiang = { cat: '人物', title: '江老七', text: '灰窯鎮外小溪邊的老漁夫，夏天的魚會、冬天的冰釣會年年拿頭名。他總坐最深的那個位子，一竿下去半天不動，旁人等得不耐煩，他說：「魚不咬鉤，是你心不靜。」鎮上的人說他年輕時跟著商隊走過大河，見過一人高的魚。' };
if (typeof GDATA !== 'undefined') Object.assign(GDATA.MILE, {
  live_yu1: { n: '下過魚會的號樁', ok: () => !!(S.yu && S.yu.hist && S.yu.hist.length) },
  live_yu2: { n: '魚會拿了頭名', ok: () => !!(S.yu && S.yu.best === 1) }
});

/* ---------- 人：周秤頭、四個釣手、三個看熱鬧的 ---------- */
FL_NPC.yu_host = ['yuhui', '周秤頭', '魚會的主事', 'trader', 'frank', [33, 32], flL({ head: 'beard', hair: '#6a6258', skin: 2, cloth: '#3a5a7a', pants: '#2a2622' }), ['「報名找我，過秤也找我。」', '「鑼響開竿，鑼響收竿，中間的才算。」'], { yu: 'host' }];
YU_FOES.forEach((F, i) => { FL_NPC['yu_f' + i] = ['yuhui', F.n, F.role, F.job, F.temper, YU_SEATS[i], flL(F.look), F.lines, { yu: 'foe', yuI: i }]; });
const YU_FANS = [[32, 22], [32, 26], [31, 29]];
const YU_FAN_LOOK = [{ head: 'bun', hair: '#2a2420', skin: 1, body: 'dress', cloth: '#8a6a5a' }, { head: 'short', hair: '#3a3028', skin: 2, cloth: '#5a6a4a' }, { head: 'hat', hat: '#b89a5c', skin: 3, cloth: '#6a5a4a' }];
YU_FANS.forEach((pos, i) => { FL_NPC['yu_v' + i] = ['yuhui', ['看熱鬧的大嬸', '看熱鬧的窯工', '看熱鬧的老農'][i], '來看魚會的', ['herb', 'miner', 'herb'][i], 'mild', pos, flL(YU_FAN_LOOK[i]), ['「那個位子去年出過大的。」'], { yu: 'fan' }]; });
for (const id in FL_NPC) if (/^yu_/.test(id)) flDefNpc(id);
const YU_NPC = Object.keys(FL_NPC).filter(id => /^yu_/.test(id));
// 誰在場：佈場那段時間（05:00 起）到唱名後兩小時；停辦就不來
const yuWant = (id) => { const M = yuLive(); return !!M && mapId() === 'wild' && S.t >= M.d0 + 300 && S.t < M.aw + 120; };
{ const W0 = flWant; flWant = function (id) { return DEF[id] && DEF[id].yu ? yuWant(id) : W0(id); }; }
// 每年對手坐的號樁不同；冬天換棉襖
{ const E0 = flEnts; flEnts = function () {
  const M = yuMeet();
  if (M) YU_FOES.forEach((F, i) => { const d = DEF['yu_f' + i], [x, y] = YU_SEATS[M.seats[i]]; d.pos = [x, y]; d.sched = [[0, x, y, 0]]; d.look = flL(M.ice ? F.wl : F.look); });
  const had = new Set(S.ents.filter(e => /^yu_f/.test(e.def)).map(e => e.def)); E0();
  // 開竿前才來的：從橋頭的大路扛著竿子走到號樁（人不在附近時才這樣擺，免得當面瞬移）
  if (M && S.t < M.s - 15 && Math.abs(P.x - 35) + Math.abs(P.y - 30) > 14) S.ents.forEach(e => { const m = /^yu_f(\d)$/.exec(e.def); if (m && !had.has(e.def)) placeNear(e, 42 + 2 * m[1], 38); });
}; }
const yuEnt = (id) => S.ents.find(e => e.def === id && !e.dead);
const yuSeatAt = (x, y) => YU_SEATS.findIndex(s => s[0] === x && s[1] === y);
const yuWho = (i, M) => { const j = M.seats.indexOf(i); if (j >= 0) return YU_FOES[j].n; return P.x === YU_SEATS[i][0] && P.y === YU_SEATS[i][1] ? '你' : ''; };

/* ---------- 對手的成績：開竿前就照種子擲好整條時間線 [時刻, 魚, 兩] ---------- */
const YU_FC = {};
function yuFoeLog(M, i) {
  const ck = M.key + ':' + i; if (YU_FC[ck]) return YU_FC[ck];
  const F = YU_FOES[i], K = yuKind(M.seats[i]), r = (j, c) => wr('yuf:' + M.key, i * 997 + j, c), out = [];
  for (let j = 0, t = M.s + 6 + Math.floor(r(0, 9) * 18); t < M.e; j++) {
    if (r(j, 1) < 0.55 * K.bite * (0.75 + F.s * 0.5)) {
      const carp = 12 * F.big * (K.big ? 1.8 : (t - M.d0 < 480 ? 0.6 : 0.2)) * (1 + F.luck);   // 不在大魚位子的，清晨過了就少有鯉魚
      const pool = M.ice ? [['fish_small', 30 - F.s * 10], ['river_fish', 35], ['fish_silver', 25], ['fish_carp', 10 * F.big * (K.big ? 1.6 : 1)]] : [['fish_small', 40 - F.s * 15], ['river_fish', 35], ['fish_carp', carp]];
      let id; if (r(j, 2) < 0.004 + F.luck * 0.01) id = 'fish_red';
      else { let u = r(j, 3) * pool.reduce((s, p) => s + p[1], 0); id = pool.find(p => (u -= p[1]) < 0); id = (id || pool[0])[0]; }
      out.push([t, id, yuWeigh(id, 1 + F.s * 0.9 + F.luck * r(j, 5), K.w, r(j, 4))]);
    }
    t += Math.round(F.pace * (0.7 + r(j, 6) * 0.8));
  }
  return (YU_FC[ck] = out);
}
// 名次：每人 { n, look, c [[魚, 兩]], big 最大一尾, tot 總斤兩, me }
function yuRows(M, C) {
  const rows = YU_FOES.map((F, i) => ({ n: F.n, look: flL(M.ice ? F.wl : F.look), c: yuFoeLog(M, i).filter(r => r[0] <= S.t).map(r => [r[1], r[2]]) }));
  if (C && C.sign) rows.push({ n: '你', me: 1, look: plook(), c: C.c.map(r => [r[0], r[1]]) });
  for (const r of rows) { r.big = r.c.reduce((b, f) => (!b || f[1] > b[1] ? f : b), null); r.tot = r.c.reduce((s, f) => s + f[1], 0); }
  return rows;
}
const yuMeLast = (a, b) => (a.me ? 1 : b.me ? -1 : 0);   // 同分算對手在前
const yuByBig = (rows) => rows.slice().sort((a, b) => ((b.big ? b.big[1] : 0) - (a.big ? a.big[1] : 0)) || yuMeLast(a, b));
const yuByTot = (rows) => rows.slice().sort((a, b) => (b.tot - a.tot) || yuMeLast(a, b));

/* ---------- 你釣的：fish.js 照常，賽場上多了號樁前的魚、位子的差別、秤斤兩 ---------- */
// 號樁前那格水算一處魚影（魚會那天；冰釣會用冰洞）
let YU_VS = null;
{ const F0 = fishSpots; fishSpots = function () {
  const l = F0(), M = yuLive();
  if (!M || M.ice || mapId() !== 'wild' || CUR_MAP !== 'wild' || yuMin(M) < 300 || S.t >= M.aw) return l;
  return l.concat(YU_VS || (YU_VS = YU_SEATS.map(([x, y, k], i) => ({ k: K(x - 1, y), x: x - 1, y, n: 99, big: !!YU_KIND[k].big, yu: i }))));
}; }
{ const C0 = fishCtx; fishCtx = function (sp) { const c = C0(sp); if (sp && sp.yu !== undefined) c.yuBig = !!yuKind(sp.yu).big; return c; }; }
{ const ok0 = FISH_KINDS.fish_carp.ok; FISH_KINDS.fish_carp.ok = (c) => ok0(c) || (!!c.yuBig && c.kind === 'river'); }
{ const B0 = fishBiteP; fishBiteP = function (sp, bait) {
  let p = B0(sp, bait); if (!sp || sp.yu === undefined) return p;
  const K = yuKind(sp.yu); p *= K.bite; if (K.noon && fishCtx(sp).noon) p /= FISH.BITE.noon;
  return Math.min(FISH.BITE.max, p);
}; }
{ const P0 = fishPick; fishPick = function (sp, bait) { const K = sp && sp.yu !== undefined && yuKind(sp.yu); if (K && K.junk && !fishF('id') && rnd() < K.junk) return 'fish_weed'; return P0(sp, bait); }; }
// 冰洞：位子的咬鉤率照乘
{ const I0 = seIceFish; seIceFish = function (k, go) {
  const i = yuSeatAt(P.x, P.y), M = yuLive(); if (!go || i < 0 || !M || !M.ice) return I0.apply(this, arguments);
  const b0 = SE.ICE.bite; SE.ICE.bite *= yuKind(i).bite;
  try { return I0.apply(this, arguments); } finally { SE.ICE.bite = b0; }
}; }
// 上鉤了：坐在號樁上、開竿到收竿之間、報了名的，秤斤兩記帳
{ const L0 = fishLand; fishLand = function (id, sp) { const r = L0(id, sp); yuCatch(id); return r; }; }
function yuCatch(id) {
  const M = yuLive(); if (!M || !FISH_KINDS[id] || mapId() !== 'wild') return;
  const C = yuCur(M), i = yuSeatAt(P.x, P.y); if (!C.sign) return;
  if (i < 0) return log(`不在號樁上釣的，這尾不算${M.n}的數。`, 'bad');
  if (S.t < M.s) return log('還沒開鑼，這尾不算。', 'bad');
  if (S.t > M.e + 10) return log('收竿鑼響過了，這尾不算。', 'bad');
  const K = yuKind(i), w = yuWeigh(id, 1 + profLv('diao') / 100 * 0.8 + (K.big ? 0.2 : 0), K.w, rnd());
  C.c.push([id, w, S.t, i]);
  log(`周秤頭隔著岸喊：「${i + 1} 號，${ITEMS[id].n}，${yuJin(w)}！」`, 'good'); UI.float(P.x, P.y, yuJin(w), '#f2d45c');
  if (yuRare(id, M.ice)) { log(`岸上一片譁然：「${ITEMS[id].n}！這可少見！」`, 'good'); yuCheer('「' + ITEMS[id].n + '！」'); }
  else if (w >= 64) yuCheer('「好大一尾！」');
}
const yuCheer = (t) => { for (let i = 0; i < YU_FANS.length; i++) { const e = yuEnt('yu_v' + i); if (e) say(e, i ? pick(['「好！」', '「了不得！」', t]) : t, { chat: 1 }); } };

/* ---------- 每格：鑼、對手舉魚、看熱鬧的閒話、唱名、角落的前三名 ---------- */
WK_SYNC.push(yuSync);
function yuSync() {
  yuDeco();
  const s = yuS(), old = s.cur;
  if (old && old.sign && !old.aw && (!yuMeet() || yuMeet().key !== old.key)) yuAward(yuMeetOf(old.id, old.y), old);   // 睡過了唱名那段
  const M = yuLive(); yuMini(M); if (!M) return;
  const C = yuCur(M), here = mapId() === 'wild' && Math.abs(P.x - 32) < 20 && Math.abs(P.y - 27) < 16;
  if (!C.g1 && S.t >= M.s) { C.g1 = 1; if (S.t < M.e && (here || C.sign)) { log(`咚——！${M.n}開竿的鑼響了。${C.sign ? '坐上空著的號樁下竿，收竿前釣的才算。' : ''}`, 'sys'); yuSayHost('「開竿——！」'); } }
  if (!C.g2 && S.t >= M.e) { C.g2 = 1; if (here || C.sign) { log(`咚——！收竿的鑼響了。${C.sign && !C.aw ? '回秤台找周秤頭過秤。' : ''}`, 'sys'); yuSayHost('「收竿——！上秤！」'); } }
  if (S.t >= M.aw && !C.aw) yuAward(M, C);
  if (mapId() !== 'wild') return;
  let news = null;
  YU_FOES.forEach((F, i) => {
    const e = yuEnt('yu_f' + i); if (!e) return;
    const [x, y] = YU_SEATS[M.seats[i]]; if (e.x === x && e.y === y) e.fx = -1;
    const L = yuFoeLog(M, i), n = L.filter(r => r[0] <= S.t).length;
    if (e._yuK !== M.key) { e._yuK = M.key; e._yuN = n; return; }
    if (n <= e._yuN) return; e._yuN = n;
    const [t, id, w] = L[n - 1]; e._yuUp = performance.now(); e._yuF = id;
    if (here && (!news || t > news[0])) news = [t, e, F, id, w];
  });
  // 一格只讓最近上魚的那一個開口（跳過一段時間時不會一次冒一排泡泡）
  if (news) { const [, e, F, id, w] = news; say(e, F.brag(w), { chat: 1 }); if (w >= 48 || yuRare(id, M.ice)) { log(`${F.n}拉上來一尾${ITEMS[id].n}，${yuJin(w)}。`); yuCheer(yuRare(id, M.ice) ? `「${ITEMS[id].n}！」` : `「${F.n}，好樣的！」`); } }
  for (let i = 0; i < YU_FANS.length; i++) { const e = yuEnt('yu_v' + i); if (e && e.x === YU_FANS[i][0] && e.y === YU_FANS[i][1]) e.fx = -1; }
  if (here && S.t >= M.d0 + 360 && S.t < M.aw && S.t - (C.ch || 0) >= 25) { C.ch = S.t; const e = yuEnt('yu_v' + Math.floor(rnd() * YU_FANS.length)); if (e) say(e, yuFanLine(M), { chat: 1 }); }
}
const yuSayHost = (t) => { const e = yuEnt('yu_host'); if (e) say(e, t, { chat: 1 }); };
// 看熱鬧的說哪個位子好：挑一個空著的大魚位子
function yuFanLine(M) {
  const free = YU_SEATS.map((s, i) => i).filter(i => !M.seats.includes(i)), big = free.find(i => yuKind(i).big);
  const top = yuByBig(yuRows(M, yuCur(M)))[0];
  return pick([big !== undefined ? `「${big + 1} 號那個${yuKind(big).n}今年空著，去年從那兒拉上來過五斤的鯉魚。」` : '「好位子都讓人佔了，晚來的只能坐淺灘。」',
    `「${YU_FOES[0].n}又坐${yuKind(M.seats[0]).n}那頭，年年如此。」`, top && top.big ? `「眼下${top.n}那尾${ITEMS[top.big[0]].n}最大，${yuJin(top.big[1])}。」` : '「還沒人上魚呢。」',
    '「錢三擔的嘴比他的竿子還長。」', M.ice ? '「冰底下的魚懶，得有耐性。」' : '「清晨那陣鯉魚肯咬，日頭一高就難了。」']);
}

/* ---------- 唱名、頒獎 ---------- */
function yuAward(M, C) {
  if (C.aw) return null; C.aw = 1;
  const rows = yuRows(M, C), big = yuByBig(rows), tot = yuByTot(rows), me = rows.find(r => r.me), on = mapId() === 'wild';
  const fn = (r) => (r.big ? `${ITEMS[r.big[0]].n} ${yuJin(r.big[1])}` : '空簍');
  if (on || me) log(`【${M.n}】周秤頭唱名：頭名${big[0].n}（${fn(big[0])}）、二名${big[1].n}（${fn(big[1])}）、三名${big[2].n}（${fn(big[2])}）；總斤兩頭名${tot[0].n}（${yuJin(tot[0].tot)}）。`, 'sys');
  if (on) { yuSayHost(`「頭名——${big[0].n}！」`); yuCheer(big[0].me ? '「外來的拿了頭名！」' : `「${big[0].n}！」`); }
  if (!me) return null;
  const r = big.indexOf(me) + 1, rt = tot.indexOf(me) + 1, got = [], P0 = YU.PRIZE;
  const give = (id, n) => { if (id === 'gold') P.gold += n; else addItem(id, n); got.push([id, n]); };
  if (r === 1) { if (!yuHasRod()) { addItem('rod_good', 1, 0, 0, 0, { by: YU.ROD_BY }); got.push(['rod_good', 1]); give('gold', P0.big[0]); } else if (!countItem('xt_rod')) { give('xt_rod', 1); give('gold', P0.big[0]); } else give('gold', P0.big[0] + 25); }
  else if (r <= 3) { give('worm', P0.worm[r - 1]); give('gold', P0.big[r - 1]); }
  if (rt === 1 && me.tot) { give('gold', P0.tot); give('bait_meat', P0.totBait); }
  const rare = me.c.find(f => yuRare(f[0], M.ice)); if (rare) give('gold', P0.rare);
  give('yu_soup', 1);
  const gold = got.filter(g => g[0] === 'gold').reduce((s, g) => s + g[1], 0);
  log(r === 1 ? `你的${fn(me)}是全場最大的一尾！${got[0][0] === 'rod_good' ? '周秤頭把一支青篾竿遞到你手上，' : got[0][0] === 'xt_rod' ? '周秤頭把一支紫竹長竿遞到你手上，' : ''}連同 ${gold} 兩賞銀。旁邊的江老七捻著鬍子點了點頭。`
    : r <= 3 ? `你拿了第 ${r} 名（${fn(me)}），得了蚯蚓和 ${gold} 兩。` : me.big ? `你排第 ${r} 名（${fn(me)}），沒進前三。` : '你的魚簍是空的，排在最後。', r <= 3 ? 'good' : '');
  if (rt === 1 && me.tot) log(`總斤兩也是你最多（${yuJin(me.tot)}），另賞 ${P0.tot} 兩和一包肉屑。`, 'good');
  if (rare) log(`你那尾${ITEMS[rare[0]].n}讓周秤頭多看了兩眼：「這魚少見，賞你 ${P0.rare} 兩。」`, 'good');
  log('散場前，秤台邊一人一碗魚湯。', 'good');
  const s = yuS(); s.hist.push({ key: M.key, n: M.n, y: M.y, rank: r, rt, big: me.big, tot: me.tot, of: rows.length });
  if (!s.best || r < s.best) s.best = r;
  UI.refresh(); return { r, rt, got };
}

/* ---------- 名次牌（撞名次牌、找主事「看名次」、過秤唱名）：圖示為主 ---------- */
function yuBoard(got) {
  const M = yuMeet(); if (!M) return;
  openPanel({ render() {
    const C = yuCur(M), rows = yuRows(M, C), big = yuByBig(rows), tot = yuByTot(rows), ic = (id) => `<img src="${ITEMS[id] ? itemIconURL(id) : icoURL(id)}" alt="">`;
    const st = S.t < M.s ? `${udHm(M.s - M.d0)} 開竿` : S.t < M.e ? `還剩 ${udHm(M.e - S.t)}` : C.aw ? '唱過名了' : '收竿・等過秤';
    const line = (r, i, v) => `<div class="yrow${r.me ? ' me' : ''}"><b>${i + 1}</b><img class="fc" src="${faceURL(r.look)}" alt=""><span>${esc(r.n)}</span>` +
      (v ? (r.big ? `${ic(r.big[0])}<em>${yuJin(r.big[1])}</em>` : '<em>—</em>') : `<small>${r.c.length}尾</small><em>${r.tot ? yuJin(r.tot) : '—'}</em>`) + '</div>';
    const prize = (a, t) => `<span>${ic(a)}<i>${t}</i></span>`;
    return { title: `名次牌<small>${M.n}・${st}</small>`, cls: 'yup', body:
      `<div class="ycols"><div><h3>${ic(M.ice ? 'fish_silver' : 'fish_carp')}最大一尾</h3>${big.map((r, i) => line(r, i, 1)).join('')}
        <div class="yprz">${prize('rod_good', '1')}${prize('ui_coin', YU.PRIZE.big[0])}${prize('worm', '2・3')}</div></div>
      <div><h3>${ic('fish_small')}總斤兩</h3>${tot.map((r, i) => line(r, i, 0)).join('')}
        <div class="yprz">${prize('ui_coin', YU.PRIZE.tot)}${prize('fish_red', YU.PRIZE.rare)}${prize('yu_soup', '人人')}</div></div></div>` +
      (got ? `<div class="ygot"><b>你拿到</b>${got.map(([id, n]) => `<span>${ic(id === 'gold' ? 'ui_coin' : id)}<i>${id === 'gold' ? n + ' 兩' : '×' + n}</i></span>`).join('')}</div>` : '') };
  }, on: {} });
}
// 角落的前三名：開竿到唱名、人在賽場一帶或報了名
let YU_MINI = null, YU_MINI_K = '';
function yuMini(M) {
  const C = M && yuCur(M), show = M && S.t >= M.s && S.t < M.aw && !C.aw && ((mapId() === 'wild' && P.x < 50 && P.y < 45) || C.sign);
  let k = ''; const rows = show ? yuByBig(yuRows(M, C)) : [];
  if (show) k = rows.map(r => r.n + (r.big ? r.big[1] : 0)).join() + (S.t < M.e ? Math.ceil((M.e - S.t) / 10) : 'end');
  if (k === YU_MINI_K) return; YU_MINI_K = k;
  if (!YU_MINI) { YU_MINI = document.createElement('div'); YU_MINI.id = 'yu-mini'; document.body.appendChild(YU_MINI); }
  YU_MINI.hidden = !show; if (!show) return;
  const me = rows.findIndex(r => r.me), list = rows.slice(0, 3).concat(me > 2 ? [rows[me]] : []);
  YU_MINI.innerHTML = `<div class="yt"><img src="${itemIconURL(M.ice ? 'fish_silver' : 'fish_carp')}" alt="">${S.t < M.e ? udHm(M.e - S.t) : '收竿'}</div>` +
    list.map(r => `<div class="ym${r.me ? ' me' : ''}"><b>${rows.indexOf(r) + 1}</b><img class="fc" src="${faceURL(r.look)}" alt="">${r.big ? `<img src="${itemIconURL(r.big[0])}" alt=""><em>${yuJin(r.big[1])}</em>` : '<em>—</em>'}</div>`).join('');
}
document.head.insertAdjacentHTML('beforeend', `<style>
#yu-mini { position: fixed; left: 12px; top: 12px; z-index: 5; padding: 6px 8px; background: rgba(13,20,26,.82); border: 1px solid #36505c; border-radius: 4px; font: 14px/1.2 var(--f-story); color: #efe6cf; pointer-events: none; display: grid; gap: 3px; min-width: 120px; }
#yu-mini[hidden] { display: none; }
#yu-mini img { width: 20px; height: 20px; image-rendering: pixelated; } #yu-mini img.fc { width: 32px; height: 32px; }
#yu-mini .yt { display: flex; gap: 6px; align-items: center; color: #f2d45c; } #yu-mini .ym { display: flex; gap: 5px; align-items: center; } #yu-mini .ym b { width: 12px; color: #9fb0b8; } #yu-mini .ym.me em { color: #8fd07f; }
.panel.yup { width: min(720px, 100%); }
.yup h2 small { margin-left: 10px; font-size: 15px; color: var(--muted); }
.yup .ycols { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.yup h3 { display: flex; gap: 6px; align-items: center; margin: 0 0 6px; font: 700 18px var(--f-story); } .yup img { width: 28px; height: 28px; image-rendering: pixelated; }
.yup .yrow { display: grid; grid-template-columns: 18px 36px 1fr 30px 92px; gap: 6px; align-items: center; padding: 3px 6px; font: 16px var(--f-story); background: #0f1a20; margin-bottom: 3px; }
.yup .yrow img.fc { width: 32px; height: 32px; } .yup .yrow b { color: #f2d45c; } .yup .yrow em { font-style: normal; text-align: right; white-space: nowrap; } .yup .yrow small { color: var(--muted); text-align: right; }
.yup .yrow.me { box-shadow: inset 0 0 0 2px #8fd07f; }
.yup .yprz, .yup .ygot { display: flex; gap: 10px; align-items: center; margin-top: 8px; color: var(--muted); } .yup .yprz span, .yup .ygot span { display: flex; align-items: center; gap: 2px; } .yup i { font-style: normal; font-size: 14px; }
.yup .ygot { margin-top: 14px; padding: 8px 10px; background: #1a2a1a; color: #efe6cf; } .yup .ygot b { color: #8fd07f; margin-right: 6px; }
</style>`);

/* ---------- 擺設：前三天兩張告示；當天秤台、號樁（冰洞）、攤子、旗；停辦只剩告示 ---------- */
const YU_NOTICE_AT = [[85, 44], [45, 37]];
function yuWantDeco() {
  if (mapId() !== 'wild' || CUR_MAP !== 'wild') return [];
  const M = yuMeet(), soon = yuSoon(), out = [];
  if (soon) return YU_NOTICE_AT.map(([x, y]) => [x, y, O.YU_NOTICE, yuOff(soon.id) ? 2 : soon.id === 'binghui' ? 1 : 0]);
  if (!M || yuMin(M) < 300 || yuMin(M) >= 1080) return out;
  if (yuOff(M.id)) return YU_NOTICE_AT.concat([[33, 32]]).map(([x, y]) => [x, y, O.YU_NOTICE, 2]);
  out.push([31, 32, O.YU_BOARD, M.ice ? 1 : 0], [32, 32, O.YU_TABLE, 0], [34, 32, O.YU_SCALE, 0], [35, 32, O.YU_RACK, 0], [37, 32, O.YU_FLAG, 0],
    [38, 34, O.YU_STALL, 0], [40, 34, O.YU_STALL, 1], [YU_NOTICE_AT[1][0], YU_NOTICE_AT[1][1], O.YU_NOTICE, M.ice ? 1 : 0]);
  YU_SEATS.forEach(([x, y], i) => { out.push([x, y, 0]); if (M.ice) out.push([x - 1, y, O.YU_HOLE, i]); else out.push([YU_STAKE_AT[i][0], YU_STAKE_AT[i][1], O.YU_STAKE, i]); });
  if (M.ice) out.push([31, 22, O.YU_FIRE, 0], [30, 28, O.YU_FIRE, 0], [33, 34, O.YU_FIRE, 0]);
  return out;
}
// 照 fest_local.js flDeco：寫回地圖、讓開草花石頭，換了樣子或過了時辰還原
let YU_KS = [], YU_DK = '';
function yuDeco() {
  const want = yuWantDeco(), key = JSON.stringify(want);
  if (key === YU_DK && YU_KS.every(([k, o]) => OB[k] === o)) return;
  for (const [k, o, p, pv] of YU_KS) if (OB[k] === o) { OB[k] = p; if (pv === undefined) delete OVAR[k]; else OVAR[k] = pv; }
  for (let i = LIGHTS.length - 1; i >= 0; i--) if (LIGHTS[i].yu) LIGHTS.splice(i, 1);
  YU_KS = []; YU_DK = key;
  for (const [x, y, o, v] of want) {
    const k = K(x, y), water = o === O.YU_HOLE;
    if (!water && (!FL_OVER.has(OB[k]) || NODE_AT[k] || ROAD[k] || (o && (entAt(x, y) || (P.x === x && P.y === y))))) { if (o) YU_DK = ''; continue; }   // 有人站著：下一格再試
    if (water && (OB[k] && OB[k] !== o)) continue;
    YU_KS.push([k, o, OB[k], OVAR[k]]); OB[k] = o; if (v !== undefined) OVAR[k] = v;
    if (o === O.YU_FIRE) LIGHTS.push({ x, y, r: 2.4, o, yu: 1 });
  }
}

/* ---------- 物件 ---------- */
const yuH = (act, st, t, off) => ({ how: '撞上去', act, t: t || '', st: st || '', off: !!off });
Object.assign(ODEF[O.YU_BOARD], { use() { yuBoard(); }, hint() { return yuH('看名次牌', '誰的魚最大、誰的總斤兩最多'); } });
Object.assign(ODEF[O.YU_TABLE], {
  use() { const e = yuEnt('yu_host'); if (e) UI.interact(e); else log('報名檯上攤著帳簿，主事不在。'); },
  hint() { return yuH('找主事', '報名、問位子、過秤、賣魚'); }
});
Object.assign(ODEF[O.YU_SCALE], {
  use(x, y) { log('一桿大秤，秤桿上的星密密麻麻，秤鉤上掛著今早的頭一尾鯉魚。'); say([x, y], '過秤找周秤頭'); },
  hint() { return yuH('看秤', '過秤找周秤頭'); }
});
Object.assign(ODEF[O.YU_RACK], {
  use(x, y) { log('橫木上吊著幾尾魚，每尾腮上穿著一根草繩，繩上綁著號牌。'); say([x, y], '過了秤的魚掛這裡'); },
  hint() { return yuH('看橫木', '過了秤的魚掛這裡'); }
});
Object.assign(ODEF[O.YU_FLAG], { use(x, y) { say([x, y], '藍底白魚：灰窯魚會'); }, hint() { return yuH('看旗', '灰窯魚會的旗'); } });
Object.assign(ODEF[O.YU_FIRE], {
  use(x, y) { P.cold = Math.max(0, (P.cold || 0) - 30); passTime(10, { safe: 1 }); log('你在火盆邊烤了烤手，身子暖了些。'); say([x, y], '暖和'); UI.refresh(); },
  hint() { return yuH('烤火', '寒意 −30', '10 分鐘'); }
});
Object.assign(ODEF[O.YU_STALL], {
  use(x, y, k) { flStallBuy(OVAR[k] ? 'yu_food' : 'yu_bait'); },
  hint(k) { const g = FL_GOODS[OVAR[k] ? 'yu_food' : 'yu_bait'][0]; return yuH('買' + ITEMS[g[0]].n, '只有賽事那天擺'); }
});
function yuNoticeText(v) {
  const s = yuSoon(), M = yuMeet(), id = s ? s.id : M ? M.id : 'yuhui', F = FLX[id], T = YU_T[id];
  if (v === 2) return `「今年${F.n}停辦。來年再會。——灰窯魚會」`;
  return `「${SHL_DATA.SEASONS[F.at[0]]}第 ${F.at[1]} 日，小溪東岸${F.n}。${udHm(T.s)} 鑼響開竿，${udHm(T.e)} 收竿。報名費 ${YU.FEE} 兩，秤台找周秤頭。比最大的一尾，頭名有好竿子。——灰窯魚會」`;
}
Object.assign(ODEF[O.YU_NOTICE], {
  use(x, y, k) { const t = yuNoticeText(OVAR[k] | 0); log(`告示：${t}`, 'sys'); say([x, y], (OVAR[k] | 0) === 2 ? '停辦' : t.slice(1, t.indexOf('。') + 1), { info: 1 }); },
  hint(k) { const s = yuSoon(), v = OVAR[k] | 0; return yuH('看告示', v === 2 ? '今年停辦' : s ? `再 ${s.k} 天是${FLX[s.id].n}` : '今天就是'); }
});
// 號樁：說這個位子的樣子、誰坐著
Object.assign(ODEF[O.YU_STAKE], {
  use(x, y, k) { const i = OVAR[k] | 0, K0 = yuKind(i), M = yuMeet(), w = M && yuWho(i, M); log(`${i + 1} 號・${K0.n}：${K0.d}。${w ? w + '坐著。' : '空著。'}`); say([x, y], `${K0.n}・${w || '空著'}`); },
  hint(k) { const i = OVAR[k] | 0, K0 = yuKind(i), M = yuMeet(), w = M && yuWho(i, M); return yuH('看位子', `${i + 1} 號${K0.n}・${K0.d}・${w ? w + '坐著' : '空著'}`); }
});
Object.assign(ODEF[O.YU_HOLE], {
  use(x, y, k) {
    const i = OVAR[k] | 0, M = yuMeet(), w = M && yuWho(i, M);
    if (!(P.x === YU_SEATS[i][0] && P.y === YU_SEATS[i][1])) return log(w && w !== '你' ? `${i + 1} 號冰洞${w}坐著。` : `坐到 ${i + 1} 號冰洞東邊的岸上才釣得到。`);
    seIceFish(k);
  },
  hint(k) { const i = OVAR[k] | 0, K0 = yuKind(i), M = yuMeet(), w = M && yuWho(i, M); return yuH('冰釣', `${i + 1} 號${K0.n}・${K0.d}${w && w !== '你' ? '・' + w + '坐著' : ''}・今天還有 ${Math.max(0, seIceLeft(k))} 尾`, '半小時', !fishRod()); }
});
// 冰洞在水上：fish.js 撞水會直接下竿，先接住
{ const TM0 = tryMove; tryMove = function (dx, dy, atk) {
  const x = P.x + dx, y = P.y + dy;
  if (S && !S.over && !S.arrest && inb(x, y) && OB[K(x, y)] === O.YU_HOLE && !entAt(x, y)) { P.face = [dx, dy]; if (dx) P.fx = dx; stopHold(); objBump(x, y); return false; }
  return TM0(dx, dy, atk);
}; }

/* ---------- 跟主事說話：報名、問位子、看名次、過秤、賣魚 ---------- */
Object.assign(HB, { yu_sign: ['ui_coin', '報名'], yu_seat: ['ui_rumor', '問位子'], yu_board: ['scroll', '看名次'], yu_weigh: ['fish_carp', '過秤'], yu_sell: ['ui_coin', '賣魚'] });
const yuFish = () => [...FISH_SELL, 'fish_red'].filter(id => countItem(id));
WK_TALK.push((e) => {
  if (e.def !== 'yu_host') return [];
  const M = yuLive(); if (!M) return [];
  const C = yuCur(M), o = [], late = S.t >= M.s + YU.LATE;
  if (!C.sign) o.push({ act: 'yu_sign', label: '報名', extra: late ? '開竿太久，不收了' : `${YU.FEE} 兩・拿號牌`, dis: late || P.gold < YU.FEE });
  o.push({ act: 'yu_seat', label: '問位子', extra: '哪個號樁好' }, { act: 'yu_board', label: '看名次', extra: '名次牌' });
  if (C.sign && S.t >= M.e && !C.aw) o.push({ act: 'yu_weigh', label: '過秤', extra: '唱名、頒獎' });
  const n = yuFish().reduce((s, id) => s + countItem(id), 0); o.push({ act: 'yu_sell', label: '賣魚', extra: `比平常多三成・身上 ${n} 尾`, dis: !n });
  return o;
});
Object.assign(WK_ON, {
  yu_sign() {
    const M = yuLive(); if (!M) return; const C = yuCur(M);
    if (C.sign || S.t >= M.s + YU.LATE) return; if (P.gold < YU.FEE) { this.line = '「五兩報名費，湊齊了再來。」'; return; }
    P.gold -= YU.FEE; C.sign = 1; addItem('yu_tag', 1); loreAdd('c_yu_jiang', M.n);
    const where = M.ice ? '冰洞' : '號樁';
    this.line = `「號牌拿好。規矩就三句：鑼響開竿、鑼響收竿，中間釣的才算；得坐在空著的${where}上釣；比最大的一尾，總斤兩另有賞。」`;
    log(`你交了 ${YU.FEE} 兩，報名${M.n}，拿到一塊號牌。`, 'good');
    log(`周秤頭：「${udHm(M.s - M.d0)} 開竿、${udHm(M.e - M.d0)} 收竿，收了竿回來過秤。位子先到先坐，空著的隨你挑。」`, 'sys'); UI.refresh();
  },
  yu_seat() {
    const M = yuLive(); if (!M) return; const free = YU_SEATS.map((s, i) => i).filter(i => !M.seats.includes(i));
    this.line = `「深水、迴水灣出大的，咬得慢；淺灘、水草邊咬得勤，魚小；樹蔭底下正午也有魚。今年空著的是${free.map(i => `${i + 1} 號${yuKind(i).n}`).join('、')}。」`;
  },
  yu_board() { headClose(); yuBoard(); },
  yu_weigh() { const M = yuLive(); if (!M) return; const r = yuAward(M, yuCur(M)); headClose(); yuBoard(r && r.got); },
  yu_sell() {
    let g = 0, n = 0; for (const id of yuFish()) { const k = countItem(id); takeItems(id, k); g += Math.round(ITEMS[id].v * YU.SELL * k); n += k; }
    if (!n) return; P.gold += g; this.line = `「${n} 尾，算你 ${g} 兩。今天的價錢好。」`; log(`你把 ${n} 尾魚賣給周秤頭，拿了 ${g} 兩。`, 'good'); UI.refresh();
  }
});

/* ---------- 說話：對手吹自己的簍、看熱鬧的講位子；鎮上前後幾天的閒話 ---------- */
function yuTalk(e) {
  const d = DEF[e.def], M = yuLive();
  if (d.yu === 'foe' && M) { const F = YU_FOES[d.yuI], c = yuFoeLog(M, d.yuI).filter(r => r[0] <= S.t), b = c.reduce((m, r) => Math.max(m, r[2]), 0); return S.t >= M.s && b && rnd() < .5 ? F.brag(b) : pick(F.lines); }
  if (d.yu === 'fan' && M) return yuFanLine(M);
  return pick(d.lines);
}
function yuGossip() {
  if (!udNear('wild')) return '';
  const s = yuSoon(); if (s && !yuOff(s.id)) return pick([`${s.k === 1 ? '明天' : `再 ${s.k} 天`}小溪邊${FLX[s.id].n}，江老七又要拿頭名了吧。`, `${FLX[s.id].n}報名五兩，頭名有一支好竿子。`]);
  const h = yuS().hist[yuS().hist.length - 1];
  for (const id of YU_IDS) {
    const M = yuMeetOf(id, flYear(S.t)); if (S.t < M.aw || S.t > M.aw + YU.GOSSIP * 1440) continue;
    if (h && h.key === M.key) return h.rank === 1 ? `聽說今年${M.n}的頭名換人了，是個外來的${h.big ? `，一尾${ITEMS[h.big[0]].n}${yuJin(h.big[1])}` : ''}。江老七氣得三天沒出門。` : `今年${M.n}你也去了？排第 ${h.rank}，不容易了。`;
    const top = yuByBig(yuRows(M, null))[0]; return top.big ? `今年${M.n}又是${top.n}拿頭名，那尾${ITEMS[top.big[0]].n}足足${yuJin(top.big[1])}。` : '';
  }
  return '';
}
{ const T0 = talkLine; talkLine = function (e) {
  const d = DEF[e.def]; if (d && d.yu) return yuTalk(e);
  if (e.k === 'npc' && d && !d.flF && rnd() < .3) { const g = yuGossip(); if (g) return g; }
  return T0(e);
}; }

/* ---------- 畫：號樁前的水、冰面、竿子與舉起來的魚 ---------- */
WK_FX.push((now, x0, y0, x1, y1) => {
  if (mapId() !== 'wild') return; const M = yuLive(); if (!M || yuMin(M) < 300 || yuMin(M) >= 1080) return;
  if (M.ice) yuIceDraw(x0, y0, x1, y1);
  else YU_SEATS.forEach(([x, y, k]) => { if (x >= x0 && x <= x1 + 1 && y >= y0 && y <= y1) yuWaterDraw((x - 1) * 16 - camx, y * 16 - camy, now, k); });
  const rod = (e, i) => { const p = rpos(e, now); yuRodDraw(Math.round(p[0] * 16 - camx), Math.round(p[1] * 16 - camy), now, -1, e._yuUp && now - e._yuUp < 2600 ? 1 : 0, e._yuF || 'river_fish', i); };
  YU_FOES.forEach((F, i) => { const e = yuEnt('yu_f' + i), [x, y] = YU_SEATS[M.seats[i]]; if (e && e.x === x && e.y === y && S.t < M.e + 30 && S.t >= M.s - 60) rod(e, i); });
  if (yuSeatAt(P.x, P.y) >= 0 && P.fx < 0 && fishRod() && S.t < M.e) rod(P, 9);
  // 還在路上的：竿子扛在肩上
  YU_FOES.forEach((F, i) => { const e = yuEnt('yu_f' + i); if (!e || (e.x === YU_SEATS[M.seats[i]][0] && e.y === YU_SEATS[M.seats[i]][1]) || S.t >= M.e) return;
    const p = rpos(e, now), sx = Math.round(p[0] * 16 - camx) + 8, sy = Math.round(p[1] * 16 - camy) + 4, d = e.fx < 0 ? 1 : -1;
    vg.strokeStyle = OUT; vg.lineWidth = 2; vg.beginPath(); vg.moveTo(sx - d * 2, sy + 4); vg.lineTo(sx + d * 9, sy - 13); vg.stroke(); vg.strokeStyle = '#c8b070'; vg.lineWidth = 1; vg.beginPath(); vg.moveTo(sx - d * 2, sy + 4); vg.lineTo(sx + d * 9, sy - 13); vg.stroke(); });
});
