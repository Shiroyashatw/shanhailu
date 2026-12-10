'use strict';
/* 行囊、角色兩個面板（快捷鍵 I、C）。規則在 char.js，這裡只畫。 */
const STAGE_C = { yellow: '#f2d45c', orange: '#f0a04b', red: 'var(--danger)' };
const FAVOR_C = { hate: 'var(--danger)', cold: '#f0a04b', known: 'var(--good)', kin: 'var(--good)', grace: 'var(--accent)' };   // 地方好感的檔：仇視紅、冷淡橙、生面白、熟面以上綠、恩人金
const LOAD_C = ['var(--good)', 'var(--paper)', '#f2d45c', 'var(--danger)'];   // 輕快綠、平常白、沉重黃、蹣跚紅
const INV_TABS = [['all', '全部'], ['gear', '兵甲'], ['food', '吃食'], ['med', '藥'], ['mat', '材料'], ['misc', '雜物']];
const invTab = (I) => I.slot ? 'gear' : I.t === 'food' ? 'food' : I.t === 'potion' || I.t === 'drug' ? 'med' : I.t === 'material' ? 'mat' : 'misc';
const DOLL = ['head', 'amulet', 'ring1', 'main', 'chest', 'off', 'gloves', 'belt', 'ring2', 'boots'];
const invKey = (it) => it.id + '|' + (it.st || 0) + (it.q ? '|' + gradeOf(it) : '') + (it.lk ? '|k' + it.lk : '') + (it.af ? '|' + JSON.stringify(it.af) : '') + (it.u ? '|u' + P.inv.indexOf(it) : '');   // 選中的那一疊（記號、品級、落款、詞綴不同各是一疊；未鑑定的一件一格）
// 裝備格記品級、落款、詞綴（char.js ivKey）；完全一樣的幾件「已裝備」標在排前面的
const eqOn = (i) => { const it = P.inv[i], k = ivKey(it); if (it.u) return false; let before = 0; for (let j = 0; j < i; j++) if (P.inv[j].id === it.id && !P.inv[j].u && ivKey(P.inv[j]) === k) before += P.inv[j].n; return before < eqCount(it.id, it); };
let PORTRAIT = null;
function selfPortraitURL() { if (!PORTRAIT) { const [c, g] = mkc(96, 96); g.imageSmoothingEnabled = false; g.drawImage(charSprite(PLOOK), 0, 0, 96, 96); PORTRAIT = c.toDataURL(); } return PORTRAIT; }
const bar = (f, c) => `<i class="pb"><b style="width:${clamp(f * 100, 0, 100)}%${c ? ';background:' + c : ''}"></b></i>`;

/* ---------- 行囊 ---------- */
function itemActs(it) {
  const I = ITEMS[it.id], a = [];
  if (it.u) a.push(['ident', '鑑定']);   // affix.js
  else if (I.slot && slotFor(it.id)) a.push(eqCount(it.id, it) >= invCount(it) ? ['uneq', '卸下'] : ['equip', '裝備']);
  if (it.id === 'road_pack') a.push(['use', '打開']);
  if (I.t === 'scroll') a.push(['use', '研讀']);   // magic.js
  const lt = typeof lightLabel === 'function' && lightLabel(it.id); if (lt) a.push(['use', lt]);   // 提燈、火把（dun.js）
  if (I.t !== 'food' && SICK_RAW[it.id]) a.push(['use', '生吃']);   // sick.js
  if (I.verb) a.push(['use', I.verb]); else if (I.t === 'food') a.push(['use', '吃']); else if (I.t === 'potion' || I.t === 'drug') a.push(['use', '服用']); else if (I.fu) a.push(['use', '使用']);
  if (barable(it.id)) a.push(['bar', onBar(it.id) ? '從技能欄取下' : '放上技能欄']);   // combat.js
  if (I.t !== 'quest') a.push(['drop', '丟下']);
  return a;
}
// 雙擊、Enter 的預設動作：裝備／卸下、吃、服用、研讀、打開…（生吃、放上技能欄、丟下不算）
const defAct = (it) => itemActs(it).find(([a, n]) => a !== 'drop' && a !== 'bar' && n !== '生吃');
function invPanel() {
  openPanel({ live: 1, tab: 'all', sel: null,
    rows() { return P.inv.map((it, i) => i).filter(i => this.tab === 'all' || invTab(ITEMS[P.inv[i].id]) === this.tab); },
    selIdx() { return P.inv.findIndex(it => invKey(it) === this.sel); },
    render() {
      const D = SHL_DATA, [lo, hi] = weaponDmg(), lt = loadTier();
      const doll = DOLL.map(s => { const id = P.eq[s], it = id && slotIt(s); return `<button class="slot${it ? qCls(it) : ''}" type="button" style="grid-area:${s}" data-act="unslot" data-arg="${s}" title="${D.SLOT_NAMES[s]}${id ? '：' + itemName(it) + (it.af ? '\n' + it.af.map(afText).join('\n') : '') + (uniqOf(it) ? '\n' + SHL_DATA.UNIQUES[uniqOf(it)] : '') : ''}">${id ? `<img src="${itemIconURL(id)}" alt="${itemName(it)}">` : D.SLOT_GLYPH[s]}</button>`; }).join('');   // 裝備格的外框照品級
      const have = new Set(P.inv.map(it => invTab(ITEMS[it.id])));
      const tabs = INV_TABS.map(([k, n]) => `<button class="tab${k === this.tab ? ' on' : ''}${k !== 'all' && !have.has(k) ? ' dim' : ''}" type="button" data-act="tab" data-arg="${k}">${n}</button>`).join('');
      const si = this.selIdx(), list = this.rows().map(i => P.inv[i]);
      const grid = gridHTML(list, { act: 'sel', arg: invKey, sel: (it) => it === P.inv[si], mark: bagMark, rows: 6 });
      const it = P.inv[si], d = it && defAct(it);
      const gb = gbarHTML(it, it ? itemActs(it).map(([a, n]) => optHTML({ act: a, label: n, cls: d && d[0] === a && d[1] === n ? 'def' : '' })).join('') : '', it ? '' : '點一格選取，雙擊直接用');
      return { title: `行囊<small>銀兩 ${P.gold}</small>`, cls: 'wide', body: `<div class="inv">
<div class="inv-me"><div class="doll"><img class="por" src="${selfPortraitURL()}" alt="你的樣子">${doll}</div>
<div class="stats"><div><span>攻擊</span>${lo}–${hi}</div><div><span>防禦</span>${armorVal()}</div></div>
<div class="load"><span>負重</span>${bar(carryNow() / carryCap(), LOAD_C[lt])}<span class="n">${carryNow()}／${carryCap()} 斤</span></div>
<div class="tier" style="color:${LOAD_C[lt]}">${LOAD_NAME[lt]}</div></div>
<div class="inv-bag"><div class="tabs">${tabs}</div>${grid}${gb}</div></div>` };
    },
    act(a) {
      const i = this.selIdx(); if (i < 0) return; const id = P.inv[i].id;
      if (a === 'ident') return selfIdent(i); if (a === 'equip') equip(id, P.inv[i].q, P.inv[i]); else if (a === 'uneq') unequip(EQ_SLOTS.find(s => P.eq[s] === id && ivKey(slotIt(s)) === ivKey(P.inv[i]))); else if (a === 'use') useItem(i); else if (a === 'drop') dropItem(i); else if (a === 'bar') barToggle(id);
      if (this.selIdx() < 0) this.sel = null;
      UI.refresh();
    },
    dbl() { const i = this.selIdx(), d = i >= 0 && defAct(P.inv[i]); if (d) this.act(d[0]); },
    key(c) {
      const r = this.rows(), at = r.indexOf(this.selIdx()), n = gridStep(c, r.length, at);
      if (n !== null) this.sel = n < 0 ? null : invKey(P.inv[r[n]]);
      else if (c === 'Tab') { const t = INV_TABS.findIndex(x => x[0] === this.tab); this.tab = INV_TABS[(t + 1) % INV_TABS.length][0]; this.sel = null; }
      else if (c === 'Enter' || c === 'NumpadEnter') this.dbl();
      else return false;
      renderPanel(); gridScroll();
      return true;
    },
    on: {
      tab(k) { this.tab = k; this.sel = null; }, sel(k) { this.sel = k; },
      unslot(s) { if (P.eq[s]) { unequip(s); UI.refresh(); } },
      ident() { this.act('ident'); }, equip() { this.act('equip'); }, uneq() { this.act('uneq'); }, use() { this.act('use'); }, bar() { this.act('bar'); }, drop() { this.act('drop'); }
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
        + ['huiyao'].concat(S.favorT && S.favorT.duyin ? ['duyin'] : []).map(t => `<div title="${esc(FV_STR.note.replace('{place}', townName(t)).replace('{call}', favorCallWord(t)))}"><span>${townName(t)}</span><b${col(FAVOR_C[favorTier(t)])}>${FV_STR.tier[favorTier(t)]}</b></div>`).join('');   // 渡陰關的好感到過才列（V2-DA）
      const tabs = profTabs().concat(GUILD_TAB, NPC_TABS).map(g => `<button class="tab${g.id === this.tab ? ' on' : ''}" type="button" data-act="tab" data-arg="${g.id}">${g.name}</button>`).join('');
      // 熟練清單：境界名＋等級；到了門檻自己會的本事（skill.js 本事表）列出下一條與已會的；已會的招式可以放上、取下技能列
      const skTxt = (k) => (k.tech ? `招式〈${k.n}〉` : `${k.n}：${k.d}`), skBtn = (k) => { const key = k.kind === 'act' && skBarKey(k); return key ? ` <button class="mini" type="button" data-act="mbar" data-arg="${key}">${onBar(key) ? '從技能列取下' : '放上技能列'}</button>` : ''; };
      const profs = D.PROFS.filter(p => p.grp === this.tab && (P.prof[p.id].lv > 0 || P.prof[p.id].xp > 0 || skOf(p.id).some(k => k.tech))).map(p => {   // 帶招式的熟練 0 也列：看得到練到幾會學到什麼
        const s = P.prof[p.id], ks = skOf(p.id).filter(k => k.way === 'self' && !k.hid), next = ks.find(k => k.lv > s.lv && !hasSk(k.id));
        return `<div class="prof"><b>${p.name}</b><span class="v">${profRank(s.lv)} ${s.lv}</span>${bar(s.lv >= 100 ? 1 : s.xp / profNeed(s.lv))}${next ? `<small class="nx">${next.lv}：${skTxt(next)}</small>` : ''}${ks.filter(k => hasSk(k.id)).map(k => `<small class="got">✓ ${k.lv}：${skTxt(k)}${skBtn(k)}</small>`).join('')}</div>`;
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
