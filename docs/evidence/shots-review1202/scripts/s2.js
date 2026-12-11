delete require.cache[require.resolve('./h.js')]; const H = require('./h.js');
await H.boot(page, G.base);
await page.click('[data-testid=btn-leave]'); await H.mapIdle(page);
await H.clickText(page, '.wbtn.wz', '－'); await page.mouse.move(1270, 715); await H.mapIdle(page);
const measure = () => page.evaluate(() => {
  const el = SHL_WMAP.mapEl(), D = SHL_DATA;
  const lines = Array.from(el.querySelectorAll('svg polyline')).filter((p) => / on /.test(' ' + p.getAttribute('class') + ' ') && /^wr /.test(p.getAttribute('class')));
  const segs = lines.map((p) => { const pts = p.getAttribute('points').trim().split(/\s+/).map((q) => q.split(',').map(Number)); let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return { cls: p.getAttribute('class'), pts: pts.length, len: Math.round(L * 100) / 100, a: pts[0], b: pts[pts.length - 1] }; });
  const total = segs.reduce((s, q) => s + q.len, 0), a = segs[0].a, b = segs[segs.length - 1].b, straight = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const arr = Array.from(el.querySelectorAll('.warr')), F = el.getBoundingClientRect();
  const bar = document.querySelector('.depart, [data-testid=depart], .scene-foot'); 
  return { view: SHL_WMAP.view(), segments: segs.length, warrCount: arr.length, warrVisibleInFrame: arr.filter((e) => { const r = e.getBoundingClientRect(); return getComputedStyle(e).display !== 'none' && r.right > F.left && r.left < F.right && r.bottom > F.top && r.top < F.bottom; }).length, warrSizePx: arr.length ? [arr[0].offsetWidth, arr[0].offsetHeight] : null,
    routeLenMapUnits: Math.round(total * 100) / 100, straightMapUnits: Math.round(straight * 100) / 100, ratio: Math.round(total / straight * 1000) / 1000, routeLenScreenPx: Math.round(total * SHL_WMAP.view().z), straightScreenPx: Math.round(straight * SHL_WMAP.view().z), segDetail: segs.map((s) => ({ cls: s.cls, len: s.len })),
    dest: SHL.state.dest || null };
});
const out = { item: 'S2', zNote: '預設 z8；目的地不在畫面內時再按「－」縮小一階（各張的 view.z 有記）', env: await H.env(page), note: '選了目的地、還沒按「前往」。z8。路線長度＝畫面上亮起的路線折線（svg polyline.wr.on，每段一條）逐點相加；直線距離＝第一段起點到最後一段終點；單位是輿圖座標（×倍率＝螢幕 px）。', routes: {} };
for (const [key, id, label] of [['fuzhao_2seg', 'fuzhao', '灰窯鎮→腐骨沼（清單舉的例子；main 上實際只有 2 段）'], ['jiku_3seg', 'jiku', '灰窯鎮→沉淵祭窟（經腐骨沼，3 段）'], ['chishi_3seg', 'chishi', '灰窯鎮→赤石廢礦（經野徑岔口、岔口路障，3 段）'], ['short_1seg', 'chakou', '灰窯鎮→野徑岔口（1 段）']]) {
  for (let k = 0; k < 3; k++) {
    const inF = await page.evaluate((id) => { const e = document.querySelector('[data-testid=node-' + id + ']'), F = SHL_WMAP.mapEl().getBoundingClientRect(); if (!e) return false; const r = e.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; return cx > F.left + 20 && cx < F.right - 20 && cy > F.top + 50 && cy < F.bottom - 20; }, id);
    if (inF) break; await H.clickText(page, '.wbtn.wz', '－'); await page.mouse.move(1270, 715); await H.mapIdle(page);
  }
  await H.clickSel(page, '[data-testid=node-' + id + ']'); await page.mouse.move(1270, 715); await H.mapIdle(page); await page.waitForTimeout(500);
  if (await page.evaluate(() => SHL.state.dest) !== id) throw new Error('dest not set ' + id);
  const m = await measure(); m.label = label; m.bar = await page.evaluate(() => { const b = Array.from(document.querySelectorAll('button')).find((q) => /^前往/.test(q.textContent.trim())); return b ? b.parentElement.innerText.replace(/\s+/g, ' ').slice(0, 200) : null; });
  m.file = 'S2_route_' + key + '.png'; await H.shot(page, m.file); out.routes[key] = m;
}
H.json('S2.json', out);
return Object.values(out.routes).map(m=>[m.label,m.segments,m.warrCount,m.warrVisibleInFrame,m.routeLenMapUnits,m.straightMapUnits,m.ratio,m.bar].join(' | ')).join('\n');
