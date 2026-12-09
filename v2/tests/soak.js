// V2-KE 長時間測試：
// 一、結構：S.plants 每張圖各一份（舊存檔歸灰窯原）、地上的東西三天被撿走、墳的上限、回合裡有人被拿掉不跳過下一個、地城 seen 的存法（舊格式讀得進來）
// 二、每步耗時：每張圖走 STEP 步（tryMove，含 UI.refresh），印平均毫秒與幾個常跑函式各花多少（只記錄，不當門檻）
// 三、玩到第 60 天、去過所有圖：存檔大小（門檻用位元組，不看機器快慢）
// STEP=300 改每張圖的步數；DAYS=60 改玩幾天
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
const STEP = +process.env.STEP || 300, DAYS = +process.env.DAYS || 60;
const MAX_SAVE = 400 * 1024;   // 第 60 天的存檔上限（V2-KE 量到：seen 改存法前約 128 KB、改後約 89 KB；留四倍多的空間）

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
  await p.evaluate(() => {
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
      __k.calm(); return mapId();
    };
    let r = 99; const rr = () => { r = (r * 1103515245 + 12345) & 0x7fffffff; return r / 0x7fffffff; };
    __k.walk = (n) => {
      let moved = 0;
      for (let i = 0; i < n; i++) {
        if (S.over || S.arrest || PANEL || HEAD) { __k.calm(); if (S.over || S.arrest) break; }
        const d = DIRS[(rr() * 4) | 0]; if (tryMove(d[0], d[1])) moved++;
      }
      return moved;
    };
  });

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
    gotoMap('wild', GATE_X, TOWN[3] + 1);
    return fail;
  });
  if (st.length) { console.log('FAIL 結構：' + st.join('；')); fails.push('結構'); } else console.log('結構 ok');

  /* ---------- 二、每步耗時（毫秒只記錄） ---------- */
  await p.evaluate(() => {
    const T = window.__T = {};
    const wrap = (name) => { const f0 = window[name]; if (typeof f0 !== 'function') return; window[name] = eval(name + ' = function () { const t = performance.now(); try { return f0.apply(this, arguments); } finally { T[name] = (T[name] || 0) + performance.now() - t; } }'); };
    for (const n of ['feelCheck', 'gdTick', 'trapSync', 'coachSync', 'stirTick', 'refreshHUD', 'drawMini', 'renderSkillBar', 'renderQuestHUD', 'save', 'passTime']) wrap(n);
  });
  const PH = ['town', 'wild', 'fuzhao', 'guandao', 'nanhuang', 'zhenxi', 'zhangze', 'xibei', 'guyao', 'jiku', 'tomb', 'rift', 'dynd'], per = {};
  for (const id of PH) {
    const r = await p.evaluate(([id, n]) => {
      const got = __k.go(id); for (const k in __T) __T[k] = 0;
      const t = performance.now(), m = __k.walk(n), ms = performance.now() - t, o = { got, moved: m, ms: +(ms / Math.max(1, m)).toFixed(3) };
      for (const k in __T) o[k] = +(__T[k] / Math.max(1, m)).toFixed(3);
      return o;
    }, [id, STEP]);
    per[id] = r;
    console.log(`每步 ${id.padEnd(8)} 在 ${String(r.got).padEnd(9)} 走 ${String(r.moved).padStart(3)} 步、平均 ${r.ms} ms｜` + Object.keys(r).filter(k => !['got', 'moved', 'ms'].includes(k) && r[k] > 0.005).map(k => `${k} ${r[k]}`).join('、'));
    if (!String(r.got).startsWith(id === 'town' ? 'wild' : id === 'guyao' ? 'guyao' : id)) { console.log(`FAIL 換不到 ${id}（${r.got}）`); fails.push('換圖 ' + id); }
    if (r.moved < STEP / 10) { console.log(`FAIL ${id} 幾乎走不動（${r.moved} 步）`); fails.push('走不動 ' + id); }
  }
  const avg = Object.values(per).reduce((a, r) => a + r.ms, 0) / PH.length;
  console.log(`每步平均（各圖平均）${avg.toFixed(3)} ms`);

  /* ---------- 三、玩到第 60 天、去過所有圖：存檔大小 ---------- */
  const big = await p.evaluate(async ([days, PH]) => {
    let i = 0;
    while (day() < days) {
      const id = PH[i++ % PH.length]; __k.go(id); __k.walk(40);
      __k.calm(); if (!outdoors()) gotoMap('wild', GATE_X, TOWN[3] + 1);
      P._away = 1; passTime(8 * 60, { safe: 1 }); P._away = 0; __k.calm();
      if (i % 5 === 0) await new Promise(r => setTimeout(r, 0));
    }
    const s = serialize(), by = {};
    for (const k in S) by[k] = (JSON.stringify(S[k], (kk, v) => kk[0] === '_' ? undefined : v) || '').length;
    const maps = {}; for (const m in S.maps) maps[m] = JSON.stringify(S.maps[m]).length;
    const seen = Object.values(S.maps).reduce((a, m) => a + (m.seen ? m.seen.length : 0), 0);
    return { day: day(), size: s.length, top: Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 8), maps, seen, visits: i };
  }, [DAYS, PH]);
  console.log(`第 ${big.day} 天（換了 ${big.visits} 次圖）存檔 ${(big.size / 1024).toFixed(1)} KB；地城 seen 共 ${(big.seen / 1024).toFixed(1)} KB`);
  console.log('  最大的幾樣：' + big.top.map(([k, v]) => `${k} ${(v / 1024).toFixed(1)}K`).join('、'));
  console.log('  各圖：' + Object.entries(big.maps).map(([k, v]) => `${k} ${(v / 1024).toFixed(1)}K`).join('、'));
  if (big.size > MAX_SAVE) { console.log(`FAIL 存檔 ${big.size} 超過 ${MAX_SAVE}`); fails.push('存檔大小'); }
  const back = await p.evaluate(() => { const s = serialize(); newGame(); return loadState(s) && day(); });
  if (back !== big.day) { console.log('FAIL 第 60 天的存檔讀不回來'); fails.push('讀檔'); }
  if (errs.length) { console.log('FAIL 頁面錯誤：\n' + errs.slice(0, 10).join('\n')); fails.push('errs'); }
  await b.close();
  console.log(fails.length ? `soak FAIL ${fails.join('、')}（${((Date.now() - t0) / 1000).toFixed(1)} 秒）` : `soak ok（${((Date.now() - t0) / 1000).toFixed(1)} 秒）`);
  process.exit(fails.length ? 1 : 0);
})();
