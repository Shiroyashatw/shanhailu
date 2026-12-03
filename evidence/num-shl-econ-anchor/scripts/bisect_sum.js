#!/usr/bin/env node
/* 二分對照的摘要：住鎮前 N 種子、前 30 天。用法：node bisect_sum.js <檔案...>（檔名開頭＝提交） */
'use strict';
const fs = require('fs'), path = require('path');
const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
const sum = (o, f) => Object.keys(o || {}).filter(f || (() => true)).reduce((a, k) => a + o[k], 0);
const r = (x) => Math.round(x * 100) / 100;
console.log('commit,n,errors,dayIncAll,daySell,herb_zx_qty,herb_zx_unit,vine_du_qty,vine_du_unit,quest30,gathers30,gather_chakou,gather_qingwu,travelH30,s30start_mean,inn30,soup30');
for (const f of process.argv.slice(2)) {
  const J = JSON.parse(fs.readFileSync(f)), R = J.rows.filter((x) => x.spend30 && x.C.at30);
  const C = (fn) => r(mean(R.map(fn)));
  const q = (k) => C((x) => x.C.at30.sellQty[k] || 0), a = (k) => mean(R.map((x) => x.C.at30.sellAmt[k] || 0));
  console.log([path.basename(f).split('_')[0], R.length, J.rows.filter((x) => x.error).length, C((x) => sum(x.income30) / 30), C((x) => sum(x.income30, (k) => k.startsWith('sell_')) / 30),
    q('herb_zx'), r(a('herb_zx') / (q('herb_zx') || 1)), q('vine_du'), r(a('vine_du') / (q('vine_du') || 1)), C((x) => x.income30.quest || 0),
    C((x) => sum(x.C.at30.gather)), C((x) => sum(x.C.at30.gatherLoc, (k) => k.startsWith('chakou'))), C((x) => sum(x.C.at30.gatherLoc, (k) => k.startsWith('qingwu'))),
    C((x) => x.C.at30.travelMin / 60), C((x) => x.silverByDay[29]), C((x) => x.spend30.inn || 0), C((x) => x.spend30.soup || 0)].join(','));
}
