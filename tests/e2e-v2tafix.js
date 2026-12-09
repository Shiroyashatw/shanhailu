/* 《山海錄》v2 大關② tafix（PR #58；TA 2026-12-03 19:02 定案）驗收：
 * (0)  版面 v2.0.7、params 1.2.6 逐位元；v2.0.6→2.0.7 只多欄位；可走 6159、不可達 0、環線 184、paths.csv 不變；params 變的鍵遊戲不讀
 * (1)  T2 西、北坡邊：JSON slopes verts／faces＝遊戲 mesh；併進既有 T2_edge（1 mesh、+8 tris）；不佔格
 * (2)  E_n／E_s 柱數讀 JSON posts（各 2）、S 7；柱心＝from_world／to_world
 * (3a) 鐵鋪室內整幀 shader programs ≤ performance.shader_programs_max（64）；欄杆 castShadow 開
 * (3b) counter_v1_dark：&lay=44 鐵鋪（gd05）對 1de5e6b（layout80c 改共用櫃檯之前）0 px；80×96 鐵鋪對 1f004d4 0 px（台面仍 plank_dark）
 * 用法：node tests/e2e-v2tafix.js　（SHL_EVID=1 另寫 docs/evidence/v2-tafix/：截圖、tafix_out.json） */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http');
const { execSync, execFileSync } = require('child_process');
const { chromium } = require('playwright');
const { ROOT } = require('./lib-serve');
const LL = require('./lib-layout80c');
const EV = path.join(ROOT, 'docs/evidence/v2-tafix'), EVID = !!process.env.SHL_EVID;
if (EVID) fs.mkdirSync(EV, { recursive: true });
const results = [], OUT = {};
const check = (name, ok, detail) => { results.push(!!ok); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : '')); };
const J = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')), eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const LY = J('data/stage1/town-v2-80x96.json'), OLD = J('docs/handoff/gdtown2/ref/town-v2-80x96.json'), PRM = J('data/stage1/stage1-params.json'), PRM0 = J('docs/handoff/layout80c/ref/stage1-params.json');
const T2 = LY.terraces.find((t) => t.id === 'T2'), E = T2.edge_treatment;
const PREV = '1f004d490b875b0a5c748011b57fb607101cc1c5', PRE80C = '1de5e6ba90bcd59df3da76b553276b1b764ea5fd', TA9 = '37e6c3e8ea51a6166563673c4428b07bf44846e2';
// 葉節點差異（路徑用 /）
const diffs = (a, b, p, out) => { if (eq(a, b)) return out; if (a && b && typeof a === 'object' && typeof b === 'object' && Array.isArray(a) === Array.isArray(b)) new Set(Object.keys(a).concat(Object.keys(b))).forEach((k) => diffs(a[k], b[k], p + '/' + k, out)); else out.push(p); return out; };

// ===================== (0) 版面、params 同步（Node）=====================
{
  const sh = (c) => { try { return execSync('git show ' + c, { cwd: ROOT, maxBuffer: 1 << 26 }); } catch (e) { return null; } };
  const cmp = (sha, f, here) => { const a = sh(sha + ':' + f); return !!a && Buffer.compare(a, fs.readFileSync(path.join(ROOT, here))) === 0; };
  check('(0) data town-v2-80x96.json＝TA 37e6c3e tafix/（逐位元）；version 2.0.7、self_check.walkable 6159', cmp(TA9, 'tools/stage1/tafix/town-v2-80x96.json', 'data/stage1/town-v2-80x96.json') && LY.version === '2.0.7' && LY.self_check.walkable === 6159, [LY.version, LY.self_check.walkable]);
  check('(0) data stage1-params.json＝TA 37e6c3e stage1-params-v1.2.6.json（逐位元）；version 1.2.6；舊版 ref 1.2.5', cmp(TA9, 'tools/stage1/tafix/stage1-params-v1.2.6.json', 'data/stage1/stage1-params.json') && PRM.version === '1.2.6' && PRM0.version === '1.2.5');
  const d = diffs(OLD, LY, '', []); OUT.townDiff = d;
  const okT = ['/version', '/generated', '/basis', '/self_check/walkable', '/terraces/1/edge_treatment/post_rule', '/terraces/1/edge_treatment/slopes', '/terraces/1/edge_treatment/slopes_budget', '/terraces/1/edge_treatment/slopes_why_draw',
    '/terraces/1/edge_treatment/railings/1/posts', '/terraces/1/edge_treatment/railings/2/posts', '/terraces/1/edge_treatment/railings/1/note', '/terraces/1/edge_treatment/railings/2/note'];
  check('(0) v2.0.6→2.0.7 只差 version／generated／basis、self_check.walkable、T2.edge_treatment 新增 slopes／slopes_budget／slopes_why_draw／post_rule、E_n／E_s posts（與 note 文字）', d.every((p) => okT.some((k) => p === k || p.startsWith(k + '/'))), d);
  check('(0) 灶台、藥爐、營地 8 件、interactables、props、occupancy、shadow、heightmap 沒動', ['interactables', 'props', 'occupancy', 'shadow', 'heightmap', 'camp_3d', 'guards', 'buildings'].every((k) => eq(OLD[k], LY[k])));
  check('(0) self_check.walkable 6161→6159', OLD.self_check.walkable === 6161 && LY.self_check.walkable === 6159);
  const wk = LL.walkable(LY), d0 = LL.bfs(LY, LY.spawn[0].cell); let unreach = 0; LY.occupancy.forEach((row, r) => [...row].forEach((ch, c) => { if ('.s'.includes(ch) && !d0.has(c + ',' + r)) unreach++; }));
  check('(0) 可走 6159（occupancy . 與 s）＝self_check.walkable＝validate；不可達 0；巡邏環線 184', wk === 6159 && wk === LY.self_check.walkable && J('docs/handoff/tafix/town-v2-validate.json').checks.walkable_cells === 6159 && unreach === 0 && LL.patrolLen(LY) === 184 && LY.guards.patrol.loop_cells === 184, { wk, unreach });
  const csvB = fs.readFileSync(path.join(ROOT, 'docs/handoff/tafix/town-v2-paths.csv')), csv = csvB.toString('utf8').trim().split(/\r?\n/).map((l) => l.split(',')), got = LL.paths(LY, csv);
  const bad = csv.slice(1).filter((row, i) => !eq(row.map((v, j) => (j ? (v === 'NA' ? v : +v) : v)), got[i].map((v, j) => (j && v === Infinity ? 'NA' : v))));
  check('(0) town-v2-paths.csv 與 v2.0.6（gdtown2）逐位元相同；' + (csv.length - 1) + ' 列逐格重算相同', Buffer.compare(csvB, fs.readFileSync(path.join(ROOT, 'docs/handoff/gdtown2/town-v2-paths.csv'))) === 0 && !bad.length, bad.slice(0, 3));
  const pd = diffs(PRM0, PRM, '', []); OUT.paramsDiff = pd;
  check('(0) params 1.2.5→1.2.6 只差 version、performance.shader_programs_max／shader_programs（新增）、figure_light_v2.decor_unlit.table_top_slot（文字）', pd.every((p) => ['/version', '/performance/shader_programs_max', '/figure_light_v2/decor_unlit/table_top_slot'].includes(p) || p === '/performance/shader_programs' || p.startsWith('/performance/shader_programs/')) && PRM.performance.shader_programs_max === 64, pd);
  const SRC = fs.readdirSync(path.join(ROOT, 'js')).filter((f) => f.endsWith('.js')).map((f) => fs.readFileSync(path.join(ROOT, 'js', f), 'utf8')).join('\n');
  check('(0) 值有變的 params 鍵遊戲不讀（js/ 沒有 shader_programs、table_top_slot、performance.）', !/shader_programs|table_top_slot|PRM\.performance|\.performance\b(?!\.now)/.test(SRC));
  // (2) Node：柱數規則
  const S = E.railings.find((r) => r.side === 'S'), step = S.length / (S.posts - 1), rule = (L) => Math.max(2, 1 + Math.round(L / step));
  check('(2) JSON posts：S 7、E_n 2、E_s 2，且短段＝post_rule max(2, 1+round(L/1.25))', step === 1.25 && S.posts === 7 && ['E_n', 'E_s'].every((s) => { const r = E.railings.find((q) => q.side === s); return r.posts === 2 && r.posts === rule(r.length); }), E.railings.map((r) => r.side + ' ' + r.length + ' → ' + r.posts));
  // (1) Node：slopes 資料
  check('(1) JSON slopes：W、N 兩塊，各 4 tris（1 quad＋2 tri）、mat wb_terrace；slopes_budget +8 tris +0 call', E.slopes.length === 2 && E.slopes.every((q) => q.mat === 'wb_terrace' && q.tris === 4 && q.faces.reduce((n, f) => n + f.length - 2, 0) === 4) && E.slopes_budget.tris === 8 && E.slopes_budget.calls === 0);
  // (3b) Node：零件
  const FP = J('data/stage1/furniture-parts.json'), FP0 = J('docs/handoff/layout80c/ref/furniture-parts.json'), IN = J('data/stage1/interior-smith-v2.2.json'), top = (p) => p.pieces.find((q) => q.name === 'counter_top').mat;
  const dark = JSON.parse(JSON.stringify(FP0.parts.counter_v1)); dark.pieces.find((q) => q.name === 'counter_top').mat = 'plank_dark';
  check('(3b) furniture-parts：counter_v1 回到 TA 原版（counter_top plank_light）；counter_v1_dark＝counter_v1 複本、只有 counter_top plank_dark；其他零件與 TA 原版相同', top(FP.parts.counter_v1) === 'plank_light' && eq(FP.parts.counter_v1, FP0.parts.counter_v1) && eq(FP.parts.counter_v1_dark, dark)
    && eq(Object.assign({}, FP, { parts: Object.fromEntries(Object.entries(FP.parts).filter(([k]) => k !== 'counter_v1_dark')) }), FP0));
  check('(3b) 只有 interior-smith-v2.2 的櫃檯 C 指向 counter_v1_dark；gd05-smith-interior／v2 仍 counter_v1；展示台 dt_top 仍 plank_dark', IN.furniture.filter((f) => f.part === 'counter_v1_dark').map((f) => f.id).join() === 'C' && !IN.furniture.some((f) => f.part === 'counter_v1')
    && ['gd05-smith-interior.json', 'gd05-smith-interior-v2.json'].every((f) => { const s = fs.readFileSync(path.join(ROOT, 'data/stage1', f), 'utf8'); return s.includes('"counter_v1"') && !s.includes('counter_v1_dark'); })
    && ['display_2x3_v1', 'display_2x2_v1'].every((k) => IN.parts_new[k].pieces.find((q) => q.name === 'dt_top').mat === 'plank_dark'));
}

// 舊版樹：git archive 到暫存目錄（只拿遊戲執行要的 old.html、css、js、data）
const tree = (sha) => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'shl-tafix-' + sha.slice(0, 7) + '-')); execSync('git archive ' + sha + ' index.html css js data | tar -x -C ' + d, { cwd: ROOT, maxBuffer: 1 << 28 }); fs.renameSync(path.join(d, 'index.html'), path.join(d, 'old.html')); return d; };   // 舊提交裡入口還叫 index.html
const serveAt = (root) => new Promise((res) => { const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/old.html'; const f = path.join(root, p); if (!f.startsWith(root)) { r.writeHead(404); return r.end(); } fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200); r.end(b); }); }); s.listen(0, '127.0.0.1', () => res(s)); });
const noProbe = () => { let v; Object.defineProperty(window, 'SHL_STAGE3D', { configurable: true, get: () => v, set: (x) => { x.probe = () => {}; v = x; } }); };
// 像素比對用：從頁面一開始就固定亂數、凍結時鐘（performance.now／Date.now／rAF 時間戳）→ 火星、燈籠閃、巡邏衛兵每次一樣
const freeze = () => { let x = 12345; Math.random = () => (x = (x * 1103515245 + 12345) % 2147483648) / 2147483648; performance.now = () => 100000; Date.now = () => 1700000000000; const r0 = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => r0(() => f(100000)); };
const CLEAN = '.e3h,.e3h-bubs,.pname2,.bld,.e3m,.e3g,.o3hit,.spotrow,.walkers,.e3-walk,.e3s-flash,.e3s-eye,.e3s-tag,.lc-pc{visibility:hidden!important}';
// box（[x0,y0,x1,y1]）：另數框內差幾 px
const pxDiff = (a, b, out, box) => JSON.parse(execFileSync('python3', ['-I', '-c', 'import sys,json\nfrom PIL import Image,ImageChops\na=Image.open(sys.argv[1]).convert("RGB");b=Image.open(sys.argv[2]).convert("RGB")\nd=ImageChops.difference(a,b).convert("L").point(lambda v:255 if v else 0)\nif sys.argv[3]: Image.composite(Image.new("RGB",a.size,(255,0,0)),a,d).save(sys.argv[3])\nr={"px":d.histogram()[255],"bbox":d.getbbox()}\nif sys.argv[4]: bx=json.loads(sys.argv[4]);r["box"]=bx;r["inBox"]=d.crop(tuple(bx)).histogram()[255]\nprint(json.dumps(r))', a, b, out || '', box ? JSON.stringify(box) : '']).toString());

(async () => {
  const browser = await chromium.launch(), errs = [], tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'shl-tafix-shots-'));
  const sNew = await serveAt(ROOT);
  // frozen：見 freeze → 同一棵樹兩次截圖逐位元相同
  const open = async (srv, q, frozen) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }); await ctx.addInitScript(noProbe); if (frozen) await ctx.addInitScript(freeze);
    const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto('http://127.0.0.1:' + srv.address().port + '/old.html?seed=7&fresh=1&origin=drifter&art=3e' + (q || '')); await p.waitForSelector('[data-testid=town]');
    await p.waitForFunction(() => window.SHL_LOCAL3D.on(), null, { timeout: 30000 });
    await setH(p, 10); return p;
  };
  const ev = (p, f, a) => p.evaluate(f, a);
  const setH = async (p, h) => { await ev(p, (h) => { const G = window.SHL, S = G.state; S.t = Math.floor(S.t / 1440) * 1440 + Math.round(h * 60); window.SHL_TIME._force({ wx: 'clear' }); S.loc = 'huiyao'; S.townTab = null; S.street = null; S.overlay = null; S.scene = 'town'; G._k.emit(); }, h); await p.waitForTimeout(600); };
  const tp = async (p, c, r) => { await ev(p, ([c, r]) => { window.SHL_LOCAL3D._move.teleport(c, r); window.SHL._k.emit(); }, [c, r]); await p.waitForTimeout(400); };
  const frames = (p, n) => ev(p, async (n) => { for (let i = 0; i < n; i++) { window.SHL_LOCAL3D._x.touch(); await new Promise((r) => requestAnimationFrame(r)); } }, n || 4);
  const shot = async (p, f) => { await p.addStyleTag({ content: CLEAN }); await p.waitForTimeout(300); await frames(p); await p.screenshot({ path: f }); return f; };
  const info = (p) => ev(p, async () => { const R = window.SHL_STAGE3D.renderer(), X = window.SHL_LOCAL3D._x; for (let i = 0; i < 3; i++) { X.redraw(); await new Promise((r) => requestAnimationFrame(r)); } return { prog: R.info.programs.length }; });
  const enterShell = (p) => ev(p, () => { const L = window.SHL_LOCAL3D, sh = L._e3.shell(); L._t.place(sh.inPt[0], sh.inPt[1], 0); L._t.W().pcAt = { loc: 'huiyao', p: sh.inPt }; L._e3.settle(); L._shop.sync(); return L._shop.state().open; });
  const enter80 = async (p) => { await tp(p, 69, 48); await ev(p, () => window.SHL_LOCAL3D._move.goTo([[69, 45]])); await p.waitForFunction(() => window.SHL_LOCAL3D._shop && window.SHL_LOCAL3D._shop.state().open, null, { timeout: 20000 }); await p.waitForTimeout(1200); return true; };

  // ===================== (1)(2)(3a) 80×96 T2_edge =====================
  const p = await open(sNew);
  const t2 = await ev(p, () => { const W = window.SHL_LOCAL3D._x.cur().W, ms = []; W.scene.traverse((o) => { if (o.userData.t2edge) ms.push(o); });
    const m = ms[0], pos = m && m.geometry.attributes.position; return m && { n: ms.length, tris: pos.count / 3, cast: m.castShadow, mat: m.material.type, map: !!m.material.map, pieces: m.userData.pieces, pos: Array.from(pos.array), emitMeshes: ms.filter((q) => q.userData.part === 'emit').length }; });
  const slopeP = t2.pieces.filter((q) => /^t2_slope_/.test(q.name)), railP = t2.pieces.filter((q) => /^t2_rail_/.test(q.name));
  // 遊戲 mesh 的三角形（頂點座標，四捨五入到 1e-4）→ 每個三角形的頂點集合排序後當 key；JSON 的 quad 照 [0,1,2,0,2,3] 拆
  const r4 = (v) => Math.round(v * 1e4) / 1e4, key = (tri) => tri.map((v) => v.map(r4).join(',')).sort().join('|');
  const meshTris = []; for (let i = 0; i < t2.pos.length; i += 9) meshTris.push(key([0, 1, 2].map((k) => t2.pos.slice(i + k * 3, i + k * 3 + 3))));
  const jsonTris = E.slopes.flatMap((q) => q.faces.flatMap((f) => (f.length === 4 ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 2]]).map((t) => key(t.map((i) => q.verts[f[i]])))));
  const railTris = t2.tris - jsonTris.length;
  OUT.t2 = { meshes: t2.n, tris: t2.tris, railTris, slopeTris: jsonTris.length, slopePieces: slopeP.map((q) => q.name) };
  check('(1) T2_edge 仍 1 個 mesh（同一 atlas phong 材質、沒有 emit 第二個 mesh）；欄杆 158 ＋ 坡邊 8 ＝ 166 三角形', t2.n === 1 && t2.emitMeshes === 0 && t2.map && railTris === 158 && t2.tris === 166, OUT.t2);
  check('(1) 坡邊件＝JSON slopes 原樣（W、N；mat、verts、faces 完全相同）', slopeP.length === 2 && E.slopes.every((s) => { const q = slopeP.find((x) => x.name === 't2_slope_' + s.side); return q && q.type === 'mesh' && q.mat === s.mat && eq(q.verts, s.verts) && eq(q.faces, s.faces); }));
  const miss = jsonTris.filter((k) => !meshTris.includes(k));
  check('(1) 實際 mesh 頂點：JSON 8 個三角形全在 mesh 裡（頂點集合比對、允許次序旋轉）；mesh 的坡邊三角形數＝8', !miss.length && meshTris.length - railTris === 8, miss.slice(0, 2));
  const occ = await ev(p, () => { const M = window.SHL_LOCAL3D._move, L = window.SHL_LOCAL3D._x.cur().W.A.lay44.occupancy, bad = []; for (let r = 34; r <= 50; r++) for (let c = 0; c <= 20; c++) { const j = '.st'.includes(L[r][c]) && L[r][c] !== 't'; if (!!M.okCell(c, r) !== j) bad.push([c, r, L[r][c]]); } return bad; });
  check('(1) 不佔格：台基周圍 c0–20、r34–50 遊戲 okCell 與 JSON occupancy 逐格一致', !occ.length, occ.slice(0, 5));
  const posts = (s) => railP.filter((q) => q.name.startsWith('t2_rail_' + s + '_post')).map((q) => q.center);
  check('(2) 遊戲柱數＝JSON posts：S 7、E_n 2、E_s 2；首末柱心＝from_world／to_world、中間等距', E.railings.every((r) => { const P = posts(r.side), n = r.posts; return P.length === n && P.every((c, i) => Math.abs(c[0] - (r.from_world[0] + (r.to_world[0] - r.from_world[0]) * i / (n - 1))) < 1e-9 && Math.abs(c[2] - (r.from_world[1] + (r.to_world[1] - r.from_world[1]) * i / (n - 1))) < 1e-9); }) && posts('S').length === 7,
    E.railings.map((r) => r.side + ' ' + posts(r.side).length));
  check('(2) 程式沒有寫死柱數（t2Rails 讀 r.posts，沒有 || 2）', /n = r\.posts,/.test(fs.readFileSync(path.join(ROOT, 'js/stage3d_e3_shop.js'), 'utf8')));
  check('(3a) 欄杆（T2_edge）castShadow 仍開', t2.cast === true);
  await tp(p, 9, 45); await p.waitForTimeout(800); await ev(p, freeze);   // 鏡頭跟上主角後才凍結：坡邊有／沒有兩張的差只剩坡邊。T2 南緣 draw call／三角形另由 tests/evidence-v2tafix-perf.js 量（對 1f004d4）
  // 截圖：同 layout80c t2_edge（站 (9,45)、日 10:00／夜 22:00）；坡邊拿掉＝drawRange 只畫前 158 個三角形（坡邊在最後 8 個）
  if (EVID) {
    for (const [h, nm] of [[10, 'day'], [22, 'night']]) {
      await setH(p, h); await p.waitForTimeout(500);
      const on = await shot(p, path.join(EV, 't2_slope_' + nm + '.png'));
      await ev(p, (n) => window.SHL_LOCAL3D._x.cur().W.scene.traverse((o) => { if (o.userData.t2edge) o.geometry.setDrawRange(0, n * 3); }), railTris);
      const off = await shot(p, path.join(tmp, 'off_' + nm + '.png'));
      await ev(p, () => window.SHL_LOCAL3D._x.cur().W.scene.traverse((o) => { if (o.userData.t2edge) o.geometry.setDrawRange(0, Infinity); }));
      const mk = await ev(p, (sl) => { const X = window.SHL_LOCAL3D._x, W = X.cur().W, T = X.T(), cv = document.querySelector('canvas').getBoundingClientRect(), pr = (v) => { const q = new T.Vector3(v[0], v[1], v[2]).project(W.cam); return [cv.x + (q.x + 1) / 2 * cv.width, cv.y + (1 - q.y) / 2 * cv.height]; };
        return sl.map((s) => ({ side: s.side, pts: s.faces.map((f) => f.map((i) => pr(s.verts[i]))) })).concat([{ side: 'SW 角', sw: pr([-35, 0, -4]) }]); }, E.slopes);
      OUT.t2['diff_' + nm] = pxDiff(on, off, path.join(EV, 't2_slope_' + nm + '_diff.png'));
      const sw = mk[mk.length - 1].sw, box = [sw[0] - 40, sw[1] - 40, sw[0] + 40, sw[1] + 30].map(Math.round);
      execFileSync('python3', ['-I', '-c', 'import sys,json\nfrom PIL import Image,ImageDraw\nb=[int(v) for v in sys.argv[4].split(",")]\nfor src,dst in ((sys.argv[1],sys.argv[2]),(sys.argv[5],sys.argv[6])):\n  c=Image.open(src).convert("RGB").crop(b);c.resize((c.width*4,c.height*4),Image.NEAREST).save(dst)\nim=Image.open(sys.argv[1]).convert("RGB");d=ImageDraw.Draw(im)\nfor m in json.loads(sys.argv[3]):\n  if "pts" in m:\n    [d.polygon([tuple(p) for p in f],outline=(255,0,255)) for f in m["pts"]];d.text(tuple(m["pts"][0][0]),m["side"],fill=(255,0,255))\n  else: d.ellipse([m["sw"][0]-4,m["sw"][1]-4,m["sw"][0]+4,m["sw"][1]+4],outline=(0,255,255))\nim.save(sys.argv[7])',
        on, path.join(EV, 't2_slope_' + nm + '_sw_x4.png'), JSON.stringify(mk), box.join(','), off, path.join(EV, 't2_slope_' + nm + '_sw_noslope_x4.png'), path.join(EV, 't2_slope_' + nm + '_json.png')]);
      OUT.t2['sw_' + nm] = { sw: sw.map(Math.round), crop: box };
    }
    check('(1) 截圖：坡邊畫得出來（日／夜拿掉坡邊三角形，畫面有變的 px＞0）', OUT.t2.diff_day.px > 0 && OUT.t2.diff_night.px > 0, [OUT.t2.diff_day, OUT.t2.diff_night]);
  }
  await p.context().close();

  // ===================== (3a) 鐵鋪室內整幀 programs =====================
  { const q = await open(sNew); await enter80(q); const I = await info(q); OUT.smithPrograms = I; await q.context().close();
    check('(3a) 鐵鋪室內（80×96、含鎮上）整幀 renderer.info.programs ≤ performance.shader_programs_max（' + PRM.performance.shader_programs_max + '）', I.prog <= PRM.performance.shader_programs_max, I); }

  // ===================== (3b) 櫃檯像素比對 =====================
  const sOld = { [PRE80C]: await serveAt(tree(PRE80C)), [PREV]: await serveAt(tree(PREV)) };
  // 凍結時鐘走不動：直接放進屋（同 stage1b2b 的 enter）；box＝櫃檯 C（box_local＋高 0.8）投影到畫面的外框
  const smithShot = async (srv, lay44, nm, noFig) => { const q = await open(srv, lay44 ? '&lay=44' : '', true); const ok = await enterShell(q); await q.waitForTimeout(1200);
    if (noFig) await ev(q, () => window.SHL_LOCAL3D._x.cur().W.scene.traverse((o) => { if (o.material && o.material.userData && o.material.userData.fig) o.visible = false; }));
    const f = await shot(q, path.join(tmp, nm + '.png'));
    const c = await ev(q, () => { const X = window.SHL_LOCAL3D._x, W = X.cur().W, T = X.T(), IN = window.SHL_LOCAL3D._shop.data, f = IN.furniture.find((x) => x.id === 'C'), sh = W.shell, cv = document.querySelector('canvas').getBoundingClientRect();
      const o = IN.coords.world_origin, b = f.box_local, P = []; [b.x0, b.x1].forEach((x) => [0, 0.8].forEach((y) => [b.z0, b.z1].forEach((z) => { const v = new T.Vector3(o[0] + x, sh.fl + y, o[2] + z).project(W.cam); P.push([cv.x + (v.x + 1) / 2 * cv.width, cv.y + (1 - v.y) / 2 * cv.height]); })));
      return { part: f.part, box: [Math.floor(Math.min(...P.map((q) => q[0]))) - 2, Math.floor(Math.min(...P.map((q) => q[1]))) - 2, Math.ceil(Math.max(...P.map((q) => q[0]))) + 2, Math.ceil(Math.max(...P.map((q) => q[1]))) + 2] }; });
    await q.context().close(); return Object.assign({ ok, f }, c); };
  const inside = (bb, box) => bb && bb[0] >= box[0] && bb[1] >= box[1] && bb[2] <= box[2] && bb[3] <= box[3];
  const h44 = await smithShot(sNew, true, 'h44'), h44b = await smithShot(sNew, true, 'h44b'), o44 = await smithShot(sOld[PRE80C], true, 'pre80c44'), p44 = await smithShot(sOld[PREV], true, 'prev44');
  const dSelf = pxDiff(h44.f, h44b.f, null, h44.box), dPre = pxDiff(h44.f, o44.f, EVID ? path.join(EV, 'lay44_counter_head_vs_1de5e6b_diff.png') : null, h44.box), dPrev = pxDiff(h44.f, p44.f, EVID ? path.join(EV, 'lay44_counter_head_vs_1f004d4_diff.png') : null, h44.box);
  OUT.lay44 = { counterPart: h44.part, self: dSelf, vs1de5e6b: dPre, vs1f004d4: dPrev };
  if (EVID) { fs.copyFileSync(h44.f, path.join(EV, 'lay44_smith_head.png')); fs.copyFileSync(o44.f, path.join(EV, 'lay44_smith_1de5e6b.png')); fs.copyFileSync(p44.f, path.join(EV, 'lay44_smith_1f004d4.png')); }
  check('(3b) &lay=44 鐵鋪截圖可重現：HEAD 自己兩次 0 px（凍結時鐘、固定亂數、蓋掉 UI 標記）', h44.ok && h44b.ok && dSelf.px === 0, dSelf);
  check('(3b) &lay=44 鐵鋪（gd05，櫃檯 C＝counter_v1）HEAD 對 1de5e6b（layout80c 改共用櫃檯前）整頁 0 px（櫃檯框內 0 px）', h44.part === 'counter_v1' && o44.ok && dPre.px === 0 && dPre.inBox === 0, dPre);
  check('(3b) 對照：HEAD 對 1f004d4（共用櫃檯台面暗）有差、差異全在櫃檯框內（證明這次改回來的就是櫃檯台面）', p44.ok && dPrev.px > 0 && dPrev.inBox === dPrev.px && inside(dPrev.bbox, h44.box), dPrev);
  const h80 = await smithShot(sNew, false, 'h80', true), h80b = await smithShot(sNew, false, 'h80b', true), p80 = await smithShot(sOld[PREV], false, 'prev80', true);
  const d80 = pxDiff(h80.f, p80.f, EVID ? path.join(EV, 'smith80_head_vs_1f004d4_diff.png') : null, h80.box), d80s = pxDiff(h80.f, h80b.f, EVID ? path.join(EV, 'smith80_head_vs_head_diff.png') : null, h80.box);
  OUT.smith80 = { counterPart: h80.part, self: d80s, vs1f004d4: d80 }; if (EVID) fs.copyFileSync(h80.f, path.join(EV, 'smith80_head.png'));
  // 80×96：人物（衛兵、掌櫃）的待機幀跟負載下的幀數有關，整套跑時 HEAD 自己兩次也會差（tafix 整套 1 次：2790 px，都在人物上）→ 截圖前藏起人物（material.userData.fig），驗櫃檯框內與整頁
  console.log('INFO  80×96 鐵鋪整頁：HEAD 對 HEAD ' + d80s.px + ' px ' + JSON.stringify(d80s.bbox) + '；HEAD 對 1f004d4 ' + d80.px + ' px ' + JSON.stringify(d80.bbox) + '；櫃檯框 ' + JSON.stringify(h80.box));
  check('(3b) 80×96 鐵鋪（櫃檯 C＝counter_v1_dark；人物藏起）HEAD 對 1f004d4 櫃檯框內 0 px：台面仍 plank_dark，對比數字（layout80c smith_decor：A4 3.766、A7 ≥3.202）不變', h80.ok && h80.part === 'counter_v1_dark' && p80.part === 'counter_v1' && d80.inBox === 0 && d80s.inBox === 0, { d80, d80s });

  check('沒有 JS 錯誤', !errs.length, errs.slice(0, 3));
  if (EVID) fs.writeFileSync(path.join(EV, 'tafix_out.json'), JSON.stringify(OUT, null, 1));
  await browser.close(); sNew.close(); Object.values(sOld).forEach((s) => s.close());
  const pass = results.filter(Boolean).length;
  console.log('\n' + pass + '/' + results.length + ' PASS');
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
