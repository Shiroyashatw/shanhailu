/* 《山海錄》懸壺社的專屬玩法「行醫」與其餘好處（DEV-HEAL；依據 docs/specs/SPEC-FAC.md 2.1–2.5、SPEC-CRAFT.md 4.2、4.3、第 9 節）
 * 照 js/route_kiln.js 的做法：資料在 js/route_data.js（D.ROUTES.xuanhu、D.ROUTE.HEAL、D.ROUTE.SYMPTOMS、D.ROUTE.SEVERE），
 * 這一檔只用 js/route.js 的公開接口（action、view／openView、rankOf、hereEntry、tally、gainRep、buyMult、svcMult、say、done、ui）。
 * 煉藥成品只透過 js/craft.js 的公開函式讀（K、recipe、refPts、knownList、rec），不改引擎。
 *
 * 做的事：
 *   1. 行醫（2.5）：三個入口各有病患名額，每日 00:00 補滿（病患由世界擲骰產生，不吃 S.rng；沒入會的人看不到也不寫存檔）。
 *      對症看藥的「主性」（不認物品 id）；照方子的名藥效果足，自由配的無名藥主性對了也算，診金與聲望打七成；品級高的藥診金高。
 *      病患數量一律經過修正器：Time.mod 'heal.patients'（乘）、'heal.patientsAdd'（加）；症狀權重 'heal.symptomW'；診金 'heal.fee'；聲望 'heal.rep'。
 *      獸潮、冬季、渡陰關藥攤、颶風與寒流過後（wx.aftermath）都是掛在這些修正器上的，之後第三層的事件照樣掛。
 *   2. 升階教圖譜（2.3 技藝欄）：route.rank 時把那一階好處裡的 recipe 教給你；已經會（自己悟出）的不重複。
 *   3. 社徒在藥鋪的藥爐煉藥，煉壞機率減半（Time.mod 'craft.ruinMul'；game.js 的 host 擲骰掛點）。
 *   4. 藥師：藥鋪每日留一份稀有藥材給你買（入口的專屬動作）。
 *   5. 功績「親手煉 10 份藥交給社裡」：訂製交件（與行醫用掉的名藥）都算，但每種藥只算到自己煉過的份數（藥典「做過的成品」）。
 *
 * 存檔欄位：S.ident.x.xuanhu = { pt: { 病患id: { got, fee, rep, free, fail, done } }, surge: [ … ], tide: { start, end, town } | null, res: { 入口: 日 } }
 *   缺欄位讀檔時以預設補；只有第一次「寫」才建立（下藥、天候事件時是社員、買留貨），不升 SCHEMA。
 */
'use strict';

(function () {
  const RT = window.SHL_ROUTE, G = window.SHL, D = window.SHL_DATA, TM = window.SHL_TIME, CR = window.SHL_CRAFT;
  if (!RT || !G || !CR) return;
  const K = G._k, F = 'xuanhu', H = D.ROUTE.HEAL, SYM = D.ROUTE.SYMPTOMS, SEV = D.ROUTE.SEVERE;
  const STR = D.ROUTE_STR.heal, RS = D.ROUTE_STR.reserve, SK = 'yao';
  const IC = window.SHL_ICONS || { has: () => false };
  const SICK = window.SHL_SICK || null; // DEV-SICK：病患的病與玩家自己的病用同一套對症判斷（js/sick.js）
  const tx = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] !== undefined ? v[k] : m));
  const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const r2 = (x) => Math.round(x * 100) / 100;
  const day = () => K.dayOf(K.S.t);
  const rank = () => RT.rankOf(F);
  const law = () => window.SHL_LAW || null;

  // ================= 存檔欄位：讀用預設、寫才建立 =================
  function X(write) {
    const s = K.S, id = (s && s.ident) || null;
    const blank = () => ({ pt: {}, surge: [], tide: null, res: {} });
    if (!write) { const x = id && id.x && id.x[F]; return x ? Object.assign(blank(), x) : blank(); }
    RT.ensure(); const x = s.ident.x;
    if (!x[F]) x[F] = blank();
    const b = blank(); Object.keys(b).forEach((k) => { if (x[F][k] === undefined) x[F][k] = b[k]; });
    return x[F];
  }

  // ================= 世界狀態：獸潮、冬季 =================
  // 獸潮：進行中看 S.world.tide；結束後 2 日看自己記下的 tide（worldTick 在 00:00 把 W.tide 清掉，所以進行中每天記一次）
  function tideState(d) {
    const W = K.S && K.S.world, td = W && W.tide;
    if (td && d >= td.start && d <= td.end) return 'on';
    const last = td && d > td.end ? td : X().tide;
    if (last && d > last.end && d <= last.end + H.tide.after) return 'after';
    return null;
  }
  function winter(d) { return TM.seasonOf((d - 1) * 1440 + 720) === 3; }

  // ================= 天候事件帶來的病患（wx.aftermath） =================
  // 颶風過後：事件帶 patients 人數，依序分到 H.surge.typhoon.at；寒流過後：frostbite，固定 H.surge.cold.n 位
  function surgeFor(e, d) {
    const out = [];
    X().surge.forEach((s) => {
      if (d < s.from || d > s.until) return;
      const k = s.at.indexOf(e); if (k < 0) return;
      // 第 j 位送到 at[j % 處數]；症狀輪流（每處錯開一格，免得一處全是外傷、另一處全是失血）
      for (let j = 0; j < s.n; j++) if (j % s.at.length === k) out.push({ kind: s.kind, sym: s.sym[(Math.floor(j / s.at.length) + k) % s.sym.length] });
    });
    return out;
  }
  function addSurge(kind, n, P) {
    if (!(n > 0)) return;
    const d = day();
    X(true).surge.push({ kind, n, from: d, until: d + P.days - 1, at: P.at.slice(), sym: P.sym.slice() });
  }
  TM.on('wx.aftermath', (e) => {
    if (!e || !K.S || rank() < 0) return; // 沒入會不寫存檔（入會前的颶風不追溯）
    if (e.kind === 'typhoon' && e.patients > 0) addSurge('typhoon', e.patients, H.surge.typhoon);
    if (e.frostbite) addSurge('cold', H.surge.cold.n, H.surge.cold);
  });

  // ================= 修正器（病患數量、症狀權重）：世界狀態都掛在這裡 =================
  TM.mod('heal.patients', (c) => (c.f === F && H.tide.at.includes(c.entry) && tideState(c.day) ? H.tide.mul : 1));
  TM.mod('heal.patientsAdd', (c) => (c.f === F ? surgeFor(c.entry, c.day).length : 0));
  H.bias.forEach((b) => TM.mod('heal.symptomW', (c) => {
    if (c.f !== F || c.sym !== b.sym || (b.at && !b.at.includes(c.entry))) return 1;
    if (b.when === 'tide' && !tideState(c.day)) return 1;
    if (b.when === 'winter' && !winter(c.day)) return 1;
    return b.mul;
  }));

  // ================= 病患（每個入口每天一批；世界擲骰） =================
  function symW(e, d, s) { return (H.symW[s] || 0) * TM.modMul('heal.symptomW', { f: F, entry: e, day: d, sym: s }); }
  function drawSym(e, d, u, not) {
    const ids = Object.keys(SYM).filter((s) => !not.includes(s)), w = ids.map((s) => symW(e, d, s)), tot = w.reduce((a, b) => a + b, 0);
    if (!(tot > 0)) return null;
    let x = u * tot; for (let i = 0; i < ids.length; i++) { x -= w[i]; if (x < 0) return ids[i]; }
    return ids[ids.length - 1];
  }
  function count(e, d) {
    if (H.slots[e] === undefined) return 0;
    const ctx = { f: F, entry: e, day: d };
    return clamp(Math.round(H.slots[e] * TM.modMul('heal.patients', ctx)) + Math.round(TM.modAdd('heal.patientsAdd', ctx)), 0, H.max);
  }
  function patients(e, d) {
    d = d === undefined ? day() : d;
    const n = count(e, d); if (!n) return [];
    const forced = surgeFor(e, d), k0 = Math.max(0, n - forced.length), pool = H.who[e] || ['病患'], tag = 'heal:' + e, out = [];
    for (let i = 0; i < n; i++) {
      const u = (j) => K.wrnd(tag, d, i * 8 + j);
      let syms, surge = null;
      if (i >= k0) { const f = forced[i - k0]; syms = [f.sym]; surge = f.kind; }
      else {
        const a = drawSym(e, d, u(0), []); syms = a ? [a] : [];
        if (a && u(1) < H.pTwo) { const b = drawSym(e, d, u(2), [a]); if (b) syms.push(b); }
      }
      const severe = !surge && syms.length === 1 && !!SYM[syms[0]].sick && u(3) < H.pSevere; // DEV-SICK：五種病都可能是重症
      out.push({ id: e + ':' + d + ':' + i, entry: e, day: d, i, who: pool[Math.floor(u(4) * pool.length)], syms, severe, surge });
    }
    return out;
  }
  function stateOf(pid) { return X().pt[pid] || { got: [], fee: 0, rep: 0, free: false, fail: false, done: false, lit: false }; }

  // ================= 藥：主性、強度、名字、效果（只讀成品實例；不認物品 id） =================
  const refCache = {};
  // DEV-SICK：一份藥的主性、副性與強度改由 js/sick.js 的 medOf 讀（玩家治自己與治病患同一個函式）；沒載入時用原本的
  function medOf(it) { return SICK ? SICK.medOf(it) : medOfLocal(it); }
  function medOfLocal(it) {
    if (!it || it.k === 'eq') return null;
    if (it.m) {
      if (it.m.sk !== SK) return null;
      return { main: it.m.main || null, pts: it.m.main ? (it.m.pts || {})[it.m.main] || 0 : 0, named: !!it.m.named, use: it.m.use || {}, grade: it.m.grade || 'white' };
    }
    // 沒有實例資料的舊物品（金創藥水、店裡買的…）＝照圖譜、凡品材料做的那一份：主性與點數取圖譜的基準
    const R = CR.K(SK).recipes.find((r) => r.out === it.k); if (!R) return null;
    if (refCache[R.id] === undefined) refCache[R.id] = CR.refPts(SK, R);
    return { main: R.main, pts: refCache[R.id], named: true, use: D.ITEMS[it.k].use || {}, grade: it.q || 'white' };
  }
  function fxOk(fx, use) { return !!fx && Object.keys(fx).some((k) => { const v = use[k] || 0, w = fx[k]; return w > 0 ? v >= w : v <= w; }); }
  // 對不對症：主性在症狀表裡（照規格與工作包：外傷流血→止血、失血虛弱→生肌、中毒→化毒、疲病→提神、寒傷→暖），
  // 或成品的實際效果有症狀表的 fx（例：祛瘴丸主性是提神、但會解毒；金創藥水主性是止血、但回 30 命——規格寫它治失血虛弱）
  // DEV-SICK：病（五種）照 SHL_SICK.treat：'cure' 治好、'light' 重症降回輕症、'weak' 對症但藥力不夠、'no' 不對症
  function outcome(sym, med, severe) {
    if (!med) return 'no';
    const S0 = SYM[sym]; if (!S0) return 'no';
    if (S0.sick) return SICK ? SICK.treat(S0.sick, severe ? 'severe' : 'light', med) : 'no';
    return (!!med.main && S0.main.includes(med.main)) || fxOk(S0.fx, med.use) ? 'cure' : 'no';
  }
  function cures(sym, med, severe) { return outcome(sym, med, severe) === 'cure'; }
  // 收購價的基底（照 game.js sellPrice：當地行情；成品乘品級倍率、無名藥七成；不含議價、行會加成、獸潮漲價）
  function basePrice(it, e) {
    const P = D.PLACES[RT.placeOf(e)], T = D.PRICES[P ? P.price : 'huiyao'] || {};
    let p = T[it.k];
    const q = G.gradeOf(it);
    if (it.m) { const N = CR.K(it.m.sk).N; p = (it.m.named && p ? p : it.m.val) * D.RARITY[q].mult * (it.m.named ? 1 : N.freePrice); }
    else if (p && q !== 'white') p *= D.RARITY[q].mult;
    return p || 0;
  }
  function feeOf(it, e) { return Math.round(basePrice(it, e) * H.feeMult * TM.modMul('heal.fee', { f: F, entry: e, it })); }
  function medsInPack() { const out = []; K.S.pack.forEach((it, i) => { const m = !(it && it.m && it.m.fake) && medOf(it); if (m) out.push({ i, it, m }); }); return out; } // DEV-DARK-b：摻水的假藥不列（SPEC-DARK 4.1）

  // ================= 功績：親手煉的藥交給社裡 =================
  // 每種藥只算到藥典「做過的成品」的份數為止（店裡買來的不算）；訂製交件、行醫用掉的名藥都算
  function creditBrew(name, n) {
    if (!name || !(n > 0)) return 0;
    const made = ((CR.rec(SK).made || {})[name] || {}).n || 0, used = RT.tallyOf('xh:brewUsed:' + name);
    const c = clamp(made - used, 0, n);
    if (c) { RT.tally('xh:brew', c); RT.tally('xh:brewUsed:' + name, c); }
    return c;
  }
  TM.on('route.jobDone', (e) => { if (e && e.f === F && e.job.kind === 'order') creditBrew(D.ITEMS[e.job.item].name, e.job.n); });

  // ================= 下藥 =================
  function whereOk(pid) {
    const e = RT.hereEntry(F), pe = String(pid).split(':')[0];
    if (!e || e !== pe) return { ok: false, why: tx(STR.why.here, { at: RT.entryName(pe) }) };
    if (D.BUILDINGS[e] && !G.isOpen(e)) return { ok: false, why: tx(STR.why.closed, { at: RT.entryName(e) }) };
    return { ok: true, e };
  }
  function canGive(p, it) {
    const w = whereOk(p.id); if (!w.ok) return w;
    if (rank() < H.treatRank) return { ok: false, why: STR.why.rank };
    const s = stateOf(p.id); if (s.done || s.fail) return { ok: false, why: STR.why.done };
    if (p.severe && rank() < H.severeRank) return { ok: false, why: STR.why.hidden };
    if (it !== undefined && !medOf(it)) return { ok: false, why: STR.why.notMed };
    return { ok: true };
  }
  function sevOf(p, s, st) { return p.severe && s === p.syms[0] && !(st && st.lit); }
  function symName(p, s, st) { return sevOf(p, s, st) ? SEV.name + '・' + SYM[s].name : SYM[s].name; }
  function give(pid, idx) {
    const pe = String(pid).split(':')[0], p = patients(pe).find((x) => x.id === pid);
    if (!p) return RT.say(STR.why.done, 'bad');
    const it = K.S.pack[idx], c = canGive(p, it); if (!c.ok) return RT.say(c.why, 'bad');
    const med = medOf(it), copy = Object.assign({}, it, { n: 1 }), medName = G.itemName(copy), fee = feeOf(copy, p.entry);
    const st = X(true), s = st.pt[pid] || (st.pt[pid] = { got: [], fee: 0, rep: 0, free: false, fail: false, done: false });
    // 藥用掉（一份）、花 0.5 小時
    it.n -= 1; if (it.n <= 0) K.S.pack[idx] = null;
    K.passTime(H.hours);
    if (K.S.dead) return RT.done();
    const pending = p.syms.filter((x) => !s.got.includes(x));
    let hit = pending.find((x) => cures(x, med, sevOf(p, x, s)));
    if (hit && fakeHurt(p)) { s.fail = true; RT.say(tx(DL.S.notCured, { who: p.who }), 'bad'); TM.emit('heal.fail', { f: F, patient: p, it: copy }); return RT.done(); } // DEV-DARK-b：流向 fake
    // DEV-SICK：重症給了「中」的對症藥：降回輕症（還要再一份），不算失敗、不給診金
    const half = !hit && pending.find((x) => sevOf(p, x, s) && outcome(x, med, true) === 'light');
    if (half) {
      s.lit = true;
      RT.say(tx(STR.log.lighter, { med: medName, who: p.who, sym: SYM[half].name }), 'good');
      return RT.done();
    }
    if (!hit) {
      s.fail = true;
      const weak = pending.find((x) => outcome(x, med, sevOf(p, x, s)) === 'weak');
      RT.say(tx(weak ? STR.log.weak : STR.log.wrong, { med: medName, who: p.who, sym: symName(p, weak || pending[0], s) }), 'bad');
      TM.emit('heal.fail', { f: F, patient: p, it: copy });
      return RT.done();
    }
    s.got.push(hit);
    const mult = med.named ? 1 : H.freeRep;
    s.fee += fee; s.rep = r2(s.rep + (p.severe && hit === p.syms[0] ? H.repSevere : H.rep) * mult);
    if (!med.named) s.free = true;
    if (med.named) creditBrew(copy.m ? copy.m.name : D.ITEMS[copy.k].name, 1); // 行醫用掉的名藥也算「親手煉的藥交給社裡」
    if (s.got.length < p.syms.length) {
      const left = p.syms.filter((x) => !s.got.includes(x));
      RT.say(tx(STR.log.right, { who: p.who, sym: symName(p, hit), med: medName }) + tx(STR.log.half, { sym: left.map((x) => symName(p, x)).join('、') }), 'good');
      return RT.done();
    }
    // 治好：診金與聲望（兩個症狀各算一次，另加 +1；無名藥打七成）
    s.done = true;
    const ctx = { f: F, entry: p.entry, patient: p };
    const rep = r2((s.rep + (p.syms.length > 1 ? H.repBoth * (s.free ? H.freeRep : 1) : 0)) * TM.modMul('heal.rep', ctx));
    K.S.silver += s.fee; K.S.stats.maxSilver = Math.max(K.S.stats.maxSilver || 0, K.S.silver);
    RT.say(tx(STR.log.right, { who: p.who, sym: symName(p, hit), med: medName }) + tx(STR.log.cured, { who: p.who, fee: s.fee, rep }) + (s.free ? STR.log.curedFree : ''), 'good');
    RT.gainRep(F, rep);
    RT.tally('xh:cure'); if (p.severe) RT.tally('xh:cureSevere');
    // 善惡：對症治好算輕善（js/law_data.js 的「送藥」give_potion；在店裡＝有人看見）
    if (law()) law().act('give_potion', { seen: true, bld: p.entry });
    TM.emit('heal.cured', { f: F, patient: p, fee: s.fee, rep });
    return RT.done();
  }

  // ================= 升階教圖譜（2.3 技藝欄） =================
  function teach(f, rk, quiet) {
    const r = D.ROUTES[f]; if (!r) return [];
    const got = [];
    (r.perks[rk] || []).filter((p) => p.kind === 'recipe' && p.ids && p.ids.length).forEach((p) => {
      const sk = p.sk || SK, kl = CR.knownList(sk), learned = [], skip = [];
      p.ids.forEach((id) => { const R = CR.recipe(sk, id); if (!R) return; if (kl.includes(id)) skip.push(R.name); else { kl.push(id); learned.push(R.name); got.push(id); } });
      // 升階當下：寫日誌並顯示在行會總覽的訊息列（RT.say）；隔日補教（舊存檔）只寫日誌
      const say = (t, c) => (quiet ? K.log(t, c) : RT.say(t, c));
      if (learned.length) say(tx(D.ROUTE_STR.teach, { name: RT.fname(f), list: learned.map((x) => '「' + x + '」').join('、') }) + (skip.length && !quiet ? tx(D.ROUTE_STR.teachSkip, { list: skip.join('、') }) : ''), 'good');
      else if (skip.length && !quiet) say(tx(D.ROUTE_STR.teachSkip, { list: skip.join('、') }).replace(/^（|）$/g, ''), '');
    });
    return got;
  }
  TM.on('route.rank', (e) => { if (e && D.ROUTES[e.f] && (D.ROUTES[e.f].perks[e.rank] || []).some((p) => p.kind === 'recipe')) teach(e.f, e.rank); });

  // ================= 每日 00:00：記獸潮、清掉昨天的病患與過期的天候病患；補教（舊存檔裡已是社徒的人） =================
  TM.on('time.newDay', (e) => {
    const s = K.S; if (!s || !s.ident) return;
    if (rank() >= 0) {
      const W = s.world; if (W && W.tide && e.day >= W.tide.start && e.day <= W.tide.end) X(true).tide = { start: W.tide.start, end: W.tide.end, town: W.tide.town };
      for (let i = 1; i <= rank(); i++) teach(F, i, true);
    }
    const x = s.ident.x && s.ident.x[F]; if (!x) return;
    if (x.pt) Object.keys(x.pt).forEach((pid) => { if (+pid.split(':')[1] < e.day) delete x.pt[pid]; });
    if (x.surge) x.surge = x.surge.filter((v) => v.until >= e.day);
  });

  // ================= 社徒：在藥鋪的藥爐煉，煉壞機率減半（好處 service:ruin） =================
  TM.mod('craft.ruinMul', (c) => (c && c.sk === SK && c.scene === 'town' && c.B && H.ruinAt.includes(c.B.type) && RT.rankOf(F) >= 0 ? RT.svcMult('ruin') : 1));

  // ================= 藥師：藥鋪每日留一份稀有藥材 =================
  function reserveOf(e, d) {
    d = d === undefined ? day() : d;
    const P = H.reserve.pool, [k, q] = P[Math.floor(K.wrnd('heal:reserve:' + e, d, 0) * P.length)];
    const Pl = D.PLACES[RT.placeOf(e)], T = D.PRICES[Pl ? Pl.price : 'huiyao'] || {};
    const price = Math.max(1, Math.round((T[k] || 0) * D.RARITY[q].mult * H.reserve.mark * RT.buyMult({ it: { k } }, D.BUILDINGS[e])));
    return { k, q, price, name: D.ITEMS[k].name + (q !== 'white' ? '（' + D.RARITY[q].name + '）' : '') };
  }
  function reserveCheck() {
    const e = RT.hereEntry(F); if (!e || !H.reserve.at.includes(e)) return { ok: false, why: RS.here };
    if (D.BUILDINGS[e] && !G.isOpen(e)) return { ok: false, why: tx(STR.why.closed, { at: RT.entryName(e) }) };
    if (X().res[e] === day()) return { ok: false, why: RS.bought };
    const r = reserveOf(e);
    if (K.S.silver < r.price) return { ok: false, why: tx(RS.silver, { price: r.price }) };
    const it = r.q === 'white' ? { k: r.k, n: 1 } : { k: r.k, n: 1, q: r.q };
    if (!K.canAdd(it)) return { ok: false, why: RS.full };
    return { ok: true, e, r, it };
  }
  RT.action('xh_reserve', {
    f: F, skill: 'xh_reserve', where: 'entry',
    show: () => H.reserve.at.includes(RT.hereEntry(F)),
    label: () => RS.btn,
    note: () => { const e = RT.hereEntry(F); if (!e || !H.reserve.at.includes(e)) return ''; const r = reserveOf(e); return tx(RS.note, { item: r.name, price: r.price }); },
    tip: () => RS.tip,
    check: reserveCheck,
    run: () => {
      const c = reserveCheck(); if (!c.ok) return RT.say(c.why, 'bad');
      K.S.silver -= c.r.price; K.addItem(c.it); X(true).res[c.e] = day();
      RT.say(tx(RS.log, { item: c.r.name, price: c.r.price }), 'good');
    },
  });

  // ================= 行醫：入口的專屬動作＋專屬畫面 =================
  function todo(e) { return patients(e).filter((p) => { const s = stateOf(p.id); return !s.done && !s.fail; }).length; }
  RT.action('heal', {
    f: F, min: 0, where: 'entry',
    label: () => STR.btn,
    note: () => { const e = RT.hereEntry(F); if (!e) return ''; const n = patients(e).length; return n && !todo(e) ? STR.noteDone : tx(STR.note, { n }); },
    tip: () => STR.intro,
    run: () => RT.openView('heal'),
  });
  function ico(id, g, size) { return id && IC.has(id) ? '<i class="px ic-' + id + '" style="width:' + size + 'px;height:' + size + 'px"></i>' : '<span class="gl">' + esc(g || '') + '</span>'; }
  function worldLines(e, d) {
    const W = STR.world, out = [], ts = tideState(d);
    if (ts && H.tide.at.includes(e)) out.push(tx(W.tide, { when: STR.tideWhen[ts] }));
    if (winter(d)) out.push(W.winter);
    if (e === 'dy_apoth') out.push(W.dy);
    const sg = surgeFor(e, d), ty = sg.filter((x) => x.kind === 'typhoon').length, co = sg.filter((x) => x.kind === 'cold').length;
    if (ty) out.push(tx(W.typhoon, { n: ty }));
    if (co) out.push(tx(W.cold, { n: co }));
    return out;
  }
  function patientCard(p, sel) {
    const s = stateOf(p.id), rk = rank(), hidden = p.severe && rk < H.severeRank;
    const stTxt = s.done ? STR.st.cured : s.fail ? STR.st.fail : s.got.length ? STR.st.half : STR.st.wait;
    let h = '<div class="hlpt' + (sel ? ' on' : '') + (s.done ? ' done' : s.fail ? ' fail' : '') + '" data-testid="heal-pt-' + p.i + '">';
    h += '<div class="hlhd"><b>' + esc(p.who) + '</b><span class="hlst" data-testid="heal-st-' + p.i + '">' + stTxt + '</span></div>';
    h += '<div class="hlsym" data-testid="heal-sym-' + p.i + '">';
    if (hidden) h += '<span class="sev unk">' + esc(STR.severeHide) + '</span>';
    else p.syms.forEach((x) => { const sv = sevOf(p, x, s); h += '<span class="' + (s.got.includes(x) ? 'got' : '') + (sv ? ' sev' : '') + '"><em>' + esc(symName(p, x, s)) + '</em>' + esc(sv ? SEV.look : SYM[x].look) + '</span>'; });
    h += '</div>';
    const c = canGive(p);
    if (rk >= H.treatRank && !hidden && !s.done && !s.fail) h += '<button class="btn' + (c.ok ? ' gold' : ' dis') + '" ' + (c.ok ? '' : 'disabled title="' + esc(c.why) + '"') + ' data-a="route" data-v="vx:sel:' + p.id + '" data-testid="heal-sel-' + p.i + '">' + (sel ? STR.pickClose : '看診') + '</button>';
    return h + '</div>';
  }
  function pickHtml(p) {
    const meds = medsInPack(), T = CR.K(SK);
    let h = '<div class="hlpick" data-testid="heal-pick"><h3>' + esc(tx(STR.pick, { who: p.who })) + '</h3>';
    if (!meds.length) return h + '<p class="sub">' + STR.pickNone + '</p></div>';
    h += '<div class="hlmeds">';
    meds.forEach(({ i, it, m }) => {
      const one = Object.assign({}, it, { n: 1 }), main = m.main ? tx(STR.medMain, { main: T.props[m.main].name }) : STR.medMix;
      h += '<div class="hlmed" data-testid="heal-med-' + i + '">' + ico(G.itemIcon(it), G.itemGlyph(it), 24) + '<span class="hlmn"><b class="g-' + G.gradeOf(it) + '">' + esc(G.itemName(one)) + ' ×' + it.n + '</b><span>' + esc(main + (m.named ? '' : '・' + STR.medFree) + '・' + tx(STR.fee, { n: feeOf(one, p.entry) })) + '</span></span>'
        + '<button class="btn gold" data-a="route" data-v="vx:give:' + p.id + '|' + i + '" data-testid="heal-give-' + i + '">' + STR.give + '</button></div>';
    });
    return h + '</div></div>';
  }
  RT.view('heal', {
    f: F,
    title: () => { const e = RT.hereEntry(F); return tx(STR.title, { at: e ? RT.entryName(e) : '' }); },
    html: (f, arg) => {
      const e = RT.hereEntry(F); if (!e) return '<p class="sub">' + tx(STR.why.here, { at: D.ROUTES[F].entries.map(RT.entryName).join('、') }) + '</p>';
      const d = day(), list = patients(e, d), rk = rank();
      let h = '<p class="hlintro" data-testid="heal-intro">' + esc(tx(STR.intro, { n: list.length, h: H.hours })) + '</p>';
      h += '<p class="hlnote ' + (rk >= H.treatRank ? '' : 'gold') + '" data-testid="heal-who">' + esc(rk >= H.treatRank ? STR.can : STR.watch) + '</p>';
      const wl = worldLines(e, d); if (wl.length) h += '<p class="hlworld" data-testid="heal-world">' + esc(wl.join('')) + '</p>';
      if (!list.length) return h + '<p class="sub">' + STR.none + '</p>';
      const sel = list.find((p) => p.id === arg) || null;
      h += '<div class="hlpts" data-testid="heal-list">' + list.map((p) => patientCard(p, sel === p)).join('') + '</div>';
      if (sel && canGive(sel).ok) h += pickHtml(sel);
      return h;
    },
    act: (arg) => {
      const [a, rest] = String(arg).split(/:(.*)/s);
      if (a === 'sel') { RT.ui.arg = RT.ui.arg === rest ? null : rest; return K.emit(); }
      if (a === 'give') { const [pid, idx] = rest.split('|'); RT.ui.arg = null; return give(pid, +idx); }
      return false;
    },
  });

  // ================= 暗路（SPEC-DARK 3.4、4.1、Q4 甲；DEV-DARK-b） =================
  // 1. 黑買主：往懸壺社的 buyers 補帶 at 的那幾筆（js/dark.js 第一次用時併進登記表）；不改 route_data.js
  //    鬼市收三種暗藥、牙行收蒙汗藥（黑水聲望 10）、寄魂鋪收斷腸散（身上有斷腸散或內丹才開門）、黑攤收自己煉的金創藥水與解毒丸（兩種合計 5 份；九 17 起店貨不收）、
  //    沼蠱草棚（FZ-17 的第一棟，服務由 DEV-DARK-d 開）收毒藤與蛭腺。全部觸犯 xh_evil（成員 0.10 被同行檢舉）
  const XH = D.ROUTES[F], DL = CR.K(SK).dilute, DK = () => window.SHL_DARK;
  const EV = { rule: [F, 'xh_evil'], eye: 0.10 };
  const HEAL = { id: 'heitan:heal', who: 'duanlu', at: 'heitan_0', price: { pot_hp: 12, antidote: 10 }, take: 'ownBrew', demand: { B: [50, 1.2] }, cap: 5, deed: 'aid_bandit', flow: 'heal', trace: true }; // 九 17：只收自己煉的（有 m）
  const HEAL_NO = '{name}把藥推回來：「藥鋪買的拿來做什麼？弟兄們要的是你自己煉的。」';
  const GU = { id: 'gucao:gu', who: 'gumu', at: 'gucao_0', mult: 1.5, base: 'duyin', cap: 6, deed: 'aid_gumu', flow: 'gu' };
  if (XH && XH.buyers) {
    const bu = XH.buyers, push = (k, b) => (bu[k] = bu[k] || []).push(Object.assign({ stance: '黑' }, b, EV));
    push('dark', { who: 'heishui', at: 'houxiang_0', items: ['r_mh', 'r_ruanjin', 'r_dc'], byRid: true, price: { r_mh: 34, r_ruanjin: 20, r_dc: 60 }, cap: 4, deed: 'fence_sell', flow: { r_mh: 'mh', r_ruanjin: 'rj', r_dc: 'dc' } });
    push('dark', { who: 'yahang', at: 'houxiang_1', items: ['r_mh'], byRid: true, price: 48, cap: 2, need: { blackRep: 10 }, deed: 'supply_renlu', flow: 'yh' });
    push('dark', { who: 'jiuyou', at: 'houxiang_2', items: ['r_dc'], byRid: true, price: 84, cap: 2, need: { carry: ['r_dc', 'beast_core'] }, deed: 'supply_kill', flow: 'dc', flowW: 2 });
    push('pot_hp', HEAL); push('antidote', HEAL);
    push('vine_du', GU); push('leech_gland', GU);
  }
  // 社規 xh_fake 接上行為（xh_poison、xh_evil 在 js/black_data.js）
  ((XH && XH.rules) || []).forEach((r) => { if (r.id === 'xh_fake') { r.deed = 'sell_fake'; delete r.pending; } });

  // 2. 藥印（3.4）：成員在藥鋪、傷兵帳的藥爐煉的藥記 m.sign；開關在三處入口。不打藥印的藥賣正買主打八折；暗藥一律沒有藥印
  const SG = { on: '藥印：打藥印', off: '藥印：不打藥印', note: '點一下切換', tip: '在藥鋪、傷兵帳的藥爐煉的藥要不要打上藥印。不打：藥鋪只肯出八成；打了：賣給斷路幫的藥被搜出來時追得到你。', log: { on: '之後煉的藥都打上藥印。', off: '之後煉的藥不打藥印。' } };
  const signing = () => !X().unsigned;
  RT.action('xh_sign', { f: F, min: 0, where: 'entry', label: () => (signing() ? SG.on : SG.off), note: () => SG.note, tip: () => SG.tip,
    run: () => { const x = X(true); x.unsigned = !x.unsigned; RT.say(x.unsigned ? SG.log.off : SG.log.on); } });
  const TY = CR.K(SK); TY.hooks = TY.hooks || {};
  const post0 = TY.hooks.post;
  TY.hooks.post = (m, res, R) => {
    const k0 = post0 ? post0(m, res, R) : false;
    if (rank() < 0 || (R && R.dark) || !K.S || K.S.scene !== 'town') return k0;
    const st = CR.station(SK); if (st.src !== 'bld' || !st.ok) return k0;
    m.sign = { f: F, mark: signing(), day: day() };
    return true; // 照方子的凡品本來不留 m（跟店貨疊在一起）；打了藥印就要留
  };
  TM.mod('route.sellMult', (c) => { const sg = c.it.m && c.it.m.sign; return sg && sg.f === F && !sg.mark && !c.B.black ? XH.mark.unmarkedMult : 1; });

  // 3. 摻水假藥（4.1、Q4 甲）
  const isFake = (it) => !!(it && it.m && it.m.fake);
  const canDilute = (it) => !!(it && it.n > 0 && it.m && it.m.sk === SK && it.m.form === DL.form && !it.m.fake);
  const isMed = (it) => !!it && (D.ITEM_CLASS[it.k] === 'potion' || !!(it.m && it.m.sk === SK));
  const npcName = (B) => (D.NPCS[B.npc] || B).name;
  function dilute() {
    const s = K.S; if (!s || s.dead || s.combat) return false;
    const st = CR.station(SK), fire = s.scene === 'wild' && !!s.fire;
    const no = (t) => { K.log(t, 'bad'); K.emit(); return false; };
    if (!st.ok && !fire) return no((st.why || '要有藥爐或營火') + '。');
    if (!CR.leadInfo(SK, DL.lead).ok) return no(DL.S.noWater);
    const i = s.pack.findIndex(canDilute); if (i < 0) return no(DL.S.none);
    const it = s.pack[i], use = {};
    Object.keys(it.m.use || {}).forEach((k) => { use[k] = ['cure', 'unbleed', 'oil'].includes(k) ? it.m.use[k] : Math.round(it.m.use[k] * DL.mult * 100) / 100; });
    const out = { k: TY.forms[DL.form].item, n: DL.n, m: Object.assign({}, it.m, { fake: true, use, id: it.m.id + ':f' }) }; // 掛在湯的底物品上：差事（數舊物品 id）、黑攤都不收
    if (it.x) out.x = it.x;
    if (it.n > 1 && !K.canAdd(out)) return no('行囊滿了。');
    const name = G.itemName(Object.assign({}, it, { n: 1 }));
    it.n -= 1; if (it.n <= 0) s.pack[i] = null;
    K.passTime(DL.hours, { fat: 1 }); if (s.dead) return K.commit();
    K.addItem(out); K.log(tx(DL.S.done, { name }), 'bad'); K.commit(); return true;
  }
  // 被看穿（當場）或被認出（隔天）：那家店 7 日不收你的藥、輕惡 sell_fake（有人看見）、懸壺社除名
  function caught(bid, line, what) {
    const x = DK().X(true), B = D.BUILDINGS[bid], L = law();
    (x.fakeBan = x.fakeBan || {})[bid] = day() + DL.banDays - 1;
    K.log(tx(line, { name: npcName(B), what }), 'bad');
    if (L) L.act('sell_fake', { seen: true, bld: bid, loc: B.place });
    if (rank() >= 0) RT.breakRule(F, 'xh_fake', 'seen');
  }
  const soldToday = (x, bid) => (x.fakeSold || []).filter((e) => e.bid === bid && e.day === day()).reduce((a, e) => a + e.n, 0);
  // black.js beforeSell 的掛點：回 'emit'＝不收；當天同店第二份起擲 0.25
  function before(it, B) {
    if (DK() && K.S.townTab === HEAL.at && HEAL.price[it.k] && !it.m) { K.log(tx(HEAL_NO, { name: npcName(B) }), 'bad'); return 'emit'; } // 九 17：店貨不進黑攤（也擋掉 black.js 的舊渠道）
    if (!DK() || B.black) return null;
    const bid = K.S.townTab, x = DK().X();
    if (isMed(it) && x.fakeBan && x.fakeBan[bid] >= day()) { K.log(tx(DL.S.ban, { name: npcName(B) }), 'bad'); return 'emit'; }
    if (!isFake(it) || !G.buysHere(it) || !soldToday(x, bid)) return null;
    if (K.wrnd('dark-fake-see:' + bid, day(), soldToday(x, bid)) >= DL.sameDay) return null;
    caught(bid, DL.S.seen); return 'commit';
  }
  // black.js afterSell 的掛點：記下賣出的份數（隔天擲）；同一筆賣好幾份的，第二份起照樣擲當場看穿（錢已經收了）
  function after(it, n, B) {
    if (!DK() || B.black || !isFake(it)) return;
    const bid = K.S.townTab, x = DK().X(true), d = day(), k0 = soldToday(x, bid);
    (x.fakeSold = x.fakeSold || []).push({ bid, day: d, n, what: it.m.name });
    x.flow.fake[B.place] = d + DL.townDays - 1;
    for (let j = 1; j < n; j++) if (K.wrnd('dark-fake-see:' + bid, d, k0 + j) < DL.sameDay) { caught(bid, DL.S.seen); break; }
  }
  // 隔天 00:00：每一份賣出的假藥擲 0.15，看那家店認不認得出來（一家店一次最多算一次）
  TM.on('time.newDay', (e) => {
    const s = K.S, x = s && s.dark; if (!x || !x.fakeSold || !x.fakeSold.length) return;
    const hit = {};
    x.fakeSold.filter((v) => v.day < e.day).forEach((v, j) => {
      for (let i = 0; i < v.n && !hit[v.bid]; i++) if (K.wrnd('dark-fake-next:' + v.bid, e.day, j * 10 + i) < DL.nextDay) hit[v.bid] = v.what;
    });
    x.fakeSold = x.fakeSold.filter((v) => v.day >= e.day);
    Object.keys(hit).forEach((bid) => caught(bid, DL.S.caught, hit[bid]));
  });
  // 流向 fake：賣過假藥的鎮 3 日內，行醫的病患對症也有 0.1 沒好
  function fakeHurt(p) { const x = K.S.dark, d = day(); return !!(x && x.flow.fake[RT.placeOf(p.entry)] >= d) && K.wrnd('dark-fake-cure:' + p.entry, d, p.i) < DL.notCured; }
  // 流向 gu：沼蠱 ≥ 4 件，渡陰關藥攤與傷兵帳的中毒症狀權重 ×1.5（7.2）
  TM.mod('heal.symptomW', (c) => (c.f === F && c.sym === 'poison' && (c.entry === 'dy_apoth' || c.entry === 'px_medic') && DK() && DK().n('gu') >= 4 ? 1.5 : 1));
  const fake = { dilute, canDilute, before, after, caught, isFake };

  RT.heal = { fake, signing, patients, count, stateOf, medOf, cures, outcome, feeOf, basePrice, give, teach, tideState, winter, surgeFor, addSurge, reserveOf, reserveCheck, creditBrew, X };
})();
