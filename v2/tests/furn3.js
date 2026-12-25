// V2-9S 美術補件：重畫的每種每鎮有圖、六鎮兩兩不同、樣子夠多；寶箱十一種、關與開過與掛鎖不同、鎮上跟地城照規則挑、開過就變；相鄰兩攤布色一定不同（六鎮各 40 天，一半擺滿）；名牌不蓋低招牌；新擺的長椅不擋路、有人坐。用法：node v2/tests/furn3.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = [];
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; window.STIR_OFF = true; });
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../index.html')); await p.waitForFunction(() => typeof S !== 'undefined' && S && P);
  const r = await p.evaluate(() => {
    const fail = [], out = {}, ck = (c, t) => { if (!c) fail.push(t); }, url = (c) => c.toDataURL(), TW = YN_TOWNS.slice(1), hook = (o) => { variantOf(o, 1, 1, -1); variantOf(o, 1, 1, -1); return YN_X[o]; };
    window.requestIdleCallback = () => 0;
    // 0. 每張圖的寶箱用哪一種（要先進過才排得出來的地城跳過，記在 skip）
    out.box = {}; out.skip = []; for (const m in MAPS) { try { mapArrays(m); } catch (e) { out.skip.push(m); continue; } CUR_MAP = m; for (let k = 0; k < MW * MH; k++) if (OB[k] === O.CHEST) { const g = ysBoxKind(k); (out.box[g] = out.box[g] || {})[m] = 1; ck(YS_BOX[g], m + ' 沒有這種箱子 ' + g); } }
    newGame(); closePanel(); headClose(); S.tut = null;
    // 1. 重畫的：每鎮每個樣子都有圖、同一鎮裡不重複、六鎮沒有一張相同（珍玩、魚貨兩種架是 9K 整件畫的，不分鎮）
    const NEW = { ZX_COFFIN: 3, WOODPILE: 3, FIREWOOD: 3, XB_WOODPILE: 3, S3_WOODPILE: 3, ZX_CENSER: 3, ZD_CENSER: 3, HM_SCREEN: 2, ZB_ARMOR: 3, ARMOR: 3, ZB_GRAIN: 3, ZX_BELLOWS: 3, ZN2_COPPER: 3, JL_PAIL: 2, OLAMP: 4, GLAMP: 2, COUNTER: 4, SHELF: 3, ZX_MEDCAB: 3, FURNACE: 6 };
    for (const n in NEW) { const X = hook(O[n]), seen = new Map(); ck(X && X.s === OBJSPR[O[n]], n + ' 沒接上'); if (!X) continue; TW.forEach((t, j) => { const own = new Set(); for (let i = 0; i < X.M; i++) { const f = OBJSPR[O[n]].v[(j + 1) * X.M + i], u = f && f[0] && url(f[0]); ck(u, `${n} ${t} ${i} 沒圖`); ck(!seen.has(u) || seen.get(u) === t || /^(zhen|yu)\d/.test(((YK_LIST[O[n]] || [])[i - X.n0] || [])[0]), `${n} ${t} 跟 ${seen.get(u)} 同一張`); seen.set(u, t); own.add(u); } ck(own.size >= NEW[n], `${n} ${t} 只有 ${own.size} 個樣子`); }); }
    // 2. 寶箱：十一種兩兩不同，三個狀態不同；圖一樣大
    { const X = hook(O.CHEST), v = OBJSPR[O.CHEST].v; for (let t = 1; t < 7; t++) { const L = new Set(); for (let i = 2; i < X.M; i++) { const c = v[t * X.M + i][0]; ck(c.width === 16 && c.height === 15, '寶箱大小變了'); L.add(url(c)); } ck(L.size >= YS_BK.length * 3 - 1, `${TW[t - 1]} 的寶箱只有 ${L.size} 張不同`); } ck(YS_BK.length >= 6, '寶箱種類不夠'); }
    for (const g of YS_BK) ck(out.box[g], g + ' 沒有地方用'); for (const g in out.box) out.box[g] = Object.keys(out.box[g]).length;
    // 開過就變：上鎖、開鎖、開過
    gotoMap('tomb1', 5, 5); { const k = [...OB.keys()].find(k => OB[k] === O.CHEST && S.cont[k]), st = () => { const i = variantOf(O.CHEST, k % MW, k / MW | 0, k) % YN_X[O.CHEST].M; return (i - 2) % 3; }; const c = S.cont[k]; ck(YS_BK[(variantOf(O.CHEST, 1, 1, k) % YN_X[O.CHEST].M - 2) / 3 | 0] === 'shi', '墓裡不是石函'); delete c.op; c.lock = 2; ck(st() === 2, '上鎖的沒掛鎖'); c.lock = 0; if (c.items.length) ck(st() === 0, '沒開過的不是關著'); UI.container(k); ck(st() === 1, '開過的沒打開 ' + st()); closePanel(); }
    // 3. 相鄰兩攤（隔一兩格）不同色
    const adj = (a, c) => Math.abs(a[1] - c[1]) <= 2 && Math.abs(a[0] - c[0]) <= 4 || Math.abs(a[0] - c[0]) <= 2 && Math.abs(a[1] - c[1]) <= 4, P0 = xamPlan, t0 = S.t; out.adj = {};
    for (const m of TW) { mapArrays(m); CUR_MAP = m; const T = { id: MAPS[m].town.id, market: MAPS[m].town.market }; let n = 0, bad = 0; for (let d = 0; d < 40; d++) { S.t = t0 + d * 1440; xamPlan = d % 2 ? (id, mm) => P0(id, mm).map((v, i) => v || XAM_TYPES[(i * 5 + d) % 16] + '1') : P0; yiMark(T); const L = T.market.slots.map(s => [s, YI_SLOT.get(K(s[0], s[1]))]).filter(q => q[1]); L.forEach((a, i) => L.slice(0, i).forEach(c => { if (!adj(a[0], c[0])) return; n++; if (a[1].c === c[1].c) bad++; })); } out.adj[m] = bad + '/' + n; ck(!bad, `${m} 相鄰攤位同色 ${bad}/${n}`); } xamPlan = P0; S.t = t0;
    // 4. 長椅：在、靠著人站的點、拿掉它四周走得到的格子一樣多（只少它自己那一格）；不壓到任何人的作息點、床、攤位、門
    const flood = (k0) => { const Q = [k0], V = new Set(Q); while (Q.length) { const k = Q.pop(), x = k % MW, y = k / MW | 0; for (const [dx, dy] of DIRS) { const q = K(x + dx, y + dy); if (inb(x + dx, y + dy) && !V.has(q) && (passable(x + dx, y + dy) || DOORS[q])) { V.add(q); Q.push(q); } } } return V.size; }; out.seat = 0;
    for (const m of TW) { mapArrays(m); CUR_MAP = m; const pts = new Set(), k0 = K(...MAPS[m].town.market.spots[0]); for (const id in DEF) { const d = DEF[id]; for (const s of d.sched || []) pts.add(K(s[1], s[2])); if (d.bed) pts.add(K(d.bed[0], d.bed[1])); }
      ck(YS_SEAT[m].length <= 4, m + ' 擺太多'); for (const [x, y] of YS_SEAT[m]) { const k = K(x, y); out.seat++; ck(OB[k] === O.BENCH, `${m} ${x},${y} 沒擺上`); const M0 = MAPS[m].town.market; ck(!M0.spots.some(([a, c]) => a === x && c === y) && !M0.slots.some(([a, c]) => x >= a - 1 && x <= a + 2 && Math.abs(y - c) <= 1), `${m} ${x},${y} 佔到市集的格`); const who = Object.values(DEF).some(d => (d.sched || []).some(s => Math.abs(s[1] - x) + Math.abs(s[2] - y) === 1)); ck(who, `${m} ${x},${y} 旁邊沒有人的點`);
        const on = S.ents.filter(e => DEF[e.def] && DEF[e.def].sched && DEF[e.def].sched.some(s => s[1] === x && s[2] === y)); ck(!on.length, `${m} ${x},${y} 壓到 ${on.map(e => e.def)}`); const a = flood(k0); OB[k] = 0; const c = flood(k0); OB[k] = O.BENCH; ck(c - a <= 1, `${m} ${x},${y} 擋住 ${c - a} 格`); } }
    // 5. 名牌不蓋低招牌：六鎮站到每一攤前面與每個有幌子的門口
    { SHL_TIME._force({ wx: 'clear' }); let keep = []; const T0 = seeTags; seeTags = function () { keep = TAG_KEEP.map(r => r.map(n => n * zoom)); return T0.apply(this, arguments); }; out.tag = 0;
      for (const m of TW) { const T = MAPS[m].town, pts = T.market.slots.map(s => [s[0], s[1] + 1]); gotoMap(m, ...pts[0]); S.t = 11 * 1440 + 600; if (twOf(T.id)) twOf(T.id).P = 78; npcSync(); S.xam.p[T.id] = { v: 78, d: day() }; delete S.xam.lv[T.id]; npcSync(); for (const k in DOORS) if (OB[k] === O.DOOR && !DOORS[k].inner && ykSignOf(DOORS[k].b)) pts.push([k % MW, (k / MW | 0) + 2]);
        for (const [x, y] of pts) { P.x = x; P.y = y; draw(performance.now() + 1e5); out.tag += TAG_SHOWN.length; ck(TAG_KEEP.length === 0, '招牌框沒清'); for (const a of TAG_RECTS) for (const q of keep) { const w = Math.min(a[0] + a[2], q[0] + q[2]) - Math.max(a[0], q[0]), h = Math.min(a[1] + a[3], q[1] + q[3]) - Math.max(a[1], q[1]); ck(!(w > 0 && h > 0 && w * h > q[2] * q[3] * .1), `${m} ${x},${y} 名牌蓋到招牌`); } } }
      seeTags = T0; ck(out.tag > 200, '沒量到名牌 ' + out.tag); }
    // 6. 屏風的圖示跟著鎮；青丘的假箱子跟真的一樣
    { const L = new Set(); for (const m of TW) { mapArrays(m); CUR_MAP = m; L.add(hmIconURL(O.HM_SCREEN)); } ck(L.size === 6, '屏風圖示沒跟著鎮換 ' + L.size); mapArrays('nsatz1'); CUR_MAP = 'nsatz1'; variantOf(O.CHEST, 1, 1, -1); variantOf(O.NSA_FCHEST, 1, 1, 5); const X = YN_X[O.CHEST]; ck(url(OBJSPR[O.NSA_FCHEST].v[0][0]) === url(OBJSPR[O.CHEST].v[Math.max(0, YN_TOWNS.indexOf(ynKit(CUR_MAP))) * X.M + 2 + YS_BK.indexOf('gong') * 3][0]), '假箱子跟真的不一樣'); }
    return { fail, out };
  }).catch(e => ({ fail: ['evaluate ' + e.message], out: {} }));
  const fail = r.fail.concat(errs); console.log(JSON.stringify(r.out)); console.log(fail.length ? 'FAIL ' + JSON.stringify([...new Set(fail)].slice(0, 40), null, 1) : 'furn3 ok'); await b.close(); process.exit(fail.length ? 1 : 0);
})();
