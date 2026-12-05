/* 《山海錄》DEV-ART2-e：輿圖地點改水墨小景（Node + Playwright，headless Chromium）。
 * 用法：node tests/e2e-devart2e.js [--shots]
 *   --shots  另存給製作人看的截圖（1280×720、deviceScaleFactor 1、JPEG、每張 ≤300KB）至 docs/evidence/shots-devart2e-1201/
 * 涵蓋：每個地點是一幅水墨小景（不是像素立牌）；可點範圍蓋住小景；地名在小景下方、彼此與別的小景不蓋住超過三成（倍率 12、16、24）；
 *   滑過有反應（淡墨暈、朱線、名字加重）；此地＝朱砂圈＋朱印小字、目的地＝朱色虛圈（不是紅底白字的方框）；夜裡小景與周圍的亮度差夠；
 *   路是墨線（官道粗、野徑斷續、暗路點線）；水墨小人四向、提燈有一點暖光、趕路時用的是水墨小人；?art=0 仍是像素地圖與像素小人；
 *   效能：拖曳、縮放、小人走路每幀 ≤50ms；console 0 error。 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const SHOTS = path.join(ROOT, 'docs/evidence/shots-devart2e-1201');
const WANT_SHOTS = process.argv.includes('--shots');
const SEED = 20261129;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png' };
function serve() {
  return new Promise((res) => {
    const srv = http.createServer((req, resp) => {
      let p = decodeURIComponent(req.url.split('?')[0]);
      if (p === '/') p = '/index.html';
      const f = path.join(ROOT, p);
      if (!f.startsWith(ROOT) || !fs.existsSync(f)) { resp.writeHead(404); return resp.end('404'); }
      resp.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(resp);
    });
    srv.listen(0, '127.0.0.1', () => res(srv));
  });
}
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
async function idle(page) {
  for (let i = 0; i < 600; i++) {
    const q = await page.evaluate(() => { const I = window.SHL_WMAP_INK, st = I ? I.status() : 'off'; return { a: window.SHL_WMAP.view().anim, st, b: I ? I.busy() : false, ink: !!document.querySelector('.wmap.ink') }; });
    if (!q.a && (!q.ink || (q.st === 'ready' && !q.b))) return;
    await page.waitForTimeout(40);
  }
}
async function stReady(page) { for (let i = 0; i < 300; i++) { const s = await page.evaluate(() => window.SHL_STAGE ? window.SHL_STAGE.status() : 'off'); if (s === 'ready' || s === 'failed' || s === 'off') return s; await page.waitForTimeout(40); } return 'timeout'; }
const setView = async (page, cx, cy, z) => { await page.evaluate((v) => window.SHL_WMAP.setView(v, 0), { cx, cy, z }); await idle(page); };
const at = (page, h, wx) => page.evaluate(([h, wx]) => { const S = window.SHL.state; S.t = Math.floor(S.t / 1440) * 1440 + h * 60; window.SHL_TIME._force(wx ? { wx } : {}); window.SHL._k.emit(); }, [h, wx]);
async function open(page, url) {
  await page.goto(url);
  await page.waitForSelector('[data-testid=town]');
  await page.evaluate(() => window.SHL.toMap());
  await page.waitForSelector('[data-testid=worldmap]');
  await stReady(page); await idle(page);
}
// 每幅小景（畫面座標）、它的畫（去掉左右留白）、可點範圍、名字
const scan = (page) => page.evaluate(() => {
  const M = document.querySelector('.wmap').getBoundingClientRect(), MS = window.SHL_MAP_STAND, k = MS.scaleFor(window.SHL_WMAP.view().z);
  const rel = (e) => { const r = e.getBoundingClientRect(); return { x: r.left - M.left, y: r.top - M.top, w: r.width, h: r.height }; };
  return MS.list().map((v) => {
    const n = document.querySelector('.wmap .mnode[data-v="' + v.id + '"]'), l = document.querySelector('.wmap [data-testid=mlabel-' + v.id + ']');
    return { id: v.id, art: v.art, v, art2: { x: v.x + 2 * k, y: v.y, w: v.w - 4 * k, h: v.h }, box: n ? rel(n) : null, lab: l ? rel(l) : null, k };
  });
});
const inter = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
// 畫布上的亮度（0–1）：每幅小景的畫裡最暗的 3%（墨線）與平均、外圍一圈的中位數（地）
const contrast = (page) => page.evaluate(() => {
  const ST = window.SHL_STAGE, app = ST.app(), gl = app.renderer.gl, res = app.renderer.resolution, W = gl.drawingBufferWidth, H = gl.drawingBufferHeight;
  app.render(); const px = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
  const lum = (x, y) => { const X = Math.round(x * res), Y = H - 1 - Math.round(y * res); if (X < 0 || Y < 0 || X >= W || Y >= H) return null; const i = (Y * W + X) * 4; return (0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]) / 255; };
  const k = window.SHL_MAP_STAND.scaleFor(window.SHL_WMAP.view().z);
  return window.SHL_MAP_STAND.list().map((v) => {
    const x0 = v.x + 2 * k, x1 = v.x + v.w - 2 * k, y0 = v.y, y1 = v.y + v.h - 2 * k, inside = [], ring = [];
    for (let y = y0; y < y1; y += 1) for (let x = x0; x < x1; x += 1) { const l = lum(x, y); if (l !== null) inside.push(l); }
    for (let y = y0 - 10; y < y1 + 10; y += 2) for (let x = x0 - 10; x < x1 + 10; x += 2) { if (x >= x0 - 2 && x < x1 + 2 && y >= y0 - 2 && y < y1 + 2) continue; const l = lum(x, y); if (l !== null) ring.push(l); }
    inside.sort((a, b) => a - b); ring.sort((a, b) => a - b);
    if (inside.length < 20 || ring.length < 20) return null;
    const r2 = (q) => Math.round(q * 100) / 100, g = ring[ring.length >> 1], ink = inside[Math.floor(inside.length * 0.03)];
    return { id: v.id, ink: r2(ink), ground: r2(g), gap: r2(g - ink), mean: r2(inside.reduce((a, b) => a + b, 0) / inside.length) };
  }).filter(Boolean);
});

(async () => {
  const srv = await serve();
  const root = 'http://127.0.0.1:' + srv.address().port + '/index.html?seed=' + SEED + '&fresh=1&origin=drifter&walk=0';
  const browser = await chromium.launch();
  const consoleErrors = [];
  const watch = (page) => { page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); }); page.on('pageerror', (e) => consoleErrors.push('pageerror: ' + e.message)); };
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const pg = await ctx.newPage(); watch(pg);
  await open(pg, root + '&fx=0');

  // ===== 1. 每個地點是一幅水墨小景，不是像素立牌 =====
  // DEV-ART2-f：輿圖拉開了，原本（160,146）倍率 12 一眼看全灰窯原，現在那一帶是藥林、礦坡、獸徑三片（片沒有小景）；改看灰窯鎮一帶
  await setView(pg, 181, 140, 12);
  const v1 = await pg.evaluate(() => {
    const MS = window.SHL_MAP_STAND, SS = window.SHL_STAND, IV = window.SHL_INKVIG, L = MS.list();
    const VG = window.SHL_STAGE.layer('light').children.find((c) => c.label === 'vign');
    const sprites = VG ? VG.children.map((c) => { const r = c.texture.source.resource; return { ink: !!(r && r._css), pixel: !!r && SS.list().some((id) => r === SS.canvas(id) || r === SS.canvas(id, { night: true })), mode: c.texture.source.scaleMode }; }) : [];
    const nodes = Array.from(document.querySelectorAll('.wmap .mnode:not(.minor):not(.patch)')).map((e) => e.dataset.v);
    const arts = ['huiyao', 'yizhan', 'poxiao', 'duyin', 'qingwu', 'chishi', 'fuzhao', 'guyao', 'jiku', 'guzhong', 'kugu', 'shigu', 'liekou', 'yachao', 'chakou', 'gd40', 'cangyan'].map((id) => SS.artFor(id));
    return { n: L.length, nodes, every: nodes.every((id) => L.some((q) => q.id === id && q.ink)), sprites, stand: window.SHL_STAGE.layer('stand').children.length, arts, drawn: arts.every((a) => IV.list().includes(a)) };
  });
  check('倍率 12：每個可前往的地點都有一幅水墨小景（' + v1.n + ' 幅），舞台上沒有像素立牌', v1.every && v1.n >= 4 && v1.sprites.length === v1.n && v1.sprites.every((s) => s.ink && !s.pixel && s.mode === 'linear') && v1.stand === 0, { n: v1.n, nodes: v1.nodes.length, sprites: v1.sprites.slice(0, 2), stand: v1.stand });
  check('灰窯原 15 區、關卡、暗路點各有自己的一幅（' + new Set(v1.arts).size + ' 種）', v1.drawn && new Set(v1.arts).size === 17, v1.arts);
  const sheet = await pg.evaluate(() => {
    const IV = window.SHL_INKVIG, ids = IV.list(), sig = (c) => { const g = c.getContext('2d'), d = g.getImageData(0, 0, c.width, c.height).data; let a = 0, s = 0, colors = new Set(), warm = 0; for (let i = 0; i < d.length; i += 4) { if (d[i + 3] > 20) { a++; s += d[i] * 3 + d[i + 1] * 5 + d[i + 2]; colors.add((d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4) + ',' + (d[i + 3] >> 5)); } if (d[i + 3] > 200 && d[i] > 230 && d[i + 1] > 150 && d[i + 2] < 150) warm++; } return { a, s, n: colors.size, warm }; };
    const out = {}; ids.forEach((id) => { out[id] = { day: sig(IV.canvas(id, 2, {})), lit: sig(IV.canvas(id, 2, { lit: true })) }; });
    return out;
  });
  const sigs = Object.values(sheet).map((o) => o.day.s + ':' + o.day.a);
  check(sigs.length + ' 幅小景各不相同、每幅都有畫（墨色有層次：每幅至少 25 種濃淡，不是幾色的像素格；DEV-ART2-f 多了城、村、渡口）', new Set(sigs).size === sigs.length && sigs.length >= 20 && Object.values(sheet).every((o) => o.day.a > 200 && o.day.n >= 25), Object.keys(sheet).map((k) => k + ':' + sheet[k].day.n));
  check('黃昏與夜裡城鎮級的窗與燈點亮（灰窯鎮、驛站、關、營、營地的點燈版有暖色，白天沒有）', ['st_town', 'st_station', 'st_gate', 'st_camp', 'st_bonecamp'].every((a) => sheet[a].lit.warm > sheet[a].day.warm), ['st_town', 'st_station', 'st_gate', 'st_camp', 'st_bonecamp'].map((a) => [a, sheet[a].day.warm, sheet[a].lit.warm]));

  // ===== 2. 可點範圍蓋住小景；名字在小景下方、不互相蓋住超過三成（三個倍率） =====
  for (const [z, cx, cy] of [[12, 181, 140], [16, 178, 141], [24, 172.5, 143]]) {   // DEV-ART2-f：灰窯鎮一帶（原本的視角現在是三大片）
    await setView(pg, cx, cy, z);
    const S = await scan(pg);
    const inMap = S.filter((o) => o.box && o.box.x > 0 && o.box.y > 0 && o.box.x + o.box.w < 796 && o.box.y + o.box.h < 560);
    const cover = inMap.filter((o) => !(o.box.x <= o.art2.x + 1 && o.box.y <= o.art2.y + 1 && o.box.x + o.box.w >= o.art2.x + o.art2.w - 1 && o.box.y + o.box.h >= o.art2.y + o.art2.h - 1));
    check('倍率 ' + z + '：可點範圍（.mnode）蓋住小景的畫、比它略大（' + inMap.length + ' 幅）', inMap.length >= 2 && cover.length === 0, cover.map((o) => [o.id, o.box, o.art2]));
    const labs = inMap.filter((o) => o.lab);
    const below = labs.filter((o) => o.lab.y >= o.v.y + o.v.h - 3 && o.lab.y <= o.v.y + o.v.h + 24 && Math.min(o.lab.x + o.lab.w, o.art2.x + o.art2.w) - Math.max(o.lab.x, o.art2.x) >= Math.min(o.lab.w, o.art2.w) * 0.4);   // 正下方，擠的地方往左右偏一點（至少四成還在小景底下）
    check('倍率 ' + z + '：地名放在小景下方（' + below.length + '/' + labs.length + '）', labs.length >= inMap.length - 1 && below.length >= Math.min(labs.length - 1, Math.ceil(labs.length * 0.85)) /* DEV-WILD-a：斷路幫窩開局就在輿圖上，擠在野徑岔口旁的那一個名字可以偏到旁邊（倍率 16 只有 4 個名字時 85% 就是全部） */, labs.filter((o) => !below.includes(o)).map((o) => o.id));
    const bad = [];
    labs.forEach((a) => {
      const A = a.lab.w * a.lab.h;
      S.forEach((b) => { if (b === a) return; const o1 = b.lab ? inter(a.lab, b.lab) / A : 0, o2 = inter(a.lab, b.art2) / A; if (o1 > 0.3 || o2 > 0.3) bad.push([a.id, b.id, Math.round(o1 * 100), Math.round(o2 * 100)]); });
    });
    check('倍率 ' + z + '：名字彼此、名字跟別的小景都不蓋住超過三成', bad.length === 0, bad);
  }
  const lab = await pg.evaluate(() => { const e = document.querySelector('.wmap .mlabel'), c = getComputedStyle(e); return { bg: c.backgroundColor, border: c.borderTopWidth, ts: c.textShadow, fs: c.fontSize, color: c.color }; });
  check('地名直接寫在紙上：沒有底色與框、字外一圈紙色淡暈、字級隨倍率（倍率 24 是 ' + lab.fs + '）', /rgba\(0, 0, 0, 0\)|transparent/.test(lab.bg) && lab.border === '0px' && /rgba\(240, 234, 220/.test(lab.ts) && parseFloat(lab.fs) >= 14, lab);

  // ===== 3. 滑過有反應；此地、目的地 =====
  await setView(pg, 181, 140, 12);   // DEV-ART2-f：灰窯鎮一帶；赤石廢礦改成一整片，滑過、目的地改看野徑岔口
  const nb = await pg.locator('[data-testid=node-chakou]').boundingBox();
  const h0 = await pg.evaluate(() => { const e = document.querySelector('[data-testid=node-chakou]'); return { op: getComputedStyle(e, '::before').opacity, ring: getComputedStyle(e, '::after').backgroundImage, hot: document.querySelector('[data-testid=mlabel-chakou]').classList.contains('hot') }; });
  await pg.mouse.move(nb.x + nb.width / 2, nb.y + nb.height / 2); await pg.waitForTimeout(250);
  const h1 = await pg.evaluate(() => { const e = document.querySelector('[data-testid=node-chakou]'), l = document.querySelector('[data-testid=mlabel-chakou]'); return { op: getComputedStyle(e, '::before').opacity, ring: getComputedStyle(e, '::after').backgroundImage, hot: l.classList.contains('hot'), color: getComputedStyle(l).color, cursor: getComputedStyle(e).cursor }; });
  check('滑鼠移到野徑岔口：範圍裡泛起淡墨暈、腳下一道朱線、名字加重（滑開就退）', h0.op === '0' && h0.ring === 'none' && !h0.hot && h1.op === '1' && /svg/.test(h1.ring) && h1.hot && h1.color === 'rgb(0, 0, 0)' && h1.cursor === 'pointer', { h0, h1 });
  await pg.mouse.move(1270, 715);
  await pg.click('[data-testid=node-chakou]'); await idle(pg);
  const mk = await pg.evaluate(() => {
    const st = (sel) => { const e = document.querySelector(sel); if (!e) return null; const c = getComputedStyle(e), a = getComputedStyle(e, '::after'); return { txt: e.textContent, bg: c.backgroundColor, color: c.color, border: c.borderTopStyle + ' ' + c.borderTopColor, after: a.backgroundImage }; };
    return { dest: window.SHL.state.dest, cur: st('.wmap .mnode.cur'), dst: st('.wmap .mnode.dest'), here: st('.wmap .here:not(.destl)'), destl: st('.wmap .here.destl') };
  });
  const alpha = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c || ''); if (!m) return 1; const p = m[1].split(',').map(Number); return p.length > 3 ? p[3] : 1; };
  const verm = (c) => { const m = /rgba?\((\d+), (\d+), (\d+)/.exec(c || ''); return !!m && +m[1] > +m[2] + 80 && +m[1] > +m[3] + 80; };
  check('此地：腳下一圈朱砂圈（實線）＋朱印小字「此地」，不是紅底白字的方框', mk.cur && /svg/.test(mk.cur.after) && /b23422/i.test(decodeURIComponent(mk.cur.after)) && mk.here && mk.here.txt === '此地' && alpha(mk.here.bg) < 0.6 && verm(mk.here.color), mk);
  check('點了的行為跟以前一樣（點 node-chakou＝目的地設成野徑岔口）；目的地：朱色虛圈＋「目的地」墨字朱框', mk.dest === 'chakou' && mk.dst && /dasharray/.test(decodeURIComponent(mk.dst.after)) && mk.destl && mk.destl.txt === '目的地' && alpha(mk.destl.bg) < 0.6 && /dashed/.test(mk.destl.border), { dst: mk.dst, destl: mk.destl });
  const roads = await pg.evaluate(() => { const s = (sel) => { const e = document.querySelector(sel); if (!e) return null; const c = getComputedStyle(e); return { w: parseFloat(c.strokeWidth), dash: c.strokeDasharray, color: c.stroke }; }; return { rd: s('.wmap .wr.rd:not(.on)'), tr: s('.wmap .wr.tr:not(.on)'), on: s('.wmap .wr.on') }; });
  const dark = (c) => { const m = /rgb\((\d+), (\d+), (\d+)/.exec(c || ''); return !!m && +m[1] < 80 && +m[2] < 80 && +m[3] < 80; };
  // DEV-ART2-f：路退到背景：平常只有官道一道淡墨、不畫野徑；選了的那一條是墨（野徑斷續）
  check('路是墨線：官道一道淡墨（' + (roads.rd && roads.rd.w) + 'px）、平常不畫野徑、選了的路線是墨而斷續（' + (roads.on && roads.on.dash) + '）', roads.rd && dark(roads.rd.color) && !roads.tr && roads.on && dark(roads.on.color) && roads.on.dash !== 'none' && roads.on.w > roads.rd.w * 1.8 && !/244, 197, 82/.test(roads.on.color), roads);
  await pg.evaluate(() => { window.SHL.state.dest = null; window.SHL._k.emit(); }); await idle(pg);

  // ===== 4. 夜裡小景的對比 =====
  await setView(pg, 181, 140, 12);   // DEV-ART2-f：灰窯鎮一帶（看得到幾幅小景的地方）
  const cDay = await contrast(pg);
  await at(pg, 22); await idle(pg);
  const cNight = await contrast(pg);
  await at(pg, 10); await idle(pg);
  const med = (a) => { const s = a.slice().sort((x, y) => x - y); return Math.round(s[s.length >> 1] * 100) / 100; };
  // 夜裡：墨線仍比周圍的地暗一截（輪廓看得到）；小景放在只調五成五的容器裡、窗邊光暈不蓋到屋頂，不會整片糊掉
  const weak = cNight.filter((o) => o.gap < 0.12);
  check('夜裡小景讀得出輪廓：墨線比周圍的地暗 ' + med(cNight.map((o) => o.gap)) + '（中位數 ≥0.2，每幅 ≥0.12；白天 ' + med(cDay.map((o) => o.gap)) + '）', cNight.length >= 3 && weak.length === 0 && med(cNight.map((o) => o.gap)) >= 0.2, { night: cNight, weak });

  // ===== 5. 水墨小人：四向、提燈；趕路時用的是水墨小人 =====
  const fig = await pg.evaluate(() => {
    const IV = window.SHL_INKVIG, sig = (c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let s = 0, warm = 0, a = 0; for (let i = 0; i < d.length; i += 4) { if (d[i + 3] > 20) { a++; s = (s * 31 + d[i] + d[i + 1] * 3 + d[i + 3] * 7) % 1000000007; } if (d[i + 3] > 200 && d[i] > 230 && d[i + 1] > 160 && d[i + 2] < 170) warm++; } return { s, warm, a, w: c.width, h: c.height }; };
    const dirs = [0, 1, 2, 3].map((d) => sig(IV.fig(d, 0, false))), steps = [0, 1, 2].map((k) => sig(IV.fig(1, k, false))), lamp = [0, 1, 2, 3].map((d) => sig(IV.fig(d, 1, true)));
    return { dirs, steps, lamp };
  });
  check('水墨小人：四個方向各不相同、走路三幀不同；提燈版每個方向都有一點暖光（沒提燈沒有）', new Set(fig.dirs.map((q) => q.s)).size === 4 && new Set(fig.steps.map((q) => q.s)).size === 3 && fig.lamp.every((q) => q.warm > 20) && fig.dirs.every((q) => q.warm === 0 && q.a > 300), fig);
  await pg.close();
  const pw = await ctx.newPage(); watch(pw);
  await open(pw, root);
  const trip = async (page, h, to) => {
    await at(page, h); await idle(page);
    return page.evaluate(async ([to]) => {
      const G = window.SHL, IV = window.SHL_INKVIG, SS = window.SHL_STAND; G.toMap(); G.selectDest(to); G.travel();
      const ink = new Set(), px = new Set(), fr = []; let last = performance.now(), cls = '';
      for (let i = 0; i < 400 && window.SHL_TRIP.playing(); i++) {
        await new Promise((r) => requestAnimationFrame(r)); const t = performance.now(); fr.push(t - last); last = t;
        const w = document.querySelector('[data-testid=walker-pc]'), src = w && w.querySelector('img').getAttribute('src'); if (!src) continue; cls = w.className;
        for (let d = 0; d < 4; d++) for (let k = 0; k < 3; k++) [false, true].forEach((l) => { if (src === IV.figUrl(d, k, l)) ink.add(d + ':' + k + ':' + (l ? 1 : 0)); if (src === SS.figUrl(d, k, l)) px.add(d + ':' + k); });
      }
      return { ink: Array.from(ink), px: px.size, cls, fr: fr.slice(4), loc: G.state.loc };
    }, [to]);
  };
  await pw.evaluate(() => window.SHL_WMAP.look({ cx: 270 + 307, cy: 148 + 322, z: 12 }, 0)); await idle(pw);   // DEV-ART2-f：拉開後灰窯鎮到赤石廢礦走出畫面（鏡頭會跟），改走灰窯鎮—野徑岔口（整條在畫面裡）   // 照 e2e-devart2c 的量法：整條路都在畫面裡、鏡頭不跟（跟的時候是底圖在重畫，不是小人）
  const tDay = await trip(pw, 10, 'chakou');
  check('趕路（白天）：走的是水墨小人（' + tDay.ink.length + ' 種幀），沒有像素小人', tDay.ink.length >= 3 && tDay.px === 0 && /\bink\b/.test(tDay.cls) && tDay.ink.every((q) => /:0$/.test(q)) && tDay.loc === 'chakou', tDay);
  await pw.evaluate(() => window.SHL.toMap());
  await at(pw, 21); await idle(pw); await pw.waitForTimeout(2500);   // 換了時辰：等整片大陸的遠景也在空閒時畫完（那是底圖的事，不算小人）
  const tNight = await trip(pw, 21, 'huiyao');
  check('趕路（夜裡）：水墨小人提著燈（' + tNight.ink.filter((q) => /:1$/.test(q)).length + ' 種提燈幀）', tNight.ink.some((q) => /:1$/.test(q)) && tNight.px === 0 && /night/.test(tNight.cls), tNight);
  const wm = Math.round(Math.max(...tDay.fr, ...tNight.fr));
  check('水墨小人走路每幀 ≤50ms（最長 ' + wm + 'ms）', wm <= 50 && tDay.fr.length > 40, wm);
  await pw.close();

  // ===== 6. 效能：拖曳、縮放（小景只在視角停下時畫） =====
  const pp = await ctx.newPage(); watch(pp);
  await open(pp, root + '&fx=0');
  await setView(pp, 160, 146, 16);
  const rec = () => pp.evaluate(() => { window.__fr = []; let last = performance.now(); const f = (t) => { window.__fr.push(t - last); last = t; if (window.__fr.length < 2000 && window.__rec) requestAnimationFrame(f); }; window.__rec = true; requestAnimationFrame(f); });
  const stop = () => pp.evaluate(() => { window.__rec = false; return window.__fr.slice(1); });
  const box = await pp.locator('[data-testid=worldmap]').boundingBox();
  const n0 = await pp.evaluate(() => { window.__placed = 0; const M = window.SHL_MAP_STAND, f = M.place; M.place = function (V) { window.__placed++; return f.call(this, V); }; return 0; });
  await rec();
  await pp.mouse.move(box.x + 300, box.y + 400); await pp.mouse.down();
  for (let i = 1; i <= 30; i++) { await pp.mouse.move(box.x + 300 + i * 6, box.y + 400 - i * 3); await pp.waitForTimeout(16); }
  const dragF = await stop(); const placedDrag = await pp.evaluate(() => window.__placed); await pp.mouse.up(); await idle(pp);
  await rec(); await pp.click('[data-testid=btn-zoom-out]'); for (let i = 0; i < 100 && (await pp.evaluate(() => window.SHL_WMAP.view().anim)); i++) await pp.waitForTimeout(20);
  const zoomF = await stop(); await idle(pp);
  const dm = Math.round(Math.max(...dragF)), zm = Math.round(Math.max(...zoomF));
  check('拖曳（' + dragF.length + ' 幀，最長 ' + dm + 'ms）與縮放（最長 ' + zm + 'ms）每幀 ≤50ms；拖曳途中小景不重畫（重擺 ' + placedDrag + ' 次）', dm <= 50 && zm <= 50 && dragF.length > 10 && placedDrag === n0, { dm, zm, placedDrag });
  await pp.close();
  await ctx.close();

  // ===== 7. ?art=0：像素地圖、像素小人照舊 =====
  const c0 = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const p0 = await c0.newPage(); watch(p0);
  await open(p0, root + '&art=0');
  const a0 = await p0.evaluate(async () => {
    const m = document.querySelector('.wmap'), n = document.querySelector('[data-testid=node-yizhan]'), img = n && n.querySelector('img,canvas,i,svg');
    const G = window.SHL; G.selectDest('yizhan'); G.travel(); await new Promise((r) => setTimeout(r, 400));
    const w = document.querySelector('[data-testid=walker-pc] img'), src = w && w.getAttribute('src'), SS = window.SHL_STAND;
    let px = false; for (let d = 0; d < 4; d++) for (let k = 0; k < 3; k++) if (src === SS.figUrl(d, k, false) || src === SS.figUrl(d, k, true)) px = true;
    return { cls: m.className, icon: !!img && getComputedStyle(img).visibility !== 'hidden', px, stand: window.SHL_MAP_STAND.list().length };
  });
  check('?art=0：像素地圖（沒有水墨、沒有小景）、地點照舊是像素圖示、趕路是像素小人', !/\bink\b|\bst\b/.test(a0.cls) && a0.icon && a0.px && a0.stand === 0, a0);
  await c0.close();

  // ===== 8. 截圖 =====
  if (WANT_SHOTS) {
    fs.mkdirSync(SHOTS, { recursive: true });
    const cx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    const p = await cx.newPage(); watch(p);
    await open(p, root);
    let n = 1; const nn = () => String(n++).padStart(2, '0');
    const shot = async (f, keepMouse) => { if (!keepMouse) await p.mouse.move(1270, 715); const fp = path.join(SHOTS, 'devart2e-' + nn() + '-' + f + '.jpg'); await p.screenshot({ path: fp, type: 'jpeg', quality: 84 }); console.log('SHOT  ' + path.basename(fp) + '  ' + Math.round(fs.statSync(fp).size / 1024) + 'KB'); };
    for (const [nm, x, y, z] of [['z06-whole', 160, 146, 6], ['z12-mid', 160, 146, 12], ['z24-near', 152, 147, 24]]) { await at(p, 10); await setView(p, x, y, z); await p.waitForTimeout(200); await shot('day-' + nm); }
    for (const [nm, h, wx] of [['dusk', 18], ['night', 22], ['rain', 12, 'rain']]) { await setView(p, 160, 146, 12); await at(p, h, wx); await p.waitForTimeout(100); await idle(p); await p.waitForTimeout(200); await shot(nm + '-z12-mid'); }
    await at(p, 10); await setView(p, 176, 138, 32); await p.waitForTimeout(200); await shot('day-z32-huiyao');
    await setView(p, 156, 149, 32); await p.waitForTimeout(200); await shot('day-z32-chishi');
    await at(p, 22); await setView(p, 176, 138, 24); await p.waitForTimeout(200); await shot('night-z24-huiyao');
    await at(p, 10); await setView(p, 160, 146, 16);
    const hb = await p.locator('[data-testid=node-chishi]').boundingBox(); await p.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2); await p.waitForTimeout(250); await shot('hover-chishi', true);
    await p.mouse.move(1270, 715); await setView(p, 168, 142, 16);
    await p.evaluate(() => { const G = window.SHL; G.selectDest('chishi'); G.travel(); }); await p.waitForTimeout(1500); await shot('walker-day'); await p.keyboard.press('Escape');
    await p.evaluate(() => { window.SHL.toMap(); }); await at(p, 21); await setView(p, 168, 142, 16);
    await p.evaluate(() => { const G = window.SHL; G.selectDest('huiyao'); G.travel(); }); await p.waitForTimeout(1600); await shot('walker-night-lantern'); await p.keyboard.press('Escape');
    await p.evaluate(() => { window.SHL.toMap(); }); await at(p, 10); await setView(p, 160, 146, 12); await p.waitForTimeout(200); await shot('cmp-after-z12');
    await cx.close();
    const ca = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    const pa = await ca.newPage(); watch(pa);
    await open(pa, root + '&art=0'); await setView(pa, 160, 146, 12); await pa.waitForTimeout(400); await pa.mouse.move(1270, 715);
    const fa = path.join(SHOTS, 'devart2e-' + nn() + '-art0-z12.jpg'); await pa.screenshot({ path: fa, type: 'jpeg', quality: 84 }); console.log('SHOT  ' + path.basename(fa));
    await ca.close();
  }

  check('console 0 error', consoleErrors.length === 0, consoleErrors.slice(0, 5));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS' + (pass === results.length ? '' : '，' + (results.length - pass) + ' FAIL'));
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
