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

  // ================= 暗路：私礦料（SPEC-DARK 4.4、Q8 接手；DEV-DARK-c） =================
  // 私礦口挖的礦帶 si 記號（一般店不收、稅卡查逃稅）。三條路：明＝不挖私礦口；灰＝鎮衙、關樓「報稅」（行情兩成，記號洗掉）；
  // 黑＝鬼市、鹽驢棚照渡陰關行情 ×1.3 收（流向 si：30 日內累計 10 件以上，窯稅事件的機率 ×2）。
  // 新幫規 yb_snitch：窯稅事件選「幫鎮衙查私礦」，窯幫成員必被發現、除名（私礦口隨會籍消失）。舊的空規則 yb_tax 刪掉。
  const KD = { pit: 'yb_pit', mark: 'si', taxRate: 0.2, taxAt: ['hy_board', 'dy_tower'], warlordPer: 0.1, blackMult: 1.3, cap: 6, siN: 10, siMul: 2 };
  const KSTR = {
    tax: '報稅（私礦料 ×{n}）', taxNote: '{fee} 兩・記號洗掉', taxNone: '身上沒有私礦料',
    taxDone: '你把私礦的帳報了，繳稅 {fee} 兩。{n} 件礦料的記號洗掉了。', taxPoor: '銀兩不足（要 {fee} 兩）。',
  };
  const YB = D.ROUTES[F];
  // 不算善惡的成交（記號 si 出手時無善惡；逃稅只在被查到時算）
  D.LAW.DEEDS.sell_si = { cls: 'none', play: '私礦料賣黑市（DEV-DARK-c）' };
  (YB.buyers.ore || []).forEach((b) => { if (b.who === 'heishui') Object.assign(b, { at: 'houxiang_0', take: 'marked:' + KD.mark, mult: KD.blackMult, base: 'duyin', cap: KD.cap, deed: 'sell_si', flow: 'si' }); });
  YB.buyers.ore.push({ who: 'siyan', at: 'yanlupeng_0', stance: '黑', take: 'marked:' + KD.mark, mult: KD.blackMult, base: 'duyin', cap: KD.cap, deed: 'sell_si', flow: 'si' });
  YB.rules = [{ id: 'yb_snitch', text: '不得向官府出賣私坑', punish: { expel: true, refuseDays: 30, refuseAt: 'entries', access: false } }];

  // 私礦口挖到的赤銅換成帶記號的
  const siOf = (it) => !!(it && it.mark && it.mark.o === KD.mark);
  TM.on('gather.done', (e) => {
    if (!e || e.pt !== KD.pit || !window.SHL_BLACK) return;
    const plain = K.S.pack.reduce((a, it) => a + (it && it.k === e.item && !it.m && !it.q && !it.mark ? it.n : 0), 0), n = Math.min(e.n, plain);
    if (!n) return;
    K.removeItem(e.item, n); K.addItem(window.SHL_BLACK.mkItem(e.item, n, KD.mark, 'dig'));
  });
  // 灰：報稅（每件付渡陰關行情的兩成，進該鎮財庫；白虎軍聲望 +0.1／件）
  function siCount() { return K.S.pack.reduce((a, it) => a + (siOf(it) ? it.n : 0), 0); }
  function taxFee(n) { return Math.ceil(n * KD.taxRate * (D.PRICES.duyin.ore_cu || 0)); }
  function payTax() {
    const s = K.S, n = siCount(), fee = taxFee(n); if (!n) return KSTR.taxNone;
    if (s.silver < fee) return tx(KSTR.taxPoor, { fee });
    s.silver -= fee;
    const B = D.BUILDINGS[s.townTab], t = B && s.world.towns[B.place]; if (t) t.T = Math.round((t.T + fee) * 100) / 100;
    s.pack.forEach((it, i) => { if (siOf(it)) { s.pack[i] = null; K.addItem({ k: it.k, n: it.n }); } });
    RT.gainRep('warlord', Math.round(n * KD.warlordPer * 100) / 100);
    const line = tx(KSTR.taxDone, { fee, n }); K.log(line, 'good'); return line;
  }
  // 動靜面板與窯稅事件在本檔之後才載入：第一次 commit 時才掛上（同 js/black.js 的 hookDyn）
  function late() {
    const DY = window.SHL_DYN; if (late.done || !DY || !DY.bldActs || !DY.EVDEF) return; late.done = true;
    DY.bldActs.push((bid) => {
      if (!KD.taxAt.includes(bid)) return [];
      const n = siCount(); if (!n) return [];
      return [{ k: 'yb_tax', label: tx(KSTR.tax, { n }), note: tx(KSTR.taxNote, { fee: taxFee(n) }), off: K.S.silver < taxFee(n), run: payTax }];
    });
    const T = DY.EVDEF.fac_kiln_tax; if (!T) return;
    const check0 = T.check, choose0 = T.choose;
    T.check = (tid, d) => { const p = check0(tid, d), DK = window.SHL_DARK; return p && DK && DK.n('si') >= KD.siN ? Math.min(1, p * KD.siMul) : p; };
    T.choose = (e, k) => { const r = choose0(e, k); if (k === 'audit' && r && RT.rankOf(F) >= 0) RT.breakRule(F, 'yb_snitch', 'sure'); return r; }; // 是你帶人去的
  }
  K.ext('yaobang_dark', { after: late });

  RT.kiln = { veins, pVein, rollResult, pickOre, check, lifeDays, oreItems, KD, siCount, taxFee, payTax, late };
})();
