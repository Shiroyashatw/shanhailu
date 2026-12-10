// V2-CC 紅霧潮、侵蝕、會唸咒的敵人：強制紅霧潮三個階段；來襲時待在枯骨獸徑每 4 小時侵蝕 +1、生命上限跟著降、住店會降；
// 紅霧妖出現在枯骨獸徑（撲面侵蝕 +3、防禦 +1）；過後採得到血苔兩份；巫祝唸咒下一手施術、打到失衡就不施；舊存檔補 0
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });   // 跑條立刻完成（act.js）
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const force = (phase) => SHL_TIME._force(Object.assign({ wx: 'clear' }, { ev: phase ? { kind: 'redmist', phase } : null }));
    const at = (hour) => { S.t = Math.floor(S.t / 1440) * 1440 + hour * 60; };
    const peace = () => { for (const e of S.ents) if (e.k === 'mon') e.dead = 1; };
    P.sat = 100; P.fat = 0;

    // 1. 三個階段：mistPhase 照 SHL_TIME 的連日天象回答；換階段時寫一行
    ok(P.corrupt === 0, '開局侵蝕不是 0');
    for (const ph of ['omen', 'strike', 'after']) { force(ph); ok(mistPhase() === ph, `強制 ${ph} 時 mistPhase 回 ${mistPhase()}`); passTime(2, { safe: 1 }); ok(S.mistSaid === ph, ph + ' 沒有說一聲'); }
    force(null); ok(mistPhase() === '', '沒有紅霧潮時 mistPhase 不是空的');
    const sched = SHL_TIME.redmistYear(S.seed, 0); out.sched = sched.length;
    ok(sched.length <= 4 && sched.every(e => e.strikeEnd - e.strikeStart <= 2 && e.strikeStart - e.omenStart === 1), '排程不照舊版（一年最多四次、前兆一天、來襲最多三天）');

    // 2. 前兆：鎮民會提、野營 50 看天色說得出來；來襲貨郎不出門
    force('omen'); let talk = null; const np = S.ents.find(e => e.k === 'npc');
    for (let i = 0; i < 30 && !talk; i++) talk = mistTalk(np);
    ok(talk && /紅/.test(talk), '前兆時鎮民不提紅霧：' + talk);
    P.prof.ying.lv = 50; skyRead(); ok(/紅霧潮/.test(lastLog()), '野營 50 看天色說不出紅霧潮：' + lastLog());
    P.prof.ying.lv = 10; delete P.sk.ying_watch; delete P.sk.ying_sleep; skyRead();   // 學會的本事不會因為改回等級就忘（skill.js），要一起拿掉 ok(/看不出/.test(lastLog()), '野營 10 不該看得出：' + lastLog());
    force('strike'); ok(Object.keys(PED_LOCS).every(l => !peddlerAt(l)), '紅霧潮來襲貨郎還出門');

    // 3. 來襲時待在枯骨獸徑：每 4 小時侵蝕 +1，生命上限 −1；在別處不算
    peace(); const A = AREAS.find(a => a[0] === '枯骨獸徑'); let spot = null;
    for (let y = A[2] - 3; y <= A[2] + 3 && !spot; y++) for (let x = A[1] - 3; x <= A[1] + 3 && !spot; x++) if (passable(x, y) && !entAt(x, y)) spot = [x, y];
    P.x = spot[0]; P.y = spot[1]; at(9); P.mistAcc = 0;
    const hp0 = maxHp(); passTime(240, { safe: 1 }); peace();
    out.after4h = { corrupt: P.corrupt, max: maxHp(), hp0 };
    ok(P.corrupt === 1 && maxHp() === hp0 - 1, '枯骨獸徑待 4 小時侵蝕應 +1、上限 −1 ' + JSON.stringify(out.after4h));
    ok(FLOATS.some(f => /侵蝕 \+1/.test(f.text)), '侵蝕增加沒有飄字');
    P.x = 83; P.y = 30; passTime(240, { safe: 1 }); ok(P.corrupt === 1, '在鎮上也加了侵蝕');
    // 上限最低 10
    P.corrupt = 30; P.attr.ti = 0; ok(maxHp() >= 10, '侵蝕把上限壓到 10 以下'); P.attr.ti = 10;

    // 4. 狀態標籤、說明、生命條被吃掉的那段
    P.corrupt = 12; UI.refresh();
    const tag = Array.from(document.querySelectorAll('#tags .tag')).find(t => /侵蝕 12/.test(t.textContent));
    ok(tag && tag.dataset.tip === 'corrupt' && /客棧/.test(statTip('corrupt')), '侵蝕的標籤或說明不對');
    const eat = document.querySelector('#b-hp i s'); out.eat = eat && eat.style.width;
    ok(eat && parseFloat(eat.style.width) > 5, '生命條上沒畫出被侵蝕吃掉的那段');
    // 住店一晚 −10
    at(22); sleepUntilMorning(); ok(P.corrupt === 2, '住一晚侵蝕應 12 → 2，現在 ' + P.corrupt);
    // 鎮煞丹 −10
    P.corrupt = 15; addItem('r_gu_zhen', 1); useItem(P.inv.findIndex(i => i.id === 'r_gu_zhen')); ok(P.corrupt === 5, '鎮煞丹沒有降 10：' + P.corrupt);
    ok(craftRecipes('yao').some(R => R.id === 'r_gu_zhen'), '鎮煞丹的方子沒開');

    // 5. 夜裡枯骨獸徑的獸四成換成紅霧妖（玩家在鎮上、看不到）；白天換回來
    force('strike'); at(23); P.x = 83; P.y = 30; beastInit();
    const kugu = () => S.ents.filter(e => !e.dead && e.k === 'mon' && LAIRS[e.lair] && LAIRS[e.lair].src && LAIRS[e.lair].src[0] === 'kugu');
    for (let i = 0; i < 12 && !kugu().some(e => e.mon === 'wraith'); i++) { kugu().forEach(e => delete e.mistN); mistBeasts(); }
    const ws = kugu().filter(e => e.mon === 'wraith'); out.wraiths = [ws.length, kugu().length];
    ok(ws.length && ws.every(e => (areaAt(e.x, e.y) || [])[0] === '枯骨獸徑' || mdist(e, { x: e.hx, y: e.hy }) <= 6), '紅霧妖沒出現在枯骨獸徑');
    ok(ws.length < kugu().length || kugu().length === 1, '全部都換成紅霧妖了（應約四成）');
    ok(mistSprite('wraith', 0).width === 16 && mistSprite('wraith', 1) !== mistSprite('wraith', 0), '紅霧妖沒有畫或沒有飄動的格');
    // 紅霧撲面：侵蝕 +3，防禦時 +1
    const w = ws[0]; P.x = w.x; P.y = w.y + 1; if (!passable(P.x, P.y) || entAt(P.x, P.y)) { P.y = w.y; P.x = w.x - 1; }
    P.corrupt = 0; let tries = 0;
    while (P.corrupt === 0 && tries++ < 60) { P.hp = maxHp(); w.pi = FOE.wraith.pat.indexOf('corrupt'); w.charged = 0; P.defend = 0; foeAct(w); }
    ok(P.corrupt === 3, '紅霧妖撲面侵蝕應 +3，現在 ' + P.corrupt);
    tries = 0; while (P.corrupt === 3 && tries++ < 60) { P.hp = maxHp(); w.pi = FOE.wraith.pat.indexOf('corrupt'); w.charged = 0; P.defend = 1; foeAct(w); }
    ok(P.corrupt === 4, '防禦時紅霧撲面應 +1，現在 ' + P.corrupt); P.defend = 0;
    at(10); P.x = 83; P.y = 30; mistBeasts(); ok(!kugu().some(e => e.mon === 'wraith' && !e.aw), '天亮了紅霧妖沒換回來');

    // 6. 過後：枯骨獸徑多一叢血苔，可採兩份；沒有紅霧潮時看不到
    const moss = Object.keys(NODE_AT).map(Number).find(k => NODE_AT[k].o === O.GN_MOSS);
    ok(moss !== undefined && NODE_AT[moss].a === '枯骨獸徑', '枯骨獸徑沒有血苔的點');
    force(null); ok(!nodeShown(moss), '沒有紅霧潮也看得到血苔');
    force('after'); ok(nodeShown(moss) && canGather(moss), '過後看不到血苔');
    peace(); P.x = moss % MW; P.y = ((moss / MW) | 0) + 1; if (!passable(P.x, P.y)) P.y -= 2;
    const bm0 = countItem('blood_moss'); doGather(moss); out.moss = countItem('blood_moss') - bm0;
    ok(out.moss >= 2, '血苔沒採到兩份：' + out.moss);
    ok(GUILD.xuanhu.jobs.some(j => j[1] === 'blood_moss'), '懸壺社沒有要血苔的差事');

    // 7. 祭窟巫祝：腐骨沼沉淵祭窟的洞口前兩個；唸咒下一手施術（18–24、侵蝕 +2）；光環填滿前打到失衡就不施
    force(null); at(10); peace(); gotoMap('fuzhao', 56, 1);
    const sh = S.ents.filter(e => !e.dead && e.mon === 'shaman'); out.shaman = sh.map(e => [e.x, e.y]);
    ok(sh.length === 2 && sh.every(e => mdist(e, { x: 51, y: 77 }) <= 6), '洞口前沒有兩個巫祝 ' + JSON.stringify(out.shaman));
    const e = sh[0]; for (const o of S.ents) if (o.k === 'mon' && o !== e) o.dead = 1;
    const adj = DIRS.map(([dx, dy]) => [e.x + dx, e.y + dy]).find(([x, y]) => passable(x, y) && !entAt(x, y)); P.x = adj[0]; P.y = adj[1];
    P.hp = maxHp(); P.corrupt = 0; e.pi = FOE.shaman.pat.indexOf('chant'); e.charged = 0;
    const hpA = P.hp; foeAct(e);
    ok(e.charged === 'spell' && P.hp === hpA && foeIntent(e) === 'spell', '唸咒那一手出了手或下一手不是施術');
    ok(/唸咒/.test(hintText()), '提示列沒寫唸咒：' + hintText());
    let cast = 0; tries = 0;
    while (!cast && tries++ < 60) { P.hp = maxHp(); P.defend = 0; e.charged = 'spell'; const h = P.hp; foeAct(e); if (P.hp < h) cast = h - P.hp; }
    out.cast = [cast, P.corrupt];
    ok(cast > 0 && P.corrupt === 2 && e.charged === 0, '施術沒打中或侵蝕不是 +2 ' + JSON.stringify(out.cast));
    // 打斷：唸咒中失衡 → 光環碎、飄「打斷！」、下一手不施術
    e.pi = FOE.shaman.pat.indexOf('chant'); e.charged = 0; P.hp = maxHp(); foeAct(e); ok(e.charged === 'spell', '沒唸咒');
    stagger(e); ok(!e.charged && e._brk && foeIntent(e) !== 'spell', '失衡沒打斷唸咒');
    ok(FLOATS.some(f => f.text === '打斷！'), '打斷沒有飄字');
    const hpB = P.hp; e.sb = 0; foeAct(e); ok(!/血霧咒/.test(lastLog()) || P.hp === hpB, '打斷了還是施了術');
    // 蓄力也打得斷
    const corpse = mkMon('bogcorpse', e.x, e.y, 'tst'); corpse.charged = 1; stagger(corpse); ok(!corpse.charged && corpse._brk, '蓄力沒被打斷');

    // 8. 存讀檔；舊存檔沒有侵蝕補 0
    P.corrupt = 7; ok(loadState(serialize()) && P.corrupt === 7, '存讀檔後侵蝕不見了');
    const o = JSON.parse(serialize()); delete o.player.corrupt; ok(loadState(o) && P.corrupt === 0, '舊存檔沒補侵蝕 0');
    ok(helpPages().some(pg => pg[0] === '紅霧與侵蝕'), '說明頁沒有紅霧與侵蝕');
    SHL_TIME._force({});
    return { fail, out };
  });
  console.log(JSON.stringify(r.out));
  if (errs.length) console.log('ERRS', errs);
  if (r.fail.length || errs.length) { console.log('FAIL\n' + r.fail.join('\n')); process.exitCode = 1; } else console.log('mist OK');
  await b.close();
})();
