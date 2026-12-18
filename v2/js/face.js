'use strict';
/* 第 39 批 9B 勢力事件：開局第 7 天起，每隔 4–7 天世界上某一家勢力出一件事（同時最多兩件、同一張圖最多一件；不跟大事、這一區的事、節慶搶同一張圖）。
 * 人不在那張圖也照常開始、結束。提示各一次：傳聞、天下圖上一個「勢」、訊息列一句；不開視窗。
 * 登記（docs/specs/batch39/api_9B.md）：feDef(id, { f: [勢力…], n, w, days, at: { 圖: [x, y] }, ok(d, m), what, props, crew, acts, use, hint, end })
 *   props：[[dx, dy, 物件, 樣子]]（離 at 的位移）；crew：[[角色代號, dx, dy, { n, role, look, lines }]]；acts(ev, e) → [{ label, extra, dis, fn(ev, e) → 一句話 }]（頭上的鈕）；
 *   use(ev, i, x, y)：撞擺設（第 i 件）；end(ev) → { line, fx: [痕跡…] }（ev.res：玩家怎麼插手的，沒插手是 null）。
 * 痕跡（S.face.fx，到期自己還原，讀檔照樣在）：{ k: 'price', shop, mult, days } 那家店的價錢乘幾成；{ k: 'stock', shop, id, n, p, days } 店裡多一樣貨；
 *   { k: 'guard', f, m, days } 那張圖事件的地方多一個這家的哨兵。事件進行中也可以有痕跡（start 回傳），事件一結束就收。
 * 存檔 S.face = { day 結算到哪天, next 下一件最早哪天, seq, on: [{ id, key, m, d0, d1, res, st }], hist: [], fx: [] }。
 * 測試鉤：window.FE_OFF 關掉排程；ACT_FAST 底下預設不排，除非 window.FE_RAND；window.FE_FORCE = { id, m } 下一個清晨直接開那一件；feStart(id, m) 直接開。 */
// FE_IDS：這裡登的臨時的人（evt_feud.js 也有 fe_ 開頭的兵，只認這張單）
const FE = {}, FE_IDS = new Set(), FE_CFG = { first: 7, gap: [4, 7], max: 2, hist: 30 };
function feDef(id, o) {
  const D = FE[id] = Object.assign({ id, w: 1, days: 2, props: [], crew: [] }, o);
  for (const m in D.at) {   // 臨時的人：每張圖各一份（作息照那張圖的位置；讀檔時人還在地上，所以一開始就登記）
    const [ax, ay] = D.at[m];
    for (const [r, dx, dy, d] of D.crew) { const id2 = `fe_${r}_${m}`, x = ax + dx, y = ay + dy; FE_IDS.add(id2); DEF[id2] = Object.assign({ id: id2, job: 'trader', temper: 'quiet', lvl: 4, per: 3, brave: 1 }, d, { pos: [x, y], sched: [[0, x, y, 0]], map: m }); }
    for (const f of D.f) { const id2 = `fe_guard_${f}_${m}`, G = FE_GUARD[f]; if (G && !DEF[id2]) FE_IDS.add(id2), DEF[id2] = Object.assign({ id: id2, job: 'soldier', temper: 'alert', lvl: 6, per: 5, brave: 1 }, G, { pos: [ax - 2, ay + 2], sched: [[0, ax - 2, ay + 2, 2]], map: m }); }
  }
  return D;
}
// 哨兵的樣子（痕跡 guard）：各家一個
const FE_GUARD = {
  dawn: { n: '破曉的哨兵', role: '破曉・加崗', look: { head: 'helmet', hair: '#2a2622', skin: 2, body: 'leather', cloth: '#6a4a2a', pants: '#3a2e24', hand: 'spear' }, lines: ['「這幾天加了崗。」', '「走你的路。」', '「營裡新來的，站得直著呢。」'] },
  star: { n: '天星的護院', role: '天星・看貨', look: { head: 'futou', hair: '#222', skin: 1, body: 'robe', cloth: '#3a5a9a', trim: '#f2d040', hand: 'sword' }, lines: ['「貨在這兒，別靠太近。」', '「管事叫我盯著。」'] },
  hs: { n: '黑水的眼線', role: '黑水・盯著', look: { head: 'hood', hair: '#222', skin: 2, body: 'tunic', cloth: '#24343c', pants: '#2a2622' }, lines: ['「……」', '「看什麼看。」', '「這幾天風緊。」'] }
};
function feS() {
  const X = S.face || (S.face = {}); for (const k of ['on', 'hist', 'fx']) if (!X[k]) X[k] = [];
  if (X.day === undefined) X.day = day(); if (!X.next) X.next = FE_CFG.first; if (!X.seq) X.seq = 0;
  return X;
}
const feOn = () => (S && S.face ? S.face.on : []);
const feAt = (m) => feOn().find(ev => ev.m === m) || null;
const feLeft = (ev) => ev.d1 - day();
const feOff = () => !!(window.FE_OFF || (window.ACT_FAST && !window.FE_RAND));
const feMapN = (m) => (MAPS[m] ? MAPS[m].name : m);
const feFacN = (D) => D.f.map(f => (typeof fqName === 'function' ? fqName(f) : f)).join('、');
// 這張圖現在能不能開：別的勢力事件、大事、這一區的事、那鎮今天過節都讓開
function feFree(m, d) {
  if (feAt(m)) return false;
  const T = MAPS[m] && MAPS[m].town, tid = T && T.id;
  if (typeof evtNow === 'function' && evtNow() && tid && EVT_DEFS[evtNow().key].towns(evtNow()).includes(tid)) return false;
  if (typeof revtOfMap === 'function' && revtOfMap(m)) return false;
  if (tid && typeof festsOf === 'function' && FEST_IN[tid] && festsOf((d - 1) * 1440 + 720, tid).length) return false;
  return true;
}
function feStart(id, m, d) {
  const X = feS(), D = FE[id]; d = d || day(); if (!D || !D.at[m]) return null;
  const ev = { id: 'fe' + (++X.seq), key: id, m, d0: d, d1: d + D.days, res: null, st: {} };
  X.on.push(ev);
  for (const x of (D.start && D.start(ev)) || []) feFx(x, ev);
  log(`【勢力】${feMapN(m)}：${D.what}`, 'sys');
  UI.refresh(); return ev;
}
// 了結：玩家插手（res）或到期；留下痕跡
function feEnd(ev, res) {
  const X = feS(), D = FE[ev.key]; if (!X.on.includes(ev)) return;
  if (res !== undefined) ev.res = res;
  X.on.splice(X.on.indexOf(ev), 1); X.fx = X.fx.filter(x => x.ev !== ev.id);
  const r = (D.end && D.end(ev)) || { line: `${feMapN(ev.m)}的${D.n}過去了。` };
  for (const x of r.fx || []) feFx(x);
  X.hist.unshift({ key: ev.key, m: ev.m, d0: ev.d0, d1: day(), res: ev.res, line: r.line }); X.hist.length = Math.min(X.hist.length, FE_CFG.hist);
  log(`【勢力】${r.line}`, ev.res ? 'good' : 'sys');
  feFxSync(); UI.refresh();
}
// 一個清晨：到期的了結，再看要不要開新的
function feDay(d) {
  const X = feS();
  for (const ev of X.on.slice()) if (d >= ev.d1) feEnd(ev);
  const F = window.FE_FORCE; if (F) { window.FE_FORCE = null; feStart(F.id, F.m || Object.keys(FE[F.id].at)[0], d); return; }
  if (d < Math.max(X.next, FE_CFG.first) || X.on.length >= FE_CFG.max || feOff()) return;
  const pool = []; for (const id in FE) { const D = FE[id]; for (const m in D.at) if (feFree(m, d) && (!D.ok || D.ok(d, m)) && !X.on.some(e => e.key === id)) pool.push([id, m, D.w]); }
  if (!pool.length) return;
  let u = wr('fe:pick', d, 0) * pool.reduce((s, x) => s + x[2], 0), c = pool[0]; for (const x of pool) if ((u -= x[2]) < 0) { c = x; break; }
  feStart(c[0], c[1], d);
  X.next = d + FE_CFG.gap[0] + Math.floor(wr('fe:gap', d, 0) * (FE_CFG.gap[1] - FE_CFG.gap[0] + 1));
}
function feDawn() { const X = feS(); for (let n = 0; X.day < day() && n < 60; n++) feDay(++X.day); X.day = Math.max(X.day, day()); feFxSync(); }
{ const D0 = dawn; dawn = function () { D0(); if (S && !S.over) feDawn(); }; }

/* ---------- 痕跡 ---------- */
function feFx(x, ev) {
  const X = feS(), until = ev ? ev.d1 : day() + (x.days || 3) - 1;
  // 同一家店同一樣貨還在架上：只把日子往後延，不另記一筆（換日一天會叫好幾次；不然架上同一樣貨重複好幾列）
  const old = x.k === 'stock' && X.fx.find(y => y.k === 'stock' && y.shop === x.shop && y.id === x.id && y.until >= day());
  if (old) { old.until = Math.max(old.until, until); old.n = Math.max(old.n, x.n); } else X.fx.push(Object.assign({}, x, ev ? { ev: ev.id, until } : { until }));
  feFxSync();
}
const feFxNow = (k) => (S && S.face ? S.face.fx.filter(x => x.k === k && x.until >= day()) : []);
PRICE_MULTS.push((e) => { const sh = e && shopOf(e); if (!sh || !S || !S.face) return 1; let m = 1; for (const x of feFxNow('price')) if (x.shop === sh) m *= x.mult; return m; });
// 多的貨：寫進那家店的貨單（帶記號，到期拿掉）；今天的架上也補上
function feFxSync() {
  if (!S) return; const X = S.face; if (X) X.fx = X.fx.filter(x => x.until >= day());
  for (const sh in SHOPS) if (SHOPS[sh].stock) SHOPS[sh].stock = SHOPS[sh].stock.filter(r => !r.fe);
  for (const x of feFxNow('stock')) {
    const sp = SHOPS[x.shop]; if (!sp || !ITEMS[x.id]) continue; const row = [x.id, x.n, x.p || Math.max(1, Math.round((ITEMS[x.id].v || 5) * 1.5))]; row.fe = 1; sp.stock.push(row);
    const st = S.shops && S.shops[x.shop]; if (st && !x.put) { const r0 = st.find(r => r.id === x.id); if (r0) r0.n = Math.max(r0.n, x.n); else st.push({ id: x.id, n: x.n }); x.put = 1; }   // 架上已有這樣貨就補到那個數，不另加一列（每三天開窯一次，不然架子越來越長）
  }
}
{ const L0 = loadState; loadState = function () { const r = L0.apply(this, arguments); if (r) feFxSync(); return r; }; }
{ const N0 = newGame; newGame = function () { const r = N0.apply(this, arguments); feFxSync(); return r; }; }

/* ---------- 地圖上：擺設、事情裡的人、加的哨兵（照 hwx_fest.js hwxObjs） ---------- */
let FE_CELLS = {};
function feSync() {
  const ev = feAt(CUR_MAP), D = ev && FE[ev.key], want = []; FE_CELLS = {};
  if (ev) { const [ax, ay] = D.at[ev.m]; (typeof D.props === 'function' ? D.props(ev) : D.props).forEach((p, i) => { if (!p) return; const [dx, dy, o, v] = p; want.push([ax + dx, ay + dy, o, v || 0]); FE_CELLS[K(ax + dx, ay + dy)] = i; }); }
  hwxObjs('fe', want);
  const ids = new Set(ev ? D.crew.filter(c => !(D.crewOn && !D.crewOn(ev, c[0]))).map(c => `fe_${c[0]}_${ev.m}`) : []);
  for (const x of feFxNow('guard')) if (x.m === CUR_MAP) ids.add(`fe_guard_${x.f}_${x.m}`);
  for (const e of S.ents.slice()) if (FE_IDS.has(e.def) && !ids.has(e.def) && !(HEAD && HEAD.e === e)) S.ents.splice(S.ents.indexOf(e), 1);
  for (const id of ids) if (DEF[id] && !S.ents.some(e => e.def === id)) { const n = mkNpc(DEF[id]); n.id = id; S.ents.push(n); placeNear(n, DEF[id].pos[0], DEF[id].pos[1]); }
}
{ const fs0 = festSync; festSync = function () { fs0(); if (!S || !P || !OB) return; feSync(); }; }
const feCellEv = (x, y) => { const ev = feAt(CUR_MAP); return ev && FE_CELLS[K(x, y)] !== undefined ? [ev, FE_CELLS[K(x, y)]] : null; };
for (const o of [O.FE_PROP, O.FE_GLOW]) Object.assign(ODEF[o], {
  use(x, y) { const c = feCellEv(x, y); if (!c) return; const D = FE[c[0].key]; if (D.use) D.use(c[0], c[1], x, y); else UI.info(D.n, D.what); },
  hint(k, x, y) { const c = feCellEv(x, y); if (!c) return null; const D = FE[c[0].key]; return (D.hint && D.hint(c[0], c[1])) || { how: '撞上去', act: '看看', t: '', st: `${D.n}・還有 ${feLeft(c[0])} 天`, off: false }; }
});
// 事情裡的人：頭上的鈕
const feEntEv = (e) => { const ev = e && FE_IDS.has(e.def) && feAt(CUR_MAP); return ev && DEF[e.def] && DEF[e.def].map === ev.m && !/^fe_guard_/.test(e.def) ? ev : null; };
const feActs = (e) => { const ev = feEntEv(e), D = ev && FE[ev.key]; return D && D.acts && !ev.res ? D.acts(ev, e) || [] : []; };
for (let i = 0; i < 4; i++) HB['fe' + i] = ['ui_quest', '插手'];
{ const to0 = talkOpts; talkOpts = function (e, sub, atk) {
  const o = to0(e, sub, atk); if (sub || e.k !== 'npc' || e.st === 's') return o;
  feActs(e).forEach((a, i) => o.splice(Math.min(1 + i, o.length), 0, { act: 'fe' + i, label: a.label, extra: a.extra || '', dis: !!a.dis, cls: a.cls }));
  return o;
}; }
{ const ip0 = interactPanel; interactPanel = function (e, line) {
  ip0(e, line); if (!HEAD || HEAD.e !== e || !HEAD.on) return;
  const ev = feEntEv(e); if (!ev) return;
  feActs(e).forEach((a, i) => { HEAD.on['fe' + i] = function () { const r = a.fn(ev, e); if (r && HEAD === this) this.line = r; UI.refresh(); }; });
}; }

/* ---------- 告知：傳聞、天下圖 ---------- */
RUMOR_NAME.fe = '勢力';
{ const R0 = rumorNew; rumorNew = function () {
  const sk = (ev) => `fe:${ev.key}:${ev.m}:${ev.d0}`, ev = feOn().find(ev => !S.npc.heard.some(h => h.sk === sk(ev)));
  if (ev) { const D = FE[ev.key], r = { d: day(), kind: 'fe', sk: sk(ev), text: `聽說${feMapN(ev.m)}${D.rumor || D.what}` }; S.npc.heard.push(r); if (S.npc.heard.length > 30) S.npc.heard.shift(); return r; }
  return R0();
}; }
WM.MARKS.push((m) => { const ev = feAt(m); return ev ? [{ c: '#c8a0e0', t: '勢', n: `${feMapN(m)}：${FE[ev.key].n}（${feFacN(FE[ev.key])}・還有 ${feLeft(ev)} 天）` }] : []; });
