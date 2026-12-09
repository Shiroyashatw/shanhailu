/* 《山海錄》DEV-ART3-d：立體場景——建築零件打磨與各地風格表（Node + Playwright，headless Chromium，?art=3）。
 * 用法：node tests/e2e-devart3d.js [--shots]
 *   --shots  另存給製作人看的截圖（1280×720、JPEG、每張 ≤300KB）至 docs/evidence/shots-devart3d-1201/（含改前改後：改前從 git 的 BASE 版本畫）
 * 涵蓋：簷下與牆腳比牆面暗（讀像素）；門窗有深度（側光時門洞裡有零件投的影：影子開／關比對）；夜裡燈下地面有光池、離燈越遠越暗、偏暖；
 *   灰窯鎮、赤石廢礦、渡陰關預覽都畫得出來；風格表換一筆（同一張灰窯鎮擺設表）牆材、屋頂形式、整體顏色都不同；預覽收起後原本的場景與 testid 回來；
 *   風格表三筆都有規定的欄位；單幀時間不比基準慢（同一台機器、同一刻，跟 git 的 BASE 版本 A/B 交替各 30 次取中位數）；
 *   預設（不帶 art=3）不載 three.js；console 0 error。 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const SHOTS = path.join(ROOT, 'docs/evidence/shots-devart3d-1201');
const WANT_SHOTS = process.argv.includes('--shots');
const BASE = '4ae684d';   // DEV-ART3-d 動手前的基準（改前）
const SEED = 20261129;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png' };
// fromGit：這幾個檔改從 git 的 BASE 版本讀（其餘照磁碟）——改前的畫面與單幀時間
const OLD = ['old.html', 'js/stage3d.js', 'js/stage3d_data.js', 'js/ui_local3d.js', 'js/ui_local3d_hit.js'];
function serve(fromGit) {
  const cache = {};
  return new Promise((res) => {
    const srv = http.createServer((req, resp) => {
      let p = decodeURIComponent(req.url.split('?')[0]);
      if (p === '/') p = '/old.html';
      const rel = p.replace(/^\//, ''), f = path.join(ROOT, p);
      if (fromGit && OLD.includes(rel)) {
        if (!(rel in cache)) cache[rel] = execSync('git show ' + BASE + ':' + rel.replace(/^old\.html$/, 'index.html'), { cwd: ROOT, maxBuffer: 1 << 26 });
        resp.writeHead(200, { 'Content-Type': MIME[path.extname(f)] }); return resp.end(cache[rel]);
      }
      if (!f.startsWith(ROOT) || !fs.existsSync(f)) { resp.writeHead(404); return resp.end('404'); }
      resp.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(resp);
    });
    srv.listen(0, '127.0.0.1', () => res(srv));
  });
}
let gitOK = true; try { execSync('git cat-file -e ' + BASE + ':js/stage3d.js', { cwd: ROOT, stdio: 'ignore' }); } catch (e) { gitOK = false; }
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
async function s3Ready(page) { for (let i = 0; i < 300; i++) { const s = await page.evaluate(() => window.SHL_STAGE3D.status()); if (s !== 'loading') return s; await page.waitForTimeout(40); } return 'timeout'; }
const at = (page, id, hour, wx) => page.evaluate(([id, hour, wx]) => { const G = window.SHL, S = G.state; if (hour !== undefined) S.t = Math.floor(S.t / 1440) * 1440 + hour * 60; window.SHL_TIME._force(wx ? { wx } : {}); S.loc = id; S.townTab = null; S.street = null; S.overlay = null; S.scene = window.SHL_DATA.PLACES[id] ? 'town' : 'wild'; G._k.emit(); }, [id, hour, wx]);
async function open(page, url) { await page.goto(url); await page.waitForSelector('[data-testid=town]'); }
// 不讓自動降級在測量時插手（兩邊一樣：只在 A/B 與讀像素時用）
const noProbe = () => { let v; Object.defineProperty(window, 'SHL_STAGE3D', { configurable: true, get: () => v, set: (x) => { x.probe = () => {}; v = x; } }); };
const canvasStat = (page) => page.evaluate(() => {
  const c = document.querySelector('[data-testid=stage3d]'); if (!c) return null;
  const k = document.createElement('canvas'); k.width = 199; k.height = Math.round(c.height / 4); const g = k.getContext('2d'); g.drawImage(c, 0, 0, k.width, k.height);
  const d = g.getImageData(0, 0, k.width, k.height).data; let s = 0, s2 = 0, r = 0, b = 0; const cols = new Set();
  for (let i = 0; i < d.length; i += 4) { const l = (d[i] + d[i + 1] + d[i + 2]) / 3; s += l; s2 += l * l; r += d[i]; b += d[i + 2]; cols.add((d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4)); }
  const n = d.length / 4, m = s / n; return { mean: Math.round(m), sd: Math.round(Math.sqrt(s2 / n - m * m)), cols: cols.size, r: Math.round(r / n), b: Math.round(b / n) };
});
// 世界座標的幾個點投到畫布上、取 3×3 的平均（亮度、r、b）；先把人藏起來（不擋牆）
const sample = (page, pts) => page.evaluate((pts) => {
  const L = window.SHL_LOCAL3D._t, W = L.W(), T = window.THREE, c = document.querySelector('[data-testid=stage3d]');
  const k = document.createElement('canvas'); k.width = c.width; k.height = c.height; const g = k.getContext('2d'); g.drawImage(c, 0, 0); const d = g.getImageData(0, 0, k.width, k.height).data;
  return pts.map((p) => { const v = new T.Vector3(p[0], p[1], p[2]).project(W.cam), x = Math.round((v.x + 1) / 2 * k.width), y = Math.round((1 - v.y) / 2 * k.height); let l = 0, r = 0, b = 0, n = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const o = ((y + j) * k.width + x + i) * 4; l += (d[o] + d[o + 1] + d[o + 2]) / 3; r += d[o]; b += d[o + 2]; n++; }
    return { x, y, l: Math.round(l / n * 10) / 10, r: Math.round(r / n), b: Math.round(b / n) }; });
}, pts);
const hidePeople = (page) => page.evaluate(() => { const W = window.SHL_LOCAL3D._t.W(); [W.pc].concat(W.npcs, W.walkers).forEach((m) => (m.visible = false)); window.SHL_LOCAL3D._t.draw(); });
const showPC = (page) => page.evaluate(() => { window.SHL_LOCAL3D._t.W().pc.visible = true; window.SHL._k.emit(); });   // 人藏過之後放回來（有名字的人、路人重排時自己會回來）
const med = (a) => { const b = a.slice().sort((x, y) => x - y); return b[b.length >> 1]; };

(async () => {
  const srv = await serve(false);
  const q = '/old.html?seed=' + SEED + '&fresh=1&origin=drifter&walk=0';
  const root = 'http://127.0.0.1:' + srv.address().port + q;
  const browser = await chromium.launch();
  const consoleErrors = [];
  const watch = (page) => { page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); }); page.on('pageerror', (e) => consoleErrors.push('pageerror: ' + e.message)); };
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });

  // ===== 1. 預設不開 =====
  const p0 = await ctx.newPage(); watch(p0); const req0 = []; p0.on('request', (r) => req0.push(r.url()));
  await open(p0, root + '&fx=0'); await at(p0, 'huiyao', 10); await p0.waitForTimeout(300);
  const d0 = await p0.evaluate(() => ({ three: typeof window.THREE, s3: window.SHL_STAGE3D.status(), style: !!(window.SHL_STAGE3D_DATA.STYLE && window.SHL_STAGE3D_DATA.STYLE.duyin) }));
  check('預設不帶 art=3：three.js 沒載、沒有立體場景；風格表照樣載得到（純資料）', d0.three === 'undefined' && d0.s3 === 'off' && !req0.some((u) => /three/.test(u)) && d0.style, d0);
  await p0.close();

  // ===== 2. 風格表的欄位 =====
  const pg = await ctx.newPage(); watch(pg); await pg.addInitScript(noProbe);
  await open(pg, root + '&art=3&fx=0');
  check('?art=3：立體場景就緒', (await s3Ready(pg)) === 'ready');
  const st = await pg.evaluate(() => { const S = window.SHL_STAGE3D_DATA.STYLE, P = window.SHL_STAGE3D_DATA.PAL, need = ['name', 'pal', 'wallMap', 'walls', 'roofMap', 'roofs', 'tileMap', 'tiles', 'plinth', 'ground', 'propMap', 'flora', 'props', 'light', 'tall', 'density', 'landmarks', 'backdrop'];
    return Object.keys(S).map((k) => ({ k, miss: need.filter((f) => S[k][f] === undefined), pal: !!P[S[k].pal] && ['main', 'sub', 'accent'].every((f) => P[S[k].pal][f]) })); });
  check('風格表三筆（灰窯鎮、赤石廢礦、渡陰關）欄位齊：牆材、屋頂、瓦、色盤（主／輔／點綴）、地面、植被擺件、光的性格、高矮疏密、地標', st.length >= 3 && ['huiyao', 'chishi', 'duyin'].every((k) => st.find((s) => s.k === k)) && st.every((s) => !s.miss.length && s.pal), st);

  // ===== 3. 簷下、牆腳比牆面暗 =====
  await at(pg, 'huiyao', 10); await pg.waitForTimeout(200); await hidePeople(pg);
  // 回春藥鋪（單層、懸山頂、白灰牆）：鏡頭從上往下看，貼著簷的那一段被簷擋住，「簷下」取看得到的最上一段
  const inn = await pg.evaluate(() => { const B = window.SHL_STAGE3D_DATA.AREA.huiyao.blds.hy_apoth; return { x: B.x, z: B.z + B.d / 2 - 0.06, h: B.h }; });
  const xs = [-0.62, -0.86], rows = { top: inn.h - 0.62, mid: inn.h * 0.36, foot: 0.12 };
  const wall = {}; for (const k of Object.keys(rows)) wall[k] = (await sample(pg, xs.map((dx) => [inn.x + dx, rows[k], inn.z]))).reduce((s, p) => s + p.l, 0) / xs.length;
  check('藥鋪正面：簷下（' + wall.top.toFixed(1) + '）與牆腳（' + wall.foot.toFixed(1) + '）都比牆面（' + wall.mid.toFixed(1) + '）暗', wall.top < wall.mid - 6 && wall.foot < wall.mid - 6, wall);
  // 地面：房子腳下那一圈（環境遮蔽）比空地暗——同一種地（街）上比
  const gr = await sample(pg, [[inn.x - 0.6, 0, inn.z + 0.3], [inn.x - 0.6, 0, inn.z + 1.0]]);
  await showPC(pg);
  check('地面：緊貼藥鋪牆腳的地（' + gr[0].l + '）比離牆一段的（' + gr[1].l + '）暗', gr[0].l < gr[1].l - 4, gr);

  // ===== 4. 門窗有深度：側光（下午四點，太陽偏西）時門洞裡有零件投的影 =====
  await at(pg, 'huiyao', 16); await pg.waitForTimeout(200); await hidePeople(pg);
  const door = []; for (let y = 0.2; y <= 0.9; y += 0.175) for (let dx = -0.2; dx <= 0.21; dx += 0.1) door.push([inn.x + dx, y, inn.z - 0.01]);
  const dOn = await sample(pg, door);
  await pg.evaluate(() => { const W = window.SHL_LOCAL3D._t.W(); W.sun.castShadow = false; window.SHL_LOCAL3D._t.draw(); });
  const dOff = await sample(pg, door);
  await pg.evaluate(() => { const W = window.SHL_LOCAL3D._t.W(); W.sun.castShadow = true; window.SHL_LOCAL3D._t.draw(); });
  const shaded = dOn.filter((p, i) => p.l < dOff[i].l - 6).length / door.length;
  check('門洞有深度：側光下門框、門楣、簷投在門上的影（影子開／關比對，門洞裡 ' + Math.round(shaded * 100) + '% 變暗）', shaded >= 0.25, { shaded, on: dOn.slice(0, 5).map((p) => p.l), off: dOff.slice(0, 5).map((p) => p.l) });
  await showPC(pg);
  const parts = await pg.evaluate(() => { const W = window.SHL_LOCAL3D._t.W(); let tri = 0, calls = 0; const b = W.boxes.hy_apoth; W.scene.traverse((m) => { if (!m.isMesh || !m.visible || m.userData.o3ov || !m.geometry.attributes.position) return; m.geometry.computeBoundingBox(); const bb = m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld), c = bb.getCenter(new window.THREE.Vector3()); if (c.x > b[0] && c.x < b[3] && c.z > b[2] && c.z < b[5] && bb.max.x - bb.min.x < 12) { calls++; tri += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; } }); return { tri: Math.round(tri), calls }; });
  check('一棟（藥鋪）：零件併批次後 ' + parts.calls + ' 個 mesh、' + parts.tri + ' 個三角形（幾百到一千出頭的量級）', parts.calls <= 14 && parts.tri >= 200 && parts.tri <= 1500, parts);

  // ===== 5. 夜裡燈下的光池：有衰減、偏暖 =====
  await at(pg, 'huiyao', 22); await pg.waitForTimeout(200); await hidePeople(pg);
  const L0 = await pg.evaluate(() => window.SHL_STAGE3D_DATA.AREA.huiyao.lights[1]);   // 鎮衙門口的燈
  const ring = [[L0[0], 0, L0[2] + 0.5], [L0[0], 0, L0[2] + 1.8], [L0[0], 0, L0[2] + 3.4], [L0[0], 0, L0[2] + 6.5]];
  const lOn = await sample(pg, ring);
  await pg.evaluate(() => { const W = window.SHL_LOCAL3D._t.W(); W._lk = W.lk; W.lk = [0, 0, W.lk[2]]; window.SHL_LOCAL3D._t.draw(); });
  const lOff = await sample(pg, ring);
  await pg.evaluate(() => { const W = window.SHL_LOCAL3D._t.W(); W.lk = W._lk; window.SHL_LOCAL3D._t.draw(); });
  const add = lOn.map((p, i) => Math.round((p.l - lOff[i].l) * 10) / 10), warm = lOn[0].r - lOff[0].r > lOn[0].b - lOff[0].b + 4;
  check('夜裡燈下地面有光池：離燈 0.5／1.8／3.4／6.5 單位亮了 ' + add.join('／') + '（越遠越少）、光是暖的', add[0] > 12 && add[0] > add[1] && add[1] > add[2] && add[2] >= add[3] - 1 && add[3] < add[0] * 0.3 && warm, { add, warm, on: lOn, off: lOff });

  await showPC(pg);
  // ===== 6. 三處都畫得出來 =====
  await at(pg, 'huiyao', 10); await pg.waitForTimeout(200);
  const csH = await canvasStat(pg);
  await at(pg, 'chishi', 10); await pg.waitForTimeout(250);
  const csC = await canvasStat(pg);
  await at(pg, 'huiyao', 10); await pg.waitForTimeout(200);
  const pv = await pg.evaluate(() => window.SHL_LOCAL3D._t.preview('duyin', undefined, 10));
  const csD = await canvasStat(pg);
  const hid = await pg.evaluate(() => Array.from(document.querySelectorAll('[data-testid=town] [data-testid^=bld-]')).every((e) => getComputedStyle(e).visibility === 'hidden'));
  const okc = (c) => c && c.mean > 30 && c.mean < 225 && c.sd > 18 && c.cols > 60;
  check('灰窯鎮、赤石廢礦、渡陰關預覽都畫得出來（平均／標準差／色數 ' + [csH, csC, csD].map((c) => c.mean + '/' + c.sd + '/' + c.cols).join('、') + '）', okc(csH) && okc(csC) && okc(csD) && pv && pv.area === 'duyin', { pv });
  check('渡陰關預覽：4–5 棟建築＋城牆、關樓；名牌與點擊框先藏起來', pv.blds.length >= 4 && pv.blds.length <= 5 && hid && await pg.evaluate(() => window.SHL_STAGE3D_DATA.PREVIEW.duyin.props.some((p) => p[0] === 'citywall') && window.SHL_STAGE3D_DATA.PREVIEW.duyin.props.some((p) => p[0] === 'gatetower')), { blds: pv.blds.map((b) => b.id), hid });
  check('渡陰關跟灰窯鎮一眼分得出：整體偏冷（藍減紅 ' + (csD.b - csD.r) + ' 對 ' + (csH.b - csH.r) + '）', (csD.b - csD.r) - (csH.b - csH.r) > 12, { duyin: csD, huiyao: csH });

  // ===== 7. 同一張擺設表（灰窯鎮）換一筆風格：牆材、屋頂形式、顏色都不同 =====
  const a0 = await pg.evaluate(() => window.SHL_LOCAL3D._t.preview('huiyao', undefined, 10));
  const s0 = await canvasStat(pg);
  const a1 = await pg.evaluate(() => window.SHL_LOCAL3D._t.preview('huiyao', 'duyin', 10));
  const s1 = await canvasStat(pg);
  const dw = a0.blds.filter((b, i) => b.wall !== a1.blds[i].wall).length, dr = a0.blds.filter((b, i) => b.roof !== a1.blds[i].roof).length, dt = a0.blds.filter((b, i) => b.tile !== a1.blds[i].tile).length;
  check('同一張灰窯鎮擺設表換成渡陰關的風格：' + dw + ' 棟牆材、' + dr + ' 棟屋頂形式、' + dt + ' 棟瓦種不同；畫面偏冷（藍減紅 ' + (s0.b - s0.r) + ' → ' + (s1.b - s1.r) + '）', dw >= 4 && dr >= 3 && dt >= 2 && (s1.b - s1.r) - (s0.b - s0.r) > 10, { a0: a0.blds, a1: a1.blds, s0, s1 });
  await pg.evaluate(() => window.SHL_LOCAL3D._t.preview());
  const back = await pg.evaluate(() => ({ area: window.SHL_LOCAL3D.state().area, n: document.querySelectorAll('[data-testid=town] [data-testid^=bld-]').length, vis: Array.from(document.querySelectorAll('[data-testid=town] [data-testid^=bld-]')).every((e) => getComputedStyle(e).visibility !== 'hidden') }));
  check('預覽收起：回到灰窯鎮、8 個 bld-* 都看得見', back.area === 'huiyao' && back.n === 8 && back.vis, back);
  const hc = await pg.evaluate(() => { window.SHL_LOCAL3D._t.preview('duyin', undefined, 10); const W = window.SHL_LOCAL3D._t.W(); const ok = W.a === 'duyin'; window.SHL._k.emit(); return { ok, after: window.SHL_LOCAL3D._t.W().a }; });
  check('預覽中只要重畫一次就回到真的場景（不會卡在預覽）', hc.ok && hc.after === 'huiyao', hc);

  // ===== 8. 單幀時間：跟 BASE 同一刻 A/B =====
  if (!gitOK) check('（略過）讀不到 git 的 BASE 版本，無法 A/B', true);
  else {
    const srvB = await serve(true), rootB = 'http://127.0.0.1:' + srvB.address().port + q;
    const ctxB = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const pa = await ctxB.newPage(); await pa.addInitScript(noProbe); await open(pa, rootB + '&art=3&fx=0'); await s3Ready(pa);
    for (const id of ['huiyao', 'chishi']) {
      for (const p of [pa, pg]) { await at(p, id, 10); await p.waitForTimeout(300); await p.evaluate(() => window.SHL_LOCAL3D._t.bench(4)); }
      const ta = [], tb = [];
      for (let i = 0; i < 30; i++) { ta.push((await pa.evaluate(() => window.SHL_LOCAL3D._t.bench(1))).avg); tb.push((await pg.evaluate(() => window.SHL_LOCAL3D._t.bench(1))).avg); }
      const A = med(ta), B = med(tb);
      check((id === 'huiyao' ? '灰窯鎮' : '赤石廢礦') + '：單幀時間不比基準慢（同一刻 A/B 各 30 次中位數：改前 ' + A + 'ms、改後 ' + B + 'ms）', B <= A * 1.05, { A, B, ta, tb });
    }
    // 最低一級（改前 level 1；改後 level 2）也要比改前快
    await pa.evaluate(() => { window.SHL_STAGE3D._t.setLevel(1); Object.values([window.SHL_LOCAL3D._t.W()]).forEach((w) => { w.sun.castShadow = false; }); });
    await pg.evaluate(() => { window.SHL_STAGE3D._t.setLevel(2); window.SHL_LOCAL3D._t.W().sun.castShadow = false; });
    const la = [], lb = [];
    for (let i = 0; i < 20; i++) { la.push((await pa.evaluate(() => window.SHL_LOCAL3D._t.bench(1))).avg); lb.push((await pg.evaluate(() => window.SHL_LOCAL3D._t.bench(1))).avg); }
    check('最低一級：改後（level 2）' + med(lb) + 'ms 比改前最低一級（level 1）' + med(la) + 'ms 快', med(lb) < med(la), { la, lb });
    await pg.evaluate(() => { window.SHL_STAGE3D._t.setLevel(0); window.SHL_LOCAL3D._t.W().sun.castShadow = true; });
    if (WANT_SHOTS) {
      fs.mkdirSync(SHOTS, { recursive: true });
      const shot = async (p, f) => { const fp = path.join(SHOTS, f); await p.screenshot({ path: fp, type: 'jpeg', quality: 82 }); if (fs.statSync(fp).size > 300 * 1024) await p.screenshot({ path: fp, type: 'jpeg', quality: 70 }); };
      for (const [id, h, f] of [['huiyao', 10, 'huiyao-day'], ['huiyao', 22, 'huiyao-night'], ['chishi', 10, 'chishi-day'], ['chishi', 22, 'chishi-night']]) {
        await at(pa, id, h); await pa.waitForTimeout(300); await shot(pa, 'devart3d-20-before-' + f + '.jpg');
        await at(pg, id, h); await pg.waitForTimeout(300); await shot(pg, 'devart3d-20-after-' + f + '.jpg');
      }
    }
    await ctxB.close(); srvB.close();
  }

  // ===== 9. 截圖 =====
  if (WANT_SHOTS) {
    fs.mkdirSync(SHOTS, { recursive: true });
    const shot = async (f) => { const fp = path.join(SHOTS, f); await pg.screenshot({ path: fp, type: 'jpeg', quality: 82 }); if (fs.statSync(fp).size > 300 * 1024) await pg.screenshot({ path: fp, type: 'jpeg', quality: 70 }); };
    const town = async (h, wx, f) => { await at(pg, 'huiyao', h, wx); await pg.waitForTimeout(300); await shot(f); };
    await town(10, null, 'devart3d-01-huiyao-day.jpg'); await town(17, null, 'devart3d-02-huiyao-dusk.jpg'); await town(22, null, 'devart3d-03-huiyao-night.jpg');
    await town(6, null, 'devart3d-04-huiyao-dawn.jpg'); await town(14, 'rain', 'devart3d-05-huiyao-rain.jpg');
    // 拉近看一棟：鎮衙、客棧
    for (const [id, f] of [['hy_board', 'devart3d-06-zoom-board.jpg'], ['hy_inn', 'devart3d-07-zoom-inn.jpg']]) {
      await at(pg, 'huiyao', 10); await pg.waitForTimeout(200);
      await pg.evaluate((id) => { const L = window.SHL_LOCAL3D._t, W = L.W(), b = W.boxes[id], c = W.A.cam, o = { width: c.width, target: c.target.slice(), follow: c.follow }; c.width = 10; c.follow = 0; c.target = [(b[0] + b[3]) / 2, 0, b[5] - 0.9]; L.place(b[3] + 0.4, b[5] + 1.1, 0); Object.assign(c, o); }, id);
      await pg.waitForTimeout(150); await shot(f);
    }
    await at(pg, 'chishi', 10); await pg.waitForTimeout(300); await shot('devart3d-08-chishi-day.jpg');
    await at(pg, 'chishi', 22); await pg.waitForTimeout(300); await shot('devart3d-09-chishi-night.jpg');
    await at(pg, 'huiyao', 10); await pg.waitForTimeout(200);
    await pg.evaluate(() => window.SHL_LOCAL3D._t.preview('duyin', undefined, 10)); await shot('devart3d-10-duyin-day.jpg');
    await pg.evaluate(() => window.SHL_LOCAL3D._t.preview('duyin', undefined, 22)); await shot('devart3d-11-duyin-night.jpg');
    await pg.evaluate(() => window.SHL_LOCAL3D._t.preview('huiyao', 'duyin', 10)); await shot('devart3d-12-huiyao-layout-duyin-style.jpg');
    await pg.evaluate(() => window.SHL_LOCAL3D._t.preview()); await pg.waitForTimeout(200);
    // 並排：灰窯鎮｜渡陰關（各取 3D 畫面那一塊，拼成一張 1280×720）
    await at(pg, 'huiyao', 10); await pg.waitForTimeout(300);
    const grab = () => pg.evaluate(() => document.querySelector('[data-testid=stage3d]').toDataURL('image/png'));
    const left = await grab(); await pg.evaluate(() => window.SHL_LOCAL3D._t.preview('duyin', undefined, 10)); const right = await grab(); await pg.evaluate(() => window.SHL_LOCAL3D._t.preview());
    const pair = await ctx.newPage();
    await pair.setContent('<body style="margin:0;background:#141210;width:1280px;height:720px;display:flex;align-items:center;justify-content:center;gap:8px;font:16px serif;color:#d8cdb5"><figure style="margin:0;text-align:center"><img src="' + left + '" style="width:632px;image-rendering:pixelated"><figcaption>灰窯鎮（白天）</figcaption></figure><figure style="margin:0;text-align:center"><img src="' + right + '" style="width:632px;image-rendering:pixelated"><figcaption>渡陰關（同一套零件、另一筆風格）</figcaption></figure></body>');
    await pair.waitForTimeout(200); const fp = path.join(SHOTS, 'devart3d-13-side-by-side.jpg'); await pair.screenshot({ path: fp, type: 'jpeg', quality: 85 }); await pair.close();
    console.log('截圖已存：' + SHOTS);
  }

  check('console 0 error', consoleErrors.length === 0, consoleErrors.slice(0, 5));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS' + (pass === results.length ? '' : '，' + (results.length - pass) + ' FAIL'));
  process.exit(pass === results.length ? 0 : 1);
})();
