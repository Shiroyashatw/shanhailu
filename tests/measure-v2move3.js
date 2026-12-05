/* 《山海錄》v2 大關② 第三輪量測（PR #58；TA 對 8a4fb66 的審查 ta.md §11.10、light-shadow-spec v1.6）。
 * 用法：node tests/measure-v2move3.js   → docs/evidence/v2-move3/（ring_measure.txt／.json、ring_*.png、v10b_*.txt／.png）
 * ・亮圈（E8 新量法，同 tests/measure-v2move2.js）：66×54 camera_shots 全部（夜 22:00），正式＝V06 (−20.5,−11.0)、V08 (−26.65,13.0)；&lay=44 的 V06／V08 回歸。
 *   每站多記：圈外候選像素被排除的原因（不可走／亮格 S×T≥0.30／畫面外／人物）、站位格可不可走、主角可見比例。
 *   圈外 n＝0 的站（V04／V05／V12）：從原站往外找最近的「可走、ringK＝1、圈外 n≥200」的格當替代站。
 *   V09／V11：射線找出蓋在亮圈上的網格；實驗＝把那些網格藏起來再量一次；另找最近可走的替代站。
 * ・V10b (−0.5,1.5) 黃昏 18:00：shGrid 的 S、主角 alpha、vFx.x（主角 uFx.x＝著色器的 vFx.x）暗格與亮燈格各一次；pre-P12 代理值（衣服比、臉 RGB；白天 10:00 同像素）。
 *   量時：地名牌、hover、點擊標記都不在 WebGL 畫布上（DOM），量的是畫布讀回；主角常駐描邊關掉（X.noPcLine）；hover 清空。
 * SwiftShader 無頭、1280×720、?art=3e&fx=0。 */
'use strict';
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const { serve } = require('./lib-serve');
const ROOT = path.resolve(__dirname, '..'), OUT = path.join(ROOT, 'docs/evidence/v2-move3');
const noProbe = () => { let v; Object.defineProperty(window, 'SHL_STAGE3D', { configurable: true, get: () => v, set: (x) => { x.probe = () => {}; v = x; } }); };

// 頁面裡：主角站 (x, z)，量一張（E8 新量法）；hide＝量前藏起來的網格 uuid
function measureAt([x, z, hide]) {
  const L = window.SHL_LOCAL3D, X = L._x, W = L._t.W(), cv = document.querySelector('[data-testid=stage3d]'), hid = [];
  if (hide) W.scene.traverse((o) => { if (hide.includes(o.uuid) && o.visible) { o.visible = false; hid.push(o); } });
  L._t.place(x, z, 0); X.noPcLine = true; for (let i = 0; i < 3; i++) L._t.draw();
  const grab = () => { L._t.draw(); const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const g = c.getContext('2d'); g.drawImage(cv, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; };
  const A = grab(); const im = W.figI && W.figI.im, pm = W.pc.material; if (im) im.visible = false; pm.visible = false; const B = grab(); if (im) im.visible = true; pm.visible = true;
  const vis = L._t.vis ? L._t.vis().frac : null; X.noPcLine = false; hid.forEach((o) => (o.visible = true)); L._t.draw();
  const w = cv.width, sx = cv.width / cv.getBoundingClientRect().width;
  const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }, lum = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  const isFig = (i) => Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) > 6;
  const E = L._e3, [OX, OZ] = window.SHL_STAGE3D_DATA.AREA.huiyao.gO || [22, 18], y0 = W.pc.position.y, ctr = X.scr(W, x, y0, z), why = { off: 0, wall: 0, bright: 0, fig: 0 };
  const ring = (r0, r1, lower, groundOnly) => { const seen = new Set(), px = []; for (let r = r0; r <= r1 + 1e-9; r += 0.01) for (let a = 0; a < 360; a += 0.5) { const wx = x + r * Math.cos(a * Math.PI / 180), wz = z + r * Math.sin(a * Math.PI / 180), s = X.scr(W, wx, y0, wz);
    if (lower && s[1] <= ctr[1]) continue;
    const ix = Math.round(s[0] * sx), iy = Math.round(s[1] * sx); if (ix < 0 || iy < 0 || ix >= w || iy >= cv.height) { if (groundOnly) why.off++; continue; } const i = (iy * w + ix) * 4; if (seen.has(i)) continue; seen.add(i);
    if (groundOnly) { const c = Math.floor(wx + OX), rr = Math.floor(wz + OZ); if (!E.walkable(c, rr)) { why.wall++; continue; } if (X.sun.shadeOf(W, wx, wz)[7] >= 0.30) { why.bright++; continue; } }
    if (isFig(i)) { if (groundOnly) why.fig++; continue; } px.push(i); } return px; };
  const avgL = (P) => P.reduce((q, i) => q + lum(A[i], A[i + 1], A[i + 2]), 0) / (P.length || 1), avgC = (P) => [0, 1, 2].map((k) => P.reduce((q, i) => q + A[i + k], 0) / (P.length || 1));
  const inn = ring(0.15, 0.45, true, false), out = ring(1.2, 1.6, false, true), Li = avgL(inn), Lo = avgL(out), ci = avgC(inn);
  const hsv = (c) => { const [r, g, b] = c.map((v) => v / 255), M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m; let h = 0; if (d) h = M === r ? 60 * (((g - b) / d) % 6) : M === g ? 60 * ((b - r) / d + 2) : 60 * ((r - g) / d + 4); if (h < 0) h += 360; return { h: Math.round(h * 10) / 10, s: Math.round((M ? d / M : 0) * 1000) / 1000, v: Math.round(M * 1000) / 1000 }; };
  const fr = X.figRect(W, W.pc), body = []; for (let yy = Math.max(0, Math.floor(fr.y * sx)); yy < Math.min(cv.height, (fr.y + fr.h) * sx); yy++) for (let xx = Math.max(0, Math.floor(fr.x * sx)); xx < Math.min(w, (fr.x + fr.w) * sx); xx++) { const i = (yy * w + xx) * 4; if (isFig(i)) body.push(lum(A[i], A[i + 1], A[i + 2])); }
  body.sort((a, b) => a - b); const mid = body.slice(Math.floor(body.length * 0.25), Math.ceil(body.length * 0.75)), Lb = mid.reduce((q, v) => q + v, 0) / (mid.length || 1);
  const R2 = (v) => Math.round(v * 100) / 100, wc = (a, b) => R2((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05));
  return { at: [x, z], cell: [Math.floor(x + OX), Math.floor(z + OZ)], walk: E.walkable(Math.floor(x + OX), Math.floor(z + OZ)), vis: vis === null ? null : Math.round(vis * 100) / 100, ringK: L._sun.state().ringK, nIn: inn.length, nOut: out.length, why, nBody: body.length,
    Lin: Math.round(Li * 10000) / 10000, Lout: Math.round(Lo * 10000) / 10000, inOut: out.length ? wc(Li, Lo) : null, rgbIn: ci.map(Math.round), hsvIn: hsv(ci), bodyIn: wc(Lb, Li), bodyOut: out.length ? wc(Lb, Lo) : null, Lbody: Math.round(Lb * 10000) / 10000 };
}
// 頁面裡：射線從鏡頭打到主角腳下 5 點，回傳蓋在地面前面的網格（uuid、外框、高度）
function coverAt([x, z]) {
  const L = window.SHL_LOCAL3D, X = L._x, T = X.T(), W = L._t.W(); L._t.place(x, z, 0); for (let i = 0; i < 3; i++) L._t.draw();
  const rc = new T.Raycaster(), hit = new Map();
  for (const [dx, dz] of [[0, 0], [0.3, 0], [0, 0.3], [-0.3, 0], [0, -0.3]]) { const v = new T.Vector3(x + dx, W.pc.position.y + 0.02, z + dz).project(W.cam); rc.setFromCamera({ x: v.x, y: v.y }, W.cam);
    rc.intersectObjects(W.scene.children, true).filter((o) => o.object.visible && !o.object.userData.o3ov && o.object !== W.pc && o.point.y > W.pc.position.y + 0.03).forEach((o) => { const g = o.object.geometry; g.computeBoundingBox(); const b = g.boundingBox, q = hit.get(o.object.uuid) || { uuid: o.object.uuid, bb: [b.min.toArray(), b.max.toArray()].map((a) => a.map((v) => Math.round(v * 10) / 10)), mat: o.object.material.type, ys: [], n: [] }; q.ys.push(Math.round(o.point.y * 100) / 100); q.n.push(o.face && o.face.normal.toArray().map((v) => Math.round(v * 100) / 100).join(',')); hit.set(o.object.uuid, q); }); }
  return Array.from(hit.values());
}
// 頁面裡：V10b 量測（暗格、亮燈格的 vFx.x；主角像素讀回）
function figAt([x, z]) {
  const L = window.SHL_LOCAL3D, X = L._x, W = L._t.W(), cv = document.querySelector('[data-testid=stage3d]'), G = L._sun.grid(), [OX, OZ] = window.SHL_STAGE3D_DATA.AREA.huiyao.gO;
  if (L._hint && L._hint.hover) L._hint.hover(null);
  L._t.place(x, z, 0); X.noPcLine = true; L._t.draw();
  const grab = () => { L._t.draw(); const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const g = c.getContext('2d'); g.drawImage(cv, 0, 0); return { d: g.getImageData(0, 0, c.width, c.height).data, url: c.toDataURL('image/png'), c }; };
  const A = grab(); W.pc.material.visible = false; const B = grab(); W.pc.material.visible = true; X.noPcLine = false; L._t.draw();
  const fr = X.figRect(W, W.pc), w = cv.width, px = []; for (let y = Math.floor(fr.y); y < fr.y + fr.h; y++) for (let xx = Math.floor(fr.x); xx < fr.x + fr.w; xx++) { const i = (y * w + xx) * 4; if (Math.abs(A.d[i] - B.d[i]) + Math.abs(A.d[i + 1] - B.d[i + 1]) + Math.abs(A.d[i + 2] - B.d[i + 2]) > 6) px.push([xx, y, A.d[i], A.d[i + 1], A.d[i + 2]]); }
  const c = Math.floor(x + OX), r = Math.floor(z + OZ), z4 = document.createElement('canvas'), m = 12; z4.width = (fr.w + 2 * m) * 4; z4.height = (fr.h + 2 * m) * 4; const g4 = z4.getContext('2d'); g4.imageSmoothingEnabled = false; g4.drawImage(A.c, fr.x - m, fr.y - m, fr.w + 2 * m, fr.h + 2 * m, 0, 0, z4.width, z4.height);   // 主角附近 ×4
  return { crop: z4.toDataURL('image/png'), fr: [fr.x, fr.y, fr.w, fr.h].map(Math.round), px, s: L._sun.state(), S: G.g[(r - G.r0) * G.w + (c - G.c0)], alpha: W.pc.userData.alpha === undefined ? 1 : W.pc.userData.alpha, uFx: W.pc.material.uniforms.uFx.value.toArray(), fx: Array.from(X.sun.shadeOf(W, x, z)), url: A.url };
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = await serve(), base0 = 'http://127.0.0.1:' + srv.address().port + '/index.html?seed=7&fresh=1&origin=drifter&art=3e';
  const browser = await chromium.launch(), errs = [];
  const open = async (q) => { const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }); await ctx.addInitScript(noProbe); const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(String(e))); await p.goto(base0 + (q === '&fx=1' ? '' : '&fx=0' + (q || ''))); await p.waitForSelector('[data-testid=town]'); await p.waitForFunction(() => window.SHL_LOCAL3D.on() && window.SHL_LOCAL3D._sun, null, { timeout: 30000 }); return p; };
  const at = async (p, h) => { await p.evaluate((h) => { const S = window.SHL.state; S.t = Math.floor(S.t / 1440) * 1440 + h * 60; window.SHL_TIME._force({ wx: 'clear' }); window.SHL._k.emit(); }, h); await p.waitForTimeout(400); };
  const L66 = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/stage1/tanyao-66x54-layout.json'), 'utf8')).camera_shots;
  const res = {}, R = (v) => (v === null ? '—' : v);
  const row = (id, r) => id + '｜站 (' + r.at.join(', ') + ') 格 (' + r.cell.join(',') + ')' + (r.walk ? '' : ' 不可走') + '｜主角可見 ' + R(r.vis) + '｜ringK ' + r.ringK + '｜圈內/圈外 ' + R(r.inOut) + '｜圈內 rgb(' + r.rgbIn.join(',') + ') H ' + r.hsvIn.h + '° S ' + r.hsvIn.s + '｜身體/圈內 ' + r.bodyIn + '、身體/圈外 ' + R(r.bodyOut) + '（pre-P12）｜n 圈內 ' + r.nIn + '、圈外 ' + r.nOut + '（圈外排除：不可走 ' + r.why.wall + '、亮格 ' + r.why.bright + '、畫面外 ' + r.why.off + '、人物 ' + r.why.fig + '）\n';
  let txt = '亮圈量測（第三輪；E8 新量法；k＝0.30、後製前色 #e6b045〔實作參數〕；夜 22:00、晴；SwiftShader 無頭、畫布 796×520）\n' +
    '量法：圈內＝亮圈中心 0.15–0.45 單位環帶的下半圈（排除人物像素）；圈外＝1.2–1.6 單位環帶、只取可走且暗（S×T＜0.30）的地面格；平均線性亮度，WCAG (L1+0.05)/(L2+0.05)。圈外 n＝0 時圈內/圈外記「—」（不再當 Lout＝0 算）。\n' +
    '欄位多了：站位格是否可走、主角可見比例（L._t.vis）、圈外候選被排除的原因。\n\n[66×54（預設、正式）camera_shots，全部在夜 22:00 量]\n';
  const p = await open(); await at(p, 22);
  for (const v of L66) { const r = await p.evaluate(measureAt, [v.target_world[0], v.target_world[2]]); res['66_' + v.id] = r; txt += row(v.id + '（' + v.mood + ' 鏡位）', r);
    if (v.id === 'V06' || v.id === 'V08') await p.screenshot({ path: path.join(OUT, 'ring_' + v.id + '_66.png') }); }
  // 圈外 n＝0：最近的替代站（可走、ringK＝1、圈外 n≥200），由近到遠
  txt += '\n[圈外 n＝0 的站：替代站（從原站往外 0.5 格一圈一圈找最近的「格可走、ringK＝1、圈外 n≥200」；格心 +0.5）]\n';
  const alt = async (id, x0, z0) => { const c = []; for (let dz = -8; dz <= 8; dz++) for (let dx = -8; dx <= 8; dx++) c.push([Math.floor(x0 + dx) + 0.5, Math.floor(z0 + dz) + 0.5]); c.sort((a, b) => Math.hypot(a[0] - x0, a[1] - z0) - Math.hypot(b[0] - x0, b[1] - z0));
    for (const [x, z] of c) { const ok = await p.evaluate(([x, z]) => { const L = window.SHL_LOCAL3D, X = L._x, W = L._t.W(), [OX, OZ] = window.SHL_STAGE3D_DATA.AREA.huiyao.gO; return L._e3.walkable(Math.floor(x + OX), Math.floor(z + OZ)) && X.sun.shadeOf(W, x, z)[7] < 0.30; }, [x, z]); if (!ok) continue;
      const r = await p.evaluate(measureAt, [x, z]); if (r.ringK === 1 && r.nOut >= 200) { r.dist = Math.round(Math.hypot(x - x0, z - z0) * 100) / 100; return r; } } return null; };
  for (const id of ['V04', 'V05', 'V12', 'V09', 'V11']) { const v = L66.find((q) => q.id === id), r = await alt(id, v.target_world[0], v.target_world[2]); res['alt_' + id] = r;
    txt += r ? row(id + ' 替代站（離原站 ' + r.dist + ' 單位）', r) : id + '：±8 格內找不到替代站\n';
    if (r) { await p.screenshot({ path: path.join(OUT, 'ring_' + id + '_alt.png') }); } }
  // V09／V11：蓋住亮圈的是什麼；藏起來再量
  txt += '\n[V09／V11：ringK＝1 卻幾乎沒有圈——射線找蓋在主角腳下的網格，藏起來再量]\n';
  for (const id of ['V09', 'V11']) { const v = L66.find((q) => q.id === id), x = v.target_world[0], z = v.target_world[2], cov = await p.evaluate(coverAt, [x, z]), r = await p.evaluate(measureAt, [x, z, cov.map((q) => q.uuid)]); res['cover_' + id] = { cov, r };
    txt += id + '：蓋在腳下的網格 ' + cov.length + ' 個：' + cov.map((q) => q.mat + ' 外框 ' + JSON.stringify(q.bb) + ' 打到高度 ' + JSON.stringify(q.ys) + ' 法向 ' + JSON.stringify(Array.from(new Set(q.n)))).join('；') + '\n  藏起來後：' + row(id + '（藏）', r); }
  await p.context().close();
  const q = await open('&lay=44'); await at(q, 22);
  txt += '\n[&lay=44（44×36 回歸模式）：V06 (−12.5,−6.0)、V08 (−15.65,8.0)]\n';
  for (const [id, x, z] of [['V06', -12.5, -6.0], ['V08', -15.65, 8.0]]) { const r = await q.evaluate(measureAt, [x, z]); res['44_' + id] = r; txt += row(id, r); await q.screenshot({ path: path.join(OUT, 'ring_' + id + '_44.png') }); }
  await q.context().close();
  fs.writeFileSync(path.join(OUT, 'ring_measure.txt'), txt); fs.writeFileSync(path.join(OUT, 'ring_measure.json'), JSON.stringify(res, null, 1)); console.log(txt);

  // ===== V10b (−0.5,1.5)：黃昏 vFx.x（暗格與亮燈格）＋pre-P12 代理值 =====
  const d = await open(); const V10B = [-0.5, 1.5], LITC = [-0.5, 3.5];   // 亮燈格＝V10b 往南 2 格（S＝1、lit 1；用 shGrid／night_lit 找的最近一格）
  const png = (url, n) => fs.writeFileSync(path.join(OUT, n), Buffer.from(url.split(',')[1], 'base64'));
  await at(d, 10); const day = await d.evaluate(figAt, V10B); png(day.url, 'v10b_day_canvas.png');
  await at(d, 18); const dusk = await d.evaluate(figAt, V10B); png(dusk.url, 'v10b_dusk_canvas.png'); png(dusk.crop, 'v10b_dusk_x4.png'); png(day.crop, 'v10b_day_x4.png'); const lit = await d.evaluate(figAt, LITC);
  // 過場中：黃昏→夜 3.0 s 的中段，uFigGain 插值
  const key = (q) => q[0] + ',' + q[1], DM = new Map(day.px.map((q) => [key(q), q])), both = dusk.px.filter((q) => DM.has(key(q))), fr = day.fr, rel = (q) => (q[1] - fr[1]) / fr[3];
  const hsv = (r, g, b) => { r /= 255; g /= 255; b /= 255; const M = Math.max(r, g, b), m = Math.min(r, g, b), dd = M - m; let h = 0; if (dd) h = M === r ? 60 * (((g - b) / dd) % 6) : M === g ? 60 * ((b - r) / dd + 2) : 60 * ((r - g) / dd + 4); if (h < 0) h += 360; return [h, M ? dd / M : 0, M]; };
  const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }, lum = (q) => 0.2126 * lin(q[2]) + 0.7152 * lin(q[3]) + 0.0722 * lin(q[4]);
  const face = both.filter((q) => { const r = rel(q), D = DM.get(key(q)), h = hsv(D[2], D[3], D[4]); return r >= 0.10 && r <= 0.30 && h[0] >= 10 && h[0] <= 50 && h[1] >= 0.2 && h[1] <= 0.7; });
  const cl0 = both.filter((q) => rel(q) >= 0.40 && rel(q) <= 0.75).sort((a, b) => lum(DM.get(key(a))) - lum(DM.get(key(b)))), cl = cl0.slice(Math.floor(cl0.length * 0.25), Math.ceil(cl0.length * 0.75));
  const mean = (P, f) => P.reduce((s, q) => s + f(q), 0) / (P.length || 1);
  const fD = [2, 3, 4].map((k) => mean(face, (q) => DM.get(key(q))[k])), fK = [2, 3, 4].map((k) => mean(face, (q) => q[k])), hD = hsv(...fD), hK = hsv(...fK);
  const dh = Math.min(Math.abs(hD[0] - hK[0]), 360 - Math.abs(hD[0] - hK[0])), cRatio = mean(cl, (q) => lum(q)) / (mean(cl, (q) => lum(DM.get(key(q)))) || 1);
  const r3 = (v) => Math.round(v * 1000) / 1000;
  const V = { S: dusk.S, alpha: dusk.alpha, vFx_dark: dusk.uFx[0], fx_dark: dusk.fx, vFx_lit: lit.uFx[0], fx_lit: lit.fx, S_lit: lit.S, figGain: dusk.s.figGain, warm: dusk.s.warm, faceN: face.length, clothN: cl.length, faceDay: fD.map(Math.round), faceDusk: fK.map(Math.round), hsvDusk: [Math.round(hK[0] * 10) / 10, r3(hK[1]), r3(hK[2])], hueDiff: Math.round(dh * 10) / 10, clothRatio: r3(cRatio), dayFigGain: day.s.figGain, vFx_day: day.uFx[0] };
  let t2 = 'V10b (−0.5, 1.5) 廣場中心：黃昏 18:00（晴）；pre-P12（人物還在後製前畫，吃黃昏調色與暗角）\n' +
    '量時：主角用 L._t.place 放上去（沒有點擊標記）、hover 清空、主角常駐描邊關掉；讀的是 WebGL 畫布（地名牌、hover 框是 DOM，不在畫布上）。v10b_*_canvas.png＝同一張讀回、v10b_*_x4.png＝主角附近放大 4 倍。\n\n' +
    'shGrid：V10b 格 S＝' + V.S + '（1＝受光）；主角 alpha＝' + V.alpha + '；uFigGain＝' + V.figGain + '、TINTC_WARM＝' + V.warm + '\n' +
    'vFx.x（主角 uFx.x，頂點著色器原樣傳給 vFx）：黃昏暗格 V10b（S×T＝' + r3(V.fx_dark[7]) + '）＝' + r3(V.vFx_dark) + '；黃昏亮燈格 (' + LITC.join(', ') + ')（S＝' + V.S_lit + '、S×T＝' + r3(V.fx_lit[7]) + '）＝' + r3(V.vFx_lit) + '（預期都 0.65＝0.35×1.86）\n' +
    '對照：白天 10:00 V10b vFx.x＝' + r3(V.vFx_day) + '（uFigGain ' + V.dayFigGain + '）\n\n' +
    'pre-P12 代理值（白天 10:00 與黃昏 18:00 同一像素；臉＝立牌上緣 10–30% 裡白天是膚色的像素，衣服＝40–75% 的中間調）：\n' +
    '  衣服比（黃昏÷白天，線性亮度）＝' + V.clothRatio + '（TA 預期 ≈0.46±0.03）；衣服 ' + V.clothN + ' px\n' +
    '  臉 RGB：白天 (' + V.faceDay.join(',') + ') → 黃昏 (' + V.faceDusk.join(',') + ')（TA 預期 ≈(90,51,31)）；臉 ' + V.faceN + ' px\n' +
    '  參考（照量照報，P12 前不判）：黃昏臉 HSV V ' + V.hsvDusk[2] + '、S ' + V.hsvDusk[1] + '、色相差 ' + V.hueDiff + '°（v1.6 驗收門檻 V≥0.35、黃昏臉 S≤0.60、色相差 ≤15°、衣服 ≥0.55——P12 後才是真正的 (b)(c)）\n';
  // 過場插值：黃昏→夜（要開特效才有 3.0 s 過場；&fx=0 是硬切），另開一頁
  await d.context().close(); const f = await open('&fx=1'); await at(f, 18);
  await f.evaluate(() => { const S = window.SHL.state; S.t = Math.floor(S.t / 1440) * 1440 + 21 * 60; window.SHL._k.emit(); });
  const mid = []; for (let i = 0; i < 6; i++) { await f.waitForTimeout(500); mid.push(await f.evaluate(() => { const s = window.SHL_LOCAL3D._sun.state(); return [s.fading ? Math.round(s.t * 100) / 100 : null, Math.round(s.figGain * 1000) / 1000, Math.round(s.warm * 1000) / 1000]; })); }
  t2 += '\n過場（黃昏 18:00 → 夜 21:00，3.0 s；SwiftShader 實際時間）：[過場秒數, uFigGain, TINTC_WARM] 每 0.5 s：' + JSON.stringify(mid) + '\n';
  res.v10b = V; fs.writeFileSync(path.join(OUT, 'v10b_vfx.txt'), t2); fs.writeFileSync(path.join(OUT, 'v10b.json'), JSON.stringify(V, null, 1));
  await f.context().close(); console.log(t2);
  if (errs.length) console.log('page error：', errs.slice(0, 5));
  await browser.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(2); });
