'use strict';
/* V2-UA 互動與回饋：人身邊的互動輪盤（V2-RG）、物件旁的小選單、說明與對話泡泡、跑條、目擊的眼睛與反應記號、拿到東西的飄字、F 互動。
 * 規則都不在這裡：對人的選項照 panel_talk.js talkOpts、動作照原本的函式（gather.js、hand.js、game.js…），這裡只管怎麼進去、動手時怎麼演。 */

document.head.insertAdjacentHTML('beforeend', `<style>
#onmap { position: absolute; inset: 0; pointer-events: none; z-index: 4; }
#onmap > * { position: absolute; left: 0; top: 0; }
/* 互動輪盤（V2-RG）：人留在原位；他的話是頭上的泡泡（抬頭一行名字・職位與五顆心，滑過看細節）；動作是一圈純圖示的圓鈕，從他左上繞過腳下排到右上，頭頂留給泡泡；
   危險的固定在正下方；名字與小字平常藏著，滑過、Tab 聚焦或按住 Alt 才出現（標籤沿半徑往外放） */
.rg { pointer-events: none; }
.rg .hb { position: absolute; width: 44px; height: 44px; padding: 0; display: grid; place-items: center; pointer-events: auto; border-radius: 50%; background: radial-gradient(circle at 35% 30%, #2c3f49, #172630 70%); border: 2px solid #070b0e; box-shadow: inset 0 0 0 2px #b8955a, inset 0 0 0 3px #3a2e1a, 2px 3px 0 rgba(0, 0, 0, .45); transition: transform .08s, box-shadow .08s; }
.rg .hb img { width: 32px; height: 32px; image-rendering: pixelated; pointer-events: none; }
.rg .hb kbd { position: absolute; right: -3px; bottom: -3px; min-width: 13px; padding: 0 2px; font: 700 9.5px/13px var(--f-ui); text-align: center; color: #0d141a; background: #c9b98f; border-radius: 3px; box-shadow: 1px 1px 0 #070b0e; pointer-events: none; }
.rg .hb .dup { position: absolute; left: -2px; top: -2px; width: 11px; height: 11px; border-radius: 50%; background: var(--dc); box-shadow: 0 0 0 1.5px #070b0e; pointer-events: none; }
.rg .hb:hover:not(:disabled), .rg .hb:focus-visible, .rg .hb.on { transform: scale(1.12); box-shadow: inset 0 0 0 2px #ffe08a, inset 0 0 0 3px #3a2e1a, 0 0 0 2px rgba(255, 224, 138, .35), 2px 3px 0 rgba(0, 0, 0, .45); z-index: 2; }
.rg .hb:active:not(:disabled) { transform: scale(1.04) translate(1px, 1px); }
.rg .hb.danger, .rg .hb.crime, .rg.red .hb { background: radial-gradient(circle at 35% 30%, #5a2422, #2a1214 70%); box-shadow: inset 0 0 0 2px #d0503e, inset 0 0 0 3px #3a1210, 2px 3px 0 rgba(0, 0, 0, .45); }
.rg .hb.danger:hover:not(:disabled), .rg .hb.crime:hover:not(:disabled), .rg.red .hb:hover:not(:disabled), .rg .hb.danger.on, .rg .hb.crime.on { box-shadow: inset 0 0 0 2px #ff8a78, inset 0 0 0 3px #3a1210, 0 0 0 2px rgba(255, 120, 100, .4), 2px 3px 0 rgba(0, 0, 0, .45); }
.rg .hb:disabled { cursor: not-allowed; background: #151d22; box-shadow: inset 0 0 0 2px #4a5558, 2px 3px 0 rgba(0, 0, 0, .45); }
.rg .hb:disabled img { opacity: .5; filter: grayscale(1); }
.rg .hb:disabled::after { content: '✕'; position: absolute; right: -2px; top: -2px; width: 13px; height: 13px; font: 700 9px/13px var(--f-ui); text-align: center; color: #ff9a8c; background: #2a1a1a; border-radius: 50%; box-shadow: 0 0 0 1.5px #070b0e; }
.rg .hb:disabled kbd { background: #5a6568; }
.rg .hb .lb { position: absolute; left: calc(22px + var(--c) * 30px); top: calc(22px + var(--s) * 30px); transform: translate(calc(-50% + var(--c) * 50%), calc(-50% + var(--s) * 50%)); display: none; width: max-content; max-width: 220px; padding: 3px 8px 4px; text-align: left; pointer-events: none; background: rgba(10, 16, 20, .95); border: 1px solid #070b0e; box-shadow: inset 0 0 0 1px #4a6774, 2px 2px 0 rgba(0, 0, 0, .4); z-index: 3; }
.rg .hb .lb b { display: block; font: 700 14px/1.3 var(--f-story); color: var(--paper); white-space: nowrap; }
.rg .hb .lb small { display: block; font: 11px/1.35 var(--f-ui); color: var(--muted); }
.rg .hb.danger .lb b, .rg .hb.crime .lb b, .rg.red .hb .lb b { color: #ff9a8c; }
.rg .hb:disabled .lb b { color: #8d9b9e; } .rg .hb:disabled .lb small { color: #e0a080; }
.rg .hb:hover .lb, .rg .hb:focus-visible .lb, .rg .hb.on .lb { display: block; }
.rg.alt .hb .lb, .rg .hb.new .lb { display: block; padding: 1px 6px 2px; } .rg.alt .hb .lb small, .rg .hb.new .lb small { display: none; }
.rg .hb.new:hover .lb small, .rg .hb.new:focus-visible .lb small { display: block; }
.rg.alt .hb:hover .lb small, .rg.alt .hb:focus-visible .lb small { display: block; }
.rg.pop .hb { animation: rgPop .12s ease-out backwards; animation-delay: calc(min(var(--i), 8) * 12ms); }
@keyframes rgPop { from { transform: translate(calc(var(--x) * -1px), calc(var(--y) * -1px)) scale(.3); opacity: 0; } }
/* 頭上的泡泡：抬頭一行（名字・職位・五顆心），下面是他說的話；尾巴指著他 */
.rg .rgs { position: absolute; width: max-content; max-width: 300px; min-width: 120px; padding: 4px 12px 7px; pointer-events: auto; }
.rg .rgs::after { left: var(--tx, 50%); bottom: calc(-1 * var(--tl, 7px)); border-top-width: var(--tl, 7px); }
.rgh { display: flex; align-items: center; margin-bottom: 2px; padding-bottom: 3px; font: 12px/1.4 var(--f-ui); color: var(--muted); border-bottom: 1px solid #2b414c; cursor: help; text-shadow: none; white-space: nowrap; }
.rgh b { font: 700 13px/1.3 var(--f-story); color: #e8d7a8; }
.rgh .hearts { margin-left: auto; padding-left: 10px; font-size: 11px; letter-spacing: 1px; color: #f06a78; } .rgh .hearts i { font-style: normal; color: #3a4a52; } .rgh .bad { margin-left: 4px; font-style: normal; color: var(--danger); }
.rgh .fd { margin-left: 4px; padding: 0 4px; font: 700 10.5px/15px var(--f-ui); color: #0d141a; background: var(--good); animation: fvd 1.2s ease-out; } .rgh .fd.dn { background: var(--danger); }
@keyframes fvd { from { transform: translateY(-6px); opacity: 0; } 30% { transform: none; opacity: 1; } }
.rgt { white-space: pre-line; }
.rgs .rgp { float: left; width: 64px; height: 64px; margin: 2px 10px 0 -6px; image-rendering: pixelated; }   /* 半身像（art_bust.js），神情照當下 */
.rgs .rgh, .rgs .rgt { overflow: hidden; }
.rgc { position: absolute; left: 0; bottom: calc(100% + 6px); display: none; width: 230px; padding: 8px 10px; font: 12px/1.5 var(--f-ui); color: #b9c9c4; text-shadow: none; white-space: normal; background: rgba(10, 16, 20, .97); border: 1px solid #070b0e; box-shadow: inset 0 0 0 1px #4a6774, 3px 3px 0 rgba(0, 0, 0, .4); z-index: 4; }
.rgs.dn .rgc { bottom: auto; top: calc(100% + 6px); }
.rg .rgs.dn::after { bottom: auto; top: calc(-1 * var(--tl, 7px)); border-top-width: 0; border-bottom-width: var(--tl, 7px); }
.rgh:hover + .rgc, .rgh:focus + .rgc { display: grid; gap: 3px; }
.rgc .af { color: #c9b98f; } .rgc .fv { display: flex; gap: 6px; align-items: center; color: var(--paper); } .rgc .fv .hearts { color: #f06a78; } .rgc .fv .hearts i { font-style: normal; color: #3a4a52; }
.rgc .fv .bad { color: var(--danger); } .rgc .fv b { display: none; } .rgc .fv2 { color: var(--muted); } .rgc .st { padding-top: 4px; border-top: 1px dashed #2f4651; }
.om { display: grid; gap: 4px; width: max-content; min-width: 180px; max-width: 270px; padding: 9px 9px 8px; pointer-events: auto; background: linear-gradient(180deg, rgba(29, 45, 55, .97), rgba(18, 28, 35, .97)); border: 2px solid #070b0e; box-shadow: inset 0 0 0 1px #4a6774, 3px 3px 0 rgba(0, 0, 0, .45); }
.om h3 { margin: 0 0 2px; padding-bottom: 5px; font: 700 16px/1.3 var(--f-story); color: var(--accent); border-bottom: 1px solid #2b414c; }
.om p { margin: 0 0 3px; font: 12px/1.5 var(--f-ui); color: var(--muted); white-space: pre-line; }
.om .opt { min-height: 32px; padding: 3px 9px; gap: 8px; font-size: 14px; }
.om .opt kbd { width: 16px; height: 16px; font-size: 10px; }
.bub { width: max-content; max-width: 260px; padding: 5px 12px 6px; font: 15px/1.5 var(--f-story); color: var(--paper); background: rgba(12, 19, 24, .94); border-radius: 9px; box-shadow: 0 0 0 1px #4a6774, 2px 3px 0 rgba(0, 0, 0, .35); white-space: pre-line; text-shadow: 0 1px 0 #000; }
.bub::after { content: ''; position: absolute; left: var(--tx, 50%); bottom: -7px; margin-left: -7px; border: 7px solid transparent; border-bottom: 0; border-top-color: rgba(12, 19, 24, .94); }
.bub.dn::after { bottom: auto; top: -7px; border: 7px solid transparent; border-top: 0; border-bottom-color: rgba(12, 19, 24, .94); }
.bub.npc { color: var(--npc); }
.bub.edge { max-width: 240px; padding: 2px 10px 3px; font-size: 13px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; border-radius: 5px; box-shadow: 0 0 0 1px #6a8794, 1px 2px 0 rgba(0, 0, 0, .35); }
.bub.edge::before { content: attr(data-arr) ' '; color: var(--accent); font-weight: 700; }
.bub.edge::after { display: none; }
.bub.chat { max-width: 220px; font-size: 14px; color: #e6dcc4; background: rgba(12, 19, 24, .86); animation: bubIn .18s ease-out; }
.bub.chat::after { border-top-color: rgba(12, 19, 24, .86); } .bub.chat.dn::after { border-top-color: transparent; border-bottom-color: rgba(12, 19, 24, .86); }
@keyframes bubIn { from { opacity: 0; } }
/* 話一句一句講（sayPages）：還有下一句時泡泡右下一個「▼」，圓鈕先藏著，最後一句才出來 */
.rgs .more { position: absolute; right: 7px; bottom: 2px; font: 10px/1 var(--f-ui); color: #e8d7a8; animation: moreB .9s ease-in-out infinite; pointer-events: none; }
@keyframes moreB { 50% { transform: translateY(2px); opacity: .55; } }
.rg.wait .rgs { cursor: pointer; } .rg.wait .rgt { padding-right: 10px; }
.rg.wait .hb { visibility: hidden; }
@media (prefers-reduced-motion: reduce) { .rg .hb { transition: none; } .rg.pop .hb, .bub.chat, .rgh .fd, .rgs .more { animation: none; } }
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
  donate: ['incense', '奉獻'], guild: ['ui_rep', '行會'], hire: ['w_blade', '僱用'], dismiss: ['a_retreat', '解約'],
  alms: ['bread', '施捨'], song: ['ui_explore', '點歌'], law: ['dogtag', '鎮衙'], gift: ['parcel', '送禮'], pet: ['meat', '撫摸'], wake: ['ui_fat', '叫醒'],
  crime: ['o_dagger', '下手'], steal: ['bag', '扒竊'], threat: ['w_axe', '威嚇'], attack: ['a_attack', '動手'], drug: ['cf_jiu_mi', '下藥'], back: ['a_retreat', '收手'],
  tea: ['tea', '喝茶'], nap: ['bedroll', '小睡'], lodge: ['bedroll', '借宿'], tide: ['ui_rumor', '獸潮'], coach: ['n_station', '乘車'],   // 驛站茶攤、關樓、乘黃車（map_guandao.js）
  search: ['bag', '搜身'], knock: ['w_hammer', '打昏'], kill: ['t_execute', '殺'], walk: ['a_retreat', '走開'], ring_back: ['a_retreat', '返回']
};
const untag = (s) => String(s || '').replace(/<[^>]+>/g, '');
function headOpen(def) {
  def.px = P.x; def.py = P.y; def.sub = def.sub || 0; HEAD = def; PICKDIR = 0; stopHold(); tipEl.style.display = 'none'; headRender();
}
function headClose() { if (HEAD && HEAD.kind === 'ent' && S && HEAD._seen) { const f = S.flags.hbSeen || (S.flags.hbSeen = {}); for (const a of HEAD._seen) f[a] = 1; } HEAD = null; hmEl.innerHTML = ''; hmEl.className = ''; hmEl.style.width = hmEl.style.height = ''; }
function headRows() { return HEAD.kind === 'obj' ? [HEAD.opts] : HEAD.rows(); }
function headRender() {
  if (!HEAD) return headClose();
  if (HEAD.kind === 'obj') {
    hmEl.className = 'om'; hmEl.style.width = hmEl.style.height = '';
    hmEl.innerHTML = `<h3>${esc(HEAD.title)}</h3>${HEAD.text ? `<p>${hl(HEAD.text)}</p>` : ''}`
      + HEAD.opts.map((o, i) => `<button class="opt${o.cls ? ' ' + o.cls : ''}" type="button" data-act="c" data-arg="${i}"${o.dis ? ' disabled' : ''}>${i < 10 ? `<kbd>${(i + 1) % 10}</kbd>` : ''}<span>${esc(o.label)}</span></button>`).join('');
    return;
  }
  // 輪盤：數字照 headActive；展開的那一圈（下手、人情…）的「返回」放正下方，一般那一圈正下方放危險的
  const e = HEAD.e, rows = headRows(), act = headActive(rows), sub = rows.length > 1, ts = scrOf(0, 0)[2];
  let list = act.slice(), anch = sub ? list.filter(o => o.act === 'back') : list.filter(isDanger);
  if (sub && !anch.length) { anch = [{ act: 'ring_back', label: '返回', extra: '回上一圈・Esc' }]; list = list.concat(anch); }
  const lay = ringLay(list.filter(o => !anch.includes(o)), anch, ts, HEAD.e);
  const seen = {}, ring = sub ? HEAD.sub || 1 : 0, now = performance.now(); if (HEAD._ring !== ring) { HEAD._ring = ring; HEAD._popT = now; } HEAD._ts = ts;
  if (HEAD._src !== HEAD.line) { HEAD._src = HEAD.line; HEAD._pages = sayPages(HEAD.line || '……'); HEAD._pg = 0; }
  const pages = HEAD._pages, wait = HEAD._pg < pages.length - 1;   // 還有下一句：圓鈕藏著（位置照算，最後一句才彈出來）
  if (wait) HEAD._popT = now;
  const pop = now - HEAD._popT < 150;   // 剛打開或換了一圈：圓鈕從他身上彈出去（期間重畫也照演）
  hmEl.className = 'rg' + (HEAD.sub === 1 || HEAD.sub === 2 ? ' red' : '') + (pop ? ' pop' : '') + (wait ? ' wait' : '');
  HEAD._lay = lay; HEAD._pos = list.map(o => lay.items.find(p => p.o === o));
  hmEl.innerHTML = `<div class="bub npc rgs"><img ${deFace(e)} alt="">${talkCardWho(e)}<div class="rgt">${hl(pages[HEAD._pg], 'npc')}</div>${wait ? '<i class="more" aria-hidden="true">▼</i>' : ''}</div>`
    + list.map((o, k) => { const ic = hbIcon(o), n = seen[ic] = (seen[ic] || 0) + 1; return hbHTML(o, act.indexOf(o), e, HEAD._pos[k], k, n > 1 ? n : 0); }).join('');   // DOM 照數字的順序（Tab 也照這個走）
}
// 一圈的位置（相對他的中心，CSS px）：弧 220°（左上 → 腳下 → 右上），頭頂留給泡泡；鈕距 50px。半徑至少讓站在旁邊（或隔著櫃台）的玩家落在圈內；
// 排不下就把半徑放大（最多 +50px，約 11 顆），再多的排第二圈（半徑 +54）
const RG_SPAN = 220 * Math.PI / 180, RG_STEP = 50, RG_GAP = .6;
function ringLay(norm, anch, ts, e) {
  const d = e ? Math.max(Math.abs(e.x - P.x), Math.abs(e.y - P.y), 1) : 1, r0 = Math.max(84, (d + .5) * ts + 24), rMax = r0 + 50;
  // 正下方是危險的那幾顆（沒有就是空的），左右各排一半；half：較長那一側從正下方量起有幾個鈕距
  const half = (nL, nR) => (anch.length ? Math.max(nL, nR) + (anch.length - 1) / 2 + (Math.max(nL, nR) ? RG_GAP : 0) : (nL + nR - 1) / 2);
  let inner = norm.slice(), outer = [];
  while (inner.length && half(Math.ceil(inner.length / 2), inner.length >> 1) * RG_STEP > rMax * RG_SPAN / 2) outer.unshift(inner.pop());
  const L = inner.slice(0, Math.ceil(inner.length / 2)), R = inner.slice(L.length), items = [];
  const r1 = Math.max(r0, half(L.length, R.length) * RG_STEP / (RG_SPAN / 2));
  const put = (o, u, r) => { const a = Math.PI / 2 + u * RG_STEP / r, c = Math.cos(a), s = Math.sin(a); items.push({ o, x: Math.round(r * c), y: Math.round(r * s), c: +c.toFixed(3), s: +s.toFixed(3) }); };   // u：從正下方往左（正）或往右（負）幾個鈕距
  const side = (anch.length - 1) / 2 + RG_GAP + 1;
  if (!anch.length) inner.forEach((o, i) => put(o, (inner.length - 1) / 2 - i, r1));   // 沒有危險的：整排置中
  else { L.forEach((o, i) => put(o, side + (L.length - 1 - i), r1)); anch.forEach((o, i) => put(o, (anch.length - 1) / 2 - i, r1)); R.forEach((o, i) => put(o, -(side + i), r1)); }
  outer.forEach((o, i) => put(o, (outer.length - 1) / 2 - i, r1 + 54));
  const xs = items.map(p => p.x), ys = items.map(p => p.y), x0 = Math.min(...xs) - 22, y0 = Math.min(...ys) - 22;
  return { items, r: r1, x0, y0, w: Math.max(...xs) + 22 - x0, h: Math.max(...ys) + 22 - y0 };
}
// 動手的事（下手、動武、劫道…）跟一般的分開，放正下方、紅色
const DANGER_ACTS = ['crime', 'attack', 'toll', 'kill', 'knock'];
const isDanger = (o) => DANGER_ACTS.includes(o.act) || /danger/.test(o.cls || '');
// 數字鍵對到哪幾顆：物件是選單；人是展開的那一圈（下手、人情…），沒展開就是一般的在前、動手的在後
function headActive(r) { r = r || headRows(); return HEAD.kind === 'obj' || r.length > 1 ? r[r.length - 1] : r[0].filter(o => !isDanger(o)).concat(r[0].filter(isDanger)); }
// 沒寫說明的動作補一句
const HB_DESC = { talk: (e) => (e.talkDay === day() ? '今天聊過了' : '閒聊幾句'), gift: (e) => `現在好感 ${Math.round(e.aff || 0)}${e.giftDay === day() ? '・今天送過了' : ''}`, pet: (e) => `現在好感 ${Math.round(e.aff || 0)}`, back: () => '回上一圈', wake: () => '他睡得正熟' };
const hbIcon = (o) => (HB[o.act] || ['ui_talk'])[0];
// 一顆圓鈕：圖示、角落的數字；名字與小字（extra、做不了的原因）收在 .lb 裡，滑過、聚焦、按住 Alt 才看得到。dup：同一圈第幾次用到這張圖（角上一個色點分開）
const RG_DUP = ['', '', '#5fb0e0', '#9ad06a', '#e0a050'];
function hbHTML(o, i, e, p, k, dup) {
  const [, w] = HB[o.act] || ['ui_talk', o.label], lb = untag(o.label), name = lb.length <= 2 ? lb : untag(w);
  let ds = untag(o.extra) || (HB_DESC[o.act] ? HB_DESC[o.act](e) : '');
  if (!lb.includes(name) || /？/.test(lb)) ds = lb + (ds ? '・' + ds : '');   // 「住一晚」補在說明前面；「打聽傳聞」已經有「傳聞」就不重複
  const on = (o.act === 'crime' && (HEAD.sub === 1 || HEAD.sub === 2)) || (o.act === 'ties' && HEAD.sub === 3) || (o.act === 'attack' && HEAD.atk);
  const L = HEAD._lay, ox = p.x - L.x0, oy = p.y - L.y0;
  const nw = !(S.flags.hbSeen || {})[o.act]; if (nw) (HEAD._seen || (HEAD._seen = new Set())).add(o.act);   // 頭一回見到的鈕直接帶字（收起來才記成見過，7D）
  return `<button class="hb ${o.cls || ''}${on ? ' on' : ''}${nw ? ' new' : ''}" type="button" data-act="${o.act}"${o.arg !== undefined ? ` data-arg="${o.arg}"` : ''} data-tip="${esc(ds.startsWith(lb) ? ds : lb + (ds ? '・' + ds : ''))}"`
    + ` aria-label="${esc(name + (ds ? '・' + ds : ''))}" style="left:${ox - 22}px;top:${oy - 22}px;--c:${p.c};--s:${p.s};--x:${p.x};--y:${p.y};--i:${k}"${o.dis ? ' disabled' : ''}>`
    + `<img src="${icoURL(hbIcon(o))}" alt="">${dup ? `<i class="dup" style="--dc:${RG_DUP[Math.min(dup, 4)]}"></i>` : ''}${i >= 0 && i < 10 ? `<kbd>${(i + 1) % 10}</kbd>` : ''}`
    + `<span class="lb"><b>${esc(name)}</b>${ds ? `<small>${esc(ds)}</small>` : ''}</span></button>`;
}
// 按下一顆：照原本面板的 on 處理；之後人走開或不能再互動就收起來
function headDo(act, arg) {
  const h0 = HEAD; if (!h0) return;
  if (h0.kind === 'obj') { const o = h0.opts[+arg]; if (!o || o.dis) return; headClose(); if (o.fn) o.fn(); return; }
  const f = h0.on[act]; if (f) f.call(h0, arg); else if (act === 'ring_back') { h0.sub = 0; h0.atk = 0; }
  if (HEAD === h0) { if (!validEnt(h0.e)) headClose(); else headRender(); }
}
hmEl.addEventListener('click', (ev) => {
  if (headWait() && ev.target.closest('.rgs')) return headNext();   // 點泡泡：下一句
  const b = ev.target.closest('[data-act]'); if (!b || b.disabled) return; b.blur(); headDo(b.dataset.act, b.dataset.arg);
});
// 還有下一句沒講完；換句只換字：不過時間、不觸發別的互動（空白、F、Enter 在這裡吃掉，數字鍵也先不理；Esc 跳到最後一句）
const headWait = () => !!(HEAD && HEAD.kind === 'ent' && HEAD._pages && HEAD._pg < HEAD._pages.length - 1);
let HEAD_NEXT_T = 0;
function headNext() { HEAD._pg++; HEAD_NEXT_T = performance.now(); headRender(); }
addEventListener('keydown', (ev) => {
  if (ev.ctrlKey || ev.metaKey || ev.altKey || PANEL || !HEAD || HEAD.kind !== 'ent' || !HEAD._pages) return;
  const c = ev.code, adv = c === 'Space' || c === 'KeyF' || c === 'Enter' || c === 'NumpadEnter';
  if (c === 'Escape' && headWait()) { ev.preventDefault(); ev.stopImmediatePropagation(); HEAD._pg = HEAD._pages.length - 2; return headNext(); }   // Esc：跳到最後一句（再按才收）
  if (headWait() ? adv || /^(Digit|Numpad)[0-9]$/.test(c) : adv && performance.now() - HEAD_NEXT_T < 300) {   // 剛換到最後一句：多按的那一下不算等一回合
    ev.preventDefault(); ev.stopImmediatePropagation(); if (adv && !ev.repeat && headWait()) headNext();
  }
}, true);
// 數字鍵：照 headActive 的順序（鈕上的數字，第 10 顆是 0），物件是選單的第幾項
function headKey(n) {
  const o = headActive()[n]; if (!o || o.dis) return;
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
  headOpen({ kind: 'obj', at: [k % MW, (k / MW) | 0], crime: owned, title: (kind === 'door' ? (DOORS[k] && BLD[DOORS[k].b] && SHOPS[BLD[DOORS[k].b].id] && !isOpen(BLD[DOORS[k].b].id) ? `${BLD[DOORS[k].b].n}${closedTag(BLD[DOORS[k].b].id)}・` : '') + '上鎖的門' : '上鎖的箱子') + `（鎖 ${cur} 級）`,
    text: owned ? '撬鎖被人看見是犯罪；失手可能折斷開鎖針。' : '失手可能折斷開鎖針。',
    opts: [{ label: n ? `撬鎖・成功率 ${lockChance(cur)}%` : `撬鎖（${needItem('pick', '鎮上的店沒得買')}）`, cls: owned ? 'crime' : '', dis: !n, fn: () => pickLock(kind, k) }] });
};

/* ---------- 泡泡 ---------- */
// 一段話切成一句一句：一對「」算一句，引號外的敘述自成一句（「某某：」接下一句、括號裡的附註接上一句）；
// 單句超過 SAY_MAX 字再照。！？切，切開的小句湊到不超過 SAY_MAX 字一頁（引號裡切的，每頁各自補上「」）
const SAY_MAX = 40;
function sayPages(text) {
  const segs = [];
  for (const ln of String(text || '').split('\n')) {
    let cur = '', q = 0, p = 0; const flush = () => { if (cur.trim()) segs.push(cur.trim()); cur = ''; };
    for (const ch of ln) {
      if (ch === '「' && !q && !p) flush();
      cur += ch;
      if (ch === '「') q++; else if (ch === '」' && q) { if (!--q && !p) flush(); } else if (ch === '（') p++; else if (ch === '）' && p) p--;
    }
    flush();
  }
  const merged = [];
  for (const t of segs) { const n = merged.length; if (n && (/：$/.test(merged[n - 1]) || /^（[^]*）$/.test(t))) merged[n - 1] += t; else merged.push(t); }
  const out = [];
  for (const t of merged) {
    if (t.length <= SAY_MAX) { out.push(t); continue; }
    const qd = /^「[^]*」$/.test(t), body = qd ? t.slice(1, -1) : t, ps = body.match(/[^。！？]+[。！？]*|[。！？]+/g) || [body];
    let cur = '';
    for (const x of ps) { if (cur && cur.length + x.length > SAY_MAX) { out.push(qd ? '「' + cur + '」' : cur); cur = ''; } cur += x; }
    if (cur) out.push(qd ? '「' + cur + '」' : cur);
  }
  return out.length ? out : [String(text || '')];
}
// at：人（跟著走）或 [x, y] 格子。info：看資訊的，人一走開就收。chat：路人閒聊（chatter.js）——別的話一冒出來，閒聊的泡泡全收掉讓路
let SAY_N = 0;   // 冒過幾個泡泡（objBump 看撞了有沒有反應；路人閒聊不算）
// 說明（info）：畫面上只留一個；同一樣東西說同一句不重新計時；1.5 秒起、照字數加一點、最多 3 秒
// 人說的話超過一句（sayPages）：同一個泡泡一句一句接著冒，每句照字數停留
const sayMs = (t, info) => (info ? clamp(1500 + t.length * 40, 1500, 3000) : 1800 + t.length * 90);
function say(at, text, o) {
  o = o || {}; if (!text) return; if (!o.chat) SAY_N++;
  const same = (s) => s.at === at || (s.at.length && at.length && s.at[0] === at[0] && s.at[1] === at[1]);
  if (o.info && SAYS.some(s => s.info && same(s) && s.all === text)) return;
  for (const s of SAYS.slice()) if (same(s) || (s.chat && !o.chat) || (o.info && s.info)) sayDrop(s);
  const pages = o.info ? [text] : sayPages(text), t0 = pages[0];
  const el = document.createElement('div'); el.className = 'bub' + (o.chat ? ' chat' : at.k ? ' npc' : ''); const cls = !o.chat && at.k ? 'npc' : ''; el.innerHTML = hl(t0, cls); onmap.appendChild(el);   // 名詞上色（hl.js）
  SAYS.push({ at, el, text: t0, all: text, next: pages.slice(1), cls, info: o.info, chat: o.chat, px: P.x, py: P.y, until: performance.now() + (o.ms ? o.ms / pages.length : sayMs(t0, o.info)) });
}
// 下一句：換字、重新計時
function sayTurn(s, now) { s.text = s.next.shift(); s.el.innerHTML = hl(s.text, s.cls); s.el.classList.remove('edge'); s.until = now + sayMs(s.text); }
function sayDrop(s) { s.el.remove(); SAYS.splice(SAYS.indexOf(s), 1); }

/* ---------- 跑條 ---------- */
// 動手要花的時間：關掉面板與選單，人物頭上一圈慢慢填滿（真實時間照遊戲時間分三檔），跑完才呼叫 done（出結果）。
// 兩小時以內的：跑條期間遊戲時間一步步（2 分鐘）往前，別人照常走、時鐘跟著跳（game.js PT_PRE）；跑完 done 裡的 passTime 只補玩家那一半。
// 期間按移動鍵或 Esc 放棄、有敵人靠近被打斷：已經過去的時間算數（世界真的動了），動作沒做成、不擲骰。開始時身邊就有敵人的、更長的照舊跑完才一次過時間。
// o.crime：這是壞事，跑條時看得到你的人頭上有眼睛。o.anim：演哪一種動作（anim.js TA_ANIM），沒給照標籤推。o.still：實際花的時間跟跑條寫的不一樣（只花一手、照完成那一刻算到天黑…），不先演。o.cap：跑條最長幾毫秒（製作面板）。測試用：window.ACT_FAST 為真時立刻跑完，回傳 done 的結果
const ACT_STEP_MAX = 120;   // 超過兩小時（守夜、操練…）不一步步演：一秒半裡走六十步以上，看起來只是更快的瞬移
let ACT_STEP = 0;            // 正在先演一步：這一步的移動補間要拉長到下一步（UI.anim）
function actRing(mins, label, done, o) {
  o = o || {}; const tgt = ACT_AT || (HEAD && (HEAD.kind === 'obj' ? HEAD.at : HEAD.e)); closePanel(); headClose(); stopHold();
  const steps = Math.round(mins / 2);
  ACT = { t0: performance.now(), dur: Math.min(o.cap || 1e9, mins <= 10 ? 500 : mins <= 60 ? 1000 : 1500), label, done, crime: !!o.crime,
    pre: steps >= 2 && mins <= ACT_STEP_MAX && !o.still && !window.ACT_FAST && !dangerNear() ? { steps, n: 0, t0: S.t } : null };
  if (window.ACT_FAST) return actEnd();
  ACT.ta = taStart(label, o, tgt);   // 拿工具朝對象做動作（anim.js）；ACT 一空就收
}
// 每一格：照跑條的進度把世界往前推到該到的那一步；中途死了、被抓、有敵人靠近就停
function actStep(now) {
  const a = ACT, p = a && a.pre; if (!p) return;
  const want = Math.min(p.steps, Math.floor((now - a.t0) / a.dur * p.steps)); if (p.n >= want) return;
  PT_PRE = p; ACT_STEP = Math.max(40, a.dur / p.steps);
  try {
    while (p.n < want) {
      ptAhead();
      if (S.over) { ACT = null; PT_PRE = null; return; }
      if (S.arrest || dangerNear()) { if (!S.arrest) log('有危險靠近，你停了下來。', 'bad'); actCancel(); return; }
    }
  } finally { ACT_STEP = 0; if (PT_PRE === p) PT_PRE = null; }
  hudClock();
}
function actEnd() {
  const a = ACT; ACT = null; CRIMES = [];
  if (a.pre && a.pre.n) { a.pre.i = 0; PT_PRE = a.pre; }
  let r; try { r = a.done(); } finally { ptFlush(); }   // 動作自己沒把先演掉的時間用完（沒叫 passTime、叫得比較短）：照一般的消耗補完
  const cs = CRIMES; CRIMES = null;
  if (cs.length) {   // 這一手有罪：看得見你、卻沒看到的人頭上一個灰色「…」；都沒看到就寫一句
    const saw = new Set(cs.flatMap(c => c.witnesses));
    for (const w of witnesses()) if (!saw.has(w)) markOn(w, 'none', 1400);
    if (!cs.some(c => c.seen) && !/沒有人/.test(lastLog())) log('沒有人注意到。', 'crime');
  }
  return r;
}
// 放棄、被打斷：先演掉的那幾步照一般的消耗（o 空的：沒在做那件事）補上，動作本身沒做
function actCancel() {
  if (!ACT) return; const l = ACT.label, p = ACT.pre; ACT = null;
  if (p && p.n) { p.i = 0; PT_PRE = p; ptFlush(); }
  const t = `你停了手，沒有${l}。`; if (!S.log.slice(-4).some(m => m.t === t)) log(t);   // 同一件事連著停手只說一次（7Q：原本亂撞樹洗了一整排）
}
// 先演的那一步：人走一格的補間從他現在畫在哪裡開始、拉長到下一步，連起來就是平常走路的樣子
{ const an0 = UI.anim; UI.anim = (e, fx, fy) => {
  if (ACT_STEP && ANIM.has(e.id)) { const q = rpos(e, performance.now()); fx = q[0]; fy = q[1]; }
  an0(e, fx, fy); if (ACT_STEP) { const m = ANIM.get(e.id); if (m) m.dur = ACT_STEP; }
}; }
DEED_HOOKS.push((kind, r) => { if (CRIMES) CRIMES.push(r); });

/* ---------- 頭上的記號：眼睛（誰看得到你）、黃「？」起疑、紅「！」看見了、灰「…」沒注意到 ---------- */
const GLYPH = {
  eye: [['..###..', '.##o##.', '##ooo##', '.##o##.', '..###..'], '#e8e0c8'],
  warn: [['.##.', '.##.', '.##.', '.##.', '....', '.##.'], '#ff4a3a'],
  sus: [['.###.', '#...#', '...#.', '..#..', '.....', '..#..'], '#f2c94d'],
  none: [['#.#.#'], '#a9b3b8'],
  talk: [['#######', '.#####.', '..###..', '...#...'], '#f2b441']   // 正在跟他說話（互動卡開著）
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
  else if (HEAD && HEAD.e === e) g = 'talk';
  else if (typeof heartMark === 'function' && heartMark(e)) g = 'heart';   // 有心事想說、等你回報（heart.js）
  if (!g) return; const [rows, col] = GLYPH[g];
  glyph(rows, g === 'warn' && ((now / 260) | 0) % 2 ? '#ffd2c4' : col, sx + 8 - (rows[0].length >> 1), dy - rows.length - 3);
}

/* ---------- 每一格（render.js draw 叫） ---------- */
let SAY_RECTS = [];   // 上一格放好的泡泡（畫面 CSS px：x, y, 寬, 高）
function actPre(now) {
  actStep(now);
  if (ACT && now - ACT.t0 >= ACT.dur) actEnd();
  EYES = S && !S.over && eyesOn() ? witnesses() : null;
  if (HEAD && (HEAD.px !== P.x || HEAD.py !== P.y || PANEL || S.over || S.arrest || (HEAD.e && !validEnt(HEAD.e)))) headClose();
}
// 畫面上的介面框（V2-YE）：泡泡要讓開的矩形（相對 #app 的 CSS px：x, y, 寬, 高）
const UI_BOX = ['clock', 'gnow', 'qhud', 'tutbox', 'jailbox', 'facban', 'log', 'status', 'hintbar', 'bar', 'dpad'];
function uiRects() {
  const a = app.getBoundingClientRect(), out = [];
  for (const id of UI_BOX) { const el = document.getElementById(id); if (!el || el.hidden || !el.offsetHeight) continue; const r = el.getBoundingClientRect(); if (r.width && r.height) out.push([r.left - a.left, r.top - a.top, r.width, r.height]); }
  return out;
}
// 矩形 [x, y, w, h] 撞到任一個障礙：往上下左右四個方向推到剛好離開，挑在畫面裡、又不撞別的、挪得最少的那個；都會撞就挑撞得最少的。hOnly：先試左右（輪盤的泡泡不往下壓到鈕）
function dodge(x, y, w, h, obs, W, H, hOnly) {
  const M = 4, hits = (x, y) => obs.filter(r => x < r[0] + r[2] + M && r[0] - M < x + w && y < r[1] + r[3] + M && r[1] - M < y + h);
  for (let n = 0; n < 6; n++) {
    const hs = hits(x, y); if (!hs.length) break; const r = hs[0];
    const cs = [[r[0] - w - M, y], [r[0] + r[2] + M, y], [x, r[1] - h - M], [x, r[1] + r[3] + M]].filter(([cx, cy]) => cx >= 8 && cx + w <= W - 8 && cy >= 8 && cy + h <= H - 8);
    if (!cs.length) break;
    const cost = ([cx, cy]) => hits(cx, cy).length * 1e5 + Math.abs(cx - x) + Math.abs(cy - y) * (hOnly ? 3 : 1);
    [x, y] = cs.sort((a, b) => cost(a) - cost(b))[0];
  }
  return [x, y];
}
const placeAt = (at, now) => { if (at.length) return scrOf(at[0], at[1]); const p = rpos(at, now); return scrOf(p[0], p[1]); };
function actPost(now) {
  const W = app.clientWidth, H = app.clientHeight, fit = (v, w, max) => clamp(v, 8, max - w - 8);
  { const fb = $('facban'); if (fb) fb.style.zIndex = HEAD ? 3 : ''; }   // 跟人說話時橫幅退到對話卡底下，不蓋住他的話（7D）
  if (HEAD) {
    const at = HEAD.kind === 'obj' ? HEAD.at : HEAD.e, [sx, sy, ts] = placeAt(at, now), w = hmEl.offsetWidth, h = hmEl.offsetHeight;
    if (HEAD.kind === 'obj') {   // 物件旁邊：右邊，玩家站右邊或放不下就左邊
      const right = !(P.x > at[0]) && sx + ts + 6 + w < W - 8;
      hmEl.style.transform = `translate(${Math.round(fit(right ? sx + ts + 6 : sx - w - 6, w, W))}px,${Math.round(fit(sy + ts / 2 - h / 2, h, H))}px)`;
    } else ringPlace(at, now, W, H);
  }
  const placed = SAY_RECTS = [], ui = SAYS.length ? uiRects() : [];   // 相鄰兩人的泡泡會疊在一起：撞到先放的就往上墊高（render.js 的飄字也拿這份去避開）
  for (const s of SAYS.slice()) {
    if (now > s.until && s.next && s.next.length && !(s.at.k && s.at.dead)) sayTurn(s, now);
    if (now > s.until || (s.info && (s.px !== P.x || s.py !== P.y)) || (s.at.k && s.at.dead) || (HEAD && HEAD.e === s.at)) { sayDrop(s); continue; }   // 正在跟他說話：他的話在輪盤的泡泡裡
    const [sx, sy, ts] = placeAt(s.at, now), mx = sx + ts / 2, my = sy + ts / 2, off = mx < 0 || mx > W || my < 0 || my > H;
    if (off && s.chat) { sayDrop(s); continue; }   // 路人閒聊走出畫面就收
    if (s.el.classList.contains('edge') !== off) {   // 說話的人在畫面外：縮成貼邊的一小條「→ 名字：話」，回到畫面再展開
      s.el.classList.toggle('edge', off); s.el.innerHTML = hl(off ? (s.at.k && DEF[s.at.def] ? eName(s.at) + '：' : '') + s.text : s.text, s.cls);
    }
    if (off) s.el.dataset.arr = '↖↑↗←・→↙↓↘'[(my < 0 ? 0 : my > H ? 6 : 3) + (mx < 0 ? 0 : mx > W ? 2 : 1)];
    const w = s.el.offsetWidth, h = s.el.offsetHeight, hit = (x, y) => placed.find(r => x < r[0] + r[2] && r[0] < x + w && y < r[1] + r[3] && r[1] < y + h);
    let x, y;
    if (off) { x = clamp(mx - w / 2, 8, W - w - 8); y = clamp(my - h / 2, 8, H - h - 8); }
    else {
      x = Math.round(fit(sx + ts / 2 - w / 2, w, W)); y = sy - ts * (s.at.k === 'mon' && !window.VB_OFF ? .9 : .35) - h - 6; if (y < 8) y = sy + ts + 6;
      const r0 = hit(x, y);   // 撞到先放的：先往說話的人那一側挪開（看得出是誰說的），挪不開才往上墊高
      if (r0) { const nx = Math.round(sx + ts / 2 >= r0[0] + r0[2] / 2 ? r0[0] + r0[2] + 4 : r0[0] - w - 4); if (nx >= 8 && nx + w <= W - 8 && !hit(nx, y)) x = nx; }
      for (const r of placed) if (x < r[0] + r[2] && r[0] < x + w && y < r[1] + r[3] && r[1] < y + h) y = r[1] - h - 2;
    }
    [x, y] = dodge(x, y, w, h, ui.concat(placed), W, H);   // 不壓介面框、不疊別的泡泡（V2-YE）
    if (s.chat) { const [px, py, pt] = placeAt(P, now); if (x < px + pt && px < x + w && y < py + pt && py < y + h) { sayDrop(s); continue; } }   // 路人的話不蓋住玩家
    placed.push([x, y, w, h]);
    s.el.classList.toggle('dn', y > sy); s.el.style.setProperty('--tx', Math.round(clamp(sx + ts / 2 - x, 12, w - 12)) + 'px');   // 小尾巴指向說話的人
    s.el.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
  }
  if (ACT) {   // 跑條：人物頭上的圓圈（放不下就放腳下）；在演動作時頭頂留給舉起的工具：放腳下（對象在腳下就放身旁）
    const pp = rpos(P, now), t = clamp((now - ACT.t0) / ACT.dur, 0, 1), r = Math.max(9, zoom * 4.2), ta = ACT.ta;
    let cx = (pp[0] * 16 + 8 - camx) * zoom, cy = (pp[1] * 16 - 6 - camy) * zoom - r;
    if (ta) {
      const side = () => { cx = (pp[0] * 16 + 16 - camx) * zoom + r + 6; cy = (pp[1] * 16 + 6 - camy) * zoom; };
      if (ta.ty > P.y) side(); else { cx -= ta.fx * 4 * zoom; cy = (pp[1] * 16 + 18 - camy) * zoom + r; if (cy + r > ctx.canvas.height - 6) side(); }
    } else if (cy - r < 6) cy = (pp[1] * 16 + 18 - camy) * zoom + r;
    ringDraw(cx, cy, r, t, ACT.crime ? '#c79bff' : '#f2b441', ACT.label);
  }
  gainFloats();
}
// 輪盤擺在他身上：泡泡在頭上（高過上排的鈕，玩家站在他上面就再高過玩家；頂到畫面上緣改放到圈下面）；整組放不下就平移進畫面、不壓下方中間那一組（狀態與技能欄）與右下的動作鈕
function ringPlace(e, now, W, H) {
  const [sx, sy, ts] = placeAt(e, now); if (HEAD._ts !== ts) headRender();
  const L = HEAD._lay, bub = hmEl.querySelector('.rgs'), bw = bub.offsetWidth, bh = bub.offsetHeight, [px, py] = placeAt(P, now);
  const prx = px - sx - ts / 2, pry = py - sy - ts / 2;   // 玩家那一格的中心（相對他）
  let bot = -ts / 2 - 6;
  for (const p of L.items) if (Math.abs(p.x) < bw / 2 + 22) bot = Math.min(bot, p.y - 26);
  if (pry < 0 && Math.abs(prx) < bw / 2 + ts / 2) bot = Math.min(bot, pry - ts / 2 - 6);
  let by = bot - bh, dn = false;
  if (sy + ts / 2 + by < 8) { by = L.y0 + L.h + 6; dn = true; }
  let bx = -Math.round(bw / 2); const gx0 = Math.min(L.x0, bx), gx1 = Math.max(L.x0 + L.w, bx + bw), gy0 = Math.min(L.y0, by), gy1 = Math.max(L.y0 + L.h, by + bh);
  let cx = sx + ts / 2, cy = sy + ts / 2;
  cx = clamp(cx, 8 - gx0, W - 8 - gx1);
  let lim = H - 8; const a = app.getBoundingClientRect();
  for (const id of ['status', 'bar']) { const el = $(id); if (!el || !el.offsetHeight) continue; const r = el.getBoundingClientRect(); if (cx + gx0 < r.right - a.left && r.left - a.left < cx + gx1) lim = Math.min(lim, r.top - a.top - 6); }
  cy = Math.max(8 - gy0, Math.min(cy, lim - gy1));
  hmEl.style.width = L.w + 'px'; hmEl.style.height = L.h + 'px';
  hmEl.style.transform = `translate(${Math.round(cx + L.x0)}px,${Math.round(cy + L.y0)}px)`;
  { const [ax, ay] = dodge(cx + bx, cy + by, bw, bh, uiRects(), W, H, true); bx = Math.round(ax - cx); by = ay - cy; }   // 泡泡本身不壓小地圖、眼下、教學框（V2-YE）
  bub.classList.toggle('dn', dn); bub.style.left = (bx - L.x0) + 'px'; bub.style.top = Math.round(by - L.y0) + 'px';
  const hx = sx + ts / 2 - cx, gap = dn ? by - (sy + ts - cy) : (sy - cy) - (by + bh);
  bub.style.setProperty('--tx', Math.round(clamp(hx - bx, 12, bw - 12)) + 'px'); bub.style.setProperty('--tl', Math.round(clamp(gap - 2, 7, 44)) + 'px');
  for (const b of hmEl.querySelectorAll('.hb')) {   // 貼著畫面左右邊的鈕：標籤改放內側，不出畫面
    const p = HEAD._pos[+b.style.getPropertyValue('--i')], x = cx + p.x, flip = (p.c < -.2 && x - 160 < 0) || (p.c > .2 && x + 160 > W);
    b.style.setProperty('--c', flip ? -p.c : p.c);
  }
  hmEl.classList.toggle('alt', (typeof SEE_ALL !== 'undefined' && SEE_ALL) || !!(S && S.tut));   // 按住 Alt：每顆的名字都出來（跟名牌同一個習慣，see.js）；新手村教學期間一直出，先認圖示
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

/* ---------- 拿到東西、花錢得錢：人物頭上往上飄「＋[圖示] 名稱 ×幾」「＋幾兩」，交出去、被拿走飄「－…」（跟上一格比） ---------- */
// 同時最多三行，其餘排隊；同一樣剛飄起來又來（連採幾次）就合併數量。新局、讀檔（S 換了）不飄；
// 自己在交易、箱子裡搬，用掉、丟下的不飄（gainSync：當成本來就這樣）；開著面板時少了東西（製作扣料）不飄
let GAIN = null; const GAINQ = [], GAIN_MAX = 3;
const gainText = (id, n) => (n > 0 ? '＋' : '－') + (id === 'gold' ? Math.abs(n) + ' 兩' : `${ITEMS[id] ? ITEMS[id].n : id} ×${Math.abs(n)}`);
const gainCol = (id, n) => (n < 0 ? '#e8a090' : id === 'gold' ? '#ffe27a' : '#efe6cf');
function gainSnap() { const g = { S, gold: P.gold, n: {} }; for (const it of P.inv) g.n[it.id] = (g.n[it.id] || 0) + it.n; return g; }
function gainSync() { if (S && P) GAIN = gainSnap(); }
function gainPush(id, d, now) {
  const m = GAINQ.find(f => f.gid === id && f.gn * d > 0) || FLOATS.find(f => f.gid === id && f.gn * d > 0 && now - f.t0 < 600);
  if (m) { m.gn += d; m.text = gainText(id, m.gn); return; }
  GAINQ.push({ ent: P, x: P.x, y: P.y, gid: id, gn: d, ic: id, sm: 1, text: gainText(id, d), color: gainCol(id, d), dur: 1500 });
}
let GAIN_T = 0;
function gainFloats() {
  const g = gainSnap(), now = performance.now();
  if (GAIN && GAIN.S === S) {
    if (g.gold !== GAIN.gold) gainPush('gold', g.gold - GAIN.gold, now);
    const ids = new Set(Object.keys(g.n).concat(Object.keys(GAIN.n)));
    for (const id of ids) { const d = (g.n[id] || 0) - (GAIN.n[id] || 0); if (d > 0 || (d < 0 && !PANEL)) gainPush(id, d, now); }
  } else { GAINQ.length = 0; FLOATS = FLOATS.filter(f => !f.gid); }
  GAIN = g;
  const live = FLOATS.filter(f => f.gid && now - f.t0 < f.dur).length;
  if (GAINQ.length && live < GAIN_MAX && now - GAIN_T >= 250) {   // 新的一行從頭上出來，先前的往上推一行（疊成一列，不交錯）
    for (const f of FLOATS) if (f.gid && now - f.t0 < f.dur) f.lane = (f.lane || 0) + 1;
    const f = GAINQ.shift(); f.t0 = GAIN_T = now; f.lane = 0; FLOATS.push(f);
  }
}
// 自己動手搬的：交易、箱子、吃用、丟下
for (const fn of ['buy', 'sell', 'takeFrom', 'putInto', 'useItem', 'dropItem']) { const f0 = window[fn]; window[fn] = function () { const r = f0.apply(this, arguments); gainSync(); return r; }; }

/* ---------- 撞物件：設好小選單的位置；什麼都沒發生又寫了一句話（採過了、不能做…），那句話也冒在物件上 ---------- */
// 要花時間的採集（樹、採集點、礦脈、屍體 skin.js）：走路撞上去第一下只冒說明，緊接著對同一格再撞一下（或按 F）才動手；換了方向、走開了、過了時間就重算（7Q：亂走撞到樹就撿柴一小時）
// F、滑鼠點旁邊那格是故意的：一下就做（BUMP_F）
let BUMP1 = null, BUMP_F = 0, MV_N = 0;   // BUMP1：第一下撞的是哪格；BUMP_F：F 或點滑鼠進來的（不問）；MV_N：走了幾步（含撞）
{ const tm0 = tryMove; tryMove = function () { MV_N++; return tm0.apply(this, arguments); }; }
const slowBump = (k, h) => !!h && !h.off && !h.need && (!!NODE_AT[k] || [O.TREE, O.PINE, O.DEADTREE, O.VEIN_FE, O.BONEDUST].includes(OB[k]));
function bumpAsk(k, x, y, h) {   // h：{ act, t }（屍體自己給）；沒給照物件的提示
  if (!h) { h = objHint(k); if (!slowBump(k, h)) h = null; }
  const b = BUMP1; BUMP1 = null;
  if (BUMP_F || !h || (b && b.k === k && b.t === S.t && b.x === P.x && b.y === P.y && MV_N - b.n <= 1)) return false;
  BUMP1 = { k, t: S.t, x: P.x, y: P.y, n: MV_N }; stopHold();
  say([x, y], `再撞一下或按 F：${h.act}・約${/^\d/.test(h.t) ? ' ' : ''}${h.t}`, { info: 1 }); return true;
}
function objBump(x, y) {
  if (OB[K(x, y)] === O.WIDE) { const r = wideRoot(K(x, y)); x = r % MW; y = (r / MW) | 0; }   // 寬物件的其餘格：當成撞本體那格
  if (bumpAsk(K(x, y), x, y)) return;
  const l0 = S.log[S.log.length - 1], t0 = S.t, h = objHint(K(x, y)), q0 = [SAY_N, FLOATS.length, mapId(), P.x, P.y].join(); ACT_AT = [x, y]; stopHold();
  if (h && h.need && h.off) log(needLine(ODEF[OB[K(x, y)]].n, h.need), 'bad');   // 缺東西、做不了：說缺什麼、去哪弄，跟提示列同一句（hint.js need）
  else interactObj(x, y);
  ACT_AT = null;
  if (h && S.log[S.log.length - 1] === l0 && S.t === t0 && !PANEL && !HEAD && !ACT && !S.over && q0 === [SAY_N, FLOATS.length, mapId(), P.x, P.y].join()) log(needLine(ODEF[OB[K(x, y)]].n, h.st || '現在沒有什麼能做的'));   // 看起來能互動的，撞了至少有一句話
  const l1 = S.log[S.log.length - 1];
  if (l1 !== l0 && S.t === t0 && !PANEL && !HEAD && !ACT && !dangerNear()) { say([x, y], l1.t, { info: 1 }); if (!l1.c) { l1.c = 'bg'; UI.log(); } if (l0 && l0.t === l1.t) { S.log.pop(); UI.log(); } }   // 連撞同一樣：泡泡照出，日誌不重複記同一句；只是說明的降成背景（訊息列不洗版，hud2.js）   // 撞了只是說明：照說明泡泡的規矩（只留一個、走開就收）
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
{ const bd0 = bumpDir; bumpDir = function (d) { BUMP_F = 1; try { return bd0(d); } finally { BUMP_F = 0; } }; }   // F（含選方向）：直接動手，不問
// F 的順序（V2-RD）：面前（臉朝的那格）有人或能做的事 → 腳下有東西就撿（地上的、作物藥圃）→ 身邊別的方向只有一樣能做的就做它（好幾樣就問方向）
// → 面前地上有東西：走過去撿 → 面前那樣現在沒事可做也說為什麼 → 都沒有才說身邊沒東西。G 照舊只撿腳下
function interactKey() {
  if (!canAct()) return;
  const f = P.face || [P.fx || 1, 0];
  if (touchable(f)) return bumpDir(f);
  if (pickHere()) return pickup();
  const c = DIRS.filter(d => touchable(d));   // 面前那樣現在沒事可做（田今天澆過了），旁邊有能做的（屍體、魚影）就做旁邊的
  if (c.length === 1) return bumpDir(c[0]);
  if (c.length) { PICKDIR = 1; return log('身邊不只一樣東西：按方向鍵選哪一邊，Esc 取消。'); }
  const fx = P.x + f[0], fy = P.y + f[1];
  if (inb(fx, fy) && S.gitems.some(g => g.x === fx && g.y === fy) && !entAt(fx, fy) && passable(fx, fy)) { if (tryMove(f[0], f[1], false) && P.x === fx && P.y === fy && !ACT && !S.over && !S.arrest) pickup(); return; }
  if (!touchable(f, 1) && wePetF()) return;   // 跟著你的寵物（ally_ai.js）
  return touchable(f, 1) ? bumpDir(f) : log('身邊沒有可以按 F 的東西。');
}
// 包一層 UI.refresh：頭上按鈕裡的數字（銀兩、成功率）跟著變
{ const r0 = UI.refresh; UI.refresh = () => { r0(); if (HEAD && HEAD.kind === 'ent') headRender(); }; }
