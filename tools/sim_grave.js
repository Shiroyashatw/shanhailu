#!/usr/bin/env node
/* 《山海錄》DEV-GRAVE 粗略對照（SPEC-GRAVE 第 0、7.4、13.3、13.4 節的手算值）：
 *   1. 亂墳每小時收入：13.3 的一夜（20:00 探墳、避開夜巡窗、快撬、取滿、回填，手寫碑優先、再無名碑、最後孩童墓），
 *      渡口價（古物 ×0.65、撬壞的半價、軍牌 ×0.65、銅錢照面額）÷ 現場時數；8 夜挖完 16 座。對照 6.4 兩/h（現場）。
 *   2. 一座 3 小時（挖 2＋快撬 0.5＋回填 0.5）被目擊的比例：白天 10:00、黃昏 17:00、黑夜不探（20:00 與 23:00 各半）。
 *      同時報「公式平均」（GV.exposure 的機率，含快撬段）與「實擲」（真的走挖、開、填，世界擲骰）。對照 44.9%／31.9%／24.8%。
 *   3. 16 座全挖的善惡總變動：①照第 1 項的策略實擲；②全部沒被看見（目擊擲骰強制落空）。對照 −76（13.4，不含出手）。
 *   4. 古塚（DEV-FIX-PLAY 改跑新制地城：中型 3 層、7 日一輪，js/dun.js；走法照 tools/sim_dun.js）：E4① 的「層間回滿（上界）」——
 *      戰鬥一律當打贏、生命一直是滿的，每一格都看過、箱子都開、事件選第一個、看得到的怪都打、打王，三個古物槽都取（槨取 2 或取 4）；
 *      收入＝銀＋裝備淨值（SPEC-GRAVE 13.1：凡 15.47、良 20.76、稀 28.23、傳 52.56）＋材料（灰窯收價）＋古物（渡口價 ×0.65）。
 *      60 天＝9 輪，對照 19.1 的合法最佳 60 天 3273.81（1.3 倍 4255.95）。照實打（真的打、會死）見 DUN=guzhong node tools/sim_dun.js d。
 * 用法：node tools/sim_grave.js [種子數=100] [古塚輪數=200]
 * 在 Node 裡照 tools/audit_lib.js 的清單載入遊戲邏輯（含 grave_data.js、grave.js；不載 DEV-NPC，所以沒有 NPC 新墳），天候固定晴、無風。
 * 只量、不調：對不上的地方照實列出。
 */
'use strict';
const A = require('./audit_lib');
const N = +(process.argv[2] || 100);

function setup(seed) {
  const { W, G } = A.fresh(seed); const K = G._k, S = G.state, GV = W.SHL_GRAVE, D = W.SHL_DATA, TM = W.SHL_TIME;
  G._debug.calmWx(true); G._debug.forceWeather('clear');
  S.silver = 1000; G._debug.addItem({ k: 'shovel', n: 1 });
  return { W, G, K, S, GV, D, TM };
}
const keep = (S, G) => { S.food = 100; S.fat = 0; S.cold = 0; S.hp = G.maxHp(); S.corrupt = 0; };
// 屍變的戰鬥不量（只數次數）：直接收掉回墳場
function endFight(G, S) { if (!S.combat) return 0; S.combat.enemies.forEach((e) => (e.hp = 0)); G._debug.victory(); G.lootDone(); return 1; }
// 渡口價估值後清出行囊（行囊只有 10 格，不清會掉到地上）
function cashOut(S, D) {
  let v = 0; S.pack.forEach((it, i) => { if (it && it.mark) { v += (D.PRICES.duyin[it.k] || 0) * 0.65 * it.n; S.pack[i] = null; } });
  S.ground.items = []; return v;
}
function waitTo(G, S, t) { if (t > S.t) G._debug.passTime((t - S.t) / 60, { fat: 0 }); }
function digOne(G, GV, S, id, method) {
  GV.select(id); GV.dig(); GV.open(method || 'quick');
  const g = GV.byId(id); GV.take(g.slots.length);
  const rise = endFight(G, S), cur = GV.X().cur; GV.fill(); return { rise, seen: !!(cur && cur.seen) };
}

// ---------- 1 與 3①：13.3 的一夜，8 夜挖完 ----------
function nights(seed, forceUnseen) {
  const { G, K, S, GV, D, TM } = setup(seed);
  if (forceUnseen) { const w0 = K.wrnd; K.wrnd = (tag, d, i) => (String(tag).indexOf('grave:seen') === 0 ? 0.999 : w0(tag, d, i)); }
  S.t = 3 * 1440 + 18 * 60; K.enterNode('fenchang');
  const order = GV.list().slice().sort((a, b) => ({ commoner: 0, nameless: 1, child: 2 }[a.kind] - { commoner: 0, nameless: 1, child: 2 }[b.kind])).map((g) => g.id);
  const silver0 = S.silver, k0 = S.karma.k; let hours = 0, work = 0, rises = 0, seen = 0, dug = 0, goods = 0;
  for (let n = 0; order.length; n++) {
    const d = 3 + n; keep(S, G);
    waitTo(G, S, d * 1440 + 20 * 60); const t0 = S.t;
    GV.select(order[0]); GV.probe(); work += 0.5;
    // 探過就知道今晚的夜巡窗：在 20:30–03:00 之間挑兩個不重疊的開工時刻，讓兩座的目擊機率（公式）合計最小
    const wd = TM.wdayOf(S.t), g = GV.byId(order[0]);
    const pAt = (h) => { const t = wd * 1440 + h * 60; return 1 - (1 - GV.exposure(t, 2, g).p) * (1 - GV.exposure(t + 120, 0.5, g, 'quick').p) * (1 - GV.exposure(t + 150, 0.5, g).p); };
    let best = null;
    for (let a = 20.5; a <= 27; a += 0.5) for (let b = a + 3; b <= 27; b += 0.5) { const c = pAt(a) + pAt(b); if (!best || c < best.c) best = { c, a, b }; }
    for (const st of [best.a, best.b]) {
      if (!order.length) break;
      waitTo(G, S, wd * 1440 + st * 60);
      const id = order.shift(), tw = S.t; const o = digOne(G, GV, S, id, 'quick'); rises += o.rise; seen += o.seen ? 1 : 0; dug++; work += (S.t - tw) / 60; goods += cashOut(S, D);
    }
    hours += (S.t - t0) / 60;
    K.enterNode('fenchang');
  }
  return { value: goods + (S.silver - silver0), hours, work, rises, dk: S.karma.k - k0, seen, dug };
}

// ---------- 2：一座 3 小時的目擊率 ----------
function seenRate(seed, startHour, day) {
  const { G, K, S, GV } = setup(seed);
  S.t = day * 1440 + startHour * 60; K.enterNode('fenchang');
  const g = GV.list()[0];
  // 公式：挖 2h（無倍率）＋快撬 0.5h（×1.5）＋回填 0.5h
  const t = S.t, e1 = GV.exposure(t, 2, g), e2 = GV.exposure(t + 120, 0.5, g, 'quick'), e3 = GV.exposure(t + 150, 0.5, g);
  const p = 1 - (1 - e1.p) * (1 - e2.p) * (1 - e3.p);
  // 實擲
  GV.select(g.id); GV.dig(); GV.open('quick'); const seenRoll = !!GV.X().cur.seen; GV.take(1); endFight(G, S); const fin = GV.X().cur; GV.fill();
  return { p, roll: seenRoll || !!(fin && fin.seen) };
}

const f2 = (x) => Math.round(x * 100) / 100, pc = (x) => Math.round(x * 1000) / 10;
const seeds = A.seeds(N);
const r1 = seeds.map((s) => nights(s, false));
const r1u = seeds.map((s) => nights(s, true));
const val = A.mean(r1.map((r) => r.value)), hrs = A.mean(r1.map((r) => r.hours)), wk = A.mean(r1.map((r) => r.work));
console.log('== 1. 亂墳一夜（探過、避窗、快撬、取滿、渡口價），' + N + ' 個種子 ==');
console.log('16 座總值（渡口價）平均 ' + f2(val) + ' 兩（規格 13.3：快撬 332.9）');
console.log('動手時數（探＋挖、開、填）平均 ' + f2(wk) + ' 小時／8 夜（規格 6.5h×8＝52h）；在墳場的時數（20:00 到第二座回填完，含等夜巡）平均 ' + f2(hrs));
console.log('現場時薪：按動手時數 ' + f2(val / wk) + ' 兩/h（規格 6.4）；按在墳場時數 ' + f2(val / hrs) + ' 兩/h；含路程（再加每夜往返破曉營 4h、提早 2h 出發）' + f2(val / (hrs + 8 * 6)) + ' 兩/h（規格 3.2）');
console.log('屍變次數平均 ' + f2(A.mean(r1.map((r) => r.rises))) + '／16 座');
console.log('\n== 3. 16 座全挖的善惡總變動（不含出手）==');
console.log('① 照第 1 項策略實擲：ΔK 平均 ' + f2(A.mean(r1.map((r) => r.dk))) + '，被看見的座數平均 ' + f2(A.mean(r1.map((r) => r.seen))) + '（單座 ' + pc(A.mean(r1.map((r) => r.seen / r.dug))) + '%；規格 7.4「黑夜探過避開夜巡」3.0% 只算窗在 21／01 的晚上）');
console.log('② 全部沒被看見：ΔK 平均 ' + f2(A.mean(r1u.map((r) => r.dk))) + '（規格 −76）');

console.log('\n== 2. 一座 3 小時（挖 2＋快撬 0.5＋回填 0.5，不探）被目擊的比例 ==');
const DAYS = 60;
[['白天 10:00', [10]], ['黃昏 17:00', [17]], ['黑夜不探（20:00、23:00 各半）', [20, 23]]].forEach(([name, hs]) => {
  const ps = [], rolls = [];
  seeds.slice(0, Math.max(10, Math.floor(N / 5))).forEach((s, i) => { for (let d = 3; d < 3 + DAYS / 6; d++) hs.forEach((h) => { const r = seenRate(s, h, d + i); ps.push(r.p); rolls.push(r.roll ? 1 : 0); }); });
  console.log(name + '：公式平均 ' + pc(A.mean(ps)) + '%、實擲 ' + pc(A.mean(rolls)) + '%（n=' + rolls.length + '）');
});
console.log('規格 7.4：白天 44.9%（含快撬段 48.0%）、黃昏 31.9%、黑夜不探 24.8%（含快撬段）');

// ---------- 4：古塚新制（DEV-FIX-PLAY；SPEC-DUN 8.2、SPEC-GRAVE E4①）----------
{
  const path = require('path'), JS = path.join(__dirname, '../js'), CYC = +(process.argv[3] || 200);
  const { W, G } = A.fresh(1130);
  require(path.join(JS, 'dun_data.js')); const GEN = require(path.join(JS, 'dun_gen.js')); require(path.join(JS, 'dun.js')); require(path.join(JS, 'dun_events.js'));
  const K = G._k, D = W.SHL_DATA, DUN = W.SHL_DUN, GV = W.SHL_GRAVE, S = () => K.S, id = 'guzhong', STP = D.DUN_STEP;
  G._debug.calmWx(true); G._debug.forceWeather('clear');
  const EQV = { white: 15.47, blue: 20.76, rare: 28.23, legend: 52.56 }, MATV = { meteor: 60, gu_page: 10 }, TRAVEL = 6, LEGAL60 = 3273.81;
  const valOf = (it) => (it.k === 'eq' ? EQV[it.eq.rarity] || 0 : /^relic_/.test(it.k) ? (D.PRICES.duyin[it.k] || 0) * 0.65 * it.n : (D.PRICES.huiyao[it.k] || MATV[it.k] || 0) * it.n);
  const full = () => { const s = S(); s.hp = G.maxHp(); s.food = 90; s.fat = 0; s.cold = 0; s.corrupt = 0; };
  const win = () => { const s = S(); if (s.combat) { s.combat.enemies.forEach((e) => (e.hp = 0)); G._debug.victory(); } if (s.scene === 'loot') G.lootDone(); };
  function settle() {
    for (let i = 0; i < 6; i++) {
      const s = S(); full();
      if (s.combat || s.scene === 'loot') { win(); continue; }
      if (s.event && s.event.ext === 'dun') { const ops = s.event.dyn.opts.filter((x) => !x.off); if (ops.length && !s.event.result) G.eventChoose(ops[0].k); if (s.event && s.event.result) G.eventDone(); else if (s.event && !s.combat) { s.event = null; s.scene = 'dungeon'; } continue; }
      return;
    }
  }
  function cycle(c, mainN) {
    const s = S(); s.dun = {}; s.t = (c * 7 + 1 - 1) * 1440 + 8 * 60; s.loc = id; s.scene = 'dungeon'; s.pack = s.pack.map(() => null); s.ground = { items: [] }; s.dead = null;
    if (s.tombUnrest) Object.assign(s.tombUnrest.fz09, { u: 0, restock: { niche: -1, pit: -1, main: -1 }, run: null }); // 每輪從頭（兩種取法用同一批輪）
    full(); K.addItem({ k: 'lantern', n: 1 }); K.addItem({ k: 'veg_oil', n: 9 });
    const t0 = s.t, silver0 = s.silver, got = []; let taken = 0;
    const bank = () => { s.pack.forEach((it, i) => { if (it && it.k !== 'lantern' && it.k !== 'veg_oil') { got.push(it); s.pack[i] = null; } }); (s.ground.items || []).forEach((it) => got.push(it)); s.ground.items = []; };
    DUN.enter(id); DUN.start();
    for (let guard = 0; guard < 6000; guard++) {
      settle(); bank(); const r = DUN.cur(); if (!r) break;
      if (!DUN.lightOf(r) && DUN.canLight(r)) DUN.light();
      const F = r.floors[r.at.f], here = DUN.idx(F, r.at.x, r.at.y), rm = DUN.roomAt(F, here);
      if (rm && rm.k === 'chest' && !rm.done && (rm.tries = (rm.tries || 0) + 1) <= 6) { DUN.chest(); continue; }
      if (rm && rm.k === 'slot' && !rm.took) { rm.took = 1; if (GV.tombTake(rm.d.slot, rm.d.slot === 'main' ? mainN : 1)) taken++; continue; }
      const d = GEN.bfs(F, here, (j) => F.seen[j] === '1'); let t = -1;
      const near = (k) => d[k] > 0 && (t < 0 || d[k] < d[t]);
      F.rooms.forEach((q) => { const k = DUN.idx(F, q.x, q.y); if (((q.k === 'chest' && !q.done && (q.tries || 0) < 6) || (q.k === 'event' && !q.met) || (q.k === 'slot' && !q.took)) && near(k)) t = k; });
      if (t < 0) DUN.visibleMons(F, r.at).forEach((m) => { const k = DUN.idx(F, m.x, m.y); if (!m.boss && near(k)) t = k; });
      if (t < 0) { let b = -1; d.forEach((v, j) => { if (v >= 0 && GEN.adj(F, j).some((x) => F.seen[x] !== '1') && (b < 0 || v < d[b])) b = j; }); if (b === here) { const nx = GEN.adj(F, here).find((x) => F.seen[x] !== '1'); DUN.go(nx % F.w, (nx / F.w) | 0); continue; } t = b; }
      const goal = F.down || F.boss, gk = goal && DUN.idx(F, goal[0], goal[1]);
      if (t < 0 && goal) { if (here === gk && F.down) { if (r.at.f + 1 < DUN.total(id)) DUN.down(); else DUN.out(); continue; } t = gk; }
      if (t < 0) { DUN.out(); break; }
      const step = GEN.bfs(F, t, (j) => F.seen[j] === '1'), nx = GEN.adj(F, here).find((j) => step[j] === step[here] - 1);
      if (nx === undefined) { DUN.wait(); continue; }
      DUN.go(nx % F.w, (nx / F.w) | 0);
    }
    if (DUN.cur()) { const r = DUN.cur(); while (r.at && !DUN.atStair(r).length) { const F = r.floors[r.at.f], here = DUN.idx(F, r.at.x, r.at.y), st = GEN.bfs(F, DUN.idx(F, F.up[0], F.up[1]), (j) => F.seen[j] === '1'), nx = GEN.adj(F, here).find((j) => st[j] === st[here] - 1); if (nx === undefined) break; DUN.go(nx % F.w, (nx / F.w) | 0); settle(); } if (DUN.cur()) DUN.out(); }
    bank();
    const relic = got.filter((it) => /^relic_/.test(it.k)).reduce((a, it) => a + valOf(it), 0);
    return { val: got.reduce((a, it) => a + valOf(it), 0) + s.silver - silver0, relic, h: (s.t - t0) / 60 + TRAVEL, cleared: !!DUN.rec(id).cleared, taken };
  }
  console.log('\n== 4. 古塚（新制中型地城，3 層、7 日一輪）：層間回滿上界（戰鬥當打贏、三槽都取），' + CYC + ' 輪 ==');
  [2, 4].forEach((mainN) => {
    const out = []; for (let c = 0; c < CYC; c++) out.push(cycle(c, mainN));
    const v = A.mean(out.map((o) => o.val)), h = A.mean(out.map((o) => o.h)), rel = A.mean(out.map((o) => o.relic));
    console.log('槨取 ' + mainN + '：每輪 ' + f2(v) + ' 兩（其中古物 ' + f2(rel) + '）、裡面＋路程 ' + f2(h) + ' 小時 → ' + f2(v / h) + ' 兩/h；打完王 ' + pc(out.filter((o) => o.cleared).length / out.length) + '%、三槽都取 ' + pc(out.filter((o) => o.taken === 3).length / out.length) + '%');
    console.log('  60 天 9 輪 ' + f2(v * 9) + ' 兩 ＝ 合法最佳 ' + LEGAL60 + ' 的 ' + f2((v * 9) / LEGAL60) + ' 倍（判準 ≤1.3；舊制每日正門 2.990 倍）');
  });
}
