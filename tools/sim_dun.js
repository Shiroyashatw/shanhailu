/* 《山海錄》地城生成與走法的驗算（SPEC-DUN 第 15 節第 7 項；DEV-DUN-a 第一版）
 * 用法：node tools/sim_dun.js [每種規模幾層=1000]
 * 用 tools/audit_lib.js 在 Node 裡載入遊戲（拿真的世界擲骰 wrnd），再載 js/dun_data.js、js/dun_gen.js 的真生成。
 * 量的是 DEV-DUN-a 量得到的：
 *   1. 連通（每一格都走得到入口）、主線長度分布、5 次重試仍太短的比例（AC-DUN-3）
 *   2. 房／道、死路、迴圈的多寡
 *   3. 走完一層要幾步、幾小時（視野固定 2、沒有怪、只走見過的路）：
 *      「直奔」＝一路往沒見過的地方找，看到下樓梯就直接走過去；「走遍」＝每一格都看過才走到下樓梯
 *      每步 5 分鐘、疲累 +0.25（DUN_STEP）；規格 5.4 的手算是「每層打通格數 ×1.3」
 * 怪物、照明、房間內容、戰鬥都還沒進來（DEV-DUN-b、c、d），這裡不量收入與死亡率。
 */
'use strict';
const path = require('path');
const A = require('./audit_lib');
const N = +(process.argv[2] || 1000);
const JS = path.join(__dirname, '../js');

const W = A.load();
require(path.join(JS, 'dun_data.js'));
const GEN = require(path.join(JS, 'dun_gen.js'));
const G = W.SHL, D = W.SHL_DATA;
const _e = console.error; console.error = () => {};
G.init({ seed: 1130, fresh: true, origin: 'drifter' });
console.error = _e;
const wrnd = G._k.wrnd, VIEW = D.DUN_LIGHT.view0, STP = D.DUN_STEP;

// 從 s 走到 t（只走見過的格），回傳步數與路徑
function walk(F, seen, s, t) {
  const d = GEN.bfs(F, t, (j) => seen[j]);
  if (d[s] < 0) return null;
  const path = []; let k = s;
  while (k !== t) { k = GEN.adj(F, k).find((j) => d[j] === d[k] - 1 && seen[j]); path.push(k); }
  return path;
}
// 探一層：all＝走遍再下樓；否則看到下樓梯就去
function explore(F, all) {
  const n = F.w * F.h, seen = new Array(n).fill(false);
  const look = (k) => GEN.bfs(F, k, null, VIEW).forEach((v, j) => { if (v >= 0) seen[j] = true; });
  const down = F.down[1] * F.w + F.down[0];
  let k = F.up[1] * F.w + F.up[0], steps = 0;
  look(k);
  for (let guard = 0; guard < 500; guard++) {
    const open = F.cell.split('').map((c, j) => c !== '0' && !seen[j]);
    if (seen[down] && (!all || !open.some(Boolean))) break;
    // 下一個目標：最近的「見過、還有沒見過的接通鄰格」的格
    const d = GEN.bfs(F, k, (j) => seen[j]);
    let best = -1;
    d.forEach((v, j) => { if (v >= 0 && GEN.adj(F, j).some((x) => !seen[x]) && (best < 0 || v < d[best])) best = j; });
    if (best < 0) break;
    if (best === k) { const nx = GEN.adj(F, k).find((x) => !seen[x]); steps++; k = nx; look(k); continue; }
    for (const x of walk(F, seen, k, best)) { steps++; k = x; look(k); }
  }
  const p = walk(F, seen, k, down); steps += p ? p.length : 0;
  return steps;
}
const q = (a, p) => { const b = a.slice().sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(p * (b.length - 1) + 0.5))]; };
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const r1 = (x) => Math.round(x * 10) / 10;

console.log('SPEC-DUN 生成驗算（DEV-DUN-a）：每種規模 ' + N + ' 層，世界擲骰 wrnd(\'dun:sim:<規模>\', 層號, i)；視野 ' + VIEW + '；一步 ' + STP.min + ' 分鐘、疲累 +' + STP.fat);
['s', 'm', 'l'].forEach((sz) => {
  const z = D.DUN_SIZE[sz], o = { w: z.grid[0], h: z.grid[1], open: z.open, loop: z.loop, minMain: z.minMain, pool: [['corpse']], nMon: 0, boss: null, next: false };
  let bad = 0, short = 0, retried = 0;
  const main = [], rooms = [], deadEnds = [], loops = [], rush = [], full = [], openN = [];
  for (let s = 0; s < N; s++) {
    const F = GEN.gen(o, (i) => wrnd('dun:sim:' + sz, s, i));
    const up = F.up[1] * F.w + F.up[0], d = GEN.bfs(F, up), cells = F.cell.split('');
    if (cells.some((c, k) => c !== '0' && d[k] < 0)) bad++;
    if (F.short) short++;
    if (F.tries) retried++;
    main.push(F.mainLen);
    const open = cells.filter((c) => c !== '0').length; openN.push(open);
    rooms.push(cells.filter((c) => c === '2').length);
    deadEnds.push(cells.filter((c, k) => c !== '0' && GEN.adj(F, k).length === 1).length);
    const links = cells.reduce((a, c, k) => a + ((F.link[k] & 1) ? 1 : 0) + ((F.link[k] & 2) ? 1 : 0), 0);
    loops.push(links - (open - 1));
    rush.push(explore(F, false)); full.push(explore(F, true));
  }
  const hist = {}; main.forEach((m) => (hist[m] = (hist[m] || 0) + 1));
  console.log('\n== ' + D.DUN_STR.size[sz] + ' ' + z.grid.join('×') + '（打通 ' + openN[0] + ' 格、主線至少 ' + z.minMain + ' 步）==');
  console.log('連通：走不到入口的層 ' + bad + '/' + N + '；有重試 ' + retried + '；5 次重試後仍太短 ' + short + '（' + r1((short / N) * 100) + '%）');
  console.log('主線步數：平均 ' + r1(mean(main)) + '、中位 ' + q(main, 0.5) + '、10%–90% ' + q(main, 0.1) + '–' + q(main, 0.9) + '、最長 ' + Math.max.apply(null, main) + '；分布 ' + Object.keys(hist).map((k) => k + ':' + hist[k]).join(' '));
  console.log('房 平均 ' + r1(mean(rooms)) + ' 間（規格約 ' + { s: 6, m: 9, l: 13 }[sz] + '）、死路 ' + r1(mean(deadEnds)) + '、迴圈 ' + r1(mean(loops)));
  [['直奔樓梯', rush], ['走遍再下樓', full]].forEach(([nm, a]) => {
    const m = mean(a);
    console.log(nm + '：平均 ' + r1(m) + ' 步（中位 ' + q(a, 0.5) + '、90% ' + q(a, 0.9) + '）＝ ' + r1((m * STP.min) / 60) + ' 小時、疲累 +' + r1(m * STP.fat) + '；對照手算 打通格數×1.3＝' + r1(openN[0] * 1.3) + ' 步');
  });
});
