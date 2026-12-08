'use strict';
/* HUD 與面板 */
/* ---------- HUD ---------- */
function setBar(id, f, txt) { const el = $(id); el.querySelector('b').style.width = clamp(f * 100, 0, 100) + '%'; el.querySelector('.n').textContent = txt; }
function refreshHUD() {
  if (!S) return;
  $('s-name').textContent = P.name; $('s-org').textContent = SHL_DATA.ORIGINS[0].name;
  setBar('b-hp', P.hp / maxHp(), `${Math.max(0, Math.ceil(P.hp))}/${maxHp()}`); setBar('b-sat', P.sat / 100, Math.round(P.sat)); setBar('b-fat', P.fat / 100, Math.round(P.fat));
  $('b-qi').hidden = !qiOn(); if (qiOn()) setBar('b-qi', P.qi / maxQi(), `${Math.floor(P.qi)}/${maxQi()}`);   // 氣（magic.js）
  $('s-gold').textContent = P.gold; $('s-karma').textContent = karmaName(P.karma);
  let tags = '';
  if (P.wanted) tags += `<span class="tag wanted${P.wanted < 2 ? ' sus' : ''}">${tierName()}</span>`;
  if (P.stance) tags += '<span class="tag stance">動武中</span>';
  if (P.shadow > 0) tags += '<span class="tag shadow">影行</span>';
  for (const [k, v] of [['food', P.sat], ['fat', P.fat], ['cold', P.cold || 0]]) { const g = stageOf(k, v); if (g.color) tags += `<span class="tag" style="color:${STAGE_C[g.color]}">${g.name}</span>`; }
  if (loadTier() >= 2) tags += `<span class="tag" style="color:${LOAD_C[loadTier()]}">${LOAD_NAME[loadTier()]}</span>`;
  for (const e of S.ents) if (e.follow && !e.dead) tags += `<span class="tag pal">${esc(eName(e))}</span>`;
  $('tags').innerHTML = tags + sickTags() + campTags() + combatTags() + lightTags();
  const D = SHL_DATA, TS = D.TIME_STR, t = S.t, y = TM.yearOf(t);
  $('c-time').innerHTML = `${TS.phase[TM.phaseOf(t)]} <span>${String(hour()).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}</span> ${TS.weather[wxNow()]}`;
  $('c-date').innerHTML = `${D.YEAR_NAMES[y] || y + 1}年${D.SEASONS[TM.seasonOf(t)]}・第 ${TM.dayOfSeason(t)} 日${festLabel()}`;   // 節名、獸潮（fest.js）
  $('c-place').textContent = regionName(P.x, P.y);
  $('bar').classList.toggle('wanted', !!P.wanted); $('a-stance').classList.toggle('on', !!P.stance);
  drawMini(); renderSkillBar(); renderQuestHUD();
}
UI.refresh = () => { refreshHUD(); if (PANEL && PANEL.live) renderPanel(); };
UI.log = () => {
  if (!S) return; const open = logEl.classList.contains('open'), arr = S.log.slice(open ? -90 : -7);
  logEl.innerHTML = arr.map((m, i) => `<p class="${m.c}${!open && i < arr.length - 3 ? ' old' : ''}">${esc(m.t)}</p>`).join('');
  if (open) logEl.scrollTop = logEl.scrollHeight;
};
UI.float = (x, y, text, color) => FLOATS.push({ x, y, text, color, t0: performance.now(), dur: 950 });
UI.emote = (e, text) => FLOATS.push({ ent: e, x: e.x, y: e.y, text, color: text === '♥' ? '#f08a9a' : '#ffe27a', t0: performance.now(), dur: 1500, bubble: 1 });
UI.anim = (e, fx, fy) => ANIM.set(e.id, { type: 'move', fx, fy, t0: performance.now(), dur: 120 });
UI.bump = (e, dx, dy) => ANIM.set(e.id, { type: 'bump', dx, dy, t0: performance.now(), dur: 160 });
UI.flash = (e) => FLASH.set(e.id, performance.now() + 280);
UI.stopAuto = () => { auto = null; };

/* ---------- 面板框架 ---------- */
function openPanel(def) { PANEL = def; modal.hidden = false; held = null; auto = null; tipEl.style.display = 'none'; renderPanel(); }
function closePanel() { PANEL = null; modal.hidden = true; }
function renderPanel() {
  if (!PANEL) return; const r = PANEL.render(); if (!PANEL) return;
  const sc = panelEl.querySelectorAll('.list'), tops = Array.from(sc, el => el.scrollTop);
  panelEl.className = 'panel ' + (r.cls || '');
  panelEl.innerHTML = `<header><h2>${r.title}</h2>${PANEL.locked ? '' : '<button class="x" type="button" data-act="close" aria-label="關閉">✕</button>'}</header><div class="body">${r.body}</div>`;
  panelEl.querySelectorAll('.list').forEach((el, i) => { if (tops[i]) el.scrollTop = tops[i]; });
  let n = 0; panelEl.querySelectorAll('.opt').forEach(b => { n++; if (n <= 9) b.insertAdjacentHTML('afterbegin', `<kbd>${n}</kbd>`); });
}
function validEnt(e) { return !e.dead && !isHostile(e) && e.st !== 'f' && mdist(e, P) <= 2 && !S.arrest && !S.over; }
panelEl.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-act]'); if (!b || !PANEL || b.disabled) return; const act = b.dataset.act, p0 = PANEL;
  if (act === 'close') { if (!p0.locked) closePanel(); return; }
  const h = p0.on && p0.on[act]; if (h) h.call(p0, b.dataset.arg);
  if (PANEL === p0 && p0.e && !validEnt(p0.e)) closePanel(); else if (PANEL) renderPanel();
});
modal.addEventListener('pointerdown', (ev) => { if (ev.target === modal && PANEL && !PANEL.locked) closePanel(); });
const optHTML = (o) => `<button class="opt ${o.cls || ''}" type="button" data-act="${o.act}"${o.arg !== undefined ? ` data-arg="${o.arg}"` : ''}${o.dis ? ' disabled' : ''}><span>${o.label}</span>${o.extra ? `<em>${o.extra}</em>` : ''}</button>`;
function itemRow(it, right, act, arg, extra) {
  const I = ITEMS[it.id];
  return `<button class="it" type="button" data-act="${act}" data-arg="${arg}"><img src="${itemIconURL(it.id)}" alt=""><span>${I.n}${it.st ? '<span class="st">贓物</span>' : ''}${extra || ''}</span><span class="q">${it.n > 1 ? '×' + it.n : ''}</span><span class="p">${right || ''}</span></button>`;
}
// whoHTML、interactPanel、tradePanel、giftPanel 在 panel_talk.js
function itemInfo(I) { const a = []; if (I.dmg) a.push('傷害 ' + I.dmg.join('–')); if (I.armor) a.push('護甲 +' + I.armor); if (I.cap) a.push('負重 +' + I.cap); if (I.warm) a.push('禦寒 +' + I.warm); if (I.sat) a.push('飽食 +' + I.sat); if (I.heal) a.push('生命 +' + I.heal); if (I.fat) a.push('疲累 ' + (I.fat > 0 ? '+' : '') + I.fat); if (I.buff) a.push('行竊更不易被發現'); if (I.v) a.push('價值 ' + I.v); return a.join(' · '); }
function stealPanel(e) {
  openPanel({ live: 1, e, msg: '',
    render() {
      const done = e.stoleDay === stealDay(), ch = stealChance(e) + '%', rows = [];
      if (!done) {
        if (e.gold > 0) rows.push(`<button class="it" type="button" data-act="take" data-arg="-1"><img src="${itemIconURL('gold')}" alt=""><span>${purseText(e.gold)}</span><span class="q"></span><span class="p">${ch}</span></button>`);
        e.inv.forEach((it, i) => rows.push(itemRow(it, ch, 'take', i)));
      }
      const eyes = witnesses().filter(x => x !== e).length, empty = done ? HS.done + '。' : '對方身上沒有值得下手的東西。';
      const note = `每人每天只能下手一次，一次拿一樣（整袋、整疊）。失手${e.st === 's' ? '可能把他吵醒' : '會被他當場抓住'}。${eyes ? `附近有 ${eyes} 個人看得到你。` : '附近沒有其他人看著。'}`;
      return { title: '扒竊', body: `${whoHTML(e)}<p class="note warn">${note}</p>${this.msg ? `<p class="say me">${esc(this.msg)}</p>` : ''}<div class="list">${rows.join('') || `<div class="empty">${empty}</div>`}</div><div class="opts">${optHTML({ act: 'back', label: '收手' })}</div>` };
    },
    on: { take(i) { const r = stealAttempt(e, +i); this.msg = r === 'caught' ? '' : lastLog(); if (r === 'caught' && PANEL === this) closePanel(); }, back() { closePanel(); } } });
}
function containerPanel(k) {
  const c = S.cont[k], owned = c.z >= 0 && !c.free;
  openPanel({ live: 1,
    render() {
      const left = c.items.length ? c.items.map((it, i) => it.id === 'gold' ? `<button class="it" type="button" data-act="take" data-arg="${i}"><img src="${itemIconURL('gold')}" alt=""><span>銀兩</span><span class="q">×${it.n}</span><span class="p"></span></button>` : itemRow(it, '', 'take', i)).join('') : '<div class="empty">空的。</div>';
      const right = P.inv.map((it, i) => ITEMS[it.id].t === 'quest' ? '' : itemRow(it, '', 'put', i)).join('') || '<div class="empty">背包是空的。</div>';
      const note = c.free ? '<p class="note ok">這是你的客房櫃子。放在這裡的東西不會被沒收。</p>' : owned ? `<p class="note warn">這是${ownerName(c.z)}的東西。拿走時被看見就是偷竊${c.holy ? ',而且這是廟裡的香油箱' : ''}。${sleepersIn(c.z) ? '屋裡有人睡著，翻動東西可能把他吵醒。' : ''}</p>` : '<p class="note">無主之物，儘管拿。</p>';
      const evid = c.evid ? '<p class="note">鎮衙的證物箱，收的是差役查扣的東西。</p>' : '';
      return { title: ODEF[OB[k]].n, cls: 'wide', body: `${note}${evid}<div class="cols"><div><h3>裡面（點一下拿走）</h3><div class="list">${left}</div></div><div><h3>你的背包（點一下放入）</h3><div class="list">${right}</div></div></div><div class="opts">${optHTML({ act: 'close', label: '關上' })}</div>` };
    },
    on: { take(i) { takeFrom(k, +i); }, put(i) { putInto(k, +i); } } });
}
UI.container = containerPanel;
UI.lockPrompt = (kind, k, L) => {
  openPanel({
    render() {
      const n = countItem('pick'), cur = kind === 'door' ? lockFor(k) : S.cont[k].lock;
      return { title: kind === 'door' ? '上鎖的門' : '上鎖的箱子', body: `<p class="say me">鎖得很緊。這把鎖的等級是 ${cur}（最高 4）。</p><p class="note warn">撬鎖時被人看見是犯罪。失敗有可能折斷開鎖針。</p><div class="opts">${optHTML({ act: 'pick', label: '撬鎖', extra: n ? `開鎖針 ×${n} · 成功率 ${lockChance(cur)}%` : '沒有開鎖針', cls: 'crime', dis: !n })}${optHTML({ act: 'close', label: '離開' })}</div>` };
    },
    on: { pick() { const ok = pickLock(kind, k); if (PANEL !== this) return; if (ok) { if (kind === 'cont') containerPanel(k); else closePanel(); } } }
  });
};
UI.choice = (title, text, opts) => {
  openPanel({ render() { return { title, body: `<p class="say me">${esc(text)}</p><div class="opts">${opts.map((o, i) => optHTML({ act: 'c', arg: i, label: esc(o[0]) })).join('')}</div>` }; },
    on: { c(i) { const f = opts[+i][1]; closePanel(); if (f) f(); } } });
};
UI.info = (title, text) => UI.choice(title, text, [['好']]);
// 盤查、緝拿、牢房、鎮衙的面板在 panel_law.js
UI.death = () => {
  openPanel({ locked: 1,
    render() { const o = S.over; return { title: '你倒下了', body: `<p class="say me">第 ${o.day} 天，你被${esc(o.cause)}擊倒，眼前一黑。</p><p class="note">${o.wanted ? '你身上有案。差役會把你押進牢房，贓物全部沒收。' : `好心人會把你抬到${BLD[BIDX.hy_shrine].n}。治療的代價是一半的銀兩。`}</p><div class="opts">${optHTML({ act: 'up', label: '睜開眼睛' })}</div>` }; },
    on: { up() { closePanel(); revive(); UI.log(); } } });
};

function helpPanel(first) {
  openPanel({ sure: 0,
    render() {
      return { title: first ? '歡迎' : '說明', body: `<div class="title-art">山海錄<small>第二版 · ${TOWN_NAME}</small></div>
<p class="lead">你是剛到鎮上的旅人。這裡的每個人都有自己的作息、錢包和脾氣。要幫忙跑腿賺錢，還是趁夜摸進別人家，都由你決定。只是別被看見。</p>
<div class="keys"><kbd>WASD / 方向鍵</kbd><span>移動。撞向居民是交談，撞向門、箱子、告示板是使用</span><kbd>滑鼠 / 觸控</kbd><span>點地面自動走過去，點相鄰的人或物件與之互動</span><kbd>Shift + 方向</kbd><span>直接攻擊那個方向的對象</span><kbd>G</kbd><span>撿起腳下的東西、採集藥草與作物</span><kbd>空白鍵 / R</kbd><span>等待一回合 / 休息一小時；鎮外是露宿：生火、睡到天亮</span><kbd>I · C</kbd><span>行囊 · 角色</span><kbd>1–8 · Z · X</kbd><span>技能欄：招式、符、藥與食物 · 防禦 · 待機。身邊有幾個敵人時先選目標（方向鍵或點敵人，Esc 取消）</span><kbd>F</kbd><span>拿弓弩時射最近的敵人；否則切換「動武」：開啟後撞到誰就打誰</span><kbd>滾輪</kbd><span>縮放畫面</span></div>
<p class="note">扒竊、撬鎖、拿走別人的東西時，只要有醒著的人看得到你就可能被舉報。夜裡大家睡著、門會上鎖；關上的門能擋住視線。被看見的人可能喊差役。被通緝後，差役會照檔次盤查、要你補罰金或直接拿人；到鎮衙可以繳罰金或自首。</p>
<div class="opts two">${optHTML({ act: 'close', label: first ? '開始冒險' : '繼續' })}${optHTML({ act: 'reset', label: this.sure ? '確定刪除進度並重來？' : '重新開始', cls: 'danger' })}</div>` };
    },
    on: { reset() { if (!this.sure) { this.sure = 1; return; } newGame(); save(); closePanel(); UI.refresh(); UI.log(); helpPanel(true); } } });
}
