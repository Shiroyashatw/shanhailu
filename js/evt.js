/* 《山海錄》大事件的階段機（DEV-EVT-a 框架；依據 docs/specs/SPEC-EVT.md 第 4 節）
 * 小、中事件照用 js/dyn_town.js、js/dyn_events.js（每件有 tier）；大事件在這一檔：資料在 js/evt_data.js（D.EVT_BIG、D.EVT_ACTS），
 *   掛在 DYN.tickHooks.post（每日：階段推進 → 隨機與曆法觸發），只用 SHL_DYN 的公開接口（addPulse、addMod、offHooks、bldActs、queue、law…）。
 * 擲骰：觸發一律世界擲骰 wrnd（標籤 evt-<id>-<town>）；不吃 S.rng。
 * 告知（4.7）：前兆與進行中的傳聞（evt 題材，game.js newRumor 問 rumorOf）、委託板置頂告示（boardHtml）、街上告示排第一（包 DYN.townEvents）、
 *   地圖鎮旁角標（包 DYN.mapPoints，state 'evt'）、記事世間誌頁上方的「大事」（histHtml，npc.js 呼叫）。
 * 存檔 S.evt（缺就補空，不回補過去）：{ seq, big[{ id, key, town, region, born, stage, stageDay, until, d{…}, acts{行動: 日} }], cd{ key: 日, 'big@any': 日, 'delay:key': 日 },
 *   hist[{ day, key, town, result, line }]（≤ 40）, fest, favorHook{ 地方: n }（SPEC-FAVOR 上線前的空轉計數）, title }
 * 對外事件（K.gameEvent）：evt.start、evt.stage、evt.end。
 */
'use strict';

window.SHL_EVT = (function () {
  const G = window.SHL, D = window.SHL_DATA, TM = window.SHL_TIME, DYN = window.SHL_DYN;
  if (!G || !G._k || !DYN || !D.EVT) return null;
  const K = G._k, C = D.EVT, BIG = D.EVT_BIG, ACTS = D.EVT_ACTS, STR = D.EVT_STR;
  const S = () => K.S;
  const today = () => K.dayOf(S().t);
  const tOfDay = (d) => (d - 1) * 1440;
  const r2 = (x) => Math.round(x * 100) / 100;
  const tx = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] !== undefined ? v[k] : m));
  const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const nm = (id) => (D.NODES[id] ? D.NODES[id].name : id);
  const FN = {}; // 處理器：FN.<fn> = { start, day, stage, act, fx, mult, judge, end, view }

  // ================= 存檔 =================
  function X() { const s = S(); if (!s.evt) s.evt = { seq: 0, big: [], cd: {}, hist: [], fest: null, favorHook: {}, title: null }; return s.evt; }
  const live = () => X().big.filter((e) => BIG[e.key]); // 資料拿掉的事件（存檔裡還有）不畫、不算，下一個日結收掉
  const def = (e) => BIG[e.key];
  const H = (e) => FN[def(e).fn] || {};
  const call = (e, f, ...a) => (H(e)[f] ? H(e)[f](e, ...a) : undefined);
  const stageOf = (e) => def(e).stages[e.stage];
  const stageEnd = (e) => e.stageDay + stageOf(e).days - 1;
  const towns = (e) => [e.town].concat(e.d.spill || []);
  function affects(tid) { const s = S(); return !!(s && s.evt) && s.evt.big.some((e) => BIG[e.key] && towns(e).includes(tid)); }
  const vars = (e, o) => Object.assign({}, e.d, { town: nm(e.town), name: def(e).name, stage: stageName(e) }, o || {});
  const stageName = (e) => stageOf(e).name || stageOf(e).k;

  // ================= 好感（SPEC-FAVOR 沒有時記鉤子，1.2） =================
  function favor(place, n, why) {
    const F = window.SHL_FAVOR;
    if (F && typeof F.add === 'function') return F.add(place, n, why, { nocap: true }); // 大事件的獎不受每日上限（SPEC-FAVOR 3.2）
    const h = X().favorHook; h[place] = r2((h[place] || 0) + n);
  }

  // ================= 效果（4.2 fx） =================
  function bids(tid, f) {
    if (f.bid) return [].concat(f.bid);
    const P = D.PLACES[tid]; if (!P) return [];
    return P.buildings.filter((b) => (f.bldType || []).includes(D.BUILDINGS[b].type));
  }
  function fx(e, list, d, until) {
    (list || []).forEach((f) => {
      const tid = f.town || e.town, to = f.days ? d + f.days - 1 : until;
      switch (f.k) {
        case 'pulse': DYN.addPulse(tid, { P: f.P || 0, O: f.O || 0 }); break;
        case 'off': case 'tax': DYN.addMod({ k: 'evtOff', town: tid, P: f.P || 0, O: f.O || 0, tax: f.k === 'tax' ? f.v : 1, until: to }); break;
        case 'price': bids(tid, f).forEach((bid) => DYN.addMod({ k: 'price', bid, item: f.item || null, v: f.v, until: to })); break;
        case 'queue': DYN.queue({ kind: f.kind, block: f.block || D.DYN.NODE_BLOCK[tid], why: f.why || e.key, town: tid }); break;
        case 'favor': favor(tid, f.n, f.why || e.key); break;
        case 'rep': K.addRep(f.f, f.n); break;
        case 'law': DYN.law(f.id, Object.assign({ seen: true }, f.ctx || {})); break;
        case 'silver': S().silver += f.n; break;
        case 'set': Object.assign(e.d, f.d); break;
        case 'add': Object.keys(f.d).forEach((k) => { e.d[k] = r2((e.d[k] || 0) + f.d[k]); }); break;
        case 'chain': start(f.id, f.town || tid, d); break;
        case 'rumor': break; // 本階段的傳聞權重 ×3（rumorOf 讀）
        default: call(e, 'fx', f, d);
      }
    });
  }
  DYN.offHooks.push((d, add) => { DYN.X().mods.forEach((m) => { if (m.k === 'evtOff' && m.until >= d) add({ town: m.town, P: m.P, O: m.O, tax: m.tax !== 1 ? m.tax : 0 }); }); });

  // ================= 開始、推進、結束 =================
  function start(key, town, d, o) {
    const Dd = BIG[key]; if (!Dd || !Dd.stages || !Dd.stages.length) return null;
    if (d === undefined) d = today();
    const x = X(), total = Dd.stages.reduce((a, s) => a + s.days, 0);
    const e = Object.assign({ id: 'b' + (++x.seq), key, town, region: C.REGION, born: d, stage: 0, stageDay: d, until: d + total - 1, d: JSON.parse(JSON.stringify(Dd.init || {})), acts: {} }, o || {});
    x.big.push(e);
    call(e, 'start', d);
    fx(e, stageOf(e).fx, d, stageEnd(e));
    K.gameEvent('evt.start', { id: e.id, key, town, tier: 'l' });
    if (DYN.inTownNow()) K.log(tx(STR.start, vars(e)));
    return e;
  }
  function advance(e, d) {
    const from = e.stage; e.stage++; e.stageDay = d;
    fx(e, stageOf(e).fx, d, stageEnd(e));
    call(e, 'stage', from, e.stage, d);
    K.gameEvent('evt.stage', { id: e.id, key: e.key, town: e.town, from, to: e.stage });
    if (DYN.inTownNow()) K.log(tx(STR.stage, vars(e)));
  }
  function cond(e, c) {
    return Object.keys(c || {}).every((k) => {
      const m = /^(\w+?)(Le|Ge|Lt|Gt|Eq)$/.exec(k), w = c[k];
      if (!m) return e.d[k] === w;
      const v = +(e.d[m[1]] || 0);
      return m[2] === 'Le' ? v <= w : m[2] === 'Ge' ? v >= w : m[2] === 'Lt' ? v < w : m[2] === 'Gt' ? v > w : v === w;
    });
  }
  function judge(e) {
    const ends = def(e).ends || [], r = call(e, 'judge');
    if (r) return ends.find((x) => x.k === r) || { k: r };
    return ends.find((x) => cond(e, x.if)) || { k: 'end' };
  }
  function finish(e, d) {
    const x = X(), Dd = def(e), r = judge(e);
    x.big = x.big.filter((y) => y !== e);
    fx(e, r.fx, d, d);
    call(e, 'end', r.k, d);
    const line = tx(r.line || Dd.line || STR.endLine, vars(e, { result: r.name || r.k }));
    x.hist.push({ day: d, key: e.key, town: e.town, result: r.k, line }); if (x.hist.length > C.HIST_MAX) x.hist.shift();
    const W = Dd.when || {};
    if (W.kind === 'random') { x.cd['big@any'] = d + C.GAP_AFTER; if (W.gap) x.cd[e.key] = d + W.gap; }
    K.gameEvent('evt.end', { id: e.id, key: e.key, town: e.town, result: r.k });
    if (DYN.inTownNow()) K.log(tx(STR.end, { line }));
    return r;
  }
  function tick(d) {
    X().big = live();
    live().forEach((e) => {
      if (d > stageEnd(e)) { if (e.stage + 1 >= def(e).stages.length) { finish(e, d); return; } advance(e, d); }
      call(e, 'day', d);
    });
    roll(d);
  }
  DYN.tickHooks.post.push(tick);

  // ================= 觸發（4.4：灰窯原同時 1 件、同一日 ≤ 1；隨機大事件結束後 20 日不生；曆法那天同鎮有大事件 → 延後 10 日） =================
  const MULT = {
    season: (m, tid, d) => m.v[TM.seasonOf(tOfDay(d))],
    afterTyphoon: (m, tid, d) => (DYN.since('typhoon', tOfDay(d) + 720) <= m.days ? m.v : 1),
    hurtWithin: (m, tid, d) => { const h = (DYN.X().x.hurtDay || {})[tid]; return (S().world.hurt[tid] || 0) >= d || (h && d - h <= m.days) ? m.v : 1; },
    ruinNear: (m, tid) => (DYN.sites().some((s) => s.kind === 'ruin' && s.town === tid && DYN.live(s)) ? m.v : 1),
    refugeeCamp: (m, tid) => (tid === m.town && ((S().world.refugee || {}).camp || 0) >= m.ge ? m.v : 1),
    P_lt: (m, tid) => { const t = K.townOf(tid); return t && t.P < m.v ? m.mul : 1; },
  };
  function pOf(key, tid, d) {
    const W = BIG[key].when, P = W.p || {}; let p = P.base || 0;
    (W.mult || []).forEach((m) => { const f = MULT[m.if]; const H0 = FN[BIG[key].fn]; p *= f ? f(m, tid, d) : H0 && H0.mult ? H0.mult(m, tid, d) : 1; });
    return Math.min(P.cap === undefined ? 1 : P.cap, p);
  }
  function roll(d) {
    const x = X(), t = tOfDay(d);
    Object.keys(BIG).forEach((key) => {
      const W = BIG[key].when || {}; if (W.kind !== 'cal') return;
      const due = (TM.seasonOf(t) === W.season && TM.dayOfSeason(t) === W.day) || x.cd['delay:' + key] === d;
      if (!due || live().some((e) => e.key === key)) return;
      if (live().some((e) => towns(e).includes(W.town))) { x.cd['delay:' + key] = d + C.CAL_DELAY; return; }
      delete x.cd['delay:' + key]; start(key, W.town, d);
    });
    if (live().some((e) => (BIG[e.key].when || {}).kind !== 'fest') || (x.cd['big@any'] || 0) >= d) return; // 灰窯原同時 1 件（曆法的那條線進行中也不生隨機的；九 6：大會不算）
    for (const key of Object.keys(BIG)) {
      const W = BIG[key].when || {};
      if (W.kind !== 'random' || d < (W.notBefore || 0) || (x.cd[key] || 0) >= d) continue;
      for (const tid of W.towns || []) if (K.wrnd('evt-' + key + '-' + tid, d, 0) < pOf(key, tid, d)) { start(key, tid, d); return; }
    }
  }

  // ================= 玩家的行動（建築的「動靜」面板；4.2 acts） =================
  function actsOf(e) { return (stageOf(e).acts || []).filter((k) => ACTS[k]); }
  function actHere(A, bid) { const W = A.where || {}; return (W.bld || []).includes(bid) || (W.bldType || []).includes(D.BUILDINGS[bid].type); }
  DYN.bldActs.push((bid) => {
    const st = S(), out = [], B = D.BUILDINGS[bid]; if (!st.evt || !B) return out;
    live().forEach((e) => {
      if (!towns(e).includes(st.loc) || B.place !== st.loc) return;
      actsOf(e).forEach((k) => {
        const A = ACTS[k], did = A.daily && e.acts[k] === today(); if (!actHere(A, bid) || (H(e).hide && H(e).hide(e, k, bid))) return; // hide：處理器可以藏掉某處的行動（DEV-EVT-b：被波及的鎮沒有疫棚）
        out.push({ k: e.id + ':' + k, label: '〔' + def(e).name + '〕' + A.label, note: did ? STR.done : A.note || '', off: !!did, run: () => runAct(e, k) });
      });
    });
    return out;
  });
  function runAct(e, k) {
    const st = S(), A = ACTS[k], N = A.need || {};
    if (A.daily && e.acts[k] === today()) return STR.done;
    if (N.silver && st.silver < N.silver) return STR.noSilver;
    if (N.item && K.countItem(N.item[0]) < N.item[1]) return STR.noItem;
    if (N.silver) st.silver -= N.silver;
    if (N.item) K.removeItem(N.item[0], N.item[1]);
    if (A.h) { K.passTime(A.h, { exposure: 'town' }); if (st.dead) return ''; }
    e.acts[k] = today();
    fx(e, A.fx, today(), stageEnd(e));
    const [fk, fm] = A.fn ? String(A.fn).split('.') : [], Hf = fk && FN[fk];
    const r = Hf && Hf[fm || 'act'] ? Hf[fm || 'act'](e, k, { bid: st.townTab }) : null;
    const t = r || A.done || STR.ok; K.log(t, 'good'); return t;
  }

  // ================= 告知（4.7） =================
  // 傳聞：game.js newRumor 先問 rumorOf()；有進行中的大事件、還沒有它的傳聞 → 加一個 evt 題材（前兆 ×3）
  function rumorOf() {
    const s = S(); if (!s || !s.evt) return null;
    const e = live().find((y) => !s.rumors.some((r) => r.kind === 'evt' && r.evt === y.id)); if (!e) return null;
    return { e, w: C.RUMOR_W * ((stageOf(e).fx || []).some((f) => f.k === 'rumor') ? C.OMEN_MULT : 1) };
  }
  function rumor(o, addRumor) {
    const e = o.e, r = addRumor('evt', e.town, 'true');
    r.evt = e.id; r.text = tx((def(e).rumor || {})[stageOf(e).k] || STR.rumor, vars(e));
    return r;
  }
  function view(e) { const v = call(e, 'view'); return typeof v === 'string' ? v : ''; }
  function line2(e, day) { return tx(STR.stageN, { i: e.stage + 1, n: def(e).stages.length, stage: stageName(e) }) + '・' + tx(STR.left, { n: Math.max(1, e.until - day + 1) }); }
  // 委託板置頂告示（不佔每日 3 張）
  function boardHtml(S0) {
    if (!S0.evt) return '';
    const day = K.dayOf(S0.t);
    return live().filter((e) => (def(e).notice || {}).board !== false).map((e) => {
      const v = view(e);
      return '<div class="qsheet evtpin" data-testid="evt-board-' + e.id + '" style="border-color:var(--gold)"><div class="qtar"><span class="ql">' + STR.board + '</span><b>' + esc(nm(e.town) + '・' + def(e).name) + '</b></div>'
        + '<div class="qwhere">' + esc(line2(e, day)) + '</div>' + (v ? '<div class="qwhere" data-testid="evt-board-view">' + esc(v) + '</div>' : '') + '</div>';
    }).join('');
  }
  // 街上告示：大事件排第一；別鎮進行中的中事件也貼（3.1：中事件其他鎮也聽得到）（ui_dyn.js townNote 讀 DYN.townEvents）
  const baseTownEvents = DYN.townEvents;
  DYN.townEvents = (tid) => {
    const s = S(), mine = s && s.evt ? live().filter((e) => towns(e).includes(tid) || (def(e).notice || {}).rumorTowns === 'all').map((e) => ({ key: e.key, name: '〔' + STR.tag + '〕' + def(e).name, bld: towns(e).includes(tid) ? '' : nm(e.town), src: 'evt' })) : [];
    const mid = s && s.dyn ? s.dyn.ev.filter((e) => e.state === 'open' && e.town !== tid && D.NODES[e.town] && (e.src === 'town' || e.src === 'fac') && (DYN.EVDEF[e.key] || {}).tier === 'm').map((e) => ({ key: e.key, name: DYN.EVDEF[e.key].name, bld: nm(e.town), src: e.src })) : [];
    return mine.concat(baseTownEvents ? baseTownEvents(tid) : [], mid);
  };
  // 地圖角標：鎮座標偏右上，用既有圖示
  const baseMapPoints = DYN.mapPoints;
  DYN.mapPoints = () => {
    const out = baseMapPoints(), s = S(); if (!s || !s.evt) return out;
    const day = K.dayOf(s.t);
    live().forEach((e) => {
      const N = D.NODES[e.town], ic = (def(e).notice || {}).map; if (!N || !ic) return;
      out.push({ id: 'evt-' + e.id, x: N.x + C.MAP_OFF[0], y: N.y + C.MAP_OFF[1], name: def(e).name, kind: STR.tag, icon: ic, state: 'evt', status: STR.live, travel: null, near: e.town, tip: nm(e.town) + '・' + def(e).name + '：' + line2(e, day) });
    });
    return out;
  };
  // 記事世間誌頁上方的「大事」：進行中的大事件，以及 S.evt.hist 最近 10 筆
  function histHtml() {
    const s = S(); if (!s) return '';
    const x = X(), day = K.dayOf(s.t);
    let h = '<h3>' + STR.histHead + '</h3><div data-testid="evt-hist">';
    live().forEach((e) => { const v = view(e); h += '<div class="jrow" data-testid="evt-live-' + e.id + '"><div><b>' + esc(nm(e.town) + '・' + def(e).name) + '</b>　' + esc(line2(e, day) + (v ? '・' + v : '')) + '</div></div>'; });
    const L = x.hist.slice(-C.HIST_SHOW).reverse();
    L.forEach((r) => { h += '<div class="jrow"><div><span class="sub">第 ' + r.day + ' 日</span>　' + esc(r.line) + '</div></div>'; });
    if (!live().length && !L.length) h += '<p class="sub">' + STR.histNone + '</p>';
    return h + '</div>';
  }

  return { FN, X, affects, start, tick, roll, favor, rumorOf, rumor, boardHtml, histHtml, live: () => live(), pOf, MULT };
})();
