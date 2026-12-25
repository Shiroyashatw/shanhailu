// V2-8P 外區鎮上的動靜（stir3.js、stir3b.js）：五鎮各八件都能生；人和擺設都落在空地、走得到、不擋門；每個選項、每樣擺設都有結局；
// 沒人管也有結局；隔天後果真的在（告示、價格、不擺攤、招呼、擺設）；節流各鎮分開；灰窯鎮的不受影響；存檔與舊存檔；真鍵盤每鎮走一件。
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; window.STIR_OFF = true; });
  const errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForTimeout(500);
  const ev = (f, a) => p.evaluate(f, a);
  await ev(() => {
    closePanel(); window.ENDS = []; STIR_END.push((v, r) => ENDS.push(v.id + ':' + r));
    window.T = {
      ids: (t) => Object.keys(STIR).filter(id => STIR[id].xp && STIR[id].at === t),
      reset(t, h, d) {
        headClose(); closePanel(); const A = STIR_TOWN[t];
        if (mapId() !== A.map) gotoMap(A.map, A.out[0], A.out[1]);
        if (S.stir) for (const v of S.stir.ev.slice()) stirEnd(v, 'x');
        S.stir = null; S.xam = null; S.t = (d || 40) * 1440 + (h || 10) * 60; ENDS.length = 0; window.STIR_ROLL = undefined; delete P.race;
        S.ents = S.ents.filter(e => !e.sev && e.k !== 'mon'); P.x = A.out[0]; P.y = A.out[1];
        Object.assign(P, { gold: 500, hp: maxHp(), sat: 80, wanted: 0, inv: [] }); if (P.sleep != null) P.fat = 0; stirSync();
      },
      give() { for (const i of ['wood', 'wood_hard', 'salt', 'ink', 'river_fish', 'bread']) addItem(i, 4); },
      start(id) { const D = STIR[id]; T.reset(D.at, D.hrs[0]); T.give(); const v = stirStart(id); for (const k in D.pins) { const e = stNpc(k); if (e) { e.x = D.pins[k][0]; e.y = D.pins[k][1]; e.st = 'w'; } } return v; },
      near(e) { for (const [dx, dy] of DIRS) { const x = e.x - dx, y = e.y - dy; if (passable(x, y) && (!entAt(x, y) || entAt(x, y) === P)) { P.x = x; P.y = y; return true; } } P.x = e.x; P.y = e.y + 1; return false; },
      who: (v, k) => S.ents.find(e => !e.dead && (e.sev === v.key ? e.ck === k : e.def === k)),
      // 按選項：回 '' 或哪裡不對
      press(v, k, label) {
        const e = T.who(v, k); if (!e) return '找不到人 ' + k; T.near(e); UI.interact(e); if (!HEAD) return '沒開選單 ' + k;
        const o = HEAD.rows()[0].find(o => o.label.startsWith(label)); if (!o) return '沒有選項 ' + label + '｜' + HEAD.rows()[0].map(o => o.label);
        if (o.dis) return '按不下去 ' + o.label + '（' + o.extra + '）'; HEAD.on[o.act].call(HEAD); headClose(); return '';
      },
      hit(x, y) { headClose(); xpUse(x, y); if (HEAD && HEAD.opts) { const f = HEAD.opts[0].fn; headClose(); f(); } },
      flood() { const q = [K(...STIR_TOWN[xpAt()].out)], s = new Set(q); while (q.length) { const k = q.pop(), x = k % MW, y = (k / MW) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = K(x + dx, y + dy); if (!s.has(n) && (passable(x + dx, y + dy) || DOORS[n])) { s.add(n); if (!DOORS[n]) q.push(n); } } } return s; }
    };
  });
  const towns = await ev(() => XP_TOWNS);
  ok(towns.length === 5, '五個鎮：' + towns);

  // 1 表：件數、字、欄位
  const tbl = await ev(() => { const out = []; for (const t of XP_TOWNS) { const L = T.ids(t); if (L.length !== 8) out.push(`${t} ${L.length} 件`); }
    const seen = {}; for (const t of XP_TOWNS) for (const id of T.ids(t)) { const D = STIR[id];
      if (!D.ends.none || (!D.opts && !D.act)) out.push(id + ' 缺結局或選項'); if (!(D.cast || []).length && !Object.keys(D.pins).length) out.push(id + ' 街上沒有人');
      for (const c of D.cast || []) if (c[1].length > 6) out.push(id + ' 名字太長 ' + c[1]);
      for (const k in D.ends) { const E = D.ends[k]; if (!E.t || !E.note) out.push(`${id}.${k} 缺字`); if (E.t.length > 72 || E.note.length > 40) out.push(`${id}.${k} 字太長`); if (!(E.fx || []).length) out.push(`${id}.${k} 隔天沒有後果`); if (seen[E.t]) out.push('重句 ' + E.t); seen[E.t] = 1;
        for (const f of E.fx || []) if (f.k === 'price' && !f.sh.startsWith('xam:') && !SHOPS[f.sh]) out.push(`${id}.${k} 沒這家店 ${f.sh}`); else if (f.k === 'say' && !DEF[f.id]) out.push(`${id}.${k} 沒這個人 ${f.id}`); }
      for (const o of D.opts || []) { if (o.pick === undefined && o.cnt === undefined && !D.ends[o.res || 'ok']) out.push(`${id} 選項沒有結局 ${o.label}`); if (o.p && !o.miss) out.push(`${id} 沒寫失手 ${o.label}`); if (o.give && !ITEMS[o.give[0]] || o.item && !ITEMS[o.item[0]]) out.push(`${id} 沒這個東西 ${o.label}`); }
    } return out; });
  ok(!tbl.length, '表：\n  ' + tbl.join('\n  '));
  const mix = await ev(() => Object.fromEntries(XP_TOWNS.map(t => { const L = T.ids(t).map(id => STIR[id]); return [t, [L.filter(D => D.sky && !D.sky.test('clear')).length, L.filter(D => D.min > 1).length, L.filter(D => (D.opts || []).some(o => o.race) || Object.values(D.act || {}).some(a => a.race)).length]]; })));
  for (const t of towns) { ok(mix[t][0] >= 1, t + ' 沒有看天氣的事'); ok(mix[t][2] >= 1, t + ' 沒有看種族的事'); }

  // 2 位置：空地、走得到、擺出來以後不擋門
  for (const t of towns) {
    const bad = await ev((t) => { const out = []; T.reset(t); const base = T.flood();
      for (const id of T.ids(t)) { const D = STIR[id]; T.reset(t, D.hrs[0]);
        const C = (D.obj || []).flatMap(([x, y, o]) => XP_W32.includes(o) ? [[x, y, o], [x + 1, y, o]] : [[x, y, o]]).concat((D.cast || []).map(c => [c[4], c[5], c[1]]), Object.entries(D.pins).map(([k, p]) => [p[0], p[1], k]), Object.values(D.ends).flatMap(E => (E.fx || []).filter(f => f.k === 'obj').map(f => [f.x, f.y, 'fx'])));
        for (const [x, y, w] of C) { const k = K(x, y); if (OB[k]) out.push(`${id} ${w}(${x},${y}) 壓到物件 ${OB[k]}`); else if (!passable(x, y)) out.push(`${id} ${w}(${x},${y}) 不是空地`); else if (!base.has(k)) out.push(`${id} ${w}(${x},${y}) 走不到`); }
        const solid = new Set((D.obj || []).filter(o => ODEF[o[2]].b).flatMap(([x, y, o]) => XP_W32.includes(o) ? [K(x, y), K(x + 1, y)] : [K(x, y)])), uniq = C.filter(c => c[2] !== 'fx').map(c => K(c[0], c[1])); if (new Set(uniq).size !== uniq.length) out.push(id + ' 兩樣東西疊在一格');
        // 市集的攤子一人多高：後面兩格的東西會被整個擋住
        for (const [x, y, w] of C) if (townHere().market.slots.some(([a, b]) => (x === a || x === a + 1) && y <= b && y >= b - 2)) { const h = OBJSPR[w] ? OBJSPR[w].oy : 0; if (h > -14) out.push(`${id} ${w}(${x},${y}) 被攤子擋住`); }
        // 南邊是牆的那格，牆頭會蓋住貼地的東西
        for (const [x, y, w] of C) if (OBJSPR[w] && OBJSPR[w].oy > 0 && !passable(x, y + 1) && !OB[K(x, y + 1)]) out.push(`${id} ${w}(${x},${y}) 被牆頭擋住`);
        const v = stirStart(id), now = T.flood(), shut = [...base].filter(k => !now.has(k) && !solid.has(k)); if (shut.length) out.push(`${id} 擋住 ${shut.slice(0, 6).map(k => `${k % MW},${(k / MW) | 0}`)}`);
        if (v.d.no.length) out.push(id + ' 有擺設沒擺出來 ' + v.d.no); if ((D.cast || []).length !== S.ents.filter(e => e.sev === v.key).length) out.push(id + ' 人數不對'); }
      return out; }, t);
    ok(!bad.length, `位置 ${t}：\n  ` + bad.join('\n  '));
  }

  // 3 每個選項、每樣擺設走到結局；看答案的對錯都走一次；隔天告示和後果都在
  for (const t of towns) {
    const bad = await ev((t) => { const out = [];
      const next = (id, res, tag) => { const D = STIR[id], E = D.ends[res]; if (stOn(id)) return out.push(`${id} ${tag} 沒收場`); if (!ENDS.length) return out.push(`${id} ${tag} 沒走結局`);
        S.t += 1440; const N = xpFx('note').filter(f => f.at === D.at); if (N.length !== 1 || N[0].t !== E.note) out.push(`${id} ${tag} 隔天告示不對：${N.map(f => f.t)}`);
        stirSync(); for (const f of E.fx || []) {
          if (f.k === 'off') { const o = xamS().out[`xam_${D.at}_${f.tag}0`]; if (!(day() - o < 10)) out.push(`${id} ${tag} ${f.tag} 隔天還擺`); }
          if (f.k === 'obj' && OB[K(f.x, f.y)] !== f.o) out.push(`${id} ${tag} 隔天沒有留下的東西`);
          if (f.k === 'say') { const e = stNpc(f.id); if (!e) out.push(`${id} 找不到 ${f.id}`); else if (greetLine(e) !== f.t) out.push(`${id} ${tag} 隔天招呼沒變`); }
          if (f.k === 'price') { const sh = f.sh.startsWith('xam:') ? `xam_${D.at}_${f.sh.slice(4) || 'mian'}0` : f.sh, e = S.ents.find(e => shopOf(e) === sh) || { k: 'npc', def: (DEF.t_shop = { shop: sh }, 't_shop') }; if (!(Math.abs(PRICE_MULTS[0](e) - f.m) < 1e-6)) out.push(`${id} ${tag} 隔天價格沒變`); } }
        S.t += 6 * 1440; if (xpFx('note').length) out.push(id + ' 告示不會過期'); };
      for (const id of T.ids(t)) { const D = STIR[id];
        for (const o of D.opts || []) for (const right of o.pick !== undefined || o.cnt !== undefined ? [1, 0] : [1]) {
          const v = T.start(id), tag = o.label + (right ? '' : '（錯）'); window.STIR_ROLL = 0; if (o.race) P.race = o.race;
          if (!v.d.up) { out.push(id + ' 開場時沒擺出來'); break; }
          const a = o.pick ?? o.cnt; if (a !== undefined) { v.d.r = right ? a : (a + 1) % 3; stirSync(); }
          if (o.see) { const r = T.press(v, [].concat(o.at)[0], o.label); if (!/按不下去/.test(r)) out.push(`${id} ${tag} 沒看線索就能選`); const s = D.obj.find(q => D.act[q[2]] && D.act[q[2]].m === 'look'); T.hit(s[0], s[1]); if (!v.d.see) out.push(id + ' 看了沒線索'); }
          for (const k of o.each ? o.at : Array(o.step || 1).fill([].concat(o.at)[0])) { const r = T.press(v, k, o.label); if (r) { out.push(`${id} ${tag} ${r}`); break; } }
          next(id, o.pick !== undefined || o.cnt !== undefined ? (right ? 'ok' : 'wrong') : o.res || 'ok', tag);
        }
        for (const o_ of new Set((D.obj || []).map(o => o[2]))) { const A = D.act && D.act[o_]; if (!A || A.m === 'look') continue;
          for (const race of A.race ? [0, A.race[0]] : [0]) { const v = T.start(id); window.STIR_ROLL = 0; if (race) P.race = race; const n = D.obj.map((o, i) => i).filter(i => D.obj[i][2] === o_);
            for (const i of A.find ? n.filter(i => i !== v.d.r).concat(v.d.r) : n) { const [x, y] = D.obj[i]; if (!stOn(id)) { out.push(id + ' 還沒做完就收了'); break; } if (A.m === 'grab') { P.x = x; P.y = y; xpGrab(); } else T.hit(x, y); }
            next(id, A.res || 'ok', ODEF[o_].n); } }
        // 失手不收場，當天不能再試
        for (const o of (D.opts || []).filter(o => o.p)) { const v = T.start(id); window.STIR_ROLL = .999; const k = [].concat(o.at)[0]; T.press(v, k, o.label); if (!stOn(id)) out.push(id + ' 失手就收了'); else if (!/按不下去/.test(T.press(v, k, o.label))) out.push(id + ' 失手還能一直試'); }
        // 沒人管
        { T.start(id); S.t = day() * 1440 + D.hrs[1] * 60; stirTick(); if (!ENDS.includes(id + ':neglect')) out.push(id + ' 沒人管沒收場 ' + ENDS); next(id, 'none', '沒人管'); if (S.ents.some(e => e.sev && e.sr !== 'leave')) out.push(id + ' 人沒散'); }
      } return out; }, t);
    ok(!bad.length, `結局 ${t}：\n  ` + bad.join('\n  '));
  }

  // 4 自己生：條件、節流各鎮分開、一天一次、灰窯鎮的帳不動
  const gen = await ev(() => { const o = {}; window.STIR_OFF = false; window.STIR3_RAND = 1;
    const go = (t, wx, h) => { T.reset(t, h || 8, 41); SHL_TIME._force({ wx: wx || 'clear' }); window.STIR_ROLL = 0; xpStep(); return S.stir.ev.map(v => v.id); };
    o.each = XP_TOWNS.map(t => go(t).length).join();
    o.once = (() => { xpStep(); xpStep(); return S.stir.ev.length; })(); o.day = S.stir.day;
    // 同一天再去別的鎮，照樣能生（各鎮分開）；灰窯鎮的池子是空的
    const v0 = S.stir; gotoMap('zhenxi', ...STIR_TOWN.zhenxi.out); xpStep(); o.two = S.stir === v0 && new Set(S.stir.ev.map(v => STIR[v.id].at)).size; o.hy = busyOf().length;
    o.can = ['festival', ...Object.keys(STIR)].filter(id => STIR[id] && STIR[id].src === 'town' && !STIR[id].at).every(id => { const a = canStart(id), s = S.stir.ev; S.stir.ev = []; const b = canStart(id); S.stir.ev = s; return a === b; });
    // 同鎮兩件封頂
    T.reset('zhennan', 8, 41); const L = T.ids('zhennan'); stirStart(L[1]); o.c1 = canStart(L[2]); stirStart(L[2]); o.c2 = canStart(L[3]); o.c3 = canStart(T.ids('zhenxi')[0]);
    // 天氣、市況
    T.reset('zhenxi', 8, 41); SHL_TIME._force({ wx: 'clear' }); o.dry = STIR.xp_pelt.p(); SHL_TIME._force({ wx: 'rain' }); o.wet = STIR.xp_pelt.p(); o.min = xaTier('zhenxi') >= 3 || STIR.xp_awn.p() === 0;
    T.reset('zhenxi', 8, 2); o.early = STIR.xp_salt.p(); SHL_TIME._force(null); window.STIR_OFF = true; window.STIR3_RAND = 0; window.STIR_ROLL = undefined; return o; });
  ok(gen.each === '1,1,1,1,1', '各鎮都能生：' + gen.each); ok(gen.once === 1, '一天只擲一次'); ok(!gen.day, '灰窯鎮的「今天生過了」不能動：' + gen.day);
  ok(gen.two === 2 && gen.hy === 0 && gen.can, '各鎮分開算 ' + JSON.stringify(gen)); ok(gen.c1 && !gen.c2 && gen.c3, '同鎮封頂 ' + JSON.stringify(gen));
  ok(gen.dry === 0 && gen.wet > 0 && gen.min && gen.early === 0, '條件 ' + JSON.stringify(gen));
  const hy = await ev(() => Object.keys(STIR).filter(id => !STIR[id].xp).length); ok(hy === 27, '原來的件數變了 ' + hy);

  // 5 人不在的那張圖：到期安靜收場、後果照留；存檔讀檔；沒有這些欄位的舊存檔
  const save = await ev(() => { const o = {}; T.reset('zhennan', 9, 44); stirStart('xp_ripe'); gotoMap('zhenbei', ...STIR_TOWN.zhenbei.out); S.t += 1440; dawn(); o.gone = !stOn('xp_ripe'); o.fx = S.stir.x.xp.fx.some(f => f.at === 'zhennan' && f.k === 'off');
    T.reset('zhendong', 9, 45); stirStart('xp_cats'); const n = JSON.stringify(S.stir); loadState(serialize()); o.same = JSON.stringify(S.stir) === n; stirSync(); const D = STIR.xp_cats; o.ob = OB[K(D.obj[0][0], D.obj[0][1])] === D.obj[0][2]; o.pin = !!stirAnchor(DEF.xd_gan);
    S.stir = null; loadState(serialize()); xpStep(); stirTick(); o.old = 1; S.stir = { ev: [], cd: {}, seq: 3, day: 2, x: {} }; loadState(serialize()); xpStep(); dawn(); o.old2 = 1; return o; }).catch(e => ({ err: e.message }));
  ok(save.gone && save.fx, '人不在：' + JSON.stringify(save)); ok(save.same && save.ob && save.pin && save.old && save.old2, '存檔：' + JSON.stringify(save));

  // 6 市口的牌子、說明頁、打聽
  for (const t of towns) { const s = await ev((t) => { T.reset(t, 9, 47); const id = T.ids(t)[0]; stirStart(id); stirEnd(stOn(id), 'neglect'); S.t += 1440; const [x, y] = STIR_TOWN[t].board; stirSync(); headClose(); document.querySelectorAll('.say,.bub').forEach(e => e.remove()); P.x = x; P.y = y + 1; const a = []; const l0 = UI.info, c0 = UI.choice; UI.info = (n, s) => a.push(s); UI.choice = (n, s) => a.push(s); interactObj(x, y); UI.info = l0; UI.choice = c0; const T0 = [SIGNS[K(x, y)], ODEF[OB[K(x, y)]].t].join(); return [a.join(), STIR[id].ends.none.note, T0.includes(STIR[id].ends.none.note), tcNews(S.ents.find(e => e.k === 'npc')).some(n => n.t.includes(STIR[id].ends.none.note))]; }, t);
    ok(s[0].includes(s[1]), `${t} 牌子沒寫昨天的事：${s[0]}`); ok(!s[2], t + ' 牌子原來的字被改掉了'); ok(s[3], t + ' 打聽沒提到'); }
  ok(await ev(() => /外頭的城鎮/.test(helpPages().find(q => q[0] === '鎮上的事')[1])), '說明頁');

  // 7 真鍵盤：每鎮一件。走過去、撞上去、按數字選（或踩過去撿）
  const kb = { zhenxi: ['xp_glove', 'xc_tanner', '買一雙'], zhenbei: ['xp_soup', 'xc_bowl', '添兩把柴'], zhendong: ['xp_paper'], zhennan: ['xp_ripe', 'xd_guo', '買一筐'], duyin: ['xp_axle', 'a', '用硬木'] };
  // 關掉測試模式後天氣是活的：下大雨鎮東的矮橋會淹、要繞路，60 步走不到。這一段測的是鍵盤走得完，天氣固定成晴
  await ev(() => { window.ACT_FAST = false; SHL_TIME._force({ wx: 'clear' }); });
  const KEY = { '1,0': 'ArrowRight', '-1,0': 'ArrowLeft', '0,1': 'ArrowDown', '0,-1': 'ArrowUp' };
  const step = async () => { const d = await ev((KEY) => { const [gx, gy, hit] = window.GOAL; const q = [[P.x, P.y]], from = new Map([[K(P.x, P.y), null]]); let end = null;
    while (q.length) { const [x, y] = q.shift(); if (hit ? Math.abs(x - gx) + Math.abs(y - gy) === 1 : x === gx && y === gy) { end = [x, y]; break; }
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = K(x + dx, y + dy); if (!from.has(n) && passable(x + dx, y + dy) && !entAt(x + dx, y + dy)) { from.set(n, [x, y]); q.push([x + dx, y + dy]); } } }
    if (!end) return null; if (end[0] === P.x && end[1] === P.y) return hit ? KEY[`${gx - P.x},${gy - P.y}`] : 'here'; let c = end, pr; while ((pr = from.get(K(c[0], c[1]))) && !(pr[0] === P.x && pr[1] === P.y)) c = pr; return KEY[`${c[0] - P.x},${c[1] - P.y}`]; }, KEY);
    if (d !== 'here') { await p.keyboard.press(d || 'Space'); await p.waitForTimeout(140); } return d; };
  for (const t of towns) { const [id, who, label] = kb[t];
    await ev(([id]) => { const v = T.start(id); const D = STIR[id], c = D.obj[0]; if (id === 'xp_paper') { P.x = c[0]; P.y = c[1] + 2; } else { const e = [[0, 3], [-3, 0], [3, 0], [0, 2], [2, 1], [-2, 1]].map(([a, b]) => [c[0] + a, c[1] + b]).find(([x, y]) => passable(x, y) && !entAt(x, y)); P.x = e[0]; P.y = e[1]; } S.ents = S.ents.filter(e => e.k !== 'mon'); if (S.pw) S.pw.list = S.pw.list.filter(q => !(q.m === mapId() && q.ps === 'stray')); }, [id]);   // 流浪貓狗不在 S.ents，找路看不到牠，會一直撞上去開頭上按鈕
    await p.waitForTimeout(200);
    if (id === 'xp_paper') { const L = await ev(() => STIR.xp_paper.obj.map(o => [o[0], o[1]])); for (const g of L.concat(L, L)) { if (await ev(g => !stOn('xp_paper') || stOn('xp_paper').d.g.includes(STIR.xp_paper.obj.findIndex(o => o[0] === g[0] && o[1] === g[1])), g)) continue; await ev(g => { window.GOAL = [g[0], g[1], 0]; }, g); for (let i = 0; i < 60; i++) { if (await ev(() => !!HEAD)) await p.keyboard.press('Escape'); if (!await ev(() => !!stOn('xp_paper'))) break; if (await step() === 'here') break; } } }
    else { for (let i = 0; i < 40; i++) { if (await ev(() => !!HEAD)) break; await ev(([id, w]) => { const e = T.who(stOn(id), w); window.GOAL = [e.x, e.y, 1]; }, [id, who]); await step(); }
      const n = await ev((l) => { const r = HEAD && HEAD.rows ? HEAD.rows()[0] : []; return r.findIndex(o => o.label.startsWith(l)); }, label); ok(n >= 0, `${t} 鍵盤沒開出選項 ${n}`); if (n >= 0) { await p.keyboard.press(String(n + 1)); await p.waitForTimeout(2500); } }
    ok(await ev((id) => !stOn(id) && ENDS.some(e => e.startsWith(id)), id), `${t} 真鍵盤沒走完 ${id} ` + await ev(() => JSON.stringify([P.x, P.y, ENDS, window.GOAL, (S.stir.ev[0] || { d: {} }).d.g, S.log.slice(-3).map(l => l.t || l.m || l)])));
  }
  ok(!errs.length, '主控台：' + [...new Set(errs)].slice(0, 5).join('\n'));
  console.log(fail.length ? 'stir3 FAIL\n' + fail.join('\n') : 'stir3 OK：五鎮四十件'); await b.close(); process.exit(fail.length ? 1 : 0);
})();
