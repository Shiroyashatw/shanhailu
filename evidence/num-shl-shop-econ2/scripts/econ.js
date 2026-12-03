#!/usr/bin/env node
/* num-shl-shop-econ2 第 5 項（改自 #60 sim/shop-econ/econ.js；策略、種子、採集建模完全相同；先載 lib.js＝掛 patch.js，tools/audit_lib 的 require 也會吃到覆寫）。原說明：num-shl-shop-econ 第 2 件：30／60 日經濟（仿數值抽查 1129 問題 8 的 8-1：tools/audit_agent.js 的四種策略原封不動跑）
 * 用法：node sim/shop-econ/econ.js [種子數=200] [天數=61]
 * 策略：town 住鎮／wild 露宿／naive 不規劃／xiong 兇名（audit_agent.js 的 dayTown／dayWild／dayNaive／dayXiongCare）。
 * 種子：tools/audit_lib.js seeds(N)（第 i 個＝(i×2654435761＋1129) mod 2^32），與既有抽查同一份清單。
 * 銀兩：silverByDay[d−1]＝第 d 天開始時的銀兩；第 30 天結束＝silverByDay[30]，第 60 天結束＝silverByDay[60]；起手 60 兩。
 * 日淨＝(第 30 天結束銀兩 − 60) ÷ 30（每個種子各算，取中位與平均；中途死亡的種子另列，不進日淨）。
 * 日入＝前 30 天的收入合計（rec.income30）÷ 30。
 * 採集追加（灰窯 8 個新採集點；main 6b3a9a6 尚無，照 mumi 11:42 交接建模）：每日清空 8 點並賣出，
 *   單價用 main 的 sellPrice 在 b＝1.0 時、灰窯收這件貨的店裡取最高者（止血草、粗鐵、樹皮），每日加到銀兩曲線上（不計時間成本、不計柴的省錢）。
 * 首次買得起：第一個「當天開始時銀兩 ≥ 架上價」的日子；架上價取 main 的 buyPrice（b＝1.0、常人；兇名在天星 ×1.25，藥鋪與鐵鋪不賣兇名）。
 */
'use strict';
const path = require('path');
const L = require('./lib');
const A = require(path.join(L.ROOT, 'tools/audit_lib'));
const P = require(path.join(L.ROOT, 'tools/audit_agent'));
const N = +(process.argv[2] || 200), DAYS = +(process.argv[3] || 61);
const STRATS = ['town', 'wild', 'naive', 'xiong'];
const START = 60;

// 採集一天的稅前收入（main sellPrice，b＝1.0）
function gatherValue() {
  const { W, G } = L.fresh(1129), S = G.state, D = W.SHL_DATA; S.t = 720; S.scene = 'town'; S.loc = 'huiyao';
  const best = (k) => ['hy_market', 'hy_apoth', 'hy_smith', 'hy_leather'].map((b) => { S.townTab = null; G.setTab(b); return S.townTab === b ? { b, p: G.sellPrice({ k, n: 1 }) } : { b, p: 0 }; }).reduce((a, x) => (x.p > a.p ? x : a));
  const items = [['herb_zx', 2, '藥叢 ×2：止血草 ×1／點'], ['ore_fe', 1, '石 ×1：粗鐵 ×1'], ['bark', 1, '老樹：樹皮 ×1']];
  const rows = items.map(([k, n, note]) => { const x = best(k); return { k, n, note, shop: x.b, unit: x.p, sub: x.p * n }; });
  return { rows, total: rows.reduce((a, r) => a + r.sub, 0) };
}
// 架上價（main buyPrice，b＝1.0）：常人與兇名
function shelf() {
  const out = {};
  [['normal', 0], ['xiong', -150]].forEach(([tier, k]) => {
    const { W, G } = L.fresh(1129), S = G.state; S.t = 720; S.scene = 'town'; S.loc = 'huiyao'; S.karma.k = k; S.karma.tier = tier;
    const p = (bid, kk) => { S.townTab = null; G.setTab(bid); if (S.townTab !== bid) return null; const row = G.shopRows().find((r) => (r.it.k === 'eq' ? r.it.eq.base : r.it.k) === kk); return row ? G.buyPrice(row) : null; };
    out[tier] = { stove: p('hy_apoth', 'stove'), spear: p('hy_smith', 'spear'), bag: p('hy_market', 'bag_trade') };
  });
  return out;
}

const GV = gatherValue(), SH = shelf();
const seeds = A.seeds(N);
const per = [], t0 = Date.now();
STRATS.forEach((st) => {
  seeds.forEach((sd) => {
    const p = new P.Player(sd, { xiong: st === 'xiong' });
    const r = p.run(st, DAYS);
    const sb = r.silverByDay, price = SH[st === 'xiong' ? 'xiong' : 'normal'];
    const at = (d) => (sb.length > d ? sb[d] : null); // 第 d 天結束
    const first = (v, add) => { if (v === null) return null; for (let i = 0; i < sb.length; i++) if (sb[i] + add * i >= v) return i + 1; return null; };
    const inc30 = r.income30 ? Object.values(r.income30).reduce((a, b) => a + b, 0) : null;
    per.push({
      strat: st, seed: sd, dead: r.dead ? 1 : 0, deathDay: r.deathDay, cause: r.cause, error: r.error ? 1 : 0,
      s30: at(30), s60: at(60), net30: at(30) === null ? null : (at(30) - START) / 30, inc30: inc30 === null ? null : inc30 / 30,
      s30g: at(30) === null ? null : at(30) + GV.total * 30, s60g: at(60) === null ? null : at(60) + GV.total * 60,
      net30g: at(30) === null ? null : (at(30) + GV.total * 30 - START) / 30,
      stove: first(price.stove, 0), spear: first(price.spear, 0), bag: first(price.bag, 0),
      stoveG: first(price.stove, GV.total), spearG: first(price.spear, GV.total), bagG: first(price.bag, GV.total),
    });
  });
  process.stderr.write(st + ' done ' + ((Date.now() - t0) / 1000).toFixed(0) + 's\n');
});
L.csv('econ_per_seed.csv', per);
const sum = STRATS.map((st) => {
  const R = per.filter((r) => r.strat === st), ok30 = R.filter((r) => r.s30 !== null && !(r.dead && r.deathDay <= 30)), ok60 = R.filter((r) => r.s60 !== null && !(r.dead && r.deathDay <= 60));
  const v = (arr, k) => arr.map((r) => r[k]).filter((x) => x !== null && x !== undefined);
  const day = (k) => { const a = v(R, k); return { n: a.length, never: R.length - a.length, p10: L.quant(a, 0.1), med: L.quant(a, 0.5), p90: L.quant(a, 0.9), in3to7: a.filter((d) => d >= 3 && d <= 7).length }; };
  return {
    strat: st, seeds: R.length, dead30: R.filter((r) => r.dead && r.deathDay <= 30).length, dead60: R.filter((r) => r.dead && r.deathDay <= 60).length, errors: R.filter((r) => r.error).length,
    net30med: L.r2(L.quant(v(ok30, 'net30'), 0.5)), net30mean: L.r2(L.mean(v(ok30, 'net30'))), inc30mean: L.r2(L.mean(v(ok30, 'inc30'))),
    net30gmed: L.r2(L.quant(v(ok30, 'net30g'), 0.5)), net30gmean: L.r2(L.mean(v(ok30, 'net30g'))),
    s30med: L.quant(v(ok30, 's30'), 0.5), s60med: L.quant(v(ok60, 's60'), 0.5), s30gmed: L.quant(v(ok30, 's30g'), 0.5), s60gmed: L.quant(v(ok60, 's60g'), 0.5),
    stove: day('stove'), spear: day('spear'), bag: day('bag'), stoveG: day('stoveG'), spearG: day('spearG'), bagG: day('bagG'),
  };
});
L.csv('econ_summary.csv', sum.map((s) => Object.fromEntries(Object.entries(s).map(([k, x]) => [k, typeof x === 'object' && x ? JSON.stringify(x) : x]))));
const OUT = { patch: L.PATCH, N, DAYS, seeds: 'tools/audit_lib.js seeds(' + N + ')', gather: GV, shelf: SH, sum, ms: Date.now() - t0 };
require('fs').writeFileSync(path.join(L.CSV, 'econ_result.json'), JSON.stringify(OUT, null, 1) + '\n');
console.log(JSON.stringify(OUT, null, 1));
