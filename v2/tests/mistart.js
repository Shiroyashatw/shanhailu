// V2-KD：霧派禁術（研讀、按兩次、三招的效果與代價、白髮與手、角色面板、妖術、比武判輸、說破、老死）、凝神丸與通靈、異獸皮、節慶聲望、冬天老人病故。
// 用法：node v2/tests/mistart.js [截圖資料夾]
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const shots = process.argv[2];
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForFunction(() => typeof S !== 'undefined' && S && P);
  const shot = async (name, ms) => { if (shots) { await p.waitForTimeout(ms === undefined ? 400 : ms); await p.screenshot({ path: path.join(shots, name) }); } };
  const ev = (fn, a) => p.evaluate(fn, a);
  const fail = [], out = {};
  const ok = (c, m) => { if (!c) fail.push(m); };

  // 共用：野外空地、叫一隻敵人、把「舉起來」的時間往前撥（略過停一下）
  await ev(() => {
    newGame(); closePanel();
    window.T_free = (x, y) => passMon(x, y) && !OB[K(x, y)] && !entAt(x, y);
    window.T_spot = () => { for (const e of S.ents) if (e.k === 'mon') e.dead = 1; for (let y = 60; y < MH - 3; y++) for (let x = 3; x < 40; x++) if ([[0, 0], [1, 0], [-1, 0], [2, 0], [3, 0], [0, 1], [0, -1]].every(([dx, dy]) => T_free(x + dx, y + dy))) { P.x = x; P.y = y; return; } };
    window.T_foe = (id, dx, dy) => { const e = spawnFoe(id, P.x + dx, P.y + (dy || 0)); e.bar = 0; e.guard = 0; e.aw = 1; return e; };
    window.T_slot = (id) => barSlots().findIndex(s => s.k === 'spell' && s.id === id);
    window.T_wait = () => { if (P._wuArm) P._wuArm.t -= 2000; };
    T_spot();
  });

  // 1. 研讀霧經殘頁：侵蝕不到 10 看不懂；看得懂時代價寫出來，按兩次（中間停一下）才學
  let r = await ev(() => {
    const o = {};
    addItem('page_wufen', 1); P.corrupt = 5; useItem(P.inv.findIndex(i => i.id === 'page_wufen'));
    o.cant = !knows('wufen') && countItem('page_wufen') === 1 && !PANEL;
    P.corrupt = 12; useItem(P.inv.findIndex(i => i.id === 'page_wufen'));
    o.ask = !!document.querySelector('[data-testid="wu-ask"]'); o.price = document.querySelector('[data-testid="wu-ask"]').textContent.includes('十歲') || document.querySelector('[data-testid="wu-ask"]').textContent.includes('10');
    PANEL.on.go.call(PANEL); PANEL.on.go.call(PANEL); o.wait = PANEL.msg; renderPanel();
    return o;
  });
  out.read = r; ok(r.cant, '侵蝕 5 不該看得懂殘頁'); ok(r.ask && r.price, '研讀時沒寫代價'); ok(r.wait, '按太快沒說要停一下');
  await shot('wu_read.png');
  r = await ev(() => { PANEL.armed -= 2000; PANEL.on.go.call(PANEL); return { k: knows('wufen'), bar: T_slot('wufen') >= 0, page: countItem('page_wufen') }; });
  out.learn = r; ok(r.k && r.bar && !r.page, '停一下再按沒學會霧焚：' + JSON.stringify(r));

  // 2. 霧焚：打鬥中才能放、第一下舉起來（確認卡）、停一下再按才放；全場挨打流血、老 10 歲、白髮
  r = await ev(() => {
    const o = {}; P.spells.push('duanwu', 'huanhun'); for (const id of ['duanwu', 'huanhun']) if (T_slot(id) < 0) barToggle('sp:' + id);
    o.noFight = wuWhy('wufen'); P.hp = maxHp();
    const a = T_foe('wolf', 3), c = T_foe('wolf', 2, 1); T_foe('boar', -3).hp = 999; window.T_ab = [a, c]; o.hp0 = [a.hp, c.hp]; o.age0 = wuAge(); o.c0 = P.corrupt; o.hair0 = plook().hair;
    o.first = useSlot(T_slot('wufen')); o.armed = !!P._wuArm; o.card = !document.getElementById('wuask').hidden && document.getElementById('wuask').textContent.includes('歲');
    o.same = [a.hp, c.hp].join() === o.hp0.join(); UI.refresh();
    return o;
  });
  out.fen1 = r; ok(r.noFight.includes('打鬥'), '沒打鬥也能放霧焚'); ok(r.first === 'done' && r.armed && r.card && r.same, '第一下沒有只舉起來、或沒出確認卡：' + JSON.stringify(r));
  await shot('wu_confirm.png', 300);
  r = await ev(() => {
    const o = {}, [a, c] = T_ab;
    useSlot(T_slot('wufen')); o.tooFast = !!P._wuArm && a.hp === a.mhp;
    T_wait(); useSlot(T_slot('wufen'));
    o.hit = [a, c].every(e => e.hp < e.mhp || e.dead); o.bleed = [a, c].some(e => e.bleed > 0 || e.dead);
    o.age = wuAge(); o.add = P.ageAdd; o.c = P.corrupt; o.hair = plook().hair; o.again = wuWhy('wufen'); o.fx = WU_FX.length;
    o.log = S.log.slice(-12).map(l => l.t || l[0] || l).join('|'); UI.refresh();
    return o;
  });
  out.fen2 = r; ok(r.tooFast, '按太快就放出去了'); ok(r.hit && r.bleed, '霧焚沒打到全場或沒流血'); ok(r.add === 10 && r.c === 16, '霧焚代價不對（老 10 歲、侵蝕 +4）：' + [r.add, r.c]);
  ok(r.hair !== '#5a3a28', '老了頭髮沒白'); ok(r.again.includes('一場'), '一場能放兩次霧焚'); ok(r.fx > 0, '霧焚沒有畫面');
  ok(/老了|歲/.test(r.log), '日誌沒寫年紀的代價：' + r.log);
  await shot('wu_fen.png', 600);

  // 3. 斷霧掌：貼身才打得到；第 1、2 次左手發黑、抬不起，第 3 次左手廢（副手掉下來），第 6 次右手也廢：只能踢
  r = await ev(() => {
    const o = {}; for (const e of S.ents) if (e.k === 'mon') e.dead = 1; P._wuUsed = null; P.hp = maxHp();
    addItem('saber', 1); equip('saber'); o.main = P.eq.main;
    const far = T_foe('wolf', 3); o.far = wuWhy('duanwu'); far.dead = 1;
    o.hands = [];
    for (let i = 1; i <= 6; i++) {
      P._wuUsed = null; P.corrupt = 15; const e = T_foe('boar', 1); e.hp = e.mhp = 500;
      useSlot(T_slot('duanwu')); T_wait(); useSlot(T_slot('duanwu'));
      o.hands.push([wuHandState('left'), wuHandState('right'), e.hp < 500, e.bar < 0 || !!e.stag]); e.dead = 1;
      if (i === 2) { o.look2 = [plook().hl, plook().hr]; }
    }
    o.noHands = wuMods().noHands; o.mainAfter = P.eq.main; o.kick = weaponDmg(); o.equip = equip('saber');
    o.why = wuWhy('duanwu'); o.look = [plook().hl, plook().hr];
    return o;
  });
  out.zhang = r; ok(r.far.includes('貼身'), '斷霧掌隔三格也能打');
  ok(JSON.stringify(r.hands.map(h => h.slice(0, 2))) === '[[1,0],[2,0],[3,0],[3,1],[3,2],[3,3]]', '手的代價順序不對：' + JSON.stringify(r.hands));
  ok(r.hands.every(h => h[2]), '斷霧掌沒打到'); ok(r.noHands && !r.mainAfter && r.equip === false, '兩手廢了還拿得了兵器');
  ok(r.kick[1] <= 6, '兩手廢了普攻沒改成踢：' + r.kick); ok(r.why.includes('廢'), '兩手廢了還能打斷霧掌');
  await ev(() => { for (const e of S.ents) if (e.k === 'mon') e.dead = 1; P._wuUsed = null; P.corrupt = 15; P.hands = 0; P.forbid.hand.right = false; P.forbid.uses.duanwu = 2; wuLook(); const e = T_foe('boar', 1); e.hp = e.mhp = 500; useSlot(T_slot('duanwu')); T_wait(); useSlot(T_slot('duanwu')); e.dead = 1; UI.refresh(); });
  await shot('wu_zhang.png', 650);

  // 4. 還魂霧：生命四分之一以下才能用；補滿、止血；生命上限 −8、失味（嚐不出藥材）
  r = await ev(() => {
    const o = {}; P._wuUsed = null; P.corrupt = 15; T_foe('wolf', 2);
    P.hp = maxHp(); o.high = wuWhy('huanhun');
    const m0 = maxHp(); P.hp = 3; P.bleed = 3;
    useSlot(T_slot('huanhun')); T_wait(); useSlot(T_slot('huanhun'));
    o.hp = P.hp; o.max = maxHp(); o.m0 = m0; o.fmax = P.forbid.maxhp; o.bleed = P.bleed; o.taste = P.forbid.tasteless;
    addItem('vine_du', 1); o.tasteBlocked = craftTaste('vine_du') === false; o.fx = WU_FX.some(f => f.id === 'huanhun');
    UI.refresh(); return o;
  });
  out.hun = r; ok(r.high.includes('25%'), '生命滿的時候也能用還魂霧'); ok(r.hp === r.max && r.fmax === -8 && !r.bleed, '還魂霧沒補滿或代價不對：' + JSON.stringify(r));
  ok(r.taste && r.tasteBlocked, '失味了還嚐得出藥材'); ok(r.fx, '還魂霧沒有畫面');
  await shot('wu_hun.png', 600);

  // 白髮與手：人物圖放大對照（左：開局的樣子；中：左手廢、右手發黑；右：兩手都廢）
  r = await ev(() => {
    const L0 = Object.assign({}, PLOOK); delete L0.hl; delete L0.hr;
    const looks = [L0, Object.assign({}, L0, { hair: WU_HAIR, hl: 3, hr: 1 }), Object.assign({}, L0, { hair: WU_HAIR, hl: 3, hr: 3 })];
    const d = document.createElement('div'); d.id = 't_hands'; d.style.cssText = 'position:fixed;left:240px;top:200px;z-index:99;background:#20303a;padding:20px;display:flex;gap:30px;border:2px solid #f2d27a';
    for (const L of looks) { const c = document.createElement('canvas'); c.width = c.height = 192; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(charSprite(L), 0, 0, 192, 192); d.appendChild(c); }
    document.body.appendChild(d); return [plook().hl, plook().hr];
  });
  out.look = r; ok(r[0] === 3, '左手廢了人物圖沒變：' + r);
  await shot('wu_hands.png', 100);
  await ev(() => document.getElementById('t_hands').remove());
  // 5. 角色面板：年紀、白髮、手、生命上限、失味
  r = await ev(() => { for (const e of S.ents) if (e.k === 'mon') e.dead = 1; P.forbid.hand.right = true; wuLook(); charPanel(); const el = document.querySelector('[data-testid="wu-char"]'); return el && el.textContent; });
  out.char = r; ok(r && r.includes('白') && r.includes('兩手都廢') && r.includes('失味') && r.includes('上限'), '角色面板沒列出痕跡：' + r);
  await shot('wu_char.png');
  await ev(() => closePanel());

  // 6. 妖術：鎮上有人看見，善惡 −2、通緝 +8
  r = await ev(() => {
    const o = {}, ws = S.ents.filter(e => !e.dead && e.k === 'npc' && e.st !== 's' && !DEF[e.def].guard && !DEF[e.def].fence && inTown(e.x, e.y));
    let at = null;
    for (const w of ws) { for (let dy = -3; dy <= 3 && !at; dy++) for (let dx = -3; dx <= 3 && !at; dx++) { const x = w.x + dx, y = w.y + dy; if (mdist(w, { x, y }) >= 2 && passable(x, y) && !entAt(x, y) && passable(x + 1, y) && !entAt(x + 1, y) && los(x, y, w.x, w.y) && inTown(x, y)) at = [x, y]; } if (at) break; }
    if (!at) return { none: ws.length, t: hhmm(S.t % 1440), all: S.ents.filter(e => !e.dead && e.k === 'npc').map(e => e.st + inTown(e.x, e.y)).join() };
    P.x = at[0]; P.y = at[1]; o.jur = jurHere();
    P.forbid.uses = {}; P.forbid.hand = { left: false, right: false }; P._wuUsed = null; P.corrupt = 15; P.hp = maxHp(); wuLook();
    const k0 = P.karma || 0, w0 = (P.law && P.law.w) || 0, t0 = JSON.stringify(P.law || {});
    window.WU_SEEN_FORCE = 1; const e = T_foe('wolf', 1); e.hp = e.mhp = 500;
    useSlot(T_slot('duanwu')); T_wait(); useSlot(T_slot('duanwu')); window.WU_SEEN_FORCE = 0; e.dead = 1;
    o.dk = (P.karma || 0) - k0; o.law = JSON.stringify(P.law || {}) !== t0; o.log = S.log.slice(-8).map(l => l.t || l[0] || l).join('|');
    UI.refresh(); return o;
  });
  out.seen = r; ok(r.jur === 'wang' && r.dk === -2 && r.law, '妖術沒算善惡 −2 或沒記罪：' + JSON.stringify(r));
  await shot('wu_seen.png', 200);

  // 7. 大會比武用禁術：當場判輸
  r = await ev(() => {
    T_spot(); P._wuUsed = null; P.corrupt = 15; let lost = null; const D0 = tnFightDone; tnFightDone = (w) => { lost = w; };
    S.tourn = S.tourn || {}; S.tourn.chalF = { kind: 'chal', s: 1, n: 0, t0: S.t, on: 1 };
    const e = T_foe('wolf', 1); useSlot(T_slot('duanwu')); T_wait(); useSlot(T_slot('duanwu'));
    S.tourn.chalF = null; tnFightDone = D0; e.dead = 1; return { lost, hp: e.hp === e.mhp };
  });
  out.tourn = r; ok(r.lost === false, '比武用禁術沒有判輸：' + JSON.stringify(r));

  // 8. 懂行的人說破：第一次走進懸壺藥鋪，白朮說一句，灰窯好感 −3；第二次不再說
  r = await ev(() => {
    for (const e of S.ents) if (e.k === 'mon') e.dead = 1; P._wuUsed = null;
    let at = null; for (let y = 0; y < MH && !at; y++) for (let x = 0; x < MW; x++) if (BIN[K(x, y)] === BIDX.hy_apoth && passable(x, y) && !entAt(x, y)) { at = [x, y]; break; }
    const bz = S.ents.find(e => e.def === 'np_baizhu' && !e.dead); bz.st = 'n';
    const f0 = fvState('huiyao').v; P.x = at[0]; P.y = at[1]; if (mdist(bz, P) > 8) { bz.x = at[0]; bz.y = at[1] + 1; }
    wuTick(); const f1 = fvState('huiyao').v; wuTick();
    UI.refresh(); return { df: f1 - f0, again: fvState('huiyao').v - f1, said: S.log.slice(-6).map(l => l.t || l[0] || l).join('|'), sp: P.forbid.spotted };
  });
  out.spot = r; ok(r.df === -3 && r.again === 0 && r.sp.hy_apoth, '說破沒扣好感或扣了兩次：' + JSON.stringify(r));
  await shot('wu_spot.png', 150);

  // 9. 凝神丸：懸壺社社徒、會術、在藥鋪才學得到；傳奇的藥（通靈）侵蝕全清
  r = await ev(() => {
    const RX = SHL_DATA.MAGIC.RX, has = () => craftTeachable({ place: RX.at[0], sk: 'yao' }).some(R => R.id === RX.id);
    const o = { before: has() }; gd('xuanhu').rank = 1; o.noQi = has(); P.spells.push('zhuhuo'); o.after = has();
    P.corrupt = 12; addItem('pot_hp', 1, 0, 'legend'); const i = P.inv.findIndex(x => x.id === 'pot_hp' && gradeOf(x) === 'legend'); P.hp = 5; useItem(i); o.c = P.corrupt;
    return o;
  });
  out.rx = r; ok(!r.before && !r.noQi && r.after, '凝神丸的學法條件不對：' + JSON.stringify(r)); ok(r.c === 0, '通靈沒清侵蝕：' + r.c);

  // 10. 異獸必掉異獸皮（良品）；老獵有異獸獵單、皮匠行收異獸皮
  r = await ev(() => {
    T_spot(); const e = T_foe('redboar', 1); e.inv = []; for (const f of SKIN_HOOKS) f(e);   // 剝皮取肉時才給（skin.js）
    return { hide: e.inv.filter(i => i.id === 'beast_hide').map(i => i.q), hunt: GUILD.shanlie.jobs.some(j => j[1] === 'redboar'), sup: GUILD.pijiang.jobs.some(j => j[1] === 'beast_hide') };
  });
  out.hide = r; ok(r.hide.length === 1 && r.hide[0] === 'blue' && r.hunt && r.sup, '異獸皮、獵單、皮匠差事不對：' + JSON.stringify(r));

  // 11. 節慶聲望：沒入會記帳（P.gpend），入會的直接加；冬天 60 歲以上鎮民病故 ×1.3
  r = await ev(() => {
    const o = {}; P.guild = {}; P.gpend = {};
    festRep('yaobang', 1); festRep('shisi', 2); festRep('shanlie', 1); o.pend = JSON.stringify(P.gpend);
    gd('shanlie').rank = 0; const r0 = gd('shanlie').rep; festRep('shanlie', 1); o.rep = gd('shanlie').rep - r0;
    const t = S.t; S.t = SHL_TIME.seasonStart ? t : t; o.w = [];
    for (let s = 0; s < 4; s++) { S.t = s * 90 * 1440 + 600; o.w.push([SHL_TIME.seasonOf(S.t), festWinter(65), festWinter(40)]); } S.t = t;
    return o;
  });
  out.fest = r; ok(r.pend === '{"yaobang":1,"shisi":2,"shanlie":1}' && r.rep === 1, '節慶聲望記帳不對：' + JSON.stringify(r));
  ok(r.w.some(x => x[0] === 3 && x[1] === 1.3) && r.w.every(x => x[2] === 1 && (x[0] === 3 || x[1] === 1)), '冬天老人病故倍率不對：' + JSON.stringify(r.w));

  // 12. 老死：開局 20 歲不會擲；70 歲起清晨擲（測試鉤必中），有預兆，那天夜裡壽終，結局畫面
  r = await ev(() => {
    const o = {}; for (const e of S.ents) if (e.k === 'mon') e.dead = 1; T_spot(); P.forbid.hand = { left: false, right: false };
    o.young = wuMods().dieDay; P.ageAdd = 70 - 20 - SHL_TIME.yearOf(S.t); o.old = wuMods().dieDay; o.age = wuAge();
    window.WU_OLD_FORCE = 1; S.t = Math.floor(S.t / 1440) * 1440 + 1440 + 350; P.sat = 90; P.hp = maxHp();
    passTime(20, {}); o.end = P.wuEnd; o.endDay = Math.floor(P.wuEnd / 1440) === Math.floor(S.t / 1440); o.omen = S.log.slice(-10).map(l => l.t || l[0] || l).join('|').includes('烏鴉');
    window.WU_OLD_FORCE = 0; o.alive = !S.over;
    return o;
  });
  out.old1 = r; ok(!r.young && r.old > 0 && r.end && r.endDay && r.omen && r.alive, '大限的預兆不對：' + JSON.stringify(r));
  await shot('wu_omen.png', 200);
  r = await ev(() => { P.sat = 90; P.thirst = 90; passTime(19 * 60, {}); return { over: S.over && S.over.end, cause: S.over && S.over.cause, panel: !!document.querySelector('[data-testid="wu-end"]') }; });
  out.old2 = r; ok(r.over === 'old' && r.panel, '壽終沒有結局畫面：' + JSON.stringify(r));
  await shot('wu_end.png');
  r = await ev(() => { PANEL.on.again.call(PANEL); return { over: !!S.over, age: wuAge(), hair: plook().hair, hl: plook().hl }; });
  out.again = r; ok(!r.over && r.age === 20 && r.hair === '#5a3a28' && !r.hl, '重新開始沒清掉年紀與樣子：' + JSON.stringify(r));

  console.log(JSON.stringify(out, null, 1));
  if (errs.length) fail.push('頁面錯誤：' + errs.join(' / '));
  await b.close();
  if (fail.length) { console.log('失敗：\n' + fail.join('\n')); process.exit(1); }
  console.log('mistart：全部通過');
})();
