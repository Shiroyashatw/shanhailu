#!/usr/bin/env node
/* num-shl-steal-decay B 表彙總：讀 csv/steal_per_seed_k*.csv，依 (k, 規則, tou, 挑選, 篩選) 分組
 * 用法：node steal_sum.js [天數=30] [老實基準日淨=從 csv/econ_summary_base.csv 的 town netMed 讀]
 * 日淨＝(收贓值 − 實付賄賂 − 王法 W 增量)÷30（1 W 當 1 兩，同 econ2／#60）；中位＝200 種子的中位。另列只算現金（不扣 W）。 */
'use strict';
const fs = require('fs'), path = require('path'), L = require('./lib');
const DAYS = +(process.argv[2] || 30), dir = L.CSV;
const readCsv = (f) => { const [h, ...ls] = fs.readFileSync(path.join(dir, f), 'utf8').trim().split('\n'), ks = h.split(','); return ls.map((l) => { const v = l.match(/("([^"]|"")*"|[^,]*)(,|$)/g).map((x) => x.replace(/,$/, '').replace(/^"|"$/g, '')); return Object.fromEntries(ks.map((k, i) => [k, v[i] === '' || isNaN(+v[i]) ? v[i] : +v[i]])); }); };
let base = process.argv[3] ? +process.argv[3] : null;
if (base === null && fs.existsSync(path.join(dir, 'econ_summary_base.csv'))) base = readCsv('econ_summary_base.csv').find((r) => r.strat === 'town').netMed;
const rows = fs.readdirSync(dir).filter((f) => /^steal_per_seed_k.*\.csv$/.test(f)).flatMap(readCsv);
const groups = {};
rows.forEach((r) => { const k = [r.decay, r.rule, r.tou, r.pick, r.filt].join('|'); (groups[k] = groups[k] || []).push(r); });
const kNum = (k) => (k === 'main' ? -1 : +k);
const sum = Object.entries(groups).map(([key, R]) => {
  const [decay, rule, tou, pick, filt] = key.split('|'), m = (f) => L.r2(L.mean(R.map(f))), q = (f) => L.r2(L.quant(R.map(f), 0.5));
  const tierPct = (t) => L.r2((100 * R.filter((r) => r.tierEnd === t).length) / R.length);
  const o = { decay, rule, tou: +tou, pick, filt, n: R.length,
    dNetMed: q((r) => r.net / DAYS), dNetMean: m((r) => r.net / DAYS), dGrossMed: q((r) => r.gross / DAYS), dGrossMean: m((r) => r.gross / DAYS),
    dCostMean: m((r) => (r.bribe + r.w) / DAYS), dBribeMean: m((r) => r.bribe / DAYS), dWMean: m((r) => r.w / DAYS), dCashNetMed: q((r) => (r.gross - r.bribe) / DAYS),
    dAttempts: m((r) => r.attempts / DAYS), detRate: L.r2(R.reduce((a, r) => a + r.det, 0) / Math.max(1, R.reduce((a, r) => a + r.attempts, 0))),
    tier0: tierPct(0), tier1: tierPct(1), tier2: tierPct(2), tier3: tierPct(3), tier4: tierPct(4), wEndMed: q((r) => r.wEnd), t3daysMean: m((r) => r.t3days),
    refusedMean: m((r) => r.refused), refusedSeedsPct: L.r2((100 * R.filter((r) => r.refused > 0).length) / R.length), dInforms: m((r) => r.informs / DAYS),
    xiongPct: L.r2((100 * R.filter((r) => r.karmaTier === 'xiong').length) / R.length), karmaEndMed: q((r) => r.karmaEnd), arrests: R.reduce((a, r) => a + r.arrests, 0) };
  if (base) { o.base = base; o.ratioMed = L.r2(o.dNetMed / base); }
  return o;
}).sort((a, b) => kNum(a.decay) - kNum(b.decay) || a.tou - b.tou || (a.rule + a.pick + a.filt < b.rule + b.pick + b.filt ? -1 : 1));
L.csv('steal_summary.csv', sum);
console.log('base', base); sum.forEach((s) => console.log([s.decay, s.tou, s.dNetMed, s.dNetMean, s.dGrossMed, s.dCostMean, s.ratioMed, [s.tier0, s.tier1, s.tier2, s.tier3, s.tier4].join('/'), s.refusedMean, s.xiongPct, s.dInforms].join('\t')));
