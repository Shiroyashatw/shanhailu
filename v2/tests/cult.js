// V2-GD 拜裂教：上三天香有門路、考驗（供奉：祭品擺上桌、炭盆竄高）、受火印（通邪、破曉聲望、狀態牌）、火印被認出（城門、正派的門）、
// 洞口不用上香、躲在祭窟裡通緝值消得快、差事（添炭、採血苔、守壇）、賜福（侵蝕 +3、紅霧不侵、不遮眼）、擾祭（守壇、報鴉衛、沒管就被砸）、
// 紅霧潮時信徒往西走、勢力面板、停供翻臉與洞口巫祝動手、存讀檔。截圖存到 /tmp/v2gd/
const { chromium } = require('playwright');
const fs = require('fs');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
const SHOT = '/tmp/v2gd'; fs.mkdirSync(SHOT, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
  await p.addInitScript(() => { window.ACT_FAST = true; window.STIR_OFF = true; window.CULT_FORCE = 'noraid'; });
  const errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.player);
  const ev = (f, a) => p.evaluate(f, a);
  const shot = async (name) => { await p.waitForTimeout(300); await p.screenshot({ path: `${SHOT}/${name}.png` }); };
  const R = {};
  // 共用：到洞口、找添炭的巫祝撞他、撞供桌選一項
  await ev(() => {
    window.T = {
      yard(h) { closePanel(); headClose(); S.t = Math.floor(S.t / 1440) * 1440 + (h === undefined ? 10 : h) * 60; if (mapId() !== 'fuzhao') { if (mapId() !== 'wild') gotoMap('wild', 50, 40); exitGo(MAPS.wild.exits[0]); gotoMap('fuzhao', JK_OUTAT[0], JK_OUTAT[1] - 3); } beastHour(); jkYardSync(); P.hp = maxHp(); },
      bump() {   // 走到添炭的巫祝旁邊撞他（不假設哪一格是空的）
        headClose(); const g = jkGuards()[0]; if (!g) return null;
        const d = DIRS.find(([dx, dy]) => passable(g.x - dx, g.y - dy) && !entAt(g.x - dx, g.y - dy) && !(g.x - dx === P.x && g.y - dy === P.y)) || DIRS[0];
        P.x = g.x - d[0]; P.y = g.y - d[1]; tryMove(d[0], d[1]); return HEAD && HEAD.e === g ? HEAD.rows()[0].map(o => o.act) : null;
      },
      table(re) {   // 撞供桌，選標籤符合的那一項；回傳選單的標籤
        headClose(); const [x, y] = JK_YARD.table; P.x = x; P.y = y + 1; if (entAt(x, y + 1)) { const e = entAt(x, y + 1); e.x = x + 3; }
        ACT_AT = [x, y]; ODEF[OB[K(x, y)]].use(x, y, K(x, y)); ACT_AT = null;
        if (!HEAD || HEAD.kind !== 'obj') return null; const labels = HEAD.opts.map(o => o.label), i = re ? HEAD.opts.findIndex(o => re.test(o.label)) : -1;
        if (i >= 0) headDo('c', i); return labels;
      }
    };
    S.ents = S.ents.filter(e => e.k !== 'mon'); P.gold = 500; P.hp = 999; S.t = 1440 + 10 * 60;
  });

  // 0. 物件編號、新檔載入
  R.ids = await ev(() => [O.CULT_WRECK, !!EVIL.cult, typeof cultPanelHTML]);
  ok(R.ids[0] >= 500 && R.ids[0] <= 519 && R.ids[1] && R.ids[2] === 'function', '物件編號或登記不對：' + R.ids);

  // 1. 門路：沒上香時撞巫祝只回一句；上過三天香，巫祝說話、頭上有「入教」
  R.pre = await ev(() => { T.yard(); return [T.bump(), jkGuards().length]; });
  ok(R.pre[0] === null && R.pre[1] === 2, '還沒門路就有按鈕，或巫祝不在：' + R.pre);
  R.inc = await ev(() => {
    for (let d = 0; d < 3; d++) { S.t = (2 + d) * 1440 + 10 * 60; T.yard(); addItem('incense', 1); T.table(/上一炷香/); cultIncSync(); }
    return [S.cult.inc, !!evS().known.cult, T.bump()];
  });
  ok(R.inc[0] === 3 && R.inc[1] && R.inc[2] && R.inc[2].includes('cult_join'), '三天香沒給門路：' + JSON.stringify(R.inc));
  await shot('01_wuzhu_join');
  R.oath = await ev(() => { headDo('cult_join'); return [evS().oath && evS().oath.id, T.bump().join()]; });
  ok(R.oath[0] === 'cult' && /cult_brand/.test(R.oath[1]), '入教沒給考驗：' + R.oath);
  R.noBrand = await ev(() => HEAD.rows()[0].find(o => o.act === 'cult_brand').dis);
  ok(R.noBrand, '還沒供奉就能受印');

  // 2. 考驗：供奉（只列身上有的祭品；擺上去看得到、炭盆竄高）
  R.offer = await ev(() => {
    addItem('beast_core', 1); const g0 = P.gold, labels = T.table(/異獸內丹/);
    return [labels, countItem('beast_core'), S.cult.ofl && S.cult.ofl.id, CULT_FLARE > 0, evS().oath.rob, g0 === P.gold];
  });
  ok(R.offer[0] && R.offer[0].some(l => /異獸內丹/.test(l)) && R.offer[0].some(l => /50 兩/.test(l)) && !R.offer[0].some(l => /血苔|神骨/.test(l)), '供奉選項不對：' + JSON.stringify(R.offer[0]));
  ok(R.offer[1] === 0 && R.offer[2] === 'beast_core' && R.offer[3] && R.offer[4] && R.offer[5], '供奉的結果不對：' + JSON.stringify(R.offer));
  await ev(() => { CULT_FLARE = performance.now(); P.x = JK_YARD.table[0] + 1; P.y = JK_YARD.table[1] + 1; }); await shot('02_offer_flare');

  // 3. 受火印：跪下、跑條（截圖）、入教、通邪、破曉聲望掉
  await ev(() => { facS().dawn = 8; T.bump(); window.ACT_FAST = false; headDo('cult_brand'); });
  await p.waitForTimeout(450); await p.screenshot({ path: `${SHOT}/03_brand_kneel.png` });
  await p.waitForTimeout(1300);
  R.brand = await ev(() => { window.ACT_FAST = true; return [evIn(), S.cult.brand, lawSt().charges.includes('consort'), lawSt().w, repOf('dawn'), evMarkOf(), S.cult.due === day()]; });
  ok(R.brand[0] === 'cult' && R.brand[1] && R.brand[2] && R.brand[3] >= 15 && R.brand[4] === 3 && R.brand[5] === 'cult' && R.brand[6], '受火印的結果不對：' + R.brand);
  R.dawnCap = await ev(() => { const r = repOf('dawn'); facRep('dawn', 2, '測試'); return repOf('dawn') === r; });
  ok(R.dawnCap, '入教後破曉的聲望還漲');

  // 4. 狀態牌：火印的小圖示、滑鼠停留有說明
  R.tag = await ev(() => { UI.refresh(); const t = document.querySelector('[data-tip="cultbrand"]'); return [!!t, !!(t && t.querySelector('img')), TIPS.cultbrand().t]; });
  ok(R.tag[0] && R.tag[1] && R.tag[2] === '火印', '狀態牌上沒有火印：' + R.tag);
  await p.hover('[data-tip="cultbrand"]'); await shot('04_brand_tag_tip'); await p.mouse.move(640, 760);

  // 5. 洞口不用上香；被通緝時躲在祭窟裡，通緝值消得快
  R.mouth = await ev(() => { S.jk.pass = -1; P.x = JK_MOUTH[0]; P.y = JK_MOUTH[1] - 1; jkMouth(); return [S.jk.pass === jkDawn(), HEAD && HEAD.kind === 'obj' && HEAD.opts.some(o => /往下走/.test(o.label))]; });
  ok(R.mouth[0] && R.mouth[1], '教徒進洞還要上香：' + R.mouth);
  R.hide = await ev(() => {
    headClose(); jkEnter(); const s = lawSt(), w0 = s.w; cultHide(); S.t += 2 * 1440; cultHide(); const w1 = s.w;
    const P0 = LAW.DECAY.a - LAW.DECAY.k * HY.Gnom; jkOut(); return [mapId(), w0, w1, Math.round((w0 - w1) * 100) / 100, Math.round(2 * 2 * P0 * 100) / 100];
  });
  ok(R.hide[0] === 'fuzhao' && R.hide[2] < R.hide[1] && Math.abs(R.hide[3] - Math.min(R.hide[1], R.hide[4])) < 0.05, '躲在祭窟裡通緝值沒消：' + R.hide);

  // 6. 差事：添炭（撞炭盆）、採血苔（巫祝頭上交貨）、守壇（夜裡供桌前）；交差加門功
  R.jobs = await ev(() => {
    const out = []; T.yard();
    const take = (id) => { evS().offer = { d: day(), id, took: 0 }; evS().job = null; return T.bump() && HEAD.rows()[0].some(o => o.act === 'cult_job') && (headDo('cult_job'), !!evJob(id)); };
    out.push(take('cult_coal')); addItem('wood', 3); const [bx, by] = JK_YARD.braz[0]; ACT_AT = [bx, by]; ODEF[O.JK_BRAZIER].use(bx, by, K(bx, by)); ACT_AT = null; out.push(evS().job.st, countItem('wood'));
    let m0 = evS().merit; T.bump(); headDo('cult_done'); out.push(evS().merit - m0);
    out.push(take('cult_moss')); addItem('blood_moss', 2); T.bump(); headDo('cult_hand'); out.push(evS().job.st); T.bump(); headDo('cult_done');
    out.push(take('cult_watch')); T.yard(22); const l = T.table(/守壇・兩個時辰/); out.push(!!l, evS().job && evS().job.st, evS().feat['cult:guard'] || 0);
    T.bump(); headDo('cult_done'); return out;
  });
  ok(R.jobs[0] && R.jobs[1] === 'done' && R.jobs[2] === 0 && R.jobs[3] >= 1.5 && R.jobs[4] && R.jobs[5] === 'done' && R.jobs[6] && R.jobs[7] && R.jobs[8] === 'done' && R.jobs[9] >= 1, '差事不對：' + R.jobs);

  // 7. 義務：五日一供，逾期警告
  R.duty = await ev(() => { T.yard(); S.cult.due = day() - 6; S.cult.dawnD = -1; S.cult.warn = 0; dawn(); const w = S.cult.warn; T.table(/50 兩/); return [w, S.cult.due === day(), S.cult.warn, evIn()]; });
  ok(R.duty[0] === 1 && R.duty[1] && R.duty[2] === 0 && R.duty[3] === 'cult', '供奉逾期的警告或補供不對：' + R.duty);

  // 8. 賜福：跪在祭壇前、跑條、火光（截圖）；侵蝕 +3；紅霧裡不侵蝕、不遮眼
  await ev(() => { T.yard(20); P.corrupt = 0; T.bump(); window.ACT_FAST = false; headDo('cult_bless'); });
  await p.waitForTimeout(700); await p.screenshot({ path: `${SHOT}/05_bless_kneel.png` });
  await p.waitForTimeout(1200);
  R.bless = await ev(() => { window.ACT_FAST = true; return [P.corrupt, cultBlessed(), Math.round((S.cult.bless - S.t) / 1440), !!evS().feat['cult:bless']]; });
  ok(R.bless[0] === 3 && R.bless[1] && R.bless[2] === 3 && R.bless[3], '賜福的結果不對：' + R.bless);
  R.mist = await ev(() => {
    SHL_TIME._force({ wx: 'clear', ev: { kind: 'redmist', phase: 'strike' } }); headClose(); gotoMap('wild', 50, 40);
    const A = AREAS.find(a => a[0] === '枯骨獸徑'); placeNear(P, A[1], A[2]); S.t = Math.floor(S.t / 1440) * 1440 + 14 * 60; UI.refresh();
    const c0 = P.corrupt, d = corruptAdd(1, '紅霧漫過來'); return [inMistZone(), d, P.corrupt === c0];
  });
  ok(R.mist[0] && R.mist[1] === 0 && R.mist[2], '有賜福還被紅霧侵蝕：' + R.mist);
  await shot('06_mist_blessed');
  R.mist2 = await ev(() => { const b = S.cult.bless; S.cult.bless = 0; const d = corruptAdd(1, '紅霧漫過來'); UI.refresh(); window._b = b; return d; });
  ok(R.mist2 === 1, '沒賜福時紅霧不侵蝕了：' + R.mist2);
  await shot('07_mist_unblessed_veil');
  await ev(() => { S.cult.bless = window._b; });

  // 9. 紅霧潮來襲：洞口的信徒不在，排成一列往西走
  R.march = await ev(() => {
    T.yard(); S.cult.march = -9; for (const e of S.ents.filter(x => x.cultMarch)) S.ents.splice(S.ents.indexOf(e), 1);
    const kneel0 = JK_YARD.kneel.filter(([x, y]) => OB[K(x, y)] === O.JK_KNEEL).length; cultMarch();
    const pil = S.ents.filter(e => e.cultMarch), x0 = pil.map(e => e.x);
    P.x = JK_YARD.table[0] - 6; P.y = JK_YARD.table[1] - 3; for (let i = 0; i < 4; i++) for (const e of pil) npcTurn(e);
    return [kneel0, pil.length, JK_YARD.kneel.filter(([x, y]) => OB[K(x, y)] === O.JK_KNEEL).length, pil.filter((e, i) => e.x < x0[i]).length];
  });
  ok(R.march[1] === 3 && R.march[2] === 0 && R.march[3] >= 2, '紅霧潮時信徒沒往西走：' + R.march);
  await shot('08_march_west');
  R.march2 = await ev(() => { jkYardSync(); const n = JK_YARD.kneel.filter(([x, y]) => OB[K(x, y)] === O.JK_KNEEL).length; SHL_TIME._force({ ev: null }); /* 不是只清掉強制：這一局的天候偶爾那天本來就是紅霧潮來襲，信徒照規矩不在 */ for (const e of S.ents.filter(x => x.cultMarch)) S.ents.splice(S.ents.indexOf(e), 1); jkYardSync(); return [n, JK_YARD.kneel.filter(([x, y]) => OB[K(x, y)] === O.JK_KNEEL).length]; });
  ok(R.march2[0] === 0 && R.march2[1] >= 1, '紅霧潮過了信徒沒回來，或來襲時還跪著：' + R.march2);

  // 10. 擾祭 A：守壇，祀社的人提火把來，打倒他們門功 +3
  R.raidA = await ev(() => {
    T.yard(); window.CULT_FORCE = 'raid'; S.cult.raid = null; S.cult.dawnD = -1; dawn(); window.CULT_FORCE = 'noraid';
    const on = S.cult.raid && S.cult.raid.st; T.yard(22); const l = T.table(/守壇・等/); const sm = S.ents.filter(e => e.cultRaid && !e.dead);
    return [on, !!l, sm.length, sm.every(e => e.aw)];
  });
  ok(R.raidA[0] === 'on' && R.raidA[1] && R.raidA[2] === 2 && R.raidA[3], '擾祭守壇沒來人：' + R.raidA);
  await ev(() => { headClose(); P.x = JK_YARD.table[0]; P.y = JK_YARD.table[1] + 1; UI.refresh(); }); await shot('09_raid_torches');
  R.raidA2 = await ev(() => { const m0 = evS().merit; for (const e of S.ents.filter(x => x.cultRaid && !x.dead)) killEnt(e, P); return [S.cult.raid.st, evS().merit - m0]; });
  ok(R.raidA2[0] === 'won' && R.raidA2[1] === 3, '守住了供桌的結果不對：' + R.raidA2);
  // 擾祭 B：去鴉巢報信，鴉衛 +1，隔天沒事
  R.raidB = await ev(() => {
    S.t += 1440; S.cult.dawnD = -1; window.CULT_FORCE = 'raid'; dawn(); window.CULT_FORCE = 'noraid';
    headClose(); gotoMap('wild', 50, 40); S.t = Math.floor(S.t / 1440) * 1440 + 20 * 60; facX().nest = 1; npcSync();
    const e = S.ents.find(x => x.def === 'yc_crow'); if (!e) return ['nocrow']; placeNear(P, e.x, e.y + 1); const c0 = repOf('crow'); ycPanel(e);
    const has = HEAD.rows()[0].some(o => o.act === 'cult_rep'); headDo('cult_rep'); const st = S.cult.raid.st, dc = repOf('crow') - c0;
    S.t += 12 * 60; S.cult.dawnD = -1; dawn(); return [has, st, dc, S.cult.raid, S.cult.wreck > S.t];
  });
  ok(R.raidB[0] === true && R.raidB[1] === 'rep' && R.raidB[2] === 1 && R.raidB[3] === null && !R.raidB[4], '報鴉衛的結果不對：' + JSON.stringify(R.raidB));
  // 擾祭 C：沒管，隔天供桌被砸爛（看得到）
  R.raidC = await ev(() => { S.cult.dawnD = -1; window.CULT_FORCE = 'raid'; dawn(); window.CULT_FORCE = 'noraid'; S.t += 1440; S.cult.dawnD = -1; dawn(); T.yard(); return [S.cult.wreck > S.t, OB[K(...JK_YARD.table)] === O.CULT_WRECK]; });
  ok(R.raidC[0] && R.raidC[1], '沒守壇供桌沒被砸：' + R.raidC);
  await ev(() => { P.x = JK_YARD.table[0] + 1; P.y = JK_YARD.table[1] + 1; UI.refresh(); }); await shot('10_table_wrecked');
  await ev(() => { S.cult.wreck = 0; jkYardSync(); });

  // 11. 被認出：城門盤查（火印不充公、通邪）、正派的門（藥鋪）不讓進
  R.gate = await ev(() => {
    headClose(); gotoMap('wild', 50, 40); S.t = Math.floor(S.t / 1440) * 1440 + 10 * 60; npcSync();
    const g = S.ents.find(e => !e.dead && DEF[e.def] && DEF[e.def].guard); placeNear(P, g.x, g.y + 1); evGateStop(g, 'cult');
    const labels = HEAD.rows()[0].map(o => o.label).join(); const w0 = lawSt().w; headDo('evg_own'); return [labels, lawSt().w - w0, S.cult.brand, !!evS().outed.huiyao];
  });
  ok(/說是燙傷/.test(R.gate[0]) && R.gate[1] >= 10 && R.gate[2] && R.gate[3], '城門認出火印不對：' + R.gate);
  R.door = await ev(() => {
    evS().outed = {};
    const B = BLD[BIDX.hy_apoth], [dx, dy] = B.doors[0]; const out = DIRS.map(([a, c]) => [dx + a, dy + c]).find(([x, y]) => passable(x, y) && ZN[K(x, y)] !== BIDX.hy_apoth);
    P.x = out[0]; P.y = out[1]; const r = tryMove(dx - out[0], dy - out[1]); return [r, P.x === out[0] && P.y === out[1], /手背/.test(lastLog())];
  });
  ok(R.door[0] === false && R.door[1] && R.door[2], '有火印還進得了藥鋪：' + R.door);
  await shot('11_door_refused');

  // 12. 勢力面板「門派」頁
  R.panel = await ev(() => { headClose(); facPanel('evil'); const t = panelEl.textContent; return [/拜裂教/.test(t), /火印/.test(t), /供奉/.test(t), /賜福/.test(t)]; });
  ok(R.panel.every(Boolean), '門派頁沒顯示拜裂教：' + R.panel);
  await shot('12_panel_cult');
  R.help = await ev(() => { closePanel(); const g = helpPages().find(x => x[0] === '門派'); return /拜裂教/.test(g[1]); });
  ok(R.help, '說明「門派」頁沒有拜裂教');

  // 13. 存讀檔
  R.save = await ev(() => { save(); const s = JSON.parse(localStorage.getItem(SAVE_KEY)); delete s.cult.march; loadState(s); return [evIn(), S.cult.brand, S.cult.march, S.v]; });
  ok(R.save[0] === 'cult' && R.save[1] === 1 && R.save[2] === undefined && R.save[3] === 3, '存讀檔不對：' + R.save);
  R.save2 = await ev(() => { cS(); return S.cult.march; });
  ok(R.save2 === -9, '讀檔沒補預設：' + R.save2);

  // 14. 停供翻臉：逾期超過兩天就被除名、追殺值；洞口的巫祝見你就動手
  R.quit = await ev(() => {
    T.yard(); S.cult.due = day() - 8; S.cult.dawnD = -1; dawn();
    const g = jkGuards()[0]; placeNear(P, g.x + 2, g.y); for (const e of jkGuards()) monTurn(e);
    return [evIn(), !!evS().left.cult, evS().host.cult, jkGuards().some(e => e.aw), S.cult.brand];
  });
  ok(R.quit[0] === null && R.quit[1] && R.quit[2] === 30 && R.quit[3] && R.quit[4], '停供翻臉不對：' + R.quit);
  await shot('13_expelled_attack');

  // 不涉人：選單、說明裡沒有拿人供奉的字
  R.clean = await ev(() => { const s = [JSON.stringify(EVIL.cult.jobs), JSON.stringify(EVIL.cult.oath), cultPanelHTML(), helpPages().find(x => x[0] === '門派')[1]].join(); return /活人|獻人|抓人|人牲|供人/.test(s); });
  ok(!R.clean, '出現了涉人的字');

  console.log(JSON.stringify(R));
  console.log('ERRS', JSON.stringify(errs.slice(0, 8)));
  const all = fail.concat(errs);
  console.log(all.length ? 'FAIL ' + JSON.stringify(all, null, 1) : 'cult ok');
  await b.close();
  process.exit(all.length ? 1 : 0);
})();
