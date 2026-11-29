/* 《山海錄》窯幫的專屬玩法「探脈」與礦脈壽命（DEV-ROUTE；依據 docs/specs/SPEC-FAC.md 3.1b）
 * 這一檔示範「加一個行會＝一份資料（js/route_data.js 的 D.ROUTES.yaobang）＋一個專屬動作的處理器」：
 * 只用 js/route.js 的公開接口（action、pointSource、rankOf、tally、gainRep），不改框架。
 * 存檔欄位放在 S.ident.x.yaobang = { probe: { 地點: 上次探脈日 }, veins: { 地點: [礦脈] }, vid }；缺欄位以預設補。
 * 礦脈的壽命做成資料欄位（born、until），之後第三層的「塌方」「私礦」事件直接改 until 或加一條就好。
 */
'use strict';

(function () {
  const RT = window.SHL_ROUTE, G = window.SHL, K = G._k, D = window.SHL_DATA, TM = window.SHL_TIME;
  if (!RT) return;
  const F = 'yaobang', P = D.ROUTE.PROBE, STR = D.ROUTE_STR.probe;
  const tx = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] !== undefined ? v[k] : m));
  const day = () => K.dayOf(K.S.t);

  // 讀用預設、寫才建立
  function X(write) {
    const s = K.S; const id = (s && s.ident) || null;
    if (!write) return (id && id.x && id.x[F]) || { probe: {}, veins: {}, vid: 0 };
    RT.ensure(); if (!s.ident.x[F]) s.ident.x[F] = { probe: {}, veins: {}, vid: 0 };
    return s.ident.x[F];
  }
  // 還沒枯竭的新礦脈（今天 ≤ until）
  function veins(loc) { return (X().veins[loc] || []).filter((v) => v.until >= day()); }
  RT.pointSource((loc) => veins(loc).map((v) => ({ id: v.id, kind: 'ore', item: v.item, max: v.max, x: v.x, y: v.y, label: v.label, vein: true, until: v.until })));

  function oreItems(loc) { const W = D.WILDS[loc]; return W ? Array.from(new Set(W.points.filter((p) => p.kind === 'ore').map((p) => p.item))) : []; }
  function pVein() { const A = P.pVein; return Math.max(A.a, Math.min(A.hi, A.a + A.k * K.profLv('kuang'))); }
  function lifeDays() { return RT.rankOf(F) >= 2 ? P.lifeCore : P.life; }
  function freeSlot(loc) { const used = veins(loc).map((v) => v.x + ',' + v.y); return (P.slots[loc] || []).find((s) => !used.includes(s[0] + ',' + s[1])) || null; }
  function check() {
    const loc = K.S.loc;
    if (K.S.scene !== 'wild' || !oreItems(loc).length) return { ok: false, why: STR.noOre };
    const last = X().probe[loc];
    if (last !== undefined && day() - last < P.cooldown) return { ok: false, why: tx(STR.cool, { left: P.cooldown - (day() - last) }) };
    if (!freeSlot(loc)) return { ok: false, why: STR.full };
    return { ok: true };
  }
  // 結果：u < pVein → 新礦脈；再擲到碎礦（0.35，最多剩下的全部）→ 粗鐵 ×1；其餘落空
  function rollResult(u) { const pv = pVein(); return u < pv ? 'vein' : u < pv + Math.min(P.pScrap, 1 - pv) ? 'scrap' : 'miss'; }
  function pickOre(loc, u) {
    const items = oreItems(loc), w = items.map((k) => (P.weight[k] !== undefined ? P.weight[k] : P.weight._)), tot = w.reduce((a, b) => a + b, 0);
    let x = u * tot; for (let i = 0; i < items.length; i++) { x -= w[i]; if (x < 0) return items[i]; } return items[items.length - 1];
  }
  function probe() {
    const s = K.S, loc = s.loc, W = D.WILDS[loc], x = X(true);
    K.passTime(P.hours, { fat: K.gatherFat('ore') });
    if (s.dead) return;
    x.probe[loc] = day();
    const res = rollResult(K.rnd());
    if (res === 'vein') {
      const item = pickOre(loc, K.rnd()), slot = freeSlot(loc), life = lifeDays();
      const v = { id: 'v' + (++x.vid), item, max: P.veinMax, x: slot[0], y: slot[1], label: slot[2], born: day(), until: day() + life - 1, life };
      (x.veins[loc] = x.veins[loc] || []).push(v);
      if (s.nodes[loc]) s.nodes[loc].pts[v.id] = v.max; // 今天的採集點表已建好：把新礦脈補進去
      K.log(tx(STR.vein, { item: D.ITEMS[item].name, life }), 'good');
      RT.tally('probe:vein');
    } else if (res === 'scrap') {
      const [k, n] = P.scrap; K.addItem({ k, n }); K.log(tx(STR.scrap, { item: D.ITEMS[k].name, n }));
      RT.tally('probe:scrap');
    } else { K.log(STR.miss); RT.tally('probe:miss'); }
    const dl = Math.max(0, ...oreItems(loc).map((k) => D.ITEMS[k].dl || 0));
    K.gainProf('kuang', P.xp, dl);
    // 赤石廢礦的落石（現有規則：同機率、同傷害；挖礦 25 減半；窯頭落石不傷）
    const A = W.ambush;
    if (P.rock && A && A.on === 'ore' && !A.enemy && K.rnd() < A.p) {
      if (RT.rockSafe()) K.log(STR.rockSafe);
      else { const d = Math.ceil(K.ri(5, 9) * (K.perk('kuang', 25) ? 0.5 : 1)); s.hp -= d; K.log(tx(STR.rock, { d }), 'bad'); K.checkDeath('礦坑崩塌'); }
    }
  }
  RT.action('probe', {
    f: F, skill: 'probe', where: 'wild',
    show: () => oreItems(K.S.loc).length > 0,
    label: () => STR.btn,
    note: () => tx(STR.note, { h: P.hours, fat: Math.round(K.gatherFat('ore')) }),
    tip: () => tx(STR.tip, { h: P.hours, cd: P.cooldown }),
    check, run: probe,
  });

  // 窯頭：把探到的礦脈位置賣給窯幫（一次一處，最早探到的先賣），聲望 +2
  function sellable() { const out = []; const vs = X().veins; Object.keys(vs).forEach((loc) => vs[loc].forEach((v) => { if (v.until >= day()) out.push([loc, v]); })); return out.sort((a, b) => a[1].born - b[1].born); }
  RT.action('probe_sell', {
    f: F, skill: 'probe_sell', where: 'entry',
    label: () => STR.sellBtn,
    note: () => tx(STR.sellNote, { rep: P.sellRep }),
    check: () => (sellable().length ? { ok: true } : { ok: false, why: STR.sellNone }),
    run: () => {
      const [loc, v] = sellable()[0], x = X(true);
      x.veins[loc] = x.veins[loc].filter((y) => y.id !== v.id);
      K.log(tx(STR.sold, { loc: D.NODES[loc].name, item: D.ITEMS[v.item].name, rep: P.sellRep }), 'good');
      RT.gainRep(F, P.sellRep);
    },
  });

  // 每日 00:00：過了 until 的礦脈枯竭（日誌一行，資料移除）
  TM.on('time.newDay', (e) => {
    const s = K.S; if (!s || !s.ident || !s.ident.x || !s.ident.x[F]) return;
    const vs = s.ident.x[F].veins;
    Object.keys(vs).forEach((loc) => {
      vs[loc] = vs[loc].filter((v) => {
        if (v.until >= e.day) return true;
        K.log(tx(STR.dry, { loc: D.NODES[loc].name, label: v.label, item: D.ITEMS[v.item].name }));
        return false;
      });
      if (!vs[loc].length) delete vs[loc];
    });
  });

  // 功績計數：挖礦的地點與礦種（升把頭要「在赤石廢礦挖到玄石」）；gather 只發事件，不知道行會
  TM.on('gather.done', (e) => { if (e && e.kind === 'ore' && K.S && RT.members().length) RT.tally('dig:' + e.loc + ':' + e.item, e.n); });

  RT.kiln = { veins, pVein, rollResult, pickOre, check, lifeDays, oreItems };
})();
