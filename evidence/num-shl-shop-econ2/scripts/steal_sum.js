#!/usr/bin/env node
/* num-shl-shop-econ2 第 4 項（改自 #60 steal_sum.js；讀本目錄 csv、多算第 1 天成本與日淨）。原說明：num-shl-shop-econ 第 3 件：合併 steal.js 各規則的逐種子 CSV，輸出彙總表 steal_summary.csv
 * 用法：node sim/shop-econ/steal_sum.js [天數=30] */
'use strict';
const fs = require('fs'), path = require('path'), L = require('./lib');
const DAYS = +(process.argv[2] || 30), dir = L.CSV;
const rows = fs.readdirSync(dir).filter((f) => /^steal_per_seed_.*\.csv$/.test(f)).flatMap((f) => {
  const [h, ...ls] = fs.readFileSync(path.join(dir, f), 'utf8').trim().split('\n'), ks = h.split(',');
  return ls.map((l) => { const v = l.match(/("([^"]|"")*"|[^,]*)(,|$)/g).map((x) => x.replace(/,$/, '')); return Object.fromEntries(ks.map((k, i) => [k, isNaN(+v[i]) || v[i] === '' ? v[i] : +v[i]])); });
});
const groups = {};
rows.forEach((r) => { const k = [r.rule, r.tou, r.pick, r.filt].join('|'); (groups[k] = groups[k] || []).push(r); });
const sum = Object.entries(groups).map(([k, R]) => {
  const [rule, tou, pick, filt] = k.split('|'), m = (f) => L.r2(L.mean(R.map(f)));
  const att = R.reduce((a, r) => a + r.attempts, 0), det = R.reduce((a, r) => a + r.det, 0);
  const a1 = R.reduce((a, r) => a + r.day1Attempts, 0), d1 = R.reduce((a, r) => a + r.day1Det, 0);
  return { rule, tou: +tou, pick, filt, n: R.length, stealP: R[0].stealP, q: R[0].q,
    dGross: m((r) => r.gross / DAYS), dAttempts: m((r) => r.attempts / DAYS), detRate: L.r2(att ? det / att : 0), dDet: m((r) => r.det / DAYS),
    dBribe: m((r) => r.bribe / DAYS), dW: m((r) => r.w / DAYS), dCost: m((r) => (r.bribe + r.w) / DAYS), dNet: m((r) => r.net / DAYS),
    net30: m((r) => r.net), net30med: L.quant(R.map((r) => r.net), 0.5), net30cash: m((r) => r.gross - r.bribe),
    day1Gross: m((r) => r.day1Gross), day1Cost: m((r) => r.day1Cost), day1Net: m((r) => r.day1Net), day1Attempts: m((r) => r.day1Attempts), day1DetRate: L.r2(a1 ? d1 / a1 : 0), day1Det: m((r) => r.day1Det),
    dInforms: m((r) => r.informs / DAYS), xiongEndPct: L.r2((100 * R.filter((r) => r.karmaTier === 'xiong').length) / R.length), refusedSeedsPct: L.r2((100 * R.filter((r) => r.refused > 0).length) / R.length), arrests: R.reduce((a, r) => a + r.arrests, 0), watchDays: m((r) => r.watchDays) };
}).sort((a, b) => (a.rule + a.tou + a.pick + a.filt < b.rule + b.tou + b.pick + b.filt ? -1 : 1));
L.csv('steal_summary.csv', sum);
console.log(JSON.stringify(sum));
