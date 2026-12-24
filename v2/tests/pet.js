// 第 44 批 4B 寵物：買（撞攤子、帶走）、流浪的餵三天收服、詞綴的機率（各 2000 次）、20 個詞綴各有作用且悶悶不樂時沒有、三顆心、
// 跟著走（換圖、進屋、乘車、坐船、騎馬、窄路換位）、不被打也不被算（S.ents、目擊、人頭數、頭上沒有動手的鈕）、家裡兩隻、倒下醒來在身邊、存讀檔、
// 每個介面（pwAdd、pwKindAdd、pwAfAdd、pwCur、pwHas、pwAll、pwTabAdd、pwIs、PW_AVOID）用一次；最後照玩家的按鍵走一趟：灰窯買狗 → 出鎮 → 打一架 → 露宿 → 回鎮 → 開「夥伴」頁
const { chromium } = require('playwright'); const path = require('path');
const url = 'file://' + path.resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 }), errs = [];
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const r = await p.evaluate(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    closePanel(); headClose(); window.CHAT_OFF = 1; SHL_TIME.weatherHere = () => 'clear';
    const at = (h, d) => { S.t = (d === undefined ? Math.floor(S.t / 1440) : d) * 1440 + h * 60; };
    const rest = () => { P.fat = 0; P.sat = 90; P.thirst = 0; P.hp = maxHp(); P.wanted = 0; P.bleed = P.poison = 0; };
    const go = (m, x, y) => { if (mapId() !== m) gotoMap(m, x, y); P.x = x; P.y = y; P._path = null; headClose(); closePanel(); mapTick({}); pwStep(); };
    const clear = () => { S.pw.list = S.pw.list.filter(e => e.ps === 'stray'); };
    const mark = () => S.log[S.log.length - 1], since = (m) => { const i = S.log.lastIndexOf(m); return S.log.slice(i + 1); };
    const near = (e, d) => e && e.m === mapId() && Math.max(Math.abs(e.x - P.x), Math.abs(e.y - P.y)) <= (d || 2);
    rest(); at(10, 1); P.gold = 5000;

    // 0. 舊存檔：沒有 S.pw 讀得進來
    const o0 = JSON.parse(serialize()); delete o0.pw;
    ok(loadState(JSON.stringify(o0)) && S.pw && Array.isArray(S.pw.list), '沒有 S.pw 的舊存檔讀不進來');

    // 1. 貓狗攤：五座鎮都有攤子與攤主；攤子格子走得過去的旁邊；晚上收攤
    for (const m in PW_VEND) {
      const v = PW_VEND[m]; go(m, v.at[0], v.at[1] + 1); at(10);
      mapTick({}); ok(OB[K(v.at[0], v.at[1])] === O.PW_STALL, m + ' 沒有貓狗攤');
      ok(S.ents.some(e => e.def === v.id), m + ' 白天沒有攤主');
      ok(DEF[v.id].n.length <= 5 && DEF[v.id].lines.length <= 3 && DEF[v.id].lines.every(s => s.length <= 30), m + ' 攤主的名字或話不合規');
      at(22); mapTick({}); ok(!S.ents.some(e => e.def === v.id), m + ' 晚上攤主沒收攤'); at(10); mapTick({});
    }
    // 2. 買：撞攤子開面板、三張卡、只看得出第一個詞綴、帶走
    go('wild', PW_VEND.wild.at[0], PW_VEND.wild.at[1] + 1); clear(); at(10);
    tryMove(0, -1); ok(PANEL && PANEL.m === 'wild', '撞攤子沒開面板');
    const cards = document.querySelectorAll('.pwcard'); ok(cards.length === 3, '攤子不是三張卡 ' + cards.length);
    const of = pwOffers('wild');
    ok(Array.from(cards).every((c, i) => c.querySelectorAll('.pwafs img').length === 1 && c.querySelectorAll('.pwq').length === of[i].af.length - 1 + (of[i].bad ? 1 : 0)), '卡上不是只露第一個詞綴');
    ok(of.every(x => pwPrice(x) >= 30 && pwPrice(x) <= 80), '價錢不在 30–80 兩');
    const g0 = P.gold, pr = pwPrice(of[0]); document.querySelector('.pwcard').click(); document.querySelector('[data-act="buy"]').click();
    const dog = pwCur(); ok(dog && g0 - P.gold === pr && !PANEL && near(dog, 1), '帶走不對');
    ok(pwOffers('wild').length === 2, '賣掉的那隻還在攤上');
    // 沒有房子只能一隻
    tryMove(0, -1); ok(PANEL && /只能養一隻/.test(document.querySelector('[data-act="buy"]').textContent), '沒房子還能買第二隻'); closePanel();
    // 攤上的貨每天換一批，不累積
    for (let d = 0; d < 5; d++) { S.t += 1440; pwStep(); pwOffers('wild'); }
    ok(Object.keys(S.pw.shop).length <= 1 && S.pw.shop.wild.pets.length === 3, '攤上的貨一直長 ' + Object.keys(S.pw.shop).length);
    // 3. 流浪的：餵三個不同的日子會跟你走（有一隻又沒房子就不來，頭上說一句）
    let st = S.pw.list.find(e => e.ps === 'stray' && e.m === 'wild'); ok(st, '灰窯沒有流浪的貓狗');
    st.x = P.x + 1; st.y = P.y; if (!passable(st.x, st.y) || entAt(st.x, st.y)) { st.x = P.x - 1; }
    addItem('meat', 10); addItem('bread', 5);
    for (let d = 0; d < 3; d++) { tryMove(st.x - P.x, st.y - P.y); ok(HEAD && HEAD.e === st && !headRows()[0].some(o => DANGER_ACTS.includes(o.act)), '流浪的頭上按鈕不對'); headDo('pw_feed'); headClose(); S.t += 1440; }
    ok(st.ps === 'stray' && SAYS.some(s => s.at === st), '已經有一隻又沒房子，流浪的還是跟來了');
    const keep = dog; S.pw.list.splice(S.pw.list.indexOf(dog), 1); st.fd = [day() - 2, day() - 1]; tryMove(st.x - P.x, st.y - P.y); headDo('pw_feed'); headClose();
    ok(st.ps === 'follow' && pwCur() === st && pwHearts(st) === 1, '餵滿三天沒跟來');
    out.cat = st.kind;
    // 貓只吃肉和魚
    ok(pwEats('cat', 'meat') && pwEats('cat', 'river_fish') && !pwEats('cat', 'bread') && pwEats('dog', 'bread') && !pwEats('dog', 'tea') && !pwEats('dog', 'mold_meat'), '吃的不對');
    S.pw.list.splice(S.pw.list.indexOf(st), 1); S.pw.list.push(keep);

    // 4. 詞綴的機率：各 2000 次
    for (const k of ['dog', 'cat']) {
      const n = [0, 0, 0, 0, 0], pool = PW_KINDS[k].pool; let bad = 0, dup = 0, out0 = 0;
      for (let i = 0; i < 2000; i++) { const r = pwRoll(k); n[r.af.length - (r.bad ? 1 : 0)]++; if (r.bad) bad++; if (new Set(r.af).size !== r.af.length) dup++; if (r.af.some(c => !pool.includes(c)) || (r.bad && !PW_BADS.includes(r.bad))) out0++; }
      out['roll_' + k] = [n[1], n[2], n[3], bad];
      ok(Math.abs(n[1] / 2000 - 0.6) < 0.04 && Math.abs(n[2] / 2000 - 0.3) < 0.04 && Math.abs(n[3] / 2000 - 0.1) < 0.025 && Math.abs(bad / 2000 - 0.3) < 0.04 && !dup && !out0, k + ' 詞綴的機率不對 ' + out['roll_' + k]);
    }

    // 5. 每個詞綴都有作用，悶悶不樂時沒有
    const mk = (code, ps) => { clear(); const isBad = PW_AF[code].bad, kind = PW_KINDS.dog.pool.includes(code) ? 'dog' : 'cat'; const e = pwNew(kind, { af: isBad ? [PW_KINDS[kind].pool[0]] : [code], bad: isBad ? code : '', xp: 30 }); e.ps = 'follow'; e.m = mapId(); const q = pwNear(P.x, P.y, e); e.x = q[0]; e.y = q[1]; S.pw.list.push(e); if (ps === 'home') { e.ps = 'home'; e.hm = 'hy'; } return e; };
    const sulk = (e, on) => { e.full = on ? S.t - 1 : S.t + 2880; };
    const both = (code, f, ps) => { const e = mk(code, ps); sulk(e, 0); const a = f(e); sulk(e, 1); const c = f(e); out['af_' + code] = [a, c]; return [a, c]; };
    // 找一塊鎮外的空地
    gotoMap('wild', 30, 60); let ox = 0, oy = 0;
    for (let y = 6; y < MH - 6 && !ox; y++) for (let x = 6; x < MW - 6; x++) { let g = 1; for (let dy = -3; dy <= 3 && g; dy++) for (let dx = -4; dx <= 4; dx++) if (!passable(x + dx, y + dy) || inTown(x + dx, y + dy) || OB[K(x + dx, y + dy)] || GR[K(x + dx, y + dy)] === G.WATER) { g = 0; break; } if (g) { ox = x; oy = y; break; } }
    out.field = [ox, oy];
    ok(ox, '找不到鎮外的空地'); const field = () => { go('wild', ox, oy); for (const e of S.ents) if (e.k === 'mon' && mdist(e, P) < 14) e.dead = 1; rest(); };
    field(); at(12);
    { const [a, c] = both('xiu', (e) => { S.pw.seen = null; S.gitems.push({ x: e.x + 2, y: e.y, id: 'wood', n: 1 }); const m0 = mark(); for (let i = 0; i < 2; i++) pwStep(); S.gitems.pop(); return since(m0).some(l => /叫/.test(l.t)); }); ok(a && !c, '嗅藏沒作用 ' + [a, c]); }
    { const [a, c] = both('hu', (e) => { const w = mkMon('wolf', P.x + 1, P.y, 'pwT' + S.uid++); w.hp = w.mhp = 5000; S.ents.push(w); e.x = P.x + 1; e.y = P.y + 1; for (let i = 0; i < 6; i++) { P.hp = maxHp(); pwStep(); } const d = 5000 - w.hp; w.dead = 1; return d; }); ok(a > 0 && c === 0, '護主沒作用 ' + [a, c]); }
    at(23);
    { const [a, c] = both('jing', () => campRisk(S.t)); ok(c > 0 && Math.abs(a / c - PW_N.JING) < 0.01, '警醒沒作用 ' + [a, c]); }
    { const [a, c] = both('an', () => sleepInfo().rec); ok(Math.abs(a / c - PW_N.AN) < 0.01, '安神沒作用 ' + [a, c]); }
    { const [a, c] = both('ye', () => lightVal()); ok(a === c + PW_N.YE, '夜眼沒作用 ' + [a, c]); }
    at(12);
    { const [a, c] = both('gan', () => { const w = mkMon('wolf', P.x + 3, P.y, 'pwT' + S.uid++); S.ents.push(w); const n = notices(w); w.dead = 1; return n; }); ok(!a && c, '趕獸沒作用 ' + [a, c]); }
    { const h0 = hasSk('zong_trace'); const [a, c] = both('zong', () => trackRead(0)); ok(!h0 && a && !c, '尋蹤沒作用（辨痕）'); }
    { const [a, c] = both('zong', () => { const bt = { id: 'pwT', trk: 1, st: 0, m: 'wild', x: 40, y: 40, ox: 8, oy: -6, name: '測試', d: day(), days: 5 }; S.bt = (S.bt || []).concat(bt); let g = null; try { for (const f of TRK_LEAD) for (const l of f() || []) if (l.k === 'lbtpwT') g = l.go; } catch (er) { g = { err: er.message }; } S.bt.pop(); return g ? [g.x, g.y].join() : 'none'; }); ok(a === '44,37' && c === '48,34', '尋蹤沒作用（懸賞） ' + [a, c]); }
    { const [a, c] = both('diao', () => { const w = mkMon('wolf', P.x + 3, P.y, 'pwT' + S.uid++); w.hp = w.mhp = 99999; S.ents.push(w); addItem('s3_arrow', 200); let n = 0; for (let i = 0; i < 100; i++) { P.weArw = 0; P.hp = maxHp(); playerShoot(w); n += P.weArw || 0; } w.dead = 1; P.weArw = 0; return n; }); ok(a > 15 && a < 45 && c === 0, '叼箭沒作用 ' + [a, c]); }
    { const [a, c] = both('lie', () => { let m = 0; beastLoot({ meat: [2, 2], skin: [0, 0] }, (id, n) => { if (id === 'meat') m += n; }); return m; }); ok(a === 3 && c === 2, '獵伴沒作用 ' + [a, c]); }
    { const [a, c] = both('cai', () => [PRICE_MULTS.reduce((m, f) => m * f(null, 'bread'), 1), SELL_MULTS.reduce((m, f) => m * f(null, { id: 'bread' }), 1)].map(v => Math.round(v * 100)).join()); ok(a === '95,105' && c === '100,100', '招財沒作用 ' + [a, c]); }
    { const [a, c] = both('nie', () => SHL_TIME.stealthMult(S.t)); ok(Math.abs(a / c - PW_N.NIE) < 0.01, '躡足沒作用 ' + [a, c]); }
    { const [a, c] = both('ling', (e) => { S.pw.seen = null; const w = mkMon('wraith', P.x + 6, P.y, 'pwT' + S.uid++); S.ents.push(w); const l0 = S.log[S.log.length - 1]; pwStep(); w.dead = 1; return S.log[S.log.length - 1] !== l0 && /邪物/.test(S.log[S.log.length - 1].t); }); ok(a && !c, '靈覺沒作用 ' + [a, c]); }
    { let wd = day(); while (SHL_TIME.seasonOf(wd * 1440 + 120) !== 3) wd++; at(2, wd); const [a, c] = both('nuan', () => coldRate()); out.cold = [a, c]; ok(c > 0 && Math.abs(a / c - PW_N.NUAN) < 0.01, '暖懷沒作用 ' + [a, c]); at(12); }
    { const [a, c] = both('jian', () => { const r0 = pwRnd; pwRnd = () => 0; const n0 = countItem('berry'); try { pwDaily(); } finally { pwRnd = r0; } return countItem('berry') - n0; }); ok(a === 2 && c === 0, '撿寶沒作用 ' + [a, c]); }
    // 捕鼠：曬架受潮也不發霉（悶悶不樂時照常發霉）
    { const dr0 = dryRnd; dryRnd = () => 0; const [a, c] = both('shu', () => { const rk = { m: 'wild', x: P.x, y: P.y, slots: [{ id: 'meat', wet: 1 }] }; try { dryDawn(rk, S.t); } catch (er) { return 'err ' + er.message; } return rk.slots[0].st || 'ok'; }); dryRnd = dr0; ok(a === 'ok' && c === 'mold', '捕鼠沒作用 ' + [a, c]); }
    // 看家：在家的那隻，在家睡多 4 小時
    { go('wild', 54, 44); P.gold = 9000; ok(!homeBuy('hy') || homeMine('hy'), '買不到房子'); const s = HOME_BY.hy, inC = homeCells(s, 'in'); P.x = inC[0][0]; P.y = inC[0][1]; at(22);
      const [a, c] = both('kan', () => { at(22); S.home.rest = null; BUMP_F = 1; try { homeSleep(P.x, P.y, K(P.x, P.y)); } finally { BUMP_F = 0; } return S.home.rest ? Math.round((S.home.rest.until - S.t) / 60) : -1; }, 'home');
      ok(a === c + PW_N.KAN_H && c > 0, '看家沒作用 ' + [a, c]); }
    // 小毛病：貪吃一天要餵兩回、膽小打起來詞綴全關、黏人在家就悶、愛叫容易被察覺
    field(); at(12);
    { const e = mk('tan'); e.fedD = -1; addItem('meat', 5); pwFeed(e); const f1 = e.full - S.t; pwFeed(e); const n2 = e.fedN; pwFeed(e); ok(f1 === PW_N.FULL_TAN && n2 === 2 && e.fedN === 2, '貪吃不對 ' + [f1, n2, e.fedN]); }
    { const e = mk('dan'); sulk(e, 0); const a0 = pwActive(e).length; const w = mkMon('wolf', P.x + 2, P.y, 'pwT' + S.uid++); S.ents.push(w); const a1 = pwActive(e).length; w.dead = 1; ok(a0 === 2 && a1 === 1, '膽小不對 ' + [a0, a1]); }
    { const e = mk('nian'); sulk(e, 0); const s0 = pwSulky(e); e.ps = 'home'; e.hm = 'hy'; ok(!s0 && pwSulky(e) && !pwActive(e).includes(e.af[0]), '黏人不對'); }
    { const e = mk('jiao'); const a = SHL_TIME.stealthMult(S.t); clear(); const c = SHL_TIME.stealthMult(S.t); ok(Math.abs(a / c - PW_N.JIAO) < 0.01, '愛叫不對 ' + [a, c]); void e; }
    ok(Object.keys(PW_AF).filter(k => !/^(sy|xm)_/.test(k)).length === 20 && Object.values(PW_AF).every(a => a.n.length <= 4 && a.d.length <= 14 && SHL_ICONS.has('pwa_' + Object.keys(PW_AF).find(k => PW_AF[k] === a))), '詞綴名、說明長度或圖示不對');

    // 6. 三顆心：一起走、摸、餵；約一週；開新詞綴有一行字、頭上跳心
    clear(); field(); at(8);
    const h = pwAdd('dog', { af: ['xiu', 'hu', 'jing'], xp: 0 }); ok(pwHearts(h) === 0 && pwActive(h).length === 0, '新買的一開始就有本事');
    let days = 0, opened = [];
    while (pwHearts(h) < 3 && days < 14) {
      days++; pwPat(h); addItem('meat', 1); pwFeed(h);
      for (let i = 0; i < PW_N.WALK_DAY; i++) { tryMove(i % 2 ? 1 : -1, 0); P.sat = 90; P.fat = 0; }
      const m0 = mark(); S.t = (day() + 1) * 1440 + 480; pwStep(); if (since(m0).some(l => /開了/.test(l.t))) opened.push(days);
      if (S.log.slice(-30).some(l => /更親了/.test(l.t)) && !h._ht) fail.push('開新詞綴沒跳心');
    }
    out.heartDays = days; ok(days >= 5 && days <= 8 && pwActive(h).length === 3, '三顆心不是一週左右 ' + days);
    ok(S.log.some(l => /「嗅藏」開了/.test(l.t)) && S.log.some(l => /「護主」開了/.test(l.t)), '開詞綴沒寫在訊息裡');

    // 7. 跟著走：換圖、進屋、乘車、坐船、騎馬、窄路換位
    clear(); const f = pwAdd('dog', { af: ['xiu'] }); at(10);
    go('zhenxi', 70, 40); ok(near(f), '換圖沒跟過來');
    go('wild', 75, 50); { const s = HOME_BY.hy, D = homeDoors(s)[0]; P.x = D.x; P.y = D.y + 1; pwPlace(f); for (let i = 0; i < 3; i++) tryMove(0, -1); ok(homeIn(s, P.x, P.y) && homeIn(s, f.x, f.y), '沒跟進屋 ' + [P.x, P.y, f.x, f.y]); }
    go('wild', 86, 46); coachSync(); at(9); ok(coachGo('hy', 'zx') && mapId() === 'zhenxi' && near(f), '搭車沒跟過來');
    go('zhangze', 61, 75); at(9); window.FERRY_FORCE = 'calm'; ok(ferryGo('zz', 'hw') && near(f), '坐船沒跟過來'); delete window.FERRY_FORCE;
    go('wild', 86, 46); coachSync(); at(9); P.gold = 9000; mountBuy('hy'); { const M = S.mount; P.x = M.x; P.y = M.y - 1; if (!passable(P.x, P.y)) P.y = M.y + 1; mountOn(); ok(mountRiding(), '上不了馬');
      let far = 0; for (let i = 0; i < 12; i++) { tryMove(i < 6 ? -1 : 0, i < 6 ? 0 : 1); if (!near(f, 2)) far++; } ok(far === 0, '騎馬時沒跟上 ' + far); mountOff(1, 1); }
    { field(); pwPlace(f); f.x = P.x - 1; f.y = P.y; tryMove(-1, 0); ok(f.x === P.x + 1 && f.y === P.y, '朝牠走沒換位'); for (let i = 0; i < 3; i++) tryMove(1, 0); ok(f.x === P.x - 1 && f.y === P.y, '沒走在後面 ' + [P.x, f.x]); }
    // 4E 的火：PW_AVOID 說這格不能站，牠就讓開
    { const fx = f.x, fy = f.y; PW_AVOID.push((x, y) => x === fx && y === fy); pwStep(); ok(!(f.x === fx && f.y === fy), 'PW_AVOID 的格子牠沒讓開'); PW_AVOID.length = 0; }

    // 8. 不被打、不被算：不在 S.ents、不是目擊者、人頭數不變、頭上沒有動手的鈕、動手鍵朝牠也不會打
    ok(!S.ents.some(e => e.pw) && pwIs(f) && !pwIs(S.ents[0]), '寵物跑進 S.ents 了');
    go('wild', 80, 22); at(14); { const n0 = S.ents.length, ani0 = S.ents.filter(e => e.k === 'ani').length; const w = witnesses(); ok(!w.some(e => e.pw), '寵物算成目擊者'); pwAdd; ok(S.ents.length === n0 && S.ents.filter(e => e.k === 'ani').length === ani0, '人頭數變了'); }
    { pwPlace(f); const fx = f.x, fy = f.y; P.face = [fx - P.x, fy - P.y]; bumpDir(P.face); ok(HEAD && HEAD.e === f && !headRows().flat().some(o => DANGER_ACTS.includes(o.act)), '頭上有動手的鈕'); headClose();
      const n0 = S.ents.length; tryMove(fx - P.x, fy - P.y, true); ok(S.ents.length === n0 && S.pw.list.includes(f), '動手鍵朝牠打下去了'); }
    { field(); pwPlace(f); const w = mkMon('wolf', f.x + 1, f.y, 'pwT' + S.uid++); S.ents.push(w); for (let i = 0; i < 10; i++) { P.hp = maxHp(); passTime(2, {}); } ok(S.pw.list.includes(f) && f.hp === 1 && !f.dead, '狼咬到牠了'); w.dead = 1; }

    // 9. 家裡兩隻：有房子能多養兩隻在家，在屋裡走；「跟上」換人；滿了不能再買
    clear(); go('wild', 75, 50); at(10); const a1 = pwAdd('dog'), a2 = pwAdd('cat'), a3 = pwAdd('cat'), a4 = pwAdd('dog');
    ok(a1 && a2 && a3 && !a4 && pwCur() === a1 && pwHomeList().length === 2 && pwAll().length === 3, '家裡兩隻不對');
    { const s = HOME_BY.hy, inC = homeCells(s, 'in'); P.x = inC[0][0]; P.y = inC[0][1]; for (let i = 0; i < 30; i++) passTime(2, {}); ok(pwHomeList().every(e => homeIn(s, e.x, e.y) && e.m === 'wild'), '在家的跑出屋子');
      a2.x = P.x + (passable(P.x + 1, P.y) ? 1 : -1); a2.y = P.y; bumpDir([a2.x - P.x, 0]); ok(HEAD && HEAD.e === a2 && headRows()[0].some(o => o.act === 'pw_go'), '在家的沒有「跟上」'); headDo('pw_go');
      ok(pwCur() === a2 && a1.ps === 'home', '「跟上」沒換'); }
    go('wild', PW_VEND.wild.at[0], PW_VEND.wild.at[1] + 1); ok(/住滿/.test(pwBuyWhy(pwOffers('wild')[0])), '滿了還能買');

    // 10. 倒下醒來在身邊
    field(); const pc = pwCur(); playerDie('測試'); closePanel(); revive(); closePanel(); rest();
    ok(near(pc, 2) && S.log.slice(-6).some(l => /守在你身邊/.test(l.t)), '醒來時牠不在身邊');

    // 11. 存讀檔：清單、名字、心、跟著的那隻（def 照算）
    pc.n = '測試狗'; const sv = serialize(); const n0 = S.pw.list.length; loadState(sv); const pc2 = pwCur();
    ok(S.pw.list.length === n0 && pc2 && pc2.n === '測試狗' && pc2.def === pwDefId(pc2) && DEF[pc2.def], '存讀檔不對');

    // 12. 介面：pwKindAdd、pwAfAdd、pwHas、pwTabAdd
    pwAfAdd('pwT_x', { n: '試試', d: '測試用' }); pwKindAdd('pwtk', { n: '貂', pool: ['pwT_x'], names: ['小貂'] });
    clear(); const z = pwAdd('pwtk', { af: ['pwT_x'], xp: 30 }); ok(z && pwHas('pwT_x') && DEF['pw_pwtk0'] && portraitURL(z).startsWith('data:'), 'pwKindAdd、pwAfAdd 接不上');
    clear(); pwTabAdd(() => '<div class="pwTest">座騎</div>');
    return { fail, out };
  });
  const fails = r.fail.slice();
  // 照玩家的按鍵走一趟：灰窯買狗 → 出鎮 → 打一架 → 露宿 → 回鎮 → 開「夥伴」頁
  await p.evaluate(() => { closePanel(); headClose(); S.pw.list = []; S.t = Math.floor(S.t / 1440) * 1440 + 1440 + 600; P.gold = 500; P.hp = maxHp(); P.sat = 90; P.fat = 0; gotoMap('wild', PW_VEND.wild.at[0], PW_VEND.wild.at[1] + 2); mapTick({}); });
  await p.keyboard.press('ArrowUp'); await p.waitForTimeout(150); await p.keyboard.press('ArrowUp');
  await p.waitForSelector('.pwcard', { timeout: 5000 }).catch(() => fails.push('撞攤子沒開面板'));
  await p.click('.pwcard'); await p.click('[data-act="buy"]');
  let s1 = await p.evaluate(() => ({ cur: !!pwCur(), kind: pwCur() && pwCur().kind }));
  if (!s1.cur) fails.push('按「帶走」沒買到');
  // 出鎮：走到鎮外的空地（走路的部分用方向鍵）
  await p.evaluate(() => { const T = MAPS.wild.town.rect; P.x = T[0] - 3; P.y = 30; while (!passable(P.x, P.y) || entAt(P.x, P.y)) P.y++; pwPlace(pwCur()); });
  for (let i = 0; i < 4; i++) { await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(60); }
  s1 = await p.evaluate(() => { const f = pwCur(); return { out: !inTown(P.x, P.y), near: f && Math.max(Math.abs(f.x - P.x), Math.abs(f.y - P.y)) <= 2 }; });
  if (!s1.out || !s1.near) fails.push('出鎮時牠沒跟上 ' + JSON.stringify(s1));
  // 打一架：一隻狼在左邊，朝牠按方向鍵
  await p.evaluate(() => { const x = P.x - 1, y = P.y; for (const e of S.ents) if (e.k === 'mon' && mdist(e, P) < 10) e.dead = 1; const w = mkMon('wolf', x, y, 'pwW' + S.uid++); w.hp = 6; S.ents.push(w); window.PW_W = w; });
  for (let i = 0; i < 12; i++) { const d = await p.evaluate(() => PW_W.dead); if (d) break; await p.evaluate(() => { P.hp = maxHp(); }); await p.keyboard.press('ArrowLeft'); await p.waitForFunction(() => !ACT, null, { timeout: 3000 }).catch(() => {}); }
  s1 = await p.evaluate(() => ({ dead: !!PW_W.dead, pet: !!pwCur() && !S.ents.some(e => e.pw) }));
  if (!s1.dead || !s1.pet) fails.push('打架不對 ' + JSON.stringify(s1));
  // 露宿：睡到天亮，牠在身邊（睡著）
  s1 = await p.evaluate(() => { S.t = Math.floor(S.t / 1440) * 1440 + 22 * 60; P.fat = 60; for (const e of S.ents) if (e.k === 'mon' && mdist(e, P) < 14) e.dead = 1; const t0 = S.t; campSleep(); closePanel(); const f = pwCur(); return { slept: S.t > t0, near: f && Math.max(Math.abs(f.x - P.x), Math.abs(f.y - P.y)) <= 2, z: !!f._slT }; });
  if (!s1.slept || !s1.near) fails.push('露宿不對 ' + JSON.stringify(s1));
  // 回鎮：走進鎮裡
  await p.evaluate(() => { const T = MAPS.wild.town.rect; P.x = T[0] + 6; P.y = 22; while (!passable(P.x, P.y) || entAt(P.x, P.y)) P.x++; headClose(); });
  for (let i = 0; i < 3; i++) { await p.keyboard.press('ArrowRight'); await p.waitForTimeout(60); }
  s1 = await p.evaluate(() => { const f = pwCur(); return inTown(P.x, P.y) && f.m === 'wild' && Math.max(Math.abs(f.x - P.x), Math.abs(f.y - P.y)) <= 2; });
  if (!s1) fails.push('回鎮時牠沒跟上');
  // 開「夥伴」頁：C 開人物，點「夥伴」
  await p.evaluate(() => headClose()); await p.keyboard.press('c'); await p.waitForSelector('.tabs .tab', { timeout: 4000 }).catch(() => fails.push('C 沒開人物面板'));
  await p.click('.tabs .tab[data-arg="pw"]').catch(() => fails.push('沒有「夥伴」分頁'));
  s1 = await p.evaluate(() => ({ cards: document.querySelectorAll('.pwc').length, hearts: !!document.querySelector('.pwc .hearts'), name: !!document.querySelector('.pwc .pwnm'), afs: document.querySelectorAll('.pwc .pwafs > *').length, mood: !!document.querySelector('.pwc .pwmood'), extra: !!document.querySelector('.pwTest') }));
  if (s1.cards !== 1 || !s1.hearts || !s1.name || !s1.afs || !s1.mood || !s1.extra) fails.push('夥伴頁不對 ' + JSON.stringify(s1));
  await p.click('.pwnm'); await p.click('.pwnms .opt');
  const nm = await p.evaluate(() => pwCur().n); r.out.named = nm;
  if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT });
  console.log(JSON.stringify(r.out));
  const errs2 = errs.filter(e => !/favicon|ERR_|net::/.test(e));
  if (errs2.length) { console.log('錯誤：\n' + errs2.slice(0, 8).join('\n')); fails.push('頁面有錯'); }
  if (fails.length) { console.log('FAIL\n' + fails.join('\n')); process.exitCode = 1; } else console.log('PASS pet');
  await b.close();
})();
