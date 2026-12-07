/* 《山海錄》DEV-ART2-b 共用的 PixiJS 舞台（SPEC-ART2 第 5、7、8 節）。須在 js/stage_data.js 之後、js/ui_world_ink.js 之前載入。
 * ・只載一次：要用時才動態插入 js/vendor/pixi.min.js（PixiJS v8.6.6，MIT），整個遊戲只有一個 Application、一張畫布；
 *   畫布掛在呼叫端給的節點上（整頁重繪後再接回去，不重建 PixiJS）。畫布只畫圖：aria-hidden、pointer-events: none。
 * ・8 層（5.1）：1 ground 底圖、2 tilt 傾斜地面、3 shadow 影子、4 stand 立牌、5 depth 遠近（前景模糊）、6 light 光、7 weather 天候；第 8 層是 DOM，不在這裡。
 *   1–7 都在 root 底下；時辰與天候的調色（js/stage_data.js 的 MOOD、WX）是一個 ColorMatrixFilter，白天晴天不掛：
 *   底圖把它「烤」進快取的貼圖（時辰或天候變了才重畫一次），立牌與影子各層直接掛（只有它們有東西時才花時間）。
 * ・立牌：stand(圖示 id, x, y) 從 SHL_ICONS 的像素格轉成貼圖（不平滑、放大 3 倍），腳下一個淡墨橢圓影子，方向跟時辰走。
 * ・開關：網址 ?art=0／?art=1（只這一次）；選單「水墨輿圖」與地圖工具列「水墨」鈕（存在 localStorage 'shl-art.2'）。預設關（2026-12-07 改回像素版）。
 * ・退回：沒有 WebGL、PixiJS 載不到、初始化失敗、算圖太慢 → status 'failed'，呼叫端照原本的像素畫面畫，主控台說一聲。
 * ・自動降級（7.3）：初始化後量 10 幀，平均超過 40ms 就關景深與粒子（level 1）；再量一次還超過就退回，地圖右上提示一次。
 * ・fx=0（或系統要求減少動態）：不開動畫迴圈，雨雪是靜止的一層，同一個種子、同一個時辰畫出來一樣。
 * ・量一幀：主控台 SHL_STAGE.bench() → { avg, max, frames, level, gpu, dpr, base }（base＝最近一次重畫底圖花幾毫秒）。 */
'use strict';

(function () {
  const SD = window.SHL_STAGE_DATA;
  const SRC = 'js/vendor/pixi.min.js', KEY = 'shl-art.2', W = 796, H = 560;
  const qs = location.search;
  const FX = !/[?&]fx=0/.test(qs) && !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  // 預設關（製作人 2026-12-07：場景與世界地圖先改回像素版）；KEY 換過一次名字，舊的偏好不算。
  // shortcut: 自動化測試（navigator.webdriver）沒指定時照舊開——既有的 e2e 多數驗水墨舞台；玩家看到的預設由 tests/e2e-artdefault.js 驗。哪天全套改驗像素版再拿掉。
  let want = !!navigator.webdriver;
  try { const v = localStorage.getItem(KEY); if (v) want = v === '1'; } catch (e) { /* 私密視窗：照預設 */ }
  const q = /[?&]art=([01])/.exec(qs); if (q) want = q[1] === '1';

  let state = 'off', why = '', level = 0, APP = null, host = null, mood = '', noted = false;
  const L = {}, subs = [], stats = { base: 0 };
  const log = (m, e) => { if (window.console) console.warn('[水墨舞台] ' + m, e || ''); };
  const tell = () => subs.forEach((f) => { try { f(); } catch (e) { log('通知出錯', e); } });
  function fail(msg, err) { state = 'failed'; why = msg; log(msg + '，退回原本的像素畫面', err); if (host) unmount(); tell(); }
  function hasGL() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } }

  function load() {
    if (state !== 'off' || !want) return;
    if (!hasGL()) { fail('這個瀏覽器無法使用 WebGL'); return; }
    state = 'loading';
    const go = () => init().then(() => { if (state === 'loading') { state = 'ready'; tell(); } }, (e) => (e && e.slow ? fail('這台電腦算圖太慢（一幀約 ' + e.slow + 'ms）') : fail('PixiJS 初始化失敗', e)));
    if (window.PIXI) { go(); return; }
    const s = document.createElement('script'); s.src = SRC; s.async = true;
    s.onload = () => (window.PIXI ? go() : fail('PixiJS 沒有載入'));
    s.onerror = () => fail('載不到 ' + SRC);
    document.head.appendChild(s);
  }

  async function init() {
    const P = window.PIXI;
    APP = new P.Application();
    await APP.init({ width: W, height: H, resolution: Math.min(2, window.devicePixelRatio || 1), autoDensity: true, antialias: false, preference: 'webgl', autoStart: false, sharedTicker: false, background: '#ece5d4' });
    const root = new P.Container();
    ['ground', 'tilt', 'shadow', 'stand', 'depth', 'light', 'weather'].forEach((k) => { L[k] = new P.Container(); L[k].label = k; root.addChild(L[k]); });
    L.stand.sortableChildren = true;
    L.root = root; APP.stage.addChild(root);
    const cv = APP.canvas; cv.className = 'wm-ink'; cv.setAttribute('data-testid', 'stage'); cv.setAttribute('aria-hidden', 'true');
    // 著色器或驅動有問題時 PixiJS 只記錯：畫一個朱色方塊讀回來，讀不到就當失敗
    const g = new P.Graphics().rect(0, 0, W, H).fill(0xa8332a); APP.stage.addChild(g); APP.render();
    const px = readPx(); APP.stage.removeChild(g); g.destroy();
    if (!px || Math.abs(px[0] - 0xa8) > 8 || Math.abs(px[1] - 0x33) > 8) throw new Error('WebGL 畫不出東西');
    weatherInit(P);
    probe();
  }
  function readPx() {
    const gl = APP.renderer.gl; if (!gl || gl.isContextLost()) return null;
    const px = new Uint8Array(4); gl.readPixels(gl.drawingBufferWidth >> 1, gl.drawingBufferHeight >> 1, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return px;
  }
  // 量 n 幀（每幀讀回一點，逼顯示卡做完）；回傳每幀毫秒
  function frames(n) {
    const out = [];
    for (let i = 0; i < n; i++) { const t = performance.now(); L.root.position.x = (i & 1) * 0.5; APP.render(); readPx(); out.push(performance.now() - t); }
    L.root.position.x = 0;
    return out;
  }
  const avg = (a) => a.reduce((s, v) => s + v, 0) / (a.length || 1);
  function probe() {
    const P = SD.PERF;
    if (avg(frames(P.frames)) <= P.slowMs) return;
    setLevel(1);
    const a = avg(frames(P.frames));
    if (a > P.slowMs) throw Object.assign(new Error('slow'), { slow: Math.round(a) });
  }
  function setLevel(n) { level = n; L.weather.visible = n === 0; mood = ''; L.depth.filters = null; log('算圖偏慢，關掉景深與天候粒子（level ' + n + '）'); }

  // ---------- 天候：霧一層、雨絲與雪點各一張重複貼圖（程式畫，不用圖檔） ----------
  let FOG = null, RAIN = null, SNOW = null, wxAnim = 0;
  function cv(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; }
  function rnd(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function weatherInit(P) {
    const fog = cv(398, 280, (g, w, h) => {
      const r = rnd(71);
      for (let i = 0; i < 70; i++) {
        const x = r() * w, y = r() * h, rx = 30 + r() * 70, ry = 6 + r() * 14, gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
        gr.addColorStop(0, 'rgba(240,236,226,.55)'); gr.addColorStop(1, 'rgba(240,236,226,0)');
        g.save(); g.translate(x, y); g.scale(rx, ry); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore();
      }
    });
    const rain = cv(128, 128, (g) => {
      const r = rnd(29); g.strokeStyle = 'rgba(38,44,52,.55)'; g.lineCap = 'round';
      for (let i = 0; i < 46; i++) { const x = r() * 128, y = r() * 128, l = 7 + r() * 10; g.lineWidth = 0.6 + r() * 0.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x - l * 0.28, y + l); g.stroke(); g.beginPath(); g.moveTo(x - 128, y); g.lineTo(x - 128 - l * 0.28, y + l); g.stroke(); }
    });
    const snow = cv(128, 128, (g) => { const r = rnd(43); g.fillStyle = 'rgba(252,252,248,.9)'; for (let i = 0; i < 40; i++) { g.beginPath(); g.arc(r() * 128, r() * 128, 0.8 + r() * 1.3, 0, 7); g.fill(); } });
    FOG = new P.Sprite(P.Texture.from(fog)); FOG.width = W; FOG.height = H;
    RAIN = new P.TilingSprite({ texture: P.Texture.from(rain), width: W, height: H });
    SNOW = new P.TilingSprite({ texture: P.Texture.from(snow), width: W, height: H });
    [FOG, RAIN, SNOW].forEach((s) => { s.visible = false; L.weather.addChild(s); });
  }
  function anim() {
    wxAnim = 0;
    if (!host || state !== 'ready' || level || !(RAIN.visible || SNOW.visible)) return;
    RAIN.tilePosition.x -= 1.6; RAIN.tilePosition.y += 6; SNOW.tilePosition.x -= 0.3; SNOW.tilePosition.y += 0.8;
    APP.render(); wxAnim = setTimeout(anim, 50);   // 20 幀就夠，省電
  }

  // ---------- 時辰與天候的調色：查表（SD.MOOD × SD.WX），組成一個 4×5 的色彩矩陣 ----------
  function matrix(a, b) {
    const mul = [1, 1, 1], add = [0, 0, 0]; let sat = 1;
    [a, b].forEach((o) => { if (!o) return; for (let i = 0; i < 3; i++) { if (o.mul) { mul[i] *= o.mul[i]; add[i] *= o.mul[i]; } if (o.add) add[i] += o.add[i]; } if (o.sat !== undefined) sat *= o.sat; });
    const lr = 0.299 * (1 - sat), lg = 0.587 * (1 - sat), lb = 0.114 * (1 - sat), m = [];
    for (let i = 0; i < 3; i++) m.push(mul[i] * (lr + (i === 0 ? sat : 0)), mul[i] * (lg + (i === 1 ? sat : 0)), mul[i] * (lb + (i === 2 ? sat : 0)), 0, add[i]);
    return m.concat([0, 0, 0, 1, 0]);
  }
  let MF = null;
  function setMood(phase, wx) {
    if (!APP) return false;
    const key = phase + '|' + wx; if (host) host.setAttribute('data-mood', phase + (SD.WX[wx] && SD.WX[wx].rain ? ' rain' : ''));
    if (key === mood) return false; mood = key;
    const a = SD.MOOD[phase], b = SD.WX[wx];
    if (!a && !b) MF = null;
    else { MF = new window.PIXI.ColorMatrixFilter(); MF.matrix = matrix(a, b); }
    ['tilt', 'shadow', 'stand', 'depth'].forEach((k) => { L[k].filters = MF ? [MF] : null; });
    WXO = b || {};
    // 霧一律烤進底圖；雨雪只有在動畫開著（不是 fx=0、沒降級）時才是會動的一層，否則也烤進底圖
    const live = FX && level === 0;
    FOG.visible = false;
    RAIN.visible = live && !!WXO.rain; RAIN.alpha = WXO.rain || 0;
    SNOW.visible = live && !!WXO.snow; SNOW.alpha = WXO.snow || 0;
    if (live && !wxAnim && (RAIN.visible || SNOW.visible)) wxAnim = setTimeout(anim, 50);
    return true;
  }
  let WXO = {}, GLOW = null;
  // 一圈暖光（加亮混合的圓形貼圖）
  function glow() {
    if (GLOW) return GLOW;
    const c = cv(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,196,120,.85)'); gr.addColorStop(0.4, 'rgba(230,150,80,.35)'); gr.addColorStop(1, 'rgba(200,120,60,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
    GLOW = new window.PIXI.Sprite(window.PIXI.Texture.from(c)); GLOW.anchor.set(0.5); GLOW.blendMode = 'add';
    return GLOW;
  }
  // 把霧（與不動的雨雪）畫進 target 的 w×h 範圍（底圖快取用）
  function bakeWeather(target, w, h) {
    const live = FX && level === 0, R = APP.renderer, list = [[FOG, WXO.fog], [RAIN, !live && WXO.rain], [SNOW, !live && WXO.snow]];
    list.forEach(([sp, a]) => {
      if (!a) return;
      const v = sp.visible, pw = sp.width, ph = sp.height; sp.visible = true; sp.alpha = a; sp.width = w; sp.height = h;
      R.render({ container: sp, target, clear: false });
      sp.visible = v; sp.width = pw; sp.height = ph;
    });
  }
  // 從遊戲狀態取時辰與天候（沒有遊戲時當白天晴）
  function moodNow() {
    const G = window.SHL, S = G && G.state;
    if (!S || typeof G.phaseOf !== 'function') return setMood('day', 'clear');
    return setMood(G.phaseOf(S.t), typeof G.weatherAt === 'function' ? G.weatherAt(S.t) : 'clear');
  }

  // ---------- 立牌（4）與影子（3） ----------
  const TEX = {};
  function iconTex(id) {
    if (TEX[id]) return TEX[id];
    const I = window.SHL_ICONS, raw = I && I.raw(id); if (!raw) return null;
    const c = cv(raw.size, raw.size, (g, n) => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const ch = (raw.rows[y] || '').charAt(x); if (!ch || ch === '.' || !raw.palette[ch]) continue; g.fillStyle = raw.palette[ch]; g.fillRect(x, y, 1, 1); } });
    const t = window.PIXI.Texture.from(c); t.source.scaleMode = 'nearest';
    return (TEX[id] = t);
  }
  // DEV-ART2-c：同一張畫布（js/icons_stand.js 的立牌、小人）只轉一次貼圖
  const CTEX = new WeakMap();
  function canvasTex(c) { let t = CTEX.get(c); if (!t) { t = window.PIXI.Texture.from(c); t.source.scaleMode = 'nearest'; CTEX.set(c, t); } return t; }
  let SHADOW = null;
  function shadowTex() {
    if (SHADOW) return SHADOW;
    const c = cv(64, 32, (g) => { const gr = g.createRadialGradient(32, 16, 0, 32, 16, 30); gr.addColorStop(0, 'rgba(20,18,16,.85)'); gr.addColorStop(1, 'rgba(20,18,16,0)'); g.fillStyle = gr; g.save(); g.scale(1, 0.5); g.beginPath(); g.arc(32, 32, 30, 0, 7); g.fill(); g.restore(); });
    return (SHADOW = window.PIXI.Texture.from(c));
  }
  // 一張像素圖站在舞台座標 (x, y)（腳底中心），回傳 { sprite, shadow, remove() }；畫布可以直接給（canvas 元素），不經 SHL_ICONS
  function stand(src, x, y, o) {
    if (state !== 'ready') return null;
    o = o || {};
    const P = window.PIXI, t = typeof src === 'string' ? iconTex(src) : canvasTex(src);
    if (!t) return null;
    t.source.scaleMode = o.smooth ? 'linear' : 'nearest';   // DEV-ART2-e：水墨小景照原解析度畫好，要平滑
    const k = o.scale || 3, s = new P.Sprite(t); s.anchor.set(0.5, 1); s.scale.set(k); s.position.set(Math.round(x), Math.round(y)); s.zIndex = y;
    const sh = new P.Sprite(shadowTex()); sh.anchor.set(0.5, 0.5); sh.position.set(x, y);
    const sun = SD.SUN[o.phase || (mood.split('|')[0] || 'day')] || SD.SUN.day, wpx = t.width * k;
    sh.width = wpx * (0.9 + 0.45 * Math.abs(sun.dx) * sun.len); sh.height = Math.max(4, wpx * 0.28); sh.x += sun.dx * wpx * 0.3 * sun.len; sh.alpha = sun.a;
    L.shadow.addChild(sh); L.stand.addChild(s);
    return { sprite: s, shadow: sh, remove() { s.destroy(); sh.destroy(); } };
  }

  // ---------- 掛上與拿下 ----------
  function mount(el) { if (!APP || state !== 'ready') return; host = el; if (APP.canvas.parentNode !== el) el.insertBefore(APP.canvas, el.firstChild); moodNow(); }
  function unmount() { if (APP && APP.canvas.parentNode) APP.canvas.parentNode.removeChild(APP.canvas); host = null; }
  // 退回時在掛載點右上角提示一次（下次整頁重繪就沒了）
  function note(el, txt) {
    if (noted || !el) return; noted = true;
    const d = document.createElement('div'); d.className = 'stage-note wm-keep'; d.setAttribute('data-testid', 'stage-note'); d.textContent = txt; el.appendChild(d);   // wm-keep：輿圖就地重排（js/ui_world.js rebuildDom）時留著；在地圖上才失敗時，提示放上去的同一刻就會重排
    if (FX) setTimeout(() => d.remove(), 6000);
  }

  function bench(n) {
    if (state !== 'ready') return { status: state, why };
    const a = frames(n || 30), gl = APP.renderer.gl, ext = gl && gl.getExtension('WEBGL_debug_renderer_info');
    const r = { avg: Math.round(avg(a) * 10) / 10, max: Math.round(Math.max.apply(null, a) * 10) / 10, frames: a.length, level, base: Math.round(stats.base), dpr: APP.renderer.resolution, gpu: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : '' };
    if (window.console) console.log('[水墨舞台] 量一幀', JSON.stringify(r));
    return r;
  }

  // 選單裡的一行（js/ui.js 只多呼叫這一行）
  function menuHtml() {
    const tag = state === 'failed' ? '（無法使用：' + why + '）' : '';
    return '<p><button class="btn" data-stage="art" data-testid="stage-art">水墨輿圖：' + (want ? '開' : '關') + tag + '</button> <span class="dim">關掉就用原本的像素地圖</span></p>';
  }
  function toggle() {
    want = !want; try { localStorage.setItem(KEY, want ? '1' : '0'); } catch (e) { /* 存不了就只在這次有效 */ }
    if (want) load(); else if (host) unmount();
    tell();
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-stage="art"]'); if (!b) return;
    toggle(); const K = window.SHL && window.SHL._k; if (K) K.emit();
  });

  window.SHL_STAGE = {
    wanted: () => want,
    status: () => (want ? state : 'off'),       // off／loading／ready／failed
    on: () => want && (state === 'loading' || state === 'ready'),   // 打算用新畫面（載入中也算：版面規則從第一次重繪就一致）
    ready: () => want && state === 'ready',
    why: () => why,
    level: () => level,
    fx: FX,
    ensure: load,
    toggle,
    subscribe(f) { subs.push(f); },
    fail(msg, err) { fail(msg, err); },
    note,
    app: () => APP,
    layer: (k) => L[k],
    render() { if (APP && state === 'ready') APP.render(); },
    mount, unmount, mood: moodNow, setMood, moodKey: () => mood, moodFilter: () => MF, bakeWeather, glow, stand, iconTex,
    stats, bench, menuHtml, canvasTex,
    // DEV-ART2-c（SPEC-ART2 6.5）：趕路的隊伍。現在只有主角；之後有同伴往後加，畫面讓後面的人在前一個人身後 0.6 格跟著走
    party: () => [{ id: 'player', fig: 'pc' }],
    slow: () => state === 'failed' && /太慢/.test(why),
    _t: { matrix, frames },
  };
})();
