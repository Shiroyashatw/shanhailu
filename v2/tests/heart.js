// 第 36 批的主線掛點：心事（heart.js）、各區的話與各區的事接進情境話（lines.js LN_REG、revt.*）、分區的一搭一唱（chatter.js）
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = [];
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const r = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }; headClose(); closePanel(); window.CHAT_OFF = 1;
    const ent = (id) => S.ents.find(e => e.def === id), acts = (e) => talkOpts(e, 0).map(o => o.act), opt = (e, a) => talkOpts(e, 0).find(o => o.act === a);
    const A = ent('np_qian'), B = ent('np_liu'); ok(A && B, '找不到錢掌櫃或柳娘');
    const ip = interactPanel, at = (e) => { P.x = e.x; P.y = e.y + 1; }; interactPanel = (e) => { at(e); ip(e); };   // 站到他旁邊再開（隔遠了卡會自己收）
    at(A);
    const mob = Object.keys(FOE)[0];
    // 兩段：先帶東西，再帶話；另一個人：打倒；再一個：去看一眼
    HEART.np_qian = { t: '缺兩個饅頭', say: '「……說來丟人，我餓了。」', want: { give: 'bread', n: 2 }, done: '「夠了夠了。」', gift: { gold: 7, item: ['pot_hp', 1] },
      next: { t: '捎句話', say: '「再幫我跟柳娘說，賬我記著。」', want: { tell: 'np_liu', line: '「讓他自己來說。」' }, done: '「她這麼說？」' } };
    HEART.np_liu = { t: '後院的東西', aff: 20, say: '「後院有東西。」', want: { kill: mob, n: 2 }, done: '「清靜了。」' };
    LN_NP.np_qian = Object.assign(LN_NP.np_qian || {}, { 'heart.wait': ['饅頭的事不急。'], 'heart.done': ['上回多虧你。'] });
    A.aff = 5; ok(!acts(A).includes('ht_hear') && !heartMark(A), '交情不到就開口了');
    A.aff = 15; ok(acts(A).includes('ht_hear') && heartMark(A), '交情到了沒有「聽他說」或頭上沒記號');
    interactPanel(A); headDo('ht_hear'); ok(HEAD.line.includes('丟人') && S.heart.np_qian.st === 1, '聽完沒記下');
    ok($('qhud').innerHTML.includes('缺兩個饅頭') && $('qhud').innerHTML.includes('心事'), '右欄沒列心事 ' + $('qhud').innerHTML);
    while (countItem('bread')) takeItems('bread', 1);
    ok(opt(A, 'ht_done') && opt(A, 'ht_done').dis && !heartMark(A), '沒東西卻能交');
    ok(lnLines(A, lnCtx()).some(x => x.raw === '饅頭的事不急。'), '放著的時候沒有 heart.wait 的話');
    addItem('bread', 3); const g0 = P.gold, hp0 = countItem('pot_hp');
    ok(!opt(A, 'ht_done').dis && heartMark(A), '有東西卻不能交'); headDo('ht_done');
    ok(countItem('bread') === 1 && P.gold === g0 + 7 && countItem('pot_hp') === hp0 + 1 && A.aff === 30 && HEAD.line.includes('夠了'), '交了之後不對 ' + [countItem('bread'), P.gold - g0, A.aff]);
    ok(heartSt('np_qian') === 'part' && acts(A).includes('ht_hear'), '第二段沒接上 ' + heartSt('np_qian'));
    headDo('ht_hear'); B.aff = 0; ok(!acts(B).includes('ht_hear') && acts(B).includes('ht_tell') && heartMark(B) && opt(A, 'ht_done').dis, '帶話的對象沒有「帶話」');
    interactPanel(B); headDo('ht_tell'); ok(HEAD.line.includes('自己來說') && !acts(B).includes('ht_tell'), '帶話不對');
    interactPanel(A); headDo('ht_done'); ok(heartSt('np_qian') === 'done' && !acts(A).includes('ht_done') && !acts(A).includes('ht_hear') && !$('qhud').innerHTML.includes('心事'), '整條了結之後不對');
    ok(lnLines(A, lnCtx()).some(x => x.raw === '上回多虧你。'), '了結之後沒有 heart.done 的話');
    // 打倒：聽之前殺的不算
    B.aff = 20; KILL_HOOKS.forEach(f => f({ k: 'mon', mon: mob, inv: [] })); interactPanel(B); headDo('ht_hear');
    ok(S.heart.np_liu.k === 0 && opt(B, 'ht_done').dis, '聽之前殺的算進去了');
    for (let i = 0; i < 2; i++) KILL_HOOKS.forEach(f => f({ k: 'mon', mon: mob, inv: [] }));
    ok(S.heart.np_liu.k === 2 && !opt(B, 'ht_done').dis, '殺夠了不能回報 ' + S.heart.np_liu.k); headDo('ht_done'); ok(heartSt('np_liu') === 'done', '打倒那條沒了結');
    // 去看一眼
    HEART.np_baizhu = { t: '看一眼', say: '「替我看看。」', want: { at: [mapId(), P.x + 3, P.y, 0], r: 1, line: '你看到了。' }, done: '「這樣啊。」' };
    const C = ent('np_baizhu'); C.aff = 15; interactPanel(C); headDo('ht_hear'); headClose(); passTime(2, {});
    ok(!S.heart.np_baizhu.ok, '還沒到就算到了'); HEART.np_baizhu.want.at = [mapId(), P.x, P.y]; passTime(2, {}); ok(S.heart.np_baizhu.ok === 1 && htReady('np_baizhu'), '到了不算');
    // 存檔來回
    const sv = JSON.parse(JSON.stringify(S.heart)); ok(sv.np_qian.st === 2 && sv.np_baizhu.ok === 1, '存檔的樣子不對 ' + JSON.stringify(sv));
    delete HEART.np_qian; delete HEART.np_liu; delete HEART.np_baizhu;

    // 各區的話、各區的事
    REVT.t_h = { n: '測事', region: 'beishan', maps: ['danhu'], len: 3, what: '測。' };
    gotoMap('danhu', 60, 30); S.t = Math.floor(S.t / 1440) * 1440 + 600; headClose();
    const N = S.ents.find(e => e.k === 'npc' && lnResident(e) && !lnKid(e)); ok(N, '單狐沒有住戶');
    const raws = () => lnLines(N, lnCtx()).map(x => x.raw);
    ok(!lnCtx().rv || lnCtx().rv[0] !== 't_h', '還沒強制就有測事');
    LN_REG.beishan = lnBook({ 'revt.on': '牆那邊有事。', 'revt.t_h.post': '事過去了。', winter: '北山的冬。', spring: '北山的春。', summer: '北山的夏。', autumn: '北山的秋。' });
    LN_REG.danhu = lnBook({ 'revt.t_h.on': '單狐自己的說法。' });
    const ssnLine = ['北山的春。', '北山的夏。', '北山的秋。', '北山的冬。'][SHL_TIME.seasonOf(S.t)];
    ok(raws().includes(ssnLine), '外區的季節話沒有用 LN_REG ' + raws().slice(0, 6));
    window.REVT_FORCE = { id: 't_h', day: 1 }; ok(lnCtx().rv.join() === 't_h,on', '事的情境不對 ' + lnCtx().rv);
    ok(raws().includes('單狐自己的說法。') && !raws().includes('牆那邊有事。'), '圖的話沒有蓋過大區的 ' + raws().slice(0, 6));
    delete LN_REG.danhu; ok(raws().includes('牆那邊有事。'), '沒寫專屬的沒退到 revt.on');
    window.REVT_FORCE = null;
    // 一搭一唱：分區、指名
    const M = S.ents.find(e => e !== N && e.k === 'npc' && !lnKid(e)), n0 = CHAT_DUO.length, c0 = { rv: ['t_h', 'on'] };
    const hub = new Set(CHAT_DUO.filter(D => D[0] === 'any' && !D[4]).map(D => D[1])), leak = (a, b) => { for (let i = 0; i < 300; i++) { const D = chatDuo(a, {}, b); if (D && [...hub].some(h => D[0].includes(h))) return D[0]; } return ''; };   // 各區自己的家常可以說，西山的不行
    ok(hub.size > 2 && !leak(N, M), '西山的家常在外區說了 ' + leak(N, M));
    CHAT_DUO.push(['any', '牆又裂了。', '補。', null, 'beishan'], ['rv_t_h', '看見沒？', '看見了。', N.def + '>' + M.def, 'danhu'], ['any', '只在別處。', '嗯。', null, 'nanshan']);
    const seen = new Set(); for (let i = 0; i < 800; i++) { const D = chatDuo(N, c0, M); if (D) seen.add(D[0]); }
    ok([...seen].some(s => s.includes('牆又裂了')) && [...seen].some(s => s.includes('看見沒')) && ![...seen].some(s => s.includes('別處')), '分區的一搭一唱不對 ' + [...seen]);
    const rev = new Set(); for (let i = 0; i < 300; i++) { const D = chatDuo(M, c0, N); if (D) rev.add(D[0]); } ok(![...rev].some(s => s.includes('看見沒')), '指名的對子反過來也說了');
    gotoMap('qiongqi', MAPS.qiongqi.start ? MAPS.qiongqi.start[0] : 10, MAPS.qiongqi.start ? MAPS.qiongqi.start[1] : 10); const L2 = S.ents.filter(e => e.k === 'npc' && !lnKid(e));
    ok(L2.length >= 2 && !leak(L2[0], L2[1]), '西山的家常在據點裡說了 ' + leak(L2[0], L2[1]));
    CHAT_DUO.length = n0; delete REVT.t_h; delete LN_REG.beishan;
    return fail;
  });
  const bad = r.concat(errs.map(e => '頁面錯誤：' + e));
  console.log(bad.length ? 'FAIL\n' + bad.join('\n') : 'PASS heart'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
