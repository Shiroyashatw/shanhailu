/* 《山海錄》身分與階級框架（DEV-ROUTE；依據 docs/specs/SPEC-ROUTE.md v0.1 第 3、4、5、7 節）
 * 規則都在這一檔；game.js 只在幾個掛點呼叫這裡（_attachRoute），ui.js 只在幾個地方插入這裡產生的畫面。
 * 資料在 js/route_data.js（D.ROUTE、D.ROUTES、D.ROUTE_STR）。各身分的專屬玩法另開檔登記（窯幫探脈：js/route_kiln.js）。
 *
 * 存檔欄位（缺欄位讀檔時以預設補，不升 SCHEMA；只有第一次「寫」才建立，沒入會的人存檔完全不變）：
 *   S.ident = { main: { f, rank, since, feats } | null,       正式身分槽（第 3–5 級升正式起）
 *               guilds: { f: { rank, since, feats } },         行會槽（可兼任，不設上限：SPEC-ROUTE 題 1 取 ★甲）
 *               outer: { f: { rank: 0, since, feats } },        第 3–5 級的外圍（不佔槽）
 *               hist: { f: { feats, left } },                  退會紀錄（功績保留，再入可直接提升階）
 *               mainLeft: { f, day } | null,                    大勢力退出日（30 日內不能升別的正式身分）
 *               tally: { key: n },                              功績計數（dig:<地點>:<物品>、order:<勢力>…）
 *               taken: { 差事單 id: true },                     今天已接走的差事單（隔日清掉）
 *               x: { … } }                                      專屬玩法自己的欄位（例如窯幫的 probe、veins）
 *   S.jobs = [ { id, f, entry, kind, item, n, to, hours, worked, pay: { silver, rep }, taken, due, title } ]
 *
 * 延伸接口（3.8）：
 *   ROUTE.jobKind(id, 處理器)        新的差事種類：登記就能用（make／title／pay／onTake／ready／consume／onDone／onDrop／act）
 *   ROUTE.action(id, 定義)           專屬動作：{ f, skill, where: 'wild'|'entry', label, note, tip, check, run }，依階級（skill 好處）顯示
 *   ROUTE.view(id, 定義)／openView(id)  專屬畫面（DEV-HEAL 補）：在入口的行會總覽裡換成一頁自己的畫面（行醫的病患清單），
 *                                    定義 { f, title(f), html(f, arg), act(arg) }；框架負責標題、訊息列與「返回」，按鈕用 data-v="vx:…" 交回 act
 *   ROUTE.pointSource(fn)            臨時採集點來源：fn(loc) → 採集點陣列（窯幫的新礦脈）
 *   ROUTE.rankOf(f)／hasRank(f, n)   -1＝未入；0 外圍、1 正式、2 核心
 *   ROUTE.feat(f, id)／hasFeat       功績旗標；ROUTE.tally(key, n) 功績計數
 *   修正器（Time.mod）：route.jobCount、route.jobCap、route.jobSilver、route.jobRep、route.sellMult、route.buyMult、route.repGate
 *   事件（Time.emit）：route.join、route.rank、route.leave、route.jobTake、route.jobDone、route.jobExpire；每日刷新掛 time.newDay
 */
'use strict';

window.SHL_ROUTE = (function () {
  const G = window.SHL, D = window.SHL_DATA, TM = window.SHL_TIME, K = G._k;
  const C = D.ROUTE, STR = D.ROUTE_STR;
  const tx = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] !== undefined ? v[k] : m));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const r2 = (x) => Math.round(x * 100) / 100;
  const S = () => K.S;
  const day = () => K.dayOf(S().t);
  const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ================= 存檔欄位：讀用預設、寫才建立 =================
  const BLANK = Object.freeze({ main: null, guilds: Object.freeze({}), outer: Object.freeze({}), hist: Object.freeze({}), mainLeft: null, tally: Object.freeze({}), taken: Object.freeze({}), x: Object.freeze({}), pend: Object.freeze({}) });
  function I() { const s = S(); return (s && s.ident) || BLANK; }
  function jobs() { const s = S(); return (s && s.jobs) || []; }
  function ensure(st) {
    st = st || S(); if (!st) return st;
    if (!st.ident || typeof st.ident !== 'object') st.ident = {};
    const d = { main: null, guilds: {}, outer: {}, hist: {}, mainLeft: null, tally: {}, taken: {}, x: {}, pend: {} };
    Object.keys(d).forEach((k) => { if (st.ident[k] === undefined) st.ident[k] = d[k]; });
    if (!Array.isArray(st.jobs)) st.jobs = [];
    return st;
  }
  const W = () => ensure(S()).ident;

  // ================= 勢力與身分資料 =================
  function R(f) { return D.ROUTES[f] || null; }
  function fname(f) {
    const r = R(f), WF = window.SHL_WORLD && window.SHL_WORLD.FACTIONS;
    return (r && r.name) || (WF && WF[f] && WF[f].name) || (D.FACTIONS[f] && D.FACTIONS[f].name) || (r && r.short) || f;
  }
  function rankName(f, rank) { const r = R(f); return r && rank >= 0 ? r.ranks[rank] : STR.none; }
  function rankTag(f, rank) { const r = R(f); return ((r && r.rankTags) || STR.rankTag)[rank]; } // DEV-MIL：軍階有四階（外圍、兵、伍長、什長），各自標框架的哪一階
  // 成員紀錄：正式身分槽 → 行會槽 → 外圍
  function mem(f) { const id = I(); if (id.main && id.main.f === f) return id.main; return id.guilds[f] || id.outer[f] || null; }
  function rankOf(f) { const m = mem(f); return m ? m.rank : -1; }
  function hasRank(f, n) { return rankOf(f) >= (n || 0); }
  function members() {
    const id = I(), out = [];
    if (id.main) out.push(id.main.f);
    Object.keys(id.guilds).forEach((f) => out.push(f));
    Object.keys(id.outer).forEach((f) => { if (!out.includes(f)) out.push(f); });
    return out.filter((f) => R(f));
  }
  // DEV-EVIL-HS：repFrom 'black.rep'＝門功直接讀黑水聲望（SPEC-EVIL 4.1、5.2；只增不減，差事逾期不扣）
  const blackRep = (f) => R(f) && R(f).repFrom === 'black.rep';
  function repOf(f) { return blackRep(f) ? ((S() && S().black && S().black.rep) || 0) : K.repOf(f); }
  // 聲望：沿用 S.rep（題 6 ★甲）；新勢力各加一欄。D.FACTIONS 有的（破曉、天星、鴉衛）走原本的 addRep（門檻日誌照舊）
  function gainRep(f, n) {
    if (!n || (blackRep(f) && n < 0)) return;
    const s = S(), from = repOf(f);
    if (blackRep(f)) window.SHL_BLACK.addRep(n);
    else if (D.FACTIONS[f]) K.addRep(f, n); else s.rep[f] = r2(from + n);
    K.log(tx(STR.log.rep, { name: fname(f), from: Math.floor(from * 100) / 100, to: repOf(f) }), n > 0 ? 'good' : 'bad');
  }
  // DEV-DARK-a（SPEC-DARK 第 9 節、Q8）：勢力鉤子。成員直接加聲望；不是成員（或勢力還沒上線）記在 S.ident.pend[f]，入會那一刻補 min(pend, 6)
  function hookRep(f, n) {
    if (!n) return;
    if (R(f) && rankOf(f) >= 0) return gainRep(f, n);
    const p = W().pend || (W().pend = {}); p[f] = r2((p[f] || 0) + n);
  }

  // ================= 入口 =================
  function placeOf(e) {
    if (D.BUILDINGS[e]) return D.BUILDINGS[e].place;
    return Object.keys(D.PLACES).find((p) => (D.PLACES[p].street || []).includes(e)) || null;
  }
  function entryName(e) {
    const B = D.BUILDINGS[e];
    if (B) return (B.place === 'poxiao' ? '破曉營' : D.NODES[B.place].name) + B.name;
    return D.NPCS[e] ? D.NPCS[e].name : e;
  }
  function entryWho(e) { const B = D.BUILDINGS[e]; return D.NPCS[B ? B.npc : e] ? D.NPCS[B ? B.npc : e].name : e; }
  function atEntry(e) {
    const s = S(); if (!s || s.scene !== 'town' || s.loc !== placeOf(e)) return false;
    return D.BUILDINGS[e] ? s.townTab === e : s.street === e;
  }
  function hereEntry(f) { const r = R(f); return r ? r.entries.find(atEntry) || null : null; }
  // 現在所在的入口上掛了哪些勢力
  function routesHere() { return Object.keys(D.ROUTES).filter((f) => hereEntry(f)); }
  function routesAt(e) { return Object.keys(D.ROUTES).filter((f) => R(f).entries.includes(e)); }
  function entryShut(e) { return D.BUILDINGS[e] && !G.isOpen(e); }

  // ================= 善惡段（接 js/law.js；沒載入時視為常人） =================
  function karmaTier() { const s = S(); return (s && s.karma && s.karma.tier) || 'normal'; }
  const KARMA_NAME = (t) => (D.LAW_STR && D.LAW_STR.karma && D.LAW_STR.karma[t]) || t;

  // ================= 好處（3.5）：每階累加，同 key 的取最高階那一條 =================
  function perksOf(f) {
    const r = R(f), rk = rankOf(f); if (!r || rk < 0) return [];
    if (r.perkKarma && !r.perkKarma.includes(karmaTier())) return [];
    const out = [], byKey = {};
    for (let i = 0; i <= rk; i++) (r.perks[i] || []).forEach((p) => {
      if (p.key) { const k = p.kind + ':' + p.key; if (byKey[k] !== undefined) out[byKey[k]] = null; byKey[k] = out.length; }
      out.push(Object.assign({ f, rank: i }, p));
    });
    return out.filter(Boolean);
  }
  function allPerks() { let a = []; members().forEach((f) => (a = a.concat(perksOf(f)))); return a; }
  function hasSkill(id) { return allPerks().some((p) => p.kind === 'skill' && p.id === id); }
  function atMatch(p, B) { return !p.at || p.at.includes(B.type) || p.at.includes(B.id); }
  function bldOf(B) { return B && !B.id ? Object.assign({ id: Object.keys(D.BUILDINGS).find((k) => D.BUILDINGS[k] === B) }, B) : B; }
  // 收購價倍率（game.js sellPrice 掛點；只在店裡、只對非裝備）
  function sellMult(it, B) {
    if (!it || !B) return 1;
    if (it.k === 'eq') return TM.modMul('route.eqSell', { it, bid: bldOf(B).id, B: bldOf(B) }); // DEV-FORGE：兵甲只走修正器（洪爐會的落款價差、同店上限）
    const b = bldOf(B), cls = D.ITEM_CLASS[it.k];
    let m = 1;
    allPerks().forEach((p) => { if (p.kind === 'sell' && atMatch(p, b) && ((p.cls && p.cls.includes(cls)) || (p.items && p.items.includes(it.k)))) m *= p.mult; });
    return m * TM.modMul('route.sellMult', { it, bid: b.id, B: b });
  }
  function buyMult(row, B) {
    if (!B) return 1;
    const b = bldOf(B); let m = 1;
    allPerks().forEach((p) => { if (p.kind === 'buy' && atMatch(p, b) && (!p.items || (row && row.it && p.items.includes(row.it.k)))) m *= p.mult; });
    return m * TM.modMul('route.buyMult', { row, bid: b.id, B: b });
  }
  function svcMult(svc) { let m = 1; allPerks().forEach((p) => { if (p.kind === 'service' && p.svc === svc) m *= p.mult; }); return m; }
  function ptBonus(loc, pt) { let n = 0; allPerks().forEach((p) => { if (p.kind === 'point' && p.loc === loc && p.pt === pt) n += p.add; }); return n; }
  function fatMult(gkind) { let m = 1; allPerks().forEach((p) => { if (p.kind === 'gatherFat' && p.gkind === gkind) m *= p.mult; }); return m; }
  function rockSafe() { return allPerks().some((p) => p.kind === 'rockSafe'); }
  // 額外採集點：門路（access）＋登記的臨時來源（新礦脈）；game.js extraPoints 掛點
  const pointSrc = [];
  function pointSource(fn) { pointSrc.push(fn); }
  function extraPoints(loc) {
    let a = allPerks().filter((p) => p.kind === 'access' && p.point && p.point.loc === loc).map((p) => p.point);
    pointSrc.forEach((fn) => { a = a.concat(fn(loc) || []); });
    return a;
  }

  // ================= 功績（旗標與計數） =================
  function tally(key, n) { const t = W().tally; t[key] = (t[key] || 0) + (n || 1); }
  function tallyOf(key) { return I().tally[key] || 0; }
  function hasFeat(f, id) { const m = mem(f); return !!(m && m.feats && m.feats.includes(id)); }
  function feat(f, id) { const m = mem(f); if (!m) return false; if (!m.feats) m.feats = []; if (!m.feats.includes(id)) m.feats.push(id); return true; }
  // 功績達成：記過旗標；或只有計數（沒有 give）的，計數到了就算
  function featDone(f, ft) { return !ft || hasFeat(f, ft.id) || (!ft.give && ft.count && tallyOf(ft.count.key) >= ft.count.n); }
  function itemsTxt(o) { return Object.keys(o).map((k) => D.ITEMS[k].name + ' ×' + o[k]).join('、'); }
  function lackTxt(o) { return Object.keys(o).filter((k) => K.countItem(k) < o[k]).map((k) => D.ITEMS[k].name + ' ' + K.countItem(k) + '/' + o[k]).join('、'); }

  // ================= 差事種類（可擴充：登記處理器就能用） =================
  const KINDS = {};
  function jobKind(id, h) { KINDS[id] = h; }
  function priceAt(e, k) { const P = D.PLACES[placeOf(e)], N = D.NODES[placeOf(e)]; const T = D.PRICES[P ? P.price : (N && N.price) || 'huiyao']; return (T && T[k]) || 0; } // DEV-HUNT：地點模板的入口（獵棚）照最近那個鎮的行情
  function modPay(job, silver, rep) {
    const ctx = { f: job.f, job, kind: job.kind };
    return { silver: Math.max(0, Math.round(silver * TM.modMul('route.jobSilver', ctx))), rep: r2(rep * TM.modMul('route.jobRep', ctx)) };
  }
  function hasGoods(job) { return K.countItem(job.item) >= job.n; }
  const goodsReady = (job) => {
    if (!hereEntry(job.f)) return { ok: false, why: tx(STR.why.notHere, { name: fname(job.f) }) };
    return hasGoods(job) ? { ok: true } : { ok: false, why: tx(STR.why.lack, { lack: lackTxt({ [job.item]: job.n }) }) };
  };
  // 供料：交材料
  jobKind('supply', {
    title: (j) => tx(STR.jobTitle.supply, { item: D.ITEMS[j.item].name, n: j.n }),
    pay: (j) => { const P = C.PAY.supply; return modPay(j, Math.round(priceAt(j.entry, j.item) * j.n * P.mult) + P.add, (D.ITEMS[j.item].dl || 0) >= P.rareDl ? P.repRare : P.rep); },
    ready: goodsReady,
    consume: (j) => K.removeItem(j.item, j.n),
  });
  // 訂製：交成品；用該行會解鎖的配方做的聲望 +3（配方好處的 ids 有列這個成品時）
  jobKind('order', {
    title: (j) => tx(STR.jobTitle.order, { item: D.ITEMS[j.item].name, n: j.n }),
    pay: (j) => {
      const P = C.PAY.order, own = (R(j.f).perks || []).some((lv) => (lv || []).some((p) => p.kind === 'recipe' && (p.out || []).includes(j.item)));
      return modPay(j, Math.round(priceAt(j.entry, j.item) * j.n * P.mult) + P.add, own ? P.repOwn : P.rep);
    },
    ready: goodsReady,
    consume: (j) => K.removeItem(j.item, j.n),
    onDone: (j) => tally('order:' + j.f, j.n),
  });
  // 外勤（送）：接單時拿一個包，送到另一個入口
  jobKind('field', {
    make: (tpl, f, e, d, u) => { const others = R(f).entries.filter((x) => x !== e); return others.length ? { to: others[Math.floor(u * others.length)] } : null; },
    title: (j) => tx(STR.jobTitle.field, { item: D.ITEMS[j.item].name, to: entryName(j.to) }),
    pay: (j) => modPay(j, C.PAY.field.silver, C.PAY.field.rep),
    onTake: (j) => { const it = { k: j.item, n: 1 }; if (!K.canAdd(it)) return '行囊沒有空格放' + D.ITEMS[j.item].name + '。'; K.addItem(it); return null; },
    ready: (j) => (!atEntry(j.to) ? { ok: false, why: tx(STR.why.wrongEntry, { to: entryName(j.to) }) } : K.countItem(j.item) > 0 ? { ok: true } : { ok: false, why: tx(STR.why.lack, { lack: D.ITEMS[j.item].name }) }),
    consume: (j) => K.removeItem(j.item, 1),
    onDrop: (j) => { if (K.countItem(j.item) > 0) K.removeItem(j.item, 1); },
  });
  // 營生：在入口做工 N 小時（疲累照挖礦算），做完再交差
  jobKind('work', {
    make: (tpl) => ({ hours: tpl.hours || 4, worked: 0 }),
    title: (j) => tx(STR.jobTitle.work, { at: entryName(j.entry), h: j.hours }),
    pay: (j) => modPay(j, j.silver !== undefined ? j.silver : C.PAY.work.silverPerH * j.hours, j.rep !== undefined ? j.rep : C.PAY.work.repPerH * j.hours),
    ready: (j) => (!atEntry(j.entry) ? { ok: false, why: tx(STR.why.notHere, { name: entryName(j.entry) }) } : j.worked >= j.hours ? { ok: true } : { ok: false, why: '還沒做工。' }),
    consume: () => {},
    act: (j) => { if (!atEntry(j.entry) || j.worked >= j.hours) return false; K.passTime(j.hours, { fat: (K.gatherFat('ore') / 2) * j.hours }); if (!S().dead) j.worked = j.hours; return true; },
    actLabel: STR.act.work,
  });

  // ================= 差事單：每個入口每天 N 張（00:00 刷新），用世界擲骰產生（不吃 S.rng，沒入會的人行為完全不變） =================
  function templates(f, e) { const r = R(f); return (r.jobs || []).filter((t) => !t.off && KINDS[t.kind] && (!t.at || t.at.includes(e))); }
  function offers(f, e, d) {
    d = d === undefined ? day() : d;
    const r = R(f); if (!r || !r.entries.includes(e)) return [];
    const n = Math.max(0, Math.round(C.JOBS_PER_ENTRY * TM.modMul('route.jobCount', { f, entry: e, day: d })));
    const pool = templates(f, e).slice(), out = [], tag = 'route:' + f + ':' + e;
    const wOf = (t) => (t.w || 1) * TM.modMul('route.jobW', { f, entry: e, tpl: t }); // DEV-NPC-B3：首領「派差事」的權重 ×2
    for (let i = 0; out.length < n && pool.length && i < 32; i++) {
      const tot = pool.reduce((a, t) => a + wOf(t), 0); let u = K.wrnd(tag, d, i) * tot, k = 0;
      for (; k < pool.length - 1; k++) { u -= wOf(pool[k]); if (u < 0) break; }
      const tpl = pool.splice(k, 1)[0];
      const job = makeJob(f, e, tpl, d, K.wrnd(tag + ':x', d, i), f + ':' + e + ':' + d + ':' + out.length);
      if (job) out.push(job);
    }
    return out;
  }
  function makeJob(f, e, tpl, d, u, oid) {
    const H = KINDS[tpl.kind]; if (!H) return null;
    const extra = H.make ? H.make(tpl, f, e, d, u) : {};
    if (extra === null) return null;
    const j = Object.assign({ oid, f, entry: e, kind: tpl.kind, item: tpl.item, n: tpl.n || 1, min: tpl.min || 0 }, tpl.silver !== undefined ? { silver: tpl.silver } : {}, tpl.rep !== undefined ? { rep: tpl.rep } : {}, extra);
    j.title = H.title ? H.title(j) : tpl.kind;
    j.pay = H.pay ? H.pay(j) : { silver: 0, rep: 0 };
    return j;
  }
  function jobCap(f) { return Math.max(0, Math.round(C.JOB_CAP * TM.modMul('route.jobCap', { f }))); }
  function myJobs(f) { return jobs().filter((j) => !f || j.f === f); }
  function canTake(o) {
    const f = o.f;
    if (rankOf(f) < 0) return { ok: false, why: tx(STR.why.notMember, { name: fname(f) }) };
    if (!atEntry(o.entry)) return { ok: false, why: tx(STR.why.notHere, { name: entryName(o.entry) }) };
    if (entryShut(o.entry)) return { ok: false, why: tx(STR.why.closed, { name: entryName(o.entry) }) };
    if (I().taken[o.oid]) return { ok: false, why: STR.why.taken };
    if (rankOf(f) < o.min) return { ok: false, why: tx(STR.why.rankLow, { rank: rankName(f, o.min) }) };
    if (myJobs(f).length >= jobCap(f)) return { ok: false, why: tx(STR.why.cap, { name: fname(f), n: jobCap(f) }) };
    return { ok: true };
  }
  function take(oid) {
    const [f, e] = String(oid).split(':');
    const o = offers(f, e).find((x) => x.oid === oid); if (!o) return say('這張差事今天已經沒了。', 'bad');
    const c = canTake(o); if (!c.ok) return say(c.why, 'bad');
    const H = KINDS[o.kind];
    const j = Object.assign({}, o, { id: 'j' + (++S().uid), taken: day(), due: day() + C.JOB_DAYS });
    if (H.onTake) { const why = H.onTake(j); if (why) return say(why, 'bad'); }
    ensure(); W().taken[oid] = true; S().jobs.push(j);
    say(tx(STR.log.take, { name: fname(f), title: j.title, due: j.due }));
    TM.emit('route.jobTake', { f, job: j });
    return done();
  }
  function jobReady(j) { const H = KINDS[j.kind]; return H && H.ready ? H.ready(j) : { ok: false, why: '' }; }
  function turnIn(id) {
    const j = jobs().find((x) => x.id === id); if (!j) return;
    if (rankOf(j.f) < 0) return say(tx(STR.why.notMember, { name: fname(j.f) }), 'bad');
    const at = j.kind === 'field' ? j.to : j.kind === 'work' ? j.entry : hereEntry(j.f);
    if (at && entryShut(at)) return say(tx(STR.why.closed, { name: entryName(at) }), 'bad');
    const r = jobReady(j); if (!r.ok) return say(r.why, 'bad');
    const H = KINDS[j.kind];
    H.consume(j);
    const pay = j.pay || H.pay(j);
    S().silver += pay.silver; S().stats.maxSilver = Math.max(S().stats.maxSilver, S().silver);
    S().jobs = jobs().filter((x) => x !== j);
    say(tx(STR.log.done, { name: fname(j.f), title: j.title, silver: pay.silver, rep: pay.rep }), 'good');
    gainRep(j.f, pay.rep);
    if (H.onDone) H.onDone(j);
    tally('job:' + j.f);
    TM.emit('route.jobDone', { f: j.f, job: j, pay });
    return done();
  }
  function jobAct(id) {
    const j = jobs().find((x) => x.id === id); if (!j) return;
    const H = KINDS[j.kind]; if (!H || !H.act) return;
    if (j.entry && entryShut(j.entry)) return say(tx(STR.why.closed, { name: entryName(j.entry) }), 'bad');
    if (H.act(j) === false) return say(tx(STR.why.notHere, { name: entryName(j.entry) }), 'bad');
    return done();
  }
  function dropJobs(f) {
    const mine = myJobs(f); if (!mine.length) return 0;
    mine.forEach((j) => { const H = KINDS[j.kind]; if (H && H.onDrop) H.onDrop(j); });
    S().jobs = jobs().filter((j) => j.f !== f);
    return mine.length;
  }
  // 每日 00:00：逾期作廢（生計行會不扣聲望，有 expireRep 的照扣）；清掉昨天接走的單號
  function newDay(d) {
    const s = S(); if (!s || !s.ident) return;
    s.ident.taken = {};
    const keep = [];
    jobs().forEach((j) => {
      if (j.due && d > j.due) {
        const H = KINDS[j.kind]; if (H && H.onDrop) H.onDrop(j);
        const pen = (R(j.f) && R(j.f).expireRep) || 0;
        K.log(tx(pen ? STR.log.expireRep : STR.log.expire, { name: fname(j.f), title: j.title, rep: pen }), 'bad');
        if (pen) gainRep(j.f, -pen);
        TM.emit('route.jobExpire', { f: j.f, job: j });
      } else keep.push(j);
    });
    s.jobs = keep;
  }
  TM.on('time.newDay', (e) => newDay(e.day));

  // ================= 加入、升階、脫離（3.2、3.3、3.6） =================
  function trialJob(f, e) {
    const g = R(f).gates[0], t = g && g.trial; if (!t) return null;
    const j = Object.assign({ f, entry: e, n: 1, trial: true }, t, KINDS[t.kind] && KINDS[t.kind].make ? KINDS[t.kind].make(t, f, e, day(), 0) : {});
    if (I().hist[f] && I().hist[f].expelled) { j.again = true; j.n *= (D.DARK ? D.DARK.REJOIN_MULT : 2); } // DEV-DARK-a（Q7）：除名後再入，量加倍（自訂考驗種類讀 j.again）
    j.n = Math.ceil(j.n * TM.modMul('route.trialMul', { f, entry: e })); // DEV-NPC-B1：熟人引薦，入門考驗數量減半（無條件進位）
    j.title = KINDS[t.kind] && KINDS[t.kind].title ? KINDS[t.kind].title(j) : t.kind;
    return j;
  }
  function enemyOf(f) {
    const r = R(f), mine = members();
    const hit = mine.find((g) => g !== f && (((r.enemies || []).includes(g)) || ((R(g).enemies || []).includes(f))));
    return hit || null;
  }
  function canJoin(f) {
    const r = R(f); if (!r) return { ok: false, why: '' };
    if (rankOf(f) >= 0) return { ok: false, why: tx(STR.why.member, { name: fname(f) }) };
    const e = hereEntry(f); if (!e) return { ok: false, why: tx(STR.why.notHere, { name: fname(f) }) };
    if (entryShut(e)) return { ok: false, why: tx(STR.why.closed, { name: entryName(e) }) };
    if (r.leave && r.leave.rejoin === 'never' && I().hist[f] && I().hist[f].left !== undefined) return { ok: false, why: tx(STR.why.never, { name: fname(f) }) };
    const xw = expelWhy(f); if (xw) return { ok: false, why: xw }; // DEV-DARK-a（Q7、5.3）：除名 30 日內、第二次除名、記仇期間不收
    const en = enemyOf(f); if (en) return { ok: false, why: tx(STR.why.enemy, { other: fname(en), name: fname(f) }) };
    const g0 = r.gates[0] || {};
    if (g0.karma && !g0.karma.includes(karmaTier())) return { ok: false, why: tx(STR.why.karma, { list: g0.karma.map(KARMA_NAME).join('、') }) };
    if (g0.check) { const w = g0.check(f, 0); if (w) return { ok: false, why: w }; } // DEV-MIL：勢力自訂的條件（逃兵不收、通緝中不收…），回傳拒絕原因
    const tj = trialJob(f, e);
    if (tj) { const rd = jobReady(tj); if (!rd.ok) return { ok: false, why: tx(STR.why.trialLack, { lack: rd.why.replace(/^還差：|。$/g, '') }) }; }
    return { ok: true, trial: tj };
  }
  function join(f) {
    const c = canJoin(f); if (!c.ok) return say(c.why, 'bad');
    if (c.trial) KINDS[c.trial.kind].consume(c.trial);
    const id = W(), r = R(f), h = id.hist[f];
    const rec = { rank: 0, since: day(), feats: h && h.feats ? h.feats.slice() : [] };
    if (r.slot === 'main') id.outer[f] = rec; else id.guilds[f] = rec;
    say(tx(STR.log.join, { name: fname(f), rank: rankName(f, 0) }), 'good');
    const pd = (id.pend || {})[f]; if (pd > 0) { id.pend[f] = 0; gainRep(f, Math.min(pd, D.DARK ? D.DARK.PEND_CAP : 6)); } // DEV-DARK-a（Q8）
    TM.emit('route.join', { f, rank: 0 });
    return done();
  }
  function gateOf(f, n) { const g = R(f).gates[n]; return g || null; }
  function repNeed(f, n) { const g = gateOf(f, n) || {}; const base = g.rep !== undefined ? g.rep : C.REP_GATES[n]; return base * TM.modMul('route.repGate', { f, rank: n }); }
  // 升階條件逐項（給畫面用）：[{ k, ok, txt }]
  function gateConds(f, n) {
    const g = gateOf(f, n); if (!g) return [];
    const m = mem(f), out = [];
    if (n === 0) {
      if (g.trial) { const tj = trialJob(f, R(f).entries[0]); out.push({ k: 'trial', ok: rankOf(f) >= 0, txt: STR.gate0 + '：' + tx(STR.cond.trial, { items: D.ITEMS[tj.item] ? D.ITEMS[tj.item].name + ' ×' + tj.n : tj.title }) }); }
      if (g.karma) out.push({ k: 'karma', ok: g.karma.includes(karmaTier()), txt: tx(STR.cond.karma, { list: g.karma.map(KARMA_NAME).join('、') }) });
      if (g.check && g.checkLabel) out.push({ k: 'check', ok: !g.check(f, 0), txt: g.checkLabel(f, 0) }); // DEV-MIL
      return out;
    }
    const need = repNeed(f, n);
    out.push({ k: 'rep', ok: repOf(f) >= need, txt: tx(STR.cond.rep, { have: Math.floor(repOf(f) * 100) / 100, need }) });
    if (g.feat) {
      const cnt = g.feat.count ? '（' + Math.min(tallyOf(g.feat.count.key), g.feat.count.n) + '/' + g.feat.count.n + '）' : '';
      out.push({ k: 'feat', ok: !!m && featDone(f, g.feat), txt: tx(STR.cond.feat, { label: g.feat.label }) + cnt });
    }
    if (g.days) { const have = m ? day() - m.since : 0; out.push({ k: 'days', ok: have >= g.days, txt: tx(STR.cond.days, { have: Math.max(0, have), need: g.days }) }); }
    if (g.karma) out.push({ k: 'karma', ok: g.karma.includes(karmaTier()), txt: tx(STR.cond.karma, { list: g.karma.map(KARMA_NAME).join('、') }) });
    if (g.check && g.checkLabel) out.push({ k: 'check', ok: !g.check(f, n), txt: g.checkLabel(f, n) }); // DEV-MIL
    return out;
  }
  function canRankUp(f) {
    const r = R(f); const rk = rankOf(f);
    if (rk < 0) return { ok: false, why: tx(STR.why.notMember, { name: fname(f) }) };
    if (rk + 1 >= r.ranks.length) return { ok: false, why: STR.why.top };
    const e = hereEntry(f); if (!e) return { ok: false, why: tx(STR.why.notHere, { name: fname(f) }) };
    if (entryShut(e)) return { ok: false, why: tx(STR.why.closed, { name: entryName(e) }) };
    const n = rk + 1, g = gateOf(f, n) || {}, m = mem(f);
    const need = repNeed(f, n);
    if (repOf(f) < need) return { ok: false, why: tx(STR.why.rep, { have: Math.floor(repOf(f) * 100) / 100, need }) };
    if (g.feat && !featDone(f, g.feat)) return { ok: false, why: tx(STR.why.feat, { label: g.feat.label }) };
    if (g.days && day() - m.since < g.days) return { ok: false, why: tx(STR.why.days, { have: day() - m.since, need: g.days }) };
    if (g.karma && !g.karma.includes(karmaTier())) return { ok: false, why: tx(STR.why.karma, { list: g.karma.map(KARMA_NAME).join('、') }) };
    if (g.check) { const w = g.check(f, n); if (w) return { ok: false, why: w }; } // DEV-MIL
    // 正式身分槽：升正式那一刻佔用；已有別的正式身分、或剛退出大勢力 30 日內，都拒絕
    if (r.slot === 'main' && n === 1) {
      const id = I();
      if (id.main && id.main.f !== f) return { ok: false, why: tx(STR.why.slot, { other: fname(id.main.f) + rankName(id.main.f, id.main.rank) }) };
      if (id.mainLeft && id.mainLeft.f !== f && day() - id.mainLeft.day < C.MAIN_COOLDOWN) return { ok: false, why: tx(STR.why.cooldown, { other: fname(id.mainLeft.f), days: C.MAIN_COOLDOWN, left: C.MAIN_COOLDOWN - (day() - id.mainLeft.day) }) };
    }
    const en = enemyOf(f); if (en) return { ok: false, why: tx(STR.why.enemy, { other: fname(en), name: fname(f) }) };
    return { ok: true, n };
  }
  function rankUp(f) {
    const c = canRankUp(f); if (!c.ok) return say(c.why, 'bad');
    const r = R(f), id = W(), g = gateOf(f, c.n);
    if (g.feat) feat(f, g.feat.id);
    if (r.slot === 'main' && c.n === 1) { const o = id.outer[f]; delete id.outer[f]; id.main = Object.assign({ f }, o, { rank: 1 }); }
    else mem(f).rank = c.n;
    say(tx(STR.log.rank, { name: fname(f), rank: rankName(f, c.n) }), 'good');
    TM.emit('route.rank', { f, rank: c.n });
    return done();
  }
  // 交付功績（give 型；在指定入口交物品，計數型的計數要先到）
  function featTodo(f) { const rk = rankOf(f); const g = rk >= 0 ? gateOf(f, rk + 1) : null; return g && g.feat && !featDone(f, g.feat) ? g.feat : null; }
  function canGiveFeat(f) {
    const ft = featTodo(f); if (!ft || !ft.give) return { ok: false, why: '' };
    const e = hereEntry(f); if (!e) return { ok: false, why: tx(STR.why.notHere, { name: fname(f) }) };
    if (ft.at && !ft.at.includes(e)) return { ok: false, why: tx(STR.why.notHere, { name: ft.at.map(entryName).join('、') }) };
    if (entryShut(e)) return { ok: false, why: tx(STR.why.closed, { name: entryName(e) }) };
    if (ft.count && tallyOf(ft.count.key) < ft.count.n) return { ok: false, why: tx(STR.why.featCount, { have: tallyOf(ft.count.key), need: ft.count.n }) };
    const lack = lackTxt(ft.give); if (lack) return { ok: false, why: tx(STR.why.lack, { lack }) };
    return { ok: true, ft };
  }
  function giveFeat(f) {
    const c = canGiveFeat(f); if (!c.ok) return say(c.why || tx(STR.why.feat, { label: '' }), 'bad');
    Object.keys(c.ft.give).forEach((k) => K.removeItem(k, c.ft.give[k]));
    feat(f, c.ft.id);
    say(tx(STR.log.feat, { name: fname(f), label: c.ft.label }), 'good');
    return done();
  }
  function canLeave(f) {
    const r = R(f); if (rankOf(f) < 0) return { ok: false, why: tx(STR.why.notMember, { name: fname(f) }) };
    if (r.leave && !r.leave.anytime && !hereEntry(f)) return { ok: false, why: STR.why.leaveHere };
    if (r.leave && r.leave.check) { const w = r.leave.check(f); if (w) return { ok: false, why: w }; } // DEV-MIL：服役中不能退會（要服滿一期，走退伍）
    return { ok: true };
  }
  function leave(f) {
    const c = canLeave(f); if (!c.ok) return say(c.why, 'bad');
    const id = W(), m = mem(f), r = R(f);
    const n = dropJobs(f);
    id.hist[f] = { feats: (m.feats || []).slice(), left: day() };
    const wasMain = id.main && id.main.f === f;
    if (wasMain) { id.main = null; id.mainLeft = { f, day: day() }; }
    delete id.guilds[f]; delete id.outer[f];
    say(tx(STR.log.leave, { name: fname(f), rep: repOf(f) }));
    if (n) K.log(tx(STR.log.dropJobs, { name: fname(f), n }), 'bad');
    TM.emit('route.leave', { f, main: wasMain, slot: r.slot });
    return done();
  }

  // ================= 行規與除名（DEV-DARK-a；SPEC-DARK 第 5 節）：照 rules[].punish 執行 =================
  // how：'eye' 同行檢舉、'trace' 落款追查、'seen' 當場、'sure' 必被發現（只記在事件裡，處置相同）。不是成員：什麼都不做（善惡由呼叫端照算）
  const DS = () => D.DARK_STR || {};
  function breakRule(f, id, how) {
    if (rankOf(f) < 0) return false;
    const r = R(f), rule = (r.rules || []).find((x) => x.id === id) || { id, text: id }, pu = rule.punish || { expel: true };
    if (!pu.expel) { TM.emit('route.rule', { f, id, how, punish: pu, expelled: false }); return false; }
    const ident = W(), m = mem(f), h0 = ident.hist[f] || {};
    dropJobs(f);
    ident.hist[f] = { feats: ((m && m.feats) || []).slice(), left: day(), expelled: id, expelledN: (h0.expelledN || 0) + 1, ban: pu.refuseDays ? day() + pu.refuseDays : undefined };
    const wasMain = !!(ident.main && ident.main.f === f);
    if (wasMain) { ident.main = null; ident.mainLeft = { f, day: day() }; }
    delete ident.guilds[f]; delete ident.outer[f];
    const at = pu.refuseAt === 'entries' ? r.entries.map(entryName).join('、') : '';
    K.log(tx(DS().expel || '{name}把你除了名：{why}。', { name: fname(f), why: String(rule.text).replace(/^不得/, ''), days: pu.refuseDays || 0, at }), 'bad');
    TM.emit('route.leave', { f, main: wasMain, slot: r.slot, expelled: true });
    TM.emit('route.rule', { f, id, how, punish: pu, expelled: true }); // 記仇（grudge）等由 js/dark.js 接
    return true;
  }
  // 除名後的拒賣：回傳拒賣的行會，或 null
  function refused(bid) { const h = I().hist; return Object.keys(h).find((f) => h[f] && h[f].ban >= day() && R(f) && R(f).entries.includes(bid)) || null; }
  function expelWhy(f) {
    const h = I().hist[f], Dk = D.DARK || { REJOIN_DAYS: 30 };
    if (h && h.expelledN >= 2) return tx(DS().rejoinNever, { name: fname(f) });
    if (h && h.expelled && day() - h.left < Dk.REJOIN_DAYS) return tx(DS().rejoinWait, { name: fname(f), d: h.left + Dk.REJOIN_DAYS });
    const g = S().dark && S().dark.grudge && S().dark.grudge[f]; if (g >= day()) return tx(DS().grudge, { name: fname(f) });
    return null;
  }

  // ================= 專屬動作登記（依階級顯示） =================
  const ACTS = {};
  function action(id, def) { ACTS[id] = Object.assign({ id }, def); }
  function actionsAt(where) {
    return Object.keys(ACTS).map((k) => ACTS[k]).filter((a) => a.where === where && rankOf(a.f) >= 0 && (a.skill ? perksOf(a.f).some((p) => p.kind === 'skill' && p.id === a.skill) : rankOf(a.f) >= (a.min || 0)) && (!a.show || a.show()));
  }
  function runAction(id) {
    const a = ACTS[id]; if (!a) return;
    const vis = actionsAt(a.where).includes(a); if (!vis) return say(tx(STR.why.rankLow, { rank: rankName(a.f, a.min || 1) }), 'bad');
    if (a.where === 'entry' && !hereEntry(a.f)) return say(tx(STR.why.notHere, { name: fname(a.f) }), 'bad');
    const c = a.check ? a.check() : { ok: true }; if (!c.ok) return say(c.why, 'bad');
    a.run();
    return done();
  }

  // ================= 身分欄與墓誌銘（第 4 節） =================
  const labelFns = []; // DEV-MIL：沒有正式身分時，身分欄與墓誌銘可以換成別的字（逃兵）
  function labelHook(fn) { labelFns.push(fn); }
  function hookLabel() { for (const fn of labelFns) { const t = fn(); if (t) return t; } return null; }
  const seatFns = []; // DEV-NPC-B3：坐上首領位時，身分欄與墓誌銘的階名換成職位名（fn(f) → 職位名｜null）
  function seatHook(fn) { seatFns.push(fn); }
  function seatName(f) { for (const fn of seatFns) { const t = fn(f); if (t) return t; } return null; }
  function mainLabel() { const m = I().main; if (m && R(m.f) && seatName(m.f)) return fname(m.f) + ' ' + seatName(m.f); return m && R(m.f) ? (R(m.f).short || fname(m.f)) + rankName(m.f, m.rank) : hookLabel(); }
  function guildList() {
    const id = I(), out = [];
    Object.keys(id.guilds).filter(R).forEach((f) => out.push({ f, name: R(f).short || fname(f), rank: id.guilds[f].rank, rankName: seatName(f) || rankName(f, id.guilds[f].rank) }));
    Object.keys(id.outer).filter(R).forEach((f) => out.push({ f, name: R(f).short || fname(f), rank: 0, rankName: rankName(f, 0), outer: true }));
    return out;
  }
  // 墓誌銘：最後的正式身分與階名；行會列最高階的一個；註「平民出身」
  function epitaph() {
    const m = I().main, gs = guildList().filter((g) => !g.outer).sort((a, b) => b.rank - a.rank);
    return { main: m ? fname(m.f) + (seatName(m.f) || rankName(m.f, m.rank)) : hookLabel(), guild: gs.length ? gs[0].name + gs[0].rankName : null, origin: STR.epitaph.origin };
  }

  // ================= 畫面（沿用現有面板樣式；字串都在 D.ROUTE_STR） =================
  const ui = { f: null, confirm: null, msg: null, view: null, arg: null };
  let lastMsg = null;
  function say(text, cls) { K.log(text, cls); lastMsg = { text, cls: cls || '' }; if (cls === 'bad') { K.emit(); return false; } return true; }
  function done() { K.commit(); return true; }
  function open(f) { ui.f = f && R(f) ? f : null; ui.confirm = null; ui.view = null; ui.arg = null; lastMsg = null; S().overlay = 'route'; K.emit(); }
  // 專屬畫面（DEV-HEAL）：登記與切換；沒登記任何畫面時，總覽的行為與原本完全相同
  const VIEWS = {};
  function view(id, def) { VIEWS[id] = Object.assign({ id }, def); }
  function openView(id, arg) { ui.view = VIEWS[id] ? id : null; ui.arg = arg === undefined ? null : arg; ui.confirm = null; lastMsg = null; if (S().overlay !== 'route') S().overlay = 'route'; K.emit(); }
  function viewHtml(V) {
    const f = ui.f || V.f;
    let h = '<h2 data-testid="route-title">' + esc(V.title ? V.title(f) : fname(f)) + '</h2><div class="jbody rtpanel" data-testid="route-view-' + V.id + '">';
    h += '<div class="rtvback">' + btn('back', '返回' + esc(R(f).short || fname(f)), '', false, 'route-back') + '</div>';
    if (lastMsg) h += '<p class="rtmsg ' + lastMsg.cls + '" data-testid="route-msg">' + esc(lastMsg.text) + '</p>';
    return h + V.html(f, ui.arg) + '</div>';
  }
  // 入口建築的標頭小鈕、街上 NPC 對話的按鈕
  function bldBtn(S0, B) {
    const bid = S0.townTab; if (!bid) return '';
    return routesAt(bid).map((f) => '<button class="btn gold rtbtn" data-a="route" data-v="open:' + f + '" data-testid="route-open-' + f + '" title="' + esc(tx(STR.btnTip, { name: fname(f) })) + '">' + esc(R(f).short || fname(f)) + (rankOf(f) >= 0 ? '・' + rankName(f, rankOf(f)) : '') + '</button>').join('');
  }
  function npcBtns(npc) {
    return routesAt(npc).map((f) => '<button class="btn gold" data-a="route" data-v="open:' + f + '" data-testid="route-open-' + f + '" title="' + esc(tx(STR.btnTip, { name: fname(f) })) + '">' + esc(R(f).short || fname(f)) + '</button>').join('');
  }
  // 右欄：行會另列一行（沒有行會與外圍時不畫，版面與現況相同）
  function guildLine() {
    const gs = guildList(); if (!gs.length) return '';
    const full = gs.map((g) => g.name + g.rankName + (g.outer ? '（' + STR.youOuter + '）' : '')).join('、');
    const show = gs.length > 2 ? gs.slice(0, 2).map((g) => g.name + g.rankName).join('・') + ' 等' + gs.length : gs.map((g) => g.name + g.rankName).join('・');
    return '<div class="rtline" data-a="route" data-v="ident" data-testid="ident-guilds" title="' + esc(STR.guildLine + '：' + full) + '"><span class="rl">' + STR.guildLine + '</span><b>' + esc(show) + '</b></div>';
  }
  // 荒野：專屬動作鈕（右上，「離開・地圖」下方）
  function wildHtml(S0) {
    const acts = actionsAt('wild'); if (!acts.length) return '';
    return '<div class="rtwild" data-testid="route-wild">' + acts.map((a) => {
      const c = a.check ? a.check() : { ok: true };
      return '<button class="btn gold' + (c.ok ? '' : ' off') + '" data-a="route" data-v="act:' + a.id + '" data-testid="route-act-' + a.id + '" title="' + esc((a.tip ? a.tip() : '') + (c.ok ? '' : '（' + c.why + '）')) + '"><b>' + esc(a.label()) + '</b><span>' + esc(a.note ? a.note() : '') + '</span></button>';
    }).join('') + '</div>';
  }
  function chk(ok) { return '<i class="' + (ok ? 'ok' : 'no') + '">' + (ok ? '✓' : '✗') + '</i>'; }
  function btn(v, label, note, dis, tid, cls) { return '<button class="evopt' + (dis ? ' dis' : '') + (cls ? ' ' + cls : '') + '" ' + (dis ? 'disabled ' : '') + 'data-a="route" data-v="' + v + '" data-testid="' + tid + '">' + label + '<span>' + esc(note || '') + '</span></button>'; }
  function perkTxt(p) {
    const L = STR.perkLabel, pct = (m) => (m >= 1 ? '+' : '−') + Math.round(Math.abs(m - 1) * 100) + '%';
    const atN = (p.at || []).map((a) => STR.perkAt[a] || (D.BUILDINGS[a] ? D.BUILDINGS[a].name : a)).join('、');
    if (p.text && p.kind !== 'note') return p.text; // DEV-HEAL：好處可以自帶說明文字（例如「在藥鋪的藥爐煉壞機率減半」）
    switch (p.kind) {
      case 'sell': return tx(L.sell, { at: atN, what: (p.cls || []).map((c) => STR.perkWhat[c] || c).concat((p.items || []).map((k) => D.ITEMS[k].name)).join('、'), pct: pct(p.mult) });
      case 'buy': return tx(L.buy, { at: atN, pct: Math.round(p.mult * 100) / 10 + ' 折' });
      case 'service': return tx(L.service, { svc: STR.perkSvc[p.svc] || p.svc, pct: p.mult === 0.5 ? '半價' : pct(p.mult) });
      case 'skill': return STR.skill[p.id] || p.id;
      case 'point': { const pt = (D.WILDS[p.loc].points.find((x) => x.id === p.pt) || {}).label || p.pt; return tx(L.point, { loc: D.NODES[p.loc].name, pt, add: p.add }); }
      case 'access': return tx(L.access, { loc: D.NODES[p.point.loc].name, label: p.point.label + '（' + D.ITEMS[p.point.item].name + '）' });
      case 'gatherFat': return tx(L.gatherFat, { g: STR.perkG[p.gkind] || p.gkind, pct: pct(p.mult) });
      case 'rockSafe': return L.rockSafe;
      case 'recipe': return p.ids && p.ids.length ? '配方：' + p.ids.map((id) => { const CR = window.SHL_CRAFT, x = CR && CR.recipe(p.sk || 'yao', id); return x ? x.name : id; }).join('、') : L.recipe; // DEV-HEAL：顯示圖譜名
      case 'note': return tx(L.note, { text: p.text });
      default: return p.kind;
    }
  }
  function jobCard(j, mode) {
    const d = day(), H = KINDS[j.kind];
    let h = '<div class="rtjob" data-testid="' + (mode === 'offer' ? 'route-offer-' + j.oid.split(':').slice(-1)[0] : 'route-job-' + j.id) + '">';
    h += '<span class="rk">' + (STR.kind[j.kind] || j.kind) + '</span><span class="rt"><b>' + esc(j.title) + '</b><span>' + tx(STR.jobPay, j.pay) + (mode === 'mine' ? '・' + (j.due - d <= 0 ? STR.jobDueToday : tx(STR.jobDue, { left: j.due - d })) + (j.kind === 'supply' || j.kind === 'order' ? '・持有 ' + Math.min(K.countItem(j.item), j.n) + '/' + j.n : '') : '') + '</span></span>';
    if (mode === 'offer') {
      const c = canTake(j), taken = I().taken[j.oid];
      h += taken ? '<span class="sub">已接</span>' : rankOf(j.f) >= 0 && rankOf(j.f) < j.min ? '<span class="sub">' + tx(STR.jobLocked, { rank: rankName(j.f, j.min) }) + '</span>' : '<button class="btn' + (c.ok ? ' gold' : ' dis') + '" ' + (c.ok ? '' : 'disabled title="' + esc(c.why) + '"') + ' data-a="route" data-v="take:' + j.oid + '" data-testid="route-take-' + j.oid.split(':').slice(-1)[0] + '">' + STR.act.take + '</button>';
    } else {
      if (H && H.act && j.worked < j.hours) h += '<button class="btn gold" data-a="route" data-v="jobact:' + j.id + '" data-testid="route-jobact-' + j.id + '">' + (H.actLabel || '做') + '</button>';
      else { const r = jobReady(j); h += '<button class="btn' + (r.ok ? ' gold' : ' dis') + '" ' + (r.ok ? '' : 'disabled title="' + esc(r.why) + '"') + ' data-a="route" data-v="turnin:' + j.id + '" data-testid="route-turnin-' + j.id + '">' + STR.act.turnin + '</button>'; }
    }
    return h + '</div>';
  }
  function confirmHtml(f) {
    const r = R(f), c = ui.confirm; let txt = '';
    if (c === 'join') { const tj = trialJob(f, hereEntry(f)); txt = tx(STR.confirm.join, { items: tj ? (D.ITEMS[tj.item] ? D.ITEMS[tj.item].name + ' ×' + tj.n : tj.title) : '', name: fname(f), rank: rankName(f, 0), slot: STR.confirm.joinSlot[r.slot] }); }
    if (c === 'rank') txt = tx(STR.confirm.rank, { name: fname(f), rank: rankName(f, rankOf(f) + 1), slot: r.slot === 'main' && rankOf(f) === 0 ? STR.confirm.rankSlot.main : '' });
    if (c === 'leave') txt = tx(STR.confirm.leave, { name: fname(f), cost: tx(STR.confirm.leaveCost[r.slot === 'main' ? 'main' : 'guild'], { days: C.MAIN_COOLDOWN }) });
    return '<div class="rtconfirm" data-testid="route-confirm"><p>' + esc(txt) + '</p><div class="rtcbtn">' + btn('yes:' + c, STR.act.confirm, '', false, 'route-yes') + btn('no', STR.act.cancel, '', false, 'route-no') + '</div></div>';
  }
  function factionHtml(f) {
    const r = R(f), rk = rankOf(f), m = mem(f), e = hereEntry(f), d = day();
    let h = '<h2 data-testid="route-title">' + esc(fname(f)) + (e ? '・' + esc(entryWho(e)) : '') + '</h2><div class="jbody rtpanel">';
    h += '<p class="rtyou" data-testid="route-you">' + (rk >= 0 ? tx(STR.you, { rank: rankName(f, rk) + '（' + rankTag(f, rk) + '）', rep: Math.floor(repOf(f) * 100) / 100, days: d - m.since }) : tx(STR.youNone, { name: fname(f), rep: Math.floor(repOf(f) * 100) / 100 })) + '</p>';
    if (r.info) h += r.info(f); // DEV-MIL：勢力自己的狀態列（服役期、當值、軍餉）
    if (lastMsg) h += '<p class="rtmsg ' + lastMsg.cls + '" data-testid="route-msg">' + esc(lastMsg.text) + '</p>';
    if (ui.confirm) h += confirmHtml(f);
    else {
      const acts = [];
      if (rk < 0) { const c = canJoin(f); acts.push(btn('ask:join', STR.act.join, c.ok ? '' : c.why, !c.ok, 'route-join')); }
      else {
        if (rk + 1 < r.ranks.length) {
          const ft = featTodo(f);
          if (ft && ft.give) { const g = canGiveFeat(f); acts.push(btn('feat', STR.featGive, g.ok ? tx(STR.featGiveNote, { items: itemsTxt(ft.give) }) : g.why, !g.ok, 'route-feat')); }
          const c = canRankUp(f); acts.push(btn('ask:rank', STR.act.rank + '：' + rankName(f, rk + 1), c.ok ? '' : c.why, !c.ok, 'route-rank'));
        }
        const l = canLeave(f); acts.push(btn('ask:leave', STR.act.leave, l.ok ? '' : l.why, !l.ok, 'route-leave'));
      }
      h += '<div class="rtacts">' + acts.join('') + '</div>';
    }
    // 階級
    h += '<h3>' + STR.sec.rank + '</h3><div class="rtranks">';
    r.ranks.forEach((nm, i) => {
      const conds = gateConds(f, i), cur = rk === i;
      h += '<div class="rtrank' + (cur ? ' on' : rk > i ? ' got' : '') + '" data-testid="route-rank-' + i + '"><b>' + nm + '</b><span class="sub">' + rankTag(f, i) + '</span><div>' + conds.map((c) => '<span>' + chk(c.ok || rk >= i) + esc(c.txt) + '</span>').join('') + '</div></div>';
    });
    h += '</div>';
    // 今日差事（在入口才看得到這個入口的單）
    if (e) {
      const offs = offers(f, e);
      h += '<h3>' + STR.sec.jobs + '・' + esc(entryWho(e)) + '</h3>';
      h += offs.length ? offs.map((o) => jobCard(o, 'offer')).join('') : '<p class="sub">' + STR.jobNone + '</p>';
    }
    if (rk >= 0) {
      const mine = myJobs(f);
      h += '<h3>' + STR.sec.mine + ' ' + mine.length + '/' + jobCap(f) + '</h3>';
      h += mine.length ? mine.map((j) => jobCard(j, 'mine')).join('') : '<p class="sub">' + tx(STR.mineNone, { name: fname(f) }) + '</p>';
    }
    // 專屬（入口上的動作）
    const ea = e ? actionsAt('entry').filter((a) => a.f === f) : [];
    if (ea.length) {
      h += '<h3>' + STR.sec.acts + '</h3><div class="rtacts">';
      ea.forEach((a) => { const c = a.check ? a.check() : { ok: true }; h += btn('act:' + a.id, a.label(), c.ok ? (a.note ? a.note() : '') : c.why, !c.ok, 'route-act-' + a.id); });
      h += '</div>';
    }
    // 好處
    h += '<h3>' + STR.sec.perks + '</h3><div class="rtperks">';
    r.ranks.forEach((nm, i) => {
      const ps = (r.perks[i] || []).map(perkTxt);
      h += '<div class="' + (rk >= i ? 'got' : '') + '"><b>' + nm + '</b>' + (ps.length ? ps.map((t) => '<span>' + esc(t) + '</span>').join('') : '<span class="sub">—</span>') + '</div>';
    });
    h += '</div>';
    return h + '</div>';
  }
  // 「我的身分」總覽（從右欄行會列點開；不在入口，只能看與退會）
  function identHtml() {
    let h = '<h2 data-testid="route-title">' + STR.sec.ident + '</h2><div class="jbody rtpanel">';
    const m = I().main;
    if (lastMsg) h += '<p class="rtmsg ' + lastMsg.cls + '" data-testid="route-msg">' + esc(lastMsg.text) + '</p>';
    h += '<p class="rtyou">' + STR.slot.main + '：<b>' + esc(m ? fname(m.f) + rankName(m.f, m.rank) : STR.none) + '</b></p>';
    const all = members();
    if (!all.length) h += '<p class="sub">還沒加入任何行會或勢力。入口在各自的店裡或街上的人那裡。</p>';
    all.forEach((f) => {
      const rk = rankOf(f), mine = myJobs(f);
      h += '<div class="rtident" data-testid="route-ident-' + f + '"><b>' + esc(fname(f)) + '</b><span>' + rankName(f, rk) + '（' + rankTag(f, rk) + '）・聲望 ' + Math.floor(repOf(f) * 100) / 100 + '・差事 ' + mine.length + '/' + jobCap(f) + '・入口 ' + R(f).entries.map(entryName).join('、') + '</span><button class="btn" data-a="route" data-v="open:' + f + '">詳情</button></div>';
      mine.forEach((j) => (h += jobCard(j, 'mine')));
    });
    return h + '</div>';
  }
  function overlayHtml() { if (ui.view && VIEWS[ui.view] && ui.f) return viewHtml(VIEWS[ui.view]); return ui.f ? factionHtml(ui.f) : identHtml(); }
  function uiAct(v) {
    const [a, arg] = String(v).split(/:(.*)/s);
    switch (a) {
      case 'open': return open(arg);
      case 'ident': return open(null);
      case 'ask': ui.confirm = arg; lastMsg = null; return K.emit();
      case 'no': ui.confirm = null; return K.emit();
      case 'yes': { const f = ui.f; ui.confirm = null; if (arg === 'join') return join(f); if (arg === 'rank') return rankUp(f); if (arg === 'leave') return leave(f); return K.emit(); }
      case 'feat': return giveFeat(ui.f);
      case 'take': return take(arg);
      case 'turnin': return turnIn(arg);
      case 'jobact': return jobAct(arg);
      case 'act': return runAction(arg);
      case 'view': return openView(arg);
      case 'back': ui.view = null; ui.arg = null; lastMsg = null; return K.emit();
      case 'vx': { const V = ui.view && VIEWS[ui.view]; return V && V.act ? V.act(arg) : false; }
      default: return false;
    }
  }

  const api = {
    // 規則
    rankOf, hasRank, rankName, mem, members, fname, perksOf, allPerks, hasSkill, sellMult, buyMult, svcMult, ptBonus, fatMult, rockSafe, extraPoints,
    canJoin, join, canRankUp, rankUp, canLeave, leave, canGiveFeat, giveFeat, gateConds, repNeed, featDone, featTodo,
    offers, canTake, take, turnIn, jobAct, jobReady, myJobs, jobCap, newDay, dropJobs,
    feat, hasFeat, tally, tallyOf, gainRep, hookRep, breakRule, refused, karmaTier,
    entryName, entryWho, placeOf, atEntry, hereEntry, routesHere, routesAt,
    // 延伸接口
    jobKind, action, actionsAt, runAction, pointSource, KINDS, ACTS, view, openView, VIEWS, say, done,
    // 身分欄、墓誌銘
    mainLabel, guildList, epitaph, labelHook, seatHook, rankTag,
    // 畫面
    bldBtn, npcBtns, guildLine, wildHtml, overlayHtml, uiAct, open, ui,
    ensure, I,
  };
  G._attachRoute(api);
  return api;
})();
