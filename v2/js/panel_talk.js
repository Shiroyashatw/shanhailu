'use strict';
/* 互動、交易、送禮三個面板（規則在 trade.js） */

// 這三個面板自己的樣式（照工項約定 index.html 只加 script，樣式跟著本檔走）
document.head.insertAdjacentHTML('beforeend', `<style>
.who img { width: 72px; height: 72px; }
.panel h2 .who { font: 14px/1.5 var(--f-ui); }
.who .rl .hearts { margin-left: 10px; }
.opt em.shut { color: var(--danger); }
.cols h3 { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; }
.cols h3 small { font: 500 12px var(--f-ui); color: var(--muted); letter-spacing: 0; }
.cols h3 b { color: var(--accent); font-variant-numeric: tabular-nums; }
.it.on { border-color: var(--accent); background: #1c2c35; }
.it.off > :not(.p) { opacity: .45; }
.it .p.no { color: var(--danger); }
.it .p.off { color: var(--muted); font-weight: 500; }
.it .p.like { color: #f08a9a; font-weight: 500; }
.it.hit { animation: hit .5s ease-out; }
@keyframes hit { from { background: #6a5520; } }
b.bump { display: inline-block; animation: bump .4s; }
@keyframes bump { 30% { transform: translateY(-3px); color: #fff4c8; } }
.deal { display: grid; grid-template-columns: 1fr auto; gap: 4px 12px; align-items: center; padding: 9px 12px; background: #0f1a20; border-left: 3px solid var(--accent); min-height: 62px; }
.deal .nm { font: 700 16px/1.3 var(--f-story); }
.deal .nm small { font: 12.5px var(--f-ui); color: var(--muted); margin-left: 8px; }
.deal .bt { display: flex; gap: 6px; }
.deal .btn { white-space: nowrap; }
.deal .btn:disabled { opacity: .35; cursor: not-allowed; filter: none; }
.deal .note { grid-column: 1 / -1; }
@media (max-width: 640px) { .deal { grid-template-columns: 1fr; } .who img { width: 64px; height: 64px; } }
@media (prefers-reduced-motion: reduce) { .it.hit, b.bump { animation: none; } }
</style>`);

/* ---------- 頭像與名牌 ---------- */
// 固定角色用舊版 NPC 頭像（24×24 放大 3 倍），其他人用地圖上的小人（16×16 放大 4 倍、置中）
function portraitURL(e) {
  const id = e.k === 'npc' && /^np_/.test(e.def) && !DEF[e.def].pid && window.SHL_ICONS && SHL_ICONS.has(e.def) ? e.def : null, key = 'p' + (id || JSON.stringify(eLook(e)));
  if (!ICONURL.has(key)) {
    const [c, g] = mkc(72, 72); g.imageSmoothingEnabled = false;
    if (id) { const raw = SHL_ICONS.raw(id), [s, sg] = mkc(raw.size, raw.size); PX(sg, raw.rows, raw.palette, 0, 0); g.drawImage(s, 0, 0, 72, 72); }
    else g.drawImage(charSprite(eLook(e)), 4, 4, 64, 64);
    ICONURL.set(key, c.toDataURL());
  }
  return ICONURL.get(key);
}
function whoHTML(e) {
  const tp = e.k === 'npc' && typeof temperOf === 'function' ? temperOf(e) : '';
  const st = e.down ? '倒在地上' : e.st === 's' ? '睡著了' : e.follow ? '同伴' : '', hearts = clamp(Math.floor(e.aff / 20), 0, 5);
  const rl = [eRole(e), tp && (SHL_DATA.FOLK.TEMPER[tp] || tp), st].filter(Boolean).join('・');
  const aff = e.k === 'mon' ? '' : e.aff <= -20 ? '<span class="hearts"><span class="note bad">對你很反感</span></span>' : `<span class="hearts">${'♥'.repeat(hearts)}<i>${'♥'.repeat(5 - hearts)}</i></span>`;
  return `<div class="who"><img src="${portraitURL(e)}" alt=""><div><div class="nm">${esc(eName(e))}</div><div class="rl">${esc(rl)}${aff}</div></div></div>`;
}
// 開口第一句：固定角色抽舊版 greet、路人照 talkLine，再照灰窯鎮的好感換招呼或加稱呼（favor.js）；被通緝或名聲太差時照 talkLine
function greetLine(e) {
  const L = e.k === 'npc' && !DEF[e.def].pid && SHL_LORE.NPC[e.def];   // 換了人就不說前任的話
  if (P.wanted || P.karma <= -30) return talkLine(e);
  const g = favorGreet(L, L && L.greet ? pick(L.greet) : talkLine(e));
  return g.replace(/\{np:(\w+)\}/g, (_, k) => (SHL_DATA.NPCS[k] || { name: '' }).name);
}

/* ---------- 互動 ---------- */
function interactPanel(e, line) {
  if (e.down) return downPanel(e);   // 被打倒、迷倒的：直接回到「打倒之後」
  const d = DEF[e.def];
  openPanel({ live: 1, e, atk: 0, sub: 0,
    line: line || (e.st === 's' ? '呼……呼……（睡得很熟）' : e.k === 'ani' ? pick(d.lines) : greetLine(e)),
    render() {
      const o = [], add = (act, label, extra, cls) => o.push({ act, label, extra, cls }), adj = mdist(e, P) === 1, asleep = e.st === 's';
      if (this.sub === 2) {   // 威嚇不成：舊版只剩動手或算了
        add('attack', this.atk ? '確定要動手？再按一次' : HS.fight, HS.fightNote, 'danger');
        add('back', HS.leave);
      } else if (this.sub) {   // 下手…（舊版 hand.js menu；扒竊照 black.js steal）
        const npc = e.k === 'npc', mh = countItem('r_mh');
        if (npc) add('steal', '扒竊', e.stoleDay === stealDay() ? HS.done : `得手 ${stealChance(e)}%${asleep ? '・睡著了' : ''}`, 'crime');
        else if (d.hen && e.inv.length) add('steal', '摸走雞蛋', '', 'crime');
        if (npc && !asleep && !d.road) add('threat', HS.threat, `${HS.threatNote}・成功率 ${Math.round(threatP() * 100)}%`, 'crime');
        add('attack', this.atk ? '確定要動手？再按一次' : HS.fight, HS.fightNote, 'danger');
        if (npc) o.push({ act: 'drug', label: HS.drug, extra: mh ? `${HS.drugNote}・成功率 ${Math.round(drugP(e) * 100)}%` : HS.drugNone, cls: 'crime', dis: !mh });
        add('back', HS.leave);
      } else {
        if (e.k === 'ani') { if (adj) { add('pet', '撫摸'); add('gift', '餵食'); } if (e.follow) add('dismiss', '叫牠回去'); }
        else if (asleep) add('wake', '叫醒');
        else {
          add('talk', '交談');
          if (d.shop) { const sh = d.shop, open = isOpen(sh); add('trade', SHOPS[sh].fence ? '買賣（收贓物）' : '買賣', open ? '營業中' : `<span class="shut">${closedTag(sh)}</span>`); }
          if (d.shop === 'hy_apoth') add('diag', '看診', sickDiagNote());   // sick.js
          if (d.shop === 'heitan_0') add('wash', '洗貨', `洗掉記號・貨值三成・${WASH.days} 天後取`, 'crime');   // black.js
          if (d.road === 'trader') add('toll', '要買路錢', escortOf(e) && guardUp(escortOf(e)) ? '護衛在旁・會動手' : `劫道・成功率 ${Math.round(threatP() * 100)}%`, 'crime');
          if (d.inn) { add('rumor', '打聽傳聞', '請一輪酒'); add('room', '住一晚', lodgeCost(INN.rest) + ' 兩'); add('soup', '喝碗熱湯', `${INN.soup} 兩・飽食 +${SHL_DATA.TIME.SOUP.food}`); }
          if (d.priest) { add('fu', '請符', '符・畫符的料'); add('heal', '治療傷勢', '40 兩'); add('donate', '奉獻', '100 兩・善行'); }
          if (ZHU_TEACH[e.def]) add('zhu', '學祝', ZHU_TEACH[e.def].map(id => SP[id].name).join('・'));   // magic.js
          if (GUILD_OF[e.def]) add('guild', '行會', GUILD[GUILD_OF[e.def]].n + (guildRank(GUILD_OF[e.def]) >= 0 ? '・' + guildRankName(GUILD_OF[e.def], guildRank(GUILD_OF[e.def])) : ''));   // guild.js
          if (d.merc && !e.follow) add('hire', '僱用三天', '200 兩');
          if (d.merc && e.follow) add('dismiss', '解除合約');
          if (d.beggar) add('alms', '施捨', '10 兩');
          if (d.bard) add('song', '點一首歌', '5 兩');
          if (YAMEN.includes(e.def)) add('law', LAWS.panel.lawBtn);
          if (adj) add('gift', '送禮');
        }
        if (adj) add('swap', '借過', '交換位置');
        if (adj && !e.follow && !isKid(e)) add('crime', '下手…', witnesses({}).some((x) => x !== e) ? '有人看著' : '四下無人', 'crime');
      }
      return { title: whoHTML(e), body: `<p class="say">${esc(this.line)}</p><div class="opts">${o.map(optHTML).join('')}</div>` };
    },
    on: {
      talk() { this.line = rumorChat() || talkLine(e); affReward(e); },   // 閒聊偶爾聽到傳聞（npcs.js）
      rumor() { rumorPanel(e); },
      trade() { const m = canTrade(e); if (m) this.line = m; else tradePanel(e); },
      room() { if (rentRoom(e)) closePanel(); else this.line = lastLog(); },
      soup() { innSoup(e); this.line = lastLog(); }, diag() { sickDiag(e); this.line = lastLog(); },
      heal() { priestHeal(e); this.line = lastLog(); }, donate() { donate(e); this.line = lastLog(); },
      hire() { hireMerc(e); this.line = lastLog(); }, alms() { alms(e); this.line = lastLog(); }, song() { song(e); this.line = lastLog(); },
      gift() { giftPanel(e); }, wash() { washPanel(e); }, toll() { this.line = roadToll(e); }, fu() { fuShopPanel(e); }, zhu() { zhuTeachPanel(e); }, guild() { guildPanel(e); }, law() { lawPanel(e); }, steal() { stealPanel(e); },
      wake() { wakeUp(e); this.line = lastLog(); },
      pet() { e.aff = Math.min(100, e.aff + 1); UI.emote(e, '♥'); this.line = d.hen ? '母雞蓬起羽毛，咯了一聲。' : pick(d.lines); },
      dismiss() { e.follow = 0; e.mercUntil = 0; this.line = d.merc ? '「行。錢我可不退。」' : `${d.n}歪著頭看了你一眼，慢慢走開了。`; refreshHUD(); },
      crime() { this.sub = 1; this.atk = 0; }, back() { this.sub = 0; },
      threat() { const r = threaten(e); this.line = r.t; this.sub = r.ok ? 0 : 2; this.atk = 0; },
      drug() { drugIt(e); if (PANEL === this) { this.line = lastLog(); this.sub = 0; } },
      attack() { if (!this.atk) { this.atk = 1; return; } closePanel(); playerAttack(e); endTurn(); },
      swap() { closePanel(); swapEnt(P, e); endTurn(); }
    } });
}
UI.interact = (e) => interactPanel(e);

/* ---------- 交易 ---------- */
function tradeRow(it, act, arg, price, cls, mine) {
  const I = ITEMS[it.id], eq = mine && eqOn(P.inv.indexOf(it));   // panel_char.js
  return `<button class="it${cls}${qCls(it)}" type="button" data-act="${act}" data-arg="${arg}"><img src="${itemIconURL(it.id)}" alt=""><span>${I.n}${it.st ? `<span class="st">${markName(it)}</span>` : ''}${eq ? '<span class="eq">已裝備</span>' : ''}</span><span class="q">${it.n > 1 ? '×' + it.n : ''}</span>${price}</button>`;
}
const pct = (x) => { const v = Math.round(x * 100); return v < 0 ? '−' + -v + '%' : v > 0 ? '+' + v + '%' : '±0%'; };
function tradePanel(e) {
  const d = DEF[e.def], sh = d.shop;
  openPanel({ live: 1, e, sel: null, msg: '', hit: null, bump: 0,
    render() {
      const st = S.shops[sh], now = performance.now(), hit = this.hit && now - this.hit.t < 500 ? this.hit : null, bump = now - this.bump < 500 ? ' class="bump"' : '';
      const sel = this.sel, cls = (side, i, off) => (sel && sel[0] === side && sel[1] === i ? ' on' : '') + (hit && hit.side === side && hit.i === i ? ' hit' : '') + (off ? ' off' : '');
      const left = st.map((s, i) => { const p = buyPrice(e, s.id); return tradeRow(s, 'pick', 'b' + i, `<span class="p${p > P.gold ? ' no' : ''}">${p} 兩${seasonTag(s.id)}</span>`, cls('b', i)); }).join('') || '<div class="empty">賣完了，明天再來。</div>';
      const right = P.inv.map((it, i) => { if (ITEMS[it.id].t === 'quest') return ''; const p = sellPrice(e, it); return tradeRow(it, 'pick', 's' + i, p ? `<span class="p">${p} 兩${seasonTag(it.id)}</span>` : `<span class="p off">${rejectWord(sh, it)}</span>`, cls('s', i, !p), 1); }).join('') || '<div class="empty">你沒有可以賣的東西。</div>';
      // 說明條：選中那一列的效果、重量和買賣鈕；第二行是議價折扣或剛才不成的理由
      const b = priceBonus(), fm = favorPrice(e), foot = this.msg ? `<p class="note bad">${esc(this.msg)}</p>` : `<p class="note">議價 ${profLv('yi')}・口才 ${attrVal('kou')}：買價 ${pct(1 / b - 1)}、賣價 ${pct(b - 1)}${fm !== 1 ? `；${TOWN_NAME}當你是${favorCallWord()}：買價 ${pct(fm - 1)}` : ''}${SHOPS[sh].fence ? stallNote(sh) : ''}</p>`;
      let head = '<div class="nm"><small style="margin:0">點一列看說明；Enter 買賣一件。</small></div><div></div>';
      const it = sel && (sel[0] === 'b' ? st[sel[1]] : P.inv[sel[1]]);
      if (it) {
        const I = itemOf(it), buying = sel[0] === 'b', p = buying ? buyPrice(e, it.id) : sellPrice(e, it), w = buying ? '買' : '賣', ok = buying ? P.gold >= p : p > 0;
        const info = [TYPE_NAME[I.t], ...itemInfo(I).split(' · ').filter((x) => !x.startsWith('價值')), (I.w || 0) + ' 斤'].filter(Boolean).join('・');
        head = `<div class="nm${qCls(it)}">${I.n}<small>${gradeName(gradeOf(it))}・${info}</small></div><div class="bt">${[['1', w + ' 1'], ['5', w + ' 5'], ['all', '全' + w]].map(([n, t]) => `<button class="btn" type="button" data-act="deal" data-arg="${n}"${ok ? '' : ' disabled'}>${t}</button>`).join('')}</div>`;
      }
      return { title: `${esc(SHOPS[sh].n)}<small>${esc(d.n)}</small>`, cls: 'wide',
        body: `<div class="cols"><div><h3>店裡的貨<small>店家銀兩 <b${bump}>${shopCash(sh)}</b></small></h3><div class="list">${left}</div></div><div><h3>你的行囊<small>銀兩 <b${bump}>${P.gold}</b></small></h3><div class="list">${right}</div></div></div><div class="deal">${head}${foot}</div>` };
    },
    enter() { if (this.sel) this.on.deal.call(this, '1'); },
    on: {
      pick(a) { this.sel = [a[0], +a.slice(1)]; this.msg = ''; },
      deal(n) {
        const [side, i] = this.sel, k = n === 'all' ? 1e9 : +n, arr = side === 'b' ? S.shops[sh] : P.inv, it0 = arr[i];
        this.msg = side === 'b' ? buy(e, i, k) : sell(e, i, k);
        if (this.msg) return;
        this.hit = { side, i, t: performance.now() }; this.bump = this.hit.t;
        if (arr[i] !== it0) this.sel = null;   // 那一列賣完或賣光了
      }
    } });
}
// Enter：交易面板裡買賣選中的那一列一件
addEventListener('keydown', (ev) => {
  if ((ev.code === 'Enter' || ev.code === 'NumpadEnter') && PANEL && PANEL.enter) { ev.preventDefault(); PANEL.enter(); if (PANEL) renderPanel(); }
});

/* ---------- 送禮 ---------- */
const likeWord = (v) => (v >= 8 ? '很喜歡' : v >= 4 ? '喜歡' : '普通');
function giftPanel(e) {
  const ani = e.k === 'ani';
  openPanel({ live: 1, e,
    render() {
      const know = e.know || {};
      const rows = P.inv.map((it, i) => {
        const I = ITEMS[it.id]; if (I.t === 'quest' || (ani && I.t !== 'food' && it.id !== 'meat')) return '';
        return tradeRow(it, 'give', i, `<span class="p like">${know[it.id] === undefined ? '' : likeWord(know[it.id])}</span>`, '', 1);
      }).join('');
      return { title: ani ? '餵食' : '送禮', body: `${whoHTML(e)}<p class="note">${ani ? '動物只吃食物和肉。' : '送過一次，就知道對方喜不喜歡。好感夠高時對方會回禮。'}</p><div class="list">${rows || `<div class="empty">${ani ? '你身上沒有吃的。' : '你沒有可以送的東西。'}</div>`}</div><div class="opts">${optHTML({ act: 'back', label: '返回' })}</div>` };
    },
    on: { give(i) { giveGift(e, +i); if (PANEL === this && validEnt(e)) interactPanel(e, lastLog()); }, back() { interactPanel(e, '……'); } } });
}
