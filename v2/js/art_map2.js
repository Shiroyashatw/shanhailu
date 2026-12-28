'use strict';
/* V2-B3 地圖面板（第 50 批）：「這一帶」用真的地面與物件縮成的底圖、地名不重複不相疊；「天下」的紙色底圖、霧、地方小圖。
 *   vcArea(g)               render.js bigMapURL 叫：把這張戶外圖的底畫上去。分塊畫、每張圖留著；進圖後趁空先畫好，東西變了只補那幾塊
 *   vcLabels(g, L, sc, me)  render.js bigMapURL 叫：L 是 [字, x, y, 大小, 顏色]，重要的先放
 *   vcWorld(g, G)           worldmap.js worldMapURL 叫：天下圖的底（陸地、海、山、樹、霧）
 *   vcPlace(g, id, x, y)    那個地方的 16×16 小圖
 * 開關 window.VC_OFF：整個畫回原樣。 */

/* ---------- 「這一帶」的底圖 ---------- */
// 一格 16px 縮成 6px：一塊 16×16 格剛好 256 → 96，塊跟塊之間沒有縫
const VC = { W: 672, H: 480, B: 256, D: 96, NX: 7, n: 0 };   // n：畫過幾塊（測試數）
const VC_MAPS = new WeakMap();   // 地表 GROUND（一張圖、一季一份，render.js GCACHE）→ 那張的底圖
let VC_TMP = null, VC_IDLE = 0;
function vcState() {
  const sig = [window.ZA_OFF, window.ZF_OFF, window.ZC_OFF, window.ZD_OFF].map(v => +!!v).join('');   // 屋簷與牆的開關
  let s = VC_MAPS.get(GROUND);
  if (!s || s.sig !== sig) { const [c, g] = mkc(VC.W, VC.H); g.imageSmoothingQuality = 'high'; VC_MAPS.set(GROUND, s = { sig, c, g, ob: OB.slice(), todo: new Set(Array.from({ length: VC.NX * 5 }, (_, i) => i)) }); }
  for (let k = 0; k < MW * MH; k++) if (OB[k] !== s.ob[k]) {   // 多了、少了東西：它碰得到的那幾塊重畫
    s.ob[k] = OB[k]; const x = k % MW, y = (k / MW) | 0;
    for (let by = Math.max(0, y - 10) >> 4; by <= Math.min(MH - 1, y + 2) >> 4; by++) for (let bx = Math.max(0, x - 5) >> 4; bx <= Math.min(MW - 1, x + 5) >> 4; bx++) s.todo.add(by * VC.NX + bx);
  }
  return s;
}
function vcBlock(s) {
  const [i] = s.todo, bx = i % VC.NX, by = (i / VC.NX) | 0; s.todo.delete(i); VC.n++;
  if (!VC_TMP) VC_TMP = mkc(VC.B, VC.B);
  // 借 drawObj 畫：畫布、鏡頭換成這一塊的；夜裡的窗、閃星、描邊、風都不要，畫完換回來
  const old = [vg, camx, camy, NIGHT, SPARKS.length, hintEdge, canGather, WXR.on, AM_F.on];
  try {
    vg = VC_TMP[1]; camx = bx * VC.B; camy = by * VC.B; NIGHT = false; hintEdge = () => 0; canGather = () => false; WXR.on = AM_F.on = 0;
    vg.drawImage(GROUND[0], -camx, -camy);
    for (let y = Math.max(0, by * 16 - 1); y < Math.min(MH, by * 16 + 26); y++) for (let x = Math.max(0, bx * 16 - 5); x < Math.min(MW, bx * 16 + 21); x++) { const k = K(x, y); if (OB[k]) drawObj(OB[k], x, y, k, 0); }
  } finally { [vg, camx, camy, NIGHT, SPARKS.length, hintEdge, canGather, WXR.on, AM_F.on] = old; }
  s.g.drawImage(VC_TMP[0], bx * VC.D, by * VC.D, VC.D, VC.D);
}
// 開著面板時不等：還沒畫的那幾塊先用小地圖的色塊墊著，其餘一幀一點補上再換圖（第 51 批）；沒有面板（測試量圖）一次畫完
let VC_FILL = 0, VC_SWAP = 0;
function vcArea(g) {
  const s = vcState(); if (!PANEL) while (s.todo.size) vcBlock(s);
  if (s.todo.size) { g.drawImage(MINI_BASE, 0, 0, VC.W, VC.H); VC_SWAP = performance.now(); if (!VC_FILL) VC_FILL = requestAnimationFrame(vcFill); }
  g.drawImage(s.c, 0, 0);
}
function vcFill() {
  VC_FILL = 0; const im = PANEL && outdoors() && panelEl.querySelector('img.bigmap:not([alt="天下圖"])'); if (!im) return;
  const s = vcState(), t = performance.now(); while (s.todo.size && performance.now() - t < 12) vcBlock(s);
  if (!s.todo.size || t - VC_SWAP > 400) im.src = bigMapURL();
  if (s.todo.size && !VC_FILL) VC_FILL = requestAnimationFrame(vcFill);
}
function vcWarm() {
  if (VC_IDLE || !window.requestIdleCallback) return;
  VC_IDLE = requestIdleCallback(() => { VC_IDLE = 0; if (window.VC_OFF || !S || !P || !outdoors() || !GROUND.length) return; const s = vcState(); if (s.todo.size) vcBlock(s); else if (!vcWorldStep()) return; vcWarm(); });
}
{ const W0 = ydWarm; ydWarm = function (dl) { W0(dl); if (!ydIdle) vcWarm(); }; }   // 物件的小圖都備好了才輪到底圖

/* ---------- 地名 ---------- */
const VC_NEAR = 12;   // 同一個名字，這幾格以內只寫一次
function vcLabels(g, L, sc, me) {
  const W = g.canvas.width, H = g.canvas.height, box = [[me[0], me[1], me[2] + 2, me[2] + 2]], got = [];
  const rank = (t) => t === '你' ? 99 : /^(目的地|懸賞)|^？$/.test(t) ? 98 : t[0] === '往' ? 13.5 : 0;
  L = L.filter(q => q[0]).map(([t, x, y, size, col]) => ({ t, n: t.replace(/^往(.：|.*・)/, '往'), x, y, size, col, r: Math.max(rank(t), size) })).sort((a, b) => b.r - a.r);   // 大的、要緊的先放
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 3; g.strokeStyle = 'rgba(9,14,18,.9)';
  for (const q of L) {
    if (q.t !== '？' && got.some(o => o.n === q.n && (q.t[0] === '往' || Math.max(Math.abs(o.x - q.x), Math.abs(o.y - q.y)) <= VC_NEAR * sc))) continue;
    g.font = `700 ${q.size}px "Noto Sans TC", sans-serif`; const hw = g.measureText(q.t).width / 2 + 2, hh = q.size / 2 + 1;
    const x = clamp(q.x, hw + 1, W - hw - 1), y0 = clamp(q.y, hh + 1, H - hh - 1), far = q.r > 90 ? 200 : q.r > 13 ? 80 : 24; let y = null;
    for (let d = 0; d <= far && y === null; d += 3) for (const v of [y0 + d, y0 - d]) if (v >= hh + 1 && v <= H - hh - 1 && !box.some(b => Math.abs(b[0] - x) < b[2] + hw && Math.abs(b[1] - v) < b[3] + hh)) { y = v; break; }
    if (y === null) continue;   // 擠不下的次要地名不寫
    box.push([x, y, hw, hh]); got.push(q); g.strokeText(q.t, x, y); g.fillStyle = q.col; g.fillText(q.t, x, y);
  }
}

/* ---------- 「天下」的底圖：半大畫（350×240）再放大兩倍 ---------- */
const VCW = { INK: '#4a3526', PAPER: '#f6ead0', SEA: ['#a4cfd4', '#8fc0ca', '#c8e4e2'], COAST: '#8a6a4a',
  LAND: { xishan: '#e6cd92', beishan: '#dfe9ea', nanshan: '#ecba8e', dongshan: '#bfd79a', kunlun: '#dcb9c2', haine: '#bcdcc0', haiwai: '#d2c2e4' },
  BITS: { xishan: ['hill', 'tree', 'hill'], beishan: ['snow', 'pinew', 'snow'], nanshan: ['maple', 'maple', 'hillr'], dongshan: ['tree', 'tree', 'hillg'], kunlun: ['peak', 'peak', 'hill'], haine: ['reed'], haiwai: ['palm'] } };
const VCW_PAL = { o: '#7a5a42', a: '#c8a066', A: '#a87e4c', w: '#ffffff', s: '#a8bccb', S: '#8096ac', g: '#7cb05a', G: '#56893f', r: '#dc6a3c', R: '#b2482c', p: '#a884a4', P: '#80607e', k: '#8a5c3c', q: '#cc8258', Q: '#a86040', e: '#4f8a72', b: '#6aa8b8' };
const VCW_BIT = {
  hill: ['....ooo.....', '...oaaAo....', '..oaaaaAooo.', '.oaaaaAAoaAo', 'oaaaaaAAoaAA'], hillg: ['....ooo.....', '...oggGo....', '..oggggGooo.', '.oggggGGogGo', 'ogggggGGogGG'], hillr: ['....oo......', '...oqQo.....', '..oqqqQo.oo.', '.oqqqqQQoqQo', 'oqqqqqQQoqQQ'],
  peak: ['.....o......', '....owo.....', '....owso.o..', '...owwsoowo.', '...oppPoppPo', '..opppPPopPP', '.oppppPPPpPP', 'opppppPPPpPP'], snow: ['.....o......', '....owo.....', '...owwso.o..', '..owwwssowo.', '.owwwwssowso', 'owwwwsssSwss'],
  tree: ['..ooo..', '.oggGo.', 'ogggGGo', 'oggGGGo', '.ooooo.', '...k...', '...k...'], maple: ['..ooo..', '.orrRo.', 'orrrRRo', 'orrRRRo', '.ooooo.', '...k...', '...k...'],
  pinew: ['...o...', '..owo..', '.owwso.', '..oeo..', '.owweo.', 'oweeeeo', '...k...'], reed: ['.e..e..', '.e.e.e.', 'e.ee.e.', '.eeee..'], palm: ['.gg.gg.', 'g.gkg.g', '...k...', '..k....', '..k....'],
  wave: ['.bb...bb.', 'b..bbb..b'], boat: ['....o....', '....wo...', '...wwwo..', '..wwwwo..', '....k....', 'okkkkkkko', '.okkkkko.'], fish: ['....o......', '..ooSoo..o.', '.oSSSSSooSo', 'owSSSSSSSo.', '.oowwwoo.oo']
};
let VCW_BASE = null, VCW_GEN = null, VCW_FOG = null;
const vcSeaN = (id) => /haine|haiwai/.test(regionOf(id));
function vcNoise(x, y, s, z) { x /= z; y /= z; const a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b, l = (p, q, t) => p + (q - p) * t; return l(l(h2(a, b, s), h2(a + 1, b, s), u), l(h2(a, b + 1, s), h2(a + 1, b + 1, s), u), v) - .5; }
function vcSeg(x, y, A, B) { const dx = B[0] - A[0], dy = B[1] - A[1], t = clamp(((x - A[0]) * dx + (y - A[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(x - A[0] - dx * t, y - A[1] - dy * t); }
const vcHex = (c) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
// 整張要算十幾萬點：幾列幾列算，進圖後趁空先算好；還沒算完就打開的一次算到底
function* vcWorldGen() {
  const ids = Object.keys(WM.POS).filter(id => MAPS[id] && MAPS[id].out), N = ids.map(id => { const [x, y] = wmXY(id); return { id, x: x / 2, y: y / 2, r: regionOf(id), sea: vcSeaN(id) }; }), at = Object.fromEntries(N.map(n => [n.id, n]));
  const segs = [], on = new Set(); for (const n of N) for (const e of MAPS[n.id].exits || []) if (at[e.to]) { segs.push([[n.x, n.y], [at[e.to].x, at[e.to].y]]); on.add(n.id); on.add(e.to); }
  for (const n of N) if (n.sea) on.add(n.id);
  const [c, g] = mkc(350, 240), im = g.createImageData(350, 240), near = new Uint8Array(350 * 240), land = new Uint8Array(350 * 240), dist = new Uint8Array(350 * 240);
  for (let y = 0; y < 240; y++) { if (y % 6 === 5) yield; for (let x = 0; x < 350; x++) {
    const i = y * 350 + x, w = vcNoise(x, y, 5030, 22) * 26 + vcNoise(x, y, 5031, 7) * 8, X = x + vcNoise(x, y, 5032, 16) * 14, Y = y + vcNoise(x, y, 5033, 16) * 14; let b = 1e9, d = 1e9, f = 1e9, u = 1e9;
    N.forEach((n, j) => { const q = Math.hypot((X - n.x) * .75, Y - n.y); if (on.has(n.id) && q < f) { f = q; near[i] = j; } if (q < b) { b = q; dist[i] = j; } if (n.sea) u = Math.min(u, q); else d = Math.min(d, q - 8); });   // near：霧跟著哪個地方散；dist：這塊地算哪一區
    if (Math.abs(u - d - 8) < 5) d = 99; else if (N[dist[i]].sea) d = b + (N[dist[i]].r === 'haine' ? 5 : 11);   // 海內、海外是島，跟岸上隔一道水
    else if (d + w >= 27) for (const [A, B] of segs) d = Math.min(d, vcSeg(x, y, A, B));
    land[i] = d + w < 27 ? 1 : 0;
  } }
  const LC = Object.fromEntries(Object.entries(VCW.LAND).map(([k, v]) => [k, [v, shade(v, .93), shade(v, .84)].map(vcHex)])), SC = VCW.SEA.map(vcHex), CO = vcHex(VCW.COAST), L = (x, y) => x < 0 || y < 0 || x > 349 || y > 239 ? -1 : land[y * 350 + x];
  const dr = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let y = 0; y < 240; y++) { if (y % 12 === 11) yield; for (let x = 0; x < 350; x++) {
    const i = y * 350 + x; let q;
    if (land[i]) {   // 岸邊一圈墨線；兩區交界一條淡線；地上零星的點
      const T = LC[N[dist[i]].r]; q = dr.some(([a, b]) => L(x + a, y + b) === 0) ? CO : x < 349 && y < 239 && [i + 1, i + 350].some(j => land[j] && N[dist[j]].r !== N[dist[i]].r) && (x + y) % 4 < 2 ? T[2] : h2(x, y, 5034) < .025 ? T[2] : vcNoise(x, y, 5035, 18) > .14 ? T[1] : T[0];
    } else q = dr.some(([a, b]) => L(x + a * 2, y + b * 2) === 1 || L(x + a * 3, y + b * 3) === 1) ? SC[2] : vcNoise(x, y, 5036, 26) > .16 ? SC[1] : SC[0];
    im.data.set([q[0], q[1], q[2], 255], i * 4);
  } }
  g.putImageData(im, 0, 0);
  // 山、樹、船：避開牌子，疊到先放的就不放
  const used = N.map(n => [n.x - 28, n.y - 9, n.x + 23, n.y + 9]), bit = (n, x, y, all) => { const b = VCW_BIT[n], w = b[0].length, h = b.length; if (x < 2 || y < 2 || x + w > 348 || y + h > 226 || used.some(u => x < u[2] + 2 && x + w > u[0] - 2 && y < u[3] + 2 && y + h > u[1] - 2)) return; for (const [a, d] of [[0, 0], [w, 0], [0, h], [w, h]]) if (land[(y + d) * 350 + x + a] !== all) return; used.push([x, y, x + w, y + h]); PX(g, b, VCW_PAL, x, y); };
  for (const [n, x, y] of [['boat', 262, 196], ['fish', 300, 176], ['boat', 12, 100], ['fish', 318, 212]]) bit(n, x, y, 0);
  for (let y = 0; y < 26; y++) for (let x = 0; x < 28; x++) {
    const px = x * 13 + ((h2(x, y, 5040) * 9) | 0) - 2, py = y * 9 + ((h2(x, y, 5041) * 6) | 0) - 2, i = clamp(py, 0, 239) * 350 + clamp(px, 0, 349);
    if (land[i]) { const B = VCW.BITS[N[dist[i]].r]; if (h2(x, y, 5042) < .72) bit(B[(h2(x, y, 5043) * B.length) | 0], px, py, 1); } else if (h2(x, y, 5042) < .3) bit('wave', px, py, 0);
  }
  VCW_BASE = { c, near, N, on };
}
const vcWorldStep = () => !VCW_BASE && !(VCW_GEN || (VCW_GEN = vcWorldGen())).next().done;
function vcWorld(g, G) {
  while (vcWorldStep()); const B = VCW_BASE, show = new Set(G.nodes.map(n => n.id)), key = [...show].sort().join();
  if (!VCW_FOG || VCW_FOG.key !== key) {   // 還沒聽說過的地方：淡淡的霧，邊上一點一點散開
    const [c, f] = mkc(350, 240), im = f.createImageData(350, 240), S1 = G.nodes.map(n => [n.x / 2, n.y / 2]), all = [...B.on].every(id => show.has(id));   // 全都知道了就沒有霧
    if (!all) for (let y = 0; y < 240; y++) for (let x = 0; x < 350; x++) {
      const i = y * 350 + x, R0 = show.has(B.N[B.near[i]].id) ? 40 : 22; let d = 1e9; for (const [a, b] of S1) d = Math.min(d, Math.hypot((x - a) * .7, y - b)); d += vcNoise(x, y, 5050, 12) * 12; if (d < R0 || (d < R0 + 6 && (x + y) % 2)) continue;
      const v = Math.sin(y / 5 + vcNoise(x, y, 5051, 30) * 9) + vcNoise(x, y, 5052, 20) * 2.4; im.data.set(v > .9 ? [255, 252, 244, 232] : v < -1 ? [226, 218, 204, 226] : [240, 233, 220, 228], i * 4);
    }
    f.putImageData(im, 0, 0); VCW_FOG = { key, c };
  }
  g.imageSmoothingEnabled = false; g.drawImage(B.c, 0, 0, 700, 480); g.drawImage(VCW_FOG.c, 0, 0, 700, 480); g.imageSmoothingEnabled = true;
}

/* ---------- 每個地方一張 16×16 小圖（畫筆是 icons_cute1.js 的 eaPen） ---------- */
const VC_PIC = {
  // 灰窯原：圓窯，火口亮著
  wild: (p) => p.b(10, 1, 3, 5, 'k').o().clip(0, 14).e(8, 10, 6.5, 7, 'm').clip().o().d('m1', '3,7x3 8,6x4 3,10x2 12,10x2').clip(0, 14).E(8, 12.5, 3, 3.6, 'D').E(8, 13.4, 2, 2.8, 'o').clip().d('y', '7,12x2 7,13x2').f(),
  // 官道西段：關牆與門洞
  guandao: (p) => p.b(1, 5, 14, 9, 's').b(1, 3, 3, 2, 's').b(6, 3, 4, 2, 's').b(12, 3, 3, 2, 's').o().clip(0, 14).E(8, 12, 3, 4, 'K').clip().d('s1', '3,7x2 11,8x2 2,10x2').f(),
  // 鎮西城：白虎
  zhenxi: (p) => p.e(3.5, 4, 2, 2, 'W').e(12.5, 4, 2, 2, 'W').e(8, 8.6, 6.2, 5.6, 'W').o().d('n', '7,3x2 8,4 3,8x2 11,8x2 3,10x2 11,10x2').eye(5, 7).eye(9, 7).d('P', '7,10x2 3,4 12,4').d('D', '6,12 9,12').f(),
  // 鎮西北郊：枯柳
  xibei: (p) => p.b(7, 6, 3, 8, 'K').L(8, 6, 4, 2, 'K').L(9, 6, 13, 3, 'K').L(8, 5, 8, 1, 'K').o().d('u', '3,3y6 5,4y4 12,4y6 14,4y4 10,2y3').f().e(8, 14.4, 6, 1.4, 'y').f(),
  // 瘴澤：大蟾
  zhangze: (p) => p.e(8, 10, 6.8, 4.6, 'g').e(4, 5, 2.4, 2.3, 'g').e(12, 5, 2.4, 2.3, 'g').o().E(4, 5, 1.4, 1.4, 'y').E(12, 5, 1.4, 1.4, 'y').d('D', '4,4y2 11,4y2 4,9 5,10x6 11,9').d('G', '3,12 12,12 8,7').f(),
  // 南荒：地上的紅裂口
  nanhuang: (p) => p.e(8, 9, 7, 5.6, 'c').o().L(3, 12, 7, 9, 'r1').L(7, 9, 8, 6, 'r1').L(8, 6, 12, 5, 'r1').L(4, 12, 8, 9, 'r').L(8, 9, 9, 6, 'r').L(9, 7, 12, 6, 'r').d('o', '7,9 8,7 5,11').d('k', '3,8x2 11,10x2 6,13x2').f(),
  // 腐骨沼：沼裡一副彎骨
  fuzhao: (p) => p.e(8, 12.4, 7, 2.8, 't').o().tube([[3, 12], [3, 7], [6, 4]], .9, 'w').tube([[7, 12], [7, 6], [9.6, 3]], .9, 'w').tube([[11, 12], [11, 8], [13.4, 5]], .9, 'w').o().d('t4', '2,13x3 9,13x4').f(),
  // 前線：破曉的營旗
  front: (p) => p.b(3, 1, 2, 14, 'k').o().b(5, 2, 9, 7, 'r').o().E(9, 5.5, 2.2, 2.2, 'y').d('r1', '13,5').f().e(5, 14.6, 4.4, 1.2, 'u').f(),
  // 廢廟群：破角的廟
  miaoqun: (p) => p.b(3, 7, 10, 7, 'c').o().clip(1, 8).e(8, 8, 7.8, 5.4, 't').clip().d('G', '1,7x14').o().b(6, 9, 4, 5, 'K').d('r', '4,9y5 11,9y5').f().b(1, 14, 14, 1, 's').f(),
  // 扶桑坡：掛著太陽的神木
  fusang: (p) => p.b(7, 8, 2, 7, 'k').o().e(4.4, 7, 3.6, 3, 'g').e(11.6, 7, 3.6, 3, 'g').e(8, 5, 4.4, 3.8, 'g').o().E(8, 5, 2.4, 2.4, 'o').E(8, 5, 1.5, 1.5, 'y').d('o', '3,7 12,7').f(),
  // 鎮東城：青龍
  zhendong: (p) => p.d('y', '3,0 4,1 4,2 12,0 11,1 11,2').o().e(8, 7, 5.6, 4.6, 't').o().e(8, 11, 4, 3, 't').o().eye(4, 6).eye(10, 6).d('D', '6,11 9,11').d('y', '7,3x2 7,5x2').d('t4', '5,4x2').f().d('y', '1,10 2,11 14,10 13,11').f(),
  // 單狐與冰牆：一堵冰牆
  danhu: (p) => p.b(1, 5, 4, 9, 'S').b(6, 2, 4, 12, 'S').b(11, 4, 4, 10, 'S').o().d('W', '2,6y4 7,3y5 12,5y3').d('b', '3,11y2 8,10y3 13,9y3').f().e(8, 14.4, 7.4, 1.5, 'W').f(),
  // 鎮北城：玄武
  zhenbei: (p) => p.e(2.8, 13, 1.8, 1.6, 'l').e(10, 13, 1.8, 1.6, 'l').e(13, 8, 2.6, 2.6, 'l').o().clip(0, 13).e(6.6, 11, 6, 7, 'n').clip().o().d('b3', '6,6x2 6,7x2 3,9x2 3,10x2 9,9x2 9,10x2 6,11x2').d('D', '13,7y2').d('P', '14,9').f(),
  // 寒淵：六角冰花
  hanyuan: (p) => p.E(8, 8, 7.4, 7.4, 'n').o().L(8, 2, 8, 14, 'W').L(3, 5, 13, 11, 'W').L(3, 11, 13, 5, 'W').d('S', '7,3 9,3 7,13 9,13 3,7 5,5 13,7 11,5 3,9 5,11 13,9 11,11').f(),
  // 崑崙丘：入雲的玉峰
  kunlun: (p) => p.L(8, 1, 1, 13, 'p').L(8, 1, 15, 13, 'p').d('p', '7,2x3 6,3x5 6,4x5 5,5x7 5,6x7 4,7x9 3,8x11 3,9x11 2,10x13 2,11x13 1,12x15 1,13x15').d('p1', '10,5x2 10,6x2 10,7x3 10,8x4 9,9x5 9,10x6 8,11x7 8,12x8').d('W', '8,1 7,2x3 6,3x5 6,4x2 9,4x2 5,5 8,5').o().e(3, 13.6, 3, 1.7, 'W').e(12, 14, 3.6, 1.6, 'W').o(),
  // 三危：青鳥
  sanwei: (p) => p.L(12, 9, 15, 4, 'b').L(12, 10, 15, 7, 'b').e(9, 9.6, 4.6, 3.6, 'b').e(4.8, 5.6, 3, 2.8, 'b').o().e(10, 9, 2.8, 2, 'n').f().eye(4, 5).d('y', '0,6x2 1,7 8,13y2 10,13y2').d('r', '5,1y2 6,2').f(),
  // 青丘：狐
  qingqiu: (p) => p.d('o', '2,1 2,2x2 2,3x3 13,1 12,2x2 11,3x3').e(8, 8, 6.4, 5, 'o').e(8, 11, 3.4, 3.4, 'o').o().E(4.6, 10.4, 2.4, 1.8, 'W').E(11.4, 10.4, 2.4, 1.8, 'W').E(8, 12, 2, 1.8, 'W').d('D', '4,7x2 10,7x2 7,11x2').d('r', '7,5x2').f(),
  // 甘淵：射日的弓
  ganyuan: (p) => p.E(5.5, 8, 5.2, 5.2, 'o').E(5.5, 8, 4, 4, 'y').f().L(8, 0, 12, 3, 'k').L(12, 3, 13, 8, 'k').L(13, 8, 12, 12, 'k').L(12, 12, 8, 15, 'k').L(9, 0, 13, 3, 'K').L(13, 12, 9, 15, 'K').o().L(8, 1, 8, 14, 'W').L(3, 8, 15, 8, 'r').d('s', '14,7 14,9 15,8').d('W', '2,7 2,9 1,8').f(),
  // 炎州：火山
  yanzhou: (p) => p.d('m1', '6,5x5 5,6x7 5,7x7 4,8x9 4,9x9 3,10x11 3,11x11 2,12x13 1,13x14').d('K', '10,6x2 10,7x2 11,8x2 11,9x2 12,10x2 12,11x2 13,12x2 13,13x2').o().E(8.5, 5, 2.4, 1.4, 'o').d('r', '6,6y3 7,6y5 10,6y4').d('o', '8,6y6 9,6y3').d('y', '8,5x2 8,7y2').f().d('o', '5,1 12,2 8,0y3').d('y', '10,0y2 7,2').f(),
  // 鎮南城：朱雀
  zhennan: (p) => p.d('y', '7,0y2 9,0y2').e(3, 6, 2.4, 4.6, 'o', -30).e(13, 6, 2.4, 4.6, 'o', 30).d('y', '5,12y3 7,13y3 8,13y3 10,12y3').o().e(8, 8.4, 4, 5, 'r').o().eye(5, 6).eye(9, 6).d('y', '7,8x2 7,9').d('r4', '6,11 9,11 7,12x2').f(),
  // 黑水渡：烏篷船
  heishui: (p) => p.clip(3, 10).e(8, 9, 4.4, 4.8, 'u').clip().o().clip(9, 13).e(8, 8, 7.6, 5, 'K').clip().o().d('o', '13,5y2').d('k', '13,3y2').d('y', '5,6y3 8,5y4 11,6y3').f().d('b', '0,14x4 6,14x4 12,14x4 3,15x3 9,15x3').f(),
  // 奇肱國：齒輪
  qigong: (p) => p.b(7, 0, 3, 16, 's').b(0, 7, 16, 3, 's').b(2, 2, 3, 3, 's').b(11, 2, 3, 3, 's').b(2, 11, 3, 3, 's').b(11, 11, 3, 3, 's').e(8.2, 8.4, 5.6, 5.6, 's').o().e(8.2, 8.4, 3.6, 3.6, 'y').o().E(8.2, 8.4, 1.3, 1.3, 'D').f(),
  // 三身國：一個身子三張臉
  sanshen: (p) => p.clip(9, 15).e(8, 14, 6, 5, 'p').clip().o().e(3.6, 6.4, 2.7, 3, 'c').o().e(12.4, 6.4, 2.7, 3, 'c').o().e(8, 5.6, 3.4, 3.8, 'c').o().d('D', '6,5 9,5 2,6 13,6').d('K', '6,1x4 5,2x6').d('r', '7,8x2').f(),
  // 招搖鎮：海螺
  zhaoyao: (p) => p.e(9, 9, 5.8, 5, 'P').e(4.6, 5.4, 3, 2.6, 'P').e(2.8, 3, 1.6, 1.4, 'P').o().E(11, 10.4, 2.8, 2.6, 'c').E(11.4, 10.8, 1.6, 1.4, 'm').d('P1', '4,8 5,7 6,6 7,5 7,12 8,10 8,7').d('W', '8,5x2 4,4').f(),
  // 溪口村：茅屋
  xikou: (p) => p.b(3, 8, 10, 6, 'c').o().b(6, 10, 4, 4, 'k').f().clip(2, 9).e(8, 9, 7.6, 6.4, 'y').clip().o().d('y1', '4,6 6,4 8,6 10,5 12,7').d('g', '1,14x3 12,14x3').f(),
  // 西山道：路牌
  xishan: (p) => p.b(7, 1, 2, 14, 'K').o().b(3, 2, 10, 4, 'k').d('k', '13,3y2 14,4').o().b(4, 8, 9, 4, 'u').d('u', '3,9y2').o().d('w', '5,4x6 6,10x5').f().e(8, 15, 4, 1, 'g').f()
};
const VC_PICC = {};
function vcPlace(g, id, x, y) { if (VC_PIC[id]) g.drawImage(VC_PICC[id] || (VC_PICC[id] = VC_PIC[id](new eaPen()).cv()), x, y); }
