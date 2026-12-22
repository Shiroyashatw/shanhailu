'use strict';
/* V2-4D 元素來源的畫：四張符、油罐、冰魄的物品圖示（16×16，直接放進 ICON16）；怪的提示框上「怕／不吃」兩個小記號；
 * 瘴澤的沼氣（會動的淡綠氣泡，物件 O.EX_GAS）；丟出去的東西飛過去、落點那一格閃一下；炎州地火口被壓熄時的悶煙。只畫，規則在 elem_src.js。 */
Object.assign(O, { EX_GAS: 8080 });
ODEF[O.EX_GAS] = { n: '沼氣', b: false, s: false, l: 0, t: '泥裡一串一串往上冒的泡，聞著一股臭蛋味。碰到火會炸開。', mini: '#9ac86a' };

/* ---------- 物品圖示（16×16；o 描邊） ---------- */
const EX_ICP = { o: '#1a1410', y: '#e8d48a', Y: '#c8a850', r: '#c8402c', R: '#ff8a3a', f: '#ffd84a', b: '#5aa8f0', B: '#d8f0ff', c: '#bfe6ff', C: '#7fbcd8', t: '#ffe23a', k: '#4a3a2a', K: '#7a5a3a', g: '#b89a5a', w: '#f4f0e6', s: '#8a6a4a' };
const EX_FU_BODY = ['....oooooooo....', '....oyyyyyyo....', '....oyYYYYyo....'];
const EX_FU_TAIL = ['....oyYYYYyo....', '....oyyyyyyo....', '....oyyrryyo....', '....oyyyyyyo....', '....oooooooo....', '................'];
// 一張黃符，中間畫那個元素的記號（六列）
const exFu = (mid) => EX_FU_BODY.concat(mid.map(r => '....oy' + r + 'yo....'), EX_FU_TAIL, ['................']);
const EX_ICONS = {
  ex_fu_fire: exFu(['..r.','.rr.', '.rRr', 'rRfR', 'rffr', '.rr.']),
  ex_fu_ice: exFu(['.c..', 'cCCc', '.CC.', 'cCCc', '.c..', '....']),
  ex_fu_water: exFu(['.b..', '.bb.', 'bBbb', 'bbbb', '.bb.', '....']),
  ex_fu_thunder: exFu(['..t.', '.tt.', 'tttt', '.tt.', '.t..', '....']),
  ex_oil: ['................', '......oooo......', '.....ossso......', '......oKKo......', '....oooooooo....', '...okkkkkkkko...', '..okkKKkkkkkko..', '..okKggKkkkkko..',
    '..okkKKkkkkkko..', '..okkkkkkkkkko..', '..okkkkkkkkkko..', '...okkkkkkkko...', '....oooooooo....', '................', '................', '................'],
  ex_po: ['................', '.......oo.......', '......oBco......', '.....oBccCo.....', '....oBcccCCo....', '...oBccwcCCCo...', '...oBcwwcCCCo...', '..oBcccwcCCCCo..',
    '...occcccCCCo...', '...oCccccCCCo...', '....oCcccCCo....', '.....oCCCCo.....', '......oCCo......', '.......oo.......', '................', '................']
};
for (const id in EX_ICONS) { const [c, g] = mkc(16, 16); PX(g, EX_ICONS[id].map(r => r.padEnd(16, '.').slice(0, 16)), EX_ICP, 0, 0); ICON16.set(id, c); }

/* ---------- 提示框的小記號：怕（紅色裂開的盾）、不吃（灰盾） ---------- */
const EX_MARK_ROWS = {
  weak: [['.######.', '#aa#aaa#', '#aa#aaa#', '#aaa#aa#', '#aa#aaa#', '.#aa#a#.', '..#a##..', '...##...'], { '#': '#ff7a6b', a: '#5a1a14' }],
  imm: [['.######.', '#aaaaaa#', '#abbbba#', '#abbbba#', '#aabbaa#', '.#abba#.', '..#aa#..', '...##...'], { '#': '#cfd8dc', a: '#4a5258', b: '#8a949a' }]
};
const EX_MARK_URL = {};
function exMarkURL(k) {
  if (EX_MARK_URL[k]) return EX_MARK_URL[k];
  const [rows, pal] = EX_MARK_ROWS[k], [c, g] = mkc(16, 16);
  rows.forEach((r, j) => { for (let i = 0; i < 8; i++) if (r[i] !== '.') R(g, pal[r[i]], i * 2, j * 2, 2, 2); });
  return (EX_MARK_URL[k] = c.toDataURL());
}
const EX_ELICO = { fire: 'fire', ice: 'chill', water: 'wet', thunder: 'shock' };   // 元素 → 4A 的狀態小圖

/* ---------- 沼氣：淡綠的氣泡一顆顆往上冒（四格動畫） ---------- */
defObj(O.EX_GAS, 16, 16, 1, 4, (g, v, f) => {
  g.globalAlpha = .45; R(g, '#5a6a2a', 2, 11, 12, 4); R(g, '#7a8a3a', 4, 12, 8, 2);
  g.globalAlpha = .55; R(g, '#b8d88a', 3 + f, 4 - (f % 2), 10 - f, 6); g.globalAlpha = .35; R(g, '#d8f0a8', 1, 7 - f, 14, 4);
  g.globalAlpha = 1;
  for (let i = 0; i < 3; i++) { const y = 12 - ((f + i * 2) % 6) * 2, x = 3 + i * 4 + ((f + i) % 2); R(g, '#cfe8a0', x, y, 2, 2); R(g, '#f0ffd0', x, y, 1, 1); }
});

/* ---------- 一下子的特效：飛過去的符／罐、落點閃一下、沼氣炸開 ---------- */
// f：{ x0, y0, x, y, k, t0 }；t 0–1。fly 的前四成是飛，後六成是落點閃
function exDrawFx(g, f, t) {
  const sx = f.x * 16 - camx, sy = f.y * 16 - camy;
  if (f.k === 'boom') {   // 沼氣炸開：一圈火光往外推
    const r = 6 + t * 34; g.globalAlpha = (1 - t) * .55; R(g, '#ffb040', sx + 8 - r, sy + 8 - r * .7, r * 2, r * 1.4);
    g.globalAlpha = (1 - t) * .8; R(g, '#fff0a0', sx + 8 - r / 2, sy + 8 - r * .35, r, r * .7); g.globalAlpha = 1; return;
  }
  if (t < .4 && f.x0 !== undefined) {   // 飛：從人手上一點一點過去
    const p = t / .4, x = (f.x0 + (f.x - f.x0) * p) * 16 - camx + 6, y = (f.y0 + (f.y - f.y0) * p) * 16 - camy + 4 - Math.sin(p * Math.PI) * 10;
    R(g, OUT, x - 1, y - 1, 5, 5); R(g, f.c || '#e8d48a', x, y, 3, 3); return;
  }
  const a = 1 - (t - .4) / .6; g.globalAlpha = a * .9;   // 落點：白框閃一下
  R(g, f.c || '#ffffff', sx, sy, 16, 2); R(g, f.c || '#ffffff', sx, sy + 14, 16, 2); R(g, f.c || '#ffffff', sx, sy, 2, 16); R(g, f.c || '#ffffff', sx + 14, sy, 2, 16);
  g.globalAlpha = a * .25; R(g, '#ffffff', sx + 2, sy + 2, 12, 12); g.globalAlpha = 1;
}
// 壓熄的地火口：一片暗紅的炭、上頭一縷白煙（快燒回來時炭會一閃一閃）
function exDrawVentOff(g, sx, sy, k, now, soon) {
  elDrawAsh(g, sx, sy, k);
  if (soon && ((now / 220) | 0) % 2) { g.globalAlpha = .7; R(g, '#ff6a2a', sx + 5, sy + 9, 6, 3); g.globalAlpha = 1; }
  const t = (now / 1400 + k * .37) % 1; g.globalAlpha = .5 * (1 - t); R(g, '#e8eef2', sx + 6 + Math.round(Math.sin(t * 6) * 2), sy + 6 - Math.round(t * 12), 3, 3); g.globalAlpha = 1;
}
// 單狐冰湖登記成天生的冰（elem_src.js），湖面本來就畫成冰：不再疊一層 4A 的冰面
{ const D0 = elDrawIce; elDrawIce = function (g, sx, sy, k) { if (CUR_MAP === 'danhu' && !EL_AT.has(k) && EL_NAT.has(k)) return; return D0.apply(this, arguments); }; }
