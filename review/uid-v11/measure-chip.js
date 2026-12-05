/* 補量：超重時右欄「重」狀態牌 hover 的字（負重三檔名「超載」是否上畫面）；基準 344b2f2 */
'use strict';
const path = require('path'); const { chromium } = require('playwright'); const { serve } = require('../../tests/lib-serve');
(async () => {
  const srv = await serve(), b = await chromium.launch(), page = await b.newPage({ viewport: { width: 1280, height: 720 } });
  await page.goto('http://127.0.0.1:' + srv.address().port + '/index.html?seed=1205&origin=drifter&fx=0&fresh=1'); await page.waitForFunction(() => window.SHL && window.SHL.state);
  await page.evaluate(() => { const G = window.SHL, S = G.state, K = G._k; for (let i = 0; i < 6; i++) S.pack[i] = { k: 'ore_xs', n: 3 }; K.emit(); });
  const chip = await page.evaluate(() => { const e = Array.from(document.querySelectorAll('#col-right *')).find((x) => x.children.length === 0 && x.textContent.trim() === '重'); if (!e) return null; const h = e.closest('[title],[data-tip]') || e; const r = h.getBoundingClientRect(); return { title: h.getAttribute('title'), tip: h.getAttribute('data-tip'), x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  console.log('「重」牌', JSON.stringify(chip), 'loadBand', await page.evaluate(() => window.SHL.loadBand().id));
  if (chip) { await page.mouse.move(chip.x, chip.y); await page.waitForTimeout(400); console.log('hover 後 #tip', JSON.stringify(await page.evaluate(() => { const t = document.getElementById('tip'); return t && getComputedStyle(t).display !== 'none' ? t.innerText : null; }))); }
  await page.evaluate(() => document.querySelectorAll('[data-testid=feel-banner]').forEach((e) => e.remove()));
  await page.screenshot({ path: path.join(__dirname, 'shots', 'p05-load-chip-hover.png') }); console.log('SHOT review/uid-v11/shots/p05-load-chip-hover.png');
  await b.close(); srv.close();
})();
