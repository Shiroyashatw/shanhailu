'use strict';
/* V2-GB 人路的攔阻與九幽殿在後巷的據點（只做玩家「攔、救、揭發」那一面；入殿、殺手單、販人都不做）。
 * 舊版：js/renlu.js、js/renlu_data.js、docs/specs/SPEC-EVIL.md 9.1–9.6、10.1（數字照舊版；第二版自訂的寫在旁邊）。
 * 據點：後巷崖上兩扇門（牙行 x31 是新開的一扇、寄魂鋪是 V2-DA 的 x26），門後是挖進南崖的兩間屋（x32–40、y67–79；推門順著石階下去，屋裡的石階上來）。
 *   牙行：帳桌（上鎖的抽屜裡有帳頁，偷的流程照現有的箱子）、算盤、牆上一排木牌、領班、兩個打手；寄魂鋪：紅瓶架、青魂燈、老婦。換骨暗診仍鎖著。
 * 人路（都在地圖上演）：每日照九幽殿勢頭出一單（0.5 × 勢頭 ÷ 50）→ 白天領班蹲在難民棚某人旁邊說話 → 當晚 21:00 那人起身走進牙行，草蓆空著
 *   → 第二日 21:00 兩個打手押著兩到四個蒙頭的成年人（一條繩牽著）出門，往買主走（白虎軍：守關營房；換骨樓：暗診的門；拜裂教：出東門往石橋）→ 交接，不描寫之後。
 *   名單只從成年的難民裡挑（childOk）；九尾樓不列為買主（第二版沒有這棟，且涉性；回報）。
 * 玩家：打聽（5 兩）、提醒（他收拾東西出東門去灰窯救苦棚）、盯梢（牙行門外守 3 小時）、攔截（打／贖／說服／跟到底）、救人（跟著你走回難民棚）、
 *   揭發（帳頁交鎮衙、關樓、募兵處或鴉巢：三張牙行閉門十日貼封條；五張端窩：破曉的兵夜裡堵住後巷兩頭，可以跟進去，那夜鬼市不開）。
 * 代價：攔了九幽殿記仇（S.renlu.hunt），夜裡在關城可能被兩個打手堵；勢頭 ≥ 70 每日一則「難民棚又少了人」的傳聞。
 * 存檔 S.renlu（讀檔補預設）：ppl[] 難民與被押的人 { id, n, sex, look, tp, age, mat, at, until, by, thx, thxD }、o 現在這一單、pw 勢頭、hunt、pages、shut、raid…
 * 測試鉤：window.RL_FORCE = { order, buyer, n, k 名單上幾個難民棚的人, watch, spot, talk, amb }。 */

const RL = {
  BUY: { bing: { n: '白虎軍', P: 30, win: 30, w: 1 / 3, to: [18, 27], at: '守關營房' }, huangu: { n: '換骨樓', P: 38, win: 7, w: 1 / 4, to: [29, 59], at: '換骨暗診的門' }, jipin: { n: '拜裂教', P: 44, win: 3, w: 1 / 5, to: [50, 39], at: '東門外往石橋的路' } },
  ORDER: 0.5, ASK: 5, RANSOM: 1.2, HUNT: 10, CUT_PW: -3,
  WATCH: { a: 0.4, kShen: 0.02, kShan: 0.004, lo: 0.1, hi: 0.9, spot: 0.15 },
  REWARD: { silver: 10, rep: 1, repMax: 5, favor: 4, kin: [5, 15], kinP: 0.5, kinItem: 0.3, items: ['tea', 'salt', 'bread', 'herb_zx'] },   // kinP：有在世親屬的機率（第二版定）
  EXPOSE: { silver: 20, pw: -10, favor: 3, shut: 10, raid: 5 },
  RAID: { shut: 30, pw: 10, silver: 60, rep: 5, favor: 6 },
  RUMOR: 70, THX: 10,
  YH: { door: [31, 60], front: [31, 59], step: [33, 68], in: [33, 69], desk: [36, 70], ban: [36, 71], t: [[34, 70], [39, 70]], mats: [[34, 72], [38, 72], [39, 72]], eat: [[27, 28], [29, 28]] },
  JH: { door: [26, 60], front: [26, 59], step: [33, 75], in: [33, 76], po: [36, 77], mat: [37, 78] },
  CAMP: [[9, 21], [11, 21], [9, 23], [11, 23], [9, 25]], GATE: [36, 39], SHELTER: [[63, 24], [63, 25], [69, 24], [69, 25]],
  RAIDAT: [[33, 56], [34, 56], [13, 57], [13, 59]]
};
const RL_LOOKS = [
  { head: 'short', hair: '#3a3028', skin: 2, body: 'tunic', cloth: '#5a5048', pants: '#3a3540' }, { head: 'bun', hair: '#2a2420', skin: 1, body: 'dress', cloth: '#6a5a4a' },
  { head: 'beard', hair: '#4a4038', skin: 3, body: 'tunic', cloth: '#4a4a3a', pants: '#2a2622' }, { head: 'long', hair: '#3a2a22', skin: 0, body: 'dress', cloth: '#5a4a5a' },
  { head: 'bald', hair: '#777', skin: 2, body: 'tunic', cloth: '#5a4a3a', pants: '#3a3430' }, { head: 'hat', hair: '#3a3028', skin: 1, body: 'tunic', cloth: '#4a5048', hat: '#6a5a3a', pants: '#2a2622' }];
const RL_THX = ['「恩人！那天要不是你……」', '「是你！我認得你。謝謝、謝謝。」', '「你救過我。這輩子記著。」'];

/* ---------- 屋子（挖進南崖，接在 map_guandao.js 的 DY_BLD 後面） ---------- */
const RL_BLD = [
  { id: 'dy_yahang', n: '牙行', x: 32, y: 67, w: 9, h: 7, wall: O.WALL_S, floor: G.WOOD, doors: [], wins: [] },
  { id: 'dy_jihun', n: '寄魂鋪', x: 32, y: 74, w: 8, h: 6, wall: O.WALL_S, floor: G.TAMP, doors: [], wins: [] }
];
for (const b of RL_BLD) { b.map = 'guandao'; BIDX[b.id] = BLD.length; BLD.push(b); DY_BLD.push(b); }
const RL_DESK = K(RL.YH.desk[0], RL.YH.desk[1]);
const inYH = (x, y) => x >= 32 && x <= 40 && y >= 67 && y <= 73;
const inJH = (x, y) => x >= 32 && x <= 39 && y >= 74 && y <= 79;
const inRefCamp = (x, y) => x >= 8 && x <= 12 && y >= 19 && y <= 28;
{ const b0 = MAPS.guandao.build;
  MAPS.guandao.build = function () {
    b0();
    const put = (x, y, o, v) => { OB[K(x, y)] = o; if (v !== undefined) OVAR[K(x, y)] = v; };
    put(...RL.YH.door, O.YHDOOR, 0); put(...RL.YH.step, O.JYSTEP); put(...RL.YH.desk, O.YDESK);
    for (let x = 35; x <= 39; x++) put(x, 68, O.YPLAQ, x % 2);
    for (const [x, y] of RL.YH.mats) put(x, y, O.MAT);
    put(34, 68, O.OLAMP);
    put(...RL.JH.step, O.JYSTEP); for (let x = 35; x <= 37; x++) put(x, 75, O.JYSHELF, x === 36 ? 1 : 0);
    put(38, 75, O.JYLAMP); put(33, 78, O.JYLAMP); put(...RL.JH.mat, O.MAT);
    put(9, 23, O.MAT);   // 難民棚多一張草蓆
    for (let i = LIGHTS.length - 1; i >= 0; i--) if (LIGHTS[i].rl) LIGHTS.splice(i, 1);
    LIGHTS.push({ x: 34, y: 68, r: 3.6, o: O.LAMP, rl: 1 }, { x: 38, y: 75, r: 2.8, o: O.JYLAMP, rl: 1 }, { x: 33, y: 78, r: 2.4, o: O.JYLAMP, rl: 1 });
    if (S) rlDoorSync();
  };
}
{ const wb0 = MAPS.wild.build; MAPS.wild.build = function () { wb0(); for (const [x, y] of RL.SHELTER) OB[K(x, y)] = O.MAT; }; }   // 灰窯救苦棚：窯神廟讓出一角，四張草蓆

/* ---------- 存檔 ---------- */
function rlX() {
  if (!S.renlu) S.renlu = {};
  const R = S.renlu, d0 = { seq: 0, ppl: [], o: null, pw: 50, hunt: 0, pages: 0, shut: -1, gone: -1, raid: null, raidDone: 0, dd: day(), desk: 0, amb: -1, watchN: -1, oseq: 0, paid: {} };
  for (const k in d0) if (R[k] === undefined) R[k] = d0[k];
  if (!R.ppl.length && !R.seeded) { R.seeded = 1; for (let i = 0; i < 4; i++) rlNew('camp', i); }
  return R;
}
const rlRec = (id) => S.renlu.ppl.find(r => r.id === id);
const rlRecOf = (e) => e && DEF[e.def] && DEF[e.def].rl === 'p' ? rlRec(+e.def.slice(4)) : null;
const rlOf = (id) => S.ents.find(e => e.def === id && !e.dead && !e.rlGone);
function rlNew(at, mat) {
  const R = S.renlu, id = ++R.seq, sex = rnd() < 0.5 ? 'm' : 'f';
  const r = { id, n: NPC_GEN.nameOf('rl_p' + id + '_' + (S.seed || 0) + '_' + R.ppl.length, 'drifter', sex), sex, look: Object.assign({}, pick(RL_LOOKS)), tp: pick(['timid', 'mild', 'quiet']), age: ri(18, 55), mat: mat === undefined ? null : mat, at };
  R.ppl.push(r); rlDef(r); return r;
}
function rlDef(r) {
  const id = 'rl_p' + r.id, m = r.mat !== null && r.mat !== undefined ? RL.CAMP[r.mat] : [10, 24];
  DEF[id] = { id, n: r.hood ? '蒙著頭的人' : r.n, role: r.hood ? '被押著的人' : '難民', job: 'drifter', temper: r.tp, lvl: 1, per: 3, look: r.look, pos: m, bed: m, sched: [[0, m[0], m[1], 2]], rl: 'p',
    lines: r.hood ? ['（麻袋底下傳來壓低的喘氣聲。）'] : ['「關外打仗，家沒了。」', '「棚裡每天都有人走，也有人來。」', '「聽說牙行在招人去關外做活，管吃管住。」', '「夜裡別往後巷去。」'] };
  AFF_GIFT[id] = GIFT_JOB.drifter;
}
// 讀檔：存檔裡的人先登記 DEF，再讀（loadState 裡會畫地圖、對人）
{ const l0 = loadState; loadState = function (o) {
  try {
    const str = typeof o === 'string' ? o : JSON.stringify(o), p = typeof o === 'string' ? JSON.parse(o) : o;
    // 已經走掉、名單上刪了的人，別張圖上可能還留著他的身影：先給個空殼 DEF，回到那張圖時 rlSync 會收掉
    for (const id of new Set(str.match(/rl_p\d+/g) || [])) if (!DEF[id]) rlDef({ id: +id.slice(4), n: '難民', look: { head: 'short', hair: '#333', skin: 1, body: 'tunic', cloth: '#5a4a3a' }, tp: 'quiet', mat: null });
    if (p && p.renlu && p.renlu.ppl) p.renlu.ppl.forEach(rlDef); o = p;
  } catch (e) { /* 讓 loadState 自己判 */ }
  const r = l0(o); if (r) { rlX(); rlSync(); } return r;
}; }

/* ---------- 固定的人：牙行領班、兩個打手、寄魂鋪老婦；端窩的破曉兵；夜裡堵人的打手 ---------- */
const THUG_LOOK = [{ head: 'short', hair: '#1a1a1a', skin: 2, body: 'tunic', cloth: '#2a2a2a', pants: '#1e1e22' }, { head: 'beard', hair: '#2a2622', skin: 3, body: 'tunic', cloth: '#33302a', pants: '#1e1e22' }];
Object.assign(DEF, {
  yh_ban: { id: 'yh_ban', n: '牙行領班', role: '牙行・九幽殿', job: 'trader', temper: 'quiet', lvl: 5, per: 5, look: { head: 'hat', hair: '#2a2622', skin: 1, body: 'robe', cloth: '#3a2a2a', trim: '#8a3a2a', hat: '#2a2420' }, pos: RL.YH.ban, sched: [[0, ...RL.YH.ban, 0]], rl: 'ban',
    lines: ['「關外有活幹，管吃管住，一個月還有餉。」', '「名字報上來，明天就有人帶你去。」', '「生面孔？牙行只跟熟人說話。」', '「看什麼？這裡是正經的牙行，替人找活路。」'] },
  yh_t1: { id: 'yh_t1', n: '牙行打手', role: '牙行・九幽殿', job: 'soldier', temper: 'hot', lvl: 6, per: 4, brave: 1, look: THUG_LOOK[0], pos: RL.YH.t[0], sched: [[0, ...RL.YH.t[0], 0]], rl: 'th', lines: ['「走開。」', '「這裡沒你的事。」'] },
  yh_t2: { id: 'yh_t2', n: '牙行打手', role: '牙行・九幽殿', job: 'soldier', temper: 'alert', lvl: 6, per: 5, brave: 1, look: THUG_LOOK[1], pos: RL.YH.t[1], sched: [[0, ...RL.YH.t[1], 0]], rl: 'th', lines: ['「看夠了沒？」', '「領班不在，改天。」'] },
  jh_po: { id: 'jh_po', n: '寄魂鋪的老婦', role: '寄魂鋪・九幽殿', job: 'herb', temper: 'quiet', lvl: 2, per: 6, look: { head: 'bun', hair: '#b8b0a8', skin: 1, body: 'dress', cloth: '#2a3a3a' }, pos: RL.JH.po, sched: [[0, ...RL.JH.po, 0]], rl: 'po',
    lines: ['「亡卒的牌子留在瓶裡，魂就不散。」', '「生人別碰燈。」', '「寄一個魂，三兩。等你有要寄的人再來。」', '「……你身上的味道，是活人的。」'] },
  yh_a1: { id: 'yh_a1', n: '九幽殿的打手', role: '來算帳的', job: 'soldier', temper: 'hot', lvl: 7, per: 5, brave: 1, look: THUG_LOOK[0], pos: [20, 50], sched: [[0, 20, 50, 0]], rl: 'amb', lines: ['「九幽殿的帳，該算了。」'] },
  yh_a2: { id: 'yh_a2', n: '九幽殿的打手', role: '來算帳的', job: 'soldier', temper: 'hot', lvl: 7, per: 5, brave: 1, look: THUG_LOOK[1], pos: [20, 50], sched: [[0, 20, 50, 0]], rl: 'amb', lines: ['「多管閒事的，就是你？」'] }
});
for (let i = 0; i < 4; i++) DEF['rd_' + i] = { id: 'rd_' + i, n: '破曉的兵', role: '破曉・端窩', job: 'soldier', temper: 'alert', lvl: 9, per: 5, brave: 1, look: { head: 'helmet', hair: '#333', body: 'armor', cloth: MIL_RED, skin: i % 4 }, pos: RL.RAIDAT[i], sched: [[0, ...RL.RAIDAT[i], 0]], rl: 'sd', lines: ['「後巷封了，誰也不准出。」', '「牙行的人一個都別放跑。」'] };
for (const id of ['yh_ban', 'yh_t1', 'yh_t2', 'jh_po', 'yh_a1', 'yh_a2', 'rd_0', 'rd_1', 'rd_2', 'rd_3']) AFF_GIFT[id] = GIFT_JOB[DEF[id].job] || GIFT_JOB.drifter;
ITEMS.ledger_page = { n: '帳頁', t: 'quest', v: 0, w: 0, ic: 'scroll', desc: '牙行帳本撕下的一頁：一排名字，一個買主，一個日子。交給鎮衙、關樓、破曉募兵處或鴉巢可以揭發。' };
Object.assign(DEED, { renlu_warn: { cls: 'good_light', base: 0.5 }, renlu_rescue: { cls: 'good_heavy' } });   // 舊版 rescue_sold 是重善
Object.assign(DEED_N, { renlu_warn: '提醒難民', renlu_rescue: '救下被押走的人', expose_trader: '揭發牙行' });

/* ---------- 時間與狀態 ---------- */
const rlDay0 = (d) => (d - 1) * 1440;
const rlShut = () => day() <= S.renlu.shut;
const rlAway = () => day() <= S.renlu.gone;   // 端窩之後：領班、打手被押走，屋裡空著
const rlForce = (k) => window.RL_FORCE && window.RL_FORCE[k] !== undefined ? window.RL_FORCE[k] : undefined;
const rlRoll = (k, p) => { const f = rlForce(k); return f !== undefined ? !!f : rnd() < p; };
const yhOpen = () => !rlShut() && !rlAway() && hour() >= 8 && hour() < 20;
const jhOpen = () => hour() >= 10 && hour() < 18;
const rlCampFree = (busy) => RL.CAMP.findIndex((m, i) => !S.renlu.ppl.some(r => r.mat === i && ['camp', 'lured', 'warned', 'free', 'taken', 'held'].includes(r.at)) && !(busy || []).includes(i));
function rlLog(t, c) { if (mapId() === 'guandao') log(t, c || 'bad'); }

// 每日（06:00 後第一步）：勢頭往 50 靠、傳聞、新來的難民、窗口到期、出單
function rlDaily() {
  const R = S.renlu, d = day(); R.dd = d;
  R.pw += R.pw > 50 ? -1 : R.pw < 50 ? 1 : 0;
  if (R.pw >= RL.RUMOR && S.npc) { const r = { d, kind: 'renlu', text: '聽說渡陰關的難民棚又少了人，夜裡有人被帶進後巷。', a: '渡陰關' }; S.npc.heard.push(r); if (S.npc.heard.length > 30) S.npc.heard.shift(); rlLog('難民棚又少了人。'); }
  const m = rlCampFree(); if (m >= 0 && R.lastIn !== d && (R.lastIn || 0) < d - 1) { R.lastIn = d; rlNew('camp', m); rlLog('難民棚來了一個新面孔，抱著鋪蓋在空草蓆上坐下。', 'sys'); }
  R.ppl = R.ppl.filter(r => !(r.at === 'held' && r.until < d) && !['gone', 'home'].includes(r.at));
  { const sh = R.ppl.filter(r => r.at === 'shelter'), n = sh.length - RL.SHELTER.length; if (n > 0) { const old = new Set(sh.slice(0, n)); R.ppl = R.ppl.filter(r => !old.has(r)); } }   // 收容處只有四個鋪位：早到的已經安頓走了，名單不留（不然一直長、站位也疊在一起）
  if (R.o && (R.o.st === 'done' || R.o.st === 'cut')) R.o = null;
  if (!R.o && !rlShut() && !rlAway() && !(R.raid && !R.raidDone) && rlRoll('order', RL.ORDER * R.pw / 50)) rlOrder();
}
function rlOrder() {
  const R = S.renlu, B = RL.BUY, ks = Object.keys(B), tot = ks.reduce((a, k) => a + B[k].w, 0);
  let x = rnd() * tot, buyer = rlForce('buyer') || ks.find(k => (x -= B[k].w) < 0) || 'bing';
  const n = rlForce('n') || ri(2, 4), pool = childPick(R.ppl.filter(r => r.at === 'camp'));   // 名單只挑成年人（child.js）
  const k = Math.min(pool.length, rlForce('k') || 1 + (rnd() < 0.4 ? 1 : 0)), ids = [];
  while (ids.length < k) { const r = pick(pool.filter(q => !ids.includes(q.id))); ids.push(r.id); }
  R.o = { id: ++R.oseq, buyer, n, ids, d: day(), st: 'gather', clue: 0, vis: [], cap: [] };
  R.pw = Math.min(100, R.pw + 1); R.desk++;
  return R.o;
}

/* ---------- 每一步（mapTick）：時刻到了推進一單、端窩、堵人；這張圖上的人對上存檔 ---------- */
function rlStep() {
  const R = rlX(), o = R.o, t = S.t;
  if (R.dd < day() && hour() >= 6) rlDaily();
  if (mapId() !== 'guandao') for (const r of R.ppl) { if (r.at === 'warned') r.at = 'shelter'; else if (r.at === 'lured') r.at = 'taken'; }   // 人不在關裡：走到一半的直接算到了
  if (o && o.st === 'gather' && t >= rlDay0(o.d) + 21 * 60) {   // 當晚：名單上還在棚裡的人起身走進牙行
    o.st = 'wait';
    for (const id of o.ids) { const r = rlRec(id); if (r && r.at === 'camp') r.at = mapId() === 'guandao' ? 'lured' : 'taken'; }
  }
  if (o && o.st === 'wait' && t >= rlDay0(o.d + 1) + 21 * 60) {   // 第二日黑夜：押送
    for (const id of o.ids) { const r = rlRec(id); if (r && r.at === 'lured') r.at = 'taken'; }
    o.cap = o.ids.filter(id => (rlRec(id) || {}).at === 'taken');
    while (o.cap.length < o.n) { const r = rlNew('taken'); o.cap.push(r.id); }
    for (const id of o.cap) { const r = rlRec(id); r.hood = 1; rlDef(r); }
    o.st = 'move'; o.t0 = t; o.go = 0;
  }
  if (o && o.st === 'move' && (mapId() !== 'guandao' ? t >= o.t0 + 90 : t >= o.t0 + 300)) rlHand(o);
  if (o && o.st === 'fight') rlFightCheck(o);
  rlRaidStep();
  if (t % 60 === 0) rlAmbush();
  rlSync();
}
{ const M0 = mapTick; mapTick = function (o) { M0(o); if (S && !S.over) rlStep(); }; }
{ const g0 = gotoMap; gotoMap = function (id, x, y) {
  if (mapId() === 'guandao' && S.renlu) {   // 跟著你的人自己走回難民棚；押送中的那一單照常交接（人不在場）
    for (const r of S.renlu.ppl) if (r.at === 'free') rlSettle(r, true);
    if (S.renlu.o && S.renlu.o.st === 'fight') { S.renlu.o.st = 'move'; S.renlu.o.t0 = S.t - 90; }
  }
  g0(id, x, y); if (S.renlu) rlSync();
}; }

function rlSpawn(id, x, y, o) { const e = mkNpc(DEF[id]); placeNear(e, x, y); Object.assign(e, o || {}); S.ents.push(e); return e; }
function rlSync() {
  const R = S.renlu; if (!R) return;
  const m = mapId(), o = R.o, mv = o && (o.st === 'move' || o.st === 'fight');
  // 這張圖上不該在的人收掉
  for (let i = S.ents.length - 1; i >= 0; i--) {
    const e = S.ents[i], d = DEF[e.def]; if (!d || !d.rl) continue;
    let keep = !e.rlGone;
    if (keep && d.rl === 'p') { const r = rlRecOf(e); keep = !!r && (m === 'guandao' ? ['camp', 'lured', 'warned', 'free', 'jy', 'jyw'].includes(r.at) || (r.at === 'taken' && mv && o.cap.includes(r.id)) : m === 'wild' && r.at === 'shelter'); }
    if (keep && (d.rl === 'ban' || d.rl === 'th')) keep = !rlAway() && !(e.dead && S.t - (e.deadT || 0) > 600);
    if (keep && d.rl === 'sd') keep = !!(R.raid && R.raid.st >= 1 && R.raid.st < 4);
    if (keep && d.rl === 'amb') keep = !(e.dead || (e.down && mdist(e, P) > 12) || (!isNight() && mdist(e, P) > 10));
    if (!keep) { if (HEAD && HEAD.e === e) headClose(); S.ents.splice(i, 1); }
  }
  if (m === 'wild') { R.ppl.filter(r => r.at === 'shelter').forEach((r, i) => { if (!rlOf('rl_p' + r.id)) { const p = RL.SHELTER[i % RL.SHELTER.length]; Object.assign(DEF['rl_p' + r.id], { pos: p, bed: p, sched: [[0, p[0], p[1], 2]] }); rlSpawn('rl_p' + r.id, p[0], p[1]); } }); return; }
  if (m !== 'guandao') return;
  if (!S.cont[RL_DESK]) S.cont[RL_DESK] = { items: [{ id: 'ledger_page', n: 1 }], lock: 2, lock0: 2, z: BIDX.dy_yahang, free: 0, holy: 0, evid: 0 };
  if (R.desk > 0) { const c = S.cont[RL_DESK], f = c.items.find(x => x.id === 'ledger_page'); if (f) f.n = Math.min(3, f.n + R.desk); else c.items.push({ id: 'ledger_page', n: Math.min(3, R.desk) }); R.desk = 0; }
  for (const r of R.ppl) if (['camp', 'lured', 'warned', 'free'].includes(r.at) && !rlOf('rl_p' + r.id)) { if (r.at === 'lured' || r.at === 'warned') continue; const p = RL.CAMP[r.mat] || [10, 24]; rlSpawn('rl_p' + r.id, p[0], p[1]); }
  if (!rlAway()) {
    if (!S.ents.some(e => e.def === 'yh_ban' && !e.rlGone)) rlSpawn('yh_ban', ...RL.YH.ban);
    for (let i = 0; i < 2; i++) if (!S.ents.some(e => e.def === 'yh_t' + (i + 1) && !e.rlGone)) rlSpawn('yh_t' + (i + 1), ...RL.YH.t[i]);
  }
  if (!rlOf('jh_po')) rlSpawn('jh_po', ...RL.JH.po);
  if (mv && o.st === 'move') {   // 押送：打手帶頭與殿後，中間是蒙頭的人，一條繩牽著
    const t1 = rlOf('yh_t1'), t2 = rlOf('yh_t2');
    if (!o.go && t1 && t2 && !t1.down && !t2.down) {
      o.go = 1; const F = RL.YH.front;
      rlHop(t1, F[0], F[1], true); let prev = t1; const chain = [t1.id];
      for (const id of o.cap) { let e = rlOf('rl_p' + id); if (!e) e = rlSpawn('rl_p' + id, F[0], F[1] - 1); e.hood = 1; e.rope = prev.id; e.st = 'n'; chain.push(e.id); prev = e; }
      rlHop(t2, F[0], F[1] - 1, true); chain.push(t2.id); o.chain = chain;
      if (mdist(P, { x: F[0], y: F[1] }) <= 12) log('牙行的門開了。兩個打手牽著一排蒙著頭的人走出來，繩子一個連一個。', 'bad');
    }
  }
  if (R.raid && R.raid.st >= 1 && R.raid.st < 4) for (let i = 0; i < 4; i++) if (!S.ents.some(e => e.def === 'rd_' + i)) { if (R.raid.st >= 2 && i < 2) continue; rlSpawn('rd_' + i, ...RL.RAIDAT[i]); }
  rlDoorSync();
}
function rlDoorSync() {
  if (CUR_MAP !== 'guandao') return;
  const k = K(...RL.YH.door), R = S.renlu, v = rlShut() ? 2 : (yhOpen() || (R && R.raid && R.raid.st >= 1 && R.raid.st < 4)) ? 1 : 0;
  if (OB[k] !== O.YHDOOR) OB[k] = O.YHDOOR; OVAR[k] = v;
}
// 換位置：不走路直接到那一格（進出崖裡的屋子；擋住了就找旁邊空的）
function rlHop(e, x, y, near) {
  if (near) { const c = [[x, y], ...DIRS.map(([dx, dy]) => [x + dx, y + dy])].find(([a, b]) => passable(a, b, e) && !entAt(a, b) && !(P.x === a && P.y === b)); if (!c) return false; e.x = c[0]; e.y = c[1]; }
  else { if (entAt(x, y) || (P.x === x && P.y === y)) return false; e.x = x; e.y = y; }
  e._path = null; UI.anim(e, e.x, e.y); return true;
}
// 走去一格；牙行在崖裡：從屋裡出來先走到石階，從外面進去先走到門口
function rlGo(e, x, y) {
  const a = inYH(e.x, e.y), b = inYH(x, y), Y = RL.YH;
  if (a && !b) { if (e.x === Y.in[0] && e.y === Y.in[1]) rlHop(e, ...Y.front, true); else stepTo(e, ...Y.in); return false; }
  if (!a && b) { if (e.x === Y.front[0] && e.y === Y.front[1]) rlHop(e, ...Y.in, true); else stepTo(e, ...Y.front); return false; }
  if (e.x === x && e.y === y) return true;
  stepTo(e, x, y); return false;
}

/* ---------- 人怎麼動（包在 npcTurn 外面；打起來、倒下、逃跑照原本的） ---------- */
{ const NT0 = npcTurn; npcTurn = function (e) { const d = DEF[e.def]; if (!d || !d.rl || e.st === 'h' || e.st === 'f' || e.down || e.follow || e.rlGone) return NT0(e); rlTurn(e, d); }; }
const sleepH = () => hour() >= 22 || hour() < 6;
function rlBed(e, x, y) { e._bed = K(x, y); if (rlGo(e, x, y)) e.st = 's'; else if (e.st === 's') e.st = 'n'; }
function rlTurn(e, d) {
  const R = S.renlu; if (!R || P._away) return;
  const o = R.o, h = hour();
  if (d.rl === 'p') return rlPTurn(e, rlRecOf(e), o);
  if (d.rl === 'po') { if (sleepH()) return rlBed(e, ...RL.JH.mat); e.st = 'n'; rlGo(e, ...RL.JH.po); return; }
  if (d.rl === 'amb') { if (isNight()) { e.st = 'h'; e.anger = 200; } else e.rlGone = 1; return; }
  if (d.rl === 'sd') {
    const i = +e.def.slice(3); if (R.raid && R.raid.st >= 2 && i < 2 && !inYH(e.x, e.y)) { if (mdist(e, { x: RL.YH.front[0], y: RL.YH.front[1] }) <= 1) { if (rlHop(e, 35, 69, true)) e.st = 'n'; } else stepTo(e, ...RL.YH.front); }
    return;
  }
  if (d.rl === 'ban') {
    const tg = o && o.st === 'gather' && h >= 9 && h < 17 && o.ids.map(id => rlOf('rl_p' + id)).filter(x => x && rlRecOf(x).at === 'camp');
    if (tg && tg.length) {   // 白天蹲到名單上的人旁邊說話
      const p = tg[Math.min(tg.length - 1, Math.floor((h - 9) / (8 / tg.length)))];
      if (mdist(e, p) === 1) { const r = rlRecOf(p); if (!o.vis.includes(r.id)) o.vis.push(r.id); e.fx = p.x < e.x ? -1 : 1; if (S.t % 30 === 0 && mdist(e, P) <= 10) { say(e, pick(DEF.yh_ban.lines.slice(0, 2))); } return; }
      const sp = DIRS.map(([dx, dy]) => [p.x + dx, p.y + dy]).filter(([x, y]) => passable(x, y, e) && !entAt(x, y) && OB[K(x, y)] !== O.MAT).sort((a, b) => mdist({ x: a[0], y: a[1] }, e) - mdist({ x: b[0], y: b[1] }, e))[0];
      if (sp) rlGo(e, sp[0], sp[1]); return;
    }
    if (sleepH()) return rlBed(e, ...RL.YH.mats[0]);
    e.st = 'n'; rlGo(e, ...RL.YH.ban); return;
  }
  if (d.rl === 'th') {
    const i = e.def === 'yh_t1' ? 0 : 1;
    if (o && o.st === 'move' && o.go && o.chain) return rlChain(e, o);
    if (sleepH()) return rlBed(e, ...RL.YH.mats[i + 1]);
    e.st = 'n';
    if (S.t >= 720 + rlDay0(day()) && S.t < 810 + rlDay0(day())) return void rlGo(e, ...RL.YH.eat[i]);   // 12:00–13:30 去關下酒肆吃飯
    rlGo(e, ...RL.YH.t[i]);
  }
}
function rlPTurn(e, r, o) {
  if (!r) return;
  if ((r.at === 'lured' || r.at === 'warned') && e._path && e._path.length) {   // 夜裡棚子裡睡著的人擋路就跨過去
    const nk = e._path[e._path.length - 1], q = entAt(nk % MW, (nk / MW) | 0);
    if (q && q.st === 's' && q.k !== 'mon' && mdist(q, e) === 1) { swapEnt(e, q); e._path.pop(); return; }
  }
  if (r.at === 'lured') { if (rlGo(e, ...RL.YH.front) || (e.x === RL.YH.front[0] && e.y === RL.YH.front[1])) { r.at = 'taken'; e.rlGone = 1; } return; }
  if (r.at === 'warned') { if (mdist(e, { x: RL.GATE[0], y: RL.GATE[1] }) <= 1) { r.at = 'shelter'; e.rlGone = 1; } else stepTo(e, ...RL.GATE); return; }
  if (r.at === 'taken') return o && o.chain ? rlChain(e, o) : undefined;
  if (r.at === 'free') { if (inRefCamp(e.x, e.y) || (inRefCamp(P.x, P.y) && mdist(e, P) <= 4)) return rlSettle(r); if (mdist(e, P) > 1) stepTo(e, P.x, P.y); return; }
  rlThank(e, r);
  if (r.at === 'shelter') return;
  const m = RL.CAMP[r.mat] || [10, 24];
  if (o && o.st === 'gather' && o.ids.includes(r.id) && S.ents.some(b => b.def === 'yh_ban' && mdist(b, e) === 1)) return;   // 領班在旁邊說話：他坐著聽
  if (sleepH()) return rlBed(e, m[0], m[1]);
  if (e.st === 's') e.st = 'n';
  if (mdist(e, { x: m[0], y: m[1] }) > 2) stepTo(e, m[0], m[1]); else if (rnd() < 0.15) wander(e, m[0], m[1], 2);
}
function rlThank(e, r) {
  if (!(r.thx >= day()) || r.thxD === day() || mdist(e, P) > 4 || !los(e.x, e.y, P.x, P.y)) return;
  r.thxD = day(); say(e, pick(RL_THX)); UI.emote(e, '♥');
}
// 押送的隊伍：帶頭的打手往買主走（後面跟不上就等）；其餘的跟著前一個人
function rlChain(e, o) {
  const i = o.chain.indexOf(e.id); if (i < 0) return;
  if (i === 0) {
    const nx = S.ents.find(x => x.id === o.chain[1]); if (nx && mdist(nx, e) > 2) return;
    const to = RL.BUY[o.buyer].to; if (mdist(e, { x: to[0], y: to[1] }) <= 1) return rlHand(o);
    stepTo(e, to[0], to[1]); return;
  }
  const pv = S.ents.find(x => x.id === o.chain[i - 1] && !x.dead); if (pv && mdist(pv, e) > 1) stepTo(e, pv.x, pv.y);
}
// 交接：人交出去，之後的事不描寫；在窗口裡（白虎軍 30 日、換骨樓 7 日、拜裂教 3 日）端窩時放得回來
function rlHand(o) {
  const R = S.renlu, B = RL.BUY[o.buyer];
  for (const id of o.cap) { const r = rlRec(id); if (r && r.at === 'taken') { r.at = 'held'; r.until = day() + B.win; r.by = o.buyer; } const e = rlOf('rl_p' + id); if (e) e.rlGone = 1; }
  o.st = 'done'; o.chain = null;
  const t1 = rlOf('yh_t1'); if (mapId() === 'guandao' && t1 && mdist(t1, P) <= 10) log(`押送的人到了${B.at}。門開了又關上。`, 'bad');
}

/* ---------- 攔截（打手頭上的按鈕）、救下、回到難民棚 ---------- */
const rlPrice = (o) => Math.round(RL.BUY[o.buyer].P * o.cap.length * RL.RANSOM);
const rlTalkP = () => window.RL_FORCE && RL_FORCE.talk !== undefined ? (RL_FORCE.talk ? 1 : 0) : clamp(talkP(0, false) - 0.1, 0.05, 0.9);
function rlCost() { const R = S.renlu; R.hunt = clamp(R.hunt + RL.HUNT, 0, 100); R.pw = clamp(R.pw + RL.CUT_PW, 0, 100); log('九幽殿記下了你。', 'bad'); }
function rlFight(o) {
  o.st = 'fight';
  const ts = ['yh_t1', 'yh_t2'].map(rlOf).filter(Boolean);
  ts.forEach((t, i) => { t.st = 'h'; t.anger = 300; t._path = null; if (!i) t.inv.push({ id: 'ledger_page', n: 1 }); UI.emote(t, i ? '「找死！」' : '「上！」'); });
  for (const id of o.cap) { const e = rlOf('rl_p' + id); if (e) e.rope = null; }
  rlCost(); log('打手扔下繩子撲了上來。打倒他們，人就救下了。（打手懷裡鼓鼓的，像是揣著什麼紙。）', 'bad'); UI.stopAuto();
}
function rlFightCheck(o) {
  const ts = ['yh_t1', 'yh_t2'].map(id => S.ents.find(e => e.def === id && !e.rlGone));
  if (ts.every(t => !t || t.dead || t.down)) return rlFree(o, 'fight');
  if (ts.every(t => !t || t.dead || t.down || t.st !== 'h')) { o.st = 'move'; o.go = 1; }   // 你跑遠了、他們消了氣：繼續押
}
function rlFree(o, how) {
  o.st = 'cut';
  for (const id of o.cap) {
    const r = rlRec(id); if (!r || r.at !== 'taken') continue;
    r.at = 'free'; r.hood = 0; r.rw = o.id; rlDef(r);
    const e = rlOf('rl_p' + id); if (e) { e.hood = 0; e.rope = null; e._path = null; }
  }
  if (how !== 'fight') for (const id of ['yh_t1', 'yh_t2']) { const t = rlOf(id); if (t) t._path = null; }
  const first = rlOf('rl_p' + o.cap[0]); if (first) say(first, '「……謝謝、謝謝你！」');
  log(`${o.cap.map(id => (rlRec(id) || {}).n).filter(Boolean).join('、')}扯下頭上的麻袋。帶他們回難民棚吧。`, 'good');
}
// 回到難民棚：有空草蓆就住下，沒有就回家；破曉賞銀與聲望、渡陰關好感、親屬謝禮、十日內見你會道謝
function rlSettle(r, away) {
  const R = S.renlu, busy = R.ppl.filter(q => q !== r && ['camp', 'lured', 'warned', 'free', 'taken', 'held'].includes(q.at)).map(q => q.mat);
  const ok = r.mat !== null && r.mat !== undefined && !busy.includes(r.mat), m = ok ? r.mat : rlCampFree(busy);
  r.at = m >= 0 ? 'camp' : 'home'; r.mat = m >= 0 ? m : null; r.thx = day() + RL.THX; rlDef(r);
  const e = rlOf('rl_p' + r.id); if (e) { if (r.at === 'home') e.rlGone = 1; else { DEF[e.def].pos = RL.CAMP[m]; } }
  log(`${r.n}${away ? '自己摸回了' : '回到了'}${r.at === 'camp' ? '難民棚' : '家'}。`, 'good');
  if (r.rw !== undefined) rlReward(r);
}
function rlReward(r) {
  const R = S.renlu, W = RL.REWARD, k = r.rw; delete r.rw;
  P.gold += W.silver; log(`破曉的人聽說救回了${r.n}，送來賞銀 ${W.silver} 兩。`, 'good');
  R.paid[k] = (R.paid[k] || 0) + 1; if (R.paid[k] <= W.repMax) facRep('dawn', W.rep, '救回被押走的人');
  if (R.paid[k] === 1) lawDeed('renlu_rescue', true);
  favorAdd(W.favor, 'renlu_rescue', 'duyin');
  if (rnd() < W.kinP) {
    if (rnd() < W.kinItem) { const it = pick(W.items.filter(i => ITEMS[i])); addItem(it, 1); log(`${r.n}的家人塞給你一包${ITEMS[it].n}。`, 'good'); }
    else { const n = ri(W.kin[0], W.kin[1]); P.gold += n; log(`${r.n}的家人塞給你 ${n} 兩，說什麼也要你收下。`, 'good'); }
  }
}

/* ---------- 頭上的按鈕 ---------- */
Object.assign(HB, { rl_ask: ['ui_rumor', '打聽'], rl_warn: ['ui_talk', '提醒'], rl_fight: ['a_attack', '打'], rl_pay: ['ui_coin', '贖'], rl_talk: ['ui_talk', '說服'], rl_tail: ['ui_explore', '跟到底'], rl_page: ['scroll', '帳頁'], rl_join: ['w_blade', '跟進去'] });
const RL_ASK_AT = ['np_ge', 'np_zhang', 'np_refugee'];
const RL_PAGE_AT = YAMEN.concat(['yc_crow', 'np_han']);
{ const to0 = talkOpts; talkOpts = function (e, sub, atk) {
  const out = to0(e, sub, atk); if (sub || e.k !== 'npc' || e.st === 's' || !S.renlu) return out;
  const R = S.renlu, o = R.o, r = rlRecOf(e), add = [];
  if (RL_ASK_AT.includes(e.def) || (r && r.at === 'camp')) add.push({ act: 'rl_ask', label: '打聽人路', extra: `${RL.ASK} 兩・半小時`, dis: P.gold < RL.ASK });
  if (r && r.at === 'camp' && o && o.st === 'gather' && o.ids.includes(r.id) && (o.clue || o.vis.includes(r.id))) add.push({ act: 'rl_warn', label: '提醒他', extra: '叫他去灰窯救苦棚躲幾天・輕善' });
  if ((e.def === 'yh_t1' || e.def === 'yh_t2') && o && o.st === 'move') {
    const p = rlPrice(o);
    add.push({ act: 'rl_fight', label: '打', extra: '押送的打手 ×2', cls: 'danger' }, { act: 'rl_pay', label: '贖', extra: `${p} 兩・押手收錢放人`, dis: P.gold < p });
    if (o.buyer === 'bing' && !o.talked) add.push({ act: 'rl_talk', label: '說服', extra: `押手怕破曉・成功率 ${Math.round(rlTalkP() * 100)}%` });
    add.push({ act: 'rl_tail', label: '跟到底', extra: '不出手，看清買主・帳頁 +2' });
  }
  if (RL_PAGE_AT.includes(e.def) && countItem('ledger_page')) add.push({ act: 'rl_page', label: '交出帳頁', extra: `揭發牙行・每張 ${RL.EXPOSE.silver} 兩・中善` });
  if (/^rd_/.test(e.def) && R.raid && R.raid.st >= 1 && R.raid.st < 3 && !R.raid.me) add.push({ act: 'rl_join', label: '跟著進去', extra: '隨破曉破門' });
  if (add.length) { const i = out.findIndex(x => x.act === 'gift' || x.act === 'crime'); out.splice(i < 0 ? out.length : i, 0, ...add); }
  return out;
}; }
const RL_ON = {
  rl_ask(e) {
    if (P.gold < RL.ASK) { this.line = '「打聽也要錢的。」'; return; }
    actRing(30, '打聽', () => {
      passTime(30, { safe: 1 }); if (S.over) return; P.gold -= RL.ASK;
      const o = S.renlu.o, live = o && ['gather', 'wait', 'move'].includes(o.st);
      if (live) o.clue = Math.max(o.clue, 1);
      const t = !live ? '「最近沒聽說牙行有單。」' : o.st === 'move' ? '「今晚就走——你沒看見打手已經出門了？」'
        : `「牙行在湊人，第 ${o.d + 1} 天夜裡要走一趟。${o.st === 'gather' ? '看領班這兩天跟誰蹲在一塊兒就知道了。' : ''}」`;
      log(`${eName(e)}壓低聲音（${RL.ASK} 兩）：${t}`, live ? 'good' : ''); say(e, t);
    });
  },
  rl_warn(e) {
    const r = rlRecOf(e), o = S.renlu.o; if (!r || !o) return;
    r.at = 'warned'; r.thx = day() + RL.THX; o.ids = o.ids.filter(id => id !== r.id); e._path = null;
    lawDeed('renlu_warn', true); this.line = '「……真的？那我、我今晚就走。灰窯的救苦棚是吧？」';
    log(`${r.n}聽了，收拾起鋪蓋往東門走，要去灰窯的救苦棚躲幾天。`, 'good'); headClose();
  },
  rl_fight() { headClose(); rlFight(S.renlu.o); },
  rl_pay() {
    const o = S.renlu.o, p = rlPrice(o); if (P.gold < p) { this.line = '「錢不夠就別擋路。」'; return; }
    P.gold -= p; rlCost(); this.line = '「（掂了掂錢袋）……算你狠。人你帶走。」'; rlFree(o, 'pay');
  },
  rl_talk() {
    const o = S.renlu.o; o.talked = 1;
    if (rnd() < rlTalkP()) { rlCost(); this.line = '「破曉的人？……媽的，算我倒楣。」'; rlFree(o, 'talk'); }
    else this.line = '押手啐了一口：「少管閒事。」';
  },
  rl_tail() {
    const o = S.renlu.o; headClose();
    actRing(60, '跟到底', () => { passTime(60, { safe: 1 }); if (S.over || !S.renlu.o || S.renlu.o !== o || o.st !== 'move') return; rlHand(o); addItem('ledger_page', 2); log(`你遠遠跟著，看清了交接的地方：買主是${RL.BUY[o.buyer].n}。你順手從打手掉下的帳本撕了兩頁。人沒有救。`, 'crime'); });
  },
  rl_page(e) {
    const R = S.renlu, n = countItem('ledger_page'); if (!n) return;
    takeItems('ledger_page', n);
    for (let i = 0; i < n; i++) {
      R.pages++; P.gold += RL.EXPOSE.silver; R.pw = clamp(R.pw + RL.EXPOSE.pw, 0, 100); favorAdd(RL.EXPOSE.favor, 'renlu_expose', 'duyin'); lawDeed('expose_trader', true);
      if (R.pages === 3) { R.shut = day() + RL.EXPOSE.shut; if (R.o && ['gather', 'wait'].includes(R.o.st)) { for (const id of R.o.ids) { const r = rlRec(id); if (r && r.at !== 'camp' && r.at !== 'shelter') r.at = 'camp'; } R.o.st = 'cut'; } log(`牙行被揭發：官府貼了告示，牙行閉門 ${RL.EXPOSE.shut} 日，門上貼了封條。`, 'good'); }
      if (R.pages >= RL.EXPOSE.raid && !R.raidDone && !R.raid) { R.raid = { d: day() + (hour() >= 20 ? 1 : 0), st: 0 }; log(`「帳頁夠了。${hour() >= 20 ? '明晚' : '今晚'}破曉要端牙行——後巷兩頭會有人堵著。想去的話，入夜到後巷找他們。」`, 'good'); }
    }
    this.line = `帳頁遞了上去。看的人翻了兩下，臉色變了：「……這是人命。」（得銀 ${RL.EXPOSE.silver * n} 兩）`;
    rlDoorSync();
  },
  rl_join() { headClose(); rlJoin(); }
};
{ const ip0 = interactPanel; interactPanel = function (e, line) {
  ip0(e, line);
  if (!HEAD || HEAD.e !== e || !HEAD.on) return;
  for (const k in RL_ON) HEAD.on[k] = function () { RL_ON[k].call(this, e); };
  const r = rlRecOf(e); if (r && r.thx >= day() && !line) HEAD.line = pick(RL_THX);
}; }

/* ---------- 物件：牙行的門、寄魂鋪的門、石階、帳桌 ---------- */
function rlEnter(at) { const c = [[at[0], at[1]], ...DIRS.map(([dx, dy]) => [at[0] + dx, at[1] + dy])].find(([x, y]) => passable(x, y) && !entAt(x, y)); if (!c) return log('門裡有人擋著。'); P.x = c[0]; P.y = c[1]; P._path = null; log('你推開門，順著石階往下走。'); endTurn(); }
Object.assign(ODEF[O.YHDOOR], {
  use() {
    const R = rlX();
    if (R.raid && R.raid.st >= 1 && R.raid.st < 4) return R.raid.me ? rlEnter(RL.YH.in) : rlJoin();
    if (rlShut()) return UI.info('牙行的門', `門上交叉貼著兩條封條，蓋著鎮衙的紅印：「牙行涉案，閉門待查。」（還要 ${R.shut - day() + 1} 天）`);
    if (yhOpen()) return rlEnter(RL.YH.in);
    if (rlAway()) return UI.info('牙行的門', '門板上的閂被劈斷了，屋裡空著。破曉的人押走了牙行的人。');
    if (!isNight()) return UI.info('牙行的門', '門閂著。牙行八點開門，二十點關門。');
    if (R.watchN === nightOf(S.t)) return UI.info('牙行的門', '你今晚已經在這裡守過了。');
    UI.choice('牙行的門', '門閂著，門縫裡沒有光。崖腳下的暗處守得住人。', [['盯梢（守 3 小時）', () => rlWatch()]]);
  },
  hint() {
    const R = S.renlu || {};
    if (R.raid && R.raid.st >= 1 && R.raid.st < 4) return { how: '撞上去', act: '跟著破曉進去', t: '', st: '破曉在端窩', off: false };
    if (rlShut()) return { how: '撞上去', act: '看', t: '', st: '貼著封條', off: true };
    if (yhOpen()) return { how: '撞上去', act: '進牙行', t: '', st: '08:00–20:00', off: false };
    return { how: '撞上去', act: isNight() ? '盯梢' : '敲門', t: isNight() ? '3 小時' : '', st: '門閂著', off: !isNight() };
  }
});
{ const u0 = ODEF[O.GDOOR].use, h0 = ODEF[O.GDOOR].hint;
  ODEF[O.GDOOR].use = function (x, y) { if (x === RL.JH.door[0] && P.y < y && jhOpen()) return rlEnter(RL.JH.in); return u0.call(this, x, y); };
  ODEF[O.GDOOR].hint = function (k, x) { if (x === RL.JH.door[0] && jhOpen()) return { how: '撞上去', act: '進寄魂鋪', t: '', st: '10:00–18:00', off: false }; return h0.call(this, k, x); };   // 關著的時候照原本寫「鎖著」，開門時間寫在門上的黃紙（GDOORS）
}
GDOORS[26][1] = '門閂著。門上釘著一張黃紙，寫著「寄魂」兩個字。十點到十八點才開。';
Object.assign(ODEF[O.JYSTEP], {
  use(x, y) { const F = inJH(x, y) ? RL.JH.front : RL.YH.front; if (entAt(...F)) return log('門外有人擋著。'); P.x = F[0]; P.y = F[1]; P._path = null; log('你順著石階上去，推門回到後巷。'); endTurn(); },
  hint() { return { how: '撞上去', act: '上石階回後巷', t: '', st: '', off: false }; }
});
Object.assign(ODEF[O.YDESK], {
  use(x, y, k) { const c = S.cont[k]; if (!c) return log('抽屜是空的。'); if (c.lock > 0) UI.lockPrompt('cont', k, c.lock); else UI.container(k); },
  hint(k) { const c = S.cont[k]; return { how: '撞上去', act: '翻抽屜', t: '', st: [c && c.lock > 0 ? `上鎖（撬鎖 ${c.lock}）` : '', '牙行的東西，拿了算偷'].filter(Boolean).join('，'), off: false }; }
});
for (const id of [O.YPLAQ, O.JYSHELF, O.JYLAMP]) Object.assign(ODEF[id], { use() { UI.info(ODEF[id].n, ODEF[id].t); }, hint() { return { how: '撞上去', act: '看', t: '', st: '', off: false }; } });

/* ---------- 盯梢（牙行門外守 3 小時；舊版 9.2：0.4 + 0.02×（身法−10）+ 0.004×閃躲，15% 被發現） ---------- */
const rlWatchP = () => { const W = RL.WATCH; return clamp(W.a + W.kShen * (attrVal('shen') - 10) + W.kShan * profLv('shan'), W.lo, W.hi); };
function rlWatch() {
  const R = S.renlu; R.watchN = nightOf(S.t);
  actRing(180, '盯梢', () => {
    passTime(180, { safe: 1 }); if (S.over || S.arrest) return;
    const o = R.o, live = o && ['gather', 'wait', 'move'].includes(o.st);
    if (rlRoll('spot', RL.WATCH.spot)) { log('門裡伸出一隻手揪住你的衣領——牙行的打手發現你了！', 'bad'); rlAmbSpawn(RL.YH.front); return; }
    if (!rlRoll('watch', rlWatchP())) return log('守了半夜，什麼也沒看清。');
    if (!live) return log('守了半夜，牙行今晚沒有動靜。');
    o.clue = 2;
    const nm = o.ids.map(id => (rlRec(id) || {}).n).filter(Boolean).join('、') || '幾個生面孔';
    log(`你看清了：領班在燈下翻帳，名冊上是${nm}。買主寫著「${RL.BUY[o.buyer].n}」，第 ${o.d + 1} 天夜裡押去${RL.BUY[o.buyer].at}。`, 'good');
  }, { crime: 0 });
}

/* ---------- 夜裡在關城被堵（九幽殿記仇） ---------- */
function rlAmbSpawn(at) {
  for (const id of ['yh_a1', 'yh_a2']) { const old = S.ents.find(e => e.def === id); if (old) old.rlGone = 1; const e = mkNpc(DEF[id]); placeNear(e, at[0], at[1]); e.st = 'h'; e.anger = 200; S.ents.push(e); UI.emote(e, DEF[id].lines[0].slice(1, -1)); }
  UI.stopAuto();
}
function rlAmbush() {
  const R = S.renlu; if (mapId() !== 'guandao' || !isNight() || !inTown(P.x, P.y) || R.hunt < RL.HUNT || R.amb === nightOf(S.t) || inYH(P.x, P.y)) return;
  if (!rlRoll('amb', R.hunt / 200)) return;
  R.amb = nightOf(S.t);
  const sp = [[3, 0], [-3, 0], [0, 3], [0, -3], [4, 1], [-4, -1]].map(([dx, dy]) => [P.x + dx, P.y + dy]).find(([x, y]) => inb(x, y) && passable(x, y) && !entAt(x, y));
  if (!sp) return;
  log('黑暗裡閃出兩個人，堵住了你的去路：「九幽殿的帳，該算了。」', 'bad'); rlAmbSpawn(sp);
}

/* ---------- 端窩：帳頁五張，那天夜裡破曉的兵堵住後巷兩頭，23:00 破門；你可以跟進去 ---------- */
function rlRaidStep() {
  const R = S.renlu, A = R.raid; if (!A || R.raidDone) return;
  const t0 = rlDay0(A.d) + 21 * 60;
  if (A.st === 0 && S.t >= t0) {
    A.st = 1; if (typeof dyS === 'function') dyS().rn = nightOf(S.t);   // 這一夜鬼市不開（duyin.js gmOpen 看 rn）
    if (mapId() === 'guandao') log('破曉的兵舉著火把堵住了後巷兩頭：今晚端牙行。', 'sys');
  }
  if (A.st === 1 && S.t >= t0 + 120) { A.st = 2; if (mapId() === 'guandao' && inTown(P.x, P.y)) log('後巷裡一聲吆喝，破曉的兵撞開了牙行的門。', 'sys'); }
  if (A.st === 2 && !A.me && S.t >= t0 + 150) rlRaidEnd(false);
  if (A.st >= 1 && A.st < 4 && A.me) { const left = ['yh_ban', 'yh_t1', 'yh_t2'].map(rlOf).filter(e => e && !e.down && e.st === 'h'); if (!left.length) rlRaidEnd(true); }
  if (A.st >= 1 && A.st < 4 && S.t >= t0 + 360) rlRaidEnd(false);
}
function rlJoin() {
  const R = S.renlu, A = R.raid; if (!A || A.me || A.st >= 3) return;
  A.me = 1; rlSync();
  P.x = RL.YH.in[0]; P.y = RL.YH.in[1]; P._path = null; unstick();
  for (const i of [0, 1]) { const s = rlOf('rd_' + i); if (s) rlHop(s, 34 + i, 69, true); }
  for (const id of ['yh_ban', 'yh_t1', 'yh_t2']) { const e = rlOf(id); if (!e) continue; if (!inYH(e.x, e.y)) rlHop(e, 37, 70, true); e.st = 'h'; e.anger = 300; e.down = null; e._path = null; }
  log('你跟著破曉的兵衝下石階。領班從帳桌後頭跳起來，兩個打手抄起了棍子！', 'bad'); UI.stopAuto(); UI.refresh();
}
function rlRaidEnd(me) {
  const R = S.renlu, A = R.raid; A.st = 4; R.raidDone = 1; R.raid = null;
  R.shut = day() + RL.RAID.shut; R.gone = R.shut; R.pw = RL.RAID.pw;
  if (R.o) { R.o.st = 'cut'; R.o.chain = null; }
  const back = R.ppl.filter(r => r.at === 'held' || r.at === 'taken');
  for (const r of back) { r.at = 'free'; r.hood = 0; if (me) r.rw = 'raid'; rlSettle(r, true); }
  for (const e of S.ents) if (['yh_ban', 'yh_t1', 'yh_t2'].includes(e.def) || /^rd_/.test(e.def)) e.rlGone = 1;
  if (me) { P.gold += RL.RAID.silver; facRep('dawn', RL.RAID.rep, '端了牙行'); favorAdd(RL.RAID.favor, 'renlu_raid', 'duyin'); lawDeed('renlu_rescue', true); log(`牙行被端了。破曉的人押走了領班和打手${back.length ? `，關在別處的 ${back.length} 個人也放了回來` : ''}。得銀 ${RL.RAID.silver} 兩。`, 'good'); }
  else rlLog(`破曉的人端了牙行，押走了領班和打手${back.length ? `，放回 ${back.length} 個人` : ''}。`, 'sys');
  rlSync();
}

/* ---------- 說明頁 ---------- */
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0();
  p.push(['人路', kv([
    ['是什麼', '九幽殿的牙行在渡陰關後巷崖下（巷子東頭那扇掛小紅燈籠的門）。領班白天到關內難民棚找人搭話，被說動的人當晚就不見了，棚裡空出一張草蓆；隔天夜裡兩個打手牽著一排蒙頭的人出門，往買主那裡送'],
    ['打聽、盯梢', `老葛、驛站茶攤、難民棚的人都能打聽（${RL.ASK} 兩、半小時）：知道下一趟哪一夜走。夜裡在牙行門外守 3 小時能看清名冊和買主，被發現打手會出來`],
    ['提醒', '領班跟誰蹲在一塊兒，就是名冊上的人。去提醒他，他會收拾鋪蓋出東門，去灰窯窯神廟的救苦棚躲著'],
    ['攔截', '押送那一夜，撞帶頭的打手：打（打倒兩個）、贖（契價 × 人數 × 1.2）、說服（只有送白虎軍的那單）、跟到底（不救人，看清買主，帳頁 +2）'],
    ['救人', `救下的人跟著你走回難民棚：每人破曉賞銀 ${RL.REWARD.silver} 兩與聲望（一單最多 +${RL.REWARD.repMax}）、渡陰關人緣，親屬常有謝禮；${RL.THX} 天內在鎮上看見你會道謝`],
    ['揭發', `牙行帳桌的抽屜裡有帳頁（偷的規矩照常），打手身上也有。交給鎮衙、關樓、破曉募兵處或鴉巢，每張 ${RL.EXPOSE.silver} 兩；累計三張牙行閉門十日；五張破曉端窩，那夜堵住後巷兩頭，你可以跟進去`],
    ['代價', '攔過人路，九幽殿記仇：夜裡在關城可能被兩個打手堵住。九幽殿勢頭高時，常聽到難民棚又少了人']
  ])]);
  return p;
}; }
