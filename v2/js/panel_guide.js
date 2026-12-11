'use strict';
/* V2-HC 引導的畫面：醒來面板（第一次開局取代歡迎頁）、右側「眼下」兩行、說明面板的「消息」（V2-RF 以前叫門路；分聽來的消息與學過的事）「引導」兩頁、滑鼠停留的說明卡。
 * 規則在 guide.js；說明面板兩層在 panels.js helpPanel（頁名對照 HELP_CAT）。 */
document.head.insertAdjacentHTML('beforeend', `<style>
#stip { z-index: 13; }
.hcats { margin-bottom: 0; } .hcat { padding: 4px 14px; background: #0f1a20; border: 1px solid var(--line); color: var(--paper); font: 700 15px var(--f-story); }
.hcat.on { background: var(--panel-2); border-color: var(--accent); color: var(--accent); box-shadow: inset 0 -2px 0 var(--accent); } .hcat:hover:not(.on) { border-color: var(--accent); }
#gnow { position: absolute; right: 12px; width: 212px; padding: 6px 8px 7px; display: grid; gap: 3px; }
#gnow[hidden] { display: none; }
#gnow .gn-h { display: flex; justify-content: space-between; align-items: center; font: 700 13px var(--f-ui); color: var(--accent); letter-spacing: .1em; }
#gnow .gn-h button { padding: 0 6px; background: none; border: 1px solid var(--line); color: var(--muted); font: 11px var(--f-ui); }
.gn-ln { display: grid; grid-template-columns: 20px minmax(0, 1fr); gap: 6px; align-items: center; padding: 3px 4px; text-align: left; background: #0f1a20; border: 1px solid transparent; font: 14px/1.3 var(--f-story); }
.gn-ln img { width: 20px; height: 20px; image-rendering: pixelated; }
.gn-ln span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .gn-ln small { display: block; font: 11px var(--f-ui); color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.gn-ln:hover { border-color: var(--accent); } .gn-ln.warn { color: #ffb3a8; border-color: rgba(238, 106, 92, .5); } .gn-ln.on { border-color: #ffd84a; }
#gnow.fold { width: auto; padding: 3px 10px; font: 700 13px var(--f-ui); color: var(--accent); }
.gwake .gw-who { margin: 0; font: 16px/1.6 var(--f-story); }
.gw-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.gwk { display: grid; grid-template-columns: 40px 1fr; grid-template-rows: auto auto; gap: 0 10px; align-items: center; padding: 8px 10px; text-align: left; background: #111c22; border: 1px solid var(--line); }
.gwk img { grid-row: 1 / 3; width: 40px; height: 40px; image-rendering: pixelated; background: #0f1a20; box-shadow: 0 0 0 1px var(--line); }
.gwk b { font: 700 17px var(--f-story); color: var(--paper); } .gwk small { font-size: 12px; color: var(--muted); }
.gwk:hover { border-color: var(--accent); transform: translateY(-2px); } .gwk:hover b { color: var(--accent); }
.gw-sec { margin: 4px 0 0; font: 700 13px var(--f-ui); color: var(--accent); letter-spacing: .08em; }
.gways { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
.gwc { padding: 6px 8px; background: #111c22; border: 1px solid var(--line); display: grid; gap: 2px; align-content: start; }
.gwc h4 { margin: 0 0 2px; display: flex; align-items: center; gap: 6px; font: 700 15px var(--f-story); } .gwc h4 img { width: 20px; height: 20px; image-rendering: pixelated; }
.gwc h4 small { margin-left: auto; font: 11px var(--f-ui); color: var(--muted); }
.gw-it { padding: 1px 4px; text-align: left; background: none; border: 1px solid transparent; font: 13.5px/1.4 var(--f-ui); color: var(--paper); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.gw-it:hover { border-color: var(--accent); } .gw-it.done { color: var(--good); } .gw-it i { font-style: normal; display: inline-block; width: 14px; color: var(--muted); } .gw-it.done i { color: var(--good); }
.gw-learn { grid-template-columns: repeat(4, minmax(0, 1fr)); } .gw-learn .gw-none { grid-column: 1 / -1; }
.gwc .gw-none { font-size: 12px; color: #4d6570; padding: 1px 4px; }
.gopts { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; } .gopts .opt { min-width: 0; } .gopts .opt > span { white-space: nowrap; flex-shrink: 0; } .gopts .opt > em { white-space: normal; min-width: 0; text-align: left; } .gopts .opt.on { border-color: var(--accent); background: #2a2a1c; color: var(--accent); }
#gtipcard b { color: var(--accent); }
</style>`);

/* ---------- 說明卡：眼下、消息、醒來面板的格子 ---------- */
function gdTipCard(k, a) {
  if (k === 'gnow') { const x = gdNow()[+a]; if (!x) return null; const w = gdWhere(x.go); return { t: x.text, rows: [['誰交代的', x.by || ''], ['怎麼做', x.tip || ''], ['去哪', w ? w.n + '（點一下標在地圖上）' : '點一下看消息頁']] }; }
  if (k === 'gway') { const w = GW[a], g = gX(); if (!w) return null; const h = g.h[a], wh = gdWhere(w.go);
    if (w.kind === 'mech') { const tc = g.tch && g.tch[a]; return { t: w.t, rows: [['怎麼做', w.text], ['誰教的', tc ? `第 ${tc[0]} 日・${gdFrom('teach:' + tc[1])}` : g.d[a] ? `第 ${g.d[a]} 日自己摸到的` : ''], ['說明', typeof TEACH !== 'undefined' && TEACH[a] ? '點一下看說明「' + TEACH[a].help + '」' : '']] }; }
    return { t: w.t, rows: [['消息', w.text], ['去哪', wh ? wh.n : ''], ['來處', g.d[a] ? `第 ${g.d[a]} 日去過、做過` : h ? `第 ${h[0]} 日・${gdFrom(h[1])}` : '']] }; }
  if (k === 'gwk') { const x = a[0] === 'w' ? GDATA.WAKE.worry[+a.slice(1)] : GDATA.WAKE.lives[+a.slice(1)]; if (!x) return null; const w = gdWhere(x.go);
    return { t: x.k || x.plan, rows: [['怎麼做', x.text], ['去哪', w ? w.n + '（點一下標在地圖上）' : '']] }; }
  return null;
}
const gdFrom = (f) => f === 'see' ? '自己看見的' : f === 'self' ? '自己摸到的' : f === 'next' ? '做著做著想到的' : f === 'rumor' ? '聽傳聞說的' : f === 'wake' ? '醒來時想到的'
  : /^(talk|visit):/.test(f) ? (DEF[f.split(':')[1]] ? DEF[f.split(':')[1]].n : '有人') + '說的' : /^teach:/.test(f) ? (DEF[f.slice(6)] ? DEF[f.slice(6)].n : '有人') + '教的' : '';
{ const st0 = statTip; statTip = function (key) {
  const [k, a] = String(key).split(':'); if (!['gnow', 'gway', 'gwk'].includes(k)) return st0(key);
  const r = S && P && gdTipCard(k, a); if (!r) return '';
  return `<b>${esc(r.t)}</b>${r.rows.filter(x => x[1]).map(([h, v]) => `<div><span>${h}</span>${esc(v)}</div>`).join('')}`;
}; }

/* ---------- 眼下：右側、時鐘與小地圖下面 ---------- */
const gnowEl = document.createElement('div'); gnowEl.id = 'gnow'; gnowEl.className = 'card'; gnowEl.hidden = true; gnowEl.setAttribute('aria-label', '眼下'); $('clock').after(gnowEl);
function gdRenderNow() {
  const L = S && P ? gdNow() : [];
  gnowEl.hidden = !L.length; if (!L.length) return;
  const c = $('clock'); gnowEl.style.top = (c.offsetTop + c.offsetHeight + 8) + 'px';
  const g = gX(), tgt = g.tgt && JSON.stringify(g.tgt.go);
  if (g.fold) { gnowEl.className = 'card fold'; gnowEl.innerHTML = '<span data-gn="fold" style="cursor:pointer">眼下 ▸</span>'; return; }
  gnowEl.className = 'card';
  gnowEl.innerHTML = `<div class="gn-h"><span>眼下<i class="gn-q" data-tip="trk">？</i></span><button type="button" data-gn="fold" title="收起">收</button></div>`
    + L.map((x, i) => { const w = gdWhere(x.go); return `<div class="gn-r">${trkBox(x.go || x.k === 'tut' ? x.k : null)}<button class="gn-ln${x.warn ? ' warn' : ''}${tgt && tgt === JSON.stringify(x.go) ? ' on' : ''}" type="button" data-gn="${i}" data-tip="gnow:${i}"><img src="${icoURL(x.ic || 'ui_quest')}" alt=""><span>${hl(x.text)}<small>${x.by ? esc(x.by) + '　' : ''}${w ? '→ ' + esc(w.m !== mapId() && gdMapAt(x.go) ? gdMapAt(x.go)[2] : w.n) : x.sub || '消息頁'}</small></span></button></div>`; }).join('');
}
gnowEl.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-gn]'); if (!b || !S) return; const v = b.dataset.gn, g = gX();
  if (v === 'fold') { g.fold = g.fold ? 0 : 1; stipHide(); gdRenderNow(); return qhudPlace(); }
  const x = gdNow()[+v]; if (!x) return;
  if (!x.go) { helpPanel(); gdHelpTo('消息'); return; }
  gdSetTgt(x.go); if (canAct() && !PANEL) mapPanel();
});
// 進行中的委託（panel_quest.js #qhud）排在眼下下面；眼下沒出就接在時鐘下面
function qhudPlace() { const u = gnowEl.hidden ? $('clock') : gnowEl; $('qhud').style.top = (u.offsetTop + u.offsetHeight + 8) + 'px'; }
{ const rh0 = refreshHUD; refreshHUD = function () { rh0(); if (S && P) { gdTick(); gdRenderNow(); } qhudPlace(); }; }
function gdHelpTo(name) { if (!PANEL) return; const i = helpPages().findIndex(p => p[0] === name); if (i >= 0) { PANEL.pg = i; renderPanel(); } }

/* ---------- 醒來面板 ---------- */
const gdWakeOn = () => gdOpt() === 0 && feelTest();
function wakePanel() {
  guideKey().lives++; guideKeySave(); gX();
  const card = (x, k, i) => `<button class="gwk" type="button" data-act="${k}" data-arg="${i}" data-tip="gwk:${k}${i}"><img src="${icoURL(x.ic)}" alt=""><b>${esc(x.k || x.plan)}</b><small>→ ${esc((gdWhere(x.go) || {}).n || '')}</small></button>`;
  openPanel({
    render() {
      const items = P.inv.filter(it => ITEMS[it.id].t !== 'quest' && !eqOn(P.inv.indexOf(it))).map(it => ITEMS[it.id].n + ' ×' + it.n).join('、');
      return { title: `${$('c-date').textContent}，你醒來了`, cls: 'wide gwake', body: `<p class="gw-who">你是${esc(P.name)}，剛到${TOWN_NAME}的平民。身上 ${P.gold} 兩、${esc(items || '兩手空空')}。</p>
<p class="gw-sec">先想三件事</p><div class="gw-row">${GDATA.WAKE.worry.map((x, i) => card(x, 'w', i)).join('')}</div>
<p class="gw-sec">鎮上的人是這樣過日子的（點一條，當成打算）</p><div class="gw-row">${GDATA.WAKE.lives.map((x, i) => card(x, 'l', i)).join('')}</div>
<p class="note">你也可以什麼都不做，走著看。滑鼠停在格子上看怎麼做；說明（H）的「身分與門路」有消息頁。</p><div class="opts">${optHTML({ act: 'close', label: '出門看看' })}</div>` };
    },
    on: {
      w(i) { const x = GDATA.WAKE.worry[+i]; closePanel(); gdSetTgt(x.go); },
      l(i) { const x = GDATA.WAKE.lives[+i]; gX().plan = +i; closePanel(); gdHear(x.way, 'wake', `打算：${x.plan}。${x.text}`); gdSetTgt(x.go); }
    }
  });
}
{ const hp0 = helpPanel; helpPanel = function (first) { if (first && S && P && gdWakeOn()) return wakePanel(); return hp0(first); }; }

/* ---------- 說明的「消息」「引導」兩頁：消息分活法排（機制不在這裡），學過的事另成一排 ---------- */
function gdWaysHTML() {
  const g = gX(); let left = 0;
  const cards = Object.keys(GDATA.LIFE).map(life => {
    const ids = Object.keys(GW).filter(i => GW[i].life === life && !gdMech(i)), heard = ids.filter(i => g.h[i] || g.d[i]);
    left += ids.length - heard.length;
    if (life === 'an' && !heard.length) return '';   // 暗路沒聽說時整組不顯示
    const ms = Object.keys(GDATA.MILE).filter(m => m.split('_')[0] === life && g.mile[m]), top = ms.length ? GDATA.MILE[ms[ms.length - 1]].n : '';
    return `<div class="gwc"><h4><img src="${icoURL(GDATA.LIFE[life][1])}" alt="">${GDATA.LIFE[life][0]}<small>${esc(top)}</small></h4>`
      + (heard.length ? heard.map(i => `<button class="gw-it${g.d[i] ? ' done' : ''}" type="button" data-act="gway" data-arg="${i}" data-tip="gway:${i}"><i>${g.d[i] ? '✓' : '・'}</i>${esc(GW[i].t)}</button>`).join('') : '<span class="gw-none">還沒聽說</span>') + '</div>';
  }).join('');
  const path = Object.keys(g.mile).filter(m => GDATA.MILE[m]).sort((a, b) => g.mile[a] - g.mile[b]).map(m => GDATA.MILE[m].n);
  const learnt = Object.keys(GW).filter(i => gdMech(i) && ((g.tch && g.tch[i]) || g.d[i]));
  return `<div class="gways">${cards}</div><p class="note">${left ? `還有 ${left} 條沒聽說：多跟人閒談、上客棧聽傳聞、跟人「打聽」、到處走走。` : ''}點一條聽說過的，把那個地方標在地圖上。</p>`
    + `<p class="gw-sec">學過的事（誰教的、怎麼做；點一條看說明）</p><div class="gwc gw-learn">${learnt.length ? learnt.map(i => `<button class="gw-it${g.d[i] ? ' done' : ''}" type="button" data-act="gway" data-arg="${i}" data-tip="gway:${i}"><i>${g.d[i] ? '✓' : '・'}</i>${esc(GW[i].t)}</button>`).join('') : '<span class="gw-none">還沒人教過你。鎮上開店的、做活的人，第一次跟他說話時多半會教你一手。</span>'}</div>`
    + (path.length ? `<p class="note">走過的路：${esc(path.join('・'))}</p>` : '');
}
function gdOptHTML() {
  const o = gdOpt();
  return kv([['引導', '醒來面板、右邊的「眼下」、有人上門說消息、鎮上的人第一次見面教你一手、傳聞帶消息。三檔：']])
    + `<div class="gopts">${GDATA.OPT.map((t, i) => `<button class="opt${i === o ? ' on' : ''}" type="button" data-act="gopt" data-arg="${i}"><span>${t}</span><em>${GDATA.OPT_NOTE[i]}</em></button>`).join('')}</div>`
    + kv([['危險行動', '出鎮、露宿前，照現在的飽食與寒意估這一趟會不會斷糧或凍僵，會就先問一次']])
    + `<div class="gopts"><button class="opt${guideKey().noAsk ? '' : ' on'}" type="button" data-act="gask"><span>${guideKey().noAsk ? '先問：關' : '先問：開'}</span><em>點一下切換</em></button></div>`;
}
{ const HP0 = helpPages; helpPages = function () { const p = HP0(); if (S && P) p.push(['消息', gdWaysHTML()], ['引導', gdOptHTML()]); return p; }; }
Object.assign(HELP_ON, {
  gway(id) { const w = GW[id]; if (!w) return; if (w.kind === 'mech') { if (typeof TEACH !== 'undefined' && TEACH[id]) gdHelpTo(TEACH[id].help); return; } if (w.go) { closePanel(); gdSetTgt(w.go); } },
  gopt(n) { guideKey().opt = +n; guideKeySave(); UI.refresh(); },
  gask() { guideKey().noAsk = guideKey().noAsk ? 0 : 1; guideKeySave(); }
});
