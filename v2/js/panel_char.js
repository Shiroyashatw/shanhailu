'use strict';
/* 行囊、角色兩個面板（快捷鍵 I、C）。規則在 char.js，這裡只畫。 */
const STAGE_C = { yellow: '#f2d45c', orange: '#f0a04b', red: 'var(--danger)' };
const FAVOR_C = { hate: 'var(--danger)', cold: '#f0a04b', known: 'var(--good)', kin: 'var(--good)', grace: 'var(--accent)' };   // 地方好感的檔：仇視紅、冷淡橙、生面白、熟面以上綠、恩人金
const LOAD_C = ['var(--good)', 'var(--paper)', '#f2d45c', 'var(--danger)'];   // 輕快綠、平常白、沉重黃、蹣跚紅
const INV_TABS = [['all', '全部'], ['gear', '兵甲'], ['food', '吃食'], ['med', '藥'], ['mat', '材料'], ['misc', '雜物']];
const invTab = (I) => I.slot ? 'gear' : I.t === 'food' ? 'food' : I.t === 'potion' || I.t === 'drug' ? 'med' : I.t === 'material' ? 'mat' : 'misc';
const DOLL = ['head', 'amulet', 'ring1', 'main', 'chest', 'off', 'gloves', 'belt', 'ring2', 'boots'];
// 空裝備格的淡色剪影（V2-YE）：拿那一格代表的物品圖，深色的描邊留成暗藍、其餘塗成兩階淡灰藍，看得出輪廓又不像真的有東西
const GHOST_IT = { head: 'helm', amulet: 'amulet', ring1: 'ring', ring2: 'ring', main: 'saber', chest: 'leather', off: 'ironshield', gloves: 'gloves', belt: 'belt', boots: 'boots' };
const GHOSTURL = new Map();
function slotGhostURL(s) {
  if (!GHOSTURL.has(s)) {
    const src = itemIcon16(GHOST_IT[s]), n = src.width, [c, g] = mkc(n, n); g.drawImage(src, 0, 0);
    const im = g.getImageData(0, 0, n, n), d = im.data;
    for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 128) { d[i + 3] = 0; continue; } const l = d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11, t = l < 60 ? [36, 52, 60] : l < 150 ? [74, 96, 106] : [100, 124, 134]; d[i] = t[0]; d[i + 1] = t[1]; d[i + 2] = t[2]; d[i + 3] = 255; }
    g.putImageData(im, 0, 0); const [c2, g2] = mkc(48, 48); g2.imageSmoothingEnabled = false; g2.drawImage(c, 0, 0, 48, 48); GHOSTURL.set(s, c2.toDataURL());
  }
  return GHOSTURL.get(s);
}
const invKey = (it) => it.id + '|' + (it.st || 0) + (it.q ? '|' + gradeOf(it) : '') + (it.lk ? '|k' + it.lk : '') + (it.af ? '|' + JSON.stringify(it.af) : '') + (it.u ? '|u' + P.inv.indexOf(it) : '');   // 選中的那一疊（記號、品級、落款、詞綴不同各是一疊；未鑑定的一件一格）
// 裝備格記品級、落款、詞綴（char.js ivKey）；完全一樣的幾件「已裝備」標在排前面的
const eqOn = (i) => { const it = P.inv[i], k = ivKey(it); if (it.u) return false; let before = 0; for (let j = 0; j < i; j++) if (P.inv[j].id === it.id && !P.inv[j].u && ivKey(P.inv[j]) === k) before += P.inv[j].n; return before < eqCount(it.id, it); };
let PORTRAIT = null;
function selfPortraitURL() { const lk = plook(); if (!PORTRAIT || PORTRAIT[0] !== lk) { const [c, g] = mkc(96, 96); plDraw(g, lk, 0, 16, 4, 4); PORTRAIT = [lk, c.toDataURL()]; } return PORTRAIT[1]; }   // 全身 4 倍、看得到裝備（plook.js）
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
  if (barable(it.id)) a.push(['bar', onBar(it.id) ? '從技能列取下' : '放上技能列']);   // combat.js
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
      const doll = DOLL.map(s => { const id = P.eq[s], it = id && slotIt(s); return `<button class="slot${it ? qCls(it) : ''}" type="button" style="grid-area:${s}" data-act="unslot" data-arg="${s}" title="${D.SLOT_NAMES[s]}${id ? '：' + itemName(it) + (it.af ? '\n' + it.af.map(afText).join('\n') : '') + (uniqOf(it) ? '\n' + SHL_DATA.UNIQUES[uniqOf(it)] : '') : ''}">${id ? `<img src="${itemIconURL(id)}" alt="${itemName(it)}">` : `<img class="ghost" src="${slotGhostURL(s)}" alt="${D.SLOT_NAMES[s]}">`}</button>`; }).join('');   // 裝備格的外框照品級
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
// 第 31 批 PD：首頁以圖示、長條為主，說明進提示框（panel 裡用 gtip：data-g；狀態卡的內容照 stip.js TIPS 現算）
const chTip = (html) => ` data-g="${GTIP.push([null, html]) - 1}"`;
const chStTip = (k) => chTip(`<div class="st2">${statTip(k)}</div>`);
const ST_COLOR = (c) => STAGE_C[c] || 'var(--good)';
// 狀態一條：圖示、長條（照檔位變色）、右邊兩三個字的檔名
const chBar = (k, f, col, name) => `<div class="chb" data-st="${k}"${chStTip(k)}><img src="${statIcon(k)}" alt=""><i class="pb"><b style="width:${clamp(f * 100, 0, 100)}%;background:${col}"></b></i><em style="color:${col}">${name}</em></div>`;
function chBarsHTML() {
  const fd = stageOf('food', P.sat), ft = stageOf('fat', P.fat), cd = coldStage(), lt = loadTier(), hpLow = P.hp < maxHp() * 0.3;
  return chBar('hp', P.hp / maxHp(), hpLow ? 'var(--danger)' : '#d8574a', Math.max(0, Math.ceil(P.hp)))
    + chBar('sat', P.sat / 100, ST_COLOR(fd.color), fd.name) + chBar('fat', P.fat / 100, ST_COLOR(ft.color), ft.name)
    + chBar('cold', (P.cold || 0) / 100, cd.color ? ST_COLOR(cd.color) : '#7fb8e0', cd.name) + chBar('load', carryNow() / carryCap(), LOAD_C[lt] === 'var(--paper)' ? '#c8d4d8' : LOAD_C[lt], LOAD_NAME[lt])
    + (qiOn() ? chBar('qi', P.qi / maxQi(), '#8a9ef0', Math.floor(P.qi)) : '');
}
// 名聲：善惡、通緝、各鎮好感，一個一顆圖示籤（渡陰關的好感到過才列，V2-DA）
function chRepHTML() {
  const k = P.karma || 0, kc = k >= 30 ? 'var(--good)' : k <= -30 ? 'var(--danger)' : '#c8d4d8';
  const chip = (ic, lbl, name, col, f, tip) => `<span class="rchip"${tip}><img src="${statIcon(ic)}" alt=""><span>${lbl}</span><b style="color:${col}">${name}</b><i class="pb"><b style="width:${clamp(f * 100, 0, 100)}%;background:${col}"></b></i></span>`;
  return chip('karma', '善惡', karmaName(k), kc, (k + 150) / 300, chTip(`<b>善惡・${karmaName(k)}</b>\n善惡值 ${Math.round(k)}。做好事往上、做壞事往下；沒人看見只記一半。`))
    + (P.wanted ? `<span class="rchip"${chStTip('wanted')}><img src="${statIcon('wanted')}" alt=""><b style="color:var(--crime)">${tierName()}</b></span>` : '')
    + ['huiyao'].concat(S.favorT && S.favorT.duyin ? ['duyin'] : []).map(t => chip('favor', townName(t), FV_STR.tier[favorTier(t)], FAVOR_C[favorTier(t)] || '#c8d4d8', (fvState(t).v + 100) / 200,
      chTip(esc(FV_STR.note.replace('{place}', townName(t)).replace('{call}', favorCallWord(t)))))).join('');
}
function charPanel() {
  openPanel({ live: 1, tab: SHL_DATA.PROF_GROUPS[0].id, attr: null, sp: null, wbSel: null,
    render() {
      if (this.sp) return wbPageView(this);   // 單項熟練的樹（panel_skill.js）
      const D = SHL_DATA;
      const attrs = D.ATTRS.map(a => `<button class="attr" type="button" data-attr="${a.id}"${chTip(`<b>${a.name} ${attrVal(a.id)}</b>\n${a.desc}\n練到下一點：${Math.floor(P.attrXp[a.id])}／${attrNeed(a.id)}`)}><img src="${statIcon(a.id)}" alt="${a.name}"><b class="g">${a.g}</b><span class="v">${attrVal(a.id)}</span>${bar(P.attrXp[a.id] / attrNeed(a.id))}</button>`).join('');
      const tabs = WB_TABS().concat(GUILD_TAB, NPC_TABS).map(g => `<button class="tab${g.id === this.tab ? ' on' : ''}" type="button" data-act="tab" data-arg="${g.id}">${g.name}</button>`).join('');
      // 熟練分頁：一項一張小卡（panel_skill.js），點了進那一項的樹；其餘分頁照舊
      const profs = (wbIsTab(this.tab) ? wbOverHTML(this) : this.tab === 'guild' ? guildTabHTML() : this.tab === 'chron' ? chronTabHTML() : this.tab === 'rumor' ? rumorListHTML() : '') || '<div class="empty">這一類的本事還沒練過。</div>';
      return { title: `${esc(P.name)}<small>${D.ORIGINS[0].name}</small>`, cls: 'wide wbw', body: `<div class="cp">
<div><div class="sec">素質</div><div class="attrs chattrs">${attrs}</div><div class="sec">狀態</div><div class="chbars">${chBarsHTML()}</div>${sickCharHTML()}<div class="sec">名聲</div><div class="stats chrep">${chRepHTML()}</div></div>
<div><div class="tabs">${tabs}</div><div class="list profs">${profs}</div></div></div>
<p class="note">滑鼠移到圖示上看說明。本事是做出來的：做什麼，什麼就會長。</p>` };
    },
    key(c) {   // 熟練頁、熟練小卡吃方向鍵；Tab 換分頁（別的分頁左右鍵也換）
      if (this.sp) return wbPageKey(this, c);
      if (wbIsTab(this.tab) && wbOverKey(this, c)) return true;
      const G = WB_TABS().concat(GUILD_TAB, NPC_TABS), t = G.findIndex(g => g.id === this.tab), n = c === 'Tab' || c === 'ArrowRight' || c === 'KeyD' ? 1 : c === 'ArrowLeft' || c === 'KeyA' ? -1 : 0;
      if (!n) return false; this.tab = G[(t + n + G.length) % G.length].id; this.wbSel = null; renderPanel(); return true;
    },
    on: Object.assign({ tab(k) { this.tab = k; this.wbSel = null; }, sit() { closePanel(); sitQi(); } }, WB_ON) });
}
