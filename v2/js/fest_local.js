'use strict';
/* V2-SD 各地的節第一批（docs/specs/SPEC-V2-CAL.md 3.2、第 7 節第 6 條）：開窯日、圍獵、鬼市大開、白虎校閱、驅瘴。
 * 照 fest.js 的做法（擺設寫回地圖、鎮民聚到場子上、店早收或休市、場子上的祭攤），但不改 fest.js：festSync、festShut、festDawn、anchorOf、hudClock 都用包的。
 * 日子由日期推得（FLX.at：[季 0–3, 日 1–30]、days 幾天、night 入夜才開）；FEST_EXTRA（另一件工項在 fest.js 定義）有就登記，給日曆提示與「歲時」頁。
 *   開窯日（灰窯鎮窯場，春 8 日）：搬煤添柴（窯幫聲望）、賭頭一窯成不成（17:00 開窯結算）、打造品級略高；開窯餅；暗路：塞錢給燒窯的打聽火候。
 *   圍獵（野徑岔口，秋 20–22 日）：交獵物給秤手比斤兩，第三天 18:00 唱名、前三名有獎；獵人炙肉；暗路：偷獵物架上別人的獵物充數（被看見除名）。
 *   鬼市大開（渡陰關後巷，夏 10–12 日入夜）：席子與燈多一倍、兩個蒙面商人賣平常買不到的貨（黑水盟的人八折）；守關兵這三夜多突查。
 *   白虎校閱（鎮西城校場，春 20 日 08–12 時）：白虎兵列陣、城裡掛旗；圍觀（見聞）、在名冊上的人點卯操演有賞；白虎小旗；暗路：東口關這天不盤查。
 *   驅瘴（瘴口村，夏 5 日）：家家門口掛蠱草、村口藥堆冒綠煙；採蠱草交給燒藥的老巫、避瘴香囊；瘴澤的瘴氣累積減半；暗路：摘人家門口的蠱草。
 * 物件 1220–1229（畫在 art_festloc.js）；存檔 S.fl = { did 做過的事→日, bet 頭一窯的注, hunt 圍獵, gm 鬼市這一夜剩的貨, pk 採過的蠱草叢→日, stall 節攤今天剩的份, gate 東口關放行說過的日 }，缺了就補。
 * 對外：flOn(id[, t])（節的時段內）、flIs(id[, t])（節的那幾天，入夜的算那一夜）、FLX（五個節的設定）。 */

Object.assign(O, { FL_STALL: 1220, FL_FIRE: 1221, FL_COAL: 1222, FL_FLAG: 1223, FL_SCALE: 1224, FL_GAME: 1225, FL_SMOKE: 1226, FL_GUCAO: 1227, FL_GUBUSH: 1228, FL_RAIL: 1229 });
(function () {
  const d = (id, n, t, l) => { ODEF[id] = { n, b: true, s: false, l: l || 0, t: t || '' }; };
  d(O.FL_STALL, '節攤'); d(O.FL_FIRE, '開窯的火', '窯口披著紅布，底下一盆旺火：今年的第一把火。', 0); d(O.FL_COAL, '煤筐');
  d(O.FL_FLAG, '旗', '竹竿上一面旗。'); d(O.FL_SCALE, '秤架', '三根木頭搭的架子，吊著一桿大秤。'); d(O.FL_GAME, '獵物架', '木架上吊著獵戶們交來的獵物，一塊塊貼著名字。');
  d(O.FL_SMOKE, '藥堆', '村口一堆燒著的蠱草與艾，冒著綠煙。'); d(O.FL_GUCAO, '門口的蠱草', '門框邊掛著一把曬乾的蠱草。'); d(O.FL_GUBUSH, '蠱草叢'); d(O.FL_RAIL, '觀禮的木欄', '校場邊臨時搭的木欄，圍觀的人擠在欄外。');
})();

/* ---------- 五個節 ---------- */
// map 場子在哪張圖；hours 節的時段（人來、攤子開）；crowd [x, y, 半徑, 從, 到] 鎮民聚過去；shut 早收或休市的店；deco [x, y, 物件, 樣子]
const FLX = {
  kaiyao: { n: '開窯日', where: '灰窯鎮窯場', map: 'wild', at: [0, 8], days: 1, hours: [360, 1200], crowd: [80, 6, 3, 480, 1080], who: (d) => inTown(d.pos[0], d.pos[1]),
    shut: { ids: ['hy_market', 'hy_leather'], from: 900 },
    deco: [[79, 4, O.FL_FIRE], [77, 4, O.FL_FLAG, 1], [82, 4, O.FL_FLAG, 1], [85, 5, O.FL_COAL], [71, 5, O.FL_STALL, 0]] },
  weilie: { n: '圍獵', where: '野徑岔口', map: 'wild', at: [2, 20], days: 3, hours: [360, 1080],
    deco: [[86, 58, O.FL_SCALE], [89, 57, O.FL_GAME], [89, 60, O.FL_GAME], [85, 57, O.FL_FLAG, 0], [92, 57, O.FL_FLAG, 0], [85, 61, O.FL_FLAG, 0], [88, 62, O.FL_STALL, 2]] },
  guishi: { n: '鬼市大開', where: '渡陰關後巷', map: 'guandao', at: [1, 10], days: 3, night: 1, hours: [1200, 300],
    shut: { ids: ['dy_market', 'dy_smith', 'dy_apoth'], from: 1080 },
    deco: [[28, 58, O.GMAT], [32, 58, O.GMAT], [14, 58, O.GMAT], [20, 57, O.GLANT], [34, 59, O.GLANT], [28, 57, O.GLANT]] },
  baihu: { n: '白虎校閱', where: '鎮西城白虎營校場', map: 'zhenxi', at: [0, 20], days: 1, hours: [480, 720], crowd: [30, 27, 3, 480, 720], who: (d) => strH(d.id) % 2 === 0,   // 半城的人圍在校場東邊（以前聚在木欄與營房之間那條巷子，排成一長列）
    shut: { ids: ['zx_market', 'zx_apoth', 'zx_granary', 'zx_forge'], from: 480, to: 720 },
    deco: [[32, 23, O.FL_RAIL], [32, 28, O.FL_RAIL], [33, 30, O.FL_STALL, 3], [48, 38, O.BHFLAG], [52, 38, O.BHFLAG], [48, 42, O.BHFLAG], [52, 42, O.BHFLAG], [31, 38, O.BHFLAG]] },
  quzhang: { n: '驅瘴', where: '瘴澤・瘴口村', map: 'zhangze', at: [1, 5], days: 1, hours: [360, 1140], crowd: [57, 16, 3, 420, 1080],
    shut: { ids: ['zz16_0'], from: 720 },
    deco: [[58, 17, O.FL_SMOKE], [51, 6, O.FL_GUCAO], [61, 6, O.FL_GUCAO], [51, 15, O.FL_GUCAO], [61, 15, O.FL_GUCAO], [52, 12, O.FL_STALL, 1],
      [40, 9, O.FL_GUBUSH], [40, 13, O.FL_GUBUSH], [71, 10, O.FL_GUBUSH], [72, 13, O.FL_GUBUSH]] }
};
const FL_IDS = Object.keys(FLX);
// at 用讀的：祈雨、祭旗的日子會跟著年份變（fest_local2.js）
const flExtra = (id) => { const F = FLX[id]; if (typeof FEST_EXTRA !== 'undefined') FEST_EXTRA.push({ id, local: 1, n: F.n, where: F.where, map: F.map, get at() { return FLX[id].at; }, days: F.days, night: !!F.night }); };
FL_IDS.forEach(flExtra);

/* ---------- 日期 ---------- */
const flDoy = (t) => (SHL_TIME.dayOf(t) - 1) % SHL_DATA.TIME.YEAR_DAYS;
const flYear = (t) => Math.floor((SHL_TIME.dayOf(t) - 1) / SHL_DATA.TIME.YEAR_DAYS);
const flStart = (F) => F.at[0] * SHL_DATA.TIME.SEASON_DAYS + F.at[1] - 1;
// 節期的第幾天（不在節期回 −1）；入夜才開的，凌晨算前一夜
function flDayOf(F, t) { if (F.night && SHL_TIME.minOfDay(t) < F.hours[1]) t -= 1440; const d = flDoy(t) - flStart(F); return d >= 0 && d < F.days ? d : -1; }
const flIs = (id, t) => flDayOf(FLX[id], t === undefined ? S.t : t) >= 0 && (!FLX[id].night || flOn(id, t));
function flOn(id, t) {
  t = t === undefined ? S.t : t; const F = FLX[id]; if (flDayOf(F, t) < 0) return false;
  const m = SHL_TIME.minOfDay(t), [a, b] = F.hours; return a < b ? m >= a && m < b : m >= a || m < b;
}
const flHere = () => FL_IDS.find(id => FLX[id].map === mapId() && flIs(id)) || null;

/* ---------- 存檔 ---------- */
function flS() { const s = S.fl || (S.fl = {}); for (const [k, v] of [['did', {}], ['pk', {}]]) if (!s[k]) s[k] = v; return s; }
const flDid = (k) => flS().did[k] === day();
const flMark = (k) => { flS().did[k] = day(); };

/* ---------- 擺設：寫回地圖（地圖每次載入都重生）；野草、灌木、曬艾架讓位，節過了還原 ---------- */
const FL_OVER = new Set([0, O.BUSH, O.FLOWER, O.ROCK, O.ZZ_AIRACK].filter(o => o !== undefined));
let FL_KS = [], FL_KEY = '';
const FL_LIT = new Map([[O.FL_FIRE, 3.2], [O.GLANT, 2.4], [O.FL_SMOKE, 2.4]]);   // 會發光的擺設與光的半徑
function flDeco() {
  const id = flHere(), key = id ? mapId() + id : '';
  if (key === FL_KEY && FL_KS.every(([k, o]) => OB[k] === o)) return;
  for (const [k, o, p, pv] of FL_KS) if (OB[k] === o) { OB[k] = p; if (pv === undefined) delete OVAR[k]; else OVAR[k] = pv; }
  for (let i = LIGHTS.length - 1; i >= 0; i--) if (LIGHTS[i].fl) LIGHTS.splice(i, 1);
  FL_KS = []; FL_KEY = key; if (!id) return;
  const free = (x, y, i) => { const k = K(x, y); return FL_OVER.has(OB[k]) && !NODE_AT[k] && !entAt(x, y) && !(P.x === x && P.y === y) && (!i || (passable(x, y) && !ROAD[k])); };
  for (const [x0, y0, o, v] of FLX[id].deco) {
    // 原位有人站著或長了採集點，就擺到旁邊一格（V2-UD：以前直接不擺）
    const at = [[x0, y0], [x0, y0 + 1], [x0 - 1, y0], [x0 + 1, y0], [x0, y0 - 1]].find(([x, y], i) => free(x, y, i)); if (!at) continue;
    const [x, y] = at, k = K(x, y);
    FL_KS.push([k, o, OB[k], OVAR[k]]); OB[k] = o; OVAR[k] = v !== undefined ? v : (x + y) % 3;
    if (FL_LIT.has(o)) LIGHTS.push({ x, y, r: FL_LIT.get(o), o, fl: 1 });
  }
  if (FL_KS.length < FLX[id].deco.length) FL_KEY = null;   // 還有沒擺上的（剛換圖時站著的人還是上一張圖的），下一格再試。用 null 不用 ''：'' 跟「沒有節」同一個鍵，節過了會以為已經收好、整組留在圖上
}

/* ---------- 人：節裡才來的（收注的把頭、燒窯的、秤手與獵戶、蒙面商人、點卯的校尉與列陣的兵、燒藥的老巫） ---------- */
const flL = (o) => Object.assign({ hair: '#2a2622', skin: 2, body: 'tunic', pants: '#2a2622' }, o);
const FL_NPC = {
  fl_kbet: ['kaiyao', '窯幫的把頭', '收注的', 'miner', 'stingy', [76, 6], flL({ head: 'bald', hair: '#555', skin: 3, cloth: '#7a2a22' }), ['「頭一窯成不成？押了就別反悔。」', '「十兩一注，成了一兩四，不成翻三倍。」']],
  fl_kfire: ['kaiyao', '燒窯的窯工', '看火的', 'miner', 'quiet', [80, 5], flL({ head: 'short', skin: 3, cloth: '#4a4440' }), ['「火候我心裡有數。」', '「這把火一點，一整年不能斷。」']],
  fl_hj: ['weilie', '合獸門的秤手', '圍獵・秤手', 'hunter', 'frank', [87, 59], flL({ head: 'hat', hat: '#6a5a38', cloth: '#5a4a2a' }), ['「獵物拿來，上秤。」', '「第三天傍晚唱名，前三名有賞。」', '「別打架上的主意，看著呢。」']],
  fl_h1: ['weilie', '老獵戶', '來圍獵的', 'hunter', 'quiet', [85, 59], flL({ head: 'beard', hair: '#8a847a', cloth: '#5a5a3a' }), ['「今年獸多，就是腿慢了。」']],
  fl_h2: ['weilie', '合獸門的獵手', '來圍獵的', 'hunter', 'hot', [91, 59], flL({ head: 'hood', cloth: '#3a4a3a' }), ['「頭名是我們合獸門的。」']],
  fl_h3: ['weilie', '山獵盟的獵手', '來圍獵的', 'hunter', 'mild', [88, 56], flL({ head: 'short', skin: 1, cloth: '#6a4a2a' }), ['「秤準不準，你自己看。」']],
  fl_gm1: ['guishi', '蒙面商人', '外地來的', 'trader', 'quiet', [30, 58], flL({ head: 'hood', hair: '#1a1a1a', skin: 1, cloth: '#2a2a30', pants: '#1a1a1e', mask: 1 }), ['「貨是好貨，來路別問。」', '「一年就這三夜。」']],
  fl_gm2: ['guishi', '蒙面商人', '外地來的', 'trader', 'stingy', [33, 57], flL({ head: 'hood', hair: '#222', skin: 3, cloth: '#3a2a2a', pants: '#1a1a1e', mask: 1 }), ['「看貨不還價。」', '「黑水的兄弟，算你便宜。」']],
  fl_bhoff: ['baihu', '白虎營校尉', '點卯的', 'soldier', 'alert', [24, 22], flL({ head: 'helmet', hair: '#333', skin: 0, body: 'armor', cloth: '#dfe6ee' }), ['「在冊的，過來點卯！」', '「列陣——！」']]
};
for (let i = 0; i < 8; i++) FL_NPC['fl_bs' + i] = ['baihu', '白虎兵', '列陣的', 'soldier', 'alert', [20 + (i % 4) * 2, 24 + (i >> 2)], flL({ head: 'helmet', hair: '#333', skin: i % 4, body: 'armor', cloth: '#9aa2ae' }), ['「（目不斜視）」']];
FL_NPC.fl_zwu = ['quzhang', '燒藥的老巫', '驅瘴', 'herb', 'mild', [59, 16], flL({ head: 'bun', hair: '#c8c2b8', skin: 1, body: 'robe', cloth: '#4a5a3a', trim: '#7a8a4a' }), ['「蠱草採來給我，丟進藥堆裡。」', '「今天的瘴氣最淡，要往深處走就趁今天。」', '「香囊一年只縫這一天。」']];
function flDefNpc(id) {
  const [f, n, role, job, temper, pos, look, lines, o] = FL_NPC[id];
  DEF[id] = Object.assign({ id, n, role, job, temper, lvl: job === 'soldier' ? 8 : 3, per: 4, look, pos, sched: [[0, pos[0], pos[1], /^fl_h\d/.test(id) ? 1 : 0]], lines, flF: f, brave: job === 'soldier' ? 1 : 0 }, o);
  AFF_GIFT[id] = GIFT_JOB[job] || GIFT_JOB.drifter;
}
Object.keys(FL_NPC).forEach(flDefNpc);
// 這一刻該不該在：節的時段內、在那張圖；鬼市被突查那一夜商人散了
function flWant(id) {
  const f = DEF[id].flF; if (FLX[f].map !== mapId() || !flOn(f)) return false;
  return !(f === 'guishi' && typeof dyS === 'function' && dyS().rn === nightOf(S.t));
}
// 每一拍都要問：先把人照代號排好一次，不要每個代號從頭找一遍
const ydByDef = () => { const m = new Map(); for (const e of S.ents) if (!m.has(e.def)) m.set(e.def, e); return m; };
function flEnts() {
  const at = ydByDef();
  for (const id in FL_NPC) {
    const e = at.get(id), want = flWant(id);
    if (want && !e) { const m = mkNpc(DEF[id]); placeNear(m, DEF[id].pos[0], DEF[id].pos[1]); S.ents.push(m); }
    else if (e && !want && !(PANEL && PANEL.e === e) && !(HEAD && HEAD.e === e) && (!e._gone || S.t >= e._gone)) S.ents.splice(S.ents.indexOf(e), 1);
  }
}
// 鎮民聚到場子上（店照開的店主守店；差役、黑攤、客棧照舊）
{ const A0 = anchorOf; anchorOf = function (d, h) {
  if (S && P && !d.flF && !d.guard && !d.fence && !d.inn && !d.tower && !d.coach && !(d.shop && isOpen(d.shop))) {
    const id = flHere(), F = id && FLX[id], c = F && F.crowd, m = SHL_TIME.minOfDay(S.t);
    const w = !c || m < c[3] || m >= c[4] ? false : F.who ? F.who(d) : true;   // who：誰去（true）、去哪（[0, x, y, 半徑]）
    if (w) return w === true ? [0, c[0], c[1], c[2]] : w;
  }
  if (S && d.flF === undefined && /^zx_sol[12]$/.test(d.id) && flOn('baihu') && mapId() === 'zhenxi') return [0, 28, d.id === 'zx_sol1' ? 24 : 25, 0];   // 校場的兵歸隊
  return A0(d, h);
}; }

/* ---------- 每格畫面：擺設、人、結算（festSync 後面） ---------- */
{ const fs0 = festSync; festSync = function () { fs0(); if (!S || !P) return; flDeco(); flEnts(); flSettle(); }; }

/* ---------- 店早收或休市（festShut 回節名＝當作打烊，對話那一句照 fest.js 的 STR.shut） ---------- */
function flShut(sh, t) {
  for (const id of FL_IDS) {
    const F = FLX[id], s = F.shut; if (!s || !s.ids.includes(sh)) continue;
    const d = flDoy(t) - flStart(F), m = SHL_TIME.minOfDay(t);
    if (d >= 0 && d < F.days && m >= s.from && m < (s.to || 1440)) return F.n;
  }
  return '';
}
{ const F0 = festShut; festShut = function (sh, t) { return F0(sh, t) || flShut(sh, t); }; }

/* ---------- 日期卡、換日的日誌、閒話 ---------- */
// 日期卡上的節名與節前提示在 fest3.js（同一片地區都看得到）
const FL_STR = {
  today: { kaiyao: '今天是開窯日。窯場點今年的第一把火，窯口披了紅布；窯幫的人全到了。天星分號、皮匠鋪午後早收。',
    weilie: '圍獵開始了：野徑岔口插了合獸門的旗，秤手在秤架邊收獵物，連比三天，第三天傍晚唱名。',
    guishi: '今明後三夜鬼市大開：後巷的攤子多了一倍，還有外地來的蒙面商人。守關兵這幾夜查得緊。關市傍晚早收。',
    baihu: '今天白虎校閱：白虎營校場列陣，城裡掛了旗。辰時到午時城裡的店休市，人都看校閱去了。',
    quzhang: '今天驅瘴：瘴口村家家門口掛蠱草，村口燒藥堆。今天瘴澤的瘴氣最淡。' },
  eve: { kaiyao: '明天開窯日，窯幫的人在窯場搬煤。', weilie: '明天起野徑岔口圍獵三天，獵戶都在磨刀。', guishi: '明晚起鬼市大開三夜。', baihu: '明天白虎校閱，城裡在掛旗。', quzhang: '明天驅瘴，村裡的人在曬蠱草。' },
  talk: { kaiyao: ['頭一窯成不成，就看今天這把火。', '窯幫今天全員到，連老把頭都來了。'], weilie: ['圍獵三天，獵物拿去岔口上秤。', '頭名有一張好弓。'],
    guishi: ['這三夜後巷熱鬧，外地的蒙面人帶了好貨。', '官兵這幾夜盯得緊，小心點。'], baihu: ['校閱看過沒？白虎營列陣，威風得很。', '門口的兵都看校閱去了。'],
    quzhang: ['今天瘴氣淡，要進澤就趁今天。', '香囊一年只賣這一天。'] }
};
{ const D0 = festDawn; festDawn = function () {
  D0(); if (P._away) return;
  for (const id of FL_IDS) { const F = FLX[id]; if (F.map !== mapId()) continue;
    const d0 = flDoy(S.t) - flStart(F); if (d0 === 0) log(FL_STR.today[id], 'good'); else if (d0 === -1) log(FL_STR.eve[id], 'sys'); }
}; }
{ const T0 = festTalk; festTalk = function () { const id = flHere(); if (id && rnd() < .4) return pick(FL_STR.talk[id]); return T0(); }; }

/* ---------- 東西 ---------- */
Object.assign(ITEMS, {
  fl_kcake: { n: '開窯餅', t: 'food', v: 3, w: 0, ic: 'fl_kcake', sat: 25, desc: '開窯日窯場邊賣的芝麻餅，壓著一個「窯」字。一年只這一天有。' },
  fl_jerky: { n: '獵人炙肉', t: 'food', v: 4, w: 1, ic: 'fl_jerky', sat: 35, desc: '圍獵時獵戶在岔口架火炙的肉條，鹹，耐放。' },
  fl_bhflag: { n: '白虎小旗', t: 'goods', v: 3, w: 0, ic: 'fl_bhflag', desc: '白虎校閱那天城裡小販賣的紙紮小旗，黑底白虎。' },
  fl_sachet: { n: '避瘴香囊', t: 'tool', v: 25, w: 0, ic: 'fl_sachet', desc: '瘴口村驅瘴那天才縫的香囊，裡頭是蠱草與艾。帶在身上，瘴氣累積少兩成半。' },
  fl_gucao: { n: '蠱草', t: 'material', v: 3, w: 0, ic: 'fl_gucao', desc: '瘴口村一帶長的細葉草，燒起來冒綠煙，瘴裡的蟲子聞了就躲。' },
  fl_trapmap: { n: '陷阱圖', t: 'tool', v: 20, w: 0, ic: 'fl_trapmap', desc: '合獸門畫的圖：哪條獸徑、哪個彎、夾子怎麼下。讀過熟練「追蹤」+15。' }
});
SHL_DATA.ITEM_CLASS.fl_gucao = 'herb';
const FL_GOODS = { 0: [['fl_kcake', 6, 3]], 1: [['fl_sachet', 2, 25]], 2: [['fl_jerky', 5, 4]], 3: [['fl_bhflag', 6, 3]] };
const FL_STALL_FOR = ['kaiyao', 'quzhang', 'weilie', 'baihu'];
const FL_STALL_N = ['開窯餅攤', '香囊攤', '炙肉攤', '小旗攤'];
const FL_STALL_T = ['窯場邊賣開窯餅，一年就這一天。', '老巫的孫女在縫香囊，一針一針塞蠱草。', '獵戶們架火炙肉，賣給來看圍獵的人。', '賣紙紮小旗的小販，旗上一隻白虎。'];
// 節攤：每樣一天有限
function flStallBuy(v) {
  const s = flS(), st = s.stall && s.stall.d === day() && s.stall.v === v ? s.stall : (s.stall = { d: day(), v, n: {} });
  UI.choice(FL_STALL_N[v], FL_STALL_T[v],
    FL_GOODS[v].map(([id, n0, pr]) => { const left = st.n[id] === undefined ? n0 : st.n[id];
      return [`${ITEMS[id].n}（${pr} 兩・剩 ${left}）`, () => {
        if (left <= 0) return log('這一樣今天賣完了。');
        if (P.gold < pr) return log('銀兩不夠。', 'bad');
        P.gold -= pr; st.n[id] = left - 1; addItem(id, 1); log(`你買了一份${ITEMS[id].n}。`, 'good'); UI.refresh();
      }]; }).concat([['離開']]));
}
// 陷阱圖：讀一次；避瘴香囊：帶在身上（miasmaTick 那裡算）
{ const U0 = useItem; useItem = function (idx) {
  const it = P.inv[idx];
  if (it && it.id === 'fl_trapmap') { removeItem(idx, 1); gainProf('zong', 15); log('你照著陷阱圖把獸徑的彎、夾子的下法都記熟了。', 'good'); UI.refresh(); return; }
  if (it && it.id === 'fl_sachet') return log('香囊帶在身上就有用：瘴氣累積少兩成半。');
  return U0(idx);
}; }

/* ---------- 開窯日 ---------- */
const FLK = { bet: 10, win: [1.4, 3], ok: 0.7, last: 900, open: 1020, peek: 10, coal: 120 };
const flKilnOk = (y) => wr('fl:kiln', y, 0) < (window.FL_KILN !== undefined ? (window.FL_KILN ? 2 : -1) : FLK.ok);   // 測試鉤 FL_KILN：true 必成、false 必不成
const flBet = () => { const b = flS().bet; return b && b.y === flYear(S.t) ? b : null; };
// 打造：這天在灰窯打的，最低那一級的機率挪一成二到上一級
{ const CO0 = craftOdds; craftOdds = function (c, st, res, R, out) {
  const o = CO0(c, st, res, R, out);
  if (c.sk !== 'duan' || !flIs('kaiyao') || mapId() !== 'wild') return o;
  const g = GRADE_ORDER.find(x => o[x]), i = GRADE_ORDER.indexOf(g), up = GRADE_ORDER[i + 1];
  if (!up || up === 'legend' || !out) return o;
  const m = Math.min(0.12, o[g]); o[g] -= m; o[up] = (o[up] || 0) + m; if (o[g] <= 1e-9) delete o[g]; return o;
}; }
Object.assign(ODEF[O.FL_COAL], {
  use() {
    if (!flOn('kaiyao')) return UI.info('煤筐', '幾隻空了的煤筐。');
    if (flDid('fl_coal')) return log('煤你今天已經幫著搬過了。');
    actRing(FLK.coal, '搬煤添柴', () => { passTime(FLK.coal, { safe: 1, fat: 5 }); if (S.over) return; flMark('fl_coal'); log('你跟著窯工一筐一筐把煤挑到窯口，又劈了一捆柴添進去。窯火越燒越旺。', 'good'); festRep('yaobang', 2); UI.refresh(); });
  },
  hint() { const on = flOn('kaiyao'), did = on && flDid('fl_coal'); return { how: '撞上去', act: '搬煤添柴', t: '2 小時', st: did ? '今天搬過了' : on ? '窯幫聲望 +2' : '', off: !on || did }; }
});
Object.assign(ODEF[O.FL_FIRE], {
  use() { const b = flBet(); UI.info('開窯的火', `窯口披著紅布，底下一盆旺火，窯工輪流添柴。${SHL_TIME.minOfDay(S.t) >= FLK.open ? `\n頭一窯已經開了：${flKilnOk(flYear(S.t)) ? '成了，一窯青灰的好磚。' : '裂了大半，窯頭臉色鐵青。'}` : '\n頭一窯要到 17:00 才開。'}${b ? `\n（你押了${b.side ? '成' : '不成'}，${b.amt} 兩。）` : ''}`); },
  hint() { return { how: '撞上去', act: '看火', t: '', st: '17:00 開頭一窯', off: false }; }
});
// 把頭收注：10 兩，押成或不成，15:00 以後不收；17:00 開窯結算（人在哪都算）
function flBetWhy() { return flBet() ? '已經押了' : SHL_TIME.minOfDay(S.t) >= FLK.last ? '15:00 以後不收注' : P.gold < FLK.bet ? '銀兩不夠' : ''; }
function flBetPlace(side) {
  const w = flBetWhy(); if (w) { this.line = `「${w}。」`; return; }
  P.gold -= FLK.bet; flS().bet = { y: flYear(S.t), side, amt: FLK.bet };
  this.line = `「押${side ? '成' : '不成'}，十兩，記下了。17 點開窯見分曉。」`; log(`你押了頭一窯${side ? '成' : '不成'}，${FLK.bet} 兩。`, 'good'); UI.refresh();
}
function flPeek() {
  const s = flS(); if (s.peek === flYear(S.t)) { this.line = '「該說的都說了。」'; return; }
  if (P.gold < FLK.peek) { this.line = '「……（看都不看你）」'; return; }
  P.gold -= FLK.peek; s.peek = flYear(S.t); lawDeed('hs_bribe', false);
  this.line = flKilnOk(flYear(S.t)) ? '（壓低聲音）「火色正，煙青。這窯錯不了。」' : '（壓低聲音）「北邊那口窯的窯壁有道縫，昨夜就聽見響了。押不成。」';
  log(`你塞了 ${FLK.peek} 兩給燒窯的，打聽到了火候。`, 'crime'); UI.refresh();
}
function flKilnSettle() {
  const b = flBet(); if (!b || b.done) return;
  const F = FLX.kaiyao, d = flDoy(S.t) - flStart(F); if (d === 0 && SHL_TIME.minOfDay(S.t) < FLK.open) return;
  b.done = 1; const ok = flKilnOk(b.y), win = !!b.side === ok;
  if (win) { const n = Math.round(b.amt * FLK.win[ok ? 0 : 1]); P.gold += n; log(`窯場開了頭一窯：${ok ? '成了' : '裂了'}！你押中了，把頭賠你 ${n} 兩。`, 'good'); }
  else log(`窯場開了頭一窯：${ok ? '成了' : '裂了'}。你押${b.side ? '成' : '不成'}，十兩輸掉了。`, 'bad');
}

/* ---------- 圍獵 ---------- */
const FLH_W = { meat: 8, beast_meat: 15, hide: 3, hide_fine: 4, beast_hide: 6 };   // 每份幾斤
const FLH = { n: ['老獵戶', '合獸門的獵手', '山獵盟的獵手'], base: [40, 65, 95], steal: 10, close: 1080, rep: [3, 2, 1] };
const flHunt = () => { const h = flS().hunt; return h && h.y === flYear(S.t) ? h : null; };
// 三個獵戶的斤數：年底定好總數，照圍獵過了幾成的時辰慢慢秤上去；被偷的扣掉
function flHuntNpc(i) {
  const F = FLX.weilie, y = flYear(S.t), d = flDoy(S.t) - flStart(F), m = SHL_TIME.minOfDay(S.t), h = flHunt();
  const total = Math.round(FLH.base[i] * (0.8 + 0.4 * wr('fl:hunt', y, i)));
  const fr = d < 0 ? 0 : d >= F.days ? 1 : Math.min(1, (d * 720 + clamp(m - 360, 0, 720)) / 2160);
  return Math.max(0, Math.round(total * fr) - ((h && h.lost && h.lost[i]) || 0));
}
const flHuntOver = () => { const d = flDoy(S.t) - flStart(FLX.weilie); return d > 2 || (d === 2 && SHL_TIME.minOfDay(S.t) >= FLH.close); };
function flHuntRank() {
  const h = flHunt(), L = FLH.n.map((n, i) => ({ n, w: flHuntNpc(i) }));
  if (h && !h.out) L.push({ n: '你', w: h.me, me: 1 });
  return L.sort((a, b) => b.w - a.w || (a.me ? 1 : b.me ? -1 : 0));
}
function flHuntBoard() { return flHuntRank().map((r, i) => `${i + 1}. ${r.n}　${r.w} 斤`).join('\n'); }
function flHuntGive() {
  if (!flOn('weilie')) { this.line = '「今天收秤了，明天請早。」'; return; }
  let w = 0; const got = [];
  for (const id in FLH_W) { const n = countItem(id); if (n) { takeItems(id, n); w += n * FLH_W[id]; got.push(`${ITEMS[id].n} ×${n}`); } }
  if (!w) { this.line = '「空著手上秤？生肉、獸皮、異獸肉都算斤兩。」'; return; }
  const s = flS(), h = flHunt() || (s.hunt = { y: flYear(S.t), me: 0, lost: [0, 0, 0] });
  if (h.out) { this.line = '「你已經除名了。東西拿回去。」'; return; }
  h.me += w; this.line = `「${w} 斤，記上了。你現在 ${h.me} 斤。」`; log(`你把${got.join('、')}交上秤，記了 ${w} 斤（共 ${h.me} 斤）。`, 'good'); passTime(10, { safe: 1 }); UI.refresh();
}
function flHuntSettle() {
  const h = flHunt(); if (!h || h.done || !flHuntOver()) return;
  h.done = 1; if (h.out || !h.me) return;
  const L = flHuntRank(), i = L.findIndex(r => r.me);
  log(`圍獵唱名了：${L.map((r, j) => `${j + 1}. ${r.n} ${r.w} 斤`).join('、')}。`, 'sys');
  if (i > 2) return log('你沒進前三名。', 'bad');
  if (i === 0) addItem('bow', 1); else if (i === 1) addItem('fl_trapmap', 1); else addItem('trap', 2);
  log(`你是第 ${i + 1} 名！合獸門的秤手把${['一張獵弓', '一卷陷阱圖', '兩副捕獸夾'][i]}送到你手上。`, 'good'); festRep('shanlie', FLH.rep[i]);
}
Object.assign(ODEF[O.FL_SCALE], {
  use() { UI.info('秤架', `${ODEF[O.FL_SCALE].t}\n交獵物找旁邊的秤手。\n\n${flHuntBoard()}`); },
  hint() { return { how: '撞上去', act: '看名次', t: '', st: '交獵物找秤手', off: false }; }
});
// 偷架上的獵物充數：一天一次；被看見就除名（再記一筆偷竊）
Object.assign(ODEF[O.FL_GAME], {
  use(x, y, k) {
    const h = flHunt(), why = !flOn('weilie') ? '收秤了，架子有人守著' : !h ? '你還沒交過獵物，偷了也記不到你名下' : h.out ? '你已經除名了' : flDid('fl_steal') ? '今天已經下過手了' : '';
    UI.choice('獵物架', '架上吊著別人交來的獵物，一塊塊貼著名字。', [[`偷一塊記到自己名下（+${FLH.steal} 斤）${why ? '・' + why : ''}`, () => {
      if (why) return log(why + '。', 'bad');
      flMark('fl_steal'); const ws = spotted();
      if (ws.length) { h.out = 1; crime('steal', { seenBy: ws, value: 6 }); log('「抓到了！偷架上的獵物！」秤手當場把你的名字劃掉：除名。', 'bad'); return UI.refresh(); }
      const i = [0, 1, 2].reduce((a, b) => (flHuntNpc(b) > flHuntNpc(a) ? b : a), 0); h.lost[i] += FLH.steal; h.me += FLH.steal;
      log(`你趁沒人注意，把${FLH.n[i]}的一塊獵物換了名牌（+${FLH.steal} 斤）。`, 'crime'); gainProf('tou', 1); UI.refresh();
    }], ['離開']]);
  },
  hint() { const h = flHunt(); return { how: '撞上去', act: '偷獵物充數', t: '', st: !flOn('weilie') ? '收秤了' : !h ? '要先交過獵物' : h.out ? '已經除名' : '被看見就除名', off: !flOn('weilie') || !h || !!h.out }; }
});

/* ---------- 鬼市大開 ---------- */
// [物品, 一夜幾份, 價錢, 來路不明（帶贓物記號）]
const FL_GM = [['rx_r_zhang', 1, 30], ['rx_r_wen', 1, 30], ['meteor', 1, 80], ['silver_sand', 2, 28], ['r_mh', 2, 24], ['saber', 1, 18, 1], ['spear', 1, 16, 1]].filter(g => ITEMS[g[0]]);
const FL_GM_OFF = 0.8, FL_RAID = 0.35;
const flGmPrice = (p) => Math.round(p * (typeof hsIn === 'function' && hsIn() ? FL_GM_OFF : 1));
function flGmBuy() {
  const s = flS(), n = nightOf(S.t), g = s.gm && s.gm.n === n ? s.gm : (s.gm = { n, left: {} });
  headClose();
  UI.choice('蒙面商人的貨', `平常買不到的東西，一年只這三夜。${typeof hsIn === 'function' && hsIn() ? '（黑水的兄弟八折）' : ''}`, FL_GM.map(([id, n0, pr, mk], i) => {
    const left = g.left[i] === undefined ? n0 : g.left[i], p = flGmPrice(pr);
    return [`${ITEMS[id].n}${mk ? '（來路不明）' : ''}・${p} 兩・剩 ${left}`, () => {
      if (left <= 0) return log('這一樣今晚賣完了。');
      if (P.gold < p) return log('銀兩不夠。', 'bad');
      P.gold -= p; g.left[i] = left - 1; addItem(id, 1);
      if (mk) { const it = P.inv.slice().reverse().find(x => x.id === id && !x.st); if (it) { it.st = 1; it.sd = day(); } }
      log(`你從蒙面商人手裡買了${ITEMS[id].n}${mk ? '：刀柄上的記號磨掉了一半，城門查到算贓物' : ''}。`, mk ? 'crime' : 'good'); UI.refresh();
    }];
  }).concat([['離開']]));
}
// 守關兵這三夜多查：每夜再擲三成五（照 duyin.js raidAt 的做法，世界種子擲）
const flRaidAt = (n) => (wr('fl:raid', n, 0) < FL_RAID ? n * 1440 + 1260 + Math.floor(wr('fl:raid', n, 1) * 6) * 60 : null);
{ const t0 = MAPS.guandao.tick; MAPS.guandao.tick = function (o) {
  t0(o); if (!S || mapId() !== 'guandao' || !flOn('guishi')) return;
  const n = nightOf(S.t), ra = flRaidAt(n);
  if (ra !== null && dyS().rn !== n && S.t >= ra) raidStart(n, S.t - ra < 30);
}; }
{ const RS0 = raidStart; raidStart = function (n, live) {
  RS0(n, live);
  for (const e of S.ents) if (/^fl_gm/.test(e.def) && !e.dead) { e.st = 'f'; e._gone = S.t + 16; UI.emote(e, '……'); }
}; }

/* ---------- 白虎校閱 ---------- */
if (!SHL_LORE.CODEX.c_bh_review) SHL_LORE.CODEX.c_bh_review = { cat: '勢力', title: '白虎校閱', text: '每年春天第二十日，白虎營在鎮西城校場列陣。校尉在點將台上唱名，兵卒一排排舉刀，喊聲震得城牆上的土往下掉。老人說當年西征出發前也是這樣列的陣，那一年點過名的人，回來的不到一半。' };
Object.assign(ODEF[O.FL_RAIL], {
  use() {
    if (!flOn('baihu')) return UI.info('觀禮的木欄', ODEF[O.FL_RAIL].t);
    if (flDid('fl_watch')) return log('校閱你今天已經看過了。');
    actRing(60, '圍觀校閱', () => { passTime(60, { safe: 1 }); if (S.over) return; flMark('fl_watch'); log('校尉在台上唱名，白虎兵一排排舉刀齊喊。你看完了一整套陣。', 'good'); loreAdd('c_bh_review', '白虎校閱'); UI.refresh(); });
  },
  hint() { const on = flOn('baihu'), did = on && flDid('fl_watch'); return { how: '撞上去', act: '圍觀校閱', t: '1 小時', st: did ? '今天看過了' : on ? '見聞' : '08:00–12:00', off: !on || did }; }
});
const flRollWhy = () => (typeof milS !== 'function' || milS().wr < 0 ? '沒在白虎軍的名冊上' : flDid('fl_roll') ? '今天點過卯了' : '');
function flRoll() {
  const w = flRollWhy(); if (w) { this.line = `「${w}，站到欄外去。」`; return; }
  const e = HEAD && HEAD.e;
  actRing(120, '操演', () => {
    passTime(120, { safe: 1, fat: 6 }); if (S.over) return; flMark('fl_roll');
    const sk = Math.max(profLv('dao'), profLv('qiang'), profLv('gong'), profLv('dun')), good = rnd() < 0.35 + Math.min(0.45, sk / 60);
    const pay = good ? 20 : 8; P.gold += pay; facRep('warlord', good ? 2 : 1, '白虎校閱點卯');
    log(good ? `點卯操演，你在陣裡進退得法，校尉當眾點了你的名：賞 ${pay} 兩。` : `點卯操演，你跟著陣走完一套，領了 ${pay} 兩。`, 'good');
    if (e) say(e, good ? '「好！這個記上。」' : '「下一個！」'); UI.refresh();
  });
}
// 東口關：這天門卒都看校閱去了，沒有重犯的不盤查（暗路的口子）
{ const G0 = zxLawGate; zxLawGate = function () {
  if (flIs('baihu') && (P.wanted || 0) < 3) { const s = flS(); if (s.gate !== day()) { s.gate = day(); log('東口關的守卒伸長脖子往城裡看校閱，擔子看都沒看就揮手放行。', 'crime'); } return false; }
  return G0();
}; }

/* ---------- 驅瘴 ---------- */
{ const YAO = SHL_CRAFT_DATA.SKILLS && SHL_CRAFT_DATA.SKILLS.yao; if (YAO && YAO.mats.zhang_ai) YAO.mats.fl_gucao = [['huadu', 2], ['liang', 1]]; }
if (typeof ZZ_LOCAL_SHOPS !== 'undefined') ZZ_LOCAL.push('fl_gucao');   // 蠱草跟瘴艾一樣只有鎮西一帶收
const FLZ = { thin: 0.5, sachet: 0.75, give: 3, pick: 2 };
// 瘴氣累積：驅瘴那天減半、帶避瘴香囊少兩成半（包在 miasmaTick 外面：多累積的那一段照比例縮）
{ const M0 = miasmaTick; miasmaTick = function (o) {
  const z = P && S && !S.over ? mzSt() : null, p0 = z ? z.p : 0; M0(o);
  if (!z || z.p <= p0) return;
  const m = (flIs('quzhang') && mapId() === 'zhangze' ? FLZ.thin : 1) * (countItem('fl_sachet') ? FLZ.sachet : 1);
  if (m < 1) z.p = p0 + (z.p - p0) * m;
}; }
{ const T0 = TIPS.miasma; TIPS.miasma = function () {
  const r = T0(), add = [flIs('quzhang') && mapId() === 'zhangze' ? '今天驅瘴，瘴氣累積減半' : '', countItem('fl_sachet') ? '帶著避瘴香囊少兩成半' : ''].filter(Boolean);
  if (add.length) r.now += `（${add.join('、')}，上面的速度沒算進去）`; return r;
}; }
Object.assign(ODEF[O.FL_GUBUSH], {
  use(x, y, k) {
    if (!flOn('quzhang')) return UI.info('蠱草叢', '一叢細葉草。');
    if (flS().pk[k] === day()) return log('這一叢今天採過了。');
    actRing(30, '採蠱草', () => { passTime(30, { safe: 1, fat: 1 }); if (S.over) return; flS().pk[k] = day(); addItem('fl_gucao', FLZ.pick); UI.float(x, y, `蠱草 +${FLZ.pick}`, '#9aa852'); log(`你採了 ${FLZ.pick} 把蠱草。`, 'good'); UI.refresh(); });
  },
  hint(k) { const on = flOn('quzhang'), did = on && flS().pk[k] === day(); return { how: '撞上去', act: '採蠱草', t: '半小時', st: did ? '今天採過了' : '交給燒藥的老巫', off: !on || did }; }
});
Object.assign(ODEF[O.FL_SMOKE], {
  use() { UI.info('藥堆', '蠱草與艾堆成一座小山，點著了冒出綠煙，順著風往柵外飄。村裡的人輪流往裡添草。\n採來的蠱草交給旁邊燒藥的老巫。'); },
  hint() { return { how: '撞上去', act: '看藥堆', t: '', st: '蠱草交給燒藥的老巫', off: false }; }
});
// 門口的蠱草：摘人家的（暗路：村裡的人都在村口，屋前沒人）
Object.assign(ODEF[O.FL_GUCAO], {
  use(x, y, k) {
    UI.choice('門口的蠱草', '門框邊掛著一把曬乾的蠱草，驅瘴那天每家都掛。屋裡的人都到村口燒藥去了。', [[`摘走這把蠱草${flDid('gc' + k) ? '（已經摘過了）' : ''}`, () => {
      if (flDid('gc' + k)) return log('這一把已經被你摘了。');
      flMark('gc' + k); addItem('fl_gucao', 1); log('你把人家門口的蠱草摘了下來，塞進背包。', 'crime'); crime('steal', { seenBy: spotted(), value: 2 }); UI.refresh();
    }], ['離開']]);
  },
  hint(k) { return { how: '撞上去', act: '摘蠱草', t: '', st: '人家的東西，摘了算偷', off: false }; }
});
function flZGive() {
  const n = Math.min(6, countItem('fl_gucao'));
  if (!flOn('quzhang')) { this.line = '「藥堆燒完了，明年再來。」'; return; }
  if (!n) { this.line = '「村外東西兩邊有蠱草叢，採來給我。」'; return; }
  takeItems('fl_gucao', n); P.gold += n * FLZ.give; if (!flDid('fl_zgive')) { flMark('fl_zgive'); lawDeed('alms', true); }
  this.line = `「好，好。」老巫把蠱草丟進藥堆，綠煙一下子竄高了。`; log(`你把 ${n} 把蠱草交給燒藥的老巫，她塞給你 ${n * FLZ.give} 兩。`, 'good'); UI.refresh();
}

/* ---------- 節攤、物件說明 ---------- */
Object.assign(ODEF[O.FL_STALL], {
  use(x, y, k) { const v = OVAR[k] | 0; if (!flIs(FL_STALL_FOR[v])) return UI.info('節攤', '攤子收了。'); flStallBuy(v); },
  hint(k) { const v = OVAR[k] | 0; return { how: '撞上去', act: '買' + ITEMS[FL_GOODS[v][0][0]].n, t: '', st: '只有節裡買得到', off: false }; }
});
Object.assign(ODEF[O.FL_FLAG], {
  use(x, y, k) { UI.info('旗', OVAR[k] ? '竹竿上一面紅幡，寫著「窯火長明」。' : '合獸門的旗：灰底上一隻縫過的獸頭。插在哪，哪裡就是今天的獵場。'); },
  hint() { return { how: '撞上去', act: '看旗', t: '', st: '', off: false }; }
});

/* ---------- 跟人：輪盤上的動作 ---------- */
Object.assign(HB, { fl_bety: ['ui_coin', '押成'], fl_betn: ['dregs', '押不成'], fl_peek: ['ui_rumor', '打聽火候'], fl_hgive: ['meat', '交獵物'], fl_hboard: ['scroll', '看名次'],
  fl_gmbuy: ['ui_coin', '看貨'], fl_roll: ['dogtag', '點卯'], fl_zgive: ['herb_zx', '交蠱草'] });
WK_TALK.push((e) => {
  const d = e.def, w = flBetWhy();
  if (d === 'fl_kbet') return [{ act: 'fl_bety', label: '押頭一窯成', extra: w || `${FLK.bet} 兩・中了拿 ${Math.round(FLK.bet * FLK.win[0])}`, dis: !!w },
    { act: 'fl_betn', label: '押頭一窯不成', extra: w || `${FLK.bet} 兩・中了拿 ${FLK.bet * FLK.win[1]}`, dis: !!w }];
  if (d === 'fl_kfire') return [{ act: 'fl_peek', label: '塞錢打聽火候', extra: flS().peek === flYear(S.t) ? '打聽過了' : `${FLK.peek} 兩・知道頭一窯成不成`, cls: 'crime', dis: flS().peek === flYear(S.t) || P.gold < FLK.peek }];
  if (d === 'fl_hj') { const h = flHunt(); return [{ act: 'fl_hgive', label: '交獵物上秤', extra: h && h.out ? '已經除名' : `生肉、獸皮、異獸肉都算・你 ${h ? h.me : 0} 斤`, dis: !!(h && h.out) }, { act: 'fl_hboard', label: '看名次', extra: '第三天 18:00 唱名' }]; }
  if (/^fl_gm/.test(d)) return [{ act: 'fl_gmbuy', label: '看貨', extra: typeof hsIn === 'function' && hsIn() ? '黑水的人八折' : '稀有圖譜、暗方材料、來路不明的兵器' }];
  if (d === 'fl_bhoff') { const r = flRollWhy(); return [{ act: 'fl_roll', label: '點卯操演', extra: r || '2 小時・表現好有賞', dis: !!r }]; }
  if (d === 'fl_zwu') return [{ act: 'fl_zgive', label: '交蠱草', extra: `身上 ${countItem('fl_gucao')} 把・一把 ${FLZ.give} 兩`, dis: !countItem('fl_gucao') }];
  return [];
});
Object.assign(WK_ON, {
  fl_bety() { flBetPlace.call(this, 1); }, fl_betn() { flBetPlace.call(this, 0); }, fl_peek() { flPeek.call(this); },
  fl_hgive() { flHuntGive.call(this); }, fl_hboard() { this.line = '「名次：\n' + flHuntBoard() + '」'; },
  fl_gmbuy() { flGmBuy(); }, fl_roll() { flRoll.call(this); }, fl_zgive() { flZGive.call(this); }
});
// 結算（每格畫面叫）：頭一窯、圍獵唱名
function flSettle() { if (S.over) return; flKilnSettle(); flHuntSettle(); }

/* ---------- 說明頁「各地的節」 ---------- */
HELP_CAT['各地的節'] = 4;
HELP_GROUP[6].push('各地的節'); HELP_LEAD['各地的節'] = '各地自己過的節：日子到了去那個地方，場子上有只有那天能做的事、只有那天買得到的東西。不去也不會怎樣，只是錯過。';
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0();
  p.push(['各地的節', kv([
    ['開窯日', '灰窯鎮窯場，春第 8 日。撞煤筐搬煤添柴（2 小時，窯幫聲望 +2）；找收注的把頭押頭一窯成（10 兩，中了 14）或不成（中了 30），15:00 前收注、17:00 開窯結算；這天在灰窯打造，品級機率略高；窯場邊的攤子賣開窯餅。天星分號、皮匠鋪 15:00 早收。暗路：塞 10 兩給燒窯的窯工，打聽頭一窯成不成'],
    ['圍獵', '野徑岔口，秋第 20–22 日，06:00–18:00。把生肉、獸皮、異獸肉交給合獸門的秤手上秤（生肉 8 斤、異獸肉 15 斤、獸皮 3–6 斤），第三天 18:00 唱名：第一名獵弓、第二名陷阱圖、第三名兩副捕獸夾，都加山獵盟聲望。炙肉攤賣獵人炙肉。暗路：交過獵物的人可以撞獵物架，把別人的一塊換成自己的名牌（+10 斤，一天一次），被看見當場除名'],
    ['鬼市大開', '渡陰關後巷，夏第 10–12 日 20:00–05:00。席子與燈多一倍，兩個蒙面商人賣平常買不到的貨（抄本、隕鐵、銀砂、蒙汗藥、來路不明的刀槍——刀槍帶贓物記號），每夜每樣有限，黑水盟的人八折。守關兵這三夜每夜多三成五的機會來突查。關市的店 18:00 早收'],
    ['白虎校閱', '鎮西城白虎營校場，春第 20 日 08:00–12:00。白虎兵列陣、城裡掛旗，城裡的店這段時間休市。撞校場東邊的木欄圍觀（1 小時，見聞）；在白虎軍名冊上的人找點將台上的校尉點卯操演（2 小時，有賞錢與白虎軍聲望，表現好多給）；木欄南邊的攤子賣白虎小旗。暗路：這一整天東口關不盤查（重犯除外）'],
    ['驅瘴', '瘴口村，夏第 5 日。村外東西兩邊的蠱草叢採蠱草（半小時兩把），交給村口燒藥的老巫（一把 3 兩）；井邊的攤子賣避瘴香囊（25 兩，帶在身上瘴氣累積少兩成半）。這天瘴澤的瘴氣累積減半。村口雜貨 12:00 早收。暗路：家家門口掛的蠱草，摘了算偷'],
    ...(typeof FL_HELP2 !== 'undefined' ? FL_HELP2 : []),
    ['怎麼知道', '人在那一帶（那張圖或相鄰的圖）時，節前三天起日期旁寫「再 N 天是某節・某地」、當天寫節名，滑鼠移上去看時辰與能做的事。節前一天、當天換日時有一句；鎮民閒話也會提']])]);
  return p;
}; }
