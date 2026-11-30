/* 《山海錄》節慶的行動與給的東西（DEV-SEASON-2；依據 docs/specs/SPEC-SEASON.md 第 7.2、8 節）
 * 日期在 js/season_data.js 的 D.SEASON.FEST（併進 D.CAL_EVENTS）；這一檔只有「節慶當天可做的事、給什麼」。
 * 小、中事件照 SPEC-EVT 的分法沿用 DYN 的寫法（SPEC-DYN 10.5）：行動用 DYN.bldActs、加成用 DYN.offHooks、漲價用 DYN.EV.priceFns、
 *   貨架用 DYN.EV.shelfFns、告示用 DYN.bldTexts／tickHooks。不給神力（祭祀點不著）。
 * 存檔：「做過了」的記號放在 S.dyn.x（sf_*；缺了就是沒做過），不升 SCHEMA。擲骰：祭市挑貨用世界擲骰 wrnd；報山、守夜的傳聞是玩家自己的行動，照打聽傳聞用 S.rng。
 * _debug.season(false) 時全部不出現（祭餘、祭市、線香漲價、三場新節慶）。
 * 在 js/dyn_events.js、js/evt.js 之後載入。 */
'use strict';

window.SHL_SEASON_FEST = (function () {
  const G = window.SHL, D = window.SHL_DATA, TM = window.SHL_TIME, DYN = window.SHL_DYN, SE = window.SHL_SEASON;
  if (!G || !G._k || !DYN || !SE || !D.SEASON) return null;
  const K = G._k, C = D.SEASON.FEST_DO, STR = D.SEASON_STR;
  const S = () => K.S, X = () => DYN.X().x, today = () => K.dayOf(S().t), yr = () => TM.yearOf(S().t);
  const tx = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] !== undefined ? v[k] : m));
  const live = (id) => SE.isOn() && !!SE.festSpan(id, S().t);
  const name = (k) => (D.ITEMS[k] ? D.ITEMS[k].name : k);
  const rumorText = () => { const s = DYN.sites().find((y) => y.kind === 'den' && y.known === 0 && DYN.live(y)); const r = s ? DYN.siteRumor(s, K.addRumor) : K.newRumor(D.RUMOR.truth); return r.text; }; // 先講還沒發現的獸巢

  // ================= 十二神祭：祭餘、祭市、線香漲價 =================
  function leftover() {
    if (!SE.isOn()) return '';
    const [k, n] = C.leftover[TM.seasonOf(S().t)]; K.addItem({ k, n });
    return tx(STR.leftover, { item: name(k), n });
  }
  const festDay = (d) => { const F = DYN.festOfDay(d); return F.d15 === d; };
  DYN.EV.priceFns.push((bid, k) => {
    if (k !== 'incense' || !SE.isOn()) return 1;
    const d = today(), F = DYN.festOfDay(d); return d >= F.d15 - C.incense.before && d <= F.d15 ? C.incense.mult : 1;
  });
  DYN.EV.shelfFns.push(() => {
    const st = S(), bid = C.fair.bid, d = today(), base = D.BUILDINGS[bid].stock ? st.shops[bid] : null; // DEV-MAGIC-c：窯神廟平日賣的符與料留著，祭市接在後面
    if (!base) delete st.shops[bid];
    if (!SE.isOn() || !festDay(d)) return;
    const F = D.DYN.KINDS.fair, pool = F.goods.slice(), out = [];
    for (let i = 0; i < F.shop.n && pool.length; i++) { const k = pool.splice(Math.floor(K.wrnd('sf-fair', d, i) * pool.length), 1)[0]; out.push({ it: { k, n: 1 }, price: Math.max(1, Math.round(K.avgPrice(k) * F.shop.sellMult)), stock: 3, rep: null, fair: true }); }
    st.shops[bid] = (base || []).concat(out);
  });

  // ================= 三場新節慶的行動 =================
  const did = (k) => X()['sf_' + k] === yr();
  const mark = (k) => { X()['sf_' + k] = yr(); };
  DYN.bldActs.push((bid) => {
    const out = [], st = S(), T = STR;
    if (bid === 'yj02_0' && live('rit_shanshen')) { // 山神祭（岔口小祠）
      const c = C.shanshen, it = c.offer.find(([k, n]) => K.countItem(k) >= n);
      out.push({ k: 'sf_ss_offer', label: T.rit_shanshen.offer[0], note: did('ss_offer') ? T.rit_shanshen.did : it ? T.rit_shanshen.offer[1] : T.rit_shanshen.none, off: did('ss_offer') || !it, run: () => {
        K.removeItem(it[0], it[1]); K.passTime(c.offerH, { food: 0 }); if (st.dead) return ''; mark('ss_offer');
        DYN.law('alms', { seen: true }); c.gift.forEach(([k, n]) => K.addItem({ k, n })); return tx(T.rit_shanshen.offered, { item: name(it[0]) });
      } });
      out.push({ k: 'sf_ss_tell', label: T.rit_shanshen.tell[0], note: did('ss_tell') ? T.rit_shanshen.did : T.rit_shanshen.tell[1], off: did('ss_tell'), run: () => {
        K.passTime(c.tellH, {}); if (st.dead) return ''; mark('ss_tell');
        window.SHL_ROUTE.hookRep('shanlie', c.rep); return tx(T.rit_shanshen.told, { rumor: rumorText() });
      } });
    }
    if (bid === 'dy_tower' && live('rit_guanqian')) { // 關前祭（渡陰關關樓）
      const c = C.guanqian, g = X().sf_gq && X().sf_gq.d === today() ? X().sf_gq : { d: today(), n: 0 }, left = c.perDay - g.n, have = K.countItem('dogtag');
      out.push({ k: 'sf_gq_give', label: T.rit_guanqian.give[0], note: !left ? T.rit_guanqian.full : have ? tx(T.rit_guanqian.give[1], { pay: c.pay, left }) : T.rit_guanqian.none, off: !left || !have, run: () => {
        const n = Math.min(left, K.countItem('dogtag')); K.removeItem('dogtag', n); g.n += n; X().sf_gq = g; st.silver += n * c.pay;
        for (let i = 0; i < n; i++) DYN.law('return_dogtag', { seen: true });
        return tx(T.rit_guanqian.gave, { n, silver: n * c.pay });
      } });
      out.push({ k: 'sf_gq_watch', label: T.rit_guanqian.watch[0], note: did('gq_watch') ? T.rit_guanqian.did : T.rit_guanqian.watch[1], off: did('gq_watch'), run: () => {
        K.passTime(c.watchH, { exposure: 'outdoor' }); if (st.dead) return ''; mark('gq_watch');
        K.addRep('dawn', c.rep); K.addCorrupt(c.corrupt); return tx(T.rit_guanqian.watched, { rumor: rumorText() });
      } });
    }
    if ((bid === 'hy_inn' || bid === 'dy_inn') && live('fest_newyear')) { // 歲除（兩鎮的客棧）
      const c = C.newyear, sp = SE.festSpan('fest_newyear', st.t), y = TM.yearOf(sp.start), done = (k) => X()['sf_' + k] === y;
      out.push({ k: 'sf_ny_feast', label: T.fest_newyear.feast[0], note: done('ny_feast') ? T.fest_newyear.did : tx(T.fest_newyear.feast[1], { cost: c.feast, food: c.food, h: c.warmH }), off: done('ny_feast') || st.silver < c.feast, run: () => {
        st.silver -= c.feast; X().sf_ny_feast = y; st.food = Math.min(100, st.food + c.food); K.fBuff('f_warm', c.warm, c.warmH * 60); return T.fest_newyear.fed;
      } });
      const eve = st.t < sp.start - D.SEASON.FEST.find((F) => F.id === 'fest_newyear').startMin + 1440; // 冬 30 日當晚
      out.push({ k: 'sf_ny_watch', label: T.fest_newyear.watch[0], note: done('ny_watch') ? T.fest_newyear.did : eve ? T.fest_newyear.watch[1] : T.fest_newyear.late, off: done('ny_watch') || !eve, run: () => {
        const mins = 1440 - TM.minOfDay(st.t); K.passTime(mins / 60, { exposure: 'town', fat: 0 }); if (st.dead) return ''; X().sf_ny_watch = y;
        return T.fest_newyear.watched;
      } });
    }
    return out;
  });
  // 歲除守歲：春 1 日起兩鎮 ΔP* +1 三日（守歲記的是祭開始那年，春 1 日是下一年）
  DYN.offHooks.push((d, add) => {
    if (!SE.isOn()) return; const t = (d - 1) * 1440, c = C.newyear;
    if (TM.seasonOf(t) === 0 && TM.dayOfSeason(t) <= c.days && X().sf_ny_watch === TM.yearOf(t) - 1) ['huiyao', 'duyin'].forEach((town) => add({ town, P: c.P }));
  });
  // 歲除施捨：街上的乞兒、難民
  const ALMS = ['np_aman', 'np_refugee'];
  function streetBtns(npc) {
    if (!ALMS.includes(npc) || !live('fest_newyear')) return '';
    const c = C.newyear, n = almsN();
    return '<button class="btn gold' + (n >= c.almsMax ? ' dis' : '') + '" data-a="season" data-v="alms" data-act="give_coin" data-testid="btn-sf-alms"' + (n >= c.almsMax ? ' disabled' : '') + '>' + STR.fest_newyear.alms[0] + '（' + (n >= c.almsMax ? STR.fest_newyear.almsFull : tx(STR.fest_newyear.alms[1], { cost: c.alms })) + '）</button>';
  }
  function almsN() { const a = X().sf_alms, y = TM.yearOf(SE.festSpan('fest_newyear', S().t).start); return a && a.y === y ? a.n : 0; }
  function alms() {
    const st = S(), c = C.newyear, npc = st.street;
    if (!ALMS.includes(npc) || !live('fest_newyear') || almsN() >= c.almsMax || st.silver < c.alms) return;
    const y = TM.yearOf(SE.festSpan('fest_newyear', st.t).start); st.silver -= c.alms; X().sf_alms = { y, n: almsN() + 1 };
    DYN.law('alms', { seen: true });
    const t = tx(STR.fest_newyear.almsDone, { who: D.NPCS[npc].name }); K.log(t, 'good'); st.say = { npc, text: t }; K.commit();
  }
  function uiAct(v) { if (v === 'alms') alms(); }

  // ================= 告示 =================
  DYN.bldTexts.push((bid) => {
    if (bid === 'yj02_0' && live('rit_shanshen')) return STR.rit_shanshen.notice;
    if (bid === 'dy_tower' && live('rit_guanqian')) return STR.rit_guanqian.notice;
    if ((bid === 'hy_inn' || bid === 'dy_inn') && live('fest_newyear')) return STR.fest_newyear.notice;
    if (bid === C.fair.bid && (S().shops[bid] || []).some((r) => r.fair)) return STR.fairNote;
    return '';
  });
  // 冬第 28 日人在鎮上：預告歲除休市
  DYN.tickHooks.post.push((d) => { const t = (d - 1) * 1440; if (SE.isOn() && TM.seasonOf(t) === 3 && TM.dayOfSeason(t) === 28 && DYN.inTownNow()) K.log(STR.nyWarn, 'bad'); });

  return { leftover, streetBtns, uiAct, alms };
})();
