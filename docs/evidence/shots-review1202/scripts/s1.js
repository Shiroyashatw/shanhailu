delete require.cache[require.resolve('./h.js')]; const H = require('./h.js');
await H.boot(page, G.base);
await page.click('[data-testid=btn-leave]'); await H.mapIdle(page);
const measure = () => page.evaluate(() => {
  const el = SHL_WMAP.mapEl(), F = el.getBoundingClientRect(), labs = [];
  el.querySelectorAll('.mlabel, .wlm, .wtitle, .here').forEach((e) => { const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return; const r = e.getBoundingClientRect(); if (!r.width || !e.textContent.trim()) return; labs.push({ cls: e.className, text: e.textContent.trim(), fontPx: parseFloat(cs.fontSize), x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), r }); });
  const inter = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  const where = (r) => (r.right <= F.left || r.left >= F.right || r.bottom <= F.top || r.top >= F.bottom) ? 'outside' : (r.left < F.left || r.right > F.right || r.top < F.top || r.bottom > F.bottom) ? 'clipped' : 'inside';
  labs.forEach((l) => { l.frame = where(l.r); });
  const vis = labs.filter((l) => l.frame !== 'outside'), pairs = [];
  for (let i = 0; i < vis.length; i++) for (let j = i + 1; j < vis.length; j++) { const a = inter(vis[i].r, vis[j].r); if (a > 0) pairs.push({ a: vis[i].text, b: vis[j].text, overlapPx2: Math.round(a) }); }
  const inv = new Set(); pairs.forEach((p) => { inv.add(p.a); inv.add(p.b); });
  const ui = Array.from(el.querySelectorAll('.wm-ctl, .wm-title, .wleg, .hintbox')).map((e) => ({ k: e.className, r: e.getBoundingClientRect() })).filter((u) => u.r.width); const uiHits = []; vis.forEach((l) => ui.forEach((u) => { if (inter(l.r, u.r) > 0) uiHits.push({ label: l.text, ui: u.k }); }));
  labs.forEach((l) => delete l.r);
  const byCls = {}; vis.forEach((l) => { const k = l.cls.split(' ')[0]; byCls[k] = (byCls[k] || 0) + 1; });
  return { view: SHL_WMAP.view(), mapFrame: { x: F.left, y: F.top, w: F.width, h: F.height }, labelsInDom: labs.length, labelsVisibleInFrame: vis.length, byClass: byCls,
    overlapPairs: pairs.length, labelsInvolvedInOverlap: inv.size, overlapDetail: pairs, labelsUnderMapUi: uiHits.length, labelsUnderMapUiDetail: uiHits,
    clippedByFrame: labs.filter((l) => l.frame === 'clipped').length, clippedDetail: labs.filter((l) => l.frame === 'clipped').map((l) => l.text), fullyOutsideFrame: labs.filter((l) => l.frame === 'outside').length,
    fontUnder16px: vis.filter((l) => l.fontPx < 16).length, fontSizes: vis.reduce((o, l) => { o[l.fontPx + 'px'] = (o[l.fontPx + 'px'] || 0) + 1; return o; }, {}), labels: labs,
    time: { t: SHL.state.t, clock: document.querySelector('[data-testid=clock]').textContent, phase: document.querySelector('[data-testid=phase]').textContent, weather: document.querySelector('[data-testid=weather]').textContent } };
});
const zoomTo = async (z) => { for (let i = 0; i < 12; i++) { const v = await page.evaluate(() => SHL_WMAP.view().z); if (v === z) break; await H.clickText(page, '.wbtn.wz', v < z ? '＋' : '－').catch(async () => { await page.evaluate((up) => { const b = document.querySelectorAll('.wbtn.wz'); b[up ? 1 : 0].click(); }, v < z); }); await page.mouse.move(1270, 715); await H.mapIdle(page); } };
const out = { item: 'S1', env: await H.env(page), note: '灰窯原，以灰窯鎮為中心（「回到我這裡」後按 －／＋ 到指定倍率），白天 08:00 晴。名字 DOM＝.mlabel（地點名）＋.wlm（地標字）＋.wtitle（區名）＋.here（此地牌）。畫在畫布（canvas）上的淡墨地名不是 DOM，沒有算進來。labelsUnderMapUi＝名字被地圖上的按鈕列／標題／圖例蓋到的數量（另外列，不算在名字互疊裡）。', zooms: {} };
for (const z of [4, 8, 16]) {
  await H.clickText(page, '.wbtn', '回到我這裡'); await H.mapIdle(page);
  await zoomTo(z); await H.mapIdle(page); await page.waitForTimeout(600);
  const m = await measure(); m.file = 'S1_map_z' + z + '.png'; await H.shot(page, m.file); out.zooms['z' + z] = m;
}
H.json('S1.json', out);
return Object.keys(out.zooms).map((k) => { const m = out.zooms[k]; return [k, m.view.z, m.labelsVisibleInFrame, m.overlapPairs, m.clippedByFrame, m.fullyOutsideFrame, m.fontUnder16px, m.labelsUnderMapUi, JSON.stringify(m.fontSizes), JSON.stringify(m.byClass)].join(' '); }).join('\n');
