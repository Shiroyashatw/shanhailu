// V2-R1 各族的日常與特色活動（race_life.js）：各族照自己的習慣過、同族時段不同、七個地方的活動有人有站位、玩家參加一天一次、雨天取消、孩子離遠、WK_OFF 回原樣。
// 用法：node v2/tests/racelife.js
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const b = await chromium.launch(), errs = []; let fails = 0;
  const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; let s = 77; Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'), { timeout: 180000 }); await p.waitForFunction(() => typeof S !== 'undefined' && S && P && typeof wkrTurn === 'function', null, { timeout: 180000 });
  const ev = (f, a) => p.evaluate(f, a);
  await ev(() => {
    LV_PAUSE = 1; window.CHAT_OFF = 1; window.FW = 'clear'; SHL_TIME.weatherHere = () => window.FW; S.seed = 12345;
    window.go = (m, dx = 0, dy = 6) => {   // 到那張圖，站在場子旁邊
      if (PANEL) closePanel(); headClose(); P.wanted = 0; const c = WKR_A[m] ? WKR_A[m].c : [50, 40];
      gotoMap(m, c[0], c[1]); let q = null; for (let r = 0; r < 12 && !q; r++) for (let j = -r; j <= r && !q; j++) for (let i = -r; i <= r && !q; i++) if (passable(c[0] + dx + i, c[1] + dy + j, P) && !entAt(c[0] + dx + i, c[1] + dy + j)) q = [c[0] + dx + i, c[1] + dy + j]; [P.x, P.y] = q;
    };
    window.at = (d, m) => {   // 第 d 天的第 m 分；人照作息站好
      S.t = d * 1440 + m; npcSync(); for (const e of S.ents) if (e.k === 'npc' && !e.follow) { const d = DEF[e.def]; if (!d || !d.sched) continue; const a = d.sleep && inHours(hour(), d.sleep) ? (d.bed || d.pos) : anchorOf(d, hour()).slice(1, 3); e._path = null; e.st = 'n'; if (passable(a[0], a[1], e) && !entAt(a[0], a[1])) { e.x = a[0]; e.y = a[1]; } }
      for (const e of S.ents) delete e._wkr; WKR_T.t = -999; wkrTick();
    };
    window.step = () => { P.hp = maxHp(); P.sat = 80; P.fat = P.cold = 0; S.ents = S.ents.filter(e => e.k !== 'mon'); if (S.pw) S.pw.list = []; if (PANEL) closePanel(); S.arrest = null; passTime(2, { safe: 1 }); };
  });
  const MAPS7 = ['qingqiu', 'hanyuan', 'xibei', 'yanzhou', 'heishui', 'qigong', 'miaoqun'], did = {}, plan = {}, bad = [];
  for (const m of MAPS7) {
    const r = await ev((m) => {
      go(m, 0, 9); at(45, 190); const H = {}, D = new Set(), N = {}, bad = [], hum = new Set(); let max = 0, on = 0;
      for (let i = 0; i < 700; i++) {
        step(); const W = wkrTick();
        for (const e of S.ents) { if (e.k !== 'npc') continue; const r = e._wkr; if (r && r.race) { if (r.race !== raceOf(e)) bad.push('族不對 ' + e.def); H[e.def] = r; for (const q of r.L) if (q.did) D.add(r.race + ':' + q.k); } if (raceOf(e) === 'human' && r && r.race) hum.add(e.def); }
        if (W.on) {
          on++; const A = W.act.A, L = S.ents.filter(e => W.act.at.has(e.def) && wkrPosed(e)); max = Math.max(max, L.length);
          if (new Set(L.map(e => K(e.x, e.y))).size !== L.length) bad.push('疊格');
          for (const e of L) if (DIRS.some(([dx, dy]) => OB[K(e.x + dx, e.y + dy)] === O.DOOR)) bad.push('堵門 ' + e.def);
          for (const e of S.ents) if (childIs(e) && /kuafu|yanhuo/.test(A.r) && Math.abs(e.x - A.c[0]) + Math.abs(e.y - A.c[1]) <= 4) bad.push('孩子太近 ' + e.def);
        }
      }
      const all = S.ents.filter(e => e.k === 'npc' && raceOf(e) === WKR_A[m].r && !childIs(e)).length;
      return { H: Object.fromEntries(Object.entries(H).map(([k, r]) => [k, [r.race, r.L.filter(q => q.k !== 'act').map(q => q.k + q.s).join()]])), D: [...D], bad: [...new Set(bad)], hum: hum.size, max, on, own: WKR_T.act.own, all };
    }, m);
    for (const x of r.D) (did[x.split(':')[0]] = did[x.split(':')[0]] || new Set()).add(x.split(':')[1]); for (const k in r.H) (plan[r.H[k][0]] = plan[r.H[k][0]] || []).push(r.H[k][1]); bad.push(...r.bad.map(x => m + x));
    ok(r.max >= 3 && r.max <= 8 && r.on >= 30, `${m} 的活動：開 ${r.on} 拍，最多 ${r.max} 人在位（本族 ${r.own}／${r.all}）`);
    ok(!r.hum, `${m} 的人族沒有排`);
  }
  ok(!bad.length, '習慣都是自己族的、不疊格、不堵門、孩子離角力與火四格以上 ' + bad.slice(0, 5));
  const own = await ev(() => Object.fromEntries(Object.entries(WKR_H).map(([r, L]) => [r, L.map(x => x[0]).concat('act')])));
  for (const r in own) ok(did[r] && did[r].size >= 1 && [...did[r]].every(k => own[r].includes(k)), `${r} 做了：${[...(did[r] || [])]}`);
  for (const r of ['fox', 'yanhuo', 'qigong', 'maomin', 'baimin']) { const L = plan[r].filter(Boolean); ok(new Set(L).size >= Math.min(L.length, 2), `${r} 同族時段不全一樣（${new Set(L).size}/${L.length}）`); }

  // 晚睡：同一個時候，狐民還醒著、同鎮的人族睡了
  let r = await ev(() => { go('qingqiu', 0, 3); at(45, 1180); let a = 0; for (let i = 0; i < 45; i++) step(); const e = S.ents.find(e => e.def === 'qq2_oldw'); return [S.t % 1440, e.st, inHours(folkHour(DEF.qq2_oldw), DEF.qq2_oldw.sleep)]; });
  ok(r[1] !== 's' && r[2], '狐民過了睡覺時間還醒著 ' + r);

  // 玩家參加：七族各一次，有效果；同一天第二次沒有；隔兩天效果退掉
  for (const [m, t] of [['qingqiu', 1370], ['hanyuan', 440], ['yanzhou', 1170], ['heishui', 400], ['qigong', 880], ['miaoqun', 880]]) {
    r = await ev(([m, t]) => {
      delete S.wkr; P.gold = 100; go(m, 0, 9); at(47, t - 20); let W, e; for (let i = 0; i < 30 && !e; i++) { step(); W = wkrTick(); if (i > 3) e = S.ents.find(e => W.act.at.has(e.def) && W.act.at.get(e.def).i < W.act.own && wkrPosed(e)); } if (!e) return ['沒有主事的人', W.on];
      const L = WK_TALK.flatMap(f => f(e) || []).filter(x => x.act === 'wkr_join'), base = [attrVal('kou'), carryCap(), xxSum('rc'), xxSum('spd'), affixSum('gather'), countItem('dsx_xun')], R0 = Math.random; Math.random = () => 0; P.cold = 40; const t0 = S.t; try { WK_ON.wkr_join.call({}, e, {}); } finally { Math.random = R0; }
      const now = [attrVal('kou'), carryCap(), xxSum('rc'), xxSum('spd'), affixSum('gather'), countItem('dsx_xun')], tag = /月下會|角力|吐火戲|晨唱|試車|曬山貨/.test(stirTags()), k = S.wkr && S.wkr.k, mins = S.t - t0;
      WK_ON.wkr_join.call({}, e, {}); const two = S.t - t0 - mins; const dis = WK_TALK.flatMap(f => f(e) || []).filter(x => x.act === 'wkr_join').every(x => x.dis), s1 = serialize(), save = typeof s1 === 'string' ? s1 : JSON.stringify(s1); S.t += 2900; const gone = !wkrFx(k); S.t -= 2900;
      return { n: L.length, dis0: L[0] && !!L[0].dis, k, race: W.act.A.r, diff: now.map((v, i) => +(v - base[i]).toFixed(1)), tag, mins, two, dis, gone, clean: !/_wk[rpgo]/.test(save) && save.includes('"wkr"'), cold: P.cold };
    }, [m, t]);
    ok(r.n === 1 && !r.dis0 && r.k === r.race && (r.tag || r.k === 'kuafu') && r.mins > 0 && r.mins <= 30 && (/qigong|kuafu/.test(r.k) || r.diff.some(v => v > 0)) && !r.two && r.dis && r.gone && r.clean, `${m} 參加一次有好處、第二次沒有、會退、存檔乾淨 ${JSON.stringify(r)}`);
  }
  // 月下會：正走上前、還沒站定的主事的人，也點得到「參加」（V2-O3；原本只有站定的那幾步點得到）
  r = await ev(() => { delete S.wkr; go('qingqiu', 0, 9); at(47, 1350); const seen = new Set(); let walk = 0, no = 0; for (let i = 0; i < 60; i++) { step(); const W = wkrTick(); if (!W.on) continue;
    for (const e of S.ents) { const a = W.act.at.get(e.def); if (!a || a.i >= W.act.own || e.st !== 'n') continue; if (wkrPosed(e)) { seen.add(e); continue; } if (!seen.has(e) || mdist(e, { x: W.act.A.c[0], y: W.act.A.c[1] }) > 6) continue; walk++; if (!WK_TALK.flatMap(f => f(e) || []).some(x => x.act === 'wkr_join')) no++; } } return [walk, no]; });
  ok(r[0] > 0 && r[1] === 0, '月下會：走上前的人也點得到參加 ' + r);
  r = await ev(() => { const f = () => { const o = craftOdds({ sk: 'yao', method: 'fire', input: {} }, { mut: 0 }, { rareMats: 0, pts: {}, tier: null }, null, 'cf_hp'); return o.white === undefined ? 0 : o.white; }; S.wkr = { d: 0, k: 'qigong', u: S.t + 99 }; const a = f(); S.wkr.u = 0; const b = f(); delete S.wkr; return [a, b]; });
  ok(r[0] < r[1], '試車：打造高一級的機會多一點 ' + r);
  r = await ev(() => { let w = 0, c = 0; for (let i = 0; i < 60; i++) { delete S.wkr; const a = carryCap(); wkrGain('kuafu'); if (S.wkr.u > S.t) { w++; if (carryCap() > a) c++; } } delete S.wkr; return [w, c]; });
  ok(r[0] > 5 && r[0] < 58 && r[1] === r[0], '角力：有輸有贏，贏了負重多一點 ' + r);
  // 白民：跟著趕到地方才算
  r = await ev(() => { delete S.wkr; S.mount = null; go('xibei', 0, 3); at(46, 402); step(); step(); const W = wkrTick(), e = S.ents.find(e => W.act.at.has(e.def)); WK_ON.wkr_join.call({}, e, {}); const w = !!(S.wkr && S.wkr.w), early = S.wkr && S.wkr.d === W.D; for (let i = 0; i < 40 && S.wkr.w; i++) { P.x = 36; P.y = 65; step(); } return [w, early, S.wkr]; });
  ok(r[0] && !r[1] && r[2].k === 'baimin' && r[2].tame, '放牧：跟到草地才算幫了忙 ' + JSON.stringify(r));

  // 雨天：戶外的都取消，寒淵下雪照做；厭火、羽民躲進屋
  r = await ev(() => { const o = {}; for (const m in WKR_A) { const A = WKR_A[m]; gotoMap(m, ...A.c); for (const w of ['rain', 'snow']) { window.FW = w; at(47, A.win[0] + (w === 'snow' ? 24 : 20)); o[m + w] = wkrTick().on; } } window.FW = 'clear'; return o; });
  ok(Object.entries(r).every(([k, v]) => v === (/^(hanyuan|danhu)snow$/.test(k) ? 1 : 0)), '下雨都取消，只有夸父下雪照做 ' + JSON.stringify(r));
  r = await ev(() => { window.FW = 'rain'; go('yanzhou', 0, 9); at(48, 700); for (let i = 0; i < 60; i++) step(); const L = S.ents.filter(e => e.k === 'npc' && wkrWho(e, DEF[e.def]) === 'yanhuo' && wkrShut(DEF[e.def], WKR_T.M)), n = L.filter(e => BIN[K(e.x, e.y)] >= 0).length; window.FW = 'clear'; return [n, L.length]; });
  ok(r[1] && r[0] >= Math.ceil(r[1] / 2), '下雨：厭火人躲進屋 ' + r);
  r = await ev(() => { window.FW = 'rain'; const o = []; for (const m of ['yanzhou', 'zhennan', 'zhenbei']) { go(m); at(48, 1000); for (let i = 0; i < 300; i++) step(); for (const e of S.ents) if (e.k === 'npc' && ['yanhuo', 'yumin'].includes(wkrWho(e, DEF[e.def])) && inHours((folkHour(DEF[e.def]) + 23) % 24, DEF[e.def].sleep) && e.st !== 's') o.push(e.def); o.push(S.t % 1440); } window.FW = 'clear'; return o; });
  ok(r.every(v => typeof v === 'number'), '下雨的半夜，厭火人、羽民都在床上 ' + r);
  // 夜裡的月下會只在月圓前後
  r = await ev(() => { go('qingqiu'); return [45, 47, 32, 58].map(d => { at(d, 1360); return wkrTick().on; }); });
  ok(r[0] && r[1] && !r[2] && !r[3], '月下會只在月圓前後 ' + r);
  // 孩子：場子開著時會走開
  r = await ev(() => { const o = []; for (const [m, t] of [['hanyuan', 440], ['yanzhou', 1170]]) { go(m, 0, 9); at(47, t); const e = S.ents.find(childIs), A = WKR_A[m]; if (!e) { o.push(-1); continue; } let n = 0; for (const [i, j] of [[2, 1], [2, 2], [-2, 1], [-2, 2]]) if (!n && passable(A.c[0] + i, A.c[1] + j, e) && !entAt(A.c[0] + i, A.c[1] + j)) { e.x = A.c[0] + i; e.y = A.c[1] + j; n = 1; } e.st = 'n'; for (let i = 0; i < 8; i++) step(); o.push(Math.abs(e.x - A.c[0]) + Math.abs(e.y - A.c[1])); } return o; });
  ok(r.every(v => v > 4), '孩子走離角力、火塘 ' + r);
  // 當地有節：活動不辦、習慣讓開
  r = await ev(() => { go('hanyuan', 0, 9); const o = []; for (const f of [0, 1]) { at(47, 380); if (f) { WKR_T.fl = 'test'; WKR_T.wt = S.t / 10 | 0; WKR_T.t = S.t - 2; wkrTick(); } o.push([wkrTick().on, S.ents.filter(e => e.k === 'npc' && wkrTurn(e, DEF[e.def])).length]); } return o; });
  ok(r[0][0] && r[0][1] && !r[1][0] && !r[1][1], '當地有節就讓開 ' + JSON.stringify(r));
  // 總開關
  r = await ev(() => { go('qigong', 0, 9); at(47, 870); for (let i = 0; i < 6; i++) step(); const e = S.ents.find(e => wkrPosed(e)); window.WK_OFF = 1; const o = [!!e, S.ents.every(e => e.k !== 'npc' || !wkrTurn(e, DEF[e.def])), S.ents.every(e => !wkrPosed(e)), WK_TALK.flatMap(f => f(e) || []).every(x => x.act !== 'wkr_join'), !wkrShow()]; window.WK_OFF = 0; return o; });
  ok(r.every(Boolean), 'WK_OFF：都回原樣 ' + r);
  ok(!errs.length, '沒有錯誤 ' + errs.slice(0, 3));
  await b.close(); console.log(fails ? `${fails} 項沒過` : '全過'); process.exit(fails ? 1 : 0);
})();
