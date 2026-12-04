/* 《山海錄》v2 大關② 第四輪量測（PR #58；TA 02:59 裁決、light-shadow-spec v1.7、stage1-params v1.2 figure_light_v2）。
 * 用法：node tests/measure-v2move4.js   → docs/evidence/v2-move4/（v10b_vfx.txt／v10b.json／v10b_*.png、v09_v11.txt／.json）
 * ・V10b (−0.5,1.5) 黃昏 18:00：shGrid 的 S、T、主角 alpha、vFx.x；亮格（S＝1、S×T＝1）與暗格（S×T×0.49＜0.35）各一格；pre-P12 衣服比與臉 RGB（白天 10:00 同像素），照量照報。
 *   量時：地名牌、hover、點擊標記都不在 WebGL 畫布上（DOM）；主角用 L._t.place 放（沒有點擊標記）、hover 清空、主角常駐描邊關掉。
 * ・V09／V11：camera_shots 原站與第三輪用的替代站（格索引、世界座標、版面 occupancy 字元、heightmap、遊戲的 walkable）。
 * SwiftShader 無頭、1280×720、?art=3e&fx=0（66×54 預設）。figAt 與 tests/measure-v2move3.js 同一支。 */
'use strict';
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const { serve } = require('./lib-serve');
const ROOT = path.resolve(__dirname, '..'), OUT = path.join(ROOT, 'docs/evidence/v2-move4');
const noProbe = () => { let v; Object.defineProperty(window, 'SHL_STAGE3D', { configurable: true, get: () => v, set: (x) => { x.probe = () => {}; v = x; } }); };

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
  const srv = await serve(), base0 = 'http://127.0.0.1:' + srv.address().port + '/index.html?seed=7&fresh=1&origin=drifter&art=3e&fx=0';
  const browser = await chromium.launch(), errs = [];
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }); await ctx.addInitScript(noProbe); const d = await ctx.newPage(); d.on('pageerror', (e) => errs.push(String(e)));
  await d.goto(base0); await d.waitForSelector('[data-testid=town]'); await d.waitForFunction(() => window.SHL_LOCAL3D.on() && window.SHL_LOCAL3D._sun, null, { timeout: 30000 });
  const at = async (p, h) => { await p.evaluate((h) => { const S = window.SHL.state; S.t = Math.floor(S.t / 1440) * 1440 + h * 60; window.SHL_TIME._force({ wx: 'clear' }); window.SHL._k.emit(); }, h); await d.waitForTimeout(400); };
  const png = (url, n) => fs.writeFileSync(path.join(OUT, n), Buffer.from(url.split(',')[1], 'base64'));
  const r3 = (v) => Math.round(v * 1000) / 1000;
  const V10B = [-0.5, 1.5], LITC = [-0.5, 3.5];
  // 黃昏：找 S＜1（影裡）的暗格，離 V10b 最近（S×T×0.49＜0.35 才算地板格）
  await at(d, 18);
  const SH = await d.evaluate(([x0, z0]) => { const L = window.SHL_LOCAL3D, W = L._t.W(), [OX, OZ] = window.SHL_STAGE3D_DATA.AREA.huiyao.gO; let best = null;
    for (let dz = -10; dz <= 10; dz++) for (let dx = -10; dx <= 10; dx++) { const x = Math.floor(x0 + dx) + 0.5, z = Math.floor(z0 + dz) + 0.5, c = Math.floor(x + OX), r = Math.floor(z + OZ); if (!L._e3.walkable(c, r)) continue;
      const f = L._x.sun.shadeOf(W, x, z), g = L._sun.grid(), S = g.g[(r - g.r0) * g.w + (c - g.c0)], dd = Math.hypot(x - x0, z - z0); if (S < 1 && f[7] * 0.49 < 0.35 && (!best || dd < best.d)) best = { at: [x, z], d: dd }; } return best && best.at; }, V10B);
  const dusk = await d.evaluate(figAt, V10B); png(dusk.url, 'v10b_dusk_canvas.png'); png(dusk.crop, 'v10b_dusk_x4.png');
  const lit = await d.evaluate(figAt, LITC); png(lit.crop, 'v10b_dusk_brightcell_x4.png');
  const shd = SH ? await d.evaluate(figAt, SH) : null;
  await at(d, 10); const day = await d.evaluate(figAt, V10B); png(day.url, 'v10b_day_canvas.png'); png(day.crop, 'v10b_day_x4.png');
  const key = (q) => q[0] + ',' + q[1], DM = new Map(day.px.map((q) => [key(q), q])), both = dusk.px.filter((q) => DM.has(key(q))), fr = day.fr, rel = (q) => (q[1] - fr[1]) / fr[3];
  const hsv = (r, g, b) => { r /= 255; g /= 255; b /= 255; const M = Math.max(r, g, b), m = Math.min(r, g, b), dd = M - m; let h = 0; if (dd) h = M === r ? 60 * (((g - b) / dd) % 6) : M === g ? 60 * ((b - r) / dd + 2) : 60 * ((r - g) / dd + 4); if (h < 0) h += 360; return [h, M ? dd / M : 0, M]; };
  const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }, lum = (q) => 0.2126 * lin(q[2]) + 0.7152 * lin(q[3]) + 0.0722 * lin(q[4]);
  const face = both.filter((q) => { const r = rel(q), D = DM.get(key(q)), h = hsv(D[2], D[3], D[4]); return r >= 0.10 && r <= 0.30 && h[0] >= 10 && h[0] <= 50 && h[1] >= 0.2 && h[1] <= 0.7; });
  const cl0 = both.filter((q) => rel(q) >= 0.40 && rel(q) <= 0.75).sort((a, b) => lum(DM.get(key(a))) - lum(DM.get(key(b)))), cl = cl0.slice(Math.floor(cl0.length * 0.25), Math.ceil(cl0.length * 0.75));
  const mean = (P, f) => P.reduce((s, q) => s + f(q), 0) / (P.length || 1);
  const fD = [2, 3, 4].map((k) => mean(face, (q) => DM.get(key(q))[k])), fK = [2, 3, 4].map((k) => mean(face, (q) => q[k])), hD = hsv(...fD), hK = hsv(...fK);
  const dh = Math.min(Math.abs(hD[0] - hK[0]), 360 - Math.abs(hD[0] - hK[0])), cRatio = mean(cl, (q) => lum(q)) / (mean(cl, (q) => lum(DM.get(key(q)))) || 1);
  const cell = (q) => ({ at: q.at, S: q.S, ST: r3(q.fx[7]), T: r3(q.fx[7] / q.S), STxTint: r3(q.fx[7] * q.s.tint), alpha: q.alpha, vFx_x: r3(q.uFx[0]), figGain: q.s.figGain });
  const V = { v10b: Object.assign(cell(dusk), { at: V10B }), bright: Object.assign(cell(lit), { at: LITC }), shadow: shd ? Object.assign(cell(shd), { at: SH }) : null, day_v10b_vFx_x: r3(day.uFx[0]),
    clothRatio: r3(cRatio), clothN: cl.length, faceDay: fD.map(Math.round), faceDusk: fK.map(Math.round), faceN: face.length, hsvDusk: [Math.round(hK[0] * 10) / 10, r3(hK[1]), r3(hK[2])], hueDiff: Math.round(dh * 10) / 10 };
  V.ratio_bright_over_v10b = r3(V.bright.vFx_x / V.v10b.vFx_x);
  const ln = (n, q) => n + ' (' + q.at.join(', ') + ')：S＝' + q.S + '、T＝' + q.T + '、S×T＝' + q.ST + '、S×T×uTint＝' + q.STxTint + '、alpha＝' + q.alpha + '、uFigGain＝' + q.figGain + ' → vFx.x＝' + q.vFx_x + '\n';
  let t = '第四輪 V10b：黃昏 18:00（晴）；B＝min(1, max(S×T×uTint, 0.35)×uFigGain)（light-shadow-spec v1.7）；pre-P12（人物還在後製前畫）\n' +
    '量時：主角用 L._t.place 放（沒有點擊標記）、hover 清空、主角常駐描邊關掉；讀 WebGL 畫布（地名牌、hover 框是 DOM，不在畫布上）。\n\n' +
    ln('V10b 站位', V.v10b) + ln('亮格', V.bright) + (V.shadow ? ln('影裡暗格（離 V10b 最近、S＜1）', V.shadow) : '影裡暗格：±10 格內找不到\n') +
    '亮格÷V10b＝' + V.ratio_bright_over_v10b + '（TA 預期 0.911／0.651＝1.40）\n對照：白天 10:00 V10b vFx.x＝' + V.day_v10b_vFx_x + '\n\n' +
    'pre-P12（V10b；白天 10:00 與黃昏 18:00 同一像素；臉＝立牌上緣 10–30% 裡白天是膚色的像素，衣服＝40–75% 的中間調）—— 照量照報，不判（TA：P12 後才量 (b)(c)）：\n' +
    '  衣服比（黃昏÷白天，線性亮度）＝' + V.clothRatio + '；衣服 ' + V.clothN + ' px\n' +
    '  臉 RGB：白天 (' + V.faceDay.join(',') + ') → 黃昏 (' + V.faceDusk.join(',') + ')；臉 ' + V.faceN + ' px；黃昏臉 HSV H ' + V.hsvDusk[0] + '° S ' + V.hsvDusk[1] + ' V ' + V.hsvDusk[2] + '、色相差 ' + V.hueDiff + '°\n';
  fs.writeFileSync(path.join(OUT, 'v10b_vfx.txt'), t); fs.writeFileSync(path.join(OUT, 'v10b.json'), JSON.stringify(V, null, 1)); console.log(t);

  // ===== V09／V11：原站與替代站 =====
  const LY = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/stage1/tanyao-66x54-layout.json'), 'utf8'));
  const g = await d.evaluate(() => window.SHL_STAGE3D_DATA.AREA.huiyao.gO), [OX, OZ] = g;
  const ALT = { V09: [27.5, 17.5], V11: [27.5, 20.5] };   // 第三輪 tests/measure-v2move3.js alt() 實際量到的站（ring_measure.json alt_V09／alt_V11.at）
  const RJ = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/evidence/v2-move3/ring_measure.json'), 'utf8'));
  let t2 = '第四輪 V09／V11 座標（66×54；格原點 OX＝' + OX + '、OZ＝' + OZ + '：c＝floor(x＋' + OX + ')、r＝floor(z＋' + OZ + ')，格心＝(c−' + OX + '＋0.5, r−' + OZ + '＋0.5)）\n';
  const J = {};
  for (const id of ['V09', 'V11']) { const v = LY.camera_shots.find((q) => q.id === id), o = [v.target_world[0], v.target_world[2]], a = ALT[id], used = RJ['alt_' + id] && RJ['alt_' + id].at;
    const info = async (x, z) => { const c = Math.floor(x + OX), r = Math.floor(z + OZ), w = await d.evaluate(([c, r]) => window.SHL_LOCAL3D._e3.walkable(c, r), [c, r]); return { world: [x, z], cell: [c, r], occ: LY.occupancy[r][c], h: LY.heightmap[r][c], walkable: w, row: LY.occupancy[r].slice(c - 3, c + 4) }; };
    const io = await info(...o), ia = await info(...a); J[id] = { orig: io, alt: ia, alt_in_move3_json: used, want_cell: v.want_cell, target_cell: v.target_cell, clamped: v.clamped };
    t2 += '\n' + id + '（' + v.name + '）\n  原站 camera_shots target_world (' + o.join(', ') + ')（target_cell ' + JSON.stringify(v.target_cell) + '、want_cell ' + JSON.stringify(v.want_cell) + '、clamped ' + v.clamped + '）→ 格 (' + io.cell.join(',') + ') occupancy「' + io.occ + '」walkable ' + io.walkable + '；同列 c−3…c+3「' + io.row + '」\n' +
      '  替代站（第三輪實際用，ring_measure.json alt_' + id + '.at＝' + JSON.stringify(used) + '）世界 (' + a.join(', ') + ') → 格索引 (c,r)＝(' + ia.cell.join(',') + ')、格心世界 (' + (ia.cell[0] - OX + 0.5) + ', ' + (ia.cell[1] - OZ + 0.5) + ')；occupancy「' + ia.occ + '」（' + LY.occupancy_legend[ia.occ] + '）、heightmap ' + JSON.stringify(ia.h) + '、遊戲 walkable ' + ia.walkable + '\n'; }
  fs.writeFileSync(path.join(OUT, 'v09_v11.txt'), t2); fs.writeFileSync(path.join(OUT, 'v09_v11.json'), JSON.stringify(J, null, 1)); console.log(t2);
  if (errs.length) console.log('page error：', errs.slice(0, 5));
  await browser.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(2); });
