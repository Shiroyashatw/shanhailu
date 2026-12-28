// V2-D2 同伴、跟隨者、寵物的行為（ally_ai.js）：傭兵打誰、護送的人躲、十二位站位、殘血回來、六成就治、避火、三種寵物、孩子退遠、不擋門口、WE_OFF。
// 用法：node v2/tests/allyai.js
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = []; p.setDefaultTimeout(180000);
  await p.addInitScript(() => { window.NO_TUT = 1; window.ACT_FAST = true; });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); });
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && P);
  const r = await p.evaluate(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    let sd = 9; Math.random = () => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; pwRnd = Math.random;
    newGame(); closePanel(); SHL_TIME._force({ wx: 'clear', wind: 0 }); UI.death = () => {}; playerDie = () => { P.hp = maxHp(); };
    const X = 88, Y = 44, base = () => { for (let y = Y - 9; y <= Y + 9; y++) for (let x = X - 14; x <= X + 14; x++) { const k = K(x, y); OB[k] = 0; GR[k] = G.GRASS; ZN[k] = -1; BIN[k] = -1; ROAD[k] = 0; } S.elg = []; EL_AT.clear(); EL_NF = 0; };
    const reset = () => { base(); if (PANEL) closePanel(); if (HEAD) headClose(); S.over = null; S.t = 30 * 1440 + 600; S.ents = []; S.yf = null; S.pw.list = []; P.x = X; P.y = Y; P.hp = maxHp(); P.el = undefined; P.wounds = []; P.bleed = P.poison = 0; window.WE_OFF = 0; };
    const put = (m, x, y, aw = 1, hp = 900) => { const e = mkMon(m, X + x, Y + y, 'f' + S.uid++); e.aw = aw; e.seen = S.t; if (hp) e.hp = e.mhp = hp; S.ents.push(e); return e; };
    const man = (d, x, y, o) => { const e = mkNpc(DEF[d]); e.x = X + x; e.y = Y + y; e.follow = 1; Object.assign(e, o); S.ents.push(e); return e; };
    const pal = (d, x = 1, y = 0) => { const e = man(d, x, y); yfS().cur = { d, t0: S.t, ord: 'fight' }; yfM(d); e.mhp = e.hp = Math.round(maxHp() * YF_N.HP); e.yh = [e.hp, e.mhp]; e.yf = 1; return e; };
    const wait = (full = 1) => { if (full) P.hp = maxHp(); P.bleed = P.poison = P.fat = 0; P.el = undefined; if (PANEL) closePanel(); if (HEAD) headClose(); endTurn(); };
    const cd = (e) => Math.min(...S.ents.filter(o => o.k === 'mon' && !o.dead).map(o => mdist(o, e)));

    /* ---- 1. 傭兵 ---- */
    const N0 = notices; const merc = (m, aw, off) => { reset(); notices = () => false; window.WE_OFF = off; const e = man('fe_sold', 1, 0, { fdSq: 1 }), o = put(m, -5, 0, aw); for (let i = 0; i < 10; i++) followTurn(e); notices = N0; return o.mhp - o.hp; };
    ok(!merc('wolf', 0) && !merc('shaman', 0), '打了沒醒的'); ok(!merc('zq_yema', 0) && !merc('zq_yema', 1), '打了可馴的野馬'); ok(!merc(FOE_PREY.find(x => FOE[x]), 0) && !merc(FOE_PREY.find(x => FOE[x]), 1), '打了獵物'); ok(merc('wolf', 1) > 0, '醒著的狼也不打'); ok(merc('wolf', 0, 1) > 0, 'WE_OFF 沒回到原樣');
    // 性情：謹慎的等你出手才上、護短的先打貼著你的
    { reset(); const e = pal('ds_sweeper', 1, 0), o = put('wolf', -6, 0); o.trapW = 999; for (let i = 0; i < 6; i++) followTurn(e); ok(o.hp === o.mhp && mdist(e, P) === 1 && e.x < P.x, '謹慎的先衝上去'); o.hp--; for (let i = 0; i < 9; i++) followTurn(e); ok(o.hp < o.mhp - 1, '你出手了還不上'); }
    { reset(); const e = pal('xk_chief', -1, 1); S.yf.cur.sk = 1; const far = put('wolf', -2, 1), on = put('wolf', -1, 0); for (let i = 0; i < 6; i++) followTurn(e); ok(on.hp < on.mhp && far.hp === far.mhp, '護短的沒先打貼著你的'); }

    /* ---- 2. 護送的人 ---- */
    const ESC = { fq_hurt: { fqq: 1 }, dv_picker: { dpk: 1 }, zd_bearer: {}, dv_herb: { ev: 'x1' }, dv_deserter: { ev: 'x2' }, td_herb: { ev2: 'td_o0' } }, esc = (d, off) => { reset(); window.WE_OFF = off; const e = man(d, -1, 0, ESC[d]); e.mhp = e.hp = 500; put('wolf', -5, 0); put('wolf', -5, 1); let back = 0; for (let i = 0; i < 12; i++) { wait(); if (i > 3 && e.x >= P.x) back++; } return [500 - e.hp, back, mdist(e, P)]; };
    out.esc = {}; let a = 0, c = 0; for (const d in ESC) { const x = esc(d, 1), y = esc(d, 0); out.esc[d] = [x[0], y[0]]; a += x[0]; c += y[0]; ok(y[1] >= 6 && y[2] <= 2, `${d} 沒躲在背後 ${y}`); } ok(c <= a * .3, `護送的人掉血 ${a} → ${c}`);
    // 被堵住才還手；說好不打架的不還手
    for (const [d, w] of [['fq_hurt', 1], ['dv_picker', 0]]) { reset(); const e = man(d, 6, 0, ESC[d]); for (const [x, y] of [[7, 0], [6, 1], [6, -1]]) OB[K(X + x, Y + y)] = O.WALL_H; const o = put('wolf', 5, 0); for (let i = 0; i < 8; i++) followTurn(e); ok((o.hp < o.mhp) === !!w, d + (w ? ' 被堵住不還手' : ' 還手了')); }

    /* ---- 3. 十二位站位 ---- */
    out.sta = {}; for (const d in WE_ROLE) {
      ok(YF_WHO[d], '名單外 ' + d); reset(); const e = pal(d), [role] = WE_ROLE[d]; for (const y of [-1, 1]) put('bandit', -6, y); let dp = 0, df = 0, n = 0, lead = 0; for (let i = 0; i < 26; i++) { e.hp = e.mhp; wait(); if (i < 10) { if (cd(P) > 1 && cd(e) < cd(P)) lead++; continue; } n++; dp += mdist(e, P); df += cd(e); } dp /= n; df /= n; out.sta[d] = [role, +dp.toFixed(1), +df.toFixed(1), lead];
      ok(role === 'front' ? df <= 2.3 && lead : role === 'back' ? df >= 2.6 && df <= 4.4 : dp <= 2 && !lead, `${YF_WHO[d].n} 站錯 ${out.sta[d]}`);
    } ok(Object.keys(WE_ROLE).length === Object.keys(YF_WHO).length, '有人沒有站位');
    // 一場一句、一天有上限
    { reset(); const e = pal('np_shigan'), SY = say, L = []; say = (x, s) => { if (x === e) L.push(s); }; for (let k = 0; k < 6; k++) { const o = put('wolf', -2, 0); for (let i = 0; i < 6; i++) followTurn(e); o.dead = 1; for (let i = 0; i < 12; i++) followTurn(e); } say = SY; ok(L.length === WE_PAL.SAY, '短話 ' + L.length + ' 句'); }

    /* ---- 4. 殘血退、五成回；六成就治 ---- */
    { reset(); const e = pal('np_shigan', -1, 0), o = put('wolf', -2, 0); o.trapW = 999; e.hp = Math.round(e.mhp * .2); let far = 0; for (let i = 0; i < 6; i++) { followTurn(e); far = Math.max(far, mdist(e, o)); } ok(far >= 3 && e.wlow, '殘血沒退 ' + far); const h = o.hp; for (let i = 0; i < 40; i++) followTurn(e); ok(!e.wlow && o.hp < h, `五成沒回來 ${e.hp}/${e.mhp}`); }
    { reset(); const e = pal('ss3_doc'), m = maxHp(); put('wolf', -5, 0).trapW = 999; P.hp = Math.round(m * .85); followTurn(e); ok(P.hp === Math.round(m * .85), '還沒到七成半就治'); P.hp = Math.round(m * .7); const h = P.hp; for (let i = 0; i < 6; i++) followTurn(e); ok(P.hp > h, '七成半以下沒治'); P.hp = m; const w = man('fe_sold', 0, 1, { fdSq: 1 }); w.hp = 5; for (let i = 0; i < 8; i++) followTurn(e); ok(w.hp > 5, '沒治別的同伴'); }

    /* ---- 5. 火 ---- */
    const fire = (off) => { reset(); window.WE_OFF = off; const e = pal('np_shigan', -6, 0); for (let y = -9; y <= 7; y++) elAdd({ k: K(X - 3, Y + y), f: 'fire', u: S.t + 900 }); let n = 0; for (let i = 0; i < 30; i++) { followTurn(e); if ((EL_AT.get(K(e.x, e.y)) || {}).f === 'fire') n++; } return [n, mdist(e, P)]; };
    { const f = fire(0); out.fire = [f, fire(1)]; ok(!f[0] && f[1] <= 3, '走進火裡或沒跟上 ' + f); ok(out.fire[1][0] > 0, 'WE_OFF 還是避火'); }
    { reset(); const e = man('fe_sold', 1, 0); elAdd({ k: K(e.x, e.y), f: 'fire', u: S.t + 900 }); followTurn(e); ok(!wePalHot(e.x, e.y), '站在火上不走'); const o = put('wolf', -5, 0); o.xnW = 1; o.charged = 'spell'; o.xnC = [K(e.x, e.y)]; followTurn(e); ok(!o.xnC.includes(K(e.x, e.y)), '亮著招的格子不走開'); }

    /* ---- 6. 不擋路、孩子 ---- */
    { reset(); for (let y = -3; y <= 3; y++) if (y) OB[K(X + 2, Y + y)] = O.WALL_H; OB[K(X + 2, Y)] = O.DOOR; const e = man('fe_sold', 1, 0); followTurn(e); ok(!wePalGate(e.x, e.y) && mdist(e, P) <= 2, '站在門口'); const q = [e.x, e.y]; for (let i = 0; i < 5; i++) followTurn(e); ok(q[0] === e.x && q[1] === e.y, '沒事晃來晃去');
      const g = [P.x, P.y]; e.x = X - 1; e.y = Y; tryMove(-1, 0); ok(P.x === X - 1 && mdist(e, { x: g[0], y: g[1] }) <= 2, '不跟你換位'); }
    { reset(); const k = Object.keys(DEF).find(d => childIs({ k: 'npc', def: d }) && !DEF[d].map) || Object.keys(DEF).find(d => childIs({ k: 'npc', def: d })), e = man(k, -1, 0), h = e.hp; CHILD_HURT.length = 0; const o = put('wolf', -4, 0); let m = 0; for (let i = 0; i < 12; i++) { wait(); m = cd(e); } ok(m >= 5 && e.hp === h && o.hp === o.mhp && !CHILD_HURT.length, `孩子沒退遠 ${m}`); }

    /* ---- 7. 寵物 ---- */
    out.pet = {}; for (const [w, af, bad] of [['hide', ['xiu'], 'dan'], ['warn', ['jing'], ''], ['cling', ['an'], 'nian']]) {
      reset(); const f = pwAdd('dog', {}); f.ps = 'follow'; f.af = af; f.bad = bad; f.full = S.t + 9999; pwPlace(f); f.x = X - 2; f.y = Y + 1; const hp0 = f.hp; const T = new Set(); WE_PETF = null; WE_PETT = -1; const o = put('wolf', -3, 0); o.trapW = 99; let good = 0; for (let i = 0; i < 8; i++) { wait(); T.add(WE_PETT); good += w === 'hide' ? f.x > P.x : w === 'cling' ? mdist(f, P) <= 1 : 1; }
      const yell = T.size - (T.has(-1) ? 1 : 0); out.pet[w] = [good, yell]; ok(wePetWay(f) === w && good >= 7, w + ' 動作不對 ' + good); ok(yell === (w === 'warn' ? 1 : 0), w + ' 叫了 ' + yell); ok(o.hp === o.mhp && !S.ents.includes(f) && f.hp === hp0, w + ` 寵物打了人、受傷或進了 S.ents ${[o.hp, o.mhp, f.hp, hp0]}`);
    }
    { const n = {}; for (let i = 0; i < 90; i++) { const w = wePetWay({ id: 'pw' + i, af: [], bad: '' }); n[w] = (n[w] || 0) + 1; } ok(Object.keys(n).length === 3 && wePetWay({ id: 'q', af: ['hu'] }) === 'bite', '沒性情的沒照代號分 ' + JSON.stringify(n)); }

    // 護主的繞到敵人另一側，咬一口有撲出去的動作，傷害照舊是 pet.js 那一口
    { reset(); const f = pwAdd('dog', {}); f.ps = 'follow'; f.af = ['hu', 'an', 'nuan']; f.bad = ''; f.xp = 9999; f.full = S.t + 9999; pwPlace(f); f.x = X + 1; f.y = Y; const o = put('wolf', -1, 0); o.trapW = 999; o.hp = o.mhp = 9999; let side = 0, bump = 0, bite = 0;
      const act0 = pwActive; pwActive = () => ['hu']; for (let i = 0; i < 12; i++) { const h = o.hp; ANIM.delete(f.id); pwStep(); side += f.x === X - 2 && f.y === Y; if (o.hp < h) { bite++; bump += (ANIM.get(f.id) || {}).type === 'bump'; } } pwActive = act0;
      out.bite = [side, bite, bump]; ok(side >= 10, '護主沒繞到另一側 ' + side); ok(bite >= 1 && bite === bump, '咬了沒撲 ' + out.bite); ok(!S.ents.includes(f), '寵物進了 S.ents'); }

    /* ---- 7b. 跟著的狗：走 60 步，每 10 步停下按 F ---- */
    { reset(); S.ents = []; S.gitems = []; const f = pwAdd('dog', {}); f.ps = 'follow'; f.af = ['an']; f.bad = ''; f.full = S.t + 9999; pwPlace(f); let n = 0, tip = 0, go = 1, steps = 0;
      for (let i = 0; i < 60; i++) { if (i && i % 15 === 0) go = -go; S.ents = []; const x = P.x; tryMove(go, 0); steps += P.x !== x; if (i % 10 === 9) { tip += /摸/.test(hintText()); interactKey(); if (HEAD && HEAD.e === f) n++; headClose(); } }
      out.petF = [steps, n, tip]; ok(steps >= 50, '沒走起來 ' + steps); ok(n >= 3, '跟著的狗 F 不到 ' + n); ok(tip >= n, '提示列沒寫 ' + out.petF);
      // 別的東西先：旁邊有人就跟人講話，不開牠的圈
      const e = man('fe_sold', 0, 0); delete e.follow; e.x = P.x; e.y = P.y - 1; f.x = P.x + 1; f.y = P.y + 1; P.face = [0, 1]; interactKey(); ok(!(HEAD && HEAD.e === f), '搶了別的 F'); headClose(); if (PANEL) closePanel(); S.ents = [];
      // 夥伴頁的「餵」
      P.inv = []; ok(/disabled/.test(wePetFeedBtn(f)), '沒吃的還能餵'); addItem('meat', 1); f.fedD = -1; f.full = 0; ok(pwFood(f), '沒有能餵的'); charPanel(); PANEL.tab = 'pw'; renderPanel(); const b = document.querySelector('[data-act="pwFeed"]'); ok(b && !b.disabled, '夥伴頁沒有餵'); if (b) b.click(); ok(f.full > S.t, '夥伴頁餵不到'); closePanel(); }

    /* ---- 8. WE_OFF ---- */
    { const go = (off) => { reset(); window.WE_OFF = off; const e = pal('hyn_hunter'); put('bandit', -6, 0); let m = 0; for (let i = 0; i < 20; i++) { e.hp = e.mhp; wait(); m = cd(e); } return m; }; out.off = [go(1), go(0)]; ok(out.off[0] === 1 && out.off[1] >= 2, 'WE_OFF 朔沒回到貼身 ' + out.off); }
    window.WE_OFF = 0; return { fail, out };
  });
  console.log(JSON.stringify(r.out)); await b.close();
  if (errs.length) r.fail.push('頁面錯誤 ' + errs.slice(0, 3).join(' | '));
  if (r.fail.length) { console.log('FAIL', r.fail.join('\n     ')); process.exit(1); } console.log('OK');
})();
