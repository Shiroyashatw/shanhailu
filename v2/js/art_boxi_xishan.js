'use strict';
/* V2-9D 西山的玩的畫：地圖物件（鬥雞的竹圈、雞籠、雞場收注的小桌、驛站的腳力牌）、面板上的鬥雞、划拳的手、挑擔的腳夫、物品圖示（自己養的鬥雞）。
 * 畫法照 art.js（俯視、左上受光、外框 OUT，不畫屋頂）。規則在 boxi_xishan.js。
 * 物件 7200–7239：7200 竹圈（寬兩格、高兩格）、7201 雞籠、7202 收注的小桌、7203 腳力牌。 */
Object.assign(O, { XS_RING: 7200, XS_COOP: 7201, XS_CKDESK: 7202, XS_FOOT: 7203 });

// 公雞的毛色：身、翅、尾、頸羽
const XS_CKC = [
  ['#b8402a', '#7a2a1a', '#1e3a2a', '#e08a3a'], ['#2a2a30', '#1a1a20', '#2a4a5a', '#8a8a92'], ['#e8e0cc', '#c8bca0', '#4a4a50', '#f0e8d8'],
  ['#c8902a', '#8a5a1a', '#2a2a30', '#f0c060'], ['#6a4a3a', '#4a3226', '#1e3a2a', '#a8784a'], ['#8a8a92', '#5a5a64', '#2a2a30', '#c8c8d0']
];
// 一隻側身的公雞（朝右，18×16）；f 0 站、1 撲起來（翅膀張開）、2 低頭啄
function xsCockCv(c, f) {
  const k = 'ck' + c.join() + f; if (XSC.has(k)) return XSC.get(k);
  const [cv, g] = mkc(18, 16), [b, w, t, h] = c, P = { o: OUT, b, B: shade(b, 1.15), w, t, T: shade(t, 1.3), h, r: '#d8302a', y: '#e8b830', e: '#1a1410', l: '#c89a3a' };
  const rows = f === 2 ? [
    '..................', '..................', '..................', '.TT...............', 'TtTT..............', 'TttTT.oooooo......', '.TttToobbbbbo.....',
    '..TtobBwwwwbbo....', '...obBwwwwwbbhho..', '....obBwwwbbhhHho.', '.....obbbbbbhHeHhyy', '......oooooohhhro.', '......l...l..rr...', '......l...l.......', '.....ll..ll.......', '..................'] : [
    '..........rr......', '.........rrrr.....', '........ohhhho....', '........ohHeHhyy..', '.TT.....ohhHHhyo..', 'TtTT...ohhHhhro...', 'TttTT.obbhhhh.....',
    '.TttTobBbbbbbo....', '..TtobBwwwwBbbo...', '...obBwwwwwwBbo...', '....obBBwwwBbbo...', '.....obbbbbbbo....', '......oooooooo....', '......l...l.......', '......l...l.......', '.....ll..ll.......'];
  PX(g, rows.map(r => r.slice(0, 18)), P, 0, 0);
  if (f === 1) { PX(g, ['.oo....', 'owwo...', 'owwwo..', '.owwwo.', '..owwwo'], P, 5, 2); }
  XSC.set(k, cv); return cv;
}
const XSC = new Map();
// 挑擔的腳夫（朝右，16×20）：扁擔兩頭各一只籮筐；f 兩步
function xsPorterCv(cloth, f, load) {
  const k = 'pt' + cloth + f + load; if (XSC.has(k)) return XSC.get(k);
  const [cv, g] = mkc(22, 20);
  R(g, OUT, 2, 6, 18, 2); R(g, '#a07848', 2, 6, 18, 1);   // 扁擔
  const bk = (x) => { R(g, OUT, x, 8, 6, 6 + load); R(g, '#c8a058', x + 1, 9, 4, 4 + load); R(g, '#8a6a30', x + 1, 11, 4, 1); };
  bk(0); bk(16);
  R(g, OUT, 8, 1, 6, 6); R(g, '#e0b890', 9, 2, 4, 4); R(g, '#2a2018', 9, 1, 4, 2);   // 頭
  R(g, OUT, 8, 6, 6, 8); R(g, cloth, 9, 7, 4, 6);   // 身
  const s = f ? [[9, 0], [12, 1]] : [[9, 1], [12, 0]];
  for (const [x, d] of s) { R(g, OUT, x - 1, 13, 3, 6 - d); R(g, '#3a3028', x, 14, 1, 4 - d); }
  XSC.set(k, cv); return cv;
}

function buildXsSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(20,16,30,.2)', x + 1, y, w - 2, 1); R(g, 'rgba(20,16,30,.26)', x, y + 1, w, 1); };
  const bam = ['#5a6a2a', '#7a8a3a', '#a8b85a'];
  // 竹圈：寬兩格、高兩格。一圈竹樁圍著一塊踩實的黃土；1 是開場的時候，圈裡兩隻雞對著
  defObj(O.XS_RING, 32, 32, 2, 2, (g, v, f) => {
    R(g, 'rgba(20,16,30,.25)', 2, 28, 28, 3);
    R(g, OUT, 3, 5, 26, 24); R(g, '#b0905a', 4, 6, 24, 22); for (let i = 0; i < 18; i++) R(g, '#9a7a48', 5 + (i * 7) % 22, 8 + (i * 5) % 18, 2, 1);
    for (let x = 3; x < 29; x += 3) for (const y of [3, 25]) { R(g, OUT, x, y, 3, 6); R(g, bam[1], x + 1, y + 1, 1, 4); R(g, bam[2], x + 1, y + 1, 1, 1); }
    for (let y = 6; y < 26; y += 3) for (const x of [1, 28]) { R(g, OUT, x, y, 3, 5); R(g, bam[1], x + 1, y + 1, 1, 3); R(g, bam[2], x + 1, y + 1, 1, 1); }
    R(g, bam[0], 3, 4, 26, 1); R(g, bam[0], 3, 26, 26, 1);   // 綁竹樁的篾條
    if (v) {
      const a = xsCockCv(XS_CKC[0], f ? 1 : 0), b = xsCockCv(XS_CKC[1], f ? 0 : 2);
      g.drawImage(a, 3 + f, 10, 13, 12); g.save(); g.translate(29 - f, 10); g.scale(-1, 1); g.drawImage(b, 0, 0, 13, 12); g.restore();
    }
  });
  OBJSPR[O.XS_RING].ox = 0;
  // 雞籠：竹篾編的圓籠，裡頭一隻公雞（三種毛色）
  defObj(O.XS_COOP, 16, 18, 3, 1, (g, v) => {
    shadow(g, 1, 15, 14);
    R(g, OUT, 1, 3, 14, 13); R(g, '#3a3020', 2, 4, 12, 11);
    g.drawImage(xsCockCv(XS_CKC[[3, 4, 2][v]], 0), 3, 6, 10, 9);
    for (let x = 2; x < 14; x += 3) R(g, bam[1], x, 4, 1, 11); R(g, bam[2], 2, 4, 12, 1); R(g, bam[1], 2, 9, 12, 1); R(g, bam[0], 2, 14, 12, 1);
    R(g, OUT, 6, 1, 4, 3); R(g, bam[1], 7, 1, 2, 2);   // 提把
  });
  // 收注的小桌：矮桌上一塊寫著兩隻雞與賠率的石板、一疊銅錢
  defObj(O.XS_CKDESK, 16, 16, 1, 1, (g) => {
    shadow(g, 1, 13, 14);
    R(g, OUT, 1, 5, 14, 9); R(g, '#7a5434', 2, 6, 12, 7); R(g, '#9a7048', 2, 6, 12, 1); R(g, OUT, 2, 13, 2, 3); R(g, OUT, 12, 13, 2, 3);
    R(g, OUT, 3, 1, 7, 7); R(g, '#2a3430', 4, 2, 5, 5); R(g, '#c8402a', 5, 3, 1, 1); R(g, '#e8e4d0', 7, 3, 1, 1); R(g, '#e8e4d0', 5, 5, 3, 1);
    R(g, OUT, 10, 7, 4, 4); R(g, '#c8a050', 11, 8, 2, 1); R(g, '#e8c878', 11, 9, 2, 1);
  });
  // 腳力牌：兩根腿撐著一塊木板，上頭貼著三張紅紙（今天這一趟的三個腳夫）
  defObj(O.XS_FOOT, 16, 24, 1, 1, (g) => {
    shadow(g, 2, 21, 12);
    for (const x of [2, 12]) { R(g, OUT, x, 8, 3, 15); R(g, '#7a5434', x + 1, 9, 1, 13); }
    R(g, OUT, 0, 1, 16, 12); R(g, '#9a7048', 1, 2, 14, 10); R(g, '#b88a58', 1, 2, 14, 1);
    for (let i = 0; i < 3; i++) { R(g, '#b8302a', 2 + i * 4, 4, 3, 7); R(g, '#2a2018', 3 + i * 4, 5, 1, 1); R(g, '#2a2018', 3 + i * 4, 7, 1, 2); }
  });
}
{ const br0 = buildRoadSprites; buildRoadSprites = function () { br0(); buildXsSprites(); }; }
(function () {
  const d = (id, n, mini, t) => { ODEF[id] = { n, b: true, s: false, l: 0, t, mini }; };
  d(O.XS_RING, '鬥雞的竹圈', '#b0905a', '一圈竹樁圍著一塊踩實的黃土，土上沾著雞毛。白天開場，兩隻雞在裡頭鬥。');
  d(O.XS_COOP, '雞籠', '#7a8a3a', '竹篾編的圓籠，裡頭的公雞伸著脖子瞪人。');
  d(O.XS_CKDESK, '收注的小桌', '#7a5434', '矮桌上一塊石板，寫著這一場兩隻雞的名字和賠率。');
  d(O.XS_FOOT, '腳力牌', '#b8302a', '驛站門口的木板，貼著今天下一趟的三個腳夫。押誰先挑著擔子從十里亭跑回來。');
})();

/* ---------- 面板小圖 ---------- */
// 押哪一邊：紅布、黑布底上一隻雞
const xsCockIc = (c, side) => bxURL('xsck' + c.join() + side, 32, 32, (g) => {
  R(g, OUT, 2, 2, 28, 28); R(g, side ? '#2a2a30' : '#8a2a22', 3, 3, 26, 26); R(g, side ? '#3a3a42' : '#a8382a', 3, 3, 26, 2);
  g.imageSmoothingEnabled = false; if (side) { g.save(); g.translate(30, 6); g.scale(-1, 1); g.drawImage(xsCockCv(c, 0), 0, 0, 27, 24); g.restore(); } else g.drawImage(xsCockCv(c, 0), 2, 6, 27, 24);
});
// 划拳：伸出幾根手指的手（0 是拳頭）
function xsHand(g, x, y, n, s, flip) {
  s = s || 3; const skin = '#e0b890', dk = '#b08860';
  const px = (a, b, w, h, c) => { const xx = flip ? x + (16 - a - w) * s : x + a * s; g.fillStyle = c; g.fillRect(xx, y + b * s, w * s, h * s); };
  px(3, 8, 10, 8, OUT); px(4, 9, 8, 6, skin); px(4, 14, 8, 1, dk);
  const fing = [[4, 2], [6, 0], [8, 0], [10, 1]];
  for (let i = 0; i < 4; i++) { if (i < Math.min(n, 4)) { const [fx, fy] = fing[i]; px(fx - 1, fy, 3, 10 - fy, OUT); px(fx, fy + 1, 1, 8 - fy, skin); } else px(4 + i * 2, 7, 2, 3, i % 2 ? dk : skin); }
  if (n === 5) { px(12, 7, 4, 3, OUT); px(13, 8, 3, 1, skin); }   // 大拇指
  if (n === 0) { px(4, 7, 8, 2, OUT); px(5, 7, 6, 1, dk); }
}
// 物品圖示：自己養的鬥雞（裝在小竹籠裡）
ICON_FIX.xs_cock = () => { const [c, g] = mkc(16, 16); R(g, OUT, 1, 3, 14, 12); R(g, '#3a3020', 2, 4, 12, 10); g.drawImage(xsCockCv(XS_CKC[0], 0), 2, 5, 12, 10); for (let x = 2; x < 14; x += 3) R(g, '#7a8a3a', x, 4, 1, 10); R(g, '#a8b85a', 2, 4, 12, 1); R(g, OUT, 6, 1, 4, 3); return c; };

/* ---------- 面板：鬥雞（竹圈裡兩隻雞一撲一啄，上面兩條血） ---------- */
function xsDrawCock(g, W, H, now, A) {
  g.imageSmoothingEnabled = false;
  g.fillStyle = '#2a2018'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 60; i++) { const x = (i * 61) % W, y = 6 + (i * 13) % 34; g.fillStyle = ['#8a3a34', '#3a5a6a', '#6a6a3a', '#c8a080'][i % 4]; g.fillRect(x, y + 6, 8, 10); g.fillStyle = '#e0b890'; g.fillRect(x + 1, y, 6, 6); }   // 圍著看的人
  g.fillStyle = OUT; g.beginPath(); g.ellipse(W / 2, H / 2 + 34, 380, 110, 0, 0, 7); g.fill();
  g.fillStyle = '#b0905a'; g.beginPath(); g.ellipse(W / 2, H / 2 + 34, 374, 104, 0, 0, 7); g.fill();
  for (let i = 0; i < 90; i++) { g.fillStyle = 'rgba(90,60,30,.35)'; g.fillRect(W / 2 - 340 + (i * 89) % 680, H / 2 - 50 + (i * 37) % 170, 4, 2); }
  for (let a = 0; a < 40; a++) { const t = a / 40 * Math.PI * 2, x = W / 2 + Math.cos(t) * 378, y = H / 2 + 34 + Math.sin(t) * 108; g.fillStyle = OUT; g.fillRect(x - 3, y - 18, 6, 20); g.fillStyle = '#7a8a3a'; g.fillRect(x - 2, y - 17, 3, 18); }
  const r = A.res, out = r && r.out, t = r ? now - A.t0 : 1e9;
  let Ac, Bc, names;
  if (out) { Ac = out.A; Bc = out.B; }
  else if (A.gid === 'ckown') { const m = ckMine(); Ac = m ? Object.assign({ c: 0 }, m) : CK_R[0]; Bc = CK_R[(day() * 7 + 3) % CK_R.length]; }
  else { const c = ckCur(A.sid); Ac = CK_R[c.a]; Bc = CK_R[c.b]; }
  names = [Ac.n + (A.gid === 'ckown' ? '（你的）' : ''), Bc.n];
  const ev = out ? out.f.ev : [], per = ev.length ? Math.min(420, 7400 / ev.length) : 400, i = Math.min(ev.length - 1, Math.floor(t / per)), ph = (t % per) / per, end = !r || A.done || t >= ev.length * per;
  const e = ev[Math.max(0, i)], hp0 = [ckHp(Ac), ckHp(Bc)], hp = !r ? hp0 : end ? ev[ev.length - 1].hp : (i > 0 ? ev[i - 1].hp : hp0);
  const cy = H / 2 + 30, X = [W / 2 - 150, W / 2 + 150], dx = [0, 0], dy = [0, 0];
  let frame = [0, 0];
  if (r && !end) { const a = e.i, b = 1 - a, sgn = a ? -1 : 1, s = Math.sin(ph * Math.PI); dx[a] = sgn * s * (e.mv === 1 ? 150 : 110); dy[a] = e.mv === 1 ? -s * 40 : 0; frame[a] = e.mv; if (e.hit && ph > 0.5) dx[b] = sgn * 18 * (1 - ph); }
  const loser = out && end ? 1 - out.f.win : -1;
  for (const k of [0, 1]) {
    const c = XS_CKC[(k ? Bc : Ac).c], im = xsCockCv(c, frame[k]), sc = 6, w = 18 * sc, h = 16 * sc;
    if (k === loser && out.f.how === '逃') continue;   // 逃出圈了
    g.save(); g.translate(X[k] + dx[k], cy + dy[k] - h / 2);
    if (k) g.scale(-1, 1);
    if (k === loser) { g.translate(0, h / 2); g.rotate(-0.5); g.globalAlpha = 0.85; g.translate(0, -h / 2); }
    g.drawImage(im, -w / 2, 0, w, h); g.restore();
  }
  if (r && !end && e.hit && ph > 0.45) for (let n = 0; n < 6; n++) { const b = 1 - e.i; g.fillStyle = XS_CKC[(b ? Bc : Ac).c][n % 2 ? 0 : 3]; g.fillRect(X[b] + (n * 37 % 60) - 30 + ph * 20 * (n % 3 - 1), cy - 50 + (n * 23 % 50) - ph * 30, 6, 3); }
  // 血條與名牌
  for (const k of [0, 1]) {
    const x = k ? W - 330 : 30, v = Math.max(0, hp[k]) / hp0[k];
    g.fillStyle = k ? '#2a2a30' : '#8a2a22'; g.fillRect(x, 54, 300, 26); ctext(g, `${k ? '黑' : '紅'}布・${names[k]}`, x + 8, 67, { b: 1, sz: 15 });
    g.fillStyle = '#0d0a08'; g.fillRect(x, 82, 300, 10); g.fillStyle = v > 0.35 ? '#8fd07f' : '#ee6a5c'; g.fillRect(x + 1, 83, 298 * v, 8);
  }
  if (r && !end) ctext(g, e.mv === 1 ? (e.hit ? '撲中了！' : '撲了個空') : (e.hit ? '啄中了' : '啄偏了'), W / 2, 112, { al: 'center', b: 1, sz: 18, c: '#f2d27a' });
  if (r && end) {
    const Wn = out.f.win ? Bc.n : Ac.n; g.fillStyle = 'rgba(10,6,4,.8)'; g.fillRect(W / 2 - 230, H - 52, 460, 40);
    ctext(g, `${Wn}贏了（${out.f.how === '倒' ? '把對手啄倒' : out.f.how === '逃' ? '對手逃出了圈' : '傷得輕'}）　${r.ret > A.bet ? `+${bxR2(r.ret - A.bet)}` : r.ret ? `+${bxR2(r.ret - A.bet)}` : `−${A.bet}`} 兩`, W / 2, H - 32, { al: 'center', b: 1, sz: 17, c: r.ret > A.bet ? '#8fd07f' : '#ee6a5c' });
  } else if (!r) ctext(g, A.gid === 'ckown' ? '報名下場：你的雞對雞場的雞' : `押好就開場：${A.pick === 'b' ? '你押黑布' : '你押紅布'}`, W / 2, H - 30, { al: 'center', b: 1, sz: 16, c: '#efe6cf' });
}

/* ---------- 面板：划拳（兩邊半身像、伸出來的手、喊的數、喝了幾碗、他前幾把） ---------- */
function xsDrawHq(g, W, H, now, A) {
  g.imageSmoothingEnabled = false;
  g.fillStyle = '#1a120c'; g.fillRect(0, 0, W, H); g.fillStyle = '#5a3c26'; g.fillRect(0, 150, W, H - 150); g.fillStyle = '#7a5434'; g.fillRect(0, 150, W, 4);
  const s = BX.S[A.sid], st = hqSt(bxSt(A.sid)), r = A.res, out = r && r.out, t = r ? now - A.t0 : 1e9, shake = r && !A.done && t < 800;
  const look = s.who ? DEF[s.who].look : s.hq.look, M = hqMe();
  portrait(g, look, 40, 14, 8, false, st.dr >= 2 ? 'drunk' : 'calm'); portrait(g, plook(), W - 168, 14, 8, true, M.v >= 2 ? 'drunk' : 'calm');
  ctext(g, hqWho(s), 104, 150 - 14, { al: 'center', b: 1, sz: 15 }); ctext(g, '你', W - 104, 136, { al: 'center', b: 1, sz: 15, c: '#f2d27a' });
  const bowls = (x, n, lbl) => { ctext(g, lbl, x, 172, { sz: 13, c: '#c8b898' }); for (let k = 0; k < 5; k++) { g.fillStyle = OUT; g.fillRect(x + 44 + k * 22, 164, 18, 14); g.fillStyle = k < n ? '#d8a040' : '#3a2a20'; g.fillRect(x + 46 + k * 22, 166, 14, 10); } };
  bowls(24, st.dr, '喝了'); bowls(W - 180, Math.min(5, M.v), '酒意');
  const yo = shake ? Math.abs(Math.sin(t / 90)) * -24 : 0;
  xsHand(g, W / 2 - 170, 40 + yo, out && !shake ? out.o : 0, 6, false); xsHand(g, W / 2 + 74, 40 + yo, out && !shake ? out.me : 0, 6, true);
  if (out && !shake) {
    const bub = (x, txt, hit) => { g.fillStyle = hit ? '#f2d27a' : '#efe6cf'; g.fillRect(x - 70, 4, 140, 30); ctext(g, txt, x, 19, { al: 'center', b: 1, sz: 16, c: '#2a1a10', sh: false }); };
    bub(W / 2 - 120, `${HQ_CALL[out.o + out.g]}！`, out.tag === 'lose' || out.tag === 'both'); bub(W / 2 + 120, `${HQ_CALL[out.me + out.gs]}！`, out.tag === 'win' || out.tag === 'both');
    ctext(g, `合計 ${out.o + out.me}`, W / 2, 148, { al: 'center', b: 1, sz: 18, c: '#f2d27a' });
    if (out.line) { g.fillStyle = 'rgba(10,6,4,.85)'; g.fillRect(30, 196, W - 60, 34); ctext(g, out.line, W / 2, 213, { al: 'center', sz: 14, c: '#e8c878' }); }
  } else ctext(g, shake ? '划——' : '選好出幾（數字鍵 0–5）、喊幾，按 Enter', W / 2, 148, { al: 'center', b: 1, sz: 16 });
  ctext(g, `他前幾把：${st.h.length ? st.h.map(([o, c]) => `出${o}喊${c}`).join('　') : '還沒划過'}`, 30, H - 22, { sz: 14, c: '#e8dcc0' });
}

/* ---------- 面板：賽腳力（三條道，挑擔的腳夫往右跑到十里亭、再回來） ---------- */
function xsDrawFoot(g, W, H, now, A) {
  g.imageSmoothingEnabled = false;
  g.fillStyle = '#6a8a4a'; g.fillRect(0, 0, W, H); g.fillStyle = '#9a7a50'; g.fillRect(0, 50, W, H - 90);
  for (let i = 0; i < 120; i++) { g.fillStyle = 'rgba(60,40,20,.3)'; g.fillRect((i * 97) % W, 52 + (i * 31) % (H - 94), 4, 2); }
  ctext(g, '驛站', 40, 30, { al: 'center', b: 1, sz: 15 }); ctext(g, '十里亭', W - 50, 30, { al: 'center', b: 1, sz: 15 });
  g.fillStyle = '#efe6cf'; g.fillRect(70, 50, 3, H - 90); g.fillStyle = '#c8302a'; g.fillRect(W - 76, 50, 3, H - 90);
  const r = A.res, out = r && r.out, t = r ? now - A.t0 : 1e9, D = 5600, lane = (H - 90) / 3;
  const Hs = out ? out.H : ftCur(A.sid).H, mx = out ? Math.max(...out.run.T) : 1;
  Hs.forEach((h, i) => {
    const y = 56 + i * lane; let p = 0, back = false;
    if (out) { const u = Math.min(1, (A.done ? 1e9 : t) / D * mx / out.run.T[i]); back = u > 0.5; p = back ? 2 - u * 2 : u * 2; }
    const x = 78 + (W - 170) * p, f = out && !A.done && Math.floor(now / 140) % 2;
    g.save(); g.translate(x + (back ? 33 : 0), y + 8); if (back) g.scale(-1, 1); g.drawImage(xsPorterCv(h.c, f, h.load), 0, 0, 66, 60); g.restore();
    const pl = out && (A.done || t / D * mx >= out.run.T[i]) ? out.run.order.indexOf(i) + 1 : 0;
    ctext(g, pl ? `第 ${pl}${out.j === i ? '・你押的' : ''}` : `${h.n}・${FT_LOAD[h.load]}${out && out.j === i ? '（你押的）' : ''}`, 160, y + lane / 2 + 6, { b: 1, sz: 14, c: pl === 1 ? '#f2d27a' : '#efe6cf' });
  });
  if (r && A.done) { g.fillStyle = 'rgba(10,6,4,.8)'; g.fillRect(W / 2 - 200, H - 36, 400, 30); ctext(g, `${out.H[out.run.order[0]].n}先回來　${r.ret ? `+${bxR2(r.ret - A.bet)}` : `−${A.bet}`} 兩`, W / 2, H - 21, { al: 'center', b: 1, sz: 16, c: r.ret ? '#8fd07f' : '#ee6a5c' }); }
  else if (!r) ctext(g, '押好就起跑', W / 2, H - 21, { al: 'center', b: 1, sz: 16 });
}
