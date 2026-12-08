'use strict';
/* V2-EB 的面板：骰坊的湊廿一、搖錢匣；鬥坑的名冊牌、押注、生死狀、挑對手（後半在下面）。
 * 面板裡一塊 canvas，rAF 自己畫（renderPanel 重建 DOM 時 canvas 換新，迴圈畫到新的那塊上）；結果在按下去那一刻就定了（casino.js），畫面只是一張一張翻出來。
 * 測試 ACT_FAST 下動畫直接跳到底；要拍發到一半的樣子設 window.CAS_ANIM = true。 */
(function () {
  const st = document.createElement('style');
  st.textContent = `.panel.cas { width: min(940px, 100%); max-height: min(96%, 760px); }
.panel.cas .body { overflow: hidden; gap: 10px; }
.panel.cas canvas.casv { width: 100%; display: block; image-rendering: pixelated; border: 1px solid var(--line); background: #0d0a08; }
.panel.cas .row { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 8px; }
.panel.cas .row .opt { padding: 7px 10px; }
.panel.cas .note { font: 13px/1.4 var(--f-ui); color: var(--muted); margin: 0; }
.panel.cas .opt.hot { border-color: var(--accent); }`;
  document.head.appendChild(st);
})();
const casAnimOn = () => !window.ACT_FAST || !!window.CAS_ANIM;
let CASL = 0;   // rAF 迴圈在跑
function casLoop() {
  if (!PANEL || !PANEL.draw) { CASL = 0; return; }
  const cv = panelEl.querySelector('canvas.casv');
  if (cv) {
    const W = +cv.dataset.w, H = +cv.dataset.h, dpr = Math.max(1, window.devicePixelRatio || 1);
    if (cv.width !== W * dpr) { cv.width = W * dpr; cv.height = H * dpr; }
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.imageSmoothingEnabled = false; g.clearRect(0, 0, W, H);
    PANEL.draw(g, W, H, performance.now());
  }
  requestAnimationFrame(casLoop);
}
function casOpenPanel(def) { openPanel(def); if (!CASL) { CASL = 1; requestAnimationFrame(casLoop); } }
const cvHTML = (w, h) => `<canvas class="casv" data-w="${w}" data-h="${h}" style="aspect-ratio:${w}/${h}"></canvas>`;
// 畫字（帶一圈暗邊，壓在圖上看得清）
function ctext(g, s, x, y, o) {
  o = o || {}; g.font = `${o.b ? 700 : 500} ${o.sz || 14}px ${FONT}`; g.textAlign = o.al || 'left'; g.textBaseline = 'middle';
  if (o.sh !== false) { g.fillStyle = 'rgba(0,0,0,.75)'; g.fillText(s, x + 1, y + 1); }
  g.fillStyle = o.c || '#efe6cf'; g.fillText(s, x, y);
}
// 人像：charSprite 放大，底下一塊暗色圓台
function portrait(g, look, x, y, sc, flip) {
  g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(x + 8 * sc, y + 15 * sc, 6 * sc, 1.6 * sc, 0, 0, 7); g.fill();
  const im = charSprite(look); g.save(); if (flip) { g.translate(x + 16 * sc, y); g.scale(-1, 1); g.drawImage(im, 0, 0, 16 * sc, 16 * sc); } else g.drawImage(im, x, y, 16 * sc, 16 * sc); g.restore();
}
// 噴銀子：粒子
function spray(A, x, y, n, now, up) {
  for (let i = 0; i < n; i++) A.parts.push({ x, y, vx: (Math.random() - 0.5) * (up ? 520 : 260), vy: -(up ? 380 : 220) - Math.random() * (up ? 380 : 160), t0: now + i * (up ? 12 : 25), r: Math.random() * 6 });
}
function drawParts(g, A, now, floorY) {
  const im = DKART.ingot();
  A.parts = A.parts.filter(p => now - p.t0 < 2200);
  for (const p of A.parts) {
    const t = (now - p.t0) / 1000; if (t < 0) continue;
    let y = p.y + p.vy * t + 520 * t * t; const x = p.x + p.vx * t; if (y > floorY) y = floorY - (p.r % 3);
    g.globalAlpha = Math.max(0, 1 - Math.max(0, t - 1.4) / 0.8); g.drawImage(im, Math.round(x), Math.round(y), 16, 12);
  }
  g.globalAlpha = 1;
}

/* ================= 湊廿一 ================= */
const BJA = { key: '', rev: new Set(), q: [], next: 0, fly: [], parts: [], bet: 2, done: '', flash: 0 };
// 這一把的發牌順序：先兩輪（一家→四家→莊），再各家補牌（一家、二家、你、四家），莊翻暗牌、補牌
function bjOrder(v) {
  const ev = [];
  for (let r = 0; r < 2; r++) { for (let k = 0; k < 4; k++) if (v.H[k].length > r) ev.push(k + ':' + r); ev.push('D:' + r); }
  for (let k = 0; k < 4; k++) for (let i = 2; i < v.H[k].length; i++) ev.push(k + ':' + i);
  if (v.done) { ev.push('flip'); for (let i = 2; i < v.D.length; i++) ev.push('D:' + i); ev.push('end'); }
  return ev;
}
function bjSync(v, now) {
  const h = casX().hand, key = h ? h.seed + '|' + h.bet + '|' + casX().n : '';
  if (key !== BJA.key) { BJA.key = key; BJA.rev = new Set(); BJA.q = []; BJA.fly = []; BJA.next = now; BJA.done = ''; }
  if (!v) return;
  for (const e of bjOrder(v)) if (!BJA.rev.has(e) && !BJA.q.includes(e)) BJA.q.push(e);
  if (!casAnimOn()) { for (const e of BJA.q) BJA.rev.add(e); BJA.q = []; }
  while (BJA.q.length && now >= BJA.next) {
    const e = BJA.q.shift(); BJA.rev.add(e);
    BJA.next = now + (e === 'flip' ? 520 : e === 'end' ? 0 : 380);
    if (e !== 'flip' && e !== 'end') BJA.fly.push({ e, t0: now });
  }
}
const bjBusy = () => BJA.q.length > 0;
// 四家的座位（畫面座標）：一家左、二家左中、你（三家）右中、四家右
const BJPOS = [[110, 300], [330, 300], [550, 300], [770, 300]], BJW = 880, BJH = 400, CW = 36, CHH = 51;
function bjDraw(g, W, H, now) {
  const c = casX(), h = c.hand, v = h ? bjView() : null; bjSync(v, now);
  // 氈面
  g.fillStyle = '#2a120e'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#5a1a16'; g.beginPath(); g.ellipse(W / 2, -420, 900, 720, 0, 0, Math.PI); g.fill();
  g.strokeStyle = '#c8a050'; g.lineWidth = 4; g.beginPath(); g.ellipse(W / 2, -420, 900, 720, 0, 0, Math.PI); g.stroke();
  g.strokeStyle = 'rgba(200,160,80,.3)'; g.lineWidth = 1; g.beginPath(); g.ellipse(W / 2, -60, 380, 220, 0, 0.1, Math.PI - 0.1); g.stroke();
  ctext(g, '莊家軟十七也要牌・天生廿一賠一點二倍', W / 2, 20, { al: 'center', sz: 12, c: 'rgba(232,200,120,.7)', sh: false });
  // 骰爺與牌靴
  portrait(g, DEF.eb_diye.look, W / 2 - 210, 14, 3);
  ctext(g, DEF.eb_diye.n + '（莊）', W / 2 - 186, 76, { al: 'center', sz: 13, c: '#e8c878' });
  g.fillStyle = '#1a0e08'; g.fillRect(W / 2 + 160, 20, 46, 34); g.fillStyle = '#3a2818'; g.fillRect(W / 2 + 162, 22, 42, 30); g.drawImage(DKART.back(), W / 2 + 170, 24, 24, 26);
  const shoe = [W / 2 + 182, 36];
  // 誰坐哪裡
  const seatDef = (k) => k === 2 ? { name: '你', look: PLOOK } : (() => { const i = [0, 1, -1, 2][k], s = h ? h.seats[i] : c.seats && c.seats[i] && casSeated(c.seats[i]) ? c.seats[i] : null; return s && { name: s.name, look: DEF[s.def] && DEF[s.def].look, bet: s.bet, i }; })();
  const cardAt = (who, i) => { if (who === 'D') return [W / 2 - 60 + i * 30, 46]; const [x, y] = BJPOS[who]; return [x - 66 + i * 30, y - 100]; };
  const shown = (who, i) => BJA.rev.has(who + ':' + i);
  const drawCard = (cd, x, y, hidden) => {
    if (hidden) { g.drawImage(DKART.back(), x, y, CW, CHH); return; }
    g.drawImage(DKART.card(cd), x, y, CW, CHH);
    const s = Math.floor(cd / 13) % 4; ctext(g, SHL_BJ.RANK[cd % 13], x + 11, y + 15, { b: 1, sz: 16, c: s % 2 ? '#2a2a30' : '#b8302a', sh: false });
    ctext(g, SHL_BJ.SUIT[s], x + 24, y + 34, { sz: 11, c: s % 2 ? '#2a2a30' : '#b8302a', sh: false });
  };
  const flying = (who, i) => BJA.fly.find(f => f.e === who + ':' + i && now - f.t0 < 240);
  const handOf = (who) => who === 'D' ? (v ? v.D : []) : (v ? v.H[who] : []);
  const shownTot = (who) => { const cs = handOf(who).filter((_, i) => shown(who, i) && !(who === 'D' && i === 1 && !BJA.rev.has('flip'))); return cs.length ? SHL_BJ.tot(cs).t : 0; };
  for (let k = 0; k < 4; k++) {
    const sd = seatDef(k), [x, y] = BJPOS[k];
    if (!sd) { ctext(g, '（空位）', x, y + 40, { al: 'center', sz: 13, c: 'rgba(239,230,207,.4)' }); continue; }
    portrait(g, sd.look, x - 24, y + 2, 3, k >= 2);
    ctext(g, sd.name, x, y + 66, { al: 'center', sz: 13, b: k === 2, c: k === 2 ? '#f2b441' : '#efe6cf' });
    const stake = v ? v.stake && v.done ? v.stake[k] : (k === 2 ? h.bet * (v.dbl[2] ? 2 : 1) : h.seats[[0, 1, -1, 2][k]] ? h.seats[[0, 1, -1, 2][k]].bet * (v.dbl[k] ? 2 : 1) : 0) : (k === 2 ? BJA.bet : sd.bet || 0);
    chips(g, x + 52, y + 34, stake);
  }
  if (v) {
    for (const who of [0, 1, 2, 3, 'D']) handOf(who).forEach((cd, i) => {
      if (!shown(who, i)) return;
      let [x, y] = cardAt(who, i); const f = flying(who, i);
      if (f) { const t = (now - f.t0) / 240, e = 1 - (1 - t) * (1 - t); x = shoe[0] + (x - shoe[0]) * e; y = shoe[1] + (y - shoe[1]) * e; }
      drawCard(cd, x, y, who === 'D' && i === 1 && !BJA.rev.has('flip'));
    });
    for (const who of [0, 1, 2, 3, 'D']) {
      const t = shownTot(who); if (!t) continue; const [x, y] = who === 'D' ? [W / 2 + 110, 75] : [BJPOS[who][0], BJPOS[who][1] - 114];
      ctext(g, t > 21 ? `${t} 爆` : String(t), x, y, { al: 'center', b: 1, sz: 14, c: t > 21 ? '#ee6a5c' : t === 21 ? '#f2d27a' : '#efe6cf' });
    }
    if (BJA.rev.has('end') && v.done) {
      if (BJA.done !== BJA.key) { BJA.done = BJA.key; BJA.endT = now; if (v.ret[2] > v.stake[2]) spray(BJA, BJPOS[2][0], BJPOS[2][1] + 40, Math.min(40, 6 + v.ret[2] * 2), now); renderPanel(); }
      const RES = { win: ['贏', '#8fd07f'], bj: ['天生廿一', '#f2d27a'], lose: ['輸', '#ee6a5c'], bust: ['爆了', '#ee6a5c'], push: ['平手', '#9bb0ab'] };
      for (let k = 0; k < 4; k++) {
        if (!v.how[k]) continue; const [s, col] = RES[v.how[k]], [x, y] = BJPOS[k], d = v.ret[k] - v.stake[k], up = Math.min(1, (now - BJA.endT) / 400);
        g.globalAlpha = up; g.fillStyle = 'rgba(10,6,4,.8)'; g.fillRect(x - 60, y - 150 - up * 6, 120, 24); ctext(g, `${s} ${d > 0 ? '+' + d : d < 0 ? d : ''}`, x, y - 138 - up * 6, { al: 'center', b: 1, sz: 15, c: col }); g.globalAlpha = 1;
        const say = h.say && h.say[[0, 1, -1, 2][k]]; if (say && k !== 2) ctext(g, say, x, y + 86, { al: 'center', sz: 12, c: '#9fd3f0' });
      }
      if (v.dBJ) ctext(g, '莊家天生廿一', W / 2, 120, { al: 'center', b: 1, sz: 16, c: '#ee6a5c' });
    } else if (v.turn && !bjBusy()) {
      const a = 0.5 + 0.5 * Math.sin(now / 200); g.strokeStyle = `rgba(242,180,65,${a})`; g.lineWidth = 2; g.strokeRect(BJPOS[2][0] - 100, BJPOS[2][1] - 130, 200, 210);
      ctext(g, '輪到你', BJPOS[2][0], BJPOS[2][1] - 140, { al: 'center', b: 1, sz: 14, c: '#f2b441' });
    }
  } else ctext(g, '下注之後骰爺發牌', W / 2, 200, { al: 'center', sz: 15, c: 'rgba(239,230,207,.6)' });
  drawParts(g, BJA, now, H - 10);
}
function chips(g, x, y, n) {
  if (!n) return; let left = n, i = 0; const vals = [[50, 3], [10, 2], [5, 1], [1, 0]];
  for (const [val, ci] of vals) while (left >= val && i < 12) { g.drawImage(DKART.chip(ci), x - 12 + (i % 2) * 2, y - i * 4, 24, 16); left -= val; i++; }
  ctext(g, n + ' 兩', x + 18, y + 8, { sz: 12, c: '#e8c878' });
}
function casPanelBJ() {
  BJA.bet = Math.min(Math.max(BJ.bet[0], BJA.bet), betMax());
  casOpenPanel({
    cas: 1, draw: bjDraw,
    render() {
      const c = casNight(), h = c.hand, v = h && !h.done ? bjView() : null, w = casWhy(); bjSync(h ? bjView() : null, performance.now()); const busy = bjBusy();
      const turn = v && v.turn && !busy, idle = !h || (h.done && !busy);
      const row1 = turn
        ? [{ act: 'H', label: '要牌', extra: 'H' }, { act: 'S', label: '停牌', extra: 'S' }, { act: 'D', label: '加倍', extra: `再押 ${h.bet} 兩・D`, dis: v.H[2].length !== 2 || P.gold < h.bet }]
        : [{ act: 'less', label: '少押', extra: '←', dis: !idle || BJA.bet <= BJ.bet[0] }, { act: 'more', label: '多押', extra: '→', dis: !idle || BJA.bet >= betMax() }, { act: 'deal', label: `發牌・押 ${BJA.bet} 兩`, extra: 'Enter', cls: 'hot', dis: !idle || !!w || P.gold < BJA.bet || c.n >= BJ.hands }];
      const msg = w || (c.n >= BJ.hands ? CSTR.full : busy ? '發牌中……' : turn ? `你 ${SHL_BJ.tot(v.H[2]).t} 點，莊家明牌 ${SHL_BJ.name(v.up)}。` : h && h.done ? '這把結束了。再押一把？' : `押 ${BJ.bet[0]}–${betMax()} 兩。同桌三家也下注，各打各的。`);
      return { title: `${CASD.name}・湊廿一 <small>今晚 ${c.n}/${BJ.hands} 把・淨 ${c.net > 0 ? '+' : ''}${c.net} 兩・身上 ${Math.floor(P.gold)} 兩</small>`, cls: 'cas',
        body: `${cvHTML(BJW, BJH)}<p class="note">${esc(msg)}</p><div class="row">${row1.map(optHTML).join('')}${optHTML({ act: 'leave', label: '起身', extra: 'Esc', dis: !!(h && !h.done) })}</div>` };
    },
    on: {
      H() { bjAct('H'); }, S() { bjAct('S'); }, D() { bjAct('D'); },
      less() { BJA.bet = Math.max(BJ.bet[0], BJA.bet - (BJA.bet > 10 ? 5 : 1)); }, more() { BJA.bet = Math.min(betMax(), BJA.bet + (BJA.bet >= 10 ? 5 : 1)); },
      deal() { if (bjDeal(BJA.bet)) UI.refresh(); }, leave() { closePanel(); }
    },
    key(c) {
      const h = casX().hand; if (bjBusy()) return c !== 'Escape';
      const m = { KeyH: 'H', KeyS: 'S', KeyD: 'D', ArrowLeft: 'less', ArrowRight: 'more', Enter: 'deal', Space: 'deal' }[c];
      if (c === 'Escape') return !!(h && !h.done);
      if (!m) return false; const b = panelEl.querySelector(`[data-act="${m}"]`); if (b && !b.disabled) b.click(); return true;
    }
  });
}
// 動畫跑完重畫一次按鈕（發牌中不能按）
setInterval(() => { if (PANEL && PANEL.draw === bjDraw && !bjBusy() && BJA.wasBusy) renderPanel(); BJA.wasBusy = bjBusy(); }, 100);

/* ================= 搖錢匣 ================= */
const SLA = { spin: null, parts: [], chain: 0, last: null, strip: null, flash: 0 };
const SLW = 880, SLH = 400, SYMS = ['fei', 'dijiang', 'xuangui', 'dangkang', 'wenyao', 'gear'];
function slotStrip() { if (!SLA.strip) { SLA.strip = []; for (const [k, n] of SL.reel) for (let i = 0; i < n; i++) SLA.strip.push(k); for (let i = SLA.strip.length - 1; i > 0; i--) { const j = (i * 7 + 3) % (i + 1); [SLA.strip[i], SLA.strip[j]] = [SLA.strip[j], SLA.strip[i]]; } } return SLA.strip; }
function slotGo() {
  if (SLA.spin && !SLA.spin.end) return false;
  const res = slotPull(); if (!res) { SLA.chain = 0; renderPanel(); return false; }
  const now = performance.now(), fast = !casAnimOn();
  SLA.spin = { res, t0: now, stops: fast ? [0, 0, 0] : [900, 1250, 1600].map(x => now + x), end: fast ? now : 0, paid: false };
  if (fast) slotPaid(now);
  UI.refresh(); return true;
}
function slotPaid(now) {
  const s = SLA.spin; if (s.paid) return; s.paid = true; s.end = now; SLA.last = s.res;
  if (s.res.ret > 0 && casAnimOn()) spray(SLA, SLW / 2, 300, s.res.jp ? 120 : Math.min(40, 4 + s.res.ret), now, s.res.jp || s.res.ret >= 15);
  if (s.res.jp) SLA.flash = now;
  if (SLA.chain > 0) { SLA.chain--; setTimeout(() => { if (PANEL && PANEL.draw === slotDraw && SLA.chain >= 0) { if (!slotGo()) SLA.chain = 0; } }, casAnimOn() ? 350 : 0); }
  if (PANEL && PANEL.draw === slotDraw) renderPanel();
}
function slotDraw(g, W, H, now) {
  const c = casX(), s = SLA.spin, strip = slotStrip(), sc = 3;
  g.fillStyle = '#140c08'; g.fillRect(0, 0, W, H);
  if (SLA.flash && now - SLA.flash < 2500 && ((now / 120) | 0) % 2) { g.fillStyle = 'rgba(242,210,122,.18)'; g.fillRect(0, 0, W, H); }
  // 櫃子
  const bx = 250, by = 30, bw = 380, bh = 330;
  g.fillStyle = '#1a0e08'; g.fillRect(bx - 6, by - 6, bw + 12, bh + 12); g.fillStyle = '#6a3a22'; g.fillRect(bx, by, bw, bh); g.fillStyle = '#8a5030'; g.fillRect(bx, by, 8, bh); g.fillStyle = '#4a2a1a'; g.fillRect(bx + bw - 8, by, 8, bh);
  g.fillStyle = '#a87a2a'; g.fillRect(bx, by, bw, 6); g.fillRect(bx, by + 222, bw, 6); g.fillStyle = '#6a4a1a'; g.fillRect(bx, by + bh - 6, bw, 6);
  // 頂上：累積獎
  g.fillStyle = '#0d0806'; g.fillRect(bx + 40, by + 16, bw - 80, 40); g.strokeStyle = '#d8aa4a'; g.lineWidth = 2; g.strokeRect(bx + 40, by + 16, bw - 80, 40);
  ctext(g, `累積獎・三飛車 ${Math.floor(c.pot)} 兩`, bx + bw / 2, by + 36, { al: 'center', b: 1, sz: 18, c: '#f2d27a' });
  // 小燈
  for (let i = 0; i < 10; i++) { const on = ((now / (s && !s.end ? 90 : 400)) | 0) % 2 === i % 2; g.fillStyle = on ? '#ffe27a' : '#5a3a1a'; g.fillRect(bx + 22 + i * 36, by + 66, 8, 8); }
  // 三個輪窗
  for (let r = 0; r < 3; r++) {
    const wx = bx + 40 + r * 104, wy = by + 84, ww = 92, wh = 126;
    g.fillStyle = OUT; g.fillRect(wx - 4, wy - 4, ww + 8, wh + 8); g.fillStyle = '#efe6cf'; g.fillRect(wx, wy, ww, wh);
    g.save(); g.beginPath(); g.rect(wx, wy, ww, wh); g.clip();
    const res = s ? s.res.r[r] : SLA.last ? SLA.last.r[r] : SYMS[r + 1], spinning = s && !s.end && now < s.stops[r];
    let off; const si = strip.indexOf(res) + strip.length * 4;
    if (spinning) off = ((now - s.t0) / 1000) * 14 + r * 3.3;   // 一秒十四格
    else { off = si; const st = s && !s.end ? now - s.stops[r] : 999; if (st < 160) off = si - 0.25 * Math.sin(st / 160 * Math.PI); }   // 停下來彈一下
    const base = Math.floor(off), frac = off - base;
    for (let j = -2; j <= 2; j++) { const k = strip[((base + j) % strip.length + strip.length) % strip.length], y = wy + wh / 2 - 30 + (j - frac) * 64; g.drawImage(DKART.sym(k), wx + ww / 2 - 30, y, 20 * sc, 20 * sc); }
    if (spinning) { g.fillStyle = 'rgba(239,230,207,.35)'; g.fillRect(wx, wy, ww, wh); }
    const gr = g.createLinearGradient(0, wy, 0, wy + wh); gr.addColorStop(0, 'rgba(0,0,0,.45)'); gr.addColorStop(.25, 'rgba(0,0,0,0)'); gr.addColorStop(.75, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.45)'); g.fillStyle = gr; g.fillRect(wx, wy, ww, wh);
    g.restore();
    if (!spinning && s) ctext(g, CSTR.sym[res], wx + ww / 2, wy + wh + 12, { al: 'center', sz: 12, c: '#e8c878' });
  }
  g.strokeStyle = 'rgba(184,48,42,.8)'; g.lineWidth = 2; g.beginPath(); g.moveTo(bx + 30, by + 147); g.lineTo(bx + bw - 30, by + 147); g.stroke();   // 中線
  // 出銀口
  g.fillStyle = '#d8aa4a'; g.fillRect(bx + bw / 2 - 60, by + 252, 120, 14); g.fillStyle = '#0d0806'; g.fillRect(bx + bw / 2 - 50, by + 266, 100, 30);
  // 拉桿：拉下去 200ms
  const pull = s && now - s.t0 < 400 ? Math.sin(Math.min(1, (now - s.t0) / 400) * Math.PI) : 0, lx = bx + bw + 22, ly = by + 160;
  g.fillStyle = '#4a4a54'; g.fillRect(lx - 4, ly - 6, 16, 40); const ty = ly - 110 + pull * 110;
  g.strokeStyle = '#6e6e7a'; g.lineWidth = 6; g.beginPath(); g.moveTo(lx + 4, ly); g.lineTo(lx + 4, ty); g.stroke();
  g.fillStyle = OUT; g.beginPath(); g.arc(lx + 4, ty, 14, 0, 7); g.fill(); g.fillStyle = '#b8302a'; g.beginPath(); g.arc(lx + 4, ty, 11, 0, 7); g.fill(); g.fillStyle = '#ee6a5c'; g.fillRect(lx - 2, ty - 6, 4, 4);
  // 左邊：賠率
  ctext(g, '賠率', 40, 40, { b: 1, sz: 15, c: '#e8c878' });
  [['fei', '累積獎'], ['dijiang', 80], ['xuangui', 30], ['dangkang', 15], ['wenyao', 8]].forEach(([k, p], i) => {
    for (let j = 0; j < 3; j++) g.drawImage(DKART.sym(k), 30 + j * 30, 60 + i * 50, 30, 30);
    ctext(g, String(p), 130, 76 + i * 50, { sz: 14, c: k === 'fei' ? '#f2d27a' : '#efe6cf' });
  });
  ctext(g, '雜三獸（無空齒）退 1', 30, 322, { sz: 12, c: '#9bb0ab' });
  g.drawImage(DKART.sym('gear'), 30, 336, 26, 26); ctext(g, '空齒：什麼都不是', 62, 349, { sz: 12, c: '#9bb0ab' });
  // 右邊：這一拉
  const L = s && s.end ? s.res : null;
  if (L) {
    const jp = L.jp, three = L.r[0] === L.r[1] && L.r[1] === L.r[2];
    ctext(g, jp ? '三飛車！' : L.ret ? (three ? '三' + CSTR.sym[L.r[0]] : CSTR.mix) : CSTR.none, 760, 150, { al: 'center', b: 1, sz: jp ? 26 : 20, c: L.ret ? '#f2d27a' : '#9bb0ab' });
    if (L.ret) ctext(g, `+${L.ret} 兩`, 760, 186, { al: 'center', b: 1, sz: 22, c: '#8fd07f' });
  }
  ctext(g, `今晚 ${c.sn}/${SL.pulls} 拉`, 760, 260, { al: 'center', sz: 13, c: '#9bb0ab' });
  ctext(g, `今晚淨 ${c.net > 0 ? '+' : ''}${c.net} 兩`, 760, 282, { al: 'center', sz: 13, c: c.net >= 0 ? '#8fd07f' : '#ee6a5c' });
  if (s && !s.paid && now >= s.stops[2]) slotPaid(now);
  drawParts(g, SLA, now, H - 14);
}
function casPanelSlot(i) {
  SLA.spin = null; SLA.chain = 0;
  casOpenPanel({
    cas: 1, draw: slotDraw,
    render() {
      const c = casNight(), w = casWhy(), sp = !!(SLA.spin && !SLA.spin.end), dis = sp || !!w || c.sn >= SL.pulls || P.gold < SL.cost;
      const msg = w || (c.sn >= SL.pulls ? CSTR.slotFull : SLA.chain ? `連拉中，還有 ${SLA.chain} 拉……` : sp ? '輪子轉著……' : `${CSTR.slotNote}。按住空白鍵一直拉。`);
      return { title: `${CSTR.slotTitle} <small>${['左', '中', '右'][i] || ''}邊那台・身上 ${Math.floor(P.gold)} 兩</small>`, cls: 'cas',
        body: `${cvHTML(SLW, SLH)}<p class="note">${esc(msg)}</p><div class="row">${optHTML({ act: 'pull', label: CSTR.pull, extra: '空白鍵', cls: 'hot', dis })}${optHTML({ act: 'ten', label: CSTR.pull10, extra: '十兩', dis: dis || P.gold < 10 })}${SLA.chain ? optHTML({ act: 'stop', label: '停手', extra: '' }) : ''}${optHTML({ act: 'leave', label: '起身', extra: 'Esc', dis: sp })}</div>` };
    },
    on: { pull() { slotGo(); }, ten() { SLA.chain = 9; slotGo(); }, stop() { SLA.chain = 0; }, leave() { SLA.chain = 0; closePanel(); } },
    key(c) {
      if (c === 'Space' || c === 'Enter') { slotGo(); return true; }
      if (c === 'Escape') { SLA.chain = 0; return !!(SLA.spin && !SLA.spin.end); }
      return false;
    }
  });
}

/* ================= 鬥坑 ================= */
const pitLook = (q) => q === 'me' ? PLOOK : pitE(q) ? pitE(q).look : (typeof FOE_SPR['pit_' + q] === 'object' ? FOE_SPR['pit_' + q] : { spr: FOE_SPR['pit_' + q] || 'wolf' });
const pitStars = (s) => '★'.repeat(Math.max(1, Math.floor(s))) + (s % 1 >= 0.5 ? '☆' : '');
const pitClock = (T) => hhmm(T % 1440);
// 名冊牌：十塊木牌（排名順），你也在上面；底下今晚的場
const PRW = 880, PRH = 330;
function pitRosterDraw(g, W, H) {
  const x = S.eb.pit;
  g.fillStyle = '#1e1814'; g.fillRect(0, 0, W, H); g.fillStyle = '#8a2a20'; g.fillRect(0, 0, W, 6);
  const R = x.rank.filter(q => q === 'me' || pitE(q));
  R.slice(0, 12).forEach((q, i) => {
    const cx = 12 + (i % 6) * 144, cy = 16 + Math.floor(i / 6) * 156, me = q === 'me', r = pitE(q);
    g.fillStyle = me ? '#5a3a14' : '#4a1e16'; g.fillRect(cx, cy, 134, 146); g.strokeStyle = me ? '#f2b441' : x.king === q ? '#f2d27a' : '#2a0e0a'; g.lineWidth = 2; g.strokeRect(cx, cy, 134, 146);
    g.fillStyle = '#2a120e'; g.fillRect(cx + 8, cy + 8, 52, 56); portrait(g, pitLook(q), cx + 10, cy + 10, 3);
    ctext(g, '第 ' + (i + 1), cx + 98, cy + 20, { al: 'center', b: 1, sz: 15, c: '#f2d27a' });
    if (x.king === q) ctext(g, PSTR.king, cx + 98, cy + 44, { al: 'center', b: 1, sz: 14, c: '#ffe27a' });
    ctext(g, me ? '你' : r.n, cx + 67, cy + 82, { al: 'center', b: 1, sz: 15, c: me ? '#f2b441' : '#efe6cf' });
    if (r) { ctext(g, pitStars(r.s), cx + 67, cy + 104, { al: 'center', sz: 12, c: '#e8c878' }); ctext(g, `${r.w} 勝・殺 ${r.k}`, cx + 67, cy + 124, { al: 'center', sz: 12, c: '#c8b898' }); ctext(g, PSTR.why[r.why] || '', cx + 67, cy + 140, { al: 'center', sz: 11, c: '#9bb0ab' }); }
    else { ctext(g, `${x.me.w} 勝・連勝 ${x.me.streak}`, cx + 67, cy + 106, { al: 'center', sz: 12, c: '#c8b898' }); ctext(g, `最長 ${x.me.best}`, cx + 67, cy + 126, { al: 'center', sz: 12, c: '#9bb0ab' }); }
  });
}
function pitTonightHTML() {
  const x = S.eb.pit, d = pitNight(), c = pitCard(), done = x.hist.filter(h => h[0] === d);
  const rows = done.map(h => `${esc(pitWho(h[2]))} 對 ${esc(pitWho(h[3]))}：<b>${esc(pitWho(h[4]))}</b>贏`);
  if (c) rows.push(...c.bouts.map(b => `${pitClock(c.T)} ${esc(PSTR.tag[b.kind] || '')}：${esc(pitWho(b.a))} 對 ${esc(pitWho(b.b))}${c.live ? '（打著）' : ''}`));
  const nx = pitPoints(d).filter(t => t > x.upto); if (!c && !rows.length) rows.push(casOpen() ? PSTR.noBout : PSTR.shut);
  return `<p class="note">${PSTR.boutsHead}：${rows.join('　')}${pitBigDay(d) ? '　（大場之夜）' : ''}${pitFinalsDay(d) ? '　（鬥王夜）' : ''}${nx.length && !c ? '' : ''}</p>`;
}
function pitPanelRoster() {
  casOpenPanel({ cas: 1, draw: pitRosterDraw,
    render() { return { title: `${PTD.name}・${PSTR.rosterHead} <small>強度 ★ 一到八・十五勝或四十五歲退下</small>`, cls: 'cas', body: `${cvHTML(PRW, PRH)}${pitTonightHTML()}<div class="row">${optHTML({ act: 'leave', label: '走開', extra: 'Esc' })}</div>` }; },
    on: { leave() { closePanel(); } } });
}
// 押注：今晚下一個點的場，一場一場看；左右兩邊的人像、賠率，押多少 ←→
const PBA = { sel: 0, amt: 5 };
const PBW = 880, PBH = 300;
function pitBetDraw(g, W, H, now) {
  const c = pitCard(), b = c && c.bouts[Math.min(PBA.sel, c.bouts.length - 1)];
  g.fillStyle = '#1a100c'; g.fillRect(0, 0, W, H);
  const glow = g.createRadialGradient(W / 2, H / 2, 20, W / 2, H / 2, 420); glow.addColorStop(0, 'rgba(200,90,40,.25)'); glow.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = glow; g.fillRect(0, 0, W, H);
  if (!b) { ctext(g, PSTR.betNone, W / 2, H / 2, { al: 'center', sz: 16, c: '#9bb0ab' }); return; }
  const side = (q, x0, flip) => {
    const od = pitOdds(b, q), r = pitE(q);
    g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(x0 - 120, 30, 240, 240);
    portrait(g, pitLook(q), x0 - 64, 44, 8, flip);
    ctext(g, pitWho(q), x0, 196, { al: 'center', b: 1, sz: 20 });
    ctext(g, r ? `${pitStars(r.s)}　${r.w} 勝` : '野獸', x0, 222, { al: 'center', sz: 13, c: '#e8c878' });
    ctext(g, `押 ${PBA.amt} 兩、贏了拿回 ${pitBack(PBA.amt, od.ret)} 兩`, x0, 250, { al: 'center', sz: 14, c: '#8fd07f' });
  };
  side(b.a, 200, false); side(b.b, W - 200, true);
  const pulse = 1 + 0.06 * Math.sin(now / 180);
  g.save(); g.translate(W / 2, 120); g.scale(pulse, pulse); ctext(g, 'VS', 0, 0, { al: 'center', b: 1, sz: 44, c: '#ee6a5c' }); g.restore();
  ctext(g, `${pitClock(c.T)}・${PSTR.tag[b.kind] || ''}`, W / 2, 190, { al: 'center', sz: 14, c: '#efe6cf' });
  ctext(g, `第 ${PBA.sel + 1}／${c.bouts.length} 場`, W / 2, 216, { al: 'center', sz: 12, c: '#9bb0ab' });
}
function pitPanelBet() {
  PBA.sel = 0;
  casOpenPanel({ cas: 1, draw: pitBetDraw,
    render() {
      const x = S.eb.pit, c = pitCard(), b = c && c.bouts[Math.min(PBA.sel, c.bouts.length - 1)], n = pitBetN(), w = pitWhyNot();
      if (c) PBA.amt = clamp(PBA.amt, 1, c.cap);
      const dis = !b || !!w || n >= PBT.perNight || P.gold < PBA.amt;
      const mine = x.bets.map(t => `${t.bout === 'self' ? '押自己' : '押' + esc(pitWho(t.side))} ${t.amt} 兩（${esc(pitWho(t.a))}對${esc(pitWho(t.b))}，贏了 ${pitBack(t.amt, t.ret)}）`);
      const opts = [{ act: 'A', label: b ? `押${esc(pitWho(b.a))}` : '押左邊', extra: `${PBA.amt} 兩`, dis, cls: 'hot' }, { act: 'B', label: b ? `押${esc(pitWho(b.b))}` : '押右邊', extra: `${PBA.amt} 兩`, dis, cls: 'hot' },
        { act: 'less', label: '少押', extra: '←', dis: !c || PBA.amt <= 1 }, { act: 'more', label: '多押', extra: c ? `→・上限 ${c.cap}` : '→', dis: !c || PBA.amt >= c.cap }];
      if (c && c.bouts.length > 1) opts.push({ act: 'next', label: '下一場', extra: 'Tab' });
      return { title: `${PTD.name}・${PSTR.betHead} <small>${fill(PSTR.betNote, { n, max: PBT.perNight, cap: c ? c.cap : PBT.cap.night })}・身上 ${Math.floor(P.gold)} 兩</small>`, cls: 'cas',
        body: `${cvHTML(PBW, PBH)}<p class="note">${w ? esc(w) : n >= PBT.perNight ? PSTR.betFull : '贏的那邊照賠率拿回，往下取到半兩；押了不能退，場沒打成退錢。'}${mine.length ? '<br>' + PSTR.myBets + '：' + mine.join('；') : ''}</p><div class="row">${opts.map(optHTML).join('')}${optHTML({ act: 'leave', label: '走開', extra: 'Esc' })}</div>` };
    },
    on: {
      A() { const c = pitCard(), b = c && c.bouts[PBA.sel]; if (b && pitBet(b.id, b.a, PBA.amt)) UI.refresh(); },
      B() { const c = pitCard(), b = c && c.bouts[PBA.sel]; if (b && pitBet(b.id, b.b, PBA.amt)) UI.refresh(); },
      less() { PBA.amt = Math.max(1, PBA.amt - (PBA.amt > 10 ? 5 : 1)); }, more() { const c = pitCard(); PBA.amt = Math.min(c ? c.cap : 1, PBA.amt + (PBA.amt >= 10 ? 5 : 1)); },
      next() { const c = pitCard(); PBA.sel = c ? (PBA.sel + 1) % c.bouts.length : 0; }, leave() { closePanel(); }
    },
    key(c) { const m = { ArrowLeft: 'less', ArrowRight: 'more', Tab: 'next' }[c]; if (!m) return false; const b = panelEl.querySelector(`[data-act="${m}"]`); if (b && !b.disabled) b.click(); return true; }
  });
}
// 坑主：沒簽過先簽生死狀（按兩次）；簽了給三張對手卡，選一張、要不要押自己
const PBO = { arm: 0, sel: -1, self: 0 };
const POW = 880, POH = 330;
function pitOathDraw(g, W, H, now) {
  g.fillStyle = '#1a100c'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#d8ccb0'; g.fillRect(160, 14, 560, 300); g.fillStyle = '#c0b090'; for (let y = 20; y < 310; y += 7) g.fillRect(170, y, 540, 1);
  g.strokeStyle = '#6a4a2a'; g.lineWidth = 3; g.strokeRect(160, 14, 560, 300);
  ctext(g, PSTR.oathTitle, W / 2, 50, { al: 'center', b: 1, sz: 28, c: '#5a1414', sh: false });
  let y = 96; for (const L of PIT_OATH) { const words = L.match(/.{1,30}/g); for (const w of words) { ctext(g, w, 190, y, { sz: 15, c: '#2a1a10', sh: false }); y += 24; } y += 8; }
  ctext(g, `${PTD.name}・${DEF.eb_kengzhu.n}　見`, 690, 290, { al: 'right', sz: 13, c: '#5a3a2a', sh: false });
  const signed = S.eb.pit.oath !== null;
  if (signed || PBO.arm) { const a = signed ? 1 : 0.4 + 0.3 * Math.sin(now / 150); g.globalAlpha = a; g.fillStyle = '#a8201a'; g.beginPath(); g.ellipse(250, 282, 22, 26, 0.3, 0, 7); g.fill(); g.fillStyle = '#d8ccb0'; for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(250, 282, 18 - i * 4, 22 - i * 4, 0.3, 0, 7); g.lineWidth = 1.5; g.strokeStyle = 'rgba(216,204,176,.7)'; g.stroke(); } g.globalAlpha = 1; }
}
function pitOfferDraw(g, W, H, now) {
  const L = pitOffer(), x = S.eb.pit;
  g.fillStyle = '#1a100c'; g.fillRect(0, 0, W, H);
  if (!L.length) { ctext(g, PSTR.noBout, W / 2, H / 2, { al: 'center', sz: 16, c: '#9bb0ab' }); return; }
  const cw = Math.min(200, (W - 40) / L.length - 16), x0 = (W - L.length * (cw + 16) + 16) / 2;
  L.forEach((o, i) => {
    const cx = x0 + i * (cw + 16), cy = 16, sel = PBO.sel === i, lift = sel ? -8 + Math.sin(now / 200) * 2 : 0, q = o.pid || o.beast;
    g.fillStyle = sel ? '#6a2a18' : '#3a1e16'; g.fillRect(cx, cy + lift, cw, 296); g.strokeStyle = sel ? '#f2b441' : o.kind === 'beast' ? '#5a7a5a' : '#8a2a20'; g.lineWidth = sel ? 3 : 2; g.strokeRect(cx, cy + lift, cw, 296);
    ctext(g, `${i + 1}・${PSTR.tag[o.kind] || ''}`, cx + cw / 2, cy + 20 + lift, { al: 'center', b: 1, sz: 14, c: '#f2d27a' });
    g.fillStyle = '#1a0c08'; g.fillRect(cx + cw / 2 - 52, cy + 36 + lift, 104, 104); portrait(g, pitLook(q), cx + cw / 2 - 48, cy + 40 + lift, 6, true);
    ctext(g, pitWho(q), cx + cw / 2, cy + 160 + lift, { al: 'center', b: 1, sz: 17 });
    ctext(g, o.kind === 'beast' ? `強度 ${o.s}` : pitStars(o.s), cx + cw / 2, cy + 184 + lift, { al: 'center', sz: 13, c: '#e8c878' });
    const r = pitE(o.pid); if (r) ctext(g, `${r.w} 勝・殺 ${r.k}・${ITEMS[r.eq.b].n}`, cx + cw / 2, cy + 206 + lift, { al: 'center', sz: 12, c: '#c8b898' });
    ctext(g, `出場費 ${pitOfferFee(o)} 兩`, cx + cw / 2, cy + 236 + lift, { al: 'center', b: 1, sz: 15, c: '#8fd07f' });
    ctext(g, `押自己 10 兩拿回 ${pitSelfOdds(o).back10}`, cx + cw / 2, cy + 262 + lift, { al: 'center', sz: 12, c: '#9bb0ab' });
    if (o.kind === 'big') ctext(g, '替下大場的一個', cx + cw / 2, cy + 284 + lift, { al: 'center', sz: 11, c: '#ee6a5c' });
  });
}
function pitPanelBoss() {
  PBO.arm = 0; PBO.sel = -1; PBO.self = 0;
  casOpenPanel({ cas: 1, get draw() { return S.eb.pit.oath === null ? pitOathDraw : pitOfferDraw; },
    render() {
      const x = S.eb.pit, w = pitWhyNot();
      if (x.oath === null) return { title: `${PTD.name}・${PSTR.oathTitle}`, cls: 'cas',
        body: `${cvHTML(POW, POH)}<p class="note">${esc(w || '簽了，名字就上名冊。坑主每晚給你挑對手，一晚一場（鬥王夜例外）。')}</p><div class="row">${optHTML({ act: 'sign', label: PBO.arm ? PSTR.oathConfirm : PSTR.oathBtn, cls: 'danger', dis: !!w })}${optHTML({ act: 'leave', label: PSTR.oathNo, extra: 'Esc' })}</div>` };
      const L = pitOffer(), o = L[PBO.sel], can = o && pitCanFight(o), fee = o ? pitOfferFee(o) : 0, amts = [0, 5, 10, fee].filter((v, i, a) => v <= fee && a.indexOf(v) === i);
      const msg = w || (x.live ? '坑裡正打著，等這場完了再說。' : x.fought === pitNight() && !(o && /semi|final/.test(o.kind)) ? PSTR.fought : !o ? `${PSTR.offerHead}：按數字挑一張。` : `倒下就是倒下：抬回灰窯廟，銀子少一半。${P.hp < maxHp() ? PSTR.hurt : ''}${x.king === 'me' && pitBigDay(pitNight()) ? '　' + PSTR.kingMust : ''}`);
      const opts = L.map((q, i) => ({ act: 'pick', arg: i, label: `挑${esc(pitWho(q.pid || q.beast))}`, extra: `${pitOfferFee(q)} 兩`, cls: PBO.sel === i ? 'hot' : '' }));
      if (o) { opts.push({ act: 'self', label: PBO.self ? fill(PSTR.selfBtn, { amt: PBO.self }) : PSTR.selfNo, extra: PBO.self ? fill(PSTR.selfSub, { back: pitBack(PBO.self, pitSelfOdds(o).ret) }) : '', dis: amts.length < 2 || pitBetN() >= PBT.perNight });
        opts.push({ act: 'go', label: PBO.arm ? PSTR.goConfirm : PSTR.goBtn, cls: 'danger', dis: !can || P.gold < PBO.self }); }
      return { title: `${PTD.name}・${PSTR.offerHead} <small>名冊第 ${x.rank.indexOf('me') + 1}・${x.me.w} 勝・連勝 ${x.me.streak}${x.king === 'me' ? '・' + PSTR.king : ''}</small>`, cls: 'cas',
        body: `${cvHTML(POW, POH)}<p class="note">${esc(msg)}</p><div class="row">${opts.map(optHTML).join('')}${optHTML({ act: 'leave', label: PSTR.goNo, extra: 'Esc' })}</div>` };
    },
    on: {
      sign() { if (!PBO.arm && !window.ACT_FAST) { PBO.arm = 1; return; } PBO.arm = 0; pitSign(); },
      pick(i) { PBO.sel = +i; PBO.arm = 0; PBO.self = 0; },
      self() { const o = pitOffer()[PBO.sel]; if (!o) return; const fee = pitOfferFee(o), a = [0, 5, 10, fee].filter((v, i, l) => v <= fee && l.indexOf(v) === i); PBO.self = a[(a.indexOf(PBO.self) + 1) % a.length]; },
      go() { if (!PBO.arm && !window.ACT_FAST) { PBO.arm = 1; return; } PBO.arm = 0; pitFight(PBO.sel, PBO.self); },
      leave() { closePanel(); }
    } });
}
