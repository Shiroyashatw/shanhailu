/* 補量：貨架「看」模式點格子會不會出確認條；確認條 Esc 退幾層（基準 344b2f2，1280×720 headless） */
'use strict';
const path = require('path'); const { chromium } = require('playwright'); const { serve } = require('../../tests/lib-serve');
(async () => {
  const srv = await serve(), base = 'http://127.0.0.1:' + srv.address().port + '/index.html?seed=1205&origin=drifter&fx=0&iso=1&walk=1';
  const b = await chromium.launch(), page = await b.newPage({ viewport: { width: 1280, height: 720 } });
  await page.goto(base); await page.waitForFunction(() => window.SHL && window.SHL.state && window.SHL_ISO);
  await page.evaluate(() => { const G = window.SHL, S = G.state; S.t = 9 * 1440 + 600; G._k.enterNode('huiyao'); G._k.emit(); G.setTab('hy_smith'); G._k.emit(); });
  await page.waitForSelector('.bpbody [data-testid=isostage]', { timeout: 20000 }); await page.waitForTimeout(300);
  const open = async () => { await page.evaluate(() => { const T = window.SHL_ISO._t, t = T.near(true).find((x) => x.id === 'f-shelf'); T.place(t.to[0], t.to[1]); }); await page.waitForTimeout(80); const q = await page.evaluate(() => window.SHL_ISO._t.pt('f-shelf')), bb = await page.locator('[data-testid=isostage]').first().boundingBox(), k = bb.width / 796; await page.mouse.click(bb.x + q[0] * k, bb.y + q[1] * k); await page.waitForTimeout(150); };
  const st = () => page.evaluate(() => ({ menu: !!document.querySelector('[data-testid=iso-menu]'), mode: (document.querySelector('[data-testid=iso-menu-mode]') || {}).innerText, conf: !!document.querySelector('[data-testid=confirm-bar]'), silver: window.SHL.state.silver }));
  await open(); console.log('看模式開', JSON.stringify(await st()));
  await page.click('[data-testid=iso-menu-c0]'); await page.waitForTimeout(150); console.log('看模式點 c0 後', JSON.stringify(await st()));
  if (!(await st()).menu) await open();
  await page.click('[data-testid=iso-menu-mode]'); await page.waitForTimeout(100); await page.click('[data-testid=iso-menu-c0]'); await page.waitForTimeout(150);
  console.log('下手點 c0 後', JSON.stringify(await st()));
  await page.keyboard.press('Escape'); await page.waitForTimeout(150); console.log('確認條按 Esc 一次後', JSON.stringify(await st()));
  await page.screenshot({ path: path.join(__dirname, 'shots', 'e05-shelf-after-confirm-esc.png') }); console.log('SHOT review/uid-v11/shots/e05-shelf-after-confirm-esc.png');
  await b.close(); srv.close();
})();
