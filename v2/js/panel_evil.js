'use strict';
/* V2-FB 門派：勢力面板（J）多一頁「門派」（身分、門功、差事、記號、敵意、目擊者、曝光的鎮），狀態列的小牌子，說明頁「門派」。
 * 都用包一層接（panel_fac.js facPanel、stir.js stirTags、panels.js helpPages），不改原本的函式。 */
document.head.insertAdjacentHTML('beforeend', `<style>
.fac .evg { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin-top: 8px; }
.fac .evc { border: 1px solid var(--line); padding: 6px 8px; display: grid; grid-template-columns: 28px 1fr; gap: 6px; align-items: center; font-size: 12px; }
.fac .evc img { width: 28px; height: 28px; image-rendering: pixelated; } .fac .evc.off { opacity: .45; } .fac .evc.bad { border-color: #b8463a; }
.fac .evc b { display: block; font: 700 13px var(--f-story); color: var(--paper); } .fac .evc span { color: var(--muted); }
.fac .pips { display: inline-flex; gap: 3px; margin-left: 6px; } .fac .pips i { width: 9px; height: 9px; border: 1px solid var(--line); transform: rotate(45deg); } .fac .pips i.on { background: #c8503a; }
.fac .eyes img { width: 14px; height: 14px; margin-right: 1px; }
.tag.evil { color: #e0705c; }
</style>`);

FAC_TABS.push('門派');
ICOURL.set('qq_flag', itemIcon16('qq_flag').toDataURL());   // 寨旗是第二版自有的 8×8 小圖，不在 SHL_ICONS
function evPanelHTML() {
  const E = evS(), id = E.in || Object.keys(E.left)[0] || (E.known.qq || E.oath ? 'qq' : null), Q = id && EVIL[id];
  if (!Q) return '<p class="note">你還沒踏進道上。聽說岔口黑攤的攤主認得不少道上的人——名聲壞一點、跟他做過幾回生意，他才肯說。</p>';
  const cell = (ic, b, t, cls) => `<div class="evc${cls ? ' ' + cls : ''}"><img src="${icoURL(ic)}" alt=""><div><b>${b}</b><span>${t}</span></div></div>`;
  const m = E.in ? E.merit : 0, top = Q.merit[2] * 1.15, pc = (x) => Math.min(100, x / top * 100).toFixed(1);
  const ticks = Q.merit.slice(1).map((v, i) => `<span class="tick${m >= v ? ' on' : ''}" style="left:${pc(v)}%"><img src="${icoURL('ui_rep')}" alt=""><em>${v}</em></span>`).join('');
  const pips = Q.ranks.map((r, i) => `<i class="${E.in && i <= E.rank ? 'on' : ''}"></i>`).join('');
  const st = E.in ? Q.ranks[E.rank] : E.left[id] ? '叛出' : E.oath ? '投名狀' : '有門路';
  let h = `<div class="fcard" style="--fc:#c8503a"><img class="fem" src="${icoURL('bandit')}" alt=""><div><div class="fnm"><b>${Q.n}</b><span>${st}・門功 ${m}</span><span class="pips">${pips}</span></div><div class="fbar"><i style="width:${pc(m)}%"></i>${ticks}</div></div>
<div class="fhow"><span><img src="${icoURL('w_saber')}" alt="">接差事</span><span><img src="${icoURL('ui_quest')}" alt="">交差</span><span><img src="${icoURL('o_dagger')}" alt="">劫道</span></div></div><div class="evg">`;
  const j = E.job, off = E.in && evOffer();
  h += j ? cell(Q.jobs[j.id].ic, Q.jobs[j.id].n, j.st === 'done' ? '辦好了，回去交差' : `第 ${j.due} 天前・${Q.jobs[j.id].how}`)
    : off && !E.offer.took ? cell(Q.jobs[off].ic, '今天的差事', `${Q.jobs[off].n}（找${DEF[Q.boss].n}接）`) : cell('ui_quest', '差事', E.in ? '今天沒有了' : '入夥才有', 'off');
  if (E.oath) h += cell('scroll', '投名狀', `${E.oath.rob ? '貨到手了' : '還沒劫到'}・第 ${E.oath.until} 天前交`);
  const n = E.in && evNext(); if (n) h += cell('ui_rep', `升${Q.ranks[E.rank + 1]}`, n.map(c => (c.ok ? '✓' : '✗') + c.t).join('・'), n.every(c => c.ok) ? '' : 'off');
  const flag = countItem(Q.mark.item);
  h += cell('qq_flag', Q.mark.n, flag ? '帶在身上・進城會被盤查、正派的門不讓進' : E.in && E.rank >= Q.mark.at ? '收在別處' : `${Q.ranks[Q.mark.at]}才發`, flag ? 'bad' : 'off');
  const host = E.host[id] || 0; h += cell('a_attack', '敵意', host ? `${host}・出城可能遇上${Q.hunt.title}・了結要 ${evPayCost(id)} 兩` : '沒有', host ? 'bad' : 'off');
  const w = E.wit.length; h += `<div class="evc${w ? '' : ' off'}"><img src="${icoURL('ui_explore')}" alt=""><div><b>目擊者 ${w}</b><span class="eyes">${`<img src="${icoURL('ui_explore')}" alt="">`.repeat(Math.min(w, 8))}${w ? '每天 15% 去告發' : '沒人看見過'}</span></div></div>`;
  const out = Object.keys(E.outed); h += cell('ui_rumor', '身分曝光', out.length ? out.map(t => TW_NAME[t] || t).join('、') + '・去鴉巢或募兵處交帳' : '沒有', out.length ? 'bad' : 'off');
  h += '</div>';
  if (E.in) h += `<div class="acts"><button class="opt danger" type="button" data-act="evquit">叛寨（寨旗不交回，敵意再 +${Q.hunt.noFlag}）</button></div>`;
  return h;
}
{ const FP0 = facPanel; facPanel = function (tab, at) {
  FP0(tab === 'evil' ? null : tab, at); if (!PANEL || !PANEL.fac) return;
  const r0 = PANEL.render, n = FAC_TABS.length;
  if (tab === 'evil') PANEL.pg = n - 1;
  PANEL.render = function () {
    if (this.pg !== n - 1) return r0.call(this);
    const tabs = `<div class="tabs">${FAC_TABS.map((t, i) => `<button class="tab${i === this.pg ? ' on' : ''}" type="button" data-act="pg" data-arg="${i}">${t}</button>`).join('')}</div>`;
    return { title: '勢力', cls: 'wide fac', body: tabs + evPanelHTML() };
  };
  PANEL.key = function (c) { const k = c === 'ArrowRight' ? 1 : c === 'ArrowLeft' ? -1 : 0; if (!k) return false; this.pg = (this.pg + k + n) % n; renderPanel(); return true; };
  PANEL.on.evquit = function () { evLeave(false); };
  renderPanel();
}; }

/* ---------- 狀態列的小牌子 ---------- */
{ const ST0 = stirTags; stirTags = function () {
  const r = ST0(); if (!S.evil) return r; const E = S.evil, id = E.in, h = Object.keys(E.host).find(k => E.host[k] > 0);
  const t = id ? `${EVIL[id].n}・${EVIL[id].ranks[E.rank]}` : h ? `${EVIL[h].n}追殺` : Object.keys(E.outed).length ? '身分曝光' : '';
  return r + (t ? `<span class="tag evil"${tipAt('evil')}>${t}</span>` : '');
}; }
TIPS.evil = () => {
  const E = evS(), id = E.in, h = Object.keys(E.host).find(k => E.host[k] > 0);
  if (id) return { t: `${EVIL[id].n}・${EVIL[id].ranks[E.rank]}`, what: `門功 ${E.merit}。按 J 看「門派」頁。`, now: countItem(EVIL[id].mark.item) ? `身上帶著${EVIL[id].mark.n}：進城會被盤查、正派的門不讓進。` : '', fix: `目擊者 ${E.wit.length} 人。` };
  if (h) return { t: `${EVIL[h].n}追殺`, what: `敵意 ${E.host[h]}。每天第一次出城，可能遇上${EVIL[h].hunt.title}。`, fix: `回窩裡賠 ${evPayCost(h)} 兩了結。` };
  return { t: '身分曝光', what: Object.keys(E.outed).map(t => TW_NAME[t] || t).join('、') + '的人知道你是道上的人：好感 −10、正派的門不讓進。', fix: '脫離門派後，到鴉巢或渡陰關募兵處交帳。' };
};

/* ---------- 說明頁 ---------- */
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(), Q = EVIL.qq;
  p.push(['門派', kv([['門路', `邪派不貼告示。窮奇寨（斷路幫）的門路在岔口黑攤：善惡惡名以下，或賣給攤主三回東西，他就肯說。岔口往礦場的路上有一道拒馬，守卡的收買路錢 ${QQ.FEE} 兩（匪勢 50 以上 ${QQ.FEE_HI} 兩），繳過當天再過不用給；也可以從坡上繞、或硬闖`],
    ['入夥', `找到當家的（窩在南邊小路西側的刺叢裡），先接投名狀：${Q.oath.days} 天內劫一趟過路的，再交 ${Q.oath.give.silver} 兩或 ${Q.oath.give.marked} 件贓物`],
    ['三階', `${Q.ranks.join(' → ')}：門功 ${Q.merit[1]} 加守卡上評一次升${Q.ranks[1]}（發寨旗）；門功 ${Q.merit[2]}、入夥滿 ${Q.days[2]} 天、探過一次巡邏升${Q.ranks[2]}。善名以上升不了最後一階`],
    ['差事', '當家的頭上每天一件：守卡、劫道、銷贓、探巡邏；小頭目多收刀，當家多劫鏢。交差加門功，逾期扣 1。小頭目以上，對野外的人「下手」多一個喚獸哨（三天一次）'],
    ['被認出來', `身上帶寨旗進城，城門的差役可能攔下盤查（認了記通匪 +${EVD.MARK_GATE.banditKin}）；入夥後幹壞事被看見，看見的人記著你（最多 ${EVD.WITNESS.cap} 人、${EVD.WITNESS.keep} 天），人在他的鎮上時每天 ${EVD.WITNESS.p * 100}% 去告發。身分曝光：那鎮好感 ${EVD.OUTED.favor}，藥鋪、窯神廟、破曉營的帳不讓進`],
    ['叛寨', `隨時能走，但不能再回來。寨裡記仇（敵意 ${Q.hunt.start}，寨旗沒交回再 +${Q.hunt.noFlag}），出城可能遇上追兵；回窩裡賠錢（敵意 × ${Q.hunt.pay} 兩）了結。脫離後到鴉巢或渡陰關募兵處交帳，曝光就解除`],
    ['清剿', '入夥的人不能接清匪的委託。端了路障（拒馬翻倒、五天沒人守）或斷路幫窩，匪勢下降，寨裡也記你一筆']])]);
  return p;
}; }
