'use strict';
/* V2-DB 無名古塚的三層（墓道、俑坑、主室）：照 dyn.js 小地城的做法用 dun_gen 生成（中型 9×5、七天換一輪），
 * 怪照 data.js DUNGEONS.guzhong（守墓俑、沼屍，王是墓主），陷阱是古塚主題的機關弩、瘴氣、屍毒刺（數字讀 DUN_TRAPS），
 * 固定的三處陪葬（第一層壁龕、第二層陪葬坑、第三層主室的槨，dun_gen 的 fixed 房），第二層另有發丘門的盜洞口。
 * 舊版 grave_data.js：七天補一次；主室每件 中 70%／上 30%、最多 4 件；坑 下／中 各半；龕 下 1 件。
 * 主室拿第三、第四件各讓墓主不安 +1（上限 3）：俑與墓主生命 ×(1＋0.15u)、傷害 ×(1＋0.10u)；七天沒再貪就降 1。
 * 狀態 S.grave.tomb = { s 種子, c 這一輪, u 不安, ut 上次變動的日子, slots { niche, pit, main }, tr { 層: [陷阱狀態] }, main 主室這輪拿了幾件, trip 這趟算過善惡 }。 */
const GZD = SHL_DATA.DUNGEONS.guzhong, GZ_FN = GZD.floorNames, GZ_SZ = SHL_DATA.DUN_SIZE[GZD.size], GZ_CNT = SHL_DATA.DUN_COUNT[GZD.size];
const GZ_U = { max: 3, hp: 0.15, dmg: 0.10, decay: 7 }, GZ_MAIN = { n: 4, hi: 0.3 }, GZ_TRAPS = ['bolt', 'gas', 'spike'];
const tombCycle = () => Math.floor((S.t - 360) / 1440 / GZ_SZ.reset);
function tombSt() {
  const s = gv(); if (!s.tomb) s.tomb = { s: (rnd() * 1e9) | 0, c: -1, u: 0, ut: day(), slots: {}, tr: {}, main: 0, trip: 0 };
  return s.tomb;
}
const tombF = () => +mapId().slice(4);
// 不安的時候，怪另立一筆（戰鬥讀 FOE[e.mon]）
function tombFoe(id) {
  const u = tombSt().u; if (!u || (id !== 'golem' && id !== 'tomblord')) return id;
  const nid = id + '_u' + u; if (FOE[nid]) return nid;
  const b = FOE[id], m = (r) => r && r.map(v => Math.round(v * (1 + GZ_U.dmg * u)));
  FOE[nid] = Object.assign({}, b, { hp: Math.round(b.hp * (1 + GZ_U.hp * u)), dmg: m(b.dmg), heavy: m(b.heavy), base: id }); FOE_SPR[nid] = FOE_SPR[id];
  return nid;
}

/* ---------- 格局（同一輪固定） ---------- */
const TOMBF = {};
function tombLayout(f) {
  const t = tombSt(), key = t.s + ':' + t.c + ':' + f; if (TOMBF[f] && TOMBF[f].key === key) return TOMBF[f];
  const t1 = DLOOT[DLOOT.size[GZD.size][f - 1]], t2 = DLOOT[DLOOT.cap[GZD.size]];
  const F = SHL_DUNGEN.gen({ w: GZ_SZ.grid[0], h: GZ_SZ.grid[1], open: GZ_SZ.open, loop: GZ_SZ.loop, minMain: GZ_SZ.minMain, pool: GZD.pool[f], nMon: GZ_CNT.mon, minFromUp: DMON.minFromUp,
    boss: f === 3 ? GZD.boss.foes : null, next: false, modeOf,
    content: { chest: 1, elite: 0, event: 0, gather: 0, trap: GZ_CNT.trap, rest: 0, lockP: DCH.lockP, upP: DCH.upP, eqP: DCH.eqP, loot: t1.eq, lootUp: t2.eq,
      silver: t1.silver, mats: t1.mats.filter(([id]) => ITEMS[id]), rare: t1.rare, rareUp: t2.rare, events: [], traps: GZ_TRAPS, gatherList: [], fixed: GZD.fixed.filter(x => x.floor === f) } },
  (i) => h2(i, f * 7919 + t.c, t.s));
  F.key = key; F.t1 = t1; F.t2 = t2; return (TOMBF[f] = F);
}
const slotKind = (rm) => rm.d.slot;
const slotVar = (kind) => ({ niche: 0, pit: 2, main: 4 })[kind] + (tombSt().slots[kind] && tombSt().slots[kind].length ? 0 : 1);
function tombBuild(f) {
  const t = tombSt(), F = tombLayout(f), N = MW * MH, hs = (x, y, s) => h2(x, y, t.s + f * 31 + s);
  GR = new Uint16Array(N).fill(G.DROCK); OB = new Uint16Array(N).fill(O.DWALL); ZN = new Int16Array(N).fill(-1); BIN = new Int16Array(N).fill(-1); ROAD = new Uint8Array(N);
  LIGHTS.length = 0;
  const dig = (x, y, room) => { const k = K(x, y); if (OB[k] === 0 && GR[k] === G.KBRICK) return; OB[k] = 0; GR[k] = room ? G.KBRICK : G.ASH; };
  for (let c = 0; c < F.w * F.h; c++) {
    const bx = DOX + (c % F.w) * DCW, by = DOY + ((c / F.w) | 0) * DCH_;
    if (F.cell[c] === '2') for (let y = 1; y <= 5; y++) for (let x = 1; x <= 6; x++) { if ((x === 1 || x === 6) && (y === 1 || y === 5) && hs(bx + x, by + y, 2) < .4) continue; dig(bx + x, by + y, 1); }
    if (F.cell[c] !== '0') dig(bx + 4, by + 3, 0);
    if (F.link[c] & 1) for (let x = 4; x <= DCW + 4; x++) dig(bx + x, by + 3, 0);
    if (F.link[c] & 2) for (let y = 3; y <= DCH_ + 3; y++) dig(bx + 4, by + y, 0);
  }
  // 擺設：房裡靠牆的陶俑、倒了的石人（俑坑最多）
  for (let c = 0; c < F.w * F.h; c++) {
    if (F.cell[c] !== '2') continue; const bx = DOX + (c % F.w) * DCW, by = DOY + ((c / F.w) | 0) * DCH_;
    for (let y = 1; y <= 5; y++) for (let x = 1; x <= 6; x++) {
      const k = K(bx + x, by + y); if (OB[k] || x === 4 || y === 3 || !(y === 1 || y === 5)) continue;
      const r = hs(bx + x, by + y, 3); if (r < (f === 2 ? .45 : .14)) { OB[k] = O.TWENG; OVAR[k] = r < .06 ? 1 : 3; }
    }
  }
  const at = (c, o) => { const [x, y] = cellXY(c); OB[K(x, y)] = o; };
  at(F.up, O.DYUP); if (f < 3 && F.down) at(F.down, O.DYDN);
  if (F.hole) at(F.hole, O.DHOLE);
  for (const rm of F.rooms) {
    if (rm.k === 'chest') OB[chestK(rm)] = O.CHEST;
    if (rm.k === 'slot') { const k = chestK(rm); OB[k] = O.TSLOT; OVAR[k] = slotVar(slotKind(rm)); }
  }
  const st = t.tr[f] || [];
  F.traps.forEach((tr, i) => { if (st[i] === 2) { const k = K(...cellXY([tr.x, tr.y])); OB[k] = O.TTRAP; OVAR[k] = GZ_TRAPS.indexOf(tr.k); } });
}
function tombInit(f) {
  const F = tombLayout(f);
  for (const m of F.mons) {
    const [hx, hy] = cellXY(m.home), route = m.mode === 'patrol' && m.route ? m.route.map(cellXY) : null;
    m.foes.forEach((id, i) => {
      const p = i ? freeNear(hx, hy) : [hx, hy]; if (!p) return;
      const e = spawnFoe(tombFoe(id), p[0], p[1]); Object.assign(e, { dun: 1, grp: m.g, hx: p[0], hy: p[1], ri: 1, boss: m.boss ? 1 : 0, gold: 0 });
      if (route) e.route = route;
      if (!i && m.boss) { const B = DLOOT.boss[DLOOT.bossOf[GZD.size]]; e.inv.push(lootEq(B.eq)); e.gold = ri(B.silver[0], B.silver[1]); }
    });
  }
  for (const rm of F.rooms) {
    if (rm.k !== 'chest') continue; const d = rm.d, items = [{ id: 'gold', n: d.silver }];
    if (d.eq) items.push(lootEq(d.top ? F.t2.eq : F.t1.eq)); else if (d.mat) items.push(chestMat(d.mat));
    S.cont[chestK(rm)] = { items, lock: d.lock ? 1 : 0, lock0: 0, z: -1, free: 0, holy: 0, evid: 0 };
  }
}
for (const f of [1, 2, 3]) MAPS['tomb' + f] = { name: '無名古塚・' + GZ_FN[f - 1], build: () => tombBuild(f), init: () => tombInit(f), key: () => 'tomb:' + tombSt().s + ':' + tombSt().c + ':' + f };

/* ---------- 進出 ---------- */
function tombEnter(f, hole) {
  passTime(10, { safe: 1 }); if (S.over || S.arrest) return;
  const t = tombSt(), c = tombCycle();
  if (t.c !== c) {   // 新的一輪：重新生成、陪葬補上、怪回來
    t.c = c; t.tr = {}; t.main = 0;
    t.slots = { niche: [{ id: 'relic_lo', n: 1, st: 'tomb' }], pit: [{ id: rnd() < .5 ? 'relic_mid' : 'relic_lo', n: 1, st: 'tomb' }],
      main: Array.from({ length: GZ_MAIN.n }, () => ({ id: rnd() < GZ_MAIN.hi ? 'relic_hi' : 'relic_mid', n: 1, st: 'tomb' })) };
    if (S.maps) for (const g of [1, 2, 3]) delete S.maps['tomb' + g];
  }
  const dd = Math.floor((day() - t.ut) / GZ_U.decay); if (dd > 0) { t.u = Math.max(0, t.u - dd); t.ut += dd * GZ_U.decay; }   // 七天沒再貪，不安降一
  t.trip = 0;
  const F = tombLayout(f);
  gotoMap('tomb' + f, ...cellXY(hole ? F.hole : F.up));
  log(`你下到了無名古塚的${GZ_FN[f - 1]}。` + (t.u ? '墓裡的空氣比上次更沉，像有什麼東西醒著。' : ''), 'sys');
  if (hole) {
    if (!gv().ferry) { gv().ferry = 1; log('摸金頭在洞口補了一句：「出來的東西，拿去北岸東邊的渡口。」', 'sys'); }
    if (rnd() < GZ_HOLE.trap && !xiLight('盜洞底下彈出一排竹籤，你翅膀一拍，落在旁邊。')) { const n = Math.round(maxHp() * GZ_HOLE.hp); P.hp -= n; UI.float(P.x, P.y, '-' + n, '#ff7a6b'); log(`盜洞底下埋著舊機關，一排竹籤彈了出來（生命 −${n}）！`, 'bad'); corruptAdd(GZ_HOLE.cor, '竹籤上沾著屍毒'); if (P.hp <= 0) return playerDie('盜洞的機關'); }
  }
  if (!lightVal()) log('四下漆黑，只看得見身邊兩格。', 'bad');
}
function tombOut() { gotoMap('fuzhao', ...GZ.out); log('你順著竹梯爬回丘頂，沼上的風是腥的。', 'sys'); save(); UI.refresh(); }
{ const DR0 = dunRecall; dunRecall = function () { if (S && mapId().startsWith('tomb')) { tombOut(); return true; } return DR0(); }; }
{ const MS0 = mapStepped; mapStepped = function () {
  if (!S || !mapId().startsWith('tomb')) return MS0();
  if (S.over || S.arrest || PANEL) return;
  if (tombTraps()) return;
  const o = OB[K(P.x, P.y)], f = tombF(), go = (g, at) => () => { passTime(6, { safe: 1 }); gotoMap('tomb' + g, ...cellXY(at)); log(`你到了${GZ_FN[g - 1]}。`, 'sys'); };
  if (o === O.DYUP) return UI.choice(f === 1 ? '出口' : '上樓梯', f === 1 ? '竹梯通到丘頂的盜洞。' : '往上一層，回到' + GZ_FN[f - 2] + '。', [[f === 1 ? '爬回地面' : '上到' + GZ_FN[f - 2], f === 1 ? () => { passTime(6, { safe: 1 }); tombOut(); } : go(f - 1, tombLayout(f - 1).down)]]);
  if (o === O.DYDN) return UI.choice('下樓梯', '墓道往下走，墓磚上結著一層白霜。', [['下到' + GZ_FN[f], go(f + 1, tombLayout(f + 1).up)]]);
  if (o === O.DHOLE) return UI.choice('盜洞口', '發丘門挖的盜洞，繩子垂在洞壁上，往上就回到丘頂。', [['順著繩子爬出去', () => { passTime(10, { safe: 1 }); tombOut(); }]]);
}; }
{ const DH0 = ODEF[O.DHOLE].hint; ODEF[O.DHOLE].hint = (k, x, y) => (mapId().startsWith('tomb') ? { how: '走上去', act: '從盜洞爬出去', t: '', st: '', off: false } : DH0(k, x, y)); }
KILL_HOOKS.push((e) => { if (e.boss && mapId() === 'tomb3') log('墓主倒下了。主室裡只剩槨，還有你的喘息聲。', 'good'); });

/* ---------- 陷阱（同 dun_room.js 的察覺、觸發、拆；狀態記在這座墓） ---------- */
function tombTraps() {
  const f = tombF(), F = tombLayout(f), t = tombSt(), st = t.tr[f] || (t.tr[f] = []); let hit = false;
  F.traps.forEach((tr, i) => {
    const k = K(...cellXY([tr.x, tr.y])), s = st[i] || 0; if (s >= 2) return;
    if (k === K(P.x, P.y)) { st[i] = 3; trapSpring(tr.k); hit = true; return; }
    if (s || !VIS[k] || mdist({ x: k % MW, y: (k / MW) | 0 }, P) > TR.range) return;
    st[i] = 1;
    if (rnd() < Math.min(TR.detMax, trapDetP() * (auto ? 1 : CAREFUL))) { st[i] = 2; mapSet(k, O.TTRAP, GZ_TRAPS.indexOf(tr.k)); gainProf('tanyou', 2); log(dtx(DS.log.spot, { name: TRAPS[tr.k].name }), 'good'); UI.stopAuto(); }
  });
  return hit;
}
const TOMB_TRAP_DESC = { bolt: '墓磚縫裡藏著一具弩匣，弦還繃著，踩錯一塊磚就會放箭。', gas: '地上裂了一道縫，往外冒著黃綠色的瘴氣。', spike: '磚縫裡插著一排發黑的骨刺，沾著屍水。' };
ODEF[O.TTRAP].use = (x, y, k) => {
  const f = tombF(), F = tombLayout(f), i = F.traps.findIndex(tr => K(...cellXY([tr.x, tr.y])) === k); if (i < 0) return;
  const tr = F.traps[i], T = TRAPS[tr.k], st = tombSt().tr[f], done = () => { st[i] = 3; mapSet(k, 0); };
  UI.choice(T.name, `${TOMB_TRAP_DESC[tr.k]}\n拆的時候手一滑就會觸發。不想冒險，就繞開走別條路。`, [
    [`拆（${DSTP.disarm * DSTEP} 分鐘・成功率 ${Math.round(trapDisP() * 100)}%）`, () => actRing(DSTP.disarm * DSTEP, '拆機關', () => {
      if (!dunChannel(DSTP.disarm)) { if (!S.over) log(DS.log.broke, 'bad'); return; }
      done(); gainProf('tanyou', 3);
      if (rnd() < trapDisP()) log(dtx(DS.log.disarm, { name: T.name }), 'good'); else { log(DS.log.disarmFail, 'bad'); trapSpring(tr.k); }
    })],
    ['硬闖過去（照樣觸發）', () => { done(); trapSpring(tr.k); if (!S.over) tryMove(x - P.x, y - P.y); }]]);
};
ODEF[O.TTRAP].hint = () => ({ how: '撞上去', act: '拆機關', t: '', st: '', off: false });

/* ---------- 三處陪葬：龕、坑、主室的槨（主室要墓主倒下才碰得到） ---------- */
const SLOT_N = { niche: ['壁龕', '墓道牆上鑿的龕，裡頭擺著陪葬的小件。'], pit: ['陪葬坑', '坑裡排著陶罐與一些銅器，土是鬆的。'], main: ['主室的槨', '一口外槨，漆面剝落，槨蓋上鑲著銅釘。拿兩件就收手；再拿，墓主睡不安穩。'] };
ODEF[O.TSLOT].use = (x, y, k) => {
  const F = tombLayout(tombF()), rm = F.rooms.find(r => r.k === 'slot' && chestK(r) === k); if (!rm) return;
  const kind = slotKind(rm), t = tombSt(), items = t.slots[kind] || [], [n, txt] = SLOT_N[kind];
  if (kind === 'main' && S.ents.some(e => e.boss && !e.dead)) return UI.info(n, '墓主還守在槨前。');
  if (!items.length) return UI.info(n, txt + '\n已經空了。七天後再來看看。');
  coffinPanel({ rec: { took: 0 }, x, y }, { items, max: items.length, title: n, note: txt,
    onTake() {
      if (!t.trip) { t.trip = 1; lawDeed(deedOf(GV.T.tomb), false); }
      if (kind === 'main' && ++t.main >= 3 && t.u < GZ_U.max) { t.u++; t.ut = day(); log('槨裡傳出一聲長長的嘆息。墓主不安了。', 'bad'); }
      mapSet(k, O.TSLOT, slotVar(kind));
    },
    onClose() {} });
};
ODEF[O.TSLOT].hint = () => ({ how: '撞上去', act: '看陪葬', t: '', st: '', off: false });
ODEF[O.TSLOT].t = '陪葬';

/* ---------- 小地圖：古塚 9×5 格比亂葬古窯寬，照整塊畫 ---------- */
{ const BM0 = buildMini; buildMini = function () {
  if (!(typeof CUR_MAP === 'string' && CUR_MAP.startsWith('tomb'))) return BM0();
  const w = DOX + GZ_SZ.grid[0] * DCW + 2, h = DOY + GZ_SZ.grid[1] * DCH_ + 2, [c, g] = mkc(w, h);
  g.fillStyle = '#0d0a0c'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = K(x, y); if (!SEEN[k]) continue; g.fillStyle = OB[k] === O.DWALL ? '#2c323a' : OB[k] === O.TSLOT ? '#c8a050' : miniCol(k); g.fillRect(x, y, 1, 1); }
  MINI_BASE = c; MINI_G = g; if (mini.width !== w || mini.height !== h) { mini.width = w; mini.height = h; }
  if (S && P) drawMini();
}; }
