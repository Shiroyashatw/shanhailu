// 第 48 批 8M 寵物加深：
// 一、詞綴：貂猴鷹各 8 個、新的四種各 6 個以上；名、說明、圖示；新的 21 個逐個有作用、悶悶不樂時沒有
// 二、年資：三顆心才開始、10 天一段、共 5 段、升級後效果變大、舊存檔（沒有這幾欄）從現在起算、存讀檔還在
// 三、四個吩咐：守著（不動、換圖跟來）、去撿（只撿沒主人的）、去嚇（慢一手退一步、有冷卻、誰都不掉血）、找東西
// 四、窄道：一格寬的死路裡，跟著的、守著的都換得過去，走得出來
// 五、四種本地寵物：出得來、餌、套、馴、變成跟著你的；跟同時段的別種一天輪一種
// 六、窩、食盆、項圈；七、照玩家的按鍵走一趟
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const url = 'file://' + path.resolve(__dirname, '../index.html');
const SHOT = process.env.SHOT || '/tmp/pet2'; fs.mkdirSync(SHOT, { recursive: true });
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 }), errs = [];
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const SEED = await require('./hold')(p);   // 定住：鐘停著，用 clock.runFor 讓畫面跑，機器忙不忙都一樣（SEED=數字 換一局）
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents); await p.clock.runFor(500);
  const r = await p.evaluate(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    closePanel(); headClose(); window.CHAT_OFF = 1; SHL_TIME.weatherHere = () => 'clear'; const NEW = ['xmya', 'xmtu', 'xmli', 'xmgui'];
    const at = (h, d) => { S.t = (d === undefined ? Math.floor(S.t / 1440) : d) * 1440 + h * 60; };
    const rest0 = () => { P.fat = 0; P.sat = 90; P.thirst = 0; P.hp = maxHp(); P.wanted = 0; P.bleed = P.poison = 0; P.cold = 0; delete P.el; };
    const clearMon = () => { for (const e of S.ents) if (e.k === 'mon') e.dead = e.hid = 1; };
    const spot = () => { for (let y = 10; y < MH - 10; y += 2) for (let x = 10; x < MW - 10; x += 2) if (!ROAD[K(x, y)] && !inTown(x, y) && [-3, -2, -1, 0, 1, 2, 3].every(j => [-1, 0, 1].every(i => passable(x + j, y + i) && !elWater(K(x + j, y + i)) && !entAt(x + j, y + i)))) { P.x = x; P.y = y; return [x, y]; } return null; };
    const go = (m) => { if (mapId() !== m) gotoMap(m, 50, 40); clearMon(); const s = spot(); headClose(); closePanel(); PW_LAST = null; pwStep(); return s; };
    const noPets = () => { S.pw.list = S.pw.list.filter(e => e.ps === 'stray'); };
    const mk = (kind, o) => { noPets(); const e = pwAdd(kind, Object.assign({ xp: 40 }, o)); e.full = S.t + 9e5; return e; };
    const kindOf = (c) => Object.keys(PW_KINDS).find(k => PW_KINDS[k].pool.includes(c));
    const put = (c, lv) => { const e = mk(kindOf(c), { af: [c], bad: '' }); if (lv) e.lv = { [c]: lv }; return e; };
    const has = (t) => S.log.slice(-8).some(l => t.test(l.t));
    rest0(); at(10, 6); P.gold = 5000; go('wild');

    // 一、數目與字
    for (const k of ['dog', 'cat', 'diao', 'hou', 'ying']) ok(PW_KINDS[k].pool.length === 8, k + ' 不是 8 個詞綴');
    for (const k of NEW) ok(PW_KINDS[k].pool.length >= 6 && new Set(PW_KINDS[k].pool).size === PW_KINDS[k].pool.length && PW_KINDS[k].pool.every(c => PW_AF[c]), k + ' 的詞綴不夠或重複');
    ok(Object.keys(XM_AF).length === 21 && Object.keys(XM_AF).every(c => kindOf(c) && PW_AF[c].n.length <= 4 && PW_AF[c].d.length <= 14 && SHL_ICONS.has('pwa_' + c) && EC_PW['pwa_' + c]), '新詞綴的名、說明或圖示不對');
    ok(Object.keys(HB).filter(k => /^xm_/.test(k)).every(k => icoURL(HB[k][0])), '吩咐的圖示不對');
    // 圖：每種三個毛色、每個姿勢都畫得出來，走路四格不全一樣，三種項圈不一樣
    for (const k of NEW) for (let c = 0; c < 3; c++) {
      const s = pwSpr(k, c, 1), u = (im) => im.toDataURL(); ok(new Set(s.side.slice(1).map(u)).size >= 3 && new Set(s.down.slice(1).map(u)).size >= 3 && new Set(s.up.slice(1).map(u)).size >= 3 && u(s.sit[0]) !== u(s.sit[1]) && u(s.sleep[0]) !== u(s.sleep[1]), k + c + ' 走坐睡的格子不對');
      ok(new Set([0, 1, 2].map(q => u(pwSpr(k, c, q).face))).size === 3, k + c + ' 項圈看不出來');
    }

    // 新詞綴逐個：有作用；悶悶不樂時沒有；升級後更強
    const R0 = pwRnd, both = (c, f, cmp) => {
      const e = put(c), v1 = f(e); e.lv = { [c]: 5 }; const v5 = f(e); e.lv = {}; e.full = S.t - 1; const v0 = f(e); e.full = S.t + 9e5;
      out[c] = [v0, v1, v5]; ok(cmp(v1, v0), c + ' 沒作用 ' + out[c]); ok(v1 === v5 ? /yin|tao/.test(c) : cmp(v5, v1), c + ' 升級沒變強 ' + out[c]);
    };
    const gt = (a, b) => a > b, lt = (a, b) => a < b, cnt = (id, f) => { const n = countItem(id); f(); return countItem(id) - n; };
    both('xm_yin', () => fishBiteP(null, null), gt);
    both('xm_an', () => { const k = K(P.x + 1, P.y), g = GR[k]; GR[k] = G.WATER; const v = SHL_TIME.stealthMult(); GR[k] = g; return v; }, lt);
    both('xm_qing', () => gatherFat('ore'), lt); both('xm_wen', () => hurtMult(), lt); both('xm_tuo', () => carryCap(), gt); both('xm_feng', () => wxPace(), gt);
    { const g = GR[K(P.x, P.y)], q = GPACE[g]; GPACE[g] = .5; both('xm_shui', () => wxPace(), gt); if (q === undefined) delete GPACE[g]; else GPACE[g] = q; }
    both('xm_zhu', () => { clearMon(); P.fat = 80; rest(1); return P.fat; }, lt); both('xm_yang', () => { clearMon(); P.sat = 90; P.hp = 10; rest(1); return P.hp; }, gt); rest0();
    // 有機率的：把骰子固定在門檻兩邊
    const chance = (c, p1, f) => { const e = put(c); pwRnd = () => p1 - .001; const a = f(); pwRnd = () => p1 + .001; const b0 = f(); e.lv = { [c]: 1 }; const c1 = f(); e.full = S.t - 1; pwRnd = () => 0; const d = f(); pwRnd = R0; ok(a > d && b0 === d && c1 > d, c + ' 的機率不對 ' + [a, b0, c1, d]); };
    chance('xm_diao', XM_N.DIAO, () => cnt('river_fish', () => fishLand('river_fish', null)));
    chance('xm_pao', XM_N.PAO, () => cnt('radish', () => gatherYield({ kind: 'herb', item: 'herb_zx', skill: 'cai' })));
    chance('xm_qiao', XM_N.QIAO, () => { const D = SHL_CRAFT_DATA, q = D.GATHER_GRADE; D.GATHER_GRADE = Object.assign({}, q, { blue: 0, perLv: 0, rare: 0, special: {} }); const g = gatherGrade('herb_zx', 'cai'); D.GATHER_GRADE = q; return g === 'blue' ? 1 : 0; });
    chance('xm_dan', XM_N.DAN, () => cnt('egg', () => pwDaily(1)));
    // 摘高：走過樹旁；一天最多三顆
    { put('xm_zhai'); const k = K(P.x, P.y - 1), o = OB[k]; OB[k] = O.TREE; pwRnd = () => 0; const n = cnt('berry', () => { for (let i = 0; i < 8; i++) { P.x += i % 2 ? 1 : -1; pwStep(); } }); pwRnd = R0; OB[k] = o; ok(n >= 1 && n <= XM_N.ZHAI_MAX, '摘高不對 ' + n); }
    // 小地圖：看得到採集點、魚影（悶悶不樂時沒有）
    const dots = (col) => { let n = 0; const f0 = mctx.fillRect; mctx.fillRect = function (x, y, w) { if (w === 2 && this.fillStyle === col) n++; return f0.apply(this, arguments); }; drawMini(); mctx.fillRect = f0; return n; };
    { const k = Object.keys(NODE_AT).map(Number).find(k => canGather(k) && passable(k % MW, ((k / MW) | 0) + 1)), x0 = P.x, y0 = P.y; P.x = k % MW; P.y = ((k / MW) | 0) + 1; const e = put('xm_lu'), a = dots('#b8f06a'); e.full = 0; ok(a > 0 && dots('#b8f06a') === 0, '認草沒點出來 ' + a); P.x = x0; P.y = y0; }
    { const s = fishSpotsLive()[0]; if (s) { const x0 = P.x, y0 = P.y; P.x = s.x; P.y = s.y - 1; const e = put('xm_ying'), a = dots('#a8e8ff'); e.full = 0; ok(a > 0 && dots('#a8e8ff') === 0, '看魚影沒點出來'); P.x = x0; P.y = y0; } else ok(0, '灰窯沒有魚影可試'); }
    // 油羽：淋雨不濕，跳水照濕
    { const e = put('xm_you'); delete P.el; elOn(P, 'wet', null, { rain: 1, quiet: 1 }); ok(!elHas(P, 'wet'), '油羽還是淋濕'); elOn(P, 'wet', null, { quiet: 1 }); ok(elHas(P, 'wet'), '油羽連跳水都不濕'); delete P.el; e.full = 0; elOn(P, 'wet', null, { rain: 1, quiet: 1 }); ok(elHas(P, 'wet'), '悶悶不樂油羽還有用'); delete P.el; }
    // 討喜
    // 節慶、怪談那些閒話是擲骰子先說的，說了那句就還沒算「見過面」：多聊幾次到算進去為止
    { const n = S.ents.find(q => q.k === 'npc' && !q.dead && !DEF[q.def].guard && !childIs(q)), t = () => { for (let i = 0; i < 40; i++) { n.aff = 0; n.talkDay = 0; talkLine(n); if (n.aff) break; } return n.aff; }; const e = put('xm_tao'), a = t(); e.full = 0; const c = t(); ok(a > c, '討喜沒作用 ' + [a, c]); }
    // 示警：一個敵人一天一次
    { put('xm_jing'); clearMon(); const m = mkMon('wolf', P.x + 3, P.y, 'xmt1'); m.aw = 1; S.ents.push(m); S.pw.xm = null; const n0 = S.log.length; pwStep(); const a = has(/靠近了/); const L = S.log.length; pwStep(); ok(a && S.log.length === L, '示警不對 ' + [n0, a]); m.dead = 1; }
    // 破霧：8E 的 xeSight 在就接上
    out.fog = typeof xeSight === 'function';

    // 二、年資
    { const e = mk('dog', { af: ['ye', 'nie'], bad: '', xp: 5 }); xmDaily(30); ok(!e.yd && xmPend(e) === 0 && !xmRow(e).some(o => o.act === 'xm_up'), '還沒三顆心就算年資');
      e.xp = 40; xmDaily(9); ok(xmYears(e) === 0, '9 天就一段'); xmDaily(1); ok(xmYears(e) === 1 && xmPend(e) === 1 && has(/1 段年資/) && xmRow(e).some(o => o.act === 'xm_up'), '10 天沒有一段');
      const v0 = SHL_TIME.stealthMult(); ok(xmUp(e, 'nie') && !xmUp(e, 'nie') && !xmUp(e, 'hu') && e.lv.nie === 1, '升級的次數不對'); ok(SHL_TIME.stealthMult() < v0, '升了躡足沒變強');
      xmDaily(500); ok(e.yd === 50 && xmYears(e) === 5 && xmPend(e) === 4, '年資封頂不對 ' + e.yd); for (let i = 0; i < 9; i++) xmUp(e, 'ye'); ok(xmUsed(e) === 5 && e.lv.ye === 4, '升超過 5 級');
      const s = serialize(); ok(loadState(s) && pwCur().lv.ye === 4 && pwCur().yd === 50, '存讀檔年資不見了');
      // 舊存檔：三顆心、沒有新的幾欄
      const o = JSON.parse(s); for (const q of o.pw.list) for (const k of ['yd', 'lv', 'wait', 'sc', 'q']) delete q[k]; delete o.pw.xm; ok(loadState(JSON.stringify(o)), '舊存檔讀不進來');
      const f = pwCur(); ok(xmYears(f) === 0 && xmPend(f) === 0 && pwLv('nie') === 0 && pwAmt('ye', 2) === 2, '舊存檔的年資不是從零起算'); S.pw.d = day(); S.t += 1440 * 10; f.full = S.t + 9e5; pwStep(); ok(xmYears(f) === 1, '舊存檔過 10 天沒有一段 ' + f.yd); }

    // 三、吩咐
    go('wild'); rest0(); at(10);
    { const e = mk('dog', { af: ['xiu'], bad: '' }); S.gitems = []; pwStep(); clearMon(); const [x0, y0] = [P.x, P.y];
      pwRing(e); ok(headRows()[0].some(o => o.act === 'xm_cmd'), '頭上沒有「吩咐」'); headDo('xm_cmd'); const c = headActive(headRows()); ok(c.map(o => o.act).join() === 'xm_wait,xm_pick,xm_scare,xm_find' && c[1].dis && c[2].dis && !eyesOn(), '吩咐那一圈不對'); headDo('ring_back'); ok(headRows().length === 1, '返回沒回上一圈');
      // 守著：走開六步不動，本事停掉；叫得回來；換圖跟來
      pwRing(e); headDo('xm_cmd'); headDo('xm_wait'); const w = [e.x, e.y]; ok(e.wait && !HEAD, '守著沒生效'); for (let i = 0; i < 6; i++) { P.y += 1; pwStep(); } ok(e.x === w[0] && e.y === w[1] && !pwHas('xiu'), '守著還是跑了'); ok(JSON.parse(serialize()).pw.list.some(q => q.wait), '守著沒存');
      P.x = x0; P.y = y0; pwRing(e); ok(headRows()[0].some(o => o.act === 'pw_go'), '守著的沒有「跟上」'); headDo('pw_go'); ok(!e.wait && e.ps === 'follow', '叫不回來');
      xmWait(e); gotoMap('xikou', 50, 40); ok(pwCur() === e && !e.wait && e.m === 'xikou', '換了圖沒跟來'); go('wild'); clearMon();
      // 去撿：最近的、沒主人的；別人的不撿
      const [px, py] = [P.x, P.y]; S.gitems = [{ x: px + 2, y: py, id: 'bread', n: 2, z: 0 }]; ok(!xmPickAt(e), '會去撿別人的東西'); S.gitems.push({ x: px + 3, y: py, id: 'bread', n: 2, z: -1 }); pwRing(e); headDo('xm_cmd'); ok(!headActive(headRows())[1].dis, '有東西還是灰的'); const t0 = S.t; ok(cnt('bread', () => headDo('xm_pick')) === 2 && S.gitems.length === 1 && S.t > t0, '沒叼回來'); ok(mdist(e, P) <= 2 || e.m !== mapId(), '叼完沒回來'); S.gitems = [];
      // 找東西
      S.gitems = [{ x: px + 2, y: py + 1, id: 'bread', n: 1, z: -1 }]; xmFind(e); ok(XM_MK && XM_MK.x === px + 2 && has(/約 3 步有乾餅/), '找東西不對'); P.x = px + 2; P.y = py; drawMini(); ok(!XM_MK, '走到了黃點還在'); P.x = px; P.y = py; S.gitems = [];
      const n = xmFindAt(); ok(!n || n.d <= XM_N.FIND_R, '找得太遠');
      // 去嚇
      clearMon(); pwPlace(e); const m = mkMon('wolf', px + 2, py, 'xmt2'); m.aw = 1; m.bar = 90; S.ents.push(m); const hp = [m.hp, P.hp, e.hp]; ok(xmScareAt(e) === m, '看不到狼'); const s0 = JSON.stringify([m.x, m.y]); let bb = null; const T0 = endTurn; endTurn = function () { bb = m.bar; return T0.apply(this, arguments); }; xmScare(e);   // bb：嚇完那一刻的行動條
      ok(bb < 0 && m.bar < 100 && m.x > px + 1 && m.hp === hp[0] && P.hp === hp[1] && e.hp === hp[2] && !S.ents.includes(e), '去嚇不對 ' + [m.bar, m.hp, P.hp]); out.scare = [s0, m.x, m.y, m.bar]; const bar = m.bar = 50; xmScare(e); ok(m.bar === bar && has(/沒有要嚇/), '沒有冷卻'); S.t += 61; m.x = px + 2; m.y = py; bb = 9; xmScare(e); endTurn = T0; ok(bb < 0, '冷卻過了還不能嚇');
      e.sc = 0; const e2 = put('xm_li'); xmScare(e2); ok(e2.sc - S.t < XM_N.SCARE_CD, '長鳴冷卻沒變短'); m.dead = 1;
      const s1 = mk('dog', { af: ['xiu'], bad: 'dan' }); ok(xmCmdRow(s1)[2].dis && /膽小/.test(xmCmdRow(s1)[2].extra), '膽小的還敢去嚇'); s1.full = 0; ok(xmCmdRow(s1).slice(1).every(o => o.dis) && !xmCmdRow(s1)[0].dis, '鬧脾氣還聽話'); }

    // 四、窄道：一格寬、盡頭是死路；跟著的與守著的都不擋路；鎮民走上來也不擋
    { go('wild'); clearMon(); S.gitems = []; const [cx, cy] = [P.x, P.y], keep = []; const set = (x, y, o) => { const k = K(x, y); keep.push([k, OB[k]]); OB[k] = o; };
      for (let i = -3; i <= 3; i++) { set(cx + i, cy - 1, O.CLIFF); set(cx + i, cy + 1, O.CLIFF); } set(cx + 3, cy, O.CLIFF); ok(!passable(cx, cy - 1), '窄道沒搭好');
      for (const wait of [0, 1]) {
        const e = mk('xmgui', { af: ['kan'], bad: '' }); P.x = cx - 3; P.y = cy; e.m = mapId(); e.x = cx - 2; e.y = cy; e.wait = wait; PW_TR.length = 0; PW_LAST = null; P.face = [1, 0];
        let n = 0; for (let i = 0; i < 9 && P.x < cx + 2; i++) { tryMove(1, 0); n++; } ok(P.x === cx + 2, `窄道走不進去（${wait ? '守著' : '跟著'}）${P.x - cx}`); ok(n <= 6, '窄道裡換位多花了步 ' + n);
        n = 0; for (let i = 0; i < 9 && P.x > cx - 3; i++) { tryMove(-1, 0); n++; } ok(P.x === cx - 3 && n <= 6, `窄道走不出來（${wait ? '守著' : '跟著'}）${P.x - cx} ${n}`); ok(!(e.x === P.x && e.y === P.y), '疊在一起'); ok(!HEAD, '換位時彈出了按鈕');
        if (wait) { ok(e.wait, '換位以後不守了'); P.x = cx - 3; e.x = cx; e.y = cy; const q = S.ents.find(z => z.k === 'npc' && !z.dead), q0 = [q.x, q.y]; q.x = cx; q.y = cy; pwStep(); ok(!(e.x === cx && e.y === cy), '鎮民走到牠那一格沒讓開'); q.x = q0[0]; q.y = q0[1]; }
      }
      for (const [k, o] of keep.reverse()) OB[k] = o; }

    // 五、四種本地寵物
    const hourOf = (ph) => [...Array(24).keys()].find(h => SHL_TIME.phaseOf(Math.floor(S.t / 1440) * 1440 + h * 60) === ph), zone = { xmya: 'dongshan', xmtu: 'beishan', xmli: 'nanshan', xmgui: 'haiwai' };
    for (const id of NEW) for (const m of ZQ_CATCH[id].maps) {
      gotoMap(m, 50, 40); noPets(); const c = ZQ_CATCH[id]; ok(regionOf(m) === zone[id], `${m} 不在${zone[id]}（${regionOf(m)}）`); ok(spot(), m + ' 沒有空地'); rest0();
      const kinds = new Set(); for (let d = 0; d < 4; d++) { S.ents.filter(e => e.zq).forEach(e => { e.dead = e.hid = 1; }); zqS().cd = {}; at(hourOf(c.ph[0]), 10 + d); for (let i = 0; i < 5 && !zqHere(); i++) zqHour(); if (zqHere()) kinds.add(zqHere().zq); }
      ok(kinds.has(id), `${m} 四天都沒有${c.n}：${[...kinds]}`); out['wild_' + m] = [...kinds].join();
      ok(ITEMS[c.bait] && pwEats(id, c.bait), id + ' 不吃自己的餌');
    }
    for (const id of NEW) {
      gotoMap(ZQ_CATCH[id].maps[0], 50, 40); noPets(); clearMon(); spot(); rest0(); const e = zqSpawn(ZQ_CATCH[id], [P.x + 2, P.y]); addItem('zq_lasso', 1); window.ZQ_HIT = 1; window.ZQ_SEQ = Array(9).fill('好'); useItem(P.inv.findIndex(i => i.id === 'zq_lasso'));
      ok(PANEL && PANEL.zq && ZQ_T.need === ZQ_CATCH[id].rounds && panelEl.querySelector('.who img').src === syFaceURL(id), id + ' 套了沒開馴服'); if (!PANEL) continue; PANEL.on.go.call(PANEL); PANEL.on.done.call(PANEL);
      const f = pwCur(); ok(f && f.kind === id && pwHearts(f) === 1 && f.af.every(c => PW_KINDS[id].pool.includes(c)) && e.dead && !PANEL, id + ' 馴好了沒變成寵物'); if (!f) continue; ok(eName(f) || f.n, id + ' 沒名字');
      pwRing(f); ok(HEAD && !headRows()[0].some(o => DANGER_ACTS.includes(o.act)), id + ' 頭上的按鈕不對'); headClose();
    }
    window.ZQ_HIT = undefined; window.ZQ_SEQ = undefined;
    ok(pwEats('xmtu', 'radish') && !pwEats('xmtu', 'meat') && !pwEats('xmtu', 'seed_radish'), '兔子吃的不對');

    // 六、項圈、窩、食盆
    go('wild'); at(10); { const e = mk('dog', { af: ['xiu'], bad: '', xp: 5 }); S.pw.shop = {}; pwShop('wild'); const g = P.gold; panelEl.querySelector('[data-act="xm_buy"]').click(); ok(countItem('xm_quan') === 1 && g - P.gold === XM_N.QUAN, '項圈買不到'); closePanel();
      pwRing(e); headDo('xm_col'); ok(e.q === 1 && countItem('xm_quan') === 0 && pwDefId(e).endsWith('q') && DEF[pwDefId(e)], '項圈戴不上'); ok(!xmRow(e).some(o => o.act === 'xm_col'), '戴了還能再戴'); headClose(); const x = e.xp; e.patD = 0; pwPat(e); ok(e.xp === x + 3, '戴了項圈摸一下不是 +3'); }
    { const site = HOME_SITES[0], S0 = S.home; S.home = { s: { [site.id]: { f: [['xm_wo', 1, 1, 0], ['xm_pen', 2, 1, 0]], st: {} } } }; const e = mk('cat', { af: ['shu'], bad: '' }); e.ps = 'home'; e.hm = site.id; const x = e.xp; xmDaily(2); ok(e.yd === 3 && e.xp === x + 2, '窩與食盆沒作用 ' + [e.yd, e.xp - x]); S.home.s[site.id].f = []; xmDaily(2); ok(e.yd === 5 && e.xp === x + 2, '沒有窩也加成'); S.home = S0; }
    ok(HOME_FURN.xm_wo && HOME_FURN.xm_pen && OBJSPR[O.HM_XM_WO] && OBJSPR[O.HM_XM_PEN] && hmIconURL(O.HM_XM_WO), '窩或食盆沒有圖');
    ok(Object.keys(ITEMS).filter(i => /^xm_/.test(i)).length + Object.keys(HOME_FURN).filter(i => /^xm_/.test(i)).length <= 6, '新物品超過 6 樣');
    // 存檔不會一直長
    ok(xmDay().w.length <= 40 && S.pw.list.filter(pwMine).length <= PW_N.ALL_MAX, '存檔一直長');
    return { fail, out };
  });

  // 七、真的按鍵：F 對著牠 → 吩咐 → 守著；走開；回來 F → 跟上
  await p.evaluate(() => { closePanel(); headClose(); gotoMap('wild', 50, 40); for (const e of S.ents) if (e.k === 'mon') e.dead = e.hid = 1; S.t = Math.floor(S.t / 1440) * 1440 + 600; for (let y = 12; y < MH - 12; y++) { let hit = 0; for (let x = 12; x < MW - 12 && !hit; x++) if (!inTown(x, y) && [-4, -3, -2, -1, 0, 1, 2, 3, 4].every(i => passable(x + i, y) && passable(x, y + i) && !entAt(x + i, y) && !entAt(x, y + i))) { P.x = x; P.y = y; hit = 1; } if (hit) break; } S.pw.list = S.pw.list.filter(e => e.ps === 'stray'); const e = pwAdd('xmya', { af: ['an'], xp: 40 }); pwPlace(e); P.face = [e.x - P.x, e.y - P.y]; S.gitems = []; S.jailed = 0; UI.refresh(); });
  const key = async (k) => { await p.keyboard.press(k); await p.clock.runFor(260); }, K7 = [];
  const st = () => p.evaluate(() => ({ head: !!HEAD, sub: HEAD ? HEAD.sub : 0, wait: pwCur().wait || 0, x: pwCur().x, y: pwCur().y, px: P.x, py: P.y, d: mdist(P, pwCur()), acts: HEAD ? headActive(headRows()).map(o => o.act) : [] }));
  await p.clock.runFor(300); await key('f'); let q = await st(); if (!q.head) K7.push('按 F 沒開頭上的按鈕'); await p.screenshot({ path: SHOT + '/1_ring.png' });
  await key(String(q.acts.indexOf('xm_cmd') + 1)); q = await st(); if (q.sub !== 4) K7.push('數字鍵沒進吩咐 ' + JSON.stringify(q)); await p.screenshot({ path: SHOT + '/2_cmd.png' });
  await key('1'); q = await st(); if (!q.wait || q.head) K7.push('守著按不到'); const w = q;
  const dir = q.x !== q.px ? (q.x < q.px ? 'ArrowRight' : 'ArrowLeft') : q.y < q.py ? 'ArrowDown' : 'ArrowUp', back = { ArrowRight: 'ArrowLeft', ArrowLeft: 'ArrowRight', ArrowUp: 'ArrowDown', ArrowDown: 'ArrowUp' }[dir];
  for (let i = 0; i < 2; i++) await key(dir); q = await st(); if (q.x !== w.x || q.y !== w.y || q.d < 2) K7.push('走開牠沒守在原地 ' + JSON.stringify(q)); await p.screenshot({ path: SHOT + '/3_wait.png' });
  for (let i = 0; i < 9 && (await st()).d > 1; i++) await key(back); await key('f'); q = await st(); const j = q.acts.indexOf('pw_go'); if (j < 0) K7.push('守著的頭上沒有跟上 ' + JSON.stringify(q)); else { await key(String(j + 1)); q = await st(); if (q.wait) K7.push('叫不回來'); }
  r.fail.push(...K7);
  await b.close();
  const bad = r.fail.concat(errs); console.log('pet2', JSON.stringify(r.out)); console.log(bad.length ? 'FAIL\n' + bad.join('\n') : 'OK'); process.exit(bad.length ? 1 : 0);
})();
