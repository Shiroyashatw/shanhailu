delete require.cache[require.resolve('./h.js')]; const H = require('./h.js');
const stats = (page) => page.evaluate(() => ({ 'SHL_STAGE.stats': Object.assign({}, SHL_STAGE.stats), 'SHL_WORLDMAP.stats()': SHL_WORLDMAP.stats(), 'SHL_INKLAND.stats()': SHL_INKLAND.stats(), stageLevel: SHL_STAGE.level(), inkStatus: SHL_WMAP_INK.status() }));
const force = async (page, wx) => { await page.evaluate((wx) => { SHL_TIME._force({ wx }); SHL._k.emit(); }, wx); await H.mapIdle(page); await page.waitForTimeout(800); };
async function run(page, fx, mark) {
  const R = { fx, clips: {} }, mk = mark || (() => 0);
  await H.boot(page, G.base, 20261202, fx ? '' : '&fx=0'); R.env = await H.env(page);
  await H.clickSel(page, '[data-testid=btn-leave]'); await H.mapIdle(page); await page.mouse.move(1270, 715);
  R.statsAtOpen = await stats(page);
  // 飛行
  let a = mk(); await H.fpsStart(page); const flights = []; const t0 = Date.now();
  while (Date.now() - t0 < 9000) {
    for (const b of ['btn-continent', 'btn-region']) {
      const s = Date.now(); await H.clickSel(page, '[data-testid=' + b + ']'); await page.mouse.move(1270, 715);
      let anim = null; for (;;) { const q = await page.evaluate(() => [SHL_WMAP.view().anim, SHL_WMAP_INK.busy()]); if (anim === null && !q[0]) anim = Date.now() - s; if (!q[0] && !q[1]) break; if (Date.now() - s > 15000) break; await page.waitForTimeout(16); }
      flights.push({ to: b === 'btn-continent' ? '看全大陸' : '回到我這裡（灰窯鎮）', animMs: anim, baseReadyMs: Date.now() - s }); await page.waitForTimeout(500);
    }
  }
  R.flight = await H.fpsStop(page); R.flight.flights = flights; R.flight.stats = await stats(page); R.clips.flight = [a, mk()];
  // 縮放
  a = mk(); await H.fpsStart(page); const t1 = Date.now(); let n = 0; const seq = ['＋', '＋', '－', '－', '－', '－', '＋', '＋'];
  while (Date.now() - t1 < 10000) { await H.clickText(page, '.wbtn.wz', seq[n % seq.length]); n++; await page.mouse.move(1270, 715); await page.waitForTimeout(450); }
  R.zoom = await H.fpsStop(page); R.zoom.steps = n; await H.mapIdle(page); R.zoom.stats = await stats(page); R.clips.zoom = [a, mk()];
  await H.clickSel(page, '[data-testid=btn-region]'); await H.mapIdle(page);
  for (const wx of ['rain', 'snow']) {
    await force(page, wx); const lab = await page.evaluate(() => document.querySelector('[data-testid=weather]').textContent);
    a = mk(); await H.fpsStart(page); await page.waitForTimeout(10000); R[wx + 'Idle'] = await H.fpsStop(page); R[wx + 'Idle'].weatherLabel = lab; R[wx + 'Idle'].stats = await stats(page); R.clips[wx] = [a, mk()];
    if (fx && !mark) await H.shot(page, 'S4_map_' + wx + '.png');
  }
  R.bench = await page.evaluate(() => SHL_STAGE.bench(30));
  return R;
}
const out = { item: 'S4', note: '世界地圖 FPS。FPS＝頁內 requestAnimationFrame 的間隔（avgFps＝幀數÷總時間；minFps1sWindow＝每 1 秒一窗的最低平均；minFpsInstant＝最長一幀換算；longFramesOver50ms＝間隔 >50 ms 的幀數）。fx_on＝預設（不帶 fx=0）、不錄影時量的，是主要數字；fx_off＝帶 ?fx=0 的對照；recorded＝錄短片那一趟同時量的（錄影本身吃 CPU，數字較低，僅供對照）。飛行＝輪流按「看全大陸」「回到我這裡」；縮放＝每 0.45 秒按一次 ＋／－（＋＋－－－－＋＋）；雨、雪＝用測試接口 SHL_TIME._force({wx}) 指定天況後閒置 10 秒。stats＝SHL_STAGE.stats（水墨舞台：base＝最近一次底圖重畫 ms）、SHL_WORLDMAP.stats()、SHL_INKLAND.stats()；bench＝SHL_STAGE.bench(30)。' };
out.fx_on = await run(page, true);
out.fx_off = await run(page, false);
const V = await H.video(G, (p, mark) => run(p, true, mark));
out.recorded = V.ret; out.videos = {};
for (const k of Object.keys(V.ret.clips)) { const c = V.ret.clips[k]; out.videos[k] = V.cut('S4_map_' + k + '.mp4', c[0] - 0.3, Math.min(c[1] + 0.3, c[0] + 11.5)); }
await page.goto('about:blank');
H.json('S4.json', out);
const row = (r) => ['flight', 'zoom', 'rainIdle', 'snowIdle'].map((k) => k + ' avg' + r[k].avgFps + ' min1s' + r[k].minFps1sWindow + ' minI' + r[k].minFpsInstant + ' long' + r[k].longFramesOver50ms).join(' | ');
return [row(out.fx_on), row(out.fx_off), row(out.recorded), JSON.stringify(out.fx_on.flight.flights), JSON.stringify(out.fx_on.snowIdle.stats), JSON.stringify(out.fx_on.bench), JSON.stringify(out.videos)].join('\n');
