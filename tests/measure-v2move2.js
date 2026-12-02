/* 《山海錄》v2 大關② 第二輪量測（TA ②後續；light-shadow-spec v1.3 E8 補充、黃昏立牌染色；ta.md §10.3）。
 * 用法：node tests/measure-v2move2.js [--try=0xRRGGBB,...]   （--try：只試亮圈的後製前色，印出最終色，不寫檔）
 * 量法（E8 新量法）：同一張後製後的最終畫面（畫布讀回）。圈內＝亮圈中心 0.15–0.45 單位環帶的下半圈（螢幕下方那半），排除人物像素；
 *   圈外＝1.2–1.6 單位環帶，只取可走、暗（S×T＜0.30）的地面格（排除建築與其他亮源）；各取平均線性亮度，WCAG (L1+0.05)/(L2+0.05)。
 *   人物像素＝「人物照常」與「人物材質關掉（亮圈、腳影照舊）」兩張的差；主角常駐描邊量測時關掉（不算地面）。網點洞：站位都在開闊地，沒另外排除。
 *   身體中間調＝主角立牌像素裡亮度第 25–75 百分位的平均（排除輪廓與最暗像素）——pre-P12：人物還吃夜間 gain 與暗角，P12 之後要重量。
 * 站位：66×54（預設）＝ tanyao-66x54-layout.json camera_shots 的 target_world；另跑 &lay=44 用 spec 文字裡的 V06 (−12.5,−6.0)、V08 (−15.65,8.0)（44×36 的 camera_shots）。
 * 寫到 docs/evidence/v2-move2/ring_measure.txt（＋ ring_V06_66.png 等）。SwiftShader 無頭、1280×720。 */
'use strict';
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const { serve } = require('./lib-serve');
const ROOT = path.resolve(__dirname, '..'), OUT = path.join(ROOT, 'docs/evidence/v2-move2');
const TRY = (process.argv.find((a) => a.startsWith('--try=')) || '').slice(6).split(',').filter(Boolean).map((v) => parseInt(v, 16));
const noProbe = () => { let v; Object.defineProperty(window, 'SHL_STAGE3D', { configurable: true, get: () => v, set: (x) => { x.probe = () => {}; v = x; } }); };

// 在頁面裡跑：主角站 (x, z)，量一張
function measureAt([x, z, opt]) {
  const L = window.SHL_LOCAL3D, X = L._x, W = L._t.W(), cv = document.querySelector('[data-testid=stage3d]');
  L._t.place(x, z, 0); X.noPcLine = true; for (let i = 0; i < 3; i++) L._t.draw();
  const grab = () => { L._t.draw(); const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const g = c.getContext('2d'); g.drawImage(cv, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; };
  const A = grab(); const im = W.figI && W.figI.im, pm = W.pc.material; if (im) im.visible = false; pm.visible = false; const B = grab(); if (im) im.visible = true; pm.visible = true; X.noPcLine = false; L._t.draw();
  const w = cv.width, sx = cv.width / cv.getBoundingClientRect().width;
  const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }, lum = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  const isFig = (i) => Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) > 6;
  const E = L._e3, [OX, OZ] = window.SHL_STAGE3D_DATA.AREA.huiyao.gO || [22, 18], y0 = W.pc.position.y, ctr = X.scr(W, x, y0, z);
  const ring = (r0, r1, lower, groundOnly) => { const seen = new Set(), px = []; for (let r = r0; r <= r1 + 1e-9; r += 0.01) for (let a = 0; a < 360; a += 0.5) { const wx = x + r * Math.cos(a * Math.PI / 180), wz = z + r * Math.sin(a * Math.PI / 180), s = X.scr(W, wx, y0, wz);
    if (lower && s[1] <= ctr[1]) continue;
    if (groundOnly) { const c = Math.floor(wx + OX), rr = Math.floor(wz + OZ); if (!E.walkable(c, rr) || X.sun.shadeOf(W, wx, wz)[7] >= 0.30) continue; }
    const ix = Math.round(s[0] * sx), iy = Math.round(s[1] * sx); if (ix < 0 || iy < 0 || ix >= w || iy >= cv.height) continue; const i = (iy * w + ix) * 4; if (seen.has(i) || isFig(i)) continue; seen.add(i); px.push(i); } return px; };
  const avgL = (P) => P.reduce((q, i) => q + lum(A[i], A[i + 1], A[i + 2]), 0) / (P.length || 1), avgC = (P) => [0, 1, 2].map((k) => P.reduce((q, i) => q + A[i + k], 0) / (P.length || 1));
  const inn = ring(0.15, 0.45, true, false), out = ring(1.2, 1.6, false, true), Li = avgL(inn), Lo = avgL(out), ci = avgC(inn);
  const hsv = (c) => { const [r, g, b] = c.map((v) => v / 255), M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m; let h = 0; if (d) h = M === r ? 60 * (((g - b) / d) % 6) : M === g ? 60 * ((b - r) / d + 2) : 60 * ((r - g) / d + 4); if (h < 0) h += 360; return { h: Math.round(h * 10) / 10, s: Math.round((M ? d / M : 0) * 1000) / 1000, v: Math.round(M * 1000) / 1000 }; };
  // 主角立牌像素（畫面上主角那一塊的差）→ 身體中間調
  const fr = X.figRect(W, W.pc), body = []; for (let yy = Math.max(0, Math.floor(fr.y * sx)); yy < Math.min(cv.height, (fr.y + fr.h) * sx); yy++) for (let xx = Math.max(0, Math.floor(fr.x * sx)); xx < Math.min(w, (fr.x + fr.w) * sx); xx++) { const i = (yy * w + xx) * 4; if (isFig(i)) body.push(lum(A[i], A[i + 1], A[i + 2])); }
  body.sort((a, b) => a - b); const mid = body.slice(Math.floor(body.length * 0.25), Math.ceil(body.length * 0.75)), Lb = mid.reduce((q, v) => q + v, 0) / (mid.length || 1);
  const R2 = (v) => Math.round(v * 100) / 100, wc = (a, b) => R2((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05));
  return { at: [x, z], ringK: L._sun.state().ringK, nIn: inn.length, nOut: out.length, nBody: body.length, Lin: Math.round(Li * 10000) / 10000, Lout: Math.round(Lo * 10000) / 10000, inOut: wc(Li, Lo), rgbIn: ci.map(Math.round), hsvIn: hsv(ci), bodyIn: wc(Lb, Li), bodyOut: wc(Lb, Lo), Lbody: Math.round(Lb * 10000) / 10000, ctr: ctr.map(Math.round), ringColor: '#' + X.sun.CFG.RING.color.toString(16), k: X.sun.CFG.RING.k };
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = await serve(), base = 'http://127.0.0.1:' + srv.address().port + '/index.html?seed=7&fresh=1&origin=drifter&art=3e&fx=0';
  const browser = await chromium.launch(), errs = [];
  const open = async (q) => { const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }); await ctx.addInitScript(noProbe); const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(String(e))); await p.goto(base + (q || '')); await p.waitForSelector('[data-testid=town]'); await p.waitForFunction(() => window.SHL_LOCAL3D.on() && window.SHL_LOCAL3D._sun, null, { timeout: 30000 }); return p; };
  const at = (p, h) => p.evaluate((h) => { const S = window.SHL.state; S.t = Math.floor(S.t / 1440) * 1440 + h * 60; window.SHL_TIME._force({ wx: 'clear' }); window.SHL._k.emit(); }, h);
  const L66 = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/stage1/tanyao-66x54-layout.json'), 'utf8')).camera_shots;
  const p = await open(); await at(p, 22); await p.waitForTimeout(400);
  if (process.argv.includes('--search')) {   // 實機反推：後製前色（HSV 格點）× V06／V08，找最終色過驗收、圈內／圈外最接近 1.6 的
    const hsv2 = (h, s, v) => { const f = (n) => { const k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); }; return (Math.round(f(5) * 255) << 16) | (Math.round(f(3) * 255) << 8) | Math.round(f(1) * 255); };
    const out = [];
    for (const H of [20, 25, 30, 35, 40]) for (const S of [0.4, 0.5, 0.6, 0.7, 0.8]) for (const V of [0.5, 0.6, 0.7, 0.8, 0.9]) {
      const c = hsv2(H, S, V); await p.evaluate((c) => { window.SHL_LOCAL3D._x.sun.CFG.RING.color = c; }, c);
      const r = []; for (const v of L66.filter((q) => q.id === 'V06' || q.id === 'V08')) r.push(await p.evaluate(measureAt, [v.target_world[0], v.target_world[2]]));
      const ok = r.every((m) => m.rgbIn[0] > m.rgbIn[1] && m.rgbIn[1] > m.rgbIn[2] && m.hsvIn.h >= 30 && m.hsvIn.h <= 45 && m.hsvIn.s >= 0.12 && m.hsvIn.s <= 0.25 && m.inOut >= 1.45 && m.inOut <= 1.75);
      const line = '#' + c.toString(16).padStart(6, '0') + ' H' + H + ' S' + S + ' V' + V + ' ' + r.map((m) => m.inOut + ' rgb(' + m.rgbIn + ') H' + m.hsvIn.h + ' S' + m.hsvIn.s).join(' | ') + (ok ? '  OK' : '');
      out.push({ c, ok, err: r.reduce((q, m) => q + Math.abs(m.inOut - 1.6), 0), line }); if (ok) console.log(line);
    }
    const best = out.filter((q) => q.ok).sort((a, b) => a.err - b.err);
    fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, 'ring_color_search.txt'), '亮圈後製前色實機反推（k＝0.30；V06／V08 66×54；夜 22:00）：HSV 格點 5×5×5，每列＝候選色、兩個站位的 圈內/圈外、圈內最終 rgb、H、S；OK＝兩站位都過 R>G>B、H 30–45°、S 0.12–0.25、1.45–1.75\n' + out.map((q) => q.line).join('\n') + '\n\n選用（兩站位 |圈內/圈外−1.6| 和最小）：' + (best[0] ? best[0].line : '無') + '\n');
    console.log('BEST', best[0] && best[0].line); await browser.close(); srv.close(); return;
  }
  if (TRY.length) {
    for (const c of TRY) { await p.evaluate((c) => { window.SHL_LOCAL3D._x.sun.CFG.RING.color = c; }, c); for (const v of L66.filter((q) => q.id === 'V06' || q.id === 'V08')) console.log('0x' + c.toString(16), v.id, JSON.stringify(await p.evaluate(measureAt, [v.target_world[0], v.target_world[2]]))); }
    await browser.close(); srv.close(); return;
  }
  let txt = '亮圈與夜間主角量測（E8 新量法；k＝' + (await p.evaluate(() => window.SHL_LOCAL3D._x.sun.CFG.RING.k)) + '、後製前色 ' + (await p.evaluate(() => '#' + window.SHL_LOCAL3D._x.sun.CFG.RING.color.toString(16))) + '；夜 22:00、晴；SwiftShader 無頭、畫布 796×520）\n';
  txt += '欄位：圈內／圈外 WCAG（目標 1.6±0.15＝1.45–1.75；上限 1.8）、圈內平均 sRGB 與 HSV（驗收 R>G>B、H 30–45°、S 0.12–0.25）、身體中間調對圈內／圈外（≥3:1；pre-P12）、樣本像素數。ringK＝亮圈淡入量（0＝這格不夠暗、沒有亮圈）。\n\n';
  const row = (id, r) => id + '｜站 (' + r.at.join(', ') + ')｜ringK ' + r.ringK + '｜圈內/圈外 ' + r.inOut + '｜圈內 rgb(' + r.rgbIn.join(',') + ') H ' + r.hsvIn.h + '° S ' + r.hsvIn.s + ' V ' + r.hsvIn.v + '｜身體/圈內 ' + r.bodyIn + '、身體/圈外 ' + r.bodyOut + '（pre-P12）｜n 圈內 ' + r.nIn + '、圈外 ' + r.nOut + '、身體 ' + r.nBody + '\n';
  const res = {};
  txt += '[66×54（預設）camera_shots，全部在夜 22:00 量]\n';
  for (const v of L66) { const r = await p.evaluate(measureAt, [v.target_world[0], v.target_world[2]]); res['66_' + v.id] = r; txt += row(v.id + (v.mood === 'night' ? '（夜景鏡位）' : '（' + v.mood + ' 鏡位，改夜量）'), r);
    if (v.id === 'V06' || v.id === 'V08') await p.screenshot({ path: path.join(OUT, 'ring_' + v.id + '_66.png') }); }
  await p.context().close();
  const q = await open('&lay=44'); await at(q, 22); await q.waitForTimeout(400);
  txt += '\n[&lay=44（44×36 回歸模式）：spec 文字的 V06 (−12.5,−6.0)、V08 (−15.65,8.0)]\n';
  for (const [id, x, z] of [['V06', -12.5, -6.0], ['V08', -15.65, 8.0]]) { const r = await q.evaluate(measureAt, [x, z]); res['44_' + id] = r; txt += row(id, r); await q.screenshot({ path: path.join(OUT, 'ring_' + id + '_44.png') }); }
  await q.context().close();
  // 黃昏立牌染色驗收 (b)(c)：同一站位、同一姿勢，白天 10:00 與黃昏 18:00 的主角臉／衣服像素
  const d = await open(); const fig = async (h) => { await at(d, h); await d.waitForTimeout(300); return d.evaluate(() => {
    const L = window.SHL_LOCAL3D, X = L._x, W = L._t.W(), cv = document.querySelector('[data-testid=stage3d]'); L._t.place(-14.5, 5.5, 0); X.noPcLine = true; L._t.draw();
    const grab = () => { L._t.draw(); const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const g = c.getContext('2d'); g.drawImage(cv, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; };
    const A = grab(); W.pc.material.visible = false; const B = grab(); W.pc.material.visible = true; X.noPcLine = false; L._t.draw();
    const fr = X.figRect(W, W.pc), w = cv.width, px = []; for (let y = Math.floor(fr.y); y < fr.y + fr.h; y++) for (let x = Math.floor(fr.x); x < fr.x + fr.w; x++) { const i = (y * w + x) * 4; if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) > 6) px.push([x, y, A[i], A[i + 1], A[i + 2]]); }
    return { fr: [fr.x, fr.y, fr.w, fr.h].map(Math.round), px, s: L._sun.state() }; }); };
  const day = await fig(10), dusk = await fig(18), key = (q) => q[0] + ',' + q[1], DM = new Map(day.px.map((q) => [key(q), q]));
  const both = dusk.px.filter((q) => DM.has(key(q))), fr = day.fr, rel = (q) => (q[1] - fr[1]) / fr[3];
  const hsv = (r, g, b) => { r /= 255; g /= 255; b /= 255; const M = Math.max(r, g, b), m = Math.min(r, g, b), dd = M - m; let h = 0; if (dd) h = M === r ? 60 * (((g - b) / dd) % 6) : M === g ? 60 * ((b - r) / dd + 2) : 60 * ((r - g) / dd + 4); if (h < 0) h += 360; return [h, M ? dd / M : 0, M]; };
  const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }, lum = (q) => 0.2126 * lin(q[2]) + 0.7152 * lin(q[3]) + 0.0722 * lin(q[4]);
  // 臉＝立牌上緣往下 10–30% 裡、白天看起來是膚色（H 10–50°、S 0.2–0.7）的像素；衣服＝40–75% 的中間調（白天亮度第 25–75 百分位）
  const face = both.filter((q) => { const r = rel(q), D = DM.get(key(q)), h = hsv(D[2], D[3], D[4]); return r >= 0.10 && r <= 0.30 && h[0] >= 10 && h[0] <= 50 && h[1] >= 0.2 && h[1] <= 0.7; });
  const cl0 = both.filter((q) => rel(q) >= 0.40 && rel(q) <= 0.75).sort((a, b) => lum(DM.get(key(a))) - lum(DM.get(key(b)))), cl = cl0.slice(Math.floor(cl0.length * 0.25), Math.ceil(cl0.length * 0.75));
  const mean = (P, f) => P.reduce((s, q) => s + f(q), 0) / (P.length || 1);
  const fD = [2, 3, 4].map((k) => mean(face, (q) => DM.get(key(q))[k])), fK = [2, 3, 4].map((k) => mean(face, (q) => q[k])), hD = hsv(...fD), hK = hsv(...fK);
  const dh = Math.min(Math.abs(hD[0] - hK[0]), 360 - Math.abs(hD[0] - hK[0])), cRatio = mean(cl, (q) => lum(q)) / (mean(cl, (q) => lum(DM.get(key(q)))) || 1);
  res.dusk = { face: face.length, cloth: cl.length, faceDay: fD.map(Math.round), faceDusk: fK.map(Math.round), hsvDusk: hK.map((v, i) => Math.round(v * (i ? 1000 : 10)) / (i ? 1000 : 10)), hueDiff: Math.round(dh * 10) / 10, clothRatio: Math.round(cRatio * 1000) / 1000, warm: dusk.s.warm, tintScene: dusk.s.tintScene, tintFig: dusk.s.tintFig };
  txt += '\n[黃昏立牌染色（TINTC_WARM＝' + dusk.s.warm + '）；V10 站位 (−14.5, 5.5)（版面沒有 V10b，用 V10），白天 10:00 vs 黃昏 18:00 同一像素]\n';
  txt += 'uTintC_scene＝' + JSON.stringify(dusk.s.tintScene && dusk.s.tintScene.map((v) => Math.round(v * 1000) / 1000)) + '、uTintC_fig＝' + JSON.stringify(dusk.s.tintFig && dusk.s.tintFig.map((v) => Math.round(v * 1000) / 1000)) + '\n';
  txt += '(b) 臉（' + face.length + ' px）：白天 rgb(' + res.dusk.faceDay.join(',') + ') → 黃昏 rgb(' + res.dusk.faceDusk.join(',') + ')；黃昏 HSV V ' + res.dusk.hsvDusk[2] + '（≥0.35）、S ' + res.dusk.hsvDusk[1] + '（≤0.55）、色相差 ' + res.dusk.hueDiff + '°（≤15°）\n';
  txt += '(c) 衣服中間調（' + cl.length + ' px）亮度 黃昏／白天＝' + res.dusk.clothRatio + '（≥0.55）；輪廓色 #0d0c0a 畫在後製之後的 overlay，不乘 uTintC\n';
  await d.screenshot({ path: path.join(OUT, 'V10_dusk_tintc.png') });
  await d.context().close();
  if (errs.length) txt += '\npage error：' + JSON.stringify(errs.slice(0, 5)) + '\n';
  fs.writeFileSync(path.join(OUT, 'ring_measure.txt'), txt); fs.writeFileSync(path.join(OUT, 'ring_measure.json'), JSON.stringify(res, null, 1));
  console.log(txt);
  await browser.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(2); });
