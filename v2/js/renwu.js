'use strict';
/* 第 37 批 7N 人物誌：角色面板「身分」那一組的一頁。只看：說過話的有名字的人，照所在的圖分組，一格一個頭像，角上是好感的心。
 * 選到一個人，上方的說明區（共用的 .gbar）寫：名字與職稱、在哪張圖、好感到哪一階與離下一階多遠、今天聊過／送過了沒、送禮試出來的喜好、心事到哪。
 * 不存東西：人從 S.ents（現在這張圖）與 S.maps[圖].ents（別張圖）找，說過話＝e.talkDay 有值（game.js talkLine）。 */
document.head.insertAdjacentHTML('beforeend', `<style>
.rw .gbar { margin-bottom: 6px; align-items: start; } .rw .gb-i img { width: 36px; height: 36px; }
.rw .gb-t > span { white-space: normal; }
.rw .grid { max-height: none; overflow: visible; }
.rw .gc .br { color: #f08aa0; letter-spacing: -1px; } .rw .gc .br.no { color: var(--danger); }
.rw .gc .mk { color: var(--accent); }
</style>`);
NPC_TABS.unshift({ id: 'renwu', name: '人物誌' });   // 「身分」後面第一頁
// 見過的人：[{ e, map }]，照圖（現在這張排第一）、再照名字
function rwPeople() {
  const L = [], add = (es, map) => { for (const e of es || []) if (e.k === 'npc' && !e.dead && e.talkDay !== undefined && DEF[e.def] && DEF[e.def].n && MAPS[map]) L.push({ e, map }); };
  add(S.ents, mapId()); for (const m in S.maps || {}) add(S.maps[m].ents, m);
  const ord = (m) => (m === mapId() ? '' : MAPS[m].name);
  return L.sort((a, b) => ord(a.map).localeCompare(ord(b.map), 'zh-Hant') || DEF[a.e.def].n.localeCompare(DEF[b.e.def].n, 'zh-Hant'));
}
const rwHearts = (a) => clamp(Math.floor(a / 20), 0, 5);   // 跟對話卡一樣：每 20 一顆
// 心事：沒有／還沒說／說了沒辦／辦完
function rwHeart(e) {
  const H = HEART[e.def]; if (!H) return '看不出有什麼心事';
  const s = htS()[e.def], c = htCur(e.def);
  if (s && s.st === 2) return '辦完了';
  if (c && c.s) return `說了，還沒辦：${c.H.t}（${htReady(e.def) ? '可以回報了' : htHint(e.def)}）`;
  const need = (c && c.H.aff) || HT.AFF;
  return (s && s.i ? '前一件辦完了；' : '') + ((e.aff || 0) >= need ? '還沒說・像是有話想說，找他聊聊' : `還沒說・好感 ${need} 才肯說`);
}
function rwCard(e, map) {
  const d = DEF[e.def], a = Math.round(e.aff || 0), lo = TY_TIER.find(([, v]) => a >= v), n = rwHearts(a);
  const tier = a <= -20 ? '反感' : a < 0 ? '冷淡' : TY_STR.tier[lo ? lo[0] : 'none'], nx = a >= 0 ? affNext(a) : '';
  const know = Object.entries(e.know || {}).sort((x, y) => y[1] - x[1]).filter(([id]) => ITEMS[id]).map(([id, v]) => `${ITEMS[id].n}${likeHeart(v)}`);
  const today = [e.talkDay === day() ? '聊過了' : '還沒聊', e.giftDay === day() ? '送過禮了' : '還沒送禮'].join('・');
  return `<div class="gbar"><div class="gb-i"><img src="${portraitURL(e, 'calm')}" alt=""></div><div class="gb-t">`
    + `<b>${esc(d.n)}${d.role ? ` <small>${esc(d.role)}</small>` : ''}</b><small>在${esc(MAPS[map].name)}</small>`
    + `<span>${lypEnt(e) ? lypHeartsHTML(e.def) : `<span class="lkw">${'♥'.repeat(n) || '♡'}</span>`} ${tier}・好感 ${a}${nx ? `・${nx}` : ''}</span>`
    + `<span>今天：${today}</span>`
    + `<span>喜好：${know.length ? esc(know.join('、')) : '還不知道（送過一次才知道他喜不喜歡）'}</span>`
    + `<span>心事：${esc(rwHeart(e))}</span></div></div>`;
}
function renwuTabHTML(pn) {
  const L = rwPeople();
  if (!L.length) return emptyHTML('還沒跟有名字的人說過話。撞上去按「交談」，說過話的人都會記在這裡。');
  let cur = L.find(x => x.e.def === pn.rwSel); if (!cur) { cur = L[0]; pn.rwSel = cur.e.def; }
  const groups = []; for (const x of L) { const g = groups[groups.length - 1]; if (g && g.map === x.map) g.L.push(x); else groups.push({ map: x.map, L: [x] }); }
  const cell = ({ e }) => { const a = Math.round(e.aff || 0), n = rwHearts(a), mk = typeof heartMark === 'function' && heartMark(e) ? '♥' : '';
    return `<button class="gc${e.def === pn.rwSel ? ' sel' : ''}" type="button" data-act="rw" data-arg="${e.def}" aria-label="${esc(DEF[e.def].n)}"><img src="${portraitURL(e, 'calm')}" alt="">`
      + (mk ? `<i class="mk">${mk}</i>` : '') + (a < 0 ? '<b class="br no">✕</b>' : n && !lypEnt(e) ? `<b class="br">${'♥'.repeat(n)}</b>` : '') + '</button>'; };
  return `<div class="rw" data-testid="renwu">${rwCard(cur.e, cur.map)}`
    + groups.map(g => `<div class="npc-h">${esc(MAPS[g.map].name)}</div><div class="grid">${g.L.map(cell).join('')}</div>`).join('') + '</div>';
}
{ const CP0 = charPanel; charPanel = function () {
  CP0(); if (!PANEL) return; const pn = PANEL, r0 = pn.render, k0 = pn.key;
  pn.render = function () { const o = r0.call(this); if (this.tab === 'renwu' && !this.sp) o.body = o.body.replace('<div class="empty">這一類的本事還沒練過。</div>', renwuTabHTML(this)); return o; };
  pn.on.rw = function (k) { this.rwSel = k; };
  // 上下鍵（W／S）在人物誌裡換人；左右、Tab 照舊換分頁
  pn.key = function (c) {
    if (this.tab === 'renwu' && !this.sp && /^(ArrowUp|ArrowDown|KeyW|KeyS)$/.test(c)) {
      const L = rwPeople().map(x => x.e.def), i = L.indexOf(this.rwSel); if (!L.length) return true;
      this.rwSel = L[(i + (c === 'ArrowUp' || c === 'KeyW' ? -1 : 1) + L.length) % L.length]; renderPanel(); return true;
    }
    return k0.call(this, c);
  };
  renderPanel();
}; }
