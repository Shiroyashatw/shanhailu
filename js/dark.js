/* 《山海錄》暗路的共用引擎（DEV-DARK-a；依據 docs/specs/SPEC-DARK.md 第 3、5、7、9 節）
 * 黑買主登記表（D.DARK.BUY ＋ 各行會 buyers 裡帶 at 的那幾筆）、固定黑價、每日收量、成交後的善惡／同行檢舉／流向帳；
 * 流向帳的衰減與世界後果的共用掛點（匪勢目標偏移、獸潮守方、扒手機率、鎮衙加派）；落款追查；記仇的存檔；第 9 節的兩個鉤子（hes、tip）。
 * 資料在 js/dark_data.js。black.js 的 buysHere／capQty／beforeSell／afterSell 先問這裡；除名在 js/route.js 的 breakRule。
 * 擲骰一律世界擲骰（K.wrnd），不吃 S.rng。
 *
 * 存檔：S.dark（第一次有暗事才建立；沒做暗事的人存檔不變）
 *   flow { arms: [{ w, day, k, name, sign, rule }], heal: [同], mh, rj, dc, yh, gu, core, jigu, live, si, jun: 件數, tip: 到第幾日, fake {}, track {} }
 *   cap { 買主 id: { wday, n } }；gang、gangUntil；watch { 鎮: 到第幾日 }；grudge { 行會: 到第幾日 }；intro { heshou: true }；first { 帳: true }；tideAt 正在算的獸潮
 * 給各包用的：match、price、capLeft、sold、add、n、first、trace、reg（重建登記表）
 */
'use strict';

window.SHL_DARK = (function () {
  const G = window.SHL, D = window.SHL_DATA, TM = window.SHL_TIME;
  if (!G || !D.DARK || !window.SHL_BLACK) return null;
  const K = G._k, C = D.DARK, STR = D.DARK_STR;
  const LAW = () => window.SHL_LAW, RT = () => window.SHL_ROUTE, BK = () => window.SHL_BLACK;
  const tx = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] !== undefined ? v[k] : m));
  const r2 = (x) => Math.round(x * 100) / 100;
  const S = () => K.S;
  const day = () => K.dayOf(S().t);
  const wday = () => TM.wdayOf(S().t);

  // ================= 存檔欄位：讀用預設、寫才建立 =================
  function blank() { const f = {}; Object.keys(C.FLOW).forEach((k) => { f[k] = C.FLOW[k].list ? [] : C.FLOW[k].days ? -1 : 0; }); f.fake = {}; f.track = {}; return { flow: f, cap: {}, gang: 0, gangUntil: -1, watch: {}, grudge: {}, intro: {}, first: {}, tideAt: null }; }
  const EMPTY = blank();
  function X(write) {
    const s = S(); if (!s) return EMPTY;
    if (!s.dark) { if (!write) return EMPTY; s.dark = blank(); }
    return s.dark;
  }
  // 帳的件數：list 帳是每筆 w 的合計；tip 是「還在不在期限內」
  function n(key) {
    const v = X().flow[key];
    if (Array.isArray(v)) return r2(v.reduce((a, e) => a + e.w, 0));
    if (C.FLOW[key] && C.FLOW[key].days) return v >= day() ? 1 : 0;
    return v || 0;
  }
  function add(key, w, entry) {
    const f = X(true).flow, F = C.FLOW[key] || {};
    if (F.list) f[key].push(Object.assign({ w, day: day() }, entry || {}));
    else if (F.days) f[key] = day() + F.days - 1;
    else f[key] = r2((f[key] || 0) + w);
  }
  // 每一本帳第一次生效：日誌一句，記進世間誌（SPEC-ROUTE 3.9 第 3 條）
  function first(key, text) {
    const x = X(true); if (x.first[key]) return false;
    x.first[key] = true; K.log(text, 'bad');
    const E = window.SHL_EVT; if (E && E.X) { const h = E.X().hist; h.push({ day: day(), key: 'dark:' + key, town: null, result: 'dark', line: text }); if (h.length > 40) h.shift(); }
    return true;
  }

  // ================= 黑買主登記表（3.1） =================
  let REG = null;
  function reg(rebuild) {
    if (REG && !rebuild) return REG;
    REG = C.BUY.map((b, i) => Object.assign({ id: b.id || b.at + '#' + i }, b));
    Object.keys(D.ROUTES || {}).forEach((f) => {
      const bu = D.ROUTES[f].buyers || {};
      Object.keys(bu).forEach((key) => (bu[key] || []).forEach((b, i) => {
        if (!b.at || b.pending) return;
        REG.push(Object.assign({ id: b.id || f + ':' + key + '#' + i, f, k: key === 'eq' || D.ITEMS[key] ? key : undefined }, b));
      }));
    });
    return REG;
  }
  const markOf = (it) => G.markOf(it);
  function keyOf(b, it) { return b.byRid ? it.m && it.m.rid : it.k; }
  function takes(b, it) {
    if (b.k && it.k !== b.k) return false;
    if (b.items && !b.items.includes(keyOf(b, it))) return false;
    const sg = it.k === 'eq' ? it.eq.sign : it.m && it.m.sign;
    if (b.unsignedOnly && sg && sg.mark) return false;
    if (b.unmarked && markOf(it)) return false; // DEV-DARK-c：帶記號的贓物照舊走 black.js 的渠道
    if (b.intro && !S().known[b.intro]) return false; // DEV-WILD-a：要有人引薦才收（js/wild.js 補上 intro）
    const t = b.take || 'any';
    if (t === 'ownArms') return it.k === 'eq' && (!!(sg && sg.f === 'honglu') || !!markOf(it)); // 店裡買的乾淨兵甲不收（8.4）
    if (t === 'ownBrew') return !!it.m;
    if (t.indexOf('marked:') === 0) { const mk = markOf(it), [, o, c] = t.split(':'); return !!mk && mk.o === o && (!c || mk.c === c); } // 'marked:o:c'：再看原罪（DEV-DARK-e：只收拆箱的軍需）
    return true;
  }
  function needOk(nd) {
    if (!nd) return true;
    if (nd.any && !nd.any.some(needOk)) return false;
    if (nd.blackRep !== undefined && BK().X().rep < nd.blackRep) return false;
    if (nd.carry && !S().pack.some((it) => it && (nd.carry.includes(it.k) || (it.m && nd.carry.includes(it.m.rid))))) return false;
    if (nd.rank && !(RT() && RT().rankOf(nd.rank[0]) >= nd.rank[1])) return false;
    return true;
  }
  // 這棟建築的哪一筆黑買主收這件貨（null＝照舊走 black.js 的渠道）
  // noNeed：成交之後（貨已經離手，「身上帶著」的條件看不到了）
  function match(B, it, noNeed) {
    const bid = S().townTab; if (!B || !bid || !it || S().scene !== 'town') return null;
    return reg().find((b) => b.at === bid && takes(b, it) && (noNeed || needOk(b.need))) || null;
  }
  function baseOf(b, it) {
    if (b.base === 'duyin') return (D.PRICES.duyin[it.k] || 0) * K.priceBonus();
    const v = BK().baseVal(Object.assign({}, it, { n: 1 }));
    return it.k === 'eq' ? v : v * 1.15; // 藥鋪、鐵鋪收料 ×1.15；兵甲照原價
  }
  // 一件的黑價：固定價照議價加成；倍率照基準；匪勢夠高再乘 demand
  function price(b, it) {
    let p = b.price !== undefined ? (typeof b.price === 'object' ? b.price[keyOf(b, it)] || 0 : b.price) * K.priceBonus() : baseOf(b, it) * (b.mult || 1);
    const R = S().world.region;
    if (b.demand && b.demand.B && R && R.B >= b.demand.B[0]) p *= b.demand.B[1];
    return Math.max(1, Math.floor(p));
  }
  // 每日收量（3.2）：黑市日（wday）換日歸零
  function capLeft(b) { if (!b.cap) return Infinity; const c = X().cap[b.id]; return c && c.wday === wday() ? Math.max(0, b.cap - c.n) : b.cap; }
  // 成交之後：善惡（一律沒人看見）、收量、同行檢舉（只對該行會成員擲）、流向帳
  function sold(b, it, cnt) {
    const x = X(true), L = LAW(), mk = markOf(it), wd = wday();
    const c = x.cap[b.id] && x.cap[b.id].wday === wd ? x.cap[b.id] : (x.cap[b.id] = { wday: wd, n: 0 });
    c.n += cnt;
    if (L) L.act(b.deed || 'fence_sell', { seen: false, mark: mk ? mk.o : undefined });
    const fk = b.flow && (typeof b.flow === 'object' ? b.flow[keyOf(b, it)] : b.flow);
    if (fk) {
      const per = b.flowW || 1;
      if ((C.FLOW[fk] || {}).list) {
        const sg = it.k === 'eq' ? it.eq.sign : it.m && it.m.sign;
        for (let i = 0; i < cnt; i++) add(fk, per, { k: it.k, name: G.itemName(Object.assign({}, it, { n: 1 })), sign: sg && sg.mark ? sg : null, rule: b.rule || null, eq: it.k === 'eq' ? it.eq : undefined }); // DEV-DARK-c：eq 留著，劫匪帶著它出現、打贏掉回來（7.2）
      } else add(fk, per * cnt);
    }
    if (b.onSold) b.onSold(it, cnt); // 買主自己的後果（DEV-DARK-e 官單）
    if (b.rule && b.eye && RT() && RT().rankOf(b.rule[0]) >= 0 && K.wrnd('dark-eye:' + b.id, wd, c.n) < b.eye) RT().breakRule(b.rule[0], b.rule[1], 'eye');
  }

  // ================= 流向帳的衰減（7.2）：time.newDay =================
  // shortcut: 「每 N 日去掉一件」用 day % N 判，第一次衰減落在加進來後 1–N 日之間；要精確再改成每筆記自己的日子
  TM.on('time.newDay', (e) => {
    const s = S(); if (!s || !s.dark) return;
    const f = s.dark.flow, d = e.day;
    Object.keys(C.FLOW).forEach((k) => {
      const F = C.FLOW[k];
      if (F.decay && d % F.decay === 0) { if (F.list) f[k].shift(); else f[k] = Math.max(0, r2(f[k] - 1)); }
      if (typeof F.reset === 'number' && d % F.reset === 0) f[k] = 0;
    });
    ['fake', 'track'].forEach((k) => Object.keys(f[k]).forEach((p) => { if (f[k][p] < d) delete f[k][p]; }));
    // 獸潮結束歸 0：記下正在算的那一次獸潮，它不在了就清
    const td = s.world.tide, cur = td ? td.start : null;
    if (s.dark.tideAt !== null && s.dark.tideAt !== cur) Object.keys(C.FLOW).forEach((k) => { if (C.FLOW[k].reset === 'tideEnd') f[k] = 0; });
    s.dark.tideAt = cur;
  });

  // ================= 世界後果的共用掛點 =================
  // 匪勢目標（offHooks 的 B，總和照 OFF_CAP.B 封頂；D-3）
  const DY = window.SHL_DYN;
  if (DY && DY.offHooks) DY.offHooks.push((d, addOff) => {
    const s = S(); if (!s || !s.dark) return;
    const O = C.OFF; let b = Math.min(O.armsCap, O.armsPer * n('arms'));
    if (n('heal') >= O.healN) b += O.healB;
    if (n('tip')) b += O.tipB;
    if (b) addOff({ B: b });
  });
  // 獸潮守方：內丹（core）−0.05／顆，上限 −0.15（D-5）
  TM.mod('tide.def', () => (S() && S().dark ? -Math.min(C.CORE_DEF.cap, C.CORE_DEF.per * n('core')) : 0));
  // 扒手：蒙汗藥（mh）×(1 + 0.15 × 份數)，上限 ×2
  TM.mod('law.pickP', (c) => (S() && S().dark && C.PICK.towns.includes(c.town) ? Math.min(C.PICK.cap, 1 + C.PICK.per * n('mh')) : 1));
  // 鎮衙加派：發現率 +0.1（watch 由 DEV-DARK-b 寫）
  TM.mod('law.detect', (c) => { const s = S(), w = s && s.dark && s.dark.watch[c.loc]; return w >= day() ? C.WATCH : 0; });
  // 記仇（5.3 的存檔；遇敵由 DEV-DARK-d 接）
  TM.on('route.rule', (e) => { if (e.expelled && e.punish && e.punish.grudge) X(true).grudge[e.f] = day() + C.GRUDGE.days; });

  // ================= 落款追查（3.3） =================
  // by：'wipe' 斷路幫據點被端、'gov' 鎮衙清營、'patrol' 剿匪事件巡邏打贏。有落款的貨各擲 0.4，一次最多追到一件
  function trace(by) {
    const s = S(); if (!s || !s.dark) return null;
    const f = s.dark.flow, L = LAW(), d = day();
    const list = [].concat(f.arms.filter((e) => e.sign), f.heal.filter((e) => e.sign));
    let hit = null;
    for (let i = 0; i < list.length; i++) if (K.wrnd('dark-trace:' + by, d, i) < C.TRACE) { hit = list[i]; break; }
    if (hit) {
      ['arms', 'heal'].forEach((k) => { f[k] = f[k].filter((e) => e !== hit); });
      const mk = (D.ROUTES[hit.sign.f] && D.ROUTES[hit.sign.f].mark) || { name: '落款' };
      K.log(tx(STR.traced, { mark: mk.name, what: hit.name }), 'bad');
      if (L) { L.act('aid_bandit', { seen: false }); L.addW('wang', 'aid_bandit', {}); } // 成交時算沒人看見只記一半，補上另一半；王法 +15
      if (hit.rule && RT()) RT().breakRule(hit.rule[0], hit.rule[1], 'trace');
      TM.emit('dark.traced', { by, item: hit });
    }
    if (by === 'wipe') f.arms = [];
    return hit;
  }
  G.onEvent((id, e) => {
    if (id === 'bandit.wiped') trace('wipe');
    else if (id === 'dyn.cleared' && e && e.by === 'gov') trace('gov');
    else if (id === 'dyn.ev.end' && e && e.key === 'fac_patrol_clash' && e.result === 'win') trace('patrol');
  });

  // ================= 第 9 節的兩個鉤子 =================
  // 獸巢事件「助合獸門活捉」：中惡 sell_live、流向 live、山獵盟成員 0.5 被發現（sl_poach）、合獸門的引薦旗標與 pend
  function hes() {
    const L = LAW(), R = RT(), x = X(true);
    if (L) L.act('sell_live', { seen: true, jur: 'none' });
    add('live', 1);
    if (R && R.rankOf('shanlie') >= 0 && K.wrnd('dark-hes', day(), 0) < C.HES_EYE) R.breakRule('shanlie', 'sl_poach', 'seen');
    x.intro.heshou = true;
    if (R) R.hookRep('heshou', 1);
  }
  // 剿匪事件「通風報信」：流向 tip（匪勢目標 +1，3 日）、pend.duanlu（窮奇寨）
  function tip() { add('tip', 1); if (RT()) RT().hookRep('duanlu', 1); }

  return { C, X, n, add, first, reg, match, takes, needOk, price, capLeft, sold, trace, hes, tip };
})();
