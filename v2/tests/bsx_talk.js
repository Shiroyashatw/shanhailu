// 第 36 批 VA：北山（單狐、鎮北城、寒淵、冰窟）的人——話的數量與長短、情境話、看結果換話、一搭一唱、心事、事件中在做事
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = [];
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const r = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }; headClose(); closePanel(); window.CHAT_OFF = 1;
    const MAPS4 = ['danhu', 'zhenbei', 'hanyuan', 'hyn_cave'];
    const KEY = {   // 要角
      danhu: ['dh_fishboss', 'dh_salter', 'dh_innwife', 'dh_oldfish', 'dh_bbchief', 'dh_bbtrade', 'dh_granny', 'dh_hunter'],
      zhenbei: ['zb_general', 'zb_quarter', 'zb_clerk', 'zb_judge', 'zb_innkeep', 'zb_bathlady', 'zb_dawnsgt', 'zb_black'],
      hanyuan: ['hyn_hunter', 'hyn_keeper', 'hyn_priest', 'hyn_host', 'hyn_barter', 'hyn_oiler'], hyn_cave: ['hyn_mother'] };
    const keys = (d) => Object.keys(LN_NP[d] || {}).filter(k => !k.startsWith('heart.'));
    // 一、每張圖的人：名字、平常話的數量與長短、同圖不重複、情境話夠多
    for (const m of MAPS4) {
      const defs = Object.keys(DEF).filter(d => DEF[d].map === m || (MAPS[m] && (MAPS[m].npcs || []).includes(d))), seen = new Map();
      const here = defs.length ? defs : Object.keys(DEF).filter(d => d.startsWith({ danhu: 'dh_', zhenbei: 'zb_', hanyuan: 'hyn_', hyn_cave: 'hyn_' }[m]));
      for (const d of here) {
        const D = DEF[d], L = (D.lines || []).concat(D.warm || []); if (!D.lines) continue;
        ok(D.n && D.n.length <= 5, d + ' 沒有名字 ' + D.n);
        for (const s of L) { if (typeof s !== 'string') continue; ok(s.length <= 30, d + ' 話太長：' + s); ok(!seen.has(s) || seen.get(s) === d, m + ' 同一句兩人說：' + s); seen.set(s, d); }
      }
      for (const d of KEY[m]) {
        const D = DEF[d]; ok(D, '沒有 ' + d); if (!D) continue;
        ok(D.lines.length >= 6 && D.lines.length <= 8 && (D.warm || []).length >= 3, d + ' 要角的話數不對 ' + D.lines.length + '/' + (D.warm || []).length);
        ok(keys(d).length >= 10, d + ' 情境話不到十條 ' + keys(d).length);
        ok(keys(d).some(k => /^revt\.bsx_/.test(k)) && keys(d).some(k => /^fest\./.test(k)) && keys(d).filter(k => k.startsWith('wx.')).length >= 2 && keys(d).filter(k => k.startsWith('you.')).length >= 2, d + ' 情境話缺層 ' + keys(d));
      }
    }
    for (const d in LN_NP) if (/^(dh_|zb_|hyn_)/.test(d)) for (const k in LN_NP[d]) for (const s of [].concat(LN_NP[d][k])) ok(s.length <= 30, d + '.' + k + ' 太長：' + s);
    // 二、看結果換話：事過了，幫過與沒幫過說的不一樣
    const ea = bsxEvAfter; let help = 1;
    bsxEvAfter = (id) => ({ ev: { id }, s: help ? { help: 'def' } : {}, after: 1 });
    const yes = LN_REG.danhu['revt.bsx_wall.post'].join(); help = 0; const no = LN_REG.danhu['revt.bsx_wall.post'].join();
    ok(yes !== no && yes.includes('外人') && !no.includes('外人'), '牆的事過後沒照結果換話 ' + yes + ' / ' + no);
    help = 1; ok(LN_REG.zhenbei['revt.bsx_grain.post'].join().includes('外人'), '斷糧過後幫過的話不對');
    bsxEvAfter = ea;
    // 三、情境話真的接得上：單狐、冰牆告急第一天，滕繡屏說牆上的事
    gotoMap('danhu', 60, 30); S.t = Math.floor(S.t / 1440) * 1440 + 600; headClose();
    window.REVT_FORCE = { id: 'bsx_wall', day: 1 };
    const T = S.ents.find(e => e.def === 'dh_innwife'); ok(T, '單狐沒有滕繡屏');
    if (T) ok(lnLines(T, lnCtx()).some(x => x.raw === '牆上要人？……你上去，替我看看西段。'), '牆的事沒接進滕繡屏的話 ' + lnLines(T, lnCtx()).map(x => x.raw).slice(0, 5));
    // 事件中在做事：白天站到牆根；站的地方走得到
    if (T) { const a = anchorOf(DEF.dh_innwife, 10); ok(a[1] === 30 && a[2] === 9, '牆的事當天滕繡屏沒去牆根 ' + a); }
    for (const id in BSX_BUSY) for (const m in BSX_BUSY[id]) { gotoMap(m, 60, 30); for (const d in BSX_BUSY[id][m]) { const [x, y] = BSX_BUSY[id][m][d]; ok(DEF[d] && passable(x, y), `${id} ${d} 站的地方走不到 ${x},${y}`); } }
    window.REVT_FORCE = null;
    // 四、一搭一唱：每圖指名六對、家常六句、每件事兩對；都在 18 字內
    const duo = CHAT_DUO.filter(d => MAPS4.includes(d[4]));
    for (const m of ['danhu', 'zhenbei', 'hanyuan']) {
      const D = duo.filter(d => d[4] === m);
      ok(D.filter(d => d[3] && d[3].includes('>')).length >= 6, m + ' 指名的對子不到六對');
      ok(D.filter(d => d[0] === 'any' && !d[3]).length >= 6, m + ' 家常不到六句');
      for (const ev of ['bsx_wall', 'bsx_grain', 'bsx_seal']) ok(D.filter(d => d[0] === 'rv_' + ev).length >= 2, m + ' ' + ev + ' 的對子不到兩對');
      for (const d of D) { ok(d[1].length <= 18 && d[2].length <= 18, '對子太長 ' + d[1] + d[2]); if (d[3] && d[3].includes('>')) d[3].split('>').forEach(x => ok(DEF[x], '對子指名的人不存在 ' + x)); }
    }
    gotoMap('zhenbei', 60, 30); const A = S.ents.find(e => e.def === 'zb_quarter'), B = S.ents.find(e => e.def === 'zb_clerk'), got = new Set();
    for (let i = 0; i < 400; i++) { const D = chatDuo(A, {}, B); if (D) got.add(D[0]); }
    ok([...got].some(s => s.includes('柴帳，你再對一遍')), '朱行遠對崔車馬的對子沒出現');
    ok(![...got].some(s => s.includes('冰幾寸')), '單狐的家常在鎮北城說了');
    // 五、心事：每圖四到六條、四種都有、跨圖兩條以上；兩段的接得上；連豹了結後獵戶攤便宜
    const HM = { danhu: [], zhenbei: [], hanyuan: [] };
    for (const d in HEART) { const m = ['danhu', 'zhenbei', 'hanyuan'].find(x => d.startsWith({ danhu: 'dh_', zhenbei: 'zb_', hanyuan: 'hyn_' }[x])); if (m) HM[m].push(d); }
    for (const m in HM) {
      ok(HM[m].length >= 4 && HM[m].length <= 7, m + ' 心事數不對 ' + HM[m].length);
      const ws = new Set(), all = (H) => H ? [H].concat(all(H.next)) : [];
      HM[m].forEach(d => all(HEART[d]).forEach(H => ws.add(Object.keys(H.want).find(k => ['give', 'tell', 'kill', 'at'].includes(k)))));
      ok(ws.size === 4, m + ' 心事沒有四種 ' + [...ws]); ok(HM[m].some(d => HEART[d].next), m + ' 沒有兩段的心事');
      HM[m].forEach(d => { ok(LN_NP[d]['heart.wait'] && LN_NP[d]['heart.done'], d + ' 缺 heart.wait／done'); all(HEART[d]).forEach(H => { const w = H.want; ok(w.give ? ITEMS[w.give] : w.tell ? DEF[w.tell] : w.kill ? FOE[w.kill] : MAPS[w.at[0]], d + ' 心事的目標不存在 ' + JSON.stringify(w)); }); });
    }
    const cross = Object.keys(HEART).filter(d => /^(dh_|zb_|hyn_)/.test(d)).filter(d => { const t = HEART[d].want.tell; return t && t.slice(0, 3) !== d.slice(0, 3); });
    ok(cross.length >= 2, '跨圖的心事不到兩條 ' + cross);
    gotoMap('danhu', 60, 30); const H = S.ents.find(e => e.def === 'dh_hunter'), at = (e) => { P.x = e.x; P.y = e.y + 1; };
    const ip = interactPanel; interactPanel = (e) => { at(e); ip(e); };
    H.aff = 20; interactPanel(H); headDo('ht_hear'); ok(S.heart.dh_hunter && S.heart.dh_hunter.st === 1, '連豹的心事聽不到');
    const mul = () => PRICE_MULTS.reduce((v, f) => v * f(H, 'bsx_langrou'), 1), m0 = mul();
    for (let i = 0; i < 3; i++) KILL_HOOKS.forEach(f => f({ k: 'mon', mon: 'dh_wolf', inv: [] }));
    interactPanel(H); headDo('ht_done'); ok(heartSt('dh_hunter') === 'done' && Math.abs(mul() / m0 - 0.85) < 1e-6, '連豹了結後狼肉沒便宜 ' + mul() / m0);
    // 兩段：滕繡屏 → 鎮北城的奚懷正 → 回來 → 牆頭
    const W = S.ents.find(e => e.def === 'dh_innwife'); W.aff = 20; interactPanel(W); headDo('ht_hear'); ok(htTellFor('zb_captain') === 'dh_innwife', '滕繡屏的話沒交到奚懷正身上');
    S.heart.dh_innwife.ok = 1; interactPanel(W); headDo('ht_done'); ok(heartSt('dh_innwife') === 'part', '滕繡屏第二段沒接上');
    W.aff = 40; interactPanel(W); headDo('ht_hear'); headClose(); P.x = 34; P.y = 7; passTime(2, {}); ok(htReady('dh_innwife'), '到了牆頭不算');
    interactPanel = ip;
    return fail;
  });
  const bad = r.concat(errs.map(e => '頁面錯誤：' + e));
  console.log(bad.length ? 'FAIL\n' + bad.join('\n') : 'PASS bsx_talk'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
