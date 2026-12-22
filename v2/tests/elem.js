// V2-4A 元素：六種狀態的來去與數字、反應逐條、四種地面效果的壽命／上限／蔓延（釘風向與天氣）、雨滅火、冰面走得過去、化了落水、
// 鎮上的火不蔓延並記罪、孩子不著火、房子樹不燒、存讀檔、換圖、世界鐘開著掛一天清單不長；給別項的介面（elFoeAdd、elTerrainAdd、elTile、elOff、elHas）各用一次；
// 最後照玩家的方式實走一段：拿火把在灰窯原點草（按 Y）、看它燒、下雨滅掉；腐骨沼踩進淺水變濕。用法：node v2/tests/elem.js
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch(), fails = [];
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.NO_TUT = 1; window.ACT_FAST = true; });
  const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + (e.stack || e.message).split('\n').slice(0, 3).join(' ')));
  p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text().slice(0, 300)); });
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && P && typeof elHit === 'function');

  const r = await p.evaluate(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); return c; };
    const wait = (m) => { for (let t = 0; t < m && !S.over; t += 60) { P.sat = 100; P.hp = maxHp(); P.fat = 0; passTime(Math.min(60, m - t), { safe: 1 }); } };
    const beat = (n) => { for (let i = 0; i < (n || 1); i++) combatBeat(); };
    const fresh = (wx) => {
      newGame(); closePanel(); SHL_TIME._force({ wx: wx || 'clear', wind: 0 });
      S.t = 30 * 1440 + 10 * 60;   // 夏天第 1 日 10:00（過了新手保護；夏天冰 2 小時化）
      S.ents = S.ents.filter(e => e.k !== 'mon'); P.hp = maxHp(); P.sat = 100; P.fat = 0;
    };
    // 灰窯原鎮外一片草：自己與四鄰都能燒、沒有東西
    const grass = (cx, cy) => { for (let r = 0; r < 40; r++) for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) { if (!inb(x, y) || x < 2 || y < 2 || x > MW - 3 || y > MH - 3) continue; const k = K(x, y); if (elBurnable(k) && !elTown(x, y) && passable(x, y) && !entAt(x, y) && DIRS.every(([a, c]) => elBurnable(K(x + a, y + c)) && !entAt(x + a, y + c))) return [x, y]; } return null; };
    const EL0 = Object.assign({}, EL);

    /* ---------- 1. 身上的狀態：數字 ---------- */
    fresh(); let g = grass(20, 45); out.grass = g; P.x = g[0]; P.y = g[1];
    elOn(P, 'fire'); ok(P.el && P.el.fire === 4, '著火應 4 拍');
    let h0 = P.hp; beat(4); ok(h0 - P.hp === 12 && !P.el, `著火 4 拍每拍 3：掉 ${h0 - P.hp}、el ${JSON.stringify(P.el)}`);
    elOn(P, 'oil'); ok(P.el.oil > 0, '沾油'); elOn(P, 'fire'); ok(P.el.fire === 8, '沾油著火應 8 拍');
    h0 = P.hp; beat(8); ok(h0 - P.hp === 32 && !P.el, `沾油每拍 4、8 拍：掉 ${h0 - P.hp}`);
    elOn(P, 'wet'); ok(P.el.wet === 60, '濕 60 分'); ok(elOn(P, 'fire') === 'dry' && !P.el, '濕的人被火打只是烘乾');
    elOn(P, 'fire'); ok(elOn(P, 'wet') === 'douse' && !P.el.fire && P.el.wet, '著火的人碰水就滅');
    ok(elOn(P, 'ice') === 'freeze' && P.el.frz === 2, '濕的人挨冰直接凍住 2 拍');
    let x0 = P.x; tryMove(1, 0); ok(P.x === x0, '凍住了還走得動'); ok(S.log.slice(-3).some(r => r.t.includes('凍住')), '凍住要說動不了');   // 這一手過去時世界可能再說一句，往回看三句
    ok(elOn(P, 'fire') === 'thaw' && !elHas(P, 'frz') && !elHas(P, 'wet'), '火打凍住的人解凍');
    elOff(P); ok(!P.el, 'elOff 清掉全部');
    const sp0 = playerSpeed(); elOn(P, 'ice'); ok(P.el.chill === 3, '挨冰發冷 3 拍'); ok(Math.abs(playerSpeed() - sp0 * 0.7) < 0.11, `發冷慢三成 ${sp0}→${playerSpeed()}`);
    ok(elOn(P, 'ice') === 'freeze', '發冷再挨冰凍住'); beat(2); ok(!elHas(P, 'frz'), '凍住 2 拍後化'); elOff(P);
    elOn(P, 'ice'); beat(3); ok(!P.el, '發冷 3 拍後好');
    h0 = P.hp; elOn(P, 'shock', '雷公', { pow: 6 }); ok(h0 - P.hp === 6 && P.el.shock === 1, '感電 6 點、停 1 拍'); beat(1); ok(!P.el, '感電 1 拍');
    elOn(P, 'wet'); h0 = P.hp; elOn(P, 'shock', null, { pow: 6 }); ok(h0 - P.hp === 9, `濕的挨雷 ×1.5：${h0 - P.hp}`); elOff(P);
    // 乾：晴天戶外 30 拍（60 分）
    elOn(P, 'wet'); beat(29); ok(elHas(P, 'wet'), '晴天 58 分還沒乾'); beat(1); ok(!P.el, '晴天戶外 60 分乾');
    // 下雨：戶外沒遮蔽的人慢慢變濕
    SHL_TIME._force({ wx: 'rain', wind: 0 }); beat(1); ok(elHas(P, 'wet'), '淋雨沒變濕'); SHL_TIME._force({ wx: 'clear', wind: 0 }); elOff(P);
    // 雷傳給隔壁濕的
    const v = S.ents.find(e => e.k === 'npc' && childOk(e) && !e.dead);
    v.x = P.x + 1; v.y = P.y; elOn(v, 'wet'); elOn(P, 'wet'); const vh = v.hp; h0 = P.hp; elOn(P, 'shock', '雷公', { pow: 4 }); ok(v.hp < vh && P.hp === h0 - 6, `雷傳給隔壁濕的 ${vh}→${v.hp}`); elOff(P); elOff(v);
    out.part1 = 'ok';

    /* ---------- 2. 地面：火的壽命、焦土、長回來；蔓延照風；上限 ---------- */
    fresh(); g = grass(20, 45); P.x = g[0] - 6; P.y = g[1];
    EL.SPREAD = 0; let res = elHit(g[0], g[1], 'fire', { by: P });
    ok(res.lit === 1 && EL_NF === 1, '點火應燒起一格'); let c = elCell(K(g[0], g[1]));
    ok(c && c.u - S.t >= 20 && c.u - S.t <= 40 && c.bp, `燒 20–40 分 ${c && c.u - S.t}`);
    ok(LIGHTS.some(L => L.el && L.x === g[0] && L.y === g[1]), '燒著的格子不亮');
    passTime(42, {}); c = elCell(K(g[0], g[1])); ok(c && c.f === 'ash' && EL_NF === 0, '燒完沒變焦土'); ok(elHit(g[0], g[1], 'fire', { by: P }).lit === 0, '焦土又燒起來');
    wait(3 * 1440 + 10); ok(!elCell(K(g[0], g[1])) && !S.elg.length, '焦土 3 天沒長回來');
    // 風往東吹（西風）：火往東跑
    EL.SPREAD = 0.3; SHL_TIME._force({ wx: 'clear', wind: 3, dir: 'W' }); elHit(g[0], g[1], 'fire', { by: '測試' }); passTime(10, {});
    const cells = S.elg.map(q => q.k % MW - g[0]); out.wind = { east: cells.filter(d => d > 0).length, west: cells.filter(d => d < 0).length };
    ok(out.wind.east > out.wind.west, '大風往東吹、火沒往東跑 ' + JSON.stringify(out.wind));
    // 上限 60 格
    EL.SPREAD = 1; SHL_TIME._force({ wx: 'clear', wind: 0 }); let mx = 0; for (let i = 0; i < 25; i++) { passTime(2, {}); mx = Math.max(mx, EL_NF, S.elg.filter(q => q.f === 'fire').length); } out.cap = mx; ok(mx <= 60 && mx >= 10, '蔓延不起來或超過 60：' + mx);
    const big = grass(60, 60); res = elHit(big[0], big[1], 'fire', { r: 10 }); out.cap2 = [res.lit, EL_NF]; ok(EL_NF === 60 && res.lit <= 60, '一片點下去同時燒著的應停在 60：' + out.cap2);
    ok(S.elg.every(q => !OB[q.k] || q.f !== 'fire' || OB[q.k] === O.CROP || OB[q.k] === O.FARM), '燒到了有東西的格子（樹、房子、柵欄）');
    // 下雨：戶外 10 分內全滅
    SHL_TIME._force({ wx: 'rain', wind: 0 }); const nf0 = EL_NF; passTime(10, {}); out.rain = [nf0, EL_NF]; ok(nf0 > 0 && EL_NF === 0, '下雨 10 分沒全滅 ' + out.rain);
    ok(elHit(g[0] - 3, g[1] - 3, 'fire', { by: P }).lit === 0, '雨裡點得著');
    Object.assign(EL, EL0); SHL_TIME._force({ wx: 'clear', wind: 0 });
    // 冰 → 火格：熄掉；水 → 火格：滅
    fresh(); g = grass(20, 45); EL.SPREAD = 0; P.x = g[0] - 4; P.y = g[1];
    elHit(g[0], g[1], 'fire'); ok(elHit(g[0], g[1], 'ice').douse === 1 && elCell(K(g[0], g[1])).f === 'ash', '冰打火格沒熄');
    elHit(g[0] + 1, g[1], 'fire'); ok(elHit(g[0] + 1, g[1], 'water').douse === 1 && EL_NF === 0, '水打火格沒滅');
    // 站在燒著的格子上會著火；火會暖（跟營火一樣擋寒）
    elHit(g[0], g[1] + 1, 'fire'); P.x = g[0] - 1; P.y = g[1] + 1; ok(campCold() !== null, '火邊不擋寒');
    P.x = g[0]; beat(1); ok(elHas(P, 'fire'), '站在火上沒著火'); elOff(P);
    // 油：踩過沾油，碰火燒得久
    P.x = g[0] - 5; elHit(g[0] - 3, g[1] - 2, 'oil'); const ok1 = elCell(K(g[0] - 3, g[1] - 2)); ok(ok1 && ok1.f === 'oil', '油罐砸的地方沒有油');
    P.x = g[0] - 3; P.y = g[1] - 2; beat(1); ok(elHas(P, 'oil'), '踩過油沒沾油'); elOff(P); P.x -= 3;
    elHit(g[0] - 3, g[1] - 2, 'fire'); const of = elCell(K(g[0] - 3, g[1] - 2)); ok(of && of.f === 'fire' && of.o && of.u - S.t >= 40, '油碰火沒燒得久');
    Object.assign(EL, EL0);
    out.part2 = 'ok';

    /* ---------- 3. 冰：水面結冰、走得過去、化了落水（深水推上岸）；火打冰面立刻化 ---------- */
    fresh();
    let w = null; for (let k = 0; k < MW * MH && !w; k++) { const x = k % MW, y = (k / MW) | 0; if (GR[k] === G.WATER && !OB[k] && !elTown(x, y) && x > 2) { const L = DIRS.find(([a, c]) => passable(x - a, y - c) && !entAt(x - a, y - c) && GR[K(x + a, y + c)] === G.WATER && !OB[K(x + a, y + c)]); if (L) w = [x, y, L]; } }
    ok(w, '灰窯原找不到水'); const [wx, wy, [dx, dy]] = w; P.x = wx - dx; P.y = wy - dy;
    ok(!passable(wx, wy), '水本來就走得過去？');
    res = elHit(wx, wy, 'ice'); elHit(wx + dx, wy + dy, 'ice');
    ok(res.ice === 1 && elCell(K(wx, wy)).f === 'ice', '冰打水格沒結冰'); ok(passable(wx, wy), '冰面走不過去');
    ok(elCell(K(wx, wy)).u - S.t === 120, '夏天的冰應 2 小時化');
    tryMove(dx, dy); ok(P.x === wx && P.y === wy, '走不上冰面'); tryMove(dx, dy); ok(P.x === wx + dx && P.y === wy + dy, '冰面上走不過去');
    ok(!elHas(P, 'wet'), '站在冰上就濕了');
    elHit(wx + dx, wy + dy, 'fire', { skipP: 1 }); out.melt = { at: [P.x, P.y], wet: elHas(P, 'wet'), cell: elCell(K(wx + dx, wy + dy)) };
    ok(!elCell(K(wx + dx, wy + dy)), '火打冰面沒化'); ok(elHas(P, 'wet'), '冰化了站在上面的人沒濕'); ok(passable(P.x, P.y) && GR[K(P.x, P.y)] !== G.WATER, '落進深水沒被推上岸');
    // 等著化
    P.x = wx - dx; P.y = wy - dy; elOff(P); wait(122); ok(!elCell(K(wx, wy)), '2 小時冰沒化');
    out.part3 = 'ok';

    /* ---------- 4. 鎮上：只燒那一格、3 拍滅、不蔓延、有人看見記罪；孩子不著火；樹、房子、牆不燒 ---------- */
    fresh(); S.t = 30 * 1440 + 11 * 60; outBack(S.t);
    let tg = null; for (let y = TOWN[1]; y <= TOWN[3] && !tg; y++) for (let x = TOWN[0]; x <= TOWN[2]; x++) { const k = K(x, y); if (inTown(x, y) && elBurnable(k) && passable(x, y) && !entAt(x, y) && BIN[k] < 0 && DIRS.every(([a, c]) => elBurnable(K(x + a, y + c)))) { tg = [x, y]; break; } }
    ok(tg, '鎮上找不到能燒的地'); P.x = tg[0] - 1; P.y = tg[1];
    const wit = S.ents.find(e => e.k === 'npc' && childOk(e) && !DEF[e.def].guard && e.st !== 's'); wit.x = tg[0] - 1; wit.y = tg[1] + 2; wit._path = null;
    const k0 = P.karma; EL.SPREAD = 1; res = elHit(tg[0], tg[1], 'fire', { by: P }); const tc = elCell(K(tg[0], tg[1]));
    ok(res.lit === 1 && tc.t && tc.u - S.t === 6, '鎮上的火應只燒 6 分（3 拍）');
    ok(P.karma < k0, '鎮上放火有人看見沒記（善惡沒掉）'); out.law = { k: [k0, P.karma], ch: lawSt().charges.slice(), pend: lawSt().pend };
    passTime(8, {}); ok(EL_NF === 0 && S.elg.length === 1, '鎮上的火蔓延了或沒熄 ' + S.elg.map(q => q.f));
    Object.assign(EL, EL0);
    const kid = S.ents.find(e => childIs(e) && !e.dead); kid.x = P.x; kid.y = P.y + 1;
    ok(elOn(kid, 'fire', P) === '' && !kid.el, '孩子著火了'); elHit(kid.x, kid.y, 'fire', { by: P }); elHit(kid.x, kid.y, 'thunder', { by: P }); elHit(kid.x, kid.y, 'ice'); beat(5); ok(!kid.el && kid.hp === kid.mhp, '孩子挨了元素');
    ok(!window.CHILD_HURT.length, '孩子受傷紀錄：' + window.CHILD_HURT.join('；'));
    const wall = (() => { for (let k = 0; k < MW * MH; k++) if (OB[k] === O.WALL_H || OB[k] === O.TREE) return k; })();
    elHit(wall % MW, (wall / MW) | 0, 'fire', { by: P }); ok(!elCell(wall), '牆、樹燒起來了');
    // 玩家的火燒到人：算玩家打的（惹到人）
    lawSt().pend = null; P.wanted = 0; calmTown();
    const vic = S.ents.find(e => e.k === 'npc' && childOk(e) && !DEF[e.def].guard && e !== wit && !e.dead && e.st !== 's'); vic.x = P.x + 1; vic.y = P.y; vic._path = null; const vh0 = vic.hp;
    elOn(vic, 'fire', P); beat(1); ok(vic.hp < vh0 && vic.st !== 'n', `燒到人沒算你打的 hp ${vh0}→${vic.hp} st ${vic.st}`);
    out.part4 = 'ok';

    /* ---------- 5. 給別項的介面：elFoeAdd（弱、免疫、出手帶元素）、elTerrainAdd、elTile ---------- */
    fresh(); g = grass(20, 45); P.x = g[0]; P.y = g[1];
    const m = spawnFoe('wolf', g[0] + 3, g[1]); elFoeAdd('wolf', { weak: ['火'], immune: ['冰'], atk: '冰' });
    ok(elOn(m, 'ice') === '' && !m.el, '免疫冰的還吃了冰'); elOn(m, 'fire', '測試'); const mh = m.hp; beat(1); ok(mh - m.hp === 5, `怕火的每拍應掉 3×1.5≈5，掉了 ${mh - m.hp}`);
    elOff(m); m.x = P.x + 1; m.aw = 1; let hit = false; for (let i = 0; i < 40 && !hit; i++) { const hp = P.hp; m.charged = 0; m.pi = FOE.wolf.pat.indexOf('atk') >= 0 ? FOE.wolf.pat.indexOf('atk') : 0; foeAct(m); hit = P.hp < hp; if (!hit) elOff(P); P.hp = maxHp(); }
    ok(hit && (elHas(P, 'chill') || elHas(P, 'frz')), '出手帶冰的打中你沒發冷');
    delete EL_FOE.wolf; elOff(P); m.dead = 1;
    elTerrainAdd(mapId(), [[g[0] + 2, g[1] + 2]], '火'); const t1 = elTile(g[0] + 2, g[1] + 2);
    ok(t1.hot && t1.native && t1.f === 'fire', 'elTerrainAdd 的火 elTile 說不燙'); ok(!S.elg.some(q => q.k === K(g[0] + 2, g[1] + 2)), '天生的效果進了存檔');
    P.x = g[0] + 2; P.y = g[1] + 2; beat(1); ok(elHas(P, 'fire'), '站在天生的火上沒著火'); elOff(P);
    passTime(60, {}); ok(EL_NF === 0 && elTile(g[0] + 2, g[1] + 2).hot, '天生的火蔓延了或熄了');
    EL_TERR[mapId()] = []; elIndex(); ok(!elTile(g[0] + 2, g[1] + 2).hot, '拿掉天生的效果還燙');
    const t2 = elTile(wx, wy); ok(t2.water && !t2.walk && !t2.ice, 'elTile 水格說錯了 ' + JSON.stringify(t2));
    out.part5 = 'ok';

    /* ---------- 6. 存讀檔、換圖 ---------- */
    fresh(); g = grass(20, 45); P.x = g[0] - 3; P.y = g[1]; EL.SPREAD = 0;
    elHit(g[0], g[1], 'fire', { by: P }); elOn(P, 'oil'); const saved = serialize();
    S.elg = []; elIndex(); ok(loadState(saved), '讀不了檔'); ok(elCell(K(g[0], g[1])) && EL_NF === 1 && P.el.oil, '讀檔後地面效果或身上的狀態不見了');
    ok(LIGHTS.some(L => L.el), '讀檔後火不亮');
    exitGo(MAPS.wild.exits.find(e => e.to === 'fuzhao')); ok(mapId() === 'fuzhao' && !S.elg.length && EL_NF === 0, '換到腐骨沼還帶著灰窯原的火');
    // 腐骨沼：淺水踩進去變濕
    let sh = null; for (let k = 0; k < MW * MH && !sh; k++) { const x = k % MW, y = (k / MW) | 0; if (GR[k] === G.SHALLOW && passable(x, y) && !entAt(x, y)) { const L = DIRS.find(([a, c]) => passable(x - a, y - c) && GR[K(x - a, y - c)] !== G.SHALLOW && !entAt(x - a, y - c)); if (L) sh = [x, y, L]; } }
    ok(sh, '腐骨沼找不到淺水'); elOff(P); P.x = sh[0] - sh[2][0]; P.y = sh[1] - sh[2][1]; tryMove(sh[2][0], sh[2][1]); ok(P.x === sh[0] && elHas(P, 'wet'), '踩進淺水沒濕');
    // 雷打在水上：連著的水、4 格內泡在水裡的都感電
    const m2 = spawnFoe('bogcorpse' in FOE ? 'bogcorpse' : 'wolf', sh[0], sh[1]); m2.x = sh[0]; m2.y = sh[1]; P.x = sh[0] - sh[2][0] * 3; P.y = sh[1] - sh[2][1] * 3;
    let wk = null; for (const [a, c] of DIRS) if (GR[K(sh[0] + a, sh[1] + c)] === G.SHALLOW && !entAt(sh[0] + a, sh[1] + c)) wk = [sh[0] + a, sh[1] + c];
    const mh2 = m2.hp; res = elHit(wk[0], wk[1], 'thunder', { by: '天雷', pow: 5 }); ok(m2.hp < mh2 && elHas(m2, 'shock'), '雷打在水上，旁邊水裡的沒感電');
    m2.dead = 1; S.ents = S.ents.filter(e => e !== m2);
    exitGo(MAPS.fuzhao.exits.find(e => e.to === 'wild')); ok(mapId() === 'wild' && S.elg.length >= 1, '回灰窯原火的紀錄不見了');
    Object.assign(EL, EL0);
    out.part6 = 'ok';

    /* ---------- 7. 世界鐘開著掛一天：清單不長、身上的狀態清得掉 ---------- */
    fresh(); g = grass(20, 45); P.x = g[0] - 8; P.y = g[1]; window.LIVE_TEST = 1;
    EL.SPREAD = 0.2; elHit(g[0], g[1], 'fire', { by: '測試' }); elOn(P, 'wet');
    const n0 = []; for (let i = 0; i < 720; i++) { if (S.over) break; P.hp = maxHp(); P.sat = 100; P.fat = 0; lvTick(); if (i % 60 === 0) n0.push(S.elg.length); }
    out.live = n0; ok(EL_NF === 0, '掛一天火還在燒'); ok(!P.el, '掛一天身上還濕'); wait(3 * 1440); ok(!S.elg.length, '三天後清單沒清空：' + S.elg.length);
    Object.assign(EL, EL0); window.LIVE_TEST = 0;
    out.part7 = 'ok';
    return { fail, out };
  });
  console.log(JSON.stringify(r.out));
  for (const f of r.fail) { fails.push(f); console.log('FAIL ' + f); }

  /* ---------- 8. 實走：拿火把按 Y 點草、看它燒、下雨滅；狀態牌與 Y 格 ---------- */
  const g = await p.evaluate(() => {
    newGame(); closePanel(); SHL_TIME._force({ wx: 'clear', wind: 0 }); S.t = 30 * 1440 + 14 * 60; S.ents = S.ents.filter(e => e.k !== 'mon');
    let s = null; for (let r = 0; r < 40 && !s; r++) for (let y = 45 - r; y <= 45 + r && !s; y++) for (let x = 20 - r; x <= 20 + r; x++) { if (!inb(x, y) || x < 3 || y < 3) continue; const k = K(x, y); if (elBurnable(k) && !elTown(x, y) && passable(x, y) && !entAt(x, y) && passable(x - 1, y) && !OB[K(x - 1, y)] && DIRS.every(([a, c]) => elBurnable(K(x + a, y + c)))) { s = [x, y]; break; } }
    P.x = s[0] - 2; P.y = s[1]; P.face = [1, 0]; addItem('wood', 2); addItem('tinder', 2); UI.refresh(); return s;
  });
  await p.keyboard.press('ArrowRight'); await p.waitForTimeout(150);
  ok0(await p.evaluate(() => !document.querySelector('.sk[data-i="v"]')), '沒拿火把就有 Y 格');
  await p.evaluate(() => { useItem(invPick('wood')); UI.refresh(); });
  await p.waitForFunction(() => !!document.querySelector('.sk[data-i="v"]'));
  await p.keyboard.press('KeyY');
  await p.waitForFunction(() => EL_NF >= 1);
  for (let i = 0; i < 8; i++) { await p.keyboard.press('Space'); await p.waitForTimeout(60); }
  const burn = await p.evaluate(() => ({ nf: EL_NF, said: !!S.log.find(l => l.t.includes('火燒起來了')) }));
  ok0(burn.nf >= 1 && burn.said, '按 Y 點草沒燒起來或沒說一句 ' + JSON.stringify(burn));
  await p.evaluate(() => SHL_TIME._force({ wx: 'rain', wind: 0 }));
  for (let i = 0; i < 8; i++) { await p.keyboard.press('Space'); await p.waitForTimeout(60); }
  const after = await p.evaluate(() => ({ nf: EL_NF, ash: S.elg.filter(c => c.f === 'ash').length, wet: elHas(P, 'wet'), tag: !!document.querySelector('[data-tip="el:wet"]') }));
  ok0(after.nf === 0 && after.ash >= 1, '下雨沒把火澆熄 ' + JSON.stringify(after));
  ok0(after.wet && after.tag, '淋雨沒變濕或沒有濕的狀態牌 ' + JSON.stringify(after));
  // 著火時 Y 格變打滾，點下去會花一手
  await p.evaluate(() => { SHL_TIME._force({ wx: 'clear', wind: 0 }); elOff(P); elOn(P, 'fire'); UI.refresh(); });
  await p.waitForFunction(() => { const b = document.querySelector('.sk[data-i="v"]'); return b && b.getAttribute('aria-label').includes('打滾'); });
  const t0 = await p.evaluate(() => S.t); await p.click('.sk[data-i="v"]'); await p.waitForFunction((t) => S.t > t, t0);
  ok0(await p.evaluate(() => S.log.slice(-3).some(l => l.t.includes('打滾'))), '點打滾沒反應');
  if (errs.length) { console.log(errs.join('\n')); fails.push('頁面錯誤'); }
  function ok0(c, m) { if (!c) { fails.push(m); console.log('FAIL ' + m); } }
  console.log(fails.length ? `elem：${fails.length} 項沒過` : 'elem：全部通過');
  await b.close(); process.exit(fails.length ? 1 : 0);
})();
