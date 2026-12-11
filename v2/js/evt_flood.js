'use strict';
/* V2-SB 大事件・春汛（SPEC-V2-CAL 第 2 節第 1 列），另帶旱年（evt_drought.js）、獸王出山（evt_king.js）共用的小工具 ev2*。
 * 時節：春第 5–25 日，每天擲一次；前一個冬天下過暴風雪（blizLastWinter，另一件工項提供，沒有就當沒下）機率加倍；一年最多一次。
 * 階段：水漲 3 日 → 潰堤 2 日 → 退水 3 日。
 *   水漲：鎮南低地淹水、小溪漲寬；南門外堆沙包（沙包堆撞上去扛沙包固堤，一小時，鎮衙出錢、破曉記一筆），鎮民每天自己也扛兩包。
 *   潰堤：沙包夠（FLO.NEED）＝堤守住：鎮裡不淹，只有堤外低地有人困著；不夠＝鎮南那排泡水（藥鋪、皮匠鋪停業），屋脊上有人揮手。
 *     撞木筏撐過去救人（一小時）。官道石橋斷（守住 2 日、沒守住 5 日，過橋的那幾段乘黃車停駛），渡陰關難民棚多了逃水的人。
 *   淹到的地走起來慢（wxPace ×FLO.PACE）。沒守住：淹到的田（你的、藥鋪的藥圃）泡水——長著的退 FLO.SET 天、熟了的收成減半，田裡留淤泥要清；水漲那兩天先警告。
 *   退水：鎮南留下一灘灘淤泥，撞上去清（一小時）；沒清完的那幾天店還開不了。
 *   暗路：撞泡水的家當＝趁亂搬東西（偷竊，跑條、會被看見）；廣場上缺糧的災民可以高價賣糧（發災財）、也可以施糧。
 * 結局：堤在人在（守住、人都救起）、水過留痕、澤國（灰窯鎮受創、渡陰關冷清一陣、店多關三天）。
 * 存檔：S.evt.cur.d（這一次）、S.evt.x.fl = { yr 哪一年發過, bridge 石橋斷到哪天, shut 鎮南店關到哪天, ref 難民到哪天 }；田上的 p.silt（淤泥沒清）、p.flood（泡過水，收成減半）、S.evt.x.ev2off（三件共用的城況偏移）。 */

/* ---------- 三件共用 ---------- */
const ev2Ev = (key) => { const e = evtNow(); return e && e.key === key ? e : null; };
// 長期資料：缺的欄位補預設（舊檔讀進來也不會少）
function ev2X(key, dflt) { const X = evtS().x, o = X[key] || (X[key] = {}); for (const k in dflt) if (o[k] === undefined) o[k] = JSON.parse(JSON.stringify(dflt[k])); return o; }
const ev2R = (tag, d, i) => wr('ev2:' + tag, d, i || 0);
const ev2U = () => window.EVT_ROLL ?? rnd();   // 測試可以用 window.EVT_ROLL 固定骰子
const ev2H = (act, t, st, need, off) => ({ how: '撞上去', act, t: t || '', st: st || '', off: !!(off || need), need: need || '' });
function ev2Work(mins, label, fn, o) { actRing(mins, label, () => { passTime(mins, {}); if (S.over) return; fn(); UI.refresh(); }, o); }
// 鎮衙出錢：財庫不夠就少給
function ev2Pay(town, n) { const t = twOf(town), p = Math.max(0, Math.min(n, Math.floor(t.T))); t.T = r2(t.T - p); P.gold += p; return p; }
// 趁亂偷：跑條、看得見的人各擲一次（hand.js spotted），照偷竊記（law.js）
function ev2Steal(label, mins, val, fn) {
  actRing(mins, label, () => { passTime(mins, {}); if (S.over) return; const seen = spotted({}); fn(seen.length > 0); gainProf('tou', 4, 20); crime('steal', { value: val, seenBy: seen }); UI.refresh(); }, { crime: 1 });
}
// 發災財：賣的當下看得到你的人
function ev2Gouge(town) { const seen = witnesses().length > 0; lawDeed('ev2_gouge', seen); if (seen) favorAdd(-2, 'ev2_gouge', town); return seen; }
Object.assign(DEED, { ev2_gouge: { cls: 'evil', base: 2 }, ev2_save: { cls: 'good_mid', base: 1 }, ev2_lure: { cls: 'evil', base: 4 } });
Object.assign(DEED_N, { ev2_gouge: '發災財', ev2_save: '救災', ev2_lure: '引獸害人' });
Object.assign(FV_STR.why, { flood: '春汛裡出力', drought: '旱年裡出力', king: '獸王出山時出力', ev2_gouge: '趁災高價賣' });
// 世間誌一句（npcs.js chron：ev 用 'acting'，傳聞與教學讀近事時會跳過）
function ev2Chron(text) { const C = S.npc && S.npc.chron; if (!C) return; C.push({ d: day(), n: '', seat: '', ev: 'acting', evt: text }); if (C.length > NPCD.CHRON_KEEP) C.shift(); }
{ const C0 = chronText; chronText = function (r) { return r.evt || C0(r); }; }
// 鎮子受創一段時間：灰窯照獸潮破城那套（mil_dark.js：貨架剩一半、客棧加倍、城況每天往下）；渡陰關沒有那套，每天扣繁榮與治安
function ev2Hurt(town, days, P0, O0) {
  const d = day();
  if (town === 'huiyao') { const k = kaS(); k.hurt = Math.max(k.hurt, d + days - 1); kaHalve(); twNews('huiyao', '鎮上受了創，到處在修。'); }
  else ev2X('ev2off', { L: [] }).L.push({ town, P: P0 === undefined ? -1 : P0, O: O0 === undefined ? -0.5 : O0, until: d + days - 1 });
}
// 找附近一格空地（沒物件、走得過、不是路、不在屋裡）
function ev2Free(x, y, r) {
  for (let n = 0; n <= (r || 3); n++) for (let dy = -n; dy <= n; dy++) for (let dx = -n; dx <= n; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== n) continue; const a = x + dx, b = y + dy, k = K(a, b);
    if (inb(a, b) && !OB[k] && passable(a, b) && !ROAD[k] && BIN[k] < 0 && GR[k] !== G.WATER && !entAt(a, b) && !(P.x === a && P.y === b)) return [a, b];
  }
  return null;
}
// 地圖上的臨時擺設：各件登記 f() → [[x, y, 物件, 樣子]]（只回這張圖的）；每格寫回地圖，收掉時還原（照 evt_plague.js pgSync）
const EV2_OBJ = [], EV2_ENT = [], EV2_FX = [];
let EV2_KS = [], EV2_KEY = '';
function ev2SyncObj() {
  const want = [].concat(...EV2_OBJ.map(f => f() || [])), key = mapId() + want.map(w => w.join(',')).join(';');
  if (key === EV2_KEY && EV2_KS.every(([k, o]) => OB[k] === o)) return;
  for (let i = EV2_KS.length - 1; i >= 0; i--) { const [k, o, o0, v0, m] = EV2_KS[i]; if (m === mapId() && OB[k] === o) { OB[k] = o0; if (v0 === undefined) delete OVAR[k]; else OVAR[k] = v0; } }
  EV2_KS = []; EV2_KEY = key;
  for (const [a, b, o, v] of want) {
    const k = K(a, b); if (!inb(a, b)) continue;
    if (OB[k] === o) { if (v !== undefined) OVAR[k] = v; continue; }
    if (OB[k] || (ODEF[o].b && (entAt(a, b) || (P.x === a && P.y === b)))) continue;
    EV2_KS.push([k, o, OB[k], OVAR[k], mapId()]); OB[k] = o; if (v !== undefined) OVAR[k] = v;
  }
}
// 臨時的人：各件登記 f() → { 代號: { def, at, yr } }（只回這張圖的）
const ev2Def = (id, n, role, look, lines, o) => (DEF[id] = Object.assign({ id, n, role, job: 'drifter', temper: 'quiet', lvl: 1, look, pos: [83, 24], sched: [[0, 83, 24, 0]], lines, ev2: 1 }, o || {}));
function ev2SyncEnt() {
  const w = Object.assign({}, ...EV2_ENT.map(f => f() || {})), now = performance.now();
  for (const e of S.ents) if (e.ev2 && !e.dead && (!w[e.ev2] || e.ev2Gone) && !(e.wkA && now - e.wkA.t0 < 2600) && !(HEAD && HEAD.e === e)) e.gone = e.dead = 1;
  if (S.ents.some(e => e.ev2 && e.gone)) S.ents = S.ents.filter(e => !(e.ev2 && e.gone));
  for (const key in w) {
    if (S.ents.some(e => e.ev2 === key && !e.dead && !e.ev2Gone)) continue;   // 正在作揖退場的那個不算，同一個位子可以馬上補新的人
    const o = w[key], m = mkNpc(DEF[o.def]);
    Object.assign(m, { id: 'ev2' + key + '_' + day(), ev2: key, yr: o.yr || 'stand', at: o.at, gold: 0, inv: [] });
    placeNear(m, o.at[0], o.at[1]); S.ents.push(m);
  }
}
function ev2Sync() {
  if (!S || !S.ents) return; evtS();
  if (!OBJSPR[O.EV2_BAG]) buildEv2Sprites();
  ev2SyncObj(); ev2SyncEnt();
}
{ const NS0 = npcSync; npcSync = function () { NS0(); ev2Sync(); }; }
{ const FX0 = stirFx; stirFx = function (now, x0, y0, x1, y1) { FX0(now, x0, y0, x1, y1); for (const f of EV2_FX) f(now, x0, y0, x1, y1); }; }
{ const NT0 = npcTurn; npcTurn = function (e) {
  if (!e.ev2 || e.st === 'h' || e.st === 'f' || e.down) return NT0(e);
  if (e.yr === 'wave') { if (rnd() < .06) UI.emote(e, pick(DEF[e.def].lines)); return; }
  if (e.x !== e.at[0] || e.y !== e.at[1]) { if (mdist(e, { x: e.at[0], y: e.at[1] }) > 0) stepTo(e, e.at[0], e.at[1]); } else if (rnd() < .03) UI.emote(e, pick(DEF[e.def].lines));
}; }
{ const UI0 = UI.interact; UI.interact = (e) => {
  if (!e.ev2 || e.st === 'h' || e.st === 'f' || e.down) return UI0(e);
  const D = DEF[e.def]; closePanel();
  if (D.head) return D.head(e);
  headOpen({ kind: 'ent', e, line: pick(D.lines), on: { ev2_bye() { headClose(); } }, rows() { return [[{ act: 'ev2_bye', label: '走開' }]]; } });
}; }
HB.ev2_bye = ['a_retreat', '走開'];
// 物件撞上去：ODEF[o].go(x, y)；說明：ODEF[o].hint(k, x, y)（hint.js 讀）
{ const IO0 = interactObj; interactObj = function (x, y) { const o = OB[K(x, y)], D = ODEF[o]; if (D && D.go) return D.go(x, y); return IO0(x, y); }; }
// 共用的城況偏移（渡陰關受創）：每天清晨推一次
function ev2OffDawn(d) { const X = ev2X('ev2off', { L: [] }); X.L = X.L.filter(o => o.until >= d); for (const o of X.L) { twShift('P', o.P, o.town); twShift('O', o.O, o.town); } }
// 大事頁上的一排數字
const ev2Num = (rows) => `<div class="evnum">${rows.filter(Boolean).map(([i, l, v]) => `<span><img src="${icoURL(i)}" alt="">${l} <b>${v}</b></span>`).join('')}</div>`;

/* ---------- 春汛 ---------- */
const FLO = {
  ST: [['rise', '水漲', 3], ['breach', '潰堤', 2], ['ebb', '退水', 3]],
  P: 0.025, DAYS: [5, 25], NEED: 10, TOWN_BAGS: 2, PAY: { bag: 5, raft: 8, mud: 4 }, REP: 1,
  BRIDGE: [2, 5], REF: [2, 5], SHUT_GRIM: 3, GOODS: [6, 14], GRAIN: 3, PACE: 0.6, SET: 2
};
const FLO_AT = {
  pile: [86, 45], dike: [70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97].map(x => [x, 46]),
  low: [60, 47, 107, 51], strip: [61, 39, 106, 42],
  raftIn: [[70, 41], [97, 42]], raftOut: [[78, 48]], strandIn: [[64, 41], [79, 41], [92, 42], [104, 41]], strandOut: [[73, 49], [94, 49]],
  goods: [[89, 41], [100, 42], [75, 42]], mud: [[66, 42], [77, 41], [88, 42], [95, 41], [101, 41], [106, 42], [70, 41], [72, 41]], victim: [80, 27],   // 最後兩灘在藥鋪的藥圃
  field: [86, 52, 99, 56], herb: [69, 40, 72, 42],   // 南門菜地一帶（沒守住才淹）、藥鋪的藥圃
  bridge: [[55, 38, 0], [55, 39, 0], [55, 40, 0], [56, 38, 1], [56, 39, 1], [56, 40, 1]], ref: [[10, 26], [12, 26]]
};
const floEv = () => ev2Ev('flood');
const floSt = (e) => FLO.ST[e.st][0];
const floX = () => ev2X('fl', { yr: -1, bridge: 0, shut: 0, ref: 0 });
const floHere = () => { const e = floEv(); return e && mapId() === 'wild' ? e : null; };
const floWet = (e) => e && floSt(e) !== 'rise' && !e.d.held;   // 鎮南泡水
const floShut = () => { const e = floEv(); return floWet(e) || floX().shut >= day(); };
const floBridge = () => floX().bridge >= day();

function floTry(d) {
  const s = SHL_TIME.seasonOf(S.t), td = SHL_TIME.dayOfSeason(S.t), yr = SHL_TIME.yearOf(S.t);
  if (s !== 0 || td < FLO.DAYS[0] || td > FLO.DAYS[1] || floX().yr === yr) return null;
  const bz = typeof blizLastWinter === 'function' && blizLastWinter();
  return ev2R('flood', d) < FLO.P * (bz ? 2 : 1) ? 'huiyao' : null;
}
function floEnter(ev, i, d) {
  const k = FLO.ST[i][0], x = ev.d, X = floX();
  if (k === 'rise') { X.yr = SHL_TIME.yearOf(S.t); evtLog('【春汛】上游化雪，小溪一夜漲寬了一倍；灰窯鎮南邊的低地已經進水。鎮衙在南門外堆沙包，招人扛包固堤。', 'bad'); floWarn(ev); }
  if (k === 'breach') {
    x.held = x.bags + x.town >= FLO.NEED;
    x.strand = (x.held ? FLO_AT.strandOut : FLO_AT.strandIn).length;
    X.bridge = d + FLO.BRIDGE[x.held ? 0 : 1] - 1; X.ref = d + FLO.REF[x.held ? 0 : 1] + 2;
    if (!x.held) floCrops(ev);
    ev2Hurt('duyin', FLO.REF[x.held ? 0 : 1], -0.5, -0.5);
    evtLog(x.held ? '【春汛】大水撞上沙包堤，堤守住了。堤外低地還困著幾個人；官道的石橋被沖壞了一段。' : '【春汛】堤潰了！鎮南那排泡在水裡，藥鋪、皮匠鋪都停了業，屋脊上有人在揮手。官道石橋也斷了。', x.held ? 'sys' : 'bad');
  }
  if (k === 'ebb') {
    x.lost = Math.max(0, x.strand - x.saved);
    if (x.lost) evtLog(`【春汛】水退下去時，還有 ${x.lost} 個人沒等到筏子，被水沖走了衣物、泡得發燒，抬去了窯神廟。`, 'bad');
    x.mudN = x.held ? 2 : FLO_AT.mud.length;   // 沒守住：藥圃那兩灘也算
    evtLog('【春汛】水退了，鎮南留下一灘灘淤泥。鎮衙出錢請人清淤。');
  }
}
function floDay(ev, d) {
  const x = ev.d, k = floSt(ev);
  if (k === 'rise') { x.town += FLO.TOWN_BAGS; if (d - ev.sd === 1) floWarn(ev); }
  if (floWet(ev)) { twShift('P', -1, 'huiyao'); twShift('O', -0.5, 'huiyao'); }
}
function floEnd(ev, d) {
  const x = ev.d, X = floX(), half = Math.ceil(x.strand / 2), mudOk = x.mud >= Math.ceil(x.mudN / 2);
  const res = x.held && x.saved >= x.strand ? 'held' : x.held || (x.saved >= half && mudOk) ? 'hard' : 'grim', name = { held: '堤在人在', hard: '水過留痕', grim: '澤國' }[res];
  X.shut = Math.max(X.shut, d + Math.max(0, x.mudN - x.mud) - 1 + (res === 'grim' ? FLO.SHUT_GRIM : 0));
  if (res === 'grim') { ev2Hurt('huiyao', 3); ev2Hurt('duyin', 5, -1, -1); }
  if (res === 'held' && x.bags >= 3) favorAdd(3, 'flood', 'huiyao');
  const line = `灰窯鎮春汛退了（${name}）。你扛了 ${x.bags} 包沙、撐筏救起 ${x.saved} 人、清了 ${x.mud} 灘淤泥${x.stolen ? `；趁亂搬走 ${x.stolen} 箱家當` : ''}${x.gouge ? `；高價賣糧 ${x.gouge} 回` : ''}。`;
  ev2Chron(`灰窯鎮鬧春汛，${{ held: '沙包堤守住了，困著的人都救了起來', hard: '鎮南泡了水，好在人大多救了起來', grim: '堤潰了，鎮南連田帶屋成了一片澤國' }[res]}${x.crops ? '，田裡的莊稼泡了水' : ''}。`);
  return { res, name, line };
}
EVT_DEFS.flood = {
  n: '春汛', stages: FLO.ST.map(([k, n, days]) => ({ k, n, days })),
  roll: floTry,
  start(ev) { Object.assign(ev.d, { bags: 0, town: 0, held: null, strand: 0, saved: 0, lost: 0, mud: 0, mudN: 0, stolen: 0, gouge: 0, gave: 0, got: [], gone: [], rs: [] }); },
  enter: floEnter, day: floDay, end: floEnd,
  dawn(d) { ev2OffDawn(d); },
  towns: () => ['huiyao', 'duyin'],
  tag: (ev) => `灰窯春汛・${FLO.ST[ev.st][1]}${floBridge() ? '・石橋斷' : ''}`,
  what: (ev) => ({ rise: `水在漲：南門外扛沙包固堤（現在 ${ev.d.bags + ev.d.town}／${FLO.NEED} 包），夠了堤就守得住。`, breach: ev.d.held ? '堤守住了，堤外低地還有人困著：撐筏去救。' : '堤潰了：鎮南泡水，屋脊上有人等筏子。', ebb: '水退了：鎮南的淤泥要清，清完店才開得了。' })[floSt(ev)],
  rumor(ev) { return { rise: '聽說灰窯那邊的小溪漲得厲害，鎮南的低地都進水了，種田的人急著搶收。', breach: ev.d.held ? '灰窯的沙包堤守住了，可官道的石橋被沖斷了，往渡陰關的車都停了。' : '灰窯的堤潰了！鎮南連田帶屋泡在水裡，官道的石橋也斷了。', ebb: '灰窯的水退了，滿街滿田都是淤泥。' }[floSt(ev)]; },
  notice: (ev) => [`灰窯春汛・${FLO.ST[ev.st][1]}`, { rise: `南門外招人扛沙包固堤：一趟 1 小時，鎮衙付 ${FLO.PAY.bag} 兩，破曉營記功。堤守不住，鎮南與南門菜地的田都要泡水。`, breach: `撐筏救人：救起一位鎮衙付 ${FLO.PAY.raft} 兩。官道石橋斷了，往渡陰、鎮西的乘黃車停駛（灰窯到官道驛站照跑），步行走南邊的淺灘。`, ebb: `清淤：一灘 1 小時，鎮衙付 ${FLO.PAY.mud} 兩。自家田裡的泥自己清。` }[floSt(ev)]],
  view(ev) {
    const x = ev.d;
    return ev2Num([['parcel', '沙包', `${x.bags + x.town}／${FLO.NEED}`], ['bag', '你扛的', x.bags], x.strand && ['ui_talk', '困著的', `${x.strand - x.saved - x.lost}`], ['a_retreat', '你救起', x.saved], x.mudN && ['ui_explore', '淤泥', `${x.mud}／${x.mudN}`],
      ['dogtag', '石橋', floBridge() ? `斷到第 ${floX().bridge} 日` : '通']])
      + `<p class="note">${x.held === null ? '堤守不守得住看潰堤那天的沙包數；守不住，鎮南的田泡水。' : x.held ? '堤守住了，田沒事。' : '堤潰了：鎮南停業、田泡水，城況每天往下。'}結局：守住而且人都救起是「堤在人在」；救起一半、淤泥清一半是「水過留痕」；不然是「澤國」（灰窯受創三天、渡陰關冷清五天、鎮南的店多關三天）。</p>`;
  }
};

/* ---------- 看得到的：淹水、沙包堤、木筏、家當、淤泥、斷橋；被困的人、災民、逃水的人 ---------- */
EV2_OBJ.push(() => {
  const ev = floEv(), m = mapId(), out = []; if (m === 'guandao' && floBridge()) FLO_AT.bridge.forEach(([a, b, v]) => out.push([a, b, O.EV2_BROKE, v]));
  if (!ev || m !== 'wild') return out;
  const x = ev.d, k = floSt(ev), A = FLO_AT;
  const nBag = Math.min(A.dike.length, Math.round((x.bags + x.town) / FLO.NEED * A.dike.length));
  A.dike.slice(0, k === 'rise' ? nBag : x.held ? A.dike.length : Math.ceil(nBag / 2)).forEach(([a, b]) => out.push([a, b, O.EV2_BAG]));   // 潰堤：沖掉一半
  if (k === 'rise') out.push([A.pile[0], A.pile[1], O.EV2_PILE]);
  if (k === 'breach') {
    (x.held ? A.raftOut : A.raftIn).forEach(([a, b]) => out.push([a, b, O.EV2_RAFT]));
    if (!x.held) A.goods.forEach(([a, b], i) => { if (!x.got.includes(i)) out.push([a, b, O.EV2_GOODS]); });
  }
  if (k === 'ebb') A.mud.slice(0, x.mudN).forEach(([a, b], i) => { if (!x.gone.includes(i)) out.push([a, b, O.EV2_MUD, i % 2]); });
  return out;
});
const FLO_LOOK = [{ head: 'short', hair: '#3a3530', skin: 2, body: 'tunic', cloth: '#6a6258', pants: '#4a4438' }, { head: 'bun', hair: '#2a2622', skin: 1, body: 'dress', cloth: '#7a6e5e' },
  { head: 'hat', hair: '#3a3028', skin: 2, body: 'tunic', cloth: '#5a5048', pants: '#3a3540', hat: '#a8885a' }, { head: 'long', hair: '#4a3a2a', skin: 0, body: 'dress', cloth: '#8a6a5a' }];
FLO_LOOK.forEach((l, i) => ev2Def('fl_strand' + i, '被困的人', '等筏子的人', l, ['救命啊——！', '這邊！這邊還有人！', '水又漲了……'], { lvl: 1 }));
ev2Def('fl_victim', '缺糧的災民', '泡了水的人家', { head: 'hood', hair: '#3a3530', skin: 2, body: 'robe', cloth: '#6a6258', trim: '#4a4438', patch: 1 }, ['米缸泡了水，一家子兩天沒吃了……', '誰有糧，賣我一點也好。'], { lvl: 1 });
[0, 1].forEach(i => ev2Def('fl_ref' + i, '逃水的人', '從下游逃來的', i ? SLOOK.ref2 : SLOOK.ref, ['房子沖走了，只撈出這點東西。', '關上有粥棚嗎？'], { lvl: 1 }));
EV2_ENT.push(() => {
  const ev = floEv(), m = mapId(), w = {};
  if (m === 'guandao' && floX().ref >= day()) FLO_AT.ref.forEach((at, i) => (w['flref' + i] = { def: 'fl_ref' + i, at }));
  if (!ev || m !== 'wild') return w;
  const x = ev.d, k = floSt(ev);
  if (k === 'breach') (x.held ? FLO_AT.strandOut : FLO_AT.strandIn).forEach((at, i) => { if (!x.rs.includes(i)) w['flst' + i] = { def: 'fl_strand' + i, at, yr: 'wave' }; });
  if ((k === 'breach' || k === 'ebb') && x.gave < 3) w.flvic = { def: 'fl_victim', at: FLO_AT.victim };
  return w;
});
// 淹水：水漲時堤外低地、潰堤沒守住再加鎮南那排與南門菜地一帶；小溪（灰窯原）、河（官道）漲寬。只看幾何（人不在那張圖也算得出田淹不淹）
const floInRect = ([x0, y0, x1, y1], x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
function floZone(m, a, b, k, x) {
  const wide = k === 'breach' ? 4 : k === 'rise' ? 3 : 2;
  if (m === 'guandao') { const c = gdRiver(b); return a >= Math.round(c - 3 - wide + 1) && a <= Math.round(c + 2 + wide - 1); }
  if (m !== 'wild') return false;
  const dc = Math.abs(a - creekX(b)); if (dc >= 2 && dc <= wide) return true;
  if (k !== 'ebb' && floInRect(FLO_AT.low, a, b) && (b > FLO_AT.low[1] && b < FLO_AT.low[3] || h2(a, b, 1172) < .5)) return true;   // 上下緣參差
  const F = FLO_AT.field, fe = a === F[0] || a === F[2] || b === F[1] || b === F[3];
  return k === 'breach' && !x.held && (floInRect(FLO_AT.strip, a, b) || (floInRect(F, a, b) && (!fe || h2(a, b, 1173) < .5)));
}
// 這張圖上這一格現在泡在水裡（畫面、腳程用）
function floWetAt(a, b) {
  const ev = floEv(); if (!ev || !inb(a, b)) return false; const kk = K(a, b);
  if (BIN[kk] >= 0 || GR[kk] === G.WATER || GR[kk] === G.BRIDGE || OB[kk] === O.PALISADE || (mapId() === 'guandao' && ROAD[kk])) return false;
  return floZone(mapId(), a, b, floSt(ev), ev.d);
}
EV2_FX.push((now, x0, y0, x1, y1) => {
  const ev = floEv(), m = mapId(), F = S.farm;
  if (m === 'wild' && F) for (const p of F.plots) if (p.m === 'wild' && p.silt && !(ev && floSt(ev) === 'breach') && p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1) ev2Silt(p.x, p.y);   // 田裡的淤泥（水退了才看得到）
  if (!ev) return; const k = floSt(ev), x = ev.d;
  const busy = (a, b) => (P.x === a && P.y === b) || S.ents.some(e => !e.dead && e.x === a && e.y === b);
  for (let b = y0; b <= y1; b++) for (let a = x0; a <= x1; a++) {
    const kk = K(a, b), o = OB[kk];
    if (!floWetAt(a, b) || (o && o !== O.EV2_GOODS && o !== O.EV2_RAFT && o !== O.FARM)) continue;
    ev2Water(a, b, now, busy(a, b));
  }
  if (m === 'wild' && k === 'ebb' && !x.held) for (let b = FLO_AT.herb[1]; b <= FLO_AT.herb[3]; b++) for (let a = FLO_AT.herb[0]; a <= FLO_AT.herb[2]; a++) if (b !== 41) ev2Silt(a, b);   // 藥圃的藥草糊了一層泥
  if (m === 'wild' && k === 'breach') for (const e of S.ents) if (e.ev2 && e.yr === 'wave' && !e.dead && e.x >= x0 && e.x <= x1 && e.y >= y0 && e.y <= y1) ev2Ridge(e.x, e.y);
});
// 腳程：淹到的地跟泥路、雪地一樣打折
{ const w0 = wxPace; wxPace = function () { const v = w0(); return S && P && S.evt && outdoors() && floWetAt(P.x, P.y) ? v * FLO.PACE : v; }; }

/* ---------- 田：潰堤沒守住時淹到的田泡水（長著的退幾天、熟了的減收），留淤泥要清 ---------- */
const floFieldAt = (p, x) => p.m === 'wild' && floZone('wild', p.x, p.y, 'breach', x || { held: false });
// 水漲那兩天：你的田在會淹的地方就點名警告
function floWarn(ev) {
  const F = S.farm, mine = F ? F.plots.filter(p => floFieldAt(p)) : [];
  evtLog(`【春汛】堤要是守不住，鎮南與南門菜地一帶的田都會泡水：長著的退 ${FLO.SET} 天、熟了的收成減半，還得清淤。藥鋪的藥圃也在裡頭。${mine.length ? `你有 ${mine.length} 畦在這一帶（${mine.map(fmPlace2).filter((v, i, a) => a.indexOf(v) === i).join('、')}）：熟了的趁早收，或去扛沙包。` : ''}`, mine.length ? 'bad' : 'sys');
}
function floCrops(ev) {
  const F = S.farm, hit = [];
  if (F) for (const p of F.plots) if (p.till && floFieldAt(p, ev.d)) {
    p.silt = 1; if (!p.crop || fmIdle(p)) continue;
    if (p.st === 'grow') p.grow = Math.max(0, p.grow - FLO.SET); else if (p.st === 'ripe') p.flood = 1;
    hit.push(fmPlace2(p) + '的' + fmCropName(p));
  }
  ev.d.crops = hit.length;
  twShift('P', -1, 'huiyao');   // 鎮民的田（藥圃、菜地）也泡了
  const nm = [...new Set(hit)].map(h => h + (hit.filter(q => q === h).length > 1 ? ` ${hit.filter(q => q === h).length} 畦` : ''));
  evtLog(`【春汛】大水漫進了田：藥鋪的藥圃糊了一層泥${hit.length ? `；你的${nm.join('、')}泡了水（長著的退 ${FLO.SET} 天、熟了的收成減半），退了水要清淤` : ''}。`, 'bad');
  if (!P._away && typeof farmSync === 'function') farmSync();
}
// 田裡的淤泥：撞上去先清（一小時，沿用清淤）；清完才長
{ const H0 = ODEF[O.FARM].hint; ODEF[O.FARM].hint = function (k, x, y) {
  const p = fmAt(mapId(), x, y); if (!p || !p.silt) return H0.apply(this, arguments);
  const wet = floWetAt(x, y); return ev2H('清淤', '1 小時', `田裡積了淤泥，清掉才會再長${p.flood ? '・泡過水，收成減半' : ''}${wet ? '・水還沒退' : ''}`, '', wet);
}; }
{ const U0 = ODEF[O.FARM].use; ODEF[O.FARM].use = function (x, y) {
  const p = fmAt(mapId(), x, y); if (!p || !p.silt) return U0.apply(this, arguments);
  if (floWetAt(x, y)) return log('田還泡在水裡，等水退了再清。');
  ev2Work(60, '清淤', () => { p.silt = 0; const ev = floEv(); if (ev) favorAdd(0.3, 'flood', 'huiyao'); gainProf('nong', 2); farmSync(); log(`你把${fmPlace2(p)}的淤泥一鍬一鍬鏟上田埂，地又露出來了。`, 'good'); });
}; }

/* ---------- 撞上去：扛沙包、撐筏、清淤、搬家當 ---------- */
ODEF[O.EV2_PILE].hint = () => ev2H('扛沙包固堤', '1 小時', `堤上 ${(floEv() || { d: { bags: 0, town: 0 } }).d.bags + (floEv() || { d: { town: 0 } }).d.town}／${FLO.NEED} 包・鎮衙 ${FLO.PAY.bag} 兩`);
ODEF[O.EV2_PILE].go = () => { const ev = floEv(); if (!ev || floSt(ev) !== 'rise') return; ev2Work(60, '扛沙包', () => {
  ev.d.bags++; const p = ev2Pay('huiyao', FLO.PAY.bag); facRep('dawn', FLO.REP, '春汛固堤'); favorAdd(0.5, 'flood', 'huiyao');
  UI.float(FLO_AT.pile[0], FLO_AT.pile[1], `沙包 ${ev.d.bags + ev.d.town}`, '#8fd07f'); log(`你扛了 1 小時的沙包，堤又高了一截（${ev.d.bags + ev.d.town}／${FLO.NEED}）。鎮衙付了 ${p} 兩。`, 'good');
}); };
ODEF[O.EV2_BAG].hint = () => ({ how: '撞上去', act: '看', t: '', st: '沙包堤', off: true, need: '' });
ODEF[O.EV2_RAFT].hint = () => { const ev = floEv(), n = ev ? S.ents.filter(e => e.ev2 && e.yr === 'wave' && !e.dead && !e.ev2Gone).length : 0; return ev2H('撐筏救人', '1 小時', n ? `還有 ${n} 個人困著・救起一位鎮衙付 ${FLO.PAY.raft} 兩` : '沒有人困著了', '', !n); };
ODEF[O.EV2_RAFT].go = () => {
  const ev = floEv(), who = S.ents.filter(e => e.ev2 && e.yr === 'wave' && !e.dead && !e.ev2Gone).sort((a, b) => mdist(a, P) - mdist(b, P))[0]; if (!ev || !who) return;
  ev2Work(60, '撐筏', () => {
    if (who.dead) return; ev.d.saved++; ev.d.rs.push(+who.ev2.slice(4)); who.ev2Gone = 1; who.wkA = { k: 'bow', t0: performance.now() };
    const p = ev2Pay('huiyao', FLO.PAY.raft); lawDeed('ev2_save', true); favorAdd(1, 'flood', 'huiyao');
    say(who, '多謝、多謝！'); log(`你撐著筏子把屋脊上的人接了下來（救起 ${ev.d.saved} 人）。鎮衙付了 ${p} 兩。`, 'good');
  });
};
ODEF[O.EV2_MUD].hint = () => ev2H('清淤', '1 小時', `鎮衙 ${FLO.PAY.mud} 兩・清完鎮南的店才開得了`);
ODEF[O.EV2_MUD].go = (a, b) => { const ev = floEv(); if (!ev) return; const i = FLO_AT.mud.findIndex(([p, q]) => p === a && q === b); if (i < 0 || ev.d.gone.includes(i)) return;
  ev2Work(60, '清淤', () => { ev.d.gone.push(i); ev.d.mud++; const p = ev2Pay('huiyao', FLO.PAY.mud); favorAdd(0.5, 'flood', 'huiyao'); log(`你把一灘淤泥鏟上板車推走了（${ev.d.mud}／${ev.d.mudN}）。鎮衙付了 ${p} 兩。`, 'good'); }); };
ODEF[O.EV2_GOODS].hint = () => ({ how: '撞上去', act: '搬東西', t: '半小時', st: '別人家的，拿了算偷', off: false, need: '', crime: 1 });
ODEF[O.EV2_GOODS].go = (a, b) => { const ev = floEv(); if (!ev) return; const i = FLO_AT.goods.findIndex(([p, q]) => p === a && q === b); if (i < 0 || ev.d.got.includes(i)) return;
  const n = ri(FLO.GOODS[0], FLO.GOODS[1]);
  ev2Steal('搬家當', 30, n, (seen) => { ev.d.got.push(i); ev.d.stolen++; P.gold += n; addItem(pick(['salt', 'bread', 'tea']), 1, 1); log(`你從泡水的箱子裡摸出 ${n} 兩碎銀和一點吃的${seen ? '——有人看見了' : ''}。`, 'crime'); }); };
ODEF[O.EV2_BROKE].hint = () => ({ how: '撞上去', act: '看', t: '', st: `石橋斷了，到第 ${floX().bridge} 日才修得好・往南走淺灘過河`, off: true, need: '' });
// 災民：高價賣糧（暗）、施糧（正）
HB.fl_sell = ['ui_coin', '高價賣糧']; HB.fl_give = ['bag', '施糧'];
const floFood = () => P.inv.find(it => ITEMS[it.id] && ITEMS[it.id].t === 'food' && !it.st);
DEF.fl_victim.head = (e) => {
  const f = floFood(), v = f ? Math.max(6, Math.round(ITEMS[f.id].v * FLO.GRAIN)) : 0;
  headOpen({ kind: 'ent', e, line: '「米缸泡了水，一家子兩天沒吃了……有糧的話，多少錢我都給。」',
    rows() { return [[{ act: 'fl_sell', label: '高價賣糧', extra: f ? `${ITEMS[f.id].n}・${v} 兩・發災財` : '身上沒有吃的', dis: !f, cls: 'crime' }, { act: 'fl_give', label: '施糧', extra: f ? `${ITEMS[f.id].n}・施捨` : '身上沒有吃的', dis: !f }, { act: 'ev2_bye', label: '走開' }]]; },
    on: {
      fl_sell() { const ev = floEv(), f = floFood(); if (!ev || !f) return; headClose(); takeItems(f.id, 1); P.gold += v; ev.d.gouge++; const seen = ev2Gouge('huiyao'); say(e, '……這價錢，你良心過得去？'); log(`你把${ITEMS[f.id].n}以 ${v} 兩賣給了災民${seen ? '，旁邊的人都看著' : ''}。`, 'crime'); UI.refresh(); },
      fl_give() { const ev = floEv(), f = floFood(); if (!ev || !f) return; headClose(); takeItems(f.id, 1); ev.d.gave++; lawDeed('alms', true); favorAdd(1, 'flood', 'huiyao'); say(e, '恩人吶……'); log(`你把${ITEMS[f.id].n}給了災民。`, 'good'); UI.refresh(); },
      ev2_bye() { headClose(); }
    } });
};

/* ---------- 不管的後果：鎮南的店停業、乘黃車停駛 ---------- */
{ const fs0 = festShut; festShut = function (sh, t) { return fs0(sh, t) || ((sh === 'hy_apoth' || sh === 'hy_leather') && S && S.evt && floShut() ? '水淹' : ''); }; }
// 石橋斷了：只停要過橋的那幾段（map_guandao.js coachBridge），不過橋的照跑
{ const c0 = coachLegWhy; coachLegWhy = function (a, b) { return S && S.evt && floBridge() && coachBridge(a, b) ? '石橋斷了，過不了河' : c0(a, b); }; }
{ const H0 = ODEF[O.COACH].hint; ODEF[O.COACH].hint = function () { const r = H0.apply(this, arguments); if (!r.st && S && S.evt && floBridge()) r.st = '石橋斷了，只跑不過橋的那幾段'; return r; }; }
