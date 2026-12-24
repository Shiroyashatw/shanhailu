'use strict';
/* V2-8E 起霧：render.js nightLife 原本畫霧的那一段搬到這裡（xeFog）。
 * 濃度：往回看 XE.RAMP 分鐘的天況取平均（xeDens），所以起霧、散霧都慢慢來；只跟時刻有關，換圖、讀檔直接就是該有的濃度。
 * 三層：貼地的霧帶（慢）、飄過的霧團（快、大）、離你越遠越白的一層（xeVeil）；高山（崑崙、三危）的霧團從下往上漫。
 * 晨靄：春秋清晨，有水的圖只在水邊有一層薄的（純畫面，不算起霧）。
 * 貼圖都是預先畫好的像素塊，不透明度分幾級；每一圈只貼圖。 */
const XE = { RAMP: 25, THIN: .6, BLOCK: 2, MAX: 1.2, SEE: 17, SEE_K: 10, SEE_MIN: 5, LAW: 5, LEASH: 2 };
const XE_HIGH = new Set(['kunlun', 'sanwei']);

/* ---------- 濃度與看得多遠 ---------- */
let XE_K = '', XE_V = 0, XE_WK = '';
// 每一分鐘是不是霧：問天況不便宜，算過的留著（換圖、換局、天況變了就重來）
const XE_WX = new Map();
function xeAtMin(t) {
  let v = XE_WX.get(t);
  if (v === undefined) { const w = SHL_TIME.weatherHere(t); XE_WX.set(t, v = w === 'heavyfog' ? 1 : w === 'fog' ? XE.THIN : 0); }
  return v;
}
// 這一刻、這張圖的濃度 0–1.2：霧 .6、大霧 1，再乘那張圖的倍率（MAPS[圖].fog）；室內圖、地城是 0
function xeDens() {
  if (!S || !outdoors()) return 0;
  const k = S.t + CUR_MAP + wxNow(); if (k === XE_K) return XE_V;
  XE_K = k; const wk = [CUR_MAP, S.seed, wxNow()].join(); if (wk !== XE_WK || XE_WX.size > 300) { XE_WX.clear(); XE_WK = wk; }
  let s = 0; for (let i = 0; i < XE.RAMP; i++) s += xeAtMin(S.t - i);
  return (XE_V = Math.min(XE.MAX, s / XE.RAMP * (MAPS[CUR_MAP].fog || 1)));
}
// 看得清楚幾格：薄霧 11、大霧 7；沒有霧就不限
function xeSight() { const d = xeDens(); return d < .1 ? Infinity : Math.max(XE.SEE_MIN, Math.round(XE.SEE - XE.SEE_K * d)); }
// 大霧的玩法效果（潛行、甩開追兵）；ACT_FAST 下照 wx.js 的規矩，沒開 WX_FORCE 就關著
const xeThick = () => outdoors() && wxLive() && SHL_TIME.weatherHere(S.t) === 'heavyfog';
// 晨靄的濃淡 0–1：春秋 04:30 起、07–08 時散
function xeDawn(wx) {
  const hh = (S.t % 1440) / 60; if ((SEASON !== 0 && SEASON !== 2) || (wx !== 'clear' && wx !== 'overcast') || hh < 4.5 || hh >= 8) return 0;
  return xeWet().n < 60 ? 0 : Math.min(1, hh - 4.5, 8 - hh);
}

/* ---------- 起霧了、霧散了：時間在同一張圖上往前走才說 ---------- */
let XE_ON = null;   // { s 哪一局, m 哪張圖, on 有沒有霧 }：換圖、讀檔後第一拍只記下、不說
{ const W0 = worldStep; worldStep = function () {
  const r = W0.apply(this, arguments); if (!S || S.over || !wxLive()) return r;
  const m = mapId(), on = xeDens() > .02;
  if (XE_ON && XE_ON.s === S && XE_ON.m === m && XE_ON.on !== on && outdoors() && !P._away) log(on ? '起霧了。' : '霧散了。');
  XE_ON = { s: S, m, on }; return r;
}; }

/* ---------- 哪裡濃：水邊、沼澤濃，鎮裡淡（每張圖、每次地變了算一次） ---------- */
let XE_WET = null;
function xeWet() {
  if (XE_WET && XE_WET.key === GROUND && AM_KEY === GROUND) return XE_WET;
  const w = new Uint8Array(MW * MH); let n = 0;
  for (let k = 0; k < MW * MH; k++) if (AM_CAT && (AM_CAT[k] === AM_C.WATER || AM_CAT[k] === AM_C.ICE)) {
    n++; const x = k % MW, y = (k / MW) | 0;
    for (let b = Math.max(0, y - 2); b <= Math.min(MH - 1, y + 2); b++) for (let a = Math.max(0, x - 2); a <= Math.min(MW - 1, x + 2); a++) w[K(a, b)]++;
  }
  return (XE_WET = { key: AM_KEY === GROUND ? GROUND : null, w, n });
}
// 世界座標（像素）那一點的份量；mist：只算水邊
function xeAt(px, py, mist) {
  const x = clamp(Math.round(px / 16), 0, MW - 1), y = clamp(Math.round(py / 16), 0, MH - 1), wet = Math.min(1, xeWet().w[K(x, y)] / 10);
  return mist ? wet : (inTown(x, y) ? .5 : .8) + wet * .5;
}

/* ---------- 貼圖 ---------- */
const XE_ART = {}, XE_RGB = '232,239,244';
// 一團像素霧：幾個圓疊成的雲形，外淡內濃分三級，底下平一點
function xePuff(key, w, h, n, seed) {
  if (XE_ART[key]) return XE_ART[key];
  const [c, g] = mkc(w, h), B = XE.BLOCK, C = [];
  // 中間大、兩頭小，左右疊著一半以上，連成一條雲
  for (let i = 0; i < n; i++) { const u = (i + .5) / n, big = .55 + .45 * Math.sin(u * Math.PI), rx = Math.min(w * .3, w / n * 1.5) * big, ry = h * .5 * big * (.8 + h2(i, 1, seed) * .2); C.push([rx + u * (w - 2 * rx), h * (.52 + (h2(i, 2, seed) - .5) * .12), rx, ry]); }
  for (let y = 0; y < h; y += B) for (let x = 0; x < w; x += B) {
    // 上面一朵一朵、底下收平
    let v = 0; for (const [cx, cy, rx, ry] of C) v = Math.max(v, 1 - Math.hypot((x + 1 - cx) / rx, (y + 1 - cy) / ry * (y > cy ? 1.5 : 1)));
    const a = v > .42 ? .8 : v > .2 ? .58 : v > .03 ? .3 : 0; if (a) R(g, `rgba(${XE_RGB},${a})`, x, y, B, B);
  }
  return (XE_ART[key] = c);
}
// 遠處泛白的一層：以你為中心，濃度分 20 級各畫一張；邊緣用雜訊推成一朵一朵的
let XE_FLD = null; const XE_VEIL = new Map();
function xeVeil(d) {
  const B = XE.BLOCK, w = VW, h = VH, key = Math.round(d * 20);
  if (!XE_FLD || XE_FLD.w !== w || XE_FLD.h !== h) {
    const f = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const dx = (x - w / 2) * B / 16, dy = (y - h / 2) * B / 16;
      f[y * w + x] = Math.hypot(dx, dy) + (vnoise(x / 26, y / 18, 4801) - .5) * 3.4 + (vnoise(x / 9, y / 7, 4802) - .5) * 1.2;
    }
    XE_FLD = { w, h, f }; XE_VEIL.clear();
  }
  if (XE_VEIL.has(key)) return XE_VEIL.get(key);
  const [c, g] = mkc(w, h), im = g.createImageData(w, h), q = im.data, rgb0 = XE_RGB.split(',').map(Number), v = key / 20, see = Math.max(XE.SEE_MIN, XE.SEE - XE.SEE_K * v), top = Math.min(.86, .3 + .55 * v), L = 12;
  for (let i = 0; i < w * h; i++) {
    const t = clamp((XE_FLD.f[i] - see * .45) / (see * .95), 0, 1), a = Math.round(t * L) / L * top;
    q[i * 4] = rgb0[0]; q[i * 4 + 1] = rgb0[1]; q[i * 4 + 2] = rgb0[2]; q[i * 4 + 3] = a * 255;
  }
  g.putImageData(im, 0, 0); if (XE_VEIL.size > 6) XE_VEIL.delete(XE_VEIL.keys().next().value);
  XE_VEIL.set(key, c); return c;
}
// 燈外面的光暈：一圈一圈往外淡
function xeHalo(rgb0, r) {
  const k = 'h' + rgb0 + r; if (XE_ART[k]) return XE_ART[k];
  const [c, g] = mkc(r * 2, r * 2), B = XE.BLOCK;
  for (let y = 0; y < r * 2; y += B) for (let x = 0; x < r * 2; x += B) {
    const z = Math.ceil((1 - Math.hypot(x + 1 - r, y + 1 - r) / r) * 8); if (z > 0) R(g, `rgba(${rgb0},${z * .045})`, x, y, B, B);
  }
  return (XE_ART[k] = c);
}

/* ---------- 畫 ---------- */
let XE_C = null, XE_G = null, XE_DX = 0, XE_NOW = 0, XE_LK = '';
// 一層會飄的霧團：世界上排成格子、位置打散，往右移了 off、往上移了 up；a(畫面 y, 世界 x, 世界 y) 給濃淡
function xeLayer(ims, gw, gh, off, up, seed, a) {
  const w = ims[0].width, h = ims[0].height;
  for (let j = Math.floor((camy + up - h) / gh) - 1; j * gh - up < camy + VH; j++) for (let i = Math.floor((camx - off - w) / gw) - 1; i * gw + off < camx + VW; i++) {
    const x = Math.round(i * gw + h2(i, j, seed) * gw + off), y = Math.round(j * gh + h2(i, j, seed + 1) * gh - up), sx = x - camx, sy = y - camy;
    if (sx > VW || sy > VH || sx + w < 0 || sy + h < 0) continue;
    const v = a(sy + h / 2, x + w / 2, y + h / 2); if (v < .04) continue;
    XE_G.globalAlpha = Math.min(1, v); XE_G.drawImage(ims[(h2(i, j, seed + 2) * ims.length) | 0], sx, sy);
  }
  XE_G.globalAlpha = 1;
}
// 把霧畫到自己的畫布上：霧帶、霧團、挖掉屋裡、遠處的白、夜色
function xeCloud(now, na, d, dawn, pp) {
  const wd = AM_WD, dt = clamp(now - XE_NOW, 0, 100) / 1000; XE_NOW = now;
  XE_DX += dt * (wd.dx || .5) * (3 + wd.lv * 4);
  const g = XE_G, high = XE_HIGH.has(CUR_MAP), up = now / 1000, px = P.x * 16 + 8, py = P.y * 16 + 8, bands = [xePuff('b0', 104, 18, 7, 4810), xePuff('b1', 80, 14, 6, 4811), xePuff('b2', 128, 20, 8, 4812)];
  g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, VW, VH);
  // 你身邊那一圈的霧團淡一點，人才看得清楚
  const near = (x, y) => Math.min(1, .15 + Math.hypot(x - px, (y - py) * 1.3) / 130);
  if (dawn) xeLayer(bands, 62, 22, XE_DX * .5, 0, 4820, (sy, x, y) => dawn * .85 * xeAt(x, y, 1) * near(x, y));
  else {
    xeLayer(bands, 88, 34, XE_DX, 0, 4821, (sy, x, y) => d * .8 * xeAt(x, y) * near(x, y));
    const big = [xePuff('p0', 150, 56, 7, 4813), xePuff('p1', 116, 46, 6, 4814)];
    // 高山：雲從山下往上漫，畫面越下面越濃
    if (high) xeLayer(big, 124, 58, XE_DX * .8, up * 7, 4822, (sy, x, y) => d * .85 * clamp(sy / VH * 1.3, 0, 1) * near(x, y));
    else xeLayer(big, 190, 96, XE_DX * 3, 0, 4823, (sy, x, y) => d * .7 * xeAt(x, y) * near(x, y));
  }
  // 房子裡沒有霧：霧團不進屋；你待的那間連遠處的白也擦掉
  const x0 = camx >> 4, y0 = camy >> 4, x1 = (camx + VW) >> 4, y1 = (camy + VH) >> 4, mine = inb(P.x, P.y) ? BIN[K(P.x, P.y)] : -1;
  const wipe = (only) => { for (let y = Math.max(0, y0); y <= Math.min(MH - 1, y1); y++) for (let x = Math.max(0, x0), s = -1; x <= Math.min(MW, x1 + 1); x++) {
    const b = x < MW && x <= x1 ? BIN[K(x, y)] : -1, on = b >= 0 && (!only || b === mine);
    if (on && s < 0) s = x; else if (!on && s >= 0) { g.clearRect(s * 16 - camx, y * 16 - camy, (x - s) * 16, 16); s = -1; }
  } };
  wipe(false);
  if (!dawn) {
    const v = xeVeil(d), B = XE.BLOCK; g.imageSmoothingEnabled = false;
    g.drawImage(v, Math.round(pp[0] * 16 + 8 - camx - VW * B / 2), Math.round(pp[1] * 16 + 6 - camy - VH * B / 2), VW * B, VH * B);
    if (mine >= 0) wipe(true);
  }
  if (na > .02) { g.globalCompositeOperation = 'source-atop'; R(g, `rgba(34,46,82,${Math.min(.8, na * 1.12)})`, 0, 0, VW, VH); }
}
function xeFog(now, hh, na, wx) {
  // 大雪的白茫：照舊
  if (wx === 'blizzard') xeSnow(now);
  const d = xeDens(), dawn = d > .1 ? 0 : xeDawn(wx); if (d < .02 && !dawn) return;
  if (!XE_C || XE_C.width !== VW || XE_C.height !== VH) { [XE_C, XE_G] = mkc(VW, VH); XE_LK = ''; }
  // 霧飄得慢：鏡頭與人沒動時 60 毫秒重畫一次就夠
  const pp = rpos(P, now), key = [camx, camy, pp[0], pp[1], S.t, CUR_MAP, wx].join();
  if (key !== XE_LK || now - XE_NOW > 60 || now < XE_NOW) { XE_LK = key; xeCloud(now, na, d, dawn, pp); }
  vg.drawImage(XE_C, 0, 0);
  if (!dawn) xeLamps(now, na, d);
}
// 燈、火盆、窗光外面的光暈：位置照 render.js lighting；現在該亮的燈照 amb_town.js
function xeLamps(now, na, d) {
  vg.globalCompositeOperation = 'lighter';
  const put = (cx, cy, r, c, a) => { r = Math.round(r / 8) * 8; if (cx < -r || cy < -r || cx > VW + r || cy > VH + r) return; vg.globalAlpha = Math.min(1, a); vg.drawImage(xeHalo(c, r), Math.round(cx) - r, Math.round(cy) - r); };
  const k = Math.min(1, d) * (.4 + na * .6), keep = typeof atLampsFilter === 'function' && !window.AT_OFF ? atLampsFilter(now) : LIGHTS;
  for (const L of keep) { const s = OBJSPR[L.o]; put(L.x * 16 + (s && s.w > 16 && OB[K(L.x, L.y)] === L.o ? s.ox + s.w / 2 : 8) - camx, L.y * 16 + (L.o === O.LAMP ? -8 : 4) - camy, clamp(L.r * 12, 24, 48), L.c || '255,170,80', k * (1 + Math.sin(now / 420 + L.x * 3) * .08)); }
  if (NIGHT) BLD.forEach((b, i) => { if (LIT[i]) for (const w of b.wins) put(w[0] * 16 + 8 - camx, w[1] * 16 + 10 - camy, 24, '255,170,80', k * .8); });
  vg.globalAlpha = 1; vg.globalCompositeOperation = 'source-over';
}
function xeSnow(now) {
  const amt = .14 * (MAPS[CUR_MAP].fog || 1); if (amt <= .01) return;
  R(vg, `rgba(222,232,240,${amt * .45})`, 0, 0, VW, VH);
  const span = MW * 16 + 400;
  for (let i = 0; i < 26; i++) {
    const r = 70 + h2(i, 4, 60) * 70, cx = ((h2(i, 1, 60) * span + now * (.004 + h2(i, 2, 60) * .005)) % span) - 200 - camx, cy = h2(i, 3, 60) * MH * 16 - camy;
    if (cx < -r * 1.7 || cx > VW + r * 1.7 || cy < -r || cy > VH + r) continue;
    vg.save(); vg.translate(cx, cy); vg.scale(1.7, .55); const gr = vg.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, `rgba(228,236,242,${amt})`); gr.addColorStop(1, 'rgba(228,236,242,0)'); vg.fillStyle = gr; vg.fillRect(-r, -r, r * 2, r * 2); vg.restore();
  }
}

/* ---------- 鎮上的人霧天的話（lines.js 的當地句庫；大霧的鍵接在霧前面，大霧天先挑大霧的） ---------- */
const XE_TALK = {
  wild: { 'wx.fog': '窯煙跟霧攪在一塊，分不清哪個是哪個。|霧裡聞得到柴味，就是快到窯口了。|早上曬的坯又白曬了，潮得能捏出水。|水井邊霧最重，打水的留神腳下。',
    'wx.heavyfog': '燈籠外頭一圈毛邊，這霧真大。|三步外是誰？出個聲。|孩子們今天只准在廣場玩。' },
  guandao: { 'wx.fog': '關牆上看下去，底下像鋪了一床棉被。|過關的車都停著，等霧散了再走。|守關的一早敲了三回鑼，怕人走岔。|山口的霧，太陽一曬就往上跑。',
    'wx.heavyfog': '關門只開半扇，看清臉才放行。|這種天牽馬走，別騎。|牆頭的火盆都看不見了，只剩一團光。' },
  zhenxi: { 'wx.fog': '城裡難得起霧，黃土都不揚了。|皮子掛出去一早上，反倒更潮。|城樓只看得見一個尖。|霧一來，烤餅的香味傳得特別遠。',
    'wx.heavyfog': '白虎營今天不放箭，靶子都看不見。|跑馬場關了，馬不肯往白的地方跑。|城門口點了四盞大燈，還是只看見光。' },
  zhenbei: { 'wx.fog': '霧掛在鬍子上，一會兒就結霜。|冰牆不見了，像沒蓋過一樣。|霧天暖棚裡最好，湯多熱一鍋。|晨鼓聽得見，鼓樓看不見。',
    'wx.heavyfog': '巡牆的都繫了繩，一個牽一個。|這霧白得跟雪地連成一片，別出城。|家家門口掛盞燈，好讓人摸回來。' },
  zhendong: { 'wx.fog': '渠上全是霧，過橋的先咳一聲。|海上的霧爬進城來了，衣服收一收。|白牆都化在霧裡，只剩一排青瓦。|霧天潮氣重，紙鋪的門都關著。',
    'wx.heavyfog': '船都沒出去，碼頭上靜得很。|走路貼著牆走，別掉渠裡。|橋頭那盞燈今天不熄，給人認路用。' },
  zhennan: { 'wx.fog': '霧裡悶，扇子搧出來的都是水。|竹林那頭白茫茫的，像蒸籠掀了蓋。|果子上全是水珠，看著倒新鮮。|太陽一出來就散，坐著等一等吧。',
    'wx.heavyfog': '燈籠一串串浮在霧裡，倒是好看。|這麼大的霧，夜市怕是要冷清了。|銅器都蒙了一層水氣，擦不完。' }
};
for (const m in XE_TALK) { const B = LN_REG[m] || (LN_REG[m] = {}), T = lnBook(XE_TALK[m]); for (const k in T) B[k] = (B[k] || []).concat(T[k]); }
