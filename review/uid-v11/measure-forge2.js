/* 補量：打鐵缺料停在放料步（重拍 uid-forge-miss，清橫幅）、放好料的第 3 步（連打×n）、第 2 步字級；基準 344b2f2 */
'use strict';
const path = require('path'); const { chromium } = require('playwright'); const { serve } = require('../../tests/lib-serve');
(async () => {
  const srv = await serve(), b = await chromium.launch(), page = await b.newPage({ viewport: { width: 1280, height: 720 } });
  await page.goto('http://127.0.0.1:' + srv.address().port + '/index.html?seed=1205&origin=drifter&fx=0'); await page.waitForFunction(() => window.SHL && window.SHL.state && window.SHL_BENCH);
  const ev = (s) => page.evaluate('(() => { const G = window.SHL, K = G._k, CR = G.Craft, S = G.state;' + s + '})()');
  const shot = async (n) => { await page.evaluate(() => document.querySelectorAll('[data-testid=feel-banner]').forEach((e) => e.remove())); await page.mouse.move(3, 3); await page.waitForTimeout(80); await page.evaluate(() => document.querySelectorAll('[data-testid=feel-banner]').forEach((e) => e.remove())); await page.screenshot({ path: path.join(__dirname, 'shots', n + '.png') }); console.log('SHOT review/uid-v11/shots/' + n + '.png'); };
  const info = () => page.evaluate(() => { const s = document.querySelector('[data-testid=bench-steps]'); return { step: s.getAttribute('data-step'), q: document.querySelector('[data-testid=bench-q]').textContent, miss: Array.from(document.querySelectorAll('.bn-slot.miss')).map((e) => e.getAttribute('data-miss') + ' ' + e.textContent.trim() + ' @' + getComputedStyle(e.querySelector('.n') || e).fontSize), batch: (document.querySelector('[data-testid=bench-batch]') || {}).textContent || null, hint: (document.querySelector('[data-testid=bench-hint]') || {}).textContent }; });
  await ev("S.combat = null; S.event = null; S.overlay = null; S.t = 9 * 1440 + 600; K.enterNode('huiyao'); S.ident = Object.assign({ main: null, guilds: {}, outer: {}, hist: {}, mainLeft: null, tally: {}, taken: {}, x: {}, pend: {} }, S.ident || {}); S.ident.guilds.honglu = { rank: 1, since: G.dayOf(S.t), feats: [] }; S.silver = 500; S.pack = S.pack.filter((x) => !x || x.k !== 'ore_fe'); K.addItem({ k: 'ore_fe', n: 1 }); G.setTab('hy_smith'); CR.pick('duan', 'p_hammer'); CR.clear('duan'); K.emit(); G.openCraft('duan'); K.emit();");
  await page.waitForTimeout(100); console.log('缺料重開', JSON.stringify(await info())); await shot('f04-forge-miss');
  await ev("S.overlay = null; K.addItem({ k: 'ore_fe', n: 8 }); K.emit(); G.openCraft('duan'); K.emit();"); await page.waitForTimeout(100);
  console.log('料夠重開', JSON.stringify(await info())); await shot('f05-forge-step3-filled');
  await b.close(); srv.close();
})();
