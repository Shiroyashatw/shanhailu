'use strict';
/* V2-UA 互動與回饋：人頭上的按鈕、物件旁的小選單、說明與對話泡泡、跑條、目擊的眼睛與反應記號、拿到東西的飄字、F 互動。
 * 規則都不在這裡：對人的選項照 panel_talk.js talkOpts、動作照原本的函式（gather.js、hand.js、game.js…），這裡只管怎麼進去、動手時怎麼演。 */

document.head.insertAdjacentHTML('beforeend', `<style>
#onmap { position: absolute; inset: 0; pointer-events: none; z-index: 4; }
#onmap > * { position: absolute; left: 0; top: 0; }
/* 互動卡：畫面下方中央、技能列上面；左邊是人（頭像、名字、職位、好感、在做什麼），右邊是他說的話與動作格子，危險的動作另一排 */
.tc { width: 640px; display: grid; grid-template-columns: 152px 1fr; pointer-events: auto; background: linear-gradient(180deg, rgba(29, 45, 55, .97), rgba(18, 28, 35, .97)); border: 2px solid #070b0e; box-shadow: inset 0 2px 0 #9a7432, inset 0 0 0 1px #4a6774, inset 0 0 0 3px #0e171d, 4px 4px 0 rgba(0, 0, 0, .45); }
.tc-who { display: grid; justify-items: center; align-content: start; gap: 2px; padding: 12px 10px 10px; text-align: center; background: rgba(8, 13, 17, .45); box-shadow: inset -1px 0 0 #2b414c; }
.tc-who .pf { width: 70px; height: 70px; margin-bottom: 4px; padding: 3px; background: #0b1216; box-shadow: inset 0 0 0 1px var(--accent), 0 0 0 2px #070b0e; }
.tc-who .pf img { width: 64px; height: 64px; display: block; image-rendering: pixelated; }
.tc-who .nm { font: 700 21px/1.2 var(--f-story); color: var(--paper); letter-spacing: .04em; }
.tc-who .rl { font: 12px/1.45 var(--f-ui); color: var(--muted); }
.tc-who .rl b { display: block; font-weight: 500; color: #c9b98f; }
.tc-who .fv { display: flex; align-items: center; gap: 5px; margin-top: 4px; font: 12px/1.3 var(--f-ui); color: var(--paper); }
.tc-who .fv .hearts { font-size: 12px; letter-spacing: 1px; color: #f06a78; } .tc-who .fv .hearts i { font-style: normal; color: #3a4a52; }
.tc-who .fv .bad { color: var(--danger); }
.tc-who .fv b { padding: 0 4px; font: 700 11px/16px var(--f-ui); color: #0d141a; background: var(--good); animation: fvd 1.2s ease-out; } .tc-who .fv b.dn { background: var(--danger); }
@keyframes fvd { from { transform: translateY(-6px); opacity: 0; } 30% { transform: none; opacity: 1; } }
.tc-who .fv2 { font: 11.5px/1.3 var(--f-ui); color: var(--muted); }
.tc-who .st { margin-top: 4px; padding-top: 6px; width: 100%; border-top: 1px dashed #2f4651; font: 12px/1.45 var(--f-ui); color: #b9c9c4; }
.tc-main { display: grid; align-content: start; gap: 7px; padding: 10px 14px 6px; min-width: 0; }
.tc .bub { position: static; width: auto; max-width: none; padding: 2px 2px 8px; font: 17px/1.55 var(--f-story); color: var(--paper); background: none; box-shadow: none; border-bottom: 1px solid #2b414c; border-radius: 0; }
.tc .bub::after { display: none; }
.tc .row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
.tc .row:empty { display: none; }
.tc.c4 .row.g { grid-template-columns: repeat(4, 1fr); } .tc.c4 .row.g .hb img { width: 20px; height: 20px; }
.tc.sub .row.g { display: none; }
.tc .row.sub { padding: 8px; background: rgba(8, 13, 17, .5); box-shadow: inset 0 0 0 1px #3a5561; }
.tc .row.sub.red { box-shadow: inset 0 0 0 1px #7a3a36; background: rgba(40, 14, 14, .45); }
.tc .cap { grid-column: 1 / -1; font: 700 11.5px/1 var(--f-ui); letter-spacing: .12em; color: var(--muted); }
.tc .row.sub.red .cap, .tc .dz .cap { color: #e0897e; }
.tc .dz { display: flex; align-items: center; gap: 6px; padding-top: 7px; border-top: 1px solid #3a2a2c; }
.tc .dz .cap { flex: none; width: auto; margin-right: 4px; }
.hb { position: relative; display: flex; align-items: center; gap: 8px; min-width: 0; height: 42px; padding: 0 8px 0 7px; text-align: left; background: #1a2a33; border: 2px solid #070b0e; box-shadow: inset 0 0 0 1px #33505c, 2px 2px 0 rgba(0, 0, 0, .4); transition: background .08s; }
.hb img { flex: none; width: 24px; height: 24px; image-rendering: pixelated; }
.hb span { display: grid; min-width: 0; }
.hb span b { font: 700 15px/1.25 var(--f-story); color: var(--paper); white-space: nowrap; }
.hb small { font: 11px/1.35 var(--f-ui); color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.hb kbd { position: absolute; left: -5px; top: -7px; min-width: 16px; padding: 0 3px; font: 700 10.5px/15px var(--f-ui); text-align: center; color: var(--ink); background: #8fa5a0; box-shadow: 1px 1px 0 #070b0e; }
.hb:hover:not(:disabled), .hb.on { background: #243844; box-shadow: inset 0 0 0 1px var(--accent), 2px 2px 0 rgba(0, 0, 0, .4); }
.hb:hover:not(:disabled) kbd, .hb.on kbd { background: var(--accent); }
.hb:active:not(:disabled) { transform: translate(1px, 1px); }
.hb.on { background: #3a2547; }
.hb.crime span b { color: var(--crime); } .hb.danger span b { color: #ffb3a8; }
.tc .dz .hb, .tc .row.sub.red .hb { background: #2a1a1c; box-shadow: inset 0 0 0 1px #6a3430, 2px 2px 0 rgba(0, 0, 0, .4); }
.tc .dz .hb span b, .tc .row.sub.red .hb span b { color: #ff9a8c; }
.tc .dz .hb:hover:not(:disabled), .tc .row.sub.red .hb:hover:not(:disabled), .tc .dz .hb.on { background: #3e1f1f; box-shadow: inset 0 0 0 1px var(--danger), 2px 2px 0 rgba(0, 0, 0, .4); }
.tc .dz .hb { height: 38px; } .tc .dz .hb small { display: none; } .tc .dz .hb.on small, .tc .dz .hb:hover small { display: block; }
.hb:disabled { cursor: not-allowed; background: #151f25; } .hb:disabled img { opacity: .35; filter: grayscale(1); } .hb:disabled span b { color: #6d7d80; } .hb:disabled small { color: #b08a6a; } .hb:disabled kbd { background: #4a5558; }
.tc .tl { min-height: 17px; font: 11.5px/1.5 var(--f-ui); color: #7f948f; text-align: right; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.tc .tl:empty::before { content: attr(data-k); }
.om { display: grid; gap: 4px; width: max-content; min-width: 180px; max-width: 270px; padding: 9px 9px 8px; pointer-events: auto; background: linear-gradient(180deg, rgba(29, 45, 55, .97), rgba(18, 28, 35, .97)); border: 2px solid #070b0e; box-shadow: inset 0 0 0 1px #4a6774, 3px 3px 0 rgba(0, 0, 0, .45); }
.om h3 { margin: 0 0 2px; padding-bottom: 5px; font: 700 16px/1.3 var(--f-story); color: var(--accent); border-bottom: 1px solid #2b414c; }
.om p { margin: 0 0 3px; font: 12px/1.5 var(--f-ui); color: var(--muted); white-space: pre-line; }
.om .opt { min-height: 32px; padding: 3px 9px; gap: 8px; font-size: 14px; }
.om .opt kbd { width: 16px; height: 16px; font-size: 10px; }
.bub { width: max-content; max-width: 260px; padding: 5px 12px 6px; font: 15px/1.5 var(--f-story); color: var(--paper); background: rgba(12, 19, 24, .94); border-radius: 9px; box-shadow: 0 0 0 1px #4a6774, 2px 3px 0 rgba(0, 0, 0, .35); white-space: pre-line; text-shadow: 0 1px 0 #000; }
.bub::after { content: ''; position: absolute; left: var(--tx, 50%); bottom: -7px; margin-left: -7px; border: 7px solid transparent; border-bottom: 0; border-top-color: rgba(12, 19, 24, .94); }
.bub.dn::after { bottom: auto; top: -7px; border: 7px solid transparent; border-top: 0; border-bottom-color: rgba(12, 19, 24, .94); }
.bub.npc { color: var(--npc); }
.bub.chat { max-width: 220px; font-size: 14px; color: #e6dcc4; background: rgba(12, 19, 24, .86); animation: bubIn .18s ease-out; }
.bub.chat::after { border-top-color: rgba(12, 19, 24, .86); } .bub.chat.dn::after { border-top-color: transparent; border-bottom-color: rgba(12, 19, 24, .86); }
@keyframes bubIn { from { opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .hb { transition: none; } .bub.chat, .tc-who .fv b { animation: none; } }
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
function headClose() { HEAD = null; hmEl.innerHTML = ''; hmEl.className = ''; $('log').style.width = ''; }
function headRows() { return HEAD.kind === 'obj' ? [HEAD.opts] : HEAD.rows(); }
function headRender() {
  if (!HEAD) return headClose();
  if (HEAD.kind === 'obj') {
    hmEl.className = 'om';
    hmEl.innerHTML = `<h3>${esc(HEAD.title)}</h3>${HEAD.text ? `<p>${esc(HEAD.text)}</p>` : ''}`
      + HEAD.opts.map((o, i) => `<button class="opt${o.cls ? ' ' + o.cls : ''}" type="button" data-act="c" data-arg="${i}"${o.dis ? ' disabled' : ''}><kbd>${i + 1}</kbd><span>${esc(o.label)}</span></button>`).join('');
    return;
  }
  const e = HEAD.e, rows = headRows(), act = headActive(rows), sub = rows.length > 1, red = HEAD.sub === 1 || HEAD.sub === 2;
  const btn = (o) => hbHTML(o, act.indexOf(o), e), main = rows[0].filter(o => !isDanger(o)), dz = rows[0].filter(isDanger);
  hmEl.className = 'tc' + (sub ? ' sub' : '') + (main.length > 9 ? ' c4' : '');
  hmEl.innerHTML = talkCardWho(e) + `<div class="tc-main"><div class="bub npc">${esc(HEAD.line || '……')}</div>`
    + `<div class="row g">${main.map(btn).join('')}</div>`
    + (dz.length ? `<div class="dz"><span class="cap">動手</span>${dz.map(btn).join('')}</div>` : '')
    + rows.slice(1).map(r => `<div class="row sub${red ? ' red' : ''}"><span class="cap">${HEAD.sub === 3 ? '人情' : red ? '下手——被人看見就是犯罪' : '再選一樣'}</span>${r.map(btn).join('')}</div>`).join('')
    + `<div class="tl" data-k="1–${Math.min(9, act.length)} 選・Esc ${sub ? '收回' : '離開'}・走開就結束"></div></div>`;
}
// 動手的事（下手、動武、劫道…）跟一般的分開，放最後一排、紅色
const DANGER_ACTS = ['crime', 'attack', 'toll', 'kill', 'knock'];
const isDanger = (o) => DANGER_ACTS.includes(o.act) || /danger/.test(o.cls || '');
// 數字鍵對到哪幾顆：物件是選單；人是展開的那一排（下手、人情…），沒展開就是一般的在前、動手的在後
function headActive(r) { r = r || headRows(); return HEAD.kind === 'obj' || r.length > 1 ? r[r.length - 1] : r[0].filter(o => !isDanger(o)).concat(r[0].filter(isDanger)); }
// 沒寫說明的動作補一句
const HB_DESC = { talk: () => '閒聊幾句', gift: (e) => `現在好感 ${Math.round(e.aff || 0)}`, pet: (e) => `現在好感 ${Math.round(e.aff || 0)}`, back: () => '收起這一排', wake: () => '他睡得正熟' };
function hbHTML(o, i, e) {
  const [ic, w] = HB[o.act] || ['ui_talk', o.label], lb = untag(o.label), name = lb.length <= 2 ? lb : untag(w);
  let ds = untag(o.extra) || (HB_DESC[o.act] ? HB_DESC[o.act](e) : '');
  if (!lb.includes(name) || /？/.test(lb)) ds = lb + (ds ? '・' + ds : '');   // 「住一晚」補在說明前面；「打聽傳聞」已經有「傳聞」就不重複
  const on = (o.act === 'crime' && (HEAD.sub === 1 || HEAD.sub === 2)) || (o.act === 'ties' && HEAD.sub === 3) || (o.act === 'attack' && HEAD.atk);
  return `<button class="hb ${o.cls || ''}${on ? ' on' : ''}" type="button" data-act="${o.act}"${o.arg !== undefined ? ` data-arg="${o.arg}"` : ''} data-tip="${esc(ds.startsWith(lb) ? ds : lb + (ds ? '・' + ds : ''))}"${o.dis ? ' disabled' : ''}>`
    + `${i >= 0 && i < 9 ? `<kbd>${i + 1}</kbd>` : ''}<img src="${icoURL(ic)}" alt=""><span><b>${esc(name)}</b>${ds ? `<small>${esc(ds)}</small>` : ''}</span></button>`;
}
// 按下一顆：照原本面板的 on 處理；之後人走開或不能再互動就收起來
function headDo(act, arg) {
  const h0 = HEAD; if (!h0) return;
  if (h0.kind === 'obj') { const o = h0.opts[+arg]; if (!o || o.dis) return; headClose(); if (o.fn) o.fn(); return; }
  const f = h0.on[act]; if (f) f.call(h0, arg);
  if (HEAD === h0) { if (!validEnt(h0.e)) headClose(); else headRender(); }
}
hmEl.addEventListener('click', (ev) => { const b = ev.target.closest('[data-act]'); if (!b || b.disabled) return; b.blur(); headDo(b.dataset.act, b.dataset.arg); });
hmEl.addEventListener('mouseover', (ev) => { const b = ev.target.closest('.hb'), tl = hmEl.querySelector('.tl'); if (tl) tl.textContent = b ? b.dataset.tip : ''; });   // 卡最下一行：滑過的那顆的完整說明
hmEl.addEventListener('mouseleave', () => { const tl = hmEl.querySelector('.tl'); if (tl) tl.textContent = ''; });
// 數字鍵：照 headActive 的順序（卡上 kbd 的數字），物件是選單的第幾項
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
  headOpen({ kind: 'obj', at: [k % MW, (k / MW) | 0], crime: owned, title: (kind === 'door' ? '上鎖的門' : '上鎖的箱子') + `（鎖 ${cur} 級）`,
    text: owned ? '撬鎖被人看見是犯罪；失手可能折斷開鎖針。' : '失手可能折斷開鎖針。',
    opts: [{ label: n ? `撬鎖・成功率 ${lockChance(cur)}%` : `撬鎖（${needItem('pick', '鎮上的店沒得買')}）`, cls: owned ? 'crime' : '', dis: !n, fn: () => pickLock(kind, k) }] });
};

/* ---------- 泡泡 ---------- */
// at：人（跟著走）或 [x, y] 格子。info：看資訊的，人一走開就收。chat：路人閒聊（chatter.js）——別的話一冒出來，閒聊的泡泡全收掉讓路
let SAY_N = 0;   // 冒過幾個泡泡（objBump 看撞了有沒有反應；路人閒聊不算）
function say(at, text, o) {
  o = o || {}; if (!text) return; if (!o.chat) SAY_N++;
  for (const s of SAYS.slice()) if (s.at === at || (s.at.length && at.length && s.at[0] === at[0] && s.at[1] === at[1]) || (s.chat && !o.chat)) sayDrop(s);
  const el = document.createElement('div'); el.className = 'bub' + (o.chat ? ' chat' : at.k ? ' npc' : ''); el.textContent = text; onmap.appendChild(el);
  SAYS.push({ at, el, info: o.info, chat: o.chat, px: P.x, py: P.y, until: performance.now() + (o.ms || 2600 + text.length * (o.info ? 140 : 80)) });
}
function sayDrop(s) { s.el.remove(); SAYS.splice(SAYS.indexOf(s), 1); }

/* ---------- 跑條 ---------- */
// 動手要花的時間：關掉面板與選單，人物頭上一圈慢慢填滿（真實時間照遊戲時間分三檔），跑完才呼叫 done（出結果）。
// 兩小時以內的：跑條期間遊戲時間一步步（2 分鐘）往前，別人照常走、時鐘跟著跳（game.js PT_PRE）；跑完 done 裡的 passTime 只補玩家那一半。
// 期間按移動鍵或 Esc 放棄、有敵人靠近被打斷：已經過去的時間算數（世界真的動了），動作沒做成、不擲骰。開始時身邊就有敵人的、更長的照舊跑完才一次過時間。
// o.crime：這是壞事，跑條時看得到你的人頭上有眼睛。o.still：實際花的時間跟跑條寫的不一樣（只花一手、照完成那一刻算到天黑…），不先演。測試用：window.ACT_FAST 為真時立刻跑完，回傳 done 的結果
const ACT_STEP_MAX = 120;   // 超過兩小時（守夜、操練…）不一步步演：一秒半裡走六十步以上，看起來只是更快的瞬移
let ACT_STEP = 0;            // 正在先演一步：這一步的移動補間要拉長到下一步（UI.anim）
function actRing(mins, label, done, o) {
  o = o || {}; closePanel(); headClose(); stopHold();
  const steps = Math.round(mins / 2);
  ACT = { t0: performance.now(), dur: mins <= 10 ? 500 : mins <= 60 ? 1000 : 1500, label, done, crime: !!o.crime,
    pre: steps >= 2 && mins <= ACT_STEP_MAX && !o.still && !window.ACT_FAST && !dangerNear() ? { steps, n: 0, t0: S.t } : null };
  if (window.ACT_FAST) return actEnd();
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
  log(`你停了手，沒有${l}。`);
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
const placeAt = (at, now) => { if (at.length) return scrOf(at[0], at[1]); const p = rpos(at, now); return scrOf(p[0], p[1]); };
function actPost(now) {
  const W = app.clientWidth, H = app.clientHeight, fit = (v, w, max) => clamp(v, 8, max - w - 8);
  if (HEAD) {
    const at = HEAD.kind === 'obj' ? HEAD.at : HEAD.e, [sx, sy, ts] = placeAt(at, now), w = hmEl.offsetWidth, h = hmEl.offsetHeight;
    if (HEAD.kind === 'obj') {   // 物件旁邊：右邊，玩家站右邊或放不下就左邊
      const right = !(P.x > at[0]) && sx + ts + 6 + w < W - 8;
      hmEl.style.transform = `translate(${Math.round(fit(right ? sx + ts + 6 : sx - w - 6, w, W))}px,${Math.round(fit(sy + ts / 2 - h / 2, h, H))}px)`;
    } else {   // 互動卡：畫面下方中央、技能列上面（不蓋住地圖中央的人）
      const sk = $('skills'), top = sk && sk.offsetHeight ? sk.offsetTop : H - 60, bar = $('bar'), x = Math.max(8, Math.min((W - w) / 2, (bar ? bar.offsetLeft : W) - w - 10));
      const [, ey, ets] = placeAt(at, now), [, py, pts] = placeAt(P, now), low = Math.max(ey + ets, py + pts) + 8 > top - h - 10;   // 人站得太低會被卡蓋住：卡改放畫面上方
      hmEl.style.transform = `translate(${Math.round(x)}px,${Math.round(low ? 12 : Math.max(8, top - h - 10))}px)`;
      $('log').style.width = Math.round(Math.max(220, x - 22)) + 'px';   // 訊息列讓出卡的位置（headClose 還原）
    }
  }
  const placed = SAY_RECTS = [];   // 相鄰兩人的泡泡會疊在一起：撞到先放的就往上墊高（render.js 的飄字也拿這份去避開）
  for (const s of SAYS.slice()) {
    if (now > s.until || (s.info && (s.px !== P.x || s.py !== P.y)) || (s.at.k && s.at.dead)) { sayDrop(s); continue; }
    const [sx, sy, ts] = placeAt(s.at, now), w = s.el.offsetWidth, h = s.el.offsetHeight, hit = (x, y) => placed.find(r => x < r[0] + r[2] && r[0] < x + w && y < r[1] + r[3] && r[1] < y + h);
    let x = Math.round(fit(sx + ts / 2 - w / 2, w, W)), y = sy - ts * .35 - h - 6; if (y < 8) y = sy + ts + 6;
    const r0 = hit(x, y);   // 撞到先放的：先往說話的人那一側挪開（看得出是誰說的），挪不開才往上墊高
    if (r0) { const nx = Math.round(sx + ts / 2 >= r0[0] + r0[2] / 2 ? r0[0] + r0[2] + 4 : r0[0] - w - 4); if (nx >= 8 && nx + w <= W - 8 && !hit(nx, y)) x = nx; }
    for (const r of placed) if (x < r[0] + r[2] && r[0] < x + w && y < r[1] + r[3] && r[1] < y + h) y = r[1] - h - 2;
    if (s.chat) { const [px, py, pt] = placeAt(P, now); if (x < px + pt && px < x + w && y < py + pt && py < y + h) { sayDrop(s); continue; } }   // 路人的話不蓋住玩家
    placed.push([x, y, w, h]);
    s.el.classList.toggle('dn', y > sy); s.el.style.setProperty('--tx', Math.round(clamp(sx + ts / 2 - x, 12, w - 12)) + 'px');   // 小尾巴指向說話的人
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
  const l0 = S.log[S.log.length - 1], t0 = S.t, h = objHint(K(x, y)), q0 = [SAY_N, FLOATS.length, mapId(), P.x, P.y].join(); ACT_AT = [x, y]; stopHold();
  if (h && h.need && h.off) log(needLine(ODEF[OB[K(x, y)]].n, h.need), 'bad');   // 缺東西、做不了：說缺什麼、去哪弄，跟提示列同一句（hint.js need）
  else interactObj(x, y);
  ACT_AT = null;
  if (h && S.log[S.log.length - 1] === l0 && S.t === t0 && !PANEL && !HEAD && !ACT && !S.over && q0 === [SAY_N, FLOATS.length, mapId(), P.x, P.y].join()) log(needLine(ODEF[OB[K(x, y)]].n, h.st || '現在沒有什麼能做的'));   // 看起來能互動的，撞了至少有一句話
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
  return touchable(f, 1) ? bumpDir(f) : log('身邊沒有可以互動的東西。');
}
// 包一層 UI.refresh：頭上按鈕裡的數字（銀兩、成功率）跟著變
{ const r0 = UI.refresh; UI.refresh = () => { r0(); if (HEAD && HEAD.kind === 'ent') headRender(); }; }
