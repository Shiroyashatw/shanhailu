/* 《山海錄》DEV-WX 天候統計（SPEC-WX 第 9 節 X-6 的粗算；不是正式驗算）
 * 用法：node tools/wx_stats.js [種子數=200] [年數=2]
 * 直接載入 js/data.js 與 js/time.js 的純函式（不開瀏覽器、不碰遊戲狀態），用多個種子跑 N 年，統計：
 *   各季各天況的天數比例（對照權重表）、風級天數比例、各連日天象的次數與季節分布、
 *   「每季遇到幾次大事」（來襲落在該季的天象次數）、紅霧潮來襲天數。
 */
'use strict';
const path = require('path');
global.window = {};
require(path.join(__dirname, '../js/data.js'));
require(path.join(__dirname, '../js/time.js'));
const D = window.SHL_DATA, TM = window.SHL_TIME, T = D.TIME;
const NSEED = +(process.argv[2] || 200), YEARS = +(process.argv[3] || 2);
const DAYS = YEARS * T.YEAR_DAYS;
const SN = ['春', '夏', '秋', '冬'];
const wxCnt = [0, 1, 2, 3].map(() => Object.fromEntries(T.WX_ORDER.map((k) => [k, 0])));
const wxDraw = [0, 1, 2, 3].map(() => Object.fromEntries(T.WX_ORDER.map((k) => [k, 0])));
const windCnt = [0, 1, 2, 3].map(() => [0, 0, 0, 0]);
const kinds = ['typhoon', 'cold', 'thunder', 'drought', 'redmist'];
const evCnt = Object.fromEntries(kinds.map((k) => [k, [0, 0, 0, 0]]));
const evYear = Object.fromEntries(kinds.map((k) => [k, {}]));
const strikeDays = Object.fromEntries(kinds.map((k) => [k, 0]));
const perSeason = [];
let afterOvercast = { n: 0, wet: 0 }, notAfter = { n: 0, wet: 0 };
const WET = new Set(['rain', 'downpour', 'snow', 'blizzard']);
for (let i = 0; i < NSEED; i++) {
  const seed = (i * 2654435761 + 12345) >>> 0;
  const seasonHits = {};
  for (let wd = 1; wd < DAYS; wd++) {
    const s = Math.floor(wd / 30) % 4, t = wd * 1440 + 300 + 420; // 該天候日 12:00
    wxCnt[s][TM.weatherAt(seed, wd * 1440 + 300)]++;
    const b = TM.weatherBase(seed, wd); wxDraw[s][b]++;
    if (s < 3 && s !== 3) { const prev = TM.weatherBase(seed, wd - 1); const o = prev === 'overcast' ? afterOvercast : notAfter; o.n++; if (WET.has(b)) o.wet++; }
    windCnt[s][TM.windAt(seed, t).level]++;
    const ev = TM.wxEventAt(seed, t);
    if (ev && ev.phase === 'strike') {
      strikeDays[ev.kind]++;
      if (ev.day === 1) {
        evCnt[ev.kind][s]++;
        const y = Math.floor(wd / T.YEAR_DAYS); evYear[ev.kind][i + ':' + y] = (evYear[ev.kind][i + ':' + y] || 0) + 1;
        const key = Math.floor(wd / 30); seasonHits[key] = (seasonHits[key] || 0) + 1;
      }
    }
  }
  for (let q = 0; q < DAYS / 30; q++) perSeason.push([q % 4, seasonHits[q] || 0]);
}
const pct = (a, b) => (b ? ((a / b) * 100).toFixed(1) : '0.0');
console.log('種子 ' + NSEED + ' 個 × ' + YEARS + ' 年（' + DAYS + ' 天候日；第 0 日固定晴不計）\n');
console.log('== 天況天數比例（%，含連日天象覆蓋，05:00 時點；括號＝抽到的天況，對照權重表）');
console.log('季  ' + T.WX_ORDER.map((k) => D.TIME_STR.weather[k].padEnd(4, '　')).join(' '));
for (let s = 0; s < 4; s++) {
  const n = Object.values(wxCnt[s]).reduce((a, b) => a + b, 0), nd = Object.values(wxDraw[s]).reduce((a, b) => a + b, 0);
  console.log(SN[s] + '  ' + T.WX_ORDER.map((k) => pct(wxCnt[s][k], n) + '(' + pct(wxDraw[s][k], nd) + ')').join(' '));
  console.log('權重 ' + T.WX_WEIGHT[s].join(' '));
}
console.log('\n陰天隔天降水比例 ' + pct(afterOvercast.wet, afterOvercast.n) + '%；其他日子 ' + pct(notAfter.wet, notAfter.n) + '%（春夏秋）');
console.log('\n== 風級天數比例（%，正午；含天象覆蓋）  無風 有風 大風 狂風   〔權重〕');
for (let s = 0; s < 4; s++) { const n = windCnt[s].reduce((a, b) => a + b, 0); console.log(SN[s] + '  ' + windCnt[s].map((c) => pct(c, n).padStart(5)).join(' ') + '   ' + D.WX.WIND.LEVEL_W[s].join('／')); }
console.log('\n== 連日天象：每年平均次數、季節分布（來襲第 1 天所在季）、平均來襲天數、一年最多幾次');
kinds.forEach((k) => {
  const tot = evCnt[k].reduce((a, b) => a + b, 0), yrs = NSEED * YEARS;
  const mx = Math.max(0, ...Object.values(evYear[k]));
  console.log(D.WX_STR.kinds[k].padEnd(4, '　') + ' 每年 ' + (tot / yrs).toFixed(2) + ' 次｜春夏秋冬 ' + evCnt[k].map((c) => (c / yrs).toFixed(2)).join('／') + '｜平均來襲 ' + (tot ? (strikeDays[k] / tot).toFixed(2) : '-') + ' 日｜單年最多 ' + mx);
});
console.log('\n== 每季遇到幾次「大事」（來襲第 1 天落在該季）：目標每季 1–2 次（SPEC-WX X-6）');
for (let s = 0; s < 4; s++) {
  const L = perSeason.filter((x) => x[0] === s).map((x) => x[1]);
  const mean = L.reduce((a, b) => a + b, 0) / L.length, dist = [0, 1, 2, 3].map((n) => pct(L.filter((x) => (n === 3 ? x >= 3 : x === n)).length, L.length));
  console.log(SN[s] + '  平均 ' + mean.toFixed(2) + ' 次｜0 次 ' + dist[0] + '%、1 次 ' + dist[1] + '%、2 次 ' + dist[2] + '%、3 次以上 ' + dist[3] + '%');
}
const all = perSeason.map((x) => x[1]);
console.log('全年  平均每季 ' + (all.reduce((a, b) => a + b, 0) / all.length).toFixed(2) + ' 次；一季 1–2 次的比例 ' + pct(all.filter((x) => x >= 1 && x <= 2).length, all.length) + '%');
