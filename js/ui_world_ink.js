/* 《山海錄》世界地圖的水墨試作（DEV-MAP-INK）。須在 js/ui_world.js 之後載入；預設關閉，關著時什麼都不載入、不改任何畫面。
 * 開關：地圖右上「水墨（試作）」鈕（存在 localStorage 'shl-wm-ink'），或網址 ?ink=1（只這一次；?ink=0 強制關）。
 * 打開時才動態插入 js/vendor/pixi.min.js（PixiJS v8.6.6，MIT，見 js/vendor/pixi.LICENSE.txt），用它接管「地形底圖」這一層：
 *   ・一張全畫面的四邊形＋自寫著色器：宣紙底（纖維、舊漬）、淡墨暈染的山（左上受光，背光面墨重）、等高的皴線、林的花青淡染與點苔、
 *     水的花青淡染與墨線海岸、平地少量赭石；全部由地形分類格（js/world_data.js）與雜訊算出，不用任何圖檔。
 *   ・河：PixiJS 的 Graphics 畫兩道（淡花青的寬水痕＋細墨線），線寬換算成螢幕像素、不隨縮放變粗。
 *   ・只有灰窯原畫細節；其他大區只鋪紙底與淡淡的海岸、山形（留白）。
 *   ・沒有任何小房子、墳、樹之類的裝飾：底圖上看得到的「東西」一律是介面層（DOM）的可點地點。
 * 地點、標籤、路、按鈕、資訊卡都還在 js/ui_world.js 的介面層，data-testid 不變；這裡只畫底圖。
 * 拉近時顯示什麼（層級規則，試作模式下才生效；倍率＝螢幕像素／原生格，階梯 2–32）：
 *   遠（2–4）：大區名、官道、水（海、湖、河）、城鎮（大城、城、鎮、總壇）；野徑不畫（選了目的地的路線照畫）。
 *   中（6–16）：再出現野徑、聚落、村、關口、渡口、驛站、地標、廟壇、裂口、地城（倍率 8 起）。
 *   近（24–32）：才出現據點、野外、收贓點、動態小點（營地、廢墟等）；採集用的小地點與鎮內點照原本的規則在 32 出現。
 *   底圖細節跟著倍率變密：皴線條數 4→12、背光面的皴擦從 6 起淡入、點苔分三層（格距 1.6／0.6／0.24 原生格）依倍率逐層加入。
 * 退回：沒有 WebGL、PixiJS 載不到或初始化失敗 → 照原本的像素地圖畫，主控台說一聲，按鈕標「無法使用」。 */
'use strict';

(function () {
  const WO = window.SHL_WORLD;
  if (!WO || !WO.data) return;
  const MW = 796, MH = 560, HX = MW / 2, HY = MH / 2, KEY = 'shl-wm-ink', SRC = 'js/vendor/pixi.min.js';
  // 試作模式下「只能看的點」出現的倍率（照點的類型）；沒列的＝近（24）
  const TIER_Z = { 大城: 4, 城: 4, 鎮: 4, 總壇: 4, 聚落: 8, 村: 8, 關口: 8, 渡口: 8, 驛站: 8, 地標: 8, 廟壇: 8, 裂口: 8, 地城: 8 };
  const NEAR_Z = 24, TRAIL_Z = 6;

  let want = false, state = 'off', why = '', APP = null, MESH = null, RIV = null, rivZ = 0, host = null;
  try { want = localStorage.getItem(KEY) === '1'; } catch (e) { /* 私密視窗：預設關 */ }
  const q = /[?&]ink=([01])/.exec(location.search); if (q) want = q[1] === '1';

  function fail(msg, err) {
    state = 'failed'; why = msg;
    if (window.console) console.warn('[水墨試作] ' + msg + '，退回原本的地圖', err || '');
    sync();
  }
  const sync = () => { const M = window.SHL_WMAP; if (M && M.inkSync) M.inkSync(); };
  function hasGL() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } }
  function load() {
    if (state !== 'off') return;
    if (!hasGL()) { fail('這個瀏覽器無法使用 WebGL'); return; }
    state = 'loading';
    const go = () => init().then(() => { state = 'ready'; sync(); }, (e) => fail('PixiJS 初始化失敗', e));
    if (window.PIXI) { go(); return; }
    const s = document.createElement('script'); s.src = SRC; s.async = true;
    s.onload = () => (window.PIXI ? go() : fail('PixiJS 沒有載入'));
    s.onerror = () => fail('載不到 ' + SRC);
    document.head.appendChild(s);
  }

  // ---------- 地形資料 → 三張 398×280 的資料貼圖（只用 RGB，避免 canvas 的 alpha 預乘吃掉資料） ----------
  function blur(a, W, H, r) {
    const t = new Float32Array(a.length), o = new Float32Array(a.length);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0, n = 0; for (let k = -r; k <= r; k++) { const xx = x + k; if (xx >= 0 && xx < W) { s += a[y * W + xx]; n++; } } t[y * W + x] = s / n; }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0, n = 0; for (let k = -r; k <= r; k++) { const yy = y + k; if (yy >= 0 && yy < H) { s += t[yy * W + x]; n++; } } o[y * W + x] = s / n; }
    return o;
  }
  // 山的「高度」：離山腳的格數（兩趟倒角距離），到 5 格封頂
  function height(m, W, H) {
    const d = new Float32Array(m.length);
    for (let i = 0; i < m.length; i++) d[i] = m[i] ? 99 : 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!d[i]) continue; d[i] = Math.min(d[i], (x ? d[i - 1] : 0) + 1, (y ? d[i - W] : 0) + 1); }
    for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) { const i = y * W + x; if (!d[i]) continue; d[i] = Math.min(d[i], (x < W - 1 ? d[i + 1] : 0) + 1, (y < H - 1 ? d[i + W] : 0) + 1); }
    for (let i = 0; i < m.length; i++) d[i] = Math.min(1, d[i] / 5);
    return d;
  }
  function dataTextures() {
    const W = WO.W, H = WO.H, N = W * H, T = WO.grid('terrain'), R = WO.grid('regions'), Z = WO.grid('huiyao'), HY = WO.data.regionNames.indexOf('灰窯原') + 1;
    const pick = (f) => { const a = new Float32Array(N); for (let i = 0; i < N; i++) a[i] = f(i) ? 1 : 0; return a; };
    // 分類：0 水 1 虛空 2 平地 3 林 4 沼 5 荒漠 6 岩山 7 雪 8 熔岩 9 灰燼
    const land = blur(pick((i) => T[i] > 1), W, H, 1);
    const mtn = blur(height(pick((i) => T[i] >= 6 && T[i] <= 8), W, H), W, H, 1);
    const fst = blur(pick((i) => T[i] === 3), W, H, 1);
    const open = blur(blur(pick((i) => R[i] === HY), W, H, 2), W, H, 2);
    const vd = blur(pick((i) => T[i] === 1), W, H, 1);
    const lava = blur(pick((i) => T[i] === 8), W, H, 2);
    // 灰窯原的地形分類幾乎全是「灰燼」，樣子由五個分區決定（同 js/scenes_world.js 的 flav）：1 官道帶 2 野徑藥林 3 窯礦坡 4 腐沼塚地 5 獸徑裂口
    const hill = blur(pick((i) => Z[i] === 3 || Z[i] === 5), W, H, 2), grove = blur(pick((i) => Z[i] === 2), W, H, 2), marsh = blur(pick((i) => Z[i] === 4 || T[i] === 4), W, H, 2);
    const tex = (a, b, c) => {
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      const g = cv.getContext('2d'), img = g.createImageData(W, H), d = img.data;
      for (let i = 0; i < N; i++) { d[i * 4] = a[i] * 255; d[i * 4 + 1] = b[i] * 255; d[i * 4 + 2] = c[i] * 255; d[i * 4 + 3] = 255; }
      g.putImageData(img, 0, 0);
      return window.PIXI.Texture.from(cv);
    };
    return [tex(land, mtn, fst), tex(open, vd, lava), tex(hill, grove, marsh)];
  }

  const VS = `#version 300 es
in vec2 aPosition;
out vec2 vPix;
uniform mat3 uProjectionMatrix;
uniform mat3 uWorldTransformMatrix;
uniform mat3 uTransformMatrix;
void main() {
  mat3 mvp = uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix;
  gl_Position = vec4((mvp * vec3(aPosition, 1.0)).xy, 0.0, 1.0);
  vPix = aPosition;
}`;
  const FS = `#version 300 es
precision highp float;
in vec2 vPix;
out vec4 finalColor;
uniform sampler2D uData;
uniform sampler2D uData2;
uniform sampler2D uData3;
uniform vec4 uView;
uniform vec2 uHalf;
const vec2 TSZ = vec2(398.0, 280.0);
const vec3 INK = vec3(0.10, 0.09, 0.085);
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), u.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), u.x), u.y); }
float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * vn(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; } return s / 0.9375; }
// 山的密度：地形分類的岩山（離山腳的距離）＋灰窯原窯礦坡、獸徑裂口兩區用雜訊長出來的丘
float mden(vec2 p) {
  vec2 uv = p / TSZ;
  return max(texture(uData, uv).g, texture(uData3, uv).r * smoothstep(0.38, 0.68, vn(p * 0.16 + 11.0) * 0.7 + vn(p * 0.45) * 0.3));
}
// 山形：格距 cs（原生格）一層，每格依山的密度放一座峰；同一層後排先畫、前排蓋上去（留白分開前後山）
// 回傳 (墨量, 輪廓線, 背光)；px＝一個螢幕像素等於幾個原生格
vec3 peaks(vec2 w, float cs, float seed, float px) {
  vec2 ci = floor(w / cs); float fill = 0.0, line = 0.0, dk = 0.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 cc = ci + vec2(float(i), float(j));
    float dn = mden((cc + 0.5) * cs);
    if (h21(cc + seed) > dn * 1.2) continue;
    vec2 c = (cc + vec2(0.25 + 0.5 * h21(cc + 1.3 + seed), 0.7 + 0.3 * h21(cc + 2.1 + seed))) * cs;
    float wp = cs * (0.8 + 0.6 * h21(cc + 5.0 + seed)), hp = cs * (0.5 + 0.6 * h21(cc + 6.0 + seed)) * (0.7 + 0.6 * dn);
    vec2 q = w - c; float sx = q.x / wp;
    if (abs(sx) >= 1.0 || q.y > 0.0) continue;
    float top = -hp * pow(1.0 - abs(sx), 1.3) * (0.9 + 0.2 * vn(vec2(q.x / cs * 5.0, seed)));
    float slope = hp / wp * 1.3, dd = (q.y - top) / sqrt(1.0 + slope * slope);
    float ln = (1.0 - smoothstep(px * 0.5, px * 1.5, abs(dd))) * smoothstep(0.0, -0.35 * hp, q.y) * (0.55 + 0.45 * smoothstep(0.2, 0.5, vn(vec2(q.x / cs * 9.0, seed + 3.0))));
    if (q.y < top) { line = max(line, ln); continue; }
    float t = clamp(q.y / top, 0.0, 1.0), side = sx > 0.0 ? 1.0 : 0.3, a = smoothstep(0.0, -0.3 * hp, q.y);
    fill = mix(fill, (0.08 + 0.5 * t * t) * side + 0.06, a);
    dk = mix(dk, sx > 0.0 ? t : 0.0, a);
    line = mix(line, ln, a);
  }
  return vec3(fill, line, dk);
}
// 點苔：格距 cs（原生格）一層；格內一點，有沒有點由密度 dens 決定
float moss(vec2 w, float cs, float dens, float seed) {
  vec2 g = w / cs, ci = floor(g), fr = fract(g);
  vec2 c = vec2(h21(ci + 3.1 + seed), h21(ci + 7.7 + seed)) * 0.6 + 0.2;
  float r = 0.15 + 0.17 * h21(ci + 11.0 + seed), dd = length((fr - c) * vec2(1.0, 1.35));
  return (1.0 - smoothstep(r - 0.08, r + 0.02, dd)) * step(h21(ci + seed * 1.7), dens);
}
void main() {
  float z = uView.z;
  vec2 w = uView.xy + (vPix - uHalf) / z;
  vec2 o = (vec2(fbm(w * 0.45), fbm(w * 0.45 + vec2(5.2, 1.3))) - 0.5) * 1.4;   // 墨暈的邊：所有取樣都扭一點
  vec2 uv = (w + o) / TSZ;
  vec4 d = texture(uData, uv), e = texture(uData2, uv), k = texture(uData3, uv);
  float land = d.r, fst = d.b, open = e.r, vd = e.g, lava = e.b, grove = k.g, marsh = k.b;
  float det = smoothstep(0.08, 0.6, open), faint = mix(0.3, 1.0, det);
  // 宣紙：纖維、舊漬（以「原生座標×倍率」為準，平移時跟著紙走）
  vec2 pp = w * z;
  float grain = vn(pp * 0.35) * 0.5 + vn(pp * 1.3) * 0.3 + vn(vec2(pp.x * 0.07, pp.y * 2.2)) * 0.2;
  vec3 col = vec3(0.93, 0.90, 0.83) - (grain - 0.5) * 0.04;
  col -= vec3(0.02, 0.03, 0.05) * smoothstep(0.5, 0.8, fbm(w * 0.06));
  // 水：花青淡染；虛空：更淡的灰（留白）
  float wet = (1.0 - land) * (1.0 - vd);
  col = mix(col, vec3(0.56, 0.66, 0.69), wet * (0.5 + 0.5 * fbm(w * 0.3)) * 0.45 * faint);
  col = mix(col, vec3(0.84, 0.83, 0.80), vd * 0.45);
  // 海岸：一條會斷的墨線＋岸邊一圈淡暈
  float fc = fwidth(land) + 1e-4;
  float coast = 1.0 - smoothstep(fc * 0.7, fc * 1.9 + 0.003, abs(land - 0.5));
  col = mix(col, INK, coast * 0.7 * faint * smoothstep(0.2, 0.5, vn(w * 2.5)));
  col = mix(col, vec3(0.50, 0.58, 0.60), smoothstep(0.5, 0.15, land) * smoothstep(0.0, 0.3, land) * 0.25 * det);
  // 平地：大片留白，少量赭石淡染；熔岩一帶偏朱
  col = mix(col, vec3(0.74, 0.58, 0.40), land * smoothstep(0.55, 0.85, fbm(w * 0.12 + 4.0)) * 0.14 * det);
  col = mix(col, vec3(0.66, 0.30, 0.20), lava * (0.6 + 0.4 * fbm(w * 0.7)) * 0.32 * det);
  // 沼：花青淡染＋橫向短筆（水草）
  float mk = marsh * (0.45 + 0.55 * smoothstep(0.3, 0.65, fbm(w * 0.4 + 2.0)));
  col = mix(col, vec3(0.50, 0.60, 0.61), mk * 0.42 * det);
  float reed = smoothstep(0.7, 0.8, vn(vec2(pp.x * 0.045, pp.y * 0.55))) * smoothstep(3.0, 8.0, z);
  col = mix(col, vec3(0.20, 0.27, 0.28), reed * smoothstep(0.35, 0.7, mk) * 0.6 * det);
  // 林：花青＋墨的淡染，點苔三層（格距固定在原生格，倍率越高加入越細的一層 → 越近越密）
  float f = max(fst, grove * smoothstep(0.2, 0.5, fbm(w * 0.32 + 7.0))) + (fbm(w * 1.1 + 3.0) - 0.5) * 0.3 + mk * 0.2;
  col = mix(col, vec3(0.38, 0.49, 0.45), smoothstep(0.2, 0.75, f) * 0.34 * faint);
  // 每層只在點的大小約 3–24 個螢幕像素時出現：拉近時粗的一層退掉、細的一層補上
  float dens = smoothstep(0.25, 0.75, f) * 0.9, band;
  float dots = 0.0;
  band = smoothstep(2.0, 5.0, 1.6 * z) * (1.0 - smoothstep(22.0, 40.0, 1.6 * z)); if (band > 0.0) dots = moss(w, 1.6, dens, 0.0) * band;
  band = smoothstep(3.0, 6.0, 0.6 * z) * (1.0 - smoothstep(22.0, 40.0, 0.6 * z)); if (band > 0.0) dots = max(dots, moss(w, 0.6, dens, 17.0) * band);
  band = smoothstep(3.0, 6.0, 0.24 * z); if (band > 0.0) dots = max(dots, moss(w, 0.24, dens * 0.85, 31.0) * band);
  col = mix(col, vec3(0.12, 0.15, 0.14), dots * 0.8 * det);
  // 山：先一層淡墨暈染（窯礦坡帶赭石），再畫山形三層（格距 4／1.6／0.6，越近加入越小的峰）
  float px = 1.0 / z, md = mden(w + o);
  float wash = smoothstep(0.1, 0.8, md) * (0.6 + 0.4 * fbm(w * 0.5));
  col = mix(col, vec3(0.62, 0.45, 0.32), k.r * wash * 0.28 * det);
  col = mix(col, INK, wash * 0.10 * faint);
  vec3 P1 = peaks(w + o * 0.3, 4.0, 0.0, px);
  vec3 P2 = 1.6 * z > 9.0 ? peaks(w + o * 0.3, 1.6, 7.0, px) * smoothstep(9.0, 18.0, 1.6 * z) : vec3(0.0);   // 倍率不到就不算（省 GPU）
  vec3 P3 = 0.6 * z > 9.0 ? peaks(w + o * 0.3, 0.6, 13.0, px) * smoothstep(9.0, 18.0, 0.6 * z) : vec3(0.0);
  float pf = max(P1.x, max(P2.x * 0.85, P3.x * 0.7)), pl = max(P1.y, max(P2.y * 0.85, P3.y * 0.7)), pd = max(P1.z, max(P2.z, P3.z));
  col = mix(col, INK, pf * 0.62 * faint);
  col = mix(col, INK, pl * 0.85 * faint);
  // 皴擦：背光面的斜向短筆，以螢幕像素為準（拉近後同一座山上筆數變多）
  float hv = vn(vec2((pp.x + pp.y) * 0.05, (pp.y - pp.x) * 0.5));
  col = mix(col, INK, smoothstep(0.62, 0.78, hv) * pd * smoothstep(5.0, 14.0, z) * 0.5 * det);
  // 畫面四周微暗（卷軸感）
  vec2 vq = (vPix - uHalf) / uHalf;
  col *= 1.0 - 0.07 * smoothstep(0.55, 1.15, length(vq));
  finalColor = vec4(col, 1.0);
}`;

  async function init() {
    const P = window.PIXI;
    APP = new P.Application();
    await APP.init({ width: MW, height: MH, resolution: Math.min(2, window.devicePixelRatio || 1), autoDensity: true, antialias: true, preference: 'webgl', autoStart: false, sharedTicker: false, background: '#ece5d4' });
    const T = dataTextures();
    const geometry = new P.Geometry({ attributes: { aPosition: [0, 0, MW, 0, MW, MH, 0, MH] }, indexBuffer: [0, 1, 2, 0, 2, 3] });
    const shader = P.Shader.from({ gl: { vertex: VS, fragment: FS }, resources: { inkU: { uView: { value: [199, 140, 2, 0], type: 'vec4<f32>' }, uHalf: { value: [HX, HY], type: 'vec2<f32>' } }, uData: T[0].source, uData2: T[1].source, uData3: T[2].source } });
    MESH = new P.Mesh({ geometry, shader });
    RIV = new P.Graphics();
    APP.stage.addChild(MESH, RIV);
    const cv = APP.canvas; cv.className = 'wm-ink'; cv.setAttribute('data-testid', 'wm-ink');
    // 著色器編不過時 PixiJS 只記錯、照樣畫背景色：讀回中央一點，跟背景色一樣就當失敗
    APP.render();
    const gl = APP.renderer.gl, px = new Uint8Array(4);
    if (!gl || gl.isContextLost()) throw new Error('WebGL context lost');
    gl.readPixels(gl.drawingBufferWidth >> 1, gl.drawingBufferHeight >> 1, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    if (px[0] === 0xec && px[1] === 0xe5 && px[2] === 0xd4) throw new Error('水墨著色器沒有畫出來');
  }

  // 河：Chaikin 平滑後兩道筆（寬的淡花青水痕＋細墨線），線寬以螢幕像素計；倍率變了才重畫
  function chaikin(p) { for (let k = 0; k < 3; k++) { const o = [p[0]]; for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1]; o.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } o.push(p[p.length - 1]); p = o; } return p; }
  const RIVERS = WO.data.rivers.map((r) => { const p = []; for (let i = 0; i < r.p.length; i += 2) p.push([r.p[i] + 0.5, r.p[i + 1] + 0.5]); return { main: r.name === '黑水', p: chaikin(p) }; });
  function rivers(z) {
    RIV.clear();
    const draw = (p) => { RIV.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) RIV.lineTo(p[i][0], p[i][1]); };
    RIVERS.forEach((r) => {
      const w = (r.main ? 1.1 : 0.7) * Math.min(1, z / 12) * Math.max(3, z * 0.35);
      draw(r.p); RIV.stroke({ width: w * 2.2 / z, color: 0x8fa3a6, alpha: 0.45, cap: 'round', join: 'round' });
      draw(r.p); RIV.stroke({ width: Math.max(0.8, w * 0.35) / z, color: 0x2a3236, alpha: 0.85, cap: 'round', join: 'round' });
    });
    rivZ = z;
  }

  // ---------- 對 js/ui_world.js 的接口 ----------
  window.SHL_WMAP_INK = {
    on: () => want && state === 'ready',              // 目前畫水墨（ui_world 依這個切換瓦片與層級規則）
    wanted: () => want,
    status: () => (want ? state : 'off'),              // off／loading／ready／failed
    why: () => why,
    toggle() { want = !want; try { localStorage.setItem(KEY, want ? '1' : '0'); } catch (e) { /* 存不了就只在這次有效 */ } if (want) load(); },
    ensure() { if (want) load(); },                    // 打開地圖時呼叫：偏好是開的才去載
    tierZ: (type) => (TIER_Z[type] || NEAR_Z),
    TRAIL_Z,
    mount(el) { if (!APP) return; host = el; if (APP.canvas.parentNode !== el) el.insertBefore(APP.canvas, el.firstChild); },
    unmount() { if (APP && APP.canvas.parentNode) APP.canvas.parentNode.removeChild(APP.canvas); host = null; },
    frame(V) {
      if (!APP || !host) return;
      const u = MESH.shader.resources.inkU.uniforms; u.uView[0] = V.cx; u.uView[1] = V.cy; u.uView[2] = V.z;
      if (Math.abs(Math.log(V.z / (rivZ || 1))) > 0.03) rivers(V.z);
      RIV.position.set(HX - V.cx * V.z, HY - V.cy * V.z); RIV.scale.set(V.z);
      APP.render();
    },
  };
})();
