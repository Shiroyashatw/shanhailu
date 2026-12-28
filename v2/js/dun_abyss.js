'use strict';
/* V2-EC 沉淵祭窟：腐骨沼最南端的洞口外景（黑崖上往下開的裂口、新木供桌、三個炭盆、裂幡、跪著的信徒、看門的兩個巫祝），
 * 與地城四層（淵口、祭道、祭壇、淵底）。照 dun_tomb.js 的做法用 dun_gen 生成（中型 9×5、七天換一輪）。
 * 數字照舊版：data.js DUNGEONS.jiku（怪池、王、殘卷、深層王的名字）、dun_data.js（DUN_SIZE.m、DUN_COUNT.m、DUN_THEMES.abyss、
 * DUN_LOOT 的 t2／t3／t3／t4 與王的 mid／midDeep、DUN_DEEP、DUN_ELITE）；magic_data.js 的換魂頁（祭窟巫祝 20%）。
 * 第三層的王是祭窟巫祝（打倒算清窟一次，王房旁邊的石壁塌開、露出往下的樓梯）；第四層是深層：怪生命 ×1.2、傷害 ×1.1、名字加「深・」，
 * 王是淵底巫祝（再乘菁英倍率），打倒不再算一次清窟。
 * 看門的巫祝是 mist.js 的巫祝窩（兩隻、天天補）：平常不動手，白天一個添炭一個守在裂口邊，夜裡兩個坐在洞口；
 * 供桌上一炷線香，今天（到明早六點）放行；不上香硬闖，兩個一起動手，打倒了也進得去。
 * 狀態 S.jk = { s 種子, c 這一輪, pass 上香的那一天（06:00 起算）, st { 層: { tr 陷阱, ev [事件房的狀態], g 採集點還剩幾次, open 王房旁的石壁塌了 } } }（舊存檔沒有就補上）。 */
const JKD = SHL_DATA.DUNGEONS.jiku, JK_FN = JKD.floorNames, JK_SZ = SHL_DATA.DUN_SIZE[JKD.size], JK_CNT = SHL_DATA.DUN_COUNT[JKD.size], JK_TH = SHL_DATA.DUN_THEMES[JKD.theme];
const JK_MOUTH = [52, 77], JK_OUTAT = [52, 76];   // 外景的裂口、出來站的地方
const jkCycle = () => Math.floor((S.t - 360) / 1440 / JK_SZ.reset), jkDawn = () => Math.floor((S.t - 360) / 1440);
function jkSt() { if (!S.jk) S.jk = { s: (rnd() * 1e9) | 0, c: -1, pass: -1, st: {} }; return S.jk; }
const jkF = () => +mapId().slice(4);
function jkFS(f) { const st = jkSt().st; return st[f] || (st[f] = { tr: [], ev: [], g: null, open: 0 }); }

/* ---------- 怪：菁英（×1.5／×1.2）另立一筆；深層再乘 DUN_DEEP、名字加「深・」；深層王改名淵底巫祝、再乘菁英倍率 ---------- */
for (const id of ['serpent', 'leech', 'bogcorpse']) {
  const b = FOE[id], E = SHL_DATA.DUN_ELITE, m = (r) => r && r.map(v => Math.round(v * E.dmg));
  FOE[id + '_e'] = Object.assign({}, b, { name: '精・' + b.name, hp: Math.round(b.hp * E.hp), dmg: m(b.dmg), heavy: m(b.heavy), base: id }); FOE_SPR[id + '_e'] = FOE_SPR[id];
}
function jkFoe(id, f, elite) {
  const nid = elite ? id + '_e' : id; if (f !== 4) return nid;
  const d = nid + '_d'; if (FOE[d]) return d;
  const b = FOE[nid], D = SHL_DATA.DUN_DEEP, E = SHL_DATA.DUN_ELITE, boss = id === 'shaman', dm = (1 + D.dmg) * (boss ? E.dmg : 1), m = (r) => r && r.map(v => Math.round(v * dm));
  FOE[d] = Object.assign({}, b, { name: boss ? JKD.deepBoss.name : DS.deep + b.name, hp: Math.round(b.hp * (1 + D.hp) * (boss ? E.hp : 1)), dmg: m(b.dmg), heavy: m(b.heavy), base: b.base || id },
    b.spell ? { spell: Object.assign({}, b.spell, { dmg: m(b.spell.dmg) }) } : {});
  FOE_SPR[d] = FOE_SPR[id]; return d;
}

/* ---------- 格局（同一輪固定） ---------- */
const JKF = {};
const jkTier = (f) => { const k = DLOOT.size[JKD.size][f - 1], o = DLOOT.order, i = o.indexOf(k); return [DLOOT[k], DLOOT[o[Math.min(i + 1, o.indexOf(DLOOT.cap[JKD.size]))]]]; };
function jkLayout(f) {
  const t = jkSt(), key = t.s + ':' + t.c + ':' + f; if (JKF[f] && JKF[f].key === key) return JKF[f];
  const [t1, t2] = jkTier(f), deep = f === 4 ? 1 : 0;
  const F = SHL_DUNGEN.gen({ w: JK_SZ.grid[0], h: JK_SZ.grid[1], open: JK_SZ.open, loop: JK_SZ.loop, minMain: JK_SZ.minMain, pool: JKD.pool[f] || JKD.pool[2], nMon: JK_CNT.mon, minFromUp: DMON.minFromUp,
    boss: f >= 3 ? JKD.boss.foes : null, next: f === 3, modeOf,
    content: { chest: JK_CNT.chest, elite: f >= 2 ? JK_CNT.elite : 0, event: JK_CNT.event, gather: JK_CNT.gather, trap: JK_CNT.trap, rest: JK_CNT.rest, lockP: DCH.lockP + deep * SHL_DATA.DUN_DEEP.lockAdd, upP: DCH.upP, eqP: DCH.eqP,
      loot: t1.eq, lootUp: t2.eq, silver: t1.silver, mats: t1.mats.filter(([id]) => ITEMS[id]), rare: t1.rare, rareUp: t2.rare, events: JK_TH.events, traps: JK_TH.traps, gatherList: JK_TH.gather } },
  (i) => h2(i, f * 7919 + t.c, t.s + 3));
  F.key = key; F.t1 = t1; F.t2 = t2; return (JKF[f] = F);
}
function jkCtx() {
  const f = jkF(), F = jkLayout(f), st = jkFS(f), t = jkSt();
  return { f, F, th: JK_TH, thId: JKD.theme, deep: f === 4, seed: t.s, c: t.c, foe: (id) => jkFoe(id, f), rs: (rm) => { const i = evRooms(F).indexOf(rm); return st.ev[i] || (st.ev[i] = {}); } };
}
function jkBuild(f) {
  const t = jkSt(), F = jkLayout(f), st = jkFS(f), N = MW * MH, hs = (x, y, s) => h2(x, y, t.s + f * 31 + s), x0 = jkCtx();
  GR = new Uint16Array(N).fill(G.DROCK); OB = new Uint16Array(N).fill(O.DWALL); ZN = new Int16Array(N).fill(-1); BIN = new Int16Array(N).fill(-1); ROAD = new Uint8Array(N);
  LIGHTS.length = 0;
  const cell = F.cell.split(''), link = F.link.slice(), join = (a, b) => { const lo = Math.min(a, b), hi = Math.max(a, b); link[lo] |= hi === lo + 1 ? 1 : 2; };
  for (const rm of evRooms(F)) { const w = x0.rs(rm).wall; if (w) { const b = w[1] * F.w + w[0]; cell[b] = '2'; join(rm.y * F.w + rm.x, b); } }   // 敲開的牆
  if (f === 3 && st.open && F.next) { const b = F.next[1] * F.w + F.next[0]; cell[b] = '2'; join(F.boss[1] * F.w + F.boss[0], b); }   // 王倒下，王房旁的石壁塌開
  // 地：濕黑的岩地，越深黑水越多（黑水踩得過去）
  const dig = (x, y) => { const k = K(x, y); if (OB[k] === 0) return; OB[k] = 0; GR[k] = vnoise(x / 3.5, y / 3.5, t.s % 997 + f) > .66 - f * .03 ? G.ASH : G.KBRICK; };
  for (let c = 0; c < F.w * F.h; c++) {
    const bx = DOX + (c % F.w) * DCW, by = DOY + ((c / F.w) | 0) * DCH_;
    if (cell[c] === '2') for (let y = 1; y <= 5; y++) for (let x = 1; x <= 6; x++) { if ((x === 1 || x === 6) && (y === 1 || y === 5) && hs(bx + x, by + y, 2) < .45) continue; dig(bx + x, by + y); }
    if (cell[c] !== '0') dig(bx + 4, by + 3);
    if (link[c] & 1) for (let x = 4; x <= DCW + 4; x++) dig(bx + x, by + 3);
    if (link[c] & 2) for (let y = 3; y <= DCH_ + 3; y++) dig(bx + 4, by + y);
  }
  const at = (c, o) => { const [x, y] = cellXY(c); OB[K(x, y)] = o; };
  // 擺設：房裡靠牆、不在十字上的格子放石筍（擋路）、吊籠與鐵鍊（頭頂上，不擋）；王房不放
  const bossC = F.boss && F.boss[1] * F.w + F.boss[0];
  for (let c = 0; c < F.w * F.h; c++) {
    if (cell[c] !== '2' || c === bossC) continue; const bx = DOX + (c % F.w) * DCW, by = DOY + ((c / F.w) | 0) * DCH_;
    for (let y = 1; y <= 5; y++) for (let x = 1; x <= 6; x++) {
      const k = K(bx + x, by + y); if (OB[k] || x === 4 || y === 3 || !(x === 1 || x === 6 || y === 1 || y === 5)) continue;
      const r = hs(bx + x, by + y, 3); if (r < .13) { OB[k] = O.JK_MITE; OVAR[k] = (r * 30 | 0) % 3; } else if (r < .19 + f * .02) { OB[k] = O.JK_CAGE; OVAR[k] = r < .16 ? 0 : 1; }
    }
  }
  if (f === 3 && F.boss) { const [x, y] = cellXY(F.boss); OB[K(x - 1, y - 1)] = O.JK_ALTAR; OB[K(x, y - 1)] = O.WIDE; }   // 祭壇層正中的石祭台
  at(F.up, f === 1 ? O.JK_OUT : O.JK_UP);
  if (f < 3 && F.down) at(F.down, O.JK_DN);
  if (f === 3 && st.open) at(F.next || F.boss, O.JK_DN);   // 王房旁沒有實格可打通時（next 是 null），王房本身就是往下的樓梯
  for (const rm of F.rooms) if (rm.k === 'chest') OB[chestK(rm)] = O.CHEST;
  for (const rm of evRooms(F)) { const w = x0.rs(rm).wall; if (w) OB[chestK({ x: w[0], y: w[1] })] = O.CHEST; }
  const gr = F.rooms.find(r => r.k === 'gather');
  if (gr) { if (st.g === null) st.g = gr.d.left; const k = roomK(gr); OB[k] = gr.d.kind === 'ore' ? O.JK_ORE : O.JK_VINE; OVAR[k] = st.g > 0 ? 0 : 1; }
  if (F.rest) OB[roomK({ x: F.rest[0], y: F.rest[1] })] = O.HEARTH;
  F.traps.forEach((tr, i) => { if (st.tr[i] === 2) { const k = K(...cellXY([tr.x, tr.y])); OB[k] = O.JK_TRAP; OVAR[k] = JK_TH.traps.indexOf(tr.k); } });
  devPlace(x0);   // 事件（dun_events.js）
}
// 第一次進這一層（這一輪）：放怪群與箱子。怪群的銀與裝備放在帶頭那隻身上，倒下時掉在地上
function jkInit(f) {
  const F = jkLayout(f);
  for (const m of F.mons) {
    const [hx, hy] = cellXY(m.home), route = m.mode === 'patrol' && m.route ? m.route.map(cellXY) : null;
    m.foes.forEach((id, i) => {
      const p = i ? freeNear(hx, hy) : [hx, hy]; if (!p) return;
      const e = spawnFoe(jkFoe(id, f, m.elite), p[0], p[1]);
      Object.assign(e, { dun: 1, grp: m.g, hx: p[0], hy: p[1], ri: 1, elite: m.elite ? 1 : 0, boss: m.boss ? 1 : 0, gold: 0 });
      if (f === 4) e.deep = 1; if (m.boss && f === 3) e.clear = 'jiku';   // 委託「祭窟巫祝」、破曉的清窟只算第三層的王
      if (route) e.route = route;
      if (i) return;
      const sv = (a) => ri(a[0], a[1]);
      if (m.boss) {
        const B = DLOOT.boss[f === 4 ? DLOOT.deepOf[JKD.size] : DLOOT.bossOf[JKD.size]];
        e.gold = sv(B.silver); e.inv.push(lootEq(B.eq)); for (const [it, n] of B.extra || []) e.inv.push({ id: it, n });
        if (f === 3) {   // 殘卷（沒學過、身上沒有才掉）、玄石 ×2、換魂頁 20%：只在核心王
          if (!hasSkill(ITEMS[JKD.boss.scroll].skill) && !countItem(JKD.boss.scroll)) e.inv.push({ id: JKD.boss.scroll, n: 1 });
          e.inv.push({ id: JKD.boss.extra[0], n: JKD.boss.extra[1] });
          const pg = ((SHL_DATA.MAGIC.FORBID || {}).drops || []).find(d => d.node === 'jiku');
          if (pg && ITEMS[pg.page] && rnd() < pg.p) e.inv.push({ id: pg.page, n: 1 });
        }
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
for (const f of [1, 2, 3, 4]) MAPS['jiku' + f] = { name: '沉淵祭窟・' + JK_FN[f - 1], build: () => jkBuild(f), init: () => jkInit(f), key: () => 'jiku:' + jkSt().s + ':' + jkSt().c + ':' + f };

/* ---------- 進出 ---------- */
function jkEnter() {
  passTime(10, { safe: 1 }); if (S.over || S.arrest) return;
  const t = jkSt(), c = jkCycle();
  if (t.c !== c) { t.c = c; t.st = {}; if (S.maps) for (const g of [1, 2, 3, 4]) delete S.maps['jiku' + g]; }   // 新的一輪：重新生成、怪回來
  gotoMap('jiku1', ...cellXY(jkLayout(1).up));
  log(dtx(DS.log.enter, { name: '沉淵祭窟', floor: JK_FN[0] }), 'sys');
  if (!lightVal()) log('四下漆黑，只看得見身邊兩格。', 'bad');
}
function jkOut() { gotoMap('fuzhao', ...JK_OUTAT); log('你順著裂口的石階爬回崖上，炭盆的熱氣撲在臉上。', 'sys'); save(); UI.refresh(); }
{ const DR0 = dunRecall; dunRecall = function () { if (S && mapId().startsWith('jiku')) { jkOut(); return true; } return DR0(); }; }
{ const SC0 = dunScroll; dunScroll = function () {
  if (!S || !mapId().startsWith('jiku')) return SC0();
  if (!countItem('scroll_back')) return;
  log('你展開回程卷軸，低聲念起上頭的字……');
  if (!dunChannel(DSTP.scroll)) { if (!S.over) log(DS.log.scrollBreak, 'bad'); return; }
  takeItems('scroll_back', 1); dunRecall(); log(dtx(DS.log.scroll, { name: '沉淵祭窟' }), 'good');
}; }
{ const IR0 = dunInRest; dunInRest = function () {
  if (!S || !mapId().startsWith('jiku')) return IR0();
  const F = jkLayout(jkF()); if (!F.rest) return false; const bx = DOX + F.rest[0] * DCW, by = DOY + F.rest[1] * DCH_;
  return P.x > bx && P.x <= bx + 6 && P.y > by && P.y <= by + 5;
}; }
{ const MS0 = mapStepped; mapStepped = function () {
  if (S && mapId() === 'fuzhao' && OB[K(P.x, P.y)] === O.JK_MOUTH && !S.over && !S.arrest && !PANEL) return jkMouth();
  if (!S || !mapId().startsWith('jiku')) return MS0();
  if (S.over || S.arrest || PANEL) return;
  if (jkTraps()) return;
  const o = OB[K(P.x, P.y)], f = jkF(), go = (g, at) => () => {
    passTime(6, { safe: 1 }); if (S.over) return; gotoMap('jiku' + g, ...cellXY(at)); log(`你到了${JK_FN[g - 1]}。`, 'sys');
    if (g === 4 && !jkFS(4).been) { jkFS(4).been = 1; log('越往下，水越黑。石壁上的血跡還是濕的。這裡的東西比上面的更兇。', 'bad'); }
  };
  if (o === O.JK_OUT) return UI.choice('出口', '濕滑的石階通到崖上的裂口。', [['爬回地面', () => { passTime(10, { safe: 1 }); if (!S.over) jkOut(); }]]);
  if (o === O.JK_UP) return UI.choice('上樓梯', '往上一層，回到' + JK_FN[f - 2] + '。', [['上到' + JK_FN[f - 2], go(f - 1, f === 4 ? jkLayout(3).next || jkLayout(3).boss : jkLayout(f - 1).down)]]);
  if (o === O.JK_DN) return UI.choice('下樓梯', f === 3 ? '王房旁塌開的石壁後面，一道石階往更深的黑水裡去。' : '石階往下，水聲越來越近。', [['下到' + JK_FN[f], go(f + 1, jkLayout(f + 1).up)]]);
}; }
const jkStair = (act) => () => ({ how: '走上去', act, t: '', st: '', off: false });
ODEF[O.JK_OUT].hint = jkStair('爬回地面');
ODEF[O.JK_UP].hint = () => ({ how: '走上去', act: '上到' + JK_FN[jkF() - 2], t: '', st: '', off: false });
ODEF[O.JK_DN].hint = () => ({ how: '走上去', act: '下到' + JK_FN[jkF()], t: '', st: '', off: false });
// 王倒下：第三層的算清窟一次、王房旁的石壁塌開；第四層的只記一筆
KILL_HOOKS.push((e) => {
  if (!e.boss || !e.dun || !mapId().startsWith('jiku')) return;
  log(DS.log.boss, 'good');
  if (e.clear) { S.flags.jikuClear = (S.flags.jikuClear || 0) + 1; jkFS(3).open = 1; log(DS.log.deep, 'good'); dunRebuild(); }
});

/* ---------- 陷阱（同 dun_room.js 的察覺、觸發、拆；狀態記在 S.jk） ---------- */
function jkTraps() {
  const f = jkF(), F = jkLayout(f), st = jkFS(f).tr; let hit = false;
  F.traps.forEach((tr, i) => {
    const k = K(...cellXY([tr.x, tr.y])), s = st[i] || 0; if (s >= 2) return;
    if (k === K(P.x, P.y)) { st[i] = 3; trapSpring(tr.k); hit = true; return; }
    if (s || !VIS[k] || mdist({ x: k % MW, y: (k / MW) | 0 }, P) > TR.range) return;
    st[i] = 1;
    if (rnd() < Math.min(TR.detMax, trapDetP() * (auto ? 1 : CAREFUL))) { st[i] = 2; mapSet(k, O.JK_TRAP, JK_TH.traps.indexOf(tr.k)); gainProf('tanyou', 2); log(dtx(DS.log.spot, { name: TRAPS[tr.k].name }), 'good'); UI.stopAuto(); }
  });
  return hit;
}
const JK_TRAP_DESC = { gas: '地上裂了一道縫，往外冒著黃綠色的瘴氣。', trip: '一條細索橫在腳踝高的地方，連著頭頂的鐵鍊；絆到了燈會被打翻。', rock: '頭頂的岩塊鬆了，縫裡卡著碎石，一碰就會塌下來。' };
ODEF[O.JK_TRAP].use = (x, y, k) => {
  const f = jkF(), F = jkLayout(f), i = F.traps.findIndex(tr => K(...cellXY([tr.x, tr.y])) === k); if (i < 0) return;
  const tr = F.traps[i], T = TRAPS[tr.k], st = jkFS(f).tr, done = () => { st[i] = 3; mapSet(k, 0); };
  UI.choice(T.name, `${JK_TRAP_DESC[tr.k]}\n拆的時候手一滑就會觸發。不想冒險，就繞開走別條路。`, [
    [`拆（${DSTP.disarm * DSTEP} 分鐘・成功率 ${Math.round(trapDisP() * 100)}%）`, () => actRing(DSTP.disarm * DSTEP, '拆陷阱', () => {
      if (!dunChannel(DSTP.disarm)) { if (!S.over) log(DS.log.broke, 'bad'); return; }
      done(); gainProf('tanyou', 3);
      if (rnd() < trapDisP()) log(dtx(DS.log.disarm, { name: T.name }), 'good'); else { log(DS.log.disarmFail, 'bad'); trapSpring(tr.k); }
    })],
    ['硬闖過去（照樣觸發）', () => { done(); trapSpring(tr.k); if (!S.over) tryMove(x - P.x, y - P.y); }]]);
};
ODEF[O.JK_TRAP].hint = () => ({ how: '撞上去', act: '拆陷阱', t: '', st: `成功率 ${Math.round(trapDisP() * 100)}%，也可以繞開`, off: false });

/* ---------- 採集點：玄石（挖 2 小時）、毒藤（採半小時）；這一輪採完就沒了 ---------- */
function jkGather(k) {
  const f = jkF(), rm = jkLayout(f).rooms.find(r => r.k === 'gather' && roomK(r) === k); if (!rm) return;
  const st = jkFS(f), kind = rm.d.kind, nm = ODEF[OB[k]].n;
  if (st.g <= 0) return log(`${nm}已經${kind === 'ore' ? '挖空' : '採光'}了。`);
  if (dangerNear()) return log('附近有敵人，沒辦法專心。', 'bad');
  const h = gatherHours(kind), fat = gatherFat(kind);
  actRing(h * 60, kind === 'ore' ? '挖玄石' : '採毒藤', () => {
    if (!passTime(h * 60, { fat: fat / h })) { if (!S.over) log('你被打斷了，什麼也沒拿到。', 'bad'); return; }
    st.g--; gatherYield({ kind, item: rm.d.item, many: kind === 'herb' }); if (st.g <= 0) mapSet(k, OB[k], 1); UI.refresh();
  });
}
for (const o of [O.JK_ORE, O.JK_VINE]) {
  ODEF[o].use = (x, y, k) => jkGather(k);
  ODEF[o].hint = (k) => { const kind = o === O.JK_ORE ? 'ore' : 'herb', left = OVAR[k] !== 1; return { how: '撞上去', act: (kind === 'ore' ? '挖' : '採') + ODEF[o].n, t: kind === 'ore' ? gatherHours('ore') + ' 小時' : '半小時', st: left ? '' : '這一輪已經採完了', off: !left }; };
}

/* ---------- 小地圖：9×5 格，照整塊畫 ---------- */
{ const BM0 = buildMini; buildMini = function () {
  if (!inJk()) return BM0();
  const w = DOX + JK_SZ.grid[0] * DCW + 2, h = DOY + JK_SZ.grid[1] * DCH_ + 2, [c, g] = mkc(w, h);
  g.fillStyle = '#08080a'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = K(x, y); if (!SEEN[k]) continue; g.fillStyle = OB[k] === O.DWALL ? '#26262e' : miniCol(k); g.fillRect(x, y, 1, 1); }
  MINI_BASE = c; MINI_G = g; if (mini.width !== w || mini.height !== h) { mini.width = w; mini.height = h; }
  if (S && P) drawMini();
}; }

/* ---------- 洞口外景：黑崖、裂口、供桌、炭盆、裂幡、石碑；白天跪著的信徒 ---------- */
const JK_YARD = { braz: [[50, 76], [54, 76], [48, 75]], table: [50, 74], banner: [56, 75], stele: [57, 76], kneel: [[49, 73], [51, 73], [53, 74]],
  tend: [[49, 76], [55, 76]], guard: [53, 76], seat: [[51, 76], [53, 76]] };
const jkNight = () => { const h = (S.t % 1440) / 60; return h >= 19 || h < 6; };
function jkYard() {
  const put = (x, y, o, v) => { const k = K(x, y); OB[k] = o; if (v !== undefined) OVAR[k] = v; };
  for (const [x, y] of [[51, 77], [52, 77], [54, 76], [49, 77], [50, 76], [53, 77], [48, 76]]) put(x, y, 0);   // 原本封住的洞口、石碑、亂石
  for (let y = 72; y <= 76; y++) for (let x = 46; x <= 58; x++) { const k = K(x, y); if (wetGround(GR[k]) && (x - 52) ** 2 / 49 + (y - 75) ** 2 / 9 < 1.1) GR[k] = G.MUD; if (OB[k] === O.SNAG || OB[k] === O.REED || OB[k] === O.ROCK) OB[k] = 0; }
  for (let y = 77; y <= 79; y++) for (let x = 44; x <= 60; x++) { GR[K(x, y)] = G.MUD; put(x, y, O.JK_CLIFF, x === 44 ? 4 : x === 60 ? 5 : y === 77 ? 0 : x === 52 ? 3 : 1 + (h2(x, y, 341) > .5)); }
  put(...JK_MOUTH, O.JK_MOUTH);
  for (const [x, y] of JK_YARD.braz) { put(x, y, O.JK_BRAZIER); LIGHTS.push({ x, y, r: ODEF[O.JK_BRAZIER].l, o: O.JK_BRAZIER }); }
  put(...JK_YARD.table, O.JK_TABLE); put(...JK_YARD.banner, O.JK_BANNER); put(...JK_YARD.stele, O.STELE);
  jkYardSync();
}
// 信徒白天跪著、夜裡散了；供桌上今天有沒有你的香
function jkYardSync() {
  if (CUR_MAP !== 'fuzhao') return;
  const day = !jkNight();
  JK_YARD.kneel.forEach(([x, y], i) => { const k = K(x, y); if (day && !OB[k] && !entAt(x, y) && !(P && P.x === x && P.y === y)) { OB[k] = O.JK_KNEEL; OVAR[k] = i; } else if (!day && OB[k] === O.JK_KNEEL) OB[k] = 0; });
  OVAR[K(...JK_YARD.table)] = S && S.jk && S.jk.pass === jkDawn() ? 1 : 0;
}
{ const FB0 = MAPS.fuzhao.build; MAPS.fuzhao.build = () => { FB0(); jkYard(); }; }
{ const BH0 = beastHour; beastHour = function () { BH0(); jkYardSync(); }; }
for (const l of FZ_LAIRS) if (l.m === 'shaman') l.gate = 1;   // mist.js 的巫祝窩＝看門的兩個

// 看門的巫祝：還沒動手（沒察覺、沒在回窩）
const jkGate = (e) => e && e.k === 'mon' && e.mon === 'shaman' && !e.dun && !e.dead && e.lair !== undefined && CUR_MAP === 'fuzhao' && LAIRS[e.lair] && LAIRS[e.lair].gate;
const jkCalm = (e) => jkGate(e) && !e.aw && !e.ret;
const jkGuards = () => S.ents.filter(jkGate).sort((a, b) => (a.id < b.id ? -1 : 1));
function jkIdle(e) {
  const role = jkGuards().indexOf(e), night = jkNight(); let t;
  if (night) t = JK_YARD.seat[role ? 1 : 0];
  else if (role) t = JK_YARD.guard;
  else { e.tw = (e.tw || 0) + 1; if (e.tw > 12) { e.tw = 0; e.ts = e.ts ? 0 : 1; } t = JK_YARD.tend[e.ts ? 1 : 0]; }
  e.sit = 0;
  if (e.x !== t[0] || e.y !== t[1]) { stepTo(e, t[0], t[1]); return; }
  if (night) { e.sit = 1; return; }
  if (!role && rnd() < .35) { e.fx = e.ts ? -1 : 1; e._feed = performance.now(); }   // 往炭盆裡添一塊炭
}
{ const MT0 = monTurn; monTurn = function (e) { if (!jkCalm(e) || e.hp < (e._hp === undefined ? e.mhp : e._hp)) { e.sit = 0; return MT0(e); } jkIdle(e); }; }
const JK_SAY = { day: ['……', '淵下的東西，不收空手的人。', '香在桌上點。'], night: ['……', '夜裡，下面醒著。', '回去。天亮再來點香。'] };
{ const TM0 = tryMove; tryMove = function (dx, dy, atk) {
  const e = S && !atk && !P.stance && entAt(P.x + dx, P.y + dy);
  if (jkCalm(e)) { P.face = [dx, dy]; if (dx) P.fx = dx; say(e, pick(JK_SAY[jkNight() ? 'night' : 'day'])); return false; }
  return TM0(dx, dy, atk);
}; }
dangerNear = function () { for (const e of S.ents) if (!e.dead && isHostile(e) && !jkCalm(e) && mdist(e, P) <= 6 && los(e.x, e.y, P.x, P.y)) return true; return false; };   // 不動手的巫祝不算危險
// 裂口：上過香、或看門的都倒了才放行；不然問要不要硬闖
function jkMouth() {
  const g = jkGuards(), lit = lightVal() || countItem('lantern') || (countItem('wood') && countItem('tinder')), base = SHL_LORE.VISIT.jiku + (lit ? '' : '\n裡頭漆黑一片，沒有光只看得見身邊兩格。');
  if (jkSt().pass === jkDawn() || !g.length) return UI.choice('沉淵祭窟', base + '\n\n' + (g.length ? '巫祝往旁邊讓了一步。' : '守門的巫祝倒在炭盆邊。') + '每七天裡面的路會換一次。', [['順著裂口往下走', jkEnter]]);
  if (g.some(e => e.aw)) { jkBack(); return log('巫祝擋在裂口前，杖頭的骷髏對著你。', 'bad'); }
  UI.choice('沉淵祭窟', base + '\n\n兩個巫祝守在裂口前，誰也沒看你一眼。供桌上沒有你的香。', [['硬闖', () => {
    for (const e of g) alertFoe(e, false); jkBack(); log('你往裂口裡擠，巫祝的杖橫了過來。', 'bad'); UI.stopAuto();
  }]]);
}
function jkBack() { if (passable(...JK_OUTAT) && !entAt(...JK_OUTAT)) moveEnt(P, ...JK_OUTAT); }
ODEF[O.JK_MOUTH].hint = () => ({ how: '走上去', act: '進沉淵祭窟', t: '', st: S.jk && S.jk.pass === jkDawn() || !jkGuards().length ? '' : '巫祝守著：上香放行，或硬闖', off: false });
ODEF[O.JK_TABLE].use = (x, y, k) => {
  const t = '新削的木頭，榫頭還是白的。香爐裡一層香灰，兩碗供品，一碗是黑的。';
  if (jkGuards().some(e => e.aw)) return UI.info('供桌', '巫祝正盯著你，這時候誰也不會讓你上香。');
  if (jkSt().pass === jkDawn()) return UI.info('供桌', t + '\n你插的那炷香還在燒。巫祝讓開了裂口。');
  const n = countItem('incense');
  UI.choice('供桌', t + (n ? '\n點一炷香，守門的巫祝就讓你下去（到明早六點）。' : '\n沒有線香。鎮上雜貨鋪有賣，一支 1 兩。'), [[n ? '上一炷香（線香 1 支）' : '', n ? () => actRing(5, '上香', () => {
    takeItems('incense', 1); jkSt().pass = jkDawn(); OVAR[k] = 1; passTime(5, { safe: 1 });
    log('你點了一炷香，插進香爐。煙筆直地往裂口飄過去。', 'good');
    const g = jkGuards()[0]; if (g) say(g, '……下去吧。');
  }) : null]]);
};
ODEF[O.JK_TABLE].hint = () => ({ how: '撞上去', act: '上香', t: '', st: S.jk && S.jk.pass === jkDawn() ? '今天上過香了' : '', off: false, need: S.jk && S.jk.pass === jkDawn() || countItem('incense') ? '' : needItem('incense') });
ODEF[O.JK_KNEEL].use = (x, y) => say([x, y], pick(['……（他沒有抬頭。）', '淵底的那位聽得見。', '我兒子下去三天了。', '別擋著香。']));
ODEF[O.JK_KNEEL].hint = () => ({ how: '撞上去', act: '搭話', t: '', st: '', off: false });

/* ---------- 畫面：坐著的巫祝、添炭；黑水的倒影與漣漪、水面的薄紅霧、越深越重的血光 ---------- */
{ const DE0 = drawEnt; drawEnt = function (e, p, now) {
  const sx = Math.round(p[0] * 16 - camx), sy = Math.round(p[1] * 16 - camy);
  if (inJk() && GR[K(e.x, e.y)] === G.ASH && !e.down) {   // 倒影：上下翻過來、淡淡的、跟著水晃
    const look = e === P ? plook() : eLook(e), spr = waKing(look) || (look.mist ? mistSprite(look.mist, 0) : charSprite(look));
    vg.save(); vg.globalAlpha = .2; vg.translate(sx + (e.fx < 0 ? 16 : 0) + Math.round(Math.sin(now / 400 + e.x) * .8), sy + 29); vg.scale(e.fx < 0 ? -1 : 1, -1); vg.drawImage(spr, 0, 0, 16, 16); vg.restore();
  }
  if (e.sit && jkCalm(e)) {   // 夜裡坐在洞口：只畫上半身、袍子攤在地上
    const spr = waKing(eLook(e)) || mistSprite('shaman', now / 240 + (e._seed || 0));
    R(vg, 'rgba(20,16,30,.3)', sx + 1, sy + 13, 14, 2); vg.drawImage(spr, 0, 0, spr.width, spr.width * 11 / 16, sx, sy + 2, 16, 11);
    R(vg, OUT, sx + 1, sy + 12, 14, 2); R(vg, '#4a1a22', sx + 2, sy + 12, 12, 1); R(vg, '#6a2a30', sx + 3, sy + 12, 5, 1);
    return;
  }
  DE0(e, p, now);
  if (e._feed && now - e._feed < 1100 && jkGate(e)) {   // 添炭：手上一塊黑炭往炭盆丟，盆裡冒火星
    const t = (now - e._feed) / 1100, hx = sx + 8 + e.fx * (5 + t * 7), hy = sy + 4 - Math.sin(t * Math.PI) * 4;
    if (t < .6) R(vg, '#111', hx, hy, 2, 2);
    else for (let i = 0; i < 4; i++) R(vg, i % 2 ? '#ffd070' : '#ff7a3a', sx + 8 + e.fx * 16 + (h2(i, e._feed | 0, 342) * 8 - 4 | 0), sy - 2 - (t - .6) * 22 - i * 2, 1, 1);
  }
}; }
{ const DD0 = dunDark; dunDark = function (now, pp, x0, y0, x1, y1) { if (inJk()) jkFx(now, x0, y0, x1, y1); DD0(now, pp, x0, y0, x1, y1); }; }
function jkFx(now, x0, y0, x1, y1) {
  const d = jkDepth();
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const k = K(x, y); if (!VIS[k] || GR[k] !== G.ASH || OB[k]) continue;
    const sx = x * 16 - camx, sy = y * 16 - camy, ph = h2(x, y, 343);
    if (ph < .4) { const t = (now / 2200 + ph * 3) % 1; vg.strokeStyle = `rgba(150,170,190,${(1 - t) * .35})`; vg.lineWidth = 1; vg.beginPath(); vg.ellipse(sx + 8, sy + 9, 1 + t * 7, .5 + t * 3, 0, 0, Math.PI * 2); vg.stroke(); }   // 漣漪
    const a = .1 + .06 * Math.sin(now / 1300 + x * .7 + y), mx = sx + 8 + Math.sin(now / 2100 + y) * 5;   // 貼著水面的薄紅霧
    const gr = vg.createRadialGradient(mx, sy + 11, 0, mx, sy + 11, 13); gr.addColorStop(0, `rgba(170,30,44,${a})`); gr.addColorStop(1, 'rgba(170,30,44,0)');
    vg.fillStyle = gr; vg.fillRect(mx - 13, sy - 2, 26, 26);
  }
  vg.fillStyle = `rgba(120,6,18,${[0, .05, .09, .15, .21][d] || 0})`; vg.fillRect(0, 0, VW, VH);   // 越深越重的血光
  if (d === 3) { const F = jkLayout(3); if (F.boss) { const [bx, by] = cellXY(F.boss), cx = bx * 16 - camx, cy = (by - 1) * 16 + 4 - camy, r = 60 + Math.sin(now / 500) * 4;
    const gr = vg.createRadialGradient(cx, cy, 0, cx, cy, r); gr.addColorStop(0, 'rgba(200,30,40,.22)'); gr.addColorStop(1, 'rgba(200,30,40,0)');
    vg.globalCompositeOperation = 'lighter'; vg.fillStyle = gr; vg.fillRect(cx - r, cy - r, r * 2, r * 2); vg.globalCompositeOperation = 'source-over'; } }   // 祭台的血光
}

/* ---------- 調息（祭窟巫祝的殘卷）：露宿疲累回復 +25%（戰鬥中每息 +2 在 combat.js） ---------- */
{ const SI0 = sleepInfo; sleepInfo = function () { const s = SI0(); if (hasSkill('xi')) s.rec *= 1.25; return s; }; }

/* ---------- 說明：盜墓之後加一頁「祭窟」；紅霧那頁的巫祝改成看門的 ---------- */
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(), i = p.findIndex(x => x[0] === '盜墓') + 1 || p.findIndex(x => x[0] === '古窯') + 1, m = p.find(x => x[0] === '紅霧與侵蝕');
  if (m) m[1] = m[1].replace('沉淵祭窟封著的洞口前守著兩個祭窟巫祝', '沉淵祭窟的裂口前守著兩個祭窟巫祝（不惹他們就不動手）');
  p.splice(i, 0, ['祭窟', kv([['洞口', '腐骨沼最南端的黑崖。兩個巫祝白天添炭、守著裂口，夜裡坐在洞口；撞他們只會回一句話'],
    ['上香', '供桌上點一炷線香（雜貨鋪 1 兩），到明早六點都放行；不上香就是硬闖，兩個一起動手，打倒了也進得去'],
    ['四層', `${JK_FN.join('、')}。七天換一輪；第三層的王倒下，王房旁的石壁塌開，往下是更兇的淵底`],
    ['裡頭', '沼蛭、沉淵祭蛇（快、會咬出血）、沼屍、窯屍；陷阱有瘴氣、絆索（燈會被打翻）、落石；玄石、毒藤可以採'],
    ['祭窟巫祝', '唸血霧咒：看到紫圈就上去打斷。第一次打倒掉調息殘卷（露宿疲累回復 +25%、戰鬥中回血）'],
    ['地城事件', '遠遠看得到微光；撞上去選要不要做。遺骸、撿骨人、滲水、舊營火、牆後的動靜、背包、刻痕、供桌、回聲、斷橋，做過的不再來']])]);
  return p;
}; }
