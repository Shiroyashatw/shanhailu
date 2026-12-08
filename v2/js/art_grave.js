'use strict';
/* V2-DB 盜墓的畫：窯外墳場（木牌、石碑、孩童的小土堆、挖開的坑與土堆、回填的新土、窯邊廬的土牆、矮籬、油燈）、
 * 沼地渡口（平底船、掛燈的竹竿）、無名古塚（圓土丘＋石門＋盜洞、鑿掉名字的碑、缺頭的石翁仲、機關、三處陪葬）、
 * 古塚裡的青灰墓磚（包 dunGround、drawDunWall：只在 tomb 開頭的圖換色）、守墓俑與墓主、四樣陪葬品與鐵鏟的圖示。
 * 物件代號 240–254（V2-DB 分到的段）。畫法照 art.js（俯視、16×16、左上受光）。 */
Object.assign(O, { GWOOD: 240, GSTONE: 241, GKID: 242, GPIT: 243, GFILL: 244, GHUT: 245, GFENCE: 246, GLAMP: 247,
  TBARROW: 248, TSTELE: 249, TWENG: 250, FBOAT: 251, FPOLE: 252, TTRAP: 253, TSLOT: 254 });
(function () {
  const d = (id, n, b, l, t, s) => { ODEF[id] = { n, b: !!b, s: !!s, l: l || 0, t: t || '' }; };
  d(O.GWOOD, '無名木牌', 1); d(O.GSTONE, '石碑', 1); d(O.GKID, '小土堆', 1); d(O.GPIT, '挖開的墳', 1); d(O.GFILL, '新填的墳', 1, 0, '土是新翻的，還沒壓實。');
  d(O.GHUT, '土牆', 1, 0, '窯邊廬的土牆，只到胸口高，上頭沒有頂。', 1); d(O.GFENCE, '矮籬', 1, 0, '細竹編的矮籬，一跨就過，但沒人跨。'); d(O.GLAMP, '油燈', 1, 2.6, '一盞豆油燈，燈芯剪得很短。');
  d(O.TBARROW, '無名古塚', 1, 0, '', 1); d(O.TSTELE, '無字碑', 1); d(O.TWENG, '石翁仲', 1, 0, '石人缺了頭，手裡還捧著笏板。');
  d(O.FBOAT, '平底船', 1, 0, '一條平底船，船底糊著黑泥，船頭插著一根篙。'); d(O.FPOLE, '掛燈的竹竿', 1, 3.4, '竹竿上吊著一盞燈，燈罩是黃紙糊的。'); d(O.TTRAP, '機關', 1); d(O.TSLOT, '陪葬', 1);
  ODEF[O.GPIT].mini = '#2a1c14'; ODEF[O.TBARROW].mini = '#5e5440'; ODEF[O.GHUT].mini = '#6a5440';
})();
// 物品：鐵鏟、陪葬的古物（舊版 grave_data.js VAL：下 12、中 24、上 48）；快撬撬壞的只值一半
Object.assign(ITEMS, {
  shovel: { n: '鐵鏟', t: 'tool', v: 20, w: 3, ic: 'shovel', desc: '挖墳快一倍。' },
  relic_lo: { n: '銅簪', t: 'valuable', v: 12, w: 0, ic: 'relic_lo' }, relic_mid: { n: '銅鏡', t: 'valuable', v: 24, w: 1, ic: 'relic_mid' }, relic_hi: { n: '青銅爵', t: 'valuable', v: 48, w: 2, ic: 'relic_hi' },
  relic_lo_x: { n: '斷銅簪', t: 'valuable', v: 6, w: 0, ic: 'relic_lo' }, relic_mid_x: { n: '裂銅鏡', t: 'valuable', v: 12, w: 1, ic: 'relic_mid' }
});

/* ---------- 墓磚（古塚三層）：青灰的長磚、白灰縫；道是夯土 ---------- */
const TBC = { floor: ['#3e4a58', '#465262', '#4e5a6a', '#323c48', '#5a6878'], path: ['#30343a', '#383c42', '#2a2e34', '#42464c'], mort: '#262c34',
  wall: { top: '#161a20', top2: '#262c34', face: '#5a6a80', face2: '#4c5a6e', mort: '#262c34', soot: '#1a1e24' } };
const inTomb = () => typeof CUR_MAP === 'string' && CUR_MAP.startsWith('tomb');
{
  const DG0 = dunGround;
  dunGround = function (g, t, px, py, tx, ty, nb) {
    if (!inTomb() || t === G.DROCK) return DG0(g, t, px, py, tx, ty, nb);
    if (t === G.ASH) {   // 墓道：夯土，偶有碎磚與骨渣
      const c = TBC.path;
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const m = vnoise((px + x) / 7, (py + y) / 7, 251) * .7 + h2(px + x, py + y, 252) * .3; g.fillStyle = m < .38 ? c[2] : m < .64 ? c[0] : m < .82 ? c[1] : c[3]; g.fillRect(px + x, py + y, 1, 1); }
      if (h2(tx, ty, 253) < .3) R(g, '#7a7e86', px + 3 + (h2(tx, ty, 254) * 9 | 0), py + 4 + (h2(tx, ty, 255) * 8 | 0), 3, 1);
      if (h2(tx, ty, 256) < .15) R(g, '#c8c2b0', px + 5 + (h2(tx, ty, 257) * 6 | 0), py + 9, 2, 1);
      return;
    }
    // 墓室：16×8 的長磚錯縫，白灰縫；潮氣的深斑
    const c = TBC.floor; R(g, TBC.mort, px, py, 16, 16);
    for (let r = 0; r < 2; r++) for (let q = -1; q < 2; q++) {
      const x0 = q * 8 + ((ty * 2 + r) % 2 ? 4 : 0), a = Math.max(0, x0), b = Math.min(16, x0 + 7); if (b <= a) continue;
      const v = h2(tx * 3 + q, ty * 2 + r, 258), col = v < .35 ? c[0] : v < .7 ? c[1] : v < .9 ? c[2] : c[4];
      R(g, col, px + a, py + r * 8, b - a, 7); R(g, shade(col, 1.1), px + a, py + r * 8, b - a, 1); R(g, shade(col, .82), px + a, py + r * 8 + 6, b - a, 1);
    }
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (vnoise((px + x) / 10, (py + y) / 10, 259) > .66) { g.fillStyle = 'rgba(16,22,26,.4)'; g.fillRect(px + x, py + y, 1, 1); }
  };
  const DW0 = drawDunWall;
  drawDunWall = function (g, sx, sy, tx, ty, k) {
    if (!inTomb()) return DW0(g, sx, sy, tx, ty, k);
    const floor = (kk) => kk >= 0 && kk < MW * MH && OB[kk] !== O.DWALL && GR[kk] !== G.DROCK;
    let near = false; for (const dd of [-MW - 1, -MW, -MW + 1, -1, 1, MW - 1, MW, MW + 1]) if (floor(k + dd)) { near = true; break; }
    if (!near) return;
    const p = TBC.wall, south = ty < MH - 1 && !floor(k + MW);
    const top = (h) => { R(g, p.top, sx, sy - 8, 16, h); if (floor(k - MW)) R(g, p.top2, sx, sy - 8, 16, 2); if (floor(k - 1)) R(g, p.top2, sx, sy - 8, 2, h); if (floor(k + 1)) R(g, '#101318', sx + 14, sy - 8, 2, h); };
    if (south) { top(24); return; }
    top(8); R(g, p.mort, sx, sy, 16, 16);
    for (let r = 0; r < 4; r++) for (let q = -1; q < 2; q++) {
      const x0 = q * 8 + (r % 2 ? 4 : 0), a = Math.max(0, x0), b = Math.min(16, x0 + 7); if (b <= a) continue;
      const v = h2(tx * 2 + q, ty * 4 + r, 260); R(g, v < .5 ? p.face : p.face2, sx + a, sy + r * 4, b - a, 3);
      if (v > .86) R(g, '#5f7060', sx + a, sy + r * 4 + 2, 2, 1);   // 青苔
    }
    R(g, 'rgba(14,18,22,.55)', sx, sy, 16, 3);
    if (h2(tx, ty, 261) > .72) R(g, 'rgba(200,210,200,.35)', sx + 2 + (h2(tx, ty, 262) * 11 | 0), sy + 4, 1, 9);   // 滲水的白痕
  };
}

/* ---------- 守墓俑、墓主（BEAST 色盤：o 外框、a 身、A 暗、y 黃、r 紅、g G 綠、w 白） ---------- */
Object.assign(BEAST, {
  golem: [
    '.....oooooo.....',
    '....oaaaaaAo....',
    '....oaoaaoAo....',
    '....oaaaaaAo....',
    '.....oAAAAo.....',
    '...ooaaaaaAoo...',
    '..oaaoaaaAoAao..',
    '..oaaoayyAoAAo..',
    '..oao.oaaAo.oo..',
    '..oo..oaaAo.....',
    '......oaaaAo....',
    '.....oaaoAAo....',
    '.....oao.oAo....',
    '.....oao.oAo....',
    '....oooo.oooo...',
    '................'],
  tomblord: [
    '....oyo..oyo....',
    '....oyyooyyo....',
    '.....oaaaaAo....',
    '.....orAaArAo...',
    '.....oaaaaAo....',
    '...oooAAAAAoo...',
    '..oggoaaaaAoGgo.',
    '.oggGoayyyAoGGgo',
    '.oggoaayrrAAoggo',
    '.ogo.oaayyAAo.go',
    '.oo..oaaaaAAo.oo',
    '....oggggGGGo...',
    '....ogggoGGGo...',
    '...ogggo.oGGGo..',
    '..ooooo...ooooo.',
    '................']
});
Object.assign(FOE_SPR, { golem: { spr: 'golem', fur: '#9a7a5a' }, tomblord: { spr: 'tomblord', fur: '#7a7062' } });

/* ---------- 物件 ---------- */
function buildGraveSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(20,16,30,.2)', x + 1, y - 1, w - 2, 1); R(g, 'rgba(20,16,30,.24)', x, y, w, 2); R(g, 'rgba(20,16,30,.2)', x + 1, y + 2, w - 2, 1); };
  const SOIL = ['#3a2c22', '#54402f', '#6a5240', '#7e6450'], FRESH = ['#2a1e16', '#3e2c20', '#4e3828', '#5e4632'];
  const heap = (g, cx, cy, rx, ry, seed, cols) => { shadow(g, cx - rx, cy + ry - 2, rx * 2); blob(g, cx, cy, rx, ry, seed, cols || SOIL); };
  const tuft = (g, x, y) => { R(g, '#5a6a3a', x, y, 1, 2); R(g, '#6e7e44', x + 1, y - 1, 1, 3); R(g, '#5a6a3a', x + 2, y, 1, 2); };
  // 無名木牌：0 直、1 往左歪、2 往右歪、3 倒在墳上
  defObj(O.GWOOD, 16, 22, 4, 1, (g, v) => {
    heap(g, 8, 17, 7, 3.6, 600 + v);
    if (v === 3) { R(g, OUT, 2, 13, 13, 5); R(g, '#7d6044', 3, 14, 11, 3); R(g, '#9a7a56', 3, 14, 11, 1); R(g, '#4a3a2c', 6, 15, 5, 1); return; }
    const lean = v === 1 ? -1 : v === 2 ? 1 : 0;
    for (let y = 2; y < 17; y++) { const x = 6 + Math.round(lean * (16 - y) / 6); R(g, OUT, x - 1, y, 6, 1); R(g, y < 4 ? '#9a7a56' : '#7d6044', x, y, 4, 1); if (y > 5 && y < 13 && y % 3 === 0) R(g, '#5a4430', x + 1, y, 2, 1); }
    R(g, OUT, 5, 1, 6, 1); tuft(g, 2, 17); tuft(g, 12, 18);
  });
  // 手寫石碑：0 沒人照看、1 有遺屬（碑前一碗供品、三炷香）
  defObj(O.GSTONE, 16, 24, 2, 1, (g, v) => {
    heap(g, 8, 20, 7, 3.4, 610 + v);
    R(g, OUT, 3, 3, 10, 16); R(g, OUT, 4, 2, 8, 1); R(g, '#8a8794', 4, 3, 8, 15); R(g, '#a8a6b2', 4, 3, 2, 15); R(g, '#6a6878', 11, 3, 1, 15);
    for (let i = 0; i < 4; i++) R(g, '#4e4c5c', 7, 6 + i * 3, 2, 2);   // 手刻的字
    R(g, '#5f7a4e', 4, 16, 3, 2); R(g, '#5f7a4e', 10, 15, 2, 3);
    if (v) { R(g, OUT, 5, 20, 6, 3); R(g, '#c8c0a8', 6, 20, 4, 2); R(g, '#e0c060', 7, 20, 2, 1); for (const x of [6, 8, 10]) { R(g, '#b03a2a', x, 16, 1, 4); R(g, '#f0a060', x, 15, 1, 1); } }
  });
  // 孩童的小土堆：插著一支紙風車
  defObj(O.GKID, 16, 18, 1, 1, (g) => {
    heap(g, 8, 13, 5.5, 3, 620);
    R(g, '#8a6a4a', 10, 4, 1, 9); R(g, '#d8604a', 8, 2, 3, 2); R(g, '#e8c45a', 11, 3, 2, 2); R(g, '#d8604a', 10, 5, 2, 2); R(g, '#6aa0c0', 8, 4, 2, 2);
    R(g, '#a8a6b2', 5, 11, 2, 2); R(g, '#c8c6cc', 5, 11, 1, 1);
  });
  // 挖開的墳：0 坑底是棺蓋、1 棺蓋撬開掀到一邊、2 撬壞了；右邊一大堆土（畫到隔壁格）
  defObj(O.GPIT, 22, 30, 3, 1, (g, v) => {
    blob(g, 11, 8, 10, 6.5, 630, FRESH); R(g, '#6e5440', 6, 5, 3, 1); R(g, '#6e5440', 13, 7, 2, 1); R(g, '#7a5e48', 9, 3, 2, 1);   // 挖出來的土堆在坑後面
    R(g, '#8a6a4a', 17, 0, 1, 10); R(g, OUT, 15, 9, 5, 4); R(g, '#b8bcc8', 16, 9, 3, 3);   // 插在土堆上的鏟子
    R(g, OUT, 3, 13, 16, 16); R(g, '#1a120e', 4, 14, 14, 14); R(g, '#3e2c20', 4, 14, 14, 3); R(g, '#2a1c14', 4, 17, 1, 11); R(g, '#120c0a', 17, 17, 1, 11);
    if (v === 0) { R(g, '#4a3220', 6, 18, 10, 9); R(g, '#6a4830', 6, 18, 10, 1); R(g, '#3a2618', 10, 19, 2, 7); R(g, '#c8a050', 7, 20, 1, 1); R(g, '#c8a050', 14, 20, 1, 1); }
    else {
      R(g, '#0c0808', 6, 18, 10, 9); R(g, '#4a3220', 6, 18, 10, 1); R(g, '#4a3220', 6, 26, 10, 1); R(g, '#4a3220', 6, 18, 1, 9); R(g, '#4a3220', 15, 18, 1, 9);
      R(g, '#d8d2c0', 9, 19, 4, 3); R(g, '#1a1410', 10, 20, 1, 1); R(g, '#1a1410', 12, 20, 1, 1); R(g, '#b8b2a0', 10, 22, 2, 4);   // 屍骨
      if (v === 1) { R(g, OUT, 0, 11, 9, 4); R(g, '#6a4830', 1, 12, 7, 2); } else { R(g, '#6a4830', 1, 12, 4, 2); R(g, '#6a4830', 6, 11, 3, 2); R(g, '#3a2618', 5, 12, 1, 2); }   // 掀到坑邊的棺蓋
    }
  });
  OBJSPR[O.GPIT].oy = -14;
  defObj(O.GFILL, 16, 14, 1, 1, (g) => { heap(g, 8, 9, 7, 4, 640, FRESH); R(g, '#6e5440', 5, 7, 3, 1); R(g, '#6e5440', 9, 9, 2, 1); R(g, '#7a5e48', 4, 9, 1, 1); });
  // 窯邊廬的土牆：0 橫、1 直、2 橫且靠著一把鏟子；牆頭一排壓瓦
  defObj(O.GHUT, 16, 24, 3, 1, (g, v) => {
    const top = '#8a6e50', face = '#a08060', dark = '#6e5640';
    if (v === 1) { R(g, OUT, 4, 0, 8, 24); R(g, top, 5, 0, 6, 23); R(g, shade(top, 1.15), 5, 0, 2, 23); for (let y = 2; y < 22; y += 5) R(g, dark, 6, y, 4, 1); return; }
    R(g, OUT, 0, 8, 16, 16); R(g, top, 0, 8, 16, 6); R(g, '#5e4a38', 0, 8, 16, 2); R(g, face, 0, 14, 16, 9); R(g, dark, 0, 22, 16, 1);
    for (let x = 1; x < 16; x += 5) R(g, dark, x, 17, 3, 1);
    if (v === 2) { R(g, '#8a5c34', 6, 3, 2, 16); R(g, '#8a5c34', 5, 3, 4, 1); R(g, OUT, 4, 18, 6, 5); R(g, '#b8bcc8', 5, 18, 4, 4); R(g, '#8e92a3', 5, 21, 4, 1); }
  });
  // 矮籬：0 橫、1 直
  defObj(O.GFENCE, 16, 16, 2, 1, (g, v) => {
    const c = '#8a7a50', d = '#6a5a38';
    if (v) { for (const y of [1, 8]) { R(g, OUT, 6, y, 4, 7); R(g, c, 7, y, 2, 6); } for (let y = 2; y < 15; y += 3) R(g, d, 5, y, 6, 1); return; }
    for (const x of [1, 13]) { R(g, OUT, x - 1, 3, 3, 12); R(g, d, x, 4, 1, 10); }
    for (let x = 0; x < 16; x++) { const y = 7 + ((x >> 1) % 2); R(g, OUT, x, y - 1, 1, 4); R(g, x % 3 ? c : d, x, y, 1, 2); }
    R(g, 'rgba(20,16,30,.2)', 0, 14, 16, 1);
  });
  // 豆油燈：矮几上一盞
  defObj(O.GLAMP, 16, 16, 1, 2, (g, v, f) => { shadow(g, 3, 13, 10); R(g, OUT, 3, 9, 10, 5); R(g, '#6a4a30', 4, 10, 8, 3); R(g, '#c8a060', 6, 7, 4, 2); flame(g, 7, 7, f, false); });
  // 古塚：80×60，錨在正南那一格（門）；0 整座、1 空（土丘其他格子只是擋路）。丘頂的盜洞插竹梯、吊一盞油燈，旁邊鏟子與一捆繩
  defObj(O.TBARROW, 80, 60, 2, 2, (g, v, f) => {
    if (v) return;
    R(g, 'rgba(10,14,12,.3)', 6, 54, 70, 4);
    for (let y = 4; y < 58; y++) for (let x = 0; x < 80; x++) {
      const dx = (x + .5 - 40) / 39, dy = (y + .5 - 40) / 36, dd = dx * dx + dy * dy * (y < 40 ? 1 : 2.6); if (dd > 1) continue;
      const n = vnoise(x / 5, y / 5, 660), lit = dx * .8 + dy;
      let c = lit < -.5 ? '#8a8058' : lit < .1 ? '#746a48' : lit < .6 ? '#5e5640' : '#46402e';
      if (n > .7) c = shade(c, .86); if (dd > .9) c = '#3a3426'; if (h2(x, y, 661) > .985) c = '#9a9a8a';
      g.fillStyle = c; g.fillRect(x, y, 1, 1);
    }
    for (let i = 0; i < 26; i++) { const x = 6 + (h2(i, 1, 662) * 68 | 0), y = 14 + (h2(i, 2, 662) * 38 | 0); if (((x - 40) / 39) ** 2 + ((y - 40) / 36) ** 2 > .8) continue; R(g, '#7a8a48', x, y, 1, 2); R(g, '#8e9a50', x + 1, y - 1, 1, 3); }
    // 石門（正面）：兩塊青石，門縫灌了鐵水
    R(g, OUT, 30, 38, 20, 20); R(g, '#6a6e78', 31, 39, 18, 19); R(g, '#7e828c', 31, 39, 18, 2); R(g, '#3a3c44', 39, 41, 2, 17); R(g, '#585c66', 31, 41, 1, 17);
    R(g, '#8a6a4a', 32, 47, 6, 1); R(g, '#8a6a4a', 42, 47, 6, 1); R(g, OUT, 28, 36, 24, 2); R(g, '#585c66', 28, 37, 24, 1);
    // 盜洞
    R(g, OUT, 35, 6, 12, 8); R(g, '#0a0806', 36, 7, 10, 6); R(g, '#3a3426', 35, 13, 12, 1);
    for (let i = 0; i < 9; i++) R(g, '#c8b070', 38 + (i % 2), 1 + i, 1, 1); R(g, '#c8b070', 43, 0, 1, 10); R(g, '#c8b070', 38, 2, 6, 1); R(g, '#c8b070', 38, 5, 6, 1); R(g, '#c8b070', 38, 8, 6, 1);   // 竹梯
    R(g, '#6a5030', 50, 0, 1, 14); R(g, '#6a5030', 47, 0, 5, 1); R(g, '#3a3020', 47, 1, 1, 2); R(g, OUT, 45, 3, 5, 5); R(g, f ? '#f6c050' : '#e8a040', 46, 4, 3, 3); R(g, '#fff0b0', 47, 5, 1, 1);   // 吊燈
    R(g, '#8a5c34', 26, 10, 8, 1); R(g, '#b8bcc8', 24, 9, 3, 3);   // 鏟子
    R(g, '#a08a5a', 52, 11, 5, 3); R(g, '#7a6640', 53, 12, 3, 1);   // 繩
  });
  OBJSPR[O.TBARROW].ox = -32; OBJSPR[O.TBARROW].oy = -44;
  // 無字碑：碑面的名字被鑿掉，只剩一片鑿痕
  defObj(O.TSTELE, 16, 26, 1, 1, (g) => {
    shadow(g, 2, 23, 12); R(g, OUT, 2, 1, 12, 24); R(g, '#6e7480', 3, 2, 10, 22); R(g, '#868c98', 3, 2, 2, 22); R(g, '#565c66', 12, 2, 1, 22);
    for (let i = 0; i < 18; i++) R(g, h2(i, 3, 670) > .5 ? '#9aa0aa' : '#4a5058', 6 + (h2(i, 1, 670) * 4 | 0), 5 + (h2(i, 2, 670) * 14 | 0), 1, 1);
    R(g, '#5f7060', 3, 20, 4, 3); R(g, '#5f7060', 10, 18, 3, 5);
  });
  // 石翁仲：0 缺頭、1 倒了、2 缺頭缺手；3 陶俑（墓裡的擺設）
  defObj(O.TWENG, 16, 26, 4, 1, (g, v) => {
    if (v === 1) { shadow(g, 1, 22, 14); R(g, OUT, 1, 15, 14, 8); R(g, '#7a7e86', 2, 16, 12, 6); R(g, '#9296a0', 2, 16, 12, 2); R(g, '#5e626a', 9, 17, 2, 4); return; }
    const st = v === 3 ? ['#a06a48', '#b88060', '#7e5236'] : ['#7a7e86', '#9296a0', '#5e626a'];
    shadow(g, 3, 23, 10); R(g, OUT, 3, 21, 10, 4); R(g, st[2], 4, 22, 8, 2);
    R(g, OUT, 4, 6, 8, 16); R(g, st[0], 5, 7, 6, 14); R(g, st[1], 5, 7, 2, 14); R(g, st[2], 10, 7, 1, 14);
    if (v !== 2) { R(g, OUT, 6, 9, 4, 8); R(g, st[1], 7, 10, 2, 6); }   // 捧著的笏板
    if (v === 3) { R(g, OUT, 5, 1, 6, 6); R(g, st[0], 6, 2, 4, 4); R(g, '#3a2418', 7, 3, 1, 1); R(g, '#3a2418', 9, 3, 1, 1); R(g, '#5a3a28', 5, 1, 6, 1); }
    else { R(g, OUT, 5, 5, 6, 2); R(g, '#a8acb4', 6, 5, 4, 1); }   // 斷頸的切口
  });
  // 平底船（32 寬，船頭朝左）
  defObj(O.FBOAT, 32, 16, 1, 2, (g, v, f) => {
    R(g, 'rgba(10,20,18,.35)', 2, 12 + f, 28, 3);
    R(g, OUT, 1, 4 + f, 30, 10); R(g, '#7a5e40', 2, 5 + f, 28, 8); R(g, '#a8865a', 2, 5 + f, 28, 2); R(g, '#4a3826', 4, 8 + f, 24, 4); R(g, '#5a4430', 2, 12 + f, 28, 1);
    for (let x = 8; x < 28; x += 7) R(g, '#8a6a46', x, 8 + f, 2, 4);
    R(g, '#6a5a40', 22, 9 + f, 4, 2); R(g, '#c8b070', 23, 9 + f, 2, 1);   // 船艙裡一捆草蓆
    R(g, '#a89060', 6, 0, 1, 12); R(g, OUT, 5, 0, 3, 1);
  });
  OBJSPR[O.FBOAT].ox = -8;
  // 掛燈的竹竿
  defObj(O.FPOLE, 16, 34, 1, 2, (g, v, f) => {
    shadow(g, 5, 31, 6); R(g, '#a89060', 7, 2, 2, 31); R(g, '#c8b070', 7, 2, 1, 31); for (let y = 6; y < 32; y += 6) R(g, '#7a6640', 7, y, 2, 1);
    R(g, '#a89060', 8, 2, 6, 1); R(g, '#3a3020', 12, 3, 1, 2); R(g, OUT, 10, 5, 5, 7); R(g, f ? '#f6d070' : '#e8b050', 11, 6, 3, 5); R(g, '#fff4c0', 12, 8, 1, 2);
  });
  // 機關：0 機關弩（牆根的弩匣）、1 瘴氣（裂縫冒綠氣）、2 屍毒刺
  defObj(O.TTRAP, 16, 16, 3, 1, (g, v) => {
    if (v === 0) { R(g, OUT, 2, 5, 12, 7); R(g, '#5a4a38', 3, 6, 10, 5); R(g, '#8a8e98', 3, 8, 10, 1); R(g, '#c8ccd4', 12, 8, 3, 1); R(g, '#3a2c20', 6, 6, 1, 5); return; }
    if (v === 1) { R(g, '#1a1e1c', 3, 9, 10, 2); R(g, '#1a1e1c', 6, 7, 2, 6); R(g, 'rgba(140,190,90,.55)', 4, 4, 8, 5); R(g, 'rgba(170,220,110,.7)', 6, 2, 4, 3); return; }
    for (let i = 0; i < 5; i++) { const x = 2 + i * 3; R(g, '#2a2a2a', x, 12, 2, 2); R(g, '#c8c2b0', x, 6 + (i % 2) * 2, 1, 6); R(g, '#5a7a3a', x, 6 + (i % 2) * 2, 1, 2); }
  });
  // 陪葬：0 壁龕（滿）、1 壁龕（空）、2 陪葬坑（滿）、3 空、4 主室的槨（蓋著）、5 掀開
  defObj(O.TSLOT, 16, 22, 6, 1, (g, v) => {
    const empty = v % 2, kind = v >> 1;
    if (kind === 0) { R(g, OUT, 1, 1, 14, 18); R(g, '#565e68', 2, 2, 12, 16); R(g, '#16181c', 4, 5, 8, 9); R(g, '#3a3e46', 4, 13, 8, 1); if (!empty) { R(g, '#b08a3a', 5, 10, 3, 3); R(g, '#c8a050', 9, 8, 2, 5); R(g, '#e8d080', 9, 8, 1, 1); } return; }
    if (kind === 1) { R(g, OUT, 0, 6, 16, 14); R(g, '#1c1612', 1, 7, 14, 12); R(g, '#3a2e24', 1, 7, 14, 2); if (!empty) { R(g, '#8a5a3a', 2, 11, 4, 5); R(g, '#a06a48', 2, 11, 4, 1); R(g, '#b08a3a', 7, 13, 3, 2); R(g, '#c8c2b0', 11, 12, 3, 2); R(g, '#8a5a3a', 11, 14, 3, 3); } return; }
    shadow(g, 0, 19, 16); R(g, OUT, 0, 4, 16, 16); R(g, '#4a2c1c', 1, 5, 14, 14); R(g, '#6a4028', 1, 5, 14, 2); R(g, '#b08a3a', 1, 9, 14, 1);
    if (empty) { R(g, '#0c0808', 3, 7, 10, 10); R(g, '#6a4028', 9, 2, 7, 4); R(g, OUT, 9, 2, 7, 1); R(g, '#c8c2b0', 5, 9, 5, 2); }
    else { R(g, '#5a3420', 3, 8, 10, 9); R(g, '#c8a050', 7, 10, 2, 4); R(g, '#c8a050', 5, 11, 6, 1); }
  });
  if (SEASON === 3) for (const id of [O.GWOOD, O.GSTONE, O.GKID, O.GFILL, O.GHUT, O.GFENCE, O.TBARROW, O.TSTELE, O.TWENG]) for (const fs of OBJSPR[id].v) for (const c of fs) snowCap(c, id);
}
// render.js 換季時照一串 build…Sprites 重畫；接在最後那支（官道）後面
{ const BR0 = buildRoadSprites; buildRoadSprites = function () { BR0(); buildGraveSprites(); }; }
