// V2-FA 酉神裂口：棧道頭的選單、六層（名字、樓梯、怪池、每層侵蝕 +2／深層 +3、紅霧潮再 +1）、第四層的酉神殘影（啼霧、清一次、委託、
// 岩壁塌開、霧焚頁只掉一次、神骨碎片）、第五六層深層倍率與墜神殘軀、陷阱（紅霧縫侵蝕 +2、拆）、採集、撤出回南緣與撿骨人、存讀檔、說明頁
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });   // 跑條立刻完成（act.js）
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message + ' ' + (e.stack || '').split('\n')[1]));
  await p.goto(url); await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    closePanel(); save = () => {}; const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const pickL = (s) => { const i = HEAD && HEAD.kind === 'obj' ? HEAD.opts.findIndex(o => o.label.includes(s)) : -1; if (i < 0) return false; headDo('c', i); return true; };
    const calm = () => { for (const e of S.ents) if (e.k === 'mon') e.dead = 1; };
    const cor = () => P.corrupt || 0;
    P.hp = maxHp(); P.fat = 0; addItem('lantern', 1); S.t = 1440 * 2 + 10 * 60;
    const mp0 = mistPhase; window.mistPhase = () => '';   // 紅霧潮另外試

    // 1. 南緣的棧道頭：選單、往下侵蝕 +2、到第一層
    exitGo(MAPS.wild.exits.find(e => e.to === 'nanhuang')); calm();
    P.x = NH_GATE_AT[0]; P.y = NH_GATE_AT[1]; headClose(); mapStepped();
    ok(HEAD && HEAD.opts.some(o => o.label === '順著棧道往下'), '棧道頭沒出選單 ' + (HEAD && HEAD.opts.map(o => o.label)));
    let c0 = cor(); pickL('順著棧道往下');
    ok(mapId() === 'rift1' && MAPS.rift1.name === '酉神裂口・裂口' && OB[K(P.x, P.y)] === O.RK_OUT, '沒進到裂口第一層 ' + mapId());
    ok(cor() === c0 + 2, '下第一層侵蝕不是 +2 ' + [c0, cor()]);
    out.cor = [cor()];

    // 2. 往下：名字、侵蝕、怪池；第四層的王
    const names = {}; const grab = (f) => { names[f] = S.ents.filter(e => e.k === 'mon' && !e.dead).map(e => FOE[e.mon].name); };
    grab(1);
    const goF = (f) => { const F = rkLayout(f - 1), a = cellXY(f === 5 ? F.next || F.boss : F.down); P.x = a[0]; P.y = a[1]; headClose(); mapStepped(); return pickL('下到'); };
    for (const f of [2, 3, 4]) { c0 = cor(); ok(goF(f) && mapId() === 'rift' + f, '下不到第 ' + f + ' 層'); ok(cor() === c0 + 2, `第 ${f} 層侵蝕不是 +2`); grab(f); out.cor.push(cor()); }
    ok(MAPS.rift4.name === '酉神裂口・神墜處' && MAPS.rift6.name === '酉神裂口・神骨坑', '樓層名字不對');
    const pool = new Set([].concat(names[1], names[2], names[3]).map(n => n.replace('精・', '')));
    out.pool = [...pool]; ok(pool.has('紅霧妖') && pool.has(FOE.soldier_dead.name) && pool.size === 2, '怪池不是紅霧妖與遠征亡卒 ' + out.pool);
    ok(names[1].every(n => n === '紅霧妖') && names[2].concat(names[3]).some(n => n.startsWith('精・')), '第一層不只紅霧妖或第二三層沒菁英');
    const F4 = rkLayout(4), boss = S.ents.find(e => e.boss && !e.dead), bc = cellXY(F4.boss);
    ok(boss && boss.mon === 'rooster' && boss.clear === 'liekou' && FOE.rooster.name === '酉神殘影' && FOE.rooster.spell.corrupt === 4, '第四層的王不是酉神殘影');
    ok(OB[K(bc[0] - 1, bc[1] - 1)] === O.RK_GFEATHER, '神墜處沒有斷羽');
    ok(F4.next ? OB[K(...cellXY(F4.next))] === O.DWALL : OB[K(...cellXY(F4.boss))] !== O.RK_DN, '王沒倒下往下的路就開了');
    ok(boss.inv.some(i => i.id === 'bone_relic' && i.n === 2), '王身上沒有神骨碎片 ×2');

    // 3. 啼霧：唸咒、施術侵蝕 +4
    calm(); boss.dead = 0; const ad = DIRS.find(([dx, dy]) => passable(boss.x + dx, boss.y + dy) && !entAt(boss.x + dx, boss.y + dy));
    P.x = boss.x + ad[0]; P.y = boss.y + ad[1]; boss.aw = 1; boss.charged = 'spell'; c0 = cor(); P.hp = 9999;
    for (let i = 0; i < 40 && cor() === c0; i++) monTurn(boss);
    ok(cor() === c0 + 4, '啼霧沒讓侵蝕 +4 ' + [c0, cor()]);
    P.hp = maxHp();

    // 4. 打倒：清一次、委託達成、岩壁塌開、霧焚頁、見聞
    const q = S.quests.find(x => x.id === 'b_liekou');
    ok(q && q.town === 'duyin' && q.need === 1 && q.dun === 'liekou' && q.reward === 320 && questWhere(q).includes('裂口'), '裂口殘影委託不對 ' + JSON.stringify(q));
    questTake(q); const gi = S.gitems.length; killEnt(boss, P);
    ok(S.flags.riftClear === 1 && rkFS(4).open === 1 && q.status === 'done', '王倒下沒算清一次或委託沒達成');
    ok(OB[K(...cellXY(F4.next || F4.boss))] === O.RK_DN && passable(...cellXY(F4.next || F4.boss)), '王倒下岩壁沒塌開');
    ok(S.gitems.slice(gi).some(i => i.id === 'page_wufen') && rkSt().wufen === 1 && S.codex.includes('c_mingmen'), '霧焚頁沒掉或沒記見聞');
    const fake = { boss: 1, dun: 1, clear: 'liekou', inv: [], k: 'mon', mon: 'rooster', x: P.x, y: P.y }; KILL_HOOKS.forEach(h => h(fake));
    ok(!fake.inv.some(i => i.id === 'page_wufen') && S.flags.riftClear === 2, '霧焚頁掉了第二次');

    // 5. 深層：侵蝕 +3、倍率、名字；第六層的王墜神殘軀
    c0 = cor(); ok(goF(5) && mapId() === 'rift5', '塌開的岩壁下不去'); ok(cor() === c0 + 3, '下深層侵蝕不是 +3');
    const D = SHL_DATA.DUN_DEEP, E = SHL_DATA.DUN_ELITE;
    const n5 = S.ents.find(e => e.k === 'mon' && !e.dead && !e.elite);
    ok(n5 && n5.deep && FOE[n5.mon].name.startsWith('深・') && FOE[n5.mon].hp === Math.round(FOE[FOE[n5.mon].base].hp * (1 + D.hp)), '深層的怪沒加「深・」或生命不對');
    c0 = cor(); ok(goF(6) && mapId() === 'rift6', '下不到第六層'); ok(cor() === c0 + 3, '第六層侵蝕不是 +3');
    const db = S.ents.find(e => e.boss && !e.dead), rb = FOE.rooster;
    ok(db && FOE[db.mon].name === SHL_DATA.DUNGEONS.liekou.deepBoss.name && db.deep && !db.clear, '第六層的王不對 ' + (db && FOE[db.mon].name));
    ok(FOE[db.mon].hp === Math.round(rb.hp * (1 + D.hp * 2) * E.hp) && FOE[db.mon].spell.dmg[1] === Math.round(rb.spell.dmg[1] * (1 + D.dmg * 2) * E.dmg), '墜神殘軀的倍率不對');
    ok(FOE.rooster.hp === rb.hp && FOE.rooster.name === '酉神殘影', '原本的酉神殘影被改了');
    calm(); killEnt(db, P); ok(S.flags.riftClear === 2, '深層的王也算清一次了');
    out.cor.push(cor());
    // 紅霧潮：往下再 +1
    window.mistPhase = () => 'strike'; ok(rkDownCor(2) === 3 && rkDownCor(5) === 4, '紅霧潮來襲往下沒多 +1'); window.mistPhase = () => '';

    // 6. 陷阱與採集（第一層）：紅霧縫侵蝕 +2；察覺後撞上去拆；神骨碎片或血苔採得到、採完就沒了
    gotoMap('rift1', ...cellXY(rkLayout(1).up)); calm();
    const F1 = rkLayout(1); out.traps = F1.traps.map(t => t.k);
    ok(F1.traps.length && F1.traps.every(t => ['mist', 'rock', 'trip'].includes(t.k)), '陷阱不是紅霧縫、落石、絆索');
    c0 = cor(); trapSpring('mist'); ok(cor() === c0 + 2, '紅霧縫侵蝕不是 +2'); P.hp = maxHp(); P.fat = 0;
    const t0 = F1.traps[0], tk = K(...cellXY([t0.x, t0.y])); P.x = tk % MW; P.y = (tk / MW) | 0; mapStepped();
    ok(rkFS(1).tr[0] === 3, '踩到陷阱沒觸發'); P.hp = maxHp(); P.fat = 0;
    if (F1.traps[1]) {
      const t1 = F1.traps[1], k1 = K(...cellXY([t1.x, t1.y])); rkFS(1).tr[1] = 2; mapSet(k1, O.RK_TRAP, ['mist', 'rock', 'trip'].indexOf(t1.k));
      ok(!passable(k1 % MW, (k1 / MW) | 0), '察覺的陷阱不擋路');
      headClose(); ODEF[O.RK_TRAP].use(k1 % MW, (k1 / MW) | 0, k1); ok(HEAD && HEAD.opts[0].label.startsWith('拆'), '撞陷阱沒出拆的選單'); pickL('拆');
      ok(rkFS(1).tr[1] === 3 && OB[k1] === 0, '拆完陷阱沒消失');
    }
    P.hp = maxHp(); P.fat = 0;
    let gf = 1; while (gf <= 4 && !rkLayout(gf).rooms.some(rm => rm.k === 'gather')) gf++;
    if (gf !== 1) gotoMap('rift' + gf, ...cellXY(rkLayout(gf).up)); calm();
    const gr = rkLayout(gf).rooms.find(rm => rm.k === 'gather'), gk = roomK(gr), it = gr.d.item, ic0 = countItem(it);
    ok(['bone_relic', 'blood_moss'].includes(it) && OB[gk] === (it === 'bone_relic' ? O.RK_RELIC : O.RK_MOSS), '採集點不是神骨碎片或血苔');
    P.x = gk % MW + 1; P.y = (gk / MW) | 0; const gi0 = rkLayout(gf).rooms.filter(rm => rm.k === 'gather').indexOf(gr);
    for (let i = 0; i < 4; i++) { P.fat = 0; rkGather(gk); }
    ok(countItem(it) > ic0 && rkFS(gf).g[gi0] === 0 && OVAR[gk] === 1, '採集沒拿到或沒採完');
    const ic1 = countItem(it); rkGather(gk); ok(countItem(it) === ic1, '採完了還能採');

    // 7. 撤出：回到南緣；帶著撿骨人算救出、撿骨師記一筆
    const fav0 = nhSt().fav; S.ents.push(Object.assign(mkNpc(NH_PICKER), { def: 'np_bone', dpk: 1, id: 'dpk_test' }));
    const g0 = P.gold; dunRecall();
    ok(mapId() === 'nanhuang' && P.x === NH_OUT[0] && P.y === NH_OUT[1], '撤出沒回到南緣 ' + [mapId(), P.x, P.y]);
    ok(nhSt().fav === fav0 + 1 && P.gold > g0 && !S.ents.some(e => e.dpk), '帶出撿骨人沒記一筆或沒謝禮');
    ok(nhPicker() && !nhPicker().dpk, '南荒的撿骨師不見了');

    // 8. 存讀檔：裂口狀態留著；舊存檔沒有 S.rk → 補上
    rkEnter(); const sv = serialize(); newGame();
    ok(loadState(sv) && mapId() === 'rift1' && rkFS(4).open === 1 && rkSt().wufen === 1 && rkFS(1).tr[0] === 3, '讀檔後裂口狀態不見');
    const old = JSON.parse(sv); delete old.rk; old.map = 'nanhuang'; old.px = NH_OUT[0]; old.py = NH_OUT[1];
    newGame(); ok(loadState(JSON.stringify(old)) && S.v === 3 && mapId() === 'nanhuang', '舊存檔讀不進來');
    ok(rkSt().wufen === 0 && rkSt().c === -1, '舊存檔沒補上裂口狀態');
    window.mistPhase = mp0;

    // 9. 說明頁
    const hp = helpPages(), i = hp.findIndex(x => x[0] === '南荒');
    ok(i > 0 && hp[i][1].includes('酉神殘影') && hp[i][1].includes('啼霧') && hp[i][1].includes('神骨坑'), '說明沒寫裂口');
    return { fail, out };
  });
  console.log(JSON.stringify(r.out));
  console.log('ERRS', JSON.stringify(errs.slice(0, 8)));
  const fail = r.fail.concat(errs);
  console.log(fail.length ? 'FAIL ' + JSON.stringify(fail, null, 1) : 'rift ok');
  await b.close();
  process.exit(fail.length ? 1 : 0);
})();
