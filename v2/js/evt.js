'use strict';
/* V2-HA 大事件框架（照舊版 js/evt.js、docs/specs/SPEC-EVT.md 第 4 節精簡）：一件大事件＝一串階段（每階段幾天、進階段做什麼、每天做什麼）。
 * 全原同時只有一件；隨機大事件結束後 20 日不生下一件。每天清晨（包 dawn）結算，錯過的日子補跑（最多 60 天）。
 * 登記：EVT_DEFS[key] = { n, stages: [{ k, n, days }], roll(d) → 鎮或 null, start(ev, d), enter(ev, i, d), day(ev, d), end(ev, d) → { res, name, line },
 *   towns(ev) → 牽連到的鎮, tag(ev) 狀態牌短字, view(ev) 「大事」頁的內容, dawn(d) 每天都叫（有沒有事件都叫） }。
 * 對外：evtNow()、evtBusy(town)、evtLog(text)、evtStart(key, town)（測試也直接叫）。
 * 告知：傳聞（包 rumorNew）、委託榜置頂一張告示（包 boardPanel）、進鎮橫幅（facBanner）、勢力面板多一頁「大事」、狀態牌。
 * 存檔 S.evt = { day 結算到哪天, cur 進行中的 { key, id, town, born, st, sd 這階段第一天, d: {…} }, hist[], log[], gap 隨機大事件最早哪天, seq, x: {各事件自己的長期資料} }。
 * 測試鉤：window.EVT_OFF 關掉隨機；ACT_FAST 底下預設不隨機，除非 window.EVT_RAND；window.EVT_FORCE = 'huiyao' 下一個清晨直接在那鎮開（第一個登記的事件）。 */
const EVT_DEFS = {}, EVT_GAP = 20, EVT_HIST = 40, EVT_FIRST = 8;   // 第 37 批 7M：頭七天不擲隨機大事（新玩家還在學）
function evtS() {
  const X = S.evt || (S.evt = {});
  if (X.day === undefined) X.day = day();
  for (const k of ['hist', 'log']) if (!X[k]) X[k] = [];
  if (!X.x) X.x = {}; if (X.cur === undefined) X.cur = null; if (!X.gap) X.gap = 0; if (!X.seq) X.seq = 0;
  return X;
}
const evtNow = () => (S && S.evt && S.evt.cur) || null;
function evtBusy(town) { const e = evtNow(); return !!e && (!town || EVT_DEFS[e.key].towns(e).includes(town)); }
// 人在西山以外（北山、南山…）：西山的大事只在開始時講一句「聽說」，其餘照樣記進「大事」頁、不進訊息列（第 37 批 7M）
const evtTownN = (t) => TW_NAME[t] || (MAPS[t] && MAPS[t].town ? MAPS[t].town.name : t);   // 鎮西城不在 TW_NAME
const evtFar = () => !!S && regionOf(mapId()) !== 'xishan';
let EVT_SAID = null;
function evtLog(text, cls) {
  const X = evtS(); X.log.unshift({ d: day(), t: text }); X.log.length = Math.min(X.log.length, EVT_HIST); if (cls === false) return;
  if (!evtFar()) return log(text, cls || 'sys');
  const e = evtNow(); if (e && e.st === 0 && e.sd === day() && EVT_SAID !== e.id) { EVT_SAID = e.id; log(`【大事】聽說${evtTownN(e.town)}那邊出了事：${evtDef(e).n}。`, 'sys'); }
}
const evtDef = (e) => EVT_DEFS[e.key];
const evtStage = (e) => evtDef(e).stages[e.st];
const evtLeft = (e) => e.sd + evtStage(e).days - day();   // 這階段還有幾天（含今天）
const evtRandOff = () => !!(window.EVT_OFF || (window.ACT_FAST && !window.EVT_RAND));

function evtStart(key, town, d) {
  const X = evtS(), D = EVT_DEFS[key]; d = d || day(); if (X.cur) return null;
  const ev = X.cur = { key, id: 'e' + (++X.seq), town, born: d, st: 0, sd: d, d: {} };
  D.start(ev, d); D.enter(ev, 0, d); evtNews(ev); UI.refresh(); return ev;
}
function evtNext(ev, d) {
  const D = evtDef(ev); ev.st++;
  if (ev.st >= D.stages.length) return evtEnd(ev, d);
  ev.sd = d; D.enter(ev, ev.st, d); evtNews(ev);
}
function evtEnd(ev, d) {
  const X = evtS(), r = evtDef(ev).end(ev, d);
  X.hist.unshift({ key: ev.key, town: ev.town, d0: ev.born, d1: d, res: r.res, name: r.name, line: r.line }); X.hist.length = Math.min(X.hist.length, EVT_HIST);
  X.cur = null; X.gap = d + EVT_GAP; evtLog(`【大事】${r.line}`, r.res === 'grim' ? 'bad' : 'sys');
  if (typeof facBanner === 'function' && !evtFar()) facBanner(`${evtTownN(ev.town)}・${evtDef(ev).n}落幕・${r.name}`);
}
// 換階段時：橫幅（人在這張圖的鎮上）、傳聞重新可以講一次
function evtNews(ev) {
  const D = evtDef(ev), s = D.stages[ev.st], here = townHere() && D.towns(ev).includes(townHere().id);
  if (here && typeof facBanner === 'function') facBanner(`【大事】${evtTownN(ev.town)}・${D.n}・${s.n}`);
}
// 一個清晨：先換階段（滿天數的往下走），再跑當天；沒事件就擲隨機（大會比試那幾天不開，報名期照擲）
function evtDay(d) {
  const X = evtS(); for (const k in EVT_DEFS) if (EVT_DEFS[k].dawn) EVT_DEFS[k].dawn(d);
  const e = X.cur;
  if (e) { while (X.cur === e && d - e.sd >= evtStage(e).days) evtNext(e, d); if (X.cur === e) evtDef(e).day(e, d); return; }
  const f = window.EVT_FORCE; if (f) { window.EVT_FORCE = null; evtStart(Object.keys(EVT_DEFS)[0], f, d); return; }
  if (d < Math.max(X.gap, EVT_FIRST) || evtRandOff() || evtTourn()) return;
  for (const k in EVT_DEFS) { const t = EVT_DEFS[k].roll(d); if (t && festsOf(S.t, t).length) return; if (t) { evtStart(k, t, d); return; } }   // 第 37 批 7M：那鎮今天過節，大事讓節（明天再擲）
}
// 大會正在辦（鍛劍到比武）；報名那幾天不算
function evtTourn() { return typeof tournOn === 'function' && !!tournOn() && tnStage() !== 'notice'; }
function evtDawn() { const X = evtS(); for (let n = 0; X.day < day() && n < 60; n++) evtDay(++X.day); X.day = Math.max(X.day, day()); }
{ const D0 = dawn; dawn = function () { D0(); if (S && !S.over) evtDawn(); }; }

/* ---------- 告知：狀態牌、傳聞、委託榜、進鎮橫幅 ---------- */
{ const ST0 = stirTags; stirTags = function () {
  const r = ST0(), e = evtNow(); if (!e) return r; const n = evtLeft(e);
  return r + `<span class="stirl" style="color:#e8a090"${tipAt('evt')}>大事：${esc(evtDef(e).tag(e))}，這階段${n > 1 ? `還有 ${n} 天` : '今天過去'}</span>`;
}; }
TIPS.evt = () => {
  const e = evtNow(); if (!e) return { t: '大事', what: '這件事已經過去了。' };
  const D = evtDef(e); return { t: `大事：${evtTownN(e.town)}${D.n}`, what: D.what(e), now: '按 J 看「大事」頁：階段、病人、死者與你做過的事。' };
};
RUMOR_NAME.evt = '大事';
{ const R0 = rumorNew; rumorNew = function () {
  const e = evtNow(), sk = e && e.id + ':' + e.st, txt = e && evtDef(e).rumor(e);
  if (txt && !S.npc.heard.some(h => h.sk === sk)) { const r = { d: day(), kind: 'evt', text: txt, sk }; S.npc.heard.push(r); if (S.npc.heard.length > 30) S.npc.heard.shift(); return r; }
  return R0();
}; }
document.head.insertAdjacentHTML('beforeend', `<style>
.evnote { display: flex; gap: 10px; align-items: center; margin: 0 0 8px; padding: 6px 10px; border: 1px solid #c0504a; background: rgba(120,30,26,.18); }
.evnote img { width: 28px; height: 28px; image-rendering: pixelated; } .evnote b { color: #f0a090; font: 700 14px var(--f-story); } .evnote span { font-size: 12px; color: var(--paper); }
.evst { display: grid; grid-template-columns: repeat(6, 1fr); gap: 4px; margin: 8px 0; }
.evst div { padding: 4px 0; text-align: center; border: 1px solid var(--line); font-size: 12px; color: var(--muted); } .evst div.on { border-color: #e8a090; color: #f0c0b0; background: rgba(160,60,50,.22); } .evst div.past { color: var(--paper); opacity: .6; }
.evnum { display: flex; flex-wrap: wrap; gap: 6px 16px; margin: 6px 0; font-size: 13px; } .evnum span { display: inline-flex; gap: 4px; align-items: center; } .evnum img { width: 20px; height: 20px; image-rendering: pixelated; } .evnum b { font-size: 15px; }
.evhist { margin: 6px 0 0; padding-left: 16px; font-size: 12px; color: var(--muted); } .evhist li { margin: 2px 0; }
</style>`);
// 委託榜：有大事時置頂一張告示（兩鎮的榜都貼）
const evtNote = () => { const e = evtNow(); return e && evtDef(e).notice(e); };
{ const BP0 = boardPanel; boardPanel = function () {
  BP0(); const n = evtNote(); if (!PANEL || !n) return;
  const r0 = PANEL.render; PANEL.render = function () { const r = r0.call(this); const n2 = evtNote(); if (n2) r.body = `<div class="evnote"><img src="${icoURL('ui_rumor')}" alt=""><div><b>告示・${esc(n2[0])}</b><br><span>${hl(n2[1])}</span></div></div>` + r.body; return r; };
  renderPanel();
}; }
// 進鎮：城況那一行之後，再出一條大事的橫幅
let EVT_IN = null;
{ const M0 = mapTick; mapTick = function (o) {
  M0(o);
  const tid = townHere() && inTown(P.x, P.y) ? townHere().id : null, e = evtNow();
  if (tid && EVT_IN !== tid && e && evtDef(e).towns(e).includes(tid) && typeof facBanner === 'function') setTimeout(() => { const e = evtNow(); if (e && EVT_IN === tid) facBanner(`【大事】${evtDef(e).tag(e)}`); }, 2800);   // 到時候再取字，免得過了階段還印舊的
  EVT_IN = tid;
}; }

/* ---------- 勢力面板「大事」頁（插在「門派」前面，門派那頁仍是最後一頁） ---------- */
FAC_TABS.splice(3, 0, '大事');
function evtPanelHTML() {
  const X = evtS(), e = X.cur;
  let h = '';
  if (e) {
    const D = evtDef(e);
    h += `<h3 style="margin:0;font:700 16px var(--f-story)">${evtTownN(e.town)}・${D.n}<small style="color:var(--muted);font:12px var(--f-ui);margin-left:8px">第 ${e.born} 日起・第 ${e.st + 1}/${D.stages.length} 階段・還有 ${evtLeft(e)} 天</small></h3>`
      + `<div class="evst">${D.stages.map((s, i) => `<div class="${i === e.st ? 'on' : i < e.st ? 'past' : ''}">${s.n}<br><small>${s.days} 日</small></div>`).join('')}</div>` + D.view(e);
  } else h += '<p class="note">近來沒有大事。</p>';
  if (X.log.length) h += `<div class="sec" style="margin-top:8px">記下的事</div><ul class="evhist">${X.log.slice(0, 8).map(l => `<li>第 ${l.d} 日：${esc(l.t)}</li>`).join('')}</ul>`;
  h += `<div class="sec" style="margin-top:8px">過去的大事</div><ul class="evhist">${X.hist.length ? X.hist.slice(0, 10).map(r => `<li>第 ${r.d0}–${r.d1} 日：${esc(r.line)}</li>`).join('') : '<li>沒有。</li>'}</ul>`;
  return h;
}
{ const FP0 = facPanel; facPanel = function (tab, at) {
  FP0(tab === 'evt' ? null : tab, at); if (!PANEL || !PANEL.fac) return;
  const r0 = PANEL.render, me = FAC_TABS.indexOf('大事');
  if (tab === 'evt') PANEL.pg = me;
  PANEL.render = function () {
    if (this.pg !== me) return r0.call(this);
    const tabs = facTabsHTML(this.pg);
    return { title: '勢力', cls: 'wide fac', body: tabs + evtPanelHTML() };
  };
  if (FAC_TABS.length === 4) PANEL.key = function (c) { const k = c === 'ArrowRight' ? 1 : c === 'ArrowLeft' ? -1 : 0; if (!k) return false; this.pg = (this.pg + k + 4) % 4; renderPanel(); return true; };   // 沒有門派那頁時
  renderPanel();
}; }
