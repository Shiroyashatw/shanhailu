'use strict';
/* V2-D2 跟著你的人與寵物怎麼打架、怎麼站。window.WE_OFF = 1 回到原樣。字首 wePal、wePet（we 開頭的其他名字是 skx_we.js 的）。
 * 三種人：同行夥伴（buddy.js，照 WE_ROLE 分前排、後排、貼身）；幫手（傭兵、兵、阿福、屍傀…）只打衝著你來的；要你護送的、孩子、牲口有怪就躲。
 * 亮著的元素招、快炸的火藥桶在 WE_HOT：每個人動之前重收一次；燒著的格子在 elem.js passable 當牆。
 * 存檔：不新增欄位給一般人；S.yf.cur 多 wcd 本事還要等幾手、wl 這一場說過話了、wd 今天說了幾句、wt 這一場打了幾手，同行的人多 wlow 1 退下來喘口氣中。 */
const WE_PAL = {
  // 看得到幾格內的怪算打鬥；前排還沒開打時離你最遠幾格（bold 多一格）；後排跟怪的距離；前排擋著等幾手，怪不過來就自己上
  SEE: 7, LEAD: 2, BACK: [3, 4], HOLD: 3,
  // 治傷：血低於幾成就出手；喘口氣：退到血低於 YF_N.LOW，回到 UP 才再上，每手回最大生命的 REST
  HEAL: .6, UP: .5, REST: .02,
  // 後排的本事、治傷各隔幾手再來一次
  CD: 4, HCD: 4,
  // 打起來的短話一天最多幾句
  SAY: 3
};
// 站位、性情（bold 先上、wait 等你出手才上、guard 先打正在打你的）、開打的一句
const WE_ROLE = {
  np_shigan: ['front', 'bold', '我來。'], kl_cook: ['front', 'guard', '站我後面。'], ds_sweeper: ['front', 'wait', '……該掃了。'],
  yzu_elder: ['back', 'bold', '讓開，燙。'], qg_pilot: ['back', 'bold', '看我的釘子！'], qq2_inn: ['back', 'wait', '不急呢，先看看。'], hyn_hunter: ['back', 'wait', '等。看風。'], hs2_yu: ['back', 'guard', '……別碰他。'],
  ss3_doc: ['close', 'guard', '乖，別逞強。'], np_ge: ['close', 'guard', '離他遠點。'], xb_f2: ['close', 'guard', '有我在。'], xk_chief: ['close', 'wait', '慢著，別急。']
};
const WE_MOOD = { hot: 'bold', frank: 'bold', timid: 'wait', mild: 'wait', stingy: 'wait', muddle: 'wait', alert: 'guard', quiet: 'guard' };
const wePalMood = (e) => (e.yf ? WE_ROLE[e.def][1] : e.def === 'yzh_hire' ? 'bold' : WE_MOOD[DEF[e.def].temper] || 'bold');
// 要你護送的：受傷的兵、撿骨人、抬神像的兵、路上遇到的藥農與押送的逃兵、關外的難民（evt_tide.js 自己走）、牽著的牲口
const wePalSoft = (e) => !!(e.fqq || e.dpk || e.s3Lead || e.ev || e.ev2 || e.def === 'zd_bearer');
// 被堵住也不還手的：本來就說好不打架的、牲口
const wePalMeek = (e) => !!(e.dpk || e.s3Lead || e.ev2 || childIs(e));
const WE_HOT = new Set();
function wePalHots() { WE_HOT.clear(); for (const k of XN_HOT) WE_HOT.add(k); for (const o of S.ents) if (o.xnC && xnOn(o)) for (const k of o.xnC) WE_HOT.add(k); }
const wePalHot = (x, y) => { const k = K(x, y); return WE_HOT.has(k) || (elCell(k) || {}).f === 'fire'; };

/* ---------- 打誰 ---------- */
// 醒著衝你來的；可馴的、擂台上的不插手；獵物除非已經頂到你身上
const wePalFoes = (e, R) => S.ents.filter(o => o !== e && !o.dead && (mdist(o, P) <= R || mdist(o, e) <= 1) && (o.k === 'mon'
  ? o.aw && !o.ret && !o.zq && !o.tnMe && !o.pitMe && o.pitB === undefined && (!FOE[o.mon].prey || mdist(o, P) <= 1)
  : !e.yf && isHostile(o))).sort((a, b) => mdist(a, e) - mdist(b, e));
// 動上手了：有人挨打、貼上來、或正瞄準唸咒
const wePalOn = (e, L) => L.some(o => o.charged === 'spell' || o.hp < o.mhp || mdist(o, P) <= 1 || mdist(o, e) <= 1);
function wePalPick(e, L) { const m = wePalMood(e); if (m === 'wait' && !wePalOn(e, L)) return null; return (m === 'guard' && L.find(o => mdist(o, P) <= 1)) || L[0]; }

/* ---------- 走 ---------- */
// 門口、樓梯口、出口邊、一格寬的窄道：不站在那裡擋你
function wePalGate(x, y) {
  if (OB[K(x, y)] === O.DOOR) return true; const w = DIRS.map(([a, b]) => { const o = inb(x + a, y + b) ? OB[K(x + a, y + b)] : 0; return o === O.DOOR || XN_STAIR.has(o) ? 2 : passable(x + a, y + b) ? 0 : 1; });
  return w.includes(2) || (DIRS.length === 4 && [0, 1, 2, 3].some(i => w[i] && DIRS.some((d, j) => w[j] && d[0] === -DIRS[i][0] && d[1] === -DIRS[i][1])));
}
const wePalFree = (e, x, y) => inb(x, y) && (x === e.x && y === e.y || (passable(x, y, e) && !entAt(x, y))) && !(x === P.x && y === P.y) && !wePalHot(x, y);
// 走一步；下一格亮著招就先不踩上去（一兩手就過了，不必繞）
function wePalGo(e, x, y) {
  if (WE_HOT.size) {
    const tk = K(x, y); if (!e._path || e._pt !== tk || !e._path.length) { e._path = findPath(e, e.x, e.y, x, y, 3000); e._pt = tk; }
    if (e._path && e._path.length && WE_HOT.has(e._path[e._path.length - 1])) return false;
  }
  return stepTo(e, x, y);
}
// 腳下燒著、亮著招：先走開。四面都是就往你這邊衝
function wePalOut(e) {
  if (!wePalHot(e.x, e.y)) return false; const c = DIRS.map(([a, b]) => ({ x: e.x + a, y: e.y + b })).filter(q => inb(q.x, q.y) && passable(q.x, q.y) && !entAt(q.x, q.y) && !(q.x === P.x && q.y === P.y));
  const b = c.sort((p, q) => wePalHot(p.x, p.y) - wePalHot(q.x, q.y) || mdist(p, P) - mdist(q, P))[0]; if (!b) return false; moveEnt(e, b.x, b.y); e._path = null; return true;
}
// 身邊四格（連站著不動）裡分數最低的
function wePalStep(e, cost) {
  let b = null, v = cost(e) - .3; for (const [a, c] of DIRS) { const q = { x: e.x + a, y: e.y + c }; if (!wePalFree(e, q.x, q.y)) continue; const n = cost(q); if (n < v) { v = n; b = q; } }
  if (!b) return false; moveEnt(e, b.x, b.y); e._path = null; return true;
}
// 你背對怪的那一格（周圍八格裡離怪最遠的）
function wePalLee(ok, L, at) {
  let b = null, v = -1e9; const far = (q, o) => Math.hypot(q.x - o.x, q.y - o.y);
  for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) {
    const q = { x: P.x + x, y: P.y + y }; if (!(x || y) || !ok(q.x, q.y)) continue; const ds = L.map(o => far(q, o));
    const n = Math.min(...ds) * 2 + ds.reduce((a, c) => a + c, 0) / ds.length - (Math.abs(x) + Math.abs(y) - 1) - mdist(q, at) * .2 - (wePalGate(q.x, q.y) ? 1 : 0); if (n > v) { v = n; b = q; }
  }
  return b;
}
function wePalHide(e, L) {
  if (childIs(e)) { if (mdist(e, L[0]) < 7) wePalStep(e, q => -Math.min(...L.map(o => mdist(q, o))) + Math.max(0, mdist(q, P) - 8) * 3); return; }
  const q = wePalLee((x, y) => wePalFree(e, x, y), L, e), go = q && (q.x !== e.x || q.y !== e.y) && wePalGo(e, q.x, q.y);
  if (!go && mdist(e, L[0]) <= 1 && !wePalMeek(e)) attack(e, L[0]);
}
// 沒事的時候：跟上你；站到的地方擋路就挪一格
function wePalTail(e, d) {
  if (mdist(e, P) > d) return wePalGo(e, P.x, P.y);
  // 你和他都沒動過就不必再看一次
  const at = K(e.x, e.y) * MW * MH + K(P.x, P.y); if (e._wg === at) return; e._wg = at;
  if (wePalGate(e.x, e.y)) wePalStep(e, q => (wePalGate(q.x, q.y) ? 5 : 0) + Math.max(0, mdist(q, P) - Math.max(1, d)) * 9);
}

/* ---------- 幫手與護送的人 ---------- */
{ const F0 = followTurn; followTurn = function (e) {
  if (window.WE_OFF || P._away || (e.mercUntil && S.t >= e.mercUntil)) return F0.apply(this, arguments);
  wePalHots(); if (e.yf && S.yf.cur && S.yf.cur.ord === 'stay' ? 0 : wePalOut(e)) return;
  if (e.yf) return F0.apply(this, arguments);
  const soft = wePalSoft(e) || childIs(e), L = wePalFoes(e, soft ? WE_PAL.SEE : 6);
  if (!L.length) return wePalTail(e, e.dpk || e.s3Lead ? 1 : 2);
  if (soft) return wePalHide(e, L);
  const t = wePalPick(e, L); if (!t) return wePalTail(e, 2);
  if (mdist(e, t) === 1) attack(e, t); else if (!wePalGo(e, t.x, t.y) && mdist(e, L[0]) === 1) attack(e, L[0]);
}; }
// 關外的難民走自己的一套（evt_tide.js），有怪才躲
{ const N0 = npcTurn; npcTurn = function (e) {
  if (e.follow && e.ev2 && !window.WE_OFF && !e.dead && !P._away && !e.el && mdist(e, P) <= WE_PAL.SEE) { wePalHots(); const L = wePalFoes(e, WE_PAL.SEE); if (L.length) return wePalHide(e, L); }
  return N0.apply(this, arguments);
}; }

/* ---------- 同行夥伴 ---------- */
function wePalHeal(e, c) {
  if (YF_WHO[e.def].sk[1] !== 'heal' || c.wcd > 0) return false; const [t, , r, v] = YF_WHO[e.def].sk;
  const pl = P.hp < maxHp() * WE_PAL.HEAL && mdist(e, P) <= r, o = pl ? P : S.ents.find(o => o !== e && o.follow && !o.dead && o.hp < o.mhp * WE_PAL.HEAL && mdist(e, o) <= r); if (!o) return false;
  const m = pl ? maxHp() : o.mhp, n = Math.min(m - o.hp, Math.max(1, Math.round(m * v))); o.hp += n; UI.float(o.x, o.y, '+' + n, '#9ad06a');
  c.wcd = WE_PAL.HCD; c.sk = 1; log(pl ? `${eName(e)}${t}。` : `${eName(e)}替${eName(o)}按住了傷口。`, 'good'); return true;
}
// 後排：本事隔幾手可以再來（第一次照 yfSkill 說一聲，後面只飛過去）
function wePalShot(e, o, c) {
  const [, k, r, v] = YF_WHO[e.def].sk; if (c.wcd > 0 || k !== 'hit') return false;
  if (!c.sk) { if (!yfSkill(e, o, c)) return false; } else { if (mdist(e, o) > r || !los(e.x, e.y, o.x, o.y)) return false; yfHit(e, o, v); }
  if (mdist(e, o) > 1) { if (EX_FX.length > 30) EX_FX.shift(); EX_FX.push({ x0: e.x, y0: e.y, x: o.x, y: o.y, k: 'fly', c: e.def === 'yzu_elder' || e.def === 'qq2_inn' ? '#ff9a4a' : '#e8e0c8', t0: performance.now() }); }
  c.wcd = WE_PAL.CD; return true;
}
function wePalSay(e, c) {
  if (c.wl) return; c.wl = 1; if (window.CHAT_OFF) return; if (!c.wd || c.wd[0] !== day()) c.wd = [day(), 0];
  if (c.wd[1]++ < WE_PAL.SAY) yfSay(e, WE_ROLE[e.def][2]);
}
{ const T0 = yfTurn; yfTurn = function (e) {
  const c = S.yf.cur; if (window.WE_OFF || !c || P._away || !WE_ROLE[e.def]) return T0.apply(this, arguments);
  const L = wePalFoes(e, YF_N.R), [role] = WE_ROLE[e.def], ord = c.ord; if (c.wcd > 0) c.wcd--;
  if (!L.length) { c.wt = 0; if (e.hp < e.mhp) e.hp++; if ((c.sk || c.wl) && (c.calm = (c.calm || 0) + 1) > 10) c.sk = c.wl = c.wcd = 0; if (e.hp >= e.mhp * WE_PAL.UP) e.wlow = 0; }
  if (ord === 'stay') return;
  if (!L.length) return wePalWalk(e, ord);
  c.calm = 0; c.wt = (c.wt || 0) + 1; wePalSay(e, c); const near = L[0], d = mdist(e, near);
  if (e.hp < e.mhp * YF_N.LOW) e.wlow = 1; else if (e.hp >= e.mhp * WE_PAL.UP) e.wlow = 0;
  if (wePalHeal(e, c)) return;
  // 退下來喘口氣：離怪四格、別離你太遠；沒被貼著才回得了血
  if (e.wlow) { if (d > 1) e.hp = Math.min(e.mhp, e.hp + Math.max(1, Math.round(e.mhp * WE_PAL.REST))); if (d >= WE_PAL.BACK[1]) return; if (!wePalStep(e, q => wePalBackCost(q, L, [4, 6])) && d === 1) attack(e, near); return; }
  const t = wePalPick(e, L);
  if (ord === 'guard') {   // 守：貼到你身上的才打
    const g = L.find(o => mdist(o, P) <= 1) || (d === 1 && near);
    if (g) { if (yfSkill(e, g, c)) return; if (mdist(e, g) === 1) { attack(e, g); return; } if (role !== 'back') { wePalGo(e, g.x, g.y); return; } }
    return wePalWalk(e, ord);
  }
  if (role === 'back') {
    if (t && wePalShot(e, t, c)) return;
    if (!wePalStep(e, q => wePalBackCost(q, L, WE_PAL.BACK)) && d === 1) attack(e, near); return;
  }
  if (t && YF_WHO[e.def].sk[1] !== 'heal' && yfSkill(e, t, c)) return;
  if (role === 'front') {
    if (t && mdist(e, t) === 1) { attack(e, t); return; } if (d === 1) { attack(e, near); return; }
    // 你和怪中間、挨著你的那一格
    if (!t || (!wePalOn(e, L) && c.wt <= WE_PAL.HOLD && mdist(t, P) > WE_PAL.LEAD + (wePalMood(e) === 'bold' ? 2 : 1))) {
      const o = t || near, ax = Math.abs(o.x - P.x) >= Math.abs(o.y - P.y), x = P.x + (ax ? Math.sign(o.x - P.x) : 0), y = P.y + (ax ? 0 : Math.sign(o.y - P.y));
      if (e.x === x && e.y === y) return; if (wePalFree(e, x, y)) { wePalGo(e, x, y); return; } return wePalWalk(e, 'guard');
    }
    wePalGo(e, t.x, t.y); return;
  }
  // 貼身：貼到你或他身上的才打；治傷的不離開你背後
  const g = L.find(o => mdist(o, e) === 1 && mdist(o, P) <= 1) || (d === 1 && near), q = L.find(o => mdist(o, P) <= 1); if (g) { attack(e, g); return; }
  if (YF_WHO[e.def].sk[1] === 'heal') return wePalHide(e, L);
  if (q && t && mdist(e, q) <= 3) { wePalGo(e, q.x, q.y); return; }
  wePalWalk(e, 'guard');
}; }
// 離怪 [近, 遠] 格、別離你超過四格、你在中間、看得到、不擋路
function wePalBackCost(q, L, [a, b]) {
  const o = L.reduce((m, x) => (mdist(q, x) < mdist(q, m) ? x : m)), d = mdist(q, o), p = mdist(q, P);
  return (d < a ? (a - d) * 4 : d > b ? (d - b) * 1.5 : 0) + Math.max(0, p - 4) * 3 + (d < mdist(P, o) ? 2 : 0) + (los(q.x, q.y, o.x, o.y) ? 0 : 1) + (wePalGate(q.x, q.y) ? 1.5 : 0);
}
// 跟著走（buddy.js 原本的尾巴）：走丟了回到你旁邊
function wePalWalk(e, ord) {
  const d = ord === 'guard' ? 1 : 2, far = mdist(e, P); if (far <= d) { e._yn = 0; wePalTail(e, d); return; }
  const ok = wePalGo(e, P.x, P.y); e._yn = far > 6 || ok === false ? (e._yn || 0) + 1 : 0; if (e._yn > 6 || far > 14) { yfNear(e); e._yn = 0; }
}

/* ---------- 寵物：純動作，不加傷害 ---------- */
// bite 護主的繞到敵人另一側、hide 膽小的退到你身後兩格、warn 示警的朝那邊豎毛叫一聲、cling 黏人的貼著你。照小毛病與詞綴，都沒有就照代號
function wePetWay(f) {
  const has = (...a) => a.some(k => k === f.bad || (f.af || []).includes(k));
  return has('dan') ? 'hide' : has('hu') ? 'bite' : has('jiao', 'jing', 'ling', 'xm_jing', 'xiu') ? 'warn' : has('nian', 'an', 'nuan') ? 'cling' : ['hide', 'warn', 'cling'][strH(f.id) % 3];
}
// 這一場叫過了的那一隻、叫的時刻、正豎著毛的時刻
let WE_PETF = null, WE_PETT = -9e9, WE_PETH = -9e9;
const wePetFace = (f, o) => { f.fx = o.x >= f.x ? 1 : -1; f.dir = 'side'; f._mvT = performance.now(); f._slT = 0; };
{ const S0 = pwStep; pwStep = function () {
  // 記住貼身的敵人這一步前剩多少血：少了就是牠咬的（咬在 pet.js pwHelp）
  const on = S && P && !S.over ? S.ents.filter(o => o.k === 'mon' && !o.dead && mdist(o, P) <= 1).map(o => [o, o.hp]) : [];
  S0.apply(this, arguments); const f = !window.WE_OFF && S && P && !S.over && !P._away && pwCur(); if (!f || f.wait || f.m !== mapId()) return;
  const L = wePalFoes(P, WE_PAL.SEE), w = wePetWay(f), free = (x, y) => (x === f.x && y === f.y) || pwFree(x, y, f);
  if (!L.length) WE_PETF = null;
  else if (w === 'hide') { let q = wePalLee(free, L, f); if (q) { const x = q.x * 2 - P.x, y = q.y * 2 - P.y; if (free(q.x, q.y) && free(x, y)) q = { x, y }; pwMove(f, q.x, q.y); } }
  else if (w === 'bite') {
    const o = on.map(q => q[0]).find(o => !o.dead), side = o && DIRS.map(([a, b]) => ({ x: o.x + a, y: o.y + b })).filter(q => free(q.x, q.y)).sort((a, b) => Math.hypot(b.x - P.x, b.y - P.y) - Math.hypot(a.x - P.x, a.y - P.y) || mdist(a, f) - mdist(b, f))[0];
    if (side) { pwMove(f, side.x, side.y); wePetFace(f, o); }
  } else if (w === 'cling') { if (mdist(f, P) > 1) { const q = DIRS.map(([a, b]) => ({ x: P.x + a, y: P.y + b })).filter(q => free(q.x, q.y)).sort((a, b) => mdist(a, f) - mdist(b, f))[0]; if (q) pwMove(f, q.x, q.y); } }
  else { const o = L.reduce((m, x) => (mdist(x, P) < mdist(m, P) ? x : m)); wePetFace(f, o); WE_PETH = performance.now(); if (WE_PETF !== f.id) { WE_PETF = f.id; WE_PETT = WE_PETH; } }
  const bit = on.find(([o, hp]) => o.hp < hp); if (bit) { wePetFace(f, bit[0]); ANIM.set(f.id, { type: 'bump', dx: (bit[0].x - f.x) * 1.6, dy: (bit[0].y - f.y) * 1.6, t0: performance.now(), dur: 320 }); }
}; }
// 豎毛：背上三撮；叫的那一下：頭旁邊朝怪的那一側一個黃色的「!」
{ const D0 = pwDraw; pwDraw = function (e, p, now) {
  D0.apply(this, arguments); if (WE_PETF !== e.id) return; const sx = Math.round(p[0] * 16 - camx), sy = Math.round(p[1] * 16 - camy), t = now - WE_PETT;
  if (now - WE_PETH < 2500) for (let i = 0; i < 3; i++) R(vg, OUT, sx + (e.fx > 0 ? 3 : 8) + i * 2, sy + 2 + ((((now / 160) | 0) + i) & 1), 1, 4);
  if (t > 1300) return; const x = sx + (e.fx > 0 ? 15 : -4), y = sy - 5 - (((t / 160) | 0) % 2);
  R(vg, OUT, x, y, 5, 10); R(vg, '#ffd75a', x + 1, y + 1, 3, 5); R(vg, '#fff4c0', x + 1, y + 1, 1, 4); R(vg, '#ffd75a', x + 1, y + 7, 3, 2);
}; }

/* ---------- 跟著的寵物摸得到、餵得到 ---------- */
// 身邊一格（含斜角）跟著的那隻；沒有別的能按 F 的時候才輪到牠（act.js interactKey 最後一步）
const wePetNear = () => { const f = S && S.pw && pwCur(); return f && f.m === mapId() && Math.max(Math.abs(f.x - P.x), Math.abs(f.y - P.y)) <= 1 ? f : null; };
function wePetF() { const f = wePetNear(); if (!f) return false; pwRing(f); return true; }
{ const H0 = hintText; hintText = function () {
  const t = H0.apply(this, arguments), f = wePetNear(); if (!f || /F [^　]*：/.test(t) || dangerNear() || pickHere() || DIRS.some(d => touchable(d)) || touchable(P.face || [P.fx || 1, 0], 1)) return t;
  return (t ? t + '　｜　' : '') + `F 身邊：${f.n}（摸摸、餵）`;
}; }
function wePetFeedBtn(e) { const it = pwFood(e); return `<button class="pwnm" type="button" data-act="pwFeed" data-arg="${e.id}"${it ? '' : ' disabled'}>${it ? '餵' + ITEMS[it.id].n : '沒有能餵的'}</button>`; }
