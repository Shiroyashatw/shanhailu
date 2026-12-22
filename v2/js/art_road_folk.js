'use strict';
/* V2-1G 路上的人：牽著、推著、拖著的東西（驢、駱駝、犛牛、羊、獨輪車、雪橇、獵物、飛車零件）、狐面、一步一拜。
 * 只是畫面：包 render.js 的 drawEnt，在過路人（e.rf）身前或身後畫一樣東西；不改 S、P，不用 rnd()。
 * 東西放哪：e.rf.dir 是他上一步往哪走；推的、趕的（車、驢、羊）在前面，牽的、拖的（駝、犛牛、雪橇、獵物）在後面。 */

// 牲口：側身朝右，色盤照 charSprite 的野獸（o 外框、a 毛、A 暗毛、e 眼、w 白、p 粉）
Object.assign(BEAST, {
  rf_donkey: ['................', '................', '................', '............o.o.', '...........oaoao', '...........oaaao', '..........oaaeao', '.........ooaaawo',
    '.o......oaaaaoo.', 'oaoooooooaaaao..', '.oaaaaaaaaaaao..', '.oaaaaaaaaaaao..', '..oAAAAAAAAAo...', '..oaoao..oaoao..', '..oaoao..oaoao..', '..oo.oo..oo.oo..'],
  rf_camel: ['................', '................', '.............oo.', '............oaeo', '...........ooaao', '.....ooo....oao.', '....oaaao..oaao.', '...oaaaaaooaao..',
    '..oaaaaaaaaaao..', '.oaaaaaaaaaaao..', 'oaoaaaaaaaaaao..', '.oAAAAAAAAAAo...', '..oao....oao....', '..oao....oao....', '..oao....oao....', '..oo.....oo.....'],
  rf_yak: ['................', '................', '................', '................', '................', '...........w..w.', '..oooooooooowaaw', '.oAAAAAAAAAAoaeo',
    'oAaaaaaaaaaaAaao', 'oAaaaaaaaaaaaaao', 'oAaaaaaaaaaaaao.', '.AAAAAAAAAAAAA..', '.AoAoAoAoAoAoA..', '..oao....oao....', '..oao....oao....', '..oo.....oo.....']
});
const RF_FUR = { donkey: '#8a8478', camel: '#c8a46a', yak: '#3e342c', sheep: '#e8e0d0' };
const RF_BACK = { camel: 1, yak: 1, sled: 1, carcass: 1 };   // 在身後的

// 車、雪橇、獵物、零件：16×16，朝右（往左走時翻過來）
const RF_PROPC = new Map();
function rfPropImg(k) {
  if (RF_PROPC.has(k)) return RF_PROPC.get(k);
  const [c, g] = mkc(16, 16), W = ['#4a3020', '#7a5232', '#a07448'];
  if (k === 'cart' || k === 'parts') {   // 獨輪車：兩根把手在左、一個輪子在右；上面是碗盞（或飛車的輪子、木骨）
    R(g, OUT, 0, 9, 7, 3); R(g, W[2], 0, 10, 7, 1);
    R(g, OUT, 4, 7, 10, 5); R(g, W[1], 5, 8, 8, 3); R(g, W[2], 5, 8, 8, 1);
    R(g, OUT, 9, 10, 6, 6); R(g, '#3a2a1a', 10, 11, 4, 4); R(g, W[2], 11, 12, 2, 2);
    if (k === 'cart') for (const [x, y, cl] of [[5, 4, '#c8c0b0'], [8, 3, '#a8b8c8'], [11, 4, '#c8c0b0'], [7, 6, '#d8d0c0']]) { R(g, OUT, x - 1, y - 1, 4, 4); R(g, cl, x, y, 2, 2); R(g, '#f4f0e6', x, y, 1, 1); }
    else { R(g, OUT, 5, 1, 7, 7); R(g, '#8a8e9a', 6, 2, 5, 5); R(g, '#3a3a44', 8, 4, 1, 1); R(g, '#d9b45a', 7, 3, 3, 1); R(g, OUT, 10, 2, 5, 2); R(g, W[2], 11, 2, 3, 1); R(g, OUT, 3, 5, 3, 2); R(g, '#b8bcc8', 4, 5, 1, 1); }
  } else if (k === 'sled') {   // 雪橇：兩條滑木、一捆貨、拉繩往右
    R(g, OUT, 0, 13, 15, 2); R(g, '#a07448', 1, 13, 13, 1); R(g, OUT, 14, 11, 2, 3);
    R(g, OUT, 1, 9, 13, 4); R(g, W[1], 2, 10, 11, 2);
    R(g, OUT, 2, 4, 11, 6); R(g, '#8a7a5a', 3, 5, 9, 4); R(g, '#a8987a', 3, 5, 9, 1); R(g, '#5a3a22', 5, 4, 1, 6); R(g, '#5a3a22', 10, 4, 1, 6);
    R(g, '#5a3a22', 13, 10, 3, 1);
  } else if (k === 'carcass') {   // 拖著的鹿：側躺、四腳朝右、一對角
    R(g, OUT, 1, 9, 12, 6); R(g, '#8a5a3a', 2, 10, 10, 4); R(g, '#a87448', 2, 10, 10, 1); R(g, '#e8dcc8', 4, 13, 6, 1);
    R(g, OUT, 0, 8, 4, 4); R(g, '#8a5a3a', 1, 9, 2, 2); R(g, '#c8b898', 0, 5, 1, 3); R(g, '#c8b898', 2, 5, 1, 3); R(g, '#c8b898', 1, 6, 1, 1);
    for (const x of [5, 9]) { R(g, OUT, x, 14, 1, 2); R(g, OUT, x + 1, 14, 1, 2); }
    R(g, '#5a3a22', 12, 10, 4, 1);   // 繩子拉到人手上
  }
  RF_PROPC.set(k, c); return c;
}
// 在 (px, py)（畫面像素，那一格的左上）畫一樣東西；fl 往左；mv 正在走（牲口的腳交替）
function rfPropDraw(k, px, py, fl, mv, now, sd) {
  R(vg, 'rgba(20,16,30,.24)', px + 2, py + 13, 12, 2);
  const beast = k === 'donkey' || k === 'camel' || k === 'yak';
  const img = beast ? charSprite({ spr: 'rf_' + k, fur: RF_FUR[k] }) : rfPropImg(k);
  const bob = mv && beast && ((now / 140 + sd) | 0) % 2 ? -1 : 0;
  vg.save(); if (fl) { vg.translate(px + 16, py + bob); vg.scale(-1, 1); } else vg.translate(px, py + bob);
  vg.drawImage(img, 0, k === 'camel' ? -4 : 0); vg.restore();
}
// 狐面：白底、紅眉、兩隻耳朵，蓋在眼睛那一列
function rfMask(look, sx, dy, fl) {
  const H = CH_HEADS[look.head], ey = H ? H.f.findIndex(r => r.includes('e')) - (H.top || 0) : 6, x = sx + (fl ? 4 : 5), y = dy + ey - 1;
  R(vg, OUT, x - 1, y - 1, 8, 5); R(vg, '#f4f0e6', x, y, 6, 3); R(vg, '#c2402e', x + 1, y + 1, 1, 1); R(vg, '#c2402e', x + 4, y + 1, 1, 1); R(vg, '#c2402e', x + 2, y + 2, 2, 1);
  R(vg, OUT, x - 1, y - 3, 2, 2); R(vg, OUT, x + 5, y - 3, 2, 2); R(vg, '#f4f0e6', x, y - 2, 1, 1); R(vg, '#f4f0e6', x + 5, y - 2, 1, 1);
}
{ const D0 = drawEnt; drawEnt = function (e, p, now) {
  const K0 = e.rf && !e.dead && !e.down && typeof RF_KINDS !== 'undefined' && RF_KINDS[e.def];
  if (!K0) return D0(e, p, now);
  const dir = e.rf.dir || [e.fx < 0 ? -1 : 1, 0], mv = ANIM.has(e.id), sd = e._seed || 0;
  const prop = K0.prop, back = prop && RF_BACK[prop], ox = back ? -dir[0] : dir[0], oy = back ? -dir[1] : dir[1];
  const sx = Math.round(p[0] * 16 - camx), sy = Math.round(p[1] * 16 - camy), fl = dir[0] < 0 || (dir[0] === 0 && e.fx < 0);
  const at = (f) => [Math.round(sx + ox * (oy ? 14 : 12) + f[0]), Math.round(sy + oy * 14 + f[1])];
  const props = !prop ? [] : prop === 'sheep' ? [[-dir[1] * 7 - 1, dir[0] * 4 + 2], [dir[1] * 7 + 2, -dir[0] * 4 - 2]] : [[0, 0]];
  const draw = () => props.forEach((f, i) => {
    const [x, y] = at(f);
    if (prop === 'sheep') { const b = mv && ((now / 150 + i + sd) | 0) % 2 ? -1 : 0; R(vg, 'rgba(20,16,30,.22)', x + 3, y + 13, 10, 2); vg.save(); if (fl) { vg.translate(x + 16, y + b); vg.scale(-1, 1); } else vg.translate(x, y + b); vg.drawImage(charSprite({ spr: 's3sheep', fur: '#d8cbb0' }), 0, 0); vg.restore(); }
    else rfPropDraw(prop, x, y, fl, mv, now, sd);
  });
  if (oy < 0 || (oy === 0 && back)) draw();   // 在他身後（上方、或拖在後面）：先畫，人蓋在上面
  // 一步一拜：站著的時候每兩秒多彎下去一次（整個人往下沉兩格像素）
  const bow = K0.bow && !mv && e.st === 'n' && (now + sd * 97) % 2400 < 700;
  D0(e, bow ? [p[0], p[1], (p[2] || 0) - 2] : p, now);
  if (!(oy < 0 || (oy === 0 && back))) draw();
  if (K0.mask && !e.up) rfMask(eLook(e), sx + (caSide(e) ? (e.fx < 0 ? -2 : 2) : 0), sy - 3 - Math.round(p[2] || 0), e.fx < 0);
}; }
