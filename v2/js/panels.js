'use strict';
/* HUD 與面板 */
/* ---------- HUD ---------- */
function setBar(id, f, txt) { const el = $(id); el.querySelector('b').style.width = clamp(f * 100, 0, 100) + '%'; el.querySelector('.n').textContent = txt; }
// 內容沒變就不重建（每步都畫 HUD：重建會讓滑鼠停著的那一格閃、也白花時間）
const htmlIf = (el, h) => { if (el._h !== h) { el._h = h; el.innerHTML = h; } };
// 時鐘與日期（跑條一步步走時只更新這兩行，act.js）
function hudClock() {
  const D = SHL_DATA, TS = D.TIME_STR, t = S.t, y = TM.yearOf(t);
  $('c-time').innerHTML = `${TS.phase[TM.phaseOf(t)]} <span>${String(hour()).padStart(2, '0')}:${String(clockT() % 60).padStart(2, '0')}</span> ${TS.weather[wxNow()]}`;
  $('c-date').innerHTML = `${D.YEAR_NAMES[y] || y + 1}年${D.SEASONS[TM.seasonOf(t)]}・第 ${TM.dayOfSeason(t)} 日${festLabel()}`;   // 節名、獸潮（fest.js）
}
function refreshHUD() {
  if (!S) return;
  $('s-name').textContent = P.name; $('s-org').textContent = SHL_DATA.ORIGINS[0].name;
  const lost = corruptLost(); setBar('b-hp', P.hp / (maxHp() + lost), `${Math.max(0, Math.ceil(P.hp))}/${maxHp()}`); hpBarEaten(lost);   // 侵蝕吃掉的那段（mist.js）
  { const sg = (k, v) => { const g = stageOf(k, v); return g.color ? '・' + g.name : ''; };   // 飽食、精神（＝100−疲累）：到了不是「充足／清醒」那檔就把檔名寫在條上（PB）
    setBar('b-sat', P.sat / 100, Math.round(P.sat) + sg('food', P.sat)); setBar('b-fat', (100 - P.fat) / 100, Math.max(0, Math.round(100 - P.fat)) + sg('fat', P.fat)); }
  const qi = qiOn(); $('b-qi').classList.toggle('off', !qi); setBar('b-qi', qi ? P.qi / maxQi() : 0, qi ? `${Math.floor(P.qi)}/${maxQi()}` : '—');   // 氣（magic.js）：沒學術法是暗的空條
  { const r = qi ? P.qi / maxQi() : 1, c = $('b-qi').classList; c.toggle('lo', r <= 0.3 && r > 0.15); c.toggle('vlo', r <= 0.15); }   // 快見底：跟生命同一組門檻（feel.js feelLv）
  $('s-gold').textContent = P.gold; $('s-karma').textContent = karmaName(P.karma);
  let tags = '';
  if (P.wanted) tags += `<span class="tag wanted${P.wanted < 2 ? ' sus' : ''}"${tipAt('wanted')}>${tierName()}</span>`;
  if (P.stance) tags += `<span class="tag stance"${tipAt('stance')}>動武中</span>`;
  if (P.shadow > 0) tags += `<span class="tag shadow"${tipAt('shadow')}>影行</span>`;
  // 餓、累的檔名寫在飽食、精神條上（PB），牌子只剩寒意
  for (const [k, v] of [['cold', P.cold || 0]]) { const g = stageOf(k, v); if (g.color) tags += `<span class="tag" style="color:${STAGE_C[g.color]}"${tipAt('stage:' + k)}>${g.name}</span>`; }
  if (loadTier() >= 2) tags += `<span class="tag" style="color:${LOAD_C[loadTier()]}"${tipAt('load')}>${LOAD_NAME[loadTier()]}</span>`;
  if (P.wanted && P.law && P.law.fugitive) tags += `<span class="tag wanted"${tipAt('fugitive')}>在逃</span>`;
  if (P.forbid || P.ageAdd) tags += `<span class="tag" style="color:#ff8aa0"${tipAt('forbid')}>禁術・${wuAge()} 歲</span>`;   // 禁術的痕跡（forbid.js）
  for (const e of S.ents) if (e.follow && !e.dead) tags += `<span class="tag pal"${tipAt('pal:' + e.id)}>${esc(eName(e))}</span>`;
  htmlIf($('tags'), waTags(tags + corruptTags() + sickTags() + campTags() + combatTags() + lightTags() + stirTags()));   // waTags：補小圖示（see51.js）
  hudClock();
  $('c-place').textContent = regionName(P.x, P.y);
  $('bar').classList.toggle('wanted', !!P.wanted); $('a-stance').classList.toggle('on', !!P.stance);
  drawMini(); renderSkillBar(); renderQuestHUD(); stipRefresh();
}
UI.refresh = () => { refreshHUD(); if (PANEL && PANEL.live) renderPanel(); };
UI.log = () => {
  if (!S) return; const open = logEl.classList.contains('open'), arr = S.log.slice(open ? -90 : -7);
  logEl.innerHTML = arr.map((m, i) => `<p class="${m.c}${!open && i < arr.length - 3 ? ' old' : ''}">${m.c === 'npc' ? sayPages(m.t).map(t => hl(t, m.c)).join('<br>') : hl(m.t, m.c)}</p>`).join('');   // 人說的話一句一行（act.js sayPages）
  if (open) logEl.scrollTop = logEl.scrollHeight;
};
UI.float = (x, y, text, color) => FLOATS.push({ x, y, text, color, t0: performance.now(), dur: 950 });
UI.emote = (e, text) => FLOATS.push({ ent: e, x: e.x, y: e.y, text, color: text === '♥' ? '#f08a9a' : '#ffe27a', t0: performance.now(), dur: 1500, bubble: 1 });
UI.anim = (e, fx, fy) => ANIM.set(e.id, { type: 'move', fx, fy, t0: performance.now(), dur: 120 });
UI.bump = (e, dx, dy) => ANIM.set(e.id, { type: 'bump', dx, dy, t0: performance.now(), dur: 160 });
UI.flash = (e) => FLASH.set(e.id, performance.now() + 280);
UI.stopAuto = () => { auto = null; };

/* ---------- 面板框架 ---------- */
function openPanel(def) { headClose(); PANEL = def; modal.hidden = false; held = null; auto = null; tipEl.style.display = 'none'; renderPanel(); }
function closePanel() { PANEL = null; modal.hidden = true; gtipHide(); }
function renderPanel() {
  if (!PANEL) return; GTIP = []; gtipHide(); const r = PANEL.render(); if (!PANEL) return;
  const sc = panelEl.querySelectorAll('.list, .grid'), tops = Array.from(sc, el => el.scrollTop);
  panelEl.className = 'panel ' + (r.cls || '');
  panelEl.innerHTML = `<header><h2>${r.title}</h2>${PANEL.locked ? '' : '<button class="x" type="button" data-act="close" aria-label="關閉">✕</button>'}</header><div class="body">${r.body}</div>`;
  panelEl.querySelectorAll('.list, .grid').forEach((el, i) => { if (tops[i]) el.scrollTop = tops[i]; });
  let n = 0; if (!PANEL.nokbd) panelEl.querySelectorAll('.opt').forEach(b => { n++; if (n <= 9) b.insertAdjacentHTML('afterbegin', `<kbd>${n}</kbd>`); });
}
function validEnt(e) { return !e.dead && !isHostile(e) && e.st !== 'f' && mdist(e, P) <= (e.xam ? 3 : 2) && !S.arrest && !S.over; }
let GCLK = null;   // 格子：同一格 400ms 內點兩下、或 Shift＋點＝面板的預設動作（dbl）
panelEl.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-act]'); if (!b || !PANEL || b.disabled) return; const act = b.dataset.act, p0 = PANEL;
  if (act === 'close') { if (!p0.locked && !(p0.bye && p0.bye())) closePanel(); return; }
  const h = p0.on && p0.on[act]; if (h) h.call(p0, b.dataset.arg);
  if (b.classList.contains('gc') && p0.dbl) {
    const now = performance.now(), k = act + '|' + b.dataset.arg, dbl = ev.shiftKey || (GCLK && GCLK.k === k && now - GCLK.t < 400);
    GCLK = dbl ? null : { k, t: now }; if (dbl && PANEL === p0) p0.dbl();
  }
  if (PANEL === p0 && p0.e && !validEnt(p0.e)) closePanel(); else if (PANEL) renderPanel();
});
modal.addEventListener('pointerdown', (ev) => { if (ev.target === modal && PANEL && !PANEL.locked && !(PANEL.bye && PANEL.bye())) closePanel(); });
// 共用的小零件（V2-LE）：分頁、空狀態、圖示格子（不是物品的東西：差事、軍令、術、人）、「？」說明。格子與「？」滑過去都用 grid.js 那張說明卡
const tabsHTML = (list, cur, act) => `<div class="tabs">${list.map(([a, t, c]) => `<button class="tab${String(a) === String(cur) ? ' on' : ''}${c ? ' ' + c : ''}" type="button" data-act="${act || 'pg'}" data-arg="${a}">${t}</button>`).join('')}</div>`;
const emptyHTML = (t) => `<div class="empty">${t}</div>`;
// Tab／Shift+Tab：面板自己沒接 Tab 的，點第一排分頁的下一頁（說明頁是大類那一排）；沒有分頁的照舊不理（input.js 呼叫）
function panelTabKey(back) {
  const row = panelEl.querySelector('.tabs'), L = row ? Array.from(row.querySelectorAll('button[data-act]:not([hidden]):not(:disabled)')) : [];
  if (L.length < 2) return false;
  const i = L.findIndex(b => b.classList.contains('on')); L[(i + (back ? -1 : 1) + L.length) % L.length].click(); return true;
}
// cells：[{ ic 圖示網址, n 名稱, br 右下角的字, act, arg, sel, dim, tip 說明卡（HTML，第一行自動是名稱）}]；rows 至少畫幾列
function cellsHTML(cells, rows) {
  const h = cells.map(c => { const g = GTIP.push([null, `<b>${c.n}</b>${c.tip ? '\n' + c.tip : ''}`]) - 1;
    return `<button class="gc${c.sel ? ' sel' : ''}${c.dim ? ' dim' : ''}" type="button"${c.act ? ` data-act="${c.act}" data-arg="${c.arg}"` : ''} data-g="${g}" aria-label="${esc(String(c.n).replace(/<[^>]+>/g, ''))}"><img src="${c.ic}" alt="">${c.br !== undefined && c.br !== '' ? `<b class="br v">${c.br}</b>` : ''}</button>`; });
  if (rows === 0) return `<div class="cellrow">${h.join('')}</div>`;   // 0：一排，不補空格
  const min = Math.max((rows || 1) * GRID_COLS, Math.ceil(h.length / GRID_COLS) * GRID_COLS);
  return `<div class="grid">${h.join('')}${'<span class="gc none"></span>'.repeat(min - h.length)}</div>`;
}
// 一段長說明收進「？」：滑過去看
const qHTML = (text) => `<button class="qm" type="button" data-g="${GTIP.push([null, text]) - 1}" aria-label="說明">？</button>`;
const optHTML = (o) => `<button class="opt ${o.cls || ''}" type="button" data-act="${o.act}"${o.arg !== undefined ? ` data-arg="${o.arg}"` : ''}${o.dis ? ' disabled' : ''}><span>${o.label}</span>${o.extra ? `<em>${o.extra}</em>` : ''}</button>`;
// whoHTML、interactPanel、tradePanel、giftPanel 在 panel_talk.js
function itemInfo(I) { const a = []; if (I.dmg) a.push('傷害 ' + I.dmg.join('–')); if (I.armor) a.push('護甲 +' + I.armor); if (I.cap) a.push('負重 +' + I.cap); if (I.warm) a.push('禦寒 +' + I.warm); if (I.sat) a.push('飽食 +' + I.sat); if (I.heal) a.push('生命 +' + I.heal); if (I.fat) a.push('疲累 ' + (I.fat > 0 ? '+' : '') + I.fat); if (I.buff) a.push('行竊更不易被發現'); if (I.v) a.push('價值 ' + I.v); return a.join(' · '); }
// 兩格面板（grid.js）：左邊你的背包、右邊對方的東西。點一格選中，下方一條寫名稱與按鈕；雙擊或 Shift＋點＝直接做
// 背包照種類排（兵甲→吃食→藥→材料→雜物，panel_char.js INV_TABS），同類照名字、品級；只排畫面，P.inv 的順序不動
const invRank = (it) => INV_TABS.findIndex(t => t[0] === invTab(ITEMS[it.id]));
const invCmp = (a, b) => invRank(a) - invRank(b) || ITEMS[a.id].n.localeCompare(ITEMS[b.id].n, 'zh-Hant') || gIdx(gradeOf(b)) - gIdx(gradeOf(a)) || P.inv.indexOf(a) - P.inv.indexOf(b);
const bagList = () => P.inv.filter(it => ITEMS[it.id].t !== 'quest').sort(invCmp);
// 每個東西面板底下那一行按鍵（寫法一致）：tab、enter 是這個面板的 Tab、Enter 做什麼；沒有就不寫
const keyLine = (tab, enter) => `<p class="keyl"><b>方向鍵</b> 選格${tab ? `・<b>Tab</b> ${tab}` : ''}${enter ? `・<b>Enter</b> ${enter}` : ''}・<b>數字鍵</b> 下方按鈕・<b>Esc</b> 關上</p>`;
const bagMark = (it) => { const i = P.inv.indexOf(it); if (eqOn(i)) return 'E'; const b = barSlots().findIndex(s => s.k === 'item' && s.id === it.id); return b >= 0 ? String(b + 1) : ''; };   // 已裝備、技能欄第幾格
const purseOf = (e) => (e.gold > 0 ? [{ id: 'gold', n: 1, purse: 1 }] : []);   // 錢袋：只看得出鼓不鼓（folk.js purseText）
// 方向鍵在選中的那一邊移動（沒選就從左邊第一格開始）；Enter＝雙擊
function pairKey(p, c, sides) {
  if (c === 'Enter' || c === 'NumpadEnter') { if (p.sel) p.dbl(); renderPanel(); return true; }
  if (c === 'Tab') {   // 換到另一邊（有東西的那邊）的第一格
    const j = p.sel ? sides.findIndex(s => s[0] === p.sel[0]) : -1;
    for (let d = 1; d <= sides.length; d++) { const s = sides[(j + d) % sides.length]; if (s[1].length) { p.sel = [s[0], 0]; p.msg = ''; break; } }
    renderPanel(); gridScroll(); return true;
  }
  const side = p.sel ? p.sel[0] : sides[0][0], list = sides.find(s => s[0] === side)[1], at = p.sel ? p.sel[1] : -1, n = gridStep(c, list.length, at);
  if (n === null) return false; p.sel = n < 0 ? null : [side, n]; p.msg = ''; renderPanel(); gridScroll(); return true;
}
function stealPanel(e) {
  openPanel({ live: 1, e, msg: '', sel: null,
    mine() { return e.stoleDay === stealDay() ? [] : purseOf(e).concat(e.inv); },
    render() {
      const ch = stealChance(e) + '%', his = this.mine(), it = this.sel && this.sel[0] === 'h' ? his[this.sel[1]] : null;
      const eyes = witnesses().filter(x => x !== e).length;
      const note = `每人每天一次，一次拿一樣。失手${e.st === 's' ? '可能把他吵醒' : '會被他當場抓住'}。${eyes ? `附近有 ${eyes} 個人看得到你。` : '附近沒人看著。'}`;
      const L = gridHTML(his, { act: 'pick', arg: (x, k) => 'h' + k, br: () => ch, sel: (x, k) => it === x, tip: (x) => (x.purse ? purseText(e.gold) + '\n' : '') + `得手 ${ch}` });
      const R = gridHTML(bagList(), { mark: bagMark });
      const btn = optHTML({ act: 'take', label: '下手', extra: '得手 ' + ch, cls: 'crime', dis: !it }) + optHTML({ act: 'back', label: '收手' });
      const bar = gbarHTML(it, btn, this.msg ? `<span class="bad">${esc(this.msg)}</span>` : it ? '' : (e.stoleDay === stealDay() ? HS.done + '。' : his.length ? '' : '對方身上沒有值得下手的東西。'));
      return { title: `扒竊<small>${esc(eName(e))}</small>`, cls: 'g2w', body: `<p class="note warn tline">${note}</p>${g2HTML([esc(eName(e)) + '身上', '', L], ['你的背包', '', R])}${bar}${keyLine('', '下手')}` };
    },
    dbl() { this.on.take.call(this); },
    key(c) { return pairKey(this, c, [['h', this.mine()]]); },
    on: { pick(a) { this.sel = ['h', +a.slice(1)]; this.msg = ''; },
      take() { if (!this.sel) return; const i = this.sel[1] - purseOf(e).length; this.sel = null; const r = stealAttempt(e, i); this.msg = r === 'caught' ? '' : lastLog(); if (r === 'caught' && PANEL === this) closePanel(); },
      back() { closePanel(); } } });
}
// 搜身（打倒、迷倒之後）：舊版一次搜走全部，這裡先看得到他身上有什麼
function searchPanel(e) {
  openPanel({ live: 1, e, sel: null,
    render() {
      const his = (e.gold > 0 ? [{ id: 'gold', n: e.gold }] : []).concat(e.inv), it = this.sel ? his[this.sel[1]] : null;
      const L = gridHTML(his, { act: 'pick', arg: (x, k) => 'h' + k, sel: (x) => it === x }), R = gridHTML(bagList(), { mark: bagMark });
      const btn = optHTML({ act: 'all', label: HS.search, extra: HS.searchNote, cls: 'crime' }) + optHTML({ act: 'back', label: '算了' });
      return { title: `${HS.search}<small>${esc(eName(e))}</small>`, cls: 'g2w', body: `${g2HTML([esc(eName(e)) + '身上', '', L], ['你的背包', '', R])}${gbarHTML(it, btn, his.length ? '' : '他身上什麼都沒有。')}${keyLine('', HS.search)}` };
    },
    dbl() { this.on.all.call(this); },
    key(c) { return pairKey(this, c, [['h', (e.gold > 0 ? [1] : []).concat(e.inv)]]); },
    on: { pick(a) { this.sel = ['h', +a.slice(1)]; }, all() { searchDown(e); }   /* 跑條（act.js），結果寫在訊息列、身上飄拿到的東西 */, back() { downPanel(e); } } });
}
function containerPanel(k) {
  const c = S.cont[k], owned = c.z >= 0 && !c.free;
  openPanel({ live: 1, sel: null,
    side() { return this.sel && (this.sel[0] === 'c' ? c.items[this.sel[1]] : bagList()[this.sel[1]]); },
    render() {
      const it = this.side(), mine = this.sel && this.sel[0] === 'p';
      const note = (c.free ? '<p class="note ok tline">你的客房櫃子。放在這裡的東西不會被沒收。</p>' : owned ? `<p class="note warn tline">${ownerName(c.z)}的東西，拿走被看見就是偷竊${c.holy ? '（廟裡的香油箱）' : ''}。${sleepersIn(c.z) ? '屋裡有人睡著。' : ''}</p>` : '') + (c.evid ? '<p class="note tline">鎮衙的證物箱，收的是差役查扣的東西。</p>' : '');
      const L = gridHTML(c.items, { act: 'pick', arg: (x, i) => 'c' + i, sel: (x) => it === x, drag: (x, i) => 'c:' + i, zone: 'box' }), R = gridHTML(bagList(), { act: 'pick', arg: (x, i) => 'p' + i, sel: (x) => it === x, mark: bagMark, drag: (x, i) => 'p:' + i, zone: 'mine' });
      const btn = (!it ? '' : mine ? [1, 5, 'all'].map(n => optHTML({ act: 'put', arg: n, label: n === 'all' ? '全放入' : '放入 ' + n })).join('') : optHTML({ act: 'take', label: '拿走', cls: owned ? 'crime' : '' }))
        + (!owned && c.items.length ? optHTML({ act: 'all', label: '全拿' }) : '');   // 別人的東西一樣一樣偷，不給全拿
      const hint = c.items.length ? '' : '裡面空了。';
      return { title: ODEF[OB[k]].n, cls: 'g2w', body: `${note}${g2HTML(['裡面', '', L], ['你的背包', '', R])}${gbarHTML(it, btn + optHTML({ act: 'close', label: '關上' }), it ? '' : hint)}${keyLine('換邊', '拿一樣、放一個')}` };
    },
    dbl() { if (this.sel[0] === 'c') this.on.take.call(this); else this.on.put.call(this, 1); },
    key(c0) { return pairKey(this, c0, [['c', c.items], ['p', bagList()]]); },
    // 拖曳（drag.js）：裡面的拖到背包＝拿走（整樣，跟按鈕一樣）；背包的拖進來＝放入一個，按住 Shift 整疊
    drop(src, dst, go, shift) {
      const [a, x] = src.split(':'), i = +x;
      if (a === 'c' && dst === 'mine' && c.items[i]) { if (go) { this.sel = null; takeFrom(k, i); } return ''; }
      if (a === 'p' && dst === 'box' && bagList()[i]) { if (go) { this.sel = ['p', i]; this.on.put.call(this, shift ? 'all' : 1); this.sel = null; } return ''; }
      return null;
    },
    on: { pick(a) { this.sel = [a[0], +a.slice(1)]; },
      take() { const i = this.sel[1]; this.sel = null; takeFrom(k, i); if (c.items.length && PANEL === this) this.sel = ['c', Math.min(i, c.items.length - 1)]; },   // 停在下一樣：連按 Enter 一樣一樣拿
      all() { this.sel = null; while (c.items.length) { const n = c.items.length; takeFrom(k, 0); if (c.items.length === n) break; } },
      put(n) { const it = bagList()[this.sel[1]]; for (let m = n === 'all' ? it.n : +n; m > 0 && P.inv.includes(it); m--) putInto(k, P.inv.indexOf(it)); if (!P.inv.includes(it)) this.sel = null; } } });
}
UI.container = containerPanel;
// UI.lockPrompt、UI.choice、UI.info（物件旁的小選單、說明泡泡）在 act.js
// 盤查、緝拿、牢房、鎮衙的面板在 panel_law.js
UI.death = () => {
  openPanel({ locked: 1,
    render() { const o = S.over; return { title: '你倒下了', body: `<p class="say me">第 ${o.day} 天，你被${esc(o.cause)}擊倒，眼前一黑。</p><p class="note">${deathNote()}</p><div class="opts">${optHTML({ act: 'up', label: '睜開眼睛' })}</div>` }; },
    on: { up() { closePanel(); revive(); UI.log(); } } });
};

// 說明面板：八頁，內容照現在程式的按鍵與規則；第一次開（歡迎）只有第一頁
// 按鍵分組（V2-YE）：每組一張小卡，左邊鍵帽、右邊一句話；鍵名用空白分開，「/」「+」「…」是連接字不畫成鍵；不像鍵名的（白爪、100）畫成小標
const helpKeys = (groups) => `<div class="kgs">${groups.map(([h, rows, two]) => `<section class="kg${two ? ' two' : ''}"><h4>${h}</h4>${rows.map(([k, t]) => `<div class="kr"><span class="kks">${k.split(' ').map(x => /^[/+…]$/.test(x) ? `<i>${x}</i>` : !/^\d{2,}$/.test(x) && /^[!-~←→↑↓＋－]|^(空白|左鍵|滾輪|方向)$/.test(x) ? `<kbd>${x}</kbd>` : `<b>${x}</b>`).join('')}</span><span>${t}</span></div>`).join('')}</section>`).join('')}</div>`;
const kv = (rows, keys) => `<div class="keys">${rows.map(([k, t]) => `${keys || /^[!-~]/.test(k) ? `<kbd>${k}</kbd>` : `<b>${k}</b>`}<span>${t}</span>`).join('')}</div>`;
function helpPages() {
  const nm = (id) => BLD[BIDX[id]].n, who = (d) => DEF[d].n, inn = NPCS.find(d => d.inn).n, hh = (m) => hhmm(m);
  return [
    ['基本操作', helpKeys([
      ['走路', [['W A S D', '走一格（1 分鐘）；撞上人或東西就是打交道'], ['↑ ↓ ← →', '方向鍵也一樣'], ['左鍵', '點地面走過去；點身邊的東西一下就做，點自己撿'], ['空白', '等一回合（2 分鐘）'],
        ['R', '鎮上歇 1 小時；鎮外露宿'], ['V', '上馬・下馬（騎馬跨圖快三成）'], ['滾輪 / ＋ －', '縮放畫面']]],
      ['互動', [['F', '對面前的人或東西；沒有就撿腳下'], ['G', '只撿腳下的東西、作物'], ['E', '野外探查（1 小時）'],
        ['1 … 0', '撞人後選他頭上的按鈕'], ['Alt', '按住：看所有人的名牌'], ['Esc', '收選單、關面板；放棄做到一半的事'], ['撞兩下', '樹、礦、屍體：第一下只說明，再撞或按 F']]],
      ['面板', [['I', '背包'], ['C', '角色・人物誌'], ['H', '說明'], ['L', '展開紀錄'], ['M', '大地圖'], ['J', '勢力'], ['P', '在自己家佈置'], ['T', '世界鐘停・走'],
        ['1–9 / Enter', '面板裡選、用'], ['Tab / ← →', '換頁、換邊']], 1],
      ['戰鬥', [['Q', '動武：撞到誰都打（拿弓弩是射箭）'], ['Shift + 方向', '往那個方向打'], ['1–8', '用技能列那一格'], ['Z / X', '防禦／待機，喘口氣'], ['Y / U', '拿火把點面前的東西、著火時打滾／火矢']]]])
      + '<p class="note">花時間的事（撬鎖、採集、撿柴…）頭上一圈填滿才算數。技能列上方那行小字說腳下能撿什麼、面前能做什麼；橘字是缺什麼、去哪弄。'
      + '<span class="hl-leg">訊息與對話裡的字色：<span class="hl-p"><i></i>人</span><span class="hl-d"><i></i>地方</span></span></p>'],   // 圖例（V2-ZF，hl.js）：跟上一行同一段，不多佔一格間距（1280×800 不能捲）
    ['生活', kv([['飽食 · 疲累', '下方技能列兩側的量表。餓了在背包選食物按「吃」；太累要睡覺'],
      ['睡覺', `到${nm('hy_inn')}找${inn}「住宿」（${INN.rest} 兩起），睡客房的床到天亮，生命回滿、疲累歸零。也能喝碗熱湯；半夜掌櫃睡了，撞櫃台自己舀一碗、錢放碗裡`],
      ['買賣', '撞店主點頭上的「買賣」。每家店有營業時段，打烊了滑鼠移到店主或店門上看幾點開門。店只收自己那一類的貨，議價熟練與口才讓價錢好一些'],
      ['委託', `${nm('hy_board')}門口的委託榜隨時能看，揭榜與交差要在 ${hh(Q_HOURS[0])}–${hh(Q_HOURS[1])}。接下的委託列在狀態卡下面`],
      ['看病', `${nm('hy_apoth')}的店主能看診；${nm('hy_shrine')}能治療傷勢、請符`],
      ['好感', '多交談、送禮，鎮民會跟你熟起來；得罪人他會記仇'],
      ['倒下', `醒在那一區最近的鎮，收你一半銀兩，多半還帶著傷；身上有案就直接進牢`]])],
    ['野外', kv([['出鎮', `南門外有${MAPS.wild.areas.filter(a => a[0] !== '亂葬古窯').map(a => a[0]).join('、')}`],
      ['採集', '閃著星星的是採集點，走近描黃邊。撞第一下看說明，再撞一下或按 F 就採（藥草半小時、礦 2 小時）。每處一天一次，06:00 天亮補回；季節、天候、前一天下雨會變'],
      ['撿柴', `撞鎮外的樹兩下（或按 F）撿柴（${SHL_DATA.CAMP.GATHER.h} 小時），雨雪天撿到的是濕柴`],
      ['露宿', '鎮外按 R：坐一會兒、生火（柴，有火折子就不用鑽木）、睡到天亮。撞營火可以添柴、烹食、煉藥'],
      ['寒意', '冬天、夜裡、雨雪天在野外會冷；靠營火取暖，回鎮進屋就退'],
      ['打獵', '撞獸跡追蹤（1 小時），會知道野獸往哪去；獸跡旁可以先下捕獸夾。打死的野獸撞屍體兩下（或按 F）剝皮取肉（見「剝皮取肉」）'],
      ['小心', '附近有敵人時不能採、不能撿柴、不能休息'],
      ['變動的地方', '荒野裡會冒出流寇營、獸巢、遊方市集（07–17 開）、塌出來的遺跡、災後廢墟、祭前的野壇，過幾天就散。客棧打聽、閒聊會聽到（營的消息有時是套子）；走近了才看得清。地圖上虛圈是聽說的，實點是看過的'],
      ['路上的事', '官道與野徑上偶爾有人等著幫忙（頭上黃「！」）：商隊、鏢車、迷路的藥農、路倒的人、撿骨人、逃兵。傍晚沒人管就照它的結局收掉']])],
    ['戰鬥與技能列', helpKeys([
      ['出手', [['撞敵人', '就是攻擊'], ['Q', '動武開關：撞到誰都打；拿弓弩是射最近的'], ['1–8', '技能列：本事、符、藥、食物'], ['Z', '防禦：到下次出手前少受傷，不流血不中毒'], ['X', '待機：疲累 −4'],
        ['← → / 左鍵', '身邊不只一個敵人時選目標，Esc 取消']]],
      ['看敵人', [['白爪', '普攻'], ['黃！', '蓄力，下一手必重擊：防禦或走開'], ['紅！', '重擊'], ['血滴', '流血（紅）・吸血（紫）・毒（綠）'], ['盾', '防禦'], ['紫圈', '要唸咒'], ['星星', '失衡']]],
      ['光環', [['紫', '唸咒，填滿就施術'], ['橘', '蓄力，填滿就重擊'], ['打斷', '填滿前打到失衡就斷；盾擊必斷，首領身上其他招五成']]],
      ['後搖', [['100', '走一格、普攻'], ['80', '防禦'], ['70', '道具'], ['60', '待機']]]])
      + `<p class="note">後搖越長，敵人越常出手。技能列在角色面板（C）的熟練頁放上／拿下；符、藥、食物在背包選了按「放上技能列」。弓弩點 ${BOW_RANGE} 格內的敵人就射。</p>`],
    ['暗的一面', kv([['下手', '撞人點最後一顆「下手」展開第二排：扒竊（每人每天一次）、威嚇、動手、下藥（要蒙汗藥）'],
      ['撬鎖', '上鎖的門與箱子要開鎖針，鎖分 1–4 級，滑鼠移上去看等級；失手可能折斷開鎖針'],
      ['偷', '拿別人家箱櫃裡、田裡的東西都算偷'],
      ['目擊', '醒著、看得到你的人頭上有眼睛（闖進別人家、展開下手、動手時才顯示）。黃「？」起疑，紅「！」看見了、會去報官，被叫來的差役也是紅「！」。夜裡大家睡著；關上的門擋得住視線'],
      ['通緝', `狀態卡上的紅標。差役照檔次盤查、要你補罰金或直接拿人；到${nm('hy_board')}可以繳罰金、自首，右下也有「向差役自首」`],
      ['鎮外', '出了鎮沒有差役管；南門到岔口那段官道還算鎮上的'],
      ['銷贓', '野徑岔口的黑攤收贓物：撞攤子找攤主。贓物 20 天後記號才淡；黑攤也能洗貨（三成，兩天後取）'],
      ['違禁', '粗鹽、生鐵合計超過 16 件算違禁；帶著贓物或違禁從南門進鎮可能被查，查到沒收、記走私'],
      ['劫道', '天星行商每天三趟走南門、岔口到獸徑南口；撞上去「要買路錢」，有護衛要先打倒或迷倒護衛，行商會丟下貨擔'],
      ['暗買主', '在黑攤成交兩次後，攤主會告訴你夜裡棚戶窄巷有人收貨，價錢比黑攤好'],
      ['貨郎', '野外地點偶爾有挑擔的貨郎（白天、天氣不壞時），誰的生意都做、不報官，只是貴']])],
    ['古窯', kv([['進去', '亂葬古窯在鎮外，走上大窯的窯口'],
      ['照明', `裡頭漆黑，沒光只看得見身邊兩格。提燈與燈油（${nm('hy_market')}有賣）或柴＋火折子做的火把，在背包裡選「點燈」「點火把」`],
      ['每天換', '06:00 換一座，同一天進去路一樣；打過的不回來'],
      ['兩層', `${GY.floorNames.join('、')}，走上樓梯上下；回到入口的樓梯可以撤出`],
      ['陷阱', '走著可能察覺陷阱；察覺了撞上去拆，或繞開'],
      ['窯裡的東西', '異樣與事件、舊火塘（歇腳、生火、睡）、礦脈與骨粉堆（挖）、寶箱'],
      ['回程卷軸', `${nm('hy_market')}有賣，在背包裡「讀」，讀完回到窯口外；被打斷要重讀`]])],
    ['製作與術', kv([['打造', `${nm('hy_smith')}的鐵砧、鍛爐`], ['煉藥', `${nm('hy_apoth')}的桌子；營火邊也行（要行腳藥爐）`],
      ['烹食', `${nm('hy_inn')}的爐子、營火（番薯直接丟進營火烤）`], ['皮件', `${nm('hy_leather')}的皮架與鞣皮桶（要皮匠行的皮匠）`],
      ['畫符', `${nm('hy_shrine')}的香案，或帶著符筆匣`], ['借用', '店裡的工作台要開門、店主在才借得到，滑鼠移上去看'],
      ['學術', `${Object.entries(ZHU_TEACH).map(([d, ids]) => who(d) + '教' + ids.map(i => SP[i].name).join('、')).join('，')}（撞他按「請教」）；殘卷、殘頁在背包裡「研讀」`],
      ['氣', '學會第一個祝或咒才有。角色面板的「術」頁可以打坐、把術放上技能列']])],
    ['紅霧與侵蝕', kv([['紅霧潮', '吹了兩天以上的西風就起紅霧：前兆一天（傍晚西邊的天發紅、鎮上的人會提），來襲最多三天，過後兩天。一年最多四次'],
      ['看天色', '鎮外按 R 露宿選單裡「看天色」；野營 50 起看得出紅霧潮、颶風這類大變天的前兆'],
      ['來襲', '枯骨獸徑整片罩在紅霧裡：待在裡面每 4 小時侵蝕 +1；夜裡那一帶的獸有四成換成紅霧妖（撲面侵蝕 +3，防禦時 +1）。貨郎不出門'],
      ['過後', '枯骨獸徑長出一叢血苔（一次採兩份，懸壺社收），三天內採到稀有品的機會大；偶爾也有霧蘭'],
      ['侵蝕', '下方狀態牌「侵蝕 n」，最多 30。每點讓生命上限 −1（最低 10），生命條右端暗紫紅那段就是被吃掉的'],
      ['降侵蝕', '客棧住一晚 −10；鎮煞丹 −10（古方：霧蘭 2、夜交藤 2、蜜、文火，配得出來就悟得出）'],
      ['巫祝', '腐骨沼最南端，沉淵祭窟封著的洞口前守著兩個祭窟巫祝：會唸血霧咒（18–24，侵蝕 +2），看到紫圈就上去打斷']])],
    ['行會與節慶', kv([['行會', `找代表的人選「行會」，可以兼任：${Object.values(GUILD).map(G => `${G.n}（${who(G.who)}）`).join('、')}`],
      ['入會', '交出行會要的東西（有的還要幫工）就能入會，之後領差事、累積聲望升階；角色面板的「身分」頁看進度'],
      ['節慶', '十二神祭、窯神祭、山神祭、關前祭、歲除、新正、神墜日、放燈夜。日期旁會標節名，廣場擺供桌（上供、幫忙）與祭攤；有些店休市。每個節在哪裡過、能做什麼看「歲時」頁'],
      ['獸潮', '前一天鎮上會有人說。獸潮那幾天野外的獸變多、藥水漲價'],
      ['鎮上的動靜', '鎮上偶爾出事：遭賊、打架、走水、缺藥、糧荒、墳地鬧屍、颶風寒流之後的善後……下方狀態牌多一塊「鎮上：…」，滑過去看說明。頭上有黃「！」的人撞上去就能處理，按鈕上寫著成數；沒人管的到期會漲價、少上架、店關門，你在鎮上的人緣也會掉']])],
    ['行會的活', kv([['行醫', `懸壺社。${nm('hy_apoth')}、渡陰關藥攤開門時有病人坐著或躺著；撞病人看症狀（不到藥師重症只看到「？」），社徒以上從背包挑藥餵（半小時）。對症收診金、聲望與醫名，不對症人走藥也沒了。藥師每天能買一份藥鋪留的稀有藥材`],
      ['探脈', '窯幫把頭以上。撞赤石廢礦的岩壁（2 小時）：成了岩壁一閃變成礦點，十日後枯竭（窯頭二十日）；同一帶五日一次。窯頭可以把礦脈位置賣回窯幫'],
      ['設陷・追獵', '山獵盟獵手以上：踩到夾子的野獸站不穩；在獸跡選「追獵」，地上出現一串腳印，跟到盡頭牠還沒發覺，先打就是伏擊。異獸必取內丹。老獵能留陷（隔天收生肉、獸皮，兩日不收就沒了）、問獸潮'],
      ['軍械・落款', '洪爐會。行會面板切換落款：不落款店家只出八成，有匠印的良品在鐵鋪多一成（格子左下的紅印）。匠徒學制式刀槍（一爐三件），渡陰關軍械坊照官單收；爐匠接軍械差事送過去'],
      ['硝皮', '皮匠行皮匠以上。撞皮匠鋪的鞣皮桶，三張獸皮硝 1 小時得一張熟皮。老師傅用完整獸皮做的皮件必為良品']])],
    ['官道與乘黃車', kv([['官道西段', `灰窯原往西的官道走到圖邊（約 ${MAPS.wild.exits.find(e => e.to === 'guandao').hours} 小時）。由東往西：十里亭、官道驛站、石橋（南邊有淺灘）、廢烽台（夜裡有逃兵）、渡陰關`],
      ['驛站', `茶攤的${DEF.np_zhang.n}賣粗茶（${YZ.tea} 兩・疲累 −10、飽食 +10），長凳上能小睡 2 小時（${YZ.nap} 兩・疲累 −20）；${DEF.np_ma.n}的天星騾車什麼都收（九折），貨每天換。驛站不留宿`],
      ['渡陰關', `邊關，有${['dy_market', 'dy_inn', 'dy_smith', 'dy_board'].map(id => BLD[BIDX[id]].n).join('、')}、廣場的藥攤與關樓。行情照渡陰關（鹽、鐵貴）；${DEF.np_ge.n}那裡住一晚、打聽傳聞；朝外的大門封死，出關要軍令`],
      ['王法', '渡陰關也有守關兵，跟灰窯鎮一樣看見就管；兩邊的通緝是同一筆。在渡陰關被抓關進守關營房，罰金、自首找關樓的丁老七'],
      ['乘黃車', `四站互通：灰窯南門外、官道驛站、渡陰關東門外、鎮西東口關外。官道上一站 ${COACH_FARE['hy-yz']} 兩、兩站 ${COACH_FARE['hy-dy']} 兩，一站約 1 小時；往鎮西遠、貴些（見「馬與驛站」）。路上不出事。${COACH_HOURS[0]}–${COACH_HOURS[1]} 點發車；颶風、紅霧潮來襲的日子停駛；身上有案不載。撞車或找驛丞「乘車」`]])],
    ['渡陰關的日子', kv([['委託榜', '募兵處門口也有委託榜，每天補到三張：採集、討伐、送貨。送貨要押金，包裹送到另一個鎮的榜前交差，押金退還'],
      ['人緣', `渡陰關的人緣跟灰窯鎮分開算。關樓找${DEF.np_ding.n}捐（10 兩 +1，一天兩次）；熟了${DEF.np_ge.n}、嚴鐵娘、苦參會打招呼、算便宜`],
      ['入關查稅', '從東門進關，守關兵會攔到路上、頭上冒紅「！」；選項就在他頭上：給查、塞錢、亮身分或硬闖。違禁品查到就沒收'],
      ['私鹽道', `${DEF.np_ge.n}知道一條從南邊山崖石縫鑽進後巷的小路：給錢學，夠熟了白教。學會後那幾格石頭走得過去`],
      ['鬼市', '在黑攤做過兩筆以後，夜裡（20–5 點）後巷掛起紅燈籠、鋪開草蓆。黑水牙郎只收不賣：贓物七五折、超量違禁品九折，再抽一成五；也能洗贓（三成、兩天）'],
      ['突查', '鬼市每晚一成機會被突查：守關兵衝進後巷、頭上紅「！」。被堵到會搜身；巷子西頭的矮牆可以翻（跑條）。其他門板都鎖著'],
      ['關前祭', '秋季廿二傍晚，關前廣場擺供桌、點燈籠：交還軍牌換賞錢，或替死在關外的人守夜']])],
    ['骰坊與鬥坑', kv([['開門', '鬼市開著的夜裡（20–5 點），後巷 x16 那扇門是骰坊、x19 是鬥坑，門開著就走進去；白天、突查那一夜門閂著。另外兩扇（寄魂鋪、暗診）還鎖著'],
      ['湊廿一', `撞牌桌或南邊那張凳子入座。押 ${CASD.bj.bet[0]}–${CASD.bj.bet[1]} 兩，兩副牌、莊家軟十七要牌、天生廿一賠 1.2 倍，能加倍、不能分牌；同桌三家是真的鎮民或過路客。一晚 ${CASD.bj.hands} 把，一把 ${CASD.bj.mins} 分鐘`],
      ['搖錢匣', `一拉 ${CASD.slot.cost} 兩、轉三輪：三帝江 80、三旋龜 30、三當康 15、三文鰩 8、雜三獸退本、有空齒就沒了；三飛車開累積獎（${CASD.slot.pot.base} 兩起、每拉加一點、別人也會開走）。按住空白鍵一直拉，一晚 ${CASD.slot.pulls} 拉`],
      ['大贏', `一晚淨贏 ${CASD.watch.net} 兩以上或開了飛車：骰爺記住你，之後 ${CASD.watch.days} 天身上帶 ${CASD.watch.cash} 兩以上在關裡走，可能有兩個人遠遠吊著；出了關才圍上來（打，或交兩成）。在關裡繞開他們就甩掉了`],
      ['鬥坑看與押', '名冊牌上十個鬥士。夜場 22 點鬥士對獸，逢十、二十、三十日 23 點大場，冬季廿五鬥王夜；人在坑邊就看得到真打。收注的桌子押下一場：一晚三注，夜場一注最多 20 兩、大場 60 兩，賠率照勝率扣一成二'],
      ['自己下場', '找坑主簽生死狀，每晚挑一個對手（坑主給三張卡），閘門關上打到一方倒下。贏了拿出場費、漲武名，打死人善惡 −4、他的兵器歸你、排名往前換；倒在坑裡跟野外倒下一樣（抬回灰窯廟、銀兩少一半），名冊除名、要重簽']])],
    ['勢力與城況', kv([['J', '勢力面板：往來（破曉、天星、鴉衛的聲望與門檻好處、你的名聲）、天下（各方勢力）、城況（鎮上的繁榮、治安、駐軍、財庫，灰窯原的匪勢）'],
      ['聲望', '破曉：交委託、端流寇營、清古窯、擋獸潮、資助巡邏。天星：在天星的店買賣、救商隊、追回天星的貨。鴉衛：查證聽來的傳聞（走到那個地方看過），找鴉衛線人回報'],
      ['門檻', '到了門檻跳一張小卡：破曉 10 撈人與疏通、戒嚴放行，20 委託多一成半；天星 10 九五折，25 精工大囊；鴉衛 6 辨傳聞、8 問天候、14〈鴉影〉'],
      ['鴉巢', '野徑岔口北邊塌了半邊的烽燧。在岔口路牌「細看」或聽到烏鴉的傳聞後，黃昏到清晨台腳站著鴉衛線人'],
      ['名聲', '武名、匠名、醫名，只記好事。出名了鎮上的人換稱呼，一方知名以上客棧裡會有人談你；匠名讓自己做的東西賣得貴；有通緝時也更容易被認出'],
      ['城況', '路人多寡看繁榮；治安差街上有扒手（錢被摸了追上去撞他）、入夜店家早早上門板；繁榮高廣場多擺小攤。鎮衙門口（渡陰關在關樓門口）的告示牌看城況、資助巡邏（隔天多一名兵上街）']])]
  ];
}
// 說明面板兩層（V2-HC；V2-LE 重排成七類）：上面一排大類，各類底下是頁。頁放哪一類、排第幾照 HELP_GROUP；
// 不在表裡的頁照別檔設的 HELP_CAT（舊的五類數字）對到新的大類，沒設的放「身分與門路」（別項包 helpPages 加的頁不用改這裡也看得到）。
// 別類的頁籤還在（hidden），用頁名找頁籤點的寫法照舊能用；HELP_ON：別檔放進說明頁裡的按鈕（data-act）的處理
const HELP_CATS = ['開始', '過日子', '野外', '打鬥與險地', '身分與門路', '暗路', '各地', '遠方'];   // 遠方：西山以外各大區的圖（有 region 的），頁名就是圖名
const HELP_GROUP = [
  ['基本操作', '引導', '聲音'],
  ['生活', '製作與術', '天候', '鎮上的事', '大事', '行會與節慶', '大會'],
  ['野外', '路邊的小地方', '風物', '見聞與探查', '盜墓'],
  ['戰鬥與技能列', '古窯', '祭窟', '紅霧與侵蝕', '南荒', '瘴澤', '禁術'],
  ['行會的活', '勢力與城況', '破曉營與從軍', '人情與位子', '消息'],
  ['暗的一面', '判決與前線', '軍中的暗路', '門派', '黑水盟', '人路', '骰坊與鬥坑'],
  ['官道與乘黃車', '渡陰關的日子', '鎮西城', '鎮西的規矩', '鎮西北郊']];
const HELP_CAT = { 基本操作: 0, 引導: 0, 聲音: 0, 生活: 1, 野外: 1, 製作與術: 1, 大事: 1, 大會: 1, 戰鬥與技能列: 2, 古窯: 2, 盜墓: 2, 祭窟: 2, 南荒: 2, 紅霧與侵蝕: 2,
  行會與節慶: 3, 行會的活: 3, 破曉營與從軍: 3, 門派: 3, 黑水盟: 3, 人情與位子: 3, 勢力與城況: 3, 消息: 3,
  官道與乘黃車: 4, 渡陰關的日子: 4, 暗的一面: 4, 骰坊與鬥坑: 4, 人路: 4 };
const HELP_OLD = [0, 1, 3, 4, 6];   // 舊的五類（HELP_CAT 的數字）→ 新的大類
// 每頁第一行：這是什麼、去哪裡做
const HELP_LEAD = {
  基本操作: '怎麼走、怎麼跟人和東西打交道、面板怎麼按。', 引導: '醒來面板、右邊「眼下」（打勾的才指路）、上門說消息、鎮上的人主動教的開關；在這頁切換。', 聲音: '音量與音樂署名；在這頁調。',
  生活: '在鎮上吃、睡、買賣、接委託、看病。', 製作與術: '打造、煉藥、烹食、皮件、畫符、學術：到店裡的工作台或營火邊做。', 天候: '風、霧、雨雪這些天氣對你的影響；右上時鐘旁看今天的風，鎮外按 R「看天色」看前兆。',
  鎮上的事: '鎮上偶爾出的事（下方狀態牌「鎮上：…」）；撞頭上有「！」的人處理。', 大事: '全原同時只有一件的大事件（時疫等）；按 J 的「大事」頁看進度。',
  行會與節慶: '行會怎麼入、節慶與獸潮；找行會代表，節慶到廣場的供桌。', 大會: '鍛劍與比武大會：原會在灰窯鎮（鐵鋪門口、破曉營校場），山會、天下會在鎮西城。',
  野外: '出鎮採集、撿柴、露宿、打獵；鎮的南門外就是灰窯原。', 路邊的小地方: '野外的棚子、小攤、小祠與看點；走近撞上去。', 風物: '各野外地點的主打、物產與本地委託；按 J 的「風物」頁看記下的。',
  見聞與探查: '見聞錄與探查：在野外按 E 探查，按 J 的「見聞錄」頁看記下的。', 盜墓: '窯外墳場與無名古塚；撞墳看碑、探墳、挖。',
  戰鬥與技能列: '打鬥、技能列、敵人頭上的記號；撞上敵人就是打。', 古窯: '亂葬古窯地城；從鎮外大窯的窯口進去。', 祭窟: '沉淵祭窟；在腐骨沼最南端的黑崖。',
  紅霧與侵蝕: '紅霧潮與侵蝕；鎮外按 R「看天色」看前兆，侵蝕的多寡在下方的狀態牌。', 南荒: '撿骨師營地與酉神裂口；從枯骨獸徑最南端往南走。', 瘴澤: '瘴口村與瘴氣、毒物；從鎮西城南門往南。',
  禁術: '霧派禁術：侵蝕夠了才讀得懂殘頁，用一次付一次代價。',
  行會的活: '入會之後各行會專屬的活：行醫、探脈、設陷追獵、軍械、硝皮。', 勢力與城況: '聲望、名聲與兩鎮城況；按 J 打開勢力面板。',
  破曉營與從軍: '破曉營入伍、點卯、軍令、白虎軍；在官道北邊的台地報名。', 人情與位子: '熟識、人情、仇與鎮上的職位；角色面板的「人事」看。', 消息: '聽來的消息（哪裡有什麼、誰在收人）與學過的事（誰教的）；點一條消息，地圖上標出地方。',
  暗的一面: '偷、撬鎖、目擊、通緝、銷贓；撞人點最後一顆「下手」。', 判決與前線: '被拿下之後：判決、牢房、撈人、押前線；牢裡照常走動，撞床睡、撞牢門想辦法出去。',
  軍中的暗路: '從軍的暗面：謊報、剋扣、刁難、通敵、拆箱；在役時才有。', 門派: '邪派（窮奇寨、拜裂教）的門路、差事與被認出；按 J 的「門派」頁。',
  黑水盟: '渡陰關鬼市的黑水盟；去過鬼市、聲望夠了找牙郎「入盟」。', 人路: '九幽殿的人路：打聽、盯梢、攔阻、救人；在渡陰關後巷一帶。', 骰坊與鬥坑: '鬼市夜裡的骰坊與鬥坑；渡陰關後巷，入夜才開門。',
  官道與乘黃車: '往西的官道、驛站、渡陰關與乘黃車；從灰窯原西邊走過去。', 渡陰關的日子: '渡陰關的委託、人緣、入關查稅、私鹽道、鬼市。',
  鎮西城: '鎮西城怎麼去、城裡有什麼；從官道石橋西頭往北。', 鎮西的規矩: '鎮西城的王法、城門、牢、行情與山會。', 鎮西北郊: '枯柳村、鹽井村與北口關；從鎮西城北門出去。' };
const HELP_ON = {};
const helpFar = (name) => Object.values(MAPS).some(m => m.region && m.name === name);
const helpCatOf = (name) => { if (helpFar(name)) return 7; const g = HELP_GROUP.findIndex(l => l.includes(name)); return g >= 0 ? g : HELP_CAT[name] === undefined ? 4 : HELP_OLD[HELP_CAT[name]]; };
// 頁的順序：先照大類、同類照 HELP_GROUP 的順序（不在表裡的排在後面，照原本的順序）；方向鍵照這個順序換頁
const helpRank = (name) => { const g = HELP_GROUP.find(l => l.includes(name)); return g ? g.indexOf(name) : 99; };
const helpOrder = (pages) => pages.map((p, i) => i).sort((a, b) => helpCatOf(pages[a][0]) - helpCatOf(pages[b][0]) || helpRank(pages[a][0]) - helpRank(pages[b][0]) || a - b);
// 各地的節（fest2.js fjCal 裡 local 的）：「各地的節」那一頁最上面一張全年的表（每個節都在，連寫在各區頁的）；
// 各地、遠方的地區頁頁尾統一一行「本地的節」（照節的地點對頁名：遠方的頁名就是圖名，各地的照 HELP_FEST_AT）
const HELP_FEST_AT = { 官道與乘黃車: ['官道'], 渡陰關的日子: ['渡陰關'], 鎮西城: ['鎮西城'], 鎮西北郊: ['鎮西北郊'] };
const helpFestDay = (E) => `${SHL_DATA.SEASONS[E.at[0]]} ${E.at[1]} 日${(E.days || 1) > 1 ? `起 ${E.days} 天` : ''}${E.night ? '・入夜' : ''}`;
function helpFestHTML(name) {
  if (typeof fjCal !== 'function') return '';
  const L = fjCal().filter(E => E.local);
  if (name === '各地的節') return `<table class="hp-fest"><tr><th>日子</th><th>節</th><th>在哪裡</th></tr>${L.map(E => `<tr><td>${helpFestDay(E)}</td><td><b>${esc(E.n)}</b></td><td>${esc(E.where || '')}</td></tr>`).join('')}</table><p class="note">表下面是灰窯、官道、鎮西一帶幾個節能做什麼；遠方的節能做什麼，寫在「遠方」那一區的頁裡（最後一行「本地的節」）。</p>`;
  const cat = helpCatOf(name); if (cat !== 6 && cat !== 7) return '';
  const keys = HELP_FEST_AT[name] || (cat === 7 ? name.split(/[・與]/).filter(k => k.length > 1 && k !== '東山') : []);
  const mine = L.filter(E => keys.some(k => (E.where || '').startsWith(k)));
  return mine.length ? kv([['本地的節', mine.map(E => `${esc(E.n)}（${helpFestDay(E)}・${esc(E.where)}）`).join('；')]]) : '';
}
function helpPanel(first) {
  openPanel({ sure: 0, pg: 0,
    render() {
      const pages = helpPages(); if (!pages[this.pg]) this.pg = 0; const nm = pages[this.pg][0], body = nm === '各地的節' ? helpFestHTML(nm) + pages[this.pg][1] : pages[this.pg][1] + helpFestHTML(nm), cat = helpCatOf(pages[this.pg][0]);
      const cats = first ? '' : `<div class="tabs hcats">${HELP_CATS.map((c, i) => `<button class="hcat${i === cat ? ' on' : ''}" type="button" data-act="cat" data-arg="${i}">${c}</button>`).join('')}</div>`;
      const tabs = first ? '' : `<div class="tabs">${helpOrder(pages).map(i => `<button class="tab${i === this.pg ? ' on' : ''}" type="button" data-act="pg" data-arg="${i}"${helpCatOf(pages[i][0]) === cat ? '' : ' hidden'}>${pages[i][0]}</button>`).join('')}</div>`;
      const intro = first ? `<div class="title-art">山海錄<small>第二版 · ${TOWN_NAME}</small></div>
<p class="lead">你是剛到鎮上的旅人。這裡的每個人都有自己的作息、錢包和脾氣。要幫忙跑腿賺錢，還是趁夜摸進別人家，都由你決定。只是別被看見。</p>` : '';
      const re = !first && cat === 0 && typeof retutOpt === 'function' ? retutOpt() : '';   // 「開始」那一頁：回溪口村重走教學（tut.js）
      const btns = first ? optHTML({ act: 'close', label: '開始冒險' }) : optHTML({ act: 'close', label: '繼續' }) + optHTML({ act: 'reset', label: this.sure ? '確定刪除進度並重來？' : '重新開始', cls: 'danger' }) + re;
      const lead = first || !HELP_LEAD[pages[this.pg][0]] ? '' : `<p class="hlead">${HELP_LEAD[pages[this.pg][0]]}</p>`;
      return { title: first ? '歡迎' : '說明', cls: first ? 'wide help' : 'wide help hp-fix', body: `${intro}${first ? '' : `<div class="hp-nav">${cats}${tabs}</div>`}${lead}${body}<div class="opts two"${re ? ' style="grid-template-columns: 1fr 1fr 2fr"' : ''}>${btns}</div>` };
    },
    key(c) {
      if (first) return false; const n = c === 'ArrowRight' || c === 'KeyD' ? 1 : c === 'ArrowLeft' || c === 'KeyA' ? -1 : 0; if (!n) return false;
      const o = helpOrder(helpPages()), j = o.indexOf(this.pg); this.pg = o[(j + n + o.length) % o.length]; renderPanel(); return true;
    },
    on: Object.assign({}, HELP_ON, { pg(i) { this.pg = +i; }, cat(i) { const P0 = helpPages(); this.pg = helpOrder(P0).find(j => helpCatOf(P0[j][0]) === +i); if (this.pg === undefined) this.pg = 0; },
      reset() { if (!this.sure) { this.sure = 1; return; } newGame(); delete P.look; save(); closePanel(); UI.refresh(); UI.log(); helpPanel(true); } }) });
}
