// 第 36 批 VD 東山的人：名字不是職稱、話的份量（要角、住戶、站崗排隊、小孩）、同一張圖沒有重複的話、每句 30 字內、一搭一唱 18 字內；
// 三件事（大水、神像走了、香期）進行中至少三個要角說得出不同的話、過後照結局分；大水時扶桑坡能幫的三樣；
// 每張圖走完一件心事（兩段、跨圖）、每件心事的對象都在；指名的對子說得出來；沒有頁面錯誤
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = [];
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents, null, { timeout: 60000 });
  const fail = [], out = {};
  const run = async (fn, arg) => { try { const r = await p.evaluate(fn, arg); fail.push(...r.fail); Object.assign(out, r.out || {}); } catch (e) { fail.push('丟錯 ' + e.message.split('\n').slice(0, 3).join(' | ')); } };
  await p.evaluate(() => {
    headClose(); closePanel(); window.CHAT_OFF = 1;
    window.T = {
      KEY: { miaoqun: ['ds_tea', 'ds_bamboo', 'ds_cutter', 'ds_master', 'ds_appr', 'ds_head', 'ds_sweeper', 'ds_oldwife'],
        fusang: ['fsg_elder', 'fsg_grain', 'fsg_doc', 'fsg_team', 'fsg_porridge', 'fsg_scribe', 'fsg_mole', 'fsg_old'],
        zhendong: ['zd_general', 'zd_tunwei', 'zd_dianji', 'zd_duwei', 'zd_quarter', 'zd_innkeep', 'zd_fisher', 'zd_tea'] },
      // 站崗、排隊、臨時（3–4 句、沒有 warm）
      POST: ['ds_gatekeep', 'fsg_qing', 'fsg_q1', 'fsg_q2', 'fsg_q4', 'fsg_q5', 'fsg_hurt', 'zd_gw', 'zd_ge', 'zd_gs', 'zd_gate', 'zd_pat1', 'zd_pat2'],
      KID: ['ds_kid', 'fsg_q3', 'zd_kid'],
      at(d, h) { S.t = (d - 1) * 1440 + h * 60; SHL_TIME._force({ wx: 'clear' }); },
      start(id, k) { let n = 0; for (let d = 1; d < 3000; d++) { const e = revtAt('dongshan', d); if (e && e.id === id && e.start === d && n++ === (k || 0)) return d; } return 0; },
      go(m, x, y) { gotoMap(m, x, y); festSync(); npcSync(); festSync(); },
      npc(id) { return S.ents.find(e => e.def === id && !e.dead); },
      near(e) { const q = freeNear(e.x, e.y); P.x = q[0]; P.y = q[1]; },
      talk(id, act, arg) { const e = T.npc(id); if (!e) return null; T.near(e); interactPanel(e); const ok = !!(HEAD && HEAD.on && HEAD.on[act]); if (ok) headDo(act, arg); const l = HEAD && HEAD.line; headClose(); return ok ? l || '' : null; },
      strs(id) { const d = DEF[id], N = LN_NP[id] || {}; return [].concat(d.lines || [], d.warm || [], ...Object.keys(N).map(k => N[k] || [])); }
    };
  });

  // 1. 份量、名字、字數、同圖不重複
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const all = Object.keys(DEF).filter(id => /^(ds|fsg|zd)_/.test(id) && ['miaoqun', 'fusang', 'zhendong'].includes(DEF[id].map) && !FOE[id]);
    const kid = (id) => T.KID.includes(id), post = (id) => T.POST.includes(id), key = (id) => Object.values(T.KEY).flat().includes(id);
    out.people = all.length;
    for (const id of all) {
      const d = DEF[id], L = (d.lines || []).length, W = (d.warm || []).length, N = Object.keys(LN_NP[id] || {}).length;
      ok(id === 'fsg_hurt' || d.n && d.n !== d.role && !/的/.test(d.n) && !/^(哨兵|守兵|孩子|老婦|難民)$/.test(d.n), id + ' 的名字是職稱：' + d.n);
      if (key(id)) ok(L >= 6 && L <= 8 && W === 3 && N >= 10, `要角 ${d.n} 份量不夠 ${[L, W, N]}`);
      else if (kid(id)) ok(L === 4 && !W && !HEART[id], `小孩 ${d.n} 不對 ${[L, W]}`);
      else if (post(id)) ok(L >= 3 && L <= 4, `站崗排隊 ${d.n} 句數不對 ${L}`);
      else ok(L >= 4 && L <= 5 && W === 2 && N >= 5, `住戶 ${d.n} 份量不對 ${[L, W, N]}`);
      for (const s of T.strs(id)) ok(s.length <= 30, `${d.n} 的話太長：${s}`);
    }
    // 要角：三件事各有一句、在地的節、天氣兩個、時辰、對你兩個
    const FE = { miaoqun: 'dsx_lunzhi', fusang: 'dsx_wanshen', zhendong: 'dsx_shaijing' };
    for (const m in T.KEY) for (const id of T.KEY[m]) {
      const k = Object.keys(LN_NP[id]);
      ok(['dsx_flood', 'dsx_idolgo', 'dsx_xiangqi'].every(v => k.includes(`revt.${v}.on`)), DEF[id].n + ' 三件事沒都說');
      ok(k.some(x => x.startsWith(`fest.${FE[m]}`)), DEF[id].n + ' 沒說在地的節');
      ok(k.filter(x => x.startsWith('wx.')).length >= 2 && k.filter(x => x.startsWith('you.')).length >= 2 && k.some(x => /^(dawn|open|noon|dusk|close|night|late)$/.test(x)), DEF[id].n + ' 天氣、對你、時辰不齊');
    }
    // 同一張圖沒有兩個人說同一句（同一個人也不重複）
    for (const m of ['miaoqun', 'fusang', 'zhendong']) {
      const seen = {};
      for (const id of all.filter(i => DEF[i].map === m)) for (const s of new Set(T.strs(id))) { ok(!seen[s], `${m} 重複的話：${s}（${DEF[id].n}、${seen[s]}）`); seen[s] = DEF[id].n; }
    }
    for (const m of ['dongshan', 'miaoqun', 'fusang', 'zhendong']) for (const k in LN_REG[m]) for (const s of LN_REG[m][k] || []) ok(s.length <= 30, `${m} 當地的話太長：${s}`);
    // 一搭一唱：每句 18 字內；每張圖指名的 ≥6、不指名的本地家常 ≥6；每件事兩組
    const D = CHAT_DUO.filter(x => ['dongshan', 'miaoqun', 'fusang', 'zhendong'].includes(x[4]));
    for (const x of D) ok(x[1].length <= 18 && x[2].length <= 18, '一搭一唱太長：' + x[1] + '／' + x[2]);
    for (const m of ['miaoqun', 'fusang', 'zhendong']) {
      ok(D.filter(x => x[4] === m && x[3] && x[3].includes('>')).length >= 6, m + ' 指名的對子不夠');
      ok(D.filter(x => x[4] === m && !x[3]).length >= 6, m + ' 本地家常不夠');
    }
    for (const v of ['dsx_flood', 'dsx_idolgo', 'dsx_xiangqi']) ok(D.filter(x => x[0] === 'rv_' + v).length >= 2, v + ' 的一搭一唱不夠兩組');
    // 心事：每張圖 4–6 件、四種 want 都有、兩段的、對象都在
    const H = Object.keys(HEART).filter(id => /^(ds|fsg|zd)_/.test(id)), W = new Set();
    for (const m of ['miaoqun', 'fusang', 'zhendong']) { const n = H.filter(id => DEF[id].map === m).length; ok(n >= 4 && n <= 6, m + ' 心事件數 ' + n); }
    for (const id of H) for (let h = HEART[id]; h; h = h.next) {
      const w = h.want; W.add(Object.keys(w).find(k => ['give', 'tell', 'kill', 'at'].includes(k)));
      ok(w.give ? !!ITEMS[w.give] : w.tell ? !!DEF[w.tell] : w.kill ? !!FOE[w.kill] : !!MAPS[w.at[0]], id + ' 心事的對象不存在');
      ok(h.say.length <= 80 && h.done.length <= 60 && h.t.length <= 8, id + ' 心事的話太長');
      ok(!!(LN_NP[id] && LN_NP[id]['heart.wait'] && LN_NP[id]['heart.done']), DEF[id].n + ' 心事沒有放著、了結的話');
    }
    ok(W.size === 4, '四種 want 沒用齊 ' + [...W]); ok(H.filter(id => HEART[id].next).length >= 3, '兩段的心事不夠');
    out.hearts = H.length;
    return { fail, out };
  });

  // 2. 三件事：進行中至少三個要角說得出不同的話；過後照結局分
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const where = { dsx_flood: ['zhendong', 'fusang'], dsx_idolgo: ['miaoqun', 'fusang'], dsx_xiangqi: ['fusang'] }, xy = { miaoqun: [30, 40], fusang: [40, 50], zhendong: [50, 58] };
    for (const v in where) {
      const d = T.start(v); ok(d, v + ' 排不到'); T.at(d, 10);
      for (const m of where[v]) {
        T.go(m, ...xy[m]); const said = new Set();
        for (const id of T.KEY[m]) { const e = T.npc(id); if (!e) continue; e.aff = 0; const own = LN_NP[id][`revt.${v}.on`] || [], L = lnLines(e, lnCtx()); const hit = L.find(x => own.includes(x.raw)); if (hit) said.add(hit.raw); }
        out[v + '@' + m] = said.size; ok(said.size >= 3, `${v} 在 ${m} 說得出的要角不到三個（${said.size}）`);
      }
    }
    // 神像走了：抬回、送萬神堂、由它去，三種結局說的不一樣
    const d = T.start('dsx_idolgo'), e = revtAt('dongshan', d); T.at(e.end, 10); T.go('miaoqun', 30, 40);   // end 是過後第一天；再晚一天，下一件事可能已經在「兩天內要來」，大家改說那件
    const res = {}; for (const r of ['ds', 'ws', 'go']) { dsxEv(e).res = r; res[r] = (LN_NP.ds_oldwife['revt.dsx_idolgo.post'] || [])[0]; }
    out.idolPost = res; ok(res.ds && res.ws && res.go && new Set(Object.values(res)).size === 3, '神像走了過後三種結局說的一樣');
    const ow = T.npc('ds_oldwife'); dsxEv(e).res = 'go'; ok(lnLines(ow, lnCtx()).some(x => x.raw === res.go), '過後東方萱沒說座空了');
    ok(JSON.stringify(anchorOf(DEF.ds_oldwife, 10)).length && anchorOf(DEF.ds_oldwife, 10)[1] === DS_TP[igTemple(e)].x0 + 4, '東方萱沒站到空座前');
    // 大水：守住、決堤、你在扶桑坡幫過，說的不一樣
    const f = revtAt('dongshan', T.start('dsx_flood')); T.at(f.end + 1, 10);
    window.DSX_FORCE = { broke: true }; const br = LN_NP.zd_tunwei['revt.dsx_flood.post'][0]; window.DSX_FORCE = { broke: false }; const hd = LN_NP.zd_tunwei['revt.dsx_flood.post'][0];
    dsxEv(f).fsg = { ditch: f.start }; const hp = LN_NP.fsg_team['revt.dsx_flood.post'][0]; delete dsxEv(f).fsg; const nh = LN_NP.fsg_team['revt.dsx_flood.post'][0]; window.DSX_FORCE = null;
    ok(br !== hd && hp !== nh && /下過溝/.test(hp), '大水過後的話沒照結局分 ' + [br, hd, hp, nh]);
    // 香期：粥斷了沒
    S.dsx.xqMem = 'bad'; const xb = LN_NP.fsg_porridge['revt.dsx_xiangqi.post'][0]; S.dsx.xqMem = 'good'; ok(xb !== LN_NP.fsg_porridge['revt.dsx_xiangqi.post'][0], '香期過後沒照結局分');
    return { fail, out };
  });

  // 3. 大水時扶桑坡能幫的三樣
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const d = T.start('dsx_flood'); T.at(d, 9); T.go('fusang', 40, 50); P.fat = 0; P.hp = maxHp(); P.sat = 90; const e = revtOn('dsx_flood');
    S.ents = S.ents.filter(x => x.k !== 'mon');   // 坡下的饑民會打過來：這裡只測幫忙
    const r0 = repOf('wanshen');
    for (const [id, k] of [['fsg_elder', 'shed'], ['fsg_doc', 'doc'], ['fsg_team', 'ditch']]) {
      const n = T.npc(id); ok(n, id + ' 不在'); if (!n) continue; T.near(n);
      const o = talkOpts(n, 0).find(x => x.act === 'dsx_fldfsg'); ok(o && o.arg === k, DEF[id].n + ' 大水時沒有幫忙的選項');
      const l = T.talk(id, 'dsx_fldfsg', k); ok(l !== null, DEF[id].n + ' 幫忙按不下去');
      // 測試裡 actRing 直接跑完（ACT_FAST）
      ok((dsxEv(e).fsg || {})[k] === day(), DEF[id].n + ' 幫忙沒記下');
      ok(talkOpts(n, 0).find(x => x.act === 'dsx_fldfsg').dis, DEF[id].n + ' 同一天能幫兩次'); P.fat = 0;
    }
    out.wanshen = repOf('wanshen') - r0; ok(out.wanshen >= 4, '萬神教聲望沒加 ' + out.wanshen);
    T.at(d + 6, 9); T.go('fusang', 40, 50); ok(!talkOpts(T.npc('fsg_doc'), 0).some(x => x.act === 'dsx_fldfsg'), '大水過了還能幫');
    return { fail, out };
  });

  // 4. 心事走到尾：每張圖一件（東方萱兩段跨到鎮東城再回空桑古廟；葉蘅兩段；連定北兩段）
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    T.at(400, 10); P.fat = 0; P.hp = maxHp();
    const step = (id, act, m, xy) => { if (m && mapId() !== m) T.go(m, ...xy); const l = T.talk(id, act); ok(l !== null, `${DEF[id] && DEF[id].n} 沒有「${act}」`); return l; };
    const visit = (m, x, y) => { if (mapId() !== m) T.go(m, x, y); const q = freeNear(x, y); P.x = q[0]; P.y = q[1]; passTime(1, {}); };
    // 廢廟群：東方萱
    T.go('miaoqun', 30, 40); let e = T.npc('ds_oldwife'); e.aff = 15;
    ok(heartMark(e), '東方萱頭上沒有小紅心'); step('ds_oldwife', 'ht_hear');
    ok(lnLines(e, lnCtx()).some(x => LN_NP.ds_oldwife['heart.wait'].includes(x.raw)), '東方萱放著的時候沒說 heart.wait');
    step('zd_farm1', 'ht_tell', 'zhendong', [50, 58]); step('ds_oldwife', 'ht_done', 'miaoqun', [30, 40]);
    e = T.npc('ds_oldwife'); ok(heartSt('ds_oldwife') === 'part', '東方萱第一段沒了結 ' + heartSt('ds_oldwife'));
    e.aff = Math.max(e.aff, 30); step('ds_oldwife', 'ht_hear'); const w = HEART.ds_oldwife.next.want.at; visit(...w);
    ok(htReady('ds_oldwife'), '到了空桑古廟沒算數'); step('ds_oldwife', 'ht_done', 'miaoqun', [30, 40]); ok(heartSt('ds_oldwife') === 'done', '東方萱沒走到尾');
    ok(lnLines(T.npc('ds_oldwife'), lnCtx()).some(x => LN_NP.ds_oldwife['heart.done'].includes(x.raw)), '了結之後沒說 heart.done');
    // 扶桑坡：葉蘅
    T.go('fusang', 40, 50); e = T.npc('fsg_doc'); e.aff = 15; step('fsg_doc', 'ht_hear'); addItem('herb_zx', 3); step('fsg_doc', 'ht_done');
    e.aff = Math.max(e.aff, 30); step('fsg_doc', 'ht_hear'); step('fsg_q4', 'ht_tell'); step('fsg_doc', 'ht_done'); ok(heartSt('fsg_doc') === 'done', '葉蘅沒走到尾');
    // 鎮東城：連定北
    T.go('zhendong', 50, 58); e = T.npc('zd_tunwei'); e.aff = 15; step('zd_tunwei', 'ht_hear'); addItem('r_dsx_chafan', 1); step('zd_tunwei', 'ht_done');
    e.aff = Math.max(e.aff, 30); step('zd_tunwei', 'ht_hear'); step('zd_quarter', 'ht_tell'); step('zd_tunwei', 'ht_done'); ok(heartSt('zd_tunwei') === 'done', '連定北沒走到尾');
    // 去看一眼的地方：都走得到
    for (const id in HEART) for (let h = HEART[id]; h; h = h.next) if (h.want.at && /^(ds|fsg|zd)_/.test(id)) {
      const [m, x, y] = h.want.at; if (mapId() !== m) T.go(m, x, y); const q = freeNear(x, y); ok(q && Math.abs(q[0] - x) + Math.abs(q[1] - y) <= (h.want.r || 2), `${DEF[id].n} 要去看的地方站不上去 ${[m, x, y]}`);
    }
    // 打倒的：解阿麥要兩個盜廟賊
    T.go('miaoqun', 30, 40); e = T.npc('ds_sweeper'); e.aff = 15; step('ds_sweeper', 'ht_hear');
    for (let i = 0; i < 2; i++) KILL_HOOKS.forEach(f => { try { f({ k: 'mon', mon: 'ds_thief', x: P.x, y: P.y }); } catch (er) { /* 別的掛點要真的敵人 */ } }); ok(htReady('ds_sweeper'), '打倒盜廟賊沒算');
    // 學菜：阿嬤教桑葚粥
    T.go('fusang', 40, 50); e = T.npc('fsg_porridge'); e.aff = 15; step('fsg_porridge', 'ht_hear'); addItem('dsx_shen', 3); step('fsg_porridge', 'ht_done'); ok(learned().includes('r_dsx_shenzhou'), '阿嬤沒教桑葚粥');
    out.heartDone = Object.keys(S.heart).filter(k => heartSt(k) === 'done');
    return { fail, out };
  });

  // 5. 指名的對子說得出來（兩個人都在的時候）
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    T.at(401, 10); let n = 0;
    for (const m of ['miaoqun', 'fusang', 'zhendong']) {
      T.go(m, 30, 40);
      for (const x of CHAT_DUO.filter(x => x[4] === m && x[0] === 'any' && x[3] && x[3].includes('>'))) {
        const [a, b2] = x[3].split('>'), A = T.npc(a), B = T.npc(b2); if (!A || !B) continue;
        let seen = false; for (let i = 0; i < 300 && !seen; i++) { const D = chatDuo(A, {}, B); if (D && D[0].includes(x[1].replace(/[。！？]$/, ''))) seen = true; }
        ok(seen, `${DEF[a].n}對${DEF[b2].n}的對子說不出來：${x[1]}`); n++;
        let rev = false; for (let i = 0; i < 100; i++) { const D = chatDuo(B, {}, A); if (D && D[0].includes(x[1].replace(/[。！？]$/, ''))) rev = true; } ok(!rev || CHAT_DUO.some(y => y[3] === b2 + '>' + a && y[1] === x[1]), '對子反過來也說了：' + x[1]);
      }
    }
    out.pairs = n; ok(n >= 18, '試到的對子太少 ' + n);
    return { fail, out };
  });

  console.log(JSON.stringify(out));
  const all = fail.concat(errs);
  console.log(all.length ? 'FAIL ' + JSON.stringify(all, null, 1) : 'dsx_talk ok');
  await b.close(); process.exit(all.length ? 1 : 0);
})();
