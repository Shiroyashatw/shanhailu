// 量「主執行緒真正用掉的 CPU 時間」（毫秒），不是牆上時鐘：機器忙、被別的程式搶走的時間不算。
// 用法：const cpu = await require('./cpulib')(p); const ms = await cpu(函式, 參數);
// 開關比較用 pair(a, b, 輪數)：兩邊交錯各跑幾輪，每輪算一次 a−b，取中位數，一兩輪被打斷不影響。
module.exports = async (p) => {
  const c = await p.context().newCDPSession(p); await c.send('Performance.enable', { timeDomain: 'threadTicks' });
  const at = async () => (await c.send('Performance.getMetrics')).metrics.find(m => m.name === 'TaskDuration').value * 1000;
  const cpu = async (f, a) => { const t = await at(); await p.evaluate(f, a); return await at() - t; };
  const md = (L) => L.slice().sort((x, y) => x - y)[L.length >> 1];
  cpu.pair = async (a, b, n) => { const A = [], B = []; for (let i = 0; i < n; i++) { if (i & 1) { A.push(await a()); B.push(await b()); } else { B.push(await b()); A.push(await a()); } } return { a: md(A), b: md(B), d: md(A.map((x, i) => x - B[i])) }; };
  return cpu;
};
