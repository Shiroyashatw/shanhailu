'use strict';
/* 盤查、緝拿、判決書與牢房、前線、結局、鎮衙的面板（規則在 law.js） */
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
      return { title: meetTitle(mode), cls: 'law', body: `${whoHTML(g)}<p class="say">${hl(meetText(mode))}</p>${lawStats()}${note ? `<p class="note warn">${note}</p>` : ''}${lawOpts(meetOpts(mode))}` };
    },
    on: { c(a) { closePanel(); lawChoose(a, g); } } });
};

/* ---------- 前線、結局（牢房的小框在 judge.js） ---------- */
const hLeft = (m) => { const H = Math.ceil(Math.max(0, m) / 60), d = Math.floor(H / 24), h = H % 24; return [d && d + ' 天', h && h + ' 小時'].filter(Boolean).join(' ') || '馬上'; };
const J_PART = { Jk: '善惡', Jcrime: '罪行', Jvictim: '苦主', Jsponsor: '', Jself: '自首', Jfight: '會武', Jrenlu: '人路', Jjur: '管轄', Jfug: '逃犯' };
const sgn = (n) => (n > 0 ? '+' + n : n < 0 ? '−' + -n : '0');
const clock = () => `${String(hour()).padStart(2, '0')}:${String(S.t % 60).padStart(2, '0')}`;
function frontPanel() {
  openPanel({ render() {
      const F = lawSt().front, Fs = LAWS.front; if (!F) return { title: '', body: '' };
      const d = day() - F.d0 + 1, nx = F.next < F.waves.length ? F.waves[F.next] : null, mates = S.ents.filter(e => frMate(e) && !e.down).length;
      const o = F.done ? [['enlist', '留下入伍', '破曉軍團'], ['home', '回關內', '送到渡陰關外']]
        : [['hour', LAWS.jail.wait, ''], ['next', LAWS.jail.waitNext, '開飯、下一波、期滿'], ['desert', Fs.desert, Fs.desertNote, 'danger', !!F.on]];
      const rows = `<div class="stats"><div class="wide"><span>${nx ? '下一波' : '期滿'}</span><b class="warn" data-testid="front-next">${nx ? `第 ${F.next + 1} 波・第 ${Math.floor(nx / 1440) - F.d0 + 2} 天 ${LAW.FRONT.waveMin / 60}:00・${hLeft(nx - S.t)}後` : (F.done ? '已經放人' : `${hLeft(F.end - S.t)}後放人`)}</b></div>`
        + `<div><span>撐過</span><b>${F.next}／${F.waves.length} 波</b></div><div><span>同袍</span><b>${mates} 人${F.graves.length ? `・新墳 ${F.graves.length} 座` : ''}</b></div>`
        + `<div><span>生命</span><b>${Math.round(P.hp)}／${maxHp()}</b></div><div><span>飽食・疲累</span><b>${Math.round(P.sat)}・${Math.round(P.fat)}</b></div></div>`;
      const note = F.done ? `<p class="note good">${Fs.done}期滿了，案銷、通緝歸零。伍長問你：留下來入伍，還是回關內？</p>` : F.on ? `<p class="note bad">${Fs.noRetreat}打完這一波才能等。</p>` : `<p class="note">築牆、搬屍、守壕溝${qHTML(`軍糧一天兩頓（${LAW.FRONT.meals.map(h => h + ':00').join('、')}），白天比平常累（×${LAW.FRONT.fatMult}）。每一波前醫官把你包紮到滿；打起來不能退。逃離前線就成了逃犯，再被抓到判斬。`)}</p>`;
      return { title: `${Fs.title}<small>${fill(Fs.day, { d: Math.min(d, F.days), n: F.days })}・${clock()}</small>`, cls: 'law', body: `<p class="say me">${esc(lastLog())}</p>${rows}${note}${lawOpts(o)}` };
    },
    on: { c(a) { if (a === 'enlist' || a === 'home') { closePanel(); frontLeave(a); return; } if (a === 'desert') { closePanel(); frontDesert(); return; } frontWait(a === 'next'); if (!lawSt().front || lawSt().front.on || S.over) closePanel(); } } });
}
// 牢房不開面板（V2-BA）：人就在牢房裡走動，左上的小框、撞床、撞牢門在 judge.js；押在前線的照舊開前線的面板
UI.jail = () => { if (lawSt().front) frontPanel(); };

// 結局：伏法（時間到）、死於前線。不能再醒來；墓誌銘照鎮民墓碑的寫法，義莊嫌隙 ≥ 3 不收屍、沒有墳（grave.js GV.NOGRAVE）
document.head.insertAdjacentHTML('beforeend', `<style>
.epitaph { display: grid; gap: 6px; justify-items: center; padding: 14px 16px; background: #2b2f31; border: 2px solid #121618; box-shadow: inset 0 0 0 1px #4a5256; }
.epitaph b { font: 700 13px var(--f-ui); color: var(--muted); letter-spacing: .3em; }
.epitaph pre { margin: 0; font: 16px/1.7 var(--f-story); color: var(--paper); text-align: center; white-space: pre-line; }
.epitaph p { margin: 0; font: 13px/1.5 var(--f-ui); color: var(--muted); }
</style>`);
function endingHTML(o) {
  const noGrave = typeof GV === 'object' && typeof gv === 'function' && gv().grudge >= GV.NOGRAVE, date = dateName(o.day), exec = o.end === 'exec';
  const ch = (o.charges || []).map(c => CHARGE_N[c] || c).join('、');
  const story = exec ? `${date}，獄卒開了牢門，手上沒有端飯。你被帶出了${o.jail}，沒有再回來。`
    : `${date}，關外的前線。你被${o.cause}擊倒在壕溝邊，同袍把你拖回來的時候，人已經涼了。`;
  const stone = `${P.name}\n${karmaName(P.karma)}${ch ? '・' + ch : ''}\n卒於${date}，${exec ? LAWS.death.exec : LAWS.death.front}。`;
  const grave = noGrave ? '義莊記著你的帳，不收你的屍。沒有墳。' : exec ? '義莊的人收了屍，葬在窯外的亂葬坡，插了一塊木牌。' : '同袍把你埋在壕溝後頭那排墳的最後一座。';
  return `<p class="say me">${esc(story)}</p><div class="epitaph" data-testid="epitaph"><b>墓誌銘</b><pre>${esc(stone)}</pre><p>${grave}</p></div><p class="note">這一生到這裡結束了。</p><div class="opts">${optHTML({ act: 'again', label: '重新開始' })}</div>`;
}
{ const d0 = UI.death; UI.death = () => {
  const o = S.over, F = P.law && P.law.front;
  if (o && !o.end && F && !F.done) Object.assign(o, { end: 'front', charges: (P.law.case || {}).charges });   // 前線死了就是真死（舊版 10.5）
  if (!o || !o.end) return d0();
  openPanel({ locked: 1, render() { return { title: o.end === 'exec' ? LAWS.death.exec : LAWS.death.front, cls: 'law', body: endingHTML(o) }; },
    on: { again() { newGame(); save(); closePanel(); UI.refresh(); UI.log(); helpPanel(true); } } });
}; }

/* ---------- 鎮衙：繳罰金、自首 ---------- */
function lawPanel(e) {
  openPanel({ live: 1, e,
    render() {
      const s = lawSt(), Sv = LAWS.svc, n = payoffCost();
      const why = !(s.w > 0) ? Sv.fineNo : s.felony ? Sv.fineFelony : P.wanted > 2 ? '重犯以上不收罰金，要過堂。' : '';
      const o = [['fine', Sv.fine, why ? (s.w > 0 ? '' : why) : fill(Sv.fineNote, { n }) + (P.gold < n ? '・銀兩不夠' : ''), '', !!why || P.gold < n], ['surr', Sv.surrender, P.wanted ? '押進牢房' : Sv.surrenderNo, 'danger', !P.wanted], ['back', '返回', '']];
      return { title: LAWS.panel.title, cls: 'law', body: `${whoHTML(e)}${lawStats(1)}${why && s.w > 0 ? `<p class="note bad">${why}</p>` : ''}${lawOpts(o)}` };
    },
    on: { c(a) { if (a === 'fine') payoff(); else if (a === 'surr') { closePanel(); lawArrest({ surrender: true }); } else interactPanel(e, '……'); } } });
}
