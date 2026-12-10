'use strict';
/* V2-TE 四季的小事其餘七件的畫（SPEC-V2-CAL 第 4 節）：物件 1380–1409、牛羊的身形（BEAST）、物品的 8×8 圖示、頭上按鈕的小圖。規則在 season3.js。
 * 畫法照 art.js：俯視、左上受光、外框 OUT；物件圖 16 寬，高的往上長。換季時跟著 buildObjSprites 重畫。 */
Object.assign(O, { S3_HOOF: 1380, S3_CART: 1381, S3_CICADA: 1382, S3_SNAKE: 1383, S3_WASH: 1384, S3_WOODPILE: 1385, S3_BIRDS: 1386, S3_FOLD: 1387 });
Object.assign(ODEF, {
  [O.S3_HOOF]: { n: '踩亂的草（蹄印）', b: true, s: false, l: 0, t: '', mini: '#8a6a3a' },
  [O.S3_CART]: { n: '陷住的車', b: true, s: false, l: 0, t: '', mini: '#a87446' },
  [O.S3_CICADA]: { n: '掛著蟬蛻的樹', b: true, s: false, l: 0, t: '' },
  [O.S3_SNAKE]: { n: '草叢裡的蛇', b: true, s: false, l: 0, t: '', mini: '#6a8a3a' },
  [O.S3_WASH]: { n: '洗衣石埠', b: true, s: false, l: 0, t: '', mini: '#b8b4a8' },
  [O.S3_WOODPILE]: { n: '囤冬的柴垛', b: true, s: false, l: 0, t: '', mini: '#8a5c34' },
  [O.S3_BIRDS]: { n: '水邊的鳥群', b: true, s: false, l: 0, t: '', mini: '#e8e4dc' },
  [O.S3_FOLD]: { n: '羊圈', b: true, s: false, l: 0, t: '', mini: '#a87446' }
});

// 牛、羊：側身朝右（同 BEAST 的貓狗）；a 是毛色（DEF.fur），w 白
Object.assign(BEAST, {
  s3cow: ['................', '................', '................', '................', '................', '................',
    '...........w..w.', '..........oaooao', '.o........oaaeao', 'oaoooooooooaaaao', '.oawwaaawwaaaapo', '.oawwwaaawaaaoo.', '.oaaaaawwaaao...', '..oAAAAAAAAo....', '..oAo.oo.oAo....', '..oo..oo..oo....'],
  s3sheep: ['................', '................', '................', '................', '................', '................', '................',
    '....oooooo......', '...owwwwwwoo.oo.', '..owwwwwwwwwoaao', '.owwwwwwwwwwoaeo', '.owwwwwwwwwwoaao', '.owwwwwwwwwwo.oo', '..owwwwwwwwo....', '...oao..oao.....', '...oo...oo......']
});

// 低頭吃草的兩格（g1、g2：嘴邊的草一晃一晃，像在嚼）：頭垂到前腳邊，背拉平
{ const cow = ['................', '................', '................', '................', '................', '................', '................', '................',
    '.o..............', 'oaooooooooooo...', '.oawwaaawwaaaao.', '.oawwwaaawaaaaow', '.oaaaaawwaaaoaao', '..oAAAAAAAAoaeao', '..oAo.oo.oAoaapo'];
  const sheep = ['................', '................', '................', '................', '................', '................', '................',
    '....oooooo......', '...owwwwwwoo....', '..owwwwwwwwwo...', '.owwwwwwwwwwo...', '.owwwwwwwwwwo.oo', '.owwwwwwwwwwoaao', '..owwwwwwwwoaeao', '...oao..oaoooaao'];
  Object.assign(BEAST, { s3cowg1: cow.concat('..oo..oo..oogoo.'), s3cowg2: cow.concat('..oo..oo..oo.oog'), s3sheepg1: sheep.concat('...oo...oo..goo.'), s3sheepg2: sheep.concat('...oo...oo...oog') }); }
// 放牲的牛羊站著時多半低頭吃草（每頭錯開，約七成時間低頭），走動、被牽著、受驚時抬頭；只換這一格的身形，不動 anim.js
const S3_GRAZE = { s3cow: 1, s3sheep: 1 };
const s3GrazeF = (e, now) => { const t = (now + (e._seed || 0) * 37) % 9000; return t < 6300 ? 1 + (((now + (e._seed || 0)) / 420 | 0) % 2) : 0; };
{ const D0 = drawEnt; drawEnt = function (e, p, now) {
  const d = e.k === 'ani' && DEF[e.def];
  if (!d || !S3_GRAZE[d.spr] || !e.seAt || e.follow || e.st === 'f' || ANIM.has(e.id)) return D0(e, p, now);
  const f = s3GrazeF(e, now); if (!f) return D0(e, p, now);
  const s0 = d.spr; d.spr = s0 + 'g' + f; try { return D0(e, p, now); } finally { d.spr = s0; }
}; }

function buildS3Sprites() {
  const sh = (g, x, y, w) => { R(g, 'rgba(20,16,30,.2)', x + 1, y, w - 2, 1); R(g, 'rgba(20,16,30,.24)', x, y + 1, w, 1); };
  const pal = (o) => Object.assign({ o: OUT }, o);
  // 蹄印：一片被踩倒的草，泥上兩排半月形的蹄印往外去
  defObj(O.S3_HOOF, 16, 16, 1, 1, (g) => {
    R(g, 'rgba(90,70,40,.55)', 1, 4, 14, 10); R(g, 'rgba(110,86,50,.6)', 2, 5, 12, 8);
    for (let i = 0; i < 6; i++) R(g, i % 2 ? '#6a8a3a' : '#87a24a', 1 + i * 2 + (i % 3), 3 + (i % 2) * 9, 2, 1);   // 倒伏的草
    for (const [x, y] of [[3, 6], [7, 9], [10, 5], [12, 10]]) { R(g, '#3a2818', x, y, 2, 2); R(g, '#3a2818', x + 1, y - 1, 1, 1); R(g, '#3a2818', x - 1, y + 1, 1, 1); }
  });
  // 陷住的車：板車一邊的輪子陷在泥坑裡，車上捆著麻袋與布匹
  defObj(O.S3_CART, 16, 22, 1, 2, (g, v, f) => {
    R(g, '#4a3624', 0, 16, 16, 5); R(g, '#5e4630', 1, 16, 14, 1); R(g, 'rgba(120,150,170,.5)', 2, 18 + f, 7, 1);   // 泥坑與水光
    R(g, OUT, 0, 7, 16, 6); R(g, '#a87446', 1, 8, 14, 3); R(g, '#c9915a', 1, 8, 14, 1); R(g, '#6b4424', 1, 11, 14, 1);   // 車板
    R(g, OUT, 1, 1, 7, 7); R(g, '#c9b28a', 2, 2, 5, 5); R(g, '#a89070', 2, 5, 5, 1); R(g, '#8a7050', 4, 2, 1, 5);   // 麻袋
    R(g, OUT, 8, 3, 7, 5); R(g, '#5a7aa0', 9, 4, 5, 3); R(g, '#7a9ac0', 9, 4, 5, 1); R(g, '#e8d8a8', 8, 5, 7, 1);   // 布匹與繩
    R(g, OUT, 2, 12, 6, 6); R(g, '#6b4424', 3, 13, 4, 4); R(g, '#8a5c34', 4, 14, 2, 2);   // 陷下去的輪
    R(g, OUT, 10, 11, 5, 5); R(g, '#6b4424', 11, 12, 3, 3); R(g, '#8a5c34', 12, 13, 1, 1);
    R(g, '#3a2818', 1, 17, 8, 1); R(g, '#3a2818', 0, 18, 2, 1);   // 輪邊的泥
  });
  // 掛著蟬蛻的樹：一截粗樹幹，樹皮上趴著兩三個琥珀色的蟬蛻（v1 採過了）
  defObj(O.S3_CICADA, 16, 24, 2, 1, (g, v) => {
    sh(g, 2, 21, 12);
    R(g, OUT, 4, 0, 8, 22); R(g, '#6b4a2f', 5, 1, 6, 21); R(g, '#8a6440', 5, 1, 2, 21); R(g, '#4e3420', 10, 1, 1, 21);
    for (let y = 3; y < 21; y += 4) R(g, '#4e3420', 6 + (y % 3), y, 2, 1);
    R(g, '#5a3d28', 2, 20, 3, 2); R(g, '#5a3d28', 11, 20, 3, 2);   // 根
    if (!v) for (const [x, y] of [[6, 5], [8, 11], [5, 15]]) { R(g, OUT, x - 1, y - 1, 4, 5); R(g, '#c8963a', x, y, 2, 3); R(g, '#e8c070', x, y, 1, 1); R(g, '#8a6a2a', x, y + 3, 2, 1); R(g, '#e8c070', x - 1, y + 1, 1, 1); R(g, '#e8c070', x + 2, y + 1, 1, 1); }
  });
  // 草叢裡的蛇：一叢高草，草根露出一段花紋的蛇身，兩幀左右扭
  defObj(O.S3_SNAKE, 16, 16, 1, 2, (g, v, f) => {
    sh(g, 1, 13, 14);
    for (let i = 0; i < 8; i++) { const x = 1 + i * 2, h = 5 + ((i * 7) % 5); R(g, i % 2 ? '#3d7e44' : '#56985a', x, 13 - h, 1, h); R(g, '#2c6438', x + 1, 14 - h, 1, 2); }
    const ys = f ? [10, 11, 12, 12, 11, 10, 10, 11] : [12, 11, 10, 10, 11, 12, 12, 11];
    ys.forEach((y, i) => { const x = 3 + i; R(g, OUT, x, y - 1, 1, 3); R(g, i % 2 ? '#8a7a2a' : '#5a5a1a', x, y, 1, 1); });
    const hx = 11, hy = ys[7]; R(g, OUT, hx, hy - 2, 3, 3); R(g, '#6a6a22', hx, hy - 1, 2, 1); R(g, '#e8d040', hx + 1, hy - 1, 1, 1); R(g, '#c8302a', hx + 3, hy - 1, 1, 1);   // 頭、眼、信子
  });
  // 洗衣石埠：河邊一塊平青石，石上攤著濕衣裳、一個木盆、一根棒槌
  defObj(O.S3_WASH, 16, 16, 1, 1, (g) => {
    R(g, 'rgba(20,16,30,.22)', 0, 13, 16, 2);
    R(g, OUT, 0, 5, 16, 9); R(g, '#8a8e94', 1, 6, 14, 7); R(g, '#b8bcc0', 1, 6, 14, 1); R(g, '#6a6e74', 1, 12, 14, 1);
    R(g, OUT, 2, 6, 7, 4); R(g, '#4a6a9a', 3, 7, 5, 2); R(g, '#6a8aba', 3, 7, 5, 1); R(g, '#e6dfcf', 6, 8, 3, 2);   // 濕衣裳
    R(g, OUT, 9, 2, 6, 6); R(g, '#8a5c34', 10, 3, 4, 4); R(g, '#b8d0dc', 10, 3, 4, 2); R(g, '#e8f0f4', 11, 3, 2, 1);   // 木盆裡的水
    R(g, OUT, 3, 10, 9, 2); R(g, '#c9a46a', 4, 10, 6, 1); R(g, '#8a6a3a', 10, 10, 1, 1);   // 棒槌
  });
  // 柴垛：劈好的柴一層層碼起，斷面一圈年輪，草繩捆著
  defObj(O.S3_WOODPILE, 16, 20, 1, 1, (g) => {
    R(g, 'rgba(20,16,30,.24)', 0, 17, 16, 2);
    R(g, OUT, 0, 4, 16, 14); R(g, '#6b4424', 1, 5, 14, 12);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const x = 1 + c * 4 - (r % 2) * 2, y = 5 + r * 3; if (x < 1 || x > 12) continue; R(g, '#c9a46a', x, y, 3, 2); R(g, '#a87446', x + 1, y + 1, 1, 1); }
    R(g, '#d8c070', 0, 10, 16, 1); R(g, OUT, 1, 2, 14, 3); R(g, '#8a5c34', 2, 3, 12, 1);
  });
  // 水邊的鳥群：四隻灰背白腹的水鳥站在泥灘上，兩幀低頭啄食
  defObj(O.S3_BIRDS, 16, 16, 1, 2, (g, v, f) => {
    R(g, 'rgba(110,90,60,.45)', 0, 11, 16, 4); R(g, 'rgba(150,180,200,.35)', 1, 14, 12, 1);
    [[1, 6], [6, 4], [10, 7], [4, 9]].forEach(([x, y], i) => {
      const dn = (f + i) % 2;
      R(g, OUT, x, y, 5, 4); R(g, '#8a8e9a', x + 1, y + 1, 3, 1); R(g, '#efece4', x + 1, y + 2, 3, 1);
      R(g, OUT, x + 4, y - 2 + dn * 2, 2, 3); R(g, '#3a3a44', x + 4, y - 1 + dn * 2, 1, 1); R(g, '#e8b040', x + 6, y - 1 + dn * 2, 1, 1);   // 頭與嘴
      R(g, '#c8a040', x + 1, y + 4, 1, 1); R(g, '#c8a040', x + 3, y + 4, 1, 1);
    });
  });
  // 羊圈：一圈木柵，裡頭擠著兩隻羊，地上鋪草
  defObj(O.S3_FOLD, 16, 18, 1, 1, (g) => {
    R(g, 'rgba(20,16,30,.24)', 0, 16, 16, 2); R(g, '#a89050', 1, 6, 14, 10); R(g, '#c8b070', 2, 7, 6, 2);
    for (const [x, y] of [[2, 8], [8, 10]]) { R(g, OUT, x, y, 6, 4); R(g, '#efe8da', x + 1, y + 1, 4, 2); R(g, '#3a3430', x + 5, y + 1, 1, 2); }
    for (let x = 0; x < 16; x += 3) { R(g, OUT, x, 3, 2, 14); R(g, '#8a5c34', x, 4, 1, 12); }
    R(g, OUT, 0, 5, 16, 2); R(g, '#a87446', 0, 5, 16, 1); R(g, OUT, 0, 12, 16, 2); R(g, '#a87446', 0, 12, 16, 1);
  });
}
{ const B0 = buildObjSprites; buildObjSprites = function () { B0(); buildS3Sprites(); }; }

/* ---------- 物品圖示（8×8；s3_ 開頭） ---------- */
Object.assign(ICONS, {
  s3_chantui: [['........', '..oooo..', '.oyYYyo.', 'oyoYYoyo', '.oyYYyo.', 'oyoYYoyo', '.oyyyyo.', '..oooo..'], { y: '#c8963a', Y: '#e8c070' }],
  s3_snake_meat: [['........', '..oooo..', '.ommmmo.', 'ommMmmmo', 'ommmmMmo', '.ommmmo.', '..oooo..', '........'], { m: '#c87a6a', M: '#e8a898' }],
  s3_snake_gall: [['...oo...', '..ogo...', '.oggGo..', '.ogggGo.', '.ogggo..', '..ooo...', '........', '........'], { g: '#3a6a2a', G: '#6aa04a' }],
  s3_xionghuang: [['........', '.oooooo.', 'oyYyyyyo', 'oyyyYyyo', 'oyyyyyYo', '.oooooo.', '..o..o..', '........'], { y: '#e0a030', Y: '#f6d070' }],
  s3_bird: [['........', '...oo...', '..ommo..', '.ommMmo.', 'ommmmmo.', '.ommmo.o', '..o.o...', '........'], { m: '#c88a5a', M: '#e8b080' }],
  s3_feather: [['......o.', '.....owo', '....owGo', '...owGo.', '..owGo..', '.owGo...', '.oo.....', 'o.......'], { w: '#efece4', G: '#8a8e9a' }],
  s3_arrow: [['.......o', '......ow', '.....o..', '....o...', '...o....', 'wwo.....', 'wo......', 'o.......'], { w: '#efece4' }]
});
// 頭上按鈕的小圖（panel_bar.js icoURL 先查 ICOURL）：牽繩、棒槌、粥勺、推車
{ const ic = (id, rows, p) => { const [c, g] = mkc(8, 8); PX(g, rows, Object.assign({ o: OUT }, p), 0, 0); ICOURL.set(id, c.toDataURL()); };
  ic('s3_lead', ['oo......', 'oro.....', '.oro....', '..oroooo', '...orrrr', '....o..r', '.......r', '......oo'], { r: '#c9a46a' });
  ic('s3_bat', ['......oo', '.....owo', '....owo.', '...owo..', '..owo...', '.obo....', 'obo.....', 'oo......'], { w: '#c9a46a', b: '#8a6a3a' });
  ic('s3_ladle', ['....ooo.', '...owwwo', '...owwwo', '....ooo.', '...ob...', '..ob....', '.ob.....', 'oo......'], { w: '#efe6cf', b: '#8a6a3a' });
  ic('s3_push', ['........', '.oooooo.', '.obbbbo.', 'oooooooo', '.o.oo.o.', 'owo..owo', '.o....o.', '........'], { b: '#a87446', w: '#6b4424' });
  ic('s3_fold', ['o.o.o.o.', 'oooooooo', 'o.o.o.o.', 'owwwo.o.', 'owwwwooo', 'o.o.o.o.', 'oooooooo', 'o.o.o.o.'], { w: '#efe8da' }); }
