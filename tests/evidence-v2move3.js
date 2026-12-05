/* 《山海錄》v2 大關② 第三輪證據（PR #58；TA ta.md §11.10、light-shadow-spec v1.6）：
 * ・fps：FPS 兩次（HEAD 與 8a4fb66 同環境，量法同 tests/evidence-v2move2.js：站定第 3 幀 renderer.info；?fps=1，主角沿主街 x −9..9 來回走 20 秒）
 * ・tex：第 1 次走路時 textures 變化——包 three 的 EventDispatcher.addEventListener('dispose')（three 每建一張 GPU 貼圖／render target 都掛一次），記名稱、尺寸、呼叫堆疊
 * ・p6：50% 灰牆重量——著色空間（8 位元值÷255 取亮度，不 sRGB→線性）、夜間關點光源；報每時段三面「實測÷表」與 k；
 *        實驗：分別關掉 AO（uLK.z）、地面反光（uBounce）、薄霧（uMist）、輪廓光（uRim）、three 霧、方塊投影，看 k 與三面差怎麼變
 * 用法：node tests/evidence-v2move3.js <8a4fb66 的 worktree> [--only=fps,tex,p6]   → docs/evidence/v2-move3/
 * SwiftShader 無頭、1280×720、?art=3e。 */
'use strict';
const fs = require('fs'), http = require('http'), path = require('path');
const { chromium } = require('playwright');
const HERE = path.resolve(__dirname, '..'), OUT = path.join(HERE, 'docs/evidence/v2-move3');
const OLD = path.resolve(process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : '.'), ONLY = ((process.argv.find((a) => a.startsWith('--only=')) || '').slice(7) || 'fps,tex,p6').split(',');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.json': 'application/json' };
const serve = (root) => new Promise((res) => { const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; fs.readFile(path.join(root, p), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); }); s.listen(0, '127.0.0.1', () => res(s)); });
const noProbe = () => { let v; Object.defineProperty(window, 'SHL_STAGE3D', { configurable: true, get: () => v, set: (x) => { x.probe = () => {}; v = x; } }); };
const Q = '/index.html?seed=7&fresh=1&origin=drifter&art=3e';

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const open = async (srv, q, o) => {
    o = o || {}; const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }); await ctx.addInitScript(noProbe);
    const p = await ctx.newPage(); await p.goto('http://127.0.0.1:' + srv.address().port + Q + (q || '')); await p.waitForSelector('[data-testid=town]'); await p.waitForFunction(() => window.SHL_LOCAL3D.on(), null, { timeout: 30000 });
    await p.evaluate((h) => { const S = window.SHL.state; S.t = Math.floor(S.t / 1440) * 1440 + Math.round(h * 60); window.SHL_TIME._force({ wx: 'clear' }); window.SHL._k.emit(); }, o.h || 10);
    await p.waitForTimeout(1500); return p;
  };
  const sNew = await serve(HERE), sOld = await serve(OLD);
  const info = (p) => p.evaluate(async () => { const R = window.SHL_STAGE3D.renderer(), X = window.SHL_LOCAL3D._x; for (let i = 0; i < 3; i++) { X.redraw(); await new Promise((r) => requestAnimationFrame(r)); } return { calls: R.info.render.calls, tris: R.info.render.triangles, tex: R.info.memory.textures, geo: R.info.memory.geometries, level: window.SHL_STAGE3D.level(), div: window.SHL_STAGE3D.divNow() }; });
  const walk20 = (p) => p.evaluate(() => new Promise((res) => { const t0 = performance.now(); window.SHL_FPS.reset(); const X = window.SHL_LOCAL3D._x, leg = (k) => { if ((performance.now() - t0) / 1000 >= 20) return res(window.SHL_FPS.text()); X.walkPts(k % 2 ? [[9, 0.5], [-9, 0.5]] : [[-9, 0.5], [9, 0.5]], 4, () => leg(k + 1)); }; leg(0); }));

  if (ONLY.includes('fps')) {
    let txt = '大關② 第三輪效能（SwiftShader 無頭 Chromium、1280×720、灰窯鎮白天 10:00；同一台雲端機器、依序量、每組 2 次；量法同 docs/evidence/v2-move2/perf.txt）\n';
    for (const [name, srv] of [['8a4fb66（第二輪 HEAD）', sOld], ['HEAD（第三輪）', sNew]]) for (let run = 1; run <= 2; run++) {
      const p = await open(srv, '&fps=1'), I = await info(p), ft = await walk20(p), I2 = await p.evaluate(() => window.SHL_STAGE3D.renderer().info.memory.textures), g = (re) => (ft.match(re) || [])[1];
      txt += '\n[' + name + '] 第 ' + run + ' 次：draw calls ' + I.calls + '、triangles ' + I.tris + '、textures ' + I.tex + '（走完 ' + I2 + '）、geometries ' + I.geo + '；FPS 平均 ' + g(/平均 FPS：([\d.]+)/) + '、最低 ' + g(/最低 FPS：([\d.]+)/) + '、1% low ' + g(/1% low：([\d.]+)/) + '；走路中 draw call 最多 ' + g(/draw call（整幀合計）：\d+（最多 (\d+)）/) + '；畫質降級 level ' + I.level + '（DIV ' + I.div + '）\n';
      console.log(name, run, I, g(/平均 FPS：([\d.]+)/), g(/1% low：([\d.]+)/)); await p.context().close();
    }
    fs.writeFileSync(path.join(OUT, 'perf.txt'), txt); console.log(txt);
  }

  // ===== 第 1 次走路的 textures 變化：是哪幾張（move2 的「textures 變化」＝20 秒走路裡每次 draw 的 |Δtextures| 加總，建立＋釋放都算） =====
  if (ONLY.includes('tex')) {
    let txt = '第 1 次走路 textures 變化（TA §11.10.4 ②：HEAD 6、基準 0）——量法同 perf：白天 10:00、站定第 3 幀後開始記，主角沿主街 x −9..9 來回走 20 秒（同 perf 的路線）；\n' +
      '「textures 變化」照 move2 的定義＝每次 draw() 前後 renderer.info.memory.textures 差的絕對值加總（建立 +1、釋放 −1 都算 1）。\n' +
      '點名法：包 three 的 EventDispatcher.prototype.addEventListener（type＝dispose 且對象是 Texture／WebGLRenderTarget＝第一次上 GPU）與 Texture.prototype.dispose（釋放），記名稱、尺寸、時間、呼叫堆疊（只列 js/ 底下、非 vendor 的幾層）。\n';
    for (const [name, srv] of [['8a4fb66', sOld], ['HEAD', sNew]]) {
      const p = await open(srv, '&fps=1'); await info(p);
      await p.evaluate(() => { Error.stackTraceLimit = 80; const T = window.SHL_LOCAL3D._x.T(), E = T.EventDispatcher.prototype, a0 = E.addEventListener, d0 = T.Texture.prototype.dispose, R = window.SHL_STAGE3D.renderer(), S3 = window.SHL_STAGE3D, LOG = (window.__TX = []); let abs = 0;
        const st = () => (new Error().stack || '').split('\n').filter((l) => /\/js\/(?!vendor)/.test(l)).slice(0, 4).map((l) => l.trim().replace(/^at /, '').replace(/https?:\/\/[^/]+\//, ''));
        const desc = (t) => t.isWebGLRenderTarget ? 'WebGLRenderTarget ' + t.width + '×' + t.height : (t.constructor.name || 'Texture') + ' ' + (t.image ? (t.image.width || '?') + '×' + (t.image.height || '?') + ' ' + (t.image.constructor && t.image.constructor.name) : '') + ' id ' + t.id;
        E.addEventListener = function (type) { if (type === 'dispose' && (this.isTexture || this.isWebGLRenderTarget)) LOG.push({ op: '上 GPU', t: Math.round(performance.now()), d: desc(this), stack: st() }); return a0.apply(this, arguments); };
        T.Texture.prototype.dispose = function () { LOG.push({ op: '釋放', t: Math.round(performance.now()), d: desc(this), stack: st() }); return d0.apply(this, arguments); };
        const dr = S3.draw; S3.draw = function () { const a = R.info.memory.textures, r = dr.apply(this, arguments); abs += Math.abs(R.info.memory.textures - a); return r; }; window.__abs = () => abs; });
      const t0 = await p.evaluate(() => window.SHL_STAGE3D.renderer().info.memory.textures), T0 = await p.evaluate(() => performance.now());
      await walk20(p);
      const r = await p.evaluate(() => ({ tex: window.SHL_STAGE3D.renderer().info.memory.textures, abs: window.__abs(), log: window.__TX }));
      txt += '\n[' + name + '] 走路前 textures ' + t0 + ' → 走完 20 秒 ' + r.tex + '；每次 draw 的 |Δtextures| 加總＝' + r.abs + '；事件 ' + r.log.length + ' 筆：\n';
      r.log.forEach((q, i) => { txt += '  ' + (i + 1) + '. +' + Math.round((q.t - T0) / 100) / 10 + ' s ' + q.op + '：' + q.d + '\n     ' + q.stack.join('\n     ') + '\n'; });
      await p.context().close();
    }
    fs.writeFileSync(path.join(OUT, 'textures_first_walk.txt'), txt); console.log(txt);
  }

  // ===== P6：50% 灰牆重量（著色空間、夜關點光源；k 與地面專屬項的實驗） =====
  if (ONLY.includes('p6')) {
    const p = await open(sNew, '&fx=0');
    const TABLE = { dawn: { N: 0.67, W: 1.04, E: 0.46 }, day: { N: 0.53, W: 0.35, E: 0.84 }, dusk: { N: 0.66, W: 0.29, E: 1.3 }, night: { N: 0.53, W: 0.2, E: 0.49 } };
    const EXP = [['base', '照常'], ['noAO', '關 AO（uLK.z＝0）'], ['noBounce', '關地面反光（uBounce＝0）'], ['noMist', '關貼地薄霧（uMist.a＝0）'], ['noRim', '關輪廓光（uRim＝0）'], ['noFog', '關 three 霧（near/far 推遠）'], ['noShadow', '方塊不投影'], ['noRecv', '地板片不收影（receiveShadow＝false）'], ['noRecvAll', '地板片與方塊都不收影']];
    let txt = 'P6 50% 灰牆重量（light-shadow-spec v1.6「P6 量法（v1.4）」：著色空間、夜間關點光源；過關＝三面差 ≤0.03 且 k∈[0.95,1.20]；照量照報）\n' +
      '做法同 docs/evidence/v2-move2/p6_gray_wall.txt（鎮外空地 (−0.5, 22.5) 3×3×3 的 50% 灰方塊＋同材質水平地板片、各面正交探測鏡頭、不經後製、中心 8×8 平均），只改：\n' +
      '  ①亮度在著色空間算：Y＝0.2126R＋0.7152G＋0.0722B，R、G、B＝8 位元值÷255（不轉線性）；②夜間關點光源：燈光圖（uLK.x、uLK.y＝0）、主角燈 uP0、火塘 uP1、場景 PointLight 全關；\n' +
      '  ③每個時段：牆／地＝面亮度÷地板片亮度；「實測÷表」＝牆／地÷表（掀頂不投影那一欄）；k＝三面「實測÷表」的平均；三面差＝三面「實測÷表」的最大−最小。\n' +
      '  ④實驗：每次只關一項（其餘照常），看 k 與三面差；哪一項關掉後 k 回到 ≈1.00，就是讓地面偏暗的地面專屬項。\n';
    const ph = { dawn: 6, day: 10, dusk: 18, night: 22 }, R3 = (v) => Math.round(v * 1000) / 1000, res = {};
    for (const k of ['dawn', 'day', 'dusk', 'night']) {
      await p.evaluate((h) => { const S = window.SHL.state; S.t = Math.floor(S.t / 1440) * 1440 + h * 60; window.SHL._k.emit(); }, ph[k]); await p.waitForTimeout(400);
      txt += '\n[' + k + '（' + ph[k] + ':00）表 N ' + TABLE[k].N + '／W ' + TABLE[k].W + '／E ' + TABLE[k].E + ']\n';
      for (const [ex, lab] of EXP) {
        const r = await p.evaluate(([ex, night]) => { const L = window.SHL_LOCAL3D, X = L._x, T = X.T(), W = L._t.W(), R = window.SHL_STAGE3D.renderer(), U = X.U();
          const m = X.phong({ color: 0x808080 }), cx = -0.5, cz = 22.5, y0 = X.hAt(W, cx, cz) || 0;
          const box = new T.Mesh(new T.BoxGeometry(3, 3, 3), m); box.position.set(cx, y0 + 1.5, cz); box.castShadow = ex !== 'noShadow'; box.receiveShadow = ex !== 'noRecvAll'; W.scene.add(box);
          const pad = new T.Mesh(new T.BoxGeometry(3, 0.04, 3), m); pad.position.set(cx + 6, y0 + 0.02, cz); pad.receiveShadow = ex !== 'noRecv' && ex !== 'noRecvAll'; W.scene.add(pad);
          window.SHL_STAGE3D.shadowNow(); L._t.draw();
          const pl = []; if (night) { W.scene.traverse((o) => { if (o.isPointLight && o.visible) { pl.push(o); o.visible = false; } }); U.uLK.value.x = 0; U.uLK.value.y = 0; U.uP0.value.w = 0; U.uP1.value.w = 0; }
          const sv = { z: U.uLK.value.z, b: U.uBounce.value.clone(), mi: U.uMist.value.w, rim: U.uRim.value.clone(), fog: [W.scene.fog.near, W.scene.fog.far] };
          if (ex === 'noAO') U.uLK.value.z = 0; if (ex === 'noBounce') U.uBounce.value.setRGB(0, 0, 0); if (ex === 'noMist') U.uMist.value.w = 0; if (ex === 'noRim') U.uRim.value.setRGB(0, 0, 0); if (ex === 'noFog') { W.scene.fog.near = 1e5; W.scene.fog.far = 1e6; }
          const rt = new T.WebGLRenderTarget(64, 64); const read = (pos, look) => { const c = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 50); c.position.set(...pos); c.lookAt(...look); c.updateProjectionMatrix(); c.updateMatrixWorld(); R.setRenderTarget(rt); R.render(W.scene, c); const b = new Uint8Array(256); R.readRenderTargetPixels(rt, 28, 28, 8, 8, b); R.setRenderTarget(null); const s = [0, 0, 0]; for (let i = 0; i < 64; i++) for (let j = 0; j < 3; j++) s[j] += b[i * 4 + j] / 64; const gs = Array.from({ length: 64 }, (_, i) => b[i * 4 + 1]); s.gMin = Math.min(...gs); s.gMax = Math.max(...gs); return s; };
          const Y = (s) => (0.2126 * s[0] + 0.7152 * s[1] + 0.0722 * s[2]) / 255;   // 著色空間（不轉線性）
          const yc = y0 + 1.5, N = read([cx, yc, cz + 10], [cx, yc, cz]), Wf = read([cx + 10, yc, cz], [cx, yc, cz]), E = read([cx - 10, yc, cz], [cx, yc, cz]), G = read([cx + 6, y0 + 10, cz + 0.001], [cx + 6, y0, cz]);
          U.uLK.value.z = sv.z; U.uBounce.value.copy(sv.b); U.uMist.value.w = sv.mi; U.uRim.value.copy(sv.rim); W.scene.fog.near = sv.fog[0]; W.scene.fog.far = sv.fog[1]; pl.forEach((o) => (o.visible = true));
          W.scene.remove(box); W.scene.remove(pad); rt.dispose(); window.SHL_STAGE3D.shadowNow(); L._t.draw();
          return { gRange: [G.gMin, G.gMax], N: Y(N) / Y(G), W: Y(Wf) / Y(G), E: Y(E) / Y(G), raw: { N, W: Wf, E, G }, pl: pl.length, enc: R.outputEncoding, mist: sv.mi };
        }, [ex, k === 'night']);
        const T0 = TABLE[k], q = { N: r.N / T0.N, W: r.W / T0.W, E: r.E / T0.E }, kk = (q.N + q.W + q.E) / 3, spread = Math.max(q.N, q.W, q.E) - Math.min(q.N, q.W, q.E);
        res[k + '_' + ex] = { wall: { N: R3(r.N), W: R3(r.W), E: R3(r.E) }, ratio: { N: R3(q.N), W: R3(q.W), E: R3(q.E) }, k: R3(kk), spread: R3(spread), raw: Object.fromEntries(Object.entries(r.raw).map(([a, b]) => [a, b.map(Math.round)])), pointLightsOff: r.pl, groundG8x8: r.gRange, outputEncoding: r.enc, mistA: R3(r.mist) };
        const z = res[k + '_' + ex];
        txt += '  ' + lab + '：牆／地 N ' + z.wall.N + '、W ' + z.wall.W + '、E ' + z.wall.E + '｜實測÷表 N ' + z.ratio.N + '、W ' + z.ratio.W + '、E ' + z.ratio.E + '｜k ' + z.k + '、三面差 ' + z.spread + '｜地板片 8×8 的 G 值範圍 ' + z.groundG8x8.join('–') + (ex === 'base' ? '｜讀回 RGB ' + JSON.stringify(z.raw) + (k === 'night' ? '｜關掉的 PointLight ' + r.pl + ' 盞' : '') + '｜outputEncoding ' + r.enc + '、uMist.a ' + z.mistA : '') + '\n';
      }
    }
    fs.writeFileSync(path.join(OUT, 'p6_gray_wall.txt'), txt); fs.writeFileSync(path.join(OUT, 'p6_gray_wall.json'), JSON.stringify(res, null, 1)); console.log(txt);
    await p.context().close();
  }
  await browser.close(); [sNew, sOld].forEach((s) => s.close());
})().catch((e) => { console.error(e); process.exit(2); });
