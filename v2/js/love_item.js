'use strict';
/* 第 52 批 M1：情緣用的七樣小東西（字首 lyp）。圖示自己畫；各鎮雜貨、天星分號上架；野花採藥時偶爾順手摘到（love_play.js）。
 * 同心結不上架，聽客棧老闆說起這個風俗以後跟他買（love_play.js）。排在 tune50_eco.js 之前。 */
Object.assign(ITEMS, {
  lyp_hua: { n: '野花束', t: 'goods', v: 2, w: 0, ic: 'lyp_hua', gift: 4, desc: '路邊摘的，拿草莖紮成一把。採藥時偶爾順手摘得到。' },
  lyp_nang: { n: '素布香囊', t: 'goods', v: 9, w: 0, ic: 'lyp_nang', gift: 5, desc: '素布縫的，塞著薄荷與艾葉，聞著清爽。' },
  lyp_shu: { n: '木梳', t: 'goods', v: 7, w: 0, ic: 'lyp_shu', gift: 5, desc: '棗木削的，齒磨得很圓，不扯頭髮。' },
  lyp_tang: { n: '芝麻糖', t: 'food', v: 2, w: 0, sat: 5, fat: -4, ic: 'lyp_tang', gift: 4, desc: '麥芽糖滾一層芝麻，切成一條一條。疲累 −4。' },
  lyp_cha: { n: '細茶', t: 'goods', v: 8, w: 0, ic: 'lyp_cha', gift: 5, desc: '只摘頭一芽，包在紙裡，捨不得天天喝。' },
  lyp_jiu: { n: '梅酒', t: 'food', v: 6, w: 1, sat: 2, fat: -6, ic: 'lyp_jiu', gift: 5, desc: '青梅泡的小酒，一小壺，入口是甜的。疲累 −6。' },
  lyp_knot: { n: '同心結', t: 'valuable', v: 15, w: 0, ic: 'lyp_knot', desc: '兩股紅繩編成一個結，底下墜一顆玉珠。想跟一個人在一起，就帶著它去說。' }
});
// 上架：[店, 貨, 一天幾件, 標價]
for (const [sh, L] of Object.entries({
  hy_market: [['lyp_shu', 1, 10], ['lyp_tang', 4, 3], ['lyp_nang', 1, 12]],
  xk_shop: [['lyp_tang', 3, 3], ['lyp_hua', 2, 3]],
  dy_market: [['lyp_cha', 2, 11], ['lyp_jiu', 2, 8], ['lyp_shu', 1, 10]],
  zx_market: [['lyp_cha', 2, 11], ['lyp_nang', 1, 12], ['lyp_tang', 4, 3]],
  zb_starshop: [['lyp_jiu', 3, 8], ['lyp_shu', 1, 10]],
  zd_starshop: [['lyp_hua', 3, 3], ['lyp_nang', 1, 12], ['lyp_jiu', 2, 8]],
  zn_s_huo: [['lyp_hua', 3, 3], ['lyp_cha', 2, 11], ['lyp_shu', 1, 10]]
})) if (SHOPS[sh]) for (const r of L) SHOPS[sh].stock.push(r);
/* ---------- 圖示（16×16） ---------- */
{ const I = {
  lyp_hua: (g) => { ccL(g, (q) => { for (const [x, y, h] of [[5, 6, 5], [8, 5, 6], [11, 6, 5]]) R(q, YKC.g, x, y, 1, h); R(q, YKC.G, 6, 11, 5, 3); R(q, YKC.L, 6, 11, 5, 1);
    for (const [x, y, c] of [[4.5, 5, '#e87a9a'], [8.5, 3.6, '#f2f2ea'], [12, 5.2, '#8a9ae8']]) for (const [a, b] of [[0, -1.6], [1.6, 0], [0, 1.6], [-1.6, 0]]) R(q, c, Math.round(x + a - .5), Math.round(y + b - .5), 2, 2); });
    for (const [x, y] of [[4, 5], [8, 3], [12, 5]]) R(g, YKC.Y, x, y, 1, 1); },
  lyp_nang: (g) => { ccL(g, (q) => { R(q, YKC.b, 7, 1, 2, 3); ddBall(q, 8, 9.5, 5, 4.6, ramp('#d8d2b8')); R(q, YKC.b, 5, 4, 6, 2); }); R(g, YKC.G, 7, 8, 2, 3); R(g, YKC.g, 6, 9, 1, 1); R(g, YKC.g, 9, 9, 1, 1); },
  lyp_shu: (g) => { ccL(g, (q) => { ddBox(q, 2, 4, 12, 4, YKT.sad); for (let x = 2; x < 14; x += 2) R(q, YKT.sad[2], x, 8, 1, 5); }); R(g, YKC.L, 4, 5, 3, 1); },
  lyp_tang: (g) => { ccL(g, (q) => { for (const [x, y] of [[2, 9], [4, 6], [6, 3]]) ddBox(q, x, y, 8, 3, ramp('#e0a850')); }); for (const [x, y] of [[4, 10], [7, 10], [6, 7], [9, 7], [8, 4], [11, 4]]) R(g, YKC.W, x, y, 1, 1); },
  lyp_cha: (g) => { ccL(g, (q) => { ddBox(q, 3, 4, 10, 10, ramp('#d8c8a0')); R(q, YKC.r, 3, 8, 10, 1); R(q, YKC.r, 7, 4, 1, 10); }); R(g, YKC.g, 9, 5, 2, 1); R(g, YKC.G, 10, 6, 2, 1); R(g, YKC.g, 9, 10, 2, 2); },
  lyp_jiu: (g) => { ccL(g, (q) => { ddPot(q, 8, 5, [4, 6, 8, 9, 9, 9, 8, 7, 6], ramp('#7aa88a')); R(q, YKC.R, 6, 2, 4, 3); }); R(g, YKC.G, 7, 9, 2, 2); R(g, YKC.L, 7, 9, 1, 1); },
  lyp_knot: (g) => { ccL(g, (q) => { const c = '#d83a44'; R(q, c, 7, 0, 2, 2); for (const [x, y, w, h] of [[3, 2, 4, 1], [9, 2, 4, 1], [2, 3, 1, 3], [7, 3, 2, 5], [13, 3, 1, 3], [3, 6, 4, 1], [9, 6, 4, 1], [5, 7, 2, 1], [9, 7, 2, 1], [6, 8, 4, 1]]) R(q, c, x, y, w, h);
    ddBall(q, 8, 10.6, 1.8, 1.8, YKT.jade); R(q, c, 6, 13, 1, 3); R(q, c, 8, 13, 1, 3); R(q, c, 10, 13, 1, 2); }); R(g, '#ff8a8a', 7, 4, 1, 2); }
};
for (const id in I) { let c = null; ICON_FIX[id] = EA_FIX[id] = () => { if (!c) { const [k, g] = mkc(16, 16); I[id](g); c = k; } return c; }; ICONC.delete(id); ICONURL.delete(id); } }
