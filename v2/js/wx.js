'use strict';
/* V2-JB 天候加深：風四級、八種天況還缺的、颶風、寒流、熱旱、雷雨季、預兆，以及這些的畫面。
 * 風級與連日天象一律問舊版 SHL_TIME（time.js 的 windAt、wxEventAt、forecast、stormWindow，種子決定），不另擲；數字讀 SHL_DATA.WX、字串讀 WX_STR。
 * 「會不會出事」（迷路、雷擊、野火）才在當下擲 rnd()。clime.js（寒意、腳程）、camp.js（燒柴、生火、露宿風險）直接改；其餘用包的。
 * 存檔 S.wx = { said 上次說過的天象階段, clr { se 颶風最後一天, d 清開的倒木 }, told { 鎮民: 天候日 }, sky 看天色得熟練的日, heat 熱症累計的日,
 *   ban 給過橫幅的天象, blaze 野火 { m, c 格, until }, storm 今天說過雷陣雨的天候日 }，缺了就補。
 * 測試鉤：window.WX_FORCE = { wind 0–3, dir 'E'|'S'|'W'|'N', kind 天況代號, event 天象（null＝沒有）, phase, day, roll, u }。
 *   ACT_FAST 下沒有 WX_FORCE 時，這一項的玩法效果全部關著（當作無風、沒有天象）；roll: true 才會擲迷路、雷擊、野火、颶風出鎮的二次確認；u 固定那一擲。 */
Object.assign(O, { WX_LOG: 700 });
ODEF[O.WX_LOG] = { n: '倒木', b: true, s: false, l: 0, t: '颶風颳倒的樹，連根帶葉橫在野徑上。' };
const WXJ = SHL_DATA.WX, WXST = SHL_DATA.WX_STR, WXW = WXJ.WIND;
const wxFill = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => (o && o[k] !== undefined ? o[k] : m));
const wxKind = (k) => WXST.kinds[k] || k;
function wxS() { const x = S.wx || (S.wx = {}); if (!x.clr) x.clr = { se: -1, d: [] }; if (!x.told) x.told = {}; if (x.said === undefined) x.said = ''; return x; }

/* ---------- 測試鉤與開關 ---------- */
let WXF_KEY = '';
function wxForceSync() {
  const f = window.WX_FORCE, key = f ? JSON.stringify(f) : '';
  if (key === WXF_KEY || !S) return; WXF_KEY = key;
  if (!f) { SHL_TIME._force({}); return; }
  const o = {}, wd = SHL_TIME.wdayOf(S.t), d = f.day || 1, ph = f.phase || 'strike';
  if (f.kind) o.wx = f.kind; if (f.wind != null) o.wind = f.wind; if (f.dir) o.dir = f.dir;
  if ('event' in f) {
    if (!f.event) o.ev = null;
    else {   // 照階段補出前兆、來襲、過後的起訖（天候日）：前兆一天、來襲兩天、過後兩天
      const ss = ph === 'omen' ? wd + 1 : ph === 'strike' ? wd - d + 1 : wd - d - 1;
      o.ev = { kind: f.event, phase: ph, day: d, omenStart: ss - 1, strikeStart: ss, strikeEnd: ss + 1, afterEnd: ss + 3 };
    }
  }
  SHL_TIME._force(o);
}
// 改了 WX_FORCE 之後第一次問天候就生效
for (const fn of ['weatherHere', 'windAt', 'wxEventAt']) { const f0 = SHL_TIME[fn]; SHL_TIME[fn] = function () { wxForceSync(); return f0.apply(this, arguments); }; }
const wxLive = () => !window.ACT_FAST || !!window.WX_FORCE;
// 迷路、雷擊、野火、颶風出鎮的確認：ACT_FAST 下要 WX_FORCE.roll 才擲
const wxRollOn = () => !window.ACT_FAST || !!(window.WX_FORCE && window.WX_FORCE.roll);
const wxU = () => (window.WX_FORCE && window.WX_FORCE.u != null ? window.WX_FORCE.u : rnd());
const wxRoll = (p) => wxRollOn() && wxU() < p;

/* ---------- 查詢（玩法用：ACT_FAST 下沒開鉤就當作平靜） ---------- */
function wxEv(t) { wxForceSync(); return wxLive() ? SHL_TIME.wxEventAt(t === undefined ? S.t : t) : null; }
const wxIs = (k, ph, t) => { const e = wxEv(t); return !!(e && e.kind === k && (!ph || e.phase === ph)); };
function wxWind() { wxForceSync(); return wxLive() ? SHL_TIME.windAt(S.t) : { level: 0, dir: 'E' }; }
const wxWindName = (w) => WXW.NAMES[w.level] + (w.level ? '・' + WXW.DIR_NAMES[w.dir] + '風' : '');
const wxDayName = (f) => SHL_DATA.TIME_STR.weather[f.weather] + (f.storm ? '・午後' + WXST.storm : '');
const wxEvName = (e) => e ? wxFill(WXST.evTag, { kind: wxKind(e.kind), phase: WXST.phase[e.phase] }) : '';
// 腳下這一帶的地點資料（WILDS：遮蔽、高處、空曠、柴多寡）
function wxArea(x, y) { const a = areaAt(x === undefined ? P.x : x, y === undefined ? P.y : y); return (a && SHL_DATA.WILDS[AREA_ID[a[0]]]) || {}; }
const wxNat = () => outdoors() && !!wxArea().shelter;   // 天然遮蔽（赤石廢礦的礦坑口）
SHELTER_AT.push((x, y) => (outdoors() && wxArea(x, y).shelter) || '');   // 天然遮蔽也算露宿的遮蔽（舊版 TM.sheltered）
// 擋風：天然遮蔽，或搭好的油布棚（颶風來襲時油布棚撐不住）
const wxCalm = () => wxNat() || (sheltered() && !wxIs('typhoon', 'strike'));
const wxWindLv = () => (outdoors() ? wxWind().level : 0);

/* ---------- 寒意（clime.js coldRate 叫）：風、高處、寒流、夏季陰天白天 ---------- */
function wxColdAdd() {
  if (!wxLive() || !outdoors()) return 0;
  const T = SHL_TIME, w = wxWind(), e = wxEv(), A = wxArea();
  let a = wxCalm() ? 0 : WXW.COLD[w.level] + (A.high && w.level >= WXW.HIGH_FROM ? WXW.HIGH_COLD : 0);
  if (e && e.kind === 'cold' && e.phase === 'strike') a += WXJ.COLDWAVE.ADD + (T.phaseOf(S.t) === 'night' ? WXJ.COLDWAVE.NIGHT : 0);
  if (T.weatherHere(S.t) === 'overcast' && T.seasonOf(S.t) === 1 && T.phaseOf(S.t) === 'day') a += WXJ.OVERCAST_SUMMER_DAY;
  return a;
}
// 腳程（clime.js wxPace 叫）：颶風來襲官道 ×0.7、野外 ×0.6；大雪隔天積雪仍慢一日
function wxPaceMul(road) {
  if (!wxLive()) return 1;
  let m = wxIs('typhoon', 'strike') ? (road ? WXJ.TYPHOON.ROAD_SPEED : WXJ.TYPHOON.WILD_SPEED) : 1;
  if (wxSnowpack() && SHL_TIME.weatherHere(S.t) !== 'blizzard') m *= road ? WXJ.SNOWPACK.road : WXJ.SNOWPACK.wild;
  return m;
}
// 昨天（上一個天候日）是大雪：今天地上留著積雪
function wxSnowpack() { if (!wxLive()) return false; const wd = SHL_TIME.wdayOf(S.t); const f = window.WX_FORCE; if (f && f.pack != null) return !!f.pack; return wd >= 2 && SHL_TIME.weatherAt((wd - 1) * 1440 + SHL_DATA.TIME.WX_DAY_START) === 'blizzard'; }

/* ---------- 生火、燒柴、露宿（camp.js 叫） ---------- */
const wxBurnMul = () => (wxCalm() ? 1 : WXW.BURN[wxWindLv()]);
function wxFireBlock() {
  if (!wxLive() || !outdoors()) return '';
  if (wxIs('typhoon', 'strike') && !wxNat()) return wxFill(WXST.noFireTyphoon, { kind: wxKind('typhoon') });
  if (wxWindLv() >= WXW.NO_FIRE && !(wxNat() || sheltered() || hasTarp())) return WXST.noFireWind;
  return '';
}
const wxLightH = () => (wxCalm() ? 0 : WXW.LIGHT_H[wxWindLv()]);
// 營火被澆熄（舊版 fireDoused）：雷陣雨（大雨）時沒遮的火、颶風來襲時不在天然遮蔽的火。遮＝火旁的油布棚或遮蔽（camp.js）
function wxDoused(f) {
  if (!wxLive() || !outdoors()) return false;
  if (wxIs('typhoon', 'strike')) return !wxArea(f.x, f.y).shelter;
  return wxStormNow() && SHL_TIME.weatherHere(S.t) === 'downpour' && !(tarpAt(f.x, f.y) || shelterAt(f.x, f.y));
}
// 露宿風險：颶風來襲沒天然遮蔽 ×3（取代大雨大雪的 ×1.5）
const wxCampRisk = () => (wxIs('typhoon', 'strike') && outdoors() && !wxNat() ? WXJ.CAMP.TYPHOON_RISK : 0);

/* ---------- 弓弩、淬毒油 ---------- */
function wxBowAdd() {
  if (!wxLive() || !outdoors() || !isBow()) return 0;
  return WXW.BOW[wxWindLv()] + (SHL_TIME.weatherHere(S.t) === 'heavyfog' ? WXJ.HEAVYFOG.BOW : 0);
}
{ const hc0 = hitChance; hitChance = function () { return Math.max(0.05, hc0() + wxBowAdd()); }; }
const wxRainy = () => wxLive() && outdoors() && WXJ.RAIN_KINDS.includes(SHL_TIME.weatherHere(S.t));
{ const oh0 = oilHit; oilHit = function (e) {
  if (oilOn() && !e.dead && e.hp > 0 && wxRainy() && !(wxU() < WXJ.RAIN_FX.oil)) {
    log('雨水沖淡了刃上的毒油，這一下沒毒進去。'); if (--P.oil.n <= 0) { P.oil = null; log('刃上的毒油用完了。'); } return;
  }
  return oh0(e);
}; }

/* ---------- 熱旱：疲累與飽食消耗 ×1.15（白天在外面）；寒流：風寒的機率 ×2 ---------- */
const wxDroughtDay = () => wxIs('drought', 'strike') && SHL_TIME.phaseOf(S.t) === 'day' && outdoors() && exposure() !== 'indoor';
{ const sf0 = sickFx; sickFx = function () { const f = sf0(); if (S && P && wxDroughtDay()) { f.fatMult *= WXJ.DROUGHT.FAT; f.foodMult *= WXJ.DROUGHT.FOOD; } return f; }; }
{ const sa0 = sickAcc; sickAcc = function (key, id, lim, base, how) { if ((key === 'cold' || key === 'wet') && wxIs('cold', 'strike')) base *= SKC.coldWaveMul || 2; return sa0(key, id, lim, base, how); }; }
{ const s0 = TIPS.sat; TIPS.sat = function () { const r = s0(); if (wxDroughtDay()) r.now = r.now.replace('（病著消耗變快）', '') + '熱旱的白天在外面，消耗再 ×' + WXJ.DROUGHT.FOOD + '。'; return r; }; }

/* ---------- 採集：熱旱、颶風過後藥叢 −1；颶風過後三天林地撿柴加倍 ---------- */
function wxHerbAdd() { const e = wxEv(); return e && ((e.kind === 'drought' && e.phase === 'strike') || (e.kind === 'typhoon' && e.phase === 'after')) ? (e.kind === 'drought' ? WXJ.DROUGHT.HERB : WXJ.TYPHOON.HERB) : 0; }
{ const hc0 = herbCap; herbCap = function (n) { return Math.max(0, hc0(n) + wxHerbAdd()); }; }
function wxWoodX() {
  if (!wxLive()) return false; const e = wxEv();
  if (e && e.kind === 'typhoon') return e.phase === 'after';
  return !window.WX_FORCE && SHL_TIME.wxSince('typhoon', S.t) <= WXJ.TYPHOON.WOOD_DAYS;
}
{ const gw0 = gatherWood; gatherWood = function (x, y, go) {
  if (!go) return gw0(x, y, go);
  const d0 = countItem('wood'), w0 = countItem('wood_wet'), r = gw0(x, y, go), dd = countItem('wood') - d0, dw = countItem('wood_wet') - w0;
  if ((dd > 0 || dw > 0) && wxArea(x, y).wood === '多' && wxWoodX()) {
    const m = WXJ.TYPHOON.WOOD_MULT - 1; if (dd > 0) addItem('wood', dd * m); if (dw > 0) addItem('wood_wet', dw * m);
    log(`颶風颳斷的枝幹滿地都是，多撿了 ${(dd + dw) * m} 根。`, 'good'); UI.refresh();
  }
  return r;
}; }

/* ---------- 店家提早收攤（颶風來襲 14:00、大雪 17:00）、路人變少、繁榮 ---------- */
function wxCloseAt(t) {
  if (!wxLive()) return null;
  const e = SHL_TIME.wxEventAt(t);
  if (e && e.kind === 'typhoon' && e.phase === 'strike') return WXJ.EARLY_CLOSE.typhoon;
  return SHL_TIME.weatherHere(t) === 'blizzard' ? WXJ.EARLY_CLOSE.blizzard : null;
}
// 有營業時間的店，過了提早收攤的時刻就關；回傳原因（給「逢…休市」那一句），沒關回 ''
function wxShut(sh, t) {
  if (!S) return ''; t = t === undefined ? S.t : t; wxForceSync();
  const B = SHL_DATA.BUILDINGS[sh], h = B && SHL_TIME.hoursOf(B); if (!h || h[0] >= h[1]) return '';
  const c = wxCloseAt(t), m = SHL_TIME.minOfDay(t); if (c === null || m < c || m >= h[1]) return '';
  return c === WXJ.EARLY_CLOSE.typhoon && wxEv(t) && wxEv(t).kind === 'typhoon' ? wxKind('typhoon') : '大雪';
}
{ const fs0 = festShut; festShut = function (sh, t) { return fs0(sh, t) || wxShut(sh, t); }; }
// 掌櫃收攤回後屋（睡的地方），門鎖上
{ const a0 = anchorOf; anchorOf = function (d, h) { if (d.shop && !d.inn && wxShut(d.shop)) return [0, ...(d.bed || d.pos), 0]; return a0(d, h); }; }
{ const lf0 = lockFor; lockFor = function (k) {
  const l = lf0(k), d = DOORS[k]; if (l || !d || d.inner || !d.night || d.room) return l;
  const ds = S.doors[k], b = BLD[d.b]; if ((ds && ds.p) || ZN[K(P.x, P.y)] === d.b || !b || !SHOPS[b.id]) return l;
  return wxShut(b.id) ? d.night : l;
}; }
function wxCrowd() {
  if (!wxLive()) return 1;
  if (wxIs('typhoon', 'strike')) return WXJ.CROWD.typhoon;
  const m = WXJ.CROWD[SHL_TIME.weatherHere(S.t)]; return m === undefined ? 1 : m;
}
const wxWalker = (id) => /^tw_[a-z]+\d+$/.test(id);
{ const tw0 = twWant; twWant = function () {
  const r = tw0(), m = r.tid ? wxCrowd() : 1; if (m >= 1) return r;
  const w = [...r.out].filter(wxWalker); w.slice(Math.round(w.length * m)).forEach(id => r.out.delete(id)); return r;
}; }
// 大雨大雪那天：繁榮目標 −3；颶風來襲與過後 −10（K_REG 0.1，等於當天繁榮 −0.3、−1）
{ const tt0 = twTick; twTick = function (d) {
  if (wxLive() && S) {
    wxForceSync(); const t = (d - 1) * 1440 + 720, e = SHL_TIME.wxEventAt(t), W = twS(), C = WXJ.TOWN;
    const off = e && e.kind === 'typhoon' && e.phase !== 'omen' ? C.TYPHOON_P : C.BAD.includes(SHL_TIME.weatherAt(t)) ? C.BAD_P : 0;
    if (off) for (const id of TW_IDS) if (W.pulse[id]) W.pulse[id].P = Math.round((W.pulse[id].P + TWD.K_REG * off) * 100) / 100;
  }
  return tt0(d);
}; }

/* ---------- 颶風過後：灰窯原五處野徑上的倒木（兩日；撞上去清路 3 小時、疲累 +12） ---------- */
// 每處是橫過野徑的一排格子（先確認過是空地、走得過）：古窯路、往枯骨獸徑、往赤石廢礦、岔口往東南、往腐骨沼
const WX_LOGS = [[[45, 28], [46, 28]], [[13, 63], [14, 63], [15, 63]], [[65, 66], [66, 66], [67, 66], [68, 66]], [[83, 63], [84, 63], [85, 63]], [[97, 72], [98, 72]]];
const WX_LOG_AT = ['古窯路', '往枯骨獸徑的野徑', '往赤石廢礦的路', '岔口往東南的小路', '往腐骨沼的小路'];
function wxLogsOn() {
  const e = wxEv(); if (!e || e.kind !== 'typhoon' || e.phase !== 'after' || e.day > WXJ.TYPHOON.BLOCK_DAYS) return null;
  const c = wxS().clr; if (c.se !== e.strikeEnd) { c.se = e.strikeEnd; c.d = []; }
  return c;
}
// 倒的不只路上那棵：一排往兩邊延伸到擋路的地形（石、樹、牆、水）為止，每邊最多 WX_LOG_EXT 格，從旁邊不能一步繞過去
const WX_LOG_EXT = 6;
// 地上不擋路的小東西（枯骨、花）先收起來，倒木清掉再放回去；採集點不壓
const wxLogFree = (x, y) => { if (!inb(x, y)) return false; const k = K(x, y), o = OB[k]; return (o === 0 || o === O.WX_LOG || (ODEF[o] && ODEF[o].b === false && !NODE_AT[k])) && passable(x, y) && !ROAD[k] && BIN[k] < 0; };
const WX_LOG_SAVE = new Map();
function wxLogRow(i) {
  const L = WX_LOGS[i], y = L[0][1], xs = L.map(c => c[0]), row = L.slice();
  for (const s of [-1, 1]) for (let x = (s < 0 ? Math.min(...xs) : Math.max(...xs)) + s, n = 0; n < WX_LOG_EXT && wxLogFree(x, y); x += s, n++) row.push([x, y]);
  return row.sort((a, b) => a[0] - b[0]);
}
let WX_LOG_KS = [], WX_ROWS = null;
function wxLogSync() {
  if (!S || !OB) return;
  const c = CUR_MAP === 'wild' ? wxLogsOn() : null, want = new Map();
  if (!c) WX_ROWS = null; else if (!WX_ROWS) WX_ROWS = WX_LOGS.map((L, i) => wxLogRow(i));   // 一次颶風過後算一次（不跟著人、火變）
  if (c) WX_ROWS.forEach((L, i) => { if (!c.d.includes(i)) L.forEach(([x, y], j) => want.set(K(x, y), L.length === 1 ? 3 : j === 0 ? 0 : j === L.length - 1 ? 2 : 1)); });
  for (const k of WX_LOG_KS) if (!want.has(k) && OB[k] === O.WX_LOG) { const o = WX_LOG_SAVE.get(k); OB[k] = o ? o[0] : 0; if (o && o[1] !== undefined) OVAR[k] = o[1]; else delete OVAR[k]; WX_LOG_SAVE.delete(k); }
  WX_LOG_KS = []; if (!c) WX_LOG_SAVE.clear();
  for (const [k, v] of want) {
    const o = OB[k]; if (o !== 0 && o !== O.WX_LOG && !(ODEF[o] && ODEF[o].b === false && !NODE_AT[k])) continue;
    if (o && o !== O.WX_LOG) WX_LOG_SAVE.set(k, [o, OVAR[k]]);
    OB[k] = O.WX_LOG; OVAR[k] = v; WX_LOG_KS.push(k);
  }
}
const wxLogIdx = (k) => (WX_ROWS || WX_LOGS).findIndex(L => L.some(([x, y]) => K(x, y) === k));
function wxClear(i) {
  const c = wxLogsOn(); if (!c || c.d.includes(i) || S.over) return;
  const C = WXJ.TYPHOON; if (!passTime(C.CLEAR_H * 60, { fat: C.CLEAR_FAT / C.CLEAR_H })) { log('清到一半有東西靠近，先停了手。', 'bad'); return; }
  c.d.push(i); wxLogSync(); gainProf('ying', 4);
  log(`花了 ${C.CLEAR_H} 小時，把${WX_LOG_AT[i]}上的倒木拖開了。`, 'good'); UI.float(P.x, P.y, '路通了', '#9fe07f'); UI.refresh();
}
Object.assign(ODEF[O.WX_LOG], {
  use(x, y, k) { const i = wxLogIdx(k); if (i < 0) return; actRing(WXJ.TYPHOON.CLEAR_H * 60, '清路', () => wxClear(i)); },
  hint: () => ({ how: '撞上去', act: '清路', t: `${WXJ.TYPHOON.CLEAR_H} 小時・疲 +${WXJ.TYPHOON.CLEAR_FAT}`, st: '', off: false })
});

/* ---------- 熱旱：林地生火 6% 引起野火 ---------- */
function wxWildfire(sp) {
  if (!wxIs('drought', 'strike') || wxArea(sp[0], sp[1]).wood !== '多' || !wxRoll(WXJ.DROUGHT.FIRE_P)) return false;
  const cells = [[sp[0], sp[1]]];
  for (let r = 1; r <= 3; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    const x = sp[0] + dx, y = sp[1] + dy; if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || !inb(x, y) || (x === P.x && y === P.y)) continue;
    const g = GR[K(x, y)]; if (g === G.WATER || g === G.PATH || g === G.BRIDGE || h2(x, y, 707) > [0, .8, .55, .3][r]) continue;
    cells.push([x, y]);
  }
  S.fires = fires().filter(f => f.x !== sp[0] || f.y !== sp[1]); fireSync();
  wxS().blaze = { m: CUR_MAP, c: cells, until: S.t + 120 }; WX_BLAZE0 = performance.now();
  const [a, b] = WXJ.DROUGHT.FIRE_DMG, d = ri(a, b); P.hp -= d;
  UI.float(P.x, P.y, '-' + d, '#ff8a4a'); edgeFlash('rgba(255,120,40,.7)');
  log(wxFill(WXST.wildfire, { d }), 'bad');
  if (P.hp <= 0) playerDie('野火');
  return true;
}

/* ---------- 雷雨季：午後雷陣雨時，空曠處每小時 3% 被雷打 ---------- */
let WX_BOLT = null, WX_BLAZE0 = 0, WX_SPIN = 0;
function wxStormNow() {
  const e = wxEv(); if (!e || e.kind !== 'thunder' || e.phase !== 'strike') return false;
  const f = window.WX_FORCE; if (f && f.storm != null) return !!f.storm;
  const w = SHL_TIME.stormWindow(S.seed >>> 0, SHL_TIME.wdayOf(S.t)), m = SHL_TIME.minOfDay(S.t); return m >= w[0] && m < w[1];
}
function wxLightning() {
  const [a, b] = WXJ.THUNDER.DMG, d = ri(a, b); P.hp -= d;
  WX_BOLT = { t0: performance.now(), x: P.x, y: P.y };
  if (typeof sfx === 'function') { sfx('bolt'); sfx('hurt'); }
  UI.float(P.x, P.y, '-' + d, '#fff1b0'); UI.emote(P, '!'); UI.stopAuto();
  log(wxFill(WXST.lightning, { d }), 'bad');
  if (P.hp <= 0) playerDie('雷擊');
}

/* ---------- 每步（tickPlayer 之後） ---------- */
const WX_OMEN_LOG = {
  typhoon: '天色有變：颶風的前兆。悶熱得透不過氣，一絲風也沒有，雲走得怪，燕子貼著地面低飛。明天颶風要來，別往野地去，柴糧備足。',
  cold: '天色有變：寒流的前兆。傍晚起風轉北，天色發青。明天起要冷上三天，夜裡更冷。',
  drought: '天色有變：熱旱的前兆。天上一片雲也沒有，地氣發燙。這幾天要乾，林子裡生火要當心。',
  thunder: '天色有變：雷雨季的前兆。雲堆得又高又黑，這幾天午後會打雷，別在空曠處久站。'
};
const WX_STRIKE_LOG = {
  typhoon: '颶風來了！狂風夾著大雨，店家 14:00 就收攤，路人都躲起來了。野地能走，但又慢又險；沒有天然遮蔽生不起火。',
  cold: '寒流來了。寒意每小時多 +2，夜裡再 +1；容易染上風寒。',
  drought: '熱旱來了。白天在外面疲累、飽食消耗都快一成五；曬滿 6 小時會中暑；藥叢少長。',
  thunder: '雷雨季到了。這幾天午後 14:00 起有 2–3 小時的雷陣雨，空曠處（野徑岔口、枯骨獸徑）會被雷打。'
};
const WX_AFTER_LOG = {
  typhoon: '颶風過去了。灰窯原好幾條野徑倒了樹（撞上去清路，兩天後自己會有人清）；林子裡倒木多，撿柴加倍三天；藥叢被打壞了一些。',
  cold: '寒流過去了。', drought: '熱旱過去了。', thunder: '雷雨季過去了。'
};
const WX_BAN = { typhoon: '颶風明天要來：備柴糧、別往野地去', cold: '寒流明天要來：備柴與驅寒湯', drought: '熱旱明天要來：水糧帶足，林子裡別亂生火' };
function wxPhaseSay(e) {
  const k = e.kind, L = e.phase === 'omen' ? WX_OMEN_LOG : e.phase === 'strike' ? WX_STRIKE_LOG : WX_AFTER_LOG; if (!L[k]) return;
  log(L[k], e.phase === 'after' ? 'good' : 'bad');
  if (!P._away) UI.float(P.x, P.y, wxEvName(e), e.phase === 'after' ? '#9fe07f' : '#ffd27a');
  if (e.phase === 'omen' && WX_BAN[k]) { const x = wxS(), bk = k + ':' + e.strikeStart; if (x.ban !== bk) { x.ban = bk; if (typeof facBanner === 'function') facBanner(WX_BAN[k], 'bad'); } }
}
function wxTick(o) {
  if (!S || S.over || !P || !wxLive()) return;
  const x = wxS(), e = wxEv(), key = e ? e.kind + ':' + e.phase : '';
  if (key !== x.said) { x.said = key; if (e && e.kind !== 'redmist') wxPhaseSay(e); }
  wxLogSync();
  const T = SHL_TIME, m = T.minOfDay(S.t);
  if (townHere() && !P._away) {
    const c = wxCloseAt(S.t);
    if (c !== null && m === c) log(c === WXJ.EARLY_CLOSE.typhoon && wxIs('typhoon', 'strike') ? wxFill(WXST.shopsEarly, { kind: wxKind('typhoon') }) : WXST.blizzardEarly, 'bad');
    if (wxCrowd() === 0) for (const n of S.ents) if (n.twk && wxWalker(n.def) && !n.dead) n.gone = n.dead = 1;   // 颶風：路人全躲起來
    wxOmenNear();
  }
  if (!outdoors()) return;
  if (S.t % 1440 === 360 && wxSnowpack() && !P._away) log(WXST.snowpack + '，走起來還是慢。', 'bad');
  // 熱症：熱旱來襲的白天，在野外累計滿 6 小時
  if (wxIs('drought', 'strike') && T.phaseOf(S.t) === 'day' && exposure() === 'outdoor' && !o.sleep) {
    sickFix(); if (x.heat !== day()) { x.heat = day(); P.sick.acc.heat = 0; }
    sickAcc('heat', 're', SKC.heatH, SKL.re.base, 'heat');
  }
  // 雷陣雨：開始時說一聲；空曠處每小時擲一次
  const st = wxStormNow();
  if (st && x.storm !== T.wdayOf(S.t)) { x.storm = T.wdayOf(S.t); if (!P._away) log('雷聲滾過來，午後的雷陣雨下起來了。', 'bad'); }
  if (st && S.t % 60 === 0 && wxArea().exposed && exposure() === 'outdoor' && wxRoll(WXJ.THUNDER.STRIKE_P)) wxLightning();
  if (x.blaze && S.t >= x.blaze.until) x.blaze = null;
}
{ const tp0 = tickPlayer; tickPlayer = function (o) { tp0(o); wxTick(o || {}); }; }

/* ---------- 走路：颶風出鎮要確認兩次；大霧在野外迷路 ---------- */
let WX_ASK = null;
{ const tm0 = tryMove; tryMove = function (dx, dy, atk) {
  if (!S || S.over || S.arrest) return tm0(dx, dy, atk);
  const nx = P.x + dx, ny = P.y + dy;
  if (!atk && wxIs('typhoon', 'strike') && wxRollOn() && outdoors() && townHere() && inTown(P.x, P.y) && inb(nx, ny) && !inTown(nx, ny) && passable(nx, ny) && !entAt(nx, ny)) {
    if (!(WX_ASK && WX_ASK.t === S.t && WX_ASK.x === P.x && WX_ASK.y === P.y)) {
      WX_ASK = { t: S.t, x: P.x, y: P.y }; UI.stopAuto();
      log(wxFill(WXST.stormWild, { kind: wxKind('typhoon'), spd: WXJ.TYPHOON.WILD_SPEED, risk: WXJ.TYPHOON.WALK_RISK }), 'bad');
      UI.float(P.x, P.y, '再走一步才出鎮', '#ffd27a'); return false;
    }
    WX_ASK = null;
  }
  const a0 = areaAt(P.x, P.y), r = tm0(dx, dy, atk), a1 = areaAt(P.x, P.y);
  if (r && a1 && a1 !== a0 && !ROAD[K(P.x, P.y)] && !inTown(P.x, P.y) && outdoors() && wxLive() && SHL_TIME.weatherHere(S.t) === 'heavyfog') {
    const x = wxS(); if (!(S.t - (x.lost || -1e9) < 180) && wxRoll(WXJ.HEAVYFOG.LOST_P)) wxLost();
  }
  return r;
}; }
function wxLost() {
  const [a, b] = WXJ.HEAVYFOG.LOST_H, h = ri(a, b); wxS().lost = S.t;
  WX_SPIN = performance.now(); UI.stopAuto(); UI.emote(P, '?');
  log(wxFill(WXST.lost, { h }), 'bad');
  passTime(h * 60, {});
}
// 「遇險」：第二版沒有路程擲骰，換成野獸的察覺距離（beast.js seeRange 乘 stealthMult）：狂風在野外 ×1.15、颶風來襲 ×1.6
{ const sm0 = SHL_TIME.stealthMult; SHL_TIME.stealthMult = function (a, b) {
  const v = sm0(a, b); if (b !== undefined || !S || !P || !wxLive() || !outdoors() || inTown(P.x, P.y)) return v;
  return v * (wxIs('typhoon', 'strike') ? WXJ.TYPHOON.WALK_RISK : 1) * (wxWindLv() >= WXW.NO_FIRE && !ROAD[K(P.x, P.y)] ? WXW.GALE_WILD_RISK : 1);
}; }

/* ---------- 預兆：看天色、鎮民提醒、鴉巢問天候、眼下 ---------- */
// 看天色（露宿選單，不花時間）：照舊版 skyInfo／lookSky。野營 25 傍晚看得出明天的天況大類，50 再看得出風級與前兆
skyRead = function () {
  wxForceSync(); const T = SHL_TIME, lv = profLv('ying'), m = T.minOfDay(S.t), now = { weather: T.weatherHere(S.t), wind: T.windAt(S.t), ev: T.wxEventAt(S.t) }, C = WXJ.SKY;
  const out = [wxFill(WXST.skyNow, { weather: SHL_DATA.TIME_STR.weather[now.weather], wind: wxWindName(now.wind) })];
  if (!perk('ying', C.TOMORROW)) out.push(wxFill(WXST.skyLow, { lv }));
  else {
    const f = T.forecast(S.t, 1)[0], dusk = m >= C.DUSK || m < SHL_DATA.TIME.WX_DAY_START;
    out.push(dusk ? wxFill(WXST.skyTomorrow, { cat: WXST.skyCat[f.storm || WXJ.RAIN_KINDS.includes(f.weather) ? 'rain' : /snow|blizzard/.test(f.weather) ? 'snow' : 'dry'] }) : WXST.skyEarly);
    if (perk('ying', C.OMEN)) {
      if (dusk) out.push(wxFill(WXST.skyWind, { wind: wxWindName(f.wind) }));
      const e = now.ev, om = e && e.phase === 'omen' ? e.kind : dusk && f.event && f.event.phase === 'omen' ? f.event.kind : null;
      out.push(om ? wxFill(WXST.skyOmen[om], { kind: wxKind(om) }) : e && e.phase === 'strike' ? wxFill(WXST.skyStrike, { kind: wxKind(e.kind) }) : WXST.skyNone);
    }
  }
  const t = out.join(''), x = wxS(); log(t); say(P, t, { ms: 5200 });
  if (x.sky !== day()) { x.sky = day(); gainProf('ying', C.XP); }
};
// 四位鎮民（客棧柳三娘、老礦工、藥鋪白朮、窯神廟啞伯）前兆日會主動提醒；一成五漏講，平常偶爾亂講（舊版 omenLine）
const WX_OMEN_NPC = ['np_liu', 'np_miner', 'np_baizhu', 'np_yabo'];
function wxOmenLine(id) {
  const C = WXJ.OMEN_TALK, i = WX_OMEN_NPC.indexOf(id); if (i < 0 || !wxLive()) return null;
  const T = SHL_TIME, wd = T.wdayOf(S.t), u = T.hashK(S.seed >>> 0, wd * 8 + i, 7), e = wxEv();
  if (e && e.phase === 'omen') return u < C.miss ? null : { text: wxFill(WXST.omenTalk[e.kind], { kind: wxKind(e.kind) }), real: true };
  if (!e && u < C.falseAlarm) { const s = T.seasonOf(S.t), k = ['redmist', 'thunder', 'typhoon', 'cold'][s]; return { text: wxFill(WXST.omenTalk[k], { kind: wxKind(k) }), real: false }; }
  return null;
}
function wxOmenNear() {
  const x = wxS(), wd = SHL_TIME.wdayOf(S.t);
  for (const n of S.ents) {
    if (n.dead || n.k !== 'npc' || !WX_OMEN_NPC.includes(n.def) || x.told[n.def] === wd || n.st === 's' || mdist(n, P) > 3 || !los(n.x, n.y, P.x, P.y)) continue;
    const o = wxOmenLine(n.def); x.told[n.def] = wd; if (!o) continue;
    say(n, o.text, { ms: 5200 }); log(`${eName(n)}：「${o.text}」`, 'npc');
  }
}
{ const tl0 = talkLine; talkLine = function (e) { const o = e.k === 'npc' && wxOmenLine(e.def); return o ? o.text : tl0(e); }; }
// 鴉巢問天候：3 兩、未來三日（含風與天象），鴉衛聲望 8
{ const yp0 = ycPanel; ycPanel = function (e) {
  yp0(e); if (!HEAD || HEAD.e !== e) return;
  const C = WXJ.CROW, r0 = HEAD.rows;
  HEAD.on.yc_wx = function () {
    if (P.gold < C.cost) { this.line = '「天機不白送。」（要 ' + C.cost + ' 兩）'; return; }
    P.gold -= C.cost;
    const L = SHL_TIME.forecast(S.t, C.days).map(f => wxFill(WXST.crowDay, { d: '第 ' + f.day + ' 日', weather: wxDayName(f), wind: wxWindName(f.wind), ev: f.event ? '・' + wxEvName(f.event) : '' }));
    log(WXST.crowHead + L.join('')); this.line = '「' + L.join('') + '」'; UI.refresh();
  };
  HEAD.rows = function () { const r = r0.call(this); for (const row of r) for (const b of row) if (b.act === 'yc_wx') b.extra = repOf('crow') >= C.rep ? `${C.cost} 兩・未來 ${C.days} 日` : `鴉衛聲望 ${C.rep}`; return r; };
  headRender();
}; }
// 眼下：颶風、寒流、熱旱的前兆與來襲排第一
{ const gn0 = gdNow; gdNow = function () {
  const r = gn0(); if (!gdNowOn() || !wxLive()) return r;
  const e = wxEv(); if (!e || !WX_BAN[e.kind] || e.phase === 'after') return r;
  r.unshift({ text: e.phase === 'omen' ? WX_BAN[e.kind] : `${wxKind(e.kind)}來襲中：${e.kind === 'typhoon' ? '待在鎮上最穩' : e.kind === 'cold' ? '出城要帶柴' : '白天少在野外曬'}`, warn: 1, ic: 'ui_explore' });
  return r.slice(0, 2);
}; }

/* ---------- 右上時鐘：風級、天象；滑鼠停上去的說明 ---------- */
document.head.insertAdjacentHTML('beforeend', '<style>#c-time .wxw { color: #9fc3e8; cursor: help; } #c-time .wxw.l2 { color: #f2c94d; } #c-time .wxw.l3 { color: #ff7a5a; font-weight: 700; } #c-date .wxe { color: #ffb07a; cursor: help; margin-left: .4em; }</style>');
{ const rh0 = refreshHUD; refreshHUD = function () {
  rh0(); if (!S || !P) return; wxForceSync();
  const w = SHL_TIME.windAt(S.t), e = SHL_TIME.wxEventAt(S.t);
  $('c-time').insertAdjacentHTML('beforeend', ` <span class="wxw l${w.level}"${tipAt('wind')}>${WXW.NAMES[w.level]}${w.level ? WXW.DIR_NAMES[w.dir] : ''}</span>`);
  if (e && e.kind !== 'redmist') $('c-date').insertAdjacentHTML('beforeend', `<span class="wxe"${tipAt('wxev')}>${wxEvName(e)}</span>`);
}; }
TIPS.wind = function () {
  const w = SHL_TIME.windAt(S.t), L = w.level, calm = outdoors() && wxCalm(), hi = wxArea().high && L >= WXW.HIGH_FROM;
  const fx = L ? [`寒意每小時 +${WXW.COLD[L]}${hi ? '（高處再 +1）' : ''}`, `每根柴燒 ×${WXW.BURN[L]}`, `弓弩命中 −${Math.round(-WXW.BOW[L] * 100)}%`]
    .concat(L >= 2 ? ['生火多花半小時'] : [], L >= 3 ? ['沒遮蔽生不起火', `野外野獸察覺你的距離 ×${WXW.GALE_WILD_RISK}`] : []) : [];
  const nx = (SHL_TIME.wdayOf(S.t) + 1) * 1440 + SHL_DATA.TIME.WX_DAY_START;
  return { t: `風：${wxWindName(w)}`, what: '每個天候日（清晨 5 點換）另外擲一次，跟下不下雨分開。樹與旗擺得越快風越大，狂風時有葉子與沙塵橫著飛。',
    now: (fx.length ? fx.join('、') + '。' : '沒有影響。') + (calm ? '現在在擋風處：寒意與燒柴不吃風。' : ''),
    left: `${tDur(nx - S.t)}後換明天的風。`, fix: '回鎮上、進屋；在野外搭起油布棚或躲到礦坑口這類擋風的地方。' };
};
const WX_EV_TIP = {
  typhoon: { omen: '悶熱無風、鳥低飛。明天颶風來襲。', strike: '狂風大雨：腳程官道 ×0.7、野外 ×0.6；野獸察覺距離 ×1.6；店家 14:00 收攤、路人躲起來；沒天然遮蔽生不起火；露宿風險 ×3；出鎮要走兩次。', after: '野徑上有倒木（撞上去清路 3 小時）；林地撿柴加倍；藥叢少一份。' },
  cold: { omen: '傍晚轉北風、天色發青。明天起冷三天。', strike: '寒意每小時 +2，夜裡再 +1；風寒的機率加倍。', after: '過去了。' },
  drought: { omen: '一片雲也沒有。明天起連晴。', strike: '白天在外面疲累、飽食消耗 ×1.15；藥叢少一份；白天在野外滿 6 小時可能中暑（熱症）；林地生火 6% 會燒起野火。', after: '過去了。' },
  thunder: { omen: '雲堆得又高又黑。', strike: '每天午後 14:00 起 2–3 小時的雷陣雨（算大雨）；在野徑岔口、枯骨獸徑這類空曠處，每小時 3% 被雷打（生命 −8～16）。', after: '過去了。' }
};
TIPS.wxev = function () {
  const e = SHL_TIME.wxEventAt(S.t); if (!e || !WX_EV_TIP[e.kind]) return null;
  const end = e.phase === 'omen' ? e.strikeStart : e.phase === 'strike' ? e.strikeEnd + 1 : e.afterEnd + 1, left = end * 1440 + SHL_DATA.TIME.WX_DAY_START - S.t;
  return { t: wxEvName(e), what: '連著好幾天的大天象：前兆、來襲、過後三段。', now: WX_EV_TIP[e.kind][e.phase], left: `${e.phase === 'omen' ? '來襲' : '這一段'}還有 ${tDur(left)}${e.phase === 'omen' ? '' : '結束'}。`, fix: '看天色（野營 50）、問鴉巢、聽鎮上老人說，能早一天知道。' };
};

/* ---------- 說明頁「天候」 ---------- */
HELP_CAT['天候'] = 1;
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(); p.push(['天候', kv([
    ['風', '無風、有風、大風、狂風，每天清晨 5 點換，右上時鐘旁看得到（滑鼠停上去有數字）。寒意 +0／1／2／3；每根柴燒 ×1／1／0.75／0.5；弓弩命中 0／−5%／−15%／−30%；大風以上生火多半小時；狂風沒遮蔽生不起火，野外野獸遠遠就察覺你。油布棚、礦坑口擋風'],
    ['大霧', '野外從一處走進另一處，三成會走岔，多繞 1–2 小時；弓弩命中再 −15%'],
    ['雨、雪', '雨天淬毒油一半毒不進去。大雪那天店家 17:00 收攤；隔天積雪未化，走起來仍慢。大雨大雪街上路人少一半，繁榮微降'],
    ['颶風', '夏末秋初。前兆：悶熱無風、鳥低飛。來襲一兩天：狂風大雨，官道腳程 ×0.7、野外 ×0.6；店家 14:00 收攤、路人都躲起來；出鎮要走兩次；沒天然遮蔽生不起火，燒著的也會被澆熄；露宿很可能出事。過後兩天灰窯原五條野徑倒了樹（撞上去清路：3 小時、疲累 +12）；林地撿柴加倍三天；藥叢少一份'],
    ['寒流', '冬天，三天。寒意每小時 +2、夜裡再 +1；風寒加倍。前一天傍晚轉北風'],
    ['熱旱', '夏天，四到六天連晴。白天在外面疲累、飽食消耗快一成五；白天在野外滿 6 小時會中暑（熱症，吃涼藥）；藥叢少一份；林地生火 6% 燒起野火（生命 −4～8，火沒了）'],
    ['雷雨季', '夏天，五天。每天午後 14:00 起 2–3 小時雷陣雨（算大雨）；在野徑岔口、枯骨獸徑這類空曠處每小時 3% 被雷打（生命 −8～16）；沒遮的營火會被澆熄（火旁搭油布棚、或在十里亭、坑道口這類遮蔽處就不會）'],
    ['先知道', '露宿選單的「看天色」不花時間：野營 25 起傍晚看得出明天下不下；50 起再看得出風與前兆。鴉巢的線人（鴉衛聲望 8）3 兩說未來三天。柳三娘、老礦工、白朮、啞伯前兆那天走到他們身邊會提醒你，但不一定準。颶風、寒流、熱旱要來的前一天會有橫幅']])]);
  return p;
}; }

/* ---------- 畫：倒木 ---------- */
function buildWxSprites() {
  const sh = (g, x, y, w) => R(g, 'rgba(20,16,30,.26)', x, y, w, 2);
  const leaf = SEASON === 2 ? ['#7a4a1e', '#a8642a', '#c8862e', '#e0a84a'] : SEASON === 3 ? ['#5a5048', '#6e6258', '#8a7e72', '#eef2f5'] : ['#2a5733', '#35703f', '#448847', '#62a352'];
  // 0 根盤那頭、1 樹幹、2 樹冠那頭、3 一截斷木
  defObj(O.WX_LOG, 16, 18, 4, 1, (g, v) => {
    sh(g, 0, 15, 16);
    R(g, OUT, 0, 8, 16, 7); R(g, '#5e3c20', 0, 9, 16, 5); R(g, '#86592f', 0, 9, 16, 1); R(g, '#4a2e16', 0, 13, 16, 1);
    for (let i = 0; i < 4; i++) R(g, '#3e2612', 2 + i * 4 + (v & 1), 10 + (i % 2) * 2, 2, 1);   // 樹皮的裂紋
    if (v === 0 || v === 3) {   // 翻起來的根盤：一圈土、幾條根
      R(g, OUT, 0, 3, 6, 14); R(g, '#6b5338', 1, 4, 4, 12); R(g, '#8a6e4a', 1, 4, 2, 5); R(g, '#4a3a2c', 3, 12, 2, 3);
      for (const [x, y] of [[0, 2], [5, 3], [0, 16], [5, 16]]) R(g, '#4a2e16', x, y, 1, 2);
    }
    if (v === 2 || v === 3) {   // 樹冠：一團枝葉壓在地上
      blob(g, v === 3 ? 12 : 9, 9, v === 3 ? 4 : 7, 6, 703 + v, leaf, 1);
      R(g, '#5e3c20', 4, 6, 1, 4); R(g, '#5e3c20', 13, 13, 2, 1);
    }
    if (v === 1) { R(g, OUT, 6, 3, 3, 6); R(g, '#5e3c20', 7, 4, 1, 5); R(g, leaf[2], 5, 2, 3, 2); R(g, leaf[3], 6, 2, 1, 1); R(g, '#5e3c20', 11, 14, 3, 1); R(g, leaf[1], 13, 14, 3, 2); }
  });
}
{ const br0 = buildRoadSprites; buildRoadSprites = function () { br0(); buildWxSprites(); }; }

/* ---------- 畫：樹與旗隨風擺、火苗吹斜、角色迷路打轉 ---------- */
const WX_TREES = new Set(Object.keys(O).filter(n => /^(TREE|PINE|BUSH)$|DEADTREE$|HBUSH$/.test(n)).map(n => O[n]));
const WX_FLAGS = new Set(Object.keys(O).filter(n => /FLAG|BANNER/.test(n) && n !== 'FLAGPOLE').map(n => O[n]));
const WXR = { L: 0, s: 0, fr: 0, now: 0 };   // 這一格畫面的風：級、往哪邊吹（+1 往東）、旗的格
const WX_TMP = mkc(64, 72);
// 先把物件照原樣畫到小畫布（描邊、閃星都在），再一條一條橫著貼回去：越高的地方偏越多（off 是頂端偏幾點）
function wxBent(draw0, o, x, y, k, fr, off, from) {
  const [c, g] = WX_TMP, vg0 = vg, cx0 = camx, cy0 = camy;
  g.clearRect(0, 0, 64, 72); vg = g; camx = x * 16 - 24; camy = y * 16 - 48;
  try { draw0(o, x, y, k, fr); } finally { vg = vg0; camx = cx0; camy = cy0; }
  const sx = x * 16 - camx - 24, sy = y * 16 - camy - 48;
  let y0 = 0, d0 = null;
  for (let yy = 0; yy <= 72; yy += 2) {
    const d = yy < 72 ? Math.round(off * clamp((64 - yy - from) / 22, 0, 1)) : null;
    if (d !== d0) { if (d0 !== null && yy > y0) vg.drawImage(c, 0, y0, 64, yy - y0, sx + d0, sy + y0, 64, yy - y0); y0 = yy; d0 = d; }
  }
}
{ const DO0 = drawObj; drawObj = function (o, x, y, k, fr) {
  if (WXR.snow) { const d = WXR.snow === 2; WXR.snow = 0; wxSnowDraw(d); }   // 積雪鋪在地面上、東西底下：這一幀第一次畫東西前先鋪
  if (!WXR.on) return DO0(o, x, y, k, fr);
  if (WX_FLAGS.has(o)) return DO0(o, x, y, k, WXR.fr);
  if (WX_TREES.has(o)) {
    const ph = x * 0.9 + y * 1.7, amp = [0, 0.9, 1.6, 2.4][WXR.L], sp = [1, 900, 480, 260][WXR.L];
    return wxBent(DO0, o, x, y, k, fr, WXR.s * (WXR.L - 1) * 0.7 + amp * Math.sin(WXR.now / sp + ph), o === O.BUSH ? 2 : 6);
  }
  if (o === O.CAMPFIRE && WXR.L >= 2) return wxBent(DO0, o, x, y, k, fr, WXR.s * (WXR.L === 3 ? 4 : 2) + Math.sin(WXR.now / 90 + x) * 0.6, 5);
  return DO0(o, x, y, k, fr);
}; }
{ const DE0 = drawEnt; drawEnt = function (e, p, now) {
  if (e !== P || !WX_SPIN || now - WX_SPIN > 1600) return DE0(e, p, now);
  const i = ((now - WX_SPIN) / 130 | 0) % 4, u = P.up, f = P.fx;   // 原地轉圈：下、右、上、左
  P.up = i === 2 ? 1 : 0; P.fx = i === 3 ? -1 : 1;
  try { return DE0(e, p, now); } finally { P.up = u; P.fx = f; }
}; }

/* ---------- 畫：地面的熱旱黃、積雪（鋪在東西底下）；狂風的葉與沙塵、雷的白光、熱浪、野火 ---------- */
function wxFrame(now) {
  if (!S || !P) return;
  wxForceSync(); wxLogSync();
  const w = SHL_TIME.windAt(S.t), on = outdoors();
  WXR.on = on; WXR.L = on ? w.level : 0; WXR.s = w.dir === 'W' ? 1 : w.dir === 'E' ? -1 : w.dir === 'N' ? 1 : -1; WXR.now = now;
  WXR.snow = !on ? 0 : wxPackShow() ? 1 : wxIs('drought', 'strike') && wxDroughtLook() ? 2 : 0;   // 1 積雪、2 熱旱曬黃的草
  WXR.fr = ((now / [900, 500, 260, 140][WXR.L]) | 0) % 2;
  for (let i = LIGHTS.length - 1; i >= 0; i--) if (LIGHTS[i].wxb) LIGHTS.splice(i, 1);
  const b = S.wx && S.wx.blaze;
  if (b && b.m === CUR_MAP && S.t < b.until) b.c.forEach(([x, y], i) => { if (i % 3 === 0) LIGHTS.push({ x, y, r: 3.4, o: O.CAMPFIRE, wxb: 1 }); });
}
{ const D0 = draw; draw = function (now) { wxFrame(now); D0(now); }; }
// 熱旱的畫面（曬黃、熱浪）：當地是晴天、又不是冰天雪地的圖才畫（第 37 批 7I：北山的雪原、下雪天不會被染成黃的）
const wxDroughtLook = () => { const e = SHL_TIME.wxEventAt(S.t); return !!(e && e.kind === 'drought' && e.phase === 'strike' && !MAPS[CUR_MAP].cold && wxNow() === 'clear'); };
{ const T0 = wxTint; wxTint = function (wx) {
  T0(wx);
  const day = SHL_TIME.phaseOf(S.t) === 'day';
  if (wxDroughtLook()) { vg.globalCompositeOperation = 'multiply'; R(vg, day ? '#f2d494' : '#f0e2c8', 0, 0, VW, VH); vg.globalCompositeOperation = 'source-over'; }
}; }
// 雨絲、雪片的斜度（render.js wxParticles 乘上）：東西風往下風處斜，越大越斜；無風、南北風幾乎直落
function wxSlant() {
  if (!S) return 1; const w = SHL_TIME.windAt(S.t);
  if (!w.level || w.dir === 'N' || w.dir === 'S') return 0.15;
  return (w.dir === 'E' ? 1 : -1) * [0, 1, 1.8, 2.8][w.level];   // 東風往西吹＝正
}
const wxPackShow = () => { const f = window.WX_FORCE; if (f && f.pack != null) return !!f.pack; const wd = SHL_TIME.wdayOf(S.t); return wd >= 2 && SHL_TIME.weatherAt((wd - 1) * 1440 + SHL_DATA.TIME.WX_DAY_START) === 'blizzard'; };
// 積雪：一塊塊白（雜訊咬邊），水面（含沼地的淺水）、屋裡不積；冬天的地本來就偏白，這層更厚、邊上有藍影
// dry：熱旱時草地一塊塊曬黃（同一套雜訊），只鋪在草上。逐像素算（邊是一點一點咬進去的，不是四點一格的方塊），看得到的格子第一次出現才算、存起來，每幀只貼看得到的那塊
let WX_SNOWC = null;
function wxSnowLayer(dry) {   // 整張圖一層，用到哪幾格才算哪幾格（換圖後第一幀不卡）
  const key = CUR_MAP + ':' + (dry ? 1 : 0); if (WX_SNOWC && WX_SNOWC.key === key) return WX_SNOWC;
  const [c, g] = mkc(MW * 16, MH * 16);
  const ok = new Uint8Array(MW * MH); for (let k = 0; k < MW * MH; k++) { const t = GR[k]; ok[k] = t === G.WATER || t === G.WOOD || t === G.CARPET || t === G.BOARD || wetGround(t) || BIN[k] >= 0 || (dry && t !== G.GRASS && t !== G.DGRASS) ? 0 : 1; }   // 屋裡的地板、高腳屋的台面不積
  return (WX_SNOWC = { key, c, g, ok, dry, done: new Uint8Array(MW * MH) });
}
function wxSnowTile(L, tx, ty) {
  const { ok, dry } = L, im = L.g.createImageData(16, 16), d = im.data;
  const put = (o, r, gg, b, a) => { d[o] = r; d[o + 1] = gg; d[o + 2] = b; d[o + 3] = a; };
  const bil = (A, fx, fy) => { const x0 = Math.floor(fx), y0 = Math.floor(fy), u = fx - x0, v = fy - y0, a = (x, y) => A[K(clamp(x, 0, MW - 1), clamp(y, 0, MH - 1))] ? 1 : 0;
    return (a(x0, y0) * (1 - u) + a(x0 + 1, y0) * u) * (1 - v) + (a(x0, y0 + 1) * (1 - u) + a(x0 + 1, y0 + 1) * u) * v; };   // 照格子中心內插：邊不沿著格線切
  const nAt = (px, py) => vnoise(px / 20, py / 20, 731) + (h2(px >> 1, py >> 1, 732) - .5) * .18 - bil(ROAD, (px + .5) / 16 - .5, (py + .5) / 16 - .5) * .25;
  for (let yy = 0; yy < 16; yy++) for (let xx = 0; xx < 16; xx++) {
    const px = tx * 16 + xx, py = ty * 16 + yy;
    if (bil(ok, (px + .5) / 16 - .5, (py + .5) / 16 - .5) + (vnoise(px / 5, py / 5, 734) - .5) * .5 < .62) continue;   // 靠水、靠屋的邊加雜訊收掉
    const n = nAt(px, py); if (n < .42) continue;
    const o = (yy * 16 + xx) * 4;
    if (dry) { if (h2(px >> 2, py >> 2, 733) < .05 && (px & 3) === 1) put(o, 120, 92, 48, 128); else if (n > .58) put(o, 206, 170, 92, 158); else put(o, 186, 160, 90, 107); continue; }
    const nb = nAt(px, py + 2);
    if (nb < .42 || n < .47) put(o, 172, 188, 212, 200);   // 雪堆南緣的藍影
    else if (n > .58) put(o, 250, 252, 255, 235); else put(o, 236, 242, 250, 180);
  }
  L.g.putImageData(im, tx * 16, ty * 16);
}
function wxSnowDraw(dry) {
  const L = wxSnowLayer(dry);
  for (let ty = Math.max(0, camy >> 4), y1 = Math.min(MH - 1, (camy + VH) >> 4); ty <= y1; ty++) for (let tx = Math.max(0, camx >> 4), x1 = Math.min(MW - 1, (camx + VW) >> 4); tx <= x1; tx++) {
    const k = K(tx, ty); if (L.done[k]) continue; L.done[k] = 1; if (L.ok[k]) wxSnowTile(L, tx, ty);
  }
  vg.drawImage(L.c, camx, camy, VW, VH, 0, 0, VW, VH);
  for (const it of S.gitems) {   // 地上的東西不蓋：照 render.js 再畫一次在雪上
    const sx = it.x * 16 - camx, sy = it.y * 16 - camy; if (sx < -16 || sy < -16 || sx > VW || sy > VH) continue;
    vg.drawImage(itemIcon(it.id), sx + 4, sy + 5 - (((WXR.now / 600 + it.x) | 0) % 2));
  }
}
{ const P0 = wxParticles; wxParticles = function (now, na, wx) {
  P0(now, na, wx);
  const dim = 1 - na * .5, L = WXR.L, s = WXR.s, ns = SHL_TIME.windAt(S.t).dir === 'N' || SHL_TIME.windAt(S.t).dir === 'S';
  // 大風幾片葉子，狂風成群的葉子加一道道沙塵；東西風橫著飛，南北風斜著走
  if (L >= 2) {
    const n = L === 3 ? 90 : 18, SW = VW + 40, SH = VH + 40, leaf = SEASON === 2 ? ['#c8862e', '#e0a84a', '#a8642a'] : SEASON === 3 ? ['#f4f8fb', '#dfe6ee', '#8a7e72'] : ['#e8d878', '#c89a40', '#b8e070'];
    for (let i = 0; i < n; i++) {
      const v = (L === 3 ? .16 : .09) * (.7 + h2(i, 1, 741) * .6), tt = now * v + h2(i, 2, 741) * SW;
      let x = ((s * tt - camx * (ns ? 0 : 1)) % SW + SW) % SW - 20, y = ((h2(i, 3, 741) * SH + Math.sin(now / 260 + i) * 6 - camy + (ns ? s * tt * .8 : tt * .08)) % SH + SH) % SH - 20;
      if (ns) x = ((h2(i, 4, 741) * SW + tt * .35 - camx) % SW + SW) % SW - 20;
      x = Math.round(x); y = Math.round(y); const c = leaf[i % 3], f = ((now / 90 + i) | 0) % 3;
      R(vg, 'rgba(40,30,20,.5)', x, y + 2, 3, 1); R(vg, c, x, y, f === 1 ? 2 : 3, f === 1 ? 3 : 2); R(vg, '#fff8d0', x, y, 1, 1);
    }
    if (L === 3) for (let i = 0; i < 26; i++) {   // 沙塵：淡黃的長條
      const tt = now * (.3 + h2(i, 5, 742) * .2) + h2(i, 6, 742) * SW, x = Math.round(((s * tt - camx) % SW + SW) % SW - 20), y = Math.round(((h2(i, 7, 742) * SH - camy) % SH + SH) % SH - 20), len = 10 + (h2(i, 8, 742) * 18 | 0);
      R(vg, `rgba(222,204,160,${.34 * dim})`, ns ? x : x - (s > 0 ? len : 0), y, ns ? 2 : len, ns ? len : 2);
    }
    if (L === 3) R(vg, `rgba(200,180,140,${.07 * dim})`, 0, 0, VW, VH);
  }
  wxBlazeDraw(now);
  // 熱浪：熱旱來襲的白天，畫面上半截一條條左右抖
  const e = SHL_TIME.wxEventAt(S.t);
  if (wxDroughtLook() && SHL_TIME.phaseOf(S.t) === 'day') {
    for (let y = 0; y < VH * .4; y += 3) { const d = Math.round(Math.sin(now / 160 + y / 4) * (1 - y / (VH * .4)) * 1.6); if (d) vg.drawImage(view, 0, y, VW, 3, d, y, VW, 3); }
  }
  wxBoltDraw(now, e);
}; }
function wxBoltDraw(now, e) {
  let a = 0, bx = 0, by = 0, hit = false;
  if (WX_BOLT && now - WX_BOLT.t0 < 700) { a = 1 - (now - WX_BOLT.t0) / 700; bx = WX_BOLT.x * 16 + 8 - camx; by = WX_BOLT.y * 16 + 8 - camy; hit = true; }
  else if (e && e.kind === 'thunder' && e.phase === 'strike' && SHL_TIME.weatherHere(S.t) === 'downpour' && outdoors()) {   // 雷陣雨：隔幾秒遠處閃一下
    const wnd = (now / 5200) | 0, at = h2(wnd, 1, 750) * 3800, dt = now - wnd * 5200 - at;
    if (h2(wnd, 2, 750) < .55 && dt >= 0 && dt < 420) { a = (1 - dt / 420) * .7; bx = 20 + h2(wnd, 3, 750) * (VW - 40); by = VH * (.3 + h2(wnd, 4, 750) * .4); if (WXR.bolt !== wnd) { WXR.bolt = wnd; if (typeof sfx === 'function') sfx('thunder'); } }
  }
  if (a <= 0) return;
  R(vg, `rgba(240,246,255,${a * (hit ? .75 : .45)})`, 0, 0, VW, VH);
  if (a > .3) {   // 一道折線從天上打下來
    let x = bx + (h2(now | 0, 1, 751) - .5) * 30, y = -4, seed = hit ? WX_BOLT.t0 | 0 : (now / 5200) | 0;
    vg.fillStyle = `rgba(255,255,236,${Math.min(1, a * 1.4)})`;
    for (let i = 0; y < by; i++) { const nx = x + (h2(seed, i, 752) - .5) * 14 + (bx - x) * .25, ny = Math.min(by, y + 6 + h2(seed, i, 753) * 8); for (let t = 0; t <= 1; t += .1) vg.fillRect(Math.round(x + (nx - x) * t), Math.round(y + (ny - y) * t), 2, 2); x = nx; y = ny; }
    if (hit) { vg.fillStyle = `rgba(255,255,220,${a})`; vg.beginPath(); vg.arc(bx, by, 10 * a + 4, 0, Math.PI * 2); vg.fill(); }
  }
}
// 野火：一格格燒起來（第一次看到時照順序點著），火苗與黑煙
function wxBlazeDraw(now) {
  const b = S.wx && S.wx.blaze; if (!b || b.m !== CUR_MAP || S.t >= b.until) return;
  const t = WX_BLAZE0 ? now - WX_BLAZE0 : 1e9;
  b.c.forEach(([x, y], i) => {
    if (t < i * 140) return;
    const sx = x * 16 - camx, sy = y * 16 - camy; if (sx < -16 || sy < -24 || sx > VW || sy > VH + 8) return;
    R(vg, 'rgba(30,18,14,.55)', sx, sy + 9, 16, 6); R(vg, 'rgba(200,70,20,.5)', sx + 2, sy + 12, 12, 2);   // 燒焦的地、底下的炭紅
    for (let j = 0; j < 3; j++) {   // 三條火舌：底寬頂尖、每 110ms 換一次高度、頂上往風向偏
      const cx = sx + 3 + j * 5, h = 8 + ((h2(x * 3 + j, y, ((now / 110) | 0) + j) * 10) | 0), base = sy + 14;
      for (let r = 0; r < h; r++) {
        const f = r / h, w = Math.max(1, Math.round((1 - f) * 5)), ox = Math.round(WXR.s * f * f * 2 + Math.sin(now / 70 + j + r / 3) * f);
        const yy = base - r, xx = cx - (w >> 1) + ox;
        R(vg, f > .75 ? '#c8381f' : '#e0582a', xx, yy, w, 1);
        if (w >= 3) R(vg, f > .5 ? '#f0852a' : '#f6b03a', xx + 1, yy, w - 2, 1);
        if (w >= 4 && f < .4) R(vg, '#fde58a', xx + 2, yy, w - 4 || 1, 1);
      }
    }
    for (let k = 0; k < 2; k++) {   // 黑煙一團團往上飄、順風斜
      const sm = (now / 28 + i * 37 + k * 20) % 40, a = .4 * (1 - sm / 40), r = 3 + sm / 8;
      vg.fillStyle = `rgba(50,46,48,${a})`; vg.beginPath(); vg.arc(sx + 8 + WXR.s * sm / 4 + (k ? 3 : -2), sy - 2 - sm * .8, r, 0, Math.PI * 2); vg.fill();
    }
  });
}

/* ---------- 預覽：?wind=0–3、?ev=typhoon&phase=strike（只供檢查畫面） ---------- */
{ const q = new URLSearchParams(location.search);
  if (q.has('wind') || q.has('ev')) { const f = {}; if (q.has('wind')) f.wind = +q.get('wind'); if (q.has('dir')) f.dir = q.get('dir'); if (q.has('ev')) { f.event = q.get('ev') || null; f.phase = q.get('phase') || 'strike'; } if (q.has('wx')) f.kind = q.get('wx'); window.WX_FORCE = f; } }
