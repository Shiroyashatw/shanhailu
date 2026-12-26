'use strict';
/* V2-A3 地城的牆：每個地城一套造型（牆頂、朝南的牆面、牆腳、低頻小件），只換畫；window.ZB_OFF = true 畫回原樣。
 * 接兩種牆：O.DWALL 與青丘／炎州的牆每幀由 drawDunWall、nsaWall 畫（這裡一格算一次就留著）；其餘十種畫在地表（sflPaint、hwxPaint、bsxDunGround），整張圖的牆算進一張圖再疊上去。
 * 一格的圖是 16×27：牆頂 h 列（DWALL 8、地表 3）、牆面、底下 3 列是落到地上的碎石與影子。所有紋路照地圖座標算，格與格之間接得起來。 */
const ZB_F = {};
// 這張圖用哪一套；L 是層（同一套裡換色）
function zbFam() {
  const m = typeof CUR_MAP === 'string' ? CUR_MAP : '', L = +(/\d+$/.exec(m) || [1])[0];
  const id = m === 'ds_cellar' ? 'cellar' : m === 'fsg_hollow' ? 'hollow' : m === 'klxnest' ? 'nest' : m === 'hyn_cave' ? 'icecave' : m === 'bsxz' ? 'blackice'
    : /^dynd/.test(m) ? (dunDeep() === 2 ? 'relic' : 'cellar') : /^klxd/.test(m) ? (L <= 2 ? 'jade' : 'bronze') : /^yug/.test(m) ? 'yug_' + yugSite()
    : (/^(guyao|tomb|jiku|rift|nsbwb|nsbcu|dsxsd|dsxsf|bsxd|nsatz|nsald|hwx_t|hwx_w|yangzhai|guchao|qiongqi|baishou|wugong|hstan)/.exec(m) || [''])[0];
  return { id, F: ZB_F[id] || ZB_F.guyao, L };
}

/* ---------- 畫布：一格一塊緩衝，顏色是 ABGR 的整數 ---------- */
const ZBW = 16, ZBH = 27, zbImg = new ImageData(ZBW, ZBH), zbB = new Uint32Array(zbImg.data.buffer), ZB_COL = new Map();
function zbC(h) { if (typeof h === 'number') return h; let c = ZB_COL.get(h); if (c === undefined) { const [r, g, b] = rgb(h); ZB_COL.set(h, c = (0xff000000 | b << 16 | g << 8 | r) >>> 0); } return c; }
function zbP(c, x, y) { if (x >= 0 && x < ZBW && y >= 0 && y < ZBH) zbB[y * ZBW + x] = zbC(c); }
function zbR(c, x, y, w, h) { const v = zbC(c); for (let j = Math.max(0, y); j < Math.min(ZBH, y + h); j++) for (let i = Math.max(0, x); i < Math.min(ZBW, x + w); i++) zbB[j * ZBW + i] = v; }
// 半透明疊一層；底下還沒畫東西的（落到地上的影子）就留著半透明
function zbA(c, a, x, y, w, h) {
  const v = zbC(c), r = v & 255, g = v >> 8 & 255, b = v >> 16 & 255;
  for (let j = Math.max(0, y); j < Math.min(ZBH, y + h); j++) for (let i = Math.max(0, x); i < Math.min(ZBW, x + w); i++) {
    const k = j * ZBW + i, o = zbB[k]; if (!(o >>> 24)) { zbB[k] = ((a * 255 | 0) << 24 | b << 16 | g << 8 | r) >>> 0; continue; }
    const m = (s, n) => (s + (n - s) * a) | 0; zbB[k] = ((o & 0xff000000) | m(o >> 16 & 255, b) << 16 | m(o >> 8 & 255, g) << 8 | m(o & 255, r)) >>> 0;
  }
}
// 字串畫小件：. 透空；a–e 是這套牆面的五階（暗到亮），o 外框，其他查 pal
function zbArt(q, rows, pal, x, y) { for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) { const ch = rows[j][i]; if (ch === '.') continue; zbP(pal && pal[ch] || (ch === 'o' ? '#2a2233' : q.F.f['abcde'.indexOf(ch)]), x + i, y + j); } }

/* ---------- 紋路：給世界座標，回顏色 ---------- */
// 砌塊：每塊圓角、左上亮、右下暗；tone 是同一面牆裡摻的幾種料
function zbBlock(wx, y, ty, bw, bh, tone, s) {
  const r = (y / bh) | 0, off = ((r + ty) & 1) * (bw >> 1), q = Math.floor((wx + off) / bw), u = wx + off - q * bw, v = y - r * bh, T = tone[(h2(q, ty * 9 + r, s) * tone.length) | 0];
  if (u === bw - 1 || v === bh - 1) return T[0];
  if (bh > 4 && (v === 0 || v === bh - 2) && (u === 0 || u === bw - 2)) return T[0];
  if (v === 0 || u === 0) return T[3];
  if (v === bh - 2 || u === bw - 2) return T[1];
  if (v === 1 && u === 1 && bh > 5) return T[4];
  return T[2];
}
// 圓石：先撒點、每個像素歸最近的那顆；石縫暗、左上亮、右下暗
let zbSeeds = [], zbRow = [], zbRowY = NaN;
function zbSeed(wx0, wy0, w, h, sx, sy, s) {
  zbSeeds = []; zbRowY = NaN;
  for (let j = Math.floor(wy0 / sy) - 1; j <= Math.floor((wy0 + h) / sy) + 1; j++) for (let i = Math.floor(wx0 / sx) - 1; i <= Math.floor((wx0 + w) / sx) + 1; i++)
    zbSeeds.push((i + .5 + (j & 1) * .5 + (h2(i, j, s) - .5) * .5) * sx, (j + .5 + (h2(i, j, s + 1) - .5) * .4) * sy, h2(i, j, s + 2));
}
function zbCell(wx, wy, sx, sy, tone) {
  // 同一列像素先挑出上下離得夠近的石頭
  if (wy !== zbRowY) { zbRowY = wy; zbRow.length = 0; for (let i = 0; i < zbSeeds.length; i += 3) { const dy = (wy - zbSeeds[i + 1]) / sy; if (dy > -1.3 && dy < 1.3) zbRow.push(i, zbSeeds[i], dy * dy); } }
  let a = 1e9, b = 1e9, n = 0;
  for (let i = 0; i < zbRow.length; i += 3) { const dx = (wx - zbRow[i + 1]) / sx, d = dx * dx + zbRow[i + 2]; if (d < a) { b = a; a = d; n = zbRow[i]; } else if (d < b) b = d; }
  const T = tone[(zbSeeds[n + 2] * tone.length) | 0], ra = Math.sqrt(a), gap = Math.sqrt(b) - ra; if (gap < .15 || ra > .62) return T[0];
  const l = (wx - zbSeeds[n]) / sx + (wy - zbSeeds[n + 1]) / sy * 1.3;
  return l < -.6 ? T[4] : l < -.36 ? T[3] : l > .46 ? T[1] : T[2];
}
// 直的面（木紋、冰、玄武岩柱）：寬窄不一的一條條，邊上暗
function zbCol(wx, bw, tone, s, ty) {
  const i = Math.floor(wx / bw), e = Math.floor((h2(i, ty, s) - .5) * 2), u = wx - i * bw + e, q = u < 0 ? i - 1 : u >= bw ? i + 1 : i, x = u < 0 ? u + bw : u >= bw ? u - bw : u, T = tone[(h2(q, 3, s + 1) * tone.length) | 0];
  return x === 0 ? T[0] : x === 1 ? T[3] : x === 2 ? T[4] : x >= bw - 1 ? T[1] : T[2];
}

/* ---------- 牆頂：離邊幾格就畫什麼（d 0 外框、1–2 亮邊、3–6 料、再進去就是一片暗） ---------- */
const ZB_TOP = {
  cope: (d, a, T) => (a % 8 === 7 ? T[0] : d < 2 ? T[4] : d < 3 ? T[3] : d < 6 ? T[2] : T[1]),
  tile: (d, a, T) => (d < 2 ? (a % 4 === 3 ? T[0] : T[4]) : a % 4 === 3 ? T[0] : a % 4 === 0 ? T[3] : a % 4 === 1 ? T[2] : T[1]),
  plank: (d, a, T) => (d === 4 || a % 16 === 15 ? T[0] : d < 2 ? T[4] : d === 5 ? T[3] : d < 4 && a % 16 === 7 && d === 2 ? T[0] : T[2]),
  metal: (d, a, T) => (d < 2 ? T[4] : d === 5 ? T[0] : a % 8 === 3 && d === 3 ? T[4] : a % 8 === 4 && d === 3 ? T[0] : a % 16 === 15 ? T[0] : T[2]),
  ring: (d, a, T, wx, wy) => { const v = d + vnoise(a / 5, 0, 4915) * 2.6; return d < 2 ? T[4] : (v | 0) % 2 ? T[2] : T[1]; },
  rock: (d, a, T, wx, wy) => { const c = zbCell(wx, wy, 6, 5, [T]); return d < 2 && c !== T[0] ? T[4] : c; },
  ice: (d, a, T, wx, wy) => (d < 2 ? T[4] : (wx + wy) % 13 < 2 ? T[4] : (wx + wy) % 13 === 5 ? T[3] : vnoise(wx / 5, wy / 5, 4916) > .55 ? T[3] : T[2]),
  snow: (d, a, T, wx, wy) => (d < 2 + vnoise(a / 4, 1, 4917) * 5 ? '#f4f9fc' : d < 3 + vnoise(a / 4, 1, 4917) * 5 ? '#c4d8e8' : zbCell(wx, wy, 6, 5, [T])),
  twig: (d, a, T, wx, wy) => { const p = (wx + wy * 2) % 7, q = (wx * 2 - wy + 700) % 9; return p === 0 ? T[4] : p === 1 ? T[0] : q === 0 ? T[3] : q === 1 ? T[0] : T[d < 3 ? 2 : 1]; }
};

/* ---------- 小件的圖 ---------- */
const ZBI = { G: '#8d95a8', g: '#5e6478', W: '#c4ccd8' }, ZBK = { k: '#3e3350', K: '#544868' };
const ZBS = {
  ring: ['..oo..', '.oWGo.', '.oGgo.', '..oo..', '.oGGo.', 'oG..go', 'oG..go', '.oggo.', '..oo..'],
  niche: ['..eeeeee..', '.eooooooe.', 'eokkkkkkoe', 'eokkkokkod', 'eokooookod', 'eoCCCCCBod', 'eokBBBbkod', 'edddddddda', 'aaaaaaaaaa'],
  jar: ['..eeeeee..', '.eooooooe.', 'eokBCCBkoe', 'eokkBBkkod', 'eokCCBBkod', 'eoCCBBBbod', 'eokBBBbkod', 'edddddddda', 'aaaaaaaaaa'],
  scroll: ['ooooooooo', 'oBBBBBBBo', '.oPPPPPo.', '.oPrPPPo.', '.oPrrPPo.', '.oPPrPPo.', '.oPPPPo..', '.oPPoPo..', '..oo.o...'],
  lamp: ['...oo...', '...oo...', '..oGgo..', '.oPPppo.', '.oPoPpo.', '.oPPopo.', '.oPPppo.', '..oGgo..', '...r....', '...r....'],
  shell: ['..ooo..', '.oWCWo.', 'oWCWCWo', 'oCWCWCo', '.oWCWo.', '..ooo..'],
  star: ['...o...', '..oRo..', 'ooRSRoo', 'oRSRRRo', '.oRRRo.', 'oRRoRRo', 'oo...oo'],
  skull: ['.oooo.', 'oWWWCo', 'oWoWoo', 'oWWCCo', '.oCoC.', '..oo..'],
  hook: ['.oo.', 'oGgo', '.oo.', '.oG.', '..Go', 'o.Go', 'oGo.', '.o..'],
  leaf: ['.oo..', 'oRSo.', 'oRRSo', '.oRo.', '..o..'],
  feather: ['....oo', '...oWo', '..oWCo', '.oWWo.', '.oCo..', '.o....'],
  mask: ['.oooooo.', 'oBCCCBbo', 'oCoCoBbo', 'oCCCBBbo', '.oBooBo.', 'oBWBWBbo', '.oBBBbo.', '..oooo..']
};
const zbDraw = (n, pal) => (q, x, y) => zbArt(q, ZBS[n], pal, x, y);
const zbNiche = (pal) => zbDraw('niche', Object.assign({ B: '#b5804f', C: '#e0b070' }, ZBK, pal)), zbJar = (pal) => zbDraw('jar', Object.assign({ B: '#b5764a', b: '#8a5236', C: '#e0a878' }, ZBK, pal));
const zbRing = zbDraw('ring', ZBI);
function zbCrack(q, x, y) { let i = x + 3; for (let j = 0; j < 9; j++) { zbP(q.F.f[0], i, y + j); zbP(q.F.f[4], i + 1, y + j); if (j === 4) { zbP(q.F.f[0], i + 2, y + 3); zbP(q.F.f[0], i + 3, y + 2); } i += h2(q.tx * 9 + j, q.ty, 4920) < .5 ? -1 : 1; i = Math.max(1, Math.min(13, i)); } }
const zbDrip = (c, a) => (q, x, y) => { const n = 6 + (q.h(41) * 5 | 0); zbA(c, a, x + 2, q.y0 + 2, 2, n); zbA(c, a, x + 3, q.y0 + 2 + n, 1, 2); zbA('#ffffff', a * .7, x + 2, q.y0 + 3, 1, 3); };
const zbVine = (c1, c2) => (q, x, y) => { const n = 7 + (q.h(42) * 4 | 0); for (let j = 0; j < n; j++) { const i = x + 3 + (j % 4 < 2 ? 0 : 1); zbP(c1, i, q.y0 + 1 + j); if (j % 3 === 1) { zbR(c2, i - 2, q.y0 + 1 + j, 2, 2); } if (j % 3 === 2) zbR(c1, i + 1, q.y0 + 1 + j, 2, 1); } };
// 樹根：兩條彎彎的細根從頂上伸下來
function zbRoot(q, x) { for (const [i, n] of [[0, 9], [3, 6]]) for (let j = 0; j < n; j++) { const u = x + i + ((j + i) % 6 < 3 ? 0 : 1); zbP('#5a4038', u + 1, q.y0 + 1 + j); zbP(j < 3 ? '#c89a68' : '#a87c54', u, q.y0 + 1 + j); } }
// 冰凌：從牆頂垂下來的一排尖
function zbIcicle(q, p) { for (let i = 0; i < 4; i++) { if (q.h(50 + i) > p) continue; const x = i * 4 + (q.h(54 + i) * 2 | 0), n = 3 + (q.h(58 + i) * 5 | 0); zbR('#cfeaf6', x, q.y0, 3, 2); zbR('#8fc4de', x + 2, q.y0, 1, 2); zbR('#cfeaf6', x + 1, q.y0 + 2, 1, n); zbP('#ffffff', x, q.y0); zbP('#ffffff', x, q.y0 + 1); zbP('#8fc4de', x + 1, q.y0 + 1 + n); } }

/* ---------- 牆腳：落到下面那格地上 3 列（q.yb 是牆面最底一列） ---------- */
const ZB_FOOT = {
  rub: (q, R5, p) => { for (let i = 0; i < 3; i++) if (q.h(20 + i) < p) { const w = 3 + (q.h(23 + i) * 3 | 0), x = i * 5 + (q.h(26 + i) * 3 | 0), y = q.yb - 1 + (q.h(29 + i) * 2 | 0); zbR(R5[0], x + 1, y - 1, w - 1, 5); zbR(R5[0], x, y, w + 1, 3); zbR(R5[2], x + 1, y, w - 1, 3); zbR(R5[4], x + 1, y, w > 3 ? 2 : 1, 1); zbR(R5[1], x + w - 1, y + 1, 1, 2); } },
  pud: (q, C, p) => { for (let x = 0; x < 16; x++) { const n = vnoise((q.wx + x) / 6, q.ty, 4930); if (n < 1 - p) continue; const e = n < 1 - p + .06; zbR(C[0], x, q.yb, 1, e ? 2 : 3); if (!e) zbP(C[1], x, q.yb + 1); if (n > 1 - p + .12 && (q.wx + x) % 5 < 2) zbP(C[2], x, q.yb); } },
  heap: (q, C, m) => { for (let x = 0; x < 16; x++) { const n = Math.round(vnoise((q.wx + x) / 5, q.ty, 4931) * m); if (n < 1) continue; zbR(C[1], x, q.yb + 2 - n, 1, n); zbP(C[2], x, q.yb + 1 - n); zbP(C[0], x, q.yb + 2); } },
  moss: (q, C, p) => { for (let x = 0; x < 16; x++) { const n = vnoise((q.wx + x) / 4, q.ty, 4932); if (n < 1 - p) continue; const u = 2 + ((n - 1 + p) * 5 | 0) + (h2(q.wx + x, q.ty, 4933) < .4 ? 1 : 0); zbR(C[0], x, q.yb + 1 - u, 1, u + 1); zbP(C[1], x, q.yb + 1 - u); if (h2(q.wx + x, q.ty, 4934) < .3) zbP(C[2], x, q.yb - u + 2); } }
};
const { rub: zbRub, pud: zbPud, heap: zbHeap, moss: zbMoss } = ZB_FOOT;
const ZB_WATER = ['#3f7f94', '#5aa2b4', '#c8eef2'], ZB_MOSS = ['#4a7a48', '#6fa256', '#a2cc78'], ZB_SNOW = ['#a8c4d8', '#e4eff6', '#ffffff'];

const zbRamp = (c) => ramp(c).map(zbC);
/* ---------- 每個地城一套：f 牆面主色、t 牆頂主色、top 牆頂做法、face 每像素、over 牆面上再加的、foot 牆腳、props 小件 [機率, 靠上下 t/m/b, 寬, 高, 畫] ---------- */
function zbDef(id, d) { d.id = id; d.pal = d.pal || (() => 0); d.sets = (Array.isArray(d.f) ? d.f : [d.f]).map((f, i) => { const q = Object.assign({}, d, { f: zbRamp(f), T: zbRamp(Array.isArray(d.t) ? d.t[i] : d.t) }); q.deep = shade(ramp(Array.isArray(d.t) ? d.t[i] : d.t)[0], .42); q.tone = [q.f].concat((d.mix || []).map(m => zbRamp(shade(f, m)))); if (d.soft) q.tone = q.tone.map(T => [T[1], T[2], T[2], T[3], T[4]]); return q; }); ZB_F[id] = d; }

// 古窯：小窯磚，靠牆頂一段煙燻；牆上嵌匣缽、封起來的小火口；牆腳是灰
zbDef('guyao', { f: ['#a4543e', '#8a4636'], t: ['#6e4a42', '#5c3e3a'], pal: (L) => L - 1, mix: [.88, 1.12, .96], top: 'cope',
  face: (q, x, y) => zbBlock(q.wx + x, y, q.ty, 8, 4, q.F.tone, 4801),
  over(q) { for (let x = 0; x < 16; x++) { const n = 2 + vnoise((q.wx + x) / 5, q.ty, 4802) * 4 | 0; zbA('#1e1420', .42, x, q.y0, 1, n); zbA('#1e1420', .2, x, q.y0 + n, 1, 2); } },
  foot(q) { zbHeap(q, ['#4a4244', '#7a7070', '#a49a96'], 4); if (q.h(5) < .3) zbRub(q, q.F.f, .4); },
  props: [[.06, 'm', 10, 9, zbJar({ B: '#c08a5e', b: '#8e5c40', C: '#ecc090' })], [.05, 'm', 8, 9, zbCrack],
    [.06, 'm', 8, 8, (q, x, y) => { zbArt(q, ['..oooo..', '.oBBBBo.', 'oBoCCoBo', 'oBCooCbo', 'oBCooCbo', 'oBoCCobo', '.obbbbo.', '..oooo..'], { B: '#d8a878', b: '#a8764e', C: '#8a5a40' }, x, y); }],
    [.05, 'b', 10, 9, (q, x, y) => { zbArt(q, ['..oooooo..', '.oddddddo.', 'odbkkkkbdo', 'ocbkkkkbco', 'odbkkkkbdo', 'ocbkKkkbco', 'odbKkkKbdo', 'ocbKrrKbco'], { k: '#1e1420', K: '#4a4044', r: '#7a5048' }, x, y); }]] });
// 遺跡：青灰大磚，爬滿青苔、樹根從頂上伸下來
zbDef('relic', { f: '#738490', t: '#5e6c76', mix: [.9, 1.08], top: 'cope',
  face: (q, x, y) => zbBlock(q.wx + x, y, q.ty, 10, 6, q.F.tone, 4804),
  over(q) { if (q.h(6) < .2) zbRoot(q, 2 + (q.h(7) * 8 | 0)); },
  foot(q) { zbMoss(q, ZB_MOSS, .62); zbRub(q, q.F.f, .2); },
  props: [[.06, 'm', 10, 9, zbNiche({ B: '#5a8a5a', C: '#8ab870' })], [.06, 'm', 8, 9, zbCrack], [.05, 't', 6, 9, zbVine('#4a7a48', '#7aae5e')]] });
// 地窖：一層層夯土，隔幾格一根木柱、頂上一道橫樑；牆腳是散土與稻草
zbDef('cellar', { f: '#96704c', t: '#8a6040', mix: [.92, 1.06], top: 'plank',
  face(q, x, y) { const F = q.F.tone[(h2(0, q.ty * 5 + (y >> 2), 4806) * 3) | 0], w = q.wx + x; const e = (y + vnoise(w / 6, q.ty, 4807) * 2 | 0) % 4; return e === 3 ? F[1] : e === 0 ? F[3] : h2(w, y + q.ty * 16, 4808) > .94 ? F[4] : F[2]; },
  over(q) { const B = ramp('#a8743e'); if (((q.tx % 4) + 4) % 4 === 1) { zbR(B[0], 4, q.y0, 7, q.H); zbR(B[2], 5, q.y0, 5, q.H); zbR(B[4], 5, q.y0, 1, q.H); zbR(B[1], 9, q.y0, 1, q.H); zbR(B[0], 7, q.y0 + 6, 1, 3); zbR(B[0], 3, q.yb - 1, 9, 2); zbR(q.F.f[4], 4, q.yb - 1, 6, 1); }
    zbR(B[2], 0, q.y0, 16, 3); zbR(B[4], 0, q.y0, 16, 1); zbR(B[0], 0, q.y0 + 3, 16, 1); if (((q.tx % 4) + 4) % 4 === 1) { zbR('#c4ccd8', 7, q.y0 + 1, 1, 1); } },
  foot(q) { zbHeap(q, ['#6a4a34', '#8a6446', '#b08a5e'], 3); if (q.h(8) < .3) for (let i = 0; i < 4; i++) zbR(i % 2 ? '#e0bc68' : '#b88e44', 2 + i * 3, q.yb + (i % 3), 3, 1); },
  props: [[.06, 'm', 10, 9, zbJar({})], [.06, 'm', 6, 9, zbRing], [.06, 't', 8, 9, (q, x) => { zbR('#c8a468', x + 3, q.y0 + 3, 1, 3); zbArt(q, ['.oooo.', 'oWWCCo', 'oWoCoo', '.oWCo.', 'oWCCCo', '.oooo.'], { W: '#fbf2dc', C: '#dcc8a4' }, x + 1, q.y0 + 5); }]] });
// 古塚：青灰長磚、白灰縫，腰上一條菱紋的花磚；壁龕、滲水的白痕
zbDef('tomb', { f: ['#7488a6', '#6e82a2', '#687a9c'], t: ['#58667e', '#546078', '#4e5a72'], pal: (L) => L - 1, mix: [.92, 1.07], top: 'cope',
  face(q, x, y) { const w = q.wx + x, u = ((w % 8) + 8) % 8, v = y - 5; if (v >= 0 && v < 5) { if (v === 0 || v === 4) return q.F.f[v ? 1 : 4]; const d = Math.abs(u - 3) + Math.abs(v - 2); return d === 0 ? '#e4d2a4' : d === 2 ? q.F.f[4] : d < 2 ? q.F.f[3] : q.F.f[0]; } return zbBlock(w, y < 5 ? y : y - 10, q.ty * 2 + (y > 9 ? 1 : 0), 12, 5, q.F.tone, 4810); },
  over(q) { for (let y = 0; y < 3; y++) for (let x = 0; x < 16; x++) if (h2(q.wx + x, q.ty * 16 + y, 4811) > .92) zbP('#c8d0d8', x, q.y0 + 10 + y); },
  foot(q) { zbRub(q, q.F.f, .3); if (q.h(9) < .25) zbMoss(q, ['#5a7a68', '#86a888', '#b0ccaa'], .5); },
  props: [[.06, 'b', 10, 9, zbNiche({})], [.05, 'm', 8, 9, zbCrack], [.06, 't', 6, 10, zbDrip('#e4ecec', .5)], [.06, 'm', 8, 8, zbDraw('mask', { B: '#8a9ab0', b: '#66768e', C: '#b4c2d2', W: '#f0ece0' })]] });
// 沉淵祭窟：鑿出來的大石，鑿痕斜著走，刻著眼與漩渦，刻痕填了硃砂；石乳從頂上垂下
const ZB_GLYPH = [['.rrrr.', 'r....r', 'r.rr.r', 'r.r..r', 'r.rrr.', '.r....'], ['..rr..', '.r..r.', 'r.rr.r', 'r.rr.r', '.r..r.', '..rr..'], ['r.r.r', 'r.r.r', '.rrr.', '..r..', '..r..', '.rrr.'], ['.rrr.', 'r...r', 'rrrrr', '.r.r.', 'r...r']];
zbDef('jiku', { f: ['#6e7090', '#686a8a', '#646284', '#645a7c'], t: ['#50526e', '#4c4e6a', '#4a4a66', '#4a4460'], pal: (L) => L - 1, mix: [.9, 1.08], top: 'rock',
  face(q, x, y) { const w = q.wx + x, c = zbBlock(w, y, q.ty, 14, 8, q.F.tone, 4814); return c === q.F.f[2] && (w + y * 2) % 7 === 0 && h2(w >> 2, y >> 2, 4815) < .5 ? q.F.f[1] : c; },
  over(q) { const F = q.F.f; for (let i = 0; i < 3; i++) { if (q.h(60 + i) > .42) continue; const x = 1 + i * 5 + (q.h(63 + i) * 2 | 0), n = 3 + (q.h(66 + i) * 5 | 0); zbR(F[0], x - 1, q.y0, 6, 2); zbR(F[0], x, q.y0 + 2, 4, n - 1); zbR(F[0], x + 1, q.y0 + n + 1, 2, 2); zbR(F[3], x, q.y0, 4, 2); zbR(F[4], x, q.y0, 1, 2); zbR(F[3], x + 1, q.y0 + 2, 2, n - 1); zbR(F[4], x + 1, q.y0 + 2, 1, n); } },
  foot(q) { zbPud(q, ['#3a5870', '#5a88a0', '#b8dce4'], .5); if (q.h(9) < .4) zbRub(q, q.F.f, .35); },
  props: [0, 1, 2, 3].map(i => [.06, 'b', 6, 8, (q, x, y) => { zbArt(q, ZB_GLYPH[i], { r: '#c8584e' }, x, y); zbA('#ffffff', .18, x, y + 6, 5, 1); }]).concat([[.05, 'm', 10, 9, zbNiche({ B: '#d8d0bc', C: '#fbf2dc' })]]) });
// 酉神裂口：骨白的岩，一根一根像肋骨；紅霧從牆腳漬上來，嵌著金羽
zbDef('rift', { f: ['#d8c4ac', '#d4bca8', '#ccb0a0', '#c8a89a', '#c4a094', '#c0988e'], t: ['#a88e80', '#a48878', '#9c8074', '#987870', '#94706a', '#906864'], pal: (L) => L - 1, mix: [.93, 1.05], top: 'rock',
  face(q, x, y) { const w = q.wx + x, b = Math.sin((y + 2) / q.H * Math.PI) * 2.2 | 0, c = zbCol(w + b, 6, q.F.tone, 4818, 0); return (y + (w >> 3)) % 6 === 5 && c !== q.F.f[0] ? q.F.f[1] : c; },
  over(q) { for (let x = 0; x < 16; x++) { const n = 2 + vnoise((q.wx + x) / 5, q.ty, 4819) * (6 + q.L) | 0; zbA('#b8303a', .5, x, q.yb - (n >> 1), 1, (n >> 1) + 1); zbA('#c8505a', .28, x, q.yb - n, 1, n - (n >> 1)); } },
  foot(q) { zbHeap(q, ['#8a2a34', '#c0525a', '#e89a94'], 3); if (q.h(9) < .35) zbRub(q, q.F.f, .4); },
  props: [[.06, 'm', 6, 6, zbDraw('feather', { W: '#ffe48a', C: '#e8b040' })], [.05, 'm', 8, 9, zbCrack], [.05, 'm', 8, 6, (q, x, y) => { zbArt(q, ['.oooooo.', 'oWWrrWWo', 'oWrkkrWo', 'oWWrrWWo', '.oooooo.'], { W: '#fff6e4', r: '#e0605a', k: '#2a2233' }, x, y); }], [.05, 't', 6, 10, zbDrip('#c03a44', .5)]] });
// 沉船灣：弧弧的船板，每三格一根肋骨木；舷窗、纜繩、藤壺
zbDef('nsbwb', { f: '#9a7250', t: '#7a5a42', mix: [.9, 1.08], top: 'plank',
  face(q, x, y) { const w = q.wx + x, v = y + (Math.sin(w / 15) * 1.4 + 2 | 0), r = v >> 2, T = q.F.tone[(h2(Math.floor((w + r * 11) / 26), r + q.ty * 5, 4822) * 3) | 0]; return v % 4 === 3 || (w + r * 11) % 26 === 0 ? T[0] : v % 4 === 0 ? T[3] : (w + r * 11) % 26 === 2 && v % 4 === 1 ? '#c4ccd8' : (w * 3 + r * 5) % 17 < 3 && v % 4 === 1 ? T[1] : T[2]; },
  over(q) { if (((q.tx % 3) + 3) % 3 === 0) { const B = ramp('#b8885a'); zbR(B[0], 4, q.y0, 7, q.H); zbR(B[2], 5, q.y0, 5, q.H); zbR(B[4], 5, q.y0, 1, q.H); zbR(B[1], 9, q.y0, 1, q.H); for (let y = 3; y < q.H - 2; y += 6) { zbP(B[0], 7, q.y0 + y); zbP('#c4ccd8', 7, q.y0 + y - 1); } }
    else for (let i = 0; i < 4; i++) if (q.h(70 + i) < .3) { const x = 1 + i * 4, y = q.yb - 2 - (q.h(74 + i) * 5 | 0); zbR('#6a7a78', x, y, 3, 3); zbR('#dfe8dc', x, y, 2, 2); zbP('#4a4458', x + 1, y + 1); } },
  foot(q) { zbPud(q, ZB_WATER, .6); if (q.h(9) < .16) zbArt(q, ZBS.shell, { W: '#ffeadc', C: '#f0a898' }, 5, q.yb - 3); },
  props: [[.06, 'm', 10, 10, (q, x, y) => { zbArt(q, ['...oooo...', '.ooYYYyoo.', '.oYooooyo.', 'oYoLLlloyo', 'oYoLlllyyo', 'oYollllyyo', 'oYolllooyo', '.oYooooyo.', '.ooyyyyoo.', '...oooo...'], { Y: '#e8c070', y: '#a87a40', L: '#c8eef2', l: '#5a96ac' }, x, y); }],
    [.06, 't', 9, 10, (q, x) => { for (let i = 0; i < 9; i++) { const y = q.y0 + 2 + Math.round(Math.sin(i / 8 * Math.PI) * 6); zbR('#6a4a34', x + i, y, 1, 3); zbR(i % 3 ? '#e0c088' : '#b08850', x + i, y, 1, 2); } }], [.05, 't', 6, 10, zbDrip('#a8dce4', .55)], [.05, 'b', 7, 7, zbDraw('star', { R: '#e8785a', S: '#ffb890' })]] });
// 私銅地道：紅土石，隔四格一架木撐；牆裡一條條銅脈（銅橘帶綠鏽）
zbDef('nsbcu', { f: '#a8583a', t: '#7e4632', mix: [.92, 1.08], top: 'rock', cell: [9, 7, 4826],
  over(q) { const m = ((q.tx % 4) + 4) % 4, B = ramp('#a8743e'); if (q.h(10) < .4 && m) for (let i = 0; i < 6; i++) { const x = 1 + i * 2 + (q.h(11) * 3 | 0), y = q.y0 + 5 + ((i + q.tx) % 3) + (q.h(12) * 4 | 0); zbR('#6a3a30', x, y + 1, 3, 2); zbR(i % 3 === 2 ? '#4aa088' : '#e88a48', x, y, 2, 2); zbP(i % 3 === 2 ? '#9ae0c0' : '#ffd08a', x, y); }
    zbR(B[2], 0, q.y0, 16, 3); zbR(B[4], 0, q.y0, 16, 1); zbR(B[0], 0, q.y0 + 3, 16, 1); if (!m) { zbR(B[0], 4, q.y0 + 1, 7, q.H - 1); zbR(B[2], 5, q.y0 + 1, 5, q.H - 1); zbR(B[4], 5, q.y0 + 1, 1, q.H - 1); zbR(B[1], 9, q.y0 + 1, 1, q.H - 1); zbR('#5e6478', 4, q.y0 + 3, 7, 2); zbR('#8d95a8', 4, q.y0 + 3, 7, 1); zbP('#e4eaf0', 7, q.y0 + 3); for (let i = 0; i < 3; i++) { zbP(B[3], 3 - i, q.y0 + 6 - i); zbP(B[0], 3 - i, q.y0 + 7 - i); zbP(B[3], 11 + i, q.y0 + 6 - i); zbP(B[0], 11 + i, q.y0 + 7 - i); } } },
  foot(q) { zbRub(q, q.h(13) < .3 ? ramp('#e08848') : q.F.f, .55); },
  props: [[.06, 't', 8, 10, zbDraw('lamp', { G: '#8d95a8', g: '#5e6478', P: '#e8d8b0', p: '#b8a478', r: '#a87a40' })], [.05, 'm', 6, 8, (q, x, y) => { for (let i = 0; i < 4; i++) zbR('#f4ead4', x + i * 2, y + 1, 1, 5); for (let i = 0; i < 7; i++) zbP('#f4ead4', x + i, y + 5 - (i >> 1)); }], [.05, 'm', 8, 9, zbCrack]] });
// 十二神道：白灰牆上的彩繪長卷（祥雲、日月、排隊走的小神），上下兩道彩邊，底下青石裙
const ZB_PIC = [
  ['..ww......', '.wwww.ww..', 'wwBwwwwww.', 'wBwBwwBwww', '.www.wwww.'], ['...yyy....', '..yyYyy...', '..yYYYy.r.', '..yyYyy.rr', '...yyy....'],
  ['..kk...kk.', '..ff...ff.', '.rrrr.gggg', '.rrRr.gGgg', '.rrrr.gggg', '..k.k.k.k.'], ['....g.....', '.g..gg..g.', '.gg.gG.gg.', 'gGgGggGgGg', 'gggggggggg'], ['.rr....rr.', 'rYYr..rYYr', 'rYrYrrYrYr', '.r..YY..r.', '....rr....']];
zbDef('dsxsd', { f: '#7e96a6', t: '#4e7276', mix: [.93, 1.07], top: 'tile',
  face(q, x, y) { const w = q.wx + x; if (y >= q.H - 5) return zbBlock(w, y - q.H + 5, q.ty, 12, 5, q.F.tone, 4830); if (y < 2) return y ? '#3a6a6e' : (w % 6) < 3 ? '#d8604a' : '#f0c868'; if (y === q.H - 6) return '#b8503e'; if (y === q.H - 7) return '#f0c868'; const n = vnoise(w / 6, y / 4 + q.ty * 9, 4831); return n > .74 ? '#b8aa92' : n > .7 ? '#fffaea' : h2(w, y, 4832) > .95 ? '#d8ccb0' : '#eee4cc'; },
  over(q) { const P = { w: '#8ac0c4', B: '#d8f0ec', y: '#e8a840', Y: '#ffe08a', r: '#d0604c', R: '#f0a088', g: '#5a9a7c', G: '#9cd0a4', k: '#4a3a4a', f: '#f4c8a0' }; if (q.h(14) < .8) zbArt(q, ZB_PIC[(q.h(15) * 5) | 0], P, 3, q.y0 + 3); },
  foot(q) { zbRub(q, q.F.f, .2); if (q.h(16) < .15) { zbR('#c8584e', 6, q.yb - 1, 1, 3); zbR('#c8584e', 9, q.yb, 1, 2); zbR('#e8e0d0', 5, q.yb + 2, 6, 1); } },
  props: [[.05, 'm', 8, 9, zbCrack], [.05, 't', 5, 10, zbDrip('#9a8a72', .4)]] });
// 無皋水府：濕亮的圓石，貝殼、水草、滴水；牆腳一線水
zbDef('dsxsf', { f: '#5c8a8c', t: '#46686e', mix: [.9, 1.1], top: 'rock', cell: [8, 6, 4836],
  over(q) { for (let x = 0; x < 16; x++) if (h2(q.wx + x, q.ty, 4837) < .2) zbA('#d8f8f4', .5, x, q.y0 + 2 + (h2(q.wx + x, q.ty, 4838) * 9 | 0), 1, 3); },
  foot(q) { zbPud(q, ZB_WATER, .72); zbMoss(q, ['#3a7a66', '#5aa884', '#a0dcb0'], .35); },
  props: [[.06, 'm', 7, 6, zbDraw('shell', { W: '#ffe8dc', C: '#f0a8a0' })], [.06, 't', 6, 10, zbDrip('#c0f0f0', .55)], [.06, 'b', 7, 9, (q, x, y) => { for (let i = 0; i < 3; i++) for (let j = 0; j < 7 + i % 2 * 2; j++) { const u = x + i * 2 + ((j + i) % 4 < 2 ? 0 : 1); zbP(j % 3 ? '#4a9a72' : '#8ad09a', u, q.yb - j); } }], [.04, 'm', 5, 5, (q, x, y) => { zbR('#4a5a78', x, y + 1, 5, 4); zbR('#8aa0c0', x + 1, y + 1, 3, 3); zbR('#ffffff', x + 2, y + 1, 1, 2); zbP('#f8d8e8', x + 2, y + 2); }]] });
// 帝之下都上兩層：白玉大磚，腰線刻雲紋、嵌一線金
zbDef('jade', { f: '#d4dccc', t: '#c0ccba', mix: [.95, 1.03], top: 'cope',
  face(q, x, y) { const w = q.wx + x, u = ((w % 12) + 12) % 12; if (y >= 4 && y < 10) { const v = y - 4; if (v === 0 || v === 5) return '#dcb858'; const S5 = ['.ggg....gg..', 'g...g..g..g.', 'g.g.g..g.gg.', '.gg..gg..g..'][v - 1]; return S5[u] === 'g' ? '#8ab09a' : '#f2f6ea'; } return zbBlock(w, y < 4 ? y : y - 10, q.ty * 2 + (y > 9 ? 1 : 0), 14, y < 4 ? 4 : 6, q.F.tone, 4840); },
  foot(q) { zbHeap(q, ['#8a9a88', '#c8d4c0', '#f2f6ea'], 2); if (q.h(9) < .22) zbRub(q, q.F.f, .4); },
  props: [[.06, 't', 6, 10, zbDrip('#c0505a', .45)], [.05, 'm', 8, 9, zbCrack], [.06, 'm', 9, 9, (q, x, y) => { zbArt(q, ['..ooooo..', '.oGGGGGo.', 'oGWoooggo', 'oGoddeogo', 'oGoddeogo', 'oGoeddogo', 'oGgoooggo', '.oggggGo.', '..ooooo..'], { G: '#7cc0a0', g: '#4a9078', W: '#d8f8e4' }, x, y); }]] });
// 下都深處：一整面鑄的青銅，回字雷紋，銅綠往下淌
zbDef('bronze', { f: ['#5e9080', '#568878', '#4e8072'], t: ['#4a7468', '#446c62', '#40645c'], pal: (L) => L - 3, mix: [.94, 1.05], top: 'metal',
  face(q, x, y) { const w = q.wx + x, F = q.F.f, u = ((w % 16) + 16) % 16; if (y < 2) return y ? '#8a6a34' : '#e8c468'; if (y >= q.H - 2) return y === q.H - 1 ? F[0] : '#c89c48'; if (u === 15) return F[0]; if (u === 0) return F[3];
    const a = (u - 1) % 7, v = y - 3, b = v - (q.H > 14 ? 1 : 0); if (b >= 0 && b < 7 && a < 6 && u < 15) { const S7 = ['yyyyyy', 'y....y', 'y.yy.y', 'y.y..y', 'y.yyyy', 'y.....', 'yyyyyy'][b]; return S7[a] === 'y' ? '#d8b05a' : F[1]; } return F[2]; },
  over(q) { for (let x = 0; x < 16; x++) if (vnoise((q.wx + x) / 3, q.ty, 4842) > .72) { const n = 3 + (h2(q.wx + x, q.ty, 4843) * 6 | 0); zbA('#8ae0c0', .5, x, q.y0 + 2, 1, n); } },
  foot(q) { zbHeap(q, ['#3a6a5c', '#6ab49a', '#a8e4c8'], 2.4); },
  props: [[.06, 'm', 8, 8, zbDraw('mask', { B: '#d8a848', b: '#a87830', C: '#f8e090', W: '#fff8dc' })], [.05, 'b', 6, 9, zbDraw('ring', { W: '#fff0b0', G: '#e8c060', g: '#a87a34' })], [.05, 't', 6, 10, zbDrip('#c0505a', .4)]] });
// 鴟巢穴：樹枝一根疊一根、縫裡糊泥；插著羽毛、卡著蛋殼
zbDef('nest', { f: '#9a7650', t: '#8a6a48', mix: [.9, 1.1], top: 'twig',
  face(q, x, y) { const w = q.wx + x, wy = y + q.ty * 16, F = q.F.f; let best = null;
    for (let i = 0; i < 3; i++) { const sl = [.35, -.4, .12][i], gap = [7, 9, 5][i], v = wy + w * sl + i * 3, n = Math.floor(v / gap), t = v - n * gap, on = h2(n, Math.floor((w + n * 7) / 19), 4846 + i) < .78; if (on && t < 3) { best = t < 1 ? 4 : t < 2 ? 2 : 0; break; } }
    return best === null ? (h2(w >> 1, wy >> 1, 4849) < .3 ? '#7a6a66' : '#64565a') : best === 4 ? (h2(w >> 3, wy >> 2, 4850) < .5 ? F[4] : F[3]) : F[best]; },
  foot(q) { for (let i = 0; i < 4; i++) if (q.h(80 + i) < .6) { const x = i * 4 + (q.h(84 + i) * 2 | 0), y = q.yb + (q.h(88 + i) * 3 | 0); zbR('#4a3a40', x, y + 1, 6, 1); zbR(i % 2 ? '#c89a64' : '#a87c50', x, y, 6, 1); } if (q.h(9) < .3) zbR('#f0ece0', 6, q.yb + 1, 3, 1); },
  props: [[.06, 'm', 6, 6, zbDraw('feather', { W: '#f0f4f8', C: '#a8b8cc' })], [.06, 'm', 6, 6, zbDraw('feather', { W: '#ffd890', C: '#d88a4a' })], [.06, 'm', 7, 6, (q, x, y) => { zbArt(q, ['.ooooo.', 'oWWoWCo', 'oWoWoCo', 'oWWWCCo', '.oWCCo.', '..ooo..'], { W: '#f4f8f4', C: '#b8d0d0' }, x, y); }], [.05, 't', 5, 10, zbDrip('#f4f0e4', .8)]] });
// 神木的樹洞：直的木紋、年輪的節，刻滿名字；掛布條；牆腳是根
zbDef('hollow', { f: '#c08a54', t: '#a87648', mix: [.94, 1.06], top: 'ring',
  face(q, x, y) { const w = q.wx + x, k = Math.floor(w / 24), kx = k * 24 + 6 + (h2(k, q.ty, 4853) * 11 | 0), ky = q.H * .5, d = Math.hypot((w - kx), (y - ky) * .8), F = q.F.f; if (h2(k, q.ty, 4854) < .5 && d < 6) return d < 1.3 ? F[0] : (d | 0) % 2 ? F[3] : F[1]; const v = w + Math.sin(y / 5 + k) * 1.2 + (h2(k, q.ty, 4854) < .5 && d < 9 ? (w < kx ? -1 : 1) * (9 - d) * .4 : 0); return zbCol(Math.round(v), 5, q.F.tone, 4855, 0); },
  over(q) { if (q.h(17) < .5) { const x = 2 + (q.h(18) * 8 | 0), y = q.y0 + 3 + (q.h(19) * 5 | 0); for (let i = 0; i < 3; i++) { zbR(q.F.f[0], x + i * 2, y + i % 2, 1, 3); if (q.h(20 + i) < .5) zbP(q.F.f[0], x + i * 2 + 1, y + 1); } zbR(q.F.f[4], x, y + 4, 5, 1); } },
  foot(q) { for (let i = 0; i < 3; i++) if (q.h(80 + i) < .6) { const x = 1 + i * 5; zbR(q.F.f[0], x - 1, q.yb - 2, 5, 5); zbR(q.F.f[2], x, q.yb - 3, 3, 5); zbR(q.F.f[4], x, q.yb - 3, 1, 4); } if (q.h(9) < .3) zbArt(q, ZBS.leaf, { R: '#6aa052', S: '#a8d078' }, 9, q.yb - 2); },
  props: [[.06, 't', 6, 11, (q, x) => { zbR('#a83a34', x + 1, q.y0, 4, 9); zbR('#e0604c', x + 1, q.y0, 3, 8); zbR('#ff9a7a', x + 1, q.y0, 1, 8); zbR('#f8e0a0', x + 2, q.y0 + 3, 1, 3); }], [.06, 't', 6, 11, (q, x) => { zbR('#3a6a8a', x + 1, q.y0, 4, 7); zbR('#5a9ac0', x + 1, q.y0, 3, 6); zbR('#a0d8f0', x + 1, q.y0, 1, 6); }], [.05, 'b', 8, 6, (q, x, y) => { for (const [a, b] of [[0, 2], [4, 0]]) { zbArt(q, ['.ooo.', 'oRSSo', 'ooooo', '.oWo.', '.ooo.'], { R: '#d8604a', S: '#f09a70', W: '#fff0dc' }, x + a, y + b); } }]] });
// 冰葬崖：大塊的冰，冰裡封著陪葬的影子；頂上積雪、冰凌一排
const zbFrozen = (q, x, y) => { const k = q.h(43) * 3 | 0; zbA('#2a5478', .42, x, y, 9, 8); zbArt(q, [['..kkkk..', '.kKKKKk.', '.kkkkkk.', '..kKkk..', '.kKkkkk.', '..kkkk..'], ['kkkkkkkk', 'kKKKKKKk', 'kkkYYkkk', 'kKkYYkkk', 'kkkkkkkk'], ['...kk...', '..kKkk..', '.kKkkkk.', '..kkkkkk', '.kk.kk.k']][k], { k: '#4a7a9c', K: '#7aaac4', Y: '#d8b868' }, x, y + 1); zbR('#ffffff', x + 1, y - 1, 3, 1); zbR('#ffffff', x, y, 1, 3); };
zbDef('yug_bei', { soft: 1, f: '#c0e4f2', t: '#84b0c8', mix: [.95, 1.04], top: 'snow',
  face(q, x, y) { const w = q.wx + x, c = zbBlock(w, y, q.ty, 16, 8, q.F.tone, 4858); return c === q.F.tone[0][2] && (w + y) % 11 < 2 ? '#e4f6fc' : c; },
  over(q) { zbIcicle(q, .55); }, foot(q) { zbHeap(q, ZB_SNOW, 5); },
  props: [[.06, 'm', 9, 8, zbFrozen], [.05, 'm', 8, 9, zbCrack], [.05, 'b', 10, 9, zbNiche({ B: '#7aaac4', C: '#e4f6fc' })]] });
// 懸棺壁：青灰的直岩，鑿出岩龕架著一頭船棺；藤蔓
zbDef('yug_dong', { f: '#8a9c84', t: '#66785e', mix: [.92, 1.07], top: 'rock', cell: [7, 11, 4862],
  over(q) { if (q.h(17) < .2) zbVine('#4f8a4c', '#86c066')(q, 1 + (q.h(18) * 9 | 0), 0); },
  foot(q) { zbMoss(q, ZB_MOSS, .5); zbRub(q, q.F.f, .28); },
  props: [[.06, 'm', 14, 10, (q, x, y) => { zbArt(q, ['..eeeeeeeeee..', '.eooooooooooe.', 'eokkkkkkkkkkoe', 'eoookkkkkkoood', 'eoCCooooooBBod', 'eokBCCCCBBbkod', 'eokobbbbbbokod', 'eokkgkkkkgkkod', 'edddddddddddda', 'aaaaaaaaaaaaaa'], { k: '#4a4660', B: '#b88252', b: '#7e5638', C: '#e8b880', g: '#6a4a34' }, x, y); }], [.05, 'm', 8, 9, zbCrack], [.05, 'm', 10, 9, zbNiche({})]] });
// 銅槨：一片片銅板釘在一起，鉚釘一圈；銅綠、鋪首銜環
zbDef('yug_nan', { f: '#cc8a50', t: '#a86c42', mix: [.94, 1.06, .9], top: 'metal',
  face(q, x, y) { const w = q.wx + x, u = ((w % 16) + 16) % 16, T = q.F.tone[(h2(Math.floor(w / 16), q.ty, 4866) * 4) | 0]; if (u === 15 || y === q.H - 1) return T[0]; if (u === 14) return T[1]; if (y === 0 || u === 0) return T[4]; const ry = y === 2 || y === q.H - 4, ry1 = y === 3 || y === q.H - 3; if (ry && (u === 2 || u === 7 || u === 12)) return '#ffe4a8'; if ((ry1 && (u === 2 || u === 7 || u === 12)) || (ry && (u === 3 || u === 8 || u === 13))) return T[0]; return (u + y) % 23 < 2 ? T[3] : T[2]; },
  over(q) { for (let x = 0; x < 16; x++) { const n = vnoise((q.wx + x) / 4, q.ty, 4867); if (n > .62) { const m = (n - .6) * 22 | 0; zbA('#5ac0a0', .72, x, q.y0 + 1, 1, m); zbA('#a8ecd0', .8, x, q.y0 + 1, 1, 1); } } },
  foot(q) { zbHeap(q, ['#3a7a68', '#5ab496', '#a8e8cc'], 2.6); },
  props: [[.06, 'm', 8, 11, (q, x, y) => { zbArt(q, ZBS.mask, { B: '#d8944e', b: '#9a5c34', C: '#ffce84', W: '#fff4d0' }, x, y); zbArt(q, ['oY..yo', 'oY..yo', '.oyyo.', '..oo..'], { Y: '#ffe08a', y: '#b87c3c' }, x + 1, y + 7); }], [.05, 'm', 8, 9, zbCrack], [.05, 'm', 8, 6, (q, x, y) => { const F = q.F.f; zbR(F[0], x, y, 9, 7); zbR(F[3], x, y, 8, 6); zbR(F[4], x, y, 8, 1); zbP(F[0], x + 1, y + 2); zbP(F[0], x + 6, y + 2); zbP(F[0], x + 1, y + 4); zbP(F[0], x + 6, y + 4); }]] });
// 潮間石墓：圓角大石，下半截一道潮痕、藤壺、海星、海帶；牆腳是沙與貝
zbDef('yug_hai', { f: '#a4b2a6', t: '#76887e', mix: [.94, 1.05], top: 'cope',
  face: (q, x, y) => zbBlock(q.wx + x, y, q.ty, 11, 8, q.F.tone, 4870),
  over(q) { for (let x = 0; x < 16; x++) { const n = q.H * .42 + Math.sin((q.wx + x) / 7) * 1.5 | 0; zbA('#3f7a72', .42, x, q.yb - n, 1, n + 1); zbP('#dcead8', x, q.yb - n - 1); } for (let i = 0; i < 4; i++) if (q.h(70 + i) < .42) { const x = i * 4, y = q.yb - 1 - (q.h(74 + i) * 5 | 0); zbR('#5a6a70', x, y - 1, 4, 4); zbR('#f0ece0', x + 1, y - 1, 2, 2); zbR('#c8c4b4', x, y, 1, 1); zbP('#4a4458', x + 1, y); } },
  foot(q) { zbHeap(q, ['#a89468', '#dcc894', '#f4e6bc'], 3.4); if (q.h(9) < .15) zbArt(q, ZBS.shell, { W: '#ffeee4', C: '#f0a8a0' }, 5, q.yb - 3); },
  props: [[.06, 'b', 7, 7, zbDraw('star', { R: '#f07a5c', S: '#ffc09a' })], [.06, 'b', 7, 10, (q, x) => { for (let i = 0; i < 3; i++) for (let j = 0; j < 8 - i; j++) zbR(j % 3 ? '#4a8a5a' : '#8ac47c', x + i * 2 + ((j + i) >> 1) % 2, q.yb - j, 2, 1); }], [.05, 'm', 8, 9, zbCrack]] });
// 殃宅：白粉牆、黑瓦簷、墨色牆裙；圓花窗、乾淨得過頭
zbDef('yangzhai', { f: '#ece6da', t: '#565464', mix: [], top: 'tile', gap: '#6e6a7a',
  face(q, x, y) { const w = q.wx + x; if (y < 2) return y ? '#3a3848' : (w % 4 === 3 ? '#2e2c3a' : w % 4 === 0 ? '#8a889a' : '#6a687a'); if (y >= q.H - 3) return y === q.H - 3 ? '#8a889a' : w % 8 === 7 ? '#3e3c4c' : '#5a586a'; return y === 2 ? '#c8c0b6' : h2(w, y + q.ty * 16, 4874) > .97 ? '#dcd4c6' : y > 7 && vnoise(w / 7, q.ty, 4875) > .7 ? '#ded6ca' : '#f0eade'; },
  foot(q) { zbHeap(q, ['#7e7c8a', '#a8a6b0', '#d0ced4'], 1.6); },
  props: [[.06, 'm', 8, 8, (q, x, y) => { zbArt(q, ['..oooo..', '.okgkgo.', 'okgkgkgo', 'ogkgkgko', 'okgkgkgo', 'ogkgkgko', '.okgkgo.', '..oooo..'], { k: '#3a3444', g: '#a89478' }, x, y); }], [.05, 'm', 9, 9, (q, x, y) => { zbR('#2a2233', x + 1, y - 1, 7, 9); zbR('#f8f2dc', x + 2, y, 5, 7); zbR('#c8463c', x + 3, y + 1, 1, 4); zbR('#c8463c', x + 5, y + 2, 1, 4); zbP('#c8463c', x + 4, y + 3); }], [.05, 't', 6, 10, zbDrip('#a8a094', .4)], [.05, 'm', 8, 6, (q, x, y) => { zbR('#6a4a40', x, y + 4, 9, 1); zbR('#a0745a', x, y + 3, 9, 1); zbArt(q, ['.oo.', 'oWCo', 'oWCo'], { W: '#c8e0d0', C: '#7aa890' }, x + 1, y); zbArt(q, ['.oo.', 'oWCo', 'oWCo'], { W: '#e8c8a0', C: '#b88a60' }, x + 5, y); }]] });
// 蠱巢：一團一團鼓鼓的紫肉壁，嵌著繭、罐、螢光的小菇
zbDef('guchao', { f: '#96588e', t: '#6e4270', mix: [.9, 1.1], top: 'rock', cell: [11, 8, 4878], soft: 1,
  over(q) { for (let i = 0; i < 2; i++) if (q.h(30 + i) < .3) { const x = 3 + i * 8, y = q.y0 + 3 + (q.h(32 + i) * 5 | 0); zbR('#6a3a68', x, y, 3, 3); zbR('#d88cc4', x, y, 2, 2); zbP('#ffd0f0', x, y); } },
  foot(q) { zbPud(q, ['#7a8a34', '#a8b84c', '#eaf49a'], .5); zbHeap(q, ['#5a3458', '#8a5084', '#c080b4'], 2); },
  props: [[.06, 'm', 7, 9, (q, x, y) => { zbArt(q, ['..ooo..', '.oWWWo.', 'oWCWWCo', 'oCWWCWo', 'oWWCWWo', 'oWCWWCo', 'oCWWCco', '.oWCco.', '..ooo..'], { W: '#f8efc8', C: '#d8c890', c: '#b0a068' }, x, y); }], [.06, 'm', 10, 9, zbJar({ B: '#c08a52', b: '#8a5a3a', C: '#f0d8a0' })], [.06, 'b', 8, 7, (q, x, y) => { for (const [a, b] of [[0, 2], [4, 0]]) zbArt(q, ['.ooo.', 'oRSSo', 'ooooo', '.oWo.', '.ooo.'], { R: '#6aa84a', S: '#c0e87a', W: '#f0f8d8' }, x + a, y + b); }], [.05, 't', 6, 10, zbDrip('#d8e060', .6)]] });
// 窮奇洞：黃褐的大圓岩，插著沒點的火把、掛著獸骨、三道爪痕
const zbClaw = (c, l) => (q, x, y) => { for (let i = 0; i < 3; i++) for (let j = 0; j < 7; j++) { zbP(c, x + i * 3 + (j >> 1), y + j + (i === 1 ? -1 : 0)); if (j > 3) zbP(l, x + i * 3 + (j >> 1) + 1, y + j + (i === 1 ? -1 : 0)); } };
zbDef('qiongqi', { f: '#b08c62', t: '#7c6248', mix: [.9, 1.08, .97], top: 'rock', cell: [11, 8, 4882],
  over(q) { if (q.h(17) < .2) zbMoss(q, ['#8a7a3e', '#b8a050', '#e0cc78'], .5); },
  foot(q) { zbRub(q, q.F.f, .6); },
  props: [[.06, 'm', 11, 8, zbClaw('#5a4034', '#e0bc8a')], [.06, 't', 8, 10, (q, x) => { zbR('#6a4a34', x + 3, q.y0, 1, 3); zbArt(q, ZBS.skull, { W: '#fbf2dc', C: '#d8c4a0' }, x + 1, q.y0 + 3); }], [.05, 'm', 5, 10, (q, x, y) => { zbArt(q, ['.oooo', 'oKkKo', 'oKKko', '.ooo.', '.oBo.', 'oGGgo', '.oBo.', '.oBo.', '..o..'], { K: '#6a6068', k: '#443c48', B: '#a8743e', G: '#8d95a8', g: '#5e6478' }, x, y); }], [.05, 'm', 8, 9, zbCrack]] });
// 冰窟：直直的冰柱面，藍得透亮；冰凌、冰裡的魚
zbDef('icecave', { f: '#6cb0d2', t: '#4a88ac', mix: [.88, 1.14, 1.05], top: 'ice',
  face(q, x, y) { const w = q.wx + x, c = zbCol(w, 7, q.F.tone, 4886, 0); return (w + y * 2) % 19 < 2 ? '#d8f4fc' : c; },
  over(q) { zbIcicle(q, .45); }, foot(q) { zbHeap(q, ['#5a9cc0', '#a8d8ec', '#eefaff'], 4); },
  props: [[.06, 'm', 10, 6, (q, x, y) => { zbA('#1e4c74', .4, x - 1, y - 1, 11, 7); zbArt(q, ['...kkkk..k', '.kKKKKkkkk', 'kKwKKKKkk.', '.kKKKkkkkk', '...kkk...k'], { k: '#2e6a90', K: '#7ac0dc', w: '#ffffff' }, x, y); }], [.06, 'm', 9, 8, zbFrozen], [.05, 'm', 8, 9, zbCrack]] });
// 百獸窟：鏽紅的岩，下半截釘一排圓木樁；鐵鍊、獸皮、爪痕
zbDef('baishou', { f: '#b06846', t: '#7c4c38', mix: [.92, 1.08], top: 'rock', cell: [9, 7, 4890],
  over(q) { const W = ramp('#b08450'); for (let i = 0; i < 4; i++) { const x = i * 4, n = 6 + (h2(q.tx * 4 + i, q.ty, 4891) * 2 | 0); zbR(W[0], x, q.yb - n, 4, n + 1); zbR(W[2], x, q.yb - n + 1, 3, n); zbR(W[4], x, q.yb - n + 1, 1, n); zbR(W[3], x, q.yb - n, 3, 1); } zbR(W[0], 0, q.yb - 3, 16, 1); zbR('#e0c088', 0, q.yb - 4, 16, 1); },
  foot(q) { zbHeap(q, ['#7a5a34', '#b88e4c', '#e8c878'], 2.6); if (q.h(9) < .15) zbR('#f4ead0', 5, q.yb + 1, 5, 1); },
  props: [[.06, 't', 11, 8, zbClaw('#5e2e2c', '#e8a078')], [.06, 't', 6, 9, zbRing], [.05, 't', 9, 9, (q, x) => { zbArt(q, ['o.......o', 'oGoooooGo', '.oBBBBCo.', '.oBbBBCo.', '.oBBBbCo.', '.oBbBBCo.', 'oBBooBBCo', 'ooo..oooo'], { G: '#8d95a8', B: '#d89a54', C: '#f4c888', b: '#7a4a34' }, x, q.y0 + 1); }], [.05, 't', 5, 11, (q, x) => { for (let i = 0; i < 4; i++) { zbR('#2a2233', x + 1, q.y0 + i * 2, 3, 3); zbP(i % 2 ? '#c4ccd8' : '#8d95a8', x + 2, q.y0 + i * 2 + 1); } }]] });
// 霧宮：粉灰的牆、紅漆的樑與裙板，紗簾、花窗；霧貼著牆腳
zbDef('wugong', { f: '#dcb8be', t: '#8e4656', mix: [], top: 'tile',
  face(q, x, y) { const w = q.wx + x; if (y < 2) return y ? '#5e2436' : w % 8 === 3 ? '#f4d08a' : '#b04a58'; if (y >= q.H - 3) return y === q.H - 3 ? '#e08a8a' : w % 6 === 5 ? '#6e2c3c' : '#a04454'; return y === 2 ? '#b8949c' : vnoise(w / 9, (y + q.ty * 16) / 3, 4894) > .68 ? '#f0d4d6' : '#e2c0c6'; },
  over(q) { if (((q.tx % 3) + 3) % 3 === 1) { const y = q.y0 + (q.H > 14 ? 4 : 3), n = q.H > 14 ? 8 : 6; zbR('#5e2436', 3, y - 1, 10, n + 1); zbR('#f8e4dc', 4, y, 8, n - 1); for (let i = 0; i < 8; i++) for (let j = 0; j < n - 1; j++) if ((i + j) % 4 === 0 || (i - j + 16) % 4 === 0) zbP('#b04a58', 4 + i, y + j); } },
  foot(q) { for (let x = 0; x < 16; x++) { const n = 1 + vnoise((q.wx + x) / 6, q.ty, 4895) * 4 | 0; zbA('#ffe8ee', .62, x, q.yb + 2 - n, 1, n); } },
  props: [[.06, 't', 9, 11, (q, x) => { for (let i = 0; i < 9; i++) zbA(i % 3 ? '#ffffff' : '#e8a8b4', .78, x + i, q.y0 + 2, 1, 7 + (i * 5) % 3); zbR('#f4d08a', x, q.y0 + 1, 9, 1); }], [.05, 't', 7, 10, zbDraw('lamp', { G: '#f4d08a', g: '#b08a4a', P: '#f8d8d8', p: '#d8a0a8', r: '#c8485a' })], [.05, 't', 6, 10, zbDrip('#c86a7a', .4)]] });
// 黑水盟：黑石大磚磨得發亮，銅水口吐著水，水漬一道
zbDef('hstan', { f: '#5a6478', t: '#444c60', mix: [.9, 1.12], top: 'cope',
  face(q, x, y) { const w = q.wx + x, c = zbBlock(w, y, q.ty, 16, 6, q.F.tone, 4898); return c === q.F.f[2] && (w - y + 160) % 16 < 2 ? q.F.f[3] : c; },
  over(q) { for (let x = 0; x < 16; x++) { const n = 3 + Math.sin((q.wx + x) / 6) * 1.2 | 0; zbA('#3a8a7a', .5, x, q.yb - n, 1, n + 1); } },
  foot(q) { zbPud(q, ['#2e6a68', '#4a9a90', '#b8ecdc'], .66); },
  props: [[.06, 'm', 8, 11, (q, x, y) => { zbR('#5ab4b0', x + 3, y + 5, 2, q.yb - y - 3); zbR('#d0f4ec', x + 3, y + 5, 1, q.yb - y - 3); zbArt(q, ['.oooooo.', 'oCCCBBbo', 'oCoBBobo', 'oBBBBBbo', '.oBkkBo.', '..o..o..'], { B: '#d09450', C: '#f8d088', b: '#8e5c34', k: '#2a2233' }, x, y); }], [.06, 'm', 6, 9, zbRing], [.05, 't', 6, 9, zbVine('#3a7a62', '#6ab488')]] });
// 凍兵道：青藍的磚結著霜，牆上掛凍住的盾、插著斷戟；冰凌、積雪
zbDef('bsxd', { f: ['#6888a8', '#6080a4', '#587a9e', '#587a9e'], t: ['#4c6480', '#48607c', '#445a78', '#445a78'], pal: (L) => L - 1, mix: [.92, 1.08], top: 'snow',
  face: (q, x, y) => zbBlock(q.wx + x, y, q.ty, 10, 5, q.F.tone, 4902),
  over(q) { for (let x = 0; x < 16; x++) for (let y = 0; y < q.H; y++) if (y % 5 === 4 && h2(q.wx + x, q.ty * 16 + y, 4903) < .4) zbP('#d4e8f4', x, q.y0 + y); zbIcicle(q, .42); },
  foot(q) { zbHeap(q, ZB_SNOW, 4.4); },
  props: [[.06, 'm', 8, 9, (q, x, y) => { zbArt(q, ['.oooooo.', 'oBBYYBbo', 'oBYYYYbo', 'oBYooYbo', 'oBYYYYbo', '.oBYYbo.', '..oBbo..', '...oo...'], { B: '#4a5a8a', b: '#34406a', Y: '#c8d4e4' }, x, y); zbR('#ffffff', x + 1, y, 5, 1); }], [.05, 't', 4, 11, (q, x) => { zbR('#6a4a3a', x + 1, q.y0 + 4, 2, 8); zbR('#b08050', x + 1, q.y0 + 4, 1, 8); zbArt(q, ['.oo.', 'oWGo', 'oWGo', '.oo.'], ZBI, x, q.y0 + 1); }], [.06, 'm', 9, 8, zbFrozen], [.05, 'm', 8, 9, zbCrack]] });
// 子神裂口：黑藍的冰，尖尖的冰片；洞裡一對對小紅眼
zbDef('blackice', { f: '#4a6284', t: '#384a68', mix: [.88, 1.16], top: 'ice',
  face(q, x, y) { const w = q.wx + x, p = (w + y) % 14, r = (w - y * 2 + 640) % 22, T = q.F.tone[(h2(Math.floor((w + y) / 14), Math.floor((w - y * 2 + 640) / 22), 4906) * 3) | 0]; return p === 0 ? T[4] : p === 13 ? T[0] : r === 0 ? T[3] : p < 5 ? T[3] : p > 9 ? T[1] : T[2]; },
  over(q) { zbIcicle(q, .25); }, foot(q) { zbHeap(q, ['#3a5478', '#6a90b4', '#c4e4f4'], 3); },
  props: [[.06, 'b', 8, 6, (q, x, y) => { zbArt(q, ['..ooooo.', '.okkkkko', 'okRkkRko', 'okkkkkko', 'okkKKkko', 'dkkkkkkd'], { k: '#1c1a2e', K: '#3a344e', R: '#ff6a5a' }, x, y); }], [.05, 'm', 8, 9, zbCrack], [.06, 'm', 9, 8, zbFrozen]] });
// 塗山狐塚：紅土抹白灰，剝落處露出土；腰上一串狐爪印、朱繩；牆腳紅葉
zbDef('nsatz', { f: '#b4664e', t: '#84483e', mix: [.94, 1.06], top: 'plank',
  face(q, x, y) { const w = q.wx + x, n = vnoise(w / 7, (y + q.ty * 16) / 5, 4910), F = q.F.f; if (y >= q.H - 3) return y === q.H - 3 ? F[4] : w % 7 === 6 ? F[0] : F[1]; if (n < .4) { const e = n > .36; return e ? F[0] : (y + (w >> 3)) % 4 === 3 ? F[1] : F[2]; } return n < .44 ? '#c8a894' : h2(w, y + q.ty * 16, 4911) > .95 ? '#dccab4' : '#f0e2cc'; },
  over(q) { zbR('#a83a34', 0, q.y0, 16, 2); zbR('#e0604c', 0, q.y0, 16, 1); if (q.h(17) < .3) { const x = 3 + (q.h(18) * 8 | 0); zbR('#7a4a3a', x, q.y0 + 2, 1, 6); zbR('#7a4a3a', x + 1, q.y0 + 6, 1, 4); zbP('#a87058', x - 1, q.y0 + 5); zbP('#7a4a3a', x - 1, q.y0 + 6); } },
  foot(q) { for (let i = 0; i < 3; i++) if (q.h(80 + i) < .4) zbArt(q, ZBS.leaf, { R: i % 2 ? '#e08a3a' : '#d04a3c', S: '#ffb870' }, i * 5, q.yb - 2 + i % 2); },
  props: [[.06, 'm', 8, 7, (q, x, y) => { for (const [a, b] of [[0, 3], [5, 0]]) { zbR('#c8584e', x + a, y + b + 2, 3, 2); zbP('#c8584e', x + a - 1, y + b + 1); zbP('#c8584e', x + a + 1, y + b); zbP('#c8584e', x + a + 3, y + b + 1); } }], [.06, 'm', 10, 8, (q, x, y) => { zbArt(q, ['oo......oo', 'oRo....oRo', 'oRRooooRRo', 'oRRRRRRRRo', 'oWoRRRRoWo', '.oWWRRWWo.', '..oWooWo..', '...oooo...'], { R: '#f0944c', W: '#fff6e4' }, x, y); }], [.05, 't', 8, 10, (q, x) => { for (const a of [1, 5]) { zbR('#c83a34', x + a, q.y0 + 1, 1, 6); zbR('#f8e0a0', x + a - 1, q.y0 + 6, 3, 2); zbR('#a83a34', x + a, q.y0 + 8, 1, 2); } }]] });
// 熔道：黑岩一根根柱子，縫裡是紅亮的脈（脈的明暗照舊會動，見 nsaWall）
zbDef('nsald', { f: '#6a5e6e', t: '#4e4454', mix: [.88, 1.1], top: 'rock',
  face(q, x, y) { const w = q.wx + x, i = Math.floor(w / 7), c = zbCol(w, 7, q.F.tone, 4914, 0), j = 3 + (h2(i, q.ty, 4918) * 9 | 0); return c !== q.F.f[0] && (y === j || y === j + 7) ? q.F.f[0] : c !== q.F.f[0] && (y === j + 1 || y === j + 8) ? q.F.f[4] : c; },
  foot(q) { zbRub(q, q.F.f, .5); if (q.h(9) < .5) zbHeap(q, ['#4a424e', '#7a7078', '#a89ea0'], 2); },
  props: [[.05, 'm', 8, 9, zbCrack], [.06, 'm', 6, 9, zbRing], [.05, 'm', 7, 6, (q, x, y) => { zbR(q.F.f[0], x, y, 7, 6); zbR('#e8743a', x + 1, y + 1, 4, 3); zbR('#ffc060', x + 1, y + 1, 2, 2); zbP('#fff0b0', x + 1, y + 1); zbR('#a83a2a', x + 4, y + 3, 2, 2); }]] });
// 千機塔：黃銅板，大小齒輪、銅管；底下一條這一層的顏色
const zbGear = (r, C) => (q, x, y) => zbArt(q, [['.o.o.', 'oWWBo', '.WkB.', 'oBBbo', '.o.o.'], ['.oo.oo.', 'oWWWWBo', 'oWokoBo', '.WkkkB.', 'oWokoBo', 'oBBBBbo', '.oo.oo.'], ['..oWoBo..', '.oWWWBBo.', 'oWWWWBBBo', '.WWoooBB.', 'oWWokoBBo', '.WBoooBb.', 'oWBBBBBbo', '.oBBBbbo.', '..oBobo..']][r - 1], { o: '#4a3038', k: '#2e2230', W: C[4], B: C[2], b: C[1] }, x, y);
zbDef('hwx_t', { f: '#c08a4a', t: '#96683c', mix: [.95, 1.05], top: 'metal',
  face(q, x, y) { const w = q.wx + x, u = ((w % 16) + 16) % 16, T = q.F.tone[(h2(Math.floor(w / 16), q.ty, 4922) * 3) | 0]; if (y >= q.H - 4) return y === q.H - 4 ? T[0] : y === q.H - 3 ? shade(q.tint, 1.25) : y === q.H - 1 ? shade(q.tint, .7) : w % 4 === 1 ? '#f8e0a0' : q.tint; if (u === 15) return T[0]; if (u === 0 || y === 0) return T[4]; if ((y === 2 || y === q.H - 6) && (u === 2 || u === 13)) return '#ffe8b0'; if ((y === 3 || y === q.H - 5) && (u === 2 || u === 13)) return T[0]; return T[2]; },
  over(q) { const n = q.h(30); if (n < .55) zbGear(3, ramp(['#e0b060', '#a8b0c0', '#d88a58'][(q.h(31) * 3) | 0]))(q, 3, q.y0); else if (n < .75) zbGear(2, ramp('#e0b060'))(q, 1 + (q.h(32) * 7 | 0), q.y0 + 1); },
  foot(q) { zbHeap(q, ['#6a4a34', '#a87c48', '#e0b468'], 1.6); if (q.h(9) < .16) zbGear(1, ramp('#d8a050'))(q, 5, q.yb - 1); },
  props: [[.06, 't', 6, 9, (q, x) => { const C = ramp('#c8784a'); zbR(C[0], x, q.y0, 6, q.H - 4); zbR(C[2], x + 1, q.y0, 4, q.H - 4); zbR(C[4], x + 1, q.y0, 1, q.H - 4); zbR(C[0], x - 1, q.y0 + 4, 8, 3); zbR(C[3], x, q.y0 + 4, 6, 2); }], [.06, 't', 8, 8, (q, x) => { zbArt(q, ['..oooo..', '.oWWWCo.', 'oWWoWWCo', 'oWWoWWCo', 'oWWroWCo', 'oWWWWCCo', '.oCCCCo.', '..oooo..'], { W: '#fff6e0', C: '#d8c49c', r: '#d8504a' }, x, q.y0); }]] });
// 廢料井：小白瓷磚，掉了幾塊露出灰泥；生鏽的管、水漬；牆腳一地碎瓷
zbDef('hwx_w', { f: '#dfe4e0', t: '#8e9a9a', mix: [.97, 1.02], top: 'cope',
  face(q, x, y) { const w = q.wx + x, i = Math.floor(w / 5), j = (y / 5) | 0, u = w - i * 5, v = y - j * 5, h = h2(i, j + q.ty * 4, 4924); if (h < .05) return u === 4 || v === 4 ? '#8a9290' : v === 0 ? '#7a8482' : '#a4aaa4'; if (u === 4 || v === 4) return '#c4cecb'; return u === 0 && v === 0 ? '#ffffff' : u === 3 || v === 3 ? '#cdd6d4' : h > .93 ? '#a8d4cc' : '#eef2ee'; },
  foot(q) { zbHeap(q, ['#7a8684', '#b4bebc', '#e4eae8'], 1.8); for (let i = 0; i < 4; i++) if (q.h(80 + i) < .4) { const x = i * 4, y = q.yb + i % 3; zbR('#7a8684', x, y + 1, 4, 1); zbR('#fbfdfb', x, y - 1, 2, 2); zbP('#cdd6d4', x + 2, y); } },
  props: [[.06, 't', 6, 9, (q, x) => { const C = ramp('#b87a5a'); zbR(C[0], x, q.y0, 6, q.H); zbR(C[2], x + 1, q.y0, 4, q.H); zbR(C[4], x + 1, q.y0, 1, q.H); zbR(C[0], x - 1, q.y0 + 5, 8, 3); zbR(C[3], x, q.y0 + 5, 6, 2); }], [.06, 't', 6, 10, zbDrip('#b87a4a', .5)], [.05, 'm', 8, 9, zbCrack], [.05, 'm', 8, 8, (q, x, y) => { zbArt(q, ['.oooooo.', 'okgkgkko', 'okgkgkko', 'okgkgkko', 'okgkgkko', '.oooooo.'], { k: '#34303e', g: '#a4b0b4' }, x, y); }]] });

/* ---------- 把一格畫進 zbB ---------- */
// 牆頂每個像素離最近的邊幾格（×2，尾數 1 是直的那條邊、−1 是磨掉的角）；同一種邊的組合只算一次
const ZB_DIST = new Map();
function zbDist(m, h, top) {
  const key = m * 16 + h; let D = ZB_DIST.get(key); if (D) return D;
  ZB_DIST.set(key, D = new Int16Array(16 * top)); const N = m & 1, E = m & 2, S = m & 4, W = m & 8;
  for (let y = 0; y < top; y++) for (let x = 0; x < 16; x++) {
    let d = 99, v = 0; const to = (n, side) => { if (n < d) { d = n; v = side; } };
    if (N) to(y, 0); to(S ? h - 1 - y : m & 256 ? 18 - y : 99, 0); if (W) to(x, 1); if (E) to(15 - x, 1);
    // 外角磨圓、內角補一塊圓的
    const cr = (cx, cy) => { if (cx < 4 && cy < 4) d = Math.min(d, Math.floor(4.3 - Math.hypot(3.5 - cx, 3.5 - cy))); }, ci = (cx, cy) => to(Math.floor(Math.hypot(cx + .5, cy + .5)), 0);
    if (N && W) cr(x, y); if (N && E) cr(15 - x, y); if (S && W && h > 4) cr(x, h - 1 - y); if (S && E && h > 4) cr(15 - x, h - 1 - y);
    if (m & 128 && !N && !W) ci(x, y); if (m & 16 && !N && !E) ci(15 - x, y);
    D[y * 16 + x] = d < 0 ? -1 : d * 2 + v;
  }
  return D;
}
// m 是四周哪幾邊沒有牆：N1 E2 S4 W8 NE16 SE32 SW64 NW128，SS256 是「再下一格的牆面底下是地」；h 牆頂幾列
const zbSet = (fam) => fam.F.sets[Math.max(0, Math.min(fam.F.sets.length - 1, fam.F.pal(fam.L)))];
const zbQ = { h: (i) => h2(zbQ.tx, zbQ.ty, 4700 + i) };
function zbCompose(fam, tx, ty, m, h, bg) {
  const F = zbSet(fam), q = zbQ, S = m & 4, oy = 8 - h, top = S ? h : h + 16, wx = tx * 16, wy = ty * 16 - h, T = F.T, TF = ZB_TOP[F.top];
  q.F = F; q.tx = tx; q.ty = ty; q.wx = wx; q.L = fam.L; q.tint = fam.tint; q.y0 = h; q.H = 16; if (h < 8) q.H = 16 - h; q.yb = q.y0 + q.H - 1;
  zbB.fill(0); if (bg) zbB.fill(bg, 0, 256);
  if (F.top === 'rock' || F.top === 'snow') zbSeed(wx, wy, 16, top, 6, 5, 4700);
  const D = zbDist(m, h, top), out = zbC('#2a2233'), dk = zbC(F.deep), T0 = T[0];
  for (let y = 0, i = 0; y < top; y++) for (let x = 0; x < 16; x++, i++) {
    const v = D[i], d = v >> 1; if (v < 0) continue;
    if (d > 6) { zbB[i] = d === 7 && (x + y) % 2 ? T0 : dk; continue; }
    zbB[i] = d === 0 ? out : zbC(TF(d, (v & 1 ? wy + y : wx + x) + 9600, T, wx + x, wy + y));
  }
  if (!S) return;
  // 牆面
  const c = F.cell; if (c) zbSeed(wx, ty * 16, 16, q.H, c[0], c[1], c[2]);
  for (let y = 0; y < q.H; y++) for (let x = 0; x < 16; x++) zbB[(q.y0 + y) * 16 + x] = zbC(c ? zbCell(wx + x, ty * 16 + y, c[0], c[1], F.tone) : F.face(q, x, y));
  if (F.over) F.over(q);
  // 小件：一格最多一件；柱子那一格不放
  let r = q.h(0); for (const [p, al, w, ph, fn] of F.props) { if (r < p) { const x = 1 + (q.h(1) * Math.max(0, 15 - w) | 0), y = al === 't' ? q.y0 + 2 : al === 'b' ? q.yb - ph : q.y0 + Math.max(1, (q.H - ph) >> 1); fn(q, x, y); break; } r -= p; }
  // 牆頂壓下來的影子、兩頭的收邊、落到地上的影子
  zbA('#1a1230', .42, 0, q.y0, 16, 1); zbA('#1a1230', .2, 0, q.y0 + 1, 16, 1);
  if (m & 8) { zbR('#2a2233', 0, q.y0, 1, q.H); zbA('#ffffff', .16, 1, q.y0 + 1, 1, q.H - 1); } else if (!(m & 64)) zbA('#1a1230', .3, 0, q.y0, 2, q.H);
  if (m & 2) { zbR('#2a2233', 15, q.y0, 1, q.H); zbA('#1a1230', .26, 13, q.y0, 2, q.H); } else if (!(m & 32)) zbA('#1a1230', .22, 14, q.y0, 2, q.H);
  zbA('#1a1230', .5, 0, q.yb + 1, 16, 1); zbA('#1a1230', .26, 0, q.yb + 2, 16, 1); zbA('#1a1230', .12, 0, q.yb + 3, 16, 1);
  F.foot(q);
}
function zbMask(k, W) {
  const x = k % MW, y = (k / MW) | 0, o = (dx, dy) => x + dx >= 0 && y + dy >= 0 && x + dx < MW && y + dy < MH && !W(k + dy * MW + dx);
  const S = o(0, 1);
  return (o(0, -1) ? 1 : 0) | (o(1, 0) ? 2 : 0) | (S ? 4 : 0) | (o(-1, 0) ? 8 : 0) | (o(1, -1) ? 16 : 0) | (o(1, 1) ? 32 : 0) | (o(-1, 1) ? 64 : 0) | (o(-1, -1) ? 128 : 0) | (!S && o(0, 2) ? 256 : 0);
}

/* ---------- 接法一：每幀畫的牆，一格算一次留著 ---------- */
const ZB_TC = new Map(); let zbMap = null, zbNow = null;
// 8×8 格一塊畫在同一張 canvas 上；牆變了（門開、暗牆推倒）那一塊重畫
function zbChunk(cx, cy, W) {
  const c = mkc(ZBW * 8, ZBH * 8), M = new Uint16Array(64), img = new ImageData(ZBW * 8, ZBH * 8), B = new Uint32Array(img.data.buffer);
  for (let i = 0; i < 64; i++) {
    const x = cx * 8 + (i & 7), y = cy * 8 + (i >> 3), k = y * MW + x; if (x >= MW || y >= MH || !W(k)) continue;
    const m = zbMask(k, W); M[i] = m + 1; if (!(m & 255)) continue;
    zbCompose(zbNow, x, y, m & 255, 8); for (let r = 0; r < ZBH; r++) B.set(zbB.subarray(r * ZBW, r * ZBW + ZBW), ((i >> 3) * ZBH + r) * ZBW * 8 + (i & 7) * ZBW);
  }
  c[1].putImageData(img, 0, 0); return { c: c[0], M };
}
function zbTile(g, sx, sy, tx, ty, k, W) {
  if (zbMap !== GROUND) { zbMap = GROUND; zbNow = zbFam(); ZB_TC.clear(); }
  const m = zbMask(k, W), cx = tx >> 3, cy = ty >> 3, i = (ty & 7) * 8 + (tx & 7), key = cy * 256 + cx;
  if (!(m & 255)) { R(g, zbSet(zbNow).deep, sx, sy - 8, 16, 24); return m; }
  let c = ZB_TC.get(key); if (!c || c.M[i] !== m + 1) ZB_TC.set(key, c = zbChunk(cx, cy, W));
  g.drawImage(c.c, (tx & 7) * ZBW, (ty & 7) * ZBH, ZBW, ZBH, sx, sy - 8, ZBW, ZBH);
  return m;
}
const zbDW = (kk) => OB[kk] === O.DWALL || GR[kk] === G.DROCK, zbNW = (kk) => OB[kk] === O.NSA_TZW || OB[kk] === O.NSA_LDW;
{ const D0 = drawDunWall; drawDunWall = function (g, sx, sy, tx, ty, k) {
  if (window.ZB_OFF) return D0.apply(this, arguments);
  const m = zbTile(g, sx, sy, tx, ty, k, zbDW);
  if (m & 4 && inJk()) for (let i = 0; i < 3; i++) if (h2(tx, ty, 4760 + i) <= .42 && ((NOW / 700 + tx + i) | 0) % 5 === 0) R(g, '#a8d0e4', sx + 3 + i * 5, sy + 9 + ((NOW / 90 | 0) % 5), 1, 2);
}; }
{ const D0 = nsaWall; nsaWall = function (o, sx, sy, tx, ty, k) {
  if (window.ZB_OFF) return D0.apply(this, arguments);
  const m = zbTile(vg, sx, sy, tx, ty, k, zbNW); if (!(m & 4) || o !== O.NSA_LDW || h2(tx, ty, 6156) >= .5) return;
  const vx = 2 + (h2(tx, ty, 6157) * 9 | 0); vg.globalAlpha = .75 + Math.sin(NOW / 400 + tx + ty) * .25;
  for (let i = 0; i < 6; i++) { R(vg, '#d8501a', sx + vx + (i >> 1) - (i > 3 ? 1 : 0), sy + 3 + i * 2, 2, 2); R(vg, i % 2 ? '#ffd070' : '#ff8a3a', sx + vx + (i >> 1) - (i > 3 ? 1 : 0), sy + 3 + i * 2, 1, 2); }
  vg.globalAlpha = 1;
}; }

/* ---------- 接法二：畫在地表的牆，整張圖算進一張圖再疊上去 ---------- */
function zbWallPaint(g, wall, tint) {
  const fam = zbFam(), W = (kk) => OB[kk] === wall, deep = zbC(zbSet(fam).deep), L = []; fam.tint = tint;
  let x0 = MW, y0 = MH, x1 = 0, y1 = 0;
  for (let k = 0; k < MW * MH; k++) { if (!W(k)) continue; const m = zbMask(k, W); if (!m) continue; const x = k % MW, y = (k / MW) | 0; L.push(x, y, m); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; }
  if (!L.length) return;
  const w = (x1 - x0 + 1) * 16, h = (y1 - y0 + 1) * 16 + 3, img = new ImageData(w, h), B = new Uint32Array(img.data.buffer);
  for (let i = 0; i < L.length; i += 3) {
    zbCompose(fam, L[i], L[i + 1], L[i + 2], 3, deep); const o = (L[i + 1] - y0) * 16 * w + (L[i] - x0) * 16;
    for (let y = 0; y < 16; y++) B.set(zbB.subarray(y * 16, y * 16 + 16), o + y * w);
    // 落到地上的 3 列
    if (L[i + 2] & 4) for (let y = 16; y < 19; y++) for (let x = 0; x < 16; x++) { const c = zbB[y * 16 + x]; if (c) B[o + y * w + x] = c; }
  }
  const [c2, g2] = mkc(w, h); g2.putImageData(img, 0, 0); g.drawImage(c2, x0 * 16, y0 * 16);
}
const zbNop = () => {};
{ const S0 = sflPaint; sflPaint = function (g, o) { if (window.ZB_OFF) return S0.apply(this, arguments); S0(g, Object.assign({}, o, { void: zbSet(zbFam()).deep, top: zbNop, face: zbNop })); zbWallPaint(g, o.wall); }; }
{ const H0 = hwxPaint; hwxPaint = function (g, wall, floor, top, face, voidc) { if (window.ZB_OFF) return H0.apply(this, arguments); H0(g, wall, floor, zbNop, zbNop, zbSet(zbFam()).deep); zbWallPaint(g, wall, hwxTint()); }; }
for (const id of ['bsxd1', 'bsxd2', 'bsxd3', 'bsxd4', 'bsxz']) if (MAPS[id]) { const G0 = MAPS[id].ground; MAPS[id].ground = function (g) { G0.apply(this, arguments); if (window.ZB_OFF) return; const c = zbSet(zbFam()).deep; for (let y = 0; y < MH; y++) for (let x = 0, n; x < MW; x += n || 1) { n = 0; while (x + n < MW && OB[K(x + n, y)] === O.BSX_WALL) n++; if (n) R(g, c, x * 16, y * 16, n * 16, 16); } zbWallPaint(g, O.BSX_WALL); }; }
