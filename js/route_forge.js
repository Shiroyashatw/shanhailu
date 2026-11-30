/* 《山海錄》洪爐會：把已上線的打造接上行會（DEV-FORGE；依據 docs/specs/SPEC-FAC.md 3.2–3.4、第 1 節；SPEC-ROUTE.md 3.8、3.9）
 * 照 js/route_heal.js 的做法：資料、字串、規則都在這一檔；只用 js/route.js 的公開接口（jobKind、action、rankOf、atEntry、hereEntry、
 * tally、feat、featTodo、gainRep、say、done），打造只透過 js/craft.js 的資料表掛點（hooks.station、hooks.output）接，不改引擎的算法。
 *
 * 做的事：
 *   1. 入會、三階（爐丁 → 匠徒 → 爐匠）與升階條件、各階在石記鐵鋪與軍械坊的買價折扣（3.2、3.3 末表）。
 *   2. 階級限制：匠徒以上才能用鍛爐（hooks.station 把爐子標成不能用並說明原因）；爐匠爐火費免、升一級的機率 +FORGE.mut。
 *      打造本身（材料、工時、品質）照線上的 DEV-CRAFT2 引擎，不照 SPEC-FAC 3.3 的舊規則（見回報的衝突點）。
 *   3. 差事：供料（框架的 supply）、幫工（框架的 work，4 小時）、訂製（新種類 hl_order：交自己照圖樣打的指定基底；
 *      「良品以上」單報酬與聲望加倍）、礦鎬訂製（框架的 order）、軍械訂單（新種類 hl_arms：制式刀槍 ×3 交破曉營軍需帳，破曉聲望 +1）。
 *   4. 落款（3.4）：打造時照開關決定打不打匠印，記在成品的 eq.sign；賣給店家時：不落款 ×0.8；有匠印的良品以上在鐵鋪、軍械坊 ×1.1。
 *      eq.sign 另記圖樣與用料，之後黑市那一包（鬼市只收不落款、被搜出來追得到人）直接讀。暗路（斷路幫、鬼市、換骨暗診、會規除名）不做。
 *   5. 擋套利：自己打的兵甲賣給「今天有上架它某種用料」的店，收購價不高於用料在這家店的買價 × 0.8（SPEC-FAC 第 5 節同店收購價上限的延伸）；
 *      洪爐會的人把店裡買的兵甲賣回同一家店，也照同店上限（售價 × 0.8）。
 *
 * 存檔欄位：S.ident.x.honglu = { unsigned: bool }（只有切換落款時才建立）；成品 eq.sign = { f, mark, rid, day, mats }。
 */
'use strict';

(function () {
  const RT = window.SHL_ROUTE, G = window.SHL, D = window.SHL_DATA, TM = window.SHL_TIME, CR = window.SHL_CRAFT, CD = window.SHL_CRAFT_DATA;
  if (!RT || !G || !CR) return;
  const K = G._k, F = 'honglu', SK = 'duan';
  const tx = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] !== undefined ? v[k] : m));
  const r2 = (x) => Math.round(x * 100) / 100;
  const day = () => K.dayOf(K.S.t);
  const rank = () => RT.rankOf(F);
  const SMITHS = ['hy_smith', 'dy_smith'].concat(Object.keys(D.BUILDINGS).filter((b) => D.BUILDINGS[b].guild === F)); // DEV-REGION2（F14）：各大區的洪爐會鐵鋪寫在建築的 guild 欄

  // ================= 數字（全部是初值；規格沒給的標「取值」） =================
  const FORGE = {
    trial: { give: { ore_fe: 4, ore_cu: 2 }, hours: 4 },       // 入門考驗：交粗鐵 ×4、赤銅 ×2，在鋪裡幫工 4 小時（疲累照挖礦）
    workFeat: 20,                                             // 升匠徒的功績：累計幫工 20 小時（入門考驗那 4 小時也算：取值）
    mut: 0.15,                                                // 取值：爐匠打造升一級的機率 +15%（疊在引擎的 up 上；SPEC-FAC 3.3 的固定機率表跟線上引擎衝突，見回報）
    order: { mult: 1.5, add: 4, rep: 2, qMul: 2 },             // 訂製：round(成品收購價 × 數量 × 1.5) + 4、聲望 +2；「良品以上」單報酬與聲望 ×2
    arms: { item: 'zhishi', n: 3, val: 22, mult: 1.2, add: 4, rep: 3, dawn: 1, to: 'px_quarter' }, // 取值：每件照短刃的價值 22；軍需帳 ×1.2（3.4）；聲望照「該行會的方子」+3
    unsigned: 0.8, signedBlue: 1.1,                           // 落款：不落款 ×0.8；有匠印的良品以上在鐵鋪、軍械坊 ×1.1（3.4）
    cap: 0.8,                                                 // 同店上限（SPEC-FAC 第 5 節）
  };

  // ================= 新物品：制式刀槍（只有軍需帳收；沒有行情，店裡賣不掉） =================
  if (!D.ITEMS.zhishi) D.ITEMS.zhishi = { name: '制式刀槍', g: '制', ic: 'w_blade', wt: 3, stack: 3, type: 'goods', desc: '照軍規打的制式刀槍，一律落款。只有破曉營軍需帳收（洪爐會的軍械訂單）。' };
  // 制式刀槍的圖樣（DEV-CRAFT2 只放了資料）：一次 3 件凡品、用料 6 件（三把短刃的量）；升匠徒時會裡教
  const RB = CR.recipe(SK, 'p_batch');
  if (RB) Object.assign(RB, { outItem: 'zhishi', yield: 3, minCount: 6, mats: { ore_fe: 6 }, name: '制式刀槍', g: '制', eff: '一次 3 件凡品・軍械訂單用', note: '洪爐會匠徒才學得到' });

  // ================= 身分資料（D.ROUTES.honglu；格式見 js/route_data.js 檔頭） =================
  const buy = (m) => ({ kind: 'buy', key: 'smith', at: SMITHS, mult: m }); // 軍需帳也是 smith 類，所以用建築 id 限定兩處鐵鋪
  D.ROUTES.honglu = {
    faction: 'honglu', slot: 'guild', short: '洪爐會',
    ranks: ['爐丁', '匠徒', '爐匠'],
    gates: [
      { trial: { kind: 'hl_trial' } },
      { rep: 12, feat: { id: 'hl_work', label: '累計幫工 ' + FORGE.workFeat + ' 小時', count: { key: 'hl:work', n: FORGE.workFeat } } },
      { rep: 36, days: 30, feat: { id: 'hl_blue', label: '親手打一件良品（藍）交給會裡' } },
    ],
    entries: SMITHS,
    enemies: [],
    leave: { anytime: true, rejoin: 'trial' },
    expireRep: 0,
    perks: [
      [buy(0.9)],
      [buy(0.85), { kind: 'skill', id: 'forge' }, { kind: 'recipe', sk: SK, ids: ['p_batch'], out: ['zhishi'] }],
      [buy(0.8), { kind: 'skill', id: 'forge_master' }],
    ],
    jobs: [
      // 取值：供料量照窯幫（粗鐵 4、赤銅 2、沼鐵 2、玄石 1）；權重讓爐丁每天大多抽得到接得了的單
      { kind: 'supply', item: 'ore_fe', n: 4, min: 0, w: 3 },
      { kind: 'supply', item: 'ore_cu', n: 2, min: 0, w: 2 },
      { kind: 'supply', item: 'bog_iron', n: 2, min: 0, w: 2, at: ['dy_smith'] },
      { kind: 'supply', item: 'ore_xs', n: 1, min: 0, w: 1, at: ['dy_smith'] },
      { kind: 'work', hours: 4, min: 0, w: 3 },                                   // 幫工：4 小時，銀 8、聲望 +1（框架 PAY.work）
      // 訂製：石記鐵鋪是凡樣，軍械坊是良樣（要先在軍械坊學）；各有一張「良品以上」
      { kind: 'hl_order', item: 'blade_short', min: 1, w: 2, at: ['hy_smith'] },
      { kind: 'hl_order', item: 'hammer', min: 1, w: 1, at: ['hy_smith'] },
      { kind: 'hl_order', item: 'buckler', min: 1, w: 1, at: ['hy_smith'] },
      { kind: 'hl_order', item: 'spear', min: 1, w: 1, at: ['hy_smith'] },
      { kind: 'hl_order', item: 'blade_short', q: 'blue', min: 1, w: 1, at: ['hy_smith'] },
      { kind: 'order', item: 'pickaxe', n: 1, min: 1, w: 1, at: ['hy_smith'] },
      { kind: 'hl_order', item: 'saber', min: 1, w: 1, at: ['dy_smith'] },
      { kind: 'hl_order', item: 'helm', min: 1, w: 1, at: ['dy_smith'] },
      { kind: 'hl_order', item: 'saber', q: 'blue', min: 1, w: 1, at: ['dy_smith'] },
      { kind: 'hl_arms', min: 2, w: 2 },                                           // 軍械訂單：爐匠
    ],
    // 3.4 買主表：暗路三家等 DEV-BLACK（只放資料）
    buyers: {
      eq: [
        { who: 'hy_smith', stance: '正', mult: 1.0, tags: [] }, { who: 'dy_smith', stance: '正', mult: 1.0, tags: [] },
        { who: 'px_quarter', stance: '正', mult: 1.2, tags: ['rep:dawn'], pending: 'DEV-MIL 軍需帳（本包只做軍械訂單交件）' },
        { who: 'duanlu', stance: '黑', mult: 1.5, tags: ['karma:mid_evil', 'bandit_up'], pending: 'DEV-BLACK' },
        { who: 'heishui', stance: '黑', mult: 1.3, unsignedOnly: true, tags: ['rep:heishui', 'smuggle_arms'], pending: 'DEV-BLACK' },
      ],
      zhishi: [{ who: 'px_quarter', stance: '正', mult: 1.2, tags: ['rep:dawn'] }, { who: 'dy_smith', stance: '灰', mult: 1.1, tags: ['rep:warlord'], pending: '官單（DEV-MIL）' }],
      jigu: [{ who: 'huangu', stance: '黑', mult: 2, tags: ['karma:mid_evil'], pending: 'DEV-BLACK' }],
    },
    mark: { id: 'jiangyin', name: '匠印', unmarkedMult: FORGE.unsigned },
    rules: [
      { id: 'hl_bandit', text: '不得替匪打刀', punish: { expel: true, refuseDays: 30, refuseAt: 'entries', forge: false }, deed: null, pending: 'DEV-BLACK' },
      { id: 'hl_evil', text: '不得替邪派打器', punish: { expel: true, refuseDays: 30, refuseAt: 'entries', forge: false }, deed: null, pending: 'DEV-BLACK' },
    ],
  };

  // ================= 字串 =================
  const STR = {
    trialTitle: '粗鐵 ×4、赤銅 ×2，並在鋪裡幫工 4 小時',
    trialLack: '還差：{lack}。',
    orderTitle: '訂製{item}{q}',
    orderQ: '（良品以上）',
    armsTitle: '軍械訂單：制式刀槍 ×{n} 交破曉營軍需帳',
    armsWhere: '要送到破曉營軍需帳。',
    orderLack: '還差：自己照圖樣打的{item}{q}。',
    lock: '要洪爐會匠徒以上才能用爐',
    lockNone: '要洪爐會匠徒以上才能用爐（到石記鐵鋪或軍械坊入會）',
    signOn: '落款：打匠印', signOff: '落款：不打匠印', signNote: '點一下切換',
    signTip: '打造時要不要打上匠印。有匠印：良品以上賣給鐵鋪、軍械坊多一成；不落款：店家只肯出八成。',
    signLog: { on: '之後打的兵甲都打上匠印。', off: '之後打的兵甲不打匠印。' },
    blueBtn: '交良品', blueNote: '交出{name}',
    blueNone: '行囊裡沒有自己打的良品以上兵甲。',
    blueLog: '把親手打的{name}交給洪爐會。',
    skill: { forge: '用鍛爐打造（照圖樣、自由打、制式刀槍）', forge_master: '爐火費免；打造升一級的機率 +15%' },
    kind: { hl_order: '訂製', hl_arms: '軍械', hl_trial: '入門' },
    signLine: { on: '匠印', off: '不落款' },
  };
  Object.assign(D.ROUTE_STR.skill, STR.skill);
  Object.assign(D.ROUTE_STR.kind, STR.kind);
  D.ROUTE.FORGE = FORGE;
  D.ROUTE_STR.forge = STR;

  // ================= 存檔欄位：讀用預設、寫才建立 =================
  function X(write) {
    const s = K.S, id = (s && s.ident) || null;
    if (!write) return (id && id.x && id.x[F]) || { unsigned: false };
    RT.ensure(); if (!s.ident.x[F]) s.ident.x[F] = { unsigned: false };
    return s.ident.x[F];
  }
  const signing = () => !X().unsigned;

  // ================= 共用：行囊裡的兵甲 =================
  const GI = (q) => CD.GRADE_ORDER.indexOf(q || 'white');
  // 自己照圖樣打的（自由打的無名兵器不算指定基底）
  function ownEq(base, q) { return (K.S.pack || []).map((it, i) => ({ it, i })).filter(({ it }) => it && it.k === 'eq' && it.eq.sign && it.eq.sign.rid && it.eq.sign.f === F && (!base || it.eq.base === base) && GI(it.eq.rarity) >= GI(q)); }
  function pickOwn(base, q, n) { return ownEq(base, q).sort((a, b) => GI(a.it.eq.rarity) - GI(b.it.eq.rarity)).slice(0, n); } // 先交品級低的
  function modPay(j, silver, rep) {
    const ctx = { f: j.f, job: j, kind: j.kind };
    return { silver: Math.max(0, Math.round(silver * TM.modMul('route.jobSilver', ctx))), rep: r2(rep * TM.modMul('route.jobRep', ctx)) };
  }

  // ================= 差事種類 =================
  // 入門考驗：交料並當場幫工 4 小時（疲累照挖礦）；這 4 小時算進升匠徒的幫工時數
  RT.jobKind('hl_trial', {
    title: () => STR.trialTitle,
    ready: () => {
      const g = FORGE.trial.give, lack = Object.keys(g).filter((k) => K.countItem(k) < g[k]).map((k) => D.ITEMS[k].name + ' ' + K.countItem(k) + '/' + g[k]);
      return lack.length ? { ok: false, why: tx(STR.trialLack, { lack: lack.join('、') }) } : { ok: true };
    },
    consume: () => {
      const g = FORGE.trial.give; Object.keys(g).forEach((k) => K.removeItem(k, g[k]));
      K.passTime(FORGE.trial.hours, { fat: (K.gatherFat('ore') / 2) * FORGE.trial.hours });
      RT.ensure(); RT.tally('hl:work', FORGE.trial.hours);
    },
  });
  // 訂製：交自己照圖樣打的指定基底（n 件，預設 1）；q＝'blue' 的單只收良品以上，報酬與聲望加倍
  RT.jobKind('hl_order', {
    make: (tpl) => ({ q: tpl.q || null }),
    title: (j) => tx(STR.orderTitle, { item: D.BASES[j.item].name + (j.n > 1 ? ' ×' + j.n : ''), q: j.q ? STR.orderQ : '' }),
    pay: (j) => {
      const P = FORGE.order, m = j.q ? P.qMul : 1;
      return modPay(j, (Math.round(D.BASES[j.item].val * 0.6 * j.n * P.mult) + P.add) * m, P.rep * m);
    },
    ready: (j) => {
      if (!RT.hereEntry(F)) return { ok: false, why: '要到洪爐會的入口交。' };
      return ownEq(j.item, j.q).length >= j.n ? { ok: true } : { ok: false, why: tx(STR.orderLack, { item: D.BASES[j.item].name, q: j.q ? STR.orderQ : '' }) };
    },
    consume: (j) => pickOwn(j.item, j.q, j.n).forEach(({ i }) => { K.S.pack[i] = null; }),
    onDone: (j) => RT.tally('order:' + F, j.n),
  });
  // 軍械訂單：在鐵鋪接，把制式刀槍 ×3 送到破曉營軍需帳；破曉聲望 +1。制式刀槍一律落款（軍規），所以不吃落款的價差
  RT.jobKind('hl_arms', {
    make: () => ({ item: FORGE.arms.item, n: FORGE.arms.n, to: FORGE.arms.to }),
    title: (j) => tx(STR.armsTitle, { n: j.n }),
    pay: (j) => { const A = FORGE.arms; return modPay(j, Math.round(A.val * 0.6 * j.n * A.mult) + A.add, A.rep); },
    ready: (j) => (!RT.atEntry(j.to) ? { ok: false, why: STR.armsWhere } : K.countItem(j.item) >= j.n ? { ok: true } : { ok: false, why: '還差：' + D.ITEMS[j.item].name + ' ' + K.countItem(j.item) + '/' + j.n + '。' }),
    consume: (j) => K.removeItem(j.item, j.n),
    onDone: () => RT.gainRep('dawn', FORGE.arms.dawn),
  });
  // 幫工的時數算功績（框架的 work 不知道行會）
  TM.on('route.jobDone', (e) => { if (e && e.f === F && e.job.kind === 'work') RT.tally('hl:work', e.job.hours); });

  // ================= 鍛爐：階級限制、爐匠加成（打造引擎的 hooks.station） =================
  const T = CR.K(SK);
  T.hooks.station = (o) => {
    if (o.src !== 'bld') return;
    const rk = rank();
    if (rk < 1) { o.ok = false; o.locked = true; o.why = rk < 0 ? STR.lockNone : STR.lock; return; }
    if (rk >= 2) { o.fee = 0; o.mut = (o.mut || 0) + FORGE.mut; }
  };
  // 落款：成品記上 eq.sign（打不打匠印、照哪張圖樣、用了什麼料）
  const out0 = T.hooks.output;
  T.hooks.output = (ctx) => {
    const O = out0(ctx);
    if (ctx.station && ctx.station.src === 'bld') {
      const mats = {}; (ctx.input || []).forEach((x) => { mats[x.k] = (mats[x.k] || 0) + x.n; });
      O.items.forEach((it) => { if (it.k === 'eq') it.eq.sign = { f: F, mark: signing(), rid: ctx.R ? ctx.R.id : null, day: day(), mats }; });
      if (O.items.some((it) => it.k === 'eq')) O.tag = [O.tag, signing() ? STR.signLine.on : STR.signLine.off].filter(Boolean).join('・');
    }
    return O;
  };

  // ================= 賣價：落款的價差＋擋同店套利（route.js 的 eqSell 修正器） =================
  function eqRaw(it) { const B = G.eqBase(it.eq); return B.val * D.RARITY[it.eq.rarity].mult * (it.eq.unid ? 0.4 : 1) * 0.6 * K.priceBonus() * (G.buysHere(it) || 0); }
  function capOf(it, bid) {
    const sg = it.eq.sign;
    let cap = null;
    if (sg && sg.mats) {
      // 這家店今天上架過的用料（含賣光的）：照它的實際買價；沒上架的用料照當地行情
      const listed = (K.S.listed && K.S.listed[bid]) || [], rows = G.shopRows().filter((r) => r.it.k !== 'eq').concat(listed);
      const at = (k) => rows.find((r) => r.it.k === k && !r.it.q);
      if (Object.keys(sg.mats).some(at)) cap = Math.floor(FORGE.cap * Object.keys(sg.mats).reduce((a, k) => a + sg.mats[k] * (at(k) ? G.buyPrice(at(k)) : K.priceTable()[k] || 0), 0));
    }
    if ((!sg || !sg.f) && (rank() >= 0 || (sg && sg.ws))) {
      // 洪爐會的折扣：店裡買的兵甲賣回同一家店，收購價不高於架上同款（品級不低於它）的實際買價 × 0.8（賣光的那一列還在架上，stock 0）
      // DEV-FAME-b：寫了作者的店貨（sign 有 ws、沒有 f）不分入不入會、不論賣到哪家都照這個上限，另加「原店的定價在這家店的買價 × 0.8」
      // （架上那件買走了也擋得住；作者身價乘在上限上，買了賣回或轉賣都不會賺）
      const WS = (D.FAME && D.FAME.SHOP_WS) || {}, from = sg && sg.ws && Object.keys(WS).find((b) => WS[b] === sg.ws);
      const own = from ? (D.BUILDINGS[from].stock || []).filter((r) => r[0] === it.eq.base).map((r) => ({ it: { k: 'eq', eq: { base: r[0], rarity: typeof r[2] === 'string' ? r[2] : 'white' } }, price: r[1] })) : [];
      G.shopRows().concat(own).forEach((r) => { if (r.it.k === 'eq' && r.it.eq.base === it.eq.base && GI(r.it.eq.rarity) >= GI(it.eq.rarity)) { const c = Math.floor(G.buyPrice(r) * FORGE.cap); cap = cap === null ? c : Math.min(cap, c); } });
    }
    return cap;
  }
  TM.mod('route.eqSell', (c) => {
    const it = c.it, sg = it.eq.sign;
    const w = (window.SHL_FAME ? window.SHL_FAME.worth(it.eq) : 1) // DEV-FAME-b：作者身價（SPEC-FAME 7.4①），乘在同店上限上（上限 × 1.2 仍低於用料或原店的買價）
      * (it.eq.fest && D.FEST && SMITHS.includes(c.bid) ? D.FEST.SELL : 1); // DEV-FEST（SPEC-EVT 5.2.4）：「鍛劍魁首」賣給鐵鋪、軍械坊 ×1.3
    let m = 1;
    if (sg && sg.f) m = !sg.mark ? FORGE.unsigned : GI(it.eq.rarity) >= GI('blue') && SMITHS.includes(c.bid) ? FORGE.signedBlue : 1;
    const cap = capOf(it, c.bid); if (cap === null) return m * w;
    const raw = eqRaw(it); return raw > 0 ? Math.min(m * w, (Math.max(1, Math.floor(cap * w)) + 0.5) / raw) : m * w;
  });

  // 打出來是物品的圖樣（礦鎬、捕獸夾、制式刀槍）：賣給今天有上架打造用料的店，一件不高於「用料件數 × 這家店最便宜的用料買價 × 0.8 ÷ 一次幾件」
  const OUT = {}; T.recipes.forEach((R) => { if (R.outItem) OUT[R.outItem] = R; });
  TM.mod('route.sellMult', (c) => {
    const R = OUT[c.it.k]; if (!R) return 1;
    const listed = (K.S.listed && K.S.listed[c.bid]) || [], rows = G.shopRows().filter((r) => r.it.k !== 'eq').concat(listed).filter((r) => T.mats[r.it.k] && !r.it.q);
    if (!rows.length) return 1;
    const unit = Math.min(...rows.map((r) => G.buyPrice(r))), cap = Math.max(1, Math.floor((FORGE.cap * R.minCount * unit) / (R.yield || 1)));
    const raw = (K.priceTable()[c.it.k] || 0) * K.priceBonus() * (G.buysHere(c.it) || 0);
    return raw > 0 ? Math.min(1, (cap + 0.5) / raw) : 1;
  });

  // ================= 入口的專屬動作 =================
  RT.action('hl_sign', {
    f: F, skill: 'forge', where: 'entry',
    label: () => (signing() ? STR.signOn : STR.signOff),
    note: () => STR.signNote, tip: () => STR.signTip,
    run: () => { const x = X(true); x.unsigned = !x.unsigned; RT.say(x.unsigned ? STR.signLog.off : STR.signLog.on); },
  });
  // 升爐匠的功績：交一件自己打的良品以上兵甲
  RT.action('hl_blue', {
    f: F, min: 1, where: 'entry',
    show: () => { const ft = RT.featTodo(F); return !!ft && ft.id === 'hl_blue'; },
    label: () => STR.blueBtn,
    note: () => { const o = pickOwn(null, 'blue', 1)[0]; return o ? tx(STR.blueNote, { name: o.it.eq.name }) : STR.blueNone; },
    check: () => (pickOwn(null, 'blue', 1).length ? { ok: true } : { ok: false, why: STR.blueNone }),
    run: () => { const o = pickOwn(null, 'blue', 1)[0]; K.S.pack[o.i] = null; RT.feat(F, 'hl_blue'); RT.say(tx(STR.blueLog, { name: o.it.eq.name }), 'good'); },
  });

  // 鍛爐列上的落款開關（ui.js 的 forgeStrip 插入；匠徒以上才畫）
  function stripHtml() {
    if (!RT.hasSkill('forge') || !RT.hereEntry(F)) return '';
    return '<button class="btn gold" data-a="route" data-v="act:hl_sign" data-testid="btn-forge-sign" title="' + STR.signTip + '" style="left:136px;top:76px;width:150px;height:32px;">' + (signing() ? STR.signOn : STR.signOff) + '</button>';
  }

  RT.forge = { FORGE, X, signing, ownEq, capOf, stripHtml };
})();
