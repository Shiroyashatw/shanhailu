'use strict';
/* 行囊、角色兩個面板（快捷鍵 I、C）。規則在 char.js，這裡只畫。 */
const STAGE_C = { yellow: '#f2d45c', orange: '#f0a04b', red: 'var(--danger)' };
const FAVOR_C = { hate: 'var(--danger)', cold: '#f0a04b', known: 'var(--good)', kin: 'var(--good)', grace: 'var(--accent)' };   // 地方好感的檔：仇視紅、冷淡橙、生面白、熟面以上綠、恩人金
const LOAD_C = ['var(--good)', 'var(--paper)', '#f2d45c', 'var(--danger)'];   // 輕快綠、平常白、沉重黃、蹣跚紅
const INV_TABS = [['all', '全部'], ['gear', '兵甲'], ['food', '吃食'], ['med', '藥'], ['mat', '材料'], ['misc', '雜物']];
const invTab = (I) => I.slot ? 'gear' : I.t === 'food' ? 'food' : I.t === 'potion' || I.t === 'drug' ? 'med' : I.t === 'material' ? 'mat' : 'misc';
const DOLL = ['head', 'amulet', 'ring1', 'main', 'chest', 'off', 'gloves', 'belt', 'ring2', 'boots'];
const invKey = (it) => it.id + '|' + (it.st ? 1 : 0) + (it.q ? '|' + gradeOf(it) : '');   // 選中的那一疊（贓不贓、品級不同各是一疊）
// shortcut: 裝備格只記物品代號不記品級（品級不改兵甲數值）；同一件有兩個品級時「已裝備」標在行囊裡排前面的那幾件，要分清楚得讓裝備格記整個實例
const eqOn = (i) => { const it = P.inv[i]; let before = 0; for (let j = 0; j < i; j++) if (P.inv[j].id === it.id) before += P.inv[j].n; return before < eqCount(it.id); };
let PORTRAIT = null;
function selfPortraitURL() { if (!PORTRAIT) { const [c, g] = mkc(96, 96); g.imageSmoothingEnabled = false; g.drawImage(charSprite(PLOOK), 0, 0, 96, 96); PORTRAIT = c.toDataURL(); } return PORTRAIT; }
const bar = (f, c) => `<i class="pb"><b style="width:${clamp(f * 100, 0, 100)}%${c ? ';background:' + c : ''}"></b></i>`;

/* ---------- 行囊 ---------- */
function itemActs(it) {
  const I = ITEMS[it.id], a = [];
  if (I.slot && slotFor(it.id)) a.push(eqCount(it.id) >= countItem(it.id) ? ['uneq', '卸下'] : ['equip', '裝備']);
  if (it.id === 'road_pack') a.push(['use', '打開']);
  if (I.t === 'scroll') a.push(['use', '研讀']);   // magic.js
  const lt = typeof lightLabel === 'function' && lightLabel(it.id); if (lt) a.push(['use', lt]);   // 提燈、火把（dun.js）
  if (I.t !== 'food' && SICK_RAW[it.id]) a.push(['use', '生吃']);   // sick.js
  if (I.verb) a.push(['use', I.verb]); else if (I.t === 'food') a.push(['use', '吃']); else if (I.t === 'potion' || I.t === 'drug') a.push(['use', '服用']); else if (I.fu) a.push(['use', '使用']);
  if (barable(it.id)) a.push(['bar', onBar(it.id) ? '從技能欄取下' : '放上技能欄']);   // combat.js
  if (I.t !== 'quest') a.push(['drop', '丟下']);
  return a;
}
function invPanel() {
  openPanel({ live: 1, tab: 'all', sel: null,
    rows() { return P.inv.map((it, i) => i).filter(i => this.tab === 'all' || invTab(ITEMS[P.inv[i].id]) === this.tab); },
    selIdx() { return P.inv.findIndex(it => invKey(it) === this.sel); },
    render() {
      const D = SHL_DATA, [lo, hi] = weaponDmg(), lt = loadTier();
      const doll = DOLL.map(s => { const id = P.eq[s]; return `<button class="slot" type="button" style="grid-area:${s}" data-act="unslot" data-arg="${s}" title="${D.SLOT_NAMES[s]}${id ? '：' + ITEMS[id].n : ''}">${id ? `<img src="${itemIconURL(id)}" alt="${ITEMS[id].n}">` : D.SLOT_GLYPH[s]}</button>`; }).join('');
      const have = new Set(P.inv.map(it => invTab(ITEMS[it.id])));
      const tabs = INV_TABS.map(([k, n]) => `<button class="tab${k === this.tab ? ' on' : ''}${k !== 'all' && !have.has(k) ? ' dim' : ''}" type="button" data-act="tab" data-arg="${k}">${n}</button>`).join('');
      const si = this.selIdx();
      const rows = this.rows().map(i => {
        const it = P.inv[i], I = ITEMS[it.id], key = invKey(it);
        return `<button class="it${i === si ? ' sel' : ''}${qCls(it)}" type="button" data-act="sel" data-arg="${key}"><img src="${itemIconURL(it.id)}" alt=""><span>${I.n}${it.n > 1 ? ` <small>×${it.n}</small>` : ''}${eqOn(i) ? '<span class="eq">已裝備</span>' : ''}${it.st ? '<span class="st">贓</span>' : ''}</span><span class="q">${I.w * it.n} 斤</span><span class="p">${itemValue(it) * it.n} 兩</span></button>`;
      }).join('') || '<div class="empty">這一類沒有東西。</div>';
      let det = '<p class="note">選一樣東西看說明。</p>';
      if (si >= 0) {
        const it = P.inv[si], I = itemOf(it), src = D.ITEMS[it.id] || D.BASES[it.id] || I, q = gradeOf(it);
        const cat = (I.wtype ? D.WTYPE_NAMES[I.wtype] : D.SLOT_NAMES[I.slot] || TYPE_NAME[I.t]) + (I.ac ? '・' + PROF[I.ac === 'light' ? 'qing' : 'zhong'].name : '') + (I.two ? '・雙手' : '');
        const fx = [itemInfo(I)].concat(I.req ? Object.keys(I.req).map(a => `需要${ATTR[a].name} ${I.req[a]}`) : []).filter(Boolean).join(' · ');
        det = `<div class="dt-h${qCls(it)}"><img src="${itemIconURL(it.id)}" alt=""><b>${I.n}</b><small>${gradeName(q)}・${cat}${it.st ? `・<span class="st">${markName(it)}・${Math.max(1, MARK_FADE - (day() - (it.sd ?? day())))} 天後淡掉</span>` : ''}</small></div><p class="note">${fx}</p>${src.desc ? `<p class="desc">「${esc(src.desc)}」</p>` : ''}<div class="acts">${itemActs(it).map(([a, n]) => optHTML({ act: a, label: n })).join('')}</div>`;
      }
      return { title: `行囊<small>銀兩 ${P.gold}</small>`, cls: 'wide', body: `<div class="inv">
<div class="inv-me"><div class="doll"><img class="por" src="${selfPortraitURL()}" alt="你的樣子">${doll}</div>
<div class="stats"><div><span>攻擊</span>${lo}–${hi}</div><div><span>防禦</span>${armorVal()}</div></div>
<div class="load"><span>負重</span>${bar(carryNow() / carryCap(), LOAD_C[lt])}<span class="n">${carryNow()}／${carryCap()} 斤</span></div>
<div class="tier" style="color:${LOAD_C[lt]}">${LOAD_NAME[lt]}</div></div>
<div class="inv-bag"><div class="tabs">${tabs}</div><div class="list">${rows}</div><div class="detail">${det}</div></div></div>` };
    },
    act(a) {
      const i = this.selIdx(); if (i < 0) return; const id = P.inv[i].id;
      if (a === 'equip') equip(id); else if (a === 'uneq') unequip(EQ_SLOTS.find(s => P.eq[s] === id)); else if (a === 'use') useItem(i); else if (a === 'drop') dropItem(i); else if (a === 'bar') barToggle(id);
      if (this.selIdx() < 0) this.sel = null;
      UI.refresh();
    },
    key(c) {
      const r = this.rows(), at = r.indexOf(this.selIdx()), mv = (n) => { const i = r[clamp(at + n, 0, r.length - 1)]; if (i !== undefined) this.sel = invKey(P.inv[i]); };
      const tb = (n) => { const t = INV_TABS.findIndex(x => x[0] === this.tab); this.tab = INV_TABS[(t + n + INV_TABS.length) % INV_TABS.length][0]; this.sel = null; };
      if (c === 'ArrowDown' || c === 'KeyS') mv(at < 0 ? 0 : 1); else if (c === 'ArrowUp' || c === 'KeyW') mv(at < 0 ? 0 : -1);
      else if (c === 'ArrowRight' || c === 'KeyD') tb(1); else if (c === 'ArrowLeft' || c === 'KeyA') tb(-1);
      else if (c === 'Enter' || c === 'NumpadEnter') { const i = this.selIdx(); if (i >= 0 && itemActs(P.inv[i])[0]) this.act(itemActs(P.inv[i])[0][0]); }
      else return false;
      renderPanel(); const s = panelEl.querySelector('.it.sel'); if (s) s.scrollIntoView({ block: 'nearest' });
      return true;
    },
    on: {
      tab(k) { this.tab = k; this.sel = null; }, sel(k) { this.sel = k; },
      unslot(s) { if (P.eq[s]) { unequip(s); UI.refresh(); } },
      equip() { this.act('equip'); }, uneq() { this.act('uneq'); }, use() { this.act('use'); }, bar() { this.act('bar'); }, drop() { this.act('drop'); }
    } });
}

/* ---------- 角色 ---------- */
function charPanel() {
  openPanel({ live: 1, tab: SHL_DATA.PROF_GROUPS[0].id, attr: null,
    render() {
      const D = SHL_DATA;
      const attrs = D.ATTRS.map(a => `<button class="attr${this.attr === a.id ? ' on' : ''}" type="button" data-act="attr" data-arg="${a.id}" data-desc="${esc(a.desc)}"><b class="g">${a.g}</b><span>${a.name}</span><span class="v">${attrVal(a.id)}</span>${bar(P.attrXp[a.id] / attrNeed(a.id))}</button>`).join('');
      const fd = stageOf('food', P.sat), ft = stageOf('fat', P.fat), cd = stageOf('cold', P.cold || 0), lt = loadTier(), hpLow = P.hp < maxHp() * 0.3;
      const col = (c) => c ? ` style="color:${c}"` : '';
      const st = `<div><span>生命</span><b${col(hpLow && 'var(--danger)')}>${Math.max(0, Math.ceil(P.hp))}／${maxHp()}</b></div><div><span>${D.TEXT.map.food}</span><b${col(STAGE_C[fd.color])}>${Math.round(P.sat)} ${fd.name}</b></div><div><span>${D.TEXT.map.fat}</span><b${col(STAGE_C[ft.color])}>${Math.round(P.fat)} ${ft.name}</b></div><div><span>${D.TIME_STR.stat.cold}</span><b${col(STAGE_C[cd.color])}>${Math.round(P.cold || 0)} ${cd.name}</b></div><div><span>負重</span><b${col(lt >= 2 && LOAD_C[lt])}>${LOAD_NAME[lt]}</b></div>`
        + `<div title="${esc(FV_STR.note.replace('{place}', TOWN_NAME).replace('{call}', favorCallWord()))}"><span>${TOWN_NAME}</span><b${col(FAVOR_C[favorTier()])}>${FV_STR.tier[favorTier()]}</b></div>`;
      const tabs = profTabs().concat(GUILD_TAB, NPC_TABS).map(g => `<button class="tab${g.id === this.tab ? ' on' : ''}" type="button" data-act="tab" data-arg="${g.id}">${g.name}</button>`).join('');
      const profs = D.PROFS.filter(p => p.grp === this.tab && (P.prof[p.id].lv > 0 || P.prof[p.id].xp > 0)).map(p => {
        const s = P.prof[p.id], ths = Object.keys(p.perks).map(Number), next = ths.find(t => t > s.lv);
        return `<div class="prof"><b>${p.name}</b><span class="v">${s.lv}</span>${bar(s.lv >= 100 ? 1 : s.xp / profNeed(s.lv))}${next ? `<small class="nx">${next}：${p.perks[next]}</small>` : ''}${ths.filter(t => t <= s.lv).map(t => `<small class="got">✓ ${t}：${p.perks[t]}</small>`).join('')}</div>`;
      }).join('') + (this.tab === 'shu' ? magicTabHTML() : this.tab === 'guild' ? guildTabHTML() : this.tab === 'chron' ? chronTabHTML() : this.tab === 'rumor' ? rumorListHTML() : '') || '<div class="empty">這一類的本事還沒練過。</div>';
      const desc = this.attr ? ATTR[this.attr].desc : '把滑鼠移到素質上，或點一下，看它管什麼。';
      return { title: `${esc(P.name)}<small>${D.ORIGINS[0].name}・善惡 ${karmaName(P.karma)}${P.wanted ? '・' + tierName() : ''}</small>`, cls: 'wide', body: `<div class="cp">
<div><div class="sec">素質</div><div class="attrs">${attrs}</div><div class="sec">狀態</div><div class="stats">${st}</div>${sickCharHTML()}<p class="note cp-desc">${desc}</p></div>
<div><div class="tabs">${tabs}</div><div class="list profs">${profs}</div></div></div>
<p class="note">本事是做出來的：做什麼，什麼就會長。</p>` };
    },
    key(c) {
      const G = profTabs().concat(GUILD_TAB, NPC_TABS), t = G.findIndex(g => g.id === this.tab), n = c === 'ArrowRight' || c === 'KeyD' ? 1 : c === 'ArrowLeft' || c === 'KeyA' ? -1 : 0;
      if (!n) return false; this.tab = G[(t + n + G.length) % G.length].id; renderPanel(); return true;
    },
    on: { tab(k) { this.tab = k; }, attr(k) { this.attr = k; }, mbar(k) { barToggle(k); UI.refresh(); }, sit() { closePanel(); sitQi(); } } });
}
// 滑過素質時把說明放到欄底（不重畫整個面板）
panelEl.addEventListener('mouseover', (ev) => { const r = ev.target.closest('[data-desc]'), d = panelEl.querySelector('.cp-desc'); if (r && d) d.textContent = r.dataset.desc; });
