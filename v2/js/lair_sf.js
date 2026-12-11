'use strict';
/* 第 33 批 SF：西山三家邪派老巢（殃宅 yangzhai、蠱巢 guchao、窮奇洞 qiongqi）共用的框架。
 * 每家登記一個 SFL[代號]：外面的門在哪、進門的規矩、翻臉時多出來的敵人、首領、髒活、人頭上的按鈕、打下來之後的後果。
 * 交情：生人／熟客（那家的聲望 ≥ SFLC.regular）／自己人（掛了名、種了蠱、入了窮奇寨）；聲望用 fac_more.js 的 facOpen 登記，進勢力面板。
 * 打：在門口闖進去、或談的時候動手（下手 → 動手），全巢翻臉——巢裡的人換成敵人，首領倒下那家就被端了（S.sfl[代號].razed），之後不能再談。
 * 存檔 S.sfl[代號] = { met 到過門口, near 靠近過, join 自己人, war 翻臉, wspawn 翻臉的援兵出來了, razed 端了, job 手上的活, done 交過幾件, learn 學會手藝, made 做過幾回 }。
 * 室內照明：巢裡看得遠（11 格），暗處照燈的位置亮起來（sflDark）。 */
const SFLC = { regular: 5, sight: 11, tradeRep: 40 };
const SFL = {}, SFL_RX = {}, SFL_TICKS = [];
const SFL_TIER = ['生人', '熟客', '自己人'];

function sflSt(id) {
  const A = S.sfl || (S.sfl = {}), s = A[id] || (A[id] = {});
  for (const [k, v] of [['met', 0], ['near', 0], ['join', 0], ['war', 0], ['wspawn', 0], ['razed', 0], ['job', null], ['done', 0], ['learn', 0], ['made', 0]]) if (s[k] === undefined) s[k] = v;
  return s;
}
function sflTier(id) { const L = SFL[id], s = sflSt(id); if (s.war) return -1; if (s.join || (L.member && L.member())) return 2; return repOf(L.fac) >= SFLC.regular ? 1 : 0; }
const sflOf = (e) => (e && e.k === 'npc' && DEF[e.def] && DEF[e.def].sfl) || null;
const sflHere = () => { if (!S) return null; for (const id in SFL) if (SFL[id].map === mapId()) return id; return null; };
const sflHint = (act, st, t, off) => ({ how: '撞上去', act, t: t || '', st: st || '', off: !!off });

/* ---------- 蓋圖的小工具（室內圖：整張填牆，再一塊一塊挖出地） ---------- */
function sflBlank(wall, g) {
  const N = MW * MH; GR = new Uint16Array(N).fill(g); OB = new Uint16Array(N).fill(wall); ZN = new Int16Array(N).fill(-1); BIN = new Int16Array(N).fill(-1); ROAD = new Uint8Array(N);
}
function sflRect(x0, y0, x1, y1, g) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { OB[K(x, y)] = 0; GR[K(x, y)] = g; } }
// 一團不規則的圓（蠱巢、窮奇洞的洞室）：邊緣照雜湊抖一點
function sflBlob(cx, cy, rx, ry, g, seed) {
  for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++) for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) {
    if (x < 1 || y < 1 || x > 57 || y > 41) continue;
    const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2; if (d <= 1 + (h2(x, y, seed || 0) - .5) * .35) { OB[K(x, y)] = 0; GR[K(x, y)] = g; }
  }
}
// 一條彎的通道：照點串起來，寬 w
function sflDig(pts, g, w) {
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], n = Math.max(Math.abs(bx - ax), Math.abs(by - ay)) || 1;
    for (let j = 0; j <= n; j++) { const x = Math.round(ax + (bx - ax) * j / n), y = Math.round(ay + (by - ay) * j / n); for (let dy = 0; dy < w; dy++) for (let dx = 0; dx < w; dx++) { OB[K(x + dx, y + dy)] = 0; GR[K(x + dx, y + dy)] = g; } }
  }
}
function sflPut(x, y, o, v) { OB[K(x, y)] = o; if (v === undefined) delete OVAR[K(x, y)]; else OVAR[K(x, y)] = v; }
function sflWide(x, y, o, n, v) { sflPut(x, y, o, v); for (let i = 1; i < n; i++) sflPut(x + i, y, O.WIDE); }
// 照燈：LIGHTS 照物件的 l 重排；另算一張「這格被燈照到多少」（0–1），sflDark 用
let SFL_LF = null;
function sflLights() {
  LIGHTS.length = 0; for (let k = 0; k < MW * MH; k++) { const o = OB[k]; if (o && ODEF[o] && ODEF[o].l) LIGHTS.push({ x: k % MW, y: (k / MW) | 0, r: ODEF[o].l, o }); }
  SFL_LF = new Float32Array(MW * MH);
  for (const L of LIGHTS) { const R0 = L.r + 1.5; for (let y = Math.max(0, L.y - 6); y <= Math.min(MH - 1, L.y + 6); y++) for (let x = Math.max(0, L.x - 6); x <= Math.min(MW - 1, L.x + 6); x++) { const v = 1 - Math.hypot(x - L.x, y - L.y) / R0; if (v > SFL_LF[K(x, y)]) SFL_LF[K(x, y)] = v; } }
}

/* ---------- 外面的門：照規矩進門、闖進去、離開 ---------- */
function sflDoor(id) {
  const L = SFL[id], s = sflSt(id);
  if (!s.met) { s.met = 1; loreAdd(L.lore, L.n); }
  if (s.razed) return UI.choice(L.n, L.t.razed, [['進去看看', () => sflEnter(id)]]);
  if (s.war) return UI.choice(L.n, L.t.war, [['闖進去', () => sflEnter(id)]]);
  const tr = sflTier(id), shut = L.rule.shut ? L.rule.shut(tr) : '';
  UI.choice(`${L.n}・你是${SFL_TIER[tr]}`, L.rule.text(tr) + (shut ? '\n\n' + shut : ''),
    [[L.rule.label(tr), shut ? null : () => { if (L.rule.pay(tr) !== false) sflEnter(id); }], ['闖進去（全巢翻臉）', () => sflAskWar(id, 1)]]);
}
function sflAskWar(id, enter) {
  UI.choice('動手？', `${SFL[id].n}從此不跟你談，裡頭的人全會衝著你來。`, [['動手', () => { sflWar(id, enter ? '你硬闖了進去' : '你動了手'); if (enter) sflEnter(id); }]]);
}
function sflEnter(id) {
  const L = SFL[id]; if (S.over || S.arrest) return;
  passTime(4, { safe: 1 }); gotoMap(L.map, ...L.inside);
  const s = sflSt(id); log(s.razed ? L.t.inRazed : s.war ? L.t.inWar : L.t.enter, s.war && !s.razed ? 'bad' : 'sys');
  sflWarSync(id); save();
}
function sflLeave(id) { const L = SFL[id]; passTime(2, { safe: 1 }); gotoMap(L.out[0], L.out[1], L.out[2]); log(L.t.leave, 'sys'); save(); }
// 同一張圖裡換位置（樓梯）：同伴跟著
function sflHop(x, y) {
  const pals = S.ents.filter(e => e.follow && !e.dead);
  P.x = x; P.y = y; P._path = null; ANIM.delete(P.id); for (const e of pals) { placeNear(e, x, y); e._path = null; ANIM.delete(e.id); }
  VIS_KEY = ''; dunSee(); UI.refresh();
}

/* ---------- 翻臉、端掉 ---------- */
function sflWar(id, why) {
  const L = SFL[id], s = sflSt(id); if (s.war) return;
  s.war = 1; s.job = null; headClose();
  log(`${L.n}翻臉了（${why}）。從此不跟你談。`, 'bad'); if (typeof facBanner === 'function') facBanner(`${L.n}翻臉了`);
  if (L.onWar) L.onWar();
  sflWarSync(id); UI.stopAuto(); UI.refresh();
}
// 人在巢裡：有名字的人換成敵人（血照比例），首領記上；第一次再放出援兵
function sflWarSync(id) {
  const L = SFL[id], s = sflSt(id); if (!s.war || mapId() !== L.map) return;
  if (L.open) L.open();
  for (let i = 0; i < S.ents.length; i++) {
    const e = S.ents[i]; if (e.dead || sflOf(e) !== id) continue; const d = DEF[e.def];
    if (d.hostage) continue;
    if (!d.foe) { if (d.gone) log(d.gone, 'bad'); S.ents.splice(i--, 1); e.dead = 1; continue; }
    const m = mkMon(d.foe, e.x, e.y, 'w' + S.t + '_' + i); m.hp = Math.max(1, Math.round(m.mhp * Math.min(1, e.hp / e.mhp))); m.sflOf = id; m.sflDef = e.def;
    if (d.boss) m.sflBoss = id;
    e.dead = 1; S.ents[i] = m; if (mdist(m, P) <= 8) { m.aw = 1; m.seen = S.t; }
  }
  if (!s.wspawn) {
    s.wspawn = 1;
    for (const [f, x, y, boss] of L.war) { const m = spawnFoe(f, x, y); placeNear(m, x, y); m.hx = m.x; m.hy = m.y; m.sflOf = id; if (boss) m.sflBoss = id; }
  }
}
function sflRaze(id, e) {
  const L = SFL[id], s = sflSt(id); if (s.razed) return;
  s.razed = 1; s.war = 1; s.job = null;
  log(L.t.raze, 'good'); if (typeof facBanner === 'function') facBanner(`端了${L.n}`, 'rare');
  lawDeed('sfl_raze', true); if (L.raze) L.raze(e);
  UI.refresh();
}
KILL_HOOKS.push((e) => { if (e.sflBoss) sflRaze(e.sflBoss, e); });

/* ---------- 談：人頭上的按鈕（每家的 opts／act，加上髒活） ---------- */
// 一家一件活；kind：bring 帶東西來、plant 把東西放到某處、raid 劫車（車在別張圖上，回來交貨）
function sflJobOpt(id, k) {
  const L = SFL[id], s = sflSt(id), J = L.jobs[k], j = s.job;
  if (j && j.k === k) return { act: 'sflj_' + k, label: '交差：' + J.n, extra: sflJobLeft(id), cls: 'crime' };
  if (j) return { act: 'sflj_' + k, label: J.n, extra: '手上還有一件活', dis: true };
  if (J.tier && sflTier(id) < J.tier) return { act: 'sflj_' + k, label: J.n, extra: SFL_TIER[J.tier] + '才給', dis: true };
  return { act: 'sflj_' + k, label: J.n, extra: `${J.pay} 兩・${J.how}`, cls: 'crime' };
}
function sflJobLeft(id) {
  const J = SFL[id].jobs[sflSt(id).job.k], j = sflSt(id).job;
  if (J.kind === 'bring') return `${ITEMS[J.need[0]].n} ${Math.min(countItem(J.need[0]), J.need[1])}／${J.need[1]}`;
  if (J.kind === 'plant') return j.ok ? '辦好了' : '還沒放';
  return countItem(J.cargo) ? '貨在身上' : j.sp ? '車在路上' : '車還沒來';
}
function sflJob(e, id, k) {
  const L = SFL[id], s = sflSt(id), J = L.jobs[k], j = s.job;
  if (!j) {
    s.job = { k, d: day() }; if (J.kind === 'plant') addItem(J.item, 1);
    log(`接了${L.n}的活：${J.n}。${J.how}。`, 'crime'); UI.refresh(); return J.give;
  }
  const done = J.kind === 'bring' ? countItem(J.need[0]) >= J.need[1] : J.kind === 'plant' ? !!j.ok : countItem(J.cargo) > 0;
  if (!done) return J.wait;
  if (J.kind === 'bring') takeItems(J.need[0], J.need[1]); else if (J.kind === 'raid') takeItems(J.cargo, 1);
  s.job = null; s.done++; P.gold += J.pay; facRep(L.fac, J.rep, J.n);
  if (J.deed) lawDeed(J.deed, false);
  if (J.after) J.after();
  log(`${J.n}：${J.pay} 兩。`, 'good'); UI.float(P.x, P.y, '+' + J.pay + ' 兩', '#f2b441'); UI.refresh();
  return J.paid;
}
function sflDropJob(id) { const s = sflSt(id), J = s.job && SFL[id].jobs[s.job.k]; if (!J) return ''; if (J.kind === 'plant') takeItems(J.item, countItem(J.item)); s.job = null; facRep(SFL[id].fac, -1, '活沒辦'); UI.refresh(); return '「不做就算了。」'; }
function sflOpts(e, id) {
  const L = SFL[id], s = sflSt(id), tr = sflTier(id), d = DEF[e.def], o = L.opts ? L.opts(e, s, tr) : [];
  for (const k of d.jobs || []) o.push(sflJobOpt(id, k));
  if (s.job && (d.jobs || []).includes(s.job.k)) o.push({ act: 'sfl_drop', label: '那件活不做了', extra: '交情 −1' });
  return o;
}
function sflActs(id) { return (SFL[id].acts || []).concat(Object.keys(SFL[id].jobs || {}).map(k => 'sflj_' + k), ['sfl_drop']); }
function sflAct(e, id, a) {
  if (a.startsWith('sflj_')) return sflJob(e, id, a.slice(5));
  if (a === 'sfl_drop') return sflDropJob(id);
  return SFL[id].act(e, a, sflSt(id), sflTier(id)) || '';
}
{ const to0 = talkOpts; talkOpts = function (e, sub, atk) {
  const o = to0(e, sub, atk), id = sflOf(e); if (!id || e.st === 's' || DEF[e.def].hostage) return o;
  if (sub) return o.filter(x => x.act === 'attack' || x.act === 'back');   // 巢裡只有動手（全巢翻臉）
  const i0 = o.findIndex(x => x.act === 'gift' || x.act === 'crime'); o.splice(i0 < 0 ? o.length : i0, 0, ...sflOpts(e, id)); return o;
}; }
{ const ip0 = interactPanel; interactPanel = function (e, line) {
  ip0(e, line); const id = sflOf(e); if (!HEAD || HEAD.e !== e || !HEAD.on || !id) return;
  for (const a of sflActs(id)) HEAD.on[a] = function () { this.line = sflAct(e, id, a); };
}; }
// 不說話的（屍傀僕）：撞上去只會側身讓開
{ const UI0 = UI.interact; UI.interact = (e) => {
  if (!e || !DEF[e.def] || !DEF[e.def].mute || e.follow) return UI0(e);
  const p = DIRS.map(([dx, dy]) => [e.x + dx, e.y + dy]).find(([x, y]) => passable(x, y, e) && !entAt(x, y) && !(P.x === x && P.y === y));
  if (p) { ANIM.set(e.id, { type: 'move', fx: e.x, fy: e.y, t0: performance.now(), dur: 260 }); e.x = p[0]; e.y = p[1]; }
  UI.emote(e, '……'); if (!S.sflMute) { S.sflMute = 1; log(DEF[e.def].mute, 'sys'); }
}; }
// 談的時候動手：全巢翻臉（不算一般的傷人罪）
{ const PV0 = provoke; provoke = function (e) { const id = sflOf(e); if (!id || DEF[e.def].hostage || sflSt(id).war) return PV0(e); sflWar(id, `你對${DEF[e.def].n}動了手`); }; }
// 邪派的店不看你的通緝與善惡
{ const LR0 = lawRefuse; lawRefuse = function (e) { return sflOf(e) ? '' : LR0(e); }; }
// 店：有些貨要熟客、自己人才賣（SHOPS[店].sflNeed[貨] = 交情）；買賣都長交情；賣給他們有的東西有後果（SHOPS[店].sflSell(貨, 件數)）
{ const B0 = buy; buy = function (e, i, n) {
  const id = sflOf(e); if (!id) return B0(e, i, n);
  const sh = shopOf(e), it = S.shops[sh] && S.shops[sh][i], need = it && SHOPS[sh].sflNeed && SHOPS[sh].sflNeed[it.id];
  if (need && sflTier(id) < need) return `${DEF[e.def].n}：「這個只賣${SFL_TIER[need]}。」`;
  const g0 = P.gold, r = B0(e, i, n); if (!r && g0 > P.gold) facRep(SFL[id].fac, r2((g0 - P.gold) / SFLC.tradeRep), '買賣', 1); return r;
}; }
{ const SE0 = sell; sell = function (e, idx, n) {
  const id = sflOf(e), it = P.inv[idx]; if (!id || !it) return SE0(e, idx, n);
  const iid = it.id, c0 = countItem(iid), g0 = P.gold, r = SE0(e, idx, n), k = c0 - countItem(iid);
  if (!r && k > 0) { const f = SHOPS[shopOf(e)].sflSell; if (f) f(iid, k); facRep(SFL[id].fac, r2((P.gold - g0) / SFLC.tradeRep), '買賣', 1); }
  return r;
}; }

/* ---------- 手藝：學會了在巢裡的案上做 ---------- */
function sflMake(rk) {
  const R0 = SFL_RX[rk], miss = R0.need.filter(([i, n]) => countItem(i) < n);
  if (miss.length) return log(`料不夠：${miss.map(([i, n]) => `${ITEMS[i].n} ${countItem(i)}／${n}`).join('、')}。`, 'bad');
  actRing(R0.mins, R0.n, () => {
    for (const [i, n] of R0.need) takeItems(i, n); addItem(R0.out[0], R0.out[1]); sflSt(R0.lair).made++;
    log(`你做了${R0.out[1] > 1 ? R0.out[1] + ' 份' : ''}${ITEMS[R0.out[0]].n}。`, 'good'); UI.float(P.x, P.y, ITEMS[R0.out[0]].n + ' +' + R0.out[1], '#ffb46a'); UI.refresh();
  });
}
function sflBench(id, title) {
  const s = sflSt(id), rx = Object.keys(SFL_RX).filter(k => SFL_RX[k].lair === id);
  if (!s.learn) return UI.info(title, SFL[id].t.noLearn);
  UI.choice(title, rx.map(k => SFL_RX[k].note).join('\n'), rx.map(k => [`${SFL_RX[k].n}（${SFL_RX[k].need.map(([i, n]) => ITEMS[i].n + ' ' + n).join('、')} → ${SFL_RX[k].out[1]}）`, () => sflMake(k)]));
}

/* ---------- 每步：靠近門口的見聞、各家自己的事 ---------- */
{ const MT0 = mapTick; mapTick = function (o) {
  MT0(o); if (!S || S.over) return;
  for (const id in SFL) {
    const L = SFL[id]; if (mapId() !== L.out[0] || P._away) continue; const s = sflSt(id);
    if (!s.near && mdist(P, { x: L.out[1], y: L.out[2] }) <= 7) { s.near = 1; log(L.t.near, 'sys'); loreAdd(L.lore, '靠近' + L.n); }
  }
  for (const f of SFL_TICKS) f(o);
}; }

/* ---------- 視野與照明：巢裡的人點著燈，看得遠；燈旁亮、遠處暗 ---------- */
{ const DS0 = dunSee; dunSee = function () {
  const id = sflHere(); if (!id) return DS0();
  const r = SFLC.sight, key = mapId() + ',' + P.x + ',' + P.y + ',s'; if (key === VIS_KEY) return;
  VIS_KEY = key; VIS.fill(0); let fresh = 0;
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    const x = P.x + dx, y = P.y + dy; if (!inb(x, y) || dx * dx + dy * dy > r * r + r || !los(P.x, P.y, x, y)) continue;
    const k = K(x, y); VIS[k] = 1; if (!SEEN[k]) { SEEN[k] = 1; fresh = 1; if (typeof miniPaint === 'function') miniPaint(k); }
  }
  if (fresh) S.seen = seenPack();
}; }
{ const DD0 = dunDark; dunDark = function (now, pp, x0, y0, x1, y1) {
  const id = sflHere(); if (!id || !SFL_LF) return DD0(now, pp, x0, y0, x1, y1);
  const L = SFL[id], D = L.dark; if (L.fx) L.fx(now, x0, y0, x1, y1);
  const w = x1 - x0 + 1, h = y1 - y0 + 1, r = SFLC.sight + .5;
  if (!DKC || DKC.width !== w || DKC.height !== h) [DKC, DKG] = mkc(w, h);
  const img = DKG.createImageData(w, h), d = img.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = K(x0 + x, y0 + y), i = (y * w + x) * 4, dd = Math.hypot(x0 + x - P.x, y0 + y - P.y) / r;
    d[i] = D.tint[0]; d[i + 1] = D.tint[1]; d[i + 2] = D.tint[2];
    d[i + 3] = VIS[k] ? Math.min(190, (D.amb + dd * dd * 120) * (1 - SFL_LF[k] * .8)) : SEEN[k] ? 215 : 255;
  }
  DKG.putImageData(img, 0, 0);
  vg.imageSmoothingEnabled = true; vg.drawImage(DKC, x0 * 16 - camx, y0 * 16 - camy, w * 16, h * 16); vg.imageSmoothingEnabled = false;
  vg.globalCompositeOperation = 'lighter';
  for (const Lt of LIGHTS) {
    if (Lt.x < x0 - 4 || Lt.x > x1 + 4 || Lt.y < y0 - 4 || Lt.y > y1 + 4 || !SEEN[K(Lt.x, Lt.y)]) continue;
    const cx = Lt.x * 16 + 8 - camx, cy = Lt.y * 16 + 2 - camy, rr = Lt.r * 13 * (1 + Math.sin(now / 170 + Lt.x * 3) * .04), gr = vg.createRadialGradient(cx, cy, 0, cx, cy, rr);
    gr.addColorStop(0, D.glow); gr.addColorStop(1, 'rgba(0,0,0,0)'); vg.fillStyle = gr; vg.fillRect(cx - rr, cy - rr, rr * 2, rr * 2);
  }
  vg.globalCompositeOperation = 'source-over';
}; }

/* ---------- 善惡：髒活、端巢 ---------- */
Object.assign(DEED, { sfl_corpse: { cls: 'evil', base: 3 }, sfl_dirty: { cls: 'evil', base: 4 }, sfl_rob: { cls: 'evil', base: 6 }, sfl_raze: { cls: 'good_mid', base: 2 }, sfl_free: { cls: 'good_mid', base: 1.5 } });
Object.assign(DEED_N, { sfl_corpse: '把屍骨賣給屍傀門', sfl_dirty: '替邪派辦髒活', sfl_rob: '劫車', sfl_raze: '端了邪派的老巢', sfl_free: '救出被綁的人' });

/* ---------- 說明頁 ---------- */
HELP_GROUP[5].push('西山三巢');   // 大類「暗路」
HELP_LEAD['西山三巢'] = '瘴澤一帶三家邪派的老巢：殃宅、蠱巢、窮奇洞。照規矩進門談買賣，或者打進去。';
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(); p.push(['西山三巢', kv([
    ['在哪', '殃宅：瘴澤東邊亂葬崗後的大宅（夜裡才應門）。蠱巢：瘴澤毒沼巨蟾骨架下的洞。窮奇洞：鎮西北郊瞭望台東邊的上坡小路盡頭'],
    ['交情', `生人、熟客（那家聲望 ${SFLC.regular} 以上）、自己人（殃宅掛名、蠱巢種蠱、入窮奇寨）。買賣、辦活都長聲望；勢力面板看得到`],
    ['談', '照門口的規矩進門。各家收的、賣的、髒活、手藝都不一樣；熟客、自己人才賣的貨要等交情到了'],
    ['打', '在門口闖進去，或談的時候動手：全巢翻臉，從此不談。首領倒下就端了那一家，打下來的後果在對頭那邊（破曉、懸壺社、白虎軍、天星）'],
    ['後果', '賣屍骨、軍牌給殃宅：義莊記仇、破曉聲望跌。替蠱巢下蠱：懸壺社記一筆。劫白虎軍、天星的車：那家聲望跌。髒活都記一筆惡'],
    ['殃宅', '賣鎮屍丸、替身紙人（擋一次致命傷）、白紙；收軍牌與骨粉；租屍傀跟著你三天（多背東西、替你擋）；掛名後學紮替身紙人'],
    ['蠱巢', '進門吸一口引路蠱（熟客免）。賣蠱毒油、引蟲香（野獸不理你）、解瘴丹、解瘴方（懸壺社的人想要）；收蟾酥、毒藤；種蠱：生命上限 +25，三天要回來餵一次，不餵就反噬'],
    ['窮奇洞', '生人交拜山錢 10 兩。帳房收贓價比黑攤好、賣買路牌（帶著過北坡劫道口不被伏擊）；賭大小；二當家派劫車的活；牢裡綁著一個行商等贖金：可以代付贖金，也可以打進去救']])]);
  return p;
}; }
