// V2-N1 一天的差異：市集裡有床的人睡得著、作息點走得到、各人的鐘點（同一拍起床不超過四分之一、店開了人在）、今天的插曲（走得到、照雜湊、被打斷接得回來、店主不離店）、
// 連七天至少三天不同、下雨多數人躲進屋（糊塗的照淋、差役照站）、開關關掉就是原樣。照盤點 q5 的量法：六個鎮各走一天。
// MAPS=wild,zhenxi 只跑幾張；SAVE=檔名 把每張圖的數字存下來
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
const TOWNS = (process.env.MAPS || 'wild,guandao,zhenxi,zhennan,zhenbei,zhendong').split(',');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), fail = [], errs = [], out = {};
  const ok = (c, m) => { if (!c) { fail.push(m); console.log('FAIL ' + m); } return c; };
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
  await p.addInitScript(() => { window.NO_TUT = 1; window.ACT_FAST = true; window.CHAT_OFF = 1;
    let s = 4242; Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; });
  await p.goto(url, { timeout: 180000 }); await p.waitForFunction(() => typeof S !== 'undefined' && S && P && typeof wfdPlan === 'function', null, { timeout: 180000 });
  await p.evaluate(() => {
    window.WX_FORCE = { kind: 'clear', event: null }; S.seed = 12345; if (PANEL) closePanel();
    const Q = window.Q = {};
    Q.step = () => { P.hp = maxHp(); P.sat = 80; P.fat = 0; P.cold = 0; P.bleed = P.poison = 0; P.wanted = 0; S.arrest = null; if (PANEL) closePanel(); if (HEAD) headClose(); S.ents = S.ents.filter(e => e.k !== 'mon'); passTime(2, { safe: 1 }); npcSync(); };
    // 到那張圖、跳到那一刻：人照作息站好（跟讀檔回到圖上一樣）
    Q.go = (m, t) => { if (PANEL) closePanel(); if (mapId() !== 'wild') gotoMap('wild', GATE_X, TOWN[3] + 1); S.t = t; const r = MAPS[m].town ? MAPS[m].town.rect : [40, 30, 60, 50]; gotoMap(m === 'wild' ? 'wild' : m, (r[0] + r[2]) >> 1, (r[1] + r[3]) >> 1);
      if (m === 'wild') { P.x = 84; P.y = 41; } S.t = t; npcSync(); outBack(t); for (let i = 0; i < 5; i++) Q.step(); };
    Q.res = () => S.ents.filter(e => e.k === 'npc' && !e.dead && !e.follow && !e.rf && !e.xam && !e.twk && !e.sev && wfdCls(DEF[e.def]) > 0 && inTown(DEF[e.def].pos[0], DEF[e.def].pos[1]));
Q.sig = (d, D) => { const t0 = S.t; S.t = (D - 1) * 1440 + 600; WFD_M.t = S.t; WFD_P.delete(d); const s = JSON.stringify(wfdPlan(d, wfdRec(d)).map(q => [q.k, (q.s % 1440 / 60) | 0, q.a])); S.t = t0; WFD_P.delete(d); return s; };
  });

  /* 一、二：走一天 */
  let up = 0, res = 0;
  for (const m of TOWNS) {
    const r = out[m] = await p.evaluate((m) => {
      Q.go(m, 5 * 1440 + 290); const o = { up: {}, bed: [], late: [], N: 0, same: 0, pl: [0, 0, 0, 0], did: 0, plans: 0, bad: [], ms: 0 };
      const R = Q.res(), pos = new Map(R.map(e => [e, []])), T = MAPS[m].town.market, mr = T && T.rect; o.N = R.length;
      for (const e of R) for (const q of wfdPlan(DEF[e.def], wfdRec(DEF[e.def]))) {
        const d = DEF[e.def];
        if (!findPath(e, d.pos[0], d.pos[1], q.a[1], q.a[2], MW * MH)) o.bad.push(d.n + ' ' + q.k + ' 走不到 ' + q.a);
        if (d.shop) for (let t = q.s; t < q.e; t += 10) if (wfdOpen(d, t)) { o.bad.push(d.n + ' 開店時段去 ' + q.k); break; }
      }
      const did = new Set(), all = new Set(), t0 = performance.now(), st = new Map();
      for (let i = 0; i < 690; i++) {
        for (const e of R) st.set(e, e.st); Q.step();
        for (const e of R) {
          const d = DEF[e.def]; if (st.get(e) === 's' && e.st !== 's') o.up[S.t] = (o.up[S.t] || 0) + 1;
          if (i % 5 === 0) pos.get(e).push([e.x, e.y]);
          for (const q of wfdRec(d).plan || []) if (S.t >= q.s && S.t < q.e && all.add(d.id + q.k + q.s) && Math.abs(e.x - q.a[1]) + Math.abs(e.y - q.a[2]) <= 2) did.add(d.id + q.k + q.s);
          // 店開了（有寫營業時間的）人要起來了
          const B = SHL_DATA.BUILDINGS[d.shop]; if (B && B.hours && S.t % 1440 === B.hours[0] && e.st === 's') o.late.push(d.n);
        }
        if (S.t % 1440 === 180) for (const e of R) { const d = DEF[e.def], K1 = d.bed && K(d.bed[0], d.bed[1]); if (mr && d.bed && d.sleep && inHours(3, d.sleep) && inHours(1, d.sleep) && floInRect(mr, d.bed[0], d.bed[1]) && !(e.st === 's' && K(e.x, e.y) === K1)) o.bed.push(d.n + '@' + e.x + ',' + e.y + e.st); if (mr && d.bed && floInRect(mr, d.bed[0], d.bed[1])) o.beds = (o.beds || 0) + 1; }
      }
      o.ms = +((performance.now() - t0) / 690).toFixed(2); o.did = did.size; o.plans = all.size;
      for (const L of pos.values()) { const C = []; for (const [x, y] of L) { let c = C.find(c => Math.abs(c[0] - x) + Math.abs(c[1] - y) <= 5); if (!c) C.push(c = [x, y, 0]); c[2]++; } o.pl[Math.min(3, Math.max(1, C.filter(c => c[2] >= 3).length))]++; if (new Set(L.map(String)).size === 1) o.same++; }
      o.upMax = Math.max(0, ...Object.values(o.up)); o.upSum = Object.values(o.up).reduce((a, b) => a + b, 0); delete o.up;
      // 連七天
      o.diff = R.map(e => DEF[e.def]).filter(d => wfdCls(d) === 2 && !wfdStall(d)).map(d => [d.n, new Set([8, 9, 10, 11, 12, 13, 14].map(D => Q.sig(d, D))).size]);
      return o;
    }, m);
    const few = r.diff.filter(x => x[1] < 4), D = r.diff.length;
    console.log(m, '人', r.N, '同拍起床', r.upMax + '/' + r.upSum, '一格', r.same, '地點1/2/3+', r.pl.slice(1).join('/'), '插曲', r.did + '/' + r.plans, '市集的床', r.beds || 0, '沒睡', r.bed.length, '七天≥3 天不同', (D - few.length) + '/' + D, 'ms', r.ms);
    ok(!r.bed.length, m + ' 市集裡有床的人 03:00 沒睡在床上 ' + r.bed);
    ok(r.upMax <= Math.max(3, r.N / 4), m + ' 同一拍起床的太多 ' + r.upMax + '/' + r.N);
    ok(!r.late.length, m + ' 店開了掌櫃還在睡 ' + r.late); ok(!r.bad.length, m + ' 插曲排錯 ' + r.bad.slice(0, 4).join('；'));
    ok(r.did >= r.plans * .7, m + ' 插曲多半沒走到 ' + r.did + '/' + r.plans); ok(few.length <= D * .15, m + ' 天天一樣的太多 ' + few.map(String).join(' '));
  }

  /* 三：破曉營的飯桌、作息點走得到（一天裡每個整點、每一張有人住的圖） */
  out.seat = await p.evaluate(() => { Q.go('guandao', 5 * 1440 + 990); for (let i = 0; i < 38 && S.t % 1440 < 1070; i++) Q.step(); return ['px_s1', 'px_s2'].map(id => { const e = S.ents.find(e => e.def === id), s = DEF[id].sched.find(s => s[0] === 17); return [e.x, e.y, s[1], s[2]]; }); });
  ok(out.seat.every(s => s[0] === s[2] && s[1] === s[3]), '破曉營的兵 17 時沒坐到飯桌 ' + JSON.stringify(out.seat));
  out.reach = await p.evaluate(() => {
    const bad = [];
    for (const m of Object.keys(MAPS).filter(k => MAPS[k].out)) {
      Q.go(m, 6 * 1440 + 700); const seen = {};
      for (const e of S.ents) { const d = DEF[e.def]; if (e.k !== 'npc' || e.rf || e.xam || e.follow || !d.sched || LN_TEMP.test(d.id)) continue;
        const f = d.sched[0], q = { k: 'npc', def: d.id, _bed: d.bed ? K(d.bed[0], d.bed[1]) : -1 };
        for (const s of d.sched) { if (typeof s[1] !== 'number' || s[3] > 50) continue; const k = [f[1], f[2], s[1], s[2]].join(); if (k in seen || (f[1] === s[1] && f[2] === s[2])) continue; seen[k] = !!findPath(q, f[1], f[2], s[1], s[2], MW * MH); if (!seen[k]) bad.push(m + ' ' + d.n + ' ' + s); } }
    }
    return bad;
  });
  ok(!out.reach.length, '作息點走不到 ' + out.reach.slice(0, 6).join('；'));

  /* 四：下大雨，常駐的人（含差役、攤主）在戶外的比例比晴天少 15 個百分點以上；雨停照常；開關關掉不躲 */
  const wet = {};
  for (const [k, kind, off] of [['clear', 'clear'], ['rain', 'downpour'], ['off', 'downpour', 1]]) {
    wet[k] = [0, 0];
    for (const m of TOWNS) { if (off && m !== TOWNS[0]) continue;
      const w = await p.evaluate(([m, kind, off]) => {
        window.WF_OFF = off; window.WX_FORCE = { kind, event: null }; Q.go(m, 5 * 1440 + 560); const o = [0, 0]; for (let i = 0; i < 40; i++) Q.step();
        const R = S.ents.filter(e => e.k === 'npc' && !e.dead && !e.rf && !e.xam && !e.twk && !e.sev && !DEF[e.def].road && inTown(e.x, e.y));
        for (let i = 0; i < 60; i++) { Q.step(); for (const e of R) { o[1]++; if (BIN[K(e.x, e.y)] < 0) o[0]++; } }
        // 糊塗的、開店的不躲：躲了的都不是他們
        o.push(kind === 'clear' ? 0 : [...WFD_W.at.keys()].filter(id => (folkTemper(DEF[id]) === 'muddle' && wfdCls(DEF[id]) !== 1) || DEF[id].guard).length);
        window.WF_OFF = 0; return o;
      }, [m, kind, off]);
      wet[k][0] += w[0]; wet[k][1] += w[1]; wet[k].push(m + ' ' + Math.round(w[0] / w[1] * 100)); ok(!w[2], m + ' 不該躲雨的去躲了');
    }
    wet[k][0] = Math.round(wet[k][0] / wet[k][1] * 1000) / 10; wet[k].splice(1, 1);
  }
  await p.evaluate(() => { window.WX_FORCE = { kind: 'clear', event: null }; });
  console.log('戶外%', JSON.stringify(wet));
  ok(wet.clear[0] - wet.rain[0] >= 15, '大雨時街上沒少人 ' + JSON.stringify(wet));

  /* 五：插曲走到一半被別的行為打斷，回來接著做；同一個存檔重讀排的一樣 */
  out.cut = await p.evaluate(() => {
    Q.go(mapId() === 'zhenxi' ? 'wild' : 'zhenxi', 7 * 1440 + 480); let who = null, q = null;
    for (let i = 0; i < 200 && !q; i++) { Q.step(); for (const e of Q.res()) { const z = (wfdRec(DEF[e.def]).plan || []).find(z => z.go && S.t >= z.s + 4 && S.t < z.s + 14 && z.e - S.t > 60 && mdist(e, { x: z.a[1], y: z.a[2] }) > 6); if (z && e.st === 'n') { who = e; q = z; break; } } }
    if (!q) return { no: 1 }; let n = 0; const at = [who.x, who.y], act = (e) => e === who && n < 5 && ++n > 0; npcActAdd(10, act);
    for (let i = 0; i < 5; i++) Q.step(); const held = n === 5 && Math.abs(who.x - at[0]) + Math.abs(who.y - at[1]) <= 1; let got = 0; while (S.t < q.e && !got) { Q.step(); got = mdist(who, { x: q.a[1], y: q.a[2] }) <= 1; }
    NPC_ACT.splice(NPC_ACT.findIndex(a => a.f === act), 1);
    const d = DEF[who.def]; WFD_M = null; WFD_P.delete(d); const key = JSON.stringify(wfdPlan(d, wfdRec(d)).map(z => [z.k, z.s, z.a])); S = JSON.parse(serialize()); P = S.P || P; WFD_M = null; WFD_P.delete(d);
    return { held, got, same: key === JSON.stringify(wfdPlan(d, wfdRec(d)).map(z => [z.k, z.s, z.a])), who: d.n, k: q.k };
  });
  ok(out.cut.held && out.cut.got && out.cut.same, '插曲被打斷接不回來、或重讀不一樣 ' + JSON.stringify(out.cut));

  console.log(JSON.stringify({ seat: out.seat, cut: out.cut }));
  if (process.env.SAVE) require('fs').writeFileSync(process.env.SAVE, JSON.stringify(out));
  ok(!errs.length, '頁面錯誤 ' + errs.slice(0, 3)); console.log(fail.length ? 'FAIL ' + fail.length : 'PASS'); process.exit(fail.length ? 1 : 0);
})();
