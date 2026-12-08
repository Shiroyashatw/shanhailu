'use strict';
/* V2-EC 沉淵祭窟的畫：洞口外景（黑崖、往下開的裂口、新木供桌、三個炭盆、裂開的幡、跪著的信徒）、
 * 地城四層（濕黑的岩地、會反光的黑水、黑岩牆與鐘乳、石筍、鐵鍊與吊籠、祭壇層正中的石祭台、樓梯、玄石、毒藤、察覺的陷阱）、
 * 共用地城事件的新物件（壁上刻痕、供桌、回聲井、斷橋、岩壁滲水）、沉淵祭蛇。物件編號 300–329。
 * 畫面特效（黑水的漣漪與倒影、貼著水面的薄紅霧、越深越重的血光）在 dun_abyss.js 包 dunDark、drawEnt。 */
Object.assign(O, { JK_CLIFF: 300, JK_MOUTH: 301, JK_TABLE: 302, JK_BRAZIER: 303, JK_BANNER: 304, JK_KNEEL: 305, JK_OUT: 306, JK_DN: 307, JK_UP: 308,
  JK_MITE: 309, JK_CAGE: 310, JK_ALTAR: 311, JK_ORE: 312, JK_VINE: 313, JK_TRAP: 314, EV_MARKS: 315, EV_ALTAR: 316, EV_ECHO: 317, EV_BRIDGE: 318, JK_SEEP: 319 });
(function () {
  const d = (id, n, b, l, t, mini) => { ODEF[id] = { n, b: !!b, s: false, l: l || 0, t: t || '' }; if (mini) ODEF[id].mini = mini; };
  d(O.JK_CLIFF, '黑崖', 1, 0, '一整面黑得發亮的岩壁，濕的，摸上去冰手。', '#141318');
  d(O.JK_MOUTH, '祭窟的裂口', 0, 0, '', '#c83a3a');
  d(O.JK_TABLE, '供桌', 1, 0, '', '#a8844e');
  d(O.JK_BRAZIER, '炭盆', 1, 3, '鐵炭盆裡的炭燒得通紅，熱氣把裂口吹出來的冷風擋在外頭。');
  d(O.JK_BANNER, '裂幡', 1, 0, '一根竹竿挑著一面暗紅的幡，從中間裂開了，上頭的字只剩半個「淵」。');
  d(O.JK_KNEEL, '跪著的信徒', 1);
  d(O.JK_OUT, '出口', 0, 0, '', '#e8c45a'); d(O.JK_DN, '下樓梯', 0, 0, '', '#e8c45a'); d(O.JK_UP, '上樓梯', 0, 0, '', '#e8c45a');
  d(O.JK_MITE, '石筍', 1, 0, '從地上長出來的石筍，頂上還在滴水。');
  d(O.JK_CAGE, '吊籠', 0, 0, '從頂上垂下來的鐵鍊，吊著一只生鏽的籠子。籠裡有一副小小的骨頭。');
  d(O.JK_ALTAR, '石祭台', 1, 0, '一整塊黑石鑿成的祭台，台面的凹槽一路通到地上，槽裡的顏色洗不掉。', '#6a1a22');
  d(O.JK_ORE, '玄石', 1, 0, '', '#9a9ab8'); d(O.JK_VINE, '毒藤', 1, 0, '', '#6a8a3a');
  d(O.JK_TRAP, '陷阱', 1, 0, '', '#e0503a');
  d(O.EV_MARKS, '壁上刻痕', 1, 0, '', '#c88ae0'); d(O.EV_ALTAR, '供桌', 1, 0, '', '#c88ae0'); d(O.EV_ECHO, '回聲井', 1, 0, '', '#c88ae0');
  d(O.EV_BRIDGE, '斷橋', 1, 0, '', '#c88ae0'); d(O.JK_SEEP, '滲水', 1, 0, '', '#c88ae0');
})();

/* ---------- 沉淵祭蛇（BEAST 色盤：o 外框、a 鱗、A 暗、r 紅、y 黃） ---------- */
Object.assign(BEAST, {
  serpent: [
    '................',
    '........ooo.....',
    '.......oaaao....',
    '......oaryaAo...',
    '......oaaaaAo...',
    '.......ooaAo.r..',
    '.........oAo.r..',
    '....ooooooAo....',
    '...oaaAAAaaao...',
    '..oaAyyyyyAaAo..',
    '.oaAoooooooAaAo.',
    '.oaAo.....oAaAo.',
    '.oaaAooooooAaao.',
    '..oaaAAAAAAaao..',
    '...ooaaaaaaoo...',
    '.....oooooo.....']
});
FOE_SPR.serpent = { spr: 'serpent', fur: '#5a2830' };

/* ---------- 地面與牆（只在 jiku 開頭的圖換：岩地、黑水、黑岩牆） ---------- */
const inJk = () => typeof CUR_MAP === 'string' && CUR_MAP.startsWith('jiku');
const jkDepth = () => (inJk() ? +CUR_MAP.slice(4) : 0);
const ABC = { rock: ['#2c2e36', '#34363f', '#3d3f4a', '#24252c', '#4c4f5c'], water: ['#030408', '#05080d', '#081019', '#0c1622'],
  wall: { top: '#09090c', top2: '#18181e', face: '#2a2a33', face2: '#22222a', dark: '#141419', tip: '#4a4a58', tip2: '#34343f' } };
{
  const DG0 = dunGround;
  dunGround = function (g, t, px, py, tx, ty, nb) {
    if (!inJk()) return DG0(g, t, px, py, tx, ty, nb);
    if (t === G.DROCK) { R(g, '#050506', px, py, 16, 16); return; }
    const deep = jkDepth();
    const rockPx = (X, Y) => { const cell = vnoise(X / 6, Y / 6, 306), edge = Math.abs(vnoise(X / 4.5, Y / 4.5, 307) - .5), c = ABC.rock;
      if (edge < .035) return '#0c0c0f'; const n = cell * .7 + h2(X, Y, 308) * .3; return h2(X, Y, 309) > .992 ? c[4] : n < .35 ? c[3] : n < .55 ? c[0] : n < .75 ? c[1] : c[2]; };
    if (t === G.ASH) {   // 黑水：近黑的藍，岸是不規則的（靠岩地那邊照雜訊吃進來），岸邊一圈濕亮
      const c = ABC.water, dry = [0, 1, 2, 3].filter(i => nb[i] !== undefined && nb[i] !== G.ASH);
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
        const X = px + x, Y = py + y; let dm = 99; for (const i of dry) dm = Math.min(dm, [y, 15 - x, 15 - y, x][i]);
        const T = 1.5 + vnoise(X / 3.2, Y / 3.2, 300) * 6;
        if (dm < T) { g.fillStyle = rockPx(X, Y); g.fillRect(X, Y, 1, 1); continue; }
        if (dm < T + 1) { g.fillStyle = '#5a6678'; g.fillRect(X, Y, 1, 1); continue; }
        const m = vnoise(X / 7, Y / 3, 301) * .75 + h2(X, Y, 302) * .25;
        g.fillStyle = m < .35 ? c[0] : m < .6 ? c[1] : m < .8 ? c[2] : c[3]; g.fillRect(X, Y, 1, 1);
      }
      if (h2(tx, ty, 303) < .45) { const x = px + 4 + (h2(tx, ty, 304) * 6 | 0), y = py + 5 + (h2(tx, ty, 305) * 6 | 0); R(g, '#3a5068', x, y, 4, 1); R(g, '#22344a', x + 1, y + 1, 3, 1); }
      return;
    }
    // 岩地：大小不一的濕石板，縫裡黑；水亮的斑點；越深越多暗紅的斑
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { g.fillStyle = rockPx(px + x, py + y); g.fillRect(px + x, py + y, 1, 1); }
    if (h2(tx, ty, 310) < .3) { const x = px + 2 + (h2(tx, ty, 311) * 10 | 0), y = py + 2 + (h2(tx, ty, 312) * 10 | 0); R(g, '#3a4250', x, y, 2, 1); R(g, '#2e3440', x - 1, y + 1, 3, 1); }   // 一灘水亮
    if (h2(tx, ty, 313) < .06 * deep) { const x = px + 3 + (h2(tx, ty, 314) * 8 | 0), y = py + 3 + (h2(tx, ty, 315) * 8 | 0); R(g, '#3a1418', x, y, 3, 2); R(g, '#4a1a1e', x + 1, y, 1, 1); }   // 乾掉的血
  };
  const DW0 = drawDunWall;
  drawDunWall = function (g, sx, sy, tx, ty, k) {
    if (!inJk()) return DW0(g, sx, sy, tx, ty, k);
    const floor = (kk) => kk >= 0 && kk < MW * MH && OB[kk] !== O.DWALL && GR[kk] !== G.DROCK;
    let near = false; for (const dd of [-MW - 1, -MW, -MW + 1, -1, 1, MW - 1, MW, MW + 1]) if (floor(k + dd)) { near = true; break; }
    if (!near) return;
    const p = ABC.wall, south = ty < MH - 1 && !floor(k + MW), deep = jkDepth();
    const top = (h) => { R(g, p.top, sx, sy - 8, 16, h); if (floor(k - MW)) R(g, p.top2, sx, sy - 8, 16, 2); if (floor(k - 1)) R(g, p.top2, sx, sy - 8, 2, h); if (floor(k + 1)) R(g, '#060608', sx + 14, sy - 8, 2, h); };
    if (south) { top(24); return; }
    top(8);
    // 岩面：直的紋路、凹凸的深淺，不是磚
    for (let x = 0; x < 16; x++) {
      const v = vnoise((tx * 16 + x) / 3, ty, 316), col = v < .35 ? p.dark : v < .7 ? p.face2 : p.face;
      R(g, col, sx + x, sy, 1, 16);
      if (h2(tx * 16 + x, ty, 317) > .86) R(g, '#3a3a46', sx + x, sy + 2 + (h2(x, ty, 318) * 8 | 0), 1, 3);   // 水亮的稜
    }
    R(g, 'rgba(0,0,0,.45)', sx, sy, 16, 3);
    // 鐘乳：從岩頂垂下的幾根尖，滴著水
    for (let i = 0; i < 3; i++) {
      if (h2(tx, ty * 3 + i, 319) > .55) continue;
      const x = sx + 1 + i * 5 + (h2(tx, ty, 320 + i) * 3 | 0), L = 4 + (h2(tx, ty, 323 + i) * 7 | 0);
      for (let j = 0; j < L; j++) { const w = Math.max(1, Math.round(3 * (1 - j / L))); R(g, p.tip2, x, sy + 2 + j, w, 1); if (w > 1) R(g, p.tip, x, sy + 2 + j, 1, 1); }
      if (((NOW / 700 + tx + i) | 0) % 5 === 0) R(g, '#6a7a8a', x, sy + 3 + L, 1, 1);
    }
    if (deep >= 2 && h2(tx, ty, 326) > .75) R(g, deep >= 3 ? '#5a1418' : '#3a1418', sx + 3 + (h2(tx, ty, 327) * 9 | 0), sy + 6, 1, 9);   // 往下流的血痕
    R(g, 'rgba(0,0,0,.5)', sx, sy + 15, 16, 1);
  };
}

/* ---------- 物件 ---------- */
function buildAbyssSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(10,8,14,.3)', x + 1, y, w - 2, 1); R(g, 'rgba(10,8,14,.36)', x, y + 1, w, 1); };
  const ROCK = ['#0c0c10', '#16161c', '#202027', '#2c2c35', '#3c3c48'];
  // 黑崖：v0 崖頂的邊（帶草與水漬）、v1／v2 崖面、v3 裂口往下的那一段、v4 左端、v5 右端
  defObj(O.JK_CLIFF, 16, 16, 6, 1, (g, v) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const n = vnoise(x / 3 + v * 5, y / 5, 330) * .7 + h2(x, y, 331 + v) * .3;
      let c = n < .3 ? ROCK[0] : n < .55 ? ROCK[1] : n < .8 ? ROCK[2] : ROCK[3];
      if (v === 0 && y < 3) c = y === 0 ? '#3a3a2a' : ROCK[3];
      if ((v === 4 && x < 4 - (y >> 2)) || (v === 5 && x > 11 + (y >> 2))) continue;   // 兩端收成斜的
      g.fillStyle = c; g.fillRect(x, y, 1, 1);
    }
    if (v === 0) { for (const x of [2, 7, 12]) { R(g, '#4a4e30', x, 0, 1, 2); R(g, '#5a5e38', x + 1, 0, 1, 1); } R(g, 'rgba(120,20,30,.35)', 9, 3, 1, 6); }
    if (v === 1 || v === 2) { R(g, ROCK[4], 3 + v * 3, 2, 1, 10); R(g, '#1c2834', 10 - v, 9, 1, 5); }   // 一道稜、一道水痕
    if (v === 3) { for (let y = 0; y < 16; y++) { const w = 6 - (y >> 2); R(g, '#030304', 8 - w / 2 | 0, y, w, 1); } R(g, 'rgba(160,30,30,.25)', 6, 0, 4, 5); }
  });
  // 裂口：崖頂裂開一道往下的縫，縫裡有一級級往下的石階，底下透出一點暗紅
  defObj(O.JK_MOUTH, 16, 20, 1, 2, (g, v, f) => {
    for (let y = 4; y < 20; y++) for (let x = 0; x < 16; x++) { const n = vnoise(x / 3, y / 5, 332); g.fillStyle = n < .4 ? ROCK[1] : n < .75 ? ROCK[2] : ROCK[3]; g.fillRect(x, y, 1, 1); }
    for (let y = 4; y < 20; y++) { const w = Math.round(3 + (y - 4) * .45); R(g, '#040405', 8 - w, y, w * 2, 1); R(g, ROCK[4], 8 - w - 1, y, 1, 1); }
    for (let i = 0; i < 4; i++) { const y = 7 + i * 3, w = 3 + i; R(g, '#2a2a33', 8 - w, y, w * 2, 1); R(g, '#3c3c48', 8 - w, y, w * 2 - 2, 1); }   // 石階
    R(g, f ? 'rgba(200,40,40,.45)' : 'rgba(170,30,30,.35)', 5, 16, 6, 3);
    R(g, '#3a3a2a', 0, 4, 3, 1); R(g, '#3a3a2a', 13, 4, 3, 1);
  });
  // 供桌：新削的木頭，榫頭還白；桌上一只香爐、兩碗供品、幾枚銅錢；v1 插著一炷點著的香
  defObj(O.JK_TABLE, 16, 20, 2, 2, (g, v, f) => {
    shadow(g, 1, 18, 14);
    R(g, OUT, 1, 9, 14, 4); R(g, '#c8a06a', 2, 10, 12, 1); R(g, '#a8844e', 2, 11, 12, 1);
    for (const x of [2, 12]) { R(g, OUT, x - 1, 12, 3, 7); R(g, '#9a7444', x, 12, 1, 6); }
    R(g, '#e8d8b0', 3, 9, 1, 1); R(g, '#e8d8b0', 12, 9, 1, 1);   // 白的榫頭
    R(g, OUT, 6, 5, 5, 5); R(g, '#6a6a72', 7, 6, 3, 3); R(g, '#8a8a92', 7, 6, 3, 1);   // 香爐
    R(g, OUT, 2, 6, 4, 4); R(g, '#d8d0bc', 3, 7, 2, 2); R(g, '#6a1a1a', 3, 7, 2, 1);   // 一碗帶血的供品
    R(g, OUT, 11, 7, 4, 3); R(g, '#d8d0bc', 12, 8, 2, 1); R(g, '#c8a040', 12, 7, 2, 1);
    R(g, '#d8b04a', 5, 10, 1, 1); R(g, '#d8b04a', 10, 10, 1, 1);
    if (v) { R(g, '#a87a4a', 8, 1, 1, 5); R(g, f ? '#ff8a4a' : '#e85a2a', 8, 0, 1, 1); R(g, 'rgba(220,220,230,.5)', 8 + f, f ? 0 : 1, 1, 1); }
  });
  // 炭盆：三腳鐵盆、滿滿的炭燒得通紅
  defObj(O.JK_BRAZIER, 16, 20, 1, 2, (g, v, f) => {
    shadow(g, 2, 18, 12);
    R(g, '#18161c', 3, 13, 1, 6); R(g, '#18161c', 12, 13, 1, 6); R(g, '#18161c', 8, 14, 1, 5);
    R(g, OUT, 1, 9, 14, 5); R(g, '#3a3640', 2, 10, 12, 3); R(g, '#545060', 2, 10, 12, 1);
    R(g, '#2a0c08', 3, 8, 10, 2);
    for (let x = 3; x < 13; x++) R(g, (x + f) % 3 ? '#e8402a' : '#ff9a3a', x, 8 + ((x * 7 + f) % 2), 1, 1);
    flame(g, 4, 8, f, false); flame(g, 9, 8, 1 - f, false);
    R(g, f ? '#ffd070' : '#ff8a4a', 6 + f * 3, 2, 1, 1);   // 飛起來的火星
  });
  // 裂幡：竹竿挑著暗紅的長幡，從中間撕成兩條，隨風擺
  defObj(O.JK_BANNER, 16, 34, 1, 2, (g, v, f) => {
    shadow(g, 4, 32, 8);
    R(g, OUT, 4, 1, 3, 32); R(g, '#7a7a4a', 5, 2, 1, 30); R(g, OUT, 4, 3, 11, 2); R(g, '#7a7a4a', 5, 4, 9, 1);
    for (let y = 5; y < 26; y++) {
      const sw = Math.round(Math.sin((y - 5) / 6 + f * 1.4) * (y - 5) / 10);
      if (y < 15) { R(g, OUT, 7 + sw, y, 8, 1); R(g, y % 4 ? '#7a1a22' : '#5a1218', 8 + sw, y, 6, 1); }
      else { R(g, '#7a1a22', 8 + sw - 1, y, 2, 1); if (y < 24) R(g, '#6a1620', 12 + sw + 1, y, 2, 1); }   // 撕開的兩條
    }
    R(g, '#d8b04a', 9, 7, 3, 1); R(g, '#d8b04a', 10, 8, 1, 3); R(g, '#d8b04a', 9, 10, 2, 1);   // 半個字
  });
  // 跪著的信徒：灰褐的粗布，雙手合在胸前，頭一低一抬；三種布色
  const CL = [['#5a5048', '#463e38'], ['#4a4a52', '#38383f'], ['#5a4a3a', '#463a2e']];
  defObj(O.JK_KNEEL, 16, 16, 3, 2, (g, v, f) => {
    const [c, C] = CL[v], b = f;   // b：拜下去
    R(g, 'rgba(10,8,14,.3)', 2, 14, 12, 2);
    R(g, OUT, 2, 9, 12, 6); R(g, c, 3, 10, 10, 4); R(g, C, 3, 13, 10, 1);   // 跪坐的下襬
    R(g, OUT, 4, 4 + b * 2, 8, 7); R(g, c, 5, 5 + b * 2, 6, 5); R(g, C, 9, 5 + b * 2, 2, 5);
    R(g, OUT, 5, 1 + b * 3, 6, 5); R(g, '#c89a7a', 6, 2 + b * 3, 4, 3); R(g, '#2a2228', 6, 1 + b * 3, 4, 1);
    if (!b) { R(g, OUT, 7, 3, 1, 1); R(g, OUT, 9, 3, 1, 1); } else R(g, '#2a2228', 6, 4, 4, 1);   // 拜下去只看得到頭頂
    R(g, '#c89a7a', 7, 7 + b * 2, 2, 2);   // 合起的手
  });
  // 樓梯：濕黑的石階；出口那一座頂上有一點天光
  const steps = (g, down, sky) => {
    R(g, '#050506', 1, 1, 14, 15);
    for (let i = 0; i < 5; i++) { const y = down ? 3 + i * 2 : 13 - i * 2, w = down ? 12 - i * 2 : 12, x = down ? 2 + i : 2, c = shade('#3a3a46', down ? 1 - i * .16 : .55 + i * .12); R(g, c, x, y, w, 2); R(g, shade(c, 1.3), x, y, w, 1); }
    if (sky) { R(g, 'rgba(200,210,220,.45)', 3, 2, 10, 2); R(g, 'rgba(200,210,220,.2)', 3, 4, 10, 3); }
    if (down) R(g, 'rgba(150,20,30,.3)', 6, 12, 4, 3);
  };
  defObj(O.JK_OUT, 16, 16, 1, 1, (g) => steps(g, false, true));
  defObj(O.JK_UP, 16, 16, 1, 1, (g) => steps(g, false, false));
  defObj(O.JK_DN, 16, 16, 1, 1, (g) => steps(g, true, false));
  // 石筍：從地上長出的灰黑尖柱，頂上一點水光
  defObj(O.JK_MITE, 16, 24, 3, 1, (g, v) => {
    shadow(g, 2, 22, 12);
    const tall = [18, 13, 21][v], cx = [7, 8, 6][v];
    for (let j = 0; j < tall; j++) { const w = Math.max(1, Math.round(6 * (j / tall) + 1)), y = 23 - tall + j; R(g, OUT, cx - (w >> 1) - 1, y, w + 2, 1); R(g, ROCK[3], cx - (w >> 1), y, w, 1); R(g, ROCK[4], cx - (w >> 1), y, 1, 1); R(g, ROCK[1], cx + (w >> 1) - 1, y, 1, 1); }
    R(g, '#8aa0b4', cx, 23 - tall, 1, 1);
    if (v !== 1) { const s = 5; for (let j = 0; j < s; j++) { const w = Math.max(1, j); R(g, OUT, 12 - (w >> 1) - 1, 18 + j, w + 2, 1); R(g, ROCK[2], 12 - (w >> 1), 18 + j, w, 1); } }
  });
  // 吊籠與鐵鍊：v0 鍊上吊著鏽籠（籠裡一副小骨頭），v1 只有幾條垂下的鍊子與鉤子
  defObj(O.JK_CAGE, 16, 34, 2, 2, (g, v, f) => {
    const sw = f ? 1 : 0;
    if (!v) {
      for (let y = 0; y < 14; y++) R(g, y % 2 ? '#5a5a66' : '#3a3a44', 8 + (y > 8 ? sw : 0), y, 1, 1);
      const x0 = 3 + sw, y0 = 14; R(g, OUT, x0, y0, 11, 13); R(g, 'rgba(10,10,14,.6)', x0 + 1, y0 + 1, 9, 11);
      for (let x = x0 + 1; x < x0 + 10; x += 2) R(g, '#7a4a30', x, y0 + 1, 1, 11);
      R(g, '#8a5a3a', x0, y0, 11, 1); R(g, '#6a3a24', x0, y0 + 12, 11, 1);
      R(g, '#d8d0bc', x0 + 3, y0 + 8, 4, 2); R(g, '#d8d0bc', x0 + 4, y0 + 6, 2, 2); R(g, OUT, x0 + 4, y0 + 7, 1, 1);   // 小骨頭
      R(g, 'rgba(10,8,14,.3)', 3, 32, 11, 2);   // 地上的影子
    } else {
      for (const [x, L] of [[4, 20], [8, 26], [12, 16]]) { for (let y = 0; y < L; y++) R(g, y % 2 ? '#5a5a66' : '#3a3a44', x + (y > L - 6 ? sw : 0), y, 1, 1); R(g, '#7a7a88', x - 1 + sw, L, 2, 1); R(g, '#7a7a88', x - 1 + sw, L + 1, 1, 2); }
    }
  });
  // 石祭台（寬兩格）：一整塊黑石，台面的凹槽積著暗紅，四角的殘燭，台前一攤乾掉的血
  defObj(O.JK_ALTAR, 32, 26, 1, 2, (g, v, f) => {
    R(g, 'rgba(10,8,14,.35)', 2, 23, 28, 3);
    R(g, OUT, 2, 8, 28, 16); R(g, '#24242c', 3, 9, 26, 14); R(g, '#34343e', 3, 9, 26, 2); R(g, '#1a1a20', 3, 20, 26, 3);
    for (let x = 5; x < 27; x += 5) R(g, '#18181e', x, 13, 1, 7);   // 刻紋
    R(g, '#4a0e14', 6, 10, 20, 1); R(g, '#6a141c', 8, 10, 6, 1); R(g, '#4a0e14', 15, 11, 1, 10);   // 凹槽裡的血
    R(g, '#3a0a10', 10, 23, 12, 2); R(g, '#5a1018', 13, 23, 5, 1);
    for (const x of [4, 26]) { R(g, '#d8cfb4', x, 4, 2, 5); R(g, '#efe6cf', x, 4, 1, 4); R(g, f ? '#ffb060' : '#e8672e', x, 2 + f, 1, 2); R(g, '#fff1b0', x, 3, 1, 1); }
    R(g, '#d8d0bc', 12, 6, 6, 3); R(g, OUT, 13, 7, 1, 1); R(g, OUT, 16, 7, 1, 1);   // 一顆頭骨
  });
  OBJSPR[O.JK_ALTAR].ox = 0;
  // 玄石：黑岩裡夾著發青光的石脈；挖空了只剩碎石
  defObj(O.JK_ORE, 16, 16, 2, 2, (g, v, f) => {
    shadow(g, 1, 13, 14);
    if (v) { for (const [x, y] of [[3, 10], [7, 11], [10, 9]]) { R(g, OUT, x, y, 4, 3); R(g, '#2a2a33', x, y, 3, 2); } return; }
    blob(g, 8, 9, 6.5, 5.5, 333, ['#0e0e12', '#1c1c24', '#2a2a34', '#3a3a48']);
    for (const [x, y, w] of [[4, 7, 4], [8, 10, 4], [6, 12, 3], [9, 5, 2]]) { R(g, '#6a6a9a', x, y, w, 1); R(g, f ? '#c8c8f0' : '#9a9ad0', x, y, 1, 1); }
  });
  // 毒藤：岩縫裡爬出來的暗綠藤，葉背發紫，掛著幾顆小黑果；採過只剩斷莖
  defObj(O.JK_VINE, 16, 18, 2, 1, (g, v) => {
    R(g, 'rgba(10,8,14,.3)', 2, 15, 12, 2);
    if (v) { for (const x of [4, 8, 11]) R(g, '#3a4a24', x, 11, 1, 5); return; }
    for (const [x0, y0, L, d] of [[3, 16, 12, 1], [8, 16, 15, -1], [12, 16, 10, -1]]) for (let j = 0; j < L; j++) { const x = x0 + Math.round(Math.sin(j / 3) * d * 1.5), y = y0 - j; R(g, '#2a3a1a', x, y, 1, 1); if (j % 3 === 1) { R(g, '#4a6a2a', x + 1, y, 2, 1); R(g, '#5a3a6a', x + 1, y + 1, 2, 1); } }
    for (const [x, y] of [[5, 6], [10, 3], [13, 8]]) { R(g, OUT, x - 1, y - 1, 3, 3); R(g, '#2a1a3a', x, y, 1, 1); }
  });
  // 察覺了的陷阱：v0 瘴氣（地縫冒黃綠的煙）、v1 絆索、v2 落石（頂上鬆動的石頭）；四角你用白灰做的記號
  const chalk = (g) => { for (const [x, y] of [[0, 3], [13, 3], [0, 14], [13, 14]]) { R(g, '#d8d0b8', x, y, 3, 1); R(g, '#d8d0b8', x + (x ? 2 : 0), y + (y > 8 ? -2 : 0), 1, 3); } };
  defObj(O.JK_TRAP, 16, 16, 3, 2, (g, v, f) => {
    chalk(g);
    if (v === 0) { R(g, '#050506', 3, 10, 10, 2); R(g, '#0e0e12', 4, 9, 8, 1); for (const [x, y] of [[5, 6], [8, 4], [10, 7], [6, 2]]) R(g, `rgba(150,170,60,${f ? .55 : .35})`, x + f, y - f, 3, 2); return; }
    if (v === 1) { for (let x = 1; x < 15; x++) R(g, '#b8a878', x, 9, 1, 1); R(g, '#3a3a44', 1, 8, 1, 3); R(g, '#3a3a44', 14, 8, 1, 3); R(g, '#5a5a66', 8, 2, 1, 7); R(g, '#7a7a88', 7, 1, 3, 2); return; }
    R(g, 'rgba(10,8,14,.3)', 3, 12, 10, 2);
    for (const [x, y, w] of [[4, 8, 4], [8, 7, 4], [6, 5, 4], [3, 10, 3], [9, 10, 4]]) { R(g, OUT, x - 1, y - 1, w + 2, 4); R(g, ROCK[3], x, y, w, 2); R(g, ROCK[4], x, y, w - 1, 1); }
    R(g, '#8a8a96', 7, 1, 2, 3);
  });
  // 壁上刻痕：一塊立起的黑岩，刻滿了人形與水紋；v1 看過了，刻痕描過白灰
  defObj(O.EV_MARKS, 16, 26, 2, 1, (g, v) => {
    shadow(g, 1, 24, 14);
    R(g, OUT, 2, 2, 12, 23); R(g, ROCK[2], 3, 3, 10, 21); R(g, ROCK[3], 3, 3, 2, 21); R(g, ROCK[1], 12, 3, 1, 21);
    const ln = v ? '#b8b0a0' : '#0c0c10';
    for (let y = 5; y < 22; y += 4) { R(g, ln, 5, y, 1, 3); R(g, ln, 7, y + 1, 3, 1); R(g, ln, 8, y, 1, 3); R(g, ln, 11, y + 1, 1, 2); }   // 小人形
    for (let x = 4; x < 12; x++) R(g, ln, x, 21 + (x % 2), 1, 1);   // 水紋
    R(g, '#6a141c', 10, 9, 1, 3);
  });
  // 供桌（事件）：一張舊石供桌，擺著發黑的供品與銅錢；v1 插著一炷香、v2 供品被拿走了
  defObj(O.EV_ALTAR, 16, 18, 3, 2, (g, v, f) => {
    shadow(g, 1, 16, 14);
    R(g, OUT, 1, 7, 14, 10); R(g, ROCK[3], 2, 8, 12, 8); R(g, ROCK[4], 2, 8, 12, 1); R(g, ROCK[1], 2, 14, 12, 2);
    if (v !== 2) { R(g, OUT, 3, 4, 4, 4); R(g, '#3a2a20', 4, 5, 2, 2); R(g, OUT, 9, 5, 5, 3); R(g, '#4a3428', 10, 6, 3, 1); R(g, '#c8a040', 7, 7, 1, 1); R(g, '#c8a040', 9, 7, 1, 1); }
    else { R(g, '#1a1a20', 4, 7, 9, 1); }
    if (v === 1) { R(g, '#a87a4a', 7, 1, 1, 6); R(g, f ? '#ff8a4a' : '#e85a2a', 7, 0, 1, 1); R(g, 'rgba(220,220,230,.45)', 7 + (f ? 1 : -1), 0, 1, 1); }
  });
  // 回聲井：地上一口圓井，井口的石圈缺了一角，底下黑得看不見；v1 循過聲了，井邊插著你的記號
  defObj(O.EV_ECHO, 16, 16, 2, 1, (g, v) => {
    shadow(g, 1, 13, 14);
    for (let y = 2; y < 15; y++) for (let x = 1; x < 15; x++) { const d = Math.hypot((x + .5 - 8) / 7, (y + .5 - 8.5) / 6); if (d > 1) continue; g.fillStyle = d > .78 ? (h2(x, y, 334) > .5 ? ROCK[3] : ROCK[2]) : d > .7 ? OUT : '#020203'; g.fillRect(x, y, 1, 1); }
    R(g, ROCK[4], 4, 3, 8, 1); R(g, '#050506', 12, 6, 2, 3);   // 缺角
    if (v) { R(g, '#a87a4a', 13, 3, 1, 8); R(g, '#d8d0b8', 13, 3, 2, 1); }
  });
  // 斷橋：一道黑縫橫在地上，兩頭各剩半截石橋；v1 過過了，橋頭搭了一根你踩穩的木
  defObj(O.EV_BRIDGE, 16, 16, 2, 1, (g, v) => {
    R(g, '#020203', 0, 5, 16, 7); R(g, OUT, 0, 4, 16, 1); R(g, OUT, 0, 12, 16, 1);
    for (let x = 0; x < 16; x += 3) R(g, '#0a0a0e', x, 7 + (x % 2), 1, 3);
    R(g, ROCK[3], 4, 1, 8, 5); R(g, ROCK[4], 4, 1, 8, 1); R(g, ROCK[1], 5, 5, 6, 1);   // 這頭的半截
    R(g, ROCK[3], 4, 11, 8, 4); R(g, ROCK[4], 4, 11, 8, 1);   // 對面的半截
    if (v) { R(g, '#6a4a2e', 7, 5, 2, 7); R(g, '#8a6a42', 7, 5, 1, 7); }
  });
  // 岩壁滲水：一截濕黑的岩柱，水順著稜流下，底下一小灘；v1 喝過了
  defObj(O.JK_SEEP, 16, 18, 2, 3, (g, v, f) => {
    R(g, OUT, 4, 0, 8, 11); R(g, ROCK[2], 5, 0, 6, 10); R(g, ROCK[3], 5, 0, 2, 10);
    R(g, '#2a4048', 8, 1, 2, 9); R(g, '#4a6a78', 8, 1, 1, 8);
    R(g, 'rgba(40,70,80,.8)', 3, 13, 10, 3); R(g, 'rgba(90,130,150,.7)', 4, 13, 5, 1);
    if (!v) R(g, '#9ac8d8', 8, 10 + f, 1, 1);
  });
}
{ const BR0 = buildRoadSprites; buildRoadSprites = function () { BR0(); buildAbyssSprites(); }; }
