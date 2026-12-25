'use strict';
/* 第 48 批 8R 坐騎加深與外區驛站。底子在 mount.js（馬、驛站）、tame.js（種類、名冊、捕捉）、ride.js（騎術）。
 * 每匹多一欄 xr（寫在 S.mount.xr 與 S.zq.herd[].xr，換一匹、寄放時跟著走）：
 *   a [腳力, 耐力, 膽子] 各 1–5、t 脾氣（XR_TEMP 的代號）、q 親近 0–100、bd 刷毛那天、fd 餵好料那天、f 今天吃的好料、g { an 鞍, ti 蹄鐵, dai 鞍袋 }、r 連跑了幾步、rt 上次邁步的時刻、w 1 喘了
 *   沒有 xr 的（測試裡自己擺的）照種類原本的數字走；舊存檔讀進來由 xrFill 補擲，種子是種類＋名字＋位置，同一份檔每次一樣。
 * 效果都從 mtStat 出去（包在 race.js 外面，白民那一層照舊乘進來）；跑馬場與大賽讀 rdHorse（ride.js）。
 * 不騎著打、不繁殖、不死不傷：怕了、鬧脾氣只有「不肯走」跟「把你顛下來」（不扣血）。
 * 測試：window.XR_BALK（ACT_FAST 下鬧脾氣的機率，沒給是 0）、window.XR_THROW（1 一定顛下來、0 一定不顛）。 */
const XR = {
  // 能力 1–5 對應的數字
  FOOT: [1.12, 1.06, 1, 0.94, 0.88], SPD: [0.92, 0.96, 1, 1.04, 1.08], RUN: [90, 130, 180, 240, 320], FALL: [0.08, 0.04, 0, -0.04, -0.08],
  // 每走一步鬧脾氣的機率：敵人盯上你、打雷下大雨、濃霧
  FOE: [0.10, 0.05, 0.02, 0, 0], STORM: [0.06, 0.03, 0.01, 0, 0], FOG: [0.05, 0.02, 0.01, 0, 0],
  FOE_R: 4, FOG_AT: 0.4, THROW: 0.2, GAP: 6,
  // 耐走的種類
  KRUN: { donkey: 1.2, mule: 1.3, maoniu: 1.3 },
  // 喘了要歇多久回滿（分）
  REST: 60,
  // 親近：兩道門檻、每段的好處
  Q: [20, 60], QN: ['生分', '相熟', '同心'], QFALL: 0.04, QWH: 10, QBALK: [1, 0.6, 0.3],
  BRUSH: 2, BRUSH_M: 10, RIDE: 1,
  // 馬具
  G_FALL: 0.08, G_RUN: 1.3, G_CAP: 10,
  // 運費：西山四站之間、跨區
  HAUL: [8, 24],
  SIGHT: 3, FAR_M: 30, JUMP: 10
};
const XR_AN = ['腳力', '耐力', '膽子'], XR_AT = ['走得快不快', '連跑多久才喘', '遇敵、打雷、起霧穩不穩'];
// 脾氣：n 名字、d 一句話、fx 效果（提示用）；balk 鬧脾氣倍率、fall 摔馬、run 耐力倍率、feed 餵料多幾點、brush 刷毛多幾點、fee 草料錢倍率、chase 有敵人追時腳程、wh 口哨、stay 放著不會走回驛站、rain 下雨鬧脾氣、night 夜裡一步的時間
const XR_TEMP = {
  wen: { n: '溫馴', d: '往哪牽就往哪走。', fx: '少鬧脾氣，摔馬少 5%', balk: 0.5, fall: -0.05 },
  jiang: { n: '倔', d: '想停就停，走起來也不肯歇。', fx: '多鬧脾氣，耐力多兩成', balk: 1.5, run: 1.2 },
  tan: { n: '貪吃', d: '聞到好料就走不動。', fx: '餵好料親近多 2，寄放草料錢多一半', feed: 2, fee: 1.5 },
  hao: { n: '好勝', d: '後頭有誰追，就跑給誰看。', fx: '敵人追來時腳程快一成', chase: 1.1 },
  lan: { n: '懶', d: '能站著就不走。', fx: '耐力少兩成，放在野外不會自己走掉', run: 0.8, stay: 1 },
  nian: { n: '黏人', d: '一會兒沒看見你就伸長脖子找。', fx: '口哨多傳 10 格，刷毛親近多 1', wh: 10, brush: 1 },
  jing: { n: '愛乾淨', d: '下雨踩到泥，臉就垮了。', fx: '刷毛親近多 2，下雨天會鬧脾氣', brush: 2, rain: 0.02 },
  ye: { n: '夜遊', d: '天一黑，精神就來了。', fx: '夜裡走得快一成', night: 0.9 }
};
// 好料：用身上現成的食材拌；up 今天多一點的那一項（0 腳力、1 耐力、2 膽子）
const XR_FEED = {
  dou: { n: '炒黃豆', need: [['soybean', 2]], q: 3, up: 1 },
  luo: { n: '鹽拌蘿蔔', need: [['radish', 1], ['salt', 1]], q: 3, up: 2 },
  mi: { n: '蜜拌野莓', need: [['honey', 1], ['berry', 2]], q: 5, up: 0 }
};
// 馬具：n 名字、fx 效果、p 驛站賣價
const XR_GEAR = {
  an: { id: 'xr_an', n: '軟鞍', fx: '摔馬少 8%', p: 45 },
  ti: { id: 'xr_ti', n: '蹄鐵', fx: '連跑多三成', p: 30 },
  dai: { id: 'xr_dai', n: '鞍袋', fx: `負重 +${XR.G_CAP}`, p: 50 }
};
Object.assign(ITEMS, {
  xr_an: { n: '軟鞍', t: 'goods', v: 22, w: 3, ic: 'xr_an', desc: '塞了棉絮的鞍，坐得穩。裝在坐騎身上，摔馬少 8%。走到坐騎旁按 F 裝。' },
  xr_ti: { n: '蹄鐵', t: 'goods', v: 15, w: 2, ic: 'xr_ti', desc: '四片一副。釘在坐騎蹄上，連跑多三成才喘。走到坐騎旁按 F 裝。' },
  xr_dai: { n: '鞍袋', t: 'goods', v: 25, w: 2, ic: 'xr_dai', desc: `左右各一只的皮袋。掛在坐騎身上，騎著負重 +${XR.G_CAP}。走到坐騎旁按 F 裝。` }
});
{ const R0 = { grade: 'fan', items: null, lead: null, method: null, use: {}, src: { start: true } };
  CK.pi.recipes.push(Object.assign({ id: 'v_xr_an', name: '軟鞍', g: '鞍', ic: 'xr_an', main: 'hou', min: 3, minCount: 2, mats: { leather_t: 2 }, outItem: 'xr_an', eff: '裝在坐騎上・摔馬少 8%' }, R0),
    Object.assign({ id: 'v_xr_dai', name: '鞍袋', g: '袋', ic: 'xr_dai', main: 'hou', min: 3, minCount: 2, mats: { leather_t: 2 }, outItem: 'xr_dai', eff: `裝在坐騎上・負重 +${XR.G_CAP}` }, R0));
  CK.duan.recipes.push(Object.assign({ id: 'p_xr_ti', name: '蹄鐵', g: '蹄', ic: 'xr_ti', main: 'chen', min: 3, minCount: 2, mats: { ore_fe: 2 }, outItem: 'xr_ti', eff: '釘在坐騎蹄上・連跑多三成' }, R0)); }

/* ---------- 個體：擲、補擲 ---------- */
function xrRoll(seed, wild) {
  const r = (i) => strH(i + '|' + seed + '|') % 100, T = Object.keys(XR_TEMP);
  // 1–5 各一成、兩成二、三成六、兩成二、一成；野外抓的至少 2
  const a = [0, 1, 2].map(i => { const v = r(i), n = v < 10 ? 1 : v < 32 ? 2 : v < 68 ? 3 : v < 90 ? 4 : 5; return wild ? Math.max(2, n) : n; });
  return { a, t: T[strH('t|' + seed + '|') % T.length], q: 0, g: {} };
}
const xrNew = (k, n) => xrRoll([k, n, S.t, zqAll().length].join(), ZQ_KIND[k] && ZQ_KIND[k].r >= 0);
function xrFill() {
  if (!S) return; const M = S.mount, f = (o, i) => { if (!o.xr) o.xr = xrRoll([o.k || 'horse', o.n, i].join(), ZQ_KIND[o.k] && ZQ_KIND[o.k].r >= 0); };
  if (M && M.own) f(M, 'm'); if (S.zq && S.zq.herd) S.zq.herd.forEach(f);
}
{ const L0 = mapLoad; mapLoad = function () { const r = L0.apply(this, arguments); xrFill(); return r; }; }
const xrCur = () => (S && S.mount && S.mount.own ? S.mount.xr : null);
const xrT = (X) => XR_TEMP[X.t] || {};
// 第 i 項此刻是幾（今天吃的好料多一點，最多 5）
const xrA = (X, i) => Math.min(5, X.a[i] + (X.fd === day() && X.f && XR_FEED[X.f].up === i ? 1 : 0));
const xrStage = (X) => (X.q >= XR.Q[1] ? 2 : X.q >= XR.Q[0] ? 1 : 0);
const xrMax = (X) => Math.round(XR.RUN[xrA(X, 1) - 1] * (xrT(X).run || 1) * (XR.KRUN[zqCur()] || 1) * (X.g.ti ? XR.G_RUN : 1));
const xrChased = () => S.ents.some(e => !e.dead && e.k === 'mon' && e.aw && isHostile(e) && mdist(e, P) <= 8);

/* ---------- 數字：全部從 mtStat 出去 ---------- */
{ const F0 = mtStat; mtStat = function (n) {
  const v = F0(n), X = xrCur(); if (!X) return v; const T = xrT(X);
  if (n === 'time' || n === 'gap' || n === 'anim') {
    // 喘了就跟走路一樣
    if (X.w) return n === 'time' ? Math.max(v, 1) : n === 'gap' ? 118 : MOUNT.anim * 2;
    const m = v * XR.FOOT[xrA(X, 0) - 1] * (T.night && isNight() ? T.night : 1); return n === 'time' ? m : Math.round(m);
  }
  if (n === 'spd') return X.w ? 1 : v * XR.SPD[xrA(X, 0) - 1] * (T.chase && xrChased() ? T.chase : 1);
  if (n === 'fall') return v ? Math.max(0, v + XR.FALL[xrA(X, 2) - 1] + (T.fall || 0) - XR.QFALL * xrStage(X) - (X.g.an ? XR.G_FALL : 0)) : v;
  if (n === 'whistle') return v + XR.QWH * xrStage(X) + (T.wh || 0);
  return n === 'cap' && X.g.dai ? v + XR.G_CAP : v;
}; }

/* ---------- 耐力：連跑會喘，歇著就回來 ---------- */
function xrRest(X) {
  const idle = S.t - (X.rt || 0); if (idle < 5) return; X.rt = S.t;
  if (X.r) X.r = Math.max(0, X.r - idle * xrMax(X) / XR.REST); if (X.w && X.r <= xrMax(X) / 2) X.w = 0;
}
function xrRun(X, n) {
  const m = xrMax(X); X.r = Math.min(m, (X.r || 0) + n); X.rt = S.t; if (X.w || X.r < m) return;
  X.w = 1; UI.float(P.x, P.y, '喘', '#ffd27a'); log(`${S.mount.n}跑喘了，慢下來走。下馬歇半小時就好。`, 'bad'); UI.refresh();
}

/* ---------- 鬧脾氣：不肯走，偶爾把你顛下來 ---------- */
// 現在有什麼讓牠不安：回 [機率, 說的話]
function xrFear(X) {
  const i = xrA(X, 2) - 1, T = xrT(X), n = S.mount.n, L = [], wx = SHL_TIME.weatherHere(S.t);
  if (XR.FOE[i] && S.ents.some(e => !e.dead && e.k === 'mon' && e.aw && isHostile(e) && mdist(e, P) <= XR.FOE_R)) L.push([XR.FOE[i], `${n}聞到生人的味道，釘在原地不肯走。`]);
  if (XR.STORM[i] && wx === 'downpour') L.push([XR.STORM[i], `雷聲滾過來，${n}豎著耳朵不肯走。`]);
  if (XR.FOG[i] && xeDens() >= XR.FOG_AT) L.push([XR.FOG[i], `霧裡看不清路，${n}不敢往前。`]);
  if (T.rain && /rain|downpour/.test(wx)) L.push([T.rain, `${n}嫌地上都是泥，站著不走。`]);
  if (T.balk > 1) L.push([0.004, `${n}忽然不想走了。`]);
  if (!L.length) return null; const b = L.sort((p, q) => q[0] - p[0])[0];
  return [b[0] * (T.balk || 1) * XR.QBALK[xrStage(X)], b[1]];
}
let XR_LAST = 0;
function xrBalk(X) {
  if (XR_LAST > 0) { XR_LAST--; return false; }
  const f = xrFear(X); if (!f || rnd() >= (window.ACT_FAST ? window.XR_BALK || 0 : f[0])) return false;
  XR_LAST = XR.GAP; stopHold(); UI.stopAuto(); log(f[1], 'bad');
  const no = hasSk('qima_90') || xrStage(X) === 2, th = window.XR_THROW !== undefined ? !!window.XR_THROW : rnd() < XR.THROW;
  if (!no && th && mountOff(0, 1)) { UI.float(P.x, P.y, '顛下來了', '#ffb27a'); log(`${S.mount.n}一扭身，把你顛了下來。沒摔著。`, 'bad'); mountBeat(); return true; }
  UI.float(P.x, P.y, '不肯走', '#ffd27a'); mountBeat(); return true;
}

/* ---------- 騎術本事：從 3 條補到 8 條 ---------- */
skPk('qima', 10, 'qima_10', '俯身採', '採草、撿東西、撿柴不用下馬。挖礦還是要下來。');
skPk('qima', 35, 'qima_35', '穩蹄', '騎著時雨雪泥地不拖慢，冰上也不滑。');
skPk('qima', 45, 'qima_45', '老馬識途', '騎著時夜裡、霧裡多看 3 格；大霧天不會迷路。');
skPk('qima', 60, 'qima_60', '躍馬', '騎著朝矮柵、石頭衝過去就跳得過，對面要有空地。');
skPk('qima', 90, 'qima_90', '人馬一心', '坐騎停在隔壁那張圖，吹口哨也會來；鬧脾氣時不會顛你下來。');
// 俯身採：mount.js 的 actRing 問這一條
const xrStay = (label) => hasSk('qima_10') && /^(接著)?(採集|撿|撿柴)$/.test(label);
{ const W0 = wxPace; wxPace = function () { const v = W0.apply(this, arguments); return v < 1 && mountRiding() && hasSk('qima_35') ? 1 : v; }; }
const xrHome = () => mountRiding() && hasSk('qima_45');
{ const L0 = lightVal; lightVal = function () { const v = L0.apply(this, arguments); return xrHome() && outdoors() && nightAlpha() > 0.3 ? v + XR.SIGHT : v; }; }
{ const X0 = xeSight; xeSight = function () { return X0.apply(this, arguments) + (xrHome() ? XR.SIGHT : 0); }; }
{ const L0 = wxLost; wxLost = function () { if (!xrHome()) return L0.apply(this, arguments); wxS().lost = S.t; log(`霧裡分不清東西，${S.mount.n}自己認出了路。`, 'good'); }; }
// 躍馬：面前是矮柵或石頭，對面是騎得進去的空地
function xrLeap(dx, dy) {
  const x = P.x + dx, y = P.y + dy, a = x + dx, b = y + dy;
  return hasSk('qima_60') && inb(a, b) && [O.FENCE, O.XD_FENCE, O.ROCK].includes(OB[K(x, y)]) && !entAt(x, y) && passable(a, b) && !OB[K(a, b)] && !entAt(a, b) && !rideBlock(a, b);
}
{ const T0 = tryMove; tryMove = function (dx, dy, atk) {
  const X = mountRiding() && !S.over && !S.arrest && !atk ? xrCur() : null;
  if (!mountRiding() || S.over || S.arrest || atk) return T0.apply(this, arguments);
  if (X) xrRest(X);
  const x0 = P.x, y0 = P.y, m = mapId(), nx = x0 + dx, ny = y0 + dy, leap = inb(nx, ny) && xrLeap(dx, dy);
  if (X && (leap || (inb(nx, ny) && passable(nx, ny) && !entAt(nx, ny) && !rideBlock(nx, ny))) && xrBalk(X)) { P.face = [dx, dy]; if (dx) P.fx = dx; return false; }
  const s0 = SY_SLIDE; if (hasSk('qima_35')) SY_SLIDE = 1;
  if (leap) { P.x = nx; P.y = ny; }
  let r; try { r = T0.apply(this, arguments); } finally { SY_SLIDE = s0; }
  if (leap && P.x === nx && P.y === ny && mapId() === m) { P.x = x0; P.y = y0; return r; }
  if (leap) { UI.anim(P, x0, y0); UI.float(P.x, P.y, '躍', '#ffe27a'); }
  if (X && mountRiding() && mapId() === m && (P.x !== x0 || P.y !== y0)) xrRun(X, leap ? XR.JUMP : 1);
  return r;
}; }
// 人馬一心：坐騎在隔壁那張圖
function xrFar() {
  const M = S && S.mount; return !!(M && M.own && !M.ride && !M.lost && M.map !== mapId() && hasSk('qima_90') && outdoors() && !inTown(P.x, P.y) && (MAPS[mapId()].exits || []).some(e => e.to === M.map));
}
{ const K0 = mountKey; mountKey = function () {
  if (!S || !canAct() || mountRiding() || !xrFar()) return K0.apply(this, arguments);
  const M = S.mount, spot = mtFree(P.x, P.y); if (!spot) return say(P, '這裡太擠，牠站不下。');
  passTime(XR.FAR_M, {}); if (S.over) return;
  Object.assign(M, { map: mapId(), x: spot[0], y: spot[1], d: 3, tie: 0, since: S.t }); mountSync(); UI.float(P.x, P.y, '♪', '#ffe27a');
  log(`口哨一聲接一聲傳出去。過了半小時，${M.n}從遠處跑來了。`, 'good'); UI.refresh(); return true;
}; }

/* ---------- 照料與親近 ---------- */
RACES.baimin.m.mbond = 1.5; XI_ONE.mbond = 1; RACES.baimin.tip.splice(2, 0, '跟坐騎親近得快一半');
function xrBond(X, n) {
  const s = xrStage(X); X.q = Math.min(100, X.q + n * raceMod(P, 'mbond'));
  if (xrStage(X) > s) log(`${S.mount.n}跟你${XR.QN[xrStage(X)]}了：比較不會摔，口哨傳得更遠，也少鬧脾氣。`, 'good');
}
function xrBrush() {
  const M = mountHere(), X = xrCur(); if (!M || !X || M.lost || mtDist(M) !== 1 || X.bd === day()) return false;
  return actRing(XR.BRUSH_M, '刷毛', () => {
    X.bd = day(); passTime(XR.BRUSH_M, {}); UI.float(M.x, M.y, '♥', '#f08a9a'); log(`你把${M.n}從頭刷到尾，牠舒服得瞇起眼。`, 'good');
    xrBond(X, XR.BRUSH + (xrT(X).brush || 0)); UI.refresh(); return true;
  });
}
const xrCan = (f) => XR_FEED[f].need.every(([id, n]) => countItem(id) >= n);
function xrFeed(f) {
  const M = mountHere(), X = xrCur(), F = XR_FEED[f]; if (!M || !X || M.lost || mtDist(M) !== 1 || X.fd === day() || !xrCan(f)) return false;
  for (const [id, n] of F.need) takeItems(id, n);
  X.fd = day(); X.f = f; passTime(2, {}); UI.float(M.x, M.y, '♥', '#f08a9a'); log(`你餵${M.n}吃了${F.n}。今天${XR_AN[F.up]}多 1。`, 'good');
  xrBond(X, F.q + (xrT(X).feed || 0)); UI.refresh(); return true;
}
// 騎著趕一段路，一天多一點親近（ride.js 一段路叫一次 rdStep）
{ const J0 = jiaoStep; jiaoStep = function () { J0.apply(this, arguments); const X = mountRiding() && xrCur(); if (X && X.qd !== day() && X.r >= 60) { X.qd = day(); xrBond(X, XR.RIDE); } }; }
// 馬具：裝上、拆下
function xrGear(s) {
  const X = xrCur(), G = XR_GEAR[s]; if (!X || !G) return false;
  if (X.g[s]) { delete X.g[s]; addItem(G.id, 1); log(`你把${G.n}從${S.mount.n}身上拆了下來。`); } else { if (!countItem(G.id)) return false; takeItems(G.id, 1); X.g[s] = 1; log(`你給${S.mount.n}裝上${G.n}：${G.fx}。`, 'good'); }
  mountSync(); UI.refresh(); return true;
}
// 換了一匹，跑馬場算好的賠率要重算（boxi_race.js RCO）
{ let L = null; const S0 = mountSync; mountSync = function () { const r = S0.apply(this, arguments), X = xrCur(); if (X !== L) { L = X; RCO.clear(); } return r; }; }
// 懶的不會自己走回驛站
{ const D0 = mountDawn; mountDawn = function () { const X = xrCur(); return X && xrT(X).stay ? false : D0.apply(this, arguments); }; }

/* ---------- 看得到：坐騎的選單、名冊的卡 ---------- */
const xrLine = (X) => `${XR_AN.map((n, i) => `${n} ${xrA(X, i)}`).join('・')}。脾氣${xrT(X).n}：${xrT(X).d}跟你${XR.QN[xrStage(X)]}。`;
const xrTip = (X) => XR_AN.map((n, i) => `${n} ${xrA(X, i)}（${XR_AT[i]}）`).join('\n') + `\n${xrT(X).n}：${xrT(X).fx}\n跟你${XR.QN[xrStage(X)]}（${Math.floor(X.q)}／100）` + Object.keys(XR_GEAR).filter(s => X.g[s]).map(s => `\n${XR_GEAR[s].n}：${XR_GEAR[s].fx}`).join('');
// 名冊上的一排：三項能力、脾氣、親近幾顆心、裝了什麼
function xrMini(X) {
  if (!X) return ''; const st = xrStage(X);
  return `<span class="xrm">${['foot', 'lung', 'nerve'].map((k, i) => `<i><img src="${xrIcoURL(k)}" alt="${XR_AN[i]}">${xrA(X, i)}</i>`).join('')}</span>`
    + `<span class="xrm xrt"><b>${xrT(X).n}</b><i aria-label="${XR.QN[st]}">${[0, 1].map(i => `<img src="${xrIcoURL(i < st ? 'heart' : 'heart0')}" alt="">`).join('')}</i>${Object.keys(XR_GEAR).filter(s => X.g[s]).map(s => `<img src="${itemIconURL(XR_GEAR[s].id)}" alt="${XR_GEAR[s].n}">`).join('')}</span>`;
}
{ const U0 = ODEF[O.MT_HORSE].use; ODEF[O.MT_HORSE].use = function (x, y) {
  U0.call(this, x, y); const M = mountHere(), X = xrCur(); if (!HEAD || HEAD.kind !== 'obj' || !M || !X || M.lost) return;
  const sub = (title, text, opts) => headOpen({ kind: 'obj', at: [x, y], title, text, opts: opts.concat([{ label: '返回', fn: () => ODEF[O.MT_HORSE].use(x, y) }]) });
  HEAD.text += xrLine(X);
  HEAD.opts.splice(1, 0,
    { label: X.bd === day() ? '刷毛（今天刷過了）' : `刷毛・${XR.BRUSH_M} 分鐘`, dis: X.bd === day(), fn: () => xrBrush() },
    { label: X.fd === day() ? '餵好料（今天餵過了）' : '餵好料…', dis: X.fd === day(), fn: () => sub('餵好料', '一天餵一次。', Object.keys(XR_FEED).map(f => { const F = XR_FEED[f]; return { label: `${F.n}（${F.need.map(([id, n]) => `${ITEMS[id].n} ${countItem(id)}／${n}`).join('、')}）・今天${XR_AN[F.up]} +1`, dis: !xrCan(f), fn: () => xrFeed(f) }; })) },
    { label: '馬具…', fn: () => sub('馬具', '裝在牠身上，換一匹要拆下來。', Object.keys(XR_GEAR).map(s => { const G = XR_GEAR[s]; return { label: X.g[s] ? `拆下${G.n}` : `裝上${G.n}・${G.fx}${countItem(G.id) ? '' : '（身上沒有）'}`, dis: !X.g[s] && !countItem(G.id), fn: () => { xrGear(s); } }; })) });
  headRender();
}; }
// 騎馬標籤與說明
{ const S0 = stirTags; stirTags = function () { const X = mountRiding() && xrCur(); if (X) xrRest(X); const h = S0.apply(this, arguments); return X && X.w ? h.replace('>騎馬<', '>騎馬・喘<') : h; }; }
{ const T0 = TIPS.mount; TIPS.mount = function () {
  const r = T0.apply(this, arguments), X = xrCur(); if (!r || !X) return r;
  if (mtStat('time') !== 0.5) r.now = r.now.replace('每走一步花的時間減半', `每走一步花 ${Math.round(mtStat('time') * 100) / 100} 分鐘`);
  r.now = r.now.replace(/×[\d.]+/, `×${Math.round(mtStat('spd') * 100) / 100}`) + `\n${xrLine(X)}\n${X.w ? '現在喘著，跟走路一樣快。下馬歇一會就好。' : `還能連跑約 ${Math.max(0, Math.round(xrMax(X) - (X.r || 0)))} 步。`}`; return r;
}; }

/* ---------- 三座新驛站：鎮北、鎮東、鎮南的西門外 ----------
 * COACH_STOPS 多三筆只給驛站用（cart 是量距離的中心）；乘黃車還是原本四站，不進 COACH_ORDER。 */
const XR_STN = { bei: ['zhenbei', 17, 25, '鎮北驛站', '鎮北城', O.XR_STB_B], dong: ['zhendong', 21, 26, '鎮東驛站', '鎮東城', O.XR_STB_D], nan: ['zhennan', 17, 25, '鎮南驛站', '鎮南城', O.XR_STB_N] };
for (const s in XR_STN) {
  const [map, x, y, n, town, so] = XR_STN[s], row = (a, b, f) => Array.from({ length: b - a + 1 }, (_, i) => f(a + i));
  COACH_STOPS[s] = { map, n, town, ic: 'n_town', cart: [x + 5, y + 5], drv: [x + 6, y + 5], arr: [x + 5, y + 6] };
  STN[s] = { rect: [x + 1, y + 1, x + 10, y + 6], stable: [x + 6, y + 3], so, fo: s === 'nan' ? O.XD_FENCE : O.FENCE, hay: [[x + 10, y + 2]], trough: [[x + 10, y + 3]], flag: [x + 1, y + 6], lamp: [x + 10, y + 5],
    hitch: row(x + 1, x + 4, i => [i, y + 2]), park: row(x + 1, x + 4, i => [i, y + 3]), fence: [...row(x, x + 11, i => [i, y]), ...row(y + 1, y + 5, i => [x, i]), ...row(y + 1, y + 5, i => [x + 11, i])] };
  MAPS[map].marks.push([n, x + 5, y]);
}
{ const XR_LAY = {
    // 院子的地、接到大路的一段、各地的擺設（炭盆與雪堆；石燈；竹簍與銅燈）
    bei: { g: () => G.ZB_YARD, to: [22, 32, 23, 33], put: [[21, 30, O.XC_CHAR]], wide: [[18, 26, O.XC_SNOW, 0]] },
    dong: { g: () => GR[K(26, 36)], to: [26, 33, 27, 34], put: [[25, 31, O.XR_BASKET, 0], [22, 27, O.XR_BASKET, 1]], wide: [] },
    nan: { g: () => GR[K(22, 34)], to: [22, 32, 23, 32], put: [[21, 30, O.XR_BASKET, 2], [18, 26, O.XR_BASKET, 0]], wide: [] }
  };
  for (const s in XR_STN) { const M = MAPS[XR_STN[s][0]], B0 = M.build; M.build = function () {
    const r = B0.apply(this, arguments), L = XR_LAY[s], R = STN[s].rect, g = L.g(), one = (x, y, o, v) => { const k = K(x, y); OB[k] = o; if (v === undefined) delete OVAR[k]; else OVAR[k] = v; };
    const fill = ([x0, y0, x1, y1]) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const k = K(x, y); OB[k] = 0; delete OVAR[k]; delete NODE_AT[k]; GR[k] = g; } };
    fill([R[0] - 1, R[1] - 1, R[2] + 1, R[3]]); fill(L.to); stationPlace(XR_STN[s][0]);
    for (const [x, y, o, v] of L.put) one(x, y, o, v); for (const [x, y, o, v] of L.wide) { one(x, y, o, v); one(x + 1, y, O.WIDE); }
    for (let y = R[1]; y <= R[3]; y++) for (let x = R[0]; x <= R[2]; x++) { const o = OB[K(x, y)]; if (o && ODEF[o].l) LIGHTS.push({ x, y, r: ODEF[o].l, o: 0 }); }   // o 0：驛站的燈整夜點著（amb_town.js 會把街燈一盞盞熄掉）
    return r;
  }; }
}
// 指路牌、告示添一行
{ const add = (map, x, y, t) => { const M = MAPS[map], B0 = M.build; M.build = function () { const r = B0.apply(this, arguments), k = K(x, y); if (SIGNS[k]) SIGNS[k] = SIGNS[k].replace('\n——', `\n${t}\n——`); return r; }; };
  add('zhenbei', 4, 33, '城西門外路北是驛站，換馬、寄馬。'); add('zhennan', 48, 25, '西門外路北是驛站，換馬、寄馬。');
  // 鎮東的木牌不走 SIGNS（map_zhendong.js ZD_BOARD_T），蓋圖時才寫進去
  { const M = MAPS.zhendong, B0 = M.build; M.build = function () { const r = B0.apply(this, arguments); for (const k in ZD_BOARD_T) if (/^「(鎮東城|東山驛)」/.test(ZD_BOARD_T[k]) && !ZD_BOARD_T[k].includes('鎮東驛站')) ZD_BOARD_T[k] = ZD_BOARD_T[k].replace('\n——', '\n鎮東驛站在城西門外路北，換馬、寄馬。\n——'); return r; }; }
  { const U0 = ODEF[O.ZB_BOARD].use; ODEF[O.ZB_BOARD].use = function (x, y) { if (mapId() === 'zhenbei' && x === 28 && y === 33) return UI.info('告示', '「鎮北驛站」往西幾步就到。換馬、寄馬、領馬都找驛丞。\n城裡不許騎馬，宵禁後不開城門，驛站照開。'); return U0.apply(this, arguments); }; } }

/* ---------- 三位驛丞 ---------- */
{ const L = (a, lines, warm) => ({ look: Object.assign({ head: 'hat', hat: '#e0b040', body: 'tunic', pants: '#3a3540' }, a), lines, warm });
  const W = {
    bei: ['賀老鬃', 'm', L({ head: 'furcap', hat: '#c8a050', hair: '#c8c4bc', body: 'furcoat', cloth: '#a87a2a', trim: '#e8dcc0', skin: 2, wrinkle: 1, beardStyle: 'full' },
      ['馬廄我親手搭的，雪再大也壓不垮。', '耳朵凍紅的先牽進來，烤一烤再上路。', '單狐來的旄牛最省心，站著都能睡。', '城裡宵禁我不管。馬半夜到，我半夜開門。', '寄在別站的？付了運費，我叫人給你牽來。'], ['火邊那張凳子是留給你的。', '你那匹見了我就蹭，八成是記得我的鹽。'])],
    dong: ['柳青梳', 'f', L({ head: 'bun', hair: '#2a2622', cloth: '#b08a38', fem: 1, hand: 'basket', skin: 1 },
      ['先刷毛再餵料，順序錯了牠會記仇。', '梅雨天蹄子要天天擦，不然會爛。', '東山驛賣茶，我這裡管馬，別走錯了。', '白的那把梳子梳鬃，黑的梳尾巴。', '別站寄的也能領，運費照算。'], ['來，幫我扶著桶。牠喜歡你。', '我認得出每一匹的腳步聲，也認得你的。']),],
    nan: ['竺高腳', 'm', L({ hair: '#1e1614', cloth: '#c88a2a', skin: 3, build: 'tall', beardStyle: 'goatee' },
      ['馬廄架高三尺，底下過風，蟲子爬不上來。', '天熱，水槽一天要換四回。', '芭蕉皮別亂丟，上回滑了我一跤。', '夜市吵，馬睡不著，我就唱歌給牠們聽。', '要換一匹？上來挑，樓梯踩穩。'], ['來得正好，剛切了瓜，你一片馬一片。', '你走以後，你那匹老往西邊看。'])]
  };
  for (const s in W) { const [n, sex, o] = W[s], c = COACH_STOPS[s], id = 'coach_' + s;
    DEF[id] = Object.assign({ id, n, role: '驛丞', job: 'drifter', sex, temper: 'frank', lvl: 4, per: 4, pos: c.drv, sched: [[0, c.drv[0], c.drv[1], 0]], coach: s, map: c.map, lookAsIs: 1 }, o); AFF_GIFT[id] = GIFT_JOB.drifter; }
  Object.assign(LN_NP, lnBook({
    coach_bei: { 'wx.snow': '下雪好，雪地軟，不傷蹄。', 'wx.fog': '霧裡別催牠，牠看得比你清楚。', winter: '冬天草料貴，我可沒漲價。', night: '這麼晚？馬先牽進來，人等一下。', dawn: '天亮了，先砸開水槽的冰。', dusk: '要走趁現在，天黑前到得了單狐。' },
    coach_dong: { 'wx.rain': '下雨了，蹄縫的泥記得摳乾淨。', 'wx.fog': '霧重，領頭的繫個鈴再走。', summer: '夏天蚊子多，尾巴都甩累了。', night: '噓，剛睡著兩匹。', dawn: '早，第一桶水剛提上來。', dusk: '收了刷子，今天梳了九匹。' },
    coach_nan: { 'wx.rain': '雨打在葉子棚上，馬聽了就想睡。', 'wx.fog': '霧裡聽得見蹄聲，看不見馬。', summer: '日頭毒，中午別騎，等涼一點。', night: '夜市散了我才睡，你慢慢挑。', dawn: '早起涼快，要趕路就這時候。', dusk: '日頭下去了，馬也肯動了。' }
  })); }
{ const C0 = coachSync; coachSync = function () {
  C0.apply(this, arguments);
  for (const s in XR_STN) { const c = COACH_STOPS[s], id = 'coach_' + s; if (c.map !== mapId() || S.ents.some(e => e.def === id)) continue; const e = mkNpc(DEF[id]); refreshBag(e); placeNear(e, c.drv[0], c.drv[1]); S.ents.push(e); }
}; }
// 舊存檔：站在新柵欄、馬廄裡的人與掉在那裡的東西挪到院子口
{ const L0 = mapLoad; mapLoad = function () {
  const r = L0.apply(this, arguments), s = S && Object.keys(XR_STN).find(q => XR_STN[q][0] === mapId()); if (!s) return r;
  const [x0, y0, x1, y1] = STN[s].rect, a = COACH_STOPS[s].arr, bad = (o) => o.x >= x0 - 1 && o.x <= x1 + 1 && o.y >= y0 - 1 && o.y <= y1 && OB[K(o.x, o.y)] !== O.MT_HORSE && !passable(o.x, o.y);
  for (const e of [P, ...S.ents]) if (!e.dead && bad(e)) placeNear(e, a[0], a[1]);
  for (const g of S.gitems) if (bad(g)) { g.x = a[0]; g.y = a[1]; }
  return r;
}; }
// 走失的坐騎回最近的一站：外區改回自己那一區
{ const H0 = mtHome, T = { zhenbei: 'bei', danhu: 'bei', hanyuan: 'bei', zhendong: 'dong', fusang: 'dong', miaoqun: 'dong', zhennan: 'nan', yanzhou: 'nan', zhaoyao: 'nan', qingqiu: 'nan', ganyuan: 'nan', kunlun: 'zx', sanwei: 'zx' };
  mtHome = (map, x) => T[map] || H0(map, x); }

/* ---------- 寄放、跨站領 ---------- */
const xrHaulFee = (a, b) => (a === b ? 0 : XR_STN[a] || XR_STN[b] ? XR.HAUL[1] : XR.HAUL[0]);
// 寄在別站的那一匹：付運費運來，直接換上
function xrHaul(i, s) {
  const h = zqS().herd[i]; if (!h) return ''; const fee = xrHaulFee(h.at, s);
  if (!zqAtStn(s)) return `先把${S.mount.n}牽到這一站，才換得了。`;
  if (P.gold < fee + zqFee(h)) return '銀兩不夠。';
  P.gold -= fee; h.at = s; return `運費 ${fee} 兩。` + zqSwap(i, s);
}
// 現在這一匹寄在這一站，空手離開
function xrPark(s) {
  const M = S.mount; if (!M || !M.own || !zqAtStn(s)) return '';
  if (mountRiding()) mountOff(1, 1);
  zqS().herd.push({ k: M.k || 'horse', n: M.n, at: s, d: day(), xr: M.xr }); S.mount = { own: 0 }; mountSync(); UI.refresh();
  return `${M.n}寄在這裡了。哪一站都領得到。`;
}
// 現在這一匹丟在別處：付運費叫人牽來
const xrCallFee = (s) => { const M = S.mount; return Math.max(XR.HAUL[0], xrHaulFee(M.lost || mtHome(M.map, M.x), s)); };
function xrCall(s) {
  const M = S.mount; if (!M || !M.own || M.ride || zqAtStn(s)) return ''; const fee = xrCallFee(s), p = stnPark(s);
  if (P.gold < fee) return '銀兩不夠。'; P.gold -= fee;
  Object.assign(M, { map: COACH_STOPS[s].map, x: p[0], y: p[1], d: 3, tie: 1, lost: null, since: S.t }); mountSync(); UI.refresh(); return `運費 ${fee} 兩。驛卒把${M.n}牽來了，拴在樁上。`;
}
function xrBuyGear(s) {
  const G = XR_GEAR[s]; if (!G) return ''; if (P.gold < G.p) return '銀兩不夠。';
  P.gold -= G.p; addItem(G.id, 1); UI.refresh(); return `你買了${G.n}。走到坐騎旁按 F，選「馬具」裝上。`;
}
const xrGearCards = () => Object.keys(XR_GEAR).map(s => { const G = XR_GEAR[s]; return `<button class="cg" type="button" data-act="xrg" data-arg="${s}" title="${esc(ITEMS[G.id].desc)}"><img src="${itemIconURL(G.id)}" alt=""><b>${G.n}</b><small>${G.fx}</small><em>${G.p} 兩</em></button>`; }).join('');

/* ---------- 說明：跟「馬與驛站」分開一頁（併在一起太長要捲） ---------- */
HELP_CAT['照料坐騎'] = 4; HELP_GROUP[6].splice(HELP_GROUP[6].indexOf('馬與驛站') + 1, 0, '照料坐騎'); HELP_LEAD['照料坐騎'] = '坐騎各有脾氣：看牠哪樣好、怎麼照料、裝什麼馬具，騎起來就不一樣。';
{ const H0 = helpPages; helpPages = function () {
  const p = H0.apply(this, arguments); p.push(['照料坐騎', kv([
    ['外區驛站', `鎮北、鎮東、鎮南的西門外各一座，只管坐騎，不跑乘黃車。七座都能買、寄、領、換；寄在別站的付運費就領得到：西山四站之間 ${XR.HAUL[0]} 兩，跨區 ${XR.HAUL[1]} 兩`],
    ['每匹不一樣', '腳力管快慢，耐力管連跑多久才喘，膽子管遇敵、打雷、起霧穩不穩，各 1 到 5；另有一個脾氣。驛丞那裡與「夥伴」頁看得到'],
    ['喘了', `喘了就跟走路一樣快；歇 ${XR.REST / 2} 分鐘緩過來，歇 ${XR.REST} 分鐘全好`],
    ['照料', '走到坐騎旁按 F：刷毛、餵好料，一天各一次。相熟、同心以後少摔、少鬧脾氣，口哨傳得更遠'],
    ['馬具', Object.values(XR_GEAR).map(G => `${G.n}：${G.fx}`).join('；') + '。驛站買，或找皮匠、鐵匠的配方自己做'],
    ['鬧脾氣', '膽子小的遇敵、打雷、起霧時會不肯走，偶爾把你顛下來，不會受傷']])]);
  return p;
}; }
document.head.insertAdjacentHTML('beforeend', `<style>
.xrm { display: flex; align-items: center; justify-content: center; gap: 6px; font-size: 12px; color: var(--paper); } .xrm i { display: inline-flex; align-items: center; gap: 1px; font-style: normal; }
.cg .xrm img, .xrm img { width: 12px; height: 12px; image-rendering: pixelated; } .cg .xrm b, .xrm b { font: 12px var(--f-ui); color: #f2d27a; } .symc .xrm { justify-content: flex-start; }
</style>`);
