'use strict';
/* 盤查、緝拿、牢房、鎮衙四個面板（規則在 law.js） */
document.head.insertAdjacentHTML('beforeend', `<style>
.tag.wanted.sus { color: var(--accent); background: none; border-color: currentColor; animation: none; }
.law .stats { grid-template-columns: 1fr 1fr; }
.law .stats b { font-weight: 700; } .law .stats b.bad { color: var(--danger); } .law .stats b.warn { color: var(--accent); }
.law .stats .wide { grid-column: 1 / -1; }
</style>`);

// 善惡、通緝、賞金、罪名四格
function lawStats(full) {
  const s = lawSt(), t = P.wanted || 0, ch = Array.from(new Set(s.charges)).map(c => CHARGE_N[c] || c).join('、') || '—';
  const kt = kTier(P.karma), kc = kt === 'bad' || kt === 'xiong' ? 'bad' : '';
  return `<div class="stats"><div><span>${LAWS.panel.karma}</span><b class="${kc}">${karmaName(P.karma)}${full ? ` ${Math.round(P.karma)}` : ''}</b></div>`
    + `<div><span>${LAWS.panel.wanted}</span><b class="${t >= 2 ? 'bad' : t ? 'warn' : ''}">${LAWS.tier[t]}${s.felony ? '・重罪' : ''}${full && s.w ? ` ${Math.round(s.w)}` : ''}</b></div>`
    + `<div><span>${LAWS.panel.bounty}</span><b>${BOUNTY(s.w)} 兩</b></div><div><span>銀兩</span><b>${P.gold} 兩</b></div>`
    + `<div class="wide"><span>罪名</span><b>${ch}</b></div></div>`;
}
const lawOpts = (o) => `<div class="opts">${o.map(([arg, label, extra, cls, dis]) => optHTML({ act: 'c', arg, label, extra, cls, dis })).join('')}</div>`;

/* ---------- 盤查、補罰金、緝拿、自首 ---------- */
UI.arrest = (g) => {
  openPanel({ locked: 1,
    render() {
      const mode = lawSt().mode, n = P.inv.filter(i => i.st).reduce((a, i) => a + i.n, 0) + (cargo().qx ? cargo().q : 0);
      const note = mode === 'fine' ? '補了罰金，今天差役不再為這張懸賞令攔你；身上有贓物還是要搜。' : n ? `接受搜查或被拿下時，身上的 ${n} 件${cargo().qx ? '贓物與違禁品（鹽鐵超過 16 件）' : '贓物'}會被沒收，鎖進鎮衙的證物箱。` : '';
      return { title: meetTitle(mode), cls: 'law', body: `${whoHTML(g)}<p class="say">${esc(meetText(mode))}</p>${lawStats()}${note ? `<p class="note warn">${note}</p>` : ''}${lawOpts(meetOpts(mode))}` };
    },
    on: { c(a) { closePanel(); lawChoose(a, g); } } });
};

/* ---------- 牢房 ---------- */
UI.jail = () => {
  openPanel({ locked: 1,
    render() {
      const s = lawSt(), C = s.case, J = LAWS.jail; if (!C) return { title: '', body: '' };
      const left = Math.max(0, C.end - S.t), d = Math.floor(left / 1440), h = Math.ceil((left % 1440) / 60);
      const pend = C.stage === 'pend', night = TM.phaseOf(S.t) === 'night', gb = guardBribeCost(C), pr = paroleCost(C);
      const o = [['hour', J.wait, ''], ['next', J.waitNext, '牢飯或出獄']];
      if (pend) {
        o.push(['escape', J.escape, `${night ? '' : J.escapeNote + '・'}${pc(escapeP())}`, 'crime', !night || C.escWday === wday()]);
        o.push(['bribe', J.bribe, fill(J.bribeNote, { n: gb }) + '・' + pc(LAW.BRIBE_GUARD.p), 'crime', C.bribed || P.gold < gb]);
        o.push(['parole', J.parole, paroleOk(C) ? fill(J.paroleNote, { n: pr }) : '近 30 天沒有足夠的善行', '', !paroleOk(C) || P.gold < pr]);
      }
      const rows = `<div class="stats"><div class="wide"><span>${J.charges}</span><b>${C.charges.map(c => CHARGE_N[c] || c).join('、') || '—'}</b></div>`
        + `<div><span>${J.verdict}</span><b>${LAWS.verdict.jail} ${C.days} 天</b></div><div><span>${J.release}</span><b class="warn">${[d && d + ' 天', h && h + ' 小時'].filter(Boolean).join(' ') || '馬上'}後</b></div>`
        + `<div><span>飽食</span><b>${Math.round(P.sat)}</b></div><div><span>銀兩</span><b>${P.gold} 兩</b></div></div>`;
      const hint = pend ? '重罪待決：黑夜可以試著逃獄，也能買通獄卒；近 30 天有善行的可以贖罪改判。' : '刑期滿了就放你出去。牢飯一天兩頓。';
      return { title: `${J.title}<small>${esc(BLD[BIDX.hy_board].n)}牢房・${String(hour()).padStart(2, '0')}:${String(S.t % 60).padStart(2, '0')}</small>`, cls: 'law',
        body: `<p class="say me">${esc(lastLog())}</p>${rows}<p class="note">${hint}</p>${lawOpts(o)}` };
    },
    on: { c(a) { lawJail(a); if (!lawSt().case) closePanel(); } } });
};

/* ---------- 鎮衙：繳罰金、自首 ---------- */
function lawPanel(e) {
  openPanel({ live: 1, e,
    render() {
      const s = lawSt(), Sv = LAWS.svc, n = payoffCost();
      const why = !(s.w > 0) ? Sv.fineNo : s.felony ? Sv.fineFelony : P.wanted > 2 ? '重犯以上不收罰金，要過堂。' : '';
      const o = [['fine', Sv.fine, why ? '' : fill(Sv.fineNote, { n }), '', !!why || P.gold < n], ['surr', Sv.surrender, P.wanted ? '押進牢房' : Sv.surrenderNo, 'danger', !P.wanted], ['back', '返回', '']];
      return { title: LAWS.panel.title, cls: 'law', body: `${whoHTML(e)}${lawStats(1)}${why && s.w > 0 ? `<p class="note bad">${why}</p>` : ''}${lawOpts(o)}` };
    },
    on: { c(a) { if (a === 'fine') payoff(); else if (a === 'surr') { closePanel(); lawArrest({ surrender: true }); } else interactPanel(e, '……'); } } });
}
