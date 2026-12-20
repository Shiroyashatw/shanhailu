// 試玩主線：只用鍵盤與點擊（evaluate 只讀狀態）。新開局 → 找錢四海買乾餅 → 開背包吃 → 委託榜接榜 → 客棧住一晚 → 重新整理讀檔
const { chromium } = require('playwright');
const URL = 'file://' + require('path').resolve(__dirname, '../index.html');
const KEY = { '0,-1': 'ArrowUp', '0,1': 'ArrowDown', '-1,0': 'ArrowLeft', '1,0': 'ArrowRight' };
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };
// 下一步往哪走：避開人的 BFS（玩家看得見人，會繞過去）
const nextStep = ([x, y]) => {
  if (PANEL) return { panel: panelEl.querySelector('h2').textContent };
  const d = Math.abs(P.x - x) + Math.abs(P.y - y); if (d <= 1) return { done: 1 };
  const prev = new Int32Array(MW * MH).fill(-2), s = K(P.x, P.y), q = [s]; prev[s] = -1;
  for (let h = 0; h < q.length; h++) { const c = q[h], cx = c % MW, cy = (c / MW) | 0;
    for (const dd of DIRS) { const nx = cx + dd[0], ny = cy + dd[1]; if (!inb(nx, ny)) continue; const nk = K(nx, ny); if (prev[nk] !== -2) continue;
      if (Math.abs(nx - x) + Math.abs(ny - y) === 0) { let k = c; if (k === s) return { done: 1 }; while (prev[k] !== s) k = prev[k]; return { dx: k % MW - P.x, dy: ((k / MW) | 0) - P.y }; }
      if (!passable(nx, ny) || entAt(nx, ny)) continue; prev[nk] = c; q.push(nk); } }
  return { nopath: 1 };
};
async function walkTo(p, xy) {
  for (let g = 0; g < 400; g++) {
    const s = await p.evaluate(nextStep, xy); if (s.done) return true;
    if (s.panel) { await p.keyboard.press('Escape'); await p.keyboard.press('Space'); continue; }   // 撞到路人開了面板：關掉、等一下
    if (s.nopath) { await p.keyboard.press('Space'); continue; }
    await p.keyboard.press(KEY[s.dx + ',' + s.dy]); await p.waitForTimeout(90);
  }
  return false;
}
// 走到某人旁邊、撞他，他頭上冒出按鈕（act.js；他會走動，重試）
async function bump(p, def, re) {
  for (let i = 0; i < 10; i++) {
    const xy = await p.evaluate((def) => { const e = S.ents.find(e => e.def === def); return [e.x, e.y]; }, def);
    await walkTo(p, xy);
    const d = await p.evaluate((xy) => [xy[0] - P.x, xy[1] - P.y], xy);
    if (KEY[d.join(',')]) { await p.waitForTimeout(150); await p.keyboard.press(KEY[d.join(',')]); await p.waitForTimeout(200); }
    const t = await p.evaluate(() => HEAD && HEAD.e ? eName(HEAD.e) : PANEL && panelEl.querySelector('h2').textContent);
    if (t && re.test(t)) return true; if (t) await p.keyboard.press('Escape');
  }
  return false;
}
const title = (p) => p.evaluate(() => PANEL ? panelEl.querySelector('h2').textContent : '');
const opt = (p, txt) => p.locator('#panel .opt', { hasText: txt }).first().click();
const hb = (p, txt) => p.locator('#onmap .hb', { hasText: txt }).first().click();   // 人頭上的按鈕
const row = (p, side, name) => p.evaluate(([side, name]) => { const r = Array.from(panelEl.querySelectorAll('.gc[data-arg]')).find(b => b.dataset.arg[0] === side && b.getAttribute('aria-label') === name); return r && r.dataset.arg; }, [side, name]);
const bread = (p) => p.evaluate(() => P.inv.filter(i => i.id === 'bread').reduce((a, i) => a + i.n, 0));

(async () => {
  const t0 = Date.now(), b = await chromium.launch(), errs = [];
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });   // 跑條立刻完成（act.js）
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(URL); await p.waitForTimeout(600);   // 新瀏覽器沒有存檔，就是新開局
  ok(/./.test(await title(p)), '新開局有開場面板：' + await title(p));
  await p.keyboard.press('Escape');
  // 白天才開店：等到天亮後
  for (let i = 0; i < 40 && await p.evaluate(() => hour() < 8 || hour() >= 17); i++) { await p.keyboard.press('KeyR'); await p.waitForTimeout(100); if (await title(p)) await p.keyboard.press('Escape'); }

  ok(await bump(p, 'np_qian', /錢四海/), '撞錢四海，頭上出按鈕');
  await hb(p, '買賣'); await p.waitForTimeout(100);
  const g0 = await p.evaluate(() => P.gold), b0 = await bread(p), r = await row(p, 'b', '乾餅');
  ok(!!r, '店裡有乾餅'); await p.click(`#panel .gc[data-arg="${r}"]`); await p.keyboard.press('Enter'); await p.waitForTimeout(100);
  ok(await bread(p) === b0 + 1 && await p.evaluate(() => P.gold) < g0, `Enter 買下一個乾餅（${b0}→${await bread(p)}，銀 ${g0}→${await p.evaluate(() => P.gold)}）`);
  await p.keyboard.press('Escape');

  await p.keyboard.press('KeyI'); await p.waitForTimeout(100); ok(/背包/.test(await title(p)), 'I 開背包');
  const s0 = await p.evaluate(() => P.sat), ri = await p.evaluate(() => { const r = Array.from(panelEl.querySelectorAll('.gc[data-act="sel"]')).find(b => b.getAttribute('aria-label') === '乾餅'); return r.dataset.arg; });
  await p.click(`#panel .gc[data-arg="${ri}"]`); await p.waitForTimeout(80); await opt(p, '吃'); await p.waitForTimeout(100);
  ok(await p.evaluate(() => P.sat) > s0 && await bread(p) === b0, `吃乾餅：飽食 ${Math.round(s0)}→${Math.round(await p.evaluate(() => P.sat))}`);
  await p.keyboard.press('Escape');

  const bd = await p.evaluate(() => { for (let k = 0; k < MW * MH; k++) if (OB[k] === O.BOARD) return [k % MW, (k / MW) | 0]; });
  await walkTo(p, bd); const d = await p.evaluate((xy) => [xy[0] - P.x, xy[1] - P.y], bd); await p.keyboard.press(KEY[d.join(',')]); await p.waitForTimeout(200);
  ok(/委託榜/.test(await title(p)), '撞委託榜開面板');
  const q0 = await p.evaluate(() => S.quests.filter(q => q.status === 'active').length);
  await p.click('#panel .it[data-act="sel"]:not([data-arg^="bt:"])'); await p.waitForTimeout(80); const take = p.locator('#panel [data-act="take"]');
  if (await take.count()) { await take.first().click(); await p.waitForTimeout(100); ok(await p.evaluate(() => S.quests.filter(q => q.status === 'active').length) === q0 + 1, '揭榜後多一件進行中的委託'); }
  else ok(false, '委託榜第一列沒有揭榜鈕');
  await p.keyboard.press('Escape');

  ok(await bump(p, 'np_liu', /柳三娘/), '撞柳三娘，頭上出按鈕');
  const t1 = await p.evaluate(() => S.t), g1 = await p.evaluate(() => P.gold);
  await hb(p, '住宿'); await p.waitForTimeout(300); while (await title(p)) { await p.keyboard.press('Escape'); await p.waitForTimeout(100); }
  const t2 = await p.evaluate(() => S.t);   // 白天住只睡八個時辰（game.js sleepUntilMorning），晚上住睡到天亮
  ok(t2 - t1 >= 480 && await p.evaluate(() => P.hp === maxHp() && P.fat === 0) && await p.evaluate(() => P.gold) < g1, `住一晚：睡了 ${((t2 - t1) / 60).toFixed(1)} 小時，生命回滿、疲累歸零，銀 ${g1}→${await p.evaluate(() => P.gold)}`);

  const before = await p.evaluate(() => [P.gold, S.t, P.x, P.y, S.quests.filter(q => q.status === 'active').length].join());
  await p.reload(); await p.waitForTimeout(700); if (await title(p)) await p.keyboard.press('Escape');
  ok(await p.evaluate(() => [P.gold, S.t, P.x, P.y, S.quests.filter(q => q.status === 'active').length].join()) === before, '重新整理後讀回同一個進度 ' + before);

  ok(!errs.length, '沒有錯誤 ' + errs.join(' | '));
  console.log(`用時 ${((Date.now() - t0) / 1000).toFixed(1)} 秒`);
  await b.close(); process.exit(fail ? 1 : 0);
})();
