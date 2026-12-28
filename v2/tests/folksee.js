// V2-N2 看見與反應：亮兵器、惡名、通緝、記仇、好感；野獸進鎮；目擊打人偷竊；孩子；結仇的理由；睡著的會醒；通緝時的招呼；開關。
// 用法：node v2/tests/folksee.js [截圖資料夾]
const { chromium } = require('playwright');
const SHOT = process.argv[2];
(async () => {
  const b = await chromium.launch(), fail = [], errs = [];
  const ok = (c, m, x) => { if (!c) { fail.push(m); console.log('FAIL ' + m, x === undefined ? '' : JSON.stringify(x)); } };
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.NO_TUT = 1; window.ACT_FAST = true;
    window.SEED = (n) => { let s = n; Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }; SEED(4242); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + require('path').resolve(__dirname, '../index.html')); await p.waitForFunction(() => typeof S !== 'undefined' && S && P && typeof wgfNow === 'function');
  const ev = (f, a) => p.evaluate(f, a), shot = async (n) => { if (SHOT) { await ev(() => { headClose(); closePanel(); UI.refresh(); }); await p.waitForTimeout(350); await p.screenshot({ path: `${SHOT}/${n}.png` }); } };
  await ev(() => {
    const T = window.T = {};
    T.step = () => { P.hp = maxHp(); P.sat = 80; P.fat = 0; P.cold = 0; if (PANEL) closePanel(); if (HEAD) headClose(); S.arrest = null; passTime(2, { safe: 1 }); npcSync(); };
    // 開一局、到某張鎮圖、某個鐘點，人都站到作息點，玩家站在人最多的空地上
    T.scene = (map, h, off) => {
      if (S.over) S.over = null; newGame(); SEED(99); window.WG_OFF = off ? 1 : 0; window.CHAT_OFF = 1; S.seed = 12345; SHL_TIME._force({ wx: 'clear' }); closePanel(); headClose();
      if (map !== 'wild') { const r = MAPS[map].town.rect; gotoMap(map, (r[0] + r[2]) >> 1, (r[1] + r[3]) >> 1); }
      P.x = 2; P.y = 2; S.t = 5 * 1440 + h * 60; npcSync();
      for (const e of S.ents) { const d = DEF[e.def]; if (e.k !== 'npc' || !d || !d.sched || e.rf || e.twk || e.xam) continue; const s = d.sleep && inHours(hour(), d.sleep), a = s ? d.bed || d.pos : anchorOf(d, hour()).slice(1, 3); if (passable(a[0], a[1], e) && !entAt(a[0], a[1])) { e.x = a[0]; e.y = a[1]; e._path = null; } e.st = s ? 's' : 'n'; }
      S.ents = S.ents.filter(e => e.k !== 'mon');
      let best = null, bn = -1; for (let k = 0; k < MW * MH; k++) { const x = k % MW, y = (k / MW) | 0; if (BIN[k] >= 0 || ZN[k] >= 0 || !inTown(x, y) || !passable(x, y) || entAt(x, y)) continue; let n = 0; for (const e of S.ents) if (e.k === 'npc' && !DEF[e.def].guard && e.st !== 's' && mdist(e, { x, y }) <= 6 && los(e.x, e.y, x, y)) n++; if (n > bn) { bn = n; best = [x, y]; } }
      P.x = best[0]; P.y = best[1]; UI.refresh();
      T.near = S.ents.filter(e => e.k === 'npc' && !e.dead && mdist(e, P) <= 9 && los(e.x, e.y, P.x, P.y));
      T.v = T.near.find(e => !childIs(e) && !DEF[e.def].guard && !DEF[e.def].brave && !DEF[e.def].twd && !DEF[e.def].shop) || T.near.find(e => !childIs(e) && !DEF[e.def].guard);
      return T.near.length;
    };
    // 走 n 拍，記每個人做過的動作與每拍的位置
    T.run = (n) => { const R = T.near.map(e => ({ e, a: new Set(), pos: [] })); for (let i = 0; i < n; i++) { T.step(); for (const r of R) { if (r.e._rx && r.e._rx.v !== 'none') r.a.add(r.e._rx.v); else if (r.e.st === 'f') r.a.add('run'); r.pos.push(r.e.x + ',' + r.e.y); } }
      return { acts: [...new Set(R.flatMap(r => [...r.a]))], n: R.filter(r => r.a.size).length, pos: R.map(r => r.pos.join(';')).join('|') }; };
    T.put = (e, near) => { for (const [dx, dy] of DIRS) { const x = near.x + dx, y = near.y + dy; if (passable(x, y, e) && !entAt(x, y) && !(P.x === x && P.y === y)) { e.x = x; e.y = y; e._path = null; return true; } } };
  });

  // 1. 路人、逛街的性情分到八種
  const tp = await ev(() => { T.scene('zhenxi', 13); return { tw: new Set(Object.keys(DEF).filter(k => /^tw_(huiyao|duyin|zhen)/.test(k) && !/pat/.test(k)).map(k => DEF[k].temper)).size, xw: new Set(Object.keys(DEF).filter(k => /^xam_.*_w\d/.test(k)).map(k => DEF[k].temper)).size }; });
  ok(tp.tw >= 6 && tp.xw >= 4, '路人的性情沒分開', tp);

  // 2. 真按 Q 亮兵器：前後走位有差、至少四種動作；WG_OFF 沒有反應
  const arm = async (off) => { await ev((o) => T.scene('zhenxi', 13, o), off); await p.keyboard.press('q'); const st = await ev(() => P.stance); const r = await ev(() => T.run(20)); r.st = st; return r; };
  const a1 = await arm(0); await shot('armed');
  const a0 = await ev(() => { T.scene('zhenxi', 13, 1); P.stance = 1; const em = [], E = UI.emote; UI.emote = (e, t) => { em.push(t); return E(e, t); }; const r = T.run(20); UI.emote = E; r.em = em; return r; });
  ok(a1.st === 1 && a1.acts.length >= 4 && a1.pos !== a0.pos, '亮兵器：動作不到四種或走位沒變', a1.acts);
  ok(!a0.acts.length && !a0.em.length, 'WG_OFF 關了還有反應', [a0.acts, a0.em]);
  // 習慣：看了三回就歇一小時；不擋住一整天
  const tired = await ev(() => { T.scene('zhenxi', 13); P.stance = 1; const e = T.near.find(x => folkTemper(DEF[x.def]) === 'mild'); let on = 0; for (let i = 0; i < 40; i++) { T.step(); if (e._rx) on++; } return on; });
  ok(tired > 0 && tired < 25, '盯著你沒完沒了', tired);

  // 3. 記仇、好感
  const gr = await ev(() => { T.scene('zhenxi', 13); for (const e of T.near) e.aff = -40; const D = T.near.filter(e => DEF[e.def].twd && !childIs(e)).slice(0, 2).map(e => DEF[e.def]), t0 = D.map(d => d.temper); D[0].temper = 'hot'; D[1].temper = 'timid'; const r = T.run(10); D.forEach((d, i) => { d.temper = t0[i]; }); T.scene('zhenxi', 13); for (const e of T.near) e.aff = 60; const em = []; const E = UI.emote; UI.emote = (e, t) => { em.push(t); return E(e, t); }; T.run(20); UI.emote = E; return { a: r.acts, em, n: T.near.length }; });
  ok(gr.a.includes('turn') && gr.a.includes('stare') && gr.a.includes('away'), '記仇的沒反應', gr.a); ok(gr.em.length && gr.em.length <= gr.n && gr.em.every(t => /點點頭|招招手/.test(t)), '好感高的沒點頭或點了不只一次', gr.em);

  // 4. 狼進市集：有人跑有人擋、差役上前打
  const wf = await ev(() => {
    T.scene('zhenxi', 13); const br = S.ents.find(e => e.k === 'npc' && DEF[e.def].brave && !DEF[e.def].guard && !DEF[e.def].shop) || T.near.find(e => !DEF[e.def].shop && !childIs(e) && folkTemper(DEF[e.def]) !== 'timid');
    const d = DEF[br.def], b0 = d.brave; d.brave = 1; T.put(br, { x: P.x, y: P.y + 2 }) || T.put(br, P); if (!T.near.includes(br)) T.near.push(br);
    const s = [[2, 0], [-2, 0], [0, -2], [1, 1], [-1, 1]].map(([x, y]) => [P.x + x, P.y + y]).find(([x, y]) => passable(x, y) && !entAt(x, y)), w = spawnFoe('wolf', s[0], s[1]); w.hp = w.mhp = 400;
    const d0 = new Map(T.near.map(e => [e, mdist(e, w)])), r = { foe: new Set(), hit: 0 }; let brave = 0, far = 0;
    for (let i = 0; i < 25; i++) { const h = w.hp; T.step(); if (w.hp < h) r.hit++; for (const e of T.near) if (e._rx && e._rx.why === 'foe') r.foe.add(e._rx.v); if (br._rx && br._rx.v === 'go' && mdist(br, w) <= 2) brave = 1; if (i === 8) far = T.near.filter(e => d0.get(e) <= 4 && mdist(e, w) >= 5).length; }
    d.brave = b0; return { foe: [...r.foe], brave, far, guard: S.ents.some(e => DEF[e.def] && DEF[e.def].guard && e._foe === w.id), hit: r.hit };
  });
  await shot('wolf'); ok(wf.foe.length >= 3 && wf.brave && wf.far >= 1 && wf.guard, '狼進市集：反應不對', wf);
  // 比武對手不算野獸
  const duel = await ev(() => { T.scene('zhenxi', 13); const w = spawnFoe('wolf', P.x, P.y); placeNear(w, P.x, P.y); w.tnMe = 1; T.step(); return { n: wgfNow().foes.length, g: S.ents.some(e => e._foe === w.id) }; });
  ok(!duel.n && !duel.g, '比武的對手被當成野獸', duel);
  // 野豬闖市：鎮民躲開，事件照演完
  const boar = await ev(() => { T.scene('wild', 10); const v = stirStart('boar'); npcSync(); const o = S.ents.find(e => e.def === 'stir_boar'); P.x = o.x; P.y = o.y; const e = S.ents.find(e => e.k === 'npc' && !e.sev && !DEF[e.def].guard && !DEF[e.def].shop && !DEF[e.def].brave && !childIs(e) && e.st === 'n' && !['muddle', 'timid'].includes(folkTemper(DEF[e.def]))); placeNear(P, o.x, o.y + 3); T.put(e, o); const q0 = mdist(e, o); for (let i = 0; i < 12; i++) T.step(); const r = { q0, q1: mdist(e, o), rx: e._rx && e._rx.why, alive: !o.dead, on: S.stir.ev.length }; stirEnd(v, 'ok'); npcSync(); r.end = !S.stir.ev.some(x => x === v); return r; });
  await shot('boar'); ok(boar.q1 > boar.q0 && boar.alive && boar.end, '野豬闖市：鎮民沒躲或事件壞了', boar);

  // 5. 打人：差役在場其他人也有反應；苦主養傷；理由字串；孩子不算目擊者、往家跑
  const hit = await ev(() => {
    T.scene('zhenxi', 13); const v = T.v, g = S.ents.find(e => e.k === 'npc' && DEF[e.def].guard && e.st !== 's'); T.put(g, P); if (!T.near.includes(g)) T.near.push(g);
    const kid = S.ents.find(e => childIs(e) && DEF[e.def].bed); T.put(kid, { x: P.x, y: P.y + 1 }) || T.put(kid, P) || T.put(kid, v); kid.st = 'n';
    const ws = witnesses(), L0 = S.log.length, a0 = kid.aff, sees = los(kid.x, kid.y, P.x, P.y), w0 = P.wanted;
    const k0 = mdist(kid, { x: DEF[kid.def].bed[0], y: DEF[kid.def].bed[1] }); crime('assault', { victim: v }); const r = T.run(24); const kb = DEF[kid.def].bed;
    return { acts: r.acts, n: r.n, hurt: v.hurt - day(), kidIn: ws.includes(kid), sees, kidAff: kid.aff === a0, kd: [k0, mdist(kid, { x: kb[0], y: kb[1] })], log: S.log.slice(L0).map(x => x.t) };
  });
  await shot('assault');
  ok(hit.acts.length >= 3 && hit.n >= 5, '差役在場時其他人沒反應', hit); ok(hit.hurt === 1, '挨打的沒養傷', hit.hurt);
  ok(hit.sees && !hit.kidIn && hit.kidAff && hit.kd[1] < hit.kd[0], '孩子還算目擊者或沒往家跑', hit); ok(!hit.log.some(t => /偷他的店|裝作沒看見/.test(t)), '打人寫成偷店', hit.log);
  const why = await ev(() => { T.scene('wild', 13); const S2 = S.ents.filter(e => tyNamed(e)); const [v, w] = S2; const L = S.log.length; crime('assault', { victim: v, seenBy: [v, w] }); return S.log.slice(L).map(x => x.t).join('｜'); });
  ok(/看見你打人/.test(why) && /你打了他/.test(why), '結仇的理由不對', why);
  const nog = await ev(() => { const o = {}; for (const off of [0, 1]) { T.scene('zhenxi', 13, off); crime('assault', { victim: T.v }); o[off] = { w: P.wanted, lw: lawSt().w, k: P.karma, r: T.run(8) }; } return { same: o[0].w === o[1].w && o[0].k === o[1].k, n: o[0].r.acts.length }; });
  ok(nog.same && nog.n >= 3, '罪名數字變了或沒反應', nog);

  // 6. 通緝：嫌疑多看一眼；熟人勸走、各性情不同；警覺的去報信；收贓的照常
  const wt = await ev(() => {
    T.scene('zhenxi', 13); const say = {}, e = T.v, d = DEF[e.def], t0 = d.temper; const all = (n) => { const s = new Set(); for (let i = 0; i < 40; i++) s.add(wgfWanted(e, d)); return [...s]; };
    P.wanted = 1; const one = all(); P.wanted = 2; const by = FK.TEMPERS.map(t => { d.temper = t; return all().join(); }); d.temper = t0; e.aff = 20; const fr = all(); P.wanted = 3; const fr3 = all(); e.aff = 0;
    const F = { k: 'npc', def: 'fz_ferry', aff: 0 }, ferry = Array.from({ length: 20 }, () => talkLine(F)); P.wanted = 1; const f1 = talkLine(F);
    let mute = []; for (const m of ['wild', 'zhenxi', 'guandao']) for (const w of [1, 2, 4]) { T.scene(m, 13); P.wanted = w; for (const e of S.ents) if (e.k === 'npc') for (let i = 0; i < 4; i++) if (!talkLine(e)) { mute.push(m + w + e.def); break; } }
    T.scene('zhenxi', 13); P.wanted = 3; lawSt().w = 60; lawSt().tierT = S.t; const a = T.near.find(e => folkTemper(DEF[e.def]) === 'alert' && !DEF[e.def].shop); for (const g of S.ents) if (DEF[g.def] && DEF[g.def].guard && mdist(g, P) < 9) T.put(g, { x: P.x + 25, y: P.y }) || (g.st = 's');
    T.step(); return { mute, one, uniq: new Set(by).size, fr, fr3, ferry: ferry.concat(f1), rep: !!a && a._rep > S.t, call: S.ents.filter(g => g._call).length };
  });
  ok(wt.one.includes('') && wt.one.length >= 3, '嫌疑那一檔', wt.one); ok(wt.uniq === 8 && wt.fr.every(s => /走|沒看見|後頭/.test(s)) && wt.fr3.join() !== wt.fr.join(), '通緝的招呼沒分開', wt);
  ok(!wt.mute.length, '通緝時有人沒話說', wt.mute); ok(wt.ferry.every(s => !/差爺/.test(s)), '收贓的還在喊差爺', wt.ferry); ok(wt.rep && wt.call === 1, '警覺的沒去報信', wt);

  // 7. 睡著的：警覺的會醒（30 步約 .55，樣本 48 次要 20 次）、糊塗的 60 步不醒
  const slp = await ev(() => {
    const o = {}; for (const t of ['alert', 'muddle']) { let woke = 0; for (let i = 0; i < (t === 'alert' ? 48 : 12); i++) { T.scene('wild', 23); SEED(700 + i); P.x = 2; P.y = 2; for (let j = 0; j < 8; j++) T.step(); const e = S.ents.find(e => e.k === 'npc' && e.st === 's' && DEF[e.def].bed && !/^xbk/.test(e.def) && ZN[K(e.x, e.y)] >= 0 && bldClosed(ZN[K(e.x, e.y)]) && !DEF[e.def].fence && !DEF[e.def].guard), z = ZN[K(e.x, e.y)]; S.ents = S.ents.filter(x => x === e || ZN[K(x.x, x.y)] !== z);
      const d = DEF[e.def], t0 = d.temper; d.temper = t; T.put(P, e); for (let j = 0; j < (t === 'muddle' ? 60 : 30); j++) { T.step(); if (e.st !== 's') { woke++; break; } } d.temper = t0; } o[t] = woke; } return o; });
  ok(slp.alert >= 20 && slp.muddle === 0, '睡著的醒來不對', slp);

  // 8. 火、倒地的人
  const misc = await ev(() => { T.scene('zhenxi', 13); elAdd({ k: K(P.x + 1, P.y), f: 'fire', u: S.t + 40 }); const f = T.run(5); const fw = T.near.some(e => e._rx && e._rx.why === 'fire'); T.scene('zhenxi', 13); knockDown(T.v, 'fight'); let dn = new Set(); for (let i = 0; i < 6; i++) { T.step(); for (const e of T.near) if (e._rx && e._rx.why === 'down') dn.add(e._rx.v); } return { f: f.acts, fw, dn: [...dn] }; });
  ok(misc.fw && misc.f.includes('away') && misc.dn.includes('go'), '火或倒地的人沒反應', misc);
  // 存檔不留痕跡
  ok(await ev(() => !/"_rx"|"_rs"/.test(serialize())), '反應進了存檔');

  console.log(JSON.stringify({ tp, armed: a1.acts, tired, wf, boar, hit: { acts: hit.acts, n: hit.n }, why, slp, misc, one: wt.one }));
  for (const e of errs) { fail.push(e); console.log('FAIL', e); }
  console.log(fail.length ? `folksee: ${fail.length} 項失敗` : 'folksee: 全部通過'); await b.close(); process.exit(fail.length ? 1 : 0);
})();
