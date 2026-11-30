/* 《山海錄》地方好感（DEV-FAVOR-a 核心；依據 docs/specs/SPEC-FAVOR.md 第 2–4、7 節＋第 10 節末委託賞金倍率）
 * 每個有人住的地方一個數（−100～+100，六檔）。只算被看見的事；聚落的變動三分之一傳給錨點鎮；每日正向上限；正的久沒回來會淡，負的淡得更慢。
 * 來源：law.deed（SHL_LAW.act 發）、quest.claimed（game.js 交委託發）、heal.cured（route_heal.js）、dyn.ev.start／dyn.ev.end（動態事件）。
 * 效果掛點：LAW.priceMult（priceAdd）、game.js innCost／hearRumor／genQuests／questReward／enterNode、LAW.pDetect（cover）、black.js 灰窯眼線（informerMult）。
 * 存檔 S.favor 缺時補空物件（不做舊檔相容）。生面（−14.9～+14.9）時所有效果都是 1／0，不擲任何骰。
 * DEV-FAVOR-b（賒帳、捐輸、通風報信、送吃、免費借宿、聚落收留通緝第 2 檔、greetFav）不在這一檔；個人交情只留 personal() 接口。 */
'use strict';

window.SHL_FAVOR = (function () {
  const G = window.SHL, D = window.SHL_DATA, TM = window.SHL_TIME;
  if (!G || !D.FAVOR) return null;
  const K = G._k, C = D.FAVOR, STR = D.FAVOR_STR;
  const ORDER = ['hate', 'cold', 'plain', 'known', 'kin', 'grace'];
  const PLAIN = 2;
  const S = () => K.S;
  const r1 = (x) => Math.round(x * 10) / 10;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const tx = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] !== undefined ? v[k] : m));
  const wday = () => TM.wdayOf(S().t);
  const nm = (p) => (D.NODES[p] ? D.NODES[p].name : p);
  const LAW = () => window.SHL_LAW;
  function F() {
    const s = S(); if (!s.favor) s.favor = {};
    const f = s.favor; ['v', 'peak', 'last', 'day', 'log', 'evTown'].forEach((k) => { if (!f[k]) f[k] = {}; });
    return f;
  }

  // ================= 讀 =================
  function tierOfV(v) { let t = 'hate'; for (const [id, lo] of C.TIERS) if (v >= lo) t = id; return t; }
  const of = (p) => (S() && S().favor && S().favor.v[p]) || 0;
  const tier = (p) => tierOfV(of(p));
  // 檔的表：從目前這檔往「生面」找第一個有寫的值（恩人沒寫就用自己人的，仇視沒寫就用冷淡的）
  function pickT(tbl, t) {
    let i = ORDER.indexOf(t);
    for (;;) { if (tbl[ORDER[i]] !== undefined) return tbl[ORDER[i]]; if (i === PLAIN) return undefined; i += i > PLAIN ? -1 : 1; }
  }
  const at = (tbl, p) => (p ? pickT(tbl, tier(p)) : undefined);
  // 節點 → 地方（2.1）：地方本身；其他有人住的據點（鴉巢）不算；野外與地城記到最近的鎮
  function placeOf(loc) {
    if (!loc) return null;
    if (C.PLACES[loc]) return loc;
    const N = D.NODES[loc];
    if (N && N.kind === 'town') return null;
    const DY = window.SHL_DYN;
    return DY && DY.nearTown ? DY.nearTown(loc) : null;
  }

  // ================= 加減（3.2、3.3） =================
  function setV(p, v, why, quiet) {
    const f = F(), v0 = of(p), from = tierOfV(v0);
    v = clamp(r1(v), C.MIN, C.MAX); const dv = r1(v - v0); if (!dv) return 0;
    if (v) f.v[p] = v; else delete f.v[p];
    const L = f.log[p] = f.log[p] || []; L.push([K.dayOf(S().t), dv, why]); if (L.length > C.LOG_MAX) L.shift();
    if (!quiet) K.log(tx(STR.log, { place: nm(p), n: (dv > 0 ? '+' : '−') + Math.abs(dv), why: STR.why[why] || why }), dv > 0 ? 'good' : 'bad');
    const to = tierOfV(v);
    if (to !== from) {
      if (ORDER.indexOf(to) > ORDER.indexOf(f.peak[p] || 'plain')) f.peak[p] = to;
      K.log(tx(STR.tierUp, { place: nm(p), call: STR.call[to] }), ORDER.indexOf(to) > ORDER.indexOf(from) ? 'good' : 'bad');
      TM.emit('favor.tier', { place: p, from, to, why });
    }
    return dv;
  }
  // o：{ nocap（大事件結局獎、名次獎）, plague（時疫期間的疫區上限 4）, set（直接設成某值，屠殺）, child（聚落傳給錨點鎮的那一份）}
  function add(p, n, why, o) {
    o = o || {}; if (!C.PLACES[p] || !(n || o.set !== undefined)) return 0;
    const f = F(), wd = wday();
    let target;
    if (o.set !== undefined) target = Math.min(of(p), o.set);
    else {
      if (n > 0 && !o.nocap) {
        let d = f.day[p]; if (!d || d.d !== wd) d = f.day[p] = { d: wd, gain: 0 };
        n = Math.min(n, (o.plague || (window.SHL_PLAGUE && window.SHL_PLAGUE.zone(p)) ? C.DAY_CAP_PLAGUE : C.DAY_CAP) - d.gain); if (n <= 0) return 0; // DEV-EVT-b：時疫進行中的地方每日上限 4
        d.gain = r1(d.gain + n);
      }
      target = of(p) + n;
    }
    f.last[p] = wd;
    const dv = setV(p, target, why);
    const par = C.PLACES[p].parent;
    if (dv && par && !o.child) { const sh = Math.round(dv * C.PARENT_SHARE * 2) / 2; if (sh) add(par, sh, why, { nocap: o.nocap, plague: o.plague, child: true }); }
    return dv;
  }

  // ================= 淡掉（3.4）：每日 05:00 =================
  function daily(wd) {
    const f = F();
    Object.keys(f.v).forEach((p) => {
      const v = of(p), last = f.last[p] === undefined ? wd : f.last[p], idle = wd - last, Q = C.DECAY;
      if (v > 0) {
        if (!(idle > Q.idle && (idle - Q.idle) % Q.every === 0)) return;
        const floor = ORDER.indexOf(f.peak[p] || 'plain') >= ORDER.indexOf('kin') ? Q.floorIfKin : 0;
        if (v > floor) setV(p, Math.max(floor, v - 1), 'decay', true);
      } else if (v < 0 && idle > 0 && idle % Q.negEvery === 0) setV(p, Math.min(0, v + 1), 'decay', true);
    });
  }
  TM.on('time.phase', (e) => { if (e.to === 'dawn' && S() && S().favor) daily(TM.wdayOf(e.t)); });

  // ================= 來源 =================
  let lastNeg = null; // 同一刻、同一地方的多筆惡事只算最重的一筆（不存檔）
  TM.on('law.deed', (e) => {
    if (!e || !e.seen || !S()) return;
    const set = C.SET[e.id]; let n = C.DEED[e.id];
    if (n === undefined && set === undefined) return;
    if (e.id === 'give_potion' && e.bld) return; // 行醫對症（route_heal.js 帶 bld 的送藥）由 heal.cured 算 +1，不重複
    const td = S().world && S().world.tide;
    const p = e.id === 'hold_tide' && td ? td.town : placeOf((e.bld && D.BUILDINGS[e.bld] && D.BUILDINGS[e.bld].place) || e.loc || S().loc);
    if (!p) return;
    if (set !== undefined) { add(p, 0, e.id, { set }); lastNeg = null; return; }
    if (n < 0) {
      const key = S().t + '@' + p;
      if (lastNeg && lastNeg.key === key) { if (n >= lastNeg.n) return; const d = n - lastNeg.n; lastNeg.n = n; n = d; }
      else lastNeg = { key, n };
    }
    add(p, n, e.id);
  });
  TM.on('quest.claimed', (e) => {
    if (!e || e.giver || !S()) return;
    const p = placeOf(e.loc || S().loc); if (p) add(p, C.QUEST, 'quest');
  });
  TM.on('heal.cured', (e) => {
    const B = e && e.patient && D.BUILDINGS[e.patient.entry]; const p = B ? placeOf(B.place) : null;
    if (p) add(p, e.patient.severe ? C.HEAL_SEVERE : C.HEAL, e.patient.severe ? 'heal_severe' : 'heal');
  });
  G.onEvent((id, d) => {
    if (!S() || !d) return;
    if (id === 'dyn.ev.start' && d.town) F().evTown[d.key] = d.town;
    if (id === 'dyn.ev.end') {
      const f = F(), t = f.evTown[d.key]; delete f.evTown[d.key];
      // shortcut: 現有動態事件都還沒有大小（tier 由 DEV-EVT-a 加），一律當小事件 +1；有 tier 後改看 EV[tier]
      if (t && C.EV_OK.includes(d.result)) add(t, C.EV.s, 'ev');
    }
  });

  // ================= 效果（4.1、4.2、4.4） =================
  // 價錢：只管「地方的店」；給 LAW.priceMult 的加法用。客棧住宿另看 lodge()；新任掌櫃 3 日內不給折扣（加價照樣）
  function priceAdd(B) {
    if (!B || B.faction === 'star' || B.faction === 'dawn' || B.type === 'inn') return 0;
    const p = placeOf(B.place || S().loc); if (!p || C.PLACES[p].noPrice) return 0;
    const m = at(C.PRICE, p); if (m === undefined) return 0;
    const NPC = window.SHL_NPC;
    if (m < 1 && B.npc && NPC && NPC.fresh(B.npc)) return 0;
    return m - 1;
  }
  // 住：仇視 ×1.5；熟面以上 −1 兩
  function lodge(n, loc) {
    const m = at(C.LODGE, placeOf(loc || S().loc)); if (m === undefined) return n;
    return m > 0 ? Math.round(n * m) : Math.max(0, n + m);
  }
  // 打聽：{ cost, free, none }。熟面以上 3 兩；冷淡取消每日免費那則；仇視不賣
  function rumor(cost, loc) {
    const p = placeOf(loc || S().loc), t = p ? tier(p) : 'plain';
    const c = at(C.RUMOR_COST, p);
    return { cost: c === undefined ? cost : Math.min(cost, c), free: t !== 'cold' && t !== 'hate', none: t === 'hate' };
  }
  // 委託板每日張數（Q8）
  function questMax(town, base) {
    const t = tier(town); if (t === 'hate') return C.QUEST_HATE;
    const a = pickT(C.QUEST_ADD, t); return a ? Math.min(C.QUEST_MAX, base + a) : base;
  }
  // 委託賞金倍率（第 10 節末）：只算委託板自己發的（收購、獵殺、送貨）；承接時寫進 q.fm，之後不回頭改
  const boardQ = (q) => !q.giver && !q.fixed && !q.extra && ['collect', 'kill', 'deliver'].includes(q.kind);
  function questMult(q) {
    if (q.fm !== undefined) return q.fm;
    if (!boardQ(q)) return 1;
    const m = at(C.QUEST_PAY, q.town); return m === undefined ? 1 : m;
  }
  function questTaken(q) { if (boardQ(q)) q.fm = questMult(q); }
  const informP = (loc) => at(C.INFORM, placeOf(loc)) || 0;
  const cover = (loc) => at(C.COVER, placeOf(loc)) || 1;
  const informerMult = (p) => at(C.INFORMER_MULT, p || 'huiyao') || 1;
  // 進鎮告發（4.4）：在該地方的管轄有通緝（≥1 檔）、冷淡 10%／仇視 30%，當場來一次盤查；不加 W
  let skip = null; // 盤查完回到鎮上（then: 'enter'）那一次不再擲
  function entered(id) {
    if (skip === id) { skip = null; return; }
    const p = informP(id), Lw = LAW(); if (!p || !Lw) return;
    const jur = Lw.jurAt(id), w = S().wanted[jur];
    if (!(w && w.tier >= 1) || K.rnd() >= p) return;
    skip = id; K.log(STR.inform, 'bad');
    Lw.openCheck(id, jur, [], { title: tx(STR.informTitle, { place: nm(id) }), then: 'enter' });
  }
  function personal(pid) { const N = window.SHL_NPC; return N && N.personal ? N.personal(pid) : 0; } // 個人交情接口（第 6 節）：DEV-NPC-B1 的關係（js/npcb.js）；沒載入時 0

  // ================= 顯示（2.4） =================
  const callOf = (p) => STR.call[tier(p)];
  function noteText(p) { return tx(STR.note, { place: nm(p), call: callOf(p) }); }
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  function journalHtml() {
    const f = (S() && S().favor) || { log: {} };
    let h = '<p class="sub">' + STR.head + '</p>';
    Object.keys(C.PLACES).forEach((p) => {
      const v = of(p), t = tier(p), L = (f.log && f.log[p]) || [];
      const w = Math.round(Math.abs(v) / 2), bar = '<span style="display:inline-block;width:100px;height:6px;background:rgba(255,255,255,.12);vertical-align:middle;position:relative"><i style="position:absolute;top:0;height:6px;' + (v >= 0 ? 'left:50px;background:var(--gold)' : 'right:50px;background:var(--red)') + ';width:' + w + 'px"></i></span>';
      h += '<details class="jrow" data-testid="fav-' + p + '"><summary><b>' + esc(nm(p)) + '</b>　<span class="' + (v > 0 ? 'jade' : v < 0 ? 'red' : 'sub') + '" data-testid="fav-tier-' + p + '">' + STR.tier[t] + '・' + STR.call[t] + '</span>　<span class="sub" data-testid="fav-v-' + p + '">' + v + '</span>　' + bar + '</summary>'
        + (L.length ? L.slice().reverse().map((x) => '<p class="sub">第 ' + x[0] + ' 日　' + esc(STR.why[x[2]] || x[2]) + '　' + (x[1] > 0 ? '+' : '−') + Math.abs(x[1]) + '</p>').join('') : '<p class="sub">' + STR.none + '</p>') + '</details>';
    });
    return h;
  }

  const api = { add, of, tier, tierOfV, placeOf, priceAdd, lodge, rumor, questMax, questMult, questTaken, cover, informP, informerMult, entered, personal,
    daily, noteText, callOf, journalHtml, tabName: () => STR.tab, F, PLACES: Object.keys(C.PLACES) };
  return api;
})();
