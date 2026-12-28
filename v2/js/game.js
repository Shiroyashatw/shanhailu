'use strict';
/* 遊戲狀態、回合、AI、犯罪與戰鬥 */
let S = null, P = null;
const SAVE_KEY = 'shanhailu2.save.v2';   // V2-D 換了人物模型，舊的第二版存檔不讀
const UI = { log() {}, float() {}, emote() {}, anim() {}, bump() {}, flash() {}, refresh() {}, interact() {}, lockPrompt() {}, arrest() {}, jail() {}, death() {}, container() {}, choice() {}, info() {}, stopAuto() {} };
const DEF = {}; NPCS.forEach(d => DEF[d.id] = d); ANIMALS.forEach(d => DEF[d.id] = d);
const rnd = Math.random;
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = (a) => a[Math.floor(rnd() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mdist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];

// 同一下（同一段程式，例如一手、睡一覺）進來的幾行算一批（訊息列只留最要緊的三行，hud2.js）；不存檔
const LOG_BATCH = new WeakMap(); let LOG_B = 0, LOG_BQ = false;
function log(t, c) { const m = { t, c: c || '' }; if (!LOG_BQ) { LOG_BQ = true; LOG_B++; queueMicrotask(() => { LOG_BQ = false; }); } LOG_BATCH.set(m, LOG_B); S.log.push(m); if (S.log.length > 90) S.log.shift(); UI.log(); }
const hour = () => Math.floor(S.t / 60) % 24, day = () => Math.floor(S.t / 1440) + 1;
const isNight = () => { const h = hour(); return h >= 21 || h < 6; };
// shortcut: 霧鈴鎮七技能已換成舊版熟練度，賄賂的公式還用 1 級起的刻度，這裡把熟練度每 10 點折成 1 級；換成舊版算式後刪（扒竊、潛行、開鎖已改用 hand.js 的舊版算式，採集用採藥熟練）
const SK_PROF = { barter: 'yi' };
const sk = (k) => 1 + Math.floor(profLv(SK_PROF[k]) / 10);
const eName = (e) => e.k === 'mon' ? (e.yp ? ypName(e) : FOE[e.mon].name) : DEF[e.def].n;
const eRole = (e) => e.k === 'mon' ? '怪物' : DEF[e.def].role;
const eLook = (e) => e.k === 'mon' ? foeLook(e.mon) : e.k === 'ani' ? { spr: DEF[e.def].spr, fur: DEF[e.def].fur } : lookOf(e);   // 人的樣子由 look_who.js 推出來
const isHostile = (e) => e.k === 'mon' || e.st === 'h';
// 善惡與通緝在 law.js（karmaName、addKarma 也在那裡）

/* ---------- 建立 ---------- */
function rollLoot(l) { const inv = []; for (const [id, p] of l || []) if (rnd() < p) { const f = inv.find(i => i.id === id); if (f) f.n++; else inv.push({ id, n: 1 }); } return inv; }
function mkNpc(d) { const mhp = 10 + d.lvl * 6; return { id: d.id, k: 'npc', def: d.id, x: d.pos[0], y: d.pos[1], hp: mhp, mhp, lvl: d.lvl, gold: 0, inv: [], aff: 0, st: 'n', anger: 0, fx: 1 }; }
function mkAni(d) { const mhp = 6 + d.lvl * 4; return { id: d.id, k: 'ani', def: d.id, x: d.pos[0], y: d.pos[1], hp: mhp, mhp, lvl: d.lvl, gold: 0, inv: d.hen ? [{ id: 'egg', n: 1 }] : [], aff: 0, st: 'n', anger: 0, fx: 1 }; }
// shortcut: 鎮民、差役、牲畜還用 statOf 的暫代數值，打到玩家的傷害 ×HURT_SCALE；野外的敵人已經讀舊版 ENEMIES
const HURT_SCALE = 2.2;
// 野外的敵人：bar 是行動條、pi 是意圖循環（ENEMIES[].pat）走到第幾格
function mkMon(type, x, y, i) { const m = FOE[type]; return { id: 'm' + i, k: 'mon', mon: type, x, y, hx: x, hy: y, hp: m.hp, mhp: m.hp, lvl: Math.round(m.lv / 5), gold: m.silver ? ri(m.silver[0], m.silver[1]) : 0, inv: [], st: 'h', fx: 1, bar: 0, pi: ri(0, m.pat.length - 1) }; }
function spawnFoe(type, x, y) { const e = mkMon(type, x, y, 's' + S.t + '_' + S.ents.length); S.ents.push(e); return e; }
const KILL_HOOKS = [];   // 玩家(或同伴)殺死東西時通知:f(e)。在遺物掉到地上之前叫,可以往 e.inv 塞戰利品
function newGame() {
  mapArrays('wild');   // 換地圖（maps.js）
  // 舊版 applyOrigin 開局是金創藥水 2、乾餅 2；乾餅 2 → 4：試玩一天吃掉約 3.7 個，2 個第二天就斷糧
  S = { v: 3, t: 480, turn: 0, uid: 1, player: { id: 'player', name: SHL_DATA.NAME_DEFAULT.sur + SHL_DATA.NAME_DEFAULT.given, x: START_POS[0], y: START_POS[1], hp: 80, sat: 80, gold: 60, karma: 0, wanted: 0, inv: [{ id: 'bread', n: 4 }, { id: 'pot_hp', n: 2 }, { id: 'pick', n: 1 }], shadow: 0, room: 0, stance: 0, fx: 1, tres: 0 },
    ents: [], doors: {}, cont: {}, plants: {}, gitems: [], log: [], flags: {}, stats: { stolen: 0, kills: 0, caught: 0 }, shops: {}, over: null, arrest: null };
  P = Object.assign(S.player, newChar()); magicFix(); sickFix(); mistFix(); skFix();
  for (const id of SHL_DATA.ORIGINS[0].gear) { addItem(id, 1); equip(id); }   // 平民開局的鏽刃、布衣
  S.log.length = 0;
  S.npc = null; npcFix();   // 職位與人（npcs.js）：DEF 換回開局那一班人
  NPCS.forEach(d => S.ents.push(mkNpc(d))); folkTick(); ANIMALS.forEach(d => S.ents.push(mkAni(d)));
  beastInit();   // 野外的窩（beast.js）
  for (const k in CONT_INIT) { const c = CONT_INIT[k]; S.cont[k] = { items: c.items.map(([id, n]) => ({ id, n: Array.isArray(n) ? ri(n[0], n[1]) : n })), lock: c.lock, lock0: c.lock, z: c.z, free: c.free || 0, holy: c.holy || 0, evid: c.evid || 0 }; }
  S.gitems = GITEM_INIT.map(g => ({ x: g.x, y: g.y, id: g.id, n: g.n, z: g.z }));
  restock(); questFix(); fireSync(); if (typeof coachSync === 'function') coachSync();   // 南門外乘黃車的車把式（map_guandao.js）
  log(`你背著行囊，來到了${TOWN_NAME}。`, 'sys');
  log('口袋裡只有 60 兩銀子。在這裡要當好人還是壞人，由你決定。', 'sys');
}
function serialize() { return JSON.stringify(S, (k, v) => k[0] === '_' ? undefined : v); }
// 存不了（空間滿了、不讓存）照常玩；說一次，存成功了才再說（7L）
let SAVE_FAIL = 0;
function save() { try { localStorage.setItem(SAVE_KEY, serialize()); SAVE_FAIL = 0; } catch (e) { console.warn('存檔失敗', e); if (!SAVE_FAIL++) log('存不了檔：瀏覽器的存放空間滿了，或不讓網頁存東西。遊戲照常玩，但關掉網頁就沒了。', 'bad'); } }
// 讀不進來：丟的錯印在主控台，S、P 換回讀之前的那一局（7L）
function loadState(o) { const S0 = S; try { if (typeof o === 'string') o = JSON.parse(o); if (!o || o.v !== 3 || !o.player || !o.ents) return false; S = o; P = S.player; mapLoad();   // 地圖陣列換成存檔那張（maps.js）
  const W = onWild() ? S.ents : S.maps.wild.ents; for (const d of NPCS) if (!W.some(e => e.def === d.id)) W.push(mkNpc(d));   // 後來加的人（岔口黑攤的攤主），舊存檔沒有就補上
  for (const id in SHOPS) if (!S.shops[id]) S.shops[id] = SHOPS[id].stock.map(([i, n]) => ({ id: i, n }));
  npcFix(); questFix(); fireSync(); trapSync(); magicFix(); sickFix(); mistFix(); for (const p of SHL_DATA.PROFS) if (!P.prof[p.id]) P.prof[p.id] = { lv: 0, xp: 0 };   // 後來加的熟練（打造、製符、製皮），舊存檔補上
  skFix();   // 本事（skill.js）：沒有 P.sk 的舊檔一次轉好、技能列定下來
  return true; } catch (e) { console.error('讀檔失敗', e); if (S0 && S !== S0) { S = S0; P = S.player; try { mapLoad(); } catch (e2) { /* 換回來的那一局本來就讀得動 */ } } return false; } }

/* ---------- 背包 ---------- */
// q：品級（items.js）。同一種東西，贓的種類（st：1 或記號，black.js MARKS）、品級不同就分開疊；q 低於材料的基本品級時當基本品級
// sd：記號記上的日子（black.js 放滿天數會淡掉）；併進舊的那疊時從新算
// lk：落款（guild_work.js；1 匠印、−1 不落款），不同的分開疊
// x：{ af 詞綴, u 未鑑定 }（affix.js ixOf）；有的一件一格，不疊
function addItem(id, n, st, q, lk, x) {
  if (id === 'gold') { P.gold += n; return; }
  st = st || 0; lk = lk || 0; q = gradeOf({ id, q }); const f = !x && P.inv.find(i => i.id === id && (i.st || 0) === st && gradeOf(i) === q && (i.lk || 0) === lk && !ixOf(i)); if (f) { f.n += n; if (st) f.sd = day(); return; }
  const it = Object.assign({ id, n }, x); if (st) { it.st = st; it.sd = day(); } if (q !== 'white') it.q = q; if (lk) it.lk = lk; P.inv.push(it);
}
// q 省略＝不分品級
function countItem(id, q) { let c = 0; for (const i of P.inv) if (i.id === id && (!q || gradeOf(i) === q)) c += i.n; return c; }
function removeItem(idx, n) { const it = P.inv[idx]; if (!it) return; it.n -= n; if (it.n <= 0) P.inv.splice(idx, 1); fixEq(); }
// 扣東西（製作、委託交付、生火…）：先扣乾淨的、品級低的；q 指定只扣那一級
function takeItems(id, n, q) {
  const ord = P.inv.map((it, i) => i).filter(i => P.inv[i].id === id && (!q || gradeOf(P.inv[i]) === q)).sort((a, b) => (!!P.inv[a].st - !!P.inv[b].st) || (gIdx(gradeOf(P.inv[a])) - gIdx(gradeOf(P.inv[b]))) || (!!ixOf(P.inv[a]) - !!ixOf(P.inv[b])) || b - a);   // 帶詞綴的最後扣
  for (const i of ord.map(i => P.inv[i])) { if (n <= 0) break; const t = Math.min(n, i.n); n -= t; removeItem(P.inv.indexOf(i), t); }
}
// 技能欄、撞上去用的那一疊：同上，乾淨的、品級低的先用
function invPick(id) { let b = -1; P.inv.forEach((it, i) => { if (it.id === id && (b < 0 || (!!it.st - !!P.inv[b].st || gIdx(gradeOf(it)) - gIdx(gradeOf(P.inv[b]))) < 0)) b = i; }); return b; }
function useItem(idx) {
  const it = P.inv[idx]; if (!it) return; const I = itemOf(it);   // 良品以上的藥與食物效果較好（items.js）
  if (lightUse(it.id)) return;   // 提燈、火把（dun.js）
  if (sickRaw(idx)) return;   // 生吃（sick.js）
  if (it.id === 'road_pack') return openPack(idx);   // 打開無主包袱（stall.js）
  if (toolUse(idx)) return;   // 淬毒油、捕獸夾、符筆匣、撒敵的藥（tools.js）
  if (I.fu) return useFu(idx);
  if (I.t === 'scroll') return readScroll(idx);   // 殘卷、殘頁（magic.js）   // 定魄符、護身符（combat.js）
  if (I.slot) { if (!it.u && eqCount(it.id, it) >= invCount(it)) unequip(EQ_SLOTS.find(s => P.eq[s] === it.id && ivKey(slotIt(s)) === ivKey(it))); else equip(it.id, it.q, it); UI.refresh(); return; }
  if (!(I.sat || I.heal || I.fat || I.buff || I.cure || I.cold || I.corrupt || I.anshen)) return log(`${I.n}現在用不上。`);
  // 舊版 useItem：金創藥水加煉藥熟練、烤肉乾糧加烹食熟練
  const heal = (I.heal || 0) + (it.id === 'pot_hp' ? Math.round(profLv('yao') * 0.3) : 0), food = Math.round(((I.sat || 0) + (it.id === 'ration' ? Math.round(profLv('peng') * 0.2) : 0)) * sickFx().eat), fx = [];
  if (heal) { P.hp = Math.min(maxHp(), P.hp + heal); fx.push('生命 +' + heal); }
  if (I.fat) { P.fat = clamp(P.fat + I.fat, 0, 100); fx.push('疲累 ' + (I.fat > 0 ? '+' : '') + I.fat); }
  if (food) { P.sat = Math.min(100, P.sat + food); fx.push('飽食 +' + food); }
  craftUse(I, fx);   // 解毒、寒意（craft.js）
  if (I.buff === 'shadow') { P.shadow = 90; log('你喝下影行藥水，腳步聲消失了。', 'crime'); }
  else log(`${I.t === 'food' ? '吃下' : '服下'}${I.n}，${fx.join('、')}。`, 'good');
  sickMed(it.id);   // 對症的藥、處理傷口（sick.js）
  removeItem(idx, 1); passTime(2, { w: actW('item') });
}
function dropItem(idx) { const it = P.inv[idx]; if (!it) return; S.gitems.push(Object.assign({ x: P.x, y: P.y, id: it.id, n: it.n, z: -1, st: it.st || 0, q: it.q }, it.lk && { lk: it.lk }, ixOf(it))); log(`你放下了${itemName(it)}。`); removeItem(idx, it.n); UI.refresh(); }

/* ---------- 地形與視線 ---------- */
function entAt(x, y) { const es = S.ents; for (let i = 0; i < es.length; i++) { const e = es[i]; if (!e.dead && e.x === x && e.y === y) return e; } return null; }
function plantGone(k) { return S.plants[k] > S.t; }
function passable(x, y, e) {
  if (!inb(x, y)) return false; const k = K(x, y); if (GR[k] === G.WATER || GR[k] === G.DEEP) return false;
  if (e && e.rf && (BIN[k] >= 0 || GR[k] === G.FIELD || OB[k] === O.DOOR)) return false;   // 過路的人（road_folk.js）不進屋、不踩田
  const o = OB[k]; if (!o || nodeHidden(k)) return true;   // 今天沒長出來的採集點當作空地（gather.js）
  if (o === O.DOOR) return e ? e.k !== 'mon' : doorOpenFor(k);
  if (o === O.BED && e && e._bed === k) return true;
  if (o === O.BUSH && inTown(x, y)) return true;   // 鎮上的矮叢走得過去（V2-UC；野外的灌木照舊擋路）
  if ((o >= O.TRAP_ROCK && o <= O.TRAP_TRIP) || ODEF[o].trap) return !!e;
  if (o === O.BURNT && ST_WALLK.has(k)) return false;   // 燒塌的店：原本是牆的那一圈瓦礫照樣擋路（stir.js）   // 察覺了的陷阱：擋你（撞上去出選單），怪照走（dun_room.js）
  return !ODEF[o].b;
}
function passMon(x, y, e) { return !inTown(x, y) && passable(x, y, e); }
function lockFor(k) {
  const d = DOORS[k]; if (!d) return 0; const ds = S.doors[k]; if (ds && ds.p) return 0;
  if (d.inner) { if (P.y < ((k / MW) | 0)) return 0; } else if (ZN[K(P.x, P.y)] === d.b && GR[K(P.x, P.y)] !== G.FIELD) return 0;
  if (d.room === 'r1') return P.room > S.t ? 0 : (d.always || 0);
  let l = d.always || 0; if (d.night && isNight()) l = Math.max(l, d.night); return l;
}
function doorOpenFor(k) { const ds = S.doors[k]; return !!(ds && ds.o) || lockFor(k) === 0; }
function bldClosed(z) { return BLD[z].doors.some(([x, y, d]) => !d.inner && ((d.always || 0) > 0 || (d.night && isNight()))); }
function sightBlock(k) { const o = OB[k]; if ((o >= O.WALL_H && o <= O.WALL_R) || o === O.DWALL) return true; if (o === O.DOOR) { const ds = S.doors[k]; return !(ds && ds.o); } return false; }
function los(x0, y0, x1, y1) {
  const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let err = dx - dy, x = x0, y = y0;
  for (let i = 0; i < 200; i++) {
    if (x === x1 && y === y1) return true;
    if (!(x === x0 && y === y0) && sightBlock(K(x, y))) return false;
    const e2 = 2 * err; if (e2 > -dy) { err -= dy; x += sx; } if (e2 < dx) { err += dx; y += sy; }
  }
  return false;
}
const _vis = new Int32Array(MW * MH), _prev = new Int32Array(MW * MH), _q = new Int32Array(MW * MH); let _stamp = 0, FP_AVOID = -1;   // FP_AVOID：這一次找路當牆的格（借過：繞開玩家找找看）
function findPath(e, sx, sy, tx, ty, maxN) {
  const sk0 = K(sx, sy), tk = K(tx, ty); if (sk0 === tk) return [];
  const pf = e ? (e.k === 'mon' ? passMon : passable) : passable;
  _stamp++; let qh = 0, qt = 0, found = false, n = 0; _q[qt++] = sk0; _vis[sk0] = _stamp; _prev[sk0] = -1;
  outer: while (qh < qt && n++ < maxN) {
    const c = _q[qh++], cx = c % MW, cy = (c / MW) | 0;
    for (let i = 0; i < 4; i++) {
      const nx = cx + DIRS[i][0], ny = cy + DIRS[i][1]; if (!inb(nx, ny)) continue; const nk = K(nx, ny); if (_vis[nk] === _stamp) continue;
      if (nk === tk) { _prev[nk] = c; found = true; break outer; }
      if (nk === FP_AVOID || !pf(nx, ny, e)) continue; _vis[nk] = _stamp; _prev[nk] = c; _q[qt++] = nk;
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
function stepTo(e, tx, ty, maxN) {
  const tk = K(tx, ty);
  if (!e._path || e._pt !== tk || !e._path.length) { e._path = findPath(e, e.x, e.y, tx, ty, maxN || 3000); e._pt = tk; }
  if (!e._path || !e._path.length) return false;
  const nk = e._path[e._path.length - 1], nx = nk % MW, ny = (nk / MW) | 0;
  if (Math.abs(nx - e.x) + Math.abs(ny - e.y) !== 1) { e._path = null; return false; }
  if (P.x === nx && P.y === ny) { if (byP(e, tx, ty, maxN)) return true; e._path = null; return false; }
  const o = entAt(nx, ny);
  if (o) {
    // 跑回家避禍的孩子：擋路的大人不等、一定換得過去，不看骰子（兩個孩子互相換會換回來，照舊）
    const run = childIs(e) && e._wsafe > S.t && !childIs(o);
    if (e.k === 'npc' && !e.follow && !run && whmPass(e, o)) return true;   // 站著不動的先繞（folk_meet.js）
    if (o.k !== 'mon' && e.k !== 'mon' && o.st !== 's' && !(o.rf && !passable(e.x, e.y, o)) && (run || rnd() < .5)) { swapEnt(e, o); e._path.pop(); o._path = null; return true; }
    e._wait = (e._wait || 0) + 1; if (e._wait > 2) { e._path = null; e._wait = 0; if (OB[K(e.x, e.y)] === O.DOOR) offDoor(e); } return false;
  }
  moveEnt(e, nx, ny); e._path.pop(); e._pw = 0; return true;
}
// 借過（V2-YB）：鎮民的下一步站著玩家。先繞（多走 YB.detour 格以內）；繞不過去、連著擋 YB.wait 回合，說一聲跟玩家換位。
// 不換：要找的就是你（走到你身邊）、你在跑條／開著面板或頭上按鈕／自動走路／睡著不在／握著兵器／影行、附近有敵人、他敵對或差役正在盤查你、他剛換過（YB.gap 分鐘內）
const YB = { wait: 3, detour: 10, gap: 30 };
const YB_SAY = { alert: '借過，借過。', muddle: '哎，讓讓、讓讓……', timid: '那個……借、借過一下。', hot: '讓開！擋著路了！', frank: '兄弟，借個道！', stingy: '杵在這兒做什麼？借過。', mild: '勞駕，借過一下。', quiet: '……借過。' };
function byP(e, tx, ty, maxN) {
  if (e.k !== 'npc' || (tx === P.x && ty === P.y)) return false;
  FP_AVOID = K(P.x, P.y); const alt = findPath(e, e.x, e.y, tx, ty, maxN || 3000); FP_AVOID = -1;
  if (alt && alt.length && alt.length <= e._path.length + YB.detour) { e._path = alt; return stepTo(e, tx, ty, maxN); }
  e._pw = (e._pw || 0) + 1;
  const d = DEF[e.def];
  if (e._pw < YB.wait || e._yb > S.t || isHostile(e) || e.follow || e.down || (d.guard && e._law) || ACT || PANEL || HEAD || auto || P._away || P.stance || P.shadow > 0 || S.arrest || dangerNear()) return false;
  const nk = e._path[e._path.length - 1], ka = K(e.x, e.y), z = ZN[ka];
  if (z >= 0 && GR[ka] !== G.FIELD && bldClosed(z)) {   // 換過去你會站進關著的屋裡（擅闖）：改成你往旁邊讓一格
    const s = DIRS.map(([dx, dy]) => [P.x + dx, P.y + dy]).find(([x, y]) => passable(x, y) && OB[K(x, y)] !== O.DOOR && !entAt(x, y) && K(x, y) !== ka);
    if (!s) return false; moveEnt(P, s[0], s[1]); moveEnt(e, nk % MW, (nk / MW) | 0);
  } else swapEnt(e, P);
  e._pw = 0; e._yb = S.t + YB.gap;
  e._path.pop(); say(e, YB_SAY[d.temper] || '借過。'); return true;
}
// 堵在門口等太久就先讓開一格（門口一次只過一個人，別人進不去也出不來）
function offDoor(e) { for (const d of DIRS) { const nx = e.x + d[0], ny = e.y + d[1]; if (passable(nx, ny, e) && OB[K(nx, ny)] !== O.DOOR && !entAt(nx, ny) && !(P.x === nx && P.y === ny)) { moveEnt(e, nx, ny); return; } } }
function wander(e, cx, cy, r) {
  const d = pick(DIRS), nx = e.x + d[0], ny = e.y + d[1];
  const far = Math.abs(nx - cx) + Math.abs(ny - cy);
  if (far > r && far >= Math.abs(e.x - cx) + Math.abs(e.y - cy)) return;   // 被換位擠出範圍的（雞被鎮民一路換到別人門口）要能走回來
  if (!(e.k === 'mon' ? passMon : passable)(nx, ny, e) || OB[K(nx, ny)] === O.DOOR || OB[K(nx, ny)] === O.BED) return;
  if (whmFront(e, K(nx, ny))) return;   // 不停在門口（folk_meet.js）
  if (entAt(nx, ny) || (P.x === nx && P.y === ny)) return;
  moveEnt(e, nx, ny);
}
function fleeStep(e) {
  let best = null, bd = mdist(e, P);
  for (const d of DIRS) { const nx = e.x + d[0], ny = e.y + d[1]; if (!passable(nx, ny, e) || entAt(nx, ny) || (P.x === nx && P.y === ny)) continue; const dd = Math.abs(nx - P.x) + Math.abs(ny - P.y) + rnd() * .5; if (dd > bd) { bd = dd; best = [nx, ny]; } }
  if (best) moveEnt(e, best[0], best[1]);
}

/* ---------- 戰鬥 ---------- */
function statOf(u) { return { atk: 2 + u.lvl, def: Math.floor(u.lvl / 3), acc: u.lvl, eva: Math.floor(u.lvl / 2) }; }   // 鎮民、動物、怪；玩家的攻防在 char.js
function attack(a, d) {
  const an = a === P ? '你' : eName(a), dn = d === P ? '你' : eName(d), lv = (a === P ? d : a).lvl;
  UI.bump(a, d.x - a.x, d.y - a.y);
  if (a === P) { const dmg = strike(d, { mult: 1, label: '普攻' }); P.next = 1; return dmg; }   // 玩家出手照舊版 strike（combat.js）
  const asleep = d !== P && d.st === 's';
  // 挨打看 dodgeChance；旁人之間照原本的命中算法
  const hit = asleep ? 1 : d === P ? 1 - dodgeChance() : clamp(80 + (statOf(a).acc - statOf(d).eva) * 4, 25, 96) / 100;
  if (d === P) gainProf('shan', 2, lv);
  if (rnd() >= hit) { UI.float(d.x, d.y, '閃開', '#cfd8dc'); if (d === P) log(`${an}的攻擊被${dn}躲開了。`); return 0; }
  const crit = rnd() < .08; let dmg;
  if (crit && d === P && typeof wfCritIn === 'function') wfCritIn();   // 輕甲〈順勢卸〉認得會心（skx_wf.js）
  if (a.k === 'mon') { const m = FOE[a.mon]; dmg = ri(m.dmg[0], m.dmg[1]) * (crit ? 1.8 : 1); dmg = d === P ? dmg * hurtMult() : dmg - statOf(d).def; }
  else { dmg = statOf(a).atk * (.6 + rnd() * .6) * (crit ? 1.8 : 1); dmg = d === P ? dmg * HURT_SCALE * hurtMult() : dmg - statOf(d).def; }
  dmg = Math.max(1, Math.round(dmg)); if (asleep) dmg *= 2;
  d.hp -= dmg; UI.float(d.x, d.y, '-' + dmg, d === P ? '#ff7a6b' : '#fff1b0'); UI.flash(d);
  if (d === P) { gainHurt(lv); UI.stopAuto(); }
  if (a === P || d === P || a.follow || d.follow) log(`${an}${asleep ? '偷襲' : crit ? '重擊' : '擊中'}了${dn},造成 ${dmg} 點傷害。`, d === P ? 'bad' : '');
  if (d.hp <= 0) { if (d === P) playerDie(an); else killEnt(d, a); }
  return dmg;
}
function killEnt(e, by) {
  e.dead = 1; e.deadT = S.t; e.hp = 0; const mine = by === P || (by && by.follow), wasFollow = e.follow; e.follow = 0; e.mercUntil = 0;
  const mark = e.k === 'npc' && mine ? 1 : 0;
  if (mine) for (const f of KILL_HOOKS) f(e);
  for (const it of e.inv) S.gitems.push(Object.assign({ x: e.x, y: e.y, id: it.id, n: it.n, z: -1, st: it.st || mark, q: it.q }, ixOf(it)));
  if (e.gold > 0) S.gitems.push({ x: e.x, y: e.y, id: 'gold', n: e.gold, z: -1 });
  e.inv = []; e.gold = 0;
  const k = K(e.x, e.y); if (OB[k] === O.DOOR && S.doors[k]) S.doors[k].o = 0;
  if (mine || (mdist(e, P) <= 12 && los(P.x, P.y, e.x, e.y))) log(`${eName(e)}倒下了。`, mine ? 'good' : 'bad');   // 別人打倒的：看得到才講（7O）
  if (e.k === 'npc') npcKilled(e, mine);   // 出缺、立墳、世間誌（npcs.js）
  if (!mine) return;
  S.stats.kills++;
  if (e.k === 'npc') { if (!wasFollow) crime('kill_innocent', { dead: e }); }
  else if (e.k === 'ani') crime('animal', {});
}
function provoke(e) {
  const d = DEF[e.def]; if (e.st === 's') { e.st = 'n'; e.awake = S.t + 240; }
  if (e.follow) { e.follow = 0; e.mercUntil = 0; }
  if (e.k === 'ani') { e.aff = Math.max(-100, e.aff - 40); e.st = 'f'; e.anger = 20; crime('animal', {}); return; }   // 人的記仇在 favor.js（DEED_HOOKS）
  if (d.guard || d.brave) { e.st = 'h'; e.anger = 60; } else { e.st = 'f'; e.anger = 40; }
  crime('assault', { victim: e });
}
function playerAttack(e) {
  if (isKid(e)) return log(HS.kid);   // 舊版 canTarget：孩童不能下手
  UI.bump(P, e.x - P.x, e.y - P.y); hitOn(e, { mult: 1, label: '普攻' }); P.next = 1;   // 惹到人、打倒的後續在 hitOn（combat.js）
}
function playerDie(cause) { P.hp = 0; S.over = { cause, wanted: P.wanted, day: day() }; UI.stopAuto(); log(`你被${cause}擊倒了……`, 'bad'); UI.death(); }
function calmTown() { for (const e of S.ents) { if (e.k !== 'mon' && (e.st === 'h' || e.st === 'f')) { e.st = 'n'; e.anger = 0; } e._path = null; e._call = null; e._rep = 0; e._law = 0; } }   // 事情了結：喊人的、被叫來的頭上紅「！」一起消（act.js actMarks）
function confiscate() {
  let n = 0; const c = S.cont[jailOf().evid] || { items: [] };   // 這個鎮的證物箱（law.js jailOf）
  const qx = cargo().qx;   // 違禁品超量時全部沒收（舊版 confiscate、seizeContra；black.js）
  for (let i = P.inv.length - 1; i >= 0; i--) { const it = P.inv[i]; if (it.st || (qx && CONTRA.includes(it.id))) { n += it.n; const f = !ixOf(it) && c.items.find(x => x.id === it.id && (x.st || 0) === (it.st || 0) && gradeOf(x) === gradeOf(it) && (x.lk || 0) === (it.lk || 0) && !ixOf(x)); if (f) f.n += it.n; else c.items.push(Object.assign({ id: it.id, n: it.n }, it.st && { st: it.st }, it.q && { q: it.q }, it.lk && { lk: it.lk }, ixOf(it))); P.inv.splice(i, 1); } }
  fixEq();
  if (n) log(`差役沒收了你身上的 ${n} 件${qx ? '贓物與違禁品' : '贓物'}，鎖進了${BLD[BIDX[jailOf().b]].n}的證物箱。`, 'bad');
}
function revive() {
  const o = S.over, at = typeof dxWake === 'function' ? dxWake(o) : null;   // 醒在哪、誰救的（daoxia.js：倒在哪一區就在那一區的鎮；身上有案回 null）
  if (at) { if (mapId() !== at.m) gotoMap(at.m, at.x, at.y); }
  else if (!(o && o.wanted && townHere()) && !onWild()) gotoMap('wild', TEMPLE_POS[0], TEMPLE_POS[1]);   // 在地城、腐骨沼、官道上倒下：抬回鎮上；在渡陰關身上有案就關在那裡
  S.over = null; P.stance = 0; const next8 = (Math.floor((S.t - 480) / 1440) + 1) * 1440 + 480;
  if (o && o.wanted) { P.hp = maxHp(); P.sat = Math.max(P.sat, 45); log(`你在${jailName()}裡醒來。`, 'sys'); return lawArrest({ by: `你倒下時身上還背著「${tierName()}」，差役把你抬進牢裡` }); }   // 身上有案：被抬進牢裡
  const lost = Math.floor(P.gold / 2); P.gold -= lost; calmTown(); P.x = at ? at.x : TEMPLE_POS[0]; P.y = at ? at.y : TEMPLE_POS[1]; log(`你在${at ? at.w : regionName(P.x, P.y)}醒來。${at ? at.by : NPCS.find(d => d.priest).n}救了你，並「代為保管」了 ${lost} 兩銀子。`, 'sys');
  P.hp = maxHp(); P.sat = Math.max(P.sat, 45); P.bleed = P.poison = 0; P.shield = null; P._away = 1;
  while (S.t < next8) { S.t += 2; const es = S.ents; for (let j = 0; j < es.length; j++) { const e = es[j]; if (!e.dead) npcTurn(e); if (es[j] !== e) j--; } if (S.t % 1440 === 360) dawn(); }
  P._away = 0; for (const e of S.ents) if (e.k === 'mon' && !e.dead) { e.x = e.hx; e.y = e.hy; e.aw = e.ret = 0; e._path = null; }
  unstick(); save(); UI.refresh();
}
function unstick() { // 確保玩家腳下沒有別人
  const e = entAt(P.x, P.y); if (!e) return;
  for (const d of DIRS) { const nx = e.x + d[0], ny = e.y + d[1]; if (passable(nx, ny, e) && !entAt(nx, ny)) { e.x = nx; e.y = ny; return; } }
}

/* ---------- 犯罪 ---------- */
// 罪名代號照舊版 LAW.CHARGES(steal、assault、kill_innocent…);lock、tres、animal、holy 是第二版自有的
const DEED_HOOKS = [];   // 每件罪行(不論有沒有人看見)都通知:f(罪名, { seen, witnesses, victim, value })
function witnesses(o) {
  o = o || {}; const out = [];
  for (const e of S.ents) {
    if (e.dead || e.k !== 'npc' || e.st === 's' || e.follow || e === o.dead) continue; const d = DEF[e.def]; if (d.fence) continue;
    const dd = mdist(e, P); if (dd > 9 || !los(e.x, e.y, P.x, P.y)) continue;
    out.push(e);
  }
  return out;
}
function crime(kind, o) {
  o = o || {}; let ws = o.seenBy || witnesses({ dead: o.dead, victim: o.victim });
  if (o.victim && !o.victim.dead && o.victim.st !== 's' && !ws.includes(o.victim) && !DEF[o.victim.def].fence) ws = ws.concat([o.victim]);
  for (const f of DEED_HOOKS) f(kind, { seen: ws.length > 0, witnesses: ws, victim: o.victim || o.dead, value: o.value || 0 });
  return lawCrime(kind, o, ws);   // 善惡、目擊者的反應、記罪在 law.js
}
function trespassCheck() {
  const k = K(P.x, P.y), z = ZN[k];
  if (z < 0 || GR[k] === G.FIELD || !bldClosed(z)) { P.tres = 0; return; }
  // 睡著的可能醒過來（folk_see.js）
  wgfWake(z);
  for (const e of S.ents) {
    if (e.dead || e.k !== 'npc' || e.st !== 'n' || e.follow || DEF[e.def].fence || ZN[K(e.x, e.y)] !== z) continue;
    if (mdist(e, P) > 7 || !los(e.x, e.y, P.x, P.y)) continue;
    P.tres = (P.tres || 0) + 1;
    if (P.tres === 1) { markOn(e, 'sus', 4000); UI.emote(e, '你怎麼進來的？！'); log(`${eName(e)}：「你怎麼進來的？！立刻出去！」`, 'npc'); UI.stopAuto(); }
    else if (P.tres >= 5) { P.tres = 0; crime('tres', { seenBy: [e] }); }
    return;
  }
}
// 扒竊（stealChance、stealAttempt）、開鎖機率（lockChance）、對人下手在 hand.js
// go：跑條跑完（act.js actRing）才真的撬；箱子撬開了接著打開
function pickLock(kind, k, go) { // kind: 'door' | 'cont'
  const idx = P.inv.findIndex(i => i.id === 'pick'); if (idx < 0) { log('你沒有開鎖針。'); return false; }
  if (!go) return actRing(6, '撬鎖', () => { const ok = pickLock(kind, k, 1); if (ok && kind === 'cont' && !S.arrest) UI.container(k); return ok; }, { crime: kind === 'door' || S.cont[k].z >= 0 });
  const L = kind === 'door' ? lockFor(k) : S.cont[k].lock, ch = lockChance(L);
  let ok = false;
  if (rnd() * 100 < ch) {
    ok = true; if (kind === 'door') { (S.doors[k] || (S.doors[k] = {})).p = 1; } else S.cont[k].lock = 0;
    log('喀噠一聲，鎖開了。', 'crime'); gainProf('tou', 5 + L * 3);
  } else { gainProf('tou', 2); if (rnd() < .3) { removeItem(idx, 1); log('開鎖針斷在鎖孔裡了。', 'bad'); } else log('鎖紋絲不動。'); }
  const owned = kind === 'door' ? true : S.cont[k].z >= 0;
  if (owned && !crime('lock', { seenBy: spotted() }) && ok) gainProf('tou', 2);
  passTime(6); return ok;
}

/* ---------- 物件互動 ---------- */
function harvestAt(k) {
  const o = OB[k]; if (plantGone(k)) return false;
  if ((o === O.HERB || o === O.MUSHROOM) && ZN[k] < 0) return false;   // 野地的藥草、蘑菇只是點綴；能採的是 gather.js 的採集點（藥圃照舊能採）
  const id = o === O.CROP ? 'wheat' : o === O.HERB ? 'herb_zx' : o === O.MUSHROOM ? 'mush_stone' : o === O.BERRY ? 'berry' : null; if (!id) return false;
  const n = 1 + (rnd() < .12 + profLv('cai') * .012 ? 1 : 0) + (o === O.BERRY ? 1 : 0), owned = o === O.CROP && ZN[k] >= 0;
  const q = gatherGrade(id, 'cai'); S.plants[k] = S.t + 1440 + ri(0, 600); addItem(id, n, owned ? 1 : 0, q); gainProf('cai', 3);
  log(`你採了${itemName({ id, q })} ×${n}。`);
  if (owned && !crime('steal', { value: ITEMS[id].v * n, seenBy: spotted() })) gainProf('tou', 1);
  return true;
}
function pickup() {
  if (S.over || S.arrest) return;
  const here = S.gitems.filter(g => g.x === P.x && g.y === P.y); let did = harvestAt(K(P.x, P.y)), val = 0;
  if (here.length) {
    const names = [];
    for (const g of here) { const owned = g.z >= 0; if (owned) val += itemValue(g) * g.n; addItem(g.id, g.n, g.id === 'gold' ? 0 : g.st || (owned ? 1 : 0), g.q, g.lk, ixOf(g)); names.push(g.id === 'gold' ? `銀子 ${g.n} 兩` : `${itemName(g)}${g.n > 1 ? ' ×' + g.n : ''}`); }
    S.gitems = S.gitems.filter(g => !(g.x === P.x && g.y === P.y));
    log(`你撿起了${names.join('、')}。`, val ? 'crime' : '');
    if (val) { S.stats.stolen += val; if (!crime('steal', { value: val, seenBy: spotted() })) { gainProf('tou', 2 + Math.min(5, val / 30 | 0)); log('沒有人注意到。'); } }
    did = true;
  }
  if (did) endTurn(); else log('這裡沒有東西可以撿。');
}
// 別人的東西要跑條（act.js），沒被看見就把箱子再打開；回傳有沒有人看見
function takeFrom(k, i, go) {
  const c = S.cont[k], it = c.items[i]; if (!it) return; const owned = c.z >= 0 && !c.free, val = itemValue(it) * it.n; let seen = false;
  if (owned && !go) return actRing(2, '偷拿', () => { const r = takeFrom(k, i, 1); if (!r && !S.arrest && !S.over) UI.container(k); return r; }, { crime: 1 });
  c.items.splice(i, 1); addItem(it.id, it.n, it.id === 'gold' ? 0 : it.st || (owned ? 1 : 0), it.q, it.lk, ixOf(it));
  const nm = it.id === 'gold' ? `銀子 ${it.n} 兩` : itemName(it) + (it.n > 1 ? ' ×' + it.n : '');
  if (owned) {
    S.stats.stolen += val; if (c.holy) log('你把手伸進了奉獻箱。良心隱隱作痛。', 'crime');
    const woke = wakeRoll(c.z), by = spotted().filter(x => !woke.includes(x)).concat(woke);   // 被吵醒又看得到你的，一定算看見
    log(`你拿走了${nm}。`, 'crime');
    seen = crime(c.holy ? 'holy' : 'steal', { value: val, seenBy: by });
    if (!seen) { gainProf('tou', 2 + Math.min(6, val / 40 | 0)); log('沒有人看見。', 'crime'); }
  } else log(`你拿走了${nm}。`);
  endTurn(); return seen;
}
function putInto(k, idx) { const c = S.cont[k], it = P.inv[idx]; if (!it || ITEMS[it.id].t === 'quest') return; const f = !ixOf(it) && c.items.find(x => x.id === it.id && (x.st || 0) === (it.st || 0) && gradeOf(x) === gradeOf(it) && (x.lk || 0) === (it.lk || 0) && !ixOf(x)); if (f) f.n += 1; else c.items.push(Object.assign({ id: it.id, n: 1 }, it.st && { st: it.st }, it.q && { q: it.q }, it.lk && { lk: it.lk }, ixOf(it))); removeItem(idx, 1); UI.refresh(); }
const innOf = () => (townHere() || MAPS.wild.town).inn;   // 這個鎮客棧的客房（V2-CA）
function useBed(k) {
  const room = k === K(innOf().bed[0], innOf().bed[1]);
  if (room && P.room > S.t) { sleepUntilMorning(); return; }
  log(room ? `這是${BLD[ZN[k]].n}的客房床位。先找${regionInn()}付房錢吧。` : '這是別人的床。');
}
// 這個鎮客棧的掌櫃（灰窯的劉娘子、渡陰的老葛）
const regionInn = () => { const e = S.ents.find(x => x.k === 'npc' && DEF[x.def].inn); return e ? DEF[e.def].n : NPCS.find(d => d.inn).n; };
// 現在躺下會睡幾分：18:00 以後睡到 06:00，白天睡 8 小時
function sleepMins() { const h = hour(), m = (h >= 18 || h < 6) ? ((24 + 6 - h) % 24) * 60 - (S.t % 60) : 480; return m > 0 ? m : 480; }
function sleepUntilMorning(o) {   // o.bunk：通鋪（水寨借宿），不清侵蝕
  const mins = sleepMins(), lamp = lampSleep(); P._away = 1; passTime(mins, { sleep: 1, safe: 1 }); P._away = 0; lampWake(lamp);
  // 舊版客棧歇一夜一律回滿；第二版斷糧（醒來飽食 0）不回，免得餓著睡覺等於沒有懲罰
  if (P.corrupt && !(o && o.bunk)) corruptAdd(-10, '客房睡了一夜');   // 舊版住店：侵蝕 −10（mist.js）
  const fed = P.sat > 0; if (fed) P.hp = maxHp(); P.fat = 0; restQi('bed', 1); unstick(); log(fed ? '你睡了個好覺，生命回滿，疲累也消了。' : '你餓著肚子睡了一覺，疲累消了，傷卻沒有好轉。', fed ? 'good' : 'bad'); save(); UI.refresh();
}
function altarPray() {   // 窯神廟的香案另有「借香案畫符」（craft.js craftObj）
  if (S.flags.pray === day()) return log('你今天已經祈禱過了。');
  S.flags.pray = day(); P.hp = Math.min(maxHp(), P.hp + 8); log('你在祭壇前靜靜祈禱，心情平靜了一些。', 'good'); return endTurn();
}
function interactObj(x, y) {
  const k = K(x, y), o = OB[k];
  if (NODE_AT[k]) return gatherAt(k);
  if (dunObj(k, o)) return;   // 地城的陷阱、事件、舊火塘、採集點（dun_room.js）
  if (ODEF[o] && ODEF[o].use) return ODEF[o].use(x, y, k);   // 物件自己帶的用法（腐骨沼的標竿、石碑…）
  if (craftObj(x, y, o)) return;
  if (festObj(x, y, o)) return;   // 節慶的供桌、祭攤（fest.js）   // 鐵砧、爐、藥鋪的桌子（craft.js）
  switch (o) {
    case O.TREE: case O.PINE: case O.DEADTREE: if (!inTown(x, y)) gatherWood(x, y); return;   // 撞樹就撿柴（跑條）
    case O.CHEST: case O.CABINET: { const c = S.cont[k]; if (!c) { log('裡面是空的。'); return; } if (c.lock > 0) UI.lockPrompt('cont', k, c.lock); else UI.container(k); return; }
    case O.BED: return useBed(k);
    case O.CAMPFIRE: return firePrompt(x, y);
    case O.BOARD: return boardPanel();   // 委託榜（quest.js、panel_quest.js）
    case O.FOUNTAIN: case O.BLOCK:
      return UI.choice('噴水池', '池底閃著許願的人丟下的碎銀。', [
        ['擲入 1 兩銀子許願', () => { if (P.gold < 1) return log('你連一文錢都沒有。'); P.gold--; if (rnd() < .25) { P.hp = Math.min(maxHp(), P.hp + 6); log('銀子沉入池底。你覺得精神一振。', 'good'); } else log('銀子沉入池底。什麼也沒發生，但心情不錯。'); endTurn(); }],
        ['撈池底的碎銀', () => { if (S.flags.scoop === day()) return log('池底已經被你撈乾淨了。'); S.flags.scoop = day(); const n = ri(2, 7); P.gold += n; log(`你捲起袖子，撈了 ${n} 兩濕答答的碎銀。`, 'crime'); if (!crime('steal', { value: n, seenBy: spotted() })) gainProf('tou', 1); endTurn(); }],
        ['離開']]);
    case O.ALTAR: return altarPray();
    case O.WELL: P.sat = Math.min(100, P.sat + 2); log('你喝了一口清涼的井水。'); return endTurn();
    case O.SIGN: return UI.info('路牌', SIGNS[k] || '字跡已經模糊了。');
    case O.TRACK: return trackPrompt(x, y);
    case O.BSTALL: case O.BSTALL_R: return stallBump();   // 岔口黑攤：撞攤子＝找攤主（stall.js）
    case O.TOMB: { const g = graveAt(k); return UI.info('墓碑', g ? graveText(g) : EPITAPHS[(h2(x, y, 3) * EPITAPHS.length) | 0]); }   // 鎮民的墳（npcs.js）
    case O.BERRY: if (!harvestAt(k)) log('野莓已經被採光了。'); else endTurn(); return;
    case O.WIN_H: case O.WIN_S: return log('你貼著窗戶往裡看。' + (isNight() ? '屋裡透出暖黃的光。' : ''));
    case O.COUNTER: return log(isNight() ? '櫃台後面沒有人。店主大概睡了。' : ODEF[o].t);
    default: if (ODEF[o] && ODEF[o].t) log(ODEF[o].t);
  }
}

/* ---------- 玩家行動 ---------- */
function tryMove(dx, dy, atk) {
  if (S.over || S.arrest) return false;
  const nx = P.x + dx, ny = P.y + dy; if (!inb(nx, ny)) { if (!atk && OB[K(P.x, P.y)] === O.EXIT) { stopHold(); exitAsk(P.x, P.y); } return false; }   // 站在出口、選過「留下」又往外按：再問一次
  if (dx) P.fx = dx;
  P.up = dy < 0 ? 1 : 0; P.face = [dx, dy];   // 面前那一格（act.js F 互動）
  const e = entAt(nx, ny);
  if (e) {
    if (e.follow && !atk) { swapEnt(P, e); endTurn(); return true; }
    if (isHostile(e) || atk || P.stance) { playerAttack(e); endTurn(); return true; }
    // 他頭上的按鈕開著時再朝他走一步：跟他換位置（差役正在找你、他躺著或站的地方你站不上去時不換）
    if (HEAD && HEAD.e === e && !e.down && !(DEF[e.def].guard && e._law) && passable(nx, ny) && passable(P.x, P.y, e)) { headClose(); swapEnt(P, e); endTurn(); return true; }
    stopHold(); UI.interact(e); return false;
  }
  const k = K(nx, ny), o = OB[k];
  if (GR[k] === G.WATER || GR[k] === G.DEEP) { log('水太深，過不去。'); return false; }
  if (o === O.DOOR) {
    const ds = S.doors[k];
    if (!(ds && ds.o)) { const L = lockFor(k); if (L > 0) { stopHold(); UI.lockPrompt('door', k, L); return false; } }
  } else if (o && ODEF[o].b && !nodeHidden(k) && !(o === O.BUSH && inTown(nx, ny))) {   // 鎮上的矮叢走得過去（跟 passable 一致；原本 passable 放行、這裡卻當成撞到，玩家與點地面自動走都卡在矮叢前）
    if (o === O.COUNTER) { const e2 = entAt(nx + dx, ny + dy); if (e2 && e2.k === 'npc' && !isHostile(e2)) { stopHold(); UI.interact(e2); return false; } }
    objBump(nx, ny); return false;   // act.js：設好小選單的位置、沒做成的原因冒在物件上
  }
  moveEnt(P, nx, ny);
  const lt = loadTier(); if (lt) gainProf('fuz', (lt === 1 ? 4 : 6) * STEP_H / 2);   // 舊版：背重趕路每小時 4／6（一步 1 分鐘）
  jiaoStep();
  const here = S.gitems.filter(g => g.x === nx && g.y === ny);
  if (here.length) log(`地上有${here.map(g => g.id === 'gold' ? `銀子 ${g.n} 兩` : itemName(g)).join('、')}${here.some(g => g.z >= 0) ? '（別人的東西）' : ''}。`, 'bg');   // 背景：提示列也寫了（hint.js）
  const sm = stepMins(); NPC_HOLD = sm > 2 && !dangerNear() ? sm / 2 - 1 : 0;   // 腳程慢多花的那幾刻：附近沒危險時鎮民不跟著多走（V2-PH）
  passTime(sm, { w: actW('attack'), half: 1 }); NPC_HOLD = 0; mapStepped(); return true;   // 窯口、樓梯（dun.js）
}
// 腳力：野外趕路每走滿 40 步長一次；泥、雪、涉水、大風雨（腳程變慢的地方）與夜路各算兩步（SPEC-V2-SKILL 4.3）
const JIAO_STEPS = 40, JIAO_XP = 4;
function jiaoStep() {
  if (inTown(P.x, P.y) || !outdoors()) return;
  P.jiaoN = (P.jiaoN || 0) + (wxPace() < 1 ? 2 : 1) + (isNight() ? 1 : 0);
  if (P.jiaoN >= JIAO_STEPS) { P.jiaoN -= JIAO_STEPS; gainProf('jiao', JIAO_XP); }
}
function waitTurn() { if (S.over || S.arrest) return; endTurn(); }
function rest(sit) {
  if (S.over || S.arrest) return; if (!sit && !inTown(P.x, P.y)) return campMenu();   // 鎮外：露宿選單（camp.js）
  if (dangerNear()) return log('附近有敵人，沒辦法休息。', 'bad');
  log('你坐下來休息了一會兒。'); if (passTime(60, {})) { if (P.sat > 0) P.hp = Math.min(maxHp(), P.hp + 4); P.fat = Math.max(0, P.fat - 10); } UI.refresh();   // 疲累照舊版茶攤歇腳：每小時 −10；斷糧（飽食 0）不回生命
}
function dangerNear() { for (const e of S.ents) if (!e.dead && isHostile(e) && mdist(e, P) <= 6 && los(e.x, e.y, P.x, P.y)) return true; return false; }
function endTurn(mins) { passTime(mins || 2, mins > 2 ? {} : { w: actW('attack') }); }
// o.w：你這一手的後搖（combat.js）。這一手花的刻數 = w ÷ 你的有效速度，平均攤在這幾步；沒給 w（休息、睡覺、做事）每步 10 刻。
// 野外敵人照刻數跑行動條（foeTicks）；鎮民、差役、牲畜照舊每步動一次
let PT_LAST = false;   // passTime 正在跑最後一步：跑完緊接著 UI.refresh（refreshHUD 會做 feelCheck、gdTick），tickPlayer 那邊就不用再做一次
// 跑條期間先演掉的步數（act.js）：{ t0 起點, n 世界已經走了幾步, i 玩家這一半補到第幾步 }。
// 世界那一半（人走、敵人、鎮上的事、換日、整點）跑條時一步步先走；玩家這一半（tickPlayer：飽食、疲累、病、氣…）要看動作給的 o，
// 等動作完成時 passTime 拿到真正的 o 再一步步補（時鐘撥回那一步），所以步數、每步的結算、整點與換日的次數都跟一次算完一樣
let PT_PRE = null;
let NPC_HOLD = 0;   // 接下來幾刻鎮民、差役、牲畜不動（tryMove 設；同伴照跟）
// 一個系統的掛鉤丟錯：印在主控台（同一個錯只印一次），這一步其他人、其他系統照跑，回合不會整個停掉（7L）
const HOOK_ERR = new Set();
function hookRun(f, a, b) { try { return f(a, b); } catch (e) { const k = f.name + ':' + e.message; if (!HOOK_ERR.has(k)) { HOOK_ERR.add(k); console.error(`${f.name || '掛鉤'} 丟出例外，這一步其他的照跑：`, e); } } }
function worldStep(tk) {
  const hold = NPC_HOLD > 0 && NPC_HOLD--;
  const es = S.ents; for (let j = 0; j < es.length; j++) { const e = es[j]; if (!e.dead) { if (e.k === 'mon') hookRun(foeTicks, e, tk); else if (!hold || e.follow) hookRun(npcTurn, e); } if (es[j] !== e) j--; if (S.over) break; }   // 這一手把自己（或前面的人）從 S.ents 拿掉：退一格，下一個人才不會被跳過
  hookRun(beatTicks, tk);
  hookRun(folkTick); hookRun(lawTick); hookRun(blackTick); hookRun(stirTick);   // 記號淡掉、城門查驗、路上的行商、貨郎（black.js）
  if (S.t % 1440 === 360) hookRun(dawn);
  if (S.t % 60 === 0) { hookRun(beastHour); if (typeof dynSync === 'function') hookRun(dynSync); }   // 遊方市集等動態地點每小時對一次（dyn.js），不等畫面下一格
}
function ptAhead() { S.t += 2; PT_PRE.n++; PT_LAST = false; worldStep(ATB.BEAT); }   // 跑條先演一步（act.js）
function ptFlush(o) { if (PT_PRE && PT_PRE.i < PT_PRE.n) passTime((PT_PRE.n - PT_PRE.i) * 2, o || {}); PT_PRE = null; }   // 先演掉、還沒補玩家那一半的步數補完（放棄、被打斷、動作沒叫 passTime）
// 半步（走路一步 1 分鐘、騎馬 0.5 分鐘，沒滿一刻的那一步）：時鐘與玩家的消耗不動、鎮民不動；
// 野獸照刻數跑行動條（刻數＝這一手的後搖 ÷ 腳程），同伴跟上；每步該做的（地城視野、擅闖、存檔、畫面＝教學判斷）照做
function halfStep(o) {
  const tk = (o.w || actW('attack')) * (P._first ? (P._first = 0, FIRST_W) : 1) / vOf(playerSpeed());
  handStart(o, 1);
  const es = S.ents; for (let j = 0; j < es.length; j++) { const e = es[j]; if (!e.dead) { if (e.k === 'mon') hookRun(foeTicks, e, tk); else if (e.follow) hookRun(npcTurn, e); } if (es[j] !== e) j--; if (S.over) break; }
  if (!S.over) { hookRun(beatTicks, tk); if (!outdoors()) dunSee(); trespassCheck(); }
  S.turn = (S.turn || 0) + 1; if (S.turn % 20 === 0) save();
  UI.refresh(); return !S.over && !S.arrest;
}
function passTime(mins, o) {
  o = o || {}; if (mins === 0 && o.half) return halfStep(o);
  const steps = Math.max(1, Math.round(mins / 2)); let ok = true;
  const tk = o.w ? o.w * (P._first ? (P._first = 0, FIRST_W) : 1) / vOf(playerSpeed()) / steps : ATB.BEAT;   // 長兵 25 先制：開打後第一手後搖 ×0.7（combat.js fightOpen）
  handStart(o, steps);
  for (let i = 0; i < steps; i++) {
    const pre = PT_PRE && PT_PRE.i < PT_PRE.n ? PT_PRE : null;
    PT_LAST = i === steps - 1;
    if (pre) { const t = S.t; S.t = pre.t0 + 2 * ++pre.i; tickPlayer(o); nightSay(o); S.t = t; }   // 世界已經走過這一步：只補玩家這一半
    else { S.t += 2; tickPlayer(o); worldStep(tk); nightSay(o); }
    if (S.over || S.arrest) { ok = false; break; }
    if (!pre && steps > 1 && !o.safe && !o.w && dangerNear()) { log('有危險靠近，你停了下來。', 'bad'); ok = false; break; }
  }
  if (!ok) PT_PRE = null;
  if (!S.over) trespassCheck();
  S.turn = (S.turn || 0) + 1; if (S.turn % 20 === 0) save();
  UI.refresh(); return ok;
}
function nightSay(o) { if (S.t % 1440 === 1260 && !o.safe && townHere()) log('夜幕降臨，家家戶戶鎖上了門。', 'sys'); }
function tickPlayer(o) {
  hookRun(tickBody, o); hookRun(campTick); hookRun(magicTick, o); hookRun(lightTick); hookRun(trapSync); hookRun(sickTick, o); hookRun(mapTick, o); hookRun(mistTick, o);
  if (P.shadow > 0) { P.shadow--; if (P.shadow === 0) log('影行藥水的效果消失了。'); }
  hookRun(favorTick);
}
// 換日：人在哪張戶外圖就換那張的（窩、地上的草）；鎮上的事（好感、委託、人事）換這張圖的鎮；節慶與獸潮、傳聞、動態地點只在灰窯原換，
// 人不在灰窯原時等回去再補（maps.js outBack）。店的貨與本錢每張圖都補（補滿，重複補不會多）
function dawn() {
  if (!outdoors()) return;   // 人在地城：換日等回地表再補
  hookRun(restock);
  if (townHere()) { S.doors = {}; lawDaily(); for (const k in S.cont) { const c = S.cont[k]; if (c.lock0) c.lock = c.lock0; } }   // 有鎮的圖：門鎖回去、通緝消退
  for (const e of S.ents) {
    if (e.k === 'ani' && !e.dead && DEF[e.def].hen && !e.inv.length) e.inv.push({ id: 'egg', n: 1 });
    if (!e.dead || e.k !== 'ani') continue;   // 野外的敵人由 beastDawn 照窩補；鎮民不復活，由 npcDawn 補新的人
    if (S.t - e.deadT < 1200) continue;
    e.dead = 0; e.hp = e.mhp; e.anger = 0; e._path = null;
    const d = DEF[e.def]; e.x = d.pos[0]; e.y = d.pos[1]; e.st = 'n';
    if ((P.x === e.x && P.y === e.y) || S.ents.some(x => x !== e && !x.dead && x.x === e.x && x.y === e.y)) { e.dead = 1; }
  }
  for (const k in S.plants) if (S.plants[k] <= S.t) delete S.plants[k];
  // 野外丟在地上的東西（z −1）放滿三天就被路過的人撿走；開局就擺在灰窯原的那幾樣不算
  const g0 = S.gitems.length; S.gitems = S.gitems.filter(g => g.z !== -1 || (onWild() && GITEM_INIT.some(i => i.x === g.x && i.y === g.y && i.id === g.id)) || (g.dt ? day() - g.dt < 3 : (g.dt = day())));
  if (S.gitems.length < g0) log('丟在地上幾天的東西，被路過的人撿走了。');
  if (townHere()) hookRun(festDawn);   // 獸潮、節慶與換季的日誌（fest.js；兩個鎮的圖都說，節照那個鎮的）
  hookRun(beastDawn);
  const T = townHere(); if (T) { hookRun(favorDawn, T.id); hookRun(npcDawn, T.id); hookRun(questTick, T.id); }   // 鎮上的事跟著這張圖的鎮（V2-DA：灰窯、渡陰關各換各的）
  if (onWild()) { hookRun(rumorDawn); if (typeof dynDawn === 'function') hookRun(dynDawn); hookRun(stirDawn); }   // npcDawn：生老病死、補人、傳聞過期（npcs.js）；dynDawn：動態地點與路上的事（dyn.js）；stirDawn：鎮上的動靜（stir.js）
  if (typeof facDawn === 'function') hookRun(facDawn);   // 城況日結、名聲淡（fac.js、towns.js；錯過的日子自己補）
  if (!P._away) log(`第 ${day()} 天。` + (onWild() ? `天亮了，${TOWN_NAME}的窯火又旺了起來。` : MAPS[mapId()].dawn || '天亮了。'), 'sys');
}

/* ---------- NPC AI ---------- */
function inHours(h, r) { return r[0] < r[1] ? (h >= r[0] && h < r[1]) : (h >= r[0] || h < r[1]); }
function anchorOf(d, h) { const f = festAnchor(d) || stirAnchor(d); if (f) return f; let a = d.sched[d.sched.length - 1]; for (const s of d.sched) if (s[0] <= h) a = s; else break; return a; }
function npcTurn(e) {
  if (e.hp < e.mhp && S.t % 20 === 0 && e.st !== 'h') e.hp++;
  if (e.k === 'mon') return monTurn(e);
  if (e.follow) return followTurn(e);
  if (e.down) { if (e.ko > S.t) return; e.down = null; e.st = 'n'; }   // V2-I：被打倒、迷昏的躺到 ko 才起來
  const d = DEF[e.def], away = P._away;
  if (d.stir && stirTurn(e)) return;   // 鎮上動靜的臨時人物（stir.js）
  if (e.k === 'ani') {
    if (e.st === 'f') { if (--e.anger <= 0) e.st = 'n'; else fleeStep(e); return; }
    if (aniAct(e, d)) return;   // 動物的新行為（folk_act.js）
    if (rnd() < .3) wander(e, d.pos[0], d.pos[1], d.rad); return;
  }
  if (d.guard && guardTurn(e)) return;   // 差役照通緝檔次行動（law.js）
  if (e.st === 'h' && !away) {
    if (--e.anger <= 0) { e.st = 'n'; return; }
    if (mdist(e, P) === 1) { attack(e, P); return; }
    stepTo(e, P.x, P.y); return;
  }
  if (e.st === 'f' && !away && e._rep > S.t && e._repTo) {   // 喊人報官的：找路跑到差役身邊（跟著差役現在的位置），到了就算報了
    const g = S.ents.find(x => x.id === e._repG && !x.dead); if (g) e._repTo = [g.x, g.y];
    if (mdist(e, { x: e._repTo[0], y: e._repTo[1] }) <= 1) { e._rep = 0; e.st = 'n'; e.anger = 0; } else stepTo(e, e._repTo[0], e._repTo[1], 20000);
    return;
  }
  if (e.st === 'f' && !away) { if (--e.anger <= 0 || mdist(e, P) > 13) { e.st = 'n'; return; } fleeStep(e); if (rnd() < .12) UI.emote(e, pick(GENERIC.scared)); return; }
  if (d.road) return roadTurn(e);   // 路上的行商與護衛（black.js）
  if (!d.sched.length) return;   // 沒有作息的路遇人物（錯過船的客人等）：站著，不往下找落腳點
  if (npcAct(e, d)) return;   // 鎮民的新行為：反應、人跟人、插曲（folk_act.js）
  const h = folkHour(d);
  if (d.sleep && inHours(h, d.sleep) && !(e.awake > S.t)) {
    const b = d.bed || d.pos;
    if (e.x === b[0] && e.y === b[1]) { e.st = 's'; return; }
    if (e.st === 's') e.st = 'n';
    e._bed = K(b[0], b[1]); stepTo(e, b[0], b[1]); return;
  }
  if (e.st === 's') e.st = 'n';
  // V2-I：被搶、被打的人 3 天待在自己床邊（舊版 HURT_DAYS），第四天照常
  const a = e.hurt >= day() ? [0, ...(d.bed || d.pos), 1] : anchorOf(d, h), dd = Math.abs(e.x - a[1]) + Math.abs(e.y - a[2]);
  if (dd > a[3]) { stepTo(e, a[1], a[2]); return; }
  if (a[3] > 0 && rnd() < (d.lively ? .7 : .2)) wander(e, a[1], a[2], a[3]);
}
// monTurn（野外敵人）在 beast.js
function followTurn(e) {
  const d = DEF[e.def];
  if (e.mercUntil && S.t >= e.mercUntil) { e.follow = 0; e.mercUntil = 0; log(`${d.n}：「合約到期了。後會有期。」`, 'npc'); return; }
  if (P._away) return;
  let best = null, bd = 99;
  for (const o of S.ents) { if (o.dead || o === e || !isHostile(o) || mdist(o, P) > 6) continue; const de = mdist(o, e); if (de < bd) { bd = de; best = o; } }
  if (best) { if (bd === 1) attack(e, best); else stepTo(e, best.x, best.y); return; }
  if (mdist(e, P) > 2) stepTo(e, P.x, P.y);
}

/* ---------- 對話與服務 ---------- */
function talkLine(e) {
  const d = DEF[e.def];
  if (e.k === 'ani') return pick(d.lines);
  // 照檔次、好感、性情選句（folk_see.js）
  if (P.wanted && !d.guard && !d.fence) { const s = wgfWanted(e, d); if (s) return s; }
  if (P.karma <= -30 && !d.fence && rnd() < .6) return pick(GENERIC.disgust);
  const ml = mistTalk(e); if (ml) return ml;   // 紅霧潮的閒話（mist.js）
  const fl = festTalk(); if (fl) return fl;   // 節慶、獸潮的閒話（fest.js）
  if (e.talkDay !== day()) { e.talkDay = day(); if (e.aff < REL.SRC.meet[1]) e.aff = Math.min(REL.SRC.meet[1], e.aff + REL.SRC.meet[0]); }   // 舊版 npc.meet：一天一次熟識 +1，最多累到 10
  if (e.aff >= 30 && d.warm && rnd() < .55) return pick(d.warm);
  return pick(d.lines);
}
function affReward(e) {
  if (e.aff < 50 || e.gifted || e.k !== 'npc') return;
  e.gifted = 1; const g = AFF_GIFT[e.def] || ['bread', 2]; addItem(g[0], g[1]);
  log(`${eName(e)}：「這個送你，謝謝你一直以來的照顧。」你收到了${ITEMS[g[0]].n}${g[1] > 1 ? ' ×' + g[1] : ''}。`, 'good');
}
function giveGift(e, idx) {
  const it = P.inv[idx]; if (!it) return; const I = ITEMS[it.id], d = DEF[e.def];
  if (I.t === 'quest') return log('這個不能送人。');
  if (e.k === 'ani') {
    if (I.t !== 'food' && it.id !== 'meat') return log(`${d.n}聞了聞${I.n},沒有興趣。`);
    (e.know || (e.know = {}))[it.id] = d.pet ? 20 : 8;   // 送過才知道對方喜不喜歡（送禮面板用）
    removeItem(idx, 1); e.aff += d.pet ? 20 : 8; UI.emote(e, '♥'); log(`${d.n}開心地吃掉了${I.n}。`, 'good');
    if (d.pet && e.aff >= 40 && !e.follow) { e.follow = 1; e.st = 'n'; log('阿福決定跟著你了！牠會幫你咬敵人。', 'good'); }
    return endTurn();
  }
  let v = I.gift || (I.t === 'food' ? 3 : I.t === 'potion' ? 5 : 1); if (d.beggar && I.t === 'food') v = 8;
  (e.know || (e.know = {}))[it.id] = v;
  removeItem(idx, 1); e.aff = Math.min(100, e.aff + v); if (I.t === 'potion') favorAdd(FV.DEED.give_potion, 'give_potion');
  const f = e.inv.find(x => x.id === it.id); if (f) f.n++; else e.inv.push({ id: it.id, n: 1 });
  if (v >= 5) UI.emote(e, '♥');
  log(`你把${I.n}送給了${d.n}。${v >= 10 ? '對方非常高興！' : v >= 5 ? '對方很開心。' : '對方收下了。'}`, 'good');
  affReward(e); endTurn();
}
function priestHeal(e) { if (P.hp >= maxHp()) return log(`${eName(e)}：「你看起來很健康。」`, 'npc'); if (P.gold < 40) return log(`${eName(e)}：「治療需要 40 兩的香油錢……抱歉。」`, 'npc'); P.gold -= 40; P.hp = maxHp(); log(`${eName(e)}在神案前替你上藥，你的傷口癒合了。`, 'good'); endTurn(10); }
function donate(e) { if (P.gold < 100) return log('你沒有 100 兩可以奉獻。'); P.gold -= 100; lawDeed('donate', true); favorDonate(100); e.aff = Math.min(100, e.aff + 5); log('你奉獻了 100 兩。鎮上的人會記得這件事。', 'good'); affReward(e); UI.refresh(); }
function hireMerc(e) { if (e.follow) return; if (P.gold < 200) return log(`${eName(e)}：「兩百兩。沒錢免談。」`, 'npc'); P.gold -= 200; e.gold += 200; e.follow = 1; e.mercUntil = S.t + 4320; e.st = 'n'; log(`${eName(e)}收下銀子：「三天。走吧。」`, 'good'); UI.refresh(); }
function alms(e) {
  if (P.gold < 10) return log('你自己也沒幾個錢。'); P.gold -= 10; e.gold += 10; e.aff = Math.min(100, e.aff + 4);
  lawDeed('alms', true);   // 舊版施捨：小善，每天有上限
  favorAdd(FV.DEED.alms, 'alms');
  log(`${eName(e)}：「好心人會有好報的……」`, 'npc'); affReward(e); UI.refresh();
}
function song(e) { if (P.gold < 5) return log(`${eName(e)}：「沒有銀子，就沒有歌。」`, 'npc'); P.gold -= 5; e.gold += 5; e.aff = Math.min(100, e.aff + 1); log(`${eName(e)}撥動琴弦：${pick(SONGS)}`, 'npc'); P.hp = Math.min(maxHp(), P.hp + 3); endTurn(10); }
function wakeUp(e) { e.st = 'n'; e.awake = S.t + 90; e.aff = Math.max(-100, e.aff - 3); log(`${eName(e)}：「${pick(GENERIC.woke)}」`, 'npc'); endTurn(); }
// 逮捕、坐牢、自首在 law.js
