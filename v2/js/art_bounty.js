'use strict';
/* 第 43 批 3C 懸賞的圖：信物兩種（人：腰牌；獸：獸牙）、眼下那一列的懸賞令小圖、對象頭上的懸賞令記號（走近了才畫，bounty.js 叫 btMark）。 */
const BT_ICP = { o: OUT, d: '#6e4230', b: '#a66c3e', B: '#d2985a', y: '#f0b436', Y: '#ffe06a', r: '#e04444', R: '#ff7e64', q: '#98263c', W: '#fdf6e0', w: '#ecdfbe', g: '#ae9880' };
const BT_ICONS = {
  bt_pai: ['......oooo......', '.....orrqo......', '.....orooqo.....', '...ooorooqooo...', '..oBBBBBBBBBbo..', '.oBBbbbbbbbbbdo.', '.oBbyyyyyyyybdo.', '.oBbyboooobybdo.',
    '.oBbybbYYbbybdo.', '.oBbybYyyybybdo.', '.oBbybbyybbybdo.', '.oBbyyyyyyyybdo.', '.oBbbbbbbbbbddo.', '..obddddddddoo..', '...ooorRqooo....', '......orqo......'],
  bt_ya: ['................', '..oo........oo..', '.oRro......orqo.', '..oRro....orqo..', '...oRrooooRqo...', '....oorRRqoo....', '....oyYYyyyo....', '....oYyyyydo....',
    '....oWWWwwgo....', '....oWWWwwgo....', '.....oWWwwgo....', '.....oWWwgo.....', '......oWwgo.....', '......oWwo......', '.......oo.......', '................']
};
{ const RAW0 = SHL_ICONS.raw; SHL_ICONS.raw = (id) => (BT_ICONS[id] ? { rows: BT_ICONS[id], palette: Object.assign({}, BT_ICP), size: 16 } : RAW0(id));
  const HAS0 = SHL_ICONS.has; SHL_ICONS.has = (id) => !!BT_ICONS[id] || HAS0(id); }
ICOURL.set('bt_ic', qbIco('bounty'));   // 眼下那一列：懸賞令
// 對象頭上的懸賞令（6×8 的紙，紅色人頭）：x、y 是畫面上的左上角
function btMark(g, x, y) {
  R(g, '#1a1410', x - 1, y - 1, 8, 10);
  R(g, '#efe3bf', x, y, 6, 8);
  R(g, '#c8402c', x + 2, y + 1, 2, 2); R(g, '#c8402c', x + 1, y + 3, 4, 2);
  R(g, '#3d4652', x + 1, y + 6, 4, 1);
}

/* ---------- 第 48 批 8L：絕招的畫（bounty2.js 叫 btFx／btTile／btRing） ---------- */
// 招的特效：塵霧、震地、聲波、藥氣、銅錢、直撲的風；各四格，存進 cdSpr
const BT_FX = [], BT_FXMS = 460;
const BT_PUFF = { mi: ['#b8a888', '#e8dcc0', '#fffdf0'], man: ['#8a6a44', '#c89a62', '#f0d8a0'], poison: ['#3f7a3a', '#86c85a', '#dcf6a0'], corrupt: ['#8a2a5a', '#d85a9a', '#ffc8e4'], fire: ['#c8401e', '#ff9a2e', '#ffe98a'],
  ice: ['#4a8ab8', '#a6def4', '#ffffff'], push: ['#a08860', '#dcc898', '#fff6d8'], fat: ['#5a5488', '#9a90cc', '#e0dcff'], blink: ['#6a5a8a', '#b8a8dc', '#f4ecff'] };
const BT_FXK = { mi: 'puff', man: 'puff', poison: 'puff', corrupt: 'puff', fire: 'puff', ice: 'puff', push: 'puff', fat: 'puff', blink: 'puff', quake: 'quake', call: 'call', heal: 'heal', steal: 'coin', dash: 'dash' };
const BT_FXA = {
  puff(h, i, c) {   // 一團圓圓的煙：大小不一的六顆往外散，越散越小
    const D = [[0, 0, 7], [-1, -.3, 6], [.9, -.5, 5.5], [-.4, .9, 5], [.6, .8, 6], [-.1, -1.1, 4.5]], o = [2, 6, 9, 12][i], s = [.9, 1, .8, .45][i];
    for (const pass of [0, 1, 2]) for (const [dx, dy, r0] of D) { if (!dx && i > 1) continue; const r = r0 * s, x0 = 20 + dx * o, y0 = 20 + dy * o * .7 - i * 1.5;
      for (let y = -8; y <= 8; y++) for (let x = -8; x <= 8; x++) { const d = Math.hypot(x, y), hi = Math.hypot(x + r * .3, y + r * .35); if (pass === 0 ? d <= r + 1 : pass === 1 ? d <= r : hi <= r * .5) R(h, pass === 0 ? c[0] : pass === 1 ? c[1] : c[2], Math.round(x0 + x), Math.round(y0 + y), 1, 1); } }
  },
  quake(h, i) {   // 砸地：兩圈土浪，彈起來的石塊
    const r = [12, 22, 31, 38][i]; for (let q = 0; q < 6 - i; q++) cdRing(h, 40, 40, r - q, (r - q) * .72, q > 2 ? '#fff0c8' : q ? '#e0b878' : '#8a6238', .1 * i, 5);
    for (let j = 0; j < 10; j++) { const a = j / 10 * 6.28 + .2, x = Math.round(40 + Math.cos(a) * r * .85), y = Math.round(40 + Math.sin(a) * r * .6 - [3, 8, 6, 0][i]), s = [6, 4, 5][j % 3]; R(h, OUT, x - 1, y, s + 2, s); R(h, OUT, x, y - 1, s, s + 2); R(h, '#8a7462', x, y, s, s); R(h, '#b8a08a', x, y, s - 1, s - 2); R(h, '#ecdcc0', x + 1, y, s - 3, 1); }
  },
  call(h, i) { for (let q = 0; q < 3; q++) { const r = 6 + i * 3 + q * 5; if (r > 19) continue; for (const s of [-1, 1]) for (let a = -.7; a <= .7; a += .06) { const x = Math.round(20 + s * Math.cos(a) * r), y = Math.round(16 + Math.sin(a) * r); R(h, q ? '#ffd84a' : '#ffffff', x, y, 2, 2); } } },
  heal(h, i) { for (const [x, y, s] of [[10, 26, 1], [19, 20, 2], [28, 27, 1], [24, 12, 1]]) { const Y = y - i * 3, w = s + 1; if (i === 3 && s === 1) continue; R(h, '#2e6a3a', x - w - 1, Y - 1, w * 3 + 2, w + 2); R(h, '#2e6a3a', x - 1, Y - w - 1, w + 2, w * 3 + 2); R(h, '#8fe07a', x - w, Y, w * 3, w); R(h, '#8fe07a', x, Y - w, w, w * 3); R(h, '#f0ffd8', x, Y, 1, 1); } },
  coin(h, i) { for (let j = 0; j < 5; j++) { const a = -2.6 + j * .5, v = 5 + i * 4, x = Math.round(20 + Math.cos(a) * v), y = Math.round(22 + Math.sin(a) * v + i * i * 1.6); R(h, OUT, x - 1, y, 6, 4); R(h, OUT, x, y - 1, 4, 6); R(h, '#e8a030', x, y, 4, 4); R(h, '#ffe06a', x, y, 3, 3); R(h, OUT, x + 1, y + 1, 2, 2); } },
  dash(h, i) { for (let j = 0; j < 5; j++) { const y = 10 + j * 5, L = [26, 34, 22, 10][i] - (j & 1) * 6, x = 2 + i * 4 + (j & 1) * 3; R(h, '#a08860', x, y + 1, L, 1); R(h, '#fff6d8', x + 2, y, L - 2, 1); } }
};
// a 出手的、b 打在哪（實體或格子）
function btFx(k, a, b) {
  const t = BT_FXK[k]; if (!t || P._away) return; if (BT_FX.length > 12) BT_FX.shift();
  const at = k === 'dash' ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } : k === 'quake' ? a : b;
  BT_FX.push({ t, c: k, x: at.x, y: at.y, a: cdDir(a.x, a.y, b.x, b.y), t0: performance.now() });
}
{ const D0 = drawSparks; drawSparks = function (now, dn) {
  D0(now, dn);
  for (let i = BT_FX.length - 1; i >= 0; i--) { const f = BT_FX[i], u = (now - f.t0) / BT_FXMS; if (u >= 1) { BT_FX.splice(i, 1); continue; } if (u < 0) continue;
    const q = (u * 4) | 0, n = f.t === 'quake' ? 80 : 40, im = cdSpr('bt' + f.t + (f.t === 'puff' ? f.c : '') + q, n, n, (h) => BT_FXA[f.t](h, q, BT_PUFF[f.c])), x = Math.round(f.x * 16 + 8 - camx), y = Math.round(f.y * 16 + 6 - camy);
    if (f.t === 'dash' && f.a) { vg.save(); vg.translate(x, y); if (f.a === 2) vg.scale(-1, 1); else vg.rotate(f.a === 1 ? Math.PI / 2 : -Math.PI / 2); vg.drawImage(im, -20, -20); vg.restore(); } else vg.drawImage(im, x - n / 2, y - n / 2); }
}; }
// 亮招時地上的記號：四個角的括號，一明一暗
function btTile(g, x, y, now) {
  const c = ((now / 220) | 0) % 2 ? '#ff7a4a' : '#ffd84a'; x = Math.round(x); y = Math.round(y);
  R(g, 'rgba(255,90,50,.16)', x + 1, y + 1, 14, 14);
  for (const [u, v, su, sv] of [[1, 1, 1, 1], [14, 1, -1, 1], [1, 14, 1, -1], [14, 14, -1, -1]]) for (const [o, w] of [[OUT, 1], [c, 0]]) { R(g, o, x + u + (su < 0 ? -3 : 0) + w * su, y + v + w * sv, 4, 1); R(g, o, x + u + w * su, y + v + (sv < 0 ? -3 : 0) + w * sv, 1, 4); }
}
// 小地圖上的圈（一格一點）
function btRing(g, cx, cy, r) { for (const [q, c] of [[r + 1, '#0d141a'], [r, '#ffb02e']]) { g.fillStyle = c; for (let a = 0; a < 6.28; a += .5 / q) g.fillRect(Math.round(cx + Math.cos(a) * q), Math.round(cy + Math.sin(a) * q), 1, 1); } }
