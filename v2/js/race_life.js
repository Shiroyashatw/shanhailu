'use strict';
/* V2-R1 各族的日常與特色活動（docs/specs/batch51/b51_R1.md、num_R1.md）。登記在 folk_act.js：npcActAdd(25, wkrTurn)，動物 npcActAdd(25, wkrAni, 1)。
 * 一、習慣（WKR_H）：每個外族大人照代號抽兩樣，每樣一天一次；時段照代號固定、每天差十分鐘。晚睡晚起、淋雨先躲、睡樹下寫在 wkrTurn。
 * 二、活動（WKR_A）：一族一樣，在自己的地方才有；到場的人一天排一次（wkrCast）。玩家跟到場的人說話就能參加，一天一次，好處在 WKR_G。
 * 接人的方式只有「帶他走到一格、記下姿勢 e._wkp」；姿勢過兩拍沒續就不算（被別的反應打斷就自己收掉）。
 * 狀態全放底線開頭的欄位（不存檔）；存檔只有 S.wkr = { d 哪天參加過, k 哪一族, u 好處到幾時, tame 下次馴服多一次, sn 看過哪幾族的 }，用到才建。
 * 一天從 03:00 算，分鐘數 180–1619（過了半夜接著加）。字首 wkr：WK_ 是 guild_work.js 的。開關 window.WK_OFF（或 WN_OFF）。 */
const WKR = { WALK: 34, FAR: 60, N: 12000, STUCK: 25, LATE: 110, LAMP: 60, SEE: 9, KID: 5, FOE: 9 };
const wkrOff = () => !!(window.WK_OFF || window.WN_OFF);
const wkrD = (t) => Math.floor((t - 180) / 1440), wkrM = (t) => t - wkrD(t) * 1440;

/* ---------- 一、習慣：[代號, 地點, 時段, 分鐘, 姿勢, 什麼天才做] ---------- */
const WKR_H = {
  fox: [['nap', 'sun', [[600, 900]], 50, { sit: 1, em: 'Z' }, 'clear'], ['comb', 'water', [[1020, 1150]], 40, { sit: 1, it: 'comb' }, 'dry'], ['moon', 'open', [[1260, 1420]], 50, { sit: 1, em: '♪' }, 'moon']],
  kuafu: [['east', 'open', [[320, 400]], 30, { fx: 1 }, 'dry'], ['west', 'open', [[1060, 1150]], 30, { fx: -1 }, 'dry'], ['haul', 'goods', [[480, 690], [840, 1000]], 50, { it: 'sack' }, 'dry'], ['meal', 'food', [[790, 860]], 50, { sit: 1, em: '♨' }, ''], ['shade', 'shade', [[690, 800]], 60, { sit: 1 }, 'hot']],
  baimin: [['groom', 'stock', [[330, 480]], 40, { a: 'pick' }, 'dry'], ['gate', 'edge', [[1020, 1120]], 40, {}, 'dry'], ['graze', 'open', [[560, 690]], 30, { sit: 1 }, 'clear']],
  yanhuo: [['fire', 'fire', [[390, 560]], 40, { sit: 1, it: 'wood' }, ''], ['fire2', 'fire', [[1020, 1170]], 50, { sit: 1, it: 'wood' }, ''], ['bask', 'sun', [[660, 800]], 40, { sit: 1 }, 'warm']],
  yumin: [['look', 'high', [[480, 700], [900, 1080]], 30, {}, 'dry'], ['wing', 'open', [[345, 520]], 40, { wing: 1 }, 'clear']],
  qigong: [['fix', 'gear', [[500, 700], [840, 1000]], 50, { sit: 1, a: 'forge' }, 'dry'], ['toy', 'open', [[1020, 1140]], 40, { it: 'bird' }, 'dry']],
  maomin: [['gather', 'shade', [[260, 400]], 60, { a: 'pick', it: 'basket' }, 'dry'], ['dry', 'door', [[790, 960]], 40, { a: 'pick', it: 'tray' }, 'clear'], ['rest', 'shade', [[1030, 1130]], 30, { sit: 1, it: 'comb' }, 'dry']]
};
// 地點：認物件的名字；屋裡的只有火與飯桌
const WKR_P = { water: /^(水井|古井|井)$/, goods: /貨堆|柴堆|木箱|糧袋|粗鹽堆|木桶|貨箱/, shade: /樹$|松$|雲杉|柳|竹叢|海棕|棪木/, stock: /馬廄|水槽|草垛|馬棚|牲口|拴馬/, high: /拴船樁|欄|樁|石階|燈柱|路燈|油燈/,
  gear: /機關|車$|磨|轆轤|井$|風車|齒輪|木人/, fire: /火塘|祝火|火盆|灶|爐|窯口|鍋$/, food: /桌|茶棚|粥/ };

/* ---------- 二、活動。c 場子中間；win 時段；dry 哪種天才有；st 每人的位子 [dx, dy]（前面的給當地那一族）；n 當地那一族最多幾個、g 旁邊看的幾個 ---------- */
const WKR_A = {
  qingqiu: { r: 'fox', n: '月下會', c: [60, 57], win: [1320, 1430], wx: 'moon', ring: [[-3, 0], [0, -3], [3, 0], [-2, -2], [2, -2], [-4, 1], [4, 1]], no: /^qq2_(winer|jader)$/,
    see: '英水邊的空地上，狐民圍成半圈，中間有人在說故事。', act: ['坐下聽一段', 'sit'], say: ['從前有隻狐狸……', '月亮出來，尾巴都亮了。', '再唱一段，別急著走。'] },
  hanyuan: { r: 'kuafu', n: '迎日與角力', c: [60, 50], win: [360, 480], wx: 'snowok', ring: [[-1, 0], [1, 0], [0, -2], [-3, -1], [3, -1], [-3, 1], [3, 1]],
    see: '天剛亮，夸父的後人站成一排，朝東邊的日頭看。', act: ['下場推一回', 'drill'], say: ['推！腰沉下去！', '出圈了！換人！', '日頭出來了，手腳熱了沒？'] },
  danhu: { r: 'kuafu', n: '迎日', c: [95, 70], win: [360, 440], wx: 'snowok', ring: [[-1, 0], [1, 0], [0, -2], [-3, -1], [3, -1]], small: 1,
    see: '邊春村的人朝東站著迎日頭，站完就在雪地裡互推。', act: ['下場推一回', 'drill'], say: ['推！腰沉下去！', '出圈了！換人！'] },
  xibei: { r: 'baimin', n: '放牧與歸欄', c: [52, 62], to: [36, 60], win: [400, 560], win2: [1040, 1150], wx: 'dry', ring: [[-2, 0], [2, 0], [0, 2], [-2, 2]],
    see: '白民吹了一聲哨，牛羊自己排成一串跟著走。', act: ['幫忙趕一段', ''], say: ['走了，認路的帶頭。', '草到了，低頭吃。', '回欄了，一隻不少。'] },
  yanzhou: { r: 'yanhuo', n: '添火與吐火戲', c: [67, 36], sp: [67, 40], win: [1080, 1200], wx: 'dry', ring: [[-3, 1], [3, 1], [-3, 3], [3, 3], [-4, 2], [4, 2]], x: /^yzu_taihuo$/,
    see: '祝火台邊圍了一圈人，輪著往火裡添柴。', act: ['圍火坐一會兒', 'sit'], say: ['火吃飽了，人才暖。', '看好了，朝天的！', '坐近點，灰不咬人。'] },
  heishui: { r: 'yumin', n: '晾翅與晨唱', c: [62, 44], win: [340, 430], wx: 'clear', ring: [[0, -2], [0, 0], [0, 2], [3, -1], [3, 1]], x: /^(hs2_thug|yug_chao)$/, all: 1,
    see: '碼頭邊一排羽民張開翅膀朝著水，有人輕輕唱了幾聲。', act: ['在旁邊聽', 'sit'], say: ['風，乾的。', '翅膀開，別急。', '這首，家裡的。'] },
  qigong: { r: 'qigong', n: '試車', c: [59, 57], win: [840, 940], wx: 'dry', ring: [[-4, 0], [4, 0], [-2, 3], [2, 3], [-1, -3], [2, -3], [0, 3]],
    see: '試機場上一輛巴掌大的車自己繞著圈跑，奇肱人蹲在旁邊數。', act: ['幫忙扶一把', 'forge'], say: ['第十三圈，還沒散！', '左輪慢了半齒。', '冒煙了！哈，再來！'] },
  miaoqun: { r: 'maomin', n: '曬山貨', c: [42, 37], win: [840, 940], wx: 'dry', ring: [[-2, 0], [2, 0], [-1, 1], [1, 1], [0, -2], [3, 1], [-3, 1]],
    see: '毛民把早上採的藥草和菌子攤在席子上，一邊翻一邊互相梳毛。', act: ['幫忙翻曬', 'pick'], say: ['這面乾了，翻。', '別動，你背上有草籽。', '菌子要曬到會響。'] },
  fusang: { r: 'maomin', n: '曬繭', c: [84, 68], win: [840, 920], wx: 'dry', ring: [[-2, 0], [2, 0], [-1, 1], [1, 1], [0, -2]], small: 1,
    see: '盧其村的毛民把繭攤在席子上翻曬。', act: ['幫忙翻曬', 'pick'], say: ['繭要翻勻，別壓。', '別動，你背上有草籽。'] }
};
// 參加的好處：t 效果一句；kin 自己人、out 客人聽到的話
const WKR_G = {
  fox: { m: 20, t: '口才 +1', kin: ['自己人，坐裡面，下一段你來。', '尾巴收好，坐過來。'], out: ['坐，外地人也聽得懂。', '客人坐前面，看得清楚。'] },
  kuafu: { m: 16, t: '負重 +5%', kin: ['自家人不讓你，來！', '你也站東邊來，一起迎。'], out: ['小個子，敢不敢？', '站穩，推的是腰。'] },
  baimin: { m: 0, t: '', kin: ['你走後頭，牠們認得你。', '自己人，哨子給你吹。'], out: ['跟著走就好，別喊。', '走慢點，牠們才不散。'] },
  yanhuo: { m: 20, t: '抗寒 10%', kin: ['火苗髮，坐裡圈！', '這根柴給你添。'], out: ['坐這兒，這邊不燙。', '客人先暖，暖了再說。'] },
  yumin: { m: 20, t: '腳程 +3%', kin: ['羽。站這裡。', '翅膀，一起開。'], out: ['坐。輕一點。', '聽就好。'] },
  qigong: { m: 20, t: '打造高一級的機會 +5%', kin: ['三隻眼幫我看左輪！', '自己人，扳手接著。'], out: ['兩隻手正好，扶著這頭。', '別壓那根桿，扶這裡。'] },
  maomin: { m: 20, t: '採集多一份的機會 +8%', kin: ['自己人，這張席子歸你。', '坐下，順便幫你梳。'], out: ['來，手輕點，翻這面。', '拿一把回去，別客氣。'] }
};

/* ---------- 每拍一次的事：哪一天、天氣、活動開了沒、場子邊有沒有怪 ---------- */
const WKR_T = { t: -1, m: '', s: null, D: 0, M: 0, wx: '', go: -1, plan: -1, act: null, on: 0, was: '' };
function wkrTick() {
  const W = WKR_T; if (W.t === S.t && W.m === CUR_MAP && W.s === S && W.f === window.WX_FORCE) return W;
  const fresh = W.m !== CUR_MAP || W.s !== S || Math.abs(S.t - W.t) > 30; Object.assign(W, { t: S.t, m: CUR_MAP, s: S, f: window.WX_FORCE, D: wkrD(S.t), M: wkrM(S.t) });
  if (fresh || W.wt !== (S.t / 10 | 0) || !W.act || W.act.m !== W.m) { W.wt = S.t / 10 | 0; W.fl = flHere(); W.wx = outdoors() ? wxNow() : 'clear'; W.wet = /^(rain|downpour|snow|blizzard)$/.test(W.wx) || !!(outdoors() && wxIs('typhoon', 'strike')); }
  if (!W.act || W.act.D !== W.D || W.act.m !== W.m || W.act.s !== S) W.act = wkrCast(W);
  const A = W.act.A; W.on = 0;
  if (A && W.act.L.length && !W.fl) {
    const w = wkrWin(A, W.M); W.w = w;
    if (w && wkrWx(A.wx, W.wx)) W.on = S.ents.some(e => e.k === 'mon' && !e.dead && isHostile(e) && Math.abs(e.x - A.c[0]) + Math.abs(e.y - A.c[1]) <= WKR.FOE) ? 0 : 1;
    if (fresh && (W.on || !w && wkrWx(A.wx, W.wx))) wkrSeat(W);
    if (W.on && !P._away) wkrSeen(A);
  }
  return W;
}
const wkrWin = (A, m) => (m >= A.win[0] && m < A.win[1] ? A.win : A.win2 && m >= A.win2[0] && m < A.win2[1] ? A.win2 : null);
// 月亮好：每三十天裡中間那九夜，而且沒有雲
const wkrMoon = () => { const n = SHL_DATA.TIME.SEASON_DAYS, d = wkrD(S.t) % n; return d >= n / 2 - 5 && d < n / 2 + 4; };
function wkrWx(k, wx) {
  const se = SHL_TIME.seasonOf(S.t);
  if (!k) return true; const rain = wx === 'rain' || wx === 'downpour', snow = wx === 'snow' || wx === 'blizzard';
  if (k === 'snowok') return !rain && wx !== 'blizzard'; if (rain || snow) return false; if (k === 'dry') return true;
  if (k === 'hot') return se === 1 && wx === 'clear'; if (wx !== 'clear' && !(CUR_MAP === 'yanzhou' && k === 'warm')) return false;
  return k === 'moon' ? wkrMoon() : k === 'warm' ? se !== 3 : true;
}

/* ---------- 地點：每張圖掃一次 ---------- */
let WKR_MAP = null;
function wkrMap() {
  if (WKR_MAP && WKR_MAP.m === CUR_MAP && WKR_MAP.s === S) return WKR_MAP;
  const Q = WKR_MAP = { m: CUR_MAP, s: S, pass: new Uint8Array(MW * MH), F: new Map(), used: {}, L: { sun: [], open: [], water: [], edge: [], door: [] } }, L = Q.L, q = { k: 'npc' }, near = new Uint8Array(MW * MH), R = {};
  for (const k in WKR_P) if (!L[k]) L[k] = [];
  for (let k = 0; k < MW * MH; k++) {
    Q.pass[k] = passable(k % MW, (k / MW) | 0, q) ? 1 : 0;
    if (OB[k] === O.DOOR) for (const [dx, dy] of DIRS) near[k + dx + dy * MW] = 1;
  }
  const kinds = (o) => { let r = R[o]; if (!r) { const n = (ODEF[o] || {}).n || ''; R[o] = r = Object.keys(WKR_P).filter(k => WKR_P[k].test(n) && !/枯井|鹽井|蓋著/.test(n)); } return r; };
  const T = MAPS[CUR_MAP].town, X = T ? T.rect : null;
  for (let y = 2; y < MH - 2; y++) for (let x = 2; x < MW - 2; x++) {
    const k = y * MW + x; if (!Q.pass[k] || OB[k] || near[k] || GR[k] === G.FIELD || GR[k] === G.BRIDGE || GR[k] === G.SHALLOW) continue;
    const out = BIN[k] < 0, c = [x, y]; let n = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) n += Q.pass[k + i + j * MW];
    if (out && n < 6 || n < 3) continue;   // 窄巷、過道不停
    let has = null, wet = 0; for (const [dx, dy] of DIRS) {
      const j = k + dx + dy * MW, o = OB[j]; if (GR[j] === G.WATER) wet = 1; if (!o) continue;
      for (const t of kinds(o)) if ((out || t === 'fire' || t === 'food') && !(has && has.includes(t))) { L[t].push([x, y, dx, dy]); (has || (has = [])).push(t); }
    }
    if (!out) continue;
    if (wet && !(has && has.includes('water'))) L.water.push(c);
    if (BIN[K(x, y - 1)] >= 0 || isWallObj(OB[K(x, y - 1)])) L.sun.push(c);
    if (n === 9) { L.open.push(c); if (X && inTown(x, y) && (x - X[0] < 4 || X[2] - x < 4 || y - X[1] < 4 || X[3] - y < 4)) L.edge.push(c); }
  }
  return Q;
}
function wkrFlood(x, y) {
  const Q = wkrMap(), k0 = K(x, y); let r = Q.F.get(k0); if (r) return r; r = new Uint16Array(MW * MH); const q = new Int32Array(MW * MH); let n = 1; q[0] = k0; r[k0] = 1;
  for (let i = 0; i < n; i++) { const c = q[i], v = r[c] + 1; for (const [dx, dy] of DIRS) { const nx = c % MW + dx, k = c + dx + dy * MW; if (nx >= 0 && nx < MW && k >= 0 && k < MW * MH && Q.pass[k] && !r[k]) { r[k] = v; q[n++] = k; } } }
  if (Q.F.size > 40) Q.F.clear(); Q.F.set(k0, r); return r;
}
// 挑一格：走得到、近的八格裡照雜湊；今天別人挑走的不要；屋裡的只去自己家與客棧
function wkrSpot(d, kind, a, u) {
  const Q = wkrMap(), F = wkrFlood(a[0], a[1]), hb = BIN[K(...(d.bed || d.pos))];
  if (kind === 'door') {
    if (!(hb >= 0)) return null; const D = []; for (let k = 0; k < MW * MH; k++) if (OB[k] === O.DOOR && DIRS.some(([dx, dy]) => BIN[k + dx + dy * MW] === hb && OB[k + dx + dy * MW] !== O.DOOR)) D.push([k % MW, (k / MW) | 0]);
    const N = D.length ? Q.L.open.filter(c => D.some(p => Math.abs(c[0] - p[0]) + Math.abs(c[1] - p[1]) <= 5) && F[K(c[0], c[1])]) : []; return wkrPick(Q, N, F, u, 6);
  }
  if (kind === 'edge' && !Q.L.edge.length) return wkrPick(Q, Q.L.open.filter(c => { const n = F[K(c[0], c[1])]; return n > 16 && n < 30; }), F, u, 40);
  return wkrPick(Q, Q.L[kind].filter(c => { const z = BIN[K(c[0], c[1])]; return z < 0 || z === hb || (BLD[z] && /客棧|客店|inn/.test(BLD[z].id + BLD[z].n)); }), F, u, kind === 'open' ? 24 : 8);
}
function wkrPick(Q, L, F, u, n) {
  const D = WKR_T.D, U = Q.used.D === D ? Q.used : (Q.used = { D }), f = (c) => F[K(c[0], c[1])], N = L.filter(c => f(c) > 1 && f(c) <= WKR.WALK && !U[K(c[0], c[1])]).sort((p, q) => f(p) - f(q)).slice(0, n), c = N[Math.floor(u * N.length)];
  if (c) U[K(c[0], c[1])] = 1; return c ? { c, n: f(c) } : null;
}

/* ---------- 誰照這一套：外族的大人、有床有睡覺時間的；差役、臨時人、攤上整天守著的不算 ---------- */
const WKR_WHO = new WeakMap();
function wkrWho(e, d) { let v = WKR_WHO.get(d); if (v === undefined) WKR_WHO.set(d, v = raceOf(e) !== 'human' && wkrFree(e, d) ? raceOf(e) : ''); return v; }
const wkrFree = (e, d) => !!(d.sched && d.pos && d.bed && d.sleep) && !d.guard && !d.stir && !d.road && !d.scw && !d.xam && !d.xamw && !e.s3Tag && !childIs(e);
// 店開著的時候不離店；沒寫時段的當 08–20；客棧整天
function wkrShut(d, m) {
  if (!d.shop) return true; if (d.inn || /inn|lodge/.test(d.shop)) return !!d.sleep && inHours(((m / 60) | 0) % 24, d.sleep);
  const h = SHL_DATA.BUILDINGS[d.shop] && SHL_TIME.hoursOf(SHL_DATA.BUILDINGS[d.shop]) || [480, 1200]; return !SHL_TIME.inHours(h, m % 1440);
}
// 睡覺時段換成分鐘：[上床, 起床]（起床那一天的）
const wkrBed = (d) => { const a = d.sleep[0] * 60, b = d.sleep[1] * 60; return [a < 180 ? a + 1440 : a, b]; };
const wkrLate = (r, d) => (WKR_A.qingqiu.no.test(d.id) ? 0 : r === 'fox' ? WKR.LATE : r === 'qigong' ? WKR.LAMP : 0);
const wkrAt = (d, m) => { let a = d.sched[d.sched.length - 1]; const h = ((m / 60) | 0) % 24; for (const s of d.sched) if (s[0] <= h) a = s; else break; return [a[1], a[2]]; };

/* ---------- 一個人的一天 ---------- */
// L：[{ k, s 幾分開始, e 幾分結束, n 走過去要幾步, x, y, p 姿勢, wx }]，照時間排
function wkrPlan(e, d, race, W) {
  const r = { D: W.D, m: W.m, seed: S.seed, race, L: [], i: 0, stay: wkrLate(race, d) }, key = 'wkr:' + d.id, H = WKR_H[race].slice(), bed = wkrBed(d);
  r.bed = bed; r.rise = race === 'fox' && r.stay ? (d.shop && !d.inn && !/inn/.test(d.shop) ? Math.max(0, Math.min(WKR.LATE, 480 - bed[1])) : Math.min(WKR.LATE, d.shop ? 90 : WKR.LATE)) : 0;
  const up = (m) => m >= bed[1] + r.rise && m < (bed[0] < bed[1] ? bed[0] + 1440 : bed[0]) + r.stay - 10, act = W.act.at.get(d.id);
  if (act) for (const w of [W.act.A.win, W.act.A.win2]) if (w) r.L.push({ k: 'act', s: w[0], e: w[1], n: act.n, i: act.i, wx: W.act.A.wx });
  const clash = (s, t) => r.L.some(q => s < q.e + (q.k === 'act' ? 70 : 10) && t > q.s - q.n * 2 - 10);
  for (let n = 0, g = 0; n < 2 && H.length && g < 9; g++) {
    const j = Math.floor(wr(key, 0, g) * H.length), [k, kind, wins, dur, p, wx] = H.splice(j, 1)[0], C = [];
    const len = dur + (race === 'yanhuo' && kind === 'fire' && SHL_TIME.seasonOf(S.t) === 3 ? 30 : 0);
    for (const [a, b] of wins) for (let m = a; m + 20 <= b; m += 10) if (up(m) && up(m + len) && wkrShut(d, m) && wkrShut(d, m + len) && !clash(m - 30, m + len)) C.push(m);
    if (!C.length) continue;
    const ci = clamp(Math.floor(wr(key, 0, 20 + g) * C.length) + Math.floor(wr(key, W.D, 40 + g) * 3) - 1, 0, C.length - 1), s = C[ci], at = wkrAt(d, s), q = wkrSpot(d, kind, at, wr(key, W.D, 60 + g));
    if (!q) continue;
    r.L.push({ k, s, e: s + len, n: q.n, x: q.c[0], y: q.c[1], dx: q.c[2], dy: q.c[3], p, wx, at }); n++;
  }
  // 毛民：三個裡有一個，天好的夜裡睡在樹下
  if (race === 'maomin' && strH('tree:' + d.id) % 3 === 0 && SHL_TIME.seasonOf(S.t) !== 3) { const q = wkrSpot(d, 'shade', d.bed, wr(key, 0, 9)); if (q && q.n <= 20) r.tree = q.c; }
  r.L.sort((a, b) => a.s - b.s); return r;
}
// 走一步；要重新找路的每拍全圖一個。回 true＝到了（位子上有人就站在旁邊）
function wkrGo(e, x, y, mate) {
  if (e.x === x && e.y === y) return true; const o = Math.abs(e.x - x) + Math.abs(e.y - y) === 1 && (entAt(x, y) || (P.x === x && P.y === y));
  if (o && mate && o.def && mate.has(o.def) && (e._wks || 0) < 6) { e._wks = (e._wks || 0) + 1; return false; }   // 位子上是一起來的人：他正要走，等一下
  if (o) return true;
  if (!e._path || !e._path.length || e._pt !== K(x, y)) { if (WKR_T.go === S.t) return false; WKR_T.go = S.t; e._path = null; }
  const k = K(e.x, e.y); stepTo(e, x, y, WKR.N); e._wks = K(e.x, e.y) === k ? (e._wks || 0) + 1 : 0; return false;
}
function wkrPose(e, p, fx, fy) {
  if (fx) e.fx = fx > 0 ? 1 : -1; e.up = !fx && fy < 0 ? 1 : 0; CA_LAST.set(e, !!fx);
  const q = e._wkp && e._wkp.p === p ? e._wkp : (e._wkp = { p, a: S.t }); q.t = S.t; q.x = e.x; q.y = e.y; q.D = WKR_T.D; return q;
}
function wkrEm(e, t, mins) { if (P._away || !t || e._wke > S.t || mdist(e, P) > 14) return; e._wke = S.t + mins; UI.emote(e, t); }
// 別的安排（過節、鎮上的動靜、比武、換班）優先：現在的定點不是作息表裡的那幾列。一天的插曲（folk_day.js）不算，暫時關掉問
function wkrBusy(e, d) {
  if (e._wkb && e._wkb[0] > S.t) return e._wkb[1]; const o = window.WF_OFF; window.WF_OFF = 1; let a; try { a = anchorOf(d, hour()); } finally { window.WF_OFF = o; }
  const b = !d.sched.includes(a); e._wkb = [S.t + 10, b]; return b;
}
function wkrTurn(e, d) {
  if (wkrOff() || P._away) return false;
  if (e._wko === 0) return false;
  if (e._wko === undefined) { if (e.pw || e.yf || !(e._wko = wkrWho(e, d) || wkrGuest(e, d) || (childIs(e) ? 'kid' : 0))) return false; }
  const W = wkrTick(); if (W.fl) return false;   // 當地有節：常態活動與習慣都讓開，人交給節去聚
  if (e._wko === 'kid') return W.act.A ? wkrKid(e, W) : false;
  // 不放 S 本身：人身上掛著 S 會繞成一圈，JSON.stringify(S) 就丟錯
  let r = e._wkr;
  // 睡在樹下的睡到醒再排新的一天：03:00 換日時一拍只排一個人，沒輪到的會半夜爬起來走回床、或換一棵樹
  if (r && r.tree && r.D !== W.D && r.m === W.m && r.seed === S.seed && e.st === 's' && e.x === r.tree[0] && e.y === r.tree[1] && inHours(folkHour(d), d.sleep) && wkrWx('clear', W.wx)) return true;
  if (!r || r.D !== W.D || r.m !== W.m || r.seed !== S.seed) {
    if (e._wko === 1) { const a = W.act.at.get(d.id); r = e._wkr = { D: W.D, m: W.m, seed: S.seed, L: a ? [{ k: 'act', s: W.act.A.win[0], e: W.act.A.win[1], n: a.n, i: a.i, wx: W.act.A.wx }] : [], stay: 0 }; }
    else { if (W.plan === S.t) return false; W.plan = S.t; r = e._wkr = wkrPlan(e, d, e._wko, W); }
  }
  const m = W.M; if (m < r.nx) return false;   // 還沒到下一件事
  if (e._wko !== 1) {
    if ((r.race === 'yanhuo' || r.race === 'yumin') && W.wet && e.st !== 's' && wkrDry(e, d, r)) return true;
    if (r.race === 'baimin' && wkrPet(e, W)) return true;
    if (r.race === 'qigong' && wkrPeek(e, d, r)) return true;
  }
  for (const q of r.L) {
    if (m < q.s - q.n * 2 || m >= q.e || q.off) continue;
    if (!wkrWx(q.wx, W.wx) || e.hurt >= day() || wkrBusy(e, d)) break;
    if (q.k === 'act') { if (!W.on && m >= q.s) break; if (e.st === 's') e.st = 'n'; return wkrAct(e, W, q); }
    if (e.st === 's') e.st = 'n';
    if (e._wks > WKR.STUCK) { e._wks = 0; q.off = 1; break; }
    return wkrDo(e, q, m);
  }
  if (!r.bed) { r.nx = wkrNext(r, m, 9999); return false; }
  // 晚睡：該上床了還在外頭坐坐（同鎮的人已經睡了）；晚起：醒了也不起來
  if (r.stay && !(e.hurt >= day())) {
    const a = r.bed[0] < 180 ? r.bed[0] + 1440 : r.bed[0];
    if (m >= a - 80 && m < a + r.stay && e.st !== 's' && inHours(folkHour(d), d.sleep)) { const t = wkrAt(d, a - 10); if (Math.abs(e.x - t[0]) + Math.abs(e.y - t[1]) > 2) wkrGo(e, t[0], t[1]); else if (r.race === 'qigong') wkrPose(e, WKR_LAMP, e.fx, 0); else if (rnd() < .15) wander(e, t[0], t[1], 2); return true; }
    if (r.rise && e.st === 's' && m >= r.bed[1] - 80 && m < r.bed[1] + r.rise) return true;
  }
  if (r.tree && inHours(folkHour(d), d.sleep) && wkrWx('clear', W.wx) && !(e.hurt >= day())) {
    if (e.st === 's' && (e.x !== r.tree[0] || e.y !== r.tree[1])) return false;
    if (e._wks > WKR.STUCK) { e._wks = 0; r.tree = null; return false; }
    if (wkrGo(e, r.tree[0], r.tree[1])) e.st = 's'; return true;
  }
  if (/fox|kuafu|maomin/.test(r.race) && !r.tree) r.nx = wkrNext(r, m, r.stay ? Math.min(r.bed[0] - 80, m < r.bed[1] + r.rise ? r.bed[1] - 80 : 9999) : 9999);
  return false;
}
// 下一件事幾分開始（沒有要看著的就不必每拍問）；正在時段裡、下過雨跳過的，隔十分鐘再問
function wkrNext(r, m, n) { for (const q of r.L) if (!q.off && m < q.e) n = Math.min(n, Math.max(m + 2, q.s - q.n * 2)); return n <= m ? 0 : n; }
const WKR_LAMP = { sit: 1, a: 'write' };
npcActAdd(25, wkrTurn);
// 孩子離開角力與火塘要排在最前面：別項的反應、招呼（pri 10、20）不能把孩子留在場子邊
npcActAdd(5, function wkrKidFirst(e, d) { if (wkrOff() || P._away || !childIs(e)) return false; const W = wkrTick(); return !W.fl && W.act.A ? wkrKid(e, W) : false; });
// 做習慣：走過去，到了擺姿勢；扛貨的在兩頭之間來回
function wkrDo(e, q, m) {
  if (q.k === 'haul') {
    const back = Math.floor(Math.max(0, m - q.s) / 16) % 2, t = back ? q.at : [q.x, q.y];
    if (back ? Math.abs(e.x - t[0]) + Math.abs(e.y - t[1]) <= 2 : wkrGo(e, t[0], t[1])) { wkrPose(e, WKR_NONE, e.fx, 0); return true; }
    if (back) wkrGo(e, t[0], t[1]); e._wkc = back ? S.t : 0; q.did = 1; return true;
  }
  if (!wkrGo(e, q.x, q.y)) return true;
  e._path = null; q.did = 1; const p = q.p; wkrPose(e, p, p.fx || q.dx || (q.dy ? 0 : q.k === 'gate' ? (q.x < MW / 2 ? -1 : 1) : e.fx), q.dy || 0); wkrEm(e, p.em, 30);
  return true;
}
const WKR_NONE = {};
// 厭火人、羽民：一落雨就進屋（店開著的留在店裡）；沒有近的屋子就照原本的走
function wkrDry(e, d, r) {
  if (e.hurt >= day() || !wkrShut(d, WKR_T.M) || inHours(folkHour(d), d.sleep)) return false; const at = wkrAt(d, WKR_T.M);
  if (BIN[K(e.x, e.y)] >= 0 && BIN[K(at[0], at[1])] >= 0) return false;
  if (r.dry === undefined) { const Q = wkrMap(), F = wkrFlood(e.x, e.y), hb = BIN[K(...d.bed)], L = []; for (let k = 0; k < MW * MH; k++) { const z = BIN[k]; if (z >= 0 && F[k] > 1 && F[k] <= 40 && !OB[k] && (z === hb || (BLD[z] && /客棧|客店|茶/.test(BLD[z].n || ''))) && !DIRS.some(([dx, dy]) => OB[k + dx + dy * MW] === O.DOOR)) L.push([k % MW, (k / MW) | 0]); }
    L.sort((a, b) => F[K(a[0], a[1])] - F[K(b[0], b[1])]); const c = L.slice(0, 6).find((c, i) => !entAt(c[0], c[1])); r.dry = c || null; }
  if (!r.dry) return false; if (wkrGo(e, r.dry[0], r.dry[1])) { r.dryd = 1; wkrPose(e, r.race === 'yanhuo' ? WKR_SIT : WKR_NONE, e.fx, 0); wkrEm(e, '…', 60); } else if (e._wks > WKR.STUCK) r.dry = null;
  return true;
}
const WKR_SIT = { sit: 1 };
// 白民：身邊有貓狗牛馬就停下來摸兩下（一小時一次）；那隻不走開
function wkrPet(e, W) {
  if (e._wkh > S.t) return true; if (e._wkq > S.t || e.st === 's') return false; if (W.ani !== S.t) { W.ani = S.t; W.AL = S.ents.filter(o => o.k === 'ani' && !o.dead).concat(S.pw && S.pw.list && S.pw.list.filter(o => o.m === undefined || o.m === CUR_MAP) || []); }
  const a = W.AL.find(o => Math.abs(o.x - e.x) + Math.abs(o.y - e.y) === 1); if (!a) return false;
  e._wkh = S.t + 6; e._wkq = S.t + 66; a._wkh = S.t + 6; wkrPose(e, WKR_PET, a.x - e.x, a.y - e.y); wkrEm(e, '♥', 20); return true;
}
const WKR_PET = { a: 'pick' };
const wkrAni = (e) => !wkrOff() && e._wkh > S.t;
npcActAdd(25, wkrAni, 1);
// 奇肱人：你身上帶著機關，湊過來看一次
function wkrPeek(e, d, r) {
  if (r.peek === 2 || e.st === 's' || P.wanted || mdist(e, P) > 5) return false; if (!wkrShut(d, WKR_T.M)) return false;
  if (r.peek === undefined || r.peek < 1) { if (r.pt > S.t) return false; r.pt = S.t + 10; if (!wkrGear() || !los(e.x, e.y, P.x, P.y)) return false; r.peek = 1; r.pe = S.t + 20; }
  if (S.t > r.pe) { r.peek = 2; return false; }
  if (mdist(e, P) > 1) { wkrGo(e, P.x, P.y); return true; }
  r.peek = 2; wkrPose(e, WKR_NONE, P.x - e.x, P.y - e.y); say(e, pick(['「這榫頭哪裡做的？」', '「借我看一眼，就一眼。」', '「轉起來什麼聲音？」']), { chat: 1 }); return true;
}
const wkrGear = () => P.inv.some(i => /機關/.test(ITEMS[i.id].n));   // 遊戲裡沒有機關坐騎
// 孩子不靠近角力與火：場子開著的時候離中間五格
function wkrKid(e, W) {
  const A = W.act.A; if (!W.on || !/kuafu|yanhuo/.test(A.r) || e.st === 's') return false;
  const f = (x, y) => Math.min(Math.abs(x - A.c[0]) + Math.abs(y - A.c[1]), A.sp ? Math.abs(x - A.sp[0]) + Math.abs(y - A.sp[1]) : 99), n = f(e.x, e.y); if (n > WKR.KID + 1) return false;
  const b = DIRS.map(([dx, dy]) => [e.x + dx, e.y + dy]).filter(([x, y]) => passable(x, y, e) && !entAt(x, y) && !(P.x === x && P.y === y)).sort((p, q) => f(...q) - f(...p))[0]; if (b && f(...b) > n) moveEnt(e, b[0], b[1]); return true;
}

/* ---------- 活動：今天誰去、坐哪 ---------- */
const wkrGuest = (e, d) => (WKR_A[CUR_MAP] && raceOf(e) === WKR_A[CUR_MAP].r && WKR_A[CUR_MAP].x && WKR_A[CUR_MAP].x.test(d.id) ? 1 : WKR_A[CUR_MAP] && raceOf(e) !== WKR_A[CUR_MAP].r && wkrFree(e, d) ? 1 : 0);
function wkrCast(W) {
  const A = WKR_A[CUR_MAP], R = { D: W.D, m: CUR_MAP, s: S, A, L: [], at: new Map() }; if (!A) return R;
  const Q = wkrMap(), F = wkrFlood(A.c[0], A.c[1]), T = A.win[0] + 10, ok = (x, y) => F[K(x, y)] && !OB[K(x, y)] && !DIRS.some(([dx, dy]) => OB[K(x + dx, y + dy)] === O.DOOR);
  R.st = []; for (const [dx, dy] of A.ring) { let c = null; for (let r = 0; r <= 1 && !c; r++) for (const [i, j] of r ? DIRS : [[0, 0]]) { const x = A.c[0] + dx + i, y = A.c[1] + dy + j; if (!c && ok(x, y) && !R.st.some(s => s[0] === x && s[1] === y)) c = [x, y]; } if (c) R.st.push(c); }
  const E = S.ents.filter(e => e.k === 'npc' && !e.dead && !e.follow && !e.down && DEF[e.def]).map(e => ({ e, d: DEF[e.def] })), far = (d) => { const p = wkrAt(d, T); return F[K(p[0], p[1])]; };
  const rk = (o) => strH(o.d.id + ':' + W.D), all = E.filter(o => raceOf(o.e) === A.r && !childIs(o.e)), can = (o) => { const n = far(o.d); return n && n <= WKR.FAR && wkrShut(o.d, A.win[0] - n * 2) && wkrShut(o.d, A.win[1] - 1) && !(A.no && A.no.test(o.d.id)); };
  const own = all.filter(o => (wkrFree(o.e, o.d) || (A.x && A.x.test(o.d.id))) && can(o)).sort((a, b) => rk(a) - rk(b)).slice(0, A.all ? 4 : Math.min(5, Math.max(2, Math.ceil(all.length / 2))));
  const gst = E.filter(o => raceOf(o.e) !== A.r && wkrFree(o.e, o.d) && can(o)).sort((a, b) => far(a.d) - far(b.d) || rk(a) - rk(b)), g = own.length ? clamp(4 - own.length, A.win2 ? 0 : 1, Math.floor(gst.length / 2)) : 0;
  if (A.win2) gst.length = 0;   // 放牧只有白民
  for (const o of own.concat(gst.slice(0, g))) { const i = R.L.length; if (!R.st[i]) break; R.L.push(o.d.id); R.at.set(o.d.id, { i, n: far(o.d) }); }
  R.own = own.length; R.who = {}; if (R.L.length < (A.small ? 2 : 3)) { R.L = []; R.at.clear(); } return R;
}
// 你剛走進這張圖：場子已經開了，該在場的人直接在位子上（離你近的不搬）；還沒開，照各人出門的時刻（開場前 n×2 分）擺在來的路上，
// 不然都從平常的地方現走，開場一個多小時還湊不到人
function wkrSeat(W) {
  for (const id of W.act.L) { const e = S.ents.find(q => q.def === id && !q.dead), s = e && W.act.st[W.act.at.get(id).i]; if (!s || e.follow || e.down || e.st === 'f' || e.st === 'h' || wkrBusy(e, DEF[id]) || mdist(e, P) < 8 || Math.abs(s[0] - P.x) + Math.abs(s[1] - P.y) < 3 || entAt(s[0], s[1])) continue;
    if (W.on) { e.x = s[0]; e.y = s[1]; } else {
      const go = Math.floor((W.M - W.act.A.win[0]) / 2) + W.act.at.get(id).n, f = go > 0 && W.M < W.act.A.win[0] && findPath(e, e.x, e.y, s[0], s[1], 20000); if (!f || !f.length) continue;
      // 那一格有人（幾個人走同一條路）就排在他後頭
      const c = f.slice(Math.max(0, f.length - go)).find(k => !entAt(k % MW, (k / MW) | 0) && Math.abs(k % MW - P.x) + Math.abs(((k / MW) | 0) - P.y) >= 8); if (c === undefined) continue; e.x = c % MW; e.y = (c / MW) | 0;
    }
    e.st = 'n'; e._path = null; }
}
// 這一拍誰在中間：每 14 分輪一個；角力是兩個
const wkrTurnNo = (W) => Math.floor((W.M - W.w[0]) / 14);
function wkrAct(e, W, q) {
  const A = W.act.A, R = W.act, i = q.i; let [x, y] = R.st[i] || A.c, p = WKR_SIT, m = W.M - q.s, fx = A.c[0] - x, fy = A.c[1] - y, n = W.on ? wkrTurnNo(W) : 0;
  const own = R.own, mid = m >= 0 && own ? n % own : -1; let line = 0;
  if (A.r === 'fox') { if (mid === i) { [x, y] = A.c; p = WKR_TELL; fx = n % 2 ? 1 : -1; line = 1; } }
  else if (A.r === 'kuafu') {
    if (m < 32) { p = WKR_NONE; x = A.c[0] - 2 + i; y = A.c[1]; fx = 1; if (!wkrOk(x, y)) [x, y] = R.st[i]; }
    else if (own > 1) { const a = n % own, b = (n + 1) % own; if (i === a || i === b) { const z = (i === a ? n : n + 1) % 2; x = A.c[0] + z; y = A.c[1]; p = WKR_PUSH; fx = z ? -1 : 1; line = i === a; } else { if (i < 2) [x, y] = R.st[R.L.length + i] || [A.c[0] + (i ? 4 : -4), A.c[1]]; p = WKR_CHEER; fx = A.c[0] - x; if (e._wkl !== n && n % 2) { e._wkl = n; wkrEm(e, '！', 12); } } }
    else p = WKR_NONE;
  } else if (A.r === 'baimin') {
    const pm = W.w === A.win2 || (m < 0 && q.s === A.win2[0]), go = m >= 6 + i * 6, at = pm === go ? A.c : A.to, o = A.ring[i]; x = at[0] + o[0]; y = at[1] + o[1]; if (!wkrOk(x, y)) [x, y] = [at[0] + o[0], at[1]]; p = go && (pm ? 0 : 1) && m > 60 ? WKR_SIT : WKR_NONE; fx = at[0] - x || 1;
    if (go && !i) line = 1; e._wkg = S.t;
  } else if (A.r === 'yanhuo') {
    if (m >= 60 && mid === i) { [x, y] = A.sp; p = WKR_SPIT; fx = n % 2 ? 1 : -1; line = 1; } else if (m >= 0 && m < 60 && mid === i) { p = WKR_FEED; } }
  else if (A.r === 'yumin') { if (i < own) { p = i === mid ? WKR_SING : WKR_WING; fx = -1; line = i === mid; } }
  else if (A.r === 'qigong') { if (!i) p = WKR_TALLY; else if (mid === i) p = WKR_SQ; line = mid === i; }
  else if (A.r === 'maomin') { p = i % 3 === 2 ? WKR_COMB : WKR_TURN; line = mid === i; }
  if (e._wks > WKR.STUCK) { e._wks = 0; q.off = 1; return false; }
  if (!wkrGo(e, x, y, R.at)) return true;
  e._path = null; if (m < 0 || e.x !== x || e.y !== y) p = WKR_NONE; q.did = 1; const z = wkrPose(e, p, p === WKR_NONE || Math.abs(fx) >= Math.abs(fy) ? fx : 0, fy); z.i = i; R.who[DEF[e.def].id] = 1;
  if (line && m >= 0 && R.sn !== n && !P._away) { R.sn = n; if (mdist(e, P) <= 9) { if (n % 2) wkrEm(e, p === WKR_TELL || p === WKR_SING || A.r === 'baimin' ? '♪' : '！', 10); else say(e, `「${A.say[(n / 2 | 0) % A.say.length]}」`, { chat: 1 }); } }
  return true;
}
const wkrOk = (x, y) => { const Q = wkrMap(); return !!Q.pass[K(x, y)] && !OB[K(x, y)]; };
const WKR_TELL = { a: 'wave' }, WKR_PUSH = { push: 1 }, WKR_CHEER = { a: 'wave' }, WKR_SPIT = { spit: 1 }, WKR_FEED = { a: 'cook' }, WKR_SING = { wing: 1, sing: 1 }, WKR_WING = { wing: 1 }, WKR_TALLY = { a: 'write' }, WKR_SQ = { sit: 1, a: 'forge' }, WKR_COMB = { sit: 1, it: 'comb' }, WKR_TURN = { a: 'pick' };
const wkrS = () => S.wkr || (S.wkr = {});
// 第一次看到某一族的活動：訊息列一句，之後不再說
function wkrSeen(A) {
  if (Math.abs(A.c[0] - P.x) + Math.abs(A.c[1] - P.y) > WKR.SEE || (S.wkr && S.wkr.sn && S.wkr.sn[A.r]) || Object.keys(WKR_T.act.who).length < 2) return;
  const s = wkrS(); (s.sn || (s.sn = {}))[A.r] = 1; log(`${A.see}（${A.n}：跟他們說話可以湊一腳）`, 'sys');
}

/* ---------- 玩家參加 ---------- */
const wkrDid = () => !!S.wkr && S.wkr.d === WKR_T.D;
// 白民趕著牛羊走在路上也能跟（走動的人沒有姿勢，_wkg 是趕牲口的時刻）
// 場子上換人上前的那幾步也能（到過場子、還在場子邊的人）
const wkrThere = (e, W) => W.act.who[e.def] && e.st === 'n' && mdist(e, { x: W.act.A.c[0], y: W.act.A.c[1] }) <= 6;
WK_TALK.push((e) => {
  if (wkrOff() || P.wanted) return []; const W = wkrTick(), A = W.on && W.act.A, a = A && W.act.at.get(e.def); if (!a || a.i >= W.act.own || !(wkrPosed(e) || wkrThere(e, W) || A.r === 'baimin' && e._wkg >= S.t - 2) || (A.r === 'baimin' && S.wkr && S.wkr.w)) return [];
  const G = WKR_G[A.r]; return [{ act: 'wkr_join', label: A.act[0], extra: wkrDid() ? '今天湊過一回了' : `${G.m ? '約 ' + G.m + ' 分' : '跟到欄邊'}・${G.t || '坐騎更親近'}`, dis: wkrDid() }];
});
HB.wkr_join = ['ui_explore', '湊一腳'];
WK_ON.wkr_join = function (e) {
  const W = wkrTick(), A = W.on && W.act.A; if (!A || wkrDid()) return; const r = A.r, G = WKR_G[r], kin = xiIs(r);
  if (dangerNear()) return log('附近有敵人，先別坐下。', 'bad');
  const line = pick(kin ? G.kin : G.out); headClose(); say(e, `「${line}」`);
  if (r === 'baimin') { const s = wkrS(); s.w = { D: W.D, m: W.w[1] }; log('你跟在牛羊後頭。走到地方再停。', 'sys'); return UI.refresh(); }
  return actRing(G.m, A.act[0], () => { passTime(G.m, { safe: 1 }); if (!S.over && !S.arrest) wkrGain(r); }, { anim: A.act[1] === 'drill' ? 'carry' : A.act[1] });
};
// 白民：趕的人到了地方、你也在旁邊，才算幫了忙；時段過了就算了
function wkrHerd(W) {
  const s = S.wkr, w = s && s.w; if (!w) return; if (w.D !== W.D || W.M >= w.m || CUR_MAP !== 'xibei') { delete s.w; return; }
  if (!W.on) return; const A = W.act.A, pm = W.w === A.win2, at = pm ? A.c : A.to, near = (o, n) => Math.abs(o.x - at[0]) + Math.abs(o.y - at[1]) <= n;
  if (near(P, 7) && S.ents.some(e => W.act.at.has(e.def) && near(e, 5) && e._wkg >= S.t - 2 && W.M - W.w[0] > 12)) { delete s.w; wkrGain('baimin'); }
}
{ const F0 = worldStep; worldStep = function () { const r = F0.apply(this, arguments); if (S && S.wkr && S.wkr.w && !S.over && !P._away) hookRun(() => wkrHerd(wkrTick())); return r; }; }
// 力氣那一次判定：素質 10 是五成，每一點差五分
const wkrPushP = () => clamp(.5 + (attrVal('li') - 10) * .05, .1, .9);
function wkrGain(r) {
  const s = wkrS(), kin = xiIs(r), G = WKR_G[r]; let good = G.t; s.d = wkrD(S.t); s.k = r; s.u = S.t + (kin ? 2160 : 1440); delete s.tame;
  const lasts = `到明天${kin ? '夜裡' : '這時候'}`;
  if (r === 'fox') { const q = rumorNew(), t = (q && q.text) || pick(['九尾石前的供果，狐狸只拿單數。', '灌灌的羽毛帶在身上，障眼法就迷不了你。', '英水裡的赤鱬長著人臉，叫起來像鴛鴦。']); log(`你坐著聽了一段。他們說：「${t}」`, 'npc'); }
  else if (r === 'kuafu') {
    if (rnd() < wkrPushP()) log('你腰一沉，把對方頂出了圈。旁邊的人拍著腿叫好。', 'good');
    else { good = ''; s.u = 0; log('你被一把推出了圈，坐在雪裡。對方拉你起來，塞給你一碗熱湯。', 'sys'); }
    P.cold = Math.max(0, (P.cold || 0) - 20); P.sat = Math.min(100, P.sat + 10); if (!good) log('熱湯下肚：寒意 −20，飽食 +10。', 'good');
  } else if (r === 'baimin') {
    const X = typeof xrCur === 'function' && S.mount && !S.mount.lost && xrCur();
    if (X) { xrBond(X, kin ? 4 : 3); good = ''; s.u = 0; log(`牛羊都到了。${S.mount.n}也跟著安靜下來，跟你親近了些。`, 'good'); }
    else { s.tame = 1; good = '馴服多容錯 1 次'; log('牛羊都到了。你記住了牠們什麼時候會停、什麼時候會跑。', 'good'); }
  } else if (r === 'yanhuo') { P.cold = 0; elOff(P, 'wet'); log('火烤得背都熱了，衣裳也乾了。', 'good'); }
  else if (r === 'yumin') log('幾聲唱完，你走起路來也跟著輕了。', 'good');
  else if (r === 'qigong') log('你扶著車頭，看他把一顆齒往左挪了半分。原來是這樣。', 'good');
  else { addItem('dsx_xun', 2); if (SHL_TIME.seasonOf(S.t) === 0) addItem('dsx_sun', 1); log('你翻完一席。他們抓了一把香蕈塞給你。', 'good'); UI.float(P.x, P.y, '香蕈 ×2', '#a8e890'); }
  if (good) log(`${good}（${lasts}）。`, 'good'); UI.refresh();
}
// 好處：一次一樣，新的換掉舊的
const wkrFx = (r) => !!(S && P && S.wkr && S.wkr.k === r && S.wkr.u > S.t);
{ const F0 = attrVal; attrVal = function (id) { return F0(id) + (id === 'kou' && wkrFx('fox') ? 1 : 0); }; }
{ const F0 = carryCap; carryCap = function () { return wkrFx('kuafu') ? Math.round(F0() * 1.05) : F0(); }; }
{ const F0 = xxSum; xxSum = function (k) { return F0(k) + (k === 'rc' && wkrFx('yanhuo') ? 10 : k === 'spd' && wkrFx('yumin') ? 3 : 0); }; }
{ const F0 = affixSum; affixSum = function (k) { return F0(k) + (k === 'gather' && wkrFx('maomin') ? 8 : 0); }; }
{ const F0 = craftOdds; craftOdds = function (c, st, ...a) { return F0(c, wkrFx('qigong') ? Object.assign({}, st, { mut: (st.mut || 0) + .05 }) : st, ...a); }; }
{ const F0 = zqTame; zqTame = function () { const r = F0.apply(this, arguments); if (wkrFx('baimin') && S.wkr.tame && ZQ_T) { ZQ_T.lim++; delete S.wkr.tame; renderPanel(); } return r; }; }
{ const F0 = stirTags; stirTags = function () { const s = S.wkr, k = s && s.u > S.t && (s.k !== 'baimin' || s.tame) && s.k; return F0() + (k ? `<span class="tag" style="color:#a8e0c0"${tipAt('wkr')}>${wkrName(k)}</span>` : ''); }; }
const wkrName = (r) => Object.values(WKR_A).find(a => a.r === r).n.replace(/^迎日與|^添火與|^晾翅與|^放牧與/, '');
TIPS.wkr = () => (S.wkr && S.wkr.u > S.t ? { t: wkrName(S.wkr.k), what: WKR_G[S.wkr.k].t || '下次馴服多容錯 1 次', now: '', left: `還有 ${Math.ceil((S.wkr.u - S.t) / 60)} 小時`, fix: '各族的活動一天湊一回；換一族的，前一樣就退。' } : null);
{ const H0 = helpPages; helpPages = function () {
  const p = H0.apply(this, arguments), q = p.find(x => x[0] === '種族'); if (q) q[1] += kv(Object.keys(WKR_A).filter(m => !WKR_A[m].small).map(m => { const A = WKR_A[m], h = (v) => `${(v / 60 | 0) % 24} 點${v % 60 ? ` ${v % 60} 分` : ''}`; return [A.n, `${MAPS[m].name}・${RACES[A.r].n}・${h(A.win[0])}起${A.win2 ? '，' + h(A.win2[0]) + '回欄' : ''}${A.wx === 'moon' ? '，月圓前後的晴夜' : A.wx === 'clear' ? '，晴天' : A.wx === 'snowok' ? '，下雪照常、下雨停' : '，不下雨'}。`]; })); return p;
}; }

/* ---------- 狐民做生意的愛拉著人說話；羽民走路沒聲音，擋著了自己側身讓開 ---------- */
const WKR_DUO = [['這塊料子襯你，坐下慢慢看。', '我只是路過……好吧，看一眼。'], ['你家那口子最近可好？', '你怎麼什麼都知道？'], ['別急著走，還有一句。', '你剛才也說最後一句。']];
{ const F0 = chatDuo; chatDuo = function (a, c, b) { return !wkrOff() && b && a.k === 'npc' && raceOf(a) === 'fox' && DEF[a.def].shop && !P.wanted && chR() < .6 ? chPick(WKR_DUO) : F0.apply(this, arguments); }; }
{ const F0 = byP; byP = function (e) {
  const n = e._yb, r = F0.apply(this, arguments); if (r && !wkrOff() && e._yb !== n && raceOf(e) === 'yumin') { const s = SAYS.find(s => s.at === e); if (s) sayDrop(s); } return r;
}; }

/* ---------- 畫：姿勢 ---------- */
const wkrPosed = (e) => { const p = e._wkp; return p && p.x === e.x && p.y === e.y && S.t - p.t <= 2 && S.t >= p.t && e.st === 'n' && !wkrOff() ? p : null; };
const WKR_PX = new WeakMap();
{ const T0 = taNpc; taNpc = function (e) {
  const p = e.k === 'npc' && e._wkp && wkrPosed(e); if (!p) return T0(e); if (!p.p.a || wklBusy(e, performance.now())) return null;
  let q = WKR_PX.get(e); if (!q) WKR_PX.set(e, q = Object.create(e)); q.anim = p.p.a; const t = T0(q); if (t) { t.fx = e.fx < 0 ? -1 : 1; if (t.D.fx === 'wood') t.D.fx = ''; } return t;
}; }
{ const F0 = yaSeat; yaSeat = function (e) { const p = e._wkp && wkrPosed(e); if (!p) return F0(e); return p.p.sit ? (p.s || (p.s = { kind: 'floor', dx: 0, dy: 0, tx: 0, ty: 0 }), p.s.tx = e.x + (e.fx < 0 ? -1 : 1), p.s.ty = e.y, p.s) : null; }; }
{ const F0 = yaPhase; yaPhase = function (e, look, now) { const p = e._wkp && wkrPosed(e); return p && p.p.wing && look.race === 'yumin' ? ((now + (e._seed || 0) * 40) % 2400 < 500 ? 1 : 2) : F0(e, look, now); }; }
const wkrSp = (k, rows, pal) => cdSpr('wkr:' + k, rows[0].length, rows.length, (g) => rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] !== '.') R(g, r[x] === 'o' ? OUT : pal[r[x]], x, y, 1, 1); }));
const WKR_ART = {
  comb: [['ooooooo', 'oyyyyyo', 'oyoyoyo', '.o.o.o.'], { y: '#ffc86a' }],
  sack: [['..ooo...', '.obbbo..', 'obllbbo.', 'oblbbbbo', 'obbbbbdo', '.obbddo.', '..oooo..'], { b: '#d8a868', l: '#f4d8a0', d: '#a87444' }],
  basket: [['.gLgg.g..', 'gLggLggg.', 'ooooooooo', 'obwbwbwbo', 'owbwbwbdo', '.obwbwdo.', '..ooooo..'], { g: '#5cae58', L: '#a8e070', b: '#c88a4a', w: '#f0c078', d: '#94602e' }],
  wood: [['.oooooo..', 'obbblllo.', 'obbbbbyyo', '.oooooyyo', '......oo.'], { b: '#a8683a', l: '#cc9056', y: '#ffe0a0' }],
  mat: [['oooooooooooooooooooooo', 'oyyyyyyyyyyyyyyyyyyydo', 'oygLgyyrrryyygLgyyyydo', 'ogLgLgyrwryygLgLgyrydo', 'oygggyyywyyyygggyrwrdo', 'oyyyyyyyyyyrryyyyywydo', 'oyrryygLgyrwwryygLgydo', 'orwwrgLgLgywwyygLgLgdo', 'oywwyygggyyyyyyygggydo', 'oyyyyyyyyyyyyyyyyyyydo', 'odddddddddddddddddddwo', 'oooooooooooooooooooooo'], { y: '#f0d490', d: '#c89c54', g: '#5cae58', L: '#a8e070', r: '#d87a4a', w: '#fff0d4' }],
  tray: [['.ooooooooooo.', 'oygLgyrryygLo', 'ogLgyrwwrgLgo', 'oyggyywwyyggo', '.odddddddddo.', '..ooooooooo..'], { y: '#f0d490', d: '#c89c54', g: '#5cae58', L: '#a8e070', r: '#d87a4a', w: '#fff0d4' }],
  cart: [['....oo......', '...oPPo.oo..', '...oPpooCCo.', '.oooooooCCco', 'oCCllCCCCcco', 'oCllCCCCccco', 'oooooooooooo', '.oyyo..oyyo.', 'oyddyooyddyo', 'oyddyooyddyo', '.oyyo..oyyo.', '..oo....oo..'], { C: '#d8904a', l: '#ffd098', c: '#a8622e', y: '#ffd050', d: '#8a5430', P: '#5cc8b0', p: '#2e8c80' }],
  bird: [['.oo.....oo.', 'oCCo...oCCo', '.oCCooooCo.', '..oClPlCo..', '...oCCCoyy.', '..oCoooo...', '...o.......'], { C: '#d8904a', l: '#ffd098', P: '#5cc8b0', y: '#ffd050' }],
  bird2: [['...........', '....oooo...', '...oClPlo..', '..oCCCCCoyy', '.oCCooCCo..', '.oCo..oCo..', '..o....o...'], { C: '#d8904a', l: '#ffd098', P: '#5cc8b0', y: '#ffd050' }],
  lamp: [['..oo..', '.orro.', 'orYYro', 'oYwwYo', 'orYYro', '.orro.', '..oo..'], { r: '#f0703a', Y: '#ffc850', w: '#fffbd8' }],
  wing: [['......oooo..', '...ooowwwwo.', '.oowwwwwwwwo', 'owwwlwwlwwwo', 'owwllwllwwwo', 'obwlowlowwwo', 'obboobwobwwo', '.oo.obo.obwo', '......o..obo', '..........o.'], { w: '#f8f4ec', l: '#c8d8e8', b: '#5aa0d0' }],
  rail: [['.oo..........oo.', 'owwoooooooooowwo', 'owbllllllllllwbo', 'owbooooooooooobo', 'owbllllllllllwbo', 'owboooooooooowbo', 'owbo........owbo', '.oo..........oo.'], { w: '#f0c890', b: '#a8683a', l: '#d89c60' }]
};
const wkrIt = (k) => wkrSp(k, ...WKR_ART[k]);
{ const D0 = drawEnt; drawEnt = function (e, p, now) {
  if (e.k !== 'npc' || !(e._wkp || e._wkg || e._wkc) || wkrOff() || e.dead) return D0.apply(this, arguments);
  const q = wkrPosed(e), sx = Math.round(p[0] * 16 - camx), sy = Math.round(p[1] * 16 - camy); if (sx < -40 || sy < -40 || sx > VW + 24 || sy > VH + 24) return D0.apply(this, arguments);
  const f = e.fx < 0 ? -1 : 1, still = yaStill();
  if (q && q.p.push) {   // 互推：一人進兩像素、一人退；每六秒一回，最後一秒把右邊的推開一步
    const u = still ? 0 : (now % 6000) / 6000, s = u > .84 ? 0 : Math.round(Math.sin(now / 190) * 2), away = u > .84 ? Math.round(Math.sin((u - .84) / .16 * Math.PI) * 7) : 0;
    D0.call(this, e, [p[0] + (f > 0 ? 2 + s : -2 + s + away) / 16, p[1], p[2]], now);
    if (f > 0 && !away) { yaArmAt(e, sx + 2 + s, sy); if ((now / 140 | 0) % 3 === 0) R(vg, '#ffffff', sx + 4 + (now / 70 | 0) % 8, sy + 14, 2, 1); } return;
  }
  if (q && q.p.wing && raceOf(e) === 'yumin') {   // 張翅：身後兩片翅膀，慢慢搧
    const up = still || (now + (e._seed || 0) * 40) % 2400 < 1700 ? 0 : 2, w = wkrIt('wing'); vg.drawImage(w, sx - 8, sy + up); vg.save(); vg.translate(sx + 24, sy + up); vg.scale(-1, 1); vg.drawImage(w, 0, 0); vg.restore();
  }
  D0.apply(this, arguments);
  if (e._wkg >= S.t - 3) wkrFlock(e, p, now);
  if (e._wkc >= S.t - 2 && ANIM.has(e.id)) { vg.drawImage(wkrIt('sack'), sx + 4 - f * 4, sy - 5); return; }
  if (!q || e._seed === undefined) return; const it = q.p.it;
  if (it === 'comb') { const y = still ? 0 : (now / 260 | 0) % 4; vg.drawImage(wkrIt('comb'), sx + (f < 0 ? 12 : -3), sy + 5 + (y > 2 ? 1 : y)); }
  else if (it === 'basket') vg.drawImage(wkrIt('basket'), sx + (f < 0 ? 11 : -4), sy + 8);
  else if (it === 'tray') vg.drawImage(wkrIt('tray'), sx + (f < 0 ? -9 : 12), sy + 9);
  else if (it === 'wood') vg.drawImage(wkrIt('wood'), sx + (f < 0 ? -3 : 10), sy + 10);
  else if (it === 'bird') { const a = still ? 0 : now / 900; vg.drawImage(wkrIt((now / 130 | 0) % 2 ? 'bird' : 'bird2'), Math.round(sx + 2 + Math.cos(a) * 18), Math.round(sy - 16 + Math.sin(a * 2) * 5)); }
}; }
function yaArmAt(e, x, y) { const L = eLook(e); yaArm(L, x + 10, y + 6, x + 16, y + 5); }
// 白民身後跟著的牛羊：只是畫，照他走過的路跟在後面；停了就散在旁邊低頭吃草
const WKR_FL = new WeakMap();
function wkrFlock(e, p, now) {
  let F = WKR_FL.get(e); if (!F || F.m !== CUR_MAP || Math.abs(F.x - p[0]) + Math.abs(F.y - p[1]) > 6) WKR_FL.set(e, F = { m: CUR_MAP, tr: [], a: [0, 1].map(i => ({ x: p[0] - 1.6 - i * 1.1, y: p[1] + (i ? .8 : -.5) })), n: now });
  F.x = p[0]; F.y = p[1]; const L = F.tr[F.tr.length - 1]; if (!L || Math.abs(L[0] - p[0]) + Math.abs(L[1] - p[1]) > .4) { F.tr.push([p[0], p[1]]); if (F.tr.length > 14) F.tr.shift(); F.mv = now; }
  const dt = Math.min(80, now - F.n), go = now - F.mv < 900; F.n = now;
  F.a.forEach((a, i) => {
    const t = go ? F.tr[Math.max(0, F.tr.length - 4 - i * 3)] : [Math.round(p[0]) + (i ? 1.5 : -1.5), Math.round(p[1]) + (i ? .7 : -.6)], dx = t[0] - a.x, dy = t[1] - a.y, d = Math.hypot(dx, dy), mv = d > .08;
    if (mv && !yaStill()) { const v = Math.min(d, dt * .0028); a.x += dx / d * v; a.y += dy / d * v; if (Math.abs(dx) > .1) a.f = dx < 0 ? -1 : 1; }
    const k = (strH(e.def) + i) % 2 ? 's3cow' : 's3sheep', D = DEF[k === 's3cow' ? 's3_cow' : 's3_sheep'], sx = Math.round(a.x * 16 - camx), sy = Math.round(a.y * 16 - camy), im = cbImg({ spr: k, fur: D.fur }, mv ? 'w' + ((now / 170 | 0) % 4) : (now + i * 900) % 5000 < 3000 ? 'g' + ((now / 420 | 0) % 2) : 's' + ((now / 600 | 0) % 2));
    if (!im) return; R(vg, 'rgba(20,16,30,.28)', sx + 2, sy + 13, 12, 2); vg.save(); if (a.f < 0) { vg.translate(sx + 16, sy - 1); vg.scale(-1, 1); } else vg.translate(sx, sy - 1); vg.drawImage(im, 0, 0); vg.restore();
  });
}

/* ---------- 畫：場子。地上的在人腳下，車與鳥在人之上，火與燈在夜色之後 ---------- */
const wkrShow = () => { const W = WKR_T; return !wkrOff() && S && W.on && W.m === CUR_MAP && W.s === S && Math.abs(S.t - W.t) <= 4 && Math.abs(W.act.A.c[0] * 16 - camx - VW / 2) < VW / 2 + 380 ? W : null; };
{ const F0 = xwShadows; xwShadows = function (now) {
  F0.apply(this, arguments); const W = wkrShow(); if (!W) return; const A = W.act.A, X = A.c[0] * 16 - camx, Y = A.c[1] * 16 - camy;
  if (A.r === 'kuafu') { for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283, x = Math.round(X + 16 + Math.cos(a) * 38), y = Math.round(Y + 11 + Math.sin(a) * 22); R(vg, '#9cb4d4', x, y, 3, 2); R(vg, '#ffffff', x, y - 1, 3, 1); } }
  else if (A.r === 'maomin') for (const [dx, dy] of [[-15, -4], [9, -4], [-3, -19]]) vg.drawImage(wkrIt('mat'), X + dx, Y + dy);
  else if (A.r === 'baimin') for (const [dx, dy] of [[-3, -2], [-2, -2], [-1, -2], [0, -2], [1, -2], [2, -2], [3, -2]]) vg.drawImage(wkrIt('rail'), X + dx * 16, Y + dy * 16 + 6);
  else if (A.r === 'qigong') for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; R(vg, 'rgba(120,84,50,.45)', Math.round(X + 8 + Math.cos(a) * 34), Math.round(Y + 12 + Math.sin(a) * 20), 3, 1); }
}; }
const WKR_NIGHT = () => WKR_T.M >= 1140 || WKR_T.M < 330;
WK_FX.push((now) => {
  const W = wkrShow(); if (!W || W.act.A.r !== 'qigong') return; const A = W.act.A, X = A.c[0] * 16 - camx + 8, Y = A.c[1] * 16 - camy + 12, boom = wkrBoom(W), a = yaStill() || boom ? .6 : now / 1100, x = Math.round(X + Math.cos(a) * 34), y = Math.round(Y + Math.sin(a) * 20);
  R(vg, 'rgba(20,16,30,.28)', x - 5, y, 11, 2); vg.save(); if (Math.sin(a) > 0) { vg.translate(x + 6, y - 11); vg.scale(-1, 1); } else vg.translate(x - 6, y - 11); vg.drawImage(wkrIt('cart'), 0, 0 - ((now / 90 | 0) % 2 && !boom ? 1 : 0)); vg.restore();
  if (boom) for (let i = 0; i < 5; i++) { const u = (now / 1400 + i * .2) % 1, r = 2 + Math.round(u * 4); vg.globalAlpha = 1 - u; R(vg, '#6a6478', Math.round(x - r / 2 + Math.sin(i * 2 + u * 4) * 5), Math.round(y - 10 - u * 26), r, r); R(vg, '#a8a4b8', Math.round(x - r / 2 + Math.sin(i * 2 + u * 4) * 5), Math.round(y - 10 - u * 26), r - 1, 1); vg.globalAlpha = 1; }
});
// 四天裡有一天試壞：後半段冒煙
const wkrBoom = (W) => wr('wkr:boom', W.D, 0) < .25 && W.M - W.w[0] > 50;
const wkrGlow = (x, y, r, c) => { const g = vg.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, c + ',.34)'); g.addColorStop(1, c + ',0)'); vg.globalCompositeOperation = 'lighter'; vg.fillStyle = g; vg.fillRect(x - r, y - r, r * 2, r * 2); vg.globalCompositeOperation = 'source-over'; };
{ const F0 = drawSparks; drawSparks = function (now) {
  F0.apply(this, arguments); const W = wkrShow(); if (!W) return; const A = W.act.A, X = A.c[0] * 16 - camx, Y = A.c[1] * 16 - camy;
  if (A.r === 'fox') for (const [dx, dy] of [[-26, 16], [34, 16]]) { vg.drawImage(wkrIt('lamp'), X + dx, Y + dy); wkrGlow(X + dx + 3, Y + dy + 3, 34, 'rgba(255,190,90'); }
  if (A.r === 'fox') wkrGlow(X + 8, Y + 4, 64, 'rgba(150,180,255');
  if (A.r !== 'yanhuo' || W.M - W.w[0] < 60) return;
  const e = S.ents.find(e => e._wkp && e._wkp.p.spit && wkrPosed(e)); if (!e) return;
  // 朝天一口火：先吸氣，再往上衝三格，散成火星
  const u = yaStill() ? .45 : (now % 3200) / 3200, x = e.x * 16 - camx + 8 + (e.fx < 0 ? -3 : 3), y = e.y * 16 - camy + 3; if (u < .25) return; const v = (u - .25) / .75, h = Math.round(Math.min(1, v * 3) * 40), cut = v > .6 ? Math.round((v - .6) / .4 * 40) : 0;
  for (let i = cut; i < h; i += 2) { const w = 2 + Math.round(i * .2 + Math.sin(now / 60 + i * .5) * 1.5), c = i < 10 ? '#fff6b0' : i < 24 ? '#ffc23e' : i < 33 ? '#ff8a2e' : '#e8482a'; R(vg, c, x - (w >> 1), y - i, w, 2); if (w > 5) R(vg, '#fff0a0', x - 1, y - i, 2, 2); }
  for (let i = 0; i < 8; i++) { const q = (v * 1.3 + i * .13) % 1; R(vg, i % 2 ? '#ffd84a' : '#ff9a3a', Math.round(x + Math.sin(i * 2.4) * (4 + q * 14)), Math.round(y - 30 - q * 22), 1, 1); }
  wkrGlow(x, y - 20, 60, 'rgba(255,150,60');
}; }
// 唱、說故事：頭上飄音符（夜色之後才看得見）
{ const F0 = drawSparks; drawSparks = function (now) {
  F0.apply(this, arguments); const W = wkrShow(); if (!W || !/fox|yumin/.test(W.act.A.r) || yaStill()) return; const e = S.ents.find(e => e._wkp && (e._wkp.p === WKR_TELL || e._wkp.p === WKR_SING) && wkrPosed(e)); if (!e) return;
  for (let i = 0; i < 2; i++) { const u = (now / 2200 + i * .5) % 1, x = Math.round(e.x * 16 - camx + 12 + i * 5 + Math.sin(u * 6) * 3), y = Math.round(e.y * 16 - camy - 6 - u * 18); vg.globalAlpha = u > .7 ? (1 - u) / .3 : 1; for (const [c, o] of [[OUT, 1], ['#ffe07a', 0]]) { R(vg, c, x - o, y - o, 1 + o * 2, 6 + o * 2); R(vg, c, x - 2 - o, y + 4 - o, 3 + o * 2, 2 + o * 2); R(vg, c, x - o, y - o, 4 + o * 2, 1 + o * 2); } vg.globalAlpha = 1; }
}; }
