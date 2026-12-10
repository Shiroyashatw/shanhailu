'use strict';
/* V2-TC 紅霧大潮的畫（俯視、左上受光、不畫屋頂；照 art_evt2.js、art_mist.js 的筆法）。物件 1330–1337：
 * 1330 關牆下的火盆（靠著梯子，上牆守的地方）、1331 地上的神骨碎片（自己發光）、1332 被霧蝕過的屍首、1333 遺跡入口、1334 懸壺社的藥箱、
 * 1335 拜裂教的祭點、1336 裂口裡霧浸的神骨、1337 翻倒的商隊貨車。
 * 畫面（evt_tide.js 叫）：光影前 tdWallDraw（關牆上的守軍與火盆、打開的西門）；光影後 tdSkyDraw（全畫面的紅色天光，西邊越重；
 *   官道西段一道翻湧的霧牆，有邊界、照日子往東推再退回，主角四周挖開一圈看得清楚）、tdGlow（火盆、神骨碎片的光）。 */
Object.assign(O, { TD_FIRE: 1330, TD_SHARD: 1331, TD_CORPSE: 1332, TD_RUIN: 1333, TD_MEDS: 1334, TD_RITE: 1335, TD_RBONE: 1336, TD_CART: 1337 });
ODEF[O.TD_FIRE] = { n: '關牆下的火盆', b: true, s: false, l: 0, t: '鐵架上燒著一盆火，旁邊一架梯子靠著關牆，守軍從這裡上下。' };
ODEF[O.TD_SHARD] = { n: '神骨碎片', b: true, s: false, l: 0, t: '霧退時留在地上的一截骨片，淡淡發著金光。' };
ODEF[O.TD_CORPSE] = { n: '被霧蝕過的屍首', b: true, s: false, l: 0, t: '蜷在地上的人，皮肉被紅霧吃得發紫，身上的包袱還在。' };
ODEF[O.TD_RUIN] = { n: '遺跡入口', b: true, s: false, l: 0, t: '大潮過後塌開的一個洞，底下是遠征軍那時候就埋掉的石砌通道，紅霧還在裡頭打轉。' };
ODEF[O.TD_MEDS] = { n: '懸壺社的藥箱', b: true, s: false, l: 0, t: '箱蓋上畫著一隻葫蘆，裡頭一包包配好的避霧散。' };
ODEF[O.TD_RITE] = { n: '霧裡的祭點', b: true, s: false, l: 0, t: '一塊平石上點著紅蠟，壓著一截獸骨，石面燒出一個火印。' };
ODEF[O.TD_RBONE] = { n: '霧浸的神骨', b: true, s: false, l: 0, t: '大潮把底下的神骨沖了上來，泡在霧裡，金得發燙。' };
ODEF[O.TD_CART] = { n: '翻倒的貨車', b: true, s: false, l: 0, t: '商隊的板車翻在亂石裡，貨包散了一地。' };
for (const [id, c] of [[O.TD_FIRE, '#e8672e'], [O.TD_SHARD, '#f0d080'], [O.TD_RUIN, '#3a1210'], [O.TD_RITE, '#b02a2a'], [O.TD_RBONE, '#f0d080']]) ODEF[id].mini = c;

function buildTideSprites() {
  const sh = (g, x, y, w) => R(g, 'rgba(20,16,30,.26)', x, y, w, 2);
  // 火盆：三腳鐵架上一盆火，左邊靠著一架梯子（往上通到牆頂）
  defObj(O.TD_FIRE, 16, 22, 1, 2, (g, v, f) => {
    sh(g, 2, 20, 13);
    R(g, OUT, 0, 0, 5, 22); R(g, '#8a5c34', 1, 0, 1, 21); R(g, '#6b4424', 3, 0, 1, 21);   // 梯子的兩根柱
    for (let y = 2; y < 20; y += 4) { R(g, OUT, 1, y, 3, 2); R(g, '#a87446', 1, y, 3, 1); }   // 橫檔
    R(g, OUT, 7, 14, 2, 7); R(g, OUT, 13, 14, 2, 7); R(g, OUT, 10, 15, 2, 6); R(g, '#5a5a60', 7, 15, 1, 5); R(g, '#5a5a60', 13, 15, 1, 5);   // 三隻腳
    R(g, OUT, 6, 10, 10, 5); R(g, '#3a3a40', 7, 11, 8, 3); R(g, '#6a6a72', 7, 11, 8, 1);   // 盆
    R(g, '#7a2a1a', 7, 10, 8, 1); flame(g, 8, 10, f, true); flame(g, 12, 10, 1 - f, false);
    R(g, '#ffd24a', 9 + f, 3, 1, 1); R(g, '#ff9a3a', 13 - f, 4, 1, 1);   // 火星
  });
  // 神骨碎片：一截淡金的骨斜插在土裡，兩格光一明一暗
  defObj(O.TD_SHARD, 16, 14, 2, 2, (g, v, f) => {
    sh(g, 3, 12, 10);
    R(g, 'rgba(90,20,30,.35)', 2, 10, 12, 3);   // 霧蝕過的地
    const x0 = v ? 4 : 5;
    R(g, OUT, x0, 3, 8, 3); R(g, OUT, x0 + 2, 5, 4, 7); R(g, OUT, x0 - 1, 10, 9, 3);
    R(g, '#c8a860', x0 + 1, 4, 6, 1); R(g, '#e8d090', x0 + 1, 4, 3, 1); R(g, '#c8a860', x0 + 3, 6, 2, 5); R(g, '#f8eab8', x0 + 3, 6, 1, 4);
    R(g, '#a88840', x0, 11, 7, 1); R(g, '#d8b870', x0 + 1, 11, 3, 1);
    R(g, f ? '#fff4c8' : '#f0d080', x0 + 2, 4, 1, 1); if (f) R(g, '#fff4c8', x0 + 4, 8, 1, 1);
  });
  // 被霧蝕過的屍首：蜷著的人，蓋著破斗篷，手臉發紫，旁邊一個包袱
  defObj(O.TD_CORPSE, 16, 14, 1, 1, (g) => {
    sh(g, 0, 12, 16);
    R(g, 'rgba(110,24,40,.35)', 0, 9, 16, 4);
    R(g, OUT, 1, 4, 11, 8); R(g, '#5a4a48', 2, 5, 9, 6); R(g, '#6e5c58', 2, 5, 9, 1); R(g, '#3a2e30', 2, 9, 9, 2);   // 斗篷
    R(g, OUT, 10, 3, 5, 5); R(g, '#8a5a78', 11, 4, 3, 3); R(g, '#b07a98', 11, 4, 1, 1);   // 發紫的頭
    R(g, OUT, 0, 9, 4, 3); R(g, '#8a5a78', 1, 10, 2, 1);   // 伸出來的手
    R(g, '#c04a5a', 5, 6, 2, 1); R(g, '#c04a5a', 8, 8, 1, 1);   // 霧蝕的斑
    R(g, OUT, 12, 9, 4, 4); R(g, '#8a7650', 13, 10, 2, 2);   // 包袱
  });
  // 遺跡入口：塌開的土坑，一根斷了的石楣橫在上面，坑底泛紅光
  defObj(O.TD_RUIN, 16, 20, 1, 2, (g, v, f) => {
    sh(g, 0, 18, 16);
    R(g, OUT, 0, 6, 16, 13); R(g, '#6a5a48', 1, 7, 14, 11); R(g, '#8a7860', 1, 7, 14, 2);   // 翻開的土
    R(g, '#1a0c0c', 3, 10, 10, 7); R(g, f ? '#7a1a1a' : '#5a1212', 5, 13, 6, 4); R(g, '#a82a22', 7, 15, 2 + f, 1);   // 洞與底下的紅光
    R(g, OUT, 1, 3, 14, 5); R(g, '#8a8a90', 2, 4, 12, 3); R(g, '#b0b0b8', 2, 4, 12, 1); R(g, '#6a6a72', 9, 4, 1, 3);   // 斷石楣
    R(g, '#5a7a4a', 13, 4, 1, 2); R(g, '#c04a5a', 4, 6, 2, 1);
    R(g, 'rgba(220,70,70,.45)', 6 + f, 8, 2, 2); R(g, 'rgba(220,70,70,.3)', 9 - f, 7, 2, 2);   // 往上冒的霧
  });
  // 懸壺社的藥箱：木箱、箱蓋上一隻葫蘆，旁邊疊著幾包藥
  defObj(O.TD_MEDS, 16, 16, 1, 1, (g) => {
    sh(g, 1, 14, 14);
    R(g, OUT, 1, 4, 12, 10); R(g, '#8a5c34', 2, 5, 10, 8); R(g, '#a87446', 2, 5, 10, 1); R(g, '#6b4424', 2, 9, 10, 1);
    R(g, OUT, 5, 5, 4, 6); R(g, '#d8b04a', 6, 6, 2, 1); R(g, '#d8b04a', 5, 7, 4, 3); R(g, '#f0d080', 6, 7, 1, 1);   // 葫蘆
    R(g, OUT, 10, 9, 6, 6); R(g, '#e8e0c8', 11, 10, 4, 2); R(g, '#e8e0c8', 11, 12, 4, 2); R(g, '#3a7a4a', 12, 10, 2, 1); R(g, '#3a7a4a', 12, 12, 2, 1);   // 紙包
  });
  // 祭點：平石、兩支紅蠟、一截獸骨、石面燒出的火印
  defObj(O.TD_RITE, 16, 16, 1, 2, (g, v, f) => {
    sh(g, 0, 14, 16);
    R(g, OUT, 0, 7, 16, 8); R(g, '#6a6a70', 1, 8, 14, 6); R(g, '#8a8a92', 1, 8, 14, 1);
    R(g, '#3a0e12', 6, 10, 4, 3); R(g, '#b02a2a', 7, 11, 2, 1);   // 火印
    R(g, OUT, 2, 2, 3, 7); R(g, '#b02a2a', 3, 3, 1, 5); R(g, OUT, 11, 3, 3, 6); R(g, '#b02a2a', 12, 4, 1, 4);
    R(g, '#ffd24a', 3, 1 - f, 1, 2); R(g, '#ff9a3a', 12, 2 - (1 - f), 1, 2);
    R(g, '#d8d0bc', 5, 8, 6, 2); R(g, '#b0a690', 5, 9, 6, 1);   // 獸骨
  });
  // 霧浸的神骨：比裂口裡平常的更大、更亮，周圍一圈紅霧
  defObj(O.TD_RBONE, 16, 16, 1, 2, (g, v, f) => {
    R(g, 'rgba(200,40,40,.35)', 1, 9, 14, 6); R(g, 'rgba(240,80,60,.25)', 3, 7 + f, 10, 3);
    R(g, OUT, 2, 4, 12, 4); R(g, OUT, 5, 6, 6, 8); R(g, '#d8b860', 3, 5, 10, 2); R(g, '#f8e8b0', 3, 5, 5, 1); R(g, '#d8b860', 6, 7, 4, 6); R(g, '#fff4c8', 6, 7, 1, 5);
    R(g, '#a88840', 7, 12, 3, 1); R(g, f ? '#ffffff' : '#fff4c8', 4, 5, 1, 1);
  });
  // 翻倒的貨車：側躺的板車、一個輪子朝天、散開的貨包
  defObj(O.TD_CART, 16, 14, 1, 1, (g) => {
    sh(g, 0, 12, 16);
    R(g, OUT, 1, 3, 10, 8); R(g, '#7a5232', 2, 4, 8, 6); R(g, '#9a6a42', 2, 4, 8, 1); R(g, '#5a3a22', 2, 7, 8, 1);
    R(g, OUT, 9, 0, 6, 6); R(g, '#5a3a22', 10, 1, 4, 4); R(g, '#8a5c34', 11, 2, 2, 2);   // 朝天的輪子
    R(g, OUT, 10, 8, 6, 5); R(g, '#c8b080', 11, 9, 4, 3); R(g, '#a89060', 11, 11, 4, 1);   // 貨包
    R(g, OUT, 0, 10, 5, 4); R(g, '#b09a68', 1, 11, 3, 2);
  });
}
{ const br0 = buildRoadSprites; buildRoadSprites = function () { br0(); buildTideSprites(); }; }

/* ---------- 光影前：關牆上的守軍與火盆、打開的西門 ---------- */
// 牆頂一個鐵火盆（座標是地圖格）
function tdWallFire(x, y, now) {
  const sx = x * 16 - camx, sy = y * 16 - camy, f = ((now / 180 + y) | 0) % 2;
  R(vg, OUT, sx + 4, sy - 4, 8, 5); R(vg, '#3a3a40', sx + 5, sy - 3, 6, 3); R(vg, '#6a6a72', sx + 5, sy - 3, 6, 1);
  R(vg, '#e8672e', sx + 5, sy - 9 + f, 6, 6 - f); R(vg, '#f6b23c', sx + 6, sy - 8 + f, 4, 4); R(vg, '#fff1b0', sx + 7, sy - 6, 2, 2); R(vg, '#e8672e', sx + 6 + f * 3, sy - 11, 1, 2);
}
// 西門打開：三格門洞裡一片暗，門扇往兩邊推開；有人從門洞往裡走
function tdGateDraw(now) {
  const sx = 7 * 16 - camx, sy = 38 * 16 - camy; if (sx < -32 || sx > VW + 16 || sy < -64 || sy > VH + 16) return;
  R(vg, '#120c0e', sx, sy - 6, 16, 54); R(vg, 'rgba(160,30,40,.5)', sx, sy - 6, 4, 54);   // 門洞與門外透進來的紅
  R(vg, OUT, sx + 12, sy - 8, 4, 10); R(vg, '#5a3a22', sx + 13, sy - 7, 2, 8); R(vg, OUT, sx + 12, sy + 38, 4, 10); R(vg, '#5a3a22', sx + 13, sy + 39, 2, 8);   // 推開的門扇
  for (let i = 0; i < 2; i++) {   // 一前一後往裡走的兩個影子
    const t = ((now / 2600 + i * .5) % 1), px = sx - 4 + t * 20, py = sy + 8 + i * 18;
    R(vg, 'rgba(20,10,14,.75)', px, py, 5, 9); R(vg, 'rgba(20,10,14,.75)', px + 1, py - 3, 3, 3);
  }
}
// 牆頂：守軍一排探出頭盔與槍尖（evt_flood 的 ev2Wallman）、火盆；西門開著
function tdWallDraw(now, x0, y0, x1, y1, men, fires) {
  if (x0 > 8) return;
  for (const y of men) if (y >= y0 - 1 && y <= y1 + 1) ev2Wallman(6, y, now);
  for (const y of fires) if (y >= y0 - 1 && y <= y1 + 1) tdWallFire(6, y, now);
  tdGateDraw(now);
}

/* ---------- 光影後：紅色天光、霧牆、光 ---------- */
let TD_FOG = null;
// s：天光濃淡 0–1；wall：霧牆的邊（地圖格的 x，西邊是霧；null＝這張圖沒有霧牆）；hole：主角在霧裡時挖開的一圈（畫面像素 [x, y]）；
// inner：關牆內側那條線（地圖格的 x）：牆內的霧淡一截，看得出關外、關裡的分別
function tdSkyDraw(now, s, wall, na, hole, inner) {
  if (s > 0) {
    vg.globalCompositeOperation = 'multiply'; R(vg, `rgb(255,${Math.round(255 - 82 * s)},${Math.round(255 - 96 * s)})`, 0, 0, VW, VH); vg.globalCompositeOperation = 'source-over';
    const gr = vg.createLinearGradient(0, 0, VW, VH * .3); gr.addColorStop(0, `rgba(196,34,44,${.3 * s})`); gr.addColorStop(.6, `rgba(196,34,44,${.1 * s})`); gr.addColorStop(1, `rgba(196,34,44,${.04 * s})`);
    vg.fillStyle = gr; vg.fillRect(0, 0, VW, VH);
  }
  if (wall === null) return;
  if (!TD_FOG || TD_FOG[0].width !== VW || TD_FOG[0].height !== VH) TD_FOG = mkc(VW, VH);
  const g = TD_FOG[1], dim = 1 - na * .3;
  g.clearRect(0, 0, VW, VH);
  const edge = (ty) => wall + 1.3 * Math.sin(ty / 3.1 + now / 2600) + (vnoise(ty / 4, now / 7000, 1338) - .5) * 2.6;   // 霧牆的邊：起伏、慢慢翻
  for (let y = 0; y < VH; y += 4) {
    const px = Math.round(edge((y + camy) / 16) * 16 - camx); if (px <= -40) continue;
    const ix = inner === undefined ? px : clamp(Math.round(inner * 16 - camx), 0, Math.max(0, px));
    R(g, `rgba(112,14,28,${.52 * dim})`, 0, y, ix, 4); R(g, `rgba(128,20,34,${.28 * dim})`, ix, y, Math.max(0, px - ix), 4);
    for (let i = 0; i < 6; i++) R(g, `rgba(150,28,40,${(.36 - i * .055) * dim})`, px + i * 8, y, 8, 4);   // 邊上一層層淡出去
  }
  let gr;
  for (let i = 0; i < 26; i++) {   // 翻湧：沿著邊一團團鼓起、縮回
    const ty = (camy / 16 - 3) + i * ((VH / 16 + 6) / 26), cx = edge(ty) * 16 - camx + Math.sin(now / 900 + i * 1.7) * 12 - 6, cy = ty * 16 - camy + Math.cos(now / 1300 + i) * 6;
    if (cx < -80 || cx > VW + 80) continue;
    const r = 32 + h2(i, 1, 1339) * 26 + Math.sin(now / 700 + i * 2.3) * 7, dark = i % 3 === 0, c = dark ? '64,6,16' : '214,64,66', a = (dark ? .55 : .5) * dim;
    g.save(); g.translate(cx, cy); g.scale(1.1, .8); gr = g.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, `rgba(${c},${a})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(-r, -r, r * 2, r * 2); g.restore();
  }
  const wx = edge(camy / 16 + VH / 32) * 16 - camx;
  for (let i = 0; i < 18; i++) {   // 霧裡往東流的濃團
    const span = Math.max(60, wx + 60), cx = ((h2(i, 2, 1339) * span + now * (.01 + h2(i, 3, 1339) * .012)) % span) - 40, cy = h2(i, 4, 1339) * VH + Math.sin(now / 2400 + i) * 8;
    const r = 40 + h2(i, 5, 1339) * 40;
    g.save(); g.translate(cx, cy); g.scale(1.8, .6); gr = g.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, `rgba(170,40,50,${.2 * dim})`); gr.addColorStop(1, 'rgba(170,40,50,0)'); g.fillStyle = gr; g.fillRect(-r, -r, r * 2, r * 2); g.restore();
  }
  if (hole) {   // 主角四周挖開一圈：近的看得清楚，遠一點就糊在霧裡
    g.globalCompositeOperation = 'destination-out';
    gr = g.createRadialGradient(hole[0], hole[1], 0, hole[0], hole[1], 84); gr.addColorStop(0, 'rgba(0,0,0,.92)'); gr.addColorStop(.45, 'rgba(0,0,0,.8)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(hole[0] - 84, hole[1] - 84, 168, 168); g.globalCompositeOperation = 'source-over';
  }
  vg.drawImage(TD_FOG[0], 0, 0);
}
// 一格發的光（火盆橘、神骨金）
function tdGlow(x, y, now, kind) {
  const fire = kind === 'fire', cx = x * 16 + 8 - camx, cy = y * 16 + (fire ? -2 : 8) - camy, r = fire ? 30 + Math.sin(now / 160 + x) * 2 : 14 + Math.sin(now / 420 + x * 3) * 3;
  if (cx < -r || cy < -r || cx > VW + r || cy > VH + r) return;
  const c = fire ? '255,150,60' : '250,210,110', a = fire ? .35 : .4, gr = vg.createRadialGradient(cx, cy, 0, cx, cy, r); gr.addColorStop(0, `rgba(${c},${a})`); gr.addColorStop(1, `rgba(${c},0)`);
  vg.globalCompositeOperation = 'lighter'; vg.fillStyle = gr; vg.fillRect(cx - r, cy - r, r * 2, r * 2); vg.globalCompositeOperation = 'source-over';
}
// 霧浸神骨（V2-UF）的圖示：一般神骨的圖蓋一層紅（跟神骨碎片在背包裡分得開）
{ const I0 = itemIcon16; itemIcon16 = function (id) {
  if (id !== 'td_bone' || ICON16.has(id)) return I0(id);
  const s = I0('bone_relic'), [c, g] = mkc(s.width, s.height); g.drawImage(s, 0, 0);
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(200,30,44,.5)'; g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = 'source-over'; g.fillStyle = '#ffd0a0'; g.fillRect(Math.round(c.width * .5), Math.round(c.height * .3), 1, 1);   // 一點熱光
  ICON16.set(id, c); return c;
}; }
