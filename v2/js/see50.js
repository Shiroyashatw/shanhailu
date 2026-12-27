'use strict';
/* V2-B2 被擋住看不見（第 50 批）。render.js 的 draw() 與 drawFloats() 叫這裡：
 *   vbGhosts(now)      怪在樹、牆、大物件後面補一層淡影；正在跟你打的（貼身、剛出過手）深一點，連你自己也深一點。回 true＝玩家的淡影也畫了
 *   vbHud(now)         玩家走到「眼下」「委託」框底下：框變淡，離開就恢復
 *   vbFloatUp(f, …)    傷害數字從頭上字框的上緣開始飄
 * 開關 window.VB_OFF：以上三樣畫回原樣（測試用）。另外給流血、中毒補小圖示。 */
const VB = { DIM: .6, FIGHT: .8, HUD: .25, HOLD: 1500 };
const VB_HIT = new WeakMap();   // 敵人 → 上次出手的那一刻
let VB_C = null, VB_G = null;
// 身上被南邊的物件蓋到了嗎（正南那格比一格高的都算——有些牆畫的比登記的圖高；其餘照物件圖的外框算）
function vbCover(p) {
  const L = p[0] * 16 + 2, T = p[1] * 16 - 3, B = T + 16, cx = Math.floor(p[0]), y0 = Math.ceil(p[1] - .001) + 1;
  for (let y = y0; y < Math.min(MH, y0 + 6); y++) for (let x = Math.max(0, cx - 5); x < Math.min(MW, cx + 6); x++) {
    const o = OB[K(x, y)]; if (!o || o === O.WIDE || o === O.BLOCK) continue;
    const s = wallish(o) || o <= O.WALL_R || o === O.DWALL ? null : OBJSPR[o];
    if (y === y0 && Math.abs(x - p[0]) < .7 && (!s || s.oy < 0)) return true;
    if (!s) continue;
    const im = s.v[0][0], l = x * 16 + s.ox, t = y * 16 + s.oy;
    if (Math.min(l + im.width, L + 12) - Math.max(l, L) >= 4 && Math.min(t + im.height, B) - t >= 4) return true;
  }
  return false;
}
// 每個先畫在一張小的空圖上，再淡淡疊回去：drawEnt 裡面會自己改透明度，直接調 vg.globalAlpha 沒有用
function vbGhost(L, now, a) {
  if (!VB_C) [VB_C, VB_G] = mkc(80, 92);   // 頭上的記號、放大的王都包得進去
  for (const [e, p] of L) {
    const x = Math.round(p[0] * 16 - camx) - 32, y = Math.round(p[1] * 16 - camy) - 60, g = vg;
    VB_G.clearRect(0, 0, 80, 92); VB_G.save(); VB_G.translate(-x, -y); vg = VB_G;
    try { drawEnt(e, p, now); } finally { vg = g; VB_G.restore(); }
    vg.globalAlpha = a; vg.drawImage(VB_C, x, y); vg.globalAlpha = 1;
  }
}
function vbGhosts(now) {
  let fight = false; const dim = [], near = [];
  for (const e of S.ents) {
    if (e.k !== 'mon' || e.dead) continue;
    const an = ANIM.get(e.id); if (an && an.type !== 'move') VB_HIT.set(e, now);
    const hot = !!e.aw && (mdist(e, P) <= 1 || now - (VB_HIT.get(e) || -1e9) < VB.HOLD); fight = fight || hot;
    const p = rpos(e, now), sx = p[0] * 16 - camx, sy = p[1] * 16 - camy;
    if (sx > -16 && sy > -16 && sx < VW && sy < VH + 16 && vbCover(p) && seeVis(e)) (hot ? near : dim).push([e, p]);
  }
  const pp = rpos(P, now), ox = Math.round(pp[0]), oy = Math.ceil(pp[1] - .001) + 1;
  // 沒在打、正下方有東西：玩家照原本 render.js 那一筆畫
  const me = vbCover(pp) && (fight || !(inb(ox, oy) && OB[K(ox, oy)])); if (me) (fight ? near : dim).push([P, pp]);
  vbGhost(dim, now, VB.DIM); vbGhost(near, now, VB.FIGHT); return me;
}
function vbHud(now) {
  const [x, y, ts] = placeAt(P, now), near = !window.VB_OFF && x + ts > app.clientWidth - 240, a = near && app.getBoundingClientRect();
  for (const el of [gnowEl, $('qhud')]) {
    let v = '';
    if (near && !el.hidden && el.offsetHeight) { const r = el.getBoundingClientRect(); if (x < r.right - a.left && r.left - a.left < x + ts && y - ts * .3 < r.bottom - a.top && r.top - a.top < y + ts) v = String(VB.HUD); }
    if (el.style.opacity !== v) el.style.opacity = v;
  }
}
// 字框（這一格畫好的 [左, 上, 右, 下]，也有 act.js 的泡泡）擋在數字要飄的路上：整條路往上移到字框上緣；頂到畫面上緣就不移（照舊往旁邊讓）。y 是第一道的起點：同一個人的好幾行一起抬，不會擠到一起。同一個數字只往上、不往回跳
function vbFloatUp(f, boxes, x, y, w, fs, rise) {
  for (const r of boxes) if (x - w / 2 < r[2] && r[0] < x + w / 2 && y - (f.vb || 0) + fs * .3 > r[1] && y - (f.vb || 0) - rise - fs < r[3] && r[1] - rise > fs) f.vb = y - r[1] + fs * .3;
  return f.vb || 0;
}

/* ---------- 流血、中毒的小圖示：跟著火、濕那幾個同一套（art_elem.js elIco） ---------- */
EL_ICO_ROWS.bleed = [['...r....', '...rr...', '..rrr...', '..rrrr..', '.rwrrrd.', '.rwrrrd.', '.rrrrdd.', '..dddd..'], { r: '#ee4a44', d: '#a8243a', w: '#ffd0c8' }];
EL_ICO_ROWS.poison = [['......gg', '.gg...gg', '.gg.....', '..gggg..', '.gwwggg.', '.gwgggd.', '.gggggd.', '..gddd..'], { g: '#8fe05a', d: '#4a9a3a', w: '#f4ffe0' }];
{ const T0 = combatTags; combatTags = function () {
  let t = T0(); for (const [k, n] of [['bleed', '流血'], ['poison', '中毒']]) t = t.replace(`>${n} `, `><img src="${elIcoURL(k)}" alt="" style="width:14px;height:14px;vertical-align:-2px;image-rendering:pixelated">${n} `); return t;
}; }
