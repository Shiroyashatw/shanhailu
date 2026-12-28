// 用法：node run.js <mN.js> ['{"n":30}'] [輸出檔]　　R=<別的 clone 的路徑> 可以量別的版本
// 開遊戲頁面，先跑 lib.js（場地、裝備、一場架），再跑片段（函式體，參數 A），印出回傳的字串
const path = require('path'), fs = require('fs'), { chromium } = require('playwright');
const root = process.env.R || path.resolve(__dirname, '../../../..');
(async () => {
  const t0 = Date.now(), b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; }); await p.addInitScript({ path: path.join(__dirname, 'seed.js') });
  p.on('pageerror', e => console.log('PAGEERR', (e.stack || e.message).slice(0, 300)));
  await p.goto('file://' + root + '/v2/index.html', { timeout: 120000 }); await p.waitForFunction(() => typeof S !== 'undefined' && S && P, null, { timeout: 120000 });
  const rd = (f) => fs.readFileSync(path.resolve(f), 'utf8');
  try {
    const r = await p.evaluate(`(async (A) => {${rd(path.join(__dirname, 'lib.js'))}\n${rd(process.argv[2])}\n})(${process.argv[3] || '{}'})`);
    const s = (typeof r === 'string' ? r : JSON.stringify(r)) + `\n（${Math.round((Date.now() - t0) / 1000)} 秒，負載 ${require('os').loadavg().map(v => v.toFixed(1)).join(' ')}）`;
    if (process.argv[4]) fs.writeFileSync(process.argv[4], s + '\n'); console.log(s);
  } finally { await b.close(); }
})();
