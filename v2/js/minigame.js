'use strict';
/* PF 製作小遊戲（panel_craft.js 按「開始」時叫 mgameStart）：煉藥看火候、烹食翻面、打造三錘、皮件照著裁、製符筆順。
 * 全部五秒以內、只用空白鍵或方向鍵；美術用程式畫（120×40 的小畫布放大三倍，跟遊戲同一種像素）。
 * 結果三檔接到 craft.js 的規則上：普通＝原樣；得心應手、手忙腳亂＝成功率與品級機率往好／壞推一小步（數字全在 MGAME_FX）。
 * 時間：用 requestAnimationFrame 的真實時間；玩的時候面板開著、世界時間不走，做完才照原本的製作時間走（actRing）。
 * 測試：window.MG_TEST = '好'|'普'|'差' 直接給結果、不玩；window.MG_NOW = () => 毫秒 換掉時鐘。 */
// 加減集中在這裡：ok＝成功率加減（本來就 100% 的不會因為手忙腳亂變失敗）；up＝品級機率挪多少到上／下一檔（只在本來就可能出的品級之間挪，不破封頂）
const MGAME_FX = { 好: { ok: 0.05, up: 0.15 }, 普: { ok: 0, up: 0 }, 差: { ok: -0.05, up: -0.15 } };
const MGAME_NAME = { 好: '得心應手', 普: '普通', 差: '手忙腳亂' };
const MGAME_ACE = 3;     // 同一張配方得心應手幾次之後，配方格上標一顆星（「直接做」一開始就有）
const MGAME_LIMIT = 5;   // 秒：沒做完就算手忙腳亂
const MGAME_KIND = { yao: 'fire', peng: 'flip', duan: 'hammer', pi: 'cut', fu: 'stroke' };
const MGAME_TITLE = { fire: '看火候', flip: '看熟度起鍋', hammer: '三錘', cut: '照著裁', stroke: '筆順' };
const MGAME_HINT = { fire: '游標擺到綠區時按空白鍵', flip: '熟度環走到綠段時按空白鍵起鍋：早了生、晚了焦', hammer: '白圈縮到綠色靶圈時按空白鍵，連打三錘',
  cut: '照亮起來的箭頭，依序按方向鍵', stroke: '先記住符上的筆順，蓋住之後照順序按方向鍵' };
// 小遊戲區底下那行字（panel_craft.js）：規則每次都寫；還沒開始多一句成敗差在哪
const mgameTip = (k, g) => g ? (g.res ? '' : MGAME_HINT[k]) : `${MGAME_TITLE[k]}：${MGAME_HINT[k]}。做得好品級較好，手忙腳亂較差；不想玩按「直接做」`;
let MGAME = null, MGAME_CUR = null;   // MGAME：正在玩的那一局；MGAME_CUR：做的那一刻套用哪一檔（craftPlan 看）

/* ---------- 結果接到規則：做的那一刻（MGAME_CUR）才推，預覽照舊 ---------- */
{ const P0 = craftPlan; craftPlan = function (c) {
  const pl = P0(c), f = MGAME_CUR && MGAME_FX[MGAME_CUR]; if (!f || (!f.ok && !f.up)) return pl;
  if (pl.pOk < 1) pl.pOk = clamp(pl.pOk + f.ok, 0, 1);
  pl.odds = mgameShift(Object.assign({}, pl.odds), f.up); return pl;
}; }
// 品級機率挪 p（正往上、負往下）：從最低（最高）那一檔挪到相鄰的、本來就有機會的那一檔；只有一檔就不動
function mgameShift(o, p) {
  const has = GRADE_ORDER.filter(g => o[g] > 0); if (has.length < 2 || !p) return o;
  const [a, b] = p > 0 ? [has[0], has[1]] : [has[has.length - 1], has[has.length - 2]], m = Math.min(Math.abs(p), o[a]);
  o[a] -= m; o[b] += m; if (o[a] <= 1e-9) delete o[a]; return o;
}

/* ---------- 畫圖小零件 ---------- */
const MGW = 120, MGH = 40;
const mgNow = () => (window.MG_NOW ? window.MG_NOW() : performance.now());
const MG_DIR = { ArrowUp: 0, KeyW: 0, ArrowRight: 1, KeyD: 1, ArrowDown: 2, KeyS: 2, ArrowLeft: 3, KeyA: 3 };
const MG_ARROW = ['...#...', '..###..', '.#.#.#.', '#..#..#', '...#...', '...#...', '...#...'];
function mgArrow(x, d, ox, oy, col, s) {
  x.fillStyle = col;
  for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) { const [u, v] = [[i, j], [j, 6 - i], [6 - i, 6 - j], [6 - j, i]][d]; if (MG_ARROW[v][u] === '#') x.fillRect(ox + i * s, oy + j * s, s, s); }
}
// 一段圓弧：f0～f1 是從正上方順時針的比例
function mgRing(x, cx, cy, r, f0, f1, col) {
  x.fillStyle = col; const n = Math.max(8, Math.ceil(r * 7));
  for (let i = Math.floor(f0 * n); i <= Math.ceil(f1 * n); i++) { const a = (i / n) * Math.PI * 2; x.fillRect(Math.round(cx + r * Math.sin(a)), Math.round(cy - r * Math.cos(a)), 1, 1); }
}
function mgMix(cols, f) {
  const i = Math.min(cols.length - 2, Math.floor(f * (cols.length - 1))), u = f * (cols.length - 1) - i, h = (c) => [1, 3, 5].map(k => parseInt(c.slice(k, k + 2), 16));
  const a = h(cols[i]), b = h(cols[i + 1]); return `rgb(${a.map((v, k) => Math.round(v + (b[k] - v) * u)).join(',')})`;
}
function mgFlames(x, ox, oy, n, t) {
  for (let i = 0; i < n; i++) { const h = 3 + Math.round(1.5 * Math.sin(t * 9 + i * 1.7) + 1.5); x.fillStyle = '#d8433b'; x.fillRect(ox + i * 3, oy - h, 2, h); x.fillStyle = '#f08a2e'; x.fillRect(ox + i * 3, oy - h + 1, 2, h - 1); x.fillStyle = '#f6dc6a'; x.fillRect(ox + i * 3, oy - Math.max(1, h - 3), 2, Math.max(1, h - 3)); }
}
const mgSeq = (n) => Array.from({ length: n }, () => Math.floor(Math.random() * 4));   // 玩法的亂數用 Math.random：不動遊戲的種子

/* ---------- 五種玩法：init(g) 開局、key(g, code, t) 按鍵、tick(g, t) 每格（超時之類）、draw(x, g, t) 畫；g.res 一給就結束 ---------- */
const MGK = {
  fire: {   // 煉藥：溫度條上一段綠區，游標來回擺；綠區寬度隨煉藥熟練變寬
    init(g) { g.w = 0.12 + Math.min(0.14, g.lv * 0.0028); g.c = 0.3 + Math.random() * 0.4; },
    pos: (t) => { const u = (t / 0.75) % 2; return u < 1 ? u : 2 - u; },
    key(g, code, t) { if (code !== 'Space' && code !== 'Enter') return; const p = this.pos(t), d = Math.abs(p - g.c); g.at = p; g.res = d <= g.w / 2 ? '好' : d <= g.w ? '普' : '差'; },
    draw(x, g, t) {
      x.fillStyle = '#5a3424'; x.fillRect(4, 16, 24, 21); x.fillStyle = '#7a4a32';
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) x.fillRect(5 + i * 6 + (j % 2) * 2, 17 + j * 5, 4, 4);
      x.fillStyle = '#140c08'; x.fillRect(9, 26, 14, 9); mgFlames(x, 10, 35, 4, t);
      x.fillStyle = '#3a4650'; x.fillRect(8, 8, 16, 8); x.fillStyle = '#56636e'; x.fillRect(7, 7, 18, 2); x.fillStyle = '#9aa8b2'; x.fillRect(9, 9, 2, 5);
      x.fillStyle = 'rgba(220,230,235,.55)'; x.fillRect(14 + Math.round(Math.sin(t * 4) * 2), 2, 2, 3); x.fillRect(17 + Math.round(Math.cos(t * 3) * 2), 0, 2, 3);
      const bx = 36, bw = 78, by = 16, bh = 9, zx = (v) => bx + Math.round(clamp(v, 0, 1) * (bw - 1));
      x.fillStyle = OUT; x.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
      for (let i = 0; i < bw; i++) { x.fillStyle = mgMix(['#3a6aa8', '#c8a040', '#d8433b'], i / (bw - 1)); x.fillRect(bx + i, by, 1, bh); }
      x.fillStyle = '#e8c860'; x.fillRect(zx(g.c - g.w), by + 2, zx(g.c + g.w) - zx(g.c - g.w), bh - 4);
      x.fillStyle = '#5fc04a'; x.fillRect(zx(g.c - g.w / 2), by, Math.max(2, zx(g.c + g.w / 2) - zx(g.c - g.w / 2)), bh);
      x.fillStyle = '#9adf7a'; x.fillRect(zx(g.c - g.w / 2), by, Math.max(2, zx(g.c + g.w / 2) - zx(g.c - g.w / 2)), 1);
      if (g.idle) return;
      const cx = zx(g.res ? g.at : this.pos(t)); x.fillStyle = '#f4f0e6'; x.fillRect(cx, by - 2, 1, bh + 4);
      x.fillRect(cx - 2, by - 6, 5, 1); x.fillRect(cx - 1, by - 5, 3, 1); x.fillRect(cx, by - 4, 1, 1);
    }
  },
  flip: {   // 烹食：鍋裡的東西慢慢變色、熟度環在長；到綠段按空白鍵起鍋
    init(g) { g.w = 0.12 + Math.min(0.08, g.lv * 0.0016); g.a = 0.62 + Math.random() * 0.12; },
    fill: (t) => t / 3.4,
    tick(g, t) { if (this.fill(t) >= 1.2) { g.at = 1.2; g.res = '差'; } },   // 焦了
    key(g, code, t) { if (code !== 'Space' && code !== 'Enter') return; const f = this.fill(t); g.at = f; g.res = f >= g.a && f <= g.a + g.w ? '好' : f >= g.a - 0.1 && f <= g.a + g.w + 0.1 ? '普' : '差'; },
    draw(x, g, t) {
      const f = g.idle ? 0 : g.res ? g.at : this.fill(t), cx = 60, cy = 20, col = mgMix(['#e89a8a', '#d9a050', '#a8642e', '#5a3420', '#221510'], Math.min(1, f / 1.2));
      mgFlames(x, cx - 7, 39, 5, t);
      x.fillStyle = '#2a2f36'; [12, 13, 13, 12, 11, 9, 6].forEach((hw, j) => x.fillRect(cx - hw, cy + j + 1, hw * 2, 1));
      x.fillStyle = '#4a525c'; x.fillRect(cx - 14, cy, 28, 2); x.fillRect(cx + 14, cy + 1, 7, 2);
      x.fillStyle = col; x.fillRect(cx - 7, cy - 3, 14, 3); x.fillRect(cx - 5, cy - 4, 10, 1);
      x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(cx - 4, cy - 3, 3, 1);
      mgRing(x, cx, cy - 1, 17, 0, 1, '#2a3d47');
      if (f > 0) mgRing(x, cx, cy - 1, 17, 0, Math.min(1, f / 1.2), '#f0c050');
      mgRing(x, cx, cy - 1, 19, g.a / 1.2, (g.a + g.w) / 1.2, '#5fc04a');
    }
  },
  hammer: {   // 打造：三次落錘，白圈往中心縮，縮到綠靶圈按空白鍵；三錘合計
    D: 1.1, T: 0.3,
    init(g) { g.sc = []; g.ts = 0; },
    r(g, t) { return 1 - (t - g.ts) / this.D; },
    hit(g, t, s) { g.sc.push(s); g.ts = t; g.fl = t; if (g.sc.length >= 3) { const n = g.sc.reduce((a, b) => a + b, 0); g.res = n >= 5 ? '好' : n >= 3 ? '普' : '差'; } },
    tick(g, t) { while (!g.res && this.r(g, t) < 0) this.hit(g, g.ts + this.D, 0); },   // 沒按：這一錘落空
    key(g, code, t) { if (code !== 'Space' && code !== 'Enter') return; const e = Math.abs(this.r(g, t) - this.T), m = 1 + Math.min(0.6, g.lv * 0.006); this.hit(g, t, e < 0.07 * m ? 2 : e < 0.16 * m ? 1 : 0); },   // 熟練越高容許的差越寬（100 時 1.6 倍）
    draw(x, g, t) {
      const cx = 74, cy = 20, R = 17;
      x.fillStyle = '#3a4048'; x.fillRect(cx - 18, cy + 8, 36, 5); x.fillRect(cx - 25, cy + 8, 7, 3); x.fillRect(cx - 8, cy + 13, 16, 6); x.fillRect(cx - 13, cy + 19, 26, 3);
      x.fillStyle = '#5a626c'; x.fillRect(cx - 18, cy + 8, 36, 1);
      x.fillStyle = '#f08a2e'; x.fillRect(cx - 9, cy + 6, 18, 2); x.fillStyle = '#f6dc6a'; x.fillRect(cx - 6, cy + 6, 12, 1);
      mgRing(x, cx, cy, R * this.T, 0, 1, '#5fc04a');
      if (!g.idle && !g.res) mgRing(x, cx, cy, Math.max(0, this.r(g, t)) * R, 0, 1, '#f4f0e6');
      if (g.fl != null && t - g.fl < 0.2) { x.fillStyle = '#f6dc6a'; for (let i = 0; i < 6; i++) x.fillRect(cx - 10 + i * 4, cy + 2 - (i % 3) * 2, 1, 1); }
      for (let i = 0; i < 3; i++) { const s = g.sc[i]; x.fillStyle = s === undefined ? '#4a5560' : ['#e2463c', '#d8b440', '#5fc04a'][s]; x.fillRect(6 + i * 12, 12, 8, 4); x.fillStyle = '#8a5c34'; x.fillRect(9 + i * 12, 16, 2, 9); }
    }
  },
  cut: {   // 皮件：依序亮起四個方向箭頭，照順序按方向鍵
    init(g) { g.seq = mgSeq(4); g.i = 0; g.err = 0; },
    key(g, code, t) {
      const d = MG_DIR[code]; if (d === undefined) return;
      if (d === g.seq[g.i]) { const e = g.err - (g.lv >= 50 ? 1 : 0); if (++g.i >= g.seq.length) g.res = e <= 0 ? '好' : e === 1 ? '普' : '差'; } else { g.err++; g.fl = t; }   // 熟練 50 起錯一下照算得心應手
    },
    draw(x, g, t) {
      x.fillStyle = '#a8784a'; x.fillRect(8, 5, 104, 30); x.fillRect(6, 9, 2, 22); x.fillRect(112, 9, 2, 22); x.fillRect(12, 3, 96, 2); x.fillRect(12, 35, 96, 2);
      x.fillStyle = '#c8946a'; x.fillRect(14, 6, 30, 1); x.fillStyle = '#7a5030'; for (let i = 12; i < 108; i += 4) { x.fillRect(i, 8, 2, 1); x.fillRect(i, 31, 2, 1); }
      if (g.idle) return;
      const bad = g.fl != null && t - g.fl < 0.25;
      g.seq.forEach((d, i) => mgArrow(x, d, 13 + i * 26, 13, i < g.i ? '#3f8a3a' : i === g.i ? (bad ? '#e2463c' : Math.floor(t * 4) % 2 ? '#f6dc6a' : '#fff4c0') : '#5a3a22', 2));
    }
  },
  stroke: {   // 製符：先亮出三到四筆，記住；蓋住之後照順序按方向鍵（比皮件多一個「先看再蓋住」）
    SHOW: 1.6,
    init(g) { g.seq = mgSeq(3 + (Math.random() < 0.5 ? 1 : 0)); g.i = 0; g.err = 0; },
    shown(g, t) { return g.hide == null && t < this.SHOW + Math.min(1, (g.lv || 0) * 0.01); },   // 熟練越高筆順亮得越久（100 時多 1 秒）
    key(g, code, t) { if (MG_DIR[code] === undefined) return; if (this.shown(g, t)) g.hide = t; MGK.cut.key(g, code, t); },
    draw(x, g, t) {
      const bad = g.fl != null && t - g.fl < 0.25;
      x.fillStyle = bad ? '#e2463c' : '#8a2a22'; x.fillRect(14, 1, 92, 38); x.fillStyle = '#e8c860'; x.fillRect(15, 2, 90, 36);
      x.fillStyle = '#d8b450'; x.fillRect(17, 4, 86, 1); x.fillRect(17, 35, 86, 1);
      if (g.idle) return;
      const n = g.seq.length, x0 = 60 - (n * 22) / 2 + 4, show = this.shown(g, t) && !g.res;
      g.seq.forEach((d, i) => { if (show || i < g.i) mgArrow(x, d, x0 + i * 22, 13, '#b8302a', 2); else { x.fillStyle = i === g.i && !g.res ? '#b89a40' : '#d8bc58'; x.fillRect(x0 + i * 22 + 4, 19, 6, 2); } });
    }
  }
};

/* ---------- 框架：開局、每格、按鍵、收尾 ---------- */
function mgameDraw(g, t) {
  const cv = panelEl.querySelector('canvas.mgc'); if (!cv) return;
  const x = cv.getContext('2d'); x.fillStyle = '#0f1a20'; x.fillRect(0, 0, MGW, MGH); MGK[g.k].draw(x, g, t);
}
// 還沒開始：畫一張靜的（面板每次重畫後叫）
function mgameIdle(sk) { if (MGAME) return; const k = MGAME_KIND[sk], g = { k, lv: profLv(CK[sk].prof), idle: 1 }; MGK[k].init(g); mgameDraw(g, 0); }
function mgameStart(sk, lv, done) {
  const k = MGAME_KIND[sk], g = { k, sk, lv, t0: mgNow(), done, panel: PANEL, first: !(P.mgSeen || {})[k] };
  MGK[k].init(g); MGAME = g; requestAnimationFrame(mgameLoop); return g;
}
function mgameLoop() {
  const g = MGAME; if (!g) return;
  if (PANEL !== g.panel) { MGAME = null; return; }   // 面板被關了：這一局不算
  const t = (mgNow() - g.t0) / 1000;
  if (!g.res) { const K = MGK[g.k]; if (K.tick) K.tick(g, t); if (!g.res && t > MGAME_LIMIT) g.res = '差'; if (g.res) { g.te = t; renderPanel(); } }
  mgameDraw(g, t);
  if (g.res && t - g.te > 0.8) { MGAME = null; (P.mgSeen || (P.mgSeen = {}))[g.k] = 1; g.done(g.res); return; }   // 結果停 0.8 秒再做
  requestAnimationFrame(mgameLoop);
}
// 玩的時候所有鍵都吃掉（Esc 由面板先處理）
function mgameKey(code) {
  const g = MGAME; if (!g) return false;
  if (!g.res) { const t = (mgNow() - g.t0) / 1000; MGK[g.k].key(g, code, t); if (g.res) { g.te = t; renderPanel(); } }
  return true;
}
function mgameStop() { MGAME = null; }
// 「自己配」那一格、還說不準的成品：一個問號
const MGAME_Q = ['..oooo..', '.oyyyyo.', '.oyooyo.', '..o.oyo.', '...oyo..', '...oyo..', '....o...', '...oyo..'];
let MGAME_QURL = null;
function mgameQURL() {
  if (!MGAME_QURL) { const [c, g] = mkc(48, 48), [s, h] = mkc(8, 8); PX(h, MGAME_Q, { o: OUT, y: '#f6dc6a' }, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(s, 0, 0, 48, 48); MGAME_QURL = c.toDataURL(); }
  return MGAME_QURL;
}
