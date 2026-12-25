// 海內・海外（V2-UF）的事與路遇：兩家火併、大潮（黑水渡）、機關失控（奇肱國）、逃亡夜（三身國），每件插手與不管兩條路；六件路遇
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = [];
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const r = await p.evaluate(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const D = 40, T = (d, h) => (d - 1) * 1440 + Math.round(h * 60);
    const peace = () => { closePanel(); headClose(); S.over = 0; S.arrest = null; P.wanted = 0; P.hp = maxHp(); P.fat = 0; P.sat = 90; };
    const go = (m, x, y, t) => { peace(); S.t = t; if (mapId() !== m) gotoMap(m, x, y); P.x = x; P.y = y; S.t = t; festSync(); festSync(); peace(); };
    const npc = (id) => S.ents.find(e => e.def === id && !e.dead);
    const btns = (e) => { let o = []; for (const f of WK_TALK) o = o.concat(f(e) || []); return o; };
    const say = (e, act) => { const c = { line: '' }; WK_ON[act].call(c, e); return c.line; };
    const cnt = (o) => { let n = 0; for (let k = 0; k < OB.length; k++) if (OB[k] === o) n++; return n; };
    const all = (o) => { const a = []; for (let k = 0; k < OB.length; k++) if (OB[k] === o) a.push([k % MW, (k / MW) | 0]); return a; };
    const pick = (i) => { ok(PANEL && PANEL.on && PANEL.on.pick, '沒有選項面板'); if (PANEL && PANEL.on.pick) PANEL.on.pick.call(PANEL, String(i)); closePanel(); };
    const force = (id, day) => { window.REVT_FORCE = id ? { id, day } : null; };
    const reset = (id) => { if (S.hwx) delete S.hwx.ev[id]; };
    P.gold = 300;
    // 往後找一天：那一區前後五天都沒事（不管的後果、收場的檢查用；排程跟種子走，每次開局不同）
    const calm = (R, from) => { for (let d = from; d < from + 400; d++) { let bad = 0; for (let k = 0; k <= 5; k++) if (revtAt(R, d - k)) bad = 1; if (!bad) return d; } return from; };
    ok(['hwx_feud', 'hwx_tide', 'hwx_haywire', 'hwx_flee'].every(id => REVT[id]) && REVT.hwx_flee.region === 'haiwai' && REVT.hwx_feud.region === 'haine', 'REVT 沒登記');
    // 排程：一年裡四件都排得到
    const seen = new Set(); for (let d = 1; d <= 480; d++) { const a = revtAt('haine', d), c = revtAt('haiwai', d); if (a) seen.add(a.id); if (c) seen.add(c.id); }
    ok(['hwx_feud', 'hwx_tide', 'hwx_haywire', 'hwx_flee'].every(id => seen.has(id)), '一年多裡不是四件都排到 ' + [...seen]);

    // ---------- 兩家火併 ----------
    force('hwx_feud', 2); go('heishui', 56, 59, T(D, 14));
    ok(cnt(O.HWX_BARRI) === 4 && OB[K(57, 60)] === O.HWX_DISPUTE && ['hwx_fh1', 'hwx_fh2', 'hwx_fs1', 'hwx_fs2'].every(npc), '火併的樣子沒擺上');
    ok(/搶一筆貨/.test(stirTags()) && /火併/.test(hs2JobWhy('hs')), '火併的牌子或派活不對');
    const ghost = S.ents.find(e => e.k === 'npc' && shopOf(e) === 'hs2_ghost'); if (ghost) { S.t = T(D, 23.5); ok(/早點收/.test(canTrade(ghost) || ''), '火併時鬼市沒早收：' + canTrade(ghost)); S.t = T(D, 14); }
    // 站黑水盟
    const por = npc('hs2_porter'); ok(btns(por).some(x => x.act === 'hwx_side'), '苦力頭沒有站隊按鈕');
    facRep('star', 20); const r0 = hsRep(), s0 = repOf('star'); say(por, 'hwx_side'); festSync();
    ok(hwxEvSt('hwx_feud').done === 'hs' && hsRep() === r0 + 5 && repOf('star') === s0 - 5, '站隊聲望不對 ' + [hsRep() - r0, repOf('star') - s0]);
    ok(cnt(O.HWX_BARRI) === 0 && !npc('hwx_fh1'), '了結了路障、打手沒撤');
    // 說和：三輪都對
    reset('hwx_feud'); festSync(); ok(cnt(O.HWX_BARRI) === 4, '重來沒擺回去');
    const g0 = P.gold; hwxMediate(); for (const m of HWX_MED) PANEL.on.say.call(PANEL, String(m.ok)); closePanel();
    ok(hwxEvSt('hwx_feud').done === 'peace' && P.gold === g0 + 20, '說和不對');
    // 說和：錯兩次就崩
    reset('hwx_feud'); hwxMediate(); const w = (HWX_MED[0].ok + 1) % 3; PANEL.on.say.call(PANEL, String(w)); PANEL.on.say.call(PANEL, String(w)); closePanel();
    ok(hwxEvSt('hwx_feud').med === -1 && !hwxEvSt('hwx_feud').done, '傳錯兩次沒談崩');
    // 摸一包：打手翻臉
    const g1 = P.gold; hwxSteal(); festSync(); ok(P.gold === g1 + 60 && countItem('hs2_pearl') >= 1 && npc('hwx_fh1') && npc('hwx_fh1').st === 'h', '摸貨不對');
    // 不管：照種子定輸贏，輸的那邊之後沒活
    force(null); window.HWX_FORCE = { live: 1 }; reset('hwx_feud'); for (const e of S.ents.filter(e => /^hwx_f[hs]/.test(e.def))) S.ents.splice(S.ents.indexOf(e), 1);
    let fe = null; for (let d = 5; d < 480 && !fe; d++) { const a = revtAt('haine', d); if (a && a.id === 'hwx_feud') fe = a; }
    ok(fe, '一年多裡沒有火併');
    if (fe) { go('heishui', 56, 59, T(fe.end + 1, 10)); const aft = hwxEvAfter('hwx_feud', 5); ok(aft && aft.start === fe.start, '火併結束後查不到');
      const win = hwxFeudWin(aft), lose = win === 'hs' ? 'star' : 'hs'; ok(/沒活|不出貨/.test(hs2JobWhy(lose)) && !/沒活|不出貨/.test(hs2JobWhy(win) || ''), '輸的那邊還有活 ' + win);
      out.feudWin = win; go('heishui', 56, 59, T(fe.end + 7, 10)); ok(!/沒活|不出貨/.test(hs2JobWhy(lose) || ''), '過了五天還沒活'); }
    window.HWX_FORCE = null;

    // ---------- 大潮 ----------
    force('hwx_tide', 1); go('heishui', 56, 59, T(D, 9));
    ok(GR[K(40, 64)] === G.SHALLOW && GR[K(76, 62)] === G.SHALLOW && cnt(O.HWX_HCRATE) === 3, '大潮第一天沒淹棧橋或沒有泡水的貨');
    ok(/大潮/.test(ferryWhy()), '大潮上午還開船');
    if (ghost) ok(/不擺/.test(canTrade(npc(ghost.def)) || ''), '大潮鬼市還開');
    const g2 = P.gold, hr = hsRep(); for (const [x, y] of all(O.HWX_HCRATE)) { P.x = x; P.y = y - 1; ODEF[O.HWX_HCRATE].use(x, y); festSync(); }
    ok(P.gold === g2 + 24 && hsRep() === hr + 2 && cnt(O.HWX_HCRATE) === 0, '搶貨不對 ' + [P.gold - g2, hsRep() - hr]);
    force('hwx_tide', 2); go('heishui', 14, 62, T(D + 1, 9));
    ok(GR[K(40, 64)] === HS2_GR0[K(40, 64)] && cnt(O.HWX_FLOT) === 5, '第二天棧橋沒退或灘上沒東西 ' + cnt(O.HWX_FLOT));
    const f0 = all(O.HWX_FLOT)[0], inv0 = P.inv.length; ODEF[O.HWX_FLOT].use(f0[0], f0[1]); festSync(); ok(cnt(O.HWX_FLOT) === 4 && P.inv.length >= inv0, '撿不起來');
    S.t = T(D + 1, 18); festSync(); ok(cnt(O.HWX_FLOT) <= 1, '傍晚灘上的東西沒少 ' + cnt(O.HWX_FLOT));
    // 不管：三箱沒搶，之後碼頭貴一成；搶完了不貴
    force(null); window.HWX_FORCE = { hwx_tide_after: { start: 1, st: null } }; ok(hwxTideLoss(), '沒搶貨該貴一成');
    window.HWX_FORCE = { hwx_tide_after: { start: 1, st: { cr: 7 } } }; ok(!hwxTideLoss(), '搶完了不該貴'); window.HWX_FORCE = null;
    go('heishui', 56, 59, T(calm('haine', D + 3), 9)); ok(GR[K(40, 64)] === HS2_GR0[K(40, 64)], '大潮過了棧橋還淹著');

    // ---------- 機關失控 ----------
    force('hwx_haywire', 1); go('qigong', 70, 40, T(D, 20));
    ok(cnt(O.HWX_WBOT) === 4, '亂走的木人不是四個 ' + cnt(O.HWX_WBOT)); const at0 = JSON.stringify(all(O.HWX_WBOT));
    S.t += 10; festSync(); out.moved = JSON.stringify(all(O.HWX_WBOT)) !== at0; ok(out.moved, '十分鐘後木人沒換地方');
    // 每個謎題都有解；第一個照解法點格子修好
    for (const C of HWX_HAY.puz) {
      const cells = []; C.g.forEach((rw, y) => [...rw].forEach((c, x) => { if (c === '.') cells.push([x, y]); })); const parts = []; for (const k in C.inv) for (let i = 0; i < C.inv[k]; i++) parts.push(k); let sol = null;
      const rec = (i, rows, used) => { if (sol) return; if (i === parts.length) { if (qgEval(rows, C.want, C.inv) === 'ok') sol = rows; return; } for (let j = 0; j < cells.length; j++) { if (used & (1 << j)) continue; const [x, y] = cells[j]; const rr = rows.slice(); rr[y] = rr[y].slice(0, x) + parts[i] + rr[y].slice(x + 1); rec(i + 1, rr, used | (1 << j)); } };
      rec(0, C.g.slice(), 0); ok(sol, '木人的謎題沒有解 ' + JSON.stringify(C.g)); C._sol = sol;
    }
    {
      const spots = hwxBotSpots(), [bx, by] = spots[0]; P.x = bx; P.y = by + 1; ODEF[O.HWX_WBOT].use(bx, by); const C = HWX_HAY.puz[0], left = Object.assign({}, C.inv);
      C._sol.forEach((rw, y) => [...rw].forEach((c, x) => { if (C.g[y][x] !== '.' || c === '.') return; const cyc = ['s', 'L', '=']; let n = 1; for (const q of cyc) { if (q === c) break; if (left[q] > 0) n++; } for (let i = 0; i < n; i++) PANEL.on.cell.call(PANEL, x + ',' + y); left[c]--; }));
      const g3 = P.gold; PANEL.on.go.call(PANEL); closePanel(); festSync(); ok(hwxEvSt('hwx_haywire').fix & 1 && P.gold === g3 + HWX_HAY.pay && cnt(O.HWX_WBOT) === 3, '修木人不對');
    }
    // 驗貨木人攔人
    let info = ''; const I0 = UI.info; UI.info = (t, b2) => { info = b2; }; ODEF[O.QG_INSPECT].use(65, 55, K(65, 55)); UI.info = I0; ok(/不讓過|誰都不認得/.test(info), '驗貨木人沒攔人：' + info);
    // 起因：肱文說主發條；大齒輪柱換上發條，事就停
    ok(/主發條/.test(talkLine(npc('qg_plan'))), '肱文沒說起因'); ok(/換主發條/.test(ODEF[O.QG_TOWER].hint(K(60, 38)).act), '柱子沒有換發條的提示');
    addItem('qg_spring', 1); const g4 = P.gold, tg = repOf('tiangong'); UI.info = () => {}; ODEF[O.QG_TOWER].use(60, 38, K(60, 38)); UI.info = I0; festSync();
    ok(hwxEvSt('hwx_haywire').done && P.gold === g4 + HWX_HAY.fix && repOf('tiangong') === tg + 5 && cnt(O.HWX_WBOT) === 0, '換發條不對');
    ok(/修好了/.test(revtTag(revtOn('hwx_haywire'))), '修好了牌子沒變');
    // 不管：試機場擱著壞木人、閣主說話
    force(null); reset('hwx_haywire'); go('qigong', 70, 40, T(calm('haiwai', D + 2), 10)); window.HWX_FORCE = { hwx_haywire_after: { start: 1, st: null } }; festSync();
    ok(HWX_HAY.yard.every(([x, y]) => OB[K(x, y)] === O.HWX_WBOT), '沒人管試機場沒擱壞木人');
    let bl = ''; for (let i = 0; i < 30 && !/發條|壞木人/.test(bl); i++) bl = talkLine(npc('qg_boss')); ok(/發條|壞木人/.test(bl), '閣主沒說失控的事：' + bl);
    window.HWX_FORCE = null; festSync(); ok(cnt(O.HWX_WBOT) === 0, '壞木人沒收');

    // ---------- 逃亡夜 ----------
    force('hwx_flee', 1); go('sanshen', 26, 52, T(D, 22));
    ok(cnt(O.HWX_RUNNER) === 3 && npc('hwx_lw1') && npc('hwx_lw2'), '逃亡夜沒擺上 ' + cnt(O.HWX_RUNNER));
    const rs = hwxRunSpots(), hg = repOf('huangu'), g5 = P.gold, wc0 = hwxS().wc;
    ODEF[O.HWX_RUNNER].use(rs[0][0], rs[0][1]); pick(0); ok(P.gold === g5 + HWX_FLEE.back && repOf('huangu') === hg + 2, '交給樓衛不對');
    ODEF[O.HWX_RUNNER].use(rs[1][0], rs[1][1]); pick(1); ok(hwxS().wc === wc0 + 1 && repOf('huangu') === hg, '指去外村不對');
    festSync(); ok(cnt(O.HWX_RUNNER) === 1, '處理過的還在走');
    let ol = ''; for (let i = 0; i < 30 && !/舊腿/.test(ol); i++) ol = talkLine(npc('ss3_old')); ok(/舊腿/.test(ol), '老鍾沒提他的舊腿');
    go('sanshen', 26, 52, T(D, 10)); ok(cnt(O.HWX_RUNNER) === 0 && !npc('hwx_lw1'), '白天還有殘件或樓衛');
    // 不管：白布留在街上
    force('hwx_flee', 2); go('sanshen', 26, 52, T(D + 1, 10)); ok(cnt(O.HWX_RAG) >= 1, '第二天白天沒留白布'); out.rag = cnt(O.HWX_RAG);
    force(null); go('sanshen', 26, 52, T(calm('haiwai', D + 2), 10)); window.HWX_FORCE = { hwx_flee_after: { start: 1, st: null } }; festSync(); ok(cnt(O.HWX_RAG) === HWX_FLEE.path.length, '沒人管白布不對 ' + cnt(O.HWX_RAG));
    window.HWX_FORCE = null; reset('hwx_flee'); festSync(); ok(cnt(O.HWX_RAG) === 0, '白布沒收');

    // ---------- 路遇 ----------
    const E = { ghost: ['heishui', 26, 18, 21], pass: ['heishui', 56, 59, 10], hand: ['heishui', 16, 64, 10], chick: ['qigong', 70, 47, 10], shoes: ['qigong', 74, 52, 10], same: ['sanshen', 88, 40, 10] };
    let dd = D + 20; P.gold = 300; window.HWX_FORCE = { chick: 1 };
    for (const id in E) {
      const [m, x, y, h] = E[id]; dd++; go(m, x, y, T(dd, h)); window.HWX_FORCE = { chick: 1, enc: id }; hwxEncRoll(); festSync();
      const c = S.hwx.enc.cur; ok(c && c.id === id, '路遇沒出來 ' + id);
      if (!c) continue;
      if (HWX_ENC[id].npc) { const e = npc(HWX_ENC[id].npc); ok(e && btns(e).some(q => q.act === 'hwx_enc'), '路遇的人沒出來 ' + id); if (e) say(e, 'hwx_enc'); }
      else { ok(OB[K(c.x, c.y)] === O.HWX_ENC, '路遇的東西沒擺上 ' + id); ODEF[O.HWX_ENC].use(c.x, c.y); }
      pick(0); festSync();
      ok(S.hwx.enc.done[id] && !S.hwx.enc.cur && cnt(O.HWX_ENC) === 0 && !npc('hwx_epass') && !npc('hwx_esame'), '路遇了結不對 ' + id);
      window.HWX_FORCE = { enc: id }; hwxEncRoll(); ok(!S.hwx.enc.cur, '同一件路遇又出來 ' + id);
    }
    ok(countItem('hwx_shoes') === 1 && countItem('hwx_trinket') >= 1, '路遇買的東西沒到手');
    window.HWX_FORCE = null;
    // 說明頁
    const hp = helpPages(); ok(/兩家火併/.test(hp.find(x => x[0] === '黑水渡')[1]) && /機關失控/.test(hp.find(x => x[0] === '奇肱國')[1]) && /逃亡夜/.test(hp.find(x => x[0] === '三身國')[1]), '說明頁沒寫事件');
    save();
    return { fail, out };
  });
  console.log(JSON.stringify(r.out)); console.log('ERRS', JSON.stringify(errs.slice(0, 8)));
  const fail = r.fail.concat(errs); console.log(fail.length ? 'FAIL ' + JSON.stringify(fail, null, 1) : 'hwx3 ok'); await b.close(); process.exit(fail.length ? 1 : 0);
})();
