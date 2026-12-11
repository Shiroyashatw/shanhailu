// 第 36 批 VE：崑崙丘、三危、霧宮的人（klx_talk.js、klx_heart.js、map_*.js 的 lines／warm）與三件事的打磨（klx_evt.js）。
// 查：每個住戶照分級的數量、名字不是純職稱、同一張圖沒有兩句一樣、每句不超過 30 字；三件事強制之後至少三個要角說得出不同的話；
// 每張圖一件心事從頭走到尾（兩段的、跨圖的、打倒的）；指名的一搭一唱；血月只在你知道的時候少人、少的不是要角；大朝聖裡有戴安兒、嚴小路。
// 用法：node v2/tests/klx_talk.js [--shots]
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const SHOTS = process.argv.includes('--shots'), DIR = '/tmp/claude-0/s/256272881378/scratchpad/ve';
(async () => {
  const b = await chromium.launch(), errs = [];
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: SHOTS ? 2 : 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const fail = [];
  const ev = async (fn) => { const r = await p.evaluate(fn); if (Array.isArray(r)) fail.push(...r); return r; };
  const shot = async (n) => { if (!SHOTS) return; fs.mkdirSync(DIR, { recursive: true }); await p.waitForTimeout(250); await p.screenshot({ path: path.join(DIR, n + '.png') }); };
  await ev(() => {
    const f = [], ok = (c, m) => { if (!c) f.push(m); };
    DYN_ON = false; newGame(); closePanel(); headClose(); window.CHAT_OFF = 1; SHL_TIME._force({ wx: 'clear' });
    window.T = { calm: () => { const c = lnCtx(); for (const k of ['rv', 'fest', 'festPre', 'festPost', 'evt']) delete c[k]; c.fz = []; return c; }, ent: (id) => S.ents.find(e => e.def === id), day: () => { S.t = Math.floor(S.t / 1440) * 1440 + 1440 + 10 * 60; }, clear: () => { for (const e of S.ents) if (e.k === 'mon') e.dead = 1; } };
    // 1. 分級與數量
    const MAPS3 = { kunlun: /^kl_/, sanwei: /^sw3_/, wugong: /^wg3_/ }, ALL = {};
    const TIME = ['dawn', 'open', 'noon', 'dusk', 'close', 'night', 'late'];
    for (const m in MAPS3) {
      gotoMap(m, m === 'wugong' ? DEF.wg3_host.pos[0] : 50, m === 'wugong' ? DEF.wg3_host.pos[1] + 1 : 40); T.day(); T.clear(); npcSync();
      const res = S.ents.filter(e => e.k === 'npc' && MAPS3[m].test(e.def) && !DEF[e.def].klxEv);
      ok(res.length >= 5, m + ' 住戶太少 ' + res.length);
      const strs = [];
      for (const e of res) {
        const id = e.def, d = DEF[id], tier = KLX_TIER[id], np = LN_NP[id] || {}, keys = Object.keys(np);
        ok(tier, id + ' 沒分級'); if (!tier) continue;
        const nl = (d.lines || []).length, nw = (d.warm || []).length;
        if (tier === 'main') {
          ok(d.n && d.n !== d.role && !/(的|兵|官)$/.test(d.n), id + ' 要角的名字是職稱：' + d.n);
          ok(nl >= 6 && nl <= 8, id + ' 要角平常話 ' + nl); ok(nw === 3, id + ' 要角熟了的話 ' + nw);
          ok(keys.length >= 10, id + ' 要角情境話只有 ' + keys.length + ' 個鍵');
          for (const r of ['klx_redmoon', 'klx_bluebird', 'klx_pilgrim']) ok(keys.some(k => k.startsWith('revt.' + r)), id + ' 對 ' + r + ' 沒話');
          ok(keys.some(k => k.startsWith('fest.')), id + ' 沒有節的話'); ok(keys.filter(k => k.startsWith('wx.')).length >= 2 || m === 'wugong', id + ' 天氣的話不到兩個');
          ok(keys.some(k => TIME.includes(k)), id + ' 沒有時辰的話'); ok(keys.filter(k => k.startsWith('you.')).length >= 2, id + ' you.* 不到兩個');
        } else if (tier === 'folk') {
          ok(nl >= 4 && nl <= 5, id + ' 一般住戶平常話 ' + nl); ok(nw === 2, id + ' 一般住戶熟了的話 ' + nw); ok(keys.length >= 5, id + ' 一般住戶情境話 ' + keys.length);
        } else {
          ok(nl >= 3 && nl <= 4 && new Set(d.lines).size === nl, id + ' 站崗的話 ' + nl); ok(!nw, id + ' 站崗的有熟了的話');
        }
        for (const s of (d.lines || []).concat(d.warm || [])) strs.push([id, s]);
        for (const k of keys) for (const s of np[k]) strs.push([id + ':' + k, s]);
      }
      for (const k in (LN_REG[m] || {})) for (const s of LN_REG[m][k]) strs.push(['reg:' + k, s]);
      const seen = {};
      for (const [who, s] of strs) {
        ok(s.length <= 30, `${who} 超過 30 字：${s}`); ok(!/不是.{1,12}而是/.test(s), `${who} 不是…而是：${s}`); ok(!/——/.test(s), `${who} 破折號長句：${s}`);
        ok(!seen[s], `${m} 重複的話：${s}（${seen[s]}、${who}）`); seen[s] = who;
      }
      ALL[m] = res.map(e => e.def);
    }
    ok(Object.keys(KLX_TIER).every(id => DEF[id]), 'KLX_TIER 有不存在的人');
    ok(ALL.kunlun.filter(id => KLX_TIER[id] === 'main').length >= 5 && ALL.sanwei.filter(id => KLX_TIER[id] === 'main').length >= 5 && ALL.wugong.filter(id => KLX_TIER[id] === 'main').length >= 5, '要角不到五個');
    // 2. 三件事：強制之後，至少三個要角說得出不同的、這件事的話
    for (const [m, x, y] of [['kunlun', 72, 30], ['sanwei', 30, 54]]) {
      gotoMap(m, x, y); T.day(); T.clear();
      for (const r of ['klx_redmoon', 'klx_bluebird', 'klx_pilgrim']) {
        window.REVT_FORCE = { id: r, day: 2 }; npcSync();
        const said = new Set();
        for (const e of S.ents.filter(e => e.k === 'npc' && KLX_TIER[e.def] === 'main')) {
          const mine = [].concat(...Object.keys(LN_NP[e.def] || {}).filter(k => k.startsWith('revt.' + r)).map(k => LN_NP[e.def][k]));
          const got = lnLines(e, lnCtx()).map(x => x.raw).filter(s => mine.includes(s)); if (got.length) said.add(got[0]);
        }
        ok(said.size >= 3, `${m} ${r}：說得出這件事的要角只有 ${said.size} 個`);
      }
      window.REVT_FORCE = null;
    }
    return f;
  });
  // 對話卡：平常、事件中、熟了之後（三個要角）
  const card = async (map, id, setup, n) => {
    await p.evaluate(([map, id, setup]) => {
      closePanel(); headClose(); window.REVT_FORCE = setup === 'ev' ? { id: 'klx_redmoon', day: 1 } : null;
      const D = DEF[id]; gotoMap(map, D.pos[0], D.pos[1] + 1); S.t = Math.floor(S.t / 1440) * 1440 + 1440 + (setup === 'ev' ? 20 : 11) * 60; T.clear(); npcSync();
      const e = T.ent(id); e.aff = setup === 'warm' ? 60 : 5; P.x = e.x; P.y = e.y + 1; LN_LAST.delete && LN_LAST.delete(e); interactPanel(e, setup === 'ev' ? LN_NP[id]['revt.klx_redmoon.on'][0] : setup === 'warm' ? D.warm[0] : undefined);   // 卡上那一句照情境挑（隨機挑可能挑到季節話）
    }, [map, id, setup]); await shot(n);
  };
  await card('kunlun', 'kl_cook', 'norm', 'card_kl_cook_normal');
  await card('kunlun', 'kl_clerk', 'ev', 'card_kl_clerk_redmoon');
  await card('sanwei', 'sw3_clerk', 'warm', 'card_sw3_clerk_warm');
  await p.evaluate(() => { closePanel(); headClose(); window.REVT_FORCE = null; });
  // 3. 心事：崑崙（兩段：給薲草→帶話給姚戈；店多一道湯）、三危（跨圖帶話給侯窩頭）、霧宮（跨圖去霧客營看一眼）、崑崙（打倒合獸）
  await ev(() => {
    const f = [], ok = (c, m) => { if (!c) f.push(m); };
    const acts = (e) => talkOpts(e, 0).map(o => o.act), run = (a, e) => { const c = {}; HT_ON[a].call(c, e); return c.line || ''; };
    const near = (e) => { P.x = e.x; P.y = e.y + 1; };
    gotoMap('kunlun', 72, 30); T.day(); T.clear(); npcSync();
    const cook = T.ent('kl_cook'); near(cook); cook.aff = 10; ok(!acts(cook).includes('ht_hear'), '交情不夠詹雲帆就開口了');
    cook.aff = 20; ok(acts(cook).includes('ht_hear'), '詹雲帆沒有聽他說'); ok(/薲草/.test(run('ht_hear', cook)), '詹雲帆的心事沒說薲草');
    ok(heartSt('kl_cook') === 'wait' && /薲草/.test(htHint('kl_cook')), '右欄沒記 ' + htHint('kl_cook'));
    ok(lnLines(cook, T.calm()).some(x => LN_NP.kl_cook['heart.wait'].includes(x.raw)), '心事放著沒有 heart.wait 的話');
    addItem('klx_pincao', 3); ok(htReady('kl_cook'), '薲草三把不算齊'); run('ht_done', cook); ok(!countItem('klx_pincao') && heartSt('kl_cook') === 'part', '第一段沒了結');
    cook.aff = 40; run('ht_hear', cook); ok(htTellFor('kl_gsol') === 'kl_cook', '第二段沒有帶話給姚戈');
    const gsol = T.ent('kl_gsol'); near(gsol); ok(acts(gsol).includes('ht_tell'), '姚戈頭上沒有帶話'); ok(/鍋底/.test(run('ht_tell', gsol)), '姚戈的回話不對');
    near(cook); const t0 = countItem('r_klx_tang'); run('ht_done', cook);
    ok(heartSt('kl_cook') === 'done' && countItem('r_klx_tang') === t0 + 2, '詹雲帆的心事沒整條了結');
    ok(S.flags.klx_tang && S.shops.kl_mess.some(r => r.id === 'r_klx_tang'), '了了之後伙房沒有賣土螻湯'); restock(); ok(S.shops.kl_mess.some(r => r.id === 'r_klx_tang'), '隔天補貨土螻湯又沒了');
    ok(lnLines(cook, T.calm()).some(x => LN_NP.kl_cook['heart.done'].includes(x.raw)), '了了之後沒有 heart.done 的話');
    // 打倒：歐旗腿裡的鐵
    const sol2 = T.ent('kl_sol2'); near(sol2); sol2.aff = 20; run('ht_hear', sol2);
    const m = spawnFoe('kl_chimera', P.x + 2, P.y); placeNear(m, P.x + 2, P.y);
    for (let i = 0; i < 300 && !m.dead; i++) { P.hp = 999; m.hp = 1; m.x = P.x + 1; m.y = P.y; P.next = 0; playerAttack(m); }
    ok(m.dead && htReady('kl_sol2'), '打倒合獸沒算'); near(sol2); run('ht_done', sol2); ok(heartSt('kl_sol2') === 'done', '歐旗的心事沒了結');
    // 跨圖帶話：青蕪 → 崑崙的侯窩頭
    gotoMap('sanwei', 20, 9); T.day(); T.clear(); npcSync();
    const qw = T.ent('sw3_clerk'); near(qw); qw.aff = 20; ok(/侯窩頭/.test(run('ht_hear', qw)), '青蕪的心事沒說侯窩頭');
    gotoMap('kunlun', 72, 25); T.clear(); npcSync(); const hw = T.ent('kl_clerk'); near(hw); ok(acts(hw).includes('ht_tell'), '侯窩頭頭上沒有帶話'); run('ht_tell', hw);
    gotoMap('sanwei', 20, 9); T.clear(); npcSync(); const qw2 = T.ent('sw3_clerk'); near(qw2); ok(htReady('sw3_clerk'), '帶到了不算'); run('ht_done', qw2); ok(heartSt('sw3_clerk') === 'done', '青蕪的心事沒了結');
    // 跨圖看一眼：霧宮的素帷 → 宮門外的霧客營
    const H = DEF.wg3_host; gotoMap('wugong', H.pos[0], H.pos[1] + 1); T.day(); npcSync(); const host = T.ent('wg3_host'); ok(host, '霧宮找不到素帷');
    near(host); host.aff = 20; run('ht_hear', host); const at = HEART.wg3_host.want.at;
    gotoMap(at[0], at[1], at[2] + 1); T.clear(); passTime(2, {}); ok(htReady('wg3_host'), '走到霧客營不算');
    gotoMap('wugong', H.pos[0], H.pos[1] + 1); npcSync(); const host2 = T.ent('wg3_host'); near(host2); run('ht_done', host2); ok(heartSt('wg3_host') === 'done', '素帷的心事沒了結');
    // 每張圖：件數、四種、兩段、跨圖
    const byMap = { kunlun: /^kl_/, sanwei: /^sw3_/, wugong: /^wg3_/ };
    for (const mp in byMap) {
      const hs = Object.keys(HEART).filter(id => byMap[mp].test(id)), ws = new Set(), segs = [];
      for (const id of hs) for (let H = HEART[id]; H; H = H.next) { segs.push([id, H]); ws.add(Object.keys(H.want).find(k => ['give', 'tell', 'kill', 'at'].includes(k))); }
      const cross = segs.filter(([id, H]) => (H.want.tell && !byMap[mp].test(H.want.tell)) || (H.want.at && H.want.at[0] !== mp)).length;
      ok(hs.length >= (mp === 'wugong' ? 2 : 4) && hs.length <= (mp === 'wugong' ? 3 : 6), mp + ' 心事件數 ' + hs.length);
      ok(ws.size === 4, mp + ' 四種沒用齊 ' + [...ws]); ok(hs.some(id => HEART[id].next), mp + ' 沒有兩段的'); ok(cross >= 2, mp + ' 跨圖的不到兩件');
      for (const id of hs) { const np = LN_NP[id] || {}; ok((np['heart.wait'] || []).length >= 1 && (np['heart.wait'] || []).length <= 2 && (np['heart.done'] || []).length >= 2 && (np['heart.done'] || []).length <= 3, id + ' heart.wait／done 的話數不對'); }
      for (const [id, H] of segs) { const w = H.want; ok(w.give ? ITEMS[w.give] : w.kill ? FOE[w.kill] : w.tell ? DEF[w.tell] : MAPS[w.at[0]], id + ' 要的東西不存在'); }
    }
    return f;
  });
  // 「聽他說」與右欄
  await p.evaluate(() => { closePanel(); headClose(); gotoMap('kunlun', 72, 30); T.day(); T.clear(); npcSync(); const e = T.ent('kl_medic'); e.aff = 20; P.x = e.x; P.y = e.y + 1; interactPanel(e); HEAD.on.ht_hear && HEAD.on.ht_hear(); });
  await shot('heart_kl_medic');
  // 4. 一搭一唱：指名的對子
  await ev(() => {
    const f = [], ok = (c, m) => { if (!c) f.push(m); }; closePanel(); headClose();
    for (const [m, x, y] of [['kunlun', 72, 30], ['sanwei', 30, 54], ['wugong', DEF.wg3_host.pos[0], DEF.wg3_host.pos[1] + 1]]) {
      const named = CHAT_DUO.filter(d => d[4] === m && typeof d[3] === 'string' && d[3].includes('>')), local = CHAT_DUO.filter(d => d[4] === m && !d[3]), evs = CHAT_DUO.filter(d => d[4] === m && /^rv_/.test(d[0]));
      ok(named.length >= 6 && local.length >= 6, `${m} 一搭一唱：指名 ${named.length}、本地 ${local.length}`);
      if (m !== 'wugong') for (const r of ['klx_redmoon', 'klx_bluebird', 'klx_pilgrim']) ok(evs.filter(d => d[0] === 'rv_' + r).length >= 2, `${m} ${r} 的一搭一唱不到兩組`);
      for (const d of CHAT_DUO.filter(d => d[4] === m)) { ok(d[1].length <= 18 && d[2].length <= 18 || !/^rv_/.test(d[0]), '事件的一搭一唱太長 ' + d[1]); ok(d[1].length <= 30 && d[2].length <= 30, '一搭一唱超過 30 字 ' + d[1]); }
      gotoMap(m, x, y); T.day(); T.clear(); npcSync();
      const [a, bb] = named[0][3].split('>'), A = T.ent(a), B = T.ent(bb); ok(A && B, m + ' 指名的人不在：' + named[0][3]);
      if (m === 'sanwei') { const camp = CHAT_DUO.filter(d => d[4] === 'kunlun' && !d[3]).map(d => d[1]); let leak = 0; for (let i = 0; i < 200; i++) { const D = chatDuo(A, {}, B); if (D && camp.some(c => D[0].includes(c))) leak++; } ok(!leak, '崑崙營的家常在三危說了'); }
      if (A && B) { let hit = 0; for (let i = 0; i < 300; i++) { const D = chatDuo(A, {}, B); if (D && named.some(n => D[0].includes(n[1]))) hit++; } ok(hit, m + ' 指名的對子說不出來'); }
    }
    return f;
  });
  await p.evaluate(() => { gotoMap('kunlun', 72, 30); T.day(); T.clear(); npcSync(); window.CHAT_OFF = 0; const A = T.ent('kl_cook'), B = T.ent('kl_qm'); P.x = A.x + 1; P.y = A.y + 2; B.x = A.x + 2; B.y = A.y; const d = CHAT_DUO.find(d => d[3] === 'kl_cook>kl_qm') || CHAT_DUO.find(d => d[4] === 'kunlun' && d[3] && d[3].includes('>'));
    say(A, d[1]); say(B, d[2]); });
  await shot('duo_kunlun');
  // 5. 血月：沒進過不少人；進過、沒守第三夜少一個一般的兵；大朝聖裡的兩個人；青鳥的四條來歷
  await ev(() => {
    const f = [], ok = (c, m) => { if (!c) f.push(m); }; window.CHAT_OFF = 1; closePanel(); headClose();
    gotoMap('xishan' in MAPS ? 'xishan' : 'wild', 50, 40); const E = klxEv(); E.lost = []; E.rm = {};
    window.REVT_FORCE = { id: 'klx_redmoon', day: 1 }; const rm = klxRm(), st = rm.start; klxRec('rm', rm); window.REVT_FORCE = null;
    S.t = (st + 3) * 1440 + 480; klxEvSettle(); ok(E.lost.length === 0 && E.rm[st].done, '沒進過崑崙，血月過了也少了人');
    E.rm = {}; window.REVT_FORCE = { id: 'klx_redmoon', day: 2 }; S.t = (st + 1) * 1440 + 20 * 60; gotoMap('kunlun', 72, 30); npcSync(); ok(klxRec('rm', klxRm()).seen, '在崑崙過了血月夜沒記');
    window.REVT_FORCE = null; S.t = (st + 3) * 1440 + 480; klxEvSettle(); ok(E.lost.length === 1, '知道了、沒守，血月過了沒少人');
    ok(E.lost.every(id => !HEART[id] && KLX_TIER[id] !== 'main'), '血月少的是要角或有心事的人：' + E.lost);
    E.lost = [];
    // 大朝聖
    window.REVT_FORCE = { id: 'klx_pilgrim', day: 1 }; gotoMap('kunlun', 100, 44); npcSync(); klxEvEnts();
    const w = KLXE.pgPath[0]; ok(Math.abs(DEF.kl_pil2.pos[0] - w[0]) <= 2 && Math.abs(DEF.kl_pil1.pos[0] - w[0]) <= 2, '大朝聖第一天戴安兒、嚴小路不在隊伍裡');
    window.REVT_FORCE = { id: 'klx_pilgrim', day: 3 }; klxEvEnts(); ok(DEF.kl_pil1.pos[0] === KLX_PIL_HOME.kl_pil1.pos[0] && Math.abs(DEF.kl_pil2.pos[0] - KLXE.pgPath[2][0]) <= 2, '第三天戴安兒沒回營、嚴小路沒跟到底');
    window.REVT_FORCE = null; klxEvEnts(); ok(klxPg() || DEF.kl_pil2.pos[0] === KLX_PIL_HOME.kl_pil2.pos[0], '大朝聖過了嚴小路沒回原處');
    for (const id of ['kl_capt', 'kl_sol1', 'kl_sol3', 'kl_sol4']) ok((LN_NP[id]['revt.klx_pilgrim.on'] || []).length, id + ' 對大朝聖沒有立場');
    // 青鳥：四個人的來歷，星婆一定說到青鳥
    ok(Object.keys(KLX_CLUE).length === 4 && Object.keys(KLX_CLUE).every(id => DEF[id]) && /青鳥/.test(KLX_CLUE.sw3_seer), '青鳥的來歷不是四個人');
    return f;
  });
  const bad = fail.concat(errs.map(e => '頁面錯誤：' + e));
  console.log(bad.length ? 'FAIL\n' + bad.join('\n') : 'PASS klx_talk'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
