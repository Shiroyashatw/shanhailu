'use strict';
/* V2-B5（第 50 批）怪的圖第三輪：王放大、主線八隻王 24×24、精英換樣、成群的、太像的。
 * 只換畫：不動 FOE、FOE_SPR、佔的格子與規則。window.VE_OFF（載入前設）＝全部畫回原樣。
 * 新畫法登記在 CB 的「ve_代號」底下，只有 foeLook 會指過來：原來的鍵還有寵物、坐騎在借用，不改。
 * 加一種：VE.怪的代號 = { …照 art_beast2.js 的寫法 }；n: 24 的是王，畫在 24×24 的格子上，那一格由 drawEnt 畫成一格半。 */
const VE = {}, VE_K = 1.5, VE_MAX = 2;
if (!window.VE_OFF) {

/* ---------- 共用的小工具 ---------- */
const flip = (R) => R.map(r => [...r].reverse().join(''));
const beat = (pose) => (pose === 's1' || pose === 'w1' || pose === 'w3' || pose === 'r1' ? 1 : 0);
const line = (G, pts, ch) => pts.forEach(([x, y]) => cbSet(G, x, y, ch));
// 一把尾巴：從 (x, y) 往外撒 n 條，尖端換色，兩格輪流擺
const tails = (G, x, y, n, a0, a1, len, f, ch, tip) => { for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / (n - 1) + (f ? .07 : -.07) * (i % 2 ? 1 : -1); for (let r = 0; r <= len; r++) cbSet(G, Math.round(x + Math.cos(a) * r), Math.round(y - Math.sin(a) * r), r > len - 3 ? tip : ch); } };
// 第四種材質 D（cbPut 只認 A–C）
const putD = (G, R, x0, y0) => { cbPut(G, R.map(r => r.replace(/D/g, '.')), x0, y0); const on = (x, y) => R[y] !== undefined && R[y][x] === 'D'; R.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (on(x, y)) cbSet(G, x0 + x, y0 + y, 'D' + (!on(x, y - 1) ? 3 : !on(x, y + 1) ? 1 : 2)); }); };
// 24×24 的四條腿：姿勢照 CB_POSE；xs [近後, 遠後, 近前, 遠前]，near 只畫近的或遠的
const legs = (G, xs, y, n, t, pose, near, ch, ft) => { const l = (CB_POSE[pose] || CB_POSE.s0).l; xs.forEach((x, i) => { if ((i % 2 === 0) === near) cbLeg(G, x, y, n, Math.round(l[i][0] * 1.5), Math.round(l[i][1] * 1.5), near ? ch : '0', near ? ft : '0', near ? t : t - 1); }); };

/* ---------- 精英：深一階的毛色、背脊一排亮毛、眼睛發光 ---------- */
const elite = (D, ridge, eye) => { const dk = (h) => lwMix(h, '#241a3c', .42); return Object.assign({}, D, { own: 1, fur: dk(D.fur), mat: D.mat && Object.fromEntries(Object.entries(D.mat).map(([k, v]) => [k, dk(v)])), pal: Object.assign({}, D.pal, { e: eye, v1: ridge, v2: lwMix(ridge, '#ffffff', .5) }), draw(G, d, pose) {
  (D.draw || cbQuad)(G, D, pose); const T = []; for (let x = 0; x < 16; x++) { let y = 0; while (y < 16 && !G.c[y * 16 + x]) y++; if (y < 13) T.push([x, y]); }
  T.slice(1, -3).forEach(([x, y], i) => { cbSet(G, x, y, 'v1'); if (i % 2 === 0) cbSet(G, x, Math.max(0, y - 1), 'v2'); });
} }); };
VE.wolf_e = elite(CB.wolf, '#ff8a4a', '#ff5a3a');
VE.bug_e = elite(CB.bug, '#8ae04a', '#d8ff6a');
VE.corpse_e = elite(CB.corpse, '#ffb03a', '#ff5a3a');
VE.serpent_e = elite(CB.serpent, '#ffc83a', '#8affc0');
VE.bogcorpse_e = elite(CB.bogcorpse, '#e8d85a', '#ff7a4a');

/* ---------- 成群的：後面兩隻、前面一隻大的，影子連成一片 ---------- */
const swarm = (o) => Object.assign({ own: 1, floor: 14, loop: 180, sh: [1, 14], draw(G, D, pose) { const f = cbF(pose) % 4, h = (i) => (D.hop ? D.hop[(f + i) % 4] : 0); [[0, 1], [8, 0]].forEach(([x, y], i) => cbPut(G, D.fr[(f + i) % 2], x, y + h(i))); const B = D.big[f % 2]; cbPut(G, B, 3, 15 - B.length - h(2)); } }, o);
VE.zz_gu = swarm({ fur: '#8a68b8', fly: 1, loop: 130, hop: [0, 1, 0, 0], pal: { e: '#d8ff6a', g: '#8ae04a', w: '#e4ecfa', W: '#a8b4d8', K: '#2a2030' }, fr: [['.w..w..', '.Ww.Ww.', '..aaaa.', 'agagaae', '.1.1.1.'], ['.......', 'wwWwW..', '..aaaa.', 'agagaae', '.1.1.1.']],
  big: [['.ww..ww..', '.wwW.wW..', '..aaaaa..', '.agaagaa.', 'agagaaeKe', '.aaaaaaa.', '..1.1.1..'], ['.........', 'www..www.', '.wwaaaW..', '.agaagaa.', 'agagaaeKe', '.aaaaaaa.', '..1.1.1..']] });
VE.gc_swarm = swarm({ fur: '#f0cc3c', loop: 240, pal: { K: '#4a3040', g: '#b8ff7a', e: '#ffffff' }, fr: [['.....g.', '.aaaKg.', 'aKaaaKK', 'aaaKaeK', 'K.K.K..'], ['......g', '.aaaKg.', 'aKaaaKK', 'aaaKaeK', '.K.K.K.']],
  big: [['......g.g', '..aaa..g.', '.aKaaKKK.', 'aaaaaKeKe', 'aKaaKKKKK', 'aaaaaaKK.', 'K.K..K...'], ['.......gg', '..aaa.g..', '.aKaaKKK.', 'aaaaaKeKe', 'aKaaKKKKK', 'aaaaaaKK.', '.K..K.K..']] });
VE.bsx_rats = swarm({ fur: '#90789c', loop: 150, pal: { e: '#ff4a3a', p: '#f4a8b0', K: '#2a2030', w: '#e8dce8' }, fr: [['p...pp.', 'p..apaa', '.aaaaea', 'aaaaaap', '1.1.1..'], ['....pp.', 'p..apaa', 'paaaaea', 'aaaaaap', '.1.1.1.']],
  big: [['....pp.pp', 'p...papap', 'p..aaaaaa', '.paaaaeae', '..aaaaaap', '..aaawwww', '..p.p.p..'], ['....pp.pp', '.p..papap', 'p..aaaaaa', 'p.aaaaeae', '.paaaaaap', '..aaawwww', '.p.p.p...']] });
VE.dsx_leech = swarm({ fur: '#7a9450', loop: 260, pal: { r: '#f05a4a', y: '#e4f07a', R: '#8a2030', w: '#fff0d8' }, fr: [['..aaa..', '.aayaa.', '.a...ar', 'aa...rr', '11...rR'], ['.......', '.......', '.aaaaa.', 'ayayarr', '1111.rR']],
  big: [['..aaaa...', '.aayyaa..', 'aaa..arr.', 'aa..rrrrr', 'aa..rwRwr', '11...rrr.'], ['...aaa...', '..ayyaa..', '.aa..aaa.', '.aa..rrr.', 'aa..rwRwr', '11...rrr.']] });
VE.bsx_shi = swarm({ fur: '#a8dcf4', loop: 170, pal: { K: '#24406c', w: '#ffffff', b: '#5a9cd0' }, fr: [['w.w.w..', '.aaaaa.', 'waaaKaK', 'aaaaaaa', 'b.b.b..'], ['.......', 'wawawa.', 'waaaKaK', 'aaaaaaa', '.b.b.b.']],
  big: [['.w..w....', '.ww.ww.w.', 'waaaaaaa.', 'aawaaKaaK', 'waaaaKaaK', '.aaaaaaa.', '.b.b.b.b.'], ['.........', '.w..w..w.', 'wwaawaaa.', 'aawaaKaaK', 'waaaaKaaK', '.aaaaaaa.', 'b.b.b.b..']] });
VE.hs2_crab = swarm({ fur: '#ec6438', loop: 190, mat: { C: '#ffa05a' }, pal: { K: '#2a2030', w: '#fffaf0' }, fr: [['C.....C', 'C.K.K.C', 'Caaaaa1', '.aaaaa.', '1.1.1.1'], ['.......', 'C.K.K.C', 'CaaaaaC', '.aaaaa.', '.1.1.1.']],
  big: [['CC.....CC', 'C.wK.wK.C', 'CCwK.wKCC', '.CaaaaaC.', '.aaaaaaa.', '.aaKKKaa.', '1.1...1.1'], ['C.......C', 'CCwK.wKCC', '.CwK.wKC.', '.CaaaaaC.', '.aaaaaaa.', '.aaKKKaa.', '.1.1.1.1.']] });
VE.qg_birds = swarm({ fur: '#d8904c', fly: 1, loop: 130, hop: [0, 1, 1, 0], mat: { B: '#8c94ac' }, pal: { K: '#3a2a30', w: '#fff0d0', W: '#c8a878', l: '#6ae0d0', y: '#ffd050' }, fr: [['.wW....', '.wwW...', 'B.aaaa.', 'BBaaaly', 'B.1aa..'], ['.......', 'B.aaaa.', 'BBwwaly', 'B.wwW..', '..wW...']],
  big: [['..ww.....', '..wwW.aa.', 'B.wwWaaaa', 'BBBaaaKKa', 'B.BaaaKly', '...aaaaa.', '....y.y..'], ['......aa.', 'B....aaaa', 'BBBaaaKKa', 'B.wwwaKly', '..wwWaaa.', '..wW.....', '.....y.y.']] });
VE.zy_bees = swarm({ fur: '#ffc83a', fly: 1, loop: 100, hop: [0, 1, 0, 0], pal: { s: '#4a2c38', K: '#2a2030', w: '#f4fbff', W: '#b8d8e8', p: '#ff9a7a' }, fr: [['.ww.ww.', '..wWw..', '.asasa.', 'sasasaK', '.asasa.'], ['.......', '.wwWww.', '.asasa.', 'sasasaK', '.asasa.']],
  big: [['.ww..ww..', '.wwW.wW..', '..asaaa..', '.sasaaaa.', 'ssasaaKaK', '.sasaapaa', '..asaaa..'], ['.........', 'wwW..wwW.', '..asaaa..', '.sasaaaa.', 'ssasaaKaK', '.sasaapaa', '..asaaa..']] });
VE.ss3_gull = swarm({ fur: '#f8f8fc', fly: 1, loop: 160, hop: [0, 0, 1, 1], pal: { K: '#2a3048', y: '#ffb040', g: '#8a9ab8', G: '#4a5a78' }, fr: [['Gg.....', '.gg.aa.', '.ggaaKa', 'aaaaaay', '..aaa..'], ['.......', '....aa.', 'GgggaKa', 'aggaaay', '..aaa..']],
  big: [['GG.......', 'Ggg..aaa.', '.gggaaaaa', '..ggaaaKa', 'aaggaaayy', '.aaaaaaa.', '...y.y...'], ['.....aaa.', '....aaaaa', 'GGgggaaKa', '.ggggaayy', 'aagggaaa.', '.aaaaaa..', '...y.y...']] });

/* ---------- 一團加兩個眼的：各給一個輪廓 ---------- */
// 紅霧妖：一對彎角、兩隻張開的爪、尾巴捲成一勾
VE.wraith = { own: 1, fur: '#ec5a64', out: '#6a1c38', floor: 14, pal: { K: '#5a1230', e: '#ffe27a', h: '#fff0d8', q: '#f8949a' }, draw(G, D, pose) {
  const f = beat(pose), y = pose === 'z0' ? 1 : f, up = pose === 'a0' ? -2 : 0;
  cbPut(G, ['hh......hh', 'h........h', 'hh......hh', '.aaaaaaaa.', 'aaaaaaaaaa', pose === 'z0' ? 'aaaaaaaaaa' : 'aaKeaaKeaa', 'aaKKaaKKaa', 'aaawKKwaaa', '.aaaaaaaa.', '..aaaaaa..', '...aaaaa..'], 3, y);
  for (const s of [0, 1]) { const c = ['a.a', 'aaa', '.aa']; cbPut(G, s ? flip(c) : c, s ? 13 : 0, 7 + y + up + (f ? s : 1 - s)); }
  cbPut(G, f ? ['.aaa....', '..aaa..a', '...aaaaa'] : ['.aaaa...', '..aaa...', '...aaaaa'], 4, 11 + y); } };
VE.wraith_e = elite(VE.wraith, '#ffd04a', '#ffffff');
// 霧客：大斗笠垂著霧紗，手裡一盞燈
VE.wg3_ghost = { own: 1, fur: '#f8e8ec', floor: 14, mat: { A: '#c84c68', B: '#e8a0b0' }, pal: { K: '#4a1a30', y: '#ffe27a', Y: '#ff9a4a', p: '#f0909a', h: '#7a3048' }, draw(G, D, pose) {
  const f = beat(pose), y = f;
  cbPut(G, f ? ['.BBBBBBB', '..BBBBB.', '...BBB..'] : ['BBBBBBB.', '.BBBBB..', '..BBB...'], 3, 11 + y);
  cbPut(G, ['BaaaaaaaaB', 'BaKKaaKKaB', 'BapaaaapaB', 'BBaaKKaaBB', 'BBBBBBBBBB', '.BBBBBBBB.'], 2, 6 + y);
  cbPut(G, ['.....A.....', '....AAA....', '..AAAAAAA..', 'AAAAAAAAAAA', '1AAAAAAAAA1'.replace(/1/g, 'A')], 1, 1 + y);
  line(G, [[12, 10 + y], [13, 9 + y], [14, 9 + y]], 'h'); cbPut(G, ['h', 'y', 'Y'].map(c => c + c), 14, 10 + y); } };
// 血月影：一彎血月，影子抱著它
VE.klx_shade = { own: 1, fur: '#f03a40', out: '#4a0c1c', floor: 14, mat: { A: '#7a2048' }, pal: { K: '#ffe0c8', q: '#ff7a6a' }, draw(G, D, pose) {
  const f = beat(pose), y = 1 + f;
  cbPut(G, ['...aaaaa....', '.aaaaa......', 'aaaa........', 'aaa.........', 'aaa.........', 'aaa........a', 'aaaa......aa', 'aaaaaa..aaaa', '.aaaaaaaaaa.', '..aaaaaaaa..', '....aaaa....'], 2, y);
  cbPut(G, ['..AA.', '.AAAA', 'AAAAA', pose === 'z0' ? 'AAAAA' : 'AKAKA', 'AAAAA', '.AAAA'], 7, 1 + y + (pose === 's1' ? 1 : 0)); cbPut(G, [f ? 'A.A' : '.A.', 'A.A'], 8, 11 + y);
  for (const [x, yy] of f ? [[1, 12], [14, 4]] : [[1, 13], [14, 3]]) cbSet(G, x, yy, '*q'); } };
// 淵影：頭上垂著一盞自己的燈，兩側是鰭
VE.hyn_yuan = { own: 1, fur: '#345888', out: '#101828', floor: 14, mat: { A: '#4aa0b8' }, pal: { K: '#101828', e: '#e8ffff', w: '#f0ffff', u: '#ffe88a', U: '#fffbe0', s: '#5ab0c0' }, draw(G, D, pose) {
  const f = beat(pose), mv = pose[0] === 'w' || pose[0] === 'r', y = mv && f ? -1 : 0, o = pose === 'a0' ? 1 : 0;
  line(G, [[6, 3 + y], [7, 2 + y], [8, 1 + y], [9, 1 + y], [10, 1 + y], [11, 2 + y]], 's'); cbPut(G, ['uu', 'Uu'], 11, 3 + y + f);
  for (const s of [0, 1]) { const c = f ? ['A..', 'AA.', 'AAA', '.AA'] : ['...', 'AA.', 'AAA', 'AA.']; cbPut(G, s ? flip(c) : c, s ? 12 : 0, 7 + y); }
  cbPut(G, ['...aaaaa..', '.aaaaaaaa.', 'aaaaaaaaaa', pose === 'z0' ? 'aaaaaaaaaa' : 'aaaeKaaeKa', 'aaaKKaaKKa', 'aaaaaaaaaa', o ? 'aawKwKwKwa' : 'aaawKwKwaa', o ? 'aaKKKKKKaa' : 'aaaaaaaaaa', '.aaaaaaaa.'], 3, 4 + y);
  cbPut(G, ['aaa', 'aaa'], 4 + (mv && f ? 1 : 0), 13); cbPut(G, ['aaa', 'aaa'], 9 - (mv && f ? 1 : 0), 13); } };
// 凍醒的東西：半個身子還卡在方方一塊冰裡
VE.hyn_frozen = { own: 1, fur: '#a0d8f4', out: '#3a6a9c', floor: 14, mat: { A: '#4c5c88' }, pal: { i: '#d8f4ff', I: '#ffffff', j: '#6ab0dc', K: '#1c2844', e: '#ffe27a', W: '#f4fbff' }, draw(G, D, pose) {
  const f = beat(pose), st = CB_POSE[pose] ? CB_POSE[pose].l : CB_POSE.s0.l, y = f && pose !== 's1' ? -1 : 0;
  for (const [x, i] of [[4, 0], [9, 1]]) for (let r = 12; r < 15 - st[i][1]; r++) cbPut(G, [r > 12 ? 'AAA' : 'AAA'], x + (r > 12 ? st[i][0] : 0), r);
  cbPut(G, ['A.', 'AA', '.A', '.A'], 0, 7 + y + (pose === 'a0' ? -3 : f)); cbPut(G, ['.A', 'AA', 'A.', 'A.'], 14, 7 + y + (pose === 'a0' ? -3 : 1 - f));
  cbPut(G, ['aaaaaaaaaaaa', 'aIIaaaaaaaaj', 'aIaaaaaaIaaj', 'aaAAAAAAAaaj', 'aAAAAAAAAAaj', pose === 'z0' ? 'aAAAAAAAAAaj' : 'aAAKeAAKeAaj', 'aAAKKAAKKAaj', 'aAAAAKKAAAaj', 'aaAAAAAAAajj', 'iaaaaaaaajjj', 'jjjjjjjjjjjj'], 2, 2 + y);
  cbPut(G, ['A.AA.A', 'AAAAAA'], 5, y + 1); } };
// 霧影：長著枯枝一樣的角，兩條長手垂到地上
VE.zb_shadow = { own: 1, fur: '#566082', out: '#1c2034', floor: 14, mat: { A: '#8a94b0' }, pal: { e: '#ffffff', w: '#c8f0ff', q: '#a0b0c8' }, draw(G, D, pose) {
  const f = beat(pose), y = f, up = pose === 'a0' ? -4 : 0;
  for (const s of [0, 1]) { const c = ['A..A.', '.A.A.', '.AAA.', '...AA']; cbPut(G, s ? flip(c) : c, s ? 9 : 2, y - 0); }
  for (const s of [0, 1]) { const c = ['.aa', 'aa.', 'aa.', 'aa.', 'aa.', 'a.a']; cbPut(G, s ? flip(c) : c, s ? 13 : 0, 8 + up + (f ? s : 1 - s)); }
  cbPut(G, ['..aaaaaa..', '.aaaaaaaa.', 'aaaaaaaaaa', pose === 'z0' ? 'aaaaaaaaaa' : 'aaeeaaeeaa', 'aaewaaewaa', 'aaaaaaaaaa', '.aaaaaaaa.', '.aaaaaaaa.', f ? '..aaaaaaa.' : '.aaaaaaa..', f ? '...a.aa.a.' : '.a.aa.a...'], 3, 4 + y); } };
// 灰屍：頭缺了一角，缺口冒著煙，胸口還有一塊炭在燒
VE.yzu_ash = Object.assign({}, CB['yzu:ash'], { fur: '#c8bcb2', mat: { A: '#7c7078' }, pal: Object.assign({}, CB['yzu:ash'].pal, { f: '#ff8a3a', F: '#ffe070', s: '#a8a0a8', S: '#d8d0d0' }),
  head: [['.....aaa..', '.a.aaaaaa.', 'aaaaaaaaaa', 'aaaaKKaKKa', 'afaaKeaKea', 'aFfaaaaaaa', '.afaaKKKa.', '..aaaaaa..'], 3, 2], body: [['AAAAAAA', 'AAAfFAA', 'AAfFFfA', 'A.AAfAA'], 4, 10], arm: { h: '2', c: 'A' },
  top(G, pose, dx, dy) { cbPut(G, beat(pose) ? ['.sS.', '..sS', '.Ss.'] : ['sS..', '.sS.', '.Ss.'], 2 + dx, dy); } });

/* ---------- 四腳獸：每種一個記得住的地方 ---------- */
// 盲鼬：閉著眼、仰頭聞味道的大粉紅鼻子、挖土的大前爪
VE.bsx_mangyou = Object.assign({}, CB['bsx:weasel'], { fur: '#cfc0a8', pal: { p: '#f08a9a', P: '#ffc8cc', w: '#f6f0e2', K: '#5a4a50', c: '#fff6e0' }, body: [['..aaaaa..', '.aaaaaaaa', 'aaaaaaaaa', 'aaa111aww'], 2, 9],
  head: [['...a...P.', '..aaaapPp', '.aaKKaapp', '.aaaaww..', 'aaaww....', 'aaaw.....', 'aaa......'], 7, 3], leg: { y: 12, n: 3, x: [3, 4, 9, 11], ft: 'c', t: 2 },
  tail: [[['aa...', '.aaa.', '..aaa'], 0, 8], [['.a...', 'aaaa.', '..aaa'], 0, 8], [['aaaa', '.aaa'], 0, 9], [['aa..', 'aaa.', '.aaa'], 0, 7]] });
// 偷蛋的雪貂：背上馱著一顆花蛋、尾巴尖是黑的
VE.klx_marten = Object.assign({}, CB['zz:klx_marten'], { fur: '#f0ece8', pal: { w: '#fffdf8', G: '#8ad0c0', g: '#5a9c94', y: '#f4e8a8', k: '#2a2030', T: '#4a4050' }, body: [['.aaaaaaaa', 'aaaaaaaaa', 'aaa111awww'.slice(1)], 3, 10], head: [['.2..2.', 'a3333.', 'aa2e2k', '.awww.'], 9, 7], leg: { y: 12, n: 3, x: [4, 5, 9, 10], ft: '1' },
  tail: [[['TT..', 'TTa.', '.aaa', '..aa'], 0, 8], [['.TT.', 'TTa.', '.aaa', '..aa'], 0, 8], [['TTaa', '.Taa'], 0, 10]],
  back(G, pose, dy) { const y = 4 + dy + (pose === 's1' ? 0 : 0); cbPut(G, ['.yy..', 'yGyy.', 'yyygy', 'yGyyg', 'yyyGg', '.ygg.'], 4, y); } });
// 犰狳：兔耳、鳥嘴、瞪圓的眼、一條翹起來的蛇尾
VE.fsg_qiuyu = Object.assign({}, CB['fsg:qiu'], { fur: '#b89468', pal: Object.assign({}, CB['fsg:qiu'].pal, { K: '#2a2030', t: '#ff6a5a', w: '#fff0d0' }), body: [['..aaaa..', '.aaaaaaa', 'aaaaaaaa', 'aaaaaaaa', '.aa11www'], 3, 8],
  head: [['a.a...', 'apap..', 'apap..', '.aaaa.', 'aYYKa.', 'aYYKyy', 'aaaaQy', '.aaa..'], 8, 1], tail: [[['ss...', 'Kst..', 'ss...', '.ss..', '.Ss..', '..Ss.', '...ss'], 0, 4], [['.ss..', '.Kst.', '.ss..', 'ss...', 'Ss...', '.Ss..', '..sss'], 0, 4], [['ss...', 'Kss..', '..sSs'], 0, 7]] });
// 惡犬：立起來的尖耳、一圈鐵釘項圈、張著的大嘴、拖著半截斷鏈
VE.nsb_dog = Object.assign({}, CB['zz:nsb_dog'], { fur: '#7c4630', mat: { C: '#8c94ac' }, pal: { e: '#ffd040', w: '#fff6e8', K: '#2a1a20', r: '#e85a5a', S: '#e8eef8' }, body: [['.0a0aaaaa', 'aaaaaaaaa', 'aaaaaaaaa', 'aa111aaaa'], 2, 7],
  head: [['a..a....', 'aa.aa...', 'aaaaaaa.', 'aaKeaaaK', 'aaaaaaaa', 'aaawKwKw', 'aaarrrr.', '.aawawa.'], 8, 1], tail: [[['aa', '.a', '.a'], 1, 5], [['a.', 'aa', '.a'], 1, 5], [['aaa'], 0, 7], [['a.', 'a.', 'aa'], 1, 4]],
  top(G, pose, dx, dy) { if (pose === 'z0') return; line(G, [[7, 8 + dy], [8, 9 + dy], [9, 10 + dy], [10, 10 + dy]], 'C2'); line(G, [[7, 6 + dy], [6, 8 + dy], [8, 11 + dy]], 'S'); line(G, [[10, 11 + dy], [11, 12 + dy], [10, 13 + dy]], '*C3'); } });

/* ---------- 斷開或認不出的 ---------- */
// 散件：零件自己兜成一個搖搖晃晃的小人：彈簧脖子、扳手當手、一大一小兩個輪子
VE.hwx_bits = { own: 1, fur: '#ece4da', floor: 14, loop: 260, mat: { B: '#8c94ac', C: '#e0a48c', D: '#c8925c' }, pal: { K: '#4a4458', l: '#4ad8c8', L: '#e0fff8', y: '#e0b050' }, draw(G, D, pose) {
  const f = cbF(pose) % 4, h = [0, 1, 1, 0][f], s = [0, 0, 1, 1][f];
  putD(G, f % 2 ? ['.DD.', 'DKyD', 'DyKD', '.DD.'] : ['.DD.', 'DyKD', 'DKyD', '.DD.'], 3, 11); cbPut(G, ['BB', 'BB'], 10, 13);
  cbPut(G, ['CCCCCC', 'CKCCKC', '.CCCC.'], 5, 9); cbPut(G, ['B.', '.B', 'B.'], 8, 6 + h);
  cbPut(G, ['.aaaaa.', 'aaaKKKa', 'aaaKlKa', 'aaaKKKa', '.aKaKa.'], 5 + s, 1 + h); cbSet(G, 5 + s + 2, h, 'y');
  cbPut(G, ['B.B', 'BBB', '.B.', '.B.'], 12, 6 + s); cbPut(G, ['aa.', '.aa', '..a'], 1, 7 + (1 - s)); } };
// 只剩一隻手的：五根指頭撐著走，手腕纏布、手背上畫了一隻眼
VE.hwx_hand = Object.assign({}, CB['hwx:hand'], { fur: '#f0b8a0', mat: { A: '#b8b0bc' }, pal: { K: '#4a3040', w: '#fffaf4', l: '#4ad8c8', s: '#e8e0e8' }, draw(G, D, pose) {
  const f = cbF(pose), mv = pose[0] === 'w' || pose[0] === 'r', y = pose === 'z0' ? 2 : pose === 'a0' || pose === 's1' ? 1 : 0, u = mv && f % 2;
  cbPut(G, ['.sAsA.', '.AsAs.', '.sAsA.'], 5, y);
  cbPut(G, ['.....aaaaa.....', '...aaaaaaaaa...', '.aaaawwwaaaaaa.', pose === 'z0' ? 'aaaaaKKKaaaaaaa' : 'aaaaawlKwaaaaaa', 'aa.aaawwwaaa.aa', 'aa.aaaaaaaaa.aa', 'aa.aa.aaa.aa.aa'], 0, 3 + y);
  const F = (x, up) => { for (let r = 10 + y; r < 15 - up; r++) cbPut(G, [r === 14 - up ? 'ww' : r & 1 ? 'a1' : 'a2'], x, r); }; F(0, u ? 3 : 1); F(3, u ? 0 : mv ? 2 : 0); F(6, u ? 2 : 0); F(10, u ? 0 : mv ? 2 : 0); F(13, u ? 3 : 1); } });
// 沒有腿的：上半身撐在地上，一手往前抓，後面拖著一截布
VE.hwx_crawl = Object.assign({}, CB['hwx:crawl'], { draw(G, D, pose) {
  const f = cbF(pose), mv = pose[0] === 'w' || pose[0] === 'r', L = mv ? [0, 1, 2, 1][f] : pose === 's1' ? 1 : 0, z = pose === 'z0' ? 2 : 0;
  cbPut(G, L % 2 ? ['.AA..', 'AsA..', '.AsAA'] : ['.....', 'AAA..', 'AsAAA'], 0, 12); cbPut(G, ['.AAAAAA', 'AAAAAAA', 'AAAAAAA', 'BBBBBBB'], 3, 9 + (z ? 1 : 0));
  cbPut(G, z ? daShut(DA_DHEAD, D) : DA_DHEAD, 3, 1 + z + (pose === 's1' ? 1 : 0));
  if (pose === 'a0') cbPut(G, ['...C.C', '..CCC.', '.CC...', 'CC....'], 10, 7); else cbPut(G, ['CC....', '.CCC..', '..CCCC', '...C.C'], 9 + (L > 1 ? 0 : L), 11);
  cbPut(G, ['CC', 'CC', 'CCC'], 4 + (mv ? 2 - L : 0), 12); } });
// 多手的失敗品：六條手臂張成一把扇
VE.ss3_arms = Object.assign({}, CB['ss3:arms'], { arm: null, head: [DA_DHEAD.slice(0, 8), 3, 3], body: [['aaaaaaa', 'AAAAAAA', 'aaaaaaa'], 4, 11], leg: { x: [5, 8], c: 'A', ft: 'B2' }, back(G, pose, dx, dy) {
  const f = beat(pose); [[-1, 'C'], [1, 'B']].forEach(([s, m]) => { const X = (n) => (s < 0 ? 3 - n : 12 + n); [[[[0, 6], [1, 5], [1, 4], [1, 3], [1, 2]], 0], [[[0, 10], [1, 10], [2, 9], [3, 8]], 1]].forEach(([p, o]) => { const d = (f + o) % 2; p.forEach(([n, y], i) => { cbSet(G, X(n), y + d, m + (i === p.length - 1 ? '4' : '2')); }); const [n, y] = p[p.length - 1]; cbSet(G, X(n - 1), y - 1 + d, m + '3'); cbSet(G, X(n), y - 1 + d, m + '3'); }); }); } });
// 走不直的：一條腿是木棍，身子歪一邊，拄著一根拐
VE.ss3_limp = Object.assign({}, CB['ss3:limp'], { draw(G, D, pose) {
  const f = cbF(pose), mv = pose[0] === 'w' || pose[0] === 'r', b = beat(pose), z = pose === 'z0' ? 2 : 0, t = mv ? [0, 1, 0, -1][f] : 0;
  for (let i = 0; i < 9; i++) cbSet(G, 13 + (i > 6 && t > 0 ? 1 : 0), 14 - i, 'y'); cbPut(G, ['yyy'], 12, 5);
  for (let i = 0; i < 4; i++) cbSet(G, 4 + (i > 1 ? t : 0), 11 + i, i ? 'y' : 'C2'); cbPut(G, ['AA', 'AA', 'BB'], 7, 12);
  cbPut(G, ['aaaaaaa.', '.AAAAAAA', '.aaaaaaa', '..AAAAAA'], 3, 8 + z); cbPut(G, ['CC', '.C'], 11, 9 + z); cbPut(G, ['C', 'C', 'C'], 2 - (t < 0 ? 1 : 0), 9 + z);
  cbPut(G, z ? daShut(DA_DHEAD, D) : DA_DHEAD, 1 - (t < 0 ? 1 : 0), b + z); }, pal: Object.assign({}, CB['ss3:limp'].pal, { y: '#b8824a' }) });
// 被棄的神像：坐在裂了的蓮座上，背後的光圈缺一塊，青苔爬到肩上
VE.ds_idol = { own: 1, fur: '#cda07c', floor: 14, stiff: 1, mat: { A: '#a86450', B: '#6aa04e', C: '#e8bc58', D: '#8c8494' }, pal: { K: '#4a3034', p: '#e88a78', G: '#fff0b0' }, draw(G, D, pose) {
  const y = pose === 'w1' || pose === 'w3' || pose === 'r0' ? -1 : 0, n = pose === 's1' || pose === 'z0' ? 1 : 0;
  [[4, 1], [5, 0], [6, 0], [7, 0], [8, 0], [3, 2], [2, 3], [2, 4], [1, 5], [1, 6], [1, 7], [2, 8], [2, 9], [13, 4], [14, 5], [14, 6], [14, 7], [13, 8], [13, 9]].forEach(([x, yy], i) => { cbSet(G, x, yy + 1 + y, i % 3 ? 'C2' : 'C4'); cbSet(G, x + (x < 8 ? 1 : -1), yy + 1 + y, 'C1'); });
  cbPut(G, ['.AAAAAAAA.', 'BAAaaaaAAA', 'BBAAKKAAAA'], 3, 9 + y);
  cbPut(G, ['...aa...', '.aaaaaa.', 'aaaCaaBB', 'aaaaaaaB', pose === 'z0' ? 'aaaaaaaa' : 'aKKaaKKa', 'aaaaaaaa', 'paaKKaap'], 4, 1 + y + n);
  putD(G, ['D..D..D..D..D', 'DDDDDKDDDDDDD', '.DDDDDKDDDDD.'], 1, 12 + y); cbSet(G, 12, 13 + y, 'B2'); cbSet(G, 11, 13 + y, 'B3'); } };
// 沼蛭：後半截貼地、前半截立起來，頂上一張圓吸盤嘴
const leech = (o) => Object.assign({ own: 1, floor: 14, fur: '#6c6440', pal: { y: '#e0c850', r: '#e85a4a', R: '#7a1c30', w: '#fff0d8' }, draw(G, D, pose) {
  const s = { s0: 0, s1: 1, w0: 0, w1: 2, w2: 1, w3: 2, r0: 2, r1: 1, a0: 0 }[pose] || 0, M = ['.rrr.', 'rwRwr', 'rRRRr', 'rwRwr', '.rrr.'];
  if (pose === 'z0') return cbPut(G, ['...aaaaaa...', '.aaayyayyaa.', 'aaaaaaaaaaaa', 'a1111111111a'], 2, 11);
  if (s === 2) { cbPut(G, ['....aaaa....', '..aayyyyaa..', '.aaaa11aaaa.', 'aaaa....aaaa', 'aaa......aaa'], 0, 10); return cbPut(G, M, 10, 8); }
  cbPut(G, ['aaaaaaaa.', 'ayayyayaa', 'aaaaaaaaa', '.1111111.'], 1, 11); cbPut(G, ['.aaaa', 'aaya.', 'aaya.', 'aayaa', '.aaaa'].map(r => r), 6 + s, 7); cbPut(G, M, 8 + s, 3 + s); } }, o);
VE.leech = leech({});
VE.leech_e = elite(VE.leech, '#ffa040', '#ffffff');
// 船蛭：扁長一條、背上黏著一排藤壺、兩側有划水的膜
VE.hs2_leech = { own: 1, fur: '#44688c', floor: 14, mat: { B: '#e8dcc8', C: '#6ac0c8' }, pal: { K: '#2a2030', e: '#ffe070', r: '#f07a6a' }, draw(G, D, pose) {
  const f = cbF(pose) % 4, mv = pose[0] === 'w' || pose[0] === 'r', w = (x) => (mv ? [0, -1, 0, 1][(x + f) % 4] : pose === 's1' && x === 1 ? -1 : 0);
  [0, 1, 2].forEach(i => { const x = 1 + i * 4, y = 10 + (w(i) < 0 ? -1 : 0); cbPut(G, ['aaaa', 'aaaa', 'aaaa'], x, y); cbPut(G, [(i + f) % 2 ? 'C.CC' : 'CC.C'], x, 13); if (i < 3) cbPut(G, ['.B.', 'BKB', 'BBB'], x + (i ? 0 : 1), y - 3 + (i === 1 ? 0 : 1)); });
  cbPut(G, ['.aa.', 'aaea', 'aaaa', '.rra'], 12, 10 - (pose === 'a0' ? 1 : 0)); } };
// 大鯢（王）：扁大的頭比身子還寬，三對外鰓，一條厚尾
VE.dsx_ni = Object.assign({}, CB['dsx:ni'], { fur: '#8c6c58', mat: { A: '#e8c4a0', C: '#e8788a' }, pal: { K: '#2a2030', s: '#5c4440', p: '#f08a80', w: '#fff8e8' }, draw(G, D, pose) {
  const f = cbF(pose), mv = pose[0] === 'w' || pose[0] === 'r', o = pose === 's1' || pose === 'a0' ? 1 : 0, z = pose === 'z0';
  cbPut(G, f % 2 ? ['aa...', 'aaaa.', '.aaaaa', '..aaaa'] : ['a....', 'aa...', 'aaaaaa', '.aaaaa'], 0, 7); cbPut(G, ['aasaa', 'asaas', 'aaaaa', 'AAAAA'], 3, 9);
  [[3, 0], [11, 1]].forEach(([x, i]) => cbPut(G, ['aa.', 'aaa'], x + (mv ? (f + i) % 2 ? 1 : -1 : 0), 13));
  cbPut(G, o ? ['C..', 'CC.', '.CC', 'C.C', 'CCC'] : ['...', 'CC.', '.CC', 'CC.', '.CC'], 3, 4);
  cbPut(G, ['.aa....aa.', 'aaaaaaaaaa', z ? 'aaaaaaaaaa' : 'aKwaaaaKwa', z ? 'aKKaaaaKKa' : 'aKKaaaaKKa', 'asaaaaaasa', o ? 'KwKKKKKKwK' : 'aKKKKKKKKa', o ? 'KpppppppKK' : 'AAAAAAAAAA', 'AAAAAAAAAA', '.AAAAAAAA.'], 6, 4); } });

/* ---------- 太像的：改其中一邊 ---------- */
// 雪狼：脖子一圈厚毛、蓬大的尾巴、短一點的腿
VE.dh_wolf = Object.assign({}, CB.dhwolf, { fur: '#b4c6da', pal: { e: '#3ab0f0', w: '#ffffff', i: '#a8d0ec' }, body: [['.aaaaaaa.', 'aaaaaaaaa', 'aaaaaaaaa', 'aaaaaaaww', '.a1w1w1w.'], 3, 7],
  head: [['..2..1.', '.a33a2.', 'aa3333a', 'aa3e33a', 'waa2wwk', 'wwwwww.', '.wwww..'], 8, 2], tail: [[['.ww.', 'aaaw', 'aaaa', '.aaa', '..aa'], 0, 4], [['ww..', 'waaa', 'aaaa', '.aaa', '..aa'], 0, 4], [['waaa', 'waaa', '.aa.'], 0, 6], [['.ww', '.aa', 'aaa', 'aaa'], 0, 3]], leg: { y: 11, n: 4, x: [3, 6, 8, 11], t: 2, ft: 'w' }, zt: [['waaa', 'waaaa', '.aaa'], 0, 11] });
// 海蛇：頭頂一片鰭冠，尾巴是扁扁的槳
VE.nsb_snake = { own: 1, floor: 14, fur: '#3a94a4', mat: { C: '#f09a4a' }, pal: { b: '#e0f0e8', e: '#ffe070', t: '#ff8a7a', K: '#2a2030' }, draw(G, D, pose) {
  const f = cbF(pose), mv = pose[0] === 'w' || pose[0] === 'r', o = pose === 's1' || mv && f % 2 ? 1 : 0;
  if (pose === 'z0') { cbPut(G, ['..aaaaaa..', '.aabaabaa.', 'aabaabaaba', '.111111111'], 2, 11); return cbPut(G, ['C.C.', 'aaaa', 'aKKa'], 10, 9); }
  cbPut(G, o ? ['CC..', 'CCC.', '.CC.'] : ['.CC.', 'CCC.', 'CC..'], 0, 8); cbPut(G, o ? ['aa....', 'aaa...', '.baabaa', '..1aabaa', '...1111.'] : ['.aa....', '.aba...', '..aabaaa', '..1aabaa', '...1111.'], 1, 10);
  cbPut(G, ['.aa.', 'aba.', '.aba', '.aab', 'aab.', 'aaa.'], 6 + (mv ? 1 - o : 0), 7); cbPut(G, ['C.C.C..', 'CCCCC..', '.aaaaa.', 'aaaKeaa', 'aaaaaaa', '.aabbb.'], 6 + (mv ? 1 - o : 0), 1 + (pose === 's1' ? 1 : 0)); if (o) { cbSet(G, 14, 6, 't'); cbSet(G, 15, 7, 't'); } } };
// 發條蜂：方鐵皮的身子、背上一把轉的發條鑰匙、四片直翅
VE.hwx_bee = { own: 1, floor: 14, fly: 1, fur: '#e09a4c', mat: { B: '#8c94ac', C: '#8c5c3c' }, pal: { K: '#3a2a30', w: '#e4f8fa', W: '#8ab8c8', l: '#6ae0d0', L: '#e8fffa', y: '#ffd070' }, draw(G, D, pose) {
  const f = cbF(pose) % 4, y = [0, 1, 1, 0][f];
  cbPut(G, f % 2 ? ['.w...w.', '.wW.wW.', '..W..W.'] : ['.......', 'wwW.wwW', '.wW..wW'], 1, 3 + y); cbPut(G, f % 2 ? ['yy.yy', 'y.y.y', 'yy.yy', '..y..'] : ['.yyy.', '.y.y.', '.yyy.', '..y..'], 8, y);
  cbPut(G, ['.B..', 'BB..'], 0, 9 + y); cbPut(G, ['aaBaaBaaaaa.', 'aaBaaBaKKKKa', 'aaBaaBaKllKa', 'aaBaaBaKlLKa', 'aaBaaBaKKKKa', '11B11B11111.'].map(r => r.replace(/1/g, 'C')), 2, 6 + y); cbPut(G, ['K..K'], 9, 12 + y); } };
// 守墓的俑：小的四隻各一種站法，大的四位各一樣大件的東西
const yug = (id, o) => { VE['yug_' + id] = Object.assign({}, CB['zz:yug_' + id], o); };
yug('b1', { hop: 1, head: [['....BB....', '...BBBB...', '..BaaaaB..', '.aaaaaaaa.', 'aaKKaaKKaa', 'aaKeaaKeaa', 'aaaaKKaaaa'], 3, 1], body: [['aaaaaaaa', 'AaaaaaaA', 'AAaaaaAA', 'BAAAAAAB', 'BBAAAABB', '.BBBBBB.'], 4, 8], leg: { x: [6, 8], w: 2, c: 'A' } });   // 冰俑：冰錐的頭、整塊的身子，一跳一跳
yug('d1', { arm: { c: 'A', h: '3', up: 1 }, head: [['.B......B.', 'BBB.AA.BBB', '.A.aaaa.A.', '.AaaaaaaA.', '..KaaaaK..', '..paaaap..', '..aaKKaa..'], 3, 2] });   // 木俑：兩邊長出枝葉
yug('n1', { head: [['CC......CC', 'C.CCCCCC.C', 'CCaaaaaaCC', 'CaKKaaKKaC', 'aaKeaaKeaa', 'aBaaaaaaaa', '.CCCCCCCC.'], 3, 2], body: [['CCCCCCCCCC', '.AACAACAA.', 'CAAACCAAAC', 'CCAAAAAACC'], 3, 9], leg: { x: [4, 9], w: 3, c: 'A' } });   // 銅俑：一對環耳、鐘一樣的下襬
yug('h1', { head: [['p..C...p..', 'pp.CC.pp.p', '.pCaaaappp', '.aaaaaaap.', 'aaaaaaaaaa', 'aaKaaaaKaa', 'BBaaKKaaaB'], 3, 0], arm: { c: '', h: 'C2', y: 1 }, back(G, pose, dx, dy) { cbPut(G, ['.CCCCCCCCCC.', 'CCACCACCACCC', 'CACCACCACCAC', '.CCCCCCCCCC.'], 2, 8 + dy); } });   // 礁石俑：頭上一叢珊瑚、背一片大貝殼
yug('b2', { head: [['B...BB...B', 'B.B.BB.B.B', 'BBBBBBBBBB', 'aaaaaaaaaa', 'aaKKaaKKaa', 'aaKeaaKeaa', 'BBBaaaaBBB', '.BBBBBBBB.', '..BBBBBB..'], 3, 0], hold(G, x, y) { cbPut(G, ['BBBB', 'BBBB', 'BBBB', '.CC.', '.CC.', '.CC.', '.CC.'], x - 2, Math.max(1, y - 6)); } });   // 冰鬚、冰鎚
yug('d2', { head: [['BB......BB', '.BB.BB.BB.', '..BBBBBB..', '.AAAAAAAA.', 'AAKKaaKKAA', 'AAKKaaKKAA', 'AAAaaaaAAA', 'CAAAKKAAAC', '.CCAAAACC.'], 3, 0], arm: { c: 'A', h: '3' }, hold(G, x, y) { for (let i = 0; i < 12; i++) cbSet(G, x, 3 + i, 'A3'); cbPut(G, ['BB.', 'BBB', '.BB'], x - 1, 1); }, back(G, pose, dx, dy) { cbPut(G, ['.AA', 'AAA', 'AAA', 'AA.', 'AA.'], 0, 8 + dy); } });   // 枝角、長杖、背一截樹根
yug('n2', { arm: { c: 'B', h: 'B3' }, back(G, pose, dx, dy) { const f = beat(pose); cbPut(G, f ? ['.E..e...E..e', 'eEe.Ee.eEe.E', 'BBBBBBBBBBBB'] : ['e...E..e..E.', 'Ee.eEe.Ee.eE', 'BBBBBBBBBBBB'], 2, 6 + dy); for (const x of [1, 13]) cbPut(G, ['BB', 'BB', 'BB', 'BB', 'BB'], x, 9 + dy); }, head: [['....BB....', '...BrrB...', '.BBBBBBBB.', 'aaKKaaKKaa', 'aaKeaaKeaa', 'aCaaaaaaaa', 'BBaKKKKaBB'], 3, 1] });   // 背後兩管火
yug('h2', { head: [['...BBBB...', '.BBBBBBBB.', 'BBCBBCBBCB', 'aaaaaaaaaa', 'aaKwaaKwaa', 'aaKKaaKKaa', '.aaaKKaaa.', '..aaaaaa..'], 3, 1], body: [['BAAAAAAAAB', 'ABAAjjAABA', 'AABAjjABAA', '.AABBBBAA.'], 3, 9], arm: { c: 'A', h: 'C2' }, hold(G, x, y) { for (let i = 0; i < 11; i++) cbSet(G, x, 4 + i, 'B2'); cbPut(G, ['C.C.C', 'C.C.C', 'CCCCC'], x - 2, 1); } });   // 螺殼頂、三叉

/* ---------- 主線八隻王：24×24 ---------- */
const king = (o) => Object.assign({ own: 1, n: 24, floor: 14, sh: [0, 16] }, o);
// 陸吾：虎身人面，九條尾巴撒開
VE.klx_luwu = king({ fur: '#f4a83c', mat: { A: '#54407a', B: '#fcd4ac', C: '#ffd85a' }, pal: { K: '#2a2030', t: '#9a4c2c', T: '#fff2cc', w: '#fffaf0', p: '#f49a8a', j: '#5ad0b8', c: '#fff6e0' }, draw(G, D, pose) {
  const f = beat(pose), z = pose === 'z0', b = z ? 4 : CB_POSE[pose].by + (pose === 'w1' || pose === 'w3' ? -1 : 0), n = pose === 's1' ? 1 : 0;
  if (!z) legs(G, [4, 7, 12, 15], 17 + b, 6 - b, 3, pose, false);
  tails(G, 6, 14 + b, 9, 3.5, 1.35, 9, f, '2', 'T');
  cbPut(G, ['..aaaaaaaa...', '.aaaaaaaaaaa.', 'aataataaaaaaa', 'aataataataaaa', 'aaataataaaaaa', 'aaaaaaaaaaaaa', 'aaaaaaaaaaaaa', '.aaTTTTaaaaa.'], 3, 11 + b);
  if (z) { cbPut(G, ['aaaa', 'aacc'], 5, 21); cbPut(G, ['aaaaa', 'aaacc'], 13, 21); } else { legs(G, [4, 7, 12, 15], 17 + b, 6 - b, 3, pose, true, '2', 'c'); }
  const h = z ? 5 : b + n - (pose === 'a0' ? 1 : 0);
  cbPut(G, ['.....CCC.....', '.aa.CCjCC.aa.', 'aaaCCCCCCCaaa', 'aAAAAAAAAAAAa', '.AAABBBBBAAA.', 'AABBBBBBBBBAA', 'ABBKKBBBKKBBA', z ? 'ABBBBBBBBBBBA' : 'ABBKwBBBKwBBA', 'ABBKKBBBKKBBA', 'ABpBBBKBBBpBA', 'AABBwKKKwBBAA', '.AAABBBBBAAA.', '..AAAAAAAAA..', '....AAAAA....'], 10, 2 + h); } });
// 開明獸：正面的大虎，一圈九個人頭守著門
VE.klx_kaiming = king({ fur: '#f0b04c', mat: { A: '#a8583c', B: '#fcd4b0' }, pal: { K: '#2a2030', t: '#a85a2c', p: '#f49a8a', y: '#ffe48a', w: '#fffaf0', c: '#fff6e0' }, draw(G, D, pose) {
  const f = cbF(pose), b2 = beat(pose), mv = pose[0] === 'w' || pose[0] === 'r', z = pose === 'z0', st = mv ? [[1, 0], [0, 0], [0, 1], [0, 0]][f % 4] : [0, 0];
  cbPut(G, ['..aaaaaaaaaa..', '.aataaaaaataa.', 'aataataataataa', 'aaaaaaaaaaaaaa', 'aataaTTTTaataa', '.aaaaTTTTaaaa.'].map(r => r.replace(/T/g, 'y')), 5, 14 + (z ? 2 : 0));
  if (z) { cbPut(G, ['aaaaa', 'cacac'], 5, 21); cbPut(G, ['aaaaa', 'cacac'], 14, 21); } else [[5, st[0]], [14, st[1]]].forEach(([x, u]) => cbPut(G, ['aaaaa', 'ataaa', 'aaaaa', 'cacac'], x, 19 - u));
  [[5, 0], [13, 0], [0, 4], [19, 4], [0, 9], [19, 9], [0, 14], [19, 14]].forEach(([x, y], i) => { const d = (i + b2) % 2; cbPut(G, ['.AAA.', 'AAAAA', z ? 'BBBBB' : 'BKBKB', '.BBB.'], x, y + d); });
  cbPut(G, ['a..aaaaa..a', 'aaAAAAAAAaa', 'AAAyyyyyAAA', 'AAyBBBBByAA', 'ABBBBBBBBBA', 'ABKKBBBKKBA', z ? 'ABBBBBBBBBA' : 'ABKwBBBKwBA', 'ABKKBBBKKBA', 'ApBBKKKBBpA', 'ABBBwKwBBBA', '.AABBBBBAA.'], 6, 5 + (pose === 's1' ? 1 : 0) + (z ? 2 : 0)); } });
// 三身鴟王：一顆戴冠的大頭，底下三個身子、六隻腳
VE.klx_chiwang = king({ fur: '#6a6498', mat: { A: '#46407a', B: '#f4c04a', C: '#d8d0f0' }, pal: { K: '#1c1830', e: '#ff5a3a', y: '#ffd050', Y: '#e89030', w: '#ffffff', r: '#e8485a' }, draw(G, D, pose) {
  const f = cbF(pose), b2 = beat(pose), mv = pose[0] === 'w' || pose[0] === 'r', z = pose === 'z0', up = pose === 'a0' || pose === 'r0';
  for (const [i, x] of [2, 6, 9, 13, 16, 20].entries()) { const u = mv && (i + f) % 2 ? 1 : 0; if (!z) cbPut(G, ['yy', 'YY'], x + [0, -1, 1, 0, 2, 1][i], 21 - u); }
  const W = up ? ['AA...', 'AAA..', 'AAAA.', '.AAAA', '..AAA'] : b2 ? ['.AA', 'AAA', 'AAA', 'AA.', 'A..'] : ['.AA', '.AA', 'AAA', 'AAA', 'AA.']; cbPut(G, W, up ? 0 : 0, up ? 7 : 13); cbPut(G, flip(W), up ? 19 : 21, up ? 7 : 13);
  const E = ['.aaaaa', 'aaaaaa', 'aCaaCa', 'aaCaaa', 'aCaaCa', 'aaaaaa', '.aaaa.'], zy = z ? 1 : 0, s = !z && b2; cbPut(G, E, 1, 14 + zy); cbPut(G, flip(E), 17, 14 + zy); for (let y = 13; y < 21; y++) for (const x of [7, 8, 15, 16]) cbSet(G, x, y + zy, 'K'); cbPut(G, ['aaaaaa', 'aaCCaa', 'aCaaCa', 'aaCCaa', 'aCaaCa', 'aaaaaa', '.aaaa.'], 9, 14 + zy + (s ? 1 : 0));
  const h = pose === 's1' ? 1 : z ? 3 : 0;
  cbPut(G, ['....B..B..B....', '....BBrBrBB....', 'aa..BBBBBBB..aa', 'aaaaaaaaaaaaaaa', '.aaaaaaaaaaaaa.', '.aCCCCCaCCCCCa.', 'aCCyyyCCCyyyCCa', z ? 'aCCCCCCCCCCCCCa' : 'aCyyKKyCyKKyyCa', z ? 'aCKKKKKCKKKKKCa' : 'aCyyKKyCyKKyyCa', 'aCCyyyCYCyyyCCa', '.aCCCCYYYCCCCa.', '.aaaaaaYaaaaaa.', '..aaaaaaaaaaa..'], 4, 1 + h);
  if (!z) { cbPut(G, ['aa...', '.aaa.'], 5, 6 + h); cbPut(G, ['...aa', '.aaa.'], 13, 6 + h); } } });
// 無名神：坐在碑前，臉被鑿平了，背後的神光缺了一角
VE.dsx_wuming = king({ fur: '#f4ecdc', mat: { A: '#5c5a88', B: '#f0c048', C: '#9a94b8', D: '#8a4a5c' }, pal: { K: '#a898a8', v: '#a888e8', V: '#e8dcff', r: '#e0503c', G: '#ffe9a0' }, draw(G, D, pose) {
  const b2 = beat(pose), a = pose === 'a0' || pose === 'r0', z = pose === 'z0', h = pose === 's1' ? 1 : z ? 2 : 0, sw = pose === 'w0' ? -1 : pose === 'w2' ? 1 : 0;
  for (let i = 0; i < 160; i++) { const t = i / 160 * 6.283; if (t > .45 && t < .95) continue; for (const r of [8.4, 9.2, 10]) cbSet(G, Math.round(11.5 + Math.cos(t) * r), Math.round(10.5 - Math.sin(t) * r), r > 9.5 ? (Math.floor(i / 10) + b2) % 2 ? 'B3' : 'B4' : r > 9 ? 'B2' : 'B1'); }
  putD(G, ['...AAAAAAAAAA...', '..AAAAAAAAAAAA..', '.AAABBAAAABBAAA.', 'AAAAABBAABBAAAAA', 'AAAAAABBBBAAAAAA', 'AADAAAArrAAAADAA', 'ADDAAAArrAAAADDA', 'BBBBBBBBBBBBBBBB'], 4 + sw, 14);
  cbPut(G, ['CCCCCCCCCCCCCCCCCC'], 3, 22);
  putD(G, a ? ['DDD', 'aaD', 'aa.'] : ['.DD', 'DDD', 'aaD'], a ? 1 : 3, a ? 11 : 17); putD(G, a ? ['DDD', 'Daa', '.aa'] : ['DD.', 'DDD', 'Daa'], a ? 20 : 18, a ? 11 : 17);
  cbPut(G, ['.BBBBBBBBBB.', 'AAAAAAAAAAAA', '.aaaaaaaaaa.', 'aaaaaaaaaaaa', 'aaaaaaaKaaaa', 'aaaaaaKKaaaa', 'aaaaaKaaaaaa', 'aaaaaKaaaaaa', '.aaaaaaaaaa.', '..aaaaaaaa..'], 6, 3 + h);
  for (const x of [6, 17]) for (let i = 0; i < 4; i++) cbSet(G, x, 5 + i + h, i % 2 ? 'r' : 'B3'); if (a || b2) { cbPut(G, ['vv', 'Vv'], 8, 8 + h); cbPut(G, ['vv', 'Vv'], 14, 8 + h); } } });
// 冰中影：一叢冰柱裡關著一個有爪的影子，爪子已經伸出來了
VE.hyn_lord = king({ out: '#1c3a74', fur: '#7ac0f0', mat: { A: '#26306a', B: '#4a8cd8' }, pal: { I: '#f4fdff', i: '#b8e8fc', j: '#4a8cd8', K: '#0c1230', e: '#ff4a4a', E: '#ffd0b0', w: '#f4fdff' }, draw(G, D, pose) {
  const b2 = beat(pose), a = pose === 'a0' || pose === 'r0', z = pose === 'z0', sw = pose === 'w0' ? -1 : pose === 'w2' ? 1 : 0;
  cbPut(G, ['..a.', '.aa.', '.aa.', 'aaai', 'aaai', 'aaai', 'aaai', 'aaai', 'aaai', 'aaai', 'aaai', 'aaai'], 0, 11); cbPut(G, ['.a..', '.aa.', 'aaj.', 'aaaj', 'aaaj', 'aaaj', 'aaaj', 'aaaj', 'aaaj'], 20, 14);
  cbPut(G, ['......a.........', '.....aaa....a...', '..a..aaaa..aaa..', '.aaa.aIaaa.aaaj.', '.aIaaaIaaaaaaaj.', 'aaIaaaaaaaaaaajj', 'aaaaAAAAAAAAaajj', 'aIaAAAAAAAAAAajj', 'aIAAAAAAAAAAAAjj', 'aaAAAAAAAAAAAAjj', 'aaAAAAAAAAAAAAjj', 'aaAAAAAAAAAAAAjj', 'aaAAAAAAAAAAAAjj', 'aaaAAAAAAAAAAajj', 'aaaAAAAAAAAAAajj', 'aaaaAAAAAAAAaajj', 'aaaaAAAAAAAAajjj', 'aaaaaAAAAAAaajjj', 'iaaaaaaaaaaajjjj', 'iiaaaaaaaaajjjj.'], 4 + sw, 3);
  const h = pose === 's1' ? 1 : z ? 2 : 0, x = 6 + sw; if (z) { cbPut(G, ['KKK', '...'], x + 1, 13); cbPut(G, ['KKK'], x + 6, 13); } else { cbPut(G, ['ee..', 'eEe.', '.ee.'], x + 1, 10 + h); cbPut(G, ['..ee', '.eEe', '.ee.'], x + 6, 10 + h); }
  cbPut(G, b2 || a ? ['KwKwKwK', 'KKKKKKK', '.KwKwK.'] : ['KwKwKwK', '.KKKKK.'], x + 2, 14 + h);
  const C = ['A.A.A', 'AAAAA', '.AAA.', '..AA.'], cy = a ? 7 : 14 + b2; cbPut(G, C, a ? 0 : 1, cy); cbPut(G, flip(C), a ? 19 : 18, cy + (a ? 0 : 1 - 2 * b2));
  line(G, [[5 + sw, 8], [6 + sw, 7], [18 + sw, 9]], 'I'); } });
// 酉神殘影：大雞冠、七彩的尾羽、身後拖一道舊影
VE.rooster = king({ fur: '#f8bc3c', mat: { A: '#d8702c', B: '#2f9c84', C: '#4a5ac0' }, pal: { r: '#f0403a', R: '#a82440', y: '#ffa030', Y: '#d87820', K: '#2a2030', w: '#fffaf0', e: '#e0302c', g: '#b89ae0' }, draw(G, D, pose) {
  const f = cbF(pose), b2 = beat(pose), mv = pose[0] === 'w' || pose[0] === 'r', a = pose === 'a0' || pose[0] === 'r', z = pose === 'z0', y = z ? 3 : mv && f % 2 ? -1 : 0;
  const T = [[[0, 9], [0, 7], [1, 5], [2, 3], [4, 2], [6, 2]], [[3, 11], [3, 9], [4, 7], [5, 5], [7, 5]], [[0, 14], [1, 12], [2, 11], [4, 11]]]; T.forEach((q, i) => { for (let s = 0; s < q.length - 1; s++) for (let t = 0; t <= 1; t += .2) { const xx = q[s][0] + (q[s + 1][0] - q[s][0]) * t, yy = q[s][1] + (q[s + 1][1] - q[s][1]) * t; cbPut(G, ['BCr'[i] === 'r' ? 'rr' : 'BC'[i] + 'BC'[i]], Math.round(xx), Math.round(yy) + y + ((i + b2) % 2)); } });
  if (!z) [[9, 0], [13, 1]].forEach(([x, i]) => { const d = mv ? [[-1, 0], [0, -2], [1, 0], [0, 0]][(f + i * 2) % 4] : [0, 0]; cbPut(G, ['yY', 'yY', 'yY'], x + (d[0] > 0 ? 1 : 0), 18 + y); cbPut(G, ['yyy'], x + d[0], 21 + d[1] / 2); cbSet(G, x - 1 + d[0], 21 + d[1] / 2 - 1, 'w'); });
  cbPut(G, ['aa..........', 'aaaa......aa', '.aaaaaaaaaaa', '.aaaaaaaaaaa', '.aaaaaaaaaaa', '..aaaaaaaaaa', '...aaaaaaaa.', '....aaaaaa..'], 6, 11 + y);
  cbPut(G, a ? ['AAA.....', 'AAAAA...', '.AAAAAA.', '..AAAAAA', '...AAAA.'] : ['AAAAAA..', 'AAAAAAA.', '.AABABA.', '..BABA..'], a ? 5 : 8, (a ? 8 : 13) + y);
  const h = y + (pose === 's1' ? 1 : 0), x = mv ? 1 - b2 : 0;
  cbPut(G, ['..rr.rr.rr.', '..rrrrrrrr.', '...rrrrrr..', '..aaaaaaa..', '.aaaaaaaaa.', z ? '.aaaaaaaaa.' : '.aKKaaaKKa.', z ? '.aaKKaaKKa.' : '.aaKwaaKwa.', '.aaKKyyKKa.', '.aaaayyyya.', '.aaaaarr...', '.aaaaarr...', 'aaaaaa.....'], 11 + x, 1 + h); } });
// 祭窟巫祝：獸骨面具、一頂沖天的羽冠、骨杖頭上兩點火
VE.shaman = king({ fur: '#f6ecd4', mat: { A: '#b83c40', B: '#454070', C: '#96603c', D: '#e8a83c' }, pal: { K: '#3a1a28', e: '#ff5a3a', E: '#ffd070', y: '#f4c850', w: '#fffaec', t: '#58c0a8', T: '#a8f0d8' }, draw(G, D, pose) {
  const b2 = beat(pose), a = pose === 'a0' || pose === 'r0', z = pose === 'z0', n = pose === 's1' ? 1 : z ? 2 : 0, sw = pose === 'w0' ? 1 : pose === 'w2' ? -1 : 0, sy = a ? -1 : 0;
  cbPut(G, ['....AAAAAA....', '...AAAAAAAA...', '..AyAAyyAAyA..', '..AAyyAAyyAA..', '.AAAAAAAAAAAA.', '.AABAAAAAABAA.', 'AAABBAAAABBAAA', 'yAyAyAyAyAyAyA'], 2 + 0, 14); if (sw) cbPut(G, ['A'], sw > 0 ? 16 : 1, 21);
  putD(G, ['B..D..B..D..B', 'B..D..B..D..B', 'BB.DD.B.DD.BB', '.B.DD.B.DD.B.', '.BBDDBBBDDBB.', '..BBBtTtBBB..'], 2, b2 && !z ? 0 : 0 + n * 0);
  cbPut(G, ['w.aaaaaaaaa.w', 'wwaaaaaaaaaww', '.aaKKKaKKKaa.', z ? '.aaKKKaKKKaa.' : '.aaKeKaKeKaa.', '.aaaKaaaKaaa.', '..aaaaKaaaa..', '..wKwKwKwKw..', '...w.w.w.w...'], 2, 6 + n);
  for (let y = 4 + sy; y < 23; y++) cbSet(G, 19, y, 'C2'), cbSet(G, 20, y, 'C1'); cbPut(G, ['aaaa', a || b2 ? 'eaea' : 'KaKa', 'aaaa', '.ww.'], 18, 2 + sy);
  if (!z) line(G, b2 ? [[18, 0], [21, 1]] : [[18, 1], [21, 0]], '*e'), line(G, b2 ? [[19, 1]] : [[21, 1]], '*E'); cbPut(G, ['AAAA', 'AAaa'], 16, 14 + sy); if (a) cbPut(G, ['aa.', 'AAA', '.AA'], 0, 12); } });
// 禍斗：吃火的黑犬，背上、尾巴、嘴裡都是火
VE.nsa_huodou = king({ fur: '#4a4058', out: '#120c10', mat: { A: '#7a3a4a' }, pal: { e: '#ffe060', K: '#120c10', f: '#ff5a1a', F: '#ffb030', Y: '#fff2a0', w: '#fff6e8' }, draw(G, D, pose) {
  const b2 = beat(pose), z = pose === 'z0', a = pose === 'a0' || pose === 'r0', b = z ? 4 : pose === 'w1' || pose === 'w3' ? -1 : 0, n = pose === 's1' ? 1 : z ? 4 : b;
  if (!z) legs(G, [4, 7, 13, 16], 17 + b, 6 - b, 3, pose, false);
  cbPut(G, b2 ? ['..f....', '.fF....', '.fFf...', 'fFYFf..', 'fFYYFf.', '.fFYFff', '..fFfff', '...ffaa', '....aaa'] : ['.f.....', '.ff....', 'fFf.f..', 'fFFfFf.', '.fFYYF.', '.fFYYFf', '..fFFff', '...ffaa', '....aaa'], 0, 5 + b);
  cbPut(G, b2 ? ['.f..f...f...', 'fF.fFf.fFf.f', 'FYfFYFfFYFfF'] : ['...f...f..f.', '.f.fF.fF.fFf', 'FFfYFfFYfFYF'], 5, 8 + b);
  cbPut(G, ['.aaaaaaaaaaa.', 'aaaaaaaaaaaaa', 'aafaaafaaaaaa', 'aaFfaaFfaaaaa', 'aaafaaafaaaaa', '.aaaaaaaaaaa.', '..aa111aaaaa.'], 4, 11 + b);
  if (z) { cbPut(G, ['aaaa', 'aaff'], 5, 21); cbPut(G, ['aaaa', 'aaff'], 14, 21); } else legs(G, [4, 7, 13, 16], 17 + b, 6 - b, 3, pose, true, '2', 'f');
  cbPut(G, ['.a......a...', '.aa....aa...', '.aAa..aAa...', '.aaaaaaaaa..', 'aaaaaaaaaaa.', 'aaKKKaaKKKa.', z ? 'aaaaaaaaaaa.' : 'aaKeeaaKeea.', z ? 'aaKKKaaKKKa.' : 'aaaeeaaaeea.', 'aaaaaaaaaaKK', 'aaawwaaaaaKK', 'aawKwKwKwKw.', a || b2 ? 'aafFYYYFFf..' : 'aafFYYFf....', '.aawfwfwfw..', '..aaaaaaa...'].slice(0, 14), 11, 2 + n + (a ? -1 : 0));
  if (!z && (a || b2)) line(G, [[22, 14 + n], [23, 13 + n]], '*F'); } });

/* ---------- 人形的：只換穿戴，讓輪廓不同 ---------- */
Object.assign(VE, {
  bsx_dongbing: { look: { hand: 'saber', back: 'shield' } },
  ds_thief: { look: { head: 'hood', hat: '#5a4a3a', back: 'pack', hand: 'club' } },
  qq3_head: { look: { head: 'furcap', hat: '#8a5a2a', hand: 'axe', build: 'tall', beardStyle: 'full' } },
  gk_hunter: { look: { head: 'hood', hat: '#6a5a3a', back: 'basket', build: 'thin' } }
});
}

/* ---------- 接上：這隻怪用哪一張 ---------- */
// 「大的」、懸賞的、霧裡的是照 base 複製的，跟著本尊走；沒登記的照舊
const VE_L = new Map(), VE24 = new Map();   // VE24：24×24 的那幾隻 → 原來 16×16 的樣子（屍體、倒影這些只吃 16 格的地方照舊用）
const veOf = (mon) => { const b = String(mon).replace(/^wjbig_/, ''); return VE[b] ? b : FOE[mon] && VE[FOE[mon].base] ? FOE[mon].base : ''; };
{ const FL0 = foeLook; foeLook = function (mon) {
  const L = FL0.apply(this, arguments), b = veOf(mon); if (!b) return L;
  const hit = VE_L.get(mon); if (hit && hit[0] === L) return hit[1];
  let v; if (VE[b].look) v = Object.assign({}, L, VE[b].look);
  else { const k = L.spr && L.spr !== 'nsa' ? 'spr' : CB_FLD.find(f => L[f]); v = Object.assign({}, L, { [k]: 've_' + b }); CB[cbKey(v)] = VE[b]; if (VE[b].n) VE24.set(cbKey(v), L); }
  VE_L.set(mon, [L, v]); return v;
}; }
{ const I0 = cbImg; cbImg = function (look, pose) {
  const D = CB[cbKey(look)]; if (!D || D.n !== 24) return I0.apply(this, arguments);
  const key = cbKey(look) + pose; let c = CB_C.get(key); if (c) return c;
  const r = cbRamp(D.fur), G = cbNew(24, 24), mat = {}; G.mat = D.mat; D.draw(G, D, pose);
  for (const m in D.mat) cbRamp(D.mat[m]).forEach((h, i) => { mat[m + i] = h; });
  c = cbPaint(G, Object.assign(mat, { 0: r[0], 1: r[1], 2: r[2], 3: r[3], 4: r[4], K: OUT }, D.pal), D.out || OUT); CB_C.set(key, c); return c;
}; }
{ const S0 = cbShadow; cbShadow = function (look, D) { return D.sh || S0.apply(this, arguments); }; }
{ const C0 = charSprite; charSprite = function (look, ...a) { return C0.call(this, look && VE24.get(cbKey(look)) || look, ...a); }; }
// 頭像、懸賞卡：24×24 的整隻放進去
{ const B0 = bustURL, U = new Map(); bustURL = function (look, mood, sc = 2) {
  if (!look || !VE24.has(cbKey(look))) return B0.apply(this, arguments);
  const key = cbKey(look) + sc; let u = U.get(key); if (u) return u;
  const [c, g] = mkc(32 * sc, 32 * sc); g.imageSmoothingEnabled = false; g.drawImage(cbImg(look, 's0'), 4 * sc, 6 * sc, 24 * sc, 24 * sc); U.set(key, u = c.toDataURL()); return u;
}; }

/* ---------- 王放大一格半：腳底不動、往上長；頭上的記號往上讓、不跟著放大 ---------- */
let VE_NOW = null;   // 正在放大畫的：{ y 腳底, k 倍數 }
const veScale = (e) => { if (window.VE_OFF || e.k !== 'mon' || !FOE[e.mon] || !FOE[e.mon].boss) return 1; const o = (e.wjBig ? 1.6 : 1) * (e.yp && ypHas(e, 'da') ? 1.3 : 1); return Math.min(VE_K, VE_MAX / o); };
{ const D0 = drawEnt; drawEnt = function (e, p, now) {
  const k = e === P ? 1 : veScale(e); if (k <= 1) return D0.apply(this, arguments);
  const x = Math.round(p[0] * 16 - camx) + 8, y = Math.round(p[1] * 16 - camy) + 13;
  vg.save(); vg.translate(x, y); vg.scale(k, k); vg.translate(-x, -y); vg.imageSmoothingEnabled = false; VE_NOW = { x, y, k };
  try { D0.apply(this, arguments); } finally { VE_NOW = null; vg.restore(); }
}; }
// 記號用原來的大小畫；at：第幾個參數是高度，要換算到放大後的頭上（已經換算過的給 -1）
const veMark = (f, at) => function (...a) {
  if (!VE_NOW) return f.apply(this, a);
  const { x, y, k } = VE_NOW; if (at >= 0) a[at] = Math.round(y - (y - a[at]) * k);
  vg.save(); vg.translate(x, y); vg.scale(1 / k, 1 / k); vg.translate(-x, -y); try { return f.apply(this, a); } finally { vg.restore(); }
};
foeMarks = veMark(foeMarks, 2); seeBang = veMark(seeBang, 2); ypHead = veMark(ypHead, -1); btMark = veMark(btMark, 2);
// 留得下屍體的王（bk_king、dsx_ni、klx_chiwang）躺著也一樣大
{ const C0 = drawCorpse; drawCorpse = function (e, p) {
  const k = veScale(e); if (k <= 1) return C0.apply(this, arguments);
  const x = Math.round(p[0] * 16 - camx) + 8, y = Math.round(p[1] * 16 - camy) + 14;
  vg.save(); vg.translate(x, y); vg.scale(k, k); vg.translate(-x, -y); vg.imageSmoothingEnabled = false; try { C0.apply(this, arguments); } finally { vg.restore(); }
}; }
