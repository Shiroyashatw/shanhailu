#!/usr/bin/env node
/* 列出一個地點底下掛著哪些分地點（小地點）：做那個地點的場景時，這些都要畫進同一張圖。
 * 用法：node .claude/skills/shanhai-iso-scene/scripts/sites_of.js [地點 id…]（不給就全部列出來）
 * 分地點掛在哪是 js/sites.js 開機時算的（D.EDGES 裡 stub 的邊），所以這裡照 index.html 的順序把它之前的程式真的跑一遍，不自己推。 */
'use strict';
const path = require('path'), fs = require('fs'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../../../..');
const win = {}; const ctx = vm.createContext({ window: win, document: undefined, console });
const srcs = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').match(/<script src="[^"]+"/g).map((t) => t.slice(13, -1));
for (const f of srcs.slice(0, srcs.indexOf('js/sites.js') + 1)) { try { vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }); } catch (e) { /* 要瀏覽器才跑得動的那幾支：跳過 */ } }
const D = win.SHL_DATA, of = {};
if (!win.SHL_SITES || !D.EDGES.some((e) => e.stub)) { console.error('js/sites.js 沒跑起來，列不出分地點'); process.exit(1); }
D.EDGES.filter((e) => e.stub).forEach((e) => { (of[e.a] = of[e.a] || []).push(e); });
const want = process.argv.slice(2), ids = want.length ? want : Object.keys(of);
for (const a of ids) {
  console.log(a + ' ' + ((D.NODES[a] || {}).name || '（沒有這個地點）') + '：' + ((of[a] || []).length || '沒有') + (of[a] ? ' 個分地點' : '分地點'));
  for (const e of of[a] || []) {
    const n = D.NODES[e.b], s = D.SITES[n.pt] || {};
    console.log('  ' + e.b + ' ' + n.name + (s.hidden ? '（原本是隱藏地點：照樣直接畫出來）' : '') + '；離主地點 ' + e.h + ' 小時'
      + '；建築 ' + ((s.svc || []).map((v, i) => e.b + '_' + i + ' ' + v.name).join('、') || '無')
      + '；採集 ' + ((s.points || []).map((p) => p[0] + ':' + p[1]).join('、') || '無')
      + (of[e.b] ? '；底下還掛 ' + of[e.b].map((x) => x.b).join('、') : ''));
  }
}
