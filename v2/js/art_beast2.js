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
    if (G.mat && ch >= 'A' && ch <= 'C') { const s = (xx, yy) => rows[yy] !== undefined && rows[yy][xx] === ch; ch += !s(x, y - 1) ? '3' : !s(x, y + 1) ? '1' : !s(x - 1, y) && y < rows.length / 2 ? '3' : '2'; }   // 另外的材質（D.mat）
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
  const [c, g] = mkc(G.w, G.h), at = (x, y) => (x >= 0 && y >= 0 && x < G.w && y < G.h ? G.c[y * G.w + x] : ''), ed = (x, y) => { const c = at(x, y); return c && c[0] !== '*'; };
  for (let y = 0; y < G.h; y++) for (let x = 0; x < G.w; x++) {
    const ch = at(x, y), col = ch ? pal[ch[0] === '*' ? ch.slice(1) : ch] || '#f0f' : ed(x - 1, y) || ed(x + 1, y) || ed(x, y - 1) || ed(x, y + 1) ? out : '';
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
    cbPut(G, D.mat ? daShut(H, D) : H.map(r => r.replace(/[eE]/g, D.shut || '0')), hx + (D.zx || 0), hh); return;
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

/* ---------- V2-6A：剩下的獸、異獸、首領、人形與機關怪 ----------
 * 多一套材質字母：A、B、C 照 D.mat 各自一種底色自動明暗（跟同一種字母的鄰格比上下左），A0–A4 是那一種的五階（給畫腿、手用）。
 * 人形走 daMan、鳥走 daBird、一格好幾隻的走 daSwarm，四足的照舊走 cbQuad。
 * D.stiff 走起來一頓一頓（一腳抬高、身子往另一邊歪、放下、停）；D.hop 併腳跳；D.float 沒有腳、飄著；D.loop 不分站走一直換格（毫秒）；D.still 沒盯上人就一動也不動。
 * 「*」開頭的格子不描外框（火星、香頭、水泡）。 */

// 一隻人形 D：head、body [列, x, y]、leg { x: [左, 右], c 材質, ft 腳, w 粗 }、arm { c 材質, h 手, z 平舉往前 }，
// back 畫在後面的、top 蓋在頭上的、hold(G, x, y, pose) 右手拿的東西
const DA_STEP = { w0: [[-1, 0], [1, 0]], w1: [[0, 1], [0, 0]], w2: [[1, 0], [-1, 0]], w3: [[0, 0], [0, 1]], r0: [[-2, 1], [2, 0]], r1: [[1, 0], [-1, 1]], a0: [[-1, 0], [1, 0]] };
const DA_STIFF = { w0: [[0, 2], [0, 0]], w2: [[0, 0], [0, 2]], r0: [[0, 2], [1, 0]], r1: [[-1, 0], [0, 2]], a0: [[-1, 0], [1, 0]] };
const DA_REST = [[0, 0], [0, 0]];
function daMan(G, D, pose) {
  const z = pose === 'z0', st = D.stiff, pass = pose === 'w1' || pose === 'w3' || pose === 'r1', [B, bx, by] = D.body, [H, hx, hy] = D.head, L = D.leg, A = D.arm, bw = B[0].length;
  const l = D.hop || D.float ? DA_REST : (st ? DA_STIFF : DA_STEP)[pose] || DA_REST, lean = st ? { w0: 1, r0: 1, w2: -1, r1: -1 }[pose] || 0 : pose[0] === 'r' ? 1 : 0;
  const lift = D.hop && pass ? Math.min(2, hy) : 0, fl = D.float ? { s1: 1, w1: 1, w3: 1, r1: 1 }[pose] || 0 : 0, dy = z ? D.float ? 1 : 2 : lift ? -lift : D.float ? fl : !st && pass && hy > 0 ? -1 : 0, nod = pose === 's1' && !D.float ? 1 : 0;
  if (D.back) D.back(G, pose, lean, dy);
  let hand = null;
  const arm = (r) => {   // r：右邊那隻
    if (!A) return; const c = A.c || '', y = by + dy + (A.y || 0), raise = pose === 'a0' || (A.up && r);
    if (A.z) { const yy = y + (r ? 0 : 1) + (z ? 1 : nod) - (pose === 'a0' ? 1 : 0); for (let x = bx + bw - 3; x < 14; x++) { const hand = x > 11; cbSet(G, x + (r ? 1 : 0), yy, r ? hand ? '2' : c + '1' : hand ? A.h : c + '3'); if (!r) { cbSet(G, x, yy + 1, hand ? '1' : c + '1'); if (x < bx + bw) cbSet(G, x, yy + 2, c + '0'); } } return; }
    const x = r ? bx + bw - 1 : bx - 1, sw = st || D.hop ? 0 : { w0: r ? 0 : 1, w2: r ? 1 : 0, r0: r ? 0 : 1, r1: r ? 1 : 0 }[pose] || 0, o = r ? 1 : -1;
    if (raise) { for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) cbSet(G, x + k + (i > 1 ? o : 0), y + 1 - i, i === 3 ? A.h : c + (k ? '1' : '3')); if (r) hand = [x + 3, y - 2]; return; }
    for (let i = 0; i < 4 - sw; i++) for (let k = 0; k < 2; k++) cbSet(G, x + k, y + i, i === 3 - sw ? A.h : c + (k ? '1' : i ? '2' : '3'));
    if (r) hand = [x + 2, y + 3 - sw];
  };
  if (A && A.z) arm(1);
  if (L) L.x.forEach((x, i) => { const w = L.w || 2, c = L.c || ''; if (z) { for (let k = 0; k <= w; k++) cbSet(G, x + k + i, 14, L.ft || c + '1'); return; }
    for (let y = 11 + Math.min(dy, 0); y <= 14 - lift - l[i][1]; y++) for (let k = 0; k < w; k++) { const foot = y === 14 - lift - l[i][1]; cbSet(G, x + k + (y > 12 ? l[i][0] : 0), y, foot ? L.ft || c + '1' : c + (k ? '1' : '2')); } });
  cbPut(G, B, bx + (z ? 0 : 0), by + dy);
  if (A && !A.z) { arm(0); arm(1); }
  cbPut(G, z ? daShut(H, D) : H, hx + lean, hy + dy + nod);
  if (A && A.z) arm(0);
  if (D.top) D.top(G, pose, lean, dy + nod);
  if (D.hold && hand && !z) { cbSet(G, hand[0] - 1, hand[1], A.h); D.hold(G, ...hand, pose); }
}
// 閉眼：眼睛的格子（D.eye，預設 e、E 與黑眼珠 K）往上那幾列換成旁邊的皮毛，只留最底下一列當眼縫；單列的（嘴、牙縫）不動
function daShut(H, D) {
  const E = D.eye || 'eEK', is = (y, x) => H[y] !== undefined && E.includes(H[y][x] || ' ');
  return H.map((r, y) => [...r].map((ch, x) => {
    if (!is(y, x)) return ch; if (!is(y + 1, x)) return is(y - 1, x) || ch !== 'K' ? 'K' : ch;
    let i = x; while (i >= 0 && is(y, i)) i--; if (i < 0 || r[i] === '.') { i = x; while (i < r.length && is(y, i)) i++; } return r[i] || 'K';
  }).join(''));
}
const daM = (o) => Object.assign({ own: 1, floor: 14, draw: daMan }, o);

/* ----- 屍：窯屍、窯屍王、沼屍、灰屍、香灰人、屍傀、屍傀僕、門主的家人、淹死的水手 ----- */
CB.corpse = daM({ fur: '#a07a62', mat: { A: '#6a5a66', B: '#c8a878' }, pal: { f: '#ff8a2a', F: '#ffe070', K: '#3a2630', e: '#ffc040' }, stiff: 1,
  head: [['..aaaaaa..', '.aaaaafaa.', 'aaaaaaffaa', 'aaaaKKaKKa', 'aaaaKeaKea', 'aaaaKKaKKa', '.aaaa1K1a.', '..aaaaaa..'], 3, 1], body: [['AAAAAAA', 'BBBBBBB', 'AAAAfAA', 'A.AAFA.'], 4, 9],
  arm: { c: 'A', h: '3', z: 1 }, leg: { x: [5, 8], ft: '1' } });
CB.corpse_king = daM({ fur: '#94644e', mat: { A: '#5a4660', B: '#e0a83c' }, pal: { f: '#ff7a2a', F: '#ffe070', K: '#3a2230', e: '#ffd050', w: '#fff0d0' }, stiff: 1,
  head: [['aaaaaaaaaaa', 'aaaaaaafaaa', 'aaaKKKaKKKa', 'aaaKeKaKeKa', 'aaaaKKaKKaa', '.aa1wKwKwa.', '..aaaaaaa..'], 2, 3], body: [['BAAAAAAAB', 'AAAKKKKAA', 'AAKfFFfKA', '.AKFfFFK.'], 3, 9],
  arm: { h: '3', c: 'A' }, leg: { x: [4, 8], w: 3, ft: '1' }, top(G, pose, dx, dy) {   // 泥窯似的冠，冠上的火一高一低
    const f = pose === 's1' || pose === 'w1' || pose === 'w3' ? 1 : 0; cbPut(G, f ? ['....f.....', '.f..F..f..', 'BFfBFfBFfB', 'BBBBBBBBBB'] : ['..........', '..f..f.f..', 'BfFBFfBFfB', 'BBBBBBBBBB'], 3 + dx, dy); } });
CB.bogcorpse = daM({ fur: '#7c9468', mat: { A: '#5a6a52', B: '#4c8a3c' }, pal: { K: '#24382c', e: '#c8ff6a', p: '#f0a0c0', P: '#ffe0ec' }, stiff: 1,
  head: [['..BBBBBB..', '.BBBBBBBB.', 'BBaBBaaBBa', 'BaaaKKaKKa', '.BaaKeaKea', 'BaaaaaaaaB', '.aaaaKK1a.', '..aaaaaa..'], 3, 1], body: [['BAAABAA', 'AAAAAAA', 'ABAAAAA', 'A.AA.BA'], 4, 9],
  arm: { c: 'A', h: '3', z: 1 }, leg: { x: [5, 8], ft: '1' }, top(G, pose, dx, dy) { cbPut(G, ['.p.', 'pPp', '.p.'], 3 + dx, dy); if (pose === 's1') cbSet(G, 13, 14, 'B2'); else cbSet(G, 13, 12, 'B2'); } });
CB['yzu:ash'] = daM({ fur: '#c0b4ac', mat: { A: '#94888c' }, pal: { K: '#4a3c44', e: '#ff7a3a', f: '#ff9a4a' }, stiff: 1,
  head: [['...aaaaa..', '.aaaa1aaa.', 'aaaaaa1aaa', 'aa1aKKaKKa', 'aaaaKeaKea', 'aa1aaaaaaa', '.aaaaKKKa.', '..aaaaaa..'], 3, 1], body: [['AAAAAAA', 'AA1AAAA', 'AAAAfAA', '.AAAA.A'], 4, 9],
  arm: { h: '2', z: 1, c: 'A' }, leg: { x: [5, 8], ft: '1' }, top(G, pose, dx, dy) { for (const [x, y] of pose === 's1' || pose === 'w1' || pose === 'w3' ? [[1, 5], [14, 3], [2, 11]] : [[1, 7], [14, 5], [2, 13]]) cbSet(G, x, y, '*2'); } });
CB['dsx:ash'] = daM({ fur: '#d4cabc', mat: { A: '#b0a49c', B: '#c23a30' }, pal: { K: '#5a4a50', f: '#ff6a2a', F: '#ffd860', y: '#c88a3a', p: '#e8a890' }, stiff: 1,
  head: [['..aaaaaa..', '.aaaaaaaa.', 'aaaaaaaaaa', 'aaaaKaaKaa', 'aa1aKaaKaa', 'aaapaaaapa', '.aaaaKKaa.', '..aaaaaa..'], 3, 3], body: [['BBBBBBB', 'AAAAAAA', 'A1AAA1A'], 4, 10],
  arm: { c: 'A', h: '3' }, leg: { x: [5, 8], ft: '1', c: 'A' }, top(G, pose, dx, dy) {   // 頭頂插著三炷香
    const f = pose === 's1' || pose === 'w1' || pose === 'w3'; for (const [x, y] of [[5, 1], [8, 0], [11, 1]]) { cbSet(G, x + dx, y + dy + 1, '*y'); cbSet(G, x + dx, y + dy, f === (x === 8) ? '*F' : '*f'); } } });
CB['zz:puppet'] = daM({ fur: '#a8c0a8', mat: { A: '#3c4a7c', B: '#36364e' }, pal: { K: '#2a2a3a', y: '#ffe07a', Y: '#e0b040', r: '#d83a30', p: '#e08a80', w: '#fff8e0' }, hop: 1,
  head: [['...BBBB...', '.BBBBBBBB.', 'rrrrrrrrrr', 'BBBBBBBBBB', 'aaaKayyaKa', 'aapKayrapa', '.aaaayyaa.', '..aa.yr...'], 3, 1], body: [['AAAAAAA', 'AAAYYAA', 'AAAYYAA', 'AAAAAAA'], 4, 9],
  arm: { c: 'A', h: '3', z: 1 }, leg: { x: [5, 8], c: 'B' } });
CB['zz:yzh_servant'] = daM({ fur: '#f0e8e4', mat: { A: '#8c94ac', B: '#3a3444', C: '#5c6078' }, pal: { K: '#2a2433', p: '#e87a72', r: '#c8323a' }, stiff: 1,
  head: [['..BBBBBB..', '.BBBBBBBB.', 'BBBBBBBBBB', 'BaaaaaaaaB', 'BaaKKaKKaa', 'aaaaKaaKaa', 'aappaaaapp', '.aaaaraaa.'], 3, 1], body: [['AAAaaAA', 'AAAAKAA', 'AAAAKAA', 'CCCCCCC'], 4, 9],
  arm: { c: 'A', h: '3' }, leg: { x: [5, 8], c: 'C', ft: 'K' } });
CB['zz:yzh_kin'] = daM({ fur: '#e4dcd2', mat: { A: '#3c3c58', B: '#e8c04a', C: '#94a0a8' }, pal: { K: '#2a2433', r: '#c8323a', w: '#fffaf0', s: '#8a7a80' }, stiff: 1,
  head: [['..CCCCCCC..', '.CCCCCCCCC.', 'BBBBrBBBBBB', 'aaaaaaaaaaa', 'aaKKKasKKKa', 'aaaKaaaaKaa', 'asasaaaaaaa', '.aaCCCCCaa.', '..aCCCCCa..'], 2, 0], body: [['AAAAaaAAA', 'AAAAKAAAA', 'BAAAKAAAB', 'AAAAKAAAA'], 3, 9],
  arm: { c: 'A', h: '3' }, leg: { x: [4, 8], w: 3, c: 'A', ft: 'K' } });
CB['zz:nsb_drown'] = daM({ eye: 'wK', fur: '#8cc4b8', mat: { A: '#3c6a94', B: '#3a8a5a', C: '#4a5268' }, pal: { K: '#24404a', w: '#f0fff8', u: '#c8f0ff' }, stiff: 1,
  head: [['..CCCCCC..', '.CCCCCCCC.', 'BCCCCCCCCC', 'BBaaaaaaaa', 'aBawwawwaa', 'aBawKawKaa', '.Baaaaaaa.', '..aaKKaa..'], 3, 1], body: [['AAwAwAA', 'BAAAAAA', 'BBwAwAA', 'ABAAAAA'], 4, 9],
  arm: { c: 'A', h: '3', z: 1 }, leg: { x: [5, 8], c: 'C', ft: '2' }, top(G, pose) { const i = { s0: 0, s1: 1, w0: 0, w1: 1, w2: 2, w3: 3 }[pose] || 0; cbSet(G, 15, 6 - i, '*u'); cbSet(G, 0, 8 - i, '*u'); cbSet(G, 1, 4 - i, '*u'); } });

/* ----- 土、石、泥塑的：守墓俑、墓主、被棄的神像、守台石人、下座的守關神、無名神、熔渣人、藤壺人 ----- */
CB.golem = daM({ fur: '#c88a5c', mat: { A: '#a8623e', B: '#7a4a3a' }, pal: { K: '#4a2a2a', p: '#e8705a', y: '#e8c060', w: '#f4dcb8' }, stiff: 1,
  head: [['...BBB....', '...BBBB...', '.BBBBBBBB.', 'BBBBBBBBBB', 'Baaaaaaaaa', 'BaaKaaaKaa', 'aappaaaapp', '.aaaKKaaa.'], 3, 1], body: [['AyAyAyA', 'yAyAyAy', 'AyAyAyA', 'BBBBBBB'], 4, 9],
  arm: { c: '', h: '3' }, leg: { x: [5, 8], ft: '1' } });
CB.tomblord = daM({ fur: '#8ab89c', mat: { A: '#2e8a62', B: '#e8b040', C: '#3c3448' }, pal: { K: '#24303a', e: '#ff4a3a', w: '#e8fff0', r: '#d83a30' }, stiff: 1,
  head: [['.CCCCCCCC.', 'BBBBBBBBBB', 'aaaaaaaaaa', 'aaKKKaKKKa', 'aaaKeaaKea', 'aaaaaaaaaa', '.aawKwKwa.', '..aaaaaa..'], 3, 2], body: [['BAAAAAAB', 'AAABBAAA', 'AAABrBAA', 'AAAABAAA', 'BBBBBBBB'], 4, 9],
  arm: { c: 'A', h: '3' }, leg: { x: [5, 9], c: 'C' }, top(G, pose, dx, dy) { cbPut(G, ['B.....', 'B.B...', '.BB...'], 1 + dx, dy); cbPut(G, ['.....B', '...B.B', '...BB.'], 9 + dx, dy); } });
CB['ds:idol'] = daM({ fur: '#c49a7c', mat: { A: '#9c5a4a', B: '#5a9a4a', C: '#e0b858' }, pal: { K: '#4a3034', p: '#dc8070' }, stiff: 1,
  head: [['...aaaa...', '..aaaaaa..', '.aaaCaaaB.', 'BaaaaaaaBB', 'aaaaaaaaaB', 'aaKKaaKKaa', 'aapaaaapaa', '.aaaKKaaa.'], 3, 1], body: [['aAAAaaAAa', 'AAAAAaaAA', 'BAAACAAAA', 'BBAAAAAAA'], 3, 9],
  arm: { c: 'A', h: '3' }, leg: { x: [4, 8], w: 3, ft: 'B2' }, back(G, pose, dx, dy) { for (let i = 0; i < 9; i++) if (i !== 2) cbSet(G, [1, 1, 2, 3, 12, 13, 14, 14, 14][i] + dx, [6, 5, 3, 1, 1, 3, 4, 5, 6][i] + dy, 'C2'); } });
CB['zz:klx_tai'] = daM({ eye: 'e', fur: '#b4b0b4', mat: { A: '#8e8c9a', B: '#6aa04e' }, pal: { K: '#3a3648', e: '#ff6a3a', j: '#6ad8c8' }, stiff: 1,
  head: [['.aaaaaaaa.', 'aaaaaaaaaa', 'aBaaaaaaaa', 'aKKKKKKKKa', 'aaKeKKKeKa', 'aaaaaaaaaa', '.aaa11aaa.'], 3, 1], body: [['aaaaaaaaaa', 'aaaaajaaaa', 'aBaajjjaaa', '.AAAAjAAA.', '.AAAAAAAA.'], 3, 8],
  arm: { c: '', h: '1' }, leg: { x: [4, 9], w: 3, c: 'A' } });
CB['dsx:god'] = daM({ eye: 'e', fur: '#a0a4b8', mat: { A: '#767c94', B: '#e8bc48' }, pal: { K: '#34364a', e: '#ffd850', r: '#d84a3a', w: '#e8ecf4' }, stiff: 1,
  head: [['...BBBB...', '..aaBBaa..', 'BaaaaaaaaB', 'BaaKKKKKKB', 'aaaKeKKeKa', 'aaaaaaaaaa', '.aKwKwKwa.', '..aaaaaa..'], 3, 1], body: [['BBAAAAABB', 'aAAArAAAa', 'AAArBrAAA', 'AAAArAAAA'], 3, 9],
  arm: { c: 'A', h: '3' }, leg: { x: [4, 8], w: 3, c: 'A' } });
CB['dsx:wuming'] = daM({ fur: '#f0e8dc', mat: { A: '#5c5a7c', B: '#e8bc48', C: '#8a86a4' }, pal: { K: '#b8a8b0', v: '#c8b8f0', V: '#f0e8ff', r: '#d84a3a' }, stiff: 1,
  head: [['..CCCCCCC..', '.CaaaaaaaC.', 'CaaaaaaaaaC', 'CaaaaaaaaaC', 'CaaKaaaKaaC', 'CaaaaaaaaaC', 'CaaaaaaaaaC', '.CaaaaaaaC.'], 2, 1], body: [['BAAAAAAAAAB', 'ABBAAAAABBA', 'AAABBrBBAAA', 'AAAAArAAAAA', 'AAAAArAAAAA', 'CCCCCCCCCCC'], 2, 9],
  leg: null, arm: null, top(G, pose, dx, dy) { if (pose === 's1' || pose === 'a0' || pose === 'w1' || pose === 'w3') { cbSet(G, 5 + dx, 5 + dy, 'v'); cbSet(G, 9 + dx, 5 + dy, 'v'); } } });
CB['nsa:slag'] = daM({ fur: '#5c4c54', out: '#1c1218', pal: { f: '#ff6a1a', F: '#ffd850', e: '#ffe870' }, stiff: 1,
  head: [['..aaaaaa..', '.aaafaaaa.', 'aaaaffaaaa', 'aaFFaafFFa', 'aaeeaaaeea', 'aaaaaaafaa', '.aafFfFaa.'], 3, 2], body: [['aafaaaafaa', 'aaffaaFfaa', '.aaFFffaa.', '.afaaaafa.'], 3, 9],
  arm: { h: 'f' }, leg: { x: [4, 9], w: 3, ft: 'f' }, top(G, pose, dx, dy) { const i = pose === 's1' || pose === 'w1' || pose === 'w3'; cbSet(G, i ? 5 : 10, i ? 0 : 1, '*f'); cbSet(G, i ? 11 : 4, i ? 1 : 0, '*F'); } });
CB['zz:nsb_barn'] = daM({ fur: '#7ca4a4', mat: { A: '#d8ccc0', B: '#4a9a6a' }, pal: { K: '#34444e', e: '#ffe88a', w: '#fff8ec' }, stiff: 1,
  head: [['..aaaaaa..', '.aaaaaaaa.', 'aaaaaaaaaa', 'aaaaKKaKKa', 'BaaaKeaKea', 'BBaaaaaaaa', '.BaaaKKaa.'], 3, 2], body: [['aaaaaaaaa', 'aaawAaaaa', 'BaAKKAaaB', '.BAAAAaB.'], 3, 9],
  arm: { h: '3' }, leg: { x: [4, 8], w: 3, ft: '1' }, top(G, pose, dx, dy) {   // 頭頂一顆大藤壺，一開一合
    const o = pose === 's1' || pose === 'w1' || pose === 'w3' ? 'A2' : 'K'; cbPut(G, ['.wwAA.', 'wwAAAA'], 4 + dx, 1 + dy); cbPut(G, [o === 'K' ? 'KK' : 'wA'], 6 + dx, 1 + dy); cbPut(G, ['wA', 'AA'], 11 + dx, 3 + dy); } });

/* ----- 活人扮的：窮奇嘍囉（虎頭罩）、水賊、海盜；亡卒 ----- */
CB['zz:bandit'] = daM({ fur: '#ec8c34', mat: { A: '#3c3a50', B: '#d83a30' }, pal: { K: '#2a2030', w: '#fff4dc', s: '#e8b088', S: '#c0c8d8', h: '#7a5030' },
  head: [['aa.....aa.', 'aKaaKaaKa.', 'aaaKKKaaa.', 'KaaaaaaaaK', 'aawKawwKwa', 'KaaaaKaaaK', '.aKwssswK.', '..aassaa..'], 3, 1], body: [['AAAAAAA', 'AAAAAAA', 'BBBBBBB', 'AABAAAA'], 4, 9],
  arm: { c: 'A', h: 's' }, leg: { x: [5, 8], c: 'A' }, hold(G, x, y, p) { cbPut(G, ['.S', 'SS', 'SS', 'h.'], x, y - 3); } });
CB['hs2:pirate'] = daM({ fur: '#c88a5c', mat: { A: '#2c4a5c', B: '#e0b45c', C: '#38343c' }, pal: { K: '#2a2030', S: '#c0c8d8', h: '#7a5030', r: '#c83a30' },
  head: [['....BBB....', '..BBBBBBB..', 'BBBBBBBBBBB', '.C1111111C.', '.aaaKaaKaa.', '.aaaKaaKaa.', '.CCCCCCCCC.', '..CCCCCCC..'], 2, 1], body: [['AAaaaAA', 'AAAaAAA', 'rrrrrrr', 'AAAAAAA'], 4, 9],
  arm: { c: '', h: '3' }, leg: { x: [5, 8], c: 'C', ft: '2' }, hold(G, x, y, p) { cbPut(G, ['S.S', 'SSS', '.h.', '.h.', '.h.', '.h.', '.h.', '.h.', '.h.'], x - 1, Math.max(1, y - 7)); } });
CB['zy:pirate'] = daM({ fur: '#d89a68', mat: { A: '#3a5a8c', B: '#d83a34', C: '#4a3a44' }, pal: { K: '#2a2030', S: '#d0d8e4', y: '#f0c040', w: '#fff8ec' },
  head: [['..BBBBBB..', '.BBwBBBBB.', 'BBBBBBwBBB', 'BKKKKKKKKK', 'BaaKaaKKKa', 'aaaKaaKKKa', 'aCCCCCCCCa', '.CCCwwCCC.'], 3, 1], body: [['wAAwAAw', 'AwwAwwA', 'yyyyyyy', 'CCCCCCC'], 4, 9],
  arm: { c: 'A', h: '3' }, leg: { x: [5, 8], c: 'C' }, hold(G, x, y, p) { cbPut(G, ['.S', '.S', 'SS', 'S.', 'yy'], x, y - 4); } });
CB['zz:kl_dead'] = daM({ eye: 'e', fur: '#5c5a70', mat: { A: '#4a4860', B: '#c8342c', C: '#8c8aa0' }, pal: { K: '#1c1826', e: '#ff5a3a', h: '#6a4a3a', S: '#c0c8d8' }, stiff: 1,
  head: [['...BBB....', '....BB....', '..CCCCCC..', '.CCCCCCCC.', 'CCCCCCCCCC', 'CKKKKKKKKC', 'CKKeKKKeKC', 'CCKKKKKKCC'], 3, 1], body: [['CCAAACC', 'AAACAAA', 'BBBBBBB', 'A1AAA1A'], 4, 9],
  arm: { c: 'A', h: '1' }, leg: { x: [5, 8], c: 'A' }, hold(G, x, y) { for (let i = 0; i < 11; i++) cbSet(G, x, y + 2 - i, i > 8 ? 'S' : i === 8 ? 'B2' : 'h'); } });

/* ----- 木人：巡林、轉刀、冒煙、試機、巡塔 ----- */
const DA_WOOD = { own: 1, eye: 'lLfF', fur: '#c8925c', mat: { A: '#8c5c3c', B: '#e09a4c', C: '#5c6478' }, pal: { K: '#3a2a30', l: '#6ae0d0', L: '#e0fff8', f: '#ff7a2a', F: '#ffe070', S: '#e4ecf4', s: '#9aa4b8', r: '#d84034', w: '#fff4dc', G: '#6aa84a' }, stiff: 1 };
const daWood = (o) => daM(Object.assign({}, DA_WOOD, { arm: { c: 'A', h: 'B2' }, leg: { x: [5, 8], c: 'A', ft: 'C1' } }, o));
const DA_WHEAD = ['..aaaaaa..', '.aaaaaaaa.', 'BBBBBBBBBB', 'aaaaaKKKKa', 'aaaaKKllKK', 'aaaaKKlLKK', 'aaaaaKKKK.', '.BBBBBBBB.'];   // 圓木桶的頭、兩道銅箍、一隻鏡眼
CB['qg:patrol'] = daWood({ head: [DA_WHEAD, 3, 1], body: [['aaaaaaa', 'aaBBBaa', 'aaBKBaa', 'aaBBBaa'], 4, 9], top(G, pose, dx, dy) { cbPut(G, ['GG.', '.GG', '.G.'], 4 + dx, dy); },
  hold(G, x, y) { for (let i = 0; i < 10; i++) cbSet(G, x, y + 2 - i, i > 7 ? 'S' : 'A2'); } });
CB['qg:blade'] = daWood({ head: [DA_WHEAD.map(r => r.replace(/l/g, 'f').replace(/L/g, 'F')), 3, 1], arm: null, body: [['CaaaaaC', 'aaaaaaa', 'CCCCCCC', 'aaaaaaa'], 4, 9], top(G, pose, dx, dy) {   // 兩邊的刀輪子一格直、一格斜
  const f = pose === 's0' || pose === 'w0' || pose === 'w2' || pose === 'r0' ? 0 : 1; for (const x of [0, 11]) cbPut(G, f ? ['.....', '.S.S.', '..C..', '.S.S.', '.....'] : ['..S..', '..S..', 'SSCSS', '..S..', '..S..'], x, 8 + dy); } });
CB['qg:boom'] = daWood({ fur: '#a87254', head: [DA_WHEAD.map(r => r.replace(/l/g, 'f').replace(/L/g, 'F')), 3, 1], body: [['aCCCCCCCa', 'aCKfFfKCa', 'aCfFFFfCa', '.CCCCCCC.'], 3, 9], leg: { x: [4, 8], w: 3, c: 'A', ft: 'C1' }, top(G, pose, dx, dy) {   // 頭上一根煙囪，煙一團一團冒
  cbPut(G, ['CCC', '.C.'], 3 + dx, 1 + dy); const i = { s1: 1, w1: 1, w2: 2, w3: 3, a0: 2 }[pose] || 0; for (const [x, y] of [[[4, 0], [3, 0]], [[3, 0], [2, 1]], [[2, 0], [1, 1]], [[1, 0], [0, 1]]][i]) { cbSet(G, x, y, '*s'); cbSet(G, x + 1, y, '*S'); } } });
CB['qg:spar'] = daWood({ fur: '#dca868', head: [['..aaaaaa..', '.aaaaaaaa.', 'rrrrrrrrrr', 'aaKKKaKKKa', 'aaKlKaKlKa', 'aaKKKaKKKa', '.aaaaaaaa.', '..aaKKaa..'], 3, 1], body: [['aaawwwaaa', 'aawrrrwaa', 'aawrwrwaa', '.awrrrwa.'], 3, 9], leg: { x: [4, 8], w: 3, c: 'A', ft: 'C1' } });
CB['hwx:tpatrol'] = daWood({ mat: { A: '#8c5c3c', B: '#e09a4c', C: '#3c7a78' }, head: [['....BB....', '..CCCCCC..', 'CCCCCCCCCC', 'aaaaaaaaaa', 'aKKKaaKKKa', 'aKlLaaKlLa', 'aaaaaaaaaa', 'aaaKKKKaaa'], 3, 1], body: [['BBaaaaaBB', 'BaaBBBaaB', 'aaaBKBaaa', '.aaBBBaa.'], 3, 9], leg: { x: [4, 8], w: 3, c: 'A' } });

/* ----- 白布與骨片拼的：三身的失敗品、骨機關、換身的工坊那幾個 ----- */
const DA_DOLL = { own: 1, eye: 'lL', fur: '#ece4da', mat: { A: '#c8c0c4', B: '#8c94ac', C: '#e0a48c' }, pal: { K: '#4a4458', l: '#4ad8c8', L: '#d8fff6', w: '#fffaf4', s: '#a89cac', y: '#d8a850', r: '#d86a5a' } };
const DA_DHEAD = ['..aaaaaa..', '.aaaaaaaa.', 'aassssaaaa', 'aaaaaaKKKa', 'aaKaaaKlKa', 'aaKaaaKKKa', 'aaaaaaaaa1', '.aasKsaa..'];   // 纏著布的圓頭：一隻墨點眼、一隻青綠的鏡眼
const daDoll = (o) => daM(Object.assign({}, DA_DOLL, { head: [DA_DHEAD, 3, 1], body: [['aaaaaaa', 'AAAAAAA', 'aaaaaaa', 'AAAAAAA'], 4, 9], arm: { c: 'C', h: 'C3' }, leg: { x: [5, 8], c: 'A', ft: 'B2' } }, o));
const daArm = (G, pts, c, h) => pts.forEach(([x, y], i) => cbSet(G, x, y, i === pts.length - 1 ? h : c));
CB['ss3:arms'] = daDoll({ stiff: 1, back(G, pose, dx, dy) {   // 多出來的兩隻舉在後面，一上一下地招
  const f = pose === 's1' || pose === 'w1' || pose === 'w3' ? 1 : 0; daArm(G, [[3, 9 + dy], [2, 8 + dy], [1, 7 + dy], [1, 6 + dy], [1, 5 + f + dy]], 'C2', 'C3'); daArm(G, [[12, 9 + dy], [13, 8 + dy], [14, 7 + dy], [14, 6 + dy], [14, 6 - f + dy]], 'B2', 'B3'); } });
CB['ss3:limp'] = daDoll({ stiff: 1, leg: { x: [5, 8], c: 'C', ft: 'B2' }, head: [DA_DHEAD, 2, 1], hold(G, x) { for (let i = 0; i < 8; i++) cbSet(G, x, 14 - i, 'B2'); cbPut(G, ['BBB'], x - 1, 7); } });
CB['ss3:guard'] = daDoll({ stiff: 1, head: [['..BBBBBB..', '.aaaaaaaa.', 'aaaaaaaaaa', 'aaaKKKaKKK', 'aaaKlKaKlK', 'aaaKKKaKKK', '.aaaaaaaa.', '.BKwKwKwK.'], 3, 1], body: [['BaaaaaB', '.KaaaK.', '.aaaaa.', '.KBBBK.'], 4, 9], arm: { c: 'B', h: 'w' }, leg: { x: [5, 8], c: '', ft: 'B2' } });
CB['hwx:arms'] = daDoll({ stiff: 1, back(G, pose, dx, dy) {
  const f = pose === 's1' || pose === 'w1' || pose === 'w3' ? 1 : 0; for (const [x, s] of [[3, -1], [12, 1]]) { daArm(G, [[x, 9 + dy], [x + s, 8 + dy], [x + s * 2, 7 + dy], [x + s * 2, 5 + f + dy], [x + s * 2, 6 + dy]], s < 0 ? 'C2' : 'A2', s < 0 ? 'C3' : 'w'); daArm(G, [[x, 4 + dy], [x + s, 3 + dy], [x + s * 2, 2 + dy], [x + s * 2, 1 + dy + (1 - f)]], s < 0 ? 'A2' : 'B2', s < 0 ? 'w' : 'B3'); } } });
CB['hwx:first'] = daDoll({ head: [['..aaaaaaa..', '.aaasaaaaa.', 'aaaasaaaaaa', 'aaaaasKKKKa', 'aaKKasKlLKa', 'aaKKasKllKa', 'aaaaasKKKKa', '.aKsKsKsaa.'], 2, 0], body: [['aaasaaaas', 'ysaaasaay', 'aaaaasaaa', 'AAAAAAAAA'], 3, 8], arm: { c: 'C', h: 'C3' }, leg: { x: [4, 8], w: 3, c: 'A', ft: 'B2' },
  back(G, pose, dx, dy) { const f = pose === 's1' || pose === 'w1' || pose === 'w3' ? 1 : 0; daArm(G, [[12, 8 + dy], [13, 8 + dy], [14, 7 + dy], [14, 6 + dy], [14, 5 + dy], [14, 4 + f + dy]], 'B2', 'B3'); } });   // 三隻手三種顏色
CB['hwx:heap'] = daDoll({ stiff: 1, head: [['....aaaaa...', '..aaaaaaaaa.', '.aassaaaaaaa', 'aaaaaasaaaaa', 'aaKKaaaKKKKa', 'aaKKaaaKlLKa', 'aaaaaaaKKKKa', 'asaaaaaaaaaa', 'aaaaKKKKaasa', 'aaasaaaaaaaa', '.aaaaaasaaa.', '...aaaaaa...'], 2, 1], body: [['AAAAAA'], 5, 12], arm: null, leg: { x: [5, 9], c: 'C', ft: 'C3' },
  back(G, pose, dx, dy) { const f = pose === 's1' || pose === 'w1' || pose === 'w3' ? 1 : 0; daArm(G, [[3, 4], [2, 3], [1, 2], [1, 1 + f]], 'C2', 'C3'); daArm(G, [[13, 9], [14, 9], [15, 8 - f]], 'B2', 'B3'); daArm(G, [[2, 10], [1, 11], [1, 12 - f]], 'B2', 'B3'); } });
CB['hwx:crawl'] = Object.assign({}, DA_DOLL, { floor: 14, draw(G, D, pose) {   // 兩隻手輪流往前撐
  const f = cbF(pose), up = pose === 'a0' ? 1 : 0, L = [[0, 0], [1, 0], [1, 1], [0, 1]][f % 4];
  cbPut(G, ['..aaaaaa..', '.aAAaaAAa.', 'aaaaaaaaaa', '.AAAAAAAA.'], 1, 11);
  cbPut(G, pose === 'z0' ? daShut(DA_DHEAD, D) : DA_DHEAD, 5, 5 - up + (pose === 's1' ? 1 : 0) + (pose === 'z0' ? 2 : 0));
  cbPut(G, ['CC.', '.CC', '.CC'], 3 + L[0], 12); cbPut(G, ['CC', 'CC'], 13 + L[1], 13); } });
CB['hwx:hand'] = Object.assign({}, DA_DOLL, { fur: '#e8b098', floor: 14, draw(G, D, pose) {   // 五根指頭當腳走，手腕上纏一圈布
  const f = cbF(pose), mv = pose[0] === 'w' || pose[0] === 'r', k = pose === 'a0' || pose === 's1' ? -1 : pose === 'z0' ? 1 : 0;
  cbPut(G, ['wAw.', 'AwAw', 'wAwA', '.wA.'], 1, 6 + k); cbPut(G, ['.aaaaa..', 'aaaaaaa.', 'aaaaaaaa', 'aaaaaaaa'], 4, 7 + k);
  [3, 6, 9, 12].forEach((x, i) => { const u = mv && (i + f) % 2 ? 1 : 0; cbPut(G, ['aa', i % 2 ? '11' : '22', i % 2 ? '22' : '33', 'ww'].slice(0, 4 - u), x + (mv && !u ? 1 : 0), 11); }); } });

/* ----- 人猴之間的：山魈兩種、長右、猾褢 ----- */
CB.xiao = Object.assign({}, CB['qk:ape'], { fur: '#6c6880', mat: { A: '#5a78d8', B: '#e8483c' }, pal: { y: '#ffd860', w: '#fff6e0', K: '#2a2030', S: '#b87868' },
  head: [['..aaaa.', '.aaaaaa', 'aaKyKyK', 'aaABBAA', 'aaABBAA', '.aKwKwK', '..aaaa.'], 8, 2] });
CB['dsx:xiao'] = daM({ fur: '#a86a44', mat: { A: '#4a80e0', B: '#e84a3c', C: '#e8c890' }, pal: { K: '#2a2030', y: '#ffd860', w: '#fff6e0', o: '#ffa040' }, hop: 1,
  head: [['..aaaaaa..', '.aaaaaaaa.', 'aaCCCCCCCa', 'aCKyCBCKya', 'aCAABBBAAC', 'aaAABBBAAa', '.aCKwwwKC.', '..CCCCCC..'], 3, 1], body: [['aaaaaaa', 'aaCCCaa', 'aaCCCaa', '.aaaaa.'], 4, 9],
  arm: { h: 'C3' }, leg: { x: [7], w: 3, ft: 'C2' }, hold(G, x, y) { cbPut(G, ['oy', 'oo'], x, y); } });   // 只有一條腿，一跳一跳
CB['zz:zn_changyou'] = Object.assign({}, CB['qk:ape'], { fur: '#c8703c', mat: { B: '#f0b890' }, pal: { K: '#2a2030', S: '#e0a07a', p: '#f8c8a8' },
  head: [['.aa..aa', 'apaaapa', '.aaaaaa', 'aaBBBBB', 'apBKBKB', 'aaBBBBB', '.aBKKB.', '..aaa..'], 8, 0] });   // 四隻耳朵
CB['zz:zn_huahuai'] = daM({ fur: '#d89c74', mat: { A: '#6a4634', B: '#3c2c34' }, pal: { K: '#2a2030', w: '#fff6e0', p: '#e87a6a' },
  head: [['B.B.B.B...', 'BBBBBBBB..', 'BBBBBBBBB.', 'BBaaaaaaaa', 'BBaKKaaKKa', 'BaaaKaaKaa', 'BBaaappaaa', '.BawKKKwa.'], 3, 1], body: [['BAAAAAA', 'BBAAAAA', 'BAAAAAA', '.AAAAA.'], 4, 9], arm: { c: 'A', h: '3' }, leg: { x: [5, 8], c: 'A', ft: '2' } });

/* ----- 影子與霧：紅霧妖、祭窟巫祝、霧客、霧影、淵影、血月影、子神殘影、凍醒的東西、冰中影 ----- */
const DA_WISP = [['aaaaaaaa', '.aaaaaa.', '..a1aa..', '...a....'], ['aaaaaaaa', '.aaaaaa.', '..aa1a..', '....a...']];   // 收成一縷的尾巴，兩格左右甩
const daWisp = (G, pose, x, y, rows) => cbPut(G, (rows || DA_WISP)[pose === 's1' || pose === 'w1' || pose === 'w2' || pose === 'r1' ? 1 : 0], x, y);
const daHalf = (G, dots, pose) => { const f = { s1: 1, w1: 1, w2: 2, w3: 3 }[pose] || 0; dots.forEach(([x, y, c], i) => cbSet(G, x, y - (f + i) % 3, '*' + c)); };   // 飄在旁邊的幾點
CB['mist:wraith'] = daM({ fur: '#e85a64', out: '#6a1c38', pal: { 0: '#a83250', K: '#5a1230', e: '#ffe27a', q: '#f8949a' }, float: 1,
  head: [['...aa.....', '..aaaaaa..', '.aaaaaaaa.', 'aaaaaaaaaa', 'aaaKKaaKKa', 'aaaKeaaKea', 'aaaaaaaaaa', '.aaaaKKaa.'], 3, 0], body: [['aaaaaaaaaa'], 3, 8], arm: { h: '3' }, back(G, pose, dx, dy) { daWisp(G, pose, 4, 9 + dy); daHalf(G, [[1, 5, 'q'], [14, 4, 'q'], [2, 13, 'q'], [13, 14, 'q']], pose); } });
CB['mist:shaman'] = daM({ fur: '#f0e6cc', mat: { A: '#a83a3c', B: '#3c3a58', C: '#8a5a38' }, pal: { K: '#3a1a28', e: '#ff5a3a', y: '#f0c050', w: '#fffaec', E: '#ff5a3a' },
  head: [['.B.B.B.B..', '.B.B.B.BB.', 'BBBBBBBBB.', '.aaaaaaaa.', 'aaKKaaKKaa', 'aaKEaaKEaa', '.aaaKKaaa.', '..KwKwKw..'], 2, 0], body: [['AyAyAyAyA', 'AAAAAAAAA', 'AAAAyAAAA', 'AAAAAAAAA', 'AAAAAAAAAA'.slice(1), 'AAAAAAAAA'], 2, 9], leg: null, arm: null,
  top(G, pose, dx, dy) { for (let y = 3; y < 15; y++) cbSet(G, 13, y, 'C2'); cbPut(G, ['wwa', 'KwK', '.w.'], 12, 0); if (pose === 's1' || pose === 'w1' || pose === 'w3') { cbSet(G, 12, 1, 'E'); cbSet(G, 14, 1, 'E'); } cbPut(G, ['AA', 'aa'], 11, 9 + dy); } });
CB['zz:wg3_ghost'] = daM({ fur: '#f8ecec', mat: { A: '#c84c68', B: '#8a3050' }, pal: { K: '#4a1a30', p: '#f0909a', e: '#d8304a', q: '#e88a9c', a: '#fff' }, float: 1,
  head: [['..BBBBBB..', '.BBBBBBBB.', 'BBaaaaaaaB', 'BaaaaaaaaB', 'BaaKKaKKaB', 'BapaaaaapB', 'BaaaaeaaaB', 'B.aaaaaa.B'], 3, 0], body: [['AAAAAAAAAA'], 3, 8], arm: { c: 'A', h: 'A3' }, back(G, pose, dx, dy) { daWisp(G, pose, 4, 9 + dy, DA_WISP.map(r => r.map(s => s.replace(/[a1]/g, 'A')))); daHalf(G, [[1, 12, 'q'], [14, 13, 'q'], [2, 14, 'q']], pose); } });
delete CB['zz:wg3_ghost'].pal.a;
CB['zz:zb_shadow'] = daM({ eye: 'ew', fur: '#4c5470', out: '#1c2034', pal: { e: '#ffffff', w: '#c8f0ff', q: '#6a7490', K: '#1c2034' }, float: 1,
  head: [['..a...aa..', '.aaa.aaaa.', 'aaaaaaaaaa', 'aaaaaaaaaa', 'aaaeeaaeea', 'aaaewaaewa', 'aaaaaaaaaa', 'aaaaaKKKaa'], 3, 0], body: [['aaaaaaaaaaaa', '.aaaaaaaaaa.'], 2, 8], arm: null, back(G, pose, dx, dy) { cbPut(G, pose === 's1' || pose === 'w1' || pose === 'w2' ? ['aa.aaaa.aaa', 'a..aaa...a.', '...a.......'] : ['aaa.aaa.aaa', '.a..aaa..aa', '......a....'], 2, 10 + dy); daHalf(G, [[1, 5, 'q'], [14, 6, 'q'], [0, 13, 'q'], [15, 12, 'q']], pose); } });
CB['zz:hyn_yuan'] = daM({ eye: 'ew', fur: '#2c4870', out: '#101828', pal: { 0: '#1c2c4c', K: '#101828', e: '#e8ffff', w: '#7ae0f0', u: '#8ae8f0' },
  head: [['...aaaaa..', '..aaaaaaa.', '.aaaaaaaaa', 'aaaaaaaaaa', 'aaaaeeaeea', 'aaaaewaewa', 'aaaaaaaaaa', 'aaaaaaaaaa'], 3, 1], body: [['aaaaaaaa', 'aaaaaaaa', 'aaaaaaaaa'.slice(1), 'aaaaaaaa'], 4, 9], arm: { h: 'u' }, leg: { x: [5, 9] }, top(G, pose) { const f = pose === 's1' || pose === 'w1' || pose === 'w3'; for (const x of f ? [2, 7, 12] : [1, 6, 13]) { cbSet(G, x, 15, '*u'); cbSet(G, x + 1, 15, '*u'); } daHalf(G, [[1, 5, 'u'], [14, 7, 'u']], pose); } });
CB['zz:klx_shade'] = daM({ fur: '#d8303c', out: '#4a0c1c', pal: { 0: '#8a1428', q: '#ff7a6a', K: '#4a0c1c' }, float: 1,
  head: [['....aa....', '..aaaaaa..', '.aaaaaaaa.', 'aaa0000aaa', 'aa000000aa', 'aa000000aa', 'aa000000aa', 'aaa0000aaa'], 3, 0], body: [['aaaaaaaaaa', 'aaaaaaaaaa'], 3, 8], arm: { h: '3' }, back(G, pose, dx, dy) { daWisp(G, pose, 4, 10 + dy); daHalf(G, [[1, 4, 'q'], [14, 6, 'q'], [2, 14, 'q']], pose); } });
CB['bsx:zishen'] = daM({ eye: 'ew', fur: '#4c4058', out: '#1c1424', pal: { 0: '#2c2438', K: '#1c1424', e: '#ff4a3a', p: '#a86a80', w: '#fff0e0', q: '#ff7a5a' },
  head: [['.aa......aa.', 'appa....appa', 'appaaaaaappa', '.aaaaaaaaaa.', 'aaaeeaaaeeaa', 'aaaewaaaewaa', 'aaaaaappaaaa', '.aa1awwa1aa.'], 2, 0], body: [['aaeaaaaeaaaa', 'aaaaaeaaaaea', 'aeaaaaaaeaaa', 'a.aaa.aaa.aa'], 2, 8], leg: { x: [4, 9], w: 3, ft: 'p' }, arm: null, back(G, pose, dx, dy) { const f = pose === 's1' || pose === 'w1' || pose === 'w2'; daArm(G, f ? [[1, 12], [0, 11], [0, 10], [0, 9]] : [[1, 13], [0, 13], [0, 12], [0, 11]], 'p', 'p'); } });
const DA_ICE = { own: 1, out: '#3a6a9c', pal: { i: '#c8ecfa', I: '#ffffff', j: '#8accec', J: '#5aa4d4', k: '#2c3c64', K: '#44588c' }, floor: 14 };
const daIce = (o) => daM(Object.assign({}, DA_ICE, { eye: 'IeEF', fur: '#9ad4f0', stiff: 1, leg: { x: [4, 9], w: 3, ft: 'j' }, arm: { h: 'i' }, body: [['jikkkkkkji', 'jikkkkkkjj', 'jjikkkkjjJ', '.jjjjjjjJ.'], 3, 9] }, o));
CB['zz:hyn_frozen'] = daIce({ head: [['..iIIIij..', '.iIIIiiij.', 'iIkkkkkkij', 'iikkkkkkkj', 'ikkkIkkIkj', 'ikkkIkkIkj', 'jikkkkkkjJ', 'jjikkkkjjJ'], 3, 1], top(G, pose, dx, dy) { cbPut(G, ['.I.', 'Iij'], 4 + dx, dy); cbPut(G, ['I', 'i'], 10 + dx, dy); if (pose === 's1' || pose === 'w1') { cbSet(G, 4 + dx, 4 + dy, 'I'); cbSet(G, 5 + dx, 3 + dy, 'I'); } } });
CB['zz:hyn_lord'] = daIce({ out: '#1c3a74', fur: '#5a9ce0', pal: { i: '#8accf4', I: '#ecfaff', j: '#4a8cd8', J: '#2c5cac', k: '#141c40', e: '#ff4a4a', E: '#ff4a4a', F: '#ffc0a0' },
  head: [['..iIIIiij..', '.iIkkkkkij.', 'iIkkkkkkkij', 'iikkkkkkkkj', 'ikkeekkeekj', 'ikkeFkkeFkj', 'jikkkkkkkjJ', 'jjikkkkkjjJ'], 2, 2], body: [['jikkkkkkkji', 'jikkkkkkkjj', 'jjikkkkkjjJ', '.jjjjjjjjJ.'], 2, 10], top(G, pose, dx, dy) { const f = pose === 's1' || pose === 'w1' || pose === 'w3' ? 'I' : 'i'; cbPut(G, ['....I....', 'I..IiI..I', 'iI.iij.Ij', 'iiijjjjjj'].slice(dy < 0 ? 1 : 0).map(r => r.replace(/I/g, f)), 3 + dx, 0 + Math.max(0, dy)); } });

/* ----- 狐嫁女的隊伍：白狐面、紅衣（喜婆、新娘、打燈的、抬轎送親的） ----- */
const DA_HJ = { own: 1, fur: '#fff6ec', mat: { A: '#d8382e', B: '#f0c048', C: '#8a2434' }, pal: { K: '#2a2030', r: '#e84a3c', p: '#f0a0a0', y: '#ffe890', h: '#7a5030' }, arm: { c: 'A', h: '3' }, leg: { x: [5, 8], c: 'C', ft: '2' } };
const DA_HJH = ['.a.....a..', '.aa...aaa.', 'aapaaaapaa', 'aaaarraaaa', 'aaaaaaaaaa', 'aaKaaaKaaa', 'aarKaKraaa', '.aaaKaaaa.'], DA_HJB = ['AAABBAA', 'AAABBAA', 'BBBBBBB', 'AAAAAAA'];
const daHj = (o) => daM(Object.assign({}, DA_HJ, { head: [DA_HJH, 3, 1], body: [DA_HJB, 4, 9], back(G, pose, dx, dy) { const f = pose === 's1' || pose === 'w1' || pose === 'w3'; cbPut(G, f ? ['aa.', '.aa', '.aa'] : ['.a.', 'aa.', '.aa'], 1, 10); } }, o));
CB['nsa:hjfox'] = daHj({});
CB['nsa:hjlamp'] = daHj({ hold(G, x, y, pose) { for (let i = 0; i < 6; i++) cbSet(G, x, y + 1 - i, 'h'); cbPut(G, pose === 's1' || pose === 'w1' || pose === 'w3' ? ['BB', 'yr', 'yr', 'BB'] : ['BB', 'ry', 'ry', 'BB'], x, Math.max(1, y - 8)); } });
CB['nsa:hjpo'] = daHj({ top(G, pose, dx, dy) { cbPut(G, ['.r.', 'ryr', '.r.'], 2 + dx, 1 + dy); } });
CB['nsa:hjbride'] = daHj({ mat: { A: '#ec4438', B: '#f0c048', C: '#b02c34' }, head: [['..AAAAAA..', '.AAAAAAAA.', 'AAAABBAAAA', 'AAABAABAAA', 'AAAABBAAAA', 'AAAAAAAAAA', 'BABABABABA', '.B.B.B.B..'], 3, 1] });   // 蓋頭壓著，臉看不見

/* ----- 四足的異獸：人面的、多頭的、牛形的、合出來的 ----- */
const DA_LEG = { y: 11, n: 4, x: [3, 5, 9, 11], ft: '0' };
const daQ = (o) => Object.assign({ own: 1, floor: 14, leg: DA_LEG }, o);
const daTop = (list) => (G, pose, dx, dy) => { if (pose !== 'z0') for (const [x, y, ch] of list) cbSet(G, x + dx, y + dy, ch); };   // 角、耳：蓋在頭上，跟著頭動
const DA_SNAKET = [[['BB..', '.B..', '.BB.', '..B.'], 0, 5], [['.BB.', '.B..', '.B..', '..B.'], 0, 5], [['BBB.', '..BB'], 0, 8]];   // 蛇尾
// 窫窳：牛身、赤色、人面、馬足
CB['zz:zb_yayu'] = daQ({ fur: '#d8463c', mat: { A: '#5a2a3a', B: '#f0b890' }, pal: { K: '#2a2030', w: '#fff6e0', p: '#e87a6a' }, body: [['.aaaaaaa.', 'aaaaaaaaaa', 'aaaaaaaaaa', 'aaaaaaaaaa', '.a11111aa.'], 1, 6],
  head: [['.AAAAAA.', 'AAAAAAAA', 'AABBBBBB', 'ABKKBKKB', 'ABBKBBKB', 'ABpBBBBp', '.BKwKwK.', '..BBBB..'], 7, 1], tail: [[['A.', 'A.', '.A', '.A'], 0, 6], [['.A', 'A.', 'A.', '.A'], 0, 6], [['AA', '.A'], 0, 6]], leg: { y: 11, n: 4, x: [2, 4, 8, 10], t: 2, ft: 'K' } });
// 山揮：犬身人面，見人就笑
CB['zz:zb_shanhui'] = daQ({ fur: '#a8a4a0', mat: { B: '#f4c8a0' }, pal: { K: '#2a2030', w: '#ffffff', p: '#f08a80' }, body: [['.aaaaaa.', 'aaaaaaaaa', 'aaaaaaaaa', 'a1111aaa.'], 2, 7],
  head: [['a.....a.', 'aaaaaaaa', 'aaBBBBBB', 'aBKBBBKB', 'aBKBBBKB', 'apKwwwKp', '.BBKKKB.'], 7, 2], tail: [[['a..', 'aa.', '.aa'], 0, 5], [['.a.', '.aa', '.aa'], 0, 5], [['aaa'], 0, 7]], leg: { y: 11, n: 4, x: [3, 4, 8, 10], ft: '3' }, zt: [['332', '.21'], 1, 13] });
// 蜚：牛身白首，一隻眼，蛇尾
CB['zz:zd_fei'] = daQ({ fur: '#6c5a64', mat: { A: '#f0ece8', B: '#6aa84a' }, pal: { K: '#2a2030', e: '#e8382c', w: '#ffffff', h: '#e8d8a8', p: '#e0a8a4' }, body: [['..aaaaaa..', '.aaaaaaaaa', 'aaaaaaaaaa', 'aaaaaaaaaa', 'aaaaaaaaaa', '.a11111aa.'], 1, 5],
  head: [['.AAAAAA.', 'AAAAAAAA', 'AAAKKKAA', 'AAAKweKA', 'AAAKeeKA', 'AAAAKKAA', '.AAppppA', '..ApKpK.'], 7, 2], tail: DA_SNAKET, leg: { y: 11, n: 4, x: [2, 4, 8, 10], t: 2 }, top: daTop([[7, 1, 'h'], [6, 0, 'h'], [6, 1, 'h'], [14, 1, 'h'], [15, 0, 'h'], [15, 1, 'h']]) });
// 軨軨：牛形虎紋
CB['zz:zd_ling'] = daQ({ fur: '#eca03c', mat: { A: '#fff0d0' }, pal: { K: '#5a3024', k: '#2a2030', h: '#fff0d0', p: '#e8948a' }, body: [['..aaaaaa..', '.aaaaaaaaa', 'aaaaaaaaaa', 'aaaaaaaaaa', '.aAAAAAaa.'], 1, 6],
  head: [['.aaKaKa.', 'aaaKaKaa', 'aaaaaaaa', 'aaakaaka', 'aaakaaka', 'aaAAAAAA', '.aAppppA', '..AAAAA.'], 7, 1], tail: [[['a.', 'K.', '.a', '.K'], 0, 5], [['.a', 'K.', 'a.', '.K'], 0, 5], [['KaK'], 0, 7]], leg: { y: 11, n: 4, x: [2, 4, 8, 10], t: 2, ft: 'K' },
  over: cbOver([[2, 7, 'K'], [2, 8, 'K'], [2, 9, 'K'], [4, 6, 'K'], [4, 7, 'K'], [4, 8, 'K'], [6, 6, 'K'], [6, 7, 'K'], [6, 8, 'K'], [6, 9, 'K']]), top: daTop([[7, 1, 'h'], [6, 0, 'h'], [6, 1, 'h'], [14, 1, 'h'], [15, 0, 'h'], [15, 1, 'h']]) });
// 諸懷：牛形、四角、人目、彘耳
CB['dh:zhuhuai'] = daQ({ eye: 'wK', fur: '#8c6a50', mat: { A: '#c8a07c', B: '#e09a94' }, pal: { K: '#2a2030', w: '#ffffff', h: '#fff0d0', H: '#c8b490' }, body: [['..aaaaaa..', '.aaaaaaaaa', 'aaaaaaaaaa', 'aaaaaaaaaa', 'aaaaaaaaaa', '1a1a1a1aa.'], 1, 5],
  head: [['.aaaaaa.', 'aaaaaaaa', 'BaaaaaaB', 'BawKawKB', '.awKawK.', 'aAAAAAAA', '.AKAAKA.', '..AAAA..'], 7, 2], tail: [[['a.', 'a.', '.1', 'K.'], 0, 6], [['.a', 'a.', 'K.'], 0, 6], [['Ka'], 0, 6]], leg: { y: 11, n: 4, x: [2, 4, 8, 10], t: 2 },
  top: daTop([[7, 2, 'H'], [6, 1, 'h'], [6, 0, 'h'], [9, 1, 'h'], [12, 1, 'h'], [14, 2, 'H'], [15, 1, 'h'], [15, 0, 'h']]) });
// 披蓑獸：白身四角，毛像披著蓑衣
CB['sw3:ao'] = daQ({ fur: '#f0e8d8', mat: { A: '#d8bc80', B: '#c8a49c' }, pal: { K: '#2a2030', h: '#b89a70', H: '#8a6a50', e: '#d83a30', s: '#a8864c' }, body: [['...AAAAAA..', '.AAAAAAAAA.', 'AAAAAAAAAAA', 'sAAsAAsAAsA', 'AAAAAAAAAAA', 'sAsAsAsAsAs', 's.s.s.s.s.s'], 0, 5],
  head: [['.aaaaaa.', 'aaaaaaaa', 'aaaaaaaa', 'aaKKaaKK', 'aaKeaaKe', 'aaaaaaaa', 'aaaBBBB.', '.aaBKBK.'], 7, 2], tail: null, leg: { y: 11, n: 4, x: [2, 4, 8, 10], t: 2, ft: 'H' },
  top: daTop([[7, 2, 'H'], [6, 1, 'h'], [6, 0, 'h'], [9, 1, 'h'], [12, 1, 'h'], [14, 2, 'H'], [15, 1, 'h'], [15, 0, 'h']]) });
// 孰湖：馬身、鳥翼、人面、蛇尾
CB['zz:hyn_shuhu'] = daQ({ fur: '#f0ece8', mat: { A: '#4a5a8c', B: '#6aa84a', C: '#7ab0e0' }, pal: { K: '#2a2030', s: '#f4c8a4', S: '#d89c80', p: '#f0908a' }, body: [['aaaaaaaaa', 'aaaaaaaaa', 'aaaaaaaaa', '.a1111aa.'], 2, 7],
  head: [['..AAAA.', '.AAAAAA', 'AAAssss', 'AAsKssK', 'AAsKssK', 'AAspssp', 'AA.sss.', 'Aaaa...'], 8, 0], tail: DA_SNAKET, leg: { y: 11, n: 4, x: [2, 4, 8, 10], ft: 'K' }, over(G, pose, dx, dy) {
    const up = { w1: 1, r0: 1, r1: 0, a0: 1, w3: 1 }[pose] || 0; cbPut(G, up ? ['CC....', 'CCC...', 'CCCC..', '.CCCC.', '..CCCC', '...CC.'] : ['.CCCC', 'CCCCC', 'CCCC.', 'CC...'], up ? 2 : 3, (up ? 2 : 6) + dy); } });
// 並封：像豬、黑、前後都有頭；兩個頭輪流往自己那邊扯
const DA_BINGH = ['aa...aa', 'aaaaaaa', 'aaaaaaa', 'aaeaaea', 'aaBBBBa', 'aaBKBKB', '.wBBBBw'];
CB['qg:bing'] = daQ({ fur: '#6a5468', mat: { B: '#e89c98' }, pal: { K: '#2a2030', e: '#ffd850', w: '#fff6e0' }, body: [['.aaaaaaaa.', 'aaaaaaaaaa', 'aaaaaaaaaa', 'aaaaaaaaaa', '.a111111a.'], 3, 7], head: [DA_BINGH, 9, 4],
  tail: null, leg: { y: 11, n: 4, x: [4, 6, 8, 10], t: 2 }, hack: '1', over(G, pose, dx, dy) { cbPut(G, DA_BINGH.map(r => (pose === 'z0' ? r.replace(/e/g, '0') : r).split('').reverse().join('')), 0 - (pose === 's1' ? 0 : 0), 4 + dy + (pose === 's0' || pose === 'w0' || pose === 'w1' ? 1 : 0)); } });
const DA_NINE = [[1, 3], [5, 0], [10, 0]];   // 九首：畫得下的幾顆小腦袋，中間要留得出空隙才數得出來
// 蠪蛭：狐形，九首九尾
CB['fsg:long'] = daQ({ fur: '#f0b43c', mat: { A: '#fff0c8' }, pal: { K: '#2a2030', t: '#d8842c', T: '#ffe08a', e: '#d8302c' }, body: [['.aaaaaa', 'aaaaaaaa', 'aa1aaaAA'], 4, 8], head: [['aa....aa', 'aaaaaaaa', 'aaKaaaKa', 'aAKAAAKA', '.AAAKAA.', '..AAAA..'], 7, 5],
  tail: null, leg: { y: 11, n: 4, x: [4, 6, 9, 11], ft: 'K' }, back(G, pose, dy) {   // 尾攤成扇；後面一圈小腦袋探頭探腦
    const f = pose === 's1' || pose === 'w2' || pose === 'w3' ? 1 : 0; cbPut(G, f ? ['.T.T...', 'TtTtt..', '.tttttt', 'Tttttt.', '.ttttt.'] : ['T.T....', 'tTttT..', 'tttttt.', 'Ttttttt', '.ttttt.'], 0, 8 + dy);
    DA_NINE.forEach(([x, y], i) => cbPut(G, ['a.a', 'KaK', 'AAA', '.a.', '.a.'], x, y + (i + f) % 2)); } });
// 九尾塚主：雪白的大狐，九條金尾
CB['nsa:tzlord'] = daQ({ fur: '#f8f0ec', out: '#5a3440', mat: { B: '#f0bc50' }, pal: { 0: '#c8a4a8', K: '#3a2030', e: '#e8302c', p: '#f0a0a0', T: '#fff0c0', r: '#e84a3c' }, body: [['.aaaaaa', 'aaaaaaaa', 'aaaaaaaa', 'aa111aaa'], 4, 7], head: [['.a.....a', '.pa...ap', '.aaararaa'.slice(0, 8), 'aaaaraaa', 'aKKaaaKK', 'aaeaaaea', '.aaaKaa.', '..aaaa..'], 7, 2],
  tail: null, leg: { y: 11, n: 4, x: [4, 6, 9, 11], ft: 'p' }, back(G, pose, dy) {
    const f = pose === 's1' || pose === 'w2' || pose === 'w3' ? 1 : 0; if (pose[0] === 'r') return cbPut(G, ['TB.....', 'BBBB...', '.BBBBB.', 'TBBBBBB', 'BBBBBBB', '.BBBBB.', 'TBBB...'], 0, 4 + dy);
    cbPut(G, f ? ['..T..T.', 'T.B.TB.', 'BT.BBB.', '.BBBBB.', 'T.BBBBB', 'BBBBBBB', '.TBBBBB', 'BBBBBB.', '..BBBB.'] : ['.T..T..', '.BT.BT.', 'T.BBBB.', 'BBBBBB.', '..BBBBB', 'TBBBBBB', 'BBBBBBB', '..BBBB.', '.TBBBB.'], 0, 1 + dy); },
  over(G, pose) { if (pose === 'z0') cbPut(G, ['.TBB.', 'TBBBB', 'BBBBBB'], 0, 10); } });
// 守塚石狐：蹲著的石像，脖子上一條紅繩；活過來是一跳一跳
CB['nsa:sfox'] = Object.assign(daQ({ fur: '#b8b4b4', still: 1, pal: { K: '#4a4654', e: '#ff5a4a', r: '#d83a34', g: '#6aa04e' } }), { draw(G, D, pose) {
  const u = pose === 'w1' || pose === 'w3' || pose === 'r1' ? -2 : 0, z = pose === 'z0'; cbPut(G, ['.aa', 'aaa', 'aa.', 'aaa', '.aa'], 1, 8 + u); cbPut(G, ['..aaaa.', '.aaaaaa', 'aaaaaaa', 'aaaaaaa', 'aa1aa1a'], 4, 10 + u);
  cbPut(G, ['.a.....a', '.aa...aa', 'gaaaaaaa', 'agaaaaaa', 'aaKKaaKK', 'aaKeaaKe', '.aaaKKa.', '..aaaa..'].map(r => (z || pose === 's0' ? r.replace(/e/g, 'K') : r)), 5, 2 + u); cbPut(G, ['rrrrrr'], 6, 10 + u); } });
// 開明獸：虎身、大小九個人頭
CB['zz:klx_kaiming'] = daQ({ fur: '#ecb04c', mat: { A: '#a8623c', B: '#f8cca4' }, pal: { K: '#2a2030', t: '#a85a2c', p: '#f0908a', y: '#ffe890' }, body: [['.aaaaaaa', 'aaaaaaaaa', 'aaaaaaaaa', 'aa111aaa.'], 2, 7], head: [['.AAAAAA.', 'AAyyyyAA', 'ABBBBBBA', 'ABBKBBKB', 'ABBKBBKB', 'ABpBKKBp', '.BBBBBB.'], 7, 5],
  tail: [[['a..', 'aa.', '.aa'], 0, 6], [['.a.', 'aa.', '.aa'], 0, 6], [['aaa'], 0, 7]], leg: { y: 11, n: 4, x: [3, 5, 9, 11], t: 2, ft: '3' }, over: cbOver([[4, 8, 't'], [4, 9, 't'], [6, 8, 't'], [6, 9, 't']]),
  back(G, pose, dy) { const f = pose === 's1' || pose === 'w1' || pose === 'w3' ? 1 : 0; DA_NINE.forEach(([x, y], i) => cbPut(G, ['AAA', 'KBK', 'BBB', '.B.', '.B.'], x, y + (i + f) % 2)); } });   // 上面一排小腦袋輪流點頭
// 陸吾：虎身、人面、九尾
CB['zz:klx_luwu'] = daQ({ fur: '#f0a83c', mat: { A: '#4a3a5c', B: '#f8cca4' }, pal: { K: '#2a2030', t: '#8a4a2c', y: '#ffe060', w: '#fff6e0', T: '#fff0c8' }, body: [['.aaaaaaa', 'aaaaaaaaa', 'aaaaaaaaa', 'aaaaaaaaa', 'aa111aaa.'], 3, 6], head: [['...yy...', '.AAyyAA.', 'AAAAAAAA', 'AABBBBBA', 'ABKKBBKK', 'ABBKBBBK', 'ABBBBBBB', '.AAKKKA.', '..AAAA..'], 7, 0],
  tail: null, leg: { y: 11, n: 4, x: [4, 6, 9, 11], t: 2, ft: '3' }, over: cbOver([[5, 7, 't'], [5, 8, 't'], [7, 7, 't'], [7, 8, 't']]),
  back(G, pose, dy) { const f = pose === 's1' || pose === 'w2' || pose === 'w3' ? 1 : 0; cbPut(G, f ? ['..T..T.', 'T.a.Ta.', 'aa.aaa.', '.aaaaaa', 'T.aaaaa', 'aaaaaa.', '..aaaa.'] : ['.T..T..', '.a..aT.', 'T.aaaa.', 'aaaaaa.', '..aaaaa', 'Taaaaa.', '..aaaa.'], 0, 2 + dy); } });
// 山君：灰黑斑紋的大貓，額上一道白
CB.bk_king = daQ({ fur: '#8c8494', mat: { A: '#f4eee8' }, pal: { K: '#2a2433', t: '#4a4258', e: '#ffc83a', w: '#ffffff', p: '#f0908a' }, body: [['..aaaaaa..', '.aaaaaaaaa', 'aaaaaaaaaa', 'aaaaaaaaaa', 'aa1111aaa.'], 1, 6], head: [['aa.....a.', 'apaaaaapa', '.aatAtaaa', 'aatAAAtaa', 'aaKKaKKaa', 'aaeKaeKaa', 'aAAApAAAt', '.AKwKwKA.', '..AAAAA..'], 6, 1],
  tail: [[['aa.', 't..', 'a..', 't..', '.a.'], 0, 3], [['.aa', 't..', 'a..', 't..', '.a.'], 0, 3], [['ata'], 0, 6]], leg: { y: 11, n: 4, x: [2, 4, 8, 10], t: 2, ft: 'A3' }, over: cbOver([[2, 7, 't'], [2, 8, 't'], [4, 6, 't'], [4, 7, 't'], [4, 8, 't'], [1, 9, 't'], [5, 10, 't']]) });

/* ----- 合獸：縫在一起的，看得見針腳 ----- */
// 亂葬坑的合獸：灰犬身、鹿角、一塊補上的褐皮、蛇尾
CB['zz:kl_chim'] = daQ({ fur: '#8a86a0', mat: { A: '#c07a48', B: '#6aa84a' }, pal: { K: '#2a2030', e: '#ffd850', h: '#f0dcb0', H: '#c8a878', w: '#fff6e0', s: '#fff0d8' }, body: [['.aaaaaaa', 'aaasAsaaa', 'aaaAAAaaa', 'aaasAsaaa', 'aa111aaa.'], 2, 6], head: [['.a..a..', '.aaaaa.', 'aaaaaaa', 'aaKeaKe', 'aaaaaaa', 'aaaaaaK', '.aawKw.'], 8, 3],
  tail: DA_SNAKET, leg: { y: 11, n: 4, x: [3, 5, 9, 11], ft: '0' }, top: daTop([[9, 2, 'H'], [9, 1, 'h'], [8, 0, 'h'], [10, 0, 'h'], [12, 2, 'H'], [12, 1, 'h'], [11, 0, 'h'], [13, 0, 'h']]) });
// 豕狼：豬身，背上又長一個狼頭，蛇尾
CB['zz:bs3_hound'] = daQ({ fur: '#98785c', mat: { A: '#8c8aa0', B: '#6aa84a' }, pal: { K: '#2a2030', e: '#ffd850', p: '#e8a49c', w: '#fff6e0', s: '#fff0d8' }, body: [['.aaaaaaaa.', 'aaaaaaaaaa', 'aaaaaaaaaa', 'aaaaaaaaaa', '.a11111aa.'], 1, 7], head: [['a...a.', 'aaaaaa', 'aaKeaa', 'aaaapp', 'aawapK', '.aawpp'], 9, 6],
  tail: DA_SNAKET, leg: { y: 11, n: 4, x: [2, 4, 8, 10], t: 2 }, over(G, pose, dx, dy) { cbPut(G, ['A..A.', 'AAAAA', 'AAKeA', 'AAAAAK', 'AAAww'].map(r => r.padEnd(6, '.')), 3, 2 + dy + (pose === 's1' ? 1 : 0)); cbPut(G, ['s.s.s'], 3, 7 + dy); } });
// 角犬：狼身鹿角、蠍子尾
const DA_STING = [[['.CC..', 'C..C.', 'r..C.', '...C.', '..C..'], 0, 2], [['CC...', 'r.C..', '..C..', '..C..', '..C..'], 0, 2], [['rCC..', '..CC.', '...C.'], 0, 4]];
CB['zz:bs3_maw'] = daQ({ fur: '#a85c44', mat: { C: '#e8784a' }, pal: { K: '#2a2030', e: '#ffd850', h: '#f0dcb0', H: '#c8a878', w: '#fff6e0', r: '#ff4a3a', s: '#fff0d8' }, body: [['..aasaa.', 'aaaaaaaaa', 'aaaasaaaa', 'aa111aaaa'], 2, 7], head: [['.a..a..', '.aaaaa.', 'aaaaaaa', 'aaKeaKe', 'aaaaaaa', 'aaaaaaK', '.aawKw.'], 8, 3],
  tail: DA_STING, leg: { y: 11, n: 4, x: [3, 5, 9, 11] }, top: daTop([[9, 2, 'H'], [9, 1, 'h'], [8, 0, 'h'], [10, 0, 'h'], [12, 2, 'H'], [12, 1, 'h'], [11, 0, 'h'], [13, 0, 'h']]) });
// 千鈞：虎身牛角、一對肉翅、蠍尾
CB['zz:bs3_qianjun'] = daQ({ fur: '#e8a03c', mat: { A: '#c0564c', C: '#a83a3c' }, pal: { K: '#2a2030', t: '#8a4a2c', e: '#ff4a3a', h: '#fff0d0', H: '#c8b490', w: '#fff6e0', r: '#ffe060', W: '#fff0d0' }, body: [['..aaaaaa..', '.aaaaaaaaa', 'aaaaaaaaaa', 'aaaaaaaaaa', 'aa1111aaa.'], 1, 6], head: [['.aataa..', 'aaataaaa', 'aaaaaaaa', 'aaKKaaKK', 'aaKeaaKe', 'aWWWWWWW', '.WKwKwK.', '..WWWW..'], 7, 3],
  tail: DA_STING, leg: { y: 11, n: 4, x: [2, 4, 8, 10], t: 2, ft: 'h' }, over(G, pose, dx, dy) { cbOver([[2, 8, 't'], [2, 9, 't'], [8, 8, 't'], [5, 10, 't']])(G, pose, 0, dy); const up = pose === 's1' || pose === 'w1' || pose === 'w3' || pose === 'a0' || pose === 'r0'; cbPut(G, up ? ['.AA...', 'AAAA..', 'AAAAA.', 'A.AAAA', '...AA.'] : ['.AAAA.', 'AAAAAA', 'A.AAAA', '...A..'], 2, (up ? 3 : 5) + dy); },
  top: daTop([[8, 3, 'H'], [7, 2, 'H'], [6, 1, 'h'], [7, 0, 'h'], [13, 3, 'H'], [14, 2, 'H'], [15, 1, 'h'], [14, 0, 'h']]) });
// 你跟門主合出來的四隻：翼狼、甲豬、蛇犬、赤角（在原本的狼、豬、狗、赤鬃豬上加一樣）
CB['zz:bs3_p_wolf'] = Object.assign({}, CB.wolf, { mat: { A: '#d87a6c' }, over(G, pose, dx, dy) { const up = pose === 's1' || pose === 'w1' || pose === 'w3' || pose[0] === 'r'; cbPut(G, up ? ['AA...', 'AAAA.', '.AAAA', '..AA.'] : ['.AAA.', 'AAAAA', '..AA.'], 4, (up ? 2 : 4) + dy); } });
CB['zz:bs3_p_boar'] = Object.assign({}, CB.boar, { own: 1, mat: { A: '#6a9a8c' }, over(G, pose, dx, dy) { cbPut(G, ['..A.A.A..', '.AAAAAAA.', 'AAAAAAAAA', 'A.A.A.A.A'], 1, 4 + dy); } });
CB['zz:bs3_p_snake'] = Object.assign({}, CB['zz:nsb_dog'], { fur: '#a08a5c', mat: { B: '#5aa84a' }, pal: { e: '#c8ff5a', w: '#fff0d0', r: '#ff5a4a' }, tail: [[['BB..', 'eB..', '.BB.', '..B.'], 0, 3], [['.BB.', '.eB.', '.B..', '..B.'], 0, 3], [['BBB.', '..BB'], 0, 5]] });
CB['zz:bs3_p_red'] = Object.assign({}, CB.redboar, { own: 1, fur: '#b84634', top: daTop([[10, 4, 'H'], [9, 3, 'H'], [9, 2, 'h'], [10, 1, 'h'], [13, 5, 'H'], [14, 4, 'h'], [14, 3, 'h'], [13, 2, 'h']]), pal: Object.assign({}, CB.redboar.pal, { h: '#fff0d0', H: '#d8b890' }) });

/* ----- 水裡的：赤鱬、鮨魚、虎蛟、陵魚、大鯢；龜與螺；蟹；蛭 ----- */
// 魚身的 D：body、head、fin [兩格]、tail [兩格]（尾巴左右擺，走是一撲一撲）、feet 有腳的
const daFish = (o) => Object.assign({ own: 1, floor: 14, draw(G, D, pose) {
  const f = cbF(pose) % 4, mv = pose[0] === 'w' || pose[0] === 'r', y = D.feet ? mv && f % 2 ? -1 : 0 : mv ? [0, -2, -1, -2][f] : 0, k = pose === 's1' || f % 2 ? 1 : 0, z = pose === 'z0', put = (p, i, dy) => p && cbPut(G, z ? daShut(p[i % p.length], D) : p[i % p.length], ...dy);
  if (D.feet) D.feet.forEach(([x, c], i) => { const u = mv && (i + f) % 2 ? 1 : 0; cbPut(G, [c + '.', c + c].slice(u), x + (mv && !u ? 1 : 0), 13 - (u ? 1 : 0) + u); });
  put(D.tail[0], k, [D.tail[1], D.tail[2] + y]); put([D.body[0]], 0, [D.body[1], D.body[2] + y]); put(D.fin && D.fin[0], k, D.fin ? [D.fin[1], D.fin[2] + y] : []);
  put([D.head[0]], 0, [D.head[1] + (pose === 'a0' ? 1 : 0), D.head[2] + y + (pose === 's1' ? 1 : 0)]);
} }, o);
const DA_FTAIL = [['AA...', '.AA..', '..AAA', '.AA..', 'AA...'], ['.....', 'AAA..', '..AAA', 'AAA..', '.....']];
CB['qk:ru'] = daFish({ fur: '#f0583c', mat: { A: '#ffa050', B: '#fcd4b0' }, pal: { K: '#2a2030', p: '#f08a80', w: '#fff0d8' }, tail: [DA_FTAIL, 0, 8], body: [['..aaaaaa..', '.aa1aa1aaa', 'aa1aa1aaaa', '.aaaaaaaa.', '..wwwwww..'], 3, 9], fin: [[['.AAA', 'AAA.'], ['AAA.', '.AAA']], 5, 7],
  head: [['.aaaaa.', 'aaBBBBB', 'aBKBBKB', 'aBKBBKB', 'aBpBBBp', '.BBKBB.', '..BBB..'], 8, 6] });
CB['qg:yi'] = daFish({ fur: '#4c9cd0', mat: { A: '#8ad4e8', B: '#b07a50', C: '#7a4c38' }, pal: { K: '#2a2030', w: '#eaf8fa', p: '#f0a0a0' }, tail: [DA_FTAIL, 0, 8], body: [['..aaaaaa..', '.aa1aa1aaa', 'aa1aa1aaaa', '.aaaaaaaa.', '..wwwwww..'], 3, 9], fin: [[['.AAA', 'AAA.'], ['AAA.', '.AAA']], 4, 7],
  head: [['CC...CC', 'CBBBBBC', 'CBKBBKB', 'CBKBBKB', '.BBwwwK', '.BBwwww', '..Bppw.'], 8, 5] });
CB['gy2:jiao'] = daFish({ fur: '#38a898', mat: { A: '#6adcb8', B: '#f0a83c' }, pal: { K: '#3a2420', w: '#fff4dc', p: '#e8787a', e: '#2a2030' }, tail: [[['aa....', '.aa...', '..aa..', 'a..aa.', '.aaaaa', '..aa..'], ['.aa...', 'aa....', '.aa...', '..aa..', '.aaaaa', '..aa..']], 0, 6], body: [['..aaaaaa.', '.a1aa1aaa', 'a1aa1aaaa', 'aaaaaaaaa', '.wwwwww..'], 4, 8], fin: [[['.AAA', 'AAA.'], ['AAA.', '.AAA']], 5, 6], feet: [[5, '3'], [10, '3']],
  head: [['BB...BB', 'BBKBKBB', 'BBKBKBB', 'BBeBBeB', 'BBeBBeB', 'BwwpwwB', '.wwKww.'], 8, 4] });
CB['hs2:ling'] = daFish({ fur: '#3c8c98', mat: { A: '#7ad0c8', B: '#f4d4b8', C: '#34506c' }, pal: { K: '#2a2030', w: '#eaf8f0', p: '#f0908a', s: '#f0c8a8' }, tail: [DA_FTAIL, 0, 7], body: [['..aaaaaa.', '.aa1aa1aa', 'aa1aa1aaa', 'aaaaaaaaa', '.wwwwww..'], 3, 8], fin: [[['.AA', 'AA.'], ['AA.', '.AA']], 5, 6], feet: [[4, 's'], [7, 's'], [11, 's']],
  head: [['.CCCCC.', 'CCCCCCC', 'CCBBBBB', 'CBKBBKB', 'CBKBBKB', 'CBpBBBp', 'C.BKKB.'], 8, 3] });
CB['dsx:ni'] = Object.assign({ own: 1, floor: 14, fur: '#8c6c54', mat: { A: '#d8b08c' }, pal: { K: '#2a2030', s: '#5c4440', p: '#f08a80', w: '#fff0d8' }, draw(G, D, pose) {   // 大鯢：扁扁一條、大嘴、短手短腳，嘴一張一合
  const f = cbF(pose), mv = pose[0] === 'w' || pose[0] === 'r', o = pose === 's1' || pose === 'a0' ? 1 : 0;
  cbPut(G, f % 2 ? ['aa...', 'aaaa.', '.aaaa', '..aaa'] : ['.....', 'aaaa.', 'aaaaa', '.aaaa'], 0, 9); cbPut(G, ['..aasaaa.', '.aasaaaaa', 'aaaaasaaa', 'aaaaaaaaa', '.AAAAAAA.'], 3, 8);
  [[4, 0], [10, 1]].forEach(([x, i]) => cbPut(G, ['aa', 'a3'], x + (mv ? (f + i) % 2 ? 1 : -1 : 0), 13)); cbPut(G, ['.aaaaaa.', 'aaKaaaKa', 'aaKaaaKa', 'aaaaaaaa'], 8, 6 - o); if (o) cbPut(G, ['KpppppK'], 8, 9); cbPut(G, ['AAAAAAA', '.AAAAA.'], 8, 10); if (!o) cbPut(G, ['1KKKKK1'], 8, 9); } });
// 龜 D：shell [列, x, y]、head [列, x, y]、tail、feet 幾隻腳的 x、foot 腳的字
const daTurtle = (o) => Object.assign({ own: 1, floor: 14, draw(G, D, pose) {
  const f = cbF(pose), mv = pose[0] === 'w' || pose[0] === 'r', z = pose === 'z0', b = mv && f % 2 ? -1 : 0, tl = D.tail; if (tl) cbPut(G, tl[0][pose === 's1' || f > 1 && mv ? 1 : 0], tl[1], tl[2]);
  if (!z) cbPut(G, D.head[0], D.head[1] + (pose === 'a0' ? -1 : 0), D.head[2] + b + (pose === 's1' ? 1 : 0)); else cbPut(G, D.head[0].slice(0, 5).map(r => r.replace(/[eK]/g, D.foot)), D.head[1] - 2, 9);
  if (!z) D.feet.forEach((x, i) => { const u = mv && (i + (f >> 1)) % 2 && !(f % 2) ? 1 : 0; cbPut(G, [D.foot + D.foot, D.foot + D.foot, D.foot + D.foot].slice(u), x + (mv && !u ? 1 : 0), 12); });
  cbPut(G, D.shell[0], D.shell[1], D.shell[2] + (z ? 15 - D.shell[2] - D.shell[0].length : b)); } }, o);
const DA_SHELL = ['...aaaaa..', '.aa1aa1aa.', 'aa1aaa1aaa', 'a1aaaaa1aa', '1aa1aa1aa1', 'BBBBBBBBBB'];
CB['zy:turtle'] = daTurtle({ fur: '#5c9c4c', mat: { A: '#c8a05c', B: '#e8d090', C: '#8a6a44' }, pal: { K: '#2a2030', y: '#ffb83a', Y: '#d8842c' }, shell: [DA_SHELL, 2, 7], foot: 'A', feet: [3, 9], tail: [[['A..', '.A.', '.AA'], ['.A.', '.A.', '.AA']], 0, 9],
  head: [['.AAA..', 'AAAAA.', 'AAKAyy', 'AAAAYy', '.AAA..', '.AA...'], 10, 4] });   // 旋龜：鳥首虺尾
CB['ss3:turtle'] = daTurtle({ fur: '#d0a868', mat: { A: '#94a86c', B: '#f4e4b8' }, pal: { K: '#2a2030', p: '#e88a80' }, shell: [DA_SHELL, 2, 7], foot: 'A', feet: [2, 6, 10], head: [['.AAAA.', 'AAAAAA', 'AAKAAK', 'AAAAAA', '.AKKA.', '.AA...'], 10, 6] });
CB['zz:nsb_turtle'] = daTurtle({ fur: '#4c8c5c', mat: { A: '#d8a850', B: '#f0d890', C: '#f0f8f0' }, pal: { K: '#2a2030', e: '#ff4a3a', y: '#ffcf4a', Y: '#d8842c', s: '#d8ccc0' }, shell: [['...s..aas.', '..aaa1aaa.', '.aa1aaa1aa', 'aa1aaaa1aa', 'a1aaaaaa1a', 'aa1aaa1aaa', '1aa111aa11', 'BBBBBBBBBB'], 1, 5], foot: 'A', feet: [1, 5, 9], tail: [[['A.', 'A.', 'AA'], ['.A', 'A.', 'AA']], 0, 9],
  head: [['.y.y.y.', '.AAAAA.', 'AAAAAAA', 'AAKKAyy', 'AAKeAYy', 'AAAAA..', '.AAA...', '.AAA...'], 9, 1] });
CB['dsx:snail'] = Object.assign({ own: 1, floor: 14, fur: '#d8b484', mat: { A: '#8ab4a0' }, pal: { K: '#2a2030', s: '#8a5c44', p: '#f0a090' }, draw(G, D, pose) {   // 洞螺：大螺殼、兩根眼柄；走是身子一伸一縮，睡縮進殼裡
  const f = cbF(pose), mv = pose[0] === 'w' || pose[0] === 'r', l = mv ? [0, 1, 1, 0][f] : 0, z = pose === 'z0', d = pose === 's1' ? 1 : 0; if (!z) { cbPut(G, ['AAAAAAAAAAAA'.slice(0, 11 + l), 'AAAAAAAAAAAAA'.slice(0, 12 + l)], 2, 13); cbPut(G, ['A..A', 'K..K', 'A..A', 'AAAA', 'AAKA', 'AAAA'], 11 + l, 7 + d); if (d) cbPut(G, ['AAAA'], 11, 13); }
  cbPut(G, ['...aaaa...', '.aaaaaaaa.', 'aaassssaaa', 'aasaaaasaa', 'aasassasaa', 'aasaasasaa', 'aassaasaaa', '.aaassaaa.', '..aaaaaa..'], 1, 5 + (z ? 1 : 0)); } });

CB['ss3:crab'] = Object.assign({ own: 1, floor: 14, fur: '#f4ece8', mat: { A: '#e8b4a8' }, pal: { K: '#2a2030', 0: '#a08a94' }, draw(G, D, pose) {   // 白殼海蟹：橫著走，兩隻大螯一開一合
  const f = cbF(pose), mv = pose[0] === 'w' || pose[0] === 'r', o = pose === 's1' || pose === 'a0' || f % 2, up = pose === 'a0' ? -2 : 0, z = pose === 'z0' ? 1 : 0;
  for (let i = 0; i < 3; i++) for (const s of [0, 1]) { const u = mv ? (i + s + f) % 2 : 0, x = s ? 10 + i * 1.5 | 0 : 5 - i * 1.5 | 0; cbSet(G, x, 12, 'A2'); cbSet(G, x + (s ? 1 : -1), 13 - u, 'A2'); if (!u && !z) cbSet(G, x + (s ? 1 : -1), 14, 'A1'); }
  cbPut(G, ['..aaaaaa..', '.aaaaaaaa.', z ? 'aaaaaaaaaa' : 'aaaKaaKaaa', 'aaaKaaKaaa', '.AAAAAAAA.'], 3, 8 + z);
  for (const s of [0, 1]) { const c = o ? ['a.a', 'aaa', '.a.', '.AA'] : ['.a.', 'aaa', 'aa.', '.AA']; cbPut(G, s ? c.map(r => [...r].reverse().join('')) : c, s ? 12 : 1, 5 + up / 2 + z * 3); } } });
CB['hs2:leech'] = Object.assign({}, CB.leech, { own: 1, fur: '#3c5468', pal: { y: '#7ac8c0', r: '#e85a4a', R: '#8a2a2a' } });

/* ----- 鳥 D：tail、body、wing [收著, 張開上, 張開下]、head、legs [x…]（腳的字 legc）；走是一跳一跳 ----- */
const DA_WING = [[['AAAAA', '.AAAA', '..AAA'], 3, 8], [['AA....', 'AAAA..', '.AAAA.', '.AAAAA', '..AAAA'], 1, 3], [['.AAAAA', 'AAAAA.', 'AAAA..', 'AA....'], 1, 9]];
const daBird = (o) => Object.assign({ own: 1, floor: 14, draw(G, D, pose) {
  const hop = pose === 'w1' || pose === 'w3' || pose[0] === 'r' ? (D.head[2] < 1 ? 1 : 2) : 0, z = pose === 'z0', y = z ? 2 : -hop, W = D.wing || DA_WING, wi = pose === 'a0' || pose === 'r0' || pose === 'w1' ? 1 : pose === 'r1' || pose === 'w3' ? 2 : 0, L = D.legs, c = D.legc || 'y';
  if (D.tail) cbPut(G, D.tail[0], D.tail[1], D.tail[2] + y);
  if (!z) for (const x of L) { for (let i = D.ly || 12; i < 14 - (hop ? 1 : 0); i++) cbSet(G, x, i + y, c); cbSet(G, x + (hop ? -1 : 0), 14 + y - (hop ? 1 : 0), c); if (!hop) cbSet(G, x + 1, 14, c); }
  cbPut(G, D.body[0], D.body[1], D.body[2] + y); if (D.over) D.over(G, pose, 0, y);
  cbPut(G, W[wi][0], W[wi][1], W[wi][2] + y + (D.wy || 0));
  const h = D.head; cbPut(G, z ? daShut(h[0], D) : h[0], h[1] + (pose === 'w0' || pose === 'w2' ? 1 : 0), h[2] + y + (pose === 's1' ? 1 : 0));
} }, o);
const DA_BB = [['..aaaaaa.', '.aaaaaaaa', 'aaaaaaaaa', '.aaaaaaa.', '..aaaaa..'], 3, 8];
CB['yzu:bifang'] = daBird({ fur: '#3c9cc0', mat: { A: '#2c6ca0', B: '#ff7a3a' }, pal: { K: '#2a2030', w: '#fff8ec', r: '#ec4434', y: '#ffd850' }, legs: [7], legc: 'r', ly: 12, tail: [['B...', 'yB..', 'BBB.', '.BBB'], 0, 5], body: [['..aaaaa..', '.aaraaaaa', 'aaaaaraaa', '.raaaaaa.', '..aaaaa..'], 3, 7], wy: -1,
  head: [['.r.r.....', '.aaaa....', 'aaaaaa...', 'aaaKaawww', 'aaaKaaww.', '.aaaa....', '.aaa.....', '.aaa.....'], 7, 0] });   // 畢方：一隻腳、青身赤紋、白喙
CB['yzu:gudiao'] = daBird({ fur: '#a8703c', mat: { A: '#7a4a34' }, pal: { K: '#2a2030', e: '#ffd850', y: '#ffc040', Y: '#e09028', h: '#fff0d0', w: '#fff0d0' }, legs: [5, 9], tail: [['aa..', '.aaa', '..aa'], 0, 9], body: [['..aaaaaaa', '.aaaaaaaa', 'aaaaaaaww', '.aaaaaww.', '..aaaaa..'], 3, 8],
  head: [['.h....', 'hh....', '.aaaa.', 'aaaaaa', 'aKKaKK', 'aaKaaK', 'aaayyy', '.aaaYy'], 8, 1] });   // 蠱雕：頭上有角
CB['gy2:diao'] = daBird({ fur: '#7c5440', mat: { A: '#54384a' }, pal: { K: '#2a2030', w: '#fff8ec', W: '#d8ccc4', y: '#ffc040', Y: '#e09028' }, legs: [5, 9], tail: [['aa..', 'aaaa', '..aa'], 0, 9], body: DA_BB, head: [['.wwww..', 'wwwwww.', 'wKKwKKw', 'wwKwwKw', 'wwwyyyW', 'WwwwYy.', '.WWWW..'], 7, 2] });
CB['gy2:qu'] = daBird({ fur: '#a89c98', mat: { A: '#74707c', B: '#f8d0a8' }, pal: { K: '#2a2030', w: '#ffffff', y: '#ffb040', p: '#f0908a' }, legs: [4, 7, 10], tail: [['aa..', 'aaaa', '..aa'], 0, 9], body: DA_BB, head: [['.wwwww.', 'wwwwwww', 'wBBBBBB', 'wBKBBKB', 'wBKBBKB', 'wpBKKBp', '.BBBBB.'], 7, 2] });   // 瞿如：白首人面、三足
CB['sw3:chi'] = daBird({ fur: '#5c5874', mat: { A: '#403c5c' }, pal: { K: '#2a2030', e: '#ffd850', y: '#ffb040', w: '#c8c0d8' }, legs: [3, 7, 11], tail: [['A...', 'AA..', '.AA.', 'AAAA', '..AA'], 0, 6], body: [['.aaa.aaa.aaa', 'aaaaaaaaaaaa', 'aaaaaaaaaaaa', 'aa1aaa1aaaaa', '.aa1.aa1.aa.'], 2, 8], head: [['.aaaa..', 'aaaaaa.', 'aaKeaaa', 'aaKKayy', 'aaaaay.', '.aaaa..'], 8, 3] });   // 鴟：一個頭、三個身子
CB['zz:klx_chick'] = daBird({ fur: '#8c88a8', mat: { A: '#6a6688' }, pal: { K: '#2a2030', w: '#ffffff', y: '#ffb040' }, legs: [6, 9], ly: 13, wing: [[['AAA', '.AA'], 3, 10], [['A..', 'AA.', '.AA'], 2, 8], [['.AA', 'AA.', 'A..'], 2, 11]], body: [['.aaaaaa.', 'aaaaaaaa', 'aaaaaaaa', '.awwwwa.'], 4, 9], head: [['..a.a...', '.aaaaaa.', 'aaaaaaaa', 'aawKaawK', 'aaKKaaKK', 'aaaayyaa'], 4, 4] });   // 幼鴟：一團絨毛
CB['zz:klx_chiwang'] = daBird({ fur: '#565478', mat: { A: '#3a3860', B: '#e8b840' }, pal: { K: '#1c1830', e: '#ff4a3a', y: '#ffc040', Y: '#e09028', w: '#c8c0e0' }, legs: [3, 7, 11], tail: null, body: [['.aaa.aaa.aaa.', 'aaaaaaaaaaaaa', 'awaaawaaawaaa', 'aawaaawaaawaa', 'aaaaaaaaaaaaa', '.aaa.aaa.aaa.'], 1, 7], wing: [[['AA', 'AA', 'AA', '.A'], 0, 8], [['AA...', 'AAA..', '.AAA.', '.AAAA'], 0, 3], [['.AA', 'AAA', 'AA.', 'A..'], 0, 10]],
  head: [['B..B..B.', 'BBBBBBB.', 'aaaaaaaa', 'aKKKaKKK', 'aaeKaaeK', 'aaaayyya', '.aaaaYy.', '..aaaa..'], 5, 0] });   // 三身鴟王：戴冠
CB.rooster = daBird({ fur: '#f0b83c', mat: { A: '#c8682c', B: '#3a9c7c' }, pal: { r: '#ec3c34', R: '#a82438', y: '#ffa030', K: '#2a2030', w: '#fff4d0', e: '#d8302c' }, legs: [6, 9], tail: [['.BBB..', 'BB.BB.', 'B.rrB.', '.rr.rr', 'BB.BBB', '..BBB.'], 0, 3], body: [['aa.....aa', 'aaaaaaaaa', 'aaaaaaaaa', '.aaaaaaa.', '..aaaaa..'], 3, 7], wy: -1,
  head: [['.r.r.r.', '.rrrrr.', '.aaaaa.', 'aaKKaKK', 'aawKawK', 'aaaayyy', 'aaarry.', 'aaarr..'], 7, 0] });   // 酉神殘影：大冠大尾的公雞

/* ----- 一格裡好幾隻的 D.swarm(G, i 第幾格, a 盯上人)；四格一輪，各自錯開 ----- */
const daSwarm = (o) => Object.assign({ own: 1, floor: 14, loop: 150, draw(G, D, pose) { D.swarm(G, cbF(pose) % 4, pose); } }, o);
const DA_AT5 = [[1, 3], [7, 1], [11, 6], [5, 7], [1, 11], [9, 12]], daBuzz = (x, y, i, f) => [x + [0, 1, 1, 0][(i * 3 + f) % 4], y + [0, 0, -1, -1][(i + f) % 4]];   // 六隻的位置（中間留得下外框）；各自繞一小圈
CB['zz:gu'] = daSwarm({ fur: '#5c4a78', fly: 1, pal: { e: '#b8ff5a', g: '#8ae04a', w: '#d8e0f0', W: '#a8b0d0' }, swarm(G, f) { DA_AT5.forEach(([x, y], i) => cbPut(G, (i + f) % 2 ? ['w.w', '3ae', '.1.'] : ['...', 'wae', '.1.'], ...daBuzz(x, y, i, f))); } });
CB['zy:bees'] = daSwarm({ fur: '#f4b834', fly: 1, loop: 110, pal: { K: '#3a2430', w: '#f4fbff', W: '#b8d8e8' }, swarm(G, f) { DA_AT5.forEach(([x, y], i) => cbPut(G, (i + f) % 2 ? ['.wW.', 'a1aK', '.1a.'] : ['wW..', 'a1aK', '.1a.'], ...daBuzz(x, y, i, f))); } });
CB['zz:gc_swarm'] = daSwarm({ fur: '#e8cc3c', loop: 240, pal: { K: '#4a3a20', g: '#f8ffb0' }, swarm(G, f) { [[1, 5], [9, 4], [5, 9], [0, 13], [10, 13]].forEach(([x, y], i) => { const s = (i + f) % 4; cbPut(G, s === 1 ? ['.33.', '3aaK', '1..1'] : s === 3 ? ['.....', '2aaaK', '1.1.1'] : ['.....', '3aaaK', '.1.1.'], x, y - 1); if (s === 1) cbSet(G, x + 1, y - 3, '*g'); }); } });
CB['hs2:crab'] = daSwarm({ fur: '#e8643c', loop: 180, pal: { K: '#2a2030', p: '#ffb088' }, swarm(G, f) { [[1, 3], [9, 4], [1, 10], [9, 11]].forEach(([x, y], i) => { const s = (i + f) % 4, d = [0, 1, 1, 0][s]; cbPut(G, s % 2 ? ['p...p', 'aaaaa', 'aKaKa', '1...1'] : ['p...p', 'aaaaa', 'aKaKa', '.1.1.'], x + d, y); }); } });
CB['qg:birds'] = daSwarm({ fur: '#d8904c', fly: 1, loop: 130, pal: { K: '#3a2a30', w: '#fff0d0', W: '#c8b08c', l: '#6ae0d0' }, swarm(G, f) { [[1, 1], [9, 2], [1, 8], [9, 9]].forEach(([x, y], i) => cbPut(G, (i + f) % 4 < 2 ? ['.w...', '.ww..', 'aaaal', '.11..'] : ['.....', 'aaaal', '.ww..', '.W...'], x + ((i + f) % 4 === 1 ? 1 : 0), y + ((i + f) % 2))); } });
CB['ss3:gull'] = daSwarm({ fur: '#f4f4f8', fly: 1, loop: 150, pal: { K: '#4a5a78', y: '#ffb040', g: '#a8b4c8' }, swarm(G, f) { [[-1, 0], [7, 5], [-1, 10]].forEach(([x, y], i) => cbPut(G, [['gg...gg.', '.gg.gg..', '..aaaKa.', '..aaaaay', '...aa...'], ['........', 'ggg.ggg.', '..aaaKa.', '..aaaaay', '...aa...'], ['........', '...aaaa.', 'ggaaaKay', '.gg.gga.', '.g...g..'], ['........', 'ggg.ggg.', '..aaaKa.', '..aaaaay', '...aa...']][(i + f) % 4], x, y + ((i + f) % 4 === 2 ? -1 : 0))); } });
CB['bsx:louse'] = daSwarm({ fur: '#d0ecfa', out: '#34588c', loop: 170, pal: { K: '#2a4a78', w: '#ffffff', b: '#8ac0e8' }, swarm(G, f) { DA_AT5.forEach(([x, y], i) => { const s = (i + f) % 4; cbPut(G, s === 1 ? ['.w..', 'waaK', '.bb.'] : s === 3 ? ['....', 'waaK', 'b..b'] : ['.w..', 'aaaK', 'b.b.'], x, y - (s === 1 ? 1 : 0)); }); } });
CB['bsx:rats'] = daSwarm({ fur: '#6c5a74', loop: 160, pal: { e: '#ff5a4a', p: '#f0a0a8' }, swarm(G, f) { [[0, 3], [9, 2], [4, 7], [0, 12], [9, 11]].forEach(([x, y], i) => { const s = (i + f) % 4; cbPut(G, [s < 2 ? 'p...pa.' : '....pa.', s < 2 ? '.paaaea' : 'ppaaaea', s % 2 ? '..1..1.' : '...11..'].map(r => r.slice(1)), x, y - (s === 1 ? 1 : 0)); }); } });
CB['dsx:leech'] = daSwarm({ fur: '#5c7048', loop: 260, pal: { r: '#f05a4a', y: '#c8d860' }, swarm(G, f) { [[1, 4], [9, 6], [2, 9], [9, 12]].forEach(([x, y], i) => { const s = (i + f) % 4; cbPut(G, s === 0 ? ['......', '3ayayr'] : s === 2 ? ['..33..', '.aayr.'] : ['.33...', 'aa.yar'], x + (s === 2 ? 1 : 0), y - 1); }); } });
CB['hwx:bits'] = daSwarm({ own: 1, fur: '#ece4da', loop: 300, mat: { B: '#8c94ac', C: '#e0a48c' }, pal: { K: '#4a4458', l: '#4ad8c8' }, swarm(G, f) { const j = (i) => (i + f) % 4 === 1 ? -1 : 0; cbPut(G, ['.aaa', 'aaKl', 'aaaa', '.aa.'], 6, 7 + j(0)); cbPut(G, ['BB.', 'BKB', '.BB'], 11, 11 + j(1)); cbPut(G, ['aa..', '.aa.', '..aa'], 1, 11 + j(2)); cbPut(G, ['CC', 'CC', 'C.'], 2, 6 + j(3)); cbPut(G, ['aa', 'aa'], 7, 13 + j(2)); } });

/* ----- 蟲與其餘：欽原、發條蜂、沉淵祭蛇、弩機、母池之物 ----- */
const DA_BEE = (o) => Object.assign({ own: 1, floor: 14, fly: 1, draw(G, D, pose) {   // 一隻胖蜂：翅膀拍四格
  const f = cbF(pose) % 4, y = [0, 1, 1, 0][f]; cbPut(G, f % 2 ? ['.......', 'ww...ww', '.wwWww.', '..wWw..'] : ['.ww.ww.', '.wW.Ww.', '..wWw..', '..wWw..'], 3, 2 + y);
  cbPut(G, ['K....', '.1...'], 0, 10 + y); cbPut(G, D.rows, 1, 6 + y); cbPut(G, ['K..K'], 10, 5 + y); } }, o);
CB['zz:kl_qin'] = DA_BEE({ fur: '#f8bc34', pal: { K: '#3a2430', w: '#eefaff', W: '#a8d8e8', p: '#f08a70', s: '#4a2c38' }, rows: ['...aasaaaa..', '.aasaasaaaa.', 'aasaasaaKaaK', 'aasaasaaKaaK', '.asaasaaapp.', '...asaaaaa..'] });
CB['hwx:bee'] = DA_BEE({ fur: '#e09a4c', mat: { C: '#8c5c3c' }, pal: { K: '#3a2a30', w: '#d8f4f8', W: '#8ab8c8', l: '#6ae0d0', L: '#e8fffa', s: '#8c5c3c', B: '#ffd070' }, rows: ['...aasaaaa..', '.aasaasaKKK.', 'aasaasaaKlLK', 'aasaasaaKllK', '.asaasaaKKK.', '...asaaaaa..'] });
CB.serpent = cbSnake({ fur: '#8c3448', pal: { b: '#f0a83c', e: '#ffe070', t: '#ff8a7a', h: '#f0dcb0', w: '#fff6e0' } });
{ const D0 = CB.serpent.draw; CB.serpent.draw = function (G, D, pose) {   // 比別的蛇大一號的頭：張開的頸子、兩隻小角
  D0(G, D, pose); const mv = pose[0] === 'w' || pose[0] === 'r', H = ['h....h.', '.aaaaa.', 'aaaaaaa', 'aaKKaKK', 'aaKeaKe', 'aaaaaaa', '.awaaw.'];
  if (pose === 'z0') return cbPut(G, daShut(H, D), 8, 7); if (mv) return cbPut(G, H, 9, 5 + cbF(pose) % 2);
  cbPut(G, ['b2222b', '.b22b.', '.222..'], 6, 8); cbPut(G, H, 6, pose === 's1' ? 2 : 1); if (pose !== 's1') cbSet(G, 13, 7, 't'); }; }
CB['hwx:xbow'] = Object.assign({ own: 1, floor: 14, fur: '#c8925c', mat: { A: '#8c5c3c', B: '#e09a4c', C: '#5c6478' }, pal: { K: '#3a2a30', l: '#ff7a3a', L: '#ffe070', S: '#f0f4f8', s: '#c8c0b0' }, draw(G, D, pose) {   // 弩機：三隻腳架、一隻鏡眼，走起來架子左右晃
  const f = cbF(pose), mv = pose[0] === 'w' || pose[0] === 'r', b = mv && f % 2 ? -1 : pose === 's1' ? 1 : 0, pull = pose === 'a0' ? -2 : 0, d = mv ? [1, 0, -1, 0][f] : 0;
  [[4, -1], [7, 0], [10, 1]].forEach(([x, s]) => { for (let y = 11; y < 15; y++) { const xx = x + Math.round(s * (y - 10) / 2) + (y > 12 ? d : 0); cbSet(G, xx, y, 'A3'); cbSet(G, xx + 1, y, 'A1'); } });
  cbPut(G, ['.aaaaaa.', 'aaaKKKaa', 'BBBKlLBB', 'aaaKllaa', '.aaKKKa.'], 3, 7 + b); cbPut(G, ['aaaaaaaaaaaa'], 2, 6 + b); cbPut(G, ['SSSSSSSSSCC'.slice(0, 11)].map(r => [...r].reverse().join('')), 4 + pull, 5 + b);
  cbPut(G, ['CC.', '.CC', '..C', '..C', '.CC', 'CC.'], 10, 2 + b); for (let i = 0; i < 3; i++) { cbSet(G, 9 + pull / 2 - i, 3 + b + (i > 1 ? 1 : 0), '*s'); } } });
CB['zz:gc_thing'] = Object.assign({ own: 1, floor: 14, fur: '#5ca45c', mat: { A: '#a8488c', B: '#8ce04a' }, pal: { K: '#3a1838', e: '#ffe860', w: '#fffbe8', p: '#f07a9c', u: '#c8ff7a' }, draw(G, D, pose) {   // 母池之物：池裡冒出來的一張大嘴，三隻眼柄、嘴一張一合
  const f = cbF(pose), o = pose === 's1' || pose === 'a0' || f % 2 ? 1 : 0, z = pose === 'z0';
  [[3, 1], [7, 0], [11, 1]].forEach(([x, y], i) => { const d = (i + f + o) % 2; cbPut(G, z ? ['...', '000', '.a.', '.a.'] : ['aaa', 'aeK', '.a.', '.a.'], x, y + d); });
  cbPut(G, ['..aaaaaaaa..', '.aaaaaaaaaa.', 'aaaaaaaaaaaa', 'aaaaaaaaaaaa', 'aaaaaaaaaaaa', 'aaaaaaaaaaaa', 'aaaaaaaaaaaa', '.a1a11a11a1.'], 2, 5); cbPut(G, z ? ['KKKKKKKK'] : o ? ['.KwKwKwK.', 'KKppppKKK', 'KppppppKK', 'KKppppKKK', '.wKwKwKw.'] : ['KwKwKwKwK', 'KKppppKKK', 'wKwKwKwKw'], 3, z ? 9 : o ? 7 : 8);
  cbPut(G, ['A..AA...AA..A', 'AAAAAAAAAAAAA'], 1, 13); for (const [x, y] of o ? [[1, 6], [14, 4]] : [[1, 4], [14, 7]]) cbSet(G, x, y, '*u'); } });

const CB_FLD = ['zz', 'qk', 'ds', 'yzu', 'fsg', 'sw3', 'nsa', 'bsx', 'gy2', 'hs2', 'hwx', 'dsx', 'qg', 'ss3', 'zy', 'dh', 'mist'];
const cbKey = (l) => { if (l.spr && l.spr !== 'nsa') return l.spr; const f = CB_FLD.find(k => l[k]); return f ? f + ':' + l[f] : ''; };
const cbOf = (l) => (l ? CB[cbKey(l)] : undefined);
const CB_C = new Map();
function cbImg(look, pose) {
  const k0 = cbKey(look), D = CB[k0]; if (!D) return null;
  const fur = D.own ? D.fur : look.fur || D.fur, key = k0 + fur + pose; let c = CB_C.get(key); if (c) return c;
  const r = cbRamp(fur), G = cbNew(16, 16); G.mat = D.mat; (D.draw || cbQuad)(G, D, pose);
  const mat = {}; for (const m in D.mat) cbRamp(D.mat[m]).forEach((h, i) => { mat[m + i] = h; });
  c = cbPaint(G, Object.assign(mat, { 0: r[0], 1: r[1], 2: r[2], 3: r[3], 4: r[4], e: CB_EYE, k: CB_EYE, K: OUT, w: '#f4efe4', W: '#cfc8c4' }, D.pal), D.out || OUT);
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
  if (D.loop) return 'w' + (((now + sd * 7) / (e.aw ? D.loop * .6 : D.loop) | 0) % 4);   // 一群小的：站著走著都在動
  if (D.still && !hot) return 's0';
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
  const look = e !== P && !e.down && (e.k === 'mon' || e.k === 'ani' || (e.k === 'npc' && e.st !== 's')) ? eLook(e) : null, L = look && cbLook(look), D = L && cbOf(L);
  if (!D) return DE0(e, p, now);
  if (e._seed === undefined) e._seed = Math.random() * 1000;
  const sx = Math.round(p[0] * 16 - camx), sy = Math.round(p[1] * 16 - camy), dy = sy - 3 - Math.round(p[2]) - (D.fly ? 3 : 0);
  seeRing(e, sx, sy, now);
  const fl = FLASH.get(e.id), left = e.fx < 0, [x0, w] = cbShadow(L, D), xs = sx + (left ? 16 - x0 - w : x0);
  R(vg, 'rgba(20,16,30,.28)', xs, sy + 13, w, 1); R(vg, 'rgba(20,16,30,.28)', xs + 1, sy + 12, w - 2, 1); R(vg, 'rgba(20,16,30,.28)', xs + 1, sy + 14, w - 2, 1);
  if (fl) { if (fl < now) FLASH.delete(e.id); else if (((now / 55) | 0) % 2) return; }
  vg.save(); if (left) { vg.translate(sx + 16, dy); vg.scale(-1, 1); } else vg.translate(sx, dy);
  vg.drawImage(cbImg(L, cbPoseOf(e, look, D, now)), 0, 0, 16, 16); vg.restore();
  if (e.follow) R(vg, '#8fd07f', sx + 7, dy - 4, 2, 2);   // 以下頭上的記號照 render.js drawEnt
  else if (e.k !== 'mon' && e.st === 'h') { R(vg, '#ff5a4a', sx + 7, dy - 7, 2, 4); R(vg, '#ff5a4a', sx + 7, dy - 2, 2, 1); }
  else if (e.st === 'f') R(vg, '#f2b441', sx + 7, dy - 4, 2, 2);
  if (e.k === 'mon') { foeMarks(e, sx, dy, now); seeBang(e, sx, dy, now); return; }
  actMarks(e, sx, dy, now);
  if (e.hp < e.mhp && e.st !== 's') { R(vg, '#0d141a', sx + 2, sy + 17, 12, 2); R(vg, e.hp / e.mhp > .4 ? '#8fd07f' : '#ee6a5c', sx + 2, sy + 17, Math.max(1, Math.round(12 * e.hp / e.mhp)), 2); }
}; }
