/* 《山海錄》DEV-GUIDE-b 開局與里程碑（規格 docs/specs/SPEC-GUIDE.md 3.5、3.6）
 * 1. 醒來面板：真的走過取名頁（G.confirmName）才出；用 ?origin= 跳過取名的開局（測試）沒有。中欄右半邊一塊，不蓋住街中央，
 *    換畫面（進建築、出鎮、跟路人說話、事件）就收起來；一輩子一次，第二輩子起縮成一行。
 * 2. 眼下：右欄委託第三格的位置一塊兩行，挑最要緊的兩件——三件事的提醒（紅字）＞委託可交＞四個小目標＞進行中的委託＞打算＞聽說過的門路（不含暗路）。
 *    每一行點下去：同一處就打開那棟，別處就設目的地並打開地圖；沒有地點的開門路頁。可以收起來。選單「安靜」「只留頁」時都不出。
 * 3. 里程碑：D.GUIDE.MILE，達成時記 S.guide.mile[id] = 日、日誌一行、SHL_FEEL.banner；墓誌銘多「一生走過的路」與墓前句（S.dead.guide）。
 * 存檔（加在 S.guide）：gd 小目標做到的日 {1..4}、ret 眼下退場、wk 醒來面板 1 待看 2 看過、plan 醒來時點的活法（WAKE.lives 的序號）、
 *   rm 提醒 {k: 日（正＝開著、負＝那天出過已解除）}、fold 收起、mile 里程碑 {id: 日}；退場後只留 ret 與 mile。
 *   缺欄位的舊存檔第一次用到時補（第 2 日以後的舊檔跳過小目標 1）。
 * 地名一律經 SHL_GUIDE.goText 產生（DEV-ART2-a 會讓它寫成「區・小地點」）。擲骰：無。
 */
'use strict';
window.SHL_GUIDE_NOW = (function () {
  const D = window.SHL_DATA, G = window.SHL, K = G._k, TM = G.Time, GD = window.SHL_GUIDE;
  const C = D.GUIDE, W = C.WAYS, ST = C.NOW_STR, WK = C.WAKE;
  const S = () => K.S;
  const day = () => K.dayOf(S().t);
  const hour = () => Math.floor(TM.minOfDay(S().t) / 60);
  const RT = () => window.SHL_ROUTE || null;
  const FEEL = () => window.SHL_FEEL || null;
  const tx = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => (o[k] === undefined ? m : o[k]));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const cut = (t, n) => (t.length > n ? t.slice(0, Math.max(1, n - 1)) + '…' : t);
  const full = () => GD.opt() === 0; // 3.7：醒來面板、眼下、提醒只在「全開」

  function X() {
    const s = S(), g = GD.X();
    if (g.gd === undefined && !g.ret) {
      const fresh = day() === 1 && !s.stats.hours;
      Object.assign(g, { gd: fresh ? {} : { 1: 0 }, ret: day() >= 121 ? 1 : 0, rm: {} });
      if (!g.mile) g.mile = {};
    }
    return g;
  }

  // ================= 指向：哪一棟、最近的 =================
  const bldOf = (n, type) => Object.keys(D.BUILDINGS).find((b) => D.BUILDINGS[b].place === n && D.BUILDINGS[b].type === type) || null;
  let nearMemo = {};
  function nearest(type) {
    const s = S(), key = s.loc + ':' + type;
    if (nearMemo[key] !== undefined) return nearMemo[key];
    let best = bldOf(s.loc, type) ? { node: s.loc, bld: bldOf(s.loc, type) } : null, bh = 1e9;
    if (!best) Object.keys(D.NODES).forEach((n) => {
      const b = bldOf(n, type); if (!b || !K.known(n)) return;
      const p = G.travelPreview(n); if (p && !p.blocked && p.hours < bh) { bh = p.hours; best = { node: n, bld: b }; }
    });
    return (nearMemo[key] = best);
  }
  // 委託：去哪做、回哪交
  function questGo(q) {
    if (q.kind === 'kill') {
      let best = null, bn = 0;
      Object.keys(D.WILDS).forEach((n) => { const c = (D.WILDS[n].points || []).filter((p) => p.enemy === q.enemy).length; if (c > bn && K.known(n)) { bn = c; best = n; } });
      return best ? { node: best } : null;
    }
    if (q.kind === 'clear' && K.known(q.dungeon)) return { node: q.dungeon };
    if (q.kind === 'deliver' && K.known(q.to)) return { node: q.to };
    return null;
  }
  function handGo(q) {
    const b = q.giver ? Object.keys(D.BUILDINGS).find((x) => D.BUILDINGS[x].npc === q.giver) : bldOf(q.town, 'board');
    return { node: q.town, bld: b && D.BUILDINGS[b].place === q.town ? b : undefined };
  }
  const qTitle = (q) => q.title.replace(/ ×\d+/, '');
  const ready = (q) => !!(FEEL() && FEEL().ready(q)) && q.status !== 'claimed';

  // ================= 小目標（3.5.3） =================
  // 出現的條件：1 開局；2 在 1 之後；3 第 31 日或 2 做到後滿 10 日；4 第 86 日
  function goalsOpen() {
    const g = X(), d = day(), gd = g.gd, out = [];
    if (g.ret) return out;
    if (gd[1] === undefined) out.push(1);
    else if (gd[2] === undefined) out.push(2);
    if (gd[3] === undefined && (d >= 31 || (gd[2] !== undefined && d >= gd[2] + 10))) out.push(3);
    if (gd[4] === undefined && d >= 86) out.push(4);
    return out;
  }
  function goalDone(i) {
    const g = X(); if (g.ret || g.gd[i] !== undefined) return; // 提早做到也記上（例：還沒睡就先交了委託），輪到時就跳過
    g.gd[i] = day();
    if (full()) K.log(C.GOALS[i - 1].done, 'good');
  }
  const foodN = () => S().pack.reduce((a, it) => a + (it && it.k !== 'eq' && D.ITEMS[it.k].use && D.ITEMS[it.k].use.food ? it.n : 0), 0);
  const warmN = () => S().pack.concat(Object.values(S().equip).filter((e) => e && typeof e === 'object').map((eq) => ({ k: 'eq', eq }))).filter((it) => it && it.k === 'eq' && (G.eqBase(it.eq).warm || 0) > 0).length;
  const milMain = () => { const s = S(); return !!(s.ident && s.ident.main && RT() && D.ROUTES[s.ident.main] && D.ROUTES[s.ident.main].mil); };

  // ================= 提醒（3.5.4）：條件成立時換成紅字，每種每日最多一次 =================
  const WARN_K = ['food', 'cold', 'bed', 'money'];
  function warnCond(k) {
    const s = S(), F = FEEL();
    if (k === 'food') return !!F && F.level(s, 'food') >= 1 && !foodN();
    if (k === 'cold') return !!F && F.level(s, 'cold') >= 1;
    if (k === 'bed') return hour() >= 17 && s.silver < G.innCost().rest && K.countItem('wood') < 2;
    return day() >= 3 && s.silver < 15 && !(s.ident && s.ident.main) && !G.activeQuests().length;
  }
  function warnTick() {
    const g = X(), d = day();
    WARN_K.forEach((k) => {
      const r = g.rm[k] || 0, c = warnCond(k); // 正數＝那天出了、還開著；負數＝那天出過、已解除
      if (c && r <= 0 && -r !== d) g.rm[k] = d;
      else if (!c && r > 0) g.rm[k] = -r;
    });
  }

  // ================= 眼下：挑兩件 =================
  function list() {
    const s = S(); if (!s || !s.name || s.dead || !s.guide || !full()) return []; // 畫面只讀：S.guide 由結算建立
    const g = X(); if (g.ret) return [];
    const out = [];
    const wk = WARN_K.find((k) => g.rm[k] > 0);
    if (wk) out.push({ text: C.WARN[wk].text, go: nearest(C.WARN[wk].near), warn: 1 });
    const rq = s.quests.find(ready);
    if (rq) out.push({ text: tx(ST.hand, { t: qTitle(rq) }), go: handGo(rq) });
    goalsOpen().forEach((i) => { const L = C.GOALS[i - 1]; out.push({ text: L.text, tip: L.tip, go: L.near ? nearest(L.near) : null, goal: i }); });
    const aq = G.activeQuests().find((q) => !ready(q) && questGo(q));
    if (aq) out.push({ text: tx(ST.quest, { t: qTitle(aq) + (aq.kind === 'kill' ? ' ' + aq.prog + '/' + aq.need : '') }), go: questGo(aq) });
    if (g.plan !== undefined && g.gd[2] === undefined && WK.lives[g.plan]) out.push({ text: tx(ST.plan, { p: WK.lives[g.plan].plan }), open: 1 });
    // 聽說過、還沒做的門路；不拿暗路當建議（硬性規定）
    const wid = Object.keys(g.h).filter((i) => W[i] && !g.d[i] && !W[i].dark && W[i].go && K.known(W[i].go.node) && GD.ok(W[i].need)).sort((a, b) => g.h[b][0] - g.h[a][0])[0];
    if (wid) { const go = W[wid].go; out.push({ text: W[wid].text, go: go.bld && D.BUILDINGS[go.bld] && D.BUILDINGS[go.bld].place !== go.node ? { node: go.node } : go }); } // 建築不在那個地點的（例：採藥→藥林・藥鋪）只設地點
    return out.slice(0, 2);
  }
  // 畫面上的地名：同一處只寫那棟（仍經 goText）
  const place = (go) => (go ? GD.goText(go.node === S().loc ? (go.bld ? { bld: go.bld } : null) : go) : '');
  function lineText(x, n) {
    const p = place(x.go), room = n - (p ? Math.min(p.length, 8) + 1 : 0);
    return { short: cut(x.text.replace(/。$/, ''), Math.max(5, room)) + (p ? '→' + cut(p, 8) : ''), long: x.text + (x.tip ? '（' + x.tip + '）' : '') + (p ? ' → ' + p : '') };
  }
  function boxHtml(top) {
    const L = list(); if (!L.length || X().fold) return '';
    return '<div class="gd-now" style="top:' + top + 'px" data-testid="gd-now"><b class="gd-lab">' + ST.now.split('').join('<br>') + '</b><div class="gd-lns">'
      + L.map((x, i) => { const t = lineText(x, 14); return '<a class="gd-ln' + (x.warn ? ' warn' : '') + '" data-a="gnow" data-v="now:' + i + '" data-testid="gd-now-' + i + '" title="' + esc(t.long) + '">' + esc(t.short) + '</a>'; }).join('')
      + '</div><button class="gd-fold" data-a="gnow" data-v="fold" data-testid="gd-fold" title="收起眼下">' + ST.fold + '</button></div>';
  }
  // 收起時：委託標題列右邊一顆「眼下 ▸」
  function foldTag() { return list().length && X().fold ? '<span class="sub gd-unfold" data-a="gnow" data-v="fold" data-testid="gd-unfold">' + ST.open + '</span>' : ''; }
  const shown = () => list().length > 0 && !X().fold;

  // 點下去：同一處開那棟；別處設目的地、打開地圖（不自動走）
  function goTo(go) {
    const s = S(); if (!go || s.dead || s.combat) return K.emit();
    s.overlay = null;
    if (go.node === s.loc) {
      if (s.scene === 'map') G.enterHere();
      if (go.bld && S().scene === 'town' && S().townTab !== go.bld) return G.setTab(go.bld);
      return K.emit();
    }
    if (!K.known(go.node)) return K.emit();
    G.selectDest(go.node); s.destBld = go.bld || null;
    if (s.scene === 'town' || s.scene === 'wild') G.toMap();
  }
  function openWays() { const s = S(); s.journalTab = 'way'; s.overlay = 'journal'; K.emit(); }

  // ================= 醒來面板（3.5.2） =================
  function wakeStart() {
    const g = X();
    g.wk = 1;
    if (GD.key().lives >= 2) g.gd[1] = 0; // 3.7：第二輩子起小目標 1 直接跳過
    WK.lives.forEach((x) => GD.hear(x.way, 'wake')); // 不點也記成聽說（還沒登記的條目 hear 會略過）
    K.commit();
  }
  const _confirm = G.confirmName; // 只有真的走過取名頁才出醒來面板；?origin= 的開局不出（既有測試的開場不受影響）
  G.confirmName = function (sur, given) { const ok = _confirm(sur, given); if (ok) wakeStart(); return ok; };
  const wakeOn = (s) => !!(s && s.guide && s.guide.wk === 1 && full());
  // 換畫面就收起（不擋路）：進建築、出鎮、跟路人說話、事件
  G.on((s) => { if (wakeOn(s) && (s.scene !== 'town' || s.townTab || s.street || s.event)) s.guide.wk = 2; });
  function wakeHtml(s) {
    if (!wakeOn(s) || s.overlay) return '';
    let h = '<div class="overlay gd-wake" data-testid="gd-wake">';
    if (GD.key().lives >= 2) return h + '<p data-testid="gd-wake-again">' + ST.again + '</p><button class="btn gold" data-a="gnow" data-v="out" data-testid="gd-wake-out">' + ST.outShort + '</button></div>';
    const items = s.pack.filter((it) => it && it.k !== 'eq').map((it) => D.ITEMS[it.k].name + ' ×' + it.n).join('、');
    const gear = ['main', 'chest'].map((k) => s.equip[k]).filter(Boolean).map((eq) => G.itemName({ k: 'eq', eq })).join('、');
    h += '<h2>' + tx(ST.wakeHead, { date: G.fmtDate(s.t), d: day() }) + '</h2>';
    h += '<p data-testid="gd-wake-who">' + esc(tx(ST.wakeWho, { name: G.fullName(), ident: G.identity(), where: GD.goText({ node: s.loc }), silver: s.silver, items: items || '兩手空空', gear: gear || '沒帶兵器' })) + '</p>';
    h += '<p class="gd-wh">' + ST.worry + '</p>' + WK.worry.map((x, i) => '<a class="gd-wi" data-a="gnow" data-v="worry:' + i + '" data-testid="gd-worry-' + i + '"><b>' + x.k + '</b>' + esc(x.text) + '<i>→ ' + esc(place(x.go) || GD.goText(x.go)) + '</i></a>').join('');
    h += '<p class="gd-wh">' + ST.lives + '</p>' + WK.lives.map((x, i) => '<a class="gd-wi" data-a="gnow" data-v="life:' + i + '" data-testid="gd-life-' + i + '">' + esc(x.text) + '<i>→ ' + esc(place(x.go) || GD.goText(x.go)) + '</i></a>').join('');
    h += '<p class="sub">' + ST.free + '</p><button class="btn gold" data-a="gnow" data-v="out" data-testid="gd-wake-out">' + ST.out + '</button></div>';
    return h;
  }

  // ================= 里程碑（3.6） =================
  const MF = {
    campRest: (e) => !!e && (e.rest === 'camp' || e.rest === 'cold'),
    dunClear: () => Object.values(S().dun || {}).some((x) => x && x.cleared),
    yaoMade: () => { try { return Object.keys(G.Craft.rec('yao').made || {}).length > 0; } catch (err) { return false; } },
    gotHide: (e) => !!e && (e.gains || []).some((x) => x && /hide/.test(x.k)),
    rareKill: (e) => !!e && (e.enemies || []).some((x) => x && D.ENEMIES[x.id] && D.ENEMIES[x.id].rare),
    milJob: (e) => !!e && ['dawn', 'warlord'].includes(e.f),
    guishi: () => !!(S().black && S().black.known && S().black.known.guishi),
    blackRep: () => !!(S().black && S().black.rep >= 10),
  };
  const fnOf = (n) => MF[n] || GD.FN[n];
  function mileOk(o, e) {
    const s = S(), R = RT();
    if (o.day && day() < o.day) return false;
    if (o.rank && !(R && o.rank[0].some((f) => R.rankOf(f) >= o.rank[1]))) return false;
    if (o.rep && K.repOf(o.rep[0]) < o.rep[1]) return false;
    if (o.stat && (s.stats[o.stat[0]] || 0) < o.stat[1]) return false;
    if (o.where && !GD.matchWhere(o.where, e)) return false;
    if (o.fn && !(fnOf(o.fn) && fnOf(o.fn)(e))) return false;
    return true;
  }
  function mileName(id) {
    const m = C.MILE[id], R = RT(), o = m.on;
    const f = o.rank && R && o.rank[0].find((x) => R.rankOf(x) >= o.rank[1]);
    return f && R.rankName ? R.rankName(f, o.rank[1]) : m.name;
  }
  function hit(id) {
    const g = X(); if (g.mile[id]) return;
    g.mile[id] = day();
    const t = tx(ST.mile, { name: mileName(id) });
    K.log(t, 'good');
    if (FEEL()) FEEL().banner(t, 'mile');
  }
  const live = () => { const s = S(); return !!(s && s.name && !s.dead && s.guide); };
  function mileEv(ev, e) { if (!live()) return; Object.keys(C.MILE).forEach((id) => { const o = C.MILE[id].on; if (o.ev === ev && !X().mile[id] && mileOk(o, e)) hit(id); }); }
  const evs = {}; Object.keys(C.MILE).forEach((id) => { const ev = C.MILE[id].on.ev; if (ev && !evs[ev]) { evs[ev] = 1; TM.on(ev, (e) => mileEv(ev, e)); } });
  TM.on('law.deed', (e) => { if (!live() || !e) return; Object.keys(C.MILE).forEach((id) => { if (C.MILE[id].on.deed === e.id) hit(id); }); });
  // 階級類只在入會、升階的那一刻判（直接改存檔的階不算，也不會在別的行動之後才冒出來）；其餘沒有事件的每次結算判
  function milePoll(rank) { Object.keys(C.MILE).forEach((id) => { const o = C.MILE[id].on; if (!o.ev && !o.deed && !!o.rank === !!rank && !X().mile[id] && mileOk(o)) hit(id); }); }
  ['route.join', 'route.rank'].forEach((ev) => TM.on(ev, () => { if (live()) milePoll(true); }));
  // 每條活法目前走到哪：{ life: [階, id] }
  function tops() {
    const g = X(), t = {};
    Object.keys(g.mile || {}).forEach((id) => { const m = C.MILE[id]; if (!m) return; const life = id.split('_')[0], n = +id.split('_')[1]; if (!t[life] || n > t[life][0]) t[life] = [n, id]; });
    return t;
  }
  function epitaph() {
    const t = tops(), L = Object.keys(t).sort((a, b) => t[b][0] - t[a][0] || Object.keys(C.LIFE).indexOf(a) - Object.keys(C.LIFE).indexOf(b));
    if (!L.length) return null;
    return { lines: L.slice(0, 4).map((k) => mileName(t[k][1])).join('・'), quote: C.QUOTE[L[0]] };
  }

  // ================= 小目標、提醒、里程碑：每次結算 =================
  let lastSilver = null;
  TM.on('time.slice', (e) => { if (live() && e && (e.rest === 'bed' || e.rest === 'camp')) goalDone(1); });
  ['quest.claimed', 'route.join'].forEach((ev) => TM.on(ev, () => { if (live()) goalDone(2); }));
  // 賣出自己採、挖、獵、做的東西：交易後銀兩變多，而且這輩子採集、製作或打倒過東西
  TM.on('shop.trade', () => { const s = S(); if (live() && lastSilver !== null && s.silver > lastSilver && (s.stats.gathers || s.stats.crafts || s.stats.kills)) goalDone(2); });
  // 退場：眼下與提醒不再出，只留 ret（存檔省下這幾欄，待驗算 7）
  function retire(g) { g.ret = 1; ['gd', 'rm', 'plan', 'fold', 'wk'].forEach((k) => delete g[k]); }
  function after() {
    const s = S(); if (!s || !s.name || s.dead) return;
    const g = X(), d = day(), R = RT();
    nearMemo = {}; lastSilver = s.silver;
    milePoll();
    if (g.ret) return;
    if ((foodN() >= 10 && K.countItem('wood') >= 5 && warmN() > 0) || milMain()) goalDone(3);
    if (d >= 121) { goalDone(4); return retire(g); }
    // 3.5.6：任一活法到正式以上，而且做過 6 條、跨 3 個活法的門路
    const did = Object.keys(g.d).filter((i) => W[i]);
    if (R && Object.keys(D.ROUTES || {}).some((f) => R.rankOf(f) >= 1) && did.length >= 6 && new Set(did.map((i) => W[i].life)).size >= 3) return retire(g);
    warnTick();
  }
  K.ext('guide_now', { after });

  // ================= 門路頁頂：眼下、走過的路、起手 =================
  function topHtml() {
    const s = S(), g = X(); let h = '';
    const L = list();
    if (L.length) h += '<div class="gd-top" data-testid="gd-top-now"><h3>' + ST.now + '</h3>' + L.map((x, i) => { const t = lineText(x, 60); return '<div class="gd-way"><b>' + (x.warn ? '!' : '・') + '</b><span class="gd-t">' + esc(x.text) + (x.tip ? '（' + esc(x.tip) + '）' : '') + '</span>' + (x.go ? '<a class="gd-go" data-a="gnow" data-v="now:' + i + '">→ ' + esc(place(x.go) || GD.goText(x.go)) + '</a>' : '') + '</div>'; }).join('') + '</div>';
    const ms = Object.keys(g.mile || {}).filter((id) => C.MILE[id]).sort((a, b) => g.mile[a] - g.mile[b]);
    if (ms.length) h += '<div class="gd-top" data-testid="gd-top-mile"><h3>' + ST.path + '</h3><p class="sub">' + ms.map((id) => esc(mileName(id)) + '（' + tx(C.STR.day, { d: g.mile[id] }) + '）').join('・') + '</p></div>';
    if (g.wk) h += '<div class="gd-top" data-testid="gd-top-start"><h3>' + ST.start + '</h3>' + WK.worry.concat(WK.lives).map((x) => '<div class="gd-way"><b>・</b><span class="gd-t">' + (x.k ? x.k + '：' : '') + esc(x.text) + '</span>' + (K.known(x.go.node) ? '<a class="gd-go" data-a="gnow" data-v="go:' + x.go.node + ':' + (x.go.bld || '') + '">→ ' + esc(place(x.go) || GD.goText(x.go)) + '</a>' : '') + '</div>').join('') + '</div>';
    return h;
  }
  function groupTag(life) {
    const t = tops()[life]; if (!t) return '';
    const nx = Object.keys(C.MILE).filter((id) => id.split('_')[0] === life && +id.split('_')[1] > t[0]).sort((a, b) => +a.split('_')[1] - +b.split('_')[1])[0];
    return '<p class="sub gd-mtag" data-testid="gd-mtag-' + life + '">' + esc(mileName(t[1])) + (nx ? '　→ 下一步：' + esc(C.MILE[nx].name) : '') + '</p>';
  }

  function uiAct(v) {
    const s = S(), g = X(), [a, b, c] = String(v).split(':');
    if (a === 'fold') { g.fold = g.fold ? 0 : 1; return K.commit(); }
    if (a === 'now') { const x = list()[+b]; if (!x) return K.emit(); return x.open || !x.go ? openWays() : goTo(x.go); }
    if (a === 'go') return goTo({ node: b, bld: c || undefined });
    if (a === 'out') { g.wk = 2; return K.commit(); }
    if (a === 'worry' || a === 'life') {
      const x = (a === 'worry' ? WK.worry : WK.lives)[+b]; if (!x) return;
      g.wk = 2;
      if (a === 'life') { g.plan = +b; GD.hear(x.way, 'wake'); }
      K.commit();
      return goTo(x.go);
    }
  }

  return { list, boxHtml, foldTag, shown, wakeHtml, topHtml, groupTag, epitaph, uiAct, goalsOpen, X, _t: { after, nearest, questGo, hit } };
})();
