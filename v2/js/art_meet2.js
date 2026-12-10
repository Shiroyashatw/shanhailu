'use strict';
/* V2-YD 射柳與賽廚的畫（物件 1580–1588，meet2.js）：柳枝（隨風歪：沒風 0、風級 1–3 × 往右／左／下／上，13 種；射斷的再 13 種）、射線木樁（0 近 1 中 2 遠）、白灰線、
 * 箭垛、鼓、風旗（跟柳枝同一套風的樣子）、名次牌（0 射柳的籌牌、1 賽廚的出題牌）、賽廚的灶（1 你的那口，貼紅紙）、評判的長桌（0 左端、1 中段、2 右端）；
 * 物品小圖（柳葉弓、庖丁刀）；特效：飛出去的箭、灶上的煙、長桌上的菜。畫法照 art.js（俯視、16 格、左上受光、OUT 描邊）。 */
Object.assign(ICONS, {
  m2_bow: [['..oo....', '.ogGo...', 'og.oWo..', 'og..oWo.', 'og..oWo.', 'og.oWo..', '.ogGo...', '..oo....'], { g: '#8a6a3a', G: '#c8a060', W: '#e6e2d6' }],
  m2_knife: [['........', '.ooooo..', 'osssssoo', 'osSSSSwo', '.ooooowo', '.....owo', '......o.', '........'], { s: '#c8d0d8', S: '#eef2f6', w: '#7a4a2a' }]
});
// 風的樣子：0 沒風；1–12＝風級 1–3 × 往 右、左、下、上 吹（風從西來往右）
const m2WindVar = () => { const w = m2Wind(); return w.level ? 1 + (w.level - 1) * 4 + ({ W: 0, E: 1, N: 2, S: 3 }[w.dir] || 0) : 0; };
const m2WindOf = (v) => (v ? { lv: 1 + ((v - 1) >> 2), d: [[1, 0], [-1, 0], [0, 1], [0, -1]][(v - 1) & 3] } : { lv: 0, d: [0, 0] });
{ const V0 = variantOf; variantOf = function (o, x, y, k) {
  if (o === O.M2_WILLOW) return m2WindVar() + ((M2_BROKE.get(k) || 0) > performance.now() ? 13 : 0);
  if (o === O.M2_FLAG) return m2WindVar();
  return V0(o, x, y, k);
}; }
function buildMeet2Sprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(20,16,30,.2)', x + 1, y, w - 2, 1); R(g, 'rgba(20,16,30,.26)', x, y + 1, w, 1); };
  const wood = ['#4a3322', '#6e4a33', '#8a6145', '#a87a54'], red = ['#5a2418', '#8f2a26', '#b8392f', '#d9584a'], leaf = ['#3d6a2a', '#5a8a3a', '#8ab858', '#b8d878'];
  // 柳枝：細細一根插在土裡，中間削白一段，頂上垂著幾綹柳葉；風越大越歪、柳葉往下風拖；斷了的剩半截，上半截倒在地上
  defObj(O.M2_WILLOW, 16, 32, 26, 2, (g, v, f) => {
    const br = v >= 13, { lv, d } = m2WindOf(v % 13), lean = [0, 1, 3, 5][lv], sway = lv ? (f ? 1 : -1) * Math.ceil(lv / 2) : (f ? 1 : 0) * 0;
    shadow(g, 4, 29, 8); R(g, OUT, 5, 28, 6, 3); R(g, '#6a5038', 6, 28, 4, 2); R(g, '#8a6a48', 6, 28, 2, 1);   // 插柳的土堆
    const top = br ? 18 : 6, xs = (y) => { const t = (29 - y) / 23; return Math.round(7 + (d[0] * lean + sway) * t * t); };
    for (let y = 28; y >= top; y--) R(g, OUT, xs(y) - 1, y, 4, 1);
    for (let y = 28; y >= top; y--) { const x = xs(y), white = y >= 13 && y <= 19; R(g, white ? '#f4eedb' : '#6f7f3a', x, y, 2, 1); R(g, white ? '#d8cfb0' : '#8fa04e', x + (white ? 1 : 0), y, 1, 1); }
    R(g, '#b8ac88', xs(13), 13, 2, 1); R(g, '#b8ac88', xs(19), 19, 2, 1);   // 削白那段的上下刀口
    if (br) {   // 斷口毛刺；上半截連著柳葉倒在地上
      const x = xs(top); R(g, OUT, x - 1, top - 2, 4, 2); R(g, '#f4eedb', x, top - 2, 1, 2); R(g, '#f4eedb', x + 1, top - 1, 1, 1);
      for (let i = 0; i < 11; i++) { R(g, OUT, 3 + i, 25 - (i >> 2), 1, 4); }
      for (let i = 0; i < 11; i++) R(g, i < 4 ? '#f4eedb' : '#6f7f3a', 3 + i, 26 - (i >> 2), 1, 2);
      for (const [x2, y2] of [[13, 21], [14, 22], [12, 22], [14, 23], [13, 24], [11, 21], [15, 21]]) { R(g, OUT, x2 - 1, y2, 3, 1); }
      for (const [x2, y2] of [[13, 21], [14, 22], [12, 22], [14, 23], [13, 24], [11, 21], [15, 21]]) R(g, leaf[1 + ((x2 + y2) % 3)], x2, y2, 1, 1);
      return;
    }
    // 柳葉：七綹從頂上散開往下垂，往下風那邊拖（南北的風把柳葉往下壓長或往上掀短）
    const tx = xs(top) + 1, dl = d[0] * (lv + (lv > 2 ? 1 : 0)), dv = d[1] * lv, S = [];
    for (let s = -3; s <= 3; s++) {
      const len = 10 - Math.abs(s) + (lv > 1 ? 1 : 0) + dv, x0 = tx + s + (s > 0 ? 1 : s < 0 ? -1 : 0);
      for (let i = 0; i < Math.max(3, len); i++) { const q = i / Math.max(3, len); S.push([x0 + Math.round(dl * q * 1.6) + (f && i > 3 ? (d[0] || (s < 0 ? -1 : 1)) * (lv ? 1 : 0) : 0), top - 1 + i - Math.round(Math.abs(s) > 1 && i < 2 ? -1 : 0), i, s]); }
    }
    for (const [x, y] of S) R(g, OUT, x - 1, y - 1, 3, 3);
    for (const [x, y, i, s] of S) R(g, i < 2 ? leaf[3] : leaf[1 + ((i + s + 6) % 3)], x, y, 1, 1);
    R(g, leaf[3], tx - 1, top - 1, 3, 1);
  });
  // 射線木樁：削尖的木樁，頂上纏一到三道紅（近、中、遠），綁一條布（白、黃、紅）
  defObj(O.M2_LINE, 16, 22, 3, 2, (g, v, f) => {
    shadow(g, 5, 19, 6); R(g, OUT, 6, 3, 4, 18); R(g, wood[2], 7, 4, 2, 16); R(g, wood[3], 7, 4, 1, 16); R(g, wood[0], 7, 19, 2, 1); R(g, '#c8b070', 7, 3, 2, 1);
    for (let i = 0; i <= v; i++) R(g, red[2], 7, 6 + i * 3, 2, 2);
    const c = ['#e6e2d6', '#d9b45a', red[3]][v]; R(g, OUT, 9, 4, 5, 3); R(g, c, 10, 5, 3, 1); R(g, c, 10 + (f ? 1 : 0), 6, 3, 1);
  });
  // 白灰線：地上一道白灰，邊上撒散了幾點
  defObj(O.M2_CHALK, 16, 16, 3, 1, (g) => {
    for (let y = 0; y < 16; y++) { R(g, 'rgba(240,236,220,.85)', 7, y, 2, 1); if ((y * 7) % 5 === 1) R(g, 'rgba(240,236,220,.5)', y % 3 ? 6 : 9, y, 1, 1); }
    R(g, 'rgba(200,196,180,.5)', 7, 3, 1, 2); R(g, 'rgba(200,196,180,.5)', 8, 11, 1, 2);
  });
  // 箭垛：兩捆草疊起來，扎著射偏的箭（箭從西邊來，箭尾朝左）
  defObj(O.M2_BUTT, 16, 24, 1, 1, (g) => {
    shadow(g, 0, 22, 16);
    for (const [y, h] of [[12, 10], [3, 10]]) { R(g, OUT, 1, y, 14, h); R(g, '#c8a450', 2, y + 1, 12, h - 2); R(g, '#e0c070', 2, y + 1, 12, 2); for (let x = 3; x < 14; x += 3) R(g, '#a8843a', x, y + 3, 1, h - 4); R(g, '#8a6a30', 2, y + h - 3, 12, 1); }
    for (const [x, y] of [[1, 7], [0, 15], [2, 18]]) { R(g, '#5a4430', x, y, 5, 1); R(g, '#e6e2d6', x, y - 1, 2, 1); R(g, '#e6e2d6', x, y + 1, 2, 1); }
  });
  // 鼓：木架上一面紅鼓，鼓面朝上，架邊插著兩根鼓槌
  defObj(O.M2_DRUM, 16, 24, 1, 1, (g) => {
    shadow(g, 1, 21, 14);
    for (const x of [2, 12]) { R(g, OUT, x - 1, 12, 3, 10); R(g, wood[1], x, 13, 1, 8); }
    R(g, OUT, 1, 5, 14, 13); R(g, red[1], 2, 9, 12, 8); R(g, red[2], 2, 9, 4, 8); R(g, red[0], 2, 16, 12, 1);
    for (const x of [3, 7, 11]) R(g, '#d9b45a', x, 10, 1, 1);
    R(g, '#e8dcc0', 2, 6, 12, 3); R(g, '#f4ecd6', 3, 6, 6, 1); R(g, '#c8b898', 2, 8, 12, 1);
    R(g, OUT, 12, 1, 2, 7); R(g, wood[3], 13, 1, 1, 6); R(g, OUT, 14, 2, 2, 6); R(g, wood[2], 14, 3, 1, 4);
  });
  // 風旗：竹竿上一面破曉的紅旗（中間一輪金日），往下風那邊飄；風越大拉得越平、越長
  defObj(O.M2_FLAG, 16, 40, 13, 2, (g, v, f) => {
    const { lv, d } = m2WindOf(v);
    shadow(g, 4, 38, 8); R(g, OUT, 6, 9, 3, 30); R(g, '#8a7448', 7, 10, 1, 28); R(g, '#c8b070', 7, 10, 1, 4); R(g, wood[0], 5, 37, 5, 2);
    const cl = (x, y, c) => { R(g, c, x, y, 1, 1); };
    let cells = [];
    if (!lv) for (let y = 11; y < 21; y++) cells.push([8, y], [9, y], [10, y - (y > 18 ? 1 : 0)]);   // 沒風：垂著
    else if (d[1] === 0) { const w = 3 + lv * 2, dir = d[0]; for (let i = 0; i < w; i++) for (let j = 0; j < 6; j++) cells.push([dir > 0 ? 9 + i : 5 - i, 11 + j + (f && i > w / 2 ? 1 : 0) + (lv < 2 && i > 3 ? 1 : 0)]); }
    else if (d[1] < 0) { const h = 3 + lv * 2; for (let i = 0; i < h; i++) for (let j = 0; j < 4; j++) cells.push([9 + j + (f && i < h / 2 ? 1 : 0), 10 - i]); }
    else { const h = 6 + lv * 2; for (let i = 0; i < h; i++) for (let j = 0; j < 4; j++) cells.push([9 + j + (f && i > h / 2 ? 1 : 0), 11 + i]); }
    for (const [x, y] of cells) R(g, OUT, x - 1, y - 1, 3, 3);
    const xs = cells.map(c => c[0]), ys = cells.map(c => c[1]), mx = (Math.min(...xs) + Math.max(...xs)) >> 1, my = (Math.min(...ys) + Math.max(...ys)) >> 1;
    for (const [x, y] of cells) cl(x, y, y === Math.min(...ys) ? red[3] : red[2]);
    R(g, '#e8c870', mx - 1, my - 1, 2, 2); R(g, '#f6e8c0', mx - 1, my - 1, 1, 1);
  });
  // 名次牌：兩根柱撐一塊板。0 射柳：板上一排排白籌、頂上紅圈；1 賽廚：紅紙出題，畫著一碗冒煙的菜
  defObj(O.M2_BOARD, 16, 28, 2, 1, (g, v) => {
    shadow(g, 1, 26, 14);
    for (const x of [2, 12]) { R(g, OUT, x - 1, 12, 4, 15); R(g, wood[1], x, 13, 2, 13); R(g, wood[2], x, 13, 1, 13); }
    R(g, OUT, 0, 2, 16, 15); R(g, wood[2], 1, 3, 14, 13); R(g, wood[3], 1, 3, 14, 1); R(g, wood[0], 1, 15, 14, 1);
    if (!v) {
      R(g, OUT, 6, 0, 4, 3); R(g, red[2], 7, 0, 2, 2);
      for (let r = 0; r < 4; r++) for (let i = 0; i < 2 + ((r * 5) % 4); i++) R(g, '#f2ecd6', 3 + i * 2, 5 + r * 3, 1, 2);
      for (let r = 0; r < 4; r++) R(g, '#3a3028', 12, 5 + r * 3, 2, 2);
    } else {
      R(g, red[2], 2, 4, 12, 11); R(g, red[3], 2, 4, 12, 1);
      R(g, OUT, 4, 9, 8, 4); R(g, '#e6e2d6', 5, 9, 6, 3); R(g, '#c8b898', 5, 11, 6, 1); R(g, '#e8c870', 6, 9, 4, 1);
      R(g, '#f4ecd6', 6, 6, 1, 2); R(g, '#f4ecd6', 9, 5, 1, 2); R(g, '#3a3028', 3, 14, 10, 0);
    }
  });
  // 賽廚的灶：土磚壘的灶，上頭一口鐵鍋，左邊擱一塊砧板，灶口的火一閃一閃；1 你的那口，灶前貼一張紅紙
  defObj(O.M2_STOVE, 16, 24, 2, 2, (g, v, f) => {
    shadow(g, 0, 22, 16);
    R(g, OUT, 0, 9, 16, 14); R(g, '#9a5a3a', 1, 10, 14, 12); R(g, '#b87a54', 1, 10, 14, 2);
    for (let y = 13; y < 22; y += 3) { R(g, '#7a4430', 1, y, 14, 1); for (let x = (y % 2 ? 3 : 6); x < 15; x += 6) R(g, '#7a4430', x, y - 2, 1, 2); }
    R(g, OUT, 4, 15, 8, 6); R(g, '#1a1418', 5, 16, 6, 5); flame(g, 5 + (f ? 1 : 0), 21, f, 0); flame(g, 8, 21, 1 - f, 0);
    R(g, OUT, 3, 5, 10, 6); R(g, '#3a3844', 4, 6, 8, 4); R(g, '#5a5a66', 4, 6, 8, 1); R(g, '#8a8a96', 5, 6, 6, 1);   // 鍋
    R(g, OUT, 0, 7, 4, 3); R(g, '#c8a070', 0, 8, 3, 1); R(g, '#e0c090', 0, 8, 1, 1);   // 砧板
    R(g, OUT, 13, 6, 3, 4); R(g, wood[2], 14, 7, 1, 2); R(g, wood[1], 13, 7, 1, 2);   // 柴
    if (v) { R(g, OUT, 11, 12, 4, 6); R(g, red[2], 12, 13, 2, 4); R(g, '#e8c870', 12, 14, 2, 1); }
  });
  // 評判的長桌：木桌鋪藍布，布垂到地；兩端多一截桌腳
  defObj(O.M2_TABLE, 16, 18, 3, 1, (g, v) => {
    shadow(g, 0, 16, 16);
    R(g, OUT, 0, 4, 16, 12); R(g, wood[2], 0, 5, 16, 3); R(g, wood[3], 0, 5, 16, 1);
    R(g, '#2e4a66', 0, 8, 16, 7); R(g, '#4a6a8a', 0, 8, 16, 1); R(g, '#e6e2d6', 0, 9, 16, 1);
    for (let x = 1; x < 16; x += 4) R(g, '#243a52', x, 11, 1, 4);
    if (v === 0) { R(g, OUT, 0, 4, 1, 12); R(g, wood[1], 1, 15, 2, 2); }
    if (v === 2) { R(g, OUT, 15, 4, 1, 12); R(g, wood[1], 13, 15, 2, 2); }
  });
  if (SEASON === 3) for (const id of [O.M2_BUTT, O.M2_DRUM, O.M2_BOARD, O.M2_STOVE, O.M2_TABLE]) for (const fs of OBJSPR[id].v) for (const c of fs) snowCap(c, id);
}
{ const br0 = buildRoadSprites; buildRoadSprites = function () { br0(); buildMeet2Sprites(); }; }

/* ---------- 特效：箭、灶上的煙、長桌上的菜 ---------- */
WK_FX.push((now) => {
  for (let i = M2_FX.length - 1; i >= 0; i--) {   // 箭：0.38 秒飛到，中了消失、沒中扎在箭垛上一會兒
    const f = M2_FX[i], t = (now - f.t0) / 380; if (t > (f.r ? 1 : 4)) { M2_FX.splice(i, 1); continue; }
    const q = Math.min(1, t), x = (f.x0 + (f.x1 - f.x0) * q) * 16 - camx, y = (f.y0 + (f.y1 - f.y0) * q) * 16 - camy - Math.sin(q * Math.PI) * 5;
    const a = Math.atan2(f.y1 - f.y0, f.x1 - f.x0), c = Math.cos(a), s = Math.sin(a);
    for (let j = 0; j < 7; j++) R(vg, j < 2 ? '#dfe6ee' : j > 5 ? '#d9584a' : '#8a6145', Math.round(x - c * j), Math.round(y - s * j), 1, 1);
  }
  if (!S || !m2On('sc') || mapId() !== 'wild') return;
  const m = m2Min(), c = m2Cur('sc');
  // 對手的灶在炒的時候冒煙；你在做菜（跑條）時你的灶也冒
  M2_KS.forEach(([k, o]) => {
    if (o !== O.M2_STOVE) return; const x = k % MW, y = (k / MW) | 0, mine = (OVAR[k] | 0) === 1;
    if (!(mine ? typeof ACT !== 'undefined' && ACT && mdist(P, { x, y }) <= 1 : m >= 570 && m < M2_SC.dish)) return;
    for (let j = 0; j < 3; j++) { const p = ((now / 1400) + j / 3) % 1, sx = x * 16 - camx + 6 + Math.round(Math.sin(now / 300 + j * 2) * 2), sy = y * 16 - camy - 8 - Math.round(p * 16);
      vg.globalAlpha = 0.55 * (1 - p); R(vg, '#e8e4dc', sx, sy, 3 + (j & 1), 3); vg.globalAlpha = 1; }
  });
  // 長桌上的菜：對手 11:00 起一道一道端上來，交了的你的那道擺最後；評判正在嚐的那道舉起來
  const T = m2At(O.M2_TABLE, 0); if (!T) return;
  const L = m2ScEntries(c), cur = c.jt && !c.done ? c.rev : -1;
  L.forEach((x, i) => {
    if (x.w !== 'me' && m < M2_SC.dish + i * 6 && !c.jt) return;
    const sx = (T[0] + i * 0.6) * 16 - camx + 1, sy = T[1] * 16 - camy - 1 - (i === cur ? 6 + ((now / 300) | 0) % 2 : 0);
    R(vg, 'rgba(20,16,30,.25)', sx + 1, T[1] * 16 - camy + 9, 9, 2); vg.drawImage(itemIcon(x.d.id), sx, sy, 10, 10);
  });
});
