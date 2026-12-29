// V2-O3 單步尖峰（第 52 批）：node v2/tests/step52.js　換日拆開做，跟當場做完的結果一樣；存檔、換圖、長動作前先做完；一步寫幾行日誌只排一次版
const { chromium } = require('playwright'), assert = require('assert');
(async () => {
  const b = await chromium.launch(), errs = [];
  const run = async (fast, how) => {
    const p = await b.newPage({ viewport: { width: 1280, height: 800 } }); await require('./hold')(p, 52);
    await p.addInitScript((f) => { window.ACT_FAST = f; window.NO_TUT = 1; window.LV_OFF1 = 1; window.WX_FORCE = { kind: 'clear', event: null }; }, fast);
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
    await p.goto('file://' + require('path').resolve(__dirname, '../index.html')); await p.waitForFunction(() => typeof S !== 'undefined' && S && P);
    const a = await p.evaluate(() => { LV_PAUSE = 1; S.seed = 12345; closePanel(); headClose(); if (mapId() !== 'wild') gotoMap('wild', GATE_X, TOWN[3] + 1); S.t = 6 * 1440 + 356; S.turn = 18; npcSync(); S.shops.hy_market = []; passTime(2, { safe: 1 });
      window.HHR = () => { const t = (f) => { try { return f(); } catch (e) { return String(e); } }; return JSON.stringify([t(() => S.shops.hy_market.length > 0), t(() => btS().d), t(() => evtS().day), t(() => yhoS().d), t(() => S.log.filter(l => /^第 \d+ 天。/.test(l.t)).slice(-1)[0].t), t(() => JSON.parse(localStorage.getItem(SAVE_KEY)).t % 1440), t(() => JSON.parse(localStorage.getItem(SAVE_KEY)).shops.hy_market.length > 0)]); };
      let n = 0; const U = logEl.getBoundingClientRect; logEl.getBoundingClientRect = function () { n++; return U.call(this); }; passTime(2, { safe: 1 }); const lay = n; delete logEl.getBoundingClientRect; return { t: S.t % 1440, q: WSP_Q.length, r: HHR(), lay }; });
    if (how === 'wait') await p.clock.runFor(1000); else if (how) await p.evaluate((h) => { if (h === 'save') save(); else if (h === 'long') passTime(4, { safe: 1 }); else gotoMap('guandao', 34, 28); }, how);
    a.after = await p.evaluate(() => [WSP_Q.length, HHR()]); await p.close(); return a;
  };
  const f = await run(true, 'wait'), w = await run(false, 'wait'); console.log('當場做', JSON.stringify(f)); console.log('拆開做', JSON.stringify(w));
  assert.ok(f.t === 360 && w.t === 360 && w.q >= 1, '沒走到換日或沒拆'); assert.strictEqual(w.after[0], 0, '一秒後還沒做完');
  assert.strictEqual(w.after[1], f.after[1], '拆開做跟當場做完不一樣'); assert.ok(/\[true,/.test(w.after[1]) && /true\]$/.test(w.after[1]), '貨沒補或沒存進檔'); assert.ok(f.lay <= 1 && w.lay <= 1, '一步排了好幾次版 ' + [f.lay, w.lay]);
  for (const h of ['save', 'long', 'map']) { const r = await run(false, h); assert.ok(r.q >= 1 && r.after[0] === 0, h + ' 之前沒先做完 ' + JSON.stringify(r)); assert.ok(/^\[true,/.test(r.after[1]) || h === 'map', h + ' 之後貨沒補 ' + r.after[1]); }
  await b.close(); assert.deepStrictEqual(errs, []); console.log('step52 ok');
})().catch(e => { console.error(e); process.exit(1); });
