'use strict';
/* 委託榜的面板（撞榜打開）與左上狀態卡的「進行中的委託」。規則在 quest.js，這裡只畫。字句照舊版 data.js TEXT.quest。 */
const QTX = SHL_DATA.TEXT.quest;
const qIcon = (q) => q.kind === 'collect' ? itemIconURL(q.item) : q.kind === 'deliver' ? itemIconURL('parcel') : icoURL(SHL_DATA.ENEMIES[q.enemy].ic || q.enemy);
// 單子上的種類：每一種有自己的字（灰窯獸潮那張是 mil_dark.js 貼的 tide；路上小店主的尋物 wjfind 是私人委託，不上榜）
const Q_KIND = { collect: '收購', kill: '討伐', clear: '討伐', pxkill: '討伐', deliver: '送貨', tide: '獸潮', wjfind: '尋物', rescue: '救人' };
const qState = (q) => q.status === 'done' || questReady(q) ? '<span class="eq">可交付</span>' : q.status === 'active' ? '<span class="qa">已接</span>' : '';
// 一張委託一列：圖示、名稱與狀態、期限、賞金（V2-LE：委託榜、軍令牌的討伐單共用）。o：sel 選中、act 點下去、due／pay 換掉期限與賞金那兩格、btn 列尾的小按鈕
function questRowHTML(q, o) {
  o = o || {}; const tag = o.act ? 'button' : 'div';
  return `<${tag} class="it${o.sel ? ' sel' : ''}${o.btn ? ' wb' : ''}"${o.act ? ` type="button" data-act="${o.act}" data-arg="${q.id}"` : ''}><img src="${qIcon(q)}" alt=""><span>${esc(q.title)}${qState(q)}</span><span class="q">${o.due || questDueText(q)}</span><span class="p">${o.pay || questReward(q) + ' 兩'}</span>${o.btn || ''}</${tag}>`;
}
function boardPanel() {
  for (const q of boardQuests()) if (q.status === 'open') q.seen = 1;
  questMark();
  openPanel({ live: 1, sel: null,
    list() { return boardQuests(); },
    cur() { const l = this.list(); return l.find(q => q.id === this.sel) || l[0] || null; },
    render() {
      const l = this.list(), c = this.cur();
      const rows = l.map(q => questRowHTML(q, { act: 'sel', sel: q === c })).join('') || emptyHTML(hereTown() === 'zhenxi' ? '榜上的懸賞都揭完了。' : '板上空空如也，明天再來看看。');
      let det = '<p class="note">選一張委託看內容。</p>';
      if (c) {
        const m = questMult(c), acts = [];
        if (c.status === 'open' && boardOpen()) acts.push(optHTML({ act: 'take', label: QTX.take, extra: c.deposit ? `押金 ${c.deposit} 兩` : '', dis: !!c.deposit && P.gold < c.deposit }));   // 打烊只能看榜（上面有提示），不給揭榜、交付鈕
        if (questReady(c) && boardOpen()) acts.push(optHTML({ act: 'claim', label: QTX.deliver, extra: `得銀 ${questReward(c)} 兩` }));
        if (c.status === 'active') acts.push(optHTML({ act: 'drop', label: '放棄', cls: 'danger' }));
        const st = [[QTX.target, hl(c.title)], ['地點', hl(questWhere(c))],
          [QTX.reward, `${questReward(c)} 兩${m !== 1 ? '・' + FV_STR.pay.replace('{m}', m) : ''}`],
          ['押金', c.deposit ? c.deposit + ' 兩' : '無'],
          [QTX.due, questDueText(c) + (c.due ? `（第 ${c.due} 日前）` : '')]];
        if (c.status !== 'open') st.push(['進度', `${questHave(c)}／${c.need}`]);
        const fail = c.fixed ? (c.status === 'open' ? `接下後 ${longDays(c)} 天內交付，逾期撕榜` : '逾期撕榜') : QTX.failDeadline;
        det = `<div class="dt-h"><img src="${qIcon(c)}" alt=""><b>${esc(c.title)}</b><small>${Q_KIND[c.kind] || '委託'}${c.fixed ? '・懸賞' : ''}</small></div>
<div class="stats qst">${st.map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('')}</div><p class="note">${hl(fail + '。' + (c.kind === 'collect' ? '贓物也收。' : c.kind === 'deliver' ? `接下先付押金、包裹放進背包；送到${townName(c.to)}的榜交付，押金一起退。逾期押金沒收。` : '只算接下之後親手殺的。'))}</p>${acts.length ? `<div class="acts">${acts.join('')}</div>` : ''}`;
      }
      const shut = boardOpen() ? '' : `<p class="note warn">${boardName()}${SHL_DATA.TIME_STR.closedTag.replace('{time}', hhmm(Q_HOURS[0]))}：可以看榜，接委託與交付要等開門。</p>`;
      const t = `委託榜<small>${townName(hereTown())}・${boardName()}・${hereTown() === 'zhenxi' ? '長期貼固定懸賞，交了就撕' : `每天補滿${questMax(hereTown())}張，過期撕榜`}</small>`;
      const gid = TY_BOARD[hereTown()], g = gid && tyHeld(gid) && seatEnt(gid);   // 簽委託的人（ties.js TY_BOARD）在任、在這張圖：抬頭放他的半身像
      return { title: g && !g.dead ? `<div class="who"><img src="${portraitURL(g)}" alt="" title="${esc(eName(g))}"><div class="nm">${t}</div></div>` : t, cls: 'wide', body: `${shut}<div class="qb"><div class="list">${rows}</div><div class="detail">${det}</div></div>` };
    },
    key(c) {
      const l = this.list(), i = l.indexOf(this.cur()), n = c === 'ArrowDown' || c === 'KeyS' ? 1 : c === 'ArrowUp' || c === 'KeyW' ? -1 : 0;
      if (!n || !l.length) return false;
      this.sel = l[clamp(i + n, 0, l.length - 1)].id; renderPanel(); return true;
    },
    on: {
      sel(id) { this.sel = id; },
      take() { questTake(this.cur()); }, claim() { questClaim(this.cur()); }, drop() { questDrop(this.cur()); }
    } });
}

/* ---------- 右欄（眼下的下面）：進行中的委託 ---------- */
function renderQuestHUD() {
  const L = activeQuests();
  htmlIf($('qhud'), (L.length ? '<div class="qhh">委託</div>' : '') + L.map(q => {
    const r = questReady(q), n = questLeft(q), sub = r ? '可交付' : `${questHave(q)}/${q.need}・${n === null ? '長期' : n <= 0 ? '今日截止' : `剩 ${n} 天`}`;
    return `<div class="qh${r ? ' ok' : ''}" tabindex="0"${tipAt('qh:' + q.id)}>${trkBox(trkQGo(q) ? 'q' + q.id : null)}<span>${esc(q.title)}</span><b>${sub}</b></div>`;
  }).join('') + (typeof heartHUD === 'function' ? heartHUD() : ''));
}

