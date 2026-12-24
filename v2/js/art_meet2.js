'use strict';
/* V2-YD 射柳與賽廚的畫（物件 1580–1588，meet2.js）：柳枝（隨風歪：沒風 0、風級 1–3 × 往右／左／下／上，13 種；射斷的再 13 種）、射線木樁（0 近 1 中 2 遠）、白灰線、
 * 箭垛、鼓、風旗（跟柳枝同一套風的樣子）、名次牌（0 射柳的籌牌、1 賽廚的出題牌）、賽廚的灶（1 你的那口，貼紅紙）、評判的長桌（0 左端、1 中段、2 右端）；
 * 物品小圖（柳葉弓、庖丁刀）；特效：飛出去的箭、灶上的煙、長桌上的菜。畫法照 art.js（俯視、16 格、左上受光、OUT 描邊）。 */
Object.assign(ICONS, {
  m2_bow: [['..oo....', '.ogGo...', 'og.oWo..', 'og..oWo.', 'og..oWo.', 'og.oWo..', '.ogGo...', '..oo....'], { g: '#8a6a3a', G: '#c8a060', W: '#e6e2d6' }],
  m2_knife: [['........', '.ooooo..', 'osssssoo', 'osSSSSwo', '.ooooowo', '.....owo', '......o.', '........'], { s: '#c8d0d8', S: '#eef2f6', w: '#7a4a2a' }]
});
// 賽廚的灶：灶口有火，夜裡照亮腳邊
ODEF[O.M2_STOVE].l = 1.8;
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
  defObj(O.M2_WILLOW, 16, 32, 26, 2, DDD.M2_WILLOW);
  // 射線木樁：削尖的木樁，頂上纏一到三道紅（近、中、遠），綁一條布（白、黃、紅）
  defObj(O.M2_LINE, 16, 22, 3, 2, DDD.M2_LINE);
  // 白灰線：地上一道白灰，邊上撒散了幾點
  defObj(O.M2_CHALK, 16, 16, 3, 1, DDD.M2_CHALK);
  // 箭垛：兩捆草疊起來，扎著射偏的箭（箭從西邊來，箭尾朝左）
  defObj(O.M2_BUTT, 16, 24, 1, 1, DDD.M2_BUTT);
  // 鼓：木架上一面紅鼓，鼓面朝上，架邊插著兩根鼓槌
  defObj(O.M2_DRUM, 16, 24, 1, 1, DDD.M2_DRUM);
  // 風旗：竹竿上一面破曉的紅旗（中間一輪金日），往下風那邊飄；風越大拉得越平、越長
  defObj(O.M2_FLAG, 16, 40, 13, 4, CCD.M2_FLAG);
  // 名次牌：兩根柱撐一塊板。0 射柳：板上一排排白籌、頂上紅圈；1 賽廚：紅紙出題，畫著一碗冒煙的菜
  defObj(O.M2_BOARD, 16, 28, 2, 1, DDD.M2_BOARD);
  // 賽廚的灶：土磚壘的灶，上頭一口鐵鍋，左邊擱一塊砧板，灶口的火一閃一閃；1 你的那口，灶前貼一張紅紙
  defObj(O.M2_STOVE, 16, 24, 2, 4, DDD.M2_STOVE);
  // 評判的長桌：木桌鋪藍布，布垂到地；兩端多一截桌腳
  defObj(O.M2_TABLE, 16, 18, 3, 1, DDD.M2_TABLE);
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
