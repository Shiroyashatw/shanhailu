/* 《山海錄》DEV-UI2-b 工作台器具的畫（SPEC-UI2 6.3；程式畫，不用圖檔）
 * 在 120×80 的像素緩衝上畫，畫面放大 3 倍（360×240、image-rendering: pixelated）。光從左上來，色盤取自 js/icons*.js 的 PAL 色系。
 * SHL_BENCH_DRAW[draw](ctx, o)：o＝這一幀的狀態（由 js/ui_bench.js 的時間軸算好）：
 *   grade 器具品級（white 陶、blue 青綠、rare 赭金）｜src 'bld' 藥鋪磚灶、其他＝營火｜fire 0–1 火勢｜lid { dx, dy, off } 爐蓋
 *   broth 湯色（null＝看不到湯）｜bubble 0–1 冒泡｜steam 0–1 蒸氣｜smoke 0–1 黑煙｜glow 品級光的顏色、glowA｜spark 悟出的光
 *   broken 炸壞了｜flash 0–1 爆開那一下｜t 秒（火苗、泡、煙用）
 * 鍛爐、符案、灶、皮架的畫由 UI2-e 加在這張表上（同一個 o 的欄位可以自己加）。
 */
'use strict';
window.SHL_BENCH_DRAW = (function () {
  const W = 120, H = 80, CX = 60;
  // 爐身色盤：輪廓、暗、中、亮、反光
  const POT = {
    white: ['#2a1a10', '#5a3420', '#8a5434', '#b87a4c', '#d8a070'], // 行腳藥爐、傷兵帳：陶
    blue: ['#0e1e1a', '#1f4a3e', '#36705c', '#5a9a7c', '#8cc4a2'],  // 青銅藥爐、藥鋪的藥爐：青綠
    rare: ['#2a1606', '#6a3a12', '#9a5c1e', '#c88a34', '#ecc060'],  // 古丹爐：赭金
  };
  const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const frac = (x) => x - Math.floor(x);
  let c = null;
  const px = (x, y, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), 1, 1); };
  const rect = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const alpha = (a, f) => { c.globalAlpha = Math.max(0, Math.min(1, a)); f(); c.globalAlpha = 1; };

  function bg(o) {
    if (o.src === 'bld') {
      rect(0, 0, W, H, '#17140f');
      for (let y = 6; y < 60; y += 9) rect(0, y, W, 1, '#1d1914');
      // 兩邊的藥櫃：一格格小抽屜，銅把手
      [[2, 26], [94, 24]].forEach(([x0, w]) => {
        rect(x0, 8, w, 46, '#2e2116'); rect(x0, 8, w, 1, '#4a3622');
        for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) { const x = x0 + 2 + k * Math.floor((w - 2) / 3), y = 11 + r * 11; rect(x, y, Math.floor((w - 2) / 3) - 2, 9, '#3a2a1c'); rect(x, y, Math.floor((w - 2) / 3) - 2, 1, '#4e3a26'); px(x + Math.floor((w - 2) / 6) - 1, y + 4, '#c9a24a'); }
      });
      rect(0, 70, W, 10, '#120f0b');
    } else {
      for (let y = 0; y < 60; y++) rect(0, y, W, 1, y < 20 ? '#0c1018' : y < 40 ? '#10141c' : '#141820');
      for (let k = 0; k < 14; k++) px(Math.floor(hash(k, 3) * W), Math.floor(hash(k, 7) * 34), k % 3 ? '#3a4050' : '#8a90a0');
      rect(0, 58, W, 22, '#1a1712');
      for (let k = 0; k < 30; k++) px(Math.floor(hash(k, 11) * W), 58 + Math.floor(hash(k, 13) * 20), '#24301c');
    }
  }
  function base(o) {
    if (o.src === 'bld') {
      // 磚灶：一層層磚，前面一個火口
      for (let y = 62; y < 76; y++) {
        const row = Math.floor((y - 62) / 3), mort = (y - 62) % 3 === 2;
        for (let x = 28; x < 92; x++) px(x, y, mort || (x + row * 4) % 9 === 0 ? '#2a1810' : (Math.floor((x + row * 4) / 9) + row) % 2 ? '#6a3e2a' : '#5a3222');
      }
      rect(28, 62, 64, 1, '#8a5a3a');
      rect(51, 66, 18, 8, '#0e0806');
      alpha(o.fire * 0.9 + 0.1, () => { rect(52, 71, 16, 2, '#b5382c'); rect(54, 72, 12, 1, '#f4a552'); });
    } else {
      // 營火：交疊的柴，一圈石頭
      rect(42, 64, 36, 3, '#4a2e1a'); rect(42, 64, 36, 1, '#6a4428');
      for (let k = 0; k < 9; k++) { const x = 34 + k * 6, y = 68 + (k % 2); rect(x, y, 5, 4, '#4a4640'); rect(x, y, 4, 1, '#6a645a'); px(x + 4, y + 3, '#2a2824'); }
    }
  }
  function fire(o) {
    const lv = o.fire; if (lv <= 0.02) return;
    const y0 = o.src === 'bld' ? 62 : 64;
    alpha(lv * 0.35, () => rect(36, y0 - 22, 48, 22, '#e07a2a')); // 火光映在爐底
    for (let x = 41; x <= 79; x++) {
      const edge = 1 - Math.abs(x - CX) / 20;
      const h = lv * 20 * edge * (0.55 + 0.45 * Math.sin(x * 1.7 + o.t * 13 + hash(x, 1) * 6));
      for (let k = 0; k < h; k++) px(x, y0 - k, k < h * 0.35 ? '#f4d070' : k < h * 0.7 ? '#e07a2a' : '#b5382c');
    }
  }
  function body(o) {
    const P = POT[o.grade] || POT.white;
    // 三足
    [[CX - 15, 0], [CX - 1, 1], [CX + 13, 0]].forEach(([x, d]) => { rect(x, 52, 3, 11, d ? P[1] : P[2]); px(x, 52, P[0]); rect(x, 62, 3, 1, P[0]); });
    for (let y = 31; y <= 55; y++) {
      const t = (y - 31) / 24;
      let w = 17 + 6 * Math.sin(Math.PI * Math.min(1, t * 1.05));
      if (t > 0.8) w *= 1 - (t - 0.8) * 2.2;
      w = Math.round(w);
      for (let x = CX - w; x <= CX + w; x++) {
        const u = (x - (CX - w)) / (2 * w || 1);
        let col = u < 0.22 ? P[3] : u < 0.68 ? P[2] : P[1];
        if (x === CX - w || x === CX + w || y === 55) col = P[0];
        else if (u > 0.12 && u < 0.2 && t > 0.15 && t < 0.6) col = P[4]; // 左上的反光
        else if (o.grade === 'white' && (y === 40 || y === 42) && (x + y) % 4 < 2) col = P[1]; // 陶：兩道繩紋
        px(x, y, col);
      }
      // 紋飾：青銅一圈雷紋、古丹爐兩道金箍
      if (o.grade === 'blue' && (y === 37 || y === 48)) for (let x = CX - w + 2; x < CX + w - 1; x++) if ((x + (y === 48 ? 1 : 0)) % 3 === 0) px(x, y, P[4]);
      if (o.grade === 'rare' && (y === 36 || y === 37 || y === 47)) for (let x = CX - w + 1; x < CX + w; x++) px(x, y, y === 47 && x % 2 ? P[2] : y === 36 ? '#f4d070' : P[4]);
    }
    if (o.grade === 'rare') for (let x = CX - 12; x <= CX + 12; x += 4) { px(x, 41, P[4]); px(x + 1, 42, P[4]); } // 古丹爐：一圈雲紋
    // 雙耳
    [-1, 1].forEach((s) => { const x0 = s < 0 ? CX - 24 : CX + 21; rect(x0, 26, 3, 6, P[2]); px(x0 + 1, 28, P[0]); px(x0 + 1, 29, P[0]); rect(x0, 26, 3, 1, P[3]); });
    // 爐口：從上斜看的一圈唇，裡面是湯面（或黑洞洞的空爐）
    for (let y = 24; y <= 34; y++) for (let x = CX - 21; x <= CX + 21; x++) {
      const dx = (x - CX) / 20.5, dy = (y - 29) / 5, d = dx * dx + dy * dy; if (d > 1) continue;
      const ix = (x - CX) / 16.5, iy = (y - 28.6) / 3.4, inner = ix * ix + iy * iy <= 1;
      px(x, y, inner ? (o.broth || '#0c0806') : d > 0.82 ? P[0] : y < 29 ? P[4] : x < CX - 8 ? P[3] : P[2]);
    }
    if (o.broth) for (let x = CX - 15; x <= CX - 6; x++) px(x, 26, o.bubbleCol || '#d8cfbd'); // 湯面的反光
    if (o.broken) {
      // 裂痕：從爐口斜到肚子，旁邊一道亮邊；唇缺一角
      let x = CX + 5; for (let y = 31; y < 52; y++) { x += hash(y, 9) < 0.5 ? -1 : 1; px(x, y, '#0a0604'); px(x + 1, y, P[4]); }
      rect(CX + 9, 29, 5, 3, '#0a0604');
    }
  }
  function lid(o) {
    const L = o.lid; if (!L || L.off) return;
    const P = POT[o.grade] || POT.white, cx = CX + L.dx, y0 = 24 + L.dy, ws = [3, 9, 13, 16, 18, 20, 21, 21];
    rect(cx - 2, y0 - 3, 5, 3, P[1]); rect(cx - 2, y0 - 3, 5, 1, P[4]); px(cx - 2, y0 - 2, P[3]);
    ws.forEach((w, i) => { for (let x = cx - w; x <= cx + w; x++) { const u = (x - (cx - w)) / (2 * w); px(x, y0 + i, x === cx - w || x === cx + w || i === ws.length - 1 ? P[0] : u < 0.25 ? P[3] : u < 0.7 ? P[2] : P[1]); } });
    for (let x = cx - 15; x <= cx + 15; x += 3) px(x, y0 + 5, P[4]);
  }
  function brew(o) {
    if (!o.broth) return;
    const n = Math.round(3 + o.bubble * 12), lighter = o.bubbleCol || '#d8cfbd';
    for (let k = 0; k < n; k++) {
      const sp = 1.2 + o.bubble * 4, cyc = Math.floor(o.t * sp + hash(k, 5)), ph = frac(o.t * sp + hash(k, 5));
      const x = CX - 13 + Math.floor(hash(k, 21 + cyc) * 27), y = 26 + Math.floor(hash(k, 40 + cyc) * 5);
      if (ph < 0.3) px(x, y, lighter);
      else if (ph < 0.5) { px(x - 1, y, lighter); px(x + 1, y, lighter); px(x, y - 1, lighter); } // 破掉的那一下
    }
  }
  function steam(o) {
    if (o.steam <= 0) return;
    for (let k = 0; k < 22; k++) {
      const life = frac(o.t * 0.55 + hash(k, 2)), x = CX - 12 + hash(k, 4) * 22 + Math.sin(life * 6 + k) * 3, y = 26 - life * 26;
      alpha(o.steam * (1 - life) * 0.8, () => rect(x, y, life > 0.3 ? 2 : 1, life > 0.6 ? 2 : 1, '#d8d0c0'));
    }
  }
  function smoke(o) {
    if (o.smoke <= 0) return;
    for (let k = 0; k < (o.broken ? 20 : 12); k++) {
      const life = frac((o.smokeT || o.t) * 0.5 + hash(k, 8)), r = 2 + Math.round(life * (o.broken ? 11 : 6)), x = CX - 8 + hash(k, 6) * 16 + Math.sin(life * 4 + k) * 4, y = 26 - life * 30;
      alpha(o.smoke * (1 - life) * 0.95, () => { rect(x - r / 2, y - r / 2, r, r, k % 3 ? '#3a3430' : '#56504a'); rect(x - r / 2 + 1, y - r / 2 + 1, Math.max(1, r - 2), Math.max(1, r - 2), '#1c1816'); });
    }
  }
  function glow(o) {
    if (o.glow && o.glowA > 0) {
      for (let y = 0; y < 30; y++) alpha(o.glowA * 0.7 * (y / 30), () => rect(CX - 15 + Math.round((30 - y) / 10), y, 31 - Math.round((30 - y) / 5), 1, o.glow));
      for (let k = 0; k < 7; k++) alpha(o.glowA * (0.6 + 0.4 * Math.sin(o.t * 9 + k)), () => rect(CX - 15 + k * 5, 1 + (k % 2) * 4, 2, 24, k % 2 ? '#fff6d8' : o.glow));
      alpha(o.glowA, () => { for (let x = CX - 16; x <= CX + 16; x++) px(x, 26 + (x % 3 === 0 ? 1 : 0), o.glow); });
      alpha(o.glowA * 0.25, () => rect(0, 0, W, H, o.glow)); // 整個爐邊亮一層
    }
    if (o.spark > 0) for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2 + o.t * 1.5, r = 18 + 5 * Math.sin(o.t * 5 + k); alpha(o.spark * (0.4 + 0.6 * frac(o.t * 3 + hash(k, 1))), () => px(CX + Math.cos(a) * r * 1.3, 22 + Math.sin(a) * r * 0.5, '#f6f0c8')); }
  }
  function yao(ctx, o) {
    c = ctx; c.imageSmoothingEnabled = false; c.globalAlpha = 1;
    bg(o); base(o);
    if (!o.broken) fire(o);
    body(o);
    if (o.broken) { const P = POT[o.grade] || POT.white; rect(CX + 26, 64, 16, 3, P[2]); rect(CX + 26, 64, 16, 1, P[3]); rect(CX + 26, 67, 16, 1, P[0]); for (let k = 0; k < 10; k++) px(CX - 18 + hash(k, 31) * 36, 62 - hash(k, 33) * 3, '#3a3630'); } // 爐蓋掉在地上、一地灰
    else lid(o);
    brew(o); glow(o); steam(o); smoke(o);
    if (o.flash > 0) { // 爆開：爐口一圈火舌往外噴、整個畫面亮一下
      alpha(o.flash * 0.45, () => rect(0, 0, W, H, '#ffe8c0'));
      for (let k = 0; k < 18; k++) { const a = (k / 18) * Math.PI * 2 + hash(k, 3), len = 8 + (1 - o.flash) * 22 + hash(k, 5) * 8; for (let r = 4; r < len; r++) px(CX + Math.cos(a) * r * 1.4, 28 + Math.sin(a) * r * 0.8, r < len * 0.4 ? '#fff0c0' : r < len * 0.75 ? '#f4a552' : '#b5382c'); }
    }
  }
  return { W, H, yao };
})();
