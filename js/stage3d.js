/* 《山海錄》DEV-ART3-a 立體場景的畫布與後製（試作；灰窯鎮、赤石廢礦兩處用，見 js/ui_local3d.js）。
 * ・three.js r147（MIT，js/vendor/three.min.js，授權 js/vendor/three.LICENSE）只在要用時動態載入，不寫進 index.html。
 * ・開關：預設開（製作人 2026-12-01 定案）；選單一項可關（存在 localStorage 'shl-art3'）；網址 ?art=3 這次開、?art=0／1 這次不開。
 * ・算圖：場景先畫進一半解析度的畫布（最近取樣），再放大一倍做後製——像素本體保持銳利。
 *   DEV-ART3-d 量過全解析度：無頭 Chromium（軟體算圖）場景本體 31→78ms，比改前整幀還慢，所以維持半解析度（整數倍放大、像素對齊），貼圖一格＝畫面上 2×2。
 *   後製是一個合併的著色器：移軸景深（上下緣混進模糊的那份）、泛光（亮處抽出來模糊後加回）、暈影、調色（lift／gain／飽和度）。
 * ・退回：沒有 WebGL、three.js 載不到、初始化失敗、太慢 → status 'failed'，呼叫端退回原本的畫面，主控台說一聲。
 * ・自動降級：場景第一次畫好後量幾幀，平均超過 PERF_MS 先關景深、泛光與陰影（level 1），再超過就把場景改畫在三分之一解析度（level 2，DEV-ART3-d），還超過才退回。
 * ・fx=0（或系統要求減少動態）：呼叫端不開動畫迴圈，只畫靜態一幀。 */
'use strict';

(function () {
  const SRC = 'js/vendor/three.min.js', KEY = 'shl-art3', PERF_MS = 45;
  const qs = location.search;
  const FX = !/[?&]fx=0/.test(qs) && !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  // shortcut: 自動化測試（navigator.webdriver）沒指定時照舊不開——八十多套 e2e 驗的是原本的畫面（也是退回時的畫面）；哪天要全套改驗立體場景，拿掉這個條件、各套自己帶 art=。
  let want = !navigator.webdriver;
  try { const v = localStorage.getItem(KEY); if (v) want = v === '1'; } catch (e) { /* 私密視窗：照預設 */ }
  const q = /[?&]art=(\d)/.exec(qs); if (q) want = q[1] === '3';

  let state = 'off', why = '', level = 0, R = null, T = null, W = 0, H = 0, host = null, DIV = 2;
  const subs = [], RT = {}, M = {};
  let PS = null, PC = null, QUAD = null;
  const log = (m, e) => { if (window.console) console.warn('[立體場景] ' + m, e || ''); };
  const tell = () => subs.forEach((f) => { try { f(); } catch (e) { log('通知出錯', e); } });
  function fail(msg, err) { state = 'failed'; why = msg; log(msg + '，退回原本的畫面', err); unmount(); tell(); }
  function hasGL() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } }

  function load() {
    if (state !== 'off' || !want) return;
    if (!hasGL()) { fail('這個瀏覽器無法使用 WebGL'); return; }
    state = 'loading';
    const go = () => { try { init(); state = 'ready'; tell(); } catch (e) { fail('three.js 初始化失敗', e); } };
    if (window.THREE) { setTimeout(go, 0); return; }
    const s = document.createElement('script'); s.src = SRC; s.async = true;
    s.onload = () => (window.THREE ? go() : fail('three.js 沒有載入'));
    s.onerror = () => fail('載不到 ' + SRC);
    document.head.appendChild(s);
  }

  // ---------- 後製的著色器 ----------
  const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const FS_BLUR = 'uniform sampler2D t; uniform vec2 dir; varying vec2 vUv;\n' +
    'void main(){ vec4 c = texture2D(t, vUv) * 0.227027;\n' +
    ' c += texture2D(t, vUv + dir * 1.3846154) * 0.3162162; c += texture2D(t, vUv - dir * 1.3846154) * 0.3162162;\n' +
    ' c += texture2D(t, vUv + dir * 3.2307692) * 0.0702703; c += texture2D(t, vUv - dir * 3.2307692) * 0.0702703; gl_FragColor = c; }';
  const FS_COPY = 'uniform sampler2D t; varying vec2 vUv; void main(){ gl_FragColor = texture2D(t, vUv); }';
  const FS_BRIGHT = 'uniform sampler2D t; uniform float th; varying vec2 vUv;\n' +
    'void main(){ vec3 c = texture2D(t, vUv).rgb; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(th, th + 0.22, l), 1.0); }';
  const FS_FINAL = 'uniform sampler2D tS; uniform sampler2D tB; uniform sampler2D tG; uniform float focus; uniform float band; uniform float dof;\n' +
    'uniform float bloom; uniform float vig; uniform vec3 lift; uniform vec3 gain; uniform float sat; varying vec2 vUv;\n' +
    'void main(){ vec3 c = texture2D(tS, vUv).rgb;\n' +
    ' float d = abs(vUv.y - focus); float k = smoothstep(band, band + 0.2, d) * dof;\n' +
    ' c = mix(c, texture2D(tB, vUv).rgb, k);\n' +
    ' c += texture2D(tG, vUv).rgb * bloom;\n' +
    ' float l = dot(c, vec3(0.299, 0.587, 0.114)); c = mix(vec3(l), c, sat);\n' +
    ' c = c * gain + lift;\n' +
    ' vec2 p = vUv - 0.5; c *= 1.0 - vig * dot(p, p) * 1.8;\n' +
    ' gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0); }';

  // ?art=3e（第 1 段 B1）：後製 7 道收成 4 道——①場景降採樣 ②③景深模糊 H／V ④合成；泛光改從 ②③ 的模糊圖取亮部（不另外抽亮部、不另外模糊兩道）。
  //   泛光門檻抬高、強度壓低，只在燈池外緣暈一點，燈池的光階不被洗掉。只有 fx.four 才走（js/ui_local3d.js 正交鏡頭）
  const FS_FINAL4 = FS_FINAL.replace('c += texture2D(tG, vUv).rgb * bloom;', 'vec3 bq = texture2D(tB, vUv).rgb; c += bq * smoothstep(th, th + 0.22, max(bq.r, max(bq.g, bq.b))) * bloom;').replace('uniform float sat;', 'uniform float sat; uniform float th;');
  function init() {
    T = window.THREE;
    R = new T.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    R.setPixelRatio(1); R.autoClear = true;
    R.shadowMap.enabled = true; R.shadowMap.type = T.BasicShadowMap;   // 一格一格的影子：跟像素畫同一種顆粒，也比較省
    // DEV-ART3-d：影子只在光或擋光的東西變了才重算（呼叫端 shadowNow()；人與路人不投真影、腳下另畫一團淡影），每幀省下整張陰影貼圖
    R.shadowMap.autoUpdate = false;
    // 影子邊緣：照螢幕像素 2×2 錯開取一格，邊上變成一格一格的半調（還是像素顆粒、看起來柔一點；仍只取一次）
    T.ShaderChunk.shadowmap_pars_fragment = T.ShaderChunk.shadowmap_pars_fragment.replace('shadow = texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z );',
      'vec2 shq = mod( floor( gl_FragCoord.xy ), 2.0 ); shadow = texture2DCompare( shadowMap, shadowCoord.xy + ( shq - 0.5 ) * ( 1.5 / shadowMapSize ), shadowCoord.z );');
    const cv = R.domElement; cv.className = 's3d'; cv.setAttribute('data-testid', 'stage3d'); cv.setAttribute('aria-hidden', 'true');
    PS = new T.Scene(); PC = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    QUAD = new T.Mesh(new T.PlaneGeometry(2, 2), null); QUAD.frustumCulled = false; PS.add(QUAD);
    const sm = (fs, u) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false });
    M.blur = sm(FS_BLUR, { t: { value: null }, dir: { value: new T.Vector2() } });
    M.copy = sm(FS_COPY, { t: { value: null } });
    M.bright = sm(FS_BRIGHT, { t: { value: null }, th: { value: 0.7 } });
    M.final4 = sm(FS_FINAL4, { tS: { value: null }, tB: { value: null }, tG: { value: null }, focus: { value: 0.5 }, band: { value: 0.16 }, dof: { value: 1 }, bloom: { value: 0.4 }, vig: { value: 0.35 }, lift: { value: new T.Vector3() }, gain: { value: new T.Vector3(1, 1, 1) }, sat: { value: 1 }, th: { value: 0.8 } });
    M.final = sm(FS_FINAL, { tS: { value: null }, tB: { value: null }, tG: { value: null }, focus: { value: 0.5 }, band: { value: 0.16 }, dof: { value: 1 }, bloom: { value: 0.4 }, vig: { value: 0.35 }, lift: { value: new T.Vector3() }, gain: { value: new T.Vector3(1, 1, 1) }, sat: { value: 1 } });
    // 驅動有問題時 three.js 只記錯：畫一個朱色方塊讀回來，讀不到就當失敗
    size(64, 64);
    M.final.uniforms.tS.value = null;
    const s = new T.Scene(); s.background = new T.Color(0xa8332a); R.setRenderTarget(null); R.render(s, new T.PerspectiveCamera());
    const px = new Uint8Array(4), gl = R.getContext(); gl.readPixels(32, 32, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    if (Math.abs(px[0] - 0xa8) > 10 || Math.abs(px[1] - 0x33) > 10) throw new Error('WebGL 畫不出東西');
  }
  function rt(w, h, nearest) {
    const o = { minFilter: T.LinearFilter, magFilter: nearest ? T.NearestFilter : T.LinearFilter, depthBuffer: !!nearest, generateMipmaps: false };
    return new T.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), o);
  }
  function size(w, h, force) {
    if (w === W && h === H && !force) return;
    W = w; H = h; R.setSize(w, h, false);
    Object.keys(RT).forEach((k) => RT[k].dispose());
    RT.low = rt(Math.round(w / DIV), Math.round(h / DIV), true);   // 場景本體：半解析度（level 2：三分之一）、放大時最近取樣
    RT.a = rt(w >> 2, h >> 2); RT.b = rt(w >> 2, h >> 2);   // 景深用的模糊
    RT.g = rt(w >> 3, h >> 3); RT.g2 = rt(w >> 3, h >> 3);  // 泛光
  }
  function pass(mat, target) { QUAD.material = mat; R.setRenderTarget(target); R.render(PS, PC); }
  function blur(src, tmp, dst) {
    const u = M.blur.uniforms;
    u.t.value = src.texture; u.dir.value.set(1 / src.width, 0); pass(M.blur, tmp);
    u.t.value = tmp.texture; u.dir.value.set(0, 1 / tmp.height); pass(M.blur, dst);
  }
  // 一整幀：場景 → 半解析度 → （景深模糊、泛光）→ 合成到畫布。fx＝{ focus, band, dof, bloom, vig, lift, gain, sat }
  function draw(scene, cam, fx) {
    if (state !== 'ready') return;
    if (fx.four) return draw4(scene, cam, fx);
    R.setRenderTarget(RT.low); R.render(scene, cam);
    const u = M.final.uniforms, on = level === 0;
    if (on) {
      M.copy.uniforms.t.value = RT.low.texture; pass(M.copy, RT.b); blur(RT.b, RT.a, RT.b);
      M.bright.uniforms.t.value = RT.low.texture; M.bright.uniforms.th.value = fx.th || 0.72; pass(M.bright, RT.g); blur(RT.g, RT.g2, RT.g);
    }
    u.tS.value = RT.low.texture; u.tB.value = RT.b.texture; u.tG.value = RT.g.texture;
    u.focus.value = fx.focus; u.band.value = fx.band; u.dof.value = on ? fx.dof : 0; u.bloom.value = on ? fx.bloom : 0; u.vig.value = fx.vig;
    u.lift.value.fromArray(fx.lift); u.gain.value.fromArray(fx.gain); u.sat.value = fx.sat;
    pass(M.final, null);
  }

  // 4 道的那一版（fx.four）。fx.post＝false：整個後製關掉（場景原樣放大，平地補測用）；fx.clear：畫布上沒畫到的 1px 邊用這個色填（霧色）
  function draw4(scene, cam, fx) {
    R.setRenderTarget(RT.low); R.render(scene, cam);
    const on = level === 0 && fx.post !== false, u = M.final4.uniforms;
    const B0 = fx.low ? RT.g : RT.b, B1 = fx.low ? RT.g2 : RT.a;   // v2 前置 2（?art=3e）：景深／泛光的模糊改在 1/8 解析度（原 1/4），三道全螢幕 pass 的填充少 3/4
    if (on) { M.copy.uniforms.t.value = RT.low.texture; pass(M.copy, B0); blur(B0, B1, B0); }
    u.tS.value = RT.low.texture; u.tB.value = B0.texture;
    u.focus.value = fx.focus; u.band.value = fx.band; u.dof.value = on ? fx.dof : 0; u.bloom.value = on ? fx.bloom : 0; u.th.value = fx.th || 0.8;
    const off = fx.post === false; u.vig.value = off ? 0 : fx.vig; u.sat.value = off ? 1 : fx.sat;
    if (off) { u.lift.value.set(0, 0, 0); u.gain.value.set(1, 1, 1); } else { u.lift.value.fromArray(fx.lift); u.gain.value.fromArray(fx.gain); }
    if (fx.clear) R.setClearColor(fx.clear, 1);
    if (fx.low && blitOK()) {   // v2 前置 2（?art=3e）：合成也畫在低解析（場景同大小），再整數倍最近取樣 blit 到畫布——省掉全解析那一道著色（無顯卡機器瓶頸在填充）
      if (!RT.fin || RT.fin.width !== RT.low.width || RT.fin.height !== RT.low.height) { if (RT.fin) RT.fin.dispose(); RT.fin = rt(RT.low.width, RT.low.height, true); RT.fin.depthBuffer = false; }
      pass(M.final4, RT.fin);
      const gl = R.getContext(), n = DIV; R.setRenderTarget(null); R.clear();
      R.state.bindFramebuffer(gl.READ_FRAMEBUFFER, R.properties.get(RT.fin).__webglFramebuffer); R.state.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
      gl.blitFramebuffer(0, 0, RT.fin.width, RT.fin.height, 0, 0, RT.fin.width * n, RT.fin.height * n, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      R.state.bindFramebuffer(gl.READ_FRAMEBUFFER, null); R.setRenderTarget(null);
    } else pass(M.final4, null);
    if (fx.clear) R.setClearColor(0x000000, 1);
    if (fx.after) fx.after(R, cam, RT.low, DIV);   // v2 大關⑤（js/stage3d_e3_hint.js）：後製之後的 overlay（人物 hover 外框；不受光、不吃景深泛光暗角）
  }
  let BLIT = null;
  const blitOK = () => (BLIT === null ? (BLIT = !!(R.capabilities.isWebGL2 && R.getContext().blitFramebuffer)) : BLIT);

  // ---------- 掛上與拿下 ----------
  function mount(el, w, h) {
    if (state !== 'ready') return false;
    size(w, h); host = el;
    const cv = R.domElement; cv.style.width = w + 'px'; cv.style.height = h + 'px';
    if (cv.parentNode !== el) el.insertBefore(cv, el.firstChild);
    return true;
  }
  function unmount() { const cv = R && R.domElement; if (cv && cv.parentNode) cv.parentNode.removeChild(cv); host = null; }

  // ---------- 量一幀與自動降級 ----------
  function sync() { const gl = R.getContext(), px = new Uint8Array(4); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
  function frames(fn, n) { const out = []; for (let i = 0; i < n; i++) { const t = performance.now(); fn(i); sync(); out.push(performance.now() - t); } return out; }
  const avg = (a) => a.reduce((s, v) => s + v, 0) / (a.length || 1);
  let probed = false, last = null;
  // 第一次畫好場景時呼叫：fn(i) 畫一幀；太慢先降級（level 1：關景深、泛光、陰影），再慢就退回
  function probe(fn, shadows) {
    if (probed || state !== 'ready') return; probed = true;
    fn(0); sync();   // 頭一幀要編著色器，不算
    let a = avg(frames(fn, 6)); last = Math.round(a);
    if (a <= PERF_MS) return;
    level = 1; log('算圖偏慢（一幀約 ' + Math.round(a) + 'ms），關掉景深、泛光與陰影');
    if (shadows) shadows(false);
    fn(0); sync();
    a = avg(frames(fn, 6)); last = Math.round(a);
    if (a <= PERF_MS) return;
    level = 2; DIV = 3; size(W, H, true); log('還是偏慢（一幀約 ' + Math.round(a) + 'ms），場景改畫在三分之一解析度');
    fn(0); sync();
    a = avg(frames(fn, 6)); last = Math.round(a);
    if (a > PERF_MS) fail('這台電腦算圖太慢（一幀約 ' + Math.round(a) + 'ms）');
  }
  function bench(fn, n) {
    if (state !== 'ready') return { status: state, why };
    const a = frames(fn, n || 20), gl = R.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
    return { avg: Math.round(avg(a) * 10) / 10, max: Math.round(Math.max.apply(null, a) * 10) / 10, frames: a.length, level, probe: last, size: [W, H], gpu: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : '' };
  }

  // ---------- 貼圖：程式畫的畫布 → 最近取樣、不做 mipmap ----------
  function tex(c, repeat) {
    const t = new T.CanvasTexture(c);
    t.magFilter = T.NearestFilter; t.minFilter = T.NearestFilter; t.generateMipmaps = false;
    if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; }
    return t;
  }

  // 選單裡的一行（js/ui.js 只多呼叫這一行）
  function menuHtml() {
    const tag = state === 'failed' ? '（無法使用：' + why + '）' : '';
    return '<p><button class="btn" data-stage3d="1" data-testid="stage3d-art">立體場景：' + (want ? '開' : '關') + tag + '</button> <span class="dim">灰窯原各地點；其他地方、關掉或這台機器跑不動時照原本的畫面</span></p>';
  }
  function toggle() {
    want = !want; try { localStorage.setItem(KEY, want ? '1' : '0'); } catch (e) { /* 存不了就只在這次有效 */ }
    if (want) load(); else unmount();
    tell();
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-stage3d]'); if (!b) return;
    toggle(); const K = window.SHL && window.SHL._k; if (K) K.emit();
  });

  window.SHL_STAGE3D = {
    wanted: () => want,
    status: () => (want ? state : 'off'),       // off／loading／ready／failed
    ready: () => want && state === 'ready',
    why: () => why,
    level: () => level,
    fx: FX,
    ensure: load,
    toggle, subscribe(f) { subs.push(f); }, fail,
    T: () => T, renderer: () => R, host: () => host,
    mount, unmount, draw, probe, bench, tex, menuHtml,
    shadowNow: () => { if (R) R.shadowMap.needsUpdate = true; },
    // ?art=3e（js/ui_local3d.js 正交鏡頭才呼叫）：場景本體畫在 1/n、最後只畫進整數倍的那一塊（796×520 → 265×173 ×3＝795×519，右、上各空 1px）；n＝0 還原
    divNow: () => DIV,   // v2 大關⑤：描邊寬＝當下 DIV（1 個低解析像素）；只讀，不改切換邏輯
    div: (n) => { if (!R) return; const d = n || (level >= 2 ? 3 : 2); if (d !== DIV) { DIV = d; size(W, H, true); } R.setViewport(0, 0, n ? RT.low.width * n : W, n ? RT.low.height * n : H); },
    _t: { setLevel: (n) => { level = n; const d = n >= 2 ? 3 : 2; if (d !== DIV && R) { DIV = d; size(W, H, true); } } },
  };
})();
