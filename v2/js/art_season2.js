'use strict';
/* V2-SE 四季的小事八件的畫（SPEC-V2-CAL 第 4 節）：物件 1250–1279、物品的 8×8 圖示。規則在 season2.js。
 * 畫法照 art.js：俯視、左上受光、外框 OUT；物件圖 16 寬，高的往上長。換季時跟著 buildObjSprites 重畫。 */
Object.assign(O, { SE_SHOOT: 1250, SE_TEA: 1251, SE_NSTALL: 1252, SE_TALE: 1253, SE_RING: 1254, SE_NLAMP: 1255, SE_FFLY: 1256, SE_PADDY: 1257,
  SE_THRESH: 1258, SE_MUSH: 1259, SE_BRAZIER: 1260, SE_ICE: 1261, SE_STOOL: 1262 });
// mini：小地圖上的顏色；l：夜裡的光（render.js LIGHTS）
Object.assign(ODEF, {
  [O.SE_SHOOT]: { n: '春筍', b: true, s: false, l: 0, t: '' },
  [O.SE_TEA]: { n: '野茶樹', b: true, s: false, l: 0, t: '' },
  [O.SE_NSTALL]: { n: '夜市小吃攤', b: true, s: false, l: 1.6, t: '入夜才擺出來的小吃攤，蒸籠冒著白氣。', mini: '#c8643a' },
  [O.SE_TALE]: { n: '說書桌', b: true, s: false, l: 0, t: '一張小方桌，桌上一塊醒木、一把摺扇。', mini: '#8a5c34' },
  [O.SE_RING]: { n: '套圈攤', b: true, s: false, l: 0, t: '地上鋪一塊布，擺著瓶子、泥偶和小銀錠，遠近排開。', mini: '#b03a3a' },
  [O.SE_NLAMP]: { n: '燈籠', b: true, s: false, l: 2.4, t: '竹竿上挑著一盞紅燈籠。', mini: '#e05a3a' },
  [O.SE_FFLY]: { n: '螢火草叢', b: true, s: false, l: 0, t: '' , mini: '#c8f070' },
  [O.SE_PADDY]: { n: '稻田', b: true, s: false, l: 0, t: '', mini: '#d8b040' },
  [O.SE_THRESH]: { n: '打穀桶', b: true, s: false, l: 0, t: '方方的大木桶，三面圍著竹蓆，割下的稻往桶壁上摔，穀子就落進桶裡。', mini: '#8a5c34' },
  [O.SE_MUSH]: { n: '菌子', b: true, s: false, l: 0, t: '' },
  [O.SE_BRAZIER]: { n: '圍爐的炭盆', b: true, s: false, l: 2.2, t: '', mini: '#e0602a' },
  [O.SE_ICE]: { n: '可鑿的冰面', b: true, s: false, l: 0, t: '', mini: '#d8eef6' },
  [O.SE_STOOL]: { n: '長板凳', b: true, s: false, l: 0, t: '聽書的人坐的長板凳。', mini: '#8a5c34' }
});

function buildSeSprites() {
  const sh = (g, x, y, w) => { R(g, 'rgba(20,16,30,.2)', x + 1, y, w - 2, 1); R(g, 'rgba(20,16,30,.24)', x, y + 1, w, 1); };
  const stub = (g, c) => { R(g, 'rgba(84,60,36,.5)', 3, 12, 10, 2); for (const x of [4, 8, 11]) { R(g, c, x, 10, 1, 2); R(g, '#d8c8a0', x, 10, 1, 1); } };
  const pal = (o) => Object.assign({ o: OUT }, o);

  // 春筍：土裡冒出三支裹著褐殼的筍尖，殼上青黃的條紋
  defObj(O.SE_SHOOT, 16, 16, 2, 1, (g, v) => {
    sh(g, 2, 13, 12);
    if (v) { stub(g, '#8a6a3a'); return; }
    R(g, '#5a4028', 2, 12, 12, 2); R(g, '#6e5032', 3, 12, 10, 1);   // 翻起的土
    PX(g, [
      '......o.........',
      '.....oyo........',
      '.....oYbo.....o.',
      '....obYbo....oyo',
      '....obbBo....oYo',
      '..o.obYbBo..obbo',
      '.oyoobbbBo..obBo',
      '.oYbobYbBBo.obbo',
      '.obBoooooooobBBo',
      '.obBBo......oooo',
      '..ooo...........'], pal({ y: '#d8e08a', Y: '#a8b85a', b: '#9a6a3a', B: '#6a4426' }), 0, 2);
  });
  // 野茶樹：一叢深綠的矮樹，枝頭冒著嫩黃綠的新芽（採過只剩老葉）
  defObj(O.SE_TEA, 16, 16, 2, 1, (g, v) => {
    sh(g, 2, 13, 12); R(g, '#5a3d28', 7, 10, 2, 4);
    blob(g, 8, 7, 7, 5.5, 1251, ['#1f4a2c', '#2c6438', '#3d7e44', '#56985a'], 1);
    if (!v) for (const [x, y] of [[3, 3], [7, 1], [11, 2], [13, 6], [2, 7], [9, 5], [5, 9], [12, 9]]) { R(g, '#b8e070', x, y, 2, 1); R(g, '#e6f6a8', x, y - 1, 1, 1); }
  });
  // 菌子：苔上一撮大小不一的菌，褐的、白的、紅傘白點的混在一起（光看分不出哪朵能吃）
  defObj(O.SE_MUSH, 16, 16, 2, 1, (g, v) => {
    sh(g, 2, 13, 12); R(g, '#3a5a2a', 2, 12, 12, 2); R(g, '#4f7436', 3, 12, 6, 1);
    if (v) { stub(g, '#d8d0bc'); return; }
    PX(g, [
      '..ooo...........',
      '.orRro....oooo..',
      'orwrrwo..obbBbo.',
      'oooooo..obbbbBbo',
      '..ow....oooooooo',
      '..ow..ooo..ow...',
      '..ow.oWWWo.ow...',
      '..ow.ooooo.ow...',
      '..oo..ow...oo...',
      '......oo........'], pal({ r: '#c8423a', R: '#e8705a', w: '#f4ecd8', W: '#efe6cf', b: '#b08050', B: '#8a5a32' }), 0, 2);
  });
  // 夜市小吃攤：條紋布篷、熱氣騰騰的蒸籠或炭爐；三種（蒸籠、烤串、冰粉碗）
  defObj(O.SE_NSTALL, 16, 28, 3, 2, (g, v, f) => {
    const C = [['#9a3a32', '#e8c86a'], ['#3f5a7a', '#e6dfcf'], ['#4a6a3a', '#e8c86a']][v];
    R(g, 'rgba(20,16,30,.24)', 0, 25, 16, 2);
    R(g, OUT, 1, 6, 2, 19); R(g, OUT, 13, 6, 2, 19); R(g, '#8a5c34', 1, 7, 1, 17); R(g, '#8a5c34', 13, 7, 1, 17);
    R(g, OUT, 0, 3, 16, 6); for (let i = 0; i < 4; i++) R(g, i % 2 ? C[1] : C[0], 1 + i * 3.5 | 0, 4, 4, 4);
    for (let i = 0; i < 8; i++) R(g, C[0], 1 + i * 2, 8, 1, 1);
    R(g, OUT, 0, 16, 16, 6); R(g, '#a87446', 1, 17, 14, 4); R(g, '#8a5c34', 1, 20, 14, 1);
    if (v === 0) { R(g, OUT, 3, 12, 10, 5); R(g, '#c9a45a', 4, 13, 8, 3); R(g, '#e6c47a', 4, 13, 8, 1); R(g, '#a8843a', 4, 15, 8, 1); }   // 一疊蒸籠
    else if (v === 1) { R(g, OUT, 3, 14, 10, 3); R(g, '#3a3030', 4, 15, 8, 1); R(g, '#e8672e', 5, 15, 6, 1); for (const x of [4, 7, 10]) { R(g, '#d8c8a0', x, 11, 1, 4); R(g, '#a85a2a', x, 11, 1, 2); } }   // 炭爐上的烤串
    else for (const x of [2, 6, 10]) { R(g, OUT, x, 13, 4, 4); R(g, '#e6eef2', x + 1, 14, 2, 2); R(g, '#b85a6a', x + 1, 14, 2, 1); }   // 一排冰粉碗
    for (const [x, y] of [[5, 9], [9, 7], [7, 5]]) R(g, 'rgba(240,240,240,.55)', x + (f ? 1 : 0), y - (f ? 1 : 0), 2, 2);   // 熱氣
  });
  // 說書桌：小方桌，桌圍寫著字，桌上醒木與摺扇
  defObj(O.SE_TALE, 16, 20, 1, 1, (g) => {
    R(g, 'rgba(20,16,30,.24)', 0, 17, 16, 2);
    R(g, OUT, 0, 6, 16, 11); R(g, '#8a5c34', 1, 7, 14, 3); R(g, '#a87446', 1, 7, 14, 1);
    R(g, '#9a3a32', 1, 10, 14, 6); R(g, '#b84a3a', 1, 10, 14, 1); R(g, '#e8c86a', 6, 12, 4, 2); R(g, '#9a3a32', 7, 12, 2, 1);   // 桌圍的字
    R(g, OUT, 2, 4, 5, 3); R(g, '#4a2a1a', 3, 5, 3, 1);   // 醒木
    R(g, OUT, 9, 3, 6, 4); R(g, '#efe6cf', 10, 4, 4, 2); R(g, '#8a5c34', 10, 6, 4, 1);   // 摺扇
  });
  defObj(O.SE_STOOL, 16, 14, 1, 1, (g) => {
    R(g, 'rgba(20,16,30,.24)', 0, 12, 16, 2); R(g, OUT, 0, 6, 16, 4); R(g, '#a87446', 1, 7, 14, 2); R(g, '#c9915a', 1, 7, 14, 1);
    R(g, OUT, 1, 9, 2, 4); R(g, OUT, 13, 9, 2, 4); R(g, '#6b4424', 1, 10, 1, 2); R(g, '#6b4424', 14, 10, 1, 2);
  });
  // 套圈攤：一塊布，近處瓶子、遠處泥偶與小銀錠，竹圈掛在木樁上
  defObj(O.SE_RING, 16, 16, 1, 1, (g) => {
    R(g, 'rgba(20,16,30,.2)', 0, 14, 16, 2); R(g, OUT, 0, 3, 16, 12); R(g, '#7a5a8a', 1, 4, 14, 10); R(g, '#8a6a9a', 1, 4, 14, 1);
    for (const [x, y] of [[2, 10], [6, 11], [10, 10]]) { R(g, OUT, x, y - 2, 3, 4); R(g, '#5a8a6a', x + 1, y - 1, 1, 2); R(g, '#9ad0a8', x + 1, y - 2, 1, 1); }   // 瓶
    R(g, OUT, 4, 5, 3, 3); R(g, '#c8a070', 5, 6, 1, 1);   // 泥偶
    R(g, OUT, 10, 5, 4, 3); R(g, '#e6e6ee', 11, 6, 2, 1);   // 小銀錠
    R(g, OUT, 14, 0, 2, 9); R(g, '#8a5c34', 14, 1, 1, 7);
    for (const y of [2, 5]) { R(g, '#d8b070', 12, y, 4, 1); R(g, '#d8b070', 12, y + 2, 4, 1); R(g, '#d8b070', 12, y, 1, 3); }   // 掛著的竹圈
  });
  // 燈籠：竹竿挑一盞紅燈籠，燈火一明一暗
  defObj(O.SE_NLAMP, 16, 30, 1, 2, (g, v, f) => {
    R(g, 'rgba(20,16,30,.24)', 5, 27, 6, 2); R(g, OUT, 7, 2, 2, 26); R(g, '#8a6a3a', 7, 3, 1, 24);
    R(g, OUT, 8, 2, 6, 1); R(g, OUT, 12, 3, 1, 2);
    R(g, OUT, 9, 5, 7, 9); R(g, f ? '#e8503a' : '#d8432f', 10, 6, 5, 7); R(g, '#f6b23c', 11, 7, 3, 5); R(g, f ? '#fff1b0' : '#ffe08a', 12, 8, 1, 3);
    R(g, '#2a2233', 10, 6, 5, 1); R(g, '#2a2233', 10, 12, 5, 1); R(g, '#e8c86a', 12, 14, 1, 2);   // 燈穗
  });
  // 螢火草叢：一叢長草，草尖上停著幾點黃綠的光（光暈另外在 season2.js 畫）
  defObj(O.SE_FFLY, 16, 16, 1, 2, (g, v, f) => {
    sh(g, 2, 13, 12);
    for (let i = 0; i < 7; i++) { const x = 2 + i * 2, h = 6 + ((i * 5) % 4); R(g, i % 2 ? '#2c6438' : '#3d7e44', x, 13 - h, 1, h); R(g, '#56985a', x + (i % 2 ? 1 : -1), 13 - h + 1, 1, 2); }
    for (const [x, y] of (f ? [[3, 4], [9, 2], [12, 6]] : [[5, 3], [10, 5], [7, 7]])) { R(g, 'rgba(214,255,140,.4)', x - 1, y - 1, 3, 3); R(g, '#f0ffb0', x, y, 1, 1); }
  });
  // 稻田：v0 金黃的稻穗壓彎了腰；v1 割過的稻樁與一捆捆稻束
  defObj(O.SE_PADDY, 16, 18, 2, 1, (g, v) => {
    R(g, '#6a5430', 0, 4, 16, 14); R(g, '#7a6238', 0, 4, 16, 1); R(g, '#5a4628', 0, 17, 16, 1);
    if (!v) for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
      const x = 1 + c * 4, y = 6 + r * 4; R(g, '#8a8a3a', x + 1, y, 1, 4);
      R(g, '#e0b848', x, y - 2, 2, 2); R(g, '#f6dc6a', x, y - 2, 1, 1); R(g, '#c8962a', x + 2, y - 1, 1, 2);
    }
    else {
      for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) R(g, '#b8a050', 1 + c * 3, 7 + r * 4, 1, 1);
      for (const [x, y] of [[2, 3], [10, 8]]) { R(g, OUT, x, y, 5, 7); R(g, '#d8b048', x + 1, y + 1, 3, 5); R(g, '#f0d070', x + 1, y + 1, 1, 4); R(g, '#8a6a2a', x, y + 4, 5, 1); }   // 稻束
    }
  });
  // 打穀桶：方木桶、三面竹蓆，桶裡金黃的穀
  defObj(O.SE_THRESH, 16, 20, 1, 1, (g) => {
    R(g, 'rgba(20,16,30,.24)', 0, 17, 16, 2);
    R(g, OUT, 0, 2, 16, 15); R(g, '#c9b28a', 1, 3, 14, 6); R(g, '#a89070', 1, 3, 14, 1); for (let x = 2; x < 15; x += 3) R(g, '#a89070', x, 3, 1, 6);   // 竹蓆
    R(g, '#8a5c34', 1, 9, 14, 7); R(g, '#a87446', 1, 9, 14, 1); R(g, '#6b4424', 1, 15, 14, 1);
    R(g, '#e0b848', 3, 10, 10, 2); R(g, '#f6dc6a', 4, 10, 4, 1);
  });
  // 炭盆：鐵盆裡一堆燒紅的炭，冒著火星
  defObj(O.SE_BRAZIER, 16, 16, 1, 2, (g, v, f) => {
    R(g, 'rgba(20,16,30,.3)', 1, 13, 14, 2);
    R(g, OUT, 1, 6, 14, 8); R(g, '#4a4448', 2, 7, 12, 6); R(g, '#6a6468', 2, 7, 12, 1); R(g, OUT, 3, 13, 2, 2); R(g, OUT, 11, 13, 2, 2);
    R(g, '#3a1a12', 3, 6, 10, 2); for (const [x, y] of [[4, 5], [7, 4], [10, 5], [6, 6], [9, 6]]) { R(g, f ? '#f08a2e' : '#e8672e', x, y, 2, 2); R(g, '#fff1b0', x + (f ? 1 : 0), y, 1, 1); }
    R(g, '#f6b23c', 6 + f * 3, 1 + f, 1, 1); R(g, '#f6b23c', 9 - f * 2, 2 - f, 1, 1);   // 火星
  });
  // 可鑿的冰面：河上一塊發白的厚冰，有裂紋；v1 鑿開了一個黑洞
  defObj(O.SE_ICE, 16, 16, 2, 1, (g, v) => {
    R(g, '#9ac0d4', 1, 2, 14, 12); R(g, '#9ac0d4', 0, 4, 16, 8); R(g, '#c8e2ee', 2, 3, 12, 9); R(g, '#e8f4fa', 3, 3, 6, 2); R(g, '#7aa4bc', 2, 12, 12, 1);
    for (const [x, y, w] of [[4, 7, 3], [7, 8, 2], [10, 5, 3], [11, 6, 1]]) R(g, '#8ab4ca', x, y, w, 1);   // 裂紋
    if (v) { R(g, OUT, 5, 5, 6, 5); R(g, '#16283a', 6, 6, 4, 3); R(g, '#2a4a66', 6, 6, 2, 1); R(g, '#e8f4fa', 4, 10, 3, 1); R(g, '#e8f4fa', 10, 4, 2, 1); }   // 冰洞與鑿下的碎冰
  });
}
{ const B0 = buildObjSprites; buildObjSprites = function () { B0(); buildSeSprites(); }; }

/* ---------- 物品圖示（8×8；se_ 開頭） ---------- */
Object.assign(ICONS, {
  se_shoot: [['...o....', '..oyo...', '..oYo...', '.obYbo..', '.obbBo..', 'obbbBBo.', 'obBbbBo.', '.oooooo.'], { y: '#d8e08a', Y: '#a8b85a', b: '#9a6a3a', B: '#6a4426' }],
  se_tea: [['........', '..gg.g..', '.gGgggg.', 'gGgllgg.', '.ggllgg.', '..gggg..', '...bb...', '...b....'], { g: '#3d7e44', G: '#b8e070', l: '#e6f6a8', b: '#5a3d28' }],
  se_mush_unk: [['..ooo...', '.oaAao..', 'oaAaaao.', 'oooooo..', '..ow.oo.', '..owoqo.', '..oooqo.', '.....o..'], { a: '#9a8a7a', A: '#c8b8a8', w: '#efe6cf', q: '#e6c84a' }],
  se_mush_ok: [['..oooo..', '.obbBbo.', 'obbbbBbo', 'oooooooo', '...ow...', '...ow...', '...ow...', '...oo...'], { b: '#b08050', B: '#d8a870', w: '#efe6cf' }],
  se_mush_med: [['.oooooo.', 'ovvVvvvo', 'ovVvvvvo', '.oooooo.', '...ow...', '...ow...', '..oww...', '..ooo...'], { v: '#8a4a2a', V: '#c87a4a', w: '#d8c8a0' }],
  se_mush_bad: [['..oooo..', '.orwrro.', 'orrrwrro', 'oooooooo', '...ow...', '...ow...', '..owwo..', '..oooo..'], { r: '#c8423a', w: '#f4ecd8' }],
  se_firefly: [['........', '.y....y.', '.....y..', '..y.....', '......y.', '.y..y...', '....y...', '........'], { y: '#e8ff90' }],
  se_jar: [['..oooo..', '...cc...', '..occo..', '.occcco.', '.ocCcco.', '.occcco.', '.occcco.', '..oooo..'], { c: '#a8643a', C: '#c88a5a' }],
  se_fflamp: [['...oo...', '..owwo..', '.owyywo.', '.oyYyyo.', '.oyyYyo.', '.owyywo.', '..owwo..', '...oo...'], { w: '#c8d8d0', y: '#d8ff80', Y: '#ffffc0' }],
  se_ice: [['........', '.oooooo.', 'owwiiwwo', 'owiiwiwo', 'oiwwiiwo', 'owiiwwio', '.oooooo.', '........'], { w: '#e8f4fa', i: '#a8d0e4' }],
  se_bingfen: [['........', '..r..r..', '.oooooo.', 'oiipiiio', 'oipiiipo', '.owwwwo.', '..oooo..', '........'], { i: '#e6eef2', p: '#b85a6a', r: '#e05a4a', w: '#8a5c34' }],
  se_skewer: [['.......h', '..oo..h.', '.ommoh..', '.omMoh..', '..ommo..', '..hommo.', '.h..oo..', 'h.......'], { m: '#a85a2a', M: '#d8843a', h: '#d8c8a0' }],
  se_douhua: [['........', '..y..y..', '.oooooo.', 'owwwwwwo', 'owwswwwo', '.obbbbo.', '..oooo..', '........'], { w: '#f6f2e6', s: '#c8843a', y: '#e8c86a', b: '#4a6a8a' }],
  se_candy: [['..oooo..', '.oyyYyo.', '.oyYyyo.', '..oyyo..', '...hh...', '...h....', '...h....', '...h....'], { y: '#e8a83a', Y: '#f6d070', h: '#d8c8a0' }],
  se_doll: [['...oo...', '..occo..', '..ocko..', '.ooccoo.', 'occcccco', '..occo..', '..o..o..', '.oo..oo.'], { c: '#c8a070', k: '#3a2a22' }]
});
