#!/usr/bin/env node
/* V2：wrnd 鍵。用遊戲真的 K.wrnd（game.js 的 hashStr＋wrnd，經 tools/audit_lib.js 照 index.html 順序載入）。
 * 新鍵（只在這支 harness 裡）：wrnd(罪名+':'+目標id+':'+k, 日序, 目擊者id)，k＝該目標「這次之前」被犯次數，存在 S.numAlignK（harness 欄位，會跟著存檔）。
 * 舊鍵：照遊戲現有寫法 wrnd(罪名+':'+目標id, 日序, S.t % 1440)（同 black.js:388、dark_hunt.js:182 的分鐘鍵）。
 * 判定：u < A＝0.063 ＝被發現。種子 0..199，每種子 10^4 個目標，各連偷 4 次。輸出 csv/V2-*.csv。 */
'use strict';
const path = require('path'), fs = require('fs');
const store = new Map();
global.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
const A = require(path.join(__dirname, '../../../tools/audit_lib.js'));
const CSV = path.join(__dirname, '../csv');
const AA = 0.063, N = 10000, SEEDS = 200, CRIME = 'steal', WIT = 1;
const day = (G) => G.dayOf(G.state.t);
const kOf = (S, tgt) => ((S.numAlignK = S.numAlignK || {})[tgt] || 0);
const uNew = (G, tgt) => G._k.wrnd(CRIME + ':' + tgt + ':' + kOf(G.state, tgt), day(G), WIT);
const uOld = (G, tgt) => G._k.wrnd(CRIME + ':' + tgt, day(G), G.state.t % 1440);
const act = (S, tgt) => { S.numAlignK[tgt] = kOf(S, tgt) + 1; }; // 犯一次：k+1

// ① 連偷 4 次，同一分鐘（不推進時間）
const r1 = ['seed,trials,new_hit4,new_p4,old_hit4,old_p4'];
let nh = 0, oh = 0;
for (let seed = 0; seed < SEEDS; seed++) {
  const { G } = A.fresh(seed), S = G.state; S.numAlignK = {};
  let a = 0, b = 0;
  for (let j = 0; j < N; j++) {
    const tgt = 't' + j; let hn = false, ho = false;
    for (let n = 0; n < 4; n++) { if (uNew(G, tgt) < AA) hn = true; if (uOld(G, tgt) < AA) ho = true; act(S, tgt); }
    a += hn; b += ho;
  }
  nh += a; oh += b; r1.push([seed, N, a, (a / N).toFixed(5), b, (b / N).toFixed(5)].join(','));
}
fs.writeFileSync(path.join(CSV, 'V2-1-four-thefts.csv'), r1.join('\n') + '\n');
const tot = SEEDS * N, pN = nh / tot, pO = oh / tot, se = Math.sqrt(pN * (1 - pN) / tot);
const perSeed = r1.slice(1).map((l) => +l.split(',')[3]);
console.log('V2① new p4', (pN * 100).toFixed(3) + '%', 'target', ((1 - Math.pow(1 - AA, 4)) * 100).toFixed(3) + '%', 'SE', (se * 100).toFixed(3) + 'pp',
  'perSeed min/max', Math.min(...perSeed), Math.max(...perSeed), '| old same-minute p4', (pO * 100).toFixed(3) + '%');

// ② 等 1 分鐘再偷：k、日序不變 → 新鍵 u 不變；舊鍵 u 會換（對照）
// 時間用遊戲真的 passTime(1/60) 推進；推進前後各算一次（同一 k）。不在日界附近（開局 08:00）
let same2 = 0, oldChg = 0, n2 = 0; const r2 = ['seed,trials,newSame,oldChanged'];
for (let seed = 0; seed < SEEDS; seed++) {
  const { G } = A.fresh(seed), S = G.state; S.numAlignK = {}; let s2 = 0, o2 = 0;
  const M = 50; const tg = []; for (let j = 0; j < M; j++) { const t = 'w' + j; act(S, t); tg.push(t); } // 先各犯一次 → k＝1
  const before = tg.map((t) => [uNew(G, t), uOld(G, t)]); const d0 = day(G);
  G._k.passTime(1 / 60);
  if (day(G) !== d0) throw new Error('跨日');
  tg.forEach((t, j) => { const [un, uo] = before[j]; if (uNew(G, t) === un) s2++; if (uOld(G, t) !== uo) o2++; });
  same2 += s2; oldChg += o2; n2 += M; r2.push([seed, M, s2, o2].join(','));
}
fs.writeFileSync(path.join(CSV, 'V2-2-wait-1min.csv'), r2.join('\n') + '\n');
console.log('V2② new u unchanged after 1 min:', same2 + '/' + n2, '| old u changed:', oldChg + '/' + n2);

// ③ 存檔→讀檔（真的 G.save() 寫 localStorage、重新 require 全部遊戲檔、G.init() 走 load()），同一動作 u 相同
let same3 = 0, n3 = 0; const r3 = ['seed,trials,same,kAfterLoad_ok'];
for (let seed = 0; seed < SEEDS; seed++) {
  store.clear();
  let { G } = A.fresh(seed); let S = G.state; S.numAlignK = {};
  const M = 50, tg = []; for (let j = 0; j < M; j++) { const t = 's' + j; for (let n = 0; n < (j % 3) + 1; n++) act(S, t); tg.push(t); }
  const before = tg.map((t) => uNew(G, t)), kb = tg.map((t) => kOf(S, t));
  G.save();
  const W = A.load(); G = W.SHL; const e = console.error; console.error = () => {}; G.init({}); console.error = e; S = G.state;
  if (S.seed !== seed) throw new Error('讀檔後種子不同');
  let s3 = 0, kok = 0; tg.forEach((t, j) => { if (uNew(G, t) === before[j]) s3++; if (kOf(S, t) === kb[j]) kok++; });
  same3 += s3; n3 += M; r3.push([seed, M, s3, kok].join(','));
}
fs.writeFileSync(path.join(CSV, 'V2-3-save-load.csv'), r3.join('\n') + '\n');
console.log('V2③ u same after save/load:', same3 + '/' + n3);

// ④ 對其他目標做無關動作（犯 10 次），這個目標的 k 與 u 不變
let same4 = 0, n4 = 0; const r4 = ['seed,trials,kSame,uSame'];
for (let seed = 0; seed < SEEDS; seed++) {
  const { G } = A.fresh(seed), S = G.state; S.numAlignK = {}; let k4 = 0, u4 = 0; const M = 50;
  for (let j = 0; j < M; j++) {
    const t = 'x' + j; act(S, t); const k0 = kOf(S, t), u0 = uNew(G, t);
    for (let n = 0; n < 10; n++) act(S, 'other' + j + '_' + (n % 3));
    if (kOf(S, t) === k0) k4++; if (uNew(G, t) === u0) u4++;
  }
  same4 += Math.min(k4, u4); n4 += M; r4.push([seed, M, k4, u4].join(','));
}
fs.writeFileSync(path.join(CSV, 'V2-4-other-target.csv'), r4.join('\n') + '\n');
console.log('V2④ k&u unchanged:', same4 + '/' + n4);
fs.writeFileSync(path.join(CSV, 'V2-summary.csv'), ['item,measured,target,trials',
  `1-new-p4,${(pN * 100).toFixed(4)}%,${((1 - Math.pow(1 - AA, 4)) * 100).toFixed(4)}% ±0.3pp,${tot}`,
  `1-old-sameminute-p4,${(pO * 100).toFixed(4)}%,6.3%,${tot}`,
  `2-wait1min-newSame,${same2}/${n2},all,${n2}`, `2-wait1min-oldChanged,${oldChg}/${n2},(對照),${n2}`,
  `3-saveload-same,${same3}/${n3},all,${n3}`, `4-other-target-same,${same4}/${n4},all,${n4}`].join('\n') + '\n');
