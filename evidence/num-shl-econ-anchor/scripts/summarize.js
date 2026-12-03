#!/usr/bin/env node
/* 讀 run_anchor.js 的 JSON，輸出總表與拆解 CSV。
 * 用法：node summarize.js <原始 JSON 目錄> <csv 輸出目錄>
 * 定義（兩種都給，方便對 8-1 與 #60）：
 *   A（8-1 定義，audit_survive.js）：活過 30 天（有 spend30）的種子平均；第 30 天銀兩＝silverByDay[29]（第 30 天「開始」時）、中位取「silverByDay 長度 ≥30」者；日入8-1＝sell_* 合計 ÷30。
 *   B（#60 定義，sim/shop-econ/econ.js）：第 30 天結束＝silverByDay[30]、第 60 天結束＝silverByDay[60]；只取第 30（60）天前沒死的；日入＝全部 income30 ÷30（含 quest）；日淨＝(s30−60)/30 的中位。
 *   死亡數：deathDay ≤30／≤60。
 */
'use strict';
const fs = require('fs'), path = require('path');
const [RAW, CSV, PRE] = process.argv.slice(2); const pre = PRE && PRE !== '-' ? PRE + '_' : '';
const COMMITS = process.argv[5] ? process.argv[5].split(',') : ['c38fd24', '3048d48', '6b3a9a6'], STRATS = (process.argv[6] || 'town,wild,naive,xiong').split(','); // 第 3 參數：輸出檔名前綴；第 4：標籤清單；第 5：策略
const quant = (arr, q) => { if (!arr.length) return null; const s = arr.slice().sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(q * (s.length - 1) + 0.5))]; };
const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
const r2 = (x) => (x === null || x === undefined ? null : Math.round(x * 100) / 100);
const sum = (o, f) => Object.keys(o || {}).filter(f || (() => true)).reduce((a, k) => a + o[k], 0);
const toCsv = (rows) => { const ks = Object.keys(rows[0]); return ks.join(',') + '\n' + rows.map((r) => ks.map((k) => { const v = r[k]; const s = v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v); return /[,"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(',')).join('\n') + '\n'; };
const total = [], incomeRows = [], spendRows = [], gatherRows = [], perSeed = [];
for (const c of COMMITS) for (const st of STRATS) {
  const f = path.join(RAW, c + '_' + st + '.json'); if (!fs.existsSync(f)) { total.push({ commit: c, strat: st, missing: 1 }); continue; }
  const J = JSON.parse(fs.readFileSync(f)), R = J.rows;
  R.forEach((r) => perSeed.push({ commit: c, strat: st, seed: r.seed, dead: r.dead ? 1 : 0, deathDay: r.deathDay, cause: r.cause, error: r.error ? 1 : 0, s30start: r.silverByDay[29] ?? null, s30end: r.silverByDay[30] ?? null, s60end: r.silverByDay[60] ?? null, inc30: r.income30 ? sum(r.income30) : null, sell30: r.income30 ? sum(r.income30, (k) => k.indexOf('sell_') === 0) : null, spend30: r.spend30 ? sum(r.spend30) : null, gathers30: r.C.at30 ? sum(r.C.at30.gather) : null }));
  const A30 = R.filter((r) => r.spend30);
  const ok30 = R.filter((r) => r.silverByDay.length > 30 && !(r.dead && r.deathDay <= 30));
  const ok60 = R.filter((r) => r.silverByDay.length > 60 && !(r.dead && r.deathDay <= 60));
  const row = {
    commit: c, strat: st, seeds: R.length, errors: R.filter((r) => r.error).length,
    dead30: R.filter((r) => r.dead && r.deathDay <= 30).length, dead60: R.filter((r) => r.dead && r.deathDay <= 60).length,
    // A：8-1 定義
    A_n: A30.length, A_sell30: r2(mean(A30.map((r) => sum(r.income30, (k) => k.indexOf('sell_') === 0)))), A_quest30: r2(mean(A30.map((r) => r.income30.quest || 0))),
    A_dayIncSell: r2(mean(A30.map((r) => sum(r.income30, (k) => k.indexOf('sell_') === 0))) / 30),
    A_dayIncAll: r2(mean(A30.map((r) => sum(r.income30))) / 30),
    A_dayNetMean: r2(mean(A30.map((r) => sum(r.income30) - sum(r.spend30))) / 30),
    A_s30startMed: quant(R.filter((r) => r.silverByDay.length >= 30).map((r) => r.silverByDay[29]), 0.5),
    A_s60startMed: quant(R.filter((r) => r.silverByDay.length >= 60).map((r) => r.silverByDay[59]), 0.5),
    // B：#60 定義
    B_dayIncMean: r2(mean(ok30.filter((r) => r.income30).map((r) => sum(r.income30) / 30))),
    B_dayNetMed: r2(quant(ok30.map((r) => (r.silverByDay[30] - 60) / 30), 0.5)),
    B_dayNetMean: r2(mean(ok30.map((r) => (r.silverByDay[30] - 60) / 30))),
    B_s30endMed: quant(ok30.map((r) => r.silverByDay[30]), 0.5), B_s60endMed: quant(ok60.map((r) => r.silverByDay[60]), 0.5),
    gathers30: r2(mean(A30.filter((r) => r.C.at30).map((r) => sum(r.C.at30.gather)))),
    travelHours30: r2(mean(A30.filter((r) => r.C.at30).map((r) => r.C.at30.travelMin / 60))),
    innNights: r2(mean(R.map((r) => r.nights.inn))), broke: r2(mean(R.map((r) => r.broke))),
  };
  total.push(row);
  // 收入與花費結構（A 定義：活過 30 天的平均）
  const ik = {}, sk = {}; A30.forEach((r) => { Object.keys(r.income30).forEach((k) => (ik[k] = 1)); Object.keys(r.spend30).forEach((k) => (sk[k] = 1)); });
  Object.keys(ik).sort().forEach((k) => {
    const qty = mean(A30.filter((r) => r.C.at30).map((r) => r.C.at30.sellQty[k.replace('sell_', '')] || 0));
    const amt = mean(A30.map((r) => r.income30[k] || 0));
    incomeRows.push({ commit: c, strat: st, key: k, mean30: r2(amt), perDay: r2(amt / 30), qty30: k.indexOf('sell_') === 0 ? r2(qty) : '', unit: k.indexOf('sell_') === 0 && qty ? r2(amt / qty) : '' });
  });
  Object.keys(sk).sort().forEach((k) => { const amt = mean(A30.map((r) => r.spend30[k] || 0)); spendRows.push({ commit: c, strat: st, key: k, mean30: r2(amt), perDay: r2(amt / 30) }); });
  spendRows.push({ commit: c, strat: st, key: '(travel 過路費 / 行路扣錢，從 G.travel 前後銀兩差量)', mean30: r2(mean(A30.filter((r) => r.C.at30).map((r) => r.C.at30.travelSpend))), perDay: '' });
  // 採集：地點×種類 次數、拿到的物品
  const gk = {}, itk = {}; A30.forEach((r) => { if (!r.C.at30) return; Object.keys(r.C.at30.gatherLoc).forEach((k) => (gk[k] = 1)); Object.keys(r.C.at30.gotItem).forEach((k) => (itk[k] = 1)); });
  Object.keys(gk).sort().forEach((k) => gatherRows.push({ commit: c, strat: st, what: 'gather@' + k, mean30: r2(mean(A30.filter((r) => r.C.at30).map((r) => r.C.at30.gatherLoc[k] || 0))) }));
  Object.keys(itk).sort().forEach((k) => gatherRows.push({ commit: c, strat: st, what: 'got:' + k, mean30: r2(mean(A30.filter((r) => r.C.at30).map((r) => r.C.at30.gotItem[k] || 0))) }));
}
fs.mkdirSync(CSV, { recursive: true });
fs.writeFileSync(path.join(CSV, pre + 'summary.csv'), toCsv(total));
fs.writeFileSync(path.join(CSV, pre + 'income30.csv'), toCsv(incomeRows));
fs.writeFileSync(path.join(CSV, pre + 'spend30.csv'), toCsv(spendRows));
fs.writeFileSync(path.join(CSV, pre + 'gather30.csv'), toCsv(gatherRows));
fs.writeFileSync(path.join(CSV, pre + 'per_seed.csv'), toCsv(perSeed));
console.log(JSON.stringify(total, null, 0).replace(/\},\{/g, '},\n{'));
