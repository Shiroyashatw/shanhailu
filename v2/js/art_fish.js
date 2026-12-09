'use strict';
/* V2-QB 釣魚的畫：物品圖示（16×16：兩支釣竿、蚯蚓、肉屑、五種魚、水草、破靴、鏽匣）、水面上的魚影（一圈會動的水紋、水下一道魚的影子）、靠近時的黃框。
 * 畫法照 art.js（俯視、左上受光、外框 OUT）。規則在 fish.js。
 * 釣竿、餌、雜物是手寫格（接在 SHL_ICONS.raw 上，照 art_wildx.js）；魚用同一支 fishIco 畫（身子是橢圓、尾巴分叉、背鰭），直接放進 ICON16。 */
const FI_ROD = ['...........ool..', '..........oYYol.', '.........oYyo.l.', '........oYyo..l.', '.......oYyo...l.', '......oGyo....l.', '.....oYyo.....l.', '....oYyo.....oro',
  '...oYyo......oWo', '..oGyo........o.', '.oYyo...........', 'oYyo............', 'oyo.............', '.o..............', '................', '................'];
const FI_ICONS = {
  fi_rod: { palette: { o: OUT, Y: '#d8c878', y: '#a89848', G: '#6a7a3a', l: '#cfd8dc', r: '#d8433b', W: '#f3ecdb' }, rows: FI_ROD },
  fi_rod2: { palette: { o: OUT, Y: '#9a5a44', y: '#5e2e24', G: '#e3b84a', R: '#9aa0aa', l: '#e6eef2', r: '#d8433b', W: '#f3ecdb' },
    rows: FI_ROD.slice(0, 9).concat(['..oyyo........o.', '.oGGooo.........', 'oGGoRRo.........', 'oyo.ooo.........', '.o..............', '................', '................']) },
  fi_worm: { palette: { o: OUT, P: '#f2a8a0', p: '#c46a68', d: '#6a4a30' }, rows: ['................', '................', '................', '................', '................',
    '.........ooo....', '..oo....oPppo...', '.oPpo..oPpoo....', '.oppo.oPpo......', '..oppoPpo.......', '...oppppo.......', '....oooo........', '..d.......dd....', '................', '................', '................'] },
  fi_bait: { palette: { o: OUT, R: '#e88070', r: '#b5382c', w: '#f3dcc8' }, rows: ['................', '................', '................', '................', '................', '................',
    '.....oooo.......', '....oRRwRo......', '...oRrrrrRo.....', '...orrrrrro.....', '....oooooo.oooo.', '..oooo....oRwRro', '.oRwRro...orrrro', '.orrrro....oooo.', '..oooo..........', '................'] },
  fi_weed: { palette: { o: OUT, g: '#4a8a4a', G: '#7fc97a' }, rows: ['................', '................', '.....o....o.....', '....ogo..ogo....', '....ogo..oGo....', '...oGgo.oGgo....', '...ogo..ogo..o..',
    '..oGgo.oGgo.ogo.', '..ogo..ogo..oGo.', '..oGgo.oGgo.ogo.', '...ogo..ogo.oGo.', '...oGgo.ogoogo..', '....ogoogoogo...', '.....ogggggo....', '......ooooo.....', '................'] },
  fi_boot: { palette: { o: OUT, b: '#7a5a3a', B: '#5a3e26', n: '#9a7a52', d: '#3a2a1e' }, rows: ['................', '................', '....oooooo......', '....obnbBo......', '....obbbBo......', '....obbbBo......',
    '....obnbBo......', '....obbbBo......', '....obbbbooooo..', '....obbbbbbbbBo.', '...obbbnbbbbbBo.', '...obbbbbbbb.Bo.', '...odddddddddo..', '....ooooooooo...', '................', '................'] },
  fi_box: { palette: { o: OUT, r: '#8a4a2a', R: '#b86a3a', c: '#5a3020', y: '#c9a24a', g: '#5f9a7a' }, rows: ['................', '................', '................', '................',
    '...oooooooooo...', '..orRRRRgRRRro..', '..oRrrrrrrrrRo..', '..oooooyyooooo..', '..orrrroyorrro..', '..orcrrrrrrcro..', '..orrrrcrrgrro..', '..occcccccccco..', '...oooooooooo...', '................', '................', '................'] }
};
{ const RAW0 = SHL_ICONS.raw; SHL_ICONS.raw = (id) => FI_ICONS[id] ? { rows: FI_ICONS[id].rows.slice(), palette: Object.assign({}, FI_ICONS[id].palette), size: 16 } : RAW0(id);
  const HAS0 = SHL_ICONS.has; SHL_ICONS.has = (id) => !!FI_ICONS[id] || HAS0(id); }

/* ---------- 魚：一隻一張 16×16。c：[亮, 中, 暗]，fin 鰭與尾，sc 鱗紋，eel 鱔（長身子彎成 S） ---------- */
function fishIco(o) {
  const [cv, g] = mkc(16, 16), m = [];   // m[y][x]：0 空、1 身、2 鰭尾
  const put = (x, y, v) => { if (x >= 0 && x < 16 && y >= 0 && y < 16 && !m[y][x]) m[y][x] = v; };
  for (let y = 0; y < 16; y++) m[y] = new Array(16).fill(0);
  if (o.eel) {
    for (let x = 1; x <= 14; x++) { const c = 8.5 - 2 * Math.sin((x - 2) / 12 * Math.PI * 2), th = x < 4 ? 2 : x > 12 ? 1.1 : 1.6; for (let y = 0; y < 16; y++) if (Math.abs(y + .5 - c) <= th) m[y][x] = 1; }
  } else {
    const { cx, cy, rx, ry, tl } = o;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1) m[y][x] = 1;
    const t0 = Math.round(cx + rx) - 1;   // 尾巴：往右張開、末端分叉
    for (let x = t0; x <= t0 + tl && x < 15; x++) { const hh = .6 + (x - t0) * .75; for (let y = 0; y < 16; y++) { const d = Math.abs(y + .5 - cy); if (d <= hh && !(x === t0 + tl && d < 1)) put(x, y, 2); } }
    for (let x = Math.round(cx - 1); x <= Math.round(cx + 1); x++) { let y = 0; while (y < 16 && m[y][x] !== 1) y++; put(x, y - 1, 2); if (x === Math.round(cx)) put(x, y - 2, 2); }   // 背鰭
    put(Math.round(cx), Math.round(cy + ry), 2);   // 腹鰭
  }
  const at = (x, y) => x >= 0 && x < 16 && y >= 0 && y < 16 && m[y][x];
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    if (m[y][x] === 2) R(g, o.fin, x, y, 1, 1);
    else if (m[y][x] === 1) { const top = !at(x, y - 1), bot = !at(x, y + 1) || (!o.eel && !at(x, y + 2)); R(g, top ? o.c[0] : bot ? o.c[2] : o.sc && (x * 2 + y) % 5 === 0 ? o.sc : o.c[1], x, y, 1, 1); }
    else if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) R(g, OUT, x, y, 1, 1);
  }
  const ex = o.eel ? 1 : Math.round(o.cx - o.rx + 2), ey = o.eel ? 8 : Math.round(o.cy - o.ry * .35) - (o.ry > 3 ? 1 : 0);   // 眼睛：一點黑、左上一點亮
  R(g, '#f3ecdb', ex, ey, 1, 1); R(g, '#14100c', ex + 1, ey, 1, 1);
  if (o.bar) { R(g, o.bar, ex - 2, ey + 2, 1, 2); R(g, o.bar, ex - 3, ey + 3, 1, 1); }   // 鯉的鬚
  if (o.glow) for (const [x, y] of o.glow) R(g, '#fff1b0', x, y, 1, 1);
  return cv;
}
const FI_FISH = {
  fish_small: { cx: 7, cy: 8.5, rx: 4.2, ry: 2.2, tl: 3, c: ['#c8c2a0', '#9a947a', '#6a6652'], fin: '#7a7458' },
  fish_carp: { cx: 7, cy: 8.5, rx: 6, ry: 3.9, tl: 3, c: ['#f4c468', '#d8963a', '#9a5a26'], fin: '#c8503a', sc: '#b87a30', bar: '#8a5a2a' },
  fish_eel: { eel: 1, c: ['#d8b85a', '#9a7a36', '#5a4422'], fin: '#9a7a36' },
  fish_silver: { cx: 7, cy: 8.5, rx: 6.2, ry: 2.5, tl: 3, c: ['#eef4f8', '#aebccc', '#6a7a8e'], fin: '#7a90a8', sc: '#d8e4ee' },
  fish_red: { cx: 7, cy: 8.5, rx: 6, ry: 3.5, tl: 3, c: ['#ff9a7a', '#d8433b', '#8a1e1a'], fin: '#e3b84a', sc: '#f6dc6a', glow: [[2, 3], [13, 2], [12, 13]] }
};
function buildFishIcons() { for (const id in FI_FISH) { ICON16.set(id, fishIco(FI_FISH[id])); ICONC.delete(id); ICONURL.delete(id); } }
buildFishIcons();

/* ---------- 地圖上的魚影：水下一道魚的影子慢慢游、水面一圈一圈的波紋；big：大魚的影子大、波紋多一圈（釣魚 25 才分得出） ---------- */
function fishShadowDraw(sx, sy, now, k, big) {
  const t = now / 1000 + (k % 97) * .37, px = sx + 8 + Math.round(Math.sin(t * .7) * 3), py = sy + 8 + Math.round(Math.sin(t * .45 + 1) * 1.5), dir = Math.cos(t * .7) >= 0 ? 1 : -1;
  const L = big ? 5 : 3;
  vg.fillStyle = 'rgba(6,18,26,.62)';
  for (let i = -L; i <= L; i++) { const h = i * dir < -L + 2 ? 0 : Math.abs(i) < L - 1 ? (big ? 2 : 1) : 1; vg.fillRect(px + i, py - (h >> 1), 1, h || 1); }   // 身子（尾那頭細）
  vg.fillRect(px - dir * (L + 1), py - 1, 1, 3);   // 尾鰭
  // 波紋：兩三圈從中間往外擴，越外越淡
  const rings = big ? 3 : 2;
  for (let j = 0; j < rings; j++) {
    const ph = ((now / 1400 + j / rings + (k % 13) * .07) % 1), r = 1.5 + ph * (big ? 7 : 5.5), a = (1 - ph) * .75;
    vg.fillStyle = `rgba(216,238,246,${a.toFixed(2)})`;
    const n = Math.max(8, Math.round(r * 5));
    for (let i = 0; i < n; i++) { const an = i / n * Math.PI * 2, x = Math.round(sx + 8 + Math.cos(an) * r), y = Math.round(sy + 8 + Math.sin(an) * r * .5); vg.fillRect(x, y, 1, 1); }
  }
}
// 靠近（兩格內）時四角的黃框
function fishFrameDraw(sx, sy, now) {
  const a = .65 + Math.sin(now / 180) * .3, c = `rgba(255,216,74,${a.toFixed(2)})`, x0 = sx - 1, y0 = sy - 1, x1 = sx + 16, y1 = sy + 16;
  vg.fillStyle = 'rgba(13,20,26,.6)';
  for (const [x, y, dx, dy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) { vg.fillRect(Math.min(x, x + dx * 4) + 1, y + dy, 4, 1); vg.fillRect(x + dx, Math.min(y, y + dy * 4) + 1, 1, 4); }
  vg.fillStyle = c;
  for (const [x, y, dx, dy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) { vg.fillRect(Math.min(x, x + dx * 4) + (dx < 0 ? 1 : 0), y, 4, 1); vg.fillRect(x, Math.min(y, y + dy * 4) + (dy < 0 ? 1 : 0), 1, 4); }
}
