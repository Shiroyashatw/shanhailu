// 第 39 批 9M 東山勢力：五張圖的地標都擺上、不擋路；五塊差事牌在總壇門口；定時的事（青龍晨鐘人走到位、黑水子時船燈一盞一盞亮、三身整點全城停一息）；
// 渠堤沒補淹水三天後收掉；圖紙失竊沒查到兩條線索不能說真相；義肢一小時內跑到多給 8 兩；對賬選錯賞錢減半；S.fdm 存讀檔還在。
// 用法：node v2/tests/fach_dongshan.js
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; window.FQ_AMBUSH = 0; window.FE_OFF = 1; });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const SEED = await require('./hold')(p);   // 定住：不然每次走的不一樣（SEED=數字 換一局）
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }, out = {};
    newGame(); closePanel();
    const calm = () => { P.hp = maxHp(); P.sat = 100; P.fat = 0; S.over = null; S.arrest = null; P.wanted = 0; closePanel(); headClose(); for (const e of S.ents) if (e.k === 'mon') e.dead = 1; };
    const at = (h, mm) => { S.t = Math.floor(S.t / 1440) * 1440 + h * 60 + (mm || 0); };
    const walk = (k) => { const o = OB[k]; return GR[k] !== G.WATER && GR[k] !== G.DEEP && (!o || o === O.DOOR || !ODEF[o].b); };
    const reachN = (k0) => { const s = new Uint8Array(MW * MH), q = [k0]; s[k0] = 1; for (let h = 0; h < q.length; h++) { const c = q[h]; for (const [dx, dy] of DIRS) { const x = c % MW + dx, y = ((c / MW) | 0) + dy; if (!inb(x, y)) continue; const n = K(x, y); if (!s[n] && walk(n)) { s[n] = 1; q.push(n); } } } return q.length; };

    // ---- 地標、差事牌 ----
    const MIN = { zhendong: 2, fusang: 4, qigong: 5, sanshen: 1, heishui: 6 }, BOARD = { zhendong: 'fq_ql_gate', fusang: 'fq_ws_hall', qigong: 'fq_qj_hall', sanshen: 'fq_hg_door', heishui: 'fq_hst_pier' };
    out.put = {};
    for (const m in MIN) {
      const e = MAPS[m].entry || [P.x, P.y]; gotoMap(m, e[0], e[1]); calm(); festSync();
      const put = FDM_PUT[m] || []; out.put[m] = put.length; ok(put.length >= MIN[m], `${m} 地標只擺上 ${put.length} 件`);
      const B = FQ_B[BOARD[m]]; ok(B && OB[K(B.x, B.y)] === O.FQ_BOARD, `${m} 差事牌沒擺在地上`);
      const fr = DIRS.map(([dx, dy]) => K(B.x + dx, B.y + dy)).find(walk); ok(fr != null, `${m} 差事牌旁邊站不了人`);
      if (fr == null) continue;
      // 拿掉我擺的件，走得到的格數不該多出比件數還多的格
      const mine = []; for (let k = 0; k < MW * MH; k++) if (OB[k] === O.FDM_FOOT || put.some(([o, x, y]) => K(x, y) === k && OB[k] === o)) mine.push([k, OB[k]]);
      const n1 = reachN(fr); for (const [k] of mine) OB[k] = 0; const n0 = reachN(fr); for (const [k, o] of mine) OB[k] = o;
      ok(n1 >= n0 - mine.length, `${m} 地標隔開了路（少了 ${n0 - n1} 格，擺了 ${mine.length} 件）`);
      ok(put.every(([o, x, y]) => ODEF[o].n && OB[K(x, y)] === o), `${m} 地標記錄跟地上對不上`);
    }
    ok((FDM_PUT.qigong || []).some(p => p[0] === O.FDM_MILL), '奇肱國的大風車沒擺上');
    ok(OBJSPR[O.FDM_MILL].v[0].length >= 2, '大風車不會轉');

    // ---- 定時的事 ----
    gotoMap('zhendong', 71, 27); calm(); at(6, 5);
    ok(String(anchorOf(DEF.zd_bellman, 6)) === '0,76,23,0', '青龍晨鐘：敲鐘的沒走到鐘下 ' + anchorOf(DEF.zd_bellman, 6));
    at(9); ok(String(anchorOf(DEF.zd_bellman, 9)) !== '0,76,23,0', '青龍晨鐘：過了六點還站在鐘下');
    at(6, 5); delete fdmS().r.zhendong; let n0 = S.log.length, lm = S.log[S.log.length - 1]; fdmRiteTick();
    ok(S.log.slice(S.log.indexOf(lm) + 1).some(l => /晨鐘/.test(l.t)), '青龍晨鐘：訊息列沒說'); lm = S.log[S.log.length - 1]; fdmRiteTick();
    ok(S.log[S.log.length - 1] === lm, '青龍晨鐘：同一天說了兩次');
    gotoMap('heishui', 86, 23); calm();
    const boats = (FDM_PUT.heishui || []).filter(p => p[0] === O.FDM_BOAT), lit = () => boats.map(p => variantOf(O.FDM_BOAT, p[1], p[2], K(p[1], p[2]))).join('');
    at(12); out.boat12 = lit(); at(0, 1); out.boat0 = lit(); at(0, 59); out.boat059 = lit(); at(5); out.boat5 = lit();
    ok(!/1/.test(out.boat12) && !/1/.test(out.boat5), '黑水船燈：白天也亮'); ok(out.boat0[0] === '1' && /0/.test(out.boat0), '黑水船燈：子時不是一盞一盞亮'); ok(!/0/.test(out.boat059), '黑水船燈：子時過完還有沒亮的');
    at(10, 0); gotoMap('sanshen', 56, 30); calm();   // 先調到白天再進城：清晨五點進去的話，有幾局全城都還睡著，一個人都挑不到
    const nps = S.ents.filter(e => e.k === 'npc' && DEF[e.def] && DEF[e.def].map === 'sanshen' && e.st === 'n').slice(0, 6);
    at(10, 0); const pos0 = nps.map(e => [e.x, e.y, e.tx, e.ty].join()).join(';'); for (let i = 0; i < 30; i++) nps.forEach(e => npcTurn(e));
    ok(nps.length && nps.map(e => [e.x, e.y, e.tx, e.ty].join()).join(';') === pos0, '三身整點：鎮民沒停下');

    // ---- 事件：渠堤沒補淹三天；圖紙失竊要兩條線索才說得了真相 ----
    gotoMap('zhendong', 60, 44); calm(); at(9);
    let ev = feStart('fe_ql_dike', 'zhendong'); feEnd(ev); festSync();
    const wet = () => FDM_FLOOD_AT.zhendong.filter(([x, y]) => OB[K(x, y)] === O.FDM_FLOOD).length;
    out.flood = wet(); ok(out.flood >= 4, '渠堤沒補：街上沒淹水 ' + out.flood);
    const sv = serialize(); ok(JSON.parse(sv).face.fx.some(x => x.k === 'flood'), '淹水沒存進檔');
    for (let i = 0; i < 4; i++) { S.t = (Math.floor(S.t / 1440) + 1) * 1440 + 7 * 60; feDawn(); } festSync();
    ok(wet() === 0, '淹水過了三天還在');
    gotoMap('qigong', 58, 54); calm();
    ev = feStart('fe_qjhg_theft', 'qigong'); const D = FE.fe_qjhg_theft;
    const truth = () => D.acts(ev).find(a => /真相/.test(a.label));
    ok(truth().dis, '圖紙失竊：一條線索都沒有就能說真相');
    D.use(ev, 0); closePanel(); ok(truth().dis, '圖紙失竊：一條線索就能說真相');
    D.use(ev, 1); closePanel(); ok(!truth().dis, '圖紙失竊：兩條線索還不能說真相');
    const q0 = fqRepOf('qianji'), h0 = fqRepOf('huangu'); truth().fn(ev);
    ok(fqRepOf('qianji') === q0 + 2 && fqRepOf('huangu') === h0 + 2, '圖紙失竊：說了真相兩家沒各 +2');
    ok(feS().hist[0].key === 'fe_qjhg_theft' && /肱小七/.test(feS().hist[0].line), '圖紙失竊：結局沒提學徒');

    // ---- 差事：義肢限時、對賬選錯 ----
    const force = (id) => { const T = FQ_T[id], X = fqS(); X.of[T.f] = [{ k: id + ':' + X.d, id, t: T.gen({ f: T.f, d: X.d, r: (j) => wr('t:' + id, X.d, j), pick: (a) => a[0] }) }]; X.took[T.f] = []; return fqTake(T.f, id + ':' + X.d, fqBoardsOf(T.f)[0].id); };
    for (const f of ['huangu', 'hst']) if (fqRepOf(f) < 30) fqRepAdd(f, 30 - fqRepOf(f));
    for (const [mins, bonus] of [[40, 8], [90, 0]]) {
      fqS().took.huangu = []; delete fqS().of.huangu; at(9); ok(!force('g_limb'), '義肢接不了'); const q = fqMine('huangu');
      S.t += mins; FQ_T.g_limb.pick[0][1](q); headClose(); ok((q.t.bonus || 0) === bonus && q.ok, `義肢花 ${mins} 分鐘，多給的是 ${q.t.bonus || 0}`);
      const g = P.gold; fqClaim(q, 'fq_hg_door'); ok(P.gold - g === q.reward + bonus, `義肢交差拿到 ${P.gold - g}`);
    }
    for (const [i, half] of [[1, false], [0, true]]) {
      fqS().took.hst = []; delete fqS().of.hst; at(9); ok(!force('t_tally'), '對賬接不了'); const q = fqMine('hst'), r0 = q.reward;
      FQ_T.t_tally.pick[i][1](q); headClose(); ok(q.ok && q.reward === (half ? Math.ceil(r0 / 2) : r0), `對賬選第 ${i + 1} 行，賞錢 ${q.reward}／${r0}`);
      fqClaim(q, 'fq_hst_pier');
    }

    // ---- 存讀檔 ----
    fdmS().r.test = 7; const s2 = serialize(); ok(JSON.parse(s2).fdm.r.test === 7, 'S.fdm 沒存進檔');
    return { fail, out };
  });
  console.log(JSON.stringify(r.out));
  const bad = r.fail.concat(errs);
  if (bad.length) { console.log('SEED=' + SEED + ' FAIL\n' + bad.join('\n')); process.exitCode = 1; } else console.log('fach_dongshan OK');
  await b.close();
})();
