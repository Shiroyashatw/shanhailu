// V2-9O 修錯包的回歸：鎮民不把過路的人換到門口、過路的人不走門與田；做長工作時鎮南的小事不跳；名字用光不卡死；差事樣板代號不重複；畫面每一格不抽遊戲的亂數；慢畫面也補得到擊中
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const fail = [], errs = [], ok = (c, m) => { if (!c) fail.push(m); };
  const JS = path.resolve(__dirname, '../js'), ids = fs.readdirSync(JS).flatMap(f => [...fs.readFileSync(path.join(JS, f), 'utf8').matchAll(/^fqTpl\('(\w+)'/gm)].map(m => m[1]));
  ok(ids.length > 50, '差事樣板沒讀到'); ok(new Set(ids).size === ids.length, '差事樣板代號重複 ' + ids.filter((x, i) => ids.indexOf(x) !== i));
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; window.RN = 0; const M = Math.random; Math.random = () => { RN++; return M(); }; });
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForFunction(() => typeof S !== 'undefined' && S && P && S.ents);
  fail.push(...await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }; closePanel(); headClose(); window.CHAT_OFF = 1;
    // 差事：四件都在，各歸各家
    ok(FQ_T.q_escort.f === 'qiongqi' && FQ_T.ql_escort.f === 'qinglong' && FQ_T.g_herb.f === 'gumu' && FQ_T.hg_herb.f === 'huangu', '改名的差事歸錯家');
    // 畫面不抽亂數（人都畫過一次以後）
    klxS(); draw(performance.now()); const r0 = RN; for (let i = 0; i < 5; i++) klxS(); ok(RN === r0, 'klxS 每叫一次都抽亂數');
    // 名字用光：同一個姓要 400 個也回得來，而且還是那個姓
    let n = ''; for (let i = 0; i < 400; i++) n = NPC_GEN.nameOf('yo' + i, 'soldier', 'm', 0, '溫'); ok(/^溫./.test(n), '名字用光時給錯 ' + n);
    // 三身國那扇門：站在門上的鎮民要出來、過路的人擋在門外，換位也不把他換到門上；他自己找路也不走門
    gotoMap('sanshen', ...MAPS.sanshen.entry); S.ents = [];
    const at = (() => { for (let k = 0; k < MW * MH; k++) { const x = k % MW, y = (k / MW) | 0; if (OB[k] === O.DOOR && inb(x, y + 1) && passable(x, y + 1, { k: 'npc', rf: 1 })) return [x, y]; } })();
    for (const def of Object.keys(RF_KINDS)) {
      const d = mkNpc(Object.values(DEF).find(d => d.map === 'sanshen' && d.pos && d.bed)), w = Object.assign(mkNpc(DEF[def]), { id: 'yow', rf: { o: 0, d: 1, t0: S.t, i: 0 } });
      Object.assign(d, { x: at[0], y: at[1] }); Object.assign(w, { x: at[0], y: at[1] + 1 }); S.ents = [d, w]; P.x = MAPS.sanshen.entry[0]; P.y = MAPS.sanshen.entry[1];
      for (let i = 0; i < 12; i++) { d.x = at[0]; d.y = at[1]; stepTo(d, at[0], Math.min(MH - 2, at[1] + 6)); if (OB[K(w.x, w.y)] === O.DOOR) { fail.push(def + ' 被換到門上'); break; } }
      ok(!passable(at[0], at[1], w) && passable(at[0], at[1], d), def + ' 走得進門');
    }
    // 鎮南：做半小時的事 300 次，路上的小事都不跳（原本平均會跳十幾次）；走一步一步照樣遇得到
    gotoMap('zhennan', 53, 50); SHL_TIME._force({ wx: 'clear' }); const T0 = S.t, go = (mins, n) => { let c = 0; for (let i = 0; i < n; i++) { nsbS().rb = {}; S.t = T0; P.hp = maxHp(); P.sat = 100; P.fat = 0; S.ents = S.ents.filter(e => e.k !== 'mon'); passTime(mins, {}); if (S.ents.some(e => e.def === 'nsb_rbnpc')) c++; S.ents = S.ents.filter(e => e.def !== 'nsb_rbnpc'); headClose(); closePanel(); } return c; };
    const long = go(30, 300), step = go(2, 3000); ok(!long, '做事的中途跳出路上的小事 ' + long); ok(step > 0, '走路遇不到路上的小事了');
    // 慢畫面：擊中那一格整格跳過去，下一次畫還是補一下，只補一次
    const t = taStart('砍樹', {}, null), hit = t.f.findIndex(f => f[6]), end = t.f.slice(0, hit + 1).reduce((s, f) => s + f[5], 0); ACT = { t0: t.t0, dur: 1e9, ta: t }; ANIM.delete(P.id);
    taPose(P, t.t0 + 1); ok(t.hits === 0, '還沒到就擊中'); taPose(P, t.t0 + end + 5); taPose(P, t.t0 + end + 6); ok(t.hits === 1, '跳過的擊中沒補或補了兩次 ' + t.hits); ACT = null;
    return fail;
  }));
  await b.close(); const all = fail.concat(errs);
  if (all.length) { console.log('FAIL\n' + all.join('\n')); process.exit(1); } console.log('yofix ok');
})();
