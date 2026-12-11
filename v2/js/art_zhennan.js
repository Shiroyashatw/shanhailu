'use strict';
/* V2-TA 南山・鎮南城的畫：地（赤土、青石板街、梯田與荒了的梯田、紅土坡、柢山的頁岩、屋裡的紅磚地、擂台的紅漆木板、朱雀營的校場）、
 * 物件（燈籠柱、夜市攤、朱雀旗、城門樓、擂台的火把柱、擂鼓、擂台榜、火器架、火藥桶、試射靶、試射台、白幡、施粥鍋、萬神神龕、
 * 魚形化石、魚石採集點、桂樹、竹叢、紅石、地上的火、打架的人、赤銅器陳列、紅岩壁、猾褢的洞口），
 * 四種敵人的圖、物品圖示；城牆與屋子在這張圖換成赤牆黑柱（包 drawWall），窗是木格、夜裡透暖光。
 * 物件編號 3800–3849；地 220–229。徽記用炎州那張朱雀（YZU_EMB.zhuque，art_yanzhou.js），旗、門樓的匾同一個圖案。
 * 畫面特效（燈籠串、夜市的光暈、火箭飛過去、爆開的火光）在 map_zhennan.js 的 znFx。 */
Object.assign(G, { ZN2_RED: 220, ZN2_SLAB: 221, ZN2_TERR: 222, ZN2_TERRW: 223, ZN2_SLOPE: 224, ZN2_SHALE: 225, ZN2_FLOOR: 226, ZN2_STAGE: 227, ZN2_YARD: 228 });
Object.assign(GC, { [G.ZN2_RED]: '#a04a32', [G.ZN2_SLAB]: '#687076', [G.ZN2_TERR]: '#5a8a42', [G.ZN2_TERRW]: '#9a7a46', [G.ZN2_SLOPE]: '#7e5232',
  [G.ZN2_SHALE]: '#7a6860', [G.ZN2_FLOOR]: '#7a3228', [G.ZN2_STAGE]: '#9a3e2a', [G.ZN2_YARD]: '#a86a4a' });
Object.assign(O, { ZN2_LPOST: 3800, ZN2_STALL: 3801, ZN2_FLAG: 3802, ZN2_GTOWER: 3803, ZN2_ROPE: 3804, ZN2_DRUM: 3805, ZN2_LBOARD: 3806, ZN2_RACK: 3807,
  ZN2_KEG: 3808, ZN2_TARGET: 3809, ZN2_LAUNCH: 3810, ZN2_BANNER: 3811, ZN2_PORRIDGE: 3812, ZN2_SHRINE: 3813, ZN2_FROCK: 3814, GN_ZN2_FISH: 3815,
  ZN2_GUI: 3816, ZN2_BAMBOO: 3817, ZN2_REDROCK: 3818, ZN2_FIRE: 3819, ZN2_BRAWL: 3820, ZN2_COPPER: 3821, ZN2_CLIFF: 3822, ZN2_CAVE: 3823, ZN2_TABLE: 3824 });
(function () {
  const d = (id, n, b, l, t, mini) => { ODEF[id] = { n, b: !!b, s: false, l: l || 0, t: t || '' }; if (mini) ODEF[id].mini = mini; };
  d(O.ZN2_LPOST, '燈籠柱', 1, 3, '黑漆木柱，橫擔上掛兩盞紅燈籠。日頭一落，整條街一盞接一盞點起來，點到天亮。', '#c83a2a');
  d(O.ZN2_STALL, '夜市攤', 1, 2, '', '#d8902a');
  d(O.ZN2_FLAG, '朱雀旗', 1, 0, '紅底的大旗，當中一隻金色的朱雀展著翅。旗杆比城樓還高。', '#c83a2a');
  d(O.ZN2_GTOWER, '城門樓', 1, 3, '赤牆黑柱的門樓，門額上一塊金字匾，樓上掛著燈籠。', '#8a2a20');
  d(O.ZN2_ROPE, '擂台柱', 1, 4, '擂台邊的木柱，柱頂一盆火，柱間拉著紅繩。', '#e8672e');
  d(O.ZN2_DRUM, '擂鼓', 1, 0, '', '#a8302a'); d(O.ZN2_LBOARD, '擂台榜', 1, 0, '', '#b8392f');
  d(O.ZN2_RACK, '火器架', 1, 0, '木架上一排排插著火箭，竹桿綁著紅紙筒，尾巴拖著引信。', '#8a3a2a');
  d(O.ZN2_KEG, '火藥桶', 1, 0, '箍鐵的木桶，桶身貼一張紅紙，寫一個「火」字。', '#5a3a2a');
  d(O.ZN2_TARGET, '試射靶', 1, 0, '稻草紮的靶，畫著紅圈。燒黑了就換新的。', '#c8a860');
  d(O.ZN2_LAUNCH, '試射台', 1, 0, '', '#6a4a30');
  d(O.ZN2_BANNER, '白幡', 1, 0, '竹竿上掛一條長長的白布，風一吹就飄。義莊門口一整排。', '#eeeae0');
  d(O.ZN2_PORRIDGE, '施粥鍋', 1, 1, '', '#5a5a62'); d(O.ZN2_SHRINE, '萬神神龕', 1, 2, '', '#c8a050');
  d(O.ZN2_FROCK, '魚形化石', 1, 0, '一塊灰紅的石頭，石面上清清楚楚一條魚，鱗一片一片，像剛游進去就凍住了。', '#8a7a70');
  d(O.GN_ZN2_FISH, '魚石', 0, 0, '', '#a89888');
  d(O.ZN2_GUI, '桂樹', 1, 0, '一棵老桂樹，葉子綠得發黑。開花時整條巷子都是甜的。', '#3a5a2a');
  d(O.ZN2_BAMBOO, '竹叢', 1, 0, '', '#5a8a3a'); d(O.ZN2_REDROCK, '紅石', 1, 0, '', '#9a4a32');
  d(O.ZN2_FIRE, '地上的火', 0, 2, '', '#ff8a2a'); d(O.ZN2_BRAWL, '吵架的人', 1, 0, '', '#d84a3a');
  d(O.ZN2_COPPER, '赤銅器', 1, 0, '架上一排赤銅鏡、銅壺、燈罩，擦得能照出人影。', '#d8804a');
  d(O.ZN2_CLIFF, '紅岩壁', 1, 0, '', '#7a3a26'); d(O.ZN2_CAVE, '洞口', 1, 0, '', '#1a1210');
  d(O.ZN2_TABLE, '長案', 1, 0, '紅漆長案，案上擺著令旗、銅印和一張南山的地圖。', '#7a2a20');
})();

/* ---------- 地 ---------- */
const ZN2G = { red: ['#8a3a26', '#9a4630', '#a8523a', '#b86244'], slab: ['#565e64', '#60686e', '#6a7278', '#767e84'], terr: ['#46763a', '#528442', '#5e924a', '#6ca056'],
  terrw: ['#86663a', '#947444', '#a2824e', '#b08e58'], slope: ['#6e4228', '#7a4c30', '#86563a', '#926044'], shale: ['#66564f', '#72605a', '#7e6c64', '#8a786e'],
  floor: ['#6a2a22', '#762f26', '#82362a', '#8e3e30'], stage: ['#7a2a1e', '#8a3424', '#9a3e2a', '#a8482e'], yard: ['#94583a', '#a06244', '#ac6c4c', '#b87656'] };
function zhennanGround(g) {
  const W = MW * 16, H = MH * 16, img = g.getImageData(0, 0, W, H), dd = img.data, cache = {};
  const col = (h) => cache[h] || (cache[h] = rgb(h));
  const put = (o, c) => { dd[o] = c[0]; dd[o + 1] = c[1]; dd[o + 2] = c[2]; dd[o + 3] = 255; };
  const own = (t) => t >= G.ZN2_RED && t <= G.ZN2_YARD;
  const pick = (a, n) => a[n < .3 ? 0 : n < .55 ? 1 : n < .8 ? 2 : 3];
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const tx = px >> 4, ty = py >> 4, t = GR[K(tx, ty)]; if (!own(t)) continue;
    const o = (py * W + px) * 4, n = vnoise(px / 7, py / 7, 2201) * .6 + h2(px, py, 2202) * .4, i = px & 15, j = py & 15;
    let c;
    if (t === G.ZN2_RED) { c = pick(ZN2G.red, n); const r = h2(px >> 1, py >> 1, 2203); if (r > .985) c = '#d8885a'; else if (r < .012) c = '#5a2416'; }   // 赤土：碎石子、深色的土塊
    else if (t === G.ZN2_SLAB) {   // 青石板：長條石錯縫鋪，縫裡一點紅土；中間走得發亮
      const row = py >> 3, off = (row % 2) * 8, seam = (j % 8 === 0) || ((px + off) % 16 === 0);
      c = pick(ZN2G.slab, n); if (seam) c = h2(px >> 2, py >> 2, 2204) < .3 ? '#8a4a30' : '#3e4448'; else if (h2(px >> 1, py >> 1, 2205) > .992) c = '#9aa2a8';
    } else if (t === G.ZN2_TERR) {   // 梯田：一層層水田，埂是紅土，田裡一行行稻秧
      const band = (py + ((vnoise(px / 30, 0, 2206) * 10) | 0)) % 24;
      c = band < 2 ? '#8a4a2e' : band < 3 ? '#6a3a24' : pick(ZN2G.terr, n); if (band >= 3 && (px % 4 === 0) && (band % 3 === 0)) c = '#82b05e';
      if (band >= 3 && h2(px, py, 2207) > .97) c = '#8ab0c0';   // 水光
    } else if (t === G.ZN2_TERRW) {   // 荒了的梯田：乾裂的土，雜草一叢叢
      const band = (py + ((vnoise(px / 30, 0, 2206) * 10) | 0)) % 24;
      c = band < 2 ? '#8a4a2e' : pick(ZN2G.terrw, n); if (h2(px >> 1, py >> 1, 2208) > .9) c = '#6a7a38'; if (band >= 3 && h2(px, py >> 2, 2209) > .985) c = '#5a3a1e';
    } else if (t === G.ZN2_SLOPE) { c = pick(ZN2G.slope, n); const r = h2(px >> 1, py >> 1, 2210); if (r > .9) c = r > .97 ? '#7a9a48' : '#5a7a38'; }   // 紅土坡：草一撮撮
    else if (t === G.ZN2_SHALE) {   // 柢山：一層一層的灰紅頁岩
      const band = (py + ((vnoise(px / 20, py / 40, 2211) * 8) | 0)) % 7; c = band === 0 ? '#4e403a' : pick(ZN2G.shale, n * .7 + band / 20);
      if (h2(px >> 1, py >> 1, 2212) > .99) c = '#c8b8a8';
    } else if (t === G.ZN2_FLOOR) { c = pick(ZN2G.floor, n); if (i === 0 || j === 0 || (j === 8 && i % 16 !== 0)) c = '#4e1e18'; }   // 屋裡：紅方磚
    else if (t === G.ZN2_STAGE) { c = pick(ZN2G.stage, n); if (j % 4 === 0) c = '#4a1812'; if ((px + (py >> 2) * 11) % 29 === 0) c = '#5a1e14'; if (j % 4 === 1 && h2(px >> 3, py >> 2, 2213) > .8) c = '#c0604a'; }   // 擂台：紅漆木板
    else if (t === G.ZN2_YARD) { c = pick(ZN2G.yard, n); if (h2(px >> 1, py >> 1, 2214) > .975) c = '#6e3a24'; }   // 校場：夯實的紅土，滿地腳印
    put(o, col(c));
  }
  g.putImageData(img, 0, 0);
  // 青石板路沿：一道深色的邊石
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) {
    if (GR[K(tx, ty)] !== G.ZN2_SLAB) continue; const px = tx * 16, py = ty * 16;
    const nb = (dx, dy) => { const x = tx + dx, y = ty + dy; return !inb(x, y) || GR[K(x, y)] === G.ZN2_SLAB || GR[K(x, y)] === G.ZN2_STAGE || ZN[K(x, y)] >= 0; };
    if (!nb(0, -1)) R(g, '#3a3e42', px, py, 16, 2);
    if (!nb(0, 1)) R(g, '#3a3e42', px, py + 14, 16, 2);
    if (!nb(-1, 0)) R(g, '#3a3e42', px, py, 2, 16);
    if (!nb(1, 0)) R(g, '#3a3e42', px + 14, py, 2, 16);
  }
  // 擂台：外緣一圈黑框
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) {
    if (GR[K(tx, ty)] !== G.ZN2_STAGE) continue; const px = tx * 16, py = ty * 16, s = (dx, dy) => inb(tx + dx, ty + dy) && GR[K(tx + dx, ty + dy)] === G.ZN2_STAGE;
    if (!s(0, -1)) { R(g, '#2a0e0a', px, py, 16, 2); R(g, '#e0b040', px, py + 2, 16, 1); }
    if (!s(0, 1)) { R(g, '#e0b040', px, py + 12, 16, 1); R(g, '#2a0e0a', px, py + 13, 16, 3); }
    if (!s(-1, 0)) { R(g, '#2a0e0a', px, py, 2, 16); R(g, '#e0b040', px + 2, py, 1, 16); }
    if (!s(1, 0)) { R(g, '#e0b040', px + 13, py, 1, 16); R(g, '#2a0e0a', px + 14, py, 2, 16); }
  }
}

/* ---------- 城牆、屋子：赤牆、黑柱、牆頭一道黑瓦脊；窗是木格 ---------- */
const ZN2_WALLS = { [O.WALL_S]: { top: '#3a1a16', top2: '#5a2a22', top3: '#24100e', face: '#a8382a', face2: '#86281e' },
  [O.WALL_T]: { top: '#2e1612', top2: '#4a221c', top3: '#1e0c0a', face: '#b23e2c', face2: '#8a2c20', kind: 'tower' },
  [O.WALL_H]: { top: '#3a1a16', top2: '#5a2a22', top3: '#24100e', face: '#a8382a', face2: '#86281e' } };
{ const dw = drawWall; drawWall = function (g, type, sx, sy, tx, ty, southWall, win) {
  const base = type === O.WIN_S || type === O.WIN_H ? O.WALL_S : type;
  if (CUR_MAP !== 'zhennan' || !ZN2_WALLS[base]) return dw(g, type, sx, sy, tx, ty, southWall, win);
  const P0 = WALLPAL[base]; WALLPAL[base] = ZN2_WALLS[base];
  try { dw(g, base, sx, sy, tx, ty, southWall, win); } finally { WALLPAL[base] = P0; }
  // 牆頭一道黑瓦脊：瓦片一片片的弧
  R(g, '#1e1414', sx, sy - 9, 16, 2); for (let x = 0; x < 16; x += 4) { R(g, '#3a2a28', sx + x, sy - 8, 3, 1); R(g, '#4e3a36', sx + x + 1, sy - 9, 1, 1); }
  if (southWall) return;
  if ((tx + (base === O.WALL_T ? 0 : ty)) % 4 === 0) { R(g, '#1a1214', sx + 1, sy, 3, 16); R(g, '#3a2a2a', sx + 2, sy, 1, 16); }   // 黑柱
  if (base === O.WALL_T && ty % 2 === 0) R(g, '#e0b040', sx + 6, sy + 1, 4, 1);   // 城牆頂邊一道金線
  if (type === O.WIN_S || type === O.WIN_H) {   // 窗：紅框木格，夜裡點燈的透暖光
    R(g, OUT, sx + 3, sy + 2, 10, 9); R(g, '#5a1a14', sx + 4, sy + 3, 8, 7);
    R(g, win === 1 ? '#f8c060' : win === 2 ? '#2a1a1e' : '#6a4a3a', sx + 5, sy + 4, 6, 5);
    for (const x of [7, 9]) R(g, '#3a1410', sx + x, sy + 4, 1, 5); R(g, '#3a1410', sx + 5, sy + 6, 6, 1);
  }
}; }

/* ---------- 物件 ---------- */
const ZN2_EMB = YZU_EMB.zhuque;   // 朱雀徽記：紅底展翅的金鳥（炎州那張，聲望卡已經給過）
function buildZhennanSprites() {
  const sh = (g, x, y, w) => { R(g, 'rgba(40,10,10,.22)', x + 1, y, w - 2, 1); R(g, 'rgba(40,10,10,.28)', x, y + 1, w, 1); };
  const emb = (g, x, y, s) => { const [rows, pal] = ZN2_EMB; for (let r = 0; r < 16; r += s) for (let c = 0; c < 16; c += s) R(g, pal[rows[r][c]], x + c / s, y + r / s, 1, 1); };
  const lantern = (g, x, y, on, f) => {   // 紅燈籠：圓肚、上下黑箍、下面一撮穗
    if (on) { R(g, 'rgba(255,190,90,.25)', x - 2, y - 1, 9, 10); }
    R(g, OUT, x, y, 5, 7); R(g, on ? '#e84a30' : '#9a2a20', x + 1, y + 1, 3, 5); R(g, on ? '#ffd070' : '#b8382a', x + 2, y + 2, 1, 3);
    R(g, '#1a1214', x + 1, y, 3, 1); R(g, '#1a1214', x + 1, y + 6, 3, 1); R(g, '#e0b040', x + 2, y + 7 + (f || 0) % 2, 1, 2);
  };
  // 燈籠柱：黑漆柱、橫擔、兩盞燈籠；0 白天沒點、1 點著
  defObj(O.ZN2_LPOST, 16, 32, 2, 2, (g, v, f) => {
    sh(g, 5, 29, 6); R(g, OUT, 6, 4, 4, 27); R(g, '#1e1618', 7, 5, 2, 25); R(g, '#3a2e30', 7, 5, 1, 25); R(g, OUT, 5, 29, 6, 2);
    R(g, OUT, 0, 3, 16, 3); R(g, '#2a1e1e', 1, 4, 14, 1); R(g, '#e0b040', 7, 2, 2, 2);
    lantern(g, 0, 7, v, f); lantern(g, 11, 7, v, f + 1);
  });
  // 夜市攤：v = 種類 × 2 + 開張；0 辣串（炭爐）、1 糖（糖罐、糖人）、2 赤銅小件、3 火藥玩意（爆竹、煙花筒）、4 算命（卦桌、幡）、5 套圈（地上擺瓶罐）、6 雜貨、7 燈籠
  const AWN = [['#c83a2a', '#f0c040'], ['#e0a030', '#fff0b0'], ['#8a3a2a', '#d8804a'], ['#c83a2a', '#2a1e1e'], ['#3a4a7a', '#e8e0c8'], ['#3a7a4a', '#f0e0a0'], ['#7a5a3a', '#c8a860'], ['#c83a2a', '#ffd070']];
  defObj(O.ZN2_STALL, 16, 28, 16, 2, (g, v, f) => {
    const t = v >> 1, open = v & 1, [a, b] = AWN[t];
    sh(g, 1, 25, 14);
    for (const x of [1, 13]) { R(g, OUT, x, 8, 2, 18); R(g, '#4a3020', x, 9, 1, 16); }
    R(g, OUT, 0, 16, 16, 9); R(g, '#6a4630', 1, 17, 14, 7); R(g, '#8a6040', 1, 17, 14, 1); R(g, '#4a3020', 1, 22, 14, 2);   // 攤桌
    if (!open) {   // 收攤：油布蓋著，捆著繩
      R(g, OUT, 0, 11, 16, 8); R(g, '#5a5040', 1, 12, 14, 6); R(g, '#6e6450', 1, 12, 14, 1); for (const x of [4, 11]) R(g, '#3a3226', x, 12, 1, 6);
      R(g, OUT, 0, 5, 16, 4); R(g, '#4a4032', 1, 6, 14, 2); return;
    }
    // 布篷：兩色條紋，前緣垂一排小尖
    R(g, OUT, 0, 3, 16, 6); for (let x = 1; x < 15; x++) R(g, (x >> 1) % 2 ? b : a, x, 4, 1, 4); for (let x = 1; x < 15; x += 2) R(g, (x >> 1) % 2 ? b : a, x, 8, 1, 1);
    // 貨
    if (t === 0) { R(g, OUT, 3, 12, 10, 5); R(g, '#2a2228', 4, 13, 8, 3); R(g, '#ff6a2a', 5, 14 - f, 6, 1); for (let i = 0; i < 4; i++) { R(g, '#d8c090', 4 + i * 2, 9, 1, 5); R(g, '#b8402a', 4 + i * 2, 10, 1, 2); } R(g, 'rgba(240,240,240,.4)', 6 + f, 6, 2, 3); }
    else if (t === 1) { for (const x of [2, 6, 10]) { R(g, OUT, x, 12, 4, 5); R(g, '#e8d8a8', x + 1, 13, 2, 3); R(g, '#f0c040', x + 1, 13, 2, 1); } R(g, '#e0a030', 13, 9, 1, 6); R(g, '#f0c040', 12, 8, 3, 2); }
    else if (t === 2) { for (const x of [2, 7]) { R(g, OUT, x, 11, 5, 5); R(g, '#d8804a', x + 1, 12, 3, 3); R(g, '#ffd0a0', x + 1, 12, 1, 1); } R(g, OUT, 12, 12, 3, 4); R(g, '#b8602a', 12, 13, 2, 3); }
    else if (t === 3) { for (let i = 0; i < 5; i++) { R(g, OUT, 2 + i * 2, 11 + (i % 2), 2, 5); R(g, '#c83a2a', 2 + i * 2, 12 + (i % 2), 1, 4); } R(g, '#e0b040', 3, 10, 1, 1); R(g, '#e0b040', 7, 10, 1, 1); R(g, '#3a3028', 12, 12, 3, 4); }
    else if (t === 4) { R(g, '#e8e0c8', 3, 13, 10, 3); R(g, '#2a2228', 5, 14, 2, 1); R(g, '#2a2228', 9, 14, 2, 1); R(g, OUT, 14, 0, 1, 16); R(g, '#e8e0c8', 11, 1, 3, 9); R(g, '#3a4a7a', 12, 2, 1, 6); }
    else if (t === 5) { for (const [x, y] of [[2, 12], [6, 13], [10, 12], [4, 15], [9, 15]]) { R(g, OUT, x, y, 3, 3); R(g, '#8a6a4a', x + 1, y + 1, 1, 1); } R(g, '#c8a040', 12, 9, 3, 3); R(g, '#2a2228', 13, 10, 1, 1); }
    else if (t === 6) { R(g, '#8a7a5a', 2, 12, 4, 4); R(g, '#5a7a8a', 7, 13, 3, 3); R(g, '#c8a060', 11, 12, 3, 4); R(g, '#e8e0c8', 3, 12, 2, 1); }
    else { for (const x of [2, 7, 11]) lantern(g, x, 10, 1, f); }
    if (t !== 7) lantern(g, 11, 1, 1, f);   // 攤角一盞燈
  });
  // 朱雀旗：高旗杆、紅旗、當中朱雀；兩格會飄
  defObj(O.ZN2_FLAG, 16, 44, 1, 2, (g, v, f) => {
    sh(g, 1, 41, 8); R(g, OUT, 1, 1, 3, 42); R(g, '#1e1618', 2, 2, 1, 40); R(g, '#e0b040', 1, 0, 3, 2); R(g, OUT, 0, 41, 5, 2);
    for (let x = 0; x < 12; x++) { const dy = Math.round(Math.sin(x * .5 + f * 1.6) * 1.2); R(g, OUT, 3 + x, 3 + dy, 1, 14); R(g, '#b5382c', 3 + x, 4 + dy, 1, 12); R(g, '#e0b040', 3 + x, 15 + dy, 1, 1); }
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { const ch = ZN2_EMB[0][r * 2][c * 2]; if (ch === 'y' || ch === 'Y') R(g, ZN2_EMB[1][ch], 5 + c, 6 + r + Math.round(Math.sin((5 + c) * .5 + f * 1.6) * 1.2), 1, 1); }
  });
  // 城門樓：赤牆黑柱的方墩，頂上一道黑瓦脊，正面一塊金字匾（匾上是朱雀），兩盞燈籠
  defObj(O.ZN2_GTOWER, 16, 46, 1, 2, (g, v, f) => {
    sh(g, 0, 43, 16); R(g, OUT, 0, 8, 16, 37); R(g, '#a8382a', 1, 9, 14, 35); R(g, '#c04a34', 1, 9, 14, 2);
    for (const x of [1, 12]) { R(g, '#1a1214', x, 11, 3, 33); R(g, '#3a2a2a', x + 1, 11, 1, 33); }
    R(g, OUT, -1, 4, 18, 5); R(g, '#1e1414', 0, 5, 16, 3); for (let x = 0; x < 16; x += 3) R(g, '#4e3a36', x, 5, 2, 1); R(g, '#e0b040', 7, 2, 2, 3);
    R(g, OUT, 4, 13, 8, 9); R(g, '#e0b040', 5, 14, 6, 7); emb(g, 5, 14, 3);
    lantern(g, 0, 24, 1, f); lantern(g, 11, 24, 1, f + 1);
  });
  OBJSPR[O.ZN2_GTOWER].oy = -30;
  // 擂台柱：紅漆木柱，頂上火盆
  defObj(O.ZN2_ROPE, 16, 30, 1, 3, (g, v, f) => {
    sh(g, 4, 27, 8); R(g, OUT, 6, 9, 4, 20); R(g, '#a8302a', 7, 10, 2, 18); R(g, '#c84a3a', 7, 10, 1, 18); R(g, '#e0b040', 6, 14, 4, 1); R(g, '#e0b040', 6, 24, 4, 1);
    R(g, OUT, 3, 7, 10, 3); R(g, '#3a3030', 4, 8, 8, 1); flame(g, 5, 8, f % 2, 1); if (f === 2) R(g, '#fff1b0', 8, 0, 1, 1);
  });
  // 擂鼓：大紅鼓立在木架上，鼓釘一圈金
  defObj(O.ZN2_DRUM, 16, 26, 1, 1, (g) => {
    sh(g, 1, 23, 14); for (const x of [2, 13]) { R(g, OUT, x, 14, 2, 10); R(g, '#4a3020', x, 15, 1, 8); }
    R(g, OUT, 1, 2, 14, 14); R(g, '#a8302a', 2, 3, 12, 12); R(g, '#c84a3a', 2, 3, 12, 2); R(g, '#e8d8b0', 4, 5, 8, 8); R(g, '#f4ead0', 5, 6, 4, 3);
    for (const [x, y] of [[2, 3], [7, 2], [13, 3], [2, 14], [7, 15], [13, 14], [1, 8], [14, 8]]) R(g, '#e0b040', x, y, 1, 1);
    R(g, OUT, 12, 0, 2, 8); R(g, '#e8d8b0', 12, 0, 1, 1);
  });
  // 擂台榜：紅紙貼在木板上，三個名字，最上面一個金圈
  defObj(O.ZN2_LBOARD, 16, 28, 1, 1, (g) => {
    sh(g, 1, 25, 14); for (const x of [2, 12]) { R(g, OUT, x - 1, 12, 4, 15); R(g, '#4a3020', x, 13, 2, 13); }
    R(g, OUT, 0, 1, 16, 15); R(g, '#b8392f', 1, 2, 14, 13); R(g, '#d9584a', 1, 2, 14, 1); for (let y = 5; y < 14; y += 3) R(g, '#2a1a14', 4, y, 8, 1); R(g, '#e0b040', 2, 4, 2, 2);
  });
  // 火器架
  defObj(O.ZN2_RACK, 16, 26, 1, 1, (g) => {
    sh(g, 1, 23, 14); R(g, OUT, 1, 6, 2, 18); R(g, OUT, 13, 6, 2, 18); R(g, '#4a3020', 1, 7, 1, 16); R(g, '#4a3020', 13, 7, 1, 16); R(g, OUT, 1, 13, 14, 2); R(g, '#6a4630', 2, 13, 12, 1);
    for (let i = 0; i < 4; i++) { const x = 3 + i * 3; R(g, '#c8a870', x, 2, 1, 20); R(g, OUT, x - 1, 3, 3, 6); R(g, '#c83a2a', x, 4, 1, 4); R(g, '#e0b040', x, 4, 1, 1); }
  });
  // 火藥桶
  defObj(O.ZN2_KEG, 16, 20, 1, 1, (g) => {
    sh(g, 2, 17, 12); R(g, OUT, 2, 3, 12, 15); R(g, '#6a4630', 3, 4, 10, 13); R(g, '#8a6040', 3, 4, 3, 13); for (const y of [5, 15]) R(g, '#3a3a44', 3, y, 10, 1);
    R(g, '#c83a2a', 5, 8, 6, 5); R(g, '#2a1a14', 7, 9, 2, 1); R(g, '#2a1a14', 8, 9, 1, 3); R(g, '#2a1a14', 6, 11, 4, 1); R(g, '#4a3020', 3, 3, 10, 2);
  });
  // 試射靶：0 新的、1 燒黑冒煙
  defObj(O.ZN2_TARGET, 16, 28, 2, 2, (g, v, f) => {
    sh(g, 3, 25, 10); R(g, OUT, 7, 16, 2, 10); R(g, '#4a3020', 7, 17, 1, 8);
    R(g, OUT, 1, 2, 14, 15); R(g, v ? '#3a2a22' : '#c8a860', 2, 3, 12, 13); if (!v) { R(g, '#b8392f', 4, 5, 8, 9); R(g, '#c8a860', 5, 6, 6, 7); R(g, '#b8392f', 7, 8, 2, 3); for (let y = 3; y < 16; y += 3) R(g, '#a88a48', 2, y, 12, 1); }
    else { R(g, '#1a1210', 5, 6, 6, 6); R(g, '#e8672e', 6 + f, 9, 2, 2); R(g, 'rgba(120,110,110,.6)', 5 - f, 0, 4, 3); }
  });
  // 試射台：斜架上三支火箭朝南
  defObj(O.ZN2_LAUNCH, 16, 22, 1, 1, (g) => {
    sh(g, 1, 19, 14); R(g, OUT, 1, 12, 14, 7); R(g, '#6a4630', 2, 13, 12, 5); R(g, '#8a6040', 2, 13, 12, 1);
    for (let i = 0; i < 3; i++) { const x = 3 + i * 4; R(g, OUT, x - 1, 2 + i, 3, 11); R(g, '#c83a2a', x, 3 + i, 1, 6); R(g, '#d8c090', x, 9 + i, 1, 4); R(g, '#e0b040', x, 3 + i, 1, 1); }
  });
  // 白幡
  defObj(O.ZN2_BANNER, 16, 36, 1, 2, (g, v, f) => {
    sh(g, 3, 33, 6); R(g, OUT, 4, 1, 2, 34); R(g, '#7a9a4a', 4, 2, 1, 32); for (let y = 6; y < 34; y += 6) R(g, '#5a7a3a', 4, y, 2, 1);
    for (let y = 0; y < 26; y++) { const dx = Math.round(Math.sin(y * .25 + f * 1.4) * (y / 10)); R(g, OUT, 6 + dx, 3 + y, 5, 1); R(g, y % 9 === 0 ? '#d8d4c8' : '#f4f0e6', 7 + dx, 3 + y, 3, 1); }
  });
  // 施粥鍋：大鐵鍋架在三塊石上，冒熱氣
  defObj(O.ZN2_PORRIDGE, 16, 22, 1, 2, (g, v, f) => {
    sh(g, 1, 19, 14); for (const x of [1, 7, 12]) { R(g, OUT, x, 14, 4, 5); R(g, '#6a6a72', x + 1, 15, 2, 3); } R(g, '#ff6a2a', 5, 17 - f, 6, 2);
    R(g, OUT, 1, 8, 14, 8); R(g, '#3a3a44', 2, 9, 12, 6); R(g, '#e8e0c8', 3, 9, 10, 2); R(g, '#5a5a66', 2, 13, 12, 1);
    R(g, 'rgba(240,240,240,.5)', 4 + f, 3, 3, 4); R(g, 'rgba(240,240,240,.4)', 9 - f, 1, 3, 5);
  });
  // 萬神神龕：小木龕裡擠著一排泥塑小神像，前面香爐
  defObj(O.ZN2_SHRINE, 16, 28, 1, 2, (g, v, f) => {
    sh(g, 0, 25, 16); R(g, OUT, 0, 4, 16, 22); R(g, '#7a3a24', 1, 5, 14, 20); R(g, '#3a1a12', 2, 8, 12, 9); R(g, OUT, -1, 2, 18, 3); R(g, '#c8a050', 0, 3, 16, 1);
    const C = ['#c8a050', '#6a8a5a', '#a8504a', '#5a6a9a', '#d8c8a0'];
    for (let i = 0; i < 5; i++) { const x = 3 + i * 2; R(g, C[i], x, 11 - (i % 2), 2, 5 + (i % 2)); R(g, '#e8d8c0', x, 10 - (i % 2), 2, 1); }
    R(g, OUT, 5, 18, 6, 5); R(g, '#8a6a3a', 6, 19, 4, 3); R(g, '#e8d8c0', 7, 16 - f, 1, 3); R(g, 'rgba(220,220,220,.5)', 7 + f, 12, 1, 3);
  });
  // 魚形化石：大石頭上一條魚
  const fishOn = (g, x, y, c, c2) => { R(g, c, x + 1, y + 1, 6, 3); R(g, c, x, y + 2, 1, 1); R(g, c, x + 7, y, 1, 2); R(g, c, x + 7, y + 3, 1, 2); R(g, c2, x + 2, y + 2, 1, 1); for (let i = 3; i < 7; i += 2) R(g, c2, x + i, y + 1, 1, 3); };
  defObj(O.ZN2_FROCK, 16, 18, 2, 1, (g, v) => {
    sh(g, 1, 15, 14); blob(g, 8, 10, 7, 5.5, 2220 + v, [OUT, '#5a4a44', '#7a6860', '#8e7c72']); fishOn(g, 3 + v, 7 + v, '#c8b8a8', '#5a4a44');
  });
  defObj(O.GN_ZN2_FISH, 16, 12, 2, 1, (g, v) => { R(g, OUT, 1, 3, 14, 8); R(g, '#7a6860', 2, 4, 12, 6); R(g, '#8e7c72', 2, 4, 12, 1); fishOn(g, 4 + v, 5, '#d8c8b8', '#5a4a44'); });
  // 桂樹：圓圓一團深綠，點點黃花
  defObj(O.ZN2_GUI, 16, 30, 2, 1, (g, v) => {
    sh(g, 2, 27, 12); R(g, OUT, 6, 18, 4, 10); R(g, '#4a3020', 7, 19, 2, 8);
    blob(g, 8, 11, 7.5, 8, 2230 + v, [OUT, '#1e3a1e', '#2e5428', '#3e6a34'], 1);
    for (let i = 0; i < 14; i++) R(g, i % 3 ? '#f0c040' : '#fff0a0', 2 + (h2(i, v, 2231) * 12 | 0), 4 + (h2(i, v, 2232) * 13 | 0), 1, 1);
  });
  // 竹叢
  defObj(O.ZN2_BAMBOO, 16, 32, 2, 1, (g, v) => {
    sh(g, 1, 29, 14);
    for (let i = 0; i < 5; i++) { const x = 2 + i * 3 + (v && i % 2), top = 2 + ((i * 7 + v * 3) % 6); R(g, OUT, x - 1, top, 3, 30 - top); R(g, '#6a9a3a', x, top + 1, 1, 28 - top); for (let y = top + 4; y < 30; y += 5) R(g, '#3a5a22', x, y, 1, 1); R(g, '#4e8a32', x + 1, top + 2 + (i % 3), 3, 1); R(g, '#4e8a32', x - 3, top + 6 + (i % 2), 3, 1); }
  });
  // 紅石
  defObj(O.ZN2_REDROCK, 16, 16, 3, 1, (g, v) => { sh(g, 1, 13, 14); blob(g, 8, 9, 6 - v, 5 - v * .8, 2240 + v, [OUT, '#5a2416', '#8a3a26', '#b05a3a']); R(g, '#d8885a', 5, 6, 2, 1); });
  // 地上的火（火箭點著的）：兩格會跳
  defObj(O.ZN2_FIRE, 16, 16, 2, 2, (g, v, f) => { R(g, 'rgba(30,10,6,.5)', 2, 11, 12, 4); flame(g, 2 + v * 2, 13, f, 1); flame(g, 9 - v, 14, 1 - f, 0); R(g, '#fff1b0', 7, 9 - f, 1, 1); });
  // 吵架的人：兩個人揪著領子，頭上冒火
  defObj(O.ZN2_BRAWL, 32, 24, 1, 2, (g, v, f) => {
    const man = (x, c, sk) => { R(g, OUT, x, 6, 7, 16); R(g, sk, x + 1, 7, 5, 5); R(g, '#1a1214', x + 1, 6, 5, 2); R(g, c, x + 1, 12, 5, 7); R(g, '#3a2a22', x + 1, 19, 2, 2); R(g, '#3a2a22', x + 4, 19, 2, 2); };
    sh(g, 6, 21, 20); man(8 + f, '#c8702a', '#e0b894'); man(17 - f, '#4a6a9a', '#d8a884'); R(g, '#e0b894', 14 + f, 13, 4 - f * 2 + 1, 2);
    R(g, '#ff4a2a', 10, 1 - f, 2, 3); R(g, '#ff4a2a', 20, f, 2, 3); R(g, '#fff1b0', 15, 2, 1, 2);
  });
  OBJSPR[O.ZN2_BRAWL].ox = -8;
  // 赤銅器陳列
  defObj(O.ZN2_COPPER, 16, 24, 1, 1, (g) => {
    sh(g, 0, 21, 16); R(g, OUT, 0, 2, 16, 20); R(g, '#4a2a1e', 1, 3, 14, 18); R(g, OUT, 1, 11, 14, 1); R(g, OUT, 1, 20, 14, 1);
    for (const x of [2, 8]) { R(g, OUT, x, 4, 6, 6); R(g, '#d8804a', x + 1, 5, 4, 4); R(g, '#ffd0a0', x + 1, 5, 2, 1); }
    R(g, OUT, 2, 13, 5, 7); R(g, '#b8602a', 3, 14, 3, 5); R(g, '#e8a070', 3, 14, 1, 3); R(g, OUT, 9, 14, 5, 6); R(g, '#c8703a', 10, 15, 3, 4);
  });
  // 紅岩壁
  defObj(O.ZN2_CLIFF, 16, 20, 3, 1, (g, v) => {
    R(g, OUT, 0, 2, 16, 18); R(g, '#7a3a26', 1, 3, 14, 16); R(g, '#9a4a30', 1, 3, 14, 3); for (let i = 0; i < 4; i++) R(g, '#5a2416', 2 + ((i * 5 + v * 3) % 12), 7 + i * 3, 4, 1);
    R(g, '#b86244', 3 + v * 3, 4, 3, 1); if (v === 2) R(g, '#5a7a38', 10, 1, 3, 2);
  });
  // 猾褢的洞口：紅岩上一個黑洞，洞口掛著一撮豬鬃似的硬毛
  defObj(O.ZN2_CAVE, 32, 28, 1, 1, (g) => {
    blob(g, 16, 14, 15, 12, 2250, [OUT, '#5a2416', '#7a3a26', '#9a4a30']); blob(g, 16, 18, 8, 7, 2251, ['#0a0606', '#120a08', '#1a1210', '#221614']);
    for (let i = 0; i < 6; i++) R(g, '#3a2a22', 11 + i * 2, 11 + (i % 2), 1, 3);
  });
  OBJSPR[O.ZN2_CAVE].ox = -8;
  // 長案（將軍府）
  defObj(O.ZN2_TABLE, 32, 20, 1, 1, (g) => {
    R(g, 'rgba(40,10,10,.25)', 1, 17, 30, 3); R(g, OUT, 0, 4, 32, 10); R(g, '#7a2a20', 1, 5, 30, 8); R(g, '#9a3a2a', 1, 5, 30, 1); for (const x of [2, 28]) { R(g, OUT, x, 13, 3, 6); R(g, '#3a1410', x + 1, 13, 1, 5); }
    R(g, '#e8dcc0', 6, 6, 12, 5); R(g, '#8a6a4a', 8, 7, 3, 2); R(g, '#5a7a4a', 12, 8, 4, 2); R(g, '#e0b040', 22, 6, 3, 3); R(g, OUT, 26, 1, 1, 6); R(g, '#c83a2a', 27, 1, 3, 3);
  });
  OBJSPR[O.ZN2_TABLE].ox = 0;
}
{ const BR0 = buildRoadSprites; buildRoadSprites = function () { BR0(); buildZhennanSprites(); }; }

/* ---------- 敵人（16×16，兩格） ---------- */
const ZN2_SPR = {
  // 長右：像猴，四隻耳朵，叫聲像人在吟
  changyou: [[
    '..oo......oo....',
    '.oEoo....ooEo...',
    '.oEEo.oo.oEEo...',
    '..oooobbooooo...',
    '..oEobbbbboEo...',
    '..oobffffbboo...',
    '...obfkffkfbo...',
    '...obffmmffbo...',
    '....obffffbo..o.',
    '...obbbbbbbbo.ob',
    '..obbBbbbbBbbobo',
    '..obbbBbbBbbbbo.',
    '...obbbbbbbbo...',
    '...obo.oo.obo...',
    '...ofo....ofo...',
    '...oo......oo...'], [
    '..oo......oo....',
    '.oEoo....ooEo...',
    '.oEEo.oo.oEEo...',
    '..oooobbooooo...',
    '..oEobbbbboEo...',
    '..oobffffbboo...',
    '...obfkffkfbo...',
    '...obffMMffbo...',
    '....obffffbo.o..',
    '...obbbbbbbboob.',
    '..obbBbbbbBbbo..',
    '..obbbBbbBbbbo..',
    '...obbbbbbbbo...',
    '..obo..oo..obo..',
    '..ofo......ofo..',
    '..oo........oo..']],
  // 猾褢：像人，背上一道豬鬃，佝僂著
  huahuai: [[
    '.....o.o.o......',
    '....oHoHoHo.....',
    '...oHHHHHHHo....',
    '...offffffho....',
    '...ofkffkffo....',
    '...offTTTffo....',
    '....offfffo.....',
    '..ooHbbbbbHoo...',
    '.ofobbbbbbbofo..',
    '.ofobbBbBbbofo..',
    '.oo.obbbbbo.oo..',
    '....obbbbbo.....',
    '....obo.obo.....',
    '....ofo.ofo.....',
    '...offo.offo....',
    '...ooo...ooo....'], [
    '......o.o.o.....',
    '....oHoHoHo.....',
    '...oHHHHHHHo....',
    '...offffffho....',
    '...ofkffkffo....',
    '...offTTTffo....',
    '....offfffo.....',
    '..ooHbbbbbHoo...',
    '..ofbbbbbbbfo...',
    '..ofbbBbBbbfo...',
    '..oo.obbbbo.oo..',
    '....obbbbbo.....',
    '...obo..obo.....',
    '...ofo..ofo.....',
    '..offo..offo....',
    '..ooo....ooo....']],
  // 赤蛇
  snake: [[
    '................',
    '................',
    '..........ooo...',
    '.........oRRRo..',
    '.........oRkRRo.',
    '.........oRRRo.t',
    '....ooo...oRo..t',
    '...oRrRo..oRo...',
    '..oRo.oRooRo....',
    '..oRo..oRRo.....',
    '...oRo..oo......',
    '....oRooo.......',
    '.....oRRRRo.....',
    '......oooooo....',
    '................',
    '................'], [
    '................',
    '................',
    '...........ooo..',
    '..........oRRRo.',
    '..........oRkRRo',
    '..........oRRRo.',
    '....ooo....oRo.t',
    '...oRrRo..oRo..t',
    '..oRo.oRooRo....',
    '..oRo..oRRo.....',
    '..oRo...oo......',
    '...oRooo........',
    '....oRRRRRo.....',
    '.....oooooo.....',
    '................',
    '................']]
};
const ZN2_PAL = {
  changyou: { o: OUT, b: '#8a4a2a', B: '#6a3418', E: '#d89a6a', f: '#e0b08a', k: '#1a1214', m: '#7a2a20', M: '#2a1010' },
  huahuai: { o: OUT, H: '#2a1e1a', f: '#c8a888', k: '#1a1214', T: '#e8e0d0', b: '#5a4030', B: '#3a2a20' },
  snake: { o: OUT, R: '#c83a2a', r: '#e0b040', k: '#1a1214', t: '#ff6a5a' }
};
const ZN2_SPRC = {};
function zn2Sprite(id, now) {
  const fs = ZN2_SPR[id], sp = id === 'snake' ? 300 : id === 'changyou' ? 240 : 420, f = ((now / sp) | 0) % fs.length, key = id + f;
  if (!ZN2_SPRC[key]) { const [c, g] = mkc(16, 16); PX(g, fs[f], ZN2_PAL[id], 0, 0); ZN2_SPRC[key] = c; }
  return ZN2_SPRC[key];
}
Object.assign(FOE_SPR, { zn_changyou: { zz: 'zn_changyou' }, zn_huahuai: { zz: 'zn_huahuai' }, zn_snake: { zz: 'zn_snake' },
  zn_smug: { head: 'douli', hair: '#2a2420', skin: 2, body: 'leather', cloth: '#6a3a22', pants: '#3a2a20', hand: 'club', back: 'box', build: 'stout', beardStyle: 'stubble', dirty: 1 } });
{ const ZS0 = zzSprite; zzSprite = function (id, now) { return /^zn_/.test(id) && ZN2_SPR[id.slice(3)] ? zn2Sprite(id.slice(3), now) : ZS0(id, now); }; }

/* ---------- 物品圖示（16×16，接 icons_fix.js 的 ICON_FIX） ---------- */
const ZN2_ICON = {
  zn_rocket: [['..............o.', '.............oYo', '............oRRo', '...........oRRo.', '..........oRRo..', '.........oRRo...', '........oWRo....', '.......obo......', '......obo.......', '.....obo........', '....obo.........', '...obo..........', '..obo...........', '.oyo............', 'oyYo............', '.oo.............'], { R: '#c83a2a', W: '#e0b040', Y: '#ffd070', y: '#e8672e', b: '#c8a870' }],
  zn_bomb: [['.......oo.......', '......oYo.......', '.......oYo......', '......oooo......', '.....oKKKKo.....', '....oKkkkkKo....', '...oKkRRRRkKo...', '..oKkRRWWRRkKo..', '..oKkRRRRRRkKo..', '..oKkRRWRRRkKo..', '..oKkRRRRRRkKo..', '..oKkkRRRRkkKo..', '...oKkkkkkkKo...', '....oKKKKKKo....', '.....oooooo.....', '................'], { K: '#5a5048', k: '#3a3430', R: '#c83a2a', W: '#ffd070', Y: '#e8672e' }],
  zn_jia: [['................', '....ooo..ooo....', '...oYRRooRRYo...', '..oRRRRYYRRRRo..', '.oRRrRRYYRRrRRo.', 'oYRRRRrYYrRRRRYo', 'oRRoRRRYYRRRoRRo', 'oYYoRrRYYRrRoYYo', '.oo.RRRYYRRR.oo.', '....RrRYYRrR....', '....RRRYYRRR....', '....YRrYYrRY....', '....oYYYYYYo....', '....oooooooo....', '................', '................'], { R: '#b8602a', r: '#8a4020', Y: '#e0b040' }],
  zn_mirror: [['................', '.....oooooo.....', '....oYYYYYYo....', '...oYWWddddYo...', '..oYWWddddddYo..', '..oYWddddddrYo..', '..oYddddddddYo..', '..oYddddddrrYo..', '..oYdddddrrrYo..', '...oYddrrrrYo...', '....oYYYYYYo....', '.....oooooo.....', '.......oo.......', '......oYYo......', '.....oYYYYo.....', '......oooo......'], { Y: '#d8804a', W: '#fff0e0', d: '#e8b090', r: '#b8602a' }],
  zn_lantern: [['................', '......oooo......', '.......oo.......', '.....oKKKKo.....', '....oRRRRRRo....', '...oRRYYYRRRo...', '...oRYWWYYRRo...', '...oRYWYYYRRo...', '...oRRYYYRRRo...', '...oRRRRRRRro...', '....oRRRRRro....', '.....oKKKKo.....', '.......oo.......', '......oYYo......', '......oY.o......', '.......o........'], { R: '#d83a2a', r: '#9a2a20', Y: '#ffb040', W: '#fff0b0', K: '#1a1214' }],
  zn_fish: [['................', '................', '...oooooooooo...', '..oSSSSSSSSSSo..', '.oSsSSSSSSSSSSo.', '.oSSSFFFFFFSFSo.', '.oSSFfFfFfFFSSo.', '.oSFFFfFfFFSFSo.', '.oSSFFFFFFFSSSo.', '.oSSSSFFFFSSFSo.', '.oSSSSSSSSSSSSo.', '..oSSSSSSsSSSo..', '...oooooooooo...', '................', '................', '................'], { S: '#8e7c72', s: '#6a5a54', F: '#d8c8b8', f: '#5a4a44' }],
  zn_candy: [['................', '.......oo.......', '......oWWo......', '.....oYYYYo.....', '....oYyYYyYo....', '....oYYYYYYo....', '....oyYYyYYo....', '.....oYYYYo.....', '......oooo......', '.......ob.......', '.......ob.......', '.......ob.......', '.......ob.......', '.......ob.......', '.......oo.......', '................'], { Y: '#f0c040', y: '#d89a20', W: '#fff0b0', b: '#c8a870' }],
  zn_chuan: [['................', '............o...', '...........obo..', '..........obo...', '.........oRRo...', '........oRrRo...', '.......oRRRo....', '......oGRrRo....', '.....oRRRRo.....', '....oRrRGo......', '...oRRRRo.......', '...obo..........', '..obo...........', '.obo............', '.oo.............', '................'], { R: '#c8402a', r: '#7a2018', G: '#4a8a3a', b: '#d8c090' }],
  zn_pao: [['................', '..o.......o.....', '.oYo.....oYo....', '..oRo...oRo.....', '...oRRoRRo......', '...oRRRRRo......', '..oRRWRRRRo.....', '..oRRRRRRRo.....', '..oRRWRRRRo.....', '..oRRRRRRRo.....', '..oRRWRRRRo.....', '..oRRRRRRRo.....', '...ooooooo......', '................', '................', '................'], { R: '#c83a2a', W: '#e0b040', Y: '#ffd070' }],
  zn_pai: [['................', '......oooo......', '.....o.oo.o.....', '....oYYYYYYo....', '...oYrrrrrrYo...', '...oYrryyrrYo...', '...oYryrryryo...', '...oYrryyrrYo...', '...oYrryyrrYo...', '...oYryrryrYo...', '....oYYYYYYo....', '.....oooooo.....', '.......oo.......', '.......RR.......', '......R..R......', '................'], { Y: '#e0b040', r: '#b5382c', y: '#ffd070', R: '#c83a2a' }],
  zn_box: [['................', '................', '..oooooooooooo..', '.oRRRRRRRRRRRRo.', '.oRYYYYYYYYYYRo.', '.oRRRRRRRRRRRRo.', '.oKKKKKKKKKKKKo.', '.oKkkkkYYkkkkKo.', '.oKkkkkYYkkkkKo.', '.oKkkkkkkkkkkKo.', '.oKKKKKKKKKKKKo.', '.oKkkkkkkkkkkKo.', '.oKKKKKKKKKKKKo.', '..oooooooooooo..', '................', '................'], { R: '#b8602a', Y: '#e0b040', K: '#6a4630', k: '#8a6040' }]
};
for (const id in ZN2_ICON) ICON_FIX[id] = () => fixPX(ZN2_ICON[id][0].map(r => r.slice(0, 16)), Object.assign({ o: '#0d0c0a' }, ZN2_ICON[id][1]));
