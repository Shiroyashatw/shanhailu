// V2-1B 人的動作：走路腳交替（人與獸）、站著呼吸會變且兩人不同拍、睡著與被打倒的不動、WKL_STILL 固定成靜止的一格、
// 各圖白天手上做事的人數、跟他說話時停手、鐵匠照舊、冷天戶外冒白氣、畫面不改存檔、一圈畫面多花的時間（鎮西）。失敗結束碼 1。
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
const TOWN = ['wild', 'zhenxi', 'zhennan', 'zhenbei', 'zhendong'];
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && P);
  const ev = (f, a) => p.evaluate(f, a);
  await ev(() => {
    closePanel(); headClose(); if (mapId() !== 'wild') gotoMap('wild', 84, 20); S.t = 14 * 1440 + 600; SHL_TIME._force({ wx: 'clear' }); for (let i = 0; i < 5; i++) waitTurn(); closePanel(); headClose();
    // 把一個人畫在 view 左上角 32×34，回傳像素字串（p 固定在他的格子，只看身上的變化）
    window.__WK = {
      snap(e, t) { camx = e.x * 16 - 8; camy = e.y * 16 - 14; vg.fillStyle = '#7a8a6a'; vg.fillRect(0, 0, 32, 34); drawEnt(e, [e.x, e.y, 0], t); return Array.from(vg.getImageData(0, 0, 32, 34).data).join(','); },
      clone(e, o) { const q = Object.create(e); Object.assign(q, { id: 'wt' + Math.random(), _seed: e._seed || 1, anim: null, st: 'n', down: null }, o); return q; },
      find(f) { return S.ents.find(e => !e.dead && f(e)); }
    };
  });

  // 1. 走路：滑動期間前後半段畫出來不一樣（人：腳交替；獸：前後腳輪流抬）
  const walk = await ev(() => {
    const r = {}, T0 = 50000;
    for (const [k, f] of [['人', e => e.k === 'npc' && charSprite(eLook(e)).legs], ['狗', e => e.def === 'dog'], ['雞', e => e.def === 'hen1']]) {
      const e = __WK.find(f); if (!e) { r[k] = 'none'; continue; }
      const q = __WK.clone(e); ANIM.set(q.id, { type: 'move', fx: q.x - 1, fy: q.y, t0: T0, dur: 1000 });
      const a = __WK.snap(q, T0 + 200), c = __WK.snap(q, T0 + 700); ANIM.delete(q.id); r[k] = a !== c;
    }
    return r;
  });
  ok(walk.人 === true && walk.狗 === true && walk.雞 === true, '走路時沒有交替的格 ' + JSON.stringify(walk));

  // 2. 站著：隔一段時間像素會變；兩個人的呼吸不同拍；WKL_STILL 時不變；睡著、被打倒的不動
  const stand = await ev(() => {
    const e = __WK.find(x => x.k === 'npc' && !x.anim && x.st !== 's'), q = __WK.clone(e, { def: e.def }), T0 = 80000, seen = new Set();
    taPose = ((tp) => { window.TP0 = tp; return () => null; })(taPose);   // 這一段只看站姿：先不演手上的事
    for (let i = 0; i < 16; i++) seen.add(__WK.snap(q, T0 + i * 200));
    window.WKL_STILL = 1; const still = new Set(); for (let i = 0; i < 16; i++) still.add(__WK.snap(q, T0 + i * 200)); window.WKL_STILL = 0;
    const s1 = __WK.clone(e, { _seed: 111 }), s2 = __WK.clone(e, { _seed: 537 }), look = eLook(e), spr = charSprite(look);
    let a = '', c = ''; for (let i = 0; i < 40; i++) { a += wklPose(s1, null, T0 + i * 100, spr, look).b; c += wklPose(s2, null, T0 + i * 100, spr, look).b; }
    const sl = __WK.clone(e, { st: 's' }), dn = __WK.clone(e, { down: 1 }), zz = new Set(), dd = new Set();
    for (let i = 0; i < 12; i++) { zz.add(__WK.snap(sl, T0 + i * 300)); dd.add(__WK.snap(dn, T0 + i * 300)); }
    taPose = TP0;
    return { n: seen.size, still: still.size, same: a === c, ones: [a.split('1').length - 1, c.split('1').length - 1], sleep: zz.size, down: dd.size };
  });
  ok(stand.n >= 2, '站著的人隔一段時間不會變 ' + JSON.stringify(stand));
  ok(stand.still === 1, 'WKL_STILL 時站姿還在動 ' + JSON.stringify(stand));
  ok(!stand.same && stand.ones[0] > 5 && stand.ones[0] < 30, '兩個人同拍呼吸，或呼吸比例不對 ' + JSON.stringify(stand));
  ok(stand.sleep === 1 && stand.down === 1, '睡著或被打倒的在動 ' + JSON.stringify(stand));

  // 3. 家畜的小動作：雞、狗、貓站著一段時間畫面會變；野獸（會打人的）沒有小動作
  const ani = await ev(() => {
    const r = {}, T0 = 120000;
    for (const id of ['hen1', 'dog', 'cat']) { const e = __WK.find(x => x.def === id); if (!e) { r[id] = -1; continue; } const q = __WK.clone(e), s = new Set(); q._wz = 0; let idle = 0; for (let i = 0; i < 60; i++) { const t = T0 + i * 110; s.add(__WK.snap(q, t)); if (wklPose(q, null, t, charSprite(eLook(q)), eLook(q)).idle) idle++; } r[id] = [s.size, idle]; }
    const m = { id: 'wtm', k: 'mon', mon: 'wolf', x: 10, y: 10, _seed: 3, fx: 1, st: 'n', hp: 1, mhp: 1 }; let mi = 0;
    for (let i = 0; i < 60; i++) if (wklPose(m, null, T0 + i * 110, charSprite(eLook(m)), eLook(m)).idle) mi++;
    r.wolf = mi; return r;
  });
  ok(['hen1', 'dog', 'cat'].every(k => ani[k][0] >= 2 && ani[k][1] > 0), '家畜沒有小動作 ' + JSON.stringify(ani));
  ok(ani.wolf === 0, '野獸不該有可愛的小動作 ' + JSON.stringify(ani));

  // 4. 鐵匠照舊敲；跟他說話時停手、說完三秒內不接著做、之後再做
  const talk = await ev(() => {
    ANIM.clear(); const now = performance.now();
    const smith = __WK.find(e => e.k === 'npc' && taNpc(e) && taNpc(e).a === 'forge');
    const w = __WK.find(e => e.k === 'npc' && !e.anim && !(DEF[e.def] && DEF[e.def].anim) && taNpc(e) && taNpc(e).a !== 'forge');
    if (!w) return { none: 1, smith: !!smith };
    const a0 = taNpc(w).a; HEAD = { kind: 'ent', e: w }; const during = taPose(w, now); HEAD = null; const after = taPose(w, now);
    WKL_TALK.set(w, performance.now() - 4000); const later = taNpc(w);
    return { smith: !!smith, role: DEF[w.def].role, a0, during: !!during, after: !!after, later: later && later.a };
  });
  ok(talk.smith, '鐵匠白天不敲了');
  ok(!talk.none && !talk.during && !talk.after && talk.later === talk.a0, '說話時沒停手或之後沒接著做 ' + JSON.stringify(talk));

  // 5. 白氣：冬天戶外會冒、夏天灰窯不冒、北山的圖夏天也冒
  const puff = await ev(() => {
    const e = __WK.find(x => x.k === 'npc' && BIN[K(x.x, x.y)] < 0), look = eLook(e), spr = charSprite(look), cnt = () => { let n = 0; for (let i = 0; i < 80; i++) if (wklPose(e, null, 9000 + i * 100, spr, look).puff) n++; return n; };
    const t0 = S.t; S.t = (1 * 30 + 14) * 1440 + 600; const su = cnt(); S.t = (3 * 30 + 14) * 1440 + 600; const wi = cnt(); S.t = t0; return { su, wi };
  });
  ok(puff.su === 0 && puff.wi > 0, '白氣不對 ' + JSON.stringify(puff));

  // 6. 畫面不改存檔：畫一陣子前後存檔一樣
  const same = await ev(() => { draw(performance.now()); const a = serialize(); for (let i = 0; i < 40; i++) draw(performance.now() + i * 97); return a === serialize(); });
  ok(same, '畫畫面改了存檔');

  // 7. 各圖（含有人住的室內圖）白天（10 時）手上在做事的人數：有人住的圖（作息的人五個以上）至少三個，鎮上的大圖至少八個
  const cnt = await ev((TOWN) => {
    const out = {};
    for (const id of Object.keys(MAPS)) {
      if (/^(guyao|dynd|tomb|jiku|rift)/.test(id)) continue;   // 地城：沒有住的人
      try { closePanel(); headClose(); if (S.over) revive(); S.arrest = null; P.wanted = 0; P.hp = maxHp(); if (mapId() !== id) gotoMap(id, 5, 5); } catch (e) { continue; }
      if (mapId() !== id) continue;
      closePanel(); headClose(); S.t = 14 * 1440 + 9 * 60 + 30; SHL_TIME._force({ wx: 'clear' }); for (let i = 0; i < 15; i++) waitTurn(); closePanel(); headClose();
      ANIM.clear(); const now = performance.now(); let n = 0, res = 0;
      for (const e of S.ents) { if (e.dead || e.k !== 'npc' || !DEF[e.def] || !DEF[e.def].sched || DEF[e.def].stir) continue; res++; if (e._seed === undefined) e._seed = 1; if (taPose(e, now)) n++; }
      if (res >= 5) out[id] = [n, res];
    }
    return out;
  }, TOWN);
  const low = Object.entries(cnt).filter(([id, [n]]) => n < (TOWN.includes(id) ? 8 : 3));
  console.log('做事的人數', JSON.stringify(cnt));
  ok(Object.keys(cnt).length >= 20 && TOWN.every(id => cnt[id]), '查到的圖太少 ' + Object.keys(cnt).join(','));
  ok(!low.length, '做事的人不夠 ' + JSON.stringify(low));

  // 8. 效能：鎮西，一圈畫面平均多花的時間（walk.js 全開 vs 換成原本的畫法）
  await ev(() => {
    closePanel(); headClose(); gotoMap('zhenxi', 52, 30); P.x = 52; P.y = 30; S.t = 14 * 1440 + 600; SHL_TIME._force({ wx: 'clear' }); for (let i = 0; i < 10; i++) waitTurn(); closePanel(); headClose();
    const f0 = [wklPose, wklDraw, wklPuff, taNpc], tn0 = window.WKL_TN0; let t = performance.now();
    window.__run = (off) => {
      if (off) { wklPose = () => (WKL.b = WKL.hx = WKL.puff = 0, WKL.mv = -1, WKL.idle = null, WKL); wklDraw = (s) => vg.drawImage(s, 0, 0); wklPuff = () => {}; taNpc = tn0; }
      for (let i = 0; i < 40; i++) draw(t += 16);
      [wklPose, wklDraw, wklPuff, taNpc] = f0;
    };
  });
  // 量主執行緒的 CPU 時間（cpulib.js），不量牆上時鐘：機器忙時牆鐘的差從 −19 跳到 +24 毫秒，看不出畫得快慢。
  // 門檻照原本的意思（平常一圈 7–8 毫秒、多花不到 2 毫秒＝四分之一），只留比例
  const cpu = await require('./cpulib')(p), run = (off) => cpu((o) => __run(o), off);
  await run(0); await run(1); const c = await cpu.pair(() => run(0), () => run(1), 9), perf = { off: +(c.b / 40).toFixed(3), extra: +(c.d / 40).toFixed(3) };
  console.log('鎮西一圈畫面（主執行緒毫秒）', JSON.stringify(perf));
  ok(perf.extra < perf.off * 0.25, '一圈畫面多花太久 ' + JSON.stringify(perf));

  ok(!errs.length, '有錯誤 ' + errs.slice(0, 3).join(' | '));
  console.log(JSON.stringify({ walk, stand, ani, talk, puff }));
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); await b.close(); process.exit(1); }
  console.log('walk ok'); await b.close();
})();
