// 用法：node run.js <片段.js> ['{"n":30}'] [輸出檔]　　場地與裝備用 ../meas_C3/lib.js、seed.js
// R=別的 clone　JS='WM.ZAP=2' 開打前先跑的一段（試別的數）　片段可以是 ../meas_C3/m4_swarm.js
const path = require('path'), fs = require('fs'), { chromium } = require('playwright'), C3 = path.join(__dirname, '../meas_C3');
const root = process.env.R || path.resolve(__dirname, '../../../..');
(async () => {
  const t0 = Date.now(), b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }); p.setDefaultTimeout(0);
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; }); await p.addInitScript({ path: path.join(C3, 'seed.js') });
  p.on('pageerror', e => console.log('PAGEERR', (e.stack || e.message).slice(0, 300)));
  await p.goto('file://' + root + '/v2/index.html', { timeout: 300000 }); await p.waitForFunction(() => typeof S !== 'undefined' && S && P, null, { timeout: 300000 });
  const rd = (f) => fs.readFileSync(path.resolve(f), 'utf8');
  try {
    const r = await p.evaluate(`(async (A) => {${process.env.JS || ''}\n${rd(path.join(C3, 'lib.js'))}\n${rd(process.argv[2])}\n})(${process.argv[3] || '{}'})`);
    const s = (typeof r === 'string' ? r : JSON.stringify(r)) + `\n（${Math.round((Date.now() - t0) / 1000)} 秒，負載 ${require('os').loadavg().map(v => v.toFixed(1)).join(' ')}）`;
    if (process.argv[4]) fs.writeFileSync(process.argv[4], s + '\n'); console.log(s);
  } finally { await b.close(); }
})();
