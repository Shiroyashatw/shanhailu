'use strict';
/* V2-Y 行會的畫面：行會的人對話裡的「行會」面板（入會、升階、領差事、交差、退會）、角色面板的「身分」頁。規則在 guild.js。 */
document.head.insertAdjacentHTML('beforeend', `<style>
.gd-rk { display: grid; gap: 4px; }
.gd-rk > div { padding: 6px 10px; background: #111c22; border-left: 3px solid var(--line); font-size: 13px; }
.gd-rk > div.on { border-color: var(--accent); } .gd-rk > div.got { border-color: var(--good); }
.gd-rk b { font: 700 15px var(--f-story); margin-right: 8px; }
.gd-rk span { display: block; color: var(--muted); }
.gd-rk i { font-style: normal; margin-right: 4px; } .gd-rk i.ok { color: var(--good); } .gd-rk i.no { color: var(--danger); }
.gd-rk .pk { color: var(--paper); }
.gd-r3 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
.gd-c { padding: 6px 10px; background: #111c22; border-left: 3px solid var(--line); cursor: help; } .gd-c.on { border-color: var(--accent); } .gd-c.got { border-color: var(--good); }
.gd-c b { font: 700 15px var(--f-story); margin-right: 6px; } .gd-c small, .gd-c span { color: var(--muted); font-size: 12px; } .gd-c span { display: block; }
#gtip i.ok { color: var(--good); font-style: normal; } #gtip i.no { color: var(--danger); font-style: normal; }
.panel.gdp .opt em { white-space: normal; text-align: right; max-width: 60%; }
@media (max-width: 640px) { .panel.gdp .opt { flex-wrap: wrap; } .panel.gdp .opt em { margin-left: 30px; max-width: none; text-align: left; flex-basis: 100%; } }
</style>`);

const gdChk = (ok) => `<i class="${ok ? 'ok' : 'no'}">${ok ? '✓' : '✗'}</i>`;
// 一張差事：offer＝今天備的（接下）、mine＝手上的（交差、幫工）
function gdJobOpt(f, j, mode) {
  const g = gd(f), pay = `${j.pay.g} 兩・聲望 +${j.pay.rep}`;
  if (mode === 'offer') { const why = takeWhy(f, j); return optHTML({ act: 'take', arg: j.id, label: '接：' + esc(j.title), extra: why || pay, dis: !!why }); }
  const left = j.due - day(), due = left <= 0 ? '今日截止' : `剩 ${left} 天`;
  if ((j.kind === 'work' || j.kind === 'mg') && j.prog < j.n) return optHTML({ act: 'work', arg: j.id, label: '幫工：' + esc(j.title), extra: `${j.h || j.n} 小時・${due}` });
  const why = jobReadyWhy(j); return optHTML({ act: 'turnin', arg: j.id, label: '交差：' + esc(j.title), extra: (why || pay) + '・' + due, dis: !!why });
}
const GD_TIER = ['外圍', '正式', '核心', '最高'];
// 四階：一階一張小卡（階名、條件夠了幾項），條件逐項與好處在滑過去的說明卡（V2-LE）
function gdRanksHTML(f) {
  const G = GUILD[f], rk = guildRank(f);
  return '<div class="gd-r3">' + G.ranks.map((nm, i) => { const C = guildConds(f, i), n = C.filter(([ok]) => ok || rk >= i).length;
    const tip = `<b>${nm}</b>　<small>${GD_TIER[i]}</small>\n` + C.map(([ok, t]) => `${gdChk(ok || rk >= i)}${esc(t)}`).join('\n') + (G.perks[i].length ? '\n' + G.perks[i].map(p => `・${esc(p.t)}`).join('\n') : '');
    return `<div class="gd-c${rk === i ? ' on' : rk > i ? ' got' : ''}" data-g="${GTIP.push([null, tip]) - 1}"><b>${nm}</b><small>${GD_TIER[i]}</small><span>${rk >= i ? '已是' : `條件 ${n}／${C.length}`}・好處 ${G.perks[i].length} 項</span></div>`; }).join('') + '</div>';
}
function guildPanel(e) {
  const f = GUILD_OF[e.def], G = GUILD[f];
  openPanel({ live: 1, e, msg: '', sure: 0,
    render() {
      guildExpire();
      const g = gd(f), rk = g.rank, o = [];
      if (rk < 0) { const why = joinWhy(f); o.push(optHTML({ act: 'join', label: '入會', extra: why ? why.replace(/^.*，/, '') : `交${itemsTxt(G.join)}${G.joinWork ? `・幫工 ${G.joinWork} 小時` : ''}`, dis: !!why })); }
      else {
        if (rk < G.ranks.length - 1) { const why = rankWhy(f); o.push(optHTML({ act: 'up', label: '升為' + G.ranks[rk + 1], extra: why ? '條件見下' : '條件都夠了', dis: !!why })); }
        g.jobs.forEach(j => o.push(gdJobOpt(f, j, 'mine')));
        guildOffers(f).forEach(j => o.push(gdJobOpt(f, j, 'offer')));
        if (typeof workGuildOpts === 'function') workGuildOpts(f).forEach(x => o.push(optHTML(x)));   // 行會專屬的活（guild_work.js）
        o.push(optHTML({ act: 'leave', label: this.sure ? '確定退出？再按一次' : '退會', extra: '聲望保留、手上的差事作廢', cls: 'danger' }));
      }
      const you = rk >= 0 ? `你是${G.n}的${G.ranks[rk]}・聲望 ${Math.floor(g.rep)}・在會 ${day() - g.since} 日・差事 ${g.jobs.length}/${GD_CAP}` : `你還不是${G.n}的人。聲望 ${Math.floor(g.rep)}。`;
      const offers = rk >= 0 ? '' : `<p class="note">入會後才能領差事。今天備的：${guildOffers(f).map(j => esc(j.title)).join('、')}。</p>`;
      return { title: whoHTML(e), cls: 'wide gdp', body: `<p class="say">${hl(this.msg || xzSay(f) || `「${G.n}的事，找我。」`)}</p><p class="note">${you}</p>${offers}<div class="opts">${o.join('')}${optHTML({ act: 'back', label: '回去' })}</div>${xzBranchHTML(f)}<div class="sec">${G.n}的四階${qHTML('差事每天兩張、三天內交；跟委託榜分開算。訂製只收自己做的。行會可以兼任，退會沒有代價。滑過每一階看條件與好處。')}</div>${gdRanksHTML(f)}` };
    },
    on: {
      join() { this.msg = guildJoin(f) || lastLog(); },
      up() { this.msg = guildRankUp(f) || S.log.slice(-2).map(m => m.t).join('\n'); },
      take(id) { this.msg = guildTake(f, id) || lastLog(); },
      turnin(id) { this.msg = guildTurnIn(f, id) || lastLog(); },
      work(id) { this.msg = guildWork(f, id) || lastLog(); },
      wk(a) { this.msg = workGuildDo(f, a) || lastLog(); },
      leave() { if (!this.sure) { this.sure = 1; return; } this.sure = 0; this.msg = guildLeave(f) || lastLog(); },
      back() { interactPanel(e); }
    } });
}

/* ---------- 角色面板「身分」頁 ---------- */
const GUILD_TAB = { id: 'guild', name: '身分' };
function guildTabHTML() {
  guildExpire();
  const mine = guildIn();
  if (!mine.length) return emptyHTML(`還沒加入任何行會。找行會的人撞上去選「行會」就能入會，可以兼任：${GKEYS.map(f => `${GUILD[f].n}（${DEF[GUILD[f].who].n}）`).join('、')}。`);
  return mine.map(f => {
    const G = GUILD[f], g = gd(f), rk = g.rank, nx = rk < G.ranks.length - 1 ? guildConds(f, rk + 1) : [];
    return `<div class="gd-rk"><div class="on"><b>${G.n}・${G.ranks[rk]}</b><small>聲望 ${Math.floor(g.rep)}・在會 ${day() - g.since} 日・找${DEF[G.who].n}</small>`
      + guildPerks(f).map(p => `<span class="pk">・${esc(p.t)}</span>`).join('')
      + (nx.length ? `<span>升${G.ranks[rk + 1]}：</span>` + nx.map(([ok, t]) => `<span>${gdChk(ok)}${esc(t)}</span>`).join('') : '<span>已是最高階。</span>')
      + g.jobs.map(j => `<span>差事：${esc(j.title)}・${jobReadyWhy(j) || '可以交差'}・剩 ${Math.max(0, j.due - day())} 天</span>`).join('') + '</div></div>';
  }).join('');
}
