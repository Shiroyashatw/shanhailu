#!/usr/bin/env node
/* 把遊戲的物品圖示（js/icons*.js）匯出成 JSON 印到標準輸出，給 iso.py 的 icon() 用。
 * 用法：node .claude/skills/shanhai-iso-scene/scripts/export_icons.js > <scratchpad>/icons.json */
'use strict';
const path = require('path'), fs = require('fs'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../../../..');
const win = {}; const ctx = vm.createContext({ window: win, document: undefined, console });
for (const f of ['js/icons.js', 'js/icons_npc.js', 'js/icons_more.js']) {
  const p = path.join(ROOT, f);
  if (fs.existsSync(p)) vm.runInContext(fs.readFileSync(p, 'utf8'), ctx, { filename: f });
}
const I = win.SHL_ICONS; if (!I) { console.error('讀不到 SHL_ICONS'); process.exit(1); }
const out = {};
for (const id of I.list()) { const r = I.raw(id); out[id] = { rows: r.rows, palette: r.palette }; }
process.stdout.write(JSON.stringify(out));
