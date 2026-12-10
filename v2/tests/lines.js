// V2-ZE 看情況說話（lines.js）：每種行當 × 每類情境都挑得出話、句子不超過 30 字沒有漏填；換季節、天氣、節、大事、你的狀態，句子池確實不同；
// 同行當不同性子說的不一樣；要角說招牌話；不重複三條；小孩冒泡泡；舊存檔讀得進來；交談（talkLine）不多抽規則的亂數。
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; window.CHAT_OFF = 1; });
  const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const D = SHL_DATA.TIME, at = (s, d, h) => (s * D.SEASON_DAYS + d - 1) * 1440 + h * 60;   // 元年某季某日某時
    const reset = () => { newGame(); closePanel(); delete window.WX_FORCE; S.ln = undefined; };
    const who = (id) => S.ents.find(e => e.def === id);
    const set = (e, c) => new Set(lnLines(e, c).map(x => x.raw));
    const diff = (A, B) => [...A].some(s => !B.has(s));

    // 1. 句庫本身：全部不超過 30 字（填上最長的字）、沒有空句
    reset();
    const fillMax = (s) => s.replace(/\{fest\}/g, '十二神祭・夏').replace(/\{why\}/g, '替遺屬找回軍牌').replace(/\{who\}/g, '天星分號家').replace(/\{meet\}/g, '冰釣會').replace(/\{ssn\}/g, '冬').replace(/\{name\}/g, P.name);
    const all = [];
    const walk = (o, tag) => { for (const k in o) Array.isArray(o[k]) ? o[k].forEach(s => all.push([tag + '/' + k, s])) : walk(o[k], tag + '/' + k); };
    walk(LN_GEN, 'gen'); walk(LN_JOB, 'job'); walk(LN_NP, 'np'); walk(LN_KID, 'kid');
    for (const t in LN_TEMPER) walk(LN_TEMPER[t].lines, 'temper/' + t);
    const bad = all.filter(([, s]) => !s || fillMax(s).length > 30 || /undefined|OK|搞定|壓力/.test(s));
    ok(!bad.length, '句庫有太長或空的句子 ' + JSON.stringify(bad.slice(0, 5)));
    const duoNew = CHAT_DUO.slice(11), duoBad = duoNew.filter(([, a, c]) => fillMax(a).length > 30 || fillMax(c).length > 30);
    ok(!duoBad.length && duoNew.length >= 50, '一搭一唱太長或太少 ' + duoNew.length + JSON.stringify(duoBad.slice(0, 3)));
    out.lines = all.length + duoNew.length * 2;

    // 2. 每種行當 × 每類情境：做一個那行當的人，各情境都挑得出、沒漏填、泡泡不超過 30 字
    const ROLE = { farm: '種田的', fish: '魚販', hunt: '獵戶', kiln: '窯工', wood: '賣柴的', shop: '雜貨攤主', ped: '貨郎', med: '藥鋪學徒', smith: '鐵匠', cook: '客棧夥計',
      sol: '守關兵', yamen: '差役', monk: '廟祝', beggar: '乞丐', scholar: '說書先生', porter: '挑夫', wu: '老巫', folk: '鎮民' };
    ok(Object.keys(ROLE).every(t => LN_JOB[t]) && Object.keys(LN_JOB).length === 18, '行當不是十八種');
    const mk = (id, role, temper, job) => { DEF[id] = { id, n: '測試', role, job: job || 'drifter', temper: temper || 'mild', lvl: 1, look: { head: 'short', body: 'tunic' }, pos: [0, 0], sched: [[0, 0, 0, 0]], lines: ['平常話一。', '平常話二。'] }; return { k: 'npc', def: id, aff: 0, x: 0, y: 0 }; };
    const C = {
      season: [0, 1, 2, 3].map(s => ({ ssn: s, sd: 15, hr: 10, stir: [] })),
      weather: [{ rain: 1 }, { rain: 1, wx: 'downpour' }, { snow: 1 }, { snow: 1, wx: 'blizzard' }, { fog: 1 }, { wind: 2 }, { hot: 1 }, { coldwave: 1 }, { wxAfter: 'rainStop' }, { wxAfter: 'snowClear' }, { wxAfter: 'dry' }].map(c => Object.assign({ stir: [] }, c)),
      fest: ['pre', 'on', 'post', 'off'].flatMap(st => ['fest_12', 'yuhui', 'sc', 'kaiyao'].map(id => ({ stir: [], fz: [{ id, n: '某節', st }] }))),
      evt: Object.keys(LN_EVT_PH).flatMap(k => ['pre', 'on', 'post'].map(ph => ({ stir: [], evt: [k, ph] }))).concat([{ stir: [], tide: 1 }, { stir: [], tidePre: 1 }, { stir: [], tidePost: 1 }, { stir: [], mist: 'strike' }, { stir: [], wxe: 'blizzard.omen' }, { stir: [], wxe: 'typhoon.after' }]),
      time: [{ dawn: 1 }, { noon: 1 }, { dusk: 1 }, { night: 1 }, { night: 1, late: 1 }].map(c => Object.assign({ stir: [] }, c)),
      you: [{ hurt: 1 }, { sick: 1 }, { gear: 'gear:1' }, { rank: { k: 'rk:x', n: '魚會' } }].map(c => Object.assign({ stir: [] }, c))
    };
    const hole = [], own = [];
    for (const t in ROLE) {
      const e = mk('zt_' + t, ROLE[t]);
      if (lnTrade(DEF[e.def]) !== t) hole.push(t + ' 判成 ' + lnTrade(DEF[e.def]));
      for (const cat in C) for (const c of C[cat]) {
        lnS().said = {}; lnS().told = {}; const L = lnLines(e, c);
        if (!L.length) hole.push(t + '/' + cat + JSON.stringify(c));
        for (const x of L) if (/[{}]|undefined/.test(x.s)) hole.push('漏填 ' + x.s);
        for (let i = 0; i < 5; i++) { const s = chatLine(e, c); if (s && s.length > 32) hole.push('泡泡太長 ' + s); }
      }
      for (const cat of ['season', 'weather', 'fest', 'evt']) if (!C[cat].some(c => (lnS().said = {}) && lnLines(e, c).some(x => x.w >= 2 && Object.values(LN_JOB[t]).some(a => a.includes(x.raw))))) own.push(t + '/' + cat);
    }
    ok(!hole.length, '有行當在某情境挑不出話或漏填 ' + JSON.stringify(hole.slice(0, 8)));
    ok(!own.length, '有行當在某類情境沒有自己的話 ' + JSON.stringify(own));

    // 3. 換情境，句子池確實不同（同一個人：錢四海）
    reset(); const q = who('np_qian'), pool = () => set(q, chatCtx());
    S.t = at(0, 15, 10); const base = pool();
    S.t = at(3, 10, 10); window.WX_FORCE = { kind: 'blizzard', event: 'blizzard', phase: 'strike' }; const bliz = pool(); delete window.WX_FORCE;
    S.t = at(2, 5, 10); const harvest = set(q, { ssn: 2, sd: 5, hr: 10, stir: [] });   // 只看季節那層（那天碰上大事、節、雨，季節那層會被擠掉，偶爾沒提收成）
    S.t = at(1, 24, 10); const preYu = pool(), cY = chatCtx();
    S.t = at(0, 15, 10); S.tide = { start: day(), end: day() + 1, next: 0 }; const tide = pool(); S.tide = { start: 0, end: 0, next: day() + 9 };
    P.hp = 1; const hurt = pool(); P.hp = maxHp();
    out.samples = { bliz: [...bliz].slice(0, 3), harvest: [...harvest].slice(0, 3), preYu: [...preYu].slice(0, 3), tide: [...tide].slice(0, 3), hurt: [...hurt].slice(0, 3) };
    ok(diff(bliz, base) && [...bliz].some(s => LN_GEN['bliz.on'].includes(s) || LN_GEN['wx.blizzard'].includes(s)), '冬天暴風雪說的跟平常一樣 ' + JSON.stringify(out.samples.bliz));
    ok(diff(harvest, base) && [...harvest].some(s => LN_GEN['autumn.harvest'].includes(s)), '秋收沒提收成');
    ok(cY.fz.some(f => f.id === 'yuhui' && f.st === 'pre') && [...preYu].some(s => LN_GEN['fest.yuhui.pre'].includes(s) || LN_GEN['fest.pre'].includes(s)), '魚會前一天沒提魚會 ' + JSON.stringify(cY.fz));
    ok(diff(tide, base) && [...tide].some(s => LN_NP.np_qian['beast.on'].includes(s) || LN_GEN['beast.on'].includes(s)), '獸潮中沒提獸潮');
    ok(diff(hurt, base) && [...hurt].some(s => LN_GEN['you.hurt'].includes(s)), '你重傷沒人提');

    // 4. 同行當不同性子：說的不一樣；要角說自己的招牌話
    const ea = mk('zt_t1', '種田的', 'stingy'), eb = mk('zt_t2', '種田的', 'hot'), c4 = { stir: [], rain: 1 };
    const sa = lnLines(ea, c4).map(x => x.s), sb = lnLines(eb, c4).map(x => x.s);
    ok(sa.some(s => !sb.includes(s)) && sa.some(s => LN_TEMPER.stingy.lines.wx.includes(s)), '不同性子說得一樣 ' + JSON.stringify([sa.slice(0, 4), sb.slice(0, 4)]));
    reset();
    const npOk = ['np_qian', 'np_shigan', 'np_baizhu', 'np_liu'].map(id => { const e = who(id), L = lnLines(e, { ssn: 3, sd: 15, hr: 10, stir: [] }); return [id, L.some(x => x.w >= 3 && Object.values(LN_NP[id]).some(a => a.includes(x.raw)))]; });
    ok(npOk.every(x => x[1]), '要角冬天沒說招牌話 ' + JSON.stringify(npOk));
    ok(Object.keys(LN_NP).length >= 25 && Object.values(LN_NP).every(o => Object.values(o).flat().length >= 6), '要角少於 25 位或有人少於 6 句');

    // 5. 不重複：同一人不連說同一句；同一句情境話一天全鎮最多兩次；對你的事提兩次就停
    reset(); S.t = at(0, 15, 10); const z = who('np_zhou'), cz = chatCtx();
    const x1 = lnPickW(lnLines(z, cz), Math.random); lnSaid(z, x1);
    ok(!lnLines(z, cz).some(x => x.raw === x1.raw), '同一個人連著說同一句');
    const o2 = who('np_baizhu'); lnSaid(o2, x1);
    ok(!lnLines(who('np_shigan'), cz).some(x => x.raw === x1.raw) && S.ln.said[x1.raw] === 2, '同一句一天說超過兩次 ' + JSON.stringify(S.ln.said));
    S.t += 1440; ok(lnLines(who('np_shigan'), chatCtx()).length && !Object.keys(lnS().said).length, '換日沒清掉');
    const gx = chatCtx(); P.eq.head = P.eq.head === 'leather_cap' ? null : 'leather_cap'; const g1 = chatCtx(); ok(!gx.gear && g1.gear, '換了行頭沒察覺 ' + JSON.stringify([gx.gear, g1.gear]));
    const say = (e) => { const L = lnLines(e, chatCtx()).filter(x => x.k === g1.gear); if (L.length) lnSaid(e, L[0]); return L.length; };
    const n1 = say(who('np_qian')), n2 = say(who('np_liu')), n3 = say(who('np_shigan'));
    ok(n1 && n2 && !n3 && S.ln.told[g1.gear][0] === 2, '換行頭被提了超過兩次 ' + JSON.stringify([n1, n2, n3, S.ln.told]));
    S.t += 3 * 1440; ok(!chatCtx().gear, '換行頭三天後還在說');

    // 6. 小孩冒泡泡、只說小孩的話
    reset(); S.t = at(3, 15, 10); const k = S.ents.find(e => isKid(e));
    const kl = lnLines(k, chatCtx()); ok(kl.length && kl.every(x => Object.values(LN_KID).some(a => a.includes(x.raw))), '小孩說了大人的話 ' + JSON.stringify(kl.slice(0, 3)));
    const ks = chatLine(k, chatCtx()); ok(ks && Object.values(LN_KID).flat().some(s => ks.includes(s)), '小孩沒冒泡泡 ' + ks);
    P.wanted = 2; ok(!lnLines(k, chatCtx()).length, '通緝時小孩還在說'); P.wanted = 0;

    // 7. 交談：用規則的亂數，抽的次數跟沒有情境話時一樣；挑得到情境話也挑得到平常話
    reset(); S.t = at(1, 15, 10); while (chatCtx().fz.length || chatCtx().mist) S.t += 1440;   // 挑沒有節、沒有紅霧的日子（那幾天 game.js 原本的節慶閒話會先插話）
    const e7 = who('np_zhou'), d7 = DEF[e7.def];
    const said = []; for (let i = 0; i < 60; i++) { e7.talkDay = day(); lnS().said = {}; said.push(talkLine(e7)); }   // 比例：每次清掉「一天兩次」的帳
    const ctxN = said.filter(s => !d7.lines.includes(s) && !(d7.warm || []).includes(s)).length, idleN = said.filter(s => d7.lines.includes(s)).length;
    ok(ctxN >= 20 && idleN >= 10, '交談的情境話與平常話比例不對 ' + JSON.stringify([ctxN, idleN]));
    // game.js 的 rnd 是載入時抓的 Math.random，換不掉；改查原始碼：情境這一路沒有任何一處抽規則的亂數（pick 只在 game.js 原本那一次）
    const noRnd = [talkLine, lnLines, lnLayers, lnCtx, lnFests, lnWant, lnTone, lnIdle, lnSaid, lnRank, lnGear, lnDeed].filter(f => /\brnd\(|\bpick\(|Math\.random/.test(f.toString())).map(f => f.name);
    ok(!noRnd.length, '情境話那一路抽了規則的亂數 ' + noRnd);
    out.talk = [ctxN, idleN];

    // 8. 舊存檔：沒有 S.ln 也讀得進來、照常說話
    reset(); const o = JSON.parse(serialize()); delete o.ln; ok(loadState(JSON.stringify(o)), '舊存檔讀不進來');
    ok(lnLines(who('np_qian'), chatCtx()).length && S.ln && S.ln.eq && S.ln.eq.d === -99, '舊存檔讀進來後沒補 S.ln');
    ok(loadState(serialize()), '有 S.ln 的存檔讀不進來');

    // 9. 同時不重句：魚會那天溪邊，附近的人輪流冒 200 句（每句都清掉「一天兩次」的帳，只靠 chBusy 擋），同時在的泡泡、前後兩句都不一樣
    const T9 = (s, d, h) => (s * D.SEASON_DAYS + d - 1) * 1440 + Math.round(h * 60);
    reset(); S.t = T9(1, 25, 9); gotoMap('wild', 35, 30); S.t = T9(1, 25, 9); festSync(); npcSync();
    for (const s of SAYS.slice()) sayDrop(s); CH_SEEN.length = 0;
    const c9 = chatCtx(), ppl = S.ents.filter(e => e.k === 'npc' && !e.dead && !isKid(e) && !isHostile(e));
    ok(c9.fz.some(f => f.id === 'yuhui' && f.st === 'on') && ppl.length >= 6, '魚會那天的情境或人不對 ' + JSON.stringify([c9.fz, ppl.length]));
    const dup = [], seq = []; let nul = 0;
    for (let i = 0; i < 200; i++) {
      lnS().said = {}; const e = ppl[i % ppl.length], t = chatLine(e, c9); if (!t) { nul++; continue; }
      if (seq.slice(-2).includes(t)) dup.push([i, t]);
      chSay(e, t); seq.push(t); const on = SAYS.filter(s => s.chat); if (on.length > CH.MAX) sayDrop(on[0]);
      const tx = SAYS.filter(s => s.chat).map(s => s.text); if (new Set(tx).size !== tx.length) dup.push([i, tx]);
      CH_SEEN.forEach(x => { x[1] -= CH.GAP + 500; });   // 下一句至少隔 CH.GAP
    }
    ok(!dup.length && seq.length >= 180, '同時在的泡泡撞句 ' + JSON.stringify([dup.slice(0, 3), seq.length, nul]));
    out.sameLine = [seq.length, new Set(seq).size];

    // 10. 一搭一唱照情境先後：魚會那天挑魚會的、獸潮那天挑獸潮的（CHAT_RNG 小於 0.7 一律挑最前面的情境）
    const duoOf = (k) => CHAT_DUO.filter(x => x[0] === k).map(x => chQuote(x[1]));
    window.CHAT_RNG = () => 0.1; const a10 = ppl.find(e => lnTrade(DEF[e.def]) !== 'fish') || ppl[0], gotYu = [];
    for (let i = 0; i < 10; i++) { for (const s of SAYS.slice()) sayDrop(s); CH_SEEN.length = 0; window.CHAT_RNG = (() => { let k = i; return () => ((k++ * 0.137) % 0.69); })(); const D2 = chatDuo(a10, c9); gotYu.push(D2 && D2[0]); }
    ok(gotYu.every(s => duoOf('yuhui').includes(s)), '魚會那天一搭一唱沒聊魚會 ' + JSON.stringify(gotYu));
    reset(); S.t = at(1, 10, 10); S.tide = { start: day(), end: day() + 1, next: 0 }; const c10 = chatCtx(), a10b = S.ents.find(e => e.def === 'np_zhou'), gotTd = [];
    for (let i = 0; i < 10; i++) { for (const s of SAYS.slice()) sayDrop(s); CH_SEEN.length = 0; window.CHAT_RNG = (() => { let k = i; return () => ((k++ * 0.137) % 0.69); })(); const D2 = chatDuo(a10b, c10); gotTd.push(D2 && D2[0]); }
    ok(c10.tide && gotTd.every(s => duoOf('tide').includes(s)), '獸潮那天一搭一唱沒聊獸潮 ' + JSON.stringify(gotTd));
    delete window.CHAT_RNG; S.tide = { start: 0, end: 0, next: day() + 9 };
    out.duo = { yu: gotYu.slice(0, 3), tide: gotTd.slice(0, 3) };

    // 11. 同一人連問十次：不會三次連著同一類（見聞、節慶搶話、情境、平常）；五個人、平常日與節日（十二神祭，節慶話會搶）
    const runs = (A) => A.some((x, i) => i >= 2 && x === A[i - 1] && x === A[i - 2]);
    const fest12 = (() => { reset(); for (let d = 0; d < 360; d++) { S.t = d * 1440 + 600; if (festOf(S.t) && !chatCtx().mist) return S.t; } return 0; })();
    const ten = [], bad11 = [];
    for (const [tag, t0] of [['平常日', at(1, 15, 10)], ['十二神祭', fest12]]) {
      reset(); S.t = t0; if (tag === '平常日') while (chatCtx().fz.length || chatCtx().mist) S.t += 1440;
      for (const id of ['np_zhou', 'np_qian', 'np_liu', 'np_shigan', 'np_baizhu']) {
        const e = who(id); if (!e) { bad11.push('沒有 ' + id); continue; }
        const cats = [], said = [];
        for (let i = 0; i < 10; i++) { const has = lnLines(e, chatCtx()).length; said.push(talkLine(e)); cats.push(LN_TK.get(e)[0] + (has ? '' : '（情境話說完了）')); }
        if (runs(cats.map((c, i) => c.includes('（') ? i : c))) bad11.push([tag, id, cats]);   // 這一天的情境話全鎮都說過兩次了，只剩平常話，不算
        ten.push(`【${tag}】${eName(e)}（${id}）`); said.forEach((s, i) => ten.push(`  ${i + 1}. [${cats[i]}] ${s}`));
      }
    }
    ok(fest12 && !bad11.length, '同一人連三次同一類 ' + JSON.stringify(bad11.slice(0, 2)));
    out.ten = ten;

    // 12. 鍛劍、比武的名次：鎮民會提（you.rank），鐵匠說鍛劍的、兵說比武的；提兩次就停
    reset(); S.t = at(1, 15, 10); tnX().mh.push([day(), 'local', 'forge', 1]);
    const r12 = chatCtx().rank, sm = S.ents.find(e => e.k === 'npc' && lnTrade(DEF[e.def]) === 'smith' && lnResident(e) && !LN_NP[e.def]);
    const L12 = sm && lnLines(sm, chatCtx());
    ok(r12 && r12.t === 'forge' && r12.n === '鍛劍大會' && L12 && L12.some(x => LN_JOB.smith['you.rank.forge'].includes(x.raw)), '鍛劍名次沒被提 ' + JSON.stringify([r12, sm && sm.def]));
    const g12 = []; for (const id of ['np_qian', 'np_liu', 'np_zhou', 'np_shigan', 'np_baizhu']) for (let i = 0; i < 6; i++) { const n = lnTold(r12.k), s = talkLine(who(id)); if (lnTold(r12.k) > n) g12.push(id + '：' + s); }
    ok(g12.length === LN.TOLD && !chatCtx().rank, '交談沒提到鍛劍名次、或提超過兩次 ' + JSON.stringify(g12));
    tnX().mh.push([day(), 'local', 'duel', 2]); const r12b = chatCtx().rank;
    ok(r12b && r12b.t === 'duel' && /比武大會/.test(r12b.n), '比武名次沒接上 ' + JSON.stringify(r12b));
    out.rank = g12;

    // 13. 情境話比例：300 次交談裡情境話 50%–70%，平常話不連三次；泡泡也一樣
    reset(); S.t = at(1, 15, 10); while (chatCtx().fz.length || chatCtx().mist) S.t += 1440;
    const e13 = who('np_zhou'), d13 = DEF[e13.def], cat13 = [];
    for (let i = 0; i < 300; i++) { e13.talkDay = day(); lnS().said = {}; talkLine(e13); cat13.push(LN_TK.get(e13)[0]); }
    const nc = cat13.filter(x => x === 'ctx').length, share = nc / (nc + cat13.filter(x => x === 'idle').length);   // 見聞、搶話不算
    out.cat13 = ['ctx', 'idle', 'lore', 'fest'].map(k => k + ' ' + cat13.filter(x => x === k).length).join('、');
    ok(share >= 0.5 && share <= 0.7 && !runs(cat13), '交談情境話比例不對 ' + share);
    CH_H = []; const b13 = []; for (let i = 0; i < 300; i++) { lnS().said = {}; LN_LAST.delete(e13); for (const s of SAYS.slice()) sayDrop(s); CH_SEEN.length = 0; const s = chatLine(e13, chatCtx()); b13.push(d13.lines.some(q => chQuote(q) === s) ? 'i' : 'c'); }
    const bs = b13.filter(x => x === 'c').length / 300;
    ok(bs >= 0.5 && bs <= 0.7 && !runs(b13), '泡泡情境話比例不對 ' + bs);
    out.share = [share, bs];

    // 14. 魚會的人跟你說話（yuTalk）也聽得到招牌話：周秤頭、江老七（開竿後）；賽廚那天的胡保正
    reset(); S.t = T9(1, 25, 9); gotoMap('wild', 35, 30); S.t = T9(1, 25, 9); festSync(); npcSync();
    const sig = (id, n) => { const e = who(id); if (!e) return 'none'; const all = Object.values(LN_NP[id]).flat(); let k = 0; for (let i = 0; i < n; i++) { lnS().said = {}; if (all.includes(talkLine(e))) k++; } return k; };
    const s14 = { host: sig('yu_host', 100), f0: sig('yu_f0', 100) };
    reset(); const scD = flStart(M2.sc) * 1440; S.t = scD + 9 * 60; gotoMap('wild', 80, 27); S.t = scD + 9 * 60; festSync(); npcSync(); s14.sch = sig('m2_sch', 100);
    ok(Object.values(s14).every(n => n > 0), '魚會、賽廚的主事跟你說話時沒有招牌話 ' + JSON.stringify(s14));
    out.sig = s14;
    return { fail, out };
  });
  console.log(JSON.stringify(r.out, null, 1));
  if (errs.length) console.log('ERRS', errs.slice(0, 5));
  console.log(r.fail.length ? 'FAIL ' + JSON.stringify(r.fail, null, 1) : 'ALL OK');
  await b.close(); process.exit(r.fail.length || errs.length ? 1 : 0);
})();
