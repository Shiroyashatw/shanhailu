'use strict';
/* V2-9Q 新兵器的圖：三十一個圖示（畫筆 eaPen，登記法同 art_gear2.js）、手上拿的五種新樣子（戟、劍、鐧、長弓、弩）、淬紋與抹刃的刃光、分元素的命中小特效。
 * 刃光：手上的樣子多登記一份「名字_元素」（例 saber_fire），plook 換名字就好——小人的快取、揮砍的快取都照名字存，不用每幀重畫。 */

/* ---------- 一、圖示：兵器從左下握把斜到右上（跟 8X 同一個方向） ---------- */
{
  const dg = (p, a0, a1, lo, hi, c, tone) => {
    const t = eaRamp(c);
    for (let y = 1; y < 15; y++) for (let x = 1; x < 15; x++) {
      const v = x + y - 15, a = (x + 15 - y) / 2; if (a < a0 || a > a1) continue;
      const l = typeof lo === 'function' ? lo(a) : lo, h = typeof hi === 'function' ? hi(a) : hi; if (v < l || v > h) continue;
      const f = (v - l + .5) / (h - l + 1), n = tone ? tone(a, v, f) : f < .34 ? 3 : f < .7 ? 2 : 1; if (n != null) p.px(x, y, typeof n === 'string' ? n : t[n]);
    }
    return p;
  };
  const grip = (p, a1, c) => dg(p, 1.5, a1, -1, 1, c, (a, v) => (Math.floor(a) % 2 ? 1 : v < 0 ? 4 : 2)).o();
  const guard = (p, a, w, c) => dg(p, a, a + 1, -w, w, c).o();
  const pole = (p, a1, c) => dg(p, 1, a1, -1, 1, c, (a, v) => (v < 0 ? 3 : v ? 1 : 2)).o();
  // 短刃：寬而短，刃在下；長刀：前頭寬、微彎；劍：兩面刃、中間一條脊、尖頭
  const shortB = (p, c, edge) => dg(p, 6, 13, (a) => -Math.min(2, (13.2 - a) * 1.6), (a) => Math.min(2, (13.2 - a) * 1.2), c, (a, v, f) => (f > .72 ? edge : v < -1 ? 1 : v < 0 ? 3 : 2)).o();
  const longB = (p, c, edge, w) => dg(p, 5.5, 14.5, (a) => -Math.min(2, (14.6 - a) * 2), (a) => Math.min(w + (a - 6) * .22, (14.8 - a) * 1.6), c, (a, v, f) => (f > .72 ? edge : v < -1 ? 1 : v < 0 ? 3 : 2)).o();
  const sword = (p, c, rib) => dg(p, 5, 15, (a) => -Math.min(1, (15 - a) * 1.1), (a) => Math.min(1, (15 - a) * 1.1), c, (a, v) => (v < 0 ? 4 : v ? 2 : Math.floor(a * 2) % 5 ? 3 : rib)).o();
  const spearH = (p, c) => dg(p, 9.4, 14.8, (a) => -Math.min(3, (14.8 - a) * 1.1, (a - 8.6) * 2), (a) => Math.min(3, (14.8 - a) * 1.1, (a - 8.6) * 2), c, (a, v) => (v < -1 ? 4 : v < 1 ? 3 : 2)).o();
  // 斧面：貼著柄的那頭窄，越往外越寬，最外一圈是亮刃
  const axeH = (p, c, w, L) => { const m = 10, q = (a) => Math.abs(a - m), lo = (a) => Math.round(-L + q(a) * q(a) * .16); return dg(p, m - w, m + w, lo, (a) => (q(a) < 1.6 ? -1 : -1 - (q(a) - 1.2) * 2), c, (a, v) => (v <= lo(a) + 1 ? '#ffffff' : v < -4 ? 3 : v < -2 ? 2 : 1)).o(); };
  // 鎚頭：橫在柄頂的一塊
  const mallet = (p, c, w, h) => dg(p, 9.4 - h, 9.4 + h, -w, w, c).o();
  // 弓：彎身加弦；長弓更長更細、短弓胖
  const bow = (p, c, r, dot, dc) => p.L(3, 14, 14, 3, 'W').f().tube([[2.5, 13.8], [2.4, 8], [4, 4], [8, 2.4], [13.8, 2.5]], r, c).o().d(dc, dot).f();
  const longbow = (p, c, tip) => p.L(1, 14, 14, 1, 'W').f().tube([[1.4, 14.2], [1.6, 9.4], [3.4, 5.4], [6, 3.2], [9.8, 1.6], [14.4, 1.4]], 1.2, c).o().d(tip, '1,14 1,13 14,1 13,1').f().d('k', '3,5 4,4 4,5 5,4').f();
  const xbow = (p, stock, arm) => { dg(p, 2, 13, -1, 1, stock).o(); return p.tube([[3.6, 2.6], [8, 3.6], [12.4, 8], [13.4, 12.4]], 1.4, arm).o().L(4, 3, 13, 12, 'W').f().L(8, 7, 14, 1, 'S').f(); };
  const mace = (p, c, n) => { const w = (a) => (Math.floor(a) % n ? 1 : 2); dg(p, 5, 14.6, (a) => -w(a), w, c, (a, v) => (v < 0 ? 4 : v > 0 ? 1 : 2)).o(); return p; };
  const XX = {
    // 短刃
    yq_fenshui: (p) => { grip(p, 5.4, 'n'); shortB(p, '#9ab8cc', '#ffffff'); return guard(p, 5, 2, 'b').d('r', '1,12 2,14'); },
    yq_yinsha: (p) => { grip(p, 5.4, 'd'); shortB(p, '#d8dcec', '#ffffff'); return guard(p, 5, 3, 'S').d('#8c94c0', '9,8 11,5 8,7').d('W', '10,5 9,6 12,4').d('p', '4,10').f(); },
    // 長刀
    yq_cutie: (p) => { grip(p, 5, 'k'); longB(p, '#8a8a96', '#c8ccd4', 2); return guard(p, 4.6, 2, 's').d('#a8785a', '8,8 11,6'); },
    yq_yanling: (p) => { grip(p, 5, 'r'); longB(p, '#b8c4d4', '#ffffff', 1.4); return guard(p, 4.6, 2, 'y').d('#8ca0b8', '9,6 11,4 7,8'); },
    yq_tonghuan: (p) => { grip(p, 5, 'n'); longB(p, '#c0b8b0', '#ffffff', 2.2); guard(p, 4.6, 3, 'o'); for (const [x, y] of [[6, 5], [8, 3], [10, 1]]) p.e(x + .5, y + .5, 1.6, 1.6, 'y').x(x + .5, y + .5, .6, .6).o(); return p; },
    // 劍
    yq_jian1: (p) => { grip(p, 4.6, 'k'); sword(p, '#8a8a96', '#6e6e7c'); return guard(p, 4.4, 4, 's'); },
    yq_jian2: (p) => { grip(p, 4.6, 'G'); sword(p, '#a8d0d0', '#5c98a0'); return guard(p, 4.4, 4, 'S').d('r', '1,13 2,14'); },
    yq_jian3: (p) => { grip(p, 4.6, 'G'); sword(p, '#c4d4d0', '#6c9c6c'); p.d('G', '7,8 9,6 11,4').f(); return guard(p, 4.4, 4, 'l'); },
    yq_jian4: (p) => { grip(p, 4.6, 'r'); sword(p, '#e8ecf4', '#f0a040'); guard(p, 4.4, 4, 'y'); return p.e(5.5, 10.5, 1.5, 1.5, 't').o().d('#ffe06a', '14,3 12,1').f(); },
    // 槍
    yq_qiang1: (p) => { pole(p, 10, 'u'); spearH(p, '#8a8a96'); return dg(p, 8, 9, -2, 2, 'r').o(); },
    // 戟、大刀
    yq_duanji: (p) => { pole(p, 10, 'k'); spearH(p, '#a0a4b4'); return p.e(12.4, 7.4, 3, 2.4, 'S', 45).x(11, 6, 2.2, 1.8).o(); },
    yq_changda: (p) => { pole(p, 7, 'K'); dg(p, 6.4, 7.4, -3, 3, 'r').o(); return dg(p, 7.4, 14.6, (a) => -Math.min(1, (14.8 - a) * 2), (a) => Math.min(3.6 + (a - 8) * .2, (15 - a) * 1.8), '#b8c0d0', (a, v, f) => (f > .75 ? '#ffffff' : v < 0 ? 3 : 2)).o(); },
    yq_yueya: (p) => { pole(p, 10, 'n'); spearH(p, 'S'); p.e(12.6, 7.6, 3.2, 2.6, 'S', 45).x(10.8, 5.8, 2.4, 2).o().e(7.4, 2.8, 3.2, 2.6, 'S', 45).x(9.2, 4.6, 2.4, 2).o(); return p.d('y', '8,7 9,6').f().d('W', '14,8 6,1').f(); },
    // 棍
    yq_baotie: (p) => { dg(p, 1, 14.4, -1, 1, 'u').o(); dg(p, 1, 4, -1, 1, 's').o(); return dg(p, 11.6, 14.4, -1, 1, 's').o().d('W', '12,2'); },
    yq_tiegun: (p) => { dg(p, 1, 14.6, -1, 1, 's', (a, v) => (v < 0 ? 4 : v ? 1 : Math.floor(a) % 3 ? 2 : 3)).o(); return dg(p, 6.6, 9, -1, 1, 'r').o(); },
    yq_hanshi: (p) => { dg(p, 1, 14.6, -1, 1, 'S').o(); dg(p, 6, 9.6, -2, 2, 'W', (a, v, f) => ((Math.floor(a) + v) & 1 ? 2 : 4)).o(); for (const a of [2, 12]) dg(p, a, a + 2.2, -2, 2, '#5a5a7c').o(); return p.d('#a8e0f8', '12,2 3,11 2,12').f(); },
    // 斧
    yq_chaifu: (p) => { pole(p, 13, 'u'); return axeH(p, '#8a8a96', 2.6, 6); },
    yq_banfu: (p) => { pole(p, 13.6, 'k'); axeH(p, '#8c98b0', 4, 9); return dg(p, 9.4, 10.6, 1, 2, 's').o(); },
    // 錘
    yq_shichui: (p) => { pole(p, 9, 'u'); p.e(10, 5.4, 4.4, 3.8, '#a89c8c', 45).o(); return p.d('k', '9,4 10,5 11,6').d('K', '8,7 9,8').d('#c8c0b0', '9,2 8,3').f(); },
    yq_bajiao: (p) => { pole(p, 8, 'k'); p.b(6, 2, 7, 7, 's').x(6, 2, 1.4, 1.4).x(13, 2, 1.4, 1.4).x(6, 9, 1.4, 1.4).x(13, 9, 1.4, 1.4).o(); return p.E(9.5, 5.5, 2, 2, 'S').f().d('W', '9,4 8,5').d('y', '5,10 6,11').f(); },
    yq_xuanbing: (p) => { pole(p, 8, 'n'); mallet(p, '#7cc4ec', 5.6, 2.8); return p.d('W', '6,3 7,2 7,3 8,4').d('#d8f4ff', '9,5 11,7').d('#4a80b8', '12,8 13,7').f().d('W', '14,1 1,4 13,12').f(); },
    // 鐧、鎬
    yq_hezui: (p) => { pole(p, 12, 'u'); return p.tube([[2, 7.6], [5, 4], [9.6, 3.4], [13.6, 6.4], [14.2, 11]], 1.3, 's').o().d('W', '5,3 6,3').f(); },
    yq_tiejian: (p) => { grip(p, 4.6, 'n'); mace(p, 's', 4); return guard(p, 4.4, 2, 'S'); },
    yq_bailian: (p) => { grip(p, 4.6, 'r'); mace(p, 'S', 3); return guard(p, 4.4, 3, 'y').d('W', '13,2'); },
    yq_xiangjian: (p) => { grip(p, 4.6, 'd'); mace(p, 'o', 3); guard(p, 4.4, 3, 'y'); return p.d('#ffe06a', '14,5 12,7 9,2 11,1').f(); },
    // 獵弓、長弓
    yq_zhugong: (p) => bow(p, 'l', 1.3, '2,10 3,6 7,3 11,2', 'G'),
    yq_jiaogong: (p) => bow(p, '#6a4a3a', 1.7, '2,9 2,8 9,2 10,2', 'y').d('w', '2,13 3,13 13,2 13,3').d('r', '3,6 4,5 5,4 6,3').f(),
    yq_yugong: (p) => longbow(p, 'u', 'K'),
    yq_zhegong: (p) => longbow(p, '#f0c860', 'r').d('W', '2,9 8,2').f(),
    // 弩
    yq_munu: (p) => xbow(p, 'K', 'u'),
    yq_tongnu: (p) => xbow(p, 'k', 'o').d('y', '4,3 13,11').d('g', '5,10 6,9').f()
  };
  for (const id in XX) { let c = null; ICON_FIX[id] = () => c || (c = XX[id](new eaPen()).cv()); ICONC.delete(id); ICONURL.delete(id); }
}

/* ---------- 二、手上拿的樣子：每個式一種 ---------- */
Object.assign(CH_HAND, {
  // 劍：直、長、兩面亮、一字護手、紅穗
  yq_jn: (g, s) => { R(g, OUT, 12, 0, 3, 12); R(g, OUT, 13, -1, 1, 1); R(g, STEEL[2], 13, 0, 1, 10); R(g, STEEL[1], 13, 5, 1, 5); R(g, OUT, 10, 10, 6, 3); R(g, '#e8c85a', 11, 11, 4, 1); R(g, OUT, 12, 13, 3, 3); R(g, '#3a5a8a', 13, 13, 1, 2); chFist(g, 13, 13, s); R(g, '#e4513f', 14, 15, 1, 1); },
  // 戟：長柄，槍尖下面一片月牙
  yq_ji: (g, s) => { chPole(g, 13, -2, 15, WOOD[2], WOOD[1]); R(g, OUT, 12, -6, 3, 5); R(g, STEEL[2], 13, -6, 1, 4); R(g, OUT, 8, -4, 5, 6); g.clearRect(11, -3, 1, 1); R(g, STEEL[2], 9, -3, 2, 1); R(g, STEEL[1], 9, -2, 2, 2); R(g, STEEL[1], 10, 0, 2, 1); R(g, STEEL[0], 11, -1, 2, 1); R(g, '#c8302a', 12, 1, 3, 1); chFist(g, 13, 11, s); },
  // 鐧：一節一節的方條，沒有刃
  yq_pk: (g, s) => { R(g, OUT, 11, 1, 4, 11); R(g, STEEL[1], 12, 2, 2, 9); for (let y = 2; y < 10; y += 3) { R(g, STEEL[2], 12, y, 2, 1); R(g, STEEL[0], 12, y + 2, 2, 1); } R(g, OUT, 11, 10, 5, 3); R(g, '#d9b45a', 12, 11, 3, 1); R(g, OUT, 12, 13, 3, 3); R(g, '#5a2a22', 13, 13, 1, 2); chFist(g, 13, 13, s); },
  // 長弓：比人高
  yq_lb: (g, s) => { R(g, OUT, 11, -5, 3, 2); R(g, OUT, 13, -4, 2, 4); R(g, OUT, 14, -1, 2, 16); R(g, OUT, 13, 13, 2, 3); R(g, OUT, 11, 14, 3, 2); R(g, '#d8a860', 12, -4, 1, 1); R(g, '#d8a860', 13, -3, 1, 2); R(g, '#d8a860', 14, -1, 1, 15); R(g, '#a87840', 14, 7, 1, 7); R(g, '#a87840', 13, 14, 1, 1); R(g, '#e6dfcf', 11, -3, 1, 18); R(g, '#c2402e', 14, 7, 1, 3); chFist(g, 14, 9, s); },
  // 弩：橫著端，弩臂在前
  yq_xb: (g, s) => { R(g, OUT, 8, 9, 8, 4); R(g, WOOD[2], 9, 10, 6, 1); R(g, WOOD[1], 9, 11, 6, 1); R(g, OUT, 12, 4, 3, 11); R(g, STEEL[1], 13, 5, 1, 9); R(g, STEEL[2], 13, 5, 1, 3); R(g, '#e6dfcf', 11, 6, 1, 7); R(g, '#c2402e', 9, 9, 1, 1); chFist(g, 10, 12, s); }
});
Object.assign(CH_GC.hand, { yq_jn: [11, 11, 4, 1], yq_ji: [12, 1, 3, 1], yq_pk: [12, 11, 3, 1], yq_lb: [14, 7, 1, 3], yq_xb: [9, 9, 2, 1] });
const YQ_HAND = { dr: 'sword', cd: 'saber', jn: 'yq_jn', qi: 'spear', ji: 'yq_ji', gu: 'staff', ax: 'axe', ch: 'hammer', pk: 'yq_pk', hb: 'bow', lb: 'yq_lb', xb: 'yq_xb' };
const YQ_BACK = { dr: ['waist', 'knife'], jn: ['back', 'sword'], gu: ['back', 'pl_staff'], ch: ['back', 'pl_hammer'], pk: ['back', 'pl_hammer'] };
for (const id in ITEMS) { const st = yqStOf(id); if (st && !PL_MAIN[id]) { const w = PL_WT[ITEMS[id].wtype], b = YQ_BACK[st] || [w[1], w[2]]; PL_MAIN[id] = [YQ_HAND[st], b[0], b[1]]; } }
// 刃光：刃上幾點元素色加外側一點亮，[x, y, w, h]…（m 主色、l 亮點、a 刃外的小光點）
const YQ_GLOW = {
  sword: ['13,4,1,6', '13,3,1,1 13,7,1,1', '15,4,1,1 11,7,1,1'], saber: ['14,4,1,7', '14,3,1,1 14,8,1,1', '12,2,1,1 15,1,1,1'], yq_jn: ['13,1,1,8', '13,0,1,1 13,5,1,1', '15,2,1,1 11,6,1,1'],
  spear: ['13,-5,1,2', '13,-6,1,1', '11,-6,1,1 15,-3,1,1'], yq_ji: ['9,-2,2,2 13,-4,1,2', '9,-3,1,1 13,-6,1,1', '7,-5,1,1 15,-5,1,1'], staff: ['13,-3,1,3 13,13,1,2', '13,-3,1,1', '15,-3,1,1 11,-1,1,1'],
  axe: ['14,4,1,4 11,5,1,2', '14,4,1,1', '12,2,1,1 9,5,1,1'], hammer: ['11,7,4,1', '11,6,2,1', '10,4,1,1 14,4,1,1'], yq_pk: ['12,3,1,7', '12,2,2,1 12,6,2,1', '10,3,1,1 15,6,1,1'],
  bow: ['14,4,1,3 14,10,1,2', '13,2,1,1 13,13,1,1', '15,2,1,1 10,7,1,1'], yq_lb: ['14,0,1,5 14,11,1,2', '13,-3,1,1', '15,-3,1,1 10,3,1,1'], yq_xb: ['13,5,1,3 13,11,1,2', '13,5,1,1', '15,4,1,1 11,4,1,1']
};
{ const put = (g, s, c) => { for (const q of s.split(' ')) { const [x, y, w, h] = q.split(',').map(Number); R(g, c, x, y, w, h); } };
  for (const h in YQ_GLOW) for (const k in YQ_COL) {
    const [m, l, a] = YQ_GLOW[h], f = CH_HAND[h], n = h + '_' + k;
    CH_HAND[n] = (g, s) => { f(g, s); put(g, m, YQ_COL[k]); put(g, l, '#fffbe8'); put(g, a, YQ_COL[k]); };
    CH_GC.hand[n] = CH_GC.hand[h];
  } }
{ const F0 = plookOf; plookOf = function (L, E, Q, armed) { const o = F0.apply(this, arguments), k = armed && P && E === P.eq && yqGlow(); if (k && YQ_GLOW[o.hand]) o.hand += '_' + k; return o; }; }

/* ---------- 三、命中的小特效：火星、霜花、電光、水花（畫法同 art_fx2.js 的 CD_ART：40×40、四格） ---------- */
Object.assign(CD_MS, { yq_fire: 340, yq_ice: 360, yq_thunder: 260, yq_water: 340 });
Object.assign(CD_ART, {
  yq_fire(h, i) { for (let j = 0; j < 7; j++) { const x = 11 + j * 3, t = i * 3.4 + (j % 3) * 2, y = Math.round(27 - t - (j === 3 ? 3 : 0)), s = Math.max(1, 4 - i - (j & 1)); R(h, '#e0561e', x - 1, y, s + 1, s + 1); R(h, '#ffb03a', x, y, s, s); if (i < 2) R(h, '#fff2b0', x, y + 1, Math.max(1, s - 1), 1); } },
  yq_ice(h, i) {
    const r = [5, 9, 12, 13][i];
    for (let j = 0; j < 6; j++) { const a = j / 6 * 6.28 + .52; for (let q = i > 1 ? r - 5 : 2; q < r; q++) { const x = Math.round(20 + Math.cos(a) * q), y = Math.round(20 + Math.sin(a) * q); R(h, '#5aa8d8', x, y + 1, 1, 1); R(h, q > r - 3 ? '#ffffff' : '#bfe6ff', x, y, i < 2 ? 2 : 1, 1); if (q === r - 2 && i < 3) { R(h, '#ffffff', x - 2, y, 1, 1); R(h, '#ffffff', x + 2, y, 1, 1); R(h, '#ffffff', x, y - 2, 1, 1); } } }
  },
  yq_thunder(h, i) {
    if (i === 3) { for (const [x, y] of [[14, 12], [25, 16], [17, 26], [27, 27]]) R(h, '#fff27a', x, y, 2, 1); return; }
    for (const s of i === 1 ? [0, 1] : [0]) { let x = 20 + s * 5 + (i === 2 ? -4 : 0), y = 7 + s * 5; for (let q = 0; q < 6; q++) { const nx = x + (q & 1 ? 5 : -4), n = 5; for (let u = 0; u < n; u++) { const X = Math.round(x + (nx - x) * u / n); R(h, '#c88a10', X - 1, y, 4, 1); R(h, u & 1 ? '#fff27a' : '#ffffff', X, y, 2, 1); if (q < 5) y += u % 2; } x = nx; y += 1; } }
  },
  yq_water(h, i) { for (let j = 0; j < 8; j++) { const a = -.2 - j / 7 * 2.74, q = 5 + i * 3.4, x = Math.round(20 + Math.cos(a) * q * 1.15), y = Math.round(25 + Math.sin(a) * q * (i > 2 ? .7 : 1.1) + i * i), s = i > 2 ? 1 : j & 1 ? 2 : 3; R(h, '#2e6ab0', x, y + 1, s, s); R(h, '#7ac0f8', x, y, s, s); if (s > 1) R(h, '#ffffff', x, y, 1, 1); } if (i > 0) cdRing(h, 20, 27, 4 + i * 4, 1.5 + i * 1.3, '#a8dcff', .2 * i, 5); }
});
function yqFx(k, e) { if (!P._away) cdMore('yq_' + k, P, e, performance.now()); }
