// V2-8S 地城共用事件層：二十四件事件每個選項都走得完、六種陷阱（察覺、拆得掉、拆壞、繞得過、踩到）、十一座的位置（每座五趟：不堵路、不疊 8N 的東西）、
// 這一趟不一樣（十種都套得上、不連著同一種、進門講一句、行程本記著）、加難與紀錄（分開記、出入加難不會疊）、舊存檔、羽民與奇肱人。最後用真鍵盤走一段。
// 用法：node v2/tests/dun_ev2.js
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = [];
  await p.addInitScript(() => { window.NO_TUT = 1; window.ACT_FAST = true; });
  p.on('pageerror', e => errs.push('PAGEERR ' + (e.stack || e.message).split('\n').slice(0, 4).join(' ')));
  p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text().slice(0, 300)); });
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && P && typeof xsCtx === 'function');

  const r = await p.evaluate(() => {
   try {
    // 只驗規則的這一大段不畫地表與小地圖（一張要零點幾秒，這裡進出幾百次）
    const RG0 = renderGround, BM0 = buildMini; renderGround = buildMini = () => {};
    const fail = window.XFAIL = [], out = {}, tick = (n) => { out['s' + n] = Math.round(performance.now() / 1000); }, ok = (c, m) => { if (!c && fail.length < 40) fail.push(m); return c; };
    const said = (t, n) => S.log.slice(-(n || 10)).some(x => x.t.includes(t));
    const fresh = () => { window.XS_FORCE = ''; newGame(); closePanel(); SHL_TIME._force({ wx: 'clear', wind: 0 }); S.t = 30 * 1440 + 600; P.hp = maxHp(); P.sat = 100; P.fat = 0; bsxS().rift.open = 1; };
    const heal = () => { P.hp = maxHp(); P.sat = 100; P.fat = 0; P.wounds = []; elOff(P); S.arrest = null; };
    const ENTER = { bsxd: () => bsxdEnter(1), bsxz: bsxzEnter, dsxsd: sdEnter, dsxsf: sfEnter, nsatz: () => nsaTzEnter(1), nsald: nsaLdEnter, nsbwb: () => nsbEnter('wb'), nsbcu: () => nsbEnter('cu'), klxd: klxdEnter, klxnest: klxnEnter, hwxw: hwwEnter };
    const leave = () => { closePanel(); headClose(); if (XS_MAP[mapId()]) gotoMap('hyn_cave', 30, 22); };   // 找一張室內的圖站著，不跑戶外的補日子
    const calm = () => { S.ents = S.ents.filter(e => e.k !== 'mon'); };
    const reach = () => { const seen = new Set([K(P.x, P.y)]), q = [...seen]; for (let i = 0; i < q.length; i++) for (const [dx, dy] of DIRS) { const x = (q[i] % MW) + dx, y = ((q[i] / MW) | 0) + dy, k = K(x, y); if (!inb(x, y) || seen.has(k) || !passable(x, y)) continue; seen.add(k); q.push(k); } return seen; };
    ok(Object.keys(XS_D).sort().join() === Object.keys(ENTER).sort().join() && !Object.keys(XS_MAP).some(m => /^hwx_t/.test(m)), '名單不對（或試煉塔也算進去了）');

    /* ---------- 1. 二十四件事件 ---------- */
    const REG = { bei: 'bsxd', dong: 'dsxsd', nan: 'nsatz', nan2: 'nsbcu', kun: 'klxd', hai: 'hwxw' }; let nOpt = 0;
    ok(Object.values(XS_EV).flat().length === 24 && Object.values(XS_EV).every(l => l.length === 4), '不是六區各四件');
    for (const rg in XS_EV) {
      const need = [];
      for (const id of XS_EV[rg]) {
        const T = EVS[id], os = Object.keys(T.opts); ok(os.length >= 2 && os.length <= 3 && os.every(o => T.opts[o][0].length <= 8) && T.text.length <= 60, id + ' 選項數或字太長');
        ok(ODEF[evObjOf(id)] && OBJSPR[evObjOf(id)].v.length, id + ' 沒有圖');
        const res = [];
        for (const have of [0, 1]) for (const o of os) {
          fresh(); ENTER[REG[rg]](); closePanel(); heal(); calm(); const x = devCtx(), rm = evRooms(x.F)[0]; if (!ok(!!rm, REG[rg] + ' 沒有事件房')) continue;
          const id0 = rm.d.id; rm.d.id = id; const k = roomK(rm), side = DIRS.map(([a, c]) => [k % MW + a, ((k / MW) | 0) + c]).find(([a, c]) => passable(a, c)); P.x = side[0]; P.y = side[1]; mapSet(k, O.DEVENT);
          if (have) { for (const [i, n] of [['bread', 3], ['wood', 3], ['tinder', 2], ['wn_strip', 2], ['lantern', 1], ['waterskin', 1]]) addItem(i, n); fmS().skin = 3; P.gold = 100; lightAdd('lantern', 2, 200); P.wounds = [{ k: 'bone', s: 1, t: S.t, by: '', b: 0 }]; }
          else { P.inv = []; P.gold = 0; P.lights = {}; P.wounds = []; }
          interactObj(k % MW, (k / MW) | 0); if (!ok(PANEL && OB[k] === evObjOf(id), id + ' 撞上去沒開面板')) { rm.d.id = id0; continue; }
          const off = EV[id].off(o), html = PANEL.render().body; if (off) { ok(html.includes('（' + EV[id].lack(o) + '）'), `${id}.${o} 沒寫缺什麼`); }
          const pn = PANEL; PANEL.on.c.call(PANEL, o); nOpt++;
          const rs = x.rs(rm), msg = pn.msg;
          if (off) { ok(!have, `${id}.${o} 東西都帶了還是不能選`); need.push(EV[id].lack(o)); ok(!msg && !rs.ev, `${id}.${o} 缺東西還是做了`); }
          else { ok(msg && msg.length >= 5 && !/undefined|NaN/.test(msg), `${id}.${o} 沒有結果的字：${msg}`); if (have) res.push(msg); if (o === 'leave') ok(!rs.ev, id + ' 走開就不能再來'); else { ok(rs.ev, `${id}.${o} 做完沒記`); ok(evGone(id) ? !OB[k] : OB[k] === evObjOf(id), id + ' 做完的樣子不對'); closePanel(); interactObj(k % MW, (k / MW) | 0); ok(!PANEL, id + ' 還能再做一次'); } }
          closePanel(); rm.d.id = id0;
        }
        ok(new Set(res).size === res.length, id + ' 兩個選項結果一樣');
      }
      out['need_' + rg] = [...new Set(need)];
      ok(need.some(t => /點著的火|水囊/.test(t)) || rg === 'kun', rg + ' 沒有接元素的事件'); ok(need.some(t => /傷|乾餅|布條|柴|銀兩/.test(t)), rg + ' 沒有接傷勢或行囊的事件');
    }
    out.opts = nOpt;
    // 引雷：附近的怪感電；石槽：都濕
    const evAt = (dun, id, o) => { const x = devCtx(), rm = evRooms(x.F)[0], id0 = rm.d.id; rm.d.id = id; const r = EV[id].do(o, x, rm, {}); rm.d.id = id0; return r; };
    fresh(); klxdEnter(); heal(); calm(); { const q = freeNear(P.x, P.y), e = dunFoe('kl_tulou', q, 1), h = e.hp; evAt('klxd', 'k_pole', 'strike'); ok(e.hp < h || e.dead, '引雷沒電到怪'); elOn(P, 'wet', null); const h1 = P.hp; evAt('klxd', 'k_pole', 'strike'); ok(P.hp < h1, '濕著敲銅柱沒被電'); }
    fresh(); sdEnter(); heal(); calm(); { const q = freeNear(P.x, P.y), e = dunFoe('bsx_dongbing', q, 1); evAt('dsxsd', 'd_basin', 'pour'); ok(elHas(e, 'wet'), '推倒石槽沒濕'); }

    tick(1);
    /* ---------- 2. 位置：每座五趟（換輪、換變化），事件與多出來的東西不堵路、不疊 8N ---------- */
    const seenSpot = {}, seenEv = {}; let floors = 0;
    for (const id in ENTER) for (let n = 0; n < 5; n++) {
      if (!n) fresh(); else { leave(); S.t += 1440 * (n % 2 ? 1 : 11); } heal(); ENTER[id](); closePanel(); headClose(); calm();
      const D = TP_DUN[id]; if (!ok(D.maps.includes(mapId()), id + ' 進不去')) continue;
      for (let f = 1; f <= D.maps.length; f++) {
        if (f > 1) { gotoMap(D.maps[f - 1], ...cellXY(XS_D[id].lay(f).up)); closePanel(); calm(); }
        floors++; const x = xsCtx(), t0 = `${id} ${f} 層第 ${n + 1} 趟（${xsRun().v}）`, ks = [];
        for (const rm of evRooms(x.F)) { const k = roomK(rm); ok(k > 0 && isEvObj(OB[k]), t0 + ' 事件沒擺上'); ks.push(k); (seenSpot[id] = seenSpot[id] || new Set()).add(k); (seenEv[id] = seenEv[id] || new Set()).add(rm.d.id); }
        for (const t of x.F.traps) { const k = trapK(t); if (k < 0) continue; ks.push(k); ok(!OB[k] || OB[k] === XT_O[t.k], t0 + ' 陷阱上面有東西 ' + OB[k]); ok(!evRooms(x.F).some(q => roomK(q) === k), t0 + ' 陷阱疊在事件上'); }
        ok(evRooms(x.F).length === 1 && x.F.traps.length >= 1, t0 + ' 沒有事件或陷阱');
        if (x.st.xch) ks.push(x.st.xch);
        const L = S.xno || []; ok(!L.some(q => ks.includes(q.k) || (q.c || []).some(c => ks.includes(c))), t0 + ' 跟 8N 的東西疊到');
        for (let k = 0; k < OB.length; k++) if (OB[k] === O.NSA_PDOOR || OB[k] === O.NSB_MARK) OB[k] = 0;   // 畫出來的假牆、暗門推得開，當作開著
        if (x.st.room) { const k = K(x.st.room[3] + 3, x.st.room[4] + 2); ok(OB[k] === O.CHEST && S.cont[k], t0 + ' 小房裡沒箱子'); ok(DIRS.some(([a, c]) => reach().has(k + a + c * MW)), t0 + ' 小房走不進去'); }
        const evk = ks.filter(k => isEvObj(OB[k]) || OB[k] === O.CHEST), trk = ks.filter(k => ODEF[OB[k]] && ODEF[OB[k]].trap), sv = {}; for (const k of trk) { sv[k] = OB[k]; OB[k] = 0; }
        const a = reach(); for (const k of evk) { sv[k] = OB[k]; OB[k] = 0; } const c = reach(); ok(c.size - a.size === evk.filter(k => c.has(k)).length && evk.every(k => c.has(k)), `${t0} 堵到路 ${a.size}/${c.size}`); for (const k in sv) OB[k] = sv[k];
      }
      if (n === 4 && !XS_D[id].lay) ok(seenSpot[id].size >= 2, id + ' 五趟都在同一個位置');
    }
    for (const id in XS_D) if (!XS_D[id].lay) ok(XS_D[id].ev.length >= 2 && XS_D[id].tr.length >= 2, id + ' 候選點不夠');
    out.floors = floors; out.evs = Object.fromEntries(Object.entries(seenEv).map(([k, v]) => [k, v.size]));
    leave();

    tick(2);
    /* ---------- 3. 六種陷阱 ---------- */
    const near = (k) => { const x = k % MW, y = (k / MW) | 0, L = DIRS.map(([a, c]) => [x + a, y + c]).filter(([a, c]) => passable(a, c) && !OB[K(a, c)]); return L.length > 1 ? L[0] : null; };
    for (const rg in REG) {
      const kd = XS_TRAP[rg], T = TRAPS[kd], prep = () => { fresh(); ENTER[REG[rg]](); closePanel(); heal(); calm(); P.lights = {}; lightAdd('lantern', 2, 600); const x = xsCtx(), i = x.F.traps.findIndex(t => trapK(t) > 0), k = trapK(x.F.traps[i]); x.st.tr[i] = 0; mapSet(k, 0); return { x, i, k, s: near(k) }; };
      ok(T && XT_O[kd] && TRAP_DESC[kd] && OBJSPR[XT_O[kd]], kd + ' 沒登記全');
      let q = prep(); ok(q.x.F.traps[q.i].k === kd, rg + ' 擺的不是這一區的陷阱'); if (!ok(!!q.s, kd + ' 找不到對邊')) continue;
      // 踩到
      const h0 = P.hp, f0 = P.fat; P.x = q.k % MW; P.y = (q.k / MW) | 0; xsStepped(); ok(q.x.st.tr[q.i] === 3 && said('踩') | said(T.name), kd + ' 踩到沒觸發'); ok(P.hp < h0 || P.fat > f0, kd + ' 踩到沒代價'); if (T.el) ok(!!P.el, kd + ' 沒上元素狀態');
      const h1 = P.hp; xsStepped(); ok(P.hp === h1, kd + ' 觸發兩次');
      // 看出來 → 擋你不擋怪、拆、繞
      const spot = () => { const z = prep(); z.x.st.tr[z.i] = 2; mapSet(z.k, XT_O[kd]); P.x = z.s[0]; P.y = z.s[1]; ok(!passable(z.k % MW, (z.k / MW) | 0) && passable(z.k % MW, (z.k / MW) | 0, { k: 'mon' }), kd + ' 擋人的規則不對'); interactObj(z.k % MW, (z.k / MW) | 0); ok(HEAD && HEAD.opts.length === 3, kd + ' 選單不對 ' + (HEAD && HEAD.opts.map(o => o.label))); return z; };
      TR.dis0 = 1; TR.disMax = 1; q = spot(); { const h = P.hp; headDo('c', HEAD.opts.findIndex(o => o.label.startsWith('拆'))); ok(q.x.st.tr[q.i] === 3 && !OB[q.k] && P.hp >= h, kd + ' 拆不掉'); }
      TR.dis0 = 0.5; TR.disMax = 0.9; q = spot(); { const h = P.hp; headDo('c', HEAD.opts.findIndex(o => o.label.startsWith('繞'))); ok(mdist(P, { x: q.k % MW, y: (q.k / MW) | 0 }) === 1 && !(P.x === q.s[0] && P.y === q.s[1]) && P.hp >= h && OB[q.k] === XT_O[kd], kd + ' 繞不過去'); }
      q = spot(); { const h = P.hp, f = P.fat; headDo('c', HEAD.opts.findIndex(o => o.label.startsWith('硬闖'))); ok(q.x.st.tr[q.i] === 3 && (P.hp < h || P.fat > f), kd + ' 硬闖沒觸發'); }
      // 重蓋之後記號還在
      q = spot(); headClose(); dunRebuild(); ok(OB[q.k] === XT_O[kd], kd + ' 重蓋之後記號不見了');
    }
    // 羽民踩上去不傷；奇肱人早一格看出來
    fresh(); bsxdEnter(1); heal(); calm(); { const x = xsCtx(), k = trapK(x.F.traps[0]); xiSet(Object.keys(RACES).find(r => RACES[r].m.light > 0)); ok(raceMod(P, 'light') > 0, '羽民的代號不對'); const h = P.hp; P.x = k % MW; P.y = (k / MW) | 0; x.st.tr[0] = 0; mapSet(k, 0); xsStepped(); ok(P.hp === h && !P.el, '羽民踩陷阱受傷了 ' + JSON.stringify(P.el)); xiSet(Object.keys(RACES)[0]); ok(xsRange() === 2, '一般人的距離不是 2'); const qg = Object.keys(RACES).find(r => RACES[r].m.trap > 0); xiSet(qg); ok(xsRange() === 3, '奇肱人沒有早一格 ' + qg); }

    tick(3);
    /* ---------- 4. 這一趟不一樣 ---------- */
    ok(Object.keys(XS_VAR).length >= 8, '變化不到八種'); const got = {};
    for (const id in ENTER) { fresh(); let last = ''; for (let n = 0; n < 12; n++) { heal(); ENTER[id](); closePanel(); headClose(); calm(); const v = xsRun().v; ok(v !== last, `${id} 連著兩趟都是 ${v}`); ok(said('這一趟：' + XS_VAR[v].t, 12), id + ' 進門沒講'); if (!n) ok(XS_FIRST.includes(v), id + ' 第一趟不是好的'); (got[id] = got[id] || new Set()).add(v); last = v; leave(); S.t += 1440 * 3; } ok(got[id].size >= 4, `${id} 十二趟只出現 ${[...got[id]]}`); }
    out.vars = [...new Set(Object.values(got).flatMap(s => [...s]))].length; ok(out.vars === Object.keys(XS_VAR).length, '有變化從沒出現過：' + Object.keys(XS_VAR).filter(v => !Object.values(got).some(s => s.has(v))));
    const goV = (v, fn, h) => { fresh(); window.XS_FORCE = v; if (h) XS_HARD = 1; (fn || (() => bsxdEnter(1)))(); closePanel(); heal(); };
    const vis = () => { VIS_KEY = ''; dunSee(); return VIS.reduce((a, v) => a + v, 0); };
    goV('bare'); P.lights = {}; const v0 = vis(); { const x = xsCtx(); ok(x.F.traps.every((t, i) => trapK(t) < 0 || (x.st.tr[i] === 2 && OB[trapK(t)] === XT_O[t.k])), '機關沒露出來'); }
    goV('fog'); P.lights = {}; ok(vis() < v0, '霧重沒有變近'); ok(lightVal() === 0, '霧重把照明值也改了'); goV('glow'); P.lights = {}; ok(vis() > v0, '發亮沒有變遠');
    { const sn = (v) => { goV(v); calm(); P.lights = {}; return dunSense(dunFoe('bsx_dongbing', freeNear(P.x, P.y), 1)); }, a = sn('bare'), q = sn('quiet'), l = sn('alert'); ok(q === a - 1 && l === a + 1, `感知不對 ${q}/${a}/${l}`); out.sense = [q, a, l]; }
    goV('torch'); { lightAdd('torch', 1, 180); const u = P.lights.torch.until; calm(); passTime(20, { safe: 1 }); ok(P.lights.torch && u - P.lights.torch.until === 10, '火把沒燒快 ' + (u - (P.lights.torch || {}).until)); }
    goV('water'); { ok(EL_PUD.size > 4, '沒有積水'); const k = xsCtx().st.pud[0]; xnSync(); ok(EL_PUD.has(k), '積水同步之後不見了'); }
    { const pos = () => S.ents.filter(e => e.k === 'mon' && e.dun).map(e => e.hx + ',' + e.hy).join(); fresh(); window.XS_FORCE = 'bare'; bsxdEnter(1); const a = pos(), n = S.ents.length, sd = bsxS().dun.s; fresh(); bsxS().dun.s = sd; window.XS_FORCE = 'shift'; bsxdEnter(1); ok(pos() !== a && S.ents.length === n, '班次沒換'); ok(S.ents.every(e => e.k !== 'mon' || (passable(e.x, e.y, e) && e.x > 0)), '換班次站進牆裡'); }
    let rooms = 0; for (const id in ENTER) if (XS_D[id].lay) {
      const cont = () => Object.keys(S.cont).length, mons = () => xsFoes().length; fresh(); window.XS_FORCE = 'bare'; ENTER[id](); const c0 = cont(), m0 = mons(), box = JSON.parse(JSON.stringify([S.bsx, S.dsx, S.nsa, S.nsb, S.klx, S.hwx].map(z => z || null))), t = S.t;
      for (const v of ['room', 'rich']) { fresh(); ['bsx', 'dsx', 'nsa', 'nsb', 'klx', 'hwx'].forEach((k, i) => { if (box[i]) S[k] = JSON.parse(JSON.stringify(box[i])); }); window.XS_FORCE = v; ENTER[id](); closePanel(); const x = xsCtx();
        if (v === 'room') { if (x.st.room) { rooms++; ok(cont() === c0 + 1, `${id} 小房的箱子 ${cont()}/${c0}`); const k = K(x.st.room[3] + 3, x.st.room[4] + 2); leave(); S.t += 60; window.XS_FORCE = 'bare'; ENTER[id](); ok(OB[k] === O.CHEST && S.cont[k], id + ' 出去再進來小房不見了'); } }
        else ok(cont() === c0 + 1 && mons() > m0, `${id} 多一口箱子、一群怪：${cont()}/${c0} ${mons()}/${m0}`); } }
    out.rooms = rooms; ok(rooms >= 5, '開得出小房的地城太少 ' + rooms);

    tick('4a');
    /* ---------- 4b. 抽樣：每座三十次，每層一定有事件與陷阱；rich 同一趟裡放之前／放之後比，一定多一口箱子、多一群怪 ---------- */
    { const A0 = xsApply; let df = null; xsApply = function () { const a = [Object.keys(S.cont).length, xsFoes().length], r = A0.apply(this, arguments); df = [Object.keys(S.cont).length - a[0], xsFoes().length - a[1]]; return r; };
      const chk = (t) => { const x = xsCtx(), k = evRooms(x.F).map(roomK); ok(k.length === 1 && k[0] > 0 && isEvObj(OB[k[0]]), `${t} 沒有事件 ${x.F.key}`); ok(x.F.traps.some(q => trapK(q) > 0 && trapK(q) !== k[0]), `${t} 沒有陷阱 ${x.F.key}`); };
      for (const id in ENTER) for (let n = 0; n < 30; n++) { fresh(); S.t += n * 1440; window.XS_FORCE = XS_D[id].lay ? 'rich' : 'bare'; df = null; ENTER[id](); closePanel(); chk(id); if (XS_D[id].lay) ok(df && df[0] === 1 && df[1] > 0, `${id} rich 多了 ${df} ${xsCtx().F.key}`); }
      // 生成時沒有空房放事件的格局（抽樣找到的種子）：補得上、走得到、讀檔後還在原地
      for (const [kd, s, c, f] of [['wb', 285539721, 22, 1], ['wb', 956050085, 9, 2], ['cu', 201574560, 14, 2]]) {
        fresh(); const T = nsbDS(kd); T.s = s; T.c = c; ok(!evRooms(nsbLayout(kd, f)).length, `${kd} 這個種子生成時就有事件了，換一個`); gotoMap(`nsb${kd}${f}`, ...cellXY(nsbLayout(kd, f).up)); closePanel(); calm(); chk('nsb' + kd);
        const k = roomK(evRooms(xsCtx().F)[0]); for (let q = 0; q < OB.length; q++) if (OB[q] === O.NSB_MARK) OB[q] = 0; ok(DIRS.some(([a, b]) => reach().has(k + a + b * MW)), kd + ' 補上的事件走不到');
        const sv = serialize(); newGame(); ok(loadState(sv) && evRooms(xsCtx().F).length === 1 && roomK(evRooms(xsCtx().F)[0]) === k && isEvObj(OB[k]), kd + ' 補上的事件讀檔後換了地方'); }
      xsApply = A0; }

    tick(4);
    /* ---------- 5. 加難與紀錄 ---------- */
    fresh(); { const c = BSXD_AT; gotoMap('danhu', c[0], c[1] + 1); interactObj(c[0], c[1]); ok(HEAD && HEAD.opts.length === 2 && HEAD.opts[0].label === '擠進去' && HEAD.opts[1].label.includes('加難'), '入口沒有兩個選項 ' + (HEAD && HEAD.opts.map(o => o.label))); headDo('c', 1); ok(mapId() === 'bsxd1' && xsRun().h === 1 && XS_HARD === 0, '加難沒進去'); ok(said('（加難）'), '沒講是加難');
      const e = xsFoes()[0]; ok(e.xh && e.mhp === Math.round(FOE[e.mon].hp * XSN.HP), `加難的怪生命 ${e.mhp}/${FOE[e.mon].hp}`);
      XS_ATK = null; const m0 = hurtMult(); XS_ATK = e; ok(Math.abs(hurtMult() / m0 - XSN.DMG) < 1e-6, '加難的怪傷害沒變'); XS_ATK = null;
      const chs = Object.values(S.cont).filter(z => z.xh); ok(chs.length >= 1 && chs.every(z => z.items.some(i => i.id === XS_MAT.bei)), '加難的箱子沒多東西');
      const mh = e.mhp; leave(); S.t += 60; bsxdEnter(1); const e2 = xsFoes()[0]; ok(!e2.xh && e2.mhp === FOE[e2.mon].hp, '改回照常怪沒變回來 ' + mh + '/' + e2.mhp);
      const g = Object.values(S.cont).map(z => z.items.length).join(); leave(); XS_HARD = 1; bsxdEnter(1); ok(g === Object.values(S.cont).map(z => z.items.length).join(), '進出加難把箱子越加越多'); XS_HARD = 0; }
    fresh(); { P.x = START_POS[0]; ENTER.bsxd(); UI.refresh(); S.t += 30; gotoMap('bsxd3', ...cellXY(bsxdLayout(3).up)); const bs = S.ents.find(e => e.boss); ok(!!bs, '沒有首領'); killEnt(bs, P); UI.refresh(); const R = S.xs.rec.bsxd; ok(R && R.n && R.n.deep === 3 && R.n.first === day() && R.n.fast >= 30 && !R.h, '照常的紀錄 ' + JSON.stringify(R)); ok(said('走通了'), '走通了沒講');
      const f0 = R.n.fast; leave(); S.t += 1440 * 8; XS_HARD = 1; bsxdEnter(1); gotoMap('bsxd2', ...cellXY(bsxdLayout(2).up)); UI.refresh(); ok(R.h && R.h.deep === 2 && !R.h.first && R.n.fast === f0, '加難的紀錄沒分開 ' + JSON.stringify(R)); XS_HARD = 0;
      ok(S.trip && S.trip.xs && S.trip.xs.bsxd[1] === 1, '這一趟沒記'); tpEnd(); const row = xsTripRows(S.trips[0]).map(q => q.join('：')).join('\n'); out.row = row; ok(/凍兵道：.*加難/.test(row) && row.includes('首通') && row.includes('最快') && row.includes('加難：還沒走通・最深第 2 層'), '行程本的字 ' + row); charPanel(); PANEL.tab = 'trip'; renderPanel(); ok(document.body.innerText.includes('紀錄・凍兵道'), '行程頁沒有紀錄'); closePanel(); ok(xsTripRows({}).length === 0, '舊的一趟也多出列'); }

    tick(5);
    /* ---------- 6. 存讀檔、舊存檔 ---------- */
    for (const id in ENTER) { fresh(); ENTER[id](); closePanel(); const x = xsCtx(), k = roomK(evRooms(x.F)[0]), v = xsRun().v, s = serialize(); newGame(); ok(loadState(s) && xsRun() && xsRun().v === v && roomK(evRooms(xsCtx().F)[0]) === k && isEvObj(OB[k]), id + ' 讀檔後不一樣了'); const o = JSON.parse(s); const strip = (z) => { if (z && typeof z === 'object') { delete z.xs; delete z.xh; for (const q in z) strip(z[q]); } }; strip(o); newGame(); ok(loadState(JSON.stringify(o)) && TP_DUN[id].maps.includes(mapId()) && xsCtx() && !xsRun(), id + ' 舊存檔讀不進來'); passTime(4, { safe: 1 }); mapStepped(); closePanel(); headClose(); leave(); ENTER[id](); ok(xsRun(), id + ' 舊存檔再進去沒有這一趟'); }
    // 每一步多花多少（畫面外的那一半）
    fresh(); klxdEnter(); closePanel(); calm(); { const t = performance.now(); for (let i = 0; i < 2000; i++) xsStepped(); out.stepUs = Math.round((performance.now() - t) / 2); ok(out.stepUs < 200, '每步太慢 ' + out.stepUs + ' 微秒'); }
    tick(6); renderGround = RG0; buildMini = BM0; return { fail, out };
   } catch (e) { return { fail: (window.XFAIL || []).concat(e.stack.slice(0, 400)), out: {} }; }
  });
  console.log(JSON.stringify(r.out)); const fails = r.fail;

  /* ---------- 7. 真鍵盤：撞裂隙 → 選加難 → 走到事件旁邊撞開 → 選一項 ---------- */
  const st = await p.evaluate(() => { window.XS_FORCE = 'quiet'; newGame(); closePanel(); SHL_TIME._force({ wx: 'clear', wind: 0 }); S.t = 30 * 1440 + 600; P.sat = 100; gotoMap('danhu', BSXD_AT[0], BSXD_AT[1] + 1); S.ents = S.ents.filter(e => e.k !== 'mon'); UI.refresh(); return mapId(); });
  const key = async (k) => { await p.keyboard.press(k); await p.waitForTimeout(260); };
  await key('ArrowUp'); if (!(await p.evaluate(() => !!HEAD))) await key('f');
  const lab = await p.evaluate(() => HEAD && HEAD.opts.map(o => o.label)); if (!lab || lab.length !== 2) fails.push('鍵盤撞裂隙沒出選單 ' + lab);
  await key('2'); if ((await p.evaluate(() => mapId() + (xsRun() ? xsRun().h : ''))) !== 'bsxd11') fails.push('按 2 沒進加難 ' + await p.evaluate(() => mapId()));
  const at = await p.evaluate(() => { S.ents = S.ents.filter(e => e.k !== 'mon'); const k = roomK(evRooms(xsCtx().F)[0]), x = k % MW, y = (k / MW) | 0, d = DIRS.find(([a, b]) => passable(x + a * 2, y + b * 2) && passable(x + a, y + b)); P.x = x + d[0] * 2; P.y = y + d[1] * 2; dunSee(); UI.refresh(); return { d, k }; });
  const K1 = { '1,0': 'ArrowLeft', '-1,0': 'ArrowRight', '0,1': 'ArrowUp', '0,-1': 'ArrowDown' }[at.d.join()];
  await key(K1); await key(K1); if (!(await p.evaluate(() => !!PANEL))) await key(K1);
  if (!(await p.evaluate(() => !!PANEL && Object.values(EVS).some(e => PANEL.render().title === e.title)))) fails.push('鍵盤走過去撞事件沒開面板');
  await key('Escape'); if (await p.evaluate(() => !!PANEL)) fails.push('Esc 關不掉');
  await b.close();
  if (fails.length || errs.length) { console.log('FAIL', fails.join('\n'), errs.slice(0, 6).join('\n')); process.exit(1); }
  console.log('OK dun_ev2');
})();
