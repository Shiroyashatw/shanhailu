'use strict';
/* 背包、角色兩個面板（快捷鍵 I、C）。規則在 char.js，這裡只畫。 */
const STAGE_C = { yellow: '#f2d45c', orange: '#f0a04b', red: 'var(--danger)' };
const FAVOR_C = { hate: 'var(--danger)', cold: '#f0a04b', known: 'var(--good)', kin: 'var(--good)', grace: 'var(--accent)' };   // 地方好感的檔：仇視紅、冷淡橙、生面白、熟面以上綠、恩人金
const LOAD_C = ['var(--good)', 'var(--paper)', '#f2d45c', 'var(--danger)'];   // 輕快綠、平常白、沉重黃、蹣跚紅
const INV_TABS = [['all', '全部'], ['gear', '兵甲'], ['food', '吃食'], ['med', '藥'], ['mat', '材料'], ['misc', '雜物']];
const invTab = (I) => I.slot ? 'gear' : I.t === 'food' ? 'food' : I.t === 'potion' || I.t === 'drug' ? 'med' : I.t === 'material' ? 'mat' : 'misc';
const DOLL = ['head', 'amulet', 'main', 'off', 'chest', 'gloves', 'ring1', 'ring2', 'belt', 'boots'];   // 裝備格兩欄、左右對稱（V2-PC：拿掉人像）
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

/* ---------- 背包 ---------- */
// 有 useItem／toolUse 但不是吃的、藥、符的東西：沒寫在這裡（或 I.verb、lightLabel）背包就沒有「用」的鈕
const USE_VERB = { hs_seal: '拆開', hs_goods: '拆開', hs_letter: '拆開', nsa_mask: '戴上／摘下', nsa_fxiang: '點一支', nsa_pearl: '捏碎', fl_hunxiang: '點一支', fl_trapmap: '研讀', dsx_charm: '燒了', dsx_oldmap: '攤開', wn_caisheng: '逗牠玩', se_fflamp: '點燈／熄燈', yzu_lamp: '點燈／熄燈', gy2_wax: '上弦蠟', bs3_whistle: '吹哨', bs3_pill: '餵牠' };
function itemActs(it) {
  const I = ITEMS[it.id], a = [];
  if (it.u) a.push(['ident', '鑑定']);   // affix.js
  else if (I.slot && slotFor(it.id)) a.push(eqCount(it.id, it) >= invCount(it) ? ['uneq', '卸下'] : ['equip', '裝備']);
  if (it.id === 'road_pack') a.push(['use', '打開']);
  if (I.t === 'scroll') a.push(['use', '研讀']);   // magic.js
  const lt = typeof lightLabel === 'function' && lightLabel(it.id); if (lt) a.push(['use', lt]);   // 提燈、火把（dun.js）
  if (I.t !== 'food' && SICK_RAW[it.id]) a.push(['use', '生吃']);   // sick.js
  if (I.verb || USE_VERB[it.id]) a.push(['use', I.verb || USE_VERB[it.id]]); else if (I.t === 'food') a.push(['use', '吃']); else if (I.t === 'potion' || I.t === 'drug') a.push(['use', '服用']); else if (I.fu) a.push(['use', '使用']);
  if (barable(it.id)) a.push(['bar', onBar(it.id) ? '從技能列取下' : '放上技能列']);   // combat.js
  if (wjmBait(it)) a.push(['bait', '放下引牠']);
  if (I.t !== 'quest') a.push(['drop', '丟下']);
  return a;
}
// 雙擊、Enter 的預設動作：裝備／卸下、吃、服用、研讀、打開…（生吃、放上技能欄、丟下不算）
const defAct = (it) => itemActs(it).find(([a, n]) => a !== 'drop' && a !== 'bar' && n !== '生吃');
// 拖到裝備格：那一格穿得上這件嗎（戒指兩格都行）
const eqFits = (id, s) => slotFor(id) === s || (ITEMS[id].slot === 'ring' && /^ring/.test(s));
function invPanel() {
  openPanel({ live: 1, tab: 'all', sel: null, msg: '',
    rows() { return P.inv.map((it, i) => i).filter(i => this.tab === 'all' || invTab(ITEMS[P.inv[i].id]) === this.tab).sort((a, b) => invCmp(P.inv[a], P.inv[b])); },   // 照種類、名字排（panels.js invCmp）
    selIdx() { return P.inv.findIndex(it => invKey(it) === this.sel); },
    render() {
      const D = SHL_DATA, [lo, hi] = weaponDmg(), lt = loadTier(), tip = (t) => ` data-g="${GTIP.push([null, t]) - 1}"`;
      const eqg = DOLL.map(s => { const id = P.eq[s], it = id && slotIt(s), nm = D.SLOT_NAMES[s];
        return `<div class="eqc"><button class="slot${it ? qCls(it) : ''}" type="button" data-act="unslot" data-arg="${s}" data-drop="eq:${s}"${id ? ` data-drag="eq:${s}" data-g="${GTIP.push([it, '點一下或拖回背包＝卸下']) - 1}"` : tip(`<b>${nm}</b>\n空著。把${nm}拖到這裡穿上`)} aria-label="${nm}">${id ? `<img src="${itemIconURL(id)}" alt="">${typeof yqMark === 'function' ? yqMark(it) : ''}` : `<img class="ghost" src="${slotGhostURL(s)}" alt="">`}</button><small>${nm}</small></div>`; }).join('');   // 裝備格的外框照品級
      const have = new Set(P.inv.map(it => invTab(ITEMS[it.id])));
      const tabs = INV_TABS.map(([k, n]) => `<button class="tab${k === this.tab ? ' on' : ''}${k !== 'all' && !have.has(k) ? ' dim' : ''}" type="button" data-act="tab" data-arg="${k}">${n}</button>`).join('');
      const si = this.selIdx(), list = this.rows().map(i => P.inv[i]);
      const grid = gridHTML(list, { act: 'sel', arg: invKey, sel: (it) => it === P.inv[si], mark: bagMark, rows: 6, drag: (it) => 'inv:' + P.inv.indexOf(it), zone: 'bag' });
      const it = P.inv[si], d = it && defAct(it);
      const gb = gbarHTML(it, it ? itemActs(it).map(([a, n]) => optHTML({ act: a, label: n, cls: d && d[0] === a && d[1] === n ? 'def' : '' })).join('') : '',
        this.msg ? `<span class="bad">${esc(this.msg)}</span>` : it ? '' : '點一格選取，雙擊直接用；拖到下方技能列或裝備格。');
      const ic = (k) => `<img src="${icoURL(k)}" alt="">`;
      const stats = `<div class="ist"><span${tip(`<b>攻擊</b>\n手上兵器一下打 ${lo}–${hi}`)}>${ic('a_attack')}<b>${lo}–${hi}</b></span><span${tip(`<b>防禦</b>\n護甲 ${armorVal()}：挨打少掉的傷害`)}>${ic('a_defend')}<b>${armorVal()}</b></span></div>`
        + `<div class="iload"${tip(`<b>負重・${LOAD_NAME[lt]}</b>\n${carryNow()}／${carryCap()} 斤。越重走得越慢、越累`)}>${ic('ui_load')}${bar(carryNow() / carryCap(), LOAD_C[lt])}<b style="color:${LOAD_C[lt]}">${Math.round(carryNow())}<small>／${carryCap()}</small></b></div>`;
      return { title: `背包<small class="igold"><img src="${icoURL('ui_coin')}" alt="銀兩">${P.gold}</small>`, cls: 'bagp', body: `<div class="inv">
<div class="inv-me"><div class="eqg">${eqg}</div>${stats}</div>
<div class="inv-bag"><div class="tabs">${tabs}</div>${grid}</div></div>${gb}${keyLine('換分頁', '用（框起來那顆）')}` };
    },
    // 拖曳（drag.js）：背包→技能列（吃的、藥、符）、背包→裝備格＝穿上、裝備格→背包＝卸下；技能列自己的拖曳交給 barDrop
    drop(src, dst, go) {
      const [a, x] = src.split(':'), [b, y] = (dst || '').split(':');
      if (a === 'inv') {
        const it = P.inv[+x]; if (!it) return null;
        if (b === 'bar') { if (!barable(it.id)) return `${itemName(it)}放不上技能列：只放吃的、藥、符。`; if (go) { barPut(it.id, +y); this.msg = ''; } return ''; }
        if (b !== 'eq') return null;
        if (!eqFits(it.id, y)) return `${itemName(it)}不是穿在${SHL_DATA.SLOT_NAMES[y]}的。`;
        if (it.u) return `${itemName(it)}還沒鑑定，不能穿。`;
        if (P.eq[y] === it.id && ivKey(slotIt(y)) === ivKey(it)) return null;   // 已經穿在這一格
        if (eqCount(it.id, it) >= invCount(it)) return `${itemName(it)}已經穿著了。`;
        if (!go) return '';
        if (!equip(it.id, it.q, it, y)) return lastLog();
        this.msg = ''; return '';
      }
      if (a === 'eq') { if (b !== 'bag' || !P.eq[x]) return null; if (go) { unequip(x); this.msg = ''; } return ''; }
      return undefined;
    },
    act(a) {
      const i = this.selIdx(); if (i < 0) return; const id = P.inv[i].id;
      if (a === 'ident') return selfIdent(i); if (a === 'equip') equip(id, P.inv[i].q, P.inv[i]); else if (a === 'uneq') unequip(EQ_SLOTS.find(s => P.eq[s] === id && ivKey(slotIt(s)) === ivKey(P.inv[i]))); else if (a === 'use') useItem(i); else if (a === 'drop') dropItem(i); else if (a === 'bar') barToggle(id); else if (a === 'bait') { closePanel(); return void zqBait(i); }
      if (this.selIdx() < 0) this.sel = null;
      UI.refresh();
    },
    dbl() { const i = this.selIdx(), d = i >= 0 && defAct(P.inv[i]); if (d) this.act(d[0]); },
    key(c) {
      const r = this.rows(), at = r.indexOf(this.selIdx()), n = gridStep(c, r.length, at);
      if (n !== null) this.sel = n < 0 ? null : invKey(P.inv[r[n]]);
      else if (c === 'Tab') { const t = INV_TABS.findIndex(x => x[0] === this.tab); this.tab = INV_TABS[(t + 1) % INV_TABS.length][0]; this.sel = null; }
      else if (c === 'Enter' || c === 'NumpadEnter') this.dbl();
      else if (c === 'KeyI' || c === 'KeyB') { closePanel(); return true; }   // 開背包的鍵再按一次＝關上
      else return false;
      renderPanel(); gridScroll();
      return true;
    },
    on: {
      tab(k) { this.tab = k; this.sel = null; this.msg = ''; }, sel(k) { this.sel = k; this.msg = ''; },
      unslot(s) { if (P.eq[s]) { unequip(s); UI.refresh(); } },
      ident() { this.act('ident'); }, equip() { this.act('equip'); }, uneq() { this.act('uneq'); }, use() { this.act('use'); }, bar() { this.act('bar'); }, bait() { this.act('bait'); }, drop() { this.act('drop'); }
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
      // 分頁分兩組：前面是本事（熟練），後面是身分與往來；中間一道隔線
      const tabs = WB_TABS().concat(GUILD_TAB, NPC_TABS).map(g => `${g === GUILD_TAB ? '<i class="ch-tsep"></i>' : ''}<button class="tab${g.id === this.tab ? ' on' : ''}" type="button" data-act="tab" data-arg="${g.id}">${g.name}</button>`).join('');
      // 熟練分頁：一項一張小卡（panel_skill.js），點了進那一項的樹；其餘分頁照舊
      const profs = (wbIsTab(this.tab) ? wbOverHTML(this) : this.tab === 'guild' ? guildTabHTML() : this.tab === 'chron' ? chronTabHTML() : this.tab === 'rumor' ? rumorListHTML() : '') || '<div class="empty">這一類的本事還沒練過。</div>';
      return { title: `${esc(P.name)}<small>${D.ORIGINS[0].name}</small>`, cls: 'wide wbw', body: `<div class="cp">
<div><div class="sec">素質</div><div class="attrs chattrs">${attrs}</div><div class="sec">狀態</div><div class="chbars">${chBarsHTML()}</div>${sickCharHTML()}${xiCharHTML()}<div class="sec">名聲</div><div class="stats chrep">${chRepHTML()}</div></div>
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
