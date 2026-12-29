// V2-D9 戰鬥數值重調（tune51b.js）：各圈單挑、被圍走開、同伴、符、弓、射手、去嚇、窯屍王的撲、淵底巫祝。
// 前半是規矩；後半直接跑 docs/specs/batch51/meas_D9（與 meas_C3）的量測片段：固定種子、小樣本，門檻比說明的目標放寬。用法：node v2/tests/num51b.js（ONLY=圈,圍,伴,符,弓,巫,嚇 只跑幾段）
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const url = 'file://' + path.resolve(__dirname, '../index.html'), D9 = path.resolve(__dirname, '../../docs/specs/batch51/meas_D9'), C3 = path.join(D9, '../meas_C3');
const on = (k) => !process.env.ONLY || process.env.ONLY.split(',').includes(k);
(async () => {
  const b = await chromium.launch(), errs = [], fails = [], out = {}, ok = (c, m) => { if (!c) fails.push(m); };
  const open = async () => { const p = await b.newPage({ viewport: { width: 1280, height: 800 } }); p.setDefaultTimeout(0); await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; }); await p.addInitScript({ path: path.join(C3, 'seed.js') });
    p.on('pageerror', e => errs.push((e.stack || e.message).split('\n').slice(0, 3).join(' '))); await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && P); return p; };
  const meas = async (f, A) => { const p = await open(); try { return await p.evaluate(`(async (A) => {${fs.readFileSync(path.join(C3, 'lib.js'), 'utf8')}\n${fs.readFileSync(path.join(D9, f), 'utf8')}\n})(${JSON.stringify(A)})`); } finally { await p.close(); } };
  const nums = (s, re) => [...s.matchAll(re)].map(m => +m[1]), med = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1], avg = (a) => a.reduce((x, y) => x + y, 0) / a.length;

  /* ---- 規矩 ---- */
  { const p = await open(), r = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }; newGame(); closePanel(); headClose(); SHL_TIME._force({ wx: 'clear', wind: 0 }); save = () => {};
    const X = 94, Y = 45; for (let y = Y - 6; y <= Y + 6; y++) for (let x = 80; x < 108; x++) { const k = K(x, y); OB[k] = 0; GR[k] = G.GRASS; ZN[k] = -1; }
    const put = (m, dx, dy) => { const e = mkMon(m, X + dx, Y + dy, 'n' + S.uid++); e.aw = 1; e.seen = S.t; e.lair = 0; return e; }, set = (...L) => { P.x = X; P.y = Y; P.el = undefined; P.hp = maxHp(); S.over = null; S.elg = []; S.ents = L; };
    // 窯屍王：2–4 格內連兩手沒被碰到，第三手弓身標格子；一般的窯屍不會
    const leap = (m) => { const e = put(m, 4, 0); set(e); let n = 0; for (; n < 6 && !e.wmL; n++) { foeChase(e); e._rt = 0; } return [e, n]; };
    { const [e, n] = leap('corpse_king'); ok(e.wmL && e.charged && n === WMF.LEAP_N + 1, '窯屍王沒撲 ' + n); ok(e.wmL && e.wmL[0] === K(X, Y), '標的不是你站的那格'); ok(S.log.some(l => /弓起身子要撲過來/.test(l.t)), '沒講要撲');
      P.y = Y + 2; const h = P.hp; foeChase(e); ok(P.hp === h && !e.charged && !e.wmL, '走開還是被撲到'); }
    { const D = dodgeChance; dodgeChance = () => 0; let w = 0; for (let i = 0; i < 12; i++) { const [e] = leap('corpse_king'); const h = P.hp; foeChase(e); if (P.hp < h) w++; ok(mdist(e, P) === 1, '沒撲到身邊 ' + mdist(e, P)); } dodgeChance = D; ok(w >= 6, '站著不動撲不到 ' + w); }
    { const [e] = leap('corpse_king'); stagger(e); ok(!e.charged, '打到失衡沒打斷'); const x = e.x; foeChase(e); ok(!e.wmL && Math.abs(e.x - x) <= 1, '打斷了還撲'); }
    ok(!leap('corpse')[0].wmL, '一般的窯屍也撲');
    // 射手：剛盯上你要等幾手；被你貼上來的那一手不出手
    { const e = put('zn_changyou', 4, 0); set(e); const h = P.hp; foeChase(e); ok(P.hp === h && e.wdGap >= WMF.GAP0 - 1, '射手馬上就射 ' + e.wdGap); }
    { const e = put('zb_shanhui', 1, 0); set(e); e.wmFar = true; const h = P.hp; foeChase(e); ok(P.hp === h && !e.wmFar, '剛貼上就出手'); }
    // 去嚇：嚇過的貼上來第一手不出手，只有一次
    { const e = put('wolf', 1, 0); set(e); e.wmSc = 1; const h = P.hp; foeChase(e); ok(P.hp === h && !e.wmSc, '嚇過還是咬'); }
    // 不吃水的：第一次潑只講（不花符、不花一手），再丟才照丟；吃水的照丟，不擋
    { const e = put('zz_toad', 2, 0), w = put('wolf', 0, 2); addItem('ex_fu_water', 3); const n = () => countItem('ex_fu_water'), use = (q) => { const t = S.turn; useFu(P.inv.findIndex(i => i.id === 'ex_fu_water'), q); return S.turn - t; };
      set(e); ok(/不沾水.*雷符/.test(fightHint()), '提示列沒講不沾水 ' + fightHint());
      ok(use(e) === 0 && n() === 3 && S.log.some(l => /瘴蟾不沾水/.test(l.t)), '第一次潑沒擋 ' + n()); ok(use(e) === 1 && n() === 2, '第二次沒照丟 ' + n()); ok(!elHas(e, 'wet'), '瘴蟾濕了');
      WMF_DRY = -1; set(w); ok(!/不沾水/.test(fightHint()), '狼也說不沾水'); ok(use(w) === 1 && n() === 1 && elHas(w, 'wet'), '潑狼被擋'); }
    // 弓：剛射完就退才照 WMF.BOW；沒射、第一圈以內照舊
    { const M = S.map, B0 = vfBite; let L = []; vfBite = () => { L.push(VF.BITE); }; P.eq.main = 'bow';
      const go = (m, shot) => { S.map = m; L = []; for (let i = 0; i < 60 && !L.length; i++) { const e = put('wolf', 1, 0); set(e); e.sb = 0; e.bar = -999; if (shot) WMF_SH = S.turn - 1; else WMF_SH = -9; tryMove(-1, 0); } return L[0]; };
      const a = go('fusang', 1), b = go('fusang', 0), c = go('qingqiu', 1); vfBite = B0; S.map = M; P.eq.main = null;
      ok(a === WMF.BOW[3][0] && a > .5, '剛射完退開補的機會 ' + a); ok(b === WMF.BITE && c === WMF.BITE, '沒射的、第一圈也變重 ' + [b, c]); ok(VF.BITE === WMF.BITE, '走完沒還原'); }
    return fail;
  }); fails.push(...r); await p.close(); }

  /* ---- 量 ---- */
  const ring = (s) => [...s.matchAll(/([站招])・(貼身|5格外) 中位 (\d+)%（遠程的 (\d+|—)/g)].map(m => [+m[3], +m[4] || 0]);
  if (on('圈')) { const s = await meas('d1_ring.js', { n: 14 }), v = ring(s); out.圈 = v.map(q => q.join('/')); ok(v.length === 20, '圈沒量全 ' + s.slice(0, 200));
    v.slice(0, 4).forEach((q, i) => ok(q[0] >= 15 && q[0] <= 28, '灰窯 ' + i + ' ' + q[0])); for (let r = 1; r < 5; r++) { ok(v[r * 4][0] >= 9 && v[r * 4][0] <= 23, `圈 ${r} 貼身站著打 ${v[r * 4][0]}`); ok(v[r * 4 + 1][0] <= 25, `圈 ${r} 5 格外 ${v[r * 4 + 1][0]}`); ok(v[r * 4 + 1][1] <= 26, `圈 ${r} 遠程的 5 格外 ${v[r * 4 + 1][1]}`); } }
  if (on('圍')) { const s = await meas('../meas_C3/m4_swarm.js', { n: 20, t: [0, 1, 2], c: [2, 3, 4] }), L = s.split('\n').filter(l => /平均掉/.test(l) && !/遊身/.test(l)), v = nums(L.join('\n'), /平均掉 (\d+)%/g), e = nums(L.join('\n'), /跑掉 (\d+)%/g); out.圍 = [v, e]; ok(v.length === 9, '圍沒量全 ' + s.slice(0, 300));
    ok(v[0] <= 12 && v[1] <= 12, '灰窯不該補 ' + v); for (const i of [3, 6]) { ok(v[i] >= 7 && v[i] <= 25, '兩面 ' + v[i]); ok(v[i + 1] >= 15 && v[i + 1] <= 40, '三面 ' + v[i + 1]); ok(v[i + 2] <= 62 && e[i + 2] >= 65, '四面 ' + v[i + 2] + ' 跑掉 ' + e[i + 2]); } }
  if (on('伴')) { const s = await meas('d3_pals.js', { n: 14, go: [1], sc: ['劫匪2', '狼3', '豕狼', '陸吾T3', '開明獸T2'] }), W = {}; for (const l of s.split('\n').filter(l => /不帶/.test(l) && !/開明/.test(l))) for (const m of l.matchAll(/｜(\S+) \d+%\/\d+% 省(-?\d+)%/g)) (W[m[1]] = W[m[1]] || []).push(+m[2]);
    const a = Object.entries(W).filter(([k]) => !/平均/.test(k)).map(([k, v]) => [k, Math.round(avg(v))]); out.伴 = a.join(' '); ok(a.length === 12, '同伴沒量全 ' + a.length); for (const [k, v] of a) ok(v >= 10 && v <= 55, `帶${k} 省 ${v}`);
    const w = nums(s.split('\n').find(l => /開明/.test(l)) || '', /\d+%\/(\d+)% 省/g); out.開明 = w.join(); ok(w.length === 12 && Math.max(...w) <= 85, '帶一位打開明獸 ' + w); }
  if (on('符')) { const s = await meas('d4_fu.js', { n: 24, s: ['火火', '雷雷', '水雷'] }); out.符 = s.split('\n').map(l => l.slice(0, 260)); const g = (nm, w) => nums(s, new RegExp(nm + '・' + w + '[^\\n]*?省 ?(-?\\d+)%', 'g')); const T = { 火平: g('火火', '平'), 雷平: g('雷雷', '平'), 雷怕: g('雷雷', '怕'), 水雷: g('水雷', '平'), 水雷怕: g('水雷', '怕') }; out.符 = T;
    ok(Object.values(T).every(v => v.length === 3), '符沒量全 ' + s.slice(0, 400)); ok(avg(T.火平) >= 14 && avg(T.火平) <= 38, '火符平 ' + T.火平); ok(avg(T.雷平) >= 15 && avg(T.雷平) <= 45, '雷符平 ' + T.雷平); ok(avg(T.雷怕) >= 40 && avg(T.雷怕) <= 72, '雷符怕 ' + T.雷怕); ok(avg(T.水雷) > avg(T.雷平), '先水後雷要比直接丟好 ' + T.水雷); ok(T.水雷怕.every(v => v >= 0), '不沾水的先水後雷還是吃虧 ' + T.水雷怕); }
  if (on('弓')) { const s = await meas('d5_bow.js', { n: 8 }), r = nums(s, /退射÷刀 ([\d.]+)/g); out.弓 = r; ok(r.length === 3 && r.every(x => x >= .5), '邊退邊射太划算 ' + r);
    // 射一箭退一步 ÷ 刀（各怪平均；60 場的數字 T2 .75、T3 .78，見 batch52/num_O1.md）
    const h = s.split('\n').filter(l => /^T[23]/.test(l)).map(l => avg(nums(l, /射退 (\d+)%/g)) / avg(nums(l, /｜[^｜]*? (\d+)%\/\d+%\(/g))); out.射退 = h.map(x => x.toFixed(2)).join(); ok(h.length === 2 && h.every(x => x >= .45 && x <= 1.1), '射一箭退一步 ' + h); }
  if (on('巫')) { const s = await meas('d8_mage.js', { n: 30 }); out.巫 = s.split('\n').filter(l => /^shaman_d .*T2/.test(l)); const w = nums(out.巫[0] || '', /帶藥會招式 掉\d+%勝(\d+)%/g); ok(w.length === 1 && w[0] >= 30, '淵底巫祝 T2 ' + s); }
  if (on('嚇')) { const s = await meas('d7_scare.js', { n: 30, c: [1] }); out.嚇 = s.split('\n'); const v = nums(s, /省 ?(-?\d+)%/g); ok(v.length >= 3 && avg(v) >= 0, '去嚇反而多掉血 ' + s); }

  await b.close(); console.log(JSON.stringify(out));
  if (errs.length || fails.length) { console.log('FAIL', JSON.stringify({ fails, errs: errs.slice(0, 5) }, null, 1)); process.exit(1); } console.log('num51b OK');
})();
