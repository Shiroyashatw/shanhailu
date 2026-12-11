// V2-UE 崑崙丘的節、活動、事件、路遇：霧散日（霧退、天晴、擺設、人、認牌、名火、古碑之路與關路）、放鴉日（擺設、選鴉、鴉群、馴鴉飛遠）、
// 賽鴉（押中、押不中、自己的鴉報名得名次）、血月／青鳥銜物／大朝聖（插手兩條路、不管的後果、圖上的樣子、過了收乾淨）、六件路遇、陸吾的認可；截圖
const { chromium } = require('playwright');
const path = require('path');
const url = 'file://' + path.resolve(__dirname, '../index.html');
const SHOTS = process.env.SHOTS || '/tmp/claude-0/s/256272881378/scratchpad/ue';
(async () => {
  require('fs').mkdirSync(SHOTS, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForTimeout(500);
  const ev = (f, a) => p.evaluate(f, a);
  const shot = async (n) => { await ev(() => { closePanel(); headClose(); draw(performance.now()); refreshHUD(); }); await p.waitForTimeout(250); await p.screenshot({ path: path.join(SHOTS, n + '.png') }); };
  // go：到某張圖某一刻，走幾回合讓人聚過來
  const go = (m, x, y, t, steps) => ev(([m, x, y, t, steps]) => {
    closePanel(); headClose(); S.over = null; S.arrest = null; P.wanted = 0; P.hp = maxHp(); P.fat = 0; P.sat = 90;
    S.t = t; if (mapId() !== m) gotoMap(m, x, y); P.x = x; P.y = y; P._path = null; S.t = t;
    for (const e of S.ents) if (e.k === 'mon') e.dead = 1;
    for (let i = 0; i < steps; i++) { festSync(); npcSync(); endTurn(); for (const e of S.ents) if (e.k === 'mon') e.dead = 1; }
    P.x = x; P.y = y; festSync(); npcSync(); closePanel(); headClose(); draw(performance.now()); refreshHUD();
  }, [m, x, y, t, steps || 0]);
  const at = (s, d, h) => (s * 30 + d - 1) * 1440 + Math.round(h * 60);
  await ev(() => {
    window.T = { fail: [], out: {}, ok(c, m) { if (!c) T.fail.push(m); },
      rest() { S.over = null; S.arrest = null; P.fat = 0; P.sat = 100; P.thirst = 0; P.hp = maxHp(); },
      pick(s) { const i = HEAD && HEAD.opts ? HEAD.opts.findIndex(o => o.label.includes(s)) : -1; if (i < 0) return false; headDo('c', i); return true; },
      acts: (def) => { const e = S.ents.find(x => x.def === def && !x.dead); return e ? WK_TALK.flatMap(f => f(e) || []) : null; },
      act(def, a) { const e = S.ents.find(x => x.def === def && !x.dead); const c = {}; if (e) WK_ON[a].call(c, e); return c.line || ''; },
      deco: (o) => OB.filter(x => x === o).length };
    window.REVT_FORCE = null; window.KLX_FORCE = null; window.at = (s, d, h) => (s * 30 + d - 1) * 1440 + Math.round(h * 60);
  });

  // 1. 霧散日
  await go('kunlun', 75, 34, at(2, 14, 12), 1);
  await ev(() => { const { ok } = T; ok(!flOn('klx_wusan') && T.deco(O.KLX_PLAQUE) === 0 && klMistLv(30, 40) > 0, '霧散日前一天就擺了或霧退了'); });
  await go('kunlun', 75, 34, at(2, 15, 10), 40);
  await ev(() => {
    const { ok } = T;
    ok(flOn('klx_wusan') && flHere() === 'klx_wusan', '秋 15 日不是霧散日');
    ok(T.deco(O.KLX_PLAQUE) === 4 && T.deco(O.KLX_ARMOR) === 2 && OB.some((o, k) => o === O.FL_STALL && OVAR[k] === 30), '霧散日的擺設不齊 ' + [T.deco(O.KLX_PLAQUE), T.deco(O.KLX_ARMOR)]);
    ok(['klx_wfence', 'klx_wname'].every(id => S.ents.some(e => e.def === id)), '霧散日的人沒來');
    ok(klMistLv(40, 30) === 0 && klMistLv(30, 40) === 0 && klMistLv(5, 20) === 5, '霧散日紅霧沒退（或血霧牆也退了）');
    ok(SHL_TIME.weatherHere(S.t, 'kunlun') === 'clear', '霧散日不是晴天');
    const near = S.ents.filter(e => e.k === 'npc' && /^kl_/.test(e.def) && Math.abs(e.x - 71) + Math.abs(e.y - 35) <= 6).length; T.out.crowd = near; ok(near >= 2, '營裡的人沒聚到木牌前 ' + near);
    // 攤子買河燈
    P.gold = 100; flStallBuy(30); ok(T.pick('河燈'), '河燈攤沒賣河燈'); ok(countItem('klx_lamp') === 1, '買不到河燈'); headClose();
    // 認無名木牌：要遺物
    const nk = K(72, 38); ok(OVAR[nk] === 1, '第三塊不是無名木牌');
    for (const id of ['kl_letter', 'kl_tag', 'klx_tag']) { const n = countItem(id); if (n) takeItems(id, n); } P.x = 72; P.y = 37; interactObj(72, 38); ok(HEAD && !HEAD.opts.some(o => /來認/.test(o.label)) && /要上一隊的遺物/.test(HEAD.text), '沒有遺物也能認牌，或沒說要什麼 ' + JSON.stringify(HEAD && HEAD.opts.map(o => o.label))); headClose();
    addItem('kl_letter', 1); const r0 = repOf('dawn'); interactObj(72, 38); ok(T.pick('來認'), '有家書不能認牌'); headClose();
    ok(OVAR[nk] === 2 && repOf('dawn') > r0 && !countItem('kl_letter'), '認了牌沒刻名字或沒聲望');
    // 名火：一年霧淡一成五
    const m0 = klMistMul(); interactObj(70, 38); ok(T.pick('河燈'), '牌前不能點河燈'); headClose(); ok(OVAR[K(70, 38)] === 3 && klMistMul() < m0, '點了名火沒加成');
    // 修柵欄、翻甲
    const o = T.acts('klx_wfence'); ok(o && o.some(x => x.act === 'klx_fence' && !x.dis), '修柵欄的老兵沒有修柵欄');
    T.act('klx_wfence', 'klx_fence'); ok(flDid('klx_fence') && countItem('kl_ration') >= 1, '修柵欄沒算');
    interactObj(69, 28); ok(flDid('klx_armor'), '翻甲沒算');
    // 古碑之路
    ok(OB[K(...KLXF.ruin)] === O.KLX_RUIN && OB[K(...KLXF.reliq)] === O.KLX_RELIQ, '霧散日血霧牆後沒露出古碑');
    const wx = Math.ceil(klWallX(KLXF.ruinY)) + 3; ok(findPath(null, wx, KLXF.ruinY, KLXF.ruin[0] + 1, KLXF.ruinY, 20000), '古碑那條路走不通');
    P.x = KLXF.reliq[0] + 1; P.y = KLXF.reliq[1]; interactObj(...KLXF.reliq); ok(countItem('klx_mirror') === 1, '古鏡台拿不到古鏡');
    P.x = KLXF.ruin[0] + 1; P.y = KLXF.ruin[1]; interactObj(...KLXF.ruin); ok(jwCx().includes('c_klx_stele'), '讀古碑沒有見聞'); headClose();
    window.__ruin = [P.x, P.y];
  });
  await go('kunlun', 75, 33, at(2, 15, 11), 0);
  await shot('klx_fest_wusan');
  await ev(() => { const { ok } = T; const c0 = P.corrupt || 0;
    P.x = KLXF.ruin[0] + 2; P.y = KLXF.ruinY; S.t = at2(2, 15, 19.2); function at2(s, d, h) { return (s * 30 + d - 1) * 1440 + Math.round(h * 60); }
    festSync(); npcSync(); ok(OB[K(...KLXF.ruin)] !== O.KLX_RUIN && P.x > klWallX(P.y) && (P.corrupt || 0) > c0, '霧散日過了古碑還在、人沒被推出來或沒侵蝕');
    ok(klMistLv(40, 30) > 0, '霧散日過了紅霧沒回來');
  });

  // 2. 放鴉日
  await go('sanwei', 31, 22, at(0, 20, 10), 40);
  await ev(() => {
    const { ok } = T;
    ok(flOn('klx_fangya') && T.deco(O.KLX_CAGE) === 2 && OB.some((o, k) => o === O.FL_STALL && OVAR[k] === 31) && T.deco(O.KLX_RACEBD) === 1, '放鴉日的擺設不齊');
    ok(S.ents.some(e => e.def === 'klx_fyold'), '挑鴉的老鴉衛沒來');
    // 選鴉：照著好鴉挑三輪
    window.KLX_FORCE = { pick: [0, 1, 2] }; const r0 = repOf('crow');
    WK_ON.klx_pick.call({}, S.ents.find(e => e.def === 'klx_fyold')); return new Promise(res => setTimeout(() => {
      ok(PANEL && /選鴉/.test(panelEl.innerHTML) && panelEl.querySelectorAll('img').length === 3, '選鴉沒有三隻鴉的圖');
      for (const i of [0, 1, 2]) PANEL.on.pick.call(PANEL, String(i));
      ok(klxFS().pickN === 3 && repOf('crow') > r0 && countItem('klx_food') >= 2, '三輪全對沒有獎');
      window.KLX_FORCE = null; res();
    }, 50));
  });
  await shot('klx_fest_fangya');
  await ev(() => {
    const { ok } = T; closePanel();
    // 鴉群歸巢＋馴鴉
    addItem('sw3_raven', 1); S.t = (0 * 30 + 19) * 1440 + 17.5 * 60; P.x = 96; P.y = 64; interactObj(96, 63); headClose();
    ok(klxFS().far === 1 && klxFS().flock !== undefined, '傍晚望霧崖沒看到鴉群或馴鴉沒學會飛遠');
    // 飛遠：去過的圖相鄰的圖
    const far = klxFarMaps(); T.out.far = far; ok(far.length > 0, '沒有能多飛的圖');
    sw3S().rvBack = 0; sw3RavenUse(); ok(HEAD && HEAD.opts.some(o => /飛遠一點/.test(o.label)), '放鴉沒有「飛遠一點」'); headClose();
  });
  // 3. 賽鴉：押中、押不中、自己的鴉
  await go('sanwei', 30, 46, at(1, 20, 11), 20);
  await ev(() => {
    const { ok } = T;
    ok(flOn('klx_saiya') && ['klx_bookie', 'klx_bet1', 'klx_bet2'].every(id => S.ents.some(e => e.def === id)) && T.deco(O.KLX_RACEBD) === 1, '夏 20 日賽鴉的人或榜沒到');
    const o = T.acts('klx_bookie'); ok(o && o.some(x => x.act === 'klx_bet' && !x.dis) && o.some(x => x.act === 'klx_enter'), '收注的沒有押注、報名');
    // 自己的鴉：餵、放各一回不夠，三回才夠
    const r = klxRS(); r.fed = 0; r.fly = 0; ok(!klxCanEnter(), '沒餵沒放也能報名');
    addItem('klx_food', 3); for (let i = 0; i < 2; i++) useItem(P.inv.findIndex(x => x.id === 'klx_food')); sw3S().rvBack = 0; sw3RavenLook('sanwei'); ok(r.fed === 2 && r.fly === 1 && klxCanEnter(), '餵鴉、放鴉沒算進報名條件');
    T.act('klx_bookie', 'klx_enter'); ok(r.me === day(), '報不了名');
    // 押：黑旋 10 兩；強制黑旋頭名
    P.gold = 100; T.act('klx_bookie', 'klx_bet'); ok(T.pick('押黑旋 10 兩'), '押注沒有選項'); headClose(); ok(r.bet && r.bet.i === 0 && P.gold === 90, '押注沒扣錢');
    window.KLX_FORCE = { win: 0 }; S.t = Math.floor(S.t / 1440) * 1440 + 1021; klxRaceSettle(); headClose();
    ok(r.done === day() && P.gold > 100 && r.last.order[0] === 0, '押中沒拿到錢 ' + P.gold);
    ok(r.last.order.includes(5), '自己的鴉沒跑');
    T.out.race1 = r.last;
    // 下一季：押不中；自己的鴉頭名
    S.t = at(2, 20, 11); festSync(); npcSync(); P.gold = 100; r.me = day(); T.act('klx_bookie', 'klx_bet'); T.pick('押雪尾 10 兩'); headClose();
    window.KLX_FORCE = { win: 5 }; S.t = Math.floor(S.t / 1440) * 1440 + 1021; const rc = repOf('crow'); klxRaceSettle(); headClose(); window.KLX_FORCE = null;
    ok(P.gold === 90 + 60 && repOf('crow') > rc && r.last.order[0] === 5, '押不中卻拿錢，或自己的鴉頭名沒獎 ' + P.gold);
    interactObj(30, 44); ok(true); headClose();
    ok(/每季 20 日/.test(klxRaceBoard()), '賽鴉榜沒寫什麼時候再來');
  });
  await go('sanwei', 30, 46, at(3, 20, 15), 30);
  await shot('klx_act_saiya');

  // 4. 血月：插手（夜裡出去打、守夜）、不管（少一個人）、圖上紅、過了收乾淨
  await ev(() => {
    const { ok } = T; window.REVT_FORCE = { id: 'klx_redmoon', day: 1 };
    const d0 = 40; S.t = d0 * 1440 + 20 * 60; gotoMap('kunlun', 70, 31); T.rest();
    for (const e of S.ents) if (e.k === 'mon') e.dead = 1;
    festSync(); npcSync(); ok(klxRm() && T.deco(O.KLX_BAR) === 2, '血月夜營西門沒架拒馬');
    // 亡卒加倍
    const n0 = S.ents.filter(e => e.klm && !e.dead).length; for (const e of S.ents) if (e.klm) e.dead = 1; klMarchSpawn(); const n1 = S.ents.filter(e => e.klm && !e.dead).length; T.out.march = [n0, n1];
    ok(n1 >= 2 * KL.march, '血月亡卒沒加倍 ' + n1);
    // 血月影
    for (const e of S.ents) if (e.mon === 'klx_shade') e.dead = 1; klxRec('rm', klxRm()).shade = 0; beastHour();
    const sh = S.ents.find(e => e.mon === 'klx_shade' && !e.dead); ok(sh && sh.inv.some(i => i.id === 'klx_moongem'), '血月夜沒有血月影');
    // 夜裡打散亡卒掉霧晶
    const g0 = countItem('kl_mistgem'), dd = S.ents.find(e => e.klm && !e.dead); P.x = dd.x - 1; P.y = dd.y; for (let i = 0; i < 300 && !dd.dead; i++) { P.hp = 999; dd.hp = 1; dd.x = P.x + 1; dd.y = P.y; P.next = 0; playerAttack(dd); }
    ok(countItem('kl_mistgem') > g0, '血月夜打散亡卒沒掉霧晶');
    // 守夜：第一夜
    T.rest(); const c = S.ents.find(e => e.def === 'kl_capt'); const o = WK_TALK.flatMap(f => f(c) || []).find(x => x.act === 'klx_guard'); ok(o && !o.dis, '校尉沒有血月守夜');
    const r0 = repOf('dawn'); WK_ON.klx_guard.call({}, c); ok(klxRec('rm', klxRm()).g.includes(1) && repOf('dawn') > r0 && S.ents.some(e => e.klRaid && !e.dead && /_klm$/.test(e.mon)), '守夜沒記、沒聲望或衝營沒更兇');
    window.__rmStart = klxRm().start;
  });
  await ev(() => { for (const e of S.ents) if (e.k === 'mon' && !e.klm) e.dead = 1; P.x = 64; P.y = 30; });
  await shot('klx_evt_redmoon');
  await ev(() => {
    const { ok } = T; for (const e of S.ents) if (e.k === 'mon') e.dead = 1;
    // 不管：第三夜沒守，過了少一個人
    const st = window.__rmStart; window.REVT_FORCE = null; S.t = (st + 3) * 1440 + 8 * 60; klxEvSettle();
    // 只看這一場：測試跑到這裡之前有時已經自然來過一場血月、也少了一個人（原本寫死「總共只少一人」，偶爾錯）
    const E = klxEv(); ok(E.rm[st].done && E.rm[st].lost && E.lost.includes(E.rm[st].lost), '血月第三夜沒守，營裡沒少人 ' + JSON.stringify([st, E.rm, E.lost])); T.out.lost = E.lost.slice();
    window.REVT_FORCE = { id: 'klx_bluebird', day: 1 }; KLXE_KEY = ''; festSync(); npcSync(); ok(!S.ents.some(e => e.def === E.lost[0]), '少了的人還在營裡');
    ok(T.deco(O.KLX_BAR) === 0 && !klxRm(), '血月過了拒馬還在');
    // 守了第三夜：不少人
    E.lost = []; window.REVT_FORCE = { id: 'klx_redmoon', day: 3 }; S.t = 80 * 1440 + 21 * 60; const r = klxRec('rm', klxRm()); r.g.push(3); const s2 = klxRm().start; window.REVT_FORCE = null; S.t = (s2 + 3) * 1440 + 480; klxEvSettle();
    ok(E.lost.length === 0, '守了第三夜還是少了人');
  });

  // 5. 青鳥銜物：撿、問兩條、交卷宗；另一回放回供台；不管被叼走
  await ev(() => {
    const { ok } = T; window.REVT_FORCE = { id: 'klx_bluebird', day: 1 }; S.t = 120 * 1440 + 600; gotoMap('sanwei', 62, 28); T.rest(); for (const e of S.ents) if (e.k === 'mon') e.dead = 1;
    festSync(); npcSync(); ok(T.deco(O.KLX_BBTHING) === 1, '青鳥巢下沒有掉的東西');
    window.__bb = KLXE_KS.find(([k, o]) => o === O.KLX_BBTHING)[0];
  });
  await ev(() => { const k = window.__bb; P.x = k % MW - 1; P.y = (k / MW) | 0; });
  await shot('klx_evt_bluebird');
  await ev(() => {
    const { ok } = T; const k = window.__bb; interactObj(k % MW, (k / MW) | 0); ok(countItem('klx_sheng') === 1 && OB[k] !== O.KLX_BBTHING, '撿不起玉勝');
    festSync(); ok(T.deco(O.KLX_BBTHING) === 0, '撿了東西還在地上');
    const seer = S.ents.find(e => e.def === 'sw3_seer'); const o = WK_TALK.flatMap(f => f(seer) || []).find(x => x.act === 'klx_clue'); ok(o, '星婆沒有問玉勝');
    const c1 = {}; WK_ON.klx_clue.call(c1, seer); ok(/青鳥/.test(c1.line), '星婆沒說來歷');
    const clerk = S.ents.find(e => e.def === 'sw3_clerk'); let a = WK_TALK.flatMap(f => f(clerk) || []).find(x => x.act === 'klx_arch'); ok(a && a.dis, '一條來歷就能交卷宗');
    gotoMap('kunlun', 72, 25); for (const e of S.ents) if (e.k === 'mon') e.dead = 1; const kc = S.ents.find(e => e.def === 'kl_clerk'); WK_ON.klx_clue.call({}, kc);
    gotoMap('sanwei', 62, 28); for (const e of S.ents) if (e.k === 'mon') e.dead = 1;
    const cl = S.ents.find(e => e.def === 'sw3_clerk'); const r0 = repOf('crow'); const cx = {}; WK_ON.klx_arch.call(cx, cl); ok(!countItem('klx_sheng') && repOf('crow') >= r0 + 3, '交卷宗沒成');
    // 另一回：放回供台
    const E = klxEv(); window.REVT_FORCE = { id: 'klx_bluebird', day: 2 }; S.t += 30 * 1440; festSync(); KLXE_KEY = ''; festSync(); npcSync();
    const k2 = KLXE_KS.find(([k, o]) => o === O.KLX_BBTHING); ok(k2, '下一回青鳥的東西沒擺'); if (k2) { P.x = k2[0] % MW - 1; P.y = (k2[0] / MW) | 0; interactObj(k2[0] % MW, (k2[0] / MW) | 0); }
    const f0 = countItem('sw3_feather'); P.x = 60; P.y = 26; interactObj(60, 25); ok(T.pick('放回供台'), '供台不能放回玉勝'); headClose(); ok(!countItem('klx_sheng') && countItem('sw3_feather') > f0, '放回供台沒青羽');
    // 不管：過了被叼走
    window.REVT_FORCE = { id: 'klx_bluebird', day: 1 }; S.t += 30 * 1440; const s3 = klxBb().start; klxRec('bb', klxBb()); window.REVT_FORCE = null; S.t = (s3 + 2) * 1440 + 480; klxEvSettle();
    ok(E.bb[s3].done === 'lost', '青鳥的東西沒撿，過了沒被叼走'); window.REVT_FORCE = { id: 'klx_pilgrim', day: 1 }; KLXE_KEY = ''; npcSync(); festSync(); ok(T.deco(O.KLX_BBTHING) === 0, '青鳥過了東西還在');
  });

  // 6. 大朝聖：勸三個、架拒馬、跟到底、不管
  await ev(() => {
    const { ok } = T; window.REVT_FORCE = { id: 'klx_pilgrim', day: 1 }; S.t = 200 * 1440 + 600; gotoMap('kunlun', 98, 42); T.rest(); for (const e of S.ents) if (e.k === 'mon') e.dead = 1;
    festSync(); npcSync(); ok(['klx_pg0', 'klx_pg1', 'klx_pg2', 'klx_pg5'].every(id => S.ents.some(e => e.def === id)) && T.deco(O.KLX_PGFLAG) === 2, '朝聖隊沒來或沒插幡');
    // 勸：說錯一次今天就不能再勸；說對了走
    const p0 = S.ents.find(e => e.def === 'klx_pg0'); WK_ON.klx_talk.call({}, p0); ok(T.pick('欠的錢'), '勸人沒有選項'); headClose(); ok(flDid('klx_pgtry_klx_pg0') && S.ents.some(e => e.def === 'klx_pg0'), '說錯了人卻走了');
    for (const [id, a] of [['klx_pg1', '欠的錢'], ['klx_pg2', '名冊']]) { const e = S.ents.find(x => x.def === id); WK_ON.klx_talk.call({}, e); T.pick(a); headClose(); }
    const r = klxRec('pg', klxPg()); ok(r.talk.length === 2, '說對了沒勸回 ' + r.talk); npcSync(); festSync(); ok(!S.ents.some(e => e.def === 'klx_pg1'), '勸回的人還在隊裡');
    // 架拒馬
    const c = S.ents.find(e => e.def === 'kl_capt'); WK_ON.klx_block.call({}, c); npcSync(); ok(r.block === 1 && T.deco(O.KLX_BAR) >= 3, '架不了拒馬 ' + [r.block, T.deco(O.KLX_BAR)]);
    window.REVT_FORCE = { id: 'klx_pilgrim', day: 4 }; S.t += 3 * 1440; festSync(); npcSync(); const pg5 = S.ents.find(e => e.def === 'klx_pg5'); ok(pg5 && DEF.klx_pg5.pos[0] === KLXE.pgPath[1][0], '擋住了隊伍還走到霧牆');
    const o = WK_TALK.flatMap(f => f(pg5) || []).find(x => x.act === 'klx_join'); ok(o && o.dis, '擋住了還能跟隊');
  });
  await ev(() => { const pg5 = S.ents.find(e => e.def === 'klx_pg5'); if (pg5) { P.x = pg5.x + 3; P.y = pg5.y; } });
  await shot('klx_evt_pilgrim');
  await ev(() => {
    const { ok } = T;
    // 另一回：跟到底
    window.REVT_FORCE = { id: 'klx_pilgrim', day: 3 }; S.t += 40 * 1440; festSync(); npcSync(); T.rest();
    const pg5 = S.ents.find(e => e.def === 'klx_pg5'); ok(pg5, '第二回沒有領隊'); const c0 = P.corrupt || 0; WK_ON.klx_join.call({}, pg5); ok(T.pick('跟著走'), '跟隊沒選項'); headClose();
    ok((P.corrupt || 0) > c0 && klxRec('pg', klxPg()).join, '跟到底沒侵蝕或沒記');
    // 不管：第三回什麼都不做，過了營裡有走散的人
    window.REVT_FORCE = { id: 'klx_pilgrim', day: 1 }; S.t += 40 * 1440; const s = klxPg().start; klxRec('pg', klxPg()); window.REVT_FORCE = null; S.t = (s + 4) * 1440 + 480;
    klxEvSettle(); window.REVT_FORCE = { id: 'klx_bluebird', day: 1 }; KLXE_KEY = ''; festSync(); npcSync(); ok(klxEv().pgLost >= day() && S.ents.some(e => e.def === 'klx_lost0'), '大朝聖沒人管，營裡沒有走散的朝聖客');
    ok(!S.ents.some(e => /^klx_pg/.test(e.def)) && T.deco(O.KLX_PGFLAG) === 0, '大朝聖過了隊伍或幡還在');
  });

  // 7. 路遇：六件各一次
  await ev(() => {
    const { ok } = T; window.REVT_FORCE = null; S.t = 300 * 1440 + 600; gotoMap('kunlun', 60, 40); T.rest(); P.gold = 100; addItem('pot_hp', 1); addItem('bread', 1);
    const res = {};
    for (const [id, pick] of [['name', '別應'], ['dead', '回禮'], ['scroll', '幫他找'], ['carry', '給一瓶藥'], ['crow', '餵牠'], ['charm', '揭穿']]) {
      for (const e of S.ents) if (e.k === 'mon') e.dead = 1; closePanel(); headClose();
      window.KLX_FORCE = { enc: id }; beastHour(); res[id] = !!(HEAD && T.pick(pick)); headClose(); T.rest();
    }
    T.out.enc = res; ok(Object.values(res).every(Boolean), '路遇沒有跳出來或沒選項 ' + JSON.stringify(res));
    ok(countItem('klx_pin') === 1, '餵小鴉沒叼東西來');
    window.KLX_FORCE = { enc: 'charm' }; beastHour(); T.pick('買一張'); headClose(); ok(countItem('klx_charm') === 1, '買不到假護符');
    window.KLX_FORCE = { enc: 'name' }; beastHour(); const c0 = P.corrupt || 0; T.pick('應一聲'); headClose(); ok((P.corrupt || 0) > c0 && countItem('kl_letter') >= 1, '應了霧裡的聲音沒事');
    window.KLX_FORCE = null;
  });
  // 8. 陸吾的認可：崑崙丘的紅霧淡一級；說明
  await ev(() => {
    const { ok } = T; S.t = 310 * 1440 + 600; gotoMap('kunlun', 60, 40); klxS().luwu = 0; const a = klMistLv(40, 30); klxS().luwu = 1; const b2 = klMistLv(40, 30), wall = klMistLv(5, 20); klxS().luwu = 0;
    ok(a >= 1 && b2 === a - 1 && wall === 5, '陸吾的認可沒讓紅霧淡一級 ' + [a, b2, wall]);
    const hp = helpPages(), f = hp.filter(x => x[0] === '崑崙丘' || x[0] === '三危').map(x => x[1]).join(''); ok(['霧散日', '放鴉日', '賽鴉'].every(n => f.includes(n)), '說明頁沒寫三個節');
    const k = hp.find(x => x[0] === '崑崙丘'); ok(k && k[1].includes('血月') && k[1].includes('大朝聖'), '崑崙丘頁沒寫事件');
    ok(['klx_wusan', 'klx_fangya', 'klx_saiya'].every(id => UD_AT[id] && UD_DO[id] && FL_STR.today[id] && FEST_EXTRA.some(x => x.id === id)), '節的日期卡、說明沒登記');
    ok(['klx_redmoon', 'klx_bluebird', 'klx_pilgrim'].every(id => REVT[id] && REVT[id].region === 'kunlun'), '三件事沒登記');
  });
  const r = await ev(() => ({ fail: T.fail, out: T.out }));
  console.log(JSON.stringify(r.out));
  const fail = r.fail.concat(errs);
  console.log(fail.length ? 'FAIL ' + JSON.stringify(fail, null, 1) : 'klx2 ok');
  await b.close();
  process.exit(fail.length ? 1 : 0);
})();
