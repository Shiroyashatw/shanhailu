/* 《山海錄》UIC-T1：買賣視窗（SPEC-UI-C v1.0 §4、§5；字照 docs/ui/gate2c/STRINGS-UI-C.csv「使用」列）
 * 整窗 772×512（畫面座標 264,12），字 ≥16px。購物籃：多行一次「成交」、無撤銷。
 * 數字一律問引擎（js/game.js canBasket／dealBasket／shopInfo／sellWhy、buyPrice、sellPrice），這裡不算價、不算稅、不算賒帳。
 * 籃是畫面狀態（不存檔）；左側行囊同時開著，點行囊格＝放進賣出區。偷不在這裡（入口在「下手」）。 */
'use strict';

window.SHL_TRADE = (function () {
  const G = window.SHL, D = window.SHL_DATA;
  const STR = {
    basket: '購物籃', kinds: '{n} 樣', buy: '買入', sell: '賣出', clear: '清空籃', deal: '成交', dealAgain: '再按一次成交',
    cfGear: '含裝備，再按一次才成交', cfBig: '金額較大，再按一次才成交',
    logBuy: '剛才：買了 {what}，花 {m} 兩', logSell: '剛才：賣了 {what}，收 {m} 兩', logPay: '剛才：買了 {what}，賣了 {what2}，淨付 {m} 兩', logRecv: '剛才：買了 {what}，賣了 {what2}，淨收 {m} 兩',
    whatOne: '{item} ×{n}', whatMany: '{item} 等 {k} 樣', logCredit: '剛才：買了 {what}，花 {m} 兩，其中賒 {c} 兩，{d} 天內還', logSplit: '剛才：買了 {what}，花 {m} 兩，其中賒{name} {c1} 兩、{place} {c2} 兩，{d} 天內還',
    totBuy: '買入合計', totSell: '賣出合計', pay: '應付', recv: '應收', tax: '交易稅', net: '實得', silver: '銀兩',
    short: '錢不夠，差 {n} 兩', full: '行囊滿，缺 {n} 格',
    cr1: '可賒帳：賒 {n} 兩', crNpc: '記在{name}名下，{d} 天內還', crLocal: '記在{place}名下，{d} 天內還', crSplit: '記{name} {c1} 兩、{place} {c2} 兩', crDays: '{d} 天內還', crSplitA: '記{name} {c1} 兩', crSplitB: '記{place} {c2} 兩，{d} 天內還',
    debtNpc: '欠{name} {n} 兩，{d} 天內還', debtLocal: '欠{place} {n} 兩，{d} 天內還', debtNpc0: '欠{name} {n} 兩，今天內還', debtLocal0: '欠{place} {n} 兩，今天內還', repay: '還賒帳',
    debtHoverNpc: '到期沒還會勾帳，交情變差', debtHoverLocal: '到期沒還會勾帳，此地好感下降',
    noSell: '這東西不能賣', kind: '這家不收這一類', leather: '這家收獸類與樹皮', stolen1: '贓物，店家不收', stolen2: '要賣只能走黑攤',
    pack: '行囊 {used}/{cap}', packHint: '點擊入籃', tutor: '賣東西：點擊左側行囊的物品', closeAsk: '籃裡有 {n} 樣，再按一次放棄',
    sold: '售完', degraded: '降級中', equipped: '已裝備', shelf: '店主收了貨架', nobody: '店裡沒人，買不了', app: '（學徒）',
    degHover: '少了一個人手：日上限較少、提早兩個時辰打烊',
    closed: '已打烊', locked: '要聲望才賣', gone: '這樣東西已經不在了', samekey: '同一樣東西不能又買又賣', cap: '今天收夠了，明天再來', // cap：DEV-WILD-a 分店每日收購上限
    stock: '架上沒這麼多',
  };
  const tx = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => (o && o[k] !== undefined ? o[k] : m));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const num = (n) => Number(n).toLocaleString('en-US');
  const hhmm = (m) => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  let B0 = null, armed = false, askT = 0, hov = null, last = '';   // 籃、再確認、關窗確認、hover 卡、剛才
  const fresh = (bid) => ({ bid, buy: [], sell: [] });
  const S = () => G.state, bid = () => S().townTab;
  const isOn = (s) => !!s && s.overlay === 'trade' && s.scene === 'town' && !!s.townTab;
  function basket() { if (!B0 || B0.bid !== bid()) { B0 = fresh(bid()); armed = false; last = ''; } return B0; }
  const lineKey = (it) => (it.k === 'eq' ? 'eq:' + it.eq.base : it.k);
  const has = (bid0) => (G.UIC_SHOPS || []).includes(bid0);

  // ---------- 開關 ----------
  function open() { const s = S(); if (!s || !has(s.townTab)) return false; basket(); s.overlay = 'trade'; G._k.emit(); return true; }
  function count() { const b = basket(); return b.buy.length + b.sell.length; }
  // B23：籃有東西時第一次 Esc／✕／點暗幕只提示，3 秒內再按才關
  function close(force) {
    const s = S(); if (!isOn(s)) return false;
    if (!force && count() && performance.now() - askT > 3000) { askT = performance.now(); G._k.emit(); return true; }
    askT = 0; B0 = null; s.overlay = null; G._k.emit(); return true;
  }

  // ---------- 籃 ----------
  const rows = () => G.shopRows();
  function addBuy(i) {
    const b = basket(), r = rows()[i]; if (!r || r.stock <= 0 || G.rowLocked(r)) return;
    if (b.sell.some((l) => S().pack[l.slot] && lineKey(S().pack[l.slot]) === lineKey(r.it))) return;   // 同 key 不同籃又買又賣
    const l = b.buy.find((x) => x.i === i), max = r.it.k === 'eq' ? 1 : r.stock;
    if (l) { if (l.n < max) l.n++; } else b.buy.push({ i, n: 1 });
    armed = false;
  }
  function addSell(slot) {
    const b = basket(), it = S().pack[slot]; if (!it || G.sellWhy(it)) return false;
    if (b.buy.some((l) => rows()[l.i] && lineKey(rows()[l.i].it) === lineKey(it))) return false;
    const l = b.sell.find((x) => x.slot === slot), max = it.k === 'eq' ? 1 : it.n;
    if (l) { if (l.n < max) l.n++; } else b.sell.push({ slot, n: max });
    armed = false; return true;
  }
  function step(side, idx, d) {
    const b = basket(), L = b[side], l = L[idx]; if (!l) return;
    const max = side === 'buy' ? (rows()[l.i] ? (rows()[l.i].it.k === 'eq' ? 1 : rows()[l.i].stock) : 0) : (S().pack[l.slot] ? (S().pack[l.slot].k === 'eq' ? 1 : S().pack[l.slot].n) : 0);
    l.n = Math.min(max, l.n + d); if (l.n <= 0) L.splice(idx, 1);
    armed = false;
  }
  const plain = () => { const b = basket(); return { buy: b.buy.map((l) => ({ i: l.i, n: l.n })), sell: b.sell.map((l) => ({ slot: l.slot, n: l.n })) }; };
  const check = () => G.canBasket(bid(), plain());
  function what(list) {
    if (!list.length) return '';
    const nm = G.itemName(list[0].it);
    return list.length === 1 ? tx(STR.whatOne, { item: nm, n: list[0].n }) : tx(STR.whatMany, { item: nm, k: list.length });
  }
  // 「剛才」一行（日誌寫同一句）
  function lastLine(o) {
    const w = what(o.bought), w2 = what(o.sold), d = o.credit.length ? Math.max(0, Math.min.apply(null, o.credit.map((x) => x.due)) - G.dayOf(S().t)) : 0;
    if (o.credit.length === 2) return tx(STR.logSplit, { what: w, m: o.buyTotal, name: o.credit[0].who, c1: o.credit[0].c, place: o.credit[1].who, c2: o.credit[1].c, d });
    if (o.credit.length === 1) return tx(STR.logCredit, { what: w, m: o.buyTotal, c: o.credit[0].c, d });
    if (w && w2) return tx(o.net >= 0 ? STR.logPay : STR.logRecv, { what: w, what2: w2, m: Math.abs(o.net) });
    return w ? tx(STR.logBuy, { what: w, m: o.buyTotal }) : tx(STR.logSell, { what: w2, m: o.got - o.tax });
  }
  function deal() {
    const c = check(); if (!c.ok) return;
    if (c.confirm && !armed) { armed = true; return G._k.emit(); }
    const o = G.dealBasket(bid(), plain(), (x) => (last = lastLine(x)));
    if (o) { B0 = fresh(bid()); armed = false; }
  }

  // ---------- 畫 ----------
  function why(it) {
    const w = G.sellWhy(it);
    if (w === 'nosell') return [STR.noSell];
    if (w === 'stolen') return [STR.stolen1, STR.stolen2];
    if (w === 'kind') return [STR.kind];
    return null;
  }
  const reasonText = (r) => (r.k === 'money' ? tx(STR.short, { n: r.n }) : r.k === 'full' ? tx(STR.full, { n: r.n }) : r.k === 'nosell' ? STR.noSell : r.k === 'stolen' ? STR.stolen1 : r.k === 'kind' ? STR.kind
    : r.k === 'shelf' ? STR.shelf : r.k === 'nobody' ? STR.nobody : r.k === 'closed' ? STR.closed : STR[r.k] || r.k);
  function cardHtml(U) {
    const s = S(); if (!hov) return '<div class="tw-card tw-dim" data-testid="trade-card"></div>';
    let it = null, price = '', stock = '';
    if (hov.side === 'buy') { const r = rows()[hov.i]; if (!r) return ''; it = r.it; price = '買價 ' + G.buyPrice(r) + ' 兩'; stock = '剩 ' + r.stock + '/' + G.rowMax(S().townTab, r); }
    else { it = s.pack[hov.slot]; if (!it) return ''; const w = why(it); price = w ? w.join('・') : '賣價 ' + G.sellPrice(it) + ' 兩'; }
    const nm = G.itemName(it), I = it.k === 'eq' ? null : D.ITEMS[it.k];
    let h = '<div class="tw-card" data-testid="trade-card"><b>' + esc(nm) + '</b><div>' + esc(it.k === 'eq' ? (D.SLOT_NAMES[G.eqBase(it.eq).slot] || '裝備') : (I.desc || '')) + '</div><div class="tw-p">' + esc(price) + '</div>' + (stock ? '<div>' + stock + '</div>' : '') + '</div>';
    if (it.k === 'eq') { const sl = G.eqBase(it.eq).slot, on = s.equip[sl]; if (on && hov.side === 'buy') h += '<div class="tw-card tw-cmp" data-testid="trade-cmp"><b>' + STR.equipped + '：' + esc(on.name) + '</b></div>'; }
    return h;
  }
  function html(S1, U) {
    const s = S1, b = basket(), I = G.shopInfo(s.townTab), c = check(), R = rows(), B = D.BUILDINGS[s.townTab];
    const st = I.staff, nameTag = st.who === 'none' ? '' : esc(st.name) + (st.who === 'app' ? STR.app : '');
    const shut = !I.open || I.shelf || st.who === 'none';
    let h = '<div class="tw-veil" data-a="trade" data-v="veil" data-testid="trade-veil"></div><div class="tw" data-testid="trade-win">';
    h += '<div class="tw-hd"><b data-testid="trade-shop">' + esc(I.name) + '</b><span data-testid="trade-keeper">' + nameTag + '</span>'
      + (I.degraded ? '<span class="tw-deg" title="' + STR.degHover + '" data-testid="trade-degraded">' + STR.degraded + '</span>' : '')
      + (I.openTier ? '<span data-testid="trade-hours">' + hhmm(I.openTier.open) + '–' + hhmm(I.openTier.close) + '</span>' : '')
      + '<button class="tw-x" data-a="trade" data-v="close" data-testid="trade-close" title="關閉（Esc）">✕</button></div>';
    // 左：貨格 4×5
    h += '<div class="tw-grid" data-testid="trade-grid">';
    R.forEach((r, i) => {
      const inB = b.buy.find((l) => l.i === i), lock = G.rowLocked(r), out = r.stock <= 0, x = (i % 4) * 64, y = Math.floor(i / 4) * 64;
      const sea = window.SHL_SEASON && window.SHL_SEASON.tag ? window.SHL_SEASON.tag(r.it, s.loc, s.t) : '';
      h += '<div class="tw-cell' + (lock || out || shut ? ' off' : '') + '" style="left:' + x + 'px;top:' + y + 'px" data-a="trade" data-v="buy:' + i + '" data-h="buy:' + i + '" data-testid="trade-good-' + i + '">'
        + U.itIco(r.it, 36) + '<span class="tw-st">' + r.stock + '/' + G.rowMax(s.townTab, r) + '</span>' + (inB ? '<span class="tw-q">' + inB.n + '</span>' : '')
        + (out ? '<span class="tw-sold">' + STR.sold + '</span>' : '') + (sea ? '<span class="tw-sea" title="' + esc(sea) + '">' + (/貴$/.test(sea) ? '↑' : '↓') + '</span>' : '') + '<span class="tw-pr">' + G.buyPrice(r) + '</span></div>';
    });
    if (shut) h += '<div class="tw-shut" data-testid="trade-shut">' + (I.shelf ? STR.shelf : st.who === 'none' ? STR.nobody : G.closedTag(s.townTab)) + '</div>';
    h += '</div>';
    h += '<div class="tw-silver" data-testid="trade-silver">' + STR.silver + ' ' + num(s.silver) + ' 兩</div>';
    h += '<div class="tw-tutor">' + (B.type === 'leather' ? STR.leather : STR.tutor) + '</div>';
    h += debtsHtml(B);
    h += '<div class="tw-mid" data-testid="trade-mid">' + cardHtml(U) + '</div>';
    // 右：籃
    h += '<div class="tw-bk" data-testid="trade-basket"><div class="tw-bkh"><b>' + STR.basket + '</b><span data-testid="trade-count">' + tx(STR.kinds, { n: count() }) + '</span></div><div class="tw-lines">';
    const line = (side, l, k) => { const it = side === 'buy' ? R[l.i] && R[l.i].it : s.pack[l.slot]; if (!it) return '';
      const p = side === 'buy' ? G.buyPrice(R[l.i]) * l.n : G.sellPrice(it) * l.n;
      return '<div class="tw-ln" data-testid="trade-line-' + side + '-' + k + '"><span class="tw-nm">' + esc(G.itemName(it)) + '</span><button data-a="trade" data-v="dec:' + side + ':' + k + '">−</button><b>' + l.n + '</b><button data-a="trade" data-v="inc:' + side + ':' + k + '">＋</button><span class="tw-sub">' + p + '</span></div>'; };
    if (b.buy.length) h += '<div class="tw-sec">' + STR.buy + '</div>' + b.buy.map((l, k) => line('buy', l, k)).join('');
    if (b.sell.length) h += '<div class="tw-sec">' + STR.sell + '</div>' + b.sell.map((l, k) => line('sell', l, k)).join('');
    h += '</div><div class="tw-tot" data-testid="trade-totals">';
    const row = (a, v, tid) => '<div' + (tid ? ' data-testid="' + tid + '"' : '') + '><span>' + a + '</span><b>' + v + '</b></div>';
    if (b.buy.length) h += row(STR.totBuy, num(c.buyTotal), 'trade-tot-buy');
    if (b.sell.length) h += row(STR.totSell, num(c.sellTotal), 'trade-tot-sell') + row(STR.tax, num(c.tax), 'trade-tax') + row(STR.net, num(c.sellTotal - c.tax), 'trade-net');
    h += c.net >= 0 ? row(STR.pay, num(c.pay), 'trade-pay') : row(STR.recv, num(c.recv), 'trade-recv');
    h += row(STR.silver, num(c.before) + ' → ' + num(Math.max(0, c.after)), 'trade-after') + '</div>';
    // 賒帳框（≤3 行）＋原因行（≤4 行）
    const reasons = c.reasons.filter((r, i, a) => a.findIndex((q) => q.k === r.k) === i).slice(0, 4);
    h += '<div class="tw-msg" data-testid="trade-reasons">';
    if (c.credit && c.credit.ok) h += creditHtml(c.credit);
    else if (armed && c.ok) h += '<div class="tw-warn" data-testid="trade-confirm">' + (c.confirm === 'gear' ? STR.cfGear : STR.cfBig) + '</div>';
    if (askT && performance.now() - askT <= 3000) h += '<div class="tw-warn" data-testid="trade-closeask">' + tx(STR.closeAsk, { n: count() }) + '</div>';
    reasons.forEach((r) => (h += '<div class="tw-bad" data-testid="trade-why-' + r.k + '">' + esc(reasonText(r)) + '</div>'));
    h += '</div>';
    h += '<button class="tw-clear" data-a="trade" data-v="clear" data-testid="trade-clear">' + STR.clear + '</button>';
    h += '<button class="tw-deal' + (armed ? ' armed' : '') + '" data-a="trade" data-v="deal" data-testid="trade-deal"' + (c.ok ? '' : ' disabled') + '>' + (armed ? STR.dealAgain : STR.deal) + '</button></div>';
    h += '<div class="tw-last" data-testid="trade-last">' + esc(last) + '</div>';
    return h + '</div>';
  }
  function creditHtml(cr) {
    const d = Math.max(0, cr.due - G.dayOf(S().t)), P = cr.parts;
    let h = '<div class="tw-cr" data-testid="trade-credit" title="已賒 ' + cr.used + '/' + cr.limit + '"><div>' + tx(STR.cr1, { n: cr.n }) + '</div>';
    if (P.length === 1) h += '<div>' + tx(P[0].src === 'npc' ? STR.crNpc : STR.crLocal, { name: P[0].who, place: P[0].who, d }) + '</div>';
    else {
      const a = tx(STR.crSplit, { name: P[0].who, c1: P[0].c, place: P[1].who, c2: P[1].c });
      h += a.length <= 14 ? '<div>' + a + '</div><div>' + tx(STR.crDays, { d }) + '</div>' : '<div>' + tx(STR.crSplitA, { name: P[0].who, c1: P[0].c }) + '</div><div>' + tx(STR.crSplitB, { place: P[1].who, c2: P[1].c, d }) + '</div>';
    }
    return h + '</div>';
  }
  // 欠帳條：每條寫債主，兩邊都欠疊兩條
  function debtsHtml(B) {
    const out = [], day = G.dayOf(S().t), NB = window.SHL_NPC, FV = window.SHL_FAVOR;
    const a = NB && NB.relCreditInfo && NB.relCreditInfo(B), b = FV && FV.creditInfo && FV.creditInfo(B);
    if (a && a.used) out.push([a, 'npc']); if (b && b.used) out.push([b, 'local']);
    return out.map(([x, k]) => { const d = x.due - day, t = d <= 0 ? tx(k === 'npc' ? STR.debtNpc0 : STR.debtLocal0, { name: x.who, place: x.who, n: x.used }) : tx(k === 'npc' ? STR.debtNpc : STR.debtLocal, { name: x.who, place: x.who, n: x.used, d });
      const poor = S().silver < x.used;
      return '<div class="tw-debt" title="' + (k === 'npc' ? STR.debtHoverNpc : STR.debtHoverLocal) + '" data-testid="trade-debt-' + k + '"><span>' + esc(t) + '</span><button data-a="trade" data-v="repay:' + k + '"' + (poor ? ' disabled title="' + tx(STR.short, { n: x.used - S().silver }) + '"' : '') + '>' + STR.repay + '</button></div>'; }).join('');
  }

  // ---------- 動作（ui.js 的 data-a="trade"） ----------
  function act(v) {
    const [a, x, y] = String(v).split(':');
    if (a === 'close' || a === 'veil') return close();
    if (a === 'buy') addBuy(+x);
    else if (a === 'inc' || a === 'dec') step(x, +y, a === 'inc' ? 1 : -1);
    else if (a === 'clear') { B0 = fresh(bid()); armed = false; }
    else if (a === 'deal') return deal();
    else if (a === 'repay') { if (x === 'npc') { if (window.SHL_NPC && window.SHL_NPC.relAct) window.SHL_NPC.relAct('repay'); } else if (window.SHL_FAVOR) { window.SHL_FAVOR.repay(); G._k.commit(); } return; }
    G._k.emit();
  }
  // 行囊格：視窗開著時點＝放進賣出區（回 true＝已處理）
  function pack(i) { if (!isOn(S())) return false; addSell(i); G._k.emit(); return true; }
  function packHint(it) { if (!isOn(S())) return null; const w = why(it); return w ? w.join('・') : STR.packHint; }
  function packMark(it) { return isOn(S()) && G.sellWhy(it) === 'nosell'; }   // B20f：40px 行囊格改用 ⊘
  // hover 卡：只換卡片那一塊
  document.addEventListener('pointerover', (e) => {
    const t = e.target.closest && e.target.closest('[data-h],[data-testid^="pack-"]'); if (!t || !isOn(S())) return;
    const h = t.getAttribute('data-h'), tid = t.getAttribute('data-testid') || '';
    const nv = h ? { side: 'buy', i: +h.split(':')[1] } : /^pack-\d+$/.test(tid) ? { side: 'sell', slot: +tid.slice(5) } : null;
    if (!nv || JSON.stringify(nv) === JSON.stringify(hov)) return; hov = nv;
    const m = document.querySelector('[data-testid=trade-mid]'); if (m && U0) m.innerHTML = cardHtml(U0);
  });
  // Esc：B23（比 ui.js 的 Esc 先接）
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOn(S())) { e.preventDefault(); e.stopImmediatePropagation(); close(); } }, true);
  let U0 = null;
  return { open, close, act, pack, packHint, packMark, has, html: (s, U) => { U0 = U; return html(s, U); }, isOn, STR,
    _t: { basket: () => JSON.parse(JSON.stringify(basket())), addBuy, addSell, check, armed: () => armed, last: () => last, reset: () => { B0 = null; armed = false; askT = 0; last = ''; } } };
})();
