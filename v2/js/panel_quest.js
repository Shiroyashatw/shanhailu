'use strict';
/* 委託榜的面板（撞榜打開，第 43 批起畫在 qboard.js）與右欄的「進行中的委託」。規則在 quest.js。字句照舊版 data.js TEXT.quest。 */
const qIcon = (q) => q.kind === 'collect' ? itemIconURL(q.item) : q.kind === 'deliver' ? itemIconURL('parcel') : icoURL(SHL_DATA.ENEMIES[q.enemy].ic || q.enemy);
// 單子上的種類：每一種有自己的字（灰窯獸潮那張是 mil_dark.js 貼的 tide；路上小店主的尋物 wjfind 是私人委託，不上榜）
const Q_KIND = { collect: '收購', kill: '討伐', clear: '討伐', pxkill: '討伐', deliver: '送貨', tide: '獸潮', wjfind: '尋物', rescue: '救人' };
const qState = (q) => q.status === 'done' || questReady(q) ? '<span class="eq">可交付</span>' : q.status === 'active' ? '<span class="qa">已接</span>' : '';
// 一張委託一列：圖示、名稱與狀態、期限、賞金（V2-LE：委託榜、軍令牌的討伐單共用）。o：sel 選中、act 點下去、due／pay 換掉期限與賞金那兩格、btn 列尾的小按鈕
function questRowHTML(q, o) {
  o = o || {}; const tag = o.act ? 'button' : 'div';
  return `<${tag} class="it${o.sel ? ' sel' : ''}${o.btn ? ' wb' : ''}"${o.act ? ` type="button" data-act="${o.act}" data-arg="${q.id}"` : ''}><img src="${qIcon(q)}" alt=""><span>${esc(q.title)}${qState(q)}</span><span class="q">${o.due || questDueText(q)}</span><span class="p">${o.pay || questReward(q) + ' 兩'}</span>${o.btn || ''}</${tag}>`;
}
// 撞任何一塊委託榜都開同一個面板（第 43 批 3A：qboard.js qbPanel）
function boardPanel(bid) { qbPanel(bid); }

/* ---------- 右欄（眼下的下面）：進行中的委託 ---------- */
function renderQuestHUD() {
  const L = activeQuests();
  htmlIf($('qhud'), (L.length ? '<div class="qhh">委託</div>' : '') + L.map(q => {
    const r = questReady(q), n = questLeft(q), sub = r ? '可交付' : `${questHave(q)}/${q.need}・${n === null ? '長期' : n <= 0 ? '今日截止' : `剩 ${n} 天`}`;
    return `<div class="qh${r ? ' ok' : ''}" tabindex="0"${tipAt('qh:' + q.id)}>${trkBox(trkQGo(q) ? 'q' + q.id : null)}<span>${esc(q.title)}</span><b>${sub}</b></div>`;
  }).join('') + (typeof heartHUD === 'function' ? heartHUD() : ''));
}

