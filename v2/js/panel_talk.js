'use strict';
/* 互動、交易、送禮三個面板（規則在 trade.js） */

// 這三個面板自己的樣式（照工項約定 index.html 只加 script，樣式跟著本檔走）
document.head.insertAdjacentHTML('beforeend', `<style>
.who img { width: 64px; height: 64px; }
.g2:has(.g2who) { align-items: end; }   /* 交易：商家那一欄抬頭有半身像，兩邊格子底對齊 */
.g2 h3 .g2who { display: flex; align-items: center; gap: 10px; }
.g2who img { width: 64px; height: 64px; image-rendering: pixelated; background: #0f1a20; box-shadow: 0 0 0 1px var(--line); }
.panel h2 .who { font: 14px/1.5 var(--f-ui); }
.who .rl .hearts { margin-left: 10px; }
.opt em.shut { color: var(--danger); }
.gc.hit { animation: hit .5s ease-out; }
@keyframes hit { from { background: #6a5520; } }
b.bump { display: inline-block; animation: bump .4s; }
@keyframes bump { 30% { transform: translateY(-3px); color: #fff4c8; } }
@media (prefers-reduced-motion: reduce) { .gc.hit, b.bump { animation: none; } }
</style>`);

/* ---------- 頭像與名牌 ---------- */
// 半身像（art_bust.js，64×64）；神情照當下（moodOf），清單類的傳 'calm'。固定角色也用半身像（舊版 24×24 頭像不再用在這裡）
const portraitURL = (e, mood) => bustURL(eLook(e), mood || moodOf(e));
function whoHTML(e) {
  const tp = e.k === 'npc' && typeof temperOf === 'function' ? temperOf(e) : '';
  const st = e.down ? '倒在地上' : e.st === 's' ? '睡著了' : e.follow ? '同伴' : '', hearts = clamp(Math.floor(e.aff / 20), 0, 5);
  const rl = [eRole(e), tp && (SHL_DATA.FOLK.TEMPER[tp] || tp), st].filter(Boolean).join('・');
  const aff = e.k === 'mon' ? '' : e.aff <= -20 ? '<span class="hearts"><span class="note bad">對你很反感</span></span>' : `<span class="hearts">${'♥'.repeat(hearts)}<i>${'♥'.repeat(5 - hearts)}</i></span>`;
  return `<div class="who"><img src="${portraitURL(e)}" alt=""><div><div class="nm">${esc(eName(e))}</div><div class="rl">${esc(rl)}${aff}</div></div></div>`;
}
/* ---------- 輪盤泡泡的抬頭（act.js headRender）：名字・職位、五顆心；滑過出小卡：所屬、好感與等級、在做什麼・性情 ---------- */
const BUY_W = { herb: '藥材', potion: '成藥', ore: '礦料', eq: '兵甲', beast: '皮毛', tag: '軍牌', relic: '骨物', crop: '作物' };
const SHOP_W = { market: '雜貨', apoth: '藥', smith: '兵器', leather: '皮貨', inn: '酒菜' };
// 買賣鈕的小字：賣什麼・收什麼
function shopNote(sh) {
  const S0 = SHOPS[sh], B = SHL_DATA.BUILDINGS[sh], w = B && SHOP_W[B.type];
  if (S0.fence) return '收贓物・不問來路';
  const b = Array.isArray(S0.buys) ? S0.buys.map(k => BUY_W[k]).filter(Boolean) : [], only = (S0.only || []).slice(0, 2).map(id => ITEMS[id] && ITEMS[id].n).filter(Boolean);
  const r = S0.buys === 'all' ? '什麼都收' : b.length ? '收' + b.join('、') : only.length ? '收' + only.join('、') : '只賣不收';
  return w ? w + '・' + r : r;
}
function affilOf(e) {
  const d = DEF[e.def], B = d.shop && SHL_DATA.BUILDINGS[d.shop], s = typeof tySeat === 'function' && tySeat(e.def), f = (B && B.faction) || (s && s.faction);
  const a = f && SHL_DATA.FACTIONS[f] ? SHL_DATA.FACTIONS[f].name : GUILD_OF[e.def] ? GUILD[GUILD_OF[e.def]].n : B ? B.name : SHOPS[d.shop] ? SHOPS[d.shop].n : '';
  return a && !String(d.role || '').includes(a) ? a : '';
}
// 好感：五顆心（每 20 一顆）＋等級名與數字；這張卡開著以來變了多少（+1／−1）
let AFF0 = null;
function favorRow(e) {
  if (e.k === 'mon') return '';
  const a = Math.round(e.aff || 0), now = performance.now(), n = clamp(Math.floor(a / 20), 0, 5);
  if (!AFF0 || AFF0.e !== e || now - AFF0.t > 60000) AFF0 = { e, v: a }; AFF0.t = now;
  const named = typeof tyNamed === 'function' && tyNamed(e), lo = TY_TIER.find(([, v]) => a >= v);
  const word = named ? tyMood(e.def) : e.k === 'ani' ? (a >= 20 ? '跟你親近' : '還不熟') : a <= -20 ? '反感' : a < 0 ? '冷淡' : TY_STR.tier[lo ? lo[0] : 'none'], d = a - AFF0.v;
  return `<div class="fv"${named ? ` data-tip="tief:${e.def}"` : ''}><span class="hearts">${'♥'.repeat(n)}<i>${'♥'.repeat(5 - n)}</i></span>${a < 0 ? `<span class="bad">${a}</span>` : `<span>${a}</span>`}${d ? `<b class="${d > 0 ? 'up' : 'dn'}">${d > 0 ? '+' : '−'}${Math.abs(d)}</b>` : ''}</div>`
    + `<div class="fv2">${esc(word.split('・')[0])}${word.includes('・') ? '<br>' + esc(word.split('・').slice(1).join('・')) : ''}${e.k === 'npc' && a >= 0 && affNext(a) ? '<br><small>' + affNext(a) + '</small>' : ''}</div>`;
}
function talkCardWho(e) {
  const tp = e.k === 'npc' && typeof temperOf === 'function' ? temperOf(e) : '', af = e.k === 'npc' ? affilOf(e) : '';
  let doing = ''; try { doing = doingOf(e); } catch (x) { /* 臨時加的人（行會差事、事件）沒有作息表：不寫在做什麼 */ }
  const st = [doing, tp && (SHL_DATA.FOLK.TEMPER[tp] || tp)].filter(Boolean).join('・'), fv = favorRow(e), rl = e.k === 'ani' ? '' : eRole(e);
  const n = clamp(Math.floor((e.aff || 0) / 20), 0, 5), d = /<b class="(up|dn)">([^<]+)<\/b>/.exec(fv);   // 這次見面以來的變化（+1）也掛在抬頭上
  const hearts = e.k === 'mon' ? '' : `<span class="hearts" aria-label="好感 ${Math.round(e.aff || 0)}">${'♥'.repeat(n)}<i>${'♥'.repeat(5 - n)}</i></span>${(e.aff || 0) <= -20 ? '<em class="bad">反感</em>' : ''}${d ? `<span class="fd ${d[1]}">${d[2]}</span>` : ''}`;
  return `<div class="rgh" tabindex="0"><b>${esc(eName(e))}</b>${rl && rl !== eName(e) ? `<span>・${esc(rl)}</span>` : ''}${hearts}</div>`
    + `<div class="rgc">${af ? `<div class="af">${esc(af)}</div>` : ''}${fv}${st ? `<div class="st">${esc(st)}</div>` : ''}</div>`;
}
// 開口第一句：固定角色抽舊版 greet、路人照 talkLine，再照灰窯鎮的好感換招呼或加稱呼（favor.js）；被通緝或名聲太差時照 talkLine
function greetLine(e) {
  const L = e.k === 'npc' && !DEF[e.def].pid && SHL_LORE.NPC[e.def];   // 換了人就不說前任的話
  if (P.wanted || P.karma <= -30) return talkLine(e);
  const g = favorGreet(L, L && L.greet ? pick(L.greet) : talkLine(e));
  return g.replace(/\{np:(\w+)\}/g, (_, k) => (SHL_DATA.NPCS[k] || { name: '' }).name);
}

/* ---------- 互動：撞到人，他頭上冒出一排按鈕（act.js headOpen）；壞事收在「下手」裡，按了展開成第二排 ---------- */
// sub：0 一般、1 下手、2 威嚇不成；atk：「動手」按過一次等確認
function talkOpts(e, sub, atk) {
  const d = DEF[e.def], o = [], add = (act, label, extra, cls) => o.push({ act, label, extra, cls }), adj = mdist(e, P) === 1, asleep = e.st === 's';
  if (sub === 2) {   // 威嚇不成：舊版只剩動手或算了
    add('attack', atk ? '確定要動手？再按一次' : HS.fight, HS.fightNote, 'danger');
    add('back', HS.leave);
  } else if (sub) {   // 下手…（舊版 hand.js menu；扒竊照 black.js steal）
    const npc = e.k === 'npc', mh = countItem('r_mh');
    if (npc) add('steal', '扒竊', e.stoleDay === stealDay() ? HS.done : `得手 ${stealChance(e)}%${asleep ? '・睡著了' : ''}`, 'crime');
    else if (d.hen && e.inv.length) add('steal', '摸走雞蛋', '', 'crime');
    if (npc && !asleep && !d.road) add('threat', HS.threat, `${HS.threatNote}・成功率 ${Math.round(threatP() * 100)}%`, 'crime');
    add('attack', atk ? '確定要動手？再按一次' : HS.fight, HS.fightNote, 'danger');
    if (npc) o.push({ act: 'drug', label: HS.drug, extra: mh ? `${HS.drugNote}・成功率 ${Math.round(drugP(e) * 100)}%` : HS.drugNone, cls: 'crime', dis: !mh });
    add('back', HS.leave);
  } else {
    if (e.k === 'ani') { if (adj) { add('pet', '撫摸'); add('gift', '餵食'); } if (e.follow) add('dismiss', '叫牠回去'); }
    else if (asleep) add('wake', '叫醒');
    else {
      add('talk', '交談');
      if (d.shop) { const sh = d.shop, no = canTrade(e); o.push({ act: 'trade', label: SHOPS[sh].fence ? '買賣（收贓物）' : '買賣', extra: no ? `<span class="shut">${isOpen(sh) ? no : closedTag(sh)}</span>` : shopNote(sh), dis: !!no }); }   // 做不了：灰掉寫原因
      if (d.shop === 'hy_apoth') add('diag', '看診', sickDiagNote());   // sick.js
      if (d.shop === 'heitan_0') add('wash', '洗貨', `洗掉記號・貨值三成・${WASH.days} 天後取`, 'crime');   // black.js
      if (d.road === 'trader') add('toll', '要買路錢', escortOf(e) && guardUp(escortOf(e)) ? '護衛在旁・會動手' : `劫道・成功率 ${Math.round(threatP() * 100)}%`, 'crime');
      if (d.inn) { add('rumor', '打聽傳聞', '請一輪酒'); add('room', '住一晚', lodgeCost(INN.rest) + ' 兩' + vaWake()); add('soup', '喝碗熱湯', `${INN.soup} 兩・飽食 +${SHL_DATA.TIME.SOUP.food}`); }
      if (d.priest) { add('fu', '請符', '符・畫符的料'); add('heal', '治療傷勢', '40 兩'); add('donate', '奉獻', '100 兩・善行'); }
      if (GUILD_OF[e.def]) add('guild', '行會', GUILD[GUILD_OF[e.def]].n + (guildRank(GUILD_OF[e.def]) >= 0 ? '・' + guildRankName(GUILD_OF[e.def], guildRank(GUILD_OF[e.def])) : ''));   // guild.js
      if (d.merc && !e.follow) add('hire', '僱用三天', '200 兩');
      if (d.merc && e.follow) add('dismiss', '解除合約');
      if (d.beggar) add('alms', '施捨', '10 兩');
      if (d.bard) add('song', '點一首歌', '5 兩');
      if (YAMEN.includes(e.def)) add('law', LAWS.panel.lawBtn);
      if (d.lodge) add('lodge', '借宿一晚', lodgeCost(d.lodge) + ' 兩・通鋪');   // 水寨竹樓（map_fuzhao.js）
      if (d.tea) { add('tea', '喝碗粗茶', `${YZ.tea} 兩・疲累 −10、飽食 +10`); add('nap', '長凳上小睡', `${YZ.nap} 兩・2 小時・疲累 −20`); }   // 驛站茶攤（map_guandao.js）
      if (d.tower) add('tide', '問獸潮', '還有幾天');   // 渡陰關關樓
      if (d.coach) { if (COACH_ORDER.includes(d.coach)) add('coach', '乘車', coachNote()); add('horse', '馬', mountNote()); }   // 驛丞：乘黃車、買馬牽馬（mount.js）
      if (adj) add('gift', '送禮');
    }
    if (adj && !e.follow && !isKid(e)) add('crime', '下手…', witnesses({}).some((x) => x !== e) ? '有人看著' : '四下無人', 'crime');
  }
  return o;
}
function interactPanel(e, line) {
  if (e.down) return downPanel(e);   // 被打倒、迷倒的：直接回到「打倒之後」
  const d = DEF[e.def]; closePanel();
  headOpen({ kind: 'ent', e, atk: 0, sub: 0,
    line: line || (e.st === 's' ? '呼……呼……（睡得很熟）' : e.k === 'ani' ? pick(d.lines) : greetLine(e)),
    rows() { return this.sub ? [talkOpts(e, 0), talkOpts(e, this.sub, this.atk)] : [talkOpts(e, 0)]; },
    on: {
      talk() { this.line = rumorChat() || talkLine(e); affReward(e); },   // 閒聊偶爾聽到傳聞（npcs.js）
      rumor() { rumorPanel(e); },
      trade() { const m = canTrade(e); if (m) this.line = m; else tradePanel(e); },
      room() { if (rentRoom(e)) headClose(); else this.line = lastLog(); }, lodge() { if (fzLodge(e)) headClose(); else this.line = lastLog(); },
      soup() { innSoup(e); this.line = lastLog(); }, diag() { sickDiag(e); this.line = lastLog(); },
      heal() { priestHeal(e); this.line = lastLog(); }, donate() { donate(e); this.line = lastLog(); },
      hire() { hireMerc(e); this.line = lastLog(); }, alms() { alms(e); this.line = lastLog(); }, song() { song(e); this.line = lastLog(); },
      gift() { giftPanel(e); }, wash() { washPanel(e); }, toll() { this.line = roadToll(e); }, fu() { fuShopPanel(e); }, guild() { guildPanel(e); }, law() { lawPanel(e); }, steal() { stealPanel(e); },
      wake() { wakeUp(e); this.line = lastLog(); },
      tea() { teaDrink(e); this.line = lastLog(); }, nap() { if (teaNap(e)) headClose(); else this.line = lastLog(); }, tide() { this.line = tideAsk(); }, coach() { coachMenu(e); }, horse() { mountMenu(e); },
      pet() { e.aff = Math.min(100, e.aff + 1); UI.emote(e, '♥'); this.line = d.hen ? '母雞蓬起羽毛，咯了一聲。' : pick(d.lines); },
      dismiss() { e.follow = 0; e.mercUntil = 0; this.line = d.merc ? '「行。錢我可不退。」' : `${d.n}歪著頭看了你一眼，慢慢走開了。`; refreshHUD(); },
      crime() { this.sub = this.sub ? 0 : 1; this.atk = 0; }, back() { this.sub = 0; },
      threat() { const r = threaten(e); this.line = r.t; this.sub = r.ok ? 0 : 2; this.atk = 0; },
      drug() { drugIt(e); },   // 跑條（hand.js）；迷倒了換成「打倒之後」的按鈕
      attack() { if (!this.atk) { this.atk = 1; return; } headClose(); playerAttack(e); endTurn(); }
    } });
}
UI.interact = (e) => interactPanel(e);

/* ---------- 交易：左邊你的背包、右邊店的貨，每格右下角是價錢（grid.js） ---------- */
const pct = (x) => { const v = Math.round(x * 100); return v < 0 ? '−' + -v + '%' : v > 0 ? '+' + v + '%' : '±0%'; };
const tagTxt = (h) => h.replace(/<[^>]+>/g, '');   // seasonTag 的小字去掉標籤，放進說明卡
function tradePanel(e) {
  const d = DEF[e.def], sh = d.shop;
  openPanel({ live: 1, e, sel: null, msg: '', hit: null, bump: 0,
    cur() { const s = this.sel; return s && (s[0] === 'b' ? S.shops[sh][s[1]] : P.inv[s[1]]); },
    render() {
      const shelf0 = !SHOPS[sh].dark, st = S.shops[sh], now = performance.now(), hit = this.hit && now - this.hit.t < 500 ? this.hit : null, bump = now - this.bump < 500 ? ' class="bump"' : '';
      const it = this.cur(), hc = (side, idx) => (x, k) => (hit && hit.side === side && hit.i === idx(x, k) ? ' hit' : '');
      const L = gridHTML(st, { act: 'pick', arg: (x, k) => 'b' + k, br: (x) => buyPrice(e, x.id, x.q), no: (x) => buyPrice(e, x.id, x.q) > P.gold, sel: (x) => x === it, cls: hc('b', (x, k) => k), price: (x) => `買價 ${buyPrice(e, x.id, x.q)} 兩`, tip: (x) => tagTxt(seasonTag(x.id)), rows: 6, drag: (x, k) => 'buy:' + k, zone: 'shop' });
      const R = gridHTML(bagList(), { act: 'pick', arg: (x) => 's' + P.inv.indexOf(x), br: (x) => sellPrice(e, x) || '—', dim: (x) => !sellPrice(e, x), sel: (x) => x === it, cls: hc('s', (x) => P.inv.indexOf(x)), mark: bagMark, rows: 6, drag: (x) => 'sell:' + P.inv.indexOf(x), zone: 'mine',
        price: (x) => (sellPrice(e, x) ? `賣價 ${sellPrice(e, x)} 兩` : ''), tip: (x) => (sellPrice(e, x) ? tagTxt(seasonTag(x.id)) : `<span class="bad">${rejectWord(sh, x)}</span>`) });
      // 上方一行：掌櫃、營業時段、議價與好感的折扣；選中那一條：名稱、效果、買賣鈕；下方：銀兩與負重
      const b = priceBonus(), fm = favorPrice(e), h = SHL_DATA.BUILDINGS[sh] && TM.hoursOf(SHL_DATA.BUILDINGS[sh]);
      const top = `<p class="note tline">${h ? fmtClock(h[0]) + '–' + fmtClock(h[1]) + '・' : SHL_DATA.BUILDINGS[sh] ? '全天・' : ''}議價 ${profLv('yi')}・口才 ${attrVal('kou')}：買價 ${pct(1 / b - 1)}、賣價 ${pct(b - 1)}${fm !== 1 ? `；${townName(fvTown())}當你是${favorCallWord()}：買價 ${pct(fm - 1)}` : ''}${xiTradeNote()}${SHOPS[sh].fence ? stallNote(sh) : ''}</p>`;
      let btn = '', note = this.msg ? `<span class="bad">${esc(this.msg)}</span>` : '', price = '';
      if (it) {   // 價錢一律寫「N 兩」：格子右下只寫數字，說明區寫「買價／賣價 N 兩」，按鈕寫這一下總共多少
        const buying = this.sel[0] === 'b', p = buying ? buyPrice(e, it.id, it.q) : sellPrice(e, it), w = buying ? '買' : '賣', ok = buying ? P.gold >= p : p > 0;
        const can = (n) => Math.min(n, it.n, Math.floor((buying ? P.gold : shopCash(sh)) / p));   // 這一下買得起、店付得起幾個（buy、sell 也是這樣算）
        price = p ? `${buying ? '買價' : '賣價'} ${p} 兩` : '';
        if (!note) note = !buying && !p ? `<span class="bad">${rejectWord(sh, it)}：${it.st && !SHOPS[sh].fence ? '有記號的東西要找收贓的' : `${esc(SHOPS[sh].n)}只收自己那一類的貨`}</span>`
          : buying && !ok ? `<span class="bad">銀兩不夠：要 ${p} 兩，身上 ${P.gold} 兩</span>` : !buying && can(1) < 1 ? `<span class="bad">店家銀兩只剩 ${shopCash(sh)} 兩，收不起</span>` : '';
        btn = [['1', w + ' 1', 1], ['5', w + ' 5', 5], ['all', '全' + w, 1e9]].map(([n, t, k]) => optHTML({ act: 'deal', arg: n, label: t, extra: p && can(k) > 0 ? p * can(k) + ' 兩' : '', dis: !ok })).join('');
        if (buying) note = [note, vaForge(sh, it.id)].filter(Boolean).join('<br>');   // 這家的鐵砧也打得出來（fix50_new.js）
      } else if (!note) note = shelf0 ? '點一格選取；雙擊、Shift＋點或拖到另一邊買賣一個（拖的時候按住 Shift＝整疊）' : '點一格選取；雙擊或 Shift＋點直接賣一個';
      const lt = loadTier(), foot = `<div class="gfoot"><span>銀兩 <b${bump}>${P.gold}</b></span><span class="load"><span>負重</span>${bar(carryNow() / carryCap(), LOAD_C[lt])}<span class="n">${carryNow()}／${carryCap()} 斤</span></span></div>`;
      const shelf = !SHOPS[sh].dark;   // 暗買主沒有貨架，只收（black.js）
      const face = `<img src="${portraitURL(e)}" alt="">`;   // 商家的半身像：有貨架放在右欄（店的貨）抬頭，暗買主沒貨架放在面板抬頭
      return { title: shelf ? `${esc(SHOPS[sh].n)}<small>${esc(d.n)}</small>` : `<div class="who">${face}<div class="nm">${esc(SHOPS[sh].n)}<small>${esc(d.n)}</small></div></div>`, cls: shelf ? 'g2w' : 'wide',
        body: `${top}${g2HTML(shelf && [`<span class="g2who">${face}店的貨</span>`, `店家銀兩 <b${bump}>${shopCash(sh)}</b>`, L], ['你的背包', shelf ? '' : `對方銀兩 <b${bump}>${shopCash(sh)}</b>`, R])}${gbarHTML(it, btn, note, price)}${foot}${keyLine(shelf ? '換邊' : '', '買賣一個')}` };
    },
    enter() { if (this.sel) this.on.deal.call(this, '1'); },
    dbl() { this.on.deal.call(this, '1'); },
    key(c) {
      const tab = c === 'Tab', side = SHOPS[sh].dark ? 's' : (this.sel ? this.sel[0] : 'b') === 'b' ? (tab ? 's' : 'b') : (tab ? 'b' : 's');   // Tab 換到另一邊
      const keys = side === 'b' ? S.shops[sh].map((x, k) => k) : bagList().map(x => P.inv.indexOf(x));
      const n = tab ? (keys.length ? 0 : -1) : gridStep(c, keys.length, this.sel ? keys.indexOf(this.sel[1]) : -1); if (n === null) return false;
      this.sel = n < 0 ? null : [side, keys[n]]; this.msg = ''; renderPanel(); gridScroll(); return true;
    },
    on: {
      pick(a) { this.sel = [a[0], +a.slice(1)]; this.msg = ''; },
      deal(n) { if (this.sel) this.go(this.sel[0], this.sel[1], n === 'all' ? 1e9 : +n); }
    },
    // 買賣一次：成交回 ''，不然回理由（也寫進 msg）
    go(side, i, k) {
      const c0 = this.cur();
      this.msg = side === 'b' ? buy(e, i, k) : sell(e, i, k);
      if (this.msg) return this.msg;
      this.hit = { side, i, t: performance.now() }; this.bump = this.hit.t;
      if (this.cur() !== c0) this.sel = null;   // 選中的那一格賣完、買光或挪了位置
      return '';
    },
    // 拖曳（drag.js）：店的貨拖到背包＝買、背包拖到店的貨＝賣；一個，按住 Shift 整疊（跟點的規則一樣）。不行的先擋下（跟按鈕變灰一樣，不去試賣贓物）
    drop(src, dst, go, shift) {
      const [a, x] = src.split(':'), i = +x, k = shift ? 1e9 : 1;
      if (a === 'buy' && dst === 'mine') { const s = S.shops[sh][i]; if (!s) return null; if (!go) return canTrade(e) || (buyPrice(e, s.id, s.q) > P.gold ? '銀兩不夠。' : ''); return this.go('b', i, k); }
      if (a === 'sell' && dst === 'shop') { const it = P.inv[i]; if (!it) return null; if (!go) return canTrade(e) || (sellPrice(e, it) ? '' : (it.st && !SHOPS[sh].fence ? `${d.n}：「這東西來路不明吧？我不收。」` : `${SHOPS[sh].n}不收${ITEMS[it.id].n}。`)); return this.go('s', i, k); }
      return null;
    } });
}
// Enter：交易面板裡買賣選中的那一列一件
addEventListener('keydown', (ev) => {
  if ((ev.code === 'Enter' || ev.code === 'NumpadEnter') && PANEL && PANEL.enter) { ev.preventDefault(); PANEL.enter(); if (PANEL) renderPanel(); }
});

/* ---------- 送禮：只有你那一邊；送過的東西右下角是對方的喜好 ---------- */
const likeWord = (v) => (v < 0 ? '不喜歡' : v >= 8 ? '很喜歡' : v >= 4 ? '喜歡' : '普通');
const likeHeart = (v) => (v < 0 ? '✕' : v >= 8 ? '♥♥♥' : v >= 4 ? '♥♥' : '♥');
function giftPanel(e) {
  const ani = e.k === 'ani';
  openPanel({ live: 1, e, sel: null,
    list() { return P.inv.filter(it => { const I = ITEMS[it.id]; return I.t !== 'quest' && !(ani && I.t !== 'food' && it.id !== 'meat'); }).sort(invCmp); },
    render() {
      const know = e.know || {}, it = this.sel === null ? null : P.inv[this.sel], kn = (x) => know[x.id] !== undefined;
      const g = gridHTML(this.list(), { act: 'pick', arg: (x) => P.inv.indexOf(x), sel: (x) => x === it, mark: bagMark, rows: 5,
        br: (x) => (kn(x) ? likeHeart(know[x.id]) : null), cls: (x) => (kn(x) ? ' lk' : ''), tip: (x) => (kn(x) ? `對方${likeWord(know[x.id])}` : '送過一次才知道對方喜不喜歡') });
      const btn = optHTML({ act: 'give', label: ani ? '餵牠' : '送出', dis: !it }) + optHTML({ act: 'back', label: '返回' });
      const note = it ? `<span class="lkw">${kn(it) ? `對方${likeWord(know[it.id])}` : '送過一次才知道對方喜不喜歡'}</span>` : this.list().length ? '點一格選取；雙擊直接送' : ani ? '你身上沒有吃的。' : '你沒有可以送的東西。';
      return { title: whoHTML(e), body: `${g}${gbarHTML(it, btn, note)}${keyLine('', ani ? '餵牠' : '送出')}` };
    },
    dbl() { this.on.give.call(this); },
    key(c) { if (c === 'Enter' || c === 'NumpadEnter') { this.dbl(); renderPanel(); return true; } const keys = this.list().map(x => P.inv.indexOf(x)), n = gridStep(c, keys.length, keys.indexOf(this.sel)); if (n === null) return false; this.sel = n < 0 ? null : keys[n]; renderPanel(); gridScroll(); return true; },
    on: { pick(i) { this.sel = +i; }, give() { if (this.sel === null) return; giveGift(e, this.sel); if (PANEL === this && validEnt(e)) interactPanel(e, lastLog()); }, back() { interactPanel(e, '……'); } } });
}
