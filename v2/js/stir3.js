'use strict';
/* V2-8P 外區鎮上的動靜：渡陰關、鎮西、鎮北、鎮東、鎮南五處，各八件（內容在 stir3b.js，擺設的圖在 art_stir3.js）。
 * 接在 stir.js 的 STIR 表上：臨時的人、擺設、頭上的按鈕、狀態牌那一行都是同一套；節流照 STIR_TOWN 一鎮一份。
 * 事件用資料寫，xpEv(鎮, 代號, D) 登記成 STIR['xp_' + 代號]：
 *   n 名字、tier s／m、days 幾天（預設 1）、hrs [幾點起, 幾點收]（預設 8–19；收的時候沒人管就跑 ends.none）
 *   min 市況幾級以上才出（market.js xaTier）、sky 這種天氣才出（正規式）、ssn 哪幾季
 *   cast [[鑰匙, 名字, 職稱, 樣子, x, y, 台詞, sr]…] 臨時的人；pin { 鎮民: [x, y] } 借來的鎮民；obj [[x, y, 物件, 樣子]…]
 *   act { 物件代號: { m, … } } 撞（或走過去）擺設會怎樣：grab 走過去撿起來、do 花時間處理一個、look 看一眼得到線索（t [不是, 是] 照哪一個、by 三種照答案）
 *   opts [{ at 誰頭上, ic, label, … }] 選項：gold、give [東西, 幾個]、mins、p 成數、race 那一族才有、step 要做幾次、each 一人一次、see 先看過線索、pick／cnt 選哪一個
 *   ends { ok, none, … }：t 結局那一句、P 市況、O 治安、aff { 鎮民: 好感 }、gold、item、note 隔天告示上那一行、fx 隔天的後果、good 算不算幫上忙
 *   fx：{ k: 'price', sh 店（或 'xam:攤種'）, m, n 幾天 }、{ k: 'off', tag 攤種, n }、{ k: 'say', id, t }、{ k: 'obj', x, y, o, v }
 * 擲骰：這一天第一次走在那張圖上時擲一次（六點以後、開局三天後）；人不在那張圖上，到期就安靜收場，後果照留。
 * 存檔：事件在 S.stir.ev（跟灰窯鎮同一份）；S.stir.x.xp = { day: { 鎮: 哪天擲過 }, fx: [後果…] }，用到才建。測試：window.STIR3_RAND 才會自己生。 */

Object.assign(STIR_TOWN, {
  duyin: { map: 'guandao', out: [35, 39], board: [35, 41] },
  zhenxi: { map: 'zhenxi', out: [24, 40], board: [12, 43] },
  zhenbei: { map: 'zhenbei', out: [81, 35], board: [82, 29] },
  zhendong: { map: 'zhendong', out: [84, 36], board: [85, 17] },
  zhennan: { map: 'zhennan', out: [83, 33], board: [79, 26] }
});
// 外區只在玩家到的那天擲，上限比灰窯鎮（天天擲）高
const XP = { cap: .5, mCap: .3, perTown: 2, w: .09, wxw: .3, first: 4, hrs: [8, 19] };
const XP_TOWNS = Object.keys(STIR_TOWN).filter(t => t !== 'huiyao');
for (const t of XP_TOWNS) Object.assign(STIR_TOWN[t], { cap: XP.cap, mCap: XP.mCap, perTown: XP.perTown });
const xpX = () => stS().x.xp || (stS().x.xp = { day: {}, fx: [] });
const xpAt = () => XP_TOWNS.find(t => STIR_TOWN[t].map === mapId());
const xpFx = (k) => (S && S.stir && S.stir.x.xp ? S.stir.x.xp.fx.filter(f => f.k === k && f.d0 <= day() && f.d1 >= day()) : []);

/* ---------- 登記 ---------- */
function xpEv(at, id, D) {
  const T = STIR_TOWN[at], key = 'xp_' + id;
  for (const [k, n, role, look, , , lines] of D.cast || []) DEF['stir_' + key + '_' + k] = stDef('stir_' + key + '_' + k, n, role, look, lines, { pos: T.out, sched: [[0, T.out[0], T.out[1], 1]], lookAsIs: 1 });
  STIR[key] = Object.assign({ days: 1, hrs: XP.hrs, min: 1, xp: 1 }, D, { src: 'town', at, town: at, map: T.map, bld: key, pins: D.pin || {},
    p: () => (xpAuto() && xpCan(key) ? (D.sky && !D.sky.test('clear') ? XP.wxw : XP.w) * (evtBusy(at) ? .5 : 1) : 0),
    start(ev) { Object.assign(ev.d, { up: 0, done: {}, g: [], no: [], k: 0, see: 0, tr: {}, r: ri(0, 2) }); xpTick(ev); },
    tick: xpTick, want: xpWant, btn: xpBtn,
    neglect(ev) { xpApply(ev, 'none', mapId() !== T.map || P._away); } });
  // 人擺出來的鐘點才借走鎮民
  Object.defineProperty(STIR[key], 'pin', { get() { const ev = stOn(key); return ev && ev.d.up ? D.pin : undefined; } });
}
const xpAuto = () => !window.STIR_OFF && (!window.ACT_FAST || !!window.STIR3_RAND) && day() >= XP.first;
function xpCan(id) {
  const D = STIR[id];
  return hour() < D.hrs[1] - 2 && xaTier(D.at) >= D.min && (!D.sky || D.sky.test(SHL_TIME.weatherHere(S.t))) && (!D.ssn || D.ssn.includes(SHL_TIME.seasonOf(S.t)));
}

/* ---------- 開場、收場、每一步 ---------- */
const xpCell = (D, i) => K(D.obj[i][0], D.obj[i][1]);
// 現在擺在地上的那幾樣（被節慶的東西佔了格子的、處理掉的不算）
const xpShown = (ev) => (STIR[ev.id].obj || []).map((o, i) => i).filter(i => !ev.d.no.includes(i) && !(STIR[ev.id].count && i >= STIR[ev.id].count + ev.d.r));
function xpUp(ev) {
  const D = STIR[ev.id], d = ev.d; d.up = 1;
  d.no = (D.obj || []).map((o, i) => i).filter(i => OB[xpCell(D, i)] || (XP_W32.includes(D.obj[i][2]) && OB[xpCell(D, i) + 1]));
  for (const i of xpShown(ev)) { const [x, y, o] = D.obj[i]; if (!ODEF[o].b) continue;
    OB[K(x, y)] = o; if (XP_W32.includes(o)) OB[K(x + 1, y)] = O.WIDE;
    for (const e of S.ents.concat([P])) if (e.y === y && !e.dead && (e.x === x || (e.x === x + 1 && XP_W32.includes(o)))) { placeNear(e, x, y + 1); e._path = null; }
    OB[K(x, y)] = 0; if (XP_W32.includes(o)) OB[K(x + 1, y)] = 0; }
  // 擺設先寫進地圖，人才不會站進去
  stirSync();
  (D.cast || []).forEach(([k, , , , x, y, , sr]) => { if (!d.done[k]) stSpawn(ev, 'stir_' + ev.id + '_' + k, x, y, { ck: k, sr: sr || 'stand', mute: xpHas(D, k) ? 0 : 1 }); });
  if (!P._away && inTown(P.x, P.y)) log(D.hello, 'sys');
}
function xpTick(ev) {
  const D = STIR[ev.id], h = hour(), on = h >= D.hrs[0] && h < D.hrs[1];
  if (on && !ev.d.up) xpUp(ev);
  if (!on && ev.d.up) { ev.d.up = 0; for (const e of S.ents) if (e.sev === ev.key) e.gone = e.dead = 1; }
  if (h >= D.hrs[1] && day() >= ev.until) return stirEnd(ev, 'neglect');
}
// 走到要撿的東西上頭：一腳踩到就撿（走路有半步的，不能等 tick）
function xpGrab() {
  const h = xpHit(P.x, P.y); if (h && h[2] && h[2].m === 'grab' && !h[0].d.g.includes(h[1])) xpDone(...h);
}
{ const M0 = tryMove; tryMove = function () { const r = M0.apply(this, arguments); if (r && S.stir) xpGrab(); return r; }; }
function xpWant(ev) {
  const D = STIR[ev.id], out = []; if (!ev.d.up) return out;
  for (const i of xpShown(ev)) { const [x, y, o, v] = D.obj[i], A = D.act && D.act[o], hit = ev.d.g.includes(i); if (hit && (!A || A.to === undefined)) continue;
    out.push([x, y, o, hit ? A.to : v || 0]); if (XP_W32.includes(o)) out.push([x + 1, y, O.WIDE]); }
  return out;
}

/* ---------- 選項與擺設 ---------- */
const xpHas = (D, who) => (D.opts || []).some(o => o.at === who || (Array.isArray(o.at) && o.at.includes(who)));
const xpP = (p) => (p === 'talk' ? stTalk() : clamp(p.b + (attrVal(p.a) - 10) * .05 + (p.f ? profLv(p.f) * .006 : 0), .1, .95));
const xpMins = (m) => (m >= 60 ? `${m / 60} 小時` : m === 30 ? '半小時' : `${m} 分鐘`);
// 花時間的先跑條；事情辦完才過時間，免得過到收場的鐘點把自己做完的事吃掉
const xpGo = (mins, label, fn) => (mins ? actRing(mins, label, () => { fn(); passTime(mins, {}); }) : (fn(), endTurn()));
function xpBtn(ev, e) {
  const D = STIR[ev.id], d = ev.d, who = e.sev ? e.ck : e.def;
  return (D.opts || []).map((o, i) => [o, i]).filter(([o]) => (o.at === who || (Array.isArray(o.at) && o.at.includes(who))) && (!o.race || P.race === o.race)).map(([o, i]) => {
    const p = o.p && xpP(o.p), tried = p && d.tr[i] === day(), need = o.see && !d.see, poor = o.gold && P.gold < o.gold, lack = o.give && countItem(o.give[0]) < o.give[1];
    const ex = [o.mins && xpMins(o.mins), o.give && lack && `缺${ITEMS[o.give[0]].n}`, poor && '銀兩不夠', need && o.see, tried && '今天說不動了', o.step && d.k ? `做了 ${d.k}／${o.step}` : '', o.extra].filter(Boolean).join('・');
    return { ic: o.ic, label: o.label + (o.gold ? `・${o.gold} 兩` : '') + (p ? ` ${stPc(p)}` : ''), extra: ex, dis: !!(tried || need || poor || lack), fn: () => xpGo(o.mins, o.label, () => xpOpt(ev, o, i, e)) };
  });
}
function xpOpt(ev, o, i, e) {
  const d = ev.d; if (!stEv(ev.key)) return;
  if (o.p && !roll(xpP(o.p))) { d.tr[i] = day(); if (o.p === 'talk') gainProf('shuo', 3, 20); return stLose(e, o.miss); }
  if (o.gold) P.gold -= o.gold;
  if (o.give) takeItems(o.give[0], o.give[1]);
  if (o.item) addItem(o.item[0], o.item[1]);
  if (o.p === 'talk') gainProf('shuo', 6, 20); else if (o.mins) gainProf('fuz', 1);
  if (o.each) {
    d.done[e.ck] = 1; d.k++; stWin(e, o.say, `${d.k}／${o.at.length}`); e.sr = 'leave';
    if (d.k < o.at.length) return;
  } else if (o.step && ++d.k < o.step) return stWin(e, o.say, `${d.k}／${o.step}`);
  const D = STIR[ev.id], n = xpShown(ev).length;
  xpSettle(ev, o.pick !== undefined ? (o.pick === d.r ? 'ok' : 'wrong') : o.cnt !== undefined ? (o.cnt + D.count === n ? 'ok' : 'wrong') : o.res || 'ok', e);
}
// 處理好一樣擺設；同一種都處理完就收場
function xpDone(ev, i, A) {
  const D = STIR[ev.id], o = D.obj[i]; ev.d.g.push(i);
  const all = xpShown(ev).filter(j => D.obj[j][2] === o[2]), n = all.filter(j => ev.d.g.includes(j)).length;
  UI.float(o[0], o[1], A.find ? (i === ev.d.r ? '找到了' : '沒有') : `${n}／${all.length}`, '#ffe27a');
  if (A.find ? i === ev.d.r : n >= all.length) return xpSettle(ev, A.res || 'ok');
  log(A.say, 'sys'); stirSync();
}
function xpSettle(ev, res, e) {
  const D = STIR[ev.id], E = D.ends[res];
  if (e) UI.float(e.x, e.y, res === 'wrong' ? '弄錯了' : '成了', res === 'wrong' ? '#ee6a5c' : '#8fd07f');
  if (e && E.say) say(e, E.say);
  xpApply(ev, res); stirEnd(ev, res === 'ok' || E.good ? 'ok' : 'quiet');
}
// 撞到的那格是哪件事的哪一樣
function xpHit(x, y) {
  for (const ev of (S.stir && S.stir.ev) || []) { const D = STIR[ev.id]; if (!D.xp || !ev.d.up || D.map !== mapId()) continue;
    const i = xpShown(ev).find(i => D.obj[i][0] === x && D.obj[i][1] === y); if (i !== undefined) return [ev, i, D.act && D.act[D.obj[i][2]]]; }
  return null;
}
function xpUse(x, y) {
  const h = xpHit(x, y), t = ODEF[OB[K(x, y)]]; if (!h || !h[2] || h[1] !== undefined && h[0].d.g.includes(h[1])) return UI.info(t.n, t.t);
  const [ev, i, A] = h;
  if (A.m === 'look') { const s = A.by ? A.by[ev.d.r] : A.t[i === ev.d.r ? 1 : 0]; ev.d.see = 1; if (ev.d.sn !== i) { ev.d.sn = i; log(s, 'sys'); } return UI.info(t.n, s); }
  if (A.m !== 'do') return UI.info(t.n, t.t);
  const own = A.race && P.race === A.race[0], lack = !own && A.give && countItem(A.give[0]) < A.give[1], p = !own && A.p && xpP(A.p);
  UI.choice(t.n, own ? A.race[1] : A.ask, [[(lack ? `缺${ITEMS[A.give[0]].n}：` : '') + A.label + (p ? ` ${stPc(p)}` : '') + `（${xpMins(own ? 2 : A.mins)}）`, () => {
    if (lack) return log(`身上沒有${ITEMS[A.give[0]].n}。`, 'bad');
    xpGo(own ? 2 : A.mins, A.label, () => { if (!stEv(ev.key)) return; if (p && !roll(p)) return stLose([x, y], A.miss); if (A.give && !own) takeItems(A.give[0], A.give[1]); gainProf('fuz', 1); xpDone(ev, i, A); }); }]]);
}
const xpHint = (k) => {
  const x = k % MW, y = (k / MW) | 0, h = xpHit(x, y), A = h && !h[0].d.g.includes(h[1]) && h[2];
  return { how: A && A.m === 'grab' ? '走上去' : '撞上去', act: A ? (A.m === 'grab' ? A.label || '撿起來' : A.m === 'look' ? '細看' : A.label) : '看', t: A && A.mins ? xpMins(A.mins) : '', st: '', off: false };
};
for (const o of XP_OBJ) Object.assign(ODEF[o], { use: xpUse, hint: xpHint });

/* ---------- 後果 ---------- */
function xpPush(t, n) {
  if (n > 0 || !XAM_P[t]) return n > 0 ? xamPush(t, n) : twShift('P', n, t);
  // xamPush 只收正的
  xamP(t); xamS().pu[t] = (xamS().pu[t] || 0) + n;
}
function xpApply(ev, res, away) {
  const D = STIR[ev.id], E = D.ends[res], X = xpX(), d = day();
  if (!away) log(E.t, E.good || res === 'ok' ? 'good' : res === 'none' ? 'sys' : 'bad');
  if (E.gold) P.gold += E.gold;
  if (E.item) addItem(E.item[0], E.item[1]);
  if (E.P) xpPush(D.at, E.P);
  if (E.O) { if (TW_IDS.includes(D.at)) twShift('O', E.O, D.at); else xpPush(D.at, E.O); }
  for (const id in E.aff || {}) { const e = stNpc(id); if (e) e.aff = clamp((e.aff || 0) + E.aff[id], -100, 100); }
  for (const f of (E.fx || []).concat([{ k: 'note', t: E.note }])) {
    if (f.k === 'off') for (const j of [0, 1]) { const O_ = xamS().out, id = `xam_${D.at}_${f.tag}${j}`; O_[id] = Math.max(O_[id] || -99, d + (f.n || 1) - 9); }
    // 攤主不來的天數記在 market.js 自己的帳上，這裡只留給告示看
    X.fx.push(Object.assign({ at: D.at, d0: d + 1, d1: d + (f.n || 1) }, f));
  }
}
// 放最前面：plague 測試把最後一個當成時疫的加價
PRICE_MULTS.unshift((e) => {
  let m = 1; const sh = shopOf(e); for (const f of xpFx('price')) if ((f.sh === sh || (sh && f.sh.startsWith('xam:') && sh.startsWith(`xam_${f.at}_${f.sh.slice(4)}`)))) m *= f.m;
  return m;
});
{ const G0 = greetLine; greetLine = function (e) { const f = e && e.k === 'npc' && !P.wanted && xpFx('say').find(f => f.id === e.def); return f ? f.t : G0.apply(this, arguments); }; }
{ const W0 = stWant; stWant = function () { const a = W0(); for (const f of xpFx('obj')) if (STIR_TOWN[f.at].map === CUR_MAP && (!OB[K(f.x, f.y)] || OB[K(f.x, f.y)] === f.o)) a.push([f.x, f.y, f.o, f.v || 0]); return a; }; }

/* ---------- 一天一次：到期、擲骰、昨天的後果說一句 ---------- */
{ const DW0 = dawn; dawn = function () {
  DW0(); if (!S.stir) return;
  for (const ev of S.stir.ev.slice()) if (STIR[ev.id].xp && ev.until < day()) stirEnd(ev, mapId() === STIR[ev.id].map && !P._away ? 'neglect' : 'let');
  if (S.stir.x.xp) S.stir.x.xp.fx = S.stir.x.xp.fx.filter(f => f.d1 >= day());
}; }
function xpStep() {
  const at = xpAt(); if (!at || P._away) return;
  if (inTown(P.x, P.y) && hour() >= 6) for (const f of xpFx('note')) if (f.at === at && !f.told) { f.told = 1; log(f.t, 'sys'); }
  if (!xpAuto() || hour() < 6 || xpX().day[at] === day()) return;
  xpX().day[at] = day(); stirRoll(at);
}
{ const M0 = mapTick; mapTick = function (o) { M0(o); hookRun(xpStep); }; }

/* ---------- 告示、打聽、亮著的擺設 ---------- */
const xpNews = (at) => ((S.stir && S.stir.ev) || []).filter(v => STIR[v.id].at === at).map(v => '今天：' + STIR[v.id].rumor).concat(xpFx('note').filter(f => f.at === at).map(f => f.t));
// 市口那塊牌子底下多幾行；路牌的字在 SIGNS、鎮東的在 ZD_BOARD_T，看的那一下才接上去
{ const IO0 = interactObj; interactObj = function (x, y) {
  const at = xpAt(), b = at && STIR_TOWN[at].board, N = b && b[0] === x && b[1] === y ? xpNews(at) : []; if (!N.length) return IO0(x, y);
  const k = K(x, y), o = OB[k]; if (o !== O.SIGN && o !== O.ZD_BOARD) return UI.info(ODEF[o].n, [ODEF[o].t, '', ...N].join('\n'));
  const T = o === O.SIGN ? SIGNS : ZD_BOARD_T, s0 = T[k];
  T[k] = [s0 || '', '', ...N].join('\n'); try { return IO0(x, y); } finally { T[k] = s0; }
}; }
{ const N0 = tcNews; tcNews = function (e) { const at = xpAt(), n = at ? xpFx('note').filter(f => f.at === at).map(f => ({ t: `「${f.t}」` })) : []; return n.length ? n.slice(0, 1).concat(N0(e).filter(x => !/太平得很/.test(x.t))).slice(0, 4) : N0(e); }; }
{ const SY0 = stirSync; stirSync = function () {
  if (S && !OBJSPR[XP_OBJ[0]]) buildXpSprites();
  SY0(); if (!S) return;
  for (let i = LIGHTS.length - 1; i >= 0; i--) if (LIGHTS[i].xp) LIGHTS.splice(i, 1);
  if (S.stir) for (const ev of S.stir.ev) if (STIR[ev.id].xp && STIR[ev.id].map === CUR_MAP) for (const [x, y, o, v] of xpWant(ev)) if (XP_LIT[o] && (XP_LIT[o] === 'v' ? v : 1)) LIGHTS.push({ x, y, r: 3.4, o: 0, xp: 1 });
}; }
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(), a = p.find(q => q[0] === '鎮上的事');
  if (a) a[1] += kv([['外頭的城鎮', '渡陰關、鎮西、鎮北、鎮東、鎮南也會出事，多半在新市場。頭上有「！」的人撞上去；地上的東西走過去撿，或撞上去看。隔天市口的牌子會寫後來怎樣，價錢、攤子、人的臉色也會跟著變']]);
  return p;
}; }
