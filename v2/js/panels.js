'use strict';
/* HUD 與面板 */
/* ---------- HUD ---------- */
function setBar(id, f, txt) { const el = $(id); el.querySelector('b').style.width = clamp(f * 100, 0, 100) + '%'; el.querySelector('.n').textContent = txt; }
function refreshHUD() {
  if (!S) return;
  $('s-lv').textContent = 'Lv.' + P.lvl;
  setBar('b-hp', P.hp / maxHp(), `${Math.max(0, P.hp)}/${maxHp()}`); setBar('b-sat', P.sat / 100, Math.round(P.sat) + '%'); setBar('b-exp', P.exp / expNeed(), `${P.exp}/${expNeed()}`);
  $('s-gold').textContent = P.gold; $('s-karma').textContent = karmaName(P.karma);
  let tags = '';
  if (P.wanted) tags += `<span class="tag wanted">通緝 ${P.bounty}</span>`;
  if (P.stance) tags += '<span class="tag stance">動武中</span>';
  if (P.shadow > 0) tags += '<span class="tag shadow">影行</span>';
  if (P.sat <= 15) tags += '<span class="tag stance">飢餓</span>';
  for (const e of S.ents) if (e.follow && !e.dead) tags += `<span class="tag pal">${esc(eName(e))}</span>`;
  $('tags').innerHTML = tags;
  const D = SHL_DATA, TS = D.TIME_STR, t = S.t, y = TM.yearOf(t);
  $('c-time').innerHTML = `${TS.phase[TM.phaseOf(t)]} <span>${String(hour()).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}</span> ${TS.weather[wxNow()]}`;
  $('c-date').textContent = `${D.YEAR_NAMES[y] || y + 1}年${D.SEASONS[TM.seasonOf(t)]}・第 ${TM.dayOfSeason(t)} 日`;
  $('c-place').textContent = regionName(P.x, P.y);
  $('bar').classList.toggle('wanted', !!P.wanted); $('a-stance').classList.toggle('on', !!P.stance);
  drawMini();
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
function itemInfo(I) { const a = []; if (I.atk) a.push('攻擊 +' + I.atk); if (I.def) a.push('防禦 +' + I.def); if (I.sat) a.push('飽食 +' + I.sat); if (I.heal) a.push('體力 +' + I.heal); if (I.buff) a.push('行竊更不易被發現'); if (I.v) a.push('價值 ' + I.v); return a.join(' · '); }
function whoHTML(e) {
  const hearts = clamp(Math.floor(e.aff / 20), 0, 5), st = e.st === 's' ? '睡著了' : e.follow ? '同伴' : '';
  const aff = e.k === 'mon' ? '' : e.aff <= -20 ? '<span class="note bad">對你很反感</span>' : `<span class="hearts">${'♥'.repeat(hearts)}<i>${'♥'.repeat(5 - hearts)}</i></span>`;
  return `<div class="who"><img src="${faceURL(eLook(e))}" alt=""><div><div class="nm">${esc(eName(e))}</div><div class="rl">${esc(eRole(e))}${st ? ' · ' + st : ''}</div>${aff}</div></div>`;
}

/* ---------- 與居民互動 ---------- */
function interactPanel(e, line) {
  const d = DEF[e.def];
  const pan = {
    live: 1, e, atk: 0,
    line: line || (e.st === 's' ? '呼……呼……(睡得很熟)' : e.k === 'ani' ? pick(d.lines) : talkLine(e)),
    render() {
      const o = [], add = (act, label, extra, cls, arg) => o.push({ act, label, extra, cls, arg }), adj = mdist(e, P) === 1, asleep = e.st === 's';
      if (e.k === 'ani') { if (adj) { add('pet', '撫摸'); add('gift', '餵食'); if (d.hen && e.inv.length) add('steal', '摸走雞蛋', '', 'crime'); } if (e.follow) add('dismiss', '叫牠回去'); }
      else if (asleep) { if (adj) { add('steal', '扒竊', '睡著時容易得手', 'crime'); } add('wake', '叫醒'); }
      else {
        add('talk', '聊天');
        if (d.shop) add('trade', d.fence ? '買賣(收贓物)' : '交易');
        if (d.inn) add('room', '住宿到早上', '30 兩');
        if (d.priest) { add('heal', '治療傷勢', '40 兩'); add('donate', '奉獻', '100 兩 · 名聲上升'); }
        if (d.merc && !e.follow) add('hire', '僱用三天', '200 兩');
        if (d.merc && e.follow) add('dismiss', '解除合約');
        if (d.beggar) add('alms', '施捨', '10 兩');
        if (d.bard) add('song', '點一首歌', '5 兩');
        if (d.fence && S.flags.crest !== 2) add('fjob', S.flags.crest ? '交付奧倫家徽' : '打聽大買賣', '', 'crime');
        if (d.captain && S.flags.boss !== 2) add('cjob', S.flags.bossDead ? '回報:薩奇已死' : S.flags.boss ? '關於懸賞' : '詢問懸賞');
        for (const q of questsFor(e)) add('turnin', `交付委託「${esc(q.title)}」`, '', '', q.id);
        if (adj) add('gift', '送禮');
        if (adj && !e.follow) add('steal', '扒竊', '', 'crime');
      }
      if (adj && !e.follow) add('attack', this.atk ? '確定要動手?再按一次' : '攻擊', '', 'danger');
      if (adj) add('swap', '借過', '交換位置');
      add('close', '離開');
      return { title: '交談', body: `${whoHTML(e)}<p class="say">${esc(this.line)}</p><div class="opts two">${o.map(optHTML).join('')}</div>` };
    },
    on: {
      talk() { this.line = talkLine(e); affReward(e); },
      trade() { const m = canTrade(e); if (m) this.line = m; else tradePanel(e); },
      room() { closePanel(); rentRoom(e); },
      heal() { priestHeal(e); this.line = lastLog(); }, donate() { donate(e); this.line = lastLog(); },
      hire() { hireMerc(e); this.line = lastLog(); }, alms() { alms(e); this.line = lastLog(); }, song() { song(e); this.line = lastLog(); },
      fjob() { fenceJob(); this.line = lastLog(); }, cjob() { captainJob(); this.line = lastLog(); },
      turnin(id) { const q = S.quests.active.find(x => x.id === +id); if (q) { turnIn(e, q); this.line = lastLog(); } },
      gift() { giftPanel(e); }, steal() { stealPanel(e); },
      wake() { wakeUp(e); this.line = lastLog(); },
      pet() { e.aff = Math.min(100, e.aff + 1); UI.emote(e, '♥'); this.line = d.hen ? '母雞蓬起羽毛,咯了一聲。' : pick(d.lines); },
      dismiss() { e.follow = 0; e.mercUntil = 0; this.line = d.merc ? '「行。錢我可不退。」' : `${d.n}歪著頭看了你一眼,慢慢走開了。`; refreshHUD(); },
      attack() { if (!this.atk) { this.atk = 1; return; } closePanel(); playerAttack(e); endTurn(); },
      swap() { closePanel(); swapEnt(P, e); endTurn(); }
    }
  };
  openPanel(pan);
}
UI.interact = (e) => interactPanel(e);
function tradePanel(e) {
  const d = DEF[e.def], sh = SHOPS[d.shop];
  openPanel({ live: 1, e,
    render() {
      const st = S.shops[d.shop];
      const left = st.length ? st.map((s, i) => itemRow(s, buyPrice(e, s.id) + ' 兩', 'buy', i)).join('') : '<div class="empty">賣完了,明天再來。</div>';
      const right = P.inv.filter(it => ITEMS[it.id].t !== 'quest').length ? P.inv.map((it, i) => ITEMS[it.id].t === 'quest' ? '' : itemRow(it, it.st && !d.fence ? '不收' : sellPrice(e, it) + ' 兩', 'sell', i)).join('') : '<div class="empty">你沒有可以賣的東西。</div>';
      return { title: `${sh.n}<small>你的銀兩 ${P.gold}</small>`, cls: 'wide', body: `<div class="cols"><div><h3>${esc(d.n)}的貨(點一下買進)</h3><div class="list">${left}</div></div><div><h3>你的物品(點一下賣出)</h3><div class="list">${right}</div></div></div><p class="note">${d.fence ? '灰鼠什麼都收,贓物照價打七折。' : '正當商人不收贓物。交涉技能越高,價格越好。'}</p><div class="opts">${optHTML({ act: 'back', label: '返回' })}</div>` };
    },
    on: { buy(i) { buy(e, +i); }, sell(i) { sell(e, +i); }, back() { interactPanel(e, '還需要什麼嗎?'); } } });
}
function stealPanel(e) {
  openPanel({ live: 1, e, msg: '',
    render() {
      const rows = [];
      if (e.gold > 0) rows.push(`<button class="it" type="button" data-act="take" data-arg="-1"><img src="${itemIconURL('gold')}" alt=""><span>錢包</span><span class="q"></span><span class="p">${stealChance(e, null)}%</span></button>`);
      e.inv.forEach((it, i) => rows.push(itemRow(it, stealChance(e, it) + '%', 'take', i)));
      const eyes = witnesses({}).filter(x => x !== e).length;
      return { title: '扒竊', body: `${whoHTML(e)}<p class="note warn">右邊的數字是得手機率。失手不一定會被發現,但被發現就是犯罪。${eyes ? `附近有 ${eyes} 個人可能看見你。` : '附近沒有其他人看著。'}</p>${this.msg ? `<p class="say me">${esc(this.msg)}</p>` : ''}<div class="list">${rows.join('') || '<div class="empty">對方身上沒有值得下手的東西。</div>'}</div><div class="opts">${optHTML({ act: 'back', label: '收手' })}</div>` };
    },
    on: { take(i) { const r = stealAttempt(e, +i); this.msg = r === 'ok' ? '得手了。' : r === 'fail' ? '沒摸到,不過對方沒有察覺。' : ''; if (r === 'caught' && PANEL === this) closePanel(); }, back() { closePanel(); } } });
}
function giftPanel(e) {
  openPanel({ live: 1, e,
    render() {
      const rows = P.inv.map((it, i) => ITEMS[it.id].t === 'quest' ? '' : itemRow(it, '', 'give', i)).join('');
      return { title: e.k === 'ani' ? '餵食' : '送禮', body: `${whoHTML(e)}<p class="note">${e.k === 'ani' ? '動物只吃食物和骨頭。' : '鮮花、香水、首飾最討人喜歡。好感夠高時對方會回禮。'}</p><div class="list">${rows || '<div class="empty">你的背包是空的。</div>'}</div><div class="opts">${optHTML({ act: 'back', label: '返回' })}</div>` };
    },
    on: { give(i) { giveGift(e, +i); if (PANEL === this && validEnt(e)) interactPanel(e, lastLog()); }, back() { interactPanel(e, '……'); } } });
}
function containerPanel(k) {
  const c = S.cont[k], owned = c.z >= 0 && !c.free;
  openPanel({ live: 1,
    render() {
      const left = c.items.length ? c.items.map((it, i) => it.id === 'gold' ? `<button class="it" type="button" data-act="take" data-arg="${i}"><img src="${itemIconURL('gold')}" alt=""><span>銀兩</span><span class="q">×${it.n}</span><span class="p"></span></button>` : itemRow(it, '', 'take', i)).join('') : '<div class="empty">空的。</div>';
      const right = P.inv.map((it, i) => ITEMS[it.id].t === 'quest' ? '' : itemRow(it, '', 'put', i)).join('') || '<div class="empty">背包是空的。</div>';
      const note = c.free ? '<p class="note ok">這是你的客房櫃子。放在這裡的東西不會被沒收。</p>' : owned ? `<p class="note warn">這是別人的東西。拿走時被看見就是偷竊${c.holy ? ',而且這是神殿的奉獻箱' : ''}。</p>` : '<p class="note">無主之物,儘管拿。</p>';
      return { title: ODEF[OB[k]].n, cls: 'wide', body: `${note}<div class="cols"><div><h3>裡面(點一下拿走)</h3><div class="list">${left}</div></div><div><h3>你的背包(點一下放入)</h3><div class="list">${right}</div></div></div><div class="opts">${optHTML({ act: 'close', label: '關上' })}</div>` };
    },
    on: { take(i) { takeFrom(k, +i); }, put(i) { putInto(k, +i); } } });
}
UI.container = containerPanel;
UI.lockPrompt = (kind, k, L) => {
  openPanel({
    render() {
      const n = countItem('pick'), cur = kind === 'door' ? lockFor(k) : S.cont[k].lock;
      return { title: kind === 'door' ? '上鎖的門' : '上鎖的箱子', body: `<p class="say me">鎖得很緊。這把鎖的等級是 ${cur}(最高 4)。</p><p class="note warn">撬鎖時被人看見是犯罪。失敗有可能折斷開鎖針。</p><div class="opts">${optHTML({ act: 'pick', label: '撬鎖', extra: n ? `開鎖針 ×${n} · 成功率 ${lockChance(cur)}%` : '沒有開鎖針', cls: 'crime', dis: !n })}${optHTML({ act: 'close', label: '離開' })}</div>` };
    },
    on: { pick() { const ok = pickLock(kind, k); if (PANEL !== this) return; if (ok) { if (kind === 'cont') containerPanel(k); else closePanel(); } } }
  });
};
UI.choice = (title, text, opts) => {
  openPanel({ render() { return { title, body: `<p class="say me">${esc(text)}</p><div class="opts">${opts.map((o, i) => optHTML({ act: 'c', arg: i, label: esc(o[0]) })).join('')}</div>` }; },
    on: { c(i) { const f = opts[+i][1]; closePanel(); if (f) f(); } } });
};
UI.info = (title, text) => UI.choice(title, text, [['好']]);
UI.arrest = (g, voluntary) => {
  openPanel({ locked: 1,
    render() {
      const b = P.bounty, bc = bribeCost(), stolen = P.inv.filter(i => i.st).reduce((a, i) => a + i.n, 0);
      const o = [
        { act: 'pay', label: '繳納罰金', extra: `${b} 兩`, dis: P.gold < b },
        { act: 'bribe', label: '塞錢打點', extra: `${bc} 兩 · 成功率 ${bribeChance()}% · 保住贓物`, cls: 'crime', dis: P.gold < bc || voluntary },
        { act: 'jail', label: '乖乖坐牢', extra: `約 ${jailHours()} 小時` },
        { act: 'resist', label: '拒捕', extra: '守衛會下重手', cls: 'danger' }
      ];
      return { title: '被守衛攔下', body: `${whoHTML(g)}<p class="say">「${voluntary ? '想通了?' : '站住!'}你的懸賞金是 ${b} 兩。乖乖認罪,還是要我們動手?」</p><p class="note">認罪或坐牢時,身上的 ${stolen} 件贓物會被沒收,鎖進衛兵所的證物箱。你有 ${P.gold} 兩銀子。</p><div class="opts">${o.map(optHTML).join('')}</div>` };
    },
    on: { pay() { closePanel(); resolveArrest('pay'); }, bribe() { closePanel(); resolveArrest('bribe'); }, jail() { closePanel(); resolveArrest('jail'); }, resist() { closePanel(); resolveArrest('resist'); } } });
};
UI.death = () => {
  openPanel({ locked: 1,
    render() { const o = S.over; return { title: '你倒下了', body: `<p class="say me">第 ${o.day} 天,你被${esc(o.cause)}擊倒,眼前一黑。</p><p class="note">${o.wanted ? '你是通緝犯。守衛會把你拖進牢房,贓物全部沒收。' : '好心人會把你抬到神殿。治療的代價是一半的銀兩。'}</p><div class="opts">${optHTML({ act: 'up', label: '睜開眼睛' })}</div>` }; },
    on: { up() { closePanel(); revive(); UI.log(); } } });
};

/* ---------- 背包、角色、委託 ---------- */
function invPanel() {
  openPanel({ live: 1,
    render() {
      const st = statOf(P);
      const rows = P.inv.map((it, i) => {
        const I = ITEMS[it.id], eq = P.weapon === it.id || P.armor === it.id, use = I.t === 'food' ? '吃' : I.t === 'potion' ? '喝' : I.t === 'weapon' || I.t === 'armor' ? (eq ? '卸下' : '裝備') : '';
        return `<div class="it"><img src="${itemIconURL(it.id)}" alt=""><span>${I.n}${it.st ? '<span class="st">贓物</span>' : ''}${eq ? '<span class="eq">裝備中</span>' : ''}<br><small class="note">${TYPE_NAME[I.t]} · ${itemInfo(I)}</small></span><span class="q">${it.n > 1 ? '×' + it.n : ''}</span><span>${use ? `<button class="mini" type="button" data-act="use" data-arg="${i}">${use}</button> ` : ''}<button class="mini" type="button" data-act="drop" data-arg="${i}">放下</button></span></div>`;
      }).join('');
      return { title: `背包<small>銀兩 ${P.gold}</small>`, body: `<div class="stats"><div><span>武器</span>${P.weapon ? ITEMS[P.weapon].n : '空手'}</div><div><span>防具</span>${P.armor ? ITEMS[P.armor].n : '便服'}</div><div><span>攻擊力</span>${st.atk}</div><div><span>防禦力</span>${st.def}</div></div><div class="list">${rows || '<div class="empty">空空如也。</div>'}</div><p class="note">標著「贓物」的東西只有黑市商人灰鼠肯收;被捕時會被沒收。</p>` };
    },
    on: { use(i) { useItem(+i); }, drop(i) { dropItem(+i); } } });
}
function charPanel() {
  openPanel({
    render() {
      const st = statOf(P), sks = Object.keys(SKILLS).map(k => { const s = P.skills[k], need = 12 + s.l * 10; return `<div class="skill"><b>${SKILLS[k][0]}</b><span>Lv.${s.l}</span><i><b style="width:${s.x / need * 100}%"></b></i><small>${SKILLS[k][1]}</small></div>`; }).join('');
      return { title: `旅人<small>Lv.${P.lvl}</small>`, body: `<div class="stats"><div><span>體力</span>${Math.max(0, P.hp)}/${maxHp()}</div><div><span>攻擊 / 防禦</span>${st.atk} / ${st.def}</div><div><span>名聲</span>${karmaName(P.karma)}(${P.karma})</div><div><span>懸賞金</span>${P.bounty}</div><div><span>偷得財物</span>${S.stats.stolen} G</div><div><span>被目擊</span>${S.stats.caught} 次</div><div><span>擊倒</span>${S.stats.kills}</div><div><span>完成委託</span>${S.quests.done}</div></div><div class="sec">技能(越用越熟練)</div>${sks}<p class="note">名聲低於「可疑」時商人會拒絕交易;到了「惡名昭彰」,守衛見到你就會動手。奉獻、施捨、完成委託可以挽回名聲。</p>` };
    }, on: {} });
}
function questHTML(q, btn) {
  const prog = q.t === 'hunt' ? `進度 ${q.p}/${q.n}` : q.t === 'gather' ? `持有 ${countItem(q.item)}/${q.n} · 交給${DEF[q.to].n}` : `交給${DEF[q.to].n}`;
  return `<div class="quest"><b>${esc(q.title)}</b><p>${esc(q.desc)}</p><div class="ft"><span>報酬 ${q.r} G</span>${q.p !== undefined ? `<small class="note">${prog}</small>` : ''}${btn}</div></div>`;
}
function questPanel() {
  openPanel({ live: 1,
    render() {
      const a = S.quests.active.map(q => questHTML(q, `<button class="btn ghost" type="button" data-act="drop" data-arg="${q.id}">放棄</button>`)).join('');
      let sp = '';
      if (S.flags.crest === 1) sp += '<div class="quest" style="border-color:var(--crime)"><b>灰鼠的大買賣</b><p>從男爵府臥室的箱子偷出奧倫家徽,交給灰鼠。</p><div class="ft"><span>報酬 600 G</span></div></div>';
      if (S.flags.boss === 1) sp += `<div class="quest"><b>懸賞:獨眼薩奇</b><p>${S.flags.bossDead ? '薩奇已死,回去向葛雷隊長回報。' : '過橋後沿小路往北,解決盜賊頭子。'}</p><div class="ft"><span>報酬 400 G</span></div></div>`;
      return { title: '進行中的委託', body: (a + sp) || '<div class="empty">目前沒有委託。中央廣場的告示板上有工作可接。</div>' };
    },
    on: { drop(id) { const q = S.quests.active.find(x => x.id === +id); if (q) abandonQuest(q); } } });
}
function boardPanel() {
  openPanel({ live: 1,
    render() {
      const done = S.quests.active.filter(q => q.t === 'hunt' && q.p >= q.n).map(q => questHTML(q, `<button class="btn" type="button" data-act="claim" data-arg="${q.id}">領取報酬</button>`)).join('');
      const off = S.quests.offers.map((q, i) => questHTML(q, `<button class="btn" type="button" data-act="take" data-arg="${i}">接下</button>`)).join('');
      return { title: '委託告示板', body: `${done ? `<div class="sec">可以領賞</div>${done}` : ''}<div class="sec">今日委託</div>${off || '<div class="empty">今天的委託都被接走了。明天早上會有新的。</div>'}<p class="note">討伐類委託完成後回到這裡領賞;採集與遞送要親手交給委託人。</p>` };
    },
    on: { take(i) { acceptQuest(+i); }, claim(id) { const q = S.quests.active.find(x => x.id === +id); if (q) questReward(q); } } });
}
UI.board = boardPanel;
function helpPanel(first) {
  openPanel({ sure: 0,
    render() {
      return { title: first ? '歡迎' : '說明', body: `<div class="title-art">霧鈴鎮物語<small>MISTBELL · 小鎮沙盒 RPG</small></div>
<p class="lead">你是剛到鎮上的旅人。這裡的每個人都有自己的作息、錢包和脾氣。要幫忙跑腿賺錢,還是趁夜摸進別人家,都由你決定。只是別被看見。</p>
<div class="keys"><kbd>WASD / 方向鍵</kbd><span>移動。撞向居民是交談,撞向門、箱子、告示板是使用</span><kbd>滑鼠 / 觸控</kbd><span>點地面自動走過去,點相鄰的人或物件與之互動</span><kbd>Shift + 方向</kbd><span>直接攻擊那個方向的對象</span><kbd>G</kbd><span>撿起腳下的東西、採集藥草與作物</span><kbd>空白鍵 / R</kbd><span>等待一回合 / 休息一小時</span><kbd>I · C · Q</kbd><span>背包 · 角色 · 委託</span><kbd>F</kbd><span>切換「動武」:開啟後撞到誰就打誰</span><kbd>滾輪</kbd><span>縮放畫面</span></div>
<p class="note">扒竊、撬鎖、拿走別人的東西時,只要有醒著的人看得到你就可能被舉報。夜裡大家睡著、門會上鎖;關上的門能擋住視線。被通緝後可以繳罰金、坐牢、賄賂或拒捕。贓物只有東南角那間沒有窗戶的屋子收。</p>
<div class="opts two">${optHTML({ act: 'close', label: first ? '開始冒險' : '繼續' })}${optHTML({ act: 'reset', label: this.sure ? '確定刪除進度並重來?' : '重新開始', cls: 'danger' })}</div>` };
    },
    on: { reset() { if (!this.sure) { this.sure = 1; return; } newGame(); save(); closePanel(); UI.refresh(); UI.log(); helpPanel(true); } } });
}
