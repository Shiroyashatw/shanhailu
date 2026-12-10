'use strict';
/* V2-TA 動作動畫的工具小圖：直立畫一次（握把在下、頭在上），轉 90° 的倍數得到四個方向（像素不糊），描一圈深色外框。
 * 字元：k 墨、d m M 金屬暗中亮、b B 木柄暗亮、g G 葉、s S 麻布、w 水。金屬那三色跟著工具的成色換（taTint）。 */
const TA_TOOL = {
  axe: { g: [2, 11], rows: [
    '..b..M.',
    '.dbmMMM',
    '.dbmmMM',
    '.dbmMMM',
    '..b..M.',
    '..B....',
    '..b....',
    '..B....',
    '..b....',
    '..B....',
    '..b....',
    '..b....'] },
  pick: { g: [4, 9], rows: [
    '..dmMmd..',
    '.mm.b.mM.',
    'm...B...M',
    'd...b...m',
    '....B....',
    '....b....',
    '....B....',
    '....b....',
    '....b....',
    '....b....'] },
  hoe: { g: [1, 10], rows: [
    '.b....',
    '.bmMMM',
    '.b.dmm',
    '.B....',
    '.b....',
    '.B....',
    '.b....',
    '.B....',
    '.b....',
    '.b....',
    '.b....'] },
  shovel: { g: [2, 11], rows: [
    '..M..',
    '.mMm.',
    'mMMMm',
    'mMMMd',
    'dmmmd',
    '.dbd.',
    '..B..',
    '..b..',
    '..B..',
    '..b..',
    '..b..',
    '.bBb.'] },
  sickle: { g: [1, 8], rows: [
    '..dmMM..',
    '.dm...MM',
    '.b.....M',
    '.b.....M',
    '.b....M.',
    '.B......',
    '.b......',
    '.b......',
    '.b......'] },
  knife: { g: [0, 6], rows: [
    '.M',
    'MM',
    'MM',
    'mM',
    'dd',
    'b.',
    'b.'] },
  hammer: { g: [2, 8], rows: [
    'dmMMm',
    'dmMMm',
    '.dbd.',
    '..B..',
    '..b..',
    '..B..',
    '..b..',
    '..b..',
    '..b..'] },
  ladle: { g: [2, 7], rows: [
    '.dmd.',
    'dMMMd',
    '.dmd.',
    '..B..',
    '..b..',
    '..B..',
    '..b..',
    '..b..'] },
  bucket: { g: [3, 1], rows: [
    '..ddd..',
    '.d...d.',
    'mBwwwBm',
    '.bBBBb.',
    '.dmmmd.',
    '.bBBBb.',
    '..bbb..'] },
  sack: { g: [4, 5], rows: [
    '..sss...',
    '.SSSSSS.',
    'SSsSSSSS',
    'SSSSSsSS',
    'sSSSSSSs',
    '.ssssss.'] },
  basket: { g: [3, 0], rows: [
    '.bBBb.',
    'b....b',
    'SsSsSS',
    'sSsSsS',
    'SsSsSs',
    '.ssss.'] },
  brush: { g: [1, 6], rows: [
    '.k.',
    '.S.',
    'SSS',
    '.d.',
    '.B.',
    '.b.',
    '.b.'] },
  sprig: { g: [2, 6], rows: [
    'G...G',
    'gG.Gg',
    '.gGg.',
    'G.g.G',
    'gGgGg',
    '..g..',
    '..g..'] }
};
// 金屬的成色：一般鐵、上品（藍鋼）、極品（金）；木頭做的（勺、桶）用木色
const TA_TINT = {
  fe: { d: '#4a4e5c', m: '#8e92a3', M: '#d8dce6' },
  gang: { d: '#2c4a6a', m: '#5f8fc0', M: '#c4e4ff' },
  jin: { d: '#7a5a1a', m: '#c89a3a', M: '#ffe08a' },
  mu: { d: '#5a3a22', m: '#8a5a34', M: '#c08a52' }
};
const TA_BASE = { k: '#16121c', b: '#6a4428', B: '#b07a48', g: '#3f7a3a', G: '#7fc062', s: '#8a7048', S: '#c4a46a', w: '#5aa2d6' };
const TA_SPR = new Map();
// 一張工具圖（轉 r×45° 順時針；偶數＝90° 的倍數，像素照搬；奇數＝斜 45°，反向取樣最近的格）：{ c 畫布（含外框）, gx, gy 握把在畫布上的位置 }
function taSpr(id, tint, r) {
  r &= 7; const key = id + tint + r; let s = TA_SPR.get(key); if (s) return s;
  const T = TA_TOOL[id], rows = T.rows, h = rows.length, w = rows[0].length, pal = Object.assign({}, TA_BASE, TA_TINT[tint] || TA_TINT.fe);
  const at = (x, y) => (y >= 0 && y < h && x >= 0 && x < w ? pal[rows[y][x]] : null);
  let px = [], gx, gy;
  if (r & 1) {   // 斜的：以握把為中心，目的格反轉回原圖取色
    const a = -r * Math.PI / 4, ca = Math.cos(a), sa = Math.sin(a), n = Math.ceil(Math.hypot(w, h)) + 1, cx = T.g[0] + .5, cy = T.g[1] + .5;
    for (let Y = -n; Y <= n; Y++) for (let X = -n; X <= n; X++) { const c = at(Math.floor(cx + X * ca - Y * sa), Math.floor(cy + X * sa + Y * ca)); if (c) px.push([X, Y, c]); }
    const mx = Math.min(...px.map(q => q[0])), my = Math.min(...px.map(q => q[1]));
    px = px.map(([x, y, c]) => [x - mx, y - my, c]); gx = -mx; gy = -my;
  } else {
    let W = w, H = h; gx = T.g[0]; gy = T.g[1];
    rows.forEach((row, y) => { for (let x = 0; x < w; x++) if (pal[row[x]]) px.push([x, y, pal[row[x]]]); });
    for (let i = 0; i < r / 2; i++) { px = px.map(([x, y, c]) => [H - 1 - y, x, c]); [gx, gy] = [H - 1 - gy, gx]; [W, H] = [H, W]; }
  }
  const W = Math.max(...px.map(q => q[0])) + 1, H = Math.max(...px.map(q => q[1])) + 1, [c, g] = mkc(W + 2, H + 2);
  for (const [x, y] of px) R(g, OUT, x, y, 3, 3);   // 外框：每點往四周擴一格
  for (const [x, y, col] of px) R(g, col, x + 1, y + 1, 1, 1);
  s = { c, gx: gx + 1, gy: gy + 1 }; TA_SPR.set(key, s); return s;
}
