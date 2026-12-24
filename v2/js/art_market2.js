'use strict';
/* V2-8V 市集第二輪的畫：告示牌、添的燈、自己的攤子；捐修疊在畫面上的棚飾與鋪面；夜市的燈串、暖光、熱氣。規則在 market2.js。
 * 接 art_market.js（攤子 32×46、站兩格寬，棚頂在攤位那格往上 30 像素）與 art_prop2.js 的零件；光從左上，外框照 ccL。 */
Object.assign(O, { XV_BOARD: 8700, XV_LAMP: 8701, XV_MY: 8702 });
ODEF[O.XV_BOARD] = { n: '市集告示牌', b: true, s: false, l: 0, t: '市集的牌子，寫著哪天趕集。' };
ODEF[O.XV_LAMP] = { n: '市集的燈', b: true, s: false, l: 0, t: '鎮上湊錢添的燈，天一黑就點上。' };   // 光由 market2.js 照時辰放進 LIGHTS
ODEF[O.XV_MY] = { n: '你的攤子', b: true, s: false, l: 0, t: '租來的攤位，擺你自己的貨。' };
const XV_STONE = ['#c49a80', '#98a2b4', '#d8bc8c', '#a4aebe', '#b4bcaa', '#d6b898'].map(ramp);   // 六個鎮鋪面的石色
const XV_LC = ['#ff8a4a', '#ffd05a', '#ff6a5a', '#ffb45a'];
{
  const board = (g) => ddBoard(g, DDT.wb, 5, 14, 28, (g) => {
    ddPaper(g, 2, 8, 6, 9, 0); R(g, '#d8442e', 3, 11, 3, 1); R(g, '#d8442e', 3, 14, 3, 1); R(g, '#d8442e', 2, 12, 1, 2); R(g, '#d8442e', 6, 12, 1, 2);   // 圈起來的日子
    ddPaper(g, 9, 9, 5, 7, 0, DDT.yl); ccL(g, (q) => { ddBall(q, 11.5, 12.5, 2, 2, DDT.br); }); R(g, DDT.br[0], 11, 12, 1, 1);   // 銅錢：收捐款
  }, CCT.rd);
  board.sn = 0; defObj(O.XV_BOARD, 16, 32, 1, 1, (g) => { board(g); if (SEASON === 3) snowCap(g.canvas, 8700); }); OBJSPR[O.XV_BOARD].oy = -16;
  const lamp = (g, v, f) => {
    ddPostLamp(g, 36, v >= 4 ? XAM_BM : v === 1 || v === 3 ? CCT.dk : DDT.wb, (g) => {
      ccL(g, (q) => { R(q, DDT.wb[3], 3, 8, 10, 1); R(q, DDT.wb[1], 3, 9, 10, 1); });
      ddLantern(g, 4, 11, 7, 7, CCT.rd, f); ddLantern(g, 12, 11, 7, 7, v & 1 ? DDT.yl : DDT.og, f + 2);
      ccL(g, (q) => { ddBall(q, 8, 6, 2, 2, DDT.br); });
    });
    if (SEASON === 3) snowCap(g.canvas, 8701);
  };
  lamp.ms = 380; lamp.sn = 1; defObj(O.XV_LAMP, 16, 36, 6, 4, lamp);
  const my = (g, t) => {
    ccSh(g, 0, 42, 32); ccL(g, (q) => { xamPost(q, t); xamFront(q, t); });
    const [c, a] = mkc(XAM_W, XAM_H); xamAwn(a, t, 1); if (SEASON === 3 && t !== 3) snowCap(c, 8702); g.drawImage(c, 0, 0);
    ccL(g, (q) => { R(q, DDT.pk[2], 25, 12, 5, 7); R(q, DDT.pk[4], 25, 12, 5, 1); R(q, DDT.pk[1], 29, 13, 1, 6); });   // 右上掛一面小布招，認得出是自己的
    R(g, '#fff4e0', 26, 14, 3, 1); R(g, '#fff4e0', 27, 13, 1, 4);
  };
  my.sn = 1; defObj(O.XV_MY, XAM_W, XAM_H, 6, 1, my); OBJSPR[O.XV_MY].ox = 0;
}

/* ---------- 修棚：疊在棚上的三級（一級新花邊、二級再掛小彩旗、三級再加金脊與綵球） ---------- */
const XV_TR = {};
function xvTrim(t, lv) {
  const key = t * 4 + lv; if (XV_TR[key]) return XV_TR[key];
  const [c, g] = mkc(34, 22), A = [DDT.tl, DDT.og, DDT.pk, DDT.og, DDT.pk, DDT.bl][t], F = [DDT.yl, DDT.pk, DDT.gn, DDT.og, DDT.bl];
  ccL(g, (q) => { for (let i = 0; i < 8; i++) { R(q, A[3], 1 + i * 4, 12, 4, 3); R(q, A[2], 1 + i * 4, 15, 4, 1); R(q, A[2], 2 + i * 4, 16, 2, 1); R(q, '#fff4e0', 2 + i * 4, 13, 2, 1); } R(q, DDT.br[4], 1, 12, 32, 1); });
  if (lv > 1) ccL(g, (q) => { for (let i = 0; i < 5; i++) { const x = 2 + i * 6, T = F[(i + t) % 5], y = 6 + (i === 1 || i === 3 ? 1 : i === 2 ? 2 : 0); for (let j = 0; j < 4; j++) R(q, T[j ? 2 : 4], x + (j >> 1), y + j, 5 - (j >> 1) * 2, 1); } });
  if (lv > 2) { ccL(g, (q) => { ddBox(q, 2, 2, 30, 3, DDT.br, 1); R(q, '#fff0b0', 4, 2, 9, 1); }); for (const x of [3, 31]) ccL(g, (q) => { ddBall(q, x, 4, 2.6, 2.6, CCT.rd); R(q, DDT.yl[3], x - 1, 7, 2, 3); }); }
  return (XV_TR[key] = c);
}

/* ---------- 鋪路：一整片錯縫的圓角石板，底下露出原本的地（一鎮一張，級數、季節變了才重畫） ---------- */
function xvPave(W, H, on, t) {   // on(cx, cy)：這一格鋪不鋪；W、H 幾格
  const [c, g] = mkc(W * 16, H * 16), T = XV_STONE[t], at = (px, py) => on(Math.floor(px / 16), Math.floor(py / 16));
  for (let r = 0; r * 6 < H * 16; r++) for (let i = -1; i * 9 < W * 16; i++) {
    const n = h2(i, r, 611 + t), w = 8, x = i * 9 + (r % 2 ? 4 : 0), y = r * 6; if (!at(x + 4, y + 2)) continue;
    const out = [[x, y], [x + w - 1, y], [x, y + 4], [x + w - 1, y + 4]].filter(q => !at(...q)).length; if (out && n < .55) continue;   // 邊上缺幾塊，不是刀切的
    const k = n < .2 ? 1 : n > .82 ? 3 : 2;
    R(g, 'rgba(40,30,50,.3)', x + 1, y + 5, w - 1, 1); R(g, T[k], x + 1, y, w - 2, 5); R(g, T[k], x, y + 1, w, 3); R(g, T[Math.min(4, k + 1)], x + 1, y, w - 3, 1); R(g, T[k - 1], x + 1, y + 4, w - 2, 1);
    if (SEASON === 3 && h2(i, r, 77) < .5) R(g, '#f2f7fa', x + 1, y, 3 + (n * 4 | 0), 2);
  }
  return c;
}

/* ---------- 夜市：燈串、光暈、熱氣（畫在光影之後，才亮得起來） ---------- */
let XV_GL = null;
const xvGlow = () => { if (XV_GL) return XV_GL; const [c, g] = mkc(28, 28), r = g.createRadialGradient(14, 14, 0, 14, 14, 14); r.addColorStop(0, 'rgba(255,190,100,.55)'); r.addColorStop(1, 'rgba(255,160,70,0)'); g.fillStyle = r; g.fillRect(0, 0, 28, 28); return (XV_GL = c); };
const XV_LN = {};
function xvLan(i, f) { const k = i * 2 + f; if (XV_LN[k]) return XV_LN[k]; const [c, g] = mkc(7, 9), col = XV_LC[i]; ccL(g, (q) => { R(q, col, 2, 1, 3, 5); R(q, col, 1, 2, 5, 3); }); R(g, f ? '#fff6d0' : '#ffeaa8', 2, 2, 2, 2); R(g, '#e8b850', 3, 6, 1, 2); return (XV_LN[k] = c); }
// 兩點間垂下來的一串：a、b 是世界像素；繩子先畫成一張留著，燈籠每格貼上去
function xvRope(a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), n = Math.max(2, Math.round(L)), sag = Math.min(12, L * .13), q = (u) => [Math.round(a[0] + dx * u), Math.round(a[1] + dy * u + Math.sin(u * Math.PI) * sag)];
  const ps = [...Array(n + 1)].map((_, i) => q(i / n)), x = Math.min(...ps.map(o => o[0])), y = Math.min(...ps.map(o => o[1])), [c, g] = mkc(Math.max(...ps.map(o => o[0])) - x + 1, Math.max(...ps.map(o => o[1])) - y + 1);
  for (const o of ps) R(g, '#4a3440', o[0] - x, o[1] - y, 1, 1);
  const m = Math.max(2, Math.round(L / 15)); return { a, b, x, y, c, lan: [...Array(m - 1)].map((_, i) => q((i + 1) / m)) };
}
function xvString(r, now, vis) {
  if (!vis(r.a) && !vis(r.b)) return; const G0 = xvGlow(); vg.drawImage(r.c, r.x - camx, r.y - camy);
  vg.globalCompositeOperation = 'lighter'; for (const [x, y] of r.lan) vg.drawImage(G0, x - 14 - camx, y - 9 - camy); vg.globalCompositeOperation = 'source-over';
  r.lan.forEach(([x, y], i) => vg.drawImage(xvLan((i + 1) % 4, ((now / 500 + i * 1.7) | 0) & 1), x - 3 - camx, y - camy));
}
// 攤子棚簷下一排小燈
function xvBulbs(x, y, now, w = 32, sl = 0) {   // w 掛多寬、sl 右邊比左邊低多少（art_stall2.js 的 YI_AT）
  const n = Math.round(w / 6);
  const G0 = xvGlow(); vg.globalCompositeOperation = 'lighter'; vg.drawImage(G0, x + (w >> 1) - 14, y - 2 + sl / 2); vg.globalCompositeOperation = 'source-over';
  for (let i = 0; i < n; i++) { const X = x + 3 + i * 6, Y = y + (i === 0 || i === n - 1 ? 0 : 1) + Math.round(sl * i / n); R(vg, OUT, X - 1, Y - 1, 4, 4); R(vg, ((now / 420 | 0) + i) % 5 ? XV_LC[i % 4] : '#fff0b8', X, Y, 2, 2); R(vg, '#fff6d8', X, Y, 1, 1); }
}
const XV_PUFF = [2, 3, 4, 5].map(r => { const [c, g] = mkc(r * 2, r * 2); for (let y = 0; y < r * 2; y++) for (let x = 0; x < r * 2; x++) if ((x + .5 - r) ** 2 + (y + .5 - r) ** 2 <= r * r) R(g, y < r ? '#fff4e2' : '#f4dcc4', x, y, 1, 1); return c; });
function xvSteam(x, y, now, s) {
  for (let i = 0; i < 4; i++) { const u = (now / 2600 + i / 4 + s) % 1, c = XV_PUFF[Math.min(3, u * 4 | 0)]; vg.globalAlpha = .5 * (1 - u); vg.drawImage(c, Math.round(x + Math.sin(u * 5 + s * 9 + i) * 3) - (c.width >> 1), Math.round(y - u * 26)); }
  vg.globalAlpha = 1;
}
