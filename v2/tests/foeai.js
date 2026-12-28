// V2-D1 敵人的打法（foe_ai.js）：共同底線與八種打法。用法：node v2/tests/foeai.js
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = [];
  await p.addInitScript(() => { window.NO_TUT = 1; window.ACT_FAST = true; });
  p.setDefaultTimeout(0);
  p.on('pageerror', e => errs.push((e.stack || e.message).split('\n').slice(0, 3).join(' '))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); });
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && P);
  const r = await p.evaluate(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    let sd = 7; Math.random = () => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    newGame(); closePanel(); SHL_TIME._force({ wx: 'clear', wind: 0 }); save = () => {}; playerDie = () => { P.hp = maxHp(); };
    const LOG = []; { const L0 = log; log = function (t) { LOG.push(String(t)); return L0.apply(this, arguments); }; }
    const EM = []; { const E0 = UI.emote; UI.emote = function (e, t) { EM.push([e, t]); return E0.apply(this, arguments); }; }
    const X = 90, Y = 58, DAY = 30 * 1440 + 660, NIGHT = 30 * 1440 + 1380;
    const heal = () => { if (PANEL) closePanel(); if (HEAD) headClose(); S.over = null; P.hp = maxHp(); P.fat = 10; P.sat = 80; P.bleed = P.poison = 0; P.el = undefined; P.wounds = []; };
    const field = (t) => { S.map = 'wild'; for (let y = Y - 12; y <= Y + 12; y++) for (let x = X - 18; x <= X + 18; x++) { const k = K(x, y); OB[k] = 0; GR[k] = G.GRASS; ZN[k] = -1; BIN[k] = -1; } S.ents = []; S.gitems = []; S.elg = []; elIndex(); P.x = X; P.y = Y; S.t = t || DAY; heal(); LOG.length = EM.length = 0; };
    const put = (m, dx, dy, o) => { const e = mkMon(m, X + dx, Y + dy, 'f' + S.uid++); Object.assign(e, { lair: 0, aw: 1, seen: S.t, pi: 0 }, o); S.ents.push(e); return e; };
    const wait = () => { heal(); passTime(2, { w: actW('attack') }); };
    // 你四周圍一圈水
    const moat = () => { for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2; c++) if (Math.max(Math.abs(a), Math.abs(c)) === 2) GR[K(X + a, Y + c)] = G.WATER; };
    const adjN = () => S.ents.filter(e => e.k === 'mon' && !e.dead && mdist(e, P) === 1).length;

    /* 1. 台詞 */
    for (const m of ['bogcorpse', 'wraith', 'zb_shadow', 'soldier_dead', 'hunter']) { field(NIGHT); const e = put(m, 5, 0, { aw: 0 }); alertFoe(e, false); const t = EM[0][1]; ok(!/餓了|留下|別過來/.test(t), m + ' 喊了 ' + t); ok(/^（/.test(t) === ['bogcorpse', 'wraith', 'zb_shadow'].includes(m), m + ' 的動作 ' + t); }
    field(); { const e = put('deserter', 5, 0, { aw: 0 }); alertFoe(e, false); ok(THREAT.deserter.includes(EM[0][1]), '逃兵要有自己的話'); }

    /* 2. 首領回家 */
    field(); { const e = put('corpse_king', 6, 0, { boss: 1, rage: 1, aw: 0, ret: 1 }); e.hp = e._hp = 10; monTurn(e); ok(e.hp === Math.floor(e.mhp / 2) + 1 && !e.rage && !e.ret, `首領回家 ${e.hp}/${e.mhp} 狂怒 ${e.rage}`); const w = put('wolf', 7, 0, { aw: 0, ret: 1 }); w.hp = w._hp = 3; monTurn(w); ok(w.hp === w.mhp, '一般的回家要養滿'); }

    /* 3. 火 */
    const fire = (m) => { field(); for (let y = -4; y <= 4; y++) elIgnite(K(X + 3, Y + y), '你', 1); let hit = 0; const e = put(m, 5, 0); for (let i = 0; i < 6; i++) { for (let y = -4; y <= 4; y++) { const c = EL_AT.get(K(X + 3, Y + y)); if (!c || c.f !== 'fire') elIgnite(K(X + 3, Y + y), '你', 1); } monTurn(e); if ((EL_AT.get(K(e.x, e.y)) || {}).f === 'fire') hit = 1; } return hit; };
    ok(!fire('wolf'), '狼踩火'); ok(!fire('bandit'), '劫匪踩火'); ok(fire('corpse'), '屍不該避火');
    field(); { const e = put('golem', 1, 0, { dun: 1 }); e.el = { fire: 5 }; const x = e.x; for (let i = 0; i < 4; i++) monTurn(e); ok(e.x === x, '守墓俑著火亂跑'); const w = put('wolf', 3, 3); w.el = { fire: 5 }; const k = K(w.x, w.y); monTurn(w); ok(K(w.x, w.y) !== k, '狼著火要亂跑'); }

    /* 4. 門 */
    field(); { const z = BLD.findIndex(B => B.doors && !B.map && B.doors.some(d => !d[2].inner)); const [dx, dy] = BLD[z].doors.find(d => !d[2].inner);
      // 借一間屋子的門搬到野地上：四面牆、門朝南
      const D0 = BLD[z].doors; BLD[z].doors = [[X, Y + 2, {}]]; for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2; c++) { const k = K(X + a, Y + c); ZN[k] = z; GR[k] = G.WOOD; if (Math.max(Math.abs(a), Math.abs(c)) === 2) OB[k] = O.WALL_H; } OB[K(X, Y + 2)] = O.DOOR; S.doors[K(X, Y + 2)] = { o: 0 };
      const e = put('bandit', 5, 7); for (let i = 0; i < 9; i++) wait(); ok(e.aw && mdist(e, { x: X, y: Y + 3 }) === 1, `劫匪沒守在門邊 ${e.x - X},${e.y - Y} ${e.aw}`); for (let i = 0; i < 6; i++) wait(); ok(!e.aw, '劫匪守太久');
      S.ents = []; const w = put('wolf', 3, 5), T = new Set(); for (let i = 0; i < 14; i++) { wait(); if (mdist(w, { x: X, y: Y + 3 }) <= 1) T.add(K(w.x, w.y)); } ok(T.size >= 2 && !w.aw, `狼沒在門前轉 ${T.size} ${w.aw}`); ok(OB[K(X, Y + 2)] === O.DOOR, '門不能破'); BLD[z].doors = D0; }

    /* 5. 走不到 */
    field(); moat(); { const L = [0, 1, 2, 3, 4, 5].map(i => put('wolf', -9, i)); let n = 0; const F0 = findPath; findPath = function (e) { if (e && e.k === 'mon') n++; return F0.apply(this, arguments); };
      for (const e of L) monTurn(e); ok(n <= 3, '一群狼各找各的路 ' + n); n = 0; for (let i = 0; i < 5; i++) for (const e of L) monTurn(e); findPath = F0; ok(n <= 4, '走不到還一直重找 ' + n);
      const ts = []; for (let i = 0; i < 60; i++) { for (const e of L) { e.aw = 1; e.ret = 0; e.seen = S.t; } const t = performance.now(); for (const e of L) monTurn(e); ts.push(performance.now() - t); } ts.sort((a, c) => a - c); out.隔水毫秒 = ts[30]; ok(ts[30] < 1, '隔水一拍 ' + ts[30]); }
    const river = (m, dx, n) => { field(); moat(); const e = put(m, dx, 0, { aw: 0 }); e.hp = e.mhp = 400; let sp = 0, d = 0; for (let i = 0; i < n; i++) { heal(); const h = P.hp; if (mdist(e, P) <= 6) { e.hp -= 5; e._path = null; } passTime(2, { w: actW('attack') }); if (P.hp < h) sp++; d = mdist(e, P); } return [sp, d, e.aw, e]; };
    { const a = river('wolf', 5, 12); ok(a[1] >= WDF.FAR, '近戰的隔水挨打沒躲 離 ' + a[1]); const c = river('zb_shanhui', 5, 20); ok(c[0] >= 3, '有遠程招的沒還手 ' + c[0]); const s = river('corpse', 5, 8); ok(!s[2], '屍隔水挨打要回窩'); out.隔水 = [a[1], c[0]]; }

    // 走不到的地方：鎮民也一樣，一小時內只找那一次
    field(); { const f = mkNpc(Object.values(DEF).find(d => childOk(d.id))); f.x = X - 8; f.y = Y; S.ents.push(f); moat(); let n = 0; const F0 = findPath; findPath = function () { n++; return F0.apply(this, arguments); }; stepTo(f, X, Y); const n1 = n; n = 0; for (let i = 0; i < 5; i++) ok(!stepTo(f, X, Y), '鎮民走過水了'); ok(n1 >= 1 && n === 0, `鎮民走不到還重找 ${n1} ${n}`); S.t += 61; for (let a = -2; a <= 2; a++) GR[K(X - 2, Y + a)] = G.GRASS; ok(stepTo(f, X, Y), '一小時後通了要走'); findPath = F0; }

    /* 6. 選目標 */
    const pal = (dx, dy) => { const d = Object.values(DEF).find(d => d.merc) || Object.values(DEF).find(d => d.brave && childOk(d.id)), f = mkNpc(d); Object.assign(f, { x: X + dx, y: Y + dy, follow: 1, mhp: 900, hp: 900 }); S.ents.push(f); return f; };
    { const N0 = npcTurn; npcTurn = () => {}; const A0 = attack, F0 = foeAct; let af = 0, ap = 0; attack = function (a, d) { if (a.k === 'mon' && d !== P) af++; return A0.apply(this, arguments); }; foeAct = function (e) { const r = F0.apply(this, arguments); if (r) ap++; return r; };
      field(); pal(1, 0); put('wolf', 2, 0); for (let i = 0; i < 10; i++) wait(); ok(ap >= 5 && ap > af, `同伴擋著，狼沒繞過來打你：你 ${ap} 同伴 ${af}`); out.同伴 = [ap, af];
      field(); af = ap = 0; { const f = pal(1, 1), e = put('wolf', 1, 0); e.wdBy = f.id; e.pi = 0; monTurn(e); ok(af === 1 && !ap, '獸要打最近打過牠的'); e.wdBy = 'P'; monTurn(e); ok(ap === 1, '獸要打回你'); }
      field(); af = ap = 0; { const f = pal(1, 1), e = put('bandit', 1, 0); f.hp = 90; monTurn(e); ok(af === 1, '人形要打血少的'); f.hp = 900; P.hp = 5; monTurn(e); ok(ap >= 1, '你血少要打你'); }
      field(); { const kid = Object.values(DEF).find(d => !childOk(d.id)), f = mkNpc(kid); Object.assign(f, { x: X + 5, y: Y, follow: 1 }); S.ents.push(f); af = 0; const e = put('bandit', 6, 0); for (let i = 0; i < 4; i++) monTurn(e); ok(!af && f.hp === f.mhp, '孩子成了目標'); }
      attack = A0; foeAct = F0; npcTurn = N0; }

    /* 7、8. 不擠、上限 */
    const pack = (m, map, n) => { field(); S.map = map; const L = []; for (let i = 0; i < n; i++) L.push(put(m, 7, i - 1)); for (const e of L) e.hp = e.mhp = 900; let mx = 0, act = 0; for (let i = 0; i < 24; i++) { if (i > 8) { act = 0; const F0 = foeAct; foeAct = function () { const r = F0.apply(this, arguments); if (r) act++; return r; }; const who = new Set(), M0 = foeAct; foeAct = function (e) { const r = M0.apply(this, arguments); if (r) who.add(e); return r; }; wait(); foeAct = F0; mx = Math.max(mx, who.size); } else wait(); } const a = adjN(); S.map = 'wild'; return [a, mx, new Set(L.map(e => K(e.x, e.y))).size]; };
    { const a = pack('wolf', 'wild', 4), c = pack('ds_cong', 'qingqiu', 3), w = pack('dh_wolf', 'xibei', 5); out.群 = [a, c, w]; ok(a[0] <= 2 && a[1] <= 2 && a[0] === 2, '灰窯同時貼著 ' + a); ok(c[0] === 3, '第一圈三隻要各占一面 ' + c); ok(w[1] <= 3 && w[0] === 3, '西山同時貼著 ' + w); }
    { let idle = 0, runs = 0; for (let q = 0; q < 12; q++) { field(); S.map = 'qingqiu'; for (let y = Y - 9; y <= Y + 9; y++) for (let x = X - 13; x <= X + 13; x++) if ((x !== X || y !== Y) && rnd() < .18) OB[K(x, y)] = O.TREE; const L = [0, 1, 2].map(i => { const e = put('dh_wolf', -6, i - 1); OB[K(e.x, e.y)] = 0; e.hp = e.mhp = 900; return e; }); for (let j = 0; j < 22; j++) wait();
        const F = DIRS.map(([a, c]) => [X + a, Y + c]).filter(([x, y]) => wdfFree(x, y, L[0])); const w = L.filter(e => mdist(e, P) > 1 && e.aw && F.length && wdfWay(e, (x, y) => mdist({ x, y }, P) === 1, 12)); runs++; const at = w.map(e => K(e.x, e.y)); for (let j = 0; j < 5; j++) wait(); if (w.some((e, i) => K(e.x, e.y) === at[i] && mdist(e, P) > 1)) idle++; } S.map = 'wild'; out.發呆 = idle + '/' + runs; ok(idle <= 1, '有空位還發呆 ' + out.發呆); }

    /* 9. 射手 */
    field(); S.map = 'qingqiu'; { const e = put('qq3_archer', 9, 0); e.hp = e.mhp = 900; let far = 0, sp = 0; for (let i = 0; i < 34; i++) { const c = e.charged === 'spell'; wait(); if (c && !e.charged) sp++; if (i > 6) { const d = mdist(e, P); if (d >= 3 && d <= 5) far++; } } out.射手 = [far, sp]; ok(far >= 25 && sp >= 3, '射手沒站住射 ' + out.射手);
      P.x = e.x - 1; P.y = e.y; e.charged = 0; e.wdBk = 0; e.bar = 0; monTurn(e); /* D9：剛被貼上那一手不動，下一手才退 */ e.bar = 0; monTurn(e); ok(mdist(e, P) === 2, '射手被貼近沒退'); P.x = e.x - 1; P.y = e.y; e.charged = 0; monTurn(e); ok(mdist(e, P) === 1, '射手一直退'); S.map = 'wild'; }

    /* 膽小、丟東西 */
    field(); { const ch0 = UI.choice; let asked = 0; UI.choice = function () { asked++; return ch0.apply(this, arguments); }; const e = put('bandit', 1, 0); e.gold = 11; e.inv = [{ id: 'bread', n: 4 }]; e.hp = 5; const hx = e.hx; monTurn(e); ok(e.wdRun && S.gitems.some(g => g.id === 'gold' && g.n === 6) && S.gitems.some(g => g.id === 'bread' && g.n === 2) && e.gold === 5, '劫匪沒丟東西 ' + JSON.stringify(S.gitems)); let mx = 0; const n0 = S.gitems.length; for (let i = 0; i < 25 && e.aw; i++) { wait(); mx = Math.max(mx, mdist(e, P)); } ok(mx >= 8 && !e.aw && e.ret, '劫匪沒跑掉 ' + mx); ok(!asked && !PANEL && !HEAD, '逃跑不該有選擇框'); ok(S.gitems.length === n0, '只丟一次'); e.x = hx; e.y = e.hy; e._hp = e.hp; monTurn(e); ok(e.hp === Math.ceil(e.mhp * .5), '跑掉的只養到五成 ' + e.hp); ok(!LOG.some(t => /饒|投降/.test(t)), '不求饒'); UI.choice = ch0; }
    field(); { const a = put('deserter', 1, 0), c = put('deserter', 0, 1); a.hp = 3; monTurn(a); ok(!a.wdRun, '逃兵有伴就退了'); c.dead = 1; monTurn(a); ok(a.wdRun, '逃兵落單要跑'); }
    field(); { const a = put('wolf', 1, 0), c = put('wolf', 0, 1); a.hp = 5; monTurn(a); ok(!a.wdRun, '狼沒死伴就跑'); c.dead = 1; monTurn(a); ok(a.wdRun, '死了一隻，殘血的狼要散'); }
    field(); { const a = put('cult_smash', 1, 0); a.hp = 3; for (let i = 0; i < 4; i++) monTurn(a); ok(!a.wdRun && mdist(a, P) === 1, '教徒退了'); }

    /* 呼叫 */
    field(); { const e = put('patrol', 1, 0), o = put('patrol', 4, 3, { aw: 0 }); const z = put('patrol', 14, 3, { aw: 0 }); e.hp = 10; monTurn(e); ok(e.wdC === 1 && !o.aw, '喊人要先吸氣'); monTurn(e); ok(e.wdC === 2 && o.aw && !z.aw, '沒喊醒近的、或喊醒遠的'); o.aw = 0; const n = LOG.filter(t => /這一喊/.test(t)).length; for (let i = 0; i < 5; i++) monTurn(e); ok(!o.aw && n === 1, '喊了不只一次'); }
    field(); { const e = put('patrol', 1, 0), o = put('patrol', 4, 3, { aw: 0 }); e.hp = 10; monTurn(e); stagger(e); e.bar = 0; monTurn(e); monTurn(e); ok(!o.aw && e.wdC === 2, '打到失衡還喊得成'); }

    /* 守地 */
    field(); { const e = put('golem', 6, 0); e.hx = X + 12; e.hp = 30; monTurn(e); ok(e.aw, '守地的太早回'); e.x = X + 5; e.y = Y; monTurn(e); ok(!e.aw && e.ret, '守地的追出 7 格沒回'); e.x = e.hx; monTurn(e); ok(e.hp === 30, '守地的回去補滿了'); }

    /* 伏擊 */
    field(); { const e = put('bogcorpse', 5, 0, { aw: 0 }), k = K(e.x, e.y); for (let i = 0; i < 6; i++) wait(); ok(!e.aw && K(e.x, e.y) === k, '伏擊的動了'); ok(EM.some(q => q[0] === e && q[1] === '…'), '沒有徵兆'); P.x = X + 3; monTurn(e); ok(e.aw && mdist(e, P) === 1 && foeIntent(e) === 'heavy', `2 格沒撲 ${e.aw} ${mdist(e, P)} ${foeIntent(e)}`); }

    /* 慢重型：兩手一步 */
    field(); { const e = put('dh_frozen', 12, 0); let n = 0; for (let i = 0; i < 8; i++) { const k = K(e.x, e.y); monTurn(e); if (K(e.x, e.y) !== k) n++; } ok(n === 4, '冰屍 8 手走 ' + n); }
    /* 纏鬥 */
    field(); { const e = put('klx_marten', 1, 0); e.hp = e.mhp = 900; let hop = 0, bite = 0; for (let i = 0; i < 20; i++) { const a = mdist(e, P) === 1, l = LOG.length; monTurn(e); heal(); if (a && LOG.length > l) bite++; if (a && mdist(e, P) > 1) hop++; } out.纏鬥 = [bite, hop]; ok(hop >= 3 && bite >= 8, '纏鬥 ' + out.纏鬥); }

    /* 夜行 */
    field(NIGHT); { const see = (m, t, d) => { S.t = t; S.ents = []; const e = put(m, d, 0, { aw: 0 }); return notices(e); }; ok(see('deserter', NIGHT, 6) && !see('deserter', DAY, 5) && see('bogcorpse', NIGHT, 6) && !see('bogcorpse', DAY, 3), '夜行的視力'); ok(see('wolf', DAY, 6) && !see('wolf', NIGHT, 5) && see('wolf', NIGHT, 4), '狼的視力'); }

    /* 表 */
    ok(Object.keys(WD_STYLE).length >= 140 && Object.keys(WD_STYLE).every(m => FOE[m]), '打法表'); { const M = new Set(LAIRS.map(l => l.m)); for (const m in MAPS) for (const l of Array.isArray(MAPS[m].lairs) ? MAPS[m].lairs : []) if (l.m) M.add(l.m); out.沒分到 = [...M].filter(m => !WD_STYLE[m] && !(FOE[m].boss) && !/^zq_/.test(m)); }

    /* 事件擺出來的（沒有窩）不跑 */
    field(); { const e = put('bandit', 1, 0); delete e.lair; e.hp = 2; monTurn(e); ok(!e.wdRun, '劫車的跑了，差事會卡住'); }

    /* WD_OFF：直線追到貼身 */
    window.WD_OFF = 1; field(); { const e = put('qq3_archer', 6, 0); e.pi = 1; for (let i = 0; i < 9; i++) wait(); ok(mdist(e, P) === 1, 'WD_OFF 射手要走到貼身'); S.ents = []; const c = put('bandit', 1, 0); c.hp = 2; monTurn(c); ok(!c.wdRun, 'WD_OFF 還會跑'); const g = put('corpse_king', 8, 0, { boss: 1, aw: 0, ret: 1 }); g.hp = g._hp = 9; monTurn(g); ok(g.hp === g.mhp, 'WD_OFF 首領回滿'); ok(foeSee(c) === SEE && foeLeash(c) === LEASH, 'WD_OFF 視力'); }
    window.WD_OFF = 0;
    return { fail, out };
  });
  await b.close();
  const fails = r.fail.concat(errs.map(e => '頁面錯誤 ' + e));
  console.log(JSON.stringify(r.out)); for (const f of fails) console.log('FAIL ' + f);
  console.log(fails.length ? `foeai 失敗 ${fails.length}` : 'foeai 通過'); process.exit(fails.length ? 1 : 0);
})();
