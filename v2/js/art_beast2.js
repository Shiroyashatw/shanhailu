'use strict';
/* V2-5B 獸的身形與動作：野外的獸、家畜、路上的牲口重畫（16×16、側身朝右），每種站 2 格、走 4 格、跑 2 格、睡、戒備各一格。
 * 只是畫面：不改 S、P，不用 rnd()，不動 FOE_SPR 的資料（elem.js 靠它分獸與人）。沒登記在 CB 的照舊。
 * 畫法：一隻獸拆成尾、身、頭、四條腿（cbQuad 照姿勢表擺），一塊一塊貼到格子上，最後描一圈外框。
 *   字母：0 最暗 1 暗 2 中 3 亮 4 高光（由毛色推，cbRamp）；a 自動明暗（這一塊的上緣與左上亮、下緣暗）；其餘查各自的 pal。
 * 接法：drawEnt 最裡面包一層（所以這支緊跟在 render.js 後面），charSprite 最外面包一層（art_beast_fix.js 最後，圖鑑、屍體、頭像都走那裡）。
 * 加一種：CB['鍵'] = {…}，鍵是 look.spr，或「zz:代號」這種欄位加代號（cbKey）。 */

// 暗到亮五階：暗階往紫藍靠、亮階往黃靠
const CB_RAMP = new Map();
function cbRamp(hex) {
  let r = CB_RAMP.get(hex); if (r) return r;
  const c = rgb(hex), m = (f, t, a) => '#' + c.map((v, i) => clamp(Math.round(v * f * (1 - a) + t[i] * a), 0, 255).toString(16).padStart(2, '0')).join('');
  CB_RAMP.set(hex, r = [m(.52, [44, 36, 78], .3), m(.76, [62, 50, 96], .16), hex, m(1.14, [255, 232, 170], .16), m(1.24, [255, 242, 204], .36)]); return r;
}

/* ---------- 格子：貼一塊、畫一條腿、描外框 ---------- */
const cbSet = (G, x, y, ch) => { if (ch && ch !== '.' && x >= 0 && y >= 0 && x < G.w && y < G.h) G.c[y * G.w + x] = ch; };
function cbPut(G, rows, x0, y0) {
  const on = (x, y) => rows[y] !== undefined && rows[y][x] !== undefined && rows[y][x] !== '.';
  rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) {
    let ch = r[x]; if (ch === '.') continue;
    if (ch === 'a') ch = !on(x, y - 1) ? '3' : !on(x, y + 1) ? '1' : !on(x - 1, y) && y < rows.length / 2 ? '3' : '2';
    cbSet(G, x0 + x, y0 + y, ch);
  } });
}
// 一條腿：從 (x, y) 往下 n 格，腳尖偏 dx、抬起 up 格；ch 顏色、ft 蹄爪的顏色、t 粗
function cbLeg(G, x, y, n, dx, up, ch, ft, t) {
  const m = n - up;
  for (let i = 0; i < m; i++) { const xx = x + Math.round(dx * (i + .6) / n); for (let k = 0; k < t; k++) cbSet(G, xx + k, y + i, i === m - 1 ? ft : k && ch !== '0' ? '1' : ch); }
}
function cbPaint(G, pal, out) {
  const [c, g] = mkc(G.w, G.h), at = (x, y) => (x >= 0 && y >= 0 && x < G.w && y < G.h ? G.c[y * G.w + x] : '');
  for (let y = 0; y < G.h; y++) for (let x = 0; x < G.w; x++) {
    const ch = at(x, y), col = ch ? pal[ch] || '#f0f' : at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1) ? out : '';
    if (col) { g.fillStyle = col; g.fillRect(x, y, 1, 1); }
  }
  return c;
}
const cbNew = (w, h) => ({ w, h, c: new Array(w * h).fill('') });

/* ---------- 四足獸的姿勢表：腿 [近後, 遠後, 近前, 遠前] 各 [腳尖偏幾格, 抬幾格]；by 身子上下、hx hy 頭、t 第幾種尾巴 ---------- */
const CB_POSE = {
  s0: { l: [[0, 0], [0, 0], [0, 0], [0, 0]], by: 0, hx: 0, hy: 0, t: 0 },
  s1: { l: [[0, 0], [0, 0], [0, 0], [0, 0]], by: 0, hx: 0, hy: 0, t: 1 },
  w0: { l: [[-1, 0], [1, 0], [1, 0], [-1, 0]], by: 0, hx: 0, hy: 0, t: 0 },
  w1: { l: [[0, 1], [0, 0], [0, 0], [0, 1]], by: 0, hx: 0, hy: 0, t: 0 },
  w2: { l: [[1, 0], [-1, 0], [-1, 0], [1, 0]], by: 0, hx: 0, hy: 0, t: 1 },
  w3: { l: [[0, 0], [0, 1], [0, 1], [0, 0]], by: 0, hx: 0, hy: 0, t: 1 },
  r0: { l: [[-3, 1], [-4, 1], [3, 1], [4, 1]], by: 0, hx: 0, hy: 0, t: 2 },
  r1: { l: [[2, 0], [1, 1], [-2, 1], [-1, 0]], by: 0, hx: 0, hy: 0, t: 2 },
  a0: { l: [[0, 0], [1, 0], [1, 0], [2, 0]], by: 0, hx: -1, hy: -1, t: 3 }
};
/* 一隻四足獸 D：body [列, x, y]、head [列, x, y]、tail [[列, x, y]…]（平時、擺、跑、豎）、leg { y, n, x: [近後, 遠後, 近前, 遠前], t, ft }、
 * six 多出的腿的 x（從從）、back(G, pose, dy) 畫在身子後面的（翅膀、尾巴火）、over(G, pose, dx, dy) 蓋在上面的（紋、角）、graze 低頭時頭放哪 */
function cbQuad(G, D, pose) {
  const q = CB_POSE[pose] || CB_POSE.s0, L = D.leg, by = q.by, T = D.tail || [], tl = T[q.t] || T[q.t === 3 ? 1 : 0], [B, bx, byy] = D.body, [H, hx, hy] = D.head, t = L.t || 1, ft = L.ft || '1';
  if (pose === 'z0' && D.z) return D.z(G, D);
  if (pose === 'z0') {   // 趴著睡：身子落到地上、頭擱在前腳上、尾巴收到身邊
    const yb = D.floor - B.length + 1, hh = D.floor - H.length + 1;
    if (D.zt) cbPut(G, ...D.zt); 
    cbPut(G, B, bx, yb); if (D.over) D.over(G, 'z0', 0, yb - byy);
    for (const x of [L.x[0], L.x[2]]) for (let i = 0; i < 3; i++) cbSet(G, x + i, D.floor, i === 2 ? ft : '1');
    cbPut(G, H.map(r => r.replace(/[eE]/g, D.shut || '0')), hx + (D.zx || 0), hh); return;
  }
  const g1 = pose[0] === 'g', fy = (i) => (i > 1 && L.fy || L.y) + by, fn = (i) => L.y + L.n - fy(i) + by;
  L.x.forEach((x, i) => { if (i % 2) cbLeg(G, x, fy(i), fn(i), q.l[i][0], q.l[i][1], '0', '0', 1); });
  if (D.six) for (const [i, x] of D.six.entries()) cbLeg(G, x, L.y + by, L.n, q.l[i ? 0 : 1][0], q.l[i ? 0 : 1][1], i ? '2' : '0', i ? ft : '0', t);
  if (D.back) D.back(G, pose, by);
  if (tl) cbPut(G, tl[0], tl[1], tl[2] + by);
  cbPut(G, B, bx, byy + by);
  L.x.forEach((x, i) => { if (i % 2 === 0) cbLeg(G, x, fy(i), fn(i), q.l[i][0], q.l[i][1], '2', ft, t); });
  if (pose === 'a0') for (let x = bx + 2; x < hx + 1; x += 2) cbSet(G, x, byy - 1 + (B[0][x - bx] === '.' ? 1 : 0), D.hack || '1');   // 背毛豎起來
  if (D.over) D.over(G, pose, 0, by);
  if (g1 && D.graze) cbPut(G, D.graze[0], D.graze[1], D.graze[2] + (pose === 'g1' ? 1 : 0));
  else cbPut(G, H, hx + q.hx, hy + by + q.hy + (pose === 's1' ? D.nod || 0 : 0));
  if (D.top) D.top(G, pose, q.hx, by + q.hy);
}

/* ---------- 種類 ---------- */
const CB = {};
const CB_EYE = '#1a1420';
const cbOver = (list) => (G, pose, dx, dy) => { for (const [x, y, ch] of list) if (G.c[(y + dy) * G.w + x]) cbSet(G, x + dx, y + dy, ch); };   // 身上的紋：只畫在有身子的格子上

/* ----- 犬：狼、雪狼、狗、惡犬、禍斗、從從 ----- */
const CB_WOLFH = ['..2.1..', '..3231.', '.a3222.', 'aa2e22.', 'aa2wwwk', '.aaww..'];
const CB_WOLFB = ['..aaaaa.', 'aaaaaaaaa', 'aaaaaaaaa', 'aa11.aaww'];
CB.wolf = { own: 1, fur: '#8e8c9a', pal: { e: '#ffd84a', w: '#d8d6de' }, floor: 14, body: [CB_WOLFB, 3, 6], head: [CB_WOLFH, 8, 2],
  tail: [[['33..', '.321', '.121'], 0, 6], [['3...', '332.', '.121'], 0, 6], [['3322', '.211'], 0, 6], [['3..', '32.', '322', '.22'], 1, 3]],
  leg: { y: 10, n: 5, x: [3, 5, 9, 11] }, zt: [['33222', '.2211'], 1, 12] };
CB.dhwolf = Object.assign({}, CB.wolf, { fur: '#c2ccd6', pal: { e: '#4ab8e8', w: '#f6fafc' }, hack: '3' });
CB.dog = { fur: '#c9955a', pal: { w: '#f4e6cc' }, floor: 14, body: [['aaaaaaa.', 'aaaaaaaa', 'aaaaaaaa', 'a1111aww'], 3, 7],
  head: [['.aaaa..', '.a333a.', '01aea2.', '01awwwk', '.1awr..'], 8, 3],
  tail: [[['.33', '3..', '22.'], 1, 5], [['33.', '.3.', '.22'], 1, 5], [['33..', '.222'], 0, 7], [['2..', '22.', '.22'], 1, 5]],
  leg: { y: 11, n: 4, x: [3, 5, 8, 10], ft: 'w' }, zt: [['3322', '.221'], 1, 12] };
CB.dog.pal.r = '#d86a6a';
CB['zz:nsb_dog'] = { own: 1, fur: '#6a3e2c', pal: { e: '#ff5a3a', w: '#e8d8c4' }, floor: 14, body: [['.aaaaaa.', 'aaaaaaaaa', 'aaaaaaaaa', 'aa111aaaa'], 3, 6],
  head: [['.2.1...', '.3331..', 'aa3222.', 'aa2e222', 'aa2222k', '.a1w1w.', '..11...'], 8, 2],
  tail: [[['33', '.2', '.2'], 2, 5], [['.3', '32', '.2'], 2, 5], [['332'], 1, 6], [['3.', '32', '.2'], 2, 4]], leg: { y: 10, n: 5, x: [3, 5, 9, 11], ft: '0' }, zt: [['332', '.21'], 1, 12] };
CB['nsa:huodou'] = { own: 1, fur: '#3e363e', out: '#120c10', pal: { e: '#ffd040', f: '#ff5a1a', F: '#ffd860', k: '#120c10' }, floor: 14, body: [CB_WOLFB.slice(0, 3).concat('aafFfaafa'), 3, 6],
  head: [['..2.1..', '..3231.', '.a3222.', 'aa2e22.', 'aa22fFf', '.a1fF..'], 8, 2],
  tail: [[['F..', 'fF.', '.f2', '.22'], 1, 4], [['.F.', '.Ff', 'f2.', '.22'], 1, 4], [['Ff..', '.f22'], 0, 6]], leg: { y: 10, n: 5, x: [3, 5, 9, 11], ft: 'f' }, zt: [['Ff22', '.f21'], 1, 12] };
CB['ds:cong'] = { own: 1, fur: '#cbb48c', pal: { w: '#f4ead0', k: '#3a2a22' }, floor: 14, body: [['aaaaaaaa.', 'aaaaaaaaa', 'aaaaaaaaa', 'a1111aaww'], 3, 7],
  head: [['..2.1..', '.a3231.', 'aa3222.', 'aa2e22.', 'aa2wwwk', '..aw...'], 8, 3],
  tail: [[['3..', '33.', '.32'], 1, 5], [['.3.', '33.', '.32'], 1, 5], [['332'], 1, 7]], leg: { y: 11, n: 4, x: [3, 4, 11, 12], ft: '1' }, six: [8, 7], zt: [['3322', '.221'], 1, 12] };

/* ----- 狐：九尾狐（幼）、朱獳、獙獙、墮狐、狐影 ----- */
const CB_FOXH = ['..0..0.', '..32.3.', '.a3332.', 'aa2e22.', 'a2wwwwk', '.aww...'];
const CB_FOXB = ['.aaaaaa', 'aaaaaaaa', 'aa1aaaww'];
const CB_FOXT = [[['..33', '.332', '3322', 'w22.', 'ww..'], 0, 7], [['.33.', '3322', 'w322', 'ww2.'], 0, 7], [['.3322', 'ww222'], 0, 8], [['ww..', 'w33.', '.332', '..32'], 0, 5]];
const cbFox = (o) => Object.assign({ own: 1, floor: 14, body: [CB_FOXB, 4, 8], head: [CB_FOXH, 8, 3], tail: CB_FOXT, leg: { y: 11, n: 4, x: [4, 6, 9, 11], ft: '0' }, zt: [['.3322', 'ww221'], 1, 12] }, o);
CB['ds:zhu'] = cbFox({ fur: '#d0702c', pal: { s: '#3a7a9a', S: '#8ad0e8' }, over(G, pose, dx, dy) {   // 魚的鰭：背上三片、身側一片
  const y = 7 + dy; for (const [x, h] of [[5, 2], [7, 3], [9, 2]]) for (let i = 0; i < h; i++) cbSet(G, x - (i > 1 ? 1 : 0), y - i, i === h - 1 ? 'S' : 's'); cbSet(G, 7, 9 + dy, 's'); cbSet(G, 8, 9 + dy, 'S'); } });
CB['fsg:bi'] = cbFox({ fur: '#d88a3a', pal: { W: '#c4bcc8', w: '#f8f2e8' }, over(G, pose, dx, dy) {   // 一對翅：站著收在背上、動起來張開
  const up = { w0: 1, w1: 2, w2: 1, w3: 0, r0: 2, r1: 1, a0: 2 }[pose] || 0;
  cbPut(G, [['wwWW.', '.wwwW', '..WWW'], ['ww...', 'wwW..', '.wwwW', '..WWW'], ['w.....', 'wwW...', 'wwwW..', '.wwwW.', '..WWWW']][up], up ? 4 : 5, 8 - (up ? up + 3 : 1) + dy + (up ? 1 : 0)); } });
CB['nsa:corfox'] = cbFox({ fur: '#5c4a6c', pal: { e: '#ff4a3a', w: '#8a7a94', r: '#d8323a' }, over: cbOver([[6, 9, 'r'], [7, 8, 'r'], [9, 10, 'r'], [5, 10, 'r']]) });
CB['nsa:foxsh'] = cbFox({ fur: '#b4c2ea', out: '#3a4068', pal: { 0: '#5a68a0', e: '#4af0ff', w: '#f4f8ff', k: '#3a4068' } });
CB['qk:fox'] = cbFox({ fur: '#e4dcd4', pal: { 0: '#a88a94', e: '#c83a2a', w: '#fffaf2', p: '#e8a89a' }, tail: null, zt: null, back(G, pose, dy) {   // 幾條尾巴攤成一把扇
  const f = pose === 's1' || pose === 'w2' || pose === 'w3' ? 1 : 0, r = pose[0] === 'r';
  if (r) return cbPut(G, ['p3....', '.333..', 'p33333', '.22333', 'p3322.'], 0, 5 + dy);
  cbPut(G, f ? ['..p..p.', 'p.3..3.', '3.33.33', '.33323.', 'p.33322', '333332.', '..2222.'] : ['.p..p..', '.3..33.', 'p33.33.', '.332333', '3.33322', '.33332.', 'p32222.'], 0, 3 + dy); } });
CB['qk:fox'].over = (G, pose) => { if (pose === 'z0') cbPut(G, ['.333.', 'p3332', '333322'], 0, 10); };

/* ----- 小的：火鼠、偷蛋的雪貂、盲鼬、火蜥 ----- */
CB['yzu:rat'] = { own: 1, fur: '#c8442c', pal: { p: '#f0a0a8', f: '#ff8a2a', F: '#ffe070', w: '#f0c0a0' }, floor: 14, body: [['..aaaa..', '.aaaaaaa', 'aaaaaaaa', 'aa1111ww'], 4, 8],
  head: [['.pp..', 'app3.', 'aa3e3.', 'aa222p', '.aww..'], 9, 7],
  tail: [[['F...', 'fF..', '.f..', '..2.', '..22'], 1, 6], [['.F..', 'Ff..', '.f..', '..2.', '..22'], 1, 6], [['Ff...', '.f222'], 0, 9]], leg: { y: 12, n: 3, x: [5, 6, 10, 11], ft: 'p' }, zt: [['Ff22'], 1, 14] };
const cbWeasel = (o) => Object.assign({ own: 1, floor: 14, body: [['..aaaa...', '.aaaaaaaa', 'aaaaaaaaaa', 'aaa111awww'], 2, 9], head: [['.2.1.', 'a3332.', 'aa2e2k', '.aww..'], 9, 6],
  tail: [[['3..', '33.', '.32', '.12'], 0, 8], [['.3.', '33.', '.32', '.12'], 0, 8], [['333', '.12'], 0, 10], [['33.', '333', '.32', '.12'], 0, 7]], leg: { y: 13, n: 2, x: [3, 4, 9, 10], ft: '1' }, zt: [['3322', '.221'], 0, 13] }, o);
CB['zz:klx_marten'] = cbWeasel({ fur: '#dcd8d4', pal: { w: '#fffdf8' } });
CB['bsx:weasel'] = cbWeasel({ fur: '#cfc6b4', pal: { e: '#8a7c74', w: '#f6f0e2', k: '#d88a90' }, shut: '1' });
CB['nsa:lizard'] = { own: 1, fur: '#d8582a', pal: { e: '#ffe860', y: '#ffd850', f: '#ff8a2a' }, floor: 14, body: [['.y.y.y.y.', 'aaaaaaaaa', 'aaaaaaaaa', '.1yy1yy1.'], 3, 8], head: [['.aaaa.', 'aa3e3a', 'aaa222', '.1yy1.'], 9, 7],
  tail: [[['y...', 'f...', '32..', '.322'], 0, 7], [['.y..', 'f...', '32..', '.322'], 0, 7], [['yf..', '.3222'], 0, 9]], leg: { y: 11, n: 3, x: [4, 6, 9, 11], ft: 'y' }, zt: null };
CB['nsa:lizard'].floor = 13;

/* ----- 豬：山豬、赤鬃異豬 ----- */
CB.boar = { fur: '#6e5444', pal: { p: '#d89a94', P: '#a86a6c', w: '#fff6e0' }, floor: 14, body: [['..1010101..', '.aaaaaaaaaa', 'aaaaaaaaaaa', 'aaaaaaaaaaa', 'aaaaaaaaaaa', '.a11111aaaa'], 1, 5],
  head: [['1.2...', '33a3..', 'aa2e3.', 'aaa22p', '.a2w2P', '..1w1.'], 9, 6],
  tail: [[['1', '1'], 0, 8], [['1'], 0, 7], [['1'], 0, 7]], leg: { y: 11, n: 4, x: [2, 4, 8, 10], t: 2, ft: '0' }, hack: '0' };
CB.redboar = { fur: '#54403c', pal: { r: '#d8402e', R: '#ff7a4a', q: '#9a2430', p: '#d89a94', P: '#a86a6c', w: '#fff6e0', e: '#ffb03a' }, floor: 14,
  body: [['...RrRrRr..', '.rrrrrrrrr.', 'aqqrqrqrrqa', 'aaaaqaqaqaa', 'aaaaaaaaaaa', 'aaaaaaaaaaa', 'aaaaaaaaaaa', '.a11111aaaa'], 1, 3],
  head: [['1.2r..', '33aar.', 'aa2e3.', 'aaa22p', 'aa2w2P', '.a1ww.', '..1.w.'], 9, 5],
  tail: [[['1', '1', 'r'], 0, 7], [['1', 'r'], 0, 7], [['r'], 0, 6]], leg: { y: 11, n: 4, x: [2, 4, 8, 10], t: 2, ft: '0' }, hack: 'R' };

/* ----- 貓科：花貓、雪豹、狕 ----- */
CB.cat = { fur: '#8a6a4a', pal: { p: '#f0a0a8', e: '#2a3a1a', w: '#f0e4d0' }, floor: 14, body: [['.aaaaaa.', 'aaaaaaaa', 'aaaaaaaa', '.a11.www'], 3, 8], head: [['3...2.', '3p.p2.', 'aaaaa.', 'aeaea.', '.wpww.'], 9, 4],
  tail: [[['.3', '3.', '3.', '32', '.2'], 2, 4], [['3.', '3.', '.3', '32', '.2'], 2, 4], [['33..', '.222'], 0, 8], [['33', '33', '32', '32', '.2'], 2, 4]], leg: { y: 12, n: 3, x: [3, 5, 9, 10], ft: 'w' },
  over: cbOver([[5, 8, '1'], [5, 9, '1'], [7, 8, '1'], [7, 9, '1'], [9, 9, '1']]), zt: [['3332', '.2221'], 1, 13] };
const CB_ROSE = [[4, 8, 's'], [6, 7, 's'], [6, 9, 's'], [8, 8, 's'], [10, 8, 's'], [9, 6, 's']];
const cbCat = (o) => Object.assign({ own: 1, floor: 14, body: [['..aaaaaa', 'aaaaaaaaa', 'aaaaaaaaa', 'aa111aaww'], 3, 7], head: [['.2.1..', '.3331.', 'a33322', 'aa2e2p', '.awww.'], 9, 3],
  tail: [[['33..', '3...', '32..', '.322'], 0, 5], [['3...', '33..', '.32.', '..22'], 0, 5], [['332..', '..222'], 0, 7], [['3...', '33..', '332.', '.322'], 0, 4]],
  leg: { y: 11, n: 4, x: [3, 5, 9, 11], ft: '3' }, over: cbOver(CB_ROSE), zt: [['33322', '.2211'], 0, 13] }, o);
CB['sw3:bao'] = cbCat({ fur: '#c8ced8', pal: { s: '#565a6c', e: '#4ac0a0', p: '#d89098', w: '#f8fafc' } });
CB['zz:hyn_yao'] = cbCat({ fur: '#d89c3c', pal: { s: '#4a2e1c', e: '#1a1420', p: '#3a2420', w: '#f8ecc8', E: '#f8ecc8' }, head: [['.2.1..', '.wsw1.', 'wswsww', 'awseww', '.awwwp'], 9, 3] });

/* ----- 蹄：土螻、峳峳、牛、羊 ----- */
CB['zz:kl_tulou'] = { own: 1, fur: '#a4988a', pal: { h: '#f0e6c8', H: '#b8a888', e: '#ff4a2a', K: '#8a2a22', k: '#3a2c2a' }, floor: 14, body: [['.aaaaaaaa', 'aaaaaaaaa', 'aaaaaaaaa', 'a11111aaa'], 2, 7],
  head: [['aa3a..', 'aa3e2.', '.aa22k', '..aKK.', '..w...'], 9, 4], tail: [[['.3', '2.'], 1, 6], [['3.', '.2'], 1, 6], [['32'], 0, 7]],
  leg: { y: 11, n: 4, x: [2, 4, 8, 10], ft: 'k' }, top(G, pose, dx, dy) { for (const [x, y, c] of [[9, 3, 'h'], [8, 2, 'h'], [7, 2, 'H'], [6, 3, 'H'], [10, 3, 'h'], [10, 2, 'h'], [9, 1, 'H'], [12, 3, 'h'], [12, 2, 'h'], [13, 1, 'h'], [13, 4, 'h'], [14, 3, 'h'], [14, 2, 'H']]) if (pose !== 'z0') cbSet(G, x + dx, y + dy, c); } };
CB['zz:zd_you'] = { own: 1, fur: '#94704c', pal: { h: '#f0e6c8', H: '#b8a888', e: '#ffe070', k: '#3a2a26', m: '#4a3428' }, floor: 14, body: [['aaaaaaaaa', 'aaaaaaaaa', 'aaaaaaaaa', '.a1111aa.'], 2, 6],
  head: [['m3aa..', 'ma2e2.', 'aaa222', 'aaa.kk', 'aa....'], 9, 3], tail: [[['2.', '2.', '2.', 'mm'], 0, 7], [['.2', '2.', '2.', 'mm'], 0, 7], [['m22'], 0, 6]],
  leg: { y: 10, n: 5, x: [2, 4, 8, 10], ft: 'k' }, top(G, pose, dx, dy) { if (pose !== 'z0') for (const [x, y, c] of [[9, 2, 'H'], [8, 1, 'H'], [10, 2, 'h'], [10, 1, 'h'], [12, 2, 'h'], [12, 1, 'h'], [13, 2, 'h'], [14, 1, 'H']]) cbSet(G, x + dx, y + dy, c); } };
CB.s3cow = { fur: '#a8743a', pal: { h: '#f0e6c8', p: '#e0a49c', k: '#2e2430', w: '#f4ecdc', W: '#cbbfb4' }, floor: 14, body: [['aaaaaaaaaa', 'aawwaaaaaa', 'awwwaawwaa', 'aawWaaWwaa', '.a11W111a.'], 1, 6],
  head: [['h...h.', '1aaa1.', '.a3aa.', '.aea2.', '.aappp', '..Wpp.'], 9, 4], tail: [[['2', '1', '1', 'k'], 0, 7], [['2', '1', 'k'], 0, 7], [['2', 'k'], 0, 6]],
  leg: { y: 11, n: 4, x: [2, 4, 7, 9], ft: 'k' }, graze: [['h..h.', '1aaa1', 'aaaa.', '.aea.', '.appp'], 10, 9] };
CB.s3sheep = { fur: '#3a3430', pal: { u: '#fffaf0', v: '#ece2d2', V: '#c6b8b4', x: '#a094a0', e: '#ffe9a0' }, floor: 14, body: [['..uuuuu..', '.uuvuuvuu', 'uuvuuvuuv', 'uvuuvuvvV', 'vVvvVvvVV', '.xVVxVVx.'], 1, 6],
  head: [['uuu..', 'u33a.', '1aea2', '.aa22', '..11.'], 9, 5], tail: [[['v'], 0, 8], [['v'], 0, 9], [['v'], 0, 7]], leg: { y: 12, n: 3, x: [3, 4, 7, 8], ft: '0' }, graze: [['uu...', 'u33a.', '1aea.', '.aa22'], 9, 10] };
CB.rf_donkey = { fur: '#8a8478', pal: { w: '#e8e2d8', k: '#2e2830', m: '#3e3638' }, floor: 14, body: [['aaaaaaaa.', 'aaaaaaaaa', 'aaaaaaaaa', '.a1111aa.'], 2, 7],
  head: [['.3.1..', '.3.1..', 'm33a..', 'ma3e2.', 'aaa2ww', 'aa..wk', 'aa....'], 9, 2], tail: [[['2.', '2.', 'm.'], 1, 8], [['2', 'm'], 1, 8], [['m2'], 0, 7]], leg: { y: 11, n: 4, x: [3, 4, 8, 10], ft: 'k' }, over: cbOver([[9, 7, 'm'], [9, 8, 'm']]) };
CB.rf_camel = { fur: '#c8a46a', pal: { k: '#3a2c2a', w: '#f0dcb0' }, floor: 14, body: [['...33......', '..3322..33.', '.a3322aa322', 'aaaaaaaaaaa', 'aaaaaaaaaaa', '.a111111aa.'], 1, 4],
  head: [['..3a..', '.a3ea.', '.aa22k', '.aa.1.', 'aa....', 'aa....', 'a.....'], 9, 1], tail: [[['2', '2', 'k'], 0, 7], [['2', 'k'], 0, 7]], leg: { y: 9, n: 6, x: [2, 4, 8, 10], ft: '1' } };
CB.rf_yak = { fur: '#3e342c', pal: { h: '#f0e6c8', H: '#b8a888', w: '#8a7e74', k: '#1a1418', e: '#f0d8a0' }, floor: 14, body: [['....aaaa..', '..aaaaaaaa', 'aaaaaaaaaaa', 'aaaaaaaaaaa', 'aaaaaaaaaaa', '21212121211', '1.1.1.1.1.1'], 1, 5],
  head: [['h...h.', 'h333h.', '.a3aa.', '.a2e2.', '.a2www', '..1wk.'], 9, 5], tail: [[['3', '2', '2', '1'], 0, 7], [['3', '2', '1'], 0, 7]], leg: { y: 11, n: 4, x: [3, 5, 8, 10], ft: '0' } };
CB['fsg:qiu'] = { own: 1, fur: '#b09470', pal: { Y: '#ffd850', y: '#e8a830', Q: '#a86c20', s: '#7a9058', S: '#50643e', p: '#e0a49c' }, floor: 14, body: [['..aaaa..', '.aaaaaaa', 'aaaaaaaa', 'aaaaaaaa', 'aaaaaaaa', '.a1111aa'], 3, 6],
  head: [['3.2...', '3p2...', '.332..', '.a3Y3.', 'aaYeyy', '.aa.Q.'], 9, 2], tail: [[['s...', 'Ss..', '.Ss.', '..ss'], 0, 8], [['.s..', '.S..', '.ss.', '..ss'], 0, 8], [['ss..', '.SSs'], 0, 9]],
  leg: { y: 12, n: 3, x: [4, 5, 9, 10], ft: '3' }, z(G, D) {   // 裝死：四腳朝天
    cbPut(G, ['.3..3...', '.2..2.3.', '.aaaaaaa.', 'aaaaaaaaa', 'aaaaaaaaa', '.a1111aa.'], 3, 9); cbPut(G, ['aaaa', 'a00a', 'aayy', '322.'], 11, 11); cbPut(G, ['ss.', '.Ss'], 1, 13); } };
CB['qk:ape'] = { own: 1, fur: '#dcd6cc', pal: { s: '#d8a08c', S: '#a87068', w: '#fffaf2' }, floor: 14, body: [['...aaaaa', '..aaaaaaa', '.aaaaaaaa', 'aaaaaaaaa', 'aaaaaaaa.', 'aa111aa..'], 2, 5],
  head: [['.aaa..', 'aa33a.', 'aassss', 'aseses', 'aassss', '.aSSs.', '..aa..'], 8, 2], tail: null, leg: { y: 11, n: 4, x: [3, 5, 9, 11], fy: 8, ft: 'S', t: 2 } };

/* ----- 不是四條腿的：各自把每一格畫好 ----- */
const cbF = (pose) => ({ s0: 0, s1: 1, w0: 0, w1: 1, w2: 2, w3: 3, r0: 0, r1: 2, z0: 4, a0: 5 }[pose] || 0);   // 走 0–3；4 睡、5 戒備
// 蛇：站著盤著身子抬頭，走是蠕動
const cbSnake = (o) => Object.assign({ own: 1, floor: 14, draw(G, D, pose) {
  const f = cbF(pose), mv = pose[0] === 'w' || pose[0] === 'r';
  if (pose === 'z0') return cbPut(G, ['..aaaaa...', '.a1b1b1a..', 'a1aaaaa1a.', 'a2b1b1a2ee', '.11aaaaaa2'], 3, 10);   // 盤成一團
  if (mv) {   // 蠕動：身子左右彎，一格一格往後傳
    const Y = [0, 1, 1, 0, -1, -1];
    for (let x = 1; x < 11; x++) { const y = 12 + Y[(x + [0, 2, 3, 5][f]) % 6], tp = x < 3; cbSet(G, x, y, x % 3 ? '3' : 'b'); if (!tp) cbSet(G, x, y + 1, x % 3 ? '1' : '2'); }
    cbPut(G, ['aaa.', 'aaea', '.aa2'], 10, 10); if (f % 2) { cbSet(G, 14, 11, 't'); cbSet(G, 15, 10, 't'); } return;
  }
  const up = pose === 'a0' ? 1 : 0;   // 站著：下半身盤著、頭抬起來；戒備時脖子撐開
  cbPut(G, ['..aaaaaa..', 'a1b11b11a.', 'aa22b22aa2', '.11111111.'], 2, 11);
  cbPut(G, [up ? '2b3a' : '.23.', up ? '2b3a' : '.b3.', '.22.', '.b3.', '.22.'], 7, 6);
  cbPut(G, ['.aaa.', 'aaaea', 'aa222'], 8, 3 + (pose === 's1' ? 1 : 0)); if (pose !== 's1') { cbSet(G, 13, 6, 't'); cbSet(G, 14, 6 + up, 't'); }
} }, o);
CB['zz:zn_snake'] = cbSnake({ fur: '#cc4430', pal: { b: '#f0b840', e: '#1a1420', t: '#ff8a7a' } });
CB['zz:nsb_snake'] = cbSnake({ fur: '#3a8a98', pal: { b: '#e0f0e8', e: '#ffe070', t: '#ff8a7a' } });
// 蝙蝠：翅膀四格（上、平、下、平），身子跟著上下；不飛的時候倒掛著
CB['nsa:bat'] = { own: 1, fur: '#8a8298', pal: { e: '#ff5a3a', w: '#e8dce4', p: '#d8a0b0' }, floor: 14, fly: 1, draw(G, D, pose) {
  if (pose === 'z0') return cbPut(G, ['.1.1.', '.2.2.', 'a313a', 'a212a', 'a212a', 'a333a', '.aaa.', '.3.3.'], 5, 4);
  const f = { s0: 0, s1: 2, a0: 0 }[pose] !== undefined ? { s0: 0, s1: 2, a0: 0 }[pose] : cbF(pose);
  const W = [['3.....', '33....', '233...', '1233..', '.12233', '..1.12'], ['......', '..333.', '333322', '122112', '1.1..1'], ['......', '......', '...333', '.33322', '33211.', '21.1..', '1.....']][[0, 1, 2, 1][f]], y = 3 + [1, 0, -1, 0][f];
  cbPut(G, W, 1, y); cbPut(G, W.map(r => [...r].reverse().join('').replace(/3/g, '2')), 9, y);
  cbPut(G, ['2...2', '33333', '3e3e3', '.2w2.', '.a2a.', '..1..'], 5, y + 1);
} };
// 灌灌：像斑鳩的鳥。站著、一跳一跳走、受驚張翅
CB['qk:guan'] = { own: 1, fur: '#7488b0', pal: { w: '#eef2f6', W: '#c4cedc', y: '#e8a040', e: CB_EYE, p: '#e0a0a8' }, floor: 14, draw(G, D, pose) {
  const f = cbF(pose), hop = pose === 'w1' || pose === 'w3' || pose[0] === 'r' ? 2 : 0, y = -hop;
  if (pose === 'z0') return cbPut(G, ['....aaaa..', '..aaa1112.', '.a332211w.', 'a23322wwy.', '1111WWWW..', '...y..y...'], 3, 9);
  const open = pose === 'a0' || pose[0] === 'r';
  for (const [x, d] of [[7, 0], [9, 0]]) { cbSet(G, x, 12 + y, 'y'); cbSet(G, x, 13 + y, 'y'); if (!hop) { cbSet(G, x, 14, 'y'); cbSet(G, x + 1, 14, 'y'); } else cbSet(G, x - 1, 14 + y, 'y'); }
  cbPut(G, ['11......', '.111aaaa', '..aaaaaaa', '..aaaaaww', '...aaaWWw', '....WWWW'], 2, 6 + y);
  if (open) cbPut(G, pose === 'r1' ? ['.....', '3333.', '.2222', '..111'] : ['33...', '333..', '2233.', '12233', '.1222'], 3, (pose === 'r1' ? 7 : 3) + y); else cbPut(G, ['aaaa', '1212', '.111'], 4, 8 + y);
  const hx = pose === 'w0' || pose === 'w2' ? 1 : 0, hy = pose === 's1' ? 1 : 0;
  cbPut(G, ['.aaa.', 'aaeay', 'a33wyy'.slice(0, 5), 'pwww.'], 8 + hx, 2 + y + hy);
} };
// 母雞：走路頭一伸一縮，啄地（p0、p1）
CB.hen = { own: 1, fur: '#efe6d6', pal: { r: '#e04434', y: '#eda63a', e: CB_EYE, 0: '#8a7a80', 1: '#c6b8ac', w: '#fffaf0' }, floor: 14, draw(G, D, pose) {
  const f = cbF(pose), peck = pose[0] === 'p';
  if (pose === 'z0') { cbPut(G, ['..aaaaa..', '3aaaaaaaa', '3a22112aa', '.a221122.', '..111111.'], 3, 10); return cbPut(G, ['.rr.', 'aaa.', 'a0ay', 'aar.'], 9, 7); }
  const L = pose[0] === 'w' || pose[0] === 'r' ? [[-1, 1], [0, 0], [1, -1], [0, 0]][f] : [0, 0];
  [[6, L[0]], [9, L[1]]].forEach(([x, d], i) => { const up = (f === 1 && i === 0) || (f === 3 && i === 1) ? 1 : 0; cbSet(G, x, 12, 'y'); cbSet(G, x + d, 13, 'y'); if (!up) { cbSet(G, x + d, 14, 'y'); cbSet(G, x + d + 1, 14, 'y'); } });
  cbPut(G, ['3......', '33......', '3aa..aaa', 'aaaaaaaaa', 'aaaaaaaaa', '.a11111a', '..1111..'], 2, 5 + (peck ? 1 : 0));
  cbPut(G, pose === 'a0' || pose === 'r0' ? ['33..', '333.', '.222'] : ['333.', '2122', '.11.'], 4, pose === 'a0' || pose === 'r0' ? 6 : 8);
  if (peck) cbPut(G, ['.aa.', 'aaar', 'aear', '.aay', '..y.'], 10, 9 + (pose === 'p1' ? 1 : 0));
  else cbPut(G, ['.rr.', '.aar', 'aaea', 'aaayy', 'aarr.', 'aa...'], 8 + (f === 0 && pose !== 's0' || f === 2 ? 1 : 0), 2 + (pose === 's1' ? 1 : 0));
} };
// 瘴蟾：站著喉嚨一鼓一鼓，走是蹲、躍、落
CB['zz:toad'] = { own: 1, fur: '#74803c', pal: { y: '#e0d05c', Y: '#f6ee98', p: '#d8d09c', P: '#a89c70', e: '#e8502e', E: '#ffd890' }, floor: 14, draw(G, D, pose) {
  const jump = pose === 'w1' || pose === 'r0' ? 2 : pose === 'w2' || pose === 'r1' ? 1 : 0, sq = pose === 'w0' || pose === 'z0' ? 1 : 0, y = -jump * 2 + sq, puff = pose === 's1' || pose === 'a0';
  if (jump) { cbPut(G, jump === 2 ? ['..22', '.21.', '21..', '1...'] : ['.222', '21..', '11..'], 0, 11 + y + 1); cbPut(G, jump === 2 ? ['2.', '.2', '.1'] : ['22', '.21'], 12, 12 + y); }
  cbPut(G, ['......aaa..', '....aaaaaa.', '..aayyaaaaa', '.aayYYyaaaaa', 'aaaayyaayaaa', 'aay2222aaaaa', 'aaaa2aa2aaa.', '.11111111a..'].slice(sq), 2, 6 + y + sq);
  cbPut(G, pose === 'z0' ? ['.33.', '3003', '.222'] : ['.eE.', '3ee3', '.222'], 9, 5 + y); cbPut(G, puff ? ['.ppp', 'pppp', 'pppP', '.PP.'] : ['.pp', 'ppP', 'PP.'], puff ? 11 : 11, puff ? 9 : 10 + y);
  if (!jump) { cbPut(G, ['.332', '3221', '2111', '.1.1'], 1, 11); cbPut(G, ['32', '21', '1.1'], 10, 12); }
} };
// 沼蛭：一伸一縮
CB.leech = { fur: '#4a452e', pal: { y: '#c8b048', r: '#d84a3a', R: '#8a2a2a' }, floor: 14, draw(G, D, pose) {
  const s = { s0: 0, s1: 1, w0: 0, w1: 1, w2: 2, w3: 1, r0: 0, r1: 2, z0: 3, a0: 1 }[pose] || 0;
  if (s === 3) return cbPut(G, ['...aaaaa..', '.aayyaayya', 'aaaaaaaaaaa', 'a1111111aa'], 2, 11);
  if (s === 0) { cbPut(G, ['....aaaaa....', '.aaayyayyaaa.', 'aaaaaaaaaaaaa', '.11111111111.'], 1, 11); return cbPut(G, ['.rr', 'aRr', 'aar', 'aa.'], 11, 9); }
  if (s === 1) { cbPut(G, ['...aaaa...', '..ayyaaaa.', '.aaaayyaaa', 'aaaaaaaaaa', '1111..1111'], 2, 10); return cbPut(G, ['.rrr', 'aRRr', 'aarr', 'aaa.', 'aa..'], 10, 6); }
  cbPut(G, ['...aaaa..', '..ayyyaa.', '.aaaaayaa', '.aa11aaaa', 'aa1..1aaa', '111...111'], 3, 9); cbPut(G, ['.rr', 'aRr', 'aar'], 11, 10);
} };
// 毒蟲：大蜈蚣，節是一明一暗，兩排腳像波浪
CB.bug = { fur: '#6a4a7c', pal: { y: '#f0c040', r: '#e8583a', R: '#a83a2e', e: '#ffe070' }, floor: 14, draw(G, D, pose) {
  const f = cbF(pose), mv = pose[0] === 'w' || pose[0] === 'r', up = pose === 'a0' ? 3 : 0;
  if (pose === 'z0') return cbPut(G, ['..aaaaaa..', '.ay1ay1aa.', 'aa1aaaa1a.', 'a1y1ay1aar', '.1a1a1a1a.', '.r.r.r.r..'], 3, 9);
  for (let i = 0; i < 6; i++) { const x = 1 + i * 2, w = mv ? (i + f) % 3 - 1 : i % 2 ? 0 : pose === 's1' ? 1 : 0; cbSet(G, x, 12, 'r'); cbSet(G, x + w, 13, 'r'); cbSet(G, x + 1 - w, 12, 'R'); }
  for (let i = 0; i < 6; i++) { const x = 1 + i * 2, y = 9 + (mv ? [0, -1, 0, 1][(i + f) % 4] > 0 ? 0 : [0, -1, 0, 0][(i + f) % 4] : 0) - (i > 3 ? Math.round(up * (i - 3) / 2) : 0); cbPut(G, ['3y', '22', '11'], x, y); cbSet(G, x + 1, y + 1, '1'); }
  cbPut(G, ['r..r', '.rr.', 'aaa.', 'aaer', 'a1rr'], 11, 6 - up);
} };

const cbKey = (l) => l.spr || (l.zz ? 'zz:' + l.zz : l.qk ? 'qk:' + l.qk : l.ds ? 'ds:' + l.ds : l.yzu ? 'yzu:' + l.yzu : l.fsg ? 'fsg:' + l.fsg : l.sw3 ? 'sw3:' + l.sw3 : l.nsa ? 'nsa:' + l.nsa : l.bsx ? 'bsx:' + l.bsx : '');
const cbOf = (l) => (l ? CB[cbKey(l)] : undefined);
const CB_C = new Map();
function cbImg(look, pose) {
  const k0 = cbKey(look), D = CB[k0]; if (!D) return null;
  const fur = D.own ? D.fur : look.fur || D.fur, key = k0 + fur + pose; let c = CB_C.get(key); if (c) return c;
  const r = cbRamp(fur), G = cbNew(16, 16); (D.draw || cbQuad)(G, D, pose);
  c = cbPaint(G, Object.assign({ 0: r[0], 1: r[1], 2: r[2], 3: r[3], 4: r[4], e: CB_EYE, k: CB_EYE, w: '#f4efe4', W: '#cfc8c4' }, D.pal), D.out || OUT);
  CB_C.set(key, c); return c;
}

/* ---------- 這一刻是哪一格：只讀現成的欄位（st 睡 s、逃 f；野獸的 aw 盯上人；犰狳的 feign 裝死） ---------- */
const CB_GRAZE = { s3cowg1: ['s3cow', 'g0'], s3cowg2: ['s3cow', 'g1'], s3sheepg1: ['s3sheep', 'g0'], s3sheepg2: ['s3sheep', 'g1'] };   // 低頭吃草是 season3.js 換 spr 來的
const cbLook = (l) => (l && CB_GRAZE[l.spr] ? { spr: CB_GRAZE[l.spr][0], fur: l.fur } : l);
function cbPoseOf(e, look, D, now) {
  if (window.WKL_STILL) return 's0';
  const g = CB_GRAZE[look.spr]; if (g) return g[1];
  if (e.st === 's' || e.feign > S.t) return 'z0';
  const mv = ANIM.get(e.id), sd = e._seed || 0, hot = e.st === 'f' || (e.k === 'mon' && e.aw);
  if (mv && mv.type === 'bump') return 'r0';   // 撲上去
  if (mv && mv.type === 'move') { const f = ((now - mv.t0) / mv.dur < .5 ? 0 : 1) + (((e.x + e.y) & 1) << 1); return hot && !D.fly ? 'r' + (f & 1) : 'w' + f; }   // 走：兩格地一輪四步；逃、追是跑
  if (D.fly) return 'w' + (((now + sd * 7) / 110 | 0) % 4);
  if (hot) return (now + sd * 31) % 1700 < 1300 ? 'a0' : 's0';
  if (look.spr === 'hen') { const r = (now + sd * 29) % (3800 + (sd * 11 % 2400)); if (r < 1000) return 'p' + (((r / 160) | 0) % 2); }
  return (now + sd * 31) % (1500 + (sd * 13 % 900)) < 620 ? 's1' : 's0';
}
// 影子跟著站姿的寬度；飛的小而遠
const CB_SH = new Map();
function cbShadow(look, D) {
  if (D.fly) return [5, 6];
  const k = cbKey(look); let r = CB_SH.get(k); if (r) return r;
  const c = cbImg(look, 's0'), d = c.getContext('2d').getImageData(0, 8, 16, 8).data; let a = 16, b = 0;
  for (let i = 3; i < d.length; i += 4) if (d[i]) { const x = (i >> 2) % 16; a = Math.min(a, x); b = Math.max(b, x); }
  CB_SH.set(k, r = [a, b - a + 1]); return r;
}
{ const DE0 = drawEnt; drawEnt = function (e, p, now) {
  const look = e !== P && !e.down && (e.k === 'mon' || e.k === 'ani') ? eLook(e) : null, L = look && cbLook(look), D = L && cbOf(L);
  if (!D) return DE0(e, p, now);
  if (e._seed === undefined) e._seed = Math.random() * 1000;
  const sx = Math.round(p[0] * 16 - camx), sy = Math.round(p[1] * 16 - camy), dy = sy - 3 - Math.round(p[2]) - (D.fly ? 3 : 0);
  seeRing(e, sx, sy, now);
  const fl = FLASH.get(e.id), left = e.fx < 0, [x0, w] = cbShadow(L, D), xs = sx + (left ? 16 - x0 - w : x0);
  R(vg, 'rgba(20,16,30,.28)', xs, sy + 13, w, 1); R(vg, 'rgba(20,16,30,.28)', xs + 1, sy + 12, w - 2, 1); R(vg, 'rgba(20,16,30,.28)', xs + 1, sy + 14, w - 2, 1);
  if (fl) { if (fl < now) FLASH.delete(e.id); else if (((now / 55) | 0) % 2) return; }
  vg.save(); if (left) { vg.translate(sx + 16, dy); vg.scale(-1, 1); } else vg.translate(sx, dy);
  vg.drawImage(cbImg(L, cbPoseOf(e, look, D, now)), 0, 0); vg.restore();
  if (e.follow) R(vg, '#8fd07f', sx + 7, dy - 4, 2, 2);   // 以下頭上的記號照 render.js drawEnt
  else if (e.k !== 'mon' && e.st === 'h') { R(vg, '#ff5a4a', sx + 7, dy - 7, 2, 4); R(vg, '#ff5a4a', sx + 7, dy - 2, 2, 1); }
  else if (e.st === 'f') R(vg, '#f2b441', sx + 7, dy - 4, 2, 2);
  if (e.k === 'mon') { foeMarks(e, sx, dy, now); seeBang(e, sx, dy, now); return; }
  actMarks(e, sx, dy, now);
  if (e.hp < e.mhp && e.st !== 's') { R(vg, '#0d141a', sx + 2, sy + 17, 12, 2); R(vg, e.hp / e.mhp > .4 ? '#8fd07f' : '#ee6a5c', sx + 2, sy + 17, Math.max(1, Math.round(12 * e.hp / e.mhp)), 2); }
}; }
