/* 《山海錄》DEV-MAP-INK：世界地圖水墨試作（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devmapink.js [--shots]
 *   --shots  另存給製作人看的對照截圖（1280×720、deviceScaleFactor 2）至 docs/evidence/shots-devmapink-1130/
 * 涵蓋：沒開時不載入 PixiJS、地圖除了切換鈕以外逐像素不變；切換鈕開關、偏好存起來；?ink=1 直接開；
 *       試作模式下 node-*／wpt-* 都點得到、資訊卡與鍵盤照舊；層級規則（各倍率出現哪些類型的點、遠看不畫野徑）；
 *       沒有 WebGL、PixiJS 載不到時退回原本的地圖並在主控台說一聲；量開圖與縮放一步的時間（只印，不設門檻）；console 0 error。
 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const SHOTS = path.join(ROOT, 'docs/evidence/shots-devmapink-1130');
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
const view = (page) => page.evaluate(() => window.SHL_WMAP.view());
async function still(page) { for (let i = 0; i < 200; i++) { if (!(await view(page)).anim) return; await page.waitForTimeout(20); } }
async function idle(page) { for (let i = 0; i < 400; i++) { const q = await page.evaluate(() => ({ a: window.SHL_WMAP.view().anim, q: window.SHL_WORLDMAP.tileStats().queue })); if (!q.a && !q.q) return; await page.waitForTimeout(50); } }
const setView = (page, cx, cy, z) => page.evaluate((v) => window.SHL_WMAP.setView(v, 0), { cx, cy, z });
const inkSt = (page) => page.evaluate(() => window.SHL_WMAP_INK.status());
async function inkReady(page) { for (let i = 0; i < 200; i++) { const s = await inkSt(page); if (s === 'ready' || s === 'failed') return s; await page.waitForTimeout(50); } return inkSt(page); }
const mapState = (page) => page.evaluate(() => {
  const m = document.querySelector('.wmap'), b = document.querySelector('[data-testid=btn-ink]'), t = document.querySelector('.wm-tiles');
  return { ink: m.classList.contains('ink'), canvas: !!document.querySelector('.wmap [data-testid=wm-ink]'), pixi: !!window.PIXI, scripts: document.querySelectorAll('script[src*="pixi"]').length, btn: b ? b.className : null, tiles: t ? getComputedStyle(t).display : null };
});
// 某倍率下畫面上「只能看的點」的類型；有沒有不在路線上的野徑
const tierInfo = (page) => page.evaluate(() => {
  const WO = window.SHL_WORLD, types = {};
  document.querySelectorAll('.wmap .wpt[data-testid^=wpt-]').forEach((e) => { const p = WO.POINTS[e.getAttribute('data-v')]; if (p) types[p.type] = (types[p.type] || 0) + 1; });
  return { types, trails: document.querySelectorAll('.wmap .wr.tr:not(.on)').length, roads: document.querySelectorAll('.wmap .wr.rd:not(.on)').length, nodes: document.querySelectorAll('.wmap .mnode').length };
});
// 元素中心點最上層的是不是它自己
const clickable = (page, sel) => page.evaluate((sel) => Array.from(document.querySelectorAll(sel)).map((e) => { const r = e.getBoundingClientRect(), m = document.querySelector('.wmap').getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2; if (x < m.left || y < m.top || x > m.right || y > m.bottom) return [e.getAttribute('data-testid'), null]; const t = document.elementFromPoint(x, y); return [e.getAttribute('data-testid'), !!t && t.closest('[data-testid]') === e]; }).filter((a) => a[1] !== null), sel);
async function open(page, url) {
  await page.goto(url);
  await page.waitForSelector('[data-testid=town]');
  await page.evaluate(() => window.SHL.toMap());
  await page.waitForSelector('[data-testid=worldmap]');
}
// 地圖本身（藏起右上工具列）的截圖，給逐像素比對
async function mapPng(page, cx, cy, z) {
  await setView(page, cx, cy, z); await idle(page); await page.waitForTimeout(150);
  await page.mouse.move(5, 715);
  await page.evaluate(() => { document.querySelector('.wm-ctl').style.visibility = 'hidden'; });
  const b = await page.locator('[data-testid=worldmap]').screenshot();
  await page.evaluate(() => { document.querySelector('.wm-ctl').style.visibility = ''; });
  return b;
}

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0';
  const browser = await chromium.launch();
  const consoleErrors = [];
  const watch = (page, reqs, warns) => {
    page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); if (warns && m.type() === 'warning') warns.push(m.text()); });
    page.on('pageerror', (e) => consoleErrors.push('pageerror: ' + e.message));
    if (reqs) page.on('request', (r) => reqs.push(r.url()));
  };
  const perf = {};

  // ===== 1. 沒開：不載入 PixiJS；地圖除了切換鈕以外逐像素不變 =====
  const ctxA = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const pa = await ctxA.newPage(); const reqA = []; watch(pa, reqA);
  await open(pa, base);
  await idle(pa);
  const s0 = await mapState(pa);
  check('沒開：預設關閉，地圖上有「水墨（試作）」鈕，沒有水墨畫布、瓦片照舊', !s0.ink && !s0.canvas && s0.btn && !/\bon\b/.test(s0.btn) && s0.tiles !== 'none', s0);
  check('沒開：不載入 PixiJS（沒有 script、沒有請求、沒有 window.PIXI）', !s0.pixi && s0.scripts === 0 && !reqA.some((u) => /pixi/.test(u)), reqA.filter((u) => /pixi/.test(u)));
  // 對照組：把試作的入口腳本擋掉（＝本包之前的地圖）
  const ctxB = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  await ctxB.route('**/js/ui_world_ink.js', (r) => r.abort());
  const pb = await ctxB.newPage();
  pb.on('pageerror', (e) => consoleErrors.push('pageerror(對照): ' + e.message));
  await open(pb, base);
  const same = [];
  for (const [cx, cy, z] of [[160, 146, 4], [160, 146, 12], [160, 146, 16], [160, 146, 32], [199, 140, 2]]) {
    const a = await mapPng(pa, cx, cy, z), b = await mapPng(pb, cx, cy, z);
    same.push([z, a.equals(b)]);
  }
  check('沒開：地圖（藏起右上工具列後）跟沒有試作腳本時逐像素相同（倍率 4／12／16／32／2）', same.every((x) => x[1]), same);
  await ctxB.close();

  // ===== 2. 切換鈕：打開 → PixiJS 接管底圖；偏好存起來 =====
  await setView(pa, 160, 146, 16); await idle(pa);
  const t0 = Date.now();
  await pa.click('[data-testid=btn-ink]');
  const st1 = await inkReady(pa);
  perf.firstLoadMs = Date.now() - t0;
  const s1 = await mapState(pa);
  const pref = await pa.evaluate(() => localStorage.getItem('shl-wm-ink'));
  check('按「水墨（試作）」：載入 PixiJS 一次、底圖換成水墨畫布、瓦片層藏起來、鈕亮起', st1 === 'ready' && s1.ink && s1.canvas && s1.pixi && s1.scripts === 1 && s1.tiles === 'none' && /\bon\b/.test(s1.btn), { st1, s1 });
  check('偏好存起來（localStorage shl-wm-ink = 1）', pref === '1', pref);
  // 畫布真的畫了東西：讀回幾點，不是單一顏色
  const px = await pa.evaluate(() => { const c = document.querySelector('[data-testid=wm-ink]'); const t = document.createElement('canvas'); t.width = 40; t.height = 28; const g = t.getContext('2d'); window.SHL_WMAP_INK.frame(window.SHL_WMAP.view()); g.drawImage(c, 0, 0, 40, 28); const d = g.getImageData(0, 0, 40, 28).data; const s = new Set(); for (let i = 0; i < d.length; i += 4) s.add(d[i] >> 3 << 10 | d[i + 1] >> 3 << 5 | d[i + 2] >> 3); return s.size; });
  check('水墨畫布有內容（縮圖取樣有 ' + px + ' 種顏色）', px > 20, px);

  // ===== 3. 試作模式下介面照舊：data-testid、點擊、鍵盤、資訊卡 =====
  await pa.click('[data-testid=btn-region]'); await still(pa); await pa.waitForTimeout(100);
  const c1 = await clickable(pa, '.wmap .mnode');
  check('預設視野：可前往地點 node-* 都是獨立圖示、點得到（' + c1.length + ' 個）', c1.length >= 13 && c1.every((x) => x[1]), c1.filter((x) => !x[1]));
  await pa.click('[data-testid=node-qingwu]');
  check('點地點設目的地照舊（青霧藥林）', await pa.evaluate(() => window.SHL.state.dest === 'qingwu'));
  await pa.click('[data-testid=node-qingwu]');
  await setView(pa, 160, 146, 32); await still(pa);
  const c2 = await clickable(pa, '.wmap .wpt[data-testid^=wpt-]');
  const okW = c2.filter((x) => x[1]);
  check('拉到最近：只能看的點 wpt-* 點得到（' + okW.length + '／' + c2.length + ' 個中心點沒被蓋住）', okW.length >= 3 && okW.length >= c2.length * 0.8, c2.filter((x) => !x[1]));
  const wid = okW[0] && okW[0][0];
  await pa.click('[data-testid=' + wid + ']');
  const card = await pa.evaluate(() => { const c = document.querySelector('[data-testid=wcard]'); return c ? document.querySelector('[data-testid=wcard-name]').textContent : null; });
  check('點只能看的點：資訊卡照舊（' + card + '）', !!card && (await mapState(pa)).ink, card);
  await pa.click('[data-testid=wcard] .wclose');
  await pa.keyboard.press('-'); await still(pa);
  check('鍵盤 － 拉遠一階（32 → 24）', (await view(pa)).z === 24);
  await pa.click('[data-testid=btn-zoom-in]'); await still(pa);
  check('「＋」鈕拉近一階（24 → 32）', (await view(pa)).z === 32);

  // ===== 4. 層級規則 =====
  const RULE = await pa.evaluate(() => { const I = window.SHL_WMAP_INK, o = {}; ['大城', '城', '鎮', '總壇', '聚落', '村', '關口', '渡口', '驛站', '地標', '廟壇', '裂口', '地城', '據點', '野外', '收贓點'].forEach((t) => { o[t] = I.tierZ(t); }); return o; });
  check('層級規則：城鎮 4、聚落／關口／地標等 8、據點／野外／收贓點 24', RULE.城 === 4 && RULE.鎮 === 4 && RULE.聚落 === 8 && RULE.關口 === 8 && RULE.地標 === 8 && RULE.據點 === 24 && RULE.野外 === 24 && RULE.收贓點 === 24, RULE);
  const tiers = {};
  for (const z of [4, 8, 12, 16, 24, 32]) {
    await setView(pa, 160, 146, z); await still(pa);
    const ti = await tierInfo(pa); tiers[z] = ti;
    const bad = Object.keys(ti.types).filter((t) => (RULE[t] || 24) > z);
    check('倍率 ' + z + '：出現的只能看的點都合規則（' + JSON.stringify(ti.types) + '）', bad.length === 0, bad);
  }
  check('近（24）才出現據點／野外：16 沒有、24 有', !tiers[16].types.據點 && !tiers[16].types.野外 && (tiers[24].types.據點 || tiers[24].types.野外) > 0, { z16: tiers[16].types, z24: tiers[24].types });
  check('中距離（8–16）出現聚落、關口或地標', ['聚落', '關口', '地標', '廟壇'].some((t) => tiers[12].types[t] || tiers[16].types[t]), tiers[12].types);
  check('遠（4）只畫官道與水：不畫野徑；中距離（12）野徑出來', tiers[4].trails === 0 && tiers[4].roads > 0 && tiers[12].trails > 0, { z4: tiers[4], z12: tiers[12].trails });
  check('可前往的地點各倍率都在（遠看收成聚合，不靠層級規則藏起來）', [4, 12, 32].every((z) => tiers[z].nodes > 0 || z === 4), { 4: tiers[4].nodes, 12: tiers[12].nodes, 32: tiers[32].nodes });
  // 對照：關掉試作時倍率 16 就有據點（原本的規則），證明規則只在試作生效
  await pa.click('[data-testid=btn-ink]'); await pa.waitForTimeout(50);
  await setView(pa, 160, 146, 16); await still(pa);
  const off16 = await tierInfo(pa), s2 = await mapState(pa);
  check('再按一次關掉：回到原本的地圖（瓦片回來、沒有水墨畫布）、原本的層級（倍率 16 就有據點）', !s2.ink && !s2.canvas && s2.tiles !== 'none' && off16.types.據點 > 0 && (await pa.evaluate(() => localStorage.getItem('shl-wm-ink'))) === '0', { s2, off16: off16.types });

  // ===== 5. 時間（只量、不設門檻） =====
  await pa.click('[data-testid=btn-ink]'); await inkReady(pa);
  await pa.click('[data-testid=btn-region]'); await still(pa);
  await pa.evaluate(() => window.SHL.enterHere()); await pa.waitForSelector('[data-testid=town]');
  const tOpen = Date.now();
  await pa.evaluate(() => window.SHL.toMap()); await pa.waitForSelector('.wmap.ink [data-testid=wm-ink]');
  await pa.evaluate(() => new Promise((r) => requestAnimationFrame(() => r())));
  perf.openMs = Date.now() - tOpen;
  const steps = [];
  for (let i = 0; i < 2; i++) { const t = Date.now(); await pa.click('[data-testid=btn-zoom-in]'); await still(pa); steps.push(Date.now() - t); }
  for (let i = 0; i < 4; i++) { const t = Date.now(); await pa.click('[data-testid=btn-zoom-out]'); await still(pa); steps.push(Date.now() - t); }
  perf.zoomStepMs = steps;   // 16→24→32，再 32→24→16→12→8
  // 一幀水墨底圖的成本：畫 10 幀，每幀讀回一點逼 GPU 做完（無頭 Chromium 多半是軟體算圖，真的顯示卡會快很多）
  perf.frameMs = await pa.evaluate(() => { const v = window.SHL_WMAP.view(), I = window.SHL_WMAP_INK, gl = document.querySelector('[data-testid=wm-ink]').getContext('webgl2'), px = new Uint8Array(4), t = performance.now(); for (let i = 0; i < 10; i++) { I.frame(Object.assign({}, v, { z: v.z * (1 + i * 0.01) })); if (gl) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } return Math.round((performance.now() - t) / 10 * 10) / 10; });
  // 對照：關掉試作時縮放一步
  await pa.click('[data-testid=btn-ink]'); await pa.waitForTimeout(50);
  const offSteps = [];
  for (const d of ['in', 'out']) { const t = Date.now(); await pa.click('[data-testid=btn-zoom-' + d + ']'); await still(pa); offSteps.push(Date.now() - t); }
  perf.zoomStepOffMs = offSteps;
  console.log('PERF  ' + JSON.stringify(perf));
  check('量到試作模式的開圖與縮放時間（數字見 PERF，不設門檻）', perf.openMs > 0 && steps.length === 6);
  await ctxA.close();

  // ===== 6. ?ink=1 直接開；退回機制 =====
  const ctxC = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const pc = await ctxC.newPage(); watch(pc);
  await open(pc, base + '&ink=1');
  const sC = await inkReady(pc), mC = await mapState(pc);
  check('網址 ?ink=1：沒存偏好也直接開水墨', sC === 'ready' && mC.ink && mC.canvas, { sC, mC });
  await ctxC.close();

  const ctxD = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  await ctxD.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, o) { return /webgl/.test(t) ? null : g.call(this, t, o); }; });
  const pd = await ctxD.newPage(); const reqD = [], warnD = []; watch(pd, reqD, warnD);
  await open(pd, base + '&ink=1');
  const sD = await inkReady(pd); await idle(pd);
  const mD = await mapState(pd);
  check('沒有 WebGL：退回原本的地圖（瓦片照舊、沒有水墨）、不去載 PixiJS', sD === 'failed' && !mD.ink && !mD.canvas && mD.tiles !== 'none' && !reqD.some((u) => /pixi/.test(u)), { sD, mD });
  check('退回時主控台說一聲、切換鈕標成無法使用', warnD.some((t) => /水墨試作/.test(t) && /WebGL/.test(t)) && /\bfail\b/.test(mD.btn), { warn: warnD.filter((t) => /水墨/.test(t)), btn: mD.btn });
  const cD = await clickable(pd, '.wmap .mnode');
  check('退回後地點照樣點得到', cD.length >= 13 && cD.every((x) => x[1]));
  await ctxD.close();

  const ctxE = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  await ctxE.route('**/js/vendor/pixi.min.js', (r) => r.abort());
  const pe = await ctxE.newPage(); const warnE = [];
  pe.on('console', (m) => { if (m.type() === 'warning') warnE.push(m.text()); else if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) consoleErrors.push(m.text()); });
  pe.on('pageerror', (e) => consoleErrors.push('pageerror: ' + e.message));
  await open(pe, base + '&ink=1');
  const sE = await inkReady(pe), mE = await mapState(pe);
  check('PixiJS 載不到：同樣退回原本的地圖並說一聲', sE === 'failed' && !mE.ink && mE.tiles !== 'none' && warnE.some((t) => /水墨試作/.test(t)), { sE, mE, warn: warnE.filter((t) => /水墨/.test(t)) });
  await ctxE.close();

  // ===== 7. 給製作人看的對照截圖（1280×720、deviceScaleFactor 2） =====
  if (WANT_SHOTS) {
    fs.mkdirSync(SHOTS, { recursive: true });
    const VIEWS = [['z06-whole', 160, 146, 6], ['z12-mid', 160, 146, 12], ['z32-near', 160, 146, 32]];
    let n = 1;
    for (const ink of [false, true]) {
      const cx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
      const p = await cx.newPage(); watch(p);
      await open(p, base + (ink ? '&ink=1' : ''));
      if (ink) await inkReady(p);
      for (const [nm, x, y, z] of VIEWS) {
        await setView(p, x, y, z); await idle(p); await p.waitForTimeout(300); await p.mouse.move(1270, 715);
        const f = 'devmapink-0' + n++ + '-' + (ink ? 'ink' : 'old') + '-' + nm + '.png';
        await p.screenshot({ path: path.join(SHOTS, f) }); console.log('SHOT  ' + f);
      }
      if (ink) {
        await setView(p, 160, 146, 32); await still(p);
        const ok = (await clickable(p, '.wmap .wpt[data-testid^=wpt-]')).filter((x) => x[1]);
        await p.click('[data-testid=' + ok[0][0] + ']'); await p.waitForSelector('[data-testid=wcard]'); await p.mouse.move(1270, 715);
        const f = 'devmapink-07-ink-card.png'; await p.screenshot({ path: path.join(SHOTS, f) }); console.log('SHOT  ' + f);
      }
      await cx.close();
    }
  }

  check('console 0 error', consoleErrors.length === 0, consoleErrors.slice(0, 5));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS' + (pass === results.length ? '' : '，' + (results.length - pass) + ' FAIL'));
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
