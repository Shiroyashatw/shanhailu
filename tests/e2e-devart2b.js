/* 《山海錄》DEV-ART2-b：共用舞台與水墨輿圖（Node + Playwright，headless Chromium）。原 tests/e2e-devmapink.js 改名改寫：開關從 ?ink 換成 ?art，預設打開。
 * 用法：node tests/e2e-devart2b.js [--shots]
 *   --shots  另存給製作人看的截圖（1280×720、deviceScaleFactor 2）至 docs/evidence/shots-devart2b-1130/
 * 涵蓋：?art=0 不載入 PixiJS、地圖除了切換鈕以外逐像素跟沒有舞台時相同；預設打開、只載一次、選單與工具列的開關、偏好存起來、?art=1 蓋過偏好；
 *       水墨模式下 node-*／wpt-* 都點得到、資訊卡與鍵盤照舊；層級規則（DEV-ART2-a：只留城、總壇一級，水墨與否一樣；水墨時遠看不畫野徑）；
 *       每一區的筆墨畫在那一區的點底下（posOf）；時辰與天候調色（白天、黃昏、夜、雨）；fx=0 下同一個視角畫兩次逐像素相同；
 *       立牌（SHL_ICONS 的像素圖站上去、有影子）；退回：沒有 WebGL、PixiJS 載不到、算圖太慢（退回並提示）、偏慢（降級 level 1）；
 *       效能：底圖快取之後拖曳與縮放沒有超過 50ms 的一幀；SHL_STAGE.bench() 量一幀；PerspectiveMesh 拿像素圖的小實驗（只印）；console 0 error。 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const SHOTS = path.join(ROOT, 'docs/evidence/shots-devart2b-1130');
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
// 停下來而且底圖畫好了（水墨：舞台 ready 且沒有在畫；像素：瓦片佇列清空）
async function idle(page) {
  for (let i = 0; i < 600; i++) {
    const q = await page.evaluate(() => { const I = window.SHL_WMAP_INK, st = I ? I.status() : 'off'; return { a: window.SHL_WMAP.view().anim, st, b: I ? I.busy() : false, q: window.SHL_WORLDMAP.tileStats().queue, ink: !!document.querySelector('.wmap.ink') }; });
    if (!q.a && (q.ink ? q.st === 'ready' && !q.b : !q.q)) return;
    await page.waitForTimeout(40);
  }
}
const setView = (page, cx, cy, z) => page.evaluate((v) => window.SHL_WMAP.setView(v, 0), { cx, cy, z });
const stSt = (page) => page.evaluate(() => window.SHL_STAGE.status());
async function stReady(page) { for (let i = 0; i < 300; i++) { const s = await stSt(page); if (s === 'ready' || s === 'failed') return s; await page.waitForTimeout(40); } return stSt(page); }
const mapState = (page) => page.evaluate(() => {
  const m = document.querySelector('.wmap'), b = document.querySelector('[data-testid=btn-art]'), t = document.querySelector('.wm-tiles');
  return { ink: m.classList.contains('ink'), canvas: !!document.querySelector('.wmap [data-testid=stage]'), pixi: !!window.PIXI, scripts: document.querySelectorAll('script[src*="pixi"]').length, btn: b ? b.className : null, tiles: t ? getComputedStyle(t).display : null };
});
const tierInfo = (page) => page.evaluate(() => {
  const WO = window.SHL_WORLD, types = {};
  document.querySelectorAll('.wmap .wpt[data-testid^=wpt-]').forEach((e) => { const p = WO.POINTS[e.getAttribute('data-v')]; if (p) types[p.type] = (types[p.type] || 0) + 1; });
  return { types, trails: document.querySelectorAll('.wmap .wr.tr:not(.on)').length, roads: document.querySelectorAll('.wmap .wr.rd:not(.on)').length, nodes: document.querySelectorAll('.wmap .mnode').length };
});
const clickable = (page, sel) => page.evaluate((sel) => Array.from(document.querySelectorAll(sel)).map((e) => { const r = e.getBoundingClientRect(), m = document.querySelector('.wmap').getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2; if (x < m.left || y < m.top || x > m.right || y > m.bottom) return [e.getAttribute('data-testid'), null]; const t = document.elementFromPoint(x, y); return [e.getAttribute('data-testid'), !!t && t.closest('[data-testid]') === e]; }).filter((a) => a[1] !== null), sel);
async function open(page, url) {
  await page.goto(url);
  await page.waitForSelector('[data-testid=town]');
  await page.evaluate(() => window.SHL.toMap());
  await page.waitForSelector('[data-testid=worldmap]');
}
async function mapPng(page, cx, cy, z) {
  await setView(page, cx, cy, z); await idle(page); await page.waitForTimeout(150);
  await page.mouse.move(5, 715);
  await page.evaluate(() => { document.querySelector('.wm-ctl').style.visibility = 'hidden'; });
  const b = await page.locator('[data-testid=worldmap]').screenshot();
  await page.evaluate(() => { document.querySelector('.wm-ctl').style.visibility = ''; });
  return b;
}
// 舞台畫布縮圖取樣：顏色數、某幾點的顏色（同一個工作裡先 render 再 drawImage，不用 preserveDrawingBuffer）
const canvasInfo = (page, pts) => page.evaluate((pts) => {
  const c = document.querySelector('[data-testid=stage]'); if (!c) return null;
  window.SHL_STAGE.render();
  const t = document.createElement('canvas'); t.width = 796; t.height = 560; const g = t.getContext('2d'); g.drawImage(c, 0, 0, 796, 560);
  const d = g.getImageData(0, 0, 796, 560).data, s = new Set();
  for (let i = 0; i < d.length; i += 4 * 97) s.add(d[i] >> 3 << 10 | d[i + 1] >> 3 << 5 | d[i + 2] >> 3);
  let sum = 0; for (let i = 0; i < d.length; i += 4 * 31) sum += d[i] + d[i + 1] + d[i + 2];
  return { colors: s.size, mean: Math.round(sum / (d.length / (4 * 31)) / 3), px: (pts || []).map(([x, y]) => { const i = (y * 796 + x) * 4; return [d[i], d[i + 1], d[i + 2]]; }) };
}, pts);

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

  // ===== 1. ?art=0：不載入 PixiJS；地圖除了切換鈕以外逐像素跟沒有舞台時相同 =====
  const ctxA = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const pa = await ctxA.newPage(); const reqA = []; watch(pa, reqA);
  await open(pa, base + '&art=0');
  await idle(pa);
  const s0 = await mapState(pa);
  check('?art=0：像素地圖、有「水墨」鈕（沒亮）、沒有舞台畫布、瓦片照舊', !s0.ink && !s0.canvas && s0.btn && !/\bon\b/.test(s0.btn) && s0.tiles !== 'none', s0);
  check('?art=0：不載入 PixiJS（沒有 script、沒有請求、沒有 window.PIXI）', !s0.pixi && s0.scripts === 0 && !reqA.some((u) => /pixi/.test(u)), reqA.filter((u) => /pixi/.test(u)));
  const ctxB = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  await ctxB.route(/js\/(stage|stage_data|ui_world_ink)\.js$/, (r) => r.abort());
  const pb = await ctxB.newPage();
  pb.on('pageerror', (e) => consoleErrors.push('pageerror(對照): ' + e.message));
  await open(pb, base);
  const same = [];
  for (const [cx, cy, z] of [[160, 146, 4], [160, 146, 12], [160, 146, 16], [160, 146, 32], [199, 140, 2]]) {
    const a = await mapPng(pa, cx, cy, z), b = await mapPng(pb, cx, cy, z);
    same.push([z, a.equals(b)]);
  }
  check('?art=0：地圖（藏起右上工具列後）跟沒有舞台腳本時逐像素相同（倍率 4／12／16／32／2）', same.every((x) => x[1]), same);
  await ctxB.close(); await ctxA.close();

  // ===== 2. 預設打開：只載一次 PixiJS、底圖換成水墨；選單與工具列的開關、偏好 =====
  const ctxM = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const pm = await ctxM.newPage(); const reqM = []; watch(pm, reqM);
  const t0 = Date.now();
  await open(pm, base);
  const st1 = await stReady(pm); await idle(pm);
  perf.firstLoadMs = Date.now() - t0;
  const s1 = await mapState(pm);
  check('預設（沒帶 art、沒存偏好）：水墨輿圖打開，載入 PixiJS 一次、舞台畫布接上、瓦片層藏起來、鈕亮起', st1 === 'ready' && s1.ink && s1.canvas && s1.pixi && s1.scripts === 1 && s1.tiles === 'none' && /\bon\b/.test(s1.btn), { st1, s1 });
  const ci = await canvasInfo(pm);
  check('水墨畫布有內容（縮圖取樣有 ' + (ci && ci.colors) + ' 種顏色）', ci && ci.colors > 20, ci && ci.colors);
  const L8 = await pm.evaluate(() => ['ground', 'tilt', 'shadow', 'stand', 'depth', 'light', 'weather'].map((k) => !!window.SHL_STAGE.layer(k)));
  check('舞台 7 層＋DOM＝8 層（ground、tilt、shadow、stand、depth、light、weather）', L8.every(Boolean), L8);
  const aria = await pm.evaluate(() => { const c = document.querySelector('[data-testid=stage]'); return [c.getAttribute('aria-hidden'), getComputedStyle(c).pointerEvents]; });
  check('畫布只畫圖：aria-hidden、不吃點擊', aria[0] === 'true' && aria[1] === 'none', aria);
  // 整頁重繪（進鎮再出來）：同一張畫布接回去，不重建 PixiJS
  const cv1 = await pm.evaluate(() => { window.__cv = document.querySelector('[data-testid=stage]'); return window.PIXI.VERSION; });
  await pm.evaluate(() => window.SHL.enterHere()); await pm.waitForSelector('[data-testid=town]');
  await pm.evaluate(() => window.SHL.toMap()); await idle(pm);
  const sameCv = await pm.evaluate(() => document.querySelector('[data-testid=stage]') === window.__cv && document.querySelectorAll('script[src*="pixi"]').length === 1);
  check('整頁重繪後同一張畫布接回去、PixiJS 沒重載（v' + cv1 + '）', sameCv);
  // 選單的開關
  await pm.evaluate(() => window.SHL.setOverlay('menu')); await pm.waitForSelector('[data-testid=stage-art]');
  const m1 = await pm.textContent('[data-testid=stage-art]');
  await pm.click('[data-testid=stage-art]');
  const m2 = await pm.textContent('[data-testid=stage-art]'), pref0 = await pm.evaluate(() => localStorage.getItem('shl-art.2'));
  await pm.evaluate(() => window.SHL.setOverlay(null)); await pm.evaluate(() => window.SHL.toMap()); await idle(pm);
  const s2 = await mapState(pm);
  check('選單「水墨輿圖：開」按了變「關」、偏好存 0、地圖回到像素（瓦片回來、沒有畫布）', /開/.test(m1) && /關/.test(m2) && pref0 === '0' && !s2.ink && !s2.canvas && s2.tiles !== 'none', { m1, m2, pref0, s2 });
  await pm.click('[data-testid=btn-art]'); await stReady(pm); await idle(pm);
  const s3 = await mapState(pm);
  check('工具列「水墨」鈕再打開：畫布接回、偏好存 1、PixiJS 仍只載一次', s3.ink && s3.canvas && s3.scripts === 1 && (await pm.evaluate(() => localStorage.getItem('shl-art.2'))) === '1', s3);
  await pm.evaluate(() => localStorage.setItem('shl-art.2', '0'));
  await open(pm, base + '&art=1');
  check('網址 ?art=1 蓋過存著的「關」', (await stReady(pm)) === 'ready' && (await mapState(pm)).ink);
  await pm.evaluate(() => localStorage.removeItem('shl-art.2'));

  // ===== 3. 水墨模式下介面照舊 =====
  await pm.click('[data-testid=btn-region]'); await still(pm); await pm.waitForTimeout(100);
  const c1 = await clickable(pm, '.wmap .mnode');
  // DEV-ART2-f：輿圖整張拉開，預設視野只框此地與兩小時內的去處（原本一眼看全灰窯原 13 個以上）
  check('預設視野：可前往地點 node-* 都是獨立圖示、點得到（' + c1.length + ' 個）', c1.length >= 4 && c1.every((x) => x[1]), c1.filter((x) => !x[1]));
  await pm.click('[data-testid=node-chakou]');
  check('點地點設目的地照舊（野徑岔口）', await pm.evaluate(() => window.SHL.state.dest === 'chakou'));
  await pm.click('[data-testid=node-chakou]');
  // DEV-ART2-a（SPEC-ART2 3.4）：只能看的點只留城、總壇這一級；灰窯原一帶沒有，改到北山看
  await setView(pm, 198, 52, 8); await still(pm);   // DEV-ART2-g：水墨大陸放大 3.35 倍，倍率 8 一屏只看得到北山的一角：對準冰窟（總壇）
  const c2 = await clickable(pm, '.wmap .wpt[data-testid^=wpt-]'), okW = c2.filter((x) => x[1]);
  check('北山（倍率 8）：只能看的點 wpt-* 點得到（' + okW.length + '／' + c2.length + '）', okW.length >= 1 && okW.length >= c2.length * 0.8, c2.filter((x) => !x[1]));
  await pm.click('[data-testid=' + okW[0][0] + ']');
  const card = await pm.evaluate(() => { const c = document.querySelector('[data-testid=wcard]'); return c ? document.querySelector('[data-testid=wcard-name]').textContent : null; });
  check('點只能看的點：資訊卡照舊（' + card + '）', !!card && (await mapState(pm)).ink, card);
  await pm.click('[data-testid=wcard] .wclose');
  await pm.keyboard.press('-'); await still(pm);
  check('鍵盤 － 拉遠一階（8 → 6）', (await view(pm)).z === 6);
  await pm.click('[data-testid=btn-zoom-in]'); await still(pm);
  check('「＋」鈕拉近一階（6 → 8）', (await view(pm)).z === 8);

  // ===== 4. 層級規則（DEV-ART2-a：不分水墨與否，只留城、總壇這一級；「遠看藏野徑」照舊只在水墨時） =====
  const tiers = {};
  for (const z of [4, 8, 12, 16, 24, 32]) {
    await setView(pm, 160, 146, z); await still(pm);
    const ti = await tierInfo(pm); tiers[z] = ti;
    const bad = Object.keys(ti.types).filter((t) => !['大城', '城', '總壇'].includes(t));
    check('倍率 ' + z + '：出現的只能看的點只有城、總壇這一級（' + JSON.stringify(ti.types) + '）', bad.length === 0, bad);
  }
  // DEV-ART2-f：路退到背景，水墨時任何倍率都不畫整張野徑網，只留官道一道淡墨（滑過、選了目的地才畫那一條，見 e2e-devart2f）
  check('水墨時不畫整張野徑網（倍率 4、12 都是 0），官道留一道淡墨', tiers[4].trails === 0 && tiers[4].roads > 0 && tiers[12].trails === 0 && tiers[12].roads > 0, { z4: tiers[4], z12: tiers[12] });
  check('可前往的地點各倍率都在', [12, 32].every((z) => tiers[z].nodes > 0), { 12: tiers[12].nodes, 32: tiers[32].nodes });
  await pm.click('[data-testid=btn-art]'); await idle(pm);
  await setView(pm, 160, 146, 16); await still(pm);
  const off16 = await tierInfo(pm);
  // DEV-ART2-f：水墨輿圖拉開了，同一個倍率框到的地點不一樣多；只比只能看的點的層級
  check('關掉水墨：像素地圖、倍率 16 的只能看的點層級跟水墨時一樣（層級規則不分水墨）', !(await mapState(pm)).ink && JSON.stringify(off16.types) === JSON.stringify(tiers[16].types) && off16.nodes > 0, { off16: off16.types, on16: tiers[16].types });
  await pm.click('[data-testid=btn-art]'); await stReady(pm); await idle(pm);

  // ===== 5. 每一個點底下的地形跟它是什麼地方對得上（製作人：「點的位置也要修正」＝點跟底圖對不上；做法是底圖跟著點走） =====
  // 每個點：它是什麼地方、底下的地色要是哪一種（著色器的分區地色）、身邊要有哪些筆墨
  const TABLE = {
    huiyao: ['灰窯鎮（鎮）', ['field'], ['dikes', 'smoke']], yizhan: ['官道驛站（驛站）', ['field'], ['dikes']], poxiao: ['破曉營（營）', ['field'], ['dikes']],
    duyin: ['渡陰關（關口）', ['ochre'], ['peak']], chakou: ['野徑岔口（岔路荒草）', ['grove'], ['dry', 'tree']], yachao: ['鴉巢（枯樹）', ['grove'], ['snag']],
    qingwu: ['青霧藥林（藥林）', ['grove'], ['tree']], guyao: ['亂葬古窯（地城：古窯）', ['ochre'], ['kiln', 'grave']], chishi: ['赤石廢礦（礦坡）', ['ochre'], ['peak', 'pit']],
    fuzhao: ['腐骨沼（沼）', ['marsh'], ['pool', 'shimmer', 'reed']], jiku: ['沉淵祭窟（地城：深窟）', ['marsh'], ['abyss']], guzhong: ['無名古塚（地城：古塚）', ['ochre'], ['mound']],
    kugu: ['枯骨獸徑（荒坡）', ['bone'], ['hump', 'dry', 'bone']], shigu: ['撿骨師營地（荒坡）', ['bone'], ['hump', 'dry']], liekou: ['酉神裂口（裂口）', ['rift'], ['crack']],
    gd40: ['關前稅卡（關卡）', ['ochre'], ['peak', 'stakes']], yk09: ['礦坡稅卡（關卡）', ['ochre'], ['peak', 'stakes']], luzhang: ['岔口路障（關卡）', ['ochre', 'grove'], ['peak', 'stakes']],
    zhenxi: ['鎮西城（大城）', ['field'], ['dikes']], zhangze: ['瘴澤（沼）', ['marsh'], ['reed', 'shimmer']], zz16: ['瘴口村（村）', ['field'], ['dikes']], zz17: ['枯柳村（村）', ['field'], ['dikes']], zz18: ['鹽井村（村）', ['field'], ['dikes']],
    zz22: ['瘴澤渡（渡口）', ['marsh'], ['pool', 'pier', 'reed']], zz24: ['殃宅外亂葬崗（荒墳）', ['bone'], ['grave', 'snag']], zz13: ['鎮西東口關（關卡）', ['ochre'], ['peak', 'stakes']], zz14: ['鎮西北口關（關卡）', ['ochre'], ['peak', 'stakes']], zz15: ['鎮西南口關（關卡）', ['ochre'], ['peak', 'stakes']],
  };
  const under = await pm.evaluate((TABLE) => {
    const I = window.SHL_WMAP_INK, A = window.SHL_STAGE_DATA.AREA, M = I._t.marks(), out = {};
    Object.keys(TABLE).forEach((id) => {
      const p = I.posOf(id), r = A[id] ? A[id].r : 0, near = M.filter((m) => Math.hypot(m.x - p[0], m.y - p[1]) <= r * 1.25 + 3);
      const kinds = {}; near.forEach((m) => { kinds[m.k] = (kinds[m.k] || 0) + 1; });
      const want = TABLE[id][2].filter((k) => kinds[k]);
      out[id] = { g: I._t.ground(p[0], p[1]), has: want, miss: TABLE[id][2].filter((k) => !kinds[k]), area: A[id] ? A[id].k : null };
    });
    return out;
  }, TABLE);
  const NAMES = { field: '平野田埂', ochre: '赭石坡地', grove: '林與荒草', marsh: '水與沼', bone: '枯骨荒坡', rift: '朱色裂口' };
  console.log('TABLE 點｜什麼地方｜底下的地色｜身邊的筆墨｜對不對得上');
  const badU = [];
  Object.keys(TABLE).forEach((id) => {
    const u = under[id], ok = TABLE[id][1].includes(u.g) && u.miss.length === 0;
    if (!ok) badU.push(id);
    console.log('TABLE ' + id + '｜' + TABLE[id][0] + '｜' + (NAMES[u.g] || u.g) + '｜' + u.has.join('、') + (u.miss.length ? '（缺 ' + u.miss.join('、') + '）' : '') + '｜' + (ok ? '對' : '不對'));
  });
  check('每一個點（灰窯原 15 區＋3 關卡、第二區 10 處）底下的地色與筆墨跟它是什麼地方對得上（' + (Object.keys(TABLE).length - badU.length) + '／' + Object.keys(TABLE).length + '）', badU.length === 0, badU.map((id) => id + ':' + JSON.stringify(under[id])));
  // 河與路經過該經過的點：官道河橋在河上、瘴澤渡在水邊（畫出來的水）
  const riv = await pm.evaluate(() => {
    const M = window.SHL_WMAP_INK._t.marks(), I = window.SHL_WMAP_INK, d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
    const minRiver = (p) => Math.min(...M.filter((m) => m.k === 'river').map((m) => Math.min(...m.p.map((q) => d(q, p)))));
    const water = (p) => Math.min(...M.filter((m) => m.k === 'pool' || m.k === 'river').map((m) => (m.k === 'pool' ? d([m.x, m.y], p) - m.s : Math.min(...m.p.map((q) => d(q, p))))));
    const onRoad = (id) => { const e = window.SHL_DATA.EDGES.find((q) => q.b === id && q.oa), p = e && window.SHL_WMAP.edgePath(e); return p ? p[p.length - 1] : window.SHL_INKGEO.pos(id); };   // 小地點（河橋、沼地渡口）進到區裡才分；DEV-ART2-f：水墨時插在路上的小地點落在那條路上
    const raw = (id) => (window.SHL_DATA.EDGES.some((q) => q.b === id && q.oa) ? onRoad(id) : window.SHL_INKGEO.pos(id));
    // DEV-ART2-f：水墨時路是整條照兩端拉過去的、河照附近的點挪：量「官道（驛站—河橋—渡陰關）跟河交叉的地方離河橋多遠」
    const road0 = [].concat(...window.SHL_DATA.EDGES.filter((q) => q.oa === 'yizhan' && q.ob === 'duyin').map((q) => window.SHL_WMAP.edgePath(q))), road = [];
    road0.forEach((q, i) => { if (i) for (let k = 1; k <= 8; k++) road.push([road0[i - 1][0] + (q[0] - road0[i - 1][0]) * k / 8, road0[i - 1][1] + (q[1] - road0[i - 1][1]) * k / 8]); else road.push(q); });   // 折線加密，量得到交叉點
    const x = road.reduce((b, q) => (minRiver(q) < minRiver(b) ? q : b), road[0]);
    const seg = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], u = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(a[0] + dx * u - p[0], a[1] + dy * u - p[1]); };
    const onRiver = (p) => Math.min(...M.filter((m) => m.k === 'river').map((m) => Math.min(...m.p.slice(1).map((q, i) => seg(p, m.p[i], q)))));
    const bridge = onRiver(x) <= 0.8 ? d(x, raw('gd22')) : 99;
    return { bridge: Math.round(bridge * 10) / 10, ferry: Math.round(water(I.posOf('zz22')) * 10) / 10, dukou: Math.round(water(raw('dukou')) * 10) / 10 };
  });
  check('河經過官道河橋（官道過河的地方離河橋 ' + riv.bridge + ' 格）；瘴澤渡、沼地渡口在水邊（' + riv.ferry + '、' + riv.dukou + ' 格）', riv.bridge <= 4 && riv.ferry <= 1.5 && riv.dukou <= 2, riv);
  const lod = await pm.evaluate(() => { const M = window.SHL_WMAP_INK._t.marks(), c = window.SHL_INKGEO.xy(154, 150), at = (z) => M.filter((m) => z >= m.z0 && z <= m.z1 && Math.abs(m.x - c[0]) < 30 && Math.abs(m.y - c[1]) < 22); /* DEV-ART2-f：同一塊地拉開後約大兩倍 */ const k = (z) => { const o = {}; at(z).forEach((m) => { const t = m.k + (m.t ? ':' + m.t : ''); o[t] = (o[t] || 0) + 1; }); return o; }; return { far: k(4), mid: k(12), near: k(32) }; });
  check('倍率分層：遠看沒有單棵的樹與骨頭，近看才有單棵的樹、骨頭、棧道等小筆（' + JSON.stringify({ far: Object.keys(lod.far).length, mid: Object.keys(lod.mid).length, near: Object.keys(lod.near).length }) + ' 種）',
    !lod.far['tree:leaf'] && !lod.far.bone && (lod.near['tree:leaf'] || 0) > (lod.mid['tree:leaf'] || 0) && lod.near.bone > 0 && !lod.near['tree:mass'], lod);

  // ===== 6. 時辰與天候；fx=0 靜態可重現 =====
  await setView(pm, 160, 146, 12); await idle(pm);
  const moods = {};
  for (const [nm, h, wx] of [['day', 12, 'clear'], ['dusk', 18, 'clear'], ['night', 22, 'clear'], ['rain', 12, 'rain']]) {
    await pm.evaluate(([h, wx]) => { const S = window.SHL.state; S.t = Math.floor(S.t / 1440) * 1440 + h * 60; window.SHL_TIME._force({ wx }); window.SHL._k.emit(); }, [h, wx]);
    await pm.waitForTimeout(80); await idle(pm);
    moods[nm] = Object.assign(await canvasInfo(pm, [[100, 470], [700, 100]]), { key: await pm.evaluate(() => window.SHL_STAGE.moodKey()), live: await pm.evaluate(() => window.SHL_STAGE.layer('weather').children.some((c) => c.visible)) });
  }
  check('四種調色：白天、黃昏（偏暖）、夜（壓暗）、雨（灰、有雨絲）各不相同', moods.night.mean < moods.day.mean - 50 && moods.dusk.px[1][2] < moods.day.px[1][2] - 8 && moods.rain.mean < moods.day.mean && JSON.stringify(moods.rain.px) !== JSON.stringify(moods.day.px), Object.fromEntries(Object.entries(moods).map(([k, v]) => [k, { mean: v.mean, key: v.key, px: v.px[1] }])));
  check('fx=0：雨是烤進底圖的靜態一層（沒有會動的天候層）', !moods.rain.live);
  await pm.evaluate(() => { window.SHL_TIME._force({}); const S = window.SHL.state; S.t = Math.floor(S.t / 1440) * 1440 + 600; window.SHL._k.emit(); });
  const rep = [];
  for (let k = 0; k < 2; k++) {
    const cx = await browser.newContext({ viewport: { width: 1280, height: 720 } }); const p = await cx.newPage(); watch(p);
    await open(p, base); await stReady(p); rep.push(await mapPng(p, 160, 146, 24)); await cx.close();
  }
  check('fx=0：同一個種子、同一個時辰、同一個視角，兩次開新頁截到的地圖逐像素相同', rep[0].equals(rep[1]));

  // ===== 7. 立牌：一張現有的像素圖站上去、有影子 =====
  const sd = await pm.evaluate(() => {
    const id = window.SHL_ICONS.list().find((k) => window.SHL_ICONS.size(k) === 16), ST = window.SHL_STAGE;
    const read = (x, y, w, h) => { ST.render(); const c = document.querySelector('[data-testid=stage]'), t = document.createElement('canvas'); t.width = 796; t.height = 560; const g = t.getContext('2d'); g.drawImage(c, 0, 0, 796, 560); return Array.from(g.getImageData(x, y, w || 1, h || 1).data); };
    const diff = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 30) n++; return n; };
    const r0 = read(276, 252, 48, 48), s0 = read(300, 301).slice(0, 3);
    const st = ST.stand(id, 300, 300, { phase: 'day' });
    const r1 = read(276, 252, 48, 48), s1 = read(300, 301).slice(0, 3), b0 = 0, b1 = diff(r0, r1), info = { id, nearest: st.sprite.texture.source.scaleMode, w: st.sprite.width, shadowA: st.shadow.alpha, zIndex: st.sprite.zIndex };
    st.remove(); ST.render();
    return { b0, b1, s0, s1, info };
  });
  check('立牌：SHL_ICONS 的 16×16 圖放大 3 倍站在 (300,300)、不平滑、腳下有淡墨影子（' + sd.info.id + '）', sd.info.nearest === 'nearest' && sd.info.w === 48 && sd.b1 > 40 && sd.s1[0] + sd.s1[1] + sd.s1[2] < sd.s0[0] + sd.s0[1] + sd.s0[2] - 6, sd);

  // ===== 8. 效能：底圖快取之後拖曳與縮放；量一幀 =====
  await setView(pm, 160, 146, 16); await idle(pm);
  const rec = () => pm.evaluate(() => { window.__fr = []; let last = performance.now(); const f = (t) => { window.__fr.push(t - last); last = t; if (window.__fr.length < 2000 && window.__rec) requestAnimationFrame(f); }; window.__rec = true; requestAnimationFrame(f); });
  const stop = () => pm.evaluate(() => { window.__rec = false; return window.__fr.slice(1); });
  const box = await pm.locator('[data-testid=worldmap]').boundingBox();
  await rec();
  await pm.mouse.move(box.x + 300, box.y + 400); await pm.mouse.down();
  for (let i = 1; i <= 30; i++) { await pm.mouse.move(box.x + 300 + i * 6, box.y + 400 - i * 3); await pm.waitForTimeout(16); }
  const dragF = await stop();
  await pm.mouse.up(); await idle(pm);
  await rec();
  await pm.click('[data-testid=btn-zoom-out]'); await still(pm);
  const zoomF = await stop();
  await idle(pm);
  await rec();
  await pm.click('[data-testid=btn-zoom-in]'); await still(pm); await idle(pm);
  const zoomBuild = await stop();
  perf.dragMax = Math.round(Math.max(...dragF)); perf.dragN = dragF.length; perf.zoomMax = Math.round(Math.max(...zoomF)); perf.zoomN = zoomF.length; perf.withRebuildMax = Math.round(Math.max(...zoomBuild));
  perf.bench = await pm.evaluate(() => window.SHL_STAGE.bench(20));
  console.log('PERF  ' + JSON.stringify(perf));
  check('底圖快取之後：拖曳（' + dragF.length + ' 幀，最長 ' + perf.dragMax + 'ms）與縮放（' + zoomF.length + ' 幀，最長 ' + perf.zoomMax + 'ms）沒有超過 50ms 的一幀', perf.dragMax <= 50 && perf.zoomMax <= 50 && dragF.length > 10 && zoomF.length > 3, perf);
  check('SHL_STAGE.bench() 量得到一幀（平均 ' + perf.bench.avg + 'ms、最長 ' + perf.bench.max + 'ms、重畫底圖 ' + perf.bench.base + 'ms）', perf.bench.avg > 0 && perf.bench.frames === 20 && typeof perf.bench.gpu === 'string', perf.bench);
  // 待驗算 7：PerspectiveMesh 拿像素圖會不會糊（只印）
  const pmx = await pm.evaluate(() => {
    const P = window.PIXI, ST = window.SHL_STAGE; if (!P.PerspectiveMesh) return { has: false };
    const id = window.SHL_ICONS.list().find((k) => window.SHL_ICONS.size(k) === 16), t = ST.iconTex(id), raw = window.SHL_ICONS.raw(id);
    const m = new P.PerspectiveMesh({ texture: t, verticesX: 8, verticesY: 8, x0: 16, y0: 0, x1: 48, y1: 0, x2: 64, y2: 64, x3: 0, y3: 64 });
    const rt = P.RenderTexture.create({ width: 64, height: 64, resolution: 1 }); ST.app().renderer.render({ container: m, target: rt, clear: true });
    const px = ST.app().renderer.extract.pixels(rt).pixels, cols = new Set(); for (let i = 0; i < px.length; i += 4) if (px[i + 3] > 250) cols.add(px[i] << 16 | px[i + 1] << 8 | px[i + 2]);
    const pal = new Set(Object.values(raw.palette).map((h) => String(h).toLowerCase()));
    m.destroy(); rt.destroy(true);
    return { has: true, colors: cols.size, palette: pal.size };
  });
  console.log('TILT  PerspectiveMesh（16×16 圖示拉成梯形）：' + JSON.stringify(pmx) + '（不透明像素的顏色數 ≤ 調色盤＝沒有糊成中間色）');
  await ctxM.close();

  // ===== 9. 退回與降級 =====
  const ctxD = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  await ctxD.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, o) { return /webgl/.test(t) ? null : g.call(this, t, o); }; });
  const pd = await ctxD.newPage(); const reqD = [], warnD = []; watch(pd, reqD, warnD);
  await open(pd, base);
  const sD = await stReady(pd); await idle(pd);
  const mD = await mapState(pd);
  check('沒有 WebGL：退回像素地圖（瓦片照舊、沒有水墨）、不去載 PixiJS', sD === 'failed' && !mD.ink && !mD.canvas && mD.tiles !== 'none' && !reqD.some((u) => /pixi/.test(u)), { sD, mD });
  check('退回時主控台說一聲、切換鈕標成無法使用', warnD.some((t) => /水墨舞台/.test(t) && /WebGL/.test(t)) && /\bfail\b/.test(mD.btn), { warn: warnD.filter((t) => /水墨/.test(t)), btn: mD.btn });
  const cD = await clickable(pd, '.wmap .mnode');
  check('退回後地點照樣點得到', cD.length >= 13 && cD.every((x) => x[1]));
  await ctxD.close();

  const ctxE = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  await ctxE.route('**/js/vendor/pixi.min.js', (r) => r.abort());
  const pe = await ctxE.newPage(); const warnE = [];
  pe.on('console', (m) => { if (m.type() === 'warning') warnE.push(m.text()); else if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) consoleErrors.push(m.text()); });
  pe.on('pageerror', (e) => consoleErrors.push('pageerror: ' + e.message));
  await open(pe, base);
  const sE = await stReady(pe); await idle(pe); const mE = await mapState(pe);
  check('PixiJS 載不到：同樣退回像素地圖並說一聲', sE === 'failed' && !mE.ink && mE.tiles !== 'none' && warnE.some((t) => /水墨舞台/.test(t)), { sE, mE, warn: warnE.filter((t) => /水墨/.test(t)) });
  await ctxE.close();

  // 算圖太慢：每次讀回像素前先空轉 60ms（模擬很慢的顯示卡）；__slow 次數用完就恢復
  const slowCtx = async (n) => {
    const c = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    await c.addInitScript((n) => { window.__slow = n; [window.WebGLRenderingContext, window.WebGL2RenderingContext].forEach((K) => { if (!K) return; const rp = K.prototype.readPixels; K.prototype.readPixels = function () { if (window.__slow > 0) { window.__slow--; const t = performance.now(); while (performance.now() - t < 60) { /* 空轉 */ } } return rp.apply(this, arguments); }; }); }, n);
    return c;
  };
  const ctxS = await slowCtx(1e9);
  const ps = await ctxS.newPage(); const warnS = []; watch(ps, null, warnS);
  await open(ps, base);
  const sS = await stReady(ps); await ps.waitForTimeout(100);
  const mS = await mapState(ps), noteS = await ps.evaluate(() => { const n = document.querySelector('[data-testid=stage-note]'); return n ? n.textContent : null; });
  check('算圖太慢（量 10 幀平均超過 40ms，降一級再量還是超過）：退回像素地圖、地圖右上提示一次', sS === 'failed' && !mS.ink && mS.tiles !== 'none' && /太慢/.test(noteS || '') && warnS.some((t) => /太慢/.test(t)), { sS, mS, noteS });
  await ctxS.close();
  const ctxL = await slowCtx(11);   // 初始化讀 1 次＋第一輪量 10 幀都慢，第二輪正常 → 只降一級
  const pl = await ctxL.newPage(); const warnL = []; watch(pl, null, warnL);
  await open(pl, base);
  const sL = await stReady(pl), lv = await pl.evaluate(() => [window.SHL_STAGE.level(), window.SHL_STAGE.layer('weather').visible]);
  check('偏慢（第一輪超過、降級後不超過）：照用水墨，但關掉景深與天候粒子（level 1）', sL === 'ready' && lv[0] === 1 && lv[1] === false && warnL.some((t) => /level 1/.test(t)) && (await mapState(pl)).ink, { sL, lv });
  await ctxL.close();

  // ===== 10. 給製作人看的截圖 =====
  if (WANT_SHOTS) {
    fs.mkdirSync(SHOTS, { recursive: true });
    const cx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
    const p = await cx.newPage(); watch(p);
    await open(p, base); await stReady(p);
    const shot = async (f) => { await p.mouse.move(1270, 715); await p.screenshot({ path: path.join(SHOTS, f) }); console.log('SHOT  ' + f); };
    let n = 1;
    for (const [nm, x, y, z] of [['z06-whole', 160, 146, 6], ['z12-mid', 160, 146, 12], ['z32-near', 160, 146, 32]]) { await setView(p, x, y, z); await idle(p); await p.waitForTimeout(200); await shot('devart2b-0' + n++ + '-day-' + nm + '.png'); }
    for (const [nm, h, wx] of [['dusk', 18, 'clear'], ['night', 22, 'clear'], ['rain', 12, 'rain']]) {
      await setView(p, 160, 146, 12);
      await p.evaluate(([h, wx]) => { const S = window.SHL.state; S.t = Math.floor(S.t / 1440) * 1440 + h * 60; window.SHL_TIME._force({ wx }); window.SHL._k.emit(); }, [h, wx]);
      await p.waitForTimeout(100); await idle(p); await p.waitForTimeout(200); await shot('devart2b-0' + n++ + '-' + nm + '-z12-mid.png');
    }
    await p.evaluate(() => { window.SHL_TIME._force({}); const S = window.SHL.state; S.t = Math.floor(S.t / 1440) * 1440 + 600; window.SHL._k.emit(); });
    for (const [nm, x, y, z] of [['z24-west', 150, 152, 24], ['z02-continent', 199, 140, 2]]) { await setView(p, x, y, z); await idle(p); await p.waitForTimeout(200); await shot('devart2b-0' + n++ + '-day-' + nm + '.png'); }
    await cx.close();
  }

  check('console 0 error', consoleErrors.length === 0, consoleErrors.slice(0, 5));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS' + (pass === results.length ? '' : '，' + (results.length - pass) + ' FAIL'));
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
