#!/usr/bin/env node
/* 《山海錄》DEV-GRAVE 粗略對照（SPEC-GRAVE 第 0、7.4、13.3、13.4 節的手算值）：
 *   1. 亂墳每小時收入：13.3 的一夜（20:00 探墳、避開夜巡窗、快撬、取滿、回填，手寫碑優先、再無名碑、最後孩童墓），
 *      渡口價（古物 ×0.65、撬壞的半價、軍牌 ×0.65、銅錢照面額）÷ 現場時數；8 夜挖完 16 座。對照 6.4 兩/h（現場）。
 *   2. 一座 3 小時（挖 2＋快撬 0.5＋回填 0.5）被目擊的比例：白天 10:00、黃昏 17:00、黑夜不探（20:00 與 23:00 各半）。
 *      同時報「公式平均」（GV.exposure 的機率，含快撬段）與「實擲」（真的走挖、開、填，世界擲骰）。對照 44.9%／31.9%／24.8%。
 *   3. 16 座全挖的善惡總變動：①照第 1 項的策略實擲；②全部沒被看見（目擊擲骰強制落空）。對照 −76（13.4，不含出手）。
 * 用法：node tools/sim_grave.js [種子數=100]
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
