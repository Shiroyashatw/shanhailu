'use strict';
/* 山海錄 第二版：鎮東城「東市」、鎮南城「南市」的地面與物件的圖（第 48 批 8D，自己畫）。
 * 用 art_land2.js、art_prop2.js 的零件；冬天戶外的東西自己積雪。全域用 xd / XD_ 開頭。
 * 地面 id 560–561、物件 id 8330–8347。 */
Object.assign(G, { XD_DN: 560, XD_NS: 561 });
Object.assign(GC, { [G.XD_DN]: '#8c9a94', [G.XD_NS]: '#a8583c' });
Object.assign(O, {
  XD_SCROLLS: 8330, XD_PAPER: 8331, XD_JAR: 8332, XD_DRY: 8333, XD_BASK: 8334, XD_SHED: 8335, XD_ZDSIGN: 8336, XD_ZDLAMP: 8337, XD_INK: 8338,
  XD_LEAF: 8339, XD_LSTR: 8340, XD_FRUIT: 8341, XD_COPRACK: 8342, XD_COPPOT: 8343, XD_SPICE: 8344, XD_ZNSIGN: 8345, XD_BANYAN: 8346, XD_FENCE: 8347
});
Object.assign(ODEF, {
  [O.XD_SCROLLS]: { n: '書畫架', b: true, s: false, l: 0, t: '竹架上掛著幾幅字畫：一枝墨竹、兩隻水鳥，還有一個歪歪的「福」。', mini: '#e8dcc0' },
  [O.XD_PAPER]: { n: '紙捆', b: true, s: false, l: 0, t: '一刀一刀紮好的紙，邊上壓著紙坊的紅印。', mini: '#e8dcc0' },
  [O.XD_JAR]: { n: '插卷軸的瓷缸', b: true, s: false, l: 0, t: '青花瓷缸，插滿捲起來的字畫。標籤都朝外。', mini: '#7aa0c0' },
  [O.XD_DRY]: { n: '乾貨架', b: true, s: false, l: 0, t: '魚乾、香蕈、辣串一排排掛著。風一吹，整條街都是鹹香。', mini: '#b0763c' },
  [O.XD_BASK]: { n: '竹筐', b: true, s: false, l: 0, t: '竹山村編的筐，裝著香蕈、海菜。', mini: '#b89c60' },
  [O.XD_SHED]: { n: '竹編涼棚', b: true, s: false, l: 0, t: '竹篾編的棚頂，底下一張長凳、一缸涼茶。逛累的人都在這裡歇。', mini: '#a8a05a' },
  [O.XD_ZDSIGN]: { n: '市招', b: true, s: false, l: 0, t: '布招在風裡輕輕晃。', mini: '#3a7a76' },
  [O.XD_ZDLAMP]: { n: '竹編燈', b: true, s: false, l: 3.4, t: '竹篾編的燈罩，光從細縫裡漏出來。', mini: '#ffd070' },
  [O.XD_INK]: { n: '大石硯', b: true, s: false, l: 0, t: '比桌子還大的石硯。寫招牌的人都在這裡磨墨，磨完去池邊洗筆。', mini: '#4a4252' },
  [O.XD_LEAF]: { n: '大葉棚', b: true, s: false, l: 0, t: '芭蕉葉一層層疊成的棚頂。下雨時滴滴答答，底下卻是乾的。', mini: '#4c8a48' },
  [O.XD_LSTR]: { n: '燈籠串', b: true, s: false, l: 3.6, t: '一竿子從上掛到下，大大小小的紅燈籠。', mini: '#e8502e' },
  [O.XD_FRUIT]: { n: '果子堆', b: true, s: false, l: 0, t: '果子堆得尖尖的，像座小山。', mini: '#e8a03c' },
  [O.XD_COPRACK]: { n: '銅器架', b: true, s: false, l: 0, t: '銅盤、銅壺、銅勺，擦得能照見人。', mini: '#d08a48' },
  [O.XD_COPPOT]: { n: '疊著的銅鍋', b: true, s: false, l: 0, t: '大鍋套小鍋。太陽一照，晃得人瞇眼。', mini: '#d08a48' },
  [O.XD_SPICE]: { n: '香料簍', b: true, s: false, l: 0, t: '敞著口的簍子：火椒、南薑、桂皮。湊近了會打噴嚏。', mini: '#c8542e' },
  [O.XD_ZNSIGN]: { n: '市招', b: true, s: false, l: 0, t: '紅漆的招子，夜裡底下再掛一盞燈。', mini: '#c8402e' },
  [O.XD_BANYAN]: { n: '掛燈的大榕樹', b: true, s: true, l: 3, t: '氣根垂到地上，枝上掛滿燈籠。南市的人都說「榕樹下見」。', mini: '#2f6238' },
  [O.XD_FENCE]: { n: '竹籬', b: true, s: false, l: 0, t: '細竹紮的籬笆，爬著一條瓜藤。', mini: '#8aa256' }
});

/* ---------- 地面：先讓原本那支畫完，再畫自己的兩種 ---------- */
function xdGround(g) {
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) {
    const t = GR[K(tx, ty)]; if (t !== G.XD_DN && t !== G.XD_NS) continue;
    const px = tx * 16, py = ty * 16, S3 = SEASON === 3;
    if (t === G.XD_DN) {   // 東市：灰白的方磚斜著鋪，四格一朵小卵石花，縫裡長青苔
      const C = ['#7e8c86', '#87958f', '#909e97', '#99a69f'];
      R(g, '#5c6a64', px, py, 16, 16);
      for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
        const n = h2(tx * 2 + i, ty * 2 + j, 8331), c = C[(n * 4) | 0], x = px + i * 8, y = py + j * 8;
        R(g, c, x, y, 7, 7); R(g, shade(c, 1.1), x, y, 7, 1); R(g, shade(c, .92), x, y + 6, 7, 1);
        if (h2(x, y, 8332) > .82) { R(g, '#5a8050', x + 7, y + 2, 1, 4); R(g, '#6e9660', x + 6, y + 6, 2, 1); }
        if (h2(x, y, 8333) > .9) R(g, shade(c, .84), x + 2, y + 3, 3, 1);
      }
      if ((tx + ty) % 4 === 0 && tx % 2 === 0) { R(g, '#5c6a64', px + 4, py + 4, 8, 8); for (const [x, y, c] of [[6, 4, '#c8ccc0'], [4, 6, '#b8c0b8'], [9, 6, '#b8c0b8'], [6, 9, '#a8b0aa'], [7, 7, '#5a7a90']]) R(g, c, px + x, py + y, 3, 2); }
    } else {   // 南市：紅磚鋪成人字紋，磚縫淺
      const C = ['#96492f', '#a25236', '#ae5c3e', '#ba6848'];
      R(g, '#74331f', px, py, 16, 16);
      for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) {
        const c = C[(h2(tx * 2 + i, ty * 4 + j, 8334) * 4) | 0], flip = (tx + ty + i + (j >> 1)) % 2;
        if (flip) { R(g, c, px + i * 8, py + j * 4, 7, 3); R(g, shade(c, 1.14), px + i * 8, py + j * 4, 7, 1); }
        else if (j % 2 === 0) for (const a of [0, 4]) { R(g, c, px + i * 8 + a, py + j * 4, 3, 7); R(g, shade(c, 1.14), px + i * 8 + a, py + j * 4, 3, 1); }
      }
    }
    if (t === G.XD_DN) for (const [dx, dy, x, y, w, h] of [[0, 1, 0, 12, 16, 4], [0, -1, 0, 0, 16, 4], [1, 0, 12, 0, 4, 16], [-1, 0, 0, 0, 4, 16]]) if (inb(tx + dx, ty + dy) && GR[K(tx + dx, ty + dy)] === G.WATER) {   // 洗墨池邊一圈條石
      R(g, '#4e5a56', px + x, py + y, w, h); R(g, '#b8c2ba', px + x, py + y, w - (dx ? 1 : 0), h - (dy ? 1 : 0)); R(g, '#d4dad2', px + x, py + y, dx ? 1 : w, dy ? 1 : h);
      for (const q of [5, 13]) R(g, '#7c8882', px + (dx ? x : q), py + (dy ? y : q), dx ? 4 : 1, dy ? 4 : 1);
    }
    if (S3) for (let i = 0, n = t === G.XD_DN ? 3 : h2(tx, ty, 8339) < .5 ? 2 : 0; i < n; i++) { const x = (h2(tx, ty, 8340 + i) * 12) | 0, y = (h2(tx, ty, 8350 + i) * 14) | 0, w = 2 + ((h2(tx, ty, 8360 + i) * 5) | 0); R(g, '#dfe7ed', px + x, py + y, Math.min(w, 16 - x), 1); if (i < 2) R(g, '#f4f8fb', px + x, py + y - (y ? 1 : 0), Math.min(w - 1, 16 - x), 1); }   // 冬天磚縫裡留著薄雪（南邊少）
  }
}

// 登記一種：n 個樣子；第 n 個以後是同樣的東西擺在屋裡，冬天不積雪
function xdDef(k, ms, fn, n) { const F = (g, v, f) => { fn(g, v % n, f); if (SEASON === 3 && v < n) snowCap(g.canvas, O[k]); }; F.ms = ms; F.sn = true; F.nv = n; CCD[k] = F; }
/* ---------- 鎮東：竹、白牆青瓦、紙墨、乾貨 ---------- */
const XDT = { bam: ramp('#a8a860'), bdk: ramp('#7c8a4c'), leaf: ramp('#4f9048'), dry: ramp('#c8944c'), chi: ramp('#c8402e'), tl: ramp('#3a7a76') };
// 掛軸：畫心 k（0 墨竹、1 水鳥、2 福字、3 遠山）
function xdScroll(g, x, y, w, h, k) {
  ccL(g, (q) => { R(q, CCT.dk[3], x - 1, y, w + 2, 1); R(q, [XDT.tl, CCT.rd, CCT.bl, CCT.gd][k][2], x, y + 1, w, h); R(q, CCT.cl[4], x + 1, y + 3, w - 2, h - 5); R(q, CCT.dk[2], x - 1, y + h, w + 2, 1); });
  const I = '#3a3444', cx = x + (w >> 1);
  if (k === 0) { R(g, '#5a7a5a', cx, y + 4, 1, h - 7); R(g, I, cx + 1, y + 5, 1, 1); R(g, I, cx - 1, y + 7, 1, 1); R(g, I, cx + 1, y + 8, 2, 1); }
  else if (k === 1) { R(g, I, cx - 1, y + 5, 2, 2); R(g, I, cx + 1, y + 5, 1, 1); R(g, '#6a9ab0', x + 1, y + h - 4, w - 2, 1); }
  else if (k === 2) { R(g, '#c8382a', x + 1, y + 4, w - 2, 5); R(g, '#ffe08a', cx - 1, y + 5, 2, 3); }
  else { R(g, '#8aa0a8', x + 1, y + 7, w - 2, 2); R(g, '#5a707a', cx - 1, y + 5, 2, 4); }
}
const xdBasket = (g, x, by, w, h, T, fill) => { ccL(g, (q) => { if (fill) fill(q); ddWeave(q, x, by - h, w, h, T, 1); R(q, T[4], x, by - h, w, 1); R(q, T[1], x + 1, by - h + 1, w - 2, 1); }); };
const xdMush = (g, x, y) => { ccL(g, (q) => { ddBall(q, x + 1.5, y + 1.5, 2, 1.6, DDT.py); R(q, DDT.wh[4], x + 1, y + 3, 1, 1); }); };
xdDef('XD_SCROLLS', 0, (g, v) => {
  ccSh(g, 1, 33, 30);
  ccL(g, (q) => { ccCyl(q, 1, 3, 2, 31, XDT.bam); ccCyl(q, 29, 3, 2, 31, XDT.bam); ccLog(q, 0, 4, 32, 2, XDT.bam); ccLog(q, 1, 27, 30, 2, XDT.bam); R(q, CCT.cl[3], 1, 6, 2, 1); R(q, CCT.cl[3], 29, 6, 2, 1); });
  const K0 = v ? [2, 0, 3] : [0, 1, 2]; xdScroll(g, 5, 7, 6, 17, K0[0]); xdScroll(g, 13, 7, 6, 14, K0[1]); xdScroll(g, 21, 7, 6, 17, K0[2]);
  ccL(g, (q) => { R(q, CCT.cl[4], 12, 30, 8, 2); R(q, CCT.cl[2], 12, 32, 8, 1); R(q, '#c8382a', 15, 30, 2, 3); });
}, 2);
xdDef('XD_PAPER', 0, (g, v) => {
  ccSh(g, 1, 17, 14); const st = (x, y, w, T, n) => { ccL(g, (q) => { ddBox(q, x, y, w, 5, T, 0); R(q, T[4], x, y, w, 1); R(q, T[2], x, y + 2, w, 1); R(q, T[1], x, y + 4, w, 1); R(q, '#c8382a', x + (w >> 1) - 1, y, 2, 5); }); if (n) R(g, '#ffe6b0', x + (w >> 1), y + 2, 1, 1); };
  st(1, 13, 14, CCT.cl, 1); st(2, 8, 12, v ? DDT.yl : DDT.wt, 0); if (v) { ccL(g, (q) => { ddRoll(q, 4, 1, 7, CCT.cl); ddRoll(q, 9, 2, 6, DDT.wt); }); } else st(3, 3, 9, CCT.cl, 1);
}, 2);
xdDef('XD_JAR', 0, (g, v) => {
  ccSh(g, 2, 23, 12); const L = [[3, 4, CCT.cl], [6, 1, DDT.wt], [9, 3, CCT.cl], [11, 6, DDT.yl]];
  for (const [x, y, T] of L) ccL(g, (q) => { ddRoll(q, x, y, 13 - y, T); R(q, CCT.dk[3], x, y, 3, 1); }); R(g, '#c8382a', 7, 5, 1, 2); R(g, XDT.tl[3], 10, 7, 1, 2);
  ccL(g, (q) => { ddPot(q, 8, 12, [12, 10, 12, 14, 14, 14, 14, 12, 12, 10, 10], v ? DDT.cd : DDT.wt); });
  if (!v) { R(g, '#4a78b8', 3, 14, 10, 1); for (const [x, y] of [[4, 17], [7, 16], [10, 17], [5, 19], [8, 19]]) { R(g, '#4a78b8', x, y, 2, 1); R(g, '#7aa4d8', x, y - 1, 1, 1); } R(g, '#3a5a88', 4, 21, 8, 1); } else { R(g, DDT.cd[1], 3, 15, 10, 1); R(g, DDT.cd[4], 5, 17, 1, 4); }
}, 2);
xdDef('XD_DRY', 520, (g, v, f) => {
  ccSh(g, 1, 33, 30); const sw = [0, 0, 1, 0][f];
  ccL(g, (q) => { for (const x of [1, 29]) ccCyl(q, x, 2, 2, 32, XDT.bam); ccLog(q, 0, 3, 32, 2, XDT.bam); ccLog(q, 1, 20, 30, 2, XDT.bam); });
  const fish = (x, y, T) => { R(g, '#d8c49a', x + 1, y - 2, 1, 2); ddFish(g, x, y, 11, T); };
  const str = (x, y, n) => { R(g, '#c8b48a', x + 1, y - 2, 1, n * 4); for (let i = 0; i < n; i++) xdMush(g, x, y + i * 4); };
  const chil = (x, y) => { ccL(g, (q) => { for (let i = 0; i < 5; i++) { R(q, XDT.chi[i % 2 ? 2 : 3], x + (i % 2 ? 2 : 0), y + i * 2, 2, 3); } R(q, XDT.leaf[2], x + 1, y - 1, 2, 1); }); };
  fish(5, 7, v ? DDT.sk : DDT.og); fish(10 + sw, 7, DDT.cd); str(15, 7, 3); if (v) chil(20, 8); else fish(20, 7, DDT.sk); str(25, 7 , 2);
  xdBasket(g, 4, 34, 11, 7, DDT.st, (q) => { for (let i = 0; i < 4; i++) ddBall(q, 6 + i * 2.4, 26.6, 1.8, 1.5, DDT.py); });
  xdBasket(g, 17, 34, 11, 7, DDT.st, (q) => { for (let i = 0; i < 4; i++) ddBall(q, 19 + i * 2.4, 26.6, 1.8, 1.5, v ? XDT.chi : XDT.dry); });
}, 2);
xdDef('XD_BASK', 0, (g, v) => {
  ccSh(g, 1, 19, 14);
  if (v === 0) { xdBasket(g, 4, 11, 9, 7, DDT.sk, (q) => { for (let i = 0; i < 3; i++) ddBall(q, 6 + i * 2.6, 3.6, 2, 1.7, DDT.py); }); xdBasket(g, 1, 20, 14, 9, DDT.st, null); }
  else if (v === 1) { xdBasket(g, 1, 20, 14, 10, DDT.st, (q) => { for (let i = 0; i < 5; i++) ddBall(q, 3 + i * 2.6, 9 - (i % 2), 2.2, 2, XDT.leaf); }); R(g, XDT.leaf[4], 4, 7, 2, 1); R(g, XDT.leaf[4], 10, 8, 2, 1); }
  else { ccL(g, (q) => { ddBall(q, 8, 8, 7, 7, DDT.st); }); for (let j = -5; j < 6; j += 3) for (let i = -5; i < 6; i++) if (i * i + j * j < 34) R(g, DDT.st[(i & 1) ? 1 : 4], 8 + i, 8 + j, 1, 1); xdBasket(g, 2, 20, 12, 6, DDT.sk, null); }
}, 3);
xdDef('XD_SHED', 0, (g, v) => {
  ccSh(g, 0, 37, 32);
  ccL(g, (q) => { for (const x of [2, 28]) ccCyl(q, x, 12, 2, 26, XDT.bam); });
  R(g, 'rgba(30,20,40,.3)', 4, 15, 24, 6);
  ccL(g, (q) => { ddLeg(q, 6, 32, 6, CCT.wd); ddLeg(q, 18, 32, 6, CCT.wd); ddTop(q, 4, 28, 18, 5, CCT.wd); });
  ccL(g, (q) => { ddPot(q, 25, 27, [4, 6, 6, 6, 6, 6, 4, 4], DDT.po); R(q, CCT.wd[3], 22, 26, 6, 1); }); ccL(g, (q) => { ddTeapot(q, 8, 23, DDT.cd); ddCup(q, 16, 26); });
  if (v) ccL(g, (q) => { ddRoll(q, 6, 17, 6, CCT.cl); });
  ccL(g, (q) => { for (let y = 0; y < 13; y++) { const w = 22 + Math.min(10, y * 1.4) | 0, x = 16 - (w >> 1); for (let i = 0; i < w; i++) { const m = ((i + x) + (y >> 1) * 2) % 4, T = DDT.st; R(q, T[y > 10 ? 1 : m === 0 ? 1 : m === 1 ? 4 : m === 2 ? 3 : 2], x + i, y + 1, 1, 1); } } R(q, XDT.bam[4], 5, 1, 22, 1); });
  for (let i = 0; i < 8; i++) R(g, DDT.st[i % 2 ? 1 : 2], 2 + i * 4, 14, 2, 1 + i % 2);
  R(g, XDT.bdk[1], 10, 2, 1, 11); R(g, XDT.bdk[1], 21, 2, 1, 11);
}, 2);
// 招子：底布上的小畫，不寫字（書、紙、乾貨；果、銅、香料）
const xdIcon = [
  (g) => { ccL(g, (q) => { R(q, CCT.cl[4], 5, 13, 3, 6); R(q, CCT.cl[3], 8, 13, 3, 6); R(q, CCT.cl[1], 8, 13, 1, 6); }); R(g, '#6a5a60', 6, 15, 1, 1); R(g, '#6a5a60', 9, 15, 1, 1); R(g, '#6a5a60', 6, 17, 1, 1); R(g, '#6a5a60', 9, 17, 1, 1); },
  (g) => { ccL(g, (q) => { R(q, CCT.cl[4], 5, 12, 5, 7); }); R(g, '#3a3444', 6, 14, 3, 1); R(g, '#3a3444', 6, 16, 2, 1); ccL(g, (q) => { R(q, DDT.wh[3], 10, 11, 1, 5); R(q, '#3a3444', 10, 16, 1, 2); }); },
  (g) => ddFish(g, 6, 10, 10, DDT.og),
  (g) => { ccL(g, (q) => { ddBall(q, 8, 15.5, 3, 3, DDT.og); R(q, XDT.leaf[3], 8, 11, 2, 1); }); R(g, '#ffd8a0', 6, 14, 1, 1); },
  (g) => { ccL(g, (q) => { ddPot(q, 8, 13, [6, 7, 7, 5], DDT.cu); R(q, DDT.cu[3], 7, 12, 2, 1); R(q, DDT.cu[2], 11, 14, 1, 2); }); R(g, '#ffe6c0', 6, 14, 1, 2); },
  (g) => { ccL(g, (q) => { R(q, XDT.chi[3], 6, 12, 2, 4); R(q, XDT.chi[2], 7, 15, 2, 3); R(q, XDT.chi[1], 9, 17, 1, 1); R(q, XDT.leaf[3], 6, 11, 2, 1); }); }
];
function xdSign(g, W, T, ic, cap) {
  ccSh(g, 4, 31, 8);
  ccL(g, (q) => { ddLeg(q, 7, 4, 27, W); ddPot(q, 8, 29, [6, 8, 8], CCT.st); ccLog(q, 1, 5, 14, 2, W); if (cap) { R(q, cap[4], 2, 2, 12, 1); R(q, cap[2], 1, 3, 14, 1); R(q, cap[1], 0, 4, 16, 1); } });
  ccL(g, (q) => { ddBox(q, 3, 8, 10, 14, T, 0); R(q, T[4], 3, 8, 10, 1); R(q, T[1], 3, 20, 10, 1); for (const x of [3, 6, 9, 12]) R(q, T[2], x, 22, 1, 1); });
  ic(g);
}
xdDef('XD_ZDSIGN', 0, (g, v) => xdSign(g, CCT.dk, [XDT.tl, CCT.bl, DDT.gn][v], xdIcon[v], CCT.sl), 3);
xdDef('XD_ZDLAMP', 420, (g, v, f) => {
  ddPostLamp(g, 32, XDT.bam, (g) => {
    ccL(g, (q) => { ddPot(q, 8, 3, [6, 8, 10, 10, 10, 10, 10, 8, 6], DDT.st); R(q, XDT.bdk[3], 5, 2, 6, 1); R(q, XDT.bdk[1], 5, 12, 6, 1); });
    const c = f & 1 ? '#ffe08a' : '#f8c868'; for (let j = 0; j < 7; j++) for (let i = 0; i < 8; i++) if ((i + j) % 2 === 0) R(g, i > 2 && i < 6 && j > 1 && j < 6 ? '#fff2bc' : c, 4 + i, 4 + j, 1, 1); R(g, '#c8382a', 8, 13, 1, 3);
  }); if (v) R(g, '#3a7a76', 6, 18, 4, 3);
}, 1);
xdDef('XD_INK', 0, (g) => {
  ccSh(g, 1, 21, 30); const T = ramp('#5a5668');
  ccL(g, (q) => { ddBox(q, 1, 6, 30, 15, T, 3); R(q, T[4], 4, 6, 24, 1); R(q, T[3], 3, 7, 26, 1); R(q, T[1], 2, 17, 28, 3); });
  ccL(g, (q) => { ddBox(q, 5, 9, 22, 7, ramp('#2e2a3a'), 2); }); R(g, '#1a1824', 7, 10, 10, 4); R(g, '#6a86a0', 8, 10, 6, 1); R(g, '#a8c4d8', 9, 11, 2, 1);
  ccL(g, (q) => { ddBox(q, 19, 4, 4, 8, ramp('#3a3448'), 0); R(q, '#e8c050', 20, 6, 2, 3); }); ccL(g, (q) => { for (let i = 0; i < 9; i++) R(q, DDT.wh[i % 4 === 0 ? 4 : 3], 24 + (i >> 2), 9 - i, 2, 1); R(q, '#3a3444', 23, 10, 2, 2); });
}, 1);

/* ---------- 鎮南：紅漆、竹棚大葉、燈籠、果子、銅、香料 ---------- */
// 一片芭蕉葉：從 (x,y) 往 dir 垂
const xdLeafAt = (q, x, y, dir, len, T) => { for (let i = 0; i < len; i++) { const w = i < 2 ? 2 : i > len - 3 ? 2 : 4, Y = Math.round(y + i * i / len * .55); R(q, T[2], x + dir * i, Y, 1, w); R(q, T[4], x + dir * i, Y, 1, 1); R(q, T[i % 3 === 2 ? 0 : 1], x + dir * i, Y + w - 1, 1, 1); } };
xdDef('XD_LEAF', 0, (g, v) => {
  ccSh(g, 0, 37, 32); const T = SEASON === 3 ? ramp('#7a8a4c') : SEASON === 2 ? ramp('#74984a') : XDT.leaf;
  ccL(g, (q) => { for (const x of [3, 27]) ccCyl(q, x, 11, 2, 27, XDT.bam); ccLog(q, 2, 14, 28, 2, XDT.bam); }); R(g, 'rgba(30,20,40,.3)', 5, 16, 22, 5);
  if (v) { ccL(g, (q) => { ddLeg(q, 7, 32, 6, CCT.wd); ddLeg(q, 22, 32, 6, CCT.wd); ddTop(q, 5, 28, 21, 5, CCT.wd); }); ccL(g, (q) => { ddPot(q, 11, 22, [4, 6, 8, 8, 6], DDT.cu); ddCup(q, 18, 25); ddCup(q, 22, 25); }); }
  else { ccL(g, (q) => { for (let j = 0; j < 3; j++) for (let i = 0; i < 4 - j; i++) ddBall(q, 9 + i * 4.4 + j * 2.2, 33 - j * 3.6, 2.5, 2.4, j % 2 ? DDT.yl : DDT.og); }); xdBasket(g, 5, 38, 22, 5, DDT.st, null); }
  ccL(g, (q) => { R(q, DDT.yl[2], 7, 17, 3, 3); R(q, DDT.yl[4], 7, 17, 1, 2); R(q, DDT.yl[1], 7, 20, 3, 1); });
  ccL(g, (q) => { for (const [x, y, l] of [[15, 6, 14], [14, 3, 12]]) xdLeafAt(q, x, y, -1, l, T); for (const [x, y, l] of [[16, 6, 14], [17, 3, 12]]) xdLeafAt(q, x, y, 1, l, T); }, T[0]);
  ccL(g, (q) => { xdLeafAt(q, 15, 0, -1, 9, T); xdLeafAt(q, 16, 0, 1, 9, T); }, T[0]);
}, 2);
xdDef('XD_LSTR', 420, (g, v, f) => {
  ccSh(g, 4, 41, 8);
  ccL(g, (q) => { ddLeg(q, 3, 1, 40, DDT.dl); ccLog(q, 2, 2, 11, 2, DDT.dl); ddPot(q, 4, 39, [6, 8, 8], CCT.st); R(q, DDT.br[3], 3, 0, 2, 1); });
  [[6, 9, 9], [17, 8, 8], [27, 6, 7]].forEach(([y, w, h], i) => ddLantern(g, 10, y, w, h, v ? [DDT.yl, CCT.rd, DDT.og][i] : [CCT.rd, DDT.og, CCT.rd][i], f + i));
}, 2);
const XD_BANANA = ['......ogGo......', '......oggo......', '.....oYyydo.....', '...ooYyodyyoo...', '..oYyoYyodyyyo..', '.oYydoYydooydyo.', '.oYyo.oYydo.oydo', 'oYydo.oYydo.oYyo', 'oYydo.oYydo.oYyo', 'oYydo.oYydo.oYyo', '.oYydooYyo.oYydo', '.oYyyo.oYyooYyo.', '..oYkk.okkoykko.', '...ooo..oo..oo..'];
xdDef('XD_FRUIT', 0, (g, v) => {
  ccSh(g, 1, 21, 14);
  if (v < 2) { ccL(g, (q) => { for (let j = 3; j >= 0; j--) for (let i = 0; i < 4 - j; i++) ddBall(q, 3.4 + i * 3.2 + j * 1.6, 13 - j * 3, 2, 2, (i + j) % 3 === 0 && v ? DDT.gn : v ? DDT.yl : DDT.og); R(q, XDT.leaf[3], 8, 1, 3, 1); }); xdBasket(g, 1, 22, 14, 8, DDT.st, null); }
  else if (v === 2) {   // 一大把芭蕉
    XD_BANANA.forEach((r, j) => { for (let i = 0; i < 16; i++) if (r[i] !== '.') R(g, { o: OUT, Y: DDT.yl[4], y: DDT.yl[3], d: DDT.yl[1], g: XDT.leaf[2], G: XDT.leaf[4], k: '#5a4426' }[r[i]], i, 3 + j, 1, 1); });
    ccL(g, (q) => ddTop(q, 1, 18, 14, 4, CCT.wd));
  }
  else { ccL(g, (q) => { for (let i = 0; i < 6; i++) { R(q, [ramp('#8a5a7a'), ramp('#7a9a4a')][i % 2][3], 2 + i * 2, 3 + (i % 3), 1, 18); R(q, [ramp('#8a5a7a'), ramp('#7a9a4a')][i % 2][1], 3 + i * 2, 3 + (i % 3), 1, 18); } R(q, DDT.st[3], 1, 9, 14, 2); R(q, DDT.st[3], 1, 17, 14, 2); }); for (const x of [2, 6, 10]) R(g, XDT.leaf[3], x, 1, 3, 2); }
}, 4);
const xdGlint = (g, x, y, on) => { if (!on) return; R(g, '#ffffff', x, y - 1, 1, 3); R(g, '#ffffff', x - 1, y, 3, 1); };
xdDef('XD_COPRACK', 460, (g, v, f) => {
  ccSh(g, 1, 33, 30); const C = DDT.cu, B = DDT.br;
  ccL(g, (q) => { for (const x of [1, 29]) ddLeg(q, x, 2, 32, DDT.dl); ccLog(q, 0, 3, 32, 2, DDT.dl); ccPlank(q, 1, 18, 30, 3, DDT.dl, 8, 3); ccPlank(q, 1, 31, 30, 3, DDT.dl, 8, 4); });
  ccL(g, (q) => { ddBall(q, 8, 11, 4.5, 4.5, C); ddBall(q, 8, 11, 2.2, 2.2, B); }); ccL(g, (q) => { R(q, C[2], 15, 6, 1, 7); ddBall(q, 15.5, 14, 2.4, 2, C); }); ccL(g, (q) => { R(q, B[2], 20, 6, 1, 6); ddBall(q, 20.5, 13, 2, 2, B); });
  ccL(g, (q) => { ddBall(q, 26, 11, 3.2, 3.6, v ? B : C); });
  ccL(g, (q) => { ddPot(q, 8, 23, [4, 8, 10, 10, 10, 10, 8, 8], C); R(q, C[3], 7, 21, 2, 2); R(q, C[2], 13, 25, 2, 1); R(q, C[2], 14, 24, 1, 1); }); ccL(g, (q) => { ddPot(q, 18, 25, [6, 6, 8, 8, 6, 6], B); }); ccL(g, (q) => { ddPot(q, 26, 23, [4, 4, 6, 6, 6, 6, 6, 6], C); });
  xdGlint(g, 7, 9, f === 0); xdGlint(g, 25, 9, f === 1); xdGlint(g, 6, 25, f === 2); xdGlint(g, 17, 26, f === 3);
}, 2);
xdDef('XD_COPPOT', 460, (g, v, f) => {
  ccSh(g, 1, 19, 14); const C = DDT.cu, B = DDT.br;
  ccL(g, (q) => { ddPot(q, 8, 12, [14, 14, 14, 12, 12, 10, 8], C); R(q, C[4], 1, 12, 13, 1); }); ccL(g, (q) => { ddPot(q, 8, 7, [12, 12, 10, 10, 8], v ? B : C); R(q, (v ? B : C)[4], 2, 7, 11, 1); }); ccL(g, (q) => { ddPot(q, 8, 3, [8, 8, 8, 6], C); R(q, C[4], 4, 3, 7, 1); });
  if (v) ccL(g, (q) => { R(q, B[3], 7, 0, 2, 2); }); xdGlint(g, 4, 14, f === 0); xdGlint(g, 11, 8, f === 2);
}, 2);
xdDef('XD_SPICE', 0, (g, v) => {
  ccSh(g, 0, 18, 16); const P = [[XDT.chi, DDT.yl], [DDT.py, DDT.og], [DDT.gn, XDT.chi]][v];
  const pile = (cx, by, T, w) => (q) => { for (let j = 0; j < 4; j++) { const k = Math.max(1, w - 2 - j * 2); R(q, T[j > 2 ? 4 : 3 - (j === 0)], cx - (k >> 1), by - j, k, 1); R(q, T[1], cx + (k >> 1) - 1, by - j, 1, 1); } };
  xdBasket(g, 4, 10, 9, 5, DDT.sk, pile(8, 4, v === 1 ? XDT.chi : DDT.br, 9)); xdBasket(g, 0, 19, 8, 7, DDT.st, pile(4, 11, P[0], 8)); xdBasket(g, 8, 19, 8, 7, DDT.st, pile(12, 11, P[1], 8));
  R(g, DDT.wh[4], 11, 7, 3, 1); R(g, DDT.wh[2], 13, 8, 2, 1);
}, 3);
xdDef('XD_ZNSIGN', 420, (g, v, f) => { xdSign(g, DDT.dl, [DDT.yl, CCT.rd, DDT.gn][v], xdIcon[3 + v], DDT.br); ddLantern(g, 13, 23, 5, 6, CCT.rd, f); }, 3);
xdDef('XD_BANYAN', 480, (g, v, f) => {
  ccSh(g, 18, 54, 22); const B = ramp('#8a7058'), L = SEASON === 3 ? ['#24483a', '#34604a', '#4a7a56', '#6a9468', '#94b288'] : SEASON === 2 ? ['#2e5a30', '#46783a', '#689646', '#94b456', '#c0d078'] : ['#1f5038', '#2f7044', '#4a9250', '#74b45c', '#a8d47c'];
  ccL(g, (q) => { dbLimb(q, [[29, 26], [28, 38], [29, 47]], 10, 12, B); dbLimb(q, [[26, 32], [17, 22]], 5, 3, B); dbLimb(q, [[32, 32], [42, 21]], 5, 3, B); for (const [a, b] of [[25, 19], [33, 39], [29, 30]]) dbLimb(q, [[a, 47], [b, 52]], 4, 2, B); for (const x of [20, 38, 43]) dbLimb(q, [[x, 26], [x + (x < 28 ? -1 : 1), 38], [x, 51]], 2, 2, B); });
  for (let y = 32; y < 48; y += 5) { R(g, B[1], 26, y, 1, 3); R(g, B[4], 29, y + 1, 1, 3); R(g, B[0], 32, y, 1, 3); }
  ccL(g, (q) => { dbCrown(q, 14, 20, 10.5, 9, L, 831); dbCrown(q, 44, 20, 10.5, 9, L, 832); dbCrown(q, 29, 13, 15, 10.5, L, 833); dbCrown(q, 29, 23, 12, 7, L, 834); }, L[0]);
  for (const [x, y0, n] of [[10, 29, 7], [22, 30, 8], [36, 30, 7], [48, 29, 7]]) for (let j = 0; j < n; j++) R(g, B[j % 3 ? 3 : 1], x + Math.round(Math.sin(j * .5 + f * 1.57) * .6), y0 + j, 1, 1);
  [[14, 24], [43, 23], [24, 27], [34, 28], [29, 17]].forEach(([x, y], i) => ddLantern(g, x, y, 6, 7, i % 2 ? DDT.og : CCT.rd, f + i));
}, 1);
xdDef('XD_FENCE', 0, (g, v) => {
  ccSh(g, 0, 16, 16); ccL(g, (q) => { for (const x of [0, 4, 8, 12]) ccCyl(q, x + 1, 3 + (x % 8 ? 1 : 0), 2, 14, XDT.bam); ccLog(q, 0, 7, 16, 1, XDT.bdk); ccLog(q, 0, 12, 16, 1, XDT.bdk); });
  if (v && SEASON !== 3) { for (const [x, y] of [[2, 5], [5, 9], [9, 6], [12, 10]]) { R(g, XDT.leaf[2], x, y, 3, 2); R(g, XDT.leaf[4], x, y, 2, 1); } if (SEASON < 2) { R(g, '#ffd84a', 7, 8, 2, 2); R(g, '#fff0a0', 7, 8, 1, 1); } }
}, 2);
function xdSprites() {
  for (const [n, w, h, f] of [['XD_SCROLLS', 32, 36, 1], ['XD_PAPER', 16, 20, 1], ['XD_JAR', 16, 26, 1], ['XD_DRY', 32, 36, 4], ['XD_BASK', 16, 22, 1], ['XD_SHED', 32, 40, 1], ['XD_ZDSIGN', 16, 34, 1], ['XD_ZDLAMP', 16, 32, 4], ['XD_INK', 32, 24, 1],
    ['XD_LEAF', 32, 40, 1], ['XD_LSTR', 16, 44, 4], ['XD_FRUIT', 16, 24, 1], ['XD_COPRACK', 32, 36, 4], ['XD_COPPOT', 16, 22, 4], ['XD_SPICE', 16, 21, 1], ['XD_ZNSIGN', 16, 34, 4], ['XD_BANYAN', 58, 58, 4], ['XD_FENCE', 16, 18, 1]]) {
    defObj(O[n], w, h, CCD[n].nv * 2, f, CCD[n]); if (w === 32) OBJSPR[O[n]].ox = 0;   // 32 寬的從左邊那一格往右畫
  }
}
{ const b0 = buildObjSprites; buildObjSprites = function () { b0.apply(this, arguments); xdSprites(); }; }
