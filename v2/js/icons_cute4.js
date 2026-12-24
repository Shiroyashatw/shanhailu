'use strict';
/* V2-9K 物品圖示（四）：盤點剩下還在用舊畫法、或明顯粗的那幾樣，畫到 icons_cute1.js／icons_cute2.js 的水準。
 * YK_ICON[物品 id] = (g) => 在 16×16 上畫；外框 ccL 自動描，主體在 1–14 格內。登記方式跟 art_gear2.js 一樣（ICON_FIX＋EA_FIX）。
 * 顏色、字母格的畫法 ykS 在 art_goods2.js。 */
const YK_ICON = {
  beast_brain: (g) => { ccL(g, (q) => { ddBall(q, 5.2, 7, 4.4, 4.6, YKT.pnk); ddBall(q, 10.8, 7, 4.4, 4.6, YKT.pnk); R(q, YKT.pnk[1], 7, 11, 3, 3); }); const c = YKT.pnk[1]; for (const [x, y, w, h] of [[8, 3, 1, 8], [3, 5, 3, 1], [5, 6, 1, 2], [2, 8, 2, 1], [5, 9, 2, 1], [10, 5, 3, 1], [10, 6, 1, 2], [12, 8, 2, 1], [9, 9, 3, 1]]) R(g, c, x, y, w, h); },
  kl_incense: (g) => { ccL(g, (q) => { for (const x of [5, 8, 11]) { R(q, YKC.B, x, 5, 1, 6); R(q, YKC.R, x, 4, 1, 1); } ddPot(q, 8, 10, [12, 12, 10, 8], YKT.teal); R(q, YKC.Y, 3, 11, 10, 1); }); for (const [x, y] of [[5, 2], [4, 1], [8, 2], [9, 1], [11, 2], [10, 1]]) R(g, '#dff4ff', x, y, 1, 1); },
  yzh_paper: (g) => { ccL(g, (q) => { ddBall(q, 8, 4.4, 3.4, 3.2, YKT.wj); ykS(q, 2, 14, ['.4444444444.', '444444444333', '..44444433..', '..RRRRRRRR..', '..44444433..', '..444..433..', '..44....33..'], YKT.wj); }); for (const x of [6, 9]) R(g, OUT, x, 4, 1, 2); R(g, YKC.R, 7, 6, 2, 1); R(g, '#f6a0a8', 5, 6, 1, 1); R(g, '#f6a0a8', 10, 6, 1, 1); },
  zn_fish: (g) => { ccL(g, (q) => ddBall(q, 8, 8.5, 6.6, 5.4, YKT.tan)); ykS(g, 3, 12, ['...ss.....', '.sWWWWs..s', 'sWOWsWsWWs', 'sWWWsWsWWs', '.sWWWWs..s', '...ss.....'].map(r => r.replace(/s/g, 'K')), null); },
  xs_cock: (g) => { ccL(g, (q) => ykS(q, 1, 14, ['....RR........', '...RRRR.....G.', '...4433....GGg', '.YY4D33...GGgg', '...R4433.BGgg.', '...R4433OOBg..', '..444333OOo...', '..44443333o...', '...444333.....', '....Y..Y......', '...YY.YY......'], YKT.org)); R(g, YKC.W, 5, 5, 1, 1); },
  cup_t_cbcy: (g) => { ccL(g, (q) => { ykS(q, 2, 11, ['...333.......', '..3W443......', 'YY34433....4.', '...444333.44.', '...4443333443', '....44333333.', '.....333332..', '......Y.Y....'].map(r => r.slice(0, 12)), YKT.pur); R(q, YKC.y, 3, 11, 10, 1); R(q, YKC.Y, 3, 10, 10, 1); ddBox(q, 4, 12, 8, 3, YKT.red); }); },
  cup_t_cxbh: (g) => { ccL(g, (q) => { ykS(q, 2, 12, ['.44....44...', '.444444433..', '.4D44D4333..', '.44RR44333.4', '..4WW4433.44', '..444443333.', '.4444433332.', '.44.44.332..'], YKT.org); ddBox(q, 2, 12, 12, 3, YKT.red); }); for (const [x, y] of [[8, 6], [10, 7], [9, 9], [7, 10], [11, 9]]) R(g, YKC.K, x, y, 1, 1); R(g, YKC.Y, 3, 13, 10, 1); },
  worm: (g) => { ccL(g, (q) => ykS(q, 2, 13, ['.......44...', '......4433..', '......4D33..', '......4433..', '.44...443...', '44334.443...', '433344433...', '43..43332...', '32...322....'], YKT.pnk)); R(g, '#f7c0c8', 5, 9, 1, 2); R(g, OUT, 9, 5, 1, 1); R(g, YKC.R, 11, 7, 1, 1); },
  se_firefly: (g) => { const d = (x, y) => { ccL(g, (q) => { R(q, YKC.K, x, y, 3, 2); R(q, '#c8f0ff', x - 1, y - 1, 2, 1); R(q, '#c8f0ff', x + 2, y - 1, 2, 1); ddBall(q, x + 1.5, y + 3.4, 2, 2, ramp('#d8f04c')); }); R(g, '#fffff0', x + 1, y + 3, 1, 1); }; d(3, 3); d(9, 8); for (const [x, y] of [[12, 3], [11, 5], [3, 11], [5, 13], [13, 1]]) R(g, '#e8f87c', x, y, 1, 1); },
  se_doll: (g) => { ccL(g, (q) => { ddPot(q, 8, 8, [8, 10, 10, 10, 10, 8], YKT.red); ddBall(q, 8, 5.4, 4.6, 4, YKT.tan); R(q, OUT, 5, 1, 6, 2); ddBall(q, 4, 2.6, 1.6, 1.6, CCT.bk); ddBall(q, 12, 2.6, 1.6, 1.6, CCT.bk); }); for (const x of [6, 9]) R(g, OUT, x, 5, 1, 2); R(g, '#f08070', 4, 7, 2, 1); R(g, '#f08070', 10, 7, 2, 1); R(g, YKC.R, 7, 7, 2, 1); R(g, YKC.Y, 7, 9, 2, 5); R(g, YKC.L, 7, 11, 2, 1); },
  qq2_leaf: (g) => { ccL(g, (q) => { ykS(q, 1, 13, ['......44......', '.....4433.....', '4....4433....3', '44.4.4433.3.33', '.4444444333333', '.4444444333333', '..44444433333.', '...444433333..', '..4444433333..', '.44..4433..33.', '.....4.33.....'], YKT.red); R(q, YKC.k, 7, 13, 2, 2); }); R(g, YKC.O, 8, 4, 1, 9); for (const [x, y] of [[6, 8], [5, 7], [4, 6], [10, 8], [11, 7], [12, 6]]) R(g, YKC.O, x, y, 1, 1); },
  sw3_raven: (g) => { const T = ramp('#5c5a80'); ccL(g, (q) => ykS(q, 1, 14, ['....444.......', '...44433......', '..4W4433......', 'YY4D4433......', '.y4444333.....', '...4443333....', '...44333333...', '...443223333..', '...4332222333.', '....33332..333', '.....Y.Y......', '....YY.YY.....'], T)); R(g, YKC.W, 5, 5, 1, 1); R(g, YKC.R, 7, 13, 1, 1); }
};
// 十二神小像：上彩的小泥像，圓頭坐在紅座上，認耳朵、角與臉
{
  const fig = (T, back, front) => (g) => {
    ccL(g, (q) => { if (back) back(q); ddBall(q, 8, 7.4, 5.4, 4.6, T); ddBox(q, 3, 12, 10, 3, YKT.red, 0); }); R(g, YKC.Y, 3, 12, 10, 1); R(g, '#f49aa0', 3, 8, 2, 1); R(g, '#f49aa0', 11, 8, 2, 1);
    for (const x of [5, 10]) { R(g, OUT, x, 6, 1, 2); } front(g);
  };
  const ears = (T, r, c) => (q) => { for (const x of [4, 12]) { ddBall(q, x, 3.4, r, r, T); if (c) R(q, c, x - 1, 3, 1, 2); } }, nose = (c, w = 2) => (g) => R(g, c, 8 - (w >> 1), 8, w, 1);
  const T = { gr: ramp('#a8a8bc'), br: ramp('#a06a40'), or: YKT.org, wh: YKT.wj, gn: ramp('#4cb494'), sn: ramp('#8ccc50'), ch: ramp('#c87840'), cr: ramp('#f0dcb8'), mk: ramp('#a86c40'), dg: ramp('#d8a058'), pk: YKT.pnk };
  const F = {
    zi: [T.gr, ears(T.gr, 2.5, '#f6a8b0'), (g) => { nose('#f07888')(g); R(g, YKC.W, 7, 9, 2, 1); for (const x of [2, 13]) R(g, YKC.W, x, 9, 1, 1); }],
    chou: [T.br, (q) => { for (const [x, y] of [[2, 1], [2, 2], [3, 3], [13, 1], [13, 2], [12, 3]]) R(q, YKC.L, x, y, 1, 2); }, (g) => { R(g, YKC.w, 5, 9, 6, 2); R(g, OUT, 6, 9, 1, 1); R(g, OUT, 9, 9, 1, 1); }],
    yin: [T.or, ears(T.or, 2.1, YKC.K), (g) => { R(g, YKC.K, 7, 3, 2, 1); R(g, YKC.K, 6, 4, 4, 1); R(g, YKC.W, 6, 8, 4, 2); R(g, YKC.K, 7, 8, 2, 1); for (const x of [2, 12]) R(g, YKC.K, x, 6, 2, 1); }],
    mao: [T.wh, (q) => { for (const x of [4, 10]) { R(q, YKC.W, x, 1, 3, 4); R(q, '#f6a8b0', x + 1, 1, 1, 3); } }, (g) => { nose('#f07888')(g); R(g, YKC.s, 7, 9, 1, 1); }],
    chen: [T.gn, (q) => { for (const x of [4, 11]) { R(q, YKC.Y, x, 1, 1, 3); R(q, YKC.Y, x + (x < 8 ? -1 : 1), 1, 1, 1); } R(q, YKC.O, 7, 1, 2, 2); }, (g) => { R(g, YKC.L, 5, 9, 6, 2); R(g, OUT, 6, 9, 1, 1); R(g, OUT, 9, 9, 1, 1); R(g, YKC.O, 1, 9, 2, 1); R(g, YKC.O, 13, 9, 2, 1); }],
    si: [T.sn, null, (g) => { R(g, YKC.L, 6, 9, 4, 2); R(g, YKC.R, 8, 9, 1, 3); R(g, YKC.R, 9, 11, 1, 1); for (const [x, y] of [[7, 3], [9, 4], [6, 4]]) R(g, YKC.g, x, y, 1, 1); }],
    wu: [T.ch, (q) => { for (const x of [4, 10]) R(q, T.ch[3], x, 1, 2, 3); R(q, YKC.K, 6, 1, 4, 3); }, (g) => { R(g, YKC.K, 7, 3, 2, 3); R(g, YKC.w, 6, 8, 4, 3); R(g, OUT, 6, 9, 1, 1); R(g, OUT, 9, 9, 1, 1); }],
    wei: [T.wh, (q) => { for (const x of [2.6, 13.4]) ddBall(q, x, 5, 1.9, 2.4, YKT.tan); }, (g) => { for (const [x, y] of [[5, 3], [7, 2], [9, 3]]) { R(g, YKC.W, x, y, 2, 2); R(g, YKC.w, x, y + 2, 2, 1); } nose(YKC.K)(g); }],
    shen: [T.mk, (q) => { for (const x of [2.4, 13.6]) ddBall(q, x, 7, 1.8, 2, T.cr); }, (g) => { R(g, T.cr[3], 4, 6, 8, 4); R(g, T.cr[3], 5, 5, 2, 1); R(g, T.cr[3], 9, 5, 2, 1); for (const x of [5, 10]) R(g, OUT, x, 6, 1, 2); R(g, OUT, 7, 8, 2, 1); R(g, YKC.R, 6, 10, 4, 1); }],
    you: [T.wh, (q) => { R(q, YKC.R, 6, 1, 1, 3); R(q, YKC.R, 8, 1, 2, 3); R(q, YKC.R, 6, 2, 5, 2); }, (g) => { R(g, YKC.Y, 7, 7, 2, 2); R(g, YKC.O, 7, 8, 2, 1); R(g, YKC.R, 7, 9, 2, 2); }],
    xu: [T.dg, (q) => { for (const x of [2, 11]) { R(q, YKC.K, x, 3, 3, 6); } }, (g) => { R(g, YKC.L, 6, 8, 4, 3); R(g, OUT, 7, 8, 2, 1); R(g, YKC.R, 7, 10, 2, 1); }],
    hai: [T.pk, ears(T.pk, 2, '#d86878'), (g) => { R(g, '#d86878', 6, 8, 4, 2); R(g, OUT, 6, 8, 1, 1); R(g, OUT, 9, 8, 1, 1); }]
  };
  for (const k in F) YK_ICON['dsx_fig_' + k] = fig(...F[k]);
  // 籠中獸：竹籠，露出一張臉（不受傷、不流血）
  const cage = (T, face) => (g) => { R(g, '#4a3830', 2, 4, 12, 9); ccL(g, (q) => { ddBox(q, 1, 2, 14, 2, DDT.wh, 0); ddBox(q, 1, 12, 14, 3, DDT.wh, 0); for (const x of [1, 14]) R(q, DDT.wh[3], x, 3, 1, 10); R(q, YKC.k, 6, 1, 4, 1); }); ddBall(g, 8, 8.8, 4.8, 3.8, T); face(g, T); for (const x of [4, 11]) { R(g, DDT.wh[4], x, 4, 1, 8); R(g, OUT, x + 1, 4, 1, 1); } };
  const boar = (g, T) => { for (const x of [4, 10]) R(g, T[3], x, 4, 2, 2); for (const x of [6, 9]) R(g, OUT, x, 7, 1, 2); R(g, '#f0a898', 6, 9, 4, 3); R(g, OUT, 7, 10, 1, 1); R(g, OUT, 9, 10, 1, 1); R(g, YKC.W, 5, 10, 1, 2); R(g, YKC.W, 10, 10, 1, 2); };
  YK_ICON.live_wolf = cage(T.gr, (g, t) => { for (const x of [4, 10]) { R(g, t[3], x, 4, 2, 3); } for (const x of [6, 9]) { R(g, YKC.Y, x, 7, 1, 2); } R(g, YKC.W, 6, 9, 4, 3); R(g, OUT, 7, 9, 2, 1); });
  YK_ICON.live_boar = cage(ramp('#9a7050'), boar); YK_ICON.live_redboar = cage(ramp('#e0603c'), boar);
}
// 法術加深（9C）的四張符：黃紙紅頭，中間一個大大的元素記號（合併時補的，原本是 8×8 字母格放大）
{ const fu = (c, hi, m, h) => (g) => { ccL(g, (q) => { R(q, '#f2d98a', 4, 1, 8, 14); R(q, '#dcb860', 10, 1, 2, 14); R(q, '#c8402e', 4, 1, 8, 2); }); for (const [x, y, w, t] of m) R(g, c, x, y, w, t); for (const [x, y, w, t] of h) R(g, hi, x, y, w, t); };
  YK_ICON.yc_fu_fire = fu('#d8482c', '#ffc860', [[7, 4, 2, 2], [6, 6, 4, 2], [5, 8, 6, 4], [6, 12, 4, 1]], [[7, 9, 2, 3]]);
  YK_ICON.yc_fu_thunder = fu('#7a4ac0', '#e0c8ff', [[8, 4, 2, 2], [7, 6, 2, 2], [5, 8, 6, 1], [8, 9, 2, 2], [7, 11, 2, 2]], [[6, 8, 2, 1]]);
  YK_ICON.yc_fu_water = fu('#3c7ad0', '#c8ecff', [[7, 4, 2, 2], [6, 6, 4, 2], [5, 8, 6, 4], [6, 12, 4, 1]], [[6, 9, 1, 2]]);
  YK_ICON.yc_fu_mist = fu('#7484a0', '#dce6f0', [[5, 5, 5, 1], [6, 7, 5, 1], [5, 9, 5, 1], [6, 11, 5, 1]], [[5, 5, 2, 1], [6, 9, 2, 1]]); }
for (const id in YK_ICON) { let c = null; ICON_FIX[id] = EA_FIX[id] = () => { if (!c) { const [k, g] = mkc(16, 16); YK_ICON[id](g); c = k; } return c; }; ICONC.delete(id); ICONURL.delete(id); }
// 狐市的假貨跟真的長一樣（看不出來才叫假貨）
ICON_FIX.qq2_f_shadow = EA_FIX.qq2_f_shadow = () => itemIcon16('shadow'); ICONC.delete('qq2_f_shadow'); ICONURL.delete('qq2_f_shadow');
