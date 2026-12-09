/* 《山海錄》v2 大關② redoA2 (a)：stage0cam／stage1b1 那 10 條「不帶 3e・灰窯鎮 vs main」比對的差異遮罩與區域證明。
 * 用法：node tests/evidence-v2redoA2-mask.js   → docs/evidence/v2-redoA2/a_mask/（截圖、regions.json；再跑 evidence-v2redoA2-mask.py 出遮罩與 bbox）
 * 三組畫面（同 stage0cam 的開法：?seed=7&fresh=1&origin=drifter&art=3&fx=0、自動降級關掉）：
 *   main＝6b3a9a6（git show）；head＝磁碟上的；mainminus＝6b3a9a6 套上「刪除說書人與乞兒」那個提交（e943e5d）的 js 改動（暫存 worktree）。
 * 五個比較＝兩支套件各自的那 5 條：白天整頁、白天畫布、夜裡整頁、夜裡畫布、huiyao 立體場景（preview 10 點晴）。
 * 被移除的東西在 main 畫面上的區域（regions.json；畫布座標，整頁＝畫布座標＋畫布左上角）：
 *   立牌＝那個 3D 物件的包圍盒 8 角投影到畫布（場景畫在 1/2 解析度再放大，所以外擴到 2px 格）；
 *   腳影＝腳下淡影（W.blobs 中心落在那人 0.3 單位內的那幾片、背景人的 G.blob 四角）投影；有 castShadow 的另外把包圍盒順著日光方向投到地面（y＝0）再投影；
 *   名牌＝那人 .fig 元素與名牌 span 的 getBoundingClientRect（只在整頁那兩條有）；
 *   泡泡＝話泡 mesh（W.fkBub 裡看得見的）包圍盒投影，說話的人是被移除的那位才算。 */
'use strict';
const fs = require('fs'), os = require('os'), http = require('http'), path = require('path');
const { execSync } = require('child_process');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..'), OUT = path.join(ROOT, 'docs/evidence/v2-redoA2/a_mask');
const BASE = '6b3a9a6269ae516c0076908026ccc5170fb6d9e7', RM = 'e943e5d';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.json': 'application/json' };
const serve = (get) => new Promise((res) => { const cache = {}; const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/old.html'; const rel = p.slice(1);
  try { if (!(rel in cache)) cache[rel] = get(rel); } catch (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(cache[rel]); }); s.listen(0, '127.0.0.1', () => res(s)); });
const git = (a) => execSync('git ' + a, { cwd: ROOT, maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] });
const noProbe = () => { let v; Object.defineProperty(window, 'SHL_STAGE3D', { configurable: true, get: () => v, set: (x) => { x.probe = () => {}; v = x; } }); };
const at = (page, hour) => page.evaluate((hour) => { const G = window.SHL, S = G.state; S.t = Math.floor(S.t / 1440) * 1440 + hour * 60; window.SHL_TIME._force({ wx: 'clear' }); S.loc = 'huiyao'; S.townTab = null; S.street = null; S.overlay = null; S.scene = 'town'; G._k.emit(); }, hour);
const canvas = (page) => page.evaluate(() => { window.SHL_LOCAL3D._t.draw(); return document.querySelector('[data-testid=stage3d]').toDataURL(); });
const png = (d) => Buffer.from(d.split(',')[1], 'base64');

// 在 main 的頁面裡量被移除的東西（畫布座標）
const regions = (page, area) => page.evaluate((area) => {
  const L = window.SHL_LOCAL3D, W = L._t.W(), T = window.SHL_STAGE3D.T(), cv = document.querySelector('[data-testid=stage3d]'), cr = cv.getBoundingClientRect(), cw = cv.width, ch = cv.height;
  const prj = (pts) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; pts.forEach((p) => { const v = new T.Vector3(p[0], p[1], p[2]).project(W.cam), x = (v.x + 1) / 2 * cw, y = (1 - v.y) / 2 * ch; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); });
    return [Math.floor(x0 / 2) * 2, Math.floor(y0 / 2) * 2, Math.ceil(x1 / 2) * 2, Math.ceil(y1 / 2) * 2]; };
  const corners = (b) => { const o = []; [b.min.x, b.max.x].forEach((x) => [b.min.y, b.max.y].forEach((y) => [b.min.z, b.max.z].forEach((z) => o.push([x, y, z])))); return o; };
  const sun = (() => { let d = null; W.scene.traverse((o) => { if (!d && o.isDirectionalLight && o.castShadow) d = o; }); return d && d.position.clone().sub(d.target.position).normalize(); })();
  const shadowOf = (pts) => sun && sun.y > 0.05 ? prj(pts.map((p) => [p[0] - sun.x * p[1] / sun.y, 0, p[2] - sun.z * p[1] / sun.y])) : null;
  const out = [], add = (who, kind, r, dom) => r && out.push({ who, kind, r, dom: !!dom });
  const obj3 = (who, o) => { const b = new T.Box3().setFromObject(o), c = corners(b); add(who, '立牌', prj(c)); let cast = false; o.traverse((m) => { if (m.castShadow) cast = true; }); if (cast) add(who, '腳影（日光投影）', shadowOf(c)); };
  const blobsNear = (who, x, z) => (W.blobs || []).forEach((b) => { if (b.visible && Math.hypot(b.position.x - x, b.position.z - z) < 0.3) add(who, '腳影（淡影）', prj(corners(new T.Box3().setFromObject(b)))); });
  // 有名字的兩位（只在鎮上畫面；preview 沒有街上的人）
  const gone = [];
  if (!area) document.querySelectorAll('.fig[data-a=street]').forEach((e) => {
    const v = e.getAttribute('data-v'); if (v !== 'np_story' && v !== 'np_aman') return; const m = e._m3; if (!m || !m.visible) return;
    gone.push([v, m.position.x, m.position.z]); obj3(v, m); blobsNear(v, m.position.x, m.position.z);
    [e, e.querySelector(':scope > span')].forEach((q, i) => { if (!q) return; const r = q.getBoundingClientRect(); if (r.width && r.height) add(v, i ? '名牌' : '名牌（.fig 框）', [Math.floor(r.left - cr.left), Math.floor(r.top - cr.top), Math.ceil(r.right - cr.left), Math.ceil(r.bottom - cr.top)], 1); });
  });
  // 聽書的一圈（crowd 的 story 組）、說書板凳（timed 的 story）
  const G = W.crowd && W.crowd.groups.story;
  if (G && G.mesh.visible) {
    for (let i = 0; i < G.pos.length / 12; i++) { const q = []; for (let k = 0; k < 4; k++) q.push(G.pos.slice(i * 12 + k * 3, i * 12 + k * 3 + 3)); add('聽書#' + i + ' ' + G.items[i][2], '立牌', prj(q)); }
    if (G.shadow && G.shadow.visible) for (let i = 0; i < G.blob.length / 12; i++) { const q = []; for (let k = 0; k < 4; k++) q.push(G.blob.slice(i * 12 + k * 3, i * 12 + k * 3 + 3)); add('聽書#' + i, '腳影（淡影）', prj(q)); }
  }
  (W.timed || []).forEach((B) => { if (B.visible && B.userData.when === 'story') obj3('說書板凳', B); });
  // 話泡：說話的是被移除的那位才算（泡泡位置＝說話的人＋右 0.3，見 js/stage3d_folk.js idle）
  const bubs = (W.fkBub || []).filter((m) => m.visible).map((m) => ({ x: m.position.x, z: m.position.z, r: prj(corners(new T.Box3().setFromObject(m))) }));
  const tl = W.A.cam.pitch * Math.PI / 180, top = 1.5 * (window.SHL_STAGE3D_DATA.FIG || 1) + 0.18;   // 不帶 3e：yaw＝0，泡泡＝(x＋0.3, 高 top·cos, z − top·sin)
  bubs.forEach((b) => { const g = gone.find((q) => Math.hypot(q[1] - (b.x - 0.3), q[2] - (b.z + top * Math.sin(tl))) < 0.05); b.who = g ? g[0] : null; if (g) add(g[0], '泡泡', b.r); });
  // 留下來的背景人（拿來對照區域外的差異落在誰身上）
  const keep = []; if (W.crowd) Object.keys(W.crowd.groups).forEach((k) => { const g = W.crowd.groups[k]; if (k === 'story' || !g.mesh.visible) return; for (let i = 0; i < g.pos.length / 12; i++) { const q = []; for (let j = 0; j < 4; j++) q.push(g.pos.slice(i * 12 + j * 3, i * 12 + j * 3 + 3)); keep.push({ who: g.items[i][2] + '@' + g.items[i][0] + ',' + g.items[i][1], r: prj(q) }); } });
  return { keep, canvas: { x: cr.left, y: cr.top, w: cw, h: ch }, regions: out, bubbles: bubs, gone, folk: Array.from(document.querySelectorAll('.walker')).map((e) => e._w3 && e._w3.visible ? [+e._w3.position.x.toFixed(2), +e._w3.position.z.toFixed(2)] : null) };
}, area);

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  // main＋刪除提交：暫存 worktree
  const MM = fs.mkdtempSync(path.join(os.tmpdir(), 'shl-mainminus-'));
  git('worktree add -q --detach ' + MM + ' ' + BASE);
  execSync('git diff ' + RM + '^ ' + RM + ' -- js | git -C ' + MM + ' apply --exclude=js/stage3d_e3_hint.js --exclude=js/stage3d_e3_town.js', { cwd: ROOT, shell: '/bin/bash' });   // 這兩個檔 main 還沒有（只有 ?art=3e 用）
  const applied = execSync('git -C ' + MM + ' diff --stat', { encoding: 'utf8' });
  const sMain = await serve((rel) => git('show ' + BASE + ':' + rel.replace(/^old\.html$/, 'index.html'))), sHead = await serve((rel) => fs.readFileSync(path.join(ROOT, rel))), sMM = await serve((rel) => fs.readFileSync(path.join(MM, rel.replace(/^old\.html$/, 'index.html'))));
  const browser = await chromium.launch();
  const open = async (s) => { const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }); await ctx.addInitScript(noProbe); const p = await ctx.newPage();
    await p.goto('http://127.0.0.1:' + s.address().port + '/old.html?seed=7&fresh=1&origin=drifter&art=3&fx=0'); await p.waitForSelector('[data-testid=town]'); await p.waitForFunction(() => window.SHL_LOCAL3D.on(), null, { timeout: 30000 }); return p; };
  const P = { main: await open(sMain), head: await open(sHead), mainminus: await open(sMM) }, meta = { base: BASE, removal: RM, applied, frames: {} };
  const W = (n, b) => fs.writeFileSync(path.join(OUT, n), b);
  for (const [h, nm] of [[10, 'day'], [22, 'night']]) {
    for (const k in P) await at(P[k], h);
    for (const k in P) await P[k].waitForTimeout(300);
    for (const k in P) W(nm + '_page_' + k + '.png', await P[k].screenshot());
    meta.frames[nm] = await regions(P.main, false); meta.frames[nm + '_head'] = await regions(P.head, false);
    for (const k in P) W(nm + '_cv_' + k + '.png', png(await canvas(P[k])));
  }
  for (const k in P) W('area_' + k + '.png', png(await P[k].evaluate(() => { window.SHL_LOCAL3D._t.preview('huiyao', undefined, 10, 'clear'); return document.querySelector('[data-testid=stage3d]').toDataURL(); })));
  meta.frames.area = await regions(P.main, true); meta.frames.area_head = await regions(P.head, true);
  W('regions.json', JSON.stringify(meta, null, 1));
  await browser.close(); [sMain, sHead, sMM].forEach((s) => s.close());
  git('worktree remove --force ' + MM);
  console.log('ok →', OUT);
})().catch((e) => { console.error(e); process.exit(1); });
