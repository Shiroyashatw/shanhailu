'use strict';
/* V2-BB 追蹤：右邊「眼下」「委託」每一列前面一個勾；勾了才指路（wayfind.js 畫邊上的箭頭與小地圖的點，教學的箭頭在 tut.js），不勾不畫。
 * 列的鍵（存 S.trkq = { 鍵: 1 勾／0 點掉 }，沒有＝沒勾）：q<委託 id>（眼下與委託同一件就同一個勾）、w／g／p／y／c 眼下的提醒、小目標、打算、消息、有人教的（guide.js、teach.js 給 k）、
 *   l… 帶人、護送、送東西這類「要到某個地方」的事（TRK_LEAD 給列；第一次出現就勾上，是你剛答應的）、tut 教學那一步（沒存過＝勾著；換步沿用）。
 * 事情了結：委託不在手上、帶人的事沒了、眼下那一列不在了，那一鍵就刪掉。 */
// 勾存在 S.trkq（整個世界一份）。原本存在 S.trk，跟獸跡追蹤（beast.js，每張圖各一份）撞了名：換圖勾就沒了。舊存檔的 S.trk 是勾就搬過來。
function trkX() { if (!S.trkq) { const o = S.trk && !('lair' in S.trk) ? S.trk : null; S.trkq = o || {}; if (o) S.trk = null; } return S.trkq; }
const trkOn = (k) => !!k && !!S && (k === 'tut' ? trkX().tut !== 0 : !!trkX()[k]);
let TRK_V = 0;   // 勾一下就變：wayfind.js 的快取跟著重算
function trkSet(k, v) { trkX()[k] = v ? 1 : 0; TRK_V++; UI.refresh(); }
// 一列前面的勾（k 給 null：這一列沒地方可指，留空位對齊）
const trkBox = (k) => (k ? `<button class="trk${trkOn(k) ? ' on' : ''}" type="button" data-trk="${k}" aria-pressed="${trkOn(k)}" aria-label="追蹤" title="${trkOn(k) ? '追蹤中：點一下不指了' : '打勾：畫面上指路'}"></button>` : '<i class="trk"></i>');
// guide.js gdNow：眼下的前兩條，勾著的多留一條；不在清單裡的眼下鍵刪掉
function trkTop(out) {
  const t = trkX(); for (const k in t) if (/^[wgpyc]/.test(k) && !out.some(x => x.k === k)) delete t[k];
  return out.filter((x, i) => i < 2 || trkOn(x.k)).slice(0, 3);
}
// 委託要指哪裡：做好了回去交（私人的找交代的人，榜上的回榜）；送貨、討伐、清剿去那裡（guide.js gdQuestGo）
const trkQGo = (q) => (feelReady(q) ? (q.giver && DEF[q.giver] ? { who: q.giver } : (typeof qbNear === 'function' && qbNear(q)) || { b: Q_BOARD[qTown(q)] || 'hy_board' }) : gdQuestGo(q));

// 心事（heart.js）要指哪裡：做好了回去找他、帶話找那個人、看一眼去那個地方；要東西、要打的不指（第 37 批 7F）
const trkHGo = (k) => { const c = typeof htCur === 'function' && htCur(k); if (!c || !c.s) return null; const w = c.H.want;
  return htReady(k) ? { who: k } : w.tell ? { who: w.tell } : w.at && !c.s.ok ? { m: w.at[0], x: w.at[1], y: w.at[2], n: MAPS[w.at[0]] ? MAPS[w.at[0]].name : '' } : null; };

// 目的地在別張圖：右欄多寫一句先往哪走（guide.js gdMapAt）
const trkAway = (go) => { const w = go && gdWhere(go), a = w && w.m !== mapId() && gdMapAt(go); return a ? `・${a[2]}` : ''; };

/* ---------- 要到某個地方的事：每一件一列 { k, text, go, ic } ---------- */
const TRK_LEAD = [
  // 路上的事：護送迷路的藥農、押逃兵（dyn.js）
  () => dynX().ev.filter(ev => ev.st === 'follow' && DYE_TO[ev.kind]).map(ev => ({ k: 'l' + ev.id, text: DYE_TON[ev.kind][1], go: { m: 'wild', x: DYE_TO[ev.kind][0], y: DYE_TO[ev.kind][1], n: DYE_TON[ev.kind][0] }, ic: ev.kind === 'herb' ? 'herb_zx' : 'dogtag' })),
  // 紅霧大潮：帶關外困著的人回西門、帶拜裂的人到祭點（evt_tide.js）
  () => { const ev = S.evt && tdEv(); if (!ev) return []; const r = tdPos('guandao') || TD_AT.rite, out = [];
    if (ev.d.out.includes('fol')) out.push({ k: 'ltdo', text: '帶關外的人回渡陰關西門', go: { m: 'guandao', x: 6, y: 39, n: '渡陰關西門' }, ic: 'bedroll' });
    if (ev.d.cult.includes('fol')) out.push({ k: 'ltdc', text: '帶拜裂的人到霧裡的祭點', go: { m: 'guandao', x: (r.rite || r)[0], y: (r.rite || r)[1], n: '霧裡的祭點' }, ic: 'cult_brand' });
    return out; },
  // 跑丟的牲口牽回村裡（season3.js）
  () => { const st = S.se && S.se.s3 && S.se.s3.stray, a = st && st.st === 'led' && s3Led(), v = a && s3Vil(st.p); return v ? [{ k: 'ls3', text: `把${DEF[a.def].n}牽回${v.n}`, go: { m: v.m, x: v.c[0], y: v.c[1], n: v.n }, ic: 'ui_explore' }] : []; },
  // 破曉營押軍需（mil.js）
  () => { const o = S.mil && S.mil.ord, w = CART_WP[CART_WP.length - 1]; return o && o.op === 'convoy' && !o.opened ? [{ k: 'lmil', text: '押軍需到渡陰關關倉後門', go: { m: 'guandao', x: w[0], y: w[1], n: '關倉後門' }, ic: 'parcel' }] : []; },
  // 暗路的差事：東西交到某人手上（evil_cult.js、evil_hs.js）
  () => { const j = typeof evJob === 'function' && evJob(), to = j && TRK_JOB[j.id]; return to && DEF[to] && countItem(TRK_JOB_IT[j.id]) ? [{ k: 'lev' + j.id, text: `${evSect().jobs[j.id].n}：交給${DEF[to].n}`, go: { who: to }, ic: 'parcel' }] : []; }
];
const TRK_JOB = { cult_carry: 'fz_keeper', hs_wash: 'np_ma', hs_fix: 'np_ding' }, TRK_JOB_IT = { cult_carry: 'cult_parcel', hs_wash: 'hs_bundle', hs_fix: 'hs_letter' };
function trkLeads() {
  const L = TRK_LEAD.flatMap(f => f()), t = trkX();
  for (const x of L) if (!(x.k in t)) { t[x.k] = 1; TRK_V++; }   // 剛答應：預設勾著
  for (const k in t) if (k[0] === 'l' && !L.some(x => x.k === k)) delete t[k];   // 到了、放棄：清掉
  return L;
}
// 眼下：要到某個地方的事排最前面；教學中只有教學那一步
{ const gn0 = gdNow; gdNow = function () {
  const tc = tutCur(), L = gdLive() && feelTest() && !tc ? trkLeads() : [];
  const r = tc ? [{ k: 'tut', text: `教學・${tc.t}`, sub: '怎麼做看左上；勾掉就不畫黃箭頭', tip: '左上的教學框寫著現在做什麼', go: null, ic: 'ui_quest' }] : gn0();
  return L.concat(r).filter((x, i) => i < 2 || trkOn(x.k)).slice(0, 3);
}; }
// 手上的委託不在了：那一勾清掉
{ const rh0 = refreshHUD; refreshHUD = function () {
  if (S && P) for (const k in trkX()) if ((k[0] === 'q' && !activeQuests().some(q => 'q' + q.id === k)) || (k[0] === 'h' && !trkHGo(k.slice(1)))) delete S.trkq[k];
  return rh0.apply(this, arguments);
}; }

/* ---------- 畫面：勾、抬頭的「？」 ---------- */
document.head.insertAdjacentHTML('beforeend', `<style>
.gn-r { display: grid; grid-template-columns: 14px minmax(0, 1fr); gap: 3px; align-items: center; }
.trk { display: block; position: relative; width: 14px; height: 14px; padding: 0; background: #0f1a20; border: 1px solid #5a6d76; flex: none; }
button.trk { cursor: pointer; } button.trk:hover { border-color: var(--accent); }
.trk.on { border-color: #ffd84a; } .trk.on::after { content: ''; position: absolute; left: 4px; top: 1px; width: 3px; height: 7px; border: solid #ffd84a; border-width: 0 2px 2px 0; transform: rotate(45deg); }
i.trk { border-color: transparent; background: none; }
.qh.ht .trk { display: inline-block; vertical-align: -2px; margin-right: 4px; }
.qh .trk { width: 12px; height: 12px; align-self: center; } .qh .trk.on::after { left: 3px; top: 0; } .qh .trk + span { flex: 1 1 auto; }
.gn-q { font-style: normal; margin-left: 5px; color: var(--muted); font-weight: 500; cursor: help; }
</style>`);
for (const el of [gnowEl, $('qhud')]) el.addEventListener('click', (ev) => { const b = ev.target.closest('[data-trk]'); if (b && S) trkSet(b.dataset.trk, !trkOn(b.dataset.trk)); });
// 教學那一列沒有去處：點整列也是切換勾（不開消息頁）
gnowEl.addEventListener('click', (ev) => { const b = ev.target.closest('[data-gn]'); if (!b || !S || !tutCur() || b.dataset.gn === 'fold') return; ev.stopImmediatePropagation(); trkSet('tut', !trkOn('tut')); }, true);
{ const st0 = statTip; statTip = function (key) { return key === 'trk' ? '<b>打勾才指路</b><div>勾了的那一列，畫面邊上有帶它小圖示的黃箭頭、小地圖上有黃點；可以勾好幾列。事情了結就自己消掉。</div>' : st0(key); }; }
