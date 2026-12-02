#!/usr/bin/env node
/* V9：R 掃描（R＝每 5 遊戲分對應幾現實秒）。營業窗從遊戲資料讀（js/data.js D.TIME.HOURS），不手填。
 * 一趟格數：spec 只給「80×60 一趟，R＝8 時 26.8 遊戲分」，沒寫路徑定義；這裡列四種候選定義，全部照實算。 */
'use strict';
const fs = require('fs'), path = require('path');
global.window = {}; require(path.join(__dirname, '../../../js/data.js'));
const HRS = window.SHL_DATA.TIME.HOURS, open = HRS.market, winMin = open[1] - open[0], steps = winMin / 5;
const SEC_PER_CELL = 0.22, Rs = [6, 8, 12];
const gameMinPerCell = (R) => SEC_PER_CELL * (5 / R); // 1 現實秒＝5/R 遊戲分
const trips = { 'straight 80': 80, 'euclid √(80²+60²)': 100, 'octile 80+0.414×60': 80 + (Math.SQRT2 - 1) * 60, 'manhattan 80+60': 140, 'spec 26.8 反推（R=8）': 26.8 / gameMinPerCell(8) };
const rows = ['R,day_real_min,day_spec,window_steps,window_real_min,window_spec,trip_def,trip_cells,trip_game_min,trip_le_30'];
const spec = { 6: [28.8, 15.6], 8: [38.4, 20.8], 12: [57.6, 31.2] };
for (const R of Rs) {
  const day = 1440 / 5 * R / 60, win = steps * R / 60;
  for (const [k, c] of Object.entries(trips)) { const g = c * gameMinPerCell(R); rows.push([R, day.toFixed(2), spec[R][0], steps, win.toFixed(2), spec[R][1], k, c.toFixed(2), g.toFixed(2), g <= 30].join(',')); }
}
fs.writeFileSync(path.join(__dirname, '../csv/V9-rscan.csv'), rows.join('\n') + '\n');
console.log('shop hours', JSON.stringify(HRS), 'window', winMin, 'min =', steps, 'steps'); console.log(rows.join('\n'));
