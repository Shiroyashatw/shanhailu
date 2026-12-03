#!/usr/bin/env node
/* num-shl-econ-anchor：在指定提交的檢出目錄裡，用該提交自己的 tools/audit_lib.js、tools/audit_agent.js 原封不動跑 8-1 四策略。
 * 用法：node run_anchor.js <檢出目錄> <策略> [種子數=200] [天數=61] [輸出 JSON]
 * 種子：該提交 audit_lib.seeds(N)（第 i 個＝(i×2654435761＋1129) mod 2^32）；另外自己算一次核對。
 * 只加「量」的包裝：G.gather、G.sell、G.travel、G.service 外面套一層計數，原函式照樣呼叫、參數與回傳不動，不改任何遊戲狀態。
 * 第 31 天開頭（audit_agent 自己在 dayMark 記 spend30/income30 的同一刻）另外快照計數器，得到前 30 天的採集次數、賣出件數。
 */
'use strict';
const path = require('path'), fs = require('fs');
const [ROOT, ST, NS, DS, OUT] = process.argv.slice(2);
const N = +(NS || 200), DAYS = +(DS || 61);
const A = require(path.join(path.resolve(ROOT), 'tools/audit_lib.js'));
const P = require(path.join(path.resolve(ROOT), 'tools/audit_agent.js'));
const seeds = A.seeds(N);
seeds.forEach((s, i) => { if (s !== (((i * 2654435761) + 1129) % 4294967296)) throw new Error('seed mismatch ' + i); });
const out = [];
const t0 = Date.now();
for (const sd of seeds) {
  const p = new P.Player(sd, { xiong: st0(ST) });
  const G = p.G;
  const C = { gather: {}, gatherLoc: {}, gotItem: {}, sellQty: {}, sellAmt: {}, travels: 0, travelMin: 0, travelSpend: 0, service: {} };
  const inc = (o, k, n) => { o[k] = (o[k] || 0) + (n === undefined ? 1 : n); };
  const g0 = G.gather;
  G.gather = function (kind, id) {
    const S = G.state, before = {}; S.pack.forEach((x) => { if (x) before[x.k] = (before[x.k] || 0) + (x.n || 1); });
    inc(C.gather, kind); inc(C.gatherLoc, S.loc + ':' + kind);
    const r = g0.apply(this, arguments);
    const after = {}; G.state.pack.forEach((x) => { if (x) after[x.k] = (after[x.k] || 0) + (x.n || 1); });
    Object.keys(after).forEach((k) => { const d = after[k] - (before[k] || 0); if (d > 0) inc(C.gotItem, k, d); });
    return r;
  };
  const s0 = G.sell;
  G.sell = function (i, qty) { const S = G.state, it = S.pack[i], k = it && it.k, m0 = S.silver, n0 = k ? G.countItem(k) : 0; const r = s0.apply(this, arguments); if (k) { const dq = n0 - G.countItem(k); if (dq > 0) { inc(C.sellQty, k, dq); inc(C.sellAmt, k, G.state.silver - m0); } } return r; };
  const tr = G.travel;
  G.travel = function () { const S = G.state, ta = S.t, m0 = S.silver, l0 = S.loc; const r = tr.apply(this, arguments); if (G.state.loc !== l0) { C.travels++; C.travelMin += G.state.t - ta; } if (G.state.silver < m0) C.travelSpend += m0 - G.state.silver; return r; };
  // 第 31 天開頭快照（與 audit_agent 的 spend30 同一刻）
  const dm = p.dayMark.bind(p);
  p.dayMark = function () { const had = !!p.rec.spend30; dm(); if (!had && p.rec.spend30) C.at30 = JSON.parse(JSON.stringify({ gather: C.gather, gatherLoc: C.gatherLoc, gotItem: C.gotItem, sellQty: C.sellQty, sellAmt: C.sellAmt, travels: C.travels, travelMin: C.travelMin, travelSpend: C.travelSpend })); };
  const r = p.run(ST, DAYS);
  out.push({ seed: sd, dead: r.dead, deathDay: r.deathDay, cause: r.cause, error: r.error || null, silverByDay: r.silverByDay, spend30: r.spend30 || null, income30: r.income30 || null, spend: r.spend, income: r.income, nights: r.nights, broke: r.broke, refused: r.refused, dropped: r.dropped || 0, fights: r.fights, endDay: r.endDay, silver: r.silver, C });
}
function st0(s) { return s.indexOf('xiong') === 0; }
fs.writeFileSync(OUT || ('anchor_' + ST + '.json'), JSON.stringify({ root: ROOT, strat: ST, N, DAYS, ms: Date.now() - t0, rows: out }));
process.stderr.write(ROOT + ' ' + ST + ' done ' + ((Date.now() - t0) / 1000).toFixed(0) + 's\n');
