'use strict';
/* V2-BA 腐骨沼的畫：地面六種（泥、枯草、骨丘土、淺水、深水、棧道）整張逐像素畫，物件（路口、鬼面蕈、沼鐵、蘆葦、歪倒的枯樹、量水標竿、斷樁、
 * 草蓆、火盆、晾網、半埋的肋骨、大獸頭骨、石碑、封住的洞口），沼蛭與沼屍，畫面特效（水面的油光、夜裡的磷火、貼著水面的薄霧）。
 * 畫法照 art.js（俯視、16×16、左上受光）。色調：水是近黑的墨綠、泥暗褐、草灰黃、沼鐵鏽橘，骨頭是整張圖最亮的顏色。
 * 路口（O.EXIT）是每張戶外圖共用的出口（maps.js），也放在這裡。 */
Object.assign(G, { MUD: 14, DRY: 15, BONEG: 16, SHALLOW: 17, DEEP: 18, BOARD: 19 });
Object.assign(O, { EXIT: 140, GN_GHOST: 141, GN_BOG: 142, GN_BOGDEEP: 143, REED: 144, SNAG: 145, POLE: 146, STAKE: 147, MAT: 148, FIREPAN: 149,
  NETRACK: 150, RIBS: 151, SKULL: 152, STELE: 153, CAVE: 154 });
const wetGround = (g) => g === G.SHALLOW || g === G.DEEP;   // 沼水（淺水走得過、深水不行）
(function () {
  const d = (id, n, b, l, t) => { ODEF[id] = { n, b: !!b, s: false, l: l || 0, t: t || '' }; };
  d(O.EXIT, '路口', 0); d(O.GN_GHOST, '鬼面蕈', 1); d(O.GN_BOG, '沼鐵', 1); d(O.GN_BOGDEEP, '鏽脈深段', 1);
  d(O.REED, '蘆葦', 0); d(O.SNAG, '歪倒的枯樹', 1); d(O.POLE, '量水標竿', 1); d(O.STAKE, '斷樁', 0, 0, '棧道斷掉的地方，只剩幾根泡爛的木樁。');
  d(O.MAT, '草蓆', 0, 0, '鋪在台面上的草蓆，潮得能擰出水。'); d(O.FIREPAN, '火盆', 1, 3, '鐵火盆裡的炭燒得不旺，煙把蚊蚋燻開了一些。');
  d(O.NETRACK, '晾網', 1, 0, '兩根竹竿撐著一張破漁網，網眼上掛著水草和一片魚鱗。'); d(O.RIBS, '肋骨', 1, 0, '一副大得不像話的肋骨從土裡拱出來，比人還高。');
  d(O.SKULL, '獸頭骨', 1, 0, '半埋在土裡的頭骨，眼窩裡積著黑水。認不出是什麼東西的。'); d(O.STELE, '石碑', 1); d(O.CAVE, '封住的洞口', 1);
})();

/* ---------- 地面（render.js renderGround 在 groundPass 之後叫；art.js drawGround 碰到這六種直接跳過） ---------- */
const SWC = {
  [G.DEEP]: ['#0c1613', '#101e19', '#152720', '#1b3029'],
  [G.SHALLOW]: ['#232c25', '#29332a', '#2f3a2f', '#374334'],
  [G.MUD]: ['#36291e', '#403124', '#4b3a2b', '#574533'],
  [G.DRY]: ['#57513a', '#655e43', '#746b4c', '#837956', '#978c64'],
  [G.BONEG]: ['#5a544a', '#665f53', '#736b5e', '#81786a']
};
// 枯草跟著季節：春夏帶一點綠、秋偏黃、冬覆霜
const DRYSEASON = [['#525838', '#5f6640', '#6d7248', '#7c7f50', '#90925e'], null, ['#5e5436', '#6e623e', '#7f7046', '#90804f', '#a8955c'], ['#6c6c66', '#7c7c76', '#8c8c86', '#9d9d97', '#b8bab6']];
const SWRANK = { [G.DEEP]: 0, [G.SHALLOW]: 1, [G.MUD]: 2, [G.DRY]: 3, [G.BONEG]: 3, [G.BOARD]: -1 };
function swampGround(g) {
  const W = MW * 16, img = g.getImageData(0, 0, W, MH * 16), dd = img.data, rgbc = {};
  const col = (hex) => rgbc[hex] || (rgbc[hex] = rgb(hex));
  const dry = DRYSEASON[SEASON] || SWC[G.DRY];
  const NB = [[0, -1], [1, 0], [0, 1], [-1, 0], [1, -1], [1, 1], [-1, 1], [-1, -1]];
  const dist = (n, i, j) => [j + .5, 15.5 - i, 15.5 - j, i + .5, Math.hypot(15.5 - i, j + .5), Math.hypot(15.5 - i, 15.5 - j), Math.hypot(i + .5, 15.5 - j), Math.hypot(i + .5, j + .5)][n];
  const put = (px, py, c, k) => { const o = (py * W + px) * 4; dd[o] = c[0] * k; dd[o + 1] = c[1] * k; dd[o + 2] = c[2] * k; dd[o + 3] = 255; };
  const shade = (t, px, py) => {   // 一種地在這一點的顏色
    const n = vnoise(px / 9, py / 9, 402) * .65 + vnoise(px / 3, py / 3, 403) * .35, r = h2(px, py, 404);
    if (t === G.DEEP) { let i = n < .42 ? 0 : n < .6 ? 1 : 2; if (vnoise(px / 22, py / 3.5, 405) > .78) i = 3; return col(SWC[t][i]); }
    if (t === G.SHALLOW) {
      let i = n < .38 ? 0 : n < .56 ? 1 : n < .72 ? 2 : 3; if (vnoise(px / 9, py / 2.2, 406) > .8) i = Math.min(3, i + 1);
      if (vnoise(px / 3, py / 3, 407) > .82 && vnoise(px / 17, py / 17, 408) > .68) return col(r > .5 ? '#4e6230' : '#43552d');   // 浮萍
      return col(SWC[t][i]);
    }
    if (t === G.MUD) { let i = n < .4 ? 0 : n < .58 ? 1 : n < .75 ? 2 : 3; if (r > .985) i = 3; return col(SWC[t][i]); }
    if (t === G.BONEG) { if (r > .993) return col('#d8cfb8'); const i = n < .4 ? 0 : n < .58 ? 1 : n < .76 ? 2 : 3; return col(vnoise(px / 2, py / 7, 409) > .82 ? SWC[t][0] : SWC[t][i]); }
    // 枯草：細長的草葉紋
    const b = vnoise(px / 1.4, py / 4.5, 410), m = vnoise(px / 14, py / 14, 414); let i = m < .45 ? 1 : 2; if (b > .66) i++; if (b < .3) i--; if (r > .985) i = 4;
    return col(dry[Math.max(0, Math.min(4, i))]);
  };
  const legs = [];
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) {
    const t = GR[K(tx, ty)]; if (t < G.MUD) continue;
    const nb = NB.map(([dx, dy]) => inb(tx + dx, ty + dy) ? GR[K(tx + dx, ty + dy)] : t);
    if (t === G.BOARD) { boardTile(put, col, tx, ty, nb); if (wetGround(nb[2]) && ty < MH - 1) legs.push([tx, ty + 1]); continue; }
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
      const px = tx * 16 + i, py = ty * 16 + j, T = 2.5 + 7 * vnoise(px / 5.3, py / 5.3, 411);
      let eff = t, wetD = 99, landD = 99;
      for (let n = 0; n < 8; n++) {
        const nt = nb[n]; if (nt === t || !(nt in SWRANK)) continue;
        const dm = dist(n, i, j);
        if (SWRANK[nt] >= 0 && SWRANK[nt] > SWRANK[eff] && dm < T) eff = nt;   // 地勢高的吃進來（土蓋水、淺蓋深）
        if (SWRANK[nt] >= 0 && SWRANK[nt] <= 1) wetD = Math.min(wetD, dm); else landD = Math.min(landD, dm);
      }
      let c = shade(eff, px, py), k = 1;
      const shore = SWRANK[t] >= 2 ? wetD + T : T - landD;   // 離水邊幾個像素（地勢高的吃進水那格 T 像素）
      if (SWRANK[eff] >= 2 && shore < 5) k = (SWRANK[eff] === 2 ? .7 : .78) + shore * .05;   // 水邊的泥是濕的，越靠水越深
      else if (eff === G.SHALLOW && landD < T + .9) c = col(h2(px, py, 412) > .5 ? '#4e5a3e' : '#47523a');   // 淺水靠岸一圈浮渣
      else if (eff === G.DEEP && t === G.DEEP && nb.some(q => q === G.SHALLOW) && Math.min(...nb.map((q, n) => q === G.SHALLOW ? dist(n, i, j) : 99)) < T + 2.5) c = col(SWC[G.DEEP][2]);   // 深水往淺處漸亮
      put(px, py, c, k);
    }
  }
  // 棧道南邊那一格水：台面的影子與兩根樁腳（水那格畫完才蓋上去）
  for (const [tx, ty] of legs) for (let j = 0; j < 5; j++) for (let i = 0; i < 16; i++) {
    const px = tx * 16 + i, py = ty * 16 + j, leg = (i === 1 || i === 2 || i === 13 || i === 14) && j < 4;
    if (leg) put(px, py, col(i === 1 || i === 13 ? '#3a2f24' : '#2a221a'), 1);
    else if (j < 3) put(px, py, col(SWC[G.DEEP][0]), j === 2 ? 1.3 : 1);
  }
  g.putImageData(img, 0, 0);
  // 點綴：枯草叢、泥上的水窪與腳印、骨丘的碎骨、淺水的落葉與斷枝
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) {
    const t = GR[K(tx, ty)], px = tx * 16, py = ty * 16, H = (i) => h2(tx, ty, 420 + i);
    if (t === G.DRY) for (let q = 0; q < 2; q++) {
      if (H(q * 5) > (q ? .3 : .55)) continue;
      const x = px + 1 + (H(q * 5 + 1) * 12 | 0), y = py + 2 + (H(q * 5 + 2) * 10 | 0);
      R(g, dry[1], x, y + 1, 1, 3); R(g, dry[4], x + 1, y - 1, 1, 4); R(g, dry[3], x + 2, y, 1, 3); R(g, dry[0], x, y + 3, 3, 1);
    } else if (t === G.MUD) {
      if (ROAD[K(tx, ty)]) { R(g, 'rgba(120,96,70,.35)', px + 3, py, 10, 16); R(g, 'rgba(120,96,70,.25)', px + 2, py, 1, 16); R(g, 'rgba(120,96,70,.25)', px + 13, py, 1, 16); }   // 土路：踩實的泥顏色淺一點
      if (H(0) < .18) { const x = px + 2 + (H(1) * 9 | 0), y = py + 3 + (H(2) * 9 | 0); R(g, '#241a14', x, y, 4, 2); R(g, '#2f3a30', x + 1, y, 2, 1); R(g, '#5d6a52', x + 1, y, 1, 1); }   // 水窪
      if (H(3) < (ROAD[K(tx, ty)] ? 1 : .1)) { const x = px + 3 + (H(4) * 8 | 0), y = py + 3 + (H(5) * 8 | 0); R(g, '#2a2018', x, y, 2, 1); R(g, '#2a2018', x + 3, y + 3, 2, 1); }   // 腳印
      if (H(6) < .05) { const x = px + 3 + (H(7) * 9 | 0), y = py + 3 + (H(8) * 10 | 0); R(g, '#d6cdb6', x, y, 3, 1); R(g, '#8f8672', x, y + 1, 3, 1); }
    } else if (t === G.BONEG) {
      for (let q = 0; q < 2; q++) { if (H(10 + q) > .28) continue; const x = px + 1 + (H(12 + q) * 11 | 0), y = py + 2 + (H(14 + q) * 11 | 0), w = 2 + (H(16 + q) * 3 | 0);
        R(g, '#ece5d2', x, y, w, 1); R(g, '#a89f8a', x, y + 1, w, 1); R(g, '#ece5d2', x - 1, y - 1, 1, 1); R(g, '#ece5d2', x + w, y + 1, 1, 1); }
    } else if (t === G.SHALLOW) {
      if (H(20) < .05) { const x = px + 2 + (H(21) * 10 | 0), y = py + 3 + (H(22) * 10 | 0); R(g, '#5a6e36', x, y, 3, 2); R(g, '#7a8f48', x, y, 2, 1); R(g, '#2a3424', x + 1, y + 2, 2, 1); }   // 浮葉
      if (H(23) < .05) { const x = px + 2 + (H(24) * 9 | 0), y = py + 4 + (H(25) * 9 | 0); R(g, '#4a3a2a', x, y, 5, 1); R(g, '#655040', x + 1, y, 2, 1); R(g, '#1e2a22', x, y + 1, 5, 1); }   // 斷枝
    }
  }
}
// 棧道：木板垂直走向鋪；板縫透出底下的黑水；靠水那一邊有橫木與樁頭，南邊露出台面的側面與樁腳
function boardTile(put, col, tx, ty, nb) {
  const B = (n) => nb[n] === G.BOARD, vert = (B(0) || B(2)) && !(B(1) || B(3)), P = ['#6b5a44', '#77654c', '#5f503d', '#836f50'];
  for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
    const px = tx * 16 + i, py = ty * 16 + j, a = vert ? j : i, b = vert ? i : j, pl = (vert ? py : px) >> 2;
    let c = col(P[(h2(pl, vert ? tx : ty, 430) * 4) | 0]), k = 1;
    if ((a & 3) === 3) { c = col('#1a1712'); }   // 板縫
    else { if (h2(px, py, 431) > .9) k = .86; if ((a & 3) === 0) k *= 1.1; if ((b === 2 || b === 13) && (a & 3) === 1) c = col('#a89a80'); }   // 木紋、受光的板邊、釘頭
    if (!B(2) && j >= 13) { c = col(j === 15 ? '#1e1812' : '#3e3226'); k = 1; }   // 南邊：台面的側面
    if (!B(0) && j === 0) { c = col('#8f7a5a'); k = 1; }
    if (!B(3) && i === 0) { c = col('#4a3b2c'); k = 1; }
    if (!B(1) && i === 15) { c = col('#2e251c'); k = 1; }
    const post = (!B(2) || !B(0)) && (i < 2 || i > 13) && (!B(3) && i < 2 || !B(1) && i > 13);
    if (post && (j < 2 || j > 13)) { c = col(j < 2 && i < 2 ? '#6a5640' : '#3a2f24'); k = 1; }   // 角上的樁頭
    put(px, py, c, k);
  }
}

/* ---------- 物件 ---------- */
function buildSwampSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(10,14,12,.22)', x + 1, y, w - 2, 1); R(g, 'rgba(10,14,12,.28)', x, y + 1, w, 1); };
  const ripple = (g, cx, y, w) => { R(g, 'rgba(150,170,130,.35)', cx - w, y, w * 2, 1); R(g, 'rgba(150,170,130,.2)', cx - w - 1, y + 1, 2, 1); R(g, 'rgba(150,170,130,.2)', cx + w - 1, y + 1, 2, 1); };
  const seas = (a, b) => SEASON >= 2 ? b : a;
  // 路口：兩根矮樁，中間拉一條繩，繩上綁著褪了色的紅布；樁腳壓著石頭
  defObj(O.EXIT, 16, 16, 1, 1, (g) => {
    shadow(g, 0, 14, 5); shadow(g, 11, 14, 5);
    for (const x of [1, 12]) { R(g, OUT, x, 3, 3, 12); R(g, '#7a5a3a', x + 1, 4, 1, 10); R(g, '#5a4028', x + 2, 4, 1, 10); R(g, '#9a7a52', x + 1, 3, 1, 1); R(g, '#77747f', x - 1, 13, 2, 2); R(g, '#93919f', x + 2, 13, 2, 2); }
    for (let x = 4; x <= 11; x++) R(g, '#c8b88a', x, 5 + (x > 5 && x < 10 ? 1 : 0) + (x > 6 && x < 9 ? 1 : 0), 1, 1);
    R(g, OUT, 6, 7, 4, 6); R(g, '#b8443a', 7, 7, 2, 5); R(g, '#8a2e28', 8, 9, 1, 3); R(g, '#d86a5a', 7, 7, 1, 2);
  });
  // 鬼面蕈：泥上一大兩小的灰白菇，大的那朵傘面有兩個眼窩、一張嘴
  defObj(O.GN_GHOST, 16, 16, 2, 1, (g, v) => {
    shadow(g, 2, 13, 12);
    if (v) { R(g, 'rgba(60,44,30,.6)', 3, 12, 10, 2); for (const x of [5, 9, 11]) { R(g, '#d6d0c0', x, 10, 1, 2); R(g, '#9a9284', x, 12, 1, 1); } return; }
    PX(g, [
      '.....oooooo.....',
      '...ooCCCCCCoo...',
      '..oCcCCCCCCcco..',
      '.oCcCCCCCCCccco.',
      '.ocCkkCCCkkCcco.',
      '.occkkCCCkkcccoo',
      '.occcCCkCCccccn.',
      '..occcckkccccno.',
      '...oonnnnnnnoo..',
      '.oo...oSSo..oo..',
      'oCco..oSso.oCco.',
      'occno.oSso.ocno.',
      '.oSo..oSso..oSo.',
      '.oSo.oSSsso.oso.'], { o: OUT, C: '#e6e0ec', c: '#bcb2c8', n: '#8a7e98', k: '#3a2c3c', S: '#e8e2d2', s: '#b8b0a0' }, 0, 1);
  });
  // 沼鐵：泥裡拱出一塊鏽橘的硬殼（深段更大、更暗，旁邊滲著水）；挖過只剩一個積水的坑。0、1 給赤岩上的礦脈用不到，跟 2、3 一樣
  for (const id of [O.GN_BOG, O.GN_BOGDEEP]) defObj(id, 16, 16, 4, 1, (g, v) => {
    const deep = id === O.GN_BOGDEEP, dug = v % 2;
    if (dug) { blob(g, 8, 11, 6, 3.2, id + 7, ['#1e1812', '#2a2018', '#241c15', '#33281e']); R(g, '#2f3d30', 5, 11, 5, 1); R(g, '#8a4a22', 4, 9, 1, 1); R(g, '#b8642c', 11, 12, 1, 1); return; }
    shadow(g, 1, 13, 14);
    blob(g, 8, 9.5, deep ? 7.2 : 6.2, deep ? 5.4 : 4.6, id + 3, deep ? ['#3a1e10', '#6a3418', '#8a4a22', '#a85a2a'] : ['#4a2614', '#8a4a22', '#b8642c', '#d8874a']);
    for (const [x, y, w] of [[4, 7, 3], [9, 6, 2], [6, 11, 4], [11, 10, 2]]) { R(g, deep ? '#2a160c' : '#5a3018', x, y + 1, w, 1); R(g, deep ? '#b8642c' : '#e8a060', x, y, 1, 1); }
    R(g, '#f2c890', deep ? 6 : 5, 6, 1, 1);
    if (deep) { R(g, '#1b3029', 1, 12, 5, 2); R(g, '#566a4a', 2, 12, 2, 1); }
  });
  // 蘆葦：一叢細長的莖，頂上褐色的穗，有的歪向一邊
  defObj(O.REED, 16, 22, 3, 1, (g, v) => {
    const st = [seas('#6e7a4a', '#8a8256'), seas('#56603a', '#6e6844'), seas('#8a9460', '#a89c6a')], hd = '#6a4a2e', hl = '#8a6440';
    const xs = [[2, 5, 8, 11, 13], [3, 6, 7, 10, 14], [1, 4, 9, 12]][v];
    xs.forEach((x, i) => {
      const h = 11 + ((x * 7 + v * 3) % 8), lean = (x + v) % 3 - 1;
      for (let y = 0; y < h; y++) R(g, st[(i + (y > h * .6 ? 1 : 0)) % 3], x + (y > h * .7 ? lean : 0), 21 - y, 1, 1);
      if (i % 2 === 0) { const tx = x + lean, ty = 21 - h; R(g, OUT, tx - 1, ty - 1, 3, 5); R(g, hd, tx, ty, 1, 4); R(g, hl, tx, ty, 1, 1); }
      else R(g, st[2], x + lean + 1, 21 - h + 2, 1, 3);
    });
    R(g, 'rgba(10,14,12,.25)', 0, 21, 16, 1);
  });
  // 歪倒的枯樹：灰褐的樹幹斜著，根翻出來，剩兩三根禿枝
  defObj(O.SNAG, 24, 30, 2, 1, (g, v) => {
    if (v) { g.translate(24, 0); g.scale(-1, 1); }
    shadow(g, 4, 27, 16); const T = '#5e5246', D = '#40372e', L = '#7e7060';
    for (let i = 0; i < 20; i++) { const x = 6 + (i * .55 | 0), y = 27 - i; R(g, OUT, x - 1, y, 5, 1); R(g, T, x, y, 3, 1); R(g, L, x, y, 1, 1); R(g, D, x + 2, y, 1, 1); }
    for (const [x0, y0, dx, n] of [[11, 14, 1, 7], [10, 10, -1, 6], [14, 8, 1, 5], [8, 18, -1, 4]]) for (let i = 0; i < n; i++) { const x = x0 + dx * i, y = y0 - (i * .6 | 0); R(g, OUT, x, y - 1, 1, 3); R(g, i > n - 3 ? D : T, x, y, 1, 1); }
    R(g, OUT, 3, 25, 7, 4); R(g, D, 4, 26, 5, 2); R(g, '#2a221c', 2, 27, 2, 1); R(g, '#2a221c', 9, 28, 2, 1); R(g, L, 4, 26, 2, 1);   // 翻起來的根
  });
  // 量水標竿：一根細長的竿子插在水邊，一節紅一節白，刻著水痕；頂上綁一條破布
  defObj(O.POLE, 16, 36, 1, 1, (g) => {
    ripple(g, 8, 33, 5); R(g, 'rgba(10,14,12,.3)', 6, 34, 5, 1);
    R(g, OUT, 6, 2, 4, 32);
    for (let y = 3; y < 33; y++) { const band = ((y - 3) >> 2) % 2; R(g, band ? '#e6dcc4' : '#b8443a', 7, y, 2, 1); R(g, band ? '#a89c84' : '#7a2c26', 8, y, 1, 1); }
    for (const y of [11, 19, 27]) { R(g, OUT, 10, y, 2, 1); R(g, OUT, 4, y, 2, 1); }   // 水痕刻度
    R(g, '#2c3a30', 7, 29, 2, 4);   // 泡過水的那一段
    R(g, OUT, 9, 2, 5, 4); R(g, '#c8b88a', 9, 3, 4, 2); R(g, '#a8986a', 11, 4, 2, 1);
  });
  // 斷樁：水裡兩根泡爛的木樁頭
  defObj(O.STAKE, 16, 14, 2, 1, (g, v) => {
    for (const [x, h] of v ? [[4, 7], [10, 5]] : [[3, 5], [11, 8]]) { ripple(g, x + 1, 12, 3); R(g, OUT, x - 1, 12 - h, 4, h + 1); R(g, '#4a3b2c', x, 12 - h, 2, h); R(g, '#6a5640', x, 12 - h, 1, 1); R(g, '#2c3a30', x, 10, 2, 2); }
  });
  // 草蓆：編得密密的稻草蓆，一頭捲成枕
  defObj(O.MAT, 16, 16, 1, 1, (g) => {
    R(g, OUT, 1, 2, 14, 13); R(g, '#b8a46a', 2, 3, 12, 11);
    for (let y = 3; y < 14; y++) for (let x = 2; x < 14; x++) if ((x + y) % 3 === 0) R(g, '#9a8650', x, y, 1, 1);
    R(g, '#d0bc80', 2, 3, 12, 1); R(g, OUT, 1, 3, 14, 1); R(g, '#c8b478', 2, 4, 12, 2); R(g, '#8a7644', 2, 6, 12, 1);
  });
  // 火盆：三腳鐵盆，盆裡的炭與一點火
  defObj(O.FIREPAN, 16, 20, 1, 2, (g, v, f) => {
    shadow(g, 2, 18, 12); R(g, '#2a2830', 3, 14, 1, 5); R(g, '#2a2830', 12, 14, 1, 5); R(g, '#2a2830', 8, 15, 1, 4);
    R(g, OUT, 1, 9, 14, 6); R(g, '#4a4854', 2, 10, 12, 4); R(g, '#6a6878', 2, 10, 12, 1); R(g, '#33313c', 3, 13, 10, 1);
    R(g, '#3a1c14', 3, 9, 10, 2); for (const x of [4, 7, 10]) R(g, f ? '#e8672e' : '#c84a22', x, 9, 2, 1);
    flame(g, 5, 9, f, false); flame(g, 8, 9, 1 - f, false);
  });
  // 晾網：兩根竹竿一根橫桿，網垂下來，掛著幾個浮子
  defObj(O.NETRACK, 16, 28, 1, 1, (g) => {
    shadow(g, 1, 26, 14);
    for (const x of [1, 13]) { R(g, OUT, x, 2, 3, 25); R(g, '#8a8a5a', x + 1, 3, 1, 23); R(g, '#a8a870', x + 1, 3, 1, 1); }
    R(g, OUT, 1, 3, 15, 3); R(g, '#8a8a5a', 2, 4, 13, 1);
    for (let y = 6; y < 21; y++) for (let x = 4; x < 13; x++) { const sag = Math.round(Math.sin((x - 4) / 8 * Math.PI) * 2); if (y > 18 + sag) continue; if ((x + y) % 3 === 0 || (x - y + 30) % 3 === 0) R(g, '#9a9478', x, y, 1, 1); }
    for (const [x, y] of [[6, 14], [10, 17], [8, 9]]) { R(g, OUT, x - 1, y - 1, 3, 3); R(g, '#d8a040', x, y, 1, 1); }
    R(g, '#4f6a3a', 5, 18, 2, 3); R(g, '#4f6a3a', 11, 16, 1, 4);   // 水草
  });
  // 半埋的肋骨：一排弧形的白骨從土丘裡拱出來（寬兩格）
  defObj(O.RIBS, 32, 26, 1, 1, (g) => {
    R(g, 'rgba(10,14,12,.25)', 2, 23, 28, 2);
    blob(g, 16, 22, 14, 3.4, 451, ['#4a4438', '#665f53', '#736b5e', '#857d6c']);
    for (let r = 0; r < 5; r++) {
      const x0 = 4 + r * 6, h = 14 + (r === 2 ? 4 : r % 2 ? 2 : 0);
      for (let i = 0; i <= h; i++) { const y = 22 - i, x = x0 + Math.round(Math.sin(i / h * 1.4) * 3); R(g, OUT, x - 1, y, 4, 1); R(g, '#efe8d6', x, y, 2, 1); R(g, '#b8ae96', x + 1, y, 1, 1); }
    }
    R(g, OUT, 2, 20, 28, 1); R(g, '#d6ccb4', 3, 20, 26, 1);   // 脊骨埋在土裡露出的一線
  });
  // 大獸頭骨：半埋，一隻長角，眼窩積黑水
  defObj(O.SKULL, 24, 20, 1, 1, (g) => {
    R(g, 'rgba(10,14,12,.25)', 3, 17, 18, 2);
    PX(g, [
      '.....................o..',
      '..................oowo..',
      '................oowwo...',
      '.....oooooooooowwwo.....',
      '...oowwwwwwwwwwwwwo.....',
      '..owwWWWWWWWWWWwwwwo....',
      '.owwWWWWWWWWWWWWWwwwo...',
      '.owWWookkoWWWookkoWwo...',
      '.owWWokkkoWWWokkkoWwwo..',
      '.owWWWoooWWWWWoooWWwwo..',
      '..owWWWWWWWnWWWWWWWwo...',
      '..owwWWWWWnnnWWWWWwwo...',
      '...owwWWWWnnnWWWWwwo....',
      '....owwsWsWsWsWswwo.....',
      '.....owsosososowo.......',
      '..mmmmooooooooommmmmm...',
      '.mMMMMMMMMMMMMMMMMMMMm..',
      '..mmmmmmmmmmmmmmmmmmm...'], { o: OUT, w: '#d6ccb4', W: '#efe8d6', k: '#0c1613', n: '#3a3428', s: '#b8ae96', m: '#4a4438', M: '#665f53' }, 0, 2);
  });
  // 石碑：灰石板，字跡模糊，長苔，貼著發黃的符紙
  defObj(O.STELE, 16, 28, 1, 1, (g) => {
    shadow(g, 1, 26, 14);
    R(g, OUT, 2, 3, 12, 24); R(g, OUT, 3, 2, 10, 1); R(g, '#7e7c86', 3, 3, 10, 22); R(g, '#9e9ca6', 3, 3, 2, 22); R(g, '#5e5c66', 12, 3, 1, 22);
    for (let y = 7; y < 20; y += 3) R(g, '#55535e', 5 + (y % 2), y, 6 - (y % 4 ? 1 : 0), 1);
    R(g, '#4f6a3a', 3, 20, 4, 5); R(g, '#3a5230', 4, 22, 3, 3); R(g, '#4f6a3a', 10, 23, 3, 2);
    R(g, OUT, 8, 1, 1, 3); R(g, '#5e5c66', 7, 3, 2, 1);   // 裂口
    R(g, '#d8c878', 9, 10, 3, 6); R(g, '#a8983a', 10, 11, 1, 4); R(g, '#c84a3a', 10, 12, 1, 1);
    R(g, '#4a4854', 1, 25, 14, 2); R(g, '#6a6878', 1, 25, 14, 1);
  });
  // 封住的洞口：一座黑石土丘，洞口用大石塊堵死，橫著一條鐵鍊，鍊上掛著符（寬兩格）
  defObj(O.CAVE, 32, 32, 1, 1, (g) => {
    blob(g, 16, 17, 15.5, 14, 461, ['#1e1c22', '#3a3842', '#4a4854', '#625f6c']);
    for (let y = 9; y < 30; y++) for (let x = 7; x < 25; x++) { const dx = (x + .5 - 16) / 8.5, dy = (y + .5 - 30) / 20; if (dx * dx + dy * dy < 1) R(g, '#08090a', x, y, 1, 1); }
    const rock = (x, y, w, h, s) => { blob(g, x + w / 2, y + h / 2, w / 2, h / 2, s, ['#2a2830', '#55535e', '#6e6c78', '#8e8c98']); };
    rock(8, 22, 7, 7, 462); rock(15, 21, 8, 8, 463); rock(11, 16, 7, 6, 464); rock(18, 15, 6, 6, 465); rock(13, 11, 6, 5, 466);
    for (let x = 6; x <= 25; x++) { const y = 19 + Math.round(Math.sin((x - 6) / 19 * Math.PI) * 2); R(g, OUT, x, y, 1, 2); R(g, (x % 2) ? '#7a7a86' : '#9a9aa6', x, y, 1, 1); }   // 鐵鍊
    for (const x of [10, 16, 22]) { R(g, OUT, x - 1, 21, 4, 7); R(g, '#d8c878', x, 22, 2, 5); R(g, '#c84a3a', x, 23, 2, 1); R(g, '#a8983a', x + 1, 25, 1, 2); }
    R(g, '#4f6a3a', 2, 26, 4, 3); R(g, '#3a5230', 26, 25, 4, 4); R(g, '#4f6a3a', 27, 24, 2, 1);
  });
  OBJSPR[O.RIBS].ox = 0; OBJSPR[O.CAVE].ox = 0;   // 寬兩格的：從左邊那格畫起（右邊那格放 O.WIDE）
  if (SEASON === 3) for (const id of [O.SNAG, O.STELE, O.CAVE, O.RIBS, O.SKULL, O.NETRACK, O.REED]) for (const fs of OBJSPR[id].v) for (const c of fs) snowCap(c, id);
}

/* ---------- 沼蛭與沼屍（BEAST 色盤：o 外框、a 皮、A 暗、y 黃、r 紅、g G 綠、l 亮綠） ---------- */
Object.assign(BEAST, {
  leech: [
    '................',
    '................',
    '................',
    '................',
    '................',
    '.oo.............',
    'oroo............',
    'orraoo..........',
    'orraaaoooooo....',
    '.oayaaaaaaaaoo..',
    '..oaayyaaayyaao.',
    '..oaaaaayyaaaaAo',
    '...oAaaaaaaaaAAo',
    '...oAAaaaaaaAAo.',
    '....ooAAAAAAoo..',
    '......oooooo....'],
  bogcorpse: [
    '................',
    '......oooo......',
    '.....oGaaGo.....',
    '.....olAalo.....',
    '.....oaaaAo.....',
    '....oGoAAoGo....',
    '...ooAaaaaAoo...',
    '..oaoAaGaAaoao..',
    '..oaoAaaGAaoGo..',
    '..oG.oAAAo.oGo..',
    '..oo.oaGAo..o...',
    '.....oA.Ao......',
    '....oao.oAo.....',
    '....oAo.oao.....',
    '...ooao..ooo....',
    '...oooo.........']
});
Object.assign(FOE_SPR, { leech: { spr: 'leech', fur: '#3e3a26' }, bogcorpse: { spr: 'bogcorpse', fur: '#56503e' } });

/* ---------- 畫面特效（render.js draw：光影前 post=0、光影後 post=1） ---------- */
function swampFx(now, x0, y0, x1, y1, na, post) {
  const hh = (S.t % 1440) / 60;
  if (!post) {
    // 水面的油光：深水上幾點淡黃綠的高光，慢慢亮、慢慢暗
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const t = GR[K(x, y)]; if (!wetGround(t) || OB[K(x, y)] || h2(x, y, 471) > (t === G.DEEP ? .09 : .03)) continue;
      const a = Math.pow(Math.max(0, Math.sin(now / 2600 + h2(x, y, 472) * 6.28)), 3) * (1 - na * .6); if (a < .06) continue;
      const sx = x * 16 - camx + 2 + (h2(x, y, 473) * 10 | 0), sy = y * 16 - camy + 2 + (h2(x, y, 474) * 11 | 0);
      R(vg, `rgba(214,230,150,${a * .55})`, sx - 1, sy, 4, 1); R(vg, `rgba(240,248,200,${a * .9})`, sx, sy, 2, 1); R(vg, `rgba(214,230,150,${a * .3})`, sx + 1, sy + 1, 3, 1);
    }
    // 貼著水面的薄霧：終年不散，清晨最濃（跟天候的霧另算）
    const ma = hh >= 4 && hh < 9 ? .34 : .2, span = MW * 16 + 400;
    for (let i = 0; i < 22; i++) {
      const r = 60 + h2(i, 4, 475) * 60, cx = ((h2(i, 1, 475) * span + now * (.003 + h2(i, 2, 475) * .004)) % span) - 200 - camx, cy = (16 + h2(i, 3, 475) * (MH - 16)) * 16 - camy;
      if (cx < -r * 2 || cx > VW + r * 2 || cy < -r || cy > VH + r) continue;
      vg.save(); vg.translate(cx, cy); vg.scale(2, .45); const gr = vg.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, `rgba(190,206,184,${ma})`); gr.addColorStop(1, 'rgba(190,206,184,0)'); vg.fillStyle = gr; vg.fillRect(-r, -r, r * 2, r * 2); vg.restore();
    }
    return;
  }
  // 夜裡的磷火：水面上偶爾冒出一點淡青的火，飄一下就滅
  if (na < .25) return;
  vg.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 7; i++) {
    const T = 5200, u = now + i * 877, c = Math.floor(u / T), t = (u % T) / T;
    if (h2(i, c, 476) > .65) continue;
    const x = x0 + Math.floor(h2(i, c, 477) * (x1 - x0 + 1)), y = y0 + Math.floor(h2(i, c, 478) * (y1 - y0 + 1));
    if (!inb(x, y) || !wetGround(GR[K(x, y)])) continue;
    const a = Math.sin(t * Math.PI) * Math.min(1, na * 1.4), sx = Math.round(x * 16 + 8 + Math.sin(t * 5 + i) * 4 - camx), sy = Math.round(y * 16 + 6 - t * 10 - camy);
    const gr = vg.createRadialGradient(sx, sy, 0, sx, sy, 9); gr.addColorStop(0, `rgba(120,230,210,${a * .45})`); gr.addColorStop(1, 'rgba(120,230,210,0)'); vg.fillStyle = gr; vg.fillRect(sx - 9, sy - 9, 18, 18);
    R(vg, `rgba(200,255,240,${a})`, sx, sy, 2, 2); R(vg, `rgba(160,240,220,${a * .6})`, sx, sy - 2, 1, 2);
  }
  vg.globalCompositeOperation = 'source-over';
}
