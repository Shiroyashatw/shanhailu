'use strict';
/* V2-A2 六鎮以外的屋簷與牆（第 49 批）。只換畫法：GR、OB、OVAR、能不能走一格都不動；ZF_OFF = true 時畫回原樣（要清 WALLC、GCACHE）。
 * 造型的程式是 art_wall3.js 的（zaShape 量牆頂的形狀、zaAt 取色、zaEave 挑出牆外的簷）；這支給它外區的牆料（ZF_M）、簷料（ZF_T）、十六種新的簷、角飾、脊飾、掛物、窗，
 * 再加三樣它沒有的：沒有建築表的屋子（zfBin）、整塊實心的石頂（zfSolid）、帳壁與冰磚牆這些不是牆代號的牆（ZF_FENCE）。 */

/* ---------- 簷的料：(v 離簷口幾像素, u 沿著簷, S 顏色, s 朝哪一面：0 上 1 右 2 下 3 左) → 顏色，0 是透明 ---------- */
// 字串小圖取一點：每列一樣寬，列是從簷口往上數
const zfPick = (P, i, v) => (v >= 0 && v < P.length ? P[v][i] || '.' : '.');
const ZF_FOX = ['...#...', '..www..', '.w###w.', '##k#k##', '#######', '.#...#.'], ZF_PAW = ['.......', '..###..', '.#w#w#.', '.#####.', '.##w##.', '..###..'];
const ZF_SUN = ['.o.o######o.o.', '..##wwwwww##..', '.o.#wwwwww#.o.', '....##ww##....', '..o...##...o..', '......oo......'];
Object.assign(ZA_MAT, {
  // 厚茅草：八像素一束的圓邊，兩道草繩壓著
  thatch(v, u, S) {
    const i = u & 7, n = u >> 3, cut = (i === 0 || i === 7 ? 2 : i === 1 || i === 6 ? 1 : 0); if (v < cut) return 0; if (v === cut) return S.T[0];
    if (v === 5 || v === 11) return (u >> 1) & 1 ? S.E[3] : S.E[1]; if (v === 6 || v === 12) return S.T[1];
    const q = h2(u, v / 6 | 0, S.sd); if (i === 0 && v < 5) return S.T[1]; return S.T[q < .22 ? 2 : q > .7 ? 4 : 3];
  },
  // 黑瓦：瓦當是一張張小狐狸臉（朝南的看得到臉，別的面是腳印）
  fox(v, u, S, s) {
    if (v < 6) { const i = u & 7, c = i === 7 ? '.' : zfPick(s === 2 ? ZF_FOX : ZF_PAW, i, v); return c === '#' ? S.E[v > 3 ? 3 : 2] : c === 'w' ? S.L[1] : c === 'k' ? S.L[2] : v < 2 ? 0 : S.T[0]; }
    const i = u & 3; if (i === 3) return S.T[0]; const j = (v + (u >> 2 & 1)) % 5 === 0; return S.T[j ? 1 : i === 0 ? 4 : i === 1 ? 3 : 2];
  },
  // 藍瓦：大片圓鱗，簷口一排白扇貝
  shell(v, u, S) {
    if (v < 5) { const i = u & 7, c = zfPick(['.#####.', '#######', '#######', '.#####.', '..###..'], i, v); if (c === '#') return i & 1 ? S.E[v === 0 ? 1 : 2] : S.L[v === 0 ? 1 : 2]; return v < 2 ? 0 : S.T[0]; }
    const r = (v - 5) / 5 | 0, j = (v - 5) % 5, i = (u + (r & 1) * 4) & 7, e = i < 4 ? 3 - i : i - 4, rim = e === 3 ? 2 : e === 2 ? 1 : 0;
    return j < rim ? S.T[1] : j === rim ? S.T[4] : j === rim + 1 ? S.T[3] : S.T[2];
  },
  // 白石板：簷口一條青綠的漆，三個圓環一組
  ring(v, u, S) {
    if (v < 7) { const i = (u + 1200) % 24, a = i % 6, e = (a === 0 || a === 4) + (v === 1 || v === 5); return v === 0 ? S.E[1] : v === 6 ? S.E[3] : i < 18 && a < 5 && e === 1 ? S.L[2] : S.E[2]; }
    const r = (v - 7) / 5 | 0, j = (v - 7) % 5, x = (u + r * 8) & 15; return j === 0 || x === 0 ? S.T[1] : j === 1 || x === 1 ? S.T[4] : h2(u >> 4, r, S.sd) > .7 ? S.T[3] : S.L[2];
  },
  // 魚鱗板：八像素一片的圓鱗一排壓一排，夾幾片紫的、幾片會反光的
  scale(v, u, S) {
    const r = v / 5 | 0, x = u + (r & 1) * 4 + 1024, n = x >> 3, i = x & 7, j = v % 5, e = i === 0 || i === 7 ? 2 : i === 1 || i === 6 ? 1 : 0, q = h2(n, r, S.sd), C = q < .28 ? S.E : S.T;
    if (j < e) return r ? S.T[0] : 0; if (j === e) return S.T[0]; if (j === e + 1) return i > 1 && i < 6 ? C[4] : C[3]; if (q > .9) return S.L[j === 4 ? 1 : 2]; return i === 2 && j === 3 ? S.L[2] : C[j === 4 ? 1 : 2];
  },
  // 樹皮：一片十二三像素寬，邊捲起來露出淺色的木，皮上一道道橫紋
  bark(v, u, S) {
    const r = v / 9 | 0, x = u + r * 6 + 1024, n = x / 13 | 0, i = x % 13, j = v % 9, cut = r ? 0 : (h2(n, 1, S.sd) * 2 | 0) + (i === 0 || i === 12 ? 1 : 0); if (j < cut) return r ? S.T[1] : 0;
    if (j === cut) return S.T[0]; if (j < cut + 3) return j === cut + 1 ? S.E[4] : S.E[2]; if (i === 12) return S.T[0]; if (i === 0) return S.T[4];
    if (h2(n, r, S.sd + 3) < .2 && i > 2 && i < 8 && j > 4 && j < 8) return S.L[j === 5 ? 3 : 2];
    return h2(x >> 2, v, S.sd + 2) > .8 ? S.T[1] : h2(n, r, S.sd + 1) > .6 ? S.T[3] : S.T[2];
  },
  // 礁石：淡色的石，一孔一孔；簷口每十六像素升起半輪日頭
  sun(v, u, S) {
    const i = (u & 15) - 1, c = v < 6 && i >= 0 && i < 14 ? zfPick(ZF_SUN, i, v) : '.'; if (c !== '.') return c === '#' ? S.E[2] : c === 'w' ? S.E[4] : S.E[3];
    if (v === 0) return S.T[1]; const r = v / 6 | 0, x = (u + (r & 1) * 9) % 18, j = v % 6; if (j === 0 || x === 0) return S.T[1];
    return h2(u >> 1, v >> 1, S.sd) > .93 ? S.T[1] : j === 5 ? S.T[4] : h2((u + (r & 1) * 9) / 18 | 0, r, S.sd) > .6 ? S.T[3] : S.T[2];
  },
  // 銅板：簷口一排齒，立縫一道道，長一塊塊銅綠
  copper(v, u, S) {
    const i = u & 7; if (v < 2) return i < 4 ? S.E[v ? 3 : 1] : 0; if (v === 2) return S.E[0]; if (v === 3) return S.E[i === 1 ? 4 : 2]; if (v === 4) return S.T[0];
    const G1 = vnoise(u / 9, v / 7, S.sd) > .62 ? S.L : S.T; if (i === 7) return S.T[0]; if (i === 0) return G1[4]; if (v % 9 === 7 && (i === 2 || i === 5)) return G1[4]; return (v % 9) === 6 ? G1[1] : i === 1 ? G1[3] : G1[2];
  },
  // 舊瓦：缺了幾片露出木條，一團團青苔
  old(v, u, S) {
    const i = u & 3, n = u >> 2, r = (v + (n & 1)) / 5 | 0, gone = h2(n >> 1, r, S.sd) < .12, m = vnoise(u / 7, v / 5, S.sd + 1) > .64;
    if (gone) return v < 3 ? 0 : (v % 3 === 0 ? S.R[1] : S.T[0]); if (v === 0) return i === 3 ? 0 : S.E[0];
    if (m && v > 1) return S.L[h2(u >> 1, v >> 1, S.sd + 2) > .6 ? 2 : 1]; if (v < 3) return i === 3 ? S.T[0] : S.E[i === 0 ? 4 : i === 1 ? 3 : 2]; if (i === 3) return S.T[0];
    return S.T[(v + (n & 1)) % 5 === 0 ? 1 : i === 0 ? 3 : 2];
  },
  // 剖半的竹：一根凸一根凹，竹節錯開，簷口看得到竹筒的圓頭
  half(v, u, S) {
    const i = u % 5, n = u / 5 | 0, q = n & 1; if (v < 4) { const e = (i === 0 || i === 3) && (v === 0 || v === 3); return i === 4 || e ? (v ? S.T[0] : 0) : i === 0 || i === 3 || v === 0 || v === 3 ? S.E[v ? 4 : 3] : S.T[v === 1 ? 1 : 0]; } if (v === 4) return S.T[0];
    if (i === 4) return S.T[0]; if ((v + n * 5) % 11 === 0) return S.T[1]; if ((v + n * 5) % 11 === 1) return S.T[4]; return (q ? [2, 3, 2, 1] : [3, 4, 3, 2])[i] === 4 ? S.T[4] : S.T[(q ? [2, 3, 2, 1] : [3, 4, 3, 2])[i]];
  },
  // 厚氈：圓齒的邊、一條繡花帶，上面壓著雪
  felt(v, u, S) {
    const i = u & 7, cut = i === 0 || i === 7 ? 2 : i === 1 || i === 6 ? 1 : 0; if (v < cut) return 0; if (v < cut + 1) return S.E[0]; if (v < 3) return S.E[i === 3 ? 4 : 2];
    if (v === 3) return S.L[2]; if (v < 6) return (u + (v === 4 ? 0 : 2)) % 4 < 2 ? S.L[2] : S.P[1]; if (v === 6) return S.L[2];
    const w = 8 + yjWave(u, 5, 1); if (v >= w) return v === w ? ZF_SN[0] : v === w + 1 ? ZF_SN[1] : ZF_SN[2]; return (u & 15) === 11 ? S.T[1] : S.T[2];
  },
  // 獸皮：一張張深淺不同的毛皮，縫線打叉，毛邊垂在簷口
  hide(v, u, S) {
    const n = u / 14 | 0, i = u % 14, C = [S.T, S.E, S.L][(h2(n, 1, S.sd) * 3) | 0], cut = h2(u, 2, S.sd) * 3 | 0; if (v < cut) return 0; if (v === cut) return C[0]; if (v < 4) return ZF_FUR[(u & 1) + (v === 3 ? 1 : 0)];
    const w = 10 + yjWave(u, 3, 2); if (v >= w) return v === w ? ZF_SN[0] : ZF_SN[v === w + 1 ? 1 : 2];
    if (i === 0) return C[0]; if ((i === 13 || i === 1) && v % 4 === 1) return ZF_FUR[2]; return C[h2(u, v >> 1, S.sd + 1) > .7 ? 3 : v === 4 ? 1 : 2];
  },
  // 鴉羽：一根壓一根的長羽，羽尖圓、羽軸亮，黑裡透藍紫
  plume(v, u, S) {
    const r = v / 7 | 0, x = u + (r & 1) * 3 + 1024, n = x / 6 | 0, i = x % 6, e = i < 3 ? 2 - i : i - 3, j = v - r * 7, C = h2(n, r, S.sd) > .72 ? S.E : S.T; if (j < e) return r ? S.T[0] : 0; if (j === e) return C[1]; if (j === e + 1) return S.L[1];
    return i === 2 ? C[4] : i === 5 ? S.T[0] : (j + i) % 3 === 0 ? C[3] : C[2];
  },
  // 黑曜石：一片片切面，夾幾塊紅岩；簷口鑲金、一粒粒紅
  obsid(v, u, S) {
    if (v === 0) return (u & 7) === 7 ? 0 : S.E[1]; if (v < 4) { const i = u & 7; return i > 2 && i < 6 && v < 3 ? S.L[i === 3 && v === 2 ? 4 : i === 5 ? 1 : 2] : S.E[v === 3 ? 4 : 3]; } if (v === 4) return S.T[0];
    const r = (v - 5) / 6 | 0, j = (v - 5) % 6, x = u + (r & 1) * 5 + 1024, n = x / 10 | 0, i = x % 10, C = h2(n, r, S.sd) < .24 ? S.L : S.T; if (i === 9 || j === 0) return S.T[0]; return C[i + j < 5 ? 4 : i > j + 3 ? 1 : i + j < 8 ? 3 : 2];
  },
  // 木板與藤：順著斜面的窄板，一條藤彎彎繞過去，簷口垂幾片葉
  vine(v, u, S) {
    const i = u % 6, n = u / 6 | 0, y = 5 + Math.round(Math.sin(u * Math.PI / 16) * 2), lf = (u >> 2) % 3 === 0 && Math.abs(v - y + ((u >> 2) & 1 ? 2 : -2)) < 2; if (v === y) return S.L[1]; if (lf) return S.L[(u & 3) < 2 ? 4 : 2]; if (v === y - 1) return S.L[0];
    const cut = h2(n, 1, S.sd) * 2 | 0; if (v < cut) return 0; if (v === cut || i === 5) return S.T[0]; if (v === cut + 2 && (i === 1 || i === 3)) return S.E[4]; return S.T[i === 0 ? 4 : h2(n, v >> 2, S.sd) > .7 ? 1 : h2(n, 2, S.sd) > .5 ? 3 : 2];
  },
  // 蘆葦捆：簷口是一排紮起來的圓頭，上面交叉編的蓆，結一片片白鹽
  reed(v, u, S) {
    const i = u % 6; if (v < 5) { const e = (i === 0 || i === 4) && (v === 0 || v === 4); if (i === 5 || e) return v < 2 ? 0 : S.T[0]; if (i === 0 || i === 4 || v === 0 || v === 4) return S.T[v < 2 ? 1 : 3]; return i === 2 && v === 2 ? S.T[0] : S.E[v === 3 || i === 1 ? 4 : 2]; } if (v === 5) return S.T[0];
    if (vnoise(u / 8, v / 5, S.sd) > .63) return S.L[h2(u >> 1, v, S.sd) > .5 ? 2 : 1]; const a = ((u >> 2) + (v >> 2)) & 1; return S.T[a ? (u & 3) === 0 ? 1 : (u & 3) === 1 ? 4 : 3 : (v & 3) === 0 ? 1 : (v & 3) === 3 ? 4 : 2];
  },
  // 棚戶：長短不一的舊木板，釘兩塊花布補漏
  patch(v, u, S) {
    const r = v / 5 | 0, j = v % 5, x = u + r * 11, n = x / 19 | 0, i = x % 19, q = h2(n, r, S.sd), C = q < .3 ? S.E : S.T, cl = h2(u / 23 | 0, 5, S.sd) < .4 && u % 23 < 11 && v > 1 && v < 10;
    if (v < (q * 3 | 0) && !r) return 0; if (cl) { const a = u % 23, L = ZF_CL[h2(u / 23 | 0, 6, S.sd) * 3 | 0]; if (a === 0 || a === 10 || v === 2 || v === 9) return S.T[0]; return a === 1 || a === 9 || v === 3 || v === 8 ? ((a + v) & 1 ? L[4] : L[2]) : L[(a + v) % 6 < 2 ? 4 : 3]; }
    if (j === 0 || i === 18) return S.T[0]; if (j === 2 && (i === 1 || i === 16)) return S.T[0]; return C[j === 4 ? 4 : h2(x >> 2, v, S.sd) > .84 ? 1 : 2];
  }
});
// 補漏的花布：藍、磚紅、芥黃
const ZF_CL = ['#5a86b0', '#c4604c', '#d8a848'].map(zaPal);
const ZF_SN = ['#bccfe2', '#f2f7fb', '#ffffff'].map(yjC), ZF_FUR = ['#fff6e6', '#e6d6bc', '#c8b496'].map(yjC);

/* ---------- 牆面與窗的新花樣 ---------- */
Object.assign(YJ_FACE, {
  // 橫的圓木
  log: (c) => yjTex(128, 64, shade(c[0], .66), (T) => { for (let r = 0; r < 8; r++) for (let x = (h2(r, 0, 9680) * 40) | 0, e = x + 128, i = 0; x < e; i++) { let w = 28 + (h2(r, i, 9681) * 20 | 0); if (e - x - w < 20) w = e - x; const C = yj3(c[(h2(r, i, 9682) * c.length) | 0]); yjBar(T, x, r * 8, w - 1, 7, C[1]); yjBar(T, x, r * 8 + 1, w - 1, 1, C[2]); yjBar(T, x, r * 8 + 5, w - 1, 2, C[0]); if (i & 1) { yjBar(T, x + 6, r * 8 + 3, 3, 2, C[0]); yjDot(T, x + 7, r * 8 + 3, shade(C[0], .8)); } x += w; } }),
  // 冰磚：圓角大塊，一道斜的反光
  iceb: (c) => yjTex(128, 64, shade(c[0], .8), (T) => yjRows(T, { hs: [8], mn: 16, va: 0, gap: 1, cs: c, sd: 9690, r: 2, more: (T, x, y, w, h, C, a, b) => { yjBar(T, x + 2, y + 1, 7, 1, '#f4fbfe'); const s = 5 + (b * 5 | 0); for (let i = 0; i < 4; i++) yjDot(T, x + s + 3 - i, y + 2 + i, '#e2f2fa'); if (a < .3) yjBar(T, x + 11, y + 5, 3, 1, C[0]); } })),
  // 礁石：軟軟的大塊，一孔一孔
  reef: (c) => yjTex(128, 64, shade(c[0], .8), (T) => yjRows(T, { hs: [8, 7, 9, 8], mn: 12, va: 8, gap: 1, cs: c, sd: 9695, r: 2, more: (T, x, y, w, h, C, a, b) => { for (let i = 0; i < 2; i++) { const p = x + 3 + ((a * 7 + i * 5) | 0) % (w - 5), q = y + 2 + ((b * 5 + i * 3) | 0) % (h - 3); yjBar(T, p, q, 2, 1, C[0]); yjDot(T, p, q + 1, C[2]); } } }))
});
Object.assign(YJ_WINDOW, {
  // 糊紙的木格窗
  paper(g, W, P, x, y) { R(g, OUT, x + 2, y + 2, 12, 11); R(g, W[2], x + 3, y + 3, 10, 9); R(g, W[4], x + 3, y + 3, 10, 1); P(x + 4, y + 4, 8, 7); for (const i of [6, 9]) { R(g, W[1], x + i, y + 4, 1, 7); R(g, W[1], x + 4, y + i, 8, 1); } R(g, '#e8883c', x + 7, y + 7, 2, 2); R(g, W[3], x + 2, y + 13, 12, 1); },
  // 石縫窗：一個圓拱裡一道窄窗
  slit(g, W, P, x, y) { R(g, W[1], x + 4, y + 2, 8, 11); R(g, W[1], x + 5, y + 1, 6, 1); R(g, W[4], x + 5, y + 2, 6, 1); R(g, W[3], x + 4, y + 3, 2, 9); R(g, W[3], x + 10, y + 3, 1, 9); R(g, OUT, x + 6, y + 3, 4, 9); P(x + 7, y + 4, 2, 7); R(g, W[4], x + 3, y + 12, 10, 1); R(g, W[0], x + 3, y + 13, 10, 1); },
  // 日輪窗：圓窗外一圈金光
  sun(g, W, P, x, y) { const c = (r, f) => { for (let j = -r; j <= r; j++) { const n = Math.round(Math.sqrt((r + .4) * (r + .4) - j * j)); f(x + 8 - n, y + 8 + j, n * 2, 1); } }; for (const [a, b] of [[7, 0], [0, 7], [14, 7], [2, 2], [12, 2], [2, 12], [12, 12]]) R(g, '#f0b84c', x + a, y + b, 2, 2); c(5, (a, b, w, h) => R(g, '#b87830', a, b, w, h)); c(4, (a, b, w, h) => R(g, '#ffd87c', a, b, w, h)); c(3, (a, b, w, h) => P(a, b, w, h)); R(g, '#b87830', x + 7, y + 5, 1, 7); R(g, '#b87830', x + 5, y + 8, 6, 1); },
  // 銅框圓窗：一圈鉚釘
  port(g, W, P, x, y) { const c = (r, f) => { for (let j = -r; j <= r; j++) { const n = Math.round(Math.sqrt((r + .4) * (r + .4) - j * j)); f(x + 8 - n, y + 7 + j, n * 2, 1); } }; c(6, (a, b, w, h) => R(g, OUT, a, b, w, h)); c(5, (a, b, w, h) => R(g, '#cc8450', a, b, w, h)); R(g, '#f0b47c', x + 5, y + 2, 6, 1); c(3, (a, b, w, h) => P(a, b, w, h)); for (const [a, b] of [[7, 2], [7, 11], [3, 6], [12, 6], [4, 3], [11, 3], [4, 10], [11, 10]]) R(g, '#ffe0a8', x + a, y + b, 1, 1); R(g, '#8a5434', x + 7, y + 4, 1, 7); },
  // 貝殼窗：扇形，三根直欞
  fan(g, W, P, x, y) { R(g, W[1], x + 1, y + 8, 14, 5); R(g, W[1], x + 2, y + 5, 12, 3); R(g, W[1], x + 4, y + 3, 8, 2); R(g, W[3], x + 4, y + 3, 7, 1); P(x + 3, y + 7, 10, 5); P(x + 4, y + 5, 8, 2); P(x + 6, y + 4, 4, 1); R(g, W[2], x + 7, y + 4, 2, 8); for (const [a, b] of [[4, 6], [5, 8], [6, 10], [11, 6], [10, 8], [9, 10]]) R(g, W[2], x + a, y + b, 1, 2); R(g, W[4], x + 1, y + 12, 14, 1); R(g, W[1], x + 1, y + 13, 14, 1); }
});

/* ---------- 一處一處的料 ---------- */
// 牆 [花樣, 顏色…]；欄位跟 art_house2.js 的 YJ_T 一樣。hut／hall 是同一處的第二種牆
const ZF_K = { cap: ['tile', '#888888', '#aaaaaa'] };
const zfM = (o) => Object.assign({}, ZF_K, o);
Object.assign(ZF_M, {
  // 溪口：奶油色泥牆、粗木柱、卵石腳
  xikou: { wall: { shop: zfM({ face: ['plaster', ['#eedcaa']], inn: ['plaster', ['#f4e4bc']], wain: '#b8804c', post: '#96643c', sk: ['boulder', ['#a8a49c', '#b8b2a6', '#9a968e'], 5], win: 'cross', door: 'plank', wood: '#a8683e' }) } },
  // 青丘：白牆、暗紅木、青苔石腳
  qingqiu: { wall: { shop: zfM({ face: ['plaster', ['#f8f4ea']], inn: ['plaster', ['#faf4e4']], wain: '#a04a38', post: '#8a3a2c', sk: ['stone', ['#8a9e98', '#7e928c', '#98aaa2'], 4], win: 'paper', door: 'double', wood: '#a04a34', moss: 1 }) } },
  // 招搖：白牆、海藍的木、珊瑚粉的石腳
  zhaoyao: { wall: { shop: zfM({ face: ['plaster', ['#fbf7ee']], inn: ['plaster', ['#fdf6e8']], wain: '#4c86b4', post: '#3a78ac', sk: ['stone', ['#e8b8a4', '#dcd0ba', '#e6c8b4'], 4], win: 'fan', door: 'plank', wood: '#4682b4' }) } },
  // 三身：大塊白石、青綠的漆
  sanshen: { wall: { shop: zfM({ face: ['stone', ['#f0f2ee', '#e8ece8', '#f6f8f4']], inn: ['stone', ['#f6f7f3', '#eef1ed']], wain: '#6ab8aa', sk: ['brick', ['#4aa496', '#56b0a2'], 4], win: 'slit', door: 'double', wood: '#c4cec8' }) } },
  // 黑水渡：黑木板；水牢與廟是濕濕的青石
  heishui: { wall: { shop: zfM({ face: ['plank', ['#6a5248', '#604a42', '#745c50']], inn: ['plank', ['#8a6c58', '#80644f', '#947662']], wain: '#54423c', post: '#483a38', sk: ['stone', ['#6e8488', '#7a9094'], 5], win: 'shutter', door: 'heavy', wood: '#6e5244' }), hall: zfM({ cap: ['slab', '#777777'], face: ['stone', ['#84969a', '#788a90', '#90a2a4']], inn: ['stone', ['#98a8aa', '#8c9ea2', '#a4b2b2']], wain: '#5c6c70', sk: ['stone', ['#5e7478', '#6a8084'], 5], win: 'shutter', door: 'heavy', wood: '#6e5244', moss: 1 }) }, kind: (b, o) => (o === O.WALL_H ? 'shop' : 'hall') },
  // 扶桑：橫疊的圓木
  fusang: { wall: { shop: zfM({ face: ['log', ['#c88e5a', '#be8450', '#d29a66']], inn: ['log', ['#dcab74', '#d2a06a', '#e4b680']], wain: '#a86c40', post: '#8a5636', sk: ['stone', ['#c4b89c', '#b8ac90'], 3], win: 'moon', door: 'plank', wood: '#a86c40' }) } },
  // 甘淵：淡色礁石、金邊
  ganyuan: { wall: { shop: zfM({ face: ['reef', ['#f0e6cc', '#e8dcc0', '#f6eed8']], inn: ['plaster', ['#faf0d8']], wain: '#d8a85c', post: '#c08a48', sk: ['reef', ['#d0bc94', '#dcc8a0'], 5], win: 'sun', door: 'double', wood: '#c4843c' }) } },
  // 奇肱：灰石、銅腰帶；工坊的牆是銅皮
  qigong: { wall: { shop: zfM({ face: ['stone', ['#c4beae', '#b8b2a2', '#cec8b8']], inn: ['plank', ['#d8b684', '#ceac7a', '#e0c090']], wain: '#c07a48', post: '#b06c3e', sk: ['stone', ['#9a958c', '#a8a298'], 4], win: 'port', door: 'heavy', wood: '#a8744a' }), hall: zfM({ cap: ['slab', '#777777'], face: ['stone', ['#b4b4ac', '#a8a8a2', '#bebeb6']], inn: ['stone', ['#c0c0b8', '#b6b6ae']], wain: '#5e9482', post: '#5e9482', sk: ['stone', ['#8c8c88', '#989892'], 4], win: 'port', door: 'heavy', wood: '#a8744a' }) }, kind: (b, o) => (o === O.WALL_H ? 'shop' : 'hall') },
  // 廢廟群：剝落的黃灰泥；村屋是竹編牆
  miaoqun: { wall: { hall: zfM({ face: ['plaster', ['#dccba4']], inn: ['plaster', ['#e6d8b4']], wain: '#a88464', post: '#9a5a48', sk: ['stone', ['#969c8e', '#a2a89a', '#8a9082'], 5], win: 'lattice', door: 'double', wood: '#9a5a48', moss: 1 }), hut: zfM({ cap: ['thatch', YJ_STRAW, '#888888'], face: ['weave', ['#dcc890', '#d0bc84']], inn: ['weave', ['#e4d4a2', '#dac896']], wain: '#a88c54', post: '#90a058', sk: ['stone', ['#969c8e', '#a2a89a'], 4], win: 'moon', door: 'bamboo', wood: '#a08a50' }) }, kind: (b, o) => (o === O.WALL_H ? 'hut' : 'hall') },
  // 單狐：橫疊的松木、石腳
  danhu: { wall: { shop: zfM({ face: ['log', ['#b8865c', '#ac7c54', '#c49268']], inn: ['log', ['#d0a478', '#c69a6e']], wain: '#8a5e44', post: '#7a5240', sk: ['boulder', ['#8c98a8', '#98a4b2'], 5], win: 'small', door: 'felt', wood: '#94684a' }) } },
  // 寒淵：冰磚
  hanyuan: { wall: { shop: zfM({ cap: ['snow', '#8aa4b8'], face: ['iceb', ['#a4cce0', '#98c2d8', '#b2d6e6']], inn: ['iceb', ['#bcd8e6', '#b0d0e0']], wain: '#98785c', sk: ['stone', ['#7ea0b8', '#8aaac0'], 4], win: 'small', door: 'felt', wood: '#8a6248' }) } },
  // 三危：青黑的石
  sanwei: { wall: { shop: zfM({ face: ['stone', ['#787488', '#6c687e', '#848094']], inn: ['stone', ['#948fa2', '#8a8598', '#9e9aac']], wain: '#6a5a72', post: '#544c64', sk: ['stone', ['#5a566c', '#646078'], 5], win: 'arch', door: 'heavy', wood: '#8a6c60' }) } },
  // 炎州：黑曜石夾紅岩、金腰線
  yanzhou: { wall: { shop: zfM({ face: ['stone', ['#5e4a56', '#a44e3c', '#6a5460', '#544250']], inn: ['stone', ['#b87058', '#aa644e', '#c47c62']], wain: '#6e3a38', post: '#4a3844', band: '#f0b840', sk: ['stone', ['#43343e', '#4e3e48'], 4], win: 'lattice', door: 'double', wood: '#c07a34' }) } },
  // 瘴澤：泡過水的木板；沉在澤裡的舊墳場是青苔石
  zhangze: { wall: { shop: zfM({ face: ['plank', ['#9c8c60', '#908056', '#a8986c']], inn: ['plank', ['#b8a678', '#ac9a6e']], wain: '#7a6a48', post: '#6a5a40', sk: ['earth', ['#6e7450', '#7a8058'], 4], win: 'shutter', door: 'plank', wood: '#8a7248' }), hall: zfM({ cap: ['slab', '#777777'], face: ['stone', ['#8c9884', '#808c7a', '#98a48e']], sk: ['stone', ['#6e7c66', '#7a8870'], 5], win: 'shutter', door: 'plank', wood: '#8a7248', moss: 1 }) }, kind: (b, o) => (o === O.WALL_H ? 'shop' : 'hall') },
  // 鎮西北郊：土坯牆，牆腳一圈白鹽
  xibei: { wall: { shop: zfM({ face: ['earth', ['#d0a478', '#c69a6e', '#d8ae84']], inn: ['earth', ['#e0bc90', '#d8b286']], wain: '#a0744c', post: '#8a6444', sk: ['plaster', ['#f0ebe0'], 3], win: 'arch', door: 'plank', wood: '#96683e' }), tower: { cap: ['tower', '#b89a70'], face: ['earth', ['#c8a878']], city: 1 } }, kind: (b, o) => (o === O.WALL_T ? 'tower' : 'shop') },
  // 灰窯鎮外的棚戶：只有這一種，其餘照 art_house2.js
  wild: { wall: { hut: zfM({ face: ['plank', ['#b08a68', '#a07c5c', '#9c8a84', '#bc9874']], inn: ['plank', ['#c4a07c', '#b89470']], wain: '#8e6a4c', post: '#7a5a42', sk: ['brick', ['#c2705a', '#b8654f'], 4], win: 'cross', door: 'plank', wood: '#96704e' }) } }
});
// 簷：m 料、c 主色、e 簷口、l 第三色、ridge 脊、lip 牆厚的亮邊、corner 角飾、beam 屋裡隔牆的頂、fall 每一間塌一個角
Object.assign(ZF_T, {
  xikou: { shop: { m: 'thatch', c: '#dcb258', e: '#b07038', ridge: '#c08a48', lip: '#f4e0ac', corner: 'gourd', beam: '#a87848' } },
  qingqiu: { shop: { m: 'fox', c: '#5a5468', e: '#ec8a40', l: ['#5a5468', '#fff6e6', '#3a2c34', '#ffffff', '#ffffff'], ridge: '#f0e8da', lip: '#fbf6ea', corner: 'fox', beam: '#a04a38' } },
  zhaoyao: { shop: { m: 'shell', c: '#4a90c4', e: '#f4b4a4', l: ['#c8a898', '#e4d4c4', '#fff8ee', '#ffffff', '#ffffff'], ridge: '#e8dcc4', lip: '#fdf8ec', corner: 'shell', beam: '#4c86b4' } },
  sanshen: { shop: { m: 'ring', c: '#dfe4de', e: '#4eae9e', l: ['#c4ccc8', '#e4e8e4', '#fbfcf8', '#ffffff', '#ffffff'], ridge: '#7cc8ba', lip: '#ffffff', corner: 'orb', beam: '#d4dad4' } },
  heishui: { shop: { m: 'scale', c: '#4f8a94', e: '#7a70aa', l: ['#3a5a68', '#8cc4c4', '#c4f0e4', '#ffffff', '#ffffff'], ridge: '#7a5e50', lip: '#a08674', corner: 'fish', beam: '#64504a' }, hall: { m: 'scale', c: '#7c9a98', e: '#5c7c90', l: ['#3a5a68', '#a8c0a8', '#d8ece0', '#ffffff', '#ffffff'], ridge: '#54646c', lip: '#b0bebe', corner: 'fish', beam: '#6a7a7e' } },
  fusang: { shop: { m: 'bark', c: '#a86a44', e: '#f0cc90', l: ['#3e7a40', '#4e8c48', '#6cac54', '#98cc6c', '#c8e890'], ridge: '#7e4e36', lip: '#f4d8a0', corner: 'stump', beam: '#a86c40' } },
  ganyuan: { shop: { m: 'sun', c: '#d8c8a4', e: '#eca83c', ridge: '#f0b84c', lip: '#fdf4dc', corner: 'sun', beam: '#c89454' } },
  qigong: { shop: { m: 'copper', c: '#cc8450', e: '#a49c90', l: ramp('#7cb8a0'), ridge: '#e8b078', lip: '#d8d0be', corner: 'gear', beam: '#b88054' }, hall: { m: 'copper', c: '#74ac98', e: '#a8a49a', l: ramp('#a4d0b8'), ridge: '#cc8450', lip: '#d0d0c8', corner: 'gear', beam: '#5e9482' } },
  miaoqun: { hall: { m: 'old', c: '#8c8078', e: '#b8a48c', l: ['#4e7a40', '#6a9a4c', '#96bc5c', '#b8d478', '#d0e490'], ridge: '#a48c74', lip: '#eadcb8', corner: 'lion', fall: 1, beam: '#a07860' }, hut: { m: 'half', c: '#b8b068', e: '#ecdca0', ridge: '#8c7c44', lip: '#f0e2b0', corner: 'dove', beam: '#a08a50' } },
  danhu: { shop: { m: 'felt', c: '#d4c4ac', e: '#c4564c', l: ['#8a7c6c', '#d8ccb8', '#fff4dc', '#ffffff', '#ffffff'], ridge: '#dce8f2', lip: '#4878a0', corner: 'pom', beam: '#94684a' } },
  hanyuan: { shop: { m: 'hide', c: '#a87c5c', e: '#c8a880', l: ramp('#86705e'), ridge: '#d4e6f2', lip: '#c4e4f2', corner: 'ice', beam: '#98785c' } },
  sanwei: { shop: { m: 'plume', c: '#5a587a', e: '#5a7a96', l: ['#8a88a8', '#a8a8c8', '#ffffff', '#ffffff', '#ffffff'], ridge: '#8a8498', lip: '#a8a4b6', corner: 'crow', beam: '#6a5a72' } },
  yanzhou: { shop: { m: 'obsid', c: '#54465a', e: '#eab040', l: ramp('#d0503a'), ridge: '#f0bc4c', lip: '#d48a6c', corner: 'flame', beam: '#7a3e3a' } },
  zhangze: { shop: { m: 'vine', c: '#9c8656', e: '#c8b480', l: ['#38683c', '#4a7c40', '#64a04c', '#84bc58', '#acd870'], ridge: '#74603c', lip: '#c8b888', corner: 'frog', beam: '#8a7248' }, hall: { m: 'old', c: '#7c8c80', e: '#94a48c', l: ['#3e6e40', '#588c4a', '#80ac54', '#a0c868', '#c0dc80'], ridge: '#6a7a6c', corner: 'frog' } },
  xibei: { shop: { m: 'reed', c: '#c4a468', e: '#f0dca4', l: ['#c8c0b4', '#ebe6dc', '#ffffff', '#ffffff', '#ffffff'], ridge: '#a07448', lip: '#ecd0a4', corner: 'jar', beam: '#a0744c' }, tower: { m: 'mud', c: '#b48258', ridge: '#a87a4c' } },
  wild: { hut: { m: 'patch', c: '#a8886c', e: '#8c929c', l: ramp('#5a86b0'), ridge: '#7a5a42', lip: '#ccaa84', corner: 'rock', beam: '#8e6a4c' } }
});
ZF_SNOW.add('danhu').add('hanyuan');
Object.assign(ZA_CITY, { xibei: { face: ['earth', ['#d0aa74', '#c69e6a', '#dab480']], top: ['#c4a87c', '#b89c70', '#ceb288'], mer: '#b08858', wood: 1, band: '#94704c', flag: ['#e8dcc0', '#b04a3a'], at: 'drum', moss: 0, n: 2 } });
Object.assign(ZA_VINE, { zhangze: .3, miaoqun: .16, qingqiu: .1, fusang: .12, xikou: .08, sanshen: 0, danhu: 0, hanyuan: 0, yanzhou: 0, xibei: 0, sanwei: 0, qigong: .05 });
Object.assign(ZA_CHIM, { xikou: ['stone', '#a8a49c', '#8a6a4c'], qingqiu: ['brick', '#e4ddd0', '#5a5468'], zhaoyao: ['stone', '#e4dac8', '#4a90c4'], sanshen: ['stone', '#e4e8e4', '#4eae9e'], heishui: ['stone', '#7c8e92', '#6e5448'], fusang: ['stone', '#c4b89c', '#a86a44'], ganyuan: ['stone', '#e8dcc0', '#eca83c'], qigong: ['earth', '#cc8450', '#7cb8a0'], miaoqun: ['stone', '#a0a698', '#8c8078'], danhu: ['stone', '#8c98a8', '#dce8f2'], hanyuan: ['stone', '#98a8b8', '#e4f2fa'], sanwei: ['stone', '#6c687e', '#a8a4b6'], yanzhou: ['stone', '#6a5460', '#eab040'], zhangze: ['earth', '#a09068', '#74603c'], xibei: ['earth', '#c89c70', '#f0ebe0'] });
Object.assign(ZA_FW, { xikou: '#a8743e', qingqiu: '#d4b060', zhaoyao: '#b48858', sanshen: '#a8a294', heishui: '#7a6050', fusang: '#b07a4c', ganyuan: '#c89858', qigong: '#c0804c', miaoqun: '#a89458', danhu: '#a07858', hanyuan: '#94745c', sanwei: '#7a6a78', yanzhou: '#9a4e3c', zhangze: '#8e8054', xibei: '#a88058', kunlun: '#a07850', front: '#a0744a' });

/* ---------- 角飾 14×12（貼在轉角的簷上，右邊的會左右翻） ---------- */
const zfEye = (g, x, y) => { R(g, OUT, x, y, 1, 2); };
Object.assign(ZA_CORNERS, {
  // 溪口：草墊上一顆圓南瓜
  gourd(g) { ccL(g, (q) => { ccLog(q, 1, 9, 12, 2, ramp('#d8b058')); }); ccL(g, (q) => { const T = ramp('#ec9440'); ddBall(q, 7, 6, 5.4, 4, T); for (const x of [4, 7, 10]) R(q, T[1], x, 4, 1, 5); R(q, '#6a9a3e', 6, 0, 2, 3); R(q, '#8cc05a', 8, 1, 3, 1); }); },
  // 青丘：坐著的小狐狸
  fox(g) { const T = ramp('#ec8a40'); ccL(g, (q) => { ddBall(q, 10.4, 7, 2.6, 3.6, T); R(q, '#fff6e6', 10, 3, 2, 2); }); ccL(g, (q) => { ddBall(q, 6, 9, 3.6, 2.6, T); ddBall(q, 5.6, 5.4, 4.2, 3.2, T); R(q, T[3], 2, 1, 2, 3); R(q, T[3], 8, 1, 2, 3); R(q, '#fff6e6', 4, 7, 4, 2); R(q, '#fff6e6', 5, 9, 2, 2); }); zfEye(g, 3, 5); zfEye(g, 7, 5); R(g, OUT, 5, 7, 1, 1); },
  // 招搖：立著的大扇貝
  shell(g) { ccL(g, (q) => { const P = [3, 7, 9, 11, 11, 11, 9, 7, 5, 5]; P.forEach((w, j) => { for (let i = 0; i < w; i++) { const x = 7 - (w >> 1) + i; R(q, (x & 1) ? '#f4b0a0' : j < 3 ? '#fffaf0' : '#fbe4d4', x, j + 1, 1, 1); } }); R(q, '#e0907c', 4, 10, 6, 1); }); R(g, '#ffffff', 4, 4, 1, 3); },
  // 三身：三顆並排的白石珠
  orb(g) { ccL(g, (q) => { ddBox(q, 1, 8, 12, 3, ramp('#4eae9e')); }); for (const [x, y] of [[3.4, 6], [10.6, 6], [7, 3.6]]) ccL(g, (q) => { ddBall(q, x, y, 2.8, 2.8, ['#a8b8b4', '#ccd8d2', '#eef2ee', '#ffffff', '#ffffff']); }); },
  // 黑水渡：翹尾巴的魚
  fish(g) { const T = ramp('#5a9098'); ccL(g, (q) => { ddBall(q, 5, 8, 4.4, 2.8, T); R(q, T[2], 8, 5, 3, 4); R(q, T[3], 10, 2, 2, 4); R(q, T[4], 8, 1, 2, 2); R(q, T[2], 12, 1, 1, 2); R(q, '#e8d8a0', 2, 9, 5, 1); }); R(g, '#fff8e0', 2, 6, 2, 2); R(g, OUT, 2, 7, 1, 1); R(g, '#a4dcd4', 6, 6, 2, 1); },
  // 扶桑：截斷的木頭冒一根新芽
  stump(g) { ccL(g, (q) => { ccCyl(q, 2, 5, 10, 6, ramp('#a86a44')); ddBall(q, 7, 5, 5, 2, ramp('#f0cc90')); }); R(g, '#c89058', 5, 4, 4, 1); R(g, '#c89058', 5, 6, 4, 1); ccL(g, (q) => { R(q, '#6cac54', 7, 1, 1, 4); R(q, '#8ccc64', 8, 0, 3, 2); R(q, '#6cac54', 4, 1, 3, 2); }); },
  // 甘淵：石座上的日輪
  sun(g) { const T = ramp('#f0b040'); ccL(g, (q) => { ddBox(q, 3, 9, 8, 2, ramp('#d8c8a4')); }); ccL(g, (q) => { for (const [x, y] of [[6, 0], [1, 4], [11, 4], [3, 1], [10, 1]]) R(q, T[3], x, y, x === 3 || y === 1 ? 1 : 2, y === 1 ? 1 : 2); ddBall(q, 7, 5, 3.9, 3.9, T); }); zfEye(g, 5, 4); zfEye(g, 8, 4); R(g, '#e8704c', 6, 7, 2, 1); },
  // 奇肱：齒輪
  gear(g) { const T = ramp('#d8904c'); ccL(g, (q) => { for (const [x, y] of [[6, 0], [6, 10], [1, 5], [11, 5], [2, 1], [10, 1], [2, 9], [10, 9]]) R(q, T[2], x, y, 2, 2); ddBall(q, 7, 6, 4.6, 4.6, T); }); R(g, OUT, 5, 5, 4, 2); R(g, OUT, 6, 4, 2, 4); R(g, '#a4d0b8', 6, 5, 2, 2); R(g, T[4], 4, 3, 2, 1); },
  // 廢廟：長苔的小石獅
  lion(g) { const T = ramp('#a8ac9c'); ccL(g, (q) => { ddBall(q, 9, 8, 4, 3, T); ddBall(q, 5.4, 5.6, 4.4, 4, T); for (const [x, y] of [[2, 1], [5, 0], [8, 2]]) R(q, T[3], x, y, 2, 2); }); zfEye(g, 3, 5); zfEye(g, 7, 5); R(g, T[0], 4, 8, 3, 1); R(g, '#6a9a4c', 8, 4, 4, 2); R(g, '#96bc5c', 8, 4, 3, 1); },
  // 塌掉的角：破口裡的斷椽、碎瓦、一蓬草
  fall(g) { R(g, OUT, 1, 1, 12, 11); R(g, '#4a3c40', 2, 2, 10, 9); for (const [x, y, h] of [[3, 3, 8], [6, 1, 9], [9, 4, 7]]) ccL(g, (q) => { ccCyl(q, x, y, 2, h, ramp('#a87850')); R(q, '#ecc890', x, y, 2, 1); }); for (const [x, y] of [[1, 9], [10, 9]]) ccL(g, (q) => { ddBox(q, x, y, 3, 2, ramp('#a89888'), 0); }); R(g, '#6a9a4c', 4, 9, 6, 2); R(g, '#96bc5c', 5, 8, 1, 2); R(g, '#96bc5c', 8, 7, 1, 3); R(g, '#b8d478', 7, 9, 1, 1); },
  // 竹山村：竹架上一隻斑鳩
  dove(g) { ccL(g, (q) => { ccLog(q, 0, 9, 14, 2, ramp('#b8b868')); }); ccL(g, (q) => { const T = ramp('#c4a89c'); ddBall(q, 7.4, 6.4, 4, 2.8, T); ddBall(q, 4.4, 3.8, 2.4, 2.2, T); R(q, T[1], 10, 5, 3, 2); R(q, T[1], 7, 6, 3, 1); }); R(g, OUT, 3, 3, 1, 1); R(g, '#f0a040', 1, 4, 1, 1); },
  // 單狐：氈帽一樣的絨球柱
  pom(g) { ccL(g, (q) => { ddBox(q, 3, 6, 8, 5, ramp('#4878a0'), 1); R(q, '#fff4dc', 3, 8, 8, 1); }); ccL(g, (q) => { ddBall(q, 7, 3.8, 3.8, 3.4, ramp('#e06a58')); }); R(g, '#ffb8a4', 5, 2, 2, 1); for (const x of [2, 10]) { R(g, '#fff4dc', x, 9, 2, 2); } },
  // 寒淵：一叢冰晶
  ice(g) { const T = ['#5a98c0', '#7cb8d8', '#a8dcf0', '#d4f2fc', '#ffffff']; for (const [x, t, w] of [[1, 5, 3], [10, 4, 3], [4, 1, 5]]) ccL(g, (q) => { for (let y = t; y < 11; y++) { const k = y - t < 2 ? 1 : 0; for (let i = k; i < w - k; i++) R(q, T[i === k ? 4 : i === w - k - 1 ? 1 : 3], x + i, y, 1, 1); } }, '#4a7ea4'); R(g, '#f2f7fb', 1, 10, 12, 1); },
  // 三危：圓滾滾的小烏鴉
  crow(g) { const T = ramp('#4a4664'); ccL(g, (q) => { ddBall(q, 7.6, 6.6, 4.6, 4, T); ddBall(q, 5, 4.4, 3.4, 3.2, T); R(q, T[2], 11, 7, 3, 2); R(q, T[3], 5, 0, 1, 2); }); R(g, '#f4b840', 1, 5, 2, 2); R(g, '#ffffff', 4, 3, 2, 2); R(g, OUT, 4, 4, 1, 1); R(g, '#7c88b8', 8, 6, 3, 1); R(g, '#7c88b8', 9, 8, 3, 1); R(g, '#e8a040', 6, 10, 1, 1); R(g, '#e8a040', 8, 10, 1, 1); },
  // 炎州：金盆裡一團火苗
  flame(g) { ccL(g, (q) => { ddBox(q, 3, 8, 8, 3, ramp('#eab040')); R(q, '#ffe08c', 2, 8, 10, 1); }); ccL(g, (q) => { ddBall(q, 7, 5.4, 3.8, 3.2, ['#c83c28', '#e85a30', '#f07838', '#f89a44', '#f8b050']); R(q, '#f07838', 6, 0, 2, 3); R(q, '#f07838', 3, 2, 1, 2); R(q, '#f07838', 10, 2, 1, 2); }); R(g, '#ffe07c', 5, 5, 4, 3); R(g, '#fff8d0', 6, 6, 2, 2); },
  // 瘴澤：荷葉上的青蛙
  frog(g) { ccL(g, (q) => { ddBall(q, 7, 9.4, 6, 1.9, ramp('#4e8c48')); }); ccL(g, (q) => { const T = ramp('#8cc84c'); ddBall(q, 7, 6.4, 4.4, 3, T); ddBall(q, 4.4, 3.4, 1.8, 1.8, T); ddBall(q, 9.6, 3.4, 1.8, 1.8, T); R(q, '#f4f4c0', 5, 7, 4, 2); }); R(g, OUT, 4, 3, 1, 1); R(g, OUT, 9, 3, 1, 1); R(g, '#4a7a30', 5, 6, 4, 1); R(g, '#f4a8a0', 3, 6, 1, 1); R(g, '#f4a8a0', 10, 6, 1, 1); },
  // 鎮西北郊：缺口的陶罐、一小堆鹽
  jar(g) { ccL(g, (q) => { ddPot(q, 6, 2, [5, 4, 6, 8, 9, 9, 8, 6], ramp('#c0744a')); R(q, '#f0dca4', 2, 6, 8, 1); }); R(g, OUT, 7, 1, 2, 2); ccL(g, (q) => { ddBall(q, 11, 9.6, 2.4, 1.8, ['#c8c0b4', '#e0dad0', '#f4f0e8', '#ffffff', '#ffffff']); }); },
  // 棚戶：壓屋頂的石頭
  rock(g) { ccL(g, (q) => { ddBall(q, 9.6, 8, 3.8, 3, ramp('#8c8898')); }); ccL(g, (q) => { ddBall(q, 5.4, 6.6, 4.4, 4, ramp('#a8a4b0')); }); R(g, '#d8d4dc', 3, 4, 3, 1); R(g, '#c8a468', 1, 8, 9, 1); R(g, '#a08048', 1, 9, 9, 1); }
});
/* ---------- 脊飾 14×10（長牆正中） ---------- */
Object.assign(ZA_CREST, {
  // 草紮的小雞
  gourd(g) { ccL(g, (q) => { ddBall(q, 7, 6.4, 4.8, 3.2, ramp('#e8c468')); ddBall(q, 4, 3.8, 2.4, 2.2, ramp('#e8c468')); R(q, '#c89a48', 10, 3, 3, 3); R(q, '#e0503c', 3, 0, 2, 2); }); R(g, OUT, 3, 3, 1, 1); R(g, '#f09040', 1, 4, 1, 1); R(g, '#b07038', 6, 5, 4, 1); },
  fox(g) { ccL(g, (q) => { ddBox(q, 1, 7, 12, 2, ramp('#f0e8da'), 0); }); ccL(g, (q) => { ddBall(q, 7, 4.2, 3.9, 3.9, ramp('#ffe49c')); }); R(g, '#fff8dc', 5, 2, 2, 2); R(g, '#e0b860', 8, 4, 2, 2); ccSkFox(g); },
  shell(g) { const T = ramp('#e87860'); ccL(g, (q) => { for (const [x, y, w, h] of [[6, 0, 2, 4], [1, 3, 12, 2], [3, 5, 3, 4], [8, 5, 3, 4], [5, 2, 4, 5]]) R(q, T[2], x, y, w, h); R(q, T[4], 6, 1, 1, 5); }); for (const [x, y] of [[3, 3], [10, 3], [7, 4], [4, 7], [9, 7]]) R(g, '#ffe4d0', x, y, 1, 1); },
  orb(g) { ccL(g, (q) => { ddBox(q, 1, 1, 12, 8, ramp('#4eae9e'), 2); }); for (const x of [2, 5, 8]) { R(g, '#fbfcf8', x + 1, 3, 2, 1); R(g, '#fbfcf8', x + 1, 6, 2, 1); R(g, '#fbfcf8', x, 4, 1, 2); R(g, '#fbfcf8', x + 3, 4, 1, 2); } },
  // 一對魚夾一盞燈
  fish(g) { ccL(g, (q) => { R(q, '#6e5448', 0, 8, 14, 1); for (const s of [0, 1]) { const X = (a, w) => (s ? 14 - a - w : a), T = ramp('#5a9098'); R(q, T[2], X(1, 3), 5, 3, 3); R(q, T[3], X(1, 2), 3, 2, 2); R(q, T[4], X(0, 2), 1, 2, 2); } }); ccL(g, (q) => { ddBall(q, 7, 4.6, 2.8, 3, ramp('#f0a040')); }); R(g, '#ffe8a0', 6, 3, 2, 3); },
  // 鳥窩三顆蛋
  stump(g) { ccL(g, (q) => { ddBall(q, 7, 6.6, 5.8, 2.6, ramp('#a87848')); }); for (const x of [4, 7, 10]) ccL(g, (q) => { ddBall(q, x, 4, 1.5, 1.9, ['#a0b8b0', '#c0d8d0', '#dcf0e8', '#ffffff', '#ffffff']); }); R(g, '#d8a868', 2, 6, 10, 1); R(g, '#8a5c38', 4, 8, 6, 1); },
  sun(g) { const T = ramp('#f0b040'); ccL(g, (q) => { for (const [x, y, w, h] of [[6, 0, 2, 3], [2, 2, 2, 2], [10, 2, 2, 2], [0, 6, 3, 2], [11, 6, 3, 2]]) R(q, T[3], x, y, w, h); ddBall(q, 7, 8, 4.6, 4.6, T); }); R(g, OUT, 0, 9, 14, 1); R(g, '#fff0b0', 5, 5, 2, 1); },
  // 風向的銅鳥
  gear(g) { ccL(g, (q) => { ccCyl(q, 6, 5, 2, 4, ramp('#8c8c88')); R(q, '#d8904c', 2, 8, 10, 1); }); ccL(g, (q) => { const T = ramp('#d8904c'); ddBall(q, 7, 3.4, 3.4, 2.2, T); R(q, T[3], 10, 1, 3, 2); R(q, T[2], 3, 2, 2, 2); R(q, '#7cb8a0', 5, 3, 4, 1); }); R(g, OUT, 4, 2, 1, 1); R(g, '#f4d060', 1, 3, 2, 1); },
  // 長苔的小銅鐘
  lion(g) { ccL(g, (q) => { ddPot(q, 7, 1, [3, 5, 7, 7, 8, 8, 10], ramp('#7ca490')); R(q, '#c8a050', 6, 0, 2, 1); R(q, '#c8a050', 6, 8, 2, 1); }); R(g, '#b0d0b8', 4, 3, 1, 3); R(g, '#6a9a4c', 8, 2, 3, 2); R(g, '#96bc5c', 8, 2, 2, 1); },
  dove(g) { ccL(g, (q) => { for (const x of [2, 5, 8, 11]) { ccCyl(q, x, 3, 2, 6, ramp('#b8b868')); } R(q, '#c86048', 1, 5, 12, 1); }); for (const x of [1, 5, 9]) { R(g, '#6cac54', x, 1, 4, 1); R(g, '#98cc6c', x + 1, 0, 2, 1); } },
  // 鹿角
  pom(g) { ccL(g, (q) => { ddBox(q, 5, 5, 4, 4, ramp('#94684a')); for (const s of [0, 1]) { const X = (a, w) => (s ? 14 - a - w : a); R(q, '#f0e0c0', X(3, 2), 4, 2, 2); R(q, '#f0e0c0', X(1, 2), 1, 2, 4); R(q, '#f0e0c0', X(4, 1), 1, 1, 3); R(q, '#fffaf0', X(1, 1), 1, 1, 2); } }); R(g, '#e06a58', 6, 6, 2, 2); },
  // 魚骨與雪堆
  ice(g) { ccL(g, (q) => { ddBall(q, 7, 8.4, 6.2, 2, ['#bccfe2', '#dce8f2', '#f2f7fb', '#ffffff', '#ffffff']); }, '#7e96b4'); ccL(g, (q) => { R(q, '#fff4dc', 2, 4, 10, 1); for (const x of [5, 7, 9]) R(q, '#f0e0c0', x, 2, 1, 5); ddBall(q, 2.6, 4.4, 2, 2, ramp('#f0e0c0')); R(q, '#fff4dc', 12, 2, 1, 5); }); R(g, OUT, 2, 4, 1, 1); },
  crow(g) { ccL(g, (q) => { ddBall(q, 7, 7, 6, 2.6, ramp('#7a6458')); }); ccL(g, (q) => { const T = ramp('#4a4664'); for (const x of [4, 10]) { ddBall(q, x, 4.4, 2.6, 2.4, T); } }); for (const x of [3, 9]) { R(g, '#ffffff', x, 3, 2, 1); R(g, OUT, x, 3, 1, 1); R(g, '#f4b840', x, 5, 2, 1); } R(g, '#b09478', 2, 7, 10, 1); },
  // 張翅的火鳥
  flame(g) { ccL(g, (q) => { const T = ramp('#f0a83c'), D = ramp('#d8482c'); for (const s of [0, 1]) { const X = (a, w) => (s ? 14 - a - w : a); R(q, D[2], X(0, 3), 2, 3, 3); R(q, D[3], X(1, 4), 3, 4, 3); R(q, T[3], X(0, 2), 1, 2, 1); } ddBall(q, 7, 5.4, 2.8, 3.4, T); R(q, D[3], 6, 0, 2, 2); }); R(g, OUT, 6, 4, 1, 1); R(g, OUT, 8, 4, 1, 1); R(g, '#e85a30', 7, 5, 1, 1); },
  // 一叢蘑菇
  frog(g) { for (const [x, y, r, c] of [[3.6, 5, 2.8, '#e8a848'], [10.6, 5.4, 2.4, '#b888c8'], [7, 3.4, 3.8, '#e0604c']]) ccL(g, (q) => { R(q, '#f8ecd0', Math.round(x) - 1, y, 2, 9 - (y | 0)); ddBall(q, x, y, r, r * .72, ramp(c)); }); for (const [x, y] of [[5, 2], [8, 3], [6, 4]]) R(g, '#fff4e0', x, y, 1, 1); },
  // 疊起來的鹽磚
  jar(g) { for (const [x, y] of [[1, 6], [7, 6], [4, 3]]) ccL(g, (q) => { ddBox(q, x, y, 6, 3, ['#b8b0a4', '#d4ccc0', '#efeae0', '#fbf8f0', '#ffffff'], 0); }); R(g, '#f4b8a4', 3, 7, 2, 1); R(g, '#f4b8a4', 7, 4, 1, 1); },
  // 倒扣的舊鍋補漏
  rock(g) { ccL(g, (q) => { ddBall(q, 7, 6, 5.8, 3.4, ramp('#7c8290')); R(q, '#5c606c', 1, 7, 12, 1); R(q, '#a08048', 6, 1, 2, 2); }); R(g, '#c4c8d4', 4, 4, 3, 1); }
});
function ccSkFox(g) { R(g, '#ec8a40', 6, 5, 3, 2); R(g, '#ec8a40', 6, 4, 1, 1); R(g, '#ec8a40', 8, 4, 1, 1); }

/* ---------- 牆上的掛物 12×11 ---------- */
Object.assign(ZA_HANG, {
  foxm: (g) => ccL(g, (q) => { const T = ramp('#fbf4e8'); ddBall(q, 6, 6, 4.8, 4, T); R(q, T[2], 1, 1, 3, 4); R(q, T[2], 8, 1, 3, 4); R(q, '#e86a48', 2, 2, 1, 2); R(q, '#e86a48', 9, 2, 1, 2); R(q, OUT, 3, 5, 2, 1); R(q, OUT, 7, 5, 2, 1); R(q, '#e86a48', 5, 3, 2, 2); R(q, OUT, 5, 8, 2, 1); }),
  shells: (g) => { R(g, '#b48858', 0, 0, 12, 1); for (const [x, y, c] of [[1, 2, '#f4b0a0'], [5, 4, '#fff4e4'], [9, 2, '#a8d4e4'], [1, 7, '#fff4e4'], [9, 7, '#f4d090']]) { R(g, '#d8c4a4', x, 1, 1, y); ccL(g, (q) => { ddBall(q, x + 1, y + 1.4, 1.6, 1.5, ramp(c)); }); } },
  buoy: (g) => ccL(g, (q) => { ddBall(q, 6, 5.5, 5, 5, ramp('#f8f0e0')); for (const [x, y] of [[5, 0], [5, 9], [1, 4], [9, 4]]) R(q, '#e8604c', x, y, 2, 2); for (const [x, y, w, h] of [[4, 4, 4, 3], [5, 3, 2, 5]]) R(q, '#8a6448', x, y, w, h); }),
  osman: (g) => ccL(g, (q) => { for (const [x, y] of [[2, 3], [6, 2], [3, 6], [7, 6], [5, 8]]) { R(q, '#4e8c48', x, y, 3, 2); R(q, '#7cb85c', x, y, 2, 1); } for (const [x, y] of [[4, 4], [8, 4], [2, 5], [6, 5], [5, 7], [8, 8]]) R(q, '#ffc83c', x, y, 2, 2); R(q, '#e05a48', 5, 0, 2, 2); }),
  rings: (g) => { for (const [x, y] of [[3, 3.4], [9, 3.4], [6, 7.6]]) ccL(g, (q) => { ddBall(q, x, y, 2.9, 2.9, ramp('#4eae9e')); ddBall(q, x, y, 1.5, 1.5, ['#e8eee8', '#e8eee8', '#f4f8f4', '#ffffff', '#ffffff']); }); },
  lotust: (g) => ccL(g, (q) => { ddBox(q, 1, 1, 10, 9, ramp('#8cd0c4'), 1); for (const [x, y, w, h] of [[5, 2, 2, 6], [3, 4, 6, 3], [2, 5, 8, 1]]) R(q, '#fbfcf8', x, y, w, h); R(q, '#f4b8a8', 5, 5, 2, 1); }),
  lampf: (g) => { R(g, '#483a38', 0, 0, 12, 1); R(g, '#483a38', 6, 1, 1, 2); ccL(g, (q) => { const T = ramp('#f0a048'); ddBall(q, 5.4, 6, 4.4, 3, T); R(q, T[2], 9, 4, 2, 1); R(q, T[2], 9, 7, 2, 1); R(q, T[3], 9, 5, 1, 2); }); R(g, '#ffe8a0', 4, 5, 4, 2); R(g, OUT, 2, 5, 1, 1); },
  oar: (g) => { for (const s of [0, 1]) ccL(g, (q) => { for (let i = 0; i < 10; i++) { const x = s ? 1 + i : 10 - i; R(q, i < 3 ? '#c8a878' : '#a07850', x - (i < 3 ? 1 : 0), 10 - i, i < 3 ? 3 : 1, 1); } }); },
  silk: (g) => { ccL(g, (q) => { ddWeave(q, 0, 2, 12, 8, ramp('#d8b878')); }); for (const [x, y] of [[2, 3], [6, 3], [4, 6], [8, 6]]) { R(g, '#c8bca8', x, y + 1, 3, 1); R(g, '#fffaf0', x, y, 3, 1); } },
  wreath: (g) => ccL(g, (q) => { for (let i = 0; i < 9; i++) { const a = i * .7, x = 5 + Math.round(Math.cos(a) * 3.6), y = 5 + Math.round(Math.sin(a) * 3.6); R(q, i & 1 ? '#5c9c4c' : '#84bc5c', x, y, 2, 2); } R(q, '#e05a5a', 2, 7, 2, 2); R(q, '#e05a5a', 8, 7, 2, 2); R(q, '#c8405a', 5, 9, 2, 1); }),
  sunm: (g) => ccL(g, (q) => { const T = ramp('#f0b040'); for (const [x, y] of [[5, 0], [0, 5], [10, 5], [1, 1], [9, 1], [1, 9], [9, 9], [5, 9]]) R(q, T[2], x, y, 2, 2); ddBall(q, 6, 6, 3.8, 3.8, T); R(q, '#fff0b0', 4, 4, 2, 2); R(q, '#e8704c', 6, 7, 2, 1); }),
  bow: (g) => { ccL(g, (q) => { for (let j = 0; j < 11; j++) { const x = 8 - Math.round(Math.sqrt(Math.max(0, 30 - (j - 5) ** 2)) * .9); R(q, j === 5 ? '#d04838' : '#b87840', x + 1, j, 2, 1); } }); R(g, '#fff4dc', 9, 1, 1, 9); ccL(g, (q) => { R(q, '#d8b078', 2, 5, 8, 1); R(q, '#e4e8f0', 0, 5, 2, 1); }); },
  gear: (g) => ccL(g, (q) => { const T = ramp('#d8904c'), G1 = ramp('#7cb8a0'); for (const [x, y] of [[3, 0], [0, 3], [7, 3], [3, 7]]) R(q, T[2], x, y, 2, 2); ddBall(q, 4.4, 4.5, 3.6, 3.6, T); R(q, OUT, 4, 4, 1, 1); ddBall(q, 9, 8.4, 2.6, 2.6, G1); R(q, OUT, 9, 8, 1, 1); }),
  birdk: (g) => ccL(g, (q) => { for (const s of [0, 1]) { const X = (a, w) => (s ? 12 - a - w : a); R(q, '#e8d4a0', X(0, 5), 2, 5, 2); R(q, '#d0644c', X(1, 4), 4, 4, 2); } R(q, '#7cb8a0', 5, 1, 2, 7); R(q, '#d8904c', 5, 0, 2, 2); R(q, '#e8d4a0', 4, 8, 4, 2); }),
  bell: (g) => { R(g, '#7a5a40', 5, 0, 2, 2); ccL(g, (q) => { ddPot(q, 6, 1, [4, 5, 6, 6, 7, 9], ramp('#c89c4c')); R(q, '#8a6424', 5, 7, 2, 1); }); R(g, '#d04838', 5, 9, 2, 2); },
  beads: (g) => { for (let i = 0; i < 11; i++) { const a = i * Math.PI * 2 / 11; R(g, OUT, 5 + Math.round(Math.cos(a) * 4), 4 + Math.round(Math.sin(a) * 3.6), 3, 3); } for (let i = 0; i < 11; i++) { const a = i * Math.PI * 2 / 11, x = 5 + Math.round(Math.cos(a) * 4), y = 4 + Math.round(Math.sin(a) * 3.6); R(g, '#b06a44', x, y, 2, 2); R(g, '#e8a878', x, y, 1, 1); } R(g, '#e8b040', 5, 9, 2, 2); },
  shoe2: (g) => { for (const x of [3, 9]) { ccL(g, (q) => { ddBall(q, x, 5, 2.5, 4.8, ramp('#c89460')); }); for (let y = 2; y < 9; y += 2) R(g, '#f4e4c0', x - 1, y, 3, 1); R(g, '#8a5a3c', x, 1, 1, 8); } },
  harp: (g) => { for (const [x, y] of [[3, 0], [8, 0]]) ccL(g, (q) => { R(q, '#a8784c', x, 3, 1, 8); R(q, '#dcecf4', x - 1, 1, 3, 2); R(q, '#dcecf4', x, 0, 1, 1); }); R(g, '#f4e4c0', 1, 6, 10, 1); R(g, '#d8604c', 5, 7, 2, 2); },
  plume: (g) => { R(g, '#8a6c60', 1, 0, 10, 1); for (const [x, h, c] of [[1, 7, '#4c4a68'], [5, 9, '#4e6a84'], [9, 7, '#5c4a70']]) ccL(g, (q) => { const T = ramp(c); R(q, T[2], x, 1, 2, h); R(q, T[4], x, 2, 1, h - 3); R(q, T[1], x + 1, h, 1, 1); R(q, '#f4b840', x, 1, 2, 1); }); },
  honey: (g) => ccL(g, (q) => { ddBox(q, 1, 0, 10, 10, ramp('#f0a83c'), 2); for (const [x, y] of [[3, 2], [7, 2], [2, 5], [5, 5], [8, 5], [4, 8], [7, 8]]) { R(q, '#b06c24', x, y, 2, 1); R(q, '#ffd878', x, y + 1, 2, 1); } }),
  braz: (g) => { ccL(g, (q) => { ddBox(q, 2, 7, 8, 3, ramp('#eab040')); }); R(g, '#d8482c', 3, 3, 6, 4); R(g, '#f07838', 4, 1, 3, 6); R(g, '#ffc850', 4, 4, 4, 3); R(g, '#fff4c0', 5, 5, 2, 2); },
  ffan: (g) => ccL(g, (q) => { const P = [6, 10, 12, 12, 10, 6, 2]; P.forEach((w, j) => { for (let i = 0; i < w; i++) R(q, j === 1 ? '#f4c44c' : (i + 6 - (w >> 1)) % 3 === 0 ? '#a83428' : '#e0583c', 6 - (w >> 1) + i, j + 1, 1, 1); }); R(q, '#8a5434', 5, 8, 2, 3); }),
  eelp: (g) => ccL(g, (q) => { const T = ramp('#c4a860'); ddPot(q, 6, 1, [4, 6, 7, 8, 8, 8, 7, 6, 4], T); for (let y = 2; y < 9; y += 2) for (let x = 3 + (y & 2 ? 1 : 0); x < 10; x += 2) R(q, T[1], x, y, 1, 1); R(q, OUT, 5, 1, 2, 1); }),
  lotus: (g) => ccL(g, (q) => { ddBall(q, 6, 7.4, 5.6, 2.6, ramp('#5c9c4c')); ddBall(q, 6, 4, 2.4, 3, ramp('#f4a0b8')); R(q, '#f8bcd0', 2, 4, 2, 3); R(q, '#f8bcd0', 8, 4, 2, 3); R(q, '#fff0f4', 5, 2, 1, 3); }),
  salt: (g) => ccL(g, (q) => { ddSack(q, 6, 11, 9, 8, ramp('#e8dcc4'), '#7aa8c8'); }),
  jug: (g) => { R(g, '#7a5a40', 0, 0, 12, 1); for (const [x, c] of [[3, '#c0744a'], [9, '#8c9ca4']]) { R(g, '#d8b878', x, 1, 1, 2); ccL(g, (q) => { ddPot(q, x + .5, 3, [2, 3, 5, 5, 5, 3], ramp(c)); }); } }
});
Object.assign(ZA_HOUSE, {
  xikou: ['corn', 'garlic', 'hat', 'sheaf', 'chili'], qingqiu: ['foxm', 'fan', 'foxm', 'herb'], zhaoyao: ['shells', 'buoy', 'osman', 'net'], sanshen: ['rings', 'lotust', 'rings', 'herb'], heishui: ['lampf', 'net', 'oar', 'fish'], fusang: ['silk', 'wreath', 'hat'],
  ganyuan: ['sunm', 'bow', 'gourd'], qigong: ['gear', 'birdk', 'tool'], miaoqun: ['bell', 'beads', 'hat', 'bask'], danhu: ['shoe2', 'fish', 'pelt', 'antler'], hanyuan: ['harp', 'pelt', 'shoe2'], sanwei: ['plume', 'honey', 'beads'],
  yanzhou: ['braz', 'ffan', 'chili'], zhangze: ['eelp', 'lotus', 'net', 'herb'], xibei: ['salt', 'jug', 'chili', 'sheaf']
});

/* ---------- 外區自己的牆：不經過各圖的換色 ---------- */
const zfOn = () => !window.ZA_OFF && !window.ZF_OFF && !YJ_T[CUR_MAP] && !!ZF_M[CUR_MAP];
{ const M0 = yjMat; yjMat = function (base, tx, ty, p) {
  if (yjHomeHere(tx, ty)) return M0.apply(this, arguments); const b = zaBldAt(tx, ty);
  if (zfOn()) { const T = ZF_M[CUR_MAP], n = T.kind ? T.kind(b, base) : 'shop'; return T.wall[n]; }
  return CUR_MAP === 'wild' && b && /^hut/.test(b.id) && !window.ZA_OFF && !window.ZF_OFF ? ZF_M.wild.wall.hut : M0.apply(this, arguments);
}; }
// 青丘簷下的紅紙燈（燈光是 map_qingqiu.js 的，位置照舊）
function zfLamp(g) { R(g, OUT, 4, 0, 1, 2); ccL(g, (q) => { ddBall(q, 4.5, 5.4, 3.6, 3.2, ramp('#e0503c')); R(q, '#f4c860', 3, 2, 3, 1); R(q, '#f4c860', 3, 8, 3, 1); }); R(g, '#ffd878', 3, 4, 2, 3); R(g, '#f4c860', 4, 10, 1, 2); }
{ const D0 = drawWall; drawWall = function (g, type, sx, sy, tx, ty, southWall, win) { return zfOn() && type !== O.WALL_R && !yjHomeHere(tx, ty) ? void zfIn(() => { yjWall(g, type, sx, sy, tx, ty, southWall, win); if (CUR_MAP === 'qingqiu' && !southWall && type === O.WALL_H && qkEave(tx, ty)) g.drawImage(zaImg('zfl', 9, 12, zfLamp), sx + 4, sy + 3); }) : D0.apply(this, arguments); }; }
for (const n of ['zaEave', 'zaShade', 'zaStoves']) { const F0 = window[n]; window[n] = function (a) { return zfOn() ? zfIn(() => F0(a)) : F0(a); }; }

/* ---------- 沒有建築表的屋子：量出一間一間，畫牆的時候當成有表 ---------- */
// 牆圍起來、鋪著屋裡的地的，連門口一起算一間；露天的院子與場子不算
const ZF_YARDG = new Set(['ZZGRAVE', 'QG_COPPER'].map((n) => G[n]));
let ZF_VOB = null, ZF_VBIN = null;
function zfIn(fn) { const B0 = BIN; BIN = zfBin(); try { return fn(); } finally { BIN = B0; } }
function zfBin() {
  if (ZF_VOB === OB) return ZF_VBIN; ZF_VOB = OB; ZF_B = []; const V = ZF_VBIN = BIN.slice(), W = (x, y) => inb(x, y) && isWallObj(OB[K(x, y)]) && OB[K(x, y)] !== O.WALL_T, seen = new Uint8Array(MW * MH), L = [];
  // 門口：一兩格寬、兩邊是牆
  const gap = (x, y) => [[1, 0], [0, 1]].some(([a, b]) => { let i = 1, j = 1; while (i < 3 && !W(x - a * i, y - b * i)) i++; while (j < 3 && !W(x + a * j, y + b * j)) j++; return i + j <= 3 && W(x - a * i, y - b * i) && W(x + a * j, y + b * j); });
  for (let k0 = 0; k0 < MW * MH; k0++) {
    if (seen[k0] || BIN[k0] >= 0 || W(k0 % MW, k0 / MW | 0) || gap(k0 % MW, k0 / MW | 0)) continue; const q = [k0]; let open = 0, x0 = MW, y0 = MH, x1 = 0, y1 = 0; seen[k0] = 1;
    for (let i = 0; i < q.length; i++) { const k = q[i], x = k % MW, y = k / MW | 0; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); if (!x || !y || x === MW - 1 || y === MH - 1) open = 1; for (const [a, b] of DIRS) if (inb(x + a, y + b) && !seen[k + a + b * MW] && !W(x + a, y + b) && !gap(x + a, y + b)) { seen[k + a + b * MW] = 1; q.push(k + a + b * MW); } }
    if (!open && q.length > 8 && !ZF_YARDG.has(GR[q[q.length >> 1]])) L.push({ q, x: x0 - 1, y: y0 - 1, w: x1 - x0 + 3, h: y1 - y0 + 3 });
  }
  const add = (b) => { b.id = 'zf_h' + ZF_B.length; b.n = '屋'; b.doors = []; ZF_B.push(b); return ZF_B0 + ZF_B.length - 1; };
  // 圍著另一間屋的是院牆，不是屋
  for (const b of L) if (!L.some((c) => c !== b && c.x > b.x && c.y > b.y && c.x + c.w < b.x + b.w && c.y + c.h < b.y + b.h)) { const n = add(b); for (const k of b.q) V[k] = n; for (const k of b.q) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const p = k + i + j * MW, x = p % MW, y = p / MW | 0; if (V[p] < 0 && (W(x, y) || gap(x, y))) V[p] = n; } delete b.q; }
  // 整塊實心的（三身國封起來的庫房）：量出方方的一塊
  for (let y = 0; y < MH - 2; y++) for (let x = 0; x < MW - 2; x++) { const on = (a, b) => W(a, b) && V[K(a, b)] < 0; if (!on(x, y) || !on(x + 1, y) || !on(x, y + 1) || !on(x + 1, y + 1) || !on(x + 2, y + 2)) continue; let w = 0, h = 0; while (on(x + w, y)) w++; while (on(x, y + h)) h++; let full = 1; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (!on(x + i, y + j)) full = 0; if (!full) continue; const n = add({ x, y, w, h, solid: 1 }); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) V[K(x + i, y + j)] = n; }
  return V;
}
// 實心的那一塊：四面斜上去的石頂
{ const S0 = zaShape; zaShape = function (tx, ty) { const s = S0(tx, ty), b = zfOn() && zaBldAt(tx, ty); if (b && b.solid) s.solid = b; return s; }; }
{ const A0 = zaAt; zaAt = function (S, s, x, y, tx, ty) {
  const b = s.solid; if (!b) return A0(S, s, x, y, tx, ty); const wx = tx * 16 + x, wy = ty * 16 + y - 8;
  const D = [wy - (b.y * 16 - 8 - ZA_EN), (b.x + b.w) * 16 + ZA_EV - 1 - wx, (b.y + b.h - 1) * 16 + ZA_EN - 1 - wy, wx - (b.x * 16 - ZA_EV)], v = Math.min(...D), d = D.indexOf(v), top = Math.min(b.w, b.h) * 8 - 6; if (v < 0) return 0;
  if (v > top) return S.R[2]; if (v === top) return S.R[4]; const u = d & 1 ? wy : wx, q = ZA_MAT[S.m](v, u, S, d), k = S.dim[d]; return !q || k === 1 ? q : yjMul(q, k);
}; }
// 石牆的廟與水牢不掛漁網、斗笠
Object.assign(ZA_USE, { zfh_heishui: ['lampf', 'oar'], zfh_miaoqun: ['bell', 'beads'] });
{ const U0 = zaUse; zaUse = function (b) { return /^zf_/.test(b.id) ? (b.solid ? 'shop' : OB[K(b.x, b.y)] === O.WALL_S && ZA_USE['zfh_' + CUR_MAP] ? 'zfh_' + CUR_MAP : 'house') : /_b\d$|_xw$/.test(b.id) ? 'house' : U0(b); }; }
// 補丁照當地的料
{ const P0 = zaPatch; zaPatch = function (g, m, x, y, F) {
  if (!ZF_M[m] || YJ_T[m]) return P0.apply(this, arguments); if (/xikou|miaoqun|xibei/.test(m)) return P0(g, 'zhennan', x, y, F);
  R(g, F[1], x, y, 7, 5); R(g, F[3], x, y, 6, 4); R(g, F[4], x, y, 6, 1); if (/plank|log/.test(ZF_M[m].wall.shop.face[0])) for (const [a, b] of [[0, 1], [5, 1], [0, 3], [5, 3]]) R(g, F[0], x + a, y + b, 1, 1);
}; }
// 簷口垂下來的：藤葉、冰凌、鴉羽
{ const D0 = zaDrip; zaDrip = function (g, S, sx, y, tx, ty, o) {
  if (S.m === 'hide' || S.m === 'felt') return D0(g, { m: 'snow' }, sx, y, tx, ty, o); if (S.m !== 'vine' || o === O.DOOR || o === O.WIN_H || o === O.WIN_S) return D0.apply(this, arguments);
  for (let i = 2; i < 15; i += 5) { const n = h2(tx * 16 + i, ty, 10103) * 7 | 0; if (n < 2) continue; R(g, '#4a7c40', sx + i, y, 1, n); for (let j = 1; j < n; j += 2) { R(g, '#84bc58', sx + i - (j & 2 ? 2 : -1), y + j, 2, 1); } if (n > 5) R(g, '#f4a0b8', sx + i, y + n, 2, 1); }
}; }

// 終年積雪的地方，簷上不長苔、不落葉
{ const B0 = zaBit; zaBit = function () { if (!ZF_SNOW.has(zaMap())) B0.apply(this, arguments); }; }

/* ---------- 柵、欄、帳壁、冰磚牆：看鄰格接起來 ---------- */
// 兩座帳並排、兩道牆相貼：各走各的，不互相接
{ const M0 = zaFenceMask; zaFenceMask = function (x, y, k) {
  let m = M0(x, y, k); if (!ZF_FENCE[OB[k]]) return m;
  for (const [bit, a, b, run] of [[1, 0, -1, 10], [4, 0, 1, 10], [2, 1, 0, 5], [8, -1, 0, 5]]) { const n = k + a + b * MW; if ((m & bit) && (m & run) === run && ZF_FENCE[OB[n]] && (M0(x + a, y + b, n) & run) === run) m &= ~bit; }
  return m;
}; }
Object.assign(ZF_FENCE, { [O.ZZ_FENCE]: 'pale', [O.YZU_PALI]: 'pale', [O.FR_PALI]: 'pale', [O.QK_FENCE]: 'bam', [O.GY2_RAIL]: 'rail', [O.GY2_PEN]: 'wattle', [O.FR_STAKE]: 'spike', [O.BS3_RAIL]: 'iron', [O.ZX_IRON]: 'iron', [O.DH_ICEB]: 'iceb', [O.DH_HIDEW]: 'hidew', [O.FR_CANVAS]: 'tent', [O.FR_REDCROSS]: 'tent' });
{ const D0 = drawObj; drawObj = function (o, x, y, k, fr) { return ZF_FENCE[o] && !window.ZA_OFF && !window.ZF_OFF ? zaFencePut(o, x, y, k) : D0.apply(this, arguments); }; }
const ZF_FD = {
  // 斜斜往外戳的尖樁，壓在一根橫木上
  spike(g, m, v) { const W = ramp('#a0744a'); R(g, 'rgba(20,16,30,.22)', 0, 30, 16, 2); for (let i = 0; i < 3; i++) { const x = i * 5 + (v + i & 1), t = 9 + (h2(i, v, 48) * 5 | 0); ccL(g, (q) => { for (let y = t; y < 31; y++) { const d = Math.round((y - t) / 7); R(q, y < t + 4 ? '#f0cc90' : W[3], x + d + (y < t + 2 ? 1 : 0), y, 1, 1); if (y > t + 1) { R(q, y < t + 4 ? '#d8a868' : W[2], x + d + 1, y, 1, 1); R(q, W[1], x + d + 2, y, 1, 1); } } }); } R(g, OUT, m & 8 ? 0 : 1, 22, (m & 2 ? 16 : 15) - (m & 8 ? 0 : 1), 5); R(g, W[4], m & 8 ? 0 : 2, 23, 14 + (m & 2 ? 2 : 0) - (m & 8 ? 0 : 2), 1); R(g, W[2], m & 8 ? 0 : 2, 24, 14 + (m & 2 ? 2 : 0) - (m & 8 ? 0 : 2), 1); R(g, W[1], m & 8 ? 0 : 2, 25, 14 + (m & 2 ? 2 : 0) - (m & 8 ? 0 : 2), 1); for (const x of [4, 11]) { R(g, '#ecd08c', x, 22, 2, 4); R(g, '#b08a4c', x + 1, 24, 1, 2); } },
  // 鐵欄：兩道紅漆的橫檔、圓頭鐵條；轉角一根方柱
  iron(g, m, v) {
    const T = ramp('#868a9c'), B = ramp('#b04a3c'), U = m & 1, Rt = m & 2, D = m & 4, L = m & 8, hz = L || Rt || !(U || D), x0 = L || !hz ? 0 : 6, x1 = Rt || !hz ? 16 : 10;
    if (hz) { R(g, 'rgba(20,16,30,.22)', x0, 30, x1 - x0, 2); for (let x = 1; x < 16; x += 4) if (x >= x0 - 1 && x < x1) { R(g, OUT, x - 1, 10, 4, 21); R(g, T[3], x, 11, 1, 19); R(g, T[1], x + 1, 11, 1, 19); R(g, '#f0d070', x, 9, 2, 2); R(g, OUT, x, 8, 2, 1); } for (const y of [14, 26]) { R(g, OUT, x0, y - 1, x1 - x0, 4); R(g, B[4], x0, y, x1 - x0, 1); R(g, B[2], x0, y + 1, x1 - x0, 1); } }
    if (U || D) { const a = U ? 2 : 14, b = D ? 32 : 26; R(g, OUT, 5, a, 6, b - a); R(g, B[4], 6, a, 1, b - a); R(g, B[2], 7, a, 2, b - a); R(g, B[1], 9, a, 1, b - a); for (let y = 4; y < 30; y += 8) if (y > a && y < b - 3) { R(g, OUT, 6, y - 1, 4, 4); R(g, T[4], 7, y, 2, 1); R(g, T[2], 7, y + 1, 2, 1); } }
    if (!(L && Rt && !U && !D) && !(U && D && !L && !Rt)) { ccL(g, (q) => { ccCyl(q, 5, 10, 6, 21, T); }); ccL(g, (q) => { ddBall(q, 8, 8, 3.4, 3, ramp('#f0c050')); }); }
  },
  // 冰磚牆：雪壓頂、圓角的冰磚
  iceb(g, m, v) {
    const T = ['#5a90b4', '#86b8d4', '#aed6e8', '#d0ecf8', '#ffffff'], D = m & 4, L = m & 8, Rt = m & 2, x0 = L ? 0 : 1, x1 = Rt ? 16 : 15, w = x1 - x0;
    if (!D) { R(g, 'rgba(20,34,52,.25)', 0, 30, 16, 2); R(g, T[0], x0, 12, w, 19); for (let r = 0; r < 3; r++) for (let i = -1; i < 2; i++) { const a = Math.max(x0, i * 10 + (r & 1 ? 5 : 0) + 1), b = Math.min(x1, i * 10 + (r & 1 ? 5 : 0) + 10), y = 13 + r * 6; if (b - a < 2) continue; R(g, T[2], a, y, b - a, 5); R(g, T[3], a, y, b - a, 1); R(g, T[1], a, y + 4, b - a, 1); if (h2(r * 3 + i, v, 49) > .4) { R(g, T[4], a + 1, y + 1, 2, 1); R(g, T[4], a + 1, y + 2, 1, 1); } } if (!L) R(g, OUT, 0, 8, 1, 23); if (!Rt) R(g, OUT, 15, 8, 1, 23); R(g, OUT, x0, 31, w, 1); }
    if (D) { R(g, T[0], x0, 6, w, 26); for (let r = 0; r < 4; r++) { const y = (r * 8 + 2) & 31; for (const x of [x0, x1 - 4]) { R(g, T[2], x, y, 4, 7); R(g, T[3], x, y, 4, 1); R(g, T[1], x, y + 6, 4, 1); } } }
    if (D) { const a = x0 + (L ? 0 : 3), b = x1 - (Rt ? 0 : 3), y0 = m & 1 ? 0 : 6; R(g, '#a8c4dc', b, y0 + 1, Rt ? 0 : 1, 31 - y0); for (let y = y0; y < 32; y++) { const o = yjWave(y & 15, 3, 1) & 1; R(g, '#f2f7fb', a + (L ? 0 : o), y, b - a - (L ? 0 : o), 1); } R(g, '#ffffff', a + 2, y0, 4, 32 - y0); for (let i = 0; i < 3; i++) R(g, '#d4e4f0', 5 + (h2(i, v, 51) * 5 | 0), 9 + i * 7, 3, 1); if (!L) R(g, '#5a86aa', 0, y0, 1, 32 - y0); if (!Rt) R(g, '#5a86aa', 15, y0, 1, 32 - y0); if (!(m & 1)) R(g, '#7e96b4', x0, 5, w, 1); return; }
    const h = 6; R(g, '#a8c4dc', x0, 7, w, h + 2); R(g, '#f2f7fb', x0, 6, w, h + 1); R(g, '#ffffff', x0 + 1, 6, w - 3, 2); if (!(m & 1)) R(g, '#7e96b4', x0, 5, w, 1); if (!L) R(g, '#7e96b4', 0, 6, 1, h + 2); if (!Rt) { R(g, '#7e96b4', 15, 6, 1, h + 2); R(g, '#c8dcec', 14, 7, 1, h); }
    for (let x = 1 + (v & 1); x < 15; x += 3) { const n = h2(x, v, 50) * 5 | 0; if (n) { R(g, '#d8f0fa', x, 14, 2, n); R(g, '#ffffff', x, 14, 1, n - 1); } }
  },
  // 獸皮棚牆：掛在木架上、一張張縫起來的皮
  hidew(g, m, v) { const T = ramp(v & 1 ? '#c89a6c' : '#a8886c'); R(g, 'rgba(20,34,52,.25)', 0, 30, 16, 2); ccL(g, (q) => { R(q, T[2], 1, 12, 14, 15); for (let x = 1; x < 15; x += 2) R(q, T[2], x, 27, 1, 2); R(q, T[3], 2, 13, 4, 12); R(q, T[1], 12, 13, 3, 14); R(q, T[1], 6, 18, 4, 3); R(q, '#fff0d8', 3, 25, 9, 2); }); for (let y = 14; y < 26; y += 4) { R(g, '#fff0d8', 0, y, 2, 1); R(g, '#fff0d8', 14, y, 2, 1); } ccL(g, (q) => { ccLog(q, 0, 9, 16, 3, ramp('#94684a')); }); if (!(m & 8)) ccL(g, (q) => { ccCyl(q, 1, 7, 3, 24, ramp('#94684a')); }); if (!(m & 2)) ccL(g, (q) => { ccCyl(q, 12, 7, 3, 24, ramp('#94684a')); }); R(g, '#f2f7fb', 0, 7, 16, 2); R(g, '#ffffff', 2, 6, 8, 1); R(g, '#bccfe2', 0, 9, 16, 1); },
  // 帳壁（寬 32，兩邊留給拉繩）：捲起的帳頂、紅牙邊、縫線與補丁；轉角一根旗柱，繩子往外拉
  tent(g, m, v, cross) {
    const C = ['#a88c68', '#ccb48c', '#e8d8b4', '#f6ead0', '#fffaec'], U = m & 1, Rt = m & 2, D = m & 4, L = m & 8, hz = L || Rt || !(U || D), a = L ? 8 : 10, b = Rt ? 24 : 22, Rd = ramp('#d0503c');
    const peg = (s) => { const X = (x) => (s > 0 ? x : 31 - x); for (let i = 0; i < 12; i++) { const x = X(22 + Math.round(i * .7)); R(g, OUT, x, 16 + i, 1, 1); R(g, '#e8cc8c', x, 15 + i, 1, 1); } ccL(g, (q) => { R(q, '#b07c4c', X(30), 26, 1, 5); }); };
    if (hz) {
      R(g, 'rgba(20,16,30,.25)', a, 30, b - a, 2); R(g, OUT, a - (L ? 0 : 1), 11, b - a + (L ? 0 : 1) + (Rt ? 0 : 1), 21);
      R(g, C[2], a, 18, b - a, 13); for (let x = a; x < b; x++) { const i = (x + 2) % 6; if (i === 0) R(g, C[1], x, 21, 1, 10); if (i === 1) R(g, C[4], x, 21, 1, 9); if (i === 5) R(g, C[1], x, 25, 1, 6); }
      R(g, C[1], a, 30, b - a, 1); for (let x = a + 1; x < b; x += 3) R(g, '#b07c5c', x, 28, 2, 1);
      R(g, C[4], a, 12, b - a, 2); R(g, C[3], a, 14, b - a, 2); R(g, C[2], a, 16, b - a, 1); R(g, C[1], a, 17, b - a, 1); for (let x = a; x < b; x++) if (((x - 8) & 7) === 7) R(g, C[1], x, 12, 1, 5);
      for (let x = a; x < b; x++) { const i = (x - 8) & 3, w = (x - 8) & 4 ? 0 : 1; R(g, OUT, x, 18, 1, i === 0 || i === 3 ? 3 : 4); R(g, w ? Rd[i === 3 ? 1 : 2] : C[4], x, 18, 1, i === 0 || i === 3 ? 2 : 3); if (w) R(g, Rd[4], x, 18, 1, 1); }
      if (cross) { ccL(g, (q) => { ddBox(q, 11, 20, 10, 9, ['#d8ccc0', '#e8dcd0', '#fffaf0', '#ffffff', '#ffffff'], 1); }); R(g, Rd[2], 15, 21, 2, 6); R(g, Rd[2], 13, 23, 6, 2); R(g, Rd[4], 15, 21, 1, 2); }
      else if (v === 1 || v === 4) { const T = ramp(v === 1 ? '#7c9cb8' : '#c89c68'), x = v === 1 ? 11 : 14; R(g, T[1], x, 22, 7, 5); R(g, T[3], x, 22, 6, 4); for (let i = 0; i < 7; i += 2) { R(g, '#fff8e0', x + i, 21, 1, 1); R(g, '#fff8e0', x + i, 27, 1, 1); } }
    }
    if ((U || D) && !(U && hz && !D)) {
      const y0 = hz ? 12 : U ? 0 : 7, y1 = D ? 32 : 28; R(g, OUT, 10, y0, 12, y1 - y0); for (const [x, c] of [[11, 2], [12, 3], [13, 3], [14, 4], [15, 4], [16, 3], [17, 3], [18, 2], [19, 2], [20, 1]]) R(g, C[c], x, y0, 1, y1 - y0);
      for (let y = y0; y < y1; y++) { if (((y + 8) & 7) === 7) R(g, C[1], 13, y, 6, 1); if (((y + 8) & 7) < 4) { R(g, Rd[2], 11, y, 2, 1); R(g, Rd[2], 19, y, 2, 1); if (((y + 8) & 7) === 0) { R(g, Rd[4], 11, y, 2, 1); R(g, Rd[4], 19, y, 2, 1); } } } if (!D) R(g, OUT, 10, y1, 12, 1);
      if (cross) { ccL(g, (q) => { ddBox(q, 11, 14, 10, 10, ['#d8ccc0', '#e8dcd0', '#fffaf0', '#ffffff', '#ffffff'], 1); }); R(g, Rd[2], 15, 16, 2, 6); R(g, Rd[2], 13, 18, 6, 2); }
    }
    if (hz && !(L && Rt)) { ccL(g, (q) => { ccCyl(q, 14, 7, 3, D ? 11 : 23, ramp('#a87448')); ddBall(q, 15.5, 7, 2.4, 2, ramp('#f0c050')); }); if (U || D) peg(L ? 1 : -1); }
  }
};
// 柵上另外加的：瘴澤的藤、炎州的金頭、營柵的小紅旗、青丘的紅葉
const ZF_TRIM = {
  zhangze(g, m, v) { if (!(m & 10)) return; for (let x = m & 8 ? 0 : 4; x < (m & 2 ? 16 : 13); x++) { const y = 21 + Math.round(Math.sin(x * Math.PI / 8 + (v & 1) * 3.14) * 2); R(g, '#38683c', x, y, 1, 2); R(g, '#64a04c', x, y, 1, 1); } for (const [x, y] of v % 3 ? [[2, 18], [10, 23]] : [[5, 23], [12, 17]]) { R(g, '#38683c', x, y + 1, 4, 2); R(g, '#84bc58', x, y, 4, 2); R(g, '#c0e078', x, y, 2, 1); } if (v === 2) { R(g, '#f4a0b8', 7, 19, 3, 2); R(g, '#fff0f4', 8, 19, 1, 1); } },
  yanzhou(g, m, v) { if (!(m & 10)) return; const a = m & 8 ? 0 : 5, b = m & 2 ? 16 : 11; for (const y of [19, 26]) R(g, '#eab040', a, y, b - a, 1); for (const x of [6, 9]) { R(g, '#ffe08c', x, 19, 2, 1); } },
  // 營柵：一根根削尖的粗樁，高高低低，兩道麻繩
  front(g, m, v) {
    const W = ramp('#a87448');
    if (!(m & 10)) {
      R(g, OUT, 2, m & 1 ? 0 : 10, 11, m & 1 ? 32 : 22);
      for (let y = m & 1 ? 0 : 8; y < 32; y += 8) for (const [x, d] of [[3, 0], [8, 3]]) { const t = y + d, e = Math.min(32, t + 11); if (t > 29) continue; R(g, OUT, x, t, 5, 2); R(g, '#ffe4b0', x + 1, t, 2, 1); R(g, '#f0cc90', x, t + 1, 4, 1); R(g, W[4], x, t + 2, 1, e - t - 2); R(g, W[3], x + 1, t + 2, 2, e - t - 2); R(g, W[2], x + 3, t + 2, 1, e - t - 2); if (zaSnowy()) { R(g, '#f4f8fc', x, t, 4, 1); R(g, '#c2d2e4', x + 1, t + 1, 2, 1); } }
      for (let x = 3; x < 12; x++) { R(g, x & 1 ? '#f0d898' : '#c8a058', x, 26, 1, 1); R(g, x & 1 ? '#c8a058' : '#a07c44', x, 27, 1, 1); }
      if (v === 3) ccL(g, (q) => { ddBox(q, 3, 14, 9, 5, ramp('#d0503c'), 1); R(q, '#f4d060', 7, 16, 2, 2); });
      return;
    }
    const x0 = m & 8 ? 0 : 5, x1 = m & 2 ? 16 : 11;
    for (let i = 0; i < 4; i++) { const x = i * 4, t = 8 + (h2(i, v, 52) * 5 | 0); if (x < x0 || x >= x1) continue; R(g, OUT, x, t + 3, 4, 28 - t); R(g, OUT, x, t - 1, 3, 4); R(g, OUT, x + 1, t - 2, 1, 1); R(g, '#ffe4b0', x + 1, t - 1, 1, 1); R(g, '#f0cc90', x, t + 1, 3, 2); R(g, '#f0cc90', x + 1, t, 1, 1); R(g, W[4], x, t + 3, 1, 27 - t); R(g, W[3], x + 1, t + 3, 1, 27 - t); R(g, W[2], x + 2, t + 3, 1, 27 - t); R(g, OUT, x + 3, t + 1, 1, 30 - t); if (h2(i, v, 53) > .7) R(g, W[1], x + 1, 21, 1, 2); }
    for (const y of [17, 25]) { R(g, '#5c4030', x0, y + 2, x1 - x0, 1); for (let x = x0; x < x1; x++) { R(g, x & 1 ? '#f0d898' : '#c8a058', x, y, 1, 1); R(g, x & 1 ? '#c8a058' : '#a07c44', x, y + 1, 1, 1); } }
    if (zaSnowy()) snowCap(g.canvas, 11);
    if (v !== 3 || (m & 10) !== 10) return; ccL(g, (q) => { ccCyl(q, 7, 1, 2, 16, ramp('#a87448')); }); ccL(g, (q) => { R(q, '#d0503c', 9, 2, 6, 5); R(q, '#f08068', 9, 2, 6, 1); R(q, '#f4d060', 11, 4, 2, 2); });
  },
  qingqiu(g, m, v) { if (v % 3 !== 1 || !(m & 10)) return; for (const [x, y] of [[3, 17], [10, 21]]) { R(g, '#a83c2c', x, y + 1, 4, 2); R(g, '#e8683c', x, y, 4, 2); R(g, '#f8b050', x + 1, y - 1, 2, 2); } }
};
ZF_TRIM.kunlun = ZF_TRIM.front;
{ const F0 = zaFenceImg; zaFenceImg = function (o, m, v, k) {
  // 營柵：地圖上標了門柱的那幾格才掛旗
  if (o === O.FR_PALI && k !== undefined) v = OVAR[k] === 1 ? 3 : v % 3;
  const kind = ZF_FENCE[o], town = zaMap(), D = kind && ZF_FD[kind]; if (D) return zaImg(['ZF', o, m, v].join(), kind === 'tent' ? 32 : 16, 32, (g) => { D(g, m, v, o === O.FR_REDCROSS); if (kind !== 'iceb' && kind !== 'hidew' && zaSnowy()) snowCap(g.canvas, 9); });
  const im = F0(o, m, v), T = kind && ZF_TRIM[town]; return T ? zaImg(['ZT', o, town, m, v].join(), 16, 32, (g) => { g.drawImage(im, 0, 0); T(g, m, v); }) : im;
}; }
