// V2-9X 連動第二輪：大事／元素／路邊地點的委託、趕集的記號、族別的說法與過節、節攤、寵物糧、坐騎說明頁、戶外長工作會被打斷。用法：node v2/tests/link9x.js [截圖資料夾]
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
(async () => {
  const shots = process.argv[2], b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = [], fail = [];
  p.setDefaultTimeout(180000);
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForFunction(() => typeof S !== 'undefined' && S && P && S.ents);
  const run = async (name, f, arg) => { const t = Date.now(); try { for (const m of await p.evaluate(f, arg)) fail.push(name + '：' + m); } catch (e) { errs.push(name + ' EVAL ' + e.message.slice(0, 500)); } if (process.env.T) console.log(name, Date.now() - t); };
  const pic = async (n) => { if (shots) { await p.waitForTimeout(500); await p.screenshot({ path: path.join(shots, n + '.png') }); } };
  const src = fs.readFileSync(path.resolve(__dirname, '../js/link9x.js'), 'utf8').match(/走失|失蹤|迷路|救人|護送|拐|孩子|小孩|時辰/g); if (src) fail.push('紅線字 ' + src);

  await p.evaluate(() => {
    closePanel(); S.tut = 0; window.CHAT_OFF = 1; SHL_TIME.wxEventAt = () => null; const Y = SHL_DATA.TIME.SEASON_DAYS;
    window.__x = { Y,
      calm() { if (PANEL) closePanel(); headClose(); S.arrest = null; P.wanted = 0; P.hp = maxHp(); P.sat = 80; P.fat = 20; P.thirst = 0; P.cold = 0; P.gold = 900; S.ents = S.ents.filter(e => e.k !== 'mon'); },
      day(ss, d, h) { S.t = (Y * 8 + ss * Y + d) * 1440 + h * 60; },   // 第三年、第幾季、季裡第幾天（從 0 算）
      go(m, xy) { SHL_TIME._force({ wx: 'clear' }); gotoMap(m, ...(xy || MAPS[m].entry || ygHub(m) || [40, 40])); this.calm(); npcSync(); },
      board(bid) { const B = QB_BOARD[bid]; this.go(B.m, [B.x, B.y + 1]); S.quests = S.quests.filter(q => q.fixed); delete qbS().d[bid]; qbGen(bid); return S.quests.filter(q => q.town === 'qb' && q.bd === bid); },
      put(bid, q) { q = Object.assign({ prog: 0, fixed: false, fm: 1 }, q, { id: 'qb' + (++S.uid), town: 'qb', bd: bid, status: 'open' }); S.quests.push(q); return q; },
      claim(q) { const B = QB_BOARD[q.bd]; this.go(B.m, [B.x, B.y + 1]); S.t = Math.floor(S.t / 1440) * 1440 + 660; const g = P.gold; questClaim(q); return q.status === 'claimed' && P.gold > g; },
      by(x, y) { for (const [a, b] of DIRS) if (passable(x + a, y + b) && !entAt(x + a, y + b)) { P.x = x + a; P.y = y + b; P.face = [-a, -b]; return true; } return false; }
    };
  });

  // 一、大事：六件每件的榜上都有跟它有關的單、做了就算、過了就撤；平常沒有
  await run('大事', () => {
    const F = [], ok = (c, m) => { if (!c) F.push(m); }, seen = {}; window.LINK9X_TEST = 1; __x.day(1, 10, 11);
    window.YG_FORCE = null; ok(!__x.board('yx_kl').some(q => q.xt && q.xt.st), '平常也貼大事的單');
    for (const id in YXX_YB) for (const bid of YXX_YB[id]) for (let d = 1; d <= YG_EV[id].len; d++) {
      window.YG_FORCE = { id, day: d }; const L = __x.board(bid), e = ygAt(id, day()), X = L.filter(q => q.xt && q.xt.st); ok(!e.main === !X.length, `${id} 第 ${d} 天 ${bid} 有 ${X.length} 張`);
      for (const q of X) { seen[id + q.xt.a] = 1; ok(q.due >= day() && [...q.title].length <= 9 && q.why.length <= 24 && q.reward >= 15, '單子不對 ' + JSON.stringify(q)); const r = qbQRow(q, bid); ok(r.ic && r.why && r.who, '列不對 ' + q.title); }
      if (X.length) { boardPanel(); ok(panelEl.querySelector(`.qbr[data-arg="${X[0].id}"]`), '面板上沒有'); closePanel(); }
    }
    window.YG_FORCE = null; for (const id in YXX_YB) for (const bid of YXX_YB[id]) { __x.go(QB_BOARD[bid].m); S.quests = S.quests.filter(q => q.fixed); const t = S.t; for (let i = 0; i < 12; i++) { S.t = t + i * 1440; for (const st of [2, 5]) { window.YG_FORCE = { id, start: day() - st }; for (const q of yxxYgGen(bid, day())) seen[id + q.xt.a] = 1; } } S.t = t; }
    ok(Object.keys(seen).length >= 22, '樣式太少 ' + Object.keys(seen));
    // 接了，真的去做：鏟兩處雪
    window.YG_FORCE = { id: 'bai', start: day() - 3 }; __x.board('yx_zb'); const e = ygAt('bai', day()), T = YXX_YG.bai.drift; S.yg = undefined;
    const q = __x.put('yx_zb', { kind: 'yxx', op: 'yg', qbType: 'deliver', cat: 'd', xt: { id: 'bai', st: e.start, a: 'drift', p: 3 }, title: T[0], need: 2, why: T[2], reward: T[3], due: day() + 3, gm: 'zhenbei', where: '鎮北' }); questTake(q); ok(q.status === 'active', '接不下 ' + lastLog());
    npcSync(); let n = 0; for (const [k, h] of [...YG_HIT]) if (h.a === 'drift' && n < 2) { const x = k % MW, y = (k / MW) | 0; if (!__x.by(x, y)) continue; const go = gdQuestGo(q); ok(go && go.m === 'zhenbei', '沒有指路'); __x.calm(); interactObj(x, y); n++; ok(q.prog === n, '鏟了沒算 ' + q.prog + lastLog()); }
    ok(q.status === 'done' && __x.claim(q), '鏟雪交不了');
    // 沒做完就過了：撤單、不扣信譽、記一句
    window.YG_FORCE = { id: 'bai', start: day() - 3 }; const q2 = __x.put('yx_zb', { kind: 'yxx', op: 'yg', qbType: 'deliver', cat: 'd', xt: { id: 'bai', st: ygAt('bai', day()).start, a: 'don', p: 3 }, title: '送柴到棚裡', need: 1, why: 'x', reward: 20, due: day() + 9, gm: 'zhenbei', where: '鎮北' }); questTake(q2);
    const rep = xqbS().rep.yx_zb; window.YG_FORCE = { id: 'bai', day: 13 }; yxxSweep(); ok(!S.quests.includes(q2) && xqbS().rep.yx_zb === rep && S.log.slice(-3).some(l => /撤了/.test(l.t || l.text || JSON.stringify(l))), '過了沒撤');
    window.YG_FORCE = null; return F;
  });

  // 二、元素：八張範本都貼得出來；點、澆、凍、化四種真的用道具做完、交得掉；火盆擺得出、收得掉、不擋路
  await run('元素', () => {
    const F = [], ok = (c, m) => { if (!c) F.push(m); }, seen = new Set(); __x.day(1, 10, 11);
    for (const bid in YXX_EL) { __x.go(QB_BOARD[bid].m); for (let d = 1; d < 120; d++) for (const q of yxxElGen(bid, d)) seen.add(q.title); }
    const all = Object.values(YXX_EL).flat(); ok(seen.size === all.length && all.length >= 6 && all.length <= 8, '範本 ' + seen.size); ok(['lit', 'douse', 'ice', 'melt'].every(k => all.some(t => t[1] === k)), '四種沒都有');
    for (const bid in YXX_EL) for (const [m, el, need, title, why, cat] of YXX_EL[bid]) {
      __x.day(el === 'melt' ? 3 : 1, 10, 11); __x.board(bid); const q = __x.put(bid, { kind: 'yxx', op: 'el', qbType: 'deliver', xt: { el }, cat, title, need, why, gm: m, reward: 40, due: day() + 9, where: 'x', risk: 0 }); questTake(q); ok(q.status === 'active', title + ' 接不下');
      __x.go(m); const ob0 = Array.from(OB); npcSync(); addItem('ex_fu_fire', 12); addItem('ex_fu_ice', 12); addItem('ex_fu_water', 9); const go = gdQuestGo(q); ok(go && go.m === m, title + ' 沒有指路');
      if (el === 'lit' || el === 'douse') {
        ok(q.xt.at && q.xt.at.length === need && q.xt.at.every(([x, y]) => OB[K(x, y)] === O.XN_BRAZ), title + ' 火盆沒擺好 ' + JSON.stringify(q.xt.at));
        q.xt.at.slice().forEach(([x, y], i) => { __x.calm(); ok(__x.by(x, y), title + ' 走不到旁邊'); const k = K(x, y); ok(objHint(k) && !/推倒/.test(objHint(k).act), title + ' 提示不對');
          if (i === 0 && el === 'lit') { const D = [Math.sign(x - P.x), Math.sign(y - P.y)]; if ([1, 2].every(n => passable(P.x - D[0] * n, P.y - D[1] * n) && !entAt(P.x - D[0] * n, P.y - D[1] * n))) { P.x -= D[0] * 2; P.y -= D[1] * 2; } exThrow('ex_fu_fire', D); }   // 隔著丟火符
          else if (i === 0) { exThrow('ex_fu_water', [Math.sign(x - P.x), Math.sign(y - P.y)]); }
          else if (el === 'lit') { P.lights = P.lights || {}; P.lights.torch = { until: S.t + 600 }; interactObj(x, y); }
          else { if (!countItem('waterskin')) addItem('waterskin', 1); fmS().skin = 3; interactObj(x, y); }
          ok(q.prog === i + 1, `${title} 第 ${i + 1} 盆沒算 ${q.prog} ${lastLog()}`); npcSync(); ok((OVAR[K(x, y)] | 0) === (el === 'lit' ? 0 : 1), title + ' 樣子沒變'); });
        if (el === 'lit') ok(LIGHTS.some(l => l.yxx), title + ' 沒有光'); const at = q.xt.at; ok(q.status === 'done' && __x.claim(q), title + ' 交不了 ' + lastLog()); __x.go(m); ok(at.every(([x, y]) => OB[K(x, y)] !== O.XN_BRAZ) && !LIGHTS.some(l => l.yxx), title + ' 交了還擺著');
      } else {
        const want = (k) => (el === 'ice' ? elWater(k) && !OB[k] : (elCell(k) || {}).f === 'ice' && !OB[k]); let done = 0;
        for (let k = 0; k < MW * MH && q.status === 'active' && done < 40; k++) { const x = k % MW, y = (k / MW) | 0; if (!passable(x, y) || elWater(k) || BIN[k] >= 0 || want(k) || entAt(x, y)) continue; const d = DIRS.find(([a, b]) => inb(x + a, y + b) && want(K(x + a, y + b))); if (!d) continue; __x.calm(); P.x = x; P.y = y; const q0 = q.prog; addItem(el === 'ice' ? 'ex_fu_ice' : 'ex_fu_fire', 1); exThrow(el === 'ice' ? 'ex_fu_ice' : 'ex_fu_fire', d); done++; }
        ok(q.status === 'done', `${title} 做不完 ${q.prog}/${q.need} 丟了 ${done}：${lastLog()}`); ok(__x.claim(q), title + ' 交不了');
      }
    } return F;
  });

  // 三、路邊的地點：六區的榜都貼得出來；看一眼、買東西辦得成；地點收掉換一處、沒地方就延後
  await run('路邊地點', () => {
    const F = [], ok = (c, m) => { if (!c) F.push(m); }, got = {}; window.STIR_ROLL = 0; __x.day(1, 10, 11); S.yb = undefined;
    for (const bid in QB_BOARD) { __x.go(QB_BOARD[bid].m); S.quests = S.quests.filter(q => q.fixed); for (let i = 0; i < 24; i++) { S.yb = undefined; for (const q of yxxYbGen(bid, day() + i)) { got[bid] = (got[bid] || 0) + 1; ok(YB_KIND[q.xt.k] && q.why.length <= 24 && [...q.title].length <= 8 && q.reward > 8 && q.gm, bid + ' 單子不對 ' + JSON.stringify(q)); } } }
    ok(Object.keys(QB_BOARD).filter(b => QB_BOARD[b].region !== 'xs').every(b => got[b] >= 3) && !got.yx_hy, '有的榜沒貼 ' + JSON.stringify(got));
    const mk = (k, i) => { S.yb = undefined; S.quests = S.quests.filter(q => q.fixed); __x.board('yx_qq'); S.quests = S.quests.filter(q => q.fixed); S.yb = undefined; const s = ybPut(k, 'qingqiu', 1, day() + 4); const q = __x.put('yx_qq', { kind: 'yxx', op: 'yb', qbType: 'deliver', cat: 'd', need: 1, risk: 0, gm: 'qingqiu', where: '青丘', reward: 20, due: day() + 3, title: 'x', why: 'x', xt: { sid: s.id, k, i } }); questTake(q); ok(q.status === 'active', '接不下'); return [q, s]; };
    let [q, s] = mk('char', -1), L = ybSlot(s); P.x = L.x; P.y = L.y + 2; mapTick({}); ok(q.status === 'done' && __x.claim(q), '看一眼沒算');
    [q, s] = mk('char', 1); L = ybSlot(s); P.x = L.x; P.y = L.y + 2; mapTick({}); npcSync(); ok(q.status === 'active', '沒買就算了'); __x.calm(); const e = S.ents.find(e => e.id === 'yb' + s.id); UI.interact(e); HEAD.on.yb1.call(HEAD); ok(q.status === 'done' && __x.claim(q), '買了沒算 ' + lastLog());
    [q, s] = mk('char', 1); ybDrop(s, day()); ok(q.status === 'active' && q.xt.sid && q.xt.sid !== s.id && yxxSite(q) && q.due >= day() + 2, '收了沒換一處 ' + JSON.stringify(q.xt));
    [q, s] = mk('char', 1); { const A = yxxSpawn; yxxSpawn = () => null; const due = q.due = day(); ybDrop(s, day()); ok(q.status === 'active' && !q.xt.sid && q.due > due, '沒地方時沒延'); S.t += 1440 * 4; dawn(); ok(S.quests.includes(q) && q.due > day(), '隔了幾天被撕'); mapTick({}); ok(q.due >= day() + 2, '隔天沒再延'); yxxSpawn = A; S.t += 1440 * 6; __x.calm(); mapTick({}); ok(yxxSite(q), '後來也沒找到'); }
    [q, s] = mk('char', 1); s.dead = 1; mapTick({}); ok(q.xt.sid !== s.id || q.xt.i < 0, '人不在了沒換'); const o = serialize(), sid = q.xt.sid; loadState(o); const q2 = S.quests.find(x => x.id === q.id); ok(q2 && q2.xt.sid === sid && yxxSite(q2), '讀檔後對不上');
    window.STIR_ROLL = undefined; return F;
  });

  // 四、族別：至少十二張換說法、六族都有；酬勞一樣；人族照原來的
  await run('族別說法', () => {
    const F = [], ok = (c, m) => { if (!c) F.push(m); }, R = {}; const r0 = P.race;
    for (const key in YXX_RC) { const [bid, id] = key.split(':'), [race, t] = YXX_RC[key]; R[race] = 1; const row = QR[bid].k.find(e => e[0] === id), c = QR[bid].c.find(e => e[0] === id); if (!row && !c) { F.push(key + ' 表裡沒有'); continue; }
      const q = Object.assign(row ? qrKill(row, bid, day()) : qrCol(c, bid, day()), { id: 't', town: 'qb', bd: bid, status: 'open', prog: 0 }); P.race = 'human'; const a = qbQRow(q, bid); P.race = race; const b = qbQRow(q, bid); ok(a.why === q.why && b.why === t && a.pay === b.pay && t.length <= 24, key + ' 說法不對'); }
    P.race = r0; ok(Object.keys(YXX_RC).length >= 12 && Object.keys(R).length === 7, '太少'); return F;
  });

  // 五、趕集：天下圖有記號、路口與路牌寫、乘黃車與渡船看得到；平常日子都沒有
  await run('趕集', () => {
    const F = [], ok = (c, m) => { if (!c) F.push(m); }; const at = (t, on) => { for (let d = 1; d < 40; d++) { S.t = (100 + d) * 1440 + 660; if (xvFair(t) === on && (!on || !xvBad(t, day()))) return; } }; SHL_TIME._force({ wx: 'clear' });
    const mark = (m) => wmMarks(m).some(k => k.t === '集');
    for (const t in XV_DAY) { at(t, true); ok(mark(xamMap(t)), t + ' 沒記號'); at(t, false); ok(!mark(xamMap(t)), t + ' 平常也有記號'); }
    const sign = (m, x, y) => { let s = ''; const I0 = UI.info; UI.info = (a, b) => { s = b; }; try { interactObj(x, y); } finally { UI.info = I0; } return s; };
    at('zhenxi', true); __x.go('zhangze'); const e = MAPS.zhangze.exits[0]; ok(/鎮西城今天趕集/.test(exitDesc(e)), '路口沒寫'); let k = Object.keys(SIGNS).find(k => OB[k] === O.SIGN && SIGNS[k].includes('鎮西城')); const s0 = SIGNS[k]; ok(k && /插了面小旗：鎮西城/.test(sign('', k % MW, (k / MW) | 0)) && SIGNS[k] === s0, '路牌沒寫');
    __x.go('heishui'); ferryMenu('hw'); ok(/鎮西城趕集/.test(panelEl.textContent), '渡船沒寫 ' + panelEl.textContent.slice(0, 200)); closePanel(); __x.go('zhangze');
    at('zhenxi', false); ok(!/鎮西城今天趕集/.test(exitDesc(e)) && !/鎮西城今天/.test(sign('', k % MW, (k / MW) | 0)), '平常也寫');
    return F;
  });

  // 六、節攤：十四張圖各照自己的節，節期裡擺出來、買得到、有人；節過就收；不算進平常的地點種類
  await run('節攤', () => {
    const F = [], ok = (c, m) => { if (!c) F.push(m); }; ok(Object.keys(YB_KIND).length === 24 && Object.keys(YXX_ST).length === Object.keys(YB_REG).length, '種類數變了');
    for (const m in YXX_ST) { const [fid] = YXX_ST[m], Fx = FLX[fid], Y = __x.Y; ok(Fx && Fx.map === m, m + ' 節不在這張圖'); S.t = Y * 8 * 1440 + 660; S.t += (((flStart(Fx) - flDoy(S.t)) % (Y * 4)) + Y * 4) % (Y * 4) * 1440;
      if (Fx.night) S.t += 480; __x.go(m); if (Fx.night) S.t = Math.floor(S.t / 1440) * 1440 + 1170; S.yb = undefined; mapTick({}); npcSync(); const s = S.yb.s.find(s => s.k === 'yxx_' + m); if (!s) { F.push(m + ' 沒擺 ' + flDayOf(Fx, S.t)); continue; }
      const L = ybSlot(s), k = K(L.x, L.y), e = S.ents.find(e => e.id === 'yb' + s.id); ok(OB[k] === O.FL_STALL && OVAR[k] === YXX_ST[m][1], m + ' 樣子不對'); ok(e, m + ' 沒人'); ok(/^買/.test(objHint(k).act), m + ' 提示 ' + objHint(k).act);
      __x.by(L.x, L.y); interactObj(L.x, L.y); ok(HEAD && HEAD.opts.length === 2 && !HEAD.opts[0].dis, m + ' 沒有選單'); const it = YXX_ST[m][4][0], n = countItem(it[0]), g = P.gold; HEAD.opts[0].fn(); ok(countItem(it[0]) === n + 1 && P.gold < g, m + ' 買不到'); __x.calm();
      S.t += (Fx.days + 1) * 1440; mapTick({}); npcSync(); ok(!S.yb.s.some(s => s.k === 'yxx_' + m) && OB[k] !== O.FL_STALL && !S.ents.some(e => e.id === 'yb' + s.id), m + ' 節過了沒收 ' + JSON.stringify(S.yb.s) + OB[k] + flDayOf(Fx, S.t) + !!HEAD); }
    return F;
  });

  // 七、自己那族的地方過節：六族都有、找得到同族的大人、一天一回；別族看不到
  await run('族別過節', () => {
    const F = [], ok = (c, m) => { if (!c) F.push(m); }, R = {}, r0 = P.race;
    for (const id in YXX_RF) { const [race, label] = YXX_RF[id], Fx = FLX[id], Y = __x.Y; ok(RACES[race].at.includes(Fx.map), id + ' 不是那族的地方'); S.t = Y * 8 * 1440; __x.go(Fx.map); S.t += (((flStart(Fx) - flDoy(S.t)) % (Y * 4)) + Y * 4) % (Y * 4) * 1440 + (Fx.night ? 1200 : Math.max(Fx.hours[0] + 60, 600)); __x.calm(); mapTick({}); npcSync(); ok(flOn(id), id + ' 沒在過節');
      const e = S.ents.find(e => e.k === 'npc' && !e.dead && raceOf(e) === race && tyAdult(e)); if (!e) { F.push(id + ' 找不到同族的人'); continue; } e.st = 'n'; delete flS().did.yxx_rf; P.race = 'human'; ok(!talkOpts(e).some(o => o.act === 'yxx_rf'), id + ' 人族也有'); P.race = race; ok(talkOpts(e).some(o => o.act === 'yxx_rf' && o.label === label && !o.dis), id + ' 沒有按鈕');
      __x.by(e.x, e.y); P.fat = 40; interactPanel(e); ok(HEAD && HEAD.on.yxx_rf, id + ' 按了沒反應'); HEAD.on.yxx_rf.call(HEAD); ok(flDid('yxx_rf') && P.fat < 40, id + ' 沒過成 ' + lastLog()); e.st = 'n'; const o2 = talkOpts(e).find(o => o.act === 'yxx_rf'); ok(o2 && o2.dis, `${id} 可以重複或不見了 ${e.st} ${hour()}`); R[race] = 1; __x.calm(); }
    P.race = r0; ok(Object.keys(R).length === 7, '族不齊 ' + Object.keys(R)); return F;
  });

  // 八、寵物糧：灶上三樣做得出、貓狗攤買得到、先吃牠、親密多兩點、貓不吃菜飯；流浪的照舊
  await run('寵物糧', () => {
    const F = [], ok = (c, m) => { if (!c) F.push(m); }; __x.day(1, 10, 11); __x.go('wild'); P.gold = 900; P.inv = P.inv.filter(i => !/yxx/.test(i.id));
    for (const id in YXX_PET) { const r = CK.peng.recipes.find(r => r.id === id); ok(r && r.anyOf.every(g => g.length >= 2) && ITEMS[id].t === 'food', id + ' 方子不對'); }
    ok(pwEats('cat', 'r_yxx_rou') && pwEats('cat', 'r_yxx_yu') && !pwEats('cat', 'r_yxx_cai') && Object.keys(YXX_PET).every(id => pwEats('dog', id)), '誰吃什麼不對');
    ok(CK.peng.recipes.find(r => r.id === 'r_yxx_rou').anyOf[0].includes('bsx_langrou') && CK.peng.recipes.find(r => r.id === 'r_yxx_yu').anyOf[0].includes('river_fish'), '當地的料沒算');
    pwShop('wild'); if (PANEL) { ok(panelEl.querySelectorAll('[data-act="yxx_pf"]').length === 3, '攤上沒賣'); PANEL.on.yxx_pf.call(PANEL, 'r_yxx_rou'); ok(countItem('r_yxx_rou') === 1 && P.gold === 896, '沒買到'); closePanel(); } else F.push('攤沒開');
    const e = pwAdd('dog'); e.fedD = 0; e.fedN = 0; addItem('meat', 1); const a = e.xp || 0; pwFeed(e); ok(countItem('r_yxx_rou') === 0 && countItem('meat') === 1 && e.xp === a + 3, '餵寵物飯不對 ' + (e.xp - a)); S.t += 1440; const c = e.xp; pwFeed(e); ok(e.xp === c + 1, '平常的也多了'); return F;
  });

  // 九、說明頁拆兩頁，都不用捲
  await run('說明頁', () => {
    const F = [], ok = (c, m) => { if (!c) F.push(m); }, L = helpPages(), a = L.findIndex(q => q[0] === '馬與驛站'), b = L.findIndex(q => q[0] === '照料坐騎'); ok(a >= 0 && b >= 0, '少一頁'); ok(HELP_CAT['照料坐騎'] !== undefined, '沒分類');
    for (const i of [a, b]) { helpPanel(i); const el = [panelEl, ...panelEl.querySelectorAll('*')].find(x => x.scrollHeight > x.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(x).overflowY)); ok(!el, L[i][0] + ' 要捲 ' + (el && el.className + el.scrollHeight + '>' + el.clientHeight)); closePanel(); } return F;
  });

  // 十、戶外長工作：狼靠近就停下、不給結果；沒事照做
  await run('長工作', () => {
    const F = [], ok = (c, m) => { if (!c) F.push(m); }; __x.day(1, 10, 11); __x.go('wild'); P.x = 40; P.y = 40; for (let i = 0; i < 200 && !passable(P.x, P.y); i++) P.x++; __x.calm();
    ok(passTime(60, {}) !== false, '沒事也停'); __x.calm(); const e = spawnFoe('wolf', P.x + 4, P.y); e.st = 'h'; const t = S.t; const r = passTime(60, {}); ok(r === false && S.t - t < 60, '狼來了沒停 ' + r); __x.calm(); return F;
  });

  // 十一、真鍵盤：奇肱國的榜上接「熄試車的火盆」，走去一盆一盆撞，走回來交
  await p.evaluate(() => { __x.day(1, 10, 9); __x.board('yx_qg'); S.quests = S.quests.filter(q => q.fixed); qbS().d.yx_qg = yxDay(); const [m, el, need, title, why, cat] = YXX_EL.yx_qg[0]; __x.put('yx_qg', { kind: 'yxx', op: 'el', qbType: 'deliver', xt: { el }, cat, title, need, why, gm: m, reward: 39, due: day() + 3, where: '奇肱', risk: 0 }); if (!countItem('waterskin')) addItem('waterskin', 1); fmS().skin = 5; P.y += 2; UI.refresh(); });
  const KEY = { '0,-1': 'ArrowUp', '0,1': 'ArrowDown', '-1,0': 'ArrowLeft', '1,0': 'ArrowRight' };
  const to = async (xy) => { for (let i = 0; i < 160; i++) { const d = await p.evaluate(([x, y]) => { S.ents = S.ents.filter(e => e.k !== 'mon'); P.hp = maxHp(); if (PANEL && !PANEL.bid) closePanel(); headClose(); if (Math.abs(P.x - x) + Math.abs(P.y - y) === 1) return 'at'; const q = [[P.x, P.y]], F = { [K(P.x, P.y)]: null }; while (q.length) { const [a, b] = q.shift(); for (const [dx, dy] of DIRS) { const u = a + dx, v = b + dy, k = K(u, v); if (!inb(u, v) || F[k] !== undefined) continue; if (u === x && v === y) { let c = [a, b], s = [x, y]; while (F[K(...c)]) { s = c; c = F[K(...c)]; } return [s[0] - P.x, s[1] - P.y]; } if (!passable(u, v) || entAt(u, v)) continue; F[k] = [a, b]; q.push([u, v]); } } return null; }, xy); if (d === 'at') return true; if (!d) { await p.keyboard.press('Space'); continue; } await p.keyboard.press(KEY[d.join()]); await p.waitForTimeout(40); } return false; };
  const bump = async (xy) => { const d = await p.evaluate(([x, y]) => [x - P.x, y - P.y], xy); await p.waitForTimeout(150); await p.keyboard.press(KEY[d.join()]); await p.waitForTimeout(250); };
  const B = await p.evaluate(() => [QB_BOARD.yx_qg.x, QB_BOARD.yx_qg.y]);
  if (!(await to(B))) fail.push('鍵盤：走不到榜'); await bump(B); await p.waitForFunction(() => PANEL && PANEL.bid, null, { timeout: 20000 }).catch(() => fail.push('鍵盤：榜沒開'));
  const pick = async () => { for (let i = 0; i < 12; i++) { if (await p.evaluate(() => { const r = panelEl.querySelector('.qbr.sel'); return !!r && /熄試車的火盆/.test(r.textContent); })) return true; await p.keyboard.press('ArrowDown'); } return false; };
  if (!(await pick())) fail.push('鍵盤：榜上選不到'); await pic('board_brazier'); await p.keyboard.press('Digit1'); await p.waitForTimeout(200); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  const at = await p.evaluate(() => { npcSync(); const q = S.quests.find(q => q.op === 'el'); return q && q.xt.at || []; }); if (at.length !== 3) fail.push('鍵盤：火盆沒擺 ' + JSON.stringify(at));
  for (const [i, a] of at.entries()) { const xy = a.slice(0, 2); if (!(await to(xy))) fail.push('鍵盤：走不到火盆'); if (!i) await pic('brazier'); await bump(xy); const n = await p.evaluate(() => S.quests.find(q => q.op === 'el').prog); if (n !== i + 1) fail.push('鍵盤：澆了沒算 ' + n + await p.evaluate(() => lastLog())); }
  if (at.length) await pic('brazier_out');
  if (!(await to(B))) fail.push('鍵盤：走不回榜'); await bump(B); await p.waitForTimeout(300); await pick(); await p.keyboard.press('Digit1'); await p.waitForTimeout(300); if (!(await p.evaluate(() => { const q = S.quests.find(q => q.op === 'el'); return !q || q.status === 'claimed'; }))) fail.push('鍵盤：交不掉');

  await b.close();
  for (const m of fail) console.log('FAIL ' + m); for (const m of errs) console.log('ERR ' + m);
  console.log(fail.length || errs.length ? 'link9x 失敗' : 'link9x ok'); process.exit(fail.length || errs.length ? 1 : 0);
})();
