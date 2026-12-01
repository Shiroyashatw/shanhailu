/* 《山海錄》DEV-ART2-h 水墨輿圖的亂世調子：須在 js/ui_world_ink2.js 之後載入。
 * 一、亂世的痕跡的畫法（js/ink_land.js 照險惡度撒，這裡只畫）：荒田、柵與望樓、告示、義塚、荒墳與亂葬崗、成排的新墳、廢村、焦林、枯林、絞架與示眾木樁、窩棚、匪寨、
 *     倒在路邊的車、古戰場的殘旗折戟、巨獸骨架、乾河床、龜裂、焦土、屍坑（只畫坑與烏鴉）、鴉群、怪石、地裂、邪祠與亂石祭壇、古塚群、石像生殘件、盜洞、廢窯、
 *     打破單調的溝、石灘、孤丘；沒開放的大區的冰裂、斷牆、火光、破船、異獸足跡、怪色的水、廢廟；紅霧帶。不畫肢體：用殘、破、荒、焦、空。
 * 二、田、草、樹叢的變體（形狀、大小、疏密、傾向各幾種，m.v 決定，相鄰的格錯開）；窯煙改灰黑。
 * 三、跟著世界的現況變（只讀、只影響畫面；window.SHL_INKSTATE）：匪勢（S.world.region.B）高時岔口一帶多出匪寨、低時撤掉；紅霧潮（天象 redmist 的 omen／strike／after）
 *     裂口往東的霧帶加重；獸潮（S.world.tide）獸徑往東的獸跡；時疫（SHL_EVT 的 plague）、糧荒、鬧屍、走水、難民湧入（S.dyn.ev）那個鎮的閉門、黑煙、焚屍的煙、逃荒的人影、新墳；
 *     剛剿掉、還沒收的流寇營（S.dyn.sites 的 camp／cleared）燒掉的柵；季節（冬天雪與枯、春天泥濘）。狀態變了才重畫（js/ui_world_ink.js 的調色鍵），沒變就用快取。
 * X、Y 是螢幕座標，z 是倍率；m.s 是水墨格。全部程式畫、固定種子。 */
'use strict';

(function () {
  const I = window.SHL_WMAP_INK, K = I && I._k;
  if (!K) return;
  const { DRAW, brush, dab, puff, poly, line, quad, rnd, C, INKC, GREEN, OCHRE, WATER, VERM, PAPERC, BONEC, BROWN, WS } = K;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const CHAR = C(26, 20, 16), STONE = C(120, 116, 108), COLD = C(110, 124, 138), FIRE = C(200, 86, 40), ODD = C(70, 128, 136), PURP = C(112, 82, 124), SAND = C(170, 128, 70), SNOWC = C(252, 252, 250);
  const jit = (R, a) => (R() - 0.5) * a;
  const season = () => (WS.now ? WS.now.season : -1);

  // ---- 小零件 ----
  function mound(g, x, y, w, tone, fresh) { const pts = quad(x - w / 2, y, x + w * 0.04, y - w * 0.58, x + w / 2, y, 7); g.fillStyle = (fresh ? C(176, 150, 112) : OCHRE)(fresh ? 0.42 : 0.2 * tone); poly(g, pts, true); g.fill(); brush(g, pts, Math.max(0.6, w * 0.08), 'both', INKC(0.72 * tone)); }
  function crowAt(g, x, y, s, a) { line(g, [[x - s, y - s * 0.3], [x - s * 0.3, y], [x, y - s * 0.2], [x + s * 0.3, y], [x + s, y - s * 0.35]], Math.max(0.6, s * 0.2), INKC(a || 0.8)); }
  function stake(g, x, y, h, w, col) { line(g, [[x, y], [x, y - h]], w, col); }
  function smokeCol(g, X, Y, S, seed, a) { const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push([X + Math.sin(t * 5 + seed) * S * 0.12 + t * S * 0.4, Y - t * S * 1.6]); } brush(g, pts, Math.max(1.4, S * 0.16), 'head', 'rgba(44,38,34,' + (0.34 * a).toFixed(3) + ')'); brush(g, pts, Math.max(0.6, S * 0.04), 'head', 'rgba(22,18,16,' + (0.45 * a).toFixed(3) + ')'); }
  function figure(g, x, y, s, a, R) { dab(g, x, y - s * 0.95, s * 0.16, s * 0.16, 0, INKC(a)); brush(g, [[x, y - s * 0.8], [x + jit(R, s * 0.1), y - s * 0.4], [x + s * 0.05, y]], Math.max(0.7, s * 0.16), 'head', INKC(a)); dab(g, x + s * 0.22, y - s * 0.62, s * 0.2, s * 0.15, 0.3, BROWN(a * 0.8)); }

  // ======================= 一、亂世的痕跡 =======================
  DRAW.fallow = function (g, X, Y, m, z) {   // 荒田：田埂斷了一半、格裡長草
    const P = m.s * z; if (P < 8) return; const R = rnd(m.seed), a = m.a || 0, ca = Math.cos(a), sa = Math.sin(a);
    const at = (u, v) => [X + (u * ca - v * sa * 0.55) * P / 2, Y + (u * sa + v * ca * 0.55) * P / 2];
    g.fillStyle = OCHRE(0.08); poly(g, [at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)], true); g.fill();
    const w = clamp(z * 0.04, 0.6, 1.5);
    [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1], [-1 / 3, -1, -1 / 3, 1], [-1, 0, 1, 0.1]].forEach((s) => { if (R() < 0.38) return; const k0 = R() * 0.45, k1 = k0 + 0.18 + R() * 0.3; line(g, [at(s[0] + (s[2] - s[0]) * k0, s[1] + (s[3] - s[1]) * k0), at(s[0] + (s[2] - s[0]) * k1, s[1] + (s[3] - s[1]) * k1)], w, INKC(0.34 * m.tone)); });
    if (P > 16) for (let i = 0; i < 4; i++) { const q = at(jit(R, 1.6), jit(R, 1.6)); DRAW.grass(g, q[0], q[1], { s: 0.3, v: 1, seed: m.seed + i, tone: 0.7 }, z); }
    if (season() === 3) puff(g, X, Y, P * 0.5, P * 0.2, SNOWC(0.55), SNOWC(0));
  };
  DRAW.palisade = function (g, X, Y, m, z) {   // 村外的柵與望樓
    const S = m.s * z; if (S < 10) return; const R = rnd(m.seed), n = Math.round(clamp(S / 3.5, 6, 22)), w = Math.max(0.7, S * 0.02);
    const rail = [];
    for (let i = 0; i < n; i++) { const t = i / (n - 1), an = Math.PI * (1.08 + t * 0.84), x = X + Math.cos(an) * S * 0.5, y = Y + Math.sin(an) * S * 0.16 + S * 0.06; rail.push([x, y - S * 0.06]); if (R() < 0.1) continue; stake(g, x, y, S * (0.09 + R() * 0.04), w, BROWN(0.8 * m.tone)); }
    line(g, rail, Math.max(0.5, w * 0.7), BROWN(0.6 * m.tone));
    const tx = X + S * 0.5, ty = Y + S * 0.06, th = S * 0.44, tw = S * 0.1;
    line(g, [[tx - tw, ty], [tx - tw * 0.6, ty - th]], w * 1.2, BROWN(0.85)); line(g, [[tx + tw, ty], [tx + tw * 0.6, ty - th]], w * 1.2, BROWN(0.85));
    line(g, [[tx - tw, ty - th * 0.3], [tx + tw * 0.7, ty - th * 0.68]], w * 0.8, BROWN(0.6)); line(g, [[tx + tw, ty - th * 0.3], [tx - tw * 0.7, ty - th * 0.68]], w * 0.8, BROWN(0.6));
    line(g, [[tx - tw * 1.1, ty - th], [tx + tw * 1.1, ty - th]], w * 1.8, INKC(0.8));
    brush(g, [[tx - tw * 1.4, ty - th - S * 0.02], [tx, ty - th - S * 0.14], [tx + tw * 1.4, ty - th - S * 0.02]], Math.max(1, S * 0.035), 'both', INKC(0.88));
  };
  DRAW.notice = function (g, X, Y, m, z) {   // 路邊的告示（兩根柱、一塊板、一點朱印）
    const S = m.s * z * 0.8; if (S < 8) return; const R = rnd(m.seed), w = Math.max(0.7, S * 0.04);
    line(g, [[X - S * 0.24, Y], [X - S * 0.24, Y - S * 0.62]], w, BROWN(0.85)); line(g, [[X + S * 0.24, Y], [X + S * 0.24, Y - S * 0.62]], w, BROWN(0.85));
    g.fillStyle = PAPERC(0.96); poly(g, [[X - S * 0.33, Y - S * 0.64], [X + S * 0.33, Y - S * 0.64], [X + S * 0.33, Y - S * 0.36], [X + S * 0.18, Y - S * 0.32], [X - S * 0.33, Y - S * 0.34]], true); g.fill();
    g.strokeStyle = INKC(0.8); g.lineWidth = w * 0.8; g.stroke();
    for (let k = 0; k < 3; k++) line(g, [[X - S * 0.25, Y - S * (0.58 - k * 0.07)], [X + S * (0.1 + jit(R, 0.1)), Y - S * (0.58 - k * 0.07)]], 0.6, INKC(0.45));
    dab(g, X + S * 0.2, Y - S * 0.44, S * 0.045, S * 0.045, 0, VERM(0.85));
  };
  DRAW.yizhong = function (g, X, Y, m, z) {   // 義塚：幾座小墳、一塊木牌
    const S = m.s * z; if (S < 6) return; const R = rnd(m.seed);
    for (let i = 0; i < 3; i++) mound(g, X + (i - 1) * S * 0.24 + jit(R, S * 0.05), Y - (i % 2) * S * 0.04, S * 0.2, m.tone);
    line(g, [[X + S * 0.42, Y], [X + S * 0.42, Y - S * 0.4]], Math.max(0.7, S * 0.03), BROWN(0.8)); g.fillStyle = PAPERC(0.95); g.fillRect(X + S * 0.36, Y - S * 0.4, S * 0.12, S * 0.2); g.strokeStyle = INKC(0.7); g.lineWidth = 0.7; g.strokeRect(X + S * 0.36, Y - S * 0.4, S * 0.12, S * 0.2);
  };
  DRAW.graves = function (g, X, Y, m, z) {   // 荒墳、亂葬崗：一片高高低低的墳包，插著歪掉的木牌
    const S = m.s * z; if (S < 4) return; const R = rnd(m.seed), n = S < 12 ? 4 : 7 + Math.floor(R() * 6), L = [];
    for (let i = 0; i < n; i++) L.push([X + jit(R, S * 1.2), Y + jit(R, S * 0.45), S * (0.17 + R() * 0.14), R()]);
    L.sort((a, b) => a[1] - b[1]).forEach((q) => { mound(g, q[0], q[1], q[2], m.tone); if (S > 14 && q[3] < 0.5) line(g, [[q[0] + q[2] * 0.1, q[1] - q[2] * 0.3], [q[0] + q[2] * (0.1 + (q[3] - 0.25)), q[1] - q[2] * 1.05]], Math.max(0.6, q[2] * 0.08), INKC(0.7)); });
    if (S > 18) for (let i = 0; i < 3; i++) DRAW.grass(g, X + jit(R, S), Y + jit(R, S * 0.3), { s: 0.3, v: 2, seed: m.seed + i, tone: 0.7 }, z);
  };
  DRAW.newgraves = function (g, X, Y, m, z) {   // 成排的新墳：土是新翻的，插著白紙幡
    const S = m.s * z; if (S < 7) return; const R = rnd(m.seed), n = 5 + Math.floor(R() * 4), a = jit(R, 0.3);
    for (let i = 0; i < n; i++) { const t = (i / (n - 1) - 0.5) * S * 1.5, x = X + Math.cos(a) * t, y = Y + Math.sin(a) * t, w = S * 0.22; mound(g, x, y, w, 1, true); if (S > 12) { line(g, [[x + w * 0.35, y - w * 0.2], [x + w * 0.35, y - w * 1.1]], 0.7, BROWN(0.8)); g.fillStyle = 'rgba(250,248,240,.95)'; g.fillRect(x + w * 0.35, y - w * 1.1, w * 0.18, w * 0.45); g.strokeStyle = INKC(0.5); g.lineWidth = 0.5; g.strokeRect(x + w * 0.35, y - w * 1.1, w * 0.18, w * 0.45); } }
  };
  DRAW.ruin = function (g, X, Y, m, z) {   // 廢村：幾堵斷牆、黑洞洞的門、塌下來的樑、碎瓦
    const S = m.s * z; if (S < 7) return; const R = rnd(m.seed), n = 2 + Math.floor(R() * 2);
    for (let i = 0; i < n; i++) {
      const x = X + (i - (n - 1) / 2) * S * 0.46 + jit(R, S * 0.08), y = Y - (i % 2) * S * 0.12, w = S * (0.34 + R() * 0.12), h = S * (0.22 + R() * 0.18), top = [];
      for (let k = 0; k <= 5; k++) top.push([x - w / 2 + w * k / 5, y - h * (k === 0 || k === 5 ? 0.5 + R() * 0.4 : 0.25 + R() * 0.75)]);
      const p = [[x - w / 2, y]].concat(top, [[x + w / 2, y]]);
      g.fillStyle = PAPERC(0.92); poly(g, p, true); g.fill(); g.fillStyle = OCHRE(0.12); g.fill();
      brush(g, top, Math.max(0.7, S * 0.03), 'both', INKC(0.78 * m.tone)); line(g, [[x - w / 2, y], top[0]], Math.max(0.6, S * 0.02), INKC(0.6)); line(g, [[x + w / 2, y], top[5]], Math.max(0.6, S * 0.02), INKC(0.6));
      if (R() < 0.6 && h > 4) { g.fillStyle = CHAR(0.85); g.fillRect(x - w * 0.08, y - h * 0.45, w * 0.16, h * 0.45); }
      if (R() < 0.5) brush(g, [[x - w * 0.6, y - h * 0.1], [x + w * 0.15, y - h * 0.95]], Math.max(1, S * 0.04), 'head', INKC(0.8));
    }
    for (let k = 0; k < 7; k++) dab(g, X + jit(R, S * 1.1), Y + R() * S * 0.08, S * 0.025 + 0.5, S * 0.016 + 0.4, 0, INKC(0.5));
    if (season() === 3) puff(g, X, Y - S * 0.1, S * 0.6, S * 0.12, SNOWC(0.5), SNOWC(0));
  };
  DRAW.burnt = function (g, X, Y, m, z) {   // 焦林：一片黑地，焦黑的斷樹幹
    const S = m.s * z; if (S < 5) return; const R = rnd(m.seed), n = 4 + Math.floor(R() * 4);
    puff(g, X, Y, S * 0.8, S * 0.22, CHAR(0.3), CHAR(0));
    for (let i = 0; i < n; i++) { const x = X + jit(R, S * 1.2), y = Y + jit(R, S * 0.25), h = S * (0.3 + R() * 0.4), lean = jit(R, S * 0.1); brush(g, [[x, y], [x + lean * 0.5, y - h * 0.5], [x + lean, y - h]], Math.max(0.8, S * 0.05), 'head', CHAR(0.9)); if (R() < 0.6) brush(g, [[x + lean * 0.5, y - h * 0.55], [x + lean * 0.5 + (R() < 0.5 ? -1 : 1) * S * 0.12, y - h * 0.75]], Math.max(0.6, S * 0.03), 'head', CHAR(0.8)); }
    if (S > 18) for (let k = 0; k < 5; k++) dab(g, X + jit(R, S), Y + jit(R, S * 0.15), 0.9, 0.6, 0, (k % 3 ? INKC : VERM)(0.5));
  };
  DRAW.deadwood = function (g, X, Y, m, z) { const S = m.s * z; if (S < 5) return; const R = rnd(m.seed), n = 3 + Math.floor(R() * 3); for (let i = 0; i < n; i++) DRAW.snag(g, X + jit(R, S * 1.1), Y + jit(R, S * 0.25), { s: m.s * (0.45 + R() * 0.3), seed: m.seed + i * 7, tone: 0.8 * m.tone }, z); };
  DRAW.gallows = function (g, X, Y, m, z) {   // 絞架坡：一副空架子、垂下一截繩；旁邊幾根示眾的木樁，樁上停著烏鴉（不畫人）
    const S = m.s * z; if (S < 8) return; const R = rnd(m.seed), w = Math.max(0.9, S * 0.04);
    line(g, [[X - S * 0.25, Y], [X - S * 0.25, Y - S * 0.75]], w, CHAR(0.9)); line(g, [[X + S * 0.2, Y], [X + S * 0.2, Y - S * 0.75]], w, CHAR(0.9));
    line(g, [[X - S * 0.34, Y - S * 0.74], [X + S * 0.3, Y - S * 0.76]], w * 1.1, CHAR(0.9)); line(g, [[X - S * 0.25, Y - S * 0.55], [X - S * 0.08, Y - S * 0.74]], w * 0.6, CHAR(0.7));
    line(g, [[X, Y - S * 0.75], [X + 0.5, Y - S * 0.56]], 0.7, BROWN(0.8)); g.strokeStyle = BROWN(0.8); g.lineWidth = 0.7; g.beginPath(); g.ellipse(X + 0.5, Y - S * 0.52, S * 0.035, S * 0.05, 0, 0, Math.PI * 2); g.stroke();
    for (let i = 0; i < 3; i++) { const x = X + S * (0.45 + i * 0.16), h = S * (0.4 + R() * 0.2); stake(g, x, Y + i * S * 0.02, h, w * 0.8, BROWN(0.85)); if (i === 1) crowAt(g, x, Y - h - S * 0.04, S * 0.08, 0.85); }
  };
  DRAW.shack = function (g, X, Y, m, z) {   // 流民的窩棚：幾頂破布搭的斜棚、一縷煙
    const S = m.s * z; if (S < 7) return; const R = rnd(m.seed), n = 3 + Math.floor(R() * 3);
    for (let i = 0; i < n; i++) { const x = X + (i - (n - 1) / 2) * S * 0.3 + jit(R, S * 0.06), y = Y + jit(R, S * 0.08), w = S * (0.18 + R() * 0.08), h = w * (0.7 + R() * 0.3), p = [[x - w, y], [x - w * 0.1, y - h], [x + w * 0.2, y - h * 0.9], [x + w, y]]; g.fillStyle = (R() < 0.5 ? BROWN : C(140, 128, 104))(0.35); poly(g, p, true); g.fill(); brush(g, p, Math.max(0.6, S * 0.025), 'both', INKC(0.75)); line(g, [[x - w * 0.1, y - h], [x - w * 0.2, y - h * 1.25]], 0.7, BROWN(0.8)); }
    smokeCol(g, X + S * 0.2, Y - S * 0.1, S * 0.5, m.seed % 7, 0.6);
  };
  DRAW.banditcamp = function (g, X, Y, m, z) {   // 匪寨：一圈削尖的柵、兩頂帳、黑底朱邊的旗、一柱煙
    const S = m.s * z; if (S < 9) return; const R = rnd(m.seed), n = Math.round(clamp(S / 2.6, 10, 28)), w = Math.max(0.7, S * 0.022);
    for (let i = 0; i < n; i++) { const an = i / n * Math.PI * 2; if (Math.abs(an - Math.PI / 2) < 0.35) continue; const x = X + Math.cos(an) * S * 0.55, y = Y + Math.sin(an) * S * 0.2; brush(g, [[x, y], [x + jit(R, 0.6), y - S * (0.12 + R() * 0.05)]], w * 1.4, 'head', BROWN(0.88 * m.tone)); }
    for (let i = 0; i < 2; i++) { const x = X + (i ? 0.18 : -0.2) * S, y = Y - S * 0.02, p = [[x - S * 0.14, y], [x, y - S * 0.2], [x + S * 0.14, y]]; g.fillStyle = C(150, 136, 110)(0.5); poly(g, p, true); g.fill(); brush(g, p, w, 'both', INKC(0.8)); }
    line(g, [[X + S * 0.02, Y - S * 0.05], [X + S * 0.05, Y - S * 0.8]], w * 1.2, CHAR(0.9));
    g.fillStyle = CHAR(0.88); poly(g, [[X + S * 0.05, Y - S * 0.79], [X + S * 0.38, Y - S * 0.72], [X + S * 0.26, Y - S * 0.66], [X + S * 0.36, Y - S * 0.58], [X + S * 0.05, Y - S * 0.6]], true); g.fill();
    line(g, [[X + S * 0.05, Y - S * 0.6], [X + S * 0.36, Y - S * 0.58]], Math.max(0.8, S * 0.025), VERM(0.85));
    smokeCol(g, X - S * 0.32, Y - S * 0.05, S * 0.55, m.seed % 9, 0.85);
  };
  DRAW.campruin = function (g, X, Y, m, z) {   // 剿過的寨子：燒黑、倒了一半的柵
    const S = m.s * z; if (S < 9) return; const R = rnd(m.seed), n = Math.round(clamp(S / 2.6, 10, 28));
    puff(g, X, Y, S * 0.7, S * 0.25, CHAR(0.32), CHAR(0));
    for (let i = 0; i < n; i++) { if (R() < 0.35) continue; const an = i / n * Math.PI * 2, x = X + Math.cos(an) * S * 0.55, y = Y + Math.sin(an) * S * 0.2, fall = R() < 0.4; brush(g, fall ? [[x, y], [x + S * 0.12, y - S * 0.03]] : [[x, y], [x + jit(R, 1), y - S * (0.05 + R() * 0.06)]], Math.max(0.8, S * 0.03), 'head', CHAR(0.85)); }
    line(g, [[X + S * 0.05, Y], [X + S * 0.3, Y - S * 0.4]], Math.max(0.8, S * 0.025), CHAR(0.8));
  };
  DRAW.cart = function (g, X, Y, m, z) {   // 翻倒在路邊的車：一個輪子朝天、車廂歪著、散了一地
    const S = m.s * z; if (S < 7) return; const R = rnd(m.seed), w = Math.max(0.7, S * 0.03);
    const box = [[X - S * 0.35, Y - S * 0.05], [X + S * 0.1, Y - S * 0.32], [X + S * 0.3, Y - S * 0.1], [X - S * 0.15, Y + S * 0.08]];
    g.fillStyle = BROWN(0.3); poly(g, box, true); g.fill(); brush(g, box.concat([box[0]]), w, 'both', INKC(0.8));
    const wx = X + S * 0.3, wy = Y - S * 0.28, r = S * 0.17; g.strokeStyle = INKC(0.85); g.lineWidth = w; g.beginPath(); g.arc(wx, wy, r, 0, Math.PI * 2); g.stroke();
    for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 + 0.3; line(g, [[wx, wy], [wx + Math.cos(a) * r, wy + Math.sin(a) * r]], 0.6, INKC(0.6)); }
    line(g, [[X - S * 0.35, Y - S * 0.02], [X - S * 0.7, Y + S * 0.06]], w, BROWN(0.8));
    for (let k = 0; k < 4; k++) dab(g, X - S * 0.4 + jit(R, S * 0.6), Y + S * 0.08 + R() * S * 0.06, S * 0.06, S * 0.04, 0, C(150, 128, 96)(0.7));
  };
  DRAW.battle = function (g, X, Y, m, z) {   // 古戰場：插在地上歪斜的斷槍、折戟、一面破旗、半埋的盾
    const S = m.s * z; if (S < 7) return; const R = rnd(m.seed), w = Math.max(0.6, S * 0.022), n = 4 + Math.floor(R() * 4);
    for (let i = 0; i < n; i++) { const x = X + jit(R, S * 1.2), y = Y + jit(R, S * 0.3), a = jit(R, 1.2), L = S * (0.3 + R() * 0.35); line(g, [[x, y], [x + Math.sin(a) * L, y - Math.cos(a) * L]], w, INKC(0.75)); if (R() < 0.4) line(g, [[x + Math.sin(a) * L, y - Math.cos(a) * L], [x + Math.sin(a) * L + S * 0.05, y - Math.cos(a) * L - S * 0.06]], w * 1.4, INKC(0.85)); }
    const bx = X + jit(R, S * 0.4); line(g, [[bx, Y], [bx + S * 0.1, Y - S * 0.75]], w * 1.2, INKC(0.85));
    g.fillStyle = VERM(0.62); poly(g, [[bx + S * 0.1, Y - S * 0.74], [bx + S * 0.42, Y - S * 0.66], [bx + S * 0.3, Y - S * 0.6], [bx + S * 0.38, Y - S * 0.52], [bx + S * 0.2, Y - S * 0.55], [bx + S * 0.08, Y - S * 0.5]], true); g.fill();
    for (let i = 0; i < 2; i++) { const x = X + jit(R, S), y = Y + S * 0.08; g.fillStyle = BROWN(0.5); g.beginPath(); g.ellipse(x, y, S * 0.08, S * 0.04, 0, Math.PI, 0); g.fill(); }
  };
  DRAW.bigbones = function (g, X, Y, m, z) {   // 巨獸的骨架：一條長脊、一排肋、一顆大頭骨
    const S = m.s * z * 1.3; if (S < 8) return; const R = rnd(m.seed), w = Math.max(0.8, S * 0.035), sp = quad(X - S * 0.6, Y - S * 0.05, X, Y - S * 0.25, X + S * 0.5, Y - S * 0.08, 10);
    brush(g, sp, w * 1.6, 'both', INKC(0.8));
    for (let k = 1; k < 9; k++) { const q = sp[k]; g.strokeStyle = INKC(0.7); g.lineWidth = w; g.beginPath(); g.moveTo(q[0], q[1]); g.quadraticCurveTo(q[0] + S * 0.06, q[1] + S * 0.12, q[0] + S * 0.02, q[1] + S * 0.22); g.stroke(); g.strokeStyle = BONEC(0.9); g.lineWidth = w * 0.4; g.stroke(); }
    const hx = X + S * 0.62, hy = Y - S * 0.04; g.fillStyle = BONEC(0.95); g.beginPath(); g.ellipse(hx, hy, S * 0.13, S * 0.08, 0.2, 0, Math.PI * 2); g.fill(); g.strokeStyle = INKC(0.8); g.lineWidth = w * 0.8; g.stroke();
    dab(g, hx + S * 0.03, hy - S * 0.01, S * 0.025, S * 0.02, 0, INKC(0.9)); line(g, [[hx - S * 0.1, hy - S * 0.05], [hx - S * 0.2, hy - S * 0.18]], w, INKC(0.75));
    void R;
  };
  DRAW.dryriver = function (g, X, Y, m, z) {   // 乾掉的河床：兩道斷續的岸、床底龜裂與卵石
    const L = m.s * z * (m.long ? 1 : 3); if (L < 30) return; const R = rnd(m.seed), a = m.a, P = [];
    for (let i = 0; i <= 20; i++) { const t = i / 20 - 0.5, b = Math.sin(t * 8 + m.seed % 7) * L * 0.07; P.push([X + Math.cos(a) * t * L - Math.sin(a) * b, Y + Math.sin(a) * t * L + Math.cos(a) * b]); }
    const off = (k) => P.map((q) => [q[0] - Math.sin(a) * k, q[1] + Math.cos(a) * k]), hw = Math.max(2, L * 0.03);
    line(g, P, hw * 2, SAND(0.22));
    for (let s = 0; s < 20; s += 3) { line(g, off(hw).slice(s, s + 2), 0.8, BROWN(0.55)); line(g, off(-hw).slice(s + 1, s + 3), 0.8, BROWN(0.5)); }
    for (let k = 0; k < 8; k++) { const q = P[1 + Math.floor(R() * 18)]; dab(g, q[0] + jit(R, hw), q[1] + jit(R, hw), 0.9, 0.6, 0, INKC(0.45)); }
  };
  DRAW.cracked = function (g, X, Y, m, z) {   // 龜裂的地：一張裂紋網
    const S = m.s * z; if (S < 8) return; const R = rnd(m.seed);
    puff(g, X, Y, S * 0.6, S * 0.22, OCHRE(0.16), OCHRE(0));
    for (let k = 0; k < 9; k++) { let x = X + jit(R, S), y = Y + jit(R, S * 0.35); const pts = [[x, y]]; for (let j = 0; j < 3; j++) { x += jit(R, S * 0.35); y += jit(R, S * 0.12); pts.push([x, y]); } line(g, pts, Math.max(0.5, S * 0.015), BROWN(0.5)); }
  };
  DRAW.scorch = function (g, X, Y, m, z) {   // 焦土：一片燒黑的地，灰燼一道一道，偶爾幾點還沒滅的火星
    const S = m.s * z; if (S < 5) return; const R = rnd(m.seed);
    for (let i = 0; i < 3; i++) puff(g, X + jit(R, S * 0.6), Y + jit(R, S * 0.15), S * (0.35 + R() * 0.25), S * (0.1 + R() * 0.06), CHAR(0.3 * (m.tone || 1)), CHAR(0));
    if (S > 12) DRAW.ash(g, X, Y, { s: m.s * 0.8, seed: m.seed, tone: 0.9 }, z);
    if (S > 16 && (m.dg || 0) > 0.7) for (let k = 0; k < 3; k++) dab(g, X + jit(R, S * 0.8), Y + jit(R, S * 0.15), 0.9, 0.7, 0, VERM(0.7));
  };
  DRAW.corpsepit = function (g, X, Y, m, z) {   // 屍坑：一個黑坑、翻出來的土，上面幾隻烏鴉（不畫屍）
    const S = m.s * z; if (S < 7) return; const R = rnd(m.seed);
    dab(g, X, Y, S * 0.36, S * 0.12, 0, CHAR(0.9));
    brush(g, quad(X - S * 0.45, Y - S * 0.02, X, Y - S * 0.18, X + S * 0.45, Y - S * 0.02, 8), Math.max(1, S * 0.06), 'both', BROWN(0.7));
    for (let k = 0; k < 6; k++) dab(g, X + jit(R, S * 1.1), Y + S * 0.12 + jit(R, S * 0.08), S * 0.05, S * 0.03, 0, BROWN(0.6));
    for (let k = 0; k < 3; k++) crowAt(g, X + jit(R, S * 0.8), Y - S * (0.3 + R() * 0.3), S * 0.07, 0.8);
  };
  DRAW.crows = function (g, X, Y, m, z) { const S = m.s * z; if (S < 6) return; const R = rnd(m.seed), n = 5 + Math.floor(R() * 5); for (let k = 0; k < n; k++) crowAt(g, X + jit(R, S * 1.4), Y - S * (0.2 + R() * 0.6), clamp(S * (0.05 + R() * 0.04), 1.6, 6), 0.75 + R() * 0.15); };
  DRAW.oddrock = function (g, X, Y, m, z) { const R = rnd(m.seed), n = 1 + Math.floor(R() * 3); for (let i = 0; i < n; i++) DRAW.stone(g, X + (i - (n - 1) / 2) * m.s * z * 0.35, Y + jit(R, m.s * z * 0.1), { s: m.s * (0.5 + R() * 0.4), seed: m.seed + i, odd: 1 }, z); };
  DRAW.fissure = function (g, X, Y, m, z) { DRAW.crack(g, X, Y, { s: m.s * 0.9, a: m.a || 0, seed: m.seed }, z); };
  DRAW.altar = function (g, X, Y, m, z) {   // 邪祠、亂石祭壇：一圈亂石、中間一塊黑石台、一點朱布、一縷細煙
    const S = m.s * z; if (S < 7) return; const R = rnd(m.seed), n = 7 + Math.floor(R() * 3);
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + jit(R, 0.3), x = X + Math.cos(a) * S * 0.5, y = Y + Math.sin(a) * S * 0.17, h = S * (0.1 + R() * 0.12); const p = [[x - h * 0.3, y], [x - h * 0.25, y - h], [x + h * 0.2, y - h * 0.9], [x + h * 0.3, y]]; g.fillStyle = STONE(0.45); poly(g, p, true); g.fill(); brush(g, p, Math.max(0.6, S * 0.02), 'both', INKC(0.8)); }
    g.fillStyle = CHAR(0.85); g.fillRect(X - S * 0.16, Y - S * 0.1, S * 0.32, S * 0.08);
    dab(g, X + S * 0.04, Y - S * 0.12, S * 0.06, S * 0.025, 0, VERM(0.85));
    if (S > 12) { const pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push([X + Math.sin(t * 6 + m.seed) * S * 0.05, Y - S * 0.12 - t * S * 0.6]); } line(g, pts, 0.8, 'rgba(60,52,48,.35)'); }
  };
  DRAW.tombfield = function (g, X, Y, m, z) {   // 古塚群：幾座大封土，前面一行石列（神道），有一座塌了
    const S = m.s * z; if (S < 8) return; const R = rnd(m.seed), n = 3 + Math.floor(R() * 3), L = [];
    for (let i = 0; i < n; i++) L.push([X + jit(R, S * 1.3), Y + jit(R, S * 0.35), S * (0.3 + R() * 0.25)]);
    L.sort((a, b) => a[1] - b[1]).forEach((q, i) => { const pts = quad(q[0] - q[2] / 2, q[1], q[0], q[1] - q[2] * 0.6, q[0] + q[2] / 2, q[1], 10); g.fillStyle = OCHRE(0.34); poly(g, pts, true); g.fill(); brush(g, pts, Math.max(0.7, q[2] * 0.06), 'both', INKC(0.82)); if (i === 1) { g.fillStyle = PAPERC(0.9); poly(g, [[q[0] - q[2] * 0.1, q[1] - q[2] * 0.3], [q[0] + q[2] * 0.12, q[1] - q[2] * 0.28], [q[0] + q[2] * 0.05, q[1] - q[2] * 0.12]], true); g.fill(); line(g, [[q[0] - q[2] * 0.1, q[1] - q[2] * 0.3], [q[0] + q[2] * 0.05, q[1] - q[2] * 0.12]], 0.7, INKC(0.7)); } });
    if (S > 14) for (let k = 0; k < 4; k++) { const x = X - S * 0.4 + k * S * 0.26, y = Y + S * 0.28; line(g, [[x, y], [x, y - S * 0.1]], Math.max(1, S * 0.04), STONE(0.85)); }
  };
  DRAW.statue = function (g, X, Y, m, z) {   // 石像生的殘件：一座沒頭的石獸立在座上、一尊倒在草裡
    const S = m.s * z; if (S < 8) return; const w = Math.max(0.7, S * 0.03);
    g.fillStyle = STONE(0.5); g.fillRect(X - S * 0.2, Y - S * 0.08, S * 0.3, S * 0.08); g.strokeStyle = INKC(0.75); g.lineWidth = w; g.strokeRect(X - S * 0.2, Y - S * 0.08, S * 0.3, S * 0.08);
    const b = [[X - S * 0.16, Y - S * 0.08], [X - S * 0.15, Y - S * 0.36], [X - S * 0.02, Y - S * 0.42], [X + S * 0.06, Y - S * 0.36], [X + S * 0.06, Y - S * 0.08]]; g.fillStyle = STONE(0.4); poly(g, b, true); g.fill(); brush(g, b, w, 'both', INKC(0.8));
    line(g, [[X - S * 0.12, Y - S * 0.36], [X + S * 0.04, Y - S * 0.38]], 0.7, INKC(0.5));
    const t = [[X + S * 0.2, Y + S * 0.02], [X + S * 0.55, Y - S * 0.02], [X + S * 0.58, Y - S * 0.12], [X + S * 0.22, Y - S * 0.1]]; g.fillStyle = STONE(0.4); poly(g, t, true); g.fill(); brush(g, t, w, 'both', INKC(0.75));
    DRAW.grass(g, X + S * 0.4, Y + S * 0.03, { s: 0.3, v: 3, seed: m.seed, tone: 0.7 }, z);
  };
  DRAW.dugmound = function (g, X, Y, m, z) {   // 盜洞：封土側面一個黑洞、旁邊一堆新翻的土、一把丟下的鏟
    const S = m.s * z; if (S < 7) return; const R = rnd(m.seed);
    const pts = quad(X - S * 0.45, Y, X, Y - S * 0.5, X + S * 0.45, Y, 10); g.fillStyle = OCHRE(0.25); poly(g, pts, true); g.fill(); brush(g, pts, Math.max(0.7, S * 0.04), 'both', INKC(0.8));
    dab(g, X + S * 0.12, Y - S * 0.14, S * 0.08, S * 0.06, 0, CHAR(0.95));
    for (let k = 0; k < 5; k++) dab(g, X + S * (0.4 + R() * 0.2), Y - R() * S * 0.08, S * 0.06, S * 0.035, 0, C(150, 122, 86)(0.7));
    line(g, [[X + S * 0.55, Y - S * 0.25], [X + S * 0.7, Y + S * 0.02]], Math.max(0.7, S * 0.025), BROWN(0.85)); dab(g, X + S * 0.71, Y + S * 0.03, S * 0.04, S * 0.025, 0.4, INKC(0.8));
  };
  DRAW.deadkiln = function (g, X, Y, m, z) {   // 廢窯：塌了一角、沒有煙
    const S = m.s * z; if (S < 6) return; DRAW.kiln(g, X, Y, { s: m.s * 0.7, seed: m.seed, tone: 0.75 }, z);
    const s2 = S * 0.7; g.fillStyle = PAPERC(0.92); poly(g, [[X + s2 * 0.1, Y - s2 * 0.58], [X + s2 * 0.38, Y - s2 * 0.4], [X + s2 * 0.2, Y - s2 * 0.3]], true); g.fill();
    line(g, [[X - s2 * 0.1, Y - s2 * 0.5], [X + s2 * 0.05, Y - s2 * 0.2]], 0.7, INKC(0.7));
  };
  DRAW.gully = function (g, X, Y, m, z) {   // 一道溝：彎的深墨線，一邊是被沖刷的短皴
    const L = m.s * z; if (L < 14) return; const R = rnd(m.seed), a = m.a, P = [];
    for (let i = 0; i <= 14; i++) { const t = i / 14 - 0.5, b = Math.sin(t * 7 + m.seed % 5) * L * 0.08; P.push([X + Math.cos(a) * t * L - Math.sin(a) * b, Y + Math.sin(a) * t * L + Math.cos(a) * b]); }
    brush(g, P, Math.max(1, L * 0.025), 'both', INKC(0.6 * m.tone));
    for (let i = 1; i < 14; i += 2) { const q = P[i]; line(g, [[q[0], q[1]], [q[0] - Math.sin(a) * L * 0.05 + jit(R, 1), q[1] + Math.cos(a) * L * 0.05]], 0.6, INKC(0.35)); }
  };
  DRAW.scree = function (g, X, Y, m, z) { const S = m.s * z; if (S < 6) return; const R = rnd(m.seed), n = 8 + Math.floor(R() * 7); for (let k = 0; k < n; k++) { const x = X + jit(R, S * 1.2), y = Y + jit(R, S * 0.35), r = S * (0.03 + R() * 0.05); dab(g, x, y, r * 1.3, r, 0, STONE(0.35)); g.strokeStyle = INKC(0.6); g.lineWidth = 0.6; g.beginPath(); g.ellipse(x, y, r * 1.3, r, 0, Math.PI, Math.PI * 2); g.stroke(); } };
  DRAW.knoll = function (g, X, Y, m, z) { DRAW.hill(g, X, Y, { s: m.s * 1.3, seed: m.seed, tone: 0.75, fill: 1 }, z); DRAW.snag(g, X + m.s * z * 0.05, Y - m.s * z * 0.35, { s: m.s * 0.4, seed: m.seed + 3, tone: 0.8 }, z); };
  // 沒開放的大區
  DRAW.icecrack = function (g, X, Y, m, z) { const S = m.s * z; if (S < 7) return; const R = rnd(m.seed); puff(g, X, Y, S * 0.6, S * 0.2, SNOWC(0.7), SNOWC(0)); for (let k = 0; k < 4; k++) { let x = X + jit(R, S), y = Y + jit(R, S * 0.3); const p = [[x, y]]; for (let j = 0; j < 4; j++) { x += S * 0.12 * (R() < 0.5 ? -1 : 1); y += jit(R, S * 0.1); p.push([x, y]); } line(g, p, Math.max(0.6, S * 0.02), COLD(0.7)); } };
  DRAW.wallruin = function (g, X, Y, m, z) { const S = m.s * z; if (S < 8) return; const R = rnd(m.seed), a = jit(R, 0.4); for (let k = 0; k < 4; k++) { if (R() < 0.3) continue; const t0 = (k / 4 - 0.5) * S * 1.6, x = X + Math.cos(a) * t0, y = Y + Math.sin(a) * t0, w = S * 0.32, h = S * (0.1 + R() * 0.08); g.fillStyle = STONE(0.35); g.fillRect(x, y - h, w, h); g.strokeStyle = INKC(0.75); g.lineWidth = 0.8; g.strokeRect(x, y - h, w, h); for (let j = 0; j < 3; j++) g.fillRect(x + j * w / 3, y - h - S * 0.04, w / 6, S * 0.04); } };
  DRAW.fireglow = function (g, X, Y, m, z) { const S = m.s * z; if (S < 5) return; puff(g, X, Y, S * 0.7, S * 0.3, FIRE(0.38), FIRE(0)); smokeCol(g, X, Y - S * 0.1, S * 0.6, m.seed % 7, 0.8); };
  DRAW.wreck = function (g, X, Y, m, z) { const S = m.s * z; if (S < 7) return; const p = quad(X - S * 0.45, Y - S * 0.05, X, Y + S * 0.22, X + S * 0.45, Y - S * 0.05, 10); g.fillStyle = BROWN(0.4); poly(g, p, true); g.fill(); brush(g, p, Math.max(0.8, S * 0.04), 'both', INKC(0.85)); line(g, [[X - S * 0.1, Y - S * 0.02], [X + S * 0.25, Y - S * 0.5]], Math.max(0.7, S * 0.03), INKC(0.8)); };
  DRAW.bigprint = function (g, X, Y, m, z) {   // 異獸的大足跡：一串三趾的大印子
    const S = m.s * z; if (S < 7) return; const R = rnd(m.seed), a = jit(R, 1.2);
    for (let k = 0; k < 3; k++) { const t = (k - 1) * S * 0.55, x = X + Math.cos(a) * t + (k % 2 ? 1 : -1) * S * 0.08, y = Y + Math.sin(a) * t * 0.4; dab(g, x, y, S * 0.13, S * 0.08, a, INKC(0.55)); for (let j = -1; j <= 1; j++) dab(g, x + Math.cos(a + j * 0.5) * S * 0.2, y + Math.sin(a + j * 0.5) * S * 0.09, S * 0.04, S * 0.025, a, INKC(0.6)); }
  };
  DRAW.oddwater = function (g, X, Y, m, z) { const S = m.s * z; if (S < 6) return; const R = rnd(m.seed), c = R() < 0.5 ? ODD : PURP; dab(g, X, Y, S * 0.5, S * 0.16, 0, c(0.35)); for (let k = 1; k <= 2; k++) { g.strokeStyle = c(0.5); g.lineWidth = 0.7; g.beginPath(); g.ellipse(X, Y, S * 0.5 * (1 + k * 0.25), S * 0.16 * (1 + k * 0.25), 0, 0, Math.PI * 2); g.stroke(); } };
  DRAW.shrineruin = function (g, X, Y, m, z) {   // 荒廢的祠廟：台基、一根斷柱、屋頂塌了半邊
    const S = m.s * z; if (S < 7) return;
    line(g, [[X - S * 0.42, Y], [X + S * 0.42, Y]], Math.max(0.8, S * 0.05), INKC(0.7));
    line(g, [[X - S * 0.26, Y], [X - S * 0.26, Y - S * 0.36]], Math.max(0.7, S * 0.04), VERM(0.6)); line(g, [[X + S * 0.26, Y], [X + S * 0.26, Y - S * 0.16]], Math.max(0.7, S * 0.04), VERM(0.6));
    brush(g, [[X - S * 0.55, Y - S * 0.3], [X - S * 0.3, Y - S * 0.4], [X - S * 0.02, Y - S * 0.58], [X + S * 0.1, Y - S * 0.45]], Math.max(1, S * 0.08), 'both', INKC(0.8));
    brush(g, [[X + S * 0.12, Y - S * 0.3], [X + S * 0.5, Y - S * 0.06]], Math.max(1, S * 0.06), 'head', INKC(0.75));
  };
  DRAW.redband = function (g, X, Y, m, z) { const S = m.s * z; if (S < 6) return; const a = m.a || 0.5; puff(g, X, Y, S * 1.6, S * 0.22, VERM(0.17 * a), VERM(0)); puff(g, X + S * 0.6, Y - S * 0.12, S * 0.9, S * 0.14, VERM(0.13 * a), VERM(0)); };

  // ---- 世界現況的筆畫 ----
  DRAW.smokeblack = function (g, X, Y, m, z) { const S = m.s * z; if (S < 6) return; smokeCol(g, X, Y, S, m.seed % 11, 1.3); smokeCol(g, X + S * 0.15, Y + S * 0.05, S * 0.8, (m.seed + 3) % 11, 1); };
  DRAW.barrier = function (g, X, Y, m, z) {   // 閉門：一排拒馬橫在路上
    const S = m.s * z; if (S < 8) return; const w = Math.max(0.8, S * 0.035);
    for (let k = 0; k < 4; k++) { const x = X - S * 0.45 + k * S * 0.3; line(g, [[x - S * 0.1, Y], [x + S * 0.1, Y - S * 0.25]], w, BROWN(0.9)); line(g, [[x + S * 0.1, Y], [x - S * 0.1, Y - S * 0.25]], w, BROWN(0.9)); }
    line(g, [[X - S * 0.55, Y - S * 0.12], [X + S * 0.55, Y - S * 0.12]], w, BROWN(0.85));
  };
  DRAW.refugees = function (g, X, Y, m, z) { const S = m.s * z; if (S < 8) return; const R = rnd(m.seed), n = 4 + Math.floor(R() * 3), a = m.a || 0; for (let k = 0; k < n; k++) { const t = (k - n / 2) * S * 0.2; figure(g, X + Math.cos(a) * t, Y + Math.sin(a) * t * 0.5 + jit(R, S * 0.04), S * (0.3 + R() * 0.08), 0.75, R); } };
  DRAW.snowpatch = function (g, X, Y, m, z) { const S = m.s * z; if (S < 6) return; puff(g, X, Y, S * 0.6, S * 0.18, SNOWC(0.55), SNOWC(0)); };
  DRAW.mudpool = function (g, X, Y, m, z) { const S = m.s * z; if (S < 6) return; dab(g, X, Y, S * 0.4, S * 0.12, 0, BROWN(0.22)); line(g, [[X - S * 0.2, Y - S * 0.02], [X + S * 0.1, Y - S * 0.03]], 0.8, 'rgba(250,249,244,.6)'); };
  DRAW.beasttrail = function (g, X, Y, m, z) { const S = m.s * z; if (S < 8) return; const R = rnd(m.seed); puff(g, X, Y, S * 0.7, S * 0.14, OCHRE(0.22), OCHRE(0)); for (let k = 0; k < 3; k++) DRAW.tracks(g, X + jit(R, S * 0.6), Y + jit(R, S * 0.15), { s: m.s * 0.6, a: m.a, seed: m.seed + k }, z); };

  // ======================= 二、變體與冬天 =======================
  const dikesOld = DRAW.dikes, grassOld = DRAW.grass, copseOld = DRAW.copse, meadowOld = DRAW.meadow, smokeOld = DRAW.smoke;
  DRAW.dikes = function (g, X, Y, m, z) {
    const v = m.v | 0, P = m.s * z;
    if (!v || P < 14) dikesOld(g, X, Y, m, z);
    else {
      const R = rnd(m.seed), a = m.a, ca = Math.cos(a), sa = Math.sin(a), w = Math.max(0.6, Math.min(1.6, z * 0.04));
      const at = (u, q) => [X + (u * ca - q * sa * 0.55) * P / 2, Y + (u * sa + q * ca * 0.55) * P / 2];
      if (v === 1) { const n = 4 + Math.floor(R() * 2); for (let i = 0; i < n; i++) { const q0 = -1 + 2 * i / n, q1 = q0 + 2 / n; if (R() < 0.5) { g.fillStyle = (R() < 0.5 ? OCHRE : GREEN)(0.08); poly(g, [at(-1, q0), at(1, q0), at(1, q1), at(-1, q1)], true); g.fill(); } line(g, [at(-1 + R() * 0.2, q0), at(1 - R() * 0.2, q0)], w, INKC(0.24)); } }   // 長條田
      else if (v === 2) { const p = [at(-1, -0.8), at(0.7, -1), at(1, 0.9), at(-0.8, 1)]; g.fillStyle = OCHRE(0.07); poly(g, p, true); g.fill(); brush(g, p.concat([p[0]]), w * 1.2, 'both', INKC(0.24)); line(g, [at(-0.2, -0.9), at(0.1, 0.95)], w, INKC(0.2)); }   // 歪斜的一塊
      else { for (let k = 0; k < 4; k++) { const q = -0.9 + k * 0.6, pts = []; for (let i = 0; i <= 8; i++) { const u = -1 + i / 4; pts.push(at(u, q + Math.sin(u * 2 + k) * 0.18)); } line(g, pts, w, INKC(0.24)); } }   // 梯田（順著坡的弧）
    }
    if (season() === 3) puff(g, X, Y, P * 0.5, P * 0.2, SNOWC(0.6), SNOWC(0));
  };
  DRAW.grass = function (g, X, Y, m, z) {
    const v = m.v | 0; if (!v) return grassOld(g, X, Y, m, z);
    const S = m.s * z; if (S < 4) return; const R = rnd(m.seed), col = INKC(0.45 * m.tone), w = Math.max(0.5, S * 0.06);
    if (v === 1) { const lean = (R() < 0.5 ? -1 : 1) * 0.7; for (let j = 0; j < 5; j++) { const x = X + jit(R, S * 0.4), L = S * (0.6 + R() * 0.5); brush(g, [[x, Y], [x + lean * L * 0.4, Y - L * 0.6], [x + lean * L, Y - L * 0.75]], w, 'head', col); } }   // 被風吹倒一邊
    else if (v === 2) { for (let k = 0; k < 3; k++) { const x = X + (k - 1) * S * 0.5, L = S * (0.3 + R() * 0.2); for (let j = 0; j < 2; j++) brush(g, [[x, Y], [x + jit(R, L), Y - L]], w * 0.9, 'head', col); } }   // 稀稀落落幾小撮
    else { for (let j = 0; j < 2; j++) { const x = X + jit(R, S * 0.3), L = S * (1 + R() * 0.4); brush(g, quad(x, Y, x + S * 0.08, Y - L * 0.5, x + S * 0.15, Y - L, 5), w, 'head', col); dab(g, x + S * 0.16, Y - L, S * 0.05, S * 0.11, 0.3, BROWN(0.6)); } }   // 高高的兩莖野草帶穗
  };
  DRAW.copse = function (g, X, Y, m, z) {
    const v = m.v | 0, t = season() === 3 && (m.t === 'leaf' || m.t === 'willow') ? 'dead' : m.t;
    if (!v) return copseOld(g, X, Y, Object.assign({}, m, { t }), z);
    const S = m.s * z; if (S < 3) return; const R = rnd(m.seed), L = [];
    if (v === 1) for (let i = 0; i < 5; i++) L.push([X + (i - 2) * S * 0.45, Y + jit(R, S * 0.12), 0.7 + R() * 0.3]);   // 一排（像田邊的樹）
    else if (v === 2) for (let i = 0; i < 2; i++) L.push([X + (i ? 0.3 : -0.3) * S, Y + jit(R, S * 0.1), 0.9 + R() * 0.4]);   // 一對
    else for (let i = 0; i < 6; i++) L.push([X + jit(R, S * 3), Y + jit(R, S * 0.8), 0.5 + R() * 0.5]);   // 散開的幾棵
    L.sort((a, b) => a[1] - b[1]).forEach((q, i) => DRAW.tree(g, q[0], q[1], { t, s: m.s * q[2], seed: m.seed + i * 13, tone: m.tone }, z));
  };
  DRAW.meadow = function (g, X, Y, m, z) { const v = m.v | 0; if (!v) return meadowOld(g, X, Y, m, z); return meadowOld(g, X, Y, { s: m.s * (v === 1 ? 0.6 : v === 2 ? 1.3 : 0.9), seed: m.seed, tone: m.tone * (v === 3 ? 0.7 : 1) }, z); };
  DRAW.smoke = function (g, X, Y, m, z) { const S = m.s * z; if (S < 8) return; smokeCol(g, X, Y, S, m.seed, 1); };   // 窯煙灰黑（不是炊煙的淡灰）
  void smokeOld;
  // 冬天：樹葉落光、頂上積雪；山頭、丘頂一抹白
  const treeW = DRAW.tree, groveW = DRAW.grove, mtnW = DRAW.mtn, hillW = DRAW.hill, paddyW = DRAW.paddy;
  const bare = (m) => (season() === 3 && (m.t === 'leaf' || m.t === 'willow' || m.t === 'mass') ? Object.assign({}, m, { t: 'dead' }) : m);
  DRAW.tree = function (g, X, Y, m, z) { treeW(g, X, Y, bare(m), z); if (season() === 3 && m.s * z > 6) dab(g, X, Y - m.s * z * 0.72, m.s * z * 0.18, m.s * z * 0.06, 0, SNOWC(0.85)); };
  DRAW.grove = function (g, X, Y, m, z) { groveW(g, X, Y, bare(m), z); if (season() === 3 && m.s * z > 5) puff(g, X, Y - m.s * z * 0.3, m.s * z * 0.5, m.s * z * 0.12, SNOWC(0.6), SNOWC(0)); };
  DRAW.mtn = function (g, X, Y, m, z) { mtnW(g, X, Y, m, z); if (season() === 3 && m.layer < 2 && m.h * z > 6) puff(g, X, Y - m.h * z * 0.85, m.w * z * 0.16, m.h * z * 0.14, SNOWC(0.9), SNOWC(0)); };
  DRAW.hill = function (g, X, Y, m, z) { hillW(g, X, Y, m, z); if (season() === 3 && m.s * z > 6) puff(g, X, Y - m.s * z * 0.28, m.s * z * 0.3, m.s * z * 0.08, SNOWC(0.7), SNOWC(0)); };
  DRAW.paddy = function (g, X, Y, m, z) { paddyW(g, X, Y, m, z); if (season() === 3) puff(g, X, Y, m.s * z * 0.5, m.s * z * 0.2, SNOWC(0.6), SNOWC(0)); };

  // ---- 路上的地景：新的幾種（亂葬崗、廢村、焦林、絞架坡、匪寨舊址、邪祠、封土堆、義塚） ----
  const lmOld = DRAW.lm, LM2 = { yizhong: 'yizhong', graveyard: 'graves', ruinvillage: 'ruin', burntwood: 'burnt', gallows: 'gallows', oldcamp: 'campruin', altar: 'altar', mounds: 'tombfield' };
  DRAW.lm = function (g, X, Y, m, z) { const k = LM2[m.t]; if (!k) return lmOld(g, X, Y, m, z); const S = clamp(m.s * z, 10, 34); DRAW[k](g, X, Y, { s: S * (k === 'graves' ? 0.9 : 1.1), seed: m.seed, tone: 1, dg: 0.6, a: 0 }, 1); };

  // ======================= 三、跟著世界的現況變（只讀） =======================
  const EVK = { ev_famine: 1, ev_corpse: 1, ev_fire: 1, ev_refugee_surge: 1 };
  function snap() {
    const G = window.SHL, S = G && G.state, TM = window.SHL_TIME; if (!S || !S.world || !TM) return null;
    const K2 = G._k || {}, t = S.t, B = (S.world.region || {}).B || 0, wx = TM.wxEventAt ? TM.wxEventAt(t) : null;
    const ev = ((S.dyn || {}).ev || []).filter((e) => e.state === 'open' && EVK[e.key]).map((e) => e.key + '@' + e.town);
    const pl = (window.SHL_EVT && window.SHL_EVT.live ? window.SHL_EVT.live() : []).filter((e) => e.key === 'plague').map((e) => 'plague@' + e.town);
    const camps = ((S.dyn || {}).sites || []).filter((s) => s.kind === 'camp' && s.state === 'cleared' && s.known >= 2).map((s) => s.id + ':' + s.slot + ':' + s.near);
    return { season: TM.seasonOf(t), bt: B >= 55 ? 2 : B >= 25 ? 1 : 0, B, tide: K2.tideOn ? !!K2.tideOn() : false, red: wx && wx.kind === 'redmist' ? wx.phase : '', ev: pl.concat(ev).sort(), camps };
  }
  const keyOf = (s) => (s ? [s.season, s.bt, s.tide ? 1 : 0, s.red, s.ev.join(','), s.camps.join(',')].join('|') : '');
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }
  function marks(v, inV) {
    const s = snap(); if (!s) return [];
    const out = [], SI = window.SHL_SITES, D = window.SHL_DATA, M = window.SHL_WMAP, LD = window.SHL_INKLAND, pos = (id) => (D.NODES[id] && SI && SI.onMap(id) && !D.NODES[id].hidden ? SI.posOf(id) : null);
    const add = (o, zr) => { o.z0 = zr ? zr[0] : 4; o.z1 = zr ? zr[1] : 32; if (o.ord === undefined) o.ord = 2; if (o.tone === undefined) o.tone = 1; if (o.br === undefined) o.br = (o.s || 1) * 1.8 + 1; o.ws = 1; out.push(o); };
    const R = (tag, k) => { const h = hash(tag + ':' + k); return (h % 10000) / 10000; };
    const ring = (p, n, r0, r1, tag, fn) => { for (let k = 0; k < n; k++) { const a = R(tag, k) * Math.PI * 2, r = r0 + (r1 - r0) * R(tag, k + 50); fn(p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r * 0.75, k); } };
    // 匪勢：岔口一帶（野徑岔口與岔口路障之間）多出匪寨的柵、旗、煙；勢頭低就沒有
    const ck = pos('chakou'), lz = pos('luzhang');
    if (ck && s.bt > 0) { const c = lz ? [(ck[0] + lz[0]) / 2, (ck[1] + lz[1]) / 2] : ck, n = s.bt === 2 ? 4 : 1; ring(c, n, 7, 15, 'band', (x, y, k) => { add({ k: 'banditcamp', x, y, s: 3.4, seed: hash('bc' + k), clr: 1, bandit: 1 }, [6, 32]); if (s.bt === 2) add({ k: 'smokeblack', x: x - 1.6, y: y - 0.4, s: 2.8, seed: hash('bs' + k), ord: 3, bandit: 1 }, [4, 32]); }); }
    // 紅霧潮：裂口往東的霧帶加重（快來 omen 淡、來襲 strike 濃、過後 after 淡）
    const lk = pos('liekou');
    if (lk && s.red) { const f = s.red === 'strike' ? 1 : 0.5, n = s.red === 'strike' ? 26 : 12; for (let k = 0; k < n; k++) { const t = R('rm', k), x = lk[0] + t * 70 * f + (R('rm', k + 99) - 0.5) * 14, y = lk[1] - t * 60 * f + (R('rm', k + 199) - 0.5) * 22; add({ k: 'redband', x, y, s: 3 + R('rm', k + 299) * 3, a: f, seed: hash('rm' + k), ord: 3, mist: 1 }, [0.5, 32]); } }
    // 獸潮：枯骨獸徑往東，一路的獸跡與揚起的土
    const kg = pos('kugu'), hy = pos('huiyao');
    if (kg && hy && s.tide) for (let k = 0; k < 10; k++) { const t = 0.1 + k * 0.08, x = kg[0] + (hy[0] + 30 - kg[0]) * t + (R('td', k) - 0.5) * 10, y = kg[1] + (hy[1] + 20 - kg[1]) * t + (R('td', k + 9) - 0.5) * 8; add({ k: 'beasttrail', x, y, s: 2.6, a: Math.atan2(hy[1] - kg[1], hy[0] + 30 - kg[0]), seed: hash('td' + k), tide: 1, clr: 1 }, [4, 32]); }
    // 鎮上的大事：時疫、糧荒、鬧屍、走水、難民湧入
    s.ev.forEach((tag) => {
      const [key, town] = tag.split('@'), p = pos(town); if (!p) return; const A = (window.SHL_STAGE_DATA.AREA || {})[town] || { r: 6 }, r = A.r || 6;
      const roads = D.EDGES.filter((e) => (e.a === town || e.b === town) && SI.onMap(e.a) && SI.onMap(e.b) && !e.dark && M && M.edgePath);
      const onRoad = (t, fn) => roads.forEach((e, k) => { const P = M.edgePath(e); if (!P || P.length < 2) return; const q = M.along(P, e.a === town ? t : 1 - t); fn(q[0], q[1], q[2], k); });
      if (key === 'plague') {
        onRoad(0.2, (x, y, a, k) => add({ k: 'barrier', x, y, s: 2.2, seed: hash(tag + 'b' + k), ev: key }, [6, 32]));   // 閉門：出鎮的路都架了拒馬
        ring(p, 3, r * 0.9, r * 1.4, tag + 's', (x, y, k) => add({ k: 'smokeblack', x, y, s: 4, seed: hash(tag + 's' + k), ord: 3, ev: key }, [3, 32]));   // 焚屍的煙
        [0.35, 0.55].forEach((t) => onRoad(t, (x, y, a, k) => add({ k: 'refugees', x, y, s: 2.2, a, seed: hash(tag + 'r' + t + k), ev: key }, [8, 32])));   // 逃出來的人
        ring(p, 1, r * 1.3, r * 1.6, tag + 'g', (x, y, k) => add({ k: 'newgraves', x, y, s: 2, seed: hash(tag + 'g' + k), ev: key, clr: 1 }, [6, 32]));
      } else if (key === 'ev_famine') {
        [0.3, 0.5].forEach((t) => onRoad(t, (x, y, a, k) => add({ k: 'refugees', x, y, s: 2.2, a, seed: hash(tag + 'r' + t + k), ev: key }, [8, 32])));   // 逃荒
        onRoad(0.2, (x, y, a, k) => { if (!k) add({ k: 'barrier', x, y, s: 2.2, seed: hash(tag + 'b' + k), ev: key }, [6, 32]); });
      } else if (key === 'ev_corpse') {
        ring(p, 2, r * 1.1, r * 1.5, tag + 'c', (x, y, k) => add({ k: k ? 'crows' : 'newgraves', x, y, s: 2, seed: hash(tag + 'c' + k), ev: key, clr: 1 }, [6, 32]));
      } else if (key === 'ev_fire') {
        ring(p, 1, r * 0.3, r * 0.5, tag + 'f', (x, y, k) => { add({ k: 'fireglow', x, y, s: 2.4, seed: hash(tag + 'f' + k), ev: key, ord: 3 }, [3, 32]); add({ k: 'smokeblack', x: x + 0.5, y: y - 0.5, s: 2.6, seed: hash(tag + 'k' + k), ord: 3, ev: key }, [3, 32]); });
      } else if (key === 'ev_refugee_surge') {
        ring(p, 2, r * 1.1, r * 1.4, tag + 'h', (x, y, k) => add({ k: 'shack', x, y, s: 2, seed: hash(tag + 'h' + k), ev: key, clr: 1 }, [6, 32]));
      }
    });
    // 剛剿掉、還沒收的流寇營：燒掉的柵（只畫知道的）
    const DYN = window.SHL_DYN, IG = window.SHL_INKGEO;
    s.camps.forEach((c) => { const [id, slot, near] = c.split(':'), L = DYN && DYN.SLOTS && DYN.SLOTS[slot]; if (!L || !IG || !IG.beside) return; const q = IG.beside(near, L.x, L.y, L.h); add({ k: 'campruin', x: q[0], y: q[1] + 2.2, s: 2.2, seed: hash(id), camp: 1 }, [6, 32]); });
    // 季節：冬天平野與山腳一塊一塊的雪；春天聚落附近泥濘
    if ((s.season === 3 || s.season === 0) && LD) {
      const z = v.z, st = Math.max(2.2, 34 / z), hw = 398 / z + st, hh = 280 / z + st, F = LD.fields ? LD.fields() : null;
      for (let y = Math.floor((v.cy - hh) / st) * st; y < v.cy + hh; y += st) for (let x = Math.floor((v.cx - hw) / st) * st; x < v.cx + hw; x += st) {
        const h = R('se' + s.season, Math.round(x * 7 + y * 131)), px = x + (R('sx', Math.round(x * 13 + y * 7)) - 0.5) * st, py = y + (R('sy', Math.round(x * 5 + y * 17)) - 0.5) * st, c = LD.cls(px, py);
        if (s.season === 3 && (c === 2 || c === 6 || c === 9) && h < 0.4) add({ k: 'snowpatch', x: px, y: py, s: st * 0.9, seed: hash('sn' + x + ',' + y), ord: 1, season: 1 }, [0.5, 32]);
        else if (s.season === 0 && c === 2 && h < 0.08 && LD.settle(px, py) < 26) add({ k: 'mudpool', x: px, y: py, s: Math.min(2.4, st * 0.5), seed: hash('md' + x + ',' + y), ord: 1, season: 1 }, [6, 32]);
      }
      void F;
    }
    return inV ? out.filter(inV) : out;
  }
  window.SHL_INKSTATE = { key: () => keyOf(snap()), ws: () => snap(), marks, snap };
})();
