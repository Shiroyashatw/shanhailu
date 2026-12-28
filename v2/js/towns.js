'use strict';
/* V2-DC 城況：灰窯鎮、渡陰關的繁榮 P、治安 O、財庫 T、駐軍（編制 Gnom／實到 Geff）、欠餉、指定軍費 F，與灰窯原的匪勢 B、斷路幫人手。
   每天清晨（game.js dawn，dynDawn 之後）照舊版 js/game.js townTick、regionTick 結一次（錯過的日子補跑，噪音用 wr() 定死）。
   看得到的：路人（P/10）、巡邏兵跟著實到駐軍、治安差有扒手、入夜店家早早上門板、繁榮高廣場多擺臨時小攤、鎮衙／關署的告示牌。
   第二版沒有的（受創日、販人、巡邏所投資 Lpat、颶風稅）一律算 0。 */

const TWD = SHL_DATA.WORLD, TW_IDS = ['huiyao', 'duyin'], TW_NAME = { huiyao: '灰窯鎮', duyin: '渡陰關' };
const TW_MAP = { huiyao: 'wild', duyin: 'guandao' };
function twS() {
  if (S.towns) return S.towns;
  const x = typeof dynX === 'function' ? dynX().town : {};   // 第一版 V2-CB 記的增減（舊存檔）折進來
  const W = { day: day(), reg: { B: r2(clamp(TWD.REGION0.B + (x.B || 0), 0, 100)), crew: TWD.REGION0.crew, crewCtr: 0 }, pulse: { huiyao: { P: 0, O: 0 }, duyin: { P: 0, O: 0 }, B: 0 }, aid: { d: 0, n: 0 }, repel: 0, rum: [] };
  for (const id of TW_IDS) { const s = TWD.START[id]; W[id] = { P: s.P, O: s.O, T: s.T, Gnom: s.Gnom, Geff: s.Gnom, F: 0, debt: 0, rescueCd: 0, taxCut: 0, news: [], lv: '' }; }
  W.huiyao.P = r2(clamp(W.huiyao.P + (x.P || 0), TWD.P_MIN, TWD.P_CAP)); W.huiyao.O = r2(clamp(W.huiyao.O + (x.O || 0), 0, 100));
  for (const id of TW_IDS) W[id].lv = twLv(W[id]);
  return (S.towns = W);
}
const twOf = (id) => twS()[id];
const twId = () => (townHere() ? townHere().id : 'huiyao');
const twNow = () => twOf(twId());
// 等第：繁榮 熱鬧／平常／冷清，治安 平靜／不安／亂
const twPT = (P) => (P >= 60 ? '熱鬧' : P >= 40 ? '平常' : '冷清'), twOT = (O) => (O >= 60 ? '平靜' : O >= 35 ? '不安' : '亂');
const twLv = (t) => twPT(t.P) + '・' + twOT(t.O);
const twTreas = (t) => { const need = TWD.UPKEEP[t.Gnom]; return t.debt ? '空' : t.T < TWD.TIGHT_DAYS * need ? '緊' : t.T >= TWD.T_CAP_DAYS * need ? '滿' : '夠'; };
function twNews(id, text) { const t = twOf(id); t.news.unshift({ d: day(), t: text }); t.news.length = Math.min(t.news.length, 3); }

// 舊版 townShift：P、O、B 進當天的一次性變動（每鎮 ±2、匪勢 ±3 封頂，日結時加）；T 直接進財庫；star 是天星聲望（fac.js）。
// 其餘（藥材行情…）回 false 讓 dyn.js 照原樣記數。
function twShift(k, n, id) {
  const W = twS(); id = id || 'huiyao';
  if (k === 'P' || k === 'O') { W.pulse[id][k] = r2(W.pulse[id][k] + n); return true; }
  if (k === 'B') { W.pulse.B = r2(W.pulse.B + n); return true; }
  if (k === 'T') { W[id].T = r2(Math.max(0, W[id].T + n)); return true; }
  if (k === 'star') { if (typeof facRep === 'function') facRep('star', n, '天星商隊'); return true; }
  return false;
}
// 動態事件的偏移（舊版 DYN.off，OFF_CAP P[-4,3] O[-4,2] B[0,9]）：都在灰窯原，算灰窯鎮的
function twOff() {
  const o = { P: 0, O: 0, B: 0 }; if (typeof dySites !== 'function') return o;
  for (const s of dySites()) {
    if (s.st !== 'on') continue;
    if (s.kind === 'camp') { o.B += s.big ? 3 : 2; o.P--; o.O--; } else if (s.kind === 'den') o.O -= .5;
    else if (s.kind === 'fair') o.P += 1.5; else if (s.kind === 'ruin') { o.P--; o.O--; } else if (s.kind === 'altar') { o.P++; o.O++; }
  }
  return { P: clamp(o.P, -4, 3), O: clamp(o.O, -4, 2), B: clamp(o.B, 0, 9) };
}
// 一天的日結：d 是剛過完的那一天。全部用昨日結束時的 P、O、B（同步更新）
function twTick(d) {
  const W = twS(), y = {}, B = W.reg.B, off = twOff(), C = TWD;
  TW_IDS.forEach(id => (y[id] = { P: W[id].P, O: W[id].O }));
  for (const id of TW_IDS) {
    const t = W[id], bs = C.BASE[id], yy = y[id], need = C.UPKEEP[t.Gnom], o = id === 'huiyao' ? off : { P: 0, O: 0 };
    t.T += C.K_TAX[id] * yy.P * (C.TAX_O0 + C.TAX_O1 * yy.O) * (t.taxCut > 0 ? C.TAX_CUT_MULT : 1);
    t.rescueCd = Math.max(t.rescueCd - 1, 0); t.taxCut = Math.max(t.taxCut - 1, 0);
    const G0 = t.Geff;
    if (t.T >= need) {
      t.T -= need; t.Geff = t.Gnom; t.debt = 0;
      const dd = C.UPKEEP[Math.min(t.Gnom + 1, 3)] - need;
      if (t.Gnom < 3 && t.F >= dd) { t.F -= dd; t.Geff = t.Gnom + 1; if (G0 <= t.Gnom) twNews(id, '資助的軍費到了，街上多了一名巡邏的兵。'); }
    } else { t.Geff = Math.max(t.Gnom - 1, 0); t.T -= Math.min(t.T, C.UPKEEP[t.Geff]); t.debt++; twNews(id, '欠餉了，少了一隊兵上街。'); if (d === day() - 1) log(TW_NAME[id] + '欠餉，駐軍降一檔。', 'bad'); }
    if (t.debt >= C.RESCUE_DEBT && !t.rescueCd) { t.T += C.RESCUE_UPKEEP_DAYS * need; t.debt = 0; t.taxCut = C.RESCUE_TAX_CUT; t.rescueCd = C.RESCUE_CD; twNews(id, `向上頭求援，撥下 ${C.RESCUE_UPKEEP_DAYS * need} 兩，往後十天稅收抽成。`); }
    const Ps = bs.P_base + C.P_OF_O * (yy.O - bs.O_base) + o.P;
    const Os = bs.O_base + C.O_OF_P * (yy.P - bs.P_base) - C.O_OF_B * (B - C.B_REF) + C.O_PER_G * (t.Geff - bs.G0) + C.PATROL[0] + o.O;
    let tp = 0, to = 0;
    if (id === 'huiyao' && typeof tideOn === 'function' && tideOn(d)) { tp += C.TIDE_DAY.p; to += C.TIDE_DAY.o; twNews(id, '獸潮壓境，鎮上人心惶惶。'); }
    if (id === 'huiyao' && W.repel === d) { tp += C.REPEL.p; to += C.REPEL.o; twNews(id, '獸潮擊退了，街上又熱鬧起來。'); }
    const u = wr('pnoise-' + id, d, 0), pu = W.pulse[id];
    let dP = C.K_REG * (Ps - yy.P) + (u < 1 / 3 ? -1 : u < 2 / 3 ? 0 : 1) * C.PNOISE + tp + clamp(pu.P, -2, 2);
    let dO = C.K_REG * (Os - yy.O) + to + clamp(pu.O, -2, 2);
    if (Math.abs(pu.P) >= 1) twNews(id, pu.P > 0 ? '最近生意多，市面活絡了些。' : '最近出了幾件壞事，來往的人少了。');
    if (Math.abs(pu.O) >= 1) twNews(id, pu.O > 0 ? '鎮上幾件亂子有人收拾了。' : '最近的亂子沒人管，街面不太平。');
    pu.P = pu.O = 0;
    dP = clamp(dP, -C.DAY_CAP, C.DAY_CAP); dO = clamp(dO, -C.DAY_CAP, C.DAY_CAP); if (dP > 0 && yy.P > C.P_HIGH) dP *= C.P_HIGH_MULT;
    t.P = r2(clamp(yy.P + dP, C.P_MIN, C.P_CAP)); t.O = r2(clamp(yy.O + dO, 0, 100));
    t.T = r2(Math.max(0, Math.min(t.T, C.T_CAP_DAYS * need))); t.F = r2(t.F);   // 財庫滿了多的上繳（第二版不記上繳的錢）
    const lv = twLv(t);
    if (lv !== t.lv) { const [p0, o0] = t.lv.split('・'), [p1, o1] = lv.split('・'); W.rum.push({ d: d + 1, id, text: `聽說${TW_NAME[id]}${p0 !== p1 ? `市面${p1}起來了` : ''}${p0 !== p1 && o0 !== o1 ? '，' : ''}${o0 !== o1 ? `街面${o1 === '亂' ? '亂了' : o1 === '平靜' ? '平靜下來了' : '有點不安'}` : ''}。` }); t.lv = lv; }
  }
  // 匪勢（舊版 regionTick）
  const R = W.reg, Ob = (y.huiyao.O + y.duyin.O) / 2, Pb = (y.huiyao.P + y.duyin.P) / 2;
  const Bs = clamp(C.B_REF - C.B_OF_O * (Ob - C.O_MEAN) - C.B_OF_P * (Pb - C.P_MEAN) + C.B_HIGH_K * Math.max(0, Ob - C.B_HIGH_O) + C.B_PER_CREW * (R.crew - C.CREW_REF) + off.B, 0, 100);
  R.B = r2(clamp(R.B + clamp(C.K_REG * (Bs - R.B) + clamp(W.pulse.B, -3, 3), -C.DAY_CAP, C.DAY_CAP), 0, 100)); W.pulse.B = 0;
  if (++R.crewCtr >= C.CREW_PERIOD) { R.crewCtr = 0; const cap = Ob >= C.CREW_CAP_O ? C.CREW_CAP[1] : C.CREW_CAP[0]; R.crew = R.crew < cap ? Math.min(cap, R.crew + 1) : R.crew > cap ? R.crew - 1 : R.crew; }
  W.rum = W.rum.filter(r => r.d >= d - 3);
}
function townsDawn() { const W = twS(); for (let n = 0; W.day < day() && n < 60; n++) twTick(W.day++); W.day = Math.max(W.day, day()); }

/* ---------- 殺劫匪、交易稅、獸潮擊退 ---------- */
KILL_HOOKS.push((e) => {
  if (e.k !== 'mon' || e.mon !== 'bandit') return;
  const R = twS().reg; R.B = r2(Math.max(0, R.B - TWD.KILL_B)); R.crew = r2(Math.max(0, R.crew - TWD.KILL_CREW));
});
// 買賣抽 5% 進財庫，不另外跟你收（舊版 TRADE_TAX）
const twTax = (n) => { if (n > 0 && townHere()) twNow().T = r2(twNow().T + n * TWD.TRADE_TAX); };
{ const B0 = buy, S0 = sell;
  buy = function (e, i, n) { const g = P.gold, r = B0(e, i, n); twTax(g - P.gold); return r; };
  sell = function (e, idx, n) { const g = P.gold, r = S0(e, idx, n); twTax(P.gold - g); return r; }; }

/* ---------- 盤查、動靜、市集、劫道讀城況 ---------- */
{ const F0 = pFair; pFair = function (b) { const t = twOf('huiyao'); return t.P < 40 || t.O < 40 ? 0 : F0(b); }; }   // 遊方市集要繁榮、治安都 ≥ 40
{ const W0 = dyEvW; dyEvW = function (k) { const r = W0(k); if (r && k === 'trader') r.w *= clamp(1 + .02 * (twS().reg.B - 30), .5, 2); return r; }; }   // 匪勢高，劫道多

/* ---------- 看得到的：路人、巡邏、扒手、臨時小攤、門板 ---------- */
const TW_LOOK = (i, t) => {
  const H = ['short', 'bun', 'hat', 'long', 'bald', 'hood'], B = ['tunic', 'dress', 'tunic', 'apron', 'robe'], C = ['#6a7a8a', '#8a6a4a', '#5a6a4a', '#7a5a6a', '#6a6258', '#4a5a7a', '#9a7a5a'];
  const h = H[(i * 7 + t) % H.length];
  return { head: h, hair: ['#2a2622', '#4a3a2a', '#3a3530'][i % 3], skin: i % 4, body: h === 'bun' || h === 'long' ? 'dress' : B[(i * 3 + t) % B.length], cloth: C[(i * 5 + t) % C.length], pants: '#3a3430', hat: '#a8885a' };
};
// 路人站哪：廣場、大街
const TW_SPOT = { huiyao: [[79, 23], [87, 23], [81, 27], [86, 27], [75, 29], [92, 29], [83, 33], [83, 38], [70, 30], [97, 30]],
  duyin: [[14, 38], [18, 39], [22, 38], [26, 39], [30, 38], [33, 39], [12, 40], [20, 37], [28, 40], [16, 41]] };
const TW_PAT = { huiyao: [[8, 75, 22, 5], [11, 95, 29, 4], [14, 83, 37, 3], [17, 70, 29, 4], [20, 90, 22, 4]], duyin: [[8, 14, 38, 4], [11, 30, 39, 4], [14, 22, 45, 4], [17, 18, 33, 4], [20, 26, 38, 4]] };
const TW_HOME = { huiyao: 'guard_g4', duyin: 'dy_p2' };   // 欠餉時待在營房不上街的那名巡邏
const TW_STALL = { huiyao: [[76, 24], [91, 24]], duyin: [[16, 37], [24, 37]] };
const TW_BOARD = { huiyao: [80, 19], duyin: [14, 37] };   // 告示牌：鎮衙門口那塊、關署（關樓）門口新立一塊
const twDef = (id, n, role, look, lines, o) => Object.assign({ id, n, role, job: 'drifter', temper: FK.TEMPERS[strH(id) % FK.TEMPERS.length], lvl: 1, look, pos: [83, 24], sched: [[0, 83, 24, 2]], lines, twd: 1 }, o || {});
for (const tid of TW_IDS) for (let i = 0; i < 10; i++) {
  const [x, y] = TW_SPOT[tid][i];
  DEF['tw_' + tid + i] = twDef('tw_' + tid + i, '路人', '路人', TW_LOOK(i, tid === 'duyin' ? 3 : 0), ['今天街上人不少。', '借過借過。', '聽說南邊又不太平。', '……'], { pos: [x, y], sched: [[0, x, y, 3]], lively: 1 });
}
for (const tid of TW_IDS) DEF['tw_pat_' + tid] = twDef('tw_pat_' + tid, '巡邏兵', '加派的巡邏', { head: 'helmet', hair: '#333', skin: 1, body: 'armor', cloth: '#6a4a3a', pants: '#3a3430' }, ['軍費有人出，這幾天多巡兩趟。', '站好，別擋道。'], { lvl: 6, guard: 1, brave: 1, pos: TW_PAT[tid][0].slice(1, 3), sched: TW_PAT[tid] });
DEF.tw_pick = twDef('tw_pick', '縮頭縮腦的漢子', '閒漢', { head: 'hat', hair: '#222', skin: 2, body: 'tunic', cloth: '#4a4a40', pants: '#33302c', hat: '#5a4a30' }, ['看什麼看？', '借過。'], { lvl: 3 });
// shortcut: 路人只是街景（舊版把人潮算進公眾察覺的算式），不當目擊者；要他們也會報官時拿掉這層
{ const W0 = witnesses; witnesses = function (o) { return W0(o).filter(e => !DEF[e.def].twd || DEF[e.def].guard); }; }
{ const A0 = anchorOf; anchorOf = function (d, h) { const tid = twId(), t = twS()[tid]; if (t && TW_HOME[tid] === d.id && t.Geff < TWD.BASE[tid].G0) return [0, ...(d.bed || d.pos), 0]; return A0(d, h); }; }

function twWant() {
  const tid = townHere() && TW_MAP[twId()] === mapId() ? twId() : null, h = hour(), out = new Set();
  if (!tid) return { tid, out };
  const t = twOf(tid);
  if (h >= 7 && h < 20) for (let i = 0; i < Math.min(10, Math.round(t.P / 10)); i++) out.add('tw_' + tid + i);
  if (t.Geff > TWD.BASE[tid].G0) out.add('tw_pat_' + tid);
  if (t.O < 35 && h >= 8 && h < 21 && !(S.towns.pick && S.towns.pick.d === day() && S.towns.pick.done)) out.add('tw_pick');
  return { tid, out };
}
function twSync() {
  if (!S || !S.ents) return;
  const { tid, out } = twWant();
  for (const e of S.ents) if (!e.dead && e.twk && !out.has(e.def) && (mdist(e, P) > 12 || P._away || isNight()) && !e.loot) e.gone = e.dead = 1;
  if (S.ents.some(e => e.gone && e.twk)) S.ents = S.ents.filter(e => !(e.gone && e.twk));
  for (const id of out) {
    if (S.ents.some(e => e.def === id && !e.dead)) continue;
    const d = DEF[id], e = mkNpc(d); e.id = id + '_' + day(); e.twk = 1;
    if (id === 'tw_pick') { const s = TW_SPOT[tid][(day() * 3) % 10]; d.pos = s; d.sched = [[0, s[0], s[1], 6]]; }
    S.ents.push(e); placeNear(e, d.pos[0], d.pos[1]);
  }
  twStalls(tid);
}
// 臨時小攤（還沒有市集的鎮才有，有市集的看 market.js）：繁榮 ≥ 65 的白天在廣場擺 1–2 攤（物件寫進 OB，收攤時放回原樣）
let TW_KS = [];
function twStalls(tid) {
  const t = tid && twOf(tid), h = hour(), n = t && !townHere().market && h >= 7 && h < 19 ? (t.P >= 72 ? 2 : t.P >= 65 ? 1 : 0) : 0;
  const want = n ? TW_STALL[tid].slice(0, n) : [], key = want.join(';');
  if (TW_KS.key === key && TW_KS.map === mapId() && TW_KS.every(([k]) => OB[k] === O.TWSTALL)) return;
  for (const [k, o0] of TW_KS) if (OB[k] === O.TWSTALL && TW_KS.map === mapId()) OB[k] = o0;
  TW_KS = []; TW_KS.key = key; TW_KS.map = mapId();
  for (const [x, y] of want) { const k = K(x, y); if (OB[k] && OB[k] !== O.TWSTALL) continue; if (entAt(x, y) || (P.x === x && P.y === y)) continue; TW_KS.push([k, OB[k] || 0]); OB[k] = O.TWSTALL; OVAR[k] = (x + y) % 2; }
}
{ const NS0 = npcSync; npcSync = function () { NS0(); twSync(); }; }

// 扒手：擦身而過就摸走錢；被揪住要得回來，或動手
const TW_PICK_N = () => Math.min(P.gold, 8 + (day() % 5) * 3);
{ const NT0 = npcTurn; npcTurn = function (e) {
  if (e.def === 'tw_pick' && !e.dead && e.st !== 'h' && !e.down) {
    const s = S.towns.pick || (S.towns.pick = { d: 0 });
    if (e.loot) {   // 得手了：往人少的地方鑽，跑遠了就散
      if (mdist(e, P) > 14) { e.gone = e.dead = 1; s.done = 1; log(`那個扒手跑得沒影了。${e.loot} 兩算是白丟了。`, 'bad'); S.ents = S.ents.filter(x => !x.gone); return; }
      if (S.t % 4) fleeStep(e); return;   // 跑三步歇一步：追得上
    }
    if (s.d !== day() && mdist(e, P) === 1 && P.gold > 0 && !P._away && rnd() < .5) {
      const n = TW_PICK_N(); P.gold -= n; e.loot = n; s.d = day(); s.done = 0; e.fx = P.x > e.x ? -1 : 1;
      FLOATS.push({ x: P.x, y: P.y - 1, text: '？', color: '#ffe27a', t0: performance.now(), dur: 1800 });   // 錢少了多少由 act.js 的 gainFloats 飄 log('有人擦著你的肩膀過去……腰間一輕，錢袋少了一截！', 'bad'); UI.refresh(); return;
    }
    if (mdist(e, P) <= 6 && s.d !== day()) { stepTo(e, P.x, P.y); return; }
    return wander(e, e.x, e.y, 2);
  }
  return NT0(e);
}; }
function twPickPanel(e) {
  closePanel();
  headOpen({ kind: 'ent', e, line: e.loot ? '「放、放手！我什麼都沒拿！」' : '看什麼看？', on: {
    tw_back() { P.gold += e.loot; const n = e.loot; e.loot = 0; e.st = 'n'; e.gone = e.dead = 1; S.towns.pick.done = 1; S.ents = S.ents.filter(x => !x.gone); UI.float(P.x, P.y, `+${n} 兩`, '#8fd07f'); log(`你揪住扒手的領子，把 ${n} 兩要了回來。他掙脫了，一溜煙跑了。`, 'good'); twShift('O', .3, twId()); headClose(); endTurn(); },
    tw_hit() { e.st = 'h'; e.anger = 40; headClose(); UI.emote(e, '找死！'); endTurn(); } },
  rows() { return [e.loot ? [{ act: 'tw_back', label: '要回錢袋', extra: `${e.loot} 兩` }, { act: 'tw_hit', label: '動手', cls: 'crime' }] : [{ act: 'tw_hit', label: '動手', cls: 'crime' }]]; } });
}
HB.tw_back = ['ui_coin', '要回']; HB.tw_hit = ['w_blade', '動手'];
KILL_HOOKS.push((e) => { if (e.def === 'tw_pick' && e.loot) { e.inv.push({ id: 'gold', n: e.loot }); e.loot = 0; if (S.towns.pick) S.towns.pick.done = 1; } });
{ const UI0 = UI.interact; UI.interact = (e) => (e.def === 'tw_pick' && !isHostile(e) ? twPickPanel(e) : UI0(e)); }

// 門板：治安「亂」的鎮，入夜（18 點後）店家早早打烊、窗門釘上木板（客棧照開）
const twBoarded = (sh, t) => { const B = SHL_DATA.BUILDINGS[sh]; if (!B || !/^(market|apoth|smith|leather)$/.test(B.type)) return false; const tid = sh.slice(0, 2) === 'dy' ? 'duyin' : sh.slice(0, 2) === 'zx' ? 'zhenxi' : 'huiyao'; return !!S.towns && twOf(tid).O < 35 && SHL_TIME.minOfDay(t) >= 18 * 60; };
{ const F0 = festShut; festShut = function (sh, t) { return F0(sh, t) || (twBoarded(sh, t) ? 'winter' : ''); }; }   // 'winter'：照舊當作沒開、不唸節慶那一句
{ const L0 = festShutLine; festShutLine = function (sh) { return L0(sh) || (twBoarded(sh, S.t) ? `街面不太平，${SHOPS[sh].n}天一擦黑就上了門板。` : ''); }; }
{ const FX0 = stirFx; stirFx = function (now, x0, y0, x1, y1) {
  FX0(now, x0, y0, x1, y1);
  if (!S || !townHere()) return;
  for (const b of BLD) {
    if (!b.id || !twBoarded(b.id, S.t)) continue;
    const vis = (x, y) => x >= x0 - 1 && x <= x1 + 1 && y >= y0 - 2 && y <= y1 + 1;
    for (const [x, y] of b.wins.concat(b.doors.filter(d => !d[2].inner))) {
      if (!vis(x, y)) continue; const sx = x * 16 - camx, sy = y * 16 - camy;
      for (const yy of [2, 7, 12]) { R(vg, OUT, sx + 1, sy + yy, 14, 4); R(vg, yy === 7 ? '#a36f44' : '#b5804f', sx + 2, sy + yy + 1, 12, 2); }
      R(vg, '#3a3430', sx + 4, sy + 4, 1, 1); R(vg, '#3a3430', sx + 11, sy + 9, 1, 1);
    }
  }
}; }

/* ---------- 告示牌：城況面板與資助巡邏 ---------- */
{ const B0 = MAPS.guandao.build; MAPS.guandao.build = function () { const r = B0.apply(this, arguments); const [x, y] = TW_BOARD.duyin; OB[K(x, y)] = O.SIGN; SIGNS[K(x, y)] = '關署告示'; return r; }; }
const twBoardAt = (x, y) => { const tid = townHere() && twId(), b = tid && TW_BOARD[tid]; return b && b[0] === x && b[1] === y && TW_MAP[tid] === mapId() ? tid : null; };
{ const IO0 = interactObj; interactObj = function (x, y) { const tid = twBoardAt(x, y); if (tid && typeof facPanel === 'function') return facPanel('town', tid); return IO0(x, y); }; }
{ const H0 = objHint; objHint = function (k) { const x = k % MW, y = (k / MW) | 0; return twBoardAt(x, y) ? { how: '撞上去', act: '看城況', t: '告示牌：繁榮、治安、財庫；資助巡邏' } : H0(k); }; }
// 資助巡邏（舊版 aidPatrol）：捐進指定軍費 F（上限 500）；破曉聲望 +0.01／兩，一天最多 +3
function twAid(tid, n) {
  const W = twS(), t = W[tid], room = Math.max(0, TWD.F_CAP - t.F), take = Math.min(n, room);
  if (t.Gnom >= 3) return log('這裡的駐軍已是最高一檔，資助收不下。', 'bad');
  if (take <= 0) return log(`指定軍費已滿（${TWD.F_CAP} 兩），等它用掉一些。`, 'bad');
  if (P.gold < take) return log('銀兩不夠。', 'bad');
  P.gold -= take; t.F = r2(t.F + take);
  if (W.aid.d !== day()) W.aid = { d: day(), n: 0 };
  const rep = Math.min(take * TWD.AID_REP_PER, Math.max(0, TWD.AID_REP_DAY - W.aid.n)); W.aid.n = r2(W.aid.n + rep);
  if (rep > 0 && typeof facRep === 'function') facRep('dawn', r2(rep), '資助巡邏');
  const step = TWD.UPKEEP[t.Gnom + 1] - TWD.UPKEEP[t.Gnom];
  log(`你捐了 ${take} 兩軍費。明天起${TW_NAME[tid]}多派一名巡邏，夠撐 ${Math.floor(t.F / step)} 天。`, 'good');
  twNews(tid, `有人捐了 ${take} 兩軍費。`); UI.refresh();
}

/* ---------- 進鎮的那一行字、等第改變的傳聞 ---------- */
let TW_IN = null;
{ const M0 = mapTick; mapTick = function (o) {
  M0(o);
  const tid = townHere() && inTown(P.x, P.y) ? twId() : null;
  if (tid && TW_IN !== tid && typeof facBanner === 'function') { const t = twOf(tid); facBanner(`${TW_NAME[tid]}・市面${twPT(t.P)}・街面${twOT(t.O)}`, 'town'); }
  TW_IN = tid;
}; }
RUMOR_NAME.town = '城況';
{ const R0 = rumorNew; rumorNew = function () {
  const W = S.towns, r = W && W.rum.find(x => x.d <= day() && !x.told);
  if (r) { r.told = 1; const o = { d: day(), kind: 'town', text: r.text }; S.npc.heard.push(o); if (S.npc.heard.length > 30) S.npc.heard.shift(); return o; }
  return R0();
}; }
