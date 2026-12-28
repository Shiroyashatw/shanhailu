// V2-8N 元素加深：怪的元素招（表對不對、會亮會放、站開落空、打斷、懸賞怪不用）、灼燒（每息、會滅、兩招改用它、舊中毒照結）、
// 地城物件（每座每層數量與位置、不堵路；油桶、火藥桶、積水、冰門、火盆各自反應；連鎖）、三類詞綴、種族接口、孩子與寵物不受影響、三處天生地形、
// 雨天提示、存讀檔與舊存檔；怪的數值：加了這一手，站著對砍掉的命不比原本多太多。最後用真鍵盤走一段。用法：node v2/tests/elem2.js
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch(), fails = [];
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.NO_TUT = 1; window.ACT_FAST = true; });
  const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + (e.stack || e.message).split('\n').slice(0, 3).join(' ')));
  p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text().slice(0, 300)); });
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && P && typeof xnSync === 'function');

  const r = await p.evaluate(() => {
    const T00 = performance.now(), tick = (n) => { (out.ms = out.ms || {})[n] = Math.round(performance.now() - T00); };
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); return c; };
    const beat = (n) => { for (let i = 0; i < (n || 1); i++) combatBeat(); };
    const said = (t, n) => S.log.slice(-(n || 8)).some(x => x.t.includes(t));
    const fresh = (wx) => {
      newGame(); closePanel(); SHL_TIME._force({ wx: wx || 'clear', wind: 0 }); S.t = 30 * 1440 + 600;
      S.ents = S.ents.filter(e => e.k !== 'mon'); P.hp = maxHp(); P.sat = 100; P.fat = 0;
    };
    // 找一塊 7×7 空地（不是水、沒有東西沒有人）
    const open = (n, dry) => { n = n || 3; for (let y = n + 1; y < MH - n - 1; y++) for (let x = n + 1; x < MW - n - 1; x++) { let g = 1; for (let b = -n; b <= n && g; b++) for (let a = -n; a <= n; a++) { const k = K(x + a, y + b); if (OB[k] || !passable(x + a, y + b) || entAt(x + a, y + b) || elWater(k) || elTown(x + a, y + b) || EL_NAT.has(k) || (dry && elBurnable(k))) { g = 0; break; } } if (g) return [x, y]; } return null; };
    // rnd 載入時就抓住了 Math.random，蓋不到；會閃開的那一下直接關掉
    const DG0 = dodgeChance, RO0 = EL.ROLL; dodgeChance = () => 0; EL.ROLL = 1;
    const R0 = Math.random, fix = (v) => { Math.random = () => v; }, unfix = () => { Math.random = R0; };
    const foe = (m, x, y) => { const e = spawnFoe(m, x, y); e.x = x; e.y = y; e.hx = x; e.hy = y; e.aw = 1; e.seen = S.t; return e; };

    /* ---------- 1. 怪的元素招 ---------- */
    const by = {}; for (const m in XN_FOE) { const M = XN_FOE[m], F = EL_FOE[m]; by[M.el] = (by[M.el] || 0) + 1; ok(FOE[m].pat.filter(k => k === 'xn').length === 1 && FOE[m].spell, m + ' 的招沒接上'); ok(!F || !F.weak.includes(M.el), `${m} 用了自己怕的 ${M.el}`); }
    out.foes = [Object.keys(XN_FOE).length, by]; ok(Object.keys(XN_FOE).length >= 25 && Object.keys(XN_FOE).length <= 30 && by.water >= 6 && by.thunder >= 6, '數量不對 ' + JSON.stringify(out.foes));
    for (const l of MAPS.wild.lairs) ok(!XN_FOE[l.m], '新手區的 ' + l.m + ' 不該有元素招');
    for (const [m, el, st] of [['yzu_bifang', 'fire', 'fire'], ['yzu_ash', 'fire', 'burn'], ['dh_wolf', 'ice', 'chill'], ['gy2_jiao', 'water', 'wet'], ['zd_ling', 'thunder', 'shock']]) {
      fresh(); const [x, y] = open(4); P.x = x; P.y = y; const e = foe(m, x - 1, y); e.pi = 2; fix(.5);
      ok(foeIntent(e) === 'xn', m + ' 第三手不是元素招'); const h0 = P.hp;
      ok(foeAct(e) && e.xnW && P.hp === h0, m + ' 亮招那一手就打人了'); ok(e.xnC.includes(K(x, y)), m + ' 沒標到玩家'); ok(hintText().includes(XN_FOE[m].n), '提示列沒寫 ' + m + '：' + hintText());
      const s0 = JSON.stringify([e.xnC, e.xnW]); foeAct(e); unfix();
      ok(P.hp < h0 && elHas(P, st), `${m} 放招沒中或沒上 ${st}：${h0}→${P.hp} ${JSON.stringify(P.el)}`); ok(!e.xnW && !e.xnC && FOE[m].spell.name === XN_FOE[m].n, m + ' 放完沒清乾淨 ' + s0); ok(foeIntent(e) !== 'xn', m + ' 連放');
      // 站開：落空
      fresh(); const q = open(4); P.x = q[0]; P.y = q[1]; const e2 = foe(m, q[0] - 1, q[1]); e2.pi = 2; foeAct(e2); if (el === 'ice') P.x += 1; else P.y += 1; const h1 = P.hp; fix(.5); foeAct(e2); unfix(); ok(P.hp === h1 && said('落空'), m + ' 站開了還是中');
      // 打到失衡：打斷
      e2.pi = 2; P.x = q[0]; P.y = q[1]; foeAct(e2); ok(e2.xnW, m + ' 第二次沒亮'); stagger(e2); ok(!xnOn(e2) && said('打斷'), m + ' 打不斷'); const h2 = P.hp; e2.pi = 0; fix(.5); foeAct(e2); unfix(); ok(!e2.xnW && P.hp < h2, `${m} 打斷之後不會打人了 ${h2}→${P.hp} ${e2.xnW} ${S.log.slice(-2).map(z => z.t)}`);
    }
    // 防禦擋下不上狀態；水裡的雷會導過來；濕的挨雷更痛
    fresh(); { const [x, y] = open(4); P.x = x; P.y = y; const e = foe('yzu_ash', x - 1, y); e.pi = 2; foeAct(e); P.defend = 1; fix(.5); foeAct(e); unfix(); P.defend = 0; ok(!elHas(P, 'burn'), '防禦了還灼燒'); }
    { const dmg = (wet) => { fresh(); const [x, y] = open(4); P.x = x; P.y = y; const e = foe('sw3_chi', x - 1, y); e.pi = 2; foeAct(e); if (wet) elOn(P, 'wet'); const h = P.hp; fix(.5); foeAct(e); unfix(); return h - P.hp; }; const a = dmg(0), c = dmg(1); ok(c > a, `濕的挨雷沒有更痛 ${a}/${c}`); out.wetZap = [a, c]; }
    // 懸賞怪：招式表裡沒有這一手
    { const b0 = { id: 'xnt', base: 'dh_wolf', k: 'b', name: '試', st: 0, m: 'danhu', t: 1, foe: 'dh_wolf', lv: 1 }; let F = null; try { btReg(b0); F = FOE[btFid(b0)]; } catch (e) { out.btErr = e.message; } if (F) { ok(!F.pat.includes('xn'), '懸賞怪也用元素招'); btUnreg(b0); } }

    tick('1');
    /* ---------- 2. 灼燒 ---------- */
    fresh(); { const [x, y] = open(4, 1) || open(4); P.x = x; P.y = y; let h = P.hp; elOn(P, 'burn', '灰屍'); ok(P.el.burn === 3 && combatTags().includes('灼燒'), '沒上灼燒或狀態牌沒有'); beat(3); ok(h - P.hp === 9 && !P.el, `灼燒三息應扣 9：${h - P.hp} ${JSON.stringify(P.el)}`);
      elOn(P, 'burn'); elOn(P, 'wet'); ok(!elHas(P, 'burn'), '淋水沒滅'); elOff(P); elOn(P, 'wet'); elOn(P, 'burn'); ok(!elHas(P, 'burn'), '濕的也燒起來'); elOff(P);
      elOn(P, 'burn'); SHL_TIME._force({ wx: 'rain', wind: 0 }); beat(1); ok(!elHas(P, 'burn'), '下雨沒滅'); SHL_TIME._force({ wx: 'clear', wind: 0 }); elOff(P);
      elOn(P, 'burn'); fix(.1); elRollUse(); unfix(); ok(!elHas(P, 'burn'), '打滾沒滅'); elOff(P); ok(TIPS.el('burn').t === '灼燒' && elIcoURL('burn') !== elIcoURL('fire'), '灼燒沒有自己的圖示與說明');
      P.poison = 3; P.poisonBy = '毒蛇'; h = P.hp; beat(3); ok(h - P.hp === 9 && !P.poison, '中毒不照舊結算'); }
    for (const [id, n] of [['yzu_zhuhuo', 3], ['zn_quexiang', 2]]) { fresh(); const [x, y] = open(4); P.x = x; P.y = y; const e = foe('zn_boar' in FOE ? 'zn_boar' : 'wolf', x + 1, y); e.hp = e.mhp = 200; const D = SKT[id], run = D && D.run; const ctx = { foes: [e], tgt: e, foe: e, hit: (t, m) => { t.hp -= 5; return 5; } }; if (run) { run(ctx); ok(elHas(e, 'burn') && !e.poison && e.el.burn === n, `${id} 沒改成灼燒 ${JSON.stringify(e.el)} ${e.poison}`); } out['run_' + id] = !!run; }

    tick('2');
    /* ---------- 3. 地城物件 ---------- */
    const reach = () => { const seen = new Set([K(P.x, P.y)]), q = [...seen]; for (let i = 0; i < q.length; i++) for (const [dx, dy] of DIRS) { const x = (q[i] % MW) + dx, y = ((q[i] / MW) | 0) + dy, k = K(x, y); if (!inb(x, y) || seen.has(k) || !passable(x, y)) continue; seen.add(k); q.push(k); } return seen; };
    const ENTER = { guyao: dunEnter, tomb: () => tombEnter(1), jiku: jkEnter, rift: rkEnter, bsxd: () => bsxdEnter(1), dsxsd: sdEnter, dsxsf: sfEnter, nsatz: () => nsaTzEnter(1), nsald: nsaLdEnter, nsbwb: () => nsbEnter('wb'), nsbcu: () => nsbEnter('cu'), klxd: klxdEnter, klxnest: klxnEnter, hwx_w: hwwEnter };
    const cnt = {}, tot = {}; let floors = 0;
    const check = (m) => {
      floors++; const L = S.xno || []; ok(Array.isArray(S.xno) && L.length <= XN.PER, `${m} 物件數 ${L.length}`); (tot[m.replace(/\d+$/, '')] = tot[m.replace(/\d+$/, '')] || []).push(L.length);
      const st = []; for (let k = 0; k < MW * MH; k++) if (XN_STAIR.has(OB[k])) st.push([k % MW, (k / MW) | 0]);
      const lords = S.ents.filter(e => e.k === 'mon' && !e.dead && (e.boss || FOE[e.mon].boss));
      for (const q of L) { cnt[q.o] = (cnt[q.o] || 0) + 1; const x = q.k % MW, y = (q.k / MW) | 0, d = (a, b) => Math.max(Math.abs(a - x), Math.abs(b - y)); ok(OB[q.k] === q.o, m + ' 沒擺上'); ok(!st.some(([a, b]) => d(a, b) <= 5) && d(P.x, P.y) <= 5 === false, `${m} 擺在入口邊`); ok(!lords.some(e => d(e.hx, e.hy) <= 8), m + ' 擺在首領房'); }
      const R1 = reach(), sv = L.filter(q => ODEF[q.o].b); for (const q of sv) OB[q.k] = 0; const Rn = reach(); for (const q of sv) OB[q.k] = q.o;
      ok([...Rn].every(k => R1.has(k) || sv.some(q => q.k === k)), `${m} 有路被堵住：${Rn.size}→${R1.size}`);
    };
    for (const id in ENTER) for (let seed = 0; seed < 2; seed++) {
      fresh(); S.t += seed * 1440 * 9; try { ENTER[id](); } catch (e) { ok(0, id + ' 進不去 ' + e.message); break; } closePanel(); const m = mapId(); if (!xnDun()) { ok(0, id + ' 沒進到地城：' + m); break; } check(m);
      const D = Object.values(TP_DUN).find(d => d.maps.includes(m)); for (const f of D.maps) { if (f === m) continue; try { gotoMap(f, 1, 1); const at = []; for (let k = 0; k < MW * MH; k++) if (XN_STAIR.has(OB[k])) at.push(k); const k = at.find(k => /UP|OUT/.test(Object.keys(O).find(n => O[n] === OB[k]))) || at[0]; delete S.xno; for (const q of XN_AT.values()) OB[q.k] = 0; P.x = k % MW; P.y = (k / MW) | 0; xnSync(); check(f); } catch (e) { ok(0, f + ' ' + e.message); } }
    }
    // 陷阱全看得見（這一趟：機關露了餡）時，冰門與陷阱不能前後夾住一段路
    for (const id of ['bsxd', 'dsxsd']) for (let n = 0; n < 8; n++) { fresh(); S.t += n * 1440; window.XS_FORCE = 'bare'; ENTER[id](); closePanel(); check(mapId()); for (const f of TP_DUN[id].maps.slice(1)) { gotoMap(f, ...cellXY(XS_D[id].lay(+f.slice(-1)).up)); closePanel(); check(f); } }
    window.XS_FORCE = '';
    out.floors = floors; out.cnt = cnt; out.tot = Object.fromEntries(Object.entries(tot).map(([k, v]) => [k, (v.reduce((a, b) => a + b, 0) / v.length).toFixed(1)])); for (const o of XN_IDS) ok(cnt[o] > 0, ODEF[o].n + ' 從來沒出現過');
    fresh(); hwxTEnter(); ok(!S.xno, '試煉塔不該撒'); gotoMap('wild', 30, 40); ok(!S.xno && !XN_AT.size && !EL_PUD.size, '回到地面還留著地城物件');

    tick('floors');
    // 一間空房：自己擺來試
    const room = () => { fresh(); dunEnter(); closePanel(); S.ents = S.ents.filter(e => e.k !== 'mon'); for (const q of S.xno.slice()) xnDel(q); S.xno = []; elList().length = 0; elIndex();
      for (let y = 8; y < 22; y++) for (let x = 8; x < 28; x++) { const k = K(x, y); OB[k] = 0; GR[k] = G.KBRICK; delete OVAR[k]; delete NODE_AT[k]; } P.x = 12; P.y = 14; P.hp = maxHp(); elOff(P); };
    const put = (o, x, y, n) => { const q = { o, k: K(x, y) }; S.xno.push(q); if (o === O.XN_PUD) xnPool(q, n || 5); xnSync(); return S.xno.find(z => z.k === q.k); };
    const has = (o) => S.xno.some(q => q.o === o), gf = (x, y) => (EL_AT.get(K(x, y)) || {}).f || '';
    // 油桶：撞翻流一灘；碰火整片
    room(); put(O.XN_OIL, 13, 14); tryMove(1, 0); ok(!has(O.XN_OIL) && gf(13, 14) === 'oil' && gf(14, 14) === 'oil' && gf(12, 14) === '', '油桶沒流油'); ok(!elHas(P, 'oil'), '自己被潑了油');
    elHit(14, 14, 'fire', { by: P, skipP: 1 }); { let n = 0; for (let i = 0; i < 6; i++) { passTime(2, {}); P.hp = maxHp(); } for (const c of elList()) if (c.f === 'fire') n++; ok(n >= 3, '油沒整片燒起來 ' + n); }
    room(); put(O.XN_OIL, 16, 14); elHit(16, 14, 'fire', { by: P }); ok(!has(O.XN_OIL) && [[16, 14], [15, 14], [17, 14], [16, 13], [16, 15]].every(([x, y]) => gf(x, y) === 'fire'), '油桶碰火沒整片著');
    // 火藥桶：沒火點不著；有火把點了三步後炸；退兩步沒事；範圍內的怪受傷
    room(); { put(O.XN_POW, 13, 14); P.lights = {}; tryMove(1, 0); ok(has(O.XN_POW) && !xnAt(K(13, 14)).v, '沒有火也點得著'); P.lights = { torch: { until: S.t + 600 } };
      const e = foe('wolf', 14, 15); e.hp = e.mhp = 60; e.trapW = 99; e.aw = 0; e.sb = 1; e.bar = -9999; tryMove(1, 0); ok(xnAt(K(13, 14)).v === 1 && XN_HOT.has(K(12, 14)), '引線沒點著'); const h = P.hp; P.x -= 1; passTime(2, {}); ok(has(O.XN_POW), '太早炸'); P.x -= 1; passTime(2, {}); ok(!has(O.XN_POW), '沒炸'); ok(P.hp === h, '退兩步還是被炸到 ' + (h - P.hp)); ok(e.hp <= 60 - XN.BOOM || e.dead, '範圍內的怪沒受傷 ' + e.hp); ok(said('轟'), '沒說炸了'); }
    room(); { const q = put(O.XN_POW, 16, 14); elHit(16, 14, 'fire', { by: P }); ok(q.v === 1, '火點不著引線'); elHit(16, 14, 'water', { by: P }); ok(q.v === 2 && !XN_HOT.size, '水澆不熄引線'); elHit(16, 14, 'fire', { by: P }); ok(q.v === 2, '濕的還點得著'); q.u = S.t; passTime(2, {}); ok(!q.v, '乾不了'); elHit(16, 14, 'thunder', { by: P }); ok(q.v === 1, '雷點不著'); P.x = 17; const h = P.hp; passTime(2, {}); passTime(2, {}); ok(P.hp <= h - XN.BOOM && elHas(P, 'fire'), '站在旁邊沒被炸 ' + (h - P.hp)); }
    // 積水：踩了濕、導雷、結冰走得過去、化回水不落水
    room(); { put(O.XN_PUD, 16, 14); ok(EL_PUD.size === 5 && elWater(K(16, 14)), '積水不算水'); P.x = 14; tryMove(1, 0); ok(elHas(P, 'wet'), '踩積水沒濕'); const e = foe('wolf', 17, 14); e.hp = e.mhp = 60; e.bar = -9999; const h = P.hp; elHit(16, 14, 'thunder', { by: null, pow: 6 }); ok(e.hp < 60 && P.hp < h, `水＋雷沒連鎖 ${e.hp} ${h - P.hp}`);
      elOff(P); e.dead = 1; const r2 = elHit(16, 14, 'ice', { by: P, r: 1, skipP: 1 }); ok(r2.ice >= 4 && gf(16, 14) === 'ice', '水＋冰沒結冰 ' + r2.ice); ok(passable(16, 14), '冰面走不過去'); elHit(16, 14, 'fire', { by: P }); ok(gf(16, 14) === '' && elWater(K(16, 14)) && !said('掉進水裡'), '化不回水'); }
    // 冰門：沒火烤不開、有火把烤 10 分；火直接化開
    room(); { put(O.XN_ICED, 13, 14); ok(!passable(13, 14), '冰門擋不住'); P.lights = {}; tryMove(1, 0); ok(has(O.XN_ICED), '沒火也開了'); P.lights = { torch: { until: S.t + 600 } }; const t0 = S.t; tryMove(1, 0); ok(!has(O.XN_ICED) && passable(13, 14) && S.t - t0 === 10 && EL_PUD.has(K(13, 14)), `冰門沒化 ${S.t - t0}`); put(O.XN_ICED, 16, 14); elHit(16, 14, 'fire', { by: P }); ok(!has(O.XN_ICED), '火符化不開冰門'); }
    // 火盆：往前三格一排；水澆得熄
    room(); { put(O.XN_BRAZ, 13, 14); const e = foe('wolf', 15, 14); e.hp = e.mhp = 60; e.bar = -9999; tryMove(1, 0); ok(!has(O.XN_BRAZ) && [13, 14, 15, 16].every(x => gf(x, 14) === 'fire') && gf(17, 14) === '' && gf(14, 13) === '', '火盆沒點成一排'); ok(elHas(e, 'fire') || e.hp < 60, '排上的怪沒著火'); const q = put(O.XN_BRAZ, 20, 14); elHit(20, 14, 'water', { by: P }); ok(q.v === 1, '火盆澆不熄'); elHit(20, 14, 'fire', {}); ok(!q.v, '火盆點不回來'); }
    // 連鎖：火盆推向油桶，油桶旁邊是火藥桶，火藥桶把冰門炸開
    room(); { put(O.XN_BRAZ, 13, 14); put(O.XN_OIL, 15, 14); put(O.XN_POW, 17, 14); put(O.XN_ICED, 18, 14); tryMove(1, 0); P.x = 9; for (let i = 0; i < 6; i++) { P.hp = maxHp(); passTime(2, {}); } ok(!has(O.XN_OIL) && !has(O.XN_POW) && !has(O.XN_ICED), '連鎖斷了 ' + JSON.stringify(S.xno)); }
    // 聰明的不踩火、會離開將炸的範圍；獸照闖
    // 獸也避火、屍不避（foe_ai.js wdfFire，第 50 批起）
    room(); { const q = put(O.XN_POW, 16, 14), h = Object.keys(THREAT).find(m => FOE[m] && !elBeast({ k: 'mon', mon: m })), e = foe(h, 17, 14), w = foe('corpse', 16, 18); xnLight(q, null); ok(xnSmart(e) && xnSmart(foe('wolf', 20, 20)) && !xnSmart(w), '聰不聰明分錯'); monTurn(e); ok(e.x === 18 || e.y !== 14, '人形怪站著等炸'); ok(!passMon(16, 16, foe(h, 16, 17)) && passMon(16, 16, w), '避開範圍不對'); }
    // 孩子與寵物：放在每一種東西旁邊都不掉血、不上狀態
    room(); { const d = Object.keys(DEF).find(i => childIs({ k: 'npc', def: i })), kid = mkNpc(DEF[d]); kid.x = 17; kid.y = 14; S.ents.push(kid); const h = kid.hp; put(O.XN_POW, 16, 14); put(O.XN_OIL, 18, 14); put(O.XN_PUD, 17, 16); const q = xnAt(K(16, 14)); xnBoom(q); for (const st of ['fire', 'burn', 'ice', 'shock', 'wet', 'oil']) elOn(kid, st, P); elHit(17, 14, 'thunder', { by: P }); beat(4); ok(kid.hp === h && !kid.el && !kid.dead && !kid.down, '孩子被波及了');
      ok(!S.ents.some(e => e.pw), '寵物不該在 S.ents'); }

    tick('3');
    /* ---------- 4. 抗性 ---------- */
    { let n1 = 0, n2 = 0; const slots = {}; for (const id in ITEMS) { const I = ITEMS[id]; if (!I.slot || slots[I.slot]) continue; slots[I.slot] = id; }
      for (const s in slots) for (let i = 0; i < 400; i++) for (const q of ['blue', 'rare']) { const L = afRoll(slots[s], q).filter(([k]) => /^xn_/.test(k)); if (/^(main|off|bag|cart)$/.test(s)) ok(!L.length, s + ' 不該出抗性'); if (q === 'blue') ok(!L.some(([k]) => /2$/.test(k)), '良品出了二級'); ok(new Set(L.map(([k]) => k.slice(0, -1))).size === L.length, '同一類出了兩條'); for (const [k] of L) /2$/.test(k) ? n2++ : n1++; }
      ok(n1 > 50 && n2 > 20, `詞綴出不來 ${n1}/${n2}`); out.af = [n1, n2]; }
    const wear = (L) => { P.eq.chest = P.eq.chest || Object.keys(ITEMS).find(i => ITEMS[i].slot === 'chest'); P.eqa = P.eqa || {}; P.eqa.chest = L; };
    room(); { const d1 = (L, k) => { room(); wear(L); const h = P.hp; elDmg(P, 20, k); const d = h - P.hp; P.hp = maxHp(); return d; };
      ok(d1([], 'fire') === 20 && d1([['xn_f1', 15]], 'fire') === 17 && d1([['xn_f2', 30]], 'fire') === 14 && d1([['xn_z2', 30]], 'thunder') === 14 && d1([['xn_f2', 30]], 'thunder') === 20, '抗性傷害不對'); ok(d1([['xn_f2', 90]], 'fire') === 8, '上限不是六成');
      const p1 = (L, st, k) => { room(); wear(L); let n = 0; for (let i = 0; i < 300; i++) { P.hp = maxHp(); elOn(P, st, null, { quiet: 1 }); if (elHas(P, k)) n++; delete P.el; } return n; };
      ok(p1([], 'fire', 'fire') === 300, '沒抗性也擋'); const a = p1([['xn_f2', 30]], 'fire', 'fire'), c = p1([['xn_c2', 30]], 'ice', 'chill'), z = p1([['xn_z2', 30]], 'shock', 'shock'); out.resist = [a, c, z]; ok([a, c, z].every(v => v > 170 && v < 245), '三成抗性的機率不對 ' + [a, c, z]);
      fresh('snow'); P.x = 30; P.y = 40; wear([]); const cr = coldRate(); wear([['xn_c2', 30]]); if (cr > 0) ok(Math.abs(coldRate() - cr * .7) < .01, '抗寒沒減寒意'); wear([['xn_f1', 12], ['xn_z1', 11]]); ok(/抗火/.test(chRepHTML()) && /12%/.test(chRepHTML()) && !/抗寒/.test(chRepHTML()), '人物面板沒列抗性'); wear([]); ok(!/data-xn/.test(chRepHTML()), '沒抗性也列'); }
    // 種族（8I 併進來之前拿假的試接口）
    if (typeof raceMod === 'undefined') { window.raceMod = (x, k) => ({ fire: 0, burn: 0, cold: 1.5 }[k]); room(); elOn(P, 'fire'); elOn(P, 'burn'); ok(!P.el, '厭火人著火了'); delete window.raceMod; elOn(P, 'fire'); ok(elHas(P, 'fire'), '沒有種族時該照舊'); }

    tick('4');
    /* ---------- 5. 天生地形、雨 ---------- */
    fresh(); gotoMap('hanyuan', 50, 60); S.ents = S.ents.filter(e => e.k !== 'mon'); { const C = [...EL_NAT.values()].filter(c => c.f === 'ice').map(c => c.k), k = C.find(k => [1, 2, 3].every(i => EL_NAT.has(k + i) && passable((k % MW) + i, (k / MW) | 0) && !entAt((k % MW) + i, (k / MW) | 0))); ok(k, '寒淵沒有冰面'); P.x = k % MW; P.y = (k / MW) | 0; const x = P.x; window.XN_SLIP = 1; tryMove(1, 0); ok(P.x === x + 2, '冰面不滑 ' + (P.x - x)); window.XN_SLIP = 0; P.x = x; tryMove(1, 0); ok(P.x === x + 1, '不該滑'); const c0 = P.cold || 0; elOff(P); XN_ICE = 0; beat(8); ok(elHas(P, 'chill') && P.cold > c0, '站久了不寒'); out.hyn = C.length; }
    fresh(); gotoMap('zhaoyao', 50, 40); { const C = [...EL_NAT.values()].filter(c => c.f === 'wet').map(c => c.k), k = C.find(k => passable((k % MW) - 1, (k / MW) | 0) && !entAt((k % MW) - 1, (k / MW) | 0) && !entAt(k % MW, (k / MW) | 0)); P.x = (k % MW) - 1; P.y = (k / MW) | 0; elOff(P); tryMove(1, 0); ok(elHas(P, 'wet') && !elSoaked(P), '濕地沒濕腳'); ok(elHit(P.x, P.y, 'fire', { skipP: 1 }).lit === 0, '濕地點得著'); out.zhy = C.length; }
    fresh(); gotoMap('zhendong', 30, 70); { SHL_TIME._force({ wx: 'rain', wind: 0 }); let mk = 0, fell = 0; window.XN_BOLT = 1; S.ents = []; for (let i = 0; i < 12; i++) { P.x = 30; P.y = 70; for (let r = 0; r < 20 && !passable(P.x, P.y); r++) P.x++; P.hp = maxHp(); const z = XN_ZAP; if (z) P.x = 2; xnBolt(); if (z) { fell++; ok(!XN_ZAP, '雷沒落'); } else if (XN_ZAP) mk++; } ok(mk >= 3 && fell >= 3, `鎮東不打雷 ${mk}/${fell}`); SHL_TIME._force({ wx: 'clear', wind: 0 }); XN_ZAP = null; for (let i = 0; i < 5; i++) xnBolt(); ok(!XN_ZAP, '晴天也打雷'); SHL_TIME._force({ wx: 'rain', wind: 0 }); P.x = 57; P.y = 34; for (let i = 0; i < 20; i++) { xnBolt(); if (XN_ZAP) ok(!elTown(XN_ZAP.k % MW, (XN_ZAP.k / MW) | 0), '雷標在城裡'); XN_ZAP = null; } window.XN_BOLT = 0; }
    fresh('rain'); { const [x, y] = open(3); P.x = x; P.y = y; beat(1); ok(elHas(P, 'wet') && S.log.filter(q => q.t.includes('雷多痛')).length === 1, '雨天沒提示'); elOff(P); beat(1); ok(S.log.filter(q => q.t.includes('雷多痛')).length === 1, '提示了兩次'); fresh('fog'); P.x = x; P.y = y; beat(2); ok(!elHas(P, 'wet'), '起霧也濕'); }

    tick('5');
    /* ---------- 6. 存讀檔、舊存檔 ---------- */
    fresh(); dunEnter(); closePanel(); { for (let i = 0; i < 9 && !S.xno.some(q => q.o === O.XN_POW); i++) { S.t += 1440; delete S.xno; for (const q of XN_AT.values()) OB[q.k] = 0; xnSync(); } const pw = S.xno.find(q => q.o === O.XN_POW); xnLight(pw, null); elOn(P, 'burn'); P.poison = 2; const n = S.xno.length, sv = serialize(); newGame(); ok(!S.xno && loadState(sv), '讀不回來'); ok(S.xno.length === n && S.xno.every(q => OB[q.k] === q.o) && xnAt(pw.k).v === 1 && XN_HOT.has(pw.k), '讀檔後物件不見了');
      ok(elHas(P, 'burn') && P.poison === 2, '狀態沒存'); ok(S.xno.length <= 3, '讀檔後變多');
      const o = JSON.parse(serialize()); const strip = (z) => { if (z && typeof z === 'object') { delete z.xno; for (const k in z) strip(z[k]); } }; strip(o); newGame(); ok(loadState(JSON.stringify(o)) && xnDun() && Array.isArray(S.xno), '舊存檔在地城裡讀不進來'); }

    tick('6');
    /* ---------- 7. 平衡：站著不躲對砍 30 手平均挨多少，加招前後比 ---------- */
    { const rf = UI.refresh; UI.refresh = () => {}; const T = {}; let worst = ['', 0]; const run = (m, pat) => { fresh(); const [x, y] = open(4); let tot = 0; const F = FOE[m], p0 = F.pat; F.pat = pat; for (let j = 0; j < 30; j++) { P.x = x; P.y = y; P.el = undefined; P.bleed = P.poison = 0; elList().length = 0; elIndex(); S.ents = S.ents.filter(e => e.k !== 'mon'); const e = foe(m, x - 1, y); e.hp = e.mhp = 9999; for (let i = 0; i < 20; i++) { const h = P.hp = maxHp(); foeAct(e); combatBeat(); tot += h - P.hp; S.over = null; } e.dead = 1; } F.pat = p0; return tot / 600; };
      for (const m in XN_FOE) { const a = run(m, FOE[m].pat.filter(k => k !== 'xn')), c = run(m, FOE[m].pat), k = c / a; T[m] = [a.toFixed(1), c.toFixed(1), k.toFixed(2)]; if (k > worst[1]) worst = [m, k]; ok(k < 1.35, `${m} 變太痛 ${a.toFixed(1)}→${c.toFixed(1)}`); } out.bal = T; out.worst = worst; UI.refresh = rf; }
    dodgeChance = DG0; EL.ROLL = RO0;
    return { fail, out };
  });
  fails.push(...r.fail); console.log(JSON.stringify(r.out, null, 1).replace(/\n\s+(?=[\d"\]])/g, ' '));

  /* ---------- 8. 真鍵盤：古窯裡撞翻油桶、丟火、推火盆；看得到標格 ---------- */
  await p.evaluate(() => { newGame(); closePanel(); SHL_TIME._force({ wx: 'clear', wind: 0 }); S.t = 30 * 1440 + 600; dunEnter(); closePanel(); S.ents = S.ents.filter(e => e.k !== 'mon'); for (const q of S.xno.slice()) xnDel(q);
    for (let y = 8; y < 22; y++) for (let x = 8; x < 28; x++) { const k = K(x, y); OB[k] = 0; GR[k] = G.KBRICK; delete OVAR[k]; delete NODE_AT[k]; } P.x = 12; P.y = 14; P.lights = { torch: { until: S.t + 600 } }; S.xno = [{ o: O.XN_POW, k: K(13, 14) }, { o: O.XN_BRAZ, k: K(12, 12) }]; xnSync(); mapRedraw(); UI.refresh(); });
  const key = async (k) => { await p.keyboard.press(k); await p.waitForTimeout(260); };
  await key('ArrowRight'); await p.waitForTimeout(600); ok2(await p.evaluate(() => xnAt(K(13, 14)) && xnAt(K(13, 14)).v === 1), '真鍵盤點不著火藥桶');
  await key('ArrowLeft'); await p.waitForFunction(() => P.x === 11, null, { timeout: 8000 }).catch(() => {}); await p.waitForTimeout(500); for (let i = 0; i < 3; i++) { await key('ArrowLeft'); await p.waitForTimeout(600); } ok2(await p.evaluate(() => P.x === 8 && !xnAt(K(13, 14)) && P.hp === maxHp()), '真鍵盤退開沒躲過');
  function ok2(c, m) { if (!c) fails.push(m); }
  if (errs.length) fails.push(...errs.slice(0, 6));
  await b.close();
  if (fails.length) { console.log('FAIL ' + fails.length + '\n' + [...new Set(fails)].slice(0, 40).join('\n')); process.exit(1); }
  console.log('OK elem2');
})();
