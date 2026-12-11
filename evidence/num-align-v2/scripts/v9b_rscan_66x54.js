#!/usr/bin/env node
/* V9（v2b）：80×60「26.8 遊戲分」一項作廢（數值設計師 2026-12-02 20:42）。
 * 改為：66×54 同一條路線（牌坊→鐵鋪→藥鋪→客棧→鎮衙→牌坊）、8 方向 A*，R＝6／8／12 各自 ≤30 遊戲分。R＝6 不阻擋；R＝8 定版。
 * 一天長度、營業窗與地圖無關，照 v1 算法重算（營業窗從 js/data.js D.TIME.HOURS 讀）。v1 的 v9_rscan.js 保留不動。 */
'use strict';
const fs = require('fs'), path = require('path');
const G = require('./lib_grid66.js');
global.window = {}; require(path.join(__dirname, '../../../js/data.js'));
const HRS = window.SHL_DATA.TIME.HOURS, open = HRS.market, steps = (open[1] - open[0]) / 5;
const spec = { 6: [28.8, 15.6], 8: [38.4, 20.8], 12: [57.6, 31.2] };
const rows = ['R,day_real_min,day_spec,window_steps,window_real_min,window_spec,variant,gate_cell,trip_cells,game_min_per_cell,trip_game_min,trip_le_30,blocking'];
const gs = G.L.self_check.gate_start, gates = G.GATES.concat([gs]);
for (const R of [6, 8, 12]) {
  const day = 1440 / 5 * R / 60, win = steps * R / 60;
  for (const cut of [false, true]) for (const gc of gates) {
    const t = G.route(gc, cut, 1.414).tot, g = t * G.gameMinPerCell(R);
    rows.push([R, day.toFixed(2), spec[R][0], steps, win.toFixed(2), spec[R][1], `D1.414-${cut ? 'cut' : 'noCut'}`, gc.join(':') + (gc === gs ? '(gate_start)' : ''), t.toFixed(3), G.gameMinPerCell(R).toFixed(5), g.toFixed(2), g <= 30, R === 6 ? 'no' : (R === 8 ? 'yes(定版)' : 'no')].join(','));
  }
}
fs.writeFileSync(path.join(__dirname, '../csv/V9b-rscan.csv'), rows.join('\n') + '\n');
console.log('shop hours', JSON.stringify(HRS), 'window steps', steps); console.log(rows.join('\n'));
