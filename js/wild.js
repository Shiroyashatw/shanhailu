/* 《山海錄》野外地點的規則（DEV-WILD-a；依據 docs/specs/SPEC-WILD.md v0.1 a 期、docs/specs/handoff/DEV-WILD-a.md）
 * 表在 js/wild_data.js（D.WILD）。game.js 只留掛點（WILD().xxx），規則都在這裡：
 *   extraPoints  本事才看得到的點、常駐的額外點（game.js extraPoints 接上；不進 D.WILDS[地點].points）
 *   pick         路邊、暗記：撿到無主包袱；open 打開包袱（世界擲骰，不吃 S.rng）
 *   big          追到「大的」（世界擲骰）；combat.start 改名、combat.win 皮肉往上一級
 *   buyMult／isLocal／capQty／full／afterSell  分店的本地貨收價與每日收購上限
 *   entered／記錄  去過、發現過（S.wild）；mapMarks 世界地圖的「當季」；journalHtml 記事的「風物」頁；shopNote／lockHtml 店裡那一行
 * 存檔：S.wild ＝ { seen: {地點: 日}, found: {地點: {採集點 id: 1}}, cap: {建築: {d, n}}, opened }；舊存檔沒有這個欄位，用到時才補。
 * 引薦：S.known.xunshou／gucao／duanluwo 的意思改成「被引薦過」（地點本身不再隱藏，js/dark_data.js、js/evil_qq_data.js）。
 * 主打（DEV-WILD-b）：S.wild.flag[地點] ＝ { st: cool／omen／on, next: 下一次換狀態的那一天, tier, knew: 這一輪玩家知道時的狀態, heard: 聽過或看過, saw: 看過幾次, sawNow, esc: 護送過, got, sold }。
 *   換日（time.newDay）推進；沒有這一塊的（新局、舊存檔）在第一次換日時照「前一天＝起算日」排出第一輪。天數、順序、商隊的收購單都用世界擲骰，不吃 S.rng；
 *   玩家自己的檢定、戰鬥照慣例用 S.rng。事件視窗走 S.event（ext 'wild'）；game.js 只在查探傳聞（investigate）加一個掛點。
 * 本地委託、本地事件、分店好感（DEV-WILD-c）在 js/wild_shop.js：掛在這裡回傳的物件上（localM、shopJournal 由這裡的 buyMult／shopNote／journalHtml 讀，沒有就照 ×1.3）。
 */
'use strict';

window.SHL_WILD = (function () {
  const D = window.SHL_DATA, G = window.SHL, CD = window.SHL_CRAFT_DATA, TM = window.SHL_TIME;
  if (!D || !D.WILD || !G || !G._k) return null;
  const W = D.WILD, N = W.N, STR = W.STR, K = G._k;
  const S = () => K.S;
  const tx = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => (o[k] === undefined ? m : o[k]));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const day = () => K.dayOf(S().t);
  const iname = (k) => (D.ITEMS[k] ? D.ITEMS[k].name : k);
  const FS = STR.flag, FN = N.flag;
  // make＝要寫的時候才補欄位（只讀的地方不寫，不改到舊存檔的狀態）
  function X(make) {
    const s = S(); if (!s) return null;
    if (!s.wild || typeof s.wild !== 'object') { if (!make) return null; s.wild = { seen: {}, found: {}, cap: {}, opened: 0 }; }
    return s.wild;
  }

  // ================= 本事才看得到的點、常駐的額外點（2.4、2.5） =================
  const skillOn = (L) => !!(L.skill && K.profLv(L.skill.prof) >= N.skillLv);
  // s 全 0：不吃季節增減；wx：不吃雨後、熱旱的藥草增減（每日的數照表）
  const fix = (p) => Object.assign({ s: [0, 0, 0, 0], wx: true }, p, p.pick ? { item: 'road_pack' } : {});
  function extraPoints(id) {
    const L = W.LOCS[id], s = S(); if (!L || !s) return [];
    const out = (L.points || []).concat(skillOn(L) ? [L.skill.point] : []).map(fix);
    const ns = s.nodes && s.nodes[id]; // 當天才到 50 的：補進今天的狀態（不在這裡呼叫 nodeState，免得繞回來）
    if (ns) out.forEach((p) => { if (ns.pts[p.id] === undefined) ns.pts[p.id] = p.max; });
    return out;
  }
  // 路邊、暗記（gather 的掛點）
  function pick(p) {
    const s = S(), ns = K.nodeState(s.loc);
    K.passTime(N.pick.hours, { fat: N.pick.fat }); if (s.dead) return K.commit();
    ns.pts[p.id] -= 1;
    const it = { k: 'road_pack', n: 1 }; if (p.pick !== 'white') it.q = p.pick;
    const lost = K.addItem(it);
    K.log(STR[p.pick === 'white' ? 'pickWhite' : 'pickBlue'] + (lost ? '行囊滿了，掉在地上。' : ''), 'good');
    record(s.loc);
    K.commit();
  }
  // 打開無主包袱（useItem 的掛點）。內容照打開那天＋第幾個打開的（世界擲骰）
  function open(i) {
    const s = S(), it = s.pack[i]; if (!it || it.k !== 'road_pack') return false;
    if (s.combat) return false;
    const T = W.PACK[it.q && it.q !== 'white' ? 'blue' : 'white'], x = X(true);
    const tot = T.reduce((a, r) => a + r[2], 0);
    let u = K.wrnd('wild:pack', day(), x.opened++) * tot, row = T[T.length - 1];
    for (const r of T) { u -= r[2]; if (u < 0) { row = r; break; } }
    const name = G.itemName(Object.assign({}, it, { n: 1 }));
    it.n -= 1; if (it.n <= 0) s.pack[i] = null;
    let got;
    if (row[0] === '$') { s.silver += row[1]; s.stats.maxSilver = Math.max(s.stats.maxSilver, s.silver); got = '銀兩 ' + row[1] + ' 兩'; }
    else { K.addItem({ k: row[0], n: row[1] }); got = iname(row[0]) + ' ×' + row[1]; }
    K.log(tx(STR.open, { name, got }), 'good');
    return true;
  }

  // ================= 追到「大的」（2.3） =================
  function bigP(lv) { let p = 0; N.bigLv.forEach((t, i) => { if (lv >= t) p = N.bigP[i]; }); return p; }
  function bigRoll(loc, pid, d, i, lv) { const p = bigP(lv); return p > 0 && K.wrnd('wild:big:' + loc + ':' + pid, d, i) < p; }
  function big(p) {
    const E = D.ENEMIES[p.enemy]; if (!E || !E.beast) return false;
    return !!p.big || bigRoll(S().loc, p.id, day(), S().stats.kills || 0, K.profLv('zong'));
  }
  const UP = { white: 'blue', blue: 'rare', rare: 'rare' }, BUMP = ['hide', 'hide_fine', 'meat', 'beast_meat'];
  TM.on('combat.start', (e) => { if (e.ctx && e.ctx.big) e.enemies.forEach((en) => { if (D.ENEMIES[en.id].beast && !en.big) { en.big = true; en.name = N.bigName + en.name; } }); });
  TM.on('combat.win', (e) => { if (e.ctx && e.ctx.big) e.gains.forEach((g) => { if (BUMP.includes(g.k) && !g.m) g.q = UP[g.q || 'white']; }); });

  // ================= 去過、發現過（5.1）；到了現場那一行（5.4） =================
  const spawnsOf = (loc) => Object.keys((W.LOCS[loc] || {}).spawns || {});
  function spOf(id, loc) { return CD.SPAWNS.find((x) => x.id === id && x.at.includes(loc)) || null; }
  function onNow(id, loc) { const sp = spOf(id, loc), pos = CD.SPAWN_POS[loc] || [], i = CD.SPAWNS.filter((x) => x.at.includes(loc)).indexOf(sp); return !!(sp && pos[i] && K.spawnOn(sp, loc)); }
  function record(loc) {
    const L = W.LOCS[loc]; if (!L) return;
    const x = X(true), f = x.found[loc] || (x.found[loc] = {});
    x.seen[loc] = day();
    spawnsOf(loc).forEach((id) => { if (onNow(id, loc)) f[id] = 1; });
    if (skillOn(L)) f[L.skill.point.id] = 1;
  }
  function entered(loc) {
    if (!W.LOCS[loc]) return;
    record(loc); see(loc);
    const now = spawnsOf(loc).filter((id) => onNow(id, loc)).map((id) => iname(spOf(id, loc).item));
    const f = F(loc); if (f && f.st !== 'cool') now.push(tx(FS.today, { name: W.LOCS[loc].flag.name, st: FS.st[f.st] })); // DEV-WILD-b：主打的狀態
    if (now.length) K.log(tx(STR.today, { list: now.join('、') }));
  }
  TM.on('time.hour', () => { const s = S(); if (s && s.scene === 'wild' && W.LOCS[s.loc] && X()) { record(s.loc); see(s.loc); } });

  // ================= 世界地圖的「當季」（5.2） =================
  function mapMarks() {
    const x = X(); if (!x) return [];
    return Object.keys(W.LOCS).filter((loc) => x.seen[loc] !== undefined && G.known(loc)).map((loc) => {
      const f = x.found[loc] || {}, names = spawnsOf(loc).filter((id) => f[id] && onNow(id, loc)).map((id) => iname(spOf(id, loc).item));
      return { id: loc, names, tip: tx(STR.season, { list: names.join('、') }), label: '當季', tid: 'wseason' };
    }).filter((q) => q.names.length).concat(Object.keys(W.LOCS).filter((loc) => known(loc) && G.known(loc)).map((loc) => ({ id: loc, label: FS.mark, tid: 'wmain', tip: tx(FS.tip, { name: W.LOCS[loc].flag.name, st: FS.st[F(loc).st] }) }))); // DEV-WILD-b：「主打」記號（這一輪聽過或看過）
  }

  // ================= 分店：本地貨收價與每日上限（4.2） =================
  function shopOf(bid) { for (const loc of Object.keys(W.LOCS)) { const sh = W.LOCS[loc].shops; if (sh && sh[bid]) return sh[bid]; } return null; }
  const bidNow = () => S().townTab;
  // 哪家店架上有賣的不算本地貨（止血草、蛭腺）：講價高的人在別處買來拿到分店賣會賺（tools/audit_econ.js「WILD-a 本地貨套利」）
  let SHELF = null;
  function shelf() {
    if (SHELF) return SHELF; SHELF = new Set();
    Object.keys(D.BUILDINGS).forEach((b) => { const B = D.BUILDINGS[b]; [].concat(B.stock || [], B.pool || [], B.fixed || [], (CD.SHOP && CD.SHOP[b]) || []).forEach((r) => SHELF.add(r[0])); });
    Object.keys(W.LOCS).forEach((l) => Object.values(W.LOCS[l].shops || {}).forEach((sh) => { if (sh.extra) SHELF.add(sh.extra[0]); })); // DEV-WILD-c：熟面多賣的那一樣
    return SHELF;
  }
  const localOf = (sh) => (sh ? sh.local.filter((k) => !shelf().has(k)) : []);
  function isLocal(it) { const sh = shopOf(bidNow()); return !!(sh && it && it.k !== 'eq' && !it.m && localOf(sh).includes(it.k) && !G.markOf(it)); }
  // DEV-WILD-c：本地貨的倍率跟著好感、本地事件（js/wild_shop.js 的 localM；沒載入時 ×1.3）
  const lm = (bid) => (API.localM ? API.localM(bid) : N.local);
  // game.js buysHere 的掛點：m＝既有規則算出的倍率。本地貨取既有與 ×1.3 高的那個；同類但不是本地貨 ×0.9（黑市與只收指定物品的店照舊）
  function buyMult(B, it, m) {
    const s = S(), sh = shopOf(bidNow()); if (!sh || !B || !B.buys || s.scene !== 'town' || !it) return m;
    if (isLocal(it)) return Math.max(m, lm(bidNow()));
    const c = it.k !== 'eq' && D.ITEM_CLASS[it.k];
    if (m > 0 && c && !B.black && !B.buyOnly && localOf(sh).some((k) => D.ITEM_CLASS[k] === c)) return N.other;
    return m;
  }
  function paid(bid) { const x = X(), c = x && x.cap[bid]; return c && c.d === day() ? c.n : 0; }
  function capLeft(bid) { const sh = shopOf(bid); return sh ? Math.max(0, sh.cap - paid(bid)) : Infinity; }
  // 只算本地貨（活獸、贓物、黑買主那幾條本來就有各自的收量）
  function capQty(it, n, p) { return isLocal(it) && p > 0 ? Math.min(n, Math.floor(capLeft(bidNow()) / p)) : n; }
  function full(it, p) {
    if (!isLocal(it) || capLeft(bidNow()) >= p) return false;
    const B = D.BUILDINGS[bidNow()]; K.log(tx(STR.capFull, { name: (D.NPCS[B.npc] || B).name }), 'bad'); return true;
  }
  function afterSell(it, n, got) {
    if (!isLocal(it)) return;
    const x = X(true), bid = bidNow(), c = x.cap[bid] && x.cap[bid].d === day() ? x.cap[bid] : (x.cap[bid] = { d: day(), n: 0 });
    c.n += got;
  }
  // 店裡的那一行（收購標題後面）：本地貨、今天還收多少
  function shopNote(bid) {
    const sh = shopOf(bid); if (!sh) return '';
    const left = capLeft(bid);
    const L = localOf(sh); if (!L.length) return '';
    return '・<span data-testid="wild-local" title="' + esc(tx(STR.localNote, { m: lm(bid), list: L.map(iname).join('、') })) + '" style="text-decoration:underline dotted">本地貨 ×' + lm(bid) + '</span>・<span data-testid="wild-cap">' + (left > 0 ? tx(STR.capLeft, { n: left }) : STR.capNone) + '</span>';
  }
  // 引薦才開的：鎖著時看得到、按不下去
  function lockHtml(bid) {
    const I = W.INTRO[bid]; if (!I || S().known[I.flag]) return '';
    return '<button class="btn dis" disabled data-testid="wild-lock" title="' + STR.needIntro + '" style="margin-left:8px;height:16px;line-height:14px;font-size:11px;padding:0 6px">' + I.what + '・' + STR.needIntro + '</button>';
  }
  // 黑買主的引薦（js/dark.js takes 讀 b.intro）：在登記表建好之前補到來源上
  Object.keys(D.ROUTES || {}).forEach((f) => { const bu = D.ROUTES[f].buyers || {}; Object.keys(bu).forEach((k) => (bu[k] || []).forEach((b) => { if (b && W.INTRO_BUYERS[b.id]) b.intro = W.INTRO_BUYERS[b.id]; })); });
  // 斷路幫窩：沒引薦不談入夥（窮奇寨的入門條件前面多一條；在別的入口照舊）
  const QG = D.ROUTES && D.ROUTES.qiongqi && D.ROUTES.qiongqi.gates && D.ROUTES.qiongqi.gates[0];
  if (QG) { const prev = QG.check; QG.check = (f, n) => (S() && S().townTab === 'duanluwo_0' && !S().known.duanluwo ? tx(STR.introCheck, { name: '幫主' }) + '（' + STR.needIntro + '）' : null) || (prev ? prev(f, n) : null); }

  // ================= 風物冊（5.3） =================
  function condText(sp) {
    const w = sp.when || {}, T = D.TIME_STR, out = [];
    if (w.season) out.push(w.season.map((i) => D.SEASONS[i]).join('、'));
    if (w.phase) out.push(w.phase.map((p) => T.phase[p]).join('、'));
    if (w.wx) out.push(w.wx.map((k) => T.weather[k]).join('、') + '天');
    if (w.rainYesterday) out.push(STR.when.rain);
    if (w.after) out.push(tx(STR.when.after, { k: (D.WX_STR.kinds || {})[w.after.kind] || w.after.kind, d: w.after.days }));
    return out.length ? out.join('・') : STR.when.always;
  }
  function skillText(L) {
    const p = L.skill.point, P = D.PROFS.find((x) => x.id === L.skill.prof);
    const what = p.pick ? G.itemName({ k: 'road_pack', n: 1, q: p.pick === 'white' ? undefined : p.pick }) : p.item ? G.itemName({ k: p.item, n: 1, q: D.ITEMS[p.item].grade }) : N.bigName + D.ENEMIES[p.enemy].name;
    return p.label + '：' + what + '（' + P.name + ' ' + N.skillLv + '）';
  }
  function journalHtml() {
    const x = X();
    let h = '<p class="sub">' + STR.head + '</p>';
    const locs = Object.keys(W.LOCS).filter((loc) => x && x.seen[loc] !== undefined);
    if (!locs.length) return h + '<p class="sub">還沒去過野外。</p>';
    locs.forEach((loc) => {
      const L = W.LOCS[loc], f = x.found[loc] || {};
      const sp = spawnsOf(loc).map((id) => (f[id] ? '<span data-testid="wild-got-' + id + '">' + esc(iname(spOf(id, loc).item)) + '（' + esc(condText(spOf(id, loc))) + '）</span>' : '<span class="sub" data-testid="wild-unk-' + id + '">' + STR.unknown + '　' + esc(L.spawns[id]) + '</span>'));
      const sk = L.skill ? (f[L.skill.point.id] ? '<span data-testid="wild-got-skill">' + esc(skillText(L)) + '</span>' : '<span class="sub" data-testid="wild-unk-skill">' + STR.unknown + '　' + esc(L.skill.hint) + '</span>') : '';
      const shops = Object.keys(L.shops || {}).filter((b) => D.BUILDINGS[b] && localOf(L.shops[b]).length).map((b) => esc(D.BUILDINGS[b].name) + '：' + localOf(L.shops[b]).map(iname).join('、'));
      const fl = L.flag, fg = F(loc) || {};
      const fh = fl ? '<p data-testid="wild-flag-' + loc + '">' + FS.head + '：' + (fg.heard ? esc(fl.name) : STR.unknown) + '（' + FS.st[known(loc) ? fg.st : 'cool'] + '）・' + tx(FS.seen, { n: fg.saw || 0 }) + '</p>' : ''; // DEV-WILD-b
      h += '<div class="jrow wildrow" data-testid="wild-' + loc + '"><div><b>' + esc(D.NODES[loc].name) + '</b>　<span class="sub">上次來：第 ' + x.seen[loc] + ' 日</span>'
        + '<p>' + STR.stay + '：' + L.stay.map(iname).join('、') + '</p>'
        + (sp.length ? '<p>' + STR.spawn + '：</p>' + sp.map((t) => '<p style="padding-left:1em">' + t + '</p>').join('') : '') // DEV-WILD-b：一樣一行；沒有時令特產的地點不寫這一行
        + fh
        + (sk ? '<p>' + STR.skill + '：' + sk + '</p>' : '')
        + (shops.length ? '<p>' + STR.shop + '（×' + N.local + '）：' + shops.join('；') + '</p>' : '') + (API.shopJournal ? API.shopJournal(loc) : '') + '</div></div>'; // DEV-WILD-c：每間分店的好感與新單
    });
    return h;
  }

  // ================= 主打（DEV-WILD-b） =================
  const CV = FN.caravan, PD = window.SHL_PEDDLER || null, IC = window.SHL_ICONS || { has: () => false };
  const ico = (id, g, size) => (id && IC.has(id) ? '<i class="px ic-' + id + '" style="width:' + size + 'px;height:' + size + 'px"></i>' : '<span class="gl">' + esc(g || '') + '</span>');
  const FLOCS = () => Object.keys(W.LOCS).filter((l) => W.LOCS[l].flag);
  const wr = (tag, d) => K.wrnd('wild:flag:' + tag, d, 0);
  const span = (r, tag, d) => r[0] + Math.floor(wr(tag, d) * (r[1] - r[0] + 1));
  function F(loc) { const x = X(); return (x && x.flag && x.flag[loc]) || null; }
  const known = (loc) => { const f = F(loc); return !!(f && f.st !== 'cool' && f.knew); };
  // 排第一輪：起算日 d0（新局＝第 1 天；舊存檔＝讀進來那天）；用世界擲骰排順序，第 k 個（0 起算）在 d0 + 2 + 4k + (0～2)
  function schedule(d0) {
    const x = X(true), L = FLOCS().map((loc) => [loc, wr('order:' + loc, d0)]).sort((a, b) => a[1] - b[1]);
    x.flag = {};
    L.forEach(([loc], k) => { x.flag[loc] = { st: 'cool', next: d0 + FN.first[0] - 1 + FN.first[1] * k + Math.floor(wr('first:' + loc, d0) * FN.first[2]), saw: 0 }; });
    return x.flag;
  }
  // 級別：技藝與遊戲過了幾天各算一級，取高的
  function tierOf(loc) {
    const lvOf = (v, th) => 1 + th.filter((x) => v >= x).length;
    return Math.max(lvOf(K.profLv(W.LOCS[loc].flag.prof), FN.tierSkill), lvOf(day() - 1, FN.tierDay));
  }
  function endRound(loc, d, expired) {
    const s = S(), f = F(loc), fl = W.LOCS[loc].flag;
    if (expired && f.knew) K.log(fl.gone);
    Object.assign(f, { st: 'cool', next: d + span(FN.cool, 'cool:' + loc, d), knew: null, sawNow: false, esc: false, tier: 0, got: null, sold: null, buys: null });
    if (fl.rumor && s.rumors.some((r) => r.kind === fl.rumor && r.node === loc)) { // 4：主打結束時，併進來的那則傳聞一起收掉
      s.rumors = s.rumors.filter((r) => !(r.kind === fl.rumor && r.node === loc)); K.log(tx(FS.rumorGone, { loc: D.NODES[loc].name }));
    }
  }
  // 換日：冷卻 → 前兆 → 出現 → 冷卻（期限到了沒人拿就自己消失）
  function tick(d) {
    if (!S()) return;
    const x = X(), fl = (x && x.flag) || schedule(d - 1);
    FLOCS().forEach((loc) => {
      const f = fl[loc] || (fl[loc] = { st: 'cool', next: d + span(FN.cool, 'cool:' + loc, d), saw: 0 });
      if (d < f.next) return;
      if (f.st === 'cool') Object.assign(f, { st: 'omen', next: d + span(FN.omen, 'omen:' + loc, d), since: d }); // since：這一輪從哪天起（DEV-WILD-c 主打的委託一輪一張）
      else if (f.st === 'omen') Object.assign(f, { st: 'on', next: d + span(FN.on, 'on:' + loc, d), tier: tierOf(loc), got: {}, sold: {}, buys: W.LOCS[loc].flag.caravan ? pickBuys(d) : null });
      else endRound(loc, d, true);
    });
  }
  TM.on('time.newDay', (e) => tick(e.day));
  // 人在那個地點看到前兆或主打（5 之 1）
  function see(loc) {
    const f = F(loc), fl = W.LOCS[loc] && W.LOCS[loc].flag; if (!f || !fl || f.st === 'cool') return;
    if (f.st === 'on' && !f.sawNow) { f.sawNow = true; f.saw = (f.saw || 0) + 1; }
    if (f.knew === f.st) return;
    f.knew = f.st; f.heard = true; K.log(fl[f.st]);
  }
  // 客棧、茶攤（每個地點）與那個地點的分店（5 之 2、3）：不佔傳聞的格子、不花錢
  TM.on('bld.enter', (e) => {
    const s = S(), B = e && D.BUILDINGS[e.bid]; if (!s || s.dead || !B || !X()) return;
    const inn = B.type === 'inn' || B.type === 'tea', own = FLOCS().find((l) => W.LOCS[l].shops && W.LOCS[l].shops[e.bid]);
    (inn ? FLOCS() : own ? [own] : []).forEach((loc) => {
      const f = F(loc); if (!f || f.st === 'cool' || f.knew === f.st) return;
      f.knew = f.st; f.heard = true;
      K.log(tx(inn ? FS.inn : FS.shop, { npc: (D.NPCS[B.npc] || B).name, what: W.LOCS[loc].flag.hear[f.st === 'omen' ? 0 : 1] }), 'good');
    });
  });

  const item = (k, n) => Object.assign({ k, n }, D.ITEMS[k].grade ? { q: D.ITEMS[k].grade } : {});
  function grant(list) { return list.map(([k, n]) => { K.addItem(item(k, n)); return iname(k) + ' ×' + n; }).join('、'); }
  const take = (loc) => endRound(loc, day(), false);
  // 事件視窗（照傳聞查探：S.event、選項交給 choose）
  function openEv(loc, rid) {
    const s = S(), f = F(loc), fl = W.LOCS[loc] && W.LOCS[loc].flag; if (!fl || !f || f.st !== 'on' || s.combat || s.dead) return false;
    see(loc);
    const T = f.tier, foes = fl.foes[T - 1][0].map((id) => D.ENEMIES[id].name).join('、'), opts = [];
    if (fl.caravan) opts.push({ k: 'w_trade', label: FS.trade, note: FS.tradeNote }, { k: 'w_fight', label: FS.escort, note: f.esc ? FS.escortDone : tx(FS.escortNote, { h: CV.escortH, foes, s: CV.escortSilver[T - 1] }), off: !!f.esc });
    else opts.push({ k: 'w_fight', label: FS.fight, note: tx(FS.fightNote, { foes }) }, { k: 'w_soft', label: fl.soft.label, note: fl.soft.note });
    opts.push({ k: 'w_leave', label: FS.leave, note: FS.leaveNote });
    s.event = { id: 'wildflag', ext: 'wild', loc, rid: rid || null, dest: loc, result: null, dyn: { title: tx(FS.title, { name: fl.name }), text: fl.on + '（' + tx(FS.tier, { n: '一二三'[T - 1] }) + '）', opts } };
    s.scene = 'event';
    return true;
  }
  function choose(k, ev) {
    const s = S(), loc = ev.loc, f = F(loc), fl = W.LOCS[loc].flag;
    const res = (t, cls) => { ev.result = t; ev.dyn.opts = []; K.log(t, cls); };
    if (!f || f.st !== 'on') return res(FS.gone);
    const T = f.tier, foes = fl.foes[T - 1], ctx = { type: 'wild', node: loc, wflag: loc, tier: T };
    const fight = (extra) => { s.event = null; K.startCombat(foes[0].slice(), Object.assign(ctx, extra), foes[1] !== 1 ? { hpMult: foes[1] } : {}); if (foes[1] > 1) s.combat.enemies.forEach((e) => (e.max = e.hp)); }; // 加血的：血條上限跟著加
    if (k === 'w_leave') return res(FS.left);
    if (k === 'w_trade' && fl.caravan) { s.event = null; s.scene = 'wild'; s.overlay = 'caravan'; return; }
    if (k === 'w_fight' && fl.caravan) { // 護送一程：一輪一次（接了就算），商隊照樣待到期限
      if (f.esc) return; f.esc = true;
      K.passTime(CV.escortH, { exposure: 'outdoor' }); if (s.dead) return;
      K.log(FS.escortGo); return fight({ bonusSilver: CV.escortSilver[T - 1] });
    }
    if (k === 'w_fight') return fight();
    if (k === 'w_soft' && fl.soft) {
      const so = fl.soft; K.passTime(FN.softH, { fat: FN.softFat }); if (s.dead) return;
      if (so.chk) { // 檢定照傳聞的寫法：clamp(底 + 技藝 × 係數, 下限, 上限)；玩家自己的檢定用 S.rng
        const [pr, b, c, lo, hi] = so.chk, p = K.clamp(b + K.profLv(pr) * c, lo, hi);
        K.gainProf(pr, 6, 30);
        if (!(K.rnd() < p)) { K.log(so.fail, 'bad'); return fight(); }
      }
      const got = grant(so.got.map(([it, n]) => [it, n * T]));
      take(loc);
      return res(so.ok + got, 'good');
    }
  }
  // 動手贏了：量 × 級別、【新】固定 1 份、二級多一件藍、三級多一件紫（5% 傳奇，照傳聞秘寶強敵鎮守）；護送的報酬是銀兩（ctx.bonusSilver）加級別的裝備
  TM.on('combat.win', (e) => {
    const c = e.ctx; if (!c || !c.wflag || !W.LOCS[c.wflag]) return;
    const fl = W.LOCS[c.wflag].flag, T = c.tier || 1;
    if (!fl.caravan) { fl.win.forEach(([k, n]) => e.gains.push(item(k, n * T))); (fl.fixed || []).forEach(([k, n]) => e.gains.push(item(k, n))); }
    if (T === 2) e.gains.push(K.lootEq('blue'));
    if (T === 3) e.gains.push(K.lootEq(K.pickW({ rare: 95, legend: 5 })));
    const f = F(c.wflag); if (!fl.caravan && f && f.st === 'on') take(c.wflag);
  });
  // 4：查探指到這個地點的「異獸」傳聞，主打在出現中 → 直接開主打的事件視窗（game.js investigate 的掛點）
  function rumor(r) {
    const fl = W.LOCS[r.node] && W.LOCS[r.node].flag, f = F(r.node);
    return !!(fl && fl.rumor === r.kind && f && f.st === 'on') && openEv(r.node, r.id);
  }
  K.ext('wild', { choose, done: (ev) => K.enterNode(ev.dest) });

  // ---- 岔口的大商隊（照 js/peddler.js 的買賣畫面） ----
  const cvLoc = () => FLOCS().find((l) => W.LOCS[l].flag.caravan);
  function cvHere() { const s = S(), loc = cvLoc(), f = loc && F(loc); return !!(s && s.scene === 'wild' && s.loc === loc && f && f.st === 'on'); }
  const cvPrice = (k) => Math.max(1, Math.round((PD ? PD.shopPrice(k) : D.PRICES.huiyao[k] * 1.8) * CV.mark)); // 不吃議價
  function cvRows() { const f = F(cvLoc()); return CV.goods.map(([k, ns]) => ({ k, n: ns[f.tier - 1] - (f.got[k] || 0), price: cvPrice(k) })).filter((r) => r.n > 0 && D.ITEMS[r.k]); }
  // 收購單的候選：四個地點的特產，扣掉任何店架上有賣的、流浪商人和商隊自己賣的（免得買來轉賣；tools/audit_econ.js「WILD-b 商隊收購單」）
  function buyPool() {
    const P = window.SHL_SICK_DATA && window.SHL_SICK_DATA.PEDDLER, ped = new Set(P ? [].concat(P.fixed.map((r) => r[0]), P.often.rows.map((r) => r[0]), ...P.rare.rows.map((r) => r.pool)) : []);
    const all = []; Object.keys(W.LOCS).forEach((loc) => W.LOCS[loc].stay.concat(spawnsOf(loc).map((id) => spOf(id, loc).item)).forEach((k) => { if (!all.includes(k)) all.push(k); }));
    return all.filter((k) => D.PRICES.huiyao[k] && D.PRICES.duyin[k] && !shelf().has(k) && !ped.has(k) && !CV.goods.some((g) => g[0] === k));
  }
  function pickBuys(d) { return buyPool().map((k) => [k, wr('buy:' + k, d)]).sort((a, b) => a[1] - b[1]).slice(0, CV.buyN).map((x) => x[0]); }
  function cvBuyPrice(it) {
    const f = F(cvLoc()); if (!it || !f || !f.buys || it.k === 'eq' || it.m || !f.buys.includes(it.k)) return 0;
    return Math.floor(Math.min(D.PRICES.huiyao[it.k], D.PRICES.duyin[it.k]) * (it.q ? D.RARITY[it.q].mult : 1) * CV.buyMul);
  }
  const cvCapLeft = (k) => { const f = F(cvLoc()); return Math.max(0, CV.buyCap[f.tier - 1] - (f.sold[k] || 0)); };
  function cvBuy(i) {
    const s = S(); if (!cvHere() || s.dead || s.combat) return false;
    const r = cvRows()[i]; if (!r) return false;
    const it = item(r.k, 1), CS = FS.cv;
    if (s.silver < r.price) { K.log(CS.poor, 'bad'); K.emit(); return false; }
    if (!K.canAdd(it)) { K.log(CS.full, 'bad'); K.emit(); return false; }
    s.silver -= r.price; K.addItem(it); const f = F(cvLoc()); f.got[r.k] = (f.got[r.k] || 0) + 1;
    K.log(tx(CS.buy, { item: iname(r.k), n: 1, cost: r.price })); K.commit(); return true;
  }
  function cvSell(slot) {
    const s = S(); if (!cvHere() || s.dead || s.combat) return false;
    const it = s.pack[slot], p = cvBuyPrice(it), CS = FS.cv; if (!p) return false;
    if (cvCapLeft(it.k) < 1) { K.log(CS.cap, 'bad'); K.emit(); return false; }
    const name = G.itemName(Object.assign({}, it, { n: 1 }));
    it.n -= 1; if (it.n <= 0) s.pack[slot] = null;
    s.silver += p; s.stats.maxSilver = Math.max(s.stats.maxSilver || 0, s.silver);
    const f = F(cvLoc()); f.sold[it.k] = (f.sold[it.k] || 0) + 1;
    K.log(tx(CS.sell, { item: name, n: 1, got: p })); K.commit(); return true;
  }
  function caravanHtml() {
    const CS = FS.cv; let h = '<h2>' + CS.name + '<span class="sub">・' + CS.title + '</span></h2>';
    if (!cvHere()) return h + '<p class="sub" data-testid="caravan-gone">' + FS.gone + '</p>';
    const s = S(), f = F(cvLoc());
    h += '<div class="pdhead"><div class="pdface">' + ico('np_peddler', '商', 72) + '</div><div class="pdsay" data-testid="caravan-say">' + esc(CS.hi) + '<span class="sub">' + tx(FS.tier, { n: '一二三'[f.tier - 1] }) + '・不講價</span></div></div>';
    h += '<div class="ttl pdttl">' + CS.head + '</div><div class="pdgrid" data-testid="caravan-goods">';
    const R = cvRows(); if (!R.length) h += '<p class="sub">' + CS.none + '</p>';
    R.forEach((r, i) => { const I = D.ITEMS[r.k]; h += '<div class="pdrow rare" data-testid="caravan-row-' + r.k + '">' + ico(I.ic || r.k, I.g, 24) + '<span class="pdn"><b>' + esc(I.name) + '</b><span>' + tx(CS.left, { n: r.n }) + '・' + r.price + ' 兩</span></span><button class="btn gold" data-a="wflag" data-v="buy:' + i + '" data-testid="caravan-buy-' + r.k + '"' + (s.silver < r.price ? ' disabled' : '') + '>買</button></div>'; });
    h += '</div><div class="ttl pdttl">' + tx(CS.buyHead, { m: CV.buyMul }) + '：' + f.buys.map((k) => esc(iname(k)) + '（' + tx(CS.capLeft, { n: cvCapLeft(k) }) + '）').join('、') + '</div><div class="pdgrid sell" data-testid="caravan-sell">';
    let any = 0;
    s.pack.forEach((it, i) => {
      const p = cvBuyPrice(it); if (!p) return; any++;
      h += '<div class="pdrow" data-testid="caravan-sellrow-' + it.k + '">' + ico(G.itemIcon(it), G.itemGlyph(it), 24) + '<span class="pdn"><b>' + esc(G.itemName(Object.assign({}, it, { n: 1 }))) + (it.n > 1 ? ' ×' + it.n : '') + '</b><span>' + p + ' 兩／個</span></span><button class="btn" data-a="wflag" data-v="sell:' + i + '" data-testid="caravan-sell-' + it.k + '"' + (cvCapLeft(it.k) < 1 ? ' disabled' : '') + '>賣</button></div>';
    });
    if (!any) h += '<p class="sub">' + CS.noSell + '</p>';
    return h + '</div>';
  }
  // 場景上的點：出現中＝主打（點了開事件視窗）；前兆＝同一個位置畫前兆（只能看）
  function wildHtml(S0) {
    const loc = S0.loc, fl = W.LOCS[loc] && W.LOCS[loc].flag, f = F(loc); if (!fl || !f || f.st === 'cool') return '';
    const on = f.st === 'on', tip = on ? fl.name : FS.omenTag + '：' + fl.omen;
    return '<div class="gpt wmain' + (on ? '' : ' omen') + '" data-a="wflag" data-v="' + (on ? 'open' : 'look') + '" data-testid="wflag-' + f.st + '" title="' + esc(tip) + '" style="left:' + (fl.x - 22) + 'px;top:' + (fl.y - 22) + 'px">' + ico(fl.ic, fl.label[0], 32) + '</div>'
      + '<div class="gptl wmainl" style="left:' + (fl.x - 34) + 'px;top:' + (fl.y + 26) + 'px;width:68px;justify-content:center">' + (on ? fl.label : FS.omenTag + '・' + FS.look) + '</div>';
  }
  function uiAct(v) {
    const [a, b] = String(v).split(':'), s = S();
    if (a === 'look') { const fl = W.LOCS[s.loc] && W.LOCS[s.loc].flag, f = F(s.loc); if (!fl || !f || f.st !== 'omen') return false; see(s.loc); K.log(fl.omen); return K.commit(); }
    if (a === 'open') { if (!openEv(s.loc)) return false; return K.commit(); }
    if (a === 'buy') return cvBuy(+b);
    if (a === 'sell') return cvSell(+b);
    return false;
  }

  const API = { extraPoints, pick, open, big, bigP, bigRoll, entered, record, mapMarks, buyMult, isLocal, capQty, capLeft, full, afterSell, shopNote, lockHtml, journalHtml, condText, localOf, tabName: () => STR.tab, X,
    tick, schedule, F, tierOf, openEv, choose, rumor, wildHtml, caravanHtml, uiAct, cvRows, cvBuyPrice, cvCapLeft, cvBuy, cvSell, buyPool, cvHere, shopOf, tx, esc, item, grant }; // 後兩行：DEV-WILD-b 主打（shopOf 起：給 js/wild_shop.js）
  return API;
})();
