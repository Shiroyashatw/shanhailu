'use strict';
/* V2-8J 七個非人種族的畫（毛民是 8O 加的）（look.race；沒有、human、認不得的代號＝人族，照原本畫）。
 * 地圖小人：art_char.js 的 chMake 在四個地方叫 xjrUnder（身體後面）、xjrMid（身體與頭之間）、xjrTop（頭畫完）、xjrOver（背面，最上層）；
 *   夸父的高與寬在 chMake 裡（xjrTall）。頭像：art_bust.js 的 bustCanvas 叫 xjrBustUnder／xjrBustMid／xjrBustTop。
 * 給別人用：
 *   xjrPreview(race, sc = 4, dir = 0, look) → 小人的 dataURL（16×22 放大 sc 倍；dir 0 正 1 背 2 側；不給 look 用 XJR_SAMPLE）
 *   xjrSample(race) → 那一族的預設 look（頭像：bustURL(xjrSample(race), 'smile', 3)）
 *   xjrSkin(look) → 膚色；xjrHairOf(race) → 固定的髮色，沒有就 null；xjrDy(look) → 頭比一般人高幾格 */

const XJR = { fox: 1, kuafu: 1, baimin: 1, yanhuo: 1, yumin: 1, qigong: 1, maomin: 1 };
const xjrOf = (look) => look && XJR[look.race] ? look.race : '';
const XJR_HAIR = { baimin: '#f0f4fc', yanhuo: '#e0482a' }, XJR_ASH = '#f0b890';   // XJR_ASH：厭火的老人（或禁術白了頭）火燒淡了
const xjrHairOf = (race) => XJR_HAIR[race] || null;
// 毛民的髮色只有褐、栗、灰白：別的顏色照最接近的一種（淺的灰的歸灰白）
const XJR_MAO = ['#7e5636', '#a8562e', '#c4bcb0'];
function xjrMao(hair) {
  const c = rgb(bstHex(hair, XJR_MAO[0])), d = (h) => rgb(h).reduce((s, v, i) => s + (v - c[i]) ** 2, 0), gray = Math.max(...c) - Math.min(...c) < 40 && Math.max(...c) > 110;
  return gray ? XJR_MAO[2] : d(XJR_MAO[0]) <= d(XJR_MAO[1]) ? XJR_MAO[0] : XJR_MAO[1];
}
const XJR_MANE = new Map();
function xjrMane(hair) { let m = XJR_MANE.get(hair); if (!m) { const [d, c, l] = caTone(chMix(hair, hair === XJR_MAO[2] ? '#fff2dc' : '#f0a030', .3)); XJR_MANE.set(hair, m = { o: OUT, l: chMix(l, '#ffe8a8', .35), m: c, d }); } return m; }
// 固定髮色的三階照種族定，不走 caTone 的公式（白髮的影要淡藍、火苗的亮要黃）
CA_TONE.set(XJR_HAIR.baimin, ['#b2c8e6', XJR_HAIR.baimin, '#ffffff']);
CA_TONE.set(XJR_HAIR.yanhuo, ['#a82a22', XJR_HAIR.yanhuo, '#ff7a34']);
CA_TONE.set(XJR_ASH, ['#c87a5a', XJR_ASH, '#fff0c8']);
// 火苗由下往上：紅、橙、黃（暗／中／亮）；後三個是淡的
const XJR_FIRE = [['#a82a22', '#e0482a', '#ff7a34'], ['#d4501f', '#f57c2c', '#ffb040'], ['#f08a2a', '#ffc23e', '#fff0a0'], ['#c87a5a', '#f0b890', '#ffd8b0'], ['#dc9468', '#f8cc98', '#ffe8bc'], ['#f0b478', '#ffe4a8', '#fffbe0']];
const XJR_BU = ['#3f78ac', '#6cb0dc', '#c4e6f6'], XJR_CO = ['#c4503c', '#f07a58'], XJR_WING = ['#c6d4ea', '#fbf7ec'];

function xjrSkin(look) {
  const s = SKIN[look.skin || 0], r = look.race;
  return r === 'baimin' ? chMix(s, '#fff0ea', .6) : r === 'yanhuo' ? chMix(s, '#c05a2c', .62) : s;
}
const xjrFist = (look) => look.race === 'qigong' ? QG_CU[3] : xjrSkin(look);   // 握東西的手：奇肱人是機關手
function xjrSleeve(look) { return look.race === 'qigong' ? QG_CU[2] : look.body === 'bare' ? xjrSkin(look) : look.cloth || '#888'; }
const xjrTall = (look) => look.race !== 'kuafu' ? 0 : look.kid ? 2 : 3;
const xjrDy = (look) => -xjrTall(look);
function xjrLook(look) {
  const r = look.race;
  if (r === 'baimin') return Object.assign({}, look, { hair: XJR_HAIR.baimin, brow: 'thick' });
  if (r === 'maomin') return Object.assign({}, look, { hair: xjrMao(look.hair) });
  if (r === 'yanhuo') { const h = bstHex(look.hair, ''); return Object.assign({}, look, { hair: h && bstLum(h) > .5 && Math.max(...rgb(h)) - Math.min(...rgb(h)) < 40 ? XJR_ASH : XJR_HAIR.yanhuo }); }
  return look;
}
// 狐毛：跟著髮色，深的往橘紅靠，淺髮就是白狐
const XJR_FURC = new Map();
function xjrFur(look) {
  const h = bstHex(look.hair, '#3a2a22'); let f = XJR_FURC.get(h);
  if (!f) { const t = caTone(bstLum(h) > .5 ? h : chMix(h, '#e8843a', .68)); XJR_FURC.set(h, f = { a: t[1], A: t[0], i: t[2], t: '#fff6e4', T: '#e6d2bc', p: '#f0a0a0', o: OUT }); }
  return f;
}
const XJR_HATS = /^(helmet|hat|douli|cap|futou|kerchief|furcap|turban|hood|nuo|crown)$/, XJR_BALD = /^(bald|beard|tonsure)$/;

/* ---------- 地圖小人的零件（字母：狐 a/A/i 毛、t/T 尾尖、p 耳內；羽 w/W、b/B/c 藍、r/R 珊瑚；機關 C/c/h 銅、P 青綠、M 鋼） ---------- */
const XJR_G = {
  ear: ['.o...', 'oao..', 'oapo.', 'oappo', 'oaapo'], earB: ['.o...', 'oao..', 'oaao.', 'oaaao', 'oaaAo'], earK: ['.o..', 'oao.', 'oapo', 'oapo'], earKB: ['.o..', 'oao.', 'oaao', 'oaAo'],
  earS: ['..o...o..', '.oao.oao.', '.oapooaAo', 'oaappoaAo', 'oaaapoAo.'], earKS: ['.o..o..', 'oaooao.', 'oapoaAo', 'oappoAo'],
  tailF: ['.oo...', 'otto..', 'ottto.', 'otTao.', 'oaaaoo', 'oaaaao', '.oaaao', '..oAAo', '...ooo'],
  tailS: ['.ooo...', 'ottto..', 'otttto.', 'otTtao.', 'oaaaaao', 'oiaaaao', '.oaaaAo', '..oAAAo', '...ooo.'],
  tailB: ['..oo......', '.otto.....', 'ottttoo...', 'ottTtaao..', 'oaataaaao.', 'oiaaaaaaao', '.oaaaaaAAo', '..oAAAAAo.', '...ooooo..'],
  tailK: ['.oo..', 'otto.', 'otTao', 'oaaao', '.oAAo', '..oo.'],
  wingF: ['.o..', 'owo.', 'owwo', 'owwo', 'owWo', 'obWo', '.obo', '..o.'],
  wingB: ['..ooo.', '.owwwo', 'owwwwo', 'owwWwo', 'obwWbo', '.obBbo', '..ooo.'],
  wingS: ['.oo...', 'owwo..', 'owwwoo', 'owWwwo', 'obwWwo', '.obbWo', '..oobo', '....o.'],
  wingK: ['.o.', 'owo', 'owo', 'obo', '.o.'], wingKB: ['.ooo', 'owwo', 'owWo', 'obbo', '.oo.'],
  crest: ['.oo..oo..oo.', 'occoorroocco', 'obbborrobbbo', '.obbbRRbbbo.', '..oBbRRbBo..', '...oBRRBo...'], crestK: ['.oo.oo.oo.', 'ocborrobco', '.obbrrbbo.', '..oBRRBo..'],
  crestS: ['oo.......', 'occoo....', '.obbboo..', 'oroobbbo.', '.orrooBBo', '..oRRrRBo'], crestKS: ['oo.....', 'ocbo...', '.obbbo.', 'orrRBo.'],
  armF: ['.ooo.', 'oChCo', 'oCPCo', '.oCco', 'oMMMo', 'oChco', '.ooo.'], armK: ['oooo', 'oCho', 'oPCo', 'oMMo', '.oo.'],
  // 毛民的毛圈（l/m/d 亮中暗）：臉頰兩邊與下巴一圈，像小獅子
  mane: ['.oo..........oo.', 'olmo........olmo', 'ollm........mmdo', '.omd........dmo.', 'olmmd......dmmdo', 'ollmmlmddmlmmmdo', '.oolmmmllmmmdoo.', '...oommoommoo...'],
  maneB: ['.oo..........oo.', 'olmo........omdo', 'ollm........mmdo', '.olmd......dmdo.', 'olmmmlmmlmmmmmdo', 'ollmmmlmmmlmmddo', '.oolmmmdmmmmdoo.', '...oommoommoo...'],
  maneS: ['..ooo...........', '.olmmo..........', 'ollmmd..........', '.olmmmd.........', 'ollmmmmdoo......', 'olmmlmmmlmmo....', '.oommmdmmmdo....', '...ooo.oooo.....'],
  maneK: ['.oo..........oo.', 'olmo........omdo', 'ollm........mmdo', '.olmd......dmdo.', 'olmmmlmddmlmmmdo', '.ooommdmmdmmooo.'],
  maneKB: ['.oo..........oo.', 'olmo........omdo', 'ollmd......dmmdo', '.olmmlmmlmmmmdo.', 'olmmmmlmmmlmmmdo', '.ooommdmmdmmooo.'],
  maneKS: ['..oo............', '.olmo...........', 'ollmmd..........', '.olmmmdoo.......', 'olmmlmmlmmo.....', '.ooommdmmoo.....'],
  // 火苗：每種兩格（走路、站著衣襬動的那格換一下）
  fire: [['.......o........', '...o..oYo..o....', '..oYo.oYyooYo...', '..oyyoyyyoyyo.o.', '.ooynyynyynyooYo', 'oYonnnnnnnnnnoyo', '.oynnnnnnnnnnno.'],
    ['........o.......', '....o..oYo..o...', '...oYooyYo.oYo..', '.o.oyyoyyyoyyo..', 'oYooynyynyynyoo.', 'oyonnnnnnnnnnoYo', '.onnnnnnnnnnnyo.']],
  fireS: [['.....o..........', '..o.oYo..o......', '.oYooYyooYo.....', '.oyyoyyyoyyo....', 'ooynyynyynyyo...', 'Yonnnnnnnnnno...', '.onnnnnnnnnno...'],
    ['...o...o........', '..oYo.oYo.o.....', '..oYyooYyoYo....', 'o.oyyyoyyyyyo...', 'YooynyynyynyyO..', 'oyonnnnnnnnno...', '.onnnnnnnnnno...'].map(r => r.replace('O', 'o'))],
  lick: [['..o.', '.oYo', 'ooyY', 'Yoyy', 'oyyn', '.onn', 'oynr', '.oor'], ['.o..', 'oYoo', '.oyY', 'ooyy', 'Yoyn', 'oynn', '.onr', '..or']],
  tuft: [['...o...', '..oYo..', '.oYyoo.', 'ooyyoYo', 'oynnyyo', '.ooooo.'], ['...o...', '..oYo..', '.ooyYo.', 'oYoyyoo', 'oyynnyo', '.ooooo.']]
};
const xjrMir = new Map();
function xjrFlip(rows) { let r = xjrMir.get(rows); if (!r) xjrMir.set(rows, r = rows.map(s => [...s].reverse().join(''))); return r; }
const XJR_WP = { o: OUT, w: XJR_WING[1], W: XJR_WING[0], b: XJR_BU[1], B: XJR_BU[0], c: XJR_BU[2], r: XJR_CO[1], R: XJR_CO[0] };
const xjrCuPal = () => ({ o: OUT, C: QG_CU[2], c: QG_CU[1], h: '#f4cc90', P: QG_PAT[1], M: STEEL[1], d: QG_CU[3], s: STEEL[2], S: STEEL[1] });
const xjrFirePal = (k) => { const F = XJR_FIRE, q = k.hair === XJR_ASH ? 3 : 0; return { o: OUT, r: F[q][1], n: F[q + 1][1], y: F[q + 2][1], Y: F[q + 2][2] }; };
// 頭的列在第 x 欄從哪一列開始有東西（y 座標）
function xjrSil(head, x) { for (let i = 0; i < head.rows.length; i++) if (head.rows[i][x] !== '.') return i - head.top; return 0; }

// c：{ g, look, pal, d 方向, fr 格, kid, head, hdx, hdy, bx }
function xjrUnder({ g, look, d, fr, kid }) {
  const r = look.race; if (d === 1) return;
  const dy = fr === 1 || fr === 5 ? -1 : 0, dx = fr === 3 ? 1 : 0;
  if (r === 'fox') { const f = xjrFur(look); if (kid) PX(g, XJR_G.tailK, f, d ? 1 + dx : 0 + dx, 9 + dy); else PX(g, d ? XJR_G.tailS : XJR_G.tailF, f, dx, 7 + dy); }
  if (r === 'yumin') {
    const wy = fr === 1 || fr === 5 ? -1 : fr === 3 ? 1 : 0;
    if (kid) { PX(g, d ? XJR_G.wingKB : XJR_G.wingK, XJR_WP, d ? 2 : 1, 11 + wy); if (!d) PX(g, XJR_G.wingK, XJR_WP, 12, 11 + wy); }
    else if (d) PX(g, XJR_G.wingS, XJR_WP, 0, 7 + wy);
    else { PX(g, XJR_G.wingF, XJR_WP, 0, 7 + wy); PX(g, xjrFlip(XJR_G.wingF), XJR_WP, 12, 7 + wy); }
  }
}
function xjrMid({ g, look, d, fr, kid, bx }) {
  if (look.race === 'maomin') xjrPaw(g, look, d);
  if (look.race !== 'qigong') return;
  if (d === 2) { if (kid) { R(g, QG_CU[2], 6, 13, 3, 2); R(g, QG_CU[3], 6, 13, 1, 1); R(g, QG_PAT[1], 7, 13, 1, 1); R(g, STEEL[1], 7, 14, 2, 1); } return; }   // 大人側身的機關臂走 caArm（chMake）
  const dy = fr === 1 ? -1 : fr === 3 ? 1 : 0;
  if (kid) PX(g, XJR_G.armK, xjrCuPal(), 9, 11); else PX(g, XJR_G.armF, xjrCuPal(), 11 + bx, 9 + dy);
  // arm2：兩隻都是機關臂（千機閣主）
  if (look.arm2 && !kid) PX(g, xjrFlip(XJR_G.armF), xjrCuPal(), -bx, 9 - dy);
}
// 手背的毛：身體畫好之後，兩邊最外面那幾欄膚色的最上一格換成毛色（側身的手走 caArm，chMake 裡另換）
function xjrPaw(g, look, d) {
  if (d === 2) return; const im = g.getImageData(0, 0, 16, 22), T = caSkin(xjrSkin(look)).map(rgb), m = xjrMane(look.hair);
  for (const xs of [[0, 1, 2, 3], [12, 13, 14, 15]]) for (const x of xs) for (let y = look.kid ? 17 : 18; y < 22; y++) { const i = (y * 16 + x) * 4; if (im.data[i + 3] && T.some(c => c.every((v, j) => v === im.data[i + j]))) { R(g, xs[0] ? m.d : m.m, x, y - 6, 1, 1); break; } }
}
function xjrTop({ g, look, d, fr, kid, head }) {
  const r = look.race, back = d === 1, side = d === 2, id = look.head, q = fr & 1;
  if (id === 'skull') return;
  if (r === 'fox') {
    const f = xjrFur(look), n = kid ? 4 : 5;
    if (side) { const y = Math.max(-6, xjrSil(head, 6) - n + 2); PX(g, kid ? XJR_G.earKS : XJR_G.earS, f, 3, y); return; }
    const e = XJR_G[(kid ? 'earK' : 'ear') + (back ? 'B' : '')], y = Math.max(-6, xjrSil(head, 4) - n + 2);
    PX(g, e, f, kid ? 2 : 1, y); PX(g, xjrFlip(e), f, 10, y);
  } else if (r === 'yumin') {
    const c = XJR_G[(kid ? 'crestK' : 'crest') + (side ? 'S' : '')], y = Math.max(-6, xjrSil(head, side ? 6 : 7) + 1 - c.length + (XJR_HATS.test(id) ? 0 : 1));
    PX(g, c, XJR_WP, side ? 0 : kid ? 3 : 2, y);
  } else if (r === 'yanhuo') {
    const p = xjrFirePal(look);
    if (XJR_BALD.test(id)) PX(g, XJR_G.tuft[q], p, side ? 3 : 4, -3);
    else if (/^(short|long|pony|braid|veil|band|wild)$/.test(id)) PX(g, (side ? XJR_G.fireS : XJR_G.fire)[q], p, 0, -4);
    else { const L = XJR_G.lick[q], y = XJR_HATS.test(id) ? 2 : 0; PX(g, L, p, 0, y); if (!side) PX(g, xjrFlip(L), p, 12, y); }
  } else if (r === 'qigong' && !back && id !== 'nuo') {
    const shut = look.eye === 'closed', x = side ? 10 : 7, w = side ? 1 : 2;
    if (shut) { R(g, OUT, x, 3, w, 2); return; }
    R(g, OUT, x - 1, 2, w + 2, 3); R(g, OUT, x, 1, w, 5); R(g, '#ffffff', x, 2, w, 3); R(g, QG_PAT[1], x, 3, w, 1); R(g, QG_PAT[2], x, 4, w, 1); R(g, OUT, x + w - 1, 3, 1, 1);
  } else if (r === 'maomin') {
    PX(g, XJR_G['mane' + (kid ? 'K' : '') + (back ? 'B' : side ? 'S' : '')], xjrMane(look.hair), 0, kid ? 5 : 4);
  } else if (r === 'baimin' && !back && !side && XJR_HATS.test(id)) {   // 帽盔底下：兩束白鬢垂下來
    for (const x of [3, 12]) { R(g, OUT, x, 10, 1, 1); R(g, XJR_HAIR.baimin, x, 6, 1, 3); R(g, '#b2c8e6', x, 9, 1, 1); }
  }
}
// 背面：翅膀在背上的東西底下（pack 0）、尾巴在最上面（pack 1）
function xjrOver({ g, look, d, fr, kid }, pack) {
  if (d !== 1) return;
  if (look.race === 'yumin' && !pack) {
    const o = fr === 1 ? 1 : 0, y = fr === 3 ? 1 : 0, w = kid ? XJR_G.wingKB : XJR_G.wingB, x = kid ? 4 : 1;
    PX(g, w, XJR_WP, x - o, (kid ? 11 : 9) - o + y); PX(g, xjrFlip(w), XJR_WP, 16 - x - w[0].length + o, (kid ? 11 : 9) - o + y);
  }
  if (look.race === 'fox' && pack) PX(g, kid ? XJR_G.tailK : XJR_G.tailB, xjrFur(look), (kid ? 5 : 1) + (fr === 1 ? 3 : fr === 3 ? -1 : 0), kid ? 10 : 7);
}
// 頭髮由下往上紅、橙：一列一列換色盤
function xjrFlamePX(g, rows, pal, x, y) {
  const q = pal.h === XJR_ASH ? 3 : 0;
  rows.forEach((r, i) => { const f = XJR_FIRE[q + (y + i > 3 ? 0 : 1)]; PX(g, [r], Object.assign({}, pal, { H: f[0], h: f[1], i: f[2] }), x, y + i); });
}

/* ---------- 頭像（32×32，原生） ---------- */
function xjrBustGeo(k, G) {   // 夸父：臉寬一格、頭往上頂、肩寬到框邊
  if (k.race !== 'kuafu') return G;
  G.sh = G.sh.map(v => Math.min(16, v + (G.kid ? 2 : 3))); G.TY -= 1; return G;
}
function xjrBustUnder(L, k, G) {
  if (k.race === 'fox') {   // 尾巴從左肩後豎起來，尖是奶白的
    const f = xjrFur(k), s = G.kid ? 4 : 0;
    [[3, 3], [2, 5], [1, 6], [0, 7], [0, 7], [0, 7], [0, 7], [0, 8], [0, 8], [1, 8], [1, 8], [2, 8]].forEach(([x, w], i) => { const y = 13 + s + i, tip = i < 5; L.r(tip ? f.t : f.a, x, y, w, 1); L.r(tip ? f.T : f.A, x + w - 2, y, 2, 1); if (!tip && i < 9) L.r(f.i, x + 1, y, 1, 1); });
    L.pts(f.t, [1, 18 + s, 3, 18 + s, 5, 18 + s]); L.pts(f.a, [2, 17 + s, 6, 17 + s]);
  }
  if (k.race === 'yumin') {   // 兩邊肩後露出翅尖
    const s = G.kid ? 4 : 0, [d, w] = XJR_WING;
    [[2, 2], [1, 4], [0, 6], [0, 6], [0, 6], [0, 6], [0, 6], [0, 6], [1, 6], [1, 6], [2, 6]].forEach(([x, n], i) => { const y = 14 + s + i; L.mir(w, x, y, n, 1); if (i > 2) L.mir(d, x + 3, y, 1, 1); if (i > 5) L.mir(XJR_BU[1], x, y, 2, 1); if (i > 7) L.mir(XJR_BU[0], x, y, 1, 1); });
  }
}
function xjrBustMid(L, k, G) {   // 奇肱：右肩一整顆銅肩、青綠的軸、底下一節銅臂
  if (k.race !== 'qigong') return;
  if (k.arm2 && !G.kid) xjrBustMid({ r: (c, x, y, w = 1, h = 1) => L.r(c, 32 - x - w, y, w, h) }, { race: 'qigong' }, G);
  const [, cD, c, cL] = QG_CU, T = G.TY, x = G.kid ? 20 : 21, w = G.kid ? 7 : 9;
  for (let y = T + 5; y < 32; y++) { L.r(c, x + 2, y, w - 3, 1); L.r(cD, x + w - 3, y, 2, 1); } L.r(STEEL[1], x + 2, T + 6, w - 3, 1);
  [w - 4, w - 2, w, w, w, w - 2].forEach((n, i) => { const a = x + (w - n >> 1); L.r(c, a, T + i, n, 1); L.r(cD, a + n - 2, T + i, 2, 1); }); L.r(cD, x + 1, T + 5, w - 2, 1);
  L.r(cL, x + 2, T + 1, 3, 1); L.r(cL, x + 1, T + 2, 1, 2); const m = x + (w >> 1); L.r(OUT, m - 1, T + 1, 3, 3); L.r(QG_PAT[1], m - 1, T + 1, 3, 3); L.r(QG_PAT[2], m - 1, T + 1, 1, 1); L.r(QG_PAT[0], m, T + 2, 1, 1);
}
// 毛民的毛圈：臉的兩邊到下巴排一圈毛球，臉裡面那塊不蓋；每一球左上亮、右下暗
function xjrBustMane(L, k, G) {
  const m = xjrMane(k.hair), kid = G.kid, cy = G.EY + 2, rx = G.W + (kid ? 1 : 1.5), ry = G.CH - cy + 2, R0 = kid ? 2.6 : 3.3, balls = [];
  for (let a = -30; a <= 210; a += kid ? 24 : 20) { const t = a * Math.PI / 180; balls.push([15.5 + Math.cos(t) * rx, cy + Math.sin(t) * ry]); }
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
    if (y <= G.CH - 1 && Math.abs(x - 15.5) < G.fw(y) - (y > G.EY + 3 ? 1 : 0)) continue;
    let b = null, bd = R0; for (const q of balls) { const d = Math.hypot(x - q[0], y - q[1]); if (d < bd) { bd = d; b = q; } }
    if (!b) continue; const v = (x - b[0]) + (y - b[1]) * 1.2; L.r(v < -1.6 ? m.l : v > 2.1 ? m.d : m.m, x, y, 1, 1);
  }
}
function xjrBustTop(L, k, G, P, mood, shut) {
  const r = k.race, h = k.head, F = G.FT, kid = G.kid; if (h === 'skull') return;
  const d = L.g.getImageData(0, 0, 32, 32).data, sil = (x) => { for (let y = 0; y < 32; y++) if (d[(y * 32 + x) * 4 + 3]) return y; return 0; };
  if (r === 'baimin' && mood === 'surprise' && !shut) L.mir(BST_PUP, G.W < 10 ? 10 : 9, G.EY - 2, kid ? 4 : 3, 1);   // 睜大的上眼皮：白瀏海會蓋掉一半，補齊
  if (r === 'maomin') xjrBustMane(L, k, G);
  if (r === 'fox') {   // 大耳朵：外緣直、內緣斜，裡面粉的
    const f = xjrFur(k), n = kid ? 8 : 10, b = Math.max(n - 1, sil(8) + 4), W = [1, 2, 3, 4, 5, 6, 6, 7, 7, 7];
    for (let i = 0; i < n; i++) { const y = b - n + 1 + i, w = W[i]; L.mir(f.a, 4 + (i < 2 ? 1 : 0), y, w, 1); L.r(f.i, 4 + (i < 2 ? 1 : 0), y, 1, 1); L.r(f.A, 27 - (i < 2 ? 1 : 0), y, 1, 1); if (i > 2) { L.mir(f.p, 6, y, w - 3, 1); if (i > 5) L.mir('#d87a80', 6, y, 1, 1); } }
  } else if (r === 'yumin') {
    const b = Math.max(6, sil(15) + 2), [B, bl, c] = XJR_BU, [rD, rd] = XJR_CO, p = (col, x, y, w = 1, n = 1) => L.r(col, x, y, w, n);
    L.mir(bl, 8, b - 5, 3, 3); L.mir(c, 7, b - 6, 3, 2); L.mir(bl, 10, b - 3, 3, 3); L.mir(B, 11, b - 2, 2, 3); L.mir(B, 12, b, 3, 1); L.mir(OUT, 13, b - 4, 1, 3);
    p(rd, 14, b - 7, 4, 7); p('#ffb090', 14, b - 7, 2, 3); p(rD, 17, b - 6, 1, 7); p(rD, 14, b, 4, 1);
  } else if (r === 'yanhuo') {
    const t = k.hair === XJR_ASH ? 3 : 0, [, o] = XJR_FIRE[t + 1], [, y, Y] = XJR_FIRE[t + 2], bald = XJR_BALD.test(h), hat = XJR_HATS.test(h);
    // 一條火舌：底 (x, b)、寬 w、高 n，尖往 lean 那邊
    const tongue = (x, b, w, n, lean) => { for (let i = 0; i < n; i++) { const q = i / n, ww = Math.max(1, Math.round(w * (1 - q * q))), xx = x + (w - ww >> 1) + Math.round(lean * q * q); L.r(q < .35 ? o : q < .72 ? y : Y, xx, b - i, ww, 1); if (q >= .2 && q < .72 && ww > 2) L.r(q < .35 ? y : Y, xx + (ww >> 1), b - i, 1, 1); } };
    if (bald) { const b = G.HT + 1; tongue(12, b, 4, 4, -2); tongue(17, b, 4, 4, 2); tongue(13, b, 6, 6, 1); }
    else if (hat) { const b = G.EY + 1; for (const s of [0, 1]) for (const [x, n, l] of [[3, 7, -2], [5, 5, 0]]) tongue(s ? 32 - x - 4 : x, b, 4, n, s ? -l : l); }
    else { const b = sil(9) + 3, up = /^(bun|topknot|twin)$/.test(h); tongue(5, b + 2, 5, 7, -3); tongue(22, b + 2, 5, 7, 3); if (!up) { tongue(8, b, 6, 7, -1); tongue(18, b, 6, 7, 2); tongue(12, b, 8, b + 1, 1); } }
  } else if (r === 'qigong' && h !== 'nuo') {   // 豎著的第三隻眼：跟著眨、跟著瞪
    const [, g1, g2] = QG_PAT, close = shut || (k.eye === 'closed' && !/^(smile|surprise|fear)$/.test(mood)), nar = /^(angry|sick|drunk)$/.test(mood) && !close;
    const W = nar ? [1, 1, 2, 2, 2, 1, 1] : [1, 2, 2, 3, 2, 2, 1], y = F - 1;   // 兩頭尖的杏眼，豎著
    L.r(OUT, 15, y - 1, 2, 9); W.forEach((w, i) => L.sym(OUT, y + i, w + 1)); W.forEach((w, i) => L.sym(close ? P.sk : '#ffffff', y + i, w));
    if (close) { L.r(P.skD, 17, y + 1, 1, 5); L.r(OUT, 15, y + 1, 1, 5); return; }
    if (mood !== 'fear' && mood !== 'surprise') L.sym(g1, y + 2, nar ? 1 : 2), L.sym(g1, y + 3, nar ? 1 : 2), L.sym(g1, y + 4, nar ? 1 : 2);
    L.r(BST_PUP, 15, y + 2, 2, 3); L.r(mood === 'fear' || mood === 'surprise' ? g1 : '#ffffff', 15, y + 2, 1, 1); L.r(g2, 16, y + 4, 1, 1);
  }
}
// 厭火的髮：把這一層裡髮色的三階照高低換成火的三階（上面橙、底下紅）
function xjrBustFire(L, k, P, G) {
  if (k.race !== 'yanhuo') return;
  const t = k.hair === XJR_ASH ? 3 : 0, from = [P.hrD, P.hr, P.hrL].map(rgb), im = L.g.getImageData(0, 0, 32, 32), d = im.data;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3]) for (let j = 0; j < 3; j++) { const c = from[j]; if (d[i] === c[0] && d[i + 1] === c[1] && d[i + 2] === c[2]) { const n = rgb(XJR_FIRE[t + ((i >> 7) < G.FT + 1 ? 1 : 0)][j]); d[i] = n[0]; d[i + 1] = n[1]; d[i + 2] = n[2]; break; } }
  L.g.putImageData(im, 0, 0);
}

/* ---------- 厭火人夜裡微亮：render.js 的 drawEnt 記下這一幀畫在哪，lighting 照現成的燈挖洞、疊暖光 ---------- */
const XJR_GLOW = { t: -1, a: [] };
function xjrGlow(look, now, sx, sy) { if (XJR_GLOW.t !== now) { XJR_GLOW.t = now; XJR_GLOW.a.length = 0; } if (look.race === 'yanhuo') XJR_GLOW.a.push([sx + 8, sy]); }

/* ---------- 預覽 ---------- */
const XJR_SAMPLE = {
  human: { head: 'short', hair: '#5a3a28', skin: 0, body: 'tunic', cloth: '#2f6f8f', pants: '#4a4458' },
  fox: { race: 'fox', head: 'long', hair: '#7a4a2a', skin: 0, body: 'robe', cloth: '#b8483a', trim: '#f4e6c8' },
  kuafu: { race: 'kuafu', head: 'band', hat: '#8a3a34', hair: '#3a2a22', skin: 1, body: 'furcoat', cloth: '#6a5a4a', pants: '#4a3a34', brow: 'thick' },
  baimin: { race: 'baimin', head: 'long', skin: 0, body: 'gown', cloth: '#5a7aa8' },
  yanhuo: { race: 'yanhuo', head: 'short', skin: 1, body: 'vest', cloth: '#4a3a44', trim: '#d8a040', pants: '#3a3040' },
  yumin: { race: 'yumin', head: 'short', hair: '#4a3a4a', skin: 0, body: 'dress', cloth: '#6a9a8a', trim: '#f4ecd8' },
  qigong: { race: 'qigong', head: 'topknot', hair: '#3a3028', skin: 1, body: 'apron', cloth: '#2e6a5e', trim: '#a87a4a', pants: '#3a3430' },
  maomin: { race: 'maomin', head: 'short', hair: '#a8562e', skin: 0, body: 'short', cloth: '#5d8a4a', trim: '#f4e6c8', pants: '#4a3a34' }
};
const xjrSample = (race) => XJR_SAMPLE[race] || XJR_SAMPLE.human;
const XJR_PV = new Map();
function xjrPreview(race, sc = 4, dir = 0, look) {
  const lk = look ? Object.assign({}, look, { race }) : xjrSample(race), key = sc + '|' + dir + JSON.stringify(lk); let u = XJR_PV.get(key);
  if (!u) { const [c, g] = mkc(16 * sc, 22 * sc); plDraw(g, lk, dir, 0, 0, sc); u = c.toDataURL(); if (XJR_PV.size > 200) XJR_PV.clear(); XJR_PV.set(key, u); }
  return u;
}
