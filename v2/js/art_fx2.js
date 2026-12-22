'use strict';
/* V2-5D 特效的接線與戰鬥的命中（docs/specs/batch45/b45_5D.md）。只畫，不碰規則：全部包一層，回傳值照舊。
 * 一、元素：地上的火由北到南一起貼；丟出去的東西飛到了，地上的火冰油、汽與水花、沼氣的炸開才出現（規則早就算完，只是晚 0.26 秒看到）。
 * 二、命中：刀是一道弧、槍是直線、斧錘是衝擊圈、拳是短促的星、弓是箭飛過去；獸是三道爪痕、敵人的重擊是大圈、施術是一團咒光。
 *     會心多一圈星芒，架住有鐵火花，流血濺紅點，中毒冒綠泡。
 * 三、挨打那一閃：本來是整個人一下有一下沒有，改成閃白（人一直在）。
 * 特效清單 CD_FX 不存檔：{ k, x, y 格, a 朝哪（0 右 1 下 2 左 3 上）, x0, y0 從哪來, t0 }。 */

/* ---------- 一、元素 ---------- */
let CD_IT = '', CD_LAND = 0;
const cdSee = (k) => { const c = EL_AT.get(k); if (c) CD_SEEN.set(c, { t0: Math.max(performance.now(), CD_LAND), s: S.t }); };
{ const U0 = exUse; exUse = function (id) { CD_IT = id; try { return U0.apply(this, arguments); } finally { CD_IT = ''; } }; }
{ const T0 = exThrow; exThrow = function (id) { CD_IT = id; try { return T0.apply(this, arguments); } finally { CD_IT = ''; } }; }
{ const F0 = exFx; exFx = function () { F0.apply(this, arguments); const f = EX_FX[EX_FX.length - 1]; f.it = CD_IT || 'arrow'; CD_LAND = f.t0 + 260; }; }   // 不是符、罐、水囊丟的就是火矢；260＝elem_src.js 650 毫秒的四成
{ const F0 = elFx; elFx = function () { F0.apply(this, arguments); const f = EL_FX[EL_FX.length - 1]; if (CD_LAND > f.t0) f.t0 = CD_LAND; }; }
{ const B0 = exGasBlow; exGasBlow = function () { const n = EX_FX.length; B0.apply(this, arguments); for (const f of EX_FX.slice(n)) if (CD_LAND > f.t0) f.t0 = CD_LAND; }; }
{ const I0 = elIgnite; elIgnite = function (k) { const c = I0.apply(this, arguments); if (c) cdSee(k); return c; }; }
{ const A0 = elAdd; elAdd = function (c) { const r = A0.apply(this, arguments); cdSee(c.k); return r; }; }
{ const A0 = amGround; amGround = function (now) {
  CD_Q = []; try { A0(now); } finally { const q = CD_Q; CD_Q = null; q.sort((a, b) => a[1] - b[1]); for (const f of q) elDrawFire(vg, ...f); }
}; }

/* ---------- 二、命中的圖：朝右畫（打的人在左邊），貼的時候轉 90 度的倍數 ---------- */
const CD_FX = [], CD_MS = { slash: 230, thrust: 230, smash: 280, big: 340, fist: 220, claw: 240, arrow: 150, orb: 190, spell: 340, crit: 320, guard: 260, blood: 420, poison: 560, spark: 220 };
const CD_STEEL = ['#7f93b8', '#dfe9f6', '#ffffff'], CD_GOLD = ['#d8801e', '#ffd84a', '#fffbe0'], CD_CLAW = ['#b8623a', '#ffd8b8', '#ffffff'];
const CD_ART = {
  slash(h, i) {   // 刀弧：頭粗尾細，四格掃過去、散成碎片
    const [A, B, W] = [[-1.25, .1, 5], [-1.15, 1.15, 6], [-.2, 1.25, 3.4], [.6, 1.3, 1.8]][i];
    for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) {
      const dx = x - 5.5, dy = y - 19.5, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx); if (a < A || a > B) continue;
      const u = (a - A) / (B - A), w = W * Math.pow(Math.sin(Math.PI * Math.min(1, u * .55 + .45 * u * u)), .7) * (i === 1 ? 1 : .9), d = 19 - r; if (d < 0 || d > w) continue; if (i === 3 && h2(x >> 1, y >> 1, 4521) < .45) continue;
      R(h, d < 1.1 ? CD_STEEL[i > 1 ? 1 : 2] : d < w * .55 ? CD_STEEL[i > 2 ? 0 : 1] : CD_STEEL[0], x, y, 1, 1);
    }
  },
  thrust(h, i) {   // 槍：一直線穿過去，尖端一點亮
    const [a, b, W] = [[2, 24, 2], [4, 37, 3], [16, 39, 2], [28, 39, 0]][i];
    for (let x = a; x < b; x++) { const u = (x - a) / (b - a), w = Math.round(W * Math.min(1, u * 1.5) * Math.min(1, (1 - u) * 4)); R(h, CD_STEEL[0], x, 20 - w, 1, w * 2 + 1); if (i === 3) { if (x & 2) R(h, '#dfe9f6', x, 20, 1, 1); } else { if (w) R(h, '#dfe9f6', x, 21 - w, 1, w * 2 - 1); if (u > .3) R(h, '#ffffff', x, 20, 1, 1); } }
    if (i === 1 || i === 2) { const c = i === 1 ? 24 : 26; for (let q = 3; q < 8; q++) { R(h, '#dfe9f6', c - q + 4, 20 - q, 1, 1); R(h, '#dfe9f6', c - q + 4, 20 + q, 1, 1); } }
  },
  smash(h, i, big) {   // 衝擊圈：白光、粗圈、細圈、碎石
    const r = (big ? [6, 11, 16, 19] : [5, 8, 12, 15])[i];
    if (i < 2) { for (let j = 0; j < 8; j++) { const a = j / 8 * 6.28 + .39, L = r + (j & 1 ? 3 : 0); for (let q = 0; q < L; q++) { const w = q < L * .5 ? 3 : 1; R(h, q < L * .6 ? '#ffffff' : '#ffe08a', Math.round(20 + Math.cos(a) * q - w / 2), Math.round(20 + Math.sin(a) * q * .8 - w / 2), w, w); } } }
    if (i) for (let q = 0; q < 4 - i; q++) cdRing(h, 20, 20, r - q, (r - q) * .78, q ? '#ffe9b0' : big ? '#e0641e' : '#c89a50', i > 1 ? .2 * i : 0, 3);
    if (i) for (let j = 0; j < 8; j++) { const a = j / 8 * 6.28, x = Math.round(20 + Math.cos(a) * r * 1.05), y = Math.round(20 + Math.sin(a) * r * .85 - (4 - i) * 1.5); R(h, OUT, x, y + 1, 2, 1); R(h, j & 1 ? '#a89a8a' : '#6e6458', x, y, i > 2 ? 1 : 2, 1); }
  },
  big(h, i) { CD_ART.smash(h, i, 1); },
  fist(h, i) {
    const r = [4, 7, 8, 9][i]; for (let j = 0; j < 6; j++) { const a = j / 6 * 6.28 + .5, s = i > 1 ? r - 3 : 0; for (let q = s; q < r + (j & 1) * 2; q++) R(h, q < 4 ? '#ffffff' : '#ffd890', Math.round(20 + Math.cos(a) * q), Math.round(20 + Math.sin(a) * q), i < 2 && q < 5 ? 2 : 1, i < 2 && q < 5 ? 2 : 1); }
    if (i < 3) for (const y of [15, 25]) R(h, '#e8edf4', 6 + i * 4, y, 6 - i, 1);   // 拳風
  },
  claw(h, i) {   // 三道爪痕：斜著一起劃下來，中間粗兩頭尖
    const [a, b] = [[0, .5], [0, 1], [.25, 1], [.6, 1]][i];
    for (let j = -1; j <= 1; j++) for (let q = 0; q <= 20; q++) { const u = q / 20; if (u < a || u > b) continue; const x = 20 + j * 6 + 5 - q * .55 + Math.sin(u * 3.1) * 2, y = 10 + q + Math.abs(j), w = i < 3 && u > .2 && u < .8 ? 2 : 1; R(h, CD_CLAW[0], Math.round(x) - 1, Math.round(y), w + 2, 1); }
    for (let j = -1; j <= 1; j++) for (let q = 1; q < 20; q++) { const u = q / 20; if (u < a || u > b) continue; const x = 20 + j * 6 + 5 - q * .55 + Math.sin(u * 3.1) * 2, y = 10 + q + Math.abs(j), w = i < 3 && u > .2 && u < .8 ? 2 : 1; R(h, CD_CLAW[i < 2 ? 2 : 1], Math.round(x), Math.round(y), w, 1); }
  },
  spell(h, i) {   // 咒光：紫的菱形炸開
    const r = [5, 10, 14, 17][i], P0 = ['#6a3ab0', '#c08aff', '#ffffff'];
    for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) { const d = Math.abs(x - 20) + Math.abs(y - 20) * 1.2; if (i === 0 ? d <= r : d <= r && d > r - [0, 5, 3, 1.4][i] && (i < 3 || h2(x >> 1, y >> 1, 4522) > .35)) R(h, i === 0 ? P0[d < 3 ? 2 : 1] : P0[d > r - 1.2 ? 0 : d > r - 3 ? 1 : 2], x, y, 1, 1); }
    for (let j = 0; j < 6 && i; j++) { const a = j / 6 * 6.28 + .4; R(h, '#ecd8ff', Math.round(20 + Math.cos(a) * (r - 2)), Math.round(20 + Math.sin(a) * (r - 2) * .8), 2, 2); }
  },
  crit(h, i) {   // 會心：八道金芒加一圈
    const r = [7, 14, 18, 19][i], s = [0, 2, 9, 15][i];
    for (let j = 0; j < 8; j++) { const a = j / 8 * 6.28, L = j & 1 ? r * .66 : r; for (let q = s; q < L; q++) { const u = q / L, w = i < 2 && u < .45 ? 3 : i < 3 && u < .7 ? 2 : 1; R(h, CD_GOLD[u < .4 ? 2 : u < .75 ? 1 : 0], Math.round(20 + Math.cos(a) * q - w / 2), Math.round(20 + Math.sin(a) * q - w / 2), w, w); } }
    if (i > 0) cdRing(h, 20, 20, 6 + i * 4, 6 + i * 4, i < 3 ? '#fff0a0' : '#e8a030', (i - 1) * .3, 7);
  },
  guard(h, i) {   // 架住：一道盾弧，鐵火花往打的人那邊噴
    if (i < 3) for (let y = 8; y < 33; y++) { const u = (y - 20) / 13, x = Math.round(13 - (1 - u * u) * 4); if (i === 2 && y & 1) continue; R(h, '#5f86b8', x + 1, y, 2, 1); R(h, i ? '#cfe4fa' : '#ffffff', x, y, i ? 1 : 2, 1); }
    for (let j = 0; j < 9; j++) { const a = Math.PI + (j - 4) * .3, q = 2 + (i + .5) * (2.2 + h2(j, 1, 4523) * 2.4), x = Math.round(9 + Math.cos(a) * q), y = Math.round(20 + Math.sin(a) * q * 1.3 + i * i * .5); R(h, i < 2 ? '#fffbe0' : '#ffb030', x, y, i < 2 && j & 1 ? 2 : 1, 1); if (i < 3) R(h, '#ff9a2e', x + 1, y, 1, 1); }
  },
  spark(h, i) { for (let j = 0; j < 6; j++) { const a = j / 6 * 6.28 + .3, s = i * 2; for (let q = s; q < s + [4, 4, 3, 1][i]; q++) R(h, q < 4 ? '#ffffff' : '#ffe08a', Math.round(20 + Math.cos(a) * q), Math.round(20 + Math.sin(a) * q), i < 2 ? 2 : 1, 1); } }
};
const CD_WPN = { dao: 'slash', qiang: 'thrust', fu: 'smash', quan: 'fist', gong: 'arrow' };
const cdDir = (ax, ay, bx, by) => Math.abs(bx - ax) >= Math.abs(by - ay) ? (bx < ax ? 2 : 0) : by < ay ? 3 : 1;
// 記一個命中的特效；近的當場演，遠的先飛過去再在對方身上綻開。回打到的時刻
function cdHit(k, a, b, hit) {
  const t = performance.now(), o = { x: b.x, y: b.y, x0: a.x, y0: a.y, a: cdDir(a.x, a.y, b.x, b.y) }, far = k === 'arrow' || k === 'orb', at = far ? t + CD_MS[k] : t;
  CD_FX.push(Object.assign({ k, t0: t }, o)); if (far && hit) CD_FX.push(Object.assign({ k: k === 'orb' ? 'spell' : 'spark', t0: at }, o));
  if (CD_FX.length > 40) CD_FX.splice(0, CD_FX.length - 40); return at;
}
const cdMore = (k, a, b, t0) => CD_FX.push({ k, t0, x: b.x, y: b.y, x0: a.x, y0: a.y, a: cdDir(a.x, a.y, b.x, b.y) });
let CD_BUSY = 0;   // 正在算一手：裡面的 UI.flash 不另外補火花
const cdRun = (fn) => { CD_BUSY++; try { return fn(); } finally { CD_BUSY--; } };
{ const S0 = strike; strike = function (e, o) {
  if (!e || P._away || (o && o.elDmg)) return cdRun(() => S0.apply(this, arguments));
  const n = FLOATS.length, b = { x: e.x, y: e.y }, bl = e.bleed || 0, d = cdRun(() => S0.apply(this, arguments)), k = CD_WPN[weaponType()] || 'slash';
  const at = cdHit(k, P, b, d > 0); if (!(d > 0)) return d;
  const F = FLOATS.slice(n); if (F.some(f => f.text === '-' + d && f.color === '#f2b441')) cdMore('crit', P, b, at);   // strike 給會心的數字用金色
  if (F.some(f => f.text === '被擋')) cdMore('guard', P, b, at); if ((e.bleed || 0) > bl) cdMore('blood', P, b, at);
  return d;
}; }
const cdFoeHand = (a) => (a.k === 'mon' || a.k === 'ani') && elBeast(a) ? 'claw' : 'slash';
{ const F0 = foeAct; foeAct = function (e) {
  if (P._away) return F0.apply(this, arguments);
  const k = foeIntent(e), hp = P.hp, sh = P.shield ? P.shield.v : 0, bl = P.bleed || 0, b = { x: P.x, y: P.y }, a = { x: e.x, y: e.y }, near = mdist(a, b) === 1, df = P.defend, r = cdRun(() => F0.apply(this, arguments));
  if (!r || ['guard', 'charge', 'chant'].includes(k) || (!near && k !== 'spell')) return r;
  const hit = P.hp < hp, sv = sh > (P.shield ? P.shield.v : 0), E = FOE[e.mon];
  const at = cdHit(k === 'spell' ? (E.verbs && E.verbs.chant ? 'arrow' : 'orb') : k === 'heavy' && hit ? 'big' : cdFoeHand(e), a, b, hit);
  if ((hit && df) || sv) cdMore('guard', a, b, at); if ((P.bleed || 0) > bl) cdMore('blood', a, b, at);
  return r;
}; }
{ const A0 = attack; attack = function (a, d) {   // 旁人之間、牲畜（你出手走 strike）
  if (a === P || P._away || mdist(d, P) > 14) return A0.apply(this, arguments);
  const b = { x: d.x, y: d.y }, r = cdRun(() => A0.apply(this, arguments)); cdHit(cdFoeHand(a), a, b, r > 0); return r;
}; }
{ const L0 = UI.flash; UI.flash = function (e) { if (!CD_BUSY && e && !P._away) cdHit('spark', P, e, 1); return L0.apply(this, arguments); }; }   // 術、陷阱、盾擊：沒有專屬圖的一律一小朵火花
{ const C0 = combatBeat; combatBeat = function () {   // 流血、中毒每一拍掉血的那一下
  if (!P._away) for (const e of [P, ...S.ents]) { if (e.dead || !(e.bleed > 0 || e.poison > 0)) continue; if (e.bleed > 0) cdMore('blood', e, e, performance.now()); if (e.poison > 0) cdMore('poison', e, e, performance.now()); }
  return C0.apply(this, arguments);
}; }
function cdFxDraw(g, f, now) {
  const t = (now - f.t0) / CD_MS[f.k], cx = f.x * 16 - camx + 8, cy = f.y * 16 - camy + 5, i = Math.min(3, (t * 4) | 0);
  if (f.k === 'arrow' || f.k === 'orb') {
    const X0 = f.x0 * 16 - camx + 8, Y0 = f.y0 * 16 - camy + 5, L = Math.hypot(cx - X0, cy - Y0) || 1, ux = (cx - X0) / L, uy = (cy - Y0) / L, x = X0 + (cx - X0) * t, y = Y0 + (cy - Y0) * t;
    if (f.k === 'orb') {   // 咒：一顆發光的球，拖三顆小的
      for (let q = 3; q >= 0; q--) g.drawImage(cdSpr('orb' + q, 11, 11, (h) => { const r = 4.6 - q; for (let v = 0; v < 11; v++) for (let u = 0; u < 11; u++) { const d = Math.hypot(u - 5, v - 5); if (d < r) R(h, q > 1 ? '#6a3ab0' : d > r - 1.3 ? '#6a3ab0' : d > r - 2.8 ? '#c08aff' : '#ffffff', u, v, 1, 1); } }), Math.round(x - ux * q * 4.5) - 5, Math.round(y - uy * q * 4.5) - 5); return;
    }
    for (let q = 13; q >= 0; q--) { const X = Math.round(x - ux * q), Y = Math.round(y - uy * q); if (q < 11) R(g, OUT, X, Y + 1, 1, 1); R(g, q < 2 ? '#ffffff' : q > 8 ? '#e8edf4' : '#b07a44', X, Y, 1, 1); if (q < 3 || q > 9) { R(g, q < 3 ? '#a3adbf' : '#e4513f', Math.round(X - uy), Math.round(Y + ux), 1, 1); R(g, q < 3 ? '#a3adbf' : '#e4513f', Math.round(X + uy), Math.round(Y - ux), 1, 1); } }
    return;
  }
  if (f.k === 'blood') { for (let j = 0; j < 7; j++) { const a = -.3 - j * .42, v = 7 + h2(j, 1, 4531) * 8, T = .15 + t * .85, x = Math.round(cx + Math.cos(a) * v * T * 1.3), y = Math.round(cy + 4 + Math.sin(a) * v * t * 1.6 + t * t * 13); if (t > .8 && j & 1) continue; R(g, '#7a1c22', x, y + 1, j % 3 ? 1 : 2, 1); R(g, '#e8403a', x, y, j % 3 ? 1 : 2, 1); } return; }
  if (f.k === 'poison') { for (let j = 0; j < 5; j++) { const u = t * 1.35 - j * .09; if (u < 0 || u > 1) continue; const x = Math.round(cx - 6 + j * 3 + Math.sin(u * 6 + j) * 1.5), y = Math.round(cy + 5 - u * 15), s = u > .85 ? 0 : j & 1 ? 2 : 3; if (!s) { R(g, '#c8f08a', x - 1, y, 1, 1); R(g, '#c8f08a', x + 2, y - 1, 1, 1); continue; } R(g, '#2e6a26', x, y, s, s); R(g, '#7ed04a', x, y, s - 1, s - 1); R(g, '#eaffc0', x, y, 1, 1); } return; }
  const im = cdSpr('h' + f.k + i, 40, 40, (h) => CD_ART[f.k](h, i));
  if (!f.a) { g.drawImage(im, cx - 20, cy - 20); return; }
  g.save(); g.translate(cx, cy); if (f.a === 2) g.scale(-1, 1); else g.rotate(f.a === 1 ? Math.PI / 2 : -Math.PI / 2); g.drawImage(im, -20, -20); g.restore();
}
{ const D0 = drawSparks; drawSparks = function (now, dn) {
  D0(now, dn);
  for (let i = CD_FX.length - 1; i >= 0; i--) { const f = CD_FX[i]; if (now - f.t0 >= CD_MS[f.k]) CD_FX.splice(i, 1); }
  for (const f of CD_FX) if (now >= f.t0 && !(dn && !VIS[K(f.x, f.y)])) cdFxDraw(vg, f, now);
}; }

/* ---------- 三、挨打閃白：該不見的那一瞬間改貼一張白的（頭上的生命條、記號照原色） ---------- */
let CD_WC = null, CD_WG = null;
{ const D0 = drawEnt; drawEnt = function (e, p, now) {
  const fl = FLASH.get(e.id); if (!fl || fl < now || !(((now / 55) | 0) % 2)) return D0.apply(this, arguments);
  if (!CD_WC) [CD_WC, CD_WG] = mkc(112, 112);
  const v0 = vg, cx = camx, cy = camy, x = Math.round(p[0] * 16 - cx) - 48, y = Math.round(p[1] * 16 - cy) - 64;
  const r0 = seeRing; if (e !== P) seeRing(e, x + 48, y + 64, now); seeRing = () => {};   // 腳下的圈照原色先畫，不跟著變白
  CD_WG.clearRect(0, 0, 112, 112); FLASH.delete(e.id); vg = CD_WG; camx = cx + x; camy = cy + y;
  try { D0.apply(this, arguments); } finally { seeRing = r0; vg = v0; camx = cx; camy = cy; FLASH.set(e.id, fl); }
  CD_WG.globalCompositeOperation = 'source-atop'; R(CD_WG, 'rgba(255,250,235,.86)', 0, 61, 112, 19); CD_WG.globalCompositeOperation = 'source-over';
  vg.drawImage(CD_WC, x, y);
}; }
