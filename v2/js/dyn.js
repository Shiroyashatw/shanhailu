'use strict';
/* V2-CB 動態地點與路上的事（只做灰窯原）。規則與數字照舊版 js/dyn.js、dyn_data.js、dyn_events.js（SPEC-DYN）：
 * 十三個固定空位，每天清晨（game.js dawn → dynDawn）各區塊擲一次骰生成：流寇營、獸巢（含獸潮源頭）、遊方市集、遺跡（兩層小地城）、
 * 災後廢墟（一層小地城，只由事件生：dynSpawn）、野壇（十二神祭前後）。到期、官府清剿、被洗劫就收掉，格子還原。
 * 路上的事：每天清晨在官道與野徑擲 0–2 件，人站在路上、頭上有「！」，傍晚沒人管就照舊版的結局收掉。
 * 後果落在既有的系統：善惡（lawDeed）、地方好感（favorAdd）、行會聲望（gd）、委託榜（S.quests）、傳聞（rumorNew）、墳（S.npc.graves）；
 * 舊版的城況（P、O、B…）第二版沒有，townShift(k, n) 只記數。
 * 存檔：S.dyn = { seq, sites[], slotCd{}, blockCd{}, lastCamp, firstBorn, ev[], baits[], town{}, mods[], graves[], mist, tideCut, dd } */

let DYN_ON = true;   // 測試用：false 時清晨不生成地點與路上的事（到期、收掉照常）
const DYB = { gd: { n: '官道', cap: 3 }, yj: { n: '野徑', cap: 2 }, yk: { n: '古窯一帶', cap: 3 }, fz: { n: '沼邊', cap: 3 }, sj: { n: '獸徑', cap: 3 } };
const DY_BLOCKS = ['gd', 'yj', 'yk', 'fz', 'sj'];
// 空位：中心格、區塊、地名、能放的類型（舊版 SL：C 營、D 巢、E 市集、R 遺跡、A 野壇；廢墟哪一格都能放）
const DY_SLOTS = [
  { x: 92, y: 59, b: 'gd', n: '岔口北邊的官道旁', k: ['fair', 'camp'] },   // 原本在 (88,50)，那塊地蓋了灰窯驛站（mount.js STN.hy）
  { x: 62, y: 59, b: 'yj', n: '岔口西路的路邊', k: ['fair', 'den'] },
  { x: 70, y: 50, b: 'gd', n: '鎮南的荒地', k: ['camp', 'den', 'altar'] },
  { x: 100, y: 60, b: 'fz', n: '沼邊的高地', k: ['camp', 'den'] },
  { x: 104, y: 72, b: 'fz', n: '往沼地的岔路東邊', k: ['camp', 'den', 'relic'] },
  { x: 44, y: 62, b: 'yk', n: '溪東的荒坡', k: ['camp', 'den', 'relic'] },
  { x: 85, y: 74, b: 'yk', n: '廢礦東邊', k: ['fair', 'camp', 'altar'] },
  { x: 32, y: 73, b: 'sj', n: '獸徑東頭', k: ['camp', 'den', 'relic'] },
  { x: 45, y: 69, b: 'sj', n: '溪東的亂石坡', k: ['den', 'relic', 'altar'] },
  { x: 12, y: 31, b: 'yj', n: '西路北邊的荒地', k: ['camp', 'den', 'altar'] },   // 原本在 (10,38)，V2-CA 往官道的路從那裡過
  { x: 40, y: 50, b: 'yj', n: '溪東的林地', k: ['camp', 'den', 'relic'] },
  { x: 12, y: 20, b: 'yk', n: '西北的荒原', k: ['camp', 'den', 'relic'] },
  { x: 41, y: 26, b: 'gd', n: '墳場西邊的荒地', k: ['camp', 'den', 'altar'] }   // 原本在 (52,36) 古窯南路旁，那塊地第 38 批圈進鎮裡蓋了待售的宅子
];
const DY_NAME = { camp: '流寇營', den: '獸巢', src: '獸潮源頭', fair: '遊方市集', relic: '遺跡', ruin: '災後廢墟', altar: '野壇' };
// 數字（舊版 dyn_data.js）
const DYK = {
  camp: { w: { gd: .6, yj: 1.5, yk: 1, fz: .8, sj: .3 }, life: [8, 12], gov: [.02, .02], bigK: 1 / 40, big: [.2, .7], men: [2, 4], raid: { after: 2, pay: { 2: 35, 4: 59 } }, silver: [10, 20], goodsP: .5 },
  den: { w: { yj: .8, yk: .6, fz: .5, sj: 1.5 }, p: .02, life: [6, 10], lifeAut: [8, 12], gov: .04,
    foes: { yj: ['boar', 'wolf'], yk: ['boar'], fz: ['leech', 'leech'], sj: ['wolf', 'wolf'], gd: ['wolf', 'boar'] }, src: ['redboar', 'wolf'], srcP: .5 },
  fair: { w: { gd: 1, yj: .3, yk: .3 }, life: [2, 3], hours: [7, 17], rain: .5, raidP: .15, ruinP: .3,
    goods: ['pot_hp', 'pot_ft', 'antidote', 'tea', 'ration', 'bread', 'poison_oil', 'leaf_qx', 'herb_zx'], n: 6 },
  relic: { w: { gd: .3, yj: .3, yk: .8, fz: 1, sj: 1.5 }, p: .008, life: [4, 7], mist: 5, probe: [[['bone_relic', 1]], [['blood_moss', 2]]],
    pool: { gd: { 1: [['corpse'], ['wolf']], 2: [['corpse', 'corpse'], ['boar']] }, yj: { 1: [['corpse'], ['wolf']], 2: [['corpse', 'corpse'], ['boar']] },
      yk: { 1: [['corpse'], ['bug', 'bug']], 2: [['corpse', 'corpse'], ['corpse', 'bug']] }, fz: { 1: [['leech', 'leech'], ['corpse']], 2: [['bogcorpse'], ['leech', 'corpse']] },
      sj: { 1: [['wolf', 'wolf'], ['corpse']], 2: [['wraith'], ['corpse', 'wolf']] } } },
  ruin: { life: [5, 8], pay: 20, scav: [['pig_iron', 1], ['ore_fe', 1], ['bread', 1], ['salt', 1]], pool: { 1: [['corpse'], ['wolf'], ['bug', 'bug']] }, boss: ['corpse', 'corpse'] },
  altar: { from: 13, until: 16 }   // 十二神祭（各季第 15 日）前 2 天設壇、後 1 天拆
};
const DY_SEASON = { den: [1, .8, 2, .5], fair: [1, 1, 1.5, .5], relic: [1, 1, 1.5, 1] };
const DY_CAP = { all: 8, kind: { camp: 3 }, kindDef: 2, pCap: .5, slotCd: 5, slotCdClear: 10, clearDays: 10, clearMul: .5, dry: 15, dryMul: 3, first: [3, 7] };
const DY_TPL = {   // 擺設：相對中心的 [dx, dy, 物件, 變體]
  camp: [[-2, -1, 'DTENT', 0], [2, -1, 'DTENT', 1], [0, 0, 'DFIRE'], [-2, 1, 'CHEST'], [1, 1, 'DFLAG']],
  den: [[0, 0, 'DDEN', 0], [1, 0, 'WIDE'], [-2, 1, 'BONES', 0], [3, -1, 'BONES', 1], [2, 2, 'BONES', 2]],
  fair: [[-3, -1, 'DCART', 0], [-2, -1, 'WIDE'], [2, -1, 'DCART', 1], [3, -1, 'WIDE'], [0, -1, 'DBANNER', 0]],
  relic: [[0, 0, 'DHOLE'], [-2, -1, 'DSTONE', 0], [2, -1, 'DSTONE', 1], [-2, 1, 'DSTONE', 1], [2, 1, 'DSTONE', 0]],
  ruin: [[0, 0, 'DCELLAR'], [-2, -1, 'DBEAM', 0], [2, -1, 'DBEAM', 1], [-1, -1, 'DRUBBLE', 2], [0, -1, 'DRUBBLE', 0], [1, -1, 'DRUBBLE', 1], [-1, 0, 'DRUBBLE', 1], [1, 0, 'DRUBBLE', 0],
    [-2, 0, 'DRUBBLE', 0], [2, 0, 'DRUBBLE', 2], [-1, 1, 'DRUBBLE', 0], [1, 1, 'DRUBBLE', 1], [-2, 1, 'BONES', 0], [2, 1, 'DRUBBLE', 1]],
  altar: [[0, 0, 'DALTAR'], [-2, 0, 'DSTONE', 0], [2, 0, 'DSTONE', 1]]
};

/* ---------- 狀態 ---------- */
function dynX() {
  const x = S.dyn || (S.dyn = {});
  for (const k of ['sites', 'ev', 'baits', 'mods', 'graves']) if (!x[k]) x[k] = [];
  for (const k of ['slotCd', 'blockCd', 'town']) if (!x[k]) x[k] = {};
  if (!x.seq) x.seq = 0; if (x.lastCamp === undefined) x.lastCamp = day();
  return x;
}
const dySites = () => dynX().sites;
const dySlot = (s) => DY_SLOTS[s.slot];
const dyName = (s) => s.src ? DY_NAME.src : DY_NAME[s.kind];
const dyLive = (s) => s.st !== 'gone';
const dyIn = (kind, b) => dySites().find(s => s.kind === kind && s.b === b && s.st === 'on');
// 舊版的城況第二版沒有：只記數（剿匪、劫貨、市集開市…）
function townShift(k, n) { if (typeof twShift === 'function' && twShift(k, n)) return;   // V2-DC：P、O、B、T、star 交給城況（towns.js）
  const t = dynX().town; t[k] = Math.round(((t[k] || 0) + n) * 100) / 100; return t[k]; }
const dyMod = (k) => dynX().mods.reduce((m, o) => (o.k === k && o.until >= day() ? m * o.v : m), 1);
const dyB = () => twS().reg.B, dyO = () => (twOf('huiyao').O + twOf('duyin').O) / 2, dyP = () => twOf('huiyao').P;   // 城況（towns.js）
const dyW = (t) => SHL_TIME.weatherHere(t);
const dyDos = () => SHL_TIME.dayOfSeason(S.t), dySeason = () => SHL_TIME.seasonOf(S.t);

/* ---------- 生成機率（舊版第 5 節） ---------- */
const dyKindCap = (k) => DY_CAP.kind[k] || DY_CAP.kindDef;
function dyCapOk(kind, b) {
  const L = dySites().filter(s => s.kind !== 'altar');
  if (kind === 'altar') return dySites().filter(s => s.kind === 'altar').length < dyKindCap('altar');
  if (L.length >= DY_CAP.all || L.filter(s => s.b === b).length >= DYB[b].cap) return false;
  if (dySites().filter(s => s.kind === kind).length >= dyKindCap(kind)) return false;
  return !dySites().some(s => s.kind === kind && s.b === b);
}
function dySlotOk(i, kind) {
  const L = DY_SLOTS[i], X = dynX();
  return (kind === 'ruin' || L.k.includes(kind)) && !dySites().some(s => s.slot === i) && !(X.slotCd[i] >= day()) && !X.baits.some(q => q.slot === i);
}
const dyFree = (b, kind) => DY_SLOTS.map((L, i) => i).filter(i => (!b || DY_SLOTS[i].b === b) && dySlotOk(i, kind));
function pCamp(b) {
  if (dyIn('camp', b) || day() <= 3) return 0;   // 頭三天不紮流寇營：溪東荒坡、鎮南荒地這些營離鎮到青霧藥林的路不到六格（第 37 批 7P）
  const X = dynX(); let p = (DYK.camp.w[b] || 0) * clamp(.03 + .002 * (dyB() - 30) - .002 * (dyO() - 57.5), .01, .1);
  if (X.blockCd[b] >= day()) p *= DY_CAP.clearMul;
  if (day() - X.lastCamp >= DY_CAP.dry) p *= DY_CAP.dryMul;   // 久沒生營就加倍（舊版 CAMP_DRY）
  return p;
}
const pDen = (b) => (b === 'gd' || dyIn('den', b) ? 0 : (DYK.den.w[b] || 0) * DYK.den.p * DY_SEASON.den[dySeason()]);
function pFair(b) {
  if (!DYK.fair.w[b] || dyIn('fair', b) || dyIn('camp', b) || dyIn('den', b)) return 0;
  const w = dyW(S.t + 360); if (w === 'downpour') return 0;   // 當天正午的天氣
  let m = w === 'rain' ? DYK.fair.rain : 1;
  const dos = dyDos(); if (Math.abs(dos - 15) <= 2 || (dySeason() === 3 && Math.abs(dos - 5) <= 2 && b === 'gd')) m *= 2;   // 十二神祭、窯神祭（冬 5 日，只在官道）前後 2 天
  return DYK.fair.w[b] * clamp(.06 + .004 * (dyP() - 50), 0, .12) * m * DY_SEASON.fair[dySeason()] * dyMod('fair');
}
function pRelic(b) {
  let m = DY_SEASON.relic[dySeason()];
  if ((b === 'sj' || b === 'yk') && dynX().mist && day() - dynX().mist <= 3) m *= DYK.relic.mist;   // 紅霧後三天（V2-CC 的 mistPhase）
  if (b === 'sj' && dySeason() === 2 && Math.abs(dyDos() - 15) <= 3) m *= 2;
  return (DYK.relic.w[b] || 0) * DYK.relic.p * m;
}
const dyP4 = (b) => ({ camp: pCamp(b), den: pDen(b), fair: pFair(b), relic: pRelic(b) });
function dyRollBlock(b) {
  const P4 = dyP4(b), ks = Object.keys(P4); let sum = ks.reduce((a, k) => a + P4[k], 0); if (sum <= 0) return null;
  const sc = sum > DY_CAP.pCap ? DY_CAP.pCap / sum : 1, u = wr('dyn:spawn:' + b, day(), 0); if (u >= Math.min(sum, DY_CAP.pCap)) return null;
  let acc = 0, kind = ks[ks.length - 1]; for (const k of ks) { acc += P4[k] * sc; if (u < acc) { kind = k; break; } }
  if (!dyCapOk(kind, b)) return null;   // 上限滿了就放棄，不排隊
  const c = dyFree(b, kind); if (!c.length) return null;
  return dynSpawn(kind, { slot: c[Math.floor(wr('dyn:slot:' + b, day(), 1) * c.length)] });
}
// 開局保底：到第 3 日一個都沒生過，就照當天各類的機率加權抽一個（第 7 日以後不再保底）
function dyFirst() {
  const X = dynX(), d = day(); if (X.firstBorn || d < DY_CAP.first[0] || d > DY_CAP.first[1]) return;
  const c = []; for (const b of DY_BLOCKS) { const P4 = dyP4(b); for (const k in P4) if (P4[k] > 0 && dyCapOk(k, b) && dyFree(b, k).length) c.push([b, k, P4[k]]); }
  if (!c.length) return;
  let u = wr('dyn:first', d, 0) * c.reduce((a, o) => a + o[2], 0), o = c[c.length - 1]; for (const y of c) { u -= y[2]; if (u < 0) { o = y; break; } }
  const f = dyFree(o[0], o[1]); dynSpawn(o[1], { slot: f[Math.floor(wr('dyn:first', d, 1) * f.length)] });
}

/* ---------- 生成與收掉 ---------- */
const dyLife = (L, id) => L[0] + Math.floor(wr('dyn:life:' + id, day(), 0) * (L[1] - L[0] + 1));
// 生一個地點。opt：slot（不給就照 block 挑一格空的）、block、known、src（獸潮源頭）、why（廢墟的來由）、big、goods（營箱必有天星貨）、until
function dynSpawn(kind, opt) {
  opt = opt || {}; const X = dynX(), d = day();
  let slot = opt.slot;
  if (slot === undefined) { const c = dyFree(opt.block, kind); if (!c.length) return null; slot = c[Math.floor(wr('dyn:q:' + kind, d, X.seq) * c.length)]; }
  if (!dySlotOk(slot, kind)) return null;
  const L = DY_SLOTS[slot], id = 'y' + (++X.seq), s = { id, kind, slot, b: L.b, born: d, known: opt.known || 0, st: 'on', seed: (wr('dyn:seed:' + id, d, 0) * 1e9) | 0 };
  const C = DYK[kind]; s.until = opt.until || d + dyLife(kind === 'den' && dySeason() === 2 ? C.lifeAut : C.life || [3, 3], id) - 1;
  if (kind === 'camp') { s.big = opt.big !== undefined ? !!opt.big : wr('dyn:big:' + id, d, 0) < clamp((dyB() - 30) * DYK.camp.bigK, DYK.camp.big[0], DYK.camp.big[1]); s.men = s.big ? DYK.camp.men[1] : DYK.camp.men[0]; X.lastCamp = d; }
  if (kind === 'den' && opt.src) s.src = 1;
  if (kind === 'ruin') s.why = opt.why || 'tide';
  X.sites.push(s); if (!X.firstBorn) X.firstBorn = d;
  if (onWild()) dyPopulate(s, opt);
  if (kind === 'ruin') dyPost(s);
  dySyncNow();
  return s;
}
// 地點上的人、怪與箱子（S.ents、S.cont 是灰窯原的；dynSpawn 只在灰窯原叫）
function dyPopulate(s, opt) {
  const L = dySlot(s), put = (id, x, y) => { const e = spawnFoe(id, x, y); e.id = 'dy' + s.id + '_' + S.ents.length; e.site = s.id; placeNear(e, x, y); e.hx = e.x; e.hy = e.y; return e; };
  if (s.kind === 'camp') {
    for (let i = 0; i < s.men; i++) put('bandit', L.x + [-1, 1, 0, -1, 1][i], L.y + [0, 0, 1, -1, -1][i]);
    const k = K(L.x - 2, L.y + 1), items = [{ id: 'gold', n: ri(DYK.camp.silver[0], DYK.camp.silver[1]) }];
    if (opt.goods || wr('dyn:goods:' + s.id, day(), 0) < DYK.camp.goodsP) items.push({ id: pick(AMB.star), n: ri(1, 2), st: 'star' });   // 劫來的天星貨，帶記號
    S.cont[k] = { items, lock: 0, lock0: 0, z: -1, free: 1, holy: 0, evid: 0, site: s.id };
  } else if (s.kind === 'den') (s.src ? DYK.den.src : DYK.den.foes[s.b]).forEach((id, i) => put(id, L.x + [-1, 2, 0][i], L.y + 1));
  else if (s.kind === 'fair') {
    const sh = 'dyfair' + s.slot, pool = DYK.fair.goods.slice(), rows = [];
    for (let i = 0; i < DYK.fair.n && pool.length; i++) rows.push({ id: pool.splice(Math.floor(wr('dyn:fair:' + s.id, day(), i) * pool.length), 1)[0], n: 3 });
    S.shops[sh] = rows; townShift('P', 1);   // 開市（舊版 pulse P +1）
  }
}
function dyRemove(s, why) {
  const X = dynX(); s.st = 'gone';
  X.sites = X.sites.filter(y => y !== s);
  if (s.kind !== 'altar') X.slotCd[s.slot] = Math.max(X.slotCd[s.slot] || 0, day() + (why === 'cleared' && s.kind === 'camp' ? DY_CAP.slotCdClear : DY_CAP.slotCd));
  if (onWild()) { S.ents = S.ents.filter(e => e.site !== s.id || (!e.dead && e.aw && mdist(e, P) < 10)); for (const k in S.cont) if (S.cont[k].site === s.id) delete S.cont[k]; }
  else for (const m of Object.values(S.maps || {})) if (m.ents) { m.ents = m.ents.filter(e => e.site !== s.id); for (const k in m.cont || {}) if (m.cont[k].site === s.id) delete m.cont[k]; }
  if (s.kind === 'fair') S.shops['dyfair' + s.slot] = [];
  // 委託：還沒接的撕掉，接了沒做完的照逾期處理
  S.quests = (S.quests || []).filter(q => { if (q.site !== s.id || q.status === 'done' || q.status === 'claimed') return true; if (q.status === 'active') log('委託「' + q.title + '」的地方已經沒了，榜撕了。', 'bad'); return false; });
  dySyncNow();
}
// 營清掉了：中善、好感、行會（舊版 raid：清剿單完成、斷路幫）、區塊十天內少生營
function dyCleared(s) {
  if (s.st !== 'on') return; s.st = 'cleared';
  const X = dynX();
  if (s.kind === 'camp') {
    X.blockCd[s.b] = day() + DY_CAP.clearDays - 1; townShift('B', -1);
    lawDeed('clear_camp', true); favorAdd(FV.DEED.clear_camp, 'clear_camp');
    log(`${DY_SLOTS[s.slot].n}的流寇營清乾淨了。營裡那口箱子沒人看著了。`, 'good');
    for (const q of S.quests || []) if (q.site === s.id && q.status === 'active') { q.status = 'done'; q.prog = 1; q.due = null; log('委託「' + q.title + '」已達成，回' + TOWN_NAME + '交付。', 'good'); }
  } else if (s.kind === 'den') {
    log(`${DY_SLOTS[s.slot].n}的${dyName(s)}清掉了。`, 'good');
    if (s.src && S.tide && !S.tide.end) { X.tideCut = S.tide.next; log('源頭沒了，這一波獸潮會短一天。', 'good'); }
  }
}
KILL_HOOKS.push((e) => {
  if (!e.site) return; const s = dySites().find(x => x.id === e.site); if (!s) return;
  if ((s.kind === 'camp' || s.kind === 'den') && !S.ents.some(o => o !== e && o.site === s.id && !o.dead && o.k === 'mon')) dyCleared(s);
});

/* ---------- 每天清晨（game.js dawn，只在灰窯原） ---------- */
function dynDawn() {
  const X = dynX(), d = day();
  if (typeof mistPhase === 'function' && mistPhase()) X.mist = d;   // V2-CC 的紅霧
  if (S.tide && S.tide.start === d && X.tideCut === d) { S.tide.end = Math.max(d, S.tide.end - 1); X.tideCut = 0; }
  X.mods = X.mods.filter(m => m.until >= d);
  X.baits = X.baits.filter(q => q.until >= d);
  dyGraves();
  for (const s of dySites().slice()) {
    const near = mdist(dySlot(s), P) <= 6;
    if (s.st === 'cleared' && !near) { dyRemove(s, 'cleared'); continue; }
    if (s.kind === 'den' && !s.src && dySeason() === 3 && dyDos() === 1) s.until = d - 1 + Math.max(1, Math.floor((s.until - d + 1) / 2));   // 入冬首日剩下的天數減半
    if (s.until < d && !near) { if (s.known >= 2) log(`聽說${DY_SLOTS[s.slot].n}的${dyName(s)}不見了。`); dyRemove(s, 'expire'); continue; }
    if (s.st !== 'on' || near) continue;
    if (s.kind === 'camp' && wr('dyn:gov:' + s.id, d, 0) < DYK.camp.gov[0] + DYK.camp.gov[1] * twOf('huiyao').Geff) { X.blockCd[s.b] = d + DY_CAP.clearDays - 1; dyRemove(s, 'cleared'); continue; }   // 官府清剿
    if (s.kind === 'den' && !s.src && wr('dyn:gov:' + s.id, d, 0) < DYK.den.gov) { dyRemove(s, 'gov'); continue; }
    if (s.kind === 'fair' && dyIn('camp', s.b) && wr('dyn:rob:' + s.id, d, 0) < DYK.fair.raidP) { townShift('P', -1); dyRemove(s, 'robbed'); if (wr('dyn:ruin:' + s.id, d, 0) < DYK.fair.ruinP) dynSpawn('ruin', { block: s.b, why: 'robbed' }); continue; }
    if (s.kind === 'camp' && d - s.born >= DYK.camp.raid.after && !s.posted) { s.posted = 1; dyPost(s); }
  }
  if (DYN_ON) {
    // 獸潮源頭：預告日（明天起獸潮）五成，活到獸潮結束後兩天
    const w = S.tide; if (w && !w.end && w.next === d + 1 && wr('dyn:src', d, 0) < DYK.den.srcP && !dySites().some(s => s.src)) {
      const b = pick(['sj', 'yj', 'yk']), c = dyFree(b, 'den').concat(dyFree(null, 'den'));
      if (c.length) dynSpawn('den', { slot: c[0], src: 1, until: w.next + SHL_DATA.TIDE.days + 1 });
    }
    // 野壇：十二神祭前兩天設、後一天拆
    if (dyDos() === DYK.altar.from && !dySites().some(s => s.kind === 'altar')) { const c = dyFree(null, 'altar'); if (c.length) dynSpawn('altar', { slot: c[Math.floor(wr('dyn:altar', d, 0) * c.length)], until: d + DYK.altar.until - DYK.altar.from }); }
    for (const b of DY_BLOCKS) dyRollBlock(b);
    dyFirst();
  }
  dyEvDawn();
}

/* ---------- 擺上地圖（npcSync 每格叫；格子乾淨地放上、收掉） ---------- */
const DY_WILD = [O.TREE, O.PINE, O.BUSH, O.ROCK, O.FLOWER, O.DEADTREE];
let DY_OB = null, DY_PUT = {}, DY_VER = 0, DY_SEEN = -1, DY_LIT = '';
const dySyncNow = () => { DY_VER++; };
function dyWant() {
  const w = {};
  for (const s of dySites()) {
    const L = dySlot(s);
    for (let dy = -2; dy <= 2; dy++) for (let dx = -3; dx <= 3; dx++) { const k = K(L.x + dx, L.y + dy), o0 = DY_PUT[k] ? DY_PUT[k].orig : OB[k]; if (DY_WILD.includes(o0) && !NODE_AT[k]) w[k] = [0]; }   // 擺設周圍的樹石先挪開，不要擋在帳篷前面
    for (const [dx, dy, o, v] of DY_TPL[s.kind]) w[K(L.x + dx, L.y + dy)] = [O[o], v];
  }
  return w;
}
function dynSync() {
  const out = S && CUR_MAP !== 'wild' && ybHere();   // 外區野外（dyn2.js）：同一套放上、收掉
  if (!S || (CUR_MAP !== 'wild' && !out)) return;
  if (OB !== DY_OB) { DY_OB = OB; DY_PUT = {}; DY_SEEN = -1; }   // 地圖重蓋了：原本的格子已經在新陣列裡
  const key = DY_VER + ':' + S.t + ':' + dySites().length;
  if (key === DY_SEEN) return; DY_SEEN = key;
  const want = out ? ybWant() : dyWant(); let ch = 0;
  for (const k in DY_PUT) {
    const w = want[k], p = DY_PUT[k]; if (w && w[0] === p.o) continue;
    OB[k] = p.orig; if (p.ov === undefined) delete OVAR[k]; else OVAR[k] = p.ov; delete DY_PUT[k]; ch = 1; if (typeof miniPaint === 'function') miniPaint(+k);
  }
  for (const k in want) {
    if (DY_PUT[k]) { if (out) OVAR[k] = want[k][1]; continue; } const x = k % MW, y = (k / MW) | 0;
    if (want[k][0] && ((P.x === x && P.y === y) || entAt(x, y))) { DY_SEEN = -1; continue; }   // 有人站著：等他走開再放
    DY_PUT[k] = { o: want[k][0], orig: OB[k], ov: OVAR[k] }; OB[k] = want[k][0];
    if (want[k][1] === undefined) delete OVAR[k]; else OVAR[k] = want[k][1];
    ch = 1; if (typeof miniPaint === 'function') miniPaint(+k);
  }
  if (out) return ybLights();
  // 營火的光、市集的人（07–17 在攤前）
  const lit = dySites().filter(s => s.kind === 'camp' && s.st === 'on').map(s => s.slot).join();
  if (ch || lit !== DY_LIT) { DY_LIT = lit; for (let i = LIGHTS.length - 1; i >= 0; i--) if (LIGHTS[i].dyn) LIGHTS.splice(i, 1); for (const s of dySites()) if (s.kind === 'camp' && s.st === 'on') { const L = dySlot(s); LIGHTS.push({ x: L.x, y: L.y, r: 4.2, o: O.CAMPFIRE, dyn: 1 }); } }
  const h = hour();
  for (const s of DY_SLOTS.map((L, i) => i).filter(i => DY_SLOTS[i].k.includes('fair'))) {
    const id = 'dyfair' + s, site = dySites().find(x => x.kind === 'fair' && x.slot === s), on = !!site && h >= DYK.fair.hours[0] && h < DYK.fair.hours[1], e = S.ents.find(x => x.def === id);
    if (on && !e) { const m = mkNpc(DEF[id]); m.id = id; placeNear(m, DEF[id].pos[0], DEF[id].pos[1]); S.ents.push(m); }
    else if (!on && e && !e.dead && !(PANEL && PANEL.e === e)) S.ents.splice(S.ents.indexOf(e), 1);
  }
}
{ const NS0 = npcSync; npcSync = function () { NS0(); dynSync(); }; }   // npcs.js：render.js draw 每格叫

/* ---------- 市集的人與店（每個能放市集的空位一家；開攤只看人在不在） ---------- */
for (const i of DY_SLOTS.map((L, i) => i).filter(i => DY_SLOTS[i].k.includes('fair'))) {
  const L = DY_SLOTS[i], id = 'dyfair' + i, pos = [L.x, L.y];
  SHOPS[id] = { n: '遊方市集', buys: ['herb', 'beast', 'ore'], stock: DYK.fair.goods.map(g => [g, 3, Math.max(1, Math.round(((SHL_DATA.PRICES.huiyao[g] || ITEMS[g].v) * 1.4) * .9))]),
    daily() { return S.shops[id] || []; } };   // 賣價照鎮上的店 ×0.9（舊版）；貨在開市那天擲好放在 S.shops
  SHOP_CASH[id] = 200;
  DEF[id] = { id, n: '遊方貨主', role: '行腳商', job: 'trader', temper: 'frank', lvl: 2, shop: id, look: LOOK.trader, pos, sched: [[0, ...pos, 0]],
    lines: ['「走過路過，便宜了！」', '「這攤子只擺到收市，明天就往下一站。」', '「藥草、獸皮、礦石都收，價錢公道。」'] };
}
PRICE_MULTS.push((e, id) => dyMod('price:' + id));   // 路上的事讓某樣貨漲價（藥農出事：止血草 ×1.2 兩天），店裡的買價跟著變
SELL_MULTS.push((e, it) => (String(shopOf(e)).startsWith('dyfair') ? 1.05 / 1.15 : 1));   // 收購照舊版 ×1.05（trade.js 專門店是 ×1.15）

/* ---------- 物件：說明與用法 ---------- */
const dyAt = (x, y) => dySites().find(s => { const L = dySlot(s); return Math.abs(L.x - x) <= 3 && Math.abs(L.y - y) <= 2; });
ODEF[O.DHOLE].hint = () => ({ how: '走上去', act: '下去看看', t: '', st: lightVal() || countItem('lantern') ? '' : '裡頭漆黑，記得帶燈', off: false });
ODEF[O.DCELLAR].hint = ODEF[O.DHOLE].hint;
ODEF[O.DYUP].hint = () => ({ how: '走上去', act: '回到地面', t: '', st: '', off: false });
ODEF[O.DYDN].hint = () => ({ how: '走上去', act: '往下一層', t: '', st: '', off: false });
ODEF[O.DALTAR].hint = () => ({ how: '撞上去', act: '上供、幫忙', t: '', st: '', off: false, need: countItem('incense') ? '' : needItem('incense') });
ODEF[O.DBEAM].hint = (k, x, y) => { const s = dyAt(x, y); return s && s.kind === 'ruin' ? { how: '撞上去', act: '翻找、收屍', t: '1 小時', st: s.scav && s.buried ? '已經收拾過了' : '', off: !!(s.scav && s.buried) } : null; };
ODEF[O.DALTAR].use = (x, y) => {
  const s = dyAt(x, y), A = (n, mins, what, done) => { if (countItem('incense') < n) return log(`身上的線香不夠 ${n} 炷。`, 'bad'); actRing(mins, what, () => { takeItems('incense', n); passTime(mins, {}); lightGood(); if (s) s[done] = 1; log(done === 'help' ? '你幫著祭社把野壇的祭禮辦完了。' : '你在野壇前上了一炷香。', 'good'); }); };
  UI.choice('野壇', '十二神祭前後，祭社在野地裡另起的一座壇。壇上壓著幾條紅布，香灰還是熱的。', [
    [s && s.help ? '協助祭禮（已經幫過了）' : '協助祭禮・線香 ×2・2 小時', s && !s.help ? () => A(2, 120, '協助祭禮', 'help') : null],
    [s && s.offer ? '上供（已經上過了）' : '上供・線香 ×1・半小時', s && !s.offer ? () => A(1, 30, '上供', 'offer') : null]]);
};
ODEF[O.DBEAM].use = (x, y) => {
  const s = dyAt(x, y); if (!s || s.kind !== 'ruin') return log('燒剩的樑柱，一碰就掉炭渣。');
  UI.choice('災後廢墟', DYR_WHY[s.why] + '瓦礫底下壓著幾具沒人收的屍首。', [
    [s.scav ? '翻找瓦礫（翻過了）' : '翻找瓦礫・1 小時', s.scav ? null : () => actRing(60, '翻找瓦礫', () => { passTime(60, {}); s.scav = 1; const [id, n] = pick(DYK.ruin.scav); addItem(id, n); log(`你在瓦礫裡翻出了${ITEMS[id].n} ×${n}。`, 'good'); })],
    [s.buried ? '收屍掩埋（埋過了）' : '收屍掩埋・1 小時', s.buried ? null : () => actRing(60, '收屍掩埋', () => { passTime(60, {}); s.buried = 1; lawDeed('bury_corpse', true); favorAdd(FV.DEED.bury_corpse, 'bury_corpse'); log('你把屍首拖出來，在廢墟後面挖坑埋了。', 'good'); dyQuestDone(s); })]]);
};
const DYR_WHY = { tide: '獸潮過後只剩這一片焦土。', typhoon: '風災把這裡的屋子整排掀了。', robbed: '劫匪放的一把火，燒得只剩樑柱。' };
ODEF[O.DCART].use = (x, y) => { const s = dyAt(x, y), h = hour(); log(s && s.kind === 'fair' && (h < DYK.fair.hours[0] || h >= DYK.fair.hours[1]) ? '市集收攤了，明早七點再開。' : '騾車上堆著貨箱，篷布底下蓋得嚴嚴實實。'); };
ODEF[O.DESCORT].use = () => log('鏢車翻在路邊，貨箱早被翻空了。');

/* ---------- 走上去：洞口與地窖、走近時發現、餌（maps.js mapStepped 每步叫） ---------- */
{ const MS0 = mapStepped; mapStepped = function () {
  if (S.over || S.arrest || PANEL) return MS0();
  if (mapId().startsWith('dynd')) return dyStairs();
  if (onWild()) {
    dySee(); if (dyBait()) return;
    const o = OB[K(P.x, P.y)], s = (o === O.DHOLE || o === O.DCELLAR) && dyAt(P.x, P.y);
    if (s) return dyHoleAsk(s);
  }
  return MS0();
}; }
function dySee() {
  for (const s of dySites()) {
    if (s.known >= 2) continue; const L = dySlot(s);
    if (mdist(L, P) > 8 || !los(P.x, P.y, L.x, L.y)) continue;
    s.known = 2; log(`你看見了：${dyName(s)}（${L.n}）。`, 'sys'); say([L.x, L.y], dyName(s));
  }
}
function dyBait() {
  const X = dynX(), q = X.baits.find(q => mdist(DY_SLOTS[q.slot], P) <= 4); if (!q) return false;
  X.baits.splice(X.baits.indexOf(q), 1); const L = DY_SLOTS[q.slot];
  for (let i = 0; i < 2; i++) { const e = spawnFoe('bandit', P.x + (i ? 2 : -2), P.y - 1); e.id = 'dybait' + S.t + i; placeNear(e, e.x, e.y); e.hx = e.x; e.hy = e.y; alertFoe(e); }
  log(`${L.n}根本沒有營，是個套子！兩個劫匪從草裡跳了出來。`, 'bad'); UI.stopAuto(); return true;
}

/* ---------- 小地城：遺跡兩層、廢墟的地窖一層（照 dun.js 的生成與挖法；怪照 dun.js 的守點、巡邏） ---------- */
const dyDD = () => dynX().dd;
function dyLayout(f) {
  const dd = dyDD(), key = dd.id + ':' + dd.s + ':' + f; if (DYF[f] && DYF[f].key === key) return DYF[f];
  const relic = dd.kind === 'relic', t1 = DLOOT[relic ? 't1' : 't1'], t2 = DLOOT[relic ? 't2' : 't1'];
  const pool = relic ? DYK.relic.pool[dd.b][f] : DYK.ruin.pool[1], boss = relic ? (f === 2 ? ['corpse_king'] : null) : DYK.ruin.boss;
  const gen = (minFromUp) => SHL_DUNGEN.gen({ w: 4, h: 3, open: .6, loop: .08, minMain: 3, pool, nMon: 2, minFromUp, boss, next: false, modeOf,
    content: { chest: 1, elite: 0, event: 0, gather: 0, trap: 0, rest: 0, lockP: DCH.lockP, upP: DCH.upP, eqP: DCH.eqP, loot: (f === 2 ? t2 : t1).eq, lootUp: t2.eq,
      silver: t1.silver, mats: t1.mats.filter(([id]) => ITEMS[id]), rare: t1.rare, rareUp: t2.rare, events: [], traps: [], gatherList: [] } },
  (i) => h2(i, f * 7919, dd.s));
  let F = gen(DMON.minFromUp); if (!F.mons.length) F = gen(1);   // 4×3 的小圖有一成機率沒有離入口夠遠的格子，整層沒怪：放寬到隔一格
  F.key = key; F.t1 = t1; F.t2 = t2; return (DYF[f] = F);
}
const DYF = {};
function dyDunBuild(f) {
  const dd = dyDD(), F = dyLayout(f), N = MW * MH, hs = (x, y, s) => h2(x, y, dd.s + f * 31 + s);
  GR = new Uint16Array(N).fill(G.DROCK); OB = new Uint16Array(N).fill(O.DWALL); ZN = new Int16Array(N).fill(-1); BIN = new Int16Array(N).fill(-1); ROAD = new Uint8Array(N);
  LIGHTS.length = 0;
  const dig = (x, y, room) => { const k = K(x, y); if (OB[k] === 0 && GR[k] === G.KBRICK) return; OB[k] = 0; GR[k] = room && hs(x, y, 1) > .3 ? G.KBRICK : G.ASH; };
  for (let c = 0; c < F.w * F.h; c++) {
    const bx = DOX + (c % F.w) * DCW, by = DOY + ((c / F.w) | 0) * DCH_;
    if (F.cell[c] === '2') for (let y = 1; y <= 5; y++) for (let x = 1; x <= 6; x++) { if ((x === 1 || x === 6) && (y === 1 || y === 5) && hs(bx + x, by + y, 2) < .5) continue; dig(bx + x, by + y, 1); }
    if (F.cell[c] !== '0') dig(bx + 4, by + 3, 0);
    if (F.link[c] & 1) for (let x = 4; x <= DCW + 4; x++) dig(bx + x, by + 3, 0);
    if (F.link[c] & 2) for (let y = 3; y <= DCH_ + 3; y++) dig(bx + 4, by + y, 0);
  }
  const at = (c, o) => { const [x, y] = cellXY(c); OB[K(x, y)] = o; };
  at(F.up, O.DYUP); if (f < dd.n) at(F.down, O.DYDN);
  for (const rm of F.rooms) if (rm.k === 'chest') OB[chestK(rm)] = O.CHEST;
}
function dyDunInit(f) {
  const dd = dyDD(), F = dyLayout(f);
  for (const m of F.mons) {
    const [hx, hy] = cellXY(m.home), route = m.mode === 'patrol' && m.route ? m.route.map(cellXY) : null;
    m.foes.forEach((id, i) => {
      const p = i ? freeNear(hx, hy) : [hx, hy]; if (!p) return;
      const e = spawnFoe(id, p[0], p[1]); Object.assign(e, { dun: 1, grp: m.g, hx: p[0], hy: p[1], ri: 1, boss: m.boss ? 1 : 0, site: dd.id });
      if (route) e.route = route;
      if (!i && m.boss) e.inv.push(lootEq(DLOOT.boss[DLOOT.bossOf.s].eq));
    });
  }
  for (const rm of F.rooms) {
    if (rm.k !== 'chest') continue; const d = rm.d, items = [{ id: 'gold', n: d.silver }];
    if (d.eq) items.push(lootEq(d.top ? F.t2.eq : F.t1.eq)); else if (d.mat) items.push(chestMat(d.mat));
    S.cont[chestK(rm)] = { items, lock: d.lock ? 1 : 0, lock0: 0, z: -1, free: 0, holy: 0, evid: 0 };
  }
}
for (const f of [1, 2]) MAPS['dynd' + f] = { name: '地底', build: () => dyDunBuild(f), init: () => dyDunInit(f), key: () => dyDD().id + ':' + dyDD().s + ':' + f };
function dyHoleAsk(s) {
  const relic = s.kind === 'relic', dark = !lightVal() && !countItem('lantern') && !(countItem('wood') && countItem('tinder'));
  const opts = [[relic ? '下到遺跡裡' : '下到地窖裡', () => dyEnter(s)]];
  if (relic) opts.push([s.probed ? '在洞口探查（探過了）' : '在洞口探查・1 小時', s.probed ? null : () => actRing(60, '探查', () => {
    passTime(60, {}); s.probed = 1; const loot = pick(DYK.relic.probe); for (const [id, n] of loot) addItem(id, n); log(`你在洞口的碎石裡摸到了${loot.map(([id, n]) => ITEMS[id].n + ' ×' + n).join('、')}。`, 'good'); })]);
  UI.choice(dyName(s), (relic ? '地面塌出一個洞，底下是不知道多少年前的墓道，有股陰冷的風往上吹。兩層深。' : '燒塌的屋子底下還有個地窖，裡頭有東西在動。')
    + (dark ? '\n裡頭漆黑一片，沒有燈只看得見身邊兩格。' : ''), opts);
}
function dyEnter(s) {
  passTime(10, { safe: 1 }); if (S.over || S.arrest) return;
  const X = dynX(); if (!X.dd || X.dd.id !== s.id) { X.dd = { id: s.id, s: s.seed, n: s.kind === 'relic' ? 2 : 1, kind: s.kind, b: s.b }; if (S.maps) { delete S.maps.dynd1; delete S.maps.dynd2; } }
  s.known = 2; gotoMap('dynd1', ...cellXY(dyLayout(1).up));
  log(`你下到了${dyName(s)}裡。`, 'sys'); if (!lightVal()) log('四下漆黑，只看得見身邊兩格。', 'bad');
}
function dyStairs() {
  const o = OB[K(P.x, P.y)], f = +mapId().slice(4);
  if (o === O.DYUP) return UI.choice(f === 1 ? '出口' : '上樓梯', f === 1 ? '往上爬就回到地面。' : '往上一層。', [[f === 1 ? '爬回地面' : '上到第一層', () => { passTime(6, { safe: 1 }); if (f === 1) dyOut(); else gotoMap('dynd1', ...cellXY(dyLayout(1).down)); }]]);
  if (o === O.DYDN) return UI.choice('下樓梯', '墓道往下走，更深、更冷。', [['下到第二層', () => { passTime(6, { safe: 1 }); gotoMap('dynd2', ...cellXY(dyLayout(2).up)); }]]);
}
function dyOut() {
  const s = dySites().find(x => x.id === dyDD().id), L = s ? dySlot(s) : DY_SLOTS[0];
  gotoMap('wild', L.x, L.y + 1); log('你爬回了地面。', 'sys'); save(); UI.refresh();
}
// 回程卷軸、引歸咒（dun_room.js dunRecall）：在小地城裡就回到洞口
{ const DR0 = dunRecall; dunRecall = function () { if (S && mapId().startsWith('dynd')) { dyOut(); return true; } return DR0(); }; }
// 遺跡第二層的王、廢墟地窖的怪清光：委託（廢墟）算一半，收屍才算完
KILL_HOOKS.push((e) => { if (e.boss && e.site && mapId() === 'dynd2') log('墓道深處安靜了下來。', 'good'); });

/* ---------- 委託榜：剿匪（營滿兩天才貼）、收拾廢墟 ---------- */
function dyPost(s) {
  const L = dySlot(s), camp = s.kind === 'camp';
  if (!S.quests) return;
  S.quests.push({ id: 'q' + (++S.uid), kind: 'clear', site: s.id, enemy: camp ? 'bandit' : 'corpse', need: 1, prog: 0, fixed: false, status: 'open', due: s.until,
    reward: camp ? DYK.camp.raid.pay[s.men >= 4 ? 4 : 2] : DYK.ruin.pay, where: L.n, title: camp ? `剿匪：${L.n}的流寇營` : `收拾廢墟：${L.n}` });
  if (typeof questMark === 'function') questMark();
}
function dyQuestDone(s) { for (const q of S.quests || []) if (q.site === s.id && q.status === 'active') { q.status = 'done'; q.prog = 1; q.due = null; log('委託「' + q.title + '」已達成，回' + TOWN_NAME + '交付。', 'good'); } }

/* ---------- 傳聞：客棧打聽與閒聊（npcs.js rumorNew 包一層；舊版權重 40，營的傳聞兩成是餌） ---------- */
RUMOR_NAME.dyn = '野地';
{ const RN0 = rumorNew; rumorNew = function () {
  if (!onWild()) return RN0();
  const cands = dySites().filter(s => s.known < 1 && s.st === 'on');
  if (cands.length && rnd() < .4) {
    const X = dynX(), s = pick(cands), L = dySlot(s); let at = L;
    if (s.kind === 'camp' && rnd() < .2) { const c = dyFree(null, 'camp'); if (c.length) { const i = pick(c); X.baits.push({ slot: i, until: day() + 5, known: 1 }); at = DY_SLOTS[i]; } }   // 餌：說的是空地
    if (at === L) s.known = 1;
    const text = DYR_TXT[s.src ? 'src' : s.kind].replace('{n}', at.n);
    const r = { d: day(), kind: 'dyn', text, a: at.n }; S.npc.heard.push(r); if (S.npc.heard.length > 30) S.npc.heard.shift();
    return r;
  }
  return RN0();
}; }
const DYR_TXT = { camp: '聽說{n}紮了一夥流寇，過路的都被搶過。', den: '聽說{n}有野獸做了窩，夜裡叫得人睡不著。', src: '聽說{n}那窩野獸不對勁，獸潮怕是從那裡起的。',
  fair: '聽說{n}來了個遊方市集，白天才開。', relic: '聽說{n}塌出一個洞，底下像是古墓。', ruin: '聽說{n}的屋子毀了，屍首還沒人收。', altar: '聽說祭社在{n}起了一座野壇。' };

/* ---------- 小地圖與大地圖的記號 ---------- */
const DY_COL = { camp: '#ff6a4a', den: '#e0a040', fair: '#7fd0ff', relic: '#c88ae0', ruin: '#a8a0a0', altar: '#ff9a9a' };
{ const DM0 = drawMini; drawMini = function () {
  DM0(); if (!onWild() || !S.dyn) return;
  for (const s of dySites()) { if (s.known < 1) continue; const L = dySlot(s); mctx.fillStyle = '#0d141a'; mctx.fillRect(L.x - 2, L.y - 2, 4, 4); mctx.fillStyle = DY_COL[s.kind]; mctx.fillRect(L.x - 1, L.y - 1, s.known >= 2 ? 3 : 2, s.known >= 2 ? 3 : 2); }
  for (const q of dynX().baits) { const L = DY_SLOTS[q.slot]; mctx.fillStyle = DY_COL.camp; mctx.fillRect(L.x - 1, L.y - 1, 2, 2); }
}; }
// render.js bigMapURL 叫：聽說過的畫虛圈、去過的畫實點加名字
function dynBigMap(g, at, sc, label) {
  if (!onWild() || !S.dyn) return;
  const ring = (L, col) => { const [x, y] = at(L.x, L.y); g.save(); g.setLineDash([sc * 1.2, sc]); g.lineWidth = Math.max(2, sc * .5); g.strokeStyle = 'rgba(9,14,18,.9)'; g.beginPath(); g.arc(x, y, sc * 4, 0, 7); g.stroke(); g.strokeStyle = col; g.lineWidth = Math.max(1.5, sc * .3); g.beginPath(); g.arc(x, y, sc * 4, 0, 7); g.stroke(); g.restore(); label('？', x, y, 12, col); };
  for (const s of dySites()) {
    if (s.known < 1) continue; const L = dySlot(s), [x, y] = at(L.x, L.y);
    if (s.known === 1) { ring(L, DY_COL[s.kind]); continue; }
    g.fillStyle = '#0d141a'; g.beginPath(); g.arc(x, y, sc * 1.6, 0, 7); g.fill(); g.fillStyle = DY_COL[s.kind]; g.beginPath(); g.arc(x, y, sc * 1.1, 0, 7); g.fill();
    label(dyName(s), x, y - sc * 3, 12, DY_COL[s.kind]);
  }
  for (const q of dynX().baits) ring(DY_SLOTS[q.slot], DY_COL.camp);
}

/* ---------- 路上的事 ---------- */
const DYE = {
  trader: { n: '商隊求援', who: '天星夥計', foes: ['bandit', 'bandit'], line: '好漢幫個忙！騾車被那幾個人堵住了！' },
  biao: { n: '鏢車遇劫', who: '鏢師', foes: ['bandit', 'bandit', 'bandit'], line: '劫鏢的！搭把手，鏢局不會虧待你！' },
  herb: { n: '迷路的藥農', who: '藥農', line: '這霧……我在這兒兜了一早上了，藥林口往哪走啊？' },
  faint: { n: '路倒的人', who: '路倒的人', line: '……（臉色發青，叫也叫不太醒）' },
  picker: { n: '撿骨人遇困', who: '撿骨人', foes: ['wolf'], line: '別過來！外頭有東西在轉……幫我把牠引開！' },
  deserter: { n: '逃兵', who: '逃兵', line: '別抓我……我只是不想死在關樓底下。' }
};
const DYE_LOOK = {
  trader: LOOK.trader, biao: { head: 'short', hair: '#2a2622', skin: 2, body: 'armor', cloth: '#7a3a2a', pants: '#3a3430' }, herb: { head: 'hat', hair: '#4a3a2a', skin: 3, body: 'tunic', cloth: '#5a7a4a', pants: '#4a4038', hat: '#a8885a' },
  faint: { head: 'short', hair: '#3a3028', skin: 1, body: 'tunic', cloth: '#6a6a6a', pants: '#4a4440' }, picker: { head: 'hood', hair: '#333', skin: 2, body: 'robe', cloth: '#5a5040', trim: '#8a7a5a' },
  deserter: { head: 'short', hair: '#2a2622', skin: 2, body: 'tunic', cloth: '#6a5a3a', pants: '#3a3430' }
};
for (const k in DYE) DEF['dv_' + k] = { id: 'dv_' + k, n: DYE[k].who, role: DYE[k].n, job: 'drifter', temper: 'quiet', lvl: 2, look: DYE_LOOK[k], pos: [84, 50], sched: [[0, 84, 50, 0]], dv: 1, lines: [DYE[k].line] };
const DYE_TO = { herb: [30, 57], deserter: [84, 45] };   // 護送的目的地：藥林口、南門
const DYE_TON = { herb: ['青霧藥林口', '帶迷路的藥農到青霧藥林口'], deserter: ['灰窯南門', '把逃兵押到灰窯南門'] };   // 地名、「眼下」那一列（track.js）
const dyDir = (e, to) => COMPASS[Math.round((Math.atan2(to[1] - e.y, to[0] - e.x) * 180 / Math.PI + 360) % 360 / 45) % 8];   // 從他站的地方往目的地的方位
// 路格的區塊（官道、往沼地、往廢礦、古窯北路、獸徑、岔口西路）
function dyRoadBlock(x, y) {
  if (x >= 82 && y <= 62) return 'gd';
  if (y >= 63 && x >= 84) return 'fz';
  if (x >= 60 && y >= 58) return 'yk';
  if (y < 55) return 'yk';
  if (x <= 20) return 'sj';
  return 'yj';
}
let DY_ROADS = null;
function dyRoads() {
  if (DY_ROADS && DY_ROADS.ob === OB) return DY_ROADS;
  const r = { ob: OB }; for (const b of DY_BLOCKS) r[b] = [];
  for (let k = 0; k < MW * MH; k++) { const x = k % MW, y = (k / MW) | 0; if (!ROAD[k] || inTown(x, y) || y >= MH - 2 || !passable(x, y)) continue; r[dyRoadBlock(x, y)].push(k); }
  return (DY_ROADS = r);
}
function dyEvW(kind) {
  const wx = dyW(S.t + 120), win = dySeason() === 3, mist = dyMist();
  switch (kind) {
    case 'trader': return { b: ['gd', 'yj'], w: dySites().some(s => (s.kind === 'camp' || s.kind === 'den') && (s.b === 'gd' || s.b === 'yj')) ? 3 : 1 };
    case 'biao': return { b: ['gd'], w: dySites().some(s => s.kind === 'camp') ? 2 : .5 };
    case 'deserter': return { b: ['gd', 'yj'], w: win ? 2 : .5 };
    case 'herb': return { b: ['yj'], w: (wx === 'fog' || wx === 'heavyfog' ? 2 : 1) * (dySeason() === 2 ? 1.5 : 1) };
    case 'faint': return { b: ['gd', 'yj', 'yk'], w: win ? 1 : .5 };
    case 'picker': return { b: ['sj'], w: mist || dyIn('den', 'sj') ? 1 : .3 };
  }
}
function dyEvDawn() {
  const X = dynX();
  for (const ev of X.ev.slice()) dyEvEnd(ev, ev.st === 'follow' ? 'away' : null);   // 前一天跟著走的人，天亮自己走了
  if (!DYN_ON) return;
  const u = wr('dyn:evn', day(), 0), n = u < .4 ? 0 : u < .85 ? 1 : 2;   // 自訂：每天 0–2 件
  for (let i = 0; i < n; i++) {
    const rec = X.evr || (X.evr = {});   // 第 37 批 7M：每種路上的事最後哪天出過；隔 DY_EV_GAP 天才再來（舊存檔沒有就補）
    const ks = Object.keys(DYE).filter(k => !X.ev.some(e => e.kind === k) && !(day() - (rec[k] || -99) < DY_EV_GAP) && !(day() <= 3 && (k === 'trader' || k === 'biao'))).map(k => [k, dyEvW(k).w]);   // 頭三天不出帶劫匪的路事（7P）
    if (!ks.length) break;
    let r = wr('dyn:evk', day(), i) * ks.reduce((a, b) => a + b[1], 0), kind = ks[ks.length - 1][0]; for (const [k, w] of ks) { r -= w; if (r < 0) { kind = k; break; } }
    if (dynEvent(kind)) rec[kind] = day();
  }
}
const DY_EV_GAP = 3;
// 放一件路上的事（測試也直接叫）：at 不給就在該區塊的路上挑一格，離你 10 格以上
function dynEvent(kind, at) {
  const X = dynX(), R = dyRoads(), bs = dyEvW(kind).b;
  if (!at) { const c = bs.flatMap(b => R[b]).filter(k => mdist({ x: k % MW, y: (k / MW) | 0 }, P) > 10 && !entAt(k % MW, (k / MW) | 0)); if (!c.length) return null; const k = c[Math.floor(rnd() * c.length)]; at = [k % MW, (k / MW) | 0]; }
  const ev = { id: 'v' + (++X.seq), kind, x: at[0], y: at[1], b: dyRoadBlock(at[0], at[1]), st: 'wait', d: day(), eve: (Math.floor((S.t - 1080) / 1440) + 1) * 1440 + 1080 };
  const m = mkNpc(DEF['dv_' + kind]); Object.assign(m, { id: 'dv' + ev.id, ev: ev.id, x: at[0], y: at[1], gold: 0, inv: [] }); placeNear(m, at[0], at[1]); S.ents.push(m);
  if (kind === 'faint') { m.down = { how: 'faint', knew: 1 }; m.ko = 1e12; }
  if (kind === 'biao') { const k = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [m.x + dx * 2, m.y + dy * 2]).find(([x, y]) => inb(x + 1, y) && !ROAD[K(x, y)] && !ROAD[K(x + 1, y)] && !OB[K(x, y)] && !OB[K(x + 1, y)] && passable(x, y) && passable(x + 1, y) && !NODE_AT[K(x, y)] && !(Math.abs(x - GATE_X) <= 3 && Math.abs(y - TOWN[3]) <= 3)); if (k) ev.cart = k; }   // 別翻在南門口：門洞只有幾格寬，車一擋鎮就進不去
  if (kind === 'picker' && dyMist()) ev.wraith = 1;
  for (const [i, id] of (ev.wraith ? ['wraith'] : DYE[kind].foes || []).entries()) { const f = spawnFoe(id, m.x + [3, -3, 0][i], m.y + [1, 1, 3][i]); f.id = 'dve' + ev.id + i; f.ev = ev.id; placeNear(f, f.x, f.y); f.hx = f.x; f.hy = f.y; }
  X.ev.push(ev); dyEvCart(); return ev;
}
const dyMist = () => !!(dynX().mist && day() - dynX().mist <= 1);
const dyEvEnt = (ev) => S.ents.find(e => e.ev === ev.id && e.k === 'npc');
const dyEvFoes = (ev) => S.ents.filter(e => e.ev === ev.id && e.k === 'mon' && !e.dead);
// 翻倒的鏢車：放在路邊（不擋路），事情了結就收
let DY_CART = {};
function dyEvCart() {
  if (CUR_MAP !== 'wild') return;
  for (const k in DY_CART) { if (OB[k] === O.DESCORT) { OB[k] = 0; OB[+k + 1] = 0; } delete DY_CART[k]; }
  for (const ev of dynX().ev) if (ev.cart && ev.st !== 'gone') { const k = K(ev.cart[0], ev.cart[1]); if (!OB[k] && !OB[k + 1] && !entAt(ev.cart[0], ev.cart[1]) && !entAt(ev.cart[0] + 1, ev.cart[1])) { OB[k] = O.DESCORT; OB[k + 1] = O.WIDE; DY_CART[k] = 1; } }
}
// 收掉：why＝'ignored'（傍晚沒人管）、'away'（跟著走到第二天）、'done'
function dyEvEnd(ev, why) {
  const X = dynX(), d = day();
  if (why === 'ignored' && ev.st === 'wait') {
    if (ev.kind === 'trader') { townShift('P', -.5); X.mods.push({ k: 'fair', v: .5, until: d + 9 }); if (wr('dyn:ev:ruin:' + ev.id, d, 0) < .3) dynSpawn('ruin', { block: ev.b, why: 'robbed' }); log('聽說官道上一隊天星的騾車被劫了。', 'bad'); }
    if (ev.kind === 'biao') { const c = dySites().find(s => s.kind === 'camp' && s.st === 'on' && s.b === ev.b); if (c) { c.men = Math.min(5, c.men + 1); c.big = c.men >= 4; } else if (wr('dyn:ev:camp:' + ev.id, d, 0) < .5) dynSpawn('camp', { block: ev.b }); if (wr('dyn:ev:ruin:' + ev.id, d, 0) < .3) dynSpawn('ruin', { block: ev.b, why: 'robbed' }); log('聽說一輛鏢車在路上被劫了。', 'bad'); }
    if (ev.kind === 'herb' && wr('dyn:ev:herb:' + ev.id, d, 0) < .3) { X.mods.push({ k: 'price:herb_zx', v: 1.2, until: d + 2 }); townShift('herb_zx', .2); }   // 藥鋪的價錢在 PRICE_MULTS 讀 dyMod
    if (ev.kind === 'faint') { if (wr('dyn:ev:seen:' + ev.id, d, 0) < .5) favorAdd(-1, '路邊昏倒的人沒人管'); if (wr('dyn:ev:dead:' + ev.id, d, 0) < .3) X.graves.push({ d, why: 'world' }); }
  }
  ev.st = 'gone';
  S.ents = S.ents.filter(x => x.ev !== ev.id || (x.k === 'mon' && !x.dead && x.aw));
  X.ev = X.ev.filter(x => x !== ev); dyEvCart();
}
// 沒人管死在路上的：隔天清晨在鎮西墳地立一座無名墳（npcs.js 的墳格式）
function dyGraves() {
  const X = dynX(); if (!S.npc || !S.npc.graves) return;
  for (const g of X.graves.splice(0)) {
    const G0 = S.npc.graves, at = graveSpot(G0), r = { id: 'g' + (G0.length + 1), n: '無名氏', seat: '路倒的人', born: g.d - ri(20, 60) * SHL_DATA.TIME.YEAR_DAYS, died: g.d, cause: 'world', dug: 0, goods: 'poor' };
    if (at) { r.x = at[0]; r.y = at[1]; } G0.push(r); graveCap(G0);
    log('聽說路上倒下的那個人沒撐過去，鎮上的人把他埋在西邊的墳地。', 'bad');
  }
}
// 每一步：傍晚收掉沒人管的；護送到了；打完了
function dynTick() {
  if (!onWild() || !S.dyn) return;
  const X = dynX();
  for (const ev of X.ev.slice()) {
    const e = dyEvEnt(ev);
    if (!e || e.dead) { dyEvEnd(ev, 'done'); continue; }
    if (ev.st === 'wait' && DYE[ev.kind].foes && !dyEvFoes(ev).length && !ev.won) { ev.won = 1; say(e, '得救了！多謝好漢！'); UI.emote(e, '!'); }
    if (ev.st === 'follow' && DYE_TO[ev.kind] && mdist(e, { x: DYE_TO[ev.kind][0], y: DYE_TO[ev.kind][1] }) <= 3) dyEvArrive(ev, e);
    if (S.t >= (ev.eve || (ev.d - 1) * 1440 + 1080) && ev.st === 'wait' && !(e.follow)) dyEvEnd(ev, 'ignored');   // 跨過當天（或隔天）18:00；時間一口氣跳過去、人不在灰窯原也算
  }
  if (S.t % 10 === 0) dyEvCart();
}
{ const MT0 = mapTick; mapTick = function (o) { MT0(o); dynTick(); }; }   // maps.js：tickPlayer 每一步叫
function dyEvArrive(ev, e) {
  e.follow = 0;
  if (ev.kind === 'herb') { addItem('herb_zx', 2); addItem('leaf_qx', 1); lawDeed('escort_done', true); favorAdd(FV.DEED.escort_done, 'escort_done'); gd('xuanhu').rep += 1; say(e, '到了到了！這把藥草你收著。'); log('藥農到了藥林口，塞給你一把藥草。', 'good'); }
  if (ev.kind === 'deserter') { P.gold += 10; townShift('T', -10); say(e, '……'); log('你把逃兵押到南門交給差役，得了 10 兩賞錢。', 'good'); }
  ev.st = 'done'; dyEvEnd(ev, 'done');
}
// 回到灰窯原（maps.js outBack）會把鎮民送回作息的位置：事件裡的人留在原地
{ const OB0 = outBack; outBack = function (t0) { const keep = S.ents.filter(e => e.ev && e.k === 'npc').map(e => [e, e.x, e.y]); OB0(t0); for (const [e, x, y] of keep) { e.x = x; e.y = y; } }; }
// npcTurn：事件裡的人原地站著（跟著走、被惹毛、逃跑時才照原本的走）
{ const NT0 = npcTurn; npcTurn = function (e) { if (e.ev && e.k === 'npc' && !e.follow && e.st !== 'h' && e.st !== 'f') return; return NT0(e); }; }
// 頭上的黃色「！」：還在等人幫忙的
{ const DE0 = drawEnt; drawEnt = function (e, p, now) {
  DE0(e, p, now);
  if (e.yb) { if (ybBang(e)) dyBang(e, p, now); return; }
  if (!e.ev || e.k !== 'npc' || e.follow) return; const ev = dynX().ev.find(x => x.id === e.ev); if (!ev || ev.st !== 'wait') return;
  dyBang(e, p, now);
}; }
function dyBang(e, p, now) {
  const sx = Math.round(p[0] * 16 - camx), sy = Math.round(p[1] * 16 - camy), b = ((now / 300) | 0) % 2;
  const x = sx + 5, y = (e.down ? sy - 10 : sy - 16) - b;   // 黃底對話框裡一個深色「！」：跟敵人頭上的意圖記號分開
  R(vg, '#0d141a', x - 1, y - 1, 8, 10); R(vg, '#0d141a', x + 2, y + 9, 3, 2); R(vg, '#ffe27a', x, y, 6, 8); R(vg, '#ffe27a', x + 3, y + 8, 1, 2);
  R(vg, '#0d141a', x + 2, y + 1, 2, 4); R(vg, '#0d141a', x + 2, y + 6, 2, 1);
}

/* ---------- 跟事件裡的人互動：頭上的按鈕 ---------- */
Object.assign(HB, { dv_help: ['a_attack', '助戰'], dv_thanks: ['ui_coin', '道謝'], dv_leave: ['a_retreat', '不管'], dv_rob: ['o_dagger', '劫貨'], dv_go: ['ui_explore', '護送'],
  dv_guide: ['ui_explore', '指路'], dv_med: ['pot_hp', '給藥'], dv_carry: ['bread', '背走'], dv_free: ['a_retreat', '放走'], dv_seize: ['dogtag', '押送'], dv_hit: ['a_attack', '動手'] });
const dyTalkP = () => clamp(.25 + profLv('shuo') * .007 + (attrVal('kou') - 10) * .05, .05, .92);   // 舊版 r_talk
function dyEvPanel(e) {
  const ev = dynX().ev.find(x => x.id === e.ev); if (!ev) return;
  const won = ev.won, done = (t, cls) => { log(t, cls); ev.st = 'done'; dyEvEnd(ev, 'done'); headClose(); };
  const meds = ['soup_qh', 'pot_hp'].find(id => countItem(id));
  const rows = () => {
    if (ev.st === 'follow') return [{ act: 'dv_leave', label: '就送到這裡' }];
    switch (ev.kind) {
      case 'trader': return won ? [{ act: 'dv_thanks', label: '收下謝禮', extra: '銀 20' }] : [{ act: 'dv_help', label: '先把劫匪打跑', extra: '打倒附近的劫匪' }, { act: 'dv_rob', label: '趁亂摸貨', extra: '惡事・劫道', cls: 'crime' }, { act: 'dv_leave', label: '退走', extra: '商隊被劫' }];
      case 'biao': return won ? [{ act: 'dv_thanks', label: '收下謝禮', extra: '銀 25・中善' }] : [{ act: 'dv_help', label: '助鏢', extra: '打倒三個劫匪' }, { act: 'dv_rob', label: '劫鏢', extra: '惡事・銀 25', cls: 'crime' }, { act: 'dv_leave', label: '旁觀', extra: '鏢車被劫' }];
      case 'herb': return [{ act: 'dv_go', label: '護送到青霧藥林口', extra: '他跟著你走' }, { act: 'dv_guide', label: '指路', extra: perk('zong', 25) ? '追蹤 25：一定說得清楚' : `說服 ${Math.round(dyTalkP() * 100)}%` }, { act: 'dv_leave', label: '不管' }];
      case 'faint': return [{ act: 'dv_med', label: '給藥', extra: meds ? ITEMS[meds].n + ' ×1' : '身上沒有驅寒湯或金創藥水', dis: !meds }, { act: 'dv_carry', label: '背去鎮上', extra: '1 小時' }, { act: 'dv_leave', label: '不管' }];
      case 'picker': return won ? [{ act: 'dv_thanks', label: '扶他起來', extra: '輕善' }] : [{ act: 'dv_help', label: '救', extra: '打倒外頭的東西' }, { act: 'dv_leave', label: '不管' }];
      case 'deserter': return [{ act: 'dv_free', label: '放走並指路' }, { act: 'dv_seize', label: '押到南門', extra: '他跟著你走・10 兩' }, { act: 'dv_hit', label: '動手', cls: 'danger' }];
    }
  };
  headOpen({ kind: 'ent', e, line: ev.st === 'follow' ? '我跟著你。' : won ? (ev.kind === 'picker' ? '牠……牠走了？' : '多虧了你！') : DYE[ev.kind].line, rows() { return [rows()]; },
    on: {
      dv_help() { this.line = '「小心點！」'; headClose(); const f = dyEvFoes(ev)[0]; if (f) { alertFoe(f); UI.emote(f, '!'); } },
      dv_thanks() {
        if (ev.kind === 'trader') { P.gold += 20; townShift('star', 2); favorAdd(FV.DEED.escort_done, 'escort_done'); return done('商隊得救，掌櫃塞給你 20 兩。', 'good'); }
        if (ev.kind === 'biao') { P.gold += 25; lawDeed('escort_done', true); favorAdd(FV.DEED.escort_done, 'escort_done'); return done('鏢師喘著氣道謝，硬塞給你 25 兩。', 'good'); }
        if (ev.kind === 'picker') {
          lightGood(); let r = dySites().find(s => s.kind === 'relic' && s.b === 'sj');
          if (!r) r = dynSpawn('relic', { block: 'sj' }); if (r && r.known < 1) r.known = 1;
          return done('撿骨人爬出來千恩萬謝' + (r ? `，還說${dySlot(r).n}塌出了個洞，底下像是古墓。` : '。'), 'good');
        }
      },
      dv_rob() {
        actRing(10, '搶貨', () => {
          lawDeed('rob', true, e);
          if (ev.kind === 'trader') { addItem(pick(AMB.star), 1, 'star'); townShift('P', -.5); dyEvEnd(Object.assign(ev, { st: 'wait' }), 'ignored'); log('你趁亂摸走一包貨。', 'crime'); }
          else { P.gold += 25; dyEvEnd(ev, 'ignored'); log('你搶在劫匪前頭動了手。', 'crime'); }
        }, { crime: 1, still: 1 });
      },
      dv_leave() { if (ev.st === 'follow') { e.follow = 0; ev.st = 'wait'; this.line = '那……我自己想辦法。'; return; } dyEvEnd(ev, 'ignored'); headClose(); log('你沒停步。'); },
      dv_go() { ev.st = 'follow'; e.follow = 1; headClose(); say(e, `帶我到青霧藥林的林口，往${dyDir(e, DYE_TO.herb)}走就是。`); UI.refresh(); },
      dv_guide() {
        if (perk('zong', 25) || rnd() < dyTalkP()) { lawDeed('alms', true); return done('你給他指了方向，他千恩萬謝走了。', 'good'); }
        ev.st = 'follow'; e.follow = 1; this.line = `……聽不明白。帶我到青霧藥林口吧，往${dyDir(e, DYE_TO.herb)}。`; UI.refresh();
      },
      dv_med() { if (!meds) return; takeItems(meds, 1); lawDeed('give_potion', false); favorAdd(2, 'save'); e.down = null; done(`一碗藥灌下去，他緩過氣來，說是${TOWN_NAME}的人，一定回去替你說好話。`, 'good'); },
      dv_carry() { actRing(60, '背人', () => { passTime(60, { safe: 1 }); lawDeed('escort_done', false); favorAdd(2, 'save'); e.down = null; done(`你把他背到${TOWN_NAME}，交給街坊照看。`, 'good'); }); },
      dv_free() { if (wr('dyn:join:' + ev.id, day(), 0) < .5) { const c = dySites().find(s => s.kind === 'camp' && s.st === 'on'); if (c) c.men = Math.min(5, c.men + 1); } done('你給他指了條小路。他磕了個頭跑了。'); },
      dv_seize() { ev.st = 'follow'; e.follow = 1; headClose(); say(e, `押我去灰窯南門？往${dyDir(e, DYE_TO.deserter)}……走就走。`); UI.refresh(); },
      dv_hit() { headClose(); dyEvEnd(ev, 'done'); const f = spawnFoe('deserter', e.x, e.y); f.id = 'dve' + ev.id + 'x'; alertFoe(f); }
    } });
}
{ const UI0 = UI.interact; UI.interact = (e) => (e.ev && e.k === 'npc' ? dyEvPanel(e) : UI0(e)); }
