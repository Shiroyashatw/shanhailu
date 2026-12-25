'use strict';
/* V2-MB 馬與驛站（第二版自訂，舊版沒有坐騎；數值是這一項定的）。
 * 驛站：灰窯南門外、官道驛站、渡陰關東門外、鎮西東口關外各一座（乘黃車四站互通在 map_guandao.js；這裡把院子、馬廄、拴馬樁、草料、水槽、驛旗蓋上去，包 coachPlace）。
 * 馬：在驛丞那裡買（同時一匹）；地圖上是一個物件 O.MT_HORSE（不是人，不進 S.ents），S.mount 記牠在哪張圖哪一格。
 *   上馬（跑條）、下馬（動作列、V 鍵；騎著動手、拔武器、做要跑條的事先自動下馬）；騎著每步的時間減半（走路一步 1 分、騎著 0.5 分；stepMins 一步 0 分鐘時走半步 halfStep：
 *   不過時間、不算飢餓疲累，野獸照速度比照樣跑行動條，鎮民不動）；野獸算你的腳程 ×MOUNT.spd（追不追得上照 playerSpeed 比）。
 *   城裡、屋裡、地城、棧道、沼水騎不進去（城門前停下，泡泡）；被打到有機率摔下來；拴在驛站或拴馬樁上安全，丟在野外過一夜，
 *   06:00 自己走回最近的驛站（付草料錢牽回）；換圖騎著的跟著、沒騎的留著；口哨把同一張圖、不太遠的馬叫過來；騎著負重 +MOUNT.cap；搭車馬一起運。
 * 麻布袋（V2-MA）：有 SACK_CARRY 就把馬登記進去（id 'horse'、cap 1），馬背上有袋子（S.sack.on.horse）就畫一只橫搭的袋子；對方的檔不在照常運作。
 * 存檔 S.mount { own, n 名字, map, x, y, d 朝向, ride 騎著, tie 拴著, since 放下的時刻, lost 自己走回的那一站（要付草料錢）, acc 騎馬省下的分鐘 }，缺了補 { own: 0 }。
 * 騎術（ride.js rideFx）：摔馬機率、上下馬的分鐘、口哨多遠照騎術每十點一檔；MOUNT.fall／onMins／offMins／whistle 是生手那一檔的數字（rideFx(0)）。
 * 測試：window.MT_FALL（ACT_FAST 下摔馬的機率，沒給是 0）、mountDawn(1)（強制走回驛站）。 */
const MOUNT = { price: 120, haul: 4, feed: 5, cap: 15, onMins: 4, offMins: 2, time: 0.5, spd: 1.4, fall: 0.25, fallHurt: 3, whistle: 30, stray: 360, gap: 62, anim: 65, near: 12 };
// 現在這一匹的數字（tame.js 照種類換；沒有 tame.js 就是馬）
function mtStat(n) { return MOUNT[n]; }
const mtFall = () => Math.max(0, Math.round((mtStat('fall') - 0.02 * rideFx().t) * 100) / 100);   // 馬＝rideFx().fall
const mtWhistle = () => rideFx().whistle + mtStat('whistle') - MOUNT.whistle;
const MT_NAMES = ['棗兒', '火炭', '追風', '老紅', '黑蹄', '赤霞', '小栗'];
// 驛站的擺設（座標照各圖；park 是拴馬樁前面拴馬的格子）
const STN = {
  hy: { rect: [85, 44, 92, 51], stable: [89, 49], hay: [[92, 49]], trough: [[92, 48]], flag: [87, 44], lamp: [92, 45],   // 驛旗不放 (85,44)：那格是時疫設卡的拒馬
    hitch: [[86, 51], [87, 51], [88, 51], [89, 51]], park: [[86, 50], [87, 50], [88, 50], [89, 50]],
    fence: [...[44, 45, 46, 47, 48, 49, 50, 51, 52].map(y => [93, y]), ...[85, 86, 87, 88, 89, 90, 91, 92].map(x => [x, 52])] },
  yz: { rect: null, stable: [77, 32], clear: [[77, 31], [78, 31], [79, 32]], flag: [75, 36], hitch: [], park: [[76, 37], [77, 37], [78, 37], [79, 37], [80, 37], [81, 37], [82, 37]] },
  dy: { rect: [37, 43, 48, 47], stable: [45, 45], hay: [[48, 45]], trough: [[48, 46]], flag: [48, 42], lamp: [37, 42],
    hitch: [[38, 47], [39, 47], [40, 47], [41, 47]], park: [[38, 46], [39, 46], [40, 46], [41, 46]],
    fence: [...[43, 44, 45, 46, 47, 48].map(y => [49, y]), ...[37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48].map(x => [x, 48])] },
  zx: { rect: [96, 43, 107, 47], stable: [104, 45], hay: [[107, 45]], trough: [[107, 46]], flag: [107, 42], lamp: [98, 43],
    hitch: [[97, 47], [98, 47], [99, 47], [100, 47]], park: [[97, 46], [98, 46], [99, 46], [100, 46]],
    fence: [...[43, 44, 45, 46, 47, 48].map(y => [108, y]), ...[44, 45, 46, 47].map(y => [96, y]), ...[96, 97, 98, 99, 100, 101, 102, 103, 104, 105, 106, 107].map(x => [x, 48])] }
};
// 這座驛站佔的格子（測試與走得通檢查用）
const stnCells = (s) => { const L = STN[s], a = [L.stable, [L.stable[0] + 1, L.stable[1]], [L.stable[0] + 2, L.stable[1]], L.flag].concat(L.hay || [], L.trough || [], L.hitch, L.fence || []); if (L.lamp) a.push(L.lamp); return a; };
function stationPlace(id) {
  for (const s in STN) {
    const c = COACH_STOPS[s], L = STN[s]; if (c.map !== id || !L) continue;
    const keep = new Set([O.SIGN, O.EXIT, O.COACH, O.WIDE, O.CSIGN, O.FENCE, O.HITCH, O.TROUGH, O.HAY]);
    if (L.rect) for (let y = L.rect[1]; y <= L.rect[3]; y++) for (let x = L.rect[0]; x <= L.rect[2]; x++) {
      const k = K(x, y); if (ROAD[k]) continue;
      if (OB[k] && !keep.has(OB[k])) { OB[k] = 0; delete OVAR[k]; }
      if (id === 'wild') { if (GR[k] === G.GRASS || GR[k] === G.DGRASS) GR[k] = G.PATH; } else if (GR[k] === G.STEPPE || GR[k] === G.SCREE) GR[k] = G.TAMP;   // 黃土夯實的院子
    }
    for (const [x, y] of L.clear || []) { OB[K(x, y)] = 0; delete OVAR[K(x, y)]; }
    const put = (p, o, v) => { const k = K(p[0], p[1]); OB[k] = o; if (v !== undefined) OVAR[k] = v; else delete OVAR[k]; };
    for (const p of L.fence || []) put(p, L.fo || O.FENCE);
    put(L.stable, L.so || O.MT_STABLE); put([L.stable[0] + 1, L.stable[1]], O.WIDE); put([L.stable[0] + 2, L.stable[1]], O.WIDE);
    for (const p of L.hay || []) put(p, O.HAY, 0); for (const p of L.trough || []) put(p, O.TROUGH);
    for (const p of L.hitch) put(p, O.HITCH, 0); for (const p of L.park) put(p, 0);
    put(L.flag, O.MT_FLAG); if (L.lamp) put(L.lamp, O.LAMP);
  }
}
{ const CP0 = coachPlace; coachPlace = function (id) { CP0(id); stationPlace(id); }; }
// 大地圖上的記號（官道驛站本來就標著地名）
for (const s of ['hy', 'dy', 'zx']) { const c = COACH_STOPS[s], M = MAPS[c.map]; if (M) (M.marks || (M.marks = [])).push([c.n, STN[s].flag[0] + 2, STN[s].flag[1] - 2]); }
Object.assign(ODEF[O.HITCH], { t: '拴馬樁上的鐵環磨得發亮。馬拴在這裡，丟不了。' });
Object.assign(ODEF[O.TROUGH], { t: '石槽裡盛著清水，水面浮著幾根草。' });

/* ---------- 狀態 ---------- */
const mountS = () => S.mount || (S.mount = { own: 0 });
const mountRiding = () => !!(S && S.mount && S.mount.own && S.mount.ride);
const mountHere = () => { const M = S && S.mount; return M && M.own && !M.ride && M.map === mapId() ? M : null; };
const mountSack = () => !!(S && S.sack && S.sack.on && S.sack.on.horse);
const mtDist = (M) => Math.abs(M.x - P.x) + Math.abs(M.y - P.y);
const stnNear = (r) => Object.keys(STN).find(s => COACH_STOPS[s].map === mapId() && Math.abs(COACH_STOPS[s].cart[0] - P.x) + Math.abs(COACH_STOPS[s].cart[1] - P.y) <= (r || MOUNT.near));
let mtHome = (map, x) => ({ wild: 'hy', fuzhao: 'hy', nanhuang: 'hy', zhenxi: 'zx', xibei: 'zx', zhangze: 'zx', guandao: x < 60 ? 'dy' : 'yz' })[map] || 'hy';
const mtWhere = (M) => M.lost ? COACH_STOPS[M.lost].n + '的馬廄' : (MAPS[M.map] ? MAPS[M.map].name : '') + (M.map === mapId() ? `（${regionName(M.x, M.y)}）` : '');
// 騎不進去的格子：回原因，騎得進去回 ''
function rideBlock(x, y) {
  if (!outdoors()) return '地底下騎不了馬';
  const k = K(x, y), g = GR[k];
  if (inTown(x, y)) return '城裡不許騎馬';
  if (ZN[k] >= 0) return '屋裡騎不了馬';
  if (g === G.BOARD) return '棧道太窄，馬上不去';
  if (typeof wetGround === 'function' && wetGround(g) && !(g === G.SHALLOW && mtStat('wade'))) return '沼水太深，馬不肯下';
  if (OB[k] === O.KMOUTH) return '窯口太低，馬進不去';
  return '';
}
// 身邊找一格給馬站：空地、沒人、騎得進去；先挑不在路上的
function mtFree(x, y) {
  for (const road of [0, 1]) for (let r = 1; r <= 3; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.abs(dx) + Math.abs(dy) !== r) continue; const a = x + dx, b = y + dy, k = K(a, b);
    if (!inb(a, b) || OB[k] || !passable(a, b) || entAt(a, b) || (P.x === a && P.y === b) || rideBlock(a, b) || (!road && ROAD[k])) continue;
    return [a, b];
  }
  return null;
}
const mtHitched = (p) => DIRS.some(([dx, dy]) => [O.HITCH, O.HS_POST].includes(OB[K(p[0] + dx, p[1] + dy)]));
// 驛站拴馬的格子（沒空就第一格，mountSync 再挪）
function stnPark(s) {
  const L = STN[s]; if (COACH_STOPS[s].map !== mapId()) return L.park[0];
  return L.park.find(([x, y]) => !entAt(x, y) && !(P.x === x && P.y === y) && (!OB[K(x, y)] || OB[K(x, y)] === O.MT_HORSE)) || L.park[0];
}
// 地圖上的馬：S.mount 在這張圖、沒騎著，就在那一格擺 O.MT_HORSE（OVAR＝朝向＋馱袋 ×4）；格子被佔了就挪到旁邊
let MT_AT = null;
function mountSync() {
  if (!S || !OB) return;
  const M = S.mount;
  if (MT_AT && MT_AT[0] === CUR_MAP && OB[MT_AT[1]] === O.MT_HORSE && !(M && M.own && !M.ride && M.map === CUR_MAP && K(M.x, M.y) === MT_AT[1])) { OB[MT_AT[1]] = 0; delete OVAR[MT_AT[1]]; mtPaint(MT_AT[1]); }
  MT_AT = null;
  if (!M || !M.own || M.ride || M.map !== CUR_MAP) return;
  let k = K(M.x, M.y);
  if (OB[k] !== O.MT_HORSE && (OB[k] || entAt(M.x, M.y) || (P.x === M.x && P.y === M.y))) { const p = mtFree(M.x, M.y); if (p) { M.x = p[0]; M.y = p[1]; k = K(M.x, M.y); } }
  OB[k] = O.MT_HORSE; OVAR[k] = (M.d || 0) + (mountSack() ? 4 : 0) + (typeof zqKi === 'function' ? zqKi(M.k) * 8 : 0); MT_AT = [CUR_MAP, k]; mtPaint(k);
}
const mtPaint = (k) => { if (typeof miniPaint === 'function' && typeof MINI_G !== 'undefined' && MINI_G) miniPaint(k); };
const mtFace = () => { const f = P.face || [P.fx || 1, 0]; return f[1] < 0 ? 2 : f[1] > 0 ? 3 : f[0] > 0 ? 1 : 0; };

/* ---------- 上馬、下馬、口哨 ---------- */
function mountOn() {
  const M = mountHere(); if (!M || mtDist(M) !== 1 || S.over || S.arrest) return false;
  if (M.lost) { say([M.x, M.y], `${M.n}拴在驛站的馬廄裡。找驛丞付 ${MOUNT.feed} 兩草料錢才牽得走。`, { info: 1 }); return false; }
  const at = [M.x, M.y];
  const on = rideFx().on;   // 騎術越熟上馬越快（ride.js）
  return actRing(on, '上馬', () => {
    if (!mountHere() || mtDist(M) !== 1) return false;
    const fx = P.x, fy = P.y; P.face = [at[0] - fx, at[1] - fy]; if (P.face[0]) P.fx = P.face[0];
    M.ride = 1; M.tie = 0; M.lost = null; mountSync(); UI.anim(P, fx, fy); P.x = at[0]; P.y = at[1]; P._path = null;
    passTime(on, {}); log(`你踩著鐙翻身上了${M.n}的背。`, 'good'); UI.float(P.x, P.y, '上馬', '#f2b441');
    return true;
  });
}
// 下馬：在驛站附近（含城門口）把馬拴到驛站的拴馬樁；不然站在身邊（旁邊有拴馬樁就算拴著）。quiet：摔下來、被動作打斷時不花時間
function mountOff(auto, quiet) {
  if (!mountRiding()) return false;
  const M = S.mount, s = stnNear(); let spot = s ? stnPark(s) : mtFree(P.x, P.y);
  if (!spot) { if (!auto) say(P, '這裡太擠，下不了馬。'); return false; }
  M.ride = 0; M.map = mapId(); M.x = spot[0]; M.y = spot[1]; M.d = mtFace(); M.tie = s || mtHitched(spot) ? 1 : 0; M.since = S.t;
  mountSync(); UI.float(P.x, P.y, '下馬', '#f2b441');
  log(s ? `你下了馬，把${M.n}牽到${COACH_STOPS[s].n}的拴馬樁拴好。` : `你下了馬${auto ? '（騎著做不了）' : ''}，${M.n}${M.tie ? '拴在樁上' : '站在一旁'}。`);
  if (!quiet && rideFx().off) passTime(rideFx().off, {});
  UI.refresh(); return true;
}
function mountWhistle() {
  const M = mountHere(); if (!M || S.over || S.arrest) return false;
  if (M.lost) { say(P, `${M.n}在${COACH_STOPS[M.lost].n}的馬廄裡，口哨叫不出來。`); return false; }
  if (mtDist(M) > mtWhistle()) { log(`太遠了，${M.n}聽不見口哨。`); return false; }
  const spot = mtFree(P.x, P.y);
  if (!spot || !findPath(null, M.x, M.y, spot[0], spot[1], 8000)) { log(`${M.n}聽見了，可是過不來。`); return false; }
  M.d = spot[0] < M.x ? 0 : spot[0] > M.x ? 1 : spot[1] < M.y ? 2 : 3; M.x = spot[0]; M.y = spot[1]; M.tie = 0; M.since = S.t;
  mountSync(); UI.float(P.x, P.y, '♪', '#ffe27a'); log(`你吹了聲口哨，${M.n}小跑著過來了。`, 'good');
  passTime(2, {}); return true;
}
// V 鍵、動作列：騎著就下馬，馬在旁邊就上馬，同一張圖上就吹口哨
function mountKey() {
  if (!S || !canAct() || !S.mount || !S.mount.own) return;
  if (mountRiding()) return mountOff();
  const M = mountHere(); if (!M) return log(`你的馬在${mtWhere(S.mount)}。`);
  if (mtDist(M) === 1) return mountOn();
  return mountWhistle();
}
// 摔下來：被打到時擲（ACT_FAST 下看 window.MT_FALL，沒給不摔）
function mountFall() {
  if (!mountRiding()) return false;
  if (!mountOff(1, 1)) return false;
  S.mount.tie = 0; P.hp -= MOUNT.fallHurt; UI.float(P.x, P.y, '摔馬', '#ff7a6b'); log(`你被打得從馬背上摔了下來！生命 −${MOUNT.fallHurt}。`, 'bad');
  gainProf('qima', 2);   // 摔一次也長一點騎術
  if (P.hp <= 0) playerDie('摔馬');
  return true;
}
{ const FL0 = UI.flash; UI.flash = (e) => { FL0(e); if (e === P && mountRiding() && mtStat('fall') && rnd() < (window.ACT_FAST ? window.MT_FALL || 0 : mtFall())) mountFall(); }; }   // 玩家挨打都會閃（combat.js foeAct、game.js attack）

/* ---------- 騎著走：時間減半、動畫快、野獸照速度比 ---------- */
{ const SM0 = stepMins; stepMins = function () {
  const n = SM0(); if (!mountRiding()) return n;
  const M = S.mount; M.acc = (M.acc || 0) + n * mtStat('time'); let out = 0; while (M.acc >= 2) { M.acc -= 2; out += 2; } return out;
}; }
// 不花時間的那一步＝走路的半步（game.js halfStep）：野獸照刻數跑行動條，同伴跟上，其他人與時間不動
const mountBeat = (o) => halfStep(o || {});
{ const PS0 = playerSpeed; playerSpeed = function () { const v = PS0(); return mountRiding() ? Math.round(v * mtStat('spd') * 10) / 10 : v; }; }
{ const CC0 = carryCap; carryCap = function () { return CC0() + (mountRiding() ? mtStat('cap') : 0); }; }   // 馬鞍袋
{ const AN0 = UI.anim; UI.anim = (e, fx, fy) => { AN0(e, fx, fy); if (e === P && mountRiding()) { const a = ANIM.get(P.id); if (a) a.dur = mtStat('anim'); } }; }
const stepGap = () => (mountRiding() ? mtStat('gap') : 118);   // input.js 按住方向鍵連走的間隔

// 騎著往前：騎不進去的格子停下來說為什麼；撞敵人、動武時先下馬
{ const TM0 = tryMove; tryMove = function (dx, dy, atk) {
  if (!mountRiding() || S.over || S.arrest) return TM0(dx, dy, atk);
  const nx = P.x + dx, ny = P.y + dy; if (!inb(nx, ny)) return TM0(dx, dy, atk);
  const e = entAt(nx, ny);
  if (e) { if (isHostile(e) || atk || P.stance) mountOff(1); return TM0(dx, dy, atk); }
  const why = passable(nx, ny) && rideBlock(nx, ny);
  if (why) { P.face = [dx, dy]; if (dx) P.fx = dx; stopHold(); say(P, why + '。按 V 下馬。'); UI.stopAuto(); return false; }
  return TM0(dx, dy, atk);
}; }
// 騎著不能做的：跑條的事（採集、撿柴、撬鎖、偷…）、出手、射箭、技能、休息露宿 → 先下馬
{ const AR0 = actRing; actRing = function (mins, label, done, o) { if (mountRiding() && label !== '上馬' && !xrStay(label) && !mountOff(1)) { log('馬上做不了這件事，先找個地方下馬。'); return false; } return AR0(mins, label, done, o); }; }
for (const n of ['playerAttack', 'playerShoot', 'rest']) { const f0 = window[n]; window[n] = function () { if (mountRiding()) mountOff(1); return f0.apply(this, arguments); }; }
{ const SP0 = skillPress; skillPress = function (i) { const s = typeof i === 'number' && barSlots()[i]; if (mountRiding() && canAct() && (i === 'z' || (s && s.k !== 'item'))) mountOff(1); return SP0(i); }; }
addEventListener('load', () => { const T0 = toggleStance; toggleStance = function () { if (!P.stance && mountRiding()) mountOff(1); return T0(); }; });   // input.js 最後才載入

/* ---------- 換圖：騎著的跟著過去；到的地方騎不進去（地城、倒下抬回鎮上、押走）就把馬留在原來那張圖 ---------- */
{ const GM0 = gotoMap; gotoMap = function (id, x, y) {
  const riding = mountRiding(), from = mapId(), spot = riding ? mtFree(P.x, P.y) || [P.x, P.y] : null;
  GM0(id, x, y);
  if (riding) {
    const M = S.mount;
    if (MAPS[id].out && !rideBlock(P.x, P.y)) M.map = id;
    else { M.ride = 0; M.map = from; M.x = spot[0]; M.y = spot[1]; M.tie = 0; M.since = S.t; log(`你下了馬，${M.n}留在${MAPS[from].name}。`); }
  }
  mountSync();
}; }
{ const ML0 = mapLoad; mapLoad = function () { ML0(); MT_AT = null; if (S && !S.mount) S.mount = { own: 0 }; mountSync(); }; }
{ const NG0 = newGame; newGame = function () { NG0(); S.mount = { own: 0 }; mountSync(); }; }

/* ---------- 搭車：馬在身邊（騎著或拴在這一站）就一起運 ---------- */
function mountHaul(from) {
  const M = S.mount; if (!M || !M.own || M.lost) return 0;
  if (M.ride) return MOUNT.haul;
  const c = COACH_STOPS[from]; return M.map === c.map && Math.abs(M.x - c.cart[0]) + Math.abs(M.y - c.cart[1]) <= MOUNT.near ? MOUNT.haul : 0;
}
function mountArrive(to) {
  const M = S.mount, c = COACH_STOPS[to]; if (!M || !M.own) return;
  const p = stnPark(to); M.ride = 0; M.map = c.map; M.x = p[0]; M.y = p[1]; M.d = 3; M.tie = 1; M.since = S.t; mountSync();
}

/* ---------- 丟在野外過夜：06:00 自己走回最近的驛站 ---------- */
function mountDawn(force) {
  const M = S.mount; if (!M || !M.own || M.ride || M.tie || M.lost) return false;
  if (!force && (window.ACT_FAST || S.t - (M.since || 0) < MOUNT.stray)) return false;
  const s = mtHome(M.map, M.x), c = COACH_STOPS[s], p = STN[s].park[0];
  M.map = c.map; M.x = p[0]; M.y = p[1]; M.d = 3; M.tie = 1; M.lost = s; mountSync();
  log(`${M.n}在野外過了一夜，自己走回了${c.n}。去那裡付 ${MOUNT.feed} 兩草料錢牽回來。`, 'sys');
  return true;
}
function mountSackReg() {
  if (typeof SACK_CARRY === 'undefined' || SACK_CARRY.some(c => c.id === 'horse')) return;
  SACK_CARRY.push({ id: 'horse', n: '馬', cap: 1, hidden: () => false, with: () => mountRiding(),
    near() { const M = S.mount; if (!M || !M.own) return null; if (M.ride) return { x: P.x, y: P.y }; return M.map === mapId() && mtDist(M) <= 1 ? { x: M.x, y: M.y } : null; },
    pos() { const M = S.mount; return M && M.own ? (M.ride ? { map: mapId(), x: P.x, y: P.y } : { map: M.map, x: M.x, y: M.y }) : null; },
    left: () => (S.mount && S.mount.own && !S.mount.ride ? S.mount.since : null) });
}
{ const TP0 = tickPlayer; tickPlayer = function (o) { TP0(o); if (!S || !S.mount) return; mountSackReg(); if (S.t % 1440 === 360) mountDawn(); }; }

/* ---------- 驛丞：買馬、牽回 ---------- */
const mountNote = () => { const M = S.mount; return !M || !M.own ? `買一匹・${MOUNT.price} 兩` : M.lost ? `牽回・草料 ${MOUNT.feed} 兩` : M.n; };
function mountBuy(s) {
  const M = mountS(); if (M.own) return log(`你已經有${M.n}了，驛站一人只賣一匹。`);
  if (P.gold < MOUNT.price) return log('銀兩不夠。', 'bad');
  P.gold -= MOUNT.price; const p = stnPark(s);
  S.mount = { own: 1, n: pick(MT_NAMES), map: COACH_STOPS[s].map, x: p[0], y: p[1], d: 3, ride: 0, tie: 1, since: S.t, lost: null, acc: 0 }; S.mount.xr = xrNew('horse', S.mount.n);
  mountSync(); log(`你買下一匹棗紅馬，取名「${S.mount.n}」。牠拴在${COACH_STOPS[s].n}的拴馬樁上。走到牠旁邊按 F 或 V 上馬。`, 'good');
  UI.refresh(); return true;
}
function mountFetch(s) {
  const M = S.mount; if (!M || M.lost !== s) return;
  if (P.gold < MOUNT.feed) return log('銀兩不夠。', 'bad');
  P.gold -= MOUNT.feed; M.lost = null; M.since = S.t; log(`你付了 ${MOUNT.feed} 兩草料錢，${M.n}可以牽走了。`, 'good'); UI.refresh();
}
function mountMenu(e) {
  const s = DEF[e.def].coach, M = S.mount || {}, name = DEF[e.def].n, opts = [];
  if (!M.own) opts.push({ label: `買一匹棗紅馬・${MOUNT.price} 兩`, dis: P.gold < MOUNT.price, fn: () => mountBuy(s) });
  else if (M.lost === s) opts.push({ label: `牽回${M.n}・草料 ${MOUNT.feed} 兩`, dis: P.gold < MOUNT.feed, fn: () => mountFetch(s) });
  const text = !M.own ? `${name}：「一匹馬 ${MOUNT.price} 兩，鞍轡都配好了。騎著趕路快一倍，馬鞍袋還能多掛些東西。城裡不許騎，拴在城外的樁上就行。」`
    : M.lost && M.lost !== s ? `${name}：「你的${M.n}？聽說自己走回${COACH_STOPS[M.lost].n}去了。」`
      : M.lost ? `${name}：「${M.n}昨晚自己摸回來了，吃了一夜的草料，${MOUNT.feed} 兩。」` : `${name}：「你的${M.n}在${mtWhere(M)}。」`;
  if (typeof zqMenuOpts === 'function') opts.push(...zqMenuOpts(e, s));   // 換一匹、野外的坐騎（tame.js）
  if (!opts.length) return say(e, text.replace(/^.*?：/, ''));
  headOpen({ kind: 'obj', at: [e.x, e.y], title: '馬', text, opts });
}
// 地圖上的馬：撞上去（F）出小選單
Object.assign(ODEF[O.MT_HORSE], {
  use(x, y) {
    const M = mountHere(); if (!M) return;
    if (M.lost) return UI.info(M.n, `${M.n}拴在驛站的馬廄裡。找驛丞付 ${MOUNT.feed} 兩草料錢才牽得走。`);
    headOpen({ kind: 'obj', at: [x, y], title: M.n, text: `棗紅色的馬，${M.tie ? '拴在樁上' : '站著甩尾巴'}。${mountSack() ? '背上橫搭著一只麻布袋。' : ''}`,
      opts: [{ label: '上馬（V）', fn: () => mountOn() }, { label: '摸摸牠', fn: () => { UI.float(x, y, '♥', '#f08a9a'); log(`${M.n}打了個響鼻，拿頭蹭你的手。`); } }] });
  },
  hint() { const M = mountHere(); return { how: '撞上去', act: '上馬', t: '', st: M && M.lost ? '要先付草料錢' : '', off: !!(M && M.lost) }; }
});
Object.assign(ODEF[O.MT_STABLE], {
  use(x, y) { const e = coachDriverNear(x + 1, y); if (e) mountMenu(e); else UI.info('馬廄', ODEF[O.MT_STABLE].t); },
  hint() { return { how: '撞上去', act: '問馬', t: '', st: '', off: false }; }
});
HB.horse = ['mt_horse', '馬'];

/* ---------- HUD：「騎馬」標籤與說明、動作列的上馬／下馬／口哨、V 鍵 ---------- */
{ const ST0 = stirTags; stirTags = function () { return ST0() + (mountRiding() ? `<span class="tag" style="color:#e8a860"${tipAt('mount')}>騎馬</span>` : ''); }; }
TIPS.mount = () => mountRiding() ? { t: `騎馬・${S.mount.n}`, what: '騎在馬背上趕路。',
  now: `每走一步花的時間減半（飢餓、疲累跟著少）；野獸追你時算你的腳程 ×${mtStat('spd')}；馬鞍袋負重 +${mtStat('cap')}。被打到有 ${Math.round(mtFall() * 100)}% 會摔下來（騎術 ${rideLv()}）。`,
  left: '', fix: `按 V 或動作列「下馬」。城裡、屋裡、地城、棧道、沼水騎不進去；動手、拔武器、採集撿柴這類跑條的事會先自動下馬。` } : null;
const mtBtn = (() => { const b = document.createElement('button'); b.type = 'button'; b.dataset.a = 'mount'; b.id = 'a-mount'; b.hidden = true;
  $('bar').insertBefore(b, $('bar').querySelector('[data-a="stance"]')); b.addEventListener('click', () => { mountKey(); b.blur(); }); return b; })();
function mtBtnSync() {
  const M = S && S.mount, here = M && mountHere(), t = !M || !M.own ? '' : M.ride ? '下馬' : here && !M.lost ? (mtDist(here) === 1 ? '上馬' : '口哨') : xrFar() ? '口哨' : '';
  mtBtn.hidden = !t; const h = `${t}<small>V</small>`; if (t && mtBtn.innerHTML !== h) mtBtn.innerHTML = h;
}
{ const r0 = UI.refresh; UI.refresh = function () { mountSync(); r0.apply(this, arguments); mtBtnSync(); }; }
addEventListener('keydown', (ev) => {
  if (ev.code !== 'KeyV' || ev.ctrlKey || ev.metaKey || ev.altKey || !S || PANEL || HEAD || ACT || PICKDIR || (ev.target && /INPUT|TEXTAREA/.test(ev.target.tagName))) return;
  ev.preventDefault(); if (!ev.repeat) mountKey();
});
// 選目的地的格子（map_guandao.js coachMenu）
document.head.insertAdjacentHTML('beforeend', `<style>
.panel.coach { width: min(560px, 94vw); }
.cgrid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
.cg { display: grid; justify-items: center; gap: 2px; padding: 8px 4px; background: rgba(23,37,46,.9); border: 2px solid #070b0e; box-shadow: inset 0 0 0 1px var(--line); color: var(--paper); font: 13px/1.35 var(--f-ui); }
.cg img { width: 32px; height: 32px; image-rendering: pixelated; }
.cg b { font: 700 15px/1.3 var(--f-story); color: var(--accent); }
.cg small { color: var(--muted); }
.cg em { min-height: 1.3em; font-style: normal; color: #e8a090; font-size: 12px; }
.cg:hover:not(:disabled) { box-shadow: inset 0 0 0 1px var(--accent); }
.cg:disabled { opacity: .45; cursor: not-allowed; }
.cg.here { opacity: .6; }
</style>`);

/* ---------- 說明 ---------- */
HELP_CAT['馬與驛站'] = 4;
HELP_GROUP[6].splice(1, 0, '馬與驛站'); HELP_LEAD['馬與驛站'] = '城鎮外的驛站：花錢搭乘黃車直達別的城鎮，或買一匹馬騎著趕路（按 V 上下馬，馬不進城）。';
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0();
  p.push(['馬與驛站', kv([
    ['驛站', '灰窯南門外、官道驛站、渡陰關東門外、鎮西東口關外各一座：驛旗、乘黃車與候車牌、馬廄、拴馬樁、草料、水槽。大地圖、小地圖上的黃點是驛旗'],
    ['乘黃車', `找驛丞「乘車」，挑一格城鎮付錢，一覺醒來就到那一站。官道上一段 ${COACH_FARE['hy-yz']} 兩・1 小時；渡陰往鎮西 ${COACH_FARE['dy-zx']} 兩・3 小時、灰窯往鎮西 ${COACH_FARE['hy-zx']} 兩・5 小時。${COACH_HOURS[0]}–${COACH_HOURS[1]} 點發車；颶風、紅霧潮停駛；身上有案不載`],
    ['買馬', `驛丞「馬」：一匹 ${MOUNT.price} 兩，拴在那一站的拴馬樁上。坐騎最多 ${ZQ.max} 匹，一次帶一匹`],
    ['上馬・下馬', `走到馬旁邊按 F 或 V 上馬（跑條 ${rideFx().on} 分鐘）；騎著按 V 或動作列「下馬」（${rideFx().off} 分鐘）。在驛站附近、城門口下馬，馬自己牽到驛站的拴馬樁`],
    ['騎著', `每步花的時間減半，飢餓疲累跟著少；野獸追你時算你的腳程 ×${MOUNT.spd}（狼這類慢一點的追不上，最快的蟲與蠱追得上）；被打到會摔下來（生命 −${MOUNT.fallHurt}）；馬鞍袋負重 +${MOUNT.cap}`],
    ['騎術', `行走的一項熟練：騎著趕路、跑馬場自己下場、摔馬都會長。每十點一檔，生手時摔馬 ${Math.round(rideFx(0).fall * 100)}%、上馬 ${rideFx(0).on} 分、口哨 ${rideFx(0).whistle} 格；宗師時摔馬 ${Math.round(rideFx(100).fall * 100)}%、上馬 ${rideFx(100).on} 分、口哨 ${rideFx(100).whistle} 格，自己下場的馬也快得多。角色面板的熟練頁寫著現在這一檔`],
    ['不能騎', '城裡（城門前停下）、屋裡、地城與窯口、棧道、沼水。動手、拔武器、採集撿柴這類要跑條的事會先自動下馬'],
    ['放著不管', `拴在驛站或拴馬樁旁邊是安全的；丟在野外過一夜，早上 6 點自己走回最近的驛站，去那裡付 ${MOUNT.feed} 兩草料錢牽回。同一張圖上 ${rideFx().whistle} 格內，按 V 吹口哨叫牠過來`],
    ['換圖・搭車', `騎著走出圖邊，馬跟著；沒騎的留在原地。搭乘黃車時馬在身邊（騎著或拴在這一站）就一起上車，多 ${MOUNT.haul} 兩，到站拴好`],
    ['麻布袋', '袋子可以橫搭在馬背上：手空出來、走路不慢，但誰都看得一清二楚']])]);
  return p;
}; }
