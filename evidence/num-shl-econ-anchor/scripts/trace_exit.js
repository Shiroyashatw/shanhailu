#!/usr/bin/env node
/* 住鎮：每次 gatherHere 結束時記「為什麼停」（時間到 15:00／點採光／袋子放不下／疲累），以及當下行囊裡野菜佔幾格、空幾格。只量不改。
 * 用法：node trace_exit.js <檢出目錄> [種子數=40] [天數=30] */
'use strict';
const path = require('path');
const ROOT = path.resolve(process.argv[2]), N = +(process.argv[3] || 40), DAYS = +(process.argv[4] || 30);
const A = require(path.join(ROOT, 'tools/audit_lib.js')), P = require(path.join(ROOT, 'tools/audit_agent.js'));
const agg = {}, inc = (k, n) => (agg[k] = (agg[k] || 0) + (n === undefined ? 1 : n));
let calls = 0;
for (const sd of A.seeds(N)) {
  const p = new P.Player(sd, {}), G = p.G;
  const gh = p.gatherHere.bind(p);
  p.gatherHere = function (kinds, until) {
    const n = gh(kinds, until); const S = G.state; if (S.dead || S.scene !== 'wild') return n;
    calls++;
    const loc = S.loc, ns = G.nodeState(loc), pts = G.wildPoints(loc);
    const left = pts.filter((x) => kinds.includes(x.kind) && ns.pts[x.id] > 0 && x.kind !== 'track');
    let why;
    if (p.hour() >= until) why = 'time';
    else if (!left.length) why = 'empty';
    else if (left.some((x) => !G._k.canAdd({ k: x.item, n: 2 }))) why = 'bagfull:' + left.filter((x) => !G._k.canAdd({ k: x.item, n: 2 })).map((x) => x.item).join('+');
    else if (S.fat > 85) why = 'fat';
    else why = 'other';
    inc(loc + ' ' + why);
    if (why.startsWith('bagfull')) { inc('bagfull_yecai_slots', S.pack.filter((x) => x && x.k === 'ye_cai').length); inc('bagfull_n'); inc('bagfull_empty_slots', S.pack.filter((x) => !x).length); }
    return n;
  };
  p.run('town', DAYS);
}
console.log(JSON.stringify({ root: ROOT, N, DAYS, calls, perSeed: Object.fromEntries(Object.entries(agg).map(([k, v]) => [k, Math.round((v / N) * 100) / 100])) }));
