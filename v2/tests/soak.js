// V2-KE 長時間測試：
// 一、結構：S.plants 每張圖各一份（舊存檔歸灰窯原）、地上的東西三天被撿走、墳的上限、回合裡有人被拿掉不跳過下一個、地城 seen 的存法（舊格式讀得進來）
// 一之二（7L）、存檔：缺後來加的欄位的舊存檔逐一讀、讀到一半丟錯 S 換回原來那局、存不了檔說一次、掛鉤丟錯回合照走、壞掉的存檔另存一份
// 二、每步耗時：每張圖走 STEP 步（tryMove，含 UI.refresh），印平均毫秒與幾個常跑函式各花多少（只記錄，不當門檻）
// 三、玩到第 120 天（7L 從 60 天加長）、去過所有圖（含外區）、八種大事輪流經歷：存檔大小（門檻用位元組，不看機器快慢）、第 30 天後長兩倍的陣列、玩久了每步變慢
// STEP=300 改每張圖的步數（外區走三分之一）；DAYS=120 改玩幾天
// 7L：整支在忙碌的機器上要 20–30 分鐘，用 run_all 跑要給 TO=1800
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
const STEP = +process.env.STEP || 300, DAYS = +process.env.DAYS || 120;   // 7L：60 → 120 天
const MAX_SAVE = 400 * 1024;   // 存檔上限（7L 改玩到第 120 天，門檻不變）。原註：第 60 天的存檔上限（V2-KE 量到：seen 改存法前約 128 KB、改後約 89 KB；留四倍多的空間）

(async () => {
  const b = await chromium.launch(), t0 = Date.now(), fails = [];
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => {
    window.ACT_FAST = true;
    let s = 12345; Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  });
  const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + (e.stack || e.message)));
  p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()); });
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && P);

  // 共用：換到某張圖（直接 gotoMap 或進地城）、亂走 n 步
  const kit = () => {
    window.__k = {};
    __k.calm = () => { if (S.over) { closePanel(); revive(); } S.arrest = null; P.wanted = 0; if (P.law) P.law.case = null; if (PANEL && !PANEL.locked) closePanel(); if (PANEL) { PANEL = null; } headClose(); P.hp = maxHp(); P.sat = 100; P.fat = 0; if (!countItem('lantern')) addItem('lantern', 1); };
    __k.go = (id) => {
      __k.calm(); if (mapId() !== 'wild') gotoMap('wild', GATE_X, TOWN[3] + 1);
      const ex = (from, to) => exitGo(MAPS[from].exits.find(e => e.to === to));
      if (id === 'town') { P.x = GATE_X; P.y = TOWN[3] - 3; }
      else if (id === 'fuzhao' || id === 'guandao' || id === 'nanhuang') ex('wild', id);
      else if (id === 'zhenxi') { ex('wild', 'guandao'); __k.calm(); ex('guandao', 'zhenxi'); }
      else if (id === 'zhangze' || id === 'xibei') { ex('wild', 'guandao'); __k.calm(); ex('guandao', 'zhenxi'); __k.calm(); ex('zhenxi', id); }
      else if (id === 'guyao') dunEnter();
      else if (id === 'jiku') { ex('wild', 'fuzhao'); P.x = JK_OUTAT[0]; P.y = JK_OUTAT[1]; jkEnter(); }
      else if (id === 'tomb') { ex('wild', 'fuzhao'); tombEnter(1); }
      else if (id === 'rift') { ex('wild', 'nanhuang'); rkEnter(); }
      else if (id === 'dynd') { const s = dynSpawn('relic', {}); if (s) dyEnter(s); }
      else if (MAPS[id] && MAPS[id].out) {   // 外區（7L）：鎮的正中、出入口，或出口那格；站不住或四面被擋就往外找一格走得開的
        const M = MAPS[id], e = (M.exits || [])[0], at = M.town ? [(M.town.rect[0] + M.town.rect[2]) >> 1, (M.town.rect[1] + M.town.rect[3]) >> 1] : M.entry || (e ? [e.x, e.y] : [50, 50]);
        gotoMap(id, at[0], at[1]);
        const roomy = (x, y) => x > 1 && y > 1 && x < MW - 2 && y < MH - 2 && passable(x, y) && !entAt(x, y) && DIRS.filter(([dx, dy]) => passable(x + dx, y + dy)).length >= 3;
        if (!roomy(P.x, P.y)) for (let r = 1; r < 40; r++) { const c = []; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (roomy(at[0] + dx, at[1] + dy)) c.push([at[0] + dx, at[1] + dy]); if (c.length) { P.x = c[0][0]; P.y = c[0][1]; break; } }
      }
      __k.calm(); return mapId();
    };
    let r = 99; const rr = () => { r = (r * 1103515245 + 12345) & 0x7fffffff; return r / 0x7fffffff; };
    __k.walk = (n) => {
      let moved = 0;
      for (let i = 0; i < n; i++) {
        if (S.over || S.arrest || PANEL || HEAD) { __k.calm(); if (S.over || S.arrest) break; }
        const d = DIRS[(rr() * 4) | 0], t = performance.now(); if (tryMove(d[0], d[1])) moved++; __k.worst = Math.max(__k.worst || 0, performance.now() - t);
      }
      return moved;
    };
  };
  await p.evaluate(kit);

  /* ---------- 一、結構 ---------- */
  const st = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); };
    // S.plants 每張圖各一份
    const k = K(70, 50); S.plants[k] = S.t + 5000; gotoMap('fuzhao', 56, 1); ok(!(S.plants[k] > S.t), '腐骨沼同一格也算採過'); gotoMap('wild', GATE_X, TOWN[3] + 1); ok(S.plants[k] > S.t, '回灰窯原採過的不見了');
    // 舊存檔：只有一份 S.plants、人在別張圖 → 歸灰窯原
    gotoMap('fuzhao', 56, 1); const o = JSON.parse(serialize()); delete o.maps.wild.plants; o.plants = { [k]: S.t + 5000 }; delete o.player.law;
    ok(loadState(JSON.stringify(o)), '舊格式的存檔讀不進來'); ok(!(S.plants[k] > S.t) && S.maps.wild.plants[k] > S.t, '舊存檔的 S.plants 沒歸灰窯原');
    gotoMap('wild', GATE_X, TOWN[3] + 1); ok(S.plants[k] > S.t, '舊存檔回灰窯原採過的不見了');
    // 地上的東西：放滿三天被撿走、開局擺的不動
    const n0 = S.gitems.length; S.gitems.push({ x: 70, y: 52, id: 'wood', n: 1, z: -1 });
    for (let d = 0; d < 2; d++) { S.t += 1440; dawn(); } ok(S.gitems.length === n0 + 1, '丟下兩天就不見了');
    for (let d = 0; d < 2; d++) { S.t += 1440; dawn(); } ok(S.gitems.length === n0, '丟下四天還在 ' + (S.gitems.length - n0));
    ok(GITEM_INIT.filter(g => g.z === -1).every(g => S.gitems.some(i => i.x === g.x && i.y === g.y && i.id === g.id)), '開局擺在野外的東西也被撿走了');
    // 墳：沒立碑的最多 40 筆，立了碑的都留著
    const G = S.npc.graves, g0 = G.filter(g => g.x !== undefined).length; for (let i = 0; i < 60; i++) { G.push({ id: 'x' + i, n: '測', died: day() }); graveCap(G); }
    ok(G.filter(g => g.x === undefined).length === 40 && G.filter(g => g.x !== undefined).length === g0, '墳的上限不對');
    // 回合裡有人把自己拿掉：下一個人照樣動
    const a = mkNpc(NPCS[0]), c = mkNpc(NPCS[1]); a.id = 'soakA'; c.id = 'soakC'; let cTurn = 0; S.ents.push(a, c);
    const NT0 = npcTurn; npcTurn = (e) => { if (e === a) { S.ents.splice(S.ents.indexOf(e), 1); return; } if (e === c) { cTurn++; return; } return NT0(e); };
    passTime(2, { safe: 1 }); npcTurn = NT0; ok(cTurn === 1, '前一個人被拿掉，下一個人沒動到'); S.ents.splice(S.ents.indexOf(c), 1);
    // 地城 seen：新格式比較短、讀回來一樣；舊格式（一串 0/1）照讀
    dunEnter(); for (let i = 0; i < 30; i++) { const d = DIRS[i % 4]; tryMove(d[0], d[1]); } closePanel();
    const sv = S.seen, n1 = SEEN.reduce((a, v) => a + v, 0); ok(sv && sv.length < 2000, 'seen 還是存成一長串 ' + (sv && sv.length));
    dunArrive(); ok(SEEN.reduce((a, v) => a + v, 0) === n1 && n1 > 0, 'seen 讀回來不一樣');
    S.seen = Array.from(SEEN).join(''); dunArrive(); ok(SEEN.reduce((a, v) => a + v, 0) === n1, '舊格式的 seen 讀不進來');
    // 寬物件的每一格都找得回本體（鎮西鐘鼓樓 3×3、影壁 3×1 之前只有左下兩格算數）
    for (const m of ['wild', 'fuzhao', 'guandao', 'nanhuang', 'zhenxi', 'zhangze', 'xibei']) {
      gotoMap(m, 50, 50); const bad = [];
      for (let k = 0; k < MW * MH; k++) if (OB[k] === O.WIDE) { const r = wideRoot(k); if (r === k) continue;   /* 單獨一格的 O.WIDE＝只是擋路（牌樓的柱子） */ if (OB[r] === O.WIDE || Math.abs(r % MW - k % MW) > 3 || ((k / MW) | 0) - ((r / MW) | 0) > 0 || ((r / MW) | 0) - ((k / MW) | 0) > 3) bad.push(k % MW + ',' + ((k / MW) | 0)); }
      ok(!bad.length, m + ' 寬物件找不回本體：' + bad.slice(0, 5).join(' '));
    }
    gotoMap('zhenxi', 56, 33); ok(wideRoot(K(55, 32)) === K(53, 34) && OB[K(53, 34)] === O.ZX_DRUM, '鐘鼓樓的右上格找不回本體');
    // 黑水渡換潮（7L）：三種地表（滿潮、乾潮、其餘）各畫一次就留在快取，下一輪換潮不再整張重畫
    gotoMap('heishui', ...MAPS.heishui.entry); draw(performance.now());
    for (let i = 0; i < 12; i++) { S.t = (Math.floor(S.t / 120) + 1) * 120 - 2; P._away = 1; passTime(2, { safe: 1 }); P._away = 0; }
    ok(['h', 'm', 'l'].every(t => GCACHE.has(`heishui:${t}:${SEASON}`)), '黑水渡三種潮的地表沒有都留在快取 ' + [...GCACHE.keys()].join(' '));
    gotoMap('wild', GATE_X, TOWN[3] + 1);
    return fail;
  });
  if (st.length) { console.log('FAIL 結構：' + st.join('；')); fails.push('結構'); } else console.log('結構 ok');

  /* ---------- 一之二、存檔（7L）：舊存檔缺後來加的欄位、存不了檔、讀不進來時 S 不變 ---------- */
  const sv = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }, base = serialize(), o0 = JSON.parse(base);
    // 存檔格式 v3 一開始就有的欄位（newGame 的字面值、newChar）不會缺；後來各批加的，舊存檔都可能沒有：一次拿掉一個，讀進來走幾步、過天亮、開面板、換圖、存了再讀
    const coreS = ['v', 't', 'turn', 'uid', 'player', 'ents', 'doors', 'cont', 'plants', 'gitems', 'log', 'flags', 'stats', 'shops', 'over', 'arrest'];
    const coreP = ['id', 'name', 'x', 'y', 'hp', 'sat', 'gold', 'karma', 'wanted', 'inv', 'shadow', 'room', 'stance', 'fx', 'tres', ...Object.keys(newChar())];
    const cases = Object.keys(o0).filter(k => !coreS.includes(k)).map(k => ['S.' + k, (o) => delete o[k]])
      .concat(Object.keys(o0.player).filter(k => !coreP.includes(k)).map(k => ['P.' + k, (o) => delete o.player[k]]))
      .concat(Object.keys(o0.flags).map(k => ['S.flags.' + k, (o) => delete o.flags[k]]), [['S.nodeT', (o) => delete o.nodeT]]);   // 第 37 批第一波加的：S.flags.hbSeen（7D）、S.nodeT（7H 採集做到一半）
    const raf = window.requestAnimationFrame; window.requestAnimationFrame = () => 0;   // 畫面迴圈先停：拿掉欄位的那一局不要在下一格畫面丟錯算到別的頭上
    for (const [name, cut] of cases) {
      const o = JSON.parse(base); cut(o);
      try {
        if (!loadState(JSON.stringify(o))) { fail.push(`少 ${name} 讀不進來`); continue; }
        for (let i = 0; i < 8; i++) { __k.calm(); const d = DIRS[i % 4]; tryMove(d[0], d[1]); }
        S.t = Math.floor(S.t / 1440) * 1440 + 340; P._away = 1; passTime(40, { safe: 1 }); P._away = 0; __k.calm();
        for (const f of [invPanel, charPanel, mapPanel, () => helpPanel()]) { f(); closePanel(); }
        draw(performance.now()); gotoMap(mapId() === 'wild' ? 'fuzhao' : 'wild', 50, 50); __k.calm(); tryMove(1, 0); draw(performance.now());
        if (!loadState(serialize())) fail.push(`少 ${name} 存了再讀讀不進來`);
      } catch (e) { fail.push(`少 ${name} 丟出 ${String(e.stack || e).split('\n').slice(0, 2).join(' ')}`); }
    }
    loadState(base); window.requestAnimationFrame = raf; __k.calm();
    // 讀不進來（壞掉的字串、包著的系統丟錯）：回 false，S 還是原來那一局
    const S0 = S; ok(loadState('{"v":3,"player":{},"ents":[') === false && S === S0, '壞掉的存檔讓 S 變了');
    const t0 = S.t, cf = console.error; let said = 0; console.error = () => { said++; };   // 這一下的 console.error 是預期的
    const QF = questFix; questFix = () => { throw new Error('測試用'); };   // 讀到一半（mapLoad 之後）丟錯
    const bad = JSON.parse(base); bad.t += 999; ok(loadState(JSON.stringify(bad)) === false && S === S0 && S.t === t0 && P === S.player, '讀到一半丟錯，S 沒換回原來那一局');
    questFix = QF; console.error = cf; ok(said === 1, '讀檔丟錯沒印在主控台');
    // 存不了檔（空間滿了）：說一次、照常玩；存成功之後再滿才再說
    const set0 = Storage.prototype.setItem, n0 = S.log.length; Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); };
    const cw = console.warn; console.warn = () => {}; save(); save(); save(); Storage.prototype.setItem = set0;
    ok(S.log.slice(n0).filter(m => m.t.includes('存不了檔')).length === 1, '存不了檔沒說、或說了不只一次');
    save(); Storage.prototype.setItem = () => { throw new Error('full'); }; save(); Storage.prototype.setItem = set0; console.warn = cw;
    ok(S.log.slice(n0).filter(m => m.t.includes('存不了檔')).length === 2, '存成功之後又滿了沒再說');
    // 系統的掛鉤丟錯：這一步其他人照動、時間照走、回合照常
    const L0 = lawTick; let n = 0; lawTick = () => { n++; throw new Error('測試用'); }; console.error = () => {};
    const t1 = S.t; let okp; try { okp = passTime(6, { safe: 1 }); } catch (e) { okp = 'throw'; }
    lawTick = L0; console.error = cf; ok(okp === true && S.t === t1 + 6 && n === 3, `掛鉤丟錯讓回合停掉（${okp}、走了 ${S.t - t1} 分、叫了 ${n} 次）`);
    return { fail, n: cases.length };
  });
  if (sv.fail.length) { console.log('FAIL 存檔：' + sv.fail.join('；')); fails.push('存檔'); } else console.log(`存檔 ok（缺欄位的舊存檔 ${sv.n} 種都讀得進來）`);

  /* ---------- 二、每步耗時（毫秒只記錄） ---------- */
  await p.evaluate(() => {
    const T = window.__T = {};
    const wrap = (name) => { const f0 = window[name]; if (typeof f0 !== 'function') return; window[name] = eval(name + ' = function () { const t = performance.now(); try { return f0.apply(this, arguments); } finally { T[name] = (T[name] || 0) + performance.now() - t; } }'); };
    for (const n of ['feelCheck', 'gdTick', 'trapSync', 'coachSync', 'stirTick', 'refreshHUD', 'drawMini', 'renderSkillBar', 'renderQuestHUD', 'save', 'passTime']) wrap(n);
  });
  const PH = ['town', 'wild', 'fuzhao', 'guandao', 'nanhuang', 'zhenxi', 'zhangze', 'xibei', 'guyao', 'jiku', 'tomb', 'rift', 'dynd'], per = {};
  const OUTER = await p.evaluate(() => Object.keys(MAPS).filter(k => MAPS[k].out && !['wild', 'fuzhao', 'guandao', 'nanhuang', 'zhenxi', 'zhangze', 'xibei', 'front'].includes(k)));   // 外區（7L）
  for (const id of PH.concat(OUTER)) {
    const r = await p.evaluate(([id, n]) => {
      const got = __k.go(id); for (const k in __T) __T[k] = 0; __k.worst = 0;
      const t = performance.now(), m = __k.walk(n), ms = performance.now() - t, o = { got, moved: m, ms: +(ms / Math.max(1, m)).toFixed(3), worst: +__k.worst.toFixed(1) };
      for (const k in __T) o[k] = +(__T[k] / Math.max(1, m)).toFixed(3);
      return o;
    }, [id, OUTER.includes(id) ? Math.ceil(STEP / 3) : STEP]);   // 外區每張走三分之一（整支 soak 在忙碌機器上已經近半小時）
    per[id] = r;
    console.log(`每步 ${id.padEnd(8)} 在 ${String(r.got).padEnd(9)} 走 ${String(r.moved).padStart(3)} 步、平均 ${r.ms} ms、最慢 ${r.worst} ms｜` + Object.keys(r).filter(k => !['got', 'moved', 'ms', 'worst'].includes(k) && r[k] > 0.005).map(k => `${k} ${r[k]}`).join('、'));
    if (!String(r.got).startsWith(id === 'town' ? 'wild' : id === 'guyao' ? 'guyao' : id)) { console.log(`FAIL 換不到 ${id}（${r.got}）`); fails.push('換圖 ' + id); }
    if (r.moved < (OUTER.includes(id) ? STEP / 3 : STEP) / 10) { console.log(`FAIL ${id} 幾乎走不動（${r.moved} 步）`); fails.push('走不動 ' + id); }
  }
  const avg = Object.values(per).reduce((a, r) => a + r.ms, 0) / Object.keys(per).length;
  console.log(`每步平均（各圖平均）${avg.toFixed(3)} ms`);

  /* ---------- 三、玩到第 DAYS 天、去過所有圖（7L：加外區、八種大事輪流起、按 F）：存檔大小、哪些陣列一直長、走路有沒有變慢 ---------- */
  // 這一輪開頭的樣子，最後拿來比快慢
  const young = await p.evaluate(() => serialize());
  const big = await p.evaluate(async ([days, PH]) => {
    let i = 0; const EV = [['drought', 'huiyao'], ['feud', 'huiyao'], ['flood', 'huiyao'], ['king', 'huiyao'], ['plague', 'huiyao'], ['rotate', 'zhenxi'], ['snow', 'huiyao'], ['tide', 'duyin']]; let ev = 0;
    const grow = {}, snap = (tag) => { const walk = (o, path, dep) => { if (!o || typeof o !== 'object' || dep > 3) return; const n = Array.isArray(o) ? o.length : Object.keys(o).length; if (n >= 20) (grow[path] || (grow[path] = {}))[tag] = n; for (const k in o) if (k[0] !== '_' && o[k] && typeof o[k] === 'object' && !(o[k] instanceof Uint8Array)) walk(o[k], path + '.' + (/^\d+$/.test(k) ? '#' : k), dep + 1); }; walk(S, 'S', 0); (grow['@map'] || (grow['@map'] = {}))[tag] = mapId(); };
    const per = [], sizes = {};
    while (day() < days) {
      const id = PH[i++ % PH.length]; __k.go(id);
      const t0 = performance.now(), m = __k.walk(40); per.push((performance.now() - t0) / Math.max(1, m));
      if (i % 3 === 0) { __k.calm(); try { interactKey(); } catch (e) { console.error('interactKey ' + (e.stack || e)); } __k.calm(); }   // 按 F：撞到什麼做什麼
      __k.calm(); if (!outdoors()) gotoMap('wild', GATE_X, TOWN[3] + 1);
      if (!evtNow()) { const [k, t] = EV[ev++ % EV.length]; evtStart(k, t); }   // 一件結束就起下一件，八種都經歷
      P._away = 1; passTime(8 * 60, { safe: 1 }); P._away = 0; __k.calm();
      for (const d of [30, 60, 90, 120]) if (day() >= d && !sizes[d]) { sizes[d] = serialize().length; snap(d); }
      if (i % 5 === 0) await new Promise(r => setTimeout(r, 0));
    }
    snap('end');
    const q = Math.max(3, (per.length / 5) | 0), avg = (a) => a.reduce((x, v) => x + v, 0) / a.length;
    // S.ents 是「眼前這張圖」的人：兩次取樣不在同一張圖（黑水渡 21 人、灰窯 78 人）就不比；各圖存著的人照查
    const sameMap = grow['@map'][30] === grow['@map'].end;
    const growing = Object.entries(grow).filter(([k, v]) => k !== '@map' && (k !== 'S.ents' || sameMap) && v[30] && v.end > v[30] * 2 && v.end >= 50).map(([k, v]) => `${k} ${v[30]}→${v.end}`);
    const evs = (S.evt.hist || []).map(h => h.key);
    const s = serialize(), by = {};
    for (const k in S) by[k] = (JSON.stringify(S[k], (kk, v) => kk[0] === '_' ? undefined : v) || '').length;
    const maps = {}; for (const m in S.maps) maps[m] = JSON.stringify(S.maps[m], (kk, v) => kk[0] === '_' ? undefined : v).length;
    const seen = Object.values(S.maps).reduce((a, m) => a + (m.seen ? m.seen.length : 0), 0);
    return { day: day(), size: s.length, top: Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 8), maps, seen, visits: i, sizes, growing, evs, early: avg(per.slice(0, q)), late: avg(per.slice(-q)), worst: Math.max(...per) };
  }, [DAYS, PH.concat(OUTER)]);
  console.log(`第 ${big.day} 天（換了 ${big.visits} 次圖）存檔 ${(big.size / 1024).toFixed(1)} KB；地城 seen 共 ${(big.seen / 1024).toFixed(1)} KB`);
  console.log('  存檔大小：' + Object.entries(big.sizes).map(([d, n]) => `第 ${d} 天 ${(n / 1024).toFixed(1)}K`).join('、'));
  console.log(`  走路每步：前五分之一 ${big.early.toFixed(2)} ms、後五分之一 ${big.late.toFixed(2)} ms、最慢的一次 ${big.worst.toFixed(1)} ms（只記錄）；經歷過的大事 ${[...new Set(big.evs)].join('、')}`);
  console.log('  第 30 天到最後長了兩倍以上的（50 筆以上）：' + (big.growing.join('、') || '沒有'));
  if (big.growing.length) { console.log('FAIL 有陣列一直長'); fails.push('一直長'); }
  const missEv = ['drought', 'feud', 'flood', 'king', 'plague', 'rotate', 'snow', 'tide'].filter(k => !big.evs.includes(k));
  if (big.day >= 100 && missEv.length) { console.log('FAIL 沒經歷到的大事：' + missEv.join('、')); fails.push('大事'); }
  console.log('  最大的幾樣：' + big.top.map(([k, v]) => `${k} ${(v / 1024).toFixed(1)}K`).join('、'));
  console.log('  各圖：' + Object.entries(big.maps).map(([k, v]) => `${k} ${(v / 1024).toFixed(1)}K`).join('、'));
  if (big.size > MAX_SAVE) { console.log(`FAIL 存檔 ${big.size} 超過 ${MAX_SAVE}`); fails.push('存檔大小'); }
  const back = await p.evaluate(() => { const s = serialize(); newGame(); return loadState(s) && day(); });
  // 玩久了有沒有變慢（9D）：另開一頁讀這一輪開頭的存檔，跟玩到現在的這一頁在同幾張圖上輪流走同樣多步，比主執行緒真的用掉的 CPU（不是牆上時間）。
  // 兩頁交錯著量，機器忙就一起忙；每輪算一個比值取中位數。最後故意在每步塞 4 倍的活再量一次，確定這個檢查真的抓得到
  const p2 = await b.newPage({ viewport: { width: 1280, height: 800 } }), SLOW = 2.5;
  await p2.addInitScript(() => { window.ACT_FAST = true; });
  await p2.goto(url, { timeout: 120000 }); await p2.waitForFunction(() => typeof S !== 'undefined' && S && P, null, { timeout: 120000 }); await p2.evaluate(kit);
  if (!await p2.evaluate((s) => loadState(s), young)) { console.log('FAIL 開頭的存檔讀不進來'); fails.push('變慢'); }
  const meter = async (pg) => {
    // 畫面迴圈停著、換圖不重畫地面（一張好幾秒），只算走路
    await pg.evaluate(() => { window.requestAnimationFrame = () => 0; mapRedraw = () => {}; });
    const c = await pg.context().newCDPSession(pg); await c.send('Performance.enable', { timeDomain: 'threadTicks' });
    const cpu = async () => (await c.send('Performance.getMetrics')).metrics.find(m => m.name === 'TaskDuration').value * 1000;
    const walk = async () => {
      let ms = 0, n = 0;
      for (const id of ['town', 'fuzhao', 'zhenxi', 'xibei']) { await pg.evaluate((id) => { __k.go(id); }, id); const a = await cpu(); n += await pg.evaluate(() => __k.walk(40)); ms += await cpu() - a; }
      return ms / Math.max(1, n);
    };
    walk.cpu = cpu; return walk;
  };
  const mOld = await meter(p), mNew = await meter(p2), med = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1];
  const ratio = async (n) => { const r = [], ms = []; for (let i = 0; i < n; i++) { const y = await mNew(), o = await mOld(); r.push(o / y); ms.push([y, o]); } return [med(r), med(ms.map(x => x[0])), med(ms.map(x => x[1]))]; };
  // 先暖身，不算
  await ratio(1);
  const sl = await ratio(7); console.log(`  玩久了的每步：開頭 ${sl[1].toFixed(2)} ms、第 ${big.day} 天 ${sl[2].toFixed(2)} ms（CPU），${sl[0].toFixed(2)} 倍`);
  if (!(sl[0] < SLOW)) { console.log(`FAIL 玩久了每步變慢 ${SLOW} 倍以上`); fails.push('變慢'); }
  const c0 = await mOld.cpu(); await p.evaluate(() => { for (let i = 0; i < 50; i++) serialize(); });
  // 存一次檔用多少 CPU：拿它當「多出來的活」
  const each = (await mOld.cpu() - c0) / 50;
  await p.evaluate((n) => { const f0 = tryMove; tryMove = function () { for (let i = 0; i < n; i++) serialize(); return f0.apply(this, arguments); }; }, Math.ceil(sl[1] * 4 / Math.max(.01, each)));
  const sl2 = await ratio(3); if (!(sl2[0] >= SLOW)) { console.log(`FAIL 故意變慢了還是沒抓到（${sl2[0].toFixed(2)} 倍）`); fails.push('變慢檢查'); }
  await p2.close();
  // 讀不進來的存檔（7L）：重新整理後開新局，但原檔另存一份、訊息列說清楚
  await p.evaluate(() => { save = () => {}; localStorage.setItem(SAVE_KEY, '{"v":3,壞掉'); });
  errs.length = 0; await p.reload(); await p.waitForFunction(() => typeof S !== 'undefined' && S && P);
  const bad = await p.evaluate(() => ({ kept: localStorage.getItem(SAVE_KEY + '.bad'), said: S.log.some(m => m.t.includes('存檔讀不進來')), day: day() }));
  if (bad.kept !== '{"v":3,壞掉' || !bad.said || bad.day !== 1) { console.log('FAIL 讀不進來的存檔：' + JSON.stringify(bad)); fails.push('壞存檔'); }
  errs.splice(0, errs.length, ...errs.filter(e => !e.includes('讀檔失敗')));   // 開機讀壞檔印的那一行是預期的
  if (back !== big.day) { console.log('FAIL 最後一天的存檔讀不回來'); fails.push('讀檔'); }
  if (errs.length) { console.log('FAIL 頁面錯誤：\n' + errs.slice(0, 10).join('\n')); fails.push('errs'); }
  await b.close();
  console.log(fails.length ? `soak FAIL ${fails.join('、')}（${((Date.now() - t0) / 1000).toFixed(1)} 秒）` : `soak ok（${((Date.now() - t0) / 1000).toFixed(1)} 秒）`);
  process.exit(fails.length ? 1 : 0);
})();
