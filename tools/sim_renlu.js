/* 《山海錄》DEV-RENLU-W 世界人路驗算（SPEC-EVIL 第 17 節 E-2、E-3、E-8 的人數那一半；第 9.1 出單頻率）
 * 用法：node tools/sim_renlu.js [天數=240] [種子數=3]
 * 開瀏覽器跑真的世界（game.js、npc.js、renlu.js），玩家站在灰窯不動，每日 passTime(24)。三種情形：
 *   off   牙行一直關門（沒有世界人路；難民棚照新帳：補入 +2、安頓扣 camp）——對照組
 *   world 世界人路照跑，沒有人攔
 *   cut3  每三單攔下一單（押送那一夜人全救回；照攔截的勢頭 −3）
 * 回報：各鎮兩年的人口變化、各鎮被帶走與救回的人數、難民棚 camp、渡陰關 O／P 平均、九幽殿勢頭、九尾樓的人數、出單數。
 * E-3：一輪阻斷（打聽 0.5＋盯梢 3＋走路 1＋攔截 2＝6.5 小時）的實際收入，用實測的每單人數與親屬比例算。
 */
'use strict';
const { chromium } = require('playwright');
const { serve } = require('../tests/lib-serve.js');
const DAYS = +(process.argv[2] || 240), SEEDS = +(process.argv[3] || 3);
const r1 = (x) => Math.round(x * 10) / 10;

async function run(page, seed, mode) {
  await page.goto('about:blank');
  await page.goto(page._base + 'index.html?seed=' + seed + '&fresh=1&origin=drifter&fx=0&walk=0');
  await page.waitForSelector('[data-testid=town]');
  return page.evaluate(([days, mode]) => {
    const G = window.SHL, K = G._k, S = G.state, R = window.SHL_RENLU, N = window.SHL_NPC, T = N._t, D = window.SHL_DATA;
    G._debug.dyn(false);
    const TW = D.NPC.TOWNS, pop0 = {}, taken = {}, back = {}, seen = new Map();
    TW.forEach((t) => { pop0[t] = T.popCount(t); taken[t] = 0; back[t] = 0; });
    if (mode === 'off') R.X().shutUntil = 1e9;
    K.passTime(((22 * 60 - (S.t % 1440)) + 1440) % 1440 / 60); // 對到 22:00：每天量的時候，當天押送的那一單正在路上
    let camp = [], O = 0, P = 0, O0 = 0, pw = 0, k = 0, nPer = [], kin = 0, kinN = 0;
    for (let d = 0; d < days; d++) {
      S.food = 100; S.fat = 0; S.cold = 0; S.hp = G.maxHp(); S.dead = false; S.combat = null; S.event = null;
      K.passTime(24);
      R.X().orders.filter((o) => o.stage === 'move').forEach((o) => {
        o.pids.forEach((pid) => { if (!seen.has(pid)) { const p = T.people()[pid]; seen.set(pid, p.town); taken[p.town]++; kinN++; } });
        nPer.push(o.pids.length);
        if (mode === 'cut3' && (k++ % 3 === 2)) { const L = o.pids.slice(); R.cutDone(o, 'cut'); L.forEach((pid) => { back[seen.get(pid)]++; }); }
      });
      const t = S.world.towns.duyin; camp.push(S.world.refugee.camp); O += t.O; P += t.P; pw += R.power();
    }
    const pop1 = {}; TW.forEach((t) => (pop1[t] = T.popCount(t)));
    const qing = R.X().held.filter((h) => h.buyer === 'qinglou').length;
    return { pop0, pop1, taken, back, camp: [Math.min(...camp), camp.reduce((a, b) => a + b, 0) / days, Math.max(...camp)], O: O / days, P: P / days, power: pw / days,
      orders: R.X().seq, nAvg: nPer.length ? nPer.reduce((a, b) => a + b, 0) / nPer.length : 0, qing, settled: T.np().stat.settled, immig: T.np().stat.immig };
  }, [DAYS, mode]);
}

(async () => {
  const srv = await serve(); const browser = await chromium.launch(); const page = await browser.newPage();
  page._base = 'http://127.0.0.1:' + srv.address().port + '/';
  const seeds = Array.from({ length: SEEDS }, (_, i) => 20261130 + i * 7919);
  const agg = {};
  for (const mode of ['off', 'world', 'cut3']) {
    const rs = []; for (const s of seeds) rs.push(await run(page, s, mode));
    const avg = (f) => r1(rs.reduce((a, r) => a + f(r), 0) / rs.length);
    const TW = Object.keys(rs[0].pop0);
    agg[mode] = { rs, avg };
    console.log('\n== ' + mode + '（' + DAYS + ' 日 × ' + SEEDS + ' 種子，平均）==');
    console.log('鎮        人口 起→終   被帶走  救回');
    TW.forEach((t) => console.log(t.padEnd(8) + '  ' + avg((r) => r.pop0[t]) + ' → ' + avg((r) => r.pop1[t]) + '   ' + avg((r) => r.taken[t]) + '   ' + avg((r) => r.back[t])));
    console.log('出單 ' + avg((r) => r.orders) + ' 張（每 ' + r1(DAYS / Math.max(1, avg((r) => r.orders))) + ' 日一單）；每單 ' + avg((r) => r.nAvg) + ' 人；每日 ' + r1(avg((r) => TW.reduce((a, t) => a + r.taken[t], 0)) / DAYS * 10) / 10 + ' 人');
    console.log('難民棚 camp 最低/平均/最高 ' + avg((r) => r.camp[0]) + ' / ' + avg((r) => r.camp[1]) + ' / ' + avg((r) => r.camp[2]) + '；安頓累計 ' + avg((r) => r.settled) + '；外來 ' + avg((r) => r.immig));
    console.log('渡陰關 O 平均 ' + avg((r) => r.O) + '、P 平均 ' + avg((r) => r.P) + '；九幽殿勢頭平均 ' + avg((r) => r.power) + '；兩年後還在九尾樓的人 ' + avg((r) => r.qing));
  }
  const w = agg.world, off = agg.off;
  console.log('\n== E-2 對照（world − off）==');
  console.log('渡陰關 δO ' + r1(w.avg((r) => r.O) - off.avg((r) => r.O)) + '、δP ' + r1(w.avg((r) => r.P) - off.avg((r) => r.P)) + '；攔三分之一（cut3 − off）δO ' + r1(agg.cut3.avg((r) => r.O) - off.avg((r) => r.O)));
  // E-3：一輪阻斷 6.5 小時；救下 n 人 × 10 兩＋帳頁揭發 20 兩＋親屬謝禮（在世親屬比例 × 期望 0.7 × 10 兩＋0.3 × 一件家當約 2 兩）
  const n = w.avg((r) => r.nAvg), kinP = 0.6 + 0.4 * 0.1, gift = kinP * (0.7 * 10 + 0.3 * 2) * n;
  const pay = n * 10 + 20 + gift;
  console.log('\n== E-3 ==\n每單 ' + n + ' 人：一輪 ' + r1(pay) + ' 兩 / 6.5 小時 = ' + r1(pay / 6.5) + ' 兩/小時（規格手算 12.3；委託約 9）');
  console.log('九尾樓贖身：80 兩，拿回 破曉 10＋親屬 ' + r1(kinP * (0.7 * 10 + 0.3 * 2)) + ' → 每人虧 ' + r1(80 - 10 - kinP * (0.7 * 10 + 0.3 * 2)) + ' 兩（30 日後 120 兩：虧 ' + r1(120 - 10 - kinP * (0.7 * 10 + 0.3 * 2)) + '）');
  await browser.close(); srv.close();
})();
