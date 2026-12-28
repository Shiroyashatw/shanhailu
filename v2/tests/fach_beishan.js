// 第 39 批 9L 北山與崑崙的勢：五家（玄武、冰部、鴉衛、合獸門、飲霧宗）的差事牌在地上、樣板各四件以上、事件各兩件（有一件兩家對上）；
// 地標擺上了不截路、9C 的旗燈掛上；定時的事到了時辰人來、過了就走、坐霧時人不動；大雪封關配給減半；冰牆沒補牆外有狼；
// 放鴉後閒聊多聽到傳聞；收傳聞差事會記條；合獸門放走獸扣聲望；存讀檔痕跡還在、舊檔（沒有 S.fh）讀得進來。
// 差事做完交差、事件插手與到期由 facq.js、face.js 對所有勢力跑一遍，這裡不重複。
// 用法：node v2/tests/fach_beishan.js
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; window.FE_OFF = 1; window.FQ_AMBUSH = 0; });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }, out = {};
    newGame(); closePanel();
    const calm = () => { P.hp = maxHp(); P.sat = 100; P.fat = 0; S.over = null; S.arrest = null; P.wanted = 0; closePanel(); headClose(); for (const e of S.ents) if (e.k === 'mon') e.dead = 1; };
    const atMin = (m) => { S.t = Math.floor(S.t / 1440) * 1440 + m; };
    const reachN = (sx, sy) => { const seen = new Uint8Array(MW * MH), q = [K(sx, sy)]; seen[q[0]] = 1; let n = 0;
      while (q.length) { const k = q.pop(); n++; const x = k % MW, y = (k / MW) | 0; for (const [dx, dy] of DIRS) { const nx = x + dx, ny = y + dy, nk = K(nx, ny); if (inb(nx, ny) && !seen[nk] && (passable(nx, ny) || OB[nk] === O.DOOR)) { seen[nk] = 1; q.push(nk); } } } return n; };

    // ---- 數量：五家樣板各四件以上、事件各兩件、一件兩家對上 ----
    for (const f of FH_FACS) {
      ok(Object.values(FQ_T).filter(T => T.f === f).length >= 4, `${f} 差事樣板不到四件`);
      ok(Object.values(FE).filter(D => D.f[0] === f).length >= 2, `${f} 事件不到兩件`);
      ok(fqBoardsOf(f).some(B => B.x != null), `${f} 地上沒有差事牌`);
      ok(Object.values(FQ_T).filter(T => T.f === f).every(T => T.say && T.note && T.pay), `${f} 有差事沒寫清楚報酬`);
    }
    ok(Object.values(FE).some(D => FH_FACS.includes(D.f[0]) && D.f.length === 2), '沒有兩家對上的事件');

    // ---- 每張圖：牌子、地標、9C 旗燈、不截路 ----
    for (const m of ['zhenbei', 'hanyuan', 'sanwei', 'kunlun']) {
      gotoMap(m, MAPS[m].entry[0], MAPS[m].entry[1]); calm(); festSync();
      for (const B of Object.values(FQ_B)) if (B.m === m && FH_FACS.includes(B.f) && B.x != null) {
        ok(OB[K(B.x, B.y)] === O.FQ_BOARD, `${B.id} 地上沒有牌子`);
        ok(/差事/.test((objHint(K(B.x, B.y)) || {}).act || ''), `${B.id} 牌子沒有提示`);
        ODEF[O.FQ_BOARD].use(B.x, B.y); ok(PANEL && /差事/.test(document.getElementById('panel').innerText), `${B.id} 撞牌子沒開差事面板`); closePanel();
      }
      for (const [mm, o, x, y, w] of FH_SITES) if (mm === m) ok(OB[K(x, y)] === o && (w < 2 || OB[K(x + w - 1, y)] === O.WIDE), `${m} 地標沒擺上 ${x},${y}`);
      ok((FDS_DONE[m] || []).some(rw => FH_FACS.includes(rw.site.fac) && Object.keys(rw.put).length >= 2), `${m} 9C 的旗燈沒掛上`);
      // 地標拿掉前後，從進圖點走得到的格子數不能少太多（地標自己佔的格子以外）
      const st = MAPS[m].entry, n1 = reachN(st[0], st[1]); const sv = []; for (const [mm, o, x, y, w] of FH_SITES) if (mm === m) for (let i = 0; i < w; i++) { sv.push([K(x + i, y), OB[K(x + i, y)]]); OB[K(x + i, y)] = 0; }
      const n0 = reachN(st[0], st[1]); for (const [k, o] of sv) OB[k] = o; ok(n0 - n1 <= sv.length, `${m} 地標截斷了路（少了 ${n0 - n1} 格）`);
    }

    // ---- 定時的事：時辰到人來、過了就走；坐霧時人不動 ----
    for (const R0 of FH_RIT) {
      gotoMap(R0.m, MAPS[R0.m].entry[0], MAPS[R0.m].entry[1]); calm();
      atMin(R0.at[0] - 30); festSync(); ok(!S.ents.some(e => DEF[e.def] && DEF[e.def].fhRit === R0.id), `${R0.id} 還沒到時辰人就來了`);
      atMin(R0.at[0] + 1); festSync(); const es = S.ents.filter(e => DEF[e.def] && DEF[e.def].fhRit === R0.id); ok(es.length === R0.crew.length, `${R0.id} 時辰到了人沒來`);
      // 時間要跟著走：停在同一刻的話，路上遇到人聊兩句就聊不完
      for (let i = 0; i < 40; i++) { S.t += 2; for (const e of es) npcTurn(e); }
      const d = es[0] && DEF[es[0].def]; ok(d && mdist(es[0], { x: d.sched[0][1], y: d.sched[0][2] }) <= 2, `${R0.id} 人沒走到該站的地方 ${es[0] && [es[0].x, es[0].y]}`);
      const e0 = es[0]; if (e0) { P.x = e0.x; P.y = e0.y + 2; } const l0 = (S.log || []).length; atMin(R0.at[0] + 20); fhRitTick();
      atMin(R0.at[1] + 1); festSync(); ok(!S.ents.some(e => DEF[e.def] && DEF[e.def].fhRit === R0.id), `${R0.id} 過了時辰人還在`);
    }
    { gotoMap('kunlun', 20, 66); calm(); atMin(905); festSync(); for (const f of SFL_TICKS) f(); const k = S.ents.find(e => /^wg3_k/.test(e.def)); if (k) { const x = k.x, y = k.y; for (let i = 0; i < 10; i++) npcTurn(k); ok(k.x === x && k.y === y, '坐霧時霧客還在走'); } else ok(0, '霧客營沒人'); }

    // ---- 大雪封關：配給減半 ----
    gotoMap('zhenbei', 77, 47); calm(); atMin(600);
    { addItem('zb_pai', 1); P.gold = 500; const ev = feStart('fe_xw_snow', 'zhenbei'); ok(ev, '大雪封關開不起來'); const n0 = countItem('zb_zhuan'); zbS().ration = -1; zbRation(); const n1 = countItem('zb_zhuan');
      feEnd(ev); S.t += 1440; zbS().ration = -1; const n2a = countItem('zb_zhuan'); zbRation(); const n2 = countItem('zb_zhuan') - n2a;
      out.ration = [n1 - n0, n2]; ok(n2 > 0 && n1 - n0 < n2, `大雪封關配給沒減半 ${n1 - n0} / ${n2}`); }
    // ---- 冰牆沒補：牆外的狼摸進中關前場；三天後就沒了 ----
    calm(); S.fh = null; { const ev = feStart('fe_xw_crack', 'zhenbei'); feEnd(ev); }
    ok(fhFx('beast', 'zhenbei'), '冰牆沒補沒留痕跡'); gotoMap('guandao', 30, 45); gotoMap('zhenbei', 55, 12);
    ok(S.ents.filter(e => e.fhWall && !e.dead).length === 2, '冰牆沒補，中關前場沒有狼');
    { const sv = serialize(); newGame(); ok(loadState(sv) && fhFx('beast', 'zhenbei'), '讀檔後冰牆的痕跡不見了'); }
    S.t += 1440 * 4; calm(); gotoMap('guandao', 30, 45); gotoMap('zhenbei', 55, 12); ok(!S.ents.some(e => e.fhWall && !e.dead), '痕跡過期了狼還在');

    // ---- 大放鴉：之後幾天閒聊多聽到傳聞 ----
    { const n = (on) => { let c = 0; for (let d = 0; d < 20; d++) { S.t += 1440; if (on) fhFxAdd('rumor', '', 2); else S.fh.fx = []; S.npc.cday = -1; S.npc.heard = []; for (let i = 0; i < 6; i++) if (rumorChat()) c++; } return c; };
      const a = n(0), z = n(1); out.chat = [a, z]; ok(z > a, `放鴉後閒聊沒多聽到傳聞 ${a}→${z}`); S.fh.fx = []; }
    // ---- 收傳聞：接了以後每聽一則就記一條 ----
    { facS().crow = 30; const X = fqS(); X.of.crow = [{ k: 'cr:1', id: 'cw_rumor', t: FQ_T.cw_rumor.gen({ r: () => 0, pick: (a) => a[0] }) }]; X.took.crow = []; fqTake('crow', 'cr:1', 'fq_cw_post');
      const q = fqMine('crow'); ok(q, '收傳聞接不了'); S.npc.heard = []; const n0 = countItem('fq_cw_note'); rumorNew(); ok(countItem('fq_cw_note') === n0 + 1, '聽了傳聞沒記條'); if (q) fqFail(q, '測試'); }
    // ---- 馴獸放走：合獸門扣聲望、破曉加 ----
    { facS().heshou = 30; const X = fqS(); X.of.heshou = [{ k: 'hs:1', id: 'hs_tame', t: FQ_T.hs_tame.gen({ r: () => 0, pick: (a) => a[0] }) }]; X.took.heshou = []; fqTake('heshou', 'hs:1', 'fq_hs_mouth');
      const q = fqMine('heshou'); ok(q, '馴獸接不了');
      if (q) { gotoMap('kunlun', 60, 70); calm(); festSync(); const h0 = repOf('heshou'), d0 = repOf('dawn'); fqUse(q); const o = HEAD && HEAD.opts.find(x => /欄門/.test(x.label)); ok(o, '馴獸沒有放走的選項'); if (o) o.fn(); headClose();
        out.tame = [repOf('heshou') - h0, repOf('dawn') - d0]; ok(!fqMine('heshou') && repOf('heshou') < h0 && repOf('dawn') > d0, `放走沒有後果 ${out.tame}`); } }

    // ---- 舊檔：沒有 S.fh ----
    { const sv = JSON.parse(serialize()); delete sv.fh; if (sv.S) delete sv.S.fh; newGame(); ok(loadState(JSON.stringify(sv)), '舊檔讀不進來'); gotoMap('zhenbei', 55, 12); festSync(); ok(!fhFx('beast'), '舊檔多了痕跡'); fhFxAdd('rumor', '', 1); ok(fhFx('rumor'), '舊檔補不上 S.fh'); }
    return { fail, out };
  });
  console.log(JSON.stringify(r.out));
  await b.close();
  const all = r.fail.concat(errs);
  if (all.length) { console.log('FAIL\n' + all.join('\n')); process.exit(1); }
  console.log('fach_beishan OK');
})();
