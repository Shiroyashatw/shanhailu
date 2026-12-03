#!/usr/bin/env node
/* num-shl-steal-decay A 表：老實基準（住鎮／露宿／不規劃 × 200 種子 × 30 日）
 * 用法：node econ.js [種子數=200] [天數=31] [標籤=base]
 * 驅動：scripts/agent.js（tools/audit_agent.js 複本；策略層只加「野菜 ye_cai 拿去回春藥鋪賣」，環境變數 AGENT_SELL_ALL=1 再加 CRAFT2 其他草）。
 * 採集：策略本來就會採（town：野徑岔口→青霧藥林；wild：岔口→藥林→枯谷 等；naive：隨機一處），只用 main 現有的採集點與 spawn
 *   （含 craft_cook.js 的野菜 cs_yecai）。main 6b3a9a6 沒有「灰窯採集區」的點（灰窯是 town，D.WILDS 無 huiyao），所以不加 econ2 的 +12／日建模。
 * 背包：照 main（粗布小包 10 格）。遊戲碼先過 patch.js（預設 q6,stealC2；驅動不偷、不賣裝備，理論上無影響）。
 * 種子：tools/audit_lib.js seeds(N)（與 #60／#61／econ2 同一份）。
 * 每種子：日收＝前 30 日 income 合計÷30（賣貨＋委託）；日支＝前 30 日 spend 合計÷30（客棧、湯、乾餅、火折子、柴……）；
 *   日淨＝(第 30 天結束銀兩 − 60)÷30（＝silverByDay[30]，第 31 天開始時）。中位只算 30 日內沒死的種子。
 */
'use strict';
const path = require('path');
const L = require('./lib');
const P = require('./agent');
const A = require(path.join(L.ROOT, 'tools/audit_lib'));
const N = +(process.argv[2] || 200), DAYS = +(process.argv[3] || 31), TAG = process.argv[4] || 'base';
const STRATS = ['town', 'wild', 'naive'];
const START = 60;
const seeds = A.seeds(N);
const per = [], t0 = Date.now();
const sum = (o) => (o ? Object.values(o).reduce((a, b) => a + b, 0) : null);
STRATS.forEach((st) => {
  seeds.forEach((sd) => {
    const p = new P.Player(sd, {});
    const r = p.run(st, DAYS);
    const sb = r.silverByDay, s30 = sb.length > 30 ? sb[30] : null;
    const dead30 = r.dead && r.deathDay <= 30;
    const inc = r.income30 || null, sp = r.spend30 || null;
    per.push({ tag: TAG, strat: st, seed: sd, dead30: dead30 ? 1 : 0, deathDay: r.deathDay, cause: r.cause, error: r.error ? 1 : 0,
      s30, inc30: inc ? sum(inc) / 30 : null, exp30: sp ? sum(sp) / 30 : null, net30: s30 === null || dead30 ? null : (s30 - START) / 30,
      yecai: inc ? inc.sell_ye_cai || 0 : null, herb_zx: inc ? inc.sell_herb_zx || 0 : null, quest: inc ? inc.quest || 0 : null,
      inn: sp ? sp.inn || 0 : null, innNights: r.nights.inn, campNights: r.nights.campFire + r.nights.campNoFire, dropped: r.dropped || 0 });
  });
  process.stderr.write(TAG + ' ' + st + ' ' + ((Date.now() - t0) / 1000).toFixed(0) + 's\n');
});
L.csv('econ_per_seed_' + TAG + '.csv', per);
const v = (R, k) => R.map((r) => r[k]).filter((x) => x !== null && x !== undefined);
const out = STRATS.map((st) => {
  const R = per.filter((r) => r.strat === st), ok = R.filter((r) => !r.dead30 && r.s30 !== null);
  return { tag: TAG, strat: st, seeds: R.length, dead30: R.filter((r) => r.dead30).length, errors: R.filter((r) => r.error).length, alive30: ok.length,
    incMed: L.r2(L.quant(v(ok, 'inc30'), 0.5)), expMed: L.r2(L.quant(v(ok, 'exp30'), 0.5)), netMed: L.r2(L.quant(v(ok, 'net30'), 0.5)),
    incMean: L.r2(L.mean(v(ok, 'inc30'))), expMean: L.r2(L.mean(v(ok, 'exp30'))), netMean: L.r2(L.mean(v(ok, 'net30'))),
    s30Med: L.quant(v(ok, 's30'), 0.5), yecai30Mean: L.r2(L.mean(v(ok, 'yecai'))), herbzx30Mean: L.r2(L.mean(v(ok, 'herb_zx'))), quest30Mean: L.r2(L.mean(v(ok, 'quest'))) };
});
L.csv('econ_summary_' + TAG + '.csv', out);
console.log(JSON.stringify({ patch: L.PATCH, decay: L.DECAY, N, DAYS, sellAll: !!process.env.AGENT_SELL_ALL, out, ms: Date.now() - t0 }, null, 1));
