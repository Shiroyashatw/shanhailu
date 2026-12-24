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
  const wood = ['#3e2a1a', '#5a3c24', '#7a5434', '#9a6e44'], salt = ['#8a8478', '#b8b2a4', '#d8d2c4', '#f0ece4'], ink = '#24343c';
  const sack = (g, x, y, w, h) => { R(g, OUT, x, y, w, h); R(g, salt[1], x + 1, y + 1, w - 2, h - 2); R(g, salt[2], x + 1, y + 1, w - 3, h - 3); R(g, salt[3], x + 1, y + 1, 2, 1); R(g, salt[0], x + 1, y + h - 2, w - 2, 1); R(g, ink, x + (w >> 1) - 1, y + (h >> 1), 3, 1); R(g, '#6a5a3a', x + (w >> 1), y, 1, 2); };
  // 矮棚（寬兩格）：四根樁、背後一道葦牆，棚下鋪乾草、靠牆疊著鹽袋。不畫棚頂
  defObj(O.HS_SHED, 32, 26, 1, 4, CCD.HS_SHED);
  // 鹽袋堆：0 三袋、1 兩袋
  defObj(O.HS_SACKS, 16, 18, 2, 1, DDD.HS_SACKS);
  // 桿秤：三腳木架吊一桿秤，秤盤裡一堆鹽，秤砣墜在另一頭
  defObj(O.HS_SCALE, 16, 24, 1, 4, DDD.HS_SCALE);
  // 草料槽（寬兩格）：挖空的木頭，裡面乾草與豆渣
  defObj(O.HS_TROUGH, 32, 14, 1, 1, DDD.HS_TROUGH);
  // 拴驢樁：木樁繞著韁繩
  defObj(O.HS_POST, 16, 20, 1, 1, XGD.HS_POST);
  // 盯稅卡的土堆：塌下來的土長滿枯草，中間壓出一個能蹲的窩
  defObj(O.HS_PEEK, 16, 16, 1, 1, XGD.HS_PEEK);
  // 馱鹽的驢（人物用）：v0 空身、v1 兩邊掛鹽袋；兩格步伐。朝左畫，朝右時翻過來
  defObj(O.HS_DONKEY, 20, 18, 2, 2, XGD.HS_DONKEY);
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
