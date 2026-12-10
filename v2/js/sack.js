'use strict';
/* V2-MA 麻布袋：擄人、肉票與賣給牙行（製作人 1209：被抓的人變成地圖上看得到的一只麻布袋，背著、放在板車上（或別項登記的載具上，例如馬）運，沿途被誰看到就有誰的反應）。
 * 規則與數字照舊版 js/hand.js（裝袋 :208-222、放走與回家 :223-240、醒與掙脫 :241-252、補藥 :253-260、勒贖 :263-、賣牙行 :332、世界綁票 :354）、
 * js/hand_data.js（D.HAND）、js/evil_qq.js:257-300 與 evil_qq_data.js（HOLD、RANSOM）、js/law_data.js（kidnap、abduct、traffick）。
 * 板車舊版沒有，是第二版新定的最小版（數字寫在 SACK 裡標「新」）。畫在 art_sack.js。
 * 硬規矩：只有成年人（18 歲以上）、坐在位子上有名有姓的人才能裝袋、勒贖、賣；每個入口都先過 sackOk／sackAdult（內含 child.js 的 childOk）。劇情固定人物不在名單上。
 *   袋子裡的人不畫；賣給牙行只記帳。
 * 存檔 S.sack（缺欄位讀檔補預設）：bags[] 一只袋子一筆（at：back 背著｜on 在載具上，b.on 是載具 id｜ground｜camp｜den）、on{} 每個載具上幾只、cart 板車、ransom[] 口信、ledger[] 牙行的帳、snatch[] 世界綁票、tell[] 商旅說出去、heat{} 城門加查到哪天。
 * 給下一項（九幽殿販人四階）的接口：sackNew(def, o)、sackPut(b, at, x, y)、sackOf(at)、sackAdult(def)、sackHome(b, why)、sackCheck(g, o)、sackVisible()；載具登記表 SACK_CARRY（見下）；畫：sackSprite(kind, f)、sackDrawAt(g, x, y, kind, f)、sackDrawFlat(ctx, px, py, awake)。
 * 測試鉤：window.SACK_FORCE = { esc 掙脫, tell 商旅說出去, snatch 世界綁票, rep 勒贖報官, gate 城門查板車, talk 說是貨, bribe 塞錢, flee 跑, pass 路人解開 }（0／1）。 */

const SACK = {
  ITEM: { price: 3, wt: 1 },                                               // hand_data.js SACK
  WAKE: { drug: 4, knock: 2, redoseMax: 3, breakP: 0.2, tiedP: 0.1 },      // hand_data.js WAKE（背著 0.2、綁著 0.1）
  HOLD_H: 24, HURT_DAYS: 3, GRUDGE: 6, FREE_GRUDGE: 3,                      // HOLD.camp、HURT_DAYS；被綁的仇設 6、放走認得你 +3（hand.js home）
  RANSOM: { resident: [20, 30, 40], post: [60, 100, 150], report: { kin: 0.3, boss: 0.6, perStep: 0.1 }, at: [81, 59], favor: -10 },   // hand_data.js RANSOM（交錢點：岔口）
  LOOSE: { bing: 15, huangu: 19, jipin: 22 },                              // hand_data.js LOOSE（九尾樓不列為買主，照 V2-GB）
  WORLD: { b: 40, every: 10, p: 0.3, reward: 15, days: 10, at: [[81, 59], [60, 55]] },   // hand_data.js WORLD_SNATCH（灰窯；交錢點岔口、另一處照 evil_qq 的埋伏點）
  QQ: { hold: 3, fee: 5, share: 0.5, step: 1, days: 1 },                    // evil_qq_data.js HOLD、RANSOM
  FAVOR_KIDNAP: -10,                                                       // hand_data.js FAVOR_KIDNAP
  // ---- 以下第二版新定 ----
  BAG_MIN: 10, DOSE_MIN: 6, KILL_MIN: 10, HAY_MIN: 10,                    // 裝袋、補藥、殺、蓋草的跑條
  BACK: { pace: 0.7, fat: 1.5 }, CART: { pace: 0.85, slots: 2 },          // 背著腳程 ×0.7、疲累 ×1.5；拉車 ×0.85、兩只
  CART_BUY: 35,                                                            // 板車 35 兩（牲口不做：坐騎是 V2-MB 的馬）
  SEE: 9, COOL: 120, HEAR: 4, TALK_HAY: 0.2, GATE_P: 0.5, TELL: 0.3, HEAT: 3, PASS: 0.25, LEFT_H: 6, QQ_BUY: 12
};
const SACK_STR = {
  bag: '裝袋', bagNote: '麻布袋 ×1・擄人', bagNone: '沒有麻布袋', bagFull: '背上已經有一袋',
  bagged: '你把{name}裝進麻布袋，紮緊袋口，扛上了肩。', woke: '袋子裡的{name}醒了，袋子在動。', escaped: '{name}掙脫了麻布袋，跑回家去了。他認得你。',
  heldEscaped: '你一走開，{name}就掙脫跑了。', heldLate: '綁太久了，{name}趁你不注意跑了。', freed: '你解開袋口，放了{name}。他跌跌撞撞地走了。',
  found: '{who}解開麻布袋：裡面是{name}。', passFound: '路過的人解開了地上的麻布袋，{name}得救了。', killed: '你殺了袋子裡的{name}。',
  ransomSent: '口信送出去了：{n} 兩，今晚在野徑岔口交錢。', ransomLate: '交錢的時候過了，沒有人來。', paid: '對方把 {n} 兩放下就走。你放了{name}。',
  trap: '來的不是家人，是埋伏的官差！', sold: '牙行收下了人，付了 {n} 兩。帳上記了一筆。',
  snatch: '灰窯鎮有人被綁走了：{name}。委託榜貼出了救人的告示。', snatchBack: '{name}的家人湊了錢，把人贖回來了。', rescued: '你解開麻布袋，救下了{name}。他自己認得路回家。',
  tag: { back: '背著人', on: '{c}上 {n} 袋' }
};
// 舊版 hand_data.js 掛上去的字（v2 沒載入那個檔）：世間誌、好感、仇的原因
Object.assign(NPC_STR.ev, { taken: '不見了', returned: '回家了', lost: '下落不明' });
NPC_STR.cause.missing = NPC_STR.cause.missing || '下落不明';
Object.assign(SHL_DATA.FAVOR_STR.why, { kidnap: '被看見綁人', ransom: '勒贖' });
FV.DEED.kidnap = SACK.FAVOR_KIDNAP;
DEED.kill_bound = { cls: 'evil', base: 100, charge: 'kill_innocent' };   // 殺被縛的人：舊版 kill_innocent × 弱者 T 2.0（hand.js killCap）
DEED_N.kill_bound = '殺被縛的人';

// 麻布袋：雜貨與後巷買得到（舊版上架岔口黑攤、後巷、驛站行商；第二版照工項放灰窯雜貨與後巷）
ITEMS.sack = { n: '麻布袋', t: 'tool', v: SACK.ITEM.price, w: SACK.ITEM.wt, ic: 'sk_sack', desc: '粗麻縫的大袋子，裝得下一個人。' };
SHOPS.hy_market.stock.push(['sack', 3, SACK.ITEM.price]);
SHOPS.dark_0.stock.push(['sack', 3, SACK.ITEM.price]);

/* ---------- 代理物件：地上的袋子、停著的板車、交錢的人、埋伏的官差（都是 S.ents 裡的人物，e.sk 是鍵；規則看 S.sack） ---------- */
const SK_LOOK = { head: 'short', hair: '#3a3028', skin: 1, body: 'tunic', cloth: '#6a5a44', pants: '#3a3430' };
const SK_BU_LOOK = { head: 'short', hair: '#2a2622', skin: 2, body: 'armor', cloth: '#5f5040', pants: '#3a3430' };
const sackDef = (id, n, o) => (DEF[id] = Object.assign({ id, n, role: n, job: 'drifter', temper: 'quiet', lvl: 1, fence: 1, look: SK_LOOK, pos: [0, 0], sched: [[0, 0, 0, 0]], lines: ['……'] }, o));
sackDef('sk_bag', '麻布袋'); sackDef('sk_cart', '板車', { role: '板車・你的' });
sackDef('sk_payer', '來交錢的人', { role: '交贖金的' });
sackDef('sk_bu', '官差', { role: '埋伏的官差', job: 'soldier', lvl: 6, fence: 0, guard: 1, brave: 1, look: SK_BU_LOOK, lines: ['「拿下！」'] });

/* ---------- 狀態 ---------- */
function sackS() {
  const d = { bags: [], on: {}, cart: null, ransom: [], ledger: [], snatch: [], tell: [], heat: {}, uid: 1, d: 0, h: 0, sold: 0 };
  if (!S.sack) S.sack = d; else for (const k in d) if (S.sack[k] === undefined) S.sack[k] = d[k];
  return S.sack;
}
const skForce = (k) => (window.SACK_FORCE && window.SACK_FORCE[k] !== undefined ? window.SACK_FORCE[k] : undefined);
const skRoll = (k, p) => { const f = skForce(k); return f !== undefined ? !!f : rnd() < p; };
const skBg = (k, p) => { const f = skForce(k); return f !== undefined ? !!f : !window.ACT_FAST && rnd() < p; };   // 背景亂數事件：ACT_FAST 下不自己發生，要 SACK_FORCE 才發生
const skTx = (s, v) => s.replace(/\{(\w+)\}/g, (m, k) => (v[k] !== undefined ? v[k] : m));
const sackOf = (at) => (S && S.sack ? S.sack.bags.filter(b => b.at === at) : []);
const sackBack = () => sackOf('back')[0] || null;
const sackRec = (id) => S.sack.bags.find(b => b.id === id) || null;
const sackOn = (id) => (S && S.sack ? S.sack.bags.filter(b => b.at === 'on' && b.on === id) : []);
const sackCartBags = () => sackOn('cart');
/* ---------- 載具登記表：每個能放袋子的東西一筆 { id, n, cap, near(), hidden(), with?(), pos?(), left?() }
 *   near()：玩家旁邊一格內就回 {x, y}，否則 null；hidden()：袋子蓋著看不出來；
 *   with()（可省）：跟著玩家走（省略時 near() 有值就算）；pos()（可省）：{map, x, y} 放著不管時在哪（路人翻得到）；left()（可省）：從什麼時候開始放著。
 *   現在載了幾只記在 S.sack.on[id]（sackSync 每格重算）。板車在下面登記；馬由 V2-MB（mount.js）執行時登記。 */
const SACK_CARRY = [];
const skCar = (id) => SACK_CARRY.find(c => c.id === id) || null;
const skWith = (c) => !!c && (c.with ? !!c.with() : !!c.near());

/* ---------- 誰能裝袋：成年、坐在位子上有名有姓、不是劇情固定人物（總閘 child.js 的 childOk 先過） ---------- */
function sackAge(def) { const st = S.npc && S.npc.seats[def]; return st && st.p && st.p.born !== undefined ? ageOf(st.p) : null; }
function sackFixed(def) { const s = SHL_DATA.SEATS[SHL_DATA.SEAT_OF[def]] || SHL_DATA.SEATS['seat_' + def]; return !!(s && s.fixed); }
// 只看人（DEF 代號）：勒贖、賣、交寨裡都再問一次
function sackAdult(def) {
  const d = DEF[def]; if (!d || !SEAT[def] || SEAT[def].kid || !childOk(def)) return false;
  const a = sackAge(def); return a !== null && a >= 18 && !sackFixed(def) && !d.guard && !d.fence;
}
const sackOk = (e) => !!e && e.k === 'npc' && !e.dead && !e.follow && !e.sk && childOk(e) && sackAdult(e.def);

/* ---------- 一只袋子：建立、放、找人 ---------- */
// def：被裝進去的人；o：{ how 'drug'|'knock'|'fight', knew, world }。只建資料，不算罪（玩家裝袋走 sackBag；別項押人直接叫這個）
function sackNew(def, o) {
  if (!sackAdult(def)) return null;   // 總閘：孩子、少年、劇情固定人物，誰叫都不收
  o = o || {}; const X = sackS(), t = S.t, e = sackPersonEnt(def, true);
  const b = { id: X.uid++, def, n: DEF[def].n, town: SEAT[def].town, seat: SEAT[def].tier !== 'street', knew: o.knew ? 1 : 0, t0: t, last: t,
    wake: t + (o.how === 'drug' ? SACK.WAKE.drug : SACK.WAKE.knock) * 60, doses: o.how === 'drug' ? [t] : [], awake: 0, at: 'back', world: o.world ? 1 : 0 };
  if (e) { e.dead = 1; e.deadT = t; e.sackB = b.id; e.down = null; e.ko = 0; e.follow = 0; }
  S.npc.chron.push({ d: day(), n: b.n, seat: NPC_BASE[def].role, ev: 'taken', cause: 'missing' }); if (S.npc.chron.length > NPCD.CHRON_KEEP) S.npc.chron.shift();
  X.bags.push(b); return b;
}
// 人在哪張圖的 S.ents（袋裡的人留在原地、躺著當死人）
function sackPersonEnt(def, live) { const es = mapEnts(DEF[def].map || 'wild'); return es.find(e => e.def === def && (live ? !e.dead : e.sackB)) || null; }
function sackPut(b, at, x, y) { b.at = at; delete b.on; delete b.x; delete b.y; delete b.map; delete b.until; if (x !== undefined) Object.assign(b, { x, y, map: mapId() }); sackSync(); UI.refresh(); }
const sackWith = (b) => b.at === 'back' || (b.at === 'on' && skWith(skCar(b.on)));   // 人跟著你走
// 身邊空的一格（面前優先）
function sackSpot() {
  const f = P.face || [P.fx || 1, 0], ds = [f].concat(DIRS.filter(d => d[0] !== f[0] || d[1] !== f[1]));
  for (const [dx, dy] of ds) { const x = P.x + dx, y = P.y + dy; if (passable(x, y) && !entAt(x, y)) return [x, y]; }
  return null;
}

/* ---------- 回家、放走、掙脫、被搜出、殺 ---------- */
// why：free 放走｜escape 掙脫｜found 被別人解開｜paid 贖回｜rescued 被救｜sold 賣了（不回來）
function sackHome(b, why) {
  const X = S.sack; X.bags = X.bags.filter(y => y !== b); X.ransom = X.ransom.filter(r => r.bid !== b.id);
  const e = sackPersonEnt(b.def);
  if (why === 'sold') { if (e) delete e.sackB; if (S.npc.seats[b.def].p) seatLeave(b.def, 'lost'); sackSync(); return; }   // 交接之後不描寫：位子出缺、世間誌寫下落不明
  if (e) {
    const d = DEF[b.def], at = d.bed || d.pos; Object.assign(e, { dead: 0, hp: e.mhp, st: 'n', down: null, ko: 0, anger: 0, _path: null, hurt: day() + SACK.HURT_DAYS }); delete e.sackB;
    e.x = at[0]; e.y = at[1]; if (mapEnts(d.map || 'wild') === S.ents && (entAt(e.x, e.y) !== e || (P.x === e.x && P.y === e.y))) placeNear(e, at[0], at[1]);
  }
  S.npc.chron.push({ d: day(), n: b.n, seat: NPC_BASE[b.def].role, ev: 'returned' }); if (S.npc.chron.length > NPCD.CHRON_KEEP) S.npc.chron.shift();
  if (!b.world && typeof tyAddC === 'function' && SEAT[b.def]) {   // 仇：被綁設 6；放走的話認得你才 +3（舊版 home）
    if (why === 'free') { if (b.knew) tyAddC(b.def, SACK.FREE_GRUDGE, 'kidnap'); }
    else if (why !== 'rescued') tyAddC(b.def, SACK.GRUDGE, 'kidnap', { set: 1 });
  }
  if (!b.world && (why === 'escape' || (why === 'found' && b.knew))) sackReported(b);   // 他認得你，回家就報官（舊版 release escape：abduct，必定記上）
  sackSync();
}
// 認得你的人回家報官：擄人（abduct）照記；人不在王法的地方也算（他回鎮上報）
function sackReported(b) { if (b.rep) return; b.rep = 1; addW('abduct'); }
function sackFree(b) { sackHome(b, 'free'); log(skTx(SACK_STR.freed, { name: b.n }), ''); endTurn(); }
function sackKill(b, go) {
  if (!go) return actRing(SACK.KILL_MIN, '殺', () => sackKill(b, 1), { crime: 1, still: 1 });
  const X = S.sack; X.bags = X.bags.filter(y => y !== b); X.ransom = X.ransom.filter(r => r.bid !== b.id);
  const e = sackPersonEnt(b.def); if (e) delete e.sackB;
  if (S.npc.seats[b.def].p) seatLeave(b.def, 'death', 'player');   // 世間誌「被殺」、立墳、出缺
  sackSync(); S.stats.kills++; log(skTx(SACK_STR.killed, { name: b.n }), 'bad');
  crime('kill_bound', { dw: CHARGE.kill_innocent.hi });
  endTurn(); return true;
}

/* ---------- 裝袋（打倒或迷昏的人頭上多一顆） ---------- */
function sackBag(e, go) {
  if (!sackOk(e) || !e.down || !countItem('sack') || sackBack()) return false;
  if (!go) return actRing(SACK.BAG_MIN, '裝袋', () => sackBag(e, 1), { crime: 1, still: 1 });
  takeItems('sack', 1);
  const b = sackNew(e.def, { how: e.down.how, knew: e.down.knew });
  log(skTx(SACK_STR.bagged, { name: b.n }), 'crime');
  if (crime('kidnap', { victim: e }) && jurHere() === 'wang') b.rep = 1;   // 跑條期間與之後都算目擊（act.js 的 CRIMES）；被看見：記擄人、地方好感 −10（favor.js），之後不再為這袋重報
  endTurn(); return b;
}
{ const dp0 = downPanel; downPanel = function (e) {
  dp0(e); if (!HEAD || HEAD.e !== e || !sackOk(e)) return;
  const r0 = HEAD.rows;
  HEAD.rows = function () { const rs = r0.call(this), n = countItem('sack'); rs[rs.length - 1].splice(1, 0, { act: 'kidnap', label: SACK_STR.bag, extra: sackBack() ? SACK_STR.bagFull : n ? SACK_STR.bagNote : SACK_STR.bagNone, cls: 'crime', dis: !n || !!sackBack() }); return rs; };
  HEAD.on.kidnap = function () { if (sackOk(e)) sackBag(e); };
}; UI.down = downPanel; }

/* ---------- 背著：變慢、累得快、不能拔武器 ---------- */
{ const sm0 = stepMins; stepMins = function () {
  const m = sackBack() ? SACK.BACK.pace : S.sack && S.sack.cart && S.sack.cart.pull ? SACK.CART.pace : 1;
  if (m < 1) P.pace = (P.pace || 0) + 2 / m - 2;
  return sm0();
}; }
{ const tb0 = tickBody; tickBody = function (o) { if (sackBack() && !o.sleep) o = Object.assign({}, o, { fat: (o.fat !== undefined ? o.fat : 2) * SACK.BACK.fat }); return tb0(o); }; }
// 拔武器（架勢、動手）＝先把背上的袋子放下
function sackDropFirst(why) { const b = sackBack(); if (!b) return; const sp = sackSpot(); if (!sp) return; sackPut(b, 'ground', sp[0], sp[1]); log(`${why}：你先把背上的麻布袋放到地上。`, 'bad'); }
{ const pa0 = playerAttack; playerAttack = function (e) { if (e.sk && e.sk.slice(0, 2) !== 'bu') return UI.interact(e); sackDropFirst('動手'); return pa0(e); }; }
{ const r0 = UI.refresh; UI.refresh = () => { if (S && P && P.stance && sackBack()) sackDropFirst('拔出兵器'); r0(); }; }

/* ---------- 放下、扛起、放上載具、補藥（頭上與身旁的小選單） ---------- */
function sackDose(b, go) {
  const s = S.t; b.doses = b.doses.filter(t => s - t < 1440);
  if (b.doses.length >= SACK.WAKE.redoseMax || !countItem('r_mh')) return false;
  if (!go) return actRing(SACK.DOSE_MIN, '補藥', () => sackDose(b, 1), { crime: 1, still: 1 });
  takeItems('r_mh', 1); b.doses.push(S.t); b.wake = Math.max(b.wake, S.t) + SACK.WAKE.drug * 60; b.awake = 0; b.last = Math.max(b.last, S.t);
  log(`你從袋口灌了一份蒙汗藥。${b.n}又沒了動靜，約 ${Math.ceil((b.wake - S.t) / 60)} 小時後醒。`, 'crime'); endTurn(); return true;
}
const sackWakeText = (b) => b.awake ? '醒著・袋子在動' : `昏睡・約 ${Math.max(1, Math.ceil((b.wake - S.t) / 60))} 小時後醒`;
function sackPayer(b) { return b.seat ? 'boss' : 'kin'; }   // 有職位的找東家、街頭的人找家人（第二版每個人都有家人）
const sackAsks = (b) => (b.seat ? SACK.RANSOM.post : SACK.RANSOM.resident);
const SK_PAYER = { kin: '他的家人', boss: '他的東家' };
// 一只袋子能做的事（at 是它現在在哪）：小選單的列
function sackOpts(b) {
  const X = S.sack, o = [], add = (label, fn, cls, dis) => o.push({ label, fn, cls, dis });
  const dz = b.doses.filter(t => S.t - t < 1440).length, nr = countItem('r_mh');
  if (b.at !== 'back') add('扛起來', () => sackLift(b), '', !!sackBack());
  if (b.at === 'back') {
    add(fireNear(P.x, P.y) && !inTown(P.x, P.y) ? '綁在營地' : '放下', () => sackDown(b));
    for (const c of SACK_CARRY) if (c.near()) add(`放上${c.n}`, () => sackLoad(b, c.id), '', sackOn(c.id).length >= c.cap);
  }
  add(`補藥（${dz}/${SACK.WAKE.redoseMax}）`, () => sackDose(b), 'crime', dz >= SACK.WAKE.redoseMax || !nr);
  if (!X.ransom.some(r => r.bid === b.id)) add(`勒贖・${SK_PAYER[sackPayer(b)]}`, () => sackRansomOpen(b), 'crime', !sackAdult(b.def));
  add('放走', () => sackFree(b));
  add('殺', () => sackKill(b), 'danger');
  return o;
}
function sackMenu(b, at) { headOpen({ kind: 'obj', at: at || [P.x, P.y], title: `麻布袋・${b.n}`, text: sackWakeText(b) + (b.at === 'camp' ? `\n綁在營地：你一走開或過了 ${SACK.HOLD_H} 小時他就跑。` : ''), opts: sackOpts(b) }); }
function sackLift(b) {
  if (sackBack()) return log(SACK_STR.bagFull + '。');
  sackPut(b, 'back'); log(`你把裝著${b.n}的麻布袋扛上肩。`); endTurn();
}
function sackDown(b) {
  const sp = sackSpot(); if (!sp) return log('身邊沒有地方放。');
  const camp = !!fireNear(P.x, P.y) && !inTown(P.x, P.y) && outdoors();
  sackPut(b, camp ? 'camp' : 'ground', sp[0], sp[1]);
  if (camp) { b.until = S.t + SACK.HOLD_H * 60; log(`你把${b.n}綁在營火邊。你一走開或過了 ${SACK.HOLD_H} 小時，他就會跑。`, 'crime'); }
  else log('你把麻布袋放在地上。誰經過都會起疑。', 'crime');
  endTurn();
}
// 放上載具（任何登記過的）：滿了、不在旁邊就不行
function sackLoad(b, id) {
  const c = skCar(id); if (!c || !c.near() || sackOn(id).length >= c.cap) return false;
  sackPut(b, 'on'); b.on = id; sackSync(); log(`你把麻布袋放上${c.n}。`); endTurn(); return true;
}
// F：身邊什麼都沒有、背上有袋子（或拉著車）時，開自己的選單
{ const ik0 = interactKey; interactKey = function () {
  if (canAct() && S.sack && (sackBack() || SACK_CARRY.some(c => skWith(c) && sackOn(c.id).length) || (S.sack.cart && S.sack.cart.pull)) && !DIRS.some(d => touchable(d, 1))) return sackSelfMenu();
  return ik0();
}; }
function sackSelfMenu() {
  const b = sackBack(), c = S.sack.cart;
  if (b) return sackMenu(b);
  if (c && c.pull) return sackCartMenu();
  const k = SACK_CARRY.find(x => skWith(x) && sackOn(x.id).length); if (k) return sackCarryMenu(k.id);
}
// 任何載具上的袋子：列出來，點了開那只袋子的選單（馬由 V2-MB 在自己的頭上按鈕叫這個）
function sackCarryMenu(id, at) {
  const c = skCar(id); if (!c) return; const bs = sackOn(id), p = c.near();
  headOpen({ kind: 'obj', at: at || (p ? [p.x, p.y] : [P.x, P.y]), title: `${c.n}・${bs.length}/${c.cap} 袋`, text: c.hidden() ? '蓋著。' : '看得一清二楚。',
    opts: bs.map(b => ({ label: `${b.n}（${b.awake ? '在動' : '昏睡'}）`, fn: () => sackMenu(b, at) })) });
}

/* ---------- 板車（第二版新加的最小版；牲口不做，坐騎是 V2-MB 的馬） ---------- */
function sackCartGet() {
  const X = sackS(); if (X.cart) return log('你已經有一輛板車了。'); if (P.gold < SACK.CART_BUY) return log(`銀兩不夠（${SACK.CART_BUY} 兩）。`, 'bad');
  P.gold -= SACK.CART_BUY; X.cart = { pull: 1, hay: 0, map: mapId(), x: P.x, y: P.y, left: 0 }; log(`你花 ${SACK.CART_BUY} 兩買了一輛板車，拉在身後。`, 'good'); UI.refresh();
}
// 窄路：棧道、淺水、地城（不是戶外的圖）板車進不去
const sackNarrow = (x, y) => { const g = GR[K(x, y)]; return g === G.BOARD || g === G.SHALLOW || g === G.BRIDGE; };
{ const tm0 = tryMove; tryMove = function (dx, dy, atk) {
  const c = S && S.sack && S.sack.cart;
  if (c && c.pull && !entAt(P.x + dx, P.y + dy) && inb(P.x + dx, P.y + dy) && sackNarrow(P.x + dx, P.y + dy)) { log('路太窄，板車過不去。先放下車把。'); stopHold(); return false; }
  return tm0(dx, dy, atk);
}; }
function sackCartPark() { const X = S.sack, c = X.cart, sp = sackSpot(); if (!sp) return log('身邊沒有地方放車。'); Object.assign(c, { pull: 0, map: mapId(), x: sp[0], y: sp[1], left: S.t }); sackSync(); log('你放下車把，板車停在一旁。'); UI.refresh(); }
function sackCartPull() { const c = S.sack.cart; Object.assign(c, { pull: 1 }); sackSync(); log('你拉起板車。'); UI.refresh(); }
function sackHay(go) {
  const c = S.sack.cart; if (!go) return actRing(SACK.HAY_MIN, c.hay ? '掀開草' : '蓋草', () => sackHay(1), { still: 1 });
  c.hay = c.hay ? 0 : 1; log(c.hay ? '你割了幾把乾草蓋在車上。旁人只看得到一車草。' : '你掀開了車上的草。'); endTurn(); return true;
}
function sackCartMenu(at) {
  const c = S.sack.cart, bs = sackCartBags(), o = [];
  o.push({ label: c.pull ? '放下車把' : '拉起來', fn: () => (c.pull ? sackCartPark() : sackCartPull()) });
  o.push({ label: c.hay ? '掀開草' : '蓋草', fn: () => sackHay() });
  for (const b of bs) o.push({ label: `${b.n}（${b.awake ? '在動' : '昏睡'}）`, fn: () => sackMenu(b, at) });
  headOpen({ kind: 'obj', at: at || [P.x, P.y], title: `板車・${bs.length}/${SACK.CART.slots} 袋${c.hay ? '・蓋著草' : ''}`, text: c.pull ? `拉著走：腳程 ×${SACK.CART.pace}。棧道、淺水、地城進不去。` : '停著。放著不管會被人翻。', opts: o });
}
const SK_CART_AT = ['hs_old', 'coach_yz'];   // 鹽驢棚餵驢的老人、驛站的車把式賣板車
// 板車登記進載具表：拉著＝跟著走；停著＝旁邊一格才放得上；蓋草就看不出來
SACK_CARRY.push({ id: 'cart', n: '板車', cap: SACK.CART.slots,
  near() { const c = S.sack && S.sack.cart; if (!c) return null; if (c.pull) return { x: P.x, y: P.y }; const e = S.ents.find(x => x.sk === 'cart'); return e && mdist(e, P) <= 1 ? { x: e.x, y: e.y } : null; },
  hidden: () => !!(S.sack.cart && S.sack.cart.hay), with: () => !!(S.sack.cart && S.sack.cart.pull), pos: () => S.sack.cart, left: () => S.sack.cart && S.sack.cart.left });
Object.assign(HB, { sk_cart: ['parcel', '板車'], sk_sell: ['ui_coin', '交人'], sk_open: ['bag', '開袋'], sk_talk: ['ui_talk', '說是貨'], sk_bribe: ['ui_coin', '塞錢'],
  sk_flee: ['a_retreat', '跑'], sk_fight: ['a_attack', '動手'], sk_qqsell: ['ui_coin', '賣'], sk_qqcut: ['ui_coin', '抽成'], sk_qqno: ['a_retreat', '不賣'], sk_pay: ['ui_coin', '交人'], kidnap: ['bag', '裝袋'],
  sk_hold: ['bag', '關窩'], sk_hand: ['ui_coin', '肉票'], sk_take: ['bag', '帶走'], sk_rel: ['a_retreat', '放人'] });
{ const to0 = talkOpts; talkOpts = function (e, sub, atk) {
  const o = to0(e, sub, atk); if (sub || e.st === 's' || isHostile(e)) return o;
  if (SK_CART_AT.includes(e.def)) {
    const X = sackS();
    if (!X.cart) o.push({ act: 'sk_cart', label: '買板車', extra: `${SACK.CART_BUY} 兩`, dis: P.gold < SACK.CART_BUY });
  }
  if (e.def === 'yh_ban' && sackBack() && yhOpen()) o.push({ act: 'sk_sell', label: '交人（收散人）', extra: `${sackBack().n}・販人・重罪`, cls: 'crime', dis: !sackAdult(sackBack().def) });
  return o;
}; }
{ const ip0 = interactPanel; interactPanel = function (e, line) {
  ip0(e, line); if (!HEAD || HEAD.e !== e) return;
  HEAD.on.sk_cart = function () { sackCartGet(); this.line = lastLog(); };
  HEAD.on.sk_sell = function () { const b = sackBack(); if (b) this.line = sackSell(b) || lastLog(); };
}; }

/* ---------- 代理物件：每格對一次（地上的袋子、停著的車、交錢的人、官差） ---------- */
function sackSync() {
  if (!S || !S.sack) return; const X = S.sack, m = mapId(), want = new Map();
  for (const b of X.bags) if ((b.at === 'ground' || b.at === 'camp') && b.map === m) want.set('b' + b.id, ['sk_bag', b]);
  if (X.cart && !X.cart.pull && X.cart.map === m) want.set('cart', ['sk_cart', X.cart]);
  for (const r of X.ransom) if (r.on && m === 'wild') r.on.forEach((p, i) => want.set('pay' + r.bid + '_' + i, [r.rep ? 'sk_bu' : 'sk_payer', p]));
  for (let i = S.ents.length - 1; i >= 0; i--) { const e = S.ents[i]; if (e.sk && !want.has(e.sk)) S.ents.splice(i, 1); }
  for (const [k, [def, rec]] of want) {
    let e = S.ents.find(x => x.sk === k);
    if (!e) {
      e = mkNpc(DEF[def]); e.id = 'skp_' + k + '_' + S.t; e.sk = k; e.x = rec.x; e.y = rec.y; e.inv = []; e.gold = 0;
      if (entAt(e.x, e.y) || (P.x === e.x && P.y === e.y)) placeNear(e, e.x, e.y);
      S.ents.push(e);
    }
    if (k.slice(0, 3) === 'pay') { if (def === 'sk_bu' && !e._skSet) { e._skSet = 1; e._law = 1; } }
    else { rec.x = e.x; rec.y = e.y; e.x = rec.x; e.y = rec.y; }
  }
  X.on = {}; for (const b of X.bags) if (b.at === 'on') X.on[b.on] = (X.on[b.on] || 0) + 1;
}
{ const ns0 = npcSync; npcSync = function () { ns0(); sackSync(); }; }
{ const nt0 = npcTurn; npcTurn = function (e) {
  if (e.sk) {
    if (e.sk.slice(0, 3) === 'pay' && DEF[e.def].guard) return nt0(e);   // 官差照差役的走法（law.js guardTurn）
    return;
  }
  if (e._skGo && sackChaseTurn(e)) return;
  return nt0(e);
}; }
{ const ui0 = UI.interact; UI.interact = (e) => {
  if (!e.sk) return ui0(e);
  if (e.sk === 'cart') return sackCartMenu([e.x, e.y]);
  if (e.sk[0] === 'b') { const b = sackRec(+e.sk.slice(1)); if (b) return b.world ? sackRescueMenu(b, e) : sackMenu(b, [e.x, e.y]); }
  if (e.sk.slice(0, 3) === 'pay') return sackPayHead(e);
}; }
// 換圖：要進地城（不是戶外）時車停在門口
{ const gm0 = gotoMap; gotoMap = function (id, x, y) {
  const X = S && S.sack;
  if (X && !MAPS[id].out && X.cart && X.cart.pull) sackCartPark();
  gm0(id, x, y); if (X) sackSync();
}; }

/* ---------- 每一步（tickPlayer → mapTick）：醒、掙脫、被看見、城門、交錢的人、地上的袋子 ---------- */
let SK_IN = null;
{ const mt0 = mapTick; mapTick = function (o) { mt0(o); if (S && !S.over) sackTick(o); }; }
function sackTick() {
  const X = sackS();
  if (X.d !== day()) { const d0 = X.d; X.d = day(); if (d0) sackDaily(); }
  for (const b of X.bags) if (!b.awake && b.at !== 'den' && S.t >= b.wake) { b.awake = 1; if (sackWith(b) || (b.map === mapId() && mdist(b, P) <= 12)) log(skTx(SACK_STR.woke, { name: b.n }), 'bad'); }
  if (S.t % 60 === 0 && X.h !== S.t) { X.h = S.t; sackHour(); }
  if (P._away) return;
  sackGate(); sackSeen(); sackGround(); sackMeet(); if (X.snatch.length) sackSnatchFoes();
}
function sackHour() {
  const X = S.sack;
  for (const b of X.bags.slice()) {
    if (b.at === 'den') continue;   // 寨裡的人看著
    if (b.at === 'camp' && (b.map !== mapId() || mdist(b, P) > 12 || S.t > b.until)) { log(skTx(b.map !== mapId() || mdist(b, P) > 12 ? SACK_STR.heldEscaped : SACK_STR.heldLate, { name: b.n }), 'bad'); sackHome(b, 'escape'); continue; }
    if (b.awake && skBg('esc', b.at === 'back' ? SACK.WAKE.breakP : SACK.WAKE.tiedP)) { log(skTx(SACK_STR.escaped, { name: b.n }), 'bad'); sackHome(b, 'escape'); continue; }
    const far = !sackWith(b) && (b.at === 'ground' || b.at === 'camp' ? b.map !== mapId() || mdist(b, P) > 12 : sackLeftFar(b));   // 放著不管：路過的人解開
    if (far && b.at !== 'camp' && !b.world && S.t - Math.max(b.t0, sackLeftT(b)) >= 120 && skBg('pass', SACK.PASS)) { log(skTx(SACK_STR.passFound, { name: b.n }), 'bad'); sackHome(b, 'found'); }
  }
  // 空車停太久：被人拉走（車上有袋子的，袋子照上面的處理）
  const v = X.cart; if (v && !v.pull && v.left && S.t - v.left >= SACK.LEFT_H * 60 && (v.map !== mapId() || mdist(v, P) > 12) && !sackCartBags().length) { X.cart = null; sackSync(); log('你停在外頭的板車被人拉走了。', 'bad'); }
}
const sackLeftT = (b) => { const c = b.at === 'on' && skCar(b.on); return (c && c.left ? c.left() : b.t0) || b.t0; };
const sackLeftFar = (b) => { const c = skCar(b.on), v = c && c.pos ? c.pos() : null; return v ? v.map !== mapId() || mdist(v, P) > 12 : !skWith(c); };

/* ---------- 被看見 ---------- */
// 現在旁人看得到什麼：back 背著、on 載具上沒蓋（任何登記的載具，看 hidden()）、moving 蓋著但袋子在動（聽得到）；看不到回 null
function sackShowing() {
  const X = S.sack; if (!X) return null; const b = sackBack(), on = X.bags.filter(y => y.at === 'on' && skWith(skCar(y.on)));
  const all = [b].concat(on).filter(Boolean); if (!all.length) return null;
  const mv = all.find(x => x.awake), open = on.filter(y => !skCar(y.on).hidden());
  return { kind: b ? 'back' : open.length ? 'on' : mv ? 'moving' : null, mv, bags: all, hay: !b && !open.length };
}
const sackVisible = () => { const s = sackShowing(); return !!(s && s.kind); };
const sackSeeR = () => Math.max(3, Math.min(SACK.SEE, Math.round(SACK.SEE * SHL_TIME.stealthMult(S.t))));   // 夜裡、起霧、大雨看得近（舊版 STEALTH）
// 誰看到會怎樣：law 正派會盤查、evil 邪派不查、trader 商旅裝沒看見、folk 鎮民起疑
function sackKind(e) {
  const d = DEF[e.def];
  if (d.guard) return 'law';
  if (d.qq || d.rl || /^(hs_|yh_|jh_|dark|qq_)/.test(e.def)) return 'evil';   // 斷路幫、人路、黑水盟、後巷
  if (d.job === 'soldier' || d.road === 'guard') return 'law';   // 白虎、破曉的兵、行商護衛、鏢師
  if (d.road || d.coach || /^(ped_|coach_|dyfair|np_bone)/.test(e.def)) return 'trader';   // 走路的商旅、貨郎、車把式（鎮上開店的算鎮民）
  if (d.fence) return 'evil';
  return 'folk';
}
const SK_SAY = {
  folk: ['「……那袋子裡裝的什麼？」', '（多看了兩眼）', '「這麼大一袋，扛去哪？」'], heard: '「袋子在動！裡面有人！來人啊！」',
  law: '「站住！袋子裡是什麼？」', trader: '（別過頭去，裝作沒看見）', evil: '（瞄了一眼，沒說話）', ya: '「袋裡的？後巷牙行收散人。」'
};
function sackSeen() {
  const s = sackShowing(); if (!s || !s.kind || HEAD || PANEL || ACT) return;
  const R = s.kind === 'moving' ? SACK.HEAR : sackSeeR();
  for (const e of S.ents) {
    if (e.dead || e.k !== 'npc' || e.sk || e.st === 's' || e.follow || isHostile(e) || e.down || childIs(e)) continue;
    if (mdist(e, P) > R || !los(e.x, e.y, P.x, P.y) || (e._skT && S.t - e._skT < SACK.COOL)) continue;
    e._skT = S.t; e.fx = P.x < e.x ? -1 : 1;
    const k = sackKind(e);
    if (k === 'law') { if (!(e._skOK > S.t)) sackChase(e); continue; }
    if (k === 'evil') { markOn(e, 'none', 1600); if (DEF[e.def].rl === 'ban' || /^yh_/.test(e.def)) say(e, SK_SAY.ya); continue; }
    if (k === 'trader') { markOn(e, 'none', 2000); say(e, SK_SAY.trader); if (skBg('tell', SACK.TELL)) S.sack.tell.push({ town: (townHere() || MAPS.wild.town).id, d: day() }); continue; }
    if (s.mv) { sackShout(e, s.mv); continue; }   // 鎮民：袋子在動才喊
    markOn(e, 'sus', 3200); say(e, pick(SK_SAY.folk));
  }
}
// 鎮民聽到袋子在動：紅「！」大喊、跑去報官（擄人，有人看見）
function sackShout(w, b) {
  markOn(w, 'warn', 4000); say(w, SK_SAY.heard); UI.emote(w, '！'); log(`${eName(w)}看見袋子在動：「${SK_SAY.heard.slice(1, -1)}」`, 'npc'); UI.stopAuto();
  if (!b.rep) { b.rep = 1; if (jurHere() === 'wang') { addW('abduct'); S.stats.caught++; } }
  w._rep = S.t + 120; const g = nearestGuard(P.x, P.y); w._repTo = g ? [g.x, g.y] : null; w._repG = g && g.id; if (w.st === 'n' && !DEF[w.def].brave) { w.st = 'f'; w.anger = 25; }
  if (g) { g._call = [P.x, P.y]; g._callT = S.t + 120; }
}
// 正派：走過來盤查（頭上紅「！」、一句話，走到面前才出選項）
function sackChase(e) { e._skGo = S.t; markOn(e, 'warn', 4000); say(e, SK_SAY.law); UI.stopAuto(); log(`${eName(e)}盯著你肩上的東西：${SK_SAY.law}`, 'npc'); }
function sackChaseTurn(e) {
  if (!sackShowing() || S.t - e._skGo > 60 || mdist(e, P) > 14 || P._away) { e._skGo = 0; return false; }
  if (mdist(e, P) === 1) { e._skGo = 0; sackCheck(e, {}); return true; }
  stepTo(e, P.x, P.y); return true;
}
// 城門與會查的稅卡：背著、載具上沒蓋、袋子在動一定被搜出（舊版「一定被搜出」、重罪不能賄賂）；板車蓋了草才擲（加查的日子一定查）
function sackGate() {
  const T = townHere(), now = !!T && inTown(P.x, P.y), was = SK_IN; SK_IN = now;
  if (!T || !now || was !== false) return;
  const s = sackShowing(); if (!s) return;
  if (!T.gates.some(([x, y]) => Math.abs(P.x - x) + Math.abs(P.y - y) <= 1)) return;
  const g = S.ents.find(e => !e.dead && e.st !== 's' && DEF[e.def] && DEF[e.def].guard && !e.sk && mdist(e, P) <= 6); if (!g) return;
  if (s.kind) return sackCheck(g, { gate: 1, sure: 1 });
  const heat = (S.sack.heat[T.id] || 0) >= day(), f = skForce('gate');
  if (heat || (f !== undefined ? f : rnd() < SACK.GATE_P)) sackCheck(g, { gate: 1, heat });
}
/* ---------- 盤查（頭上的按鈕） ---------- */
const sackBribeN = () => { const w = lawSt().w; return Math.ceil(LAW.CHECK.bribe * Math.max(1, Math.round(LAW.PAYOFF * (BOUNTY(w + CHARGE.abduct.wang) - BOUNTY(w))))); };
function sackTalkP(o) { const s = sackShowing(); if (!s || s.mv || o.sure) return 0; return clamp(talkP(CHARGE.abduct.wang, true) + (s.hay ? SACK.TALK_HAY : 0), 0, 0.95); }
// g：攔你的人；o：{ gate 城門, sure 一定搜出, heat 加查 }
function sackCheck(g, o) {
  o = o || {}; closePanel(); UI.stopAuto(); g._lost = S.t + 6; g.fx = P.x < g.x ? -1 : 1;
  if (mdist(g, P) > 1) { const sp = DIRS.map(([dx, dy]) => [P.x + dx, P.y + dy]).filter(([x, y]) => passable(x, y, g) && !entAt(x, y)).sort((a, b) => mdist({ x: a[0], y: a[1] }, g) - mdist({ x: b[0], y: b[1] }, g))[0]; if (sp) { g.x = sp[0]; g.y = sp[1]; g._path = null; } }
  markOn(g, 'warn', 4000);
  const line = o.gate ? (o.sure ? '「站住！袋子打開看看。」' : o.heat ? '「這兩天有人說看見扛袋子的。車上的草掀開。」' : '「站住！車上裝的什麼？掀開看看。」') : SK_SAY.law;
  log(`${eName(g)}攔住你：${line}`, 'npc'); for (const q of SAYS.slice()) if (q.at === g) sayDrop(q);   // 這句寫在頭上的選單裡；走過來時冒的泡收掉，免得疊兩層
  const open = () => sackCheckHead(g, o, line);
  if (window.ACT_FAST) open(); else setTimeout(() => { if (!S.over && !PANEL) open(); }, 700);
}
function sackCheckHead(g, o, line) {
  const greedy = temperKey(DEF[g.def]) === 'stingy', tp = sackTalkP(o), bn = sackBribeN(), fp = fleeP();
  headOpen({ kind: 'ent', e: g, atk: 0, sub: 0, line,
    rows() {
      const r = [{ act: 'sk_open', label: '開袋給他看', extra: '搜出＝擄人罪・當場拿人', cls: 'crime' }];
      if (!o.sure) r.push({ act: 'sk_talk', label: '說是貨', extra: `成功率 ${Math.round(tp * 100)}%${sackShowing() && sackShowing().hay ? '・蓋著草' : ''}`, dis: !tp });
      if (!o.gate) r.push({ act: 'sk_bribe', label: `塞錢 ${bn} 兩`, extra: greedy ? '他看起來貪' : '他看起來不收', cls: 'crime', dis: P.gold < bn });
      r.push({ act: 'sk_flee', label: '跑', extra: `${Math.round(fp * 100)}%・拒檢` }, { act: 'sk_fight', label: this.atk ? '確定動手？再按一次' : '動手', extra: '拒捕', cls: 'danger' });
      return [r];
    },
    on: {
      sk_open() { headClose(); sackFound(g); },
      sk_talk() { gainProf('shuo', 8, 20); if (skRoll('talk', tp)) { headClose(); g._skOK = S.t + 1440; say(g, '「……走吧，別在這兒擋路。」'); log('你說是一袋糧，對方擺擺手讓你過了。', 'good'); } else { log('對方不信，伸手去解袋口。', 'bad'); if (DEF[g.def].guard) addW('obstruct'); headClose(); sackFound(g); } },
      sk_bribe() {
        if (P.gold < bn) return; P.gold -= bn;
        if (greedy && skRoll('bribe', LAW.CHECK.bribeP)) { headClose(); g._skOK = S.t + 1440; g.gold += bn; say(g, '「我什麼也沒看見。」'); log(`你塞了 ${bn} 兩。對方收下，別過頭去。`, 'crime'); lawDeed('extort', false); }
        else { headClose(); log('「你當我是什麼人？」錢被扔回地上，對方伸手去解袋口。', 'bad'); P.gold += bn; if (DEF[g.def].guard) addW('obstruct'); sackFound(g); }
      },
      sk_flee() {
        headClose();
        if (skRoll('flee', fp)) { g._skOK = S.t + 60; g._lost = S.t + 30; g._skGo = 0; if (DEF[g.def].guard) addW('refuse', null, CHARGE.refuse.wang + LAW.CHECK.felonyFlee); log('你扛著袋子拔腿就跑，甩開了他。', 'bad'); placeAway(g); endTurn(); }
        else { log('沒跑掉，被他一把揪住。', 'bad'); if (DEF[g.def].guard) addW('refuse'); sackFound(g); }
      },
      sk_fight() { if (!this.atk) { this.atk = 1; return; } headClose(); if (DEF[g.def].guard) resist(g); else provoke(g); }
    } });
}
// 跑掉：往盤查的人反方向退兩格
function placeAway(g) { const dx = Math.sign(P.x - g.x), dy = Math.sign(P.y - g.y); for (let i = 0; i < 2; i++) { const nx = P.x + dx, ny = P.y + (dx ? 0 : dy); if (passable(nx, ny) && !entAt(nx, ny)) { P.x = nx; P.y = ny; } } }
// 搜出：人放回去；擄人罪（重罪）。差役、兵當場拿人；鏢師、護衛跑去報官
function sackFound(g) {
  const s = sackShowing(), bs = s ? s.bags : []; if (!bs.length) return;
  for (const b of bs) { log(skTx(SACK_STR.found, { who: eName(g), name: b.n }), 'bad'); b.rep = 1; sackHome(b, 'rescued'); }
  if (typeof tyAddC === 'function') for (const b of bs) if (SEAT[b.def]) tyAddC(b.def, SACK.GRUDGE, 'kidnap', { set: 1 });
  say(g, DEF[g.def].guard ? '「人贓俱獲！跟我走一趟！」' : '「好啊！我這就去報官！」');
  addW('abduct'); S.stats.caught++;
  if (DEF[g.def].guard) return lawArrest({});
  UI.refresh();
}
// 跑條裡被看見裝袋時，law.js 的 lawCrime 已經處理了報官；這裡處理地上的袋子被人看到
function sackGround() {
  const X = S.sack; if (!X.bags.length) return;
  for (const b of X.bags) {
    if (b.world || (b.at !== 'ground' && b.at !== 'camp' && b.at !== 'on') || sackWith(b)) continue;
    const c = b.at === 'on' && skCar(b.on), at = c ? c.pos && c.pos() : b; if (!at || at.map !== mapId()) continue;
    const w = S.ents.find(e => !e.dead && e.k === 'npc' && !e.sk && e.st !== 's' && !e.follow && !isHostile(e) && !childIs(e) && sackKind(e) !== 'evil' && mdist(e, at) <= 1);
    if (!w) continue;
    if (c && c.hidden() && !b.awake) continue;   // 蓋著（板車蓋草）、沒在動：只看到一車草
    markOn(w, 'warn', 3000); say(w, '「這袋子……裡面是人！」'); log(skTx(SACK_STR.found, { who: eName(w), name: b.n }), 'bad');
    const seeYou = mdist(w, P) <= sackSeeR() && los(w.x, w.y, P.x, P.y);
    sackHome(b, 'found'); if (seeYou && !b.rep) { b.rep = 1; if (jurHere() === 'wang') addW('abduct'); }
    return;
  }
}

/* ---------- 勒贖（舊版 6.4.7：口信給家人或東家，開價三檔，當晚在岔口交錢；對方可能報官） ---------- */
function sackRansomOpen(b) {
  if (!sackAdult(b.def)) return log(childSay());
  const who = sackPayer(b), q = SACK.RANSOM.report[who], R = SACK.RANSOM;
  headOpen({ kind: 'obj', at: [P.x, P.y], title: `勒贖・${b.n}`, text: `口信送給${SK_PAYER[who]}。開多少？今晚在野徑岔口交錢。開得越高，越可能報官。`,
    opts: sackAsks(b).map((n, i) => ({ label: `開價 ${n} 兩・報官 ${Math.round((q + R.report.perStep * i) * 100)}%`, cls: 'crime', fn: () => sackRansomAsk(b, i) })) });
}
function sackRansomAsk(b, i) {
  if (!sackAdult(b.def) || S.sack.ransom.some(r => r.bid === b.id)) return false;
  const who = sackPayer(b), n = sackAsks(b)[i], rep = skRoll('rep', SACK.RANSOM.report[who] + SACK.RANSOM.report.perStep * i);
  S.sack.ransom.push({ bid: b.id, n, day: day() - (S.t % 1440 < 300 ? 1 : 0), rep: rep ? 1 : 0 });   // 凌晨開價的算前一天，當晚交（舊版 DEV-FIX-PLAY）
  favorAdd(SACK.RANSOM.favor, 'ransom', b.town);
  if (typeof tyAddC === 'function') tyAddC(b.def, SACK.GRUDGE, 'kidnap', { set: 1 });   // 家人知道人是被綁走的
  log(skTx(SACK_STR.ransomSent, { n }), 'crime'); UI.refresh(); return true;
}
// 交錢的時候：那一天的 21:00 到隔天 05:00
const sackNightOf = (r) => (day() === r.day && hour() >= 21) || (day() === r.day + 1 && hour() < 5);
function sackMeet() {
  const X = S.sack; if (!X.ransom.length) return;
  X.ransom = X.ransom.filter(r => { if (S.t > (r.day) * 1440 + 300) { log(SACK_STR.ransomLate, 'bad'); return false; } return true; });
  if (!onWild()) return;
  const A = SACK.RANSOM.at;
  for (const r of X.ransom) {
    if (!sackNightOf(r)) { if (r.on) { r.on = null; sackSync(); } continue; }
    if (!r.on) { r.on = r.rep ? [[A[0] - 1, A[1] + 1], [A[0] + 1, A[1] + 1]] : [[A[0], A[1] + 1]]; sackSync(); }
    const b = sackRec(r.bid); if (!b) continue;
    if (r.rep && mdist(P, { x: A[0], y: A[1] }) <= 3 && !r.sprung) {   // 埋伏：官差跳出來，袋子當場解開，擄人照記（差役會上前拿人）
      r.sprung = 1; log(SACK_STR.trap, 'bad');
      for (const e of S.ents) if (e.sk && e.sk.slice(0, 3) === 'pay') { markOn(e, 'warn', 4000); say(e, '「拿下！」'); }
      const near = X.bags.filter(y => sackWith(y)); for (const y of near) { log(skTx(SACK_STR.found, { who: '官差', name: y.n }), 'bad'); y.rep = 1; sackHome(y, 'rescued'); }
      const s = lawSt(); s.pend = { t: S.t, c: (s.pend ? s.pend.c : []).concat([{ id: 'abduct', dw: CHARGE.abduct.wang }]) }; S.stats.caught++; UI.stopAuto();
      X.ransom = X.ransom.filter(y => y !== r); return;
    }
  }
}
function sackPayHead(e) {
  const X = S.sack, r = X.ransom.find(y => y.on && e.sk.startsWith('pay' + y.bid + '_')); if (!r || r.rep) return;
  const b = sackRec(r.bid), here = b && sackWith(b) && sackNightOf(r);
  headOpen({ kind: 'ent', e, line: here ? '「錢在這裡。人呢？」' : '「人呢？沒見到人，錢不給。」',
    rows() { return [[{ act: 'sk_pay', label: `交人收錢・${r.n} 兩`, extra: b ? b.n : '', cls: 'crime', dis: !here }]]; },
    on: { sk_pay() { if (sackRansomPay(r)) { headClose(); say(e, '「……走吧，回家。」'); } } } });
}
function sackRansomPay(r) {
  const b = sackRec(r.bid); if (!b || !sackWith(b) || r.rep || !sackAdult(b.def)) return false;
  P.gold += r.n; S.sack.ransom = S.sack.ransom.filter(y => y !== r); sackHome(b, 'paid'); lawDeed('extort', false);
  log(skTx(SACK_STR.paid, { n: r.n, name: b.n }), 'bad'); sackSync(); UI.refresh(); return true;
}

/* ---------- 賣給後巷牙行（舊版 6.4.5 收散人：買主由牙行挑；販人一律當作有人知道；只記帳） ---------- */
function sackSell(b) {
  if (!b || b.at !== 'back' || !sackAdult(b.def) || b.seat === undefined || !yhOpen()) return false;
  const ks = Object.keys(SACK.LOOSE), buyer = ks[Math.floor(rnd() * ks.length)], n = SACK.LOOSE[buyer], X = S.sack;
  sackHome(b, 'sold'); P.gold += n;
  if (!X.sold) lawDeed('renlu_enter', true); X.sold = (X.sold || 0) + 1; lawDeed('renlu_order', true);   // 舊版 hand.js:332
  { const R = typeof rlX === 'function' ? rlX() : S.renlu; if (R) R.sold = (R.sold || 0) + 1; }   // law.js 的 rlTouched 讀它：賣過人，鴉衛與黑水不撈。檔次（tier）是販人四階的事，這裡照舊版不動
  addW('traffick'); X.ledger.push({ d: day(), n, buyer });
  const t = skTx(SACK_STR.sold, { n }); log(t, 'bad'); endTurn(); return `「收了。」領班在帳上記下一筆：第 ${X.ledger.length} 人，${n} 兩。`;
}

/* ---------- 窮奇寨：路障問賣不賣、要抽成；入了夥的可以關在窩裡或交給寨裡當肉票（evil_qq.js 的路障與窩） ---------- */
{ const qt0 = qqTollHead; qqTollHead = function (g) {
  const b = sackShowing(); if (!b || !b.kind || qqFree() || g._skNo === day()) return qt0(g);
  const fee = qqToll() * 3, one = b.bags[0];
  headOpen({ kind: 'ent', e: g, atk: 0, line: `「喲，扛的是肉票吧？賣給寨裡 ${SACK.QQ_BUY} 兩；不賣，過路抽 ${fee} 兩。」`,
    rows() { return [[{ act: 'sk_qqsell', label: `賣給寨裡・${SACK.QQ_BUY} 兩`, extra: one.n, cls: 'crime', dis: !sackAdult(one.def) }, { act: 'sk_qqcut', label: `抽成過路・${fee} 兩`, dis: P.gold < fee }, { act: 'sk_qqno', label: '不賣', extra: '照常收買路錢' }]]; },
    on: {
      sk_qqsell() { if (!sackAdult(one.def)) return; P.gold += SACK.QQ_BUY; one.den = { since: day(), ransom: day() + SACK.QQ.days, sold: 1 }; sackPut(one, 'den'); lawDeed('extort', false); headClose(); say(g, '「爽快。」'); log(`你把${one.n}賣給了窮奇寨，拿了 ${SACK.QQ_BUY} 兩。寨裡會去勒贖。`, 'crime'); UI.refresh(); },
      sk_qqcut() { if (P.gold < fee) return; P.gold -= fee; qqS().paid = day(); qqS().lift = S.t + 30; headClose(); say(g, '「掀拒馬！」'); log(`你付了 ${fee} 兩抽成，守卡的掀開了拒馬。`); qqBarSync(); UI.refresh(); },
      sk_qqno() { g._skNo = day(); qt0(g); }
    } });
}; }
// 入了夥：當家頭上多「關進窩裡」「交給寨裡勒贖」；窩裡關著的「帶走」「放人」
{ const qb0 = qqBossHead; qqBossHead = function (e, line) {
  qb0(e, line); if (!HEAD || HEAD.e !== e || evIn() !== 'qq') return;
  const r0 = HEAD.rows, X = S.sack;
  HEAD.rows = function () {
    const rs = r0.call(this), r = rs[rs.length - 1], b = sackBack();
    if (b && sackAdult(b.def)) r.push({ act: 'sk_hold', label: `關進窩裡・${b.n}`, extra: `${SACK.QQ.hold} 日免費・之後每日 ${SACK.QQ.fee} 兩`, cls: 'crime' });
    for (const d of sackOf('den').filter(x => !(x.den && x.den.sold))) {
      if (d.den.ransom === undefined) r.push({ act: 'sk_hand', arg: d.id, label: `交給寨裡勒贖・${d.n}`, extra: `寨裡開 ${sackAsks(d)[SACK.QQ.step]} 兩・你分一半`, cls: 'crime' });
      r.push({ act: 'sk_take', arg: d.id, label: `帶走・${d.n}`, dis: !!sackBack() }, { act: 'sk_rel', arg: d.id, label: `放人・${d.n}` });
    }
    return rs;
  };
  Object.assign(HEAD.on, {
    sk_hold() { const b = sackBack(); if (b && sackDenHold(b)) this.line = '「放著吧，有人看。」'; },
    sk_hand(id) { const b = sackRec(+id); if (b && sackDenHand(b)) this.line = '「口信明天就到。」'; },
    sk_take(id) { const b = sackRec(+id); if (b && !sackBack()) { delete b.den; sackPut(b, 'back'); this.line = '「帶走吧。」'; } },
    sk_rel(id) { const b = sackRec(+id); if (b) { sackHome(b, 'free'); this.line = '「放了。」'; } }
  });
}; }
function sackDenHold(b) { if (!b || b.at !== 'back' || evIn() !== 'qq' || !sackAdult(b.def)) return false; b.den = { since: day() }; sackPut(b, 'den'); sackPost(b, QQD.out); log(`你把${b.n}交給幫裡的人看著。`, 'crime'); return true; }
function sackDenHand(b) { if (!b || b.at !== 'den' || !sackAdult(b.def)) return false; b.den.ransom = day() + SACK.QQ.days; log(`你把${b.n}交給寨裡當肉票。口信明天就到。`, 'crime'); return true; }
// 家裡人貼救人的告示（舊版 evil_qq post：關在窩裡的、世界綁票的）
function sackPost(b, at, foes) {
  const q = { id: 'sk' + b.id, town: b.town === 'duyin' ? 'duyin' : 'huiyao', kind: 'rescue', enemy: 'bandit', fixed: false, prog: 0, need: 1, status: 'open',
    title: `救回${b.n}`, where: foes ? '野外：綁匪 ×2' : '斷路幫的窩', reward: SACK.WORLD.reward, due: day() + SACK.WORLD.days, sack: b.id };
  if (!S.quests.some(x => x.id === q.id)) S.quests.push(q); if (typeof questMark === 'function') questMark();
}

/* ---------- 每天：勒贖逾期、寨裡的肉票、窩的看管費、世界綁票、商旅說出去、城門加查 ---------- */
function sackDaily() {
  const X = S.sack, d = day();
  for (const b of sackOf('den')) {
    if (evIn() !== 'qq' && !b.den.sold) { log(`你不是寨裡的人了，窩裡關著的${b.n}被放了出來。`, 'bad'); sackHome(b, 'free'); continue; }
    if (b.den.ransom !== undefined && d >= b.den.ransom) {
      const who = sackPayer(b), rep = skRoll('rep', SACK.RANSOM.report[who] + SACK.RANSOM.report.perStep * SACK.QQ.step);
      if (rep) { log(`${b.n}的家人報了官，寨裡沒拿到錢，只好把人放了。`, 'bad'); sackHome(b, 'found'); continue; }
      if (b.den.sold) { log(`${b.n}的家人湊錢，從窮奇寨把人贖了回來。`); sackHome(b, 'paid'); continue; }   // 賣給寨裡的：錢你已經拿了
      const n = Math.floor(sackAsks(b)[SACK.QQ.step] * SACK.QQ.share); P.gold += n; lawDeed('extort', false);
      log(`寨裡收到了${b.n}的贖金，你那份 ${n} 兩送到了。人放回去了。`, 'bad'); sackHome(b, 'paid'); continue;
    }
    if (d - b.den.since > SACK.QQ.hold) { if (P.gold < SACK.QQ.fee) { log(`你付不出窩裡關人的錢，幫裡把${b.n}放了。`, 'bad'); sackHome(b, 'free'); } else { P.gold -= SACK.QQ.fee; log(`窩裡關人的錢：${SACK.QQ.fee} 兩。`); } }
  }
  // 世界綁票：委託過期（沒人救）家人湊錢贖回
  for (const r of X.snatch.slice()) {
    const q = S.quests.find(y => y.id === 'sk' + r.bid), b = sackRec(r.bid);
    if (!b) { X.snatch = X.snatch.filter(y => y !== r); continue; }
    if (!q || (q.due && d > q.due)) { X.snatch = X.snatch.filter(y => y !== r); log(skTx(SACK_STR.snatchBack, { name: b.n })); sackHome(b, 'rescued'); }
  }
  if ((!window.ACT_FAST && d % SACK.WORLD.every === 0) || skForce('snatch')) sackSnatch();
  for (const t of X.tell.splice(0)) { X.heat[t.town] = d + SACK.HEAT - 1; if (S.npc && S.npc.heard) S.npc.heard.push({ d, kind: 'people', text: '聽說有人在路上扛著一只會動的麻布袋。城門這幾天查得緊。' }); }
}
function sackSnatch() {
  const X = S.sack, R = twS().reg; if (!skForce('snatch') && (R.B < SACK.WORLD.b || rnd() >= SACK.WORLD.p)) return null;
  const pool = mapEnts('wild').filter(e => e.k === 'npc' && !e.dead && !e.follow && !e.sk && SEAT[e.def] && SEAT[e.def].town === 'huiyao' && SEAT[e.def].tier === 'street' && sackAdult(e.def));
  if (!pool.length) return null;
  const e = pick(pool), at = pick(SACK.WORLD.at), b = sackNew(e.def, { how: 'knock', world: 1 });
  Object.assign(b, { at: 'ground', map: 'wild', x: at[0], y: at[1], wake: 1e12 });
  X.snatch.push({ bid: b.id, foes: 0 }); sackPost(b, at, 1); log(skTx(SACK_STR.snatch, { name: b.n }), 'bad');
  sackSync(); return b;
}
// 世界綁票的地上那袋：綁匪兩個看著（到了那張圖才生出來）；打倒了才解得開
function sackSnatchFoes() {
  if (!onWild()) return;
  for (const r of S.sack.snatch) { if (r.foes) continue; const b = sackRec(r.bid); if (!b) continue; r.foes = 1; for (const [dx, dy] of [[-1, 0], [1, 0]]) { const f = spawnFoe('bandit', b.x + dx, b.y + dy); f.skGuard = b.id; } }
}
function sackRescueMenu(b, e) {
  const guards = S.ents.filter(f => !f.dead && f.skGuard === b.id);
  if (guards.length) { say(e, '（袋子扭了一下）'); return log('綁匪還守在袋子旁邊。'); }
  headOpen({ kind: 'obj', at: [e.x, e.y], title: `麻布袋・${b.n}`, text: '綁匪丟下的袋子，裡頭有人在哼。', opts: [{ label: '解開救人', fn: () => sackRescue(b) }] });
}
function sackRescue(b) {
  const X = S.sack, q = S.quests.find(y => y.id === 'sk' + b.id); X.snatch = X.snatch.filter(r => r.bid !== b.id);
  sackHome(b, 'rescued'); if (q && q.status === 'active') { q.prog = 1; q.status = 'done'; q.due = null; } else if (q) S.quests.splice(S.quests.indexOf(q), 1);
  lawDeed('rescue_captive', true); favorAdd(2, 'ev'); log(skTx(SACK_STR.rescued, { name: b.n }), 'good'); endTurn();
}
{ const ob0 = outBack; outBack = function (t0) { ob0(t0); if (S.sack) { sackSync(); sackSnatchFoes(); } }; }
// 載入、開新局：S.sack 補預設；地上的代理物件照存檔重排
{ const lf0 = loadState; loadState = function (o) { const r = lf0(o); if (r && S) { sackS(); sackSync(); } return r; }; }
{ const ng0 = newGame; newGame = function () { ng0(); sackS(); }; }

/* ---------- HUD：狀態標籤（滑過去有說明）；點一下開選單 ---------- */
{ const ct0 = campTags; campTags = function () {
  let s = ct0(); if (!S || !S.sack) return s;
  const b = sackBack();
  if (b) s += `<span class="tag" style="color:#e8c070;cursor:pointer" data-sack="1"${tipAt('sack:back')}>${SACK_STR.tag.back}${b.awake ? '・在動' : ''}</span>`;
  for (const c of SACK_CARRY) { const n = sackOn(c.id).length; if (n && skWith(c)) s += `<span class="tag" style="color:#e8c070"${tipAt('sack:' + c.id)}>${skTx(SACK_STR.tag.on, { c: c.n, n })}${c.hidden() ? '・蓋著' : ''}</span>`; }
  return s;
}; }
TIPS.sack = (w) => {
  const c = w === 'back' ? null : skCar(w), bs = c ? sackOn(c.id) : [sackBack()].filter(Boolean), b = bs[0]; if (!b) return null;
  return { t: c ? `${c.n}上 ${bs.length} 袋` : '背著人',
    what: `麻布袋裡是${bs.map(x => x.n).join('、')}。擄人是重罪。`,
    now: c ? (c.hidden() ? '蓋著：旁人只看到貨，盤查才會翻；袋子在動還是聽得到。' : '沒蓋：看得一清二楚。') + (c.id === 'cart' ? `拉車腳程 ×${SACK.CART.pace}。` : '') : `腳程 ×${SACK.BACK.pace}、疲累 ×${SACK.BACK.fat}；不能拔兵器（拔了先放下）。旁人看得見：鎮民起疑，差役與兵會走過來盤查，城門一定搜出。`,
    left: sackWakeText(b) + `；醒著每小時有 ${Math.round((c ? SACK.WAKE.tiedP : SACK.WAKE.breakP) * 100)}% 會掙脫。`,
    fix: '按 F（身邊沒別的東西時）或點這個牌子開選單：放下、補藥、勒贖、放走。後巷牙行收散人；入了窮奇寨可以關在窩裡。' };
};
document.addEventListener('click', (ev) => { const t = ev.target.closest && ev.target.closest('[data-sack]'); if (t && canAct() && sackBack()) sackMenu(sackBack()); });

/* ---------- 說明：「麻布袋」一頁（暗的一面，接在「人路」後面） ---------- */
HELP_CAT['麻布袋'] = 4;
HELP_GROUP[5].push('麻布袋'); HELP_LEAD['麻布袋'] = '把人裝袋帶走：勒贖、交寨、賣給牙行或放走；背著、放車上、搭在馬上，路上被看見會被盤查。';
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(), i = p.findIndex(x => x[0] === '人路') + 1 || p.length;
  p.splice(i, 0, ['麻布袋', kv([['這是什麼', '把打倒或迷昏的成年人裝進麻布袋帶走：勒贖、交給窮奇寨、賣給後巷牙行，或放走。孩子與少年永遠不行。麻布袋在灰窯雜貨、後巷買，3 兩'],
    ['裝袋', '對倒在地上的人按頭上的「裝袋」，跑條 10 分；看得到你的人都算目擊（擄人，重罪）'],
    ['背著', `腳程 ×${SACK.BACK.pace}、疲累 ×${SACK.BACK.fat}，不能拔兵器（拔了先放下）。按 F 或點狀態牌開選單：放下、補藥、勒贖、放走。放在地上，路過的人會解開，人回家報官`],
    ['醒來', `藥迷 4 小時、打昏 2 小時後醒，袋子會動、旁人聽得到；補一份蒙汗藥 +4 小時，一天最多 ${SACK.WAKE.redoseMax} 份。醒著每小時背著 20%、綁著 10% 掙脫，他認得你`],
    ['板車', `鹽驢棚餵驢的老人、驛站的車把式賣板車，${SACK.CART_BUY} 兩：自己拉，放兩袋、可以蓋草，腳程 ×${SACK.CART.pace}，棧道、淺水、地城進不去。空車放著太久會被拉走`],
    ['被看見', '鎮民多看兩眼（黃「？」），袋子在動就大喊報官（紅「！」）；差役、兵、鏢師走過來盤查：開袋、說是貨、塞錢（只有貪的收）、跑、動手。城門背著或沒蓋的一定搜出，蓋草的板車才有機會。邪派不查，商旅裝沒看見但會說出去（城門加查三天）。夜裡、霧、大雨看得近'],
    ['去處', '綁在營火邊（走開或 24 小時就跑）；勒贖：家人 20/30/40、東家 60/100/150 兩，當晚 21–05 在野徑岔口交錢，可能是官差埋伏；入了窮奇寨可關窩或交寨裡勒贖（分一半）；路障會問賣不賣；後巷牙行收散人（15–22 兩，販人重罪，只記帳）；放走（認得你的記仇 +3）'],
    ['對面', '灰窯有時有人被綁：委託榜貼救人的告示，打倒兩個綁匪、解開袋子；沒人救就家人湊錢贖回。殺被縛的人是重罪加重']])]);
  return p;
}; }
