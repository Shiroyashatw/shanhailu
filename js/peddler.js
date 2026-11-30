/* 《山海錄》流浪商人（DEV-SICK；依據 docs/specs/SPEC-SICK.md v0.1 第 2 節；待定題 3、4 取 ★：兇名 1.8 倍、頻率照本檔）
 * 挑著擔子走野路的小販：不屬於天星商會，誰的生意都做（不看善惡段的拒絕、不看通緝、不報官），只是貴。
 *
 * 有沒有：每個野外地點每天各自決定（世界擲骰 wrnd：種子＋地點＋日；不吃 S.rng、不存檔、讀檔重算相同，照天候的做法）。
 *   時段 05:00–20:00；颶風、紅霧潮來襲與大雪時不出門；裂口、地城、城鎮沒有。到了那個地點才看得到。
 * 貨：一定有、多半有（各 60%）、偶爾有（各 15%、一次最多一樣）也由世界擲骰決定。
 * 價錢：店價 × 1.4（兇名 1.8），不吃議價；收購：灰窯行情的七成（店裡收購價的七成），一天最多 60 兩。
 * 傳聞：茶攤、客棧每天第一次進門時偶爾提一句今天哪裡有挑擔的（Time.on 'bld.enter'；只記日誌）。
 *
 * 存檔欄位 S.ped = { day, got: { '地點|物品': 已買件數 }, paid: 今天已收多少兩的貨, rum: { 鎮: 日 } }：
 *   只記「今天買走了幾件、收了多少」，商人本身不存；換日就清。缺欄位讀檔時以預設補，不升 SCHEMA。
 */
'use strict';

window.SHL_PEDDLER = (function () {
  const G = window.SHL, D = window.SHL_DATA, TM = window.SHL_TIME, SD = window.SHL_SICK_DATA;
  if (!G || !SD) return null;
  const K = G._k, P = SD.PEDDLER;
  const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const IC = window.SHL_ICONS || { has: () => false };
  const ico = (id, g, size) => (id && IC.has(id) ? '<i class="px ic-' + id + '" style="width:' + size + 'px;height:' + size + 'px"></i>' : '<span class="gl">' + esc(g || '') + '</span>');
  // 地點上的站位（避開各地的採集點與營火；取值）
  const POS = { qingwu: [740, 318], chakou: [722, 318], fuzhao: [750, 330], kugu: [80, 96], chishi: [64, 110] };
  const STR = {
    name: '挑擔的貨郎', title: '流浪商人',
    hi: ['「走野路的，總要吃、總要燒。看看？」', '「擔子裡什麼都有一點。價錢嘛，山路難走。」', '「不問來路，不問去處。」'],
    hiX: '「你這張臉……算了，生意照做，只是得多算點。」',
    gone: '他已經挑著擔子走遠了。', none: '擔子裡沒剩什麼了。',
    rumor: '{npc}隨口說：「今天早上有個挑擔的往{loc}去了。」',
    buy: '向貨郎買了{item} ×{n}，{cost} 兩。', sell: '貨郎收了{item} ×{n}，給你 {got} 兩。',
    full: '行囊放不下。', poor: '銀兩不足。', cap: '貨郎擺擺手：「今天收夠了，擔子挑不動。」（一天最多收 {cap} 兩）', no: '貨郎不收這個。',
    head: '貨（價錢已含山路的辛苦）', sellHead: '他也收貨（行情七成，今天還收得下 {left} 兩）',
  };

  // ================= 有沒有（純函式：種子＋地點＋日） =================
  function wildOk(loc) { const N = D.NODES[loc]; return !!(N && N.kind === 'wild' && D.WILDS[loc]); }
  function pOf(loc) { return P.roadLocs.includes(loc) ? P.pRoad : P.pOther; }
  function rolled(loc, d) { return wildOk(loc) && K.wrnd('peddler:' + loc, d, 0) < pOf(loc); }
  function outOk(t) {
    const m = G.minOfDay(t); if (m < P.from || m >= P.to) return false;
    const e = G.wxEventAt(t); if (e && e.phase === 'strike' && P.noEv.includes(e.kind)) return false;
    return !P.noWx.includes(TM.weatherAt(t)); // 全區的天況（不看地點的 wxOverride：大雪不出門）
  }
  function at(loc, t) { if (t === undefined) t = K.S.t; return rolled(loc, K.dayOf(t)) && outOk(t); }
  function here() { const s = K.S; return !!s && s.scene === 'wild' && at(s.loc); }
  function today(t) { if (t === undefined) t = K.S.t; return Object.keys(D.WILDS).filter((loc) => rolled(loc, K.dayOf(t))); }

  // ================= 貨與價錢 =================
  const shopMin = {};
  function shopPrice(k) {
    if (shopMin[k] !== undefined) return shopMin[k];
    let best = null;
    Object.keys(D.BUILDINGS).forEach((bid) => { const B = D.BUILDINGS[bid]; if (B.reg) return; /* DEV-REGION2：只比灰窯原的店 */ [].concat(B.stock || [], B.pool || [], B.fixed || []).forEach((r) => { if (r[0] === k && typeof r[1] === 'number') best = best === null ? r[1] : Math.min(best, r[1]); }); });
    if (best === null && D.PRICES.huiyao[k]) best = Math.round(D.PRICES.huiyao[k] * P.shopMark); // 店裡不賣的：灰窯行情 × 1.8
    return (shopMin[k] = best);
  }
  function mult() { const kr = K.S.karma; return P.karma[(kr && kr.tier) || 'normal'] || P.mark; }
  // 取值：貨郎不吃議價（規格只寫「店價 × 1.4」；S-4 套利掃描看到議價上限 1.4 時，跟他買只有他賣的稀有藥材、進城賣給懸壺社核心會小賺，所以賣價不打議價折扣；收購價照樣吃議價）
  const SM = (k) => (window.SHL_SEASON ? window.SHL_SEASON.priceMult(k, K.S.loc, K.S.t) : 1); // DEV-SEASON：季節市價，買賣同乘
  function price(k) { const b = shopPrice(k); return b ? Math.max(1, Math.round(b * mult() * SM(k))) : 0; }
  function stockOf(loc, d) {
    const u = (tag, i) => K.wrnd('peddler:' + tag + ':' + loc, d, i || 0), out = [];
    P.fixed.forEach(([k, n]) => out.push({ k, n }));
    P.often.rows.forEach(([k, n], i) => { if (u('often', i) < P.often.p) out.push({ k, n }); });
    for (let i = 0; i < P.rare.rows.length; i++) {
      const R = P.rare.rows[i]; if (!(u('rare', i) < P.rare.p)) continue;
      out.push({ k: R.pool[Math.floor(u('pick', i) * R.pool.length)], n: R.n, rare: R.kind }); break; // 一次最多一樣
    }
    return out.filter((r) => D.ITEMS[r.k]);
  }
  function X(write) {
    const s = K.S, d = K.dayOf(s.t), b = { day: d, got: {}, paid: 0, rum: {} };
    if (!s.ped || s.ped.day !== d) { if (!write) return Object.assign(b, s.ped && s.ped.rum ? { rum: s.ped.rum } : {}); s.ped = Object.assign(b, s.ped && s.ped.rum ? { rum: s.ped.rum } : {}); }
    return s.ped;
  }
  function rows(loc) {
    loc = loc || K.S.loc; const g = X().got;
    return stockOf(loc, K.dayOf(K.S.t)).map((r) => ({ k: r.k, n: Math.max(0, r.n - (g[loc + '|' + r.k] || 0)), rare: r.rare || null, price: price(r.k) })).filter((r) => r.n > 0 && r.price > 0);
  }
  // 收購：兩鎮行情較低的那個 × 品級 × 議價 × 七成（成品：照圖譜的名藥看行情、無名藥看效果估價並打七成；裝備照估價）
  // 取值：規格寫「店裡收購價的七成」，貨郎在野外沒有「當地」；取兩鎮較低的行情，免得渡陰便宜的山藥、燻肉買來轉賣給他（S-4 套利掃描）
  function sellPrice(it) {
    if (!it) return 0;
    const bonus = K.priceBonus(), BK = window.SHL_BLACK, mul = BK && BK.dirty(it) ? BK.C.CH.peddler : P.buyMul; // DEV-BLACK（Q6 甲）：贓物與暗藥照黑攤 0.50 收
    if (it.k === 'eq') return Math.max(1, Math.floor(G.eqValue(it.eq) * 0.6 * bonus * mul));
    const I = D.ITEMS[it.k]; if (!I || I.type === 'quest') return 0;
    const ph = D.PRICES.huiyao[it.k], pd = D.PRICES.duyin[it.k];
    let p = ph && pd ? Math.min(ph, pd) : ph || pd;
    if (it.m) { const N = G.Craft.K(it.m.sk).N; p = (it.m.named && p ? p : it.m.val) * D.RARITY[G.gradeOf(it)].mult * (it.m.named ? 1 : N.freePrice); }
    else if (it.q && it.q !== 'white' && p) p *= D.RARITY[it.q].mult;
    return p ? Math.max(1, Math.floor(p * bonus * mul * SM(it))) : 0;
  }
  function capLeft() { return Math.max(0, P.buyCap - X().paid); }

  // ================= 買賣 =================
  function buy(i, n) {
    const s = K.S; if (!here() || s.dead || s.combat) return false;
    const r = rows()[i]; if (!r) return false;
    n = Math.max(1, Math.min(n || 1, r.n));
    const it = { k: r.k, n }; if (D.ITEMS[r.k].grade) it.q = D.ITEMS[r.k].grade;
    const cost = r.price * n;
    if (s.silver < cost) { K.log(STR.poor, 'bad'); K.emit(); return false; }
    if (!K.canAdd(it)) { K.log(STR.full, 'bad'); K.emit(); return false; }
    s.silver -= cost; K.addItem(it);
    const x = X(true), key = s.loc + '|' + r.k; x.got[key] = (x.got[key] || 0) + n;
    K.gainProf('yi', clamp(1 + cost / 12, 1, 6));
    K.log(tx(STR.buy, { item: D.ITEMS[r.k].name, n, cost }));
    TM.emit('peddler.buy', { k: r.k, n, cost, loc: s.loc });
    K.commit(); return true;
  }
  function sell(slot, n) {
    const s = K.S; if (!here() || s.dead || s.combat) return false;
    const it = s.pack[slot]; if (!it) return false;
    const p = sellPrice(it); if (!p) { K.log(STR.no, 'bad'); K.emit(); return false; }
    n = it.k === 'eq' ? 1 : Math.max(1, Math.min(n || 1, it.n));
    const left = capLeft(); n = Math.min(n, Math.floor(left / p));
    if (n < 1) { K.log(tx(STR.cap, { cap: P.buyCap }), 'bad'); K.emit(); return false; }
    const got = p * n, name = G.itemName(Object.assign({}, it, { n: 1 }));
    if (it.k === 'eq') s.pack[slot] = null; else { it.n -= n; if (it.n <= 0) s.pack[slot] = null; }
    s.silver += got; s.stats.maxSilver = Math.max(s.stats.maxSilver || 0, s.silver);
    X(true).paid += got;
    K.gainProf('yi', clamp(1 + got / 12, 1, 6));
    K.log(tx(STR.sell, { item: name, n, got }));
    if (window.SHL_BLACK) window.SHL_BLACK.peddlerSold(it); // DEV-BLACK：賣贓（沒人看見）
    TM.emit('peddler.sell', { k: it.k, n, got, loc: s.loc });
    K.commit(); return true;
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const tx = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] !== undefined ? v[k] : m));

  // ================= 傳聞：茶攤、客棧偶爾提到 =================
  TM.on('bld.enter', (e) => {
    const s = K.S; if (!s || s.dead || !e) return;
    const B = D.BUILDINGS[e.bid]; if (!B || !P.rumor.at.includes(B.type)) return;
    const d = K.dayOf(s.t), x = X(); if ((x.rum || {})[B.place] === d) return;
    X(true).rum[B.place] = d;
    if (!(K.wrnd('peddler:rumor:' + B.place, d, 0) < P.rumor.p)) return;
    const locs = today(); if (!locs.length) return;
    const loc = locs[Math.floor(K.wrnd('peddler:rumorLoc:' + B.place, d, 0) * locs.length)];
    K.log(tx(STR.rumor, { npc: (D.NPCS[B.npc] || { name: B.name }).name, loc: D.NODES[loc].name }));
  });

  // ================= 畫面 =================
  function wildHtml(S0) {
    if (!here()) return '';
    const p = POS[S0.loc] || [700, 320];
    return '<div class="fig pdfig" data-a="ped" data-v="open" data-testid="peddler" title="' + esc(STR.name + '：' + STR.title + '。誰的生意都做，只是貴。') + '" style="left:' + (p[0] - 16) + 'px;top:' + (p[1] - 32) + 'px">' + ico('fig_peddler', '貨', 32) + '<span>' + STR.name + '</span></div>';
  }
  function hi() { const kr = K.S.karma; if (kr && kr.tier === 'xiong') return STR.hiX; return STR.hi[Math.floor(K.wrnd('peddler:hi', K.dayOf(K.S.t), 0) * STR.hi.length)]; }
  function overlayHtml(S0) {
    let h = '<h2>' + STR.name + '<span class="sub">・' + STR.title + '</span></h2>';
    if (!here()) return h + '<p class="sub" data-testid="peddler-gone">' + STR.gone + '</p>';
    const m = mult();
    h += '<div class="pdhead"><div class="pdface">' + ico('np_peddler', '貨', 72) + '</div><div class="pdsay" data-testid="peddler-say">' + esc(hi()) + '<span class="sub">店價 ×' + m + (m > P.mark ? '（看你的名聲多算）' : '') + '・不問善惡、不報官</span></div></div>';
    h += '<div class="ttl pdttl">' + STR.head + '</div><div class="pdgrid" data-testid="peddler-goods">';
    const R = rows();
    if (!R.length) h += '<p class="sub">' + STR.none + '</p>';
    R.forEach((r, i) => {
      const I = D.ITEMS[r.k];
      h += '<div class="pdrow' + (r.rare ? ' rare' : '') + '" data-testid="peddler-row-' + i + '">' + ico(I.ic || r.k, I.g, 24) + '<span class="pdn"><b>' + esc(I.name) + '</b><span>剩 ' + r.n + '・' + r.price + ' 兩</span></span><button class="btn gold" data-a="ped" data-v="buy:' + i + '" data-testid="peddler-buy-' + i + '"' + (K.S.silver < r.price ? ' disabled' : '') + '>買</button></div>';
    });
    h += '</div>';
    const left = capLeft();
    h += '<div class="ttl pdttl">' + tx(STR.sellHead, { left }) + '</div><div class="pdgrid sell" data-testid="peddler-sell">';
    let any = 0;
    K.S.pack.forEach((it, i) => {
      if (!it) return; const p = sellPrice(it); if (!p) return; any++;
      h += '<div class="pdrow" data-testid="peddler-sellrow-' + i + '">' + ico(G.itemIcon(it), G.itemGlyph(it), 24) + '<span class="pdn"><b>' + esc(G.itemName(Object.assign({}, it, { n: 1 }))) + (it.k !== 'eq' && it.n > 1 ? ' ×' + it.n : '') + '</b><span>' + p + ' 兩／個</span></span><button class="btn" data-a="ped" data-v="sell:' + i + '" data-testid="peddler-sell-' + i + '"' + (left < p ? ' disabled' : '') + '>賣</button></div>';
    });
    if (!any) h += '<p class="sub">行囊裡沒有他收的東西。</p>';
    return h + '</div>';
  }
  function uiAct(v) {
    const [a, b] = String(v).split(':');
    if (a === 'open') { if (!here()) return false; K.S.overlay = 'peddler'; return K.emit(); }
    if (a === 'buy') return buy(+b, 1);
    if (a === 'sell') return sell(+b, 1);
    return false;
  }

  return { at, here, today, rolled, outOk, stockOf, rows, price, shopPrice, mult, sellPrice, capLeft, buy, sell, wildHtml, overlayHtml, uiAct, POS, STR };
})();
