'use strict';
/* V2-JC 野外地點的吸引力：灰窯原的野徑岔口、青霧藥林、枯骨獸徑與腐骨沼，照舊版 js/wild.js、js/wild_shop.js（表在 js/wild_data.js，已載入成 SHL_DATA.WILD）。
 *   主打大獎   冷卻 → 前兆 1–2 日 → 出現 3–5 日 → 冷卻 10–20 日（世界擲骰）；級別看技藝或遊戲日。地圖上真的有：枯骨獸徑的大獸帶著群在林子裡走、
 *              青霧藥林林心一株發光的霧心芝與守著它的東西、腐骨沼退水露出骨層（地面真的換，退完淹回來）、岔口停一列車馬與人。前兆也看得到（爪痕與死狼、霧色、水位、車轍與探路的人）。
 *   本事       追蹤 50 的暗記（良品包袱）與暗徑（大獸）；追蹤野獸時照追蹤 25／50／75 一成、兩成、三成追到「大的」（皮肉品級升一級）。
 *   本地委託   岔口黑攤、水寨貨棚門口的小木牌：每三日一輪、每店 1–2 張（熟人多一張；主打期間最後一張換成主打的貨），報酬＝委託榜 ×0.65，好感 +2。
 *   本地事件   每 15–25 日一次、持續 2 日、不管的後果留 4 日：岔口斷路幫設卡、藥林有人勒索藥農、獸群夜襲獵戶的營、水寨的人陷在沼裡。
 *   風物       勢力面板（J）「風物」頁、大地圖的「季／主／單」三種小記號、進地點時「今天這裡：……」。
 * 存檔 S.wj ＝ { d 排到哪天, flag: {地點: {st, next, since, tier, knew, heard, saw, sawNow, esc, dead}}, ev: {地點: {next, on, bad, wait, heard, t, pass, fight, dead}},
 *   seen: {地點: 日}, found: {地點: {時令或 skill: 1}}, today: {地點: 日}, wq: {店: {r, took, saw, f}}, fav: {店: 值}, sf: {店: 日}, cvR, cvSold }。舊存檔沒有就補（S.v 不動）。
 * 測試：ACT_FAST 下主打與本地事件不會自己排（window.WILDX_FORCE 打開）；WILDX_FORCE.roll 固定玩家自己的檢定、.big 固定追到大的；wjFlagSet、wjEvStart 直接設狀態。 */
const WJD = SHL_DATA.WILD, WJN = WJD.N, WJS = WJD.STR, WJL = WJD.LOCS, WJFS = WJS.flag, WJQ = WJN.wq, WJE = WJN.ev;
const WJ_LOCS = ['chakou', 'qingwu', 'kugu', 'fuzhao'];
const WJ_MAP = { chakou: 'wild', qingwu: 'wild', kugu: 'wild', fuzhao: 'fuzhao' };
const WJ_NAME = { chakou: '野徑岔口', qingwu: '青霧藥林', kugu: '枯骨獸徑', fuzhao: '腐骨沼' };
// 第二版有的野外分店（舊版藥農棚、獵棚、馴獸棚、蠱草棚、小祠第二版還沒有）；at：門口小木牌的位置
const WJ_SHOP = { heitan_0: { loc: 'chakou', keeper: 'stall_heitan', at: [77, 54] }, fz06_0: { loc: 'fuzhao', keeper: 'fz_keeper', at: [50, 42] } };
const wjS = () => { const X = S.wj || (S.wj = {}); for (const k of ['flag', 'ev', 'seen', 'found', 'today', 'wq', 'fav', 'sf']) if (!X[k]) X[k] = {}; return X; };
const wjR = (tag, d, i) => wr('wj:' + tag, d, i || 0);   // 世界擲骰（folk.js wr）
const wjSpan = (rg, tag, d) => rg[0] + Math.floor(wjR(tag, d) * (rg[1] - rg[0] + 1));
const wjRoll = () => (window.WILDX_FORCE && typeof WILDX_FORCE.roll === 'number' ? WILDX_FORCE.roll : rnd());
const wjP = (c) => clamp(c[1] + profLv(c[0]) * c[2], c[3], c[4]);
const wjChk = (c) => { gainProf(c[0], 6, 30); return wjRoll() < wjP(c); };
const wjPc = (c) => Math.round(wjP(c) * 100) + '%';
const wjLive = () => !window.ACT_FAST || !!window.WILDX_FORCE;
const wjF = (loc) => S && S.wj && S.wj.flag[loc] || null;
const wjE = (loc) => S && S.wj && S.wj.ev[loc] || null;
const wjOn = (loc) => { const f = wjF(loc); return !!(f && f.st === 'on'); };
const wjEvOn = (loc) => { const e = wjE(loc); return !!(e && e.on != null); };
const wjBad = (loc) => { const e = wjE(loc); return !!(e && e.bad >= day()); };
const wjHere = (loc) => mapId() === WJ_MAP[loc];
// 商隊停在岔口西邊的路上（岔口本身擠滿了）：那一段路也算岔口
const wjIn = () => { if (!outdoors()) return null; const a = areaAt(P.x, P.y), id = a ? AREA_ID[a[0]] : CUR_MAP === 'wild' && P.x >= 60 && P.x < 90 && P.y >= 50 && P.y <= 63 ? 'chakou' : null; return WJL[id] && wjHere(id) ? id : null; };
const wjName = (id) => (ITEMS[id] ? ITEMS[id].n : id);
const wjFee = () => (S.evil && S.evil.in === 'qq' ? 0 : 3);   // 舊版岔口路障的買路錢 3 兩（窮奇寨的人不收）
const wjQQ = () => !!(S.evil && ((S.evil.known && S.evil.known.qq) || S.evil.in === 'qq'));   // 「要被引薦過」：跟窮奇寨有門路

/* ---------- 換日：主打與本地事件 ---------- */
function wjInit(d0) {
  const X = wjS(), FN = WJN.flag, L = WJ_LOCS.map((loc) => [loc, wjR('order:' + loc, d0)]).sort((a, b) => a[1] - b[1]);
  L.forEach(([loc], k) => { X.flag[loc] = { st: 'cool', next: d0 + FN.first[0] - 1 + FN.first[1] * k + Math.floor(wjR('first:' + loc, d0) * FN.first[2]), saw: 0 }; });
  for (const loc of WJ_LOCS) X.ev[loc] = { next: d0 - 1 + wjSpan(WJE.first, 'first:' + loc, d0 - 1), on: null, bad: 0 };
}
function wjTier(loc) {
  const lv = (v, th) => 1 + th.filter((x) => v >= x).length, FN = WJN.flag;
  return Math.max(lv(profLv(WJL[loc].flag.prof), FN.tierSkill), lv(day() - 1, FN.tierDay));
}
function wjFlagEnd(loc, d, expired) {
  const f = wjF(loc), fl = WJL[loc].flag;
  if (expired && f.knew && !P._away) log(fl.gone);
  Object.assign(f, { st: 'cool', next: d + wjSpan(WJN.flag.cool, 'cool:' + loc, d), knew: null, sawNow: false, esc: false, tier: 0, dead: {}, rh: null });
}
function wjTick(d) {
  const X = wjS(), FN = WJN.flag;
  for (const loc of WJ_LOCS) {
    const f = X.flag[loc]; if (d < f.next) continue;
    if (f.st === 'cool') Object.assign(f, { st: 'omen', next: d + wjSpan(FN.omen, 'omen:' + loc, d), since: d, dead: {} });
    else if (f.st === 'omen') { Object.assign(f, { st: 'on', next: d + wjSpan(FN.on, 'on:' + loc, d), tier: wjTier(loc), dead: {} }); if (loc === 'chakou') wjCvOpen(d); }
    else wjFlagEnd(loc, d, true);
  }
  // 主打的委託：期限到這一輪主打結束；主打沒了就作廢
  S.quests = S.quests.filter((q) => {
    if (!q.wjflag || q.status !== 'active') return true;
    const f = X.flag[q.wjflag]; if (f.st === 'on') { q.due = f.next - 1; return true; }
    if (f.st === 'omen') return true;
    log(fill(WJS.wq.flagGone, { title: q.title }), 'bad'); return false;
  });
  for (const loc of WJ_LOCS) {
    const e = X.ev[loc], f = X.flag[loc];
    if (e.on != null) { if (d >= e.on + WJE.dur) wjNeglect(loc, d); continue; }
    if (d < e.next) continue;
    if (f.st !== 'cool' || f.next <= d + WJE.dur - 1) { e.wait = 1; e.next = d + 1; continue; }   // 跟主打錯開
    if (e.wait) { e.wait = 0; e.next = d + WJE.after; continue; }   // 主打結束後 2 天
    if (loc === 'chakou' && !wjFee()) { e.next = d + wjSpan(WJE.every, 'every:' + loc, d); continue; }   // 自己人不設卡
    Object.assign(e, { on: d, heard: 0, t: null, pass: null, fight: 0, dead: {} });
  }
  wjShopFix();
}
function wjSettle(loc) { const e = wjE(loc); e.next = e.on + wjSpan(WJE.every, 'every:' + loc, e.on); e.on = null; e.fight = 0; }
function wjNeglect(loc, d) {
  const e = wjE(loc), L = WJL[loc].ev; e.bad = d + WJE.bad - 1;
  if (e.heard) log(fill(L.bad, { fee: wjFee(), m: WJE.badBuy }), 'bad');
  wjSettle(loc);
}
// 每一步（maps.js mapTick 包一層）：補跑換日、進地點那一行、看到主打
let WJ_AT = null, WJ_OUT = null;
function wjDay() {
  const X = wjS(), d = day();
  if (!X.d) { X.d = d; wjInit(d); }
  if (!wjLive()) { X.d = d; return; }
  while (X.d < d) { X.d++; wjTick(X.d); }
}
function wjStep() {
  if (!S || S.over) return;
  wjDay();
  const loc = P._away ? WJ_AT : wjIn();
  if (loc && loc !== WJ_AT && wjLive()) wjEnter(loc);   // ACT_FAST（測試）下不寫，免得擠掉別的測試看的最後一行記事
  if (loc) { wjSee(loc); wjRecord(loc); if (loc === 'chakou') wjGateStep(); }
  else if (outdoors()) WJ_OUT = [P.x, P.y];
  WJ_AT = loc;
  wjSync(); wjEntSync();
}
{ const MT0 = mapTick; mapTick = function (o) { MT0(o); wjStep(); }; }
{ const GM0 = gotoMap; gotoMap = function (id, x, y) { WJ_AT = null; GM0(id, x, y); if (S) { wjSync(); wjEntSync(); } }; }

/* ---------- 去過、發現過、看到主打、今天這裡 ---------- */
let WJ_SPO = null;   // 舊版時令點代號 → 第二版的採集點
function wjSpo() {
  if (WJ_SPO) return WJ_SPO; WJ_SPO = { cs_yecai: O.GN_CAI, cs_snowwater: O.GN_SNOW };
  for (const o in GN) if (GN[o].sp) WJ_SPO[GN[o].sp] = +o;
  return WJ_SPO;
}
const wjSpawns = (loc) => Object.keys(WJL[loc].spawns || {}).filter((id) => wjSpo()[id]);
const wjSpOn = (id) => { const o = wjSpo()[id]; return !!o && spawnOn(GN[o].when || {}, o); };
const wjSpItem = (id) => GN[wjSpo()[id]].item;
const wjSkillOn = (loc) => profLv(WJL[loc].skill.prof) >= WJN.skillLv;
function wjRecord(loc) {
  const X = wjS(), f = X.found[loc] || (X.found[loc] = {});
  X.seen[loc] = day();
  for (const id of wjSpawns(loc)) if (wjSpOn(id)) f[id] = 1;
  if (wjSkillOn(loc)) f.skill = 1;
}
function wjSee(loc) {
  const f = wjF(loc), fl = WJL[loc].flag; if (!f || f.st === 'cool' || P._away) return;
  if (f.st === 'on' && !f.sawNow) { f.sawNow = true; f.saw = (f.saw || 0) + 1; }
  if (f.knew === f.st) return;
  f.knew = f.st; f.heard = true; log(fl[f.st], 'good');
}
function wjEnter(loc) {
  const X = wjS(); wjRecord(loc);
  if (X.today[loc] === day()) return; X.today[loc] = day();
  const now = wjSpawns(loc).filter(wjSpOn).map((id) => wjName(wjSpItem(id)));
  const f = wjF(loc); if (f && f.st !== 'cool') now.push(fill(WJFS.today, { name: WJL[loc].flag.name, st: WJFS.st[f.st] }));
  if (wjEvOn(loc)) now.push('出了事：' + WJL[loc].ev.name);
  log(fill(WJS.today, { list: now.length ? now.join('、') : '跟平常一樣' }));
}

/* ---------- 地圖上的位置：目標座標就近找一格空地（每張圖蓋好後算一次） ---------- */
const WJ_T = {
  wild: {
    beast: [7, 66], prey: [10, 67], carcass: [11, 61], paw: [[14, 61], [13, 63], [12, 64], [10, 64], [9, 66]],
    zhi: [9, 49], guard: [[7, 48], [8, 47], [6, 50]],
    cv: [[64, 55, 'm'], [65, 55, 'w'], [68, 55, 'm'], [69, 55, 'w'], [72, 55, 'm'], [73, 55, 'w']], cvboss: [76, 54], cvg1: [67, 54], cvg2: [71, 54],
    rut: [[62, 57], [65, 56], [68, 57], [71, 56], [74, 57], [77, 56], [80, 57]], scout: [77, 59], scoutp: [75, 59],
    board_heitan_0: [77, 54], find_chakou: [91, 62], find_qingwu: [28, 47], find_kugu: [24, 74],
    gate: [86, 59], gate1: [85, 60], gate2: [82, 60],
    farmer: [24, 53], thug1: [25, 52], thug2: [22, 52], basket: [23, 52],
    tent: [21, 71], fire: [23, 72], hunter: [23, 73], wolf: [21, 71]
  },
  fuzhao: {
    bed: [84, 57, 10, 4], marker: [84, 53], board_fz06_0: [50, 42], find_fuzhao: [41, 63],
    caller: [56, 48], caller2: [58, 47]
  }
};
let WJ_OB = null, WJ_SPOT = {};
const wjWet = (g) => g === G.WATER || g === G.BRIDGE || (typeof wetGround === 'function' && wetGround(g)) || g === G.BOARD;
function wjOpen(x, y, road) {
  if (!inb(x, y) || x < 2 || y < 2 || x > MW - 3 || y > MH - 3) return false;
  const k = K(x, y); return !OB[k] && !NODE_AT[k] && ZN[k] < 0 && !wjWet(GR[k]) && (road || !ROAD[k]);
}
const wjWalk = (x, y) => inb(x, y) && !wjWet(GR[K(x, y)]) && (!OB[K(x, y)] || !ODEF[OB[K(x, y)]].b);
// 找一格：block＝擋路的物件（四鄰都要走得到）；wide＝寬兩格
function wjSpot(key, x, y, o) {
  o = o || {}; if (WJ_SPOT[key]) return WJ_SPOT[key];
  const ok = (a, b) => wjOpen(a, b, o.road) && (!o.wide || wjOpen(a + 1, b, o.road)) && (!o.block || DIRS.every(([dx, dy]) => (o.wide && dx === 1 && dy === 0) || wjWalk(a + dx, b + dy)))
    && (!o.wide || !o.block || DIRS.every(([dx, dy]) => (dx === -1 && dy === 0) || wjWalk(a + 1 + dx, b + dy))) && (!o.area || areaAt(a, b) === o.area);
  for (let r = 0; r <= 6; r++) {
    const ring = []; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r) ring.push([x + dx, y + dy]);
    ring.sort((a, b) => Math.hypot(a[0] - x, a[1] - y) - Math.hypot(b[0] - x, b[1] - y));
    for (const [a, b] of ring) if (ok(a, b)) return (WJ_SPOT[key] = [a, b]);
  }
  return (WJ_SPOT[key] = null);
}
function wjFresh() { if (WJ_OB !== OB) { WJ_OB = OB; WJ_SPOT = {}; WJ_KS = []; WJ_KEY = ''; WJ_GKS = []; WJ_GKEY = ''; } }
const wjT = () => WJ_T[CUR_MAP] || {};

/* ---------- 腐骨沼退水：地面真的換（前兆深水變淺水、岸邊露一圈黑泥；出現時中間是骨土、外圈是泥） ---------- */
function wjBedCells() {
  const [cx, cy, rx, ry] = WJ_T.fuzhao.bed, out = [];
  for (let y = cy - ry - 2; y <= cy + ry + 2; y++) for (let x = cx - rx - 2; x <= cx + rx + 2; x++) {
    if (!inb(x, y)) continue; const e = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + (vnoise(x / 3, y / 3, 714) - .5) * .4;
    if (e < 1.5) out.push([x, y, e]);
  }
  return out;
}
function wjGrWant() {
  const f = wjF('fuzhao'); if (CUR_MAP !== 'fuzhao' || !f || f.st === 'cool') return [];
  const out = [];
  for (const [x, y, e] of wjBedCells()) {
    const g = GR[K(x, y)], wet = g === G.DEEP || g === G.SHALLOW || g === G.BONEG || g === G.MUD;
    if (!wet) continue;
    if (f.st === 'omen') { if (e < 1) out.push([x, y, G.SHALLOW]); else if (e < 1.5) out.push([x, y, G.MUD]); }
    else out.push([x, y, e < .55 ? G.BONEG : e < 1.15 ? G.MUD : G.SHALLOW]);
  }
  return out;
}
let WJ_GKS = [], WJ_GKEY = '', WJ_GDRAWN = '';
function wjGrSync() {
  const want = wjGrWant(), key = want.map((w) => w.join(',')).join(';');
  if (key === WJ_GKEY && key === WJ_GDRAWN && WJ_GKS.every(([k, g]) => GR[k] === g)) return;
  for (let i = WJ_GKS.length - 1; i >= 0; i--) { const [k, g, g0] = WJ_GKS[i]; if (GR[k] === g) GR[k] = g0; }
  WJ_GKS = []; WJ_GKEY = key;
  for (const [x, y, g] of want) { const k = K(x, y); if (GR[k] === g) continue; WJ_GKS.push([k, g, GR[k]]); GR[k] = g; }
  if (key === WJ_GDRAWN) return;   // 地表快取（render.js GCACHE）已經是這個樣子：換圖回來不用重畫
  WJ_GDRAWN = key; for (const c of [...GCACHE.keys()]) if (c.startsWith('fuzhao:')) GCACHE.delete(c);   // 照 grave.js 的做法
  if (GSEASON >= 0) mapRedraw();
  if (GR[K(P.x, P.y)] === G.DEEP) { const p = [[0, -1], [0, 1], [-1, 0], [1, 0], [0, -2], [0, 2], [-2, 0], [2, 0]].map(([dx, dy]) => [P.x + dx, P.y + dy]).find(([x, y]) => passable(x, y)); if (p) { P.x = p[0]; P.y = p[1]; } }   // 水淹回來時人在骨層上：往岸邊挪
}

/* ---------- 擺設寫回地圖（照 stir.js stirSync 的做法）＋燈 ---------- */
let WJ_KS = [], WJ_KEY = '';
function wjObjWant() {
  const out = [], T = wjT(), put = (key, xy, o, v, opt) => { const p = wjSpot(key, xy[0], xy[1], opt); if (p) out.push([p[0], p[1], o, v || 0]); return p; };
  if (CUR_MAP === 'wild') {
    const fk = wjF('kugu'), fq = wjF('qingwu'), fc = wjF('chakou');
    if (fk && fk.st === 'omen') { T.paw.forEach((p, i) => put('paw' + i, p, O.WJ_PAW, i % 2)); put('carcass', T.carcass, O.WJ_CARCASS); }
    if (fk && fk.st === 'on') { put('prey', T.prey, O.WJ_PREY, 0, { block: 1 }); T.paw.slice(2).forEach((p, i) => put('paw' + (i + 2), p, O.WJ_PAW, i % 2)); }
    if (fq && fq.st === 'on') put('zhi', T.zhi, O.WJ_ZHI, 0, { block: 1 });
    if (fc && fc.st === 'omen') { T.rut.forEach((p, i) => put('rut' + i, p, O.WJ_RUT, i % 2, { road: 1 })); put('scout', T.scout, O.WJ_SCOUT, 0, { block: 1 }); }
    if (fc && fc.st === 'on') { T.rut.forEach((p, i) => put('rut' + i, p, O.WJ_RUT, i % 2, { road: 1 })); T.cv.forEach(([x, y, t], i) => { const p = put('cv' + i, [x, y], t === 'w' ? O.WJ_WAGON : O.WJ_MULE, i % 4 === 1 ? 0 : 1, { block: 1, wide: t === 'w' }); if (p && t === 'w') out.push([p[0] + 1, p[1], O.WIDE, 0]); }); }
    if (wjEvOn('chakou') || wjBad('chakou')) put('gate', T.gate, O.WJ_LOG, 0, { block: 1 });
    if (wjEvOn('qingwu')) put('basket', T.basket, O.WJ_BASKET, 0, { block: 1 });
    if (wjEvOn('kugu')) { put('tent', T.tent, O.TENT, 0, { block: 1 }); put('fire', T.fire, O.FIRE, 0, { block: 1 }); }
  }
  if (CUR_MAP === 'fuzhao') {
    const f = wjF('fuzhao');
    if (f && f.st === 'on') {
      const mk = wjBedMarker(); if (mk) out.push([mk[0], mk[1], O.WJ_BONEBED, 0]);
      for (const [x, y, e] of wjBedCells()) if (e < .5 && h2(x, y, 715) < .2 && !OB[K(x, y)] && !(mk && Math.abs(mk[0] - x) + Math.abs(mk[1] - y) < 3)) out.push([x, y, h2(x, y, 716) < .3 ? O.SKULL : O.BONES, (h2(x, y, 717) * 3) | 0]);
    }
  }
  for (const bid in WJ_SHOP) if (WJ_MAP[WJ_SHOP[bid].loc] === CUR_MAP) put('board_' + bid, T['board_' + bid], O.WJ_WQB, wjBoardVar(bid), { block: 1 });
  for (const loc of WJ_LOCS) if (WJ_MAP[loc] === CUR_MAP && wjFindQ(loc)) put('find_' + loc, T['find_' + loc], O.WJ_FIND, 0, { block: 1 });
  return out;
}
// 骨層的標記：外圈泥地上離目標最近的一格
function wjBedMarker() {
  if (WJ_SPOT.marker) return WJ_SPOT.marker;
  const [mx, my] = WJ_T.fuzhao.marker; let best = null, bd = 1e9;
  for (const [x, y, e] of wjBedCells()) { if (e < .6 || e >= 1.15 || OB[K(x, y)]) continue; const d = Math.hypot(x - mx, y - my); if (d < bd) { bd = d; best = [x, y]; } }
  return (WJ_SPOT.marker = best);
}
function wjSync() {
  if (!S || !OB) return;
  if (!OBJSPR[O.WJ_PAW]) buildWjSprites();
  if (!OBJSPR[O.BARRI] && typeof buildStirSprites === 'function') { const r = OBJSPR[O.RUBBLE]; buildStirSprites(); if (r) OBJSPR[O.RUBBLE] = r; }
  wjFresh();
  if (CUR_MAP === 'fuzhao') wjGrSync();
  const want = outdoors() ? wjObjWant() : [], key = want.map((w) => w.join(',')).join(';');
  if (key !== WJ_KEY || !WJ_KS.every(([k, o]) => OB[k] === o)) {
    for (let i = WJ_KS.length - 1; i >= 0; i--) { const [k, o, o0, v0] = WJ_KS[i]; if (OB[k] === o) { OB[k] = o0; if (v0 === undefined) delete OVAR[k]; else OVAR[k] = v0; } }
    WJ_KS = []; WJ_KEY = key;
    for (const [x, y, o, v] of want) { const k = K(x, y); if (OB[k] === o && OVAR[k] === v) continue; WJ_KS.push([k, o, OB[k], OVAR[k]]); OB[k] = o; OVAR[k] = v; }
    if (typeof buildMini === 'function' && GSEASON >= 0) buildMini();
  }
  for (let i = LIGHTS.length - 1; i >= 0; i--) if (LIGHTS[i].wj) LIGHTS.splice(i, 1);
  for (const [x, y, o] of want) if (ODEF[o].l) LIGHTS.push({ x, y, r: ODEF[o].l, o, wj: 1 });
}
{ const SS0 = stirSync; stirSync = function () { SS0(); wjSync(); }; }

/* ---------- 臨時的人與看守的東西（照 stir.js 的臨時人物；每一步對一次：該有的補上、不該有的收掉） ---------- */
const WLOOK = {
  boss: { head: 'hat', hair: '#3a2a22', skin: 0, body: 'robe', cloth: '#7a3a2a', trim: '#e6c84a', hat: '#5a4a3a' },
  guard: { head: 'short', hair: '#2a2622', skin: 2, body: 'armor', cloth: '#5f5040', pants: '#3a3430' },
  scout: { head: 'hat', hair: '#3a3028', skin: 3, body: 'tunic', cloth: '#7a6a4a', pants: '#4a4038', hat: '#a8885a' },
  gang: { head: 'hood', hair: '#2a2622', skin: 1, body: 'tunic', cloth: '#5a3a2a', pants: '#3a3430', mask: 1 },
  farmer: { head: 'hat', hair: '#4a3a2a', skin: 2, body: 'tunic', cloth: '#5a6a3a', pants: '#4a4438', hat: '#b8a46a' },
  thug: { head: 'bald', hair: '#2a2622', skin: 1, body: 'tunic', cloth: '#4a4a52', pants: '#33302c' },
  hunter: { head: 'beard', hair: '#3a2a22', skin: 2, body: 'tunic', cloth: '#6a5434', pants: '#3a3430' },
  swamp: { head: 'hat', hair: '#2a2622', skin: 1, body: 'tunic', cloth: '#4a5a5a', pants: '#3e3a2e', hat: '#a8955c' },
  swampw: { head: 'bun', hair: '#4a3a2a', skin: 1, body: 'dress', cloth: '#5a4a3a' }
};
const wjDef = (id, n, role, look, lines, o) => Object.assign({ id, n, role, job: 'drifter', temper: 'quiet', lvl: 3, look, pos: [0, 0], sched: [[0, 0, 0, 1]], lines, wjp: 1 }, o || {});
Object.assign(DEF, {
  wj_cvboss: wjDef('wj_cvboss', '商隊的掌櫃', '過路的大商隊', WLOOK.boss, ['走南闖北的貨，過了這村沒這店。', '車上的東西都是有數的，不講價。'], { shop: 'wj_caravan', lvl: 5 }),
  wj_cvg: wjDef('wj_cvg', '押車的鏢師', '過路的大商隊', WLOOK.guard, ['別靠車太近。', '這一路上不太平。'], { lvl: 6, brave: 1 }),
  wj_scout: wjDef('wj_scout', '探路的人', '商隊的探子', WLOOK.scout, ['這路口夠寬，車停得下。', '過兩天大隊就到了。']),
  wj_gang: wjDef('wj_gang', '斷路幫的人', '設卡的', WLOOK.gang, ['過路的，留下買路錢。', '看什麼看？'], { lvl: 4, brave: 1 }),
  wj_farmer: wjDef('wj_farmer', '藥農', '採藥的', WLOOK.farmer, ['我、我一年就採這麼點……', '求求兩位大爺……']),
  wj_thug: wjDef('wj_thug', '生面孔', '勒索藥農的', WLOOK.thug, ['看什麼？沒你的事。', '今天的份子錢還沒交呢。'], { lvl: 4, brave: 1 }),
  wj_hunter: wjDef('wj_hunter', '獵戶', '紮營的獵戶', WLOOK.hunter, ['天一黑那群狼就圍過來。', '柵欄都被撞歪了。'], { lvl: 5, brave: 1 }),
  wj_caller: wjDef('wj_caller', '水寨的漢子', '找人的', WLOOK.swamp, ['阿水——！阿水——！', '他昨天進沼裡探路，到現在沒回來。']),
  wj_caller2: wjDef('wj_caller2', '寨裡的婦人', '找人的', WLOOK.swampw, ['老天保佑……', '那孩子水性好，可沼裡不比河裡。']),
  wj_lost: wjDef('wj_lost', '阿水', '被救回來的沼民', WLOOK.swamp, ['……多、多謝……', '腿陷進去就拔不出來了。'])
});
for (const id of ['wj_cvboss', 'wj_cvg', 'wj_scout', 'wj_gang', 'wj_farmer', 'wj_thug', 'wj_hunter', 'wj_caller', 'wj_caller2', 'wj_lost']) AFF_GIFT[id] = GIFT_JOB.drifter;
if (!FOE_SPR.xiao && FOE_SPR.pit_xiao) FOE_SPR.xiao = FOE_SPR.pit_xiao;
// 「大的」：照原種複製一份，名字加「大」，畫大一號（皮肉品級在剝皮時升一級）
for (const id of Object.keys(FOE)) if (FOE[id].beast && !id.startsWith('wjbig_')) { FOE['wjbig_' + id] = Object.assign({}, FOE[id], { name: WJN.bigName + FOE[id].name, base: FOE[id].base || id }); FOE_SPR['wjbig_' + id] = FOE_SPR[id]; }
const wjBigId = (m) => (FOE['wjbig_' + m] ? 'wjbig_' + m : m);
// 這張圖該有的：[id, 'npc'|'mon', def 或 mon, x, y, 額外欄位]
function wjEntWant() {
  const out = [], T = wjT(); if (!outdoors()) return out;
  const at = (key, xy) => { const p = wjSpot('e_' + key, xy[0], xy[1]); return p || xy; };
  const npc = (id, def, xy, o) => out.push([id, 'npc', def, ...at(id, xy), o || {}]);
  if (CUR_MAP === 'wild') {
    const fc = wjF('chakou');
    if (fc && fc.st === 'omen') npc('wj_scout', 'wj_scout', T.scoutp);
    if (fc && fc.st === 'on') { npc('wj_cvboss', 'wj_cvboss', T.cvboss); npc('wj_cvg1', 'wj_cvg', T.cvg1); npc('wj_cvg2', 'wj_cvg', T.cvg2); }
    for (const loc of ['kugu', 'qingwu']) {
      const f = wjF(loc); if (!f || f.st !== 'on') continue;
      const [foes, mult] = WJL[loc].flag.foes[f.tier - 1], home = loc === 'kugu' ? T.beast : T.zhi;
      foes.forEach((m, i) => { if (f.dead && f.dead[i]) return;
        const xy = loc === 'kugu' ? [home[0] + [0, 2, 1][i % 3], home[1] + [0, -1, 2][i % 3]] : T.guard[i % T.guard.length];
        out.push(['wj_f_' + loc + '_' + f.since + '_' + i, 'mon', loc === 'kugu' && i === 0 ? wjBigId(m) : m, ...at('f' + loc + i, xy), { wjk: 'f:' + loc, wji: i, mult, rad: loc === 'kugu' ? 4 : 1, big: loc === 'kugu' && i === 0 }]); });
    }
    const ec = wjE('chakou'); if (ec && (ec.on != null || ec.bad >= day()) && !ec.fight) { npc('wj_gang1', 'wj_gang', T.gate1); npc('wj_gang2', 'wj_gang', T.gate2); }
    if (ec && ec.fight === 1) wjFoesWant(out, 'chakou', WJE.gateFoes, [T.gate1, T.gate2]);
    const eq = wjE('qingwu');
    if (eq && eq.on != null) { npc('wj_farmer', 'wj_farmer', T.farmer); if (!eq.fight) { npc('wj_thug1', 'wj_thug', T.thug1); npc('wj_thug2', 'wj_thug', T.thug2); } else wjFoesWant(out, 'qingwu', WJE.extortFoes, [T.thug1, T.thug2]); }
    const ek = wjE('kugu');
    if (ek && ek.on != null) {
      npc('wj_hunter', 'wj_hunter', T.hunter);
      if (isNight() || ek.fight) wjFoesWant(out, 'kugu', WJL.kugu.ev.foes[wjTier('kugu') - 1][0], [T.wolf], 4);
    }
  }
  if (CUR_MAP === 'fuzhao') {
    const f = wjF('fuzhao');
    if (f && f.st === 'on') {
      const [foes, mult] = WJL.fuzhao.flag.foes[f.tier - 1], [cx, cy] = WJ_T.fuzhao.bed;
      foes.forEach((m, i) => { if (!(f.dead && f.dead[i])) out.push(['wj_f_fuzhao_' + f.since + '_' + i, 'mon', m, cx - 2 + i * 2, cy, { wjk: 'f:fuzhao', wji: i, mult, rad: 3 }]); });
    }
    const e = wjE('fuzhao'); if (e && e.on != null) { npc('wj_caller', 'wj_caller', WJ_T.fuzhao.caller); npc('wj_caller2', 'wj_caller2', WJ_T.fuzhao.caller2); }
    if (S.wj && S.wj.lost && S.wj.lost.until > S.t) npc('wj_lost', 'wj_lost', WJ_T.fuzhao.caller);
  }
  return out;
}
function wjFoesWant(out, loc, foes, spots, rad) {
  const e = wjE(loc);
  foes.forEach((m, i) => { if (!(e.dead && e.dead[i])) { const xy = spots[i % spots.length]; out.push(['wj_e_' + loc + '_' + e.on + '_' + i, 'mon', m, xy[0], xy[1], { wjk: 'e:' + loc, wji: i, rad: rad || 2, aw: e.fight === 1 }]); } });
}
function wjEntSync() {
  if (!S || !OB || P._away) return;
  wjFresh();
  const want = wjEntWant(), ids = new Set(want.map((w) => w[0]));
  const gone = S.ents.filter((e) => e.wjid && !ids.has(e.wjid) && !(e.k === 'mon' && e.aw && !e.dead));
  if (gone.length) S.ents = S.ents.filter((e) => !gone.includes(e));
  for (const [id, kind, what, x, y, o] of want) {
    if (S.ents.some((e) => e.wjid === id && !e.dead)) continue;
    if (S.ents.some((e) => e.wjid === id && e.dead)) continue;   // 打死了的等這一輪結束
    let e;
    if (kind === 'npc') { const d = DEF[what]; d.pos = [x, y]; d.sched = [[0, x, y, 1]]; e = mkNpc(d); e.id = id; }
    else { e = mkMon(what, x, y, id); e.hx = x; e.hy = y; e.wjk = o.wjk; e.wji = o.wji; e.wjr = o.rad; if (o.mult && o.mult !== 1) e.hp = e.mhp = Math.round(e.mhp * o.mult); if (o.big) e.wjBig = 1; }
    e.wjid = id; e.x = x; e.y = y; S.ents.push(e); placeNear(e, x, y);
    if (kind === 'mon' && o.aw) alertFoe(e, false);
  }
}
// 守著的東西：還沒被惹就在原地附近走，不看人
{ const MT0 = monTurn; monTurn = function (e) {
  if (e.wjk && !e.aw) {
    if (e.hp < (e._hp === undefined ? e.mhp : e._hp)) { wjAlert(e.wjk, e); return MT0(e); }
    if (rnd() < (e.wjBig ? .45 : .25)) wander(e, e.hx, e.hy, e.wjr || 2);
    return;
  }
  return MT0(e);
}; }
function wjAlert(key, but) { for (const o of S.ents) if (o.wjk === key && !o.dead && !o.aw && o !== but) alertFoe(o, false); }
// 大的畫大一號
{ const DE0 = drawEnt; drawEnt = function (e, p, now) {
  if (!e.wjBig || e.dead) return DE0(e, p, now);
  const cx = Math.round(p[0] * 16 - camx) + 8, cy = Math.round(p[1] * 16 - camy) + 15;
  vg.save(); vg.translate(cx, cy); vg.scale(1.6, 1.6); vg.translate(-cx, -cy); DE0(e, p, now); vg.restore();
}; }

/* ---------- 打死：主打、事件、護送；追到大的皮肉升一級 ---------- */
const WJ_UP = { white: 'blue', blue: 'rare', rare: 'rare', legend: 'legend' };
SKIN_HOOKS.push((e) => { if (e.wjBig && !e.wjk) for (const it of e.inv) if (['hide', 'hide_fine', 'meat', 'beast_meat'].includes(it.id)) it.q = WJ_UP[gradeOf(it)]; });   // 剝皮取肉時（skin.js）
KILL_HOOKS.push((e) => {
  if (e.k !== 'mon') return;
  if (!e.wjk) return;
  const [t, loc] = e.wjk.split(':'), st = t === 'f' ? wjF(loc) : t === 'e' ? wjE(loc) : null;
  if (t === 'esc') { if (!S.ents.some((o) => o !== e && o.wjk === e.wjk && !o.dead)) { const n = WJN.flag.caravan.escortSilver[(wjF('chakou').tier || 1) - 1]; P.gold += n; log(`商隊的人追上來道謝，掌櫃塞給你 ${n} 兩。`, 'good'); UI.float(P.x, P.y, `+${n} 兩`, '#f2c94d'); } return; }
  if (!st) return; (st.dead || (st.dead = {}))[e.wji] = 1;
  if (S.ents.some((o) => o !== e && o.wjk === e.wjk && !o.dead)) return;
  if (t === 'f') {
    const fl = WJL[loc].flag, T = st.tier || 1, got = [];
    for (const [id, n] of fl.win.concat(fl.fixed || [])) { const k = fl.win.some((w) => w[0] === id) && !(fl.fixed || []).some((w) => w[0] === id) ? n * T : n; e.inv.push({ id, n: k }); got.push(wjName(id) + ' ×' + k); }
    log(`${fl.name}：打贏了。${got.join('、')}留在牠身上。`, 'good');
    wjFlagEnd(loc, day(), false);
  } else if (t === 'e') {
    const L = WJL[loc].ev;
    if (loc === 'kugu') for (const [id, n] of L.loot) e.inv.push({ id, n });
    log(loc === 'chakou' ? WJS.ev.forceWin : WJS.ev.win, 'good');
    if (loc === 'chakou') { st.pass = day(); wjFav('heitan_0', WJE.fav.force); }
    if (st.on != null) wjSettle(loc); else st.bad = 0;   // 不管的那幾天硬闖贏了：卡就散了
  }
});

/* ---------- 主打的互動 ---------- */
function wjFoesTxt(loc) { const f = wjF(loc); return WJL[loc].flag.foes[(f.tier || 1) - 1][0].map((m) => FOE[m].name).join('、'); }
function wjFlagMenu(loc, x, y) {
  const f = wjF(loc), fl = WJL[loc].flag; if (!f || f.st !== 'on') return log(WJFS.gone);
  wjSee(loc);
  const so = fl.soft, opts = [
    { label: `${WJFS.fight}・${fill(WJFS.fightNote, { foes: wjFoesTxt(loc) })}`, cls: 'danger', fn: () => { log('你動手了。', 'bad'); wjAlert('f:' + loc); } },
    { label: `${so.label}・${so.chk ? `${PROF[so.chk[0]].name}檢定 ${wjPc(so.chk)}，` : ''}${WJN.flag.softH} 小時`, fn: () => wjSoft(loc) },
    { label: WJFS.leave, fn: () => log(WJFS.left) }
  ];
  headOpen({ kind: 'obj', at: [x, y], title: fill(WJFS.title, { name: fl.name }), text: fl.on + '（' + fill(WJFS.tier, { n: '一二三'[f.tier - 1] }) + '）\n' + so.note, opts });
}
function wjSoft(loc, go) {
  const fl = WJL[loc].flag, so = fl.soft, f = wjF(loc);
  if (!go) return actRing(WJN.flag.softH * 60, so.label, () => wjSoft(loc, 1));
  if (!f || f.st !== 'on') return log(WJFS.gone);
  passTime(WJN.flag.softH * 60, { safe: 1, fat: WJN.flag.softFat / WJN.flag.softH }); if (S.over) return;
  if (so.chk && !wjChk(so.chk)) { log(so.fail, 'bad'); wjAlert('f:' + loc); return; }
  const got = so.got.map(([id, n]) => { addItem(id, n * f.tier); return wjName(id) + ' ×' + n * f.tier; }).join('、');
  log(so.ok + got + '。', 'good'); UI.float(P.x, P.y, so.label, '#8fd07f');
  wjFlagEnd(loc, day(), false); wjSync(); wjEntSync(); UI.refresh();
}
Object.assign(ODEF[O.WJ_PREY], { use(x, y) { wjFlagMenu('kugu', x, y); }, hint() { return { how: '撞上去', act: '看異獸', t: '', st: '動手、遠遠跟著或先不管', off: false }; } });
Object.assign(ODEF[O.WJ_ZHI], { use(x, y) { wjFlagMenu('qingwu', x, y); }, hint() { return { how: '撞上去', act: '看霧心靈藥', t: '', st: '有東西守著', off: false }; } });
Object.assign(ODEF[O.WJ_BONEBED], { use(x, y) { wjFlagMenu('fuzhao', x, y); }, hint() { return { how: '撞上去', act: '看骨層', t: '', st: '泥裡有東西在動', off: false }; } });
ODEF[O.WJ_SCOUT].hint = () => ({ how: '撞上去', act: '看記號', t: '', st: '前兆：' + WJL.chakou.flag.omen, off: false });
for (const o of [O.WJ_PAW, O.WJ_CARCASS, O.WJ_RUT]) ODEF[o].hint = () => ({ how: '走過去', act: ODEF[o].n, t: '', st: '前兆：' + ODEF[o].t, off: true });

// 岔口的大商隊：掌櫃是店（買賣照第二版的格子面板），護送一程
SHOPS.wj_caravan = { n: '過路的大商隊', buys: ['x'], only: [], stock: [], daily: () => wjCvRows() };
SHOP_CASH.wj_caravan = 400;
const WJ_CV = WJN.flag.caravan;
const wjCvPrice = (id) => { let p = null; for (const sh in SHOPS) for (const r of SHOPS[sh].stock || []) if (r[0] === id && sh !== 'wj_caravan' && (p === null || r[2] < p)) p = r[2]; return Math.max(1, Math.round((p === null ? ITEMS[id].v * 1.8 : p) * WJ_CV.mark)); };
function wjCvOpen(d) {
  const f = wjF('chakou'), X = wjS();
  SHOPS.wj_caravan.stock = WJ_CV.goods.filter(([id, ns]) => ITEMS[id] && ns[f.tier - 1] > 0).map(([id, ns]) => [id, ns[f.tier - 1], wjCvPrice(id)]);
  // 收購單：四個地點的特產，扣掉任何店架上有賣的與商隊自己賣的（免得買來轉賣）
  const shelf = new Set(Object.values(SHOPS).flatMap((s) => (s.stock || []).map((r) => r[0]))), pool = [];
  for (const loc of WJ_LOCS) for (const id of WJL[loc].stay.concat(wjSpawns(loc).map(wjSpItem))) if (!pool.includes(id) && ITEMS[id] && SHL_DATA.PRICES.huiyao[id] && SHL_DATA.PRICES.duyin[id] && !shelf.has(id)) pool.push(id);
  X.cvBuy = pool.map((id) => [id, wjR('buy:' + id, d)]).sort((a, b) => a[1] - b[1]).slice(0, WJ_CV.buyN).map((x) => x[0]);
  X.cvSold = {}; X.cvR = f.since;
  SHOPS.wj_caravan.only = X.cvBuy; S.shops.wj_caravan = SHOPS.wj_caravan.stock.map(([id, n]) => ({ id, n })); if (S.cash) S.cash.wj_caravan = SHOP_CASH.wj_caravan;
}
function wjCvRows() { const f = wjF('chakou'); if (!f || f.st !== 'on') return []; return S.shops.wj_caravan && S.wj.cvR === f.since ? S.shops.wj_caravan : SHOPS.wj_caravan.stock.map(([id, n]) => ({ id, n })); }
function wjCvFix() { const X = S.wj; if (X && X.cvR && wjOn('chakou') && !SHOPS.wj_caravan.stock.length) { const r = X.cvR, s = S.shops.wj_caravan; wjCvOpen(r); if (s) S.shops.wj_caravan = s; } }   // 讀檔：貨表與收購單照存檔那一輪補回
const wjCvLeft = (id) => { const f = wjF('chakou'); return Math.max(0, WJ_CV.buyCap[(f.tier || 1) - 1] - ((S.wj.cvSold || {})[id] || 0)); };
PRICE_MULTS.unshift((e, id) => (shopOf(e) === 'wj_caravan' ? priceBonus() / seasonMult(id) : 1));   // 不講價（排最前面：tests/plague.js 拿最後一個當疫病的藥價）
SELL_MULTS.push((e, it) => {
  if (shopOf(e) !== 'wj_caravan') return 1;
  const P2 = SHL_DATA.PRICES, v = Math.min(P2.huiyao[it.id] || ITEMS[it.id].v, P2.duyin[it.id] || ITEMS[it.id].v) * WJ_CV.buyMul;
  return v / (ITEMS[it.id].v * 1.15 * priceBonus());
});
{ const SL0 = stallLeft; stallLeft = function (sh, it, p) { return sh === 'wj_caravan' ? wjCvLeft(it.id) : SL0(sh, it, p); }; }
{ const SD0 = stallSold; stallSold = function (sh, it, k, p) { if (sh === 'wj_caravan') { const s = S.wj.cvSold || (S.wj.cvSold = {}); s[it.id] = (s[it.id] || 0) + k; return; } SD0(sh, it, k, p); }; }
function wjEscort(go) {
  const f = wjF('chakou'); if (!f || f.st !== 'on' || f.esc) return;
  if (!go) return actRing(WJ_CV.escortH * 60, '護送', () => wjEscort(1));
  f.esc = true; passTime(WJ_CV.escortH * 60, { safe: 1 }); if (S.over) return;
  log(WJFS.escortGo, 'bad');
  const foes = WJL.chakou.flag.foes[f.tier - 1][0];
  foes.forEach((m) => { const e = spawnFoe(m, P.x, P.y); placeNear(e, P.x + 2, P.y); e.wjk = 'esc'; alertFoe(e, false); });
  UI.stopAuto(); UI.refresh();
}

/* ---------- 本事才看得到的點：暗記（良品包袱）、暗徑（大獸） ---------- */
// kind 照藥草算（gather.js 只對藥草以外的點數「開了幾處」）；實際怎麼採由下面包的 doGather 接手
Object.assign(GN, { [O.GN_MARK]: { item: 'road_pack', kind: 'herb', skill: 'zong', q: 'blue' }, [O.GN_TRAIL]: { item: 'hide', kind: 'herb', skill: 'zong', trail: 1 } });
LAYOUT['野徑岔口'].push([O.GN_MARK, 1]); LAYOUT['枯骨獸徑'].push([O.GN_TRAIL, 1]);
// 岔口地方小，照 LAYOUT 擺不下：灰窯原蓋好後在地點裡就近補一格（不擋路）
{ const PN0 = placeNodes; placeNodes = function (from) {
  PN0(from); if (from) return;
  for (const [nm, o, xy] of [['野徑岔口', O.GN_MARK, [88, 60]], ['枯骨獸徑', O.GN_TRAIL, [6, 62]]]) {
    if (Object.values(NODE_AT).some((n) => n.o === o)) continue;
    const a = AREAS.find((x) => x[0] === nm); wjFresh(); const p = wjSpot('node' + o, xy[0], xy[1], { block: 1, area: a });
    if (p) { const k = K(p[0], p[1]); OB[k] = o; NODE_AT[k] = { o, i: 0, n: 1, a: nm }; }
  }
}; }
{ const DG0 = doGather; doGather = function (k, go) {
  const N = NODE_AT[k], d = N && GN[N.o];
  if (!d || !(d.q || d.trail)) return DG0(k, go);
  if (S.over || S.arrest || nodePicked(k) || !nodeShown(k)) return;
  const trail = !!d.trail;
  if (dangerNear()) return log('附近有敵人，沒辦法專心。', 'bad');
  if (!go) return actRing(trail ? 60 : WJN.pick.hours * 60, trail ? '追蹤' : '挖', () => doGather(k, 1));
  if (!passTime(trail ? 60 : WJN.pick.hours * 60, { fat: trail ? 3 : WJN.pick.fat / WJN.pick.hours })) { if (!S.over && !S.arrest) log('你被打斷了。', 'bad'); return; }
  (S.nodes || (S.nodes = {}))[k] = gday();
  if (!trail) { addItem('road_pack', 1, 0, d.q); log(WJS.pickBlue, 'good'); return UI.refresh(); }
  gainProf('zong', 5, 30);
  const x = k % MW, y = (k / MW) | 0, e = spawnFoe(wjBigId('boar'), x, y); e.wjBig = 1; placeNear(e, x - 3, y + 2); alertFoe(e, false);
  log(`你順著暗徑追進灌木深處——一頭${FOE[e.mon].name}正低頭拱土，聽見動靜轉過頭來！`, 'bad'); UI.stopAuto(); UI.refresh();
}; }
{ const OH0 = objHint; objHint = function (k) {
  const N = NODE_AT[k]; if (N && (N.o === O.GN_TRAIL || N.o === O.GN_MARK) && !nodeHidden(k)) { const p = nodePicked(k), tr = N.o === O.GN_TRAIL; return { how: '撞上去', act: tr ? '追大獸' : '挖暗記下的包袱', t: tr ? '1 小時' : '半小時', st: p ? '今天弄過了' : tr ? '追蹤 50 才看得出來的獸道' : '追蹤 50 才認得出的記號', off: p }; }
  return OH0(k);
}; }
// 打開良品包袱：照舊版 PACK.blue
{ const OP0 = openPack; openPack = function (idx) {
  const it = P.inv[idx]; if (!it || it.id !== 'road_pack' || gradeOf(it) !== 'blue') return OP0(idx);
  const T = WJD.PACK.blue, tot = T.reduce((a, r) => a + r[2], 0); S.opened = S.opened || 0;
  let u = wr('wild:pack', day(), S.opened++) * tot, row = T[T.length - 1];
  for (const r of T) { u -= r[2]; if (u < 0) { row = r; break; } }
  const st = it.st, name = itemName(it); removeItem(idx, 1);
  let got; if (row[0] === '$') { P.gold += row[1]; got = `銀兩 ${row[1]} 兩`; } else { addItem(row[0], row[1], st); got = `${ITEMS[row[0]].n} ×${row[1]}`; }
  log(fill(WJS.open, { name, got }), 'good'); UI.refresh();
}; }
// 追蹤野獸：照追蹤 25／50／75 一成、兩成、三成追到「大的」
const wjBigP = (lv) => { let p = 0; WJN.bigLv.forEach((t, i) => { if (lv >= t) p = WJN.bigP[i]; }); return p; };
{ const TL0 = trackLair; trackLair = function (i, go) {
  const r = TL0(i, go);
  if (go && S.trk && S.trk.lair === i && S.trk.until === S.t + 180) {
    const u = window.WILDX_FORCE && typeof WILDX_FORCE.big === 'number' ? WILDX_FORCE.big : wr('wj:big:' + mapId() + i, day(), (S.stats && S.stats.kills) || 0);
    const e = S.ents.filter((x) => !x.dead && x.lair === i && FOE[x.mon].beast && !x.wjBig).sort((a, b) => mdist(a, P) - mdist(b, P))[0];
    if (e && u < wjBigP(profLv('zong'))) { e.mon = wjBigId(e.mon); e.wjBig = 1; log(`其中一頭特別大——是頭${FOE[e.mon].name}。`, 'good'); }
  }
  return r;
}; }

/* ---------- 本地委託：野外分店門口的小木牌 ---------- */
const wjRound = (d) => Math.floor((d - 1) / WJQ.every);
const wjFav = (bid, n) => { const X = wjS(), v0 = X.fav[bid] || 0; X.fav[bid] = clamp(Math.round((v0 + n) * 10) / 10, FV.MIN, FV.MAX); if (n) log(`${SHOPS[bid].n}好感 ${n > 0 ? '+' : '−'}${Math.abs(n)}（${FV_STR.call[favorTierOf(X.fav[bid])]}）。`, n > 0 ? 'good' : 'bad'); };
const wjTierOf = (bid) => favorTierOf((S.wj && S.wj.fav[bid]) || 0);
const wjKin = (bid) => FV_ORDER.indexOf(wjTierOf(bid)) >= FV_ORDER.indexOf('kin');
const wjPick = (arr, u, i) => arr[(Math.floor(u * arr.length) + (i || 0)) % arr.length];
function wjMake(bid, r, key, i, cnt) {
  const o = WJ_SHOP[bid], q = WJL[o.loc].shops[bid].wq, tag = bid + ':' + r + ':' + key, g = wjPick(q.gift, wjR('wq:' + tag + ':gift', r));
  const sp = { key, bid, r, gift: g, fav: WJQ.fav, kin: key === 'k' };
  if (key === 'f') { const k = q.flag; return Object.assign(sp, { st: 'flag', kind: 'collect', item: k, need: 1, pay: Math.round(SHL_DATA.PRICES.huiyao[k] * WJQ.flagPay), fav: WJQ.favFlag, title: fill(WJS.wq.t.flag, { item: wjName(k) }) }); }
  const st = wjPick(q.st, wjR('wq:' + bid + ':st', r), i), u = wjR('wq:' + bid + ':c', r), j = cnt[st] = (cnt[st] === undefined ? 0 : cnt[st] + 1);
  if (st === 'collect') {
    const sea = SHL_TIME.seasonOf(r * WJQ.every * 1440 + 600), L = WJL[o.loc];
    const on = q.colOnly ? [] : wjSpawns(o.loc).filter((id) => { const w = GN[wjSpo()[id]].when; return !(w && w.season && !w.season.includes(sea)); }).map((id) => [wjSpItem(id), 1 + (wjR('wq:' + tag + ':n', r) < .5 ? 0 : 1)]);
    const pool = on.filter((x) => (SHL_DATA.PRICES.huiyao[x[0]] || 0) >= WJQ.minPrice).concat((q.col || []).filter((c) => !on.some((x) => x[0] === c[0])));
    if (!pool.length || !L) return null;
    const [k, n] = wjPick(pool, u, j);
    return Object.assign(sp, { st, kind: 'collect', item: k, need: n, pay: Math.round((Math.round(SHL_DATA.PRICES.huiyao[k] * n * 1.8) + 6) * WJQ.pay), title: fill(WJS.wq.t.collect, { item: wjName(k), n }) });
  }
  const what = wjPick(WJS.wq.what[bid], u, j);   // 找（舊版另有獵、守，只在獵棚、馴獸棚，第二版還沒有那兩間）
  return Object.assign(sp, { st: 'find', kind: 'wjfind', item: what, need: 1, pay: WJQ.find.pay, title: fill(WJS.wq.t.find, { loc: WJ_NAME[o.loc], what }) });
}
function wjBoard(bid) {
  const o = WJ_SHOP[bid], d = day(), r = wjRound(d), n = WJQ.n[0] + Math.floor(wjR('wq:' + bid + ':n', r) * (WJQ.n[1] - WJQ.n[0] + 1)), keys = [];
  for (let i = 0; i < n; i++) keys.push('n' + i);
  if (wjKin(bid)) keys.push('k');
  const f = wjF(o.loc), fs = f && f.st !== 'cool' ? f.since : null; if (fs !== null) keys[keys.length - 1] = 'f';
  const w = (S.wj && S.wj.wq[bid]) || {}, seen = {}, cnt = {};
  return keys.map((k, i) => wjMake(bid, r, k, i, cnt)).filter((sp) => { if (!sp) return false; const t = sp.st + (sp.item || ''); if (seen[t]) return false; seen[t] = 1; return sp.key === 'f' ? w.f !== fs : !(w.r === r && (w.took || []).includes(sp.key)); });
}
const wjMine = (bid) => S.quests.filter((q) => q.wj === bid && (q.status === 'active' || q.status === 'done'));
const wjReady = (q) => q.status === 'done' || (q.status === 'active' && q.kind === 'collect' && countItem(q.item) >= q.need);
const wjGift = (g) => wjName(g[0]) + ' ×' + g[1];
function wjTake(bid, key) {
  const sp = wjBoard(bid).find((x) => x.key === key); if (!sp) return;
  const X = wjS(), d = day(), o = WJ_SHOP[bid], w = X.wq[bid] = Object.assign({}, X.wq[bid]);
  if (w.r !== sp.r) { w.r = sp.r; w.took = []; }
  w.took = (w.took || []).concat(key);
  const q = { id: 'wq' + (++S.uid), town: 'huiyao', giver: o.keeper, wj: bid, kind: sp.kind, fixed: false, prog: 0, need: sp.need, status: 'active', taken: d, reward: sp.pay, fm: 1,
    title: (sp.kin ? '【' + WJS.wq.kin + '】' : '') + sp.title, wjgift: sp.gift, wjfav: sp.fav, due: d + WJQ.days - 1, item: sp.item, where: WJ_NAME[o.loc] };
  if (sp.key === 'f') { const f = wjF(o.loc); w.f = f.since; q.wjflag = o.loc; q.due = f.st === 'on' ? f.next - 1 : null; }
  if (sp.kind === 'wjfind') q.wjloc = o.loc;
  S.quests.push(q); log(fill(WJS.wq.took, { title: q.title, who: SHOPS[bid].n })); UI.refresh();
}
function wjClaim(q) {
  if (!wjReady(q)) return;
  if (q.kind === 'collect') takeItems(q.item, q.need);
  const g = q.wjgift; q.status = 'claimed'; P.gold += q.reward; S.stats.bounties = (S.stats.bounties || 0) + 1; gainProf('yi', 4);
  addItem(g[0], g[1], 0, g[2]);
  log(fill(WJS.wq.done, { title: q.title, pay: q.reward, gift: wjGift(g) }), 'good');
  wjFav(q.wj, q.wjfav); UI.refresh();
}
const wjFresh2 = (bid) => { const w = (S.wj && S.wj.wq[bid]) || {}; return w.saw !== wjRound(day()) && wjBoard(bid).length > 0; };
const wjBoardVar = (bid) => (!S || !S.quests ? 0 : wjFresh2(bid) ? 2 : wjBoard(bid).length || wjMine(bid).length ? 1 : 0);
function wjBoardPanel(bid) {
  const X = wjS(); X.wq[bid] = Object.assign({}, X.wq[bid], { saw: wjRound(day()) });
  openPanel({ live: 1, sel: null,
    list() { return wjMine(bid).map((q) => ({ q })).concat(wjBoard(bid).map((sp) => ({ sp }))); },
    cur() { const l = this.list(); return l.find((x) => (x.q ? x.q.id : x.sp.key) === this.sel) || l[0] || null; },
    render() {
      const l = this.list(), c = this.cur(), ic = (x) => (x.kind === 'collect' ? itemIconURL(x.item) : itemIconURL('parcel'));
      const rows = l.map((x) => { const v = x.q || x.sp, id = x.q ? x.q.id : x.sp.key; return `<button class="it${x === c ? ' sel' : ''}" type="button" data-act="sel" data-arg="${id}"><img src="${ic(v)}" alt=""><span>${esc(x.q ? x.q.title : (x.sp.kin ? '【' + WJS.wq.kin + '】' : '') + x.sp.title)}${x.q ? (wjReady(x.q) ? '<span class="eq">可交付</span>' : '<span class="qa">已接</span>') : ''}</span><span class="q">${x.q ? (x.q.due ? `第 ${x.q.due} 日前` : '主打期間') : x.sp.key === 'f' ? WJS.wq.dueFlag : fill(WJS.wq.due, { d: WJQ.days })}</span><span class="p">${v.pay || v.reward} 兩</span></button>`; }).join('')
        || `<div class="empty">${WJS.wq.none}</div>`;
      let det = '<p class="note">選一張看內容。</p>';
      if (c) {
        const v = c.q || c.sp, acts = [];
        if (c.sp) acts.push(optHTML({ act: 'take', label: '接下', extra: `${v.pay} 兩＋${wjGift(v.gift)}・好感 +${v.fav}` }));
        if (c.q && wjReady(c.q)) acts.push(optHTML({ act: 'claim', label: '交付', extra: `得銀 ${c.q.reward} 兩＋${wjGift(c.q.wjgift)}` }));
        const need = c.q && !wjReady(c.q) ? (c.q.kind === 'collect' ? `${wjName(c.q.item)} ${countItem(c.q.item)}／${c.q.need}` : `到${c.q.where}找（地上有記號的地方）`) : '';
        const st = [['委託', esc(c.q ? c.q.title : v.title)], ['地點', WJ_NAME[WJ_SHOP[bid].loc]], ['報酬', `${v.pay || v.reward} 兩＋${wjGift(v.wjgift || v.gift)}`], ['好感', '+' + (v.fav || v.wjfav)]];
        if (need) st.push(['進度', need]);
        det = `<div class="dt-h"><img src="${ic(v)}" alt=""><b>${esc(c.q ? c.q.title : v.title)}</b><small>${{ collect: '收', wjfind: '找' }[v.kind]}${(c.q ? c.q.wjflag : c.sp.key === 'f') ? '・主打' : ''}</small></div>
<div class="stats qst">${st.map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('')}</div><p class="note">${v.kind === 'collect' ? '帶齊了回這塊木牌交。' : `到${WJ_NAME[WJ_SHOP[bid].loc]}找地上可疑的痕跡，撞上去找 1 小時（探幽檢定 ${wjPc(WJQ.find.chk)}）。`}</p>${acts.length ? `<div class="acts">${acts.join('')}</div>` : ''}`;
      }
      const T = wjTierOf(bid);
      return { title: `本地委託<small>${SHOPS[bid].n}・${fill(WJS.wq.head.replace('本地委託・', ''), { d: (wjRound(day()) + 1) * WJQ.every })}・${FV_STR.call[T]}${wjKin(bid) ? '・熟人多一張' : ''}</small>`, cls: 'wide', body: `<div class="qb"><div class="list">${rows}</div><div class="detail">${det}</div></div>` };
    },
    on: { sel(id) { this.sel = id; }, take() { const c = this.cur(); if (c && c.sp) { wjTake(bid, c.sp.key); this.sel = null; } }, claim() { const c = this.cur(); if (c && c.q) wjClaim(c.q); } } });
}
Object.assign(ODEF[O.WJ_WQB], {
  use(x, y) { const bid = Object.keys(WJ_SHOP).find((b) => WJ_SPOT['board_' + b] && WJ_SPOT['board_' + b][0] === x && WJ_SPOT['board_' + b][1] === y); if (bid) wjBoardPanel(bid); },
  hint(k, x, y) { const bid = Object.keys(WJ_SHOP).find((b) => WJ_SPOT['board_' + b] && WJ_SPOT['board_' + b][0] === x && WJ_SPOT['board_' + b][1] === y); if (!bid) return null; const n = wjBoard(bid).length, m = wjMine(bid).filter(wjReady).length;
    return { how: '撞上去', act: `看${SHOPS[bid].n}的本地委託`, t: '', st: [n ? `${n} 張可接${wjFresh2(bid) ? '（有新單）' : ''}` : '這一輪接完了', m ? `${m} 張可交` : ''].filter(Boolean).join('，'), off: false }; }
});
// 找：地點裡一處可疑的痕跡，一小時、探幽檢定
const wjFindQ = (loc) => S && S.quests && S.quests.find((q) => q.kind === 'wjfind' && q.status === 'active' && q.wjloc === loc) || null;
function wjFind(loc, go) {
  const q = wjFindQ(loc); if (!q) return;
  if (!go) return actRing(WJQ.find.h * 60, '找', () => wjFind(loc, 1));
  passTime(WJQ.find.h * 60, { fat: WJQ.find.fat / WJQ.find.h }); if (S.over) return;
  if (wjChk(WJQ.find.chk)) { q.status = 'done'; q.prog = 1; q.due = null; log(WJS.wq.findOk + fill(WJS.wq.findDone, { title: q.title, shop: SHOPS[q.wj].n }), 'good'); UI.float(P.x, P.y, '找到了', '#8fd07f'); }
  else log(WJS.wq.findNo, 'bad');
  UI.refresh();
}
Object.assign(ODEF[O.WJ_FIND], {
  use() { const loc = wjIn(); if (loc) wjFind(loc); },
  hint() { const q = wjFindQ(wjIn()); return q ? { how: '撞上去', act: '找', t: '1 小時', st: `委託：${q.title}・探幽 ${wjPc(WJQ.find.chk)}`, off: false } : null; }
});
// 賣本地貨：每天第一次好感 +0.5
const WJ_LOCAL = { heitan_0: WJL.chakou.shops.heitan_0.local, fz06_0: WJL.fuzhao.shops.fz06_0.local };
{ const SE0 = sell; sell = function (e, idx, n) {
  const sh = shopOf(e), it = P.inv[idx], id = it && it.id, c0 = it ? countItem(id) : 0, r = SE0(e, idx, n);
  if (!r && WJ_LOCAL[sh] && WJ_LOCAL[sh].includes(id) && countItem(id) < c0) { const X = wjS(); if (X.sf[sh] !== day()) { X.sf[sh] = day(); wjFav(sh, WJQ.sellFav); } }
  return r;
}; }

/* ---------- 本地事件 ---------- */
// 岔口設卡：不管的那幾天走進岔口就被攔（繳錢、硬闖或回頭）；沒理會繼續往裡走算硬闖
let WJ_GATE = 0;
function wjGateStep() {
  const e = wjE('chakou'); if (!e || !(e.bad >= day()) || e.on != null || e.pass === day() || e.fight || !wjFee() || P._away) { WJ_GATE = 0; return; }
  if (WJ_GATE && !HEAD) { WJ_GATE = 0; log('你沒理會，守卡的人抽出了刀。', 'bad'); e.fight = 1; e.dead = {}; return; }
  if (WJ_GATE) return;
  WJ_GATE = 1; const fee = wjFee(), g = S.ents.find((x) => x.wjid === 'wj_gang1') || P;
  headOpen({ kind: 'obj', at: [g.x, g.y], title: fill(WJS.ev.title, { loc: WJ_NAME.chakou, name: WJS.ev.gate }), text: fill(WJS.ev.gateText, { fee }),
    opts: [{ label: `${WJS.ev.gpay}・${fill(WJS.ev.gpayNote, { fee })}`, dis: P.gold < fee, fn: () => { WJ_GATE = 0; P.gold -= fee; e.pass = day(); log(fill(WJS.ev.paid, { fee })); } },
      { label: `${WJS.ev.gforce}・${WJS.ev.gforceNote}`, cls: 'danger', fn: () => { WJ_GATE = 0; e.fight = 1; e.dead = {}; wjEntSync(); } },
      { label: `${WJS.ev.gback}・${WJS.ev.gbackNote}`, fn: () => { WJ_GATE = 0; if (WJ_OUT) { P.x = WJ_OUT[0]; P.y = WJ_OUT[1]; P._path = null; } WJ_AT = null; UI.refresh(); } }] });
  HEAD.px = P.x; HEAD.py = P.y;
}
function wjEvBtns(e) {
  const out = [], d = DEF[e.def];
  const ev = (loc) => wjE(loc), L = (loc) => WJL[loc].ev;
  if (e.def === 'wj_gang') {
    const x = ev('chakou'), O2 = L('chakou').opts, fee = wjFee();
    if (x.on == null) return out;
    x.heard = 1;
    out.push({ act: 'wjv_pay', ic: 'ui_coin', label: O2.pay[0], extra: fill(O2.pay[1], { fee }), dis: P.gold < fee, fn() { P.gold -= fee; wjSettle('chakou'); return WJS.ev.payDone.replace('{fee}', fee); } });
    out.push({ act: 'wjv_force', ic: 'a_attack', label: O2.force[0], extra: O2.force[1], cls: 'danger', fn() { x.fight = 1; x.dead = {}; headClose(); wjEntSync(); return null; } });
    out.push({ act: 'wjv_help', ic: 'w_saber', label: O2.help[0], extra: fill(O2.help[1], { n: WJE.helpPay }), cls: 'crime', dis: !wjQQ(), fn() { P.gold += WJE.helpPay; wjSettle('chakou'); lawDeed('extort', false); return fill(WJS.ev.helpDone, { n: WJE.helpPay }); } });
  }
  if (e.def === 'wj_thug' || e.def === 'wj_farmer') {
    const x = ev('qingwu'), Lq = L('qingwu'), O2 = Lq.opts; if (x.on == null || x.fight) return out;
    x.heard = 1;
    out.push({ act: 'wjv_fight', ic: 'a_attack', label: O2.fight[0], extra: O2.fight[1], cls: 'danger', fn() { x.fight = 1; x.dead = {}; headClose(); wjEntSync(); return null; } });
    out.push({ act: 'wjv_talk', ic: 'ui_talk', label: O2.talk[0], extra: `${fill(O2.talk[1], { fee: WJE.talkFee })}・${wjPc(WJE.talk)}`, dis: x.t === day() || P.gold < WJE.talkFee, fn() {
      x.t = day(); if (!wjChk(WJE.talk)) return Lq.talkFail;
      P.gold -= WJE.talkFee; wjSettle('qingwu'); log(fill(Lq.talkOk, { fee: WJE.talkFee }), 'good'); return '「好、好，算你狠。」'; } });
    out.push({ act: 'wjv_join', ic: 'ui_coin', label: O2.join[0], extra: fill(O2.join[1], { n: WJE.joinPay }), cls: 'crime', fn() { P.gold += WJE.joinPay; wjSettle('qingwu'); log(fill(Lq.joinDone, { n: WJE.joinPay }), 'bad'); lawDeed('extort', true); return '「上道！」'; } });
  }
  if (e.def === 'wj_hunter') {
    const x = ev('kugu'), O2 = L('kugu').opts; if (x.on == null || x.fight) return out;
    x.heard = 1;
    const foes = L('kugu').foes[wjTier('kugu') - 1][0].map((m) => FOE[m].name).join('、');
    out.push({ act: 'wjv_guard', ic: 'a_attack', label: O2.fight[0], extra: fill(O2.fight[1], { foes }) + (isNight() ? '' : '・等到天黑'), cls: 'danger', fn() {
      headClose(); const go = () => { x.fight = 1; x.dead = {}; wjEntSync(); wjAlert('e:kugu'); log('獸群從黑暗裡撲出來了！', 'bad'); };
      if (isNight()) go(); else actRing(120, '守到天黑', () => { const m = S.t % 1440, h = 21 * 60; passTime((h - m + 1440) % 1440 || 2, { safe: 1 }); if (!S.over) go(); }, { still: 1 });
      return null; } });
  }
  if (e.def === 'wj_caller' || e.def === 'wj_caller2') {
    const x = ev('fuzhao'), Lf = L('fuzhao'), O2 = Lf.opts; if (x.on == null) return out;
    x.heard = 1;
    out.push({ act: 'wjv_search', ic: 'ui_explore', label: O2.search[0], extra: `${WJE.searchH} 小時・探幽 ${wjPc(WJE.search)}`, fn() {
      headClose(); actRing(WJE.searchH * 60, '找人', () => {
        passTime(WJE.searchH * 60, { safe: 1, fat: WJE.searchFat / WJE.searchH }); if (S.over) return;
        const ok = day() === x.on && wjChk(WJE.search); wjSettle('fuzhao');
        if (ok) { const got = WJE.gift.map(([id, n]) => { addItem(id, n); return wjName(id) + ' ×' + n; }).join('、'); log(fill(Lf.found, { got }), 'good'); wjFav('fz06_0', WJE.fav.found); S.wj.lost = { until: S.t + 180 }; }
        else { log(Lf.relic); wjFav('fz06_0', WJE.fav.relic); }
        UI.refresh(); });
      return null; } });
  }
  return out;
}
function wjHead(e) {
  closePanel(); const d = DEF[e.def];
  const btns = () => {
    const r = wjEvBtns(e);
    if (e.def === 'wj_cvboss') {
      const f = wjF('chakou'), T = f.tier || 1;
      r.push({ act: 'trade', label: WJFS.trade, extra: WJFS.tradeNote });
      r.push({ act: 'wjv_esc', ic: 'w_blade', label: WJFS.escort, extra: f.esc ? WJFS.escortDone : fill(WJFS.escortNote, { h: WJ_CV.escortH, foes: wjFoesTxt('chakou'), s: WJ_CV.escortSilver[T - 1] }), dis: !!f.esc, fn() { wjEscort(); return null; } });
    }
    return r.length ? r : [{ act: 'walk', label: '走開' }];
  };
  headOpen({ kind: 'ent', e, line: e.def === 'wj_cvboss' ? WJFS.cv.hi.replace(/[「」]/g, '') : pick(d.lines), rows() { return [btns()]; }, on: {
    trade() { const m = canTrade(e); if (m) this.line = m; else tradePanel(e); }, walk() { headClose(); } } });
  for (const b of btns()) if (b.fn) { HB[b.act] = [b.ic || 'ui_talk', b.label]; HEAD.on[b.act] = function () { const r = b.fn(); if (typeof r === 'string') { this.line = r; say(e, r); } }; }
  headRender();
}
{ const UI0 = UI.interact; UI.interact = (e) => (e.wjid && e.k === 'npc' && !isHostile(e) ? wjHead(e) : UI0(e)); }
// 被勒索之後藥農不給好價：第二版沒有藥農棚，改在回春藥鋪收藥材 ×0.9（藥鋪的貨從藥農來）
SELL_MULTS.push((e, it) => (shopOf(e) === 'hy_apoth' && wjBad('qingwu') && SHL_DATA.ITEM_CLASS[it.id] === 'herb' ? WJE.badBuy / 1.15 : 1));
// 水寨少了一個人：這幾天不賣解毒的東西
function wjShopFix() { if (wjBad('fuzhao') && S.shops && S.shops[FZ_SHOP]) S.shops[FZ_SHOP] = S.shops[FZ_SHOP].filter((r) => r.id !== 'antidote'); }
{ const RS0 = restock; restock = function () { RS0(); if (S && S.wj) { wjShopFix(); wjCvFix(); } }; }

/* ---------- 傳聞：主打的前兆、出現與本地事件各一句（客棧打聽、閒聊） ---------- */
RUMOR_NAME.wj = '野外';
{ const RN0 = rumorNew; rumorNew = function () {
  const X = S.wj, H = S.npc.heard;
  if (X) for (const loc of WJ_LOCS) {
    const f = X.flag[loc]; if (f && f.st !== 'cool' && f.rh !== f.st) { f.rh = f.st; f.heard = true; if (!f.knew || f.knew === 'omen') f.knew = f.st; const r = { d: day(), kind: 'wj', text: WJL[loc].flag.hear[f.st === 'omen' ? 0 : 1] + '。', sk: 'wj:' + loc + ':' + f.since + f.st }; H.push(r); if (H.length > 30) H.shift(); return r; }
    const e = X.ev[loc]; if (e && e.on != null && !e.rh) { e.rh = 1; e.heard = 1; const r = { d: day(), kind: 'wj', text: '聽說' + WJL[loc].ev.heard + '。', sk: 'wj:ev:' + loc + e.on }; H.push(r); if (H.length > 30) H.shift(); return r; }
  }
  return RN0();
}; }

/* ---------- 畫面：藥林霧心的霧與光 ---------- */
function wjFx(now, x0, y0, x1, y1, na, ph) {
  if (CUR_MAP !== 'wild') return;
  const f = wjF('qingwu'); if (!f || f.st === 'cool') return;
  const p = WJ_SPOT.zhi || wjSpot('zhi', ...WJ_T.wild.zhi, { block: 1 }); if (!p) return;
  const cx = p[0] * 16 + 8 - camx, cy = p[1] * 16 + 6 - camy, on = f.st === 'on', pulse = .5 + .5 * Math.sin(now / 700);
  if (ph === 0) {   // 霧：一團比別處濃、帶青白光的霧
    const r = 16 * (on ? 5 : 4.2), gr = vg.createRadialGradient(cx, cy, 0, cx, cy, r);
    gr.addColorStop(0, `rgba(210,240,228,${(on ? .42 : .3) + pulse * .08})`); gr.addColorStop(.6, `rgba(190,220,210,${on ? .22 : .16})`); gr.addColorStop(1, 'rgba(190,220,210,0)');
    vg.fillStyle = gr; vg.fillRect(cx - r, cy - r, r * 2, r * 2);
    for (let i = 0; i < 6; i++) { const t = (now / 5200 + i / 6) % 1, a = i * 1.7 + now / 9000, rr = 16 * (1.5 + 2.5 * t); vg.fillStyle = `rgba(225,245,238,${.16 * (1 - t)})`; vg.beginPath(); vg.ellipse(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * .6, 14, 7, 0, 0, 7); vg.fill(); }
  } else {   // 霧心的光：夜裡也看得到
    const r = 16 * (on ? 2.6 : 1.6) * (1 + pulse * .08), gr = vg.createRadialGradient(cx, cy, 0, cx, cy, r);
    gr.addColorStop(0, `rgba(170,255,215,${on ? .5 : .22})`); gr.addColorStop(1, 'rgba(170,255,215,0)');
    vg.globalCompositeOperation = 'lighter'; vg.fillStyle = gr; vg.fillRect(cx - r, cy - r, r * 2, r * 2); vg.globalCompositeOperation = 'source-over';
  }
}
{ const FX0 = MAPS.wild.fx; MAPS.wild.fx = function (...a) { if (FX0) FX0(...a); wjFx(...a); }; }

/* ---------- 大地圖：當季、主打、有單 ---------- */
const WJ_MARK = { 季: '#8fd07f', 主: '#f06a4a', 單: '#f2c94d' };
function wjMarks(loc) {
  const X = S.wj; if (!X || X.seen[loc] === undefined) return [];
  const out = [], fd = X.found[loc] || {};
  if (wjSpawns(loc).some((id) => fd[id] && wjSpOn(id))) out.push(['季', '當季：' + wjSpawns(loc).filter((id) => fd[id] && wjSpOn(id)).map((id) => wjName(wjSpItem(id))).join('、')]);
  const f = X.flag[loc]; if (f && f.st !== 'cool' && f.knew) out.push(['主', fill(WJFS.tip, { name: WJL[loc].flag.name, st: WJFS.st[f.st] })]);
  const bs = Object.keys(WJ_SHOP).filter((b) => WJ_SHOP[b].loc === loc && wjFresh2(b)); if (bs.length) out.push(['單', fill(WJS.wq.markTip, { list: bs.map((b) => SHOPS[b].n).join('、') })]);
  return out;
}
{ const DB0 = dynBigMap; dynBigMap = function (g, at, sc, label) {
  DB0(g, at, sc, label);
  for (const loc of WJ_LOCS) {
    if (WJ_MAP[loc] !== CUR_MAP) continue;
    const ms = wjMarks(loc); if (!ms.length) continue;
    const a = loc === 'fuzhao' ? ['水寨', 56, 44] : AREAS.find((x) => AREA_ID[x[0]] === loc); if (!a) continue;
    const [x, y] = at(a[1], a[2] + (loc === 'chakou' ? 3 : 2.5)), w = 18, sp = 4;
    ms.forEach(([t], i) => {
      const bx = Math.round(x - (ms.length * (w + sp) - sp) / 2 + i * (w + sp)), by = Math.round(y);
      g.fillStyle = 'rgba(9,14,18,.92)'; g.fillRect(bx - 1, by - 1, w + 2, w + 2); g.fillStyle = WJ_MARK[t]; g.fillRect(bx, by, w, w);
      g.font = '700 13px "Noto Sans TC", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#0d141a'; g.fillText(t, bx + w / 2, by + w / 2 + 1);
    });
  }
}; }

/* ---------- 勢力面板（J）「風物」頁（插在「門派」前面，門派那頁仍是最後一頁） ---------- */
FAC_TABS.splice(Math.max(0, FAC_TABS.indexOf('門派')), 0, '風物');
function wjCond(w) {
  w = w || {}; const T = SHL_DATA.TIME_STR, out = [];
  if (w.season) out.push(w.season.map((i) => SHL_DATA.SEASONS[i]).join('、'));
  if (w.phase) out.push(w.phase.map((p) => T.phase[p]).join('、'));
  if (w.wx) out.push(w.wx.map((k) => T.weather[k]).join('、') + '天');
  if (w.rainYesterday) out.push(WJS.when.rain);
  if (w.after) out.push(fill(WJS.when.after, { k: (SHL_DATA.WX_STR.kinds || {})[w.after.kind] || w.after.kind, d: w.after.days }));
  return out.length ? out.join('・') : WJS.when.always;
}
// 每個去過的地點一張小卡：物產一排圖示（常駐、時令；沒看過的是「？」），門道一排（要本事、主打、出了事、分店收）；細節在滑過去的說明卡（V2-LE）
function wjPageHTML() {
  const X = S.wj, locs = WJ_LOCS.filter((loc) => X && X.seen[loc] !== undefined), unk = icoURL('n_unknown');
  if (!locs.length) return `<p class="note">${WJS.head}</p>` + emptyHTML('還沒去過野外。');
  let h = `<p class="note">${WJS.head}${qHTML('常駐的東西去了就有；時令的要看季節天候（「？」是還沒看過，滑過去看別人提過的一句）。下面一排：要本事才找得到的、這裡的主打、出了的事、這一帶的分店收什麼。')}</p><div class="wjrows">`;
  for (const loc of locs) {
    const L = WJL[loc], fd = X.found[loc] || {}, f = X.flag[loc] || {}, e = X.ev[loc] || {}, sk = L.skill, P2 = PROF[sk.prof];
    const item = (id, tip, br) => ({ ic: itemIconURL(id), n: esc(wjName(id)), tip, br });
    const goods = L.stay.filter((id) => ITEMS[id]).map((id) => item(id, WJS.stay))
      .concat(wjSpawns(loc).map((id) => fd[id] ? item(wjSpItem(id), `${WJS.spawn}・${esc(wjCond(GN[wjSpo()[id]].when))}${wjSpOn(id) ? '・今天有' : ''}`, wjSpOn(id) ? '今' : '')
        : { ic: unk, n: '還沒看過', tip: `${WJS.spawn}：${esc(L.spawns[id])}`, dim: 1 }));
    const skItem = sk.point.pick ? '無主包袱（良品）' : sk.point.item ? wjName(sk.point.item) : WJN.bigName + FOE[sk.point.enemy].name;
    const ways = [fd.skill ? { ic: sk.point.item ? itemIconURL(sk.point.item) : icoURL('p_track'), n: esc(sk.point.label), tip: `${WJS.skill}：${esc(skItem)}（${P2.name} ${WJN.skillLv}）` }
      : { ic: unk, n: `${WJS.skill}・還沒找到`, tip: esc(sk.hint), dim: 1 }];
    const fst = WJFS.st[f.knew && f.st !== 'cool' ? f.st : 'cool'];
    ways.push({ ic: icoURL('ui_rumor'), n: `${WJFS.head}・${f.heard ? esc(L.flag.name) : WJS.unknown}`, tip: `${fst}・${fill(WJFS.seen, { n: f.saw || 0 })}`, br: f.knew && f.st !== 'cool' ? '！' : '', dim: !f.heard });
    if (e.on != null && e.heard) ways.push({ ic: icoURL('ui_quest'), n: '出了事', tip: esc(L.ev.name), br: '！' });
    else if (e.bad >= day() && e.heard) ways.push({ ic: icoURL('st_break'), n: '後果', tip: `${esc(fill(L.ev.badTag, {}))}（還有 ${e.bad - day() + 1} 天）`, br: e.bad - day() + 1 });
    Object.keys(L.shops || {}).filter((b) => WJ_SHOP[b]).forEach((b) => ways.push({ ic: icoURL('n_site_hut'), n: `${WJS.shop}・${SHOPS[b].n}`, tip: `${WJ_LOCAL[b].map(wjName).join('、')}\n${FV_STR.call[wjTierOf(b)]}${wjFresh2(b) ? WJS.wq.fresh : ''}`, br: wjFresh2(b) ? '新' : '' }));
    h += `<div class="wjrow" data-wj="${loc}"><h3>${WJ_NAME[loc]}<small>上次來：第 ${X.seen[loc]} 日</small></h3>${cellsHTML(goods, 0)}${cellsHTML(ways, 0)}</div>`;
  }
  return h + '</div>';
}
document.head.insertAdjacentHTML('beforeend', `<style>
.fac .wjrows { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; max-height: 480px; overflow: auto; }
.fac .wjrow { display: grid; gap: 6px; align-content: start; border: 1px solid var(--line); padding: 6px 10px; }
.fac .wjrow h3 { margin: 0; font: 700 15px var(--f-story); } .fac .wjrow h3 small { margin-left: 8px; color: var(--muted); font: 12px var(--f-ui); }
</style>`);
{ const FP0 = facPanel; facPanel = function (tab, at) {
  FP0(tab === 'wild' ? null : tab, at); if (!PANEL || !PANEL.fac) return;
  const r0 = PANEL.render, me = FAC_TABS.indexOf('風物');
  if (tab === 'wild') PANEL.pg = me;
  PANEL.render = function () {
    if (this.pg !== me) return r0.call(this);
    const tabs = facTabsHTML(this.pg);
    return { title: '勢力', cls: 'wide fac', body: tabs + wjPageHTML() };
  };
  renderPanel();
}; }

/* ---------- 說明 ---------- */
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(), FN = WJN.flag;
  p.push(['風物', kv([
    ['主打大獎', `四個地點各有一樣：枯骨獸徑「異獸現身」、青霧藥林「霧心靈藥」、腐骨沼「退水露骨層」、野徑岔口「過路的大商隊」。先有前兆 ${FN.omen.join('–')} 天（爪痕與死狼、霧心發亮、水位下降、路上的新車轍與探路的人），再出現 ${FN.on.join('–')} 天，之後冷卻 ${FN.cool.join('–')} 天。客棧打聽得到`],
    ['級別', `看那一樣的技藝（追蹤、採藥、挖礦、議價）到 ${FN.tierSkill.join('／')} 或遊戲過了 ${FN.tierDay.join('／')} 天，取高的；級別越高守著的越多、拿到的越多`],
    ['動手或不打', '撞那個地點的獵物、霧心芝或骨層：動手是打贏全部守著的（獸王牙、霧心芝這種一輪一份的只在打贏時有）；不打是遠遠跟著（追蹤檢定）、只採外圈（採藥檢定）、只撿岸邊的（不用檢定），失手就驚動牠們'],
    ['大商隊', `掌櫃的貨照店價 ×${WJ_CV.mark}、不講價；收購單上的兩樣照行情 ×${WJ_CV.buyMul}，有上限。護送一程 ${WJ_CV.escortH} 小時，路上會被攔，打贏 ${WJ_CV.escortSilver.join('／')} 兩`],
    ['本事', `追蹤 ${WJN.skillLv} 起看得到岔口的暗記（良品包袱）與獸徑的暗徑（大獸）；採藥 ${WJN.skillLv} 起看得到藥林的霧隱草；挖礦 ${WJN.skillLv} 起摸得到骨丘的鏽脈深段。追蹤野獸時，追蹤 ${WJN.bigLv.join('／')} 起有 ${WJN.bigP.map((p) => p * 100 + '%').join('／')} 追到「大的」，皮肉品級高一級`],
    ['本地委託', `岔口黑攤、水寨貨棚門口的小木牌（貼著紅籤＝有新單）。每 ${WJQ.every} 天一輪、${WJQ.n.join('–')} 張，熟人多一張；報酬是委託榜的 ${WJQ.pay} 倍加一樣東西，交了好感 +${WJQ.fav}。主打期間最後一張換成收主打的貨`],
    ['本地事件', `每 ${WJE.every.join('–')} 天一件、留 ${WJE.dur} 天：岔口斷路幫設卡、藥林有人勒索藥農、獵戶的營夜裡被獸群圍、水寨有人陷在沼裡。不管的話後果留 ${WJE.bad} 天`],
    ['風物頁', '勢力面板（J）的「風物」：去過的地點、常駐與時令特產、要本事的點、主打的狀態、分店的好感。大地圖上「季」當季、「主」主打、「單」有新單'],
    ['今天這裡', '每天第一次走進一個野外地點，記事裡寫一行今天這裡有什麼']])]);
  return p;
}; }
HELP_CAT['風物'] = 1;

/* ---------- 測試鉤 ---------- */
function wjFlagSet(loc, st, tier) {
  const f = wjS().flag[loc] || (wjS().flag[loc] = { saw: 0 }), d = day();
  if (st === 'cool') { wjFlagEnd(loc, d, false); return f; }
  if (st === 'omen') Object.assign(f, { st, next: d + 1, since: d, dead: {}, knew: null, rh: null });
  else { if (f.st !== 'omen') f.since = d; Object.assign(f, { st, next: d + 4, tier: tier || wjTier(loc), dead: {}, esc: false, knew: null, rh: null }); if (loc === 'chakou') wjCvOpen(d); }
  wjSync(); wjEntSync(); return f;
}
function wjEvStart(loc) { const e = wjS().ev[loc] || (wjS().ev[loc] = { bad: 0 }); Object.assign(e, { on: day(), heard: 0, t: null, pass: null, fight: 0, dead: {}, rh: 0 }); wjSync(); wjEntSync(); return e; }
