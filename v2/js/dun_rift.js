'use strict';
/* V2-FA 酉神裂口：南荒西南的裂口，南緣一道棧道往下。地城六層（裂口、霧層、亡卒道、神墜處，再往下是深層的霧底、神骨坑），
 * 照 dun_abyss.js 的做法用 dun_gen 生成（大型 11×6、三十天換一輪；數量照 DUN_COUNT.l）。
 * 數字照舊版：data.js DUNGEONS.liekou（怪池、王、深層王的名字）、dun_data.js（DUN_SIZE.l、DUN_COUNT.l、DUN_THEMES.rift、DUN_TRAPS.mist、
 * DUN_LOOT 的 t3／t3／t4／t4／t5／t6 與王的 big／bigDeep、DUN_DEEP、DUN_ELITE）；magic_data.js 的霧焚頁（酉神殘影必掉，只掉一次）。
 * 第四層的王是酉神殘影（啼霧：唸咒的紫圈，打得斷；打倒算清一次、王房旁的岩壁塌開往下）；第五、六層是深層（每深一層生命 +20%、傷害 +10%，
 * 名字加「深・」），第六層的王是墜神殘軀（再乘菁英倍率）。
 * 侵蝕（都走 corruptAdd）：往下走一層 +2、深層 +3，紅霧潮來襲時再 +1；紅霧縫 +2；啼霧 +4（combat.js 照 spell.corrupt）。
 * 委託：渡陰關榜上「裂口殘影」（320 兩），清一次。
 * 狀態 S.rk = { s 種子, c 這一輪, st { 層: { tr 陷阱, ev 事件房, g {房: 剩幾次}, open 王房旁的岩壁塌了, been } }, wufen 霧焚頁掉過 }。 */
const RKD = SHL_DATA.DUNGEONS.liekou, RK_FN = RKD.floorNames, RK_SZ = SHL_DATA.DUN_SIZE[RKD.size], RK_CNT = SHL_DATA.DUN_COUNT[RKD.size], RK_TH = SHL_DATA.DUN_THEMES[RKD.theme];
const RK_CORE = RK_SZ.core, RK_ALL = RK_SZ.core + RK_SZ.deep;   // 4、6
const rkCycle = () => Math.floor((S.t - 360) / 1440 / RK_SZ.reset);
function rkSt() { if (!S.rk) S.rk = { s: (rnd() * 1e9) | 0, c: -1, st: {}, wufen: 0 }; return S.rk; }
const rkF = () => +mapId().slice(4);
function rkFS(f) { const st = rkSt().st; return st[f] || (st[f] = { tr: [], ev: [], g: {}, open: 0 }); }

/* ---------- 怪：菁英另立一筆；深層每深一層乘一次 DUN_DEEP、名字加「深・」；第六層的王改名墜神殘軀、再乘菁英倍率 ---------- */
for (const id of ['wraith', 'soldier_dead']) {
  const b = FOE[id], E = SHL_DATA.DUN_ELITE, m = (r) => r && r.map(v => Math.round(v * E.dmg));
  if (!FOE[id + '_e']) { FOE[id + '_e'] = Object.assign({}, b, { name: '精・' + b.name, hp: Math.round(b.hp * E.hp), dmg: m(b.dmg), heavy: m(b.heavy), base: id }); FOE_SPR[id + '_e'] = FOE_SPR[id]; }
}
function rkFoe(id, f, elite) {
  const nid = elite ? id + '_e' : id, dp = f - RK_CORE; if (dp <= 0) return nid;
  const d = nid + '_d' + dp; if (FOE[d]) return d;
  const b = FOE[nid], D = SHL_DATA.DUN_DEEP, E = SHL_DATA.DUN_ELITE, boss = id === 'rooster' && f === RK_ALL, hm = (1 + D.hp * dp) * (boss ? E.hp : 1), dm = (1 + D.dmg * dp) * (boss ? E.dmg : 1), m = (r) => r && r.map(v => Math.round(v * dm));
  FOE[d] = Object.assign({}, b, { name: boss ? RKD.deepBoss.name : DS.deep + b.name, hp: Math.round(b.hp * hm), dmg: m(b.dmg), heavy: m(b.heavy), base: b.base || id },
    b.spell ? { spell: Object.assign({}, b.spell, { dmg: m(b.spell.dmg) }) } : {});
  FOE_SPR[d] = boss ? { spr: 'rooster', fur: '#6a4a3a' } : FOE_SPR[id]; return d;
}

/* ---------- 格局（同一輪固定） ---------- */
const RKF = {};
const rkTier = (f) => { const k = DLOOT.size[RKD.size][f - 1], o = DLOOT.order, i = o.indexOf(k); return [DLOOT[k], DLOOT[o[Math.min(i + 1, o.indexOf(DLOOT.cap[RKD.size]))]]]; };
function rkLayout(f) {
  const t = rkSt(), key = t.s + ':' + t.c + ':' + f; if (RKF[f] && RKF[f].key === key) return RKF[f];
  const [t1, t2] = rkTier(f), deep = f > RK_CORE ? 1 : 0;
  const F = SHL_DUNGEN.gen({ w: RK_SZ.grid[0], h: RK_SZ.grid[1], open: RK_SZ.open, loop: RK_SZ.loop, minMain: RK_SZ.minMain, pool: RKD.pool[f] || RKD.pool[3], nMon: RK_CNT.mon, minFromUp: DMON.minFromUp,
    boss: f === RK_CORE || f === RK_ALL ? RKD.boss.foes : null, next: f === RK_CORE, modeOf,
    content: { chest: RK_CNT.chest, elite: f >= 2 ? RK_CNT.elite : 0, event: RK_CNT.event, gather: RK_CNT.gather, trap: RK_CNT.trap, rest: RK_CNT.rest, lockP: DCH.lockP + deep * SHL_DATA.DUN_DEEP.lockAdd, upP: DCH.upP, eqP: DCH.eqP,
      loot: t1.eq, lootUp: t2.eq, silver: t1.silver, mats: RK_TH.mats.filter(([id]) => ITEMS[id]), rare: t1.rare, rareUp: t2.rare, events: RK_TH.events, traps: RK_TH.traps, gatherList: RK_TH.gather } },
  (i) => h2(i, f * 7919 + t.c, t.s + 5));
  F.key = key; F.t1 = t1; F.t2 = t2; return (RKF[f] = F);
}
function rkCtx() {
  const f = rkF(), F = rkLayout(f), st = rkFS(f), t = rkSt();
  return { f, F, th: RK_TH, thId: RKD.theme, deep: f > RK_CORE, seed: t.s, c: t.c, foe: (id) => rkFoe(id, f), rs: (rm) => { const i = evRooms(F).indexOf(rm); return st.ev[i] || (st.ev[i] = {}); } };
}
{ const DC0 = devCtx; devCtx = function () { return S && mapId().startsWith('rift') ? rkCtx() : DC0(); }; }
const rkGRooms = (F) => F.rooms.filter(r => r.k === 'gather');
function rkBuild(f) {
  const t = rkSt(), F = rkLayout(f), st = rkFS(f), N = MW * MH, hs = (x, y, s) => h2(x, y, t.s + f * 37 + s), x0 = rkCtx();
  GR = new Uint16Array(N).fill(G.DROCK); OB = new Uint16Array(N).fill(O.DWALL); ZN = new Int16Array(N).fill(-1); BIN = new Int16Array(N).fill(-1); ROAD = new Uint8Array(N);
  LIGHTS.length = 0;
  const cell = F.cell.split(''), link = F.link.slice(), join = (a, b) => { const lo = Math.min(a, b), hi = Math.max(a, b); link[lo] |= hi === lo + 1 ? 1 : 2; };
  for (const rm of evRooms(F)) { const w = x0.rs(rm).wall; if (w) { const b = w[1] * F.w + w[0]; cell[b] = '2'; join(rm.y * F.w + rm.x, b); } }
  if (f === RK_CORE && st.open && F.next) { const b = F.next[1] * F.w + F.next[0]; cell[b] = '2'; join(F.boss[1] * F.w + F.boss[0], b); }
  // 地：暗紅岩地；紅霧流過的地（G.ASH）越深越多
  const dig = (x, y) => { const k = K(x, y); if (OB[k] === 0) return; OB[k] = 0; GR[k] = vnoise(x / 4, y / 3, t.s % 991 + f) > .7 - f * .04 ? G.ASH : G.KBRICK; };
  for (let c = 0; c < F.w * F.h; c++) {
    const bx = DOX + (c % F.w) * DCW, by = DOY + ((c / F.w) | 0) * DCH_;
    if (cell[c] === '2') for (let y = 1; y <= 5; y++) for (let x = 1; x <= 6; x++) { if ((x === 1 || x === 6) && (y === 1 || y === 5) && hs(bx + x, by + y, 2) < .45) continue; dig(bx + x, by + y); }
    if (cell[c] !== '0') dig(bx + 4, by + 3);
    if (link[c] & 1) for (let x = 4; x <= DCW + 4; x++) dig(bx + x, by + 3);
    if (link[c] & 2) for (let y = 3; y <= DCH_ + 3; y++) dig(bx + 4, by + y);
  }
  const at = (c, o) => { const [x, y] = cellXY(c); OB[K(x, y)] = o; };
  // 擺設：房裡靠牆的格子放半埋的巨骨、斷戰旗（擋路）、金羽碎片（不擋，越深越多）；房門口的通道上一道肋骨拱門
  const bossC = F.boss && F.boss[1] * F.w + F.boss[0];
  for (let c = 0; c < F.w * F.h; c++) {
    if (cell[c] !== '2') continue; const bx = DOX + (c % F.w) * DCW, by = DOY + ((c / F.w) | 0) * DCH_;
    for (let y = 1; y <= 5; y++) for (let x = 1; x <= 6; x++) {
      const k = K(bx + x, by + y); if (OB[k] || x === 4 || y === 3) continue;
      const r = hs(bx + x, by + y, 3), edge = x === 1 || x === 6 || y === 1 || y === 5;
      if (c !== bossC && edge && r < .1) { OB[k] = O.RK_BONE; OVAR[k] = (r * 40 | 0) % 3; }
      else if (c !== bossC && edge && r < .14) { OB[k] = O.RK_FLAG; OVAR[k] = r < .12 ? 0 : 1; }
      else if (r > .97 - f * .03) { OB[k] = O.RK_FEATHER; OVAR[k] = (r * 100 | 0) % 3; }
    }
    // 肋骨拱門：房間往外的通道第一格
    if ((link[c] & 1) && hs(bx, by, 4) < .5 && OB[K(bx + 7, by + 3)] === 0 && GR[K(bx + 7, by + 3)] !== G.DROCK) OB[K(bx + 7, by + 3)] = O.RK_ARCH;
    if ((link[c] & 2) && hs(bx, by, 5) < .5 && OB[K(bx + 4, by + 6)] === 0) OB[K(bx + 4, by + 6)] = O.RK_ARCH;
  }
  if (f === RK_CORE && F.boss) { const [x, y] = cellXY(F.boss); OB[K(x - 1, y - 1)] = O.RK_GFEATHER; OB[K(x, y - 1)] = O.WIDE; }   // 神墜處正中的斷羽
  at(F.up, f === 1 ? O.RK_OUT : O.RK_UP);
  if (f !== RK_CORE && f < RK_ALL && F.down) at(F.down, O.RK_DN);
  if (f === RK_CORE && st.open) at(F.next || F.boss, O.RK_DN);   // 王房旁沒有實格可打通時（SHL_DUNGEN 的 next 是 null），王房本身就是往下的路
  for (const rm of F.rooms) if (rm.k === 'chest') OB[chestK(rm)] = O.CHEST;
  for (const rm of evRooms(F)) { const w = x0.rs(rm).wall; if (w) OB[chestK({ x: w[0], y: w[1] })] = O.CHEST; }
  rkGRooms(F).forEach((gr, i) => { if (st.g[i] === undefined) st.g[i] = gr.d.left; const k = roomK(gr); OB[k] = gr.d.kind === 'ore' ? O.RK_RELIC : O.RK_MOSS; OVAR[k] = st.g[i] > 0 ? 0 : 1; });
  if (F.rest) OB[roomK({ x: F.rest[0], y: F.rest[1] })] = O.HEARTH;
  F.traps.forEach((tr, i) => { if (st.tr[i] === 2) { const k = K(...cellXY([tr.x, tr.y])); OB[k] = O.RK_TRAP; OVAR[k] = RK_TH.traps.indexOf(tr.k); } });
  devPlace(x0);
}
// 第一次進這一層（這一輪）：放怪群與箱子
function rkInit(f) {
  const F = rkLayout(f);
  for (const m of F.mons) {
    const [hx, hy] = cellXY(m.home), route = m.mode === 'patrol' && m.route ? m.route.map(cellXY) : null;
    m.foes.forEach((id, i) => {
      const p = i ? freeNear(hx, hy) : [hx, hy]; if (!p) return;
      const e = spawnFoe(rkFoe(id, f, m.elite), p[0], p[1]);
      Object.assign(e, { dun: 1, grp: m.g, hx: p[0], hy: p[1], ri: 1, elite: m.elite ? 1 : 0, boss: m.boss ? 1 : 0, gold: 0 });
      if (f > RK_CORE) e.deep = 1; if (m.boss && f === RK_CORE) e.clear = 'liekou';   // 委託「裂口殘影」只算第四層的王
      if (route) e.route = route;
      if (i) return;
      const sv = (a) => ri(a[0], a[1]);
      if (m.boss) {
        const B = DLOOT.boss[f === RK_ALL ? DLOOT.deepOf[RKD.size] : DLOOT.bossOf[RKD.size]];
        e.gold = sv(B.silver); e.inv.push(lootEq(B.eq)); for (const [it, n] of B.extra || []) if (ITEMS[it]) e.inv.push({ id: it, n });
        if (f === RK_CORE) e.inv.push({ id: RKD.boss.extra[0], n: RKD.boss.extra[1] });   // 神骨碎片 ×2；霧焚頁倒下時才塞（只掉一次）
      } else if (m.elite) { e.gold = 2 * sv(F.t1.silver); e.inv.push(lootEq(F.t2.eq)); for (const [it, n, p] of F.t2.rare) if (ITEMS[it] && rnd() < p) e.inv.push({ id: it, n }); }
      else { e.gold = sv(F.t1.silver); if (rnd() < DLOOT.monEq) e.inv.push(lootEq(F.t1.eq)); }
    });
  }
  for (const rm of F.rooms) {
    if (rm.k !== 'chest') continue; const d = rm.d, items = [{ id: 'gold', n: d.silver }];
    if (d.eq) items.push(lootEq(d.top ? F.t2.eq : F.t1.eq)); else if (d.mat) items.push(chestMat(d.mat));
    for (const [it, n] of d.rare || []) if (ITEMS[it]) items.push({ id: it, n });
    S.cont[chestK(rm)] = { items, lock: d.lock ? 1 : 0, lock0: 0, z: -1, free: 0, holy: 0, evid: 0 };
  }
}
for (let f = 1; f <= RK_ALL; f++) MAPS['rift' + f] = { name: '酉神裂口・' + RK_FN[f - 1], build: () => rkBuild(f), init: () => rkInit(f), key: () => 'rift:' + rkSt().s + ':' + rkSt().c + ':' + f };

/* ---------- 進出 ---------- */
// 往下走一層的侵蝕：核心 +2、深層 +3，紅霧潮來襲時再 +1
const rkDownCor = (f) => (f > RK_CORE ? 3 : 2) + (mistPhase() === 'strike' ? 1 : 0);
function rkEnter() {
  passTime(10, { safe: 1 }); if (S.over || S.arrest) return;
  const t = rkSt(), c = rkCycle();
  if (t.c !== c) { t.c = c; t.st = {}; if (S.maps) for (let g = 1; g <= RK_ALL; g++) delete S.maps['rift' + g]; }
  gotoMap('rift1', ...cellXY(rkLayout(1).up));
  log(dtx(DS.log.enter, { name: '酉神裂口', floor: RK_FN[0] }), 'sys');
  corruptAdd(rkDownCor(1), '紅霧從腳下往上湧');
  if (!lightVal()) log('四下漆黑，只看得到地上那層紅霧微微發亮。', 'bad');
}
function rkOut() { gotoMap('nanhuang', ...NH_OUT); log('你順著棧道爬回裂口南緣，風從背後往裂口裡灌。', 'sys'); save(); UI.refresh(); }
const inRift = () => S && mapId().startsWith('rift');
// 撤出、回程卷軸：回到南緣。帶著撿骨人就算救出（謝禮、輕善照 dun_events.js），撿骨師記一筆
{ const DR0 = dunRecall; dunRecall = function () {
  if (inRift()) {
    const had = S.ents.some(e => e.dpk && !e.dead); rkOut(); S.ents = S.ents.filter(e => !e.dpk);
    if (had) { const n = ri(PICKER_PAY[0], PICKER_PAY[1]); P.gold += n; lawDeed('alms', true); log(`撿骨人爬上了棧道，連聲道謝，硬塞給你 ${n} 兩銀子，說回去一定跟撿骨師提你。`, 'good'); nhRescued(); }
    return true;
  }
  const had = S && !outdoors() && (S.ents.some(e => e.dpk && !e.dead) || !!(S.dun && S.dun.esc && mapId().startsWith('guyao')));
  const r = DR0(); if (r && had) nhRescued(); return r;
}; }
function nhRescued() { const st = nhSt(); st.fav++; log(`撿骨師那邊會記上一筆（救出的撿骨人 ${st.fav}）。` + (st.fav === 2 ? '往後去營地借宿不收錢了。' : st.fav === 4 ? '往後在他那裡買回程卷軸打八折。' : ''), 'good'); }
{ const SC0 = dunScroll; dunScroll = function () {
  if (!inRift()) return SC0();
  if (!countItem('scroll_back')) return;
  log('你展開回程卷軸，低聲念起上頭的字……');
  if (!dunChannel(DSTP.scroll)) { if (!S.over) log(DS.log.scrollBreak, 'bad'); return; }
  takeItems('scroll_back', 1); dunRecall(); log(dtx(DS.log.scroll, { name: '酉神裂口' }), 'good');
}; }
{ const IR0 = dunInRest; dunInRest = function () {
  if (!inRift()) return IR0();
  const F = rkLayout(rkF()); if (!F.rest) return false; const bx = DOX + F.rest[0] * DCW, by = DOY + F.rest[1] * DCH_;
  return P.x > bx && P.x <= bx + 6 && P.y > by && P.y <= by + 5;
}; }
{ const MS0 = mapStepped; mapStepped = function () {
  if (S && mapId() === 'nanhuang' && OB[K(P.x, P.y)] === O.NH_GATE && !S.over && !S.arrest && !PANEL) return rkGate();
  if (!inRift()) return MS0();
  if (S.over || S.arrest || PANEL) return;
  if (rkTraps()) return;
  const o = OB[K(P.x, P.y)], f = rkF(), go = (g, at) => () => {
    passTime(6, { safe: 1 }); if (S.over) return; gotoMap('rift' + g, ...cellXY(at)); log(`你到了${RK_FN[g - 1]}。`, 'sys');
    if (g > f) corruptAdd(rkDownCor(g), g > RK_CORE ? '霧更濃了' : '越往下紅霧越濃');
    if (g === RK_CORE + 1 && !rkFS(g).been) { rkFS(g).been = 1; log('岩壁上的層理到這裡就沒了，四面都是霧。這裡的東西比上面的更兇。', 'bad'); }
  };
  if (o === O.RK_OUT) return UI.choice('出口', '遠征軍釘的木樁一路往上，通到南緣的棧道。', [['爬回地面', () => { passTime(10, { safe: 1 }); if (!S.over) rkOut(); }]]);
  if (o === O.RK_UP) return UI.choice('上去的路', '往上一層，回到' + RK_FN[f - 2] + '。', [['上到' + RK_FN[f - 2], go(f - 1, f === RK_CORE + 1 ? rkLayout(RK_CORE).next || rkLayout(RK_CORE).boss : rkLayout(f - 1).down)]]);
  if (o === O.RK_DN) return UI.choice('下去的路', f === RK_CORE ? '斷羽後面的岩壁塌開了，一道裂縫往更深的霧裡去。' : '岩縫往下，紅霧從底下湧上來。', [['下到' + RK_FN[f], go(f + 1, rkLayout(f + 1).up)]]);
}; }
ODEF[O.RK_OUT].hint = () => ({ how: '走上去', act: '爬回地面', t: '', st: '', off: false });
ODEF[O.RK_UP].hint = () => ({ how: '走上去', act: '上到' + RK_FN[rkF() - 2], t: '', st: '', off: false });
ODEF[O.RK_DN].hint = () => ({ how: '走上去', act: '下到' + RK_FN[rkF()], t: '', st: `侵蝕 +${rkDownCor(rkF() + 1)}`, off: false });
// 南緣的棧道頭
function rkGate() {
  const lit = lightVal() || countItem('lantern') || countItem('torch') || (countItem('wood') && countItem('tinder'));
  UI.choice('酉神裂口', SHL_LORE.VISIT.liekou + (lit ? '' : '\n底下沒有光，只有紅霧微微發亮。') + `\n\n棧道往下。每三十天，底下的路會換一次。往下走一層侵蝕 +${rkDownCor(1)}。`, [['順著棧道往下', rkEnter]]);
}
// 王倒下：第四層的酉神殘影算清一次、王房旁的岩壁塌開；霧焚頁（只掉一次）；第六層的只記一筆
KILL_HOOKS.push((e) => {
  if (!e.boss || !e.dun || !inRift()) return;
  log(DS.log.boss, 'good');
  if (!e.clear) return;
  const t = rkSt(), pg = ((SHL_DATA.MAGIC.FORBID || {}).drops || []).find(d => d.node === 'liekou');
  if (pg && ITEMS[pg.page] && !t.wufen && rnd() < pg.p) { t.wufen = 1; e.inv.push({ id: pg.page, n: 1 }); }
  const cx = S.codex || (S.codex = []); if (RKD.boss.codex && !cx.includes(RKD.boss.codex)) { cx.push(RKD.boss.codex); const C = SHL_LORE.CODEX[RKD.boss.codex]; log(`【見聞・${C.title}】${C.text}`, 'good'); }
  S.flags.riftClear = (S.flags.riftClear || 0) + 1; rkFS(RK_CORE).open = 1; log('斷羽後面的岩壁塌開了，紅霧從裂縫裡往外湧。', 'good'); dunRebuild();
});

/* ---------- 陷阱（紅霧縫、落石、絆索）：察覺、觸發、拆；紅霧縫侵蝕 +2（舊版 DUN_TRAPS.mist.cor） ---------- */
{ const TS0 = trapSpring; trapSpring = function (kind) { TS0(kind); const c = TRAPS[kind] && TRAPS[kind].cor; if (c && !S.over) corruptAdd(c, TRAPS[kind].name + '噴出紅霧'); }; }
function rkTraps() {
  const f = rkF(), F = rkLayout(f), st = rkFS(f).tr; let hit = false;
  F.traps.forEach((tr, i) => {
    const k = K(...cellXY([tr.x, tr.y])), s = st[i] || 0; if (s >= 2) return;
    if (k === K(P.x, P.y)) { st[i] = 3; trapSpring(tr.k); hit = true; return; }
    if (s || !VIS[k] || mdist({ x: k % MW, y: (k / MW) | 0 }, P) > TR.range) return;
    st[i] = 1;
    if (rnd() < Math.min(TR.detMax, trapDetP() * (auto ? 1 : CAREFUL))) { st[i] = 2; mapSet(k, O.RK_TRAP, RK_TH.traps.indexOf(tr.k)); gainProf('tanyou', 2); log(dtx(DS.log.spot, { name: TRAPS[tr.k].name }), 'good'); UI.stopAuto(); }
  });
  return hit;
}
const RK_TRAP_DESC = { mist: '地上一道細縫，紅霧一陣一陣往外噴。踩上去整口吸進去。', trip: '一條細索橫在腳踝高的地方，連著一串遠征軍的鈴鐺；絆到了燈會被打翻。', rock: '頭頂的岩層鬆了，縫裡卡著碎石，一碰就會塌下來。' };
ODEF[O.RK_TRAP].use = (x, y, k) => {
  const f = rkF(), F = rkLayout(f), i = F.traps.findIndex(tr => K(...cellXY([tr.x, tr.y])) === k); if (i < 0) return;
  const tr = F.traps[i], T = TRAPS[tr.k], st = rkFS(f).tr, done = () => { st[i] = 3; mapSet(k, 0); };
  UI.choice(T.name, `${RK_TRAP_DESC[tr.k]}\n拆的時候手一滑就會觸發。不想冒險，就繞開走別條路。`, [
    [`拆（${DSTP.disarm * DSTEP} 分鐘・成功率 ${Math.round(trapDisP() * 100)}%）`, () => actRing(DSTP.disarm * DSTEP, '拆陷阱', () => {
      if (!dunChannel(DSTP.disarm)) { if (!S.over) log(DS.log.broke, 'bad'); return; }
      done(); gainProf('tanyou', 3);
      if (rnd() < trapDisP()) log(dtx(DS.log.disarm, { name: T.name }), 'good'); else { log(DS.log.disarmFail, 'bad'); trapSpring(tr.k); }
    })],
    ['硬闖過去（照樣觸發）', () => { done(); trapSpring(tr.k); if (!S.over) tryMove(x - P.x, y - P.y); }]]);
};
ODEF[O.RK_TRAP].hint = () => ({ how: '撞上去', act: '拆陷阱', t: '', st: `成功率 ${Math.round(trapDisP() * 100)}%，也可以繞開`, off: false });

/* ---------- 採集點：神骨碎片（挖 2 小時）、血苔（採半小時）；這一輪採完就沒了 ---------- */
function rkGather(k) {
  const f = rkF(), rs = rkGRooms(rkLayout(f)), i = rs.findIndex(r => roomK(r) === k), rm = rs[i]; if (!rm) return;
  const st = rkFS(f), kind = rm.d.kind, nm = ODEF[OB[k]].n;
  if (st.g[i] <= 0) return log(`${nm}已經${kind === 'ore' ? '挖空' : '採光'}了。`);
  if (dangerNear()) return log('附近有敵人，沒辦法專心。', 'bad');
  const h = gatherHours(kind), fat = gatherFat(kind);
  actRing(h * 60, kind === 'ore' ? '挖神骨' : '採血苔', () => {
    if (!passTime(h * 60, { fat: fat / h })) { if (!S.over) log('你被打斷了，什麼也沒拿到。', 'bad'); return; }
    st.g[i]--; gatherYield({ kind, item: rm.d.item, many: kind === 'herb' }); if (st.g[i] <= 0) mapSet(k, OB[k], 1); UI.refresh();
  });
}
for (const o of [O.RK_RELIC, O.RK_MOSS]) {
  ODEF[o].use = (x, y, k) => rkGather(k);
  ODEF[o].hint = (k) => { const kind = o === O.RK_RELIC ? 'ore' : 'herb', left = OVAR[k] !== 1; return { how: '撞上去', act: (kind === 'ore' ? '挖' : '採') + ODEF[o].n, t: kind === 'ore' ? gatherHours('ore') + ' 小時' : '半小時', st: left ? '' : '這一輪已經採完了', off: !left }; };
}

/* ---------- 小地圖：11×6 格 ---------- */
{ const BM0 = buildMini; buildMini = function () {
  if (!inRk()) return BM0();
  const w = DOX + RK_SZ.grid[0] * DCW + 2, h = DOY + RK_SZ.grid[1] * DCH_ + 2, [c, g] = mkc(w, h);
  g.fillStyle = '#0a0404'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = K(x, y); if (!SEEN[k]) continue; g.fillStyle = OB[k] === O.DWALL ? '#3a1a16' : GR[k] === G.ASH ? '#8a2a22' : miniCol(k); g.fillRect(x, y, 1, 1); }
  MINI_BASE = c; MINI_G = g; if (mini.width !== w || mini.height !== h) { mini.width = w; mini.height = h; }
  if (S && P) drawMini();
}; }

/* ---------- 畫面：地上流動的紅霧、越深越重的紅、神墜處斷羽的金光 ---------- */
{ const DD0 = dunDark; dunDark = function (now, pp, x0, y0, x1, y1) { if (inRk()) rkFx(now, x0, y0, x1, y1); DD0(now, pp, x0, y0, x1, y1); if (inRk()) rkFxPost(now, x0, y0, x1, y1); }; }
function rkFx(now, x0, y0, x1, y1) {
  const d = rkDepth(), tt = now / 3000;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const k = K(x, y); if (!VIS[k] || OB[k] === O.DWALL || GR[k] === G.DROCK) continue;
    const ash = GR[k] === G.ASH, n = vnoise(x / 2.5 - tt, y / 2.5 + tt * .4, 410), a = (ash ? .3 : .1 + d * .02) * clamp(n * 1.6 - .3, 0, 1); if (a < .03) continue;
    const sx = x * 16 - camx, sy = y * 16 - camy, mx = sx + 8 + Math.sin(now / 1700 + y * 1.3) * 5;
    const gr = vg.createRadialGradient(mx, sy + 11, 0, mx, sy + 11, 14); gr.addColorStop(0, `rgba(200,50,36,${a})`); gr.addColorStop(1, 'rgba(200,50,36,0)');
    vg.fillStyle = gr; vg.fillRect(mx - 14, sy - 3, 28, 28);
  }
  vg.fillStyle = `rgba(120,16,10,${[0, .04, .07, .1, .13, .17, .21][d] || 0})`; vg.fillRect(0, 0, VW, VH);
}
function rkFxPost(now, x0, y0, x1, y1) {   // 斷羽、金羽碎片在黑暗裡自己發一點光
  const d = rkDepth();
  vg.globalCompositeOperation = 'lighter';
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const k = K(x, y), o = OB[k]; if (!SEEN[k] || (o !== O.RK_FEATHER && o !== O.RK_GFEATHER && o !== O.RK_RELIC)) continue;
    const big = o === O.RK_GFEATHER, cx = x * 16 + (big ? 16 : 8) - camx, cy = y * 16 + (big ? -12 : 8) - camy, r = big ? 70 + Math.sin(now / 600) * 6 : 12, a = big ? .28 : .12 + .06 * Math.sin(now / 500 + x * 3);
    const gr = vg.createRadialGradient(cx, cy, 0, cx, cy, r); gr.addColorStop(0, `rgba(240,190,80,${a})`); gr.addColorStop(1, 'rgba(240,190,80,0)');
    vg.fillStyle = gr; vg.fillRect(cx - r, cy - r, r * 2, r * 2);
  }
  if (d === RK_ALL) { const F = rkLayout(d); if (F.boss) { const [bx, by] = cellXY(F.boss), cx = bx * 16 + 8 - camx, cy = by * 16 - camy, r = 64 + Math.sin(now / 500) * 5;
    const gr = vg.createRadialGradient(cx, cy, 0, cx, cy, r); gr.addColorStop(0, 'rgba(220,40,30,.25)'); gr.addColorStop(1, 'rgba(220,40,30,0)'); vg.fillStyle = gr; vg.fillRect(cx - r, cy - r, r * 2, r * 2); } }
  vg.globalCompositeOperation = 'source-over';
}

/* ---------- 委託：渡陰關榜上「裂口殘影」（舊版 b_liekou 在破曉營；第二版的榜在渡陰關） ---------- */
{ const b = SHL_DATA.BOUNTIES.find(x => x.id === 'b_liekou'); if (b && !Q_FIXED.includes(b)) Q_FIXED.push(b); Q_FIX_MOD.b_liekou = { where: '南荒西南・酉神裂口', dun: 'liekou', town: 'duyin' }; }

/* ---------- 說明：祭窟之後加一頁「南荒」 ---------- */
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(), i = p.findIndex(x => x[0] === '祭窟') + 1 || p.length;
  p.splice(i, 0, ['南荒', kv([['怎麼去', '灰窯原枯骨獸徑最南端往南，一個時辰'],
    ['紅霧牆', '西邊那堵紅霧過不去；待在三格內慢慢長侵蝕，紅霧潮來襲時整片南荒都會'],
    ['遠征軍遺跡', '翻倒的輜重車旁幾具披甲的遺骸：翻一具半個時辰，給軍牌、偶爾一把舊兵器，翻過就沒了'],
    ['撿骨師', '收軍牌、神骨碎片（渡陰關行情加價），遺屬軍牌打八折、別的贓不收；賣骨粉、回程卷軸、三件包著的賭貨（買了才拆）'],
    ['木牌', `賣他一塊軍牌，營地的編號木牌就加一（現在 ${typeof S === 'object' && S ? nhPlaqueNo() : 4107}）`],
    ['借宿', '6 兩一夜，疲累、寒意清零；從地城帶出兩個撿骨人就不收錢，四個回程卷軸打八折'],
    ['酉神裂口', `南緣的棧道往下。${RK_FN.join('、')}；後兩層是深層。三十天換一輪`],
    ['裡頭', '紅霧妖、遠征亡卒（常帶軍牌）；陷阱有紅霧縫（侵蝕 +2）、落石、絆索；神骨碎片、血苔可以採'],
    ['酉神殘影', '第四層的王。唸〈啼霧〉時看到紫圈就上去打斷，啼完侵蝕 +4。打倒算清一次，旁邊的岩壁塌開往下'],
    ['侵蝕', '往下走一層 +2，深層 +3，紅霧潮來襲時再 +1']])]);
  return p;
}; }
