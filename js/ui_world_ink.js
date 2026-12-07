/* 《山海錄》水墨輿圖（DEV-MAP-INK 試作 → DEV-ART2-b 精修，接在共用舞台 js/stage.js 的第 1 層「底圖」）。須在 js/ui_world.js、js/stage.js 之後載入。
 * 預設關（2026-12-07 改回像素版；自動化測試照舊開，見 js/stage.js）；?art=0、選單「水墨輿圖」或地圖工具列「水墨」鈕關掉時，什麼都不載入，照原本的像素地圖畫。
 * 底圖分兩張，疊在一起：
 *   ・著色器（GPU）：宣紙（纖維、舊漬、紙邊）、水與海岸、遠方山林的淡染、灰窯原各區的地色（官道帶淡赭、藥林花青、窯礦坡赭石、
 *     腐沼墨綠與水光、獸徑枯骨色與枯筆、裂口朱），空地與未開放的大區用淡霧帶過（留白）。
 *   ・筆墨（Canvas 2D）：山脈（有走向與主峰，遠山淡、近山濃，前山把後山擋住、山腳入霧）、河（連續的墨線，拉近變兩岸）、
 *     每一區自己的東西（田埂與炊煙、關隘兩山、藥林的樹、禿嶺礦洞與棧道、古窯墳丘、水光蘆葦、沉淵、古塚、枯骨荒坡、裂口）、
 *     題字「灰窯原」與印、方位、摺痕。全部由程式與固定種子生成，不用任何圖檔，同一個視角每次畫出來一樣。
 *   每一區的東西畫在那一區的點底下：位置一律從 posOf() 取（合併 DEV-ART2-a 後只換那一行），點的圖示與名字底下留一塊乾淨的地。
 * 倍率（螢幕像素／原生格）分三層：遠（2–4）大山川與河；中（6–16）樹群、礦洞、蘆葦、田埂；近（24–32）皴法、一棵棵樹、棧道、骨頭。
 * 效能（SPEC-ART2 7.3）：底圖只在視角停下時畫一次，分段算（每段約 18ms，不卡畫面），畫好存成貼圖；拖曳與縮放途中只移動舊貼圖，
 *   底下墊一張整片大陸的遠景貼圖（露邊時看得到）。
 * DEV-ART2-g：大陸整個放大 3.35 倍（js/ink_geo.js）；資料貼圖改用 js/ink_land.js 的地形格（水墨座標），各區之間的地方不再在這裡撒，
 *   改成整張大陸照地形分塊的筆畫（js/ink_land.js 的 marksIn，畫法在 js/ui_world_ink2.js），畫的時候只取視野內的塊。
 * 地點、名字、路、按鈕、資訊卡都還在 js/ui_world.js 的介面層（DOM），這裡只畫底圖。 */
'use strict';

(function () {
  const WO = window.SHL_WORLD, ST = window.SHL_STAGE, SD = window.SHL_STAGE_DATA, LD = window.SHL_INKLAND;
  if (!WO || !WO.data || !ST || !SD || !LD) return;
  // DEV-ART2-g：底圖整張畫在放大後的水墨大陸上（IW×IH 格）；資料貼圖用 js/ink_land.js 的地形格（GW×GH，每格 GS 個水墨格）
  const MW = 796, MH = 560, HX = MW / 2, HY = MH / 2, TW = LD.GW, TH = LD.GH, GS = LD.GS, IW = LD.IW, IH = LD.IH;
  const TRAIL_Z = 6;   // 水墨時遠看（倍率 6 以下）只畫官道、不畫野徑（js/ui_world.js 的路那一行在用）
  const ZFAR = 0.6;   // DEV-ART2-g：整片大陸的遠景貼圖的倍率（＝看全大陸）

  // ======================= 取點的位置：DEV-ART2-a 的輿圖顯示位置（小地點回傳所屬的區）；地形一律畫在這個位置底下 =======================
  const posOf = (id) => { const S = window.SHL_SITES; if (S && S.posOf) return S.posOf(id); const n = window.SHL_DATA && window.SHL_DATA.NODES[id]; return n ? [n.x, n.y] : null; };
  // DEV-ART2-f：底圖整張畫在水墨座標（js/ink_geo.js）上。地形格（原座標）取樣時反算回去；河、山、題字等原座標的東西經 XY 換過來
  const IG = window.SHL_INKGEO, XY = (x, y) => (IG ? IG.xy(x, y) : [x, y]);
  const patchOf = (id) => (IG ? IG.patch(id) : null);
  // 區裡的小地點（礦坑口）：照它在路網裡相對於區的位置（拉開的倍數照那一帶的折線），跟著區的顯示位置一起挪；大片的地方拉回片裡
  const rawOf = (id) => { const n = window.SHL_DATA && window.SHL_DATA.NODES[id]; return n ? [n.x, n.y] : null; };
  const inAreaAt = (id, aid) => {
    const q = rawOf(id), a = rawOf(aid), p = posOf(aid); if (!q || !a || !p) return null;
    const k = IG ? IG.stretch(a[0], a[1]) : 1, P = patchOf(aid); let o = [p[0] + (q[0] - a[0]) * k, p[1] + (q[1] - a[1]) * k];
    if (P) for (let i = 0; i < 4 && !IG.inPoly(P.poly, o[0], o[1]); i++) o = [(o[0] + P.cx) / 2, (o[1] + P.cy) / 2];
    return o;
  };

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function rnd(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }

  // ======================= 地形資料 → 七張 GW×GH 的資料貼圖（只用 RGB；DEV-ART2-g：水墨座標、每格 GS 個水墨格） =======================
  function blur(a, r) {
    const t = new Float32Array(a.length), o = new Float32Array(a.length);
    for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) { let s = 0, n = 0; for (let k = -r; k <= r; k++) { const xx = x + k; if (xx >= 0 && xx < TW) { s += a[y * TW + xx]; n++; } } t[y * TW + x] = s / n; }
    for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) { let s = 0, n = 0; for (let k = -r; k <= r; k++) { const yy = y + k; if (yy >= 0 && yy < TH) { s += t[yy * TW + x]; n++; } } o[y * TW + x] = s / n; }
    return o;
  }
  const N = TW * TH;
  let OPEN = null, MASK = null;
  const gi = (x, y) => clamp(Math.floor(y / GS), 0, TH - 1) * TW + clamp(Math.floor(x / GS), 0, TW - 1);   // 水墨格 → 資料格
  // 某一格底下是哪一種地（各區地色裡最濃的那一種）：測試與對照表用
  function groundAt(x, y) { if (!MASK) return null; const i = gi(x, y); let b = null, v = 0.05; Object.keys(MASK).forEach((k) => { if (MASK[k][i] > v) { v = MASK[k][i]; b = k; } }); return b; }
  const openAt = (x, y) => (OPEN ? OPEN[gi(x, y)] : 1);
  // 某一種筆法的區：以點為中心的一塊（邊緣淡出），大片的地方照它的範圍；外面再淡淡帶一圈同類的地色（底圖跟著點走）
  const HALO = { field: 0.2, ochre: 0.34, grove: 0.28, marsh: 0.32, bone: 0.34 };
  function areaMask(kinds, halo) {
    const a = new Float32Array(N);
    Object.keys(SD.AREA).forEach((id) => {
      const A = SD.AREA[id], p = posOf(id); if (!p || kinds.indexOf(A.k) < 0) return;
      const P = patchOf(id), r = A.r * 1.15, R2 = (P ? Math.max(P.box[2] - P.box[0], P.box[3] - P.box[1]) / 2 : r) * 2.4, far = A.far ? 0.55 : 1;
      for (let y = Math.floor((p[1] - R2 - 1) / GS); y <= (p[1] + R2 + 1) / GS; y++) for (let x = Math.floor((p[0] - R2 - 1) / GS); x <= (p[0] + R2 + 1) / GS; x++) {
        if (x < 0 || y < 0 || x >= TW || y >= TH) continue;
        const cx = (x + 0.5) * GS, cy = (y + 0.5) * GS, d = P ? IG.polyDist(P.poly, cx, cy) : Math.hypot(cx - p[0], cy - p[1]) - r;   // 到範圍邊的距離（裡面為負）
        const core = P ? clamp((1.2 - d) / 2.4, 0, 1) : clamp(-d / (r * 0.5), 0, 1), hl = halo ? clamp(1 - Math.max(0, d) / (R2 * 0.6), 0, 1) * halo : 0;
        const v = Math.max(core, hl) * far; if (v > a[y * TW + x]) a[y * TW + x] = v;
      }
    });
    return blur(a, 1);
  }
  function dataTextures() {
    const G = LD.build(), C = G.cls, pick = (f) => { const a = new Float32Array(N); for (let i = 0; i < N; i++) a[i] = f(i) ? 1 : 0; return a; };
    const land = blur(pick((i) => C[i] > 1), 1), forest = blur(pick((i) => C[i] === 3), 1), vd = blur(pick((i) => C[i] === 1), 1), lava = blur(pick((i) => C[i] === 8), 1);
    const rockH = new Float32Array(N); for (let i = 0; i < N; i++) rockH[i] = C[i] === 6 ? clamp(G.dep[i] / 7, 0.15, 1) : 0;
    const mtn = blur(rockH, 1), swamp = blur(pick((i) => C[i] === 4), 1), desert = blur(pick((i) => C[i] === 5), 1), snow = blur(pick((i) => C[i] === 7), 1), ash = blur(pick((i) => C[i] === 9), 1);
    const setl = new Float32Array(N); for (let i = 0; i < N; i++) setl[i] = C[i] === 2 ? clamp(1 - G.set[i] * GS / 26, 0, 1) : 0;
    const OR = WO.openRegions ? WO.openRegions() : [];
    OPEN = blur(blur(pick((i) => OR.indexOf(G.reg[i]) >= 0), 2), 2);
    // 各大區的地色（js/ink_land.js 的 STYLE.tint），邊界糊開
    const tr = new Float32Array(N), tg = new Float32Array(N), tb = new Float32Array(N);
    for (let i = 0; i < N; i++) { const s = LD.STYLE[LD.regName(G.reg[i])] || LD.STYLE.大荒, t = s.tint; tr[i] = t[0]; tg[i] = t[1]; tb[i] = t[2]; }
    const tint = [blur(tr, 4), blur(tg, 4), blur(tb, 4)];
    const ochre = areaMask(['mine', 'kiln', 'pass', 'mound', 'gate'], HALO.ochre);
    const grove = areaMask(['grove', 'heath', 'snag'], HALO.grove);
    const marsh0 = areaMask(['marsh', 'abyss', 'ferry'], HALO.marsh), marsh = new Float32Array(N);
    for (let i = 0; i < N; i++) marsh[i] = Math.max(marsh0[i], swamp[i] * 0.6);
    const bone = areaMask(['bone', 'tomb'], HALO.bone), rift = areaMask(['rift'], 0), field = areaMask(['field'], HALO.field);
    MASK = { field, ochre, grove, marsh, bone, rift };
    // 底圖跟著點走：每一處自己的範圍裡，別種地色退掉（例如鎮西的村子原本落在瘴澤的沼色上）
    const KM = { field: 'field', pass: 'ochre', gate: 'ochre', mine: 'ochre', kiln: 'ochre', mound: 'ochre', heath: 'grove', snag: 'grove', grove: 'grove', marsh: 'marsh', abyss: 'marsh', ferry: 'marsh', bone: 'bone', tomb: 'bone', rift: 'rift' };
    Object.keys(SD.AREA).forEach((id) => {
      const A = SD.AREA[id], p = posOf(id), own = KM[A.k], P = patchOf(id); if (!p) return;
      const R = P ? Math.max(P.box[2] - P.box[0], P.box[3] - P.box[1]) / 2 + 2 : A.r;
      for (let y = Math.floor((p[1] - R - 3) / GS); y <= (p[1] + R + 3) / GS; y++) for (let x = Math.floor((p[0] - R - 3) / GS); x <= (p[0] + R + 3) / GS; x++) {
        if (x < 0 || y < 0 || x >= TW || y >= TH) continue;
        const cx = (x + 0.5) * GS, cy = (y + 0.5) * GS, v = P ? clamp((1.5 - IG.polyDist(P.poly, cx, cy)) / 3, 0, 1) : clamp((A.r - Math.hypot(cx - p[0], cy - p[1])) / (A.r * 0.5), 0, 1), i = y * TW + x;
        Object.keys(MASK).forEach((k) => { if (k !== own && k !== 'rift') MASK[k][i] *= 1 - 0.85 * v; });
      }
    });
    const tex = (a, b, c) => {
      const cv = document.createElement('canvas'); cv.width = TW; cv.height = TH;
      const g = cv.getContext('2d'), img = g.createImageData(TW, TH), d = img.data;
      for (let i = 0; i < N; i++) { d[i * 4] = a[i] * 255; d[i * 4 + 1] = b[i] * 255; d[i * 4 + 2] = c[i] * 255; d[i * 4 + 3] = 255; }
      g.putImageData(img, 0, 0);
      return window.PIXI.Texture.from(cv);
    };
    const FX = LD.fields ? LD.fields() : null, z0 = new Float32Array(N), dgB = FX ? blur(FX.dg, 2) : z0;   // DEV-ART2-h：險惡度、紅霧、塚地
    return [tex(land, mtn, forest), tex(OPEN, vd, lava), tex(ochre, grove, marsh), tex(bone, rift, field), tex(swamp, desert, snow), tex(ash, setl, setl), tex(tint[0], tint[1], tint[2]), tex(dgB, FX ? blur(FX.red, 2) : z0, FX ? blur(FX.tomb, 2) : z0)];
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
uniform sampler2D uData4;
uniform sampler2D uData5;
uniform sampler2D uData6;
uniform sampler2D uData7;
uniform sampler2D uData8;
uniform vec4 uView;
uniform vec2 uHalf;
uniform vec2 uTsz;
uniform vec3 uSt0;
uniform vec3 uSt1;
uniform vec3 uSt2;
const vec3 INK = vec3(0.10, 0.09, 0.085);
const vec3 PAPER = vec3(0.925, 0.898, 0.831);
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), u.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), u.x), u.y); }
float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 3; i++) { s += a * vn(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; } return s / 0.875; }
float stain(vec2 w, vec3 s, float k) { float d = length(w - s.xy) / s.z + (fbm(w * 0.1 + k) - 0.5) * 0.35;
  return smoothstep(0.86, 0.97, d) * (1.0 - smoothstep(0.97, 1.04, d)) * 0.16 + (1.0 - smoothstep(0.2, 1.0, d)) * 0.035; }
void main() {
  float z = uView.z;
  vec2 w = uView.xy + (vPix - uHalf) / z;
  vec2 o = (vec2(fbm(w * 0.15), fbm(w * 0.15 + vec2(5.2, 1.3))) - 0.5) * 3.0;   // 墨暈的邊：取樣都扭一點（水墨格）
  vec2 uv = (w + o) / uTsz;
  vec4 d = texture(uData, uv), e = texture(uData2, uv), k = texture(uData3, uv), m = texture(uData4, uv), q = texture(uData5, uv), r = texture(uData6, uv), tn = texture(uData7, uv), hz = texture(uData8, uv);
  float land = d.r, mtn = d.g, fst = d.b, open = e.r, vd = e.g, lava = e.b, ochre = k.r, grove = k.g, marsh = k.b, bone = m.r, rift = m.g, field = m.b;
  float swamp = q.r, desert = q.g, snow = q.b, ash = r.r, setl = r.g;
  float det = smoothstep(0.08, 0.6, open), faint = mix(0.78, 1.0, det);
  vec2 pp = w * z;
  // 宣紙：纖維、泛黃、舊漬
  float grain = vn(pp * 0.35) * 0.5 + vn(pp * 1.3) * 0.3 + vn(vec2(pp.x * 0.07, pp.y * 2.2)) * 0.2;
  vec3 col = PAPER - (grain - 0.5) * 0.045;
  col -= vec3(0.02, 0.03, 0.05) * smoothstep(0.5, 0.85, fbm(w * 0.017));
  col = mix(col, vec3(0.70, 0.58, 0.40), stain(w, uSt0, 1.0) + stain(w, uSt1, 2.0) + stain(w, uSt2, 3.0));
  // 各大區的地色（淡淡一層：並排看兩個大區分得出來）
  col = mix(col, tn.rgb, land * 0.26 * (0.55 + 0.45 * fbm(w * 0.02 + 4.0)));
  float plainy = land * (1.0 - clamp(mtn * 2.0 + fst + swamp + desert + snow + ash + lava, 0.0, 1.0));
  col = mix(col, vec3(0.74, 0.70, 0.52), plainy * smoothstep(0.45, 0.8, fbm(w * 0.035 + 2.0)) * 0.16);   // 平野的地色起伏：一塊赭、一塊淡綠
  col = mix(col, vec3(0.60, 0.66, 0.50), plainy * smoothstep(0.5, 0.85, fbm(w * 0.03 + 9.0)) * 0.12);
  // 水：花青淡染＋橫向水光；虛空：留白加冷灰
  float wet = (1.0 - land) * (1.0 - vd);
  col = mix(col, vec3(0.58, 0.67, 0.70), wet * (0.45 + 0.55 * fbm(w * 0.08)) * 0.46 * faint);
  col = mix(col, vec3(0.97, 0.96, 0.93), wet * smoothstep(0.74, 0.8, vn(vec2(pp.x * 0.03, pp.y * 0.45))) * 0.4 * faint);
  col = mix(col, vec3(0.88, 0.88, 0.87), vd * 0.55);
  col = mix(col, vec3(0.62, 0.64, 0.68), vd * smoothstep(0.55, 0.8, fbm(w * 0.03 + 7.0)) * 0.25);
  // 海岸：一條會斷的墨線＋岸邊一圈淡暈
  float fc = fwidth(land) + 1e-4;
  float coast = 1.0 - smoothstep(fc * 0.7, fc * 1.9 + 0.003, abs(land - 0.5));
  col = mix(col, INK, coast * 0.75 * faint * smoothstep(0.15, 0.5, vn(w * 0.8)));
  col = mix(col, vec3(0.50, 0.58, 0.60), smoothstep(0.5, 0.15, land) * smoothstep(0.0, 0.3, land) * 0.24 * faint);
  // 山：淡墨與石青（高處）；林：花青；熔岩：朱；荒漠：赭黃沙紋；雪：留白加冷灰；沼：墨綠；灰燼：乾灰
  col = mix(col, INK, smoothstep(0.1, 0.9, mtn) * (0.55 + 0.45 * fbm(w * 0.13)) * 0.29 * faint);   // DEV-ART2-h：山與林加重約兩成
  col = mix(col, vec3(0.36, 0.52, 0.52), smoothstep(0.55, 1.0, mtn) * 0.16 * faint);
  col = mix(col, vec3(0.36, 0.46, 0.42), smoothstep(0.25, 0.8, fst) * (0.5 + 0.5 * fbm(w * 0.12 + 3.0)) * 0.28 * faint);
  col = mix(col, vec3(0.66, 0.30, 0.20), lava * (0.6 + 0.4 * fbm(w * 0.23)) * 0.34 * faint);
  col = mix(col, vec3(0.86, 0.72, 0.46), desert * (0.55 + 0.45 * fbm(w * 0.09 + 1.0)) * 0.42 * faint);
  col = mix(col, vec3(0.62, 0.52, 0.34), desert * smoothstep(0.62, 0.74, vn(vec2(w.x * 0.2 + w.y * 0.05, w.y * 0.9))) * 0.22);
  col = mix(col, vec3(0.97, 0.97, 0.98), snow * 0.55);
  col = mix(col, vec3(0.60, 0.66, 0.72), snow * smoothstep(0.55, 0.8, fbm(w * 0.15 + 2.0)) * 0.3);
  col = mix(col, vec3(0.40, 0.48, 0.42), swamp * (0.5 + 0.5 * fbm(w * 0.16 + 8.0)) * 0.3 * faint);
  col = mix(col, vec3(0.55, 0.53, 0.50), ash * (0.5 + 0.5 * fbm(w * 0.18 + 6.0)) * 0.32 * faint);
  col = mix(col, vec3(0.42, 0.40, 0.38), ash * smoothstep(0.66, 0.78, vn(vec2(pp.x * 0.012, pp.y * 0.3))) * 0.14);
  col = mix(col, vec3(0.80, 0.72, 0.50), setl * smoothstep(0.4, 0.7, fbm(w * 0.1 + 7.0)) * 0.2);
  // 灰窯原各區的地色
  col = mix(col, vec3(0.80, 0.70, 0.48), field * smoothstep(0.35, 0.7, fbm(w * 0.09 + 7.0)) * 0.18);
  col = mix(col, vec3(0.66, 0.44, 0.28), ochre * (0.55 + 0.45 * fbm(w * 0.15 + 2.0)) * 0.42);
  col = mix(col, vec3(0.34, 0.48, 0.48), grove * (0.5 + 0.5 * fbm(w * 0.2 + 9.0)) * 0.4);
  float mk = marsh * (0.5 + 0.5 * smoothstep(0.3, 0.7, fbm(w * 0.16 + 2.0)));
  col = mix(col, vec3(0.36, 0.46, 0.42), mk * 0.36);
  col = mix(col, vec3(0.95, 0.95, 0.92), smoothstep(0.68, 0.74, vn(vec2(pp.x * 0.025, pp.y * 0.5))) * smoothstep(0.35, 0.7, mk) * 0.55);
  col = mix(col, vec3(0.22, 0.28, 0.28), smoothstep(0.72, 0.78, vn(vec2(pp.x * 0.02 + 13.0, pp.y * 0.42))) * smoothstep(0.4, 0.8, mk) * 0.35);
  col = mix(col, vec3(0.70, 0.64, 0.52), bone * (0.5 + 0.5 * fbm(w * 0.16 + 5.0)) * 0.55);
  col = mix(col, vec3(0.45, 0.40, 0.33), smoothstep(0.62, 0.76, vn(vec2(pp.x * 0.012, pp.y * 0.28))) * smoothstep(0.3, 0.7, bone) * 0.2);
  col = mix(col, vec3(0.74, 0.26, 0.17), rift * (0.6 + 0.4 * fbm(w * 0.26)) * 0.45);
  // DEV-ART2-h：險地的地色沉下去（焦褐、灰黑，斑駁）；塚地一層灰赭；紅霧是順著風向拉長的淡朱霧帶（越近裂口越濃）
  float hzd = hz.r, hzr = hz.g, hzt = hz.b;
  col = mix(col, vec3(0.55, 0.50, 0.42), smoothstep(0.25, 0.8, hzt) * (0.5 + 0.5 * fbm(w * 0.09 + 6.0)) * 0.2 * land);
  col = mix(col, vec3(0.80, 0.38, 0.27), hzr * smoothstep(0.35, 0.78, fbm(vec2(w.x * 0.018, w.y * 0.07) + vec2(5.0, 2.0))) * 0.45 * land);
  // 雲霧：大片的橫霧帶（留白是安排出來的：只在區與區之間、水面上），沒開放的大區再淡淡蒙一層
  float any = clamp(field * 0.6 + ochre + grove + marsh + bone + rift + mtn + fst, 0.0, 1.0);
  col = mix(col, PAPER + 0.02, smoothstep(0.62, 0.8, fbm(vec2(w.x * 0.012, w.y * 0.045) + vec2(3.0, 1.0))) * (1.0 - any) * 0.4);
  col = mix(col, PAPER + 0.015, (1.0 - det) * land * 0.14 * smoothstep(0.3, 0.7, fbm(vec2(w.x * 0.006, w.y * 0.02) + 11.0)));
  // DEV-ART2-h：險地整片沉下去（壓在雲霧之後，霧蓋不掉）；遠看（倍率 4 以下）整張再重一點
  col *= 1.0 - smoothstep(0.3, 0.9, hzd) * (0.4 + 0.6 * fbm(w * 0.045 + 3.0)) * 0.3 * land;
  col = mix(col, vec3(0.30, 0.25, 0.21), smoothstep(0.55, 0.95, hzd) * 0.12 * land);
  col *= 1.0 - 0.07 * land * (1.0 - smoothstep(1.5, 4.0, z));
  // 紙邊（大陸的四邊）
  float ed = min(min(w.x, uTsz.x - w.x), min(w.y, uTsz.y - w.y)) * z;
  col = mix(col, vec3(0.55, 0.47, 0.36), (1.0 - smoothstep(0.0, 12.0 + 8.0 * vn(w * 0.3), ed)) * 0.5);
  if (ed < 0.0) col = vec3(0.09, 0.08, 0.07);
  finalColor = vec4(col, 1.0);
}`;

  // ======================= 筆墨：基本筆 =======================
  const C = (r, g, b) => (a) => 'rgba(' + r + ',' + g + ',' + b + ',' + Math.max(0, Math.min(1, a)).toFixed(3) + ')';
  const INKC = C(24, 22, 20), GREEN = C(30, 44, 40), OCHRE = C(140, 86, 48), WATER = C(86, 114, 120), VERM = C(178, 50, 34), PAPERC = C(238, 232, 218), BONEC = C(234, 228, 210), BROWN = C(66, 46, 30);
  // 有粗細的一筆：pts 螢幕座標折線；prof 'both' 兩頭尖、'head' 起筆重收筆尖
  function brush(g, pts, wmax, prof, color) {
    const n = pts.length; if (n < 2) return;
    const Lf = [], Rt = [];
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
      let dx = b[0] - a[0], dy = b[1] - a[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
      const w = wmax * (prof === 'head' ? (1 - 0.8 * t) * Math.min(1, 0.35 + t * 5) : Math.pow(Math.sin(Math.PI * (0.06 + t * 0.88)), 0.6)) / 2;
      Lf.push([pts[i][0] - dy * w, pts[i][1] + dx * w]); Rt.push([pts[i][0] + dy * w, pts[i][1] - dx * w]);
    }
    g.fillStyle = color; g.beginPath(); g.moveTo(Lf[0][0], Lf[0][1]);
    for (let i = 1; i < n; i++) g.lineTo(Lf[i][0], Lf[i][1]);
    for (let i = n - 1; i >= 0; i--) g.lineTo(Rt[i][0], Rt[i][1]);
    g.closePath(); g.fill();
  }
  function quad(x0, y0, cx, cy, x1, y1, n) { const o = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; o.push([u * u * x0 + 2 * u * t * cx + t * t * x1, u * u * y0 + 2 * u * t * cy + t * t * y1]); } return o; }
  function dab(g, x, y, rx, ry, rot, color) { g.fillStyle = color; g.beginPath(); g.ellipse(x, y, Math.max(0.3, rx), Math.max(0.3, ry), rot, 0, Math.PI * 2); g.fill(); }
  function puff(g, x, y, rx, ry, color0, color1) {
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, color0); gr.addColorStop(1, color1);
    g.save(); g.translate(x, y); g.scale(Math.max(0.5, rx), Math.max(0.5, ry)); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, Math.PI * 2); g.fill(); g.restore();
  }
  function poly(g, pts, close) { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); if (close) g.closePath(); }
  function line(g, pts, w, color) { g.strokeStyle = color; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; poly(g, pts); g.stroke(); }

  // ======================= 筆墨：各種東西（X、Y 是螢幕座標，z 是倍率） =======================
  const DRAW = {
    // 山：一座峰。前山先擦掉身後已畫的東西（山腳漸淡入霧），再淡染、背光面、輪廓、皴、苔點
    peak(g, X, Y, m, z) {
      const Wd = m.w * z, Hh = m.h * z; if (Hh < 1.5) return;
      // 山形：主峰一個、旁邊一兩個肩（大的山才有），不是單一的尖角
      const r = rnd(m.seed), so = (r() - 0.5) * 0.4, n = clamp(Math.round(Wd / 3), 10, 64), pts = [], tn = m.tone, ex = m.ochre ? 0.7 : 1.15;
      const hum = [[so, 0.62 + r() * 0.18, 1]];
      if (Hh > 14) for (let k = 0; k < 1 + (r() < 0.6 ? 1 : 0); k++) { const sd = k ? -Math.sign(hum[1][0] - so) : (r() < 0.5 ? -1 : 1); hum.push([so + sd * (0.38 + r() * 0.22), 0.3 + r() * 0.16, 0.48 + r() * 0.24]); }
      for (let i = 0; i <= n; i++) {
        const u = -1 + 2 * i / n; let h = 0;
        hum.forEach((q) => { const t = (u - q[0]) / q[1]; if (Math.abs(t) < 1) h = Math.max(h, q[2] * Math.pow(1 - t * t, ex)); });
        h *= (1 - Math.pow(Math.abs(u), 6)) * (1 + 0.07 * Math.sin(u * 13 + (m.seed % 17)) + (r() - 0.5) * 0.03);
        pts.push([X + u * Wd / 2, Y - h * Hh]);
      }
      const top = Y - Hh, base = pts.concat([[X + Wd / 2, Y], [X - Wd / 2, Y]]), col = m.ochre ? OCHRE : INKC;
      g.save(); g.globalCompositeOperation = 'destination-out';
      let gr = g.createLinearGradient(0, top, 0, Y); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.65, 'rgba(0,0,0,.92)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; poly(g, base, true); g.fill(); g.restore();
      gr = g.createLinearGradient(0, top, 0, Y); gr.addColorStop(0, col(0.42 * tn)); gr.addColorStop(0.5, col(0.17 * tn)); gr.addColorStop(1, col(0));
      g.fillStyle = gr; poly(g, base, true); g.fill();
      // 背光面（東側）
      const si = pts.reduce((b, q, i) => (q[1] < pts[b][1] ? i : b), 0), sh = pts.slice(si).concat([[X + Wd * 0.05, Y]]);
      gr = g.createLinearGradient(0, top, 0, Y); gr.addColorStop(0, INKC(0.2 * tn)); gr.addColorStop(1, INKC(0));
      g.fillStyle = gr; poly(g, sh, true); g.fill();
      // 輪廓：兩三段，段間偶爾斷開
      const wl = clamp(0.7 + Hh * 0.028, 0.8, 4.2), cut = 1 + Math.floor(r() * n * 0.9);
      if (Hh > 30 && r() < 0.6) { brush(g, pts.slice(0, cut), wl, 'both', INKC(0.85 * tn)); brush(g, pts.slice(cut + 1), wl, 'both', INKC(0.85 * tn)); }
      else brush(g, pts, wl, 'both', INKC(0.85 * tn));
      // 皴：中景起，披麻（長而順著坡）或亂柴（赭石禿嶺，短而交錯）
      if (Hh > 30) {
        const cnt = Math.min(60, Math.floor(Hh / (m.ochre ? 4 : 4.5))), ww = clamp(Math.sqrt(Hh / 60), 0.5, 1.6);
        for (let j = 0; j < cnt; j++) {
          const i = 1 + Math.floor(Math.pow(r(), 0.8) * (n - 1)), q = pts[i], right = i >= si, hh = Y - q[1]; if (hh < 6) continue;
          if (m.ochre) {
            const L = hh * (0.15 + r() * 0.25), a = (right ? 0.4 : -0.4) + (r() - 0.5) * 1.6, sx = q[0] + (r() - 0.5) * 4, sy = q[1] + 2 + r() * hh * 0.4;
            brush(g, [[sx, sy], [sx + Math.sin(a) * L * 0.5, sy + Math.cos(a) * L * 0.5], [sx + Math.sin(a) * L, sy + Math.cos(a) * L]], ww * 1.2, 'head', BROWN((right ? 0.55 : 0.38) * tn));
          } else {
            const L = hh * (0.35 + r() * 0.4), dx = (right ? 1 : -1) * L * (0.12 + r() * 0.25), sx = q[0] + (right ? -1 : 1) * 1.5, sy = q[1] + 2;
            brush(g, quad(sx, sy, sx + dx * 0.2, sy + L * 0.5, sx + dx, sy + L, 6), ww, 'head', INKC((right ? 0.55 : 0.34) * tn));
          }
        }
      }
      if (Hh > 110 && !m.ochre) for (let j = 0; j < 9; j++) { const q = pts[Math.floor(n * (0.15 + r() * 0.7))]; dab(g, q[0] + (r() - 0.5) * 3, q[1] + 1 + r() * 3, 1.4 + r() * 1.2, 0.9 + r() * 0.6, 0, INKC(0.75 * tn)); }
      // 礦坡的礦渣點
      if (m.ochre && Hh > 40) for (let j = 0; j < Hh / 8; j++) { const q = pts[Math.floor(r() * n)]; dab(g, q[0] + (r() - 0.5) * 6, q[1] + r() * (Y - q[1]) * 0.7, 0.9, 0.7, 0, INKC(0.5 * tn)); }
    },
    // 樹：mass 遠景樹團；leaf 點葉樹；pine 松
    tree(g, X, Y, m, z) {
      const S = m.s * z; if (S < 2.5) return;
      const r = rnd(m.seed), tn = m.tone;
      if (m.t === 'mass') {
        const span = S * 1.3; g.fillStyle = GREEN(0.5 * tn); g.beginPath();
        for (let i = 0; i < 7; i++) { const x = X - span / 2 + span * i / 6 + (r() - 0.5) * S * 0.15, rr = S * (0.2 + r() * 0.14); g.moveTo(x + rr, Y - S * 0.45); g.arc(x, Y - S * 0.42 - r() * S * 0.12, rr, 0, Math.PI * 2); }
        g.fill();
        for (let i = 0; i < 6; i++) dab(g, X - span / 2 + r() * span, Y - S * 0.58 - r() * S * 0.12, S * 0.07, S * 0.045, 0, GREEN(0.75 * tn));
        line(g, [[X - S * 0.2, Y - S * 0.2], [X - S * 0.2, Y]], Math.max(0.5, S * 0.04), INKC(0.4 * tn));
        line(g, [[X + S * 0.25, Y - S * 0.2], [X + S * 0.27, Y]], Math.max(0.5, S * 0.04), INKC(0.4 * tn));
        return;
      }
      const lean = (r() - 0.5) * 0.25 * S, tx = X + lean, ty = Y - S * (m.t === 'pine' ? 0.78 : 0.6);
      brush(g, quad(X, Y, X + lean * 0.1 + (r() - 0.5) * S * 0.12, Y - S * 0.35, tx, ty, 6), Math.max(0.8, S * 0.06), 'head', INKC(0.85 * tn));
      if (m.t === 'pine') {
        for (let k = 0; k < 4; k++) {
          const cy = Y - S * (0.42 + 0.15 * k), hw = S * (0.42 - 0.075 * k) * (0.85 + r() * 0.3), cx = X + lean * (0.5 + 0.15 * k);
          if (S < 14) { dab(g, cx, cy, hw, Math.max(0.8, S * 0.06), (r() - 0.5) * 0.15, GREEN(0.78 * tn)); continue; }
          dab(g, cx, cy + S * 0.02, hw * 0.9, S * 0.06, 0, GREEN(0.22 * tn));
          const cnt = 8 + Math.floor(S / 3);
          for (let j = 0; j < cnt; j++) { const sd = j & 1 ? 1 : -1, a = (0.1 + r() * 0.45) * (r() < 0.5 ? 1 : -0.5), L = hw * (0.4 + r() * 0.6); brush(g, [[cx, cy], [cx + sd * L * 0.5, cy + L * a * 0.3], [cx + sd * L, cy + L * a * 0.5]], Math.max(0.6, S * 0.022), 'head', GREEN(0.85 * tn)); }
        }
        return;
      }
      const cl = 3 + (S > 20 ? 2 : 0), cs = [];
      for (let i = 0; i < cl; i++) cs.push([tx + (r() - 0.5) * S * 0.55, Y - S * (0.62 + r() * 0.3), S * (0.17 + r() * 0.1)]);
      if (S > 22) cs.forEach((c) => brush(g, quad(tx, ty + S * 0.12, (tx + c[0]) / 2, ty, c[0], c[1] + c[2] * 0.3, 4), Math.max(0.6, S * 0.03), 'head', INKC(0.7 * tn)));
      cs.forEach((c) => {
        if (S < 12) { dab(g, c[0], c[1], c[2], c[2] * 0.75, 0, GREEN(0.72 * tn)); return; }
        dab(g, c[0], c[1], c[2] * 1.05, c[2] * 0.8, 0, GREEN(0.2 * tn));
        const cnt = 6 + Math.floor(S / 4);
        for (let j = 0; j < cnt; j++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()) * c[2]; const rx = S * (0.045 + r() * 0.03); dab(g, c[0] + Math.cos(a) * d, c[1] + Math.sin(a) * d * 0.75, rx, rx * 0.5, -0.4 + (r() - 0.5) * 1.1, GREEN((j & 1 ? 0.85 : 0.65) * tn)); }
      });
    },
    snag(g, X, Y, m, z) {   // 枯樹：分叉的乾枝
      const S = m.s * z; if (S < 3) return; const r = rnd(m.seed);
      const br = (x, y, a, L, w, d) => { const x1 = x + Math.sin(a) * L, y1 = y - Math.cos(a) * L; brush(g, [[x, y], [(x + x1) / 2 + (r() - 0.5) * L * 0.15, (y + y1) / 2], [x1, y1]], w, 'head', INKC(0.85 * m.tone)); if (d > 0) { br(x1, y1, a - 0.35 - r() * 0.3, L * 0.62, w * 0.6, d - 1); br(x1, y1, a + 0.3 + r() * 0.3, L * 0.58, w * 0.6, d - 1); } };
      br(X, Y, (r() - 0.5) * 0.2, S * 0.45, Math.max(0.8, S * 0.07), S > 16 ? 3 : 2);
    },
    stakes(g, X, Y, m, z) {   // 柵欄：一排削尖的木樁，中間留路
      const S = m.s * z; if (S < 12) return; const r = rnd(m.seed);
      for (let i = 0; i < 9; i++) { if (i === 4) continue; const x = X - S / 2 + S * i / 8, h = S * (0.16 + r() * 0.05); line(g, [[x, Y], [x + (r() - 0.5) * 1.2, Y - h]], Math.max(0.8, S * 0.03), BROWN(0.85 * m.tone)); }
      line(g, [[X - S / 2, Y - S * 0.1], [X - S * 0.07, Y - S * 0.1]], Math.max(0.6, S * 0.02), BROWN(0.7)); line(g, [[X + S * 0.07, Y - S * 0.1], [X + S / 2, Y - S * 0.1]], Math.max(0.6, S * 0.02), BROWN(0.7));
    },
    pier(g, X, Y, m, z) {   // 棧板：伸進水裡的木板與兩根樁
      const S = m.s * z; if (S < 10) return;
      for (let i = 0; i < 6; i++) { const x = X + S * i / 6; line(g, [[x, Y - S * 0.06], [x + S * 0.05, Y + S * 0.08]], Math.max(0.8, S * 0.035), BROWN(0.8 * m.tone)); }
      line(g, [[X, Y], [X + S, Y + S * 0.03]], Math.max(0.6, S * 0.02), BROWN(0.6)); line(g, [[X + S * 0.95, Y + S * 0.08], [X + S * 0.95, Y + S * 0.25]], Math.max(0.8, S * 0.04), BROWN(0.8));
    },
    crow(g, X, Y, m, z) { const s = clamp(m.s * z, 2.5, 7); line(g, [[X - s, Y - s * 0.3], [X - s * 0.3, Y], [X, Y - s * 0.2], [X + s * 0.3, Y], [X + s, Y - s * 0.35]], Math.max(0.6, s * 0.18), INKC(0.8)); },
    // 礦洞口：焦墨的拱口、坑木框；拉近有礦渣堆與棧道
    pit(g, X, Y, m, z) {
      const S = m.s * z; if (S < 2) return; const r = rnd(m.seed);
      if (S < 6) { dab(g, X, Y - S * 0.3, S * 0.45, S * 0.35, 0, INKC(0.9)); return; }
      puff(g, X, Y - S * 0.3, S * 1.2, S * 0.7, OCHRE(0.35), OCHRE(0));
      g.fillStyle = 'rgba(14,11,9,.94)'; g.beginPath(); g.moveTo(X - S * 0.45, Y); g.lineTo(X - S * 0.45, Y - S * 0.42); g.quadraticCurveTo(X, Y - S * 0.95, X + S * 0.45, Y - S * 0.42); g.lineTo(X + S * 0.45, Y); g.closePath(); g.fill();
      const w = Math.max(0.8, S * 0.07);
      line(g, [[X - S * 0.55, Y + 1], [X - S * 0.52, Y - S * 0.6]], w, BROWN(0.9)); line(g, [[X + S * 0.55, Y + 1], [X + S * 0.53, Y - S * 0.6]], w, BROWN(0.9));
      brush(g, [[X - S * 0.72, Y - S * 0.6], [X, Y - S * 0.66], [X + S * 0.74, Y - S * 0.62]], w * 1.6, 'both', BROWN(0.92));
      if (S > 12) {   // 礦渣堆
        const hx = X + S * (1.1 + r() * 0.3), hw = S * 0.55;
        g.fillStyle = OCHRE(0.45); poly(g, [[hx - hw, Y], [hx - hw * 0.2, Y - S * 0.42], [hx + hw * 0.3, Y - S * 0.38], [hx + hw, Y]], true); g.fill();
        brush(g, [[hx - hw, Y], [hx - hw * 0.2, Y - S * 0.42], [hx + hw * 0.3, Y - S * 0.38], [hx + hw, Y]], Math.max(0.6, S * 0.04), 'both', INKC(0.6));
        for (let j = 0; j < 7; j++) dab(g, hx + (r() - 0.5) * hw * 1.4, Y - r() * S * 0.3, S * 0.03 + 0.5, S * 0.025 + 0.4, 0, INKC(0.6));
      }
      if (S > 22) {   // 棧道：沿坡往上的木板
        const dir = r() < 0.5 ? -1 : 1, L = S * 2.2;
        for (let j = 0; j <= 9; j++) { const t = j / 9, x = X + dir * (S * 0.7 + L * t), y = Y - S * 0.15 - L * 0.45 * t + Math.sin(t * 5) * S * 0.06; line(g, [[x - S * 0.06, y - S * 0.1], [x + S * 0.06, y + S * 0.1]], Math.max(0.6, S * 0.035), BROWN(0.8)); if (j % 3 === 0) line(g, [[x, y], [x, y + S * 0.32]], Math.max(0.5, S * 0.025), BROWN(0.6)); }
        const rail = []; for (let j = 0; j <= 9; j++) { const t = j / 9; rail.push([X + dir * (S * 0.7 + L * t), Y - S * 0.15 - L * 0.45 * t + Math.sin(t * 5) * S * 0.06 - S * 0.08]); }
        line(g, rail, Math.max(0.5, S * 0.02), BROWN(0.7));
      }
    },
    track(g, X, Y, m, z) {   // 礦車道：兩道細線加枕木（拉近才有）
      const a = posS(m.a, z), b = posS(m.b, z), dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); if (L < 20) return;
      const nx = -dy / L * 2.2, ny = dx / L * 2.2, w = Math.max(0.5, z * 0.02);
      line(g, [[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny]], w, BROWN(0.55)); line(g, [[a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny]], w, BROWN(0.55));
      for (let t = 0; t <= 1; t += 7 / L) { const x = a[0] + dx * t, y = a[1] + dy * t; line(g, [[x + nx * 1.6, y + ny * 1.6], [x - nx * 1.6, y - ny * 1.6]], w, BROWN(0.45)); }
    },
    kiln(g, X, Y, m, z) {   // 古窯：饅頭形的窯丘、黑窯口
      const S = m.s * z; if (S < 3) return; const r = rnd(m.seed);
      const pts = []; for (let i = 0; i <= 16; i++) { const a = Math.PI * i / 16; pts.push([X - Math.cos(a) * S / 2, Y - Math.sin(a) * S * 0.6 * (1 + (r() - 0.5) * 0.06)]); }
      g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = 'rgba(0,0,0,.9)'; poly(g, pts, true); g.fill(); g.restore();
      const gr = g.createLinearGradient(0, Y - S * 0.6, 0, Y); gr.addColorStop(0, OCHRE(0.5 * m.tone)); gr.addColorStop(1, OCHRE(0.12)); g.fillStyle = gr; poly(g, pts, true); g.fill();
      brush(g, pts, clamp(S * 0.06, 0.8, 3), 'both', INKC(0.85 * m.tone));
      g.fillStyle = 'rgba(14,11,9,.92)'; g.beginPath(); g.moveTo(X - S * 0.11, Y); g.quadraticCurveTo(X, Y - S * 0.42, X + S * 0.11, Y); g.closePath(); g.fill();
      if (S > 10) dab(g, X + S * 0.05, Y - S * 0.58, S * 0.07, S * 0.03, 0, INKC(0.8));
      if (S > 18) for (let k = 1; k < 4; k++) { const y = Y - S * 0.14 * k; line(g, [[X - S * (0.42 - 0.07 * k), y], [X - S * (0.25 - 0.05 * k), y - S * 0.02]], 0.7, BROWN(0.45)); line(g, [[X + S * (0.22 - 0.03 * k), y], [X + S * (0.38 - 0.07 * k), y + S * 0.02]], 0.7, BROWN(0.45)); }
    },
    grave(g, X, Y, m, z) { const S = m.s * z; if (S < 3) return; brush(g, quad(X - S / 2, Y, X, Y - S * 0.7, X + S / 2, Y, 6), Math.max(0.6, S * 0.08), 'both', INKC(0.7)); if (S > 6) line(g, [[X + S * 0.05, Y - S * 0.35], [X + S * 0.07, Y - S * 0.85]], Math.max(0.7, S * 0.1), INKC(0.75)); },
    reed(g, X, Y, m, z) {   // 蘆葦一叢
      const S = m.s * z; if (S < 3) return; const r = rnd(m.seed), n = 5 + Math.floor(r() * 5);
      line(g, [[X - S * 0.4, Y], [X + S * 0.45, Y + 0.5]], Math.max(0.5, S * 0.03), INKC(0.3));
      for (let j = 0; j < n; j++) {
        const bx = X + (r() - 0.5) * S * 0.5, lean = (r() - 0.5) * 0.7 + 0.18, L = S * (0.55 + r() * 0.45), ex = bx + lean * L, ey = Y - L;
        brush(g, quad(bx, Y, bx + lean * L * 0.2, Y - L * 0.5, ex, ey, 5), Math.max(0.55, S * 0.035), 'head', INKC(0.72 * m.tone));
        if (S > 16 && j % 2 === 0) dab(g, ex + lean * S * 0.05, ey - S * 0.06, S * 0.035, S * 0.1, lean * 0.6, BROWN(0.8));
      }
    },
    shimmer(g, X, Y, m, z) {   // 水光：一道斷續的墨線，底下一道亮白
      const L = m.s * z / 2; if (L < 4) return; const r = rnd(m.seed), pts = [];
      for (let i = 0; i <= 8; i++) pts.push([X - L + 2 * L * i / 8, Y + Math.sin(i * 0.9 + m.seed) * 0.8]);
      brush(g, pts, Math.max(0.6, Math.min(2, z * 0.05)), 'both', INKC(0.38 * m.tone));
      line(g, pts.slice(1 + Math.floor(r() * 2), 6 + Math.floor(r() * 3)).map((q) => [q[0], q[1] + 1.8]), 1.1, 'rgba(250,249,244,.75)');
    },
    pool(g, X, Y, m, z) { const rx = m.s * z; if (rx < 3) return; const r = rnd(m.seed); dab(g, X, Y, rx, rx * 0.32, 0, WATER(0.3)); g.strokeStyle = INKC(0.45); g.lineWidth = Math.max(0.6, z * 0.03); const a0 = r() * 6; g.beginPath(); g.ellipse(X, Y, rx, rx * 0.32, 0, a0, a0 + 3.6); g.stroke(); },
    bone(g, X, Y, m, z) {   // 骨頭：兩頭圓的短棒；近看偶爾一個頭骨
      const S = m.s * z; if (S < 1.6) return; const r = rnd(m.seed), a = r() * Math.PI, c = Math.cos(a) * S / 2, s = Math.sin(a) * S / 2, k = Math.max(0.7, S * 0.14);
      g.lineWidth = Math.max(0.5, S * 0.05); g.strokeStyle = INKC(0.75); g.fillStyle = BONEC(0.95);
      if (S > 10 && r() < 0.25) { g.beginPath(); g.ellipse(X, Y, S * 0.32, S * 0.26, 0, 0, Math.PI * 2); g.fill(); g.stroke(); dab(g, X - S * 0.1, Y - S * 0.02, S * 0.06, S * 0.05, 0, INKC(0.85)); dab(g, X + S * 0.1, Y - S * 0.02, S * 0.06, S * 0.05, 0, INKC(0.85)); return; }
      g.beginPath(); g.moveTo(X - c, Y - s); g.lineTo(X + c, Y + s); g.lineWidth = k * 1.1; g.strokeStyle = INKC(0.75); g.stroke(); g.lineWidth = k * 0.6; g.strokeStyle = BONEC(1); g.stroke();
      [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach((q) => { g.beginPath(); g.arc(X + q[0] * c - q[1] * s * 0.18, Y + q[0] * s + q[1] * c * 0.18, k * 0.55, 0, Math.PI * 2); g.fill(); g.lineWidth = 0.6; g.strokeStyle = INKC(0.7); g.stroke(); });
    },
    dry(g, X, Y, m, z) {   // 枯筆：斷斷續續的地面橫筆
      const L = m.s * z; if (L < 6) return; const r = rnd(m.seed); let x = X - L / 2;
      while (x < X + L / 2) { const l = L * (0.12 + r() * 0.2), pts = []; for (let i = 0; i <= 4; i++) pts.push([x + l * i / 4, Y + Math.sin((x + l * i / 4) * 0.08 + m.seed) * 1.2 + (r() - 0.5) * 0.6]); brush(g, pts, Math.max(0.6, Math.min(2.4, z * 0.05)) * (0.6 + r() * 0.6), 'head', (m.c === 'ink' ? INKC : BROWN)((0.25 + r() * 0.25) * m.tone)); x += l + L * (0.04 + r() * 0.1); }
    },
    hump(g, X, Y, m, z) {   // 荒坡的低丘
      const S = m.s * z; if (S < 5) return;
      const r = rnd(m.seed), pts = quad(X - S / 2, Y, X - S * 0.05, Y - S * 0.36, X + S / 2, Y, 10);
      const gr = g.createLinearGradient(0, Y - S * 0.2, 0, Y); gr.addColorStop(0, C(150, 132, 100)(0.4 * m.tone)); gr.addColorStop(1, C(150, 132, 100)(0)); g.fillStyle = gr; poly(g, pts, true); g.fill();
      brush(g, pts.slice(0, 8), clamp(S * 0.045, 0.8, 2.4), 'head', INKC(0.6 * m.tone));
      if (S > 16) for (let j = 0; j < 5; j++) { const q = pts[5 + j], L = (Y - q[1]) * (0.4 + r() * 0.4); line(g, [[q[0], q[1] + 2], [q[0] + L * 0.25, q[1] + 2 + L]], 0.7, INKC(0.3 * m.tone)); }
      line(g, [[X - S * 0.6, Y + 0.5], [X + S * 0.55, Y]], 0.7, INKC(0.22));
    },
    tracks(g, X, Y, m, z) { const S = m.s * z; if (S < 12) return; const r = rnd(m.seed), a = m.a || 0; for (let i = 0; i < 6; i++) { const t = (i / 5 - 0.5) * S, x = X + Math.cos(a) * t, y = Y + Math.sin(a) * t, o = i & 1 ? 1.6 : -1.6; dab(g, x - Math.sin(a) * o, y + Math.cos(a) * o, 1, 0.7, a, INKC(0.5 + r() * 0.2)); } },
    // 裂口：朱的暈、焦墨的主裂縫（中心一道朱線）、旁支與紅霧
    crack(g, X, Y, m, z) {
      const S = m.s * z; if (S < 4) return; const r = rnd(m.seed), a = m.a;
      puff(g, X, Y, S * 0.95, S * 0.55, VERM(0.42), VERM(0));
      const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10 - 0.5, j = i % 10 ? (r() - 0.5) * S * 0.13 : 0; pts.push([X + Math.cos(a) * t * S - Math.sin(a) * j, Y + Math.sin(a) * t * S + Math.cos(a) * j]); }
      if (S > 30) for (let k = 0; k < 5; k++) { const q = pts[1 + Math.floor(r() * 9)], b = a + (r() < 0.5 ? 1 : -1) * (0.7 + r() * 0.7), L = S * (0.12 + r() * 0.16); brush(g, [q, [q[0] + Math.cos(b) * L * 0.5 + (r() - 0.5) * 3, q[1] + Math.sin(b) * L * 0.5], [q[0] + Math.cos(b) * L, q[1] + Math.sin(b) * L]], clamp(S * 0.025, 0.7, 4), 'head', 'rgba(14,10,9,.9)'); }
      brush(g, pts, clamp(S * 0.075, 1.4, 16), 'both', 'rgba(14,10,9,.96)');
      brush(g, pts.slice(2, 9), clamp(S * 0.018, 0.6, 4), 'both', VERM(0.9));
      if (S > 26) for (let k = 0; k < 3; k++) { const q = pts[2 + k * 3], h = S * (0.3 + r() * 0.25); brush(g, quad(q[0], q[1] - 2, q[0] + S * 0.12, q[1] - h * 0.5, q[0] - S * 0.05, q[1] - h, 8), clamp(S * 0.03, 0.8, 5), 'both', VERM(0.28)); }
    },
    dikes(g, X, Y, m, z) {   // 田埂：一片不規則的格子，格裡偶爾淡染
      const P = m.s * z; if (P < 14) return; const r = rnd(m.seed), a = m.a, ca = Math.cos(a), sa = Math.sin(a);
      const at = (u, v) => [X + (u * ca - v * sa * 0.55) * P / 2, Y + (u * sa + v * ca * 0.55) * P / 2];
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) if (r() < 0.45) { g.fillStyle = (r() < 0.5 ? OCHRE : GREEN)(0.08); poly(g, [at(-1 + i * 2 / 3, -1 + j), at(-1 + (i + 1) * 2 / 3, -1 + j), at(-1 + (i + 1) * 2 / 3, j), at(-1 + i * 2 / 3, j)], true); g.fill(); }
      const w = Math.max(0.6, Math.min(1.6, z * 0.04));
      // 田埂：外框斷續、裡面只畫一兩道（不畫成整齊的格子）
      const seg = (a, b) => { const k = 0.08 + r() * 0.2; line(g, [at(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k), at(a[0] + (b[0] - a[0]) * (1 - k * 0.5), a[1] + (b[1] - a[1]) * (1 - k * 0.5))], w, INKC(0.26)); };
      seg([-1, -1], [1, -1]); seg([1, -1], [1, 1]); seg([1, 1], [-1, 1]); seg([-1, 1], [-1, -1]);
      seg([-1 / 3 + (r() - 0.5) * 0.2, -1], [-1 / 3, 1]); if (r() < 0.6) seg([1 / 3, -1], [1 / 3 + (r() - 0.5) * 0.2, 1]); if (r() < 0.7) seg([-1, 0], [1, (r() - 0.5) * 0.3]);
    },
    willow(g, X, Y, m, z) {
      const S = m.s * z; if (S < 6) return; const r = rnd(m.seed), cx = X + (r() - 0.5) * S * 0.1, cy = Y - S * 0.7;
      brush(g, quad(X, Y, X - S * 0.05, Y - S * 0.4, cx, cy, 5), Math.max(0.8, S * 0.07), 'head', INKC(0.8 * m.tone));
      for (let j = 0; j < 10; j++) { const sx = cx + (r() - 0.5) * S * 0.45, sy = cy - r() * S * 0.12, d = r() < 0.5 ? -1 : 1, L = S * (0.35 + r() * 0.3); brush(g, quad(sx, sy, sx + d * S * 0.22, sy - S * 0.05, sx + d * S * (0.25 + r() * 0.1), sy + L, 6), Math.max(0.5, S * 0.025), 'head', GREEN(0.6 * m.tone)); }
    },
    smoke(g, X, Y, m, z) { const S = m.s * z; if (S < 8) return; const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push([X + Math.sin(t * 5 + m.seed) * S * 0.12 + t * S * 0.35, Y - t * S * 1.5]); } brush(g, pts, Math.max(1.2, S * 0.12), 'head', 'rgba(90,84,76,.22)'); brush(g, pts, Math.max(0.6, S * 0.03), 'head', 'rgba(60,56,50,.3)'); },
    grass(g, X, Y, m, z) { const S = m.s * z; if (S < 4) return; const r = rnd(m.seed); for (let j = 0; j < 4; j++) { const a = (r() - 0.5) * 1.6, L = S * (0.5 + r() * 0.5); brush(g, [[X, Y], [X + Math.sin(a) * L * 0.5, Y - L * 0.5], [X + Math.sin(a) * L, Y - Math.cos(a) * L]], Math.max(0.5, S * 0.06), 'head', INKC(0.45 * m.tone)); } },
    abyss(g, X, Y, m, z) {   // 沉淵：石圈、深黑的坑、幾圈淡紋
      const S = m.s * z; if (S < 4) return; const r = rnd(m.seed), rx = S / 2, ry = S * 0.32;
      puff(g, X, Y, rx * 1.05, ry * 1.05, 'rgba(10,9,8,.92)', 'rgba(10,9,8,.35)');
      for (let k = 1; k <= 2; k++) { g.strokeStyle = INKC(0.25); g.lineWidth = 0.8; g.beginPath(); g.ellipse(X, Y, rx * (1 + 0.28 * k), ry * (1 + 0.28 * k), 0, 0, Math.PI * 2); g.stroke(); }
      const cnt = Math.min(28, 6 + Math.floor(S / 3)); for (let j = 0; j < cnt; j++) { const a = j / cnt * Math.PI * 2 + r() * 0.2; dab(g, X + Math.cos(a) * rx * 1.08, Y + Math.sin(a) * ry * 1.08, S * 0.06 + 0.6, S * 0.04 + 0.5, a, INKC(0.85)); }
    },
    mound(g, X, Y, m, z) {   // 古塚：大土丘、石列
      const S = m.s * z; if (S < 4) return; const r = rnd(m.seed);
      const pts = quad(X - S / 2, Y, X, Y - S * 0.62, X + S / 2, Y, 12);
      g.fillStyle = OCHRE(0.3); poly(g, pts, true); g.fill(); brush(g, pts, clamp(S * 0.05, 0.8, 3), 'both', INKC(0.8));
      if (S > 14) for (let j = 0; j < 5; j++) { const t = (j / 4 - 0.5) * 1.5, x = X + t * S * 0.6, y = Y + S * 0.12 + Math.abs(t) * S * 0.04; line(g, [[x, y], [x, y - S * 0.14]], Math.max(1, S * 0.05), INKC(0.8)); }
      if (S > 20) for (let j = 0; j < 8; j++) dab(g, X + (r() - 0.5) * S * 0.7, Y - r() * S * 0.4, 1.2, 0.8, 0, INKC(0.45));
    },
    river(g, X, Y, m, z) {   // 河：遠看一道細墨線＋淡花青；拉近（寬過 5px）變兩岸夾一道水
      const P = m.p.map((q) => posS(q, z)), wv = m.w * z;
      const seg = (from, to, fn) => { for (let i = from; i < to; i += 6) { const s = P.slice(i, Math.min(to, i + 7)); if (s.length > 1) fn(s, i); } };
      line(g, P, Math.max(2.5, Math.min(wv * 1.4, 26)), WATER(0.16));
      const vw = (i) => (m.vary ? 0.7 + 0.3 * Math.sin(i * 0.11 + m.seed % 13) + 0.2 * Math.sin(i * 0.37 + m.seed % 7) : 1);   // DEV-ART2-g：寬窄有變化
      if (wv < 11) { seg(0, P.length, (s, i) => line(g, s, Math.max(m.vary && m.w > 0.5 ? 1.7 : 1, (wv * 0.22 + 0.7) * vw(i)), INKC((0.55 + 0.15 * Math.sin(i * 0.7 + m.seed)) * (0.45 + 0.55 * openAt(m.p[i][0], m.p[i][1]))))); return; }
      const off = (s, k, i0) => s.map((q, i) => { const a = s[Math.max(0, i - 1)], b = s[Math.min(s.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, kk = k * vw(i0 + i); return [q[0] - dy / l * kk, q[1] + dx / l * kk]; });
      if (m.vary) seg(0, P.length, (s, i) => line(g, s, wv * vw(i + 3), WATER(0.25))); else line(g, P, wv, WATER(0.25));
      seg(0, P.length, (s, i) => { const f = 0.4 + 0.6 * openAt(m.p[i][0], m.p[i][1]), a = 0.5 + 0.35 * Math.sin(i * 0.5 + m.seed); line(g, off(s, wv / 2, i), clamp(wv * 0.08, 1, 2.4), INKC(a * f)); line(g, off(s, -wv / 2, i), clamp(wv * 0.08, 1, 2.4), INKC(a * 0.85 * f)); });
      if (wv > 14) for (let i = 3; i < P.length - 3; i += 2) { const q = P[i], h = (i * 7919) % 5 - 2; line(g, [[q[0] - wv * 0.18, q[1] + h], [q[0], q[1] + h - 1.2], [q[0] + wv * 0.18, q[1] + h]], 0.8, 'rgba(250,249,244,.6)'); }
    },
    wave(g, X, Y, m, z) { const S = m.s * z; if (S < 6) return; const w = Math.max(0.6, S * 0.06); line(g, quad(X - S, Y, X - S / 2, Y - S * 0.45, X, Y, 6), w, WATER(0.75)); line(g, quad(X, Y, X + S / 2, Y - S * 0.45, X + S, Y, 6), w, WATER(0.75)); },
    mist(g, X, Y, m, z) { puff(g, X, Y, m.rx * z, m.ry * z, PAPERC(m.a), PAPERC(0)); },
    // 題款：直書的區名＋小字落款
    title(g, X, Y, m, z) {
      const px = clamp(m.size * z, 18, 46), font = '"Noto Serif TC","Songti TC","PMingLiU","SHL Serif",serif';
      g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 ' + px + 'px ' + font; g.fillStyle = INKC(0.8);
      Array.from(m.text).forEach((ch, i) => g.fillText(ch, X, Y + px * 0.55 + i * px * 1.08));
      if (m.sub) { const sp = Math.round(px * 0.34); g.font = sp + 'px ' + font; g.fillStyle = INKC(0.6); Array.from(m.sub).forEach((ch, i) => g.fillText(ch, X + px * 0.92, Y + px * 0.4 + i * sp * 1.12)); }
      g.restore();
    },
    seal(g, X, Y, m, z) {   // 朱文方印（白字）
      const s = clamp(m.size * z, 15, 34), r = rnd(m.seed), ch = Array.from(m.text);
      g.fillStyle = VERM(0.86); g.beginPath(); g.moveTo(X - s / 2 + r(), Y - s * 0.62 + r()); g.lineTo(X + s / 2 - r(), Y - s * 0.62 + r()); g.lineTo(X + s / 2 - r(), Y + s * 0.62 - r()); g.lineTo(X - s / 2 + r(), Y + s * 0.62 - r()); g.closePath(); g.fill();
      g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 ' + Math.round(s * 0.5) + 'px "Noto Serif TC","Songti TC",serif'; g.fillStyle = 'rgba(246,240,226,.92)';
      ch.forEach((c, i) => g.fillText(c, X, Y + (i - (ch.length - 1) / 2) * s * 0.55)); g.restore();
    },
    compass(g, X, Y) {   // 方位：一圈、指北的朱針、「北」字（大小固定，不隨倍率）
      const R = 15; g.strokeStyle = INKC(0.6); g.lineWidth = 1; g.beginPath(); g.arc(X, Y, R, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.arc(X, Y, R - 3, 0, Math.PI * 2); g.strokeStyle = INKC(0.3); g.stroke();
      line(g, [[X - R + 3, Y], [X + R - 3, Y]], 0.8, INKC(0.45));
      g.fillStyle = VERM(0.85); poly(g, [[X, Y - R + 1], [X + 3.2, Y], [X - 3.2, Y]], true); g.fill();
      g.fillStyle = INKC(0.75); poly(g, [[X, Y + R - 1], [X + 3.2, Y], [X - 3.2, Y]], true); g.fill();
      g.save(); g.textAlign = 'center'; g.textBaseline = 'bottom'; g.font = '700 12px "Noto Serif TC","Songti TC",serif'; g.fillStyle = INKC(0.78); g.fillText('北', X, Y - R - 1); g.restore();
    },
    fold(g, X, Y, m, z, cw, ch) {   // 摺痕：一道亮一道暗，貫穿整張
      if (m.v) { line(g, [[X, 0], [X + 0.6, ch]], 1.2, 'rgba(255,253,246,.35)'); line(g, [[X + 1.4, 0], [X + 1.8, ch]], 1, 'rgba(70,58,44,.10)'); const gr = g.createLinearGradient(X + 1, 0, X + 9, 0); gr.addColorStop(0, 'rgba(70,58,44,.05)'); gr.addColorStop(1, 'rgba(70,58,44,0)'); g.fillStyle = gr; g.fillRect(X + 1, 0, 8, ch); }
      else { line(g, [[0, Y], [cw, Y + 0.6]], 1.2, 'rgba(255,253,246,.35)'); line(g, [[0, Y + 1.4], [cw, Y + 1.8]], 1, 'rgba(70,58,44,.10)'); const gr = g.createLinearGradient(0, Y + 1, 0, Y + 9); gr.addColorStop(0, 'rgba(70,58,44,.05)'); gr.addColorStop(1, 'rgba(70,58,44,0)'); g.fillStyle = gr; g.fillRect(0, Y + 1, cw, 8); }
    },
  };
  let VIEWB = null;   // 正在畫的那張的視角（posS 用）
  const WS = { now: null };   // DEV-ART2-h：正在畫的那張的世界現況（季節等，畫法讀 WS.now）
  function posS(p, z) { return [(p[0] - VIEWB.cx) * z + VIEWB.hx, (p[1] - VIEWB.cy) * z + VIEWB.hy]; }

  // ======================= 筆墨：生成（固定種子；遠 2–4、中 6–16、近 24–32 各一套） =======================
  const FARM = [2, 6], MID = [8, 16], MIDN = [8, 32], NEAR = [24, 32], ALL = [2, 32];
  let MARKS = null, CLEAR = [];
  function genMarks() {
    const out = [];
    const add = (o, zr, ord) => { o.z0 = zr[0]; o.z1 = zr[1]; o.ord = ord === undefined ? 2 : ord; if (o.tone === undefined) o.tone = 1; if (o.br === undefined) o.br = Math.max(o.s || 1, o.w || 0, o.h || 0) + 0.5; out.push(o); };
    // 某一區範圍內的隨機點（格點加抖動；邊緣用雜訊切成不規則的形，不是正圓）
    // DEV-ART2-f：大片的地方（PATCH）改在它的多邊形裡撒（d＝離片心多遠，0 片心、1 邊上；r 只用來縮放撒的範圍：r＞1 往外多撒一點）
    let POLY = null;
    const scatter = (p, r, sp, seed, fn) => {
      const R = rnd(seed), ph = R() * 6;
      if (POLY) {
        const P = POLY, k = r / P.r0, rm = Math.min(P.rx, P.ry), b = P.box, cx = P.cx, cy = P.cy;
        for (let y = b[1] - 2; y <= b[3] + 2; y += sp) for (let x = b[0] - 2; x <= b[2] + 2; x += sp) {
          const px = x + (R() - 0.5) * sp * 0.9, py = y + (R() - 0.5) * sp * 0.9, qx = cx + (px - cx) / k, qy = cy + (py - cy) / k, dd = IG.polyDist(P.poly, qx, qy);
          if (dd > 0) continue;
          fn(px, py, clamp(1 + dd / rm, 0, 1), R);
        }
        return;
      }
      for (let y = -r; y <= r; y += sp) for (let x = -r; x <= r; x += sp) {
        const px = x + (R() - 0.5) * sp * 0.9, py = y + (R() - 0.5) * sp * 0.9, d = Math.hypot(px, py), a = Math.atan2(py, px);
        if (d > r * (0.72 + 0.18 * Math.sin(a * 3 + ph) + 0.1 * Math.sin(a * 5 + ph * 2))) continue;
        fn(p[0] + px, p[1] + py, d / r, R);
      }
    };
    CLEAR = [];
    // ---- 各區 ----
    Object.keys(SD.AREA).forEach((id) => {
      const A = SD.AREA[id], P = patchOf(id); let p = posOf(id); if (!p) return;
      const sd = hash(id), tn = A.far ? 0.55 : 1, k = A.k;
      POLY = P ? Object.assign({ r0: A.r, rx: (P.box[2] - P.box[0]) / 2, ry: (P.box[3] - P.box[1]) / 2 }, P) : null;
      if (P) p = [P.cx, P.cy]; else CLEAR.push([p[0], p[1], IG ? IG.mult(id) : 1]);   // 大片的地方本身就是畫，不留白
      if (k === 'field') {
        scatter(p, A.r, 2.6, sd, (x, y, d, R) => { if (d > 0.25 && R() < 0.75) add({ k: 'dikes', x, y, s: 2.0 + R() * 0.9, a: (R() - 0.5) * 0.5, seed: sd + x * 7, tone: tn, clr: 1 }, [12, 32], 1); });
        // DEV-ART2-h：不是柳岸水鄉——村鎮邊上是雜木與枯樹，外圍一圈柵與望樓、一處義塚（邊地的樣子）
        scatter(p, A.r * 1.1, 1.6, sd + 1, (x, y, d, R) => { if (R() < 0.22) { const dead = R() < 0.35; add(dead ? { k: 'snag', x, y, s: 0.8 + R() * 0.3, seed: sd + y * 13, tone: tn * 0.85, clr: 1 } : { k: 'tree', t: 'leaf', x, y, s: 0.8 + R() * 0.3, seed: sd + y * 13, tone: tn, clr: 1 }, [12, 32]); } });
        if (!P) [0.6, 2.2, 4.1].forEach((a, i) => add({ k: i === 1 ? 'yizhong' : 'palisade', x: p[0] + Math.cos(a + sd % 3) * A.r * 1.05, y: p[1] + Math.sin(a + sd % 3) * A.r * 0.8, s: Math.min(3, A.r * 0.3), seed: sd + 40 + i, tone: tn, clr: 1, br: 4 }, [8, 32]));
        scatter(p, A.r, 0.9, sd + 2, (x, y, d, R) => { if (R() < 0.4) add({ k: 'grass', x, y, s: 0.25, seed: sd + x * 3 + y, tone: tn, clr: 1 }, NEAR, 1); });
        if (A.smoke) [[-1.7, -0.6], [1.6, -1.1]].forEach((o, i) => add({ k: 'smoke', x: p[0] + o[0], y: p[1] + o[1], s: 1.2, seed: sd + i }, [6, 32], 3));
      } else if (k === 'pass') {
        add({ k: 'peak', x: p[0] - 0.6, y: p[1] - 1.6, w: 3.4, h: 2.8, tone: 0.8, seed: sd }, ALL);
        add({ k: 'peak', x: p[0] + 0.9, y: p[1] + 3.4, w: 3.8, h: 2.6, tone: 0.85, seed: sd + 1 }, ALL);
        add({ k: 'peak', x: p[0] - 2.4, y: p[1] - 2.2, w: 2.4, h: 1.8, tone: 0.55, seed: sd + 2 }, [6, 32]);
      } else if (k === 'heath') {
        scatter(p, A.r, 0.8, sd, (x, y, d, R) => { if (R() < 0.5) add({ k: 'grass', x, y, s: 0.3, seed: sd + x * 5 + y, tone: 0.8, clr: 1 }, [16, 32], 1); });
        scatter(p, A.r, 1.6, sd + 1, (x, y, d, R) => { if (d > 0.3) add({ k: 'dry', x, y, s: 1.4, seed: sd + x + y * 3, tone: 0.7, clr: 1 }, MIDN, 1); });
        add({ k: 'tree', t: 'leaf', x: p[0] + 1.5, y: p[1] - 1, s: 1.1, seed: sd + 9, tone: 0.9, clr: 1 }, MIDN);
      } else if (k === 'snag') {
        add({ k: 'snag', x: p[0] + 0.9, y: p[1] - 0.6, s: 1.2, seed: sd, tone: 0.9, clr: 1 }, MIDN);
        add({ k: 'snag', x: p[0] - 0.8, y: p[1] - 0.9, s: 0.9, seed: sd + 1, tone: 0.75, clr: 1 }, MIDN);
        [[0.4, -1.9], [0.9, -2.2], [-0.2, -2.4]].forEach((o, i) => add({ k: 'crow', x: p[0] + o[0], y: p[1] + o[1], s: 0.14, seed: sd + i, clr: 1 }, [16, 32], 3));
      } else if (k === 'grove') {
        const ty = (y) => clamp(0.55 + 0.45 * ((y - (p[1] - A.r)) / (2 * A.r)), 0.5, 1);   // 後排淡、前排濃
        scatter(p, A.r, 1.15, sd, (x, y, d, R) => add({ k: 'tree', t: 'mass', x, y, s: 1.7 + R() * 0.5, seed: sd + x * 31 + y, tone: ty(y) }, FARM));
        scatter(p, A.r, 0.5, sd + 1, (x, y, d, R) => add({ k: 'tree', t: R() < 0.35 ? 'pine' : 'leaf', x, y, s: 1.0 + R() * 0.4, seed: sd + x * 17 + y * 3, tone: ty(y), clr: 1 }, MID));
        scatter(p, A.r, 0.36, sd + 2, (x, y, d, R) => add({ k: 'tree', t: R() < 0.3 ? 'pine' : 'leaf', x, y, s: 0.45 + R() * 0.25, seed: sd + x * 19 + y * 7, tone: ty(y), clr: 1 }, NEAR));
        [[-1.5, -1.6, 3.2], [1.2, 0.9, 2.8]].forEach((o, i) => add({ k: 'mist', x: p[0] + o[0], y: p[1] + o[1], rx: o[2], ry: 0.55, a: 0.7, seed: sd + i, br: 3.5 }, [6, 32]));
      } else if (k === 'kiln') {
        [[1.2, -0.5, 1.7], [-1.4, -0.2, 1.3], [0.2, -1.5, 1.1]].forEach((o, i) => add({ k: 'kiln', x: p[0] + o[0], y: p[1] + o[1], s: o[2], seed: sd + i, tone: 0.95, clr: 1 }, [4, 32]));
        scatter(p, A.r, 0.75, sd + 3, (x, y, d, R) => { if (d > 0.35 && R() < 0.5 && y > p[1]) add({ k: 'grave', x, y, s: 0.35, seed: sd + x * 3 + y, clr: 1 }, [12, 32]); });
        scatter(p, A.r, 1.3, sd + 4, (x, y, d, R) => { if (d > 0.3) add({ k: 'dry', x, y, s: 1.2, seed: sd + x + y, tone: 0.8, clr: 1 }, MIDN, 1); });
      } else if (k === 'mine') {
        const pits = [[p[0] - 1.4, p[1] + 0.3]].concat((A.pits || []).map((q) => inAreaAt(q, id)).filter(Boolean));
        [[-2.8, -1.0, 3.4, 2.4], [2.4, -1.4, 2.8, 1.9], [-0.4, 2.6, 3.6, 2.2]].forEach((o, i) => add({ k: 'peak', x: p[0] + o[0], y: p[1] + o[1], w: o[2], h: o[3], ochre: 1, tone: 0.85, seed: sd + i }, [4, 32]));
        if (POLY) scatter(p, A.r, 2.9, sd + 6, (x, y, d, R) => { if (d > 0.18 && R() < 0.8) add({ k: 'peak', x, y, w: 2.4 + R() * 1.8, h: 1.3 + R() * 1.5 * (1 - d * 0.5), ochre: 1, tone: 0.6 + 0.3 * (1 - d), seed: sd + x * 13 + y }, [4, 32]); });   // 一整片禿嶺
        pits.forEach((q, i) => {
          const x = q[0] + (i ? 0 : 0), y = q[1];
          add({ k: 'pit', x, y, s: i ? (POLY ? 0.85 : 0.55) : POLY ? 1.6 : 0.85, seed: sd + 10 + i, clr: i || POLY ? 0 : 1 }, [6, 32]);
          if (i) add({ k: 'track', x: (x + p[0]) / 2, y: (y + p[1]) / 2, a: [p[0], p[1] + 0.4], b: [x, y], br: Math.hypot(x - p[0], y - p[1]) / 2 + 0.5 }, [16, 32], 1);
        });
        scatter(p, A.r, 1.2, sd + 5, (x, y, d, R) => { if (d > 0.3) add({ k: 'dry', x, y, s: 1.1, seed: sd + x * 7 + y, c: 'ink', tone: 0.7, clr: 1 }, MIDN, 1); });
      } else if (k === 'marsh') {
        // DEV-ART2-f：一整片的沼：幾塊大的死水（中間）、小水窪、枯樹；水光只在水窪之間（不鋪滿）
        const big = [], wet = (x, y) => big.some((q) => Math.hypot((x - q[0]) / q[2], (y - q[1]) / (q[2] * 0.4)) < 1.05);
        const clump = (x, y) => (POLY ? Math.sin(x * 0.55 + sd % 7) * Math.sin(y * 0.8 + sd % 5) : 1);   // 蘆葦一叢一叢長，不鋪滿
        if (POLY) scatter(p, A.r, 4.2, sd + 8, (x, y, d, R) => { if (d < 0.75 && R() < 0.7) { const s0 = 1.8 + R() * 1.8; big.push([x, y, s0]); add({ k: 'pool', x, y, s: s0, seed: sd + x * 3 + y * 7 }, [4, 32], 0); } });
        scatter(p, A.r, 1.6, sd, (x, y, d, R) => { if (!wet(x, y)) add({ k: 'pool', x, y, s: 0.7 + R() * 0.7, seed: sd + x + y * 3 }, [6, 32], 0); });
        scatter(p, A.r * 1.05, 0.7, sd + 1, (x, y, d, R) => { if (R() < (POLY ? 0.3 : 0.6)) add({ k: 'shimmer', x, y, s: 1 + R() * 1.4, seed: sd + x * 5 + y, tone: tn }, MIDN, 1); });
        scatter(p, A.r, 1.4, sd + 2, (x, y, d, R) => add({ k: 'shimmer', x, y, s: 2.6 + R() * 1.5, seed: sd + x + y * 9, tone: tn }, FARM, 1));
        scatter(p, A.r, 0.95, sd + 3, (x, y, d, R) => { if (R() < 0.7 && !wet(x, y) && (d > 0.6 || clump(x, y) > 0.2)) add({ k: 'reed', x, y, s: 0.75, seed: sd + x * 11 + y, tone: tn, clr: 1 }, MID); });
        scatter(p, A.r, 0.48, sd + 4, (x, y, d, R) => { if (R() < 0.6 && !wet(x, y) && (d > 0.6 || clump(x, y) > 0.2)) add({ k: 'reed', x, y, s: 0.5 + R() * 0.15, seed: sd + x * 13 + y * 5, tone: tn, clr: 1 }, NEAR); });
        if (POLY) scatter(p, A.r, 2.4, sd + 7, (x, y, d, R) => { if (d > 0.12 && R() < 0.5) add({ k: 'snag', x, y, s: 1.1 + R() * 1.1, seed: sd + x * 17 + y, tone: 0.75 * tn }, [8, 32]); });   // 水澤裡的枯樹
      } else if (k === 'gate') {   // 關卡：路從兩座小山之間穿過，拉近有一排柵欄
        add({ k: 'peak', x: p[0] - 0.5, y: p[1] - 1.5, w: 2.4, h: 1.5, tone: 0.75 * tn, seed: sd }, [8, 32]);
        add({ k: 'peak', x: p[0] + 0.6, y: p[1] + 2.6, w: 2.6, h: 1.4, tone: 0.8 * tn, seed: sd + 1 }, [8, 32]);
        add({ k: 'stakes', x: p[0], y: p[1] + 0.9, s: 1.6, seed: sd + 2, tone: tn }, [16, 32], 1);
      } else if (k === 'ferry') {   // 渡口：一片水、水光、蘆葦、伸進水裡的棧板
        add({ k: 'pool', x: p[0] + 0.3, y: p[1] + 1.4, s: 2.2, seed: sd }, [6, 32], 0);
        scatter(p, A.r, 0.7, sd + 1, (x, y, d, R) => { if (y > p[1] + 0.4 && R() < 0.6) add({ k: 'shimmer', x, y, s: 1 + R(), seed: sd + x + y, tone: tn }, MIDN, 1); });
        scatter(p, A.r, 0.9, sd + 2, (x, y, d, R) => { if (R() < 0.5) add({ k: 'reed', x, y, s: 0.55, seed: sd + x * 3 + y, tone: tn, clr: 1 }, [12, 32]); });
        add({ k: 'pier', x: p[0] + 0.9, y: p[1] + 0.9, s: 1.4, seed: sd + 3, tone: tn }, [12, 32], 1);
      } else if (k === 'tomb') {   // 荒墳：墳丘、枯樹、枯筆
        scatter(p, A.r, 0.7, sd, (x, y, d, R) => { if (d > 0.3 && R() < 0.55) add({ k: 'grave', x, y, s: 0.38, seed: sd + x * 3 + y, clr: 1 }, [12, 32]); });
        add({ k: 'snag', x: p[0] + 1.3, y: p[1] - 0.8, s: 1, seed: sd + 1, tone: tn, clr: 1 }, MIDN);
        scatter(p, A.r, 1.3, sd + 2, (x, y, d, R) => { if (d > 0.3) add({ k: 'dry', x, y, s: 1.2, seed: sd + x + y, tone: 0.8 * tn, clr: 1 }, MIDN, 1); });
      } else if (k === 'abyss') {
        add({ k: 'abyss', x: p[0] + 0.3, y: p[1] - 1.2, s: 1.9, seed: sd }, [4, 32]);
      } else if (k === 'mound') {
        add({ k: 'mound', x: p[0] - 0.6, y: p[1] - 0.9, s: 2, seed: sd }, [4, 32]);
      } else if (k === 'bone') {
        scatter(p, A.r, 1.7, sd, (x, y, d, R) => { if (d > 0.25) add({ k: 'hump', x, y, s: 1.8 + R() * 0.9, seed: sd + x + y, tone: 0.9, clr: 1 }, [4, 32]); });
        scatter(p, A.r, 1.5, sd + 9, (x, y, d, R) => add({ k: 'dry', x, y, s: 2.2, seed: sd + x * 5 + y, tone: 0.55 }, FARM, 1));
        scatter(p, A.r, 1.0, sd + 1, (x, y, d, R) => add({ k: 'dry', x, y, s: 1.2 + R() * 0.5, seed: sd + x * 3 + y, tone: 0.85, clr: 1 }, MIDN, 1));
        scatter(p, A.r, 0.7, sd + 2, (x, y, d, R) => { if (R() < 0.35) add({ k: 'bone', x, y, s: 0.55, seed: sd + x * 7 + y, clr: 1 }, [12, 16], 1); });
        scatter(p, A.r, 0.5, sd + 3, (x, y, d, R) => { if (R() < 0.25) add({ k: 'bone', x, y, s: 0.24 + R() * 0.12, seed: sd + x * 9 + y * 5, clr: 1 }, NEAR, 1); });
        scatter(p, A.r, 1.9, sd + 4, (x, y, d, R) => { if (R() < 0.5) add({ k: 'tracks', x, y, s: 0.7, a: R() * 3, seed: sd + x + y * 11, clr: 1 }, NEAR, 1); });
      } else if (k === 'rift') {
        add({ k: 'crack', x: p[0] - 2.3, y: p[1] + 2.1, s: 4.2, a: -0.6, seed: sd }, ALL);
        scatter(p, A.r, 0.9, sd + 1, (x, y, d, R) => { if (d > 0.45 && R() < 0.35) add({ k: 'crack', x, y, s: 0.5 + R() * 0.4, a: R() * 3, seed: sd + x + y }, NEAR, 1); });
        scatter(p, A.r, 1.4, sd + 2, (x, y, d, R) => { if (d > 0.3) add({ k: 'dry', x, y, s: 1.2, seed: sd + x * 3 + y, c: 'ink', tone: 0.8, clr: 1 }, MIDN, 1); });
      }
    });
    // ---- DEV-ART2-g：各區之間的地方不再在這裡撒（整張大陸照地形分塊畫，見 js/ink_land.js 的 marksIn）----
    // ---- 山脈：沿走向排峰，主峰最高；遠的一排淡；山腳一抹霧 ----
    // DEV-ART2-f：原本的山脈（原座標）換到水墨座標，再加上拉開後多出來的地方的山（RANGES_INK，水墨座標）
    SD.RANGES.map((G) => Object.assign({}, G, { spine: G.spine.map((q) => XY(q[0], q[1])), main: XY(G.main[0], G.main[1]) })).concat(SD.RANGES_INK || []).forEach((G) => {
      const sp = G.spine, segs = []; let Ltot = 0;
      for (let i = 1; i < sp.length; i++) { const l = Math.hypot(sp[i][0] - sp[i - 1][0], sp[i][1] - sp[i - 1][1]); segs.push(l); Ltot += l; }
      const at = (t) => { let L = t * Ltot; for (let i = 0; i < segs.length; i++) { if (L <= segs[i] || i === segs.length - 1) { const u = Math.min(1, L / segs[i]); return [sp[i][0] + (sp[i + 1][0] - sp[i][0]) * u, sp[i][1] + (sp[i + 1][1] - sp[i][1]) * u]; } L -= segs[i]; } return sp[sp.length - 1]; };
      const dx0 = Math.abs(sp[sp.length - 1][0] - sp[0][0]), dy0 = Math.abs(sp[sp.length - 1][1] - sp[0][1]), dl = Math.hypot(dx0, dy0) || 1;
      const R = rnd(hash(G.id)), n = Math.max(2, Math.round(Ltot / Math.hypot(G.w * 0.5 * dx0 / dl, G.h * 0.75 * dy0 / dl)));   // 南北走向的山排疏一點，不疊成一根柱
      for (let i = 0; i <= n; i++) {
        const q = at(i / n), dm = Math.hypot(q[0] - G.main[0], q[1] - G.main[1]), f = 0.42 + 0.58 * Math.exp(-Math.pow(dm / (Ltot * 0.3), 2)), h = G.h * f * (0.85 + R() * 0.3);
        const vert = dy0 > dx0, x = q[0] + (vert ? (i % 2 ? 0.3 : -0.3) * G.w : (R() - 0.5) * G.w * 0.25), y = q[1] + (R() - 0.5) * 0.8 + h * 0.05;
        add({ k: 'peak', x, y, w: G.w * (0.75 + R() * 0.45) * (0.7 + 0.3 * f), h, tone: G.tone * (0.8 + 0.2 * f) * (vert ? 0.55 + 0.45 * i / n : 1), ochre: G.ochre, seed: hash(G.id + i), br: G.w + h }, f > 0.75 || G.h * f > 4 ? ALL : [4, 32]);
        if (!G.back && !G.ochre && i % 2 === 0) add({ k: 'peak', x: x + (R() - 0.5) * G.w * 0.6, y: y + G.h * 0.22, w: G.w * 0.55, h: h * 0.35, tone: G.tone, seed: hash(G.id + 'f' + i) }, [8, 32]);
        if (i % 2 === 1 && !G.ochre) add({ k: 'mist', x, y: y + 0.3, rx: G.w * 1.1, ry: G.h * 0.16, a: 0.75, seed: i, br: G.w * 1.2 }, ALL);
      }
    });
    // ---- DEV-ART2-f：溪流、雲霧 ----
    (SD.STREAMS || []).forEach((rv) => {
      let p = []; rv.p.forEach((q, i) => { if (!i) { p.push(q.slice()); return; } const a = rv.p[i - 1], dx = q[0] - a[0], dy = q[1] - a[1], l = Math.hypot(dx, dy) || 1; for (let t = 1; t <= 4; t++) { const u = t / 4, m = Math.sin(u * Math.PI) * Math.sin(i * 2.1 + t * 1.7 + hash(rv.id) % 7) * l * 0.12; p.push([a[0] + dx * u - dy / l * m, a[1] + dy * u + dx / l * m]); } });   // 溪要彎：每段中間往兩側擺一點
      for (let k = 0; k < 3; k++) { const o = [p[0]]; for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1]; o.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } o.push(p[p.length - 1]); p = o; }
      const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]);
      add({ k: 'river', x: (Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2, y: (Math.min.apply(null, ys) + Math.max.apply(null, ys)) / 2, p, w: rv.w, seed: hash(rv.id), br: Math.max(Math.max.apply(null, xs) - Math.min.apply(null, xs), Math.max.apply(null, ys) - Math.min.apply(null, ys)) / 2 + 2 }, [4, 32], 0);
    });
    (SD.MISTS || []).forEach((q, i) => add({ k: 'mist', x: q[0], y: q[1], rx: q[2], ry: q[3], a: 0.8, seed: i, br: q[2] + 1 }, [4, 24], 3));
    // ---- 河（DEV-ART2-g：js/ink_land.js 加了彎、長出支流；主流寬窄有變化，彎的外側偶爾一塊沙洲）----
    LD.rivers().forEach((rv) => {
      const p = rv.p, xs = p.map((q) => q[0]), ys = p.map((q) => q[1]);
      add({ k: rv.main ? 'river' : 'brook', x: (Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2, y: (Math.min.apply(null, ys) + Math.max.apply(null, ys)) / 2, p, w: rv.w, seed: hash(rv.id), vary: 1, br: Math.max(Math.max.apply(null, xs) - Math.min.apply(null, xs), Math.max.apply(null, ys) - Math.min.apply(null, ys)) / 2 + 2 }, rv.main ? [0.5, 32] : [1.3, 32], 0);
      if (!rv.main) return;
      for (let i = 30; i < p.length - 30; i += 46) {   // 沙洲與兩岸的蘆葦、柳
        const a = p[i - 1], b = p[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, sd = (i >> 1) % 2 ? 1 : -1, nx = -dy / l * sd, ny = dx / l * sd;
        if ((i / 46 | 0) % 3 === 0) add({ k: 'bar', x: p[i][0] + nx * rv.w * 0.6, y: p[i][1] + ny * rv.w * 0.6, s: rv.w * 2.4, a: Math.atan2(dy, dx), seed: hash(rv.id + i) }, [8, 32], 1);
        add({ k: (i / 46 | 0) % 2 ? 'snag' : 'reed', x: p[i][0] + nx * (rv.w + 1.6), y: p[i][1] + ny * (rv.w + 1.6), s: 0.8, seed: hash(rv.id + 'b' + i), tone: 0.8, clr: 1 }, [8, 32]);   // DEV-ART2-h：岸邊是蘆葦與枯樹，不是柳
      }
    });
    // ---- 路上的地景（有名字、只能看；名字是 js/ui_world.js 的 DOM 小字）----
    LD.landmarks().forEach((o) => { if (o.k === 'rivername' || o.k === 'rangename') return; add({ k: 'lm', t: o.k, x: o.x, y: o.y, s: 1.6, seed: hash(o.id), br: 3, lmid: o.id }, [Math.max(o.minZ, 6), 32], 3); });
    // ---- 題字、印、方位、摺痕 ----
    const I = SD.INK, tq = XY(I.title.x, I.title.y), sq = XY(I.seal.x, I.seal.y), cq = XY(I.compass.x, I.compass.y);
    add({ k: 'title', x: tq[0], y: tq[1], text: I.title.text, sub: I.title.sub, size: I.title.size, br: 12 }, [I.title.minZ, I.title.maxZ || 32], 4);   // DEV-ART2-c：中倍率以上改成 DOM 的角落題款（js/ui_world.js）
    add({ k: 'seal', x: sq[0], y: sq[1], text: I.seal.text, size: I.seal.size, seed: 3, br: 2 }, [I.title.minZ, I.title.maxZ || 32], 4);
    add({ k: 'compass', x: cq[0], y: cq[1], br: 2 }, [I.compass.minZ, I.compass.maxZ], 4);
    I.folds.x.forEach((x) => add({ k: 'fold', x: XY(x, 140)[0], y: IH / 2, v: 1, br: 9999 }, ALL, 5));
    I.folds.y.forEach((y) => add({ k: 'fold', x: IW / 2, y: XY(199, y)[1], v: 0, br: 9999 }, ALL, 5));
    return out;
  }
  // 點的圖示與名字底下留一塊乾淨的地（螢幕像素：圖示 38px、名字與「→小地點」一行在下方）
  // DEV-ART2-f：留白跟著小景的規模（大城留一大塊、地標留一小塊）
  function cleared(m, z) { const sc = z >= 24 ? 1.6 : z >= 16 ? 1.25 : z >= 12 ? 1 : 0.7; for (let i = 0; i < CLEAR.length; i++) { const k = CLEAR[i][2] * sc, dx = (m.x - CLEAR[i][0]) * z / k, dy = ((m.y - CLEAR[i][1]) * z - 16 * k) / k; if (dx * dx / 900 + dy * dy / 1764 < 1) return true; } return false; }

  // ======================= 算圖：兩張快取（目前的視角、整片大陸的遠景），分段算 =======================
  const MG = SD.PERF.margin;
  let P = null, SHADER = null, TEXS = null, front = null, back = null, far = null, job = null, raf = 0, EL = null;
  // 一張快取＝一張 RenderTexture：著色器先畫進去，筆墨畫在共用的畫布上、最後也蓋進同一張（顯示時只有一個四邊形）
  let CV = null, CVT = null, CVS = null, SCR = null, SCRS = null;   // SCR：要調色時先畫在這張，再經色彩矩陣蓋進快取
  function slot(m) {
    const w = MW + 2 * m, h = MH + 2 * m, res = ST.app().renderer.resolution;
    const rt = P.RenderTexture.create({ width: w, height: h, resolution: res }), c = new P.Sprite(rt);
    c.visible = false;
    if (!CV) { CV = document.createElement('canvas'); CV.width = Math.round((MW + 2 * MG) * res); CV.height = Math.round((MH + 2 * MG) * res); CVT = P.Texture.from(CV); CVS = new P.Sprite(CVT); SCR = P.RenderTexture.create({ width: MW + 2 * MG, height: MH + 2 * MG, resolution: res }); SCRS = new P.Sprite(SCR); }
    return { m, w, h, res, rt, c, view: null, mood: null };
  }
  function setup() {
    if (SHADER) return;
    P = window.PIXI; TEXS = dataTextures(); MARKS = genMarks();
    const st = SD.INK.stains.map((q) => { const c = XY(q[0], q[1]); return [c[0], c[1], q[2] * IG.K]; });
    SHADER = P.Shader.from({ gl: { vertex: VS, fragment: FS }, resources: { inkU: { uView: { value: [IW / 2, IH / 2, 1, 0], type: 'vec4<f32>' }, uHalf: { value: [HX, HY], type: 'vec2<f32>' }, uTsz: { value: [TW * GS, TH * GS], type: 'vec2<f32>' }, uSt0: { value: st[0], type: 'vec3<f32>' }, uSt1: { value: st[1], type: 'vec3<f32>' }, uSt2: { value: st[2], type: 'vec3<f32>' } }, uData: TEXS[0].source, uData2: TEXS[1].source, uData3: TEXS[2].source, uData4: TEXS[3].source, uData5: TEXS[4].source, uData6: TEXS[5].source, uData7: TEXS[6].source, uData8: TEXS[7].source } });
    front = slot(MG); back = slot(MG); far = slot(0);
    const G = ST.layer('ground'); G.addChild(far.c, front.c, back.c);
  }
  // DEV-ART2-h：世界的現況（匪勢、紅霧潮、獸潮、時疫、季節…，js/ui_world_ink3.js 讀）也算進「調色鍵」：狀態變了才重畫，沒變就用快取
  const XS = () => window.SHL_INKSTATE || null, MK = () => ST.moodKey() + '#' + (XS() ? XS().key() : '');
  const same = (a, b) => !!a && !!b && Math.abs(a.cx - b.cx) < 1e-3 && Math.abs(a.cy - b.cy) < 1e-3 && Math.abs(a.z - b.z) < 1e-6;
  function place(s, V) {
    if (!s.view) { s.c.visible = false; return; }
    const B = s.view, k = V.z / B.z, wx0 = B.cx - (HX + s.m) / B.z, wy0 = B.cy - (HY + s.m) / B.z;
    s.c.scale.set(k); s.c.position.set((wx0 - V.cx) * V.z + HX, (wy0 - V.cy) * V.z + HY);
    if (s === far) s.c.visible = !covers(front, V);   // 目前這張蓋滿畫面就不用再墊遠景（省一次填滿）
  }
  function covers(s, V) {
    if (!s.view) return false;
    const B = s.view, k = V.z / B.z, x0 = (B.cx - (HX + s.m) / B.z - V.cx) * V.z + HX, y0 = (B.cy - (HY + s.m) / B.z - V.cy) * V.z + HY;
    return x0 <= 0.5 && y0 <= 0.5 && x0 + s.w * k >= MW - 0.5 && y0 + s.h * k >= MH - 0.5;
  }
  function start(s, V) {
    const v = { cx: V.cx, cy: V.cy, z: V.z }, inV = (m) => v.z >= m.z0 && v.z <= m.z1 && Math.abs(m.x - v.cx) * v.z < HX + s.m + m.br * v.z && Math.abs(m.y - v.cy) * v.z < HY + s.m + m.br * v.z;
    // DEV-ART2-g：各區的筆墨（MARKS）＋整張大陸照地形分塊的筆畫（只取視野內的塊；沒算過的塊在 'gen' 那一段分幾幀算）
    const hw = (HX + s.m) / v.z + 4, hh = (HY + s.m) / v.z + 4, keys = LD.chunksIn(v.cx - hw, v.cy - hh, v.cx + hw, v.cy + hh + 3, v.z);
    const f = ST.moodFilter();
    const x = XS(), extra = x ? x.marks(v, inV) : [];   // DEV-ART2-h：照世界現況加的筆畫（只畫）
    return { s, v, phase: 'gen', keys, ki: 0, acc: MARKS.filter(inV).concat(extra), inV, y: 0, rows: Math.round(48 / s.res), list: null, drawn: [], i: 0, ms: 0, t0: performance.now(), mood: MK(), ws: x ? x.ws() : null, f, tgt: f ? SCR : s.rt };
  }
  // 一段工作（約 chunkMs）：先著色器一條一條橫帶，再筆墨照順序畫，最後上傳貼圖、換上去
  function work(J, budget) {
    const s = J.s, t0 = performance.now(), R = ST.app().renderer;
    if (J.phase === 'gen') {
      while (J.ki < J.keys.length) { const c = J.keys[J.ki++], L1 = LD.chunk(c[0], c[1], c[2]); for (let k = 0; k < L1.length; k++) if (J.inV(L1[k])) J.acc.push(L1[k]); if (performance.now() - t0 > budget) break; }
      if (J.ki >= J.keys.length) { J.list = J.acc.sort((a, b) => a.ord - b.ord || a.y - b.y || a.x - b.x); J.acc = null; J.phase = 'base'; }
      J.ms += performance.now() - t0;
      return false;
    }
    if (J.phase === 'base') {
      const u = SHADER.resources.inkU.uniforms; u.uView[0] = J.v.cx; u.uView[1] = J.v.cy; u.uView[2] = J.v.z; u.uHalf[0] = HX + s.m; u.uHalf[1] = HY + s.m;
      const y1 = Math.min(s.h, J.y + J.rows);
      const geo = new P.Geometry({ attributes: { aPosition: [0, J.y, s.w, J.y, s.w, y1, 0, y1] }, indexBuffer: [0, 1, 2, 0, 2, 3] }), mesh = new P.Mesh({ geometry: geo, shader: SHADER });
      R.render({ container: mesh, target: J.tgt, clear: J.y === 0 });
      const gl = R.gl, px = new Uint8Array(4); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);   // 等顯示卡做完，才量得準
      mesh.destroy(); geo.destroy();
      const dt = performance.now() - t0; J.ms += dt;
      if (ST.fx) J.rows = clamp(Math.round(J.rows * budget / Math.max(1, dt)), 16, s.h);   // fx=0 時橫帶固定高度：分界不隨機器快慢變，畫出來逐像素一樣
      J.y = y1; if (J.y >= s.h) { J.phase = 'brush'; J.g = CV.getContext('2d'); J.g.setTransform(1, 0, 0, 1, 0, 0); J.g.clearRect(0, 0, CV.width, CV.height); J.g.setTransform(s.res, 0, 0, s.res, 0, 0); }
      return false;
    }
    if (J.phase === 'brush') {
      const g = J.g, z = J.v.z; VIEWB = { cx: J.v.cx, cy: J.v.cy, hx: HX + s.m, hy: HY + s.m }; WS.now = J.ws;
      while (J.i < J.list.length) {
        const m = J.list[J.i++];
        if (m.clr && cleared(m, z)) continue;
        J.drawn.push(m);
        try { DRAW[m.k](g, (m.x - J.v.cx) * z + HX + s.m, (m.y - J.v.cy) * z + HY + s.m, m, z, s.w, s.h); } catch (e) { if (window.console) console.warn('[水墨輿圖] 畫不出 ' + m.k, e); }
        if (performance.now() - t0 > budget) break;
      }
      J.ms += performance.now() - t0;
      if (J.i >= J.list.length) J.phase = 'upload';
      return false;
    }
    CVT.source.update(); CVS.width = MW + 2 * MG; CVS.height = MH + 2 * MG;
    R.render({ container: CVS, target: J.tgt, clear: false });
    if (J.f) { SCRS.filters = [J.f]; R.render({ container: SCRS, target: s.rt, clear: true }); }
    ST.bakeWeather(s.rt, s.w, s.h);
    // 第 6 層「光」：黃昏與夜裡，城鎮與營地一圈暖光（調色之後才蓋，不會被壓暗）
    const ph = (J.mood || '').split('|')[0];
    if (ph === 'night' || ph === 'dusk') {
      const gs = ST.glow(), k = clamp(J.v.z / 10, 0.5, 2.2);
      Object.keys(SD.AREA).forEach((id) => { const A = SD.AREA[id], p = posOf(id); if (!p || ['field', 'pass'].indexOf(A.k) < 0) return; gs.position.set((p[0] - J.v.cx) * J.v.z + HX + s.m, (p[1] - J.v.cy) * J.v.z + HY + s.m); gs.width = gs.height = 90 * k; gs.alpha = ph === 'night' ? 0.55 : 0.3; R.render({ container: gs, target: s.rt, clear: false }); });
    }
    s.view = J.v; s.mood = J.mood; s.drawn = J.drawn; J.ms += performance.now() - t0;
    return true;
  }
  function pump() {
    raf = 0;
    const J = job; if (!J || !EL) return;   // DEV-ART2-g：輿圖收起來（在鎮上、地方場景）就先停，下次打開輿圖（frame）再接著畫
    let done = false;
    try { done = work(J, SD.PERF.chunkMs); } catch (e) { job = null; ST.fail('水墨底圖畫不出來', e); return; }
    if (done) {
      job = null;
      if (J.s !== far) { const t = front; front = back; back = t; front.c.visible = true; back.c.visible = false; back.view = null; ST.stats.base = J.ms; }
      if (LASTV && same(DRAWN, LASTV)) redraw();
      // 目前的視角畫好之後，空閒時把整片大陸的遠景也畫起來
      if ((!far.view || far.mood !== MK()) && J.s !== far) job = start(far, { cx: IW / 2, cy: IH / 2, z: ZFAR });
    }
    if (job) raf = requestAnimationFrame(pump);
  }
  let LASTV = null, DRAWN = null;
  // 拖曳與縮放途中不碰 WebGL：只把上一次畫好的畫布用 CSS 平移縮放（交給瀏覽器合成，跟原本的瓦片一樣便宜）；停下來才真的畫
  function cssMove(V) {
    const c = ST.app().canvas, D = DRAWN; if (!D) return;
    const k = V.z / D.z, tx = HX * (1 - k) + (D.cx - V.cx) * V.z, ty = HY * (1 - k) + (D.cy - V.cy) * V.z;
    c.style.transformOrigin = '0 0'; c.style.transform = 'translate(' + tx.toFixed(2) + 'px,' + ty.toFixed(2) + 'px) scale(' + k.toFixed(5) + ')';
  }
  function redraw() { const c = ST.app().canvas; c.style.transform = ''; place(far, LASTV); place(front, LASTV); if (window.SHL_MAP_STAND) window.SHL_MAP_STAND.place(LASTV); ST.render(); DRAWN = LASTV; }   // DEV-ART2-c：立牌跟著底圖一起擺（只在視角停下時）
  function frame(V, rest) {
    if (!ST.ready() || !EL) return;
    setup();
    LASTV = { cx: V.cx, cy: V.cy, z: V.z };
    if (job && job.s === back && !same(job.v, LASTV)) job = null;     // 視角又動了：剛才那張不用畫完
    if (!rest && DRAWN) { cssMove(LASTV); return; }
    redraw();
    if (rest && (!same(front.view, LASTV) || front.mood !== MK()) && !(job && job.s === back)) { if (job && job.s === far) far.view = null; job = start(back, LASTV); }
    if (job && !raf) raf = requestAnimationFrame(pump);
  }

  // ======================= 對 js/ui_world.js 的接口 =======================
  ST.subscribe(() => {
    const el = EL, M = window.SHL_WMAP; if (M && M.inkSync) M.inkSync();
    slowNote(el);
  });
  // 太慢退回時在輿圖右上提示一次（DEV-ART2-d：舞台可能在鎮上就先載入、先失敗，輿圖打開時才提示）
  function slowNote(el) { if (ST.slow() && el) ST.note(el, '水墨輿圖在這台電腦算圖太慢，已改用像素地圖（選單可再打開）'); }
  window.SHL_WMAP_INK = {
    on: () => ST.on(),                                // 用水墨（載入中也算：版面從第一次重繪就照新規則）
    wanted: () => ST.wanted(),
    status: () => ST.status(),                         // off／loading／ready／failed
    why: () => ST.why(),
    toggle: () => ST.toggle(),
    ensure() { ST.ensure(); },
    TRAIL_Z,
    mount(el) { EL = el; if (ST.ready()) ST.mount(el); },
    unmount() { EL = null; DRAWN = null; if (window.SHL_MAP_STAND) window.SHL_MAP_STAND.clear(); ST.unmount(); },
    frame, slowNote,
    _k: { DRAW, brush, dab, puff, poly, line, quad, rnd, C, INKC, GREEN, OCHRE, WATER, VERM, PAPERC, BONEC, BROWN, openAt, WS, posS: (p, z) => posS(p, z) },   // DEV-ART2-g：js/ui_world_ink2.js 往 DRAW 加畫法用
    busy: () => !!job || (ST.ready() && !!EL && !!LASTV && (!same(front && front.view, LASTV) || front.mood !== MK())),   // 測試用：底圖還在畫
    posOf,
    drawn: () => DRAWN,                               // DEV-ART2-c：畫布上這一張是照哪個視角畫的（拖曳途中畫布用 CSS 移動，趕路小人照這個算畫布座標）
    _t: { ground: groundAt, marks: () => MARKS, view: () => front && front.view, far: () => far && far.view, cache: () => [front, back, far].filter(Boolean).map((q) => [q.w, q.h, q.res]), drawn: () => (front && front.drawn) || [], kinds: DRAW },   // cache：DEV-ART2-f 快取貼圖的大小（跟畫面一樣大＋邊，不隨大陸變大）
  };
})();
