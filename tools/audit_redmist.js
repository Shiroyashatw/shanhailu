/* 《山海錄》數值抽查 1129：問題 6（紅霧潮）
 * 用法：node tools/audit_redmist.js [種子數=200] [年數=3]
 * 第 1 部分：只用純函式（weatherAt／windAt／wxEventAt），統計每年紅霧潮次數、來襲天數、最長一次。
 * 第 2 部分：照真實排程，兩種在西側（枯骨獸徑、撿骨師營地、酉神裂口）活動的玩家，侵蝕累積多快：
 *   通勤：每天在西側待 6 小時（住灰窯、白天去獸徑打獵採集）
 *   駐紮：來襲期間 24 小時都在西側（在獸徑露宿）
 *   規則照 D.WX.REDMIST：西側每待 4 小時侵蝕 +1（分鐘累積、跨日不歸零）；侵蝕上限 30、每 1 點生命上限 −1。
 *   清除：只有破曉營傷兵帳「清侵蝕」15 兩（兇名、通緝進不去）；客棧睡覺的 −10 已不見（見報告第 9 節）。
 * 第 3 部分：用遊戲本身驗一次：駐紮在枯骨獸徑一整次紅霧潮（passTime），侵蝕實際加多少。
 */
'use strict';
const A = require('./audit_lib');
const N = +(process.argv[2] || 200), YEARS = +(process.argv[3] || 3);
const W = A.load(); const D = W.SHL_DATA, TM = W.SHL_TIME;
const f1 = (x) => (x === null || x === undefined || !isFinite(x) ? '—' : Math.round(x * 100) / 100);
const perYear = [], strikeDaysY = [], longest = [], commuteY = [], campY = [], maxStreakY = [];
A.seeds(N).forEach((sd) => {
  for (let y = 0; y < YEARS; y++) {
    let n = 0, sdays = 0, streak = 0, best = 0, inStrike = false;
    for (let wd = y * 120; wd < (y + 1) * 120; wd++) {
      const t = wd * 1440 + 300 + 420, e = TM.wxEventAt(sd, t);
      const on = !!(e && e.kind === 'redmist' && e.phase === 'strike');
      if (on) { sdays++; streak++; best = Math.max(best, streak); if (!inStrike) n++; } else streak = 0;
      inStrike = on;
    }
    perYear.push(n); strikeDaysY.push(sdays); maxStreakY.push(best);
    commuteY.push(Math.floor((sdays * 6) / 4)); campY.push(Math.floor((sdays * 24) / 4));
  }
});
const dist = (arr) => { const m = {}; arr.forEach((x) => (m[x] = (m[x] || 0) + 1)); return Object.keys(m).map(Number).sort((a, b) => a - b).map((k) => k + ' 次 ' + A.pct(m[k], arr.length) + '%').join('、'); };
console.log('# 紅霧潮（' + N + ' 種子 × ' + YEARS + ' 年＝' + perYear.length + ' 個種子年）\n');
console.log('| 量 | 平均 | 中位 | p90 | p99 | 最多 |'); console.log('| --- | --- | --- | --- | --- | --- |');
[['每年次數', perYear], ['每年來襲天數', strikeDaysY], ['最長一次來襲（天）', maxStreakY], ['通勤（每天 6 小時）一年侵蝕', commuteY], ['駐紮（24 小時）一年侵蝕', campY]].forEach(([nm, a]) => console.log('| ' + nm + ' | ' + f1(A.mean(a)) + ' | ' + A.quant(a, 0.5) + ' | ' + A.quant(a, 0.9) + ' | ' + A.quant(a, 0.99) + ' | ' + Math.max(...a) + ' |'));
console.log('\n每年次數分布：' + dist(perYear));
console.log('\n侵蝕上限 30（生命上限 −30，平民 80 → 50）。一年侵蝕 ≥ 30 的種子年：通勤 ' + A.pct(commuteY.filter((x) => x >= 30).length, commuteY.length) + '%、駐紮 ' + A.pct(campY.filter((x) => x >= 30).length, campY.length) + '%；≥ 15：通勤 ' + A.pct(commuteY.filter((x) => x >= 15).length, commuteY.length) + '%、駐紮 ' + A.pct(campY.filter((x) => x >= 15).length, campY.length) + '%');

// 第 3 部分：遊戲裡實測一次駐紮
{
  const sd = A.seeds(N).find((s) => { for (let wd = 10; wd < 120; wd++) { const e = TM.wxEventAt(s, wd * 1440 + 720); if (e && e.kind === 'redmist' && e.phase === 'strike' && e.strikeEnd - e.strikeStart >= 2) return true; } return false; });
  let wd0 = 10; for (; wd0 < 120; wd0++) { const e = TM.wxEventAt(sd, wd0 * 1440 + 720); if (e && e.kind === 'redmist' && e.phase === 'strike' && e.strikeEnd - e.strikeStart >= 2) break; }
  const e = TM.wxEventAt(sd, wd0 * 1440 + 720);
  const { G } = A.fresh(sd); const S = G.state;
  S.loc = 'kugu'; S.scene = 'wild'; S.t = e.strikeStart * 1440 + 300; S.ground = { node: 'kugu', items: [] };
  const len = e.strikeEnd - e.strikeStart + 1; let h = 0;
  while (h < len * 24 && !S.dead) { S.food = 80; S.cold = 0; S.fat = 20; S.hp = G.maxHp(); G._debug.passTime(1, {}); h++; }
  console.log('\n遊戲實測（種子 ' + sd + '，紅霧潮來襲 ' + len + ' 天，在枯骨獸徑待滿 ' + h + ' 小時，飽食寒意疲累每小時補回）：侵蝕 ' + S.corrupt + '、生命上限 ' + G.maxHp() + '（預期 ' + Math.floor(h / 4) + '）');
}
// 頻率上限建議：如果「一年最多 N 次、每次最多 M 天」，駐紮的侵蝕分布
console.log('\n## 如果加上限：一年最多 K 次（超過的不算）、每次來襲最多 L 天\n');
console.log('| 上限 | 每年來襲天數 平均／p90／最多 | 駐紮一年侵蝕 p90／最多 | 通勤一年侵蝕 p90／最多 |'); console.log('| --- | --- | --- | --- |');
[[99, 99], [4, 99], [3, 99], [4, 3], [3, 3]].forEach(([K, L]) => {
  const sdays = [];
  A.seeds(N).forEach((sd) => { for (let y = 0; y < YEARS; y++) { let n = 0, cur = 0, tot = 0, on0 = false; for (let wd = y * 120; wd < (y + 1) * 120; wd++) { const e = TM.wxEventAt(sd, wd * 1440 + 720); const on = !!(e && e.kind === 'redmist' && e.phase === 'strike'); if (on && !on0) { n++; cur = 0; } if (on) { cur++; if (n <= K && cur <= L) tot++; } on0 = on; } sdays.push(tot); } });
  const camp = sdays.map((x) => Math.floor(x * 6)), com = sdays.map((x) => Math.floor(x * 1.5));
  console.log('| ' + (K > 50 ? '現況（沒有上限）' : '一年 ' + K + ' 次' + (L < 50 ? '、每次 ' + L + ' 天' : '')) + ' | ' + f1(A.mean(sdays)) + '／' + A.quant(sdays, 0.9) + '／' + Math.max(...sdays) + ' | ' + A.quant(camp, 0.9) + '／' + Math.max(...camp) + ' | ' + A.quant(com, 0.9) + '／' + Math.max(...com) + ' |');
});
