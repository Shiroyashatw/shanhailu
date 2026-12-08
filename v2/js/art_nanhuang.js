'use strict';
/* V2-FA 南荒的畫：灰白龜裂的荒地（西南骨頭越來越多）、淡淡的土路、西邊翻滾的紅霧牆（夜裡會亮、走著亡卒的影子）、
 * 斜躺在西南的酉神裂口（北壁露出地層、第四層像砌過、底下透紅光）、撿骨師營地（骨頭搭的棚、三排骨頭、編號木牌、兵器堆、攤在布上的家當、營火）、
 * 遠征軍遺跡（翻倒的輜重車、斷了的破曉旗、披甲的遺骸），與裂口地城六層（暗紅岩壁、地上流動的紅霧、半埋的巨骨與肋骨拱門、斷戰旗、越深越多的金羽碎片）。
 * 物件編號 350–379；地 40–44（不跟別的工項撞）。 */
Object.assign(G, { NHDUST: 40, NHBONE: 41, NHPATH: 42, NHPIT: 43, NHMIST: 44 });
Object.assign(O, { NH_PIT: 350, NH_MIST: 351, NH_PILLAR: 352, NH_GODBONE: 353, NH_STELE: 354, NH_GATE: 355, NH_STONE: 356, NH_WAGON: 357, NH_BANNER: 358,
  NH_REMAINS: 359, NH_SHED: 360, NH_BROW: 361, NH_WEAP: 362, NH_GEAR: 363, NH_PLAQUE: 364, NH_MOUND: 365, NH_FIRE: 366,
  RK_OUT: 367, RK_UP: 368, RK_DN: 369, RK_ARCH: 370, RK_BONE: 371, RK_FLAG: 372, RK_FEATHER: 373, RK_GFEATHER: 374, RK_RELIC: 375, RK_MOSS: 376, RK_TRAP: 377, GN_NHMOSS: 378, NH_DEADTREE: 379 });
(function () {
  const d = (id, n, b, l, t, mini) => { ODEF[id] = { n, b: !!b, s: false, l: l || 0, t: t || '' }; if (mini) ODEF[id].mini = mini; };
  d(O.NH_PIT, '酉神裂口', 1, 0, '地在這裡斷了。往下看只看得到一層層的斷面，再下去是紅的。', '#2a0c0c');
  d(O.NH_MIST, '紅霧牆', 1, 0, '', '#8a2a22');
  d(O.NH_PILLAR, '金羽殘柱', 1, 0, '一根比人還高的羽骨，斷口是金色的，摸上去是溫的。', '#e0b040');
  d(O.NH_GODBONE, '神骨堆', 1, 0, '一堆大得不像話的骨頭，表面一層淡淡的金。最上面那截比你的腰還粗。', '#e8dcb0');
  d(O.NH_STELE, '石碑', 1, 0, '', '#c8c0b0');
  d(O.NH_GATE, '往下的棧道', 0, 0, '', '#e8c45a');
  d(O.NH_STONE, '風化石柱', 1, 0, '風把石柱削得一節粗一節細，像串在一起的算盤珠。');
  d(O.NH_WAGON, '翻倒的輜重車', 1, 0, '遠征軍的輜重車，翻在路邊，輪子少了一個。車板上烙著破曉的火印。', '#6a5040');
  d(O.NH_BANNER, '斷旗', 1, 0, '破曉營的旗，旗桿從中間斷了。紅布褪成了土色，「曉」字只剩一半。');
  d(O.NH_REMAINS, '披甲的遺骸', 1, 0, '', '#d8d0b8');
  d(O.NH_SHED, '骨棚', 1, 0, '長骨當柱、肋骨當樑，外頭蒙了幾張皮子。沒有頂。', '#c8bc9c');
  d(O.NH_BROW, '排好的骨頭', 1, 0, '', '#e0d8c0');
  d(O.NH_WEAP, '兵器堆', 1, 0, '撿回來的兵器，刃都鏽了，一把一把靠在骨架上。', '#8a8a92');
  d(O.NH_GEAR, '攤開的家當', 1, 0, '一塊舊布上攤著撿骨師的家當：鏟子、刷子、麻繩、一捆空白的木牌。', '#9a8a6a');
  d(O.NH_PLAQUE, '編號木牌', 1, 0, '', '#c8a070');
  d(O.NH_MOUND, '土堆', 1, 0, '', '#a8946a');
  d(O.NH_FIRE, '營火', 1, 3, '幾塊石頭圍著一堆火，火上吊著一只燻黑的鍋。');
  d(O.NH_DEADTREE, '枯樹', 1, 0, '枯死的樹，枝椏全朝東邊彎。');
  d(O.RK_OUT, '出口', 0, 0, '', '#e8c45a'); d(O.RK_DN, '下去的路', 0, 0, '', '#e8c45a'); d(O.RK_UP, '上去的路', 0, 0, '', '#e8c45a');
  d(O.RK_ARCH, '肋骨拱門', 0, 0, '一對巨大的肋骨從地裡拱出來，在頭頂合成一道門。');
  d(O.RK_BONE, '半埋的巨骨', 1, 0, '半截埋在岩裡的骨頭，粗得要兩個人合抱。');
  d(O.RK_FLAG, '斷戰旗', 1, 0, '插在岩縫裡的戰旗，布燒掉了一半。是遠征軍的。');
  d(O.RK_FEATHER, '金羽碎片', 0, 0, '');
  d(O.RK_GFEATHER, '斷羽', 1, 0, '一根斷掉的巨羽插在地上，比三個人疊起來還高，羽枝還在微微發光。', '#e8c050');
  d(O.RK_RELIC, '神骨碎片', 1, 0, '', '#e8d8a0'); d(O.RK_MOSS, '血苔', 1, 0, '', '#b02a2a');
  d(O.RK_TRAP, '陷阱', 1, 0, '', '#e0503a');
})();

/* ---------- 裂口的形狀（地圖生成與畫地共用）：A→B 一條斜線，中段最寬 ---------- */
const NH_A = [5, 56], NH_B = [47, 70];
function nhRift(x, y) {   // x、y 是格（可帶小數）→ t 沿裂口 0–1、s 離中線（往南為正）、w 這一段的半寬
  const dx = NH_B[0] - NH_A[0], dy = NH_B[1] - NH_A[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, rx = x - NH_A[0], ry = y - NH_A[1];
  const t = (rx * ux + ry * uy) / L, s = -rx * uy + ry * ux;
  const w = t < -.05 || t > 1 ? -1 : 0.5 + 5.2 * Math.pow(Math.sin(Math.PI * clamp(t, 0, 1)), .7) + (vnoise(t * 9, 0, 361) - .5) * 1.4;
  return { t, s, w };
}
const NH_SEGS = [];   // 土路的折線（格；map_nanhuang.js 生成時填），地照離折線的距離畫，邊才是圓的
const nhWallX = (y) => 3.6 + 2.6 * vnoise(y / 6, 0, 371);   // 紅霧牆的東緣（格）

/* ---------- 地：整張逐像素畫 ---------- */
const NHC = { dust: ['#b4ada0', '#a8a194', '#bdb7ab', '#9d968a', '#c6c0b5'], crack: '#787064', path: ['#968670', '#8a7a64', '#a29276'],
  strata: [['#7d6a58', '#6a5848'], ['#a89276', '#968066'], ['#8a5e44', '#7a5038'], ['#8a8276', '#7a7268'], ['#4e3a34', '#3e2e2a']],
  mist: ['#5a2c26', '#4e2420', '#64322a'] };
function nhGround(g) {
  const W = MW * 16, H = MH * 16, img = g.getImageData(0, 0, W, H), dd = img.data, cache = {};
  const col = (h) => cache[h] || (cache[h] = rgb(h));
  const put = (o, c, k) => { dd[o] = c[0] * k; dd[o + 1] = c[1] * k; dd[o + 2] = c[2] * k; dd[o + 3] = 255; };
  const tAt = (px, py) => { const x = clamp(px >> 4, 0, MW - 1), y = clamp(py >> 4, 0, MH - 1); return GR[K(x, y)]; };
  const winter = SEASON === 3;
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const o = (py * W + px) * 4, X = px / 16, Y = py / 16, t0 = tAt(px, py);
    if (t0 < 40) continue;
    // 裂口：照幾何畫（北壁地層、深處暗紅、南緣一道亮邊）
    if (X < 50 && Y > 48) {
      const r = nhRift(X, Y);
      if (r.w > 0 && Math.abs(r.s) < r.w + .2) {
        const u = r.s + r.w, span = 2 * r.w;
        if (r.s < -r.w) { put(o, col(r.s < -r.w - .1 ? '#ddd6c8' : '#f0eadc'), 1); continue; }   // 北緣的亮邊
        if (r.s > r.w) { put(o, col('#2e2622'), 1); continue; }   // 南緣：往下看不到的那一面，一道暗影
        const wallH = Math.min(span * .55, 3.4), wob = (vnoise(X / 2.5, Y / 2.5, 362) - .5) * .25;
        if (u < wallH) {
          const bi = clamp(Math.floor((u + wob) / wallH * 5), 0, 4), b = NHC.strata[bi], dk = 1 - u / wallH * .35;
          let c = vnoise(X * 3, u * 6, 363 + bi) > .55 ? b[0] : b[1];
          if (bi === 3) {   // 第四層：太平、太齊，像砌過的
            const v = ((u + wob) / wallH * 5 - 3) * 12 | 0, row = v >> 2;
            if (v % 4 === 0 || (px + row * 5) % 9 === 0) c = '#4e4842';
          } else if (h2(px, py, 364) > .97) c = shade(c, 1.25);
          if (((u + wob) / wallH * 5) % 1 < .07) c = '#3a2e28';   // 層與層之間的縫
          put(o, col(c), dk); continue;
        }
        const q = (u - wallH) / Math.max(.01, span - wallH), glow = Math.exp(-(((q - .55) / .28) ** 2)) * (.6 + .4 * vnoise(X / 2, Y / 2, 365));
        const base = [20, 10, 10], hot = [112, 28, 18];
        dd[o] = base[0] + (hot[0] - base[0]) * glow; dd[o + 1] = base[1] + (hot[1] - base[1]) * glow; dd[o + 2] = base[2] + (hot[2] - base[2]) * glow; dd[o + 3] = 255;
        if (q > .93) put(o, col('#5a4a40'), 1);   // 南壁的頂
        continue;
      }
    }
    // 其餘的地：邊界用雜訊抖開
    const jx = (vnoise(X * 1.7, Y * 1.7, 366) - .5) * 9, jy = (vnoise(X * 1.7, Y * 1.7, 367) - .5) * 9;
    let t = tAt(px + jx | 0, py + jy | 0); if (t === G.NHPIT) t = t0 === G.NHPIT ? G.NHBONE : t0;
    if (t === G.NHPATH) t = t0 === G.NHPATH ? G.NHDUST : t0;
    let pd = 9;
    if (NH_SEGS.length && (t0 === G.NHPATH || tAt(px - 16, py) === G.NHPATH || tAt(px + 16, py) === G.NHPATH || tAt(px, py - 16) === G.NHPATH || tAt(px, py + 16) === G.NHPATH)) {
      for (const [ax, ay, bx, by] of NH_SEGS) { const vx = bx - ax, vy = by - ay, q = clamp(((X - ax) * vx + (Y - ay) * vy) / (vx * vx + vy * vy || 1), 0, 1); pd = Math.min(pd, Math.hypot(X - ax - vx * q, Y - ay - vy * q)); }
      const pw = .72 + (vnoise(X / 2, Y / 2, 366) - .5) * .5; if (pd < pw) t = G.NHPATH; pd -= pw;
    }
    const n = vnoise(X / 1.6, Y / 1.6, 368) * .6 + h2(px, py, 369) * .4;
    if (t === G.NHMIST) { put(o, col(NHC.mist[n < .4 ? 1 : n < .7 ? 0 : 2]), 1); continue; }
    let c = NHC.dust[n < .3 ? 3 : n < .5 ? 1 : n < .75 ? 0 : n < .93 ? 2 : 4];
    if (t === G.NHPATH) c = NHC.path[n < .4 ? 1 : n < .8 ? 0 : 2];
    else if (pd < .3 && h2(px, py, 365) < .6 - pd * 2) c = NHC.path[1];   // 路邊踩散的土
    // 龜裂：泥地乾裂成一塊塊多邊形（Worley：離最近兩個點的距離差小＝裂縫），每塊深淺不一
    if (t !== G.NHPATH) {
      const cs = 21, gx = Math.floor(px / cs), gy = Math.floor(py / cs); let d1 = 1e9, d2 = 1e9, id = 0;
      let ax = 0, ay = 0, bx = 0, by = 0;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const cx = gx + i, cy = gy + j, fx = (cx + .15 + h2(cx, cy, 370) * .7) * cs - px, fy = (cy + .15 + h2(cx, cy, 372) * .7) * cs - py, dq = fx * fx + fy * fy; if (dq < d1) { d2 = d1; bx = ax; by = ay; d1 = dq; ax = fx; ay = fy; id = cx * 31 + cy; } else if (dq < d2) { d2 = dq; bx = fx; by = fy; } }
      const gap = (d2 - d1) / (2 * Math.hypot(bx - ax, by - ay) || 1), wide = vnoise(X / 4, Y / 4, 371) > .55 ? 1.6 : 1;
      if (gap < wide) c = NHC.crack; else if (gap < wide + 1.2) c = shade(c, 1.08); else c = shade(c, .95 + h2(id, 3, 373) * .09);
    }
    if (t === G.NHPATH && Math.abs(((py + jy * .3) % 16) - 8) > 5 && h2(px >> 1, py >> 1, 373) > .6) c = shade(c, .9);   // 車轍
    // 碎骨：骨地多、荒地少
    const bh = h2(px >> 2, py >> 1, 374), bp = t === G.NHBONE ? .935 : .992;
    if (bh > bp && t !== G.NHPATH) c = h2(px >> 2, py >> 1, 375) > .5 ? '#ece4d0' : '#d8cfb8';
    else if (h2(px >> 2, (py - 1) >> 1, 374) > bp && t !== G.NHPATH) c = shade(c, .82);
    let k = 1;
    const wx = nhWallX(Y), dm = X - wx;
    if (dm < 2.5) { const a = (1 - dm / 2.5) * .4, q = rgb(c); dd[o] = q[0] * (1 - a) + 130 * a; dd[o + 1] = q[1] * (1 - a) + 50 * a; dd[o + 2] = q[2] * (1 - a) + 40 * a; dd[o + 3] = 255; continue; }   // 霧牆邊染紅
    if (winter && n > .8) c = '#d8dce0';
    put(o, col(c), k);
  }
  g.putImageData(img, 0, 0);
}

/* ---------- 物件 ---------- */
const NHB = { bone: '#e8e0cc', bone2: '#cfc5ac', bone3: '#a89c82', gold: '#e8c050', gold2: '#b88a2a', gold3: '#fff0a0', rust: '#8a5a3a', wood: '#7a5a3a', wood2: '#5a4028', red: '#8a2a22' };
function nhBoneH(g, x, y, L, c) {   // 一根橫放的長骨（兩頭膨大）
  c = c || NHB.bone; R(g, OUT, x, y - 1, L, 4); R(g, OUT, x - 1, y - 2, 3, 6); R(g, OUT, x + L - 2, y - 2, 3, 6);
  R(g, c, x, y, L, 2); R(g, c, x - 0, y - 1, 2, 4); R(g, c, x + L - 2, y - 1, 2, 4); R(g, NHB.bone2, x, y + 1, L, 1);
}
const NH_SKULL = ['.ooooo.', 'owwwwwo', 'owwwwwo', 'oeeweeo', 'oeeweeo', '.owewo.', '.oWoWo.', '..ooo..'];
function nhSkull(g, x, y, c) { PX(g, NH_SKULL, { o: OUT, w: c || NHB.bone, W: NHB.bone2, e: '#2a2228' }, x, y - 1); }
function buildNanhuangSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(30,20,20,.3)', x + 1, y, w - 2, 1); R(g, 'rgba(30,20,20,.36)', x, y + 1, w, 1); };
  // 金羽殘柱：一根斷掉的巨羽插在地上，羽軸金、羽枝暗金，斷口發亮；v0 高、v1 斷得矮、v2 歪的
  defObj(O.NH_PILLAR, 16, 40, 3, 2, (g, v, f) => {
    const top = [4, 16, 9][v], lean = v === 2 ? 1 : 0;
    shadow(g, 3, 38, 10);
    for (let y = top; y < 39; y++) {
      const x = 7 + (lean ? Math.round((39 - y) / 9) : 0), w = 1 + Math.round(3 * Math.min(1, (y - top) / 14));
      R(g, OUT, x - w - 1, y, w * 2 + 3, 1); R(g, y % 3 ? '#9a7024' : '#866020', x - w, y, w, 1); R(g, '#c89a3a', x + 1, y, w, 1); R(g, NHB.gold, x, y, 1, 1);
      if (y % 4 === 0 && y > top + 3) { R(g, '#b88a2a', x - w - 1, y + 1, 1, 1); R(g, '#d8aa40', x + w + 1, y + 1, 1, 1); }
    }
    const tx = 7 + (lean ? Math.round((39 - top) / 9) : 0);
    R(g, OUT, tx - 2, top - 1, 5, 2); R(g, f ? NHB.gold3 : '#ffe080', tx - 1, top - 1, 3, 1);   // 斷口
    if (f) R(g, 'rgba(255,230,140,.7)', tx, top - 3, 1, 1);
    for (const [x, y] of [[3, 36], [11, 37]]) R(g, NHB.gold2, x, y, 2, 1);   // 掉在腳邊的羽枝
  });
  // 神骨堆：寬兩格，幾截巨大的骨頭疊在一起，帶一層淡金
  defObj(O.NH_GODBONE, 32, 26, 1, 2, (g, v, f) => {
    R(g, 'rgba(30,20,20,.34)', 2, 23, 28, 3);
    nhBoneH(g, 3, 19, 26, '#e0d4b0'); nhBoneH(g, 6, 13, 20, '#ece2c0');
    R(g, OUT, 18, 4, 9, 12); R(g, '#e6dab8', 19, 5, 7, 10); R(g, '#c8b88a', 24, 5, 2, 10); R(g, OUT, 20, 8, 2, 2); R(g, OUT, 23, 8, 2, 2);   // 一顆巨大的頭骨（像鳥）
    R(g, OUT, 14, 9, 5, 3); R(g, '#d8a040', 15, 10, 4, 1);   // 喙
    for (const [x, y] of [[8, 12], [13, 18], [22, 20], [26, 13]]) R(g, f ? NHB.gold3 : NHB.gold, x, y, 1, 1);
    R(g, 'rgba(232,192,80,.25)', 5, 11, 22, 3);
  });
  // 石碑：灰白的石頭，刻著字；碑頂一隻金雞的浮雕
  defObj(O.NH_STELE, 16, 26, 1, 1, (g) => {
    shadow(g, 2, 24, 12);
    R(g, OUT, 2, 4, 12, 21); R(g, '#b8b0a2', 3, 5, 10, 19); R(g, '#d0c8ba', 3, 5, 2, 19); R(g, '#968e80', 12, 5, 1, 19);
    R(g, OUT, 4, 1, 8, 4); R(g, '#c8c0b2', 5, 2, 6, 3); R(g, NHB.gold2, 7, 2, 2, 2); R(g, '#c83a2a', 8, 1, 1, 1);
    for (let y = 8; y < 22; y += 3) R(g, '#6a6258', 5, y, 6, 1);
    R(g, '#8a2a22', 5, 20, 2, 2);
  });
  // 往下的棧道：從南緣往北伸進裂口，木板一級級往下，兩邊扶繩；越往北越暗
  defObj(O.NH_GATE, 16, 32, 1, 2, (g, v, f) => {
    for (let i = 0; i < 8; i++) { const y = 28 - i * 4, dk = 1 - i * .1; R(g, OUT, 2, y - 1, 12, 4); R(g, shade('#8a6a44', dk), 3, y, 10, 2); R(g, shade('#6a4e30', dk), 3, y + 2, 10, 1); }
    for (const x of [1, 14]) { R(g, '#5a4028', x, 2, 1, 30); for (let y = 4; y < 32; y += 6) R(g, '#3a2a1a', x - 1, y, 3, 2); }
    R(g, 'rgba(10,4,4,.6)', 2, 0, 12, 8); R(g, f ? 'rgba(200,50,30,.35)' : 'rgba(170,40,30,.25)', 4, 0, 8, 3);
  });
  // 風化石柱：一節粗一節細，像串起來的算盤珠；v0 高 v1 矮
  defObj(O.NH_STONE, 16, 32, 2, 1, (g, v) => {
    shadow(g, 3, 30, 11);
    const segs = v ? [[5.5, 5], [3.5, 4], [5, 5], [3, 3]] : [[6, 5], [3.5, 4], [5.5, 5], [3, 4], [4.5, 4], [2.5, 3]]; let y = 30;
    for (const [hw, h] of segs) { y -= h; blob(g, 8 + (y % 3 === 0 ? .5 : 0), y + h / 2, hw + .6, h / 2 + .9, 356 + y, [OUT, '#7e7668', '#a49a8a', '#c4bcae']); R(g, 'rgba(60,50,40,.35)', 8 - hw + 1 | 0, y + h - 1, hw * 2 - 1 | 0, 1); }
    R(g, '#d8d0c2', 6, y + 1, 3, 1);
  });
  // 翻倒的輜重車（寬兩格）：車板朝天、一個輪子歪在旁邊、散了幾個麻袋；v1 方向反過來
  defObj(O.NH_WAGON, 32, 24, 2, 1, (g, v) => {
    g.save(); if (v) { g.translate(32, 0); g.scale(-1, 1); }
    R(g, 'rgba(30,20,20,.32)', 2, 21, 28, 3);
    R(g, OUT, 3, 8, 22, 13); R(g, '#7a5a3a', 4, 9, 20, 11); for (let x = 6; x < 24; x += 4) R(g, '#5a4028', x, 9, 1, 11); R(g, '#8a6a44', 4, 9, 20, 1);
    R(g, '#c8743a', 9, 13, 5, 3); R(g, '#e8a04a', 10, 14, 3, 1);   // 破曉的火印
    R(g, OUT, 1, 12, 3, 2); R(g, '#5a4028', 0, 12, 3, 1);   // 車轅
    for (let a = 0; a < 16; a++) { const x = 25 + Math.round(Math.cos(a / 16 * 6.28) * 4), y = 7 + Math.round(Math.sin(a / 16 * 6.28) * 4); R(g, OUT, x, y, 2, 2); R(g, '#6a4a30', x, y, 1, 1); }
    R(g, '#4a3220', 25, 3, 1, 9); R(g, '#4a3220', 21, 7, 9, 1);   // 輪輻
    R(g, OUT, 24, 15, 7, 6); R(g, '#a89068', 25, 16, 5, 4); R(g, '#8a7454', 25, 19, 5, 1);   // 麻袋
    R(g, OUT, 3, 17, 5, 4); R(g, '#9a8460', 4, 18, 3, 2);
    g.restore();
  });
  // 斷旗：v0 斷了半截還立著、布垂下；v1 整根倒在地上
  defObj(O.NH_BANNER, 16, 30, 2, 2, (g, v, f) => {
    if (v) { R(g, 'rgba(30,20,20,.3)', 0, 27, 16, 2); R(g, '#4a3826', 0, 24, 16, 2); R(g, OUT, 3, 20, 10, 6); R(g, '#7a3a2a', 4, 21, 8, 4); R(g, '#b8803a', 6, 22, 2, 2); return; }
    shadow(g, 5, 28, 6);
    R(g, OUT, 6, 10, 3, 19); R(g, '#5a4028', 7, 11, 1, 18); R(g, '#d8c8a8', 6, 9, 3, 2);   // 斷口
    for (let y = 11; y < 24; y++) { const sw = Math.round(Math.sin(y / 3 + f) * .6); R(g, OUT, 9 + sw, y, 6, 1); R(g, y < 18 ? '#8a3a2a' : '#6a3024', 9 + sw, y, 5, 1); }
    R(g, '#c8903a', 11, 13, 2, 3); R(g, '#c8903a', 10, 14, 1, 1);   // 半個「曉」
    R(g, '#5a4028', 1, 26, 6, 2);   // 斷下來那截
  });
  // 披甲的遺骸：鏽甲裡的白骨，頭盔滾在一邊；v1 翻過了（甲片掀開、骨頭散了）
  defObj(O.NH_REMAINS, 16, 16, 2, 1, (g, v) => {
    R(g, 'rgba(30,20,20,.28)', 1, 13, 14, 2);
    if (v) { R(g, OUT, 3, 9, 8, 4); R(g, '#6a4a3a', 4, 10, 6, 2); nhBoneH(g, 2, 6, 7); nhBoneH(g, 9, 12, 5); nhSkull(g, 10, 3, '#d8d0bc'); return; }
    R(g, OUT, 3, 5, 9, 8); R(g, '#7a5a44', 4, 6, 7, 6); R(g, '#9a7050', 4, 6, 7, 1); for (let y = 7; y < 12; y += 2) R(g, '#5a3e2e', 4, y, 7, 1);   // 鏽甲
    nhSkull(g, 11, 3); R(g, OUT, 0, 9, 4, 4); R(g, '#7a7a84', 1, 10, 2, 2);   // 頭骨、旁邊的頭盔
    nhBoneH(g, 4, 13, 8); R(g, NHB.bone, 2, 6, 1, 3);
    R(g, '#c8a040', 7, 8, 2, 1);   // 胸前一塊軍牌
  });
  // 骨棚：長骨當柱、肋骨當樑；後牆蒙著皮子，兩邊是骨頭編的格子，前面敞開；沒有頂
  const SH_W = 48, SH_H = 56;
  defObj(O.NH_SHED, SH_W, SH_H, 1, 1, (g) => {
    R(g, 'rgba(30,20,20,.3)', 2, SH_H - 3, SH_W - 4, 3);
    // 地：踩實的土、幾張皮子鋪著
    R(g, '#8a7a64', 3, 20, SH_W - 6, SH_H - 22); R(g, '#7a6a56', 3, 20, SH_W - 6, 2);
    R(g, OUT, 6, 26, 18, 12); R(g, '#8a6a4a', 7, 27, 16, 10); R(g, '#a07a54', 7, 27, 16, 2);   // 皮子
    R(g, OUT, 28, 24, 12, 8); R(g, '#6a6a5a', 29, 25, 10, 6);   // 一卷鋪蓋
    R(g, OUT, 30, 35, 8, 6); R(g, '#5a6a7a', 31, 36, 6, 4); R(g, '#7a8a9a', 31, 36, 6, 1);   // 洗骨頭的水盆
    nhBoneH(g, 31, 38, 5);
    // 後牆：皮子繃在骨柱之間
    R(g, OUT, 2, 2, SH_W - 4, 20); R(g, '#7a6650', 3, 3, SH_W - 6, 18);
    for (let x = 3; x < SH_W - 3; x++) { const s = Math.round(Math.sin(x / 5) * 1.5); R(g, '#8e7a60', x, 5 + s, 1, 2); R(g, '#665440', x, 15 + s, 1, 2); }
    R(g, '#5a4a38', 16, 3, 1, 18); R(g, '#5a4a38', 31, 3, 1, 18);   // 皮子的接縫
    // 骨柱：四角、後牆中間；柱頭一顆頭骨
    const post = (x, y0, y1) => { R(g, OUT, x - 1, y0, 5, y1 - y0); R(g, NHB.bone, x, y0, 3, y1 - y0); R(g, NHB.bone2, x + 2, y0, 1, y1 - y0); R(g, OUT, x - 2, y1 - 2, 7, 3); R(g, NHB.bone, x - 1, y1 - 2, 5, 2); };
    post(1, 0, 22); post(SH_W - 4, 0, 22); post(22, 0, 22); post(1, 18, SH_H - 2); post(SH_W - 4, 18, SH_H - 2);
    nhSkull(g, 0, SH_H - 30); nhSkull(g, SH_W - 6, SH_H - 30);
    // 兩邊：肋骨編的格子
    for (const x0 of [2, SH_W - 5]) for (let y = 22; y < SH_H - 6; y += 5) { R(g, OUT, x0 - 1, y, 5, 3); R(g, NHB.bone2, x0, y + 1, 3, 1); }
    // 頂上一道肋骨樑（從後牆拱到前柱，沒有頂）
    for (let i = 0; i < 3; i++) { const x = 8 + i * 14; for (let y = 3; y < 22; y++) { const dx = Math.round(Math.sin((y - 3) / 19 * Math.PI) * 3); R(g, OUT, x + dx - 1, y, 3, 1); R(g, NHB.bone, x + dx, y, 1, 1); } }
  });
  OBJSPR[O.NH_SHED].ox = 0;
  // 排好的骨頭：v0 長骨、v1 肋骨、v2 頭骨；每具繫一塊小木牌；v3–5 蓋著布（紅霧潮的時候）
  defObj(O.NH_BROW, 16, 16, 6, 1, (g, v) => {
    if (v >= 3) {   // 蓋布：灰白的粗布，底下鼓起骨頭的形狀，四角壓著石頭
      R(g, 'rgba(30,20,20,.28)', 0, 12, 16, 3); R(g, OUT, 0, 4, 16, 9); R(g, '#a8a090', 0, 5, 16, 7); R(g, '#bcb4a4', 0, 5, 16, 2);
      for (let x = 2; x < 16; x += 5) R(g, '#c8c0b0', x, 7 + (v % 2), 3, 2);
      R(g, '#6a6458', 1, 11, 2, 2); R(g, '#6a6458', 13, 11, 2, 2); return;
    }
    R(g, 'rgba(30,20,20,.22)', 1, 11, 14, 2);
    if (v === 0) { nhBoneH(g, 2, 5, 12); nhBoneH(g, 3, 10, 11, NHB.bone2); }
    if (v === 1) { R(g, OUT, 7, 2, 2, 11); R(g, NHB.bone2, 7, 2, 1, 11); for (let i = 0; i < 4; i++) { const y = 3 + i * 3; for (let x = 0; x < 6; x++) { const yy = y + Math.round(x * x / 14); R(g, OUT, 6 - x, yy, 1, 2); R(g, NHB.bone, 6 - x, yy, 1, 1); R(g, OUT, 9 + x, yy, 1, 2); R(g, NHB.bone, 9 + x, yy, 1, 1); } } }
    if (v === 2) { nhSkull(g, 1, 4); nhSkull(g, 9, 5, '#ddd4be'); }
    R(g, '#a87a4a', 12, 11, 3, 3); R(g, '#c89a6a', 12, 11, 3, 1); R(g, '#3a2a1a', 13, 12, 1, 1);   // 木牌
  });
  // 兵器堆：靠在骨架上的一捆鏽刀鏽槍
  defObj(O.NH_WEAP, 16, 28, 1, 1, (g) => {
    shadow(g, 1, 26, 14);
    R(g, OUT, 1, 10, 14, 3); R(g, NHB.bone2, 2, 11, 12, 1);   // 骨架的橫骨
    for (const [x, L, c] of [[3, 24, '#8a8a92'], [5, 20, '#7a6e62'], [7, 26, '#9a9aa2'], [10, 19, '#8a7a6a'], [12, 23, '#7a7a84']]) { R(g, OUT, x - 1, 27 - L, 3, L); R(g, c, x, 27 - L, 1, L - 1); R(g, NHB.rust, x, 27 - L + 3, 1, 2); }
    R(g, OUT, 6, 0, 3, 4); R(g, '#b8b8c0', 7, 0, 1, 3);   // 槍頭
    R(g, OUT, 2, 20, 12, 7); R(g, '#6a5a4a', 3, 21, 10, 5); R(g, '#8a8a92', 4, 22, 8, 1);   // 地上一堆
  });
  // 攤開的家當（寬兩格）：一塊舊布、鏟子、刷子、麻繩、一捆空白的木牌、一只籃子
  defObj(O.NH_GEAR, 32, 16, 1, 1, (g) => {
    R(g, 'rgba(30,20,20,.25)', 1, 13, 30, 2); R(g, OUT, 1, 3, 30, 11); R(g, '#8a7e66', 2, 4, 28, 9); R(g, '#9a8e74', 2, 4, 28, 1);
    R(g, '#5a4028', 4, 6, 9, 1); R(g, '#9a9aa2', 12, 5, 3, 3);   // 鏟子
    R(g, '#6a4a2e', 4, 9, 5, 2); R(g, '#d8c8a0', 4, 11, 5, 1);   // 刷子
    for (let i = 0; i < 4; i++) R(g, '#c8a070', 17 + i * 2, 6, 1, 5);   // 空白木牌
    R(g, '#b89a6a', 16, 6, 9, 1);
    for (let a = 0; a < 10; a++) R(g, '#a8925e', 25 + Math.round(Math.cos(a) * 2), 8 + Math.round(Math.sin(a) * 2), 1, 1);   // 一圈麻繩
  });
  // 土堆：營地邊上新翻的土；v1 挖開了
  defObj(O.NH_MOUND, 16, 16, 2, 1, (g, v) => {
    R(g, 'rgba(30,20,20,.28)', 1, 13, 14, 2);
    blob(g, 8, 9, 6.5, 4.5, 376, ['#6a5a44', '#7e6c52', '#927e62', '#a8946e']);
    if (v) { R(g, '#3a2e24', 5, 8, 6, 3); R(g, '#5a4a38', 5, 8, 6, 1); } else { R(g, '#c8a070', 9, 3, 2, 6); R(g, '#3a2a1a', 9, 5, 2, 1); }   // 插著一塊木牌
  });
  // 營火：一圈石頭、火上吊一只燻黑的鍋
  defObj(O.NH_FIRE, 16, 22, 1, 3, (g, v, f) => {
    R(g, 'rgba(30,20,20,.3)', 1, 19, 14, 2);
    for (const [x, y] of [[1, 15], [4, 18], [9, 18], [12, 15], [3, 13], [11, 12]]) { R(g, OUT, x, y, 4, 3); R(g, '#8a8278', x, y, 3, 2); }
    R(g, '#2a1a10', 4, 14, 8, 4); R(g, '#5a3a20', 5, 15, 6, 1);
    flame(g, 6, 15, f % 2, true);
    R(g, '#3a2a1a', 2, 2, 1, 14); R(g, '#3a2a1a', 13, 2, 1, 14); R(g, '#3a2a1a', 2, 2, 12, 1); R(g, '#555', 8, 3, 1, 3);
    R(g, OUT, 5, 5, 7, 5); R(g, '#2a2a2e', 6, 6, 5, 3); R(g, '#4a4a52', 6, 6, 5, 1);
    if (f === 1) R(g, 'rgba(220,220,220,.5)', 7, 3, 1, 1); if (f === 2) R(g, 'rgba(220,220,220,.4)', 9, 1, 1, 1);
  });
  // 枯樹：枝椏全朝東彎（風從西邊的霧牆吹過來）
  defObj(O.NH_DEADTREE, 16, 30, 2, 1, (g, v) => {
    shadow(g, 4, 28, 9);
    R(g, OUT, 6, 10, 4, 19); R(g, '#6a5a4a', 7, 11, 2, 18); R(g, '#8a7a68', 7, 11, 1, 18);
    const br = v ? [[8, 12, 6, -1], [8, 18, 5, -2], [7, 15, 3, 1]] : [[8, 11, 7, -2], [8, 16, 6, -1], [7, 20, 4, 1], [8, 6, 5, -1]];
    for (const [x0, y0, L, dy] of br) for (let i = 0; i < L; i++) { const x = x0 + i * (dy > 0 ? -1 : 1), y = y0 + Math.round(i * dy / 3) - (i >> 1); R(g, OUT, x, y - 1, 2, 3); R(g, '#6a5a4a', x, y, 1, 1); }
    R(g, OUT, 7, 6, 2, 5); R(g, '#6a5a4a', 7, 6, 1, 5);
  });
  // 南荒的血苔：照紅霧那邊的血苔叢
  if (OBJSPR[O.GN_MOSS]) OBJSPR[O.GN_NHMOSS] = OBJSPR[O.GN_MOSS];
  nhPlaqueSprite();
  buildRiftSprites();
}
// 編號木牌：數字用 3×5 的小字畫（四千一百零七起，賣他一塊軍牌加一）
const NH_DIGIT = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001001010010', '111101111101111', '111101111001111'];
function nhPlaqueNo() { return 4107 + ((typeof S === 'object' && S && S.nh && S.nh.tags) || 0); }
function nhPlaqueSprite() {
  const s = String(nhPlaqueNo());
  defObj(O.NH_PLAQUE, 24, 26, 1, 1, (g) => {
    R(g, 'rgba(30,20,20,.3)', 9, 24, 7, 2);
    R(g, OUT, 11, 12, 3, 13); R(g, '#5a4028', 12, 12, 1, 13);   // 樁
    const w = s.length * 4 + 3; R(g, OUT, 12 - (w >> 1), 2, w, 11); R(g, '#c8a070', 13 - (w >> 1), 3, w - 2, 9); R(g, '#d8b488', 13 - (w >> 1), 3, w - 2, 1);
    for (let i = 0; i < s.length; i++) { const bits = NH_DIGIT[+s[i]], x0 = 14 - (w >> 1) + i * 4; for (let j = 0; j < 15; j++) if (bits[j] === '1') R(g, '#3a2414', x0 + j % 3, 5 + ((j / 3) | 0), 1, 1); }
    R(g, '#8a6a44', 12, 1, 1, 2);   // 掛繩
  });
  OBJSPR[O.NH_PLAQUE].ox = -4;
}

/* ---------- 裂口地城的物件 ---------- */
function buildRiftSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(10,4,4,.32)', x + 1, y, w - 2, 1); R(g, 'rgba(10,4,4,.4)', x, y + 1, w, 1); };
  const steps = (g, down, sky) => {
    R(g, '#0a0404', 1, 1, 14, 15);
    for (let i = 0; i < 5; i++) { const y = down ? 3 + i * 2 : 13 - i * 2, w = down ? 12 - i * 2 : 12, x = down ? 2 + i : 2, c = shade('#6a3a30', down ? 1 - i * .16 : .55 + i * .12); R(g, c, x, y, w, 2); R(g, shade(c, 1.3), x, y, w, 1); }
    for (const x of [1, 14]) R(g, '#5a4028', x, 1, 1, 15);   // 木樁扶手（遠征軍釘的）
    if (sky) { R(g, 'rgba(220,200,180,.4)', 3, 2, 10, 2); R(g, 'rgba(220,200,180,.18)', 3, 4, 10, 3); }
    if (down) R(g, 'rgba(220,50,30,.35)', 6, 12, 4, 3);
  };
  defObj(O.RK_OUT, 16, 16, 1, 1, (g) => steps(g, false, true));
  defObj(O.RK_UP, 16, 16, 1, 1, (g) => steps(g, false, false));
  defObj(O.RK_DN, 16, 16, 1, 1, (g) => steps(g, true, false));
  // 肋骨拱門：兩根巨肋從地裡拱起，在頭頂合起來（不擋路）
  defObj(O.RK_ARCH, 16, 36, 1, 1, (g) => {
    for (let y = 0; y < 34; y++) {
      const a = y / 33, dx = Math.round(Math.sqrt(Math.max(0, 1 - (1 - a) ** 2)) * 6);
      for (const sx of [-1, 1]) { const x = 8 + sx * dx - (sx < 0 ? 2 : 0); R(g, OUT, x - 1, y, 4, 1); R(g, y < 4 ? '#f0e6cc' : NHB.bone, x, y, 2, 1); if (y > 20) R(g, NHB.bone3, x + (sx < 0 ? 0 : 1), y, 1, 1); }
    }
    R(g, 'rgba(10,4,4,.35)', 0, 33, 4, 3); R(g, 'rgba(10,4,4,.35)', 12, 33, 4, 3);
  });
  // 半埋的巨骨：v0 一截長骨斜插、v1 一節脊椎、v2 一隻爪
  defObj(O.RK_BONE, 16, 22, 3, 1, (g, v) => {
    shadow(g, 1, 20, 14);
    if (v === 0) { for (let i = 0; i < 14; i++) { const x = 2 + i, y = 18 - Math.round(i * .9); R(g, OUT, x - 1, y - 2, 3, 6); R(g, NHB.bone, x, y - 1, 1, 4); R(g, NHB.bone3, x, y + 2, 1, 1); } R(g, OUT, 13, 2, 4, 6); R(g, NHB.bone, 14, 3, 2, 4); }
    else if (v === 1) { for (let i = 0; i < 3; i++) { const x = 2 + i * 4; R(g, OUT, x, 8 + i, 5, 11 - i); R(g, NHB.bone, x + 1, 9 + i, 3, 9 - i); R(g, NHB.bone3, x + 1, 16, 3, 2); R(g, OUT, x + 2, 4 + i, 1, 5); } }
    else { for (const [x, L] of [[3, 12], [7, 15], [11, 11]]) { for (let j = 0; j < L; j++) { R(g, OUT, x - 1 + (j > L - 4 ? 1 : 0), 19 - j, 3, 1); R(g, '#d8cca8', x + (j > L - 4 ? 1 : 0), 19 - j, 1, 1); } R(g, NHB.gold, x + 1, 19 - L, 1, 1); } }
    R(g, '#4a2420', 0, 19, 16, 2);   // 埋進去的那一截邊上的土
  });
  // 斷戰旗：插在岩縫裡，布燒掉一半
  defObj(O.RK_FLAG, 16, 30, 2, 2, (g, v, f) => {
    shadow(g, 4, 28, 8);
    R(g, OUT, 6, v ? 8 : 3, 3, 26 - (v ? 8 : 3)); R(g, '#4a3424', 7, v ? 9 : 4, 1, 24 - (v ? 8 : 3));
    const t = v ? 9 : 4;
    for (let y = t; y < t + 12; y++) { const sw = Math.round(Math.sin(y / 3 + f * 1.3) * .8), L = y > t + 7 ? 3 : 7; R(g, OUT, 9 + sw, y, L + 1, 1); R(g, y % 3 ? '#7a2a20' : '#5a1e18', 9 + sw, y, L, 1); }
    R(g, '#2a1410', 13, t + 8, 2, 3); R(g, '#c88a3a', 11, t + 3, 2, 2);
  });
  // 金羽碎片：地上幾片小羽（不擋路），v0–2
  defObj(O.RK_FEATHER, 16, 16, 3, 2, (g, v, f) => {
    const P = [[[3, 9], [9, 5]], [[5, 11], [11, 8], [7, 3]], [[2, 4], [8, 10]]][v];
    for (const [x, y] of P) { for (let i = 0; i < 5; i++) R(g, i === 0 ? '#fff0a0' : i < 3 ? '#e0b040' : '#a8802a', x + i, y - (i >> 1), 1, 1); R(g, '#8a6a20', x + 1, y + 1, 3, 1); }
    if (f) R(g, 'rgba(255,240,160,.8)', P[0][0] + 1, P[0][1] - 1, 1, 1);
  });
  // 斷羽（寬兩格）：一根巨羽插在神墜處正中，羽枝還發著金光
  defObj(O.RK_GFEATHER, 32, 60, 1, 2, (g, v, f) => {
    R(g, 'rgba(10,4,4,.4)', 4, 56, 24, 4);
    for (let y = 2; y < 58; y++) {
      const a = (y - 2) / 56, cx = 16 + Math.round(Math.sin(a * 2.2) * 3), vane = Math.round(Math.sin(a * Math.PI) * 11 * (a < .15 ? a / .15 : 1));
      for (let x = -vane; x <= vane; x++) { if ((y + Math.abs(x)) % 4 === 0 && Math.abs(x) > 2) continue; const e = Math.abs(x) / Math.max(1, vane); R(g, e > .85 ? OUT : e > .6 ? '#a8802a' : e > .3 ? '#d8a840' : '#e8c050', cx + x, y, 1, 1); }
      R(g, '#fff0b0', cx, y, 1, 1);
    }
    R(g, OUT, 14, 0, 5, 3); R(g, f ? '#fff6c8' : '#ffe080', 15, 0, 3, 2);   // 斷口
    for (let i = 0; i < 6; i++) R(g, f ? '#fff6c8' : '#e8c050', 6 + h2(i, 1, 377) * 20 | 0, 10 + h2(i, 2, 377) * 40 | 0, 1, 1);
  });
  // 神骨碎片：岩縫裡露出一截淡金的骨；挖過只剩碎屑
  defObj(O.RK_RELIC, 16, 16, 2, 2, (g, v, f) => {
    shadow(g, 1, 13, 14);
    if (v) { for (const [x, y] of [[3, 10], [8, 11], [11, 9]]) { R(g, OUT, x, y, 3, 2); R(g, '#8a7a5a', x, y, 2, 1); } return; }
    blob(g, 8, 10, 6.5, 4.5, 378, ['#2a1210', '#3a1a16', '#4a221c', '#5a2c24']);
    nhBoneH(g, 4, 7, 8, '#e8d8a0'); R(g, f ? NHB.gold3 : NHB.gold, 6, 7, 2, 1); R(g, f ? NHB.gold3 : NHB.gold, 10, 8, 1, 1);
  });
  // 血苔：岩上一片暗紅的苔，冒著細細的紅霧；採過只剩黑斑
  defObj(O.RK_MOSS, 16, 16, 2, 2, (g, v, f) => {
    if (v) { R(g, '#2a1210', 3, 9, 10, 4); return; }
    blob(g, 8, 10, 6.5, 4.5, 379, ['#4a0e0e', '#6a1616', '#8a2020', '#b02a2a']);
    for (const [x, y] of [[5, 8], [9, 9], [11, 11], [6, 12]]) R(g, '#e04a3a', x, y, 1, 1);
    R(g, `rgba(220,60,50,${f ? .35 : .2})`, 5 + f, 3, 6, 3);
  });
  // 察覺了的陷阱：v0 紅霧縫、v1 落石、v2 絆索；四角白灰記號
  const chalk = (g) => { for (const [x, y] of [[0, 3], [13, 3], [0, 14], [13, 14]]) { R(g, '#d8d0b8', x, y, 3, 1); R(g, '#d8d0b8', x + (x ? 2 : 0), y + (y > 8 ? -2 : 0), 1, 3); } };
  defObj(O.RK_TRAP, 16, 16, 3, 2, (g, v, f) => {
    chalk(g);
    if (v === 0) { R(g, '#0a0202', 3, 10, 10, 2); R(g, '#2a0808', 4, 9, 8, 1); for (const [x, y] of [[5, 6], [8, 4], [10, 7], [6, 2]]) R(g, `rgba(220,60,40,${f ? .6 : .4})`, x + f, y - f, 3, 2); return; }
    if (v === 2) { for (let x = 1; x < 15; x++) R(g, '#b8a878', x, 9, 1, 1); R(g, '#4a3424', 1, 8, 1, 3); R(g, '#4a3424', 14, 8, 1, 3); R(g, '#c8a040', 8, 8, 2, 2); return; }
    R(g, 'rgba(10,4,4,.3)', 3, 12, 10, 2);
    for (const [x, y, w] of [[4, 8, 4], [8, 7, 4], [6, 5, 4], [3, 10, 3], [9, 10, 4]]) { R(g, OUT, x - 1, y - 1, w + 2, 4); R(g, '#5a3a32', x, y, w, 2); R(g, '#7a5248', x, y, w - 1, 1); }
  });
}
{ const BR0 = buildRoadSprites; buildRoadSprites = function () { BR0(); buildNanhuangSprites(); }; }

/* ---------- 酉神殘影（BEAST 色盤：a 羽、A 暗羽、y 金、r 冠、w 眼白） ---------- */
BEAST.rooster = [
  '......rr........',
  '.....rrrr.......',
  '....oorrro......',
  '...oaaaaao......',
  '..yoawaaaAo.....',
  '.yyoaaaaaAo.....',
  '..oorraaAo......',
  '....oraaAo...oo.',
  '...oaaaaaAo.oAyo',
  '..oaaayyaaAoAyAo',
  '.oaaayyyyaaAAyo.',
  '.oaaayyyaaaaAo..',
  '..oaaaaaaaAAo...',
  '...ooaaaAAoo....',
  '.....oy.oy......',
  '....yyo.yyo.....'];
Object.assign(FOE_SPR, { rooster: { spr: 'rooster', fur: '#c89a3a' },
  soldier_dead: { head: 'skull', hair: '#d8d0bc', skin: 0, body: 'armor', cloth: '#6a3a30', pants: '#3a3034', trim: '#e0d8c0' } });

/* ---------- 地城的地與牆（rift 開頭的圖）：暗紅岩地、紅霧流過的地（G.ASH）、暗紅岩壁帶層理 ---------- */
const inRk = () => typeof CUR_MAP === 'string' && CUR_MAP.startsWith('rift');
const rkDepth = () => (inRk() ? +CUR_MAP.slice(4) : 0);
const RKC = { rock: ['#3a1c18', '#44221c', '#4e2820', '#2e1612', '#5e3428'], mist: ['#4a1210', '#561614', '#601a16'],
  wall: { top: '#0e0606', top2: '#241010', face: ['#4a2420', '#5a2c24', '#3a1a16', '#6a3a2c', '#46241e'] } };
{
  const DG0 = dunGround;
  dunGround = function (g, t, px, py, tx, ty, nb) {
    if (!inRk()) return DG0(g, t, px, py, tx, ty, nb);
    if (t === G.DROCK) { R(g, '#060202', px, py, 16, 16); return; }
    const d = rkDepth();
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const X = px + x, Y = py + y, cell = vnoise(X / 5, Y / 5, 380), edge = Math.abs(vnoise(X / 4, Y / 4, 381) - .5), n = cell * .7 + h2(X, Y, 382) * .3;
      let c = edge < .03 ? '#1a0a08' : n < .35 ? RKC.rock[3] : n < .55 ? RKC.rock[0] : n < .78 ? RKC.rock[1] : RKC.rock[2];
      if (t === G.ASH) c = edge < .03 ? '#2a0a08' : RKC.mist[n < .4 ? 0 : n < .7 ? 1 : 2];   // 紅霧流過的地：顏色更紅、更潮
      g.fillStyle = c; g.fillRect(X, Y, 1, 1);
    }
    // 骨渣、金羽的屑：越深越多
    if (h2(tx, ty, 383) < .3) { const x = px + 2 + (h2(tx, ty, 384) * 10 | 0), y = py + 3 + (h2(tx, ty, 385) * 9 | 0); R(g, '#b8ac90', x, y, 3, 1); R(g, '#8a806a', x + 1, y + 1, 2, 1); }
    for (let i = 0; i < d; i++) if (h2(tx * 3 + i, ty, 386) < .12 + d * .04) { const x = px + 1 + (h2(tx, ty * 5 + i, 387) * 13 | 0), y = py + 1 + (h2(tx * 7 + i, ty, 388) * 13 | 0); R(g, '#e0b040', x, y, 2, 1); R(g, '#fff0a0', x, y, 1, 1); }
  };
  const DW0 = drawDunWall;
  drawDunWall = function (g, sx, sy, tx, ty, k) {
    if (!inRk()) return DW0(g, sx, sy, tx, ty, k);
    const floor = (kk) => kk >= 0 && kk < MW * MH && OB[kk] !== O.DWALL && GR[kk] !== G.DROCK;
    let near = false; for (const dd of [-MW - 1, -MW, -MW + 1, -1, 1, MW - 1, MW, MW + 1]) if (floor(k + dd)) { near = true; break; }
    if (!near) return;
    const p = RKC.wall, south = ty < MH - 1 && !floor(k + MW);
    const top = (h) => { R(g, p.top, sx, sy - 8, 16, h); if (floor(k - MW)) R(g, p.top2, sx, sy - 8, 16, 2); if (floor(k - 1)) R(g, p.top2, sx, sy - 8, 2, h); if (floor(k + 1)) R(g, '#050202', sx + 14, sy - 8, 2, h); };
    if (south) { top(24); return; }
    top(8);
    // 岩面：一層一層的層理（跟外面裂口的斷面一樣），第四層的顏色太齊
    for (let y = 0; y < 16; y++) {
      const band = ((ty * 16 + y + Math.round(vnoise(tx * 16 / 9, ty, 389) * 4)) / 4 | 0) % 5;
      for (let x = 0; x < 16; x++) { let c = p.face[band]; if (h2(tx * 16 + x, ty * 16 + y, 390) > .9) c = shade(c, .8); if (band === 3 && (y % 4 === 0 || (tx * 16 + x + (y >> 2) * 5) % 9 === 0)) c = '#3a2a24'; g.fillStyle = c; g.fillRect(sx + x, sy + y, 1, 1); }
    }
    R(g, 'rgba(0,0,0,.45)', sx, sy, 16, 3);
    if (h2(tx, ty, 391) > .8) { const x = sx + 3 + (h2(tx, ty, 392) * 9 | 0); R(g, '#e0b040', x, sy + 6, 2, 1); R(g, '#a8802a', x + 1, sy + 7, 1, 2); }   // 嵌在岩裡的金羽
    R(g, 'rgba(0,0,0,.5)', sx, sy + 15, 16, 1);
  };
}
