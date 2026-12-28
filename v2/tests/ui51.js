// 第 51 批 V2-C2 介面收尾：node v2/tests/ui51.js（SHOTDIR=資料夾 就順便出對照圖）
// 剛進圖就按 M 的時間、補完自動換圖；直達線到過才有、繞開別的牌子；每一種住宿寫的時刻就是醒來的時刻；路程一個數、跟真的走的步數差不多；
// 對話環超過 8 顆收進「其他」（真按鍵開、關、執行）、同名的有區分；倒下的說明全看得到；教學每一步的框放得下。教學整段的真按鍵在 keys5.js
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }); p.setDefaultTimeout(180000);
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; window.STIR_OFF = true; window.EVT_OFF = true; window.CHAT_OFF = 1; });
  const errs = [], fail = [], ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail.push(m); }, ev = (f, a) => p.evaluate(f, a);
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const shot = async (n) => { if (process.env.SHOTDIR) { await p.mouse.move(640, 5); await p.waitForTimeout(400); await p.screenshot({ path: path.join(process.env.SHOTDIR, n + '.jpg'), type: 'jpeg', quality: 82 }); } };
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForFunction(() => typeof S !== 'undefined' && S && P && typeof wb51Road === 'function' && typeof PANEL !== 'undefined');
  await ev(() => {
    save = () => {}; SHL_TIME.weatherHere = () => 'clear';
    window.T = {
      fresh() { closePanel(); headClose(); newGame(); closePanel(); S.t = 1440 * 5 + 600; S.ents = S.ents.filter(e => e.k !== 'mon'); UI.refresh(); },
      go(m) { closePanel(); headClose(); if (mapId() !== m) gotoMap(m, 56, 40); closePanel(); headClose(); draw(performance.now()); },
      // 站到他旁邊
      by(id) { const e = S.ents.find(x => x.def === id && !x.dead); S.ents.filter(x => x.k === 'mon' || (x.k === 'ani' && mdist(x, e) < 4)).forEach(x => { x.dead = 1; }); if (S.pw && S.pw.list) S.pw.list.length = 0; e.st = 'n'; const c = DIRS.find(d => passable(e.x + d[0], e.y + d[1]) && !entAt(e.x + d[0], e.y + d[1])) || [0, 1]; P.x = e.x + c[0]; P.y = e.y + c[1]; P.stance = 0; return e; }
    };
    T.fresh();
  });

  // 1. 剛進圖就按 M：250 ms 內出面板，之後自己補完、換圖；補完的圖跟一次畫完的一樣
  // 進圖、按鍵在同一段程式裡：中間沒有空檔讓它先畫
  const lag = [];
  for (const m of ['guandao', 'zhennan', 'wild', 'yanzhou']) {
    const r = await ev((m) => { T.go(m === 'wild' ? 'guandao' : 'wild'); T.go(m); const s = vcState(), left = s.todo.size, t = performance.now(); dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyM', key: 'm', bubbles: true })); const o = { m, left, ms: Math.round(performance.now() - t), pan: !!PANEL, src: panelEl.querySelector('img.bigmap').src.length }; window._s0 = panelEl.querySelector('img.bigmap').src; return o; }, m);
    if (m === 'guandao') await shot('map_open_first');
    await p.waitForFunction(() => { const im = panelEl.querySelector('img.bigmap'); return im && !vcState().todo.size && !VC_FILL && im.src !== _s0; });
    r.same = await ev(() => { const a = panelEl.querySelector('img.bigmap').src; return a === bigMapURL(); });
    if (m === 'guandao') await shot('map_open_done');
    await p.keyboard.press('KeyM'); lag.push(r);
  }
  ok(lag.every(r => r.pan && r.left > 0 && r.ms <= 250 && r.same), '剛進圖按 M ≤250 ms、補完換圖 ' + JSON.stringify(lag));

  // 2. 直達線：沒到過沒有；到過有「水路 20 小時」，路線說明也是一趟到；讀回沒到過的存檔就拿掉
  let r = await ev(() => { T.fresh(); T.go('wild'); S.maps = S.maps || {}; S.maps.heishui = S.maps.qigong = { x: 1 }; const f = () => ({ l: wmGraph().links.filter(l => [l[0], l[1]].sort().join() === 'heishui,sanshen').map(l => l[2]), r: wmRoute('heishui', 'sanshen').steps.length }), a = f(); S.maps.sanshen = { x: 1 }; const z = f(), u = worldMapURL(); delete S.maps.sanshen; const c = f(); S.maps.sanshen = { x: 1 };
    // 折線的兩段不從奇肱、招搖的牌子上過
    const M = wmBend('heishui', 'sanshen'), A = wmXY('heishui'), B = wmXY('sanshen'), hit = []; for (const id of ['qigong', 'zhaoyao', 'zhennan']) { const [x, y] = wmXY(id); for (const [p0, p1] of [[A, M], [M, B]]) for (let i = 0; i <= 50; i++) { const px = p0[0] + (p1[0] - p0[0]) * i / 50, py = p0[1] + (p1[1] - p0[1]) * i / 50; if (Math.abs(px - x) <= 43 && Math.abs(py - y) <= 14) hit.push(id); } }
    return { a, z, c, hit: [...new Set(hit)], u: u.length }; });
  ok(!r.a.l.length && r.a.r === 2 && r.z.l.join() === '水路 20 小時' && r.z.r === 1 && !r.c.l.length && !r.hit.length, '黑水渡—三身國直達線 ' + JSON.stringify(r));
  // 圖全去過、最擠的時候：20 小時寫得出來，路程字彼此不疊
  r = await ev(() => { const old = S.maps, got = [], m0 = mkc; S.maps = {}; for (const id in WM.POS) if (MAPS[id]) S.maps[id] = { x: 1 };
    mkc = function () { const a = m0.apply(this, arguments), g = a[1], f0 = g.fillText; g.fillText = function (t, x, y) { if (/小時/.test(t)) got.push([t, x, y, g.measureText(t).width / 2]); return f0.apply(this, arguments); }; return a; };
    try { worldMapURL(); } finally { mkc = m0; S.maps = old; } const bad = []; got.forEach((p, i) => got.slice(0, i).forEach(q => { if (Math.abs(p[1] - q[1]) < p[3] + q[3] && Math.abs(p[2] - q[2]) < 11) bad.push(p[0] + '｜' + q[0]); })); return { n: got.length, has: got.some(p => p[0] === '20 小時'), bad }; });
  ok(r.has && r.n > 20 && !r.bad.length, '旅圖最擠時路程字不疊 ' + JSON.stringify(r));
  await ev(() => { mapPanel(1); PANEL.sel = 'sanshen'; renderPanel(); }); await shot('world_direct'); await ev(() => closePanel());

  // 3. 住宿：全部戶外圖上每個人的住宿鈕都寫睡到幾點；寫的就是醒來的時刻（白天、晚上各問一次）
  r = await ev(() => { T.fresh(); P.gold = 9999; const bed = {}, miss = []; for (const m of Object.keys(MAPS).filter(m => MAPS[m].out)) { T.go(m); S.t = 1440 * 5 + 600; for (const e of S.ents.filter(e => e.k === 'npc' && !e.dead)) { e.st = 'n'; const L0 = talkOpts(e, 0); for (const o of L0.concat(L0.some(o => o.act === 'ties') ? talkOpts(e, 3) : [])) if (WB51_BED.includes(o.act) || o.act === 'mbunk') { (bed[o.act] = bed[o.act] || new Set()).add(m); if (!/睡到 \d\d:\d\d/.test(o.extra || '') && !o.dis) miss.push([m, e.def, o.act, o.extra].join(' ')); } } }
    for (const k in bed) bed[k] = [...bed[k]].join('、'); return { bed, miss }; });
  ok(Object.keys(r.bed).length >= 5 && !r.miss.length, '每種住宿都寫睡到幾點 ' + JSON.stringify(r));
  r = await ev(() => { T.fresh(); T.go('xikou'); return [600, 1260].map(h => { S.t = 1440 * 5 + h; P.gold = 99; const e = T.by('xk_innwife'), x = talkOpts(e, 0).find(o => o.act === 'lodge').extra, g = P.gold, done = fzLodge(e); return [x, done, clockOf(S.t), g - P.gold]; }); });
  ok(r.every(x => x[1] && x[0].includes('睡到 ' + x[2]) && x[0].startsWith(x[3] + ' 兩')) && /半夜醒/.test(r[0][0]) === (r[0][2] >= '20' || r[0][2] < '06'), '借宿寫的時刻就是醒來的時刻 ' + JSON.stringify(r));
  r = await ev(() => { T.fresh(); const k = K(innOf().bed[0], innOf().bed[1]); P.room = S.t + 900; const h = objHint(k).act; S.t = 1440 * 5 + 1380; return [h, objHint(k).act, FURN_HINT()]; function FURN_HINT() { return homeFurnFx({ sleep: 1 }); } });
  ok(r[0] === '睡到 18:00' && r[1] === '睡到 06:00', '撞床的提示寫幾點 ' + JSON.stringify(r));

  // 4. 路程：榜上每一張有路程的都是一個數；跟真的找路走出來的差不多；目的地不明的照舊寫另算
  r = await ev(() => { const o = { n: 0, bad: [], ex: [], far: qbRoad(4, false, null) }; for (const bid in QB_BOARD) { const m = QB_BOARD[bid].m; T.fresh(); T.go(m); for (const x of qbRows(bid)) for (const c of x.cells) if (c.n === '路程') { o.n++; if (!/^來回約 \d+ 小時$/.test(c.t) || !c.tip.startsWith(c.t)) o.bad.push([bid, x.name, c.t, c.tip]); else if (o.ex.length < 4) o.ex.push(`${bid} ${x.name} ${c.t}`); } }
    T.fresh(); T.go('wild'); const B = QB_BOARD.yx_hy, w = { m: 'wild', x: GY_MOUTH[0], y: GY_MOUTH[1] }, est = wb51Steps('yx_hy', w), d = DIRS.find(d => passable(B.x + d[0], B.y + d[1])), real = findPath(null, B.x + d[0], B.y + d[1], w.x, w.y, 9999).length; return Object.assign(o, { est, real, h: wb51Road('yx_hy', KB.mapH, { dun: 'guyao' }, 'wild') }); });
  ok(r.n >= 8 && r.bad.length <= r.n * .3 && r.bad.every(x => /另算|同一張圖/.test(x[3])) && Math.abs(r.est - r.real) <= r.real * .05 && r.far === '來回約 4 小時，圖上走路另算', '路程一個數 ' + JSON.stringify(r));
  await ev(() => { T.fresh(); T.go('guandao'); const id = Object.keys(QB_BOARD).find(b => QB_BOARD[b].m === 'guandao'); qbPanel(id); const x = qbRows(id).find(x => x.cells.some(c => c.n === '路程')); if (x) { PANEL.sel = x.key; renderPanel(); } }); await shot('board_road'); await ev(() => closePanel());

  // 5. 對話環：全部戶外圖上的人，一圈最多 8 顆、收起來的一顆不少、要做的事沒收走；同名的看得出差別
  r = await ev(() => { const o = { over: 0, bad: [], dup: [], ex: '' }; for (const m of Object.keys(MAPS).filter(m => MAPS[m].out)) { T.go(m); S.t = 1440 * 5 + 600; for (const e of S.ents.filter(e => e.k === 'npc' && !e.dead)) { e.st = 'n'; P.x = e.x; P.y = e.y + 1; interactPanel(e); if (!HEAD || HEAD.kind !== 'ent') { closePanel(); continue; } const all = HEAD.rows()[0].map(x => x.act), L = headRows()[0].map(x => x.act);
      if (all.length > 8) { o.over++; HEAD.wbo = 1; const [a, z] = headRows(); HEAD.wbo = 0; if (a.length !== 8 || a.length - 1 + z.length !== all.length || !all.every(x => a.concat(z).some(y => y.act === x)) || z.some(x => /^(talk|trade|room|rumor|heal|crime|ties|fq_open|law)$/.test(x.act))) o.bad.push(e.def + ' ' + L); if (e.def === 'np_ge') o.ex = z.map(x => x.act).join(); } else if (L.join() !== all.join()) o.bad.push('不該收 ' + e.def);
      const nm = [...hmEl.querySelectorAll('.hb .lb b')].map(x => x.textContent), d = nm.filter((n, i) => nm.indexOf(n) !== i); if (d.length) o.dup.push(e.def + ' ' + d); headClose(); } } return o; });
  ok(r.over >= 8 && !r.bad.length && !r.dup.length, '對話環 ' + JSON.stringify(r));
  // 真按鍵：撞老葛 → 數字鍵開「其他」→ 喝湯 → Esc 回一般那圈 → Esc 收起來
  await ev(() => { T.fresh(); T.go('guandao'); const e = T.by('np_ge'); P.gold = 50; P.sat = 40; UI.refresh(); window._k = { '0,1': 'ArrowDown', '0,-1': 'ArrowUp', '1,0': 'ArrowRight', '-1,0': 'ArrowLeft' }[(e.x - P.x) + ',' + (e.y - P.y)]; });
  await p.keyboard.press(await ev(() => _k)); await p.waitForFunction(() => HEAD && HEAD.kind === 'ent');
  for (let i = 0; i < 12 && await ev(() => headWait()); i++) await p.keyboard.press('Space');
  await shot('ring_main'); const num = (act) => ev((act) => { const b = hmEl.querySelector(`.hb[data-act="${act}"] kbd`); return b && b.textContent; }, act);
  r = { n: await ev(() => hmEl.querySelectorAll('.hb').length), k: await num('wb51_more') };
  await p.keyboard.press('Digit' + r.k); r.sub = await ev(() => [...hmEl.querySelectorAll('.hb')].map(x => x.dataset.act)); await shot('ring_more');
  await p.keyboard.press('Digit' + await num('soup')); r.sat = await ev(() => P.sat); r.stay = await ev(() => !!HEAD && !!HEAD.wbo);
  for (let i = 0; i < 12 && await ev(() => headWait()); i++) await p.keyboard.press('Space');
  await p.keyboard.press('Escape'); r.back = await ev(() => !!HEAD && !HEAD.wbo && hmEl.querySelectorAll('.hb').length); await p.keyboard.press('Escape'); r.shut = await ev(() => !HEAD);
  ok(r.n === 8 && r.k && r.sub.includes('soup') && r.sub.includes('ring_back') && r.sat > 45 && r.stay && r.back === 8 && r.shut, '真按鍵開「其他」 ' + JSON.stringify(r));
  await ev(() => { T.fresh(); T.go('fuzhao'); interactPanel(T.by('fz_keeper')); HEAD._pg = HEAD._pages.length - 1; headRender(); }); await p.keyboard.down('Alt'); await shot('ring_same'); await p.keyboard.up('Alt');
  r = await ev(() => { const n = [...hmEl.querySelectorAll('.hb .lb b')].map(x => x.textContent).filter(x => /打聽/.test(x)); headClose(); return n; });
  ok(r.length === 2 && r[0] !== r[1] && r.some(x => /10 兩/.test(x)), '同名的加價錢 ' + r);

  // 6. 倒下醒來：誰救的、昏多久、東西、傷、怎麼好，全在訊息列上，沒有「還有 N 行」
  await ev(async () => { T.fresh(); P.gold = 31; S.log.length = 0; await null; playerDie('灰髯狼'); await null; revive(); await null; UI.log(); closePanel(); }); await shot('wake_log');
  r = await ev(() => { const b = logEl.getBoundingClientRect(); return { t: logEl.innerText, top: Math.round(logEl.firstElementChild.getBoundingClientRect().top - b.top), h: Math.round(b.top) }; });
  ok(/醒來。/.test(r.t) && /昏了/.test(r.t) && /都還在/.test(r.t) && /傷。/.test(r.t) && /傷不會自己好/.test(r.t) && !/還有 \d+ 行/.test(r.t) && r.top >= 0, '倒下的說明不折 ' + JSON.stringify(r));

  // 7. 教學每一步、每一階段：框裡的字放得下、不套兩層括號、右欄那列不截斷、框不蓋到訊息列
  r = await ev(() => { T.fresh(); newGame({ tut: 1 }); const bad = []; let n = 0; TUT.forEach((st, i) => { if (mapId() !== st.map) gotoMap(st.map, ...(st.map === 'xikou' ? XK_DROP : XS_ENTRY)); for (const ph of st.who ? ['go', 'do'] : ['do']) { S.tut.i = i; S.tut.ph = ph; tutDraw(); UI.refresh(); if (S.tut.i !== i) continue; tutDraw(); n++; const bx = document.getElementById('tutbox'), q = bx.getBoundingClientRect(), L = logEl.getBoundingClientRect(), t = bx.innerText;
      if (/（[^）]*（/.test(t)) bad.push(st.id + ' 兩層括號'); if (/undefined|NaN/.test(t)) bad.push(st.id + ' 字壞了'); for (const c of bx.children) if (c.scrollWidth > c.clientWidth + 1) bad.push(st.id + ' 放不下'); if (q.bottom > 260 || q.bottom > L.top) bad.push(st.id + ' 太高 ' + q.bottom); for (const s of gnowEl.querySelectorAll('small')) if (s.scrollWidth > s.clientWidth + 1) bad.push(st.id + ' 右欄截斷 ' + s.innerText); } }); closePanel(); return { n, bad }; });
  ok(r.n >= 18 && !r.bad.length, '教學每一步的框 ' + JSON.stringify(r));

  await b.close();
  ok(!errs.length, '頁面錯誤 ' + errs.slice(0, 5).join('｜'));
  if (fail.length) { console.log('FAIL ' + fail.length); process.exit(1); }
  console.log('ui51 OK');
})().catch(e => { console.error(e); process.exit(1); });
