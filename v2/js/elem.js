'use strict';
/* V2-4A 元素的底：火、冰、水、雷（docs/specs/batch44/README.md「一、元素」；介面寫在 docs/specs/batch44/api_4A.md）。
 * 身上的狀態：e.el（玩家 P.el）= { fire 著火剩幾拍, wet 濕（剩幾分，晴天戶外一拍乾 2 分）, chill 發冷, frz 凍住, shock 感電, oil 沾油, burn 灼燒（剩幾拍；不蔓延、不亂跑）,
 *   by 誰點的火（名字）, bp 是玩家點的, hp 玩家的火已經走過一次 hitOn（惹到人、記罪只算一次） }；沒有狀態就沒有 el。
 *   一拍＝combat.js 的一拍（每 10 刻；平常走一步、等一下都是一拍，2 分鐘）。倒數接在 combatBeat 後面（包一層）。
 * 地面的效果：S.elg = [{ k 格, f 'fire'|'ash'|'ice'|'oil', u 到幾時, by, bp, t 鎮上的火, o 油火, r 雨要澆熄的時刻 }]，每張圖一份（maps.js MAP_KEYS）。
 *   EL_AT 是這張圖的索引（格 → 那一筆），只處理清單裡的格子，不掃整張圖。天生的效果（elTerrainAdd 登記）放 EL_NAT，不進存檔、不會變。
 * 入口：elHit(x, y, 元素, { by, pow, r })、elOn(實體, 狀態, by, o)、elOff、elHas、elTile、elFoeAdd、elTerrainAdd。 */
const EL = {
  FIRE: { beats: 4, dmg: 3, oilBeats: 8, oilDmg: 4, catch: 0.15 },   // 著火：4 拍每拍 3；沾油 8 拍每拍 4；旁邊沒濕的一成五被引燃
  SEAR: { beats: 3, dmg: 3 },   // 灼燒：一拍 3，不引燃旁邊、不亂跑，水澆雨淋就滅
  WET: { full: 60, out: 2, in: 4, fire: 12 },   // 濕 60 分：晴天戶外一拍乾 2 分（60 分乾）、屋裡 4（30 分）、火邊 12（10 分）
  CHILL: 3, FRZ: 2, SHOCK: 1, OIL: 720,         // 發冷 3 拍、凍住 2 拍、感電 1 拍；身上的油沒燒沒濕，一天（720 拍）自己乾
  SLOW: 0.7, BLUNT: 1.5, WEAK: 1.5, WET_ZAP: 1.5, ROLL: 0.5, NPC_ROLL: 0.5,
  ZAP: 6, ZAP_R: 4,                              // 雷：預設 6 點，水裡連著的半徑 4 格
  BURN: [20, 40], OIL_BURN: [40, 60], TOWN_MIN: 6, ASH: 3 * 1440, OIL_DRY: 1440, RAIN: [1, 4],   // 分鐘；RAIN：下雨後再過幾步（一步 2 分）澆熄，10 分內全滅
  ICE_H: [6, 2, 6, 24],                          // 春夏秋冬：冰幾小時化
  CAP: 60, ASH_CAP: 800, ICE_CAP: 300,
  // 平衡（audit_4E.md）：灰窯原草地一把火平均燒 47 格、最多 276 格、對三隻狼 42 點，比祝火（一次 9 點）划算太多；SPREAD 0.05 → 0.035（平均 22 格、最多 93 格、36 點）
  SPREAD: 0.035, DRY: 1.6, SNOW: 0.3, UPWIND: 0.3, OILCATCH: 0.5, NEAR: 12
};
const EL_ST = ['fire', 'burn', 'wet', 'chill', 'frz', 'shock', 'oil'];
const EL_NAME = { fire: '著火', burn: '灼燒', wet: '濕', chill: '發冷', frz: '凍住', shock: '感電', oil: '沾油' };
const EL_KEY = { 火: 'fire', 冰: 'ice', 水: 'water', 雷: 'thunder', 油: 'oil' };   // elHit 的元素：中文英文都收
const EL_GND = { fire: '火', ash: '焦土', ice: '冰', oil: '油', wet: '濕地' };
const EL_FOE = {};   // 怪代號 → { weak: [元素], immune: [元素], atk: 元素 }（elFoeAdd）
const EL_TERR = {};  // 圖 → [{ k, f }]：天生就有的效果（elTerrainAdd）
const EL_AT = new Map(), EL_NAT = new Map();
let EL_NF = 0, EL_DIRTY = 0, EL_SWAP = null, EL_CROP = 0, EL_ARSON = 0;
const EL_FX = [];    // 一下子的特效（不存檔）：{ x, y, k, t0 }
const EL_BURN_G = new Set(['WOOD'].map(n => G[n]));   // 能燒的地：草（amb.js 分成 GRASS 的）、田（FIELD 的）、木板地；4D 可以再加
const elG = (k) => (EL_SWAP && EL_SWAP.k === k ? EL_SWAP.g : GR[k]);   // 走上冰面時腳下暫時當成實地，問真正的地用這支
const EL_PUD = new Set();   // 地城的積水（elem2.js）：地面不換，照樣算水
const elWater = (k) => AM_GCAT[elG(k)] === AM_C.WATER || EL_PUD.has(k);
const elDeep = (k) => { const g = elG(k); return g === G.WATER || g === G.DEEP; };
const elBurnable = (k) => { const c = AM_GCAT[GR[k]], o = OB[k]; return (c === AM_C.GRASS || c === AM_C.FIELD || EL_BURN_G.has(GR[k])) && (!o || o === O.CROP || o === O.FARM) && !NODE_AT[k]; };
const elCell = (k) => EL_AT.get(k) || EL_NAT.get(k) || null;
const elKind = (k) => EL_KEY[k] || k;
const elList = () => S.elg || (S.elg = []);
// 鎮上：有律法的鎮的範圍、各區鎮城的框（trip.js TP_TOWN）、屋裡
function elTown(x, y) {
  if (BIN[K(x, y)] >= 0 || inTown(x, y)) return true;
  const T = typeof TP_TOWN !== 'undefined' && TP_TOWN[mapId()]; return !!T && T.r.some(r => x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3]);
}
const elRainy = () => outdoors() && SKC.wetWx.includes(SHL_TIME.weatherHere(S.t));
const elRainOn = (k) => BIN[k] < 0 && elRainy();
const elByName = (by) => (!by || by === P ? '' : typeof by === 'string' ? by : eName(by));
const elNear = (x, y) => Math.abs(x - P.x) + Math.abs(y - P.y) <= EL.NEAR;
function elFx(x, y, k) { if (EL_FX.length > 60) EL_FX.shift(); EL_FX.push({ x, y, k, t0: performance.now() }); }
// 四種元素第一次在玩家眼前發生：訊息列說一句，之後不說
const EL_SAY = { fire: '火燒起來了：會往旁邊的草延燒，水和雨澆得熄。', ice: '水面凍住了，走得過去；過一陣會化。', water: '渾身濕透：點不著火，但怕冰、怕雷。', thunder: '雷順著水傳開，泡在水裡的都挨了一下。' };
function elSay(kind, x, y) {
  const f = S.flags || (S.flags = {}), s = f.elSaid || (f.elSaid = {});
  if (s[kind] || P._away || (x !== undefined && !elNear(x, y))) return; s[kind] = 1; log(EL_SAY[kind], 'sys');
}

/* ---------- 給別項登記 ---------- */
// 怪的強弱與出手帶的元素：elFoeAdd('窯屍', { weak: ['火'], immune: ['冰'], atk: '冰' })（第一個參數是 FOE 的代號）
function elFoeAdd(mon, o) { EL_FOE[mon] = { weak: (o.weak || []).map(elKind), immune: (o.immune || []).map(elKind), atk: o.atk ? elKind(o.atk) : '' }; }
// 地形天生的效果：elTerrainAdd(圖, [[x, y], …], '火'|'冰'|'濕')：永遠在、不蔓延、不化、不進存檔
function elTerrainAdd(map, cells, f) { const L = EL_TERR[map] || (EL_TERR[map] = []); f = { 火: 'fire', 冰: 'ice', 濕: 'wet' }[f] || f; for (const [x, y] of cells) L.push({ k: K(x, y), f, n: 1 }); if (S && mapId() === map) elIndex(); }
const EL_STOF = { fire: 'fire', ice: 'ice', water: 'wet', thunder: 'shock', oil: 'oil' };
const elFoe = (e) => (e && e.k === 'mon' && (e.yp ? ypFoe(e) : EL_FOE[e.mon])) || null;   // ypFoe：帶元素詞綴的（foe_affix.js）
const elImm = (e, kind) => { const F = elFoe(e); return !!F && F.immune.includes(kind); };
const elWeak = (e, kind) => { const F = elFoe(e); return F && F.weak.includes(kind) ? EL.WEAK : 1; };
const elBeast = (e) => e.k === 'ani' || (e.k === 'mon' && !!foeLook(e.mon).spr);

/* ---------- 身上的狀態 ---------- */
function elHas(e, st) { return !!(e && e.el && e.el[st] > 0); }
function elClean(e) { const s = e.el; if (!s) return; for (const k of EL_ST) if (!(s[k] > 0)) delete s[k]; if (!s.fire && !s.burn) { delete s.by; delete s.bp; delete s.hp; } if (!s.wet) delete s.rw; if (!EL_ST.some(k => s[k])) delete e.el; }
function elOff(e, st) { if (!e || !e.el) return; if (st) delete e.el[st]; else delete e.el; if (e.el) elClean(e); if (e === P) UI.refresh(); }
const elSoaked = (e) => elHas(e, 'wet') && !e.el.rw;   // 泡水、被潑濕的（不是只淋了雨）
const elFloat = (e, t, c) => { if (!P._away) UI.float(e.x, e.y, t, c); };
// 對一個實體上狀態或起反應：st 'fire'|'wet'|'ice'|'shock'|'oil'|'chill'|'frz'；by 是誰（P、實體或名字）；o.pow 雷的傷害、o.quiet 不飄字。回這一下變成了什麼
function elOn(e, st, by, o) {
  o = o || {}; if (!e || e.dead || S.over && e === P) return '';
  if (e !== P && typeof childOk === 'function' && !childOk(e)) return '';   // 孩子：元素的狀態與傷害一律不落在身上
  const kind = { wet: 'water', shock: 'thunder', chill: 'ice', frz: 'ice', burn: 'fire' }[st] || st;
  if (elImm(e, kind)) { if (!o.quiet) elFloat(e, '不怕', '#cfd8dc'); return ''; }
  const s = e.el || {}, q = o.quiet, set = () => { e.el = s; elClean(e); };
  let r = '';
  if (st === 'fire' || st === 'burn') {
    if (s.wet || s.frz || s.chill) { r = s.frz || s.chill ? 'thaw' : 'dry'; delete s.wet; delete s.frz; delete s.chill; if (!q) elFloat(e, r === 'thaw' ? '解凍' : '烘乾', '#ffd8a0'); }   // 濕的烘乾、凍的解凍，這一下點不著
    else if (st === 'burn') { r = s.burn ? 'burn' : 'sear'; if (!s.fire && !s.burn) { s.by = elByName(by); if (by === P) s.bp = 1; else delete s.bp; delete s.hp; } s.burn = Math.max(s.burn || 0, o.n || EL.SEAR.beats); if (r === 'sear' && !q) { elFloat(e, '灼燒', '#ffb03a'); elFx(e.x, e.y, 'ignite'); } }
    else { const n = s.oil ? EL.FIRE.oilBeats : EL.FIRE.beats; r = s.fire ? 'burn' : 'ignite'; if (!s.fire) { s.by = elByName(by); if (by === P) s.bp = 1; else delete s.bp; delete s.hp; } s.fire = Math.max(s.fire || 0, n); if (r === 'ignite' && !q) { elFloat(e, '著火', '#ff8a3a'); elFx(e.x, e.y, 'ignite'); elSay('fire', e.x, e.y); } }
  } else if (st === 'wet') {
    if (s.fire || s.burn) { delete s.fire; delete s.burn; delete s.oil; r = 'douse'; if (!q) { elFloat(e, '滅了', '#9fc3e8'); elFx(e.x, e.y, 'steam'); } } else r = s.wet ? '' : 'wet';
    delete s.oil; s.wet = EL.WET.full; if (o.rain) { if (r) s.rw = 1; } else delete s.rw;   // rw：只淋了雨（風寒、寒意那份 sick.js、clime.js 本來就算了）
    if (r && !q && !o.rain) elSay('water', e.x, e.y);
  } else if (st === 'ice') {
    if (s.fire || s.burn) { delete s.fire; delete s.burn; r = 'douse'; if (!q) elFx(e.x, e.y, 'steam'); }
    else if (s.wet || s.chill) { delete s.chill; s.frz = EL.FRZ; r = 'freeze'; if (!q) { elFloat(e, '凍住', '#bfe6f4'); elFx(e.x, e.y, 'frost'); } }
    else { s.chill = EL.CHILL; r = 'chill'; if (!q) elFloat(e, '發冷', '#bfe6ff'); }
  } else if (st === 'chill' || st === 'frz') { s[st] = st === 'frz' ? EL.FRZ : EL.CHILL; r = st; }
  else if (st === 'oil') { if (!s.wet) { s.oil = EL.OIL; r = 'oil'; if (!q) elFloat(e, '沾油', '#c8a870'); } }
  else if (st === 'shock') {
    const seen = o.seen || new Set(); seen.add(e);
    const wet = !!s.wet, d = Math.round((o.pow || EL.ZAP) * (wet ? EL.WET_ZAP : 1)); s.shock = EL.SHOCK; r = 'shock'; set();
    if (!q) { elFloat(e, '感電', '#fff27a'); elFx(e.x, e.y, 'bolt'); }
    elDmg(e, d, 'thunder', elByName(by), by === P);
    if (wet) for (const [dx, dy] of DIRS) {   // 濕的：傳給隔壁濕的
      const x = e.x + dx, y = e.y + dy, n = P.x === x && P.y === y ? P : entAt(x, y);
      if (n && !seen.has(n) && elHas(n, 'wet')) elOn(n, 'shock', by, { pow: o.pow, seen });
    }
    return r;
  }
  set(); return r;   // 畫面：passTime、elHit 走完自己會 refresh
}
// 元素的傷害：玩家照扣、倒下寫是誰的火；別人：玩家的火第一次走 hitOn（惹到人、記罪、仇恨、人事照現成的走），之後直接扣
function elDmg(e, d, kind, byN, bp) {
  if (!e || e.dead || d <= 0) return;
  if (e === P) {
    if (S.over) return; P.hp -= d; UI.float(P.x, P.y, '-' + d, kind === 'fire' ? '#ff9a3a' : '#fff27a'); UI.stopAuto();
    if (P.hp <= 0) {
      const cause = kind === 'fire' ? (bp ? '自己放的火' : byN ? byN + '放的火' : '火') : (bp ? '自己引的雷' : byN ? byN + '的雷' : '雷');
      if (typeof wnAdd === 'function') wnAdd(kind === 'fire' ? 'cut' : 'inner', 1, cause);   // 燒倒是皮肉傷、雷打倒是內傷（wound.js 現成的兩種）
      playerDie(cause);
    }
    return;
  }
  if (typeof childOk === 'function' && !childOk(e)) return;
  d = Math.max(1, Math.round(d * elWeak(e, kind)));
  if (bp && !(e.el && e.el.hp)) { if (e.el) e.el.hp = 1; hitOn(e, { elDmg: d, label: kind === 'fire' ? '火' : '雷' }); return; }
  e.hp -= d; UI.float(e.x, e.y, '-' + d, kind === 'fire' ? '#ff9a3a' : '#fff27a');
  if (e.hp > 0) return;
  if (downable(e)) knockDown(e, 'fight', bp ? 1 : 0); else if (bp) foeDown(e); else { e.bleed = e.poison = e.brk = 0; killEnt(e, null); }
}
// strike 收 o.elDmg：固定傷害（元素的），不擲命中、不算護甲；其餘照原本（child.js 在外面再擋一次孩子）
{ const S0 = strike; strike = function (e, o) {
  if (o && o.elDmg) { const d = o.elDmg; e.hp -= d; UI.float(e.x, e.y, '-' + d, '#ff9a3a'); UI.flash(e); if (e.hp <= 0 && !downable(e)) foeDown(e); return d; }
  if (o && e && e.el && e.el.frz && ['fu', 'quan'].includes(weaponType())) o = Object.assign({}, o, { mult: (o.mult || 1) * EL.BLUNT });   // 凍住時挨鈍器（斧錘、拳腳）多五成
  return S0(e, o);
}; }

/* ---------- 地面的效果 ---------- */
function elIndex() {
  EL_AT.clear(); EL_NAT.clear(); EL_NF = 0;
  if (!S) return;
  for (const c of elList()) { EL_AT.set(c.k, c); if (c.f === 'fire') EL_NF++; }
  for (const c of EL_TERR[mapId()] || []) if (!EL_AT.has(c.k)) EL_NAT.set(c.k, c);
  EL_DIRTY = 1; elLights();
}
function elAdd(c) { elList().push(c); EL_AT.set(c.k, c); if (c.f === 'fire') { EL_NF++; EL_DIRTY = 1; } return c; }
function elDel(c) { const L = elList(), i = L.indexOf(c); if (i >= 0) L.splice(i, 1); if (EL_AT.get(c.k) === c) EL_AT.delete(c.k); if (c.f === 'fire') { EL_NF--; EL_DIRTY = 1; } }
function elAsh(c) { if (c.f === 'fire') { EL_NF--; EL_DIRTY = 1; } c.f = 'ash'; c.u = S.t + EL.ASH; delete c.r; delete c.o; delete c.t; }
// 點一格火（能燒的地、油）：上限 60 格；田裡的作物沒了；別人的田記一筆
function elIgnite(k, byN, bp, oil) {
  if (EL_NF >= EL.CAP) return null;
  const x = k % MW, y = (k / MW) | 0, town = elTown(x, y), old = EL_AT.get(k), u = S.t + (town ? EL.TOWN_MIN : ri(...(oil ? EL.OIL_BURN : EL.BURN)));
  let c; if (old) { c = old; for (const q of ['by', 'bp', 't', 'o', 'r']) delete c[q]; c.f = 'fire'; c.u = u; EL_NF++; EL_DIRTY = 1; } else c = elAdd({ k, f: 'fire', u });   // 油那一格就地點著（清單跑到一半不挪位置）
  if (byN) c.by = byN; if (bp) c.bp = 1; if (town) c.t = 1; if (oil) c.o = 1;
  if (OB[k] === O.CROP && !plantGone(k)) { S.plants[k] = S.t + EL.ASH; if (ZN[k] >= 0 && bp) EL_CROP++; }
  if (OB[k] === O.FARM && typeof fmAt === 'function') { const p = fmAt(mapId(), x, y); if (p && p.crop && (p.st === 'grow' || p.st === 'ripe')) p.st = 'dead'; }
  if (bp && town) EL_ARSON++;
  elSay('fire', x, y); return c;
}
// 冰化了：回到水；站在上面的落水變濕，深水的推到最近的岸
function elMelt(c) {
  elDel(c); const x = c.k % MW, y = (c.k / MW) | 0;
  elFx(x, y, 'splash');
  const e = P.x === x && P.y === y ? P : entAt(x, y); if (!e) return;
  elOn(e, 'wet', null, { quiet: 1 }); if (EL_PUD.has(c.k)) return; elFloat(e, '落水', '#9fc3e8');
  if (e === P) log(c.eb ? '潮水漲了回來，你掉進水裡。' : '腳下的冰化了，你掉進水裡。', 'bad');
  if (!elDeep(c.k)) return;
  const seen = new Set([c.k]); let q = [c.k];
  for (let r = 0; r < 8 && q.length; r++) {
    const nq = [];
    for (const k of q) for (const [dx, dy] of DIRS) {
      const nx = (k % MW) + dx, ny = ((k / MW) | 0) + dy, nk = K(nx, ny); if (!inb(nx, ny) || seen.has(nk)) continue; seen.add(nk);
      if (passable(nx, ny, e === P ? undefined : e) && !entAt(nx, ny) && !(P.x === nx && P.y === ny) && !EL_AT.has(nk)) { moveEnt(e, nx, ny); e._path = null; if (e === P) log('你撲騰著爬上了岸。', 'bad'); return; }
      nq.push(nk);
    }
    q = nq;
  }
}
// 每一步（2 分鐘，worldStep 後面）：燒完變焦土、雨澆熄、蔓延；冰化、焦土長回來、油乾。只跑清單
function elStep() {
  const L = S.elg; if (!L || !L.length) return;
  const rain = elRainy(), wx = outdoors() ? SHL_TIME.weatherHere(S.t) : '', se = SHL_TIME.seasonOf(S.t);
  let mul = /snow|blizzard/.test(wx) ? EL.SNOW : se === 1 && wx === 'clear' ? EL.DRY : 1, wd = null;
  if (EL_NF) { const w = SHL_TIME.windAt(S.t); if (w.level > 0) wd = { d: { E: [-1, 0], W: [1, 0], N: [0, 1], S: [0, -1] }[w.dir] || [0, 0], lv: w.level }; }
  const n0 = L.length;
  for (let i = n0 - 1; i >= 0; i--) {
    const c = L[i]; if (!c) continue;
    if (c.f === 'fire') {
      if (rain && BIN[c.k] < 0) { if (!c.r) c.r = S.t + ri(...EL.RAIN) * 2; if (S.t >= c.r) { elAsh(c); if (elNear(c.k % MW, (c.k / MW) | 0)) elFx(c.k % MW, (c.k / MW) | 0, 'steam'); continue; } }
      if (S.t >= c.u) { elAsh(c); continue; }
      if (c.t || EL_NF >= EL.CAP) continue;   // 鎮上的火不蔓延；滿 60 格不再蔓延
      const x = c.k % MW, y = (c.k / MW) | 0;
      for (const [dx, dy] of DIRS) {
        const nx = x + dx, ny = y + dy; if (!inb(nx, ny)) continue; const nk = K(nx, ny), o = EL_AT.get(nk);
        if (o ? o.f !== 'oil' : !elBurnable(nk) || EL_NAT.has(nk) || elTown(nx, ny)) continue;
        let p = o ? EL.OILCATCH : EL.SPREAD * mul;
        if (wd) p *= dx === wd.d[0] && dy === wd.d[1] ? 1 + wd.lv : dx === -wd.d[0] && dy === -wd.d[1] ? EL.UPWIND : 1;
        if (rain && BIN[nk] < 0) p = 0;
        if (rnd() < p) elIgnite(nk, c.by, c.bp, !!o);
        if (EL_NF >= EL.CAP) break;
      }
    } else if (S.t >= c.u) { if (c.f === 'ice') elMelt(c); else elDel(c); }
  }
  if (L.length > EL.ASH_CAP + EL.CAP + EL.ICE_CAP) { const ash = L.filter(c => c.f === 'ash').sort((a, b) => a.u - b.u); for (const c of ash.slice(0, L.length - EL.ASH_CAP - EL.CAP - EL.ICE_CAP)) elDel(c); }
  if (EL_DIRTY) elLights();
  elCrimes();
}
// 玩家放的火：鎮上燒起來記「放火」、燒到別人的田記偷（同一步合成一件，不洗版）
function elCrimes() {
  if (EL_ARSON) { EL_ARSON = 0; crime('el_arson', {}); }
  if (EL_CROP) { const v = (ITEMS.wheat ? ITEMS.wheat.v : 2) * EL_CROP; EL_CROP = 0; crime('steal', { value: v }); }
}
// 燒著的格子會亮（跟營火一樣進 LIGHTS）
function elLights() {
  EL_DIRTY = 0;
  for (let i = LIGHTS.length - 1; i >= 0; i--) if (LIGHTS[i].el) LIGHTS.splice(i, 1);
  for (const m of [EL_AT, EL_NAT]) for (const c of m.values()) if (c.f === 'fire') LIGHTS.push({ x: c.k % MW, y: (c.k / MW) | 0, r: 2.4, o: O.CAMPFIRE, el: 1 });
}
// 炎州每次重排光源會把整份 LIGHTS 清掉（map_yanzhou.js yzuLights）：排完把火光補回去
if (typeof yzuLights === 'function') { const Y0 = yzuLights; yzuLights = function () { Y0.apply(this, arguments); elLights(); }; }
function elFireNear(x, y, r) {
  if (!EL_NF && !EL_NAT.size) return false;
  for (const m of [EL_AT, EL_NAT]) for (const c of m.values()) if (c.f === 'fire' && Math.max(Math.abs((c.k % MW) - x), Math.abs(((c.k / MW) | 0) - y)) <= r) return true;
  return false;
}
// 打一格或一片：地面起反應、那一格上的人上狀態。回 { lit, ice, douse, melt, ents }
function elHit(x, y, kind, o) {
  o = o || {}; kind = elKind(kind); const by = o.by, r = o.r || 0, bp = by === P, byN = elByName(by), res = { lit: 0, ice: 0, douse: 0, melt: 0, ents: [] };
  if (!S || S.over) return res;
  if (kind === 'thunder') elZapWater(x, y, o, res);
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.abs(dx) + Math.abs(dy) > r) continue; const cx = x + dx, cy = y + dy; if (!inb(cx, cy)) continue;
    const k = K(cx, cy), c = elCell(k);
    if (!(c && c.n)) {   // 天生的不會變
      if (kind === 'fire') {
        if (c && c.f === 'ice' && !c.eb) { elMelt(c); res.melt++; }
        else if (c && c.f === 'oil') { if (elIgnite(k, byN, bp, 1)) res.lit++; }
        else if (!c && elBurnable(k)) { if (elRainOn(k)) { if (elNear(cx, cy)) elFx(cx, cy, 'steam'); } else if (elIgnite(k, byN, bp)) res.lit++; }
      } else if (kind === 'ice') {
        if (c && c.f === 'fire') { elAsh(c); elFx(cx, cy, 'steam'); res.douse++; }
        else if (c && c.f === 'ice') c.u = c.eb ? c.u : S.t + EL.ICE_H[SHL_TIME.seasonOf(S.t)] * 60;
        else if (!c && elWater(k) && elList().filter(q => q.f === 'ice').length < EL.ICE_CAP) { elAdd({ k, f: 'ice', u: S.t + EL.ICE_H[SHL_TIME.seasonOf(S.t)] * 60 }); elFx(cx, cy, 'crack'); res.ice++; elSay('ice', cx, cy); }
      } else if (kind === 'water') {
        if (c && c.f === 'fire') { elAsh(c); elFx(cx, cy, 'steam'); res.douse++; }
        else elFx(cx, cy, 'splash');
      } else if (kind === 'oil') {
        if (!c && !elWater(k) && passable(cx, cy) && !OB[k]) elAdd({ k, f: 'oil', u: S.t + EL.OIL_DRY });
      }
    }
    const e = P.x === cx && P.y === cy ? P : entAt(cx, cy);
    if (e && e !== by && !(o.skipP && e === P)) { const rr = elOn(e, EL_STOF[kind], by, { pow: o.pow }); if (rr) res.ents.push(e); }
  }
  if (EL_DIRTY) elLights();
  elCrimes(); UI.refresh(); return res;
}
// 雷打在水上：連在一起的水、半徑 4 格內，泡在水裡的全部感電受傷（打中的那一格由 elHit 自己處理）
function elZapWater(x, y, o, res) {
  const k0 = K(x, y); if (!inb(x, y) || !elWater(k0) || (EL_AT.get(k0) || {}).f === 'ice') return;
  const seen = new Set([k0]), q = [k0], hit = new Set();
  while (q.length) {
    const k = q.shift(), cx = k % MW, cy = (k / MW) | 0;
    if (k !== k0) { const e = P.x === cx && P.y === cy ? P : entAt(cx, cy); if (e && e !== o.by) hit.add(e); }
    for (const [dx, dy] of DIRS) { const nx = cx + dx, ny = cy + dy, nk = K(nx, ny); if (!inb(nx, ny) || seen.has(nk) || Math.abs(nx - x) + Math.abs(ny - y) > EL.ZAP_R || !elWater(nk) || (EL_AT.get(nk) || {}).f === 'ice') continue; seen.add(nk); q.push(nk); }
  }
  for (const e of hit) { elOn(e, 'shock', o.by, { pow: o.pow }); res.ents.push(e); }
  if (hit.size || elNear(x, y)) elSay('thunder', x, y);
}
// 給別項問這一格：{ f 地面效果（'' 沒有）, hot 站上去會著火, walk 走得過去（冰面算）, water 是水, ice, native 天生的 }
function elTile(x, y, e) {
  if (!inb(x, y)) return { f: '', hot: false, walk: false, water: false, ice: false, native: false };
  const k = K(x, y), c = elCell(k), f = c ? c.f : '';
  return { f, hot: f === 'fire', walk: passable(x, y, e), water: elWater(k), ice: f === 'ice', native: !!(c && c.n) };
}

/* ---------- 每一拍：身上的狀態倒數、站在火上著火、雨淋濕、晴天屋裡火邊烘乾 ---------- */
function elDryRate(e) {
  const x = e.x, y = e.y;
  if (elFireNear(x, y, 2) || (fires().length && fires().some(f => fireState(f) === 'fire' && Math.max(Math.abs(f.x - x), Math.abs(f.y - y)) <= WARM_R))) return EL.WET.fire;
  return !outdoors() || BIN[K(x, y)] >= 0 ? EL.WET.in : EL.WET.out;
}
function elEntBeat(e, wetNow) {
  const k = K(e.x, e.y), c = elCell(k);
  if (wetNow) elOn(e, 'wet', null, { quiet: 1, rain: 1 });
  else if (elWater(k) && !(c && c.f === 'ice') && passable(e.x, e.y, e === P ? undefined : e)) elOn(e, 'wet', null, { quiet: 1 });   // 泡在淺水裡
  if (c && c.f === 'fire') elOn(e, 'fire', c.bp ? P : c.by);
  else if (c && c.f === 'oil') elOn(e, 'oil', null, { quiet: 1 });
  else if (c && c.f === 'wet') elOn(e, 'wet', null, { quiet: 1, rain: 1 });   // 濕地只濕腳：跟淋雨同一檔
  const s = e.el; if (!s) return;
  if (s.fire > 0) {
    const d = s.oil ? EL.FIRE.oilDmg : EL.FIRE.dmg, byN = s.by, bp = s.bp;
    elDmg(e, d, 'fire', byN, bp);
    if (e.dead || S.over) return;
    if (e.el && e.el.fire) { if (!--e.el.fire) delete e.el.oil; elClean(e); }   // 沾油燒完就沒了
    for (const [dx, dy] of DIRS) {   // 旁邊一格沒濕的有一成五被引燃
      const nx = e.x + dx, ny = e.y + dy, n = P.x === nx && P.y === ny ? P : entAt(nx, ny);
      if (n && !n.dead && !elHas(n, 'wet') && !elHas(n, 'fire') && rnd() < EL.FIRE.catch) elOn(n, 'fire', bp ? P : byN);
    }
  }
  if (e.el && e.el.burn > 0) {
    elDmg(e, EL.SEAR.dmg, 'fire', e.el.by, e.el.bp); if (e.dead || S.over) return;
    if (e.el && e.el.burn) { e.el.burn--; elClean(e); }
  }
  const t = e.el; if (!t) return;
  if (t.wet > 0 && !wetNow) t.wet -= elDryRate(e);
  for (const st of ['chill', 'frz', 'shock']) if (t[st] > 0) t[st]--;
  if (t.oil > 0 && !t.fire) t.oil--;
  elClean(e);
}
function elBeat() {
  if (!S || !P || S.over) return;
  const rain = elRainy();
  elEntBeat(P, rain && exposure() !== 'indoor' && !sheltered());
  for (const e of S.ents) {
    if (e.dead) { if (e.el) delete e.el; continue; }
    const wetNow = rain && BIN[K(e.x, e.y)] < 0 && Math.abs(e.x - P.x) + Math.abs(e.y - P.y) <= EL.NEAR;   // 雨只淋玩家附近的
    if (!e.el && !wetNow && !elCell(K(e.x, e.y)) && !elWater(K(e.x, e.y))) continue;
    if (typeof childOk === 'function' && !childOk(e)) { delete e.el; continue; }
    elEntBeat(e, wetNow);
    if (S.over) return;
  }
}
{ const C0 = combatBeat; combatBeat = function () { C0(); if (!S.over) hookRun(elBeat); }; }
{ const W0 = worldStep; worldStep = function (tk) { W0(tk); if (!S.over) hookRun(elStep); }; }

/* ---------- 狀態的影響 ---------- */
// 發冷：你的速度慢三成
{ const PS0 = playerSpeed; playerSpeed = function () { const v = PS0(); return P && P.el && P.el.chill ? Math.round(v * EL.SLOW * 10) / 10 : v; }; }
// 怪：凍住、感電不長行動條；發冷長得慢三成
{ const F0 = foeTicks; foeTicks = function (e, tk) { const s = e.el; if (s) { if (s.frz || s.shock) return; if (s.chill) tk *= EL.SLOW; } return F0(e, tk); }; }
function elRun(e) {   // 獸著火：往沒火的地方亂跑，不打人
  const ds = DIRS.slice().sort(() => rnd() - .5), pf = e.k === 'mon' ? passMon : passable;
  for (const [dx, dy] of ds) { const nx = e.x + dx, ny = e.y + dy; if (pf(nx, ny, e) && !entAt(nx, ny) && !(P.x === nx && P.y === ny) && !((EL_AT.get(K(nx, ny)) || {}).f === 'fire')) { moveEnt(e, nx, ny); e._path = null; return; } }
}
function elRoll(e) { if (rnd() < EL.NPC_ROLL) { delete e.el.fire; delete e.el.oil; elClean(e); elFloat(e, '打滾', '#9fc3e8'); elFx(e.x, e.y, 'steam'); return true; } return false; }
{ const M0 = monTurn; monTurn = function (e) {
  const s = e.el;
  if (s && (s.frz || s.shock)) return;
  if (s && s.fire) { if (elBeast(e)) return elRun(e); if (elRoll(e)) return; }   // 人形的：打滾（五成滅），沒滅照打
  return M0(e);
}; }
{ const N0 = npcTurn; npcTurn = function (e) {
  const s = e.el;
  if (s && e.k !== 'mon') {
    if (s.frz || s.shock) return;
    if (s.chill && rnd() > EL.SLOW) return;
    if (s.fire) { if (e.k === 'ani') return elRun(e); if (!elRoll(e)) return elRun(e); return; }
  }
  return N0(e);
}; }
// 走不走得過去：冰面可以走（腳下暫時當實地）；鎮民、牲畜不踩燒著的格子
{ const P0 = passable; passable = function (x, y, e) {
  if ((EL_AT.size || EL_NAT.size) && inb(x, y)) {
    const k = K(x, y), c = EL_AT.get(k) || EL_NAT.get(k);
    if (c) {
      if (c.f === 'fire' && e && e.k !== 'mon' && !e.follow) return false;
      if (c.f === 'ice' && elWater(k)) { const g = GR[k]; GR[k] = G.SAND; try { return P0(x, y, e); } finally { GR[k] = g; } }
    }
  }
  return P0(x, y, e);
}; }
// 你：凍住、感電時動不了（按方向鍵就是等這一拍過去）；走上冰面
{ const T0 = tryMove; tryMove = function (dx, dy, atk) {
  if (S && !S.over && !S.arrest && P.el && (P.el.frz || P.el.shock)) { log(P.el.frz ? '你凍住了，動不了。' : '你渾身發麻，動不了。', 'bad'); endTurn(); return true; }
  const x = P.x + dx, y = P.y + dy, k = inb(x, y) ? K(x, y) : -1, c = k >= 0 && elCell(k);
  if (c && c.f === 'ice' && elWater(k) && !entAt(x, y)) { EL_SWAP = { k, g: GR[k] }; GR[k] = G.SAND; try { return T0(dx, dy, atk); } finally { GR[k] = EL_SWAP.g; EL_SWAP = null; } }
  return T0(dx, dy, atk);
}; }
{ const U0 = useSlot; useSlot = function (i, tgt) { if (P.el && (P.el.frz || P.el.shock)) { log(P.el.frz ? '你凍住了，動不了。' : '你渾身發麻，動不了。', 'bad'); endTurn(); return 'done'; } return U0(i, tgt); }; }
// 踩進水裡就濕（淺水、淺灘；冰面上不算）
{ const MS0 = mapStepped; mapStepped = function () { const r = MS0(); if (S && !S.over && !P._away) { const k = K(P.x, P.y); if (elWater(k) && !((elCell(k) || {}).f === 'ice')) elOn(P, 'wet', null, { quiet: !!elHas(P, 'wet') }); } return r; }; }
// 怪出手帶元素（elFoeAdd 的 atk）：打中你才上
{ const FA0 = foeAct; foeAct = function (e) { const F = elFoe(e), hp = P.hp, r = FA0(e); if (r && F && F.atk && !S.over && P.hp < hp) elOn(P, EL_STOF[F.atk], e); return r; }; }
// 燒著的格子跟營火一樣：擋寒（clime.js 讀 campCold）
{ const CC0 = campCold; campCold = function () { const r = CC0(); return r === null && S && P && elFireNear(P.x, P.y, WARM_R) ? SHL_DATA.TIME.COLD.RELIEF.camp[wxHere()] : r; }; }
// 濕身（泡水、被潑）時野外的寒意累積加倍；淋雨雪那份天候已經算在 coldRate 裡，不重複算
{ const CR0 = coldRate; coldRate = function () { const r = CR0(); return r > 0 && P && elSoaked(P) && !elWater(K(P.x, P.y)) && !(elRainy() && exposure() !== 'indoor' && !sheltered()) ? r * 2 : r; }; }   // 泡在水裡那份各圖的 coldRate 自己算（腐骨沼、瘴澤）
// 風寒：sick.js 的「淋雨雪 3 小時」就是濕身；泡水、被潑的濕也照同一個累積算（腐骨沼、瘴澤的涉水各圖自己算，不重複）
{ const ST0 = sickTick; sickTick = function (o) {
  const x = P && P.sick, a0 = x && x.acc ? x.acc.wet || 0 : 0; ST0(o);
  if (!P || S.over || !x || !elSoaked(P) || x.wetDay === day() || P._away) return;
  if (elRainy() && exposure() === 'outdoor' && !sheltered()) return;   // 淋雨那份 sickTick 自己算了
  if (exposure() !== 'outdoor' || elWater(K(P.x, P.y))) return;
  x.acc.wet = a0; if (sickAcc('wet', 'fenghan', SKC.wetH, SKC.wetP, 'wet')) x.wetDay = day();
}; }

/* ---------- 你這邊的來源：點火（拿著點著的火把）、打滾（著火時） ---------- */
const elTorch = () => !!(P.lights && P.lights.torch && P.lights.torch.until > S.t);
const elFace = () => { const f = P.face || [P.fx || 1, 0]; return [P.x + f[0], P.y + f[1]]; };
function elBarKind() { if (!S || !P) return ''; if (elHas(P, 'fire') || elHas(P, 'burn')) return 'roll'; if (elTorch()) return 'torch'; return ''; }
function elTorchUse() {
  if (!elTorch()) return log('手上沒有點著的火把。', 'bad');
  const [x, y] = elFace(); if (!inb(x, y)) return;
  UI.bump(P, x - P.x, y - P.y);
  const e = entAt(x, y), k = K(x, y), c = elCell(k), can = e || xnAt(k) || elBurnable(k) || (c && (c.f === 'ice' || c.f === 'oil'));
  if (!can) { log(c && c.f === 'fire' ? '那一格已經在燒了。' : c && c.f === 'ash' ? '那一格燒過了，點不著。' : '面前沒有點得著的東西（草、田、木板地，或人）。'); return; }
  if (!e && elRainOn(k) && !(c && c.f === 'ice')) { log('雨裡點不著。', 'bad'); elFx(x, y, 'steam'); return passTime(2, { w: actW('item') }); }
  if (e && typeof childOk === 'function' && !childOk(e)) { log(childSay()); return; }
  const r = elHit(x, y, 'fire', { by: P, skipP: 1 });
  if (!r.lit && !r.melt && !r.ents.length && e && !e.dead) log(`${eName(e)}身上沒點著。`);
  passTime(2, { w: actW('item') });
}
function elRollUse() {
  if (!elHas(P, 'fire') && !elHas(P, 'burn')) return;
  UI.float(P.x, P.y, '打滾', '#9fc3e8');
  if (rnd() < EL.ROLL) { delete P.el.fire; delete P.el.burn; delete P.el.oil; elClean(P); elFx(P.x, P.y, 'steam'); log('你在地上打滾，把火壓熄了。', 'good'); }
  else log('你在地上打滾，火還沒熄。', 'bad');
  passTime(2, { w: actW('item') });
}
function elBarPress() { const k = elBarKind(); if (!k || !canAct()) return; lastAct = performance.now(); auto = null; if (k === 'roll') elRollUse(); else elTorchUse(); }
function elBarView() {
  const k = elBarKind(); if (!k) return null;
  return k === 'roll' ? { url: elIcoURL('fire'), name: '打滾', on: 1, tip: '<b>打滾</b>\n身上著火時在地上打滾：一拍五成把火壓熄。跳進水裡一定滅。' }
    : { url: itemIconURL('wood'), name: '點火', tip: '<b>點火</b>\n用手上的火把點面前那一格：草、田、木板地會燒起來，人會著火。\n<small>鎮上放火有人看見算罪；雨裡點不著。</small>' };
}
// 技能列 X 後面多一格（Y；V 是上下馬）：拿著點著的火把＝點火；身上著火＝打滾
{ const RB0 = renderSkillBar; renderSkillBar = function () {
  RB0.apply(this, arguments); if (!S) return;
  const el = $('skills'), old = el.querySelector('.sk[data-i="v"]'), v = elBarView();
  if (old) old.remove(); if (!v) return;
  el.insertAdjacentHTML('beforeend', cellHTML(v, 'Y', 'v')); shPlace();
}; }
{ const TF0 = tipFor; tipFor = function (i) { if (i === 'v') { const v = elBarView(); return v ? v.tip : ''; } return TF0(i); }; }
$('skills').addEventListener('click', (ev) => { const b = ev.target.closest('.sk[data-i="v"]'); if (!b) return; ev.stopImmediatePropagation(); b.blur(); elBarPress(); }, true);
addEventListener('keydown', (ev) => { if (ev.code !== 'KeyY' || ev.repeat || PANEL || HEAD || AIM || /INPUT|TEXTAREA/.test((ev.target || {}).tagName || '')) return; if (elBarKind()) { ev.preventDefault(); elBarPress(); } });

/* ---------- 狀態牌、說明卡、世界鐘 ---------- */
const EL_COL = { fire: '#ff8a3a', burn: '#ffb03a', wet: '#7ab8f0', chill: '#bfe6ff', frz: '#9fd8f0', shock: '#ffe23a', oil: '#c8a870' };
function elLeft(st) { const s = P.el; if (!s) return 0; return st === 'wet' ? Math.ceil(s.wet / (elRainy() && exposure() !== 'indoor' && !sheltered() ? EL.WET.out : elDryRate(P))) : s[st]; }
{ const CT0 = combatTags; combatTags = function () {
  let t = CT0(); if (!P.el) return t;
  for (const st of EL_ST) if (P.el[st] > 0) t += `<span class="tag" style="color:${EL_COL[st]}"${tipAt('el:' + st)}><img src="${elIcoURL(st)}" alt="" style="width:14px;height:14px;vertical-align:-2px;image-rendering:pixelated">${EL_NAME[st]} ${elLeft(st)}</span>`;
  return t;
}; }
const EL_TIP = {
  fire: ['身上著火了。', () => `每拍掉 ${P.el.oil ? EL.FIRE.oilDmg : EL.FIRE.dmg} 點生命；旁邊的人可能被引燃。`, '按 Y 打滾（一拍五成滅）、跳進水裡、淋雨都會滅。'],
  burn: ['皮肉燙著了，火星還沒散。', () => `每拍掉 ${EL.SEAR.dmg} 點生命；不會燒到旁邊的人。`, '按 Y 打滾（一拍五成滅）、碰水、淋雨都會滅。'],
  wet: ['渾身濕透。', () => '點不著火；挨冰會凍住、挨雷多五成還傳給旁邊濕的；野外寒意長得快。', '晴天在外 1 小時、屋裡半小時、火邊 10 分鐘就乾。'],
  chill: ['凍得發僵。', () => `動作慢三成。`, '火烤一下就好；時間到自己好。'],
  frz: ['整個人凍住了。', () => '動不了；這時挨斧錘、拳腳多五成。', '火烤一下就化；時間到自己好。'],
  shock: ['被雷打得發麻。', () => '這一拍動不了。', '時間到自己好。'],
  oil: ['身上沾了油。', () => '碰到火燒得久、燒得痛（8 拍，每拍 4）。', '弄濕就沒了；一天後自己乾。']
};
TIPS.el = (st) => { if (!EL_TIP[st]) return null; const [what, now, fix] = EL_TIP[st]; return { t: EL_NAME[st], what, now: P.el && P.el[st] ? now() : '', left: P.el && P.el[st] ? `還有 ${elLeft(st)} 拍（一拍約 2 分鐘）。` : '', fix }; };
lvHoldAdd(() => (P && elHas(P, 'fire') ? '著火：你身上著火了。按 Y 打滾，或跳進水裡。' : ''));

/* ---------- 律法：放火 ---------- */
DEED.el_arson = { cls: 'evil', base: 3, charge: 'el_arson' }; CHARGE.el_arson = { wang: 8 }; CHARGE_N.el_arson = DEED_N.el_arson = '放火';

/* ---------- 存檔、換圖 ---------- */
MAP_KEYS.push('elg');
{ const G0 = gotoMap; gotoMap = function (id, x, y) {
  const from = mapId(), L0 = S.elg; EL_AT.clear(); EL_NAT.clear(); EL_NF = 0; G0.apply(this, arguments);
  if ((mapId() !== from && S.elg === L0) || !S.elg) S.elg = [];   // 沒去過的圖、舊存檔收起來的圖：一份新的
  elIndex();
}; }
{ const ML0 = mapLoad; mapLoad = function () { ML0(); if (!S.elg) S.elg = []; elIndex(); }; }
{ const NG0 = newGame; newGame = function () { NG0.apply(this, arguments); S.elg = []; elIndex(); }; }

/* ---------- 畫 ---------- */
const elView = () => [Math.max(0, (camx >> 4) - 1), Math.max(0, (camy >> 4) - 1), Math.min(MW - 1, ((camx + VW) >> 4) + 1), Math.min(MH - 1, ((camy + VH) >> 4) + 1)];
{ const A0 = amGround; amGround = function (now) {
  A0(now); if (!S || !(EL_AT.size || EL_NAT.size)) return;
  const [x0, y0, x1, y1] = elView(), dn = !outdoors();
  for (const m of [EL_AT, EL_NAT]) for (const c of m.values()) {
    const x = c.k % MW, y = (c.k / MW) | 0; if (x < x0 || x > x1 || y < y0 || y > y1 || (dn && !VIS[c.k])) continue;
    const sx = x * 16 - camx, sy = y * 16 - camy;
    if (c.f === 'fire') elDrawFire(vg, sx, sy, c.k, now, c.u - S.t <= 4 && !c.n);
    else if (c.f === 'ash') elDrawAsh(vg, sx, sy, c.k);
    else if (c.eb) ycmDrawEbb(vg, sx, sy, c.k, c.u - S.t < 6);   // 退潮祝（art_magic2.js）
    else if (c.f === 'wall') ycmDrawWall(vg, sx, sy, c.k, c.u - S.t < 4);
    else if (c.f === 'ice') elDrawIce(vg, sx, sy, c.k, now, c.u - S.t < 30 && !c.n);
    else if (c.f === 'oil') elDrawOil(vg, sx, sy, c.k, now);
  }
}; }
{ const D0 = drawEnt; drawEnt = function (e, p, now) {
  D0(e, p, now); const s = e.el; if (!s || e.dead) return;
  if (e !== P && e.down) return;
  const sx = Math.round(p[0] * 16 - camx), dy = Math.round(p[1] * 16 - camy) - 3 - Math.round(p[2] || 0);
  elDrawBody(vg, s, sx, dy, now, e._seed || 0);
  let i = 0; for (const st of EL_ST) if (s[st] > 0 && i < 2) { vg.drawImage(elIco(st), sx + 11 - i * 9, dy - (e.k === 'mon' ? 18 : 11)); i++; }   // 頭上的小圖示（怪頭上有意圖圖示，往上一點）
}; }
{ const DS0 = drawSparks; drawSparks = function (now, dn) {
  DS0(now, dn); if (!EL_FX.length) return;
  for (let i = EL_FX.length - 1; i >= 0; i--) { const f = EL_FX[i], t = (now - f.t0) / 700; if (t >= 1) { EL_FX.splice(i, 1); continue; } if (t >= 0) elDrawFx(vg, f, f.x * 16 - camx, f.y * 16 - camy, t); }
}; }
