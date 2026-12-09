'use strict';
/* V2-KD 禁術的畫面：霧焚（紅霧捲過全場）、斷霧掌（掌上聚霧、一道打過去）、還魂霧（身上往上冒霧）；首領狂怒（泛紅光、頭上「怒」）；
 * 人物圖上的代價：白髮（禁術加過歲數、或 50 歲以後）、手發黑／抬不起／垂著（斷霧掌）。規則在 forbid.js。
 * 畫在 foeRings（mist.js）之後：那時地圖已經貼到畫面上，座標是螢幕像素。 */
const WU_FX = [], WU_FX_MS = { wufen: 1500, duanwu: 1100, huanhun: 1400 };
const wuHash = (i, s) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
function wuFx(id, tgt) { WU_FX.push({ id, t0: performance.now(), tx: tgt ? tgt.x : P.x, ty: tgt ? tgt.y : P.y }); }
const wuScr = (x, y) => [(x * 16 + 8 - camx) * zoom, (y * 16 + 8 - camy) * zoom];
function wuBlob(x, y, r, col, a) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`);
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
function wuFxDraw(now) {
  for (let i = WU_FX.length - 1; i >= 0; i--) {
    const f = WU_FX[i], t = (now - f.t0) / WU_FX_MS[f.id]; if (t >= 1) { WU_FX.splice(i, 1); continue; }
    const pp = rpos(P, now), [px, py] = wuScr(pp[0], pp[1]), W = cv.width, H = cv.height, fade = Math.sin(Math.PI * t);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    if (f.id === 'wufen') {   // 一整片紅霧從你身後往前捲過整個畫面
      ctx.globalCompositeOperation = 'source-over';   // 霧本身用蓋的，疊太多層 lighter 會燒成白色
      const fx = -W * .25 + Math.min(1, t / .65) * W * 1.5, lg = ctx.createLinearGradient(fx - W * .45, 0, fx, 0);   // 底色跟著霧的前緣捲過去，前緣淡出，不是一整片方的一下蓋上
      lg.addColorStop(0, `rgba(150,10,30,${.42 * fade})`); lg.addColorStop(1, 'rgba(150,10,30,0)'); ctx.fillStyle = lg; ctx.fillRect(0, 0, W, H);
      for (let k = 0; k < 56; k++) {
        const lag = wuHash(k, 1) * .35, u = (t - lag) / .65; if (u <= 0 || u >= 1.2) continue;
        const x = -W * .25 + u * W * 1.5 + (wuHash(k, 2) - .5) * W * .2, y = wuHash(k, 3) * H + Math.sin(u * 6 + k) * 30;
        wuBlob(x, y, (110 + wuHash(k, 4) * 150) * (zoom / 3), k % 3 ? '200,30,50' : '240,90,80', .38 * Math.min(1, 1.2 - u));
      }
      wuBlob(px, py, 70 * zoom / 3 * (1 + t), '255,60,80', .5 * fade);
    } else if (f.id === 'duanwu') {   // 前半：霧往右掌聚成一團；後半：一道紅光打到對方身上炸開
      const [tx, ty] = wuScr(f.tx, f.ty), hx = px + 4 * zoom, hy = py + 4 * zoom;
      if (t < .5) {
        const u = t / .5;
        for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2 + u * 5, d = (1 - u) * 34 * zoom / 3 + 4; wuBlob(hx + Math.cos(a) * d, hy + Math.sin(a) * d * .7, 9 * zoom / 3, '230,50,90', .55); }
        wuBlob(hx, hy, (8 + u * 14) * zoom / 3, '255,90,120', .8);
      } else {
        const u = (t - .5) / .5, s = Math.min(1, u * 3), ex = hx + (tx - hx) * s, ey = hy + (ty - hy) * s;
        ctx.strokeStyle = `rgba(255,70,110,${.9 * (1 - u)})`; ctx.lineWidth = 6 * zoom / 3; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(ex, ey); ctx.stroke();
        wuBlob(ex, ey, (14 + u * 40) * zoom / 3, '255,60,90', .85 * (1 - u));
        for (let k = 0; k < 10; k++) { const a = wuHash(k, 7) * Math.PI * 2, d = u * 40 * zoom / 3; wuBlob(tx + Math.cos(a) * d, ty + Math.sin(a) * d, 6 * zoom / 3, '255,140,150', .6 * (1 - u)); }
      }
    } else {   // 還魂霧：從身上一縷一縷往上冒，淡紅帶白
      for (let k = 0; k < 40; k++) {
        const u = (t * 1.4 + wuHash(k, 5)) % 1, x = px + (wuHash(k, 6) - .5) * 9 * zoom + Math.sin(u * 5 + k) * 3 * zoom, y = py + 5 * zoom - u * 34 * zoom;
        wuBlob(x, y, (3 + u * 6) * zoom, k % 2 ? '200,50,80' : '230,190,205', .55 * (1 - u) * fade + .05);
      }
      wuBlob(px, py, 14 * zoom, '255,90,120', .3 * fade);
    }
    ctx.restore();
  }
}
// 首領狂怒：腳下一圈脈動的紅光，頭上一個「怒」
function wuRageDraw(now) {
  const dn = !outdoors();
  for (const e of S.ents) {
    if (!e.rage || e.dead || (dn && !VIS[K(e.x, e.y)])) continue;
    const p = rpos(e, now), [x, y] = wuScr(p[0], p[1]); if (x < -60 || y < -60 || x > cv.width + 60 || y > cv.height + 60) continue;
    const pu = .5 + .5 * Math.sin(now / 160);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; wuBlob(x, y, (16 + pu * 4) * zoom, '255,40,30', .35 + .2 * pu); ctx.restore();
    ctx.font = `bold ${Math.round(6 * zoom)}px sans-serif`; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = '#2a0808'; ctx.fillStyle = '#ff4a3a';
    ctx.strokeText('怒', x + 7 * zoom, y - 9 * zoom); ctx.fillText('怒', x + 7 * zoom, y - 9 * zoom);
  }
}
{ const F0 = foeRings; foeRings = function (now) { F0(now); if (!S) return; wuRageDraw(now); if (WU_FX.length) wuFxDraw(now); }; }

/* ---------- 人物圖：白髮、手 ---------- */
const WU_HAIR0 = PLOOK.hair, WU_HAIR = '#e6e8ee';   // 預設是深棕髮（render.js PLOOK），禁術的代價是一頭銀白，一眼看得出來
function wuLook() {
  if (!P) return;
  const hair = (P.ageAdd || 0) > 0 || wuAge() >= 50 ? WU_HAIR : WU_HAIR0, hl = wuHandState('left'), hr = wuHandState('right');
  if (PLOOK.hair === hair && (PLOOK.hl || 0) === hl && (PLOOK.hr || 0) === hr) return;
  PLOOK.hair = hair; if (hl) PLOOK.hl = hl; else delete PLOOK.hl; if (hr) PLOOK.hr = hr; else delete PLOOK.hr;
  if (typeof PORTRAIT !== 'undefined') PORTRAIT = null;
}
// 手在身體第 4 列（y 12）的 x 3（右手）與 x 12（左手）：1 發黑、2 發黑且垂低一格、3 廢了＝袖子空著，手軟軟垂到腰下
{ const C0 = charSprite, WC = new Map(); charSprite = function (look, back) {
  if (!look || !(look.hl || look.hr) || look.spr || look.mist) return C0(look, back);
  const key = (back ? 'B' : 'F') + JSON.stringify(look); if (WC.has(key)) return WC.get(key);
  const src = C0(look, back), [c, g] = mkc(16, 16); g.drawImage(src, 0, 0); c.legs = src.legs;
  const cloth = shade(look.cloth || '#888', .76);
  for (const [st, x0, out] of [[look.hl, back ? 3 : 12, back ? -1 : 1], [look.hr, back ? 12 : 3, back ? 1 : -1]]) {
    if (!st) continue;
    if (st === 1) R(g, '#3b2a36', x0, 12, 1, 1);
    else if (st === 2) { R(g, cloth, x0, 12, 1, 1); R(g, '#3b2a36', x0, 13, 1, 1); }
    else { R(g, cloth, x0, 12, 1, 1); const x = x0 + out; R(g, OUT, x, 12, 1, 4); R(g, '#6e5a66', x, 13, 1, 2); R(g, '#3b2a36', x, 15, 1, 1); }
  }
  WC.set(key, c); return c;
}; }
