/* 《山海錄》地城生成與走法的驗算（SPEC-DUN 第 15 節第 7 項；DEV-DUN-a 第一版）
 * 用法：node tools/sim_dun.js [每種規模幾層=1000]
 * 用 tools/audit_lib.js 在 Node 裡載入遊戲（拿真的世界擲骰 wrnd），再載 js/dun_data.js、js/dun_gen.js 的真生成。
 * 量的是 DEV-DUN-a 量得到的：
 *   1. 連通（每一格都走得到入口）、主線長度分布、5 次重試仍太短的比例（AC-DUN-3）
 *   2. 房／道、死路、迴圈的多寡
 *   3. 走完一層要幾步、幾小時（視野固定 2、沒有怪、只走見過的路）：
 *      「直奔」＝一路往沒見過的地方找，看到下樓梯就直接走過去；「走遍」＝每一格都看過才走到下樓梯
 *      每步 5 分鐘、疲累 +0.25（DUN_STEP）；規格 5.4 的手算是「每層打通格數 ×1.3」
 * 房間內容、戰鬥數值都還沒進來（DEV-DUN-c、d），這裡不量收入與死亡率。
 * DEV-DUN-b 加第二段（第 15 節第 4 項：明雷的手感）：在 Node 裡跑真的 js/dun.js（怪物回合、感知、先手判定），
 *   戰鬥一律當打贏（只記開場是哪一種），量：被伏擊／你先手／一般開場的比例（照明 0／2／3、熄燈摸上去）、每層遭遇幾群、
 *   直奔樓梯時「能繞就繞」比「不繞」少碰幾成怪、一趟（七成清法）幾步幾小時。用法：node tools/sim_dun.js [層數] [明雷幾輪=400]
 * DEV-DUN-c 加第三段（房間內容與回程）：一層各種格子的實際數量、陷阱的觸發率與傷害、一趟的收入與時間對照 7.2 的手算、回程卷軸值不值得買。
 *   第二段的走法從這包起會碰上陷阱與事件（事件一律選「不碰」、不開箱），數字跟 DEV-DUN-b 交件時不同。
 * DEV-DUN-d：第三段的戰鬥收入改照掉落層級 D.DUN_LOOT 的期望值；陷阱傷害含摸黑的倍率。真打的收入、死亡率、藥錢、傳奇另見
 *   node tools/sim_dun.js d [每組趟數]（tools/sim_dun_d.js）。
 */
'use strict';
const path = require('path');
const A = require('./audit_lib');
const N = +(process.argv[2] || 1000);
const JS = path.join(__dirname, '../js');

const W = A.load();
require(path.join(JS, 'dun_data.js'));
const GEN = require(path.join(JS, 'dun_gen.js'));
const G = W.SHL, D = W.SHL_DATA;
const _e = console.error; console.error = () => {};
G.init({ seed: 1130, fresh: true, origin: 'drifter' });
console.error = _e;
// DEV-DUN-b：視野＝1＋照明值；這一段沒有怪，照提燈算（照明 2、視野 3）。DEV-DUN-a 當時固定 2
const wrnd = G._k.wrnd, VIEW = 1 + D.DUN_LIGHT.lantern.add, STP = D.DUN_STEP;
// DEV-DUN-d：node tools/sim_dun.js d [每組趟數]＝只跑真打的收入、死亡率與傳奇（tools/sim_dun_d.js）
if (process.argv[2] === 'd') { require('./sim_dun_d')({ G, D, GEN, path, JS, A }); process.exit(0); }

// 從 s 走到 t（只走見過的格），回傳步數與路徑
function walk(F, seen, s, t) {
  const d = GEN.bfs(F, t, (j) => seen[j]);
  if (d[s] < 0) return null;
  const path = []; let k = s;
  while (k !== t) { k = GEN.adj(F, k).find((j) => d[j] === d[k] - 1 && seen[j]); path.push(k); }
  return path;
}
// 探一層：all＝走遍再下樓；否則看到下樓梯就去
function explore(F, all) {
  const n = F.w * F.h, seen = new Array(n).fill(false);
  const look = (k) => GEN.bfs(F, k, null, VIEW).forEach((v, j) => { if (v >= 0) seen[j] = true; });
  const down = F.down[1] * F.w + F.down[0];
  let k = F.up[1] * F.w + F.up[0], steps = 0;
  look(k);
  for (let guard = 0; guard < 500; guard++) {
    const open = F.cell.split('').map((c, j) => c !== '0' && !seen[j]);
    if (seen[down] && (!all || !open.some(Boolean))) break;
    // 下一個目標：最近的「見過、還有沒見過的接通鄰格」的格
    const d = GEN.bfs(F, k, (j) => seen[j]);
    let best = -1;
    d.forEach((v, j) => { if (v >= 0 && GEN.adj(F, j).some((x) => !seen[x]) && (best < 0 || v < d[best])) best = j; });
    if (best < 0) break;
    if (best === k) { const nx = GEN.adj(F, k).find((x) => !seen[x]); steps++; k = nx; look(k); continue; }
    for (const x of walk(F, seen, k, best)) { steps++; k = x; look(k); }
  }
  const p = walk(F, seen, k, down); steps += p ? p.length : 0;
  return steps;
}
const q = (a, p) => { const b = a.slice().sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(p * (b.length - 1) + 0.5))]; };
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const r1 = (x) => Math.round(x * 10) / 10;

console.log('SPEC-DUN 生成驗算（DEV-DUN-a）：每種規模 ' + N + ' 層，世界擲骰 wrnd(\'dun:sim:<規模>\', 層號, i)；視野 ' + VIEW + '；一步 ' + STP.min + ' 分鐘、疲累 +' + STP.fat);
['s', 'm', 'l'].forEach((sz) => {
  const z = D.DUN_SIZE[sz], o = { w: z.grid[0], h: z.grid[1], open: z.open, loop: z.loop, minMain: z.minMain, pool: [['corpse']], nMon: 0, boss: null, next: false };
  let bad = 0, short = 0, retried = 0;
  const main = [], rooms = [], deadEnds = [], loops = [], rush = [], full = [], openN = [];
  for (let s = 0; s < N; s++) {
    const F = GEN.gen(o, (i) => wrnd('dun:sim:' + sz, s, i));
    const up = F.up[1] * F.w + F.up[0], d = GEN.bfs(F, up), cells = F.cell.split('');
    if (cells.some((c, k) => c !== '0' && d[k] < 0)) bad++;
    if (F.short) short++;
    if (F.tries) retried++;
    main.push(F.mainLen);
    const open = cells.filter((c) => c !== '0').length; openN.push(open);
    rooms.push(cells.filter((c) => c === '2').length);
    deadEnds.push(cells.filter((c, k) => c !== '0' && GEN.adj(F, k).length === 1).length);
    const links = cells.reduce((a, c, k) => a + ((F.link[k] & 1) ? 1 : 0) + ((F.link[k] & 2) ? 1 : 0), 0);
    loops.push(links - (open - 1));
    rush.push(explore(F, false)); full.push(explore(F, true));
  }
  const hist = {}; main.forEach((m) => (hist[m] = (hist[m] || 0) + 1));
  console.log('\n== ' + D.DUN_STR.size[sz] + ' ' + z.grid.join('×') + '（打通 ' + openN[0] + ' 格、主線至少 ' + z.minMain + ' 步）==');
  console.log('連通：走不到入口的層 ' + bad + '/' + N + '；有重試 ' + retried + '；5 次重試後仍太短 ' + short + '（' + r1((short / N) * 100) + '%）');
  console.log('主線步數：平均 ' + r1(mean(main)) + '、中位 ' + q(main, 0.5) + '、10%–90% ' + q(main, 0.1) + '–' + q(main, 0.9) + '、最長 ' + Math.max.apply(null, main) + '；分布 ' + Object.keys(hist).map((k) => k + ':' + hist[k]).join(' '));
  console.log('房 平均 ' + r1(mean(rooms)) + ' 間（規格約 ' + { s: 6, m: 9, l: 13 }[sz] + '）、死路 ' + r1(mean(deadEnds)) + '、迴圈 ' + r1(mean(loops)));
  [['直奔樓梯', rush], ['走遍再下樓', full]].forEach(([nm, a]) => {
    const m = mean(a);
    console.log(nm + '：平均 ' + r1(m) + ' 步（中位 ' + q(a, 0.5) + '、90% ' + q(a, 0.9) + '）＝ ' + r1((m * STP.min) / 60) + ' 小時、疲累 +' + r1(m * STP.fat) + '；對照手算 打通格數×1.3＝' + r1(openN[0] * 1.3) + ' 步');
  });
});

// ================= 第二段：明雷與照明（DEV-DUN-b） =================
require(path.join(JS, 'dun.js'));
require(path.join(JS, 'dun_events.js')); // DEV-DUN-c：事件的處理器
const DUN = W.SHL_DUN, K = G._k, S = () => K.S, RUNS = +(process.argv[3] || 400);
// 試算用：環境變數 SENSE＝基本感知、BEAST＝野獸加幾（規格 3、1）；不設就照 D.DUN_MON
if (process.env.SENSE) D.DUN_MON.sense = +process.env.SENSE;
if (process.env.BEAST) D.DUN_MON.beastAdd = +process.env.BEAST;
if (process.env.DARK) D.DUN_MON.darkSub = +process.env.DARK; // 試算：熄燈時還沒盯上你的怪再減幾格（DEV-DUN-c）
if (process.env.DARKB) D.DUN_MON.darkBeast = +process.env.DARKB;
if (process.env.REACT) D.DUN_MON.react = +process.env.REACT; // 試算：剛發現你之後幾步不動
let fights = [];
const PROF0 = Object.assign({}, S().prof.tanyou), ATTR0 = Object.assign({}, S().attr);
K.startCombat = (ids, ctx) => { ctx.ids = ids.slice(); fights.push(ctx); K.S.combat = { ctx }; }; // 戰鬥不打：記下開場，當作打贏
const settle = () => { const c = K.S.combat; if (!c) return; K.S.combat = null; DUN.combatEnd(c.ctx, 'win'); };
const refresh = () => { const s = S(); s.hp = G.maxHp(); s.food = 90; s.fat = 0; s.cold = 0; s.dead = null; s.event = null; };
// 臨時的中型、大型（池子用古窯的）
['m', 'l'].forEach((sz) => {
  D.DUNGEONS['sim_' + sz] = Object.assign({}, D.DUNGEONS.guyao, { size: sz, floorNames: null });
  D.NODES['sim_' + sz] = Object.assign({}, D.NODES.guyao, { name: '模擬' + sz });
});
// 照明：0 摸黑、2 提燈、3 提燈＋火把（火把燒完就再點）
function gear(lv) {
  const s = S(); s.pack = s.pack.map(() => null);
  if (lv >= 2) { K.addItem({ k: 'lantern', n: 1 }); K.addItem({ k: 'veg_oil', n: 5 }); }
  if (lv >= 3) { K.addItem({ k: 'wood', n: 10 }); K.addItem({ k: 'tinder', n: 5 }); }
}
function lightUp(lv) { const r = DUN.cur(); if (lv >= 2 && !DUN.lightOf(r)) DUN.light(); if (lv >= 3 && !r.light.torch && DUN.torchOk()) DUN.torch(); }
// 能繞就繞：不走進、也不貼著看得到、還沒發現你的怪群（已經在追你的繞也沒用，照走）
const visMon = (F, r, j) => DUN.visibleMons(F, r.at).some((m) => !DUN.aware(m) && (DUN.idx(F, m.x, m.y) === j || GEN.adj(F, j).includes(DUN.idx(F, m.x, m.y))));
// 下一步：沿見過的格往 t 走；avoid＝不經過看得到的怪群
function nextTo(F, r, t, avoid) {
  const here = DUN.idx(F, r.at.x, r.at.y);
  const trapped = (j) => { const x = DUN.trapAt(F, j); return x && x.found; }; // 察覺了的陷阱能繞就繞（DEV-DUN-c）
  let d = GEN.bfs(F, t, (j) => F.seen[j] === '1' && (j === here || j === t || ((!avoid || !visMon(F, r, j)) && !trapped(j))));
  if (d[here] <= 0) d = GEN.bfs(F, t, (j) => F.seen[j] === '1' && (j === here || j === t || !avoid || !visMon(F, r, j)));
  if (d[here] <= 0) return -1;
  return GEN.adj(F, here).find((j) => d[j] === d[here] - 1);
}
// 跑一趟：pol＝'seven'（七成清法：走到七成的格、碰上的都打，最後一層打王）、'rush'（直奔樓梯）；avoid 能繞就繞；sneak 熄燈、看到沒發現你的就摸上去
function trip(id, day, lv, pol, avoid, sneak, loot) {
  // 每趟從同一個人開始（不然探幽、靈覺會越跑越高）
  const s = S(); Object.assign(s.prof.tanyou, PROF0); Object.assign(s.attr, ATTR0); s.dun = {}; s.t = day * 1440 + 8 * 60; s.loc = id; s.scene = 'dungeon'; refresh(); gear(lv);
  DUN.enter(id); DUN.start(); fights = [];
  const n = DUN.total(id), out = { steps: 0, t0: s.t, floors: 0, back: [] };
  for (let f = 0; f < Math.min(n, D.DUN_SIZE[D.DUNGEONS[id].size].core); f++) {
    let guard = 0, waited = 0;
    for (;;) {
      if (guard++ > 400) break;
      settle(); interact(loot, out); refresh(); settle(); lightUp(lv);
      const r = DUN.cur(); if (!r) break;
      const F = r.floors[r.at.f], here = DUN.idx(F, r.at.x, r.at.y);
      const open = F.cell.split('').filter((c) => c !== '0').length, seenN = F.seen.split('').filter((c, k) => c === '1' && F.cell[k] !== '0').length;
      const goal = F.down || F.boss, gk = goal && DUN.idx(F, goal[0], goal[1]), gSeen = goal && F.seen[gk] === '1';
      let t = -1;
      // 熄燈摸上去：看得到、沒發現你的怪群就走過去
      if (sneak) { const m = DUN.visibleMons(F, r.at).find((x) => !x.boss && !DUN.aware(x)); if (m) t = DUN.idx(F, m.x, m.y); }
      // DEV-DUN-c 拿東西：先去看得到、還沒開的箱子與還沒碰過的事件
      if (t < 0 && loot) { const d = GEN.bfs(F, here, (j) => F.seen[j] === '1'); let b = -1; F.rooms.forEach((q) => { const k = DUN.idx(F, q.x, q.y); if (!q.done && (q.k === 'chest' || (q.k === 'event' && !q.met)) && d[k] > 0 && (b < 0 || d[k] < d[b])) b = k; }); if (b >= 0) t = b; }
      if (t < 0 && gSeen && (pol === 'rush' || seenN >= open * 0.7)) {
        if (here === gk) { if (F.down && r.at.f + 1 < n && DUN.canDown(r, id)) { DUN.down(); out.steps += STP.stairs; out.floors++; break; } out.floors++; break; }
        t = gk;
      }
      if (t < 0) { // 最近的邊界格（見過、有沒見過的接通鄰格）
        const d = GEN.bfs(F, here, (j) => F.seen[j] === '1' && (!avoid || !visMon(F, r, j)));
        let best = -1; d.forEach((v, j) => { if (v >= 0 && GEN.adj(F, j).some((x) => F.seen[x] !== '1') && (best < 0 || v < d[best])) best = j; });
        if (best === here) { const nx = GEN.adj(F, here).find((x) => F.seen[x] !== '1'); DUN.go(nx % F.w, (nx / F.w) | 0); out.steps++; continue; }
        t = best >= 0 ? best : gSeen ? gk : -1;
      }
      if (t < 0) { DUN.wait(); out.steps++; continue; }
      let nx = nextTo(F, r, t, avoid);
      if (nx < 0 && avoid && waited < 3 && !F.mons.some(DUN.aware)) { waited++; DUN.wait(); out.steps++; continue; } // 被擋：等一步讓巡邏的走開
      if (nx < 0) nx = nextTo(F, r, t, false);
      if (nx < 0 || nx === undefined) { DUN.wait(); out.steps++; continue; }
      const tr = DUN.trapAt(F, nx); if (tr && tr.found && DUN.trapNear(r)) { DUN.disarm(); out.steps += STP.disarm; continue; } // 察覺了又非過不可：先拆（DEV-DUN-c）
      waited = 0; DUN.go(nx % F.w, (nx / F.w) | 0); out.steps++;
      if (pol === 'seven' && F.boss && here !== gk && DUN.idx(F, r.at.x, r.at.y) === gk) { settle(); out.floors++; break; }
    }
    settle();
    if (!DUN.cur() || DUN.cur().at.f !== f + 1) break;
  }
  out.h = (s.t - out.t0) / 60; out.fights = fights.filter((c) => !c.boss); out.all = fights.slice();
  const r = DUN.cur(); if (r) { out.rec = r; r.at = null; } else out.rec = S().dun[id];
  return out;
}
// DEV-DUN-c：事件與寶箱。事件一律選第一個能選的選項（loot）或最後一個（不碰）；loot 時站在沒開的箱子上就開（撬到開或被打斷為止）
function interact(loot, out) {
  const s = S();
  if (s.event && s.event.ext === 'dun') {
    const ops = s.event.dyn.opts.filter((o) => !o.off); if (ops.length && !s.event.result) G.eventChoose((loot ? ops[0] : ops[ops.length - 1]).k);
    if (s.event && s.event.result) G.eventDone(); else if (s.event) { s.event = null; s.scene = 'dungeon'; }
  }
  const r = DUN.cur(); if (!loot || !r || s.combat) return;
  const F = r.floors[r.at.f], rm = DUN.roomAt(F, DUN.idx(F, r.at.x, r.at.y));
  if (rm && rm.k === 'chest' && !rm.done) {
    // 開箱前記下：離最近的樓梯幾步（回程卷軸省下多少路）
    if (out) { const d = GEN.bfs(F, DUN.idx(F, r.at.x, r.at.y)); const st = ['up', 'down'].filter((k) => F[k]).map((k) => d[DUN.idx(F, F[k][0], F[k][1])]).filter((v) => v >= 0); out.back.push([Math.min.apply(null, st.length ? st : [0]), r.at.f]); }
    for (let i = 0; i < 6 && !rm.done && DUN.cur() && !s.combat; i++) { refresh(); DUN.chest(); }
  }
}
const pc = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : 0) + '%';
console.log('\n== 明雷與照明（DEV-DUN-b，第 15 節第 4 項）：亂葬古窯（小型、2 層、每層 2 群），每種 ' + RUNS + ' 趟，戰鬥一律當打贏；基本感知 ' + D.DUN_MON.sense + '、野獸 +' + D.DUN_MON.beastAdd + '；熄燈時沒盯上你的再 −' + D.DUN_MON.darkSub + '（野獸 −' + D.DUN_MON.darkBeast + '，最低 ' + D.DUN_MON.darkMin + '）、看得見的怪剛發現你 ' + D.DUN_MON.react + ' 步不動 ==');
const rows = [['照明 0（摸黑）', 0, false], ['照明 2（提燈）', 2, false], ['照明 3（提燈＋火把）', 3, false], ['熄燈摸上去', 0, true]];
rows.forEach(([nm, lv, sneak]) => {
  let n = 0, amb = 0, stun = 0, norm = 0, steps = 0, h = 0, fl = 0; const by = { b: [0, 0], o: [0, 0] }; // 先手：含野獸的群／其他（一般怪）
  for (let i = 0; i < RUNS; i++) {
    const o = trip('guyao', 100 + i, lv, 'seven', false, sneak);
    o.fights.forEach((c) => { n++; if (c.open === 'ambush') amb++; else if (c.open === 'stun') stun++; else norm++; const k = c.ids.some((e) => D.ENEMIES[e].beast) ? 'b' : 'o'; by[k][1]++; if (c.open === 'stun') by[k][0]++; });
    steps += o.steps; h += o.h; fl += o.floors;
  }
  console.log(nm + '：遭遇 ' + r1(n / RUNS) + ' 群／趟（' + r1(n / Math.max(1, fl)) + '／層）；被伏擊 ' + pc(amb, n) + '、你先手 ' + pc(stun, n) + '、一般開場 ' + pc(norm, n)
    + '（一般怪 ' + pc(by.o[0], by.o[1]) + '、含野獸的群 ' + pc(by.b[0], by.b[1]) + '）；一趟 ' + r1(steps / RUNS) + ' 步、' + r1(h / RUNS) + ' 小時（含上下樓）');
});
// 繞路：直奔樓梯，能繞就繞 vs 不繞（照明 0、2）；另記這幾層一共放了幾群
[0, 2].forEach((lv) => ['guyao', 'sim_m', 'sim_l'].forEach((id) => {
  let a = 0, b = 0, st = 0, sb = 0; const sz = D.DUNGEONS[id].size, runs = Math.round(RUNS / 2), z = D.DUN_SIZE[sz], put = z.core * D.DUN_COUNT[sz].mon;
  for (let i = 0; i < runs; i++) { const day = 100 + i * 30; const x = trip(id, day, lv, 'rush', true, false), y = trip(id, day, lv, 'rush', false, false); a += x.fights.length; b += y.fights.length; st += x.steps; sb += y.steps; }
  console.log('繞路（' + D.DUN_STR.size[sz] + '核心 ' + z.core + ' 層共 ' + put + ' 群、直奔樓梯、照明 ' + lv + '，' + runs + ' 趟）：不繞碰上 ' + r1(b / runs) + ' 群、能繞就繞 ' + r1(a / runs) + ' 群 → 少碰 ' + pc(b - a, b) + '；步數 ' + r1(sb / runs) + ' → ' + r1(st / runs));
}));
// 一趟的時間：七成清法、照明 2；中型、大型只走核心層（王層打王）
['guyao', 'sim_m', 'sim_l'].forEach((id) => {
  let st = 0, h = 0, n = 0; const runs = Math.round(RUNS / 2);
  for (let i = 0; i < runs; i++) { const o = trip(id, 100 + i * 30, 2, 'seven', false, false); st += o.steps; h += o.h; n += o.fights.length; }
  const z = D.DUN_SIZE[D.DUNGEONS[id].size];
  console.log('一趟（' + D.DUN_STR.size[D.DUNGEONS[id].size] + '核心 ' + z.core + ' 層、七成清法、照明 2）：' + r1(st / runs) + ' 步、走路 ' + r1(h / runs) + ' 小時、遭遇 ' + r1(n / runs) + ' 群（不含王；沒算做事的時間）');
});

// ================= 第三段：房間內容與回程（DEV-DUN-c） =================
// 1. 一層各種格子的實際數量（真生成 DUN.genOpts，每種規模 min(層數, 1000) 輪 × 核心層）
// 2. 陷阱：七成清法＋拿東西（loot：先去看得到的箱子、事件，開箱撬到開為止；察覺了的陷阱能繞就繞），每趟碰上幾個、觸發幾個、傷多少
// 3. 一趟亂葬古窯的收入與時間，對照規格 7.2 的手算（149 兩、裡面 5.4 小時、加灰窯來回 8 小時＝13.4 小時、11.1 兩/時）
//    收入：一般怪群 銀 10＋六成一件（古窯表）；菁英 銀 20＋必掉一件（王的表）；王 銀 25＋一件（王的表）；箱子照生成存的內容；事件的銀照實；
//    裝備照 SPEC-GRAVE 13.1 的淨值（凡 15.47、良 20.76、稀 28.23）；材料照灰窯收價。戰鬥一律當打贏、生命每步補滿（不算死亡與藥錢）
// 4. 回程卷軸值不值：開每個箱子的當下離最近的樓梯幾步。走回去＋樓梯撤出（0.5 小時×層）對比讀卷軸 10 分鐘，省下的時間照 H＝18 兩/時折算
console.log('\n== 房間內容與回程（DEV-DUN-c）==');
const r2 = (x) => Math.round(x * 100) / 100;
const EQV = { white: 15.47, blue: 20.76, rare: 28.23, legend: 52.56 }, H = 18;
const eqAvg = (w) => { let t = 0, v = 0; Object.keys(w).forEach((k) => { t += w[k]; v += w[k] * EQV[k]; }); return v / t; };
const MATV = { meteor: 60, gu_page: 10 }; // 灰窯沒收的：隕鐵照規格 7.2 的 60 兩、古方殘頁照藥鋪 10 兩
const matV = (m) => (m ? (D.PRICES.huiyao[m[0]] || MATV[m[0]] || 0) * m[1] : 0);
// DEV-DUN-d：一場的期望收入照 D.DUN_LOOT（銀取中值、裝備照品級權重、菁英的極稀有材料照機率）
const midS = (a) => (a[0] + a[1]) / 2;
function expFight(id, c) {
  const L = D.DUN_LOOT, g = D.DUNGEONS[id], dp = DUN.deepOf(id, c.floor);
  if (c.boss) { const B = L.boss[(dp && L.deepOf[g.size]) || L.bossOf[g.size]]; return midS(B.silver) + eqAvg(B.eq) + (B.extra || []).reduce((a, m) => a + matV(m), 0) + (!dp && g.boss.extra ? matV(g.boss.extra) : 0); }
  const k = DUN.tierKey(id, c.floor), T = L[k];
  if (c.elite) { const U = L[DUN.upKey(id, k)]; return 2 * midS(T.silver) + eqAvg(DUN.eqW(U.eq, dp)) + U.rare.reduce((a, x) => a + x[2] * matV(x), 0); }
  return midS(T.silver) + L.monEq * eqAvg(DUN.eqW(T.eq, dp));
}
['guyao', 'sim_m', 'sim_l'].forEach((id) => {
  const sz = D.DUNGEONS[id].size, z = D.DUN_SIZE[sz], C = D.DUN_COUNT[sz], runs = Math.min(N, 1000);
  const acc = { chest: 0, event: 0, gather: 0, trap: 0, rest: 0, elite: 0, mon: 0, rooms: 0, used: 0, top: 0, lock: 0 }; let fl = 0;
  for (let sd = 0; sd < runs; sd++) for (let f = 0; f < z.core; f++) {
    const F = GEN.gen(DUN.genOpts(id, f), (i) => wrnd('dun:simc:' + id + ':' + f, sd, i)); fl++;
    ['chest', 'event', 'gather'].forEach((k) => (acc[k] += F.rooms.filter((q) => q.k === k).length));
    acc.trap += F.traps.length; acc.rest += F.rest ? 1 : 0; acc.elite += F.mons.filter((m) => m.elite).length; acc.mon += F.mons.filter((m) => !m.boss).length;
    acc.top += F.rooms.filter((q) => q.k === 'chest' && q.d.top).length; acc.lock += F.rooms.filter((q) => q.k === 'chest' && q.d.lock).length;
    acc.rooms += F.cell.split('').filter((c) => c === '2').length; acc.used += F.rooms.length + (F.rest ? 1 : 0) + 2;
  }
  const a = (k) => r1(acc[k] / fl);
  console.log(D.DUN_STR.size[sz] + '（' + runs + ' 輪×' + z.core + ' 層）每層：怪群 ' + a('mon') + '（規格 ' + C.mon + '）、菁英 ' + a('elite') + '（第 2 層起 ' + C.elite + '）、箱 ' + a('chest') + '（' + C.chest + '；上鎖 ' + pc(acc.lock, acc.chest) + '、最遠死路用高一級表 ' + pc(acc.top, fl) + '）、事件 ' + a('event') + '（' + C.event + '）、採集 ' + a('gather') + '（' + C.gather + '）、陷阱 ' + a('trap') + '（' + C.trap + '）、休息房 ' + a('rest')
    + '；房 ' + a('rooms') + ' 間，有東西的 ' + a('used') + ' 間（含兩端樓梯／王房），空房 ' + r1((acc.rooms - acc.used) / fl));
});
[['guyao', 0], ['guyao', 2], ['sim_m', 2], ['sim_l', 2]].forEach(([id, lv]) => {
  const sz = D.DUNGEONS[id].size, runs = Math.round(RUNS / 2);
  let met = 0, found = 0, hit = 0, hitFound = 0, hp = 0, fat = 0, sick = 0, h = 0, fights = 0, elite = 0, boss = 0, chests = 0, chestV = 0, evSilver = 0, evN = 0, fightV = 0, back = [], floors = 0;
  for (let i = 0; i < runs; i++) {
    const o = trip(id, 300 + i * 30, lv, 'seven', false, false, true), r = o.rec;
    h += o.h; floors += r.floors.length;
    o.all.forEach((c) => { if (c.boss) boss++; else if (c.elite) elite++; else fights++; fightV += expFight(id, c); });
    let cs = 0;
    r.floors.forEach((F) => {
      F.traps.forEach((t) => { if (t.rolled || t.done) met++; if (t.found) found++; if (t.done) { hit++; if (t.found) hitFound++; const T = D.DUN_TRAPS[t.k]; const hm = lv ? 1 : D.DUN_TRAP.darkHurt; hp += Math.round(((T.hpPct ? Math.round(G.maxHp() * T.hpPct) : 0) + (T.hp || 0)) * hm); fat += Math.round((T.fat || 0) * hm); if (T.sick) sick += T.sick[1]; } });
      evN += F.rooms.filter((q) => q.k === 'event' && q.done).length;
      F.rooms.filter((q) => q.k === 'chest' && q.done).forEach((q) => { chests++; cs += q.d.silver; chestV += q.d.silver + (q.d.eq ? EQV[q.d.eq] : matV(q.d.mat)) + (q.d.rare || []).reduce((a, m) => a + matV(m), 0); });
    });
    evSilver += Math.max(0, (r.run ? r.run.silver : 0) - cs);
    back = back.concat(o.back);
  }
  const per = (x) => r1(x / runs), inc = (fightV + chestV + evSilver) / runs, hh = h / runs;
  console.log('\n' + D.DUN_STR.size[sz] + '核心、七成清法＋拿東西、照明 ' + lv + '（' + runs + ' 趟、每趟 ' + r1(floors / runs) + ' 層）：');
  console.log('  陷阱：每趟碰上（進到 2 步內）' + per(met) + ' 個、察覺 ' + per(found) + '（' + pc(found, met) + '）、觸發 ' + per(hit) + '（' + pc(hit, met) + '；其中察覺了、拆失敗或非走不可 ' + per(hitFound) + '）；每趟傷 生命 ' + per(hp) + '、疲累 +' + per(fat) + '、生病擲骰的機率和 ' + r2(sick / runs));
  console.log('  遭遇：一般 ' + per(fights) + ' 群、菁英 ' + per(elite) + '、王 ' + per(boss) + '；開箱 ' + per(chests) + ' 個、了結事件 ' + per(evN) + ' 件');
  console.log('  收入：戰鬥 ' + per(fightV) + ' 兩、箱子 ' + per(chestV) + ' 兩、事件的銀 ' + per(evSilver) + ' 兩，合計 ' + r1(inc) + ' 兩；裡面 ' + r1(hh) + ' 小時（走路與開箱、事件；不含採集）');
  if (id === 'guyao') console.log('  對照手算 7.2：149 兩、裡面 5.4 小時；加灰窯來回 8 小時＝' + r1(hh + 8) + ' 小時 → ' + r1(inc / (hh + 8)) + ' 兩/時（' + r2(inc / (hh + 8) / H) + 'H；手算 11.1、0.62H）');
  if (back.length) {
    const st = back.map((x) => x[0]), sv = back.map((x) => (x[0] * STP.min) / 60 + STP.outH * (x[1] + 1) - (STP.scroll * STP.min) / 60), save = mean(sv);
    console.log('  回程卷軸：開箱時離最近的樓梯平均 ' + r1(mean(st)) + ' 步（中位 ' + q(st, 0.5) + '、90% ' + q(st, 0.9) + '）；走回去＋樓梯撤出 對比 讀卷軸 10 分鐘，平均省 ' + r1(save) + ' 小時＝' + r1(save * H) + ' 兩（90% 的情況 ≤' + r1(q(sv, 0.9) * H) + ' 兩；卷軸 60 兩）');
  }
});
