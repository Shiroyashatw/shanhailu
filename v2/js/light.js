'use strict';
/* V2-8W 光影：render.js 的 lighting 原本畫的那一段搬到這裡（xwLight）；貼圖在 art_light.js。
 * 做法：一張光圖（天色鋪底、燈疊上去）用 multiply 蓋到畫面上，再補一層很淡的底光與燈暈。疊在一起的燈會更亮，不會蓋掉。
 * 天色只跟時刻、季節、天候有關（xwSky）；看不看得見、野獸察覺這些規則照舊問 render.js 的 nightAlpha，這裡不改。
 * 只是畫面：不改 S、P，不用 rnd()。 */
// 天色：[幾點, r, g, b]，乘在畫面上（255 是原色），中間直線過渡。夜裡偏藍紫、清晨粉橘、黃昏金
const XW_KEYS = [[0, 104, 113, 158], [4.5, 104, 113, 158], [5.5, 176, 154, 196], [6.25, 255, 222, 212], [7.25, 255, 242, 228], [8.5, 255, 255, 255],
  [16, 255, 255, 255], [17.5, 255, 243, 206], [18.6, 255, 230, 166], [19.3, 254, 208, 168], [20, 198, 164, 190], [21, 104, 113, 158], [24, 104, 113, 158]];
// 春夏秋冬各再乘一點：夏暖、秋金、冬清冷
const XW_SEASON = [[255, 253, 250], [255, 252, 242], [255, 249, 236], [238, 250, 255]];
// 夜裡的底光（加上去的，全黑的地方也帶一點藍）、沒指定光色的燈、沒指定光色的火
const XW_LIFT = [5, 8, 24], XW_WARM = '255,170,70', XW_EMBER = '255,128,48';
// 原本在各圖 fx 裡另外疊一圈光的燈，光色收到這裡（art_qigong、art_sanshen、art_zhaoyao、home_dongshan）
const XW_LAMPC = { QG_LAMP: '255,200,110', SS3_LAMP: '200,240,244', ZY_LAMP: '255,140,90', ZY_BOARD: '255,140,90', HM_HS_LAMP: '110,190,255' };
const XW_FIRE = new Set(['kiln', 'forge', 'med', 'cook', 'camp', 'brazier']);
// lights：這一圈畫了哪些燈 [世界 x, 世界 y, 半徑, 光色]（像素）；wins：落地的窗光有幾塊（測試看）
const XW = { lights: [], wins: 0 };

const xwNight = () => nightAlpha() / .68;
function xwSky(hh, se, wx) {
  let i = 1; while (XW_KEYS[i][0] < hh) i++;
  const a = XW_KEYS[i - 1], b = XW_KEYS[i], t = (hh - a[0]) / (b[0] - a[0]), c = [1, 2, 3].map(j => a[j] + (b[j] - a[j]) * t);
  // 陰雨雪天的晨昏沒那麼濃；雪夜地上反光，亮一點、偏藍白
  const day = 1 - Math.max(0, Math.min(1, (166 - c[0]) / 62)), lum = c[0] * .3 + c[1] * .59 + c[2] * .11;
  if (WXTINT[wx]) for (let j = 0; j < 3; j++) c[j] += (lum - c[j]) * .5 * day;
  if (wx === 'snow' || wx === 'blizzard') { const n = 1 - day; c[0] += 14 * n; c[1] += 24 * n; c[2] += 30 * n; }
  return c.map((v, j) => Math.round(Math.min(255, v) * XW_SEASON[se][j] / 255));
}
let XW_OC = null;
function xwLampC(L) {
  if (L.c) return L.c;
  if (!XW_OC) { XW_OC = {}; for (const n in XW_LAMPC) XW_OC[O[n]] = XW_LAMPC[n]; }
  return XW_OC[L.o] || (xwFire(L) ? XW_EMBER : XW_WARM);
}
// 火才會閃：灶、爐、窯、營火、火盆，勢力的火盆與火把；燈籠、油燈穩穩的
const xwFire = (L) => { const f = FDS_OF(L.o); return f ? /brazier|torch/.test(FDS_SET[f[0]].lamp) : XW_FIRE.has(atCls()[L.o]); };
// 照在地上的顏色：光色摻一半白，不然東西的原色會不見
const XW_PALE = new Map();
function xwPale(c) { let p = XW_PALE.get(c); if (!p) XW_PALE.set(c, p = c.split(',').map(v => Math.round(+v + (255 - v) * .5)).join()); return p; }
// 窗外是哪一邊；窗外那格是牆或別間屋子就沒有落地的光
function xwWinDir(b, x, y) {
  const d = y === b.y + b.h - 1 ? 's' : y === b.y ? 'n' : x === b.x ? 'w' : x === b.x + b.w - 1 ? 'e' : ''; if (!d) return '';
  const [dx, dy] = FDS_DIR[d]; return inb(x + dx, y + dy) && BIN[K(x + dx, y + dy)] < 0 ? d : '';
}

function xwLight(now, pp) {
  const nk = xwNight(), wx = wxNow(), sky = xwSky((S.t % 1440) / 60, SEASON, wx), base = `rgb(${sky})`;
  XW.lights.length = 0; XW.wins = 0;
  if (nk < .01) { if (Math.min(...sky) < 254) { vg.globalCompositeOperation = 'multiply'; R(vg, base, 0, 0, VW, VH); vg.globalCompositeOperation = 'source-over'; } return; }
  lg.globalCompositeOperation = 'source-over'; lg.globalAlpha = 1; R(lg, base, 0, 0, VW, VH);
  // 霧裡的光暈歸 fog.js（xeLamps），這裡的燈暈跟著霧淡掉，不疊兩層
  const glow = [], fogK = 1 - .8 * Math.min(1, xeDens());
  const put = (g, c, x, y, r, a) => { g.globalAlpha = a; g.drawImage(xwGlow(c, r), Math.round(x) - r, Math.round(y) - r); };
  const lamp = (cx, cy, r, c, a, ga) => { if (cx < -r || cy < -r || cx > VW + r || cy > VH + r) return false; put(lg, xwPale(c), cx, cy, r, a * nk); if (ga) glow.push([c, cx, cy, Math.round(r * .75), ga * nk]); return true; };
  BLD.forEach((b, bi) => {
    if (!LIT[bi] || (b.x + b.w) * 16 < camx - 32 || b.x * 16 > camx + VW + 32 || (b.y + b.h) * 16 < camy - 32 || b.y * 16 > camy + VH + 32) return;
    // 有人醒著的屋子：裡頭一層淡淡的暖色
    lg.globalAlpha = .22 * nk; R(lg, 'rgb(255,214,160)', b.x * 16 - camx, b.y * 16 - camy, b.w * 16, b.h * 16);
    for (const [x, y] of b.wins) {
      const cx = x * 16 + 8 - camx, cy = y * 16 + 6 - camy; if (!lamp(cx, cy, 26, XW_WARM, .85, .1)) continue;
      const d = xwWinDir(b, x, y); if (!d) continue;
      const h = XW_WIN / 2, px = Math.round(d === 'e' ? cx + 8 : d === 'w' ? cx - 8 - XW_WIN : cx - h), py = Math.round(d === 's' ? cy + 10 : d === 'n' ? cy - 18 - XW_WIN : cy + 2 - h);
      lg.globalAlpha = .85 * nk; lg.drawImage(xwWinPatch('255,218,150', d), px, py); glow.push([d, px, py, 0, .34 * nk]); XW.wins++;
    }
  });
  for (const L of LIGHTS) {
    // 寬的物件從正中亮，不是從左邊那格
    const s = OBJSPR[L.o], wx0 = L.x * 16 + (s && s.w > 16 && OB[K(L.x | 0, L.y | 0)] === L.o ? s.ox + s.w / 2 : 8), wy0 = L.y * 16 + (L.o === O.LAMP ? -8 : 4);
    const fire = xwFire(L), br = fire ? Math.sin(now / 330 + L.x * 3) * .6 + Math.sin(now / 137 + L.y * 5) * .4 : 0, r = Math.round(L.r * 17.5 + br * 1.5), c = xwLampC(L);
    if (lamp(wx0 - camx, wy0 - camy, r, c, .9 + br * .06, (fire ? .36 : c === XW_WARM ? .14 : .22) * (1 + br * .12))) XW.lights.push([wx0, wy0, r, c]);
  }
  // 厭火人的火苗髮（art_race.js）
  if (XJR_GLOW.t === now) for (const [cx, cy] of XJR_GLOW.a) lamp(cx, cy, 22, '255,130,50', .8, .2);
  // 你身邊：空手是一圈柔柔的月色，提燈、火把照得遠、是暖的（dun.js lightVal）
  const lv = lightVal(), cx = pp[0] * 16 + 8, cy = pp[1] * 16 + 6, pr = Math.round((3.1 + lv) * 17.5);
  if (lv) { put(lg, xwPale(XW_WARM), cx - camx, cy - camy, pr, .92 * nk); glow.push([XW_WARM, cx - camx, cy - camy, Math.round(pr * .6), .1 * nk]); XW.lights.push([cx, cy, pr, XW_WARM]); }
  else put(lg, '222,224,240', cx - camx, cy - camy, pr, .88 * nk);
  vg.globalCompositeOperation = 'multiply'; vg.drawImage(lightC, 0, 0);
  vg.globalCompositeOperation = 'lighter'; R(vg, `rgb(${XW_LIFT.map(v => Math.round(v * nk))})`, 0, 0, VW, VH);
  for (const [c, x, y, r, a] of glow) if (r) put(vg, c, x, y, r, a * fogK); else { vg.globalAlpha = a * fogK; vg.drawImage(xwWinPatch('255,218,150', c), x, y); }
  vg.globalAlpha = 1; vg.globalCompositeOperation = 'source-over';
}

/* ---------- 濕地上的反光 ---------- */
// 離得最近的燈照到這一點多少（0–1）與是哪一盞
function xwNear(x, y) { let b = 0, L = null; for (const l of XW.lights) { const a = 1 - Math.hypot(l[0] - x, l[1] - y) / l[2]; if (a > b) { b = a; L = l; } } return [b, L]; }
function xwWet(now, wx, x0, y0, x1, y1) {
  if (wx !== 'rain' && wx !== 'downpour') return;
  // 被人、下面兩格的東西擋住的地面不畫，光點才不會蓋在他們身上
  const nk = xwNight(), who = new Set([P, ...S.ents].filter(e => !e.dead && e.x >= x0 && e.x <= x1).map(e => K(e.x, e.y)));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const h = h2(x, y, 8231), k = K(x, y); if (h > .42 || OB[k] || OB[k + MW] || OB[k + MW * 2] || who.has(k) || who.has(k + MW) || BIN[k] >= 0 || atWater(k)) continue;
    const px = x * 16 + 2 + ((h * 997 | 0) % 9), py = y * 16 + 3 + ((h * 3571 | 0) % 10), tw = .6 + .4 * Math.sin(now / 420 + h * 90), [a, L] = xwNear(px, py), w = 3 + ((h * 211 | 0) % 3);
    const c = L ? xwPale(L[3]) : '206,220,242', al = ((L ? .16 + a * .75 * nk : .16) * tw).toFixed(3);
    R(vg, `rgba(${c},${al})`, px - camx, py - camy, w, 1); R(vg, `rgba(${c},${(al * .6).toFixed(3)})`, px + 1 - camx, py + 2 - camy, w - 2, 1);
  }
}

/* ---------- 影子：人、寵物、立著的東西（樹、旗、牌樓、燈柱）；render.js 在地面之後、東西之前叫 ---------- */
const XW_TALL = new Map();
// 高過 26 像素、寬 48 以內、會擋路的才算；回寬度，不算的回 0
function xwTall(o) {
  let w = XW_TALL.get(o); if (w !== undefined) return w;
  const s = OBJSPR[o]; w = s && s.w && s.w <= 48 && 16 - s.oy >= 26 && ODEF[o] && ODEF[o].b ? s.w : 0; XW_TALL.set(o, w); return w;
}
// 太陽的影子：[往哪邊拉多長 -1–1, 多深]；早上往西、黃昏往東，正午短；陰天淡、雨雪霧沒有
function xwSun(hh, wx) {
  const a = Math.max(0, Math.min(1, hh - 5.75, 19.25 - hh)) * (wx === 'clear' ? .26 : wx === 'overcast' ? .09 : 0), s = Math.max(-1, Math.min(1, (hh - 12.25) / 6.25));
  return [s * Math.abs(s), a];
}
function xwShadows(now, x0, y0, x1, y1) {
  if (!outdoors()) return;
  const nk = xwNight(), [sl, sa] = xwSun((S.t % 1440) / 60, wxNow());
  if (sa < .02 && nk < .1) return;
  // cx、by：腳下的世界座標；w：身寬；inn：在屋裡（只有燈的影子）
  const put = (cx, by, w, inn) => {
    let dx = sl, a = inn ? 0 : sa, dy = 0;
    if (nk > .1) { const [n, L] = xwNear(cx, by); a = 0; if (L) { const x = cx - L[0], y = by - L[1], d = Math.hypot(x, y); if (d > 9) { a = Math.min(.26, n * .5) * nk; dx = x / d * .7; dy = y / d; } } }
    if (a < .02) return;
    const m = Math.abs(dx), ww = Math.round(w * (.85 + m * .75)), hh = Math.max(4, Math.min(9, Math.round(w * .3))) + (dy > .5 ? 2 : 0);
    vg.globalAlpha = a; vg.drawImage(xwOval(ww, hh), Math.round(cx + dx * w * .55 - ww / 2) - camx, Math.round(by - hh / 2 + dy * 3) - camy);
  };
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const k = K(x, y), o = OB[k], w = o && BIN[k] < 0 && !atWater(k) ? xwTall(o) : 0; if (w) put(x * 16 + OBJSPR[o].ox + w / 2, y * 16 + 14, w, false); }
  const man = (e) => { if (e.dead || e.down || e.st === 's' || e.x < x0 || e.x > x1 || e.y < y0 || e.y > y1) return; const p = rpos(e, now); put(p[0] * 16 + 8, p[1] * 16 + 15, 11, BIN[K(e.x, e.y)] >= 0); };
  for (const e of S.ents) man(e); man(P); for (const e of pwDrawList()) man(e);
  vg.globalAlpha = 1;
}
