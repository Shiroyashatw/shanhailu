/* 《山海錄》野外地點的規則（DEV-WILD-a；依據 docs/specs/SPEC-WILD.md v0.1 a 期、docs/specs/handoff/DEV-WILD-a.md）
 * 表在 js/wild_data.js（D.WILD）。game.js 只留掛點（WILD().xxx），規則都在這裡：
 *   extraPoints  本事才看得到的點、常駐的額外點（game.js extraPoints 接上；不進 D.WILDS[地點].points）
 *   pick         路邊、暗記：撿到無主包袱；open 打開包袱（世界擲骰，不吃 S.rng）
 *   big          追到「大的」（世界擲骰）；combat.start 改名、combat.win 皮肉往上一級
 *   buyMult／isLocal／capQty／full／afterSell  分店的本地貨收價與每日收購上限
 *   entered／記錄  去過、發現過（S.wild）；mapMarks 世界地圖的「當季」；journalHtml 記事的「風物」頁；shopNote／lockHtml 店裡那一行
 * 存檔：S.wild ＝ { seen: {地點: 日}, found: {地點: {採集點 id: 1}}, cap: {建築: {d, n}}, opened }；舊存檔沒有這個欄位，用到時才補。
 * 引薦：S.known.xunshou／gucao／duanluwo 的意思改成「被引薦過」（地點本身不再隱藏，js/dark_data.js、js/evil_qq_data.js）。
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
    record(loc);
    const now = spawnsOf(loc).filter((id) => onNow(id, loc)).map((id) => iname(spOf(id, loc).item));
    if (now.length) K.log(tx(STR.today, { list: now.join('、') }));
  }
  TM.on('time.hour', () => { const s = S(); if (s && s.scene === 'wild' && W.LOCS[s.loc] && X()) record(s.loc); });

  // ================= 世界地圖的「當季」（5.2） =================
  function mapMarks() {
    const x = X(); if (!x) return [];
    return Object.keys(W.LOCS).filter((loc) => x.seen[loc] !== undefined && G.known(loc)).map((loc) => {
      const f = x.found[loc] || {}, names = spawnsOf(loc).filter((id) => f[id] && onNow(id, loc)).map((id) => iname(spOf(id, loc).item));
      return { id: loc, names, tip: tx(STR.season, { list: names.join('、') }) };
    }).filter((q) => q.names.length);
  }

  // ================= 分店：本地貨收價與每日上限（4.2） =================
  function shopOf(bid) { for (const loc of Object.keys(W.LOCS)) { const sh = W.LOCS[loc].shops; if (sh && sh[bid]) return sh[bid]; } return null; }
  const bidNow = () => S().townTab;
  // 哪家店架上有賣的不算本地貨（止血草、蛭腺）：講價高的人在別處買來拿到分店賣會賺（tools/audit_econ.js「WILD-a 本地貨套利」）
  let SHELF = null;
  function shelf() {
    if (SHELF) return SHELF; SHELF = new Set();
    Object.keys(D.BUILDINGS).forEach((b) => { const B = D.BUILDINGS[b]; [].concat(B.stock || [], B.pool || [], B.fixed || [], (CD.SHOP && CD.SHOP[b]) || []).forEach((r) => SHELF.add(r[0])); });
    return SHELF;
  }
  const localOf = (sh) => (sh ? sh.local.filter((k) => !shelf().has(k)) : []);
  function isLocal(it) { const sh = shopOf(bidNow()); return !!(sh && it && it.k !== 'eq' && !it.m && localOf(sh).includes(it.k) && !G.markOf(it)); }
  // game.js buysHere 的掛點：m＝既有規則算出的倍率。本地貨取既有與 ×1.3 高的那個；同類但不是本地貨 ×0.9（黑市與只收指定物品的店照舊）
  function buyMult(B, it, m) {
    const s = S(), sh = shopOf(bidNow()); if (!sh || !B || !B.buys || s.scene !== 'town' || !it) return m;
    if (isLocal(it)) return Math.max(m, N.local);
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
    return '・<span data-testid="wild-local" title="' + esc(tx(STR.localNote, { m: N.local, list: L.map(iname).join('、') })) + '" style="text-decoration:underline dotted">本地貨 ×' + N.local + '</span>・<span data-testid="wild-cap">' + (left > 0 ? tx(STR.capLeft, { n: left }) : STR.capNone) + '</span>';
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
      h += '<div class="jrow wildrow" data-testid="wild-' + loc + '"><div><b>' + esc(D.NODES[loc].name) + '</b>　<span class="sub">上次來：第 ' + x.seen[loc] + ' 日</span>'
        + '<p>' + STR.stay + '：' + L.stay.map(iname).join('、') + '</p>'
        + '<p>' + STR.spawn + '：' + (sp.length ? sp.join('　') : '這一版還沒有') + '</p>'
        + (sk ? '<p>' + STR.skill + '：' + sk + '</p>' : '')
        + (shops.length ? '<p>' + STR.shop + '（×' + N.local + '）：' + shops.join('；') + '</p>' : '') + '</div></div>';
    });
    return h;
  }

  return { extraPoints, pick, open, big, bigP, bigRoll, entered, record, mapMarks, buyMult, isLocal, capQty, capLeft, full, afterSell, shopNote, lockHtml, journalHtml, condText, localOf, tabName: () => STR.tab, X };
})();
