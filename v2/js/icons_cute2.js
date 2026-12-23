'use strict';
/* V2-7B 道具圖示（二）：兵器、防具、工具、材料、雜物、書信、寶物、坐騎與寵物用品、種子（第 47 批，「可愛」：圓、亮、乾淨）。
 * EBI[物品 id] = (g) => 在 16×16 的畫布上畫。外框由 ccL（art_land2.js）沿剪影自動描，所以主體畫在 1–14 格內。
 * 顏色用 CCT／DDT 的五階色（0 最暗 … 4 最亮），光從左上。品級、數量、詞綴的角標是別的程式疊的，不畫進圖裡。
 * 第一次要用才畫，畫一次就快取。同時登記進 ICON_FIX，tests/icons.js 與 iconsheet.js 照樣查得到。
 * 不畫：吃的、藥、藥草、魚、肉（icons_cute1.js）；活的東西、人形的東西；麻布袋與帳頁。 */
const EBI = {};
{
const C = CCT, D = DDT, W = '#fff8ec', K = '#3a3044', RED = '#e0483a', GOLD = '#ffd75a';
const T = {
  fe: ramp('#a3adc2'), dfe: ramp('#6c7488'), cu: ramp('#d8763e'), bz: ramp('#c89040'), au: ramp('#eab83c'), bone: ramp('#e6dcc0'), jade: ramp('#62b88a'), wj: ramp('#cfe0d4'),
  red: ramp('#d0463a'), blue: ramp('#4f82c4'), navy: ramp('#465688'), green: ramp('#5f9e52'), pur: ramp('#8c66b8'), blk: ramp('#565068'), wht: ramp('#e8e4e0'), paper: ramp('#f0e2bc'), yel: ramp('#f0cc58'),
  lea: ramp('#a86c40'), dlea: ramp('#7c4e34'), tan: ramp('#d0a470'), wood: ramp('#b57c48'), dwd: ramp('#855636'), bam: ramp('#c4b450'), gbam: ramp('#7eac50'), clay: ramp('#c0744a'), ice: ramp('#9cd4ee'), teal: ramp('#4aa098'), rust: ramp('#b06a42'), coal: ramp('#4c4a5c'), stone: ramp('#9c9aaa'), pink: ramp('#e890a8')
};
// 字母格 → 顏色：0–4 第一組五階、a–e 第二組、p–t 第三組，其餘固定
const FIX = { '#': OUT, W, K, R: RED, Y: GOLD, G: '#74c45c', B: '#5c9ce4', O: '#f08a3a', C: '#94ecdc', P: '#a878dc', T: '#8a7a70' };
function pal(A, B, E) { const p = Object.assign({}, FIX); [[A, '01234'], [B, 'abcde'], [E, 'pqrst']].forEach(([t, s]) => { if (t) for (let i = 0; i < 5; i++) p[s[i]] = t[i]; }); return p; }
// 一張字母格，置中（x、y 可以指定），自動描框
const px = (q, rows, P, x = (16 - rows[0].length) >> 1, y = (16 - rows.length) >> 1) => PX(q, rows, P, x, y);
const G = (rows, A, B, E, x, y) => (g) => ccL(g, (q) => px(q, rows, pal(A, B, E), x, y));
// 疊在圖上的小花樣（不描框）
const on = (f, rows, x, y, P = FIX) => (g) => { f(g); PX(g, rows, P, x, y); };
const dot = (g, c, ...xy) => { for (let i = 0; i < xy.length; i += 2) R(g, c, xy[i], xy[i + 1], 1, 1); };
// 斜的長條（左下到右上）：a 沿著走 0–15，v 橫的（負＝左上，亮）；lo、hi 可以是 a 的函式
function dia(q, a0, a1, lo, hi, t, tone) {
  for (let y = 1; y < 15; y++) for (let x = 1; x < 15; x++) {
    const v = x + y - 15, a = (x + 15 - y) / 2; if (a < a0 || a > a1) continue;
    const l = typeof lo === 'function' ? lo(a) : lo, h = typeof hi === 'function' ? hi(a) : hi; if (v < l || v > h) continue;
    const f = (v - l + .5) / (h - l + 1), n = tone ? tone(a, v, f) : f < .3 ? 4 : f < .55 ? 3 : f < .8 ? 2 : 1;
    if (n != null) R(q, typeof n === 'string' ? n : t[n], x, y, 1, 1);
  }
}
const stick = (q, a0, a1, t, w = 1) => dia(q, a0, a1, w > 1 ? -1 : 0, 1, t, (a, v) => (v < (w > 1 ? 0 : 1) ? 3 : v > 0 ? 1 : 2));
// 握把：一圈一圈纏的
const grip = (q, a0, a1, t) => dia(q, a0, a1, -1, 1, t, (a, v) => (Math.floor(a) % 2 ? 1 : v < 0 ? 4 : 2));
const guard = (q, a, w, t) => dia(q, a, a + 1, -w, w, t, (b, v) => (v < -w + 2 ? 4 : v > w - 2 ? 1 : 3));
const tip = (end, w) => [(a) => -Math.min(w, (end - a) * 1.1), (a) => Math.min(w, (end - a) * 1.1)];
const ball = ddBall;
const cap = (q, x, y, w, t) => { R(q, t[4], x, y, w, 1); R(q, t[2], x, y + 1, w, 1); };
/* ---------- 兵器 ---------- */
function sword(g, o) {
  ccL(g, (q) => { ball(q, 2.6, 13.4, 1.8, 1.8, o.pom || o.gd); grip(q, 2.8, o.g, o.gp); });
  ccL(g, (q) => dia(q, o.g + .5, 15, o.lo, o.hi, o.bl, o.tone));
  ccL(g, (q) => guard(q, o.g, o.gw || 4, o.gd));
}
const ridge = (a, v) => (v < -1 ? 4 : v < 0 ? 3 : v < 1 ? 4 : v < 2 ? 2 : 1);
{ const [lo, hi] = tip(14.5, 3);
  EBI.blade_short = (g) => sword(g, { g: 5.5, gd: T.au, gp: T.red, bl: T.fe, lo, hi, tone: ridge });
  EBI.blade_rust = (g) => { sword(g, { g: 5.5, gd: T.dlea, gp: T.tan, bl: T.fe, lo, hi, tone: (a, v) => (v > 1 && (a > 8.4 && a < 9.6 || a > 11.4 && a < 12) ? null : (h2(a * 2 | 0, v + 9, 77) > .52 ? T.rust[v < 0 ? 3 : 2] : v < 0 ? 3 : 1)) }); };
}
// 長刀：刀尖寬、刀背直，紅穗
EBI.saber = (g) => {
  ccL(g, (q) => { grip(q, 2, 5, T.dlea); });
  ccL(g, (q) => dia(q, 5.5, 14.5, (a) => (a > 13 ? -2 + (a - 13) * 2.6 : -2), (a) => Math.min(1 + (a - 5) * .42, (15.4 - a) * 2.4), T.fe, (a, v) => (v < -1 ? 2 : v < 0 ? 3 : v < 2 ? 3 : 4)));
  ccL(g, (q) => guard(q, 5, 3, T.au)); ccL(g, (q) => { R(q, T.red[3], 2, 13, 2, 1); R(q, T.red[2], 3, 14, 3, 1); R(q, T.red[3], 1, 14, 2, 1); });
};
// 副刃：柳葉形的短刀，青柄、環首
EBI.offblade = (g) => {
  ccL(g, (q) => { ball(q, 3, 13, 2, 2, T.au); grip(q, 4, 6.5, T.teal); }); R(g, OUT, 2, 12, 2, 2);
  ccL(g, (q) => dia(q, 6.5, 14.2, (a) => -Math.min(1, (14.4 - a) * 1.2), (a) => Math.min(a < 10 ? 1 + (a - 6) * .7 : 4, (14.4 - a) * 1.8), T.fe, (a, v) => (v < 0 ? 2 : v < 1 ? 3 : 4)));
};
const tassel = (g, a, c) => ccL(g, (q) => dia(q, a - 1.5, a + .5, -3, 3, c, (b, v) => ((v & 1) && b < a - .6 ? null : v < 0 ? 4 : 2)));
const leafHead = (q, a0, t, w = 3) => dia(q, a0, 14.6, (a) => -Math.min(w, (a - a0) * 3 + 1, (14.4 - a) * 1), (a) => Math.min(w, (a - a0) * 3 + 1, (14.4 - a) * 1), t, ridge);
EBI.spear = (g) => { ccL(g, (q) => stick(q, 1, 11, T.wood)); tassel(g, 9.5, T.red); ccL(g, (q) => leafHead(q, 9.8, T.fe)); };
EBI.hyn_spear = (g) => { ccL(g, (q) => stick(q, 1, 10, T.dwd)); ccL(g, (q) => dia(q, 7.6, 14.6, (a) => -Math.min(2, (14.4 - a) * 1.1), (a) => Math.min(Math.floor(a) % 2 ? 3 : 1, (14.4 - a) * 1.1), T.bone, ridge)); ccL(g, (q) => dia(q, 6.5, 8, -2, 2, T.blue, (a, v) => (v < 0 ? 4 : 2))); };
EBI.hs2_pole = (g) => { ccL(g, (q) => dia(q, 1, 14, -1, 1, T.gbam, (a, v) => (a < 3.1 || a > 11.9 ? T.au[v < 0 ? 4 : v ? 1 : 3] : Math.round(a * 2) % 6 === 0 ? 0 : v < 0 ? 4 : v ? 1 : 3))); };
EBI.xk_stick = (g) => { ccL(g, (q) => dia(q, 1.5, 13.8, (a) => (a > 9 ? -2 : -1), (a) => (a > 9 ? 2 : 1), T.wood, (a, v) => (v < 0 ? 4 : v > 1 ? 1 : v ? 1 : 3))); ccL(g, (q) => { dia(q, 3, 5.2, -1, 1, T.red, (a, v) => (Math.round(a) % 2 ? 1 : 3)); }); dot(g, T.wood[0], 9, 6, 10, 6, 11, 3); };
EBI.xs_branch = (g) => { ccL(g, (q) => { dia(q, 1, 14, (a) => (Math.floor(a) % 5 === 3 ? -2 : -1), 1, T.dwd, (a, v) => (v < 0 ? 3 : v ? 1 : 2)); R(q, T.dwd[3], 5, 5, 1, 4); R(q, T.dwd[2], 6, 7, 1, 2); R(q, T.dwd[2], 10, 8, 3, 1); R(q, T.dwd[2], 12, 9, 1, 2); }); ccL(g, (q) => { ball(q, 4.5, 3.5, 2.4, 1.8, T.green); ball(q, 12.5, 11, 1.7, 1.7, T.green); }); };
// 鐵鎚：大方頭
EBI.hammer = (g) => { ccL(g, (q) => { ccCyl(q, 7, 7, 3, 8, T.wood); R(q, T.red[2], 7, 12, 3, 1); R(q, T.red[1], 7, 14, 3, 1); }); ccL(g, (q) => { ddBox(q, 2, 2, 12, 6, T.fe, 1); R(q, T.fe[1], 5, 3, 1, 4); R(q, T.fe[1], 11, 3, 1, 4); R(q, T.fe[4], 3, 3, 1, 3); R(q, T.au[3], 7, 3, 3, 4); R(q, T.au[1], 7, 6, 3, 1); }); };
// 開山斧：一大片月牙刃
EBI.axe2h = (g) => { ccL(g, (q) => { stick(q, 1.5, 13, T.dwd, 2); }); ccL(g, G2AXE); ccL(g, (q) => dia(q, 9.5, 11, -2, 2, T.au, (a, v) => (v < 0 ? 4 : 2))); };
const AXE = ['..4443...', '.433332..', '43333321.', '4333332..', '4333321..', '433221...', '44321....', '.441.....'];
const G2AXE = (q) => px(q, AXE, pal(T.fe), 2, 2);
// 弓：弓背朝左上，弦從左下拉到右上
function bow(g, o) {
  R(g, OUT, 3, 14, 1, 1); for (let i = 0; i < 11; i++) R(g, o.str || '#f4ecd8', 3 + i, 13 - i, 1, 1);
  ccL(g, (q) => { for (let y = 1; y < 15; y++) for (let x = 1; x < 15; x++) { const r = Math.hypot(x - 11.5, y - 11.5), v = x + y - 15; if (r > 8.1 && r < (o.w || 10.4) && v < 0 && x < 14 && y < 14) R(q, o.t[r > 9.6 ? 4 : r > 8.9 ? 3 : 1], x, y, 1, 1); } if (o.tips) { R(q, o.tips[3], 12, 1, 2, 2); R(q, o.tips[3], 1, 12, 2, 2); R(q, o.tips[1], 13, 2, 1, 1); R(q, o.tips[1], 2, 13, 1, 1); } });
  for (let y = 3; y < 8; y++) for (let x = 3; x < 8; x++) { const r = Math.hypot(x - 11.5, y - 11.5); if (r > 8.1 && r < (o.w || 10.4) && Math.abs(x - y) < 3) R(g, o.gp[r > 9.6 ? 4 : r > 8.9 ? 2 : 1], x, y, 1, 1); }
}
EBI.bow = (g) => bow(g, { t: T.wood, gp: T.red });
EBI.m2_bow = (g) => { bow(g, { t: T.bam, gp: T.dlea, tips: T.green }); ccL(g, (q) => { ball(q, 13, 3.5, 1.4, 2.4, T.green); }); };
EBI.gy2_bow = (g) => { bow(g, { t: T.red, gp: T.au, tips: T.au }); dot(g, GOLD, 7, 3, 3, 7, 9, 2, 2, 9); };
// 弩：上面是弓臂，中間一條弩身
function xbow(g, o) {
  ccL(g, (q) => { ccCyl(q, 7, 3, 3, 12, o.s); R(q, o.s[1], 7, 12, 3, 1); });
  ccL(g, (q) => px(q, o.arm, pal(o.a, o.b), 1, 3)); R(g, '#f4ecd8', 2, 9, 12, 1);
  ccL(g, (q) => { R(q, T.fe[4], 8, 1, 1, 3); R(q, T.red[3], 8, 4, 1, 5); });
}
EBI.zb_nu = (g) => xbow(g, { a: T.dfe, b: T.au, s: T.dwd, arm: ['....444333....', '..4433333221..', '.433......221.', '43..........21', 'b............b', 'a............a'] });
EBI.qg_xbow = (g) => { xbow(g, { a: T.au, b: T.teal, s: T.teal, arm: ['4..........21.', '433.443332.221', '.4333333332211', '..33......21..', '...b......b...', '..............'] }); ccL(g, (q) => { ball(q, 8.5, 12, 2.3, 2.3, T.au); }); R(g, OUT, 8, 11, 1, 2); };
EBI.zy_hook = (g) => { ccL(g, (q) => stick(q, 1, 10.5, T.dwd, 2)); ccL(g, (q) => px(q, ['..4443.', '.43..32', '43....2', '32....1', '.3...2.', '.32....', '..2....'], pal(T.fe), 8, 1)); ccL(g, (q) => dia(q, 7.5, 9, -2, 2, T.red, (a, v) => (v < 0 ? 4 : 2))); };
EBI.zhishi = (g) => { ccL(g, (q) => { for (let i = 0; i < 12; i++) { R(q, T.wood[3], 2 + i, 2 + i, 1, 1); R(q, T.wood[1], 2 + i, 3 + i, 1, 1); } px(q, ['44..', '4332', '.322', '..21'], pal(T.fe), 1, 1); }); ccL(g, (q) => { stick(q, 1, 5, T.dlea); dia(q, 5.5, 14.4, -1, (a) => Math.min(2, (14.4 - a) * 2), T.fe, ridge); dia(q, 5, 5.6, -3, 3, T.au); }); ccL(g, (q) => { R(q, T.red[3], 6, 6, 4, 1); R(q, T.red[2], 6, 7, 4, 2); }); };
/* ---------- 防具 ---------- */
// 上衣：寬肩、短袖、交領；A 衣料、B 領與袖口、E 腰帶
const ROBE = ['...33b..b22...', '..4332bb2221..', '.433332b22221.', '43332322b22211', '4332.322b2.211', '332..322b2..21', 'cc...322b2..bb', 'bb...322b2..aa', '.....rrrrq....', '....3322b21...', '....3322b21...', '...33322b221..', '...ccccccbba..'];
// 鎧甲：肩甲＋胸甲＋裙甲；fn(x,y) 決定花紋
function plate(g, A, B, o = {}) {
  ccL(g, (q) => { for (let y = 3; y < 15; y++) { const a = y > 11 ? 2 : 3, b = 15 - a; for (let x = a; x <= b; x++) { const u = (x - a) / (b - a), m = (x + ((y >> 1) % 2)) % 3; let n = u < .3 ? 3 : u < .7 ? 2 : 1; if (o.lam) n = y % 2 ? n - 1 : n + 1; else if (!o.plain) n = y % 2 === 0 ? (m === 0 ? n - 1 : n + 1) : (m === 0 ? 0 : n); R(q, A[Math.max(0, n)], x, y, 1, 1); } } });
  R(g, B[3], 5, 3, 6, 2); R(g, B[4], 5, 4, 2, 1); R(g, OUT, 6, 2, 4, 2);
  ccL(g, (q) => { ball(q, 2.9, 5.2, 2.1, 2.3, o.sh || A); ball(q, 13.1, 5.2, 2.1, 2.3, o.sh || A); });
  R(g, B[3], 3, 10, 10, 1); R(g, B[1], 3, 11, 10, 1); R(g, B[4], 7, 10, 2, 2);
}
EBI.robe = G(ROBE, T.tan, T.wht, T.red);
EBI.cotton = (g) => { G(ROBE, T.red, T.wht, T.au)(g); dot(g, T.red[1], 4, 4, 6, 5, 11, 5, 3, 5, 6, 7, 12, 4, 6, 12, 11, 12); dot(g, T.red[4], 5, 5, 7, 6, 10, 4, 7, 11); };
EBI.qiu = (g) => { G(ROBE, T.lea, T.wht, T.dlea)(g); fur(g); };
const fur = (g, y = 13) => { ccL(g, (q) => { for (const [x, y0, r] of [[5, 2.6, 1.9], [8, 3.4, 1.9], [11, 2.6, 1.9]]) ball(q, x, y0, r, 1.7, T.wht); }); ccL(g, (q) => { for (let i = 0; i < 4; i++) ball(q, 4.4 + i * 2.4, y, 1.5, 1.4, T.wht); }); };
EBI.dh_coat = (g) => { G(ROBE, T.teal, T.wht, T.au)(g); fur(g); dot(g, T.teal[1], 6, 6, 10, 6, 6, 11, 11, 11); };
EBI.hyn_coat = (g) => { G(ROBE, T.dfe, T.tan, T.bone)(g); ccL(g, (q) => { ball(q, 5.6, 2.8, 2, 1.5, T.tan); ball(q, 10.4, 2.8, 2, 1.5, T.tan); }); dot(g, T.ice[4], 3, 4, 6, 6, 5, 12); };
EBI.zb_coat = (g) => { G(ROBE, T.navy, T.fe, T.au)(g); PX(g, ['.C.', 'CKC', '.C.'], FIX, 5, 5); };
EBI.yzu_robe = (g) => { G(ROBE, T.wht, T.red, T.au)(g); PX(g, ['.O.', 'OYO', '.R.'], FIX, 5, 11); };
EBI.leather = (g) => { plate(g, T.lea, T.dlea, { plain: 1 }); R(g, T.lea[4], 5, 5, 2, 1); dot(g, T.dlea[0], 8, 6, 8, 8, 5, 12, 8, 13, 11, 12); dot(g, T.lea[4], 7, 7, 7, 9); R(g, T.au[3], 7, 10, 2, 2); };
EBI.mail = (g) => plate(g, T.fe, T.lea);
EBI.zd_jia = (g) => { plate(g, T.jade, T.au); };
EBI.zn_jia = (g) => plate(g, T.cu, T.au, { sh: T.red });
EBI.bsx_jia = (g) => { plate(g, T.coal, T.teal, { lam: 1, sh: T.dfe }); dot(g, T.rust[3], 5, 8, 11, 6, 4, 13); };
// 蓑衣：一層一層草，上面壓一頂笠
function suoyi(g, A, B) { ccL(g, (q) => { for (let y = 6; y < 15; y++) { const h = Math.min(6.5, 3 + (y - 6) * .7); for (let x = Math.ceil(8 - h); x < 8 + h; x++) { if (y === 14 && x % 2) continue; R(q, A[(y % 3 === 2 ? 1 : 3) - (x + (y / 3 | 0)) % 2], x, y, 1, 1); } } }); ccL(g, (q) => cone(q, 8, 2, 6, 7, B)); }
const cone = (q, cx, y, h, hw, t) => { for (let j = 0; j < h; j++) { const k = 1 + (hw - 1) * j / (h - 1); for (let x = Math.round(cx - k); x < Math.round(cx + k); x++) { const u = (x + .5 - cx + k) / (2 * k); R(q, t[j === h - 1 ? (u < .5 ? 2 : 1) : (u < .25 ? 3 : u < .45 ? 4 : u < .7 ? 3 : 2) - (j % 2 && (x & 1) ? 1 : 0)], x, y + j, 1, 1); } } };
EBI.straw = (g) => suoyi(g, T.bam, T.yel);
EBI.zd_suoyi = (g) => { suoyi(g, T.lea, T.gbam); };
EBI.dsx_shuiyi = (g) => { ccL(g, (q) => { for (let y = 3; y < 15; y++) { const h = Math.min(6.5, 2.6 + (y - 3) * .5); for (let x = Math.ceil(8 - h); x < 8 + h; x++) { if (y === 14 && x % 3 === 0) continue; R(q, T.teal[y % 3 === 2 ? 0 : (x + (y / 3 | 0) * 2) % 3 === 0 ? 1 : y % 3 === 0 ? 4 : 3], x, y, 1, 1); } } }); ccL(g, (q) => { ball(q, 8, 3.2, 3.6, 2, T.bam); }); dot(g, W, 5, 7, 10, 10, 4, 12); };
EBI.sw3_cloak = (g) => { ccL(g, (q) => { for (let y = 3; y < 15; y++) { const h = Math.min(6.6, 2.4 + (y - 3) * .48); for (let x = Math.ceil(8 - h); x < 8 + h; x++) { const o = (y / 3 | 0) % 2 ? 1 : 0, m = (x + o) % 3; if (y === 14 && m) continue; R(q, T.navy[m === 1 ? (y % 3 === 0 ? 3 : 1) : y % 3 === 2 ? 0 : 1], x, y, 1, 1); } } }); ccL(g, (q) => { ball(q, 5.5, 3.4, 2, 1.7, T.pur); ball(q, 10.5, 3.4, 2, 1.7, T.pur); }); ccL(g, (q) => ball(q, 8, 4.4, 1.6, 1.6, T.au)); };
// 帽
const dome = (q, cx, y, w, h, t) => { ball(q, cx, y + h, w / 2, h, t); };
EBI.cap = (g) => { ccL(g, (q) => { ccMask(q, (p) => ball(p, 8, 9.5, 6, 7, T.blue), (x, y) => y < 10); }); R(g, T.blue[1], 8, 3, 1, 5); ccL(g, (q) => { ddBox(q, 1, 9, 14, 4, T.navy, 1); }); ccL(g, (q) => ball(q, 8, 2.6, 1.6, 1.6, T.red)); R(g, T.au[3], 7, 10, 2, 2); };
EBI.hat = (g) => { R(g, T.red[2], 3, 11, 1, 2); R(g, T.red[2], 12, 11, 1, 2); R(g, T.red[2], 4, 13, 2, 1); R(g, T.red[2], 10, 13, 2, 1); R(g, T.red[3], 6, 14, 4, 1); ccL(g, (q) => cone(q, 8, 3, 8, 7, T.yel)); };
EBI.helm = (g) => { ccL(g, (q) => { ball(q, 8, 2.8, 2.2, 1.9, T.red); R(q, T.red[2], 9, 3, 3, 1); }); ccL(g, (q) => { ccMask(q, (p) => ball(p, 8, 10, 5.6, 6, T.fe), (x, y) => y < 11); ddBox(q, 2, 10, 4, 5, T.dfe, 1); ddBox(q, 10, 10, 4, 5, T.dfe, 1); }); ccL(g, (q) => { R(q, T.au[4], 2, 9, 12, 1); R(q, T.au[2], 2, 10, 12, 1); }); R(g, T.au[4], 7, 7, 2, 3); R(g, T.au[2], 8, 8, 1, 2); R(g, OUT, 6, 11, 4, 2); };
EBI.dh_hat = (g) => { ccL(g, (q) => { ccMask(q, (p) => ball(p, 8, 9, 5.6, 6.4, T.lea), (x, y) => y < 9); }); ccL(g, (q) => { ddBox(q, 1, 8, 4, 7, T.wht, 1); ddBox(q, 11, 8, 4, 7, T.wht, 1); }); ccL(g, (q) => { for (let i = 0; i < 5; i++) ball(q, 3 + i * 2.5, 8.2, 1.7, 1.7, T.wht); }); };
EBI.wg3_veil = (g) => { ccL(g, (q) => { for (let y = 6; y < 15; y++) for (let x = 3; x < 13; x++) if (y < 14 || x % 3) R(q, (x === 5 || x === 9) ? '#c4cfe4' : x > 10 ? '#d0d8ea' : '#f2f4fc', x, y, 1, 1); }); ccL(g, (q) => cone(q, 8, 1, 6, 7, T.wht)); R(g, T.red[3], 3, 6, 10, 1); };
// 臉上戴的
const FOX = ['4............2', '43..........21', '4R3........2R1', '4R33333322222R', '43333333322221', '33333R33R33221', '3333333333332.'];
const foxMask = (A, r) => (g) => { ccL(g, (q) => px(q, ['44........22', '4r3......2r2', '4rr343322rr2', '433333332221', '433333333221', '333333332221', '.3333333221.', '..33333322..', '...333322...', '....3#22....'], pal(A, 0, 0), 2, 3)); const p = { r, '#': OUT, Y: GOLD }; PX(g, ['r........r', 'rr......rr'], p, 3, 4); PX(g, ['#..rr..#', '##.rr.##', '........', 'r......r'], p, 4, 7); PX(g, ['##', '#r'], p, 7, 11); };
EBI.qq2_mask = (g) => { foxMask(T.wht, RED)(g); };
EBI.nsa_mask = (g) => { foxMask(T.paper, '#f08a3a')(g); ccL(g, (q) => { ball(q, 2.2, 11.5, 1.2, 1.4, T.red); ball(q, 13.8, 11.5, 1.2, 1.4, T.red); }); };
EBI.mask = (g) => { ccL(g, (q) => { px(q, ['40..........21', '3333333322221.', '.433333322221.', '.433333222221.', '..4333322221..', '...33322221...', '....332211....', '.....321......'], pal(T.navy), 1, 4); }); R(g, T.navy[1], 5, 7, 5, 1); R(g, T.navy[4], 4, 6, 3, 1); ccL(g, (q) => { R(q, T.navy[3], 13, 2, 2, 2); R(q, T.navy[2], 1, 2, 2, 2); }); };
EBI.kl_mask = (g) => { ccL(g, (q) => { R(q, T.lea[2], 1, 5, 14, 2); }); ccL(g, (q) => ball(q, 8, 8.5, 5.8, 5, T.tan)); ccL(g, (q) => { ball(q, 5, 9.5, 2, 2, T.dfe); ball(q, 11, 9.5, 2, 2, T.dfe); }); R(g, T.tan[1], 7, 11, 2, 1); dot(g, '#74c45c', 7, 6, 8, 5, 9, 6); };
EBI.hwx_mask = (g) => { ccL(g, (q) => ball(q, 8, 8, 5.6, 6.6, T.wht)); R(g, OUT, 5, 7, 2, 2); R(g, OUT, 9, 7, 2, 2); dot(g, '#f0a8a0', 4, 10, 11, 10); R(g, T.wht[1], 7, 11, 2, 1); };
// 手與腳
const GLOVE = ['...33.33.22...', '...43.43.32...', '...43033021...', '...430330221..', '...433333221..', '43.433333221..', '433333333221..', '.33333333221..', '..3333332211..', '...bccccba....', '...bdcccba....', '...4333221....', '...4333221....'];
const glove = (A, B) => G(GLOVE, A, B);
EBI.gloves = (g) => { glove(T.tan, T.blue)(g); };
EBI.gloves_lt = (g) => { glove(T.lea, T.dlea)(g); R(g, GOLD, 7, 11, 2, 1); };
EBI.nsa_glove = (g) => { glove(T.wht, T.red)(g); PX(g, ['.O.', 'OYO', '.R.'], FIX, 7, 7); };
EBI.gauntlet = (g) => { glove(T.fe, T.au)(g); R(g, T.fe[1], 5, 5, 6, 1); R(g, T.fe[1], 4, 9, 7, 1); dot(g, W, 5, 3, 5, 7); };
const brace = (g, A, B, j) => { ccL(g, (q) => { px(q, ['.433333221.', '43333332211', '43333332211', 'bbbbbbbbbba', '.4333332211', '.433333221.', '.433333221.', 'bbbbbbbbbb.', '..43333221.', '..4333321..', '..3333221..'], pal(A, B), 2, 2); }); R(g, GOLD, 10, 5, 2, 1); R(g, GOLD, 10, 9, 1, 1); if (j) ccL(g, (q) => ball(q, 5, 11, 1.8, 1.8, j)); };
EBI.ss3_brace = (g) => brace(g, T.wht, T.dlea);
EBI.hwx_brace = (g) => brace(g, T.wht, T.red, T.rust);
EBI.ss3_legbrace = (g) => { ccL(g, (q) => { ccCyl(q, 4, 1, 2, 11, T.fe); ccCyl(q, 10, 1, 2, 11, T.fe); }); ccL(g, (q) => { ddBox(q, 3, 2, 10, 3, T.wht, 1); ddBox(q, 3, 9, 10, 3, T.wht, 1); ddBox(q, 2, 13, 11, 2, T.dlea, 0); }); ccL(g, (q) => { ball(q, 5, 7, 1.9, 1.9, T.au); ball(q, 11, 7, 1.9, 1.9, T.au); }); };
const BOOT = ['...cddccba...', '...bcccbba...', '...4333221...', '...4333221...', '...4333221...', '...4333221...', '...43333221..', '..4333333321.', '.433333333221', '.433333332221', '.332222222211', 'qrrrrrrrrrrqp'];
EBI.boots = (g) => { G(BOOT, T.lea, T.tan, T.dlea)(g); R(g, T.dlea[1], 5, 8, 6, 1); };
EBI.ironboots = (g) => { G(BOOT, T.fe, T.au, T.dfe)(g); R(g, T.fe[1], 5, 7, 5, 1); R(g, T.fe[1], 7, 10, 1, 2); R(g, T.fe[1], 10, 10, 1, 2); };
EBI.dh_boots = (g) => { G(BOOT, T.stone, T.wht, T.dlea)(g); ccL(g, (q) => { for (const x of [5, 7.5, 10]) ball(q, x, 3, 1.7, 1.6, T.wht); }); PX(g, ['R.R', '.R.'], FIX, 6, 7); };
EBI.hwx_shoes = (g) => { G(['..433......', '.43332.....', '.43333322..', '43333333321', '43333333221', 'qrrrrrrrrrq'], T.navy, 0, T.wht, 1, 6)(g); ccL(g, (q) => { ball(q, 4, 4.4, 2.4, 2.4, T.au); }); R(g, OUT, 3, 4, 2, 1); dot(g, W, 13, 4, 14, 6, 13, 8); };
EBI.old_boot = (g) => { G(['..433322...', '..4333221..', '..433322...', '..4333221..', '..4333221..', '..43333221.', '.43333333..', '433333.3321', '43333333221', 'qq.rr..rrrq'], T.dwd, 0, T.dlea, 2, 3)(g); dot(g, '#74c45c', 5, 5, 6, 5, 5, 6, 10, 11); R(g, OUT, 6, 9, 2, 1); };
// 腰帶、盾
const beltFn = (A, w, bk) => (g) => { ccL(g, (q) => { for (let y = 3; y < 15; y++) for (let x = 1; x < 15; x++) { const a = (x + .5 - 8) / 7, b = (y + .5 - 8) / 5, r = a * a + b * b, a2 = (x + .5 - 8) / 5.2, b2 = (y + .5 - 7) / (5 - w); if (r <= 1 && a2 * a2 + b2 * b2 > 1) R(q, A[y < 6 ? 1 : x < 5 ? 3 : x > 11 ? 1 : 2], x, y, 1, 1); } }); ccL(g, (q) => { ddBox(q, 5, 13 - w - 1, 6, w + 1, bk, 1); }); R(g, OUT, 7, 13 - w, 2, w - 1); };
EBI.belt = beltFn(T.lea, 3, T.au);
EBI.belt_wide = (g) => { beltFn(T.red, 4, T.au)(g); dot(g, GOLD, 3, 9, 13, 9); };
EBI.buckler = (g) => { ccL(g, (q) => ball(q, 8, 8, 7, 7, T.lea)); ccL(g, (q) => { ccMask(q, (p) => { for (let i = 0; i < 4; i++) ccCyl(p, 2 + i * 3, 2, 3, 12, T.wood); }, (x, y) => Math.hypot(x - 7.5, y - 7.5) < 5.1); }, T.dlea[1]); ccL(g, (q) => ball(q, 8, 8, 2.4, 2.4, T.fe)); };
EBI.ironshield = (g) => { ccL(g, (q) => px(q, ['444444333332', '433333322221', '433333322221', '433333322221', '433333322221', '433333322221', '.4333332221.', '.4333332221.', '..43332221..', '...433221...', '....4321....', '.....21.....'], pal(T.fe), 2, 2)); R(g, T.red[3], 7, 3, 2, 9); R(g, T.red[2], 8, 3, 1, 9); R(g, T.red[3], 4, 6, 8, 2); R(g, T.red[2], 4, 7, 8, 1); ccL(g, (q) => ball(q, 8, 7, 2, 2, T.au)); };
// 袋與囊
EBI.bag_cloth = (g) => { ccL(g, (q) => ddSack(q, 8, 15, 10, 9, T.tan)); PX(g, ['#.#', '.#.', '#.#'], { '#': T.red[2] }, 9, 10); };
EBI.bag_travel = (g) => { ccL(g, (q) => { R(q, T.dlea[2], 5, 1, 6, 1); R(q, T.dlea[2], 4, 2, 1, 2); R(q, T.dlea[1], 11, 2, 1, 2); ddBox(q, 2, 5, 12, 10, T.lea, 2); }); ccL(g, (q) => px(q, ['.4333333221.', '433333332221', '433333332221', '.3333332221.', '...33222....'], pal(T.dlea), 2, 4)); ccL(g, (q) => R(q, GOLD, 7, 8, 2, 2)); R(g, T.lea[1], 4, 12, 3, 1); R(g, T.lea[1], 9, 12, 3, 1); };
EBI.bag_trade = (g) => { ccL(g, (q) => { ball(q, 5, 4, 2.4, 2.4, T.red); ball(q, 10.5, 4, 2.6, 2.6, T.blue); }); ccL(g, (q) => { for (let y = 5; y < 15; y++) { const k = y > 12 ? 1 : 0; for (let x = 2 + k; x < 14 - k; x++) R(q, T.bam[y === 5 ? 4 : ((x >> 1) + y) % 2 ? 3 : x > 10 ? 1 : 2], x, y, 1, 1); } R(q, T.dlea[2], 2, 9, 12, 1); }); R(g, T.dlea[1], 5, 7, 1, 7); R(g, T.dlea[1], 10, 7, 1, 7); };
EBI.bag_fine = (g) => { ccL(g, (q) => { ccLog(q, 3, 1, 10, 4, T.wht); }); R(g, T.blue[3], 5, 1, 1, 4); R(g, T.blue[3], 10, 1, 1, 4); ccL(g, (q) => { ddBox(q, 2, 5, 12, 10, T.red, 2); }); R(g, T.au[3], 3, 9, 10, 1); R(g, T.au[4], 4, 6, 1, 8); R(g, T.au[2], 11, 6, 1, 8); ccL(g, (q) => ball(q, 8, 9.5, 2, 2, T.au)); };
/* ---------- 飾品、寶物 ---------- */
// 圓環（戒、環）：外徑 r、內徑 r2
const ringF = (q, cx, cy, r, r2, t) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const a = x + .5 - cx, b = y + .5 - cy, d = Math.hypot(a, b); if (d > r || d < r2) continue; const l = (a + b) / r; R(q, t[l < -.75 ? 4 : l < -.1 ? 3 : l < .6 ? 2 : 1], x, y, 1, 1); } };
const cord = (g, c, y = 1) => { R(g, c, 6, y, 4, 1); R(g, c, 5, y + 1, 1, 2); R(g, c, 10, y + 1, 1, 2); };
const tuft = (g, x, y, c) => { R(g, c[3], x, y, 2, 1); R(g, c[2], x - 1, y + 1, 1, 2); R(g, c[3], x, y + 1, 1, 2); R(g, c[1], x + 1, y + 1, 1, 2); };
// 寶石：切面
const GEM = ['..443332..', '.44333221.', '4443333221', '4433332221', '.433332211', '..4332211.', '...33211..', '....21....'];
EBI.amulet = (g) => { cord(g, T.red[3]); ccL(g, (q) => px(q, ['..4433..', '.443332.', '.43##32.', '.43##32.', '.433332.', '..4332..', '..4332..', '...332..', '...32...', '...3....'], pal(T.bone), 4, 4)); };
const jadeP = (A, c) => (g) => { cord(g, c[3], 0); ccL(g, (q) => ringF(q, 8, 7.5, 5, 2.1, A)); tuft(g, 8, 13, c); R(g, OUT, 7, 13, 1, 1); };
EBI.jade = jadeP(T.jade, T.red); EBI.qq2_f_jade = jadeP(T.jade, T.yel);
const ringG = (A, B) => (g) => { ccL(g, (q) => ringF(q, 8, 9.5, 5.2, 3, A)); ccL(g, (q) => { ball(q, 8, 3.8, 2.8, 2.4, B); }); R(g, W, 7, 2, 1, 1); };
EBI.ring = ringG(T.bz, T.cu); EBI.ring_jade = (g) => { ccL(g, (q) => ringF(q, 8, 8, 6.4, 3.6, T.jade)); R(g, W, 4, 4, 2, 1); R(g, W, 3, 5, 1, 1); }; EBI.qq2_f_ring_jade = (g) => { EBI.ring_jade(g); R(g, T.yel[3], 10, 11, 2, 2); R(g, T.yel[1], 11, 12, 1, 1); };
const pin = (g, x) => { ccL(g, (q) => { stick(q, 1, 9.5, T.bz); }); ccL(g, (q) => { ball(q, 11.3, 4.7, 3, 3, x || T.cu); }); ccL(g, (q) => ball(q, 11.4, 4.6, 1.1, 1.1, T.au)); };
EBI.relic_lo = (g) => { pin(g); R(g, T.red[3], 13, 8, 1, 3); R(g, T.au[3], 13, 11, 1, 1); };
EBI.relic_lo_x = (g) => { ccL(g, (q) => { ball(q, 11.3, 4.7, 3, 3, T.cu); stick(q, 7.6, 9, T.bz); }); ccL(g, (q) => ball(q, 11.4, 4.6, 1.1, 1.1, T.au)); ccL(g, (q) => { for (let i = 0; i < 5; i++) { R(q, T.bz[3], 1 + i, 12 - (i >> 2), 1, 1); R(q, T.bz[1], 1 + i, 13 - (i >> 2), 1, 1); } }); dot(g, T.bz[4], 8, 11, 6, 8); };
const mirror = (A, B, x) => (g) => { ccL(g, (q) => { ball(q, 8, 7, 6, 6, A); R(q, x || T.red[3], 7, 13, 2, 2); }); ccL(g, (q) => ball(q, 8, 7, 4, 4, B), A[1]); R(g, W, 6, 4, 2, 1); R(g, W, 5, 5, 1, 2); R(g, B[4], 9, 9, 1, 1); };
EBI.relic_mid = mirror(T.bz, T.ice); EBI.relic_mid_x = (g) => { mirror(T.bz, T.ice)(g); dot(g, OUT, 10, 3, 9, 4, 9, 5, 8, 6, 8, 7, 7, 8, 8, 9, 7, 10, 6, 8, 5, 8, 9, 8, 10, 8); };
EBI.zn_mirror = (g) => { mirror(T.cu, T.pink, T.au[3])(g); dot(g, GOLD, 8, 1, 2, 6, 13, 6, 3, 10, 12, 10); };
EBI.klx_mirror = (g) => { mirror(T.jade, T.wht, T.jade[1])(g); R(g, 'rgba(190,60,60,.55)', 6, 7, 4, 1); R(g, 'rgba(190,60,60,.55)', 5, 9, 3, 1); };
const jue = (A) => (g) => { ccL(g, (q) => px(q, ['....b....b....', '44..3....3....', '.443333332211.', '..4333333221..', '...43333221.a.', '...aaaaaaa..a.', '...4c33c22.a..', '...43333221...', '....333222....', '....3..2.1....', '...33..2..1...', '...3...2..1...'], pal(A, T.au), 1, 2)); };
EBI.relic_hi = jue(T.jade); EBI.qq2_f_relic_hi = (g) => { jue(T.bz)(g); };
EBI.qq2_jade = (g) => { ccL(g, (q) => ball(q, 8, 8.5, 5.8, 5.2, T.teal)); R(g, W, 5, 5, 2, 1); R(g, W, 4, 6, 1, 1); R(g, T.teal[4], 9, 11, 3, 1); R(g, '#a8f0dc', 7, 8, 3, 1); };
EBI.dh_bone = (g) => { ccL(g, (q) => px(q, ['....4433.....4', '..443333332.43', '.4333333333332', '433333333322.2', '.4333332222.21', '...322221....1'], pal(T.bone), 1, 5)); R(g, OUT, 4, 7, 1, 1); dot(g, T.bone[1], 7, 7, 8, 8, 7, 9, 10, 7, 11, 8); };
const pearl = (A) => (g) => { ccL(g, (q) => ball(q, 8, 8, 5, 5, A)); R(g, W, 5, 5, 2, 2); R(g, A[4], 7, 4, 2, 1); R(g, A[3], 9, 11, 2, 1); };
EBI.hs2_pearl = (g) => { pearl(T.blk)(g); R(g, T.pur[3], 9, 10, 3, 1); R(g, T.teal[3], 8, 11, 3, 1); };
EBI.dsx_pearl = (g) => { ccL(g, (q) => px(q, ['.4433333221.', '433343332221', '.a433333221.', '..aaaaaaaa..'], pal(T.pink, T.pink), 2, 10)); ccL(g, (q) => ball(q, 8, 6.5, 4.2, 4.2, T.ice)); R(g, W, 5, 4, 2, 2); };
EBI.nsa_pearl = (g) => { ccL(g, (q) => ball(q, 8, 8, 5.2, 5.2, T.wht)); R(g, '#f0b8dc', 9, 9, 3, 2); R(g, '#b8c8f8', 6, 10, 3, 2); R(g, W, 5, 5, 2, 2); dot(g, GOLD, 13, 2, 2, 12, 14, 12); dot(g, W, 1, 3); };
// 羽：斜的一根；A 羽、B 末梢、C 根部小飾
const quill = (A, B, o = {}) => (g) => { ccL(g, (q) => { dia(q, 1, 5, 0, 0, T.bone, () => 3); dia(q, 4, 14.4, (a) => -Math.min(3, (a - 3.4) * 1.2, (14.6 - a) * 1.4), (a) => Math.min(a % 4 === 1 ? 1 : 3, (a - 3.4) * 1.2, (14.6 - a) * 1.4), A, (a, v) => { const t = a > (o.at || 11) ? B : A; return v === 0 ? t[1] : t[v < -1 ? 4 : v < 0 ? 3 : v < 2 ? 2 : 1]; }); }); if (o.c) ccL(g, (q) => ball(q, 4.4, 11.6, 1.5, 1.5, o.c)); };
EBI.s3_feather = quill(T.ice, T.wht); EBI.qq2_feather = quill(T.navy, T.blue); EBI.kl_feather = quill(T.teal, T.ice); EBI.yzu_feather = quill(T.teal, T.red, { at: 9.6 }); EBI.gy2_goose = quill(T.wht, T.wht); EBI.sw3_feather = quill(T.coal, T.pur); EBI.klx_plume = quill(T.navy, T.pur, { at: 9, c: T.au }); EBI.hs2_feather = quill(T.wht, T.ice, { c: T.teal });
EBI.yzu_obsid = (g) => { ccL(g, (q) => px(q, ['.....43...', '...44332..', '..443322..', '.44333221.', '.43332221.', '443332211.', '433322211.', '4333222111', '.332221110', '..2221110.'], pal(ramp('#5a4a78')), 3, 3)); R(g, '#c8a8f0', 7, 5, 1, 4); R(g, W, 6, 5, 1, 2); };
EBI.yzu_pot = (g) => { ccL(g, (q) => { ringF(q, 8, 5, 4, 2.9, T.au); }); ccL(g, (q) => { ddPot(q, 7.5, 6, [5, 8, 10, 10, 10, 9, 7], T.cu); px(q, ['.3', '32', '2.'], pal(T.cu), 12, 7); R(q, T.cu[1], 5, 13, 5, 1); }); R(g, T.au[3], 6, 5, 4, 1); PX(g, ['.G.', 'G.G', '.G.'], FIX, 6, 8); };
EBI.yzu_lamp = (g) => { lampF(g, T.cu, 1); };
const wickF = (g, x, y) => { dot(g, '#e8662a', x, y, x + 1, y, x, y - 1, x + 1, y - 1, x, y - 2); R(g, '#ffd878', x, y, 2, 1); R(g, '#fff0b4', x, y, 1, 1); };
// 提燈：環、蓋、亮的燈身、底
function lampF(g, A, big, glow = ['#f8b03c', '#ffd878', '#fff0b4']) {
  ccL(g, (q) => { ringF(q, 8, 3, 2.6, 1.4, A); }); ccL(g, (q) => { ddBox(q, 3, 4, 10, 2, A, 1); R(q, glow[0], 4, 6, 8, 6); ddBox(q, 3, 12, 10, 2, A, 0); });
  R(g, glow[1], 5, 7, 6, 4); R(g, glow[2], 7, 7, 2, 4); R(g, A[2], 4, 6, 1, 6); R(g, A[1], 11, 6, 1, 6); if (big) { R(g, '#e8662a', 7, 8, 2, 3); R(g, glow[2], 7, 10, 2, 1); }
}
EBI.lantern = (g) => lampF(g, T.dlea);
EBI.yzu_ember = (g) => { ccL(g, (q) => { ddPot(q, 8, 8, [12, 12, 11, 9, 6], T.cu); R(q, T.cu[1], 6, 13, 4, 1); }); ccL(g, (q) => px(q, ['...1....', '..12..1.', '.1221.1.', '.1233221', '12334321', '.234432.'], { 1: CCF[0], 2: CCF[1], 3: CCF[2], 4: CCF[3] }, 4, 2)); R(g, T.au[3], 3, 9, 10, 1); };
EBI.nk_firepot = (g) => { ccL(g, (q) => { ddPot(q, 8, 8, [12, 12, 11, 9], T.fe); R(q, T.fe[1], 4, 12, 2, 3); R(q, T.fe[1], 10, 12, 2, 3); }); ccL(g, (q) => px(q, ['...1....', '..12..1.', '.1221.1.', '.1233221', '12334321', '.234432.'], { 1: CCF[0], 2: CCF[1], 3: CCF[2], 4: CCF[3] }, 4, 2)); R(g, T.red[3], 3, 9, 10, 1); };
EBI.nsa_dihuo = (g) => { ccL(g, (q) => { ball(q, 8, 10.5, 6.2, 4.2, T.coal); }); ccL(g, (q) => px(q, ['...1....', '..12..1.', '.1221.1.', '.1233221', '12334321', '.234432.'], { 1: CCF[0], 2: CCF[1], 3: CCF[2], 4: CCF[3] }, 4, 2)); dot(g, CCF[1], 4, 10, 5, 11, 6, 11, 9, 12, 10, 11, 12, 10); dot(g, CCF[2], 5, 10, 10, 12, 7, 11); };
// 香囊、荷包：束口小袋加穗
const sachet = (A, B, m, P) => (g) => { cord(g, B[3], 0); ccL(g, (q) => { ball(q, 8, 8.4, 5, 4.4, A); R(q, B[3], 6, 3, 4, 1); R(q, A[3], 5, 2, 1, 1); R(q, A[2], 10, 2, 1, 1); }); if (m) PX(g, m, P || FIX, 8 - (m[0].length >> 1), 7); tuft(g, 8, 13, B); };
EBI.zy_sachet = sachet(T.red, T.au, ['.Y.', 'YWY', '.Y.']); EBI.nsb_xiang = sachet(T.red, T.yel, ['YYYY', '.YY.', 'YYYY']); EBI.fl_sachet = sachet(T.gbam, T.red, ['.G.', 'GWG', '.G.']);
EBI.dsx_purse = (g) => { sachet(T.blue, T.yel, ['YYYY', '.YY.', 'YYYY', 'Y..Y'])(g); };
// 紙與符
const charmF = (A, m, c, o = {}) => (g) => { ccL(g, (q) => { ddBox(q, 4, o.y || 2, 8, 13 - (o.y || 2) + 1, A, 0); if (o.cord) { R(q, o.cord, 7, 1, 2, 2); } }); R(g, c, 5, (o.y || 2) + 1, 6, 1); R(g, c, 5, 12, 6, 1); PX(g, m, Object.assign({ x: c }, FIX), 8 - (m[0].length >> 1), 5); };
const FUM = ['.xxxx.', '...x..', '.xxxx.', '.x.x..', '.xxxx.', '..x...'];
EBI.fsg_fu = (g) => { cord(g, T.blue[3], 0); charmF(T.yel, FUM, RED, { y: 3 })(g); dot(g, RED, 6, 0, 9, 0); };
EBI.scroll_back = (g) => { charmF(T.yel, ['.xxxx.', '.x..x.', '.x.xx.', '.x....', '..xxx.', '.....x'], RED)(g); };
EBI.dsx_charm = charmF(T.yel, ['xxxxxx', '..xx..', '.xxxx.', '..xx..', 'x.xx.x', '.x..x.'], '#d06a2a');
EBI.klx_charm = (g) => { charmF(T.yel, ['.xxxx.', 'x....x', 'x.xx.x', 'x....x', '.xxxx.', '..xx..'], RED)(g); dot(g, RED, 7, 13, 7, 14); };
EBI.fu_dingpo = (g) => { charmF(T.yel, ['..xx..', '.xxxx.', 'xx..xx', 'xx..xx', '.xxxx.', '..xx..'], T.pur[1])(g); };
EBI.fu_hushen = (g) => { charmF(T.yel, ['xxxxxx', 'xYYYYx', 'xYYYYx', '.xYYx.', '..xx..', '......'], T.green[1])(g); };
const elem = (A, m) => (g) => { ccL(g, (q) => { ddBox(q, 3, 1, 10, 14, T.yel, 1); }); R(g, A[1], 4, 2, 8, 1); R(g, A[1], 4, 13, 8, 1); PX(g, m, Object.assign({ 1: A[1], 2: A[2], 3: A[3], 4: A[4] }, FIX), 5, 4); };
EBI.ex_fu_fire = elem(T.red, ['...2..', '..22..', '.2222.', '22OO22', '2OYYO2', '2OYYO2', '.2222.']);
EBI.ex_fu_ice = elem(T.blue, ['..22..', '2.22.2', '.2332.', '223322', '.2332.', '2.22.2', '..22..']);
EBI.ex_fu_water = elem(T.blue, ['..22..', '..22..', '.2332.', '.2332.', '234332', '233332', '.2222.']);
EBI.ex_fu_thunder = elem(T.pur, ['...222', '..222.', '.222..', '222222', '..222.', '.222..', '222...']);
/* 龜甲、鱗、鬃 */
const shellF = (A, B) => (g) => { ccL(g, (q) => ball(q, 8, 8, 6.4, 6, A)); PX(g, B, { 1: A[1], 0: A[0], 4: A[4], '#': OUT }, 3, 3); };
EBI.zy_shell = shellF(T.gbam, ['..11111...', '.1.....1..', '1..111..1.', '1.1...1.1.', '1.1.1.1.1.', '1.1..11.1.', '1..1....1.', '.1..1111..', '..1.......', '...1111...']);
EBI.ss3_shell = (g) => { ccL(g, (q) => { ball(q, 3, 12, 1.6, 2, T.tan); ball(q, 13, 12, 1.6, 2, T.tan); ball(q, 8, 13, 1.6, 2, T.tan); }); ccL(g, (q) => ball(q, 8, 7.5, 6.4, 5.4, T.lea)); PX(g, ['...1111...', '.11....11.', '1..1111..1', '1.1....1.1', '1..1111..1', '.11....11.', '...1111...'], { 1: T.lea[0] }, 3, 4); };
const scaleF = (A, B) => (g) => { ccL(g, (q) => px(q, ['...4433...', '.44333322.', '4433333221', '4333333221', '4333333221', '4333333221', '.43333221.', '.43333221.', '..433221..', '...4321...', '....21....'], pal(A), 3, 2)); for (let i = 0; i < 3; i++) PX(g, ['1....1', '.1111.'], { 1: B }, 5, 5 + i * 2); dot(g, W, 5, 4, 6, 4); };
EBI.zd_lin = scaleF(T.teal, T.au[3]); EBI.bs3_scale = (g) => { scaleF(T.jade, T.jade[1])(g); }; EBI.nsb_dscale = (g) => { scaleF(T.red, T.au[3])(g); };
EBI.zy_mane = (g) => { ccL(g, (q) => { for (let i = 0; i < 5; i++) for (let j = 0; j < 11; j++) { const x = 3 + i * 2 + Math.round(Math.sin(j / 3.2 + i * .2) * 1.2); R(q, (j > 7 ? T.red : T.wht)[3 - (i > 2 ? 1 : 0)], x, 3 + j, 1, 1); R(q, (j > 7 ? T.red : T.wht)[1], x + 1, 3 + j, 1, 1); } }); ccL(g, (q) => { R(q, T.au[3], 3, 3, 10, 1); R(q, T.au[2], 3, 4, 10, 1); }); };
EBI.gy2_sun = (g) => { ccL(g, (q) => ball(q, 8, 8.5, 6.6, 5.4, T.stone)); PX(g, ['....Y.....', '....Y.....', '....YY....', '....Y.YY..', '....Y...Y.', '.YYYY.....'], FIX, 3, 5); dot(g, T.stone[1], 3, 8, 12, 9, 6, 12); };
EBI.zb_yan = (g) => { ccL(g, (q) => { ddBox(q, 2, 3, 12, 11, T.coal, 2); }); R(g, T.coal[0], 4, 5, 8, 7); R(g, '#20202c', 5, 6, 6, 5); R(g, T.blue[3], 6, 7, 3, 1); R(g, T.coal[4], 3, 4, 4, 1); ccL(g, (q) => { dia(q, 9, 13.6, 0, 1, T.bam, (a, v) => (v ? 1 : 3)); }); };
EBI.qg_jade = (g) => { ccL(g, (q) => px(q, GEM, pal(T.jade), 3, 4)); PX(g, ['1.1.', '.11.', '1..1'], { 1: T.jade[0] }, 6, 6); };
EBI.nsa_foxtail = (g) => { ccL(g, (q) => { ball(q, 9.5, 5.5, 4, 4.2, T.rust); ball(q, 7, 9.5, 4.2, 3.6, T.rust); ball(q, 4.4, 12, 2.4, 2, T.rust); }); ccL(g, (q) => { ball(q, 11.6, 3.6, 2.2, 2.2, T.wht); }, T.rust[1]); dot(g, T.rust[4], 7, 5, 6, 7, 5, 9); dot(g, W, 9, 10, 10, 9); R(g, '#8a7a70', 2, 14, 2, 1); };
EBI.nsa_fur = (g) => { ccL(g, (q) => { ball(q, 4.6, 6, 3.4, 3.2, T.wht); ball(q, 11, 6, 3.4, 3.2, T.wht); ball(q, 8, 10, 5.4, 4, T.wht); }); ccL(g, (q) => { R(q, T.pink[3], 3, 8, 10, 1); R(q, T.pink[2], 3, 9, 10, 1); }); dot(g, T.wht[1], 5, 5, 11, 6, 7, 12, 10, 12); };
EBI.zd_tuo = (g) => { ccL(g, (q) => { R(q, T.paper[4], 2, 1, 12, 14); }); R(g, '#3a3650', 3, 2, 10, 12); for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) if ((i + j) % 4) R(g, '#e8e4dc', 4 + i * 2, 3 + j * 2, 1, 1); R(g, RED, 11, 11, 2, 2); };
const bowlF = (A, o = {}) => (g) => { ccL(g, (q) => { ddPot(q, 8, 5, [14, 14, 13, 12, 10, 8], A); R(q, A[1], 5, 11, 6, 2); }); ccL(g, (q) => { ball(q, 8, 5.5, 6, 1.8, o.in || A); }, A[1]); if (o.m) PX(g, o.m, FIX, 6, 8); };
EBI.zd_ci = (g) => { bowlF(T.teal, { in: T.ice })(g); dot(g, W, 3, 7, 4, 8, 3, 8); dot(g, T.teal[1], 7, 9, 8, 8, 9, 9, 10, 8); };
EBI.xj_bowl = (g) => { bowlF(T.tan, { in: T.paper })(g); PX(g, ['RR', 'RR'], FIX, 10, 8); };
EBI.fl_water = (g) => { bowlF(T.wht, { in: T.ice })(g); R(g, W, 5, 5, 3, 1); R(g, T.blue[2], 3, 8, 9, 1); };
EBI.hyn_offer = (g) => { bowlF(T.stone, { in: T.ice })(g); ccL(g, (q) => { px(q, ['.443.4', '433333', '.332.2'], pal(T.blue), 5, 3); }); R(g, OUT, 6, 4, 1, 1); };
EBI.hyn_stone = (g) => { ccL(g, (q) => px(q, ['.....4433...', '..44433322..', '.4433322221.', '443332222111', '433322221110', '433222211100', '.3222111100.', '..21111000..'], pal(ramp('#48506e')), 2, 4)); dot(g, '#a8d8f8', 5, 7, 6, 6, 9, 9); };
EBI.xj_odd = (g) => { ccL(g, (q) => { ddPot(q, 8, 1, [6, 4, 4, 7, 10, 12, 12, 12, 11, 9, 7, 6, 6], T.pur); }); PX(g, ['.BB.......', 'BB..CC....', 'B.CC...Y..', '..C..YY...', '....Y..BB.', '......BB..'], FIX, 3, 6); };
EBI.zn_lantern = (g) => { ddLantern(g, 8, 3, 12, 9, T.red, 0); R(g, T.au[3], 7, 12, 1, 3); R(g, T.au[2], 8, 12, 1, 3); };
EBI.nsb_huadeng = (g) => { ddLantern(g, 8, 4, 12, 8, T.pink, 0); ccL(g, (q) => { ball(q, 4.6, 5, 2, 2.4, T.pink); ball(q, 11.4, 5, 2, 2.4, T.pink); }); };
EBI.nsb_qlamp = (g) => { ccL(g, (q) => { cone(q, 8, 1, 4, 6, T.red); ddBox(q, 4, 5, 8, 7, T.yel, 0); ddBox(q, 3, 12, 10, 2, T.red, 0); }); R(g, '#fff0b4', 5, 6, 6, 5); PX(g, ['R..R.', '.RRRR', '..RR.', '.R...'], FIX, 5, 7); R(g, T.au[3], 5, 14, 1, 1); R(g, T.au[3], 10, 14, 1, 1); };
EBI.nsb_chart = (g) => { sheetF(g, T.paper, 1); R(g, T.teal[3], 3, 4, 4, 3); R(g, T.teal[2], 3, 7, 2, 2); R(g, T.gbam[3], 8, 9, 4, 3); dot(g, RED, 5, 10, 9, 5, 11, 7); dot(g, '#8a7a70', 6, 9, 7, 8, 8, 7, 8, 6); };
// 攤開的一張：邊角捲、帶破角
function sheetF(g, A, torn) { ccL(g, (q) => { ddBox(q, 1, 2, 14, 12, A, 1); R(q, A[4], 2, 3, 12, 9); if (torn) { q.clearRect(12, 1, 4, 3); q.clearRect(1, 12, 2, 3); R(q, A[1], 11, 4, 3, 1); } }); }
EBI.nsb_fakemap = (g) => { sheetF(g, T.paper); R(g, T.ice[3], 3, 4, 10, 8); ccL(g, (q) => ball(q, 7.5, 8, 3, 2.4, T.gbam), T.gbam[1]); PX(g, ['R.R', '.R.', 'R.R'], FIX, 6, 6); dot(g, W, 11, 5, 4, 10, 12, 10); };
EBI.dsx_oldmap = (g) => { sheetF(g, ramp('#d8bc84')); R(g, T.lea[3], 4, 4, 3, 2); dot(g, T.dlea[2], 7, 6, 8, 7, 8, 8, 9, 9, 10, 9); R(g, T.navy[3], 10, 10, 4, 2); PX(g, ['R.R', '.R.', 'R.R'], FIX, 10, 4); dot(g, T.tan[1], 5, 11, 4, 9); R(g, T.tan[1], 8, 3, 1, 1); };
EBI.fl_trapmap = (g) => { sheetF(g, T.paper); dot(g, T.dlea[2], 4, 11, 5, 10, 6, 10, 7, 9, 8, 8, 8, 7, 9, 6); PX(g, ['1.1.1', '11111', '1...1', '11111'], { 1: T.dfe[1] }, 9, 8); ccL(g, (q) => ball(q, 5, 5.5, 2, 1.8, T.green), T.green[1]); R(g, RED, 10, 4, 2, 2); };
EBI.nsb_compass = (g) => { ccL(g, (q) => { ball(q, 8, 8.5, 6.4, 6.2, T.au); R(q, T.au[3], 7, 1, 2, 2); }); ccL(g, (q) => ball(q, 8, 8.5, 4.4, 4.2, T.wht), T.au[1]); dot(g, T.blk[2], 8, 5, 8, 12, 4, 8, 11, 8); for (let i = 0; i < 3; i++) { R(g, RED, 8 + i, 7 - i, 1, 1); R(g, T.navy[2], 7 - i, 9 + i, 1, 1); } R(g, GOLD, 7, 8, 1, 1); };
EBI.nsa_papersun = (g) => { ccL(g, (q) => { ball(q, 8, 8, 4.6, 4.6, T.yel); for (const [x, y] of [[8, 1], [8, 13], [1, 8], [13, 8], [3, 3], [12, 3], [3, 12], [12, 12]]) R(q, T.yel[2], x - (x === 8 ? 1 : 0), y - (y === 8 ? 1 : 0), 2, 2); }); R(g, OUT, 8, 7, 2, 2); dot(g, RED, 5, 9, 6, 10, 7, 10, 10, 10); };
EBI.nsa_sunstone = (g) => { ccL(g, (q) => ball(q, 8, 8.5, 6, 5.4, T.blk)); ringG0(g, 8, 8.5, 3.6, 2.5, T.au); R(g, T.blk[4], 4, 5, 2, 1); };
const ringG0 = (g, x, y, r, r2, t) => ringF(g, x, y, r, r2, t);
EBI.klx_moongem = (g) => { ccL(g, (q) => px(q, GEM, pal(T.red), 3, 4)); PX(g, ['.WW', 'WW.', 'WW.', '.WW'], { W: '#ffd8c8' }, 7, 6); };
EBI.bsx_shumu = (g) => { ccL(g, (q) => ball(q, 8, 8, 5.4, 5.4, ramp('#8a3448'))); ccL(g, (q) => ball(q, 8, 8, 3.2, 2.4, T.yel), T.red[0]); R(g, OUT, 7, 6, 2, 4); R(g, W, 5, 4, 2, 1); };
EBI.nsa_cujing = (g) => { ccL(g, (q) => { px(q, ['..42.', '.4331', '.4331', '43321', '43321', '43321', '.321.'], pal(T.cu), 1, 7); px(q, ['.421', '4331', '4331', '4321', '4321', '4321'], pal(T.cu), 11, 8); }); ccL(g, (q) => px(q, ['..42..', '.4332.', '433321', '433321', '433221', '433221', '433221', '433221', '433221', '433221', '.3321.', '..21..'], pal(ramp('#f0603a')), 5, 2)); R(g, '#ffe0a0', 6, 5, 1, 5); };
EBI.dsx_vessel = (g) => { ccL(g, (q) => { ball(q, 8, 3.5, 4, 2.3, T.jade); ddPot(q, 8, 5, [12, 12, 11, 8], T.jade); ccCyl(q, 7, 9, 3, 3, T.jade); ddPot(q, 8, 12, [8, 10], T.jade); }); R(g, T.jade[0], 3, 5, 10, 1); dot(g, T.au[3], 4, 7, 6, 7, 8, 7, 10, 7); dot(g, T.rust[3], 11, 7, 5, 13); R(g, T.jade[1], 7, 1, 2, 1); };
EBI.dsx_jade = (g) => { ccL(g, (q) => { ddBox(q, 3, 2, 10, 12, T.jade, 2); }); R(g, T.jade[0], 5, 4, 6, 8); R(g, T.jade[3], 6, 5, 4, 6); PX(g, ['1..1', '1111', '#11#', '1111', '.11.'], { 1: T.jade[4], '#': OUT }, 6, 5); };
EBI.klx_sheng = (g) => { ccL(g, (q) => { ball(q, 3.6, 8, 2.6, 5, T.wj); ball(q, 12.4, 8, 2.6, 5, T.wj); ddBox(q, 4, 6, 8, 4, T.wj, 0); }); ccL(g, (q) => ball(q, 8, 8, 2, 2, T.jade)); dot(g, W, 3, 5, 12, 5); };
EBI.hwx_medal = (g) => { ccL(g, (q) => { px(q, ['22...11', '322.221', '.32221.', '..321..'], pal(T.blue), 4, 1); }); ccL(g, (q) => ball(q, 8, 9.8, 4.8, 4.6, T.bz)); PX(g, ['.0.0.', '00000', '.0Y0.', '00000', '.0.0.'], { 0: T.bz[0], Y: GOLD }, 6, 7); };
EBI.hwx_badge = (g) => { cord(g, T.red[3], 0); ccL(g, (q) => { ddBox(q, 3, 3, 10, 11, T.bz, 2); }); PX(g, ['..00..', '.0000.', '..00..', '.0000.', '..00..', '000000'], { 0: T.bz[0] }, 5, 5); };
EBI.hwx_trinket = (g) => { ccL(g, (q) => ball(q, 8, 9, 5.2, 4.4, T.jade)); R(g, W, 5, 6, 2, 1); R(g, T.jade[4], 9, 11, 2, 1); };
EBI.fsg_bell = (g) => { ccL(g, (q) => { R(q, T.red[3], 7, 11, 3, 4); R(q, T.red[1], 9, 11, 1, 4); }); bellF(g, T.au); };
function bellF(g, A) { ccL(g, (q) => { ringF(q, 8, 2.8, 1.9, .8, T.red); }); ccL(g, (q) => ddPot(q, 8, 4, [4, 6, 8, 8, 8, 10, 12], A)); R(g, A[0], 3, 9, 10, 1); R(g, OUT, 7, 11, 2, 1); }
EBI.yx_x_klxd = (g) => { bellF(g, T.bz); ccL(g, (q) => ball(q, 8, 12.4, 1.6, 1.6, T.bz)); };
EBI.yx_x_bsxz = (g) => { bellF(g, T.bone); dot(g, T.bone[1], 6, 7, 9, 7); ccL(g, (q) => { R(q, T.bone[3], 7, 12, 2, 3); }); };
EBI.yzh_thread = (g) => { ccL(g, (q) => { ddBox(q, 3, 2, 10, 3, T.bone, 1); ddBox(q, 3, 11, 10, 3, T.bone, 1); }); ccL(g, (q) => { for (let y = 5; y < 11; y++) for (let x = 4; x < 12; x++) R(q, T.blk[(x + y) % 3 === 0 ? 3 : x > 9 ? 0 : 1], x, y, 1, 1); }); dot(g, RED, 12, 9, 13, 10, 14, 11, 14, 12, 13, 13); };
EBI.hwx_kmodel = (g) => { ccL(g, (q) => { ball(q, 8, 9.5, 5, 3, T.cu); }); ccL(g, (q) => { R(q, T.au[4], 1, 3, 14, 1); R(q, T.au[2], 1, 4, 14, 1); R(q, T.au[1], 7, 5, 2, 2); ball(q, 8, 2.8, 1.4, 1.4, T.red); }); ccL(g, (q) => { ball(q, 4.6, 12.6, 1.9, 1.9, T.au); ball(q, 11.4, 12.6, 1.9, 1.9, T.au); }); R(g, T.ice[3], 5, 8, 3, 2); R(g, W, 5, 8, 1, 1); };
EBI.nsb_cbox = (g) => { ccL(g, (q) => { for (const x of [2, 6, 10]) ddBox(q, x, 3, 4, 4, T.cu, 1); }); ccL(g, (q) => { ccPlank(q, 1, 7, 14, 8, T.wood, 4, 3); R(q, T.wood[4], 1, 7, 14, 1); }); R(g, T.dfe[2], 3, 7, 1, 8); R(g, T.dfe[2], 12, 7, 1, 8); };
/* ---------- 工具 ---------- */
EBI.stove = (g) => { ccL(g, (q) => { ringF(q, 8, 4, 4.4, 3.2, T.dfe); }); ccL(g, (q) => { ddPot(q, 8, 5, [8, 11, 12, 12, 12, 11, 9], T.clay); R(q, T.clay[1], 4, 12, 2, 3); R(q, T.clay[0], 10, 12, 2, 3); }); R(g, OUT, 6, 8, 4, 3); R(g, CCF[1], 6, 9, 4, 2); R(g, CCF[2], 7, 9, 2, 2); ccL(g, (q) => { ddBox(q, 4, 4, 8, 2, T.dwd, 0); }); };
const ding = (A, B, glow) => (g) => { ccL(g, (q) => { R(q, A[3], 3, 2, 2, 4); R(q, A[1], 11, 2, 2, 4); R(q, A[2], 3, 12, 2, 3); R(q, A[1], 7, 13, 2, 2); R(q, A[0], 11, 12, 2, 3); }); ccL(g, (q) => ddPot(q, 8, 5, [12, 12, 12, 12, 12, 11, 9, 6], A)); R(g, A[0], 2, 6, 12, 1); ccL(g, (q) => ball(q, 8, 9.5, 2.2, 2, B), A[0]); if (glow) dot(g, glow, 7, 9, 8, 9, 7, 8); };
EBI.stove_bronze = (g) => { ding(T.jade, T.au)(g); };
EBI.stove_ancient = (g) => { ccL(g, (q) => { ball(q, 8, 2.4, 1.6, 1.4, T.au); ddBox(q, 5, 3, 6, 3, T.dfe, 1); ddBox(q, 3, 5, 10, 3, T.dfe, 1); }); ccL(g, (q) => { ddPot(q, 8, 8, [12, 13, 12, 10], T.dfe); R(q, T.dfe[2], 3, 12, 2, 3); R(q, T.dfe[1], 11, 12, 2, 3); }); R(g, OUT, 5, 8, 6, 3); R(g, '#8c5cd0', 5, 9, 6, 2); R(g, '#d0a4ff', 7, 9, 2, 2); };
EBI.pot_walk = (g) => { ccL(g, (q) => ringF(q, 8, 6.5, 6, 4.9, T.dwd)); g.clearRect(0, 8, 16, 8); ccL(g, (q) => { ddPot(q, 8, 7, [14, 14, 13, 12, 10, 8], T.dfe); }); ccL(g, (q) => ball(q, 8, 7.5, 6, 1.6, ramp('#e8b468')), T.dfe[4]); dot(g, '#74c45c', 6, 7, 10, 7); };
EBI.pickaxe = (g) => { ccL(g, (q) => stick(q, 1, 12, T.wood, 2)); ccL(g, (q) => { for (let y = 1; y < 15; y++) for (let x = 1; x < 15; x++) { const r = Math.hypot(x - 4.5, y - 11.5); if (r > 8.4 && r < 10.9 && x > 3 && y < 13) R(q, T.fe[r > 10.1 ? 4 : r > 9.2 ? 3 : 1], x, y, 1, 1); } }); ccL(g, (q) => { R(q, T.au[3], 11, 4, 2, 1); R(q, T.au[2], 11, 5, 2, 1); }); };
function trapF(g, A, F) { ccL(g, (q) => { ringF(q, 8, 9, 6.6, 4.8, A); }); ccL(g, (q) => { for (const [x, y] of [[3, 6], [5, 4], [8, 3], [10, 4], [12, 6]]) { R(q, F[4], x, y, 1, 2); R(q, F[2], x, y + 2, 1, 1); } for (const [x, y] of [[4, 10], [7, 11], [10, 10]]) { R(q, F[4], x, y, 2, 1); R(q, F[3], x, y + 1, 2, 1); } }); }
EBI.trap = (g) => { trapF(g, T.dfe, T.fe); ccL(g, (q) => ball(q, 8, 8.5, 1.6, 1.4, T.red)); };
EBI.qg_snare = (g) => { trapF(g, T.au, T.cu); gearF(g, 8, 9, 2.6, T.teal); };
// 齒輪
function gearF(g, cx, cy, r, A, hole) { ccL(g, (q) => { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; ball(q, cx + Math.cos(a) * r, cy + Math.sin(a) * r, r * .32 + .3, r * .32 + .3, A); } ball(q, cx, cy, r, r, A); }); if (r > 3) { ccL(g, (q) => ball(q, cx, cy, r * .42, r * .42, hole || T.dfe), A[1]); } else R(g, OUT, Math.round(cx) - 1, Math.round(cy) - 1, 2, 2); }
EBI.qg_gear = (g) => { gearF(g, 8, 8, 5.2, T.bz, T.dwd); };
EBI.qg_core = (g) => { gearF(g, 8, 8, 5.4, T.cu, ramp('#8ae8f0')); R(g, W, 7, 7, 1, 1); };
EBI.qg_cog = (g) => { gearF(g, 8, 8, 4.8, T.cu); g.clearRect(11, 1, 5, 4); dot(g, OUT, 11, 5, 12, 5, 10, 4, 10, 3); };
EBI.hwx_cog = (g) => { gearF(g, 8, 8, 5.4, T.teal, T.au); for (let i = 0; i < 6; i++) dot(g, T.teal[0], 8 + Math.round(Math.cos(i * 1.05) * 3.6), 8 + Math.round(Math.sin(i * 1.05) * 3.6)); };
EBI.qg_spring = (g) => { ccL(g, (q) => { for (let i = 0; i < 4; i++) { R(q, T.fe[4], 4, 2 + i * 3, 7, 1); R(q, T.fe[2], 5, 3 + i * 3, 8, 1); R(q, T.fe[1], 11, 4 + i * 3, 2, 1); } }); ccL(g, (q) => { R(q, T.au[3], 5, 1, 6, 1); R(q, T.au[2], 5, 14, 6, 1); }); };
EBI.fubi = (g) => { ccL(g, (q) => { ddBox(q, 1, 6, 14, 9, T.red, 1); }); R(g, T.red[0], 3, 8, 10, 5); ccL(g, (q) => { R(q, T.yel[3], 3, 9, 5, 4); }); R(g, RED, 4, 10, 3, 1); ccL(g, (q) => { stick(q, 6.4, 14, T.bam); dia(q, 4.4, 7, -1, 1, T.coal, (a, v) => (v < 0 ? 3 : 1)); }); R(g, T.au[3], 7, 14, 2, 1); };
EBI.pick = (g) => { ccL(g, (q) => { stick(q, 3, 13.6, T.fe); R(q, T.fe[3], 12, 4, 2, 1); R(q, T.fe[2], 13, 5, 1, 1); }); ccL(g, (q) => { ringF(q, 4, 12, 2.8, 1.2, T.au); }); ccL(g, (q) => { for (let i = 0; i < 6; i++) { R(q, T.dfe[3], 7 + i, 10 + (i >> 1), 1, 1); R(q, T.dfe[1], 7 + i, 11 + (i >> 1), 1, 1); } R(q, T.dfe[3], 13, 11, 1, 2); }); };
EBI.shovel = (g) => { ccL(g, (q) => { stick(q, 6, 12.5, T.wood, 2); }); ccL(g, (q) => { dia(q, 12, 13.8, -3, 3, T.dwd, (a, v) => (v < 0 ? 3 : 2)); }); ccL(g, (q) => dia(q, 1, 7.4, (a) => -Math.min(4, (a - .4) * 2.4), (a) => Math.min(4, (a - .4) * 2.4), T.fe, (a, v) => (v < -2 ? 4 : v < 0 ? 3 : v === 0 ? 1 : v < 3 ? 3 : 2))); };
EBI.hoe = (g) => { ccL(g, (q) => { stick(q, 1, 12.6, T.wood, 2); }); ccL(g, (q) => { px(q, ['....4433.', '..443333.', '.4433.332', '4433...21', '433......', '432......', '32.......'], pal(T.fe), 4, 1); }); };
EBI.hunt_knife = (g) => { ccL(g, (q) => { grip(q, 1.6, 6, T.dlea); }); ccL(g, (q) => dia(q, 6, 14.2, (a) => Math.max(-2, (a - 14.4) * 1.1), (a) => Math.min(3, (14.6 - a) * 2.4), T.fe, (a, v) => (v < 0 ? (Math.floor(a) % 2 && a < 11 ? 0 : 2) : v < 2 ? 3 : 4))); ccL(g, (q) => dia(q, 5.6, 6.4, -2, 2, T.bz)); };
EBI.m2_knife = (g) => { ccL(g, (q) => { ddBox(q, 1, 3, 10, 8, T.fe, 1); R(q, T.fe[4], 1, 9, 10, 2); R(q, T.fe[1], 1, 3, 10, 1); }); R(g, OUT, 3, 5, 1, 1); ccL(g, (q) => { ccLog(q, 11, 3, 4, 3, T.red); }); R(g, T.au[3], 10, 3, 1, 4); R(g, T.au[3], 12, 3, 1, 3); };
EBI.dh_pick = (g) => { ccL(g, (q) => { stick(q, 5, 13.8, T.dwd, 2); dia(q, 11.6, 13.2, -1, 1, T.red); }); ccL(g, (q) => dia(q, 1, 7, (a) => -Math.min(2, (a - .8) * 1), (a) => Math.min(2, (a - .8) * 1), T.fe)); dot(g, T.ice[4], 2, 10, 4, 14, 6, 13); };
const rod = (A, B, r) => (g) => { R(g, '#f4ecd8', 13, 2, 1, 7); ccL(g, (q) => { stick(q, 1, 13.6, A); dia(q, 1, 5, -1, 1, B, (a, v) => (v < 0 ? 3 : 1)); }); if (r) ccL(g, (q) => ball(q, 7.5, 10.8, 2.2, 2.2, r)); ccL(g, (q) => { R(q, T.red[3], 12, 8, 2, 2); R(q, W, 12, 10, 2, 1); }); dot(g, T.fe[1], 13, 12, 12, 13, 11, 12); };
EBI.rod_bamboo = rod(T.gbam, T.tan); EBI.rod_good = rod(T.lea, T.red, T.au);
EBI.tarp = (g) => { ccL(g, (q) => { ccCyl(q, 2, 7, 2, 8, T.wood); ccCyl(q, 12, 7, 2, 8, T.wood); }); ccL(g, (q) => { for (let j = 0; j < 7; j++) { const k = 2 + j; for (let x = 8 - k; x < 8 + k; x++) if (x > 0 && x < 15) R(q, T.blue[(x < 8 ? 3 : 2) + (j === 0 ? 1 : 0) - (j === 6 ? 1 : 0)], x, 2 + j, 1, 1); } }); for (let j = 0; j < 7; j++) { R(g, T.wht[3], Math.max(1, 6 - j + 1), 2 + j, 1, 1); R(g, T.wht[2], Math.min(14, 8 + j), 2 + j, 1, 1); } R(g, T.wht[3], 7, 2, 2, 7); };
EBI.bedroll = (g) => { ccL(g, (q) => { ccLog(q, 1, 5, 12, 9, T.blue); }); ccL(g, (q) => { ball(q, 12.5, 9.5, 2.5, 4.5, T.wht); }); R(g, T.blue[2], 12, 7, 2, 1); R(g, T.blue[2], 11, 8, 1, 3); R(g, T.blue[2], 12, 11, 2, 1); R(g, T.blue[2], 13, 9, 1, 1); for (const x of [3, 8]) { R(g, T.lea[3], x, 5, 2, 9); R(g, T.lea[1], x + 1, 5, 1, 9); } R(g, T.au[3], 3, 8, 2, 2); R(g, T.au[3], 8, 8, 2, 2); };
EBI.waterskin = (g) => { ccL(g, (q) => { R(q, T.red[2], 10, 4, 3, 1); R(q, T.red[2], 13, 5, 1, 5); R(q, T.red[1], 12, 10, 1, 1); }); ccL(g, (q) => { ddPot(q, 7.5, 4, [4, 6, 9, 11, 12, 12, 11, 10, 7], T.lea); }); ccL(g, (q) => { ddBox(q, 6, 1, 4, 3, T.bone, 0); }); ccL(g, (q) => px(q, ['.4.', '433', '.2.'], pal(T.blue), 6, 9), T.lea[1]); };
// 瓶罐
const JARP = [5, 6, 9, 11, 12, 12, 12, 11, 9, 7];
const jarF = (A, o = {}) => (g) => { ccL(g, (q) => ddPot(q, 8, 5, JARP, A)); ccL(g, (q) => { const c = o.lid || A; ddBox(q, 5, 2, 6, 3, c, 1); if (o.top) o.top(q); }); if (o.tie) { R(g, o.tie, 5, 5, 6, 1); R(g, o.tie, 10, 6, 2, 1); } if (o.m) PX(g, o.m, Object.assign({}, FIX, o.P), 8 - (o.m[0].length >> 1), 8); };
EBI.se_jar = (g) => { jarF(T.clay, { lid: T.paper, tie: RED })(g); dot(g, OUT, 6, 3, 8, 3, 9, 3); };
EBI.bxn_jar = (g) => { ccL(g, (q) => ddPot(q, 8, 6, [12, 13, 13, 13, 13, 12, 10], T.stone)); ccL(g, (q) => { ddWeave(q, 2, 3, 12, 3, T.bam, 1); }); R(g, T.stone[1], 3, 9, 10, 1); PX(g, ['G..G', '.GG.', 'G..G'], FIX, 6, 10); };
EBI.gc_jar = jarF(T.dlea, { lid: T.paper, tie: T.pur[3], m: ['P.P', '.P.', 'P.P'] });
EBI.gc_oil = jarF(T.coal, { lid: T.red, m: ['.G.', 'GGG', '.G.'] });
EBI.ex_oil = (g) => { ccL(g, (q) => { ringF(q, 12, 7.5, 2.8, 1.4, T.dlea); }); jarF(T.dlea, { lid: T.tan })(g); R(g, T.yel[3], 4, 8, 2, 4); R(g, T.yel[2], 6, 8, 5, 3); dot(g, W, 5, 8); };
EBI.zn_bomb = (g) => { ccL(g, (q) => ball(q, 7.5, 9.5, 5.8, 5.4, T.coal)); ccL(g, (q) => { ddBox(q, 5, 3, 5, 2, T.red, 0); }); PX(g, ['.R.', 'RYR', '.R.'], FIX, 6, 8); dot(g, T.tan[3], 9, 2, 10, 2, 11, 1); dot(g, CCF[2], 12, 1, 13, 0, 13, 2, 12, 0); dot(g, CCF[3], 12, 1); R(g, T.coal[4], 4, 7, 1, 2); };
EBI.zb_yao = (g) => { jarF(T.dfe, { lid: T.red, m: ['..O..', '.OYO.', '.OYO.', '..O..'] })(g); };
EBI.yzu_powder = (g) => { ccL(g, (q) => ddSack(q, 8, 15, 11, 9, T.coal)); PX(g, ['..O..', '.OYO.', 'OYWYO', '.OOO.'], FIX, 6, 9); };
const barrel = (A, m, o = {}) => (g) => { ccL(g, (q) => { ddPot(q, 8, 2, [10, 12, 12, 13, 13, 13, 13, 13, 13, 12, 12, 10], A); }); for (const y of [4, 11]) { R(g, T.dfe[3], 2, y, 12, 1); R(g, T.dfe[1], 9, y, 5, 1); } ccL(g, (q) => ball(q, 8, 3, 5, 1.4, o.top || A), A[0]); if (m) PX(g, m, FIX, 8 - (m[0].length >> 1), 6); };
EBI.nk_powder = (g) => { barrel(T.red, ['..Y..', '.YWY.', '.YYY.', '..Y..'])(g); dot(g, T.tan[4], 8, 1, 9, 0); };
const WHALE = ['.WWW..', 'WKWWW.', 'WWWW.W', '.WW.W.'];
EBI.hyn_cargo = barrel(T.wood, WHALE, { top: T.wht }); EBI.fq_bh_fat = barrel(T.bone, ['.BBB..', 'BKBBB.', 'BBBB.B', '.BB.B.'], { top: T.wht });
EBI.ev2_water = (g) => { ccL(g, (q) => ringF(q, 8, 6.5, 5.6, 4.6, T.dfe)); g.clearRect(0, 8, 16, 8); ccL(g, (q) => { ddPot(q, 8, 6, [13, 13, 12, 12, 12, 11, 11, 10], T.wood); }); ccL(g, (q) => ball(q, 8, 6.6, 5.4, 1.6, T.ice), T.wood[0]); R(g, T.dfe[2], 3, 10, 10, 1); R(g, W, 5, 6, 3, 1); };
EBI.sw3_ink = (g) => { ccL(g, (q) => { ddPot(q, 8, 5, [5, 8, 11, 12, 12, 12, 11, 9], T.ice); }); ccL(g, (q) => ddBox(q, 6, 1, 4, 4, T.dlea, 0)); R(g, T.wht[3], 4, 10, 8, 3); R(g, W, 4, 8, 1, 3); PX(g, ['1.1.1', '.1.1.'], { 1: T.ice[1] }, 6, 10); };
EBI.sw3_vial = (g) => { ccL(g, (q) => { ddPot(q, 8, 4, [4, 5, 8, 10, 10, 10, 10, 9, 7], T.wht); }); ccL(g, (q) => { ddBox(q, 5, 2, 6, 2, T.wht, 0); }); R(g, OUT, 7, 2, 2, 1); R(g, T.red[2], 5, 11, 6, 1); R(g, T.red[1], 6, 12, 4, 1); };
/* 燈 */
EBI.se_fflamp = (g) => { jarF(T.gbam, { lid: T.tan })(g); R(g, '#e8ff8a', 5, 8, 6, 5); dot(g, W, 6, 9, 9, 10, 7, 12); dot(g, '#e8ff8a', 1, 3, 14, 5, 2, 8); R(g, T.gbam[2], 8, 8, 1, 1); };
EBI.qg_lamp = (g) => { lampF(g, T.au); gearF(g, 8, 9, 2.4, T.cu); };
EBI.hyn_lamp = (g) => { ccL(g, (q) => { ringF(q, 8, 2.8, 2.2, 1.2, T.dfe); px(q, ['..444333..', '.44333322.', '4433333221', '4333333221', '4333333221', '4333333221', '4333332221', '4333332211', '.33332221.'], pal(T.ice), 3, 4); }); R(g, '#e8fcff', 6, 7, 4, 5); wickF(g, 7, 10); };
EBI.klx_lamp = (g) => { ccL(g, (q) => px(q, ['2...33...2', '43.4433.21', '4334433221', '4333333221', '.33333221.', '..222211..'], pal(T.pink), 3, 9)); ccL(g, (q) => { ddBox(q, 5, 4, 6, 6, T.yel, 1); }); R(g, '#fff0b4', 6, 6, 4, 3); wickF(g, 7, 7); R(g, T.ice[2], 1, 14, 3, 1); R(g, T.ice[2], 12, 14, 3, 1); };
EBI.fs_hedeng = (g) => { ccL(g, (q) => { ccCyl(q, 7, 5, 2, 5, T.wht); }); wickF(g, 7, 4); ccL(g, (q) => px(q, ['3....33....2', '43..4433..21', '433.4433.221', '433344333221', '.4333333221.', '..33333221..'], pal(T.pink), 2, 8)); R(g, T.blue[3], 1, 14, 14, 1); R(g, T.ice[3], 3, 15, 10, 1); };
EBI.hwx_lantern = (g) => { ccL(g, (q) => { R(q, T.dlea[2], 7, 1, 2, 2); ddBox(q, 4, 3, 8, 9, T.paper, 2); ddBox(q, 2, 12, 12, 2, T.wood, 0); }); R(g, '#ffe6a0', 6, 5, 4, 5); R(g, '#8a7a70', 7, 6, 2, 1); R(g, '#8a7a70', 7, 8, 1, 1); R(g, T.ice[2], 1, 14, 14, 1); };
EBI.hwx_mirror = (g) => { ccL(g, (q) => { ccCyl(q, 5, 10, 3, 3, T.bz); ddBox(q, 2, 13, 9, 2, T.bz, 0); }); ccL(g, (q) => ball(q, 6, 6.5, 5, 5, T.bz)); ccL(g, (q) => ball(q, 6.4, 6.5, 3.4, 3.6, T.yel), T.bz[1]); R(g, W, 6, 5, 2, 3); for (let i = 0; i < 3; i++) { R(g, '#fff0b4', 12, 3 + i * 3, 3, 1); } };
EBI.nsa_torch = (g) => { ccL(g, (q) => { stick(q, 1, 9, T.wood, 2); }); ccL(g, (q) => { dia(q, 8, 9.6, -2, 2, T.red); }); ccL(g, (q) => px(q, ['....1...', '..1.11..', '.112211.', '.1223211', '12233321', '12344321', '.1234421', '..12221.'], { 1: CCF[0], 2: CCF[1], 3: CCF[2], 4: CCF[3] }, 7, 1)); };
EBI.fs_candle = (g) => { ccL(g, (q) => { ccCyl(q, 6, 5, 4, 8, T.wht); ddBox(q, 3, 12, 10, 2, T.dfe, 1); }); R(g, W, 9, 7, 1, 2); dot(g, OUT, 7, 4); wickF(g, 7, 3); };
// 香：幾支香＋座，o.smoke 煙
const incF = (A, B, n, o = {}) => (g) => { ccL(g, (q) => { for (let i = 0; i < n; i++) { const x = Math.round(8 - (n - 1) * 1.5 + i * 3 - .5); R(q, A[3], x, 4 + (i % 2), 1, 9); R(q, A[1], x + 1, 4 + (i % 2), 1, 9); R(q, o.foot || A[2], x, 10, 2, 3); } }); for (let i = 0; i < n; i++) { const x = Math.round(8 - (n - 1) * 1.5 + i * 3 - .5); R(g, CCF[1], x, 4 + (i % 2), 2, 1); R(g, 'rgba(240,240,244,.8)', x + (i % 2), 1 + (i % 2), 1, 1); R(g, 'rgba(240,240,244,.8)', x + 1 - (i % 2), 2 + (i % 2), 1, 1); } ccL(g, (q) => { if (o.band) { R(q, B[3], 8 - (n * 3 >> 1) - 1, 8, n * 3 + 1, 2); R(q, B[1], 8 - (n * 3 >> 1) - 1, 10, n * 3 + 1, 1); } else ddPot(q, 8, 11, [12, 12, 10, 8], B); }); if (o.band && o.m) PX(g, o.m, FIX, 7, 8); };
EBI.fl_hunxiang = incF(T.wht, T.dfe, 3); EBI.gc_xiang = incF(T.pur, T.au, 3, { band: 1 }); EBI.nsa_fxiang = (g) => { incF(T.red, T.cu, 3)(g); }; EBI.ds_xiang = incF(T.jade, T.yel, 4, { band: 1, foot: T.red[3] }); EBI.ds_xiang2 = incF(T.lea, T.au, 2); EBI.zd_xiang = incF(T.gbam, T.jade, 3); EBI.incense = incF(T.bam, T.red, 4, { band: 1, foot: T.red[3] });
/* 箭：桿、羽、鏃 */
const HEAD = { n: ['44443', '.4332', '..332', '...22', '....1'], long: ['....44', '...433', '4.4332', '.4332.', '.3322.', '3..21.'], bone: ['.444.', '4##33', '4#333', '.3332', '..22.'] };
const arrowF = (A, F, h, t, n) => (g) => { ccL(g, (q) => { stick(q, 2, 12, A); }); ccL(g, (q) => { dia(q, 1.4, 5, (a) => (a < 2 ? -1 : -3), -1, F, (a, v) => (v === -3 ? 4 : 3)); dia(q, 1.4, 5, 1, (a) => (a < 2 ? 1 : 3), F, (a, v) => (v > 2 ? 1 : 2)); }); ccL(g, (q) => { px(q, HEAD[h], pal(t), 15 - HEAD[h][0].length, 1); }); };
EBI.s3_arrow = arrowF(T.wood, T.ice, 'n', T.fe); EBI.gy2_arrow = arrowF(T.bam, T.wht, 'n', T.fe); EBI.gy2_pierce = arrowF(T.dwd, T.red, 'long', T.dfe); EBI.gy2_whistle = (g) => { arrowF(T.bam, T.yel, 'bone', T.bone)(g); dot(g, '#a8d8f8', 6, 2, 5, 3, 13, 9, 12, 10); }; EBI.ds_arrow = arrowF(T.gbam, T.tan, 'n', T.gbam);
EBI.zb_bolt = (g) => { ccL(g, (q) => { stick(q, 2, 11, T.dwd, 2); }); ccL(g, (q) => { dia(q, 1.4, 4.4, -3, 3, T.navy, (a, v) => (v === 0 ? 1 : v < 0 ? 4 : 2)); }); ccL(g, (q) => px(q, ['.4444', '.4333', '44332', '.3322', '..2..'], pal(T.fe), 10, 1)); };
EBI.zn_rocket = (g) => { ccL(g, (q) => stick(q, 1, 9, T.bam)); ccL(g, (q) => { dia(q, 6.5, 12, -2, 2, T.red); dia(q, 12, 14.2, (a) => Math.max(-2, (a - 14.4) * 1.2), (a) => Math.min(2, (14.4 - a) * 1.2), T.au); }); ccL(g, (q) => { dia(q, 6, 7, -2, 2, T.au); }); dot(g, CCF[2], 6, 11, 7, 12, 5, 12, 8, 11); dot(g, CCF[1], 4, 13, 6, 13); };
EBI.nk_arrows = (g) => { ccL(g, (q) => { for (let i = 0; i < 4; i++) { const x = 3 + i * 3; R(q, T.bam[3], x, 4, 1, 10); R(q, T.bam[1], x + 1, 4, 1, 10); } }); ccL(g, (q) => { for (let i = 0; i < 4; i++) { const x = 2 + i * 3; R(q, T.wht[4], x, 1 + (i % 2), 1, 5); R(q, T.wht[3], x + 1, 1 + (i % 2), 1, 5); R(q, T.wht[1], x + 2, 2 + (i % 2), 1, 4); } }); ccL(g, (q) => { ddBox(q, 2, 8, 12, 3, T.red, 0); }); PX(g, ['.Y.', 'YWY', '.Y.'], FIX, 7, 8); };
EBI.gy2_head = (g) => { const one = (x, y) => ccL(g, (q) => px(q, ['..4..', '.443.', '44332', '43322', '.332.', '..2..', '..2..'], pal(T.fe), x, y)); one(9, 2); one(2, 3); one(6, 8); };
EBI.gy2_wax = (g) => { ccL(g, (q) => { ball(q, 8, 9, 6, 4.6, T.yel); }); R(g, W, 4, 7, 2, 1); PX(g, ['1.1.1', '.1.1.'], { 1: T.yel[1] }, 6, 9); ccL(g, (q) => { R(q, T.red[2], 11, 3, 1, 9); R(q, T.red[3], 10, 3, 1, 9); }); };
EBI.zn_pao = (g) => { const one = (x, y) => ccL(g, (q) => { ccCyl(q, x, y, 4, 8, T.red); R(q, T.au[3], x, y, 4, 1); R(q, T.au[2], x, y + 7, 4, 1); }); one(2, 5); one(10, 5); one(6, 6); dot(g, T.tan[4], 4, 3, 5, 2, 8, 4, 8, 3, 9, 2, 12, 3); dot(g, CCF[2], 6, 1, 10, 1, 12, 2); };
/* 哨、鈴、機關、雜工具 */
EBI.sw3_whistle = (g) => { ccL(g, (q) => { dia(q, 2, 13.6, -1, 1, T.bone); dia(q, 1.4, 3, -2, 2, T.bone); }); dot(g, OUT, 8, 7, 10, 5, 6, 9); ccL(g, (q) => { dia(q, 4, 5, -2, 2, T.pur); }); dot(g, '#dff', 13, 5, 14, 7, 11, 1); };
EBI.bs3_whistle = (g) => { ccL(g, (q) => px(q, ['.........33.', '.......4332.', '....443332..', '..44333321..', '.443##3321..', '4433##321...', '43333321....', '.332211.....'], pal(T.bone), 2, 5)); ccL(g, (q) => { ringF(q, 12.4, 4, 2, .9, T.red); }); };
EBI.yx_x_jiku = (g) => { cord(g, T.red[3], 0); ccL(g, (q) => { ccLog(q, 1, 6, 9, 5, T.au); ball(q, 10.5, 9.5, 4, 4, T.au); }); R(g, OUT, 6, 6, 2, 2); ccL(g, (q) => ball(q, 10.5, 9.5, 1.5, 1.5, T.cu), T.au[1]); };
EBI.qg_bird = (g) => { birdF(g, T.cu, T.au); };
EBI.hwx_toybird = (g) => { birdF(g, T.wood, T.red, 1); };
function birdF(g, A, B, legs) { if (legs) ccL(g, (q) => { R(q, T.fe[3], 6, 12, 1, 3); R(q, T.fe[3], 9, 12, 1, 3); R(q, T.fe[2], 5, 14, 2, 1); R(q, T.fe[2], 8, 14, 2, 1); }); ccL(g, (q) => { ball(q, 7, 9, 5, 4, A); ball(q, 10.6, 5.4, 3, 3, A); R(q, T.au[3], 13, 5, 2, 2); R(q, A[3], 1, 6, 2, 2); R(q, A[2], 1, 8, 2, 2); }); ccL(g, (q) => px(q, ['44332.', '433221', '.33221', '..211.'], pal(B), 4, 7), A[1]); R(g, OUT, 11, 4, 1, 2); if (!legs) { ccL(g, (q) => { R(q, T.fe[3], 6, 2, 1, 3); R(q, T.fe[3], 5, 1, 3, 1); }); } }
EBI.hwx_waterer = (g) => { ccL(g, (q) => { px(q, ['..43', '.432', '432.', '32..'], pal(T.au), 9, 5); ringF(q, 3.5, 8, 2.6, 1.4, T.au); }); ccL(g, (q) => ddPot(q, 7, 5, [7, 9, 10, 10, 10, 9, 8, 7], T.teal)); R(g, T.au[3], 3, 10, 8, 1); dot(g, GOLD, 6, 8, 7, 8, 6, 9, 7, 9); ccL(g, (q) => R(q, T.au[3], 5, 3, 5, 2)); dot(g, '#7cc4f8', 13, 9, 14, 11, 13, 12); };
EBI.zq_lasso = (g) => { ccL(g, (q) => { ringF(q, 9.5, 5.5, 5, 3.6, T.tan); px(q, ['...32', '..32.', '.32..', '432..', '.3221'], pal(T.tan), 2, 9); }); for (let i = 0; i < 7; i++) { const a = i * .9; dot(g, T.tan[1], 9 + Math.round(Math.cos(a) * 4), 5 + Math.round(Math.sin(a) * 4)); } ccL(g, (q) => ball(q, 6.5, 9, 1.4, 1.4, T.red)); };
EBI.wi_whet = (g) => { ccL(g, (q) => { px(q, ['..4444444444', '.44333333332', '443333333321', '222222222211', '222222222211', '1111111111..'], pal(ramp('#6c90b0')), 2, 6); }); dot(g, W, 7, 7, 8, 7, 9, 8, 10, 7); dot(g, '#7cc4f8', 5, 4, 11, 3, 11, 4); };
EBI.wi_an = (g) => { ccL(g, (q) => { ddBox(q, 3, 2, 10, 3, T.dlea, 1); R(q, T.dlea[2], 3, 4, 2, 4); R(q, T.dlea[1], 11, 4, 2, 4); }); for (const x of [1, 9]) { ccL(g, (q) => ddBox(q, x, 7, 6, 8, T.lea, 1)); ccL(g, (q) => { ddBox(q, x, 7, 6, 3, T.red, 0); }); R(g, GOLD, x + 2, 9, 2, 2); } };
EBI.wi_tuo = (g) => { ccL(g, (q) => { ball(q, 4.6, 9.6, 3.6, 4.6, T.tan); ball(q, 11.4, 9.6, 3.6, 4.6, T.tan); ddBox(q, 3, 5, 10, 5, T.tan, 1); }); ccL(g, (q) => { ddBox(q, 1, 6, 14, 2, T.red, 0); }); R(g, T.tan[1], 8, 8, 1, 4); PX(g, ['1.1', '.1.'], { 1: T.tan[1] }, 3, 10); PX(g, ['1.1', '.1.'], { 1: T.tan[1] }, 10, 10); };
EBI.zy_migu = (g) => { R(g, T.green[1], 8, 9, 1, 6); ccL(g, (q) => { ball(q, 5, 12.5, 2.4, 1.5, T.green); ball(q, 11.6, 12, 2.4, 1.5, T.green); }); ccL(g, (q) => { for (let i = 0; i < 5; i++) { const a = i * 1.257 - 1.57; ball(q, 8 + Math.cos(a) * 3.2, 6 + Math.sin(a) * 3, 2.1, 2.1, T.yel); } }, '#a87820'); ccL(g, (q) => ball(q, 8, 6, 1.6, 1.6, T.wht), T.yel[1]); dot(g, '#fff0b4', 1, 2, 14, 2, 1, 9, 14, 9); };
EBI.nsa_guizhi = (g) => { ccL(g, (q) => stick(q, 1, 12, T.dwd)); ccL(g, (q) => { ball(q, 5, 7, 2.6, 1.8, T.green); ball(q, 9.6, 11, 2.6, 1.8, T.green); ball(q, 10, 3.4, 2.4, 1.8, T.green); }); for (const [x, y] of [[6, 9], [9, 6], [12, 4]]) ccL(g, (q) => ddFlower(q, x - 1, y - 1, T.yel[3], '#f08a3a')); };
EBI.klx_leaf = (g) => { ccL(g, (q) => { stick(q, 1, 5, T.au); dia(q, 4, 14.2, (a) => -Math.min(4, (a - 3.4) * 1.8, (14.4 - a) * 1.2), (a) => Math.min(4, (a - 3.4) * 1.8, (14.4 - a) * 1.2), T.jade, (a, v) => (v === 0 ? T.au[4] : v === (Math.floor(a) % 3 ? 9 : 2) || v === (Math.floor(a) % 3 ? 9 : -2) ? T.au[3] : v < -2 ? 4 : v < 0 ? 3 : v < 3 ? 2 : 1)); }); };
const crysF = (g, A) => { ccL(g, (q) => { px(q, ['.42.', '4331', '4321', '4321', '4321'], pal(A), 1, 9); px(q, ['.42.', '4331', '4321', '4321', '4321', '4321'], pal(A), 11, 8); }); ccL(g, (q) => px(q, ['..42..', '.4332.', '443321', '443321', '443221', '443221', '443221', '443221', '443221', '443221', '443221', '.4321.'], pal(A), 5, 2)); R(g, W, 6, 5, 1, 4); };
EBI.s3_xionghuang = (g) => { ccL(g, (q) => { px(q, ['4............2', '.43........21.', '.433333332221.', '..4333332221..'], pal(T.paper), 1, 10); }); ccL(g, (q) => { ball(q, 8, 8.5, 4.6, 3.6, ramp('#f0963a')); }); R(g, '#ffe0a0', 6, 6, 2, 1); dot(g, T.paper[1], 6, 12, 10, 12); };
EBI.dh_tag = (g) => tagF(g, T.gbam, TURT, { p: { x: T.gbam[0] } });
/* ---------- 牌、信、包、箱 ---------- */
const TURT = ['.xxx..', 'xx.xxx', 'x.x.x.', 'xx.xxx', '.xxx..', 'x...x.'], TIG = ['xxxxx', '..x..', '.xxx.', '..x..', 'xxxxx'], DRAG = ['.xxx.', 'x...x', 'xxx..', '...x.', 'xxx..'], BIRD = ['x....', 'xx.xx', '.xxxx', '..xx.', '.x...'], TXT = ['xxxx', '.xx.', 'xxxx', '.xx.', 'x..x'], WAVE = ['.xx...', 'x..x.x', '....x.', '.xx...', 'x..x.x'], FOXE = ['x...x', 'xx.xx', 'xxxxx', '.xxx.', '..x..'], FISH = ['.xx.x', 'xxxx.', '.xx.x'], GEARE = ['.x.x.', 'xxxxx', '.x.x.', 'xxxxx', '.x.x.'], CRACK = ['..x..', '.x..x', '.xxx.', 'x..x.', '..x..', '.x...'], EYE = ['.....', 'xxxxx', '.xxx.', 'x.x.x'], BONEE = ['xx.xx', '.xxx.', '..x..', '.xxx.', 'xx.xx'], KILN = ['.xxx.', 'x...x', 'x.x.x', 'xxxxx'], STAR = ['..x..', '.xxx.', 'xxxxx', '.xxx.', '..x..'], NOTE = ['xxxx', '....', 'xxx.', '....', 'xxxx'];
// 牌：o.s 形狀（r 方牌、o 圓牌、t 上尖下方）、o.c 繩色、o.f 穗色、o.p 花樣的色、o.e 鑲邊
function tagF(g, A, m, o = {}) {
  if (!o.nc) cord(g, (o.c || T.red)[3], 0);
  if (o.f) tuft(g, 8, 13, o.f);
  const b = o.f ? 9 : 11;
  ccL(g, (q) => { if (o.s === 'o') ball(q, 8, 8, 5.2, o.f ? 4.8 : 5.4, A); else if (o.s === 't') { ddBox(q, 4, 4, 8, b, A, 0); R(q, A[4], 5, 3, 6, 1); R(q, A[4], 6, 2, 4, 1); } else ddBox(q, 3, 3, 10, b, A, 2); });
  if (o.e) { if (o.s === 'o') ringF(g, 8, 8, 5.2, 4.2, o.e); else { R(g, o.e[4], 4, 3, 8, 1); R(g, o.e[2], 4, 2 + b, 8, 1); } }
  PX(g, m, Object.assign({}, FIX, { x: A[0] }, o.p), 8 - Math.ceil(m[0].length / 2) + (m[0].length % 2 ? 0 : 0), (o.s === 't' ? 6 : o.f ? 6 : 6));
}
const tag = (A, m, o) => (g) => tagF(g, A, m, o);
const X = (c) => ({ x: c });
EBI.dogtag = tag(T.dfe, NOTE, { p: X(T.fe[4]) }); EBI.mil_tag = tag(T.dfe, STAR, { p: X('#f0907c'), c: T.blue });
EBI.kl_tag = tag(T.wood, TXT, { s: 't', c: T.fe }); EBI.zb_pai = tag(T.dwd, TURT, { p: X(T.tan[4]), c: T.blue }); EBI.zb_yaopai = tag(T.bz, TURT, { s: 'o', f: T.blue }); EBI.ss3_tag = tag(T.wht, BONEE, { s: 'o', p: X(T.blue[2]), c: T.blue });
EBI.zd_pai = tag(T.teal, DRAG, { e: T.au, f: T.jade, p: X(T.au[4]) }); EBI.hyn_token = tag(T.wht, ['.xxx..', 'x...x.', 'x.x...', 'x...x.', '.xxxx.'], { s: 'o', p: X(T.blue[1]), c: T.dfe }); EBI.zn_pai = tag(T.cu, BIRD, { s: 'o', f: T.red, p: X(T.yel[4]) }); EBI.sw3_badge = tag(T.dwd, ['x...x', 'xx.xx', '.xxx.', '..x..'], { p: X(T.pur[4]), c: T.pur }); EBI.sw3_token = (g) => { tagF(g, T.wood, CRACK, { f: T.red }); };
EBI.klx_tag = tag(T.tan, NOTE, { s: 't', c: T.dfe }); EBI.yx_x_guyao = (g) => { ccL(g, (q) => { ccCyl(q, 7, 8, 2, 7, T.dwd); }); ccL(g, (q) => px(q, ['4444444443..', '33333333332.', '333333333321', '22222222221.', '1111111111..'], pal(T.wood), 2, 3)); R(g, T.wood[0], 4, 5, 6, 1); R(g, T.wood[0], 8, 4, 1, 1); R(g, T.wood[0], 8, 6, 1, 1); };
EBI.yx_x_rift = (g) => { ccL(g, (q) => { ccCyl(q, 7, 9, 2, 6, T.dwd); ddBox(q, 2, 2, 12, 8, T.tan, 1); }); R(g, '#c8d4e8', 4, 4, 5, 1); R(g, '#c8d4e8', 6, 6, 6, 1); R(g, T.tan[0], 4, 8, 5, 1); };
EBI.yx_x_dsxsd = (g) => { ccL(g, (q) => { ccCyl(q, 4, 1, 3, 10, T.bam); ccCyl(q, 9, 2, 3, 10, T.bam); }); ccL(g, (q) => ccCyl(q, 6, 3, 4, 12, T.gbam)); R(g, RED, 6, 4, 4, 2); PX(g, ['xx', '..', 'xx', 'x.', 'xx'], X(T.gbam[0]), 7, 7); };
EBI.yx_x_nsatz = tag(T.lea, FOXE, { s: 'o', p: { x: W }, c: T.red }); EBI.yx_x_nsbwb = tag(T.wood, ['..x...', '..xx..', '..x...', 'xxxxxx', '.xxxx.'], { p: X(W), c: T.blue }); EBI.yx_x_nsbcu = tag(T.bz, ['x.x.x', 'xxxxx', 'x...x', 'xxxxx'], { f: T.blue }); EBI.yx_x_hwxw = tag(T.wht, GEARE, { p: X(T.teal[1]), c: T.teal });
EBI.qq3_pass = tag(T.blk, TIG, { s: 't', p: X('#f0903c'), c: T.red }); EBI.hst_token = tag(T.blk, ['..xx..', '.x..x.', 'x.WW.x', '.x..x.', '..xx..'], { s: 'o', p: X(T.blue[3]), c: T.blue }); EBI.zb_ling = (g) => { ccL(g, (q) => { px(q, ['....43....', '...4332...', '.44333321.', '4333333221', '4333333221', '4333333221', '4333333221', '4333333221', '4333333221', '4333333221', '.33333221.'], pal(T.red), 3, 1); }); R(g, T.au[3], 4, 4, 8, 1); R(g, T.au[3], 4, 11, 8, 1); PX(g, TXT, X(GOLD), 6, 6); R(g, T.au[2], 7, 13, 2, 2); };
EBI.zb_tiao = (g) => { ccL(g, (q) => { ddBox(q, 5, 1, 6, 14, T.tan, 0); }); R(g, OUT, 7, 2, 2, 1); PX(g, ['xxxx', '....', 'xx.x', '....', 'xxxx', '....', 'x.xx'], X(T.dlea[1]), 6, 5); R(g, RED, 9, 12, 2, 2); };
EBI.ds_tablet = (g) => { ccL(g, (q) => { ddBox(q, 5, 1, 6, 12, T.red, 1); ddBox(q, 2, 12, 12, 3, T.dwd, 1); }); R(g, T.au[3], 5, 2, 1, 10); R(g, T.au[2], 10, 2, 1, 10); PX(g, ['YY', '.Y', 'YY', 'Y.', 'YY', '.Y'], FIX, 7, 4); };
EBI.dsx_lot = (g) => { ccL(g, (q) => { ddBox(q, 5, 1, 6, 14, T.paper, 0); }); R(g, RED, 5, 1, 6, 3); R(g, W, 7, 2, 2, 1); PX(g, ['xx.x', '....', 'x.xx', '....', 'xxx.'], X('#8a7a70'), 6, 6); R(g, RED, 7, 12, 2, 2); };
// 信封：封口的三角、封蠟（圓）或封條
const envF = (A, seal, m) => (g) => { ccL(g, (q) => { ddBox(q, 1, 3, 14, 11, A, 1); }); for (let i = 0; i < 6; i++) { R(g, A[1], 2 + i, 4 + i, 1, 1); R(g, A[1], 13 - i, 4 + i, 1, 1); R(g, A[4], 3 + i, 4 + i, 1, 1); } R(g, A[1], 2, 12, 3, 1); R(g, A[1], 11, 12, 3, 1); ccL(g, (q) => ball(q, 8, 9, 2.4, 2.2, seal), seal[0]); if (m) dot(g, m, 7, 8, 8, 9); };
EBI.kl_letter = envF(T.tan, T.navy, W); EBI.fq_letter = (g) => { envF(T.paper, T.red, GOLD)(g); R(g, T.red[3], 2, 4, 1, 9); R(g, T.red[2], 13, 4, 1, 9); }; EBI.hs_letter = (g) => { ccL(g, (q) => { ddBox(q, 3, 1, 9, 6, T.gbam, 0); }); R(g, T.gbam[1], 5, 2, 5, 1); ccL(g, (q) => { ddBox(q, 1, 5, 14, 9, T.paper, 1); }); for (let i = 0; i < 5; i++) { R(g, T.paper[1], 2 + i, 6 + i, 1, 1); R(g, T.paper[1], 13 - i, 6 + i, 1, 1); } ccL(g, (q) => ball(q, 8, 10, 2.4, 2, T.blue), T.blue[0]); R(g, W, 7, 10, 2, 1); };
EBI.hwx_letter = (g) => { ccL(g, (q) => { ddBox(q, 3, 4, 10, 9, T.wht, 0); }); R(g, T.wht[1], 8, 5, 1, 7); R(g, T.wht[1], 4, 8, 8, 1); R(g, T.ice[2], 4, 11, 3, 1); PX(g, ['xx', '..', 'x.'], X('#8a7a70'), 5, 5); ccL(g, (q) => R(q, T.red[2], 11, 3, 2, 2)); };
EBI.nsa_letter = (g) => { arrowF(T.bam, T.wht, 'n', T.fe)(g); ccL(g, (q) => { px(q, ['.444444.', '43333332', '43333332', '43333332', '.222222.'], pal(T.paper), 4, 6); }); R(g, RED, 7, 6, 2, 5); };
EBI.hu_card = (g) => { ccL(g, (q) => { ddBox(q, 2, 2, 12, 12, T.red, 1); }); R(g, GOLD, 3, 3, 10, 1); R(g, GOLD, 3, 12, 10, 1); PX(g, ['Y.Y.Y.', 'YYYYYY', '.Y..Y.', 'YYYYYY', 'Y.YY.Y', 'YYYYYY'], FIX, 5, 5); ccL(g, (q) => { ball(q, 12.4, 12.8, 1.8, 1.6, T.wht); }); };
EBI.fs_hongbao = (g) => { ccL(g, (q) => { ddBox(q, 3, 1, 10, 14, T.red, 1); }); for (let i = 0; i < 4; i++) { R(g, T.red[1], 4 + i, 2 + i, 1, 1); R(g, T.red[1], 11 - i, 2 + i, 1, 1); } ccL(g, (q) => ringF(q, 8, 8.5, 3, 1, T.au), T.red[0]); R(g, T.au[3], 5, 13, 6, 1); };
// 紙：行字加印；o.torn 撕邊；o.m 花樣
const paperF = (A, o = {}) => (g) => { ccL(g, (q) => { ddPaper(q, 3, 1, 10, 13, 0, A); if (o.torn) { q.clearRect(11, 1, 2, 2); q.clearRect(12, 3, 1, 2); q.clearRect(3, 13, 2, 1); q.clearRect(7, 13, 2, 1); } if (o.fold) { R(q, A[1], 3, 7, 10, 1); } }); if (o.m) { R(g, A[4], 4, 3, 8, 8); PX(g, o.m, Object.assign({}, FIX, o.p), 8 - (o.m[0].length >> 1), 4); } if (o.s) { R(g, o.s, 9, 10, 3, 3); R(g, A[4], 10, 11, 1, 1); } };
EBI.gu_page = paperF(ramp('#dcbc80'), { torn: 1 }); EBI.nsb_recipe = paperF(T.paper, { torn: 1, m: ['.TTT..', '......', 'T.OO.T', '..OYO.', '.OYYO.', '..OO..'] }); EBI.gc_fang = paperF(T.yel, { fold: 1, s: T.pur[2] }); EBI.hst_pass = paperF(T.wht, { s: RED }); EBI.fq_cw_note = (g) => { ccL(g, (q) => { px(q, ['..4433....', '.433332...', '43333332..', '.33333332.', '..33333322', '...333322.', '....3322..', '.....21...'], pal(T.paper), 3, 4); }); dot(g, '#8a7a70', 6, 7, 7, 8, 8, 9, 8, 6, 9, 7, 10, 8); };
EBI.hwx_lampnote = (g) => { paperF(T.wht, { fold: 1 })(g); R(g, T.ice[2], 3, 10, 4, 4); R(g, T.ice[3], 4, 10, 3, 2); dot(g, '#7cc4f8', 2, 13, 5, 14); };
EBI.qg_planw = (g) => { sheetF(g, T.ice); R(g, T.blue[2], 4, 5, 3, 1); R(g, T.blue[1], 6, 6, 1, 3); R(g, T.blue[3], 8, 5, 3, 3); R(g, T.blue[2], 5, 10, 6, 1); dot(g, '#5c9ce4', 3, 13, 9, 14, 12, 13); };
EBI.hwx_blue = (g) => { sheetF(g, T.blue); ringG0(g, 6.5, 7.5, 3.2, 2.2, [W, W, W, W, W]); R(g, W, 6, 7, 1, 1); R(g, W, 10, 5, 3, 1); R(g, W, 10, 7, 3, 1); R(g, W, 10, 9, 3, 1); };
EBI.huangzhi = (g) => { for (const [x, y] of [[5, 1], [3, 3], [1, 5]]) ccL(g, (q) => ddBox(q, x, y, 9, 9, T.yel, 0)); };
EBI.yzh_white = (g) => { for (const [x, y] of [[5, 1], [3, 3], [1, 5]]) ccL(g, (q) => ddBox(q, x, y, 9, 9, T.wht, 0)); R(g, RED, 4, 9, 3, 1); };
EBI.fsg_paper = (g) => { ccL(g, (q) => ccLog(q, 1, 9, 13, 5, T.paper)); ccL(g, (q) => ccLog(q, 2, 5, 13, 5, T.paper)); ccL(g, (q) => ccLog(q, 1, 1, 13, 5, T.paper)); ccL(g, (q) => { R(q, T.green[3], 6, 1, 3, 13); R(q, T.green[1], 8, 1, 1, 13); }); };
EBI.fu_fei = (g) => { ccL(g, (q) => { ball(q, 6, 8, 4.4, 4.2, T.yel); ball(q, 10.4, 7, 3.8, 4, T.yel); ball(q, 8.6, 11, 4, 3, T.yel); }); dot(g, T.yel[1], 7, 6, 8, 7, 8, 8, 9, 10, 5, 10, 11, 9); dot(g, RED, 5, 7, 6, 8, 5, 9, 10, 5, 11, 6, 10, 11, 8, 12); };
// 卷軸：直立的一卷，A 紙、B 軸、C 帶
const rollF = (A, B, c, m) => (g) => { ccL(g, (q) => { ccLog(q, 1, 5, 14, 7, B); }); ccL(g, (q) => { ccLog(q, 3, 4, 10, 9, A); }); R(g, c[3], 7, 4, 2, 9); R(g, c[1], 8, 4, 1, 9); ccL(g, (q) => ball(q, 8, 8.5, 2.6, 2.4, c), c[0]); if (m) PX(g, m, FIX, 7, 8); };
const CL2 = { scroll_beng: [T.red, ['YY', 'YY']], scroll_xi: [T.teal, ['CC', 'CC']] };
for (const id in CL2) EBI[id] = rollF(T.paper, T.dwd, ...CL2[id]);
const LEAFP = (c, m) => paperF(ramp('#e0c88c'), { torn: 1, m, p: { x: c[1], y: c[3], z: c[4] } });
EBI.page_wufen = LEAFP(T.pur, ['...y..', '..yy..', '.yxyy.', '.yxxyy', 'yxzzxy', '.yxxy.']); EBI.page_duanwu = LEAFP(T.blue, ['x....x', '.x..x.', 'yyxxyy', '..xx..', '.x..x.', 'x....x']); EBI.page_huanhun = LEAFP(T.teal, ['.yyyy.', 'y....y', 'y.xx.y', 'y.x..y', '..xxxy', 'yyy...']); EBI.page_zhuhuo = LEAFP(T.red, ['..y...', '..yy.y', '.yyyy.', 'yxOOxy', 'yOYYOy', '.OYYO.']);
const tube = (A, c, m, p) => (g) => { ccL(g, (q) => { dia(q, 1.6, 13.4, -3, 3, A, (a, v) => (v < -1 ? 4 : v < 1 ? 3 : v < 2 ? 2 : 1)); dia(q, 1, 2.6, -4, 4, c, (a, v) => (v < 0 ? 3 : 1)); dia(q, 12.4, 14, -4, 4, c, (a, v) => (v < 0 ? 3 : 1)); }); if (m) PX(g, m, Object.assign({}, FIX, p), 8 - (m[0].length >> 1), 8 - (m.length >> 1)); };
EBI.qg_plan = tube(T.wht, T.teal, ['.x.x.', 'xxxxx', '.xYx.', 'xxxxx', '.x.x.'], X(T.teal[1])); EBI.fdm_plan = (g) => { tube(T.ice, T.blue)(g); ccL(g, (q) => ball(q, 8, 8, 2.4, 2.4, T.red)); }; EBI.klx_scroll = (g) => { tube(T.bam, T.dwd)(g); ccL(g, (q) => ball(q, 8, 8, 2.2, 2.2, T.coal)); }; EBI.fq_cw_scroll = (g) => { tube(T.gbam, T.pur)(g); ccL(g, (q) => ball(q, 8, 8, 2.2, 2.2, T.pur)); };
EBI.ex_po = (g) => crysF(g, T.ice);
EBI.bs3_pill = (g) => { ccL(g, (q) => px(q, ['4............2', '.43........21.', '.433333332221.', '..4333332221..'], pal(T.paper), 1, 10)); for (const [x, y] of [[5, 9.5], [11, 9.5], [8, 6]]) { ccL(g, (q) => ball(q, x, y, 2.7, 2.7, T.red)); R(g, '#ffd0c0', x - 1.5 | 0, y - 2 | 0, 1, 1); } };
/* ---------- 包袱、貨箱、糧袋 ---------- */
// 包袱：一塊布打個結
const bundleF = (A, o = {}) => (g) => { ccL(g, (q) => { ball(q, 8, 10, 6.2, 4.6, A); }); ccL(g, (q) => { px(q, ['.43...32.', '4332.3321', '.33343221', '...4332..'], pal(o.k || A), 3, 2); }); R(g, A[1], 5, 7, 1, 2); R(g, A[1], 10, 7, 1, 2); if (o.d) for (const [x, y] of [[4, 10], [7, 12], [11, 11], [8, 9]]) R(g, o.d, x, y, 1, 1); if (o.m) PX(g, o.m, Object.assign({}, FIX, o.p), 8 - (o.m[0].length >> 1), 9); if (o.x) o.x(g); };
EBI.road_pack = bundleF(T.blue, { d: W }); EBI.nsb_hidebox = bundleF(T.navy, { d: GOLD }); EBI.hs_bundle = bundleF(T.stone, { k: T.tan }); EBI.dsx_loot = bundleF(T.lea, { x: (g) => { ccL(g, (q) => { ringF(q, 12.5, 11.5, 2.3, 1.1, T.wht); }); } }); EBI.qq3_goods = bundleF(T.blue, { m: STAR, p: X(GOLD) }); EBI.hst_bag = bundleF(T.blk, { x: (g) => { R(g, T.blue[3], 4, 12, 8, 1); R(g, OUT, 4, 13, 8, 1); } }); EBI.hwx_tmgift = bundleF(T.pink, { k: T.wht }); EBI.ss3_parcel = bundleF(T.wht, { k: T.wht, m: BONEE, p: X(T.blue[2]) });
EBI.nh_wrap0 = bundleF(T.tan, { k: T.dlea, x: (g) => { ccL(g, (q) => stick(q, 10.6, 14.4, T.fe)); } }); EBI.nh_wrap1 = bundleF(T.tan, { k: T.blue, x: (g) => { ccL(g, (q) => ccCyl(q, 12, 2, 2, 6, T.wood)); } }); EBI.nh_wrap2 = bundleF(T.tan, { k: T.red, x: (g) => { ccL(g, (q) => ball(q, 12.6, 6.4, 1.8, 1.8, T.au)); } });
// 包裹：方包加十字繩；o.m 封記
const parcelF = (A, B, o = {}) => (g) => { ccL(g, (q) => { ddBox(q, 1, 3, 14, 11, A, 2); }); R(g, B[3], 7, 3, 2, 11); R(g, B[1], 8, 4, 1, 10); R(g, B[3], 1, 8, 14, 1); R(g, B[1], 1, 9, 14, 1); if (o.wax) { ccL(g, (q) => ball(q, 8, 8.6, 2.6, 2.4, o.wax), o.wax[0]); if (o.m) PX(g, o.m, FIX, 7, 8); } else ccL(g, (q) => px(q, ['43.32', '.434.', '32.21'], pal(B), 6, 5)); };
EBI.parcel = parcelF(T.tan, T.red); EBI.cult_parcel = parcelF(T.dlea, T.tan, { wax: T.red }); EBI.gy2_order = (g) => { ccL(g, (q) => dia(q, 1.4, 14, (a) => -2 - (a > 4 && a < 11 ? 1 : 0), 2, T.tan)); ccL(g, (q) => { dia(q, 4, 5, -3, 3, T.red); dia(q, 10, 11, -3, 3, T.red); }); ccL(g, (q) => { ringF(q, 3, 13, 1.7, 0, T.wood); }); };
const waveSeal = (g, y) => { R(g, T.blue[3], 1, y, 14, 3); PX(g, ['.WW..WW..WW...', 'W..WW..WW..WW.'], FIX, 1, y); R(g, T.blue[1], 1, y + 2, 14, 1); };
EBI.hs_seal = (g) => { ccL(g, (q) => ddBox(q, 1, 3, 14, 11, T.tan, 2)); waveSeal(g, 7); }; EBI.hs_seal_x = (g) => { ccL(g, (q) => ddBox(q, 1, 3, 14, 11, T.tan, 2)); waveSeal(g, 7); ccL(g, (q) => px(q, ['44332', '43332', '.3322', '..32.'], pal(T.wht), 9, 2)); R(g, OUT, 7, 7, 1, 3); R(g, OUT, 8, 6, 1, 2); };
// 麻袋：鼓鼓的，正面一個記號
const sackF = (A, m, p, c) => (g) => { ccL(g, (q) => { ddPot(q, 8, 4, [7, 10, 12, 12, 13, 13, 13, 13, 13, 12, 10], A); }); ccL(g, (q) => { ball(q, 8, 3, 3.6, 1.8, A); }); R(g, (c || T.red)[3], 5, 4, 6, 1); R(g, (c || T.red)[1], 9, 4, 2, 1); if (m) PX(g, m, Object.assign({}, FIX, p), 8 - (m[0].length >> 1), 8); };
EBI.hs_goods = (g) => { sackF(T.wht, 0, 0, T.blue)(g); R(g, T.blue[3], 2, 8, 12, 3); PX(g, ['WW..WW..WW..', '..WW..WW..WW'], FIX, 2, 8); }; EBI.fq_pkg = (g) => { sackF(T.dfe, 0, 0, T.blue)(g); PX(g, WAVE, X(T.ice[4]), 5, 8); }; EBI.fq_sack = (g) => { ccL(g, (q) => { ddPot(q, 11, 4, [4, 6, 7, 7, 7, 7, 7, 7, 7, 6], T.tan); }); ccL(g, (q) => { ddPot(q, 5.5, 5, [5, 7, 8, 9, 9, 9, 9, 9, 8], T.tan); }); R(g, T.blue[3], 4, 5, 4, 1); R(g, T.blue[3], 9, 4, 4, 1); PX(g, ['.xx.', 'x..x'], X(T.blue[2]), 4, 9); };
EBI.qq3_grain = sackF(T.tan, TIG, X(T.dlea[0])); EBI.xj_grain = sackF(T.paper, TIG, X(T.red[2]), T.dlea); EBI.fq_xw_grain = sackF(T.tan, TURT, X(T.teal[1]), T.teal); EBI.fdm_bathpack = sackF(T.wht, ['..x..', '.xxx.', 'xxwxx', '.xxx.'], { x: T.green[2], w: GOLD }, T.green); EBI.wg3_ash = (g) => { ccL(g, (q) => { px(q, ['4............2', '.43........21.', '.433333332221.', '..4333332221..'], pal(T.wht), 1, 10); }); ccL(g, (q) => ccMask(q, (p) => ball(p, 8, 12, 5, 6, ramp('#a04a4e')), (x, y) => y < 11)); dot(g, '#e8a0a0', 7, 7, 6, 9, 9, 8); }; EBI.klx_food = (g) => { sackF(T.navy, 0, 0, T.yel)(g); dot(g, GOLD, 5, 9, 8, 10, 10, 8, 6, 12, 10, 12); };
// 木箱：斜角木板；m 封記
const crateF = (A, o = {}) => (g) => { ccL(g, (q) => { ccPlank(q, 2, 4, 12, 10, A, 4, 5); R(q, A[4], 1, 3, 14, 2); R(q, A[3], 1, 4, 14, 1); R(q, A[1], 1, 13, 14, 2); R(q, A[3], 1, 5, 2, 8); R(q, A[1], 13, 5, 2, 8); }); if (o.band) { R(g, o.band[3], 3, 8, 10, 2); R(g, o.band[1], 3, 10, 10, 1); } if (o.wax) ccL(g, (q) => ball(q, 8, 9, 2.6, 2.6, o.wax), o.wax[0]); if (o.m) PX(g, o.m, Object.assign({}, FIX, o.p), 8 - (o.m[0].length >> 1), 7); };
EBI.hst_crate = (g) => { crateF(T.dwd)(g); R(g, T.blue[3], 1, 7, 14, 3); PX(g, ['.WW..WW..WW...', 'W..WW..WW..WW.'], FIX, 1, 7); }; EBI.fq_cargo = (g) => { crateF(T.wood, { band: T.navy, m: STAR, p: X(GOLD) })(g); }; EBI.xj_crate = (g) => { ccL(g, (q) => { for (let i = 0; i < 6; i++) R(q, T.yel[i % 3 + 1], 2 + i * 2, 1 + (i % 2), 2, 4); }); crateF(T.wood, { m: KILN, p: X(RED) })(g); }; EBI.zn_box = (g) => { ccL(g, (q) => { ddBox(q, 1, 4, 14, 10, T.cu, 1); }); R(g, T.cu[0], 1, 7, 14, 1); R(g, T.au[3], 3, 4, 2, 10); R(g, T.au[3], 11, 4, 2, 10); R(g, T.au[1], 4, 5, 1, 9); R(g, T.au[1], 12, 5, 1, 9); ccL(g, (q) => ball(q, 8, 8.5, 2.2, 2.2, T.red), T.red[0]); }; EBI.nsa_cargo = (g) => { ccL(g, (q) => { ddPot(q, 4.6, 5, [3, 4, 6, 7, 7, 7, 7, 6], T.lea); R(q, T.bone[3], 4, 4, 2, 1); }); ccL(g, (q) => { ddWeave(q, 8, 7, 7, 7, T.bam, 1); }); ccL(g, (q) => { ball(q, 10, 6.6, 1.9, 1.3, T.tan); ball(q, 13, 6.6, 1.7, 1.3, T.tan); }); ccL(g, (q) => { R(q, T.wood[3], 1, 2, 14, 1); R(q, T.wood[1], 1, 3, 14, 1); }); };
EBI.rust_box = (g) => { ccL(g, (q) => { ddBox(q, 1, 4, 14, 10, T.rust, 1); }); R(g, T.rust[0], 1, 8, 14, 1); dot(g, T.fe[2], 3, 5, 4, 5, 10, 6, 11, 6, 4, 11, 12, 11); dot(g, T.rust[4], 6, 6, 9, 11, 3, 10); dot(g, '#74c45c', 2, 12, 3, 12, 13, 5); ccL(g, (q) => { ddBox(q, 6, 7, 4, 4, T.fe, 1); }); R(g, OUT, 7, 9, 2, 1); };
EBI.xj_pillbox = (g) => { ccL(g, (q) => { ddBox(q, 2, 4, 12, 10, T.blk, 1); }); R(g, T.blk[0], 2, 7, 12, 1); R(g, T.wht[3], 7, 4, 3, 10); R(g, RED, 8, 9, 1, 3); }; EBI.xj_danbox = parcelF(T.paper, T.pur);
EBI.bs3_lure = (g) => { bundleF(T.dlea, { k: T.tan })(g); R(g, T.red[2], 4, 11, 3, 2); R(g, T.red[2], 9, 10, 3, 2); dot(g, T.red[3], 5, 11, 10, 10); };
EBI.bsx_supply = (g) => { ccL(g, (q) => { for (let i = 0; i < 3; i++) { ccCyl(q, 1 + i * 2, 4, 2, 10, T.wood); R(q, T.fe[4], 1 + i * 2, 2, 1, 2); R(q, T.fe[2], 2 + i * 2, 2, 1, 2); } }); ccL(g, (q) => { ddPot(q, 11, 5, [4, 6, 7, 8, 8, 8, 8, 7, 6], T.clay); R(q, T.clay[3], 9, 4, 4, 1); }); R(g, T.red[3], 1, 9, 6, 2); PX(g, ['.O.', 'OYO', '.O.'], FIX, 10, 8); };
EBI.fq_yw_lead = (g) => { wrapT(g); for (const [x, y] of [[5, 9], [11, 9], [8, 6]]) ccL(g, (q) => ball(q, x, y, 2.4, 2.4, ramp('#d04a62'))); dot(g, W, 4, 7, 10, 7, 7, 4); };
const wrapT = (g) => ccL(g, (q) => px(q, ['4............2', '.43........21.', '.433333332221.', '..4333332221..'], pal(T.paper), 1, 10));
EBI.wg3_lead = (g) => { dot(g, T.red[3], 8, 1, 8, 2, 9, 3, 9, 4, 8, 5); ccL(g, (q) => ball(q, 8, 10, 4.4, 4.2, ramp('#d04a62'))); R(g, W, 5, 8, 2, 1); R(g, W, 5, 9, 1, 1); R(g, '#ffc0c8', 9, 12, 2, 1); };
EBI.hwx_button = (g) => { ccL(g, (q) => ball(q, 8, 8, 5.4, 5.4, T.bone)); ringG0(g, 8, 8, 4.2, 3.4, [0, T.bone[1], T.bone[1], T.bone[1], T.bone[1]]); dot(g, OUT, 6, 6, 9, 6, 6, 9, 9, 9); };
// 旗
const flagF = (A, m, p, B) => (g) => { ccL(g, (q) => { ccCyl(q, 2, 2, 2, 13, T.wood); ball(q, 3, 2, 1.4, 1.2, T.au); }); ccL(g, (q) => { px(q, ['44333333221', '43333333221', '43333333221', '43333333221', '43333333221', '43333333221', '43332233221', '433....3322', '3........32'], pal(A), 4, 3); if (B) { R(q, B[3], 4, 3, 11, 1); } }); PX(g, m, Object.assign({}, FIX, p), 7, 5); };
EBI.qq_flag = flagF(T.red, ['.WWW.', 'WWKWW', '.WWW.'], {}); EBI.fl_bhflag = flagF(T.blk, TIG, X(W)); EBI.bsx_qi = flagF(T.blk, TURT, X(T.jade[4]), T.ice);
// 前人丟下的行囊（遠行撿到的）：各配一樣那一行人的東西
EBI.yx_x_tomb = bundleF(T.lea, { k: T.tan, x: (g) => { ccL(g, (q) => ccLog(q, 3, 11, 10, 3, T.paper)); R(g, T.red[2], 7, 11, 2, 3); } }); EBI.yx_x_bsxd = bundleF(T.navy, { k: T.wht, x: (g) => { ccL(g, (q) => { ball(q, 4, 13, 2.4, 1.4, T.ice); ball(q, 11.6, 12.8, 2.8, 1.6, T.ice); }); } }); EBI.yx_x_dsxsf = (g) => { parcelF(T.bam, T.dlea)(g); dot(g, '#7cc4f8', 3, 12, 12, 5, 13, 11, 4, 5); };
EBI.yx_x_nsald = (g) => { ccL(g, (q) => { ccCyl(q, 4, 1, 2, 7, T.wood); px(q, ['.44443.', '43...32'], pal(T.fe), 8, 2); ccCyl(q, 11, 2, 2, 6, T.wood); R(q, T.fe[3], 3, 1, 4, 3); }); ccL(g, (q) => ddPot(q, 8, 6, [12, 13, 13, 13, 13, 13, 12, 11], T.lea)); R(g, T.dlea[1], 2, 8, 12, 1); R(g, GOLD, 7, 8, 2, 2); };
EBI.yx_x_klxnest = (g) => { ccL(g, (q) => { ringF(q, 8, 5, 5, 4, T.dlea); }); ccL(g, (q) => ddPot(q, 8, 5, [6, 9, 11, 12, 12, 12, 12, 11, 9], T.tan)); ccL(g, (q) => { for (let i = 0; i < 4; i++) ball(q, 4 + i * 2.7, 6.2, 1.7, 1.5, T.wht); }); PX(g, ['R.R', '.R.', 'R.R'], FIX, 7, 10); };
/* ---------- 雜物、材料 ---------- */
EBI.ink = (g) => { ccL(g, (q) => dia(q, 1.6, 13.6, -3, 3, T.blk, (a, v) => (v < -1 ? 4 : v < 1 ? 2 : 1))); dot(g, GOLD, 6, 9, 7, 8, 8, 7, 9, 6, 7, 9, 9, 7); ccL(g, (q) => dia(q, 12, 13.6, -3, 3, T.red)); };
EBI.ledger = (g) => { bookF(g, T.navy, 1); }; EBI.nsb_ledger = (g) => { bookF(g, T.dlea, 1); PX(g, ['.xx.', 'x..x', 'x..x', '.xx.'], X(T.au[3]), 6, 8); }; EBI.qg_dict = (g) => { bookF(g, T.tan, 0); PX(g, GEARE, X(T.teal[1]), 5, 5); }; EBI.hwx_notes = (g) => { bookF(g, T.wht, 1); R(g, T.ice[2], 3, 11, 4, 2); };
// 線裝書：封面、左邊縫線、右下露出紙頁；lab＝白籤
function bookF(g, A, lab) { ccL(g, (q) => { ddBox(q, 3, 3, 11, 12, T.paper, 0); R(q, T.paper[1], 12, 5, 1, 9); R(q, T.paper[1], 4, 13, 9, 1); }); ccL(g, (q) => { ddBox(q, 2, 1, 11, 12, A, 0); }); R(g, A[1], 4, 2, 1, 10); for (let y = 2; y < 12; y += 3) R(g, T.wht[3], 2, y, 2, 1); if (lab) { R(g, T.wht[4], 6, 3, 5, 3); R(g, '#8a7a70', 7, 4, 3, 1); } }
EBI.kl_jade = (g) => { ccL(g, (q) => px(q, ['....4433....', '..44433322..', '.4443333222.', '444333332221', '443333322221', '433333222211', '.3332222211.', '...222211...'], pal(T.wj), 2, 4)); dot(g, W, 5, 6, 6, 5, 7, 5); R(g, T.jade[3], 8, 9, 3, 1); };
EBI.klx_jade = (g) => { ccL(g, (q) => px(q, ['....4433....', '..44433322..', '.4443333222.', '444333332221', '443333322221', '433333222211', '.3332222211.', '...222211...'], pal(T.wj), 2, 4)); dot(g, T.au[3], 4, 10, 5, 9, 6, 9, 7, 8, 8, 8, 9, 7, 10, 6, 11, 6); dot(g, W, 5, 6, 6, 5); };
EBI.qq2_jade_raw = (g) => { ccL(g, (q) => px(q, ROCK, pal(T.stone), 1, 3)); ccL(g, (q) => ball(q, 9.4, 8.6, 3, 2.5, T.jade), T.stone[0]); R(g, '#d8ffe8', 8, 7, 1, 1); };
EBI.fsg_silk = (g) => { ccL(g, (q) => { for (let y = 2; y < 14; y++) { const w = [8, 9, 10, 9, 7, 5, 5, 7, 9, 10, 9, 8][y - 2]; for (let i = 0; i < w; i++) { const x = Math.round(8 - w / 2) + i; R(q, T.wht[(x + (y > 7 ? 1 : 0)) % 3 === 0 ? 1 : i < w * .4 ? 4 : 3], x, y, 1, 1); } } }); ccL(g, (q) => { R(q, T.red[3], 5, 7, 6, 1); R(q, T.red[2], 5, 8, 6, 1); }); };
EBI.klx_pin = (g) => { ccL(g, (q) => { stick(q, 1, 9, T.bz); }); ccL(g, (q) => px(q, ['...443..', '..44334.', '..433333', '43.3322.', '4333322.', '.33322..', '..221...'], pal(T.navy), 7, 1)); dot(g, W, 12, 2); R(g, GOLD, 14, 3, 1, 1); };
// 柴：幾截短圓木疊著
EBI.wood = (g) => { logs3(g, T.wood, T.tan); }; EBI.wood_wet = (g) => { logs3(g, ramp('#66708a'), T.ice); dot(g, '#7cc4f8', 2, 3, 13, 2, 14, 5, 1, 5); };
function logs3(g, A, E1) { for (const [x, y] of [[3, 2], [0, 7], [5, 9]]) { ccL(g, (q) => { ccLog(q, x + 1, y, 7, 5, A); ball(q, x + 8, y + 2.5, 1.8, 2.5, A); }); ccL(g, (q) => ball(q, x + 8, y + 2.5, 1.9, 2.1, E1), A[0]); } }
EBI.wood_hard = (g) => { ccL(g, (q) => dia(q, 2, 13, -4, 4, T.dwd, (a, v) => ((v === 1 || v === -2) && a % 4 > 1 ? 0 : v < -2 ? 4 : v < 0 ? 3 : v < 3 ? 2 : 1))); ccL(g, (q) => { ball(q, 11.6, 4.4, 3.1, 3.1, T.tan); }, T.dwd[0]); ringG0(g, 11.6, 4.4, 1.9, 1.1, [0, T.tan[1], T.tan[1], T.tan[1], T.tan[1]]); };
const bambooF = (A, n) => (g) => { for (let i = 0; i < n; i++) ccL(g, (q) => { const o = (i - (n - 1) / 2) * 4; for (let y = 1; y < 15; y++) for (let x = 1; x < 15; x++) { const v = x + y - 15 - Math.round(o), a = (x + 15 - y) / 2; if (v < -1 || v > 1) continue; R(q, Math.floor(a + i * 2) % 5 === 0 ? A[0] : A[v < 0 ? 4 : v ? 1 : 3], x, y, 1, 1); } }); ccL(g, (q) => { dia(q, 6.6, 8.4, -n * 2 - 1, n * 2 + 1, T.red, (a, v) => (v < 0 ? 3 : 1)); }); };
EBI.ds_bamboo = bambooF(T.gbam, 3); EBI.gy2_bamboo = bambooF(T.bam, 3);
EBI.fsg_twig = (g) => { ccL(g, (q) => { stick(q, 1, 13, T.dwd, 2); R(q, T.dwd[3], 5, 5, 1, 4); R(q, T.dwd[2], 11, 8, 2, 1); }); dia(g, 3, 12, 0, 0, T.au, () => 4); ccL(g, (q) => { ball(q, 4.6, 3.8, 2.6, 2, T.red); ball(q, 12.6, 9.6, 1.9, 1.9, T.red); }); dot(g, GOLD, 4, 3, 12, 9); };
EBI.bark = (g) => { ccL(g, (q) => { px(q, ['..444333322.', '.43113133221', '433313311321', '431333133221', '433133311321', '433313133221', '431333113321', '433313331221', '.33133132221', '..332222211.'], pal(T.lea), 2, 3); }); ccL(g, (q) => ball(q, 3.4, 8, 2, 4.6, T.tan), T.lea[0]); R(g, T.lea[1], 3, 6, 1, 4); };
EBI.hs2_rope = (g) => { ccL(g, (q) => ringF(q, 8, 8, 6.6, 2, T.tan)); for (let i = 0; i < 26; i++) { const a = i * .242 * 1, r = 5.6; if (i % 2) dot(g, T.tan[1], Math.floor(8 + Math.cos(a) * r), Math.floor(8 + Math.sin(a) * r)); } ringG0(g, 8, 8, 4.6, 3.8, [0, T.tan[0], T.tan[0], T.tan[0], T.tan[0]]); ccL(g, (q) => { px(q, ['32..', '432.', '.432', '..32'], pal(T.tan), 11, 11); }); };
EBI.hu_rope = (g) => { ccL(g, (q) => { ringF(q, 5.2, 5.6, 3.6, 2, T.red); ringF(q, 10.8, 5.6, 3.6, 2, T.red); R(q, T.red[3], 6, 8, 1, 4); R(q, T.red[2], 9, 8, 1, 4); }); ccL(g, (q) => ball(q, 8, 7, 1.9, 1.9, T.red)); ccL(g, (q) => { for (const x of [5, 9]) { R(q, T.au[4], x, 11, 1, 4); R(q, T.au[2], x + 1, 11, 1, 4); } }); };
// 布：一捲
const clothF = (A, B) => (g) => { ccL(g, (q) => { ddBox(q, 1, 9, 13, 5, A, 1); }); ccL(g, (q) => { ccLog(q, 1, 3, 11, 7, A); ball(q, 12, 6.5, 2.6, 3.5, A); }); ringG0(g, 12, 6.5, 1.8, .9, [0, A[1], A[1], A[1], A[1]]); if (B) { R(g, B, 3, 3, 1, 7); R(g, B, 3, 10, 1, 4); R(g, B, 7, 3, 1, 7); R(g, B, 7, 10, 1, 4); } };
EBI.yzu_cloth = (g) => { clothF(T.wht, CCF[1])(g); dot(g, CCF[2], 5, 6, 9, 6, 5, 12, 10, 12); }; EBI.hwx_wrap = clothF(T.wht, 0); EBI.wn_strip = (g) => { ccL(g, (q) => { ccLog(q, 2, 4, 9, 8, T.wht); ball(q, 10.6, 8, 2.8, 4, T.wht); R(q, T.wht[3], 2, 11, 3, 3); R(q, T.wht[2], 3, 13, 3, 2); }); ringG0(g, 10.6, 8, 1.9, .9, [0, T.wht[1], T.wht[1], T.wht[1], T.wht[1]]); PX(g, ['.R.', 'RRR', '.R.'], FIX, 4, 7); };
EBI.gy2_glue = (g) => { jarF(T.bam, { lid: T.dwd })(g); R(g, T.yel[3], 5, 5, 1, 4); R(g, T.yel[3], 8, 5, 2, 5); R(g, T.yel[4], 5, 5, 5, 1); }; EBI.ss3_glue = (g) => { jarF(T.wht, { lid: T.dfe, m: BONEE, p: X(T.blue[2]), P: X(T.blue[2]) })(g); };
EBI.se_ice = (g) => { iceF(g, T.ice); }; EBI.bsx_sui = (g) => { ccL(g, (q) => px(q, ['....43....', '...4432...', '...4332...', '..443321..', '..443321..', '.44333221.', '.44332221.', '4433322211', '4433222211', '.43322211.', '..322211..'], pal(ramp('#7ea4f4')), 3, 2)); R(g, W, 6, 7, 1, 4); R(g, '#d8f4ff', 8, 8, 2, 3); dot(g, W, 13, 3, 2, 5, 13, 13); };
function iceF(g, A) { ccL(g, (q) => { px(q, ['...44444444.', '..44444444.1', '.44444444.21', '333333333221', '343333332221', '343333332221', '333333332221', '333333332221', '333333332211', '22222222221.'].map((r) => r.replace('.1', '41').replace('.21', '421')), pal(A), 2, 3); }); R(g, W, 4, 8, 1, 3); R(g, W, 5, 8, 2, 1); R(g, A[4], 8, 11, 2, 1); }
EBI.dregs = (g) => { ccL(g, (q) => ccMask(q, (p) => ball(p, 8, 13, 6.6, 6, T.dlea), (x, y) => y < 13)); dot(g, T.green[2], 6, 8, 9, 9, 4, 11, 11, 11); dot(g, T.green[3], 7, 8, 5, 11); dot(g, T.tan[3], 8, 11, 10, 9, 6, 10); ccWisp(g, 8, 6, 0); };
EBI.wh_compost = (g) => { ccL(g, (q) => ccMask(q, (p) => ball(p, 8, 14, 7, 7, T.dlea), (x, y) => y < 14)); dot(g, T.dlea[4], 5, 10, 9, 11, 7, 12); dot(g, T.dlea[0], 10, 12, 4, 12, 8, 9); ccL(g, (q) => { R(q, T.green[2], 8, 4, 1, 4); ball(q, 6, 3.6, 2, 1.4, T.green); ball(q, 10.6, 3, 2, 1.4, T.green); }); };
EBI.fm_ash = (g) => { ccL(g, (q) => ccMask(q, (p) => ball(p, 8, 13, 6.8, 6.4, T.stone), (x, y) => y < 13)); dot(g, T.coal[1], 5, 10, 9, 11, 11, 11, 7, 9); dot(g, CCF[1], 8, 9, 6, 11); dot(g, T.stone[4], 6, 8, 7, 7); };
EBI.bone_dust = (g) => { ccL(g, (q) => ccMask(q, (p) => ball(p, 8, 13, 6.4, 6.6, T.bone), (x, y) => y < 13)); dot(g, W, 6, 8, 5, 10, 8, 7); dot(g, T.bone[1], 9, 10, 11, 11, 7, 11); ccL(g, (q) => px(q, ['44.3', '.33.', '3.22'], pal(T.bone), 9, 3)); };
EBI.silver_sand = (g) => { ccL(g, (q) => ccMask(q, (p) => ball(p, 8, 13, 6.8, 6.4, ramp('#b8c4d8')), (x, y) => y < 13)); dot(g, W, 6, 8, 9, 9, 4, 11, 11, 11, 7, 11, 8, 7); dot(g, '#7c8ca8', 8, 10, 6, 10, 10, 10); dot(g, W, 13, 4, 12, 5, 14, 5, 13, 6, 3, 3); };
EBI.beast_blood = (g) => { ccL(g, (q) => ddPot(q, 8, 5, [5, 8, 10, 11, 11, 11, 10, 8], T.ice)); ccL(g, (q) => ddBox(q, 6, 2, 4, 3, T.dwd, 0)); ccMask(g, (p) => ball(p, 8, 9.4, 4.8, 3.6, T.red), (x, y) => y > 7); R(g, W, 5, 8, 1, 2); };
EBI.tinder = (g) => { ccL(g, (q) => { dia(q, 1.4, 9, -2, 2, T.bam, (a, v) => (Math.floor(a) % 4 === 0 ? 0 : v < 0 ? 4 : v < 2 ? 2 : 1)); }); ccL(g, (q) => { dia(q, 8, 10, -3, 3, T.red); }); ccL(g, (q) => px(q, ['..1..', '.121.', '12321', '13431', '.232.'], { 1: CCF[1], 2: CCF[2], 3: CCF[2], 4: CCF[3] }, 9, 1)); };
EBI.hwx_oldpart = (g) => { gearF(g, 5.5, 5.5, 3.4, T.rust); ccL(g, (q) => { dia(q, 4, 11, 4, 6, T.fe); ball(q, 13, 9, 1.8, 1.8, T.fe); ball(q, 7, 13, 1.8, 1.8, T.fe); }); dot(g, OUT, 12, 8, 6, 12); };
EBI.jigu = (g) => { ccL(g, (q) => { dia(q, 3.4, 12, -1, 1, T.fe); ball(q, 3.6, 12.2, 2.6, 2.6, T.fe); ball(q, 12.4, 3.6, 2.6, 2.6, T.fe); }); ccL(g, (q) => ball(q, 8, 8, 2.4, 2.4, T.au)); dot(g, OUT, 3, 12, 12, 3); R(g, OUT, 8, 8, 1, 1); };
/* 礦石：圓潤的石塊，露出一塊塊礦色的切面 */
const ROCK = ['.....4433.....', '..444433322...', '.44433333222..', '4443333332221.', '44333333322211', '43333333222211', '33333322222111', '.333222222111.', '..2222211111..'];
const oreF = (A, V, vs) => (g) => { ccL(g, (q) => px(q, ROCK, pal(A), 1, 3)); for (const [x, y, r] of vs) { ccL(g, (q) => ball(q, x, y, r, r * .9, V), A[0]); R(g, W, Math.floor(x - r * .4), Math.floor(y - r * .5), 1, 1); } };
EBI.ore_fe = oreF(T.dfe, ramp('#78b0e4'), [[6, 7.5, 2.6], [11, 9, 2.1]]); EBI.ore_cu = oreF(T.stone, T.cu, [[5.6, 8, 2.6], [10.6, 7.2, 2.2]]); EBI.yzu_ore = oreF(T.dlea, T.cu, [[5.6, 7.4, 2.2], [10, 9.6, 2], [10.4, 5.6, 1.5]]);
EBI.bog_iron = (g) => { ccL(g, (q) => { ball(q, 5, 7, 3.4, 3.2, T.rust); ball(q, 10.6, 6.6, 3.6, 3.4, T.rust); ball(q, 7.6, 11, 4, 3.2, T.rust); }); dot(g, T.rust[0], 7, 8, 8, 9, 6, 9); ball(g, 10.6, 5, 2, 1.2, T.green); dot(g, T.fe[4], 4, 6, 7, 11); };
EBI.ore_xs = (g) => crysF(g, ramp('#6a5aa8')); EBI.meteor = (g) => { ccL(g, (q) => px(q, ROCK, pal(T.coal), 1, 4)); dot(g, CCF[1], 5, 7, 6, 8, 7, 8, 8, 9, 10, 7, 9, 8, 11, 10, 4, 10); dot(g, CCF[2], 6, 7, 9, 9); dot(g, CCF[2], 13, 2, 11, 3, 14, 1); dot(g, CCF[1], 12, 2, 13, 3); };
EBI.zhusha = (g) => { oreF(ramp('#8c3a3a'), T.red, [[5.4, 7.6, 2.8], [10.6, 8.4, 2.4], [8.6, 5, 1.7]])(g); }; EBI.kl_mistgem = (g) => { ccL(g, (q) => px(q, GEM, pal(ramp('#d8506e')), 3, 3)); dot(g, W, 5, 5, 6, 4); R(g, '#f0dce8', 1, 10, 6, 1); R(g, '#f0dce8', 4, 12, 9, 1); R(g, '#f0dce8', 9, 9, 6, 1); };
EBI.kl_jadebit = (g) => { for (const [x, y, r] of [[4, 5, 2.2], [11, 4.6, 2], [7.6, 9, 2.6], [3.6, 12, 1.8], [12, 11.6, 2.2]]) { ccL(g, (q) => ball(q, x, y, r, r * .9, T.wj)); R(g, W, x - 1 | 0, y - 1.4 | 0, 1, 1); } };
EBI.yzu_sulfur = (g) => { ccL(g, (q) => { px(q, ['.443..', '443332', '433321', '333221', '.2221.'], pal(T.yel), 1, 8); px(q, ['.443..', '443332', '433321', '333221', '.2221.'], pal(T.yel), 9, 8); }); ccL(g, (q) => px(q, ['..4443..', '.4443332', '44333321', '43333221', '33332221', '.222211.'], pal(T.yel), 4, 3)); dot(g, W, 6, 4, 2, 9, 10, 9); };
const coalF = (hot) => (g) => { for (const [x, y, r] of [[4.4, 10, 3], [11.4, 10, 3.2], [8, 6, 3.4]]) { ccL(g, (q) => ball(q, x, y, r, r * .92, T.coal)); R(g, '#c0c0d4', x - 1.4 | 0, y - 1.8 | 0, 1, 1); if (hot) dot(g, CCF[1], x | 0, y + 1 | 0, (x | 0) + 1, y | 0); } };
EBI.yzu_coal = coalF(1); EBI.dsx_tan = (g) => { ccL(g, (q) => { for (const [x, y] of [[2, 3], [6, 2], [10, 3]]) ccCyl(q, x, y, 4, 12 - (y & 1), T.coal); }); for (const [x, y] of [[2, 3], [6, 2], [10, 3]]) { R(g, T.stone[2], x, y, 4, 1); R(g, T.coal[0], x + 1, y, 2, 1); } ccL(g, (q) => { R(q, T.tan[3], 2, 8, 12, 1); R(q, T.tan[1], 2, 9, 12, 1); }); };
EBI.ss3_stone = (g) => { ccL(g, (q) => px(q, ROCK, pal(T.wht), 1, 4)); dot(g, W, 5, 6, 6, 5, 4, 7); dot(g, T.stone[2], 9, 8, 10, 9, 6, 10); };
// 錠：三塊疊著
function ingF(g, A) { const one = (x, y) => ccL(g, (q) => px(q, ['.44443.', '4333332', '2222221', '2222211'], pal(A), x, y)); one(1, 9); one(8, 9); one(4, 4); }
EBI.pig_iron = (g) => { ingF(g, T.dfe); }; EBI.yzu_ingot = (g) => { ingF(g, T.cu); }; EBI.zy_copper = (g) => { ingF(g, T.bz); dot(g, '#7cc8a0', 6, 6, 3, 11, 11, 11, 12, 11); };
// 銀兩：一隻銀元寶
EBI.gold = (g) => { ccL(g, (q) => px(q, ['4............2', '43..........21', '433........221', '43333....33221', '43333333322221', '.433333332221.', '..3333322221..', '....222211....'], pal(ramp('#b4bed2')), 1, 6)); ccL(g, (q) => ball(q, 8, 6.6, 3.6, 2.9, ramp('#c4cee0'))); R(g, W, 6, 5, 2, 1); R(g, W, 2, 8, 1, 2); };
/* 皮、骨、角、牙、內丹 */
const PELT = ['44..4333..22', '.4433333221.', '..43333221..', '.433333322..', '433333333221', '433333333221', '.4333333221.', '.4333333221.', '433333332221', '4333..332221', '43......3221', '....33......'];
const peltF = (A, f) => (g) => { ccL(g, (q) => px(q, PELT, pal(A), 2, 2)); if (f) f(g); };
const furry = (A) => (g) => { ccL(g, (q) => { for (const [x, y] of [[3, 3], [12.6, 3], [2.6, 12.6], [13, 12.6], [3.2, 8], [12.6, 8]]) ball(q, x, y, 2, 2, A); ball(q, 8, 8, 5.4, 6, A); }); };
EBI.hide = peltF(T.lea, (g) => dot(g, T.lea[1], 6, 6, 9, 7, 7, 9, 10, 10)); EBI.hide_fine = peltF(ramp('#e09a50'), (g) => { dot(g, '#fff0c8', 5, 6, 6, 5, 5, 7); R(g, T.dlea[2], 7, 4, 2, 7); R(g, T.dlea[1], 8, 4, 1, 7); }); EBI.smoked = peltF(T.dlea, (g) => { ccWisp(g, 7, 8, 1); });
EBI.beast_hide = (g) => { furry(ramp('#e08a44'))(g); for (const [x, y, w] of [[4, 5, 3], [9, 5, 3], [6, 7, 4], [3, 9, 3], [10, 9, 3], [6, 11, 4]]) R(g, OUT, x, y, w, 1); };
EBI.dh_pelt = (g) => { furry(T.wht)(g); dot(g, '#a8c4e4', 6, 6, 7, 7, 10, 8, 9, 9, 6, 11); }; EBI.sw3_pelt = (g) => { furry(ramp('#d8d8e0'))(g); PX(g, ['x..xx..x', '........', '.xx..x..', '......x.', 'x..xx...', '.......x', '..x..x..'], X('#5c5a70'), 4, 4); }; EBI.hyn_hide = peltF(ramp('#5c7088'), (g) => { dot(g, '#d8ecf8', 5, 5, 6, 4, 5, 7, 6, 7); R(g, T.ice[2], 8, 11, 2, 1); });
EBI.leather_t = (g) => { ccL(g, (q) => { ccLog(q, 1, 4, 12, 9, T.lea); }); ccL(g, (q) => ball(q, 12.4, 8.5, 2.6, 4.4, T.tan), T.lea[0]); ringG0(g, 12.4, 8.5, 1.8, 1, [0, T.lea[1], T.lea[1], T.lea[1], T.lea[1]]); R(g, T.red[3], 5, 4, 2, 9); R(g, T.red[1], 6, 4, 1, 9); };
const relicF = (A, V) => (g) => { ccL(g, (q) => px(q, ['.....443..', '....4433..', '...44332..', '..443332..', '.4433322..', '.4333321..', '443332221.', '43332221..', '4332221...', '.33221....', '..321.....'], pal(A), 3, 2)); dot(g, V, 8, 4, 7, 5, 7, 6, 6, 7, 6, 8, 5, 9, 5, 10); dot(g, V, 2, 3, 13, 5, 12, 12, 2, 8); };
EBI.bone_relic = relicF(T.bone, GOLD); EBI.qq2_f_bone_relic = (g) => { relicF(T.bone, '#f0a83c')(g); }; EBI.td_bone = relicF(ramp('#e07a72'), GOLD); EBI.bsx_zigu = (g) => { ccL(g, (q) => { ball(q, 5.6, 6.6, 3.4, 3.2, T.bone); ball(q, 10.4, 6.6, 3.4, 3.2, T.bone); px(q, ['433333321', '.4333321.', '..43321..', '...421...'], pal(T.bone), 4, 9); }); dot(g, '#f0a0a0', 7, 8, 8, 8, 7, 9, 8, 9); dot(g, W, 4, 5, 5, 5); };
EBI.yzu_bone = (g) => { ccL(g, (q) => px(q, ['....4433....', '..44333322..', '.4433333322.', '443333333221', '433333333221', '433333333221', '.4333333221.', '.4333333221.', '..43333221..', '...433221...', '....4321....'], pal(T.bone), 2, 2)); dot(g, T.dlea[0], 7, 4, 7, 5, 8, 6, 8, 7, 7, 8, 7, 9, 9, 6, 10, 5, 6, 9, 5, 7, 6, 7); dot(g, CCF[1], 8, 10, 10, 8); };
EBI.sinew = (g) => { ccL(g, (q) => { ringF(q, 7.5, 7, 5.8, 3.4, ramp('#ecc8b0')); px(q, ['.43.', '.432', '..43', '.432', '432.'], pal(ramp('#ecc8b0')), 9, 9); }); ringG0(g, 7.5, 7, 4.9, 4.2, [0, '#c08a78', '#c08a78', '#c08a78', '#c08a78']); ccL(g, (q) => { R(q, T.red[3], 6, 1, 2, 4); }); };
const fangF = (root) => (g) => { ccL(g, (q) => px(q, ['.........43', '........433', '.......4332', '......43332', '....4443321', '..444333321', '.4443333221', '.443333221.', '.33332221..', '..222211...'], pal(T.bone), 3, 2)); root(g); };
EBI.king_fang = fangF((g) => { ccL(g, (q) => { ball(q, 5, 10.6, 3.2, 3, T.au); }); dot(g, RED, 4, 10, 5, 11); }); EBI.bk_fang = (g) => { ccL(g, (q) => px(q, ['.44333321..', '443333321..', '443333221..', '.43333221..', '.44333221..', '..4333221..', '..44332210.', '...4332221.', '....433221.', '.....433221', '.......4321', '.........32'], pal(T.bone), 2, 2)); R(g, T.red[2], 3, 2, 8, 1); R(g, T.red[3], 2, 3, 8, 1); dot(g, T.red[3], 3, 4, 6, 4, 8, 4, 6, 5); };
EBI.gy2_horn = (g) => { ccL(g, (q) => px(q, ['.........443', '.........432', '........4432', '........4332', '.......44321', '......443321', '....4443321.', '.44443333211', '433333332211', '433333322211', '433333222111', '.2222222111.'].map((r) => r.slice(0, 12)), pal(ramp('#9c7a5c')), 2, 2)); dot(g, T.paper[4], 11, 2, 12, 2, 11, 3, 13, 2, 12, 3, 11, 4); R(g, T.dlea[1], 5, 9, 1, 5); R(g, T.dlea[1], 8, 8, 1, 5); };
const coreF = (A) => (g) => { ccL(g, (q) => ball(q, 8, 8, 5.4, 5.4, A)); PX(g, ['..zz..', '.zyyz.', 'zyWWy.', '.yWy.z', '..yyz.'], { z: A[3], y: '#ffe27a', W }, 5, 6); R(g, W, 5, 4, 2, 1); dot(g, A[4], 1, 4, 14, 3, 13, 13, 2, 12); };
EBI.beast_core = coreF(ramp('#e8842c')); EBI.qq2_f_beast_core = coreF(ramp('#d8a02c'));
/* 各盃的彩頭：東西放在一塊紅木座上 */
const stand = (f) => (g) => { ccL(g, (q) => { ddBox(q, 2, 12, 12, 3, T.red, 1); }); const [c, h] = mkc(16, 16); f(h); g.drawImage(c, 0, -2); };
EBI.cup_t_jw = (g) => { jarF(T.clay, { lid: T.red })(g); ccL(g, (q) => { ddBox(q, 6, 7, 5, 6, T.red, 0); }); PX(g, ['Y.Y', 'YYY', '.Y.', 'YYY'], FIX, 7, 8); };
EBI.cup_t_dw = stand((g) => { ccL(g, (q) => { ddPot(q, 8, 4, [6, 8, 9, 9, 10, 10, 10, 10], T.au); R(q, T.au[3], 6, 3, 4, 1); }); ccL(g, (q) => ddBox(q, 10, 10, 4, 4, T.wht, 0)); dot(g, RED, 11, 11, 12, 12); });
EBI.cup_t_yz = stand((g) => { G(BOOT.slice(0, 11).filter((r, i) => i !== 3 && i !== 4), T.bz, T.cu, T.dlea, 1, 4)(g); });
EBI.cup_t_cbjd = stand((g) => { ccL(g, (q) => { ccMask(q, (p) => ringF(p, 8, 9, 6.6, 4, T.au), (x, y) => y > 2 && y < 14); }); ccL(g, (q) => { ball(q, 8, 12, 3, 2, T.red); }); R(g, GOLD, 7, 11, 2, 2); });
EBI.cup_t_cbcu = stand((g) => { iceF(g, T.ice); PX(g, WAVE, X(T.blue[2]), 5, 8); });
EBI.cup_t_cxck = stand((g) => { ccL(g, (q) => { ringF(q, 8, 3.4, 2, .9, T.au); ccMask(q, (p) => ball(p, 8, 10, 5.6, 6, T.au), (x, y) => y < 14); }); R(g, T.dlea[0], 4, 8, 8, 5); for (const x of [5, 8, 10]) R(g, T.au[3], x, 7, 1, 7); R(g, T.red[3], 3, 10, 10, 1); });
EBI.cup_t_cdsj = stand((g) => { ccL(g, (q) => { R(q, T.red[3], 6, 2, 1, 5); R(q, T.jade[3], 9, 2, 1, 5); }); ccL(g, (q) => { ddPot(q, 8, 5, [6, 4, 4, 7, 9, 10, 10, 9, 7], T.blk); }); R(g, T.au[3], 5, 5, 6, 1); R(g, T.au[3], 4, 9, 8, 1); dot(g, GOLD, 6, 11, 9, 11); });
EBI.cup_t_cdfc = stand((g) => EBI.hwx_kmodel(g));
EBI.cup_t_cnft = stand((g) => { bowlF(T.bz, { in: T.au })(g); });
EBI.cup_t_cnsr = stand((g) => { bow(g, { t: T.au, gp: T.red, tips: T.yel }); });
EBI.cup_t_cnqx = stand((g) => { ccL(g, (q) => ddPot(q, 8, 6, [10, 12, 12, 12, 12, 11, 9], T.teal)); ccL(g, (q) => { ddBox(q, 3, 3, 10, 3, T.au, 1); }); PX(g, ['Y..Y', '.YY.', 'Y..Y'], FIX, 6, 8); });
EBI.yu_tag = tag(T.bam, FISH, { p: X(T.blue[1]) });
/* 種子：麻紙包，正面印長出來的那樣東西；外面那層用的時候才取圖，別人重畫作物也跟著換 */
const SEEDC = { ye_cai: '#7cc25a', herb_zx: '#d86a58', mint: '#7ad0a0', leaf_qx: '#6cb8b0', ginger: '#d8a860', yam: '#a07a54', mafei: '#e8a0c0', shuang_ling: '#a8c4e0', corn: '#e8bc3c', millet: '#d89a40', soybean: '#b8a050', pumpkin: '#f08a3a', radish: '#d8c8d8', cabbage: '#a8d080', chili: '#e0503c' };
for (const k in SEEDC) EBI['seed_' + k] = (g) => {
  const A = ramp(SEEDC[k]);
  ccL(g, (q) => { ddBox(q, 2, 2, 12, 13, T.paper, 1); R(q, A[3], 3, 2, 10, 3); R(q, A[2], 2, 4, 12, 1); R(q, A[2], 3, 13, 10, 1); }); R(g, '#8a7a70', 5, 3, 6, 1);
  R(g, T.paper[4], 3, 5, 10, 8); g.drawImage(itemIcon(k), 4, 5);
};
/* 抄本：方子紙，右下印煉成的那樣東西 */
for (const id in ICON_FIX_RX) EBI[id] = (g) => { ccL(g, (q) => { ddBox(q, 1, 1, 13, 13, T.paper, 0); }); for (const x of [3, 5]) for (let y = 3; y < 12; y++) if (y % 4) R(g, '#8a7a70', x, y, 1, 1); R(g, RED, 11, 2, 2, 2); ccL(g, (q) => q.drawImage(itemIcon(ICON_FIX_RX[id]), 7, 6)); };

/* ---------- 接上 ---------- */
// 書：開局後才有的物品（skill_book.js wcScan），照熟練分封皮顏色，封面印該項的圖樣；咒書殘頁是一張破紙，不是書
const BKC = [[T.red, 'dao qiang fu gong quan dun shan qing zhong'], [T.green, 'cai kuang zong bo ying tanyou diao nong qima'], [T.au, 'yao peng jian duan zhifu zhipi'], [T.pur, 'zhufa zhoufa']], bkCol = (pf) => (BKC.find(([, s]) => s.split(' ').includes(pf)) || [T.blue])[0];
const halfOf = (c) => { const [h, g] = mkc(8, 8), d = c.getContext('2d').getImageData(0, 0, 16, 16).data; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const n = {}; let b = ''; for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const o = ((y * 2 + j) * 16 + x * 2 + i) * 4; if (d[o + 3] < 128) continue; const k = `rgb(${d[o]},${d[o + 1]},${d[o + 2]})`; n[k] = (n[k] || 0) + (d[o] + d[o + 1] + d[o + 2] > 120 ? 1.5 : 1); if (!b || n[k] > n[b]) b = k; } if (b) R(g, b, x, y, 1, 1); } return h; };
function bkIcon(g, id, pf) {
  const a = wbArt(WB_PROF_ART[pf] || 'sword'), A = bkCol(pf);
  if (/殘頁/.test(ITEMS[id].n)) { paperF(ramp('#e0c88c'), { torn: 1 })(g); R(g, ramp('#e0c88c')[4], 4, 3, 8, 8); PX(g, id === 'bk_liegu' ? BONEE : ['.xxx.', 'x.y.x', 'xyyyx', 'x.y.x', '.xxx.'], { x: T.pur[1], y: RED }, 5, 4); return; }
  bookF(g, A, 0); R(g, T.paper[4], 5, 3, 7, 8); if (a) g.drawImage(halfOf(a), 5, 3);
}
const EBC = new Map(), I0 = itemIcon16;
for (const id in EBI) ICON_FIX[id] = EBI[id];
itemIcon16 = function (id) {
  const pf = ITEMS[id] && ITEMS[id].bkPf, f = pf && !EBI[id] ? (g) => bkIcon(g, id, pf) : EBI[id]; if (!f || !pf && ICON_FIX[id] !== f) return I0(id);
  if (!EBC.has(id)) { const [c, g] = mkc(16, 16); f(g); EBC.set(id, c); }
  return EBC.get(id);
};
for (const id in EBI) { ICONC.delete(id); ICONURL.delete(id); }
// 用圖名拿圖的地方（招搖市集的貨、對話選項）：圖名就是物品 id 的，拿同一張新圖
const U0 = icoURL; icoURL = (ic) => (EBI[ic] ? itemIconURL(ic) : U0(ic));
}
