// V2-EC 沉淵祭窟：洞口（白天添炭、夜裡坐著、撞了只說話、硬闖兩個一起動手、上香放行）、四層（樓梯、怪、深層倍率）、
// 第三層的王倒下石壁塌開與委託清窟一次、掉落（殘卷、玄石、換魂頁）、陷阱與採集、調息、存讀檔與舊存檔補預設、說明頁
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
    const at = (h) => { S.t = (day()) * 1440 + h * 60; beastHour(); };
    P.hp = maxHp(); P.fat = 0; addItem('lantern', 1);

    // 1. 洞口外景：黑崖、裂口、供桌、三個炭盆、裂幡；白天信徒跪著、兩個巫祝不動手
    S.t = 1440 + 10 * 60; exitGo(MAPS.wild.exits[0]); gotoMap('fuzhao', JK_OUTAT[0], JK_OUTAT[1] - 3); beastHour();
    const cnt = (o) => { let n = 0; for (let k = 0; k < OB.length; k++) if (OB[k] === o) n++; return n; };
    ok(OB[K(...JK_MOUTH)] === O.JK_MOUTH && cnt(O.JK_TABLE) === 1 && cnt(O.JK_BRAZIER) === 3 && cnt(O.JK_BANNER) === 1 && cnt(O.JK_CLIFF) > 30, '洞口外景少東西');
    ok(cnt(O.JK_KNEEL) === 3, '白天沒有三個跪著的信徒 ' + cnt(O.JK_KNEEL));
    const g = jkGuards(); out.guards = g.length;
    ok(g.length === 2 && g.every(jkCalm), '洞口沒有兩個不動手的巫祝');
    const hp0 = P.hp; for (let i = 0; i < 40; i++) for (const e of jkGuards()) monTurn(e);
    ok(P.hp === hp0 && jkGuards().every(jkCalm), '巫祝自己動手了');
    out.day = jkGuards().map(e => [e.x, e.y]);
    ok(jkGuards().some(e => e.x === JK_YARD.guard[0] && e.y === JK_YARD.guard[1]), '白天沒有一個守在裂口邊 ' + JSON.stringify(out.day));
    ok(!dangerNear() || !jkGuards().some(e => mdist(e, P) <= 6), '不動手的巫祝算成危險');
    // 撞上去只說話
    const ge = jkGuards()[1], d = DIRS.find(([dx, dy]) => passable(ge.x - dx, ge.y - dy) && !entAt(ge.x - dx, ge.y - dy));
    P.x = ge.x - d[0]; P.y = ge.y - d[1]; const ghp = ge.hp; tryMove(d[0], d[1]);
    ok(ge.hp === ghp && jkCalm(ge) && !ge.aw, '撞巫祝打下去了或惹怒了');
    // 夜裡兩個坐在洞口；信徒散了
    at(22); for (let i = 0; i < 30; i++) for (const e of jkGuards()) monTurn(e);
    out.night = jkGuards().map(e => [e.x, e.y, e.sit]);
    ok(jkGuards().every(e => e.sit && JK_YARD.seat.some(s => s[0] === e.x && s[1] === e.y)), '夜裡巫祝沒坐在洞口 ' + JSON.stringify(out.night));
    ok(cnt(O.JK_KNEEL) === 0, '夜裡信徒沒散');
    at(10); for (let i = 0; i < 30; i++) for (const e of jkGuards()) monTurn(e);
    ok(objHint(K(...JK_MOUTH)).st.includes('上香'), '洞口提示沒說要上香');

    // 2. 沒上香：裂口出「硬闖」；硬闖兩個一起動手、人被推回來
    P.x = JK_MOUTH[0]; P.y = JK_MOUTH[1]; mapStepped();
    ok(HEAD && HEAD.opts.length === 1 && HEAD.opts[0].label === '硬闖', '沒上香的裂口選單不對 ' + (HEAD && HEAD.opts.map(o => o.label)));
    pickL('硬闖');
    ok(mapId() === 'fuzhao' && P.x === JK_OUTAT[0] && P.y === JK_OUTAT[1] && jkGuards().every(e => e.aw), '硬闖沒讓兩個巫祝一起動手');
    P.x = JK_MOUTH[0]; P.y = JK_MOUTH[1]; mapStepped(); ok(mapId() === 'fuzhao' && !HEAD, '巫祝動手了還進得去');
    // 供桌：巫祝盯著不能上香
    addItem('incense', 2); P.x = JK_YARD.table[0]; P.y = JK_YARD.table[1] + 1; ODEF[O.JK_TABLE].use(...JK_YARD.table, K(...JK_YARD.table));
    ok(countItem('incense') === 2 && S.jk.pass !== jkDawn(), '巫祝動手時還能上香');
    // 換一天：巫祝回來、不動手；上一炷香放行
    for (const e of S.ents) if (e.k === 'mon') e.dead = 1; S.t += 1440; P.x = 56; P.y = 1; beastDawn();   // 補窩不在玩家看得到的地方
    ok(jkGuards().length === 2 && jkGuards().every(jkCalm), '隔天巫祝沒補回來 ' + jkGuards().length);
    P.x = JK_YARD.table[0]; P.y = JK_YARD.table[1] + 1; headClose(); ODEF[O.JK_TABLE].use(...JK_YARD.table, K(...JK_YARD.table));
    ok(pickL('上一炷香'), '供桌沒有上香的選項');
    ok(countItem('incense') === 1 && S.jk.pass === jkDawn() && OVAR[K(...JK_YARD.table)] === 1, '上香沒放行或供桌沒插上香');
    P.x = JK_MOUTH[0]; P.y = JK_MOUTH[1]; mapStepped();
    ok(HEAD && pickL('順著裂口往下走') && mapId() === 'jiku1', '上了香進不去 ' + mapId());

    // 3. 四層：名字、樓梯、怪池；第三層有祭窟巫祝與石祭台、往下的路封著
    const names = { 1: [], 2: [], 3: [], 4: [] };
    for (const e of S.ents) if (e.k === 'mon' && !e.dead) names[1].push(FOE[e.mon].name);
    ok(MAPS.jiku1.name === '沉淵祭窟・淵口' && OB[K(P.x, P.y)] === O.JK_OUT, '第一層名字或出口不對');
    const goF = (f) => { const F = jkLayout(f - 1), at0 = cellXY(f === 4 ? F.next || F.boss : F.down); P.x = at0[0]; P.y = at0[1]; headClose(); mapStepped(); return pickL('下到'); };
    for (const f of [2, 3]) { ok(goF(f) && mapId() === 'jiku' + f, '下不到第 ' + f + ' 層'); for (const e of S.ents) if (e.k === 'mon' && !e.dead) names[f].push(FOE[e.mon].name); }
    const F3 = jkLayout(3), boss = S.ents.find(e => e.boss && !e.dead);
    ok(boss && boss.mon === 'shaman' && boss.clear === 'jiku' && FOE[boss.mon].name === '祭窟巫祝', '第三層的王不是祭窟巫祝');
    ok(OB[K(cellXY(F3.boss)[0] - 1, cellXY(F3.boss)[1] - 1)] === O.JK_ALTAR, '第三層沒有石祭台');
    ok(F3.next ? OB[K(...cellXY(F3.next))] === O.DWALL : OB[K(...cellXY(F3.boss))] !== O.JK_DN, '王沒倒下往下的路就開了');
    const pool = new Set([].concat(names[1], names[2], names[3]).map(n => n.replace('精・', '')));
    out.pool = [...pool];
    ok(['沼蛭', '沉淵祭蛇', '沼屍', '窯屍'].filter(n => pool.has(n)).length >= 3, '怪池不對 ' + out.pool);
    ok(names[2].concat(names[3]).some(n => n.startsWith('精・')), '第二、三層沒有菁英');
    // 王身上：殘卷、玄石 ×2
    ok(boss.inv.some(i => i.id === 'scroll_xi') && boss.inv.some(i => i.id === 'ore_xs' && i.n === 2), '王身上沒有殘卷或玄石 ' + JSON.stringify(boss.inv));
    // 換魂頁 20%：王倒地前塞進身上（重複生成）
    let pg = 0; for (let i = 0; i < 300; i++) { delete S.maps.jiku3; JKF[3] = null; const keep = S.ents; S.ents = []; jkInit(3); if (S.ents.find(e => e.boss).inv.some(it => it.id === 'page_huanhun')) pg++; S.ents = keep; }
    out.page = pg / 300; ok(pg / 300 > 0.12 && pg / 300 < 0.28, '換魂頁機率不像 20% ' + out.page);

    // 4. 打倒第三層的王：清窟一次、委託達成（洞口的不算）、王房旁的石壁塌開
    const jq = S.quests.find(q => q.id === 'b_jiku'); questTake(jq);
    ok(jq.need === 1 && jq.dun === 'jiku', '祭窟巫祝委託沒改成清窟一次');
    const others = S.ents.filter(e => e.k === 'mon' && !e.dead && !e.boss); others.forEach(e => e.dead = 1);
    const gi = S.gitems.length; killEnt(boss, P);
    ok(S.flags.jikuClear === 1 && jkFS(3).open === 1 && jq.status === 'done', '王倒下沒算清窟或委託沒達成');
    ok(OB[K(...cellXY(F3.next || F3.boss))] === O.JK_DN && passable(...cellXY(F3.next || F3.boss)), '王倒下石壁沒塌開');
    ok(S.gitems.slice(gi).some(i => i.id === 'scroll_xi'), '殘卷沒掉在地上');
    const sx = S.gitems.find(i => i.id === 'scroll_xi'); addItem('scroll_xi', 1); S.gitems.splice(S.gitems.indexOf(sx), 1);
    readScroll(P.inv.findIndex(i => i.id === 'scroll_xi')); ok(hasSkill('xi'), '研讀殘卷沒學到調息');

    // 5. 第四層：深層倍率、名字、淵底巫祝；打倒不再算清窟
    ok(goF(4) && mapId() === 'jiku4', '塌開的石壁下不去');
    const deep = S.ents.filter(e => e.k === 'mon' && !e.dead), db = deep.find(e => e.boss);
    ok(db && FOE[db.mon].name === '淵底巫祝' && db.deep, '第四層的王不是淵底巫祝');
    const D = SHL_DATA.DUN_DEEP, E = SHL_DATA.DUN_ELITE, sh = FOE.shaman;
    ok(FOE[db.mon].hp === Math.round(sh.hp * (1 + D.hp) * E.hp) && FOE[db.mon].spell.dmg[1] === Math.round(sh.spell.dmg[1] * (1 + D.dmg) * E.dmg), '淵底巫祝的倍率不對');
    const n4 = deep.find(e => !e.boss && !e.elite);
    ok(n4 && FOE[n4.mon].name.startsWith('深・') && FOE[n4.mon].hp === Math.round(FOE[FOE[n4.mon].base].hp * (1 + D.hp)), '深層的怪沒加「深・」或生命沒 ×1.2');
    ok(FOE.shaman.hp === sh.hp && FOE.serpent.name === '沉淵祭蛇', '原本的怪被改了');
    deep.filter(e => !e.boss).forEach(e => e.dead = 1); killEnt(db, P);
    ok(S.flags.jikuClear === 1, '深層的王也算清窟了');

    // 6. 陷阱與採集（第一層）：踩中、察覺後撞上去出拆的選單；玄石或毒藤採得到、採完就沒了
    gotoMap('jiku1', ...cellXY(jkLayout(1).up)); calm();
    const F1 = jkLayout(1), t0 = F1.traps[0];
    out.traps = F1.traps.map(t => t.k); ok(F1.traps.length === JK_CNT.trap && F1.traps.every(t => ['gas', 'trip', 'rock'].includes(t.k)), '陷阱不是瘴氣、絆索、落石');
    const tk = K(...cellXY([t0.x, t0.y])), hpT = P.hp, fatT = P.fat; P.x = tk % MW; P.y = (tk / MW) | 0; mapStepped();
    ok(jkFS(1).tr[0] === 3 && (P.hp < hpT || P.fat > fatT || P.poison || !lightVal()), '踩到陷阱沒中');
    P.hp = maxHp(); P.fat = 0; P.poison = 0;
    const t1 = F1.traps[1], k1 = K(...cellXY([t1.x, t1.y])); jkFS(1).tr[1] = 2; mapSet(k1, O.JK_TRAP, ['gas', 'trip', 'rock'].indexOf(t1.k));
    ok(!passable(k1 % MW, (k1 / MW) | 0), '察覺的陷阱不擋路');
    ODEF[O.JK_TRAP].use(k1 % MW, (k1 / MW) | 0, k1); ok(HEAD && HEAD.opts[0].label.startsWith('拆'), '撞陷阱沒出拆的選單'); pickL('拆');
    ok(jkFS(1).tr[1] === 3 && OB[k1] === 0, '拆完陷阱沒消失');
    const gr = F1.rooms.find(rm => rm.k === 'gather'), gk = roomK(gr), it = gr.d.item, c0 = countItem(it);
    ok(['ore_xs', 'vine_du'].includes(it) && OB[gk] === (it === 'ore_xs' ? O.JK_ORE : O.JK_VINE), '採集點不是玄石或毒藤');
    P.x = gk % MW + 1; P.y = (gk / MW) | 0; for (let i = 0; i < 4; i++) jkGather(gk);
    ok(countItem(it) > c0 && jkFS(1).g === 0 && OVAR[gk] === 1, '採集沒拿到或沒採完');
    const c1 = countItem(it); jkGather(gk); ok(countItem(it) === c1, '採完了還能採');

    // 7. 調息：露宿疲累回復 +25%
    if (!hasSk('xi')) learnSk('xi', 'old'); const sk = P.skills.slice(), rec = P.sk.xi; delete P.sk.xi; P.skills = sk.filter(s => s !== 'xi'); const r0 = sleepInfo().rec; P.skills = sk; P.sk.xi = rec;   // 會不會看登記表的 P.sk，舊欄位 P.skills 裡有也算
    ok(Math.abs(sleepInfo().rec - r0 * 1.25) < 1e-9, '調息沒讓疲累回復 +25%');

    // 8. 存讀檔：還在第一層、陷阱與採集狀態留著；舊存檔沒有 S.jk、委託還是殺兩個 → 補上預設、改成清窟一次
    const sv = serialize(); newGame(); ok(loadState(sv) && mapId() === 'jiku1' && jkFS(1).tr[1] === 3 && OVAR[gk] === 1 && jkFS(3).open === 1, '讀檔後祭窟狀態不見');
    const old = JSON.parse(sv); delete old.jk; old.map = 'fuzhao'; old.px = JK_OUTAT[0]; old.py = JK_OUTAT[1];
    const oq = old.quests.find(q => q.id === 'b_jiku'); delete oq.dun; Object.assign(oq, { need: 2, prog: 1, status: 'active', where: '腐骨沼' });
    newGame(); ok(loadState(JSON.stringify(old)) && S.v === 3, '舊存檔讀不進來');
    const nq = S.quests.find(q => q.id === 'b_jiku');
    ok(nq.need === 1 && nq.prog === 0 && nq.dun === 'jiku' && nq.where.includes('祭窟'), '舊存檔的委託沒改 ' + JSON.stringify(nq));
    ok(!S.jk && jkSt().c === -1 && jkSt().pass === -1, '舊存檔沒補上祭窟狀態');

    // 9. 說明頁
    const hp = helpPages(), i = hp.findIndex(x => x[0] === '祭窟');
    ok(i > 0 && hp[i - 1][0] === '盜墓' && hp[i][1].includes('上香') && hp[i][1].includes('地城事件'), '說明沒有祭窟頁');
    return { fail, out };
  });
  console.log(JSON.stringify(r.out));
  console.log('ERRS', JSON.stringify(errs.slice(0, 8)));
  const fail = r.fail.concat(errs);
  console.log(fail.length ? 'FAIL ' + JSON.stringify(fail, null, 1) : 'abyss ok');
  await b.close();
  process.exit(fail.length ? 1 : 0);
})();
