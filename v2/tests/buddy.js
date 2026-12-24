// 第 48 批 9F 同行夥伴：十二位都邀得到（條件不足邀不到）、孩子邀不到、同時一位；跟隨與換圖；倒下回家不死；三種吩咐；十二項本事；
// 想家與自己回去；店與作息恢復；話的句數與上限；記錄與三個門檻；舊存檔、存讀檔不會變兩個；最後真按鍵走一趟。用法：node v2/tests/buddy.js
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const url = 'file://' + path.resolve(__dirname, '../index.html'), SHOT = process.env.SHOT; if (SHOT) fs.mkdirSync(SHOT, { recursive: true });
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = []; p.setDefaultTimeout(120000);
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const r = await p.evaluate(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); }, IDS = Object.keys(YF_WHO);
    headClose(); closePanel(); window.CHAT_OFF = 1; SHL_TIME.weatherHere = () => 'clear'; npcDawn = () => {};   // 測試一跳好幾百天：石敢、老葛是會換人的職位，先關掉生老病死
    const lg = (t) => S.log.slice(-10).some(l => t.test(l.t)), noMon = () => { S.ents = S.ents.filter(e => e.k !== 'mon'); };
    const heal = () => { P.hp = maxHp(); P.sat = 90; P.fat = 0; P.cold = 0; P.bleed = P.poison = 0; S.over = null; };
    // 站到這個人家的那張圖，挑一天他有空的白天
    const visit = (d, free = true) => {
      const m = DEF[d].map || 'wild'; if (mapId() !== m) { const x = MAPS[m].exits && MAPS[m].exits[0]; gotoMap(m, DEF[d].pos[0], DEF[d].pos[1] + 1); }
      noMon(); heal(); const e = S.ents.find(x => x.def === d); let n = 0;
      S.t = Math.floor(S.t / 1440) * 1440 + 600; while (!!yfFree(e) !== free && n++ < 400) S.t += 1440;
      e.st = 'n'; e.hurt = 0; e.dead = 0; e.down = null; const q = DIRS.map(([x, y]) => [e.x + x, e.y + y]).find(([x, y]) => passable(x, y) && !entAt(x, y)); if (q) { P.x = q[0]; P.y = q[1]; } else { P.x = e.x; P.y = e.y + 1; }
      return e;
    };
    const ready = (d) => { yfS(); S.heart = S.heart || {}; S.heart[d] = { st: 2, i: 1 }; const e = visit(d); e.aff = 45; if (S.yf.m[d]) S.yf.m[d].rest = 0; return e; };
    const join = (d) => { if (yfCur()) yfHome(yfCur(), 'bye'); const e = ready(d); if (!yfJoin(e)) throw new Error(d + ' 邀不到：' + [yfCan(e), yfWhy(e), yfFree(e), e.st, !!e.down]); return e; };
    const opt = (e) => talkOpts(e, 0).find(o => o.act === 'yf_ask');
    const field = () => { gotoMap('guandao', 110, 39); noMon(); heal(); for (let y = 30; y < 50; y++) for (let x = 60; x < 100; x++) if ([-3, -2, -1, 0, 1, 2, 3].every(i => [-1, 0, 1].every(j => passable(x + i, y + j) && !entAt(x + i, y + j))) && !inTown(x, y)) { P.x = x; P.y = y; const e = yfCur(); e.x = x - 1; e.y = y; return e; } };
    const foe = (x, y, k = 'wolf') => { const o = spawnFoe(k, P.x + x, P.y + y); o.aw = 1; o.seen = S.t; return o; };

    // 1 名單：十二位、六個外區都有、西山四位、都是成年人；有第二段心事
    const reg = {}; for (const d of IDS) { const g = MAPS[DEF[d].map || 'wild'].region || 'xishan'; reg[g] = (reg[g] || 0) + 1; ok(childOk({ k: 'npc', def: d }), d + ' 不是成年人'); ok(HEART[d] && HEART[d].next, d + ' 沒有兩段心事'); ok(YF_WHO[d].n === DEF[d].n, d + ' 名字對不上'); ok(ITEMS[YF_WHO[d].gift[0]] && PROF[YF_WHO[d].prof] && MAPS[YF_WHO[d].go[0]], d + ' 門檻的東西不存在'); }
    out.reg = reg; ok(IDS.length === 12 && Object.keys(reg).length === 7 && reg.xishan === 4, '名單不對 ' + JSON.stringify(reg));
    // 條件不足、孩子
    { const e = visit('np_shigan'); e.aff = 60; ok(!opt(e), '心事沒了就能邀'); S.heart = { np_shigan: { st: 2 } }; e.aff = 10; ok(opt(e) && opt(e).dis && !yfJoin(e), '好感不夠也能邀'); e.aff = 45; ok(!opt(e).dis, '條件夠了還是灰的');
      P.wanted = 1; ok(opt(e).dis, '通緝中也肯'); P.wanted = 0; }
    { const kid = S.ents.find(e => childIs(e)); ok(kid, '找不到孩子'); YF_WHO[kid.def] = Object.assign({}, YF_WHO.np_shigan, { n: DEF[kid.def].n }); S.heart[kid.def] = { st: 2 }; kid.aff = 90; ok(!yfCan(kid) && !yfJoin(kid) && !opt(kid) && !kid.follow, '孩子邀得到'); delete YF_WHO[kid.def]; delete S.heart[kid.def]; }
    // 每一位：沒空推掉一句、有空答應；換圖跟過來；回家後在原來那張圖
    for (const d of IDS) {
      let e = ready(d);
      if (d !== 'hs2_yu') { e = visit(d, false); interactPanel(e); headDo('yf_ask'); ok(HEAD && HEAD.line.includes(YF_TALK[d].no) && !e.yf, d + ' 沒空也跟來 ' + (HEAD && HEAD.line)); headClose(); e = visit(d); }
      else { SHL_TIME.weatherHere = () => 'rain'; ok(!yfFree(e), '宓驛路雨天也肯'); SHL_TIME.weatherHere = () => 'clear'; }
      interactPanel(e); headDo('yf_ask'); ok(e.yf && e.follow && yfCur() === e, d + ' 邀不到 ' + yfWhy(e)); headClose();
      if (!e.yf) continue;
      const o = IDS.find(x => x !== d); ok(yfWhy({ def: o, aff: 99 }), '同時帶了兩位');
      const home = mapId(), to = home === 'guandao' ? 'xikou' : 'guandao'; gotoMap(to, to === 'guandao' ? 110 : 47, to === 'guandao' ? 39 : 46);
      ok(S.ents.includes(e) && mdist(e, P) <= 1, d + ' 換圖沒跟上'); ok(!(S.maps[home].ents || []).some(x => x.def === d), d + ' 家裡還有一個');
      const acts = talkOpts(e, 0).map(x => x.act); ok(acts.includes('yf_cmd') && acts.includes('yf_bye') && !acts.includes('trade') && !acts.includes('crime'), d + ' 同行時的鈕不對 ' + acts);
      ok(talkOpts(e, 4).length === 3, '吩咐不是三種'); yfHome(e, 'bye');
      ok(!S.ents.includes(e) && S.maps[home].ents.filter(x => x.def === d).length === 1 && !yfCur() && !e.follow, d + ' 沒回家');
    }
    // 2 跟隨：走開幾格跟得上、撞他換位、隔太遠回到身邊
    { const e = (join('kl_cook'), field()); for (let i = 0; i < 3; i++) { P.x++; passTime(2, {}); } ok(mdist(e, P) <= 2, '沒跟上 ' + mdist(e, P));
      e.x = P.x - 1; e.y = P.y; const a = [e.x, e.y], c = [P.x, P.y]; tryMove(a[0] - c[0], a[1] - c[1]); ok(P.x === a[0] && P.y === a[1] && mdist(e, P) <= 1, '撞他不換位');
      e.x = P.x - 30; for (let i = 0; i < 3; i++) passTime(2, {}); ok(mdist(e, P) <= 12, '走丟了沒回來 ' + mdist(e, P)); }
    // 3 吩咐：打（遠的也去）、守（貼身的才打）、別動
    { const e = field(), c = S.yf.cur, seq = (ord, x) => { noMon(); heal(); e.x = P.x - 1; e.y = P.y; e.hp = e.mhp; c.ord = ord; c.sk = 1; const o = foe(x, 0); o.trapW = 99; const h = o.hp = o.mhp = 500; for (let i = 0; i < 12; i++) { c.sk = 1; followTurn(e); } return { d: h - o.hp, m: mdist(e, o), h: mdist(e, P) }; };
      const f = seq('fight', 4), g = seq('guard', 4), g1 = seq('guard', 1), s = seq('stay', 1); out.ord = { f, g, g1, s };
      ok(f.d > 0, '打：沒打到'); ok(!g.d && g.h <= 1, '守：跑出去了'); ok(g1.d > 0, '守：貼身的沒打'); ok(!s.d && s.h === 1, '別動：動了');
      c.ord = 'stay'; gotoMap('xikou', 47, 46); ok(c.ord === 'fight', '換圖還別動');
      // 傷害約你的三到四成
      field(); noMon(); const o = foe(1, 0); o.hp = o.mhp = 1e6; P.eq.main = P.eq.main || null; const w0 = weaponDmg; weaponDmg = () => [20, 20]; for (let i = 0; i < 2000; i++) yfHit(e, o); weaponDmg = w0; const q = (1e6 - o.hp) / 2000 / 20; out.dmg = +q.toFixed(3); ok(q > .28 && q < .4, '傷害比例不對 ' + q);
      // 沒察覺的不去驚動
      noMon(); const z = foe(3, 0); z.aw = 0; ok(!yfFoes(e).length, '去驚動沒察覺的'); 
      // 本事一場一次；血少就退
      noMon(); c.ord = 'fight'; c.sk = 0; const y = foe(1, 0); y.hp = y.mhp = 500; e.x = P.x + 2; e.y = P.y; followTurn(e); ok(c.sk === 1 && lg(/一勺敲/), '本事沒用出來');
      e.hp = 5; const d0 = mdist(e, y); followTurn(e); ok(mdist(e, y) > d0, '血少沒退'); }
    // 4 倒下：不死、回家歇三天、你打不到他、不算殺人
    { const e = field(), k0 = S.stats.kills, w0 = P.wanted, kr = P.karma; ok(attack(P, e) === 0 && strike(e, {}) === 0, '打得到夥伴'); noMon(); const o = foe(-2, 0); e.hp = 1; for (let i = 0; i < 60 && e.yf; i++) attack(o, e);
      ok(!e.yf && !e.dead && !yfCur() && S.maps.kunlun.ents.includes(e) && e.hp === e.mhp, '倒下沒回家'); ok(S.stats.kills === k0 && P.wanted === w0 && P.karma === kr, '算成殺人'); ok(lg(/撐不住/), '沒說撐不住');
      ok(yfWhy(e) === '還在歇著' && e.hurt >= day() + 2, '沒有歇幾天'); const g = visit('kl_cook'); S.t += 4 * 1440; ok(yfWhy(g) === '', '歇完還邀不到 ' + yfWhy(g)); }
    // 5 各一項本事
    { const cmp = (d, f, t) => { const e = join(d); field(); const on = f(); S.yf.cur.ord = 'stay'; const off = f(); S.yf.cur.ord = 'fight'; out[d] = [off, on]; ok(t(on, off), `${d} 本事沒作用 ${JSON.stringify([off, on])}`); };
      const RN = pwRnd; pwRnd = () => 0.01;
      cmp('np_shigan', () => { const m = P.eq.main; if (!m) { P.eq.main = Object.keys(SHL_DATA.BASES).find(k => SHL_DATA.BASES[k].slot === 'main' && SHL_DATA.BASES[k].dmg); } const v = weaponDmg()[1]; P.eq.main = m; return v; }, (a, b) => a > b && a <= b * 1.2 + 1);
      cmp('xb_f2', () => gatherYield({ kind: 'herb', item: 'herb_zx', n: 1 }) - 0, (a, b) => a >= b);
      { const n0 = countItem('ye_cai'); gatherYield({ kind: 'herb', item: 'ye_cai', n: 1 }); ok(countItem('ye_cai') - n0 >= 2, '卓柚沒多採一份'); }
      cmp('xk_chief', wxPace, (a, b) => a < b);
      cmp('np_ge', () => { P.sat = 50; yfRested(1); return P.sat; }, (a, b) => a === b + 15);
      cmp('qq2_inn', () => SELL_MULTS.reduce((x, f) => x * f(yfCur(), { id: 'hide', n: 1 }), 1), (a, b) => Math.abs(a / b - 1.06) < 1e-9);
      { const ms = MAPS.guandao.cold; MAPS.guandao.cold = 12; cmp('yzu_elder', coldRate, (a, b) => b > 0 && a < b); MAPS.guandao.cold = ms; }
      cmp('hyn_hunter', () => { let n = 0; for (let i = 0; i < 40; i++) beastLoot(FOE.wolf, (id, k) => { if (id === 'meat') n += k; }); return n; }, (a, b) => a > b);
      { noMon(); const o = foe(6, 0); o.aw = 0; S.yf.cur.ord = 'fight'; yfStep(); ok(o._yw && lg(/朔：「/), '朔沒示警'); }
      cmp('ds_sweeper', () => { P.corrupt = 0; corruptAdd(10); const v = P.corrupt; P.corrupt = 0; return v; }, (a, b) => b === 10 && a === 7);
      cmp('kl_cook', () => { let n = 0; const e = yfCur(), D0 = dodgeChance; dodgeChance = () => 0; for (let i = 0; i < 60; i++) { noMon(); heal(); e.x = P.x - 1; e.y = P.y; const o = foe(1, 0); foeAct(o); n += maxHp() - P.hp; } dodgeChance = D0; heal(); return n; }, (a, b) => a < b * .8);
      cmp('hs2_yu', () => { P.lights = { lantern: { until: S.t + 999, add: 1 } }; const v = lightVal(); P.lights = {}; return v; }, (a, b) => a === b + 1);
      cmp('ss3_doc', () => { P.hp = 20; sickGive('fenghan', '測'); yfRested(0); const v = P.hp + (sickHas('fenghan') ? 0 : 1000); delete P.sick.cur.fenghan; heal(); return v; }, (a, b) => a > b + 1000);
      cmp('qg_pilot', carryCap, (a, b) => a === b + 12); pwRnd = RN; }
    // 6 想家：到了天數說、再兩天自己回去；店「出門了」、回來照常、作息照舊
    { const e = join('np_shigan'); ok(!isOpen('hy_smith') && closedTag('hy_smith') === '出門了' && canTrade(e).includes('出門在外'), '店沒掛出門了'); field(); S.yf.cur.t0 = S.t - 5 * 1440; yfStep(); ok(S.yf.cur.ask && e.yf && lg(/想家/), '沒說想家'); S.yf.cur.t0 -= 2 * 1440; yfStep(); ok(!e.yf && !yfCur() && S.maps.wild.ents.includes(e), '沒自己回去');
      gotoMap('wild', 100, 27); noMon(); S.t = Math.floor(S.t / 1440) * 1440 + 1440 * (festOf(S.t) ? 6 : 1) + 600; ok(isOpen('hy_smith') || festShut('hy_smith', S.t), '回來店還關著'); outBack(S.t); const a = anchorOf(DEF.np_shigan, hour()); ok(mdist(e, { x: a[1], y: a[2] }) <= a[3] + 3, '作息沒恢復 ' + [e.x, e.y, a]); }
    // 被關：先回家，下次同行會提
    { const e = join('np_ge'); field(); const L = lawArrest; S.yf.jail = 0; yfHome(e, ''); S.yf.jail = 1; join('np_ge'); ok(S.yf.did.jail === S.t && !S.yf.jail, '被關過沒記著'); }
    // 7 話：每位三十句以上、同一位不重複、會提到兩位夥伴、上限
    for (const d of IDS) { const T = YF_TALK[d], v = Object.values(T); ok(v.length >= 38 && new Set(v).size === v.length, `${d} 的話 ${v.length} 句或有重複`); ok(['pal1', 'pal2'].every(k => IDS.some(o => o !== d && T[k].includes(YF_WHO[o].n))), d + ' 沒提到別的夥伴'); for (const k of ['yes', 'no', 'bye', 'ask', 'gone', 'down', 'th1', 'th2', 'th3', 'go', 'boss', 'cup', 'fish', 'jail', 'dyn', 'dun', 'fest', 'night']) ok(T[k], d + ' 缺 ' + k); ok(v.every(s => s.length <= 34), d + ' 有太長的話 ' + v.filter(s => s.length > 34)); }
    ok(new Set(IDS.flatMap(d => Object.values(YF_TALK[d]))).size === IDS.reduce((n, d) => n + Object.keys(YF_TALK[d]).length, 0), '有兩位說同一句');
    out.lines = IDS.reduce((n, d) => n + Object.keys(YF_TALK[d]).length, 0);
    { const e = join('qq2_inn'); field(); window.CHAT_OFF = 0; S.yf.tk = -1e9; S.yf.m.qq2_inn.st = 3; let n = 0; const s0 = say; say = function (at) { if (at === e) n++; return s0.apply(this, arguments); }; const t = S.t; while (S.t < t + 180) { noMon(); headClose(); passTime(2, {}); } window.CHAT_OFF = 1; say = s0; out.said = n; ok(n >= 2 && n <= 4, '三小時說了 ' + n + ' 句');
      S.yf.did.fish = S.t; ok(yfPick(e) === YF_TALK.qq2_inn.fish && yfPick(e) !== YF_TALK.qq2_inn.fish, '釣大魚沒提或提兩次'); }
    // 8 記錄、三個門檻、夥伴頁
    { const e = join('hyn_hunter'); field(); const m = S.yf.m.hyn_hunter; m.st = 0; m.pl = ['一', '二', '三']; m.bo = []; m.fe = []; const h0 = countItem('hyn_hide'); yfStep(); ok(m.pl.includes('官道西段') && m.st === 1 && countItem('hyn_hide') === h0 + 1, '門檻一沒給東西 ' + JSON.stringify(m));
      const o = foe(1, 0); o.boss = 1; killEnt(o, P); ok(m.bo.length === 1 && S.yf.did.boss === S.t, '首領沒記'); noMon(); m.pl.push('四', '五', '六', '七', '八'); const x0 = JSON.stringify(P.prof.zong); S.yf.cur.fg = 0; yfStep(); ok(m.st === 2 && JSON.stringify(P.prof.zong) !== x0, '門檻二沒教');
      m.fe = ['甲', '乙', '丙']; yfStep(); ok(m.st === 3, '門檻三沒到'); gotoMap('danhu', 57, 11); noMon(); yfStep(); ok(m.go === 1, '帶你去的地方沒算'); charPanel(); PANEL.tab = 'pw'; renderPanel(); const h = document.body.innerHTML; ok(h.includes('同行') && h.includes('官道西段') && h.includes('冰牆下'), '夥伴頁沒寫'); closePanel(); }
    // 9 存讀檔：同行中的人不會變兩個；舊存檔沒有這一份照樣讀
    { join('np_shigan'); field(); const s = serialize(); ok(loadState(s) && yfCur() && yfCur().def === 'np_shigan', '讀檔後不見了'); ok(!S.maps.wild.ents.some(e => e.def === 'np_shigan') && S.ents.filter(e => e.def === 'np_shigan').length === 1, '讀檔變兩個');
      yfHome(yfCur(), 'bye'); const o = JSON.parse(serialize()); delete o.yf; ok(loadState(JSON.stringify(o)) && !yfCur(), '舊存檔讀不進來'); passTime(4, {}); ok(S.yf === undefined, '沒用到就建了存檔欄位'); }
    return { fail, out };
  });
  // 真按鍵：F 開、數字鍵邀他、走幾步、F 吩咐「守」、請他回家
  const go = await p.evaluate(() => { headClose(); closePanel(); S.heart = { np_shigan: { st: 2, i: 1 } }; gotoMap('wild', 100, 27); S.ents = S.ents.filter(e => e.k !== 'mon'); P.wanted = 0; S.over = null; const e = S.ents.find(x => x.def === 'np_shigan'); S.t = Math.floor(S.t / 1440) * 1440 + 600; while (!yfFree(e)) S.t += 1440; e.aff = 45; e.st = 'n'; e.hurt = 0; e.x = 100; e.y = 25; P.x = 100; P.y = 26; for (const o of S.ents) if (o !== e && mdist(o, P) < 2) o.x += 6; P.face = [0, -1]; UI.refresh(); return [passable(100, 26), S.ents.filter(o => o !== e && mdist(o, P) <= 1).length]; });
  const press = async (act) => { const i = await p.evaluate((a) => headActive().findIndex(o => o.act === a), act); if (i < 0 || i > 9) { await p.evaluate(a => headDo(a), act); return 'mouse'; } await p.keyboard.press(String((i + 1) % 10)); return i; };
  await p.keyboard.press('f'); await p.waitForTimeout(300); const k1 = await press('yf_ask'); await p.waitForTimeout(300); if (SHOT) await p.screenshot({ path: SHOT + '/ask.png' });
  const a1 = await p.evaluate(() => ({ cur: yfCur() && yfCur().def, line: HEAD && HEAD.line })); await p.keyboard.press('Escape'); await p.waitForTimeout(150);
  for (const k of ['ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowLeft']) { await p.keyboard.press(k); await p.waitForTimeout(220); }
  const a2 = await p.evaluate(() => mdist(yfCur(), P)); await p.evaluate(() => { const e = yfCur(); interactPanel(e); }); const k2 = await press('yf_cmd'); await p.waitForTimeout(200); if (SHOT) await p.screenshot({ path: SHOT + '/cmd.png' }); const k3 = await press('yf_guard'); await p.waitForTimeout(150);
  const a3 = await p.evaluate(() => S.yf.cur.ord); await p.evaluate(() => interactPanel(yfCur())); const k4 = await press('yf_bye'); const a4 = await p.evaluate(() => !yfCur());
  if (a1.cur !== 'np_shigan' || a2 > 3 || a3 !== 'guard' || !a4 || [k1, k2, k3, k4].includes('mouse')) r.fail.push('真按鍵走不通 ' + JSON.stringify({ go, a1, a2, a3, a4, k: [k1, k2, k3, k4] }));
  console.log(JSON.stringify(r.out)); if (errs.length) r.fail.push('主控台錯誤 ' + errs.slice(0, 5).join(' | '));
  console.log(r.fail.length ? 'FAIL\n' + r.fail.join('\n') : 'buddy ok'); await b.close(); process.exit(r.fail.length ? 1 : 0);
})();
