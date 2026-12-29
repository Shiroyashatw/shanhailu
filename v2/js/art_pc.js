'use strict';
/* V2-P2 捏人的畫：主角的男女、髮式、臉、配飾、衣款（docs/specs/batch52/b52_P2.md）。小人與頭像都在這裡接。
 * 只有 P.look 帶 face／acc／outfit 其中一個的主角才走這裡；鎮民與舊存檔的樣子不經過，逐像素照舊。
 * 給別人用：
 *   PC_ART → { hair: { m, f, any }, face, acc, outfit: { m, f } }，每項 [代號, 名字]（捏人面板的清單）
 *   plookOf 出來的 look 多帶 sex face acc outfit，戴帽時多帶 under（帽底下露哪種頭髮）
 * 加一種髮式：PCX_HAIR 一條（小人四面）＋ PCX_BASE（種族、眉照哪個現成的頭）＋ PCX_BHEAD（頭像）＋ PC_ART 名字。 */

const PC_ART = {
  hair: {
    m: [['short', '短髮'], ['topknot', '束髮'], ['pc_half', '半束'], ['pc_crop', '寸頭'], ['band', '抹額'], ['wild', '亂髮']],
    f: [['pc_two', '雙辮'], ['pc_loop', '雙環髻'], ['pc_bob', '齊肩'], ['braid', '側辮'], ['bun', '挽髻'], ['twin', '雙丫髻']],
    any: [['pony', '高馬尾'], ['long', '披髮']]
  },
  face: [[0, '圓眼'], [1, '圓眼濃眉'], [2, '細眼'], [3, '垂眼'], [4, '吊眼'], [5, '吊眼濃眉']],
  acc: [['', '沒有'], ['scarf', '圍巾'], ['band', '髮帶'], ['earring', '耳墜'], ['mole', '痣'], ['scar', '疤']],
  outfit: { m: [['duan', '短打'], ['shan', '長衫'], ['jin', '勁裝']], f: [['ru', '襦裙'], ['duan', '短打'], ['jin', '勁裝']] }
};
const PCX_EYE = ['round', 'round', 'narrow', 'droop', 'up', 'up'], PCX_BOLD = [0, 1, 0, 0, 0, 1];
const PCX_RED = '#e0483a', PCX_REDD = '#a82e34', PCX_REDL = '#ff8a72', PCX_BLUE = '#3f78ac';
const pcxOn = (k) => !!k && typeof k.face === 'number';

/* ---------- 髮式：f 正面、b 背面、s 側面；ov／bov／sov 垂到身上的 ---------- */
const PCX_HAIR = {
  pc_half: { hat: '#c2402e',
    f: ['......oooo......', '.....ohiHHo.....', '.....oyyyYo.....', '....oooooooo....', '...ohiihhhhho...', '..ohihhsshhhHo..', '..ohhsssssshHo..', '..ohsusssssSHo..', '..ohsessssesHo..', '..ohsEssssESHo..', '..ohhssssSShHo..'], ov: ['..ohh......hHo..', '..oHho....ohHo..', '..oHo......oHo..', '...o........o...'],
    b: ['.....oyyyYo.....', CA_T, '...ohiihhhhho...', '..ohihhhhhhhHo..', '..ohhhihhhhhHo..', ...CA_HB.long.slice(5)], bov: CA_HBOV.long,
    s: ['.....oooo.......', '....ohiHHo......', '....oyyyYo......', CA_TS, '...ohiihhhho....', '..ohihhhhhhho...', '..ohhhhhhhhso...', '..ohhhhhhssso...', ...CA_HS.long.slice(6)], sov: CA_HSOV.long },
  pc_crop: {
    f: ['.....oo.oo......', '....ohhohhooo...', '...ohihihhHho...', '..ohihhhhHhhHo..', '..oHhHhhhHhHHo..', '..oHsusssssSHo..', '..ossessssesSo..', CH_EYE[1], CH_EYE[2]],
    b: [CA_N, CA_T, '...ohihihhHho...', '..ohihhhhHhHHo..', '..oHhhhHhhhHHo..', '..oHHhHhHhHHHo..', '..osHHhHhHHHSo..', '..ossSHHHHSSSo..', '...oSSsssSSSo...'],
    s: ['......oo.oo.....', '....oohhhohho...', '...ohihhHhhho...', '..ohihhhhHhho...', '..oHhhhHhhsso...', '..oHHhHHsssso...', '..oHHHsssseso...', '..osHHSussEss...', '...oSSSssssSo...'] },
  pc_bob: {
    f: [CA_N, CA_T, '...ohiiihhhho...', '..ohiiihhhhhho..', '.ohiihhhhhhhhHo.', '.ohhihHhhHhhHHo.', '.ohhsessssesHHo.', '.ohhsEssssESHHo.', '.oHhhssssSShHHo.'], ov: ['..ooo......ooo..'],
    b: [CA_N, CA_T, '...ohiiihhhho...', '..ohiihhhhhhho..', '.ohiihhhhhhhhHo.', '.ohhihhhhhHhhHo.', '.ohhihhhhhHhHHo.', '.ohhhihhhHhhHHo.', '.oHhhHhhhHhHHHo.'], bov: ['..oooooooooooo..'],
    s: [CA_N, CA_TS, '...ohiihhhho....', '..ohiihhhhhho...', '.ohiihhhhhhhho..', '.ohihhhhhhhHso..', '.ohihhhHsseso...', '.ohhhhhHssEss...', '.oHhhhHHsssSo...'], sov: ['..oooooo........'] },
  pc_two: { hat: '#e0483a',
    f: [CA_N, CA_T, '...ohiiHhhhho...', '..ohiihHhhhhho..', '..ohihhssHhhHo..', '..ohhsssssShHo..', '..ohsessssesHo..', '..ohsEssssESHo..', '.ooohssssSSHooo.'], ov: ['.oiho......oiHo.', '.ohHo......ohHo.', '.oyyo......oyYo.', '.ohHo......ohHo.', '..oo........oo..'],
    b: [CA_N, CA_T, '...ohiihHihho...', '..ohiihhHihhho..', '..ohihhhHhhhHo..', '..ohhihhHhhhHo..', '..ohhhhhHhhHHo..', '..ohhhHssHhHHo..', '.ooohHsssSHHooo.'], bov: ['.oiho......oiHo.', '.ohHo......ohHo.', '.oyyo......oyYo.', '.ohHo......ohHo.', '..oo........oo..'],
    s: [CA_N, CA_TS, ...CA_SH, '..ohhhhhhhsso...', '..ohhhhHsseso...', '..oHhhhHssEss...', '...ohhHssssSo...'], sov: ['....oiHo........', '....ohHo........', '....oyyo........', '....ohHo........', '.....oo.........'] },
  pc_loop: { hat: '#e0483a',
    f: ['..oooo....oooo..', '.ohiiho..ohihHo.', '.oho.Ho..oho.Ho.', '.ohhhHo..ohhHHo.', '..oyyyooooyyYo..', '...ohiihhhhho...', '..ohiihhhhhhho..', '..ohihhhhhhhHo..', '..ohhshhsshHHo..', '..ohsessssesHo..', '..ohsEssssESHo..', '...osssssSSSo...'], ov: ['..oho......oHo..', '...o........o...'],
    b: ['.ohhhHo..ohhHHo.', '..oyyyooooyyYo..', '...ohiihhhhho...', '..ohiihhhhhhho..', '..ohihhhhhhhHo..', ...CA_BL],
    s: ['....oooo........', '...ohiihHo......', '...oho.hHo......', '...oHhhHHo......', '....oyyyoooo....', '...ohiihhhho....', '..ohiihhhhhho...', '..ohihhhhhhho...', '..ohhhhhhssso...', ...CA_SF], sov: ['.....oHo........', '......o.........'] }
};
// 種族換一個排法（plookOf 照 PCX_FIT 換，P.look 存的還是原本的代號）：狐的耳朵、羽的翅膀、奇肱的銅臂都要露出來
//   pc_loopf、pc_twinf 髻往頭頂中間收，兩隻狐耳在外側；pc_twoi 辮子往胸前收兩格
{ const A = PCX_HAIR.pc_loop, B = CH_HEADS.twin.f, C = PCX_HAIR.pc_two, BB = CA_HB.twin, inn = (r) => r.map(x => x.replace(/^(\.o..o)(\.{6})(o..o\.)$/, '..$1..$3..').replace('..oo........oo..', '....oo....oo....')), sd = [CA_TS, ...CA_SH, CA_SH[2], '..ohhhhhhssso...', ...CA_SF];
  PCX_HAIR.pc_loopf = { hat: A.hat, ov: A.ov, sov: A.sov,
    f: ['....ooo..ooo....', '...ohiHoohiHo...', '...oh.Hooh.Ho...', '...ohhHoohhHo...', '....oyYooyYo....', CA_T, ...A.f.slice(5)],
    b: [CA_T, ...A.b.slice(2, 5), A.b[4], ...CA_BL],
    s: ['..ooo...........', '.ohiHo..........', '.oh.Ho..........', '.ohhHo..........', '..oyYo..........', ...sd] };
  PCX_HAIR.pc_twinf = { hat: CH_HEADS.twin.hat,
    f: ['.....oo..oo.....', '....oihoohHo....', '....ohHoohHo....', '....oyYooyYo....', CA_T, '...ohiihhhhho...', ...B.slice(3)],
    b: [CA_T, '...ohihHhhhho...', BB[3], ...BB.slice(3)],
    s: ['..ooo...........', '.oihHo..........', '.ohHHo..........', '..oyYo..........', ...sd] };
  PCX_HAIR.pc_twoi = { hat: C.hat, f: C.f.slice(0, 8).concat('..oohssssSSHoo..'), b: C.b.slice(0, 8).concat('..oohHsssSHHoo..'), s: C.s, ov: inn(C.ov), bov: inn(C.bov), sov: C.sov }; }
const PCX_FIT = { fox: { pc_loop: 'pc_loopf', twin: 'pc_twinf', pc_two: 'pc_twoi' }, yumin: { pc_two: 'pc_twoi' }, qigong: { pc_two: 'pc_twoi' } };
for (const id in PCX_HAIR) { const h = PCX_HAIR[id]; CH_HEADS[id] = { hat: h.hat, f: h.f, ov: h.ov }; CA_HB[id] = h.b; CA_HS[id] = h.s; if (h.bov) CA_HBOV[id] = h.bov; if (h.sov) CA_HSOV[id] = h.sov; }
CA_SWAY.pc_half = 1;
// 種族的耳冠火苗、頭像的眉與底型照哪個現成的頭
const PCX_BASE = { pc_half: 'topknot', pc_crop: 'short', pc_bob: 'long', pc_two: 'braid', pc_loop: 'twin', pc_loopf: 'twin', pc_twinf: 'twin', pc_twoi: 'braid' };
const pcxBase = (k) => PCX_BASE[k.head] ? Object.assign({}, k, { head: PCX_BASE[k.head] }) : k;
// 帽盔底下露出來的
const PCX_UNDER = { pony: 'pony', long: 'long', pc_half: 'long', pc_bob: 'long', braid: 'braid', pc_two: 'pc_two', twin: 'pc_two', pc_loop: 'pc_two', bun: 'lock' };

/* ---------- 衣款 ---------- */
Object.assign(CH_BODIES, {
  pc_duan: { legs: 1, w: 13, f: ['....oooooooo....', '...oddwSSwCCo...', '..oddccwWccCCo..', '..osvccWccCvso..', '...oaaaaaAAAo...', ...CH_LEG] },
  pc_shan: { w: 12, f: ['....oooooooo....', '...oddwSSwCCo...', '..oddccwWccCCo..', '..osdaaaaAACso..', '...odccwWcCCo...', '..odccCwWcCCCo..', '..oooooooooooo..'] },
  pc_jin: { legs: 1, w: 13, f: ['....oooooooo....', '...o1wcSSCWPo...', '..o1pwcccCWpPo..', '..osvwcccCWvso..', '...oBbbgGbbBo...', ...CH_LEG] },
  pc_fduan: { legs: 1, w: 12, f: ['.....oooooo.....', '....odwSSwCo....', '...oddcwWcCCo...', '..osvaaaaAAvso..', '...oddcccCCCo...', ...CH_LEG] },
  pc_ru: { w: 11, sw: 0, f: ['.....oooooo.....', '....oVcSScWo....', '..oVwaaaaAAwWo..', '..oswdcccCCWso..', '..oddccCccCCCo..', '.oddccCccCccCCo.', '..oooooooooooo..'] },
  pc_fjin: { legs: 1, w: 12, f: ['.....oooooo.....', '....o1cSSCPo....', '...o1wcccCWPo...', '..osvbbgGbbvso..', '...odcccccCCo...', ...CH_LEG] }
});
Object.assign(CA_BBK, {
  pc_duan: [CA_T, '...oddccccCCo...', '..oddccCcccCCo..', '..osvccCcccvso..', '...oaaaaaAAAo...', ...CA_LEG],
  pc_shan: [CA_T, '...oddccccCCo...', '..oddccCcccCCo..', '..osdaaaaAACso..', '...odccCccCCo...', '..odccCcCccCCo..', '..oooooooooooo..'],
  pc_jin: [CA_T, '...o1wccccWPo...', '..o1pwccccWpPo..', '..osvwccccWvso..', '...oBbbbbbbBo...', ...CA_LEG],
  pc_fduan: ['.....oooooo.....', '....odcccCCo....', '...oddcCccCCo...', '..osvaaaaAAvso..', '...oddcCcCCCo...', ...CA_LEG],
  pc_ru: ['.....oooooo.....', '....oVwwwwWo....', '..oVwaaaaAAwWo..', '..oswdcccCCWso..', '..oddccCccCCCo..', '.oddccCccCccCCo.', '..oooooooooooo..'],
  pc_fjin: ['.....oooooo.....', '....o1cccCPo....', '...o1wcccCWPo...', '..osvbbbbbbvso..', '...odccCccCCo...', ...CA_LEG]
});
Object.assign(CA_BSD, {
  pc_duan: { sl: 'c', r: [CA_HEMS, '....odcccwCo....', '....odccwWCo....', CA_C3, '....oaaaaAAo....'] },
  pc_shan: { sl: 'c', r: [CA_HEMS, '....odcccwCo....', '....odccwWCo....', '....oaaaaAAo....', '....odccCwWo....', '....oCccCwWo....', CA_HEMS] },
  pc_jin: { sl: 'c', r: [CA_HEMS, '....o1wccCWo....', '....o1wccCWo....', '....o1wccCWo....', '....oBbbbbgo....'] },
  pc_fduan: { sl: 'c', r: ['.....oooooo.....', '....odcccwCo....', '....odccwWCo....', '....oaaaaAAo....', '...odccccCCCo...'] },
  pc_ru: { sl: 'w', r: ['.....oooooo.....', '....oVwwwcWo....', '....oaaaaAAo....', '....odcccCCo....', '...odccCccCo....', '..oddccCccCCo...', '...ooooooooo....'] },
  pc_fjin: { sl: 'c', r: ['.....oooooo.....', '....o1wccCWo....', '....o1wccCWo....', '....obbbbbgo....', '...odccccCCCo...'] }
});
const PCX_BODY = { m: { duan: 'pc_duan', shan: 'pc_shan', jin: 'pc_jin' }, f: { duan: 'pc_fduan', ru: 'pc_ru', jin: 'pc_fjin' } };

/* ---------- 推樣子：P.look 的新欄位帶進 look ---------- */
for (const k of ['face', 'acc', 'outfit']) if (!PL_KEYS.includes(k)) PL_KEYS.push(k);
{ const F0 = plookOf; plookOf = function (L) {
  const o = F0.apply(this, arguments); if (!L || L.face === undefined && L.acc === undefined && L.outfit === undefined) return o;
  const f = L.sex === 'f', b = PCX_BODY[f ? 'f' : 'm'];
  o.sex = f ? 'f' : 'm'; o.face = PCX_EYE[L.face] ? L.face : 0; o.acc = L.acc === undefined ? 'scarf' : L.acc;
  if (/^(tunic|dress)$/.test(o.body)) { o.body = b[L.outfit] || Object.values(b)[0]; delete o.fem; }
  if (o.acc !== 'scarf') delete o.scarf;
  for (const k of ['earring', 'mole', 'scar']) if (o.acc === k) o[k] = 1;
  if (o.head !== L.head && PCX_UNDER[L.head]) o.under = PCX_UNDER[L.head];
  // 厭火的抹額換成藍的：紅的在火裡看不出來
  if (o.race === 'yanhuo' && o.head === 'band') o.hat = PCX_BLUE;
  o.head = (PCX_FIT[o.race] || {})[o.head] || o.head;
  return o;
}; }

/* ---------- 小人：臉、髮帶、帽底下的頭髮 ---------- */
// 兩顆眼各是哪幾格 [往外幾格, y, 淺的那階嗎]：左眼 x 5、右眼 x 10，側面 x 10
const PCX_PX = { round: [[0, 6], [0, 7, 1]], narrow: [[0, 7], [1, 7]], droop: [[0, 6], [0, 7], [1, 7]], up: [[1, 6], [0, 6], [0, 7, 1]] };
function pcxFace(g, k, head, pal, side) {
  const r6 = head.rows[head.top + 6], f = k.sex === 'f', S = pal[r6[side ? 9 : 4]] || pal.s, at = side ? (i) => [10 - i] : (i) => [5 - i, 10 + i];
  const dot = (c, i, y) => { for (const x of at(i)) R(g, c, x, y, 1, 1); };
  if (k.eye !== 'closed') {
    dot(S, 0, 6); dot(S, 0, 7);
    for (const [i, y, lit] of PCX_PX[PCX_EYE[k.face]]) dot(lit ? pal.E : OUT, i, y);
    if (f) dot(OUT, 1, PCX_EYE[k.face] === 'narrow' ? 6 : 5);
  }
  const br = k.race === 'baimin' ? '#ffffff' : shade(pal.H, .8);
  if (!f) { dot(br, 0, 5); dot(br, 1, 5); if (PCX_BOLD[k.face]) { dot(br, -1, 5); dot(br, 1, 4); } } else if (PCX_BOLD[k.face]) { dot(br, 0, 5); dot(br, -1, 5); }
  if (f) dot(chMix(pal.s, '#f0504a', .42), 1, 8);
}
{ const F0 = chFace; chFace = function (g, look, head, pal) {
  const r6 = head.rows[head.top + 6]; if (pcxOn(look) && r6 && r6[5] === 'e' && r6[10] === 'e') pcxFace(g, look, head, pal); return F0.apply(this, arguments); }; }
{ const F0 = caFace; caFace = function (g, look, head, pal) {
  const r6 = head.rows[head.top + 6]; if (pcxOn(look) && r6 && r6[10] === 'e') pcxFace(g, look, head, pal, 1); return F0.apply(this, arguments); }; }
// 帽盔底下露出來的頭髮（art_char.js chMake 叫）
function pcxUnder(g, k, d, pal) {
  const u = k.under;
  if (u === 'lock') { if (d === 0) for (const x of [2, 12]) PX(g, ['oo', 'hH', 'hH', 'oo'], pal, x, 7); else if (d === 2) PX(g, ['.oo.', 'ohHo', 'ohHo', '.oo.'], pal, 4, 7); return; }
  if (u === 'pony') { if (d === 1) PX(g, CA_HBOV.pony, pal, 0, 9); else PX(g, ['ooo.', 'oiho', 'ohHo', 'oHo.', '.o..'], pal, d ? 1 : 0, 7); return; }
  // 色盤的 y 這時是帽子的顏色，髮繩換回紅的
  PX(g, chHeadRows(u, d).ov, Object.assign({}, pal, { y: PCX_RED, Y: PCX_REDD }), 0, 9);
}
// 髮帶：一個大蝴蝶結（正面在右上、背面在正中、側面在腦後），兩條帶尾（背面才看得到）；戴帽時看不到
const PCX_BOW = ['.oo.oo.', 'olrorro', 'orrDrDo', 'oDDoDDo', '.oo.oo.'], PCX_BOWB = PCX_BOW.slice(0, 4).concat('.orDro.', '.oroDo.', '..o.o..');
{ const F0 = chHeadAdd; chHeadAdd = function (g, k, d) {
  F0.apply(this, arguments); if (k.acc !== 'band' || !pcxOn(k) || XJR_HATS.test(k.head)) return;
  PX(g, d === 1 ? PCX_BOWB : PCX_BOW, { o: OUT, l: PCX_REDL, r: PCX_RED, D: PCX_REDD }, d === 1 ? 4 : d === 2 ? 1 : 9, d === 1 ? 3 : 1);
}; }
// 狐耳側面貼著頭頂長，不長在髻上；羽冠往上頂兩格、髻蓋在它前面
{ const F0 = xjrTop; xjrTop = function (c) {
  const k = c.look, h = c.head, r = k.race; if (!pcxOn(k) || c.kid) return F0.apply(this, arguments);
  const knot = r === 'yumin' && /^(pc_loop|twin)$/.test(k.head);
  F0.call(this, Object.assign({}, c, { look: pcxBase(k), head: r === 'fox' && (c.d === 2 || /^pc_(loopf|twinf)$/.test(k.head)) ? { rows: h.rows.slice(h.top), top: 0 } : knot ? { rows: h.rows, top: h.top + 2 } : h }));
  if (!knot) return;
  const [H, m, l] = caTone(k.wet ? shade(k.hair, .68) : k.hair); PX(c.g, h.rows.slice(0, h.top + 2), { o: OUT, H, h: m, i: l, y: PCX_RED, Y: PCX_REDD }, 0, -h.top); }; }

/* ---------- 頭像 ---------- */
{ const F0 = bstGeo; bstGeo = function (k) {
  if (!pcxOn(k)) return F0(pcxBase(k));
  const G = F0(Object.assign({}, k, { head: 'short', body: '', fem: k.sex === 'f' })); G.pcx = k; return G; }; }
// 眼：平常那一種（kind 'dot'）照臉型換，別的神情照舊、只加睫毛
{ const F0 = deEye; deEye = function (L, G, P, right, kind) {
  const k = G.pcx; if (!k || !/^(dot|glare|wet)$/.test(kind)) return F0.apply(this, arguments);
  const t = kind === 'dot' ? PCX_EYE[k.face] : 'round', w = 3, y = G.EY, x = right ? 32 - (G.W < 10 ? 10 : 9) - w : G.W < 10 ? 10 : 9, s = right ? 1 : -1, out = right ? x + w : x - 1, o2 = right ? x + w - 1 : x, inn = right ? x : x + w - 1;
  F0(L, G, P, right, t === 'narrow' ? 'narrow' : kind);
  if (t === 'up') { L.r(P.sk, inn, y, 1, 1); L.r(BST_PUP, out, y, 1, 1); L.r(BST_PUP, out, y - 1, 1, 1); }
  if (t === 'droop') { L.r(P.sk, o2, y, 1, 1); if (G.fem) L.r(P.sk, out, y, 1, 1); L.r(BST_PUP, o2, y + 1, 1, 1); L.r(BST_PUP, out, y + 2, 1, 1); L.r('#ffffff', right ? x : x + 1, y + 1, 1, 1); }
  if (k.sex === 'f') { const ly = t === 'droop' ? y + 1 : t === 'narrow' ? y + 1 : y; if (t === 'round' && kind === 'dot') { L.r(BST_PUP, x, y - 1, w, 1); L.r('#ffffff', x, y, 1, 2); } L.r(BST_PUP, out, ly, 1, 1); L.r(BST_PUP, out + s, t === 'up' ? ly - 1 : ly, 1, 1); }
}; }
{ const F0 = deBrow; deBrow = function (L, k, G, P, mood) {
  if (!pcxOn(k)) return F0(L, pcxBase(k), G, P, mood);
  const b = PCX_BOLD[k.face], m = k.sex !== 'f'; // 比瀏海再深一階才看得到；女的往上一格，不貼著睫毛
  P = Object.assign({}, P, { brow: k.race === 'baimin' ? P.brow : shade(P.hrD, .62) }); if (!m) G = Object.assign({}, G, { BY: G.BY - 1 });
  F0(L, Object.assign({}, pcxBase(k), { brow: m && b ? 'thick' : m || b ? '' : 'thin' }), G, P, mood);
  if (m && b) { L.mir(P.brow, 12 + (G.W < 10 ? 1 : 0), G.BY, 1, 1); L.mir(P.brow, 8 + (G.W < 10 ? 1 : 0), G.BY - 1, 1, 1); }
}; }
// 一條辮子：中軸 x、從 y 往下 n 列，紅繩收尾
function pcxBraid(L, P, x, y, n) {
  for (let i = 0; i < n; i++) { const w = i % 3 === 2 ? 2 : 4; L.r(P.hr, x - (w >> 1), y + i, w, 1); L.r(P.hrD, x + (w >> 1) - 1, y + i, 1, 1); if (w > 2) L.r(P.hrL, x - 2 + i % 3, y + i, 1, 1); }
  L.r(PCX_RED, x - 2, y + n, 4, 2); L.r(PCX_REDD, x, y + n + 1, 2, 1);
}
// 兩邊垂下來的髮：從 y0 到 y1
function pcxLocks(L, G, P, y0, y1, n) {
  const W = G.W + 1; for (let y = y0; y < y1; y++) { const w = y > y1 - 2 ? n - 1 : n; L.r(P.hr, 16 - W, y, w, 1); L.r(P.hrD, 16 + W - w, y, w, 1); if (y % 5) L.r(P.hrL, 17 - W, y, 1, 1); }
}
// 雙環髻：xs 兩個環的左邊、w 寬；中間的洞在 bstState 挖穿（這裡先挖，外框才不會蓋住），洞邊一圈亮的，黑髮也看得出是環
const pcxHole = (g, G, x, w) => g.clearRect(x + 2, 1, w - 4, G.HT - 1);
function pcxLoops(L, G, P, xs, w) {
  const H = G.HT, l = chMix(P.hrL, '#ffffff', bstLum(P.hr) < .2 ? .22 : 0);
  for (const x of xs) { L.r(P.hr, x + 1, 0, w - 2, H + 1); L.r(P.hr, x, 1, w, H - 1); L.r(P.hrD, x + w - 1, 1, 1, H - 1); L.r(P.hrD, x + 2, H, w - 3, 1); L.r(l, x + 1, 1, 1, H - 1); L.r(l, x + 2, 0, w - 4, 1); L.r(l, x + w - 2, 1, 1, H - 1); L.r(l, x + 2, H, w - 4, 1); pcxHole(L.g, G, x, w); L.r(PCX_RED, x + (x < 16 ? w - 4 : 0), H + 1, 4, 2); L.r(PCX_REDL, x + (x < 16 ? w - 4 : 0), H + 1, 2, 1); }
}
{ const F0 = bstState; bstState = function (g, k, G) {
  if (k.head === 'pc_loop') for (const x of [3, 21]) pcxHole(g, G, x, 8); else if (k.head === 'pc_loopf') for (const x of [9, 16]) pcxHole(g, G, x, 7);
  return F0.apply(this, arguments); }; }
const bstHead0 = bstHead;
const PCX_BHEAD = {
  pc_half(L, k, G, P) { bstHead0(L, Object.assign({}, k, { head: 'topknot', hat: '#c2402e' }), G, P); L.mir(P.hr, 17 - G.W, G.FT + 3, 2, 3); pcxLocks(L, G, P, G.EY - 1, G.TY + 5, 3); },
  pc_crop(L, k, G, P) {
    const F = G.FT, H = G.HT, W = G.W; [W - 4, W - 2, W - 1, W, W, W, W].forEach((w, i) => { L.sym(P.hr, H + i, w); L.r(P.hrD, 14 + w, H + i, 2, 1); });
    L.sym(P.sk, F + 4, W - 2); L.sym(P.skD, F + 3, W - 3); L.r(P.hr, 11, F + 3, 3, 1); L.r(P.hr, 17, F + 3, 2, 1);
    // 額前一撮翹起來
    for (const [x, n] of [[11, 2], [14, 3], [17, 2]]) { L.r(P.hr, x, H - n + 1, 2, n); L.r(P.hrL, x, H - n + 1, 1, 1); L.r(P.hrD, x + 1, H, 1, 1); }
    L.pts(P.hrL, [10, H + 1, 12, H + 1, 9, H + 2, 11, H + 2, 13, H + 2, 10, H + 3, 16, H + 2]); L.pts(P.hrD, [18, H + 2, 15, H + 3, 20, H + 4, 12, H + 4, 17, H + 4]);
    L.mir(P.hrD, 16 - W, F + 4, 1, 4); },
  pc_bob(L, k, G, P) {
    const F = G.FT, W = G.W + 2; bstCap(L, G, P, 'jag'); L.sym(P.hr, F + 3, G.W); L.sym(P.hr, F + 4, G.W); L.r(P.hrD, 13 + G.W, F + 3, 3, 2); for (const x of [10, 14, 18]) L.r(P.hrD, x, F + 3, 1, 2); L.r(P.hrL, 8, F + 1, 9, 1); L.r(P.hrL, 9, F + 2, 4, 1);
    for (let y = F + 1; y < G.CH + 1; y++) { const n = y > G.MY + 1 ? 5 : y > G.EY + 3 ? 4 : 3; L.r(P.hr, 16 - W, y, n, 1); L.r(P.hrD, 16 + W - n, y, n, 1); L.r(P.hr, 16 + W - n, y, 1, 1); if (y > F + 2 && y < G.MY) L.r(P.hrL, 17 - W, y, 1, 1); } },
  pc_two(L, k, G, P) { bstCap(L, G, P, 'part'); L.r(P.hrD, 15, G.HT, 1, 3); },
  pc_twoi(L, k, G, P) { PCX_BHEAD.pc_two(L, k, G, P); },
  pc_loop(L, k, G, P) { bstCap(L, G, P, 'jag'); pcxLoops(L, G, P, [3, 21], 8); pcxLocks(L, G, P, G.EY, G.MY + 2, 2); },
  pc_loopf(L, k, G, P) { bstCap(L, G, P, 'jag'); pcxLoops(L, G, P, [9, 16], 7); pcxLocks(L, G, P, G.EY, G.MY + 2, 2); },
  pc_twinf(L, k, G, P) {
    const H = G.HT; bstCap(L, G, P, 'jag');
    for (const x of [10, 16]) { L.r(P.hr, x + 1, H - 4, 4, 6); L.r(P.hr, x, H - 3, 6, 4); L.r(P.hrD, x + 4, H - 3, 2, 4); L.r(P.hrD, x + 1, H + 1, 4, 1); L.r(P.hrL, x + 1, H - 3, 2, 2); }
    L.mir(PCX_RED, 11, H + 1, 4, 1); L.mir(PCX_REDD, 11, H + 2, 4, 1); }
};
bstHead = function (L, k, G, P) {
  (PCX_BHEAD[k.head] || bstHead0)(L, k, G, P);
  if (!xjrOf(k)) pcxBow(L, k, G);
};
// 髮帶的結：兩片圓的、中間一個扣、兩條帶尾，貼在右上（有耳冠火苗的族等那些畫完再貼；狐、羽往下挪，不蓋耳朵與冠）
function pcxBow(L, k, G) {
  if (k.acc !== 'band' || !pcxOn(k) || XJR_HATS.test(k.head)) return;
  const r = k.race, x = r === 'fox' ? 22 : r === 'yumin' ? 21 : 19, y = G.HT + (r === 'fox' ? 9 : r === 'yumin' ? 4 : 0), c = PCX_RED, D = PCX_REDD, B = bstLayer();
  for (const a of [x, x + 6]) { B.r(c, a, y, 4, 4); B.r(D, a, y + 3, 4, 1); B.r(PCX_REDL, a + 1, y, 2, 1); }
  B.r(D, x + 4, y + 1, 2, 2); B.r(c, x + 2, y + 4, 2, 3); B.r(c, x + 6, y + 4, 2, 3); B.r(D, x + 3, y + 5, 1, 2); B.r(D, x + 7, y + 5, 1, 2); bstFlat(L.g, B);
}
{ const F0 = bstHairBack; bstHairBack = function (L, k, G, P) {
  F0(L, k.head === 'pc_half' || k.head === 'pc_bob' ? Object.assign({}, k, { head: 'long' }) : k, G, P);
  if (k.head === 'pc_bob') L.g.clearRect(0, G.CH + 1, 32, 32);
  if (k.under === 'pony') for (let y = G.EY - 1; y < G.TY + 6; y++) { const i = y - G.EY + 1, w = [3, 4, 5, 5, 5, 5, 5, 4, 4, 4, 3, 3, 2, 1][i] || 0; if (!w) break; L.r(P.hr, 2, y, w, 1); L.r(P.hrD, 1 + w, y, 1, 1); if (i > 1 && i < 9) L.r(P.hrL, 3, y, 1, 1); }
}; }
{ const F0 = bstFront; bstFront = function (L, k, G, P) {
  const y = G.MY - 1;
  if (/^pc_two/.test(k.head) || k.under === 'pc_two') { pcxBraid(L, P, 6, y, 9); pcxBraid(L, P, 26, y, 9); }
  if (k.under === 'braid') pcxBraid(L, P, 25, y, 9);
  if (k.under === 'long') pcxLocks(L, G, P, G.EY + 2, G.TY + 5, 3);
  if (k.under === 'lock') pcxLocks(L, G, P, G.EY + 1, G.MY + 1, 2);
  return F0.apply(this, arguments);
}; }
{ const F0 = bstBody; bstBody = function (L, k, G, P) {
  const b = k.body; if (!/^pc_/.test(b || '')) return F0.apply(this, arguments);
  const T = G.TY, hw = (y) => G.sh[y - T] || G.sh[G.sh.length - 1], [aD, a, aL] = caTone(bstHex(k.sash, '#c2402e')), p = caTone(P.pn), belt = (y, c, d, l) => { L.sym(c, y, hw(y) - 4); L.sym(d, y + 1, hw(y) - 4); L.r(l, 20 - hw(y), y, 4, 1); };
  if (b === 'pc_shan') { F0.call(this, L, Object.assign({}, k, { body: 'robe' }), G, P); return; }
  // 襦裙：淺色窄袖上衣、紅腰帶束在胸下、衣色的裙
  if (b === 'pc_ru') {
    F0.call(this, L, Object.assign({}, k, { body: 'tunic' }), G, Object.assign({}, P, { cl: P.tr, clD: P.trD, clL: P.trL, tr: P.cl, trD: P.clD, trOn: true }));
    belt(T + 5, a, aD, aL); for (let y = T + 7; y < 32; y++) { const w = hw(y) - 4; L.sym(P.cl, y, w); L.r(P.clD, 14 + w, y, 2, 1); for (const x of [11, 16, 20]) L.r(P.clD, x, y, 1, 1); }
    L.r(a, 14, T + 6, 4, 2); L.r(aD, 16, T + 7, 1, 2); return; }
  F0.call(this, L, Object.assign({}, k, { body: 'tunic' }), G, Object.assign({}, P, { trOn: true }));
  if (/duan/.test(b)) { belt(T + 7, a, aD, aL); return; }
  // 勁裝：深色的袖與肩、胸前衣色、兩道滾邊、銅扣皮腰帶
  for (let y = T; y < 32; y++) { const n = Math.max(2, hw(y) - 7); L.r(p[1], 16 - hw(y), y, n, 1); L.r(p[0], 16 + hw(y) - n, y, n, 1); if (y > T + 1) { L.r(P.tr, 16 - hw(y) + n, y, 1, 1); L.r(P.trD, 15 + hw(y) - n, y, 1, 1); } }
  L.r(p[2], 18 - hw(T + 1), T + 1, 2, 1); belt(T + 7, '#7a5236', '#4a3028', '#a07448'); L.r(BST_GOLD, 14, T + 7, 4, 2); L.r(BST_GOLDD, 16, T + 8, 2, 1);
}; }
{ const F0 = xjrBustTop; xjrBustTop = function (L, k, G, P, ...a) {
  F0.call(this, L, pcxBase(k), G, P, ...a); if (!pcxOn(k)) return;
  // 羽冠不蓋住環；火苗不蓋住抹額
  if (k.race === 'yumin' && k.head === 'pc_loop') pcxLoops(L, G, P, [3, 21], 8);
  if (k.race === 'yanhuo' && k.head === 'band') { const [d, m, l] = caTone(PCX_BLUE), W = G.W + 1; [l, m, d].forEach((c, i) => { L.sym(c, G.FT + 1 + i, W); L.r(d, 14 + W, G.FT + 1 + i, 2, 1); }); L.r(m, 9, G.FT + 1, 16, 1); }
  pcxBow(L, k, G); }; }
// 海捕文書上的一句樣貌：男女照選的寫
{ const F0 = lookDesc; lookDesc = function (e) { const s = F0.apply(this, arguments); return e === P && P.look && P.look.sex === 'f' ? s.replace(/漢子$/, '姑娘') : s; }; }
