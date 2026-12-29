// V2-9A 人物動作第二輪：照作息坐著、躺著，孩子不喝酒茶、泡泡數量與不擋名牌、打鬥的反應、撞太多次、雨天、WKL_STILL 固定、不改存檔、一圈多花的時間。失敗結束碼 1。
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  const errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); }, ev = (f, a) => p.evaluate(f, a);
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  const SEED = await require('./hold')(p);   // 定住：不然每次走的不一樣（SEED=數字 換一局）
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && P); await p.clock.runFor(500);
  await ev(() => {
    window.__A = {
      go(m, h, wx) { closePanel(); headClose(); if (mapId() !== m) gotoMap(m, 5, 5); S.t = 14 * 1440 + h * 60; SHL_TIME._force({ wx: wx || 'clear' }); closePanel(); headClose(); ANIM.clear(); },
      put(id, h) { const e = S.ents.find(o => o.def === id && !o.dead); const a = anchorOf(DEF[id], h); e.x = a[1]; e.y = a[2]; e.st = 'n'; return e; },   // 照作息站到那一點
      snap(e, t) { camx = e.x * 16 - 12; camy = e.y * 16 - 20; vg.fillStyle = '#7a8a6a'; vg.fillRect(0, 0, 40, 44); drawEnt(e, [e.x, e.y, 0], t); return Array.from(vg.getImageData(0, 0, 40, 44).data).join(','); },
      clone(e, o) { return Object.assign(Object.create(e), { id: 'a2' + Math.random(), _seed: 7, anim: null, st: 'n', down: null, up: 0 }, o); },   // up: 0 面朝外：本尊剛好往上走就只看得到後腦勺，擦汗、滴汗本來就不畫
      many(e, n = 14) { const s = new Set(); for (let i = 0; i < n; i++) s.add(this.snap(e, 60000 + i * 330)); return s.size; }
    };
  });

  // 1. 坐：時候到了在椅子上才坐；飯點桌邊有東西就吃，手會動；換了時辰離開椅子就不坐；睡著的在床上不坐
  const sit = await ev(() => {
    const r = {}; __A.go('wild', 12); let e = null, H = 0;
    // 每個人幾點在哪照世界種子排（folk_day.js），不能認定是周里正：找一個這一局飯點坐在桌邊的大人。找不到不能往下走，S.t 會變成 NaN，畫風就丟 windDraw 的錯
    for (const o of S.ents.filter(o => yaCiv(o) && !childIs(o) && DEF[o.def].sched)) { const at = [o.x, o.y], t = [7, 12, 18, 19, 31, 36, 42, 55, 60, 66].find(h => { S.t = 14 * 1440 + h * 60; __A.put(o.def, h % 24); const q = yaSeatOf(o); if (!q || !q.eat || q.stool) return 0; o.x += 3; const q3 = yaSeatOf(o); o.x -= 3; return !q3; }); if (t) { e = o; H = t; __A.put(o.def, t % 24); break; } [o.x, o.y] = at; }
    if (!e) return { none: '灰窯沒有人坐著吃飯' }; window.__W = e.def; window.__H = H; const s = yaSeat(e); r.H = H; r.at = !!s; r.eat = s && s.eat; r.move = __A.many(e);
    e.x += 3; r.off = !!yaSeat(e); __A.put(__W, H % 24); e.st = 's'; r.sleep = !!yaSeat(e); e.st = 'n'; return r;
  });
  if (sit.none) { console.log('SEED=' + SEED + ' FAIL ' + sit.none); await b.close(); process.exit(1); }
  ok(sit.at && sit.eat && sit.move >= 2 && !sit.off && !sit.sleep, '坐著吃 ' + JSON.stringify(sit));

  // 你自己：按 R 歇過之後坐著，走開就站起來
  const me = await ev(() => { __A.go('wild', 10); P.x = 59; P.y = 40; const a = !!yaMeSeat(performance.now()); rest(1); const b = !!yaMeSeat(performance.now()); P.x = 58; return [a, b, !!yaMeSeat(performance.now())].join(); });
  ok(me === 'false,true,false', '歇腳坐下 ' + me);

  // 2. 躺：床上睡著的被子會起伏；床外睡著的、WKL_STILL 都不動
  const bed = await ev(() => {
    __A.go('wild', 23.5); const k = OB.findIndex(o => o === O.BED), e = __A.clone(S.ents.find(o => o.def === 'np_qian'), { x: k % MW, y: (k / MW) | 0, st: 's' }), r = { bed: __A.many(e) };
    r.floor = __A.many(__A.clone(e, { x: 60, y: 40, st: 's' })); window.WKL_STILL = 1; r.still = __A.many(e); window.WKL_STILL = 0; return r;
  });
  ok(bed.bed === 2 && bed.floor === 1 && bed.still === 1, '睡覺 ' + JSON.stringify(bed));

  // 3. 每張圖、每個時辰、每個照作息站好的人：孩子不拿杯子；守衛不坐板凳喝；睡覺時辰不坐
  const kids = await ev(() => {
    const bad = []; let n = 0, k = 0;
    for (const m of ['wild', 'zhenxi', 'zhennan', 'guandao', 'xikou', 'heishui', 'ganyuan']) { __A.go(m, 12); const E = S.ents.filter(e => e.k === 'npc' && !e.dead && DEF[e.def].sched);
      for (const h of [7, 12, 15, 18, 20]) { S.t = 14 * 1440 + h * 60; for (const e of E) { const a = anchorOf(DEF[e.def], h); if (a) { e.x = a[1]; e.y = a[2]; } e.st = DEF[e.def].sleep && inHours(h, DEF[e.def].sleep) ? 's' : 'n'; }
        for (const e of E) { const s = yaSeatOf(e); if (!s) continue; n++; if (e.st === 's') bad.push('睡著還坐 ' + e.def); if (childIs(e)) { k++; if (s.eat === 'cup') bad.push('孩子拿杯子 ' + e.def); } } } }
    // 把孩子放到酒桌、茶桌邊的椅子上，也只吃饅頭
    const kid = Object.values(DEF).find(d => d.look && d.look.kid && d.sched), T = OB.findIndex((o, i) => YA_SEATS.has(o) && DIRS.some(([dx, dy]) => /茶|酒|桌/.test(yaObN(i % MW + dx, (i / MW | 0) + dy))));
    const e = __A.clone(S.ents.find(o => o.k === 'npc'), { def: kid.id, x: T % MW, y: (T / MW) | 0 }); const cup = [7, 12, 15, 21].map(h => { S.t = 14 * 1440 + h * 60; const s = yaSeatOf(e); return s && s.eat; });
    return { bad, n, k, cup, T };
  });
  ok(!kids.bad.length && kids.n > 8 && kids.T >= 0 && kids.cup.every(c => c !== 'cup'), '孩子與作息 ' + JSON.stringify(kids));

  // 4. 泡泡：開著跑 40 秒的畫面，最多四個；畫出來的不壓名牌、不壓說話的泡泡；同一人隔夠久
  const bub = await ev(() => {
    __A.go('zhennan', 18); for (let i = 0; i < 20; i++) waitTurn(); closePanel(); headClose(); const L = S.ents.filter(yaCiv); let b = L[0], bn = -1; for (const e of L) { const n = L.filter(o => mdist(o, e) < 8).length; if (n > bn) { bn = n; b = e; } } P.x = b.x; P.y = b.y + 1;
    const T0 = performance.now(), pn = performance.now.bind(performance); let now = T0, max = 0, hit = 0, seen = 0, soon = 0; const last = new Map(), kinds = {}; performance.now = () => now;
    for (let i = 0; i < 400; i++) { now = T0 + i * 100; draw(now); max = Math.max(max, YA_BB.length);
      for (const q of YA_BB) { if (last.get(q.e) !== q.t0) { if (last.has(q.e) && q.t0 - last.get(q.e) < YA.BGAP) soon++; last.set(q.e, q.t0); kinds[q.k] = 1; }
        const r = q.r; if (!r) continue; seen++; for (const t of TAG_RECTS.concat(SAY_RECTS.map(v => v.map(n => n * dpr)))) if (r[0] < t[0] + t[2] && t[0] < r[0] + r[2] && r[1] < t[1] + t[3] && t[1] < r[1] + r[3]) hit++; } }
    performance.now = pn; return { max, hit, seen, soon, people: last.size, kinds: Object.keys(kinds) };
  });
  ok(bub.max >= 1 && bub.max <= 4 && bub.seen > 20 && !bub.hit && !bub.soon, '泡泡 ' + JSON.stringify(bub));

  // 5. 打鬥：四種反應畫得出來、過了就回原樣；數字不變；撞四次會惱
  const fight = await ev(() => {
    __A.go('wild', 10); const e = __A.clone(S.ents.find(o => o.def === 'np_qian'), { x: 60, y: 40 }), r = {}; YA_BB = []; const base = __A.snap(e, 90000);
    for (const k of ['swing', 'hit', 'dodge', 'block', 'greet']) { YA_ACT.set(e, { k, t0: 90000 - 40, dx: 1, dy: 0 }); r[k] = __A.snap(e, 90000) !== base; YA_ACT.set(e, { k, t0: 80000, dx: 1, dy: 0 }); r[k + '0'] = __A.snap(e, 90000) === base; }
    const g = S.ents.find(o => yaCiv(o) && !o.anim); g.st = 'n'; const hp = g.hp; for (let i = 0; i < 4; i++) { try { UI.interact(g); } catch (x) {} headClose(); closePanel(); } r.angry = YA_BB.some(q => q.e === g && q.k === 'angry'); r.hp = g.hp === hp;
    const f = __A.clone(g, { x: 60, y: 40, down: { how: 'fight' } }); r.dizzy = __A.many(f) > 1; return r;
  });
  ok(Object.values(fight).every(Boolean), '打鬥的姿勢 ' + JSON.stringify(fight));

  // 6. 天氣：雨、雪、熱、風各有別於晴天站著的樣子；屋裡不演
  const wx = await ev(() => {
    const r = {}, look = (o) => { const e = __A.clone(S.ents.find(q => q.def === 'np_qian'), Object.assign({ x: 60, y: 40, _seed: 3 }, o)); const s = new Set(); for (let i = 0; i < 20; i++) s.add(__A.snap(e, 60000 + i * 330)); return s; };
    __A.go('wild', 13); YA_WX = { k: '' }; const w = yaWx(), W = Object.assign({}, w, { rain: false, after: false, snow: false, hot: false, wind: 0 }), base = Object.assign(w, W) && look();
    for (const k of ['rain', 'snow', 'hot', 'wind']) { Object.assign(w, W, { [k]: k === 'wind' ? 1 : true }); r[k] = [...look()].some(s => !base.has(s)); }
    const k = BIN.findIndex((v, i) => v >= 0 && !OB[i] && passable(i % MW, i / MW | 0)), at = { x: k % MW, y: (k / MW) | 0 }; Object.assign(w, W); const a = look(at); Object.assign(w, W, { rain: true, snow: true }); r.indoor = [...look(at)].every(s => a.has(s)); YA_WX = { k: '' }; return r;
  });
  ok(Object.values(wx).every(Boolean), '天氣 ' + JSON.stringify(wx));

  // 7. WKL_STILL：吃、族的小動作都固定；不改存檔（連畫一百格、雨天與晴天各五十）
  const still = await ev(() => {
    __A.go('wild', __H); const e = __A.put(__W, __H % 24); window.WKL_STILL = 1; const r = { eat: __A.many(e) };
    for (const c of ['fox', 'yumin', 'qigong', 'baimin', 'maomin', 'yanhuo']) { const d = Object.values(DEF).find(q => q.race === c && q.look && !q.look.kid), q = __A.clone(e, { def: d.id, x: 60, y: 40 }); r[c] = __A.many(q, 25); }
    YA_BB = []; for (let i = 0; i < 30; i++) draw(performance.now() + i * 1000); r.bub = YA_BB.length ? 9 : 1; window.WKL_STILL = 0; return r;
  });
  ok(Object.values(still).every(n => n === 1), 'WKL_STILL 還在動 ' + JSON.stringify(still));
  const save = await ev(() => { const t = performance.now(), a = JSON.stringify(serialize()); for (let i = 0; i < 100; i++) { if (i === 50) SHL_TIME._force({ wx: 'rain' }); draw(t + i * 40); } return a === JSON.stringify(serialize()); });
  ok(save, '畫一百格之後存檔變了');

  // 8. 一圈多花的時間：灰窯鎮、鎮西、鎮南最熱鬧處，開關輪流各跑，取第十百分位，三張平均不超過 1 毫秒
  const perf = await ev(() => {
    const out = {}; for (const m of ['wild', 'zhenxi', 'zhennan']) { __A.go(m, 12); for (let i = 0; i < 10; i++) waitTurn(); closePanel(); headClose(); const L = S.ents.filter(yaCiv); let b = L[0], bn = -1; for (const e of L) { const n = L.filter(o => mdist(o, e) < 9).length; if (n > bn) { bn = n; b = e; } } P.x = b.x; P.y = b.y + 1;
      const f = () => { const t = HOLD_NOW(); draw(t); return HOLD_NOW() - t; }, A = [], B = []; for (let i = 0; i < 40; i++) f(); for (let i = 0; i < 800; i++) { window.YA_OFF = i & 1; (i & 1 ? B : A).push(f()); } window.YA_OFF = 0;
      const md = a => a.sort((x, y) => x - y)[a.length / 10 | 0];   // 取最快的一成：機器忙的時候中位數會晃
      out[m] = [+md(B).toFixed(2), +md(A).toFixed(2)]; }
    out.extra = +(['wild', 'zhenxi', 'zhennan'].reduce((s, m) => s + out[m][1] - out[m][0], 0) / 3).toFixed(2); return out;
  });
  ok(perf.extra <= 1, '一圈畫面多花太久 ' + JSON.stringify(perf));

  ok(!errs.length, '有錯誤 ' + errs.slice(0, 3).join(' | '));
  console.log(JSON.stringify({ sit, bed, kids, bub, fight, wx, still, perf }));
  if (fail.length) { console.log('SEED=' + SEED + ' FAIL\n' + fail.join('\n')); await b.close(); process.exit(1); }
  console.log('anim2 ok'); await b.close();
})();
