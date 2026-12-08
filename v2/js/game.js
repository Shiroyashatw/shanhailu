'use strict';
/* 遊戲狀態、回合、AI、犯罪與戰鬥 */
let S = null, P = null;
const SAVE_KEY = 'shanhailu2.save.v1';
const UI = { log() {}, float() {}, emote() {}, anim() {}, bump() {}, flash() {}, refresh() {}, interact() {}, lockPrompt() {}, arrest() {}, death() {}, container() {}, board() {}, choice() {}, info() {}, stopAuto() {} };
const DEF = {}; NPCS.forEach(d => DEF[d.id] = d); ANIMALS.forEach(d => DEF[d.id] = d);
const rnd = Math.random;
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = (a) => a[Math.floor(rnd() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mdist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];

function log(t, c) { S.log.push({ t, c: c || '' }); if (S.log.length > 90) S.log.shift(); UI.log(); }
const hour = () => Math.floor(S.t / 60) % 24, day = () => Math.floor(S.t / 1440) + 1;
const isNight = () => { const h = hour(); return h >= 21 || h < 6; };
const sk = (k) => P.skills[k].l;
const maxHp = () => 30 + P.lvl * 6;
const expNeed = () => 20 + P.lvl * 25;
const eName = (e) => e.k === 'mon' ? MONSTERS[e.mon].n : DEF[e.def].n;
const eRole = (e) => e.k === 'mon' ? '怪物' : DEF[e.def].role;
const eLook = (e) => e.k === 'mon' ? (MONSTERS[e.mon].look || { spr: MONSTERS[e.mon].spr }) : e.k === 'ani' ? { spr: DEF[e.def].spr, fur: DEF[e.def].fur } : DEF[e.def].look;
const isHostile = (e) => e.k === 'mon' || e.st === 'h';
function karmaName(k) { return k >= 50 ? '聖人' : k >= 20 ? '善良' : k > -20 ? '普通' : k > -40 ? '可疑' : '惡名昭彰'; }
function addKarma(n) { P.karma = clamp(P.karma + n, -100, 100); }

/* ---------- 建立 ---------- */
function rollLoot(l) { const inv = []; for (const [id, p] of l || []) if (rnd() < p) { const f = inv.find(i => i.id === id); if (f) f.n++; else inv.push({ id, n: 1 }); } return inv; }
function mkNpc(d) { const mhp = 10 + d.lvl * 6; return { id: d.id, k: 'npc', def: d.id, x: d.pos[0], y: d.pos[1], hp: mhp, mhp, lvl: d.lvl, gold: ri(d.gold[0], d.gold[1]), inv: rollLoot(d.loot), aff: 0, st: 'n', anger: 0, fx: 1 }; }
function mkAni(d) { const mhp = 6 + d.lvl * 4; return { id: d.id, k: 'ani', def: d.id, x: d.pos[0], y: d.pos[1], hp: mhp, mhp, lvl: d.lvl, gold: 0, inv: d.hen ? [{ id: 'egg', n: 1 }] : [], aff: 0, st: 'n', anger: 0, fx: 1 }; }
function mkMon(type, x, y, i) { const m = MONSTERS[type], mhp = 8 + m.lvl * 6; return { id: 'm' + i, k: 'mon', mon: type, x, y, hx: x, hy: y, hp: mhp, mhp, lvl: m.lvl, gold: ri(m.gold[0], m.gold[1]), inv: rollLoot(m.loot), st: 'h', fx: 1 }; }
function newGame() {
  S = { v: 1, t: 480, turn: 0, uid: 1, player: { id: 'player', x: START_POS[0], y: START_POS[1], hp: 36, sat: 80, gold: 60, karma: 0, bounty: 0, wanted: 0, resist: 0, lvl: 1, exp: 0, skills: {}, inv: [{ id: 'bread', n: 2 }, { id: 'pick', n: 1 }, { id: 'blade_rust', n: 1 }], weapon: 'blade_rust', armor: null, shadow: 0, room: 0, stance: 0, fx: 1, tres: 0 },
    ents: [], doors: {}, cont: {}, plants: {}, gitems: [], quests: { offers: [], active: [], done: 0 }, log: [], flags: {}, stats: { stolen: 0, kills: 0, caught: 0 }, shops: {}, over: null, arrest: null };
  P = S.player;
  for (const k in SKILLS) P.skills[k] = { l: 1, x: 0 };
  NPCS.forEach(d => S.ents.push(mkNpc(d))); ANIMALS.forEach(d => S.ents.push(mkAni(d)));
  MONSTER_SPAWNS.forEach((m, i) => S.ents.push(mkMon(m[0], m[1], m[2], i)));
  for (const k in CONT_INIT) { const c = CONT_INIT[k]; S.cont[k] = { items: c.items.map(([id, n]) => ({ id, n: Array.isArray(n) ? ri(n[0], n[1]) : n })), lock: c.lock, lock0: c.lock, z: c.z, free: c.free || 0, holy: c.holy || 0, evid: c.evid || 0 }; }
  S.gitems = GITEM_INIT.map(g => ({ x: g.x, y: g.y, id: g.id, n: g.n, z: g.z }));
  restock(); newOffers();
  log('你背著行囊,來到了霧鈴鎮。', 'sys');
  log('口袋裡只有 60 兩銀子。在這裡要當好人還是壞人,由你決定。', 'sys');
}
function serialize() { return JSON.stringify(S, (k, v) => k[0] === '_' ? undefined : v); }
function save() { try { localStorage.setItem(SAVE_KEY, serialize()); } catch (e) { /* 無法儲存時照常遊玩 */ } }
function loadState(o) { try { if (typeof o === 'string') o = JSON.parse(o); if (!o || o.v !== 1 || !o.player || !o.ents) return false; S = o; P = S.player; return true; } catch (e) { return false; } }
function restock() { for (const id in SHOPS) S.shops[id] = SHOPS[id].stock.map(([i, n]) => ({ id: i, n })); }

/* ---------- 背包 ---------- */
function addItem(id, n, st) { if (id === 'gold') { P.gold += n; return; } const f = P.inv.find(i => i.id === id && !!i.st === !!st); if (f) f.n += n; else P.inv.push(st ? { id, n, st: 1 } : { id, n }); }
function countItem(id) { let c = 0; for (const i of P.inv) if (i.id === id) c += i.n; return c; }
function removeItem(idx, n) { const it = P.inv[idx]; if (!it) return; it.n -= n; if (it.n <= 0) P.inv.splice(idx, 1); if (P.weapon && !countItem(P.weapon)) P.weapon = null; if (P.armor && !countItem(P.armor)) P.armor = null; }
function takeItems(id, n) { for (const pass of [0, 1]) for (let i = P.inv.length - 1; i >= 0 && n > 0; i--) { const it = P.inv[i]; if (it.id !== id || !!it.st !== !!pass) continue; const t = Math.min(n, it.n); n -= t; removeItem(i, t); } }
function gainSkill(k, x) { const s = P.skills[k]; s.x += x; const need = 12 + s.l * 10; if (s.x >= need) { s.x -= need; s.l++; log(`${SKILLS[k][0]}提升到 ${s.l} 級!`, 'good'); UI.float(P.x, P.y, SKILLS[k][0] + ' ↑', '#f2b441'); } }
function gainExp(n) { P.exp += n; while (P.exp >= expNeed()) { P.exp -= expNeed(); P.lvl++; P.hp = maxHp(); log(`你升到了 ${P.lvl} 級!體力上限提高了。`, 'good'); UI.float(P.x, P.y, '升級!', '#f2b441'); } }
function useItem(idx) {
  const it = P.inv[idx]; if (!it) return; const I = ITEMS[it.id];
  if (I.t === 'food' || I.t === 'potion') {
    if (I.sat) P.sat = Math.min(100, P.sat + I.sat); if (I.heal) P.hp = Math.min(maxHp(), P.hp + I.heal);
    if (I.buff === 'shadow') { P.shadow = 90; log('你喝下影行藥水,腳步聲消失了。', 'crime'); }
    else log(I.t === 'food' ? `你吃了${I.n}。` : `你喝下${I.n},傷口癒合了。`, 'good');
    removeItem(idx, 1); endTurn();
  } else if (I.t === 'weapon') { P.weapon = P.weapon === it.id ? null : it.id; log(P.weapon ? `你握住了${I.n}。` : `你收起了${I.n}。`); UI.refresh(); }
  else if (I.t === 'armor') { P.armor = P.armor === it.id ? null : it.id; log(P.armor ? `你穿上了${I.n}。` : `你脫下了${I.n}。`); UI.refresh(); }
}
function dropItem(idx) { const it = P.inv[idx]; if (!it) return; S.gitems.push({ x: P.x, y: P.y, id: it.id, n: it.n, z: -1, st: it.st || 0 }); log(`你放下了${ITEMS[it.id].n}。`); removeItem(idx, it.n); UI.refresh(); }

/* ---------- 地形與視線 ---------- */
function entAt(x, y) { const es = S.ents; for (let i = 0; i < es.length; i++) { const e = es[i]; if (!e.dead && e.x === x && e.y === y) return e; } return null; }
function plantGone(k) { return S.plants[k] > S.t; }
function passable(x, y, e) {
  if (!inb(x, y)) return false; const k = K(x, y); if (GR[k] === G.WATER) return false;
  const o = OB[k]; if (!o) return true;
  if (o === O.DOOR) return e ? e.k !== 'mon' : doorOpenFor(k);
  if (o === O.BED && e && e._bed === k) return true;
  return !ODEF[o].b;
}
function passMon(x, y, e) { return x >= 48 && passable(x, y, e); }
function lockFor(k) {
  const d = DOORS[k]; if (!d) return 0; const ds = S.doors[k]; if (ds && ds.p) return 0;
  if (d.inner) { if (P.y < ((k / MW) | 0)) return 0; } else if (ZN[K(P.x, P.y)] === d.b && GR[K(P.x, P.y)] !== G.FIELD) return 0;
  if (d.room === 'r1') return P.room > S.t ? 0 : (d.always || 0);
  let l = d.always || 0; if (d.night && isNight()) l = Math.max(l, d.night); return l;
}
function doorOpenFor(k) { const ds = S.doors[k]; return !!(ds && ds.o) || lockFor(k) === 0; }
function bldClosed(z) { return BLD[z].doors.some(([x, y, d]) => !d.inner && ((d.always || 0) > 0 || (d.night && isNight()))); }
function sightBlock(k) { const o = OB[k]; if (o >= O.WALL_H && o <= O.WALL_R) return true; if (o === O.DOOR) { const ds = S.doors[k]; return !(ds && ds.o); } return false; }
function los(x0, y0, x1, y1) {
  const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let err = dx - dy, x = x0, y = y0;
  for (let i = 0; i < 200; i++) {
    if (x === x1 && y === y1) return true;
    if (!(x === x0 && y === y0) && sightBlock(K(x, y))) return false;
    const e2 = 2 * err; if (e2 > -dy) { err -= dy; x += sx; } if (e2 < dx) { err += dx; y += sy; }
  }
  return false;
}
const _vis = new Int32Array(MW * MH), _prev = new Int32Array(MW * MH), _q = new Int32Array(MW * MH); let _stamp = 0;
function findPath(e, sx, sy, tx, ty, maxN) {
  const sk0 = K(sx, sy), tk = K(tx, ty); if (sk0 === tk) return [];
  const pf = e ? (e.k === 'mon' ? passMon : passable) : passable;
  _stamp++; let qh = 0, qt = 0, found = false, n = 0; _q[qt++] = sk0; _vis[sk0] = _stamp; _prev[sk0] = -1;
  outer: while (qh < qt && n++ < maxN) {
    const c = _q[qh++], cx = c % MW, cy = (c / MW) | 0;
    for (let i = 0; i < 4; i++) {
      const nx = cx + DIRS[i][0], ny = cy + DIRS[i][1]; if (!inb(nx, ny)) continue; const nk = K(nx, ny); if (_vis[nk] === _stamp) continue;
      if (nk === tk) { _prev[nk] = c; found = true; break outer; }
      if (!pf(nx, ny, e)) continue; _vis[nk] = _stamp; _prev[nk] = c; _q[qt++] = nk;
    }
  }
  if (!found) return null;
  const path = []; let c = tk; while (c !== sk0 && c >= 0) { path.push(c); c = _prev[c]; }
  return path; // 反向:最後一個元素是下一步
}

/* ---------- 移動 ---------- */
function moveEnt(e, nx, ny) {
  const ok = K(e.x, e.y), nk = K(nx, ny);
  if (OB[ok] === O.DOOR && S.doors[ok]) S.doors[ok].o = 0;
  if (OB[nk] === O.DOOR) { (S.doors[nk] || (S.doors[nk] = {})).o = 1; }
  if (nx !== e.x) e.fx = nx > e.x ? 1 : -1;
  e.up = ny < e.y ? 1 : 0;
  UI.anim(e, e.x, e.y); e.x = nx; e.y = ny;
}
function swapEnt(a, b) { const ax = a.x, ay = a.y, bx = b.x, by = b.y; UI.anim(a, ax, ay); UI.anim(b, bx, by); a.x = bx; a.y = by; b.x = ax; b.y = ay; }
function stepTo(e, tx, ty) {
  const tk = K(tx, ty);
  if (!e._path || e._pt !== tk || !e._path.length) { e._path = findPath(e, e.x, e.y, tx, ty, 3000); e._pt = tk; }
  if (!e._path || !e._path.length) return false;
  const nk = e._path[e._path.length - 1], nx = nk % MW, ny = (nk / MW) | 0;
  if (Math.abs(nx - e.x) + Math.abs(ny - e.y) !== 1) { e._path = null; return false; }
  if (P.x === nx && P.y === ny) { e._path = null; return false; }
  const o = entAt(nx, ny);
  if (o) {
    if (o.k !== 'mon' && e.k !== 'mon' && o.st !== 's' && rnd() < .5) { swapEnt(e, o); e._path.pop(); o._path = null; return true; }
    e._wait = (e._wait || 0) + 1; if (e._wait > 2) { e._path = null; e._wait = 0; } return false;
  }
  moveEnt(e, nx, ny); e._path.pop(); return true;
}
function wander(e, cx, cy, r) {
  const d = pick(DIRS), nx = e.x + d[0], ny = e.y + d[1];
  if (Math.abs(nx - cx) + Math.abs(ny - cy) > r) return;
  if (!(e.k === 'mon' ? passMon : passable)(nx, ny, e) || OB[K(nx, ny)] === O.DOOR || OB[K(nx, ny)] === O.BED) return;
  if (entAt(nx, ny) || (P.x === nx && P.y === ny)) return;
  moveEnt(e, nx, ny);
}
function fleeStep(e) {
  let best = null, bd = mdist(e, P);
  for (const d of DIRS) { const nx = e.x + d[0], ny = e.y + d[1]; if (!passable(nx, ny, e) || entAt(nx, ny) || (P.x === nx && P.y === ny)) continue; const dd = Math.abs(nx - P.x) + Math.abs(ny - P.y) + rnd() * .5; if (dd > bd) { bd = dd; best = [nx, ny]; } }
  if (best) moveEnt(e, best[0], best[1]);
}

/* ---------- 戰鬥 ---------- */
function statOf(u) {
  if (u === P) return { atk: 1 + Math.floor(sk('melee') * .8) + (P.weapon ? ITEMS[P.weapon].atk : 0), def: P.armor ? ITEMS[P.armor].def : 0, acc: sk('melee') + 2, eva: sk('evade') };
  return { atk: 2 + u.lvl, def: Math.floor(u.lvl / 3), acc: u.lvl, eva: Math.floor(u.lvl / 2) };
}
function attack(a, d) {
  const A = statOf(a), D = statOf(d), an = a === P ? '你' : eName(a), dn = d === P ? '你' : eName(d);
  UI.bump(a, d.x - a.x, d.y - a.y);
  const asleep = d !== P && d.st === 's';
  const hit = asleep ? 100 : clamp(80 + (A.acc - D.eva) * 4, 25, 96);
  if (rnd() * 100 >= hit) { UI.float(d.x, d.y, '閃開', '#cfd8dc'); if (d === P) gainSkill('evade', 2); if (a === P || d === P) log(`${an}的攻擊被${dn}躲開了。`); return 0; }
  let dmg = Math.max(1, Math.round(A.atk * (.6 + rnd() * .6)) - D.def), crit = rnd() < .08;
  if (crit) dmg = Math.round(dmg * 1.8); if (asleep) dmg *= 2;
  d.hp -= dmg; UI.float(d.x, d.y, '-' + dmg, d === P ? '#ff7a6b' : '#fff1b0'); UI.flash(d);
  if (a === P) gainSkill('melee', 2);
  if (d === P) { gainSkill('evade', 1); UI.stopAuto(); }
  if (a === P || d === P || a.follow || d.follow) log(`${an}${asleep ? '偷襲' : crit ? '重擊' : '擊中'}了${dn},造成 ${dmg} 點傷害。`, d === P ? 'bad' : '');
  if (d.hp <= 0) { if (d === P) playerDie(an); else killEnt(d, a); }
  return dmg;
}
function killEnt(e, by) {
  e.dead = 1; e.deadT = S.t; e.hp = 0; const mine = by === P || (by && by.follow), wasFollow = e.follow; e.follow = 0; e.mercUntil = 0;
  const mark = e.k === 'npc' && mine ? 1 : 0;
  for (const it of e.inv) S.gitems.push({ x: e.x, y: e.y, id: it.id, n: it.n, z: -1, st: mark });
  if (e.gold > 0) S.gitems.push({ x: e.x, y: e.y, id: 'gold', n: e.gold, z: -1 });
  e.inv = []; e.gold = 0;
  const k = K(e.x, e.y); if (OB[k] === O.DOOR && S.doors[k]) S.doors[k].o = 0;
  log(`${eName(e)}倒下了。`, mine ? 'good' : 'bad');
  if (!mine) return;
  S.stats.kills++;
  if (e.k === 'mon') {
    gainExp(MONSTERS[e.mon].exp);
    for (const q of S.quests.active) if (q.t === 'hunt' && q.mon === e.mon && q.p < q.n) { q.p++; if (q.p >= q.n) log(`委託「${q.title}」達成了,回告示板領賞吧。`, 'good'); }
    if (e.mon === 'boss') { S.flags.bossDead = 1; log('獨眼薩奇死了。葛雷隊長會想知道這件事。', 'good'); }
  } else if (e.k === 'npc') { gainExp(5 + e.lvl * 4); if (!wasFollow) crime('murder', { dead: e }); }
  else { crime('animal', {}); }
}
function provoke(e) {
  const d = DEF[e.def]; if (e.st === 's') { e.st = 'n'; e.awake = S.t + 240; }
  if (e.follow) { e.follow = 0; e.mercUntil = 0; }
  e.aff = Math.max(-100, e.aff - 40);
  if (e.k === 'ani') { e.st = 'f'; e.anger = 20; crime('animal', {}); return; }
  if (d.guard || d.brave) { e.st = 'h'; e.anger = 60; } else { e.st = 'f'; e.anger = 40; }
  crime('assault', { victim: e });
  if (e.def === 'oren') { const g = S.ents.find(x => x.def === 'g4' && !x.dead); if (g) { g.st = 'h'; g.anger = 60; } }
}
function playerAttack(e) {
  const hostile = isHostile(e);
  attack(P, e);
  if (!e.dead && !hostile) provoke(e);
  else if (!e.dead && e.k !== 'mon') e.anger = Math.max(e.anger || 0, 40);
}
function playerDie(cause) { P.hp = 0; S.over = { cause, wanted: P.wanted, day: day() }; UI.stopAuto(); log(`你被${cause}擊倒了……`, 'bad'); UI.death(); }
function calmTown() { for (const e of S.ents) { if (e.k !== 'mon' && (e.st === 'h' || e.st === 'f')) { e.st = 'n'; e.anger = 0; } e._path = null; } }
function clearWanted() { P.wanted = 0; P.bounty = 0; P.resist = 0; S.arrest = null; calmTown(); }
function confiscate() {
  let n = 0; const c = S.cont[EVID_KEY];
  for (let i = P.inv.length - 1; i >= 0; i--) { const it = P.inv[i]; if (it.st) { n += it.n; const f = c.items.find(x => x.id === it.id && x.st); if (f) f.n += it.n; else c.items.push({ id: it.id, n: it.n, st: 1 }); P.inv.splice(i, 1); } }
  if (P.weapon && !countItem(P.weapon)) P.weapon = null; if (P.armor && !countItem(P.armor)) P.armor = null;
  if (n) log(`守衛沒收了你身上的 ${n} 件贓物,鎖進了衛兵所的證物箱。`, 'bad');
}
function revive() {
  const o = S.over; S.over = null; const next8 = (Math.floor((S.t - 480) / 1440) + 1) * 1440 + 480;
  if (o && o.wanted) { confiscate(); clearWanted(); P.karma = Math.max(P.karma, -35); P.x = JAIL_POS[0]; P.y = JAIL_POS[1]; log('你在衛兵所的牢房裡醒來。罪已經抵了,贓物也沒了。', 'sys'); }
  else { const lost = Math.floor(P.gold / 2); P.gold -= lost; calmTown(); P.x = TEMPLE_POS[0]; P.y = TEMPLE_POS[1]; log(`你在神殿醒來。薇絲救了你,並「代為保管」了 ${lost} 兩銀子。`, 'sys'); }
  P.hp = maxHp(); P.sat = Math.max(P.sat, 45); P._away = 1;
  while (S.t < next8) { S.t += 2; for (const e of S.ents) if (!e.dead) npcTurn(e); if (S.t % 1440 === 360) dawn(); }
  P._away = 0; for (const e of S.ents) if (e.k === 'mon' && !e.dead) { e.x = e.hx; e.y = e.hy; }
  unstick(); save(); UI.refresh();
}
function unstick() { // 確保玩家腳下沒有別人
  const e = entAt(P.x, P.y); if (!e) return;
  for (const d of DIRS) { const nx = e.x + d[0], ny = e.y + d[1]; if (passable(nx, ny, e) && !entAt(nx, ny)) { e.x = nx; e.y = ny; return; } }
}

/* ---------- 犯罪 ---------- */
const CRIME = { pick: { k: 4, b: 30, n: '扒竊' }, theft: { k: 3, b: 20, n: '偷竊' }, lock: { k: 2, b: 40, n: '撬鎖' }, tres: { k: 2, b: 30, n: '擅闖民宅' }, assault: { k: 8, b: 80, n: '傷人' }, murder: { k: 25, b: 400, n: '殺人' }, animal: { k: 2, b: 20, n: '虐待動物' }, holy: { k: 10, b: 60, n: '褻瀆奉獻箱' } };
function witnesses(o) {
  o = o || {}; const out = [];
  for (const e of S.ents) {
    if (e.dead || e.k !== 'npc' || e.st === 's' || e.follow || e === o.dead) continue; const d = DEF[e.def]; if (d.fence) continue;
    const dd = mdist(e, P); if (dd > 9 || !los(e.x, e.y, P.x, P.y)) continue;
    if (o.roll && e !== o.victim) { const ch = clamp(55 + d.per * 5 - sk('stealth') * 5 - (P.shadow > 0 ? 35 : 0) - (isNight() ? 10 : 0) - (dd > 4 ? 12 : 0), 4, 95); if (rnd() * 100 >= ch) continue; }
    out.push(e);
  }
  return out;
}
function crime(kind, o) {
  o = o || {}; const c = CRIME[kind]; let ws = o.seenBy || witnesses({ dead: o.dead, victim: o.victim });
  if (o.victim && !o.victim.dead && o.victim.st !== 's' && !ws.includes(o.victim) && !DEF[o.victim.def].fence) ws = ws.concat([o.victim]);
  if (!ws.length) { if (kind === 'assault') addKarma(-3); else if (kind === 'murder') { addKarma(-12); log('沒有人看見。但你自己知道做了什麼。', 'crime'); } return false; }
  addKarma(-c.k - Math.floor((o.value || 0) / 150));
  P.bounty += c.b + Math.floor((o.value || 0) / 2); P.wanted = 1; S.stats.caught++;
  const w = ws[0]; UI.emote(w, '!');
  log(`${eName(w)}:「${pick(kind === 'murder' || kind === 'assault' ? GENERIC.murder : GENERIC.thief)}」`, 'npc');
  for (const x of ws) { x.aff = Math.max(-100, x.aff - 10); const d = DEF[x.def]; if (x.st === 'n' && !d.guard && !d.brave) { x.st = 'f'; x.anger = 25; } }
  for (const e of S.ents) if (!e.dead && e.st === 's' && e.k === 'npc' && mdist(e, P) <= 4) { e.st = 'n'; e.awake = S.t + 120; }
  log(`你的罪行(${c.n})被目擊了!懸賞金累積到 ${P.bounty} 兩,守衛正在趕來。`, 'crime');
  UI.stopAuto(); return true;
}
function trespassCheck() {
  const k = K(P.x, P.y), z = ZN[k];
  if (z < 0 || GR[k] === G.FIELD || !bldClosed(z)) { P.tres = 0; return; }
  for (const e of S.ents) {
    if (e.dead || e.k !== 'npc' || e.st !== 'n' || e.follow || DEF[e.def].fence || ZN[K(e.x, e.y)] !== z) continue;
    if (mdist(e, P) > 7 || !los(e.x, e.y, P.x, P.y)) continue;
    P.tres = (P.tres || 0) + 1;
    if (P.tres === 1) { UI.emote(e, '!'); log(`${eName(e)}:「你怎麼進來的?!立刻出去!」`, 'npc'); UI.stopAuto(); }
    else if (P.tres >= 5) { P.tres = 0; crime('tres', { seenBy: [e] }); }
    return;
  }
}
function stealChance(e, it) {
  const per = (e.k === 'npc' ? DEF[e.def].per : 1) || 1, w = it ? ITEMS[it.id].w : 1;
  let c = 38 + sk('pick') * 6 + sk('stealth') * 2 - per * 5 - w * 7;
  if (e.st === 's') c += 40; if (P.shadow > 0) c += 20; if (isNight() && e.st !== 's') c += 5;
  return clamp(Math.round(c), 5, 95);
}
function stealAttempt(e, idx) {
  const it = idx < 0 ? null : e.inv[idx], ch = stealChance(e, it), per = (e.k === 'npc' ? DEF[e.def].per : 1) || 1; let res;
  if (rnd() * 100 < ch) {
    let val;
    if (it) { it.n--; if (it.n <= 0) e.inv.splice(idx, 1); addItem(it.id, 1, 1); val = ITEMS[it.id].v; log(`你從${eName(e)}身上摸走了${ITEMS[it.id].n}。`, 'crime'); }
    else { const amt = Math.max(1, Math.round(e.gold * (.3 + rnd() * .4))); e.gold -= amt; P.gold += amt; val = amt; log(`你從${eName(e)}的錢包裡摸走了 ${amt} 兩銀子。`, 'crime'); }
    S.stats.stolen += val; gainSkill('pick', 4 + (it ? ITEMS[it.id].w * 2 : 1));
    const w = witnesses({ roll: 1 }).filter(x => x !== e);
    if (w.length) crime(e.k === 'ani' ? 'theft' : 'pick', { value: val, seenBy: w }); else gainSkill('stealth', 2);
    res = 'ok';
  } else {
    const notice = clamp(55 + per * 5 - sk('stealth') * 5 - (e.st === 's' ? 30 : 0) - (P.shadow > 0 ? 20 : 0), 8, 95);
    gainSkill('pick', 2);
    if (rnd() * 100 < notice) {
      if (e.k === 'ani') { e.st = 'f'; e.anger = 15; log(`${eName(e)}大聲叫了起來!`, 'bad'); const w = witnesses({ roll: 1 }); if (w.length) crime('theft', { value: 5, seenBy: w }); }
      else {
        if (e.st === 's') { e.st = 'n'; e.awake = S.t + 120; }
        e.aff = Math.max(-100, e.aff - 30); const d = DEF[e.def];
        log(`${eName(e)}抓住了你伸進口袋的手!`, 'bad');
        if (d.fence) { e.st = 'h'; e.anger = 40; log('灰鼠:「偷到我頭上來了?」', 'npc'); }
        else { if (d.guard || d.brave) { e.st = 'h'; e.anger = 40; } else { e.st = 'f'; e.anger = 30; } crime('pick', { value: it ? ITEMS[it.id].v : 20, seenBy: [e] }); }
      }
      res = 'caught';
    } else { log('你差點得手,但還是縮回了手。對方沒有察覺。'); res = 'fail'; }
  }
  endTurn(); return res;
}
function pickLock(kind, k) { // kind: 'door' | 'cont'
  const idx = P.inv.findIndex(i => i.id === 'pick'); if (idx < 0) { log('你沒有開鎖針。'); return false; }
  const L = kind === 'door' ? lockFor(k) : S.cont[k].lock, ch = lockChance(L);
  let ok = false;
  if (rnd() * 100 < ch) {
    ok = true; if (kind === 'door') { (S.doors[k] || (S.doors[k] = {})).p = 1; } else S.cont[k].lock = 0;
    log('喀噠一聲,鎖開了。', 'crime'); gainSkill('lock', 5 + L * 3);
  } else { gainSkill('lock', 2); if (rnd() < .3) { removeItem(idx, 1); log('開鎖針斷在鎖孔裡了。', 'bad'); } else log('鎖紋絲不動。'); }
  const owned = kind === 'door' ? true : S.cont[k].z >= 0;
  if (owned) { const w = witnesses({ roll: 1 }); if (w.length) crime('lock', { seenBy: w }); else if (ok) gainSkill('stealth', 2); }
  passTime(6); return ok;
}
function lockChance(L) { return clamp(45 + sk('lock') * 10 - L * 15 + (P.shadow > 0 ? 5 : 0), 5, 95); }

/* ---------- 物件互動 ---------- */
function harvestAt(k) {
  const o = OB[k]; if (plantGone(k)) return false;
  const id = o === O.CROP ? 'wheat' : o === O.HERB ? 'herb_zx' : o === O.MUSHROOM ? 'mush_stone' : o === O.BERRY ? 'berry' : null; if (!id) return false;
  const n = 1 + (rnd() < sk('gather') * .12 ? 1 : 0) + (o === O.BERRY ? 1 : 0), owned = o === O.CROP && ZN[k] >= 0;
  S.plants[k] = S.t + 1440 + ri(0, 600); addItem(id, n, owned ? 1 : 0); gainSkill('gather', 3);
  log(`你採了${ITEMS[id].n} ×${n}。`);
  if (owned) { const w = witnesses({ roll: 1 }); if (w.length) crime('theft', { value: ITEMS[id].v * n, seenBy: w }); else gainSkill('stealth', 1); }
  return true;
}
function pickup() {
  if (S.over || S.arrest) return;
  const here = S.gitems.filter(g => g.x === P.x && g.y === P.y); let did = harvestAt(K(P.x, P.y)), val = 0;
  if (here.length) {
    const names = [];
    for (const g of here) { const owned = g.z >= 0; if (owned) val += ITEMS[g.id].v * g.n; addItem(g.id, g.n, (owned || g.st) && g.id !== 'gold' ? 1 : 0); names.push(g.id === 'gold' ? `${g.n} 兩銀子` : `${ITEMS[g.id].n}${g.n > 1 ? ' ×' + g.n : ''}`); }
    S.gitems = S.gitems.filter(g => !(g.x === P.x && g.y === P.y));
    log(`你撿起了${names.join('、')}。`, val ? 'crime' : '');
    if (val) { S.stats.stolen += val; const w = witnesses({ roll: 1 }); if (w.length) crime('theft', { value: val, seenBy: w }); else { gainSkill('stealth', 2 + Math.min(5, val / 30 | 0)); log('沒有人注意到。'); } }
    did = true;
  }
  if (did) endTurn(); else log('這裡沒有東西可以撿。');
}
function takeFrom(k, i) {
  const c = S.cont[k], it = c.items[i]; if (!it) return; const owned = c.z >= 0 && !c.free, val = ITEMS[it.id].v * it.n;
  c.items.splice(i, 1); addItem(it.id, it.n, (owned || it.st) && it.id !== 'gold' ? 1 : 0);
  const nm = it.id === 'gold' ? `${it.n} 兩銀子` : ITEMS[it.id].n + (it.n > 1 ? ' ×' + it.n : '');
  if (owned) {
    S.stats.stolen += val; if (c.holy) { addKarma(-5); log('你把手伸進了奉獻箱。良心隱隱作痛。', 'crime'); }
    const w = witnesses({ roll: 1 });
    if (w.length) { log(`你拿走了${nm}。`, 'crime'); crime(c.holy ? 'holy' : 'theft', { value: val, seenBy: w }); } else { gainSkill('stealth', 2 + Math.min(6, val / 40 | 0)); log(`你拿走了${nm}。沒有人看見。`, 'crime'); }
  } else log(`你拿走了${nm}。`);
  endTurn();
}
function putInto(k, idx) { const c = S.cont[k], it = P.inv[idx]; if (!it || ITEMS[it.id].t === 'quest') return; const f = c.items.find(x => x.id === it.id && !!x.st === !!it.st); if (f) f.n += 1; else c.items.push(it.st ? { id: it.id, n: 1, st: 1 } : { id: it.id, n: 1 }); removeItem(idx, 1); UI.refresh(); }
function useBed(k) {
  if (k === K(32, 14) && P.room > S.t) { sleepUntilMorning(); return; }
  log(k === K(32, 14) ? '這是睡鈴亭的客房床位。先找朵莉付房錢吧。' : '這是別人的床。');
}
function sleepUntilMorning() {
  const h = hour(); let mins = (h >= 18 || h < 6) ? ((24 + 6 - h) % 24) * 60 - (S.t % 60) : 480; if (mins <= 0) mins = 480;
  P._away = 1; passTime(mins, { sleep: 1, safe: 1 }); P._away = 0;
  P.hp = maxHp(); unstick(); log('你睡了個好覺,體力完全恢復了。', 'good'); save(); UI.refresh();
}
function interactObj(x, y) {
  const k = K(x, y), o = OB[k];
  switch (o) {
    case O.CHEST: case O.CABINET: { const c = S.cont[k]; if (!c) { log('裡面是空的。'); return; } if (c.lock > 0) UI.lockPrompt('cont', k, c.lock); else UI.container(k); return; }
    case O.BED: return useBed(k);
    case O.BOARD: return UI.board();
    case O.FOUNTAIN: case O.BLOCK:
      return UI.choice('噴水池', '池底閃著許願的人丟下的碎銀。', [
        ['擲入 1 兩銀子許願', () => { if (P.gold < 1) return log('你連一文錢都沒有。'); P.gold--; if (rnd() < .25) { P.hp = Math.min(maxHp(), P.hp + 6); log('銀子沉入池底。你覺得精神一振。', 'good'); } else log('銀子沉入池底。什麼也沒發生,但心情不錯。'); endTurn(); }],
        ['撈池底的碎銀', () => { if (S.flags.scoop === day()) return log('池底已經被你撈乾淨了。'); S.flags.scoop = day(); const n = ri(2, 7); P.gold += n; log(`你捲起袖子,撈了 ${n} 兩濕答答的碎銀。`, 'crime'); const w = witnesses({ roll: 1 }); if (w.length) crime('theft', { value: n, seenBy: w }); else gainSkill('stealth', 1); endTurn(); }],
        ['離開']]);
    case O.ALTAR:
      if (S.flags.pray === day()) return log('你今天已經祈禱過了。');
      S.flags.pray = day(); P.hp = Math.min(maxHp(), P.hp + 8); if (P.karma < 0) addKarma(1); log('你在祭壇前靜靜祈禱,心情平靜了一些。', 'good'); return endTurn();
    case O.WELL: P.sat = Math.min(100, P.sat + 2); log('你喝了一口清涼的井水。'); return endTurn();
    case O.SIGN: return UI.info('路牌', SIGNS[k] || '字跡已經模糊了。');
    case O.TOMB: return UI.info('墓碑', EPITAPHS[(h2(x, y, 3) * EPITAPHS.length) | 0]);
    case O.BERRY: if (!harvestAt(k)) log('野莓已經被採光了。'); else endTurn(); return;
    case O.WIN_H: case O.WIN_S: return log('你貼著窗戶往裡看。' + (isNight() ? '屋裡透出暖黃的光。' : ''));
    case O.COUNTER: return log(isNight() ? '櫃台後面沒有人。店主大概睡了。' : ODEF[o].t);
    default: if (ODEF[o] && ODEF[o].t) log(ODEF[o].t);
  }
}

/* ---------- 玩家行動 ---------- */
function tryMove(dx, dy, atk) {
  if (S.over || S.arrest) return false;
  const nx = P.x + dx, ny = P.y + dy; if (!inb(nx, ny)) return false;
  if (dx) P.fx = dx;
  P.up = dy < 0 ? 1 : 0;
  const e = entAt(nx, ny);
  if (e) {
    if (e.follow && !atk) { swapEnt(P, e); endTurn(); return true; }
    if (isHostile(e) || atk || P.stance) { playerAttack(e); endTurn(); return true; }
    UI.interact(e); return false;
  }
  const k = K(nx, ny), o = OB[k];
  if (GR[k] === G.WATER) { log('水太深,過不去。'); return false; }
  if (o === O.DOOR) {
    const ds = S.doors[k];
    if (!(ds && ds.o)) { const L = lockFor(k); if (L > 0) { UI.lockPrompt('door', k, L); return false; } }
  } else if (o && ODEF[o].b) {
    if (o === O.COUNTER) { const e2 = entAt(nx + dx, ny + dy); if (e2 && e2.k === 'npc' && !isHostile(e2)) { UI.interact(e2); return false; } }
    interactObj(nx, ny); return false;
  }
  moveEnt(P, nx, ny);
  const here = S.gitems.filter(g => g.x === nx && g.y === ny);
  if (here.length) log(`地上有${here.map(g => g.id === 'gold' ? g.n + ' 兩銀子' : ITEMS[g.id].n).join('、')}${here.some(g => g.z >= 0) ? '(別人的東西)' : ''}。`);
  endTurn(); return true;
}
function waitTurn() { if (S.over || S.arrest) return; endTurn(); }
function rest() {
  if (S.over || S.arrest) return; if (dangerNear()) return log('附近有敵人,沒辦法休息。', 'bad');
  log('你坐下來休息了一會兒。'); if (passTime(60, {})) P.hp = Math.min(maxHp(), P.hp + 4); UI.refresh();
}
function dangerNear() { for (const e of S.ents) if (!e.dead && isHostile(e) && mdist(e, P) <= 6 && los(e.x, e.y, P.x, P.y)) return true; return false; }
function endTurn(mins) { passTime(mins || 2, {}); }
function passTime(mins, o) {
  o = o || {}; const steps = Math.max(1, Math.round(mins / 2)); let ok = true;
  for (let i = 0; i < steps; i++) {
    S.t += 2; tickPlayer(o);
    const es = S.ents; for (let j = 0; j < es.length; j++) { const e = es[j]; if (!e.dead) npcTurn(e); if (S.over) break; }
    if (S.t % 1440 === 360) dawn();
    if (S.t % 1440 === 1260 && !o.safe) log('夜幕降臨,家家戶戶鎖上了門。', 'sys');
    if (S.over || S.arrest) { ok = false; break; }
    if (steps > 1 && !o.safe && dangerNear()) { log('有危險靠近,你停了下來。', 'bad'); ok = false; break; }
  }
  if (!S.over) trespassCheck();
  S.turn = (S.turn || 0) + 1; if (S.turn % 20 === 0) save();
  UI.refresh(); return ok;
}
function tickPlayer(o) {
  if (S.t % 16 === 0) P.sat = Math.max(0, P.sat - (o.sleep ? .5 : 1));
  if (P.sat <= 0) { if (S.t % 10 === 0) { P.hp--; if (S.t % 60 === 0) log('你餓得頭昏眼花。快找點東西吃!', 'bad'); if (P.hp <= 0) playerDie('飢餓'); } }
  else if (P.hp < maxHp() && S.t % (o.sleep ? 6 : 30) === 0 && P.sat > 20) P.hp++;
  if (P.shadow > 0) { P.shadow--; if (P.shadow === 0) log('影行藥水的效果消失了。'); }
}
function dawn() {
  restock(); S.doors = {}; newOffers();
  for (const k in S.cont) { const c = S.cont[k]; if (c.lock0) c.lock = c.lock0; }
  for (const e of S.ents) {
    if (e.k === 'npc' && !e.dead && e.gold < 20) e.gold += ri(5, 25);
    if (e.k === 'ani' && !e.dead && DEF[e.def].hen && !e.inv.length) e.inv.push({ id: 'egg', n: 1 });
    if (!e.dead) continue;
    const need = e.k === 'npc' ? (DEF[e.def].guard ? 1440 : 2880) : 1200;
    if (S.t - e.deadT < need) continue;
    e.dead = 0; e.hp = e.mhp; e.anger = 0; e._path = null;
    if (e.k === 'mon') { const m = MONSTERS[e.mon]; e.x = e.hx; e.y = e.hy; e.inv = rollLoot(m.loot); e.gold = ri(m.gold[0], m.gold[1]); e.st = 'h'; if (e.mon === 'boss') { e.dead = 1; e.deadT = S.t + 1e9; } }
    else { const d = DEF[e.def]; e.x = d.pos[0]; e.y = d.pos[1]; e.st = 'n'; if (e.k === 'npc') { e.inv = rollLoot(d.loot); e.gold = ri(d.gold[0], d.gold[1]); e.aff = Math.min(e.aff, -50); } }
    if ((P.x === e.x && P.y === e.y) || S.ents.some(x => x !== e && !x.dead && x.x === e.x && x.y === e.y)) { e.dead = 1; }
  }
  for (const k in S.plants) if (S.plants[k] <= S.t) delete S.plants[k];
  if (!P._away) log(`第 ${day()} 天。晨鈴響起,霧鈴鎮醒了過來。`, 'sys');
}

/* ---------- NPC AI ---------- */
function inHours(h, r) { return r[0] < r[1] ? (h >= r[0] && h < r[1]) : (h >= r[0] || h < r[1]); }
function anchorOf(d, h) { let a = d.sched[d.sched.length - 1]; for (const s of d.sched) if (s[0] <= h) a = s; else break; return a; }
function npcTurn(e) {
  if (e.hp < e.mhp && S.t % 20 === 0 && e.st !== 'h') e.hp++;
  if (e.k === 'mon') return monTurn(e);
  if (e.follow) return followTurn(e);
  const d = DEF[e.def], away = P._away;
  if (e.k === 'ani') {
    if (e.st === 'f') { if (--e.anger <= 0) e.st = 'n'; else fleeStep(e); return; }
    if (rnd() < .3) wander(e, d.pos[0], d.pos[1], d.rad); return;
  }
  if (d.guard) {
    if (P.wanted && !away) e.st = 'h'; else if (e.st === 'h' && !(e.anger > 0)) e.st = 'n';
    if (!P.wanted && !away && P.karma <= -40 && e.st !== 's' && mdist(e, P) <= 7 && los(e.x, e.y, P.x, P.y)) {
      P.wanted = 1; P.bounty = Math.max(P.bounty, 200); e.st = 'h'; UI.emote(e, '!'); log(`${d.n}:「是那個惡名昭彰的傢伙!拿下!」`, 'npc'); UI.stopAuto();
    }
  }
  if (e.st === 'h' && !away) {
    if (!d.guard || !P.wanted) { if (--e.anger <= 0) { e.st = 'n'; return; } }
    if (mdist(e, P) === 1) {
      if (d.guard && P.wanted && !P.resist) { if (!S.arrest) { S.arrest = e.id; UI.arrest(e); } return; }
      attack(e, P); return;
    }
    if (d.guard && rnd() < .06 && mdist(e, P) < 9) UI.emote(e, pick(GENERIC.guardChase));
    stepTo(e, P.x, P.y); return;
  }
  if (e.st === 'f' && !away) { if (--e.anger <= 0 || mdist(e, P) > 13) { e.st = 'n'; return; } fleeStep(e); if (rnd() < .12) UI.emote(e, pick(GENERIC.scared)); return; }
  const h = hour();
  if (d.sleep && inHours(h, d.sleep) && !(e.awake > S.t)) {
    const b = d.bed || d.pos;
    if (e.x === b[0] && e.y === b[1]) { e.st = 's'; return; }
    if (e.st === 's') e.st = 'n';
    e._bed = K(b[0], b[1]); stepTo(e, b[0], b[1]); return;
  }
  if (e.st === 's') e.st = 'n';
  const a = anchorOf(d, h), dd = Math.abs(e.x - a[1]) + Math.abs(e.y - a[2]);
  if (dd > a[3]) { stepTo(e, a[1], a[2]); return; }
  if (a[3] > 0 && rnd() < (d.lively ? .7 : .2)) wander(e, a[1], a[2], a[3]);
}
function monTurn(e) {
  const dh = Math.abs(e.x - e.hx) + Math.abs(e.y - e.hy);
  let tgt = null, td = 99;
  if (!P._away) {
    const dp = mdist(e, P); if (dp <= 6 && P.x >= 48 && los(e.x, e.y, P.x, P.y)) { tgt = P; td = dp; }
    for (const o of S.ents) { if (o.dead || !o.follow) continue; const dd = mdist(e, o); if (dd < td && dd <= 4) { tgt = o; td = dd; } }
  }
  if (tgt && dh <= 12) { if (td === 1) attack(e, tgt); else stepTo(e, tgt.x, tgt.y); return; }
  if (dh > 4) { stepTo(e, e.hx, e.hy); return; }
  if (rnd() < .3) wander(e, e.hx, e.hy, 4);
}
function followTurn(e) {
  const d = DEF[e.def];
  if (e.mercUntil && S.t >= e.mercUntil) { e.follow = 0; e.mercUntil = 0; log(`${d.n}:「合約到期了。後會有期。」`, 'npc'); return; }
  if (P._away) return;
  let best = null, bd = 99;
  for (const o of S.ents) { if (o.dead || o === e || !isHostile(o) || mdist(o, P) > 6) continue; const de = mdist(o, e); if (de < bd) { bd = de; best = o; } }
  if (best) { if (bd === 1) attack(e, best); else stepTo(e, best.x, best.y); return; }
  if (mdist(e, P) > 2) stepTo(e, P.x, P.y);
}

/* ---------- 對話與服務 ---------- */
const AFF_GIFT = { marlen: ['bread', 2], hogan: ['offblade', 1], dori: ['ration', 2], weiss: ['pot_hp', 1], korin: ['pot_hp', 2], oren: ['ring', 1], grey: ['leather', 1], lily: ['amulet', 1], anpo: ['bread', 3], rat: ['shadow', 1], aro: ['ration', 3], buck: ['egg', 4], theo: ['amulet', 1] };
function talkLine(e) {
  const d = DEF[e.def];
  if (e.k === 'ani') return pick(d.lines);
  if (P.wanted && !d.guard && !d.fence) return pick(GENERIC.scared);
  if (P.karma <= -30 && !d.fence && rnd() < .6) return pick(GENERIC.disgust);
  if (e.talkDay !== day()) { e.talkDay = day(); e.aff = Math.min(100, e.aff + 2); }
  if (e.aff >= 30 && d.warm && rnd() < .55) return pick(d.warm);
  return pick(d.lines);
}
function affReward(e) {
  if (e.aff < 50 || e.gifted || e.k !== 'npc') return;
  e.gifted = 1; const g = AFF_GIFT[e.def] || ['bread', 2]; addItem(g[0], g[1]);
  log(`${eName(e)}:「這個送你,謝謝你一直以來的照顧。」你收到了${ITEMS[g[0]].n}${g[1] > 1 ? ' ×' + g[1] : ''}。`, 'good');
}
function giveGift(e, idx) {
  const it = P.inv[idx]; if (!it) return; const I = ITEMS[it.id], d = DEF[e.def];
  if (I.t === 'quest') return log('這個不能送人。');
  if (e.k === 'ani') {
    if (I.t !== 'food' && it.id !== 'meat') return log(`${d.n}聞了聞${I.n},沒有興趣。`);
    removeItem(idx, 1); e.aff += d.pet ? 20 : 8; UI.emote(e, '♥'); log(`${d.n}開心地吃掉了${I.n}。`, 'good');
    if (d.pet && e.aff >= 40 && !e.follow) { e.follow = 1; e.st = 'n'; log('阿福決定跟著你了!牠會幫你咬敵人。', 'good'); }
    return endTurn();
  }
  let v = I.gift || (I.t === 'food' ? 3 : I.t === 'potion' ? 5 : 1); if (d.beggar && I.t === 'food') v = 8;
  removeItem(idx, 1); e.aff = Math.min(100, e.aff + v);
  const f = e.inv.find(x => x.id === it.id); if (f) f.n++; else e.inv.push({ id: it.id, n: 1 });
  if (v >= 5) UI.emote(e, '♥');
  log(`你把${I.n}送給了${d.n}。${v >= 10 ? '對方非常高興!' : v >= 5 ? '對方很開心。' : '對方收下了。'}`, 'good');
  affReward(e); endTurn();
}
function buyPrice(e, id) { const sh = SHOPS[DEF[e.def].shop]; let m = 1.5 - Math.min(.4, sk('barter') * .03); if (e.aff >= 30) m -= .1; if (sh.fence) m += .3; return Math.max(1, Math.ceil(ITEMS[id].v * m)); }
function sellPrice(e, it) { let m = .35 + Math.min(.3, sk('barter') * .03); if (e.aff >= 30) m += .05; if (it.st) m *= .7; return Math.max(1, Math.floor(ITEMS[it.id].v * m)); }
function canTrade(e) { const d = DEF[e.def]; if (!d.shop) return '對方不做買賣。'; if (!d.fence && P.karma <= -30) return '「我不跟你這種人做生意。」'; if (P.wanted && !d.fence) return '「守、守衛正在找你!別連累我!」'; return ''; }
function buy(e, i) {
  const st = S.shops[DEF[e.def].shop], s = st[i]; if (!s || s.n <= 0) return; const p = buyPrice(e, s.id);
  if (P.gold < p) return log('銀兩不夠。');
  P.gold -= p; e.gold += p; s.n--; if (s.n <= 0) st.splice(i, 1); addItem(s.id, 1); gainSkill('barter', 1 + Math.min(4, p / 40 | 0)); UI.refresh();
}
function sell(e, idx) {
  const it = P.inv[idx]; if (!it) return; const I = ITEMS[it.id], d = DEF[e.def];
  if (I.t === 'quest') return log('這個不能賣。');
  if (it.st && !d.fence) return log(`${d.n}:「這東西來路不明吧?我不收。」`, 'npc');
  const p = sellPrice(e, it); P.gold += p; gainSkill('barter', 1 + Math.min(4, p / 40 | 0));
  if (!it.st) { const st = S.shops[d.shop], f = st.find(x => x.id === it.id); if (f) f.n++; else st.push({ id: it.id, n: 1 }); }
  removeItem(idx, 1); UI.refresh();
}
function rentRoom(e) {
  if (P.wanted) return log('朵莉:「守衛正在找你,我可不敢收留。」', 'npc');
  if (P.gold < 30) return log('朵莉:「三十兩,少一文都不行。」', 'npc');
  P.gold -= 30; e.gold += 30; P.room = S.t + 1440; P.x = ROOM_POS[0]; P.y = ROOM_POS[1];
  log('你付了 30 兩,走進客房倒頭就睡。', 'sys'); sleepUntilMorning();
}
function priestHeal(e) { if (P.hp >= maxHp()) return log('薇絲:「你看起來很健康。」', 'npc'); if (P.gold < 40) return log('薇絲:「治療需要 40 兩的奉獻……抱歉。」', 'npc'); P.gold -= 40; P.hp = maxHp(); log('薇絲低聲祈禱,你的傷口癒合了。', 'good'); endTurn(10); }
function donate(e) { if (P.gold < 100) return log('你沒有 100 兩可以奉獻。'); P.gold -= 100; addKarma(5); e.aff = Math.min(100, e.aff + 5); log('你奉獻了 100 兩。鎮上的人會記得這件事。', 'good'); affReward(e); UI.refresh(); }
function hireMerc(e) { if (e.follow) return; if (P.gold < 200) return log('卡珊:「兩百兩。沒錢免談。」', 'npc'); P.gold -= 200; e.gold += 200; e.follow = 1; e.mercUntil = S.t + 4320; e.st = 'n'; log('卡珊收下銀子:「三天。走吧。」', 'good'); UI.refresh(); }
function alms(e) {
  if (P.gold < 10) return log('你自己也沒幾個錢。'); P.gold -= 10; e.gold += 10; e.aff = Math.min(100, e.aff + 4);
  if (S.flags.almsDay !== day()) { S.flags.almsDay = day(); S.flags.alms = 0; }
  if (S.flags.alms < 3) { S.flags.alms++; addKarma(1); }
  log('老蘇:「好心人會有好報的……」', 'npc'); affReward(e); UI.refresh();
}
function song(e) { if (P.gold < 5) return log('萊爾:「沒有銀子,就沒有歌。」', 'npc'); P.gold -= 5; e.gold += 5; e.aff = Math.min(100, e.aff + 1); log(`萊爾撥動琴弦:${pick(SONGS)}`, 'npc'); P.hp = Math.min(maxHp(), P.hp + 3); endTurn(10); }
function wakeUp(e) { e.st = 'n'; e.awake = S.t + 90; e.aff = Math.max(-100, e.aff - 3); log(`${eName(e)}:「${pick(GENERIC.woke)}」`, 'npc'); endTurn(); }

/* ---------- 委託 ---------- */
const QGEN = [
  () => ({ t: 'hunt', mon: 'slime', n: 3, r: 60, title: '清除史萊姆', desc: '東郊草原的史萊姆又氾濫了。消滅 3 隻。' }),
  () => ({ t: 'hunt', mon: 'wolf', n: 2, r: 130, title: '驅逐狼群', desc: '過橋後的森林有灰狼傷人。獵殺 2 隻。' }),
  () => ({ t: 'hunt', mon: 'skel', n: 1, r: 150, title: '遺跡的骸骨', desc: '東南方的古老遺跡有骸骨遊蕩。消滅 1 具。' }),
  () => ({ t: 'hunt', mon: 'bandit', n: 2, r: 160, title: '掃蕩盜賊', desc: '森林北邊的營地窩藏盜賊。解決 2 人。' }),
  () => ({ t: 'gather', item: 'herb', n: 4, to: 'korin', r: 55, title: '藥草短缺', desc: '藥師柯苓需要 4 株藥草。' }),
  () => ({ t: 'gather', item: 'mushroom', n: 3, to: 'dori', r: 50, title: '蘑菇濃湯', desc: '睡鈴亭的朵莉要 3 朵蘑菇煮湯。' }),
  () => ({ t: 'gather', item: 'jelly', n: 3, to: 'korin', r: 65, title: '凝膠收購', desc: '柯苓收購 3 份史萊姆凝膠。' }),
  () => ({ t: 'gather', item: 'pelt', n: 1, to: 'hogan', r: 75, title: '一張好皮', desc: '老霍要 1 張狼皮包劍柄。' }),
  () => { const to = pick(['anpo', 'buck', 'aro', 'mort', 'theo', 'dori', 'weiss']); return { t: 'deliver', to, r: 40, title: '代送包裹', desc: `把包裹親手交給${DEF[to].n}。` }; }
];
function newOffers() { S.quests.offers = QGEN.slice().sort(() => rnd() - .5).slice(0, 3).map(f => { const q = f(); q.id = S.uid++; return q; }); }
function acceptQuest(i) {
  if (S.quests.active.length >= 4) return log('你手上的委託太多了,先完成幾件吧。');
  const q = S.quests.offers.splice(i, 1)[0]; if (!q) return; q.p = 0; S.quests.active.push(q); if (q.t === 'deliver') addItem('parcel', 1);
  log(`接下委託:「${q.title}」`, 'good'); UI.refresh();
}
function questReward(q) { P.gold += q.r; addKarma(2); gainExp(15 + (q.r / 10 | 0)); S.quests.done++; S.quests.active = S.quests.active.filter(x => x !== q); log(`完成委託「${q.title}」!獲得 ${q.r} 金幣。`, 'good'); UI.refresh(); }
function questsFor(e) { return S.quests.active.filter(q => (q.t === 'gather' || q.t === 'deliver') && q.to === e.def); }
function turnIn(e, q) {
  if (q.t === 'gather') { if (countItem(q.item) < q.n) return log(`${eName(e)}:「數量還不夠呢。要 ${q.n} 個。」`, 'npc'); takeItems(q.item, q.n); }
  else { if (!countItem('parcel')) { S.quests.active = S.quests.active.filter(x => x !== q); return log('包裹不見了……這件委託失敗了。', 'bad'); } takeItems('parcel', 1); }
  e.aff = Math.min(100, e.aff + 8); log(`${eName(e)}:「太好了,謝謝你!」`, 'npc'); questReward(q); affReward(e);
}
function abandonQuest(q) { S.quests.active = S.quests.active.filter(x => x !== q); if (q.t === 'deliver') takeItems('parcel', 1); log(`你放棄了委託「${q.title}」。`); UI.refresh(); }

/* ---------- 逮捕 ---------- */
function jailHours() { return clamp(Math.ceil(P.bounty / 40), 6, 48); }
function bribeCost() { return Math.ceil(P.bounty * .5); }
function bribeChance() { return clamp(25 + sk('barter') * 8, 10, 85); }
function resolveArrest(kind) {
  S.arrest = null;
  if (kind === 'pay') { P.gold -= P.bounty; log(`你繳了 ${P.bounty} 兩的罰金。`, 'sys'); confiscate(); clearWanted(); addKarma(1); }
  else if (kind === 'jail') {
    const h = jailHours(); confiscate(); clearWanted(); P.karma = Math.max(P.karma + 8, -35);
    P.x = JAIL_POS[0]; P.y = JAIL_POS[1]; P._away = 1; passTime(h * 60, { sleep: 1, safe: 1 }); P._away = 0; unstick();
    P.hp = Math.max(P.hp, Math.floor(maxHp() / 2)); P.sat = Math.max(P.sat, 30);
    log(`你在牢裡蹲了 ${h} 小時。出來的時候,天色已經不一樣了。`, 'sys');
  } else if (kind === 'bribe') {
    const c = bribeCost();
    if (rnd() * 100 < bribeChance()) { P.gold -= c; log(`守衛掂了掂錢袋:「……我什麼都沒看見。」(-${c} 兩)`, 'crime'); gainSkill('barter', 8); clearWanted(); }
    else { P.gold -= Math.floor(c / 2); P.resist = 1; P.bounty += 50; addKarma(-2); log('守衛收下一半的錢,然後拔出了武器:「還想賄賂?罪加一等!」', 'bad'); }
  } else { P.resist = 1; P.bounty += 60; addKarma(-2); log('你拒絕束手就擒。守衛們舉起了長戟!', 'bad'); }
  save(); UI.refresh();
}
function surrender() {
  if (!P.wanted) return;
  const g = S.ents.find(e => !e.dead && e.k === 'npc' && DEF[e.def].guard && mdist(e, P) <= 4);
  if (!g) return log('附近沒有守衛可以投降。');
  P.resist = 0; S.arrest = g.id; UI.arrest(g, true);
}
/* ---------- 特殊委託 ---------- */
function fenceJob() {
  const f = S.flags;
  if (!f.crest) { f.crest = 1; log('灰鼠:「男爵府臥室的箱子裡有一枚家徽。帶來給我,六百金幣。門和箱子都上了好鎖,自己想辦法。」', 'npc'); }
  else if (f.crest === 1) {
    if (!countItem('crest')) return log('灰鼠:「家徽呢?空手來就別浪費我的時間。」', 'npc');
    takeItems('crest', 1); P.gold += 600; f.crest = 2; addKarma(-5); gainSkill('barter', 10); gainExp(60);
    log('灰鼠對著燭光端詳家徽,笑了:「合作愉快。」你拿到了 600 金幣。', 'good');
  }
  UI.refresh();
}
function captainJob() {
  const f = S.flags;
  if (f.bossDead && f.boss !== 2) { f.boss = 2; P.gold += 400; addKarma(10); gainExp(60); log('葛雷隊長:「薩奇死了?……幹得好。這是四百金幣的賞金。」', 'good'); }
  else if (!f.boss) { f.boss = 1; log('葛雷隊長:「森林北邊的盜賊頭子獨眼薩奇,賞金四百金幣。過了橋沿小路往北走。別一個人去送死。」', 'npc'); }
  else if (f.boss === 1) log('葛雷隊長:「薩奇還活著。等你提著好消息回來。」', 'npc');
  UI.refresh();
}
