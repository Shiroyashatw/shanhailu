// V2-PG 開場：開新局選完樣子後播五張像素大圖（一張一張淡入，空白鍵／點一下換下一張，右下「跳過」），播完接西山道的開場面板；
// 播放中按鍵不給底下的遊戲；說明頁「重看開場」能重看；重走教學、讀檔不播；測試（ACT_FAST）預設不播，window.INTRO_ON 才播。
// 用法：node v2/tests/intro.js [--shots]（截圖放 SHOTDIR，預設 shots/）
const { chromium } = require('playwright');
const path = require('path');
const SHOT = process.env.SHOTDIR || path.resolve(__dirname, '../../shots');
(async () => {
  const b = await chromium.launch(), t0 = Date.now();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'), { timeout: 180000 });
  await p.waitForFunction(() => typeof S !== 'undefined' && S && P, null, { timeout: 180000 });
  const shots = process.argv.includes('--shots');
  let fail = 0;
  const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };
  const ev = (fn, a) => p.evaluate(fn, a);
  const st = () => ev(() => ({ on: !!document.getElementById('intro'), i: INTRO ? INTRO.i : -1, txt: INTRO ? INTRO.el.querySelector('.ino-t').textContent : '', panel: PANEL ? panelEl.querySelector('h2').textContent : '', map: mapId(), x: P.x }));

  // 1. 測試裡預設不播
  let r = await ev(() => { newGame(); tutOpen(); const a = { intro: !!document.getElementById('intro'), panel: PANEL ? panelEl.querySelector('h2').textContent : '' }; closePanel(); return a; });
  ok(!r.intro && /西山道/.test(r.panel), 'ACT_FAST 下開新局不播開場，直接是西山道的開場面板');

  // 2. INTRO_ON：開新局先播開場，五張一張一張換，播完接開場面板
  await ev(() => { window.INTRO_ON = 1; newGame(); tutOpen(); });
  r = await st(); ok(r.on && r.i === 0 && !r.panel && r.map === 'xishan', '開新局：開場在播，開場面板還沒出來 ' + JSON.stringify(r));
  const seen = [];
  for (let i = 0; i < 5; i++) {
    await p.waitForTimeout(1100);
    r = await st(); seen.push(r.txt);
    if (shots) await p.screenshot({ path: `${SHOT}/intro_${i + 1}.png` });
    // 播放中按鍵不給遊戲：I 不開背包、方向鍵不走
    if (i === 1) { const x0 = r.x; await p.keyboard.press('KeyI'); await p.keyboard.press('ArrowRight'); const s2 = await st(); ok(!s2.panel && s2.x === x0 && s2.on, '播放中按 I、方向鍵：背包沒開、人沒走'); }
    await p.keyboard.press('Space');
  }
  ok(/天/.test(seen[0]) && /十二/.test(seen[0]) && /紅霧/.test(seen[1]) && /灰窯鎮/.test(seen[2]) && /渡陰關/.test(seen[2]) && /沒有人替你決定/.test(seen[3]) && /西邊山裡/.test(seen[4]), '五張依序：天裂神墜、三年後、灰窯與渡陰關、怎麼活、你是誰');
  r = await st(); ok(!r.on && /西山道/.test(r.panel), '播完：開場收掉、出西山道的開場面板 ' + r.panel);
  await ev(() => closePanel());

  // 3. 淡入中按一下：先整張出來，不跳過這張；點畫面換下一張；右下「跳過」直接結束
  await ev(() => { newGame(); tutOpen(); });
  await p.keyboard.press('Space'); r = await st(); ok(r.i === 0, '淡入中按空白：先整張出來，還是第 1 張');
  await p.waitForTimeout(1000); await p.mouse.click(640, 300); r = await st(); ok(r.i === 1, '點一下畫面：第 2 張');
  await p.locator('#intro .ino-k').click(); r = await st(); ok(!r.on && /西山道/.test(r.panel), '按「跳過」：開場收掉、直接出開場面板');
  await ev(() => closePanel());

  // 4. 說明頁「重看開場」：播，Esc 結束後回原地，不開面板、不動存檔
  r = await ev(() => { newGame(); closePanel(); helpPanel(); const b = [...panelEl.querySelectorAll('.opt')].find(x => /重看開場/.test(x.textContent)); b.click(); return { on: !!document.getElementById('intro'), map: mapId(), tut: !!S.tut }; });
  ok(r.on && r.map === 'wild' && !r.tut, '說明頁「重看開場」：在灰窯鎮也能重看');
  await p.waitForTimeout(1000); await p.keyboard.press('Escape'); r = await st();
  ok(!r.on && !r.panel && r.map === 'wild', 'Esc 結束：回到原地，沒開別的面板');

  // 5. 重走教學不播、重新整理讀檔不播
  r = await ev(() => { S.flags.tutDone = 1; closePanel(); retut(); return { on: !!document.getElementById('intro'), map: mapId(), tut: !!S.tut }; });
  ok(!r.on && r.map === 'xishan' && r.tut, '重走教學：回西山道，不播開場');
  await ev(() => save());
  await p.reload({ timeout: 180000 }); await p.waitForFunction(() => typeof S !== 'undefined' && S && P, null, { timeout: 180000 });
  await ev(() => { window.INTRO_ON = 1; });
  r = await st(); ok(!r.on && r.map === 'xishan', '重新整理讀檔：不播開場');

  ok(!errs.length, '沒有錯誤 ' + errs.slice(0, 3).join(' | '));
  console.log(`intro ${fail ? 'FAIL' : 'ok'}（${((Date.now() - t0) / 1000).toFixed(1)} 秒）`);
  await b.close(); process.exit(fail ? 1 : 0);
})();
