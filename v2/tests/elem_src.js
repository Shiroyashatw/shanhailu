// V2-4D 元素的來源與各區：四張符的兩種用法、油罐、水囊、火矢、冰魄；怪的強弱表（每個代號存在、怕的 ×1.5、不吃的沒狀態、帶元素出手的真的帶）與提示框的圖示；
// 單狐冰湖化洞、冰釣、天亮凍回；炎州地火口壓熄走過去、燒回來；瘴澤沼氣炸開、瘴氣淡一天、三天後再冒；鎮上起火大人提水來潑（不是孩子）、官差問話；
// 請符、畫符、做油罐；存讀檔。最後照玩家的方式實走：窯神廟買火符 → 出鎮對草用 → 對小溪用冰符走過去 → 瘴澤引爆沼氣炸一隻瘴蟾。用法：node v2/tests/elem_src.js
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
const SHOT = process.env.SHOTS || '';   // 有設就把實走的截圖存到這個資料夾
(async () => {
  const b = await chromium.launch(), fails = [];
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.NO_TUT = 1; window.ACT_FAST = true; });
  const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + (e.stack || e.message).split('\n').slice(0, 3).join(' ')));
  p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text().slice(0, 300)); });
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && P && typeof exUse === 'function');
  const ok0 = (c, m) => { if (!c) { fails.push(m); console.log('FAIL ' + m); } };

  const r = await p.evaluate(() => {
    const SP0 = EL.SPREAD, fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); return c; };
    const beat = (n) => { for (let i = 0; i < (n || 1); i++) combatBeat(); };
    const full = () => { P.hp = maxHp(); P.sat = 100; P.fat = 0; P.cold = 0; };
    const fresh = () => {
      newGame(); closePanel(); SHL_TIME._force({ wx: 'clear', wind: 0 }); SHL_TIME.weatherHere = () => 'clear';
      S.t = 30 * 1440 + 10 * 60; S.ents = S.ents.filter(e => e.k !== 'mon'); full(); EX_PICK = null; EL.SPREAD = 0;   // 不讓火亂竄：每一步看得準
    };
    const wait = (m) => { for (let t = 0; t < m && !S.over; t += 60) { full(); passTime(Math.min(60, m - t), { safe: 1 }); } };
    const lastLog = (n) => S.log.slice(-(n || 3)).map(l => l.t).join('｜');
    // 選方向：exUse 進入選方向後，照按方向鍵的路走
    const throwDir = (id, d) => { exUse(id); if (EX_PICK) exPickGo(d); };
    const grass = (cx, cy, far) => { for (let r = 0; r < 40; r++) for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) { if (!inb(x, y) || x < 6 || y < 6 || x > MW - 7 || y > MH - 7) continue; const k = K(x, y); if (elBurnable(k) && !elTown(x, y) && passable(x, y) && !entAt(x, y) && [1, 2, 3, 4].every(i => passable(x - i, y) && !entAt(x - i, y) && !OB[K(x - i, y)]) && DIRS.every(([a, c]) => elBurnable(K(x + a, y + c)))) return [x, y]; } return null; };

    /* ---------- 1. 怪的強弱表 ---------- */
    fresh();
    out.table = EX_FOE_TABLE.map(([m, w, im, a]) => `${m}(${FOE[m] ? FOE[m].name : '？'})${w.length ? ' 怕' + w.join('') : ''}${im.length ? ' 不吃' + im.join('') : ''}${a ? ' 帶' + a : ''}`);
    ok(EX_FOE_TABLE.every(r => FOE[r[0]]), '表上有不存在的怪：' + EX_FOE_TABLE.filter(r => !FOE[r[0]]).map(r => r[0]));
    ok(EX_FOE_TABLE.every(r => EL_FOE[r[0]]), '表上的怪沒登記進 EL_FOE');
    let g = grass(20, 45); P.x = g[0]; P.y = g[1];
    const z = spawnFoe('zz_puppet', g[0] + 3, g[1]); elOn(z, 'fire', '測試'); let h0 = z.hp; beat(1); ok(h0 - z.hp === Math.round(EL.FIRE.dmg * EL.WEAK), `怕火的屍傀每拍應掉 ${Math.round(EL.FIRE.dmg * EL.WEAK)}，掉了 ${h0 - z.hp}`); elOff(z); z.dead = 1;
    const t = spawnFoe('zz_toad', g[0] + 3, g[1]); ok(elOn(t, 'wet') === '' && !t.el, '瘴蟾不吃濕卻濕了'); h0 = t.hp; elOn(t, 'shock', '測試', { pow: 6 }); ok(h0 - t.hp === 9, `瘴蟾怕雷應掉 9，掉了 ${h0 - t.hp}`); elOff(t); t.dead = 1;
    const w = spawnFoe('dh_wolf', g[0] + 3, g[1]); ok(elOn(w, 'ice') === '' && !w.el, '雪狼不吃冰卻發冷'); w.dead = 1;
    const rat = spawnFoe('yzu_rat', g[0] + 3, g[1]); ok(elOn(rat, 'fire') === '' && !rat.el, '火鼠不吃火卻著火'); rat.dead = 1;
    // 帶元素出手：畢方打中你，你著火
    const bf = spawnFoe('yzu_bifang', P.x + 1, P.y); bf.aw = 1; let hit = false;
    for (let i = 0; i < 40 && !hit; i++) { const hp = P.hp; bf.charged = 0; bf.pi = FOE.yzu_bifang.pat.indexOf('atk'); foeAct(bf); hit = P.hp < hp; if (!hit) elOff(P); full(); }
    ok(hit && elHas(P, 'fire'), '畢方打中你沒著火'); elOff(P); bf.dead = 1;
    // 提示框：登記的怪兩排小圖示，沒登記的沒有
    const pu = spawnFoe('zz_puppet', P.x + 2, P.y); const tip = tipText(pu.x, pu.y); ok(/怕/.test(tip) && /alt="火"/.test(tip) && !/不吃/.test(tip), '屍傀的提示框沒有「怕火」：' + tip.slice(0, 200));
    const tw = spawnFoe('dh_wolf', P.x + 3, P.y); const tip2 = tipText(tw.x, tw.y); ok(/不吃/.test(tip2) && /alt="冰"/.test(tip2), '雪狼的提示框沒有「不吃冰」');
    const pl = spawnFoe('wolf', P.x + 4, P.y); ok(!/怕|不吃/.test(tipText(pl.x, pl.y)), '沒登記的灰髯狼也有圖示');
    out.part1 = 'ok';

    /* ---------- 2. 四張符：戰鬥中對敵人、戰鬥外選方向 ---------- */
    fresh(); g = grass(20, 45); P.x = g[0] - 3; P.y = g[1];
    for (const id of ['ex_fu_fire', 'ex_fu_ice', 'ex_fu_water', 'ex_fu_thunder']) addItem(id, 3);
    ok(S.log.filter(l => l.t.startsWith('元素符：')).length === 1, '第一次拿到元素符的提示應只說一句');
    const f1 = spawnFoe('wolf', P.x + 2, P.y); f1.aw = 1; f1.hp = f1.mhp = 99;
    useFu(invPick('ex_fu_fire')); ok(elHas(f1, 'fire'), '戰鬥中火符沒讓敵人著火 ' + lastLog());
    f1.x = P.x + 2; f1.y = P.y; useFu(invPick('ex_fu_water')); ok(!elHas(f1, 'fire') && elHas(f1, 'wet'), '戰鬥中水符沒澆濕、滅火');
    f1.x = P.x + 2; f1.y = P.y; useFu(invPick('ex_fu_ice')); ok(elHas(f1, 'frz'), '濕的敵人挨冰符沒凍住');
    f1.x = P.x + 2; f1.y = P.y; elOff(f1); elOn(f1, 'wet'); h0 = f1.hp; useFu(invPick('ex_fu_thunder')); ok(elHas(f1, 'shock') && h0 - f1.hp >= Math.round(EL.ZAP * EL.WET_ZAP), `濕的敵人挨雷符應掉 ${Math.round(EL.ZAP * EL.WET_ZAP)}，掉了 ${h0 - f1.hp}`);
    ok(countItem('ex_fu_fire') === 2 && countItem('ex_fu_thunder') === 2, '用掉的符沒扣');
    // 狼的血在開頭調高：四張符加雷符剛好會打死牠
    // 技能列：符拖上去按 1 也一樣（只有一個敵人：不用瞄準）
    f1.x = P.x + 2; f1.y = P.y; elOff(f1); P.bar = ['ex_fu_fire']; ok(useSlot(0) === 'done' && elHas(f1, 'fire'), '技能列上的火符沒打到敵人');
    f1.dead = 1; elOff(P);
    // 戰鬥外：火符往右丟，點著三格內第一格草（換一局：剛才打狼的火燒過這片草）
    fresh(); g = grass(20, 45); addItem('ex_fu_fire', 3); addItem('ex_fu_water', 2); P.x = g[0] - 2; P.y = g[1]; let n0 = countItem('ex_fu_fire');
    exUse('ex_fu_fire'); ok(EX_PICK && EX_PICK.n === '火符', '戰鬥外用火符沒進入選方向'); ok(/方向/.test(hintText()), '選方向時提示列沒說');
    exPickGo([1, 0]); ok(EL_NF >= 1 && (elCell(K(g[0] + 1, g[1])) || {}).f === 'fire' && !elHas(P, 'fire'), '火符沒點著三格外的草（或點著了自己腳邊） ' + lastLog());
    ok(countItem('ex_fu_fire') === n0 - 1, '火符點草沒扣');
    // 丟不過去（面前是牆）、三格內沒東西：不吞符
    let wl = null; for (let k = 0; k < MW * MH && !wl; k++) { const x = k % MW, y = (k / MW) | 0; if (x > 2 && OB[k] === O.WALL_H && passable(x, y + 1) && !entAt(x, y + 1)) wl = [x, y + 1]; }
    P.x = wl[0]; P.y = wl[1]; n0 = countItem('ex_fu_fire'); throwDir('ex_fu_fire', [0, -1]); ok(countItem('ex_fu_fire') === n0 && /丟不過去/.test(lastLog(1)), '面前是牆還把符丟了 ' + lastLog(1));
    throwDir('ex_fu_water', [0, 1]); ok(countItem('ex_fu_water') === 2 && /沒有/.test(lastLog(1)), '三格內沒有火還用掉了水符 ' + lastLog(1));
    out.part2 = 'ok';

    /* ---------- 3. 冰符搭冰橋走過河；水符澆熄火；雷符打水面 ---------- */
    fresh(); addItem('ex_fu_ice', 2); addItem('ex_fu_water', 1); addItem('ex_fu_thunder', 1);
    let rv = null; for (let y = 10; y < MH - 10 && !rv; y++) { const xs = []; for (let x = 10; x < 60; x++) if (GR[K(x, y)] === G.WATER) xs.push(x); if (xs.length === 3 && xs[2] - xs[0] === 2 && passable(xs[2] + 1, y) && passable(xs[0] - 1, y) && !entAt(xs[2] + 1, y) && !OB[K(xs[2] + 1, y)]) rv = [xs[0], xs[2], y]; }
    ok(rv, '灰窯原找不到三格寬的河'); out.river = rv;
    P.x = rv[1] + 1; P.y = rv[2]; throwDir('ex_fu_ice', [-1, 0]);
    ok([0, 1, 2].every(i => (elCell(K(rv[0] + i, rv[2])) || {}).f === 'ice'), '冰符沒把三格寬的河凍成一道橋 ' + lastLog());
    for (let i = 0; i < 4; i++) tryMove(-1, 0); ok(P.x === rv[0] - 1, '冰橋走不過去，停在 ' + P.x);
    // 水符：澆熄面前的火
    g = grass(20, 45); P.x = g[0] - 2; P.y = g[1]; elHit(g[0], g[1], 'fire'); ok(EL_NF === 1, '點不著測試用的火');
    throwDir('ex_fu_water', [1, 0]); ok(EL_NF === 0, '水符沒澆熄兩格外的火 ' + lastLog());
    // 雷符：打水面，旁邊水裡的感電
    const fz = spawnFoe('wolf', rv[0], rv[2] - 1); P.x = rv[1] + 1; P.y = rv[2] - 1; elOff(P);
    const wc = []; for (let i = 0; i < 3; i++) if (!elCell(K(rv[0] + i, rv[2] - 1))) wc.push(i);
    out.thunderRow = wc; fz.x = rv[0]; GR[K(rv[0], rv[2] - 1)] = G.SHALLOW;   // 讓狼泡在淺水裡（河本身是深水，站不了）
    h0 = fz.hp; fz.aw = 0; fz.st = 's'; throwDir('ex_fu_thunder', [-1, 0]); ok(elHas(fz, 'shock') || fz.hp < h0, '雷符打水面，泡在水裡的狼沒感電 ' + lastLog());
    fz.dead = 1;
    out.part3 = 'ok';

    /* ---------- 4. 油罐、水囊、冰魄、火矢 ---------- */
    fresh(); g = grass(20, 45); P.x = g[0] - 4; P.y = g[1];
    addItem('ex_oil', 2); ok(S.log.some(l => l.t.startsWith('油罐：')), '第一次拿到油罐沒說一句');
    throwDir('ex_oil', [1, 0]); const oc = elCell(K(g[0] - 1, g[1])); ok(oc && oc.f === 'oil' && S.elg.filter(c => c.f === 'oil').length >= 3, '油罐沒在三格外鋪一片油 ' + lastLog());
    ok(countItem('ex_oil') === 1, '丟了油罐沒扣');
    elHit(g[0] - 1, g[1], 'fire'); const of = elCell(K(g[0] - 1, g[1])); ok(of && of.f === 'fire' && of.o, '油碰火沒燒得久');
    // 水囊：著火時潑自己；潑面前；空了要回水邊
    elOff(P); fmS().skin = 2; const NW0 = fmNearWater; fmNearWater = () => false;   // 不在水邊（水邊會自己裝滿）
    addItem('waterskin', 1); elOn(P, 'fire'); useItem(invPick('waterskin'));
    ok(!elHas(P, 'fire') && elHas(P, 'wet') && fmS().skin === 1, '水囊潑自己沒滅火 ' + lastLog());
    elOff(P); P.x = of.k % MW - 2; P.y = g[1]; ok(EL_NF >= 1, '前面沒火'); const fc = exRay([1, 0], EX.SKIN).cells.find(c => (elCell(c.k) || {}).f === 'fire'); ok(fc, '水囊兩格內沒有火（測試擺錯）'); throwDir('waterskin', [1, 0]); ok((elCell(fc.k) || {}).f !== 'fire', '水囊沒潑熄面前的火 ' + lastLog());
    ok(fmS().skin === 0, '潑了一次水囊沒少'); exUse('waterskin'); ok(/空了/.test(lastLog(1)), '水囊空了沒說'); fmNearWater = NW0;
    // 冰魄：丟出去一片結冰
    addItem('ex_po', 1); ok(S.log.some(l => l.t.startsWith('冰魄：')), '第一次拿到冰魄沒說一句');
    const rv2 = (() => { for (let y = 10; y < MH - 10; y++) for (let x = 10; x < 60; x++) if (GR[K(x, y)] === G.WATER && passable(x + 2, y) && GR[K(x + 1, y)] === G.WATER && !entAt(x + 2, y) && !OB[K(x + 2, y)]) return [x, y]; })();
    P.x = rv2[0] + 2; P.y = rv2[1]; throwDir('ex_po', [-1, 0]); out.po = S.elg.filter(c => c.f === 'ice').length;
    ok(out.po >= 3, '冰魄沒結一片冰 ' + out.po + lastLog());
    // 火矢：拿弓、有油罐；有敵人射最近的
    fresh(); g = grass(20, 45); P.x = g[0] - 4; P.y = g[1]; addItem('bow', 1); equip('bow'); P.attr = P.attr || {};
    out.bow = [isBow(), weaponType()];
    if (!isBow()) { const bw = Object.keys(ITEMS).find(k => ITEMS[k].wtype === 'gong' && !ITEMS[k].req); addItem(bw, 1); equip(bw); }
    ok(isBow(), '拿不起弓');
    ok(!exArrowOn(), '沒有油罐就有火矢格'); addItem('ex_oil', 1); renderSkillBar(); ok(exArrowOn() && document.querySelector('.sk[data-i="exa"]'), '拿弓又有油罐卻沒有火矢格');
    const fa = spawnFoe('wolf', P.x + 4, P.y); fa.aw = 1; const fh = fa.hp; exArrowUse();
    ok(elHas(fa, 'fire') || fa.hp < fh, '火矢射中的敵人沒著火 ' + lastLog()); ok(countItem('ex_oil') === 0 && P.exArrow === EX.ARROWS - 1, '一個油罐應蘸 3 枝、用掉 1 枝 ' + P.exArrow);
    fa.dead = 1; elOff(fa); exArrowUse(); ok(EX_PICK && EX_PICK.n === '火矢', '沒有敵人時火矢沒進入選方向'); exPickGo([1, 0]); ok(EL_NF >= 1, '火矢沒點著那一格的草 ' + lastLog());
    out.part4 = 'ok';

    /* ---------- 5. 請符、畫符、做油罐、市集與單狐的貨 ---------- */
    fresh(); P.gold = 200;
    ok(['ex_fu_fire', 'ex_fu_ice', 'ex_fu_water', 'ex_fu_thunder'].every(id => FU_SHOP.some(r => r[0] === id && r[1] === 12)), '窯神廟沒有四張元素符（12 兩）');
    ok(buyFu('ex_fu_ice') === '' && countItem('ex_fu_ice') === 1 && fuLeft('ex_fu_ice') === 1, '請冰符不對');
    restock(); ok(S.shops.hy_market.some(r => r.id === 'ex_oil'), '市集沒賣油罐'); ok(S.shops.dh_star && S.shops.dh_star.some(r => r.id === 'ex_po'), '單狐天星貨攤沒賣冰魄');
    learned().push('r_ex_fu_fire'); addItem('huangzhi', 1); addItem('zhusha', 2); addItem('veg_oil', 1); addItem('ink', 1);
    let c = craftNew('fu', 'hy_shrine'); craftFill(c, 'r_ex_fu_fire'); let pln = craftPlan(c); out.fuPlan = [pln.out, pln.why];
    ok(pln.out === 'ex_fu_fire' && !pln.why.length, '照符譜畫不出火符 ' + JSON.stringify(out.fuPlan));
    addItem('se_jar', 1); addItem('veg_oil', 1); c = craftNew('yao', 'hy_apoth'); craftFill(c, 'r_ex_oil'); pln = craftPlan(c); out.oilPlan = [pln.out, pln.why];
    ok(pln.out === 'ex_oil', '陶罐加油做不出油罐 ' + JSON.stringify(out.oilPlan));
    out.part5 = 'ok';

    /* ---------- 6. 單狐：冰湖天生的冰，火打上去化出冰窟窿；冰釣；天亮凍回 ---------- */
    fresh(); gotoMap('danhu', 56, 78); full(); S.ents = S.ents.filter(e => e.k !== 'mon');
    let ic = null; for (let k = 0; k < MW * MH && !ic; k++) { const x = k % MW, y = (k / MW) | 0; if (GR[k] === G.DH_ICE && !OB[k] && GR[K(x + 2, y)] === G.DH_ICE && !OB[K(x + 2, y)] && GR[K(x + 1, y)] === G.DH_ICE && !OB[K(x + 1, y)] && !entAt(x, y) && !entAt(x + 1, y) && !entAt(x + 2, y)) ic = [x, y]; }
    ok(elTile(ic[0], ic[1]).ice && elTile(ic[0], ic[1]).native, '冰湖沒登記成天生的冰');
    P.x = ic[0]; P.y = ic[1]; addItem('ex_fu_fire', 1); throwDir('ex_fu_fire', [1, 0]);
    const hk = K(ic[0] + 1, ic[1]); ok(dhBroken(hk), '火符打在冰湖上沒化出窟窿 ' + lastLog()); ok(!passable(ic[0] + 1, ic[1]), '冰窟窿走得過去');
    ok(S.log.some(l => /窟窿/.test(l.t) && /釣竿/.test(l.t)), '化出窟窿沒說可以釣');
    addItem('rod_bamboo', 1); window.FISH_FORCE = { bite: 1, id: 'dh_zun' }; const z0 = countItem('dh_zun');
    tryMove(1, 0); if (typeof ACT !== 'undefined' && ACT && ACT.done) { const d = ACT.done; ACT = null; d(); }
    out.fish = [countItem('dh_zun') - z0, lastLog(2)]; ok(countItem('dh_zun') > z0, '冰窟窿釣不到魚 ' + out.fish); window.FISH_FORCE = null;
    S.t = (Math.floor((S.t - 360) / 1440) + 1) * 1440 + 361; passTime(2, {}); ok(!dhBroken(hk), '冰窟窿天亮沒凍回去');
    out.part6 = 'ok';

    /* ---------- 7. 炎州：地火口壓熄、走過去拿火山玻璃、兩小時後燒回來；畢方的地火、熔岩 ---------- */
    fresh(); gotoMap('yanzhou', 56, 1); full(); S.ents = S.ents.filter(e => e.k !== 'mon'); S.yzu.heat = 0;
    ok(elTile(49, 62).hot && elTile(49, 63).hot && elTile(49, 62).native, '地火口不是天生的火');
    ok(OB[K(49, 64)] === O.GN_YZU_OBS && NODE_AT[K(49, 64)], '地火口裡沒有火山玻璃');
    P.x = 49; P.y = 60; addItem('ex_fu_ice', 1); addItem('ex_fu_water', 1);
    throwDir('ex_fu_ice', [0, 1]); ok(!elTile(49, 62).hot && elTile(49, 63).hot && S.yzu.exOff[K(49, 62)], '冰符沒壓熄第一格地火 ' + lastLog());
    tryMove(0, 1); tryMove(0, 1); ok(P.x === 49 && P.y === 62 && !elHas(P, 'fire'), '走進壓熄的地火口著火了或沒走到');
    throwDir('ex_fu_water', [0, 1]); ok(!elTile(49, 63).hot, '水符沒壓熄第二格地火');
    tryMove(0, 1); beat(1); ok(P.y === 63 && !elHas(P, 'fire'), '走第二格著火了');
    out.obs = [OB[K(49, 64)] === O.GN_YZU_OBS, canGather(K(49, 64))];
    const save1 = serialize(); ok(loadState(save1) && !elTile(49, 63).hot, '讀檔後壓熄的地火又燒起來了');
    P.x = 49; P.y = 60; wait(125); ok(elTile(49, 62).hot && elTile(49, 63).hot && !Object.keys(S.yzu.exOff).length, '兩小時後地火沒燒回來');
    // 畢方留下的地火：冰、水直接熄（現成的熄火時刻）；熔岩壓不熄
    let fk = null; for (let k = 0; k < MW * MH && !fk; k++) { const x = k % MW, y = (k / MW) | 0; if (y > 50 && y < 60 && !OB[k] && !ROAD[k] && BIN[k] < 0 && passable(x, y) && passable(x - 2, y) && !OB[K(x - 1, y)] && !OB[K(x - 2, y)] && passable(x - 1, y)) fk = k; }
    S.yzu.fl[fk] = S.t + 20; OB[fk] = O.YZU_FLAME; P.x = fk % MW - 2; P.y = (fk / MW) | 0; addItem('ex_fu_water', 1); throwDir('ex_fu_water', [1, 0]);
    ok(!S.yzu.fl[fk] && OB[fk] !== O.YZU_FLAME, '水符沒熄掉畢方的地火 ' + lastLog());
    const lv = (() => { const x = 30, c = yzuCy(x); return [x, c - 3]; })(); P.x = lv[0]; P.y = lv[1]; addItem('ex_fu_water', 1); const nw = countItem('ex_fu_water');
    throwDir('ex_fu_water', [0, 1]); ok(countItem('ex_fu_water') === nw && /熔岩壓不熄/.test(lastLog(1)), '熔岩應壓不熄（不扣符） ' + lastLog(1));
    out.part7 = 'ok';

    /* ---------- 8. 瘴澤：沼氣炸開、瘴氣淡一天、三天後再冒；炸到怪 ---------- */
    fresh(); gotoMap('zhangze', 56, 1); full(); S.ents = S.ents.filter(e => e.k !== 'mon');
    ok(EX_GAS_AT && EX_GAS_AT.length >= 3 && EX_GAS_AT.length <= 6, '沼氣處數不對 ' + (EX_GAS_AT || []).length);
    ok(EX_GAS_AT.every(([x, y]) => OB[K(x, y)] === O.EX_GAS && zzMiasma(x, y) === 2), '沼氣沒放在瘴氣最濃的地方');
    const [gx, gy] = EX_GAS_AT[0], lv0 = miasmaAt(gx, gy);
    const td = spawnFoe('zz_toad', gx + 1, gy); td.hp = td.mhp; const th = td.hp;
    P.x = gx - 3; P.y = gy; while (!passable(P.x, P.y) || entAt(P.x, P.y)) P.y++;
    elHit(gx, gy, 'fire', { by: P });
    ok(OB[K(gx, gy)] !== O.EX_GAS && exGasT()[0] === S.t, '火打到沼氣沒炸');
    ok(td.hp <= th - EX.GAS_DMG || td.dead, `沼氣炸開旁邊的瘴蟾應掉 ${EX.GAS_DMG}，${th}→${td.hp}`);
    ok(miasmaAt(gx, gy) === lv0 - 1, `炸過的那片瘴氣沒淡 ${lv0}→${miasmaAt(gx, gy)}`);
    const sv = serialize(); ok(loadState(sv) && exGasT()[0] >= 0 && OB[K(gx, gy)] !== O.EX_GAS, '讀檔後炸過的沼氣又冒出來了');
    P.x = 56; P.y = 12; wait(1450); ok(miasmaAt(gx, gy) === lv0, '一天後瘴氣沒回來');
    ok(OB[K(gx, gy)] !== O.EX_GAS, '不到三天沼氣就冒出來了'); wait(2 * 1440); exGasSync(); ok(OB[K(gx, gy)] === O.EX_GAS, '三天後沼氣沒再冒出來');
    // 燒著的人碰到沼氣也炸；火矢從遠處點
    const [hx, hy] = EX_GAS_AT[1]; P.x = hx; P.y = hy; elOn(P, 'fire'); mapTick({}); ok(OB[K(hx, hy)] !== O.EX_GAS, '著火的人踩上沼氣沒炸'); elOff(P); full();
    out.part8 = 'ok';

    /* ---------- 9. 鎮上起火：附近的大人提水來潑（不是孩子）；官差過來問話 ---------- */
    fresh(); S.t = 30 * 1440 + 11 * 60;
    let tg = null; for (let y = TOWN[1]; y <= TOWN[3] && !tg; y++) for (let x = TOWN[0]; x <= TOWN[2]; x++) { const k = K(x, y); if (inTown(x, y) && elBurnable(k) && passable(x, y) && !entAt(x, y) && BIN[k] < 0 && passable(x - 1, y) && passable(x + 1, y) && passable(x, y + 1)) { tg = [x, y]; break; } }
    ok(tg, '鎮上找不到能燒的地');
    const kid = S.ents.find(e => childIs(e) && !e.dead), adult = S.ents.find(e => e.k === 'npc' && childOk(e) && !DEF[e.def].guard && !DEF[e.def].shop && !e.dead && e.st !== 's');
    for (const e of S.ents) if (e !== kid && e !== adult && e.k === 'npc' && Math.abs(e.x - tg[0]) + Math.abs(e.y - tg[1]) <= 12) { e.x = 2; e.y = 2; }
    kid.x = tg[0] + 1; kid.y = tg[1]; kid._path = null; adult.x = tg[0] + 4; adult.y = tg[1]; adult._path = null; adult.st = 'n'; P.x = tg[0]; P.y = tg[1] + 3;
    elHit(tg[0], tg[1], 'fire', { by: '測試' }); ok(EL_NF === 1, '鎮上點不著');
    elCell(K(tg[0], tg[1])).u = S.t + 60;   // 拉長到一小時：證明是人潑熄的，不是自己燒完
    mapTick({}); ok([...EX_DOUSER.values()].includes(adult.id) && ![...EX_DOUSER.values()].includes(kid.id), '派去潑水的不是大人 ' + JSON.stringify([...EX_DOUSER]));
    let doused = false; for (let i = 0; i < 20 && !doused; i++) { passTime(2, {}); doused = !EL_NF; } out.douseT = S.t;
    out.douser = [adult.x - tg[0], adult.y - tg[1]]; ok(doused && Math.abs(adult.x - tg[0]) + Math.abs(adult.y - tg[1]) <= 1, '大人沒來潑熄鎮上的火 ' + out.douser); ok(!kid.el, '孩子被派去潑水或濕了');
    out.douse = SAYS.map(s => s.all || '').filter(Boolean).slice(-3);
    // 官差：看見你放的火過來問話
    const gd = S.ents.find(e => e.k === 'npc' && DEF[e.def].guard && !e.dead); gd.st = 'n'; gd.x = tg[0] + 3; gd.y = tg[1] + 2; gd._path = null; P.x = tg[0] - 1; P.y = tg[1];
    const tg2 = [tg[0], tg[1] + 1]; lawSt().pend = null; addItem('ex_fu_fire', 1); throwDir('ex_fu_fire', [1, 0]);
    out.law = { pend: lawSt().pend, w: lawSt().w, karma: P.karma, log: lastLog(4) };
    ok(lawSt().pend || lawSt().charges.length || P.wanted > 0, '官差看見你放火沒記 ' + JSON.stringify(out.law));
    for (let i = 0; i < 12 && !S.arrest; i++) passTime(2, {});
    ok(S.arrest === gd.id, '官差沒過來問話');
    out.part9 = 'ok';
    EL.SPREAD = SP0;
    return { fail, out };
  });
  console.log(JSON.stringify(r.out).slice(0, 9000));
  for (const f of r.fail) { fails.push(f); console.log('FAIL ' + f); }

  /* ---------- 10. 實走：窯神廟請符 → 出鎮對草用火符 → 冰符凍住小溪走過去 → 瘴澤引爆沼氣 → 滑鼠看瘴蟾的強弱 → 炎州冰符壓熄地火口走進去 ---------- */
  const shot = async (f) => { if (SHOT) await p.screenshot({ path: require('path').join(SHOT, f) }); };
  const closeAll = async () => { for (let i = 0; i < 5 && await p.evaluate(() => !!PANEL); i++) { await p.keyboard.press('Escape'); await p.waitForTimeout(150); } };
  await p.evaluate(() => { newGame(); closePanel(); });   // 重新開一局：上一段的盤查面板還開著
  await closeAll();
  await p.evaluate(() => { SHL_TIME._force({ wx: 'clear', wind: 0 }); SHL_TIME.weatherHere = () => 'clear'; S.t = 30 * 1440 + 10 * 60; const pr = S.ents.find(e => e.def === 'np_yabo'); pr._path = null; pr.st = 'n'; P.x = pr.x; P.y = pr.y + 1; P.gold = 100; UI.refresh(); });
  await p.keyboard.press('ArrowUp'); await p.waitForTimeout(400);
  await p.keyboard.press('Digit2'); await p.waitForFunction(() => !!PANEL && !!document.querySelector('#panel [data-arg="ex_fu_fire"]'));
  for (const [id, n] of [['ex_fu_fire', 2], ['ex_fu_ice', 2]]) {
    await p.click(`#panel [data-act="pick"][data-arg="${id}"]`); await p.waitForTimeout(120);
    for (let i = 1; i <= n; i++) { await p.click('#panel [data-act="buy"]'); await p.waitForFunction(([id, i]) => countItem(id) === i, [id, i]); }
  }
  await p.click('#panel [data-act="pick"][data-arg="ex_fu_fire"]'); await p.hover('#panel [data-act="pick"][data-arg="ex_fu_fire"]'); await p.waitForTimeout(300);
  ok0(await p.evaluate(() => P.gold === 100 - 48 && fuLeft('ex_fu_fire') === 0), '窯神廟請符：錢或今天剩的張數不對');
  await shot('4D1shop.png');
  const useInv = async (id, key) => {
    await closeAll(); await p.keyboard.press('KeyI'); await p.waitForFunction(() => !!PANEL);
    await p.click(`#panel [data-act="sel"][data-arg^="${id}"]`); await p.waitForTimeout(120);
    await p.click('#panel [data-act="use"]'); await p.waitForFunction(() => !PANEL && EX_PICK);
    await p.waitForTimeout(250); if (key) await p.keyboard.press(key);
  };
  const step = async (d) => { const o = await p.evaluate(() => [P.x, P.y]); await p.keyboard.press(d); await p.waitForFunction((o) => P.x !== o[0] || P.y !== o[1], o, { timeout: 3000 }).catch(() => {}); await p.waitForTimeout(200); };
  // 火符：對三格外的草
  const fg = await p.evaluate(() => { for (let r = 0; r < 40; r++) for (let y = 45 - r; y <= 45 + r; y++) for (let x = 20 - r; x <= 20 + r; x++) { if (!inb(x, y) || x < 6 || y < 6 || elTown(x, y)) continue; if ([-2, -1, 0, 1, 2, 3].every(i => [-2, -1, 0, 1].every(j => !OB[K(x + i, y + j)] && elBurnable(K(x + i, y + j)) && !entAt(x + i, y + j)))) { P.x = x - 2; P.y = y; S.ents = S.ents.filter(e => e.k !== 'mon'); UI.refresh(); return [x, y]; } } });
  await useInv('ex_fu_fire', null); ok0(await p.waitForFunction(() => /方向/.test($('hintbar').textContent), null, { timeout: 3000 }).then(() => true, () => false), '選方向時提示列沒說');
  await p.keyboard.press('ArrowRight'); await p.waitForFunction(() => EL_NF >= 1);
  ok0(await p.evaluate((g) => (elCell(K(g[0] + 1, g[1])) || {}).f === 'fire' && !elHas(P, 'fire'), fg), '火符沒點著三格外的草');
  for (let i = 0; i < 2; i++) { await p.keyboard.press('Space'); await p.waitForTimeout(200); }
  await shot('4D2grass.png');
  // 冰符：凍住小溪走過去
  const rv = await p.evaluate(() => { for (let y = 10; y < MH - 10; y++) { const xs = []; for (let x = 10; x < 60; x++) if (GR[K(x, y)] === G.WATER) xs.push(x); if (xs.length === 3 && xs[2] - xs[0] === 2 && passable(xs[2] + 1, y) && passable(xs[0] - 1, y) && !OB[K(xs[2] + 1, y)] && !OB[K(xs[0] - 1, y)] && !entAt(xs[2] + 1, y)) { P.x = xs[2] + 1; P.y = y; P.sat = 100; P.hp = maxHp(); UI.refresh(); return [xs[0], y]; } } });
  await useInv('ex_fu_ice', 'ArrowLeft'); await p.waitForFunction(() => S.elg.filter(c => c.f === 'ice').length >= 3); await p.waitForTimeout(500);
  await step('ArrowLeft'); await step('ArrowLeft'); await p.waitForTimeout(300); await shot('4D3icebridge.png');
  await step('ArrowLeft'); await step('ArrowLeft');
  ok0(await p.evaluate((rv) => P.x === rv[0] - 1 && !elHas(P, 'wet'), rv), '冰符凍住的小溪沒走過去');
  // 瘴澤：火符點沼氣，炸到後面睡著的瘴蟾
  const gz = await p.evaluate(() => {
    gotoMap('zhangze', 56, 1); S.ents = S.ents.filter(e => e.k !== 'mon'); P.sat = 100; P.hp = maxHp();
    for (const [gx, gy] of EX_GAS_AT) { if (![1, 2, 3].every(i => passable(gx - i, gy) && !OB[K(gx - i, gy)])) continue; if (!passable(gx + 2, gy) || entAt(gx + 2, gy)) continue;
      P.x = gx - 3; P.y = gy; const t = spawnFoe('zz_toad', gx + 2, gy); t.st = 's'; t.aw = 0; UI.refresh(); return [gx, gy, t.hp, miasmaAt(gx, gy)]; }
  });
  ok0(gz, '找不到能走到的沼氣');
  await useInv('ex_fu_fire', 'ArrowRight'); await p.waitForFunction(() => EX_FX.some(f => f.k === 'boom')); await p.waitForTimeout(250);
  await shot('4D4gas.png');
  const ga = await p.evaluate((g) => { const t = S.ents.find(e => e.mon === 'zz_toad'); return { hp: t.hp, gas: OB[K(g[0], g[1])] === O.EX_GAS, mz: miasmaAt(g[0], g[1]), burn: !elHas(P, 'fire'), dmg: EX.GAS_DMG }; }, gz);
  ok0(!ga.gas && ga.hp <= gz[2] - ga.dmg && ga.mz === gz[3] - 1 && ga.burn, '實走引爆沼氣不對 ' + JSON.stringify(ga));
  // 提示框：滑鼠移到瘴蟾上，看到怕雷、不吃水
  for (let i = 0; i < 6; i++) { await p.keyboard.press('Space'); await p.waitForTimeout(150); }
  const td = await p.evaluate(() => { const t = S.ents.find(e => e.mon === 'zz_toad' && !e.dead) || spawnFoe('zz_toad', P.x + 2, P.y + 1); elOff(t); const r = $('cv').getBoundingClientRect(); return [r.left + (t.x * 16 + 8 - camx) * zoom / dpr, r.top + (t.y * 16 + 8 - camy) * zoom / dpr]; });
  await p.mouse.move(td[0], td[1]); await p.waitForTimeout(700);
  const tipH = await p.evaluate(() => { return $('tip').innerHTML; });
  ok0(/alt="雷"/.test(tipH) && /alt="水"/.test(tipH), '滑鼠移到瘴蟾上沒看到怕雷、不吃水的圖示');
  await shot('4D5tooltip.png'); await p.mouse.move(5, 5);
  // 炎州：冰符壓熄地火口，走進去
  await p.evaluate(() => { gotoMap('yanzhou', 49, 60); S.ents = S.ents.filter(e => e.k !== 'mon'); P.x = 49; P.y = 60; P.sat = 100; P.hp = maxHp(); S.yzu.heat = 0; UI.refresh(); });
  await p.waitForTimeout(300);
  await useInv('ex_fu_ice', 'ArrowDown'); await p.waitForFunction(() => S.yzu.exOff && Object.keys(S.yzu.exOff).length); await p.waitForTimeout(500);
  await step('ArrowDown'); await step('ArrowDown'); await p.waitForTimeout(300);
  ok0(await p.evaluate(() => P.y === 62 && !elHas(P, 'fire') && elTile(49, 63).hot), '冰符壓熄的地火口走不進去或著火了');
  await shot('4D6vent.png');
  if (errs.length) { console.log(errs.join('\n')); fails.push('頁面錯誤'); }
  console.log(fails.length ? `elem_src：${fails.length} 項沒過` : 'elem_src：全部通過');
  await b.close(); process.exit(fails.length ? 1 : 0);
})();
