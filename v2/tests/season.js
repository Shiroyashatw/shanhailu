// V2-C 四季與天候:季節名跟 SHL_TIME 一致、換季重畫地表、每種天候跑幾十格無錯、每格耗時、種子進存檔、預覽參數
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });   // 跑條立刻完成（act.js）
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForTimeout(400);
  const fail = [];
  const r = await p.evaluate(() => {
    closePanel(); const out = { seasons: [], wx: {} };
    const avg = () => { const c = GROUND[0], d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let r = 0, g = 0, bl = 0; for (let i = 0; i < d.length; i += 64) { r += d[i]; g += d[i + 1]; bl += d[i + 2]; } const n = d.length / 64; return [r / n | 0, g / n | 0, bl / n | 0]; };
    for (const s of [1, 2, 3, 0]) {   // 開局是春,先往後換,最後冬→春
      S.t = (s * 30 + 9) * 1440 + 600; const g0 = GROUND[0], t0 = performance.now(); draw(performance.now()); const ms = performance.now() - t0; refreshHUD();
      out.seasons.push({ s, seasonOf: SHL_TIME.seasonOf(S.t), hud: $('c-date').textContent, name: SHL_DATA.SEASONS[s], redrawn: GROUND[0] !== g0, rgb: avg(), firstFrameMs: Math.round(ms) });
    }
    for (const wx of SHL_DATA.TIME.WX_ORDER) {
      SHL_TIME._force({ wx }); WXT = -1; let worst = 0, tot = 0;
      for (let i = 0; i < 40; i++) { const t0 = performance.now(); draw(performance.now() + i * 16); const ms = performance.now() - t0; tot += ms; worst = Math.max(worst, ms); }
      refreshHUD(); out.wx[wx] = { avgMs: +(tot / 40).toFixed(2), worstMs: +worst.toFixed(2), hud: $('c-time').textContent };
    }
    SHL_TIME._force({});
    // 存檔:種子跟著存;舊存檔沒有種子會補上
    out.seedSaved = JSON.parse(serialize()).seed != null;
    const old = JSON.parse(serialize()); delete old.seed; loadState(old); WXT = -1; draw(performance.now());
    out.seedFilled = S.seed != null;
    return out;
  });
  for (const s of r.seasons) {
    if (s.seasonOf !== s.s || !s.hud.includes(s.name)) fail.push('季節名不符 ' + JSON.stringify(s));
    if (!s.redrawn) fail.push('換季沒重畫 ' + s.s);
  }
  for (let i = 0; i < 4; i++) if (r.seasons[i].rgb.join() === r.seasons[(i + 3) % 4].rgb.join()) fail.push('換季地表顏色沒變 ' + r.seasons[i].s);
  console.log('每格耗時（只記錄；毫秒看機器快慢，不當門檻）：' + Object.entries(r.wx).map(([k, v]) => `${k} 平均 ${v.avgMs}／最慢 ${v.worstMs} ms`).join('、'));
  for (const k in r.wx) { if (!r.wx[k].hud.includes(SHL_WX(k))) fail.push('HUD 天候不符 ' + k); }
  if (!r.seedSaved || !r.seedFilled) fail.push('種子沒進存檔或沒補上');
  function SHL_WX(k) { return { clear: '晴', overcast: '陰', rain: '雨', downpour: '大雨', fog: '霧', heavyfog: '大霧', snow: '雪', blizzard: '大雪' }[k]; }
  console.log(JSON.stringify(r.seasons));
  console.log(JSON.stringify(r.wx));
  // 預覽參數:直接開冬天大雪的夜裡,不寫入存檔
  await p.goto(url + '?season=冬&wx=blizzard&hour=22'); await p.waitForTimeout(600);
  const pv = await p.evaluate(() => { localStorage.setItem(SAVE_KEY, 'KEEP'); save(); return { season: SHL_TIME.seasonOf(S.t), wx: SHL_TIME.weatherHere(S.t), hour: Math.floor(S.t % 1440 / 60), kept: localStorage.getItem(SAVE_KEY) === 'KEEP', hud: $('c-time').textContent + ' ' + $('c-date').textContent }; });
  console.log('preview', JSON.stringify(pv));
  if (pv.season !== 3 || pv.wx !== 'blizzard' || pv.hour !== 22 || !pv.kept) fail.push('預覽參數不對 ' + JSON.stringify(pv));
  console.log('ERRS', JSON.stringify(errs.slice(0, 8)));
  console.log(fail.length || errs.length ? 'FAIL ' + JSON.stringify(fail) : 'OK');
  await b.close();
  process.exit(fail.length || errs.length ? 1 : 0);
})();
