'use strict';
/* V2-RB 看得懂人與地圖：腳下的敵意圈、名牌、小地圖的建築用途。
 * 敵意圈不另立規則，照現有的判斷收成 threatOf(e)：
 *   紅＝會主動動手：野外的敵人（isHostile：e.k 'mon'）、正在打你的（e.st 'h'）、拒捕或死罪時的差役（law.js guardTurn 的動手條件）。
 *     盯上你（e.aw、e.st 'h'）：粗圈、一明一暗、頭上紅「！」；還沒發現你：細圈（可以繞、可以偷襲）。
 *   黃＝有條件才動手／上前：差役看到你會盤查、罰款、拿人（law.js guardMode）、背著麻布袋時會盤查的差役與兵（sack.js sackKind 'law'），
 *     祭窟口坐著的巫祝（dun_abyss.js jkCalm：惹了才動手）。正朝你來的（e._law、e._skGo）一樣加粗。
 *   一般鎮民、同伴、孩子、屍體、倒地的沒有圈；鬥坑、大會裡互打的不算。
 * 名牌：腳下寫名字與職位（eName、eRole）；三檔設定存 localStorage「shanhailu2.see」；按住 Alt 顯示畫面上所有人的名牌。
 * 給別人用：threatOf(e) → null 或 { lv: 'red'|'yellow', on: 盯上了沒, why: 說明的一句 }；seeVis(e)：玩家現在看不看得到這個人（暗處不洩漏）。 */

const SEE_KEY = 'shanhailu2.see';
const SEE_OPT = ['全部常開', '名字常開・職位靠近才顯示', '關'], SEE_NEAR = 6, SEE_MAX = 8;
let SEEO = null, SEE_ALL = false;
function seeOpt() { if (!SEEO) { let o = null; try { o = JSON.parse(localStorage.getItem(SEE_KEY)); } catch (e) { o = null; } SEEO = Object.assign({ tag: 1 }, o || {}); } return SEEO; }
function seeSet(n) { seeOpt().tag = n; try { localStorage.setItem(SEE_KEY, JSON.stringify(SEEO)); } catch (e) { /* 存不了就只在這一頁有效 */ } }

/* ---------- 敵意 ---------- */
const GUARD_WHY = { check: '看到你會上前盤查', fine: '看到你會上前要罰金', arrest: '看到你會上前拿人' };
function threatOf(e) {
  if (!e || e === P || e.dead || e.down || e.follow || e.gone) return null;
  if (e.k === 'mon') {
    if ((e.pitB !== undefined && !e.pitMe) || e.tnB !== undefined || (e.tnMe && !e.aw)) return null;   // 鬥坑、大會裡跟別人打的
    if (typeof jkCalm === 'function' && jkCalm(e)) return { lv: 'yellow', on: false, why: '惹了才動手' };
    return e.aw ? { lv: 'red', on: true, why: '已經盯上你' } : { lv: 'red', on: false, why: '會主動攻擊你（還沒發現你）' };
  }
  if (e.st === 'h') return { lv: 'red', on: true, why: '已經盯上你' };
  if (e.k !== 'npc' || e.st === 's' || isKid(e)) return null;
  const d = DEF[e.def];
  if (d.guard && !P._away) {
    const s = lawSt(); if (s.case) return null;
    if (s.resist || (P.wanted || 0) >= 4) return { lv: 'red', on: false, why: '看到你就會動手' };
    const mode = jurHere() === 'wang' || e._law ? guardMode(e) : null;
    if (mode) return { lv: 'yellow', on: !!e._law, why: e._law ? '正朝你來' + GUARD_WHY[mode].slice(6) : GUARD_WHY[mode] };
  }
  if (typeof sackVisible === 'function' && sackVisible() && !e.sk && !(e._skOK > S.t) && sackKind(e) === 'law') return { lv: 'yellow', on: !!e._skGo, why: e._skGo ? '正朝你來盤查麻布袋' : '看到麻布袋會上前盤查' };
  return null;
}
// 玩家看不看得到：地城照視野；戶外白天起霧只到霧裡看得清楚的距離（fog.js xeSight），夜裡照野獸察覺的距離（beast.js seeRange）與身上的燈
function seeVis(e) {
  if (!outdoors()) return !!VIS[K(e.x, e.y)];
  if (nightAlpha() < .3) return Math.hypot(e.x - P.x, e.y - P.y) <= xeSight();
  return mdist(e, P) <= Math.max(seeRange(), 3 + lightVal()) && los(P.x, P.y, e.x, e.y);
}

/* ---------- 腳下的圈（render.js drawEnt 叫；畫在人底下、影子之前） ---------- */
const RINGC = {};
function ringSpr(col, thick) {
  const key = col + thick; if (RINGC[key]) return RINGC[key];
  const [c, g] = mkc(22, 10); g.fillStyle = col;
  for (let y = 0; y < 10; y++) for (let x = 0; x < 22; x++) {   // 橢圓環：外 10.6×4.6、往內 thick 像素
    const o = ((x - 10.5) / 10.6) ** 2 + ((y - 4.5) / 4.6) ** 2, i = ((x - 10.5) / (10.6 - thick)) ** 2 + ((y - 4.5) / (4.6 - thick * .75)) ** 2;
    if (o <= 1 && i > 1) g.fillRect(x, y, 1, 1);
  }
  return (RINGC[key] = c);
}
const RING_COL = { red: '#ff4a3a', yellow: '#f2c94d' };
function seeRing(e, sx, sy, now) {
  const t = threatOf(e); if (!t || !seeVis(e)) return;
  const a = t.on ? .5 + .5 * Math.abs(Math.sin(now / 240)) : .85;
  vg.globalAlpha = t.on ? .75 : .55; vg.drawImage(ringSpr('#0d141a', t.on ? 3 : 2), sx - 3, sy + 9);   // 深色襯底，壓在淺色地上也看得到
  vg.globalAlpha = a; vg.drawImage(ringSpr(RING_COL[t.lv], t.on ? 2 : 1), sx - 3, sy + 9); vg.globalAlpha = 1;
}
// 盯上你的野獸頭上紅「！」（人的「！」act.js、render.js 已經畫了）；擺在意圖記號的右邊
function seeBang(e, sx, dy, now) {
  if (!e.aw || !seeVis(e)) return; const t = threatOf(e); if (!t || !t.on) return;
  const c = ((now / 260) | 0) % 2 ? '#ffd2c4' : '#ff4a3a', x = sx + 13, y = dy - 8;
  R(vg, '#0d141a', x - 1, y - 1, 4, 8); R(vg, c, x, y, 2, 4); R(vg, c, x, y + 5, 2, 1);
}

/* ---------- 名牌（render.js draw 叫，畫在放大後的畫面上） ---------- */
const TAGC = new Map();
function tagText(e, far) {
  const n = eName(e) || '';
  if (e.k !== 'npc') return [n, e.yp ? ypSub(e) : ''];   // 野獸與敵人：名字就好
  const r = eRole(e) || '鎮民';
  if (n && n !== r) return [n, far ? '' : r];   // 身分那一行靠近才出
  if (!SEE_ALL) return [r, ''];
  return /^(路人|鎮民|村民|看貨的|路倒的人)$/.test(r) ? [lookDesc(e), ''] : [r, lookDesc(e)];   // 叫不出名字的：按住 Alt 寫他的樣子（art_bust.js）
}
function tagSpr(name, sub, col) {
  const key = name + '|' + sub + '|' + col + '|' + dpr; let c = TAGC.get(key); if (c) return c;
  if (TAGC.size > 300) TAGC.clear();
  const f1 = Math.round(13 * dpr), f2 = Math.round(11 * dpr), pad = Math.round(4 * dpr), g0 = mkc(1, 1)[1];
  g0.font = `700 ${f1}px ${FONT}`; const w1 = g0.measureText(name).width; g0.font = `${f2}px ${FONT}`; const w2 = sub ? g0.measureText(sub).width : 0;
  const w = Math.ceil(Math.max(w1, w2) + pad * 2), h = Math.ceil(f1 + (sub ? f2 + 2 * dpr : 0) + pad * 1.2);
  let g; [c, g] = mkc(w, h);
  g.fillStyle = 'rgba(9,14,18,.78)'; g.fillRect(0, 0, w, h); g.fillStyle = col; g.fillRect(0, 0, w, Math.max(1, Math.round(dpr)));   // 上緣一道顏色：紅、黃、一般
  g.textAlign = 'center'; g.textBaseline = 'top'; g.lineJoin = 'round'; g.lineWidth = 2 * dpr; g.strokeStyle = '#0d141a';
  g.font = `700 ${f1}px ${FONT}`; g.strokeText(name, w / 2, pad * .6); g.fillStyle = col; g.fillText(name, w / 2, pad * .6);
  if (sub) { g.font = `${f2}px ${FONT}`; g.strokeText(sub, w / 2, pad * .6 + f1 + dpr); g.fillStyle = '#b9c3c4'; g.fillText(sub, w / 2, pad * .6 + f1 + dpr); }
  TAGC.set(key, c); return c;
}
const SEE_GENERIC = /^(路人|鎮民|村民|看貨的|路倒的人)$/;
const seeNameless = (e) => e.k === 'npc' && SEE_GENERIC.test(eName(e) || eRole(e) || '鎮民');
const seeFocus = (e) => { const f = P.face || [P.fx || 1, 0]; return (e.x === P.x + f[0] && e.y === P.y + f[1]) || (!!hover && e.x === hover[0] && e.y === hover[1]); };
// 這一格要畫哪些名牌：Alt 全部（連牲畜）；全部常開＝畫面上看得到的人與敵人；預設＝畫面上有名字的人（身分 6 格內才出；叫不出名字的路人只掛面前的、指著的），敵人 6 格內最近的 8 個；關＝不畫
function tagList() {
  const opt = seeOpt().tag; if (!SEE_ALL && opt === 2) return [];
  const x0 = camx / 16 - 1, x1 = (camx + VW) / 16, y0 = camy / 16 - 1, y1 = (camy + VH) / 16, out = [];
  for (const e of S.ents) {
    if (e.dead || e === P || (e.k === 'ani' && !SEE_ALL) || e.x < x0 || e.x > x1 || e.y < y0 || e.y > y1) continue;
    const d = mdist(e, P); if (!SEE_ALL && opt === 1 && d > SEE_NEAR && e.k !== 'npc') continue;
    if (HEAD && HEAD.e === e) continue;   // 頭上的按鈕開著（可能擺到腳下）：讓開
    if (SAYS.some(s => s.at === e)) continue;   // 正在說話：泡泡優先
    if (!seeVis(e)) continue;
    if (!SEE_ALL && opt === 1 && seeNameless(e) && !seeFocus(e)) continue;   // 叫不出名字的路人：只掛面前的、滑鼠指著的（7D）
    out.push([d, e]);
  }
  out.sort((a, b) => a[0] - b[0]);
  let mon = 0; return out.filter(o => SEE_ALL || opt === 0 || o[1].k === 'npc' || ++mon <= SEE_MAX).slice(0, 60).map(o => o[1]);
}
// 低的招牌與幌子（art_furn3.js、art_goods2.js 畫的時候登記，畫面像素）：名牌往旁邊讓，讓不開才往下
let TAG_KEEP = [];
const tagKeep = (x, y, w, h) => { if (TAG_KEEP.length < 200) TAG_KEEP.push([x, y, w, h]); };
let TAG_SHOWN = [], TAG_RECTS = [];   // 上一格畫了誰（測試用）：[名字, 職位]；名牌佔的框（art_ore.js 鎬子記號避開）
function seeTags(now) {
  const keep = TAG_KEEP.map(r => r.map(n => n * zoom)); TAG_KEEP = [];
  TAG_SHOWN = []; TAG_RECTS = []; if (!S || S.over) return;
  const placed = TAG_RECTS;
  // 人擠的時候（V2-O2）：撞到別人的名牌先收掉身分那一行，再往下讓一次，還是疊到就不掛（近的先掛；盯著你的、面前與指著的照掛）
  for (const e of tagList()) {
    const far = !SEE_ALL && seeOpt().tag === 1 && mdist(e, P) > SEE_NEAR;
    let [n, sub] = tagText(e, far); const t = threatOf(e), col = e.yp ? YP_COL[e.yp.length] : t ? (t.lv === 'red' ? '#ff8a7a' : '#f2c94d') : e.follow ? '#8fd07f' : '#efe6cf'; let c = tagSpr(n, sub, col);
    const p = rpos(e, now), cx = Math.round((p[0] * 16 + 8 - camx) * zoom), top = Math.round((p[1] * 16 + 19 - camy) * zoom);
    if (sub && !SEE_ALL && !seeFocus(e) && placed.some(r => cx - c.width / 2 < r[0] + r[2] && r[0] < cx + c.width / 2 && top < r[1] + r[3] && r[1] < top + c.height)) { sub = ''; c = tagSpr(n, sub, col); }
    let y = top, ok = false, L = clamp(cx - c.width / 2, 2, cv.width - c.width - 2);   // 貼著畫面左右邊的：整張收進畫面，不切字（7D）
    const on = (l) => keep.find(r => l < r[0] + r[2] && r[0] < l + c.width && y < r[1] + r[3] && r[1] < y + c.height), sg = on(L);
    if (sg) { const a = [sg[0] + sg[2] + 1, sg[0] - c.width - 1].filter(l => l > 1 && l + c.width < cv.width - 1 && Math.abs(l - L) < 26 * zoom && !on(l)).sort((p, q) => Math.abs(p - L) - Math.abs(q - L)); if (a.length) L = a[0]; }
    for (let i = 0; i < (SEE_ALL ? 3 : 2) && !ok; i++) {   // 撞到先放的：往下挪一格名牌；按住 Alt 挪兩次，還撞就疊在原處、畫淡一點（近的先放、畫得清楚）
      const hit = placed.concat(keep).find(r => L < r[0] + r[2] && r[0] < L + c.width && y < r[1] + r[3] && r[1] < y + c.height);
      if (!hit) ok = true; else y = hit[1] + hit[3] + 1;
    }
    if (!ok && !SEE_ALL && !t && !seeFocus(e)) continue;
    if (!ok && !sg) y = top;
    if (y > cv.height) continue;
    if (ok) placed.push([L, y, c.width, c.height]);
    ctx.globalAlpha = ok ? 1 : .35; ctx.drawImage(c, Math.round(L), y); ctx.globalAlpha = 1; TAG_SHOWN.push([n, sub]);
  }
}
addEventListener('keydown', (ev) => { if (ev.key === 'Alt') { ev.preventDefault(); SEE_ALL = true; } });
addEventListener('keyup', (ev) => { if (ev.key === 'Alt') { ev.preventDefault(); SEE_ALL = false; } });
addEventListener('blur', () => { SEE_ALL = false; });

/* ---------- 滑鼠說明的第一行（input.js tipText 叫） ---------- */
function seeTip(e) {
  const t = threatOf(e); if (!t || !seeVis(e)) return '';
  return `<b style="color:${t.lv === 'red' ? '#ff7a6b' : '#f2c94d'}">${t.lv === 'red' ? '●' : '○'} ${esc(t.why)}</b>\n`;
}

/* ---------- 小地圖的建築用途 ---------- */
// 建築代號 → [小地圖上的字, 用途]；字是空的（住家）不畫，滑鼠停上去照樣寫名字
const BUSE = {
  hy_market: ['市', '買賣雜貨、收購、鑑定'], hy_board: ['衙', '委託榜、繳罰金與自首、牢房'], hy_inn: ['棧', '住宿、吃飯、打聽傳聞'], hy_shrine: ['廟', '治傷、奉獻、符紙'],
  hy_smith: ['鐵', '打造、修兵器、買兵器'], hy_apoth: ['藥', '買藥、收藥草、煉藥'], hy_leather: ['皮', '收獸皮、樹皮，做皮件'],
  dy_camp: ['營', '守關兵的營房、牢房'], dy_inn: ['棧', '住宿、吃飯、打聽傳聞'], dy_tower: ['衙', '繳罰金與自首、捐、城況'], dy_market: ['市', '買賣雜貨、收購、鑑定'],
  dy_smith: ['鐵', '打造、修兵器、買兵器'], dy_board: ['募', '委託榜、破曉營從軍'], dy_store: ['倉', '關上的軍倉'], dy_dice: ['賭', '湊廿一、搖錢匣（鬼市的夜裡開門）'],
  dy_pit: ['鬥', '看鬥、押注、下場（鬼市的夜裡開門）'], dy_yahang: ['牙', '牙行：人路的買賣'], dy_jihun: ['寄', '門還鎖著'], dy_jiuwei: ['樓', '九尾樓'],
  zx_jail: ['牢', '鎮西的大牢'], zx_fu: ['府', '鎮西將軍府'], zx_granary: ['糧', '買賣糧食'], zx_bar1: ['營', '白虎營的營房'], zx_bar2: ['營', '白虎營的營房'], zx_bar3: ['營', '白虎營的營房'],
  zx_inn: ['棧', '住宿、吃飯、打聽傳聞'], zx_market: ['市', '買賣雜貨、收購、鑑定'], zx_apoth: ['藥', '懸壺會總社：買藥、收藥草'], zx_post: ['驛', '驛站、乘黃車'],
  zx_forge: ['鐵', '洪爐會總坊：打造、修兵器'], zx_shrine: ['廟', '上香、祈福'], zx_yizhuang: ['義', '停靈、守墓']
};
const BUSE_COL = { 市: '#f2c94d', 棧: '#f2c94d', 鐵: '#f2c94d', 藥: '#9fe08a', 皮: '#f2c94d', 糧: '#f2c94d', 衙: '#7fb8ff', 營: '#7fb8ff', 牢: '#7fb8ff', 府: '#7fb8ff', 募: '#7fb8ff', 廟: '#ffb0d0', 義: '#ffb0d0', 驛: '#efe6cf', 倉: '#efe6cf' };
function bldUse(b) { const u = BUSE[b.id]; return u ? u[1] : /棚|民居/.test(b.n) ? '住家' : ''; }
const bldTip = (b) => b.n + (bldUse(b) ? '：' + bldUse(b) : '');
function bldAtTile(x, y) { for (const b of BLD) if (bldOn(b) && x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) return b; return null; }
// 小地圖上標的字：[字, 小地圖格 x, y, 建築]（測試與畫都用）
// 看過的礦是 ['礦', x, y, null, 顏色]，畫成小色點（art_ore.js oreMiniDots）
function miniMarks() { return (outdoors() ? BLD.filter(b => bldOn(b) && BUSE[b.id]).map(b => [BUSE[b.id][0], b.x + b.w / 2, b.y + b.h / 2, b]) : []).concat(oreMiniDots().map(([x, y, c]) => ['礦', x + .5, y + .5, null, c])); }
let MINILAB = null;
function drawMiniLab() {
  if (!MINILAB) { MINILAB = document.createElement('canvas'); MINILAB.id = 'minilab'; MINILAB.style.cssText = 'position:absolute;pointer-events:none;image-rendering:auto'; mini.parentNode.appendChild(MINILAB); }
  const L = MINILAB, w = mini.clientWidth, h = mini.clientHeight; L.style.display = w ? 'block' : 'none'; if (!w) return;
  L.style.left = mini.offsetLeft + 'px'; L.style.top = mini.offsetTop + 'px'; L.style.width = w + 'px'; L.style.height = h + 'px';
  const W = Math.round(w * dpr), H = Math.round(h * dpr); if (L.width !== W || L.height !== H) { L.width = W; L.height = H; }
  const g = L.getContext('2d'), f = Math.round(10 * dpr), sx = W / mini.width, sy = H / mini.height;
  g.clearRect(0, 0, W, H); g.font = `700 ${f}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const placed = [];
  for (const [t, x, y, , dot] of miniMarks()) {
    if (dot) { const r = Math.max(1.5, 1.5 * dpr), cx = Math.round(x * sx), cy = Math.round(y * sy); g.fillStyle = '#0d141a'; g.fillRect(cx - r - 1, cy - r - 1, r * 2 + 2, r * 2 + 2); g.fillStyle = dot; g.fillRect(cx - r, cy - r, r * 2, r * 2); continue; }
    const r = Math.round(f * .62), cy = Math.round(y * sy); let cx = Math.round(x * sx);
    for (let i = 0; i < 3 && placed.some(q => Math.abs(q[0] - cx) < r * 2 && Math.abs(q[1] - cy) < r * 2); i++) cx += r;   // 太擠的往右挪半格
    placed.push([cx, cy]);
    g.fillStyle = 'rgba(9,14,18,.82)'; g.fillRect(cx - r, cy - r, r * 2, r * 2);
    g.fillStyle = BUSE_COL[t] || '#c79bff'; g.fillText(t, cx, cy + dpr * .5);
  }
}
{ const BM0 = buildMini; buildMini = function () { BM0(); if (S) drawMiniLab(); }; }
let ORE_MSIG = '';   // 礦的色點變了（看到新的、挖掉了）才重畫字層
{ const DM0 = drawMini; drawMini = function () { DM0(); const s = oreMiniDots().join(); if (s !== ORE_MSIG) { ORE_MSIG = s; drawMiniLab(); } }; }
addEventListener('resize', () => { if (S && MINI_BASE) drawMiniLab(); });
mini.addEventListener('pointermove', (ev) => {
  if (!S || PANEL) return;
  const x = Math.floor(ev.offsetX / mini.clientWidth * mini.width), y = Math.floor(ev.offsetY / mini.clientHeight * mini.height), b = outdoors() ? bldAtTile(x, y) : null;
  if (!b) { tipEl.style.display = 'none'; return; }
  tipEl.innerHTML = esc(bldTip(b)) + '\n<small>點一下打開大地圖（M）</small>'; tipEl.style.display = 'block';
  const r = app.getBoundingClientRect(); tipEl.style.left = Math.max(8, ev.clientX - r.left - tipEl.offsetWidth - 12) + 'px'; tipEl.style.top = (ev.clientY - r.top + 14) + 'px';
});
mini.addEventListener('pointerleave', () => { tipEl.style.display = 'none'; });

/* ---------- 說明面板：圖例與名牌的設定 ---------- */
function seeHelpHTML() {
  const o = seeOpt().tag, legend = [...new Set(Object.values(BUSE).map(u => u[0]))].map(t => `<b style="color:${BUSE_COL[t] || '#c79bff'}">${t}</b>`).join(' ');
  return kv([['紅圈', '會主動攻擊你：野獸、流寇、拒捕或死罪時的差役。細圈＝還沒發現你（可以繞開、偷襲）；粗圈閃、頭上紅「！」＝已經盯上你'],
    ['黃圈', '有條件才上前：身上有案時的差役（盤查、罰金、拿人）、背著麻布袋時的差役與兵、坐著的巫祝（惹了才動手）'],
    ['名牌', '人腳下一直寫著名字，走近才多一行身分；叫不出名字的路人只在面前、滑鼠指著時才掛。按住 Alt 看畫面上所有人（連牲畜）的名牌'],
    ['小地圖', `看過、今天還能挖的礦是小色點（<b style="color:${ORE_PAL.fe.dot}">鐵</b> <b style="color:${ORE_PAL.cu.dot}">銅</b> <b style="color:${ORE_PAL.xs.dot}">玄石</b>）；礦頭上的鎬子＝撞兩下就挖，灰的是沒帶礦鎬。建築標用途：${legend}。滑鼠停上去看全名，點一下開大地圖`]])
    + `<div class="gopts">${SEE_OPT.map((t, i) => `<button class="opt${i === o ? ' on' : ''}" type="button" data-act="seetag" data-arg="${i}"><span>名牌：${t}</span></button>`).join('')}</div>`;
}
{ const HP0 = helpPages; helpPages = function () { const p = HP0(); p.push(['看人與地圖', seeHelpHTML()]); return p; }; }
HELP_GROUP[0].push('看人與地圖'); HELP_LEAD['看人與地圖'] = '腳下的紅圈黃圈、名牌、小地圖的字；名牌顯示在這頁切換。';
HELP_ON.seetag = (n) => seeSet(+n);
