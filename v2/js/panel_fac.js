'use strict';
/* V2-DC 勢力面板（J）：往來｜天下｜城況；跳出的解鎖小卡、畫面上方的橫幅（得名、進鎮那一行字）。
   天下的資料讀舊版 js/world.js（SHL_WORLD，原樣載入；它只匯出 window.SHL_WORLD，不跟第二版的 world.js 撞名）。 */
document.head.insertAdjacentHTML('beforeend', `<style>
.fac .fcard { display: grid; grid-template-columns: 48px 1fr 168px; gap: 10px; align-items: center; padding: 8px 10px; border: 1px solid var(--line); margin-bottom: 6px; }
.fac .fcard.dim { opacity: .55; }
.fac .fem { width: 48px; height: 48px; image-rendering: pixelated; }
.fac .fnm { display: flex; gap: 8px; align-items: baseline; } .fac .fnm b { font: 700 15px var(--f-story); } .fac .fnm span { color: var(--muted); font-size: 12px; }
.fac .fbar { position: relative; height: 10px; margin: 18px 0 4px; background: rgba(255,255,255,.06); border: 1px solid var(--line); }
.fac .fbar > i { position: absolute; left: 0; top: 0; bottom: 0; background: var(--fc, var(--accent)); }
.fac .tick { position: absolute; top: -20px; width: 18px; margin-left: -9px; text-align: center; }
.fac .tick::after { content: ''; position: absolute; left: 8px; top: 16px; width: 2px; height: 14px; background: var(--line); }
.fac .tick img { width: 16px; height: 16px; image-rendering: pixelated; filter: grayscale(1) brightness(.55); }
.fac .tick.on img { filter: none; } .fac .tick.on::after { background: var(--paper); }
.fac .tick em { position: absolute; top: 30px; left: 0; width: 18px; font: 10px var(--f-ui); color: var(--muted); font-style: normal; }
.fac .fhow { display: flex; flex-wrap: wrap; gap: 3px 8px; font-size: 11px; color: var(--muted); }
.fac .fhow span { display: inline-flex; align-items: center; gap: 2px; white-space: nowrap; } .fac .fhow img { width: 14px; height: 14px; image-rendering: pixelated; }
.fac .rep { margin: 0 0 8px; color: var(--muted); } .fac .rep b { color: var(--paper); }
.fac .world { display: grid; grid-template-columns: 250px 1fr; gap: 10px; }
.fac .flist { max-height: 470px; overflow: auto; border: 1px solid var(--line); padding: 4px 6px; }
.fac .flist h3 { margin: 6px 0 2px; font-size: 12px; color: var(--muted); }
.fac .frow { display: flex; gap: 6px; align-items: center; width: 100%; padding: 2px 4px; background: none; border: 0; color: var(--paper); text-align: left; font: 13px var(--f-ui); cursor: pointer; }
.fac .frow.on, .fac .frow:hover { background: rgba(255,255,255,.07); } .fac .frow.un { color: var(--muted); }
.fac .fst { display: inline-block; width: 8px; height: 8px; border-radius: 50%; flex: none; }
.fac .fdet { border: 1px solid var(--line); padding: 8px 10px; max-height: 470px; overflow: auto; }
.fac .fdet h3 { margin: 0 0 6px; font: 700 16px var(--f-story); } .fac .fdet div { margin: 3px 0; font-size: 13px; } .fac .fdet .k { display: inline-block; width: 72px; color: var(--muted); }
.fac .towns { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.fac .tcol { border: 1px solid var(--line); padding: 8px 10px; } .fac .tcol.here { border-color: var(--accent); }
.fac .tcol h3 { margin: 0 0 6px; font: 700 15px var(--f-story); } .fac .tcol h3 small { color: var(--muted); font: 12px var(--f-ui); margin-left: 6px; }
.fac .tbar { display: grid; grid-template-columns: 34px 1fr 64px; gap: 6px; align-items: center; margin: 4px 0; font-size: 12px; }
.fac .tbar .b { height: 10px; border: 1px solid var(--line); background: linear-gradient(90deg, rgba(200,80,70,.25) 0 35%, rgba(230,200,90,.18) 35% 60%, rgba(120,190,110,.2) 60%); position: relative; }
.fac .tbar .b i { position: absolute; left: 0; top: 0; bottom: 0; }
.fac .ic { display: flex; align-items: center; gap: 3px; margin: 6px 0; font-size: 12px; }
.fac .ic img { width: 20px; height: 20px; image-rendering: pixelated; } .fac .ic img.off { filter: grayscale(1) opacity(.35); }
.fac .news { margin: 6px 0 0; padding-left: 16px; font-size: 12px; color: var(--muted); } .fac .news li { margin: 2px 0; }
.fac .bandit { margin-top: 10px; border: 1px solid var(--line); padding: 8px 10px; display: flex; gap: 10px; align-items: center; font-size: 13px; }
.fac .flag { display: inline-block; width: 14px; height: 18px; margin-right: 3px; background: linear-gradient(#b8a888, #b8a888) 0 0 / 2px 18px no-repeat, linear-gradient(#0a080c, #0a080c) 2px 1px / 11px 8px no-repeat; filter: drop-shadow(0 0 1px #c9b28a); }
.fac .flag.off { opacity: .2; }
.fac .acts { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; margin-top: 8px; } .fac .acts .opt { margin: 0; }
#facban { position: absolute; left: 50%; top: 14px; transform: translateX(-50%); z-index: 30; pointer-events: none; display: flex; flex-direction: column; align-items: center; gap: 6px; }
#facban .fb { padding: 8px 26px; background: rgba(13,20,26,.92); border: 1px solid var(--accent); color: var(--paper); font: 700 17px var(--f-story); letter-spacing: .08em; white-space: nowrap;
  box-shadow: 3px 3px 0 rgba(0,0,0,.35); animation: fbIn .45s ease; transition: opacity .5s, transform .5s; }
#facban .fb.out { opacity: 0; transform: translateY(-12px); }
#facban .fb.town { border-color: var(--line); font: 500 14px var(--f-ui); color: var(--muted); padding: 5px 18px; }
#facban .fb.quest { border-color: var(--good); color: #d8f0c8; } #facban .fb.rare { border-color: #b984ff; color: #e6d4ff; } #facban .fb.mile { border-color: #f2b441; color: #ffe7a8; }
#facban .fb.bad { border-color: var(--danger); color: #ffd2c8; }
#facban.tight .fb { padding: 3px 14px; font-size: 13px; } #facban.tight .fb.town { padding: 2px 10px; font-size: 12px; }
#facban.side { left: 80px; } #facban.side .fb { white-space: normal; width: 150px; padding: 4px 8px; text-align: center; }
@keyframes fbIn { from { opacity: 0; transform: translateY(-28px); } }
@media (prefers-reduced-motion: reduce) { #facban .fb { animation: none; transition: none; } }
#faccard { position: absolute; right: 18px; top: 90px; z-index: 30; width: 250px; padding: 10px 12px; background: rgba(13,20,26,.95); border: 1px solid var(--accent);
  display: grid; grid-template-columns: 36px 1fr; gap: 8px; align-items: center; transform: translateX(130%); transition: transform .4s ease; pointer-events: none; }
#faccard.on { transform: none; } #faccard img { width: 36px; height: 36px; image-rendering: pixelated; }
#faccard b { display: block; font: 700 14px var(--f-story); color: var(--accent); } #faccard span { font-size: 12px; color: var(--paper); }
</style>`);

/* ---------- 橫幅、解鎖小卡 ---------- */
const facEl = (id) => { let el = $(id); if (!el) { el = document.createElement('div'); el.id = id; app.appendChild(el); } return el; };
let FCARD_T = 0;
// 橫幅（V2-HC 整合成一處）：疊在畫面上方正中，最多三條、各留 4.5 秒（進鎮的城況 2.6 秒）。kind：town 小字灰框；quest、rare、mile、bad 換框色；其餘照舊
function facBanner(text, kind) {
  const box = facEl('facban'), el = document.createElement('div'); el.className = 'fb' + (kind ? ' ' + kind : ''); el.innerHTML = hl(text, kind);
  box.appendChild(el); while (box.children.length > 3) box.firstChild.remove();
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 500); }, kind === 'town' ? 2600 : 4500);
  return el;
}
// 面板開著時：橫幅縮小、排在面板上緣之上（放不下就丟掉舊的）；面板頂到畫面上緣時改放左邊的空白（之前會壓在面板標題上）
function facBanFit() {
  const box = $('facban'); if (!box) return;
  const pn = !modal.hidden && $('panel'), r = pn && pn.getBoundingClientRect(); box.classList.toggle('tight', !!pn); box.classList.remove('side'); box.style.top = '';
  if (!pn || !r.height) return;
  const top = r.top - app.getBoundingClientRect().top;
  while (box.children.length > 1 && box.offsetHeight > top - 6) box.firstChild.remove();
  if (box.offsetHeight <= top - 6) { box.style.top = Math.max(2, top - box.offsetHeight - 4) + 'px'; return; }
  box.classList.add('side'); box.style.top = Math.max(8, top + 8) + 'px';
}
{ const f0 = facBanner; facBanner = function (text, kind) { const el = f0(text, kind); facBanFit(); return el; }; }
{ const r0 = renderPanel; renderPanel = function () { const r = r0.apply(this, arguments); facBanFit(); return r; }; }
{ const c0 = closePanel; closePanel = function () { const r = c0.apply(this, arguments); facBanFit(); return r; }; }
new ResizeObserver(() => facBanFit()).observe($('panel'));   // 面板裡的圖片載入後會長高
$('panel').addEventListener('load', () => facBanFit(), true);   // 換一張一樣大的圖：中間縮了又長回原樣，ResizeObserver 不會叫
function facCard(f, p) {
  const el = facEl('faccard'); el.innerHTML = `<img src="${icoURL(FAC[f].ic)}" alt=""><div><b>${FAC[f].name} ${p[0]}・解鎖</b><span>${esc(p[2])}：${esc(p[3])}</span></div>`;
  requestAnimationFrame(() => el.classList.add('on')); clearTimeout(FCARD_T); FCARD_T = setTimeout(() => el.classList.remove('on'), 4200);
}

/* ---------- 往來 ---------- */
const facMet = (f) => f === 'dawn' || f === 'star' || repOf(f) > 0 || (f === 'crow' && S.facx && S.facx.nest);
TIPS.fac = (a) => { const [f, i] = a.split('.'), p = FAC_PERK[f] && FAC_PERK[f][+i]; return p ? { t: `${FAC[f].name} ${p[0]}：${p[2]}`, what: p[3], now: repOf(f) >= p[0] ? '已經到了。' : `還差 ${r2(p[0] - repOf(f))}。` } : null; };
function facCardHTML(f) {
  const v = repOf(f), P0 = FAC_PERK[f], nx = P0.find(p => v < p[0]), top = Math.max((P0.length ? P0[P0.length - 1][0] : 10) * 1.2, v * 1.05), pc = (x) => Math.min(100, x / top * 100).toFixed(1);
  const ticks = P0.map((p, i) => `<span class="tick${v >= p[0] ? ' on' : ''}" style="left:${pc(p[0])}%"${tipAt('fac:' + f + '.' + i)}><img src="${icoURL(p[1])}" alt=""><em>${p[0]}</em></span>`).join('');
  return `<div class="fcard" style="--fc:${FAC_COL[f]}"><img class="fem" src="${icoURL(FAC[f].ic)}" alt="">
<div><div class="fnm"><b>${FAC[f].name}</b><span>聲望 ${Math.floor(v)}${nx ? `・到 ${nx[0]} 有「${esc(nx[2])}」（還差 ${r2(nx[0] - v)}）` : P0.length ? '・好處都拿到了' : ''}</span></div><div class="fbar"><i style="width:${pc(v)}%"></i>${ticks}</div></div>
<div class="fhow">${FAC_HOW[f].map(([ic, t]) => `<span><img src="${icoURL(ic)}" alt="">${t}</span>`).join('')}</div></div>`;
}
function facGuildHTML() {
  if (typeof GUILD === 'undefined') return '';
  return Object.keys(GUILD).filter(k => P.guild && P.guild[k] && P.guild[k].rank >= 0).map(k => { const g = P.guild[k], G = GUILD[k];
    return `<div class="fcard"><img class="fem" src="${icoURL('ui_rep')}" alt=""><div><div class="fnm"><b>${G.n}</b><span>${G.ranks[g.rank]}・聲望 ${Math.floor(g.rep)}</span></div><div class="fbar"><i style="width:${Math.min(100, g.rep)}%"></i></div></div><div class="fhow"><span>交差事、升階（角色面板「身分」）</span></div></div>`; }).join('');
}
function facTabRep() {
  const rp = fameRepute(), tp = fameTop(), t = fameTitle();
  const fame = FM_LINES.map(l => `${FM.NAMES[l]} <b>${FM.TIERS[fmTier(fameOf(l))][1]}</b>（${Math.floor(fameOf(l))}）`).join('　');
  return `<p class="rep">${fame}${t ? `　名號 <b>${esc(t)}</b>` : ''}${rp.name ? `　風評 <b>${rp.name}</b>` : ''}</p>`
    + FAC_IDS.filter(facMet).map(facCardHTML).join('') + facGuildHTML()
    + (facMet('crow') ? '' : '<p class="note">還有些人沒打過交道。聽說岔口北邊那座烽燧，烏鴉特別多。</p>');
}

/* ---------- 天下 ---------- */
const FST_COL = { 正派: '#8fd07f', 偏正: '#bfe0a0', 中立: '#c9c3b0', 偏邪: '#e0a070', 邪: '#ee6a5c' };
const facKnown = (id) => FAC[id] ? facMet(id) : (typeof GUILD !== 'undefined' && GUILD[id] && P.guild && P.guild[id] && P.guild[id].rank >= 0) || id === 'warlord';
function facTabWorld(sel) {
  const W = window.SHL_WORLD; if (!W) return '<p class="note">（天下的資料沒有載入）</p>';
  const list = [['大', '大勢力'], ['中', '中勢力'], ['小', '小勢力']].map(([t, nm]) => `<h3>${nm}</h3>` + W.ORDER.filter(id => W.FACTIONS[id].tier === t).map(id => {
    const F = W.FACTIONS[id], k = facKnown(id);
    return `<button class="frow${id === sel ? ' on' : ''}${k ? '' : ' un'}" type="button" data-act="sel" data-arg="${id}"><span class="fst" style="background:${k ? FST_COL[F.stance] || '#888' : '#555'}"></span>${esc(F.name)}${FAC_IDS.includes(id) ? ` <small>${Math.floor(repOf(id))}</small>` : ''}</button>`;
  }).join('')).join('');
  const F = W.FACTIONS[sel], row = (k, v) => v ? `<div><span class="k">${k}</span>${v}</div>` : '';
  let det = '';
  if (F && facKnown(sel)) {
    const REL = { '+': '友好', '-': '敵對', '~': '暗中往來', '=': '合作／競爭', '>': '隸屬' }, g = {};
    for (const [id, txt, t] of F.rel || []) if (W.FACTIONS[id]) (g[t] = g[t] || []).push(esc(W.FACTIONS[id].name) + (txt && txt !== REL[t] ? `（${esc(txt)}）` : ''));
    det = `<h3>${esc(F.name)}</h3><p class="note">${esc(F.desc || '')}</p>` + row('立場', `<span class="fst" style="background:${FST_COL[F.stance]}"></span> ${F.stance}・${F.scope || ''}・${F.tier}勢力`) + row('地盤', esc(F.seat || '')) + row('營生', esc(F.trade || ''))
      + ['>', '+', '=', '~', '-'].map(t => row(REL[t], (g[t] || []).join('、'))).join('') + row('你能做的', esc(F.player || '')) + (FAC_IDS.includes(sel) ? row('聲望', `${Math.floor(repOf(sel))}・${esc(FAC[sel].how)}`) : '');
  } else if (F) det = `<h3>${esc(F.name)}</h3><p class="note">${F.tier}勢力。你還沒跟他們打過交道。</p><p class="say">茶客壓低聲音：「${esc((F.desc || '').split('。')[0])}……聽說的，誰知道呢。」</p>`;
  return `<div class="world"><div class="flist">${list}</div><div class="fdet">${det}</div></div>`;
}

/* ---------- 城況 ---------- */
const twCol = (v, lo, hi) => (v >= hi ? '#8fd07f' : v >= lo ? '#e6c84a' : '#ee6a5c');
function facTownHTML(tid, at) {
  const t = twOf(tid), G = TWD.GARRISON_NAMES, n = Math.max(t.Gnom, t.Geff), soldiers = Array.from({ length: Math.max(1, n) }, (_, i) => `<img src="${icoURL('w_spear')}" class="${i < t.Geff ? '' : 'off'}" alt="">`).join('');
  const bar = (nm, v, tier) => `<div class="tbar"><span>${nm}</span><div class="b"><i style="width:${v}%;background:${twCol(v, nm === '繁榮' ? 40 : 35, 60)}"></i></div><b>${tier} ${Math.round(v)}</b></div>`;
  return `<div class="tcol${at === tid ? ' here' : ''}"><h3>${TW_NAME[tid]}<small>${tid === twId() && townHere() ? '你在這裡' : ''}</small></h3>
${bar('繁榮', t.P, twPT(t.P))}${bar('治安', t.O, twOT(t.O))}
<div class="ic"><span>駐軍</span>${soldiers}<span>${G[t.Geff]}${t.debt ? '・欠餉 ' + t.debt + ' 天' : ''}${t.F ? `・軍費 ${Math.round(t.F)} 兩` : ''}</span></div>
<div class="ic"><span>財庫</span><img src="${icoURL('ui_coin')}" alt=""><b>${twTreas(t)}</b></div>
<div class="ic"><span>最近的事</span></div><ul class="news">${t.news.length ? t.news.map(n => `<li>第 ${n.d} 日：${esc(n.t)}</li>`).join('') : '<li>沒什麼事。</li>'}</ul></div>`;
}
// 告示牌前才有：資助巡邏三檔、疏通、上繳軍牌（有軍牌這種東西才列）
function facActs(tid) {
  const t = twOf(tid), W = twS(), step = t.Gnom < 3 ? TWD.UPKEEP[t.Gnom + 1] - TWD.UPKEEP[t.Gnom] : 1, left = Math.max(0, TWD.AID_REP_DAY - (W.aid.d === day() ? W.aid.n : 0)), tag = facTagId();
  return `<div class="acts">${TWD.AID_UNITS.map(u => optHTML({ act: 'aid', arg: u, label: `資助巡邏 ${u} 兩`, extra: t.Gnom >= 3 ? '駐軍已滿' : `夠 ${Math.floor((t.F + u) / step)} 天・破曉 +${r2(Math.min(u * TWD.AID_REP_PER, left))}`, dis: t.Gnom >= 3 || P.gold < u || t.F >= TWD.F_CAP })).join('')}`
    + optHTML({ act: 'shu', label: '疏通', extra: facShuWhy() || '通緝值 −30', dis: !!facShuWhy() })
    + (tag ? optHTML({ act: 'tag', label: '上繳軍牌', extra: `${countItem(tag)} 塊・破曉 +1／塊`, dis: !countItem(tag) }) : '') + '</div>';
}
function facTabTown(at) {
  const B = twS().reg.B, n = Math.min(5, Math.round(B / 15));
  return `<div class="towns">${TW_IDS.map(id => facTownHTML(id, at)).join('')}</div>${at ? facActs(at) : ''}
<div class="bandit"><span>灰窯原匪勢</span><span>${Array.from({ length: 5 }, (_, i) => `<i class="flag${i < n ? '' : ' off'}"></i>`).join('')}</span><span>${B >= 45 ? '路上不太平，流寇營、劫道都多' : B >= 25 ? '偶爾有劫道的' : '路上還算太平'}・斷路幫約 ${Math.round(twS().reg.crew)} 夥人</span></div>
<p class="note">${at ? '資助的軍費隔天才派人上街；疏通要破曉聲望 10。' : '每天清晨結一次帳。到鎮衙（渡陰關是關樓）門口的告示牌前可以資助巡邏。'}</p>`;
}

/* ---------- 面板 ---------- */
const FAC_TABS = ['往來', '天下', '城況'];
// 分頁列：每一頁都用這一支畫（別的檔加的頁也是），頁名後面要帶數字的包這一支（jianwen.js 見聞錄）
function facTabsHTML(pg) { return tabsHTML(FAC_TABS.map((t, i) => [i, t]), pg); }
function facPanel(tab, at) {
  const pg = tab === 'town' ? 2 : 0;
  openPanel({ fac: 1, pg, at: at || null, sel: 'dawn',
    render() {
      const tabs = facTabsHTML(this.pg);
      const body = this.pg === 0 ? facTabRep() : this.pg === 1 ? facTabWorld(this.sel) : facTabTown(this.at);
      return { title: '勢力', cls: 'wide fac', body: tabs + body };
    },
    key(c) { const n = c === 'ArrowRight' ? 1 : c === 'ArrowLeft' ? -1 : 0; if (!n) return false; this.pg = (this.pg + n + 3) % 3; renderPanel(); return true; },
    on: { pg(i) { this.pg = +i; }, sel(id) { this.sel = id; }, aid(n) { twAid(this.at, +n); }, shu() { facShu(); }, tag() { facTagIn(); } } });
}
addEventListener('keydown', (ev) => {
  if (ev.code !== 'KeyJ' || ev.ctrlKey || ev.metaKey || ev.altKey || !S || S.over || (ev.target && /INPUT|TEXTAREA/.test(ev.target.tagName))) return;
  if (PANEL && PANEL.fac) { closePanel(); ev.preventDefault(); return; }
  if (PANEL || HEAD || S.arrest || ACT) return;
  facPanel(); ev.preventDefault();
});
