/* 《山海錄》皮匠行（DEV-HUNT；依據 docs/specs/SPEC-FAC.md 4.2、第 1 節；SPEC-CRAFT-2.md 第 3 節；數字比照洪爐會 js/route_forge.js）
 * 只用 js/route.js 的公開接口，皮件只透過 js/craft_leather.js 資料表的 hooks.station、hooks.output 接。
 *
 * 做的事：
 *   1. 入口：灰窯鎮皮匠鋪（hy_leather，職位「皮匠」）。入會交獸皮 ×4（取值：規格沒寫入門考驗，比照山獵盟）。
 *      三階（學徒 → 皮匠 → 老師傅）；升皮匠：聲望 12＋累計交 12 張皮（入門與供料差事都算；取值，比照洪爐會的累計幫工）；
 *      升老師傅：聲望 36、在會 30 日、親手做一件良品皮件交給行裡（比照洪爐會）。
 *   2. 好處：皮匠鋪收購獸皮類 +10／15／20%（取值，比照各行會第一層的價錢好處）；
 *      皮匠：硝皮（獸皮 ×3 → 熟皮 ×1，1 小時）、皮架能用、教凡樣與皮手套、寬腰帶；
 *      老師傅：皮架費免；用完整獸皮做的皮件必為良品（生鞣除外）；教行旅皮囊（行囊）、商旅背簍、裘衣。
 *   3. 差事：供料（獸皮、完整獸皮、異獸皮）、訂製（交自己照版型做的指定皮件；「良品以上」單報酬與聲望加倍）。
 *   4. 自己做的皮件記上 eq.sign（f: 'pijiang'，一律落款）：洪爐會的同店上限（route.eqSell）照樣擋「同店買料做了賣回」。
 *
 * 存檔欄位：只用框架的 S.ident（功績計數 pj:hide）；成品 eq.sign = { f, mark, rid, day, mats }。
 */
'use strict';

(function () {
  const RT = window.SHL_ROUTE, G = window.SHL, D = window.SHL_DATA, TM = window.SHL_TIME, CR = window.SHL_CRAFT, CD = window.SHL_CRAFT_DATA;
  if (!RT || !G || !CR) return;
  const K = G._k, F = 'pijiang', SK = 'pi', SHOP = 'hy_leather';
  const tx = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] !== undefined ? v[k] : m));
  const r2 = (x) => Math.round(x * 100) / 100;
  const day = () => K.dayOf(K.S.t);
  const rank = () => RT.rankOf(F);

  const TAN = {
    tan: { give: ['hide', 3], get: ['leather_t', 1], hours: 1, fat: 3, xp: 4 }, // 硝皮（SPEC-FAC 4.2）；取值：1 小時、疲累 +3、製皮熟練 +4
    hideFeat: 12,                                                         // 取值：升皮匠要累計交 12 張皮
    order: { mult: 1.5, add: 4, rep: 2, qMul: 2 },                         // 訂製：同洪爐會
    sell: [1.10, 1.15, 1.20],
  };
  const PELT = ['hide', 'hide_fine', 'beast_hide', 'leather_t'];
  const sell = (m) => ({ kind: 'sell', key: 'pelt', items: PELT, at: [SHOP], mult: m });
  const FAN = ['v_leather', 'v_boots', 'v_belt', 'v_bag_cloth', 'v_belt_wide', 'v_gloves'], CORE = ['v_bag_travel', 'v_bag_trade', 'v_qiu'];

  D.ROUTES.pijiang = {
    faction: 'pijiang', slot: 'guild', short: '皮匠行',
    ranks: ['學徒', '皮匠', '老師傅'],
    gates: [
      { trial: { kind: 'supply', item: 'hide', n: 4 } },
      { rep: 12, feat: { id: 'pj_hide', label: '累計交 ' + TAN.hideFeat + ' 張皮（入門與供料差事交的都算）', count: { key: 'pj:hide', n: TAN.hideFeat } } },
      { rep: 36, days: 30, feat: { id: 'pj_blue', label: '親手做一件良品皮件交給行裡' } },
    ],
    entries: [SHOP],
    enemies: [],
    leave: { anytime: true, rejoin: 'trial' },
    expireRep: 0,
    perks: [
      [sell(TAN.sell[0])],
      [sell(TAN.sell[1]), { kind: 'skill', id: 'pj_tan' }, { kind: 'skill', id: 'pj_rack' }, { kind: 'recipe', sk: SK, ids: FAN, out: [] }],
      [sell(TAN.sell[2]), { kind: 'skill', id: 'pj_master' }, { kind: 'recipe', sk: SK, ids: CORE, out: [] }],
    ],
    jobs: [
      { kind: 'supply', item: 'hide', n: 3, min: 0, w: 3 },
      { kind: 'supply', item: 'hide_fine', n: 1, min: 0, w: 2 },
      { kind: 'supply', item: 'beast_hide', n: 1, min: 1, w: 1 },
      { kind: 'pj_order', item: 'leather', min: 1, w: 2 },
      { kind: 'pj_order', item: 'boots', min: 1, w: 1 },
      { kind: 'pj_order', item: 'gloves_lt', min: 1, w: 1 },
      { kind: 'pj_order', item: 'leather', q: 'blue', min: 1, w: 1 },
      { kind: 'pj_order', item: 'bag_travel', min: 2, w: 1 },
    ],
    buyers: { eq: [{ who: SHOP, stance: '正', mult: 1.0, tags: [] }, { who: 'px_quarter', stance: '正', mult: 1.2, tags: ['rep:dawn'], pending: '軍需帳收皮甲（之後）' }] },
    mark: { id: 'piyin', name: '皮印', unmarkedMult: 0.8 },
    rules: [],
  };

  const STR = {
    kind: { pj_order: '訂製' },
    skill: { pj_tan: '硝皮：獸皮 ×3 → 熟皮 ×1', pj_rack: '用皮匠鋪的皮架做皮件', pj_master: '皮架費免；用完整獸皮做的皮件必為良品' },
    orderTitle: '訂製{item}{q}', orderQ: '（良品以上）', orderLack: '還差：自己照版型做的{item}{q}。', notHere: '要到皮匠鋪交。',
    lock: '要皮匠行皮匠以上才能用皮架', lockNone: '要皮匠行皮匠以上才能用皮架（到皮匠鋪入會）',
    tan: { btn: '硝皮', note: '獸皮 {have}/3 → 熟皮・1 小時', lack: '獸皮不夠（{have}/3）。', full: '行囊放不下熟皮。', log: '硝了三張獸皮，得熟皮 ×1。' },
    blueBtn: '交良品', blueNote: '交出{name}', blueNone: '行囊裡沒有自己做的良品以上皮件。', blueLog: '把親手做的{name}交給皮匠行。',
    master: '老師傅的手藝',
  };
  Object.assign(D.ROUTE_STR.skill, STR.skill);
  Object.assign(D.ROUTE_STR.kind, STR.kind);
  D.ROUTE.TAN = TAN; D.ROUTE_STR.tan = STR;
  const LO = window.SHL_LORE;
  if (LO && LO.NPC && !LO.NPC.np_pijiang) LO.NPC.np_pijiang = { greet: ['皮拿來我看。', '鞣缸別碰。'], chat: ['生皮放三天就臭，硝過的放三年。三張生皮硝一張熟皮，少一張都不夠韌。', '完整的皮最難得，一刀剝下來不破。拿它做的東西，我閉著眼都做得出良品。', '異獸的皮是熱的，做成裘衣，冬天在獸徑上睡一夜也凍不死。'], bye: '皮別曬太陽。' };

  // ================= 共用：自己做的皮件 =================
  const GI = (q) => CD.GRADE_ORDER.indexOf(q || 'white');
  function ownEq(base, q) { return (K.S.pack || []).map((it, i) => ({ it, i })).filter(({ it }) => it && it.k === 'eq' && it.eq.sign && it.eq.sign.f === F && (!base || it.eq.base === base) && GI(it.eq.rarity) >= GI(q)); }
  function pickOwn(base, q, n) { return ownEq(base, q).sort((a, b) => GI(a.it.eq.rarity) - GI(b.it.eq.rarity)).slice(0, n); }
  function modPay(j, silver, rep) {
    const ctx = { f: j.f, job: j, kind: j.kind };
    return { silver: Math.max(0, Math.round(silver * TM.modMul('route.jobSilver', ctx))), rep: r2(rep * TM.modMul('route.jobRep', ctx)) };
  }

  // ================= 差事種類：訂製（同洪爐會的 hl_order） =================
  RT.jobKind('pj_order', {
    make: (tpl) => ({ q: tpl.q || null }),
    title: (j) => tx(STR.orderTitle, { item: D.BASES[j.item].name + (j.n > 1 ? ' ×' + j.n : ''), q: j.q ? STR.orderQ : '' }),
    pay: (j) => { const P = TAN.order, m = j.q ? P.qMul : 1; return modPay(j, (Math.round(D.BASES[j.item].val * 0.6 * j.n * P.mult) + P.add) * m, P.rep * m); },
    ready: (j) => {
      if (!RT.hereEntry(F)) return { ok: false, why: STR.notHere };
      return ownEq(j.item, j.q).length >= j.n ? { ok: true } : { ok: false, why: tx(STR.orderLack, { item: D.BASES[j.item].name, q: j.q ? STR.orderQ : '' }) };
    },
    consume: (j) => pickOwn(j.item, j.q, j.n).forEach(({ i }) => { K.S.pack[i] = null; }),
    onDone: (j) => RT.tally('order:' + F, j.n),
  });
  // 升皮匠的功績：累計交的皮（入門考驗 4 張＋供料差事）
  TM.on('route.join', (e) => { if (e && e.f === F) RT.tally('pj:hide', D.ROUTES[F].gates[0].trial.n); });
  TM.on('route.jobDone', (e) => { if (e && e.f === F && e.job.kind === 'supply' && PELT.includes(e.job.item)) RT.tally('pj:hide', e.job.n); });

  // ================= 皮架：階級限制、老師傅（皮件資料表的 hooks） =================
  const T = CR.K(SK);
  T.hooks.station = (o) => {
    if (o.src !== 'bld') return;
    const rk = rank();
    if (rk < 1) { o.ok = false; o.locked = true; o.why = rk < 0 ? STR.lockNone : STR.lock; return; }
    if (rk >= 2) o.fee = 0;
  };
  const out0 = T.hooks.output;
  T.hooks.output = (ctx) => {
    let master = false;
    if (rank() >= 2 && ctx.grade === 'white' && ctx.res.method !== 'sheng' && (ctx.input || []).some((x) => x.k === 'hide_fine')) { ctx.grade = 'blue'; master = true; }
    const O = out0(ctx), mats = {};
    (ctx.input || []).forEach((x) => { mats[x.k] = (mats[x.k] || 0) + x.n; });
    O.items.forEach((it) => { if (it.k === 'eq') it.eq.sign = { f: F, mark: true, rid: ctx.R ? ctx.R.id : null, day: day(), mats }; });
    if (master) O.tag = [O.tag, STR.master].filter(Boolean).join('・');
    return O;
  };

  // ================= 入口的專屬動作：硝皮、交良品 =================
  function tanCheck() {
    const [k, n] = TAN.tan.give, have = K.countItem(k);
    if (have < n) return { ok: false, why: tx(STR.tan.lack, { have }) };
    if (!K.canAdd({ k: TAN.tan.get[0], n: TAN.tan.get[1] })) return { ok: false, why: STR.tan.full };
    return { ok: true };
  }
  RT.action('pj_tan', {
    f: F, skill: 'pj_tan', where: 'entry',
    label: () => STR.tan.btn, note: () => tx(STR.tan.note, { have: K.countItem('hide') }),
    check: tanCheck,
    run: () => {
      const A = TAN.tan; K.removeItem(A.give[0], A.give[1]);
      K.passTime(A.hours, { fat: A.fat }); if (K.S.dead) return;
      K.addItem({ k: A.get[0], n: A.get[1] }); K.gainProf('zhipi', A.xp);
      RT.say(STR.tan.log, 'good');
    },
  });
  RT.action('pj_blue', {
    f: F, min: 1, where: 'entry',
    show: () => { const ft = RT.featTodo(F); return !!ft && ft.id === 'pj_blue'; },
    label: () => STR.blueBtn,
    note: () => { const o = pickOwn(null, 'blue', 1)[0]; return o ? tx(STR.blueNote, { name: o.it.eq.name }) : STR.blueNone; },
    check: () => (pickOwn(null, 'blue', 1).length ? { ok: true } : { ok: false, why: STR.blueNone }),
    run: () => { const o = pickOwn(null, 'blue', 1)[0]; K.S.pack[o.i] = null; RT.feat(F, 'pj_blue'); RT.say(tx(STR.blueLog, { name: o.it.eq.name }), 'good'); },
  });
  // 皮架列上的硝皮鈕（ui.js 的 leatherStrip 插入；皮匠以上才畫）
  function stripHtml() {
    if (!RT.hasSkill('pj_tan') || !RT.hereEntry(F)) return '';
    const c = tanCheck();
    return '<button class="btn gold' + (c.ok ? '' : ' dis') + '" ' + (c.ok ? '' : 'disabled ') + 'data-a="route" data-v="act:pj_tan" data-testid="btn-tan" title="' + (c.ok ? '獸皮 ×3 → 熟皮 ×1，1 小時' : c.why) + '" style="left:136px;top:76px;width:180px;height:32px;">硝皮（獸皮 ' + K.countItem('hide') + '/3）</button>';
  }

  RT.leather = { TAN, ownEq, stripHtml, tanCheck };
})();
