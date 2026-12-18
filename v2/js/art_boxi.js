'use strict';
/* V2-9A 博戲的畫：地圖物件（骰寶桌、跑馬場的白欄杆、看台、押注的棚子、終點旗門）、面板上那塊會動的畫（骰寶的盅與骰、搖錢匣的三個輪）、
 * 押什麼與押多少的小圖、賽馬用的馬（mount.js 的側身換毛色）。畫法照 art.js（俯視、左上受光、外框 OUT，不畫屋頂）。規則在 boxi.js、boxi_race.js。
 * 物件 7000–7049：7000 骰寶桌、7002 看台、7003 押注的棚子、7004 終點旗門、7005 白欄杆。 */
Object.assign(O, { BX_SBT: 7000, BX_STAND: 7002, BX_BOOTH: 7003, BX_GATE: 7004, BX_RAIL: 7005 });

function buildBoxiSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(20,16,30,.2)', x + 1, y, w - 2, 1); R(g, 'rgba(20,16,30,.26)', x, y + 1, w, 1); };
  const wood = ['#3a2618', '#5a3c26', '#7a5434', '#9a7048'], white = ['#8a8a84', '#c8c8c0', '#eeeee6'];
  // 骰寶桌：寬兩格，青布桌面、白漆分格（大、小兩塊，底下一圈點數格），當中一只竹盅
  defObj(O.BX_SBT, 32, 22, 1, 1, (g) => {
    R(g, 'rgba(20,16,30,.3)', 2, 19, 28, 3);
    R(g, OUT, 1, 4, 30, 15); R(g, wood[1], 2, 5, 28, 13); R(g, wood[3], 2, 5, 28, 1); R(g, '#1e4a3e', 4, 7, 24, 9); R(g, '#2a5e4e', 4, 7, 24, 1);
    R(g, '#d8d4c4', 4, 11, 24, 1); R(g, '#d8d4c4', 15, 7, 1, 4); for (let x = 6; x < 28; x += 3) R(g, '#d8d4c4', x, 13, 1, 2);
    R(g, '#b8302a', 6, 8, 3, 2); R(g, '#d8d4c4', 21, 8, 3, 2);   // 大、小兩塊的記號
    R(g, OUT, 13, 5, 6, 6); R(g, '#c8a058', 14, 6, 4, 4); R(g, '#e8c878', 14, 6, 2, 1); R(g, '#8a6a30', 14, 9, 4, 1);   // 竹盅
    R(g, OUT, 3, 18, 2, 3); R(g, OUT, 27, 18, 2, 3);
  });
  OBJSPR[O.BX_SBT].ox = 0;
  // 白欄杆：0 橫的（兩道白橫木）、1 直的（立柱一根）
  defObj(O.BX_RAIL, 16, 16, 2, 1, (g, v) => {
    if (v === 0) { shadow(g, 0, 13, 16); for (const y of [5, 9]) { R(g, OUT, 0, y - 1, 16, 3); R(g, white[1], 0, y, 16, 1); R(g, white[2], 0, y, 16, 1); } for (const x of [2, 12]) { R(g, OUT, x - 1, 3, 3, 11); R(g, white[1], x, 4, 1, 9); } }
    else { R(g, 'rgba(20,16,30,.22)', 6, 3, 5, 13); R(g, OUT, 6, 0, 4, 16); R(g, white[1], 7, 0, 2, 16); R(g, white[2], 7, 0, 1, 16); for (const y of [2, 10]) { R(g, OUT, 5, y, 6, 3); R(g, white[0], 6, y + 1, 4, 1); } }
  });
  // 看台：三層木階，0 空的、1 坐著人（賽日白天）
  defObj(O.BX_STAND, 16, 24, 2, 1, (g, v) => {
    shadow(g, 0, 22, 16);
    for (let i = 0; i < 3; i++) { const y = 4 + i * 6; R(g, OUT, 0, y, 16, 7); R(g, wood[2 - (i === 2 ? 1 : 0)], 0, y + 1, 16, 4); R(g, wood[3], 0, y + 1, 16, 1); R(g, wood[0], 0, y + 5, 16, 1); }
    if (v) for (const [x, y, c] of [[2, 2, '#6a4a3a'], [9, 3, '#3a5a6a'], [5, 8, '#8a3a34'], [12, 9, '#5a6a3a'], [3, 14, '#4a4a5a']]) { R(g, OUT, x - 1, y - 1, 5, 6); R(g, c, x, y + 1, 3, 3); R(g, '#e0b890', x, y, 3, 2); }
  });
  // 押注的棚子：寬兩格。四根柱子、上面一圈布簷（中間空著）、櫃台上一塊寫著賠率的黑板與一疊籌
  // 押注的棚子：寬兩格、矮的（後面的掌櫃看得到上半身）。櫃台、兩根矮柱撐一條紅白布幔、櫃上一塊寫著賠率的黑板與一疊籌
  defObj(O.BX_BOOTH, 32, 20, 1, 2, (g, v, f) => {
    shadow(g, 1, 17, 30);
    R(g, OUT, 1, 6, 30, 12); R(g, wood[1], 2, 7, 28, 10); R(g, wood[3], 2, 7, 28, 1); R(g, wood[0], 2, 16, 28, 1);   // 櫃台
    const red = f ? '#c8402a' : '#b8302a'; R(g, OUT, 1, 9, 30, 5); for (let x = 2; x < 30; x += 4) { R(g, red, x, 10, 2, 3); R(g, '#efe6cf', x + 2, 10, 2, 3); }   // 櫃前垂的紅白布幔
    R(g, OUT, 4, 0, 12, 8); R(g, '#1e2a26', 5, 1, 10, 6); for (let i = 0; i < 3; i++) { R(g, '#e8e4d0', 6, 2 + i * 2, 4, 1); R(g, '#f2c050', 11, 2 + i * 2, 3, 1); }   // 黑板
    for (let i = 0; i < 3; i++) { R(g, OUT, 21, 5 - i * 2, 5, 3); R(g, ['#c8a050', '#d8d8de', '#b8302a'][i], 22, 5 - i * 2, 3, 1); }
    for (const x of [0, 29]) { R(g, OUT, x, 3, 3, 15); R(g, wood[2], x + 1, 4, 1, 13); }
  });
  OBJSPR[O.BX_BOOTH].ox = 0;
  // 終點旗門：一根高竿、頂上紅白兩面旗（兩格飄）
  defObj(O.BX_GATE, 16, 32, 1, 2, (g, v, f) => {
    shadow(g, 4, 29, 8); R(g, OUT, 4, 27, 8, 4); R(g, '#8a8a84', 5, 28, 6, 2);
    R(g, OUT, 7, 2, 3, 27); R(g, white[2], 8, 2, 1, 26);
    R(g, OUT, 9, 2 + f, 7, 6); R(g, '#c8302a', 10, 3 + f, 5, 4); R(g, OUT, 0, 9 - f, 8, 5); R(g, '#efe6cf', 1, 10 - f, 6, 3); R(g, OUT, 7, 0, 3, 3); R(g, '#f2c050', 8, 1, 1, 1);
  });
}
{ const br0 = buildRoadSprites; buildRoadSprites = function () { br0(); buildBoxiSprites(); }; }
(function () {
  const d = (id, n, mini, t) => { ODEF[id] = { n, b: true, s: false, l: 0, t, mini }; };
  d(O.BX_SBT, '骰寶桌', '#2a5e4e', '一張鋪青布的方桌，桌面用白漆分了大、小和一圈點數；當中一只竹骰盅。');
  d(O.BX_RAIL, '白欄杆', '#eeeee6', '跑馬場的白欄杆，刷過不知幾遍漆，被看熱鬧的人靠得發亮。');
  d(O.BX_STAND, '看台', '#9a7048', '三層木階，賽日擠滿了人，平常只有幾個閒漢坐著曬太陽。');
  d(O.BX_BOOTH, '押注的棚子', '#c8402a', '紅白布簷底下一張櫃台，黑板上寫著今天每一場的馬和賠率。');
  d(O.BX_GATE, '終點旗門', '#c8302a', '高竿上紅白兩面旗。馬頭先過這根竿子的，就是頭馬。');
})();

/* ---------- 小圖（dataURL，快取） ---------- */
const BXIC = new Map();
const bxURL = (k, w, h, fn) => { if (!BXIC.has(k)) { const [c, g] = mkc(w, h); fn(g); BXIC.set(k, c.toDataURL()); } return BXIC.get(k); };
const BX_PIP = { 1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]], 4: [[0, 0], [2, 0], [0, 2], [2, 2]], 5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]], 6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]] };
// 一顆骰：s 倍的 12×12（白底、圓角、黑點；一點、四點是紅的，民間骰子的樣子）
function bxDie(g, x, y, n, s) {
  s = s || 1; R(g, OUT, x + s, y, 10 * s, 12 * s); R(g, OUT, x, y + s, 12 * s, 10 * s); R(g, '#f4ecd8', x + s, y + s, 10 * s, 10 * s); R(g, '#fffaf0', x + s, y + s, 10 * s, s); R(g, '#c8bca0', x + s, y + 10 * s, 10 * s, s);
  const col = n === 1 || n === 4 ? '#c8302a' : '#2a2a30';
  for (const [i, j] of BX_PIP[n]) R(g, col, x + (2 + i * 3) * s, y + (2 + j * 3) * s, 2 * s, 2 * s);
}
function bxText(g, t, x, y, sz, col) { g.font = `700 ${sz}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = OUT; for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) g.fillText(t, x + dx, y + dy); g.fillStyle = col; g.fillText(t, x, y); }
// 骰寶押什麼的圖：大、小（一顆大骰配字）、任一圍骰（三顆一點）、指定圍骰（三顆同點）、點數（圓籌上寫數字）
function bxSbIcon(id) {
  return bxURL('sb' + id, 32, 32, (g) => {
    if (id === 'big' || id === 'small') { bxDie(g, 4, 4, id === 'big' ? 6 : 1, 2); bxText(g, id === 'big' ? '大' : '小', 22, 24, 15, id === 'big' ? '#f2c050' : '#9fd3f0'); }
    else if (id === 'any3' || id[0] === 't') { const n = id === 'any3' ? 0 : +id.slice(1); for (const [x, y, k] of [[2, 3, 0], [18, 3, 1], [10, 17, 2]]) bxDie(g, x, y, n || [6, 3, 5][k]); if (!n) bxText(g, '任', 26, 26, 12, '#f2c050'); }
    else { R(g, OUT, 4, 3, 24, 26); R(g, OUT, 3, 4, 26, 24); R(g, '#7a1e1a', 4, 4, 24, 24); R(g, '#d8433b', 5, 5, 22, 20); bxText(g, id.slice(1), 16, 15, 14, '#fff4c0'); }
  });
}
// 一個字的圓牌（賽馬的獨贏、位置）
const bxTokURL = (t) => bxURL('tok' + t, 32, 32, (g) => { R(g, OUT, 4, 3, 24, 26); R(g, OUT, 3, 4, 26, 24); R(g, '#2a4a6a', 4, 4, 24, 24); R(g, '#3a6a9a', 5, 5, 22, 20); bxText(g, t, 16, 15, 16, '#fff4c0'); });
// 押多少的圖：一疊籌（越多越高、越貴越亮）
function bxChipURL(n) {
  return bxURL('chip' + n, 32, 32, (g) => {
    const i = n >= 50 ? 3 : n >= 10 ? 2 : n >= 5 ? 1 : 0, k = Math.min(6, 1 + Math.round(Math.log2(n + 1)));
    for (let j = 0; j < k; j++) g.drawImage(DKART.chip(i), 4, 22 - j * 3, 24, 16);
  });
}

/* ---------- 骰寶：青布桌、盅搖幾下、掀開、三顆骰 ---------- */
function bxDrawSicbo(g, W, H, now, A) {
  g.fillStyle = '#16120e'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#1e4a3e'; g.fillRect(20, 20, W - 40, H - 40); g.strokeStyle = '#c8a050'; g.lineWidth = 3; g.strokeRect(20, 20, W - 40, H - 40);
  const r = A.res, out = r && r.out, t = r ? now - A.t0 : 99999, done = !r || A.done;
  // 左邊：大、小兩塊；押的那塊亮
  const zone = (x, lbl, sub, on) => { g.fillStyle = on ? 'rgba(242,192,80,.25)' : 'rgba(0,0,0,.18)'; g.fillRect(x, 50, 150, 90); g.strokeStyle = '#d8d4c4'; g.lineWidth = 2; g.strokeRect(x, 50, 150, 90); ctext(g, lbl, x + 75, 85, { al: 'center', b: 1, sz: 34, c: on ? '#f2c050' : '#efe6cf' }); ctext(g, sub, x + 75, 123, { al: 'center', sz: 12, c: '#c8d4c4' }); };
  zone(50, '小', '4–10 點・1 賠 0.9', A.pick === 'small'); zone(W - 200, '大', '11–17 點・1 賠 0.9', A.pick === 'big');
  // 底下一排點數
  for (let n = 4; n <= 17; n++) { const x = 60 + (n - 4) * ((W - 120) / 14), on = A.pick === 's' + n, hit = done && out && out.d[0] + out.d[1] + out.d[2] === n;
    g.fillStyle = hit ? 'rgba(242,192,80,.5)' : on ? 'rgba(242,192,80,.25)' : 'rgba(0,0,0,.18)'; g.fillRect(x, H - 78, (W - 120) / 14 - 6, 40); ctext(g, String(n), x + ((W - 120) / 14 - 6) / 2, H - 58, { al: 'center', b: 1, sz: 16, c: on || hit ? '#f2c050' : '#efe6cf' }); }
  // 當中：盤子、骰、盅
  const cx = W / 2, cy = 112;
  g.fillStyle = OUT; g.beginPath(); g.ellipse(cx, cy + 26, 96, 30, 0, 0, 7); g.fill(); g.fillStyle = '#d8d0b8'; g.beginPath(); g.ellipse(cx, cy + 24, 92, 26, 0, 0, 7); g.fill();
  const lift = !r ? 0 : t < 1000 ? 0 : Math.min(1, (t - 1000) / 420);
  if (r && lift > 0.3) out.d.forEach((n, i) => bxDie(g, cx - 64 + i * 46, cy + 2 + (i === 1 ? -8 : 0), n, 3));
  if (lift < 1) {
    const sh = r && t < 1000 ? Math.sin(t / 28) * 9 : 0, y = cy - 40 - lift * 150 + (r && t < 1000 ? Math.abs(Math.cos(t / 40)) * -6 : 0);
    g.save(); g.translate(cx + sh, y); g.globalAlpha = 1 - lift * 0.6;
    g.fillStyle = OUT; g.beginPath(); g.ellipse(0, 70, 82, 20, 0, 0, 7); g.fill(); g.fillRect(-78, 10, 156, 62);
    g.fillStyle = '#c8a058'; g.fillRect(-74, 12, 148, 58); g.fillStyle = '#e8c878'; g.fillRect(-74, 12, 18, 58); g.fillStyle = '#8a6a30'; for (let i = -54; i < 74; i += 22) g.fillRect(i, 14, 3, 54);
    g.fillStyle = OUT; g.beginPath(); g.ellipse(0, 12, 78, 18, 0, 0, 7); g.fill(); g.fillStyle = '#d8b068'; g.beginPath(); g.ellipse(0, 12, 74, 15, 0, 0, 7); g.fill();
    g.fillStyle = OUT; g.fillRect(-12, -6, 24, 16); g.fillStyle = '#a87a3a'; g.fillRect(-9, -3, 18, 11);
    g.restore();
  }
  if (r && done) {
    const d = out.d, tt = d[0] + d[1] + d[2], tri = d[0] === d[1] && d[1] === d[2], win = r.ret > A.bet;
    ctext(g, tri ? `圍骰 ${d[0]}` : `${tt} 點・${tt >= 11 ? '大' : '小'}`, cx, 32, { al: 'center', b: 1, sz: 20, c: '#f2d27a' });
    ctext(g, r.ret > 0 ? `+${bxR2(r.ret - A.bet)} ${A.unit || '兩'}` : `−${A.bet} ${A.unit || '兩'}`, cx, H - 20, { al: 'center', b: 1, sz: 18, c: win ? '#8fd07f' : r.ret < A.bet ? '#ee6a5c' : '#efe6cf' });
  } else ctext(g, r ? '搖……' : '押好就開', cx, 32, { al: 'center', b: 1, sz: 18, c: '#efe6cf' });
  ctext(g, `你押：${A.pick ? sbName(A.pick) : '—'}　${A.bet} ${A.unit || '兩'}`, 40, 36, { sz: 14, c: '#e8c878' });
}

/* ---------- 搖錢匣：三個輪真的轉，一個一個停 ---------- */
function bxDrawSlot(g, W, H, now, A) {
  const r = A.res, out = r && r.out, t = r ? now - A.t0 : 99999, stops = [900, 1300, 1700], strip = slotStrip();
  g.fillStyle = '#140c08'; g.fillRect(0, 0, W, H);
  const bx = 250, by = 14, bw = 380, bh = 270;
  g.fillStyle = '#1a0e08'; g.fillRect(bx - 6, by - 6, bw + 12, bh + 12); g.fillStyle = ['#6a3a22', '#3a5050', '#503a58'][A.v % 3]; g.fillRect(bx, by, bw, bh);
  g.fillStyle = '#a87a2a'; g.fillRect(bx, by, bw, 6); g.fillRect(bx, by + 200, bw, 6);
  g.fillStyle = '#0d0806'; g.fillRect(bx + 40, by + 14, bw - 80, 36); g.strokeStyle = '#d8aa4a'; g.lineWidth = 2; g.strokeRect(bx + 40, by + 14, bw - 80, 36);
  ctext(g, `累積獎・三飛車 ${Math.floor(BX.G.slot.pot(A.sid))} 兩`, bx + bw / 2, by + 32, { al: 'center', b: 1, sz: 18, c: '#f2d27a' });
  for (let r0 = 0; r0 < 3; r0++) {
    const wx = bx + 40 + r0 * 104, wy = by + 66, ww = 92, wh = 126, spin = r && !A.done && t < stops[r0];
    g.fillStyle = OUT; g.fillRect(wx - 4, wy - 4, ww + 8, wh + 8); g.fillStyle = '#efe6cf'; g.fillRect(wx, wy, ww, wh);
    g.save(); g.beginPath(); g.rect(wx, wy, ww, wh); g.clip();
    const res = out ? out.r[r0] : SYMS[r0 + 1], si = strip.indexOf(res) + strip.length * 4;
    let off = spin ? (t / 1000) * 14 + r0 * 3.3 : si; if (!spin && r && t - stops[r0] < 160 && t >= stops[r0]) off = si - 0.25 * Math.sin((t - stops[r0]) / 160 * Math.PI);   // 停下來彈一下
    const base = Math.floor(off), frac = off - base;
    for (let j = -2; j <= 2; j++) { const k = strip[((base + j) % strip.length + strip.length) % strip.length]; g.drawImage(DKART.sym(k), wx + ww / 2 - 30, wy + wh / 2 - 30 + (j - frac) * 64, 60, 60); }
    if (spin) { g.fillStyle = 'rgba(239,230,207,.35)'; g.fillRect(wx, wy, ww, wh); }
    g.restore();
  }
  g.strokeStyle = 'rgba(184,48,42,.8)'; g.lineWidth = 2; g.beginPath(); g.moveTo(bx + 30, by + 129); g.lineTo(bx + bw - 30, by + 129); g.stroke();
  const pull = r && t < 400 ? Math.sin(t / 400 * Math.PI) : 0, lx = bx + bw + 22, ly = by + 140, ty = ly - 100 + pull * 100;
  g.fillStyle = '#4a4a54'; g.fillRect(lx - 4, ly - 6, 16, 40); g.strokeStyle = '#6e6e7a'; g.lineWidth = 6; g.beginPath(); g.moveTo(lx + 4, ly); g.lineTo(lx + 4, ty); g.stroke();
  g.fillStyle = OUT; g.beginPath(); g.arc(lx + 4, ty, 14, 0, 7); g.fill(); g.fillStyle = '#b8302a'; g.beginPath(); g.arc(lx + 4, ty, 11, 0, 7); g.fill();
  ctext(g, '賠率', 40, 30, { b: 1, sz: 15, c: '#e8c878' });
  const pay = slotPayOf(A.sid);
  [['fei', '累積獎'], ['dijiang', pay.dijiang], ['xuangui', pay.xuangui], ['dangkang', pay.dangkang], ['wenyao', pay.wenyao]].forEach(([k, p], i) => { for (let j = 0; j < 3; j++) g.drawImage(DKART.sym(k), 30 + j * 30, 46 + i * 42, 30, 30); ctext(g, String(p), 130, 62 + i * 42, { sz: 14, c: k === 'fei' ? '#f2d27a' : '#efe6cf' }); });
  ctext(g, '雜三獸（無空齒）退 1', 30, 270, { sz: 12, c: '#9bb0ab' });
  if (r && A.done) {
    ctext(g, out.jp ? '三飛車！' : r.ret ? (out.r[0] === out.r[1] && out.r[1] === out.r[2] ? '三' + CSTR.sym[out.r[0]] : CSTR.mix) : CSTR.none, 760, 120, { al: 'center', b: 1, sz: out.jp ? 26 : 20, c: r.ret ? '#f2d27a' : '#9bb0ab' });
    if (r.ret) ctext(g, `+${r.ret} 兩`, 760, 156, { al: 'center', b: 1, sz: 22, c: '#8fd07f' });
  }
  if (A.sid === 'gm_dice') { const c = casNight(); ctext(g, `今晚 ${c.sn}/${SL.pulls} 拉・淨 ${c.net > 0 ? '+' : ''}${c.net} 兩`, 760, 250, { al: 'center', sz: 13, c: '#9bb0ab' }); }   // 鬼市骰坊一晚限拉（casino.js）
}

/* ---------- 賽馬的馬：mount.js 的側身（朝左）換毛色、鞍布換號色；回 24×21 的 canvas ---------- */
const BXH = new Map();
function bxHorse(coat, mane, cloth, f) {
  const k = coat.join() + mane + cloth + f; if (BXH.has(k)) return BXH.get(k);
  const keep = { b: MT_C.b, mane: MT_C.mane, mane2: MT_C.mane2, cloth: MT_C.cloth, cloth2: MT_C.cloth2 };
  Object.assign(MT_C, { b: coat, mane, mane2: mane, cloth, cloth2: shade(cloth, 0.75) });
  const [c, g] = mkc(24, 21); try { mtSide(g, f, 0); } finally { Object.assign(MT_C, keep); }
  BXH.set(k, c); return c;
}
