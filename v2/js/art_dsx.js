'use strict';
/* V2-UD 東山的地城、節慶、活動、動態事件的畫（物件 6300–6399、地 345–359；前綴 dsx_）。
 * 十二神道：青石的神道（包 dunGround、drawDunWall：只在 dsxsd 開頭的圖換成青石、褪色壁畫帶），守關的神像（十二尊，頭各不同）、供台、壁畫、碑、殘碑、石門。
 * 水府：濕岩（包 drawDunWall）、地（自己的 G：濕石地、水道、高台；水道高水位時由 dsx_dun.js 的 fx 畫水面），水閘的木輪、出洞石階、石筍。
 * 節與事：紅燈籠、籤筒、內龕、萬神大會的燈與燈架、曬經的書與書車、鬥茶桌、沙包、待收的稻、神像的腳印、走失的神像、路邊小龕、小船。
 * 敵人（16×16）：香灰人、山魈、下座的守關神、無名神、水蛭群、洞螺、大鯢。物品圖示（ICON_FIX 用畫的）。 */
Object.assign(G, { DSX_SFR: 347, DSX_SFC: 348, DSX_SFH: 349 });
Object.assign(GC, { [G.DSX_SFR]: '#4a5450', [G.DSX_SFC]: '#5a5240', [G.DSX_SFH]: '#6a7268' });
Object.assign(O, { DSX_SDGATE: 6300, DSX_SDDOOR: 6302, DSX_GOD: 6303, DSX_OFFER: 6304, DSX_MURAL: 6305, DSX_SDSTELE: 6306, DSX_FRAG: 6307,
  DSX_SFMOUTH: 6308, DSX_SFGATE: 6310, DSX_SFUP: 6311, DSX_SFROCKS: 6312,
  DSX_LANT: 6313, DSX_LOTS: 6314, DSX_NICHE: 6315, DSX_LAMP: 6316, DSX_LAMPRACK: 6317, DSX_BOOKS: 6318, DSX_BOOKCART: 6319, DSX_TEATABLE: 6320,
  DSX_SANDBAG: 6321, DSX_RICE: 6322, DSX_PRINT: 6323, DSX_LOSTIDOL: 6324, DSX_KAN: 6325, DSX_BOAT: 6326, DSX_CLAM: 6327 });
(function () {
  const d = (id, n, b, l, t, mini) => { ODEF[id] = { n, b: !!b, s: false, l: l || 0, t: t || '' }; if (mini) ODEF[id].mini = mini; };
  d(O.DSX_SDGATE, '供桌旁的石板', 0, 0, '', '#3a4a58');
  d(O.DSX_SDDOOR, '石門', 1, 0, '', '#5a6a7a'); d(O.DSX_GOD, '守關的神像', 1, 0, '', '#8a9aa8'); d(O.DSX_OFFER, '供台', 1, 0, '', '#a8884a');
  d(O.DSX_MURAL, '壁畫', 1, 0, '', '#7a6a5a'); d(O.DSX_SDSTELE, '神碑', 1, 0, '', '#8a9098'); d(O.DSX_FRAG, '殘碑', 1, 0, '', '#c8c0a8');
  d(O.DSX_SFMOUTH, '水府洞口', 0, 0, '', '#1e2a30'); d(O.DSX_SFGATE, '水閘', 1, 0, '', '#8a6a44'); d(O.DSX_SFUP, '出洞的石階', 0, 0, '', '#e8c45a');
  d(O.DSX_SFROCKS, '石筍', 1, 0, '洞頂滴下來的水在地上結成一根石筍，濕得發亮。', '#6a7470');
  d(O.DSX_LANT, '紅燈籠', 1, 2.8, '竹竿上掛一盞紅紙燈籠，寫著這個月神的地支。', '#d84a3a'); d(O.DSX_LOTS, '籤筒', 1, 0, '', '#c8a050');
  d(O.DSX_NICHE, '內龕', 1, 0, '', '#8a3a2e'); d(O.DSX_LAMP, '長明燈', 1, 2.4, '竹架上排著一盞盞油燈，燈罩是米白的紙。', '#f0c060'); d(O.DSX_LAMPRACK, '點燈的燈架', 1, 2.6, '', '#f0c060');
  d(O.DSX_BOOKS, '攤開的書', 0, 0, '', '#d8ccaa'); d(O.DSX_BOOKCART, '書車', 1, 0, '', '#8a6a44'); d(O.DSX_TEATABLE, '鬥茶桌', 1, 0, '', '#7a5a3a');
  d(O.DSX_SANDBAG, '沙包', 1, 0, '', '#a8946a'); d(O.DSX_RICE, '泡水的稻', 1, 0, '', '#c8b050'); d(O.DSX_PRINT, '腳印', 0, 0, '');
  d(O.DSX_LOSTIDOL, '走失的神像', 1, 0, '', '#c8b088'); d(O.DSX_KAN, '路邊小龕', 1, 0, '', '#8a7a6a'); d(O.DSX_BOAT, '小船', 1, 0, '', '#6a4a30');
  d(O.DSX_CLAM, '蚌床', 1, 0, '', '#c8c8d8');
})();

/* ---------- 十二神道：青石地、青石牆、褪色的壁畫帶 ---------- */
const DSXC = { sd: { floor: ['#40505a', '#485862', '#50606a', '#38464e', '#5a6a72'], path: ['#343c42', '#3c444a', '#2e353a', '#465058'], mort: '#262e34',
  wall: { top: '#10161c', top2: '#22303a', face: '#4e6474', face2: '#44586a', mort: '#1e2830', band: ['#8a4a3a', '#b89a5a', '#3a6a6a', '#6a5a8a'] } },
  sf: { floor: ['#3e4844', '#46504c', '#4e5854', '#363e3a', '#5a6660'], path: ['#383a32', '#40423a', '#30322c', '#4a4a3e'], mort: '#22282a',
    wall: { top: '#0c1214', top2: '#1c2a2e', face: '#3e5054', face2: '#34464a', mort: '#1a2224' } } };
const dsxIn = (p) => typeof CUR_MAP === 'string' && CUR_MAP.startsWith(p);
{
  const DG0 = dunGround;
  dunGround = function (g, t, px, py, tx, ty, nb) {
    const sd = dsxIn('dsxsd'), sf = dsxIn('dsxsf'); if ((!sd && !sf) || t === G.DROCK) return DG0(g, t, px, py, tx, ty, nb);
    const C = sd ? DSXC.sd : DSXC.sf;
    if (t === G.ASH) {   // 道：神道是磨圓的青石，水府是濕泥
      const c = C.path;
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const m = vnoise((px + x) / 6, (py + y) / 6, 6301) * .7 + h2(px + x, py + y, 6302) * .3; g.fillStyle = m < .38 ? c[2] : m < .64 ? c[0] : m < .82 ? c[1] : c[3]; g.fillRect(px + x, py + y, 1, 1); }
      if (sd && h2(tx, ty, 6303) < .2) R(g, '#8a7a5a', px + 4 + (h2(tx, ty, 6304) * 8 | 0), py + 6, 2, 1);   // 香灰
      if (sf && h2(tx, ty, 6305) < .3) R(g, 'rgba(160,200,210,.35)', px + 2 + (h2(tx, ty, 6306) * 10 | 0), py + 3 + (h2(tx, ty, 6307) * 10 | 0), 3, 1);   // 水窪的反光
      return;
    }
    // 房：神道是方青石板（中間刻一圈雲紋）；水府是濕滑的大塊岩板
    const c = C.floor; R(g, C.mort, px, py, 16, 16);
    for (let r = 0; r < 2; r++) for (let q = 0; q < 2; q++) {
      const v = h2(tx * 2 + q, ty * 2 + r, 6308), col = v < .3 ? c[0] : v < .7 ? c[1] : v < .9 ? c[2] : c[4], x = px + q * 8, y = py + r * 8;
      R(g, col, x, y, 7, 7); R(g, shade(col, 1.12), x, y, 7, 1); R(g, shade(col, .84), x, y + 6, 7, 1);
      if (sd && v > .82) { R(g, shade(col, .8), x + 2, y + 2, 3, 1); R(g, shade(col, .8), x + 2, y + 4, 3, 1); R(g, shade(col, .8), x + 2, y + 3, 1, 1); }
    }
    if (sf) for (let i = 0; i < 2; i++) if (h2(tx, ty, 6310 + i) < .4) R(g, 'rgba(180,220,230,.22)', px + 1 + (h2(tx, ty, 6312 + i) * 12 | 0), py + 2 + (h2(tx, ty, 6314 + i) * 12 | 0), 3, 1);
  };
  const DW0 = drawDunWall;
  drawDunWall = function (g, sx, sy, tx, ty, k) {
    const sd = dsxIn('dsxsd'), sf = dsxIn('dsxsf'); if (!sd && !sf) return DW0(g, sx, sy, tx, ty, k);
    const floor = (kk) => kk >= 0 && kk < MW * MH && OB[kk] !== O.DWALL && GR[kk] !== G.DROCK;
    let near = false; for (const dd of [-MW - 1, -MW, -MW + 1, -1, 1, MW - 1, MW, MW + 1]) if (floor(k + dd)) { near = true; break; }
    if (!near) return;
    const p = (sd ? DSXC.sd : DSXC.sf).wall, south = ty < MH - 1 && !floor(k + MW);
    const top = (h) => { R(g, p.top, sx, sy - 8, 16, h); if (floor(k - MW)) R(g, p.top2, sx, sy - 8, 16, 2); if (floor(k - 1)) R(g, p.top2, sx, sy - 8, 2, h); if (floor(k + 1)) R(g, '#0a0e12', sx + 14, sy - 8, 2, h); };
    if (south) { top(24); return; }
    top(8); R(g, p.mort, sx, sy, 16, 16);
    if (sd) {   // 青石條砌的牆，腰上一條褪色的壁畫帶（每段顏色不同、剝落一塊塊）
      for (let r = 0; r < 4; r++) { const v = h2(tx, ty * 4 + r, 6320); R(g, v < .5 ? p.face : p.face2, sx, sy + r * 4, 16, 3); R(g, shade(p.face, 1.15), sx, sy + r * 4, 16, 1); }
      const bc = p.band[(h2(tx >> 2, ty, 6321) * 4) | 0];
      R(g, shade(bc, .8), sx, sy + 5, 16, 5);
      for (let i = 0; i < 16; i++) if (h2(tx * 16 + i, ty, 6322) < .55) R(g, bc, sx + i, sy + 6, 1, 3);
      if (h2(tx, ty, 6323) < .4) { R(g, '#d8c8a0', sx + 5, sy + 6, 2, 2); R(g, '#d8c8a0', sx + 10, sy + 7, 1, 2); }   // 畫裡的人形
      for (let i = 0; i < 3; i++) if (h2(tx, ty, 6324 + i) < .3) R(g, p.face2, sx + (h2(tx, ty, 6327 + i) * 14 | 0), sy + 5 + (i % 2) * 3, 2, 2);   // 剝落
    } else {   // 水府：不規則的濕岩，一道道滲水的亮痕、青苔
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const m = vnoise((sx + camx + x) / 5, (sy + camy + y) / 5, 6330); g.fillStyle = m < .45 ? p.face2 : p.face; g.fillRect(sx + x, sy + y, 1, 1); }
      if (h2(tx, ty, 6331) > .5) R(g, 'rgba(190,225,235,.45)', sx + 3 + (h2(tx, ty, 6332) * 10 | 0), sy + 1, 1, 13);
      if (h2(tx, ty, 6333) > .6) R(g, '#4a7a4a', sx + 1 + (h2(tx, ty, 6334) * 12 | 0), sy + 12, 3, 2);
    }
    R(g, 'rgba(8,12,16,.55)', sx, sy, 16, 3);
  };
}
// 水府的地（M.ground 整張畫；G.DROCK／ASH／KBRICK 交給 dunGround）：水道是泥底、兩邊有水漬線；高台是一塊塊抬高的岩、前緣有影子
function dsxSfGround(g) {
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) {
    const t = GR[K(tx, ty)], px = tx * 16, py = ty * 16; if (t !== G.DSX_SFR && t !== G.DSX_SFC && t !== G.DSX_SFH) continue;
    if (t === G.DSX_SFC) {
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const m = vnoise((px + x) / 4, (py + y) / 4, 6340); g.fillStyle = m < .4 ? '#4a4434' : m < .7 ? '#5a5240' : '#665c48'; g.fillRect(px + x, py + y, 1, 1); }
      for (const [dx, dy, x, y, w, h] of [[0, -1, 0, 0, 16, 2], [0, 1, 0, 14, 16, 2], [-1, 0, 0, 0, 2, 16], [1, 0, 14, 0, 2, 16]]) if (GR[K(clamp(tx + dx, 0, MW - 1), clamp(ty + dy, 0, MH - 1))] !== G.DSX_SFC) R(g, '#7a7a6a', px + x, py + y, w, h);   // 水漬線
      if (h2(tx, ty, 6341) < .3) R(g, '#8a8270', px + 3 + (h2(tx, ty, 6342) * 9 | 0), py + 5 + (h2(tx, ty, 6343) * 8 | 0), 2, 1);   // 螺殼
      continue;
    }
    const hi = t === G.DSX_SFH, c = hi ? ['#5e6860', '#6a7468', '#767e72', '#545c56'] : DSXC.sf.floor;
    R(g, DSXC.sf.mort, px, py, 16, 16);
    for (let r = 0; r < 2; r++) for (let q = 0; q < 2; q++) { const v = h2(tx * 2 + q, ty * 2 + r, 6344), col = c[(v * 4) | 0], x = px + q * 8, y = py + r * 8; R(g, col, x, y, 7, 7); R(g, shade(col, 1.15), x, y, 7, 1); }
    if (hi) { if (GR[K(tx, Math.min(MH - 1, ty + 1))] !== G.DSX_SFH) { R(g, '#20282a', px, py + 13, 16, 3); R(g, '#3a4440', px, py + 12, 16, 1); } R(g, 'rgba(230,240,230,.12)', px, py, 16, 2); }
  }
}

/* ---------- 物件 ---------- */
// 十二位神的頭：[臉色, 冠色, 頭型]（0 虎耳、1 長兔耳、2 龍角、3 蛇冠、4 馬鬃、5 羊角、6 猴、7 雞冠、8 狗耳、9 豬鼻、10 鼠耳、11 牛角）
const DSX_GODLOOK = [['#d8a040', '#2a2a3a', 0], ['#e8e0d0', '#6a4a8a', 1], ['#5aa888', '#b8862a', 2], ['#8ab860', '#2a5a3a', 3], ['#a86a3a', '#3a2a22', 4], ['#e8e4d8', '#8a6a3a', 5],
  ['#c89a6a', '#a84a2a', 6], ['#e8d8b8', '#c83a2a', 7], ['#b8946a', '#4a3a2a', 8], ['#d8a8a0', '#3a3a3a', 9], ['#a8a0a0', '#2a2a2a', 10], ['#6a5a4a', '#c8b890', 11]];
function dsxGodHead(g, i, x, y, stone) {
  const [face, crown, k] = DSX_GODLOOK[i], F = stone ? '#8a9098' : face, C = stone ? '#6a7078' : crown, D = shade(F, .75);
  R(g, OUT, x, y + 2, 10, 9); R(g, F, x + 1, y + 3, 8, 7); R(g, shade(F, 1.15), x + 1, y + 3, 3, 4);
  R(g, OUT, x + 2, y + 5, 2, 2); R(g, OUT, x + 6, y + 5, 2, 2); R(g, stone ? '#4a5058' : '#f0e8c0', x + 2, y + 5, 1, 1); R(g, stone ? '#4a5058' : '#f0e8c0', x + 6, y + 5, 1, 1);
  R(g, D, x + 3, y + 8, 4, 1);
  const ear = (ex, ey, w, h, c) => { R(g, OUT, ex - 1, ey - 1, w + 2, h + 2); R(g, c, ex, ey, w, h); };
  if (k === 0) { ear(x, y, 2, 2, F); ear(x + 8, y, 2, 2, F); R(g, C, x + 3, y + 3, 1, 3); R(g, C, x + 6, y + 3, 1, 3); }   // 虎：圓耳、額上紋
  if (k === 1) { ear(x + 2, y - 5, 2, 7, F); ear(x + 6, y - 5, 2, 7, F); R(g, '#e8a0a0', x + 2, y - 4, 1, 5); }
  if (k === 2) { R(g, OUT, x + 1, y - 4, 2, 6); R(g, C, x + 1, y - 3, 1, 5); R(g, OUT, x + 7, y - 4, 2, 6); R(g, C, x + 8, y - 3, 1, 5); R(g, C, x, y - 2, 2, 1); R(g, C, x + 8, y - 2, 2, 1); R(g, '#e8d8a0', x + 4, y + 9, 2, 2); }
  if (k === 3) { ear(x + 2, y - 2, 6, 3, C); R(g, '#e8c050', x + 4, y - 1, 2, 1); }   // 蛇：盤起的冠
  if (k === 4) { R(g, OUT, x + 3, y - 3, 4, 6); R(g, C, x + 4, y - 2, 2, 5); R(g, OUT, x + 2, y + 9, 6, 3); R(g, F, x + 3, y + 9, 4, 2); }   // 馬：鬃與長臉
  if (k === 5) { R(g, OUT, x - 2, y + 1, 4, 5); R(g, C, x - 1, y + 2, 2, 3); R(g, OUT, x + 8, y + 1, 4, 5); R(g, C, x + 9, y + 2, 2, 3); }   // 羊：捲角
  if (k === 6) { ear(x - 1, y + 4, 2, 3, F); ear(x + 9, y + 4, 2, 3, F); R(g, '#e8c8a0', x + 2, y + 6, 6, 3); R(g, C, x + 2, y + 2, 6, 1); }   // 猴：大耳、淺臉
  if (k === 7) { R(g, OUT, x + 3, y - 3, 4, 5); R(g, C, x + 4, y - 2, 2, 4); R(g, C, x + 3, y - 1, 1, 2); R(g, '#e8a030', x + 4, y + 7, 2, 2); R(g, C, x + 4, y + 9, 2, 2); }   // 雞：冠、喙
  if (k === 8) { ear(x - 1, y + 1, 2, 5, C); ear(x + 9, y + 1, 2, 5, C); R(g, OUT, x + 4, y + 7, 2, 1); }   // 狗：垂耳
  if (k === 9) { R(g, OUT, x + 3, y + 7, 4, 3); R(g, '#e8b0a8', x + 3, y + 7, 4, 2); R(g, OUT, x + 4, y + 8, 1, 1); R(g, OUT, x + 6, y + 8, 1, 1); ear(x, y + 1, 2, 2, F); ear(x + 8, y + 1, 2, 2, F); }
  if (k === 10) { ear(x - 1, y - 1, 3, 3, F); ear(x + 8, y - 1, 3, 3, F); R(g, '#e8a0a0', x, y, 1, 1); R(g, '#e8a0a0', x + 9, y, 1, 1); R(g, OUT, x + 4, y + 8, 2, 1); }
  if (k === 11) { R(g, OUT, x - 2, y, 4, 3); R(g, C, x - 1, y + 1, 3, 1); R(g, C, x - 2, y - 1, 1, 2); R(g, OUT, x + 8, y, 4, 3); R(g, C, x + 8, y + 1, 3, 1); R(g, C, x + 11, y - 1, 1, 2); R(g, '#3a2a22', x + 3, y + 8, 4, 2); }
}
function buildDsxSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(12,18,14,.22)', x + 1, y, w - 2, 1); R(g, 'rgba(12,18,14,.28)', x, y + 1, w, 1); };
  const STONE = ['#4a5058', '#6a7078', '#8a9098', '#aab0b8'], BRONZE = ['#3a4a3a', '#5a7a5a', '#7a9a6a', '#a8c08a'], WOOD = ['#4a3424', '#6a4a30', '#86603e', '#a07a52'], PAPER = ['#a89a7a', '#c8bc98', '#e0d6b8', '#f0e8d0'];
  // 神道口：供桌旁一塊掀開的石板，底下一道往下的石階
  defObj(O.DSX_SDGATE, 16, 16, 1, 1, (g) => {
    R(g, OUT, 1, 3, 14, 12); R(g, '#141a20', 2, 4, 12, 10); for (let i = 0; i < 4; i++) { R(g, STONE[1], 3 + i, 5 + i * 2, 10 - i * 2, 1); R(g, STONE[0], 3 + i, 6 + i * 2, 10 - i * 2, 1); }
    R(g, OUT, 10, 0, 6, 6); R(g, STONE[2], 11, 1, 4, 4); R(g, STONE[3], 11, 1, 4, 1);   // 掀起靠在旁邊的石板
  });
  // 石門：兩扇青石門，門上浮雕一尊神像的臉；一道銅栓
  defObj(O.DSX_SDDOOR, 16, 28, 1, 1, (g) => {
    shadow(g, 0, 26, 16);
    R(g, OUT, 0, 1, 16, 26); R(g, STONE[1], 1, 2, 7, 24); R(g, STONE[2], 8, 2, 7, 24); R(g, STONE[3], 1, 2, 14, 1); R(g, OUT, 7, 2, 2, 24);
    R(g, STONE[0], 3, 6, 10, 9); R(g, STONE[2], 4, 7, 8, 7); R(g, OUT, 5, 9, 2, 1); R(g, OUT, 9, 9, 2, 1); R(g, STONE[0], 6, 12, 4, 1);
    R(g, OUT, 2, 17, 12, 3); R(g, BRONZE[2], 3, 18, 10, 1); R(g, BRONZE[3], 3, 18, 3, 1);
  });
  // 守關的神像：坐在高石座上，頭照十二神；12＝座上空了（下座打過了）
  defObj(O.DSX_GOD, 18, 32, 13, 1, (g, v) => {
    shadow(g, 1, 30, 16);
    R(g, OUT, 1, 22, 16, 9); R(g, STONE[1], 2, 23, 14, 7); R(g, STONE[2], 2, 23, 14, 1); R(g, STONE[0], 2, 29, 14, 1); R(g, '#b89a5a', 4, 25, 10, 2);
    if (v === 12) { R(g, '#2a2e34', 4, 21, 10, 2); R(g, STONE[1], 3, 19, 3, 2); R(g, STONE[0], 12, 18, 2, 3); return; }
    const robe = ['#5a6a7a', '#7a8a9a', '#9aa8b8'];
    R(g, OUT, 3, 11, 12, 12); R(g, robe[1], 4, 12, 10, 10); R(g, robe[2], 4, 12, 3, 10); R(g, robe[0], 12, 13, 2, 9);
    R(g, OUT, 7, 14, 4, 5); R(g, DSX_GODLOOK[v][1], 8, 15, 2, 3);   // 胸前一塊牌，顏色照神
    dsxGodHead(g, v, 4, 2, false);
  });
  // 供台：青銅鼎與兩只豆；1＝擺了供品，2＝供錯了、翻倒
  defObj(O.DSX_OFFER, 16, 20, 3, 1, (g, v) => {
    shadow(g, 0, 18, 16);
    R(g, OUT, 0, 9, 16, 9); R(g, STONE[1], 1, 10, 14, 7); R(g, STONE[2], 1, 10, 14, 1); R(g, STONE[0], 1, 16, 14, 1);
    if (v === 2) { R(g, OUT, 2, 6, 6, 4); R(g, BRONZE[1], 3, 7, 4, 2); R(g, OUT, 10, 7, 5, 3); R(g, BRONZE[0], 11, 8, 3, 1); R(g, '#a88a5a', 6, 9, 5, 1); return; }
    R(g, OUT, 4, 2, 8, 8); R(g, BRONZE[1], 5, 3, 6, 6); R(g, BRONZE[2], 5, 3, 2, 5); R(g, OUT, 3, 2, 2, 2); R(g, OUT, 11, 2, 2, 2);   // 鼎
    R(g, OUT, 1, 6, 3, 4); R(g, BRONZE[0], 2, 7, 1, 2); R(g, OUT, 12, 6, 3, 4); R(g, BRONZE[0], 13, 7, 1, 2);
    if (v === 1) { R(g, '#c84a3a', 6, 1, 2, 2); R(g, '#e0a040', 8, 1, 2, 2); R(g, '#e8e0c8', 6, 0, 4, 1); R(g, 'rgba(230,230,240,.6)', 7, 0, 1, 1); }
  });
  // 壁畫：一面褪色的畫，畫著那位神管的事（頭的顏色照神）
  defObj(O.DSX_MURAL, 16, 26, 12, 1, (g, v) => {
    R(g, OUT, 0, 0, 16, 25); R(g, '#6a5a4a', 1, 1, 14, 23); R(g, '#8a7a62', 2, 2, 12, 21);
    const [face, crown] = DSX_GODLOOK[v];
    R(g, shade(crown, 1.2), 5, 4, 6, 2); R(g, face, 5, 6, 6, 5); R(g, OUT, 6, 8, 1, 1); R(g, OUT, 9, 8, 1, 1);
    R(g, '#5a6a8a', 4, 11, 8, 7); R(g, face, 3, 13, 2, 2); R(g, face, 11, 13, 2, 2);
    for (let i = 0; i < 7; i++) R(g, '#6a5a4a', 2 + (h2(i, v, 6350) * 12 | 0), 3 + (h2(i, v, 6351) * 19 | 0), 2, 2);   // 剝落
    R(g, '#c8b890', 3, 20, 10, 1);
  });
  // 神碑：刻字的青石碑，頂上雲頭
  defObj(O.DSX_SDSTELE, 16, 26, 1, 1, (g) => {
    shadow(g, 2, 24, 12);
    R(g, OUT, 3, 1, 10, 23); R(g, STONE[2], 4, 2, 8, 21); R(g, STONE[3], 4, 2, 3, 20); R(g, STONE[1], 11, 3, 1, 20); R(g, OUT, 2, 0, 12, 3); R(g, STONE[1], 3, 1, 10, 1);
    for (let y = 6; y < 20; y += 2) R(g, STONE[0], 6, y, 4, 1); R(g, OUT, 2, 21, 12, 4); R(g, STONE[0], 3, 22, 10, 2);
  });
  // 殘碑：斷了半截的碑，斷口是白的；1＝拿走了，只剩碑座
  defObj(O.DSX_FRAG, 16, 18, 2, 1, (g, v) => {
    shadow(g, 2, 16, 12); R(g, OUT, 2, 13, 12, 4); R(g, STONE[0], 3, 14, 10, 2);
    if (v) { R(g, '#d8d0c0', 4, 12, 8, 1); return; }
    R(g, OUT, 4, 3, 8, 11); R(g, STONE[2], 5, 4, 6, 9); R(g, '#e8e0d0', 5, 4, 2, 1); R(g, '#e8e0d0', 8, 3, 3, 2); for (let y = 7; y < 12; y += 2) R(g, STONE[0], 6, y, 4, 1);
    R(g, '#c8a040', 6, 9, 4, 1);   // 名字的半個字描過金
  });
  // 水府洞口：岸邊岩縫，黑的口子、水往裡灌
  defObj(O.DSX_SFMOUTH, 16, 20, 1, 2, (g, v, f) => {
    R(g, OUT, 0, 2, 16, 17); R(g, '#4a5450', 1, 3, 14, 15); R(g, '#5e6a64', 1, 3, 14, 2); R(g, '#0c1418', 3, 7, 10, 11); R(g, '#1a2a30', 4, 8, 8, 9);
    R(g, '#4a7a8a', 3, 16, 10, 2); R(g, '#8ac0d0', 4 + (f ? 2 : 0), 16, 3, 1); R(g, '#3a6a3a', 1, 4, 2, 2); R(g, '#3a6a3a', 13, 5, 2, 3);
  });
  // 水閘：木輪與閘板；0 閘放下（擋水）、1 閘提起（水過去）
  defObj(O.DSX_SFGATE, 16, 26, 2, 1, (g, v) => {
    shadow(g, 0, 24, 16);
    R(g, OUT, 1, 10, 3, 15); R(g, OUT, 12, 10, 3, 15); R(g, WOOD[2], 2, 11, 1, 13); R(g, WOOD[2], 13, 11, 1, 13);
    R(g, OUT, 3, v ? 10 : 16, 10, 8); R(g, WOOD[1], 4, v ? 11 : 17, 8, 6); for (let x = 5; x < 12; x += 2) R(g, WOOD[0], x, v ? 11 : 17, 1, 6);
    R(g, OUT, 3, 0, 10, 10); R(g, WOOD[2], 4, 1, 8, 8); R(g, WOOD[0], 5, 2, 6, 6); R(g, WOOD[3], 7, 1, 2, 8); R(g, WOOD[3], 4, 4, 8, 2); R(g, OUT, 7, 4, 2, 2);
    if (v) R(g, '#8ac0d0', 4, 22, 8, 2);
  });
  defObj(O.DSX_SFUP, 16, 16, 1, 1, (g) => { for (let i = 0; i < 4; i++) { R(g, OUT, 2 + i, 2 + i * 3, 12 - i * 2, 3); R(g, '#7a847e', 3 + i, 3 + i * 3, 10 - i * 2, 1); } R(g, '#e8d890', 7, 0, 2, 2); });
  defObj(O.DSX_SFROCKS, 16, 26, 2, 1, (g, v) => {
    shadow(g, 2, 24, 12);
    const st = (x, h) => { R(g, OUT, x - 1, 25 - h, 5, h); R(g, '#6a7470', x, 26 - h, 3, h - 1); R(g, '#8a9490', x, 26 - h, 1, h - 2); R(g, 'rgba(200,230,240,.5)', x + 1, 26 - h, 1, 1); };
    st(4, v ? 14 : 20); st(9, v ? 22 : 12); if (!v) st(12, 8);
  });
  // 紅燈籠（輪值神祭）：竹竿、紅紙燈籠、地支金字
  defObj(O.DSX_LANT, 16, 30, 1, 2, (g, v, f) => {
    shadow(g, 5, 28, 6); R(g, OUT, 7, 4, 2, 25); R(g, WOOD[2], 7, 5, 1, 23); R(g, OUT, 6, 2, 8, 1);
    R(g, OUT, 9, 4, 6, 10); R(g, '#c83a2a', 10, 5, 4, 8); R(g, '#e85a3a', 10, 5, 2, 7); R(g, '#e8c050', 11, 8, 2, 2); R(g, OUT, 11, 13, 2, 2 + f); R(g, '#e8c050', 10, 4, 4, 1);
  });
  // 籤筒：小案上一只竹籤筒、一盤籤紙
  defObj(O.DSX_LOTS, 16, 20, 1, 1, (g) => {
    shadow(g, 1, 18, 14); R(g, OUT, 1, 9, 14, 9); R(g, WOOD[1], 2, 10, 12, 7); R(g, WOOD[2], 2, 10, 12, 1);
    R(g, OUT, 3, 1, 6, 10); R(g, '#a88a4a', 4, 2, 4, 8); R(g, '#c8a860', 4, 2, 1, 8); for (const x of [4, 5, 6, 7]) R(g, '#e8d8a0', x, x % 2 ? 0 : 1, 1, 2);
    R(g, OUT, 10, 7, 4, 3); R(g, '#e8d8b8', 11, 8, 2, 1);
  });
  // 內龕：廟裡上鎖的小龕。0 鎖著（銅鎖）、1 開了有東西、2 開了空的
  defObj(O.DSX_NICHE, 16, 24, 3, 1, (g, v) => {
    shadow(g, 1, 22, 14); R(g, OUT, 1, 2, 14, 21); R(g, '#7a2a22', 2, 3, 12, 19); R(g, '#9a3a2e', 2, 3, 12, 2); R(g, OUT, 1, 0, 14, 3); R(g, '#5a4a3a', 2, 1, 12, 1);
    if (v === 0) { R(g, OUT, 7, 5, 2, 15); R(g, '#c8a040', 6, 10, 4, 4); R(g, OUT, 7, 12, 2, 1); return; }
    R(g, '#2a1a14', 4, 6, 8, 13); if (v === 1) { R(g, OUT, 6, 11, 4, 6); R(g, '#e8c050', 7, 12, 2, 4); R(g, '#c83a2a', 7, 14, 2, 1); }
  });
  // 長明燈（萬神大會）：竹架上三盞紙燈
  defObj(O.DSX_LAMP, 16, 28, 2, 2, (g, v, f) => {
    shadow(g, 2, 26, 12); R(g, OUT, 2, 6, 2, 21); R(g, OUT, 12, 6, 2, 21); R(g, WOOD[2], 2, 7, 1, 19); R(g, WOOD[2], 12, 7, 1, 19); R(g, OUT, 1, 5, 14, 2);
    for (const [x, y] of v ? [[3, 9], [8, 13]] : [[2, 9], [7, 12], [11, 9]]) { R(g, OUT, x, y, 4, 6); R(g, '#f0e0b0', x + 1, y + 1, 2, 4); R(g, f ? '#f8c060' : '#f0b050', x + 1, y + 2, 2, 2); }
  });
  // 點燈的燈架：一層層木架點滿小油燈，前面一隻功德箱
  defObj(O.DSX_LAMPRACK, 16, 26, 1, 2, (g, v, f) => {
    shadow(g, 0, 24, 16); R(g, OUT, 0, 4, 16, 20); R(g, WOOD[1], 1, 5, 14, 18);
    for (const y of [7, 12, 17]) { R(g, WOOD[3], 1, y + 3, 14, 1); for (let x = 2; x < 14; x += 3) { R(g, '#d8c8a0', x, y + 1, 2, 2); R(g, (x + y + f) % 2 ? '#ffd27a' : '#ff9a3a', x, y, 2, 1); } }
    R(g, OUT, 4, 20, 8, 5); R(g, '#8a3a2a', 5, 21, 6, 3); R(g, OUT, 6, 21, 4, 1);
  });
  // 攤開的書（曬經）：地上鋪蓆，蓆上幾本攤開的線裝書
  defObj(O.DSX_BOOKS, 16, 16, 4, 1, (g, v) => {
    R(g, '#b8a070', 0, 2, 16, 13); R(g, '#a08858', 0, 2, 16, 1); for (let y = 4; y < 15; y += 3) R(g, '#a89060', 0, y, 16, 1);
    for (let i = 0; i < 2 + (v % 2); i++) { const x = 1 + ((h2(i, v, 6360) * 8) | 0), y = 3 + ((h2(i, v, 6361) * 6) | 0); R(g, OUT, x, y, 8, 6); R(g, PAPER[3], x + 1, y + 1, 3, 4); R(g, PAPER[2], x + 4, y + 1, 3, 4); R(g, '#3a5a8a', x + 3, y, 2, 6); for (let r = 0; r < 3; r++) R(g, '#5a5048', x + 2 + (r % 2) * 3, y + 2 + r, 1, 1); }
  });
  // 書車：獨輪車上堆滿了書
  defObj(O.DSX_BOOKCART, 16, 22, 1, 1, (g) => {
    shadow(g, 1, 20, 14); R(g, OUT, 1, 12, 14, 6); R(g, WOOD[1], 2, 13, 12, 4); R(g, OUT, 5, 16, 6, 6); R(g, WOOD[0], 6, 17, 4, 4); R(g, WOOD[3], 7, 18, 2, 2);
    for (let i = 0; i < 4; i++) { R(g, OUT, 2 + i * 3, 4 + (i % 2) * 2, 4, 9 - (i % 2) * 2); R(g, ['#3a5a8a', '#8a3a2a', '#3a6a4a', '#6a5a3a'][i], 3 + i * 3, 5 + (i % 2) * 2, 2, 7 - (i % 2) * 2); }
  });
  // 鬥茶桌：一張小方桌、炭爐、茶盞
  defObj(O.DSX_TEATABLE, 16, 20, 1, 2, (g, v, f) => {
    shadow(g, 0, 18, 16); R(g, OUT, 0, 8, 16, 7); R(g, WOOD[2], 1, 9, 14, 5); R(g, WOOD[3], 1, 9, 14, 1); R(g, OUT, 1, 14, 2, 5); R(g, OUT, 13, 14, 2, 5);
    R(g, OUT, 2, 4, 5, 5); R(g, '#3a3a3a', 3, 5, 3, 3); R(g, f ? '#ff9a3a' : '#e8672e', 3, 7, 3, 1);   // 炭爐
    R(g, OUT, 9, 5, 4, 4); R(g, '#e8e8e0', 10, 6, 2, 2); R(g, '#8ab07a', 10, 6, 2, 1); R(g, 'rgba(230,230,240,.5)', 10 + f, 3, 1, 2);
  });
  // 沙包：一袋袋疊起來的麻袋
  defObj(O.DSX_SANDBAG, 16, 16, 2, 1, (g, v) => {
    shadow(g, 0, 14, 16);
    for (const [x, y] of v ? [[0, 8], [8, 8], [4, 3]] : [[0, 8], [8, 8], [4, 3], [0, 3], [8, 3]].slice(0, 4)) { R(g, OUT, x, y, 8, 6); R(g, '#b8a478', x + 1, y + 1, 6, 4); R(g, '#d0bc90', x + 1, y + 1, 6, 1); R(g, '#7a6a4a', x + 3, y + 1, 1, 1); }
  });
  // 泡水的稻：一叢稻浸在黃水裡，穗是黃的
  defObj(O.DSX_RICE, 16, 18, 2, 2, (g, v, f) => {
    R(g, 'rgba(150,130,80,.7)', 0, 12, 16, 5); R(g, 'rgba(200,190,140,.6)', 1 + f * 2, 13, 4, 1);
    if (v) { R(g, OUT, 2, 6, 12, 7); R(g, '#c8a850', 3, 7, 10, 5); R(g, '#a88a3a', 3, 10, 10, 1); return; }   // 割下來的一捆
    for (let i = 0; i < 5; i++) { const x = 2 + i * 3; R(g, '#6a8a3a', x, 4, 1, 9); R(g, '#d8b850', x - (i % 2), 2 + (i % 2), 2, 3); }
  });
  // 腳印：泥塑的腳印，一個個是方的石座印
  defObj(O.DSX_PRINT, 16, 16, 2, 1, (g, v) => { for (const [x, y] of v ? [[2, 9], [9, 3]] : [[3, 3], [9, 9]]) { R(g, 'rgba(60,48,32,.6)', x, y, 5, 4); R(g, 'rgba(160,140,100,.6)', x + 1, y + 1, 3, 1); } });
  // 走失的神像（一尊泥塑，坐在地上，背上有繩子勒的痕）
  defObj(O.DSX_LOSTIDOL, 16, 26, 2, 1, (g, v) => {
    shadow(g, 1, 24, 14);
    R(g, OUT, 2, 10, 12, 14); R(g, '#9a3a2a', 3, 11, 10, 12); R(g, '#b8503a', 3, 11, 3, 12); R(g, '#6a4a30', 3, 16, 10, 1);
    R(g, OUT, 4, 2, 8, 9); R(g, '#d8a040', 5, 3, 6, 7); R(g, OUT, 6, 6, 1, 1); R(g, OUT, 9, 6, 1, 1); R(g, OUT, 3, 1, 10, 2); R(g, '#2a2a3a', 4, 0, 8, 2);
    if (v) { R(g, '#8a7a5a', 1, 22, 14, 2); R(g, '#c8b890', 2, 18, 3, 1); }   // 一身泥
  });
  // 路邊小龕：石頭疊的小龕。0 剛擦乾淨、空的；1 放了東西
  defObj(O.DSX_KAN, 16, 22, 2, 1, (g, v) => {
    shadow(g, 1, 20, 14); R(g, OUT, 2, 6, 12, 15); R(g, STONE[2], 3, 7, 10, 13); R(g, STONE[3], 3, 7, 10, 1); R(g, '#3a3430', 5, 10, 6, 7); R(g, OUT, 1, 4, 14, 3); R(g, STONE[1], 2, 5, 12, 1);
    if (v) { R(g, '#c84a3a', 6, 14, 2, 2); R(g, '#e0a040', 8, 14, 2, 2); } else R(g, '#e8e8f0', 4, 8, 1, 1);
  });
  // 小船：一條小木船，船頭一根篙
  defObj(O.DSX_BOAT, 16, 16, 1, 1, (g) => { R(g, OUT, 0, 6, 16, 8); R(g, WOOD[1], 1, 7, 14, 6); R(g, WOOD[2], 2, 7, 12, 1); R(g, WOOD[0], 3, 9, 10, 2); R(g, OUT, 12, 0, 1, 12); R(g, WOOD[3], 13, 1, 1, 10); });
  defObj(O.DSX_CLAM, 16, 16, 2, 1, (g, v) => {   // 蚌床：泥裡一堆蚌；摸過了只剩張開的空殼
    for (const [x, y, w] of [[1, 9, 6], [7, 6, 7], [5, 11, 6]]) { R(g, OUT, x, y, w, 4); R(g, v ? '#8a8a90' : '#4a5260', x + 1, y + 1, w - 2, 2); R(g, v ? '#d8d8e0' : '#8a9aa8', x + 1, y + 1, w - 2, 1); if (v) R(g, '#e8e0f0', x + 2, y - 1, w - 4, 1); }
    if (!v) R(g, '#c8f0f0', 10, 7, 1, 1);
  });
}
{ const BR0 = buildRoadSprites; buildRoadSprites = function () { BR0(); buildDsxSprites(); }; }

/* ---------- 敵人（16×16，朝右，兩格動） ---------- */
function dsxFoeDraw(g, id, f) {
  const o = OUT;
  if (id === 'ash') {   // 香灰人：灰白的人形，身上一圈圈香灰往下掉，頭頂一點紅的香頭
    R(g, o, 5, 1, 6, 6); R(g, '#b8b0a4', 6, 2, 4, 4); R(g, '#d8d0c4', 6, 2, 2, 2); R(g, '#3a3430', 8, 4, 1, 1); R(g, '#ff7a3a', 7, 0, 2, 1);
    R(g, o, 4, 6, 8, 7); R(g, '#a8a094', 5, 7, 6, 5); R(g, '#c8c0b4', 5, 7, 2, 5); R(g, '#8a8278', 10, 8, 1, 4);
    R(g, o, 3, 7, 2, 5); R(g, '#a8a094', 3, 8, 1, 3); R(g, o, 11, 7 + f, 3, 4); R(g, '#a8a094', 12, 8 + f, 1, 2);
    R(g, o, 5, 12, 2, 3); R(g, o, 9, 12, 2, 3); for (let i = 0; i < 3; i++) R(g, 'rgba(200,192,180,.7)', 4 + i * 4 + f, 14 - (i % 2), 1, 1);
  }
  if (id === 'xiao') {   // 山魈：紅臉藍頰、長臂，抱著一顆供果
    R(g, o, 4, 2, 8, 7); R(g, '#c83a2a', 5, 3, 6, 5); R(g, '#3a6ac8', 5, 5, 1, 2); R(g, '#3a6ac8', 10, 5, 1, 2); R(g, '#f0e0a0', 6, 4, 1, 1); R(g, '#f0e0a0', 9, 4, 1, 1); R(g, '#5a3a2a', 4, 1, 8, 2);
    R(g, o, 3, 8, 10, 6); R(g, '#6a4a32', 4, 9, 8, 4); R(g, '#8a6a4a', 4, 9, 3, 4);
    R(g, o, 1, 8, 3, 7 - f); R(g, '#6a4a32', 2, 9, 1, 5 - f); R(g, o, 12, 7, 3, 7); R(g, '#6a4a32', 13, 8, 1, 5);
    R(g, o, 11, 11, 4, 4); R(g, '#e0a040', 12, 12, 2, 2); R(g, o, 5, 13, 2, 3); R(g, o, 9, 13, 2, 3);
  }
  if (id === 'god') {   // 下座的守關神：石頭的身子、一步一沉
    R(g, o, 3, 0, 10, 8); R(g, '#8a9098', 4, 1, 8, 6); R(g, '#aab0b8', 4, 1, 3, 4); R(g, '#c8a040', 5, 3, 2, 1); R(g, '#c8a040', 9, 3, 2, 1); R(g, '#4a5058', 6, 5, 4, 1);
    R(g, o, 2, 7, 12, 7); R(g, '#6a7078', 3, 8, 10, 5); R(g, '#8a9098', 3, 8, 3, 5); R(g, '#b89a5a', 7, 9, 2, 3);
    R(g, o, 0, 8 + f, 3, 5); R(g, '#6a7078', 1, 9 + f, 1, 3); R(g, o, 13, 8, 3, 5); R(g, '#6a7078', 14, 9, 1, 3);
    R(g, o, 3, 13, 4, 3); R(g, o, 9, 13, 4, 3); R(g, '#4a5058', 4, 14, 2, 1); R(g, '#4a5058', 10, 14, 2, 1);
  }
  if (id === 'wuming') {   // 無名神：比人高一截的石像，臉是一塊鑿平的白，身上纏斷掉的金帶
    R(g, o, 3, 0, 10, 8); R(g, '#d8d4cc', 4, 1, 8, 6); for (let i = 0; i < 4; i++) R(g, '#b8b4ac', 5 + i * 2, 2 + (i % 2) * 2, 1, 2); R(g, '#2a2a3a', 3, 0, 10, 1);
    R(g, o, 1, 7, 14, 8); R(g, '#4a4a5a', 2, 8, 12, 6); R(g, '#6a6a7a', 2, 8, 4, 6); R(g, '#d8b040', 2, 10, 12, 1); R(g, '#d8b040', 5 + f, 12, 6, 1);
    R(g, o, 0, 8, 2, 6); R(g, o, 14, 8, 2, 6); R(g, o, 4, 14, 3, 2); R(g, o, 9, 14, 3, 2); if (f) R(g, 'rgba(230,220,255,.6)', 7, 3, 2, 2);
  }
  if (id === 'leech') {   // 水蛭群：三條黑綠的蟲纏在一起
    for (const [x, y, l] of [[2, 9, 7], [6, 6, 8], [5, 12, 6]]) { R(g, o, x, y, l + 2, 3); R(g, '#2a3a2a', x + 1, y + 1, l, 1); R(g, '#4a6a3a', x + 1 + f, y + 1, 2, 1); R(g, '#a83a2a', x + l, y + 1, 1, 1); }
  }
  if (id === 'snail') {   // 洞螺：一顆大螺殼，殼上一圈圈紋、伸出軟身
    R(g, o, 4, 3, 10, 10); R(g, '#8a7a5a', 5, 4, 8, 8); R(g, '#a8987a', 5, 4, 3, 6); R(g, '#6a5a40', 7, 6, 4, 4); R(g, '#8a7a5a', 8, 7, 2, 2);
    R(g, o, 1 - f, 10, 6, 4); R(g, '#a8a090', 2 - f, 11, 4, 2); R(g, o, 1 - f, 8, 1, 3); R(g, o, 3 - f, 8, 1, 3);
  }
  if (id === 'ni') {   // 大鯢：扁頭、短腿、身上褐斑，張嘴
    R(g, o, 0, 6, 16, 7); R(g, '#5a4a3a', 1, 7, 14, 5); R(g, '#7a6a52', 1, 7, 14, 2); for (let i = 0; i < 4; i++) R(g, '#3a2e24', 3 + i * 3, 9, 2, 2);
    R(g, o, 10, 4, 6, 6); R(g, '#6a5a44', 11, 5, 4, 4); R(g, '#1a1a1a', 13, 5, 1, 1); R(g, '#c88a7a', 13, 8 + f, 3, 1);
    R(g, o, 2, 12, 3, 3 - f); R(g, o, 10, 12, 3, 2 + f); R(g, o, 0, 8, 2, 3);
  }
}
const DSX_FOESPR = {};
function dsxFoeSprite(id, now) { const f = ((now / 480) | 0) % 2, key = id + f; if (!DSX_FOESPR[key]) { const [c, g] = mkc(16, 16); dsxFoeDraw(g, id, f); DSX_FOESPR[key] = c; } return DSX_FOESPR[key]; }
{ const CS0 = charSprite; charSprite = function (look, back) { return look && look.dsx ? dsxFoeSprite(look.dsx, performance.now()) : CS0(look, back); }; }

/* ---------- 物品圖示（16×16，ICON_FIX 用畫的） ---------- */
const dsxIcon = (fn) => () => { const [c, g] = mkc(16, 16); fn(g); return c; };
const DSX_ICON = {
  dsx_vessel: (g) => { R(g, OUT, 3, 3, 10, 10); R(g, '#5a7a5a', 4, 4, 8, 8); R(g, '#7a9a6a', 4, 4, 3, 7); R(g, '#a8c08a', 5, 5, 1, 2); R(g, OUT, 1, 3, 3, 3); R(g, OUT, 12, 3, 3, 3); R(g, OUT, 4, 12, 2, 3); R(g, OUT, 10, 12, 2, 3); R(g, '#3a4a3a', 6, 8, 4, 1); },
  dsx_loot: (g) => { R(g, OUT, 2, 4, 12, 10); R(g, '#5a6a7a', 3, 5, 10, 8); R(g, '#7a8a9a', 3, 5, 10, 2); R(g, '#c8a040', 6, 3, 4, 3); R(g, OUT, 7, 2, 2, 2); R(g, '#c8a040', 5, 9, 2, 2); R(g, '#e8e0d0', 9, 8, 2, 3); },
  dsx_shuiyi: (g) => { R(g, OUT, 3, 1, 10, 4); R(g, '#8ab0b8', 4, 2, 8, 2); R(g, OUT, 2, 4, 12, 11); R(g, '#4a7a7a', 3, 5, 10, 9); for (let y = 6; y < 14; y += 2) R(g, '#6a9a9a', 3, y, 10, 1); R(g, '#c8e8f0', 4, 5, 2, 3); },
  dsx_pearl: (g) => { R(g, OUT, 4, 4, 8, 8); R(g, '#d8e0e8', 5, 5, 6, 6); R(g, '#f8f8ff', 6, 6, 2, 2); R(g, '#a8b8d0', 9, 9, 2, 1); R(g, '#e8d0e0', 5, 9, 2, 1); },
  dsx_charm: (g) => { R(g, OUT, 4, 1, 8, 14); R(g, '#e8c860', 5, 2, 6, 12); R(g, '#c83a2a', 6, 4, 4, 1); R(g, '#c83a2a', 7, 5, 2, 6); R(g, '#c83a2a', 6, 9, 4, 1); R(g, '#c83a2a', 6, 12, 4, 1); },
  dsx_jade: (g) => { R(g, OUT, 3, 2, 10, 12); R(g, '#5aa888', 4, 3, 8, 10); R(g, '#8ac8a8', 4, 3, 3, 8); for (let i = 0; i < 12; i++) R(g, '#e8e0c0', 6 + Math.round(Math.cos(i / 12 * 6.28) * 2.4), 8 + Math.round(Math.sin(i / 12 * 6.28) * 3), 1, 1); R(g, '#c83a2a', 7, 0, 2, 3); },
  dsx_tuancha: (g) => { R(g, OUT, 2, 3, 12, 10); R(g, '#3a5a2a', 3, 4, 10, 8); R(g, '#5a7a3a', 3, 4, 4, 5); R(g, '#e8e0c8', 6, 6, 4, 4); R(g, '#c83a2a', 7, 7, 2, 2); },
  dsx_oldmap: (g) => { R(g, OUT, 1, 3, 14, 10); R(g, '#d8c898', 2, 4, 12, 8); R(g, '#3a6a8a', 3, 8, 5, 2); R(g, '#6a5a3a', 8, 5, 1, 6); R(g, '#c83a2a', 10, 6, 2, 2); R(g, '#a89870', 2, 4, 1, 8); R(g, '#a89870', 13, 4, 1, 8); },
  dsx_lot: (g) => { R(g, OUT, 6, 0, 4, 16); R(g, '#e8d8a0', 7, 1, 2, 14); R(g, '#c83a2a', 7, 2, 2, 2); for (let y = 6; y < 14; y += 2) R(g, '#5a4a3a', 7, y, 2, 1); },
};
for (const id in DSX_ICON) ICON_FIX[id] = dsxIcon(DSX_ICON[id]);
// 十二尊神的小像：坐著的小陶像，頭照那位神
function dsxFigIcon(i) { return dsxIcon((g) => { R(g, OUT, 3, 9, 10, 6); R(g, '#9a3a2a', 4, 10, 8, 4); R(g, '#b8503a', 4, 10, 3, 4); R(g, OUT, 2, 14, 12, 2); R(g, '#8a7a5a', 3, 14, 10, 1); dsxGodHead(g, i, 3, 1, false); }); }

/* ---------- 說明頁：一頁「東山的地城與節」（各地類），東山的事接在東山・廢廟群、東山・扶桑坡、鎮東城三頁後面。
   三個 dsx_ 檔往 DSX_HELP[頁名] 推列；各地類再多兩頁頁籤就換行，「各地的節」會要捲，所以只開一頁 ---------- */
const DSX_HELP = { 東山的地城與節: [], '東山・廢廟群': [], '東山・扶桑坡': [], 鎮東城: [] };
HELP_GROUP[6].push('東山的地城與節');
HELP_LEAD['東山的地城與節'] = '東山的兩座地城（十二神道、水府）和廢廟群、扶桑坡、鎮東城自己過的節與鬥茶；日子到了去那個地方。';
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0();
  for (const k in DSX_HELP) { if (!DSX_HELP[k].length) continue;
    const pg = p.find(q => q && q[0] === k);
    if (pg && typeof pg[1] === 'string') pg[1] += kv(DSX_HELP[k]); else if (!pg) p.push([k, kv(DSX_HELP[k])]); }
  return p;
}; }
