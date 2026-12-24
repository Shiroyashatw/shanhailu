'use strict';
/* V2-9A 人物動作第二輪的畫：表情泡泡的小圖、坐姿（把 charSprite 的下半身換成腿）、手臂、吃喝的東西、暈圈圈、斗笠、頂風的衣角、
 * 各族小動作的那幾格（look.yq：1、2 是格數，3 是耳朵；包 art_race.js 的 xjrUnder／xjrMid／xjrTop／xjrOver）。
 * 都是畫一次留著；什麼時候演在 anim2.js。加一種泡泡：YA_ICON 加一條 [七列, 色盤]。 */

/* ---------- 泡泡：13×15 的圓角白底，底下一個小尖角，裡面 7×7 的圖 ---------- */
const YA_ICON = {
  note: [['..kkkk.', '..kaak.', '..k..k.', '..k..k.', '.ak.ak.', 'aaaaaa.', '.a..a..'], { k: '#a8482e', a: '#e8763a' }],
  bang: [['..rrr..', '..rRr..', '..rRr..', '..rRr..', '...r...', '.......', '..rrr..'], { r: '#d8382e', R: '#ff7a5a' }],
  ask: [['..bbb..', '.bb.bb.', '....bb.', '...bb..', '...b...', '.......', '...b...'], { b: '#3f6fb8' }],
  sweat: [['...w...', '..www..', '..wLw..', '.wLwww.', '.wLwww.', '.wwwwW.', '..WWW..'], { w: '#5ab0ec', L: '#dff4ff', W: '#3a82c4' }],
  zzz: [['pppp...', '..p....', '.p.....', 'pppp...', '...ppp.', '....p..', '...ppp.'], { p: '#6a62b8' }],
  heart: [['.rr.rr.', 'rLrrrrr', 'rLrrrrr', 'rrrrrrR', '.rrrrR.', '..rrR..', '...R...'], { r: '#f0607a', L: '#ffc4cc', R: '#c43a5a' }],
  angry: [['.r...r.', 'rr...rr', '.......', '.......', 'rr...rr', '.r...r.', '.r...r.'], { r: '#e0362c' }],
  hungry: [['.s..s..', '..s..s.', '.vvvvv.', 'bbbbbbb', 'bBbbbbb', '.bbbbb.', '..bbb..'], { s: '#c8a078', v: '#fff0c8', b: '#c8603a', B: '#f0a070' }],
  rain: [['...o...', '.urrru.', 'urUrUru', 'uUuUuUu', '...k...', '...k...', '..kk...'], { o: '#6a4428', u: '#c8462e', r: '#f08a4a', U: '#ffd08a', k: '#6a4428' }]
};
const YA_BUB = {};
function yaBub(k) {
  if (YA_BUB[k]) return YA_BUB[k];
  const [c, g] = mkc(13, 15), [rows, pal] = YA_ICON[k];
  R(g, OUT, 2, 0, 9, 13); R(g, OUT, 0, 2, 13, 9); R(g, OUT, 1, 1, 11, 11); R(g, OUT, 5, 13, 3, 1); R(g, OUT, 6, 14, 1, 1);
  R(g, '#fffaf0', 2, 1, 9, 11); R(g, '#fffaf0', 1, 2, 11, 9); R(g, '#e4d8c8', 2, 11, 9, 1); R(g, '#fffaf0', 6, 12, 1, 2);
  PX(g, rows, pal, 3, 3); return (YA_BUB[k] = c);
}

/* ---------- 手臂：袖子從肩膀拉到手，末端一個拳頭（座標：臉朝右的小人） ---------- */
function yaArm(look, x0, y0, x1, y1) {
  const t = caTone(xjrSleeve(look)), n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1), pt = [];
  for (let i = 0; i < n; i++) pt.push([Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n)]);
  for (const [x, y] of pt) R(vg, OUT, x - 1, y - 1, 4, 4);
  for (const [x, y] of pt) { R(vg, t[1], x, y, 2, 2); R(vg, t[0], x + 1, y + 1, 1, 1); }
  yaFist(look, x1, y1);
}
function yaFist(look, x, y) { R(vg, OUT, x - 1, y - 1, 4, 4); R(vg, xjrFist(look), x, y, 2, 2); }
// 端著、咬著的：杯、饅頭、碗（左上角 x, y）
const YA_FOOD = {
  cup: [['ooooo', 'owwwo', 'owbwo', '.ooo.'], { o: OUT, w: '#f6f0e0', b: '#8fb8d8' }],
  bun: [['.ooo.', 'oWWwo', 'owwso', '.ooo.'], { o: OUT, W: '#fffaf0', w: '#f4dfba', s: '#d8b484' }],
  bowl: [['oooooo', 'oWWWWo', 'obbbBo', '.oooo.'], { o: OUT, W: '#fff6e0', b: '#e07a4a', B: '#a84a2e' }]
};
function yaFood(k, x, y) { PX(vg, YA_FOOD[k][0], YA_FOOD[k][1], x, y); }

/* ---------- 坐姿：上半身照 charSprite，衣襬以下換成彎起來的腿；整張往下移由 anim2.js 的 by 做 ----------
 * kind：chair 坐在椅凳上（小腿垂著）、floor 盤腿。字母 l/L/D 腿的中亮暗（穿褲的用褲色、長衣用衣色），b 鞋 */
const YA_LAP = {
  chair0: ['..oLllDolllDo...', '..oLllDolllDo...', '..obbbo.obbbo...'], chair2: ['....oLlllllo....', '....oooollDo....', '........obbbo...'], chair1: ['...olllllllDo...', '...oDDDDDDDDo...', '....oooooooo....'],
  floor0: ['.oLllllllllllDo.', '.obblDooooDlbbo.', '..oooo....oooo..'], floor2: ['...oLllllllDo...', '...olllDDDbbo...', '....oooooooo....'], floor1: ['..olllllllllDo..', '..oDDDDDDDDDDo..', '...oooooooooo...'],
  kid0: ['....oLlooLlo....', '....obbo.obbo...'], kid2: ['.....oLlllo.....', '.....ooobbo.....'], kid1: ['....ollllllo....', '....oooooooo....']
};
const YA_SIT = new WeakMap();
function yaSitSpr(spr, look, d, kind) {
  let M = YA_SIT.get(spr); if (!M) YA_SIT.set(spr, M = {}); if (M[kind + d]) return M[kind + d];
  const kid = !!look.kid, cut = kid ? 13 : 11, [c, g] = mkc(16, 16), t = caTone(!spr.legs || kid ? look.cloth || '#888' : look.pants || '#4a4458');
  g.drawImage(spr, 0, 0, 16, cut, 0, 0, 16, cut);
  PX(g, YA_LAP[(kid ? 'kid' : kind) + d], { o: OUT, l: t[1], L: t[2], D: t[0], b: CH_FIX.b }, 0, cut);
  return (M[kind + d] = c);
}
// 沒有椅凳的茶攤、酒肆：坐在自己帶的小馬扎上（只是畫）
function yaStool(x, y) { R(vg, OUT, x, y, 14, 4); R(vg, WOOD[2], x + 1, y + 1, 12, 1); R(vg, WOOD[1], x + 1, y + 2, 12, 1); for (const q of [1, 10]) { R(vg, OUT, x + q, y + 4, 3, 2); R(vg, WOOD[1], x + q + 1, y + 4, 1, 1); } }
// 床上的人：頭（閉眼）枕在枕頭上，被子蓋到下巴、鼓起來一塊；u 呼吸 0／1。c 被色（暗中亮）
function yaBedDraw(spr, top, x, y, c, u) {
  if (top) vg.drawImage(top, x, y - 1 - top.h);
  vg.drawImage(spr, 0, 0, 16, 9, x, y - 1, 16, 9);
  const h = y + 9 - u;
  R(vg, OUT, x + 1, h, 14, 8 + u); R(vg, OUT, x + 2, h - 1, 12, 1);
  R(vg, c[1], x + 2, h + 1, 12, 6 + u); R(vg, c[2], x + 2, h, 12, 2); R(vg, '#fff6e4', x + 3, h, 10, 1); R(vg, c[0], x + 2, h + 5 + u, 12, 2); R(vg, c[2], x + 4, h + 3, 5, 1);
}
// 暈：三顆星繞著頭轉
function yaDizzy(cx, cy, now) {
  for (let i = 0; i < 3; i++) { const a = now / 300 + i * 2.09, x = Math.round(cx + Math.cos(a) * 7), y = Math.round(cy + Math.sin(a) * 2.4); R(vg, OUT, x - 1, y - 2, 3, 5); R(vg, OUT, x - 2, y - 1, 5, 3); R(vg, '#ffd84a', x - 1, y, 3, 1); R(vg, '#ffd84a', x, y - 1, 1, 3); R(vg, '#fffbe0', x, y, 1, 1); }
}
// 頂風：背風那一側的髮尾與衣角往外鼓一格（side −1 左、1 右）
const YA_WIND = new WeakMap();
function yaWindSpr(spr, side, far) {   // far：陣風大的那一格，下襬再飄出去一格
  const k = side * (far ? 2 : 1); let M = YA_WIND.get(spr); if (!M) YA_WIND.set(spr, M = {}); if (M[k]) return M[k];
  const [c, g] = mkc(20, 16), x = side < 0 ? 0 : 8;
  g.drawImage(spr, 2, 0);
  for (const [y, h, n] of [[5, 4, 1], [10, 4, 1], [11, 2, far ? 2 : 1]]) g.drawImage(spr, x, y, 8, h, x + 2 + side * n, y, 8, h);
  return (M[k] = c);
}
// 握著的兵器轉四分之一圈：以手（13, 11）為軸；回 32×32、軸在 (16, 16)
const YA_WPN = {};
function yaWpn(look) {
  const k = look.hand + (look.gc || '') + (look.race || '') + (look.skin || 0); if (YA_WPN[k]) return YA_WPN[k];
  const [a, h] = mkc(32, 32); h.translate(3, 5); CH_HAND[look.hand](h, xjrFist(look)); chAcc(h, CH_GC.hand[look.hand], look.gc);
  const [c, g] = mkc(32, 32); g.translate(16, 16); g.rotate(Math.PI / 2); g.drawImage(a, -16, -16); return (YA_WPN[k] = { up: a, fwd: c });
}

/* ---------- 各族的小動作：look.yq 的那幾格 ---------- */
const yaShift = (F0, pick) => function (c) { const m = c.look.yq && pick(c); if (!m) return F0.apply(this, arguments); c.g.save(); c.g.translate(m[0], m[1]); try { return F0.apply(this, arguments); } finally { c.g.restore(); } };
// 正面側面：尾巴上、往裡；翅膀抬起來
xjrUnder = yaShift(xjrUnder, ({ look, d }) => look.race === 'fox' ? [null, [0, -1], [1, 1]][look.yq] : look.race === 'yumin' ? [null, [0, -1], [d ? 0 : 0, -3]][look.yq] : null);
// 背面：尾巴左右擺；翅膀張開（借走路那一格）
{ const F0 = yaShift(xjrOver, ({ look }) => look.race === 'fox' ? [null, [2, 0], [-1, 0]][look.yq] : null); xjrOver = function (c, pack) { return F0.call(this, c.look.yq === 2 && c.look.race === 'yumin' ? Object.assign({}, c, { fr: 1 }) : c, pack); }; }
// 狐民：耳朵往下一壓
xjrTop = yaShift(xjrTop, ({ look }) => look.race === 'fox' && look.yq === 3 ? [0, 1] : null);
// 奇肱：機關臂抬起來；白民：袖口被風帶起一角
{ const F0 = yaShift(xjrMid, ({ look }) => look.race === 'qigong' && look.yq < 3 ? [0, -look.yq] : null); xjrMid = function (c) {
  F0.apply(this, arguments); const { g, look, d, kid } = c; if (look.race !== 'baimin' || !look.yq || kid) return;
  const t = caTone(look.cloth || '#888'), n = look.yq;
  for (const s of d === 2 ? [-1] : [-1, 1]) { const x = d === 2 ? 4 : s < 0 ? 3 : 12; for (let i = 0; i <= n; i++) { R(g, OUT, x + s * i - (s < 0 ? 1 : 0), 11 + (i >> 1), 2, 4); } for (let i = 0; i <= n; i++) { R(g, t[2], x + s * i, 12 + (i >> 1), 1, 1); R(g, t[1], x + s * i, 13 + (i >> 1), 1, 1); } }
}; }
