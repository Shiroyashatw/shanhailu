// 第 36 批 VG：灰窯原、南荒、瘴澤、腐骨沼的人（xsa_talk.js）與心事（xsa_heart.js）
// 名字、各級的量、同圖不重複、每句 30 字內；西山大事與節的立場；每張圖一件心事從頭走到尾（含兩段、跨圖）；指名的一搭一唱
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = [];
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const r = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }; headClose(); closePanel(); window.CHAT_OFF = 1;
    S.ents = S.ents.filter(e => e.k !== 'mon'); S.tide = { next: 1e9, start: 0, end: 0 };
    const KEY = ['np_qian', 'np_liu', 'np_baizhu', 'np_shigan', 'np_zhou', 'np_yabo', 'np_pijiang', 'np_miner', 'np_keeper', 'yb_head', 'hy_clerk', 'guard_g1', 'stall_meat', 'coach_hy', 'ks_cipo',
      'np_bone', 'zz_chief', 'zz_aiwife', 'zz_smoker', 'zz_ferry', 'fz_keeper', 'fz_daughter', 'fz_poler', 'fz_netter', 'ks_gumu'];
    const OLD16 = ['yu_host', 'yu_f0', 'm2_sch'];
    const tier = (id) => KEY.includes(id) ? 'key' : OLD16.includes(id) ? 'old' : /^(guard_|tw_|yb_v)/.test(id) ? 'post' : /^kid_/.test(id) ? 'kid' : 'folk';
    const old = (id) => { const L = SHL_LORE.NPC[id], o = []; const f = (v) => typeof v === 'string' ? o.push(v) : v && Object.values(v).forEach(f); f(L); return o.map(s => s.replace(/\{np:(\w+)\}/g, (_, k) => (SHL_DATA.NPCS[k] || { name: '' }).name)); };   // 舊版的長篇身世話不算
    const npv = (id) => [].concat(...Object.values(LN_NP[id] || {}));
    const mapOf = (id) => DEF[id].map || ({ np_bone: 'nanhuang', ks_gumu: 'fuzhao' }[id]) || (/^zz_/.test(id) ? 'zhangze' : /^fz_/.test(id) ? 'fuzhao' : 'wild');
    const byMap = {};
    for (const [id] of XSA_PPL) {
      const d = DEF[id], t = tier(id), L = d.lines || [], W = d.warm || [], N = Object.keys(LN_NP[id] || {}).length;
      if (t === 'key') { ok(d.n && d.n !== d.role && !/的/.test(d.n), `${id} 要角的名字是職稱：${d.n}`); ok(L.length >= 6 && W.length >= 3 && N >= 10, `${id} 要角的量不夠 ${[L.length, W.length, N]}`); }
      if (t === 'old') ok(W.length >= 3 && N >= 12, `${id} 原有招牌話的人不夠 ${[W.length, N]}`);
      if (t === 'folk') ok(L.length >= 4 && W.length >= 2 && (N >= 5 || id === 'hy_smith_dep'), `${id} 一般住戶的量不夠 ${[L.length, W.length, N]}`);
      if (t === 'post' || t === 'kid') ok(L.length >= 3, `${id} 站崗的話不夠 ${L.length}`);
      if (['np_qian', 'np_liu', 'np_baizhu', 'np_shigan', 'np_zhou', 'np_yabo', 'np_pijiang', 'np_miner', 'np_keeper', 'np_bone', 'yb_head', 'ks_cipo', 'zz_chief'].includes(id)) ok(N >= 12, `${id} 原有的十六人情境話不到 12 鍵 ${N}`);
      const mine = L.filter(s => !old(id).includes(s)).concat(W, npv(id));
      for (const s of mine) { ok(s.length <= 30, `${id} 超過 30 字：${s}`); const m = byMap[mapOf(id)] || (byMap[mapOf(id)] = {}); if (m[s] && m[s] !== id) fail.push(`同一張圖重複：${s}（${m[s]}、${id}）`); m[s] = id; }
    }
    // 站崗的不再是同一句複製
    const posts = XSA_PPL.map(x => x[0]).filter(id => /^(tw_huiyao|yb_v|guard_)/.test(id)).map(id => DEF[id].lines[0]);
    ok(new Set(posts).size === posts.length, '站崗、路人還有同一句開頭的');
    // 灰窯原的人吃得到這些設定：鎮上的人都在
    const ent = (id) => S.ents.find(e => e.def === id);
    ok(['np_pijiang', 'np_miner', 'np_keeper', 'stall_meat'].every(ent), '灰窯鎮少人');
    ok(DEF.np_pijiang.n === '龐六' && NPC_BASE.np_pijiang.n === '龐六', '皮匠的名字沒進 NPC_BASE（seatApply 會蓋回去）');
    seatApply(); ok(DEF.np_pijiang.n === '龐六' && DEF.np_miner.warm.length === 3, 'seatApply 之後名字或 warm 掉了');

    // 西山的大事、節：要角各有不同的話（lnLines 取這個人的招牌話）
    const CTX = { 'beast.on': { tide: 1 }, 'plague.on': { evt: ['plague', 'on'] }, 'drought.on': { evt: ['drought', 'on'] },
      'fest.kaiyao.on': { fz: [{ id: 'kaiyao', n: '開窯日', st: 'on' }] }, 'fest.weilie.on': { fz: [{ id: 'weilie', n: '圍獵', st: 'on' }] }, 'fest.yuhui.on': { fz: [{ id: 'yuhui', n: '魚會', st: 'on' }] } };
    for (const k in CTX) {
      const said = new Set();
      for (const id of KEY) { const e = ent(id); if (!e || !(LN_NP[id] || {})[k]) continue; S.ln = null; const got = lnLines(e, CTX[k]).filter(x => LN_NP[id][k].includes(x.raw)); if (got.length) said.add(got[0].raw); }
      ok(said.size >= 3, `${k} 說得出自己的話的要角不到三個：${[...said]}`);
    }

    // 心事：數量與四種 want
    const H = Object.keys(HEART).filter(k => XSA_PPL.some(x => x[0] === k)), wants = new Set(), cross = [];
    for (const k of H) for (let h = HEART[k]; h; h = h.next) { const w = h.want, t = Object.keys(w).find(x => ['give', 'tell', 'kill', 'at'].includes(x)); wants.add(t);
      const to = w.tell ? mapOf(w.tell) === 'wild' && !DEF[w.tell].map ? 'wild' : DEF[w.tell].map || mapOf(w.tell) : w.at ? w.at[0] : mapOf(k); if (to !== mapOf(k)) cross.push(k); }
    ok(H.filter(k => mapOf(k) === 'wild').length >= 8 && H.filter(k => mapOf(k) === 'wild' && HEART[k].next).length >= 2 && new Set(cross.filter(k => mapOf(k) === 'wild')).size >= 3, '灰窯鎮的心事不夠：' + H + ' 跨圖 ' + cross);
    ok(wants.size === 4, '四種 want 沒用齊 ' + [...wants]);
    ok(['nanhuang', 'zhangze', 'fuzhao'].every(m => H.some(k => mapOf(k) === m)), '南荒、瘴澤、腐骨沼各要一件');
    ok(!H.some(k => /^kid_/.test(k)), '小孩登記了心事');

    const near = (e) => { P.x = e.x; P.y = e.y + 1; }, talk = (e) => { near(e); interactPanel(e); };
    const hear = (id) => { const e = ent(id); e.aff = 30; talk(e); headDo('ht_hear'); ok(S.heart[id] && S.heart[id].st === 1, id + ' 聽完沒記下'); return e; };
    const finish = (id) => { const e = ent(id); talk(e); headDo('ht_done'); headClose(); return e; };
    // 1. 柳三娘（兩段：去封坑看一眼 → 帶話給孫老栓）
    const g0 = P.gold; hear('np_liu'); headClose();
    ok(lnLines(ent('np_liu'), {}).some(x => LN_NP.np_liu['heart.wait'].includes(x.raw)), '柳三娘放著心事時沒有 heart.wait 的話');
    P.x = 71; P.y = 72; passTime(2, {}); ok(S.heart.np_liu.ok === 1, '到了封坑不算');
    finish('np_liu'); ok(P.gold === g0 + 20 && heartSt('np_liu') === 'part', '第一段沒了結 ' + heartSt('np_liu'));
    ent('np_liu').aff = 40; hear('np_liu'); headClose();
    const mi = ent('np_miner'); talk(mi); ok(HEAD.on.ht_tell, '孫老栓沒有「帶話」'); headDo('ht_tell'); ok(/拉不住他/.test(HEAD.line), '帶話的回應不對 ' + HEAD.line); headClose();
    const s0 = countItem('r_xsa_sanniang'); finish('np_liu'); ok(heartSt('np_liu') === 'done' && countItem('r_xsa_sanniang') === s0 + 1, '柳三娘整條沒了結');
    ok(lnLines(ent('np_liu'), {}).some(x => LN_NP.np_liu['heart.done'].includes(x.raw)), '了結之後沒有 heart.done 的話');
    // 2. 白朮（跨圖：去瘴澤毒沼看一眼再回來）
    hear('np_baizhu'); headClose(); gotoMap('zhangze', 17, 63); P.x = 17; P.y = 64; passTime(2, {}); ok(S.heart.np_baizhu.ok === 1, '瘴澤的巨蟾骨架那裡不算到');
    gotoMap('wild', 83, 44); finish('np_baizhu'); ok(heartSt('np_baizhu') === 'done', '白朮的心事沒了結');
    // 3. 周里正（跨圖帶話：官道上的新兵）
    hear('np_zhou'); headClose(); gotoMap('guandao', 12, 33); const rc = ent('np_ding'); ok(rc, '官道上找不到丁老七');
    if (rc) { talk(rc); headDo('ht_tell'); headClose(); }
    gotoMap('wild', 83, 44); finish('np_zhou'); ok(heartSt('np_zhou') === 'done', '周里正的心事沒了結');
    // 4. 南荒：撿骨師要一塊軍牌
    gotoMap('nanhuang', 72, 34); hear('np_bone'); headClose(); addItem('dogtag', 1); finish('np_bone'); ok(heartSt('np_bone') === 'done', '撿骨師的心事沒了結');
    // 5. 瘴澤：蒙阿蕎要一尾瘴鱧
    gotoMap('zhangze', 56, 12); hear('zz_aiwife'); headClose(); addItem('xsa_lifish', 1); const mk = countItem('mask'); finish('zz_aiwife'); ok(heartSt('zz_aiwife') === 'done' && countItem('mask') === mk + 1, '蒙阿蕎的心事沒了結');
    // 6. 腐骨沼：郁長堤要清三條沼蛭；了結之後郁荇的竹樓不收錢
    gotoMap('fuzhao', 50, 43); hear('fz_keeper'); headClose();
    for (let i = 0; i < 3; i++) KILL_HOOKS.forEach(f => f({ k: 'mon', mon: 'leech', inv: [] }));
    finish('fz_keeper'); ok(heartSt('fz_keeper') === 'done', '郁長堤的心事沒了結');
    const SU = sleepUntilMorning; sleepUntilMorning = () => {}; const gl = P.gold; fzLodge(ent('fz_daughter')); sleepUntilMorning = SU; ok(P.gold === gl, '了結之後借宿還收錢 ' + (gl - P.gold));

    // 一搭一唱：數量、指名的說得出來、反過來不說
    const D = CHAT_DUO.filter(x => ['wild', 'zhangze', 'fuzhao'].includes(x[4]));
    ok(D.filter(x => x[4] === 'wild' && x[3] && x[3].includes('>')).length >= 20, '灰窯鎮指名的對子不到 20');
    for (const m of ['zhangze', 'fuzhao']) { ok(D.filter(x => x[4] === m && x[3]).length >= 6 && D.filter(x => x[4] === m && !x[3] && x[0] === 'any').length >= 4 && D.filter(x => x[4] === m && !x[3]).length >= 6, m + ' 的對子不夠'); }
    for (const x of D) ok(x[1].length <= 18 && x[2].length <= 18, '一搭一唱超過 18 字：' + x[1] + '／' + x[2]);
    gotoMap('wild', 83, 44);
    const pairs = [['stall_meat', 'stall_fish', '魯老摳'], ['np_shigan', 'hy_smith_dep', '穆順。火大了。'], ['np_qian', 'yb_head', '礦價這月']];
    for (const [a, bb, w] of pairs) {
      const A = ent(a), B = ent(bb), seen = new Set(), rev = new Set();
      for (let i = 0; i < 80; i++) { const d = chatDuo(A, {}, B); if (d) seen.add(d[0]); const e2 = chatDuo(B, {}, A); if (e2) rev.add(e2[0]); }
      ok([...seen].some(s => s.includes(w)), `指名的對子沒說出來：${a}>${bb}`);
      ok(![...rev].some(s => s.includes(w)), `指名的對子反過來也說了：${bb}>${a}`);
    }
    gotoMap('zhangze', 56, 12); { const A = ent('zz_chief'), B = ent('zz_smoker'), seen = new Set(); for (let i = 0; i < 60; i++) { const d = chatDuo(A, {}, B); if (d) seen.add(d[0]); } ok([...seen].some(s => s.includes('石頭')), '瘴澤指名的對子沒說出來'); }
    return fail;
  });
  const bad = r.concat(errs.map(e => '頁面錯誤：' + e));
  console.log(bad.length ? 'FAIL\n' + bad.join('\n') : 'PASS xsa_talk'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
