// V2-ZB 誰長什麼樣（SPEC-V2-LOOK 第 4 節）：每個 DEF 裡的人、每個 LOOK_SIG、人形的敵人畫得出來不丟例外；
// 同圖同職業兩人輪廓（頭／身形／持物／背）不完全相同；招牌樣子兩兩不同；存檔重載後同一人樣子一樣；
// 狀態層（冬、雨、雪、夜、節日）確實換、屋裡不換；連畫兩格不新建物件；推導不改基本樣子、不寫進存檔；接班的人不套招牌。失敗結束碼 1。
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && P);
  const r = await p.evaluate(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const human = (lk) => lk && !lk.spr && !lk.mist && !lk.zz;
    const ids0 = Object.keys(DEF), raw0 = JSON.stringify(ids0.map(id => DEF[id].look));
    // 1. 每個人、每個招牌、每個人形敵人都畫得出來
    let n = 0;
    for (const id of Object.keys(DEF)) {
      const d = DEF[id]; if (!d.look) continue;
      try { const lk = lookOf({ k: 'npc', def: id }); charSprite(lk); charSprite(lk, 1); charTop(lk); charTop(lk, 1); if (human(lk)) { bustCanvas(lk, 'calm'); n++; } const s = lookDesc({ k: 'npc', def: id }); ok(typeof s === 'string' && s.length > 0 && s.length <= 14, id + ' 一句話不對：' + s); }
      catch (e) { fail.push(id + ' 丟例外：' + e.message); }
    }
    out.n = n;
    for (const id in LOOK_SIG) { ok(!!DEF[id], '招牌樣子的人不存在：' + id); if (!DEF[id]) continue; const lk = lookOf({ k: 'npc', def: id }); ok(Object.keys(LOOK_SIG[id]).every(k => lk[k] === LOOK_SIG[id][k]), id + ' 沒套上招牌樣子'); }
    for (const m of Object.keys(FOE_SPR)) try { const lk = foeLook(m); charSprite(lk); charSprite(lk, 1); charTop(lk); ok(foeLook(m) === lk, m + ' 敵人樣子每次新建'); } catch (e) { fail.push('敵人 ' + m + ' 丟例外：' + e.message); }
    // 招牌樣子兩兩不同（遮掉名牌也認得出：至少輪廓或衣色有差）
    const sig = Object.keys(LOOK_SIG).filter(id => DEF[id]), key = (lk) => [lk.head, lk.body, lk.build || '', lk.hand || '', lk.back || '', lk.cloth].join('/');
    const sk = new Map(); for (const id of sig) { const k = key(lookOf({ k: 'npc', def: id })); ok(!sk.has(k), `${id} 跟 ${sk.get(k)} 的招牌一樣`); sk.set(k, id); }
    // 嘍囉跟頭目輪廓不同
    const sil = (lk) => [lk.head, lk.body, lk.build || '', lk.hand || '', lk.back || ''].join('/');
    for (const [a, c] of [['bandit', 'qq_tou'], ['qq_hunter', 'qq_tou'], ['hs_hunter', 'hs_hunter2'], ['je_cultist', 'cult_hunter'], ['soldier_dead', 'soldier_dead_e']]) if (FOE_SPR[a] && FOE_SPR[c]) ok(sil(foeLook(a)) !== sil(foeLook(c)), `${a} 跟 ${c} 輪廓一樣`);
    ok(new Set(['bandit', 'deserter', 'je_cultist', 'soldier_dead', 'hs_hunter'].map(m => sil(foeLook(m)))).size === 5, '匪、逃兵、教徒、屍、殺手有輪廓相同的');
    // 2. 同圖同職業：輪廓（頭、身形、持物、背）至少一樣不同
    // ybe_ 是路上事件的人，沒有固定的圖（pos 0,0 會被算成溪口村）：各自一組，不跟隨機擺出來的市集攤比
    const grp = {}; for (const id of Object.keys(DEF)) { const d = DEF[id]; if (!human(d.look) || d.look.fd || d.look.head === 'skull' || LW_SKIP.test(id) || LOOK_SIG[id]) continue; const g = (/^yb_yxx_|^ybe_/.test(id) ? id : lwRegion(d)) + ':' + lwOcc(d); (grp[g] = grp[g] || []).push(id); }   // 節攤的人各在各的圖（link9x.js），不會同圖
    const silOf = (id) => { const lk = lookOf({ k: 'npc', def: id }); return [lk.head, lk.build || '', lk.hand || '', lk.back || ''].join('/'); };
    let pairs = 0; const same = [];
    for (const [g, ids] of Object.entries(grp)) { const seen = new Map(); for (const id of ids) { const s = silOf(id); pairs++; if (seen.has(s)) same.push(`${g} ${seen.get(s)}=${id}(${s})`); else seen.set(s, id); } }
    ok(!same.length, '同圖同職業輪廓一樣：' + same.slice(0, 6).join('；') + (same.length > 6 ? `…共 ${same.length}` : ''));
    out.groups = Object.keys(grp).length;
    // 3. 狀態層：拿灰窯鎮街上一個人來換情況
    if (mapId() !== 'wild') gotoMap('wild', 84, 20);
    const e = S.ents.find(x => x.k === 'npc' && !x.dead && DEF[x.def] && lwOcc(DEF[x.def]) === 'farm' && !LOOK_SIG[x.def]) || S.ents.find(x => x.k === 'npc' && !x.dead && human(DEF[x.def].look));
    const ew = S.ents.find(x => x.k === 'npc' && !x.dead && DEF[x.def] && lwOcc(DEF[x.def]) === 'watch');
    let outK = -1; for (let k = 0; k < MW * MH; k++) if (inTown(k % MW, (k / MW) | 0) && BIN[k] < 0 && passable(k % MW, (k / MW) | 0)) { outK = k; break; }
    let inK = -1; for (let k = 0; k < MW * MH; k++) if (BIN[k] >= 0) { inK = k; break; }
    const at = (x, k) => { x.x = k % MW; x.y = (k / MW) | 0; };
    const SD = SHL_DATA.TIME.SEASON_DAYS, T0 = S.t;
    const set = (se, d, h, wx) => { S.t = (se * SD + d) * 1440 + h * 60; SHL_TIME._force({ wx }); };
    at(e, outK);
    set(0, 5, 10, 'clear'); const fixed = lookOf(e); ok(lookOf(e) === fixed, '同一情況兩次拿到不同物件');
    ok(!festOf(S.t), '春 6 日不該是節日（測試要換一天）');
    set(3, 5, 10, 'clear'); const win = lookOf(e); ok(win !== fixed && (win.body === 'furcoat' || win.head === 'furcap' || win.scarf), '冬天戶外沒換冬衣：' + JSON.stringify(win));
    set(0, 5, 10, 'rain'); const rain = lookOf(e); ok(rain.head === 'douli' && rain.body === 'suoyi', '雨天的農夫沒戴斗笠披蓑衣：' + JSON.stringify(rain));
    const other = S.ents.find(x => x.k === 'npc' && !x.dead && DEF[x.def] && /^(shop|server|doctor|official)$/.test(lwOcc(DEF[x.def])) && !LOOK_SIG[x.def]);
    if (other) { const k0 = other.x, k1 = other.y; at(other, outK); ok(lookOf(other).wet === 1 && lookOf(other).body !== 'suoyi', '雨天不做粗活的人沒淋濕'); other.x = k0; other.y = k1; }
    set(3, 5, 10, 'snow'); ok(lookOf(e).snowy === 1, '下雪沒積在肩上');
    if (ew) { at(ew, outK); set(0, 5, 22, 'clear'); ok(lookOf(ew).hand === 'lantern', '夜裡更夫沒提燈籠'); }
    const pat = S.ents.find(x => x.def === 'guard_g3'); at(pat, outK); set(0, 5, 22, 'clear'); ok(lookOf(pat).hand === 'lantern', '夜裡巡街的差役沒提燈籠'); set(0, 5, 10, 'clear'); ok(lookOf(pat).hand !== 'lantern', '白天巡街的還提燈');
    const g1 = S.ents.find(x => x.def === 'guard_g1'); at(g1, outK); set(0, 5, 22, 'clear'); ok(lookOf(g1).hand !== 'lantern', '站崗不走動的也提燈');
    const fd = (() => { for (let d = 0; d < SD * 4; d++) { const t = d * 1440 + 600; if (festsOf(t, 'huiyao').length) return d; } return -1; })();
    ok(fd >= 0, '找不到節日');
    const fem = S.ents.find(x => x.k === 'npc' && !x.dead && DEF[x.def] && lwFemOf(x) && !lookOf(x).kid && !/^(veil|nuo|hood|douli|helmet|furcap)$/.test(lookOf(x).head) && !LW_NOFEST.has(lwOcc(DEF[x.def])));
    if (fem) { at(fem, outK); S.t = fd * 1440 + 600; SHL_TIME._force({ wx: 'clear' }); const fl = lookOf(fem); ok(fl.flower && fl.cloth !== lwFixed(DEF[fem.def], DEF[fem.def].look).f.cloth, '過節女子沒插花、衣色沒換：' + JSON.stringify(fl)); } else fail.push('找不到鎮上的女子');
    // 屋裡不換（冬、雨、雪都不換）
    at(e, inK); set(3, 5, 10, 'snow'); ok(lookOf(e) === fixed, '屋裡也換了冬衣或積雪');
    set(0, 5, 10, 'rain'); ok(lookOf(e) === fixed, '屋裡也穿蓑衣');
    // 4. 連畫兩格不新建物件
    at(e, outK); set(3, 5, 10, 'snow'); P.x = e.x; P.y = e.y + 1;
    headClose(); hover = null; ANIM.clear(); draw(performance.now());
    const looks0 = S.ents.filter(x => x.k === 'npc' && !x.dead).map(x => eLook(x)), n0 = CH_SPR.size;
    draw(performance.now() + 16); draw(performance.now() + 600);
    const looks1 = S.ents.filter(x => x.k === 'npc' && !x.dead).map(x => eLook(x));
    ok(CH_SPR.size === n0, `重畫多建了 ${CH_SPR.size - n0} 張小人圖`);
    ok(looks0.every((l, i) => l === looks1[i]), '兩格之間 eLook 回了新物件');
    const mons = S.ents.filter(x => x.k === 'mon'); ok(mons.every(m => eLook(m) === eLook(m)), '敵人的樣子每次新建');
    S.t = T0; SHL_TIME._force({});
    // 5. 推導不改基本樣子、不寫進存檔
    ok(JSON.stringify(ids0.map(id => DEF[id].look)) === raw0, '推導改到了 DEF 的基本樣子');
    const sv = serialize(); ok(!/"beardStyle"|"wrinkle"|"hand":"lantern"/.test(sv), '推出來的細節寫進了存檔');
    // 6. 接班的人不套招牌、換了樣子
    const st = S.npc.seats.np_qian, keep = st.p; st.p = newPerson('np_qian'); seatApply();
    const nl = lookOf({ k: 'npc', def: 'np_qian' }); ok(nl.hand !== 'abacus' || nl.build !== 'stout' || nl.head !== 'cap', '接班的人還長得跟錢四海一樣');
    try { charSprite(nl); } catch (x) { fail.push('接班的人畫不出來：' + x.message); }
    st.p = keep; seatApply(); ok(lookOf({ k: 'npc', def: 'np_qian' }).hand === 'abacus', '換回來沒套回招牌');
    // 7. 存一次檔，留給重載比對
    out.snap = Object.keys(DEF).filter(id => DEF[id].look).map(id => id + JSON.stringify(lookOf({ k: 'npc', def: id }))).join('\n');
    save();
    return { fail, out };
  });
  // 重載：從存檔讀回來，同一人樣子一樣
  await p.reload(); await p.waitForFunction(() => typeof S !== 'undefined' && S && P);
  const again = await p.evaluate(() => Object.keys(DEF).filter(id => DEF[id].look).map(id => id + JSON.stringify(lookOf({ k: 'npc', def: id }))).join('\n'));
  const fail = r.fail.slice();
  { const c = new Set(again.split('\n')), has = new Set(again.split('\n').map(x => x.slice(0, x.indexOf('{')))), d = r.out.snap.split('\n').filter(x => !c.has(x) && has.has(x.slice(0, x.indexOf('{')))); if (d.length) fail.push(`重載後樣子變了 ${d.length} 個：` + d.slice(0, 2).join(' | ')); }   // 重載後才加進 DEF 的人（讀檔時才建的）不算
  // 舊存檔：沒有這一版任何東西的存檔照樣讀得進來、畫得出來
  const old = await p.evaluate(() => { const o = JSON.parse(serialize()); for (const k in o.npc.seats) { const p = o.npc.seats[k].p; if (p) delete p.sex; } const okk = loadState(JSON.stringify(o)); let bad = ''; try { for (const e of S.ents) if (e.k === 'npc') charSprite(eLook(e)); draw(performance.now()); } catch (x) { bad = x.message; } return { okk, bad }; });
  if (!old.okk) fail.push('舊存檔讀不進來'); if (old.bad) fail.push('舊存檔讀進來畫不出來：' + old.bad);
  await p.evaluate(() => localStorage.clear());
  if (errs.length) fail.push('頁面錯誤：' + errs.slice(0, 3).join(' | '));
  console.log(`畫了 ${r.out.n} 個人、${r.out.groups} 組同圖同職業`);
  await b.close();
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); }
  console.log('OK');
})();
