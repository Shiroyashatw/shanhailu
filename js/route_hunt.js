/* 《山海錄》山獵盟（DEV-HUNT；依據 docs/specs/SPEC-FAC.md 4.1、4.1b、第 1 節；SPEC-ROUTE.md 3.8）
 * 照 js/route_forge.js 的做法：資料、字串、規則都在這一檔；只用 js/route.js 的公開接口（jobKind、action、rankOf、hereEntry、
 * tally、tallyOf、feat、gainRep、myJobs、say）。戰鬥只聽 game.js 的兩個事件：combat.start（開場）、combat.win（勝利、可往戰利品加東西）。
 *
 * 做的事：
 *   1. 入會（交獸皮 ×4）、三階（跟獵 → 獵手 → 老獵）與升階條件；入口＝枯骨獸徑旁的獵棚（獵頭）、破曉營軍需帳（代收皮料、代轉差事）。
 *   2. 各階在兩個入口的收購加成：獸皮、完整獸皮、生肉 +10／15／20%；老獵的異獸內丹 +25%。
 *   3. 差事：供料（獸皮、生肉、完整獸皮）、獵殺（狼、山豬；接單後獵到的才算）、指定獵物（獸跡：一頭野獸、一個地點、期限內）、異獸獵單（老獵）。
 *   4. 專屬玩法（4.1b）：
 *      設陷（獵手）：在有獸跡的野外花 1 小時、耗捕獸夾 ×1 布陷；該地下一場狩獵戰，敵人開場失衡（e.stag）。
 *      留陷（老獵）：留一副陷阱過夜，隔天起回來收生肉 ×1、獸皮 ×1；超過 2 日沒收就被別的東西吃掉（夾子也沒了）。
 *      追獵（獵手）：手上有獸跡、人在那個地點時，花 1 小時用追蹤熟練擲一次；成功就開戰且先手，失敗可再試。
 *      異獸：老獵的異獸獵單出赤鬃異豬；山獵盟獵手以上獵到異獸一定取得內丹（盟裡教的取丹手法）。異獸一律多掉一張異獸皮（皮件材料）。
 *   5. 老獵：追蹤、剝皮熟練成長 +25%（game.js 的 prof.gain 修正器）；在獵棚問得到下一次獸潮幾天後到（獸潮前的預警）。
 *   暗路（活捉、活獸、賣內丹與獸跡、盟規、記仇；SPEC-DARK 4.3、5.3）在 js/dark_hunt.js（DEV-DARK-d）；這一檔只放買主表與盟規的資料。
 *
 * 存檔欄位：S.ident.x.shanlie = { traps: { 地點: 布陷日 }, keep: { 地點: 留陷日 } }（第一次設陷才建立）；獸跡差事 j.loc、j.enemy、j.killed。
 */
'use strict';

(function () {
  const RT = window.SHL_ROUTE, G = window.SHL, D = window.SHL_DATA, TM = window.SHL_TIME;
  if (!RT || !G) return;
  const K = G._k, F = 'shanlie', HUT = 'liepeng_0', QM = 'px_quarter';
  const tx = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] !== undefined ? v[k] : m));
  const r2 = (x) => Math.round(x * 100) / 100;
  const day = () => K.dayOf(K.S.t);
  const rank = () => RT.rankOf(F);

  // ================= 數字（全部是初值；規格沒給的標「取值」） =================
  const HUNT = {
    sell: [1.10, 1.15, 1.20], core: 1.25,              // 各階收購加成；老獵內丹 +25%
    trap: { hours: 1, fat: 3, xp: 3 },                  // 設陷：1 小時；取值：疲累 +3（同追蹤）、追蹤熟練 +3
    keep: { after: 1, life: 2, hours: 0.5, gain: [['meat', 1], ['hide', 1]] }, // 留陷：隔天起能收；超過 2 日沒收就沒了；取值：收陷半小時
    track: { hours: 1, fat: 3, a: 0.4, k: 0.01, hi: 0.9, xp: 5 }, // 追獵：取值：成功率 clamp(0.4 + 追蹤 × 0.01, 0.4, 0.9)，每次 1 小時
    kill: { silver: 20, rep: 2 },                       // 獵殺：照外勤（SPEC-FAC 第 1 節：銀 20、聲望 +2）
    mark: { silver: 20, rep: 2 },                       // 指定獵物：照外勤
    rare: { silver: 20, rep: 3, enemy: 'redboar' },     // 取值：異獸獵單銀 20（照外勤；值錢的是一定取得的內丹）、聲望 +3（同「該行會解鎖的」+3）
    grow: 1.25,                                         // 老獵：追蹤、剝皮熟練成長 +25%
  };
  const SELL_ITEMS = ['hide', 'hide_fine', 'meat'];
  const at = [HUT, QM];
  const sell = (m) => ({ kind: 'sell', key: 'pelt', items: SELL_ITEMS, at, mult: m });

  // ================= 身分資料（D.ROUTES.shanlie；格式見 js/route_data.js 檔頭） =================
  D.ROUTES.shanlie = {
    faction: 'shanlie', slot: 'guild', short: '山獵盟',
    ranks: ['跟獵', '獵手', '老獵'],
    gates: [
      { trial: { kind: 'supply', item: 'hide', n: 4 } },
      { rep: 12, feat: { id: 'sl_boar', label: '獵一頭山豬並帶回完整獸皮 ×1', give: { hide_fine: 1 }, count: { key: 'kill:boar', n: 1 } } },
      { rep: 36, days: 30, feat: { id: 'sl_core', label: '帶回異獸內丹 ×1', give: { beast_core: 1 } } },
    ],
    entries: [HUT, QM],
    enemies: ['heshou'], // 合獸門：死敵（入了就不能入合獸門；合獸門這一包不做，只留欄位）
    leave: { anytime: true, rejoin: 'trial' },
    expireRep: 0,
    perks: [
      [sell(HUNT.sell[0])],
      [sell(HUNT.sell[1]), { kind: 'skill', id: 'sl_trap' }, { kind: 'skill', id: 'sl_track' }],
      [sell(HUNT.sell[2]), { kind: 'sell', key: 'core', items: ['beast_core'], at, mult: HUNT.core }, { kind: 'skill', id: 'sl_keep' }, { kind: 'skill', id: 'sl_grow' }, { kind: 'skill', id: 'sl_warn' }],
    ],
    jobs: [
      // 取值：供料量照委託板收集單的量級（獸皮 3、生肉 3、完整獸皮 1）
      { kind: 'supply', item: 'hide', n: 3, min: 0, w: 3 },
      { kind: 'supply', item: 'meat', n: 3, min: 0, w: 2 },
      { kind: 'supply', item: 'hide_fine', n: 1, min: 0, w: 1 },
      { kind: 'sl_kill', enemy: 'wolf', n: 2, min: 0, w: 2 },
      { kind: 'sl_kill', enemy: 'boar', n: 1, min: 0, w: 2 },
      // 獸跡（指定獵物、異獸獵單）只在獵棚接（4.1b「在獵棚接獸跡」）
      { kind: 'sl_mark', min: 1, w: 3, at: [HUT] },
      { kind: 'sl_mark', rare: true, min: 2, w: 2, at: [HUT] },
    ],
    // 買主表（3.9）：帶 at 的是黑買主，js/dark.js 併進登記表（SPEC-DARK 4.3，DEV-DARK-d）；霧客（飲霧宗）歸 SPEC-EVIL
    buyers: {
      hide: [{ who: HUT, stance: '正', mult: 1.0, tags: [] }, { who: QM, stance: '正', mult: 1.0, tags: ['rep:dawn'] }, { who: 'hy_leather', stance: '正', mult: 1.0, tags: ['rep:pijiang'] }],
      beast_core: [{ who: 'duyin', stance: '正', mult: 1.0, tags: [] },
        { id: 'jihun:core', who: 'jihun', at: 'houxiang_2', stance: '黑', mult: 1.5, base: 'duyin', cap: 1, deed: 'aid_jiuyou', rule: [F, 'sl_core'], eye: 0.10, flow: 'core' }, // 55 × 1.5 ＝ 82；不犯盟規，被檢舉扣聲望（sl_core）
        { who: 'yinwu', stance: '黑', mult: 1.5, tags: ['karma:mid_evil'], pending: 'SPEC-EVIL' }],
      // 籠中獸：活獸價＝平常的戰利品價值 × 2.5（灰髯狼 36、山豬 54、赤鬃異豬 160）
      live: [{ id: 'xunshou:live', who: 'xunshou', at: 'xunshou_0', stance: '黑', items: ['live_wolf', 'live_boar', 'live_redboar'], price: { live_wolf: 36, live_boar: 54, live_redboar: 160 }, cap: 2, deed: 'sell_live', rule: [F, 'sl_live'], eye: 0.15, flow: 'live' }],
      // 獸跡（手上還沒做完的 sl_mark 差事）：不是物品，在黑攤的「動靜」裡賣（js/dark_hunt.js），所以不帶 at
      mark: [{ id: 'heitan:track', who: 'duanlu', bid: 'heitan_0', stance: '黑', price: 15, cap: 1, deed: 'sell_track', rule: [F, 'sl_poach'], eye: 0.20 }],
    },
    mark: null,
    // 除名的後果：記仇（js/dark.js 記 S.dark.grudge；獵棚不收不賣、獸徑遇獵手在 js/dark_hunt.js）；不用 refuseAt：入口含破曉軍需帳，規格只說獵棚
    rules: [
      { id: 'sl_live', text: '不得賣活獸給合獸門', punish: { expel: true, grudge: true }, deed: null },
      { id: 'sl_poach', text: '不得在盟的獵場替外人捕獸', punish: { expel: true, grudge: true }, deed: null },
      { id: 'sl_core', text: '把內丹賣給邪派', punish: { expel: false, rep: -3 }, deed: null, quiet: true }, // 不是盟規：被檢舉時聲望 −3（SPEC-DARK 4.3）
    ],
  };

  // ================= 字串 =================
  const STR = {
    kind: { sl_kill: '獵殺', sl_mark: '獸跡' },
    skill: { sl_trap: '設陷：在有獸跡的野外布陷（耗捕獸夾），下一場狩獵戰敵人開場失衡', sl_track: '追獵：接獸跡，到場用追蹤擲一次，成功就先手開戰', sl_keep: '留陷：陷阱留過夜，隔天收生肉與獸皮', sl_grow: '追蹤、剝皮熟練成長 +25%', sl_warn: '在獵棚問得到下一次獸潮的日子' },
    killTitle: '獵殺{name} ×{n}', killLack: '還差：獵到{name} {have}/{n}（接單後獵到的才算）。',
    markTitle: '獸跡：{name}・{loc}', rareTag: '（異獸）', markLack: '還沒獵到：到{loc}追獵{name}。',
    notHere: '要到山獵盟的入口交（獵棚或破曉營軍需帳）。',
    trap: { btn: '設陷', note: '1 小時・捕獸夾 {n}', tip: '在這裡的獸徑上布陷（耗捕獸夾 ×1）：這裡的下一場狩獵戰，野獸開場站不穩。', noTrack: '這裡沒有獸跡，布了也白布。', set: '這裡已經布了陷阱。', none: '身上沒有捕獸夾（獵棚有賣，洪爐會也打得出來）。', log: '在{loc}的獸徑上布好陷阱。這裡的下一場狩獵戰，野獸一開場就站不穩。', hit: '野獸一腳踩進你布的陷阱，站不穩了。' },
    keep: { btn: '留陷', note: '1 小時・隔天來收', tip: '老獵的手法：留一副陷阱過夜（耗捕獸夾 ×1），隔天起回來收生肉與獸皮；超過 2 日沒收就被別的東西吃掉。', set: '這裡已經留了一副陷阱（第 {d} 日布的）。', log: '在{loc}留下一副陷阱過夜。明天起回來收，最晚第 {last} 日。', take: '收陷', takeNote: '收生肉與獸皮', early: '剛布下，要隔天才有東西。', got: '收了{loc}的陷阱：{items}。', lost: '{loc}留的陷阱太久沒收，獵物被別的東西吃掉了，夾子也拖走了。' },
    track: { btn: '追獵', note: '{name}・1 小時・{pct}%', tip: '循著獸跡追（每次 1 小時，用追蹤熟練擲一次）；成功就搶在牠發覺前動手（先手）。', hit: '循著獸跡找到了{name}，搶在牠發覺前動手。', miss: '獸跡在亂石間斷了。再找一次要 1 小時。', done: '獸跡上的{name}已經獵到了，回去交差。' },
    warn: { btn: '問獸情', note: '獸潮預警', on: '獵頭說：獸潮正在{town}。', next: '獵頭說：照獸徑上的動靜，下一波獸潮大概 {n} 天後。' },
    killed: '獵到了獸跡上的{name}。', core: '照盟裡教的手法取出了內丹。',
  };
  Object.assign(D.ROUTE_STR.skill, STR.skill);
  Object.assign(D.ROUTE_STR.kind, STR.kind);
  D.ROUTE.HUNT = HUNT;
  D.ROUTE_STR.hunt = STR;
  const LO = window.SHL_LORE;
  if (LO && LO.NPC && !LO.NPC.np_lietou) LO.NPC.np_lietou = { greet: ['皮放架上。', '又是你。'], chat: ['狼跡看爪，豬跡看泥。分不出來的，回去再跟三年。', '下夾子要下在獸道的彎口，牠轉彎時不看腳下。', '異獸的內丹要趁熱取，涼了就碎。盟裡的人才教這一手。'], bye: '別往紅霧那邊追。' };

  // ================= 存檔欄位：讀用預設、寫才建立 =================
  function X(write) {
    const s = K.S, id = (s && s.ident) || null;
    if (!write) return (id && id.x && id.x[F]) || { traps: {}, keep: {} };
    RT.ensure(); if (!s.ident.x[F]) s.ident.x[F] = { traps: {}, keep: {} };
    return s.ident.x[F];
  }
  const hasTrack = (loc) => { const W = D.WILDS[loc]; return !!(W && W.points.some((p) => p.kind === 'track')); };
  const inWild = () => K.S.scene === 'wild';
  const enemyName = (e) => D.ENEMIES[e].name;
  function modPay(j, silver, rep) {
    const ctx = { f: j.f, job: j, kind: j.kind };
    return { silver: Math.max(0, Math.round(silver * TM.modMul('route.jobSilver', ctx))), rep: r2(rep * TM.modMul('route.jobRep', ctx)) };
  }
  // 獸跡的地點：有這種野獸獸跡的野外（不含要探查才出現的）；異獸照山豬的獵場
  function markLocs(enemy, t) {
    const want = enemy === HUNT.rare.enemy ? 'boar' : enemy, SE = window.SHL_SEASON;
    const tk = (K.S && K.S.dark && K.S.dark.flow.track) || {}, d = t === undefined ? (K.S ? day() : 0) : K.dayOf(t); // DEV-DARK-d：賣過獸跡的地點 3 日內不出獸跡差事
    return Object.keys(D.WILDS).filter((id) => D.NODES[id] && !D.NODES[id].hidden && !(tk[id] >= d) && D.WILDS[id].points.some((p) => p.kind === 'track' && p.enemy === want && (t === undefined || !SE || SE.capOf(p, id, t) > 0))).sort();
  }

  // ================= 差事種類 =================
  // 獵殺：接單後獵到 n 頭（功績計數 kill:<敵人>）
  RT.jobKind('sl_kill', {
    make: (tpl) => ({ enemy: tpl.enemy }),
    title: (j) => tx(STR.killTitle, { name: enemyName(j.enemy), n: j.n }),
    pay: (j) => modPay(j, HUNT.kill.silver, HUNT.kill.rep),
    onTake: (j) => { j.base = RT.tallyOf('kill:' + j.enemy); return null; },
    ready: (j) => {
      const have = RT.tallyOf('kill:' + j.enemy) - (j.base || 0);
      if (have < j.n) return { ok: false, why: tx(STR.killLack, { name: enemyName(j.enemy), have, n: j.n }) };
      return RT.hereEntry(F) ? { ok: true } : { ok: false, why: STR.notHere };
    },
    consume: () => {},
  });
  // 獸跡：一頭特定野獸、一個地點、期限內（差事期限）；到場用「追獵」找到牠，獵到了回入口交
  RT.jobKind('sl_mark', {
    make: (tpl, f, e, d, u) => {
      const t = (d - 1) * 1440 + 480, has = (en) => markLocs(en, t).length > 0; // DEV-SEASON 6.3：只挑當季有跡的獵物（冬天沒有豬跡，一律是狼）
      const enemy = tpl.rare ? HUNT.rare.enemy : (u < 0.6 || !has('boar')) && has('wolf') ? 'wolf' : 'boar';
      const locs = markLocs(enemy, t); if (!locs.length) return null;
      return { enemy, loc: locs[Math.floor(((u * 9973) % 1) * locs.length)], rare: !!tpl.rare };
    },
    title: (j) => tx(STR.markTitle, { name: enemyName(j.enemy), loc: D.NODES[j.loc].name }) + (j.rare ? STR.rareTag : ''),
    pay: (j) => (j.rare ? modPay(j, HUNT.rare.silver, HUNT.rare.rep) : modPay(j, HUNT.mark.silver, HUNT.mark.rep)),
    ready: (j) => (!j.killed ? { ok: false, why: tx(STR.markLack, { loc: D.NODES[j.loc].name, name: enemyName(j.enemy) }) } : RT.hereEntry(F) ? { ok: true } : { ok: false, why: STR.notHere }),
    consume: () => {},
  });

  // ================= 專屬動作（野外） =================
  const trapCheck = () => {
    const loc = K.S.loc;
    if (!inWild() || !hasTrack(loc)) return { ok: false, why: STR.trap.noTrack };
    if (K.countItem('trap') < 1) return { ok: false, why: STR.trap.none };
    return { ok: true };
  };
  RT.action('sl_trap', {
    f: F, skill: 'sl_trap', where: 'wild',
    show: () => hasTrack(K.S.loc),
    label: () => STR.trap.btn, note: () => tx(STR.trap.note, { n: K.countItem('trap') }), tip: () => STR.trap.tip,
    check: () => (X().traps[K.S.loc] !== undefined ? { ok: false, why: STR.trap.set } : trapCheck()),
    run: () => {
      const loc = K.S.loc; K.removeItem('trap', 1);
      K.passTime(HUNT.trap.hours, { fat: HUNT.trap.fat }); if (K.S.dead) return;
      X(true).traps[loc] = day(); K.gainProf('zong', HUNT.trap.xp);
      RT.say(tx(STR.trap.log, { loc: D.NODES[loc].name }), 'good');
    },
  });
  RT.action('sl_keep', {
    f: F, skill: 'sl_keep', where: 'wild',
    show: () => hasTrack(K.S.loc) && X().keep[K.S.loc] === undefined,
    label: () => STR.keep.btn, note: () => STR.keep.note, tip: () => STR.keep.tip,
    check: trapCheck,
    run: () => {
      const loc = K.S.loc; K.removeItem('trap', 1);
      K.passTime(HUNT.trap.hours, { fat: HUNT.trap.fat }); if (K.S.dead) return;
      X(true).keep[loc] = day(); K.gainProf('zong', HUNT.trap.xp);
      RT.say(tx(STR.keep.log, { loc: D.NODES[loc].name, last: day() + HUNT.keep.life }), 'good');
    },
  });
  // 收陷：留陷的人才看得到（老獵才留得了，所以不另限階）
  RT.action('sl_take', {
    f: F, min: 0, where: 'wild',
    show: () => X().keep[K.S.loc] !== undefined,
    label: () => STR.keep.take, note: () => STR.keep.takeNote,
    check: () => (day() - X().keep[K.S.loc] < HUNT.keep.after ? { ok: false, why: STR.keep.early } : { ok: true }),
    run: () => {
      const loc = K.S.loc, x = X(true);
      K.passTime(HUNT.keep.hours, { fat: 1 }); if (K.S.dead) return;
      delete x.keep[loc];
      HUNT.keep.gain.forEach(([k, n]) => K.addItem({ k, n }));
      RT.say(tx(STR.keep.got, { loc: D.NODES[loc].name, items: HUNT.keep.gain.map(([k, n]) => D.ITEMS[k].name + ' ×' + n).join('、') }), 'good');
    },
  });
  // 追獵：手上的獸跡在這裡（還沒獵到）
  function markHere() { return inWild() ? RT.myJobs(F).find((j) => j.kind === 'sl_mark' && !j.killed && j.loc === K.S.loc) || null : null; }
  function pTrack() { const A = HUNT.track; return Math.max(A.a, Math.min(A.hi, A.a + A.k * K.profLv('zong'))); }
  RT.action('sl_track', {
    f: F, skill: 'sl_track', where: 'wild',
    show: () => !!markHere(),
    label: () => STR.track.btn,
    note: () => { const j = markHere(); return j ? tx(STR.track.note, { name: enemyName(j.enemy), pct: Math.round(pTrack() * 100) }) : ''; },
    tip: () => STR.track.tip,
    check: () => (markHere() ? { ok: true } : { ok: false, why: '' }),
    run: () => {
      const j = markHere(), A = HUNT.track;
      K.passTime(A.hours, { fat: A.fat }); if (K.S.dead) return;
      K.gainProf('zong', A.xp, D.ENEMIES[j.enemy].lv);
      if (K.rnd() < pTrack()) { K.log(tx(STR.track.hit, { name: enemyName(j.enemy) }), 'good'); K.startCombat([j.enemy], { type: 'hunt', node: K.S.loc, hm: j.id }, { stun: 1 }); }
      else RT.say(STR.track.miss, 'bad');
    },
  });
  // 老獵：獸潮前的預警（在入口問獵頭）
  RT.action('sl_warn', {
    f: F, skill: 'sl_warn', where: 'entry',
    label: () => STR.warn.btn, note: () => STR.warn.note,
    run: () => { const W = K.S.world, d = day(); RT.say(W.tide && d >= W.tide.start && d <= W.tide.end ? tx(STR.warn.on, { town: D.NODES[W.tide.town].name }) : tx(STR.warn.next, { n: Math.max(1, W.next - d) })); },
  });

  // ================= 戰鬥：設陷（開場失衡）、獵殺計數、獸跡、異獸 =================
  TM.on('combat.start', (e) => {
    const ctx = e && e.ctx; if (!ctx || ctx.type !== 'hunt' || !ctx.node) return;
    const x = K.S.ident && K.S.ident.x && K.S.ident.x[F]; if (!x || x.traps[ctx.node] === undefined) return;
    delete x.traps[ctx.node];
    e.enemies.forEach((en) => { en.stag = Math.max(en.stag || 0, 1); en.charged = false; });
    K.log(STR.trap.hit, 'good');
  });
  TM.on('combat.win', (e) => {
    (e.enemies || []).forEach((en) => {
      const E = D.ENEMIES[en.id]; if (!E || !E.beast || en.caught) return; // DEV-DARK-d：活捉的不算殺、不取丹
      if (E.rare && D.ITEMS.beast_hide) e.gains.push({ k: 'beast_hide', n: 1, q: 'blue' }); // 異獸皮（SPEC-CRAFT-2 第 3 節；不擲骰）
      if (rank() < 0) return;
      RT.tally('kill:' + en.id);
      if (E.rare && rank() >= 1 && !e.gains.some((g) => g.k === 'beast_core')) { e.gains.push({ k: 'beast_core', n: 1 }); K.log(STR.core, 'good'); }
    });
    const hm = e.ctx && e.ctx.hm, j = hm && RT.myJobs(F).find((x) => x.id === hm);
    if (j && (e.enemies || []).some((x) => !x.caught)) { j.killed = true; K.log(tx(STR.killed, { name: enemyName(j.enemy) }), 'good'); }
  });
  // 老獵：追蹤、剝皮熟練成長 +25%
  TM.mod('prof.gain', (c) => ((c.id === 'zong' || c.id === 'bo') && K.S && K.S.ident && RT.hasSkill('sl_grow') ? HUNT.grow : 1));

  // ================= 每日 00:00：留陷超過 2 日沒收就沒了 =================
  TM.on('time.newDay', (e) => {
    const s = K.S, x = s && s.ident && s.ident.x && s.ident.x[F]; if (!x) return;
    Object.keys(x.keep).forEach((loc) => { if (e.day - x.keep[loc] > HUNT.keep.life) { delete x.keep[loc]; K.log(tx(STR.keep.lost, { loc: D.NODES[loc].name }), 'bad'); } });
  });

  RT.hunt = { HUNT, X, markLocs, markHere, pTrack, hasTrack };
})();
