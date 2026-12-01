/* 《山海錄》DEV-UI2-b 工作台器具的畫（SPEC-UI2 6.3；程式畫，不用圖檔）
 * 在 120×80 的像素緩衝上畫，畫面放大 3 倍（360×240、image-rendering: pixelated）。光從左上來，色盤取自 js/icons*.js 的 PAL 色系。
 * SHL_BENCH_DRAW[draw](ctx, o)：o＝這一幀的狀態（由 js/ui_bench.js 的時間軸算好）：
 *   grade 器具品級（white 陶、blue 青綠、rare 赭金）｜src 'bld' 藥鋪磚灶、其他＝營火｜fire 0–1 火勢｜lid { dx, dy, off } 爐蓋
 *   broth 湯色（null＝看不到湯）｜bubble 0–1 冒泡｜steam 0–1 蒸氣｜smoke 0–1 黑煙｜glow 品級光的顏色、glowA｜spark 悟出的光
 *   broken 炸壞了｜flash 0–1 爆開那一下｜t 秒（火苗、泡、煙用）
 * UI2-e：鍛爐 duan（爐、風箱、砧、錘、水槽；古鍛台換青石金紋）、符案 fu（案、黃紙、硯、燭；野外是符筆匣）、灶 peng（營火烤架／行腳鍋三腳架／客棧磚灶與醃甕）、皮架 pi；
 *   bg 依 o.place 換背景（傷兵帳是帳內、鐵鋪、廟、客棧、皮匠鋪；藥鋪照舊是藥櫃）。各自的 o 欄位見 js/ui_bench.js 的 ST。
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
  // 柔邊的一片光（四層由外往內疊，不是一塊硬邊的方框）
  const soft = (x, y, w, h, col, a) => { for (let k = 0; k < 4; k++) { const dx = w * k / 9, dy = h * k / 9; alpha(a / 3, () => rect(x + dx, y + dy, w - dx * 2, h - dy * 2, col)); } };

  function bg(o) {
    if (o.place && BG[o.place]) return BG[o.place](o); // UI2-e：依所在的建築換背景（傷兵帳是帳內、鐵鋪、廟、客棧、皮匠鋪）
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
    soft(28, y0 - 28, 64, 34, '#e07a2a', lv * 0.4); // 火光映在爐底（UI2-e：改成柔邊）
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
  function smoke(o, cx, cy) {
    if (o.smoke <= 0) return;
    cx = cx === undefined ? CX : cx; cy = cy === undefined ? 26 : cy;
    for (let k = 0; k < (o.broken ? 20 : 12); k++) {
      const life = frac((o.smokeT || o.t) * 0.5 + hash(k, 8)), r = 2 + Math.round(life * (o.broken ? 11 : 6)), x = cx - 8 + hash(k, 6) * 16 + Math.sin(life * 4 + k) * 4, y = cy - life * 30;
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
  // ================= UI2-e：鍛爐、符案、灶、皮架 =================
  const floor = (col, dot) => { rect(0, 62, W, 18, col); for (let k = 0; k < 26; k++) px(Math.floor(hash(k, 17) * W), 63 + Math.floor(hash(k, 19) * 16), dot); };
  const planks = (c1, c2, seam) => { for (let x = 0; x < W; x++) rect(x, 0, 1, 62, Math.floor(x / 9) % 2 ? c1 : c2); for (let x = 0; x < W; x += 9) rect(x, 0, 1, 62, seam); };
  const BG = {
    medic(o) { // 傷兵帳：帆布帳壁、一盞馬燈、一張行軍床
      for (let x = 0; x < W; x++) rect(x, 0, 1, 62, Math.floor(x / 12) % 2 ? '#3a3224' : '#332b1e');
      for (let k = 0; k < 62; k++) { px(60 - k * 1.3, k, '#241e12'); px(60 + k * 1.3, k, '#241e12'); }
      rect(14, 0, 1, 9, '#6a6050'); rect(11, 9, 7, 9, '#6a4a22'); rect(12, 10, 5, 7, '#f0b050'); alpha(0.18, () => rect(0, 0, 32, 40, '#f0b050'));
      rect(92, 48, 27, 3, '#5a4a30'); rect(92, 51, 27, 2, '#3a3020'); rect(93, 53, 2, 9, '#2a2418'); rect(116, 53, 2, 9, '#2a2418'); rect(96, 45, 9, 3, '#8a8070');
      floor('#17140d', '#2a2416');
    },
    smith(o) { // 鐵鋪：石牆、牆上掛著鉗子與錘
      rect(0, 0, W, 62, '#1c1814');
      for (let r = 0; r < 8; r++) for (let x = -((r % 2) * 6); x < W; x += 12) { rect(x, r * 8, 11, 7, (x + r) % 3 ? '#231e19' : '#28221c'); rect(x, r * 8, 11, 1, '#2e2720'); }
      rect(88, 12, 30, 2, '#4a3420');
      [[92, 'tong'], [100, 'ham'], [108, 'ham'], [114, 'tong']].forEach(([x, k]) => { rect(x, 14, 1, 14, '#3a3a3e'); if (k === 'ham') rect(x - 2, 26, 5, 3, '#4a4e56'); else { rect(x - 1, 26, 1, 4, '#3a3a3e'); rect(x + 1, 26, 1, 4, '#3a3a3e'); } });
      floor('#1a1510', '#262019');
    },
    shrine(o) { // 窯神廟：朱紅柱、一軸掛畫、香爐的煙
      planks('#2a1612', '#2e1914', '#22120e');
      [[3, 8], [111, 8]].forEach(([x, w]) => { rect(x, 0, w, 62, '#6a1c14'); rect(x, 0, 2, 62, '#8a2c1c'); rect(x + w - 1, 0, 1, 62, '#3a0e0a'); });
      rect(18, 4, 14, 30, '#d8c8a0'); rect(18, 4, 14, 2, '#5a3a20'); rect(18, 32, 14, 2, '#5a3a20'); for (let k = 0; k < 6; k++) rect(22 + (k % 2) * 4, 9 + k * 4, 3, 1, '#4a3a2a');
      rect(94, 34, 10, 6, '#6a5a3a'); rect(95, 33, 8, 1, '#8a7a4a');
      for (let k = 0; k < 8; k++) { const life = frac(o.t * 0.3 + hash(k, 41)); alpha(0.5 * (1 - life), () => px(99 + Math.sin(life * 7 + k) * 3, 32 - life * 30, '#a8a090')); }
      floor('#1c120e', '#2a1a12');
    },
    inn(o) { // 客棧的灶房：木板牆、一層擱板放著罈子、一串辣椒
      planks('#261b10', '#2a1e12', '#1c140b');
      rect(4, 18, 40, 2, '#5a3e22'); [[7, '#6a4a2a'], [15, '#5a5a4a'], [23, '#7a4a2a'], [33, '#6a5a3a']].forEach(([x, c0]) => { rect(x, 10, 6, 8, c0); rect(x + 1, 9, 4, 1, '#3a2a1a'); });
      rect(4, 0, 1, 6, '#5a4a30'); for (let k = 0; k < 7; k++) { rect(3 + (k % 2), 6 + k * 3, 3, 2, k % 3 ? '#b5382c' : '#d84a2c'); }
      floor('#17120c', '#241c12');
    },
    leather(o) { // 皮匠鋪：木板牆，兩邊掛著皮
      planks('#231a12', '#271d14', '#1a130c');
      [[3, 16, '#5a3a22'], [104, 14, '#4a3220']].forEach(([x, w, c0]) => { rect(x + 2, 4, w - 4, 1, '#6a5030'); for (let y = 5; y < 40; y++) { const ww = w - 2 - Math.abs(Math.sin(y * 0.35)) * 3; rect(x + (w - ww) / 2, y, ww, 1, y % 5 ? c0 : '#3a2414'); } });
      floor('#18130c', '#261d13');
    },
  };
  function steamAt(o, cx, cy, wd) {
    if (!(o.steam > 0)) return;
    for (let k = 0; k < 22; k++) {
      const life = frac(o.t * 0.55 + hash(k, 2)), x = cx - wd / 2 + hash(k, 4) * wd + Math.sin(life * 6 + k) * 3, y = cy - life * 26;
      alpha(o.steam * (1 - life) * 0.8, () => rect(x, y, life > 0.3 ? 2 : 1, life > 0.6 ? 2 : 1, '#e4dcd0'));
    }
  }
  // 品級的光（照在成品上）與悟出的光點：中心 cx、cy，寬 rw
  function glowAt(o, cx, cy, rw) {
    if (o.glow && o.glowA > 0) {
      for (let k = 0; k < 7; k++) alpha(o.glowA * (0.5 + 0.4 * Math.sin(o.t * 9 + k)), () => rect(cx - rw + k * (rw * 2 / 6), cy - 24 + (k % 2) * 4, 2, 22, k % 2 ? '#fff6d8' : o.glow));
      alpha(o.glowA * 0.5, () => rect(cx - rw, cy - 2, rw * 2, 4, o.glow));
      alpha(o.glowA * 0.22, () => rect(0, 0, W, H, o.glow));
    }
    if (o.spark > 0) for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2 + o.t * 1.5, r = rw + 4 + 4 * Math.sin(o.t * 5 + k); alpha(o.spark * (0.4 + 0.6 * frac(o.t * 3 + hash(k, 1))), () => px(cx + Math.cos(a) * r * 1.2, cy - 6 + Math.sin(a) * r * 0.5, '#f6f0c8')); }
  }
  function mix(a, b, u) { u = Math.max(0, Math.min(1, u)); const p = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16); let s = '#'; for (let i = 0; i < 3; i++) s += Math.round(p(a, i) + (p(b, i) - p(a, i)) * u).toString(16).padStart(2, '0'); return s; }
  function bricks(x0, y0, x1, y1, a, b, m) { for (let y = y0; y < y1; y++) { const row = Math.floor((y - y0) / 3), mort = (y - y0) % 3 === 2; for (let x = x0; x < x1; x++) px(x, y, mort || (x + row * 4) % 9 === 0 ? m : (Math.floor((x + row * 4) / 9) + row) % 2 ? a : b); } }

  // ---------- 鍛爐：左爐（鼓風）、中砧（錘、火星）、右水槽（淬火的料換顏色） ----------
  const TROUGH = { water: '#3a6a8a', veg_oil: '#a8882a', snow_water: '#cfe2ee', beast_blood: '#7a1a14' };
  const HOT = ['#3a3836', '#6a2a1a', '#c0381c', '#f08a30', '#ffe8a0'];
  const hot = (t) => { const i = Math.max(0, Math.min(3.999, t * 4)); return mix(HOT[Math.floor(i)], HOT[Math.floor(i) + 1], i - Math.floor(i)); };
  const BAR = { hearth: [17, 53], anvil: [63, 49], trough: [97, 62] };
  function duan(ctx, o) {
    c = ctx; c.imageSmoothingEnabled = false; c.globalAlpha = 1;
    const gu = o.grade === 'rare'; // 古鍛台：青石與金紋（資料裡有，現在還沒有這種建築）
    bg(o.place === 'smith' || !o.place ? Object.assign({}, o, { place: 'smith' }) : o);
    const heat = o.heat || 0;
    soft(-10, 24, 96, 60, '#e07a2a', heat * 0.4); // 爐火映在地上與砧上
    // 爐罩與煙囪
    rect(19, 0, 12, 5, gu ? '#3a4a44' : '#2e2924');
    for (let y = 5; y < 26; y++) { const w = 15 + (y - 5) * 0.4; rect(25 - w, y, w * 2, 1, y === 25 ? '#1a1612' : gu ? '#4a5a52' : '#3a332c'); px(25 - w, y, '#1a1612'); px(25 + w - 1, y, '#1a1612'); }
    // 爐身
    if (gu) { rect(6, 26, 38, 40, '#4a5a52'); for (let y = 28; y < 66; y += 6) rect(6, y, 38, 1, '#3a4842'); for (let k = 0; k < 6; k++) px(9 + k * 6, 30 + (k % 2) * 3, '#e0c060'); rect(6, 26, 38, 1, '#6a7a70'); }
    else { bricks(6, 26, 44, 66, '#6a3e2a', '#5a3222', '#2a1810'); rect(6, 26, 38, 1, '#8a5a3a'); }
    // 爐口：一個拱，裡面的炭隨火勢由暗紅到亮黃
    for (let y = 40; y < 59; y++) for (let x = 13; x < 37; x++) { const dx = (x - 25) / 12, dy = y < 46 ? (46 - y) / 6 : 0; if (dx * dx + dy * dy > 1) continue; px(x, y, mix('#1a0804', y > 52 ? '#f4a040' : '#c0481c', heat * (y > 52 ? 1 : 0.7))); }
    for (let k = 0; k < 14; k++) { const x = 15 + Math.floor(hash(k, 5) * 20), y = 54 + Math.floor(hash(k, 7) * 4); px(x, y, frac(o.t * 3 + hash(k, 9)) < 0.5 ? mix('#3a1408', '#fff0a0', heat) : mix('#2a0e06', '#f4a040', heat)); }
    if (heat > 0.55) for (let x = 17; x < 33; x++) { const h = (heat - 0.5) * 10 * (0.5 + 0.5 * Math.sin(x * 1.9 + o.t * 15)); for (let k = 0; k < h; k++) px(x, 46 - k, k < h * 0.5 ? '#f4d070' : '#e07a2a'); }
    // 風箱：皮囊一鼓一癟，嘴對著爐口
    const bh = 10 - (o.bellows || 0) * 5;
    rect(0, 60 - bh, 9, bh, '#5a3a22'); rect(0, 60 - bh, 9, 1, '#7a5232'); rect(0, 60, 10, 2, '#3a2414'); rect(9, 57, 5, 2, '#4a4a4e'); rect(1, 60 - bh - 3, 2, 3, '#6a4a2a');
    // 水槽（淬火的料換顏色）
    rect(92, 58, 26, 18, '#5a3a22'); rect(92, 58, 26, 1, '#7a5232'); rect(92, 75, 26, 1, '#2a1810'); rect(94, 60, 22, 3, TROUGH[o.lead] || TROUGH.water); rect(94, 60, 22, 1, mix(TROUGH[o.lead] || TROUGH.water, '#ffffff', 0.35));
    // 砧：木墩、砧身、砧面（左邊一支角）
    rect(62, 64, 24, 14, '#5a3a20'); rect(62, 64, 24, 1, '#7a5230'); for (let x = 64; x < 86; x += 5) rect(x, 66, 1, 11, '#4a2e18');
    const S0 = gu ? ['#2a1e10', '#6a4e22', '#9a7430', '#c8a050'] : ['#1e2024', '#3a3e44', '#50545c', '#7a7e86'];
    rect(67, 58, 14, 6, S0[1]); rect(70, 55, 8, 3, S0[1]); rect(60, 51, 27, 4, S0[2]); rect(60, 51, 27, 1, S0[3]); rect(60, 54, 27, 1, S0[0]);
    for (let x = 52; x < 60; x++) { const w = Math.max(1, Math.round((x - 52) / 3)); rect(x, 52, 1, w, S0[2]); }
    // 鐵料：在爐口、砧上、往水槽、泡在水裡
    const b = o.bar;
    if (b) {
      const p0 = b.at === 'move' ? [BAR.anvil[0] + (BAR.trough[0] - BAR.anvil[0]) * b.p, BAR.anvil[1] + (BAR.trough[1] - BAR.anvil[1]) * b.p - Math.sin(b.p * Math.PI) * 10] : BAR[b.at];
      const len = 20, col = b.temp < 0.12 ? '#a8b0ba' : hot(b.temp);
      if (b.done) { // 出品：磨亮的刃、護手、纏柄
        rect(p0[0] - 7, p0[1], 7, 2, '#5a3a20'); rect(p0[0] - 7, p0[1], 7, 1, '#7a5230'); rect(p0[0] - 1, p0[1] - 2, 2, 6, '#b08a3a');
        for (let i = 0; i < len; i++) { const th = i > len - 4 ? 1 : 3; rect(p0[0] + 1 + i, p0[1] - 1 + (3 - th), 1, th, i % 5 === 2 ? '#c8d0d8' : '#a8b0ba'); }
        rect(p0[0] + 1, p0[1] - 1, len - 3, 1, '#eef2f6');
      } else for (let i = 0; i < len; i++) { const th = i > len - 5 ? 1 : 2; if (b.at === 'trough' && i > 4 && i < 16) continue; rect(p0[0] + i, p0[1] + (2 - th), 1, th, i === 0 ? '#2a2420' : col); }
      if (b.temp > 0.6 && b.at !== 'trough') soft(p0[0] - 4, p0[1] - 5, len + 8, 11, '#f4a040', (b.temp - 0.6) * 2);
      if (o.crack > 0 && b.at !== 'move') { // 打裂：一道黑裂紋斜過去，缺一角
        const n = Math.round(o.crack * 6); for (let k = 0; k < n; k++) { px(p0[0] + 8 + (k % 2) + Math.floor(k / 2), p0[1] - 2 + k, '#0a0604'); }
        alpha(o.crack, () => { rect(p0[0] + 13, p0[1] - 1, 3, 2, '#1a1410'); px(p0[0] + 7, p0[1] + 2, '#0a0604'); });
      }
      glowAt(o, p0[0] + 10, p0[1], 12);
    }
    // 錘：起落在砧上（不在打的時候靠在木墩邊）
    if (b && (b.at === 'anvil') && o.seg === 'hammer') {
      const y = 40 - o.hammer * 20;
      for (let k = 0; k < 22; k++) { px(81 + k * 0.9, y + 3 - k * 0.7, '#8a6038'); px(81 + k * 0.9, y + 4 - k * 0.7, '#5a3a20'); }
      rect(99, y - 14, 5, 4, '#b07a50'); rect(99, y - 14, 5, 1, '#d09a70'); // 握柄的手
      rect(68, y, 13, 8, '#4a4e56'); rect(68, y, 13, 1, '#8a8e96'); rect(68, y, 1, 8, '#6a6e76'); rect(68, y + 7, 13, 1, '#2a2c30');
      if (o.sparkAge < 1) for (let k = 0; k < 16; k++) { const a = -Math.PI * (0.1 + 0.8 * hash(k, 23)), v = 10 + hash(k, 29) * 16, ag = o.sparkAge; alpha(1 - ag, () => px(74 + Math.cos(a) * v * ag, 48 + Math.sin(a) * v * ag + ag * ag * 10, ag < 0.4 ? '#fff0a0' : '#f08a30')); }
    } else { rect(86, 70, 6, 4, '#4a4e56'); rect(86, 70, 6, 1, '#7a7e86'); for (let k = 0; k < 12; k++) px(90 + k * 0.4, 69 - k, '#7a5230'); }
    steamAt(o, 105, 60, 20);
    smoke(o, 72, 46);
  }

  // ---------- 符案：案面、黃紙、硯、燭；符筆匣在野外是一個打開的匣子 ----------
  const INK = { mo: '#141012', xuemo: '#6a1210' };
  const PX0 = 49, PY0 = 16, PW = 22, PH = 50;
  // 一道符的筆畫：照符譜 id 定一套固定的筆順（程式算，不存圖）
  const GLY = {};
  function glyph(id) {
    if (GLY[id]) return GLY[id];
    let s = 0; for (let i = 0; i < id.length; i++) s = (s * 31 + id.charCodeAt(i)) | 0;
    const r = (k) => hash(s, k), out = [];
    out.push([[4, 4], [18, 4]]); // 頂上一橫
    out.push([[6, 7], [8, 9]], [[16, 7], [14, 9]]); // 兩點
    out.push([[11, 6], [11, 40]]); // 中軸
    const n = 2 + Math.floor(r(1) * 2);
    for (let k = 0; k < n; k++) {
      const y = 13 + k * 8 + Math.floor(r(10 + k) * 3), kind = Math.floor(r(20 + k) * 3);
      if (kind === 0) out.push([[3, y], [19, y], [17, y + 3]]);
      else if (kind === 1) { const p = []; for (let a = 0; a <= 12; a++) { const t = a / 12 * Math.PI * 2.4, rr = 1 + a * 0.4; p.push([11 + Math.cos(t) * rr, y + 2 + Math.sin(t) * rr * 0.7]); } out.push(p); }
      else out.push([[4, y], [8, y + 3], [12, y], [16, y + 3], [19, y]]);
    }
    out.push([[11, 40], [6, 46], [16, 46], [11, 49]]); // 收尾的一勾
    // 攤成一個個像素點（照筆順）
    const pts = [];
    out.forEach((pl, si) => { for (let i = 1; i < pl.length; i++) { const [x0, y0] = pl[i - 1], [x1, y1] = pl[i], m = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0))); for (let j = 0; j <= m; j++) pts.push([x0 + (x1 - x0) * j / m, y0 + (y1 - y0) * j / m, si === 3]); } });
    return (GLY[id] = pts);
  }
  function fu(ctx, o) {
    c = ctx; c.imageSmoothingEnabled = false; c.globalAlpha = 1;
    const wild = o.src !== 'bld', ink = INK[o.lead] || INK.mo;
    bg(wild ? Object.assign({}, o, { place: null }) : Object.assign({}, o, { place: 'shrine' }));
    if (!wild) {
      for (let y = 42; y < 72; y++) { const w = 54 + (y - 42) * 0.2; rect(60 - w, y, w * 2, 1, y === 42 ? '#7a4a2a' : y % 4 ? '#4a2a18' : '#42251a'); }
      rect(0, 72, W, 8, '#2a160c'); rect(0, 72, W, 1, '#5a321c');
      // 燭：右邊一支，火光
      rect(100, 40, 4, 16, '#e8e0c8'); rect(100, 40, 1, 16, '#fff8e8'); rect(99, 55, 6, 2, '#6a5a3a');
      const fl = 0.6 + 0.4 * Math.sin(o.t * 11); rect(101, 36 - fl, 2, 4, '#f4d070'); px(101, 35 - fl, '#fff0c0'); soft(76, 14, 50, 48, '#f4b050', 0.22);
    } else {
      // 符筆匣：打開的木匣，蓋子立在後面
      rect(28, 28, 64, 26, '#3a2414'); rect(28, 28, 64, 1, '#5a3a22'); rect(30, 30, 60, 22, '#4a3020');
      rect(24, 54, 72, 18, '#5a3a22'); rect(24, 54, 72, 1, '#7a5232'); rect(24, 71, 72, 1, '#2a1810');
      [[24, 54], [93, 54], [24, 69], [93, 69]].forEach(([x, y]) => rect(x, y, 3, 3, '#c9a24a'));
    }
    // 硯：橢圓的硯池，墨越研越濃；研墨時一支墨條在池裡轉圈
    for (let y = 52; y < 66; y++) for (let x = 10; x < 36; x++) { const dx = (x - 23) / 13, dy = (y - 59) / 7; const d = dx * dx + dy * dy; if (d > 1) continue; px(x, y, d > 0.7 ? '#4a4a50' : d > 0.5 ? '#2e2e34' : mix('#3a3a40', ink, o.inkLv || 0)); }
    if (o.stick) { const sx = 23 + Math.cos(o.inkRot) * 4, sy = 58 + Math.sin(o.inkRot) * 2; rect(sx - 1, sy - 9, 3, 10, '#1a1618'); rect(sx - 1, sy - 9, 1, 10, '#3a3438'); for (let k = 0; k < 5; k++) { const a = o.inkRot - k * 0.5; alpha(0.5 - k * 0.1, () => px(23 + Math.cos(a) * 5, 59 + Math.sin(a) * 2.5, '#6a6a74')); } }
    // 黃紙（鋪紙：從上往下展開）
    const ph = Math.round(PH * (o.paper || 0));
    if (ph > 0) {
      rect(PX0 + 1, PY0 + 1, PW, ph, 'rgba(0,0,0,0.35)');
      rect(PX0, PY0, PW, ph, '#e6c45a'); rect(PX0, PY0, PW, 1, '#f4dc84'); rect(PX0, PY0, 1, ph, '#f0d470'); rect(PX0 + PW - 1, PY0, 1, ph, '#b8962c'); rect(PX0, PY0 + ph - 1, PW, 1, '#b8962c');
      for (let k = 0; k < 20; k++) px(PX0 + 1 + hash(k, 51) * (PW - 2), PY0 + 1 + hash(k, 53) * (ph - 2), '#d4ae46');
      if (ph < PH) { rect(PX0 - 1, PY0 + ph - 2, PW + 2, 3, '#c8a040'); rect(PX0 - 1, PY0 + ph - 2, PW + 2, 1, '#f4dc84'); } // 還捲著的那一截
    }
    // 筆畫：照筆順一筆一筆出來（畫壞的在後半抖、墨點亂濺）
    const G0 = glyph(o.rid || 'x'), n = Math.floor(G0.length * (o.strokes || 0));
    for (let i = 0; i < n; i++) {
      const [x, y, thick] = G0[i], j = o.wobble && i > G0.length * 0.45 ? (hash(i, 61) - 0.5) * 3 : 0;
      rect(PX0 + x + j, PY0 + y + j * 0.5, thick ? 3 : 2, 2, ink);
      if (o.wobble && i > G0.length * 0.5 && hash(i, 67) < 0.08) { px(PX0 + x + 2, PY0 + y + 1, ink); px(PX0 + x - 1, PY0 + y + 2, ink); }
    }
    if (o.smear > 0) alpha(o.smear * 0.7, () => { rect(PX0 + 5, PY0 + 24, 12, 5, ink); rect(PX0 + 7, PY0 + 22, 9, 9, ink); });
    if (o.blot > 0) { const r = o.blot * 13; for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = Math.hypot(x, y * 1.2) / r; if (d < 1 && hash(Math.round(x) + 40, Math.round(y) + 40) < 1.25 - d) px(PX0 + 11 + x, PY0 + 26 + y, ink); } }
    // 筆：筆尖在目前那一點，收筆時抬起
    if (o.brush) {
      const p = G0[Math.max(0, n - 1)] || [11, 4], lift = o.brush.lift * 22, tx = PX0 + p[0], ty = PY0 + p[1] - lift;
      for (let k = 0; k < 18; k++) { px(tx + 2 + k * 0.5, ty - 3 - k, k % 4 ? '#9a7a3a' : '#6a5020'); px(tx + 3 + k * 0.5, ty - 3 - k, '#7a5a28'); }
      rect(tx, ty - 3, 3, 3, '#e8e0d0'); px(tx, ty - 1, ink); px(tx + 1, ty, ink);
    }
    if (o.glow && o.glowA > 0) { // 符成：紙上透出一道光，往上直衝
      alpha(o.glowA * 0.45, () => rect(PX0 - 2, PY0 - 2, PW + 4, PH + 4, o.glow));
      for (let k = 0; k < 5; k++) alpha(o.glowA * (0.5 + 0.5 * Math.sin(o.t * 10 + k)), () => rect(PX0 + 2 + k * 4.5, 0, 2, PY0 + 4, k % 2 ? '#fff6d8' : o.glow));
    }
    glowAt(Object.assign({}, o, { glowA: o.glowA * 0.6 }), PX0 + PW / 2, PY0 + PH / 2, PW / 2 + 2);
    smoke(o, PX0 + 11, PY0 + 20);
  }

  // ---------- 灶：營火（烤架）、行腳鍋（吊在三腳架上）、客棧的磚灶（大鍋、醃甕） ----------
  function foodCol(o, i) { const col = o.col || ['#3a2a14', '#6b5030', '#a5865a', '#cfb488', '#efe2c8']; return mix(col[i], '#24160c', (o.char || 0) * 0.85 + (o.cook || 0) * 0.2); }
  function chunks(o, cx, cy, w) { // 鍋裡、架上的料：幾塊，烤的時候翻面
    for (let k = 0; k < 5; k++) { const x = cx - w / 2 + hash(k, 71) * (w - 7), y = cy - 3 + Math.round(Math.sin(o.t * 4 + k) * (o.cook ? 1 : 0)) - (o.lift || 0) * 8; rect(x, y, 7, 4, foodCol(o, 2)); rect(x, y, 7, 1, foodCol(o, 3)); rect(x, y + 3, 7, 1, foodCol(o, 1)); px(x + 2, y + 1, foodCol(o, 4)); }
  }
  function peng(ctx, o) {
    c = ctx; c.imageSmoothingEnabled = false; c.globalAlpha = 1;
    const kind = o.kind || 'fire';
    if (kind === 'inn') {
      bg(Object.assign({}, o, { place: 'inn' }));
      bricks(98, 0, 110, 40, '#5a3424', '#4a2a1c', '#22140c'); // 煙囪
      bricks(12, 40, 108, 76, '#6a3e2a', '#5a3222', '#2a1810'); rect(10, 37, 100, 4, '#5a5048'); rect(10, 37, 100, 1, '#7a7068');
      rect(48, 60, 24, 14, '#0e0806'); alpha((o.fire || 0) * 0.9 + 0.08, () => { rect(50, 68, 20, 4, '#b5382c'); rect(53, 70, 14, 2, '#f4a552'); });
      for (let x = 50; x < 70; x++) { const h = (o.fire || 0) * 6 * (0.5 + 0.5 * Math.sin(x * 2 + o.t * 14)); for (let k = 0; k < h; k++) px(x, 71 - k, k < h / 2 ? '#f4d070' : '#e07a2a'); }
      // 大鍋：嵌在灶面上
      for (let y = 30; y < 43; y++) for (let x = 32; x < 88; x++) { const dx = (x - 60) / 27, dy = (y - 36) / 6, d = dx * dx + dy * dy; if (d > 1) continue; px(x, y, d > 0.8 ? (y < 35 ? '#6a6a70' : '#3a3a3e') : d > 0.66 ? '#1a1a1c' : o.food && L_BROTH(o) ? mix(foodCol(o, 1), foodCol(o, 2), (36 - y) / 12 + 0.4) : '#141214'); }
      if (o.food) { if (L_BROTH(o)) { brothFx(o, 60, 36, 40); chunks(Object.assign({}, o, { cook: 0 }), 60, 37, 30); } else chunks(o, 60, 36, 34); }
      for (let k = 0; k < 16; k++) { px(76 + k, 34 - k * 1.1, '#8a6038'); px(77 + k, 34 - k * 1.1, '#6a4428'); } // 杓子
      rect(72, 34, 6, 3, '#8a6038');
      // 醃甕：灶面左邊，醃的時候料下甕、最後蓋上
      if (o.method === 'yan' || o.jar > 0) {
        rect(16, 20, 14, 17, '#7a4a2a'); rect(14, 24, 18, 10, '#7a4a2a'); rect(15, 24, 2, 10, '#9a6a3a'); rect(18, 18, 10, 3, '#5a3420');
        const lp = o.jar > 1 ? o.jar - 1 : 0, ly = 18 - 8 * (1 - lp), lx = 18 + 10 * (1 - lp);
        rect(lx - 1, ly - 2, 12, 2, '#8a5a32'); rect(lx + 3, ly - 4, 4, 2, '#6a4422');
        if (o.jar > 0 && o.jar <= 1) alpha(0.8, () => rect(19, 19, 8, 1, foodCol(o, 2)));
      }
      steamAt(o, 60, 32, 36); glowAt(dim(o), 60, 36, 18); smoke(o, 60, 34);
      if (o.haze > 0) haze(o, 60, 30);
      return;
    }
    bg(Object.assign({}, o, { place: null }));
    // 石圈與柴、火
    rect(42, 64, 36, 3, '#4a2e1a'); rect(42, 64, 36, 1, '#6a4428');
    for (let k = 0; k < 9; k++) { const x = 34 + k * 6, y = 68 + (k % 2); rect(x, y, 5, 4, '#4a4640'); rect(x, y, 4, 1, '#6a645a'); px(x + 4, y + 3, '#2a2824'); }
    fire(Object.assign({}, o, { src: 'wild' }));
    if (kind === 'pot_walk') {
      // 三腳架、鐵鍊、吊鍋
      [[36, 72], [84, 72], [66, 74]].forEach(([x1, y1]) => { for (let k = 0; k <= 64; k++) { const u = k / 64; px(60 + (x1 - 60) * u, 6 + (y1 - 6) * u, k % 7 ? '#5a3a1e' : '#3a2412'); } });
      for (let y = 7; y < 26; y++) px(60, y, y % 2 ? '#7a7a80' : '#4a4a50');
      for (let x = 46; x <= 74; x++) { const yy = 27 - Math.round(Math.sqrt(Math.max(0, 196 - (x - 60) * (x - 60))) * 0.3); px(x, yy, '#3a3a3e'); }
      for (let y = 28; y < 52; y++) { const t = (y - 28) / 24, w = Math.round(16 - t * t * 8); for (let x = 60 - w; x <= 60 + w; x++) px(x, y, x === 60 - w || x === 60 + w || y === 51 ? '#0e0e10' : x < 60 - w + 4 ? '#4a4a50' : '#2a2a2e'); }
      for (let x = 44; x <= 76; x++) { px(x, 28, '#5a5a60'); px(x, 29, '#1a1a1c'); }
      if (o.food) { for (let x = 46; x <= 74; x++) { px(x, 29, foodCol(o, 2)); px(x, 30, foodCol(o, 1)); } chunks(Object.assign({}, o, { cook: 0 }), 60, 30, 22); brothFx(o, 60, 29, 26); } // 湯面與浮著的料
      steamAt(o, 60, 28, 26); glowAt(dim(o), 60, 30, 16); smoke(o, 60, 28);
      return;
    }
    // 營火：兩支叉架、一根烤桿，料架在火上翻面（燻＝濃煙包著）
    [[34, 0], [84, 1]].forEach(([x]) => { rect(x, 38, 2, 28, '#5a3a1e'); px(x - 1, 37, '#5a3a1e'); px(x + 2, 37, '#5a3a1e'); px(x - 2, 36, '#5a3a1e'); px(x + 3, 36, '#5a3a1e'); });
    rect(30, 38, 60, 1, '#7a5a32'); rect(30, 39, 60, 1, '#4a3420');
    rect(88, 37, 3, 3, '#6a4a2a'); // 把手
    if (o.food) {
      const turn = Math.sin(o.t * (o.cook ? 6 : 0)), y0 = 39 - (o.lift || 0) * 6;
      for (let k = 0; k < 3; k++) { const x = 44 + k * 12; for (let yy = -4; yy <= 4; yy++) { const w = Math.round(5 - Math.abs(yy) * 0.6); rect(x - w + 6, y0 + yy, w * 2, 1, yy * turn > 1 ? foodCol(o, 3) : yy * turn < -1 ? foodCol(o, 1) : foodCol(o, 2)); } }
      if (o.cook > 0 && !(o.char > 0.5)) for (let k = 0; k < 6; k++) { const ph = frac(o.t * 1.6 + hash(k, 77)); alpha(1 - ph, () => px(46 + hash(k, 79) * 30, 44 + ph * 16, '#f4d070')); } // 油滴下去、火一閃
    }
    if (o.haze > 0) haze(o, 60, 36);
    glowAt(dim(o), 60, 40, 18); smoke(o, 60, 36);
  }
  const dim = (o) => (o.char > 0 ? Object.assign({}, o, { glowA: o.glowA * 0.35 }) : o); // 燒過頭：品級的光壓暗，黑煙看得見
  const L_BROTH = (o) => o.method === 'zhu' || o.kind === 'pot_walk';
  function brothFx(o, cx, cy, w) {
    const n = Math.round(3 + (o.bubble || 0) * 10);
    for (let k = 0; k < n; k++) { const sp = 1.2 + (o.bubble || 0) * 4, cyc = Math.floor(o.t * sp + hash(k, 5)), ph = frac(o.t * sp + hash(k, 5)); const x = cx - w / 2 + Math.floor(hash(k, 21 + cyc) * w), y = cy - 1 + Math.floor(hash(k, 40 + cyc) * 3); if (ph < 0.3) px(x, y, foodCol(o, 4)); else if (ph < 0.5) { px(x - 1, y, foodCol(o, 4)); px(x + 1, y, foodCol(o, 4)); } }
  }
  function haze(o, cx, cy) { // 燻：一大團灰白的煙包住料
    for (let k = 0; k < 16; k++) { const life = frac(o.t * 0.4 + hash(k, 83)), r = 3 + Math.round(life * 9), x = cx - 22 + hash(k, 85) * 44 + Math.sin(life * 3 + k) * 4, y = cy + 4 - life * 34; alpha(o.haze * (1 - life) * 0.55, () => rect(x - r / 2, y - r / 2, r, r, k % 2 ? '#8a8478' : '#a8a296')); }
  }

  // ---------- 皮架：木架撐開一張皮；刷鞣料、刮、晾 ----------
  const AGENT = { salt: '#e8e2d2', bark: '#7a4a24', beast_brain: '#e2c2b0' };
  function hideW(y) { const t = (y - 14) / 48; return 26 - Math.abs(t - 0.5) * 16 + (t < 0.12 || t > 0.88 ? 4 : 0); } // 上下兩對腿
  function pi(ctx, o) {
    c = ctx; c.imageSmoothingEnabled = false; c.globalAlpha = 1;
    bg(Object.assign({}, o, { place: o.place === 'wild' ? null : 'leather' }));
    // 木架
    [[22, 0], [95, 0]].forEach(([x]) => { rect(x, 6, 4, 70, '#6a4a2a'); rect(x, 6, 1, 70, '#8a6a3a'); rect(x - 3, 74, 10, 3, '#4a3020'); });
    rect(18, 6, 84, 4, '#6a4a2a'); rect(18, 6, 84, 1, '#8a6a3a'); rect(18, 66, 84, 3, '#5a3e22');
    const top = 14, hh = Math.round(48 * (o.hide || 0)), ag = AGENT[o.lead] || AGENT.salt;
    const coatY = top + 48 * (o.coat || 0), scrY = top + 48 * (o.scrape || 0);
    for (let y = top; y < top + hh; y++) {
      const w = hideW(y);
      for (let x = Math.round(60 - w); x <= Math.round(60 + w); x++) {
        let col = (hash(x, y) < 0.12 ? '#6a4a30' : '#8a6040');
        if (y < coatY) col = mix(col, ag, 0.45);
        if (y < scrY) col = mix(mix('#b88a5a', ag, 0.25), '#d0a878', hash(x, y + 3) < 0.15 ? 0.3 : 0);
        if (x === Math.round(60 - w) || x === Math.round(60 + w)) col = '#4a3020';
        px(x, y, col);
      }
      if ((y - top) % 6 === 2) { const w2 = hideW(y); for (let x = 26; x < Math.round(60 - w2); x += 2) px(x, y, '#c8b890'); for (let x = Math.round(60 + w2) + 1; x < 95; x += 2) px(x, y, '#c8b890'); } // 繩子綁在架上
    }
    if (o.blotch > 0) for (let k = 0; k < 6; k++) alpha(o.blotch * 0.75, () => rect(42 + hash(k, 91) * 30, 20 + hash(k, 93) * 36, 4 + hash(k, 95) * 4, 3, '#3a2414'));
    // 刷子：橫著來回刷鞣料
    if (o.brushY >= 0 && o.coat < 1) { const y = coatY, x = 48 + Math.sin(o.t * 9) * 12; rect(x - 6, y - 2, 12, 3, ag); rect(x - 6, y - 4, 12, 2, '#6a4a2a'); for (let k = 0; k < 10; k++) px(x + 6 + k * 0.6, y - 4 - k, '#8a6a3a'); }
    // 刮刀：從上往下刮，皮屑落下
    if (o.scrape > 0 && o.scrape < 1) { const y = scrY, x = 60 + Math.sin(o.t * 7) * 10; rect(x - 9, y, 18, 2, '#9aa0a8'); rect(x - 9, y, 18, 1, '#d8dce0'); rect(x - 12, y - 2, 4, 3, '#6a4a2a'); rect(x + 8, y - 2, 4, 3, '#6a4a2a'); for (let k = 0; k < 8; k++) { const ph = frac(o.t * 2 + hash(k, 97)); alpha(1 - ph, () => px(x - 8 + hash(k, 99) * 16, y + 2 + ph * 20, '#c8a070')); } }
    // 熟鞣：掛上架晾著（一塊木牌）
    if (o.hang > 0) { rect(58, 10, 1, 4 + o.hang * 3, '#c8b890'); rect(55, 14 + o.hang * 3, 7, 5, '#a8884a'); rect(55, 14 + o.hang * 3, 7, 1, '#c8a860'); }
    glowAt(o, 60, 40, 22);
  }
  return { W, H, yao, duan, fu, peng, pi };
})();
