'use strict';
/* V2-UA 互動與回饋：人頭上的按鈕、物件旁的小選單、說明與對話泡泡、跑條、目擊的眼睛與反應記號、拿到東西的飄字、F 互動。
 * 規則都不在這裡：對人的選項照 panel_talk.js talkOpts、動作照原本的函式（gather.js、hand.js、game.js…），這裡只管怎麼進去、動手時怎麼演。 */

document.head.insertAdjacentHTML('beforeend', `<style>
#onmap { position: absolute; inset: 0; pointer-events: none; z-index: 4; }
#onmap > * { position: absolute; left: 0; top: 0; }
.hm { display: flex; flex-direction: column; align-items: center; gap: 4px; }
.hm.below { flex-direction: column-reverse; }
.hm .row { display: flex; gap: 4px; pointer-events: auto; }
.hb { position: relative; height: 34px; padding: 0 9px 0 6px; display: flex; align-items: center; gap: 4px; background: rgba(23, 37, 46, .96); border: 2px solid #070b0e; box-shadow: inset 0 0 0 1px var(--line), 2px 2px 0 rgba(0, 0, 0, .4); font: 700 14px/1 var(--f-story); white-space: nowrap; }
.hb img { width: 20px; height: 20px; image-rendering: pixelated; }
.hb kbd { position: absolute; left: -4px; top: -8px; min-width: 15px; padding: 0 2px; font: 700 10px/14px var(--f-ui); text-align: center; color: var(--ink); background: var(--muted); }
.hb:hover:not(:disabled), .hb.on { box-shadow: inset 0 0 0 1px var(--accent), 2px 2px 0 rgba(0, 0, 0, .4); }
.hb:hover:not(:disabled) kbd, .hb.on kbd { background: var(--accent); }
.hb.on { background: #3a2547; }
.hb.crime { color: var(--crime); } .hb.danger { color: #ffb3a8; } .hb:disabled { opacity: .45; cursor: not-allowed; }
.hm .tl { position: absolute; bottom: 100%; margin-bottom: 4px; padding: 2px 8px; font: 12.5px/1.5 var(--f-ui); color: var(--paper); background: rgba(9, 14, 18, .92); box-shadow: 0 0 0 1px var(--accent); white-space: nowrap; }
.hm .tl:empty { display: none; }
.hm.below .tl { bottom: auto; top: 100%; margin: 4px 0 0; }
.om { display: grid; gap: 3px; width: max-content; min-width: 150px; max-width: 250px; padding: 6px; pointer-events: auto; background: rgba(23, 37, 46, .96); border: 2px solid #070b0e; box-shadow: inset 0 0 0 1px var(--line), 3px 3px 0 rgba(0, 0, 0, .4); }
.om h3 { margin: 0; font: 700 14px/1.3 var(--f-story); color: var(--accent); }
.om p { margin: 0 0 2px; font: 12px/1.45 var(--f-ui); color: var(--muted); white-space: pre-line; }
.om .opt { min-height: 30px; padding: 3px 8px; gap: 7px; font-size: 14px; }
.om .opt kbd { width: 16px; height: 16px; font-size: 10px; }
.bub { width: max-content; max-width: 260px; padding: 4px 10px; font: 14px/1.5 var(--f-story); color: var(--paper); background: rgba(9, 14, 18, .92); box-shadow: 0 0 0 1px var(--line); white-space: pre-line; }
.bub.npc { color: var(--npc); }
@media (prefers-reduced-motion: reduce) { .hb { transition: none; } }
</style>`);
const onmap = document.createElement('div'); onmap.id = 'onmap'; app.insertBefore(onmap, modal);
const hmEl = document.createElement('div'); onmap.appendChild(hmEl);

let HEAD = null;     // 頭上的按鈕或物件旁的小選單（同時只有一組）：{ kind: 'ent'|'obj', e, at, px, py, … }
let ACT = null;      // 跑條中：{ t0, dur, label, done, crime }
let ACT_AT = null;   // 正在撞的物件格（小選單、泡泡貼在它旁邊）
let PICKDIR = 0;     // F 身邊有好幾樣：等玩家按方向
let noHold = false;  // 撞到東西後，按住的方向鍵不再連發，要放開再按
let CRIMES = null;   // 跑條這一手裡發生的罪（DEED_HOOKS 記下，跑完看有沒有人注意到）
const SAYS = [];

/* ---------- 位置：地圖格 → 畫面上的 CSS px（跟著鏡頭與縮放） ---------- */
function scrOf(x, y) { const s = zoom / dpr; return [(x * 16 - camx) * s, (y * 16 - camy) * s, 16 * s]; }
function stopHold() { held = null; noHold = true; auto = null; }

/* ---------- 頭上的按鈕（人）與物件旁的小選單 ---------- */
// 每個動作的圖示（舊版 SHL_ICONS）與一兩個字；沒列的用選項原本的字
const HB = {
  talk: ['ui_talk', '交談'], trade: ['ui_coin', '買賣'], diag: ['pot_zx', '看診'], wash: ['dregs', '洗貨'], toll: ['w_saber', '劫道'],
  rumor: ['ui_rumor', '傳聞'], room: ['bedroll', '住宿'], soup: ['soup_qh', '熱湯'], fu: ['huangzhi', '請符'], heal: ['pot_hp', '治療'],
  donate: ['incense', '奉獻'], zhu: ['scroll', '學祝'], guild: ['ui_rep', '行會'], hire: ['w_blade', '僱用'], dismiss: ['a_retreat', '解約'],
  alms: ['bread', '施捨'], song: ['ui_explore', '點歌'], law: ['dogtag', '鎮衙'], gift: ['parcel', '送禮'], pet: ['meat', '撫摸'], wake: ['ui_fat', '叫醒'],
  crime: ['o_dagger', '下手'], steal: ['bag', '扒竊'], threat: ['w_axe', '威嚇'], attack: ['a_attack', '動手'], drug: ['cf_jiu_mi', '下藥'], back: ['a_retreat', '收手'],
  tea: ['tea', '喝茶'], nap: ['bedroll', '小睡'], lodge: ['bedroll', '借宿'], tide: ['ui_rumor', '獸潮'], coach: ['n_station', '乘車'],   // 驛站茶攤、關樓、乘黃車（map_guandao.js）
  search: ['bag', '搜身'], knock: ['w_hammer', '打昏'], kill: ['t_execute', '殺'], walk: ['a_retreat', '走開']
};
const untag = (s) => String(s || '').replace(/<[^>]+>/g, '');
function headOpen(def) {
  def.px = P.x; def.py = P.y; def.sub = def.sub || 0; HEAD = def; PICKDIR = 0; stopHold(); tipEl.style.display = 'none'; headRender();
}
function headClose() { HEAD = null; hmEl.innerHTML = ''; hmEl.className = ''; }
function headRows() { return HEAD.kind === 'obj' ? [HEAD.opts] : HEAD.rows(); }
function headRender() {
  if (!HEAD) return headClose();
  if (HEAD.kind === 'obj') {
    hmEl.className = 'om';
    hmEl.innerHTML = `<h3>${esc(HEAD.title)}</h3>${HEAD.text ? `<p>${esc(HEAD.text)}</p>` : ''}`
      + HEAD.opts.map((o, i) => `<button class="opt${o.cls ? ' ' + o.cls : ''}" type="button" data-act="c" data-arg="${i}"${o.dis ? ' disabled' : ''}><kbd>${i + 1}</kbd><span>${esc(o.label)}</span></button>`).join('');
    return;
  }
  const rows = headRows(), last = rows.length - 1;
  hmEl.className = 'hm';
  hmEl.innerHTML = `${HEAD.line ? `<div class="bub npc">${esc(HEAD.line)}</div>` : ''}<div class="tl"></div>`
    + rows.slice().reverse().map((r, ri) => `<div class="row">${r.map((o, i) => {
      const [ic, w] = HB[o.act] || ['ui_talk', o.label], on = (o.act === 'crime' && HEAD.sub) || (o.act === 'attack' && HEAD.atk && last - ri === last);
      const tip = untag(o.label) + (o.extra ? '・' + untag(o.extra) : '');
      return `<button class="hb ${o.cls || ''}${on ? ' on' : ''}" type="button" data-act="${o.act}"${o.arg !== undefined ? ` data-arg="${o.arg}"` : ''} data-tip="${esc(tip)}"${o.dis ? ' disabled' : ''}>${last - ri === last && i < 9 ? `<kbd>${i + 1}</kbd>` : ''}<img src="${icoURL(ic)}" alt="">${o.label.length <= 2 ? o.label : w}</button>`;
    }).join('')}</div>`).join('');
}
// 按下一顆：照原本面板的 on 處理；之後人走開或不能再互動就收起來
function headDo(act, arg) {
  const h0 = HEAD; if (!h0) return;
  if (h0.kind === 'obj') { const o = h0.opts[+arg]; if (!o || o.dis) return; headClose(); if (o.fn) o.fn(); return; }
  const f = h0.on[act]; if (f) f.call(h0, arg);
  if (HEAD === h0) { if (!validEnt(h0.e)) headClose(); else headRender(); }
}
hmEl.addEventListener('click', (ev) => { const b = ev.target.closest('[data-act]'); if (!b || b.disabled) return; b.blur(); headDo(b.dataset.act, b.dataset.arg); });
hmEl.addEventListener('mouseover', (ev) => { const b = ev.target.closest('.hb'), tl = hmEl.querySelector('.tl'); if (tl) tl.textContent = b ? b.dataset.tip : ''; });
hmEl.addEventListener('mouseleave', () => { const tl = hmEl.querySelector('.tl'); if (tl) tl.textContent = ''; });
// 數字鍵：人是最外面那一排（展開「下手」時是第二排），物件是選單的第幾項
function headKey(n) {
  const r = headRows(), row = r[r.length - 1], o = row[n]; if (!o || o.dis) return;
  headDo(HEAD.kind === 'obj' ? 'c' : o.act, HEAD.kind === 'obj' ? n : o.arg);
}
function headEsc() { if (HEAD.sub) { HEAD.sub = 0; HEAD.atk = 0; headRender(); } else headClose(); }

// UI.choice：有兩個以上選擇的物件（營火、噴水池、香案、陷阱…）在物件旁邊出小選單；沒有動作的「離開」「算了」不列，走開或 Esc 就收
UI.choice = (title, text, opts) => {
  const o = opts.filter(x => x[1]).map(([label, fn]) => ({ label, fn }));
  if (!o.length) return UI.info(title, text);
  headOpen({ kind: 'obj', at: ACT_AT || [P.x, P.y], title, text, opts: o });
};
// 看資訊的（路牌、墓碑）：物件上方的說明泡泡
UI.info = (title, text) => say(ACT_AT || [P.x, P.y], text, { info: 1 });
UI.lockPrompt = (kind, k, L) => {
  const n = countItem('pick'), cur = kind === 'door' ? lockFor(k) : S.cont[k].lock, owned = kind === 'door' || S.cont[k].z >= 0;
  headOpen({ kind: 'obj', at: [k % MW, (k / MW) | 0], crime: owned, title: (kind === 'door' ? '上鎖的門' : '上鎖的箱子') + `（鎖 ${cur} 級）`,
    text: owned ? '撬鎖被人看見是犯罪；失手可能折斷開鎖針。' : '失手可能折斷開鎖針。',
    opts: [{ label: n ? `撬鎖・成功率 ${lockChance(cur)}%` : '撬鎖（沒有開鎖針）', cls: owned ? 'crime' : '', dis: !n, fn: () => pickLock(kind, k) }] });
};

/* ---------- 泡泡 ---------- */
// at：人（跟著走）或 [x, y] 格子。info：看資訊的，人一走開就收
function say(at, text, o) {
  o = o || {}; if (!text) return;
  for (const s of SAYS.slice()) if (s.at === at || (s.at.length && at.length && s.at[0] === at[0] && s.at[1] === at[1])) sayDrop(s);
  const el = document.createElement('div'); el.className = 'bub' + (at.k ? ' npc' : ''); el.textContent = text; onmap.appendChild(el);
  SAYS.push({ at, el, info: o.info, px: P.x, py: P.y, until: performance.now() + (o.ms || 2600 + text.length * (o.info ? 140 : 80)) });
}
function sayDrop(s) { s.el.remove(); SAYS.splice(SAYS.indexOf(s), 1); }

/* ---------- 跑條 ---------- */
// 動手要花的時間：關掉面板與選單，人物頭上一圈慢慢填滿（真實時間照遊戲時間分三檔），期間按移動鍵或 Esc 放棄（不花時間、不擲骰），跑完才呼叫 done（花時間、出結果）。
// o.crime：這是壞事，跑條時看得到你的人頭上有眼睛。測試用：window.ACT_FAST 為真時立刻跑完，回傳 done 的結果
function actRing(mins, label, done, o) {
  o = o || {}; closePanel(); headClose(); stopHold();
  ACT = { t0: performance.now(), dur: mins <= 10 ? 500 : mins <= 60 ? 1000 : 1500, label, done, crime: !!o.crime };
  if (window.ACT_FAST) return actEnd();
}
function actEnd() {
  const a = ACT; ACT = null; CRIMES = [];
  const r = a.done(), cs = CRIMES; CRIMES = null;
  if (cs.length) {   // 這一手有罪：看得見你、卻沒看到的人頭上一個灰色「…」；都沒看到就寫一句
    const saw = new Set(cs.flatMap(c => c.witnesses));
    for (const w of witnesses()) if (!saw.has(w)) markOn(w, 'none', 1400);
    if (!cs.some(c => c.seen) && !/沒有人/.test(lastLog())) log('沒有人注意到。', 'crime');
  }
  return r;
}
function actCancel() { if (!ACT) return; const l = ACT.label; ACT = null; log(`你停了手，沒有${l}。`); }
DEED_HOOKS.push((kind, r) => { if (CRIMES) CRIMES.push(r); });

/* ---------- 頭上的記號：眼睛（誰看得到你）、黃「？」起疑、紅「！」看見了、灰「…」沒注意到 ---------- */
const GLYPH = {
  eye: [['..###..', '.##o##.', '##ooo##', '.##o##.', '..###..'], '#e8e0c8'],
  warn: [['.##.', '.##.', '.##.', '.##.', '....', '.##.'], '#ff4a3a'],
  sus: [['.###.', '#...#', '...#.', '..#..', '.....', '..#..'], '#f2c94d'],
  none: [['#.#.#'], '#a9b3b8']
};
function markOn(e, c, ms) { e._mk = { c, until: performance.now() + (ms || 2600) }; }
function glyph(rows, col, x, y) {
  for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] !== '.') R(vg, '#0d141a', x + i + ox, y + j + oy, 1, 1); });
  rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] !== '.') R(vg, r[i] === 'o' ? '#0d141a' : col, x + i, y + j, 1, 1); });
}
let EYES = null;
// 什麼時候畫眼睛：站在別人上了鎖的屋裡、對人展開了「下手」或對著上鎖的東西、壞事的跑條進行中
function eyesOn() {
  if ((ACT && ACT.crime) || (HEAD && (HEAD.sub || HEAD.crime))) return true;
  const k = K(P.x, P.y), z = ZN[k]; return outdoors() && z >= 0 && GR[k] !== G.FIELD && bldClosed(z);
}
// render.js drawEnt 叫：sx、dy 是人頭頂的畫面位置。差役被叫來或正在找你、喊人去報官的，紅「！」一路帶著
function actMarks(e, sx, dy, now) {
  if (e.k === 'mon' || e.st === 'h') return;
  let g = null;
  if ((e._rep > S.t) || (DEF[e.def].guard && (e._call || e._law))) g = 'warn';
  else if (e._mk && e._mk.until > now) g = e._mk.c;
  else if (EYES && EYES.includes(e)) g = 'eye';
  if (!g) return; const [rows, col] = GLYPH[g];
  glyph(rows, g === 'warn' && ((now / 260) | 0) % 2 ? '#ffd2c4' : col, sx + 8 - (rows[0].length >> 1), dy - rows.length - 3);
}

/* ---------- 每一格（render.js draw 叫） ---------- */
let SAY_RECTS = [];   // 上一格放好的泡泡（畫面 CSS px：x, y, 寬, 高）
function actPre(now) {
  if (ACT && now - ACT.t0 >= ACT.dur) actEnd();
  EYES = S && !S.over && eyesOn() ? witnesses() : null;
  if (HEAD && (HEAD.px !== P.x || HEAD.py !== P.y || PANEL || S.over || S.arrest || (HEAD.e && !validEnt(HEAD.e)))) headClose();
}
const placeAt = (at, now) => { if (at.length) return scrOf(at[0], at[1]); const p = rpos(at, now); return scrOf(p[0], p[1]); };
function actPost(now) {
  const W = app.clientWidth, H = app.clientHeight, fit = (v, w, max) => clamp(v, 8, max - w - 8);
  if (HEAD) {
    const at = HEAD.kind === 'obj' ? HEAD.at : HEAD.e, [sx, sy, ts] = placeAt(at, now), w = hmEl.offsetWidth, h = hmEl.offsetHeight;
    if (HEAD.kind === 'obj') {   // 物件旁邊：右邊，玩家站右邊或放不下就左邊
      const right = !(P.x > at[0]) && sx + ts + 6 + w < W - 8;
      hmEl.style.transform = `translate(${Math.round(fit(right ? sx + ts + 6 : sx - w - 6, w, W))}px,${Math.round(fit(sy + ts / 2 - h / 2, h, H))}px)`;
    } else {   // 人頭上；玩家站在他上面就放到腳下（按鈕那一排貼著人）；頭上放不下（畫面最上緣）就放他旁邊，避開玩家那一側
      const up = sy - ts * .3 - h, below = P.y < at.y || up < 8, side = up < 8 && P.y >= at.y;
      hmEl.classList.toggle('below', below);
      const right = P.x <= at.x ? sx + ts + 4 + w < W - 8 : sx - w - 4 < 8;
      hmEl.style.transform = side ? `translate(${Math.round(fit(right ? sx + ts + 4 : sx - w - 4, w, W))}px,${Math.round(fit(sy + ts / 2 - h / 2, h, H))}px)`
        : `translate(${Math.round(fit(sx + ts / 2 - w / 2, w, W))}px,${Math.round(below ? Math.min(sy + ts + 2, H - h - 8) : up)}px)`;
    }
  }
  const placed = SAY_RECTS = [];   // 相鄰兩人的泡泡會疊在一起：撞到先放的就往上墊高（render.js 的飄字也拿這份去避開）
  for (const s of SAYS.slice()) {
    if (now > s.until || (s.info && (s.px !== P.x || s.py !== P.y)) || (s.at.k && s.at.dead)) { sayDrop(s); continue; }
    const [sx, sy, ts] = placeAt(s.at, now), w = s.el.offsetWidth, h = s.el.offsetHeight, x = Math.round(fit(sx + ts / 2 - w / 2, w, W));
    let y = sy - ts * .35 - h - 4; if (y < 8) y = sy + ts + 4;
    for (const r of placed) if (x < r[0] + r[2] && r[0] < x + w && y < r[1] + r[3] && r[1] < y + h) y = r[1] - h - 2;
    placed.push([x, y, w, h]);
    s.el.style.transform = `translate(${x}px,${Math.round(y)}px)`;
  }
  if (ACT) {   // 跑條：人物頭上的圓圈（放不下就放腳下）
    const pp = rpos(P, now), t = clamp((now - ACT.t0) / ACT.dur, 0, 1), r = Math.max(9, zoom * 4.2), cx = (pp[0] * 16 + 8 - camx) * zoom;
    let cy = (pp[1] * 16 - 6 - camy) * zoom - r; if (cy - r < 6) cy = (pp[1] * 16 + 18 - camy) * zoom + r;
    ringDraw(cx, cy, r, t, ACT.crime ? '#c79bff' : '#f2b441', ACT.label);
  }
  gainFloats();
}
// 一圈慢慢填滿的光環：底色圓盤、灰軌、彩色的弧，右邊寫字。bg：底盤的不透明度（敵人頭上的淡一點，看得到裡面的意圖記號；mist.js）
function ringDraw(cx, cy, r, t, col, label, bg) {
  ctx.lineWidth = Math.max(3, r * .32); ctx.fillStyle = `rgba(9,14,18,${bg === undefined ? .85 : bg})`; ctx.beginPath(); ctx.arc(cx, cy, r + ctx.lineWidth * .9, 0, 7); ctx.fill();
  ctx.strokeStyle = '#36505c'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke();
  ctx.strokeStyle = col; ctx.beginPath(); ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + t * Math.PI * 2); ctx.stroke();
  const fs = Math.max(12, Math.round(zoom * 4)); ctx.font = `700 ${fs}px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const up = bg !== undefined, tx = up ? cx : cx + r + 8, ty = up ? cy - r - fs * .9 : cy; if (up) ctx.textAlign = 'center';   // 敵人頭上的寫在光環上面，免得壓到旁邊的人
  ctx.lineWidth = 3; ctx.strokeStyle = '#0d141a'; ctx.strokeText(label, tx, ty); ctx.fillStyle = up ? col : '#efe6cf'; ctx.fillText(label, tx, ty); ctx.textBaseline = 'alphabetic';
}

/* ---------- 拿到東西、花錢得錢：人物頭上飄圖示與數量（跟上一格比） ---------- */
let GAIN = null;
function gainFloats() {
  const g = { S, gold: P.gold, n: {} }; for (const it of P.inv) g.n[it.id] = (g.n[it.id] || 0) + it.n;
  if (GAIN && GAIN.S === S) {
    const out = [], t = performance.now();
    if (g.gold !== GAIN.gold) out.push(g.gold > GAIN.gold ? ['+' + (g.gold - GAIN.gold) + ' 兩', 'gold', '#ffe27a'] : ['−' + (GAIN.gold - g.gold) + ' 兩', 'gold', '#e8a090']);
    for (const id in g.n) { const d = g.n[id] - (GAIN.n[id] || 0); if (d > 0) out.push(['+' + d, id, '#efe6cf']); }
    out.slice(0, 6).forEach(([text, ic, color], i) => FLOATS.push({ ent: P, x: P.x, y: P.y, text, ic, color, t0: t + i * 280, dur: 1200 }));
  }
  GAIN = g;
}

/* ---------- 撞物件：設好小選單的位置；什麼都沒發生又寫了一句話（採過了、不能做…），那句話也冒在物件上 ---------- */
function objBump(x, y) {
  if (OB[K(x, y)] === O.WIDE) { const r = wideRoot(K(x, y)); x = r % MW; y = (r / MW) | 0; }   // 寬物件的其餘格：當成撞本體那格
  const l0 = S.log[S.log.length - 1], t0 = S.t; ACT_AT = [x, y]; stopHold();
  interactObj(x, y); ACT_AT = null;
  const l1 = S.log[S.log.length - 1];
  if (l1 !== l0 && S.t === t0 && !PANEL && !HEAD && !ACT) say([x, y], l1.t);
}

/* ---------- F：互動 ---------- */
// 這一邊有沒有能互動的：人（不是敵人）、上鎖的門、撞上去有事的物件、櫃台後的店主。any：連現在沒事可做的也算（F 對著它會說為什麼）
function touchable(d, any) {
  const x = P.x + d[0], y = P.y + d[1]; if (!inb(x, y)) return false;
  const e = entAt(x, y); if (e) return !isHostile(e);
  const k = wideRoot(K(x, y)), o = OB[k]; if (!o || o === O.WIDE || nodeHidden(k)) return false;   // 寬物件的其餘格（O.WIDE）＝本體那格的物件
  if (o === O.DOOR) return !doorOpenFor(k);
  if (o === O.COUNTER) { const e2 = entAt(x + d[0], y + d[1]); return !!(e2 && e2.k === 'npc' && !isHostile(e2)); }
  const h = objHint(k); return !!h && h.how === '撞上去' && (any || !h.off);
}
function bumpDir(d) {
  if (!canAct()) return; P.face = d; if (d[0]) P.fx = d[0];
  const x = P.x + d[0], y = P.y + d[1], e = entAt(x, y);
  if (e) { if (!isHostile(e)) return UI.interact(e); tryMove(d[0], d[1], false); return; }   // F 之後選了有敵人的那一邊：當成朝他走一步（敵人沒有交談面板）
  if (OB[K(x, y)] === O.DOOR || !passable(x, y)) tryMove(d[0], d[1], false); else objBump(x, y);
}
function interactKey() {
  if (!canAct()) return;
  const f = P.face || [P.fx || 1, 0];
  if (touchable(f)) return bumpDir(f);
  const c = DIRS.filter(d => touchable(d));   // 面前那樣現在沒事可做（田今天澆過了），旁邊有能做的（屍體、魚影）就做旁邊的
  if (c.length === 1) return bumpDir(c[0]);
  if (!c.length) return touchable(f, 1) ? bumpDir(f) : log('身邊沒有可以互動的東西。');
  PICKDIR = 1; log('身邊不只一樣東西：按方向鍵選哪一邊，Esc 取消。');
}
// 包一層 UI.refresh：頭上按鈕裡的數字（銀兩、成功率）跟著變
{ const r0 = UI.refresh; UI.refresh = () => { r0(); if (HEAD && HEAD.kind === 'ent') headRender(); }; }
