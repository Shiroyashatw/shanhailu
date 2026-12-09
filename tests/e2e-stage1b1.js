/* 《山海錄》第 1 段 B1：灰窯鎮 45° 正交外觀與效能（?art=3e）（Node + Playwright，headless Chromium）。
 * 用法：node tests/e2e-stage1b1.js [--shots] [--measure]
 *   --shots    1280×720 截圖到 docs/evidence/stage1-b1/（鏡位同 docs/evidence/stage0/）
 *   --measure  三組各走 20 秒（main art=3、stage0 1a6bb4b art=3e、本分支 art=3e），寫 docs/evidence/stage1-b1/measure.txt
 * 沿用 tests/e2e-stage0cam.js 的做法（serve(rev) 從 git 讀某一版、noProbe 固定最高畫質）。涵蓋：
 *   開關關掉時 25 個場景與 main 逐像素一樣；渲染尺寸與 px/單位；上緣 1px 填霧色；跟隨死區、緩動、夹邊；立牌 48×72；薄片轉向與 PPU 縮放；房子加高 1.4；
 *   後製 4 道；燈光三級；平地補測（關後製、整列均勻）；名牌避讓；主角被擋淡出；人一批畫（instancing 數量）、draw call ≤150；走路不每幀 layout、4 幀＋晃；
 *   鐵鋪淡出觸發、門三態、室內懶建、室內燈不漏出；階地一個 mesh；console 0 error。 */
'use strict';
const fs = require('fs');
const http = require('http');
const path = require('path');
const { execSync } = require('child_process');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'docs/evidence/stage1-b1');
const BASE = require('./lib-base').baseTree();   // layout80 (A)：基準換成 main（6b3a9a6）＋刪說書人／乞兒的 e943e5d；差異只來自刪除（原基準＝main）
const STAGE0 = '1a6bb4b4fe58baecd782846f532b78dac303480c';  // 第 0 段（PR #49）
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png' };
const results = [];
const check = (name, ok, detail) => { results.push(!!ok); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : '')); };

function serve(rev) {
  const cache = {};
  return new Promise((res) => {
    const srv = http.createServer((req, resp) => {
      let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/old.html';
      const rel = p.replace(/^\//, ''), f = path.join(ROOT, p);
      if (!f.startsWith(ROOT)) { resp.writeHead(404); return resp.end('404'); }
      try { if (!(rel in cache)) cache[rel] = rev ? execSync('git show ' + rev + ':' + rel.replace(/^old\.html$/, 'index.html'), { cwd: ROOT, maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] }) : fs.readFileSync(f); }
      catch (e) { if (rel !== 'js/fps_probe.js') { resp.writeHead(404); return resp.end('404'); } cache[rel] = fs.readFileSync(f); }   // main 還沒有量測面板：量測時從磁碟補（只量、不動畫面）
      resp.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); resp.end(cache[rel]);
    });
    srv.listen(0, '127.0.0.1', () => res(srv));
  });
}
const noProbe = () => { let v; Object.defineProperty(window, 'SHL_STAGE3D', { configurable: true, get: () => v, set: (x) => { x.probe = () => {}; v = x; } }); };
const Q = '?seed=7&fresh=1&origin=drifter&lay=b1';   // B2 起 ?art=3e 預設是 44×36 佈局；這份測 B1，斷言綁 B1 的舊佈局座標 → &lay=b1（不帶 3e 時沒作用）
const at = (page, hour) => page.evaluate((hour) => { const G = window.SHL, S = G.state; S.t = Math.floor(S.t / 1440) * 1440 + hour * 60; window.SHL_TIME._force({ wx: 'clear' }); S.loc = 'huiyao'; S.townTab = null; S.street = null; S.overlay = null; S.scene = 'town'; G._k.emit(); }, hour);
const canvas = (page) => page.evaluate(() => { window.SHL_LOCAL3D._t.draw(); return document.querySelector('[data-testid=stage3d]').toDataURL(); });
// 畫布上幾個點的顏色（畫布座標，左上原點）
const pix = (page, pts) => page.evaluate((pts) => { window.SHL_LOCAL3D._t.draw(); const cv = document.querySelector('[data-testid=stage3d]'), c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const g = c.getContext('2d'); g.drawImage(cv, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; return pts.map(([x, y]) => { const i = (y * c.width + x) * 4; return [d[i], d[i + 1], d[i + 2]]; }); }, pts);

(async () => {
  const srv = await serve(), srv0 = await serve(BASE), srvS = await serve(STAGE0);
  const url = (s) => 'http://127.0.0.1:' + s.address().port + '/old.html' + Q;
  const browser = await chromium.launch(), errs = [];
  const open = async (u, w) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }); await ctx.addInitScript(noProbe);
    const page = await ctx.newPage();
    if (w !== false) { page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); page.on('pageerror', (e) => errs.push(String(e))); }
    await page.goto(u); await page.waitForSelector('[data-testid=town]');
    await page.waitForFunction(() => window.SHL_LOCAL3D.on(), null, { timeout: 30000 });
    return page;
  };

  // ===== 1. 開關關掉：跟 main 逐像素一樣 =====
  const pa = await open(url(srv0) + '&art=3&fx=0'), pb = await open(url(srv) + '&art=3&fx=0');
  for (const [h, name] of [[10, '白天'], [22, '夜裡']]) {
    await at(pa, h); await at(pb, h); await pa.waitForTimeout(300); await pb.waitForTimeout(300);
    check('不帶 3e・灰窯鎮' + name + '：整頁 1280×720 跟 main 逐像素一樣', (await pa.screenshot()).equals(await pb.screenshot()));
    check('不帶 3e・灰窯鎮' + name + '：場景畫布跟 main 逐像素一樣', await canvas(pa) === await canvas(pb));
  }
  const areas = await pb.evaluate(() => Object.keys(window.SHL_STAGE3D_DATA.AREA)), diff = [];
  for (const id of areas) {
    const shot = (p) => p.evaluate((id) => { window.SHL_LOCAL3D._t.preview(id, undefined, 22, 'rain'); return document.querySelector('[data-testid=stage3d]').toDataURL(); }, id);
    if (await shot(pa) !== await shot(pb)) diff.push(id);
  }
  check('不帶 3e・' + areas.length + ' 個場景（夜裡、下雨）的畫布全部跟 main 逐像素一樣', areas.length >= 25 && !diff.length, { n: areas.length, diff });
  check('不帶 3e：沒有載入 js/stage3d_e3.js、人仍是一個一個畫、房子不加高', await pb.evaluate(() => { const W = window.SHL_LOCAL3D._t.W(); return !window.SHL_LOCAL3D._e3 && !W.figI && W.htK === 1 && W.figK === 1 && !W.post.four; }));
  await pa.context().close(); await pb.context().close();

  // ===== 2. 帶 3e =====
  const p = await open(url(srv) + '&art=3e&fx=0'); await at(p, 10); await p.waitForTimeout(300);
  const g = await p.evaluate(() => {
    const L = window.SHL_LOCAL3D, W = L._t.W(), T = window.SHL_STAGE3D.T(), c = W.cam, R = window.SHL_STAGE3D.renderer(), vp = R.getViewport(new T.Vector4());
    const pr = (x, y, z) => { const v = new T.Vector3(x, y, z).project(c); return [(v.x + 1) / 2 * 265 * 3, (1 - v.y) / 2 * 173 * 3]; }, o = pr(W.tgt[0], 0, W.tgt[1]);
    const cs = Math.cos(c.position.x > 0 ? Math.PI / 4 : 0), ux = pr(W.tgt[0] + cs, 0, W.tgt[1] - cs * 0), uy = pr(W.tgt[0], 1, W.tgt[1]);
    const e = Math.SQRT1_2, ru = pr(W.tgt[0] + e, 0, W.tgt[1] - e), rg = pr(W.tgt[0] + e, 0, W.tgt[1] + e);
    return { vp: [vp.z, vp.w], ppu: [Math.hypot(ru[0] - o[0], ru[1] - o[1]), o[1] - uy[1], Math.hypot(rg[0] - o[0], rg[1] - o[1])], pc: L.state().pc, figK: W.figK, htK: W.htK, smith: W.boxes.hy_smith[4], board: W.boxes.hy_board[4] };
  });
  check('渲染 265×173 ×3：畫進 795×519', g.vp[0] === 795 && g.vp[1] === 519, g.vp);
  check('px/單位：水平 45.17、垂直 39.12、地面縱深 22.59（±0.02）', Math.abs(g.ppu[0] - 45.17) < 0.02 && Math.abs(g.ppu[1] - 39.12) < 0.02 && Math.abs(g.ppu[2] - 22.59) < 0.02, g.ppu.map((v) => +v.toFixed(3)));
  const edge = await pix(p, [[10, 0], [400, 0], [795, 300]]), fog = await p.evaluate(() => window.SHL_LOCAL3D._t.W().scene.fog.color.toArray().map((v) => Math.round(v * 255)));
  check('上緣、右緣沒畫到的 1px 用霧色填（不是黑線）', edge.every((c) => c.every((v, i) => Math.abs(v - fog[i]) <= 2)), { edge, fog });
  check('立牌 1.06×1.59 單位＝48×72 px（主角的框）', g.pc.w === 48 && g.pc.h === 72 && Math.abs(g.figK * 1.35 - 1.0625) < 0.001, [g.pc.w, g.pc.h]);
  check('房子加高 1.4（外框高：鐵鋪 (1.65+0.9+0.2)×1.4、委託所 (0.3+2.05+1.3+0.2)×1.4）', Math.abs(g.smith - 2.75 * 1.4) < 1e-6 && Math.abs(g.board - 3.85 * 1.4) < 1e-6 && g.htK === 1.4, [g.smith, g.board]);
  const thin = await p.evaluate(() => { const X = window.SHL_LOCAL3D._x, W = window.SHL_LOCAL3D._t.W(), f = X.prop(W, ['flag', 0, 0, 'star'], 1), b = X.prop(W, ['board', 0, 0], 1), t = X.prop(W, ['tree', 0, 0], 1), c = X.prop(W, ['crate', 0, 0], 1); return [f.rotation.y, b.rotation.y, f.scale.toArray(), t.scale.x, c.rotation.y, c.scale.x]; });
  check('薄片（旗、委託板）rotation.y = yaw、照 PPU 縮放（16/15.06、16/13.04）；樹只縮、箱子不動', Math.abs(thin[0] - Math.PI / 4) < 1e-9 && Math.abs(thin[1] - Math.PI / 4) < 1e-9 && Math.abs(thin[2][0] - 16 / 15.0568) < 1e-3 && Math.abs(thin[2][1] - 16 / 13.0396) < 1e-3 && Math.abs(thin[3] - 16 / 15.0568) < 1e-3 && thin[4] === 0 && thin[5] === 1, thin);

  // 跟隨：死區、緩動、夹邊
  const fo = await p.evaluate(() => {
    const t = window.SHL_LOCAL3D._t; t.place(0, -3.5, 0); const c0 = t.follow(0, -3.5).tgt, e = Math.SQRT1_2;
    const a = t.follow(1.0 * e, -3.5 - 1.0 * e), inZone = Math.hypot(a.tgt[0] - c0[0], a.tgt[1] - c0[1]);   // 往右 1 單位＝45px：還在死區裡
    t.place(0, -3.5, 0); const b = t.follow(3 * e, -3.5 - 3 * e, 0.1), need = 3 - 80 / 45.17, moved = Math.hypot(b.camT[0], b.camT[1] + 3.5);   // 往右 3 單位＝135px：一幀 0.1 秒挪 1−e^(−0.7)
    t.place(0, -3.5, 0); const d = t.follow(3 * e, -3.5 - 3 * e), dz = d.p[0] - 398;   // 一次到位：主角落在死區右緣（80px）
    t.place(0, -3.5, 0); const v = t.follow(0 + 2.5 * e, -3.5 + 2.5 * e).p[1] - 260;   // 往下 2.5 單位＝56px：死區下緣 48px
    const far = t.follow(40, 30), W = t.W(); t.place(0, -3.5, 0);
    return { inZone, frac: moved / need, dz, v, far: far.tgt, box: W.A.camBox };
  });
  check('跟隨死區 160×96：主角在死區裡鏡頭不動', fo.inZone < 1e-6, fo.inZone);
  check('出了死區：一次到位時主角停在死區邊（右 80px、下 48px，±1.5px）', Math.abs(fo.dz - 80) <= 1.5 && Math.abs(fo.v - 48) <= 1.5, [fo.dz, fo.v]);
  check('緩動 1−e^(−7dt)：dt＝0.1 挪了該挪的 50.3%', Math.abs(fo.frac - (1 - Math.exp(-0.7))) < 0.01, fo.frac);
  check('邊緣夹住：主角跑到 (40, 30)，鏡頭中心不出 camBox（吸附 ±0.1）', fo.far[0] <= fo.box[2] + 0.1 && fo.far[1] <= fo.box[3] + 0.1, fo.far);

  // 後製 4 道、draw call、instancing
  const dc = await p.evaluate(() => {
    const L = window.SHL_LOCAL3D, W = L._t.W(), R = window.SHL_STAGE3D.renderer(), S3 = window.SHL_STAGE3D;
    R.info.autoReset = false; R.info.reset(); L._t.draw(); const all = R.info.render.calls; R.info.reset(); R.setRenderTarget(null); R.render(W.scene, W.cam); const scene = R.info.render.calls; R.info.autoReset = true; L._t.draw();
    const F = W.figI, vis = W.npcs.concat(W.walkers, W.decor || [], W.fkFigs || []).filter((m) => m.visible).length;
    return { all, scene, post: all - scene, inst: F.im.count, vis, proxy: W.npcs.concat(W.walkers).every((m) => m.layers.mask === 0), pcSolo: W.pc.layers.mask === 1, blobs: F.bm.count, lant: W.inst.reduce((s, q) => s + q.im.count, 0), nl: W.lanterns.length };
  });
  check('後製 7→4：一幀扣掉場景剛好 4 個 draw call', dc.post === 4, dc);
  check('整幀 draw call ≤150（場景＋後製）', dc.all <= 150, dc.all);
  check('人一批畫：InstancedMesh 的數量＝畫面上的人（有名字的、路人、背景）；人的 mesh 是代理（不畫）、主角自己一個', dc.inst === dc.vis && dc.vis > 0 && dc.proxy && dc.pcSolo, [dc.inst, dc.vis]);
  check('腳下的影一批（主角＋其他人）、燈籠三件一批', dc.blobs === dc.vis + 1 && dc.lant === dc.nl * 3, [dc.blobs, dc.lant, dc.nl]);

  // 燈光三級、平地補測
  await at(p, 22); await p.waitForTimeout(200);
  await p.evaluate(() => { window.SHL_LOCAL3D._t.place(0, 3, 0); window.SHL_LOCAL3D._e3.flat(true, true); });
  const ring = await p.evaluate(() => { const W = window.SHL_LOCAL3D._t.W(), T = window.SHL_STAGE3D.T(), out = []; for (let r = 0; r <= 6.5; r += 0.25) { const v = new T.Vector3(W.tgt[0] + r * Math.SQRT1_2, 0, W.tgt[1] - r * Math.SQRT1_2).project(W.cam); out.push([Math.round((v.x + 1) / 2 * 795), Math.round((1 - v.y) / 2 * 519) + 1]); } return out; });
  const lv = (await pix(p, ring)).map((c) => c[0] + c[1] + c[2]), lo = Math.min(...lv), steps = [...new Set(lv.map((v) => Math.round((v - lo) / 6)))].sort((a, b) => a - b);
  const tiers = lv.reduce((a, v) => { if (!a.length || Math.abs(a[a.length - 1] - v) > 6) a.push(v); return a; }, []);
  check('燈光三級（夜裡、已知的光池、關後製）：從中心往外剛好三個平台，1.0／0.5／0（亮度增量約 2:1）', tiers.length === 3 && tiers[0] > tiers[1] && tiers[1] > tiers[2] && Math.abs((tiers[0] - tiers[2]) / (tiers[1] - tiers[2]) - 2) < 0.35, { tiers, steps: steps.length });
  await p.evaluate(() => window.SHL_LOCAL3D._e3.flat(false));
  await at(p, 17.5); await p.waitForTimeout(200);
  await p.evaluate(() => { window.SHL_LOCAL3D._t.place(0, 3, 0); window.SHL_LOCAL3D._e3.flat(true); });
  const rows = []; for (const y of [300, 380, 460]) rows.push(await pix(p, [120, 250, 400, 550, 700].map((x) => [x, y])));
  const spread = rows.map((r) => Math.max(...r.map((c) => c[0] + c[1] + c[2])) - Math.min(...r.map((c) => c[0] + c[1] + c[2])));
  const down = rows.map((r) => r[2][0] + r[2][1] + r[2][2]);
  check('平地補測（關後製、平塗地面、只開輪廓光／貼地霧）：每一列左右一樣（視線深度）、上下照深度漸變', spread.every((s) => s <= 3) && down[0] !== down[2], { spread, down });
  await p.evaluate(() => window.SHL_LOCAL3D._e3.flat(false));

  // 名牌避讓、主角被擋淡出
  await at(p, 14); await p.waitForTimeout(200);
  const dg = await p.evaluate(() => { const L = window.SHL_LOCAL3D; L._t.place(-5.6, 3.0, 0); const d = Array.from(document.querySelectorAll('.o3-dodge')).map((e) => e.textContent); L._t.place(0, -3.5, 0); const d2 = Array.from(document.querySelectorAll('.o3-dodge')).map((e) => e.textContent); return [d, d2]; });
  check('名牌避讓：房子密集處壓在主角身上的名牌淡掉（出口），別的不動', dg[0].some((t) => /出口/.test(t)) && dg[0].length <= 3, dg);
  const cutPx = async (x, z) => {
    await p.evaluate(([x, z]) => window.SHL_LOCAL3D._t.place(x, z, 0), [x, z]);
    const r = (await p.evaluate(() => window.SHL_LOCAL3D.state().pc)), pts = []; for (let i = 0; i < 48; i += 3) for (let j = 0; j < 72; j += 3) pts.push([r.x + i, r.y + j]);
    const a = await pix(p, pts); await p.evaluate(() => { window.SHL_LOCAL3D._t.W().flat = true; }); const b = await pix(p, pts); await p.evaluate(() => { window.SHL_LOCAL3D._t.W().flat = false; });
    return a.filter((c, i) => c.join() !== b[i].join()).length;
  };
  const cd = await cutPx(-5.6, 3.0), co = await cutPx(0, -3.5);
  check('主角被擋：擋在前面的面淡掉（密集處有差、空曠街上沒差）', cd > 10 && co === 0, [cd, co]);

  // 走路：不每幀 layout、4 幀＋晃
  await p.context().close();
  const pw = await open(url(srv) + '&art=3e'); await at(pw, 10); await pw.waitForTimeout(500);
  const wk = await pw.evaluate(() => new Promise((res) => {
    const L = window.SHL_LOCAL3D, X = L._x, W = L._t.W(); let lay = 0, frames = 0; const bobs = new Set(), maps = new Set(), pcx = [];
    X.onLayout.push(() => lay++);
    const c = document.createElement('canvas'); c.width = 16; c.height = 24; const src0 = X.walkSrc; X.walkSrc = (d, i, l, v) => (i === 2 ? c : src0(d, i, l, v));   // 換掉幀來源
    L._t.place(0, -3.5, 0); lay = 0;
    X.walkPts([[0, -3.5], [6, -3.5]], 1.6, () => {});
    const t0 = performance.now(), tick = () => { frames++; bobs.add(Math.round(W.bob * 1000)); maps.add(W.pc.material.map.image === c ? 'mine' : 'std'); const e = document.querySelector('.lc-pc'); pcx.push(e && e.style.transform);
      if (performance.now() - t0 < 1300) requestAnimationFrame(tick); else { X.walkSrc = src0; res({ lay, frames, bobs: [...bobs], maps: [...maps], moved: new Set(pcx).size }); } };
    requestAnimationFrame(tick);
  }));
  check('走路時不每幀跑 layout()（主角的框每幀挪）', wk.frames > 5 && wk.lay <= 2 && wk.moved > 3, wk);
  check('走路 4 幀（幀來源可換）＋身子上下晃 1 低解析像素', wk.maps.includes('mine') && wk.maps.includes('std') && wk.bobs.includes(0) && wk.bobs.includes(77), wk);
  const dr = await pw.evaluate(() => new Promise((res) => { const S3 = window.SHL_STAGE3D, d0 = S3.draw; let n = 0, f = 0; S3.draw = function () { n++; return d0.apply(this, arguments); }; const t0 = performance.now(), tick = () => { f++; if (performance.now() - t0 < 1500) requestAnimationFrame(tick); else { S3.draw = d0; res({ n, f, moving: window.SHL_LOCAL3D.state().walkers }); } }; requestAnimationFrame(tick); }));
  check('畫面上的人在動：每幀重畫（不再 45ms 節流；重畫數≈幀數）', dr.moving === 0 || dr.n >= dr.f * 0.8, dr);
  await pw.context().close();

  // 鐵鋪：淡出觸發、門三態、懶建室內、室內燈
  const ps = await open(url(srv) + '&art=3e&fx=0'); await at(ps, 14); await ps.waitForTimeout(300);
  const sh = await ps.evaluate(() => {
    const L = window.SHL_LOCAL3D, E = L._e3, o = {};
    L._t.place(0, -3.5, 0); E.settle(); o.far = E.shell();
    const da = o.far.doorAt; L._t.place(da[0] + 1.6, da[1] + 0.4, 0); E.settle(); o.near = E.shell();
    L._t.place(da[0], da[1] - 0.2, 0); E.settle(); o.door = E.shell();
    L._t.place(o.far.inPt[0], o.far.inPt[1], 0); E.settle(); o.in = E.shell();
    o.forced = ['closed', 'half', 'open'].map((s) => { E.door(s); return E.shell().ang; }); E.door(null);
    const W = L._t.W(); let mats = 0, inn = 0; W.scene.traverse((m) => { if (m.isMesh && m.material && m.material.userData) { if (m.material.userData.uIn) inn++; if (m.material.userData.uCutK) mats++; } });
    o.uIn = inn; o.uCut = mats; o.ground = !W.ground.material.userData.uIn;
    return o;
  });
  check('淡出觸發：主角在外面 0、在屋裡 1（屋頂與近側牆）', sh.far.k === 0 && sh.in.k === 1 && sh.in.inside && !sh.far.inside, [sh.far.k, sh.in.k]);
  check('門三態（照主角離門）：遠＝關 0°、近＝半開 50°、門口＝開 100°、屋裡＝開', sh.far.door === 'closed' && sh.near.door === 'half' && sh.door.door === 'open' && sh.in.door === 'open' && sh.in.ang === 100, [sh.far.door, sh.near.door, sh.door.door, sh.in.door]);
  check('門三態（強制，截圖用）：0°／50°／100°', sh.forced.join() === '0,50,100', sh.forced);
  check('室內懶建：遠處沒造、走近才造', !sh.far.inner && sh.in.inner, [sh.far.inner, sh.in.inner]);
  check('淡出只套在 hy_smith、室內燈只照室內零件（地面沒有）', sh.uCut > 0 && sh.uIn > 0 && sh.ground, [sh.uCut, sh.uIn]);
  const leak = await ps.evaluate(() => {
    const L = window.SHL_LOCAL3D, W = L._t.W(), R = window.SHL_STAGE3D.renderer(), T = window.SHL_STAGE3D.T(), w = 265, h = 173, rt = new T.WebGLRenderTarget(w, h);
    const S = W.shell, u = S.inner.userData.inU, shot = () => { R.setRenderTarget(rt); R.render(W.scene, W.cam); const b = new Uint8Array(w * h * 4); R.readRenderTargetPixels(rt, 0, 0, w, h, b); return b; };
    L._t.draw(); const w0 = u.value.w; u.value.w = 0; const a = shot(); u.value.w = 3; const b = shot(); u.value.w = w0; R.setRenderTarget(null); rt.dispose();
    const r = L._x.rectOf(W, W.boxes.hy_smith); let n = 0, out = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = ((h - 1 - y) * w + x) * 4; if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 3) { n++; const sx = x * 3, sy = y * 3; if (sx < r.x - 3 || sx > r.x + r.w + 3 || sy < r.y - 3 || sy > r.y + r.h + 3) out++; } }
    return { n, out };
  });
  check('室內燈留在室內：開關室內燈，變的像素全在鐵鋪的框裡', leak.n > 20 && leak.out === 0, leak);
  const tr = await ps.evaluate(() => { const W = window.SHL_LOCAL3D._t.W(), L = []; W.scene.traverse((m) => { if (m.userData.terrace) L.push(m); }); const m = L[0]; m.geometry.computeBoundingBox(); return { n: L.length, groups: m.geometry.groups.length, top: m.geometry.boundingBox.max.y }; });
  check('階地：高度表 → 一個 mesh（頂面、側面兩組），最高 0.9', tr.n === 1 && tr.groups === 2 && Math.abs(tr.top - 0.9) < 1e-6, tr);
  await ps.context().close();

  // ===== 3. 截圖 =====
  if (process.argv.includes('--shots')) {
    fs.mkdirSync(OUT, { recursive: true });
    const q = await open(url(srv) + '&art=3e&fx=0', false), sv = (n) => q.screenshot({ path: path.join(OUT, n + '.png') });
    const spot = async (hour, x, z) => { await at(q, hour); await q.waitForTimeout(300); await q.evaluate(([x, z]) => window.SHL_LOCAL3D._t.place(x, z, 0), [x, z]); await q.waitForTimeout(200); };
    await spot(10, 0, -3.5); await sv('day_street');
    await spot(22, 4.0, -3.4); await sv('night_lamps');
    await spot(14, -5.6, 3.0); await sv('dense_houses');
    const inPt = await q.evaluate(() => window.SHL_LOCAL3D._e3.shell().inPt);
    await spot(14, inPt[0], inPt[1]); await q.evaluate(() => window.SHL_LOCAL3D._e3.settle()); await sv('smith_inside_roof_faded');
    await spot(22, inPt[0], inPt[1]); await q.evaluate(() => window.SHL_LOCAL3D._e3.settle()); await sv('smith_inside_night');
    await spot(14, 3.4, 3.4);
    const dp = await q.evaluate(() => { const L = window.SHL_LOCAL3D, W = L._t.W(), d = L._e3.shell().doorAt, s = L._x.scr(W, d[0], 0.9, d[1] - 0.55), r = document.querySelector('[data-testid=stage3d]').getBoundingClientRect(); return [r.left + s[0], r.top + s[1]]; });
    const crops = [];
    for (const s of ['closed', 'half', 'open']) {
      await q.evaluate((s) => window.SHL_LOCAL3D._e3.door(s), s); await sv('door_' + s);
      crops.push((await q.screenshot({ clip: { x: Math.round(dp[0] - 70), y: Math.round(dp[1] - 110), width: 140, height: 200 } })).toString('base64'));
    }
    await q.evaluate(() => window.SHL_LOCAL3D._e3.door(null));
    const pg = await browser.newPage({ viewport: { width: 1280, height: 720 } });   // 三態並排放大（每張 140×200 放大 3 倍、最近取樣）
    await pg.setContent('<body style="margin:0;background:#111;color:#eee;font:22px/40px sans-serif;display:flex;justify-content:space-around">' + ['關 0°', '半開 50°', '開 100°'].map((t, i) => '<div style="text-align:center">' + t + '<img style="display:block;width:420px;height:600px;image-rendering:pixelated" src="data:image/png;base64,' + crops[i] + '"></div>').join('') + '</body>');
    await pg.screenshot({ path: path.join(OUT, 'door_states_zoom.png') }); await pg.close();
    await spot(17.5, 0, 3); await q.evaluate(() => window.SHL_LOCAL3D._e3.flat(true)); await sv('flat_rim_mist_post_off');
    await q.evaluate(() => window.SHL_LOCAL3D._e3.flat(false)); await spot(22, 0, 3); await q.evaluate(() => window.SHL_LOCAL3D._e3.flat(true, true)); await sv('flat_light_tiers_post_off');
    await q.evaluate(() => window.SHL_LOCAL3D._e3.flat(false)); await spot(10, 3.2, -3.8); await sv('terrace_test');
    await q.context().close();
  }

  // ===== 4. 量測：三組各走 20 秒 =====
  if (process.argv.includes('--measure')) {
    fs.mkdirSync(OUT, { recursive: true });
    let txt = '※ 量測環境：雲端 headless Chromium（' + (await browser.version()) + '）、軟體算圖 SwiftShader（無顯卡），畫布 796×520、視窗 1280×720、devicePixelRatio 1。只當對照，不代表真顯卡；真顯卡數字：未量到。\n' +
      '※ 每組：灰窯鎮白天，主角沿東西大街來回走 20 秒（區內走動 walkPts，每趟 4 秒；鏡頭跟著、每幀重畫）；畫質固定最高（不自動降級）。draw call／三角形是整幀各 pass 加總（?fps=1 面板）。\n';
    const SETS = [['main 6b3a9a6（art=3）', srv0, '&art=3'], ['stage0 1a6bb4b（art=3e）', srvS, '&art=3e'], ['本分支 HEAD（art=3e）', srv, '&art=3e']];
    for (const [label, s, qq] of SETS) {
      const m = await open(url(s) + qq + '&fps=1', false);
      if (!(await m.evaluate(() => !!window.SHL_FPS))) { await m.addScriptTag({ url: '/js/fps_probe.js' }); }   // main 還沒有面板：補上（進場耗時在 main 這一組量不到：面板是進場之後才裝的）
      await at(m, 10); await m.waitForTimeout(1500);
      const t = await m.evaluate(() => new Promise((res) => {
        const t0 = performance.now(); window.SHL_FPS.reset();
        // 真的走（區內走動那一套 walkPts：主角走、鏡頭跟、每幀重畫），東西大街來回，每趟 4 秒
        const X = window.SHL_LOCAL3D._x, leg = (k) => { if ((performance.now() - t0) / 1000 >= 20) return res(window.SHL_FPS.text()); X.walkPts(k % 2 ? [[9, -3.5], [-9, -3.5]] : [[-9, -3.5], [9, -3.5]], 4, () => leg(k + 1)); };
        window.SHL_LOCAL3D._t.place(-9, -3.5, 0); leg(0);
      }));
      const gg = (re) => (re.exec(t) || [])[1];
      console.log('量測 ' + label + '：平均 ' + gg(/平均 FPS：([\d.]+)/) + '、最低 ' + gg(/最低 FPS：([\d.]+)/) + '、1% low ' + gg(/1% low：([\d.]+)/) + '、draw call ' + gg(/draw call（整幀合計）：(\d+)/) + '、三角形 ' + gg(/三角形（整幀合計）：(\d+)/) + '、進場 ' + gg(/進場景耗時：(\d+)/) + 'ms');
      txt += '\n===== ' + label + '（' + qq + '&fps=1） =====\n' + t + '\n';
      await m.context().close();
    }
    fs.writeFileSync(path.join(OUT, 'measure.txt'), txt);
  }

  check('console 0 error', errs.length === 0, errs.slice(0, 3));
  await browser.close(); srv.close(); srv0.close(); srvS.close();
  const fail = results.filter((r) => !r).length;
  console.log('\n' + (results.length - fail) + '/' + results.length + ' 通過' + (fail ? '，' + fail + ' 個失敗' : ''));
  process.exit(fail ? 1 : 0);
})();
