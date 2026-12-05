/* 《山海錄》黑市與壞事（DEV-BLACK；依據 docs/specs/SPEC-BLACK.md，規則本體在 SPEC-03 DEV-09、SPEC-02 5.2 與第 7 節、SPEC-FAC 2.6）
 * 記號與違禁、收贓渠道、洗貨、黑水聲望、渡陰關關稅與稅卡查記號、鬼市突查、引薦、暗路、後巷；
 * 偷竊、玩家主動劫道（埋伏）、蒙汗藥（偷竊、劫道、押解途中）、暗買主、懸壺社社規、黑水追殺值的按鈕、揭發鬼市、贓軍牌歸還。
 * 資料在 js/black_data.js（D.BLACK、D.BLACK_STR，以及補進 D.SITES、D.LAW 的部分）。
 * game.js 只在幾個掛點呼叫這裡（_attachBlack）；善惡與通緝一律走 SHL_LAW（act、openCheck、addW）。
 *
 * 存檔：S.black（缺欄位以預設補，不寫舊檔遷移）
 *   rep 黑水聲望（只增不減）；known { stall, guishi, yanlu }；stats { deals 黑攤＋鹽驢棚成交次數, stall 黑攤成交次數, fenceDay, fenceValueToday }
 *   wash [{ it, readyDay, expire, fee }]；recvDay 已結算聲望的 wday；raidDay 今天判過突查的 wday；exposeUntil 揭發後突查 ×2 到哪個 wday
 *   stole { 'f:'＋人的鍵: wday }（DEV-FOLK：每人每天一次，只留當天的；舊存檔的 street:鎮 不再用）；aidDay 最近一次資匪的日（除名拒賣改記在 S.ident.hist[f].ban，DEV-DARK-a）
 */
'use strict';

window.SHL_BLACK = (function () {
  const G = window.SHL, D = window.SHL_DATA, TM = window.SHL_TIME, SITES = window.SHL_SITES;
  if (!G || !D.BLACK || !SITES || !D.NODES.houxiang) return null;
  const K = G._k, C = D.BLACK, STR = D.BLACK_STR, LD = D.LAW;
  const LAW = () => window.SHL_LAW, CR = window.SHL_CRAFT, GV = () => window.SHL_GRAVE; // GV：DEV-GRAVE 沼地渡口
  const DK = () => window.SHL_DARK; // DEV-DARK-a：黑買主登記表、每日收量、流向帳（js/dark.js）
  const FK = () => window.SHL_ROUTE && window.SHL_ROUTE.heal && window.SHL_ROUTE.heal.fake; // DEV-DARK-b：摻水假藥的賣出判定（js/route_heal.js）
  const tx = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] !== undefined ? v[k] : m));
  const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const pct = (p) => Math.round(p * 100 + 1e-9);
  const S = () => K.S;
  const wday = () => TM.wdayOf(S().t);
  const day = () => K.dayOf(S().t);

  // ================= 載入時：暗路 6 條邊、黑攤行情 =================
  // 野徑、dark：解鎖前兩端的暗路點都是 hidden（G.known 不認），地圖不畫、尋路不走；一條暗路的三段照一條野徑算段數（ww 20×3＝60）
  Object.keys(C.DARK).forEach((k) => C.DARK[k].forEach(([a, b, h]) => { if (D.NODES[a] && D.NODES[b]) D.EDGES.push({ a, b, h, dark: k, orig: 'anlu:' + k, ww: 20 }); }));
  ['heitan', 'yanlupeng', 'shoupai'].forEach((id) => { D.NODES[id].price = 'duyin'; }); // 黑攤、鹽驢棚、收牌攤的貨都銷往渡陰關，行情照渡陰關（SPEC-03 9.1 的黑攤 27＝55×0.50）
  // 可以埋伏的地點：插在官道或野徑中間的模板地點（關口除外），以及暗路上兩個只是經過的點
  const AMB = {};
  Object.keys(SITES.INFO).forEach((id) => {
    const I = SITES.INFO[id]; if (!I.segs || (D.SITES[I.pt] || {}).toll) return;
    const g = I.segs.find((e) => e.a === id || e.b === id); AMB[id] = { road: g && g.road ? [g.a, g.b] : null };
  });
  C.AMBUSH_EXTRA.forEach((id) => { if (D.NODES[id]) AMB[id] = { road: null }; });

  // ================= 存檔欄位 =================
  function X() {
    const s = S();
    if (!s.black || typeof s.black !== 'object') s.black = {};
    const b = s.black, d = { rep: 0, known: { stall: false, guishi: false, yanlu: false }, stats: { deals: 0, stall: 0, fenceDay: -1, fenceValueToday: 0 }, wash: [], recvDay: -1, raidDay: -1, exposeUntil: -1, stole: {}, aidDay: -99 };
    Object.keys(d).forEach((k) => { if (b[k] === undefined) b[k] = d[k]; });
    return b;
  }

  // ================= 記號、違禁、暗藥 =================
  const markOf = (it) => G.markOf(it);
  const dirty = (it) => !!markOf(it) || isDark(it);
  let DARK_RIDS = null;
  function isDark(it) {
    if (!it || !it.m || !it.m.rid) return false;
    if (!DARK_RIDS) DARK_RIDS = CR.K('yao').recipes.filter((r) => r.dark).map((r) => r.id);
    return DARK_RIDS.includes(it.m.rid);
  }
  const isContra = (it) => !!it && it.k !== 'eq' && LD.CONTRA.includes(it.k) && !it.mark;
  // SPEC-BLACK 第 3 節 cargo(S)：q_excess＝粗鹽＋生鐵合計超過 16 的件數；n_mark＝有記號未洗的件數。稅卡、突查、暗路過路費共用
  // DEV-DARK-a（SPEC-DARK 3.3）：行囊裡沒裝備、不落款的自製兵器超過 2 件時，多的件數算進 q（私械）
  function cargo() {
    let q = 0, n = 0, arms = 0; const origs = [];
    S().pack.forEach((it) => {
      if (!it) return;
      if (isContra(it)) q += it.n;
      const mk = markOf(it); if (mk) { n += it.k === 'eq' ? 1 : it.n; origs.push(mk); }
      if (it.k === 'eq' && it.eq.sign && it.eq.sign.f && !it.eq.sign.mark && K.eqBase(it.eq).slot === 'main') arms++;
    });
    q += Math.max(0, arms - 2);
    return { q, q_excess: Math.max(0, q - LD.Q_FREE), n_mark: n, marks: origs };
  }
  // 新的記號物：o＝原主，c＝原罪（steal／rob，被原主認出時追溯）
  function mkItem(k, n, o, c) {
    const mark = { o, day: wday(), c: c || 'rob' };
    if (D.BASES[k]) { const it = K.newEq(k); it.eq.mark = mark; return it; }
    return { k, n: n || 1, mark };
  }
  // 天星貨：鹽、茶、藥水、山藥中抽（件數照原本的事件）
  function loot(o, n, c) { const out = []; for (let i = 0; i < (n || 1); i++) out.push(mkItem(o === 'guan' ? K.pick(C.AMBUSH.guan) : K.pick(C.STAR_GOODS), 1, o, c)); return out; }
  function countMark(o) { let n = 0; S().pack.forEach((it) => { const mk = markOf(it); if (mk && mk.o === o) n += it.k === 'eq' ? 1 : it.n; }); return n; }
  function takeMark(o) { const s = S(); let n = 0; s.pack.forEach((it, i) => { const mk = markOf(it); if (mk && mk.o === o) { n += it.k === 'eq' ? 1 : it.n; s.pack[i] = null; } }); return n; }
  // 查扣：超量時「全部違禁品」一起沒收（SPEC-03 3.4；記號物由 law.js confiscate 收）
  function seizeContra() { const s = S(); if (!cargo().q_excess) return 0; let n = 0; s.pack.forEach((it, i) => { if (isContra(it)) { s.pack[i] = null; n++; } }); return n; }
  function seizeAll() { const s = S(); seizeContra(); s.pack.forEach((it, i) => { if (markOf(it)) s.pack[i] = null; }); }
  // 原價（m＝1 時的賣價；SPEC-03 3.3 聲望結算、洗貨費用）
  function baseVal(it) {
    const bonus = K.priceBonus();
    if (it.k === 'eq') return Math.max(1, Math.floor(G.eqValue(it.eq) * 0.6 * bonus));
    let p = K.priceTable()[it.k];
    if (it.m) { const N = CR.K(it.m.sk).N; p = (it.m.named && p ? p : it.m.val) * D.RARITY[G.gradeOf(it)].mult * (it.m.named ? 1 : N.freePrice); }
    else if (it.q && it.q !== 'white' && p) p *= D.RARITY[it.q].mult;
    return p ? Math.max(1, Math.floor(p * bonus)) : 0;
  }
  const drugIdx = () => S().pack.findIndex((it) => it && it.m && it.m.rid === 'r_mh' && it.n > 0);
  const drugN = () => S().pack.reduce((a, it) => a + (it && it.m && it.m.rid === 'r_mh' ? it.n : 0), 0);
  function takeDrug() { const i = drugIdx(); if (i < 0) return false; const it = S().pack[i]; it.n--; if (it.n <= 0) S().pack[i] = null; return true; }

  // ================= 黑水聲望（3.3）與追殺值 =================
  function tierOf() { const x = X(); if (LAW() && LAW().renluTouched()) return 0; return x.rep >= C.TIERS[2].min ? 2 : x.rep >= C.TIERS[1].min ? 1 : 0; } // DEV-EVIL-a：碰過人口（renluTouched）
  const T = () => C.TIERS[tierOf()];
  const H = () => (S().hostility && S().hostility.black) || 0;
  function fenceAdd(v) {
    const x = X(), wd = wday();
    if (x.stats.fenceDay !== wd) { settle(); x.stats.fenceDay = wd; x.stats.fenceValueToday = 0; }
    x.stats.fenceValueToday += v;
  }
  // 每個黑市日只結一次：rep += min(3, floor(當日鬼市成交原價合計 / 12))
  function settle() {
    const x = X(), d = x.stats.fenceDay; if (d < 0 || x.recvDay >= d) return 0;
    x.recvDay = d;
    const add = Math.min(C.REP_MAX_DAY, Math.floor(x.stats.fenceValueToday / C.REP_DIV));
    if (add > 0) { x.rep += add; K.log('黑水盟記下你的帳：黑水聲望 +' + add + '（' + x.rep + '）。', 'good'); }
    return add;
  }
  TM.on('time.phase', (e) => {
    const s = S(); if (!s || e.to !== 'dawn' || !s.black) return;
    const x = X(); settle();
    const wd = TM.wdayOf(e.t);
    x.wash = x.wash.filter((w) => { if (wd > w.expire) { K.log(tx(STR.washLost, { what: G.itemName(w.it) }), 'bad'); return false; } return true; });
  });

  // ================= 引薦（3.5） =================
  function unlockYanlu() {
    const x = X(); if (x.known.yanlu) return false;
    x.known.yanlu = true;
    Object.keys(C.DARK_NODES).forEach((k) => C.DARK_NODES[k].forEach((id) => { S().known[id] = true; })); // 軍牌路照 SPEC-03 跟私鹽道同一個條件
    K.log(STR.unlockYanlu, 'good');
    if (window.SHL_GUIDE) window.SHL_GUIDE.hear('shang_salt', S().townTab === 'dy_inn' ? 'rumor:np_ge' : 'visit:bld:heitan_0'); // DEV-GUIDE-c：口信記成門路（攤主遞的話，或酒肆打聽來的）
    return true;
  }
  function checkUnlock() {
    const x = X();
    if (x.stats.stall >= 1) unlockYanlu();
    if (!x.known.guishi && x.stats.deals >= 2) { x.known.guishi = true; K.log(STR.unlockGuishi, 'good'); }
    if (x.known.guishi && window.SHL_GUIDE) window.SHL_GUIDE.hear('an_guishi', 'visit:有人'); // DEV-GUIDE-c：「有人塞給你一句口信」記成門路（聽說過就不重記）
  }

  // ================= 收贓渠道（buysHere 的倍率；null＝照舊） =================
  const APO = C.DRUG.apoth;
  function buysHere(B, it) {
    const db = DK() && DK().match(B, it); if (db) return 1; // DEV-DARK-a：登記表的黑買主先問（價錢由 darkPrice 給）
    const mk = markOf(it), bid = S().townTab, dark = isDark(it);
    if (B.black) {
      const ex = cargo().q_excess;
      switch (B.black) {
        case 'stall': if (mk) return C.CH.stall; if (isContra(it) && ex) return C.CH.stall; if (!it.m && C.DRUG.stallItems.includes(it.k)) return APO * C.DRUG.stall; return 0;
        case 'guishi': {
          if (H() > 0) return 0;
          const c = T().c + TM.modAdd('black.cut', {}); // DEV-EVIL-HS：黑水成員抽成少兩分
          if (mk) return C.CH.guishiA * (1 - c);
          if (isContra(it) && ex) return C.CH.guishiContraA * (1 - c);
          if (dark) return APO * C.DRUG.guishi;
          return 0;
        }
        case 'yanlu': return it.k === 'salt' && !mk && ex ? C.CH.yanlu : 0;
        case 'ferry': return GV() ? GV().ferryMult(it) : 0; // DEV-GRAVE：沼地渡口
        case 'shoupai': if (it.k !== 'dogtag') return 0; if (!mk) return D.BUILDINGS.sg_tent.buyMult || 1.15; return mk.o === 'family' ? C.CH.family : 0;
      }
      return 0;
    }
    if (mk) return bid === 'sg_tent' && it.k === 'dogtag' && mk.o === 'family' ? C.CH.family : 0; // 撿骨師：遺屬軍牌 ×0.80，其他記號一律拒收
    if (dark) return 0; // 一般店不收暗藥
    return null;
  }
  // 黑市只收「超量」的那幾件違禁品
  function capQty(it, n) { const B = K.bld(), db = B && DK() && DK().match(B, it); if (db) return Math.max(1, Math.min(n, DK().capLeft(db))); if (B && B.black === 'ferry' && GV()) return GV().ferryQty(it, n); if (B && B.black && isContra(it)) return Math.max(1, Math.min(n, cargo().q_excess)); return n; }
  // 賣之前：認出贓物（嫌疑）、灰窯的眼線、暗藥拒收；回傳 'emit'／'commit'＝已處理，null＝照舊
  function beforeSell(it, B) {
    const s = S(), mk = markOf(it), bid = s.townTab, NP = (D.NPCS[B.npc] || { name: B.name }).name;
    if (B.black === 'guishi' && H() > 0) { K.log(STR.hostile, 'bad'); return 'emit'; }
    if (B.need && DK() && !DK().needOk(B.need)) { K.log(B.scout, 'bad'); return 'emit'; } // DEV-DARK-b：後巷三棟沒開門，照舊看一句
    const fk = FK() && FK().before(it, B); if (fk) return fk; // DEV-DARK-b：假藥被當場看穿、這家店不收你的藥
    const db = DK() && DK().match(B, it); if (db) return DK().capLeft(db) > 0 ? null : (K.log(tx(D.DARK_STR.capFull, { name: NP }), 'bad'), 'emit'); // DEV-DARK-a：每日收量
    if (B.black === 'ferry' && GV()) { const r = GV().ferryBefore(it); if (r) return r; } // DEV-GRAVE：只收墓中物、每日上限
    if (B.black) return null;
    if (mk) {
      if (G.buysHere(it) > 0) return null;
      if (mk.o === 'family' && bid === 'px_quarter') { K.log(tx(STR.famBack, { name: NP }), 'bad'); return 'emit'; }
      const by = (LD.MARK_TYPES[mk.o] || {}).by || [];
      const L = LAW(), jur = L ? L.jurAt(s.loc, bid) : 'none';
      if (L && (jur === 'wang' || jur === 'jun') && ((by.includes('star') && B.faction === 'star') || by.includes(bid))) {
        K.log(tx(STR.recognized, { name: NP }), 'bad');
        L.openCheck(s.loc, jur, [{ id: 'stolen', ctx: { orig: mk.c, mark: mk.o } }], { recognized: true, title: B.name, then: 'enter' });
        return 'commit';
      }
      K.log(tx(STR.refuse, { name: NP }), 'bad');
      if (B.place === 'huiyao' && L && K.rnd() < C.INFORMER * (window.SHL_FAVOR ? window.SHL_FAVOR.informerMult('huiyao') : 1)) { K.log(STR.informer, 'bad'); L.addW('wang', 'stolen', { orig: mk.c, mark: mk.o }); } // DEV-FAVOR 4.4：灰窯的眼線看灰窯好感
      return 'commit';
    }
    if (isDark(it)) { K.log(STR.noDark, 'bad'); return 'emit'; }
    return null;
  }
  // 賣出之後：善惡事件、成交次數、鬼市成交額（聲望）、社規
  function afterSell(it, n, got, B) {
    const x = X(), mk = markOf(it), L = LAW(), db = DK() && DK().match(B, it, true);
    if (db) DK().sold(db, it, n); // DEV-DARK-a：善惡、同行檢舉、收量、流向帳照登記表
    if (FK()) FK().after(it, n, B); // DEV-DARK-b：記下賣出的假藥（隔天擲認出）
    if (!B.black && !(mk && S().townTab === 'sg_tent')) return;
    if (L && !db) {
      if (mk) L.act('fence_sell', { seen: false, mark: mk.o });
      else if (isContra(it)) L.act('contra_sell', { seen: false });
      else if (isDark(it)) { L.act('fence_sell', { seen: false }); rule('xh_evil'); }
      else if (B.black === 'stall' && C.DRUG.stallItems.includes(it.k)) { L.act('aid_bandit', { seen: false }); x.aidDay = day(); rule('xh_evil'); }
    }
    if (B.black === 'stall' || B.black === 'yanlu') { x.stats.deals++; if (B.black === 'stall') { x.stats.stall++; x.known.stall = true; } checkUnlock(); }
    if (B.black === 'ferry' && GV()) GV().ferryAfter(it, n);
    if (B.black === 'guishi') fenceAdd(baseVal(Object.assign({}, it, { n: 1 })) * n);
  }
  function darkPrice(it, B) { const db = DK() && DK().match(B, it); return db ? DK().price(db, it) : null; } // game.js sellPrice 掛點：固定黑價
  function addRep(n) { const x = X(); x.rep = Math.round((x.rep + n) * 100) / 100; } // SPEC-DARK B-1：從軍放過私鹽記在這裡
  function peddlerSold(it) { const L = LAW(), mk = markOf(it); if (L && mk) L.act('fence_sell', { seen: false, mark: mk.o }); }
  // 資匪：當天灰窯原匪勢目標 +1（SPEC-DYN 偏移，上限照 OFF_CAP）
  function hookDyn() { const DY = window.SHL_DYN; if (DY && DY.offHooks && !hookDyn.done) { hookDyn.done = true; DY.offHooks.push((d, add) => { const s = S(); if (s && s.black && s.black.aidDay >= d - 1) add({ B: 1 }); }); } }

  // ================= 懸壺社社規（SPEC-FAC 2.6、SPEC-BLACK 8.3） =================
  const RT = () => window.SHL_ROUTE;
  function member() { const R = RT(); return !!(R && R.rankOf('xuanhu') >= 0); }
  // DEV-DARK-a：除名搬到 RT.breakRule（照 rules[].punish 執行，拒賣記在 S.ident.hist[f].ban）
  function rule(id) {
    if (!member()) return false;
    if (id === 'xh_evil' && !(K.rnd() < C.RULE_P)) return false; // 黑市成交照 SPEC-02 一律算沒人看見，社規用眼線機率
    return RT().breakRule('xuanhu', id, id === 'xh_evil' ? 'eye' : 'seen');
  }
  function noSale() { const R = RT(), f = R && R.refused(S().townTab); if (f) { const B = K.bld(); K.log(tx(f === 'xuanhu' ? STR.ban : D.DARK_STR.ban, { name: (D.NPCS[B.npc] || B).name }), 'bad'); return true; } return false; }

  // ================= 稅卡（4.3）、暗路過路費（4.2）、出發與抵達 =================
  let trip = null, pend = null;
  function checkP(q, n, tid) { if (!q && !n) return 0; const L = LAW(), sp = L ? L.sPub(tid) : 1, K0 = C.CHECK; return Math.min(K0.cap, (K0.a + K0.kq * q + K0.kn * n) * sp) * TM.modMul('black.check', { tid }); } // DEV-EVIL-HS：黑水勢頭 ≥70 稅卡 ×LAW_WEAK
  // travel() 走之前：記下行程；過鹽驢棚或收牌攤收過路費；經過 GD-40／YK-09 照同一公式只查記號物，查到就停在稅卡
  function depart(to, p) {
    const s = S(); trip = { from: s.loc, to, edges: p.edges.slice() }; pend = null;
    const stops = p.edges.stops || [], c = cargo();
    const at = stops.filter((id) => C.TOLL_AT.includes(id));
    if (at.length && c.q + c.n_mark > 0) {
      const fee = Math.ceil(C.ANLU_TOLL * TM.modMul('black.toll', {}) * (c.q + c.n_mark)), n = Math.min(fee, s.silver); // DEV-EVIL-HS：跑腿 0.5 → 0.3 兩/件
      s.silver -= n; K.log(n >= fee ? tx(STR.toll, { n, at: D.NODES[at[0]].name }) : STR.tollShort);
    }
    if (c.n_mark) {
      const ts = SITES.tollsOn(p.edges).filter((t) => t.check && t.id !== to);
      for (const t of ts) {
        if (K.rnd() < checkP(0, c.n_mark, D.NODES[t.id].price || 'duyin')) { pend = t.id; trip.to = t.id; return t.id; }
        break; // 一趟只查一次
      }
      const t1 = SITES.tollsOn(p.edges).find((t) => t.check && t.id === to);
      if (t1 && K.rnd() < checkP(0, c.n_mark, D.NODES[t1.id].price || 'duyin')) pend = t1.id;
    }
    return null;
  }
  const ekey = (e) => e.orig || [e.a, e.b].sort().join('-');
  // arrive() 的掛點：回 true＝已接手（開了盤查）
  function arrive(id) {
    const tr = trip; trip = null;
    if (id === 'heitan') X().known.stall = true; // 走到野徑岔口黑攤就看得見
    if (gangAmbush(id)) return true; // DEV-DARK-b：斷路幫搶地盤
    const L = LAW(); if (!L) return false;
    if (pend === id) {
      pend = null; const c = cargo();
      K.log(tx(STR.tollCheck, { name: D.NODES[id].name }), 'bad');
      L.openCheck(id, 'wang', stolenCharges(c), { title: tx(STR.tollCheck, { name: D.NODES[id].name }), then: 'enter' });
      return true;
    }
    // 渡陰關關稅（Q1 甲）：沿官道從驛站方向進渡陰關城門時判定
    if (id === 'duyin' && tr && tr.to === 'duyin' && tr.edges.length && ekey(tr.edges[tr.edges.length - 1]) === 'duyin-yizhan') {
      const c = cargo(), P = checkP(c.q_excess, c.n_mark, 'duyin');
      api.lastP = P;
      if (P && K.rnd() < P) {
        const ch = (c.q_excess ? [{ id: 'smuggle', ctx: { q_excess: c.q_excess } }] : []).concat(c.n_mark ? stolenCharges(c) : []);
        L.openCheck('duyin', 'wang', ch, { title: STR.checkpoint, then: 'enter' });
        K.log(STR.checkText, 'bad');
        return true;
      }
    }
    return false;
  }
  // 持贓：稅卡認得白虎、天星、鏢貨（遺屬軍牌不認），認出時追溯原罪
  function stolenCharges(c) {
    const by = c.marks.filter((m) => ((LD.MARK_TYPES[m.o] || {}).by || []).includes('checkpoint'));
    const emb = by.find((m) => m.c === 'embezzle'); // DEV-DARK-e：倒賣的軍需，追溯倒賣軍需（重犯）
    const orig = emb ? 'embezzle' : by.some((m) => m.c === 'rob') ? 'rob' : by.some((m) => m.c === 'steal') ? 'steal' : null;
    const si = c.marks.filter((m) => m.o === 'si').length; // DEV-DARK-a（3.3）：私礦料＝逃稅，不算持贓
    return (c.marks.length > si ? [{ id: 'stolen', ctx: orig ? Object.assign({ orig }, emb ? { mark: emb.o } : {}) : {} }] : []).concat(si ? [{ id: 'evade_tax', ctx: { caught: true } }] : []);
  }
  // 從後巷回地圖：還不知道暗路時，等於從街上出關門
  function toMap() { const s = S(); if (s.loc === 'houxiang' && !X().known.yanlu) s.loc = 'duyin'; }

  // ================= 進建築（鬼市引薦、突查） =================
  function enterBld(t) {
    const s = S(), B = D.BUILDINGS[t]; if (!B) return false;
    if (window.SHL_EVIL && window.SHL_EVIL.refuse(t)) { K.emit(); return true; } // DEV-EVIL-a：身上有顯性記號、身分已曝，正派的門口不讓進
    if (B.black === 'guishi') {
      const x = X();
      if (!x.known.guishi) { K.log(STR.guishiLocked, 'bad'); K.emit(); return true; }
      if (!G.isOpen(t) || x.raidDay === wday()) return false;
      x.raidDay = wday();
      const c = cargo(); if (!c.q_excess && !c.n_mark) return false;
      const p = T().raid * (x.exposeUntil >= wday() ? C.EXPOSE.mult : 1) * TM.modMul('black.raid', {}); // DEV-EVIL-HS：盯稅卡 ×0.5、勢頭 ≥70 ×LAW_WEAK
      if (K.rnd() < p) {
        const ch = (c.q_excess ? [{ id: 'smuggle', ctx: { q_excess: c.q_excess } }] : []).concat(c.n_mark ? [{ id: 'stolen' }] : []);
        seizeAll();
        K.log(STR.raidText, 'bad');
        LAW().openCheck(s.loc, 'wang', ch, { title: STR.raid, then: 'enter' });
        return true;
      }
    }
    return false;
  }

  // ================= 偷竊（SPEC-02 5.2、SPEC-BLACK 第 6 節） =================
  let drugOn = false;
  function stealP(drugged) { const St = C.STEAL; const p = clamp(St.a + St.kShen * (K.attrVal('shen') - 10) + St.kTou * K.profLv('tou'), St.lo, St.hi); return drugged ? Math.min(0.95, p + St.drug) : p; }
  function stealKey() { const s = S(); return s.townTab || 'street:' + s.loc; }
  // 店主收架：該店一被發現（不論偷成不成），貨架關到次日 00:00（收架不是關店）
  function shelfShut(bid) { return !!X().shelf && X().shelf[bid] === TM.dayOf(S().t); }   // 收架到當天 00:00 為止（不是 wday 的 05:00）
  function shelfClose(bid) { const b = X(); (b.shelf = b.shelf || {})[bid] = TM.dayOf(S().t); }   // 用到才寫進存檔
  // 店鋪偷東西此刻不行的原因（B17a–d）；null＝可以
  function stealWhy(B) {
    const bid = S().townTab;
    if (!G.isOpen(bid)) return tx(STR.dis.closed, { t: G.nextOpen(bid) === null ? '—' : K.fmtClock(G.nextOpen(bid)) });
    if (shelfShut(bid)) return STR.dis.shelf;
    if (!stealRows().length) return tx(STR.dis.cheap, { max: C.STEAL.maxPrice });
    if (!K.canAdd({ k: 'eq' })) return tx(STR.dis.full, { n: 1 });
    return null;
  }
  function stealRows() { if (!S().townTab) return []; return G.shopRows().map((row, i) => ({ row, i, price: G.buyPrice(row) })).filter((o) => o.row.stock > 0 && o.price <= C.STEAL.maxPrice && !G.rowLocked(o.row)); }
  function canStealShop(B) { return !!B && !B.black && C.STEAL.types.includes(B.type) && G.shopRows().length > 0; }
  // target：貨架第幾列（數字）｜{ key 人的鍵, rk 他背包的哪一列 }（DEV-FOLK：對一個人、拿一列）｜'street'（街上那顆「扒錢袋」＝找一個今天還沒下過手的路人，拿他的錢袋）
  // SPEC-CHILD：偷店、下藥照成人過共用判定；對人下手照那個人過（js/folk.js stealWhy）
  const canT = (a) => { const N = window.SHL_NPC; return !N || !N.canTarget || N.canTarget(a, null).ok; };
  const FO = () => window.SHL_TOWNSFOLK;
  function steal(target, wantDrug) {
    const s = S(), L = LAW(), F = FO(); if (s.dead || s.combat || !L || (wantDrug && !canT('drug'))) return false;
    if (target === 'street') { if (!(s.scene === 'town' && !s.townTab && C.STEAL.towns.includes(s.loc))) return false; target = F && F.anyPurse(); if (!target) { K.log(D.FOLK.STR.noPurse, 'bad'); K.emit(); return false; } }
    const who = target && typeof target === 'object' ? target : null;
    if (!who && !canT('steal')) return false;
    const bid = s.townTab, B = bid ? D.BUILDINGS[bid] : null;
    let row = null, idx = -1, frow = null, sl = 0;
    if (who) {
      const why = F ? F.stealWhy(who.key, who.rk) : D.FOLK.STR.noTown; if (why) { K.log(why, 'bad'); K.emit(); return false; }
      frow = F.bag(who.key).find((r) => r.rk === who.rk); sl = F.slot();
      if (frow.rk !== 'purse' && !K.canAdd({ k: frow.k, n: frow.n })) { K.log('行囊滿了。', 'bad'); K.emit(); return false; }
    } else {
      if (!(s.scene === 'town' && canStealShop(B) && G.isOpen(bid))) return false;
      if (shelfShut(bid)) { K.log(STR.dis.shelf, 'bad'); K.emit(); return false; }
      const o = stealRows().find((x) => x.i === +target); if (!o) { K.log(tx(STR.dis.cheap, { max: C.STEAL.maxPrice }), 'bad'); K.emit(); return false; } row = o.row; idx = o.i;
      if (!K.canAdd(row.it.k === 'eq' ? row.it : { k: row.it.k, n: 1 })) { K.log('行囊滿了。', 'bad'); K.emit(); return false; }
    }
    const drugged = !!wantDrug && takeDrug();
    if (who) { const x = X(), w = wday(); Object.keys(x.stole).forEach((k) => { if (k.indexOf('f:') === 0 && x.stole[k] !== w) delete x.stole[k]; }); x.stole['f:' + who.key] = w; }   // 每人每天一次（成功、失敗都算）
    K.passTime(C.STEAL.hours, { fat: 2 }); if (s.dead) return K.commit(); // 下手、等時機：半小時（規格沒寫，取值）
    const ok = K.rnd() < (who ? Math.min(D.FOLK.P_CAP, stealP(drugged) * F.pMul(who.key)) : stealP(drugged));
    let what = '';
    if (ok) {
      if (row) {
        const own = B.faction === 'star' ? 'star' : C.STEAL.guan.includes(bid) ? 'guan' : 'star';
        const mark = { o: own, day: wday(), c: 'steal' };
        let it;
        if (row.it.k === 'eq') { it = row.it; it.eq.mark = mark; G.shopRows().splice(idx, 1); }
        else { it = { k: row.it.k, n: 1, mark }; if (D.ITEMS[it.k].grade) it.q = D.ITEMS[it.k].grade; row.stock--; if (row.stock <= 0) G.shopRows().splice(idx, 1); }
        K.addItem(it); what = G.itemName(it);
      } else if (frow.rk === 'purse') { s.silver += frow.silver; what = '一個錢袋（' + frow.silver + ' 兩）'; }
      else {   // 平民身上的東西：照偷店鋪得手那一段「不是天星、不是官家」的標法（star、steal）
        const it = { k: frow.k, n: frow.n, mark: { o: 'star', day: wday(), c: 'steal' } }; if (D.ITEMS[it.k].grade) it.q = D.ITEMS[it.k].grade;
        K.addItem(it); what = G.itemName(it) + (it.n > 1 ? ' ×' + it.n : '');
      }
      if (who) F.take(who.key, who.rk, sl);
      K.gainProf('tou', 5, 20);
      K.log(tx(STR.stole, { what }), 'bad');
    } else K.log(STR.stoleFail, 'bad');
    // v2 前置（?art=3e）：改用 K.crimeU 的世界擲骰（罪名＋目標＋第幾次），照樣先抽掉一個 S.rng（後面的擲骰序列跟原本一樣）；公式不變
    const det = !ok || (K.v2 ? (K.rnd(), K.crimeU('steal', stealKey(), 1)[0]) : K.rnd()) < L.pDetect({ loc: s.loc, stealOk: true }) * (drugged ? C.STEAL.drugDetect : 1) * (who ? F.dMul(who.key) : 1);
    if (det) {
      if (bid) shelfClose(bid);   // UIC-T1：被發現＝這家今天收架（加派仍是 stealAfter 的事件，偵測公式不加倍率）
      // 善惡照偷竊（輕惡）只在被發現時算（mumi 12:55／Q-STEAL C：沒被發現不扣善惡）；通緝不在這裡加，被發現時走盤查（說服、賄賂、逃跑、動手、認罪）
      L.act('steal', { jur: 'none', bld: bid || undefined });
      if (drugged) { L.act('drug_spiked', { jur: 'none', seen: true }); rule('xh_poison'); }
      const jur = L.jurAt(s.loc, bid);
      if ((jur === 'wang' || jur === 'jun') && LD.CHARGES.steal[jur]) { K.log(STR.seen, 'bad'); L.openCheck(s.loc, jur, [{ id: 'steal' }], { title: STR.caughtTitle, then: 'enter' }); }
      else K.log(STR.seenNoLaw, 'bad');
    } else TM.emit('law.deed', { id: 'steal', seen: false, dk: 0, loc: s.loc, bld: bid || null, road: null, victim: null });   // mumi 13:40：沒被發現＝不叫 L.act（善惡不扣）；照發 law.deed 但 seen:false——favor.js 只算 seen（好感不扣），evil.js 誓約／世界計數不看 seen（照算）
    TM.emit('black.steal', { bid: bid || null, ok, det, drug: drugged, who: who ? who.key : null }); // DEV-NPC-B1：偷店被看見，店的現任記仇；DEV-GUIDE-c：drug（下藥再偷，門路 yi_xia）；DEV-FOLK：who＝下手的對象
    stealAfter(s.loc, ok, det); // DEV-DARK-b：治安脈衝、鎮衙加派
    s.overlay = null; drugOn = false;
    K.commit(); return { ok, det, drugged };
  }

  // ================= 偷竊、劫道的世界後果（SPEC-DARK 4.6，DEV-DARK-b；存在 S.dark，擲骰一律世界擲骰） =================
  const AF = C.AFTER, GA = C.GANG;
  const DX = (w) => DK() ? DK().X(w) : { watch: {}, gang: 0, gangUntil: -1 };
  // 扒錢袋：繁榮的鎮錢袋鼓（P ÷ 50，夾 0.6–1.4）；沒有繁榮值的鎮（驛站）照 1
  function purseMul(tid) { const T = S().world && S().world.towns, P = T && T[tid] ? T[tid].P : null, [b, lo, hi] = C.STEAL.streetP; return P === null || P === undefined ? 1 : clamp(P / b, lo, hi); }
  function stealAfter(tid, ok, det) {
    const DY = window.SHL_DYN, x = DK() && (ok || det) ? DX(true) : null; if (!x) return;
    if (ok && DY && S().world.towns && S().world.towns[tid]) DY.addPulse(tid, { O: AF.stealO });
    if (!det) return;
    const d = day(), seen = (x.seen = x.seen || {}); seen[tid] = (seen[tid] || []).filter((v) => v > d - AF.watchDays).concat(d);
    if (seen[tid].length >= AF.watchN && !(x.watch[tid] >= d)) { x.watch[tid] = d + AF.watchDays - 1; seen[tid] = []; K.log(tx(STR.watch, { town: D.NODES[tid] ? D.NODES[tid].name : tid }), 'bad'); }
  }
  const gangArea = (id) => GA.at.includes(id) || String((SITES.INFO[id] || {}).pt || '').indexOf(GA.pt) === 0;
  const gangOn = () => DX().gangUntil >= day();
  const gangN = () => DX().gang || 0;
  function robAfter(loc, mark) {
    if (!DK()) return;
    const x = DX(true), A = AMB[loc] || {}, DY = window.SHL_DYN, d = day();
    if (mark === 'star' && DY) DY.addPulse('huiyao', { P: AF.starP });       // 劫天星行商：灰窯繁榮 −0.2
    if (mark === 'guan') x.watch[loc] = d + AF.patrolDays - 1;                   // 劫巡邏：這一段 5 日內發現率 +0.1
    if (!A.road && gangArea(loc)) {                                             // 野徑劫道在斷路幫地盤
      x.gang = (x.gang || 0) + 1;
      if (x.gang >= GA.n) { x.gangUntil = d + GA.days - 1; K.log(tx(STR.gang.turf, { n: x.gang, d: GA.days }), 'bad'); }
    }
  }
  if (TM) TM.mod('site.toll', (c) => (c.gang && S() && S().dark && gangOn() ? GA.toll : 1));
  function gangAmbush(id) {
    if (!DK() || !gangOn() || !gangArea(id) || S().combat) return false;
    const x = DX(true), d = day(); if (x.gangDay === d) return false;   // 一天最多一次（打完回來不再擲）
    if (K.wrnd('dark-gang:' + id, d, S().t % 1440) >= GA.ambushP) return false;
    x.gangDay = d; K.log(STR.gang.ambush, 'bad');
    K.startCombat(['bandit', 'bandit'], { type: 'event', node: id, then: id });
    return true;
  }
  G.onEvent((ev) => { if (ev === 'bandit.wiped' && S() && S().dark) { S().dark.gang = 0; S().dark.gangUntil = -1; } });
  // 孝敬：把劫來的貨（記號 c: 'rob'）全交給黑攤，不給錢，地盤帳 −1
  function tribute() {
    const s = S(), B = K.bld(); if (!B || B.black !== 'stall' || !gangN()) return false;
    const got = []; s.pack.forEach((it, i) => { const mk = markOf(it); if (mk && mk.c === 'rob') { got.push(G.itemName(it)); s.pack[i] = null; } });
    if (!got.length) { K.log(STR.gang.tributeNone, 'bad'); K.emit(); return false; }
    const x = DX(true); x.gang = Math.max(0, x.gang - 1); if (x.gang < GA.n) x.gangUntil = -1;
    K.log(tx(STR.gang.tributeDone, { what: got.join('、') }), 'good'); K.commit(); return true;
  }

  // ================= 劫道：埋伏（SPEC-BLACK 7.1） =================
  function ambushOk() { const s = S(); return s.scene === 'wild' && !!AMB[s.loc]; }
  function ambush() {
    const s = S(); if (!ambushOk() || s.dead || s.combat || !canT('rob')) return false;
    if (TM.phaseOf(s.t) !== 'day') { K.log(STR.ambushNight, 'bad'); K.emit(); return false; }
    K.passTime(C.AMBUSH.hours, { exposure: 'outdoor', fat: 4 }); if (s.dead) return K.commit();
    if (TM.phaseOf(s.t) === 'night') { K.log(STR.ambushNone); return K.commit(); }
    const A = AMB[s.loc], tab = A.road ? C.AMBUSH.road : C.AMBUSH.trail;
    let u = K.rnd(), who = tab[tab.length - 1][0];
    for (const [k, w] of tab) { if (u < w) { who = k; break; } u -= w; }
    if (!(who === 'walker' && window.SHL_HAND && window.SHL_HAND.road(s.loc))) openAmb(who); // DEV-HAND：行人 30% 換成具名路人（世界擲骰，不多吃 S.rng）
    K.commit(); return who;
  }
  function openAmb(who) {
    const s = S(), A = STR.amb, o = (k, label, note, off) => ({ k, label, note, off: !!off });
    const opts = who === 'walker' ? [o('demand', A.demand, A.demandNote), o('let', A.let, A.letNote)]
      : who === 'trader' ? [o('fight', A.fight, A.fightTrader), o('drug', A.drug, drugN() ? A.drugNote : STR.drugNone, !drugN()), o('let', A.let, A.letNote)]
        : [o('fight', A.fight, A.fightPatrol), o('let', A.let, A.letNote)];
    s.event = { id: 'black', ext: 'black', who, dest: s.loc, result: null, dyn: { title: A.title + '・' + D.NODES[s.loc].name, text: A[who], opts } };
    s.scene = 'event'; s.townTab = null;
  }
  function robCtx() { const s = S(), A = AMB[s.loc] || {}; return Object.assign({ seen: true, victim: ['innocent'], loc: s.loc }, A.road ? { road: A.road } : {}); }
  function robAct(drugged, mark) {
    const L = LAW(); if (!L) return null;
    const r = L.act('rob', Object.assign(robCtx(), { mark }));
    robAfter(S().loc, mark); // DEV-DARK-b：劫道的世界後果
    if (drugged && r && r.detected) { L.act('drug_spiked', { jur: 'none', seen: true }); rule('xh_poison'); }
    return r;
  }
  function robJur() { const s = S(), A = AMB[s.loc] || {}, L = LAW(); return L ? L.jurAt(s.loc, null, A.road || undefined) : 'none'; }
  function choose(k, ev) {
    const s = S(), A = STR.amb;
    const res = (t, cls) => { ev.result = t; ev.dyn.opts = []; K.log(t, cls); };
    if (k === 'let') return res(A.let2);
    if (ev.who === 'walker' && k === 'demand') { const n = K.ri(C.AMBUSH.walker[0], C.AMBUSH.walker[1]); s.silver += n; res(tx(A.gave, { n }), 'bad'); robAct(false); return; }
    if (ev.who === 'trader' && k === 'drug') {
      if (!takeDrug()) return;
      const g = loot('star', K.ri(C.AMBUSH.goods[0], C.AMBUSH.goods[1]), 'rob'); g.forEach((it) => K.addItem(it)); const sv = K.ri(C.AMBUSH.silver[0], C.AMBUSH.silver[1]); s.silver += sv;
      res(A.drugged + '劫得' + g.map((it) => G.itemName(it)).join('、') + '，' + sv + ' 兩。', 'bad'); robAct(true, 'star'); return;
    }
    if (k === 'fight') {
      const trader = ev.who === 'trader';
      const bonusIt = trader ? loot('star', K.ri(C.AMBUSH.goods[0], C.AMBUSH.goods[1]), 'rob') : loot('guan', 1, 'rob');
      s.event = null;
      K.startCombat(trader ? ['escort_guard'] : ['patrol', 'patrol'], { type: 'event', ext: 'black', act: 'amb', who: ev.who, node: ev.dest, then: ev.dest, jur: robJur(), bonusIt, bonusSilver: trader ? K.ri(C.AMBUSH.silver[0], C.AMBUSH.silver[1]) : 0 });
    }
  }
  function combatEnd(ctx, how, c) {
    const L = LAW();
    if (ctx.act === 'amb') {
      if (how === 'win') robAct(false, ctx.who === 'trader' ? 'star' : 'guan');
      else if (how === 'retreat' && ctx.who === 'patrol' && L && c && c.enemies.some((e) => e.hp > 0 && e.hp < e.max)) L.act('assault', { victim: ['guard'], seen: true, detected: true, jur: ctx.jur, loc: ctx.node });
    }
    K.enterNode(ctx.node);
  }
  K.ext('black', { choose, done: (ev) => K.enterNode(ev.dest), combatEnd, after: hookDyn });

  // ================= 押解途中下藥脫身（8.1） =================
  function jailBtn(C0) {
    const s = S(); if (!C0 || C0.drugTried || C0.stage === 'front' || s.front || !drugN() || s.t - C0.t0 > 60) return '';
    return '<button class="evopt gold" data-a="black" data-v="jail" data-testid="black-jail">' + STR.jail + '<span>' + tx(STR.jailNote, { p: pct(C.JAIL_DRUG_P) }) + '</span></button>';
  }
  function jailEscape() {
    const s = S(), C0 = s.case, L = LAW(); if (!C0 || C0.drugTried || C0.stage === 'front' || !L || !takeDrug()) return false;
    C0.drugTried = true;
    if (K.rnd() < C.JAIL_DRUG_P) { s.case = null; L.addW(C0.jur, 'refuse', {}); K.log(STR.jailOk, 'good'); TM.emit('law.release', { case: C0, fugitive: true }); s.scene = 'map'; return true; }
    L.addW(C0.jur, 'refuse', {}); K.log(STR.jailFail, 'bad'); return false;
  }

  // ================= 鬼市：洗貨、暗方、追殺值的按鈕（3.3、8.2、9） =================
  const inGuishi = () => { const B = K.bld(); return !!(B && B.black === 'guishi' && S().scene === 'town'); };
  function washable(it) { return !!it && !!markOf(it) && !(it.k !== 'eq' && D.ITEMS[it.k].type === 'quest'); }
  function washFee(it) { return Math.ceil(baseVal(Object.assign({}, it, { n: 1 })) * (it.k === 'eq' ? 1 : it.n) * (T().w + TM.modAdd('black.wash', {}))); } // DEV-EVIL-HS：水客 w −0.03
  function svcOk() { if (!inGuishi()) return false; if (!G.isOpen(S().townTab)) { K.log(STR.guishiShut, 'bad'); K.emit(); return false; } if (H() > 0) { K.log(STR.hostile, 'bad'); K.emit(); return false; } return true; }
  function washIn(slot) {
    const s = S(), x = X(), it = s.pack[slot]; if (!svcOk() || !washable(it)) return false;
    if (x.wash.length >= C.WASH_SLOTS) { K.log(tx(STR.washFull, { n: C.WASH_SLOTS }), 'bad'); K.emit(); return false; }
    const fee = washFee(it); if (s.silver < fee) { K.log('銀兩不足。', 'bad'); K.emit(); return false; }
    s.silver -= fee; s.pack[slot] = null;
    x.wash.push({ it, readyDay: wday() + C.WASH_DAYS + TM.modAdd('black.washDays', {}), expire: wday() + C.WASH_EXPIRE, fee }); // DEV-EVIL-HS：水客 1 日好
    LAW().act('wash', { seen: false });
    K.log(tx(STR.washGive, { what: G.itemName(it), fee }));
    K.commit(); return true;
  }
  function washOut(i) {
    const x = X(), w = x.wash[i]; if (!svcOk() || !w) return false;
    if (wday() < w.readyDay) { K.log(tx(STR.washWait, { d: w.readyDay - wday() }), 'bad'); K.emit(); return false; }
    const it = w.it; if (it.k === 'eq') { delete it.eq.mark; it.eq.washed = true; } else { delete it.mark; it.washed = true; }
    if (!K.canAdd(it)) { K.log('行囊滿了。', 'bad'); K.emit(); return false; }
    x.wash.splice(i, 1); K.addItem(it);
    K.log(tx(STR.washGot, { what: G.itemName(it) }), 'good');
    K.commit(); return true;
  }
  function buyRecipe(rid) {
    const s = S(), x = X(); if (!svcOk() || !C.RECIPES.includes(rid)) return false;
    const kl = CR.knownList('yao'); if (kl.includes(rid)) return false;
    if (x.rep < C.RECIPE_REP) { K.log(tx(STR.recipeRep, { rep: C.RECIPE_REP }), 'bad'); K.emit(); return false; }
    if (s.silver < C.RECIPE_PRICE) { K.log('銀兩不足。', 'bad'); K.emit(); return false; }
    s.silver -= C.RECIPE_PRICE; kl.push(rid);
    K.log(tx(STR.recipeGot, { name: CR.recipe('yao', rid).name }), 'good');
    K.commit(); return true;
  }
  function payH() { const L = LAW(), n = D.LAW.H_PAY * H(); if (!inGuishi() || !H() || !L) return false; if (!L.payH()) { K.log('銀兩不足。', 'bad'); K.emit(); return false; } K.log(tx(STR.paid, { n }), 'good'); K.commit(); return true; }
  function job() { const s = S(), L = LAW(); if (!inGuishi() || !L || !(H() > 0 || s.law.favor > 0)) return false; K.passTime(C.JOB_H, { exposure: 'outdoor', fat: 5 * C.JOB_H }); if (s.dead) return K.commit(); L.blackJob(); K.log(STR.jobDone, 'good'); K.commit(); return true; }
  function fixBlack() { const L = LAW(); if (!inGuishi() || !L) return false; const r = L.fix('black'); K.log(r.ok ? tx(D.LAW_STR.svc.fixed, { who: '黑水盟' }) : r.why === 'money' ? '銀兩不足。' : r.why === 'nothing' ? D.LAW_STR.svc.fixNothing : tx(D.LAW_STR.svc.fixNo, { who: '黑水盟' }), r.ok ? 'good' : 'bad'); K.commit(); return r.ok; }

  // ================= 其他建築的按鈕：揭發、歸還軍牌、打聽〈鹽驢〉、偵察 =================
  function expose() {
    const s = S(), x = X(), L = LAW(); if (!L || !x.known.guishi || x.exposeUntil >= wday() || !['hy_board', 'yc_nest'].includes(s.townTab)) return false;
    L.act('expose_hs', { seen: true }); x.exposeUntil = wday() + C.EXPOSE.days;
    K.log(STR.exposed, 'good'); K.commit(); return true;
  }
  function famTags() { let n = 0; S().pack.forEach((it) => { const mk = markOf(it); if (it && it.k === 'dogtag' && mk && mk.o === 'family') n += it.n; }); return n; }
  function returnTags() {
    const s = S(), L = LAW(); if (s.townTab !== 'px_quarter' || !famTags()) return false;
    let n = 0; s.pack.forEach((it, i) => { const mk = markOf(it); if (it && it.k === 'dogtag' && mk && mk.o === 'family') { n += it.n; s.pack[i] = null; } });
    if (L) L.act('return_dogtag', { seen: true });
    K.addRep('dawn', n); K.log(tx(STR.retDone, { n }), 'good'); K.commit(); return true;
  }
  function askYanlu() {
    const s = S(); if (s.townTab !== 'dy_inn' || X().known.yanlu) return false;
    if (s.silver < D.RUMOR.cost) { K.log('銀兩不足。', 'bad'); K.emit(); return false; }
    s.silver -= D.RUMOR.cost; K.passTime(0.5, { fat: 0 }); K.log(STR.yanluRumor); unlockYanlu(); K.commit(); return true;
  }
  function scout() { const B = K.bld(); if (!B || !B.scout) return false; K.passTime(0.5, { fat: 0 }); K.log(B.scout); K.commit(); return true; }
  // 後巷：從渡陰關街上進（不花時間）；回街上不查驗；重犯不敢回街上
  function toAlley() { const s = S(); if (s.loc !== 'duyin' || s.scene !== 'town' || s.townTab) return false; K.enterNode('houxiang'); K.commit(); return true; }
  function wangTier() { const w = S().wanted && S().wanted.wang; return w ? w.tier : 0; }
  function toStreet() {
    const s = S(); if (s.loc !== 'houxiang' || s.scene !== 'wild') return false;
    if (wangTier() >= 3) { K.log(STR.streetNo, 'bad'); K.emit(); return false; }
    K.enterNode('duyin'); K.commit(); return true;
  }

  // ================= 畫面 =================
  const btn = (v, label, note, dis, tid) => '<button class="btn gold' + (dis ? ' dis' : '') + '"' + (dis ? ' disabled' : '') + ' style="align-self:flex-start;height:26px" data-a="black" data-v="' + v + '" data-testid="' + (tid || 'black-' + v.split(':')[0]) + '" title="' + esc(note || '') + '">' + label + (note ? '<small style="margin-left:6px;font-weight:400">' + esc(note) + '</small>' : '') + '</button>';
  const col = (inner, pos) => inner ? '<div style="position:absolute;' + (pos || 'right:6px;top:66px') + ';display:flex;flex-direction:column;gap:4px;z-index:5;align-items:flex-end" data-testid="black-acts">' + inner + '</div>' : '';
  // 城鎮街上：渡陰關「後巷」；三鎮可以扒錢袋
  function townHtml(st) {
    if (st.townTab || st.scene !== 'town') return '';
    // 擺在「離開・地圖」左邊一列（字短、說明放滑鼠提示），避開三鎮平面圖上的招牌
    const sb = (v, label, title, dis) => '<button class="btn gold' + (dis ? ' dis' : '') + '"' + (dis ? ' disabled' : '') + ' style="height:26px" data-a="black" data-v="' + v + '" data-testid="black-' + v + '" title="' + esc(title) + '">' + label + '</button>';
    let h = '';
    if (st.loc === 'duyin') h += sb('alley', STR.houxiang, STR.houxiangNote);
    if (C.STEAL.towns.includes(st.loc)) {
      const done = !(window.SHL_TOWNSFOLK && window.SHL_TOWNSFOLK.anyPurse());   // DEV-FOLK：街上每個人每天一次；這顆鈕找一個還沒下過手的路人
      h += sb('pick', STR.pick + ' ' + pct(stealP(false)) + '%', done ? D.FOLK.STR.noPurse : D.FOLK.STR.pickNote, done);
      if (drugN() && !done) h += sb('pickDrug', STR.pickDrug, STR.pickDrugNote);
    }
    return h ? '<div style="position:absolute;right:96px;top:6px;display:flex;gap:4px;z-index:5" data-testid="black-acts">' + h + '</div>' : '';
  }
  // 建築標頭的小鈕
  function bldBtn(st, B) {
    const bid = st.townTab, x = X(), b = (v, label, dis, tid) => '<button class="btn' + (dis ? ' dis' : ' gold') + '"' + (dis ? ' disabled' : '') + ' data-a="black" data-v="' + v + '" data-testid="' + tid + '">' + label + '</button>';
    let h = '';
    if (B.black === 'guishi') h += b('open', STR.panel, false, 'black-panel');
    if (B.type === 'scout' || (B.need && DK() && !DK().needOk(B.need))) h += b('scout', STR.scout, false, 'black-scout'); // DEV-DARK-b：後巷三棟沒開門時照舊偵察
    if (B.black === 'stall' && gangN() > 0) h += b('tribute', STR.gang.tribute, false, 'black-tribute');
    if (canStealShop(B)) h += b('open', STR.stealBtn, false, 'black-steal');
    if (bid === 'px_quarter' && famTags()) h += b('ret', STR.ret, false, 'black-ret');
    if (bid === 'dy_inn' && !x.known.yanlu) h += b('ask', STR.ask, false, 'black-ask');
    if ((bid === 'hy_board' || bid === 'yc_nest') && x.known.guishi) h += b('expose', STR.expose, x.exposeUntil >= wday(), 'black-expose');
    if (window.SHL_EVIL) h += window.SHL_EVIL.bldBtn(st, B); // DEV-EVIL-a：脫離過的邪派到鴉巢、破曉募兵處交帳
    if (window.SHL_EVIL_HS) h += window.SHL_EVIL_HS.bldBtn(st, B); // DEV-EVIL-HS：黑水的帳（水票、替人還帳）、交水封包
    return h;
  }
  function wildHtml(st) {
    let h = '';
    if (st.loc === 'houxiang') h += btn('street', STR.street, wangTier() >= 3 ? STR.streetNo : STR.streetNote, wangTier() >= 3);
    if (AMB[st.loc]) { const day0 = TM.phaseOf(st.t) === 'day'; h += btn('ambush', STR.ambush, day0 ? STR.ambushNote + (AMB[st.loc].road ? '・官道' : '・野徑') : STR.ambushNight, !day0); }
    return col(h, 'right:6px;top:66px');
  }
  function overlayHtml(st) {
    const B = K.bld(); if (!B) return '<h2>' + STR.panel + '</h2>';
    if (B.black === 'guishi') return guishiHtml(st, B);
    // 偷東西
    let h = '<h2 data-testid="black-title">' + tx(STR.stealTitle, { name: B.name }) + '</h2><div class="jbody">';
    const n = drugN();
    const why = stealWhy(B);
    h += '<p class="sub" data-testid="steal-hint">' + STR.stealNote + '</p>';   // UIC-T1：偷提示行固定 B19f，不寫任何 %
    if (why) h += '<p class="sub red" data-testid="steal-why">' + esc(why) + '</p>';
    h += '<div class="lawacts">' + (n ? '<button class="evopt' + (drugOn ? ' gold' : '') + '" data-a="black" data-v="drug" data-testid="black-drug">' + (drugOn ? tx(STR.drugOn, { n }) : STR.drugOff) + '<span>點一下切換</span></button>' : '<button class="evopt dis" disabled>' + STR.drugNone + '<span></span></button>') + '</div>';
    const rows = stealRows();
    h += '<div class="lawacts">' + rows.slice(0, 12).map((o) => '<button class="evopt' + (why ? ' dis' : '') + '"' + (why ? ' disabled' : '') + ' data-a="black" data-v="steal:' + o.i + '" data-testid="black-steal-' + o.i + '">' + esc(G.itemName(o.row.it)) + '<span>架上 ' + o.price + ' 兩</span></button>').join('') + '</div>';
    return h + '</div>';
  }
  function guishiHtml(st, B) {
    const x = X(), t = T(), L = LAW();
    let h = '<h2 data-testid="black-title">' + STR.panel + '・' + B.name + '</h2><div class="jbody lawpanel">';
    h += '<p data-testid="black-rep">' + tx(STR.rep, { rep: x.rep, tier: tierOf(), c: pct(t.c), w: pct(t.w), raid: pct(t.raid) }) + (H() ? '　<b class="red">' + tx(STR.hTxt, { h: H() }) + '・' + STR.hTier[L ? L.hTier(H()) : 1] + '</b>' : '') + '</p>';
    const fx = L ? L.fixPrice('black') : 0;
    h += '<div class="lawacts">' + [
      ['payh', STR.payH, tx(STR.payHNote, { n: D.LAW.H_PAY * H() }), !H()],
      ['job', STR.job, tx(STR.jobNote, { h: C.JOB_H }), !(H() > 0 || (st.law && st.law.favor > 0))],
      ['fix', STR.fix, STR.fixNote + (fx ? '・' + fx + ' 兩' : ''), !(st.wanted.wang && st.wanted.wang.w > 0)],
    ].map(([v, l, n, dis]) => '<button class="evopt' + (dis ? ' dis' : '') + '"' + (dis ? ' disabled' : '') + ' data-a="black" data-v="' + v + '" data-testid="black-' + v + '">' + l + '<span>' + esc(n) + '</span></button>').join('') + '</div>';
    h += '<h3>' + STR.wash + '（' + x.wash.length + '/' + C.WASH_SLOTS + '・費率 ' + pct(t.w) + '%）</h3><div class="lawacts">';
    x.wash.forEach((w, i) => { const ready = wday() >= w.readyDay; h += '<button class="evopt' + (ready ? ' gold' : ' dis') + '"' + (ready ? '' : ' disabled') + ' data-a="black" data-v="out:' + i + '" data-testid="black-out-' + i + '">' + STR.washOut + '・' + esc(G.itemName(w.it)) + '<span>' + (ready ? STR.washReady : tx(STR.washWait, { d: w.readyDay - wday() })) + '</span></button>'; });
    st.pack.forEach((it, i) => { if (!washable(it)) return; h += '<button class="evopt" data-a="black" data-v="in:' + i + '" data-testid="black-in-' + i + '">' + STR.washIn + '・' + esc(G.itemName(it)) + (it.k !== 'eq' && it.n > 1 ? ' ×' + it.n : '') + '<span>' + tx(STR.washFee, { fee: washFee(it), d: C.WASH_DAYS }) + '</span></button>'; });
    h += '</div><h3>' + STR.recipe + '</h3><div class="lawacts">';
    const kl = CR.knownList('yao');
    C.RECIPES.forEach((rid) => { const R = CR.recipe('yao', rid), have = kl.includes(rid), dis = have || x.rep < C.RECIPE_REP; h += '<button class="evopt' + (dis ? ' dis' : '') + '"' + (dis ? ' disabled' : '') + ' data-a="black" data-v="rec:' + rid + '" data-testid="black-rec-' + rid + '">〈' + R.name + '〉<span>' + (have ? STR.recipeHave : tx(STR.recipeNote, { n: C.RECIPE_PRICE, rep: C.RECIPE_REP })) + '</span></button>'; });
    return h + '</div></div>';
  }
  function uiAct(v) {
    const [a, b, c] = String(v).split(':');
    switch (a) {
      case 'folk': return steal({ key: b, rk: c }, drugOn); // DEV-FOLK：對話面板背包那一列的「偷」
      case 'alley': return toAlley();
      case 'street': return toStreet();
      case 'pick': return steal('street', false);
      case 'pickDrug': return steal('street', true);
      case 'steal': return steal(+b, drugOn);
      case 'drug': drugOn = !drugOn; return K.emit();
      case 'open': S().overlay = 'black'; return K.emit();
      case 'ambush': return ambush();
      case 'jail': jailEscape(); return K.commit();
      case 'in': return washIn(+b);
      case 'out': return washOut(+b);
      case 'rec': return buyRecipe(b);
      case 'payh': return payH();
      case 'job': return job();
      case 'fix': return fixBlack();
      case 'expose': return expose();
      case 'ret': return returnTags();
      case 'ask': return askYanlu();
      case 'scout': return scout();
      case 'tribute': return tribute();
      case 'dilute': return !!FK() && FK().dilute(); // DEV-DARK-b：藥爐列的「摻水」
    }
    return false;
  }

  // 測試與驗算用：照真的圖譜煉出一份暗藥（不經藥爐）
  function drug(rid, n) {
    const R = CR.recipe('yao', rid), mats = Object.keys(R.mats).map((k) => ({ k, q: 'white', n: R.mats[k] }));
    const pr = CR.product('yao', CR.compute('yao', mats, [].concat(R.lead)[0], R.method), R, R.grade === 'mi' ? 'blue' : 'white', [], null);
    return { k: pr.k, n: n || 1, m: pr.m };
  }

  const api = {
    C, X, AMB, markOf, dirty, isDark, isContra, cargo, mkItem, loot, countMark, takeMark, seizeContra, baseVal, settle, tierOf,
    buysHere, capQty, beforeSell, afterSell, darkPrice, shelfShut, shelfClose, stealWhy, addRep, peddlerSold, depart, arrive, toMap, enterBld, noSale, checkP, stealP, steal, ambush, openAmb, choose,
    jailBtn, jailEscape, washIn, washOut, buyRecipe, payH, job, fixBlack, expose, returnTags, askYanlu, scout, toAlley, toStreet, unlockYanlu, rule,
    townHtml, bldBtn, wildHtml, overlayHtml, uiAct, drug, lastP: null, drugN, drugOn: () => drugOn, // DEV-FOLK：對話面板背包那一段的「下藥」切換
  };
  G._attachBlack(api);
  return api;
})();
