'use strict';
/* V2-GA 黑水盟的畫：鹽驢棚（矮棚、鹽袋堆、桿秤、草料槽、拴驢樁）、東門外盯稅卡的土堆、馱鹽的驢（人物，照 drawEnt 畫）、
 * 水封包（封條完整／斷了）、封貨、打點的封包、洗好的貨、水票的小圖示。畫法照 art.js（俯視、16×16、左上受光、外框 OUT、不畫屋頂）。
 * 色調：灰褐的驢、發白的鹽袋、青黑的水紋封條。物件編號 440–459（V2-GA）。規則在 evil_hs.js。 */
Object.assign(O, { HS_SHED: 440, HS_SACKS: 441, HS_SCALE: 442, HS_TROUGH: 443, HS_POST: 444, HS_PEEK: 445, HS_DONKEY: 446 });
(function () {
  const d = (id, n, b, t) => { ODEF[id] = { n, b: !!b, s: false, l: 0, t: t || '' }; };
  d(O.HS_SHED, '矮棚', 1, '幾根木樁撐著，背後一道編得密密的葦牆擋風。棚下堆著鹽袋，地上鋪著乾草，樁上掛一盞油燈。'); ODEF[O.HS_SHED].l = 3;
  d(O.HS_SACKS, '鹽袋', 1, '一袋袋粗鹽，袋口用麻繩紮緊，袋上用墨畫了一道水紋。');
  d(O.HS_SCALE, '桿秤', 1, '三根木頭支著一桿大秤，秤盤裡還留著一層鹽粒。');
  d(O.HS_TROUGH, '草料槽', 1, '挖空的木頭當槽，裡面是切碎的乾草和豆渣。');
  d(O.HS_POST, '拴驢樁', 1, '木樁上繞著幾圈韁繩，樁腳被驢蹄踩得稀爛。');
  d(O.HS_PEEK, '土堆', 0, '一堆夯土塌下來的土，長滿了枯草。蹲在後面，看得見東門外的稅卡。');
  d(O.HS_DONKEY, '鹽驢', 1);
})();
// 物品格的小圖（8×8）：水封包（青黑的水紋封條；斷了的封條翹起來、露出裡面的紙）、封貨、打點的封包、洗好的貨、水票
ICONS.hs_seal = [['.oooooo.', 'obbbbbbo', 'obbbbbbo', 'okkwkkko', 'okwkwkko', 'obbbbbbo', 'obbbbbbo', '.oooooo.'], { b: '#b08a5a', k: '#24343c', w: '#7ab0b8' }];
ICONS.hs_seal_x = [['.oooo.k.', 'obbbbkko', 'obbbbbbo', 'okk.pppo', 'okw.pppo', 'obbbbbbo', 'obbbbbbo', '.oooooo.'], { b: '#b08a5a', k: '#24343c', w: '#7ab0b8', p: '#efe6cf' }];
ICONS.hs_goods = [['..oooo..', '.owwwwo.', 'owwwwwwo', 'owkkkkwo', 'owwkwwwo', 'owwwwwwo', 'owwwwwwo', '.oooooo.'], { w: '#d8d2c4', k: '#24343c' }];
ICONS.hs_letter = [['........', 'oooooooo', 'owwwwwwo', 'okwwwwko', 'owkwwkwo', 'owwkkwwo', 'owwwwwwo', 'oooooooo'], { w: '#e8dcc0', k: '#24343c' }];
ICONS.hs_bundle = [['...o....', '..oro...', '.obbbbo.', 'obbrbbbo', 'obbrbbbo', 'obbbbbbo', '.obbbbo.', '..oooo..'], { b: '#6a7a8a', r: '#c8a060' }];
ICONS.hs_ticket = [['oooooo..', 'owwwwwo.', 'owkkkwo.', 'owwwwwo.', 'owkwkwo.', 'owwwwwoo', 'owrrwwo.', 'oooooo..'], { w: '#e8dcc0', k: '#3a3028', r: '#a8322a' }];
ICONS.hs_mark = [['........', '.oooooo.', 'okkkkkko', 'okwkkwko', 'owkwwkwo', 'okkkkkko', '.oooooo.', '........'], { k: '#24343c', w: '#7ab0b8' }];

function buildHsSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(20,16,30,.2)', x + 1, y, w - 2, 1); R(g, 'rgba(20,16,30,.26)', x, y + 1, w, 1); };
  const wood = ['#3e2a1a', '#5a3c24', '#7a5434', '#9a6e44'], salt = ['#8a8478', '#b8b2a4', '#d8d2c4', '#f0ece4'], ink = '#24343c', reed = ['#6a5a34', '#8a7646', '#a89258'];
  const sack = (g, x, y, w, h) => { R(g, OUT, x, y, w, h); R(g, salt[1], x + 1, y + 1, w - 2, h - 2); R(g, salt[2], x + 1, y + 1, w - 3, h - 3); R(g, salt[3], x + 1, y + 1, 2, 1); R(g, salt[0], x + 1, y + h - 2, w - 2, 1); R(g, ink, x + (w >> 1) - 1, y + (h >> 1), 3, 1); R(g, '#6a5a3a', x + (w >> 1), y, 1, 2); };
  // 矮棚（寬兩格）：四根樁、背後一道葦牆，棚下鋪乾草、靠牆疊著鹽袋。不畫棚頂
  defObj(O.HS_SHED, 32, 26, 1, 4, Object.assign((g, v, f) => {
    shadow(g, 1, 24, 30);
    R(g, '#8a7444', 1, 11, 30, 13); for (let i = 0; i < 26; i++) R(g, i % 3 ? '#a68c54' : '#6e5a34', 2 + ((i * 7) % 28), 12 + ((i * 5) % 11), 2, 1);   // 乾草
    R(g, OUT, 1, 3, 30, 10); R(g, reed[1], 2, 4, 28, 8); for (let x = 3; x < 30; x += 2) R(g, x % 4 ? reed[0] : reed[2], x, 4, 1, 8); R(g, reed[2], 2, 4, 28, 1);   // 葦牆
    sack(g, 4, 8, 8, 7); sack(g, 11, 9, 8, 6); sack(g, 7, 4, 8, 6);
    for (const [x, y, h] of [[1, 1, 23], [29, 1, 23], [15, 2, 11]]) { R(g, OUT, x - 1, y, 3, h); R(g, wood[2], x, y + 1, 1, h - 2); }
    R(g, OUT, 0, 0, 32, 2); R(g, wood[1], 1, 0, 30, 1);   // 橫樑
    R(g, OUT, 22, 15, 6, 5); R(g, '#4a3a2a', 23, 16, 4, 3); R(g, '#6a5a44', 23, 16, 4, 1);   // 一只鹽斗
    R(g, OUT, 26, 3, 5, 7); R(g, '#c8782a', 27, 4, 3, 5); R(g, ['#ffd27a', '#fff0b4', '#ffd27a', '#f6a23c'][f], 28, 5 + (f === 1 ? 0 : 1), 1, 2);   // 樁上的油燈
  }, { ms: 340 }));
  // 鹽袋堆：0 三袋、1 兩袋
  defObj(O.HS_SACKS, 16, 18, 2, 1, (g, v) => { shadow(g, 1, 16, 14); sack(g, 1, 9, 8, 7); sack(g, 7, 9, 8, 7); if (!v) sack(g, 4, 3, 8, 7); });
  // 桿秤：三腳木架吊一桿秤，秤盤裡一堆鹽，秤砣墜在另一頭
  defObj(O.HS_SCALE, 16, 24, 1, 2, (g, v, f) => {
    shadow(g, 2, 22, 12);
    for (const [x0, x1] of [[2, 7], [13, 8]]) for (let i = 0; i < 20; i++) { const x = Math.round(x0 + (x1 - x0) * i / 20); R(g, OUT, x - 1, 22 - i, 3, 1); R(g, wood[2], x, 22 - i, 1, 1); }
    R(g, OUT, 2, 3 + f, 13, 3); R(g, wood[3], 3, 4 + f, 11, 1);   // 秤桿
    R(g, OUT, 3, 6 + f, 1, 6); R(g, OUT, 1, 12 + f, 6, 3); R(g, '#6a6a72', 2, 12 + f, 4, 1); R(g, salt[3], 2, 11 + f, 4, 1);   // 秤盤
    R(g, OUT, 13, 6 - f, 1, 3); R(g, OUT, 12, 9 - f, 3, 3); R(g, '#3a3a42', 13, 10 - f, 1, 1);   // 秤砣
  });
  // 草料槽（寬兩格）：挖空的木頭，裡面乾草與豆渣
  defObj(O.HS_TROUGH, 32, 14, 1, 1, (g) => {
    shadow(g, 1, 12, 30);
    R(g, OUT, 1, 3, 30, 9); R(g, wood[1], 2, 4, 28, 7); R(g, wood[3], 2, 4, 28, 1);
    R(g, '#a68c54', 4, 5, 24, 4); for (let x = 5; x < 27; x += 3) R(g, x % 2 ? '#c8a86a' : '#7a6438', x, 5 + (x % 3), 2, 1); R(g, '#d8c8a0', 12, 6, 3, 1);
    for (const x of [3, 26]) { R(g, OUT, x, 10, 3, 3); R(g, wood[0], x + 1, 11, 1, 1); }
  });
  // 拴驢樁：木樁繞著韁繩
  defObj(O.HS_POST, 16, 20, 1, 1, (g) => {
    shadow(g, 4, 18, 8); R(g, OUT, 6, 4, 4, 15); R(g, wood[2], 7, 5, 2, 13); R(g, wood[3], 7, 5, 1, 13);
    R(g, '#c8b080', 6, 8, 4, 1); R(g, '#c8b080', 6, 10, 4, 1); R(g, '#a89060', 9, 11, 4, 1); R(g, '#a89060', 12, 12, 1, 4);
  });
  // 盯稅卡的土堆：塌下來的土長滿枯草，中間壓出一個能蹲的窩
  defObj(O.HS_PEEK, 16, 16, 1, 1, (g) => {
    R(g, OUT, 1, 4, 14, 11); R(g, '#7a6040', 2, 5, 12, 9); R(g, '#9a7a50', 2, 5, 11, 2); R(g, '#5a4430', 5, 9, 6, 3);
    for (const [x, y] of [[2, 3], [4, 2], [11, 3], [13, 5], [3, 12], [12, 12]]) { R(g, '#b0a060', x, y, 1, 3); R(g, '#8a7a40', x + 1, y + 1, 1, 2); }
  });
  // 馱鹽的驢（人物用）：v0 空身、v1 兩邊掛鹽袋；兩格步伐。朝左畫，朝右時翻過來
  defObj(O.HS_DONKEY, 20, 18, 2, 2, (g, v, f) => {
    R(g, 'rgba(20,16,30,.25)', 3, 16, 14, 2);
    const c = ['#4e4844', '#6e6660', '#8e867e'];
    for (const [x, d] of [[5, f], [14, -f]]) { R(g, OUT, x, 11, 3, 6 + d); R(g, c[0], x + 1, 12, 1, 4 + d); }   // 腿
    R(g, OUT, 4, 6, 14, 7); R(g, c[1], 5, 7, 12, 5); R(g, c[2], 5, 7, 12, 1); R(g, '#d8d2c4', 6, 11, 10, 1);   // 身子、白肚
    R(g, OUT, 16, 7, 3, 4); R(g, c[0], 17, 8, 1, 4);   // 尾巴
    R(g, OUT, 0, 3, 6, 6); R(g, c[1], 1, 4, 4, 4); R(g, '#d8d2c4', 0, 7, 3, 2); R(g, OUT, 0, 7, 1, 1);   // 頭、白鼻
    R(g, OUT, 2, 0, 2, 4); R(g, c[2], 2, 0, 1, 3); R(g, OUT, 4, 0, 2, 4); R(g, c[1], 4, 1, 1, 2);   // 長耳朵
    R(g, '#e8e4dc', 2, 5, 1, 1);
    if (v) { sack(g, 6, 3, 6, 6); sack(g, 11, 4, 6, 6); R(g, '#6a5a3a', 6, 6, 11, 1); }
  });
  if (SEASON === 3) for (const id of [O.HS_SHED, O.HS_SACKS, O.HS_TROUGH, O.HS_POST]) for (const fs of OBJSPR[id].v) for (const c of fs) snowCap(c, id);
  for (const id of [O.HS_SHED, O.HS_TROUGH]) OBJSPR[id].ox = 0;   // 寬兩格的：從左邊那格畫起（右邊那格放 O.WIDE）
}
{ const br0 = buildRoadSprites; buildRoadSprites = function () { br0(); buildHsSprites(); }; }
for (const [id, c] of [[O.HS_SHED, '#8a7444'], [O.HS_SACKS, '#d8d2c4'], [O.HS_SCALE, '#7a5434'], [O.HS_TROUGH, '#5a3c24'], [O.HS_POST, '#7a5434'], [O.HS_PEEK, '#7a6040']]) ODEF[id].mini = c;
// 驢是人物：照 drawEnt 畫在牠的位置（掛不掛鹽袋看 e.hsLoad），朝走的方向
{ const de0 = drawEnt; drawEnt = function (e, p, now) {
  if (e.def !== 'hs_dk') return de0(e, p, now);
  const s = OBJSPR[O.HS_DONKEY]; if (!s) return;
  const mv = ANIM.get(e.id), im = s.v[e.hsLoad ? 1 : 0][mv && mv.type === 'move' ? 1 : 0], sx = Math.round(p[0] * 16 - camx), sy = Math.round(p[1] * 16 - camy);
  vg.save(); if (e.fx > 0) { vg.translate(sx + 16, 0); vg.scale(-1, 1); vg.drawImage(im, -2, sy - 2); } else vg.drawImage(im, sx - 2, sy - 2); vg.restore();
  if (typeof actMarks === 'function') actMarks(e, sx, sy - 2, now);
}; }
