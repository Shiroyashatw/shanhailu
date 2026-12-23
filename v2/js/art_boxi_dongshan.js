'use strict';
/* V2-9H 東山與海內海外的玩：畫。地圖物件（投壺的銅壺、射覆的石桌、齒輪匣、飛車賽押注的棚子、押魚的網架）、
 * 面板上那塊會動的畫（投壺、射覆、齒輪匣、飛車賽、押魚）、小圖、側身的機關飛車。畫法照 art_boxi.js（俯視、左上受光、外框 OUT，不畫屋頂）。規則在 boxi_dongshan.js。
 * 物件 7320–7359：7320 銅壺、7321 射覆石桌、7322 齒輪匣、7323 飛車賽押注的棚子、7324 押魚的網架。 */
Object.assign(O, { BXD_POT: 7320, BXD_STONE: 7321, BXD_GEAR: 7322, BXD_FLYB: 7323, BXD_NET: 7324 });
const BXD_CU = ['#4a2a14', '#7a4a20', '#b0722e', '#dca050', '#f4d488'];   // 銅：暗到亮

function buildBoxiDongSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(20,16,30,.2)', x + 1, y, w - 2, 1); R(g, 'rgba(20,16,30,.26)', x, y + 1, w, 1); };
  const cu = BXD_CU, wood = ['#3a2618', '#5a3c26', '#7a5434', '#9a7048'];
  // 投壺的銅壺：細長頸、兩隻耳，壺口插著幾支箭
  defObj(O.BXD_POT, 16, 26, 1, 1, (g) => {
    shadow(g, 3, 24, 10);
    R(g, OUT, 4, 15, 8, 10); R(g, cu[1], 5, 16, 6, 8); R(g, cu[2], 5, 16, 3, 7); R(g, cu[3], 6, 17, 1, 4);   // 壺肚
    R(g, OUT, 6, 8, 4, 8); R(g, cu[2], 7, 9, 2, 7); R(g, cu[3], 7, 9, 1, 5);   // 頸
    R(g, OUT, 2, 8, 3, 4); R(g, cu[2], 3, 9, 1, 2); R(g, OUT, 11, 8, 3, 4); R(g, cu[2], 12, 9, 1, 2);   // 兩耳
    R(g, OUT, 5, 7, 6, 2); R(g, cu[4], 6, 7, 4, 1);   // 壺口
    for (const [x, h] of [[6, 7], [8, 9], [9, 5]]) { R(g, '#8a6a3a', x, 7 - h, 1, h); R(g, '#e8e0c8', x - 1, 7 - h, 3, 2); }   // 箭尾的羽
    R(g, '#8a6a3a', 12, 2, 1, 7); R(g, '#e8e0c8', 11, 1, 3, 2);   // 掛在耳上的一支
  });
  // 射覆的石桌：一塊青石桌面，上面倒扣一只黑陶碗
  defObj(O.BXD_STONE, 16, 16, 1, 1, (g) => {   // 桌腳往上收：靠著南邊的牆，牆頭會蓋住格子最下面幾排
    R(g, 'rgba(20,16,30,.3)', 1, 12, 15, 2);
    R(g, OUT, 0, 4, 16, 9); R(g, '#c8b894', 1, 5, 14, 7); R(g, '#e4d6b4', 1, 5, 14, 2); R(g, '#9a8a6a', 1, 11, 14, 1);
    R(g, OUT, 4, 0, 8, 8); R(g, '#2a2622', 5, 1, 6, 6); R(g, '#5a544a', 5, 1, 2, 4); R(g, OUT, 6, 0, 4, 1);   // 倒扣的碗
    R(g, OUT, 12, 6, 3, 4); R(g, '#efe6cf', 13, 7, 1, 2); R(g, '#c8302a', 13, 7, 1, 1);   // 一卷題紙
  });
  // 齒輪匣：高的銅櫃，正面四個小窗、側邊一個大齒輪（會轉）、頂上一捲發條；三種櫃色
  defObj(O.BXD_GEAR, 16, 28, 3, 2, (g, v, f) => {
    const body = [['#3a4a46', '#4e625c'], ['#4a3424', '#644830'], ['#32384a', '#464e64']][v];
    shadow(g, 1, 26, 14);
    R(g, OUT, 1, 6, 14, 21); R(g, body[0], 2, 7, 12, 19); R(g, body[1], 2, 7, 12, 2); R(g, cu[2], 2, 7, 12, 1); R(g, cu[1], 2, 17, 12, 1);
    R(g, OUT, 3, 10, 10, 5); for (let i = 0; i < 4; i++) R(g, '#efe6cf', 4 + i * 2 + (i > 1 ? 0 : 0), 11, 1, 3);   // 四個小窗
    R(g, cu[3], 4, 19, 8, 2); R(g, OUT, 5, 22, 6, 3); R(g, '#1a1410', 6, 23, 4, 1);   // 出錢口
    // 側邊的大齒輪：兩格輪齒位置交錯
    R(g, OUT, 10, 1, 6, 6); R(g, cu[2], 11, 2, 4, 4); R(g, cu[4], 12, 3, 2, 2);
    for (const [x, y] of f ? [[12, 0], [12, 6], [9, 3], [15, 3]] : [[10, 0], [14, 0], [10, 6], [14, 6]]) R(g, cu[1], x, y, 1, 1);
    R(g, OUT, 1, 2, 7, 4); R(g, '#9aa0a8', 2, 3, 5, 2); R(g, '#d8dde2', 3 + f, 3, 2, 1);   // 頂上的發條
  });
  // 飛車賽押注的棚子：寬兩格。櫃台、藍白布幔、一根風袋竿、櫃上一架小飛車模型
  defObj(O.BXD_FLYB, 32, 26, 1, 4, CCD.BXD_FLYB);
  OBJSPR[O.BXD_FLYB].ox = 0;
  // 押魚的網架：兩根竹竿撐一張濕網，底下一只魚簍
  defObj(O.BXD_NET, 16, 24, 1, 2, (g, v, f) => {
    shadow(g, 1, 22, 14);
    R(g, OUT, 1, 2, 3, 20); R(g, '#8a9a5a', 2, 2, 1, 20); R(g, OUT, 12, 2, 3, 20); R(g, '#8a9a5a', 13, 2, 1, 20);
    R(g, OUT, 3, 3, 10, 1); for (let y = 5; y < 15; y += 3) R(g, '#5a6a6a', 4, y + (f && y % 2 ? 1 : 0), 8, 1); for (let x = 5; x < 12; x += 3) R(g, '#5a6a6a', x, 4, 1, 12);
    R(g, OUT, 4, 15, 8, 7); R(g, '#9a7a48', 5, 16, 6, 5); R(g, '#c8a868', 5, 16, 6, 1); R(g, '#8ab0c8', 7, 15, 2, 1);   // 魚簍
  });
}
{ const br0 = buildRoadSprites; buildRoadSprites = function () { br0(); buildBoxiDongSprites(); }; }
(function () {
  const d = (id, n, mini, t) => { ODEF[id] = { n, b: true, s: false, l: 0, t, mini }; };
  d(O.BXD_POT, '投壺的銅壺', '#b0722e', '一只細頸銅壺，兩邊各有一隻耳。站在三步外把箭投進去；投進壺口兩分、掛在壺耳一分。');
  d(O.BXD_STONE, '射覆的石桌', '#7a8280', '青石桌上倒扣著一只黑陶碗，碗底下蓋著一樣東西。老學究出三句提示，讓人猜。');
  d(O.BXD_GEAR, '齒輪匣', '#b0722e', '奇肱人做的銅匣：四個輪，拉一把；拉完可以鎖住一個輪再拉一次。側邊的大齒輪轉個不停。');
  d(O.BXD_FLYB, '飛車賽押注的棚子', '#2a5a9a', '藍白布幔底下一張櫃台，黑板上寫著今天兩場飛車的車號與賠率；竿頭的風袋看得出今天的風。');
  d(O.BXD_NET, '押魚的網架', '#5a6a6a', '兩根竹竿撐著一張濕網，底下一只魚簍。船工收網之前，先猜這一網起來的是什麼。');
})();

/* ---------- 側身的機關飛車（朝右，28×16）：銅身、布翅、尾上一具小螺旋；f 兩格翅膀上下 ---------- */
const BXDC = new Map();
function bxdCart(col, f) {
  const k = col + f; if (!BXDC.has(k)) BXDC.set(k, eeCart(col, f)); return BXDC.get(k);
}
// 齒輪匣的輪上符號（24×24）
const BXD_SYM = { gear: '齒輪', spring: '發條', bird: '銅鳥', eye: '三目', cart: '飛車', x: '空齒' };
const BXDI = new Map();
function bxdSym(k) {
  if (BXDI.has(k)) return BXDI.get(k);
  const cv = eeSym(k); BXDI.set(k, cv);
  return cv;
}
// 押什麼的小圖：輪上的符號，鎖的那一個加一道銅閂
const bxdSymURL = (k, lock) => bxURL(`bxds${k}${lock ? 'L' : ''}`, 32, 32, (g) => { g.drawImage(bxdSym(k), 4, 4); if (lock) { R(g, OUT, 0, 13, 32, 6); R(g, BXD_CU[3], 1, 14, 30, 4); } });

/* ---------- 投壺：側面看，左邊你（或對手）站著投，右邊一只銅壺；箭照力道畫拋物線 ---------- */
function bxdDrawTouhu(g, W, H, now, A) {
  eeHall(g, W, H);
  const L = A.live, O0 = L || (A.res && A.res.out), me = O0 ? O0.me : [], op = O0 ? O0.op.slice(0, L ? L.on : 5) : [], potX = 640, potY = 196;
  eePut(g, eePot(), potX - 56, potY - 124, 2);
  // 投的人（側面）：你、或對手；拿箭的手舉著
  const opTurn = L && L.ph === 'opp', px = 110, foe = L && (L.opp === 'cd' ? CDT.foe : DEF[L.opp === 'jun' ? 'zd_thjun' : 'zd_thshi']);
  eePut(g, eeCv('thsh', 40, 8, (q) => eeEll(q, 20, 4, 19, 3, 'rgba(16,10,20,.4)')), px - 32, 189, 2); eePut(g, charSprite(opTurn && foe ? foe.look : plook(), 2 + 24), px - 36, 104, 6);
  R(g, OUT, px - 2, 160, 38, 14); R(g, shade((opTurn && foe ? foe.look : plook()).cloth || '#3a6a9a', 1.2), px, 162, 24, 10); R(g, '#f0c49c', px + 24, 162, 10, 10);
  if (L && (L.ph === 'pow' || L.ph === 'aim')) { g.save(); g.translate(px + 64, 166); g.rotate(-Math.PI / 2); eePut(g, eeDart(), -7, -50, 2); g.restore(); }
  // 已經投中的箭插在壺口、掛在耳上
  me.concat(op).filter(s => s.sc > 0).forEach((s, i) => { const x = s.sc === 2 ? potX - 6 + (i % 4) * 4 : potX + (s.a < 0 ? -21 : 21), y = s.sc === 2 ? potY - 114 : potY - 106; eePut(g, eeDart(), x - 6, y - 46, 2); }); eePut(g, eeCv('thlip', 14, 4, (q) => { R(q, OUT, 0, 0, 14, 4); R(q, '#f0c070', 1, 1, 12, 1); R(q, '#c07c3c', 1, 2, 12, 1); }), potX - 14, potY - 113, 2);
  // 飛著的那一支
  if (L && (L.ph === 'fly' || L.ph === 'opp')) {
    const s = L.ph === 'fly' ? me[me.length - 1] : L.op[L.on - 1], u = Math.min(1, (now - L.fl) / TH.fly), land = bxdLandX(s, potX), y1 = s.sc === 2 ? potY - 114 : s.sc ? potY - 106 : potY - 4;
    const at = (v) => [150 + (land - 150) * v, 136 + (y1 - 136) * v - Math.sin(v * Math.PI) * 120], [x, y] = at(u), [x2, y2] = at(Math.min(1, u + 0.02)), ang = Math.atan2(y2 - y, x2 - x || 1);
    g.save(); g.translate(x, y); g.rotate(ang); g.rotate(-Math.PI / 2); eePut(g, eeDart(), -7, -30, 2); g.restore();
    if (u >= 1) ctext(g, TH_TXT[s.why], land, s.sc ? potY - 140 : potY - 20, { al: 'center', b: 1, sz: 18, c: s.sc ? '#f2d27a' : '#ee6a5c' });
  }
  // 記分：你、對手各五格
  const row = (y, who, L5, cur) => { ctext(g, who, 180, y, { sz: 14, b: 1, al: 'right', c: cur ? '#f2d27a' : '#efe6cf' }); for (let i = 0; i < 5; i++) { const s = L5[i], x = 196 + i * 30; eeTile(g, x, y - 12, 24, 24, !s ? '#4a3a44' : s.sc === 2 ? '#d8942a' : s.sc === 1 ? '#8a7a40' : '#a03a34'); if (s) ctext(g, String(s.sc), x + 12, y, { al: 'center', b: 1, sz: 13 }); }
    ctext(g, `${L5.reduce((a, s) => a + s.sc, 0)} 分`, 360, y, { sz: 15, b: 1, c: '#f2d27a' }); };
  if (L || (A.res && A.res.out)) {
    const o = L || A.res.out; row(30, '你', o.me, L && (L.ph === 'pow' || L.ph === 'aim')); row(58, THO[o.opp].n.slice(2), o.op.slice(0, L ? L.on : 5), L && L.ph === 'opp');
  } else ctext(g, '押好就開：你跟對手輪流投，各五支', 30, 30, { sz: 15, b: 1, c: '#f2d27a' });
  // 力道條與準星
  if (L && (L.ph === 'pow' || L.ph === 'aim')) {
    const p = L.ph === 'pow' ? thBar(now - L.ts, TH.pp) : L.p, a = L.ph === 'aim' ? thBar(now - L.ts, TH.ap) * 2 - 1 : 0;
    const bx = 30, by = 236, bw = 360;
    ctext(g, '力道', bx, by - 16, { sz: 13, b: 1 }); eeBar(g, bx, by, bw, 18);
    { const zx = bx + 2 + (TH.pow - TH.pw) * (bw - 4), zw = TH.pw * 2 * (bw - 4); R(g, '#4ec24a', zx, by + 2, zw, 14); R(g, '#b4f08a', zx, by + 2, zw, 3); }
    eeCur(g, bx + 2 + p * (bw - 4), by, 18);
    const ax = 470, aw = 380;
    ctext(g, '準頭', ax, by - 16, { sz: 13, b: 1 }); eeBar(g, ax, by, aw, 18);
    const zx = (v) => ax + 2 + (v + 1) / 2 * (aw - 4);
    R(g, '#4ec24a', zx(-TH.mouth), by + 2, zx(TH.mouth) - zx(-TH.mouth), 14); R(g, '#b4f08a', zx(-TH.mouth), by + 2, zx(TH.mouth) - zx(-TH.mouth), 3);
    g.fillStyle = '#e8a83a'; for (const s of [-1, 1]) g.fillRect(Math.min(zx(s * TH.ear[0]), zx(s * TH.ear[1])), by + 2, Math.abs(zx(TH.ear[1]) - zx(TH.ear[0])), 14);
    if (L.ph === 'aim') eeCur(g, zx(a), by, 18);
    eeSay(g, L.ph === 'pow' ? '按空白鍵（或點一下畫面）定力道：停在綠的那段' : '再按一下定準頭：綠的進壺口兩分、黃的掛壺耳一分', W / 2, 280, { al: 'center', b: 1, sz: 15, c: '#f2d27a' });
  }
  if (!L && A.res && A.done) {
    const r = A.res, win = r.ret > A.bet;
    g.fillStyle = 'rgba(10,6,4,.8)'; g.fillRect(W / 2 - 260, 236, 520, 44);
    ctext(g, r.out.me.reduce((a, s) => a + s.sc, 0) > r.out.op.reduce((a, s) => a + s.sc, 0) ? `你贏了・+${bxR2(r.ret - A.bet)} 兩` : r.ret === A.bet ? '平手・彩頭退回' : `你輸了・罰酒一杯・−${A.bet} 兩`, W / 2, 258, { al: 'center', b: 1, sz: 18, c: win ? '#8fd07f' : r.ret < A.bet ? '#ee6a5c' : '#efe6cf' });
  }
}
// 箭落在哪（x）：力道照差多少決定落點，投中的落在壺口或壺耳
function bxdLandX(s, potX) { return s.sc === 2 ? potX : s.sc === 1 ? potX + (s.a < 0 ? -21 : 21) : s.why === 'off' ? potX + (s.a < 0 ? -70 : 70) : potX + (s.p - TH.pow) * 900; }

/* ---------- 射覆：當中一只黑碗、左邊三句提示（看過的才亮）、右邊四個選項 ---------- */
function bxdDrawShefu(g, W, H, now, A) {
  eeStudy(g, W, H);
  const L = A.live, R0 = A.res && A.res.out, Q = L || R0;
  const cx = 170, cy = 150, open = !L && R0;
  if (open) { eePut(g, eeCv('sfplate', 60, 22, (q) => { eeEll(q, 30, 12, 29, 9, OUT); eeEll(q, 30, 11, 28, 8, '#f6f2ea'); eeEll(q, 30, 11, 23, 5.5, '#4a78b8'); eeEll(q, 30, 11, 21, 4.5, '#e8e4e0'); }), cx - 60, cy + 14, 2); const ic = itemIcon16(R0.id); g.save(); g.imageSmoothingEnabled = false; g.drawImage(ic, cx - 40, cy - 40, 80, 80); g.restore(); }
  else {   // 倒扣的碗
    eePut(g, eeJarBowl(), cx - 96, cy - 56, 2);
  }
  if (!Q) { ctext(g, '押好就開：老學究把一樣東西蓋在碗底下', 350, 40, { sz: 15, b: 1, c: '#f2d27a' }); ctext(g, '先看一句提示，猜不出來再看下一句；看得越少，彩頭越多。', 350, 70, { sz: 14 }); return; }
  const q = SF_Q[Q.q], lab = ['哪裡出的', '拿來做什麼', '長什麼樣'];
  for (let i = 0; i < 3; i++) {
    const y = 40 + i * 30, on = i < Q.hint;
    ctext(g, `${i + 1}. ${lab[i]}：${on ? q[i + 1] : '（還沒看）'}`, 350, y, { sz: 14, b: on, c: on ? '#efe6cf' : '#7a8280' });
  }
  const opt = bxdSfBoxes(W);
  Q.opts.forEach((id, i) => {
    const [x, y, w, h] = opt[i], right = open && id === q[0], wrong = open && i === R0.pick && !right;
    eeTile(g, x, y, w, h, right ? '#3a8a3a' : wrong ? '#a03a30' : '#48506a', right ? '#ffe070' : '#8a96b8');
    ctext(g, `${i + 1}　${ITEMS[id].n}`, x + 14, y + h / 2, { sz: 16, b: 1, c: right ? '#f2d27a' : '#efe6cf' });
  });
  if (L) {
    const [x, y, w, h] = bxdSfBoxes(W)[4];
    if (Q.hint < 3) { eeTile(g, x, y, w, h, '#7a4a2a', '#e8b850'); ctext(g, `空白鍵：再看一句（猜中拿回 ${SF.pay[Q.hint]} 兩）`, x + w / 2, y + h / 2, { al: 'center', sz: 14, b: 1, c: '#f2d27a' }); }
    ctext(g, `按 1–4（或點選項）猜；現在猜中拿回 ${SF.pay[Q.hint - 1]} 兩`, 350, H - 18, { sz: 13, c: '#c8d4c4' });
  } else ctext(g, `碗底下是：${ITEMS[q[0]].n}`, cx, H - 36, { al: 'center', b: 1, sz: 16, c: '#f2d27a' });
}
// 射覆畫面上四個選項與「再看一句」的位置 [x, y, w, h]
const bxdSfBoxes = (W) => [[350, 136, 250, 40], [612, 136, 250, 40], [350, 186, 250, 40], [612, 186, 250, 40], [350, 236, 512, 32]];

/* ---------- 齒輪匣：銅櫃、四個輪一個一個停、鎖住的輪上一道銅閂 ---------- */
function bxdDrawGear(g, W, H, now, A) {
  const r = A.res, out = r && r.out, t = r ? now - A.t0 : 99999, stops = [800, 1100, 1400, 1700], strip = GB.strip;
  const bx = 280, by = 14, bw = 440, cu = BXD_CU;
  eeBg(g, 'gearbox' + A.v % 3, W, H, (q, w, h) => { eeDenBack(q, w, h, 5); eeTile2(q, 6, 4, 104, 141, '#2c1e2e'); eeCab(q, 137, 8, 226, 134, ['#3a7a72', '#8a5638', '#566a9a'][A.v % 3], ramp('#c07c3c'), [0, 1, 2, 3].map(i => [150 + i * 51, 33, 46, 70])); eeTray(q, 190, 122, 90, 1); });
  eePut(g, eeGear(eeF(now, 110, 8)), bx + bw - 54, by + 190, 2);
  ctext(g, '齒輪匣・四個輪', bx + 20, by + 26, { b: 1, sz: 17, c: '#f2d27a' });
  for (let i = 0; i < 4; i++) {
    const wx = bx + 20 + i * 102, wy = by + 52, ww = 92, wh = 140, held = out && out.lk === i, spin = r && !A.done && t < stops[i] && !held;
    g.save(); g.beginPath(); g.rect(wx, wy, ww, wh); g.clip();
    const res = out ? out.r[i] : ['gear', 'spring', 'bird', 'cart'][i], si = strip.indexOf(res) + strip.length * 4;
    const off = spin ? (t / 1000) * 12 + i * 2.7 : si, base = Math.floor(off), frac = off - base;
    for (let j = -2; j <= 2; j++) { const k = strip[((base + j) % strip.length + strip.length) % strip.length], im = bxdSym(k); g.drawImage(im, wx + ww / 2 - 26, wy + wh / 2 - 26 + (j - frac) * 60, 52, 52); }
    if (spin) { g.fillStyle = 'rgba(239,230,207,.35)'; g.fillRect(wx, wy, ww, wh); }
    eeReelSh(g, wx, wy, ww, wh); g.restore();
    if (held) { g.strokeStyle = cu[4]; g.lineWidth = 4; g.strokeRect(wx - 2, wy - 2, ww + 4, wh + 4); g.fillStyle = OUT; g.fillRect(wx + ww / 2 - 22, wy + wh - 4, 44, 20); g.fillStyle = cu[3]; g.fillRect(wx + ww / 2 - 20, wy + wh - 2, 40, 16); ctext(g, '鎖住', wx + ww / 2, wy + wh + 6, { al: 'center', b: 1, sz: 13, c: '#1a1410', sh: false }); }
  }
  eePayline(g, bx + 10, bx + bw - 14, by + 122);
  // 左邊賠率
  ctext(g, '賠率（押 1 兩）', 24, 24, { b: 1, sz: 14, c: '#e8c878' }); ctext(g, '四個一樣 ／ 三個一樣', 24, 44, { sz: 12, c: '#9bb0ab' });
  ['cart', 'eye', 'bird', 'spring', 'gear'].forEach((k, i) => { g.drawImage(bxdSym(k), 24, 56 + i * 40, 30, 30); ctext(g, `${GB.pay4[k]} ／ ${GB.pay3[k]}`, 64, 71 + i * 40, { sz: 14, c: '#efe6cf' }); });
  ctext(g, '空齒不算', 24, 268, { sz: 12, c: '#9bb0ab' });
  if (r && A.done) {
    ctext(g, r.ret ? out.name : '沒成', 800, 120, { al: 'center', b: 1, sz: 20, c: r.ret ? '#f2d27a' : '#9bb0ab' });
    if (r.ret) ctext(g, `+${bxR2(r.ret)} 兩`, 800, 156, { al: 'center', b: 1, sz: 22, c: '#8fd07f' });
    if (out.canLock) ctext(g, '可以鎖一個輪再拉', 800, 200, { al: 'center', sz: 13, c: '#e8c878' });
  }
}

/* ---------- 飛車賽：天上五條航道，飛車從左飛到右；有風的日子會有車摔下去 ---------- */
function bxdDrawFly(g, W, H, now, A) {
  const r = A.res, out = r && r.out, L = 70, X1 = W - 80, k = out ? out.k : fcNext(S.t), F = fcField(k), lane = (H - 84) / 5;
  eeFlyBg(g, W, H, now, X1);
  const st = out && fcResult(k), tt = st ? (casAnimOn() && !A.done ? (now - A.t0) / FC.tick : 1e9) : 0;
  F.forEach((ci, i) => {
    const c = FC_CARTS[ci], y = 54 + i * lane; let x = L, dy = 0;
    if (st) { const a = Math.min(st.tr.length - 1, Math.floor(tt)), b = Math.min(st.tr.length - 1, a + 1), u = Math.min(1, tt - a), p = st.tr[a][i] + (st.tr[b][i] - st.tr[a][i]) * u; x = L + (X1 - L) * Math.min(RC_D + 3, p) / RC_D;
      if (st.crash[i] >= 0 && tt > st.crash[i]) { dy = Math.min(H - 70 - y, (tt - st.crash[i]) * 14); eePut(g, eePuff(), Math.round(x) - 40, y + dy - 26, 2); } }
    g.save(); g.translate(x, y + dy); if (dy) g.rotate(Math.min(1.2, dy / 60)); g.scale(2, 2); g.drawImage(bxdCart(c.col, Math.floor(now / 120) % 2), -14, -8); g.restore();
    eeTile(g, 6, y - 12, 24, 24, c.col); ctext(g, `${i + 1}`, 18, y, { al: 'center', b: 1, sz: 14, c: '#fffbe8' });
    const pl = st && st.fin[i] <= tt ? st.order.indexOf(i) + 1 : 0, down = st && st.crash[i] >= 0 && tt > st.crash[i];
    eeSay(g, down ? '摔出場' : pl ? `第 ${pl}` : c.n, down || pl ? x - 34 : x + 36, y, { sz: pl ? 14 : 12, b: !!pl || down, c: down ? '#ee6a5c' : pl === 1 ? '#f2d27a' : '#efe6cf', al: down || pl ? 'right' : 'left' });
  });
  const wl = fcWind(k), wtxt = ['無風', '有風', '大風', '狂風'][wl];
  eeSay(g, `${FC.at[k % 2]} 點那一場・${wtxt}${wl >= 2 ? '：怕風的車可能半途摔出場' : ''}`, 20, 16, { sz: 14, b: 1, c: '#fff6d8' });
  if (r && A.done) { if (FCX.say) { FCX.say(); FCX.say = null; } g.fillStyle = 'rgba(10,6,4,.8)'; g.fillRect(W / 2 - 260, H / 2 - 22, 520, 44); ctext(g, r.txt, W / 2, H / 2, { al: 'center', b: 1, sz: 15, c: '#f2d27a' }); }
  else if (!r) { const d = fcStart(k) - S.t; eeSay(g, `押好就到看台上等：還有${d >= 60 ? ` ${Math.floor(d / 60)} 小時` : ''}${d % 60 ? ` ${d % 60} 分` : ''}開飛`, W / 2, H - 46, { al: 'center', b: 1, sz: 15, c: '#fff6d8' }); }
}
// 押哪架的小圖：飛車側身加車號
function bxdCartURL(ci, j) { return bxURL(`bxdc${ci}_${j}`, 32, 32, (g) => { g.drawImage(bxdCart(FC_CARTS[ci].col, 0), 2, 10); bxText(g, String(j + 1), 6, 6, 11, FC_CARTS[ci].col); }); }

/* ---------- 押魚：黑水上一張網慢慢收起來，起水的那一刻看是什麼 ---------- */
function bxdDrawFish(g, W, H, now, A) {
  eeRiver(g, W, H, now);
  const r = A.res, t = r ? now - A.t0 : 0, up = !r ? 0 : A.done ? 1 : Math.min(1, t / (YF.ms - 400)), ny = 250 - up * 130;
  for (let i = 0; i < 38; i++) { const u = i / 38; R(g, i % 2 ? '#e8d8a8' : '#b8a070', Math.round(212 + (520 - 212) * u), Math.round(98 + (ny - 40 - 98) * u), 8, 4); }
  eePut(g, eeNet(), 432, Math.round(ny) - 48, 2);
  if (r && A.done) { const c = YF.c[r.out.c]; g.save(); g.imageSmoothingEnabled = false; for (const [dx, dy] of [[-40, -6], [0, -2], [-20, -18]]) g.drawImage(bxdFishCv(r.out.c), 488 + dx * 0.6, ny - 44 + dy, 64, 64); g.restore(); ctext(g, `起網：${c.n}`, 520, 60, { al: 'center', b: 1, sz: 22, c: '#f2d27a' }); }
  else ctext(g, r ? '收網……' : '押好，船工就收網', 520, 60, { al: 'center', b: 1, sz: 18 });
  eeTile(g, 626, 92, 210, 142, '#2a3048', '#8a96b8'); ctext(g, '賠率（押 1 兩拿回）', 640, 110, { sz: 14, b: 1, c: '#e8c878' }); YF.c.forEach((c, i) => ctext(g, `${c.n}　${c.ret}`, 640, 136 + i * 24, { sz: 14, c: A.pick === c.id ? '#f2d27a' : '#efe6cf' }));
}
// 投壺對手的頭像
const bxdOppURL = (id) => bxURL('bxdo' + id, 32, 32, (g) => portrait(g, DEF[id === 'jun' ? 'zd_thjun' : 'zd_thshi'].look, 0, 0, 2));
// 押魚的四樣（16×16）：雜魚（灰小魚）、墨鱗魚（青黑長魚）、黑水蚌（蚌殼）、黑珍珠（開口的蚌裡一顆黑珠）
const BXDF = [];
function bxdFishCv(i) {
  if (BXDF[i]) return BXDF[i]; const c = BXDF[i] = eeCatch(i);
  return c;
}
const bxdFishURL = (i) => bxURL('bxdf' + i, 32, 32, (g) => { g.imageSmoothingEnabled = false; g.drawImage(bxdFishCv(i), 0, 0, 32, 32); });
