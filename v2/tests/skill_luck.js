// V2-WD 奇遇（skill_luck.js、art_luck.js）：五十九條隱藏本事碰得上。
// 先把五十九條照規格登記成假的（還沒登記的才登記），每條做一次那件事，看 P.skp[id] 有沒有加；次數夠＋熟練夠就學會、熟練不夠先記著升級時學會；
// 悟處走得到、F 看得了、記進見聞錄；限時的悟處會出現、會收掉；傳言冒得出來、叫了 skHeard。截圖存到 /home/user/wt/WD/shots/（wd_ 開頭，每處遠近各一張）
// 用法：node v2/tests/skill_luck.js
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const SHOT = path.resolve(__dirname, '../../shots'); fs.mkdirSync(SHOT, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; window.STIR_OFF = true; window.EVT_OFF = true; });
  const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForTimeout(500);
  const ev = (f, a) => p.evaluate(f, a);

  const r1 = await ev(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }, out = {};
    // 0. 還沒登記的 id：照記次數、不丟錯
    newGame(); closePanel();
    let thrown = ''; try { ok(skLuck('wd_nobody') === false && P.skp.wd_nobody === 1, '沒登記的 id 沒記次數'); skHeard('wd_nobody'); } catch (e) { thrown = e.message; }
    ok(!thrown && P.skh.wd_nobody === 1, '沒登記的 id 丟錯 ' + thrown);
    // 1. 照規格登記成假的（次數照規格；別的工作項登記了就用它的）
    const N = { dao_h1: 10, qiang_h1: 3, fu_h1: 5, gong_h1: 10, quan_h1: 10, dun_h1: 3, shan_h1: 5, cai_h1: 15, kuang_h1: 10, zong_h1: 20, bo_h1: 12, ying_h1: 1, tanyou_h1: 3, diao_h1: 3,
      nong_h1: 1, yao_h1: 5, peng_h1: 8, jian_h1: 30, duan_h1: 3, zhifu_h1: 3, zhipi_h1: 5, jiao_h1: 5, fuz_h1: 2000, yi_h1: 300, tan_h1: 10, shuo_h1: 10, tou_h1: 5, zhufa_h1: 5, zhoufa_h1: 3 };
    for (const id in WD_SPEC) { const [prof, lv, kind] = WD_SPEC[id]; if (!SKT[id]) skDef({ id, prof, lv, n: '假' + id, d: '測試', hid: 1, way: 'luck', luck: { kind: kind || 'count', n: N[id] || 1 } }); }
    out.n = Object.keys(WD_SPEC).length; ok(out.n === 60, '規格表不是 60 條 ' + out.n);   // 規格 7.1–7.6 列了 60 條（29 累積＋31 探索、際遇；合計那行寫 59）
    ok(Object.keys(WD_LINES).length === 60 && Object.values(WD_LINES).every(L => L.length >= 2 && L.length <= 3), '傳言表不是 60 條各兩三句');
    return { fail, out };
  });

  // 2. 每條做一次，看次數有沒有加（熟練壓在 1：學不會，只記次數）
  const r2 = await ev(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }, out = { miss: [] };
    const find = (o, bi) => { for (let k = 0; k < OB.length; k++) if (OB[k] === o && (bi === undefined || ZN[k] === bi)) return [k % MW, (k / MW) | 0]; return null; };
    const fresh = () => { newGame(); closePanel(); headClose(); S.ents = S.ents.filter(e => e.k !== 'mon'); delete window.WX_FORCE; delete window.WD_FORCE; delete window.S3_FORCE; delete window.FISH_FORCE;
      for (const k in P.prof) P.prof[k].lv = 1; P.gold = 900; P.hp = maxHp(); P.fat = 0; P.sat = 90; };
    const spot = () => { for (let y = 60; y < MH - 3; y++) for (let x = 3; x < 40; x++) if (!inTown(x, y) && [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [3, 0], [4, 0]].every(([dx, dy]) => passMon(x + dx, y + dy) && !OB[K(x + dx, y + dy)] && !entAt(x + dx, y + dy))) { P.x = x; P.y = y; return; } };
    const foe = (id, dx, dy) => { const e = spawnFoe(id, P.x + (dx === undefined ? 1 : dx), P.y + (dy || 0)); e.bar = 0; return e; };
    const at = (s, n, h) => { let d = Math.floor(S.t / 1440); while (SHL_TIME.seasonOf(d * 1440 + 720) !== s || SHL_TIME.dayOfSeason(d * 1440 + 720) !== n) d++; S.t = d * 1440 + (h === undefined ? 10 : h) * 60; };
    const night = (h) => { S.t = Math.floor(S.t / 1440) * 1440 + 1440 + (h || 21) * 60; };
    const stub = (name, fn, run) => { const o = window[name]; window[name] = fn; try { return run(); } finally { window[name] = o; } };
    const near = (e) => { for (const [dx, dy] of DIRS) if (passable(e.x + dx, e.y + dy) && !entAt(e.x + dx, e.y + dy)) { P.x = e.x + dx; P.y = e.y + dy; return true; } return false; };
    const craftAt = (o, bi) => { const a = find(o, BIDX[bi]); P.x = a[0]; P.y = a[1] + 1; };
    const ev2 = (key, town, stage) => { const X = evtS(); X.cur = null; const e = evtStart(key, town); if (stage !== undefined) e.st = stage; return e; };
    const T = {
      dao_h1() { spot(); const e = foe('wolf'); e.bleed = 3; e.hp = 1; strike(e, { mult: 9, label: TECH.t_execute.name, sure: 1 }); },
      fu_h1() { spot(); const e = foe('wolf'); stub('weaponType', () => 'fu', () => strike(e, { mult: 99, label: '普攻', sure: 1, noArmor: 1 })); },
      quan_h1() { spot(); delete P.eq.main; const e = foe('bandit'); e.hp = 1; hitOn(e, { mult: 9, label: '普攻', sure: 1 }); },
      qiang_h1() { spot(); const e = foe('wolf'); e.lair = 0; e.hx = e.x + 60; e.hy = e.y; e.aw = 1; e.ret = 0; e.seen = -1e9; monTurn(e);
        ok(P.skq.rt && P.skq.rt.lair === 0, '甩掉野獸沒記撤退');
        e.aw = 0; e.ret = 0; fightOpen(e, 1); stub('weaponType', () => 'qiang', () => { e.hp = 0; killEnt(e, P); }); },
      dun_h1() { spot(); const sh = Object.keys(SHL_DATA.BASES).find(k => SHL_DATA.BASES[k].shield); addItem(sh, 1); P.eq.off = sh; const e = foe('wolf'); e.boss = 1; e.charged = 1; P.defend = 1; P.evade = 0; P.shield = null; P.hp = 999;
        stub('dodgeChance', () => -1, () => foeAct(e)); P.defend = 0; },
      shan_h1() { spot(); const e = foe('wolf'); fightOpen(e, 1); P.evade = 1; stub('foeIntent', () => 'atk', () => { foeAct(e); foeAct(e); foeAct(e); }); P.evade = 0; },
      gong_h1() { spot(); window.S3_FORCE = { roll: 0 }; stub('weaponType', () => 'gong', () => s3Shoot(K(P.x + 2, P.y), 1)); },
      cai_h1() { const id = Object.keys(CK.yao.mats).find(k => CK.yao.mats[k].length >= 2 && ITEMS[k]); P.know = {}; addItem(id, 2); craftTaste(id); },
      kuang_h1() { gatherYield({ kind: 'ore', item: 'ore_xs', n: 1 }); },
      zong_h1() { spot(); window.WX_FORCE = { wind: 2, dir: 'E' }; const e = foe('wolf', 1, 0); e.aw = 0; wdTick(); },
      bo_h1() { spot(); addItem('hunt_knife', 1); const e = foe('wolf'); killEnt(e, P); skinDone(e); },
      ying_h1() { spot(); night(21); window.WX_FORCE = { event: 'blizzard', phase: 'strike' }; P.fat = 90; stub('campRisk', () => 0, () => campSleep()); },
      tanyou_h1() { dunEnter(); dunStairs(2); },
      diao_h1() { window.WX_FORCE = { event: 'blizzard', phase: 'after' }; window.FISH_FORCE = { bite: true, id: 'fish_carp' }; addItem('rod_bamboo', 1); const bg = FISH_KINDS.fish_carp.big; delete FISH_KINDS.fish_carp.big; try { seIceFish(K(P.x + 1, P.y), 1); } finally { FISH_KINDS.fish_carp.big = bg; } },
      nong_h1() { const p = { m: mapId(), x: P.x + 2, y: P.y, own: 'wild', till: 1, crop: Object.keys(FM_CROP)[0], st: 'ripe', grow: 0, dry: 0, wn: 0, rd: 0, bug: 0, bugH: 0, picked: 0, re: 0, fz: null, soy: 0, road: 0, lair: 0 };
        fmS().plots.push(p); const s = fmSid(S.t) % 4; P.skq.nong = [0, 1, 2, 3].filter(x => x !== s); fmHarvest(p); },
      yao_h1() { craftAt(O.TABLE, 'hy_apoth'); addItem('ghost_mush', 3); addItem('wine', 1); const c = craftNew('yao', 'hy_apoth'); craftFill(c, 'r_mh'); c.method = 'wu'; craftMake(c); },
      peng_h1() { craftAt(O.FURNACE, 'hy_inn'); addItem('meat', 1); craftMake({ sk: 'peng', place: 'hy_inn', input: { meat: 1 }, lead: 'none', method: 'kao' }); },
      jian_h1() { addItem('saber', 1, 0, 'blue'); const it = P.inv.find(x => x.id === 'saber'); it.u = 1; selfIdent(P.inv.indexOf(it)); },
      duan_h1() { craftAt(O.ANVIL, 'hy_smith'); addItem('ore_fe', 2); addItem('pig_iron', 2); const c = craftNew('duan', 'hy_smith'); craftFill(c, 'p_pickaxe'); stub('craftOdds', () => ({ rare: 1 }), () => craftMake(c)); },
      zhifu_h1() { craftAt(O.ALTAR, 'hy_shrine'); for (const [k, n] of [['huangzhi', 1], ['zhusha', 2], ['ye_vine', 1], ['ink', 1]]) addItem(k, n); const c = craftNew('fu', 'hy_shrine'); craftFill(c, 'r_dingpo'); craftMake(c); },
      zhipi_h1() { craftAt(O.HIDERACK, 'hy_leather'); gd('pijiang').rank = 1; (P.learned || (P.learned = [])).push('v_leather'); addItem('hide_fine', 1); addItem('salt', 1); const c = craftNew('pi', 'hy_leather'); craftFill(c, 'v_leather'); c.input = { hide_fine: 1 }; craftMake(c); },
      jiao_h1() { gotoMap('guandao', 50, 40); gotoMap('wild', 40, 40); gotoMap('fuzhao', 50, 10); },
      fuz_h1() { addItem('ore_fe', 300); ok(loadTier() === 3, '測試沒壓到蹣跚'); jiaoStep(); },
      yi_h1() { ev2('drought', 'huiyao', 0); const e = S.ents.find(x => x.k === 'npc' && shopOf(x) === 'hy_market' && !x.dead); e.st = 'n'; near(e); S.t = Math.floor(S.t / 1440) * 1440 + 600;
        addItem('ore_fe', 3); const r = sell(e, P.inv.findIndex(x => x.id === 'ore_fe'), 3); ok(r === '', '賣不出去 ' + r); },
      tan_h1() { spot(); const e = foe('wolf'); S.npc.fx.push({ k: 'beast', id: e.id, until: day() + 3 }); e.hp = 0; killEnt(e, P); },
      shuo_h1() { stWin(null, '兩人罵罵咧咧地散了。客棧老闆說今晚的酒錢算他的。', '散了'); },
      tou_h1() { const gd0 = S.ents.find(e => e.k === 'npc' && DEF[e.def].guard && !e.dead); gd0.st = 'n'; near(gd0); crime('steal', { value: 2, seenBy: [] }); },
      zhufa_h1() { P.hp = Math.floor(maxHp() * 0.1); healFx(SP.zhixue, SP.zhixue.fx.find(f => f.k === 'heal'), 1); },
      zhoufa_h1() { P.curse = { bk: 0, lend: null }; curseBurst(); S.t += 61; wdTick(); },
      // 遭遇型：事件的狀態直接設好
      qiang_h2() { spot(); const e0 = ev2('king', 'huiyao', KNG.ST.findIndex(s => s[0] === 'wave')); e0.d.wave = 1; S.tide = { start: day(), end: day() + 2 };
        stub('weaponType', () => 'qiang', () => { for (let i = 0; i < 3; i++) { const e = foe('wolf'); e.hp = 0; killEnt(e, P); } }); },
      zong_h2() { const e = ev2('king', 'huiyao', 2); e.d.found = 1; e.d.track = [1, 2, 3]; wdTick(); },
      tou_h2() { const e = ev2('king', 'huiyao', 1); e.d.box = 1; wdTick(); },
      fuz_h2() { const e = ev2('flood', 'huiyao', 0); e.d.bags = FLO.NEED; wdTick(); },
      shuo_h2() { const e = ev2('feud', 'zhenxi'); e.d.truce = 1; wdTick(); },
      quan_h2() { pitX().me.streak = 5; wdTick(); },
      dun_h2() { S.tide = { start: day(), end: day() + 2 }; night(22); nightWatch({ seg: MIL.NIGHT.hours - 1, post: 0 }); },
      shan_h2() { spot(); window.WX_FORCE = { event: 'redmist', phase: 'strike' }; const e = foe('wolf'); e.hp = 0; killEnt(e, P); },
      zhong_h2() { const hv = Object.keys(SHL_DATA.BASES).find(k => SHL_DATA.BASES[k].ac === 'heavy' && SHL_DATA.BASES[k].slot === 'chest'); addItem(hv, 1); P.eq.chest = hv; lawSt().front = { on: 1, next: 0, waves: [1, 1, 1] }; frontWaveEnd(); },
      kuang_h2() { trapSpring('rock'); P.hp = maxHp(); S.t += 31; wdTick(); },
      bo_h2() { at(2, 20, 10); spot(); addItem('hunt_knife', 1); const e = foe('wolf'); e.wjBig = 1; killEnt(e, P); skinDone(e); },
      ying_h2() { spot(); ev2('flood', 'huiyao', 0); night(21); P.fat = 90; stub('campRisk', () => 0, () => campSleep()); },
      diao_h2() { ev2('flood', 'huiyao', FLO.ST.findIndex(s => s[0] === 'ebb')); P.x = 90; P.y = 58; wdSync(); const k = Object.keys(WD_PUT).includes('pud') && WD_PUT.pud.k; ok(k && OB[k] === O.WD_PUDDLE, '退水沒有坑');
        if (k) { interactObj(k % MW, (k / MW) | 0); ok(OB[k] !== O.WD_PUDDLE, '撿完魚坑還在'); } },
      nong_h2() { const p = { m: mapId(), x: P.x + 2, y: P.y, own: 'wild', till: 1, crop: Object.keys(FM_CROP)[0], st: 'ripe', grow: 0, dry: 0, wn: 0, rd: 0, bug: 0, bugH: 0, picked: 0, re: 0, fz: null, soy: 0, road: 0, lair: 0, silt: 1 };
        fmS().plots.push(p); wdTick(); p.silt = 0; wdTick(); fmHarvest(p); },
      yao_h2() { const e0 = ev2('plague', 'huiyao'); const e = S.ents.find(x => x.k === 'npc' && !x.dead && !isHostile(x)); e.st = 'n'; near(e); e.yi = 'yiT'; e.yr = 'lie'; e0.d.pt.T = { sev: 0 }; addItem('pill_wen', 1);
        P.skq.brew = S.t; P.skq.pg = 4; pgTend(e); },
      peng_h2() { ev2('drought', 'huiyao', 0); gotoMap('guandao', 76, 52); wdSync(); const k = WD_PUT.ladle && WD_PUT.ladle.k; ok(k && OB[k] === O.WD_LADLE, '施粥棚沒多架鍋');
        P.skq.lad = 2; if (k) { const [x, y] = [k % MW, (k / MW) | 0]; for (const [dx, dy] of DIRS) if (passable(x + dx, y + dy)) { P.x = x + dx; P.y = y + dy; break; } interactObj(x, y); } },
      jian_h2() { const items = [{ id: 'gold', n: 5 }, { id: 'saber', n: 1 }], rec = { took: 0 }; coffinPanel({ rec, x: P.x, y: P.y }, { items, max: 2, title: '主室的槨', onClose() {} });
        PANEL.on.pick.call(PANEL, '0'); PANEL.on.pick.call(PANEL, '1'); PANEL.on.close.call(PANEL); },
      duan_h2() { tnX().mh.push([day(), 1, 'forge', 2]); wdTick(); },
      zhipi_h2() { spot(); addItem('hunt_knife', 1); const e = foe('wolf'); e.boss = 1; killEnt(e, P); skinDone(e); ok(P.skq.king === 1, '剝獸王的皮沒記'); T.zhipi_h1(); },
      jiao_h2() { window.WX_FORCE = { event: 'blizzard', phase: 'strike' }; exitGo(MAPS.wild.exits.find(x => x.to === 'guandao')); },
      yi_h2() { at(0, 12, 6); gotoMap('xibei', 40, 40); S.t += 10; flStallBuy(4); const o = [...document.querySelectorAll('.opt, button')].find(x => /粗鹽|兩・剩/.test(x.textContent)); if (o) o.click(); closePanel(); headClose(); },
      tan_h2() { for (const c of SE_TALE_IDS.tale) loreAdd(c); P.gold = 50; seTale(1); },
      zhufa_h2() { ev2('tide', 'duyin', 0); gotoMap('guandao', 50, 40); night(22); ODEF[O.TD_FIRE].go(); },
      // 探索型：悟處（第 3 段另外細測），這裡用最短的路：直接看
      dao_h2() { wdSaw('dao_h2', P.x, P.y); }, fu_h2() { wdSaw('fu_h2', P.x, P.y); }, gong_h2() { wdSaw('gong_h2', P.x, P.y); }, qing_h2() { wdSaw('qing_h2', P.x, P.y); },
      cai_h2() { wdSaw('cai_h2', P.x, P.y); }, tanyou_h2() { wdSaw('tanyou_h2', P.x, P.y); }, zhifu_h2() { wdSaw('zhifu_h2', P.x, P.y); }, zhoufa_h2() { wdSaw('zhoufa_h2', P.x, P.y); } };
    for (const id in WD_SPEC) {
      fresh(); const n0 = (P.skp || {})[id] || 0;
      let err = ''; try { T[id](); } catch (e) { err = e.message; }
      closePanel(); headClose();
      const n1 = (P.skp || {})[id] || 0;
      if (!(n1 > n0) || err) out.miss.push(id + (err ? '（' + err + '）' : '') + ' ' + S.log.slice(-3).map(l => l.t).join('｜'));
      ok(!hasSk(id), '熟練 1 就學會了 ' + id);
    }
    ok(!out.miss.length, '做了沒記次數：\n  ' + out.miss.join('\n  '));
    window.WD_T = T; window.WD_FRESH = fresh;
    return { fail, out };
  });

  // 3. 次數夠＋熟練夠就學會；熟練不夠先記著，升到門檻那一刻學會；同一件事不重複算
  const r3 = await ev(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }, out = {};
    WD_FRESH(); P.prof.dao.lv = 70; P.skp.dao_h1 = SKT.dao_h1.luck.n - 1; WD_T.dao_h1(); ok(hasSk('dao_h1'), '次數夠、熟練夠沒學會 ' + P.skp.dao_h1);
    ok(S.log.some(l => /忽然明白了/.test(l.t)), '學會沒寫忽然明白');
    WD_FRESH(); P.prof.kuang.lv = 59; P.skp.kuang_h1 = SKT.kuang_h1.luck.n - 1; WD_T.kuang_h1(); ok(!hasSk('kuang_h1') && P.skp.kuang_h1 === SKT.kuang_h1.luck.n, '熟練不夠就學會了、或次數沒記');
    let n = 0; while (profLv('kuang') < 60 && n++ < 500) gainProf('kuang', 30); ok(hasSk('kuang_h1'), '升到門檻沒學會');
    // 讀檔補學：次數早夠、熟練也到了
    WD_FRESH(); P.prof.cai.lv = 60; P.skp.cai_h1 = SKT.cai_h1.luck.n; const sv = serialize(); newGame(); loadState(sv); ok(hasSk('cai_h1'), '讀檔沒補學');
    // 去重：同一種草嚐兩次只算一次
    WD_FRESH(); WD_T.cai_h1(); const c1 = P.skp.cai_h1; WD_T.cai_h1(); ok(P.skp.cai_h1 === c1, '同一種草算了兩次');
    // 舊檔沒有 P.skq：讀得進來、補上預設
    WD_FRESH(); delete P.skq; const sv2 = serialize(); newGame(); ok(loadState(sv2) && P.skq && P.skq.once && Array.isArray(P.skq.jd), '舊檔沒補 P.skq');
    return { fail, out };
  });

  // 4. 悟處：擺在哪、走得到、遠近兩樣、F 看得了、差幾級、見聞錄、熟練到了當場學會；截圖
  const spots = ['dao_h2', 'gong_h2', 'qing_h2', 'cai_h2', 'zhifu_h2', 'zhoufa_h2', 'fu_h2', 'tanyou_h2'];
  const fail4 = [], info4 = {};
  for (const id of spots) {
    const r = await ev((id) => {
      const fail = [], ok = (c, m) => { if (!c) fail.push(m); };
      WD_FRESH(); userZoom = 3; resize(); window.WD_FORCE = { fog: 1, storm: 1 };
      const M = { dao_h2: 'zhangze', qing_h2: 'zhangze', cai_h2: 'zhangze', gong_h2: 'wild', zhifu_h2: 'wild', zhoufa_h2: 'nanhuang' }[id];
      let k = -1, entry;
      if (id === 'fu_h2') { dunEnter(); dunStairs(2); k = WD_WALL && WD_WALL.k; entry = [P.x, P.y]; }
      else if (id === 'tanyou_h2') { const goF = (f) => { gotoMap('jiku' + f, ...cellXY(jkLayout(f).up)); }; goF(4); k = WD_WALL && WD_WALL.k; entry = [P.x, P.y]; }
      else { if (mapId() !== M) gotoMap(M, 40, 40); const ex = MAPS[M].exits[0]; entry = exitIn(ex); P.x = entry[0]; P.y = entry[1]; wdSync();
        const n = Object.keys(WD_PUT).find(x => x.split(':')[0] === id); k = n ? WD_PUT[n].k : -1; }
      ok(k >= 0, id + ' 沒擺上');
      if (k < 0) return { fail };
      const x = k % MW, y = (k / MW) | 0;
      // 走得到：從圖的入口（地城是樓梯口）走到悟處旁邊一格
      const seen = new Set([K(...entry)]), Q = [entry]; let reach = null;
      while (Q.length && !reach) { const [a, b2] = Q.shift(); for (const [dx, dy] of DIRS) { const xx = a + dx, yy = b2 + dy, kk = K(xx, yy); if (seen.has(kk) || !inb(xx, yy)) continue; seen.add(kk); if (kk === k) { reach = [a, b2]; break; } if (passable(xx, yy) && !(OB[kk] && ODEF[OB[kk]] && ODEF[OB[kk]].b)) Q.push([xx, yy]); } }
      ok(reach, id + ' 走不到 ' + x + ',' + y);
      if (!reach) return { fail };
      // 不上小地圖、不發光
      ok(!(ODEF[OB[k]] || {}).l, id + ' 會發光');
      // 遠：六格外沒提示、變體 0；熟練低時四格外也看不出
      P.x = reach[0]; P.y = reach[1]; let fx = -1, fy = -1;
      for (let d = 5; d <= 9 && fx < 0; d++) for (const [dx, dy] of [[0, d], [d, 0], [-d, 0], [0, -d], [d, d], [-d, d]]) if (passable(x + dx, y + dy) && seen.has(K(x + dx, y + dy))) { fx = x + dx; fy = y + dy; break; }
      const v = () => (WD_WALL && WD_WALL.k === k ? WD_WALL.v : OVAR[k]);
      if (fx >= 0) { P.x = fx; P.y = fy; wdSync(); ok(v() === 0 && !objHint(k), id + ' 遠處就看得出 ' + v()); }
      P.x = reach[0]; P.y = reach[1]; wdSync(); ok(v() === 1 && objHint(k) && objHint(k).act, id + ' 走近了沒有不同或沒有提示');
      if (!MAPS[mapId()].out) { dunSee(); }
      return { fail, k, far: fx >= 0 ? [fx, fy] : null, reach, map: mapId() };
    }, id);
    fail4.push(...r.fail); info4[id] = r;
    if (r.k === undefined) continue;
    // 截圖：遠、近
    for (const [tag, pos] of [['far', r.far], ['near', r.reach]]) {
      if (!pos) continue;
      await ev(([x, y]) => { P.x = x; P.y = y; wdSync(); if (!MAPS[mapId()].out) dunSee(); closePanel(); headClose(); UI.refresh(); }, pos);
      await p.waitForTimeout(350); await p.screenshot({ path: `${SHOT}/wd_${id}_${tag}.png` });
    }
    // F 看：熟練不夠 → 差幾級、記進見聞錄；升到門檻 → 當場學會
    const r2b = await ev(([id, k]) => {
      const fail = [], ok = (c, m) => { if (!c) fail.push(m); };
      const x = k % MW, y = (k / MW) | 0, D = SKT[id];
      if (id === 'zhoufa_h2') S.t = Math.floor(S.t / 1440) * 1440 + 1440 + 19 * 60;   // 入夜才守得了
      P.prof[D.prof].lv = D.lv - 3; const n0 = P.skp[id] || 0;
      objBump(x, y); closePanel(); headClose();
      const lg = S.log.slice(-6).map(l => l.t).join('｜');
      ok(P.skp[id] === n0 + 1, id + ' 看了沒記次數 ' + lg);
      ok(new RegExp(`還差 3 級`).test(lg), id + ' 沒寫差幾級 ' + lg);
      ok(jwCx().includes('c_wd_luck') && P.skq.seen[id] && SHL_LORE.CODEX.c_wd_luck.text.includes(WD_SPOTS[id].see), id + ' 沒記進見聞錄');
      objBump(x, y); closePanel(); headClose(); ok(P.skp[id] === n0 + 1, id + ' 同一處看兩次算了兩次');
      let n = 0; while (profLv(D.prof) < D.lv && n++ < 500) gainProf(D.prof, 30); ok(hasSk(id), id + ' 熟練到了沒當場學會');
      return { fail, lg };
    }, [id, r.k]);
    fail4.push(...r2b.fail);
  }

  // 5. 限時的：瘴裡的花（起瘴才有）、雷打木（雷雨後一兩天，收掉時樹還原、換一場換一棵）、裂口白天守不了
  const r5 = await ev(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); };
    WD_FRESH(); gotoMap('zhangze', 56, 2);
    window.WD_FORCE = { fog: 0, storm: 9 }; wdSync(); const has = (o) => { for (let k = 0; k < OB.length; k++) if (OB[k] === o) return k; return -1; };
    ok(has(O.WD_FLOWER) < 0, '沒起瘴也有花'); ok(has(O.WD_CHAR) < 0, '沒打雷也有焦樹');
    window.WD_FORCE = { fog: 1, storm: 1 }; wdSync(); ok(has(O.WD_FLOWER) >= 0, '起瘴沒有花'); const c1 = has(O.WD_CHAR), o0 = WD_PUT[Object.keys(WD_PUT).find(n => /^zhifu/.test(n))].o0; ok(c1 >= 0, '雷雨後沒有焦樹');
    window.WD_FORCE = { fog: 0, storm: 3 }; wdSync(); ok(has(O.WD_FLOWER) < 0 && has(O.WD_CHAR) < 0 && OB[c1] === o0, '過了日子沒收掉、或樹沒還原');
    S.t += 1440 * 20; window.WD_FORCE = { storm: 1 }; wdSync(); const c2 = has(O.WD_CHAR); ok(c2 >= 0, '下一場雷雨沒有焦樹');
    // 錯過了會再來：之後的起瘴日照樣有
    let fogDays = 0; delete window.WD_FORCE; const t0 = S.t; for (let d = 0; d < 120; d++) { S.t = t0 + d * 1440; if (wdFog()) fogDays++; } S.t = t0; ok(fogDays > 0, '一百二十天裡沒有起瘴的日子');
    // 裂口：白天看不懂、只記見聞錄
    gotoMap('nanhuang', 40, 2); window.WD_FORCE = {}; wdSync(); const kr = has(O.WD_RIFT); S.t = Math.floor(S.t / 1440) * 1440 + 1440 + 12 * 60;
    const n0 = P.skp.zhoufa_h2 || 0; ODEF[O.WD_RIFT].use(kr % MW, (kr / MW) | 0); ok((P.skp.zhoufa_h2 || 0) === n0 && P.skq.seen.zhoufa_h2, '裂口白天就算了、或沒記見聞錄');
    return { fail };
  });

  // 6. 傳言：圍爐、洗衣埠、說書、打聽冒一句，叫 skHeard
  const r6 = await ev(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); };
    WD_FRESH(); window.WD_FORCE = { hear: 1 }; for (const k in P.prof) P.prof[k].lv = 0; P.prof.dao.lv = 5; P.prof.gong.lv = 5; for (const id in WD_SPEC) delete P.skh[id];
    seHearthTales(); const l1 = S.log.slice(-1)[0].t, h1 = Object.keys(P.skh).filter(id => WD_SPEC[id]);
    ok(h1.length === 1 && WD_LINES[h1[0]].some(t => l1.includes(t)) && /又補了一段/.test(l1), '圍爐沒冒傳言 ' + l1);
    s3S().wash = -1; s3Hear(1); const l2 = S.log.slice(-3).map(l => l.t).join('｜'); ok(/搥衣的婆子接口/.test(l2), '洗衣埠沒冒傳言 ' + l2);
    seS().tale = -99; P.gold = 50; seTale(1); const l3 = S.log.slice(-3).map(l => l.t).join('｜'); ok(/醒木/.test(l3), '說書沒冒傳言 ' + l3);
    ok(Object.keys(P.skh).filter(id => WD_SPEC[id]).length >= 2, '聽到的沒記 skHeard');
    // 挑的是沒學會、熟練有一點的（多數時候）
    let mine = 0; for (let i = 0; i < 200; i++) { const r = wdPickLine(); if (WD_SPEC[r[0]][0] === 'dao' || WD_SPEC[r[0]][0] === 'gong') mine++; }
    // 門檻照當下「熟練有一點」的那幾條算：前面的步驟偶爾會讓第三項熟練也有一點，寫死 120 會偶發失敗
    const wdM = Object.keys(WD_LINES).filter(id => !hasSk(id) && profLv(wdProf(id)) > 0), wdSh = wdM.filter(id => ['dao', 'gong'].includes(WD_SPEC[id][0])).length / (wdM.length || 1);
    ok(wdSh > 0 && mine > 200 * 0.85 * wdSh * 0.8, '傳言沒有偏向熟練有一點的 ' + mine + ' ' + wdM.map(id => id + ':' + wdProf(id) + profLv(wdProf(id))).join());
    P.prof.gong.lv = 0;
    delete window.WD_FORCE; let hit = 0; for (let i = 0; i < 200; i++) { const n = S.log.length; wdHear('tale', 1); if (S.log.length > n) hit++; } ok(hit > 30 && hit < 120, '傳言機率不對 ' + hit);
    return { fail };
  });

  const fail = [...r1.fail, ...r2.fail, ...r3.fail, ...fail4, ...r5.fail, ...r6.fail];
  if (errs.length) fail.push('頁面錯誤：' + errs.slice(0, 5).join(' / '));
  console.log(JSON.stringify({ n: r1.out.n, spots: Object.fromEntries(Object.entries(info4).map(([k, v]) => [k, v.map + ' ' + (v.k >= 0 ? [v.k % 1000, v.reach] : '')])) }));
  console.log(fail.length ? 'FAIL\n- ' + fail.join('\n- ') : 'PASS');
  await b.close(); process.exit(fail.length ? 1 : 0);
})();
