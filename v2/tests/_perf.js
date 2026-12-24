// V2-9D 效能量測（不是測試，run_all.sh 不跑）：開頁、進圖、每拍 draw、走一步、開面板、物件圖第一次畫
// 每一項量兩個數：CPU＝主執行緒真的用掉的毫秒（機器忙不忙都差不多，比快慢看這個）、牆上＝從開始到結束（含等別的程式讓出 CPU、等畫布讀回來）
// 用法：node _perf.js [名字=資料夾 …]（資料夾裡要有 index.html；不給就只量自己）。ROUNDS=5 輪數，各版交錯著量，印每一項的中位數（毫秒）
// 例：node _perf.js 舊=/tmp/base/v2 新=..   TOP=30 印最貴的幾種物件圖
const { chromium } = require('playwright'), path = require('path'), os = require('os');
const ROUNDS = +process.env.ROUNDS || 5, TOP = +process.env.TOP || 30;
const VERS = (process.argv.length > 2 ? process.argv.slice(2) : ['現在=..']).map(a => { const [n, d] = a.split('='); return [n, 'file://' + path.resolve(__dirname, d, 'index.html')]; });
// 六座鎮（圖、名字、站的地方：true＝鎮中央）、六張野外圖、三座地城
const TOWNS = [['wild', '灰窯鎮'], ['guandao', '渡陰關'], ['zhenxi', '鎮西城'], ['zhenbei', '鎮北城'], ['zhendong', '鎮東城'], ['zhennan', '鎮南城']];
const WILDS = [['fuzhao', '腐骨沼'], ['nanhuang', '南荒'], ['zhangze', '瘴澤'], ['xibei', '西北'], ['danhu', '單狐'], ['miaoqun', '苗疆']];
const DUNS = [['guyao', '古窯'], ['jiku', '祭窟'], ['rift', '裂谷']];

async function round(b, url) {
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } }), out = {};
  p.setDefaultTimeout(300000);
  await p.addInitScript(() => {
    window.ACT_FAST = true;
    // 進圖後趁空預畫（render.js ydWarm）關掉：不然它用的時間會算到後面幾項頭上
    window.requestIdleCallback = () => 0;
    let s = 12345; Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    // 第一拍畫完就停下畫面迴圈：之後每一拍都由量測自己叫
    const raf = window.requestAnimationFrame.bind(window); let n = 0;
    window.requestAnimationFrame = (f) => (f.name === 'frame' && n++ ? 0 : raf((t) => { f(t); if (f.name === 'frame' && !window.__ready) window.__ready = performance.now(); }));
  });
  const c = await p.context().newCDPSession(p); await c.send('Performance.enable', { timeDomain: 'threadTicks' });
  const cpu = async () => (await c.send('Performance.getMetrics')).metrics.find(m => m.name === 'TaskDuration').value * 1000;
  await p.goto(url); await p.waitForFunction(() => window.__ready);
  const ready = await p.evaluate(() => __ready);
  // 量一段：f 在頁面裡跑，回傳跑了幾次（除成平均）
  const time = async (name, f, arg) => { const a = await cpu(), [ms, n] = await p.evaluate(`(() => { const t = performance.now(), n = (${f})(${JSON.stringify(arg)}) || 1; return [performance.now() - t, n]; })()`), z = await cpu(); out[name] = [(z - a) / n, ms / n]; };
  out['開頁到可以玩'] = [await cpu(), ready];
  await p.evaluate(() => {
    const q = window.__q = { now: performance.now(), r: 99 };
    q.flush = () => cv.getContext('2d').getImageData(0, 0, 1, 1);
    q.draw = () => { NOW = q.now += 16; draw(NOW); };
    q.rr = () => { q.r = (q.r * 1103515245 + 12345) & 0x7fffffff; return q.r / 0x7fffffff; };
    q.calm = () => { if (S.over) { closePanel(); revive(); } S.arrest = null; P.wanted = 0; if (P.law) P.law.case = null; PANEL = null; closePanel(); headClose(); P.hp = maxHp(); P.sat = 100; P.fat = 0; if (!countItem('lantern')) addItem('lantern', 1); };
    q.mid = (id) => { const T = MAPS[id].town, e = (MAPS[id].exits || [])[0], a = T ? [(T.rect[0] + T.rect[2]) >> 1, (T.rect[1] + T.rect[3]) >> 1] : MAPS[id].entry || (e ? [e.x, e.y] : [50, 50]);
      gotoMap(id, a[0], a[1]); for (let r = 0; r < 40; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const x = a[0] + dx, y = a[1] + dy; if (x > 1 && y > 1 && x < MW - 2 && y < MH - 2 && passable(x, y) && !entAt(x, y)) { P.x = x; P.y = y; return; } } };
    q.ex = (f, t) => exitGo(MAPS[f].exits.find(e => e.to === t));
    q.dun = { guyao: () => {}, jiku: () => { q.ex('wild', 'fuzhao'); P.x = JK_OUTAT[0]; P.y = JK_OUTAT[1]; }, rift: () => q.ex('wild', 'nanhuang') };
    q.enter = { guyao: () => dunEnter(), jiku: () => jkEnter(), rift: () => rkEnter() };
    q.calm(); q.mid('fuzhao'); q.draw();
  });
  for (const [id, n] of TOWNS.concat(WILDS, DUNS)) {
    const dun = DUNS.some(d => d[0] === id);
    await p.evaluate(([id, dun]) => { __q.calm(); if (dun) { gotoMap('wild', GATE_X, TOWN[3] + 1); __q.dun[id](); __q.calm(); } }, [id, dun]);
    await time('進圖 ' + n, (id) => { __q.enter[id] ? __q.enter[id]() : __q.mid(id); __q.draw(); __q.flush(); }, id);
    if (await p.evaluate((d) => { __q.calm(); __q.draw(); __q.flush(); return d && outdoors(); }, dun)) throw new Error('沒進到 ' + id);
    await time('每拍 ' + n, () => { for (let i = 0; i < 40; i++) __q.draw(); __q.flush(); return 40; });
    await time('一步 ' + n, () => { let n = 0; for (let i = 0; i < 300 && n < 60; i++) { if (S.over || S.arrest || PANEL || HEAD) __q.calm(); const d = DIRS[(__q.rr() * 4) | 0]; if (tryMove(d[0], d[1])) n++; } return n; });
  }
  await p.evaluate(() => { __q.mid('wild'); __q.calm(); invPanel(); closePanel(); facPanel(); closePanel(); });
  await time('開關面板 背包', () => { for (let i = 0; i < 10; i++) { invPanel(); closePanel(); } return 10; });
  await time('開關面板 勢力', () => { for (let i = 0; i < 10; i++) { facPanel(); closePanel(); } return 10; });
  await p.reload(); await p.waitForFunction(() => window.__ready);
  const a = await cpu(), objs = await p.evaluate(() => { const o = {}; for (const n in O) { const s = OBJSPR[O[n]]; if (!s) continue; const t = performance.now(), v = s.v; if (v && v[0]) v[0][0].getContext('2d').getImageData(0, 0, 1, 1); o[n] = performance.now() - t; } return o; });
  out['物件圖全部畫一次'] = [await cpu() - a, Object.values(objs).reduce((a, x) => a + x, 0)];
  await p.close(); return [out, objs];
}
const med = (a) => { a = a.filter(x => x != null).sort((x, y) => x - y); return a.length ? a[a.length >> 1] : NaN; };
(async () => {
  const b = await chromium.launch(), res = VERS.map(() => []), load = [os.loadavg()[0]];
  for (let i = 0; i < ROUNDS; i++) { for (let j = 0; j < VERS.length; j++) { const k = i % 2 ? VERS.length - 1 - j : j; res[k].push(await round(b, VERS[k][1])); } load.push(os.loadavg()[0]); console.error(`第 ${i + 1} 輪`); }
  await b.close();
  console.log(`${ROUNDS} 輪交錯取中位數，毫秒；${os.cpus().length} 核，負載 ${Math.min(...load).toFixed(1)}–${Math.max(...load).toFixed(1)}\n`);
  const f = (m) => (isNaN(m) ? '—' : m.toFixed(m < 10 ? 2 : 0)), row = (k, get) => `| ${k} | ${get.map(f).join(' | ')} |`, V = VERS.map(v => v[0]);
  console.log(`| 項目 | ${V.map(v => v + ' CPU').join(' | ')} | ${V.map(v => v + ' 牆上').join(' | ')} |\n|---|${V.map(() => '---:|---:|').join('')}`);
  for (const k of Object.keys(res[res.length - 1][0][0])) console.log(row(k, [0, 1].flatMap(j => res.map(r => med(r.map(x => (x[0][k] || [])[j]))))));
  const one = (r, k) => med(r.map(x => x[1][k])), top = [...new Set(res.flatMap(r => Object.keys(r[0][1])))].map(k => [Math.max(...res.map(r => one(r, k) || 0)), k]).sort((a, b) => b[0] - a[0]).slice(0, TOP);
  console.log(`\n物件圖第一次畫最貴的 ${TOP} 種（牆上）\n\n| 物件 | ${V.join(' | ')} |\n|---|${V.map(() => '---:|').join('')}`);
  for (const [, k] of top) console.log(row(k, res.map(r => one(r, k))));
})();
