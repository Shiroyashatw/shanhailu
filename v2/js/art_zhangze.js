'use strict';
/* V2-IB 瘴澤的畫：地（村裡的夯土、亂葬崗的灰土；其餘沿用腐骨沼的泥、枯草、淺水、深水、棧道，整張再往黃綠偏，越往南越重；毒沼的水換成墨綠），
 * 物件（木柵、骷髏木牌、掛艾的架子、瘴艾、蟾酥、骨粉、瘴蟾窩、冒泡的泥、掛苔的枯樹、巨蟾骨架、歪墓碑、紙錢、殃宅大門、茶棚、半沉的渡船、
 * 渡口木樁、墳包、村口的攤子、白幡、還沒通的路口），四種敵人（瘴蟾、蠱蟲群、屍傀、窮奇嘍囉），三樣物品圖示，
 * 畫面特效（黃綠的瘴霧往南越濃、毒沼水面的油光與氣泡、夜裡亂葬崗的鬼火）。
 * 物件編號 620–649；地 62–63（照工項文件分到的段落）。 */
Object.assign(G, { ZZEARTH: 62, ZZGRAVE: 63 });
Object.assign(GC, { [G.ZZEARTH]: '#7d6a4c', [G.ZZGRAVE]: '#5e594c' });   // 小地圖的地色（render.js）
Object.assign(O, { ZZ_FENCE: 620, ZZ_WARN: 621, ZZ_AIRACK: 622, GN_ZHANGAI: 623, GN_CHANSU: 624, GN_ZZBONE: 625, ZZ_NEST: 626, ZZ_BUBBLE: 627,
  ZZ_DEADTREE: 628, ZZ_TOADBONE: 629, ZZ_TOMB: 630, ZZ_PAPER: 631, ZZ_YGATE: 632, ZZ_TEASHED: 633, ZZ_BOAT: 634, ZZ_PILE: 635, ZZ_MOUND: 636,
  ZZ_STALL: 637, ZZ_NOROAD: 638, ZZ_FLAG: 639 });
(function () {
  const d = (id, n, b, l, t, mini) => { ODEF[id] = { n, b: !!b, s: false, l: l || 0, t: t || '' }; if (mini) ODEF[id].mini = mini; };
  d(O.ZZ_FENCE, '木柵', 1, 0, '削尖的木樁一根挨一根，用藤條綁著。柵外就是瘴氣。', '#4a3a28');
  d(O.ZZ_WARN, '警示木牌', 1, 0, '', '#e8e0c8');
  d(O.ZZ_AIRACK, '掛艾的架子', 1, 0, '屋簷下一排竹竿，掛滿成串的瘴艾，曬乾了點來燻屋子。滿村都是這股苦味。');
  d(O.GN_ZHANGAI, '瘴艾', 1); d(O.GN_CHANSU, '蟾酥', 1); d(O.GN_ZZBONE, '骨粉堆', 1);
  d(O.ZZ_NEST, '瘴蟾窩', 1, 0, '', '#c8b860');
  d(O.ZZ_BUBBLE, '冒泡的泥', 0, 0, '黑泥一鼓一鼓地冒泡，破開時一股甜腥的臭味。');
  d(O.ZZ_DEADTREE, '枯樹', 1, 0, '樹早死了，枝上垂著一綹綹灰綠的苔，風一吹像頭髮。');
  d(O.ZZ_TOADBONE, '巨蟾骨架', 1, 0, '一副蟾蜍的骨架，光頭骨就比水牛還大。四條腿骨攤在泥裡，指骨間還連著發黑的蹼。', '#d8d0b4');
  d(O.ZZ_TOMB, '歪倒的墓碑', 1, 0, '', '#8a8678');
  d(O.ZZ_PAPER, '紙錢', 0, 0, '濕透的紙錢貼在泥上，黃的、白的，一路撒到殃宅門口。');
  d(O.ZZ_YGATE, '殃宅大門', 1, 0, '', '#6a2a22');
  d(O.ZZ_TEASHED, '茶棚', 1, 0, '', '#a8905c');
  d(O.ZZ_BOAT, '半沉的渡船', 1, 0, '', '#6a5a40');
  d(O.ZZ_PILE, '渡口木樁', 1, 0, '拴船的木樁，纜繩泡得發黑，另一頭垂進水裡。');
  d(O.ZZ_MOUND, '墳包', 1, 0, '一個土包，沒有碑，插著半截削過的木板。土是鬆的。');
  d(O.ZZ_STALL, '村口的攤子', 1, 0, '', '#9a7a4a');
  d(O.ZZ_NOROAD, '路口', 1, 0, '', '#e8c45a');
  d(O.ZZ_FLAG, '白幡', 1, 0, '竹竿上掛著一條白幡，邊上燒焦了一截，風一吹就嘩嘩地響。');
})();

/* ---------- 地：先照腐骨沼畫，再補這張圖自己的兩種地、整張往黃綠偏、毒沼的水換墨綠、高腳屋底下的樁 ---------- */
const ZZG = { [G.ZZEARTH]: ['#6a573e', '#766246', '#826d4e', '#8e7857'], [G.ZZGRAVE]: ['#4a463c', '#555046', '#605a4f', '#6c6559'] };
const zzSouth = (ty) => clamp((ty - 19) / 56, 0, 1);   // 越往南瘴越重（0 在木柵、1 在渡口）
function zhangzeGround(g) {
  swampGround(g);
  const W = MW * 16, img = g.getImageData(0, 0, W, MH * 16), dd = img.data, rgbc = {}, col = (hex) => rgbc[hex] || (rgbc[hex] = rgb(hex));
  const tox = new Uint8Array(MW * MH), base = dd.slice();   // base：還沒改過的底，沒鋪到夯土的角落接旁邊那格
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) { const a = areaAt(tx, ty); tox[K(tx, ty)] = a && a[0] === '瘴澤毒沼' ? 1 : 0; }
  const own = (t) => t === G.ZZEARTH || t === G.ZZGRAVE;
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) {
    const k = K(tx, ty), t = GR[k], s = zzSouth(ty), f = ty <= 19 ? .05 : .1 + s * .14, wet = wetGround(t), tv = (x, y) => { x = clamp(x, 0, MW - 1); y = clamp(y, 0, MH - 1); const q = K(x, y); return tox[q] && wetGround(GR[q]) ? 1 : 0; };
    const near = tv(tx, ty) || tv(tx - 1, ty) || tv(tx + 1, ty) || tv(tx, ty - 1) || tv(tx, ty + 1) || tv(tx - 1, ty - 1) || tv(tx + 1, ty - 1) || tv(tx - 1, ty + 1) || tv(tx + 1, ty + 1);
    const side = own(t) ? [0, 1, 2, 3].find((n) => [ty > 0, tx < MW - 1, ty < MH - 1, tx > 0][n] && !own(GR[k + [-MW, 1, MW, -1][n]])) ?? -1 : -1;
    const ot = own(t) ? t : [[0, -1], [1, 0], [0, 1], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]].map(([dx, dy]) => inb(tx + dx, ty + dy) ? GR[K(tx + dx, ty + dy)] : t).find((q) => own(q) && !wetGround(t) && t !== G.BOARD) || 0;   // 這格或旁邊有夯土、灰土：邊上要內插
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
      const px = tx * 16 + i, py = ty * 16 + j, o = (py * W + px) * 4;
      if (ot) {   // 夯土、灰土：照格子中心雙線性內插再加雜訊決定鋪到哪，邊是一團一團咬進旁邊的地，不是一格一格的方塊
        const fx = (px + .5) / 16 - .5, fy = (py + .5) / 16 - .5, x0 = Math.floor(fx), y0 = Math.floor(fy), u = fx - x0, v = fy - y0, a = (x, y) => GR[K(clamp(x, 0, MW - 1), clamp(y, 0, MH - 1))] === ot ? 1 : 0;
        const m = (a(x0, y0) * (1 - u) + a(x0 + 1, y0) * u) * (1 - v) + (a(x0, y0 + 1) * (1 - u) + a(x0 + 1, y0 + 1) * u) * v + (vnoise(px / 4.3, py / 4.3, 631) - .5) * .55;
        if (m > .5) {
          const n = vnoise(px / 7, py / 7, 632) * .6 + vnoise(px / 2.2, py / 2.2, 633) * .4, r = h2(px, py, 634); let q = n < .38 ? 0 : n < .55 ? 1 : n < .72 ? 2 : 3; if (r > .985) q = 3;
          const c = col(ZZG[ot][q]); dd[o] = c[0]; dd[o + 1] = c[1]; dd[o + 2] = c[2];
        } else if (own(t) && side >= 0) { const q = o + (side === 0 ? -W * 64 : side === 1 ? 64 : side === 2 ? W * 64 : -64); dd[o] = base[q]; dd[o + 1] = base[q + 1]; dd[o + 2] = base[q + 2]; }   // 沒鋪到的角落：接旁邊那格的地
      }
      let r = dd[o], gg = dd[o + 1], b = dd[o + 2];
      // 毒沼：墨綠的死水，偶爾一片黃綠的浮沫。染不染照格子中心雙線性內插再加雜訊，邊是一團一團的、不是一格一格的方塊
      const w = near ? (() => { const fx = (px + .5) / 16 - .5, fy = (py + .5) / 16 - .5, x0 = Math.floor(fx), y0 = Math.floor(fy), u = fx - x0, v = fy - y0;
        const m = (tv(x0, y0) * (1 - u) + tv(x0 + 1, y0) * u) * (1 - v) + (tv(x0, y0 + 1) * (1 - u) + tv(x0 + 1, y0 + 1) * u) * v + (vnoise(px / 6, py / 6, 637) - .5) * .6;
        return clamp((m - .38) / .24, 0, 1); })() : 0;
      if (w > 0) {   // 浮沫取斜的兩個雜訊相加，邊上撒一點點，才是一團一團、不是方塊；水面有一道道橫的反光；靠岸一圈深色的濕邊——看得出是水，不是草地
        const L = (r + gg + b) / 3, sc = vnoise((px + py) / 7, (px - py) / 7, 635) * .6 + vnoise(px / 3, py / 3, 638) * .4 + (h2(px, py, 639) - .5) * .12 > .7 && vnoise(px / 19, py / 19, 636) > .6;
        let r2 = 8 + L * .12, g2 = 24 + L * .42, b2 = 14 + L * .2; if (sc) { r2 = 70 + L * .2; g2 = 86 + L * .2; b2 = 28; }
        else if (vnoise(px / 20, py / 2.6, 641) > .74) { r2 += 18; g2 += 30; b2 += 22; }   // 反光
        if (w < .7) { r2 = 22; g2 = 26; b2 = 16; }   // 濕邊
        r += (r2 - r) * w; gg += (g2 - gg) * w; b += (b2 - b) * w;
      }
      if (SEASON === 3 && !w && !wet && t !== G.BOARD && BIN[k] < 0) {   // 冬天：岸上一層薄雪，背風處積成一片（斜的兩個雜訊相加，邊不成方塊）；毒沼有瘴氣悶著，不結冰
        const sn = vnoise((px + py) / 11, (px - py) / 11, 642) * .6 + vnoise(px / 4, py / 4, 644) * .3 + h2(px, py, 643) * .1, a = sn > .62 ? .85 : .3;
        r += (224 - r) * a; gg += (228 - gg) * a; b += (232 - b) * a;
      }
      dd[o] = r + (162 - r) * f; dd[o + 1] = gg + (170 - gg) * f; dd[o + 2] = b + (58 - b) * f;
    }
  }
  g.putImageData(img, 0, 0);
  // 點綴：夯土上的腳印與乾草屑、灰土上的碎骨與紙屑；高腳屋南邊露出的樁腳
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) {
    const t = GR[K(tx, ty)], px = tx * 16, py = ty * 16, H = (i) => h2(tx, ty, 640 + i);
    if (t === G.ZZEARTH) {
      if (H(0) < .3) { const x = px + 2 + (H(1) * 10 | 0), y = py + 2 + (H(2) * 11 | 0); R(g, '#5a4832', x, y, 2, 1); R(g, '#5a4832', x + 3, y + 3, 2, 1); }
      if (H(3) < .25) { const x = px + 1 + (H(4) * 12 | 0), y = py + 2 + (H(5) * 12 | 0); R(g, '#a8985c', x, y, 3, 1); R(g, '#8a7c48', x + 1, y + 1, 2, 1); }
    } else if (t === G.ZZGRAVE) {
      if (H(6) < .22) { const x = px + 2 + (H(7) * 11 | 0), y = py + 2 + (H(8) * 11 | 0); R(g, '#c8c0aa', x, y, 2, 1); R(g, '#8a8474', x, y + 1, 2, 1); }
      if (H(9) < .2) { const x = px + 1 + (H(10) * 12 | 0), y = py + 2 + (H(11) * 11 | 0); R(g, H(12) > .5 ? '#c8b45a' : '#d8d2c0', x, y, 2, 2); R(g, '#3a3428', x + 1, y + 1, 1, 1); }
    }
    if (t === G.BOARD && ty < MH - 1 && GR[K(tx, ty + 1)] !== G.BOARD && !wetGround(GR[K(tx, ty + 1)])) {   // 高腳屋：台面底下的陰影與兩根樁
      R(g, 'rgba(16,12,8,.55)', px, py + 16, 16, 4); for (const x of [2, 12]) { R(g, '#2a2018', x + px, py + 16, 2, 6); R(g, '#5a4632', x + px, py + 16, 1, 5); }
    }
  }
}

/* ---------- 物件 ---------- */
function buildZhangzeSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(10,14,8,.22)', x + 1, y, w - 2, 1); R(g, 'rgba(10,14,8,.28)', x, y + 1, w, 1); };
  const AI = ['#5e6a34', '#7a8a40', '#9aa852', '#c0c86a'];   // 瘴艾：灰黃綠，葉尖泛黃
  // 木柵：三根削尖的木樁，兩道藤條
  defObj(O.ZZ_FENCE, 16, 24, 2, 1, (g, v) => {
    shadow(g, 0, 22, 16);
    [[1, 20], [6, 22], [11, 19]].forEach(([x, h], i) => { const hh = h - (v && i === 1 ? 3 : 0), y = 23 - hh;
      R(g, OUT, x - 1, y + 1, 6, hh); R(g, OUT, x, y, 4, 1); R(g, OUT, x + 1, y - 1, 2, 1);
      R(g, '#6a5236', x, y + 1, 4, hh - 1); R(g, '#86684a', x, y + 1, 1, hh - 1); R(g, '#4a3826', x + 3, y + 1, 1, hh - 1); R(g, '#a8885e', x + 1, y, 2, 1); });
    for (const y of [9, 16]) { R(g, OUT, 0, y - 1, 16, 3); R(g, '#5a6a32', 0, y, 16, 1); R(g, '#7a8a48', 0, y, 16, 1); for (let x = 1; x < 16; x += 5) R(g, '#3a4420', x, y, 2, 1); }
  });
  // 警示木牌：一根木樁頂著一塊木板，板上用石灰畫了骷髏、打了紅叉；樁上綁著一束艾
  defObj(O.ZZ_WARN, 16, 32, 1, 1, (g) => {
    shadow(g, 3, 30, 10); R(g, OUT, 6, 13, 4, 18); R(g, '#6a5236', 7, 13, 2, 17); R(g, '#86684a', 7, 13, 1, 17);
    R(g, OUT, 0, 1, 16, 14); R(g, '#7a6040', 1, 2, 14, 12); R(g, '#8e7250', 1, 2, 14, 1); R(g, '#5e4a30', 1, 13, 14, 1);
    PX(g, ['..wwwww..', '.wwwwwww.', '.wkkwkkw.', '.wkkwkkw.', '.wwwkwww.', '..wwwww..', '..wkwkw..', '...www...'], { w: '#e8e2d0', k: '#2a2018' }, 3, 3);
    for (let i = 0; i < 10; i++) { R(g, '#c83a2a', 3 + i, 3 + i, 1, 1); R(g, '#c83a2a', 12 - i, 3 + i, 1, 1); }
    R(g, OUT, 9, 16, 5, 9); R(g, AI[1], 10, 17, 3, 7); R(g, AI[3], 10, 17, 1, 3); R(g, '#c83a2a', 9, 18, 5, 1);
  });
  // 掛艾的架子：兩根竹竿一根橫竿，掛三串瘴艾（紅繩綁著）
  defObj(O.ZZ_AIRACK, 16, 26, 1, 1, (g) => {
    shadow(g, 0, 24, 16);
    for (const x of [0, 14]) { R(g, OUT, x, 3, 2, 22); R(g, '#9a9a62', x, 4, 1, 20); }
    R(g, OUT, 0, 3, 16, 3); R(g, '#a8a870', 1, 4, 14, 1);
    for (const [x, h] of [[3, 12], [7, 15], [11, 11]]) {
      R(g, '#c83a2a', x + 1, 6, 1, 2);
      R(g, OUT, x - 1, 8, 5, h + 1); R(g, AI[1], x, 8, 3, h); R(g, AI[2], x, 8, 1, h - 2); R(g, AI[0], x + 2, 10, 1, h - 2);
      for (let y = 10; y < 8 + h; y += 3) R(g, AI[3], x + (y % 2), y, 1, 1);
    }
  });
  // 瘴艾：一叢鋸齒葉，灰綠、葉尖發黃；採過只剩幾根斷莖
  defObj(O.GN_ZHANGAI, 16, 18, 2, 1, (g, v) => {
    shadow(g, 2, 16, 12);
    if (v) { for (const x of [5, 8, 11]) { R(g, OUT, x - 1, 12, 3, 5); R(g, AI[0], x, 13, 1, 4); } return; }
    for (let i = 0; i < 7; i++) {
      const x0 = 8, ang = -1.3 + i * .43, L = 9 + (i % 3) * 2;
      for (let s = 0; s < L; s++) { const x = Math.round(x0 + Math.cos(ang - Math.PI / 2) * s * .9 + Math.sin(i) * 0), y = Math.round(16 + Math.sin(ang - Math.PI / 2) * s); R(g, OUT, x - 1, y, 3, 1); }
      for (let s = 0; s < L; s++) { const x = Math.round(x0 + Math.cos(ang - Math.PI / 2) * s * .9), y = Math.round(16 + Math.sin(ang - Math.PI / 2) * s); R(g, s > L - 3 ? AI[3] : s % 3 === 1 ? AI[2] : AI[1], x, y, 1, 1); if (s % 3 === 2) R(g, AI[0], x + (i < 3 ? -1 : 1), y, 1, 1); }
    }
  });
  // 蟾酥：泥上一隻翻肚的死蟾，背上的毒腺滲著白漿；刮過只剩乾癟的皮
  defObj(O.GN_CHANSU, 16, 14, 2, 1, (g, v) => {
    shadow(g, 1, 12, 14);
    blob(g, 8, 8.5, 6.5, 4.5, 651, v ? ['#3a3a22', '#4a4a2a', '#5a5a32', '#6a6a3a'] : ['#4a5226', '#6f7a3a', '#8a9448', '#a8b05a']);
    if (v) { R(g, '#2a2618', 5, 8, 6, 1); return; }
    for (const [x, y] of [[4, 6], [11, 6]]) { R(g, OUT, x - 1, y - 1, 3, 4); R(g, '#c8c050', x, y, 1, 2); }
    for (const [x, y] of [[6, 5], [9, 6], [7, 9], [10, 10], [5, 10]]) { R(g, '#f4f0dc', x, y, 2, 1); R(g, '#d8d4b8', x, y + 1, 1, 1); }
    R(g, '#ffffff', 6, 5, 1, 1); R(g, '#3a4220', 2, 11, 2, 2); R(g, '#3a4220', 12, 11, 2, 2);
  });
  // 骨粉堆：碎骨碾成的灰白小丘，插著半截腿骨；挖過是個坑
  defObj(O.GN_ZZBONE, 16, 16, 4, 1, (g, v) => {
    if (v % 2) { blob(g, 8, 11, 6, 3, 652, ['#2a2620', '#3a342c', '#332e26', '#463f34']); R(g, '#c8c0aa', 5, 10, 2, 1); return; }
    shadow(g, 1, 13, 14);
    blob(g, 8, 10, 6.5, 4.2, 653, ['#7a7466', '#a8a08c', '#c8c0aa', '#e0d8c4']);
    for (const [x, y] of [[4, 9], [9, 7], [11, 11], [6, 12]]) R(g, '#f0ead8', x, y, 2, 1);
    R(g, OUT, 10, 1, 3, 9); R(g, '#e8e0cc', 11, 2, 1, 7); R(g, OUT, 9, 0, 5, 2); R(g, '#f4eedc', 10, 0, 3, 1);
  });
  // 瘴蟾窩：一圈爛泥堆，泥裡纏著成串的黃膠卵，卵裡一點一點的黑芯；兩格交替微微發亮
  defObj(O.ZZ_NEST, 16, 16, 1, 2, (g, v, f) => {
    shadow(g, 0, 14, 16);
    blob(g, 8, 10, 7.5, 5, 654, ['#2a2016', '#3e3022', '#4e3c2a', '#5e4a34']);
    blob(g, 8, 10, 4.5, 2.6, 655, ['#1a2416', '#1e2a1a', '#22301e', '#2a3a24']);
    const egg = f ? '#e8dc88' : '#d8cc70';
    for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, x = Math.round(8 + Math.cos(a) * (5.4 + (i % 2))), y = Math.round(10 + Math.sin(a) * 3.2); R(g, egg, x, y, 1, 1); if (i % 3 === 0) R(g, '#2a2018', x, y, 1, 1); }
    for (const [x, y] of [[6, 9], [9, 10], [7, 11]]) { R(g, egg, x, y, 2, 1); R(g, '#2a2018', x + (f ? 1 : 0), y, 1, 1); }
  });
  // 冒泡的泥：黑泥上一大一小兩個泡，一格鼓起、一格破開
  defObj(O.ZZ_BUBBLE, 16, 16, 2, 2, (g, v, f) => {
    blob(g, 8, 10, 6, 3.4, 656 + v, ['#1e1810', '#2a2016', '#241c12', '#32281c']);
    const [x1, y1, x2, y2] = v ? [5, 9, 10, 11] : [9, 9, 5, 11];
    if (f) { R(g, OUT, x1 - 1, y1 - 2, 5, 4); R(g, '#6a7a3a', x1, y1 - 1, 3, 2); R(g, '#b8c87a', x1, y1 - 1, 1, 1); R(g, '#4a5a2a', x2, y2, 2, 1); }
    else { R(g, '#8a9a4a', x1 - 1, y1, 1, 1); R(g, '#8a9a4a', x1 + 2, y1 - 1, 1, 1); R(g, '#8a9a4a', x1 + 1, y1 + 1, 1, 1); R(g, OUT, x2 - 1, y2 - 1, 4, 3); R(g, '#6a7a3a', x2, y2, 2, 1); R(g, '#b8c87a', x2, y2, 1, 1); }
  });
  // 掛苔的枯樹：扭曲的灰黑樹幹，枝上垂著灰綠的苔
  defObj(O.ZZ_DEADTREE, 22, 34, 2, 1, (g, v) => {
    if (v) { g.translate(22, 0); g.scale(-1, 1); }
    shadow(g, 4, 32, 14); const T = '#4a4438', D = '#2e2a24', L = '#6a6252', M = ['#5a6a3a', '#7a8a4e', '#4a5a30'];
    for (let y = 10; y < 33; y++) { const x = 9 + Math.round(Math.sin(y / 5) * 1.5); R(g, OUT, x - 1, y, 5, 1); R(g, T, x, y, 3, 1); R(g, L, x, y, 1, 1); R(g, D, x + 2, y, 1, 1); }
    for (const [x0, y0, dx, n] of [[10, 12, -1, 8], [11, 10, 1, 9], [10, 16, 1, 6], [9, 19, -1, 5], [11, 8, 0, 6]]) for (let i = 0; i < n; i++) { const x = x0 + dx * i, y = y0 - Math.round(i * (dx ? .7 : 1)); R(g, OUT, x, y - 1, 1, 3); R(g, i > n - 3 ? D : T, x, y, 1, 1); }
    for (const [x, y, h] of [[3, 8, 7], [5, 7, 5], [17, 4, 8], [19, 5, 5], [14, 13, 6], [6, 17, 4], [11, 3, 5]]) { R(g, OUT, x - 1, y, 3, h + 1); R(g, M[(x + y) % 3], x, y, 1, h); R(g, M[1], x, y, 1, 1); }
    R(g, OUT, 6, 31, 9, 3); R(g, D, 7, 32, 7, 1);
  });
  // 巨蟾骨架：寬三格；大頭骨朝東，一排肋骨，四條腿骨攤開，泥裡半埋
  defObj(O.ZZ_TOADBONE, 48, 30, 1, 1, (g) => {
    R(g, 'rgba(10,14,8,.3)', 2, 26, 44, 3);
    blob(g, 24, 25, 22, 4.5, 657, ['#1a2416', '#22301e', '#2a3a24', '#324430']);
    const B = '#e6dcc0', b = '#b8ae92';
    const bone = (x0, y0, x1, y1) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let i = 0; i <= n; i++) { const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n); R(g, OUT, x - 1, y - 1, 3, 3); } for (let i = 0; i <= n; i++) { const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n); R(g, B, x, y, 1, 1); R(g, b, x, y + 1, 1, 1); } };
    bone(10, 18, 2, 26); bone(2, 26, 1, 28); bone(12, 22, 6, 28);   // 後腿
    bone(30, 20, 36, 27); bone(28, 22, 26, 28);   // 前腿
    for (let x = 8; x <= 28; x += 2) bone(x, 12 + Math.round(Math.abs(x - 18) * .25), x, 22 - Math.round(Math.abs(x - 18) * .15));   // 肋骨
    bone(6, 14, 30, 14);   // 脊骨
    blob(g, 38, 14, 10, 7, 658, [OUT, b, B, '#f4ecd4']);   // 頭骨：又扁又寬
    for (const x of [34, 41]) { R(g, OUT, x - 1, 10, 5, 4); R(g, '#0c1610', x, 11, 3, 2); }
    R(g, OUT, 30, 18, 18, 2); R(g, b, 31, 18, 16, 1); for (let x = 32; x < 46; x += 3) R(g, '#3a3428', x, 18, 1, 1);
  });
  OBJSPR[O.ZZ_TOADBONE].ox = 0;
  // 歪倒的墓碑：四種（往左歪、往右歪、斷成半截、一塊木牌）
  defObj(O.ZZ_TOMB, 16, 22, 4, 1, (g, v) => {
    shadow(g, 1, 20, 14);
    if (v === 3) { R(g, OUT, 6, 4, 5, 17); R(g, '#7a6248', 7, 5, 3, 15); R(g, '#968060', 7, 5, 1, 15); R(g, '#3a2a1e', 8, 8, 1, 6); R(g, 'rgba(40,30,20,.6)', 3, 19, 10, 2); return; }
    const lean = v === 0 ? -1 : v === 1 ? 1 : 0, top = v === 2 ? 11 : 3;
    for (let y = top; y < 20; y++) { const sh = Math.round((20 - y) / 6) * lean; R(g, OUT, 3 + sh, y, 10, 1); R(g, '#8a8678', 4 + sh, y, 8, 1); R(g, '#a8a496', 4 + sh, y, 2, 1); R(g, '#6a665a', 11 + sh, y, 1, 1); }
    if (v === 2) { R(g, OUT, 3, top - 1, 10, 1); for (const [x, y] of [[4, top], [7, top - 1], [10, top]]) R(g, '#6a665a', x, y, 2, 1); R(g, '#a8a496', 2, 19, 3, 1); }
    else { R(g, OUT, 4 + (lean < 0 ? -3 : lean > 0 ? 3 : 0), top - 1, 8, 1); for (let y = top + 3; y < 16; y += 3) R(g, '#5a564c', 6 + Math.round((20 - y) / 6) * lean, y, 4, 1); }
    R(g, '#4f6a3a', 3, 18, 3, 2); R(g, '#c8b45a', 10, 19, 2, 1);
  });
  // 紙錢：濕透的圓紙錢（黃的、白的），中間一個方孔
  defObj(O.ZZ_PAPER, 16, 16, 3, 1, (g, v) => {
    const at = [[[3, 4], [9, 9], [12, 3]], [[5, 10], [10, 5]], [[2, 7], [7, 3], [11, 11], [6, 12]]][v];
    for (const [x, y] of at) { const c = (x + y) % 2 ? '#d8c868' : '#e4e0d0'; R(g, c, x, y, 3, 3); R(g, c, x - 1, y + 1, 5, 1); R(g, c, x + 1, y - 1, 1, 5); R(g, '#3a3020', x + 1, y + 1, 1, 1); R(g, 'rgba(30,24,16,.3)', x - 1, y + 3, 5, 1); }
  });
  // 殃宅大門：寬兩格；黑紅的兩扇門，鐵條、交叉釘死的木板、貼滿的符，褪色的門神；門楣上的匾字刮掉了
  defObj(O.ZZ_YGATE, 32, 40, 1, 1, (g) => {
    R(g, OUT, 0, 2, 32, 38); R(g, '#3a3a40', 1, 3, 30, 6); R(g, '#55555e', 1, 3, 30, 1);   // 門楣
    R(g, OUT, 8, 4, 16, 4); R(g, '#2a2018', 9, 5, 14, 2); R(g, '#5a4a30', 11, 5, 2, 1); R(g, '#5a4a30', 18, 6, 3, 1);   // 刮掉的匾
    R(g, '#5a1e18', 2, 9, 28, 31); R(g, '#6e2a22', 2, 9, 13, 31); R(g, '#4a1812', 16, 9, 1, 31); R(g, OUT, 15, 9, 1, 31);
    for (const y of [13, 23, 33]) { R(g, '#2a2830', 2, y, 28, 2); for (let x = 4; x < 30; x += 4) R(g, '#7a7a86', x, y, 1, 1); }
    for (const [x, y] of [[6, 17], [10, 17], [20, 17], [24, 17], [6, 27], [24, 27]]) R(g, '#8a6a2a', x, y, 2, 2);   // 門釘
    for (const [x, y] of [[4, 18], [21, 20]]) { R(g, '#6a5a6a', x, y, 7, 10); R(g, '#7a6878', x + 1, y + 1, 5, 2); R(g, '#5a3a3a', x + 2, y + 4, 3, 4); }   // 褪色的門神
    for (let i = 0; i < 28; i++) { const y1 = 11 + Math.round(i * 1.0), y2 = 38 - Math.round(i * 1.0); R(g, '#7a6040', 2 + i, y1, 2, 2); R(g, '#7a6040', 2 + i, y2 - 1, 2, 2); R(g, '#5a4430', 2 + i, y1 + 1, 2, 1); }   // 交叉的木板
    for (const [x, y] of [[12, 16], [18, 15], [7, 30], [23, 29], [15, 24]]) { R(g, OUT, x - 1, y - 1, 5, 9); R(g, '#e0cc6a', x, y, 3, 7); R(g, '#c83a2a', x + 1, y + 1, 1, 4); R(g, '#c83a2a', x, y + 3, 3, 1); }
  });
  OBJSPR[O.ZZ_YGATE].ox = 0;
  // 茶棚：寬兩格；四根竹竿撐一片蘆蓆棚頂（只是遮陽的蓆子），底下一口小灶、一把燻黑的大壺冒著白汽，竿上掛一面「茶」字布招
  defObj(O.ZZ_TEASHED, 32, 34, 1, 2, (g, v, f) => {
    R(g, 'rgba(10,14,8,.25)', 1, 30, 30, 3);
    for (const x of [2, 28]) { R(g, OUT, x - 1, 8, 3, 25); R(g, '#8a8a5a', x, 9, 1, 23); }
    R(g, OUT, 6, 18, 10, 13); R(g, '#5a5048', 7, 19, 8, 11); R(g, '#6e6458', 7, 19, 8, 2); R(g, '#e8672e', 9, 26, 4, 2); R(g, '#f6b23c', 10, 26, 2, 1);   // 灶
    R(g, OUT, 7, 13, 8, 7); R(g, '#2a2628', 8, 14, 6, 5); R(g, '#4a4448', 8, 14, 6, 1); R(g, OUT, 14, 15, 3, 1);   // 壺
    for (let i = 0; i < 4; i++) R(g, `rgba(230,236,230,${.6 - i * .12})`, 10 + ((i + f) % 2), 11 - i * 2 - f, 2, 2);
    R(g, OUT, 18, 22, 12, 4); R(g, '#8a6a44', 19, 23, 10, 2); R(g, '#a8845a', 19, 23, 10, 1); R(g, '#6a4e30', 20, 25, 1, 6); R(g, '#6a4e30', 27, 25, 1, 6);   // 茶桌
    for (const x of [21, 25]) { R(g, OUT, x - 1, 21, 3, 2); R(g, '#d8d0b8', x, 21, 1, 1); }
    for (let y = 2; y < 10; y++) { R(g, OUT, 0, y, 32, 1); }
    for (let y = 3; y < 9; y++) for (let x = 1; x < 31; x++) R(g, (x + y * 2) % 4 ? '#b8a46a' : '#9a8650', x, y, 1, 1);
    R(g, '#d0bc80', 1, 3, 30, 1); R(g, '#7a6838', 1, 8, 30, 1);
    R(g, OUT, 28, 9, 5, 12); R(g, '#e8e0c8', 29, 10, 3, 10); R(g, '#2a2018', 30, 12, 1, 5); R(g, '#2a2018', 29, 14, 3, 1);   // 布招
  });
  OBJSPR[O.ZZ_TEASHED].ox = 0;
  // 半沉的渡船：寬三格；平底船船尾沉進水裡，船頭翹起，船上一根竹篙
  defObj(O.ZZ_BOAT, 48, 24, 1, 1, (g) => {
    const H = '#6a5a40', D = '#4a3e2c', L = '#8a7654';
    for (let x = 2; x < 46; x++) { const top = 12 - Math.round(Math.max(0, x - 22) * .22), bot = 20 - Math.round(Math.max(0, x - 30) * .1); if (x < 18 && top > bot - 3) continue;
      const sunk = x < 14; R(g, OUT, x, top - 1, 1, bot - top + 2); R(g, sunk ? 'rgba(74,62,44,.45)' : H, x, top, 1, bot - top); R(g, sunk ? 'rgba(138,118,84,.4)' : L, x, top, 1, 1); R(g, D, x, bot - 1, 1, 1); }
    for (let x = 16; x < 44; x += 5) R(g, D, x, 14 - Math.round(Math.max(0, x - 22) * .22), 1, 5);
    R(g, 'rgba(20,40,30,.65)', 2, 17, 18, 4); for (let x = 3; x < 22; x += 4) R(g, 'rgba(160,180,140,.4)', x, 17, 2, 1);   // 船尾泡在水裡
    for (let i = 0; i < 22; i++) { R(g, OUT, 20 + i, 2 + Math.round(i * .5) - 1, 1, 3); R(g, '#9a9a62', 20 + i, 2 + Math.round(i * .5), 1, 1); }
  });
  OBJSPR[O.ZZ_BOAT].ox = 0;
  // 渡口木樁：一根黑木樁，纜繩繞了兩圈垂進水裡
  defObj(O.ZZ_PILE, 16, 22, 1, 1, (g) => {
    R(g, 'rgba(150,170,130,.35)', 3, 20, 10, 1);
    R(g, OUT, 5, 2, 6, 19); R(g, '#3a3024', 6, 3, 4, 17); R(g, '#5a4a36', 6, 3, 1, 17); R(g, '#6a5a44', 6, 2, 4, 1);
    for (const y of [7, 9]) { R(g, '#a89a6a', 5, y, 6, 1); }
    for (let i = 0; i < 6; i++) R(g, '#8a7c54', 11 + (i >> 1), 9 + i * 2, 1, 2);
  });
  // 墳包：土堆，插著半截木板；有的長了草
  defObj(O.ZZ_MOUND, 16, 16, 3, 1, (g, v) => {
    shadow(g, 1, 14, 14);
    blob(g, 8, 11, 7, 4, 660 + v, ['#3a342a', '#5a5040', '#6a5e4c', '#7a6e5a']);
    if (v !== 1) { R(g, OUT, 7, 2, 3, 9); R(g, '#7a6248', 8, 3, 1, 8); }
    if (v === 2) { R(g, '#5a6a3a', 3, 9, 2, 2); R(g, '#5a6a3a', 11, 10, 3, 1); }
    if (v === 1) { R(g, '#d8d2c0', 6, 8, 3, 2); R(g, '#3a3020', 7, 9, 1, 1); }
  });
  // 村口的攤子：寬兩格；一張矮桌，鋪著疊好的蒙面巾、一捆捆瘴艾，桌角掛一塊寫著「巾」「艾」的小木板
  defObj(O.ZZ_STALL, 32, 24, 1, 1, (g) => {
    R(g, 'rgba(10,14,8,.25)', 1, 21, 30, 3);
    R(g, OUT, 1, 10, 30, 6); R(g, '#8a6a44', 2, 11, 28, 4); R(g, '#a8845a', 2, 11, 28, 1); for (const x of [3, 27]) { R(g, OUT, x - 1, 15, 4, 7); R(g, '#6a4e30', x, 15, 2, 6); }
    for (const [x, c] of [[4, '#8a94a0'], [9, '#a8a89a'], [14, '#7a8a8a']]) { R(g, OUT, x - 1, 6, 6, 6); R(g, c, x, 7, 4, 4); R(g, shade(c, 1.2), x, 7, 4, 1); R(g, shade(c, .8), x + 1, 9, 2, 1); }
    for (const x of [20, 24]) { R(g, OUT, x - 1, 4, 4, 8); R(g, AI[1], x, 5, 2, 6); R(g, AI[3], x, 5, 1, 2); R(g, '#c83a2a', x - 1, 8, 4, 1); }
    R(g, OUT, 27, 0, 5, 10); R(g, '#c8b080', 28, 1, 3, 8); R(g, '#2a2018', 29, 2, 1, 2); R(g, '#2a2018', 29, 6, 1, 2);
  });
  OBJSPR[O.ZZ_STALL].ox = 0;
  // 白幡：竹竿上一條長白布，邊上燒焦；兩格擺動
  defObj(O.ZZ_FLAG, 16, 34, 2, 2, (g, v, f) => {
    shadow(g, 4, 32, 6); R(g, OUT, 5, 2, 3, 31); R(g, '#9a9a62', 6, 3, 1, 29);
    for (let y = 4; y < 26; y++) { const sw = Math.round(Math.sin(y / 4 + f * 1.6 + v) * 1.2) + (y > 18 ? f : 0); R(g, OUT, 8 + sw, y, 5, 1); R(g, y > 22 ? '#6a6458' : '#e8e4d8', 9 + sw, y, 3, 1); R(g, '#c8c4b8', 11 + sw, y, 1, 1); }
    R(g, OUT, 5, 2, 9, 2); R(g, '#9a9a62', 6, 2, 7, 1);
  });
  // 還沒通的路口：照每張戶外圖共用的路口畫，紅布換成一條叉起來的麻繩
  OBJSPR[O.ZZ_NOROAD] = OBJSPR[O.EXIT];
  for (const id of [O.ZZ_FENCE, O.ZZ_WARN, O.ZZ_AIRACK, O.ZZ_DEADTREE, O.ZZ_TOMB, O.ZZ_MOUND, O.ZZ_YGATE, O.ZZ_TEASHED, O.ZZ_TOADBONE]) if (SEASON === 3) for (const fs of OBJSPR[id].v) for (const c of fs) snowCap(c, id);
}
{ const BR0 = buildRoadSprites; buildRoadSprites = function () { BR0(); buildZhangzeSprites(); }; }

/* ---------- 四種敵人（16×16，朝右；照 charSprite 的外框色）：瘴蟾、蠱蟲群、屍傀、窮奇嘍囉 ---------- */
const ZZ_SPR = {
  toad: [[
    '................', '................', '................', '................',
    '........ooo.....',
    '......oobbboo...',
    '.....obbwbbeeo..',
    '....obbbbbbeEbo.',
    '...obwyyyybbbbo.',
    '..obbyYYyybbwbo.',
    '..obbbyyybbbbppo',
    '.obwbbbbbwbbpppo',
    '.obbbbbbbbbbpppo',
    'obBBbbbwbbBBppo.',
    'oBBoBBBBBBooBBo.',
    '.oo.ooooooo..oo.'], [
    '................', '................', '................', '................',
    '........ooo.....',
    '......oobbboo...',
    '.....obbwbbeeo..',
    '....obbbbbbeEbo.',
    '...obwyyyybbbbo.',
    '..obbyYYyybbwbo.',
    '..obbbyyybbbbPPo',
    '.obwbbbbbwbbPPPo',
    '.obbbbbbbbbbPPPo',
    'obBBbbbwbbBBPPo.',
    'oBBoBBBBBBooBBo.',
    '.oo.ooooooo..oo.']],
  puppet: [[
    '................',
    '.....oooooo.....',
    '....ohhhhhho....',
    '...ohhhhhhhho...',
    '..oooooooooooo..',
    '...osssyyssso...',
    '...oSesyrseSo...',
    '...osssyyssso...',
    '....oSsyrsSo....',
    '..ooocwwwwcooo..',
    '.oSscccccccccsSo',
    '.oooccrccrccooo.',
    '...occcccccco...',
    '...oCCCCCCCCo...',
    '....obbo.obbo...',
    '....oooo.oooo...']],
  bandit: [[
    '................',
    '...ooo....ooo...',
    '...otTo..oTto...',
    '...oottttttoo...',
    '..otTtTttTtTto..',
    '..otteTttTetto..',
    '..otttTTTTttto..',
    '..ottwtwwtwtto..',
    '...otTwTTwTto.m.',
    '....oooooooo.mo.',
    '..occcccccccomo.',
    '.osccrrrrrrcsMo.',
    '.ooccccccccco...',
    '...oCCCCCCCCo...',
    '....obbo.obbo...',
    '....oooo.oooo...']],
  gu: [[
    '................', '................', '................', '................', '................',
    '.......k........',
    '.....k...k......',
    '......kgk..k....',
    '...k..kkk.......',
    '.......k..k.....',
    '.....k....g.....',
    '................', '................', '................', '................', '................']]
};
const ZZ_PAL = {
  toad: { o: OUT, b: '#6f7a3a', B: '#4a5226', w: '#9aa850', y: '#c8c050', Y: '#e8e070', e: '#d84a2a', E: '#ffd080', p: '#b8b070', P: '#d8d090' },
  puppet: { o: OUT, h: '#1e1c22', s: '#8a9a86', S: '#6a7a68', e: '#e8f0e0', y: '#e0cc6a', r: '#c83a2a', w: '#c8c4b8', c: '#2e3446', C: '#1e2232', b: '#1a1a1e' },
  bandit: { o: OUT, t: '#d0782a', T: '#3a2418', w: '#f0e8d8', e: '#f2d040', c: '#2a2a30', C: '#1a1a1e', r: '#b8322a', s: '#b97a56', m: '#c3c7d4', M: '#8e92a3', b: '#2a2018' },
  gu: { k: '#120e10', g: '#6a8a4a' }
};
const ZZ_SPRC = {};
function zzSprite(id, now) {
  const fs = ZZ_SPR[id], f = fs.length > 1 ? ((now / 420) | 0) % fs.length : 0, key = id + f;
  if (!ZZ_SPRC[key]) { const [c, g] = mkc(16, 16); PX(g, fs[f].map(r => r.slice(0, 16)), ZZ_PAL[id], 0, 0); ZZ_SPRC[key] = c; }
  return ZZ_SPRC[key];
}
Object.assign(FOE_SPR, { zz_toad: { zz: 'toad' }, zz_gu: { zz: 'gu' }, zz_puppet: { zz: 'puppet' }, zz_bandit: { zz: 'bandit' } });
{ const CS0 = charSprite; charSprite = function (look, back) { return look && look.zz ? zzSprite(look.zz, performance.now()) : CS0(look, back); }; }
// 蠱蟲群：一團黑點繞著中心亂飛，追人時飛得更急、拉得更散
{ const DE0 = drawEnt; drawEnt = function (e, p, now) {
  DE0(e, p, now); if (e.k !== 'mon' || e.mon !== 'zz_gu' || e.dead) return;
  const cx = p[0] * 16 + 8 - camx, cy = p[1] * 16 + 4 - camy, sp = e.aw ? 2.2 : 1, sd = e._seed || 0;
  R(vg, 'rgba(10,10,12,.18)', Math.round(cx - 7), Math.round(cy + 10), 14, 2);
  for (let i = 0; i < 26; i++) {
    const a = now / (380 - (i % 5) * 40) * sp + i * 2.4 + sd, r = 3 + (h2(i, 1, 661) * 6) * (e.aw ? 1.3 : 1), z = Math.sin(now / 300 * sp + i * 1.7) * 3;
    const x = Math.round(cx + Math.cos(a) * r + Math.sin(a * 1.7 + i) * 1.5), y = Math.round(cy + Math.sin(a * 1.3) * r * .55 + z);
    R(vg, '#120e10', x, y, 1, 1); if (i % 4 === 0) R(vg, ((now / 120 + i) | 0) % 2 ? '#8aa85a' : '#3a4a2a', x + 1, y, 1, 1);
  }
}; }

/* ---------- 物品圖示（8×8，第二版自有的 ICONS） ---------- */
Object.assign(ICONS, {
  zz_ai: [['....yg..', '...gGgy.', '..gGgGg.', '.yGgGgg.', '..gGrg..', '...rr...', '...gg...', '..g..g..'], { g: '#7a8a40', G: '#9aa852', y: '#c8c86a', r: '#c83a2a' }],
  zz_su: [['........', '..oooo..', '.owwwWo.', 'owWwwwwo', 'oggwWwgo', '.oggggo.', '..oooo..', '........'], { w: '#f0ecd8', W: '#ffffff', g: '#6f7a3a' }],
  zz_mask: [['........', 't......t', '.tooooot', '.obbbbbo', 'obBbbBbo', 'obbbbbbo', '.obbbbo.', '..oooo..'], { b: '#8a94a0', B: '#6a7480', t: '#c8b080' }]
});

/* ---------- 畫面特效（光影前、後各一次）：毒沼的油光與氣泡、黃綠的瘴霧（往南越濃）；夜裡亂葬崗的鬼火 ---------- */
function zhangzeFx(now, x0, y0, x1, y1, na, post) {
  if (!post) {
    // 毒沼與澤裡深水的油光
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const t = GR[K(x, y)]; if (!wetGround(t) || OB[K(x, y)] || h2(x, y, 671) > (t === G.DEEP ? .08 : .03)) continue;
      const a = Math.pow(Math.max(0, Math.sin(now / 2400 + h2(x, y, 672) * 6.28)), 3) * (1 - na * .6); if (a < .06) continue;
      const sx = x * 16 - camx + 2 + (h2(x, y, 673) * 10 | 0), sy = y * 16 - camy + 2 + (h2(x, y, 674) * 11 | 0);
      R(vg, `rgba(200,220,90,${a * .6})`, sx - 1, sy, 4, 1); R(vg, `rgba(236,244,150,${a * .9})`, sx, sy, 2, 1);
    }
    // 黃綠的瘴霧：一團團慢慢往東飄，木柵以北幾乎沒有，越往南越濃；最濃也只蓋兩成，看得見底下的東西
    const span = MW * 16 + 400;
    for (let i = 0; i < 34; i++) {
      const r = 50 + h2(i, 4, 675) * 60, wy = 16 + h2(i, 3, 675) * (MH - 16), cx = ((h2(i, 1, 675) * span + now * (.004 + h2(i, 2, 675) * .006)) % span) - 200 - camx, cy = wy * 16 + Math.sin(now / 7000 + i) * 10 - camy;
      if (cx < -r * 2 || cx > VW + r * 2 || cy < -r || cy > VH + r) continue;
      const a = wy < 19 ? .03 : (.07 + zzSouth(wy) * .1) * (1 - na * .4);
      vg.save(); vg.translate(cx, cy); vg.scale(1.9, .55); const gr = vg.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, `rgba(158,172,78,${a})`); gr.addColorStop(1, 'rgba(158,172,78,0)'); vg.fillStyle = gr; vg.fillRect(-r, -r, r * 2, r * 2); vg.restore();
    }
    const pa = P.y < 20 ? .015 : .03 + zzSouth(P.y) * .05; R(vg, `rgba(160,180,60,${pa})`, 0, 0, VW, VH);   // 整片罩一層淡黃綠
    return;
  }
  // 夜裡亂葬崗的鬼火：青綠的火一點一點飄起又滅
  if (na < .25 || x1 < 78) return;
  vg.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 9; i++) {
    const T = 4600, u = now + i * 733, c = Math.floor(u / T), t = (u % T) / T;
    if (h2(i, c, 676) > .7) continue;
    const x = 82 + Math.floor(h2(i, c, 677) * 25), y = 31 + Math.floor(h2(i, c, 678) * 24);
    if (x < x0 || x > x1 || y < y0 || y > y1) continue;
    const a = Math.sin(t * Math.PI) * Math.min(1, na * 1.4), sx = Math.round(x * 16 + 8 + Math.sin(t * 4 + i) * 5 - camx), sy = Math.round(y * 16 + 4 - t * 14 - camy);
    const gr = vg.createRadialGradient(sx, sy, 0, sx, sy, 10); gr.addColorStop(0, `rgba(110,240,180,${a * .5})`); gr.addColorStop(1, 'rgba(110,240,180,0)'); vg.fillStyle = gr; vg.fillRect(sx - 10, sy - 10, 20, 20);
    R(vg, `rgba(210,255,230,${a})`, sx, sy, 2, 2); R(vg, `rgba(150,250,200,${a * .6})`, sx, sy - 2, 1, 2);
  }
  vg.globalCompositeOperation = 'source-over';
}
