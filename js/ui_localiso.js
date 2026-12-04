/* 《山海錄》DEV-ART4 斜視角場景（SPEC-ART4）：地方場景改用離線算好的斜視角像素圖（.claude/skills/shanhai-iso-scene 畫的），取代立體場景那一套。第一處：灰窯鎮（含窯工棚戶）。
 * 須在 js/iso_huiyao.js、js/ui_local3d*.js 之後載入。接手的方式跟 js/ui_local3d.js 一樣：包住 SHL_LOCAL.after／walker；DOM 照舊由 js/ui.js 畫，這裡只換底圖、把可點的東西對到場景上。
 * ・底圖：img/iso/<區>_<day|dusk|night>.png（整個鎮一張，比畫面大；鏡頭跟著主角，空白處可以拖著看）。清晨用黃昏那一張。
 * ・人：主角、有名字的人、路人畫在一張蓋在底圖上的畫布。img/iso/<區>_depth.png 是每個像素的遠近（(c+r)×16＋z，見產生檔的註解），
 *   人走到房子後面時照它一個像素一個像素擋掉；主角被擋住的部分留一層淡色剪影。DOM 的 npc-*、walker-*、local-pc 是透明的可點框。
 * ・走路：可走格（js/iso_huiyao.js 的 walk）上找路。點建築、出口、街上的人：主角先走到門口／旁邊再做原本那件事；區內走動（spot-*）照趕路公式的長度走過去。
 *   不演：?fx=0、系統要求減少動態、選單「趕路演出：不演」。演出中點一下、空白鍵、Esc 跳過。
 * ・世界地圖：這一套開著、而且人在做好的區裡時，G.known() 只認做好的地點（only／has；game.js known、ui_world.js、ui_dyn.js 來問）。
 *   人不在做好的區裡（舊存檔、被押去別處）就不限制，免得卡在走不回來的地方。
 * ・開關：預設開；?iso=0 這次不開、?iso=1 這次開。圖載不到 → 交回原本那一套（立體場景／像素畫面），世界地圖也不限制。
 * 測試用：SHL_ISO.state()。 */
'use strict';

(function () {
  const LOC = window.SHL_LOCAL, SS = window.SHL_STAND, DATA = window.SHL_ISO_DATA;
  if (!LOC || !SS || !DATA) return;
  const qs = location.search, qv = /[?&]iso=([01])/.exec(qs);
  // shortcut: 自動化測試（navigator.webdriver）沒指定時不開——跟 js/stage3d.js 同一個理由：既有的 e2e 驗的是原本的畫面和整張世界地圖。要驗這一套帶 ?iso=1；哪天全套改驗這一套再拿掉。
  const WANT = qv ? qv[1] === '1' : !navigator.webdriver;
  const FX = !/[?&]fx=0/.test(qs) && !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const K = () => window.SHL && window.SHL._k, SITES = () => window.SHL_SITES, TRIP = () => window.SHL_TRIP, D = () => window.SHL_DATA;
  const VW = 796, FW = 32, FH = 48, SPEED = 7;   // 人物畫成 32×48（原圖 16×24 放大一倍）；走路每秒 7 格
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), px = (v) => Math.round(v) + 'px';
  const FIGV = { fig_man: 'man', fig_woman: 'woman', fig_elder: 'elder', fig_child: 'child', fig_soldier: 'soldier' };
  const TINT = { day: [1, 1, 1], dusk: [1, 0.86, 0.74], night: [0.5, 0.56, 0.78] };

  // 每一區：建築 id → [門口名（產生檔 doors 的鍵）, c0, c1, r0, r1, 高 px]；小地點的站位；出口；有名字的人站哪；路人的路線（順序對 js/ui.js STREET_WALKS 的第幾條）
  const AREA = {
    huiyao: {
      src: 'img/iso/huiyao_',
      blds: {
        hy_smith: ['石記鐵鋪', 1.4, 6.4, 17, 21.5, 140], hy_market: ['天星分號', 12.5, 19.5, 16.5, 21.5, 200], hy_inn: ['老窯客棧', 39.5, 46.5, 16.2, 21.5, 250],
        hy_apoth: ['回春藥鋪', 6, 10.5, 29, 34.2, 150], hy_board: ['鎮衙', 20, 27, 27.8, 32.3, 180], hy_shrine: ['窯神廟', 9, 13, 8.6, 12.2, 130], hy_leather: ['皮匠鋪', 42.5, 47, 30, 34, 120],
      },
      spots: { huiyao: { stand: [30, 25.2], tag: [30, 23.8, 60] }, gd12: { stand: [8.7, 13.3], tag: [3.7, 10, 70] } },
      huts: [[0.8, 3.3, 11.3, 13.2, 70], [4.2, 6.8, 11.3, 13.2, 70], [0.5, 3, 7.3, 9.3, 70], [3.8, 6.3, 7.3, 9.3, 70]],   // 棚戶的矮屋：小地點自己的建築（棚戶通鋪、小攤）對到這幾間
      gate: [30, 37.2],
      npcs: { np_story: [36.6, 28.4], np_aman: [41.4, 23.2], np_miner: [27, 19.6] },
      seats: [[33.4, 25.6], [26.6, 23.4], [36.2, 23.6], [21, 23.4], [39.6, 24.6], [31.8, 28.2]],
      walks: [
        [[1, 23.7], [14, 23.6], [28, 23.9], [48.5, 23.7]],                       // 大街
        [[30, 36.8], [30, 30], [29.9, 25], [30.2, 19]],                          // 南鎮口到窯前場
        [[14.8, 22.6], [14.8, 27.6], [14.6, 33.5]],                              // 西巷
        [[32.4, 27.4], [40.4, 27.4], [41.4, 30.4], [32.4, 30.4], [32.4, 27.4]],  // 廣場一圈
        [[34, 24.4], [41, 23], [48.5, 23.9]],                                    // 客棧前
        [[30, 18.8], [27, 18.8], [27, 16.85], [34.4, 16.85], [33.6, 19]],        // 窯前場
      ],
    },
  };
  Object.keys(AREA).forEach((a) => { AREA[a].D = DATA[a]; AREA[a].a = a; });
  const ALLOW = {}; Object.keys(AREA).forEach((a) => Object.keys(AREA[a].spots).forEach((id) => { ALLOW[id] = a; }));

  // ---------- 載圖 ----------
  const IMG = {}, DEP = {};   // IMG['huiyao|day']＝{ im, ok }；DEP.huiyao＝Uint16Array
  let failed = false;
  function fail(what) { if (failed) return; failed = true; if (window.console) console.warn('[斜視角場景] 載不到 ' + what + '，退回原本的畫面'); teardown(); const k = K(); if (k) k.emit(); }
  function img(A, ph) {
    const key = A.a + '|' + ph; if (IMG[key]) return IMG[key];
    const o = IMG[key] = { im: new Image(), ok: false };
    o.im.onload = () => { o.ok = true; const k = K(); if (k && (CUR || cfgOf(k.S))) k.emit(); };
    o.im.onerror = () => fail(A.src + ph + '.png');
    o.im.src = A.src + ph + '.png'; return o;
  }
  function depth(A) {
    if (DEP[A.a] !== undefined) return DEP[A.a];
    DEP[A.a] = null;
    const im = new Image();
    im.onload = () => {
      try {
        const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
        const d = g.getImageData(0, 0, c.width, c.height).data, o = new Uint16Array(c.width * c.height);
        for (let i = 0, j = 0; i < o.length; i++, j += 4) o[i] = (d[j] << 8) | d[j + 1];
        DEP[A.a] = o; const k = K(); if (k && (CUR || cfgOf(k.S))) k.emit();
      } catch (e) { fail('深度圖（讀不出像素）'); }
    };
    im.onerror = () => fail(A.src + 'depth.png');
    im.src = A.src + 'depth.png'; return null;
  }
  const phaseOf = (S) => { const G = window.SHL, p = G && G.phaseOf ? G.phaseOf(S.t) : 'day'; return p === 'night' ? 'night' : p === 'day' ? 'day' : 'dusk'; };
  if (WANT) Object.keys(AREA).forEach((a) => { depth(AREA[a]); img(AREA[a], 'day'); });   // 先載：開局選完出身、取完名字通常就好了

  // ---------- 座標 ----------
  // 格座標 (c 往東, r 往南) → 底圖像素。北坡比鎮上高 tz px，兩道石階每 0.4 格降 8 px
  function hAt(A, c, r) { const J = A.D; if (r < J.te) return J.tz; if (r < J.te + 2 && J.steps.some((s) => c >= s[0] && c <= s[1])) return 40 - 8 * Math.floor((r - J.te) / 0.4); return 0; }
  const mapXY = (A, c, r, z) => [(c - r) * 32 + A.D.ox, (c + r) * 16 - (z === undefined ? hAt(A, c, r) : z) + A.D.oy];
  // 可走格
  function grid(A) {
    if (A.G) return A.G;
    const Wk = A.D.walk, bin = atob(Wk.bits), n = Wk.w * Wk.h, g = new Uint8Array(n);
    for (let i = 0; i < n; i++) g[i] = (bin.charCodeAt(i >> 3) >> (7 - (i & 7))) & 1;
    return (A.G = g);
  }
  const cell = (A, c, r) => { const Wk = A.D.walk, x = Math.floor((c - Wk.c0) * Wk.hs), y = Math.floor((r - Wk.r0) * Wk.hs); return x < 0 || y < 0 || x >= Wk.w || y >= Wk.h ? -1 : y * Wk.w + x; };
  const free = (A, c, r) => { const i = cell(A, c, r); return i >= 0 && grid(A)[i] === 1; };
  function snap(A, p) {   // 最近的可走格（站位剛好落在障礙邊上時）
    if (free(A, p[0], p[1])) return p;
    const hs = A.D.walk.hs;
    for (let d = 1; d < 4 * hs; d++) for (let i = -d; i <= d; i++) for (const q of [[i, -d], [i, d], [-d, i], [d, i]]) { const c = p[0] + q[0] / hs, r = p[1] + q[1] / hs; if (free(A, c, r)) return [c, r]; }
    return p;
  }
  const sight = (A, a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * A.D.walk.hs * 2); for (let i = 1; i < n; i++) if (!free(A, a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n)) return false; return true; };
  // 找路：從終點往回一圈一圈擴（八方向），再把看得到的點拉直。找不到＝直線走過去
  function pathOf(A, from, to) {
    const a = snap(A, from), b = snap(A, to), Wk = A.D.walk, g = grid(A), s = cell(A, a[0], a[1]), t = cell(A, b[0], b[1]);
    let pts = [a, b];
    if (s >= 0 && t >= 0 && s !== t && !sight(A, a, b)) {
      const prev = new Int32Array(g.length).fill(-1), q = new Int32Array(g.length); let h = 0, n = 0; q[n++] = t; prev[t] = t;
      const w = Wk.w, N = [-1, 1, -w, w, -w - 1, -w + 1, w - 1, w + 1];
      while (h < n && prev[s] < 0) { const i = q[h++], x = i % w; for (let k = 0; k < 8; k++) { const j = i + N[k]; if (j < 0 || j >= g.length || !g[j] || prev[j] >= 0) continue; const dx = (j % w) - x; if (dx > 1 || dx < -1) continue; if (k > 3 && (!g[i + N[k < 6 ? 2 : 3]] || !g[i + (dx < 0 ? -1 : 1)])) continue; prev[j] = i; q[n++] = j; } }
      if (prev[s] >= 0) {
        const raw = [a]; for (let i = prev[s]; i !== t; i = prev[i]) raw.push([Wk.c0 + (i % w + 0.5) / Wk.hs, Wk.r0 + (Math.floor(i / w) + 0.5) / Wk.hs]); raw.push(b);
        pts = [a]; let i = 0; while (i < raw.length - 1) { let j = raw.length - 1; while (j > i + 1 && !sight(A, raw[i], raw[j])) j--; pts.push(raw[j]); i = j; }
      }
    }
    let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    return { pts, len };
  }
  function walkPos(P, u) {
    let d = u * P.len;
    for (let i = 1; i < P.pts.length; i++) { const a = P.pts[i - 1], b = P.pts[i], s = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d <= s || i === P.pts.length - 1) { const f = s ? clamp(d / s, 0, 1) : 1; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, b[0] - a[0], b[1] - a[1]]; } d -= s; }
    const l = P.pts[P.pts.length - 1]; return [l[0], l[1], 0, 1];
  }
  // 走的方向（格）→ 人物朝向：0 正面、1 左、2 右、3 背面（畫面上 x＝c−r、y＝(c+r)/2）
  const dirOf = (dc, dr) => { const dx = dc - dr, dy = (dc + dr) / 2; return Math.abs(dx) >= Math.abs(dy) * 0.8 ? (dx > 0 ? 2 : 1) : (dy > 0 ? 0 : 3); };

  // ---------- 這一幕 ----------
  let CUR = null, STG = null, PC = null, PAN = [0, 0], WALK = null, SEEN, raf = 0, PASS = false;
  function cfgOf(S) {
    if (!WANT || failed || !S) return null;
    const town = S.scene === 'town' && !S.townTab, wild = S.scene === 'wild';
    if (!town && !wild) return null;
    const T = SITES(), a = T && T.areaOf ? T.areaOf(S.loc) : S.loc, A = AREA[a];
    if (!A || !A.spots[S.loc]) return null;
    return { A, town, h: town ? 520 : 404 };
  }
  function stage(A) {
    if (STG && STG.a === A.a) return STG;
    const root = document.createElement('div'); root.className = 'isost'; root.setAttribute('data-testid', 'isostage');
    root.innerHTML = '<div class="isomap"><img alt="" draggable="false"></div><canvas width="' + VW + '" height="520"></canvas>';
    STG = { a: A.a, root, map: root.firstChild, im: root.querySelector('img'), cv: root.lastChild, ph: '' };
    STG.g = STG.cv.getContext('2d'); STG.map.style.width = px(A.D.w); STG.map.style.height = px(A.D.h);
    return STG;
  }
  // 拖著看：在場景上按住拖（房子、人身上也可以起拖）。放開後鏡頭留在那裡，主角一走動就回到主角身上
  let drag = null, dragEnd = -1e9;
  document.addEventListener('pointerdown', (e) => {
    const t = e.target, host = CUR && t.closest && t.closest('.lci');
    if (!host || e.button !== 0 || WALK || !(t === host || t.closest('.isost, .bld, .fig, .lc-layer, .walkers'))) return;
    drag = { x: e.clientX, y: e.clientY, p: PAN.slice(), k: STG.root.getBoundingClientRect().width / VW || 1, moved: false };
  });
  window.addEventListener('pointermove', (e) => {
    if (!drag || !CUR) return;
    const dx = (e.clientX - drag.x) / drag.k, dy = (e.clientY - drag.y) / drag.k; if (!drag.moved && Math.hypot(dx, dy) < 5) return;
    drag.moved = true; PAN = [drag.p[0] - dx, drag.p[1] - dy]; STG.root.classList.add('drag'); layout(); draw();
  });
  window.addEventListener('pointerup', () => { if (drag && drag.moved) { dragEnd = performance.now(); STG.root.classList.remove('drag'); } drag = null; });
  function teardown() { if (WALK) endWalkQuiet(); if (raf) { cancelAnimationFrame(raf); raf = 0; } if (STG && STG.root.parentNode) STG.root.remove(); CUR = null; }
  function camOf() {
    const { C, A } = CUR, p = mapXY(A, PC.p[0], PC.p[1]), J = A.D;
    const x = clamp(p[0] - VW / 2, 0, J.w - VW), y = clamp(p[1] - C.h * 0.56, 0, J.h - C.h);
    const cx = clamp(x + PAN[0], 0, J.w - VW), cy = clamp(y + PAN[1], 0, J.h - C.h); PAN = [cx - x, cy - y];
    return [Math.round(cx), Math.round(cy)];
  }
  const box = (e, x, y, w, h) => { e.style.left = px(x); e.style.top = px(y); if (w !== undefined) { e.style.width = px(w); e.style.height = px(h); } };
  // 一棟房子在畫面上佔的框（[c0, c1, r0, r1, 高]）
  function rectOf(A, b, cam) {
    const z = hAt(A, (b[0] + b[1]) / 2, (b[2] + b[3]) / 2), x0 = mapXY(A, b[0], b[3], z)[0], x1 = mapXY(A, b[1], b[2], z)[0], y0 = mapXY(A, b[0], b[2], z + b[4])[1], y1 = mapXY(A, b[1], b[3], z)[1];
    return { x: x0 - cam[0], y: y0 - cam[1], w: x1 - x0, h: y1 - y0 };
  }
  function layout() {
    const { C, A, el, S } = CUR, cam = CUR.cam = camOf(), H = C.h, used = [];
    STG.map.style.transform = 'translate(' + (-cam[0]) + 'px,' + (-cam[1]) + 'px)';
    const scr = (c, r, z) => { const p = mapXY(A, c, r, z); return [p[0] - cam[0], p[1] - cam[1]]; };
    // 名牌在畫面外的：貼到畫面邊上（照樣可以點，主角會走過去）；邊上的名牌彼此錯開
    const edge = (x, y, w) => {
      let ex = clamp(x, 8 + w / 2, VW - 8 - w / 2), ey = clamp(y, 66, H - 12);
      for (let n = 0; n < 12 && used.some((u) => Math.abs(u[0] - ex) < (u[2] + w) / 2 + 4 && Math.abs(u[1] - ey) < 24); n++) ey += ey > H / 2 ? -24 : 24;
      used.push([ex, ey, w]); return [ex, ey];
    };
    used.push([VW - 100, 44, 200]);   // 右上角是離開、扒錢袋那幾顆鈕
    const ARROW = ['→', '↘', '↓', '↙', '←', '↖', '↑', '↗'];
    // 露出來夠多：名牌放在露出來那一塊的上緣；不然貼到畫面邊上，前面加一個方向箭頭
    const seenOf = (r) => Math.min(r.x + r.w, VW) - Math.max(r.x, 0) > Math.min(r.w, 140) * 0.6 && Math.min(r.y + r.h, H) - Math.max(r.y, 40) > Math.min(r.h, 140) * 0.6;
    const items = [];
    const place = (e, r, name) => {
      const w = (name || '').length * 13 + 44, sp = e.querySelector('span'), ix0 = Math.max(r.x, 0), ix1 = Math.min(r.x + r.w, VW), seen = seenOf(r);
      e.classList.toggle('far', !seen);
      if (seen) {
        const lx = clamp((ix0 + ix1) / 2, 8 + w / 2, VW - 8 - w / 2), ly = Math.max(r.y - 22, 44); used.push([lx, ly + 10, w]); box(e, r.x, r.y, r.w, r.h);
        if (sp) { sp.style.left = px(lx - r.x); sp.style.top = px(ly - r.y); sp.removeAttribute('data-dir'); }
      } else {
        const tx = r.x + r.w / 2, ty = r.y + r.h / 2, q = edge(tx, ty, w + 16); box(e, q[0], q[1], 0, 0);
        if (sp) { sp.style.left = ''; sp.style.top = ''; sp.setAttribute('data-dir', ARROW[Math.round(Math.atan2(ty - H / 2, tx - VW / 2) / (Math.PI / 4) + 8) % 8]); }
      }
    };
    CUR.blds = {};
    if (C.town) {
      Object.keys(A.blds).forEach((id) => { const e = el.querySelector('[data-testid="bld-' + id + '"]'); if (!e) return; const b = A.blds[id], r = rectOf(A, b.slice(1), cam); CUR.blds[id] = r; items.push([e, r, D().BUILDINGS[id].name]); });
      const ge = el.querySelector('[data-testid=bld-gate]'); if (ge) { const p = scr(A.gate[0], A.gate[1]); items.push([ge, { x: p[0] - 44, y: p[1] - 70, w: 88, h: 78 }, '出口']); }
    } else Array.from(el.children).filter((e) => e.classList.contains('bld')).forEach((e, i) => { const b = A.huts[i % A.huts.length]; items.push([e, rectOf(A, b, cam), e.textContent]); });
    items.sort((a, b) => seenOf(b[1]) - seenOf(a[1])).forEach((it) => place(it[0], it[1], it[2]));   // 看得到的先排，貼邊的再讓開它們
    // 小地點的名牌（城鎮畫面才搬；鎮外的小地點畫面那一列照原本排在左下）
    const row = C.town && el.querySelector('[data-testid=spots]');
    if (row) row.querySelectorAll('[data-a=spot]').forEach((b) => {
      const id = b.getAttribute('data-v'), s = A.spots[id]; if (!s) return;
      const p = id === S.loc ? scr(PC.p[0], PC.p[1], hAt(A, PC.p[0], PC.p[1]) + FH + 30) : scr(s.tag[0], s.tag[1], hAt(A, s.tag[0], s.tag[1]) + s.tag[2]);
      const w = b.textContent.length * 13 + 24, off = p[0] < 30 || p[0] > VW - 30 || p[1] < 44 || p[1] > H - 30, q = edge(p[0], p[1] + 13, w);   // 按鈕高 26：edge 排的是中心
      box(b, off ? q[0] : p[0], (off ? q[1] : p[1] + 13) - 13);
    });
    // 有名字的人：照設定的位置站；設定裡沒有的排到備用位
    CUR.figs = []; let spare = 0;
    Array.from(el.querySelectorAll('.fig[data-a=street]')).forEach((e) => {
      const id = e.getAttribute('data-v'), np = D().NPCS[id], at = A.npcs[id] || A.seats[spare++ % A.seats.length], p = scr(at[0], at[1]);
      box(e, p[0] - FW / 2, p[1] - FH, FW, FH); e._iso = { c: at[0], r: at[1], dir: 0, k: 0, v: FIGV[np && np.fig] || 'man' }; CUR.figs.push(e);
    });
    // 主角：DOM 的可點框（透明；testid 跟立體場景同一個）
    let L = el.querySelector('.lc-layer');
    if (!L) { L = document.createElement('div'); L.className = 'lc-layer'; L.setAttribute('data-testid', 'local'); L.innerHTML = '<div class="trip-w lc-pc" data-testid="local-pc"></div>'; el.appendChild(L); }
    L.setAttribute('data-area', A.a); L.setAttribute('data-here', S.loc);
    const pp = scr(PC.p[0], PC.p[1]), pe = L.firstChild; pe.style.width = px(FW); pe.style.height = px(FH); pe.style.transform = 'translate(' + px(pp[0] - FW / 2) + ',' + px(pp[1] - FH) + ')';
    CUR.pcr = { x: Math.round(pp[0] - FW / 2), y: Math.round(pp[1] - FH), w: FW, h: FH };
  }

  // ---------- 畫人 ----------
  const TMP = document.createElement('canvas'); TMP.width = FW; TMP.height = FH; const TG = TMP.getContext('2d');
  const SRC = {};
  function sprite(dir, k, lamp, v) {
    const key = dir + ':' + k + ':' + (lamp ? 1 : 0) + ':' + (v || '');
    if (!SRC[key]) { const c = SS.fig(dir, k, lamp, v); SRC[key] = c.getContext('2d').getImageData(0, 0, 16, 24).data; }
    return SRC[key];
  }
  // 一個人：照深度圖擋掉被房子蓋住的像素；ghost＝被擋住的部分留淡色剪影（主角）。回傳看得到幾成
  function drawFig(f, ghost) {
    const { A, cam } = CUR, J = A.D, dep = DEP[A.a], z = hAt(A, f.c, f.r), p = mapXY(A, f.c, f.r, z), sx = Math.round(p[0] - FW / 2), sy = Math.round(p[1] - FH);
    if (sx - cam[0] > VW || sx - cam[0] < -FW || sy - cam[1] > CUR.C.h || sy - cam[1] < -FH) return 1;
    const df = ((f.c + f.r) * 16 + z + 512) * 16 + 100, night = CUR.ph === 'night', t = TINT[CUR.ph], src = sprite(f.dir, f.k, night && !!f.pc, f.v), out = TG.createImageData(FW, FH), o = out.data;
    let all = 0, seen = 0;
    for (let j = 0; j < FH; j++) for (let i = 0; i < FW; i++) {
      const s = ((j >> 1) * 16 + (i >> 1)) * 4; if (src[s + 3] < 128) continue;
      const mx = sx + i, my = sy + j, d = mx >= 0 && my >= 0 && mx < J.w && my < J.h ? dep[my * J.w + mx] : 0, q = (j * FW + i) * 4; all++;
      if (d > df) { if (ghost) { o[q] = 240; o[q + 1] = 226; o[q + 2] = 192; o[q + 3] = 96; } continue; }
      seen++; o[q] = src[s] * t[0]; o[q + 1] = src[s + 1] * t[1]; o[q + 2] = src[s + 2] * t[2]; o[q + 3] = 255;
    }
    const fx = Math.round(p[0]), fy = Math.round(p[1]), g = STG.g;
    if (fx >= 0 && fy >= 0 && fx < J.w && fy < J.h && dep[fy * J.w + fx] <= df) { g.fillStyle = 'rgba(20,18,16,.32)'; g.beginPath(); g.ellipse(fx - cam[0], fy - cam[1], 10, 4, 0, 0, 6.3); g.fill(); }   // 腳下的影子（腳被擋住就不畫）
    TG.putImageData(out, 0, 0); g.drawImage(TMP, sx - cam[0], sy - cam[1] - (f.k === 1 ? 1 : 0));
    return all ? seen / all : 1;
  }
  function draw() {
    if (!CUR || !DEP[CUR.A.a]) return;
    const g = STG.g; g.clearRect(0, 0, VW, 520);
    const L = CUR.figs.map((e) => e._iso);
    Array.from(CUR.el.getElementsByClassName('walker')).forEach((e) => { if (e._iso) L.push(e._iso); });
    L.push(PC.f);
    L.sort((a, b) => (a.c + a.r) - (b.c + b.r)).forEach((f) => { const v = drawFig(f, !!f.pc); if (f.pc) CUR.vis = v; });
  }
  function loop(now) { raf = 0; if (!CUR) return; if (WALK) stepWalk(now); if (!CUR) return; draw(); if (FX) raf = requestAnimationFrame(loop); }
  function kick() { if (!raf && CUR) raf = requestAnimationFrame(loop); }

  // ---------- 主角走路 ----------
  const mode = () => (TRIP() ? TRIP().mode() : 'full');
  function startWalk(P, L, then) {
    if (WALK) endWalkQuiet();
    PAN = [0, 0];
    WALK = { P, L, prog: 0, last: performance.now(), then };
    const v = document.createElement('div'); v.className = 'trip-veil'; v.setAttribute('data-testid', 'local-veil'); v.title = '點一下跳過';
    v.addEventListener('pointerup', endWalk); document.body.appendChild(v); WALK.veil = v;
    stepWalk(performance.now()); kick();
  }
  function stepWalk(now) {
    const Wk = WALK; if (!Wk || !CUR) return;
    Wk.prog += clamp((now - Wk.last) / 1000, 0, 0.1); Wk.last = Math.max(Wk.last, now);
    if (Wk.prog >= Wk.L) { endWalk(); return; }
    const u = clamp(Wk.prog / Wk.L, 0, 1), q = walkPos(Wk.P, u);
    PC.p = [q[0], q[1]]; Object.assign(PC.f, { c: q[0], r: q[1], dir: dirOf(q[2], q[3]), k: [1, 0, 2, 0][Math.floor(Wk.prog * 8) % 4] });
    CUR.el.classList.add('lc-walk'); layout();
    const e = CUR.el.querySelector('.lc-pc'); if (e) { e.setAttribute('data-testid', 'walker-pc'); e.setAttribute('data-t', (Math.round(u * 1000) / 1000).toString()); }
  }
  function settle(Wk) { const l = Wk.P.pts[Wk.P.pts.length - 1]; PC.p = [l[0], l[1]]; Object.assign(PC.f, { c: l[0], r: l[1], dir: 0, k: 0 }); if (Wk.veil) Wk.veil.remove(); if (CUR) CUR.el.classList.remove('lc-walk'); }
  function endWalk() {
    const Wk = WALK; if (!Wk) return;
    WALK = null; settle(Wk);
    if (Wk.then) { Wk.then(); return; }
    const k = K(); if (k) k.emit();
  }
  function endWalkQuiet() { const Wk = WALK; WALK = null; if (Wk) settle(Wk); }
  // 點了場景上的東西：主角先走到 to，再做 then。不演的時候直接站過去
  function approach(to, then) {
    const A = CUR.A, P = pathOf(A, PC.p, to), M = mode();
    if (!FX || M === 'off' || P.len < 0.4) { PC.p = snap(A, to); Object.assign(PC.f, { c: PC.p[0], r: PC.p[1] }); then(); return; }
    startWalk(P, clamp(P.len / SPEED, 0.3, 2.2) * (M === 'fast' ? 0.5 : 1), then);
  }
  window.addEventListener('keydown', (e) => {
    if (!WALK) return;
    if (e.key === ' ' || e.key === 'Escape' || e.key === 'Spacebar') endWalk();
    e.preventDefault(); e.stopImmediatePropagation();
  }, true);
  document.addEventListener('click', (ev) => {
    if (PASS || !CUR || !ev.target.closest) return;
    if (performance.now() - dragEnd < 80 && ev.target.closest('.lci')) { ev.preventDefault(); ev.stopImmediatePropagation(); return; }   // 剛拖完放開的那一下不算點
    const e = ev.target.closest('.lci .bld, .lci .fig[data-a=street]'); if (!e || WALK) return;
    const A = CUR.A, tid = e.getAttribute('data-testid'), bid = e.getAttribute('data-v');
    let to = null;
    if (e.classList.contains('fig')) { const f = e._iso; to = f && [f.c + 0.8, f.r + 0.5]; }
    else if (e.classList.contains('gate')) to = A.gate;
    else if (CUR.C.town && A.blds[bid]) to = A.D.doors[A.blds[bid][0]];
    if (!to || !tid) return;
    ev.preventDefault(); ev.stopImmediatePropagation();
    approach(to, () => { const t = document.querySelector('[data-testid="' + tid + '"]'); PASS = true; try { if (t) t.click(); } finally { PASS = false; } });
  }, true);

  // ---------- 接上 js/ui.js ----------
  const ORIG = { after: LOC.after, walker: LOC.walker, on: LOC.on, walking: LOC.walking };
  function after(root, S) {
    const C = cfgOf(S), H = K() && K().HOOKS, Tr = H && H.lastTrip;
    if (SEEN === undefined) SEEN = Tr ? Tr.n : 0;
    const fresh = Tr && Tr.n !== SEEN; if (fresh) SEEN = Tr.n;
    if (!C) { teardown(); return ORIG.after(root, S); }
    const A = C.A, ph = phaseOf(S), el = root.querySelector(C.town ? '.plan' : '.wildscene');
    const have = img(A, ph).ok ? ph : STG && STG.ph && img(A, STG.ph).ok ? STG.ph : img(A, 'day').ok ? 'day' : '';
    if (!el || !have || !depth(A)) { teardown(); return ORIG.after(root, S); }   // 還在載：先照原本的畫面
    ORIG.after(root, { scene: '-' });   // 立體場景、PixiJS 那套先拿下
    if (fresh && WALK) endWalkQuiet();
    const st = stage(A); if (st.ph !== have) { st.im.src = img(A, have).im.src; st.ph = have; }
    st.cv.height = C.h; el.insertBefore(st.root, el.firstChild);
    el.classList.add('lci'); if (C.town) el.classList.add('lc'); el.setAttribute('data-local', A.a); el.setAttribute('data-mood', have);
    const stand = A.spots[S.loc].stand, moved = !PC || PC.a !== A.a || PC.loc !== S.loc;
    const from = PC && PC.a === A.a ? PC.p : null;
    if (moved) { PC = { a: A.a, loc: S.loc, p: stand.slice(), f: { pc: true, c: stand[0], r: stand[1], dir: 0, k: 0 } }; PAN = [0, 0]; }
    CUR = { C, A, el, S, ph: have };
    layout();
    const M = mode();
    if (fresh && moved && from && FX && M !== 'off' && Tr.to === S.loc && Tr.from !== Tr.to && A.spots[Tr.from] && SITES().areaWalk(Tr.from, Tr.edges)) {
      const P = pathOf(A, from, stand), L = TRIP() && TRIP()._t ? TRIP()._t.lengthOf(Tr.hours) : clamp(0.9 * Tr.hours + 0.6, 1.2, 5);
      PC.p = from.slice(); startWalk(P, L);
    }
    draw(); if (FX) kick();
  }
  // js/ui.js walkerStyle：街上的路人照這裡的路線走（同一套來回走的算法），畫在畫布上；DOM 只留透明的可點框
  function walker(plan, p, el) {
    if (!CUR || !CUR.C.town) return ORIG.walker(plan, p, el);
    const A = CUR.A, r = A.walks[+el.getAttribute('data-r') % A.walks.length], sp = +el.getAttribute('data-sp') / 32, ph = +el.getAttribute('data-ph'), ms = performance.now();
    let L = 0; for (let i = 1; i < r.length; i++) L += Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]);
    let s = ((ph * L * 2 + sp * ms / 1000) % (2 * L) + 2 * L) % (2 * L); const back = s > L; if (back) s = 2 * L - s;
    const q = walkPos({ pts: r, len: L }, s / L), cl = el.querySelector && el.querySelector('.px'), m = cl && /ic-(fig_\w+)/.exec(cl.className);
    el._iso = { c: q[0], r: q[1], dir: dirOf(back ? -q[2] : q[2], back ? -q[3] : q[3]), k: [1, 0, 2, 0][Math.floor(ms / 130) % 4], v: FIGV[m && m[1]] || 'man' };
    const xy = mapXY(A, q[0], q[1]), cam = CUR.cam || [0, 0];
    return 'translate(' + Math.round(xy[0] - cam[0] - 16) + 'px,' + Math.round(xy[1] - cam[1] - FH) + 'px)';
  }
  LOC.after = after;
  LOC.walker = walker;
  LOC.on = (S) => !!cfgOf(S) || ORIG.on(S);
  LOC.walking = () => !!WALK || ORIG.walking();

  const on = () => WANT && !failed;
  // 現在要不要只留做好的地點：這一套開著、而且人就在做好的區裡
  const only = () => { const G = window.SHL, S = G && G.state; return on() && !!S && !!ALLOW[S.loc]; };
  window.SHL_ISO = {
    on, only, has: (id) => !!ALLOW[id], hides: (id) => only() && !ALLOW[id], walking: () => !!WALK,
    // 測試用：目前的場景（null＝沒有）
    state() {
      if (!CUR) return null;
      const r = (q) => q && { x: Math.round(q.x), y: Math.round(q.y), w: Math.round(q.w), h: Math.round(q.h) };
      return { area: CUR.A.a, here: CUR.S.loc, view: CUR.C.town ? 'town' : 'wild', phase: CUR.ph, cam: CUR.cam, pc: r(CUR.pcr), at: PC.p.slice(), vis: CUR.vis, blds: Object.keys(CUR.blds).map((id) => Object.assign({ id }, r(CUR.blds[id]))), walk: WALK ? { u: clamp(WALK.prog / WALK.L, 0, 1), L: WALK.L } : null };
    },
    _t: {
      AREA, pathOf, free, hAt, mapXY,
      // 主角挪到 (c, r)（截圖與遮擋測試用；不動規則）
      place(c, r) { if (!CUR) return null; PC.p = [c, r]; Object.assign(PC.f, { c, r }); PAN = [0, 0]; layout(); draw(); return CUR.vis; },
    },
  };
})();
