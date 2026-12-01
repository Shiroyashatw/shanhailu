/* 《山海錄》DEV-ART2-c 趕路小人（SPEC-ART2 6.1–6.6）。須在 js/ui_world.js、js/icons_stand.js 之後、js/ui.js 之前載入。
 * 規則不動，畫面重播：game.js travel() 照舊一次結算，結算完只多記一筆 HOOKS.lastTrip（不參與任何擲骰）。ui.js 整頁重繪時先問 hold()：
 *   看到新的一筆就先畫輿圖，讓小人從起點沿路線（js/ui_world.js 的 edgePath）走過去，播完才換成結算完的畫面（城鎮、野外、事件面板、墓誌銘）。
 * ・長度 0.9×小時＋0.6 秒，夾在 1.2–5 秒（選單「快」再減半）；按住滑鼠或 Shift 加速 4 倍；點一下、空白鍵、Esc 跳到終點。
 * ・停下來的：路上事件（路線 55–80% 處，位置由起點、終點、出發時刻算，不碰任何擲骰）冒一個「！」0.4 秒再打開；事件結束、人到了目的地，
 *   接著走完剩下的路。過路費不夠：走到稅卡停下（被通緝、夜閉城門本來就以那道關為終點）。死在路上：走到 60% 倒下。
 *   經過插在路中間的小地點（里碑、十里亭）名牌淡入淡出；大霧迷路在路線中段繞一小圈。
 * ・鏡頭：預設視角看得到整條路就不動；超出時跟著小人平移（用地圖原本的飛行：途中只用 CSS 移動畫布，停下才重畫底圖）。
 * ・畫：小人一律是 DOM 小圖（水墨輿圖上是 js/icons_ink.js 的水墨小人，像素地圖上是 js/icons_stand.js 的像素小人）（transform 移動，腳下一圈淡墨影子；夜裡提燈、身邊一圈暖光、整個人壓暗一點）。不放進舞台畫布：
 *   路是 SVG、疊在畫布上面，小人放在畫布裡會被路線蓋住；DOM 也讓 ?art=0、沒有 WebGL 時走同一條路。
 *   元素 walker-pc（data-t＝走到第幾成）。播放中一層透明的幕擋住地圖與行動鈕。
 * ・不播：?fx=0、系統要求減少動態、選單選「不演」、區內走動（地方場景的事，DEV-ART2-d）。 */
'use strict';

(function () {
  const D = window.SHL_DATA, SS = window.SHL_STAND;
  const K = () => window.SHL && window.SHL._k, WM = () => window.SHL_WMAP, SITES = () => window.SHL_SITES;
  if (!D || !SS) return;
  const HX = 398, HY = 280, MW = 796, MH = 560;
  const KEY = 'shl-trip', MODES = ['full', 'fast', 'off'], MODE_TX = { full: '完整', fast: '快', off: '不演' };
  const FX = window.SHL_STAGE ? window.SHL_STAGE.fx : !/[?&]fx=0/.test(location.search) && !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  let mode = 'full';
  try { const v = localStorage.getItem(KEY); if (MODES.indexOf(v) >= 0) mode = v; } catch (e) { /* 私密視窗：照預設 */ }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // 長度（秒）：0.9 × 小時 ＋ 0.6，夾在 1.2–5（SPEC-ART2 6.2）
  const lengthOf = (h) => clamp(0.9 * h + 0.6, 1.2, 5) * (mode === 'fast' ? 0.5 : 1);
  // 路上事件停在哪：0.55–0.8，由起點、終點、出發時刻決定（只拿來畫）
  function stopFrac(T) { let h = 2166136261; const s = T.from + '>' + T.to + '@' + T.t0; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return 0.55 + 0.25 * ((h >>> 0) % 1000) / 999; }

  // ---------- 路線：沿每條邊的折線接起來（原生座標）；記下每一站在折線上的位置 ----------
  function buildPath(T) {
    const M = WM(), ST = SITES(); if (!M || !M.edgePath || !T.edges || !T.edges.length) return null;
    const stops = T.stops && T.stops.length === T.edges.length ? T.stops : null;
    let at = T.from, pts = []; const marks = [];
    T.edges.forEach((e, k) => {
      const to = stops ? stops[k] : (e.a === at ? e.b : e.a);
      let p = M.edgePath(e); if (e.a !== at) p = p.slice().reverse();
      pts = pts.concat(pts.length ? p.slice(1) : p); marks.push({ id: to, n: pts.length - 1 }); at = to;
    });
    if (T.tollStop) { const m = marks.find((q) => q.id === T.tollStop); if (m) { pts = pts.slice(0, m.n + 1); marks.splice(marks.indexOf(m) + 1); } }
    // 起點、終點是小地點時，從那一區的立牌出發、走到那一區（小地點進去才分）
    const pos = (id) => (ST && ST.posOf ? ST.posOf(id) : null);
    const off = ST && ST.areaOf(T.from) !== T.from && pos(T.from) ? 1 : 0;   // 前面多接了一點，各站的索引往後挪一格
    if (off) pts.unshift(pos(T.from));
    const last = marks.length ? marks[marks.length - 1].id : T.to;
    if (ST && ST.areaOf(last) !== last && pos(last)) pts.push(pos(last));
    const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const L = cum[cum.length - 1]; if (!(L > 0.3)) return null;
    // 經過、不停的小地點（不上輿圖的點）：名牌在走過時淡入淡出
    const pass = marks.slice(0, -1).filter((q) => ST && ST.areaOf(q.id) !== q.id).map((q) => ({ id: q.id, f: cum[q.n + off] / L, at: pts[q.n + off] }));
    return { pts, cum, L, pass };
  }
  function at(P, s) {   // 折線上第 s 成（0–1）：[x, y, 方向角]
    const want = s * P.L, c = P.cum, p = P.pts;
    let i = 1; while (i < c.length - 1 && c[i] < want) i++;
    const d = c[i] - c[i - 1] || 1, u = clamp((want - c[i - 1]) / d, 0, 1);
    return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * u, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * u, Math.atan2(p[i][1] - p[i - 1][1], p[i][0] - p[i - 1][0])];
  }
  const dirOf = (a) => { const c = Math.cos(a), s = Math.sin(a); return Math.abs(c) >= Math.abs(s) * 0.8 ? (c > 0 ? 2 : 1) : (s > 0 ? 0 : 3); };   // 0 下 1 左 2 右 3 上

  // ---------- 播放 ----------
  let seen = 0, PLAY = null, REST = null, raf = 0;
  function begin(T, S) {
    if (!FX || mode === 'off' || !WM() || !WM().edgePath) return;
    const ST = SITES(); if (ST && ST.areaWalk && T.from !== T.to && ST.areaWalk(T.from, T.edges)) return;   // 區內走動：地方場景的事
    const path = buildPath(T); if (!path) return;
    const toll = T.from === T.to && T.tollStop, enc = !toll && !S.dead && ((S.scene === 'event' && !(S.event && S.event.night)) || S.scene === 'combat');
    const h = toll ? T.hours : Math.max(T.hours, (T.t1 - T.t0) / 60);
    const lost = !toll && !S.dead && (T.t1 - T.t0) / 60 > T.hours + 0.05;
    const e = S.dead ? 0.6 : enc ? stopFrac(T) : 1;
    start({ T, path, s0: 0, e, L: lengthOf(h), walk: lengthOf(h) * e, pause: S.dead ? 0.6 : enc || toll ? 0.4 : 0, dead: !!S.dead, enc, bang: enc || !!toll, lost });
  }
  function start(o) {
    PLAY = Object.assign({ prog: 0, rate: 1, down: 0, last: 0, follow: null, el: null }, o);
    const v = document.createElement('div'); v.className = 'trip-veil'; v.setAttribute('data-testid', 'trip-veil'); v.title = '點一下跳過・按住加速';
    v.addEventListener('pointerdown', () => { if (PLAY) PLAY.down = performance.now(); });
    v.addEventListener('pointerup', () => { const P = PLAY; if (!P) return; const held = P.down && performance.now() - P.down; P.down = 0; if (held < 200) end(); });
    document.body.appendChild(v); PLAY.veil = v;
  }
  function attach() {
    const P = PLAY, el = WM() && WM().mapEl(); if (!P || !el) return;
    if (!P.el || P.el.parentNode !== el) {
      const box = document.createElement('div'); box.className = 'wm-keep trip-layer';
      box.innerHTML = '<div class="trip-w" data-testid="walker-pc" data-t="0"><img alt="" draggable="false"></div><div class="trip-bang" data-testid="trip-bang">！</div>'
        + P.path.pass.map((q, i) => '<div class="trip-pass" data-i="' + i + '" data-testid="trip-pass-' + esc(q.id) + '">' + esc(D.NODES[q.id].name) + '</div>').join('');
      el.appendChild(box); el.classList.add('trip'); P.el = box; P.ink = el.classList.contains('st') && !!window.SHL_INKVIG;   // DEV-ART2-e：水墨輿圖上是水墨小人
      P.w = box.querySelector('.trip-w'); P.img = P.w.firstChild; P.bangEl = box.querySelector('.trip-bang'); P.passEl = Array.from(box.querySelectorAll('.trip-pass'));
    }
    if (P.follow === null) {   // 預設視角看得到整條路就不動
      const V = WM().view(), x = P.path.pts.map((q) => (q[0] - V.cx) * V.z + HX), y = P.path.pts.map((q) => (q[1] - V.cy) * V.z + HY);
      P.follow = Math.min.apply(null, x) < 30 || Math.max.apply(null, x) > MW - 30 || Math.min.apply(null, y) < 50 || Math.max.apply(null, y) > MH - 30;
    }
    if (!raf) { P.last = performance.now(); raf = requestAnimationFrame(tick); }
    draw();
  }
  function tick(now) {
    raf = 0; const P = PLAY; if (!P) return;
    const dt = clamp((now - P.last) / 1000, 0, 0.1); P.last = Math.max(P.last, now);   // rAF 的時戳可能比 performance.now() 早一點
    P.rate = (P.down && now - P.down > 200) || P.shift ? 4 : 1;
    P.prog += dt * P.rate;
    if (P.prog >= P.walk + P.pause) { end(); return; }
    draw();
    raf = requestAnimationFrame(tick);
  }
  // 走到第幾成（迷路時在 40–55% 的時間原地繞一圈）
  function where(P) {
    const u = clamp(P.prog / (P.walk || 1), 0, 1), span = P.e - P.s0;
    if (!P.lost) return { s: P.s0 + span * u, loop: -1 };
    const a = 0.4, b = 0.55, k = 1 / (1 - (b - a));
    if (u < a) return { s: P.s0 + span * u * k, loop: -1 };
    if (u < b) return { s: P.s0 + span * a * k, loop: (u - a) / (b - a) };
    return { s: P.s0 + span * (u - (b - a)) * k, loop: -1 };
  }
  function draw() {
    const P = PLAY; if (!P || !P.el) return;
    const M = WM(), V = M.view(), w = where(P), q = at(P.path, w.s), S = K() && K().S;
    let x = q[0], y = q[1], ang = q[2];
    if (w.loop >= 0) { const th = w.loop * Math.PI * 2, r = 0.9; x += Math.sin(th) * r; y -= (1 - Math.cos(th)) * r * 0.6; ang = Math.atan2(Math.sin(th) * 0.6, Math.cos(th)); }
    const pausing = P.prog >= P.walk, dir = dirOf(ang), k = pausing ? 0 : [1, 0, 2, 0][Math.floor(P.prog * 8) % 4];
    const tNow = Math.round(P.T.t0 + (P.T.t1 - P.T.t0) * clamp((w.s - P.s0) / ((P.e - P.s0) || 1), 0, 1));
    const G = window.SHL, night = G && G.phaseOf ? G.phaseOf(P.rest ? P.T.t1 : tNow) === 'night' : false;
    const sc = V.z >= 12 ? 2 : 1, fw = 16 * sc, fh = 24 * sc, fell = P.dead && pausing;
    // DOM：位置、data-t；沒有舞台時就是小人本身
    const sx = (x - V.cx) * V.z + HX, sy = (y - V.cy) * V.z + HY;
    P.w.style.width = fw + 'px'; P.w.style.height = fh + 'px';
    P.w.style.transform = 'translate(' + Math.round(sx - fw / 2) + 'px,' + Math.round(sy - fh) + 'px)' + (fell ? ' rotate(90deg)' : '');
    P.w.setAttribute('data-t', (Math.round(w.s * 1000) / 1000).toString());
    const src = (P.ink ? window.SHL_INKVIG : SS).figUrl(dir, k, night); if (P.img.getAttribute('src') !== src) P.img.setAttribute('src', src);
    P.w.classList.toggle('night', night); P.w.classList.toggle('ink', P.ink);
    // 「！」、經過的小地點名牌
    P.bangEl.classList.toggle('on', P.bang && pausing && !P.dead);
    if (P.bang) { P.bangEl.style.left = Math.round(sx + 6 * sc) + 'px'; P.bangEl.style.top = Math.round(sy - fh - 18) + 'px'; }
    P.path.pass.forEach((p, i) => { const el = P.passEl[i]; if (!el) return; const d = Math.abs(w.s - p.f) * P.path.L; el.style.opacity = clamp(1.6 - d / 1.2, 0, 1).toFixed(2); el.style.left = Math.round((p.at[0] - V.cx) * V.z + HX + 8) + 'px'; el.style.top = Math.round((p.at[1] - V.cy) * V.z + HY - 26) + 'px'; });
    // DEV-ART2-f：走過動態地點旁邊時，那個記號輕輕亮一下（畫面距離 90px 內）
    const el = M.mapEl(); if (el) el.querySelectorAll('.wdyn').forEach((d) => { const near = Math.hypot((+d.dataset.wx - V.cx) * V.z + HX - sx, (+d.dataset.wy - V.cy) * V.z + HY - sy) < 90; if (d.classList.contains('near') !== near) d.classList.toggle('near', near); });
    // 右欄的時鐘跟著補（只是顯示；S.t 已經是結束時刻）
    if (G && S && !P.rest) { const c = document.querySelector('[data-testid=clock]'); if (c) { const a = c.querySelector('.ckd'), b = c.querySelector('.ckp'), m = c.querySelector('.ckm'); if (a) a.textContent = '第 ' + G.dayOf(tNow) + ' 日・'; if (b) b.textContent = G.fmtPhase(tNow); if (m) m.textContent = ' ' + G.fmtClock(tNow); } }
    // 鏡頭：小人走出畫面中間那一塊就往前平移
    if (P.follow && !V.anim && (sx < MW * 0.22 || sx > MW * 0.78 || sy < MH * 0.25 || sy > MH * 0.75)) {
      const ahead = at(P.path, clamp(w.s + 0.12, 0, P.e));
      (M.look || M.setView)({ cx: (x + ahead[0]) / 2, cy: (y + ahead[1]) / 2, z: V.z }, 520);   // 畫面座標（DEV-ART2-f）
    }
  }
  function end() {
    const P = PLAY; if (!P) return;
    PLAY = null; if (raf) { cancelAnimationFrame(raf); raf = 0; }
    if (P.el) P.el.remove(); if (P.veil) P.veil.remove();
    const mel = WM() && WM().mapEl(); if (mel) mel.querySelectorAll('.wdyn.near').forEach((d) => d.classList.remove('near'));
    if (P.enc && !P.rest) REST = { T: P.T, path: P.path, s: P.e, L: P.L };
    const K0 = K(); if (K0) K0.emit();   // 換成結算完的畫面
  }
  // 事件結束、人到了目的地：接著走完剩下的路；被送回起點或別處就不硬走
  function restCheck(S) {
    const R = REST, H = K() && K().HOOKS;
    if (S.scene === 'event' || S.scene === 'combat' || S.scene === 'loot') return;
    REST = null;
    if (S.dead || !H || H.lastTrip !== R.T || S.loc !== R.T.to) return;
    start({ T: R.T, path: R.path, s0: R.s, e: 1, L: R.L, walk: Math.max(0.6, R.L * (1 - R.s)), pause: 0, rest: true });
  }

  // ---------- 對 ui.js 的接口 ----------
  // 整頁重繪時先問：有趕路要播（或正在播）就回 true，中欄改畫 html()
  function hold(S) {
    const H = K() && K().HOOKS, T = H && H.lastTrip;
    if (T && T.n !== seen) { seen = T.n; REST = null; if (PLAY) end(); begin(T, S); }
    else if (!PLAY && REST) restCheck(S);
    return !!PLAY;
  }
  function html(S, U) {
    const P = PLAY, T = P.T, G = window.SHL, ps = Object.create(S);
    ps.loc = T.from; ps.dest = null;   // 輿圖照出發時的樣子畫：此地在起點、路線亮著
    const ctx = { G, D, ico: U.ico, tx: U.tx, TX: U.TX, dest: null, p: { edges: T.edges }, td: G.tideInfo() };
    let h = window.SHL_WORLDUI.mapHtml(ps, ctx);
    const to = T.tollStop || T.to;
    h += '<div class="departbar trip-bar" data-testid="trip-bar"><div class="dname"><b>前往' + esc(D.NODES[to].name) + '</b><span class="sub">自' + esc(D.NODES[T.from].name) + '・趕路中</span></div><span class="sub dhint">點一下畫面、空白鍵或 Esc 跳過；按住滑鼠或 Shift 加速</span><button class="btn dark go" data-testid="trip-skip">跳過</button></div>';
    h += '<div class="logbox" style="top:628px;height:74px" data-testid="log"><div class="dim">在路上……</div></div>';
    return h;
  }
  function after() { if (PLAY) attach(); }
  function menuHtml() { return '<p><button class="btn" data-trip="mode" data-testid="trip-mode">趕路演出：' + MODE_TX[mode] + '</button> <span class="dim">完整／快（一半長度）／不演；按住加速、點一下跳過</span></p>'; }
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-trip="mode"]'); if (!b) return;
    mode = MODES[(MODES.indexOf(mode) + 1) % MODES.length]; try { localStorage.setItem(KEY, mode); } catch (err) { /* 存不了就只在這次有效 */ }
    const K0 = K(); if (K0) K0.emit();
  });
  // 播放中：空白鍵、Esc 跳過；Shift 加速；其他鍵不讓它動到遊戲
  window.addEventListener('keydown', (e) => {
    const P = PLAY; if (!P) return;
    if (e.key === ' ' || e.key === 'Escape' || e.key === 'Spacebar') end(); else if (e.key === 'Shift') P.shift = true;
    e.preventDefault(); e.stopImmediatePropagation();
  }, true);
  window.addEventListener('keyup', (e) => { if (PLAY && e.key === 'Shift') PLAY.shift = false; }, true);

  // 24 幀（4 向 × 3 幀 × 提燈與否）；水墨小人用到才畫（一幀約 1ms，開局多畫 24 張會跟立體場景的試畫搶時間）先轉好、先解碼：第一趟走路時才轉會卡一兩幀
  const warm = () => { const keep = []; for (let d = 0; d < 4; d++) for (let k = 0; k < 3; k++) [false, true].forEach((l) => { const im = new Image(); im.src = SS.figUrl(d, k, l); keep.push(im); }); window.SHL_TRIP._warm = keep; };
  setTimeout(() => (window.requestIdleCallback ? window.requestIdleCallback(warm) : warm()), 500);

  window.SHL_TRIP = {
    hold, html, after, menuHtml, playing: () => !!PLAY,
    mode: () => mode,
    // 測試用：目前播到哪（null＝沒在播）
    state: () => (PLAY ? { t: where(PLAY).s, e: PLAY.e, walk: PLAY.walk, pause: PLAY.pause, prog: PLAY.prog, enc: PLAY.enc, dead: PLAY.dead, lost: PLAY.lost, rest: !!PLAY.rest, follow: PLAY.follow, pass: PLAY.path.pass.map((q) => q.id) } : null),
    _t: { lengthOf, stopFrac, buildPath, setMode: (m) => { if (MODES.indexOf(m) >= 0) mode = m; } },
  };
})();
