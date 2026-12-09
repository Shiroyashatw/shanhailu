/* 《山海錄》第 0 段對照圖：灰窯鎮正交鏡頭 ?art=3e（&yaw=0／45）（Node + Playwright，headless Chromium）。
 * 用法：node tests/e2e-stage0cam.js [--shots] [--measure]
 *   --shots    另存 1280×720 截圖與並排圖到 docs/evidence/stage0/
 *   --measure  三種鏡頭各走 10 秒，用 ?fps=1 的面板量 FPS／draw call／三角形，寫到 docs/evidence/stage0/measure.txt
 * 涵蓋：不帶 3e 時畫面跟 main（BASE）逐像素一樣（灰窯鎮白天／夜裡整頁＋每一個立體場景的畫布）、鏡頭仍是 PerspectiveCamera；
 *   帶 3e：灰窯鎮是 OrthographicCamera、yaw 參數生效、其他場景照舊透視、鏡頭與立牌落在低解析像素格、整數倍放大；console 0 error。 */
'use strict';
const fs = require('fs');
const http = require('http');
const path = require('path');
const { execSync } = require('child_process');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'docs/evidence/stage0');
const BASE = require('./lib-base').baseTree();   // layout80 (A)：基準換成 main（6b3a9a6）＋刪說書人／乞兒的 e943e5d；差異只來自刪除（原基準＝main）
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png' };
const results = [];
const check = (name, ok, detail) => { results.push(!!ok); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : '')); };

// rev：整站從 git 的那一版讀（改前的 main）；不給＝磁碟上的
function serve(rev) {
  const cache = {};
  return new Promise((res) => {
    const srv = http.createServer((req, resp) => {
      let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/old.html';
      const rel = p.replace(/^\//, ''), f = path.join(ROOT, p);
      if (!f.startsWith(ROOT)) { resp.writeHead(404); return resp.end('404'); }
      try {
        if (!(rel in cache)) cache[rel] = rev ? execSync('git show ' + rev + ':' + rel.replace(/^old\.html$/, 'index.html'), { cwd: ROOT, maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] }) : fs.readFileSync(f);
      } catch (e) { resp.writeHead(404); return resp.end('404'); }
      resp.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); resp.end(cache[rel]);
    });
    srv.listen(0, '127.0.0.1', () => res(srv));
  });
}
// 不讓自動降級插手（軟體算圖每次量到的不一樣）：全部固定在最高畫質
const noProbe = () => { let v; Object.defineProperty(window, 'SHL_STAGE3D', { configurable: true, get: () => v, set: (x) => { x.probe = () => {}; v = x; } }); };
const Q = '?seed=7&fresh=1&origin=drifter';
const at = (page, hour) => page.evaluate((hour) => { const G = window.SHL, S = G.state; S.t = Math.floor(S.t / 1440) * 1440 + hour * 60; window.SHL_TIME._force({ wx: 'clear' }); S.loc = 'huiyao'; S.townTab = null; S.street = null; S.overlay = null; S.scene = 'town'; G._k.emit(); }, hour);
const canvas = (page) => page.evaluate(() => { window.SHL_LOCAL3D._t.draw(); return document.querySelector('[data-testid=stage3d]').toDataURL(); });

(async () => {
  const srv = await serve(), srv0 = await serve(BASE);
  const url = (s) => 'http://127.0.0.1:' + s.address().port + '/old.html' + Q;
  const browser = await chromium.launch(), errs = [];
  const open = async (u) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }); await ctx.addInitScript(noProbe);
    const page = await ctx.newPage();
    page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); page.on('pageerror', (e) => errs.push(String(e)));
    await page.goto(u); await page.waitForSelector('[data-testid=town]');
    await page.waitForFunction(() => window.SHL_LOCAL3D.on(), null, { timeout: 30000 });
    return page;
  };

  // ===== 1. 開關關掉：跟 main 逐像素一樣（fx=0：只畫靜態一幀，兩邊可比） =====
  const pa = await open(url(srv0) + '&art=3&fx=0'), pb = await open(url(srv) + '&art=3&fx=0');
  for (const [h, name] of [[10, '白天'], [22, '夜裡']]) {
    await at(pa, h); await at(pb, h); await pa.waitForTimeout(300); await pb.waitForTimeout(300);
    check('不帶 3e・灰窯鎮' + name + '：整頁 1280×720 跟 main 逐像素一樣', (await pa.screenshot()).equals(await pb.screenshot()));
    check('不帶 3e・灰窯鎮' + name + '：場景畫布跟 main 逐像素一樣', await canvas(pa) === await canvas(pb));
  }
  const areas = await pb.evaluate(() => Object.keys(window.SHL_STAGE3D_DATA.AREA));
  const same = [], diff = [];
  for (const id of areas) {
    const shot = (p) => p.evaluate((id) => { window.SHL_LOCAL3D._t.preview(id, undefined, 10, 'clear'); return document.querySelector('[data-testid=stage3d]').toDataURL(); }, id);
    (await shot(pa) === await shot(pb) ? same : diff).push(id);
  }
  check('不帶 3e・' + areas.length + ' 個立體場景的畫布全部跟 main 逐像素一樣', areas.length >= 25 && !diff.length, { same: same.length, diff });
  check('不帶 3e：鏡頭是 PerspectiveCamera、沒有 ortho／yaw 欄', await pb.evaluate(() => { const W = window.SHL_LOCAL3D._t.W(), c = window.SHL_STAGE3D_DATA.AREA.huiyao.cam; return W.cam.type === 'PerspectiveCamera' && c.ortho === undefined && c.yaw === undefined && c.pitch === 46; }));
  await pa.context().close(); await pb.context().close();

  // ===== 2. 開關打開 =====
  const info = (p) => p.evaluate(() => {
    const L = window.SHL_LOCAL3D, W = L._t.W(), c = W.cam, cv = document.querySelector('[data-testid=stage3d]'), vp = window.SHL_STAGE3D.renderer().getViewport(new (window.SHL_STAGE3D.T().Vector4)());
    // 隨便一個地面點吸過之後投到低解析畫布（265×173）：應該落在像素正中（.5）
    const q = L._x.snap(W.A, 1.2345, -2.3456), v = new (window.SHL_STAGE3D.T().Vector3)(q[0], 0, q[1]).project(c), u = (v.x + 1) / 2 * 265, w = (1 - v.y) / 2 * 173;
    const pc = L.state().pc;
    return { type: c.type, dx: +(c.position.x - W.tgt[0]).toFixed(3), dz: +(c.position.z - W.tgt[1]).toFixed(3), y: +c.position.y.toFixed(3), right: c.right, top: +c.top.toFixed(4), vp: [vp.z, vp.w], cv: [cv.width, cv.height],
      frac: [+(u % 1).toFixed(3), +(w % 1).toFixed(3)], pcx: pc.x + pc.w / 2, figYaw: W.pc.rotation.y, figOrder: W.pc.rotation.order, other: (L._t.preview('chishi'), L._t.W().cam.type) };
  });
  // v2 大關②：3e 預設改 66×54（進鎮起點在南門、鏡頭夾邊不同）；這段的斷言綁 44×36 的起點 → &lay=44
  const p45 = await open(url(srv) + '&art=3e&lay=44'), i45 = await info(p45);
  const p0 = await open(url(srv) + '&art=3e&lay=44&yaw=0'), i0 = await info(p0);
  check('帶 3e：灰窯鎮是 OrthographicCamera（yaw=0、預設都是）', i45.type === 'OrthographicCamera' && i0.type === 'OrthographicCamera');
  check('帶 3e：正交半寬 8.8、半高照畫布比例（≈5.75）', i0.right === 8.8 && Math.abs(i0.top - 5.75) < 0.01, i0.top);
  check('帶 3e：俯角 30°（鏡頭高＝距離的一半）', Math.abs(i0.y / Math.hypot(i0.dx, i0.y, i0.dz) - 0.5) < 1e-3 && Math.abs(i45.y - i0.y) < 1e-3);
  check('yaw=0：鏡頭在正南（不偏 x）', Math.abs(i0.dx) < 1e-3 && i0.dz > 1, [i0.dx, i0.dz]);
  check('預設 yaw=45：鏡頭在東南 45°（x、z 偏一樣多）', i45.dx > 1 && Math.abs(i45.dx - i45.dz) < 1e-3, [i45.dx, i45.dz]);
  check('立牌轉向鏡頭：yaw=45 人轉 45°、yaw=0 不轉', Math.abs(i45.figYaw - Math.PI / 4) < 1e-6 && i45.figOrder === 'YXZ' && i0.figYaw === 0);
  check('1/3 解析度整數倍放大：最後畫進 795×519（265×173 ×3），畫布仍 796×520', i0.vp[0] === 795 && i0.vp[1] === 519 && i0.cv[0] === 796 && i0.cv[1] === 520, i0.vp);
  check('吸到低解析像素：地面點投影落在像素正中（兩種 yaw）', [i0, i45].every((i) => i.frac.every((f) => Math.abs(f - 0.5) < 0.02)), [i0.frac, i45.frac]);
  check('鏡頭跟著主角：主角在畫面正中（±3px）', Math.abs(i0.pcx - 398) <= 3 && Math.abs(i45.pcx - 398) <= 3, [i0.pcx, i45.pcx]);
  check('帶 3e：其他場景（赤石廢礦）照舊是 PerspectiveCamera', i0.other === 'PerspectiveCamera' && i45.other === 'PerspectiveCamera');
  await p45.context().close(); await p0.context().close();

  // ===== 3. 截圖：三個鏡位 × 現況／不轉／斜 45°（固定時辰、固定主角位置、fx=0） =====
  const MODES = [['persp', '&art=3', '現況（透視）'], ['yaw0', '&art=3e&lay=44&yaw=0', '正交・不轉 yaw=0'], ['yaw45', '&art=3e&lay=44&yaw=45', '正交・斜 45°']];
  const SPOTS = [['day_street', 10, 0, -3.5, '白天主街'], ['night_lamps', 22, 4.0, -3.4, '夜景燈池'], ['dense_houses', 14, -5.6, 3.0, '房子密集處']];
  if (process.argv.includes('--shots')) {
    fs.mkdirSync(OUT, { recursive: true });
    const b64 = {};
    for (const [mode, q] of MODES) {
      const p = await open(url(srv) + q + '&fx=0');
      for (const [spot, hour, x, z] of SPOTS) {
        await at(p, hour); await p.waitForTimeout(300);
        await p.evaluate(([x, z]) => window.SHL_LOCAL3D._t.place(x, z, 0), [x, z]); await p.waitForTimeout(200);
        const buf = await p.screenshot({ path: path.join(OUT, mode + '_' + spot + '.png') }); b64[mode + spot] = buf.toString('base64');
      }
      await p.context().close();
    }
    const pg = await browser.newPage({ viewport: { width: 3840, height: 760 } });
    for (const [spot, , , , zh] of SPOTS) {
      await pg.setContent('<body style="margin:0;background:#111;color:#eee;font:22px/40px sans-serif;display:flex">' + MODES.map(([mode, , label]) => '<div style="width:1280px;text-align:center">' + label + '｜' + zh + '<img style="display:block" src="data:image/png;base64,' + b64[mode + spot] + '"></div>').join('') + '</body>');
      await pg.screenshot({ path: path.join(OUT, 'cmp_' + spot + '.png') });
    }
    await pg.close();
  }

  // ===== 4. 量測：各走 10 秒（主角沿主街來回，每幀挪一步＝每幀重畫；畫質固定在最高、不自動降級） =====
  if (process.argv.includes('--measure')) {
    fs.mkdirSync(OUT, { recursive: true });
    let txt = '※ 雲端 headless Chromium（軟體算圖 SwiftShader、無顯卡），只當對照，不代表真顯卡。\n※ 每種鏡頭：灰窯鎮白天，主角沿東西大街來回走 10 秒（每幀挪一步、鏡頭跟著、每幀重畫）；畫質固定最高（不自動降級）。draw call／三角形是整幀各 pass 加總。\n';
    for (const [mode, q, label] of MODES) {
      const p = await open(url(srv) + q + '&fps=1'); await at(p, 10); await p.waitForTimeout(1500);
      const t = await p.evaluate(() => new Promise((res) => {
        const t0 = performance.now(); window.SHL_FPS.reset();
        const step = () => { const s = (performance.now() - t0) / 1000; if (s >= 10) return res(window.SHL_FPS.text()); window.SHL_LOCAL3D._t.place(Math.sin(s * 0.6) * 9, -3.5, Math.cos(s * 0.6) > 0 ? 1 : 3); requestAnimationFrame(step); };
        requestAnimationFrame(step);
      }));
      const g = (re) => (re.exec(t) || [])[1];
      console.log('量測 ' + mode + '：平均 ' + g(/平均 FPS：([\d.]+)/) + '、最低 ' + g(/最低 FPS：([\d.]+)/) + '、1% low ' + g(/1% low：([\d.]+)/) + '、draw call ' + g(/draw call（整幀合計）：(\d+)/) + '、三角形 ' + g(/三角形（整幀合計）：(\d+)/));
      txt += '\n===== ' + label + '（' + q + '&fps=1） =====\n' + t + '\n';
      await p.context().close();
    }
    fs.writeFileSync(path.join(OUT, 'measure.txt'), txt);
  }

  check('console 0 error', errs.length === 0, errs.slice(0, 3));
  await browser.close(); srv.close(); srv0.close();
  const fail = results.filter((r) => !r).length;
  console.log('\n' + (results.length - fail) + '/' + results.length + ' 通過' + (fail ? '，' + fail + ' 個失敗' : ''));
  process.exit(fail ? 1 : 0);
})();
