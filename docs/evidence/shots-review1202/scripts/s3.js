delete require.cache[require.resolve('./h.js')]; const H = require('./h.js'); const fs = require('fs');
await H.boot(page, G.base);
await page.click('[data-testid=btn-leave]'); await H.mapIdle(page);
await H.clickText(page, '.wbtn.wz', '－'); await page.mouse.move(1270, 715); await H.mapIdle(page);
await page.evaluate(() => { window.__up = null; window.addEventListener('pointerup', () => { const t0 = performance.now(), R = window.__up = { t0, idle: null, redrawn: null, frames: 0 }; const f = () => { R.frames++; const c = document.querySelector('.wm-ink'); if (R.redrawn === null && c && !/translate\(-?[1-9]/.test(c.style.transform)) R.redrawn = performance.now() - t0; if (!SHL_WMAP_INK.busy() && !SHL_WMAP.view().anim) { R.idle = performance.now() - t0; return; } requestAnimationFrame(f); }; requestAnimationFrame(f); }, true); });
const snap = () => page.evaluate(() => { const c = document.querySelector('.wm-ink'), m = /translate\((-?[\d.]+)px,\s*(-?[\d.]+)px\)/.exec(c.style.transform || ''), F = SHL_WMAP.mapEl().getBoundingClientRect(); const dx = m ? +m[1] : 0, dy = m ? +m[2] : 0; return { dx, dy, blankGeom: Math.round((1 - Math.max(0, F.width - Math.abs(dx)) * Math.max(0, F.height - Math.abs(dy)) / (F.width * F.height)) * 1000) / 1000, busy: SHL_WMAP_INK.busy() }; });
const out = { item: 'S3', env: await H.env(page), note: 'z8。每一次先按「回到我這裡」，在地圖框中央按下滑鼠，以約 500 px/秒 拖 200／500 px；拖曳中約每 100 ms 截一張（實際時間見 tMs），拖到底停 300 ms 再放開，放開後連拍到底圖補齊。blankGeom＝由水墨畫布（.wm-ink，796×560，拖曳中只用 CSS 平移）的位移算出的未覆蓋面積比例；blankPixel＝截圖地圖框內顏色等於底紙色 rgb(236,229,212)（±3）的像素比例（由 PNG 算，存檔轉成 JPEG）。refillMs＝pointerup 到 SHL_WMAP_INK.busy() 變 false（頁內 rAF 量）；redrawnMs＝pointerup 到畫布平移歸零（＝新視角的第一張底圖畫上去）。', drags: [] };
const C = [651, 287];
for (const dist of [200, 500]) for (const [dn, ux, uy] of [['left', -1, 0], ['right', 1, 0], ['up', 0, -1], ['down', 0, 1]]) {
  await H.clickText(page, '.wbtn', '回到我這裡'); await page.mouse.move(1270, 715); await H.mapIdle(page); await page.waitForTimeout(300);
  const key = dn + dist, rec = { key, dir: dn, dragPx: dist, frames: [] };
  const sx = C[0] - ux * dist / 2, sy = C[1] - uy * dist / 2;
  await page.mouse.move(sx, sy); await page.mouse.down();
  const t0 = Date.now(); let moving = true;
  const shoot = async (ph) => { const t = Date.now() - t0, s = await snap(), buf = await page.screenshot({ type: 'png' }); const name = 'S3_' + key + '_' + String(rec.frames.length).padStart(2, '0') + '_' + ph + '.png'; fs.writeFileSync('s3png/' + name, buf); rec.frames.push(Object.assign({ file: 'S3_frames/' + name.replace('.png', '.jpg'), phase: ph, tMs: t, tAfterShotMs: Date.now() - t0 }, s)); };
  const mover = (async () => { const dur = dist * 2, st = Date.now(); for (;;) { const k = Math.min(1, (Date.now() - st) / dur); await page.mouse.move(sx + ux * dist * k, sy + uy * dist * k); if (k >= 1) break; await H.sleep(12); } moving = false; })();
  let next = 100;
  while (moving) { const now = Date.now() - t0; if (now >= next) { await shoot('drag'); next += 100; } else await H.sleep(5); }
  await mover; await H.sleep(300); await shoot('hold');
  rec.viewAtHold = await page.evaluate(() => SHL_WMAP.view());
  await page.mouse.up(); rec.releasedAtMs = Date.now() - t0;
  for (let i = 0; i < 12; i++) { await shoot('after'); const u = await page.evaluate(() => window.__up); if (u && u.idle !== null && i >= 1) break; }
  const u = await page.evaluate(() => window.__up); rec.refillMs = Math.round(u.idle); rec.redrawnMs = u.redrawn === null ? null : Math.round(u.redrawn); rec.rafFramesDuringRefill = u.frames;
  rec.maxBlankGeom = Math.max.apply(null, rec.frames.map((f) => f.blankGeom));
  out.drags.push(rec); await page.mouse.move(1270, 715);
}
fs.writeFileSync('s3.raw.json', JSON.stringify(out, null, 1));
return out.drags.map((d) => [d.key, d.frames.length, d.maxBlankGeom, d.refillMs, d.redrawnMs, JSON.stringify(d.frames.map((f) => f.phase[0] + f.tMs + ':' + f.dx + ',' + f.dy))].join(' ')).join('\n');
