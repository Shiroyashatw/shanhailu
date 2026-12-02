#!/usr/bin/env node
/* 小檢查①：npcb2.js 的 npc_guard 依賴 law_data.js 先定義 E.patrol。
 * (a) 讀 index.html：兩個 <script> 的行號與第幾個載入；(b) 真的瀏覽器（Playwright＋tests/lib-serve.js 靜態伺服器）開 index.html，
 * 量 performance 的資源載入順序與 window.SHL_DATA.ENEMIES.npc_guard 是不是 patrol 的複本（不是 deserter 後備）。 */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../../..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').split('\n');
const scripts = []; html.forEach((l, i) => { const m = l.match(/<script[^>]*src="([^"]+)"/); if (m) scripts.push({ line: i + 1, src: m[1], ord: scripts.length + 1 }); });
const f = (n) => scripts.find((s) => s.src === 'js/' + n);
const a = f('law_data.js'), b = f('npcb2.js');
console.log('index.html scripts', scripts.length, '| law_data.js line', a.line, 'ord', a.ord, '| npcb2.js line', b.line, 'ord', b.ord, '| async/defer/module:', html.filter((l) => /<script[^>]*(async|defer|type="module")/.test(l)).length);
const lineOf = (file, re) => fs.readFileSync(path.join(ROOT, 'js', file), 'utf8').split('\n').findIndex((l) => re.test(l)) + 1;
console.log('E.patrol defined law_data.js:' + lineOf('law_data.js', /E\.patrol\s*=/), '| npc_guard npcb2.js:' + lineOf('npcb2.js', /ENEMIES\.npc_guard\s*=/));
(async () => {
  const { chromium } = require('playwright'); const { serve } = require(path.join(ROOT, 'tests/lib-serve.js'));
  const srv = await serve(), port = srv.address().port, br = await chromium.launch(), pg = await br.newPage(); const errs = [];
  pg.on('pageerror', (e) => errs.push(String(e)));
  await pg.goto(`http://127.0.0.1:${port}/?seed=1&fresh=1`, { waitUntil: 'load' });
  const r = await pg.evaluate(() => {
    const E = window.SHL_DATA.ENEMIES, g = E.npc_guard, p = E.patrol, d = E.deserter;
    const res = performance.getEntriesByType('resource').map((x) => x.name.split('/').pop());
    return { guard: { name: g.name, hp: g.hp, dmg: g.dmg, heavy: g.heavy, armor: g.armor, spd: g.spd, law: g.law }, patrolHp: p && p.hp, deserterHp: d.hp, eqPatrol: !!p && g.name === p.name && g.hp === p.hp && JSON.stringify(g.pat) === JSON.stringify(p.pat), resLaw: res.indexOf('law_data.js'), resNpcb2: res.indexOf('npcb2.js') };
  });
  console.log('browser:', JSON.stringify(r), '| page errors', errs.length, errs.slice(0, 3));
  await br.close(); srv.close();
  fs.writeFileSync(path.join(__dirname, '../csv/CHK1-load-order.csv'), ['item,value', `law_data_line,${a.line}`, `law_data_ord,${a.ord}`, `npcb2_line,${b.line}`, `npcb2_ord,${b.ord}`, `browser_npc_guard_eq_patrol,${r.eqPatrol}`, `npc_guard_hp,${r.guard.hp}`, `npc_guard_name,${r.guard.name}`, `npc_guard_law,${r.guard.law}`, `deserter_hp,${r.deserterHp}`, `resource_index_law_data,${r.resLaw}`, `resource_index_npcb2,${r.resNpcb2}`, `page_errors,${errs.length}`].join('\n') + '\n');
  process.exit(r.eqPatrol && a.ord < b.ord ? 0 : 1);
})();
