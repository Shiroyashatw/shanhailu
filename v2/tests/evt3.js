// V2-TB 大事件兩件：斷路幫火併、白虎軍換防。觸發條件、各階段、看得到的擺設、正路、暗路、不管的後果、結局名與世間誌、
// 「大事」頁、狀態牌、傳聞、告示、說明頁、物件說明、存讀檔。用法：node v2/tests/evt3.js [截圖資料夾]
const { chromium } = require('playwright');
const path = require('path');
const url = 'file://' + path.resolve(__dirname, '../index.html');
const SHOT = process.argv[2] || path.resolve(__dirname, '../../shots');
(async () => {
  require('fs').mkdirSync(SHOT, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const shot = async (name) => { await p.evaluate(() => { UI.refresh(); }); await p.waitForTimeout(500); await p.screenshot({ path: `${SHOT}/${name}.png` }); };
  const fail = [];
  let STEP = 0; const ev = async (fn, arg) => { STEP++; let r; try { r = await p.evaluate(fn, arg); } catch (e) { console.log('FAIL evt3 step ' + STEP + '\n' + fail.concat(errs).join('\n'), e.message.slice(0, 2500)); await b.close(); process.exit(1); } if (r && r.fail) fail.push(...r.fail.map(f => `[${STEP}] ${f}`)); return r; };
  await p.evaluate(() => {
    window.T = {
      fail: [], ok(c, m) { if (!c) T.fail.push(m); },
      rest() { P.fat = 0; P.sat = 100; P.hp = maxHp(); P.sick = P.sick || {}; const s = lawSt(); if (s.w || S.arrest || s.pend) { s.w = 0; s.pend = null; s.mode = null; P.wanted = 0; S.arrest = null; calmTown(); } closePanel(); headClose(); },
      dawn(d, h) { T.rest(); S.t = (d - 1) * 1440 + 354; passTime(8, { safe: 1 }); T.rest(); if (h) { S.t = (d - 1) * 1440 + h * 60 - 2; passTime(2, { safe: 1 }); } SHL_TIME._force({ wx: 'clear' }); npcSync(); T.rest(); },
      at(m, x, y) { if (mapId() !== m) gotoMap(m, x, y); const e = entAt(x, y); if (e) { const sp = DIRS.map(([a, c]) => [x + a, y + c]).find(([a, c]) => passable(a, c, e) && !entAt(a, c)); if (sp) { e.x = sp[0]; e.y = sp[1]; } } P.x = x; P.y = y; P._path = null; npcSync(); },
      near(e) { const sp = DIRS.map(([a, c]) => [e.x + a, e.y + c]).find(([a, c]) => passable(a, c) && !entAt(a, c)); if (sp) { P.x = sp[0]; P.y = sp[1]; P._path = null; } },
      bump(x, y) { T.rest(); interactObj(x, y); npcSync(); },
      obj(o) { const r = []; for (let k = 0; k < MW * MH; k++) if (OB[k] === o) r.push([k % MW, (k / MW) | 0]); return r; },
      ent(key) { return S.ents.find(e => e.ev2 === key && !e.dead); },
      head(e, act) { UI.interact(e); const h = HEAD; if (!h || !h.on || !h.on[act]) { T.fail.push(`${e.def} 頭上沒有 ${act}`); headClose(); return; } h.on[act].call(h, e); T.rest(); },
      pick(i) { const h = HEAD; if (!h || !h.opts || !h.opts[i]) { T.fail.push('小選單沒有第 ' + i + ' 項'); return; } headClose(); h.opts[i].fn(); npcSync(); },
      kill(f) { for (const e of S.ents.filter(f)) if (!e.dead) killEnt(e, P); npcSync(); },
      fresh() { S.evt.cur = null; S.evt.gap = 0; delete window.EVT_ROLL; T.rest(); },
      hist() { return S.evt.hist[0] || {}; },
      out() { const f = T.fail; T.fail = []; return { fail: f }; }
    };
    closePanel(); T.rest(); P.gold = 500; tyS(); S.evt.x.pg = { last: 1e9, off: [], title: null };   // 時疫不擲
    window.SP0 = spotted;
  });

  // 0. 觸發：火併看匪勢與流寇營、六十日一次；換防每年秋第 3 日、碰上別的大事就不辦、ACT_FAST 下不自己起、不排 20 日間隔
  await ev(() => {
    const R = twS().reg, b0 = R.B, c0 = R.crew, p0 = FEUD.P; FEUD.P = 1; R.B = 40; R.crew = Math.max(1, R.crew); feudX().last = -999;
    T.ok(feudTry(day()) === 'huiyao', '匪勢夠了火併沒擲中');
    R.B = 10; T.ok(feudTry(day()) === null, '匪勢低也擲火併'); R.B = 40;
    feudX().last = day() - 10; T.ok(feudTry(day()) === null, '火併後十天又擲'); feudX().last = -999;
    R.crew = 0; T.ok(feudTry(day()) === null, '斷路幫沒人了還火併'); R.crew = Math.max(1, c0);
    FEUD.P = 0; const k0 = dySites().filter(s => s.kind === 'camp' && s.st === 'on').length;
    T.ok(FEUD.PC * k0 >= 0, '流寇營算不出來'); FEUD.P = p0; R.B = b0;
    // 換防的日子
    const D = (yr, s, td) => yr * SHL_DATA.TIME.YEAR_DAYS + s * SHL_DATA.TIME.SEASON_DAYS + td;
    rotaX().yr = -1;
    T.ok(rotaTry(D(0, 2, 3)) === 'start', '秋第 3 日沒輪到換防');
    T.ok(rotaTry(D(0, 2, 4)) === null && rotaTry(D(0, 1, 3)) === null, '別的日子也換防');
    rotaX().yr = 0; T.ok(rotaTry(D(0, 2, 3)) === null, '一年換防兩次'); rotaX().yr = -1;
    // ACT_FAST 下（沒 EVT_RAND）秋第 3 日不自己起
    T.fresh(); T.dawn(D(0, 2, 2)); T.dawn(D(0, 2, 3)); T.ok(!evtNow(), 'ACT_FAST 下自己起了換防'); T.ok(rotaX().yr === -1, 'ACT_FAST 下記了今年換過');
    // 打開 EVT_RAND：當天清晨起事
    window.EVT_RAND = true; rotaX().yr = -1; EVT_DEFS.rotate.dawn(D(0, 2, 3)); delete window.EVT_RAND;
    T.ok(evtNow() && evtNow().key === 'rotate' && evtNow().town === 'zhenxi', '秋第 3 日沒起換防');
    // 碰上別的大事：今年不辦，記一句
    T.fresh(); evtStart('flood', 'huiyao'); rotaX().yr = -1; window.EVT_RAND = true; EVT_DEFS.rotate.dawn(D(1, 2, 3)); delete window.EVT_RAND;
    T.ok(evtNow().key === 'flood', '換防擠掉了春汛');
    T.ok(rotaX().yr === 1 && evtS().log.some(r => r.t.includes('換防延到明年')), '碰上大事沒記「延到明年」');
    T.ok(S.npc.chron.some(r => r.evt && r.evt.includes('沒有換防')), '世間誌沒記今年沒換防');
    T.fresh(); rotaX().yr = -1;
    // 新物件都有說明
    for (const o of [1310, 1311, 1312, 1313, 1314, 1315, 1320, 1321, 1322, 1323]) T.ok(ODEF[o] && ODEF[o].hint && ODEF[o].n && OBJSPR[o], `物件 ${o} 沒有說明或圖`);
    return T.out();
  });

  // 1. 火併・正路：報官帶兵端營、護送商隊；看得到兩色旗、營棚、拒馬、哨架、放哨的
  await ev(() => {
    T.fresh(); twS().reg.B = 40; const R = twS().reg; R.crew = Math.max(2, R.crew);
    const e = evtStart('feud', 'huiyao'); T.ok(e && feudSt(e) === 'talk', '火併沒開');
    T.ok(stirTags().includes('岔口火併・放話'), '狀態牌沒有火併');
    const r = rumorNew(); T.ok(r && r.kind === 'evt' && r.text.includes('雷豹'), '沒有火併的傳聞');
    T.ok(evtNote() && evtNote()[0] === '岔口匪亂', '委託榜沒有置頂告示');
    T.at('wild', 83, 50); const A = feudPos();
    T.ok(T.obj(O.FEUD_FLAG).length === 2 && T.obj(O.FEUD_SHED).length === 2 && T.obj(O.FEUD_POST).length === 2, `旗、棚、哨架不對 ${T.obj(O.FEUD_FLAG).length} ${T.obj(O.FEUD_SHED).length} ${T.obj(O.FEUD_POST).length}`);
    T.ok(A.bar.every(([a, c]) => OB[K(a, c)] === O.CHEVAL), '岔口沒有拒馬');
    T.ok(T.ent('fdl_hu') && T.ent('fdl_sh') && T.ent('fdw0') && T.ent('fdcv'), '頭目、放哨的、行商沒站出來');
    const h = objHint(K(...A.hu.flag)); T.ok(h && h.act === '攻營' && !h.off, '旗的說明不對 ' + JSON.stringify(h));
    const hs = objHint(K(...A.hu.shed)); T.ok(hs && hs.off && hs.need, '沒投靠也能燒棚 ' + JSON.stringify(hs));
    return T.out();
  });
  await p.evaluate(() => { T.at('wild', 83, 51); });
  await shot('feud1_talk');
  await ev(() => {
    const e = evtNow(), x = e.d, A = feudPos();
    // 報官：灰窯鎮衙的里正
    const zhou = S.ents.find(o => o.def === 'np_zhou' && !o.dead); T.ok(zhou, '里正不在');
    if (zhou) { T.near(zhou); T.head(zhou, 'fe_report'); }
    T.ok(x.report === 'np_zhou' && feudSquad().length === 3, '報官沒撥兵 ' + feudSquad().length);
    T.ok(feudSquad().every(s => s.follow), '兵不跟著走');
    // 攻雷豹的營
    T.at('wild', A.hu.flag[0], A.hu.flag[1] + 1); feudSquad().forEach((s, i) => { s.x = P.x - 1 + i; s.y = P.y + 1; });
    const g0 = P.gold, r0 = repOf('dawn'); T.bump(...A.hu.flag); T.pick(0);
    T.ok(x.fight.hu && S.ents.some(o => o.fdC === 'hu' && !o.dead), '撞旗沒打起來');
    return T.out();
  });
  await shot('feud2_raid');
  await ev(() => {
    const e = evtNow(), x = e.d, g0 = P.gold, r0 = repOf('dawn');
    T.kill(o => o.fdC === 'hu');
    T.ok(x.razed.hu && x.sq === 1 && P.gold > g0 && repOf('dawn') > r0, `端營沒算 razed=${x.razed.hu} sq=${x.sq} 錢 ${P.gold - g0}`);
    T.ok(!T.ent('fdl_hu') && T.obj(O.FEUD_BURN).length === 1, '端了的營還有人或棚沒倒');
    // 護送商隊
    T.rest(); const cv = T.ent('fdcv'); T.ok(cv, '沒有不敢上路的行商');
    if (cv) { T.near(cv); T.head(cv, 'fe_esc'); }
    T.ok(x.escOn && S.ents.some(o => o.fdEsc && !o.dead), '護送路上沒人攔');
    const g1 = P.gold, s0 = repOf('star'); T.kill(o => o.fdEsc);
    T.ok(x.esc === 1 && P.gold - g1 === FEUD.PAY.esc && repOf('star') > s0, '護送沒算 ' + x.esc);
    npcSync(); T.ok(!T.ent('fdcv'), '今天護送過了行商還在');
    // 火併：每天輸的少一個、地上多一具
    T.dawn(e.born + 3, 10); T.ok(feudSt(e) === 'war' && x.bodies === 0, `沒進火併或端了一邊還在打 ${feudSt(e)} ${x.bodies}`);
    T.at('wild', 80, 52); T.ok(T.obj(O.FEUD_BODY).length === x.bodies + 1, '地上的草蓆數不對 ' + T.obj(O.FEUD_BODY).length);
    T.ok(stirTags().includes('岔口火併・火併'), '狀態牌沒換到火併');
    facPanel('evt'); const body = document.body.innerHTML; T.ok(PANEL && body.includes('斷路幫火併') && body.includes('雷豹') && body.includes('你帶兵端的'), '大事頁沒有火併');
    return T.out();
  });
  await shot('feud3_panel');
  await ev(() => {
    closePanel(); const e = evtNow(); T.dawn(e.born + 5, 10);
    T.ok(feudSt(e) === 'crown' && e.d.win === 'sh', '端了雷豹立威的不是魏九 ' + e.d.win);
    T.at('wild', 80, 52); const A = feudPos();
    T.ok(OB[K(...A.sign)] === O.FEUD_SIGN && T.obj(O.FEUD_POST).length === 0, '立威沒有木牌或哨架沒撤');
    return T.out();
  });
  await p.evaluate(() => { const A = feudPos(); T.at('wild', A.sign[0], A.sign[1] + 2); });
  await shot('feud4_crown');
  await ev(() => {
    const e = evtNow(); T.dawn(e.born + 6, 10);
    T.ok(!evtNow() && T.hist().key === 'feud' && T.hist().name === '剿一留一', '結局不是剿一留一 ' + JSON.stringify(T.hist()));
    T.ok(S.npc.chron.some(r => r.evt && r.evt.includes('火併')), '世間誌沒記火併');
    T.ok(S.evt.gap > day(), '火併結束沒排 20 日間隔');
    T.ok(feudX().boss === 'sh' && feudX().risk >= day() && QQ.FEE === 4 && QQ.FEE_HI === 4, '魏九當家買路錢沒變四兩');
    restock(); T.ok(!S.shops.heitan_0 || S.shops.heitan_0.some(r => r.id === 'ration'), '魏九當家黑攤沒多貨');
    T.ok(feudSquad().length === 0, '事完了兵還跟著');
    return T.out();
  });

  // 2. 火併・暗路：投靠魏九、賣兵器（兩邊賣被認出來翻臉）、夜裡燒雷豹的棚；魏九贏＝功臣上位，以後不收買路錢
  await ev(() => {
    T.fresh(); Object.assign(feudX(), { last: -999, risk: 0, boss: '', hero: '' }); twS().reg.crew = Math.max(2, twS().reg.crew);
    const e = evtStart('feud', 'huiyao'), x = e.d, A = feudPos(); T.at('wild', 83, 50);
    const sh = T.ent('fdl_sh'); T.near(sh); T.head(sh, 'fe_join'); T.ok(x.ally === 'sh', '投靠沒算');
    const zhou = S.ents.find(o => o.def === 'np_zhou' && !o.dead); T.ok(!WK_TALK.some(f => f(zhou).some(r => r.act === 'fe_report')), '投靠了還能報官');
    addItem('blade_short', 1); addItem('blade_short', 1); const g0 = P.gold, pr = feudPrice(feudArm());
    T.near(sh); T.head(sh, 'fe_sell'); T.ok(x.sold.sh === 1 && P.gold - g0 === pr, `賣兵器沒算或價錢不對 ${P.gold - g0}／${pr}`);
    // 夜裡燒雷豹的棚（沒人看見）
    spotted = () => []; const pw = x.pw.hu; T.at('wild', A.hu.shed[0] + 1, A.hu.shed[1] + 1);
    const h = objHint(K(...A.hu.shed)); T.ok(h && h.act === '放火' && !h.off, '投靠了還不能燒棚 ' + JSON.stringify(h));
    T.bump(...A.hu.shed); spotted = SP0;
    T.ok(x.burnt.hu && x.pw.hu === pw - FEUD.BURN && x.help === 1 && T.obj(O.FEUD_BURN).length === 1, '放火沒算');
    // 賣給雷豹：賣過對面，被認出來翻臉
    const hu = T.ent('fdl_hu'); window.EVT_ROLL = 0; T.near(hu); T.head(hu, 'fe_sell'); delete window.EVT_ROLL;
    T.ok(x.sold.hu === 1 && x.foe.hu && S.ents.some(o => o.fdC === 'hu' && !o.dead), '兩邊賣沒翻臉');
    return T.out();
  });
  await shot('feud5_dark');
  await ev(() => {
    const e = evtNow(), x = e.d; T.kill(o => o.fdC === 'hu');
    T.ok(x.razed.hu && x.help === 3 && x.sq === 0, '替魏九端了雷豹沒算出力 ' + x.help);
    const g0 = P.gold; T.dawn(e.born + 6, 10);
    T.ok(T.hist().name === '功臣上位' && feudX().hero === 'sh' && P.gold - g0 >= FEUD.PAY.loot, '幫魏九贏了不是功臣上位 ' + T.hist().name);
    T.dawn(day() + 1, 10); T.ok(qqS().paid === day() && qqFree(), '功臣過岔口還收錢');
    return T.out();
  });

  // 3. 火併・不管：雷豹贏＝血手當家，買路錢漲、劫道更多、岔口流寇營加倍
  await ev(() => {
    T.fresh(); Object.assign(feudX(), { last: -999, risk: 0, boss: '', hero: '' }); twS().reg.crew = Math.max(2, twS().reg.crew);
    const e = evtStart('feud', 'huiyao'); e.d.pw = { hu: 9, sh: 1 };
    window.EVT_ROLL = 0; T.dawn(e.born + 3, 10); T.ok(e.d.bodies === 2 && e.d.men.sh === 1, `火併兩天沒倒人 ${e.d.bodies} ${e.d.men.sh}`);
    T.dawn(e.born + 6, 10); delete window.EVT_ROLL;
    T.ok(T.hist().name === '血手當家' && T.hist().res === 'grim', '不管火併雷豹沒當家 ' + T.hist().name);
    T.ok(feudX().boss === 'hu' && QQ.FEE > FEUD_FEE0[0] && DEF.qq_boss.n.includes('雷豹'), '雷豹當家買路錢沒漲');
    const X = feudX(), rk = X.risk, w1 = (dyEvW('trader') || {}).w, c1 = pCamp('gd');
    Object.assign(X, { risk: 0, boss: '' }); const w0 = (dyEvW('trader') || {}).w, c0 = pCamp('gd'); Object.assign(X, { risk: rk, boss: 'hu' });
    T.ok(!w0 || Math.abs(w1 / w0 - 3) < 0.01, `劫商隊沒變多 ${w0}→${w1}`);
    T.ok(!c0 || Math.abs(c1 / c0 - 2) < 0.01, `岔口流寇營沒加倍 ${c0}→${c1}`);
    X.risk = 0; T.ok(!w0 || Math.abs((dyEvW('trader') || {}).w / w0 - 1.5) < 0.01, '路險過了雷豹當家劫道沒多');
    Object.assign(feudX(), { boss: '', hero: '' }); npcSync(); T.ok(QQ.FEE === FEUD_FEE0[0], '當家清掉買路錢沒還原');
    return T.out();
  });

  // 3b. 頭目的樣子與打法；一邊被端後剩下那邊掃場；談不成；沒兵了再報官，一網打盡
  await ev(() => {
    T.fresh(); Object.assign(feudX(), { last: -999, risk: 0, boss: '', hero: '' }); twS().reg.crew = Math.max(3, twS().reg.crew);
    const e = evtStart('feud', 'huiyao'), x = e.d, A = feudPos(); T.at('wild', 83, 50);
    const L = DEF.fe_hu.look.fd, W = DEF.fe_sh.look.fd;
    T.ok(L && W && L.f === 0 && W.f === 1 && L.big && W.big && DEF.fe_m_hu.look.fd.f === undefined, '頭目沒有令旗、體型，或嘍囉也有');
    const px = (c) => c.getContext('2d').getImageData(0, 0, 16, 16).data.join(','), lk = DEF.fe_hu.look;
    T.ok(px(charSprite(lk)) !== px(charSprite(Object.assign({}, lk, { fd: undefined }))), '頭目的圖跟沒加東西的一樣');
    T.ok(T.ent('fdm_sh_1') && T.ent('fdm_sh_1').def === 'fe_m_nu' && T.ent('fdm_hu_0').def === 'fe_m_hu', '魏九沒有弩手或雷豹的人不拿大刀');
    T.ok(FOE.fd_hu.hp > FOE.qq_tou.hp && FOE.fd_hu.spd < FOE.bandit.spd && FOE.fd_hu.heavy[0] > FOE.bandit.heavy[0], '雷豹不是血厚慢重');
    T.ok(FOE.fd_sh.hp < FOE.qq_tou.hp && FOE.fd_sh.pat.includes('poison') && FOE.fd_nu.pat.includes('chant') && FOE.fd_nu.spell, '魏九不撒毒或弩手不會射');
    // 報官、帶兵端雷豹：雷豹是會狂怒的頭目、手下拿大刀
    const zhou = S.ents.find(o => o.def === 'np_zhou' && !o.dead); T.near(zhou); T.head(zhou, 'fe_report');
    T.at('wild', A.hu.flag[0], A.hu.flag[1] + 1); feudSquad().forEach((s, i) => { s.x = P.x - 1 + i; s.y = P.y + 1; }); T.bump(...A.hu.flag); T.pick(0);
    const F = S.ents.filter(o => o.fdC === 'hu' && !o.dead), lb = F.find(o => o.mon === 'fd_hu');
    T.ok(lb && lb.boss && F.filter(o => o.mon === 'fd_dao').length === 3, '攻雷豹的營打起來的不是雷豹與刀手 ' + F.map(o => o.mon));
    if (lb) { lb.hp = Math.floor(lb.mhp / 2) - 1; bossRage(lb); T.ok(lb.rage, '雷豹殘血沒狂怒'); }
    T.kill(o => o.fdC === 'hu'); T.ok(x.razed.hu && x.sq === 1 && feudSweep() === 'sh', '端了雷豹魏九沒出來掃場');
    T.kill(o => o.fdSq); T.ok(!feudSquad().length, '兵沒倒');
    // 清晨：魏九掃場（殘營插黃旗、岔口多一道卡兩個人、勢 +1、劫道多）
    const pw = x.pw.sh; T.dawn(e.born + 1, 10); T.at('wild', 83, 50);
    T.ok(x.sweep === 1 && x.pw.sh === pw + 1 && evtS().log.some(r => r.t.includes('插上黃旗')), '掃場沒算');
    T.ok(OB[K(...A.hu.flag)] === O.FEUD_FLAG && OVAR[K(...A.hu.flag)] === 1 && objHint(K(...A.hu.flag)).off, '雷豹的殘營沒插黃旗或還能攻');
    T.ok(A.bar2.some(([a, c]) => OB[K(a, c)] === O.CHEVAL) && A.post2.every(([a, c]) => OB[K(a, c)] === O.FEUD_POST) && T.ent('fdm_sh_3') && T.ent('fdm_sh_4'), '岔口沒多設卡 ' + JSON.stringify([A.bar2.map(([a, c]) => OB[K(a, c)]), A.post2.map(([a, c]) => OB[K(a, c)]), !!T.ent('fdm_sh_3'), !!T.ent('fdm_sh_4')]));
    T.ok(A.bar.concat(A.bar2, A.post, A.post2, [A.sign]).every(([a, c]) => !ROAD[K(a, c)]), '拒馬、哨架、木牌壓在路上');
    const w1 = (dyEvW('trader') || {}).w; x.truce = 1; const w0 = (dyEvW('trader') || {}).w; x.truce = 0;
    T.ok(!w0 || Math.abs(w1 / w0 - FEUD.SWEEP_W) < 0.01, `掃場時劫道沒變多 ${w0}→${w1}`);
    facPanel('evt'); T.ok(document.body.innerHTML.includes('掃場中'), '大事頁沒寫掃場'); closePanel();
    // 找魏九談：沒談成，一天一次
    const sh = T.ent('fdl_sh'); T.near(sh); window.EVT_ROLL = 0.99; T.head(sh, 'fe_talk'); delete window.EVT_ROLL;
    T.ok(!x.truce && x.talkD === day(), '沒談成也算談妥');
    UI.interact(sh); const tr = HEAD.rows()[0].find(r => r.act === 'fe_talk'); headClose(); T.ok(tr && tr.dis, '一天能談兩次');
    // 再報官：一網打盡（魏九的人換成短刀手、弩手，岔口卡上的也一起）
    T.near(zhou); T.ok(WK_TALK.some(f => f(zhou).some(r => r.act === 'fe_report' && r.label === '再報官')), '端了一邊、沒兵了不能再報官');
    T.head(zhou, 'fe_report'); T.ok(feudSquad().length === 3, '再報官沒撥兵');
    T.at('wild', A.sh.flag[0], A.sh.flag[1] + 1); T.bump(...A.sh.flag); T.pick(0);
    const G = S.ents.filter(o => o.fdC === 'sh' && !o.dead).map(o => o.mon);
    T.ok(G.includes('fd_sh') && G.includes('fd_nu') && G.includes('fd_knife') && G.length === 6, '攻魏九的營打起來的人不對 ' + G);
    T.kill(o => o.fdC === 'sh');
    T.ok(!evtNow() && T.hist().name === '一網打盡' && T.hist().res === 'held', '端了兩處不是一網打盡 ' + JSON.stringify(T.hist()));
    return T.out();
  });

  // 3c. 魏九：毒粉石灰（中毒、命中下降）、殘血求和——收錢放他走＝收錢放人；剩下的雷豹談妥收手；不收他就跑
  await ev(() => {
    T.fresh(); Object.assign(feudX(), { last: -999, risk: 0, boss: '', hero: '' }); twS().reg.crew = Math.max(3, twS().reg.crew);
    const e = evtStart('feud', 'huiyao'), x = e.d, A = feudPos(); T.at('wild', A.sh.flag[0], A.sh.flag[1] + 1); feudRaid('sh');
    const w = S.ents.find(o => o.mon === 'fd_sh' && !o.dead); T.near(w);
    const hc = hitChance(); w.pi = 0; for (let i = 0; i < 40 && !(P.fdLime > S.t); i++) { T.rest(); P.defend = P.evade = 0; w.pi = 0; w.charged = 0; foeAct(w); }
    T.ok(P.poison > 0 && P.fdLime > S.t && hitChance() < hc - 0.15 && combatTags().includes('迷眼'), `魏九的石灰沒有中毒或迷眼 ${P.poison} ${hitChance()}／${hc}`);
    P.fdLime = 0; P.poison = 0;
    w.hp = Math.floor(w.mhp * 0.3); monTurn(w); T.ok(HEAD && HEAD.opts && HEAD.opts.length === 2, '魏九殘血沒求和');
    const g0 = P.gold; T.pick(0);
    T.ok(x.let === 'sh' && x.razed.sh && P.gold - g0 === FEUD.BRIBE && !S.ents.some(o => o.fdC === 'sh' && !o.dead) && x.sq === 0, '收錢放人沒算');
    T.ok(feudSweep() === 'hu', '放走魏九，雷豹沒掃場');
    T.dawn(e.born + 1, 10); T.at('wild', 83, 50); T.ok(x.sweep === 1 && OVAR[K(...A.sh.flag)] === 0, '雷豹沒插紅旗到魏九的殘營');
    const hu = T.ent('fdl_hu'); T.near(hu); window.EVT_ROLL = 0; T.head(hu, 'fe_talk'); delete window.EVT_ROLL; npcSync();
    T.ok(x.truce && !feudSweep() && !A.bar2.some(([a, c]) => OB[K(a, c)] === O.CHEVAL), '談妥了雷豹還在掃場');
    T.dawn(e.born + 6, 10);
    T.ok(T.hist().name === '收錢放人' && T.hist().res === 'hard' && feudX().boss === 'hu' && feudX().risk - day() === Math.ceil(FEUD.RISK / 2) - 1, '收錢放人或談妥路險減半不對 ' + JSON.stringify(T.hist()) + ' ' + (feudX().risk - day()));
    T.ok(T.hist().line.includes('收了魏九的錢') && T.hist().line.includes('收了手'), '結局沒記你做的事 ' + T.hist().line);
    // 不收：他就跑，跑遠了算他逃了
    T.fresh(); Object.assign(feudX(), { last: -999, risk: 0, boss: '', hero: '' }); twS().reg.crew = Math.max(3, twS().reg.crew);
    const e2 = evtStart('feud', 'huiyao'), A2 = feudPos(); T.at('wild', A2.sh.flag[0], A2.sh.flag[1] + 1); feudRaid('sh');
    const w2 = S.ents.find(o => o.mon === 'fd_sh' && !o.dead); P.x = 70; P.y = 50; w2.x = 71; w2.y = 50; w2.hp = Math.floor(w2.mhp * 0.3); monTurn(w2); T.pick(1);   // 空地上：往哪都跑得開
    T.ok(w2.fdRun, '不收錢魏九沒想跑');
    // 路上站著的人（閒晃的鎮民、野獸）會把他堵住、堵住就回頭打：先請開，跑完放回去
    const near2 = S.ents.filter(o => o !== w2 && mdist(o, w2) < 14).map(o => [o, o.x, o.y]); for (const [o] of near2) { o.x = 1; o.y = 1; }
    for (let i = 0; i < 30 && !e2.d.fled; i++) monTurn(w2);
    for (const [o, x, y] of near2) { o.x = x; o.y = y; }
    T.ok(e2.d.fled === 'sh' && e2.d.razed.sh && !e2.d.let, '魏九跑遠了沒算逃了 ' + mdist(w2, P));
    T.fresh();
    return T.out();
  });

  // 4. 換防・整裝：冒領餉銀、清點軍需箱、倒賣軍需
  await ev(() => {
    T.fresh(); rotaX().yr = -1; const D = 2 * SHL_DATA.TIME.YEAR_DAYS + 2 * SHL_DATA.TIME.SEASON_DAYS + 3;
    T.dawn(D - 1); window.EVT_RAND = true; S.evt.gap = 0; EVT_DEFS.rotate.dawn(D); delete window.EVT_RAND;
    const e = evtNow(); T.ok(e && e.key === 'rotate' && rotaSt(e) === 'pack', '換防沒開');
    T.ok(stirTags().includes('鎮西換防・舊軍整裝') && evtNote()[0] === '白虎軍換防', '狀態牌或告示沒有換防');
    const r = rumorNew(); T.ok(r && r.kind === 'evt' && r.text.includes('換防'), '沒有換防的傳聞');
    T.dawn(D, 10); T.at('zhenxi', 30, 30); const A = rotaPos(), x = e.d;
    T.ok(T.obj(O.ROTA_CRATE).length === 3 && T.obj(O.ROTA_FLAG).length === 1 && S.ents.filter(o => /^rto/.test(o.ev2 || '')).length === 8, '整裝的擺設不對');
    // 冒領
    const qm = S.ents.find(o => o.def === 'zx_qm' && !o.dead); T.ok(qm, '軍需官不在');
    const g0 = P.gold; window.EVT_ROLL = 0; if (qm) { T.near(qm); T.head(qm, 'ro_fraud'); } delete window.EVT_ROLL;
    T.ok(x.fraud === 1 && P.gold - g0 === ROTA.PAY.fraud, '冒領沒算');
    T.ok(!WK_TALK.some(f => f(qm).some(o => o.act === 'ro_fraud')), '冒領能一直領');
    // 清點
    T.at('zhenxi', A.crate[0][0] - 1, A.crate[0][1]); const g1 = P.gold; T.bump(...A.crate[0]); T.pick(0);
    T.ok(x.count === 1 && P.gold > g1, '清點沒算');
    // 倒賣（沒人看見）
    spotted = () => []; T.bump(...A.crate[1]); T.pick(1); spotted = SP0;
    T.ok(x.crate === 1 && P.inv.some(it => it.id === 'pot_hp' && it.st) && OB[K(...A.crate[1])] !== O.ROTA_CRATE, '倒賣軍需沒算');
    return T.out();
  });
  await p.evaluate(() => { T.at('zhenxi', 28, 27); });
  await shot('rota1_pack');
  // 5. 換防・進城：行軍隊伍與輜重車沿路走、城門口夾道、營帳、酒食桌；東口關不翻擔子
  await ev(() => {
    const e = evtNow(), x = e.d; T.dawn(e.born + 1, 10); T.ok(rotaSt(e) === 'march', '沒進新軍進城');
    T.at('zhenxi', 86, 44);
    T.ok(T.obj(O.ROTA_TENT).length === 4 && T.obj(O.ROTA_TABLE).length === 1, '營帳或酒食桌沒擺');
    T.ok(S.ents.filter(o => /^rtc/.test(o.ev2 || '')).length === 10, '城門口沒人看熱鬧');
    const col = S.ents.filter(o => o.rtCol !== undefined); T.ok(col.length === ROTA_N && col.some(o => o.rtCart), '沒有行軍隊伍或輜重車 ' + col.length);
    const h0 = col.find(o => o.rtCol === 0), p0 = [h0.x, h0.y]; for (let i = 0; i < 3; i++) npcTurn(h0);
    T.ok(h0.x !== p0[0] || h0.y !== p0[1], '行軍隊伍不會走');
    // 獻酒食
    addItem('bread', 2); const A = rotaPos(), r0 = repOf('warlord'); T.at('zhenxi', A.table[0], A.table[1] - 1); T.bump(...A.table);
    T.ok(x.toast === 1 && repOf('warlord') > r0, '獻酒食沒算');
    // 東口關不翻擔子
    addItem('pot_hp', 1, 'guan'); window.EVT_ROLL = 0.9; const g = zxLawGate(); delete window.EVT_ROLL;
    T.ok(g === false && x.smug === 1, '換防那天東口關還查 ' + x.smug);
    // 官道上也有一列
    T.at('guandao', 100, 40); T.ok(S.ents.filter(o => o.rtCol !== undefined).length === ROTA_N, '官道上沒有行軍隊伍');
    // 行軍隊伍存檔：讀檔後接著走（舊檔沒有 col 從頭排）
    const g0 = S.ents.find(o => o.rtCol === 0); for (let i = 0; i < 8; i++) npcTurn(g0);
    const t = e.d.col && e.d.col.guandao, at = [g0.x, g0.y], sv = serialize();
    ROTA_COL = null; loadState(sv); npcSync(); const g1 = S.ents.find(o => o.rtCol === 0);
    T.ok(t > ROTA_N - 1 && evtNow().d.col.guandao === t && g1 && g1.x === at[0] && g1.y === at[1] && S.ents.filter(o => o.rtCol !== undefined).length === ROTA_N, `讀檔後行軍隊伍沒接著走 t=${t} ${at} → ${g1 && [g1.x, g1.y]}`);
    const o = JSON.parse(sv); delete o.evt.cur.d.col; ROTA_COL = null; loadState(o); npcSync(); const g2 = S.ents.find(o => o.rtCol === 0);
    T.ok(g2 && (g2.x !== at[0] || g2.y !== at[1]), '舊檔（沒有 col）的行軍隊伍沒從頭排');
    return T.out();
  });
  await shot('rota2_guandao');
  await p.evaluate(() => { T.at('zhenxi', 90, 41); const h = S.ents.find(o => o.rtCol === 0); for (let i = 0; h && i < 10; i++) npcTurn(h); });
  await shot('rota3_gate');
  // 6. 換防・交接：兩隊對列交旗、名冊桌點驗（要在役白虎軍）；「大事」頁
  await ev(() => {
    const e = evtNow(), x = e.d; T.dawn(e.born + 3, 10); T.ok(rotaSt(e) === 'hand', '沒進交接');
    T.at('zhenxi', 28, 28); const A = rotaPos();
    T.ok(T.obj(O.ROTA_FLAG).length === 2 && S.ents.filter(o => /^rtn/.test(o.ev2 || '')).length === 8, '校場沒有兩隊對列');
    T.ok(!S.ents.some(o => o.rtCol !== undefined), '交接了還在行軍');
    const h = objHint(K(...A.roll)); T.ok(h && h.off && h.need.includes('從軍'), '沒從軍也能點驗');
    const M = milS(), m0 = { svc: M.svc, f: M.f, wr: M.wr }; Object.assign(M, { svc: 1, f: 'wl', wr: 2 });
    const g0 = P.gold, r0 = repOf('warlord'); T.at('zhenxi', A.roll[0] + 1, A.roll[1]); T.bump(...A.roll);
    T.ok(x.check === 1 && P.gold - g0 === ROTA.PAY.check && repOf('warlord') - r0 >= 3, '點驗沒算');
    Object.assign(M, m0);
    facPanel('evt'); const body = document.body.innerHTML; T.ok(PANEL && body.includes('白虎軍換防') && body.includes('點驗'), '大事頁沒有換防');
    return T.out();
  });
  await shot('rota4_panel');
  await p.evaluate(() => { closePanel(); T.at('zhenxi', 24, 28); });
  await shot('rota5_hand');
  // 7. 換防落幕：各取所需、不排間隔、新將領的脾氣；不管＝照例換防
  await ev(() => {
    const e = evtNow(), gap = S.evt.gap; T.dawn(e.born + 4, 10);
    T.ok(!evtNow() && T.hist().key === 'rotate' && T.hist().name === '各取所需', '換防結局不對 ' + JSON.stringify(T.hist()));
    T.ok(S.evt.gap === gap, `換防排了間隔 ${gap}→${S.evt.gap}`);
    const X = rotaX(); T.ok((X.lax === -1 || X.lax === 1) && X.until >= day() + 100, '新將領脾氣沒擲');
    T.ok(S.npc.chron.some(r => r.evt && r.evt.includes('換防')), '世間誌沒記換防');
    T.ok(!T.obj(O.ROTA_TENT).length && !S.ents.some(o => /^rt[onc]/.test(o.ev2 || '')), '換防完了擺設沒收');
    addItem('pot_hp', 1, 'guan'); const u = X.until; X.until = 0; const p0 = zxStolenP(); X.until = u; const p1 = zxStolenP();
    T.ok(p0 > 0 && Math.abs(p1 / p0 - ROTA.LAX[X.lax < 0 ? 0 : 1]) < 0.01, `東口關查贓沒跟著將領變 ${p0}→${p1}`);
    T.fresh(); const e2 = evtStart('rotate', 'zhenxi'); T.dawn(e2.born + 4, 10);
    T.ok(T.hist().name === '照例換防' && T.hist().res === 'held', '不管換防不是照例換防');
    return T.out();
  });

  // 8. 說明頁、存讀檔
  await ev(() => {
    closePanel();
    const pg = helpPages().find(x => x[0] === '火併與換防'); T.ok(pg && pg[1].includes('斷路幫火併') && pg[1].includes('白虎軍換防'), '說明頁沒有火併或換防');
    T.ok(HELP_LEAD['火併與換防'] && HELP_GROUP.some(g => g.includes('火併與換防')), '說明頁沒有導言或沒歸類');
    T.fresh(); evtStart('feud', 'huiyao'); const s1 = serialize(); loadState(s1); T.ok(evtNow() && evtNow().key === 'feud' && evtNow().d.razed, '讀檔後火併不見');
    T.fresh(); evtStart('rotate', 'zhenxi'); const s2 = serialize();
    const o = JSON.parse(s2); delete o.evt.x.fd; delete o.evt.x.rt; loadState(o);
    T.ok(evtNow() && evtNow().key === 'rotate' && feudX().boss === '' && feudX().last === -999 && rotaX().yr === -1, '舊檔沒補新欄位');
    T.dawn(day() + 1); T.ok(S.v === 3, '存檔版本變了');
    T.fresh();
    return T.out();
  });

  const all = fail.concat(errs);
  if (all.length) { console.log('FAIL evt3\n' + all.join('\n')); await b.close(); process.exit(1); }
  console.log('PASS evt3'); await b.close();
})();
