// V2-N4 孩子與動物（folk_kid.js）：一起玩、性子、回家（雨、天黑、野獸、打架、亮兵器）、好奇跟幾步、一週不離家不逗留；
// 動物的日夜、天氣、對人、對怪、對彼此、性子；開關 WI_OFF
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = [], fails = [];
  const seed = await require('./hold')(p);
  await p.addInitScript(() => {
    window.NO_TUT = 1; window.LIVE_TEST = 1; window.ACT_FAST = true; window.WX_FORCE = { kind: 'clear', event: null };
  });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && P && typeof lvTick === 'function');
  await p.evaluate((seed) => {
    window.LV_OFF1 = 1; LV_PAUSE = 1; PW_RS = seed; S.seed = 12345;
    window.F = []; window.ok = (c, m) => { if (!c) F.push(m); };
    const Q = window.Q = {};
    Q.calm = () => { S.arrest = null; P.wanted = 0; P.karma = 0; P.stance = 0; if (PANEL) closePanel(); headClose(); P.hp = maxHp(); P.sat = 80; P.fat = P.cold = P.bleed = P.poison = 0; for (const e of S.ents) if (e.k === 'npc' && /[hf]/.test(e.st)) { e.st = 'n'; e.anger = 0; e._law = 0; } };
    Q.step = (n) => { for (let i = 0; i < (n || 1); i++) { P.hp = maxHp(); P.sat = 80; P.fat = P.cold = 0; if (PANEL) closePanel(); headClose(); S.arrest = null; passTime(2, { safe: 1 }); npcSync(); } };
    Q.free = (x0, y0, r0) => { for (let r = r0 || 0; r < 40; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const x = x0 + dx, y = y0 + dy; if (Math.max(Math.abs(dx), Math.abs(dy)) === r && inb(x, y) && passable(x, y) && !entAt(x, y) && BIN[K(x, y)] < 0 && OB[K(x, y)] !== O.DOOR) return [x, y]; } };
    // 你站到 r 步外看得到的空地：照走的步數算（照方格算會站到斜角六步外，超過牠們看人的距離）
    Q.me = (x, y, r) => { for (let d = r || 0; d < 40; d++) for (let dy = -d; dy <= d; dy++) for (const dx of [Math.abs(dy) - d, d - Math.abs(dy)]) { const a = x + dx, b = y + dy; if (inb(a, b) && passable(a, b) && !entAt(a, b) && BIN[K(a, b)] < 0 && OB[K(a, b)] !== O.DOOR && (!r || los(x, y, a, b))) { P.x = a; P.y = b; return; } } };
    Q.wx = (k) => { WX_FORCE = { kind: k, event: null }; WIK.t = -1; };
    Q.at = (h, d) => { S.t = ((d || 6) - 1) * 1440 + h * 60; for (const e of S.ents.concat(S.pw.list)) for (const k of Object.keys(e)) if (/^_w/.test(k)) delete e[k]; WIK.t = -1; WIK.pt = 0; npcSync(); };
    // 把 e 旁邊的閒人、貓狗先請開（測的是牠會不會跟、會不會跑，不是巷子裡有沒有人擋路）；回傳的函式放回去
    Q.alone = (e) => { const out = S.ents.filter(o => o !== e && o.k !== 'mon' && mdist(o, e) <= 14); S.ents = S.ents.filter(o => !out.includes(o)); return () => { S.ents = S.ents.concat(out.filter(o => !S.ents.some(q => q.id === o.id))); }; };
    Q.go = (id, h, x, y) => { Q.calm(); Q.wx('clear'); if (mapId() !== 'wild') gotoMap('wild', GATE_X, TOWN[3] + 1); if (id !== 'wild') gotoMap(id, x, y); Q.at(h);
      for (const e of S.ents) if (e.k === 'npc' && DEF[e.def].bed && childIs(e)) { const a = anchorOf(DEF[e.def], h); e.st = 'n'; e.kidHome = 0; e._path = null; [e.x, e.y] = Q.free(a[1], a[2]); } S.ents = S.ents.filter(e => e.k !== 'mon'); Q.me(x, y); };
    Q.inside = () => [[98, 27], [97, 27], [98, 28], [97, 28], [99, 27]].find(([x, y]) => BIN[K(x, y)] >= 0 && passable(x, y) && !entAt(x, y));
    // 剛好隔 n 格、看得到的空地
    Q.by = (e, n) => { for (let y = -n; y <= n; y++) for (let x = -n; x <= n; x++) { const X = e.x + x, Y = e.y + y; if (Math.abs(x) + Math.abs(y) === n && passable(X, Y) && !entAt(X, Y) && BIN[K(X, Y)] < 0 && los(e.x, e.y, X, Y)) return [X, Y]; } };
    Q.e = (id) => S.ents.find(e => e.def === id && !e.dead);
    Q.home = (e) => { const b = DEF[e.def].bed; return Math.abs(e.x - b[0]) + Math.abs(e.y - b[1]) <= 2; };
    // 失敗時印出這個孩子當下的樣子（在哪、還怕多久、找不到路要等多久、手上有沒有路、床上是誰）
    Q.why = (k) => { const b = DEF[k.def].bed, o = entAt(b[0], b[1]); return `${k.def}${k.x},${k.y}${k.st} 怕${(k._wsafe || 0) - S.t} 不找${(k._wnoT || 0) - S.t} 路${k._path ? k._path.length : -1} 床${b}${o && o !== k ? o.def : ''} 屋${BIN[K(k.x, k.y)]}`; };
    Q.kids = () => S.ents.filter(e => !e.dead && childIs(e) && DEF[e.def].bed);
    Q.pet = (kind, x, y, o) => { const e = pwNew(kind, { ps: 'stray' }); e.m = mapId(); e.x = x; e.y = y; Object.assign(e, o || {}); S.pw.list.push(e); return e; };
  }, seed);
  const ev = async (name, fn) => { if (process.env.NOSEC && process.env.NOSEC.split(',').includes(name.split(' ')[0])) return; const t = Date.now(), r = await p.evaluate(fn); fails.push(...r); console.log(`${r.length ? 'FAIL' : 'ok'} ${name}（${((Date.now() - t) / 1000).toFixed(1)} 秒）${r.join('；')}`); };

  await ev('1 一起玩', () => {
    Q.go('wild', 14, 83, 40); Q.step(40); const [a, b] = ['kid_1', 'kid_2'].map(Q.e); let near = 0, mv = 0, sq = 0;
    const s = WIK.spot.at; ok(s && BIN[K(...s)] < 0 && inTown(...s), '灰窯兩個孩子沒挑到空地');
    for (let i = 0; i < 18; i++) { const x = a.x + ',' + a.y + ',' + b.x + ',' + b.y; Q.step(); if (mdist(a, b) <= 8) near++; if (x !== a.x + ',' + a.y + ',' + b.x + ',' + b.y) mv++; if (a._sq && b._sq) sq++; }
    ok(near >= 15, `兩個孩子沒湊在一起玩（18 拍裡 ${near} 拍）`); ok(mv + sq >= 11, `湊在一起卻不動也沒蹲著（動 ${mv}、蹲 ${sq}）`);
    const g = new Set(); for (let i = 0; i < 60; i++) g.add(Math.floor(wr('game:wild', i, 0) * 3)); ok(g.size === 3, '三種玩法沒輪到');
    Q.go('zhennan', 14, 60, 36); S.pw.list = S.pw.list.filter(e => e.m !== 'zhennan'); const k = Q.e('zn_kid'), p0 = new Set(); let pl = 0; Q.step(3); ok(!WIK.spot || !WIK.spot.at, '一個孩子的鎮也湊一塊'); for (let i = 0; i < 60; i++) { Q.step(); p0.add(k.x + ',' + k.y); if (k._wpl) pl++; } ok(pl >= 45 && p0.size > 6, `一個孩子的鎮，孩子沒在玩（走過 ${p0.size} 格）`);
    return F.splice(0);
  });
  await ev('1b 性子', () => {
    const K2 = Object.values(DEF).filter(d => d.bed && childIs({ k: 'npc', def: d.id })), n = new Set(K2.map(wikTrait));
    ok(n.has('timid') && n.has('bold') && n.size >= 3, '孩子的性子沒有差：' + [...n]); ok(wikTrait(DEF.kid_2) === 'timid', '膽小的沒認成膽小');
    Q.go('wild', 16, 83, 40); const pl = wikPlan(Q.e('kid_2'), DEF.kid_2); ok(pl.m === 'door' && pl.r <= 2 && Math.abs(pl.x - 97) + Math.abs(pl.y - 37) <= 9, '膽小的沒貼著家門：' + JSON.stringify(pl));
    const e = Q.e('kid_1'), h0 = DEF.kid_1.hobby, t0 = DEF.kid_1.temper; DEF.kid_1.hobby = 'crowd'; DEF.kid_1.temper = 'mild';
    const t = S.ents.find(o => o.k === 'npc' && !childIs(o) && o.st === 'n' && DEF[o.def].bed), D = DEF[t.def], r0 = D.role, [x, y] = Q.free(88, 27); D.role = '說書的'; t.x = x; t.y = y; if (wikFree(e, x, y + 2)) ok(wikPlan(e, DEF.kid_1).m === 'see', '愛熱鬧的沒去看說書'); D.role = r0; DEF.kid_1.hobby = h0; DEF.kid_1.temper = t0;
    return F.splice(0);
  });
  await ev('2 回家：雨雪、天黑、野獸、打架、亮兵器', () => {
    const run = (nm, set, stay) => { Q.go('wild', 14, 104, 45); const ks = Q.kids(); ks.forEach((k, i) => { [k.x, k.y] = Q.free(...[[104, 36], [90, 42]][i]); }); Q.step(3); set(ks); let used = 0; for (let i = 0; i < 75; i++) { Q.step(); if (ks.some(k => k.kidHome > S.t)) used = 1; if (stay) stay(ks); } ok(ks.every(k => Q.home(k) || (/野獸|打架/.test(nm) && !wikScare(k))), `${nm}：孩子沒回家 ${ks.map(k => k.def + k.x + ',' + k.y)}`); ok(used, `${nm}：沒走 kidHome`); return ks; };
    run('下雨', () => Q.wx('rain')); run('下雪', () => Q.wx('snow'));
    run('天黑', () => { S.t += 5 * 60; });
    const ks = run('野獸', (ks) => { ks.forEach((k, i) => { const [x, y] = Q.free(k.x, k.y, 3), m = mkMon('wolf', x, y, 'tw' + i); m.aw = 1; m.x0 = x; m.y0 = y; S.ents.push(m); window.TW = (window.TW || []).concat(m); }); }, () => TW.forEach(m => { m.x = m.x0; m.y = m.y0; m.st = 'n'; }));
    S.ents = S.ents.filter(e => e.k !== 'mon'); S.t = Math.floor(S.t / 1440) * 1440 + 840; ks.forEach(k => { k._wsafe = S.t + 60; });
    // 到家的不能再出來；被野獸趕遠了、二十拍走不完的，要比剛才離家近
    const bd = (k) => wikD(k, ...DEF[k.def].bed), h0 = ks.map(Q.home), b0 = ks.map(bd); Q.step(20); ok(ks.every((k, i) => Q.home(k) || (!h0[i] && bd(k) < b0[i])), '野獸才走就又跑出來了 ' + ks.filter(k => !Q.home(k)).map(k => Q.why(k))); Q.step(45); ok(ks.some(k => !Q.home(k)), '事情過去了還關在家裡');
    let hang = {}; const w = ['stay'];
    run('打架', (ks) => { const a = S.ents.filter(e => e.k === 'npc' && !childIs(e) && e.st === 'n' && !DEF[e.def].guard).slice(0, 1)[0]; window.TF = a; [a.x, a.y] = Q.free(ks[0].x, ks[0].y, 3); a.at0 = [a.x, a.y]; }, (ks) => { TF.st = 'h'; TF.anger = 50; [TF.x, TF.y] = TF.at0; for (const k of ks) { const at = k.x + ',' + k.y; hang[k.def] = mdist(k, TF) <= 8 && !Q.home(k) && hang[k.def + 'p'] === at ? (hang[k.def] || 0) + 1 : 0; hang[k.def + 'p'] = at; if (hang[k.def] > 2) ok(!w[1] && (w[1] = 1), `${k.def} 在打架旁邊站了三拍`); } });
    TF.st = 'n'; TF.anger = 0; TF.at0 = undefined;
    Q.go('wild', 14, 83, 40); Q.step(30); const k = Q.e('kid_1'); [P.x, P.y] = Q.by(k, 3); P.stance = 1; const d0 = mdist(k, P); Q.step(20); ok(k._wsafe > S.t && (Q.home(k) || mdist(k, P) > d0), '玩家亮著兵器，孩子沒走開'); P.stance = 0;
    ok(!CHILD_HURT.length, '有孩子受傷：' + CHILD_HURT); return F.splice(0);
  });
  await ev('3 好奇', () => {
    Q.go('wild', 9, 83, 30); S.pw.list = S.pw.list.filter(e => e.ps !== 'follow'); const k = Q.e('kid_1'), back = Q.alone(k); Q.me(k.x, k.y, 2); Q.step(2); ok(!k._wcu, '沒帶寵物也跟');
    const f = pwNew('dog', { ps: 'follow' }); S.pw.list.push(f); pwPlace(f); Q.me(k.x, k.y, 2); const at = [k.x, k.y]; Q.step(2); ok(k._wcu, '帶著狗經過，孩子沒看過來');
    // 你往離牠最遠的那一頭走開（照著路走，不會走進死角站住；路上有人就越過他，不然整段都站在原地）
    const go = [[83, 40], [GATE_X, TOWN[3] - 1], [83, 24]].map(q => [q, findPath(null, P.x, P.y, ...q, MW * MH)]).filter(q => q[1]).sort((a, b) => mdist({ x: b[0][0], y: b[0][1] }, k) - mdist({ x: a[0][0], y: a[0][1] }, k))[0][1]; let far = 0; for (let i = 0; i < 24; i++) { Q.alone(k); while (go.length && entAt(go[go.length - 1] % MW, (go[go.length - 1] / MW) | 0)) go.pop(); const q = go.pop(); if (q !== undefined) [P.x, P.y] = [q % MW, (q / MW) | 0]; Q.step(); if (k._wcu.t > S.t) far = Math.max(far, Math.abs(k.x - at[0]) + Math.abs(k.y - at[1])); }
    ok(k._wcu.n > 0 && k._wcu.n <= 6 && far <= 7, `跟了 ${k._wcu.n} 步、最遠 ${far} 格`); const n = k._wcu.n; Q.me(k.x, k.y, 2); Q.step(6); ok(k._wcu.n === n, '一天跟了兩次'); back();
    k._wcu = null; P.karma = -60; Q.me(k.x, k.y, 2); Q.step(2); ok(!k._wcu && k._wsafe > S.t, '惡名的人帶狗，孩子還跟'); P.karma = 0;
    S.pw.list = S.pw.list.filter(e => e !== f); return F.splice(0);
  });
  await ev('4 一週', () => {
    let far = [], out = [], hang = [], g = 0; const H = new Map();
    // 怪的 st 一直是 'h'：不傷人的（野馬、鹿這種 prey）、牆外頭逛沒盯上人孩子也看不見的，都不算事情（同 folk_kid.js wikNow、wikMonNear）
    const near = (f, k) => mdist(f, k) <= 8 && (f.k !== 'mon' || (!FOE[f.mon].prey && (f.aw || inTown(f.x, f.y) || los(k.x, k.y, f.x, f.y))));
    Q.go('wild', 6, 83, 40); const ks = Q.kids(), R = new Map(ks.map(k => [k, wikReach(DEF[k.def])]));
    for (let i = 0; i < 5040; i++) {
      const w = ['clear', 'clear', 'rain', 'clear', 'snow', 'clear', 'clear'][Math.floor(i / 720)]; if (WX_FORCE.kind !== w) Q.wx(w);
      if (i % 720 === 300) { const c = S.ents.find(e => e.k === 'npc' && e.st === 'n' && !childIs(e) && !DEF[e.def].guard && inTown(e.x, e.y)), k = ks[i % 2]; [c.x, c.y] = Q.free(k.x, k.y, 4); c.st = 'h'; c.anger = 40; P.x = 83; P.y = 40; }
      Q.step(); const fs = S.ents.filter(e => !e.dead && (e.st === 'h' || (e.k === 'mon' && inTown(e.x, e.y))));
      for (const k of ks) { const b = DEF[k.def].bed; if (Math.abs(k.x - b[0]) + Math.abs(k.y - b[1]) > R.get(k)) far.push(k.def + k.x + ',' + k.y); if (!inTown(k.x, k.y)) out.push(k.def); const h = H.get(k) || { n: 0 }, at = k.x + ',' + k.y; h.n = h.at === at && !Q.home(k) && k.st !== 's' && fs.some(f => near(f, k)) ? h.n + 1 : 0; h.at = at; H.set(k, h); if (h.n > 2) hang.push(Q.why(k) + ' 第' + i + '拍 旁邊:' + fs.filter(f => near(f, k)).map(f => (f.def || f.mon) + f.x + ',' + f.y + f.st + (f.aw ? '盯' : ''))); if (fs.length) g++; }
    }
    ok(g > 50, '一週裡沒有打鬥，沒測到'); ok(!far.length, `離家太遠 ${far.length} 次：${far.slice(0, 3)}`); ok(!out.length, `出了鎮 ${out.length} 次`); ok(!hang.length, `在打鬥旁邊站著不走 ${hang.length} 次：${hang.slice(0, 3)}`); ok(!CHILD_HURT.length, '有孩子受傷');
    return F.splice(0);
  });
  await ev('5 日夜', () => {
    Q.go('wild', 17, 83, 40); const hs = ['hen1', 'hen2', 'hen3'].map(Q.e), D = (e) => { const p = DEF[e.def].pos; return Math.abs(e.x - p[0]) + Math.abs(e.y - p[1]); };
    for (const h of hs) { [h.x, h.y] = Q.free(h.x, h.y, 2); } Q.step(60); for (let i = 0; i < 10 && !hs.every(h => h._wz); i++) Q.step(); ok(hs.every(h => D(h) <= 5 && h._wz), '天黑雞沒回窩趴著：' + hs.map(h => [h.x, h.y, h._wz])); Q.at(23); Q.step(20); const at = hs.map(h => h.x + ',' + h.y) + ''; Q.step(60); ok(at === hs.map(h => h.x + ',' + h.y) + '', '夜裡雞在走');
    const dog = Q.e('dog'), cat = Q.e('cat'), cs = new Set(); Q.at(22); Q.step(60); ok(D(dog) <= 1 && dog._wz, '夜裡狗沒趴著 ' + [dog.x, dog.y, '家' + DEF[dog.def].pos, '趴' + dog._wz, '不找' + ((dog._wnoT || 0) - S.t), '躲' + ((dog._whide || 0) - S.t), '走失' + wikLost(dog), '屋' + BIN[K(dog.x, dog.y)], '路' + (dog._wp ? dog._wp.length : -1)]); ok(dog.st === 'n', '狗的狀態被改成睡著（講話會變成叫醒）');
    for (let i = 0; i < 80; i++) { Q.step(); cs.add(cat.x + ',' + cat.y); } ok(cs.size > 3 && !cat._wz, `夜裡貓沒出來走（${cs.size} 格）${[cat.x, cat.y, cat.st, cat._wz, cat._whide, S.t, JSON.stringify(cat._wpl)]}`);
    Q.at(5); const m = new Set(); for (let i = 0; i < 40; i++) { Q.step(); m.add(hs.map(h => h.x + ',' + h.y) + ''); } ok(m.size > 5, '清晨雞沒動'); return F.splice(0);
  });
  await ev('6 天氣', () => {
    Q.go('wild', 9, 83, 40); const dog = Q.e('dog'), sh = (e) => wikMap().sh.some(c => c[0] === e.x && c[1] === e.y); Q.wx('rain'); Q.step(45); ok(sh(dog) && BIN[K(dog.x, dog.y - 1)] >= 0, `下雨狗沒到屋簷下 ${dog.x},${dog.y}`);
    Q.go('wild', 9, 83, 40); Q.wx('snow'); Q.step(45); ok(sh(dog), '下雪沒縮在牆邊');
    Q.go('wild', 12, 83, 40); Q.step(45); const hot = SHL_TIME.seasonOf(S.t) !== 3; if (hot) ok(sh(dog) && dog._wz, '大太陽狗沒趴在影子裡');
    ok(wikMap().sh.length > 10, '屋邊的格子太少'); Q.go('wild', 9, 83, 40); [dog.x, dog.y] = Q.inside(dog); const z = BIN[K(dog.x, dog.y)]; Q.step(60); ok(z >= 0 && BIN[K(dog.x, dog.y)] < 0, `被換進屋裡的狗出不來 ${dog.x},${dog.y}`); return F.splice(0);
  });
  await ev('7 對人', () => {
    Q.go('wild', 9, 83, 40); const dog = Q.e('dog'), cat = Q.e('cat'), hen = Q.e('hen1'), em = []; const E0 = UI.emote; UI.emote = function (e, t) { em.push([e.id, t]); return E0.apply(this, arguments); };
    P.inv = P.inv.filter(i => !pwEats('cat', i.id)); dog.aff = 0; [dog.x, dog.y] = Q.free(84, 27); Q.me(dog.x, dog.y, 2); Q.step(); ok(!(dog._wfo > 0), '身上沒肉狗也跟'); addItem('meat', 1); Q.at(9); Q.me(dog.x, dog.y, 4); { const back = Q.alone(dog), d0 = mdist(dog, P); Q.step(3); ok(mdist(dog, P) < d0, '身上有肉狗沒跟上來'); back(); }
    for (let i = 0; i < 12; i++) Q.step(); const n = dog._wfo; ok(!(n > 0) && dog._wmt > S.t, '狗一直跟著不停');
    P.inv = P.inv.filter(i => i.id !== 'meat'); Q.at(9); P.karma = -60; Q.me(dog.x, dog.y, 2); em.length = 0; Q.step(4); ok(em.filter(x => x[0] === dog.id && x[1] === '！').length === 1, '惡名的人走近，狗沒低吼一次'); 
    dog.aff = 40; Q.at(9); Q.me(dog.x, dog.y, 2); em.length = 0; Q.step(2); ok(em.some(x => x[0] === dog.id && x[1] === '♥') && !em.some(x => x[0] === dog.id && x[1] === '！'), '常餵牠的人牠不認得'); P.karma = 0; dog.aff = 0;
    const c = Q.pet('cat', ...Q.free(84, 28)), run = (still, fd) => { Q.at(9); c.fd = fd; [c.x, c.y] = Q.free(84, 28); [P.x, P.y] = [c.x, c.y]; Q.me(c.x, c.y, 1); if (mdist(P, c) < 2) { const f = DIRS.map(([x, y]) => [c.x + 2 * x, c.y + 2 * y]).find(([x, y]) => passable(x, y) && !entAt(x, y) && los(x, y, c.x, c.y)); [P.x, P.y] = f; } if (still) { WIK.px = P.x; WIK.py = P.y; WIK.pt = S.t - 60; } else WIK.px = -1; WIK.t = -1; const r = mdist(c, P); wikNow(); return [r, wikToP(c, 'cat', 'lazy'), mdist(c, P)]; };
    let r = run(0, []); ok(r[1] && r[2] > r[0], '人走到兩格內貓沒走開 ' + r); r = run(1, []); ok(!r[1], '坐著不動貓還是走'); r = run(0, [1, 2]); ok(!r[1], '餵過的貓還躲你'); S.pw.list = S.pw.list.filter(e => e !== c);
    Q.at(9); [hen.x, hen.y] = Q.free(100, 34); let sc = 0; for (let i = 0; i < 8; i++) { const c = Q.by(hen, 2) || Q.by(hen, 1); if (c) [P.x, P.y] = c; WIK.px = -1; const q = mdist(hen, P); Q.step(); if (mdist(hen, P) > q) sc++; } ok(sc >= 3, `走近雞沒散開（8 次裡 ${sc} 次）`); UI.emote = E0;
    return F.splice(0);
  });
  await ev('8 對怪', () => {
    Q.go('wild', 9, 83, 40); const dog = Q.e('dog'), em = [], E0 = UI.emote; UI.emote = function (e, t) { em.push([e.id, t]); return E0.apply(this, arguments); }; [dog.x, dog.y] = Q.free(84, 27); Q.me(84, 27, 8); const [mx, my] = Q.by(dog, 3), m = mkMon('wolf', mx, my, 'tw9'); S.ents.push(m); const hp = dog.hp, d0 = mdist(dog, m), n0 = S.logs ? S.logs.length : 0;
    const hold = (n) => { for (let i = 0; i < n; i++) { Q.step(); m.x = mx; m.y = my; m.aw = 0; } }; hold(1); ok(em.some(x => x[0] === dog.id && /汪/.test(x[1])), '狗沒先叫'); hold(8); ok(mdist(dog, m) > d0 && mdist(dog, m) > 5, `狗沒跑開（${d0}→${mdist(dog, m)}）`); ok(em.filter(x => x[0] === dog.id && /汪/.test(x[1])).length === 1, '狗叫個沒完'); ok(dog.hp === hp, '狗受了傷');
    const hen = Q.e('hen1'); [hen.x, hen.y] = Q.free(100, 34); const [hx, hy] = Q.by(hen, 2); m.x = hx; m.y = hy; const h0 = mdist(hen, m); for (let i = 0; i < 6; i++) { Q.step(); m.x = hx; m.y = hy; m.aw = 0; } ok(mdist(hen, m) > h0, `雞沒跑開 ${[hen.x, hen.y, hx, hy, hen._whide > S.t, hen.st]}`); S.ents = S.ents.filter(e => e !== m); UI.emote = E0;
    const s = Q.pet('dog', ...Q.free(84, 28)); m.x = s.x + 3; m.y = s.y; S.ents.push(m); WIK.t = -1; const x = mdist(s, m); pwWander(s); pwWander(s); ok(mdist(s, m) > x || !wikMonNear(s, 6), '流浪狗沒跑開'); S.ents = S.ents.filter(e => e !== m); S.pw.list = S.pw.list.filter(e => e !== s); return F.splice(0);
  });
  await ev('9 對彼此', () => {
    Q.go('wild', 9, 83, 40); const dog = Q.e('dog'), hen = Q.e('hen1'); let run = 0, off = 0, most = 0;
    for (let h = 0; h < 20; h++) { Q.at(7 + h % 4, 6 + h); [hen.x, hen.y] = Q.free(100, 34); [dog.x, dog.y] = Q.free(hen.x, hen.y, 2); dog._wrun = null; wikNow(); let n = 0; for (let i = 0; i < 8; i++) { WIK.t = -1; const a = wikMate(dog, 'dog'); if (a && dog._wrun && !dog._wring) n++; if (dog._wrun && dog._wrun.n > 0 && mdist(dog, hen) <= 3) { const d = mdist(dog, hen); if (wikMate(hen, 'hen') && mdist(dog, hen) > d) off++; } } if (n) run++; most = Math.max(most, n); }
    ok(run >= 3 && run <= 15, `20 個鐘頭裡追了 ${run} 次`); ok(most <= 3, `追了 ${most} 步沒停`); ok(off > 0, '雞沒散開');
    Q.at(9); const o = Q.pet('dog', ...Q.free(dog.x, dog.y, 1)), seen = new Set(); wikNow(); dog._wcb = Math.floor(S.t / 60); wikMate(dog, 'dog'); ok(dog._wring && o._wring, '兩隻狗碰面沒繞圈'); for (let i = 0; i < 8; i++) { wikMate(dog, 'dog'); seen.add(dog.x + ',' + dog.y); } ok(seen.size >= 3, '沒繞起來'); S.t += 30; WIK.t = -1; wikNow(); dog._wring = o._wring = null; wikMate(dog, 'dog'); ok(!dog._wring, '剛繞完又繞');
    const cat = Q.pet('cat', ...Q.free(hen.x, hen.y, 3)); let w = 0; for (let d = 0; d < 30; d++) { Q.at(9, 6 + d); wikNow(); if (wikAim(cat, 'cat', 'shy').m === 'watch') w++; } ok(w > 2 && w < 25, `貓蹲著看 30 天裡 ${w} 次`);
    S.pw.list = S.pw.list.filter(e => e !== o && e !== cat); return F.splice(0);
  });
  await ev('10 性子、重讀一樣', () => {
    const n = new Set(['cat', 'dog', 'hen1', 'hen2', 'hen3', 'pwp1', 'pwp2', 'pwp3', 'pwp4'].map(id => wikNat({ id }))); ok(n.size === 3, '動物的性子沒有差：' + [...n]);
    Q.go('wild', 16, 83, 40); wikNow(); const k = Q.e('kid_2'), a = JSON.stringify(wikPlan(k, DEF.kid_2)), d = Q.e('dog'), c = JSON.stringify(wikAim(d, 'dog', wikNat(d))); ok(!/"_w|"_sq/.test(serialize()), '狀態存進了存檔');
    const s = serialize(); loadState(JSON.parse(s)); WIK.t = -1; wikNow(); ok(JSON.stringify(wikPlan(Q.e('kid_2'), DEF.kid_2)) === a && JSON.stringify(wikAim(Q.e('dog'), 'dog', wikNat(d))) === c, '重讀以後同一天的打算不一樣');
    window.WI_OFF = 1; const e = Q.e('kid_1'); ok(!wikKid(e, DEF.kid_1) && !wikAni(Q.e('dog'), DEF.dog), 'WI_OFF 關不掉'); window.WI_OFF = 0; return F.splice(0);
  });
  if (errs.length) fails.push('頁面錯誤 ' + errs.slice(0, 3).join(' | '));
  console.log(fails.length ? `FAIL ${fails.length} 項（SEED=${seed}）\n` + fails.join('\n') : '全過');
  await b.close(); process.exit(fails.length ? 1 : 0);
})();
