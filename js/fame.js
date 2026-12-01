/* 《山海錄》名聲核心（DEV-FAME-a；依據 docs/specs/SPEC-FAME.md 第 3–5、9 節）
 * 三條（武名、匠名、醫名），各記在得名的大區，離得越遠越淡（同區 ×1、同山 ×0.5、別山 ×0.25；r.all 到哪都全額）。
 * 小事有天花板（看事情發生那一區的有效值）；30 日沒進帳後每 10 日 ×0.98，不低於該條最高值的一半。
 * 風評 repute() 由聲名檔、善惡段、通緝檔現算，不存檔。壞事不加名聲（只聽好事的來源）。
 * 來源（全用事件，不改發事件的檔）：law.deed（hold_tide、clear_camp）、combat.win（異獸、地城王、ctx.foePid）、heal.cured（行醫、疫棚）、
 *   evt.end（時疫控住且得了稱號）、route.jobDone（洪爐會、皮匠行的訂製單）、打造引擎的 hooks.output（鍛爐、皮架打出良品以上）。
 * 效果：LAW.pDetect（detectMult，只在有通緝時）、LAW.hunterP（hunterMult）、行醫病患（Time.mod heal.patientsAdd）、客棧茶攤的名人傳聞（bld.enter，只有文字）。
 * 無名時：不建 S.fame、所有倍率 1、加數 0、不擲任何骰，行為跟沒有這一檔一樣。
 * 給之後的包：get／tier／top／effect（鬥坑出場費、慕名挑戰權重、私人訂製間隔）／add（大會名次獎）／npcFame。
 * DEV-FAME-b（第 7 節、8.1）：作者名 sign()／author()、作品身價 worth()（js/route_forge.js 的 route.eqSell 修正器讀，乘在同店上限上）、提示卡 tipLines()、賣出時的認出對白 sold()、
 *   留在世上的作品數、職位現任的預設名聲（npcFame 與 add 的 npc 分支，不存檔）。古匠名只存種子 sign.as，名字由名庫重算。 */
'use strict';

window.SHL_FAME = (function () {
  const G = window.SHL, D = window.SHL_DATA, TM = window.SHL_TIME;
  if (!G || !D.FAME) return null;
  const K = G._k, C = D.FAME, STR = D.FAME_STR, LINES = C.LINES;
  const S = () => K.S;
  const r2 = (x) => Math.round(x * 100) / 100;
  const tx = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] !== undefined ? v[k] : m));
  const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const wday = () => TM.wdayOf(S().t);
  const LAW = () => window.SHL_LAW;
  const has = () => !!(S() && S().fame);
  function F() {
    const s = S();
    if (!s.fame) s.fame = { r: {}, peak: {}, last: {}, log: [], by: {}, title: null, titleN: 0, ht: 0, npc: {}, works: 0, out: [], dayAdd: { d: -1 } };
    return s.fame;
  }

  // ================= 讀 =================
  const regionOf = (loc) => (loc && D.regionOf ? D.regionOf(loc) : 'hy');
  const regName = (r) => (r === 'all' ? '天下' : (D.REGIONS && D.REGIONS[r] && D.REGIONS[r].name) || r);
  function dist(a, b) {
    if (a === b) return C.DIST.same;
    const R = D.REGIONS || {}, ma = R[a] && R[a].mtn, mb = R[b] && R[b].mtn;
    return ma && ma === mb ? C.DIST.mount : C.DIST.far;
  }
  const here = (o) => (o && o.reg) || regionOf((o && o.at) || (S() && S().loc));
  // 有效名聲（3.3）：Σ 各大區 × 距離係數 ＋ all
  function get(line, o) {
    if (!has()) return 0;
    const f = S().fame, at = here(o); let v = 0;
    Object.keys(f.r).forEach((r) => { const x = f.r[r][line] || 0; if (x) v += x * (r === 'all' ? 1 : dist(r, at)); });
    return r2(Math.min(C.MAX, v));
  }
  function tierOfV(v) { let t = 0; C.TIERS.forEach(([lo], i) => { if (v >= lo) t = i; }); return t; }
  const tier = (line, o) => tierOfV(get(line, o));
  // 聲名＝最高的一條
  function top(o) {
    let best = { line: LINES[0], v: 0, tier: 0 };
    LINES.forEach((l) => { const v = get(l, o); if (v > best.v) best = { line: l, v, tier: tierOfV(v) }; });
    return best;
  }
  // 第 5 節的倍率表：line 省略＝看聲名
  const effect = (kind, line, o) => C.EFFECT[kind][line ? tier(line, o) : top(o).tier];
  // 8.1：存檔有就用存檔；沒有＝職位現任的預設值（不存檔），其餘 0
  const person = (pid) => (S() && S().world && S().world.people && S().world.people[pid]) || null;
  function seatFame(pid) { const p = person(pid), sf = p && (p.status === 'on' || p.status === 'acting') && C.SEAT_FAME[p.seat]; return LINES.map((l) => (sf && sf[l]) || 0); }
  const npcFame = (pid) => (has() && S().fame.npc[pid]) || seatFame(pid);

  // ================= 加（4.1–4.4） =================
  // 小事的天花板：raw 從 cur 開始，一段一段乘倍率
  function capped(cur, raw) {
    let out = 0;
    for (const [hi, m] of C.SMALL_CAP) {
      if (cur >= hi) continue;
      if (raw <= 0 || !m) break;
      const take = Math.min(raw, (hi - cur) / m);
      out += take * m; cur += take * m; raw -= take;
    }
    return out;
  }
  function titleName(f) { f = f || (has() && S().fame); return f && f.title ? C.TITLE[f.title.id] || C.TITLE_DEF[f.title.line] : null; }
  function bestSrc(line) {
    const b = (has() && S().fame.by[line]) || {}; let id = null;
    Object.keys(b).forEach((k) => { if (id === null || b[k] > b[id]) id = k; });
    return id;
  }
  function tierLog(line, reg, from, to) {
    const f = F();
    if (to > from && to >= 2 && to > f.ht) {
      f.ht = to;
      if (f.titleN < 3) { f.title = { id: bestSrc(line), line, day: K.dayOf(S().t) }; f.titleN++; }
    }
    const how = to > from ? tx(STR.how[to], { title: titleName(f) || C.TITLE_DEF[line] }) : STR.how[0];
    K.log(tx(STR.tierUp, { region: regName(reg), how }) + '（' + C.NAMES[line] + '・' + C.TIERS[to][1] + '）', to > from ? 'good' : '');
    TM.emit('fame.tier', { line, from, to, region: reg });
  }
  // o：{ src, big, region（大區代號或 'all'）, at（地點）, unsigned, npc（pid） }
  function add(line, v, o) {
    o = o || {};
    if (!S() || !C.NAMES[line] || !v) return 0;
    if (o.npc !== undefined) {
      const f = F(), n = f.npc[o.npc] = f.npc[o.npc] || seatFame(o.npc), i = LINES.indexOf(line);
      n[i] = r2(Math.max(0, Math.min(C.MAX, n[i] + v)));
      const ids = Object.keys(f.npc);
      if (ids.length > C.NPC_CAP) { ids.sort((a, b) => Math.max(...f.npc[a]) - Math.max(...f.npc[b])); delete f.npc[ids[0] === String(o.npc) ? ids[1] : ids[0]]; }
      return v;
    }
    const reg = o.region || regionOf(o.at || S().loc);
    if (v > 0) {
      v *= TM.modMul('fame.gain', { line, src: o.src });
      if (o.unsigned) v *= C.UNSIGNED;
      if (!o.big) {
        v = capped(get(line, { reg: reg === 'all' ? here() : reg }), v);
        const cap = C.DAY_CAP[line];
        if (cap !== undefined) {
          const f = F(), d = f.dayAdd, wd = wday();
          if (d.d !== wd) { f.dayAdd = { d: wd }; }
          v = Math.min(v, cap - (f.dayAdd[line] || 0)); if (v > 0) f.dayAdd[line] = r2((f.dayAdd[line] || 0) + v);
        }
      }
    }
    v = r2(v); if (!v) return 0;
    const f = F(), q = { reg: reg === 'all' ? here() : reg }, t0 = tier(line, q);
    const R = f.r[reg] = f.r[reg] || {}, v0 = R[line] || 0;
    R[line] = r2(Math.max(0, Math.min(C.MAX, v0 + v))); v = r2(R[line] - v0); if (!v) return 0;
    if (v > 0) { (f.last[reg] = f.last[reg] || {})[line] = wday(); if (o.src && !o.unsigned) { const b = f.by[line] = f.by[line] || {}; b[o.src] = r2((b[o.src] || 0) + v); } }
    f.log.push([K.dayOf(S().t), o.src || '', line, v]); if (f.log.length > C.LOG_MAX) f.log.shift();
    const e = get(line, q); f.peak[line] = Math.max(f.peak[line] || 0, e);
    const t1 = tierOfV(e); if (t1 !== t0) tierLog(line, q.reg, t0, t1);
    return v;
  }
  const addSrc = (id, o) => { const s = C.SRC[id]; return s ? add(s[0], (o && o.v) || s[1], Object.assign({ src: id, big: s[2] === 'L' }, o)) : 0; };

  // ================= 淡（4.6）：每日 05:00，30 日沒進帳後每 10 日 ×0.98 =================
  function daily(wd) {
    if (!has()) return;
    const f = S().fame, Q = C.DECAY;
    Object.keys(f.r).forEach((reg) => LINES.forEach((line) => {
      const v = f.r[reg][line]; if (!v) return;
      const last = (f.last[reg] || {})[line], idle = wd - (last === undefined ? wd : last);
      if (!(idle > Q.idle && (idle - Q.idle) % Q.every === 0)) return;
      const nv = r2(Math.max(v * Q.k, Math.min(v, (f.peak[line] || 0) * Q.floor)));
      if (nv === v) return;
      const q = { reg: reg === 'all' ? here() : reg }, t0 = tier(line, q);
      f.r[reg][line] = nv;
      const t1 = tier(line, q); if (t1 !== t0) tierLog(line, q.reg, t0, t1);
    }));
  }
  TM.on('time.phase', (e) => { if (e.to === 'dawn' && has()) daily(TM.wdayOf(e.t)); });

  // ================= 來源 =================
  TM.on('law.deed', (e) => {
    if (!e || !C.SRC[e.id] || !S()) return;
    const td = S().world && S().world.tide;
    addSrc(e.id, { at: e.id === 'hold_tide' && td ? td.town : e.loc });
  });
  TM.on('combat.win', (e) => {
    if (!e || !S()) return;
    const ctx = e.ctx || {}, at = ctx.node || S().loc;
    (e.enemies || []).forEach((x) => { if (D.ENEMIES[x.id] && D.ENEMIES[x.id].rare) addSrc('beast_rare', { at }); });
    const DG = ctx.type === 'dun' && D.DUNGEONS[ctx.node];
    if (DG && ctx.boss && C.BOSS[DG.risk]) addSrc(C.BOSS[DG.risk], { at }); // DEV-DUN：地城看 ctx.boss（深層王也算）
    if (ctx.foePid !== undefined) { const w = npcFame(ctx.foePid)[0]; if (w >= C.FOE.min) addSrc('foe', { at, v: Math.min(C.FOE.max, w * C.FOE.k) }); }
  });
  TM.on('heal.cured', (e) => {
    const p = e && e.patient; if (!p || !S()) return;
    const B = D.BUILDINGS[p.entry], at = (B && B.place) || S().loc;
    if (e.f === 'plague' || p.surge === 'plague') addSrc('plague_cure', { at });
    else addSrc(p.severe ? 'heal_sev' : 'heal', { at });
  });
  G.onEvent((id, d) => {
    if (id !== 'evt.end' || !d || d.id !== 'plague' || d.result !== 'held' || !S() || !S().evt) return;
    const T = S().evt.title, B = D.PLAGUE && D.PLAGUE.BONUS;
    // evt_plague.js 的 end 剛給了「疫中郎中」稱號＝控住而且你治好夠多人（5.1.10）
    if (T && T.id === 'plague' && T.until === K.dayOf(S().t) + ((B && B.days) || 30) - 1) addSrc('plague_held', { at: d.town });
  });
  TM.on('route.jobDone', (e) => {
    if (!e || !e.job || !C.ORDER_F.includes(e.f) || !/order|arms/.test(e.job.kind) || !S()) return;
    addSrc(e.job.q ? 'order_q' : 'order');
    if (D.BASES[e.job.item]) F().works += e.job.n || 1; // DEV-FAME-b 7.4⑤：交件的兵甲也算留在世上的作品
  });
  // 鍛爐、皮架：打出良品以上（落款與否都算，不落款只記一半）
  const CR = window.SHL_CRAFT;
  ['duan', 'pi'].forEach((sk) => {
    const T = CR && CR.K && CR.K(sk); if (!T || !T.hooks || !T.hooks.output) return;
    const out0 = T.hooks.output;
    T.hooks.output = (ctx) => {
      const O = out0(ctx);
      (O.items || []).forEach((it) => {
        if (it.k !== 'eq') return;
        const r = it.eq.rarity, id = r === 'blue' ? 'forge_blue' : r === 'rare' || r === 'legend' ? 'forge_rare' : null;
        if (it.eq.sign) it.eq.sign.by = 0; // DEV-FAME-b 7.2：作者＝玩家
        if (id) addSrc(id, { unsigned: !(it.eq.sign && it.eq.sign.mark) });
      });
      return O;
    };
  });

  // ================= 效果（5.1、5.2） =================
  // 你在這裡的通緝檔；這裡沒有管轄（野外）或 any＝看最重的那一筆
  function wantedTier(loc, any) {
    const L = LAW(), s = S(); if (!L || !s || !s.wanted) return 0;
    const w = !any && s.wanted[L.jurAt(loc || s.loc)];
    return w ? w.tier : Math.max(0, ...Object.keys(s.wanted).map((k) => s.wanted[k].tier || 0));
  }
  // 被認出：有通緝時盤查發現率乘聲名倍率
  function detectMult(loc, road) {
    if (!has()) return 1;
    const L = LAW(), s = S(), w = L && s.wanted[L.jurAt(loc || s.loc, null, road)];
    return w && w.tier >= 1 ? effect('detect', null, { at: loc }) : 1;
  }
  // 賞金獵人：只在有通緝時才會走到這裡
  const hunterMult = () => (has() && wantedTier(null, true) >= 1 ? effect('hunter') : 1);
  TM.mod('heal.patientsAdd', (c) => {
    if (c.f !== 'xuanhu' || !has()) return 0;
    const B = D.BUILDINGS[c.entry]; return effect('patients', 'yi', { at: B && B.place });
  });
  // 名人傳聞：聲名一方知名以上，進客棧、茶攤時一天一句（只有文字，不擲骰）
  TM.on('bld.enter', (e) => {
    if (!e || !has()) return;
    const B = D.BUILDINGS[e.bid], s = S(); if (!B || (B.type !== 'inn' && B.type !== 'tea')) return;
    const tp = top(); if (tp.tier < 2) return;
    const f = s.fame, d = K.dayOf(s.t); if (f.rumorDay === d) return; f.rumorDay = d;
    const src = bestSrc(tp.line), who = (D.NPCS[B.npc] && D.NPCS[B.npc].name) || '茶客';
    K.log(tx(STR.rumor, { who, name: G.fullName(), what: C.KNOWN[src] || '', title: titleName() || C.TITLE_DEF[tp.line] }));
  });

  // ================= 風評（3.6）與稱呼 =================
  function repute(o) {
    const s = S(), Fv = top(o).tier, Kt = s && s.karma ? s.karma.tier : 'normal', W = wantedTier(o && o.at);
    const R = C.REPUTE.find((r) => (r.W !== undefined ? W >= r.W : Fv >= r.F && r.K.includes(Kt)));
    if (!R) return { id: null, name: '', call: '' };
    return { id: R.id, name: R.name, call: typeof R.call === 'string' ? R.call : R.call[top(o).line] };
  }
  // 別人怎麼叫你（3.2 的稱呼＋風評）；無名又沒上榜＝null
  function call(o) {
    const tp = top(o), rp = repute(o), t = tp.tier >= 2 ? titleName() : null;
    if (rp.id === 'bounty') return t ? tx(STR.bountyAfter, { title: t }) : rp.call;
    if (rp.id === 'dread' || rp.id === 'bad') return rp.call;
    if (!tp.tier) return null;
    const base = t ? tx(tp.tier >= 4 ? STR.calledTop : STR.called, { title: t }) : tx(STR.known, { what: C.KNOWN[bestSrc(tp.line)] || C.NAMES[tp.line] + '響亮' });
    if (rp.id === 'good') { const sur = (S().name && S().name.sur) || ''; return t ? base + '的' + sur + rp.call : base + sur + rp.call; }
    return base;
  }
  // NPC 招呼（game.js npcLine 的 greet）：聲名小有名氣以上時前面加一句稱呼；無名（含只上懸賞令的）原句不動
  function greet(npc, text) { const c = has() && top().tier ? call() : null; return c ? tx(STR.greet, { call: c }) + text : text; }
  // 身分欄後面那一段：無名＝''
  function tag(o) { const tp = top(o); return tp.tier ? tx(STR.tagLine, { tier: C.TIERS[tp.tier][1], line: C.SHORT[tp.line] }) : ''; }

  // ================= 墓誌銘（9.3） =================
  function epitaph() {
    const f = has() ? S().fame : null, lines = {};
    LINES.forEach((l) => { lines[l] = f ? r2(f.peak[l] || 0) : 0; });
    const tl = LINES.reduce((a, l) => (lines[l] > lines[a] ? l : a), LINES[0]);
    return { top: [tl, lines[tl]], lines, repute: repute().id, title: titleName(), works: f ? f.works : 0, best: f && f.best ? f.best[1] : null };
  }

  // ================= DEV-FAME-b：作者名（第 7 節） =================
  const RAR = Object.keys(D.RARITY);
  let GIV = null;
  // 古匠的名字：姓庫[as % 姓數]＋名庫[floor(as / 姓數) % 名數]（名庫＝各氣味的名去重，順序固定）
  function ancientName(as) {
    const NM = window.SHL_NPC_NAMES; if (!NM) return '';
    if (!GIV) { const u = new Set(); Object.keys(NM.GIVEN).forEach((k) => Object.keys(NM.GIVEN[k]).forEach((g) => NM.GIVEN[k][g].forEach((x) => u.add(x)))); GIV = Array.from(u); }
    return NM.SUR[as % NM.SUR.length] + GIV[Math.floor(as / NM.SUR.length) % GIV.length];
  }
  // 寫作者（7.1）：o.bid＝在這家店買下（成交時才寫，不動上架的擲骰）；o.loot＝掉落、賭貨、古物（世界擲骰，不吃 S.rng）
  function sign(eq, o) {
    if (!eq || eq.sign || !S()) return;
    if (o.bid) {
      const ws = C.SHOP_WS[o.bid]; if (!ws) return;
      const g = { ws }, N = window.SHL_NPC, p = !C.OFFICIAL.includes(ws) && N && N.holderOf(D.BUILDINGS[o.bid].npc);
      if (p) { g.by = p.pid; g.an = p.sur + p.given; } // 換人以後舊作還是舊人的名字
      eq.sign = g;
    } else if (o.loot) {
      if (eq.rarity === 'legend') { const m = Object.keys(D.FAME_MASTERS).find((k) => D.FAME_MASTERS[k].legend === eq.name); if (m) eq.sign = { lm: m }; return; }
      const pr = C.ANCIENT[eq.rarity], d = K.dayOf(S().t);
      if (pr && K.wrnd('maker', d, eq.uid) < pr) eq.sign = { as: Math.floor(K.wrnd('maker:as', d, eq.uid) * C.ANCIENT_N) };
    }
  }
  // { kind: 'you'|'npc'|'works'|'ancient'|'master', name, tier（作者匠名檔）, line, lore?, unsigned? }；沒有作者或未鑑定＝null
  function author(eq) {
    if (!eq || eq.unid) return null;
    const g = eq.sign, ws = eq.bound && C.WORKS[eq.bound] ? eq.bound : g && g.ws;
    if (g && g.f) {
      if (!g.mark) return { kind: 'you', unsigned: true, name: '', tier: 0, line: STR.by.unsigned };
      const mk = (D.ROUTES && D.ROUTES[g.f] && D.ROUTES[g.f].mark) || { name: '落款' };
      return { kind: 'you', name: G.fullName(), tier: tier('jiang'), line: tx(STR.by.you, { name: G.fullName(), mark: mk.name }) };
    }
    if (g && g.by > 0) { const t = tierOfV(npcFame(g.by)[1]); return { kind: 'npc', name: g.an, tier: t, line: tx(STR.by.npc, { ws: C.WORKS[g.ws] ? C.WORKS[g.ws] + '・' : '', name: g.an }) + (t >= 2 ? STR.by.famed : '') }; }
    if (ws) return { kind: 'works', name: C.WORKS[ws], tier: 0, line: tx(STR.by.works, { ws: C.WORKS[ws] }) };
    if (g && g.as !== undefined) { const n = ancientName(g.as); return { kind: 'ancient', name: n, tier: 1, line: tx(STR.by.ancient, { name: n }) }; }
    const M = g && g.lm && D.FAME_MASTERS[g.lm];
    if (M) return { kind: 'master', name: M.name, tier: 4, line: tx(STR.by.master, { name: M.name }), lore: M.line };
    return null;
  }
  // 作者身價（7.4①）：玩家看你現在的匠名；NPC 看他現在的匠名（已故、換下的至少 ×1.05）；古匠 ×1.05；名匠 ×1.20；官造、不落款 ×1
  function worth(eq) {
    const A = author(eq); if (!A || A.unsigned || A.kind === 'works') return 1;
    return C.EFFECT.worth[A.kind === 'you' ? A.tier : Math.max(1, A.tier)];
  }
  // 提示卡（9.5）：[{ t, c }]
  function tipLines(eq) {
    const A = author(eq); if (!A) return [];
    const c = A.kind === 'you' ? (A.unsigned ? 'sub' : 'jade') : A.kind === 'master' || A.tier >= 2 ? 'gold' : A.kind === 'npc' ? '' : 'sub';
    return [{ t: A.line, c }].concat(A.lore ? [{ t: A.lore, c: 'sub' }] : []);
  }
  const worthNote = (eq) => { const m = worth(eq); return m > 1 ? tx(STR.worth, { m: m.toFixed(2) }) : ''; };
  // 賣出一件兵甲（game.js sell）：自己落款的作品記進「留在世上的作品」；店家認出作者時說一句（7.4②，只有文字）
  // DEV-FIX-PLAY（SPEC-MAGIC 11.3）：自己畫的符賣給店家＝匠名（作者名寫在符紙上，m.use.by）
  function soldFu(it, n) { const m = it && it.m; if (m && m.sk === 'fu' && m.use && m.use.by && m.use.by === G.fullName()) addSrc('fu_sold', { v: C.SRC.fu_sold[1] * n }); }
  function sold(eq, bid) {
    const A = author(eq), g = eq.sign, s = S(); if (!A || !s) return;
    if (A.kind === 'you' && !A.unsigned) {
      const f = F(), gi = RAR.indexOf(eq.rarity);
      f.works++; f.out.push(eq.uid); if (f.out.length > 8) f.out.shift();
      if (!f.best || gi > f.best[0]) f.best = [gi, eq.name];
    }
    const B = D.BUILDINGS[bid], N = window.SHL_NPC, h = B && N && N.holderOf(B.npc);
    let t = null;
    if (A.kind === 'npc' && h && g.by === h.pid) t = STR.said.mine;
    else if (A.kind === 'npc' && g.ws === C.SHOP_WS[bid]) t = STR.said.elder;
    else if (A.kind === 'you' && !A.unsigned && h && h.met >= 3) t = STR.said.yours;
    else if (A.tier >= 2 && !A.unsigned) t = tx(STR.said.famed, { name: A.name });
    if (t && B) s.say = { npc: B.npc, text: t };
  }

  // ================= 記事「名聲」頁 =================
  function journalHtml() {
    const f = has() ? S().fame : null, rp = repute(), t = titleName();
    let h = '<h3 data-testid="fame-head">' + STR.tab + '</h3><p class="sub">' + STR.head + '</p>';
    h += '<p data-testid="fame-repute">' + STR.repute + '：<b>' + (rp.name || '—') + '</b>' + (t ? '　' + STR.title + '：<b class="gold" data-testid="fame-title">' + esc(t) + '</b>' : '') + '</p>';
    LINES.forEach((l) => {
      const v = get(l), ti = tierOfV(v), w = Math.round(Math.min(1, v / 500) * 100);
      h += '<div class="jrow" data-testid="fame-' + l + '"><b>' + C.NAMES[l] + '</b>　<span class="' + (ti ? 'jade' : 'sub') + '" data-testid="fame-tier-' + l + '">' + C.TIERS[ti][1] + '</span>　<span class="sub" data-testid="fame-v-' + l + '">' + v + '</span>　<span style="display:inline-block;width:100px;height:6px;background:rgba(255,255,255,.12);vertical-align:middle;position:relative"><i style="position:absolute;left:0;top:0;height:6px;background:var(--gold);width:' + w + 'px"></i></span></div>';
    });
    h += '<p class="sub"><b>' + STR.recent + '</b></p>';
    const L = f ? f.log : [];
    h += L.length ? L.slice().reverse().map((x) => '<p class="sub" data-testid="fame-log">第 ' + x[0] + ' 日　' + esc(STR.why[x[1]] || x[1]) + '　' + C.NAMES[x[2]] + ' ' + (x[3] > 0 ? '+' : '−') + Math.abs(x[3]) + '</p>').join('') : '<p class="sub">' + (C.LINES.some((l) => get(l)) ? '—' : STR.none) + '</p>';
    return h + '<h3>' + STR.place + '</h3>';
  }

  return { add, addSrc, get, tier, tierOfV, top, effect, npcFame, repute, call, greet, tag, detectMult, hunterMult, daily, epitaph, journalHtml,
    titleName: () => titleName(), tabName: () => STR.tab, capped, F, LINES,
    sign, author, worth, tipLines, worthNote, sold, soldFu, ancientName, seatFame };
})();
