// 第 36 批 VH 四家據點的人：百獸窟、蠱巢、殃宅、窮奇洞。
// 分級的量（要角有名有姓、lines 6–8、warm 3、情境話 10 鍵；一般住戶 4–5／2／5；不說話的有三種以上的動作）、同圖不重句、每句 30 字內、
// 外頭的獸潮／瘟／封路時要角各有各的話、進門時照交情打招呼、每處一件心事從頭走到尾（含兩段的、跨圖的、打倒的、皮老九的收價）、指名的對子說得出來而且排得到一起
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = [];
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const r = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }; headClose(); closePanel(); window.CHAT_OFF = 1; P.gold = 3000; P.karma = 0;
    const MAP = {
      baishou: { inn: [27, 37], key: ['bs3_lord', 'bs3_buyer', 'bs3_tamer', 'bs3_stitch', 'bs3_keeper'], mid: [], mute: ['bs3_qj'] },
      guchao: { inn: [27, 37], key: ['gc_mother', 'gc_door', 'gc_buyer', 'gc_seller', 'gc_brew'], mid: ['gc_girl'], mute: [] },
      yangzhai: { inn: [22, 34], key: ['yzh_lord', 'yzh_steward', 'yzh_apoth', 'yzh_paper', 'yzh_pupp', 'yzh_stitch'], mid: [], mute: ['yzh_sv1', 'yzh_sv2', 'yzh_sv3', 'yzh_sv4', 'yzh_hire'] },
      qiongqi: { inn: [27, 38], key: ['qq3_chief', 'qq3_second', 'qq3_ledger', 'qq3_brewer', 'qq3_jailer'], mid: ['qq3_l1', 'qq3_l2', 'qq3_l3'], mute: [] }
    };
    const ent = (id) => S.ents.find(e => e.def === id && !e.dead);
    const flat = (o) => Object.values(o || {}).flat();
    const ip = interactPanel, near = (e) => { P.x = e.x; P.y = e.y + 1; if (!passable(P.x, P.y) || entAt(P.x, P.y)) P.y = e.y - 1; if (!passable(P.x, P.y) || entAt(P.x, P.y)) { P.x = e.x + 1; P.y = e.y; } };
    interactPanel = (e, l) => { near(e); ip(e, l); };
    const acts = (e) => talkOpts(e, 0).map(o => o.act), opt = (e, a) => talkOpts(e, 0).find(o => o.act === a);

    // 1. 量、名字、不重句、每句 30 字內；一搭一唱每句 18 字內、每處指名 6 組以上
    for (const m in MAP) {
      const M = MAP[m], all = [];
      for (const id of M.key) {
        const d = DEF[id], np = LN_NP[id] || {};
        ok(/・/.test(d.n) && d.n.split('・')[1].length >= 2, m + ' 要角只有職稱：' + d.n);
        ok(d.lines.length >= 6 && d.lines.length <= 8, `${d.n} lines ${d.lines.length}`); ok(d.warm && d.warm.length === 3, `${d.n} warm ${(d.warm || []).length}`);
        ok(Object.keys(np).length >= 10, `${d.n} 情境話只有 ${Object.keys(np).length} 鍵`);
        all.push(...d.lines, ...d.warm, ...flat(np));
      }
      for (const id of M.mid) { const d = DEF[id], np = LN_NP[id] || {}; ok(/・/.test(d.n), '沒名字 ' + d.n); ok(d.lines.length >= 4 && d.lines.length <= 5 && d.warm.length === 2 && Object.keys(np).length >= 5, `${d.n} 一般住戶的量不對`); all.push(...d.lines, ...d.warm, ...flat(np)); }
      for (const id of M.mute) { const L = DEF[id].lines; ok(L.length >= 3 && new Set(L).size === L.length && L.every(s => /^（.*）$/.test(s)), DEF[id].n + ' 的動作不夠或不是括號'); all.push(...L); }
      all.push(...flat(LN_REG[m]));
      const seen = new Set(), dup = all.filter(s => seen.has(s) || !seen.add(s)); ok(!dup.length, m + ' 有重複的句子：' + dup.slice(0, 3));
      const long = all.filter(s => s.length > 30); ok(!long.length, m + ' 超過 30 字：' + long.slice(0, 3));
      ok(['beast.on', 'plague.on', 'seal.on', 'dawn', 'night'].filter(k => LN_REG[m] && LN_REG[m][k]).length >= 4, m + ' 當地的話太少');
      const duo = CHAT_DUO.filter(x => x[4] === m), named = duo.filter(x => x[3] && x[3].includes('>'));
      ok(named.length >= 6, m + ' 指名的對子只有 ' + named.length); ok(duo.every(x => x[1].length <= 18 && x[2].length <= 18), m + ' 對子太長');
      // 指名的兩個人在某個時辰會走到兩格內（照 sched）
      const tgt = (d, h) => { let s = d.sched[0]; for (const x of d.sched) if (x[0] <= h) s = x; return s; };
      for (const [, , , w] of named) { const [a, c] = w.split('>'); ok([...Array(24).keys()].some(h => { const A = tgt(DEF[a], h), B = tgt(DEF[c], h); return Math.abs(A[1] - B[1]) + Math.abs(A[2] - B[2]) <= 2; }), `${w} 從來不會站在一起`); }
    }
    ok(!HEART.gc_girl && !childIs({ k: 'npc', def: 'gc_girl' }), '蟬兒的設定不對');

    // 2. 外頭的大事：獸潮、瘟、封路，每處至少三個要角各說得出自己的、不一樣的話；進門照交情打招呼
    for (const m in MAP) {
      gotoMap(m, ...MAP[m].inn); headClose();
      for (const [k, c] of [['beast.on', { tide: 1 }], ['plague.on', { evt: ['plague', 'on'] }], ['seal.on', { evt: ['snow', 'on'] }]]) {
        const got = MAP[m].key.map(id => { const e = ent(id), own = (LN_NP[id] || {})[k] || []; return e && lnLines(e, c).map(x => x.raw).find(s => own.includes(s)); }).filter(Boolean);
        ok(got.length >= 3 && new Set(got).size === got.length, `${m} ${k} 有自己話的要角只有 ${got.length}`);
      }
      const L = SFL[m], s = sflSt(m), G0 = LRX_GREET[m], r0 = repOf(L.fac);
      ok(lrxGreet(m) === G0[1], m + ' 生人的招呼不對 ' + lrxGreet(m));
      facRep(L.fac, SFLC.regular, 't', 1); ok(lrxGreet(m) === G0[2], m + ' 熟客的招呼不對');
      s.join = 1; ok(lrxGreet(m) === G0[3], m + ' 自己人的招呼不對'); s.join = 0;
      gd(L.fac).rep = r0;
    }
    gotoMap('xibei', 72, 14); SAYS.length = 0; P.gold = 3000; sflEnter('qiongqi'); ok(SAYS.some(x => x.text && x.text.includes(LRX_GREET.qiongqi[sflTier('qiongqi') + 1])), '進窮奇洞沒有人招呼 ' + SAYS.map(x => x.text));

    // 3. 心事
    // 百獸窟：鐵嫂兩段（交青鳥羽 → 去崑崙丘崖下看一眼，跨圖）；符三刀打倒崑崙丘的合獸；皮老九帶話給灰窯原皮匠（了了之後收料房多給半成）
    gotoMap('baishou', 27, 37); let T = ent('bs3_tamer'); T.aff = 15; ok(acts(T).includes('ht_hear') && heartMark(T), '鐵嫂交情到了不開口');
    interactPanel(T); headDo('ht_hear'); ok(/青鳥羽/.test(HEAD.line) && S.heart.bs3_tamer.st === 1, '鐵嫂的心事沒記下');
    ok(lnLines(T, lnCtx()).some(x => x.raw === '那根羽毛，找到了嗎？'), '鐵嫂沒有 heart.wait 的話');
    addItem('kl_feather', 1); headDo('ht_done'); ok(countItem('kl_feather') === 0 && countItem('lrx_xuegao') === 2 && heartSt('bs3_tamer') === 'part', '鐵嫂第一段不對 ' + heartSt('bs3_tamer'));
    ok(T.aff === 30 && acts(T).includes('ht_hear'), '鐵嫂第二段沒開口'); headDo('ht_hear'); headClose();
    gotoMap('kunlun', 66, 70); passTime(2, {}); ok(!S.heart.bs3_tamer.ok, '還沒到崖下就算了');
    P.x = 68; P.y = 73; ok(passable(68, 73), '崖下那格走不到'); passTime(2, {}); ok(S.heart.bs3_tamer.ok === 1, '到了崖下不算');
    gotoMap('baishou', 27, 37); T = ent('bs3_tamer'); interactPanel(T); headDo('ht_done'); ok(heartSt('bs3_tamer') === 'done' && /叼走/.test(HEAD.line), '鐵嫂沒了結');
    ok(lnLines(T, lnCtx()).some(x => /千鈞這兩天|羽毛掛在/.test(x.raw)), '鐵嫂了結後沒有 heart.done 的話'); headClose();
    const ST = ent('bs3_stitch'); ST.aff = 15; interactPanel(ST); headDo('ht_hear'); KILL_HOOKS.forEach(f => f({ k: 'mon', mon: 'kl_chimera', inv: [] }));
    ok(!opt(ST, 'ht_done').dis, '打倒合獸不能回報'); headDo('ht_done'); ok(heartSt('bs3_stitch') === 'done', '符三刀沒了結'); headClose();
    const BU = ent('bs3_buyer'); BU.aff = 15; addItem('hide', 1); near(BU); const it = P.inv.find(x => x.id === 'hide'), p0 = sellPrice(BU, it);
    interactPanel(BU); headDo('ht_hear'); headClose();
    gotoMap('wild', 60, 60); const PJ = ent('np_pijiang'); ok(PJ && acts(PJ).includes('ht_tell'), '灰窯原皮匠沒有「帶話」'); interactPanel(PJ); headDo('ht_tell'); ok(/別再收活的/.test(HEAD.line), '皮匠的回話不對'); headClose();
    gotoMap('baishou', 27, 37); const BU2 = ent('bs3_buyer'); interactPanel(BU2); headDo('ht_done'); ok(heartSt('bs3_buyer') === 'done', '皮老九沒了結'); headClose();
    near(BU2); const p1 = sellPrice(BU2, P.inv.find(x => x.id === 'hide')); ok(p1 > p0, `皮老九了了心事收價沒變 ${p0} → ${p1}`);
    // 蠱巢：桑嬤帶話給瘴口村掛艾的老婦（跨圖）；苗婆兩段（瘴艾 → 去毒沼看一眼）；蠱母打散三群蠱蟲
    gotoMap('guchao', 27, 37); const SB = ent('gc_buyer'); SB.aff = 15; interactPanel(SB); headDo('ht_hear'); headClose();
    gotoMap('zhangze', 59, 13); const AW = ent('zz_aiwife'); ok(AW && acts(AW).includes('ht_tell'), '掛艾的老婦沒有「帶話」'); interactPanel(AW); headDo('ht_tell'); headClose();
    gotoMap('guchao', 27, 37); interactPanel(ent('gc_buyer')); headDo('ht_done'); ok(heartSt('gc_buyer') === 'done', '桑嬤沒了結'); headClose();
    const MB = ent('gc_brew'); MB.aff = 15; interactPanel(MB); headDo('ht_hear'); addItem('zhang_ai', 2); headDo('ht_done'); ok(countItem('lrx_gc_jiu') >= 1 && heartSt('gc_brew') === 'part', '苗婆第一段不對');
    ok(MB.aff === 30 && acts(MB).includes('ht_hear'), '苗婆第二段沒開口'); headDo('ht_hear'); headClose(); gotoMap('zhangze', 19, 62); passTime(2, {}); ok(S.heart.gc_brew.ok === 1, '到了毒沼的歪樹不算');
    gotoMap('guchao', 27, 37); interactPanel(ent('gc_brew')); headDo('ht_done'); ok(heartSt('gc_brew') === 'done', '苗婆沒了結'); headClose();
    const GM = ent('gc_mother'); GM.aff = 20; ok(!acts(GM).includes('ht_hear'), '蠱母交情不到 25 就開口'); GM.aff = 25; interactPanel(GM); headDo('ht_hear');
    for (let i = 0; i < 3; i++) KILL_HOOKS.forEach(f => f({ k: 'mon', mon: 'zz_gu', inv: [] })); headDo('ht_done'); ok(heartSt('gc_mother') === 'done', '蠱母沒了結'); headClose();
    // 殃宅：葛七兩段（去亂葬崗看碑 → 帶話給門主）；何三紙帶話給義莊守墓人（跨圖）
    gotoMap('yangzhai', 22, 34); const G7 = ent('yzh_stitch'); G7.aff = 15; interactPanel(G7); headDo('ht_hear'); headClose();
    gotoMap('zhangze', 101, 41); passTime(2, {}); ok(S.heart.yzh_stitch.ok === 1, '到了亂葬崗不算');
    gotoMap('yangzhai', 22, 34); interactPanel(ent('yzh_stitch')); headDo('ht_done'); headDo('ht_hear'); ok(S.heart.yzh_stitch.st === 1 && S.heart.yzh_stitch.i === 1, '葛七第二段沒開口'); headClose();
    const LD = ent('yzh_lord'); ok(acts(LD).includes('ht_tell'), '門主沒有「帶話」'); interactPanel(LD); headDo('ht_tell'); ok(/依他/.test(HEAD.line), '門主的回話不對'); headClose();
    interactPanel(ent('yzh_stitch')); headDo('ht_done'); ok(heartSt('yzh_stitch') === 'done', '葛七沒了結'); headClose();
    const PA = ent('yzh_paper'); PA.aff = 15; interactPanel(PA); headDo('ht_hear'); headClose(); gotoMap('wild', 60, 60); const KP = ent('np_keeper'); ok(KP && acts(KP).includes('ht_tell'), '守墓人沒有「帶話」'); interactPanel(KP); headDo('ht_tell'); headClose();
    gotoMap('yangzhai', 22, 34); interactPanel(ent('yzh_paper')); headDo('ht_done'); ok(heartSt('yzh_paper') === 'done', '何三紙沒了結'); headClose();
    // 窮奇洞：醉七兩段（粟米 → 帶話給北郊的萬阿來，跨圖）；寨主去北郊乾田看一眼
    gotoMap('qiongqi', 27, 38); const BR = ent('qq3_brewer'); BR.aff = 15; interactPanel(BR); headDo('ht_hear'); addItem('millet', 2); headDo('ht_done'); headDo('ht_hear'); ok(S.heart.qq3_brewer.st === 1 && S.heart.qq3_brewer.i === 1, '醉七第二段沒開口'); headClose();
    gotoMap('xibei', 60, 60); const XO = ent('xb_old'); ok(XO && acts(XO).includes('ht_tell'), '萬阿來沒有「帶話」'); interactPanel(XO); headDo('ht_tell'); ok(/少喝/.test(HEAD.line), '萬阿來的回話不對'); headClose();
    gotoMap('qiongqi', 27, 38); const CF = ent('qq3_chief'); CF.aff = 15; interactPanel(CF); headDo('ht_hear'); headClose();
    interactPanel(ent('qq3_brewer')); headDo('ht_done'); ok(heartSt('qq3_brewer') === 'done', '醉七沒了結'); headClose();
    gotoMap('xibei', 100, 62); passTime(2, {}); ok(S.heart.qq3_chief.ok === 1, '到了乾田不算');
    // 每件心事的 want 拿得到：東西、敵人、對象都在
    for (const id in HEART) if (/^(bs3|gc|yzh|qq3)_/.test(id)) for (let H = HEART[id]; H; H = H.next) { const w = H.want; ok(w.give ? ITEMS[w.give] : w.kill ? FOE[w.kill] : w.tell ? DEF[w.tell] : MAPS[w.at[0]], id + ' 的心事要的東西不存在'); ok(H.say.length <= 70 && H.t.length <= 8, id + ' 心事太長'); }

    // 4. 指名的對子說得出來，反過來不說
    for (const m in MAP) {
      gotoMap(m, ...MAP[m].inn); headClose();
      for (const [q, l1, , w] of CHAT_DUO.filter(x => x[4] === m && x[3] && x[3].includes('>')).slice(0, 4)) {
        const [a, c] = w.split('>'), A = ent(a), C = ent(c), cx = q === 'any' ? {} : { [q]: 1 }, seen = new Set();
        for (let i = 0; i < 80; i++) { const D = chatDuo(A, cx, C); if (D) seen.add(D[0]); }
        ok([...seen].some(s => s.includes(l1.replace(/^（|）$/g, ''))), `${w} 說不出「${l1}」`);
        if (!CHAT_DUO.some(x => x[3] === c + '>' + a && x[1] === l1)) { const rev = new Set(); for (let i = 0; i < 40; i++) { const D = chatDuo(C, cx, A); if (D) rev.add(D[0]); } ok(![...rev].some(s => s.includes(l1)), w + ' 反過來也說了'); }
      }
    }
    return fail;
  });
  const bad = r.concat(errs.map(e => '頁面錯誤：' + e));
  console.log(bad.length ? 'FAIL\n' + bad.join('\n') : 'PASS lrx_talk'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
