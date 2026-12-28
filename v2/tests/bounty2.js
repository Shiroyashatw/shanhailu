// 第 48 批 8L 懸賞加深：42 個目標各一招（登記齊全、不重複；亮招 → 放招 → 照提示躲得掉）；人殘血會跑、隔 2–4 天換張圖再出現、第二次不跑；
// 打聽縮圈（一人一條、狗多一條、天氣三種說法）；四階（硬單、稱號、連環單）；舊存檔補帳；懸賞錄；聲望與傳聞；最後真鍵盤實走：榜上追蹤 → 撞人打聽 → 小地圖的圈 → J 看懸賞錄。
// 用法：node v2/tests/bounty2.js [截圖資料夾]
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), os = require('os');
(async () => {
  const SHOT = process.argv[2] || path.join(os.tmpdir(), 'bounty2'); fs.mkdirSync(SHOT, { recursive: true });
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  const errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); }, all = (o, m) => ok(Object.values(o).every(Boolean), m + ' ' + JSON.stringify(o));
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForFunction(() => typeof xlBookHTML === 'function' && S && P);
  const ev = (f, a) => p.evaluate(f, a);
  const shot = async (n) => { await p.mouse.move(640, 20); await p.waitForTimeout(120); await p.screenshot({ path: `${SHOT}/${n}.jpg`, type: 'jpeg', quality: 82 }); };
  const fresh = () => ev(() => {
    newGame(); closePanel(); headClose(); SHL_TIME.weatherHere = () => 'clear'; S.t = 1440 * 12 + 600; P.hp = maxHp(); S.bt = []; S.btx = { d: day(), nx: {}, seq: 0 }; for (const r in BT_POOL) S.btx.nx[r] = 999; btS();
    window.mk = (key, m) => { P.hp = maxHp(); P.xlD = null; const q = btNew(xlKeyR(key), day(), key); if (m) q.m = m; [q.x, q.y] = btAim(q.m); return q; };
    // 空曠的地方擺一個，貼著你右邊
    window.arena = (key) => {
      S.ents = S.ents.filter(e => e.k !== 'mon'); let best = null; const o = { x: 60, y: 50 };
      for (let y = 30; y < 75; y++) for (let x = 14; x < 98; x++) { let c = !inTown(x, y); for (let v = -2; v <= 2 && c; v++) for (let u = -4; u <= 4 && c; u++) if (!passable(x + u, y + v) || entAt(x + u, y + v)) c = false; if (c && (!best || mdist({ x, y }, o) < mdist(best, o))) best = { x, y }; }
      P.x = best.x; P.y = best.y; Object.assign(P, { el: undefined, bleed: 0, poison: 0, fat: 0, defend: 0, shield: null, gold: 60 }); P.wn = undefined; P.evade = 0;
      const q = mk(key, 'wild'); q.n = 0; const e = spawnFoe(btFid(q), P.x + 1, P.y); e.bt = q.id; e.id = 'bt' + q.id + '_0'; e.hx = e.x; e.hy = e.y; e.aw = 1; e.seen = S.t; return [q, e];
    };
    // 亮招；回這一手有沒有亮
    window.tell = (e) => { e.charged = e.xlW = 0; e.pi = FOE[e.mon].pat.indexOf('xl'); foeAct(e); return !!(e.xlW && e.charged); };
    UI.refresh();
  });
  try {
    // 一、登記與每一招
    await fresh();
    const reg = await ev(() => {
      const ks = XL_KEYS, sig = new Set(ks.map(k => [XL[k].k, XL[k].m, XL[k].v, XL[k].r].join())), o = {};
      o.all = ks.length === 42 && ks.every(k => XL[k] && XL_K[XL[k].k]); o.name = new Set(ks.map(k => XL[k].n)).size === 42; o.sig = sig.size === 42; o.open = new Set(ks.map(k => XL[k].open)).size === 42 && new Set(ks.map(k => XL[k].end)).size === 42;
      const d0 = dodgeChance; dodgeChance = () => -9; const bad = [];
      for (const k of ks) { const [q, e] = arena(k), M = XL[k]; if (M.k === 'heal') e.hp = 5; const h0 = P.hp; if (!tell(e) || P.hp !== h0) bad.push(k + ' 沒亮招'); S.log = []; foeAct(e);
        const T = S.log.map(l => l.t).join('|'); if (e.charged || !(P.hp < h0 || M.self) || /重擊/.test(T)) bad.push(k + ' ' + T); S.over = null; closePanel(); }
      dodgeChance = d0; o.bad = !bad.length; if (bad.length) o.why = bad.slice(0, 4).join(' ;; '); return o;
    });
    if (reg.bad) all(reg, '招式登記'); else ok(false, '招式不對 ' + reg.why);
    // 躲得掉：直撲讓一步、砸地退三格、樹後勾不到、防禦不上狀態、打斷、反擊
    const dodge = await ev(() => {
      const o = {}, d0 = dodgeChance; dodgeChance = () => -9; let q, e, h;
      [q, e] = arena('xs_lang'); moveEnt(e, P.x + 3, P.y); o.dashTell = tell(e); h = P.hp; P.y--; foeAct(e); o.dash = P.hp === h && e.sb === 1;
      [q, e] = arena('xs_lang'); moveEnt(e, P.x + 3, P.y); tell(e); h = P.hp; foeAct(e); o.dashHit = P.hp < h && mdist(e, P) === 1;
      [q, e] = arena('bs_hui'); tell(e); h = P.hp; P.x -= 2; foeAct(e); o.quake = P.hp === h;
      [q, e] = arena('xs_kou'); tell(e); P.defend = 1; foeAct(e); o.guard = !xlHas('mi'); P.defend = 0; const h1 = hitChance(); tell(e); foeAct(e); o.mi = xlHas('mi') && hitChance() < h1; S.t += 60; o.off = !xlHas('mi');
      [q, e] = arena('bs_ma'); tell(e); stagger(e); foeAct(e); o.stop = !S.ents.some(x => x.bt === q.id && x.btf); e.sb = 0; tell(e); foeAct(e); o.call = S.ents.filter(x => x.bt === q.id && x.btf && !x.dead).length === 1;
      [q, e] = arena('kl_bing'); tell(e); h = P.hp; const st = hitChance; hitChance = () => 1; strike(e, { mult: .1, label: '普攻', sure: 1 }); hitChance = st; o.ctr = h - P.hp === XL.kl_bing.v;
      [q, e] = arena('ds_kou'); tell(e); foeAct(e); o.steal = P.gold === 45 && q.loot === 15; const g = P.gold; killEnt(e, P); o.back = P.gold >= g + 15;
      dodgeChance = d0; return o;
    });
    all(dodge, '照提示躲');
    // 二、殘血會跑、再出現、第二次不跑
    const flee = await ev(() => {
      const o = {}; let [q, e] = arena('xs_kou'); q.trk = 1; q.loot = 5; e.hp = Math.floor(e.mhp * .2); const id = q.id;
      monTurn(e); o.run = e.xlRun === 1; const L = S.log.map(l => l.t).join('|'); o.say = /轉身就跑/.test(L);
      for (let i = 0; i < 30 && q.st === 0; i++) { P.hp = maxHp(); monTurn(e); }
      o.gone = q.st === 4 && q.fled === 1 && !S.ents.some(x => x.bt === id && !x.dead); o.when = q.back - day() >= 2 && q.back - day() <= 4; o.board = !btOn('yx_hy').includes(q);
      const m0 = q.m; const s = serialize(); loadState(s); q = btGet(id); o.saved = q.st === 4; const d = q.back; while (day() < d) { S.t += 1440; btDays(); } S.t += 1440; btDays();
      o.again = q.st === 0 && q.m !== m0 && ['xs'].concat(BT_ADJ.xs).includes(q.region) && q.due >= day() && !!q.from; o.row = btRow(q).why.includes(`上次在${q.from}被打跑`);
      S.ents = S.ents.filter(x => x.k !== 'mon'); const f = spawnFoe(btFid(q), P.x + 1, P.y); f.bt = q.id; f.aw = 1; f.seen = S.t; f.hx = f.x; f.hy = f.y; f.hp = 2; monTurn(f); o.once = !f.xlRun;
      const [q3, w] = arena('xs_lang'); w.hp = 2; monTurn(w); o.beast = !w.xlRun; return o;
    });
    all(flee, '殘血逃跑');
    // 三、打聽
    await fresh();
    const ask = await ev(() => {
      const o = {}, N = S.ents.filter(e => e.k === 'npc' && !isKid(e) && !isHostile(e)), opt = (e) => talkOpts(e).find(x => x.act === 'xl_ask'); const q = mk('xs_lang', 'wild');
      o.none = !opt(N[0]); q.trk = 1; const far = mk('hw_kou'); far.trk = 1; o.has = !!opt(N[0]) && !opt(N[0]).dis; o.kid = !S.ents.some(e => e.k === 'npc' && isKid(e) && opt(e));
      const h = { line: '' }, R = [xlR(q)], W = () => { const c = xlCircs().find(x => x.b === q); return Math.hypot(c.x - q.x, c.y - q.y) <= c.r; }; o.in0 = W();
      WK_ON.xl_ask.call(h, N[0]); R.push(xlR(q)); o.line = h.line.includes(q.name); o.same = opt(N[0]).dis; WK_ON.xl_ask.call(h, N[0]); o.noRep = q.clue === 1;
      WK_ON.xl_ask.call(h, N[1]); R.push(xlR(q)); o.tip = h.line.includes(XL.xs_lang.n); o.in1 = W(); WK_ON.xl_ask.call(h, N[2]); R.push(xlR(q)); o.in3 = W();
      o.shrink = R.every((r, i) => !i || r < R[i - 1]); o.full = !opt(N[3]) && far.clue === undefined;
      const said = {}; for (const w of ['clear', 'rain', 'fog', 'snow']) { SHL_TIME.weatherHere = () => w; const z = mk('xs_zhu', 'wild'); z.trk = 1; said[w] = xlAsk(z, 'x'); btUnreg(z); S.bt.pop(); } SHL_TIME.weatherHere = () => 'clear';
      o.wx = /雨|水/.test(said.rain) && /霧/.test(said.fog) && /雪/.test(said.snow) && !/雨|霧|雪/.test(said.clear);
      const c0 = pwCur; const z = mk('xs_zhu', 'wild'); const f = pwNew('dog'); f.ps = 'follow'; pwS().list.push(f); o.dogIn = pwCur() === f; xlAsk(z, 'a'); o.dog = z.clue === 2; xlAsk(z, 'b'); o.dog1 = z.clue === 3; pwS().list.pop();
      return o;
    });
    all(ask, '打聽');
    // 四、四階、硬單、稱號、連環單、聲望、傳聞
    await fresh();
    const tier = await ev(() => {
      const o = {}, X = btS(), win = (k) => { const q = mk(k); btDown(q); btClaim(q); return q; };
      o.t0 = xlTier() === 0 && !xlTitle(); const r0 = repOf('warlord'); win('xs_lang'); o.t1 = xlTier() === 1; o.rep = repOf('warlord') > r0 || fqRepAdd === undefined; o.heard = S.npc.heard.some(h => h.kind === 'bt' && h.text.includes(P.name));
      for (let i = 0; i < 60; i++) { const q = btNew('bs', day()); if (q.hard) o.early = 1; btUnreg(q); S.bt.pop(); } o.noHard = !o.early; delete o.early;
      win('bs_lang'); win('ds_ru'); win('ns_hu'); o.t2 = xlTier() === 2; let hard = 0; for (let i = 0; i < 60; i++) { const q = btNew('bs', day()); if (q.hard) { hard++; const F = FOE[btFid(q)]; if (F.hp !== Math.round(FOE[q.foe].hp * q.hp) || q.hp < 2.5) hard = -99; } btUnreg(q); S.bt.pop(); } o.hard = hard > 5 && hard < 45;
      while (X.n < 10) win('xs_zhu'); o.t3 = xlTier() === 3 && cupCall() === '伏煞手' && !X.big; xlBigDay(day()); o.noBig = !X.big; while (X.n < 20) win('kl_qin'); o.t4 = xlTier() === 4 && xlTitle() === '定山客';
      xlBigDay(day()); const g = X.big; o.big = !!g && g.ids.length >= 2 && new Set(g.ids.map(i => btGet(i).region)).size === g.ids.length; o.rows = qbRows('yx_qg').some(r => r.key === 'bt:big') && g.ids.every(i => qbRows('yx_qg').some(r => r.key === 'bt:' + i));
      const row = xlBigRow()[0]; row.btn.go(); o.trk = g.ids.every(i => btGet(i).trk); let g0 = P.gold, sum = 0; for (const i of g.ids.slice()) { const q = btGet(i); sum += q.reward; btDown(q); btClaim(q); } o.pay = P.gold - g0 === sum + g.pay && !X.big && X.nb > day();
      X.nb = 0; xlBigDay(day()); const g2 = X.big; btEnd(btGet(g2.ids[0]), day(), 1); xlBigDay(day()); o.lost = !X.big && !S.bt.some(q => q.big);
      let t = ''; for (let i = 0; i < 300 && X.cd !== day(); i++) t = rumorChat(); o.chat = !!t && t.includes(P.name) && X.cd === day(); return o;
    });
    all(tier, '四階');
    // 舊存檔：沒有帳的 S.btx、留著的懸賞
    const old = await ev(() => {
      const o = {}; S.bt = []; const q = mk('xs_lang'), z = mk('xs_kou'); q.st = 2; q.end = day() - 1; z.st = 1; addItem(z.tok, 1); delete S.btx.rec; delete S.btx.n; delete S.btx.big; const s = serialize(); loadState(s);
      const X = btS(); o.rec = X.n === 1 && X.rec.xs_lang.n === 1 && X.rec.xs_kou.n === 1; delete S.bt; delete S.btx; loadState(serialize()); btDays(); o.none = btS().n === 0 && !!facTabsHTML(0); return o;
    });
    all(old, '舊存檔');
    // 五、實走：灰窯鎮。榜上追蹤（點滑鼠）→ 走到人旁邊撞上去 → 數字鍵打聽 → 小地圖
    await fresh();
    await ev(() => { S.btx.n = 11; for (const k of ['bs_lang', 'ds_ru', 'ns_hu', 'xs_kou', 'xs_lang', 'xs_zhu', 'kl_kou', 'hn_xie', 'hw_bing']) { const q = mk(k); btRec(q, day() - ri(0, 6)); if (k === 'xs_kou') { btRec(q, day()); btRec(q, day()); } btUnreg(q); } S.bt = [];
      const q = mk('xs_bing', 'wild'); q.x = 40; q.y = 62; q.from = '官道西段'; q.fled = 1; q.hard = 1; window.Q = q.id; S.t = 1440 * 12 + 600; btSync(); UI.refresh(); const B = QB_BOARD.yx_hy; P.x = B.x; P.y = B.y + 1; qbPanel('yx_hy'); });
    await p.click('#panel .qbtab[data-arg="bounty"]'); await p.click('#panel .qbc [data-act="main"]'); await shot('board');
    ok(await ev(() => btGet(Q).trk === 1), '點滑鼠追蹤不對'); await p.keyboard.press('Escape');
    const askOne = async (skip) => {
      const who = await ev((s) => { const L = S.ents.filter(e => e.k === 'npc' && !isKid(e) && !isHostile(e) && e.st === 'n' && !s.includes(e.def) && talkOpts(e).some(o => o.act === 'xl_ask')); for (const e of L) for (const [dx, dy] of DIRS) if (passable(e.x + dx, e.y + dy) && !entAt(e.x + dx, e.y + dy)) { P.x = e.x + dx; P.y = e.y + dy; UI.refresh(); return [e.def, -dx, -dy]; } return null; }, skip);
      await p.keyboard.press({ '0,-1': 'ArrowUp', '0,1': 'ArrowDown', '-1,0': 'ArrowLeft', '1,0': 'ArrowRight' }[who.slice(1).join()]); await p.waitForFunction(() => HEAD && HEAD.kind === 'ent');
      while (await ev(() => headWait())) { await p.keyboard.press('Space'); await p.waitForTimeout(60); }
      await p.waitForTimeout(350); const at = () => ev(() => headActive().findIndex(o => o.act === 'xl_ask')); let i = await at();
      // 事情多的人（店家）收在「其他」裡（batch51 wb51_more）
      if (i < 0) { await p.click('#onmap [data-act="wb51_more"]'); await p.waitForTimeout(350); i = await at(); } if (skip.length === 0) await shot('ask_ring');
      if (i < 10) await p.keyboard.press('Digit' + ((i + 1) % 10)); else await p.click('#onmap [data-act="xl_ask"]'); await p.waitForTimeout(150); await shot('ask_' + (skip.length + 1)); await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await ev(() => headClose()); return who[0];
    };
    const done = []; for (let i = 0; i < 3; i++) { done.push(await askOne(done)); ok(await ev(() => btGet(Q).clue) === i + 1, `第 ${i + 1} 個人打聽不對`); }
    await p.keyboard.press('KeyM'); await p.waitForFunction(() => PANEL); await shot('bigmap'); await p.keyboard.press('Escape');
    await p.keyboard.press('KeyJ'); await p.waitForFunction(() => PANEL && PANEL.fac); await p.click('#panel .tab:has-text("懸賞錄")'); await p.click('#panel .xlbk [data-act="xlb"] >> nth=0'); await shot('book');
    const bk = await ev(() => ({ n: panelEl.querySelectorAll('.xlbk .gc').length, dim: panelEl.querySelectorAll('.xlbk .gc.dim').length, txt: panelEl.innerText.includes('伏煞手'), w: panelEl.scrollWidth <= panelEl.clientWidth + 1 }));
    ok(bk.n === 42 && bk.dim === 33 && bk.txt && bk.w, '懸賞錄不對 ' + JSON.stringify(bk)); await p.keyboard.press('Escape');
    // 連環單的榜
    await ev(() => { S.btx.n = 20; S.btx.bi = 1; xlBigNew(day()); const B = QB_BOARD.yx_hy; P.x = B.x; P.y = B.y + 1; qbPanel('yx_hy'); PANEL.ty = 'bounty'; PANEL.sel = 'bt:big'; renderPanel(); }); await shot('big'); await p.keyboard.press('Escape');
  } catch (e) { fail.push('例外：' + e.message.split('\n').slice(0, 3).join(' ')); }
  if (errs.length) console.log('ERRORS:\n' + errs.join('\n'));
  console.log(fail.length ? 'FAIL:\n' + fail.join('\n') : 'bounty2 OK');
  await b.close(); process.exit(fail.length || errs.length ? 1 : 0);
})();
