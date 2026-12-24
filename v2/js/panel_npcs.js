'use strict';
/* V2-BB 人事與傳聞的畫面：角色面板的「世間誌」「傳聞」兩頁、客棧的打聽面板。規則在 npcs.js。 */
document.head.insertAdjacentHTML('beforeend', `<style>
.npc-seats { display: grid; grid-template-columns: 1fr 1fr; gap: 2px 12px; margin-bottom: 10px; }
.npc-seats div { font-size: 13px; padding: 3px 8px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; background: #111c22; border-left: 3px solid var(--line); }
.npc-seats div.v { border-color: var(--danger); } .npc-seats div.a { border-color: #f0a04b; } .npc-seats div.f { border-color: var(--good); }
.npc-seats b { font-weight: 500; color: var(--muted); margin-right: 6px; }
.npc-seats img.npc-pt { width: 32px; height: 32px; image-rendering: pixelated; vertical-align: middle; margin: -6px 6px -6px -4px; }
.npc-row { font-size: 13px; padding: 4px 8px; border-bottom: 1px solid #1c2a32; }
.npc-row small { color: var(--muted); margin-right: 8px; font-variant-numeric: tabular-nums; }
.npc-h { font: 700 14px var(--f-story); margin: 6px 0 4px; color: var(--accent); }
</style>`);
const NPC_TABS = [{ id: 'chron', name: '人事' }, { id: 'rumor', name: '傳聞' }];
// 世間誌：鎮上各職位現在是誰（出缺、代理、新任）＋近事
function chronTabHTML() {
  const N = S.npc, seatsOf = (town) => SEAT_DEFS.filter(d => !SEAT[d.id].kid && SEAT[d.id].town === town).map(d => {
    const st = N.seats[d.id], R = NPC_BASE[d.id].role;
    if (!st.p) { const a = st.act ? `${DEF[st.act].n}（${NPC_STR.acting}）` : NPC_STR.vacant; return `<div class="${st.act ? 'a' : 'v'}"><b>${esc(R)}</b>${esc(a)}</div>`; }
    return `<div class="${seatFresh({ def: d.id }) ? 'f' : ''}"><img class="npc-pt" src="${bustURL(lookOf({ k: 'npc', def: d.id }), 'calm', 1)}" alt=""><b>${esc(R)}</b>${esc(d.n)}　<small>${ageOf(st.p)} 歲${yhoTag(d.id)}</small></div>`;
  }).join('');
  const towns = ['huiyao', 'duyin', ...yhoSeen()].map(t => `<div class="npc-h">${townName(t)}的人</div><div class="npc-seats" data-testid="npc-seats${t === 'huiyao' ? '' : '-' + t}">${seatsOf(t)}</div>`).join('');   // V2-DA：渡陰關的六個位子另一欄；V2-9H：外區去過的城（npcs_out.js）
  const rows = N.chron.slice(-40).reverse().map(r => `<div class="npc-row"><small>第 ${r.d} 天</small>${esc(chronText(r))}</div>`).join('') || emptyHTML(NPC_STR.empty);
  return `${towns}<div class="npc-h">${NPC_STR.chronHead}</div><div data-testid="npc-chron">${rows}</div>`;
}
// 聽過的傳聞（新的在上；富脈、異獸過了幾天就沒了）
function rumorListHTML() {
  const H = S.npc.heard;
  if (!H.length) return emptyHTML('還沒聽過什麼傳聞。客棧裡請一輪酒，或跟人閒聊，都聽得到。');
  return H.slice().reverse().map(r => { const old = (r.kind === 'vein' || r.kind === 'beast') && day() - r.d >= RM.days; return `<div class="npc-row"${old ? ' style="opacity:.5"' : ''}><small>第 ${r.d} 天・${RUMOR_NAME[r.kind]}</small>${esc(r.text)}${old ? '（已無人再提）' : ''}</div>`; }).join('');
}
// 客棧打聽
function rumorPanel(e) {
  openPanel({ live: 1, e, line: '「想聽點什麼？先請一輪酒再說。」',
    render() {
      const hate = !!townHere() && favorTier() === 'hate', free = rumorFree(), c = rumorCost();
      const o = optHTML({ act: 'hear', label: '請一輪酒，打聽傳聞', extra: hate ? '不跟你說閒話' : free ? '今天第一則：老闆請' : c + ' 兩', dis: hate || (!free && P.gold < c) });
      return { title: '打聽傳聞', cls: 'wide', body: `${whoHTML(e)}<p class="say">${hl(this.line)}</p><div class="opts">${o}${optHTML({ act: 'back', label: '返回' })}</div><div class="npc-h">聽過的傳聞</div><div class="list">${rumorListHTML()}</div>` };
    },
    on: { hear() { hearRumor(e); this.line = lastLog(); }, back() { interactPanel(e, '……'); } } });
}
