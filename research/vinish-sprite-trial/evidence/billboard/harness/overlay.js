/* 依據：Game Art Director 2026-12-06 17:12 交辦（T-69 第③步）
 * 在《山海錄》斜視角場景（js/ui_localiso.js）上疊一張 overlay canvas，畫 billboard 立牌。遊戲原始碼不改：
 *   ・位置：用遊戲自己對外的測試介面 SHL_ISO._t.mapXY／hAt（格座標 → 底圖 px）與 SHL_ISO.state().cam（鏡頭），
 *     overlay 跟遊戲的人物畫布同大小、同位置（同一個 [data-testid=isostage] 裡）。
 *   ・畫法照 js/ui_localiso.js drawFig（e8d4755 第 303–323 行）：alpha<128 不畫、其餘 alpha=255；顏色 × TINT[時段]；
 *     腳下影子 rgba(20,18,16,.32) 橢圓 12×5；原尺寸、整數座標、不平滑（imageSmoothingEnabled=false、image-rendering:pixelated）。
 *   ・TINT 值抄自 js/ui_localiso.js:45（e8d4755）：day [1,1,1]、dusk [1,0.86,0.74]、night [0.5,0.56,0.78]；屋裡夜晚改用 dusk（第 307 行）。
 *   ・不做深度遮擋（站位選在前方沒有東西擋的室內地板格；截圖目視確認）。
 * window.__BB.draw(figs) → 回傳每個立牌在頁面上的位置（給量測腳本）。 */
'use strict';
(function () {
  const TINT = { day: [1, 1, 1], dusk: [1, 0.86, 0.74], night: [0.5, 0.56, 0.78] };   // = js/ui_localiso.js:45
  const load = (src) => new Promise((ok, bad) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => bad(new Error('load ' + src)); im.src = src; });
  async function draw(figs) {
    const st = window.SHL_ISO.state(), T = window.SHL_ISO._t, A = T.AREA[st.area], cam = st.cam;
    const stage = document.querySelector('[data-testid=isostage]'), game = stage.querySelector('canvas');
    let ov = stage.querySelector('canvas.__bb');
    if (!ov) { ov = document.createElement('canvas'); ov.className = '__bb'; stage.appendChild(ov); }
    ov.width = game.width; ov.height = game.height;
    const gs = getComputedStyle(game);
    Object.assign(ov.style, { position: gs.position === 'static' ? 'absolute' : gs.position, left: game.offsetLeft + 'px', top: game.offsetTop + 'px', width: game.width + 'px', height: game.height + 'px', pointerEvents: 'none', imageRendering: 'pixelated', zIndex: 5 });
    const g = ov.getContext('2d'); g.imageSmoothingEnabled = false; g.clearRect(0, 0, ov.width, ov.height);
    const IN = st.view === 'inside', ph = st.phase, t = TINT[IN && ph === 'night' ? 'dusk' : ph];
    const rc = ov.getBoundingClientRect(), out = [];
    // 照 (c+r) 由遠到近畫（同 drawFig 的排序）
    for (const f of figs.slice().sort((a, b) => (a.c + a.r) - (b.c + b.r))) {
      const im = await load(f.src);
      const tmp = document.createElement('canvas'); tmp.width = f.w; tmp.height = f.h;
      const tg = tmp.getContext('2d'); tg.imageSmoothingEnabled = false;
      tg.drawImage(im, f.sx || 0, f.sy || 0, f.w, f.h, 0, 0, f.w, f.h);
      const d = tg.getImageData(0, 0, f.w, f.h), o = d.data;
      for (let i = 0; i < o.length; i += 4) {
        if (o[i + 3] < 128) { o[i] = o[i + 1] = o[i + 2] = o[i + 3] = 0; continue; }
        o[i] = o[i] * t[0]; o[i + 1] = o[i + 1] * t[1]; o[i + 2] = o[i + 2] * t[2]; o[i + 3] = 255;   // Uint8ClampedArray：與遊戲同樣四捨五入
      }
      tg.putImageData(d, 0, 0);
      const p = T.mapXY(A, f.c, f.r), fx = Math.round(p[0] - cam[0]), fy = Math.round(p[1] - cam[1]);
      const x = fx - f.ax, y = fy - f.ay;
      g.fillStyle = 'rgba(20,18,16,.32)'; g.beginPath(); g.ellipse(fx, fy, 12, 5, 0, 0, 6.3); g.fill();   // = drawFig 腳下影子
      g.drawImage(tmp, x, y);
      out.push({ id: f.id, c: f.c, r: f.r, tint: t, foot_canvas: [fx, fy], foot_page: [rc.left + fx, rc.top + fy], sprite_page: [rc.left + x, rc.top + y, f.w, f.h], anchor: [f.ax, f.ay],
                 tile_center_page: [rc.left + fx, rc.top + fy], canvas_page: [rc.left, rc.top, ov.width, ov.height] });
    }
    return out;
  }
  window.__BB = { draw, TINT };
})();
