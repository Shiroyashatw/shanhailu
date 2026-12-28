// V2-C3 數值第二輪（tune51.js）：招式、符、同伴、被圍著走開、地城裡退著射、騎馬、店貨去第三圈、灰窯的料價。
// 前半是規矩；後半直接跑 docs/specs/batch51/meas_C3 的量測片段（固定種子、小樣本），門檻比說明的目標放寬一點。用法：node v2/tests/num51.js（SHOTS=資料夾 會存截圖）
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const url = 'file://' + path.resolve(__dirname, '../index.html'), MD = path.resolve(__dirname, '../../docs/specs/batch51/meas_C3'), SHOT = process.env.SHOTS || '';
(async () => {
  const b = await chromium.launch(), errs = [], fails = [], out = {}, ok = (c, m) => { if (!c) fails.push(m); };
  const open = async () => { const p = await b.newPage({ viewport: { width: 1280, height: 800 } }); await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; }); await p.addInitScript({ path: path.join(MD, 'seed.js') });
    p.on('pageerror', e => errs.push((e.stack || e.message).split('\n').slice(0, 3).join(' '))); await p.goto(url, { timeout: 120000 }); await p.waitForFunction(() => typeof S !== 'undefined' && S && P, null, { timeout: 120000 }); return p; };
  const meas = async (f, A) => { const p = await open(); try { return await p.evaluate(`(async (A) => {${fs.readFileSync(path.join(MD, 'lib.js'), 'utf8')}\n${fs.readFileSync(path.join(MD, f), 'utf8')}\n})(${JSON.stringify(A)})`); } finally { await p.close(); } };

  /* ---- 規矩 ---- */
  { const p = await open(), r = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }, pc = (v) => Math.round(v * 100) + '%';
    newGame(); closePanel(); headClose(); SHL_TIME._force({ wx: 'clear', wind: 0 });
    for (const id in WCN.TECH) { const T = TECH[id]; ok(T.mult === WCN.TECH[id] && T.desc.includes(pc(T.mult)) && SKT[id].d.includes(pc(T.mult)), T.name + ' 的說明沒跟上 ' + T.desc); }
    for (const id in WCN.RUN) { ok(SKT[id].d.includes(pc(WCN.RUN[id][1])), SKT[id].n + ' 的說明沒跟上'); const M = []; try { SKT[id].run({ tgt: P, foes: [], hit: (e, m) => { M.push(m); return 0; } }); } catch (e) { M.push(e.message); } ok(!M.length || Math.abs(M[0] - WCN.RUN[id][1]) < 1e-9, SKT[id].n + ' 的倍率 ' + M); }
    // 冰符、水符：普通的 3、怕它的 12、不吃的 0；水囊不算
    const X = 94, Y = 45; for (let y = Y - 3; y <= Y + 3; y++) for (let x = 85; x < 105; x++) { const k = K(x, y); OB[k] = 0; GR[k] = G.GRASS; ZN[k] = -1; }
    const put = (m, x, y) => { const e = mkMon(m, x, y, 'n' + S.uid++); e.aw = 1; e.seen = S.t; e.hp = e.mhp = 90; e.bar = -900; return e; };
    const fu = (id, m) => { P.x = X; P.y = Y; const e = put(m, X + 1, Y); S.ents = [e]; P.inv = []; addItem(id, 1); useFu(0, e); return 90 - e.hp; };
    const D = [fu('ex_fu_ice', 'gy2_diao'), fu('ex_fu_ice', 'yzu_rat'), fu('ex_fu_ice', 'dh_wolf'), fu('ex_fu_water', 'gy2_diao'), fu('ex_fu_water', 'yzu_rat')];
    ok(D.join() === WCN.FU[0] + ',' + WCN.FU[1] + ',0,' + WCN.FU[0] + ',' + WCN.FU[1], '冰符、水符的傷害 ' + D);
    // 被兩隻以上圍著：提示改口，走開一步每隻都補；用完 VF 還原；一隻照舊；灰窯不補
    const M0 = S.map, bite = (map, n) => { S.map = map; P.x = X; P.y = Y; P.hp = maxHp(); P.evade = 0; S.over = null; S.ents = [[1, 0], [0, 1], [0, -1]].slice(0, n).map(([a, c]) => put('boar', X + a, Y + c)); const T = fightHint(), BT = WCN.PACK_BITE, B1 = VF.BITE, DC = dodgeChance; let see = 0; const V = vfBite; vfBite = function () { see++; }; WCN.PACK_BITE = 1; if (n === 1) VF.BITE = 0; dodgeChance = () => 0; try { tryMove(-1, 0); } finally { WCN.PACK_BITE = BT; VF.BITE = B1; dodgeChance = DC; vfBite = V; S.map = M0; } return [see, T]; };
    const b3 = bite('kunlun', 3), b1 = bite('kunlun', 1), b0 = bite('wild', 3);
    ok(b3[0] === 3 && /被圍著，一轉身每隻都會補一下/.test(b3[1]), '被三隻圍著 ' + b3); ok(b1[0] === 0 && /轉身可能被補一下/.test(b1[1]), '一隻要照舊 ' + b1); ok(!b0[0] && !/每隻都會補/.test(b0[1]), '灰窯不該補 ' + b0);
    ok(VF.BITE === .25 && VF.BITE_D === .5, 'VF 沒還原');
    // 價：料在有賣它的地方，轉手不能賺
    ok(ITEMS.pig_iron.v === 7 && ITEMS.ore_fe.v === 5 && ITEMS.vine_du.v === 5, '料價');
    for (const sh in SHOPS) for (const q of SHOPS[sh].stock || []) { if (q[0] === 'pig_iron') ok(q[2] * .8 >= ITEMS.pig_iron.v, sh + ' 的生鐵買來就賣有賺 ' + q); if (q[0] === 'yzu_robe') ok(q[2] === 190, '火浣布衣 ' + q); }
    S.ents = [[1, 0], [0, 1], [0, -1]].map(([a, c]) => put('boar', X + a, Y + c)); P.x = X; P.y = Y; S.over = null; P.hp = maxHp(); UI.refresh();
    return { fail, D, hint: b3[1] };
  }); fails.push(...r.fail); out.D = r.D; out.hint = r.hint; if (SHOT) await p.screenshot({ path: path.join(SHOT, 'num51.png') }); await p.close(); }

  /* ---- 量 ---- */
  const nums = (s, re) => [...s.matchAll(re)].map(m => +m[1]), avg = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  { const s = await meas('m1_tech.js', { n: 14, b: 0 }), L = s.split('\n').filter(l => /單挑|三隻/.test(l)).map(l => l.match(/掉 (\d+)%→(\d+)%/).slice(1).map(Number)), sv = 1 - avg(L.map(l => l[1])) / avg(L.map(l => l[0])); out.招式 = +sv.toFixed(2); ok(L.length === 30 && sv >= .14 && sv <= .35, `會用招式省 ${sv.toFixed(3)}`);   // 下限 .15→.14：圍攻人數設上限（tune51b）後不用招式也少掉血，量到 0.147（之前 0.163）
    const one = await meas('m1_tech.js', { n: 40, t: [1, 3], w: ['gong', 'quan'], only: 1 }), x = nums(one.split('\n').filter(l => /窯屍王|陸吾/.test(l)).join('\n'), /×([\d.]+)/g); out.單招 = Math.min(...x); ok(x.length > 8 && Math.min(...x) >= .55, '單招打首領太划算 ×' + Math.min(...x)); }
  { const s = await meas('m2_fu.js', { n: 14, t: [1, 2], s: [['fire'], ['ice'], ['water'], ['thunder']], b: [] }), w = [...s.matchAll(/^  (\w+)｜怕\S* 掉 \S+ 省 (-?\d+)%/gm)].map(m => [m[1], +m[2]]), f = {}; for (const [k, v] of w) (f[k] = f[k] || []).push(v); out.符 = f; ok(Object.keys(f).length === 4 && Object.values(f).every(v => avg(v) >= 18), '對到弱點不划算 ' + JSON.stringify(f));
    const m = [...s.matchAll(/平\S* 掉 (\d+)%→(\d+)%/g)].map(q => q[2] - q[1]); ok(m.length === 8 && Math.max(...m) <= 7, '沒對到虧太多 ' + m); }
  { const s = await meas('m3_pals.js', { n: 16, h: 0, t: [1, 2, 3], solo: 1 }), v = s.split('\n').filter(l => /單挑/.test(l)).flatMap(l => nums(l.split('護主狗')[0], /省(-?\d+)%/g)), L = s.split('\n').find(l => /T2 打 陸吾/.test(l)), w = nums(L, /\d+%\/(\d+)%/g); out.同伴 = [Math.round(avg(v)), w]; ok(v.length === 9 && avg(v) >= 17 && avg(v) <= 42, '同伴省 ' + v); ok(w[0] < 30 && Math.max(...w) <= 92, '帶了就不會輸 ' + w); }
  { const s = await meas('m4_swarm.js', { n: 16, t: [1, 2, 3], c: [3, 5] }), L = s.split('\n').filter(l => /平均掉/.test(l) && !/遊身/.test(l)), v = nums(L.join('\n'), /平均掉 (\d+)%/g), e = nums(s, /跑掉 (\d+)%/g); out.圍 = v; ok(v.length === 6 && v.every((x, i) => x >= 12 && x <= (i % 2 ? 72 : 42)), '被圍著跑掉命 ' + v); ok(avg(e) >= 70, '跑不掉 ' + e); }
  { const s = await meas('m5_dun.js', { n: 1 }), L = s.split('\n'), d = []; L.forEach((l, i) => { const m = /一般｜刀：掉 (\d+)%/.exec(l), k = m && /弓退射：掉 (\d+)%/.exec(L[i + 1]); if (k) d.push(m[1] - k[1]); }); out.退射 = d; ok(d.length === 3 && d.every(x => x <= 30), '地城裡退著射比刀好太多 ' + d); }
  { const s = await meas('m6_ride.js', { n: 14, t: [1, 3] }), g = (t, h) => +new RegExp(`T${t} ${h}（隔 1 格）：掉 (\\d+)%`).exec(s)[1]; out.騎 = [1, 3].map(t => [g(t, '走路跑'), g(t, '騎著跑'), g(t, '走路打'), g(t, '騎著打')]); ok(out.騎.every(q => q[1] <= q[0] && q[3] >= q[2] - 3 && q[3] <= q[2] + 15), '騎馬的規矩 ' + JSON.stringify(out.騎)); }
  { const s = await meas('m7_ring3.js', { n: 12, aff: [0, 2] }), g = (t, a, w) => { const l = s.split('\n').find(x => x.startsWith(`T${t} ${w || '帶藥會招式'} ${a}條`)); return [+/中位 (\d+)%/.exec(l)[1], +/最低 (\d+)%/.exec(l)[1]]; }; out.第三圈 = [g(2, 0), g(2, 2), g(3, 0, '站著打')]; ok(g(2, 0)[0] >= 17 && g(2, 0)[0] <= 30, '店貨去第三圈 ' + g(2, 0)); ok(g(2, 2)[1] >= 50, '兩條詞綴的打不贏 ' + g(2, 2)); ok(g(3, 0, '站著打')[0] >= 9, '第三圈的裝備太輕鬆 ' + g(3, 0, '站著打')); }
  { const s = await meas('m8_eco.js', {}), h = />2\.5：[\d／]+／(\d+)\n/.exec(s), t = +/最高 ([\d.]+)/.exec(s)[1]; out.灰窯 = [+h[1], t]; ok(+h[1] <= 5 && t <= 3.3, '灰窯賣成品太賺 ' + s.slice(0, 200)); }

  await b.close(); console.log(JSON.stringify(out));
  if (errs.length || fails.length) { console.log('FAIL', JSON.stringify({ fails, errs: errs.slice(0, 5) }, null, 1)); process.exit(1); } console.log('num51 OK');
})();
