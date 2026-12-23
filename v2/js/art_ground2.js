'use strict';
/* V2-6C 地面的交界與水（第 46 批）：地是一格一格的，交界照格子畫就是一階一階的直角。這裡在四個格心之間內插，
 * 讓交界變成圓滑的線，再照離岸幾像素畫岸線、崖邊、冰唇。只改畫：GR、OB 一格都不動；石板、木板、屋裡這些人造的地照格子不動。
 * dcField：某一像素屬於哪種地、離交界多遠（art.js groundPass 與下面共用）。
 * dcGround(g, g2)：render.js renderGround 在 M.ground、floorPass 之後叫一次；g 畫完抄到 g2，水另外畫第二格。整張圖預先畫好，不在每一幀做。
 * dcEdge(k, d)：amb.js 岸邊的動態水線照同一條岸線走。 */
const DC_F = {
  t: 0, q: [0, 0, 0, 0], w: [0, 0, 0, 0], x: [0, 0], y: [0, 0],
  // 離 f 這一類的邊界幾像素（正的在裡面，最多 8）；f 在北邊是正、在南邊是負、左右是 0
  of(f) { let s = 0; for (let i = 0; i < 4; i++) if (f(this.q[i])) s += this.w[i]; return (s - .5) * 16; },
  up(f) { return (f(this.q[0]) ? 1 : 0) + (f(this.q[1]) ? 1 : 0) - (f(this.q[2]) ? 1 : 0) - (f(this.q[3]) ? 1 : 0); }
};
// ok 以外的地當成自己（人造的地不咬人、也不被咬）；ex、ey：另外的抖動（草邊的草尖）；same：兩種地要不要當同一種
function dcField(px, py, tx, ty, t, ok, ex, ey, same) {
  const F = DC_F, a = (px + ex + (dcN8(px, py, 21) - .5) * 7 - 7.5) / 16, b = (py + ey + (dcN8(px, py, 22) - .5) * 7 - 7.5) / 16, x0 = Math.floor(a), y0 = Math.floor(b), u = a - x0, v = b - y0;
  F.x[0] = x0; F.x[1] = x0 + 1; F.y[0] = y0; F.y[1] = y0 + 1;
  for (let i = 0; i < 4; i++) { const x = clamp(x0 + (i & 1), 0, MW - 1), y = clamp(y0 + (i >> 1), 0, MH - 1), n = GR[y * MW + x]; F.q[i] = ok(n) ? n : t; F.w[i] = (i & 1 ? u : 1 - u) * (i >> 1 ? v : 1 - v); }
  if (F.q[0] === F.q[1] && F.q[0] === F.q[2] && F.q[0] === F.q[3]) { F.i = 0; F.t = F.q[0]; return F.t; }
  let best = -1, bw = -1, bi = 0;
  for (let i = 0; i < 4; i++) {
    let s = 0; for (let j = 0; j < 4; j++) if (F.q[j] === F.q[i] || (same && same(F.q[j], F.q[i]))) s += F.w[j];
    if (s > bw + 1e-6 || (s > bw - 1e-6 && F.w[i] > F.w[bi])) { bw = s; best = F.q[i]; bi = i; }
  }
  F.t = best; F.i = bi; return best;
}
const dcIds = (s) => s.split(' ').map((n) => G[n]).filter((v) => v !== undefined);
// 天然的地：交界要圓。同一排的彼此已經在自己的檔裡咬在一起，這裡當同一種
const DC_NAT = new Map();
['GRASS DGRASS PATH SAND FSG_SHADE FSG_ROOTG', 'WATER', 'LOESS STEPPE TAMP SCREE FORD', 'XBCRACK', 'XBSLOPE', 'FRMUD', 'DEEP', 'SHALLOW', 'MUD', 'DRY', 'BONEG', 'ZZEARTH ZZGRAVE',
  'DH_SNOW', 'DH_ICE', 'DH_THIN', 'DH_SOIL', 'HYN_SNOW', 'HYN_PACK', 'HYN_RIM', 'HYN_SOIL', 'SW3_SNOW SW3_SCREE SW3_MOSS SW3_PATH', 'SW3_SEA', 'SW3_CHASM', 'SW3_SPIRE',
  'GY2_ROCK GY2_GRASS GY2_SOIL', 'GY2_CLOUD', 'GY2_CHASM', 'GY2_POOL', 'QG_SAND QG_GRASS QG_FOREST', 'QG_REEF', 'ZY_GRASS ZY_FOREST', 'ZY_SAND', 'ZY_MIGU', 'ZY_HERB', 'ZY_YARD', 'ZY_ROCK',
  'SS3_SAND SS3_GRASS', 'SS3_DIRT', 'YZU_ASH YZU_BASALT YZU_SCORCH YZU_CRUST', 'YZU_LAVAG', 'YZU_ORE', 'QK_LEAF QK_MOSS', 'FSG_DIRT', 'ZD_SHORE', 'ZD_DEAD',
  'ZN2_RED', 'ZN2_SLOPE', 'ZN2_SHALE', 'ZN2_TERR ZN2_TERRW', 'DSWITHER'].forEach((r, i) => dcIds(r).forEach((g) => DC_NAT.set(g, i)));
const DC_SWAMP = new Set(dcIds('DEEP SHALLOW MUD DRY BONEG'));
const dcSwampMap = () => /^(fuzhao|zhangze|heishui)$/.test(CUR_MAP);   // 沼澤：水邊沒有白沫；水與泥的交界 swampGround 已經咬好了（黑水渡整張重新上色過，要再圓一次）
const dcWet = (g) => g === G.WATER || g === G.DEEP || g === G.SHALLOW;
const DC_DECK = new Set(dcIds('BRIDGE BOARD ZD_ARCH ZD_LOWBR QG_PLANK ZY_PLANK SS3_PLANK'));   // 架在水上的：底下還是水，不算岸
const dcWetB = (g) => dcWet(g) || DC_DECK.has(g);
// 低下去的地貼著高地的邊：[族, 北邊有高地時由外往裡的顏色…, 其他邊的顏色…, 高地那一側壓暗多少]
const DC_LIP = (() => {
  const L = new Map(), put = (names, top, side, land) => { const s = new Set(dcIds(names)); for (const g of s) L.set(g, { f: (q) => s.has(q), top: top.map(rgb), side: side.map(rgb), land }); };
  put('DH_ICE DH_THIN', ['#f4f9fc', '#f4f9fc', '#d2e6ee'], ['#eaf4f8', '#d2e6ee'], .92);
  put('GY2_CLOUD GY2_CHASM', ['#c8b48c', '#a08c66', '#8a7a5a', '#8a7a5a', '#b8b4b4'], ['#a08c66', '#c8c6c8'], 1.06);
  put('GY2_POOL', ['#c4b48e', '#8a7a5a', '#4c7a74'], ['#d8ccaa', '#7aa89c'], .92);
  put('SW3_SEA SW3_CHASM', ['#e8ecf2', '#7a7e8a', '#6a6e7a', '#4a4e58', '#4a3038'], ['#8e929e', '#4a4e58'], 1.04);
  put('YZU_LAVAG', ['#2a1a18', '#4a1a10', '#8a2410', '#ffd070'], ['#4a1a10', '#8a2410', '#ffd070'], .6);
  return L;
})();
// 海邊、寒淵：白沫（深色的寒淵是冰唇）
const DC_SEAC = () => (CUR_MAP === 'hanyuan' ? [[58, 100, 114], [26, 58, 68]] : [[240, 250, 248], [168, 220, 222]]);
let DC_WPX = null;   // 這張圖的水：[像素位置, 離岸幾像素, 北邊有岸, 深淺]，兩格都照它畫
// 水離岸幾格（0 是岸）：在格心之間內插，近岸亮、河心深
function dcDepth() {
  const D = new Uint8Array(MW * MH); for (let k = 0; k < MW * MH; k++) D[k] = dcWetB(GR[k]) ? 9 : 0;
  for (let r = 1; r < 5; r++) for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const k = y * MW + x; if (D[k] !== 9) continue; for (const [dx, dy] of DIRS) if (inb(x + dx, y + dy) && D[k + dy * MW + dx] === r - 1) { D[k] = r; break; } }
  return D;
}
function dcGround(g, g2) {
  const W = MW * 16, H = MH * 16, img = g.getImageData(0, 0, W, H), d = img.data, src = new Uint8ClampedArray(d), F = DC_F, base = WATERPAL[1], sw = dcSwampMap();
  const nat = (t) => DC_NAT.has(t) && !(sw && CUR_MAP !== 'heishui' && DC_SWAMP.has(t)), same = (a, b) => DC_NAT.get(a) === DC_NAT.get(b), D = dcDepth(), idx = [], met = [];
  const flat = (o) => src[o] === base[0] && src[o + 1] === base[1] && src[o + 2] === base[2];   // 還是平底的才畫水：各區在水上另外畫的（滷水池、石沿）留著
  const depth = (px, py) => { const a = (px - 7.5) / 16, b = (py - 7.5) / 16, x = Math.floor(a), y = Math.floor(b), u = a - x, v = b - y, q = (i, j) => Math.min(4, D[clamp(j, 0, MH - 1) * MW + clamp(i, 0, MW - 1)]); return (q(x, y) * (1 - u) + q(x + 1, y) * u) * (1 - v) + (q(x, y + 1) * (1 - u) + q(x + 1, y + 1) * u) * v; };
  const sea = DC_SEAC(), any = () => true;
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) {
    const k = ty * MW + tx, t = GR[k], hasWater = t === G.WATER; if (!nat(t) || (ZN[k] >= 0 && !hasWater)) continue;
    let edge = false, built = false, wetNb = dcWet(t);
    // built：挨著人造的地，這一格的形狀照格子，只畫岸線
    for (let y = ty - 1; y <= ty + 1; y++) for (let x = tx - 1; x <= tx + 1; x++) { if (!inb(x, y)) continue; const n = GR[y * MW + x]; if (n === t) continue; if (!nat(n) || ZN[y * MW + x] >= 0) built = true; else if (!same(n, t)) edge = true; if (dcWet(n)) wetNb = true; }
    const lip0 = DC_LIP.get(t); if (!edge && !hasWater && !(built && (lip0 || dcWet(t)))) continue;
    const deck = ty > 0 && (DC_DECK.has(GR[k - MW]) || GR[k - MW] === G.FLAG);   // 橋下的影子
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
      const px = tx * 16 + i, py = ty * 16 + j, o = (py * W + px) * 4; let e = t, so = o;
      if (edge && !built) {
        e = dcField(px, py, tx, ty, t, nat, 0, 0, same);
        if (!same(e, t)) {   // 換成鄰格的地：照格線鏡射過去取色，花紋接得上
          const ox = F.x[F.i & 1], oy = F.y[F.i >> 1], sx = ox === tx ? px : Math.max(ox, tx) * 32 - 1 - px, sy = oy === ty ? py : Math.max(oy, ty) * 32 - 1 - py;
          so = (clamp(sy, 0, H - 1) * W + clamp(sx, 0, W - 1)) * 4; d[o] = src[so]; d[o + 1] = src[so + 1]; d[o + 2] = src[so + 2];
        }
      }
      if (built && (lip0 || wetNb)) dcField(px, py, tx, ty, t, any, 0, 0);   // 量離岸多遠時，人造的地也算岸
      if (dcWet(e)) {
        const m = edge || built ? F.of(dcWetB) : 8, up = m < 8 ? F.up(dcWetB) : 0;
        if (e === G.WATER) { if (flat(so)) { idx.push(o); met.push(m, deck && j < 5 ? 2 : up < 0 ? 1 : 0, depth(px, py)); } }
        else if (!sw && m < 2.6) { const c = sea[m < 1.2 ? 0 : 1], a = m < 1.2 ? .85 : .5; for (let q = 0; q < 3; q++) d[o + q] += (c[q] - d[o + q]) * a; }
        else if (!sw && e === G.SHALLOW && !built) { const s = F.of((q) => q === G.DEEP); if (s > -2.2) for (let q = 0; q < 3; q++) d[o + q] *= .93; }   // 淺水往深水過渡的一圈
        continue;
      }
      const lip = DC_LIP.get(e);
      if (lip) { const m = F.of(lip.f), up = F.up(lip.f), L = up < 0 ? lip.top : lip.side; if (m < L.length) { const c = L[Math.max(0, m) | 0]; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; } }
      else if (edge) {
        const wm = wetNb ? -F.of(dcWet) : 9; let dk = 1;
        if (wm < 1.2) dk = .78; else if (wm < 3 && !sw) dk = .9;   // 水邊的土是濕的
        else for (let q = 0; q < 4; q++) { const l = DC_LIP.get(F.q[q]); if (l) { if (-F.of(l.f) < 1.8) dk = l.land; break; } }
        if (dk !== 1) { d[o] *= dk; d[o + 1] *= dk; d[o + 2] *= dk; }
      }
    }
  }
  DC_WPX = [idx, met];
  dcWater(d, W, 0); g.putImageData(img, 0, 0); if (idx.length) { dcWater(d, W, 1); g2.putImageData(img, 0, 0); } else g2.drawImage(g.canvas, 0, 0);
  DC_WPX = null;
}
// 水：岸邊一圈白沫、淺色，往河心漸深；北岸看得到土坡與水面上的影子；一彎一彎的小波紋（第二格挪一點）
const DC_RIP = ['1...1', '.111.'];
function dcWater(d, W, fr) {
  const [idx, met] = DC_WPX, P = WATERPAL, B = BANKPAL, win = SEASON === 3, mid = DC_MIX(P[1], P[2], .55), dim = DC_MIX(P[0], P[1], .45);
  for (let n = 0; n < idx.length; n++) {
    const o = idx[n], px = (o >> 2) % W, py = ((o >> 2) / W) | 0, m = met[n * 3], up = met[n * 3 + 1], w = dcN(px + fr * 5, py + fr * 3, 31), a = met[n * 3 + 2] + (dcN8(px, py, 32) - .5) * .5; let c;
    if (up === 2) c = (py & 15) < 4 ? B[2] : P[0];
    else if (up && m < 4) c = B[m < 1.6 ? 0 : m < 2.8 ? 1 : 2];
    else if (win && m < 3 + dcN(px, py, 33) * 2.4) c = ICEPAL[m > 2.2 + dcN(px, py, 33) * 2.4 ? 2 : m < 1.2 ? 1 : 0];   // 冬天岸邊結冰（不隨水面動）
    else if (!up && m < .7 + w * 1.5) c = P[4];
    else if (m < 2.4 + w * 2) c = P[3];
    else {
      c = a < 1.05 ? P[2] : a < 1.6 ? mid : a < 2.7 ? P[1] : dim;
      const cy = Math.floor(py / 9), X = px + (cy & 1) * 11, cx = Math.floor(X / 22), q = h2(cx, cy, 34);
      if (q < .42) { const x = X - cx * 22 - ((q * 991 | 0) % 14) - (fr ? 1 : 0), r = DC_RIP[py - cy * 9 - ((q * 577 | 0) % 6)]; if (r && r[x] === '1') c = a < 1.6 ? P[3] : P[2]; }
    }
    d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2];
  }
}
// 靠著草岸的水（蓮葉、蘆葦長這裡）：一格內有草，北邊不是岸
function dcGreenShore(tx, ty) {
  if (OB[K(tx, ty)] || dcSwampMap()) return false; let g = false;
  for (const [dx, dy] of DIRS) { const x = tx + dx, y = ty + dy; if (!inb(x, y)) continue; const n = GR[K(x, y)]; if (DC_DECK.has(n) || (dy < 0 && !dcWet(n))) return false; if (n === G.GRASS || n === G.DGRASS || n === G.SAND) g = true; }
  return g;
}
// 岸線往水裡第 d 像素的那一條（白色，一格一張，用到才畫）；is 是 amb.js 自己認的水
const DC_EC = new Map(); let DC_EK = null;
function dcEdge(k, d, is) {
  if (DC_EK !== GROUND) { DC_EK = GROUND; DC_EC.clear(); }
  const key = k * 16 + d; let c = DC_EC.get(key); if (c) return c;
  let g; [c, g] = mkc(16, 16); g.fillStyle = '#f4fbff'; DC_EC.set(key, c);
  const tx = k % MW, ty = (k / MW) | 0, all = () => true;
  for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { dcField(tx * 16 + i, ty * 16 + j, tx, ty, GR[k], all, 0, 0); const m = DC_F.of(is); if (m >= d && m < d + 1 && DC_F.up(is) >= 0) g.fillRect(i, j, 1, 1); }
  return c;
}

// 春天的泥路（season3.js 的 s3MudDraw）：同一批格子，邊緣不照格子切，車轍斷斷續續、水窪是圓的。每格畫一次存起來
const DC_MUDC = new Map(); let DC_MUDM = '';
function dcMudTile(x, y) {
  const [c, g] = mkc(16, 16), m = (a, b) => inb(a, b) && s3MudCell(a, b), px0 = x * 16, py0 = y * 16, E = [m(x - 1, y), m(x + 1, y), m(x, y - 1), m(x, y + 1)];
  const run = (dx, dy) => { let n = 0; for (const s of [1, -1]) for (let i = 1; i < 5 && m(x + dx * s * i, y + dy * s * i); i++) n++; return n; }, hz = run(1, 0) >= run(0, 1);
  const pd = h2(x, y, 1380) < .3 ? [5 + h2(x, y, 1381) * 6, 5 + h2(x, y, 1382) * 6] : null;
  for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
    const px = px0 + i, py = py0 + j, w = 1 + dcN8(px, py, 46) * 4;
    let d = 9; if (!E[0]) d = Math.min(d, i + 1 - w); if (!E[1]) d = Math.min(d, 16 - i - w); if (!E[2]) d = Math.min(d, j + 1 - w); if (!E[3]) d = Math.min(d, 16 - j - w);
    if (d < 0) continue;
    let col = d < 1 ? 'rgba(58,40,22,.28)' : dcN8(px, py, 47) > .56 ? 'rgba(58,40,22,.4)' : 'rgba(58,40,22,.5)';
    const q = hz ? j : i, along = hz ? px : py, r = (dcN8(along, 7, 48) * 3 | 0) - 1;
    if ((q === 4 + r || q === 11 + r) && dcN8(along, q > 7 ? 30 : 60, 49) > .36) col = 'rgba(40,27,16,.66)';
    else if ((q === 5 + r || q === 12 + r) && dcN8(along, q > 7 ? 30 : 60, 49) > .36) col = 'rgba(92,66,40,.5)';
    if (pd) { const e = ((i + .5 - pd[0]) / 4.6) ** 2 + ((j + .5 - pd[1]) / 2.8) ** 2; if (e < 1) col = e > .62 ? 'rgba(44,32,26,.7)' : j + .5 < pd[1] - .6 && i < pd[0] + 1 ? 'rgba(200,220,232,.8)' : 'rgba(118,150,176,.85)'; }
    R(g, col, i, j, 1, 1);
  }
  return c;
}
s3MudDraw = function () {
  if (DC_MUDM !== CUR_MAP) { DC_MUDC.clear(); DC_MUDM = CUR_MAP; }
  const x0 = Math.max(0, camx >> 4), x1 = Math.min(MW - 1, (camx + VW) >> 4), y0 = Math.max(0, camy >> 4), y1 = Math.min(MH - 1, (camy + VH) >> 4);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (s3MudCell(x, y)) { const k = K(x, y); let c = DC_MUDC.get(k); if (!c) DC_MUDC.set(k, c = dcMudTile(x, y)); vg.drawImage(c, x * 16 - camx, y * 16 - camy); }
};
