// 第 36 批 VC 南山南半的人（鎮南城、招搖鎮）：名字、話的數量、同圖不重複、每句 30 字內；三件事各有三個以上要角說自己的話；
// 每張圖走完一件心事（含兩段的、跨圖的）和了結後的好處；指名的一搭一唱說得出來、反過來不說；搶頭香的三個人真的在路上跑；走私販倒下照威嚇擲招不招。
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = [];
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const r = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }; headClose(); closePanel(); window.CHAT_OFF = 1;
    const T = (d, h) => (d - 1) * 1440 + Math.round(h * 60);
    const KEY = { zhennan: ['zn_general', 'zn_huoqi', 'zn_xiaowei', 'zn_drum', 'zn_shiling', 'zn_innkeep', 'zn_tong', 'zn_farmer'],
      zhaoyao: ['zy_crier', 'zy_star', 'zy_shipman', 'zy_wine', 'zy_inn', 'zy_fish', 'zy_herb', 'zy_fisher'] };
    const ent = (id) => S.ents.find(e => e.def === id), acts = (e) => talkOpts(e, 0).map(o => o.act), opt = (e, a) => talkOpts(e, 0).find(o => o.act === a);
    const ip = interactPanel; interactPanel = (e) => { if (e.st === 's') e.st = 'n'; P.x = e.x; P.y = e.y + 1; ip(e); };   // 跳了時間、人還沒醒：叫醒再說
    const go = (m) => { headClose(); closePanel(); if (mapId() !== m) gotoMap(m, 50, 40); };
    // ---------- 名字、數量、不重複、長度 ----------
    for (const m of ['zhennan', 'zhaoyao']) {
      go(m); const seen = {}, said = new Set();
      for (const e of S.ents.filter(x => x.k === 'npc' && DEF[x.def] && DEF[x.def].lines && /^(zn|zy)_/.test(x.def))) {
        const d = DEF[e.def], np = LN_NP[e.def] || {}, nk = Object.keys(np).length, L = d.lines.length, W = (d.warm || []).length, kid = lnKid(e);
        ok(d.n && !/[的兵]$/.test(d.n) && d.n.length <= 4, `${e.def} 沒有名字：${d.n}`);
        if (KEY[m].includes(e.def)) ok(L >= 6 && L <= 8 && W === 3 && nk >= 10, `要角 ${d.n} 話不夠：${L}/${W}/${nk}`);
        else if (kid) ok(L === 4, `小孩 ${d.n} 不是四句`);
        else if (d.guard) ok(L >= 3 && L <= 4, `站崗的 ${d.n} 不是 3–4 句`);
        else ok(L >= 4 && L <= 5 && W === 2 && nk >= 5, `住戶 ${d.n} 話不夠：${L}/${W}/${nk}`);
        if (KEY[m].includes(e.def)) ok(['revt.nsb_fleet.on', 'revt.nsb_pirate.on', 'revt.nsb_search.on'].every(k => np[k]), `要角 ${d.n} 三件事沒都有立場`);
        for (const s of d.lines.concat(d.warm || [], Object.values(np).flat())) {
          ok(s.length <= 30, `${d.n} 的話超過 30 字：${s}`);
          if (said.has(s) && seen[s] !== e.def) fail.push(`${m} 有兩句一樣：${s}`); said.add(s); seen[s] = seen[s] || e.def;
        }
        seen[d.n] && fail.push('同圖同名 ' + d.n); seen[d.n] = 1;
      }
      ok(KEY[m].every(k => ent(k)), m + ' 的要角不在圖上');
    }
    for (const k of ['nanshan', 'zhennan', 'zhaoyao']) ok(LN_REG[k] && Object.values(LN_REG[k]).flat().every(s => s.length <= 30), 'LN_REG.' + k + ' 沒寫或太長');
    ok(['spring', 'summer', 'autumn', 'winter', 'wx.rain', 'wx.hot'].every(k => LN_REG.nanshan[k]), '南山的季節天氣話不齊');
    // ---------- 三件事：至少三個要角說得出各自的話 ----------
    const EV = { nsb_fleet: 'zhaoyao', nsb_pirate: 'zhaoyao', nsb_search: 'zhennan' }, evOut = {};
    for (const id in EV) {
      go(EV[id]); S.t = T(20, 13); window.REVT_FORCE = { id, day: 1 };
      const said = new Set(), who = [];
      for (const k of KEY[EV[id]]) { const e = ent(k); if (!e) continue; const own = (LN_NP[k]['revt.' + id + '.on'] || []);
        const L = lnLines(e, lnCtx()).map(x => x.raw).filter(s => own.includes(s)); if (L.length) { who.push(DEF[k].n); L.forEach(s => said.add(s)); } }
      evOut[id] = who; ok(who.length >= 3 && said.size >= 3, `${id} 說得出自己話的要角不到三個：${who}`);
    }
    window.REVT_FORCE = null;
    // 海盜封港時招搖人人有立場
    ok(['zy_crier', 'zy_star', 'zy_shipman', 'zy_boat', 'zy_wine', 'zy_inn', 'zy_fish', 'zy_tax', 'zy_ghost', 'zy_herb', 'zy_fisher', 'zy_north', 'zy_qgx', 'zy_post'].every(k => LN_NP[k] && LN_NP[k]['revt.nsb_pirate.on']), '海盜封港時有招搖人沒立場');
    // ---------- 心事 ----------
    ok(Object.keys(HEART).filter(k => /^zn_/.test(k)).length >= 4 && Object.keys(HEART).filter(k => /^zy_/.test(k)).length >= 4, '心事不到每圖四件');
    const kinds = new Set(Object.keys(HEART).filter(k => /^(zn|zy)_/.test(k)).flatMap(k => { const o = []; for (let H = HEART[k]; H; H = H.next) o.push(Object.keys(H.want).find(x => x !== 'n' && x !== 'r' && x !== 'line')); return o; }));
    ok(['give', 'tell', 'kill', 'at'].every(x => kinds.has(x)), '四種 want 沒用齊 ' + [...kinds]);
    // 鎮南：許阿梅，兩段帶話；了結之後夜市攤主少收半成
    go('zhennan'); S.t = T(20, 21); P.gold = 500;
    const A = ent('zn_shiling'), tang = ent('zn_v_tang'), tong = ent('zn_v_tong'); ok(A && tang && tong, '找不到許阿梅或攤主');
    const p0 = buyPrice(tong, 'zn_candy');
    A.aff = 20; interactPanel(A); headDo('ht_hear'); ok(heartSt('zn_shiling') === 'wait', '許阿梅沒開口');
    interactPanel(tang); ok(acts(tang).includes('ht_tell'), '薛陸程沒有帶話'); headDo('ht_tell'); ok(/秤砣/.test(HEAD.line), '薛陸程的回話不對');
    interactPanel(A); headDo('ht_done'); ok(heartSt('zn_shiling') === 'part', '第一段沒了');
    A.aff = 40; interactPanel(A); headDo('ht_hear'); interactPanel(tong); headDo('ht_tell'); interactPanel(A); headDo('ht_done');
    ok(heartSt('zn_shiling') === 'done' && S.nsb.meiDone === 1, '許阿梅第二段沒了結');
    ok(buyPrice(tong, 'zn_candy') < p0 || p0 <= 2, `夜市攤主沒少收：${p0} → ${buyPrice(tong, 'zn_candy')}`);
    ok(lnLines(A, lnCtx()).some(x => (LN_NP.zn_shiling['heart.done'] || []).includes(x.raw)), '許阿梅了結之後沒有 heart.done 的話');
    // 溫福：去夜市街當中看一眼（地方走得到）
    const D = ent('zn_drum'); D.aff = 20; interactPanel(D); headDo('ht_hear'); headClose(); const w = HEART.zn_drum.want.at;
    ok(passable(w[1], w[2]) || freeNear(w[1], w[2]), '溫福要看的地方走不到'); P.x = w[1]; P.y = w[2]; passTime(1, {}); ok(htReady('zn_drum'), '到了夜市街不算');
    // 招搖：桂娘，兩段、跨圖（沉船灣口子 → 鎮南天星的周東市）
    go('zhaoyao'); S.t = T(21, 10); const G = ent('zy_wine'); G.aff = 30; interactPanel(G); headDo('ht_hear'); headClose();
    const wa = HEART.zy_wine.want.at; P.x = wa[1]; P.y = wa[2]; passTime(1, {}); ok(htReady('zy_wine'), '到了沉船灣口子不算');
    interactPanel(G); headDo('ht_done'); G.aff = 40; interactPanel(G); headDo('ht_hear'); ok(heartSt('zy_wine') === 'wait', '桂娘第二段沒開口');
    go('zhennan'); S.t = T(21, 20); const Z = ent('zn_star'); interactPanel(Z); ok(acts(Z).includes('ht_tell'), '周東市沒有帶話'); headDo('ht_tell'); ok(/青桂號/.test(HEAD.line), '周東市的回話不對');
    go('zhaoyao'); S.t = T(22, 10); const G2 = ent('zy_wine'), wine0 = countItem('zy_wine'); interactPanel(G2); headDo('ht_done');
    ok(heartSt('zy_wine') === 'done' && countItem('zy_wine') === wine0 + 2, '桂娘沒了結或沒送酒');
    // 范老三：交鹿蜀鬃，牌樓收價多半成
    const C = ent('zy_crier'), m0 = SELL_MULTS.reduce((m, f) => m * f(C, { id: 'zy_scallop', n: 1 }), 1);
    C.aff = 30; interactPanel(C); headDo('ht_hear'); addItem('zy_mane', 1); interactPanel(C); headDo('ht_done');
    const m1 = SELL_MULTS.reduce((m, f) => m * f(C, { id: 'zy_scallop', n: 1 }), 1);
    ok(heartSt('zy_crier') === 'done' && Math.abs(m1 / m0 - 1.05) < 1e-6, `范老三了結後牌樓沒多半成：${m0} → ${m1}`);
    // 阿漲：打兩條海蛇
    const F = ent('zy_fisher'); F.aff = 20; interactPanel(F); headDo('ht_hear');
    for (let i = 0; i < 2; i++) KILL_HOOKS.forEach(f => f({ k: 'mon', mon: 'nsb_snake', inv: [] })); ok(htReady('zy_fisher'), '打了兩條海蛇不能回報');
    // ---------- 指名的一搭一唱 ----------
    const duo = {};
    for (const [q, l1, , who, where] of CHAT_DUO.filter(x => x[3] && /^(zn|zy)_\w+>(zn|zy)_\w+$/.test(x[3]))) {
      go(where); const [a, bb] = who.split('>'), A1 = { def: a, k: 'npc' }, B1 = { def: bb, k: 'npc' }, c = q === 'any' ? {} : { [q]: 1 };
      let hit = 0, back = 0; for (let i = 0; i < 60; i++) { const D1 = chatDuo(A1, c, B1); if (D1 && D1[0].includes(l1)) hit++; const D2 = chatDuo(B1, c, A1); if (D2 && D2[0].includes(l1)) back++; }
      duo[who] = hit; ok(hit > 0, `指名的對子說不出來：${who} ${l1}`); ok(!back, `指名的對子反過來也說了：${who}`);
    }
    ok(Object.keys(duo).filter(k => /^zn_/.test(k)).length >= 6 && Object.keys(duo).filter(k => /^zy_/.test(k)).length >= 6, '指名的對子不到每圖六組');
    for (const m of ['zhennan', 'zhaoyao']) {
      ok(CHAT_DUO.filter(x => x[4] === m && !x[3] && !/^(rv_|nsb_)/.test(x[0])).length >= 6, m + ' 的本地家常不到六組');
      for (const id of m === 'zhennan' ? ['nsb_search', 'nsb_pirate', 'nsb_fleet'] : ['nsb_fleet', 'nsb_pirate', 'nsb_search']) ok(CHAT_DUO.filter(x => x[4] === m && x[0] === 'rv_' + id).length >= 2, `${m} 的 ${id} 對子不到兩組`);
      ok(CHAT_DUO.filter(x => x[4] === m).every(x => x[1].length <= 18 && x[2].length <= 18), m + ' 的一搭一唱有超過 18 字的');
    }
    // ---------- 搶頭香：三個有名字的人真的在路上跑 ----------
    go('zhaoyao'); const at0 = FLX.nsb_kaiy.at, y = nsbYear(); S.t = T(FLX.nsb_kaiy.at[1], 5.2) + (FLX.nsb_kaiy.at[0]) * SHL_DATA.TIME.SEASON_DAYS * 1440;
    const race = { on: flIs('nsb_kaiy') }; nsbRaceStart(); mapTick({});
    const R0 = [0, 1, 2].map(i => ent('nsb_run' + i)); race.names = R0.map(e => e && DEF[e.def].n);
    const pos0 = R0.map(e => e && [e.x, e.y]); for (let i = 0; i < 40; i++) { S.t++; mapTick({}); npcTurn(R0[0]); }
    const pos1 = R0.map(e => e && [e.x, e.y]); race.moved = pos0.map((q, i) => q && (q[0] !== pos1[i][0] || q[1] !== pos1[i][1]));
    race.ahead = Math.abs(pos1[0][0] - NSB_RACE.from[0]) + Math.abs(pos1[0][1] - NSB_RACE.from[1]) > Math.abs(pos1[2][0] - NSB_RACE.from[0]) + Math.abs(pos1[2][1] - NSB_RACE.from[1]);
    S.t = nsbRaceT(2) + 5; mapTick({}); const e0 = ent('nsb_run0'); race.end = e0 && Math.abs(e0.x - NSB_RACE.to[0]) + Math.abs(e0.y - NSB_RACE.to[1]);
    S.t = nsbRaceT(2) + 200; mapTick({}); race.gone = ![0, 1, 2].some(i => ent('nsb_run' + i));
    ok(race.on && race.names.join() === '漲水生,何小舵,阿貝', '跑者沒出來 ' + JSON.stringify(race));
    ok(race.moved.every(Boolean) && race.ahead && race.end <= 3 && race.gone, '跑者沒在跑或沒散 ' + JSON.stringify(race));
    // ---------- 走私販：照威嚇擲，不招也有線索 ----------
    const cu = nsbDS('cu'), r0 = threatP, md = S.map; S.map = 'nsbcu1';
    cu.know = 0; cu.chalk = 0; threatP = () => 0; KILL_HOOKS.forEach(f => f({ k: 'mon', mon: 'zn_smug', inv: [] }));
    const sm = { no: cu.know, chalk: cu.chalk }; threatP = () => 1; KILL_HOOKS.forEach(f => f({ k: 'mon', mon: 'zn_smug', inv: [] })); sm.yes = cu.know; threatP = r0; S.map = md;
    ok(sm.no === 0 && sm.chalk === 1 && sm.yes === 1, '走私販招不招不對 ' + JSON.stringify(sm));
    // ---------- 拍賣用鍵盤拍完：←→ 挑、空白開拍、X 不跟，落槌後游標跳到下一件 ----------
    go('zhaoyao'); window.NSB_FORCE = { au: 1 }; P.gold = 3000; nsbAuOpen(); const au = {}, btn = () => (panelEl.querySelector('[data-act="open"]') || {}).textContent || '';
    au.a = btn(); PANEL.key('ArrowRight'); au.b = btn(); PANEL.key('Space'); au.bid = !!panelEl.querySelector('[data-act="bid"]'); PANEL.key('KeyX'); au.c = btn(); au.sold = nsbAuS().sold.length;
    closePanel(); window.NSB_FORCE = null;
    ok(au.a !== au.b && au.bid && au.sold === 1 && au.c && au.c !== au.b, '拍賣的鍵盤不對 ' + JSON.stringify(au));
    return { fail, evOut, duo, race, sm };
  });
  const bad = r.fail.concat(errs.map(e => '頁面錯誤：' + e));
  console.log(JSON.stringify({ evOut: r.evOut, race: r.race, sm: r.sm }));
  console.log(bad.length ? 'FAIL\n' + bad.join('\n') : 'PASS nsb_talk'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
