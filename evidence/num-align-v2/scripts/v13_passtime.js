#!/usr/bin/env node
/* V13：passTime 批次。用 tools/audit_lib.js 照 index.html 順序載入真的 game.js，呼叫真的 K.passTime。
 * 三種走法各 24 遊戲小時：A 現況（每 5 分 passTime(5/60)）、B 批次（harness 累積到 30 分才 passTime(0.5)）、C 單次 passTime(24)。
 * 批次只在這支腳本裡做，不改遊戲碼。種子 0..199。輸出 csv/V13.csv。 */
'use strict';
const path = require('path'), fs = require('fs');
const A = require(path.join(__dirname, '../../../tools/audit_lib.js'));
const OUT = path.join(__dirname, '../csv/V13.csv');
function run(seed, mode) {
  const { G } = A.fresh(seed), K = G._k, S = G.state;
  S.food = 100; S.fat = 0; S.cold = 0; // 起點不碰上下限（飽食上限 100、疲累下限 0）
  const f0 = S.food, a0 = S.fat, t0 = S.t;
  if (mode === 'A') for (let i = 0; i < 288; i++) K.passTime(5 / 60);
  else if (mode === 'B') { let acc = 0; for (let i = 0; i < 288; i++) { acc += 5; if (acc >= 30) { K.passTime(acc / 60); acc = 0; } } }
  else K.passTime(24);
  return { dFood: S.food - f0, dFat: S.fat - a0, mins: S.t - t0, dead: !!S.dead, cold: S.cold };
}
const rows = ['seed,mode,minutes,dFood,dFat,foodInt,fatInt,dead,coldEnd'];
const agg = {};
for (let seed = 0; seed < 200; seed++) {
  const r = {};
  for (const m of ['A', 'B', 'C']) {
    r[m] = run(seed, m);
    rows.push([seed, m, r[m].mins, r[m].dFood, r[m].dFat, Number.isInteger(r[m].dFood), Number.isInteger(r[m].dFat), r[m].dead, r[m].cold].join(','));
    const k = m + ':' + r[m].dFood + '/' + r[m].dFat; agg[k] = (agg[k] || 0) + 1;
  }
  r.BeqC = r.B.dFood === r.C.dFood && r.B.dFat === r.C.dFat;
  agg['B==C'] = (agg['B==C'] || 0) + (r.BeqC ? 1 : 0);
}
fs.writeFileSync(OUT, rows.join('\n') + '\n');
console.log(JSON.stringify(agg, null, 1));
