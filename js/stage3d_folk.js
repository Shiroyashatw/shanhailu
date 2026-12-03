/* 《山海錄》DEV-ART3-e 立體場景：鎮民作息接上場景（只在 ?art=3 的城鎮；須在 js/ui_local3d.js 之後、js/ui_local3d_hit.js 之前載入）。
 * ・有名字的人：誰在街上一律照 js/ui.js sceneStreet 畫出來的 .fig（規則），這裡只演「怎麼到位」。時間往前跳、同一個鎮重畫時，
 *   比較上一刻與這一刻街上的人：進了某棟的演「走到那棟門口、進門消失」（沒有點擊框）；出來的演「從門裡出來、走到站位」（點擊框跟著走）；
 *   離鎮／進鎮的從牌樓走。一次最多演 MAXA 個、整段 1–2 秒、不擋操作；fx=0、選單「趕路演出：不演」直接到位。去哪棟查 FOLK[區].home，沒寫的店家回自己那棟、其餘出牌樓。
 * ・站著的人：在委託板、井邊的面朝那個東西；兩個站得近的面對面、頭上輪流冒話泡；其餘偶爾換個朝向。
 * ・路人（js/ui.js walkersHtml 決定有哪些、幾個；這裡只管在立體場景裡怎麼走）：每人一個小行程——從牌樓或畫面邊緣進來 → 去幾個點停一下
 *   （有門的進店、過一會從同一個門出來）→ 離開；再換一個行程。巡邏繞街不進店、孩子在鎮心空地跑，兩者一直在畫面上。
 *   同時在畫面上的人數 ≤ walkCap×時辰（busy）×天候（D.WX.CROWD）；進了店、還沒進鎮的不算。行程照世界時間的毫秒推，換行程時才配置。
 * ・門：有人進出時門洞亮一下（白天是暗的門內、夜裡透出暖光＋門前地上一小片光）、門簾掀一下；平常不畫（不加動態光）。
 * ・別的鎮：在 FOLK 填一筆（路網 nodes／edges、出入口 exits、門 doors、停留點 stops、各類路人去哪 kinds、孩子的空地 kid、巡邏的圈 patrol、home、face、busy）。 */
'use strict';

(function () {
  const L3 = window.SHL_LOCAL3D, X = L3 && L3._x, SD = window.SHL_STAGE3D_DATA, S3 = window.SHL_STAGE3D;
  if (!X || !SD || !S3) return;
  const ART = SD.art, D = () => window.SHL_DATA, TRIP = () => window.SHL_TRIP;
  const MAXA = 3;   // 一次最多演幾個人進出（多了畫面亂）

  // ================== 灰窯鎮的行程表 ==================
  const FOLK = SD.FOLK = Object.assign(SD.FOLK || {}, {   // DEV-ART3-f：別的地方的表（js/stage3d_duyin.js）先掛上來，這裡併進去
    huiyao: {
      // 路網：街上的點 [x, z]；邊照街走、不穿房子
      nodes: {
        w: [-16, -3.4], wq: [-11.4, -3.4], mk: [-7.4, -3.5], lw: [-5.6, -3.4], bdn: [-2.6, -3.4], c: [0, -3.3], in: [7.2, -3.5], eq: [11.4, -3.4], e: [16, -3.4],
        pnw: [-3.3, -1.5], pne: [3.3, -1.5], psw: [-3.5, 1.9], pse: [3.5, 1.9], ps: [0, 3.5],
        lw2: [-5.6, 1.9], sh: [-6.6, 2.5], lw3: [-5.6, 4.0], lw4: [-5.6, 6.5], ap: [-6.6, 6.5], lt: [-3.6, 6.5],
        s: [0, 6.0], g: [0, 7.9], out: [0, 11.8], el: [3.6, 3.6], esm: [6.8, 3.6],
      },
      edges: [['w', 'wq'], ['wq', 'mk'], ['mk', 'lw'], ['lw', 'bdn'], ['bdn', 'c'], ['c', 'in'], ['in', 'eq'], ['eq', 'e'],
        ['c', 'pnw'], ['c', 'pne'], ['lw', 'pnw'], ['pnw', 'psw'], ['pne', 'pse'], ['psw', 'ps'], ['pse', 'ps'], ['ps', 's'], ['s', 'g'], ['g', 'out'],
        ['psw', 'lw2'], ['lw', 'lw2'], ['lw2', 'sh'], ['lw2', 'lw3'], ['lw3', 'lw4'], ['lw4', 'ap'], ['lw4', 'lt'], ['lt', 's'], ['pse', 'el'], ['ps', 'el'], ['el', 'esm']],
      exits: ['w', 'e', 'out', 'out'],   // 路人從這幾個點進出（牌樓多一份）
      gate: 'out',                       // 有名字的人離鎮、進鎮走這裡
      // 門：人消失／出現的那一點、接到路網的哪一點
      doors: { hy_market: { at: [-7.4, -4.85], node: 'mk' }, hy_board: { at: [0, -4.5], node: 'c' }, hy_inn: { at: [7.2, -4.75], node: 'in' }, hy_shrine: { at: [-7.2, 1.25], node: 'sh' },
        hy_smith: { at: [6.8, 2.05], node: 'esm' }, hy_apoth: { at: [-7.6, 6.05], node: 'ap' }, hy_leather: { at: [-4.1, 6.05], node: 'lt' }, out: { at: [0, 11.8], node: 'g' } },
      // 停留點：at＝站哪、node＝從路網哪一點過去、face＝面朝什麼、door＝進哪一棟、chat＝旁邊有人就聊
      stops: {
        stall: { at: [-8.3, -3.95], node: 'mk', face: [-8.3, -4.9] }, mk_in: { at: [-6.9, -4.0], node: 'mk', door: 'hy_market' },
        board: { at: [-2.5, -3.75], node: 'bdn', face: [-3.1, -4.6] }, yamen_in: { at: [0.6, -3.9], node: 'c', door: 'hy_board' },
        inn_in: { at: [6.8, -4.0], node: 'in', door: 'hy_inn' },
        well_a: { at: [-1.0, 1.05], node: 'psw', face: [0, 0.3], chat: 1 }, well_b: { at: [1.0, 1.05], node: 'pse', face: [0, 0.3], chat: 1 },
        shrine: { at: [-7.9, 2.45], node: 'sh', face: [-8.0, 1.5] },
        smith_in: { at: [6.4, 2.7], node: 'esm', door: 'hy_smith' }, rack: { at: [5.0, 3.0], node: 'el', face: [4.9, 2.2], chat: 1 },
        apoth_in: { at: [-7.2, 6.5], node: 'ap', door: 'hy_apoth' }, leather_in: { at: [-4.1, 6.5], node: 'lt', door: 'hy_leather' },
        hides: { at: [-2.4, 5.85], node: 'lt', face: [-2.4, 5.0] },
      },
      // 各類路人：去哪幾個點（n＝這一趟去幾個）、停多久（毫秒）、腳程
      kinds: {
        trader: { stops: ['stall', 'mk_in', 'inn_in', 'inn_in', 'yamen_in'], n: [2, 3], wait: [2500, 5000] },            // 行商：市集、客棧
        porter: { stops: ['smith_in', 'rack', 'leather_in', 'hides', 'mk_in'], n: [2, 3], wait: [2000, 4000], pace: 1.1 }, // 挑夫：送料到鐵鋪、皮匠
        shopper: { stops: ['stall', 'mk_in', 'apoth_in', 'well_a', 'well_b', 'board', 'hides'], n: [2, 4], wait: [2500, 6000] },
        elder: { stops: ['shrine', 'shrine', 'well_a', 'well_b', 'board'], n: [1, 2], wait: [4000, 8000], pace: 0.7 },
        errand: { stops: ['well_a', 'well_b', 'hides', 'stall', 'board'], n: [2, 3], wait: [1500, 3000], pace: 1.5 },   // 跑腿的孩子（不是可點的那個）
      },
      byFig: { fig_man: ['trader', 'porter'], fig_woman: ['shopper'], fig_elder: ['elder'], fig_child: ['errand'] },
      kid: { at: [0, 0.6], r: [3.4, 2.2], well: 1.2 },   // 可點的孩子在鎮心空地（橢圓）裡跑，避開井
      patrol: { loop: ['c', 'pne', 'pse', 'ps', 's', 'g', 's', 'ps', 'psw', 'pnw', 'lw', 'mk', 'lw', 'bdn', 'c', 'in', 'c'], stops: { g: [0, 12], in: [7.2, -6], mk: [-7.4, -6] } },
      // 有名字的人不在街上時在哪：棟的 id 或 'out'（出牌樓）。沒寫的：開店的回自己那棟，其餘出牌樓
      home: { np_miner: 'out' },
      face: { board: [-3.1, -4.6], well: [0, 0.3] },   // 站在這一組站位的人面朝什麼
      busy: { night: 0.34, dusk: 0.85, day: 1, dawn: [5, 0.34, 8, 1] },   // 同時在畫面上的路人：walkCap × 這個（清晨照鐘點慢慢多起來）
    },
  });

  // ================== 路網：最短路（Floyd，造景時算一次） ==================
  const NET = {};
  function net(a) {
    if (NET[a]) return NET[a];
    const F = FOLK[a], ids = Object.keys(F.nodes), n = ids.length, ix = {}, P = ids.map((k) => F.nodes[k]);
    ids.forEach((k, i) => (ix[k] = i));
    const d = new Float64Array(n * n).fill(1e9), nx = new Int16Array(n * n).fill(-1);
    for (let i = 0; i < n; i++) { d[i * n + i] = 0; nx[i * n + i] = i; }
    F.edges.forEach(([p, q]) => { const i = ix[p], j = ix[q], L = Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]); d[i * n + j] = d[j * n + i] = L; nx[i * n + j] = j; nx[j * n + i] = i; });
    for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (d[i * n + k] + d[k * n + j] < d[i * n + j]) { d[i * n + j] = d[i * n + k] + d[k * n + j]; nx[i * n + j] = nx[i * n + k]; }
    return (NET[a] = { F, ids, ix, P, n, nx });
  }
  function near(N, p) { let b = 0, bd = 1e9; N.P.forEach((q, i) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < bd) { bd = d; b = i; } }); return b; }
  // 從 p0（接在路網 i0）走到 p1（接在 j0）：點列與累計長度。jit＝路網上的點各人錯開一點（不擠成一條線），頭尾照原點
  function path(N, p0, i0, j0, p1, jit) {
    const pts = [p0], push = (q) => { const l = pts[pts.length - 1]; if (Math.hypot(l[0] - q[0], l[1] - q[1]) > 0.05) pts.push(q); }, J = (i) => (jit ? [N.P[i][0] + jit[0], N.P[i][1] + jit[1]] : N.P[i]);
    let i = i0; push(J(i)); for (let k = 0; i !== j0 && k < N.n; k++) { i = N.nx[i * N.n + j0]; if (i < 0) break; push(J(i)); }
    push(p1);
    const cum = [0]; for (let k = 1; k < pts.length; k++) cum.push(cum[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
    return { pts, cum, len: cum[cum.length - 1] };
  }
  const seg = (a, b) => ({ pts: [a, b], cum: [0, Math.hypot(b[0] - a[0], b[1] - a[1])], len: Math.hypot(b[0] - a[0], b[1] - a[1]) });
  function along(P, d, o) {   // 結果寫進 o＝[x, z, dx, dz]（不配置）
    const p = P.pts, c = P.cum; let i = 1;
    while (i < p.length - 1 && c[i] < d) i++;
    const a = p[i - 1], b = p[i], s = c[i] - c[i - 1], f = s > 0 ? Math.min(1, Math.max(0, (d - c[i - 1]) / s)) : 1;
    o[0] = a[0] + (b[0] - a[0]) * f; o[1] = a[1] + (b[1] - a[1]) * f; o[2] = b[0] - a[0]; o[3] = b[1] - a[1]; return o;
  }
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
  const has = (W) => !!(W && FOLK[W.a] && W.A === SD.AREA[W.a]);

  // ================== 路人的行程 ==================
  // 一段：k＝off（還沒進鎮／已離開）、walk、stop、in（在店裡）；t0、t1＝這一圈裡的毫秒
  function plan(W, st) {
    const N = net(W.a), F = N.F, r = ART.rng(st.seed * 977 + st.c * 131 + 7), legs = [];
    let t = 0;
    const add = (k, dur, o) => { legs.push(Object.assign({ k, t0: t, t1: t + dur }, o)); t += dur; };
    const walk = (P, sp) => { if (P.len > 0.02) add('walk', P.len / sp * 1000, { P }); };
    const rr = (a) => a[0] + r() * (a[1] - a[0]);
    if (st.kind === 'kid') {
      const K = F.kid; let p = st.last;
      for (let i = 0; i < 6; i++) {
        let q = null;
        for (let k = 0; k < 12 && !q; k++) { const an = r() * 6.283, rd = Math.sqrt(r()); const c = [K.at[0] + Math.cos(an) * K.r[0] * rd, K.at[1] + Math.sin(an) * K.r[1] * rd]; if (!W.A.well || Math.hypot(c[0] - W.A.well.x, c[1] - W.A.well.z) > K.well) q = c; }
        q = q || [K.at[0], K.at[1] + K.r[1]]; if (p) walk(seg(p, q), st.sp * 2.2); add('stop', 500 + r() * 1800, { at: q }); p = q;
      }
      st.last = p;
    } else if (st.kind === 'patrol') {
      // layout80（ring：方案 C 環線）：每圈都從同一點起（舊寫法 i＝seed＋c 每圈往前挪一格＝圈頭瞬移一段）；停留秒數照 JSON；兩人的亂數同一串（只看第幾圈）→ 每圈一樣長，半圈的相位差不會漂掉
      const L = F.patrol.loop, ring = !!F.patrol.ring, i = ring ? 0 : (st.seed + st.c) % (L.length - 1), rp = ring ? ART.rng(st.c * 131 + 7) : r;   // 圈的頭尾是同一點
      for (let k = 0; k < L.length - 1; k++) {
        const a = N.ix[L[(i + k) % (L.length - 1)]], b = N.ix[L[(i + k + 1) % (L.length - 1)]];
        walk(seg(N.P[a], N.P[b]), st.sp);
        const f = F.patrol.stops[N.ids[b]], dw = ring && F.patrol.dwell && F.patrol.dwell[N.ids[b]];
        if (f) add('stop', dw ? dw[0] + (dw.length > 1 ? rp() * (dw[1] - dw[0]) : 0) : 1500 + r() * 1500, { face: f, at: N.P[b] });
      }
    } else {
      const K = F.kinds[st.kind], ex = F.exits, from = N.ix[ex[Math.floor(r() * ex.length)]], to = N.ix[ex[Math.floor(r() * ex.length)]], sp = st.sp * (K.pace || 1);
      add('off', 800 + r() * 2700, { at: N.P[from] });
      const pool = K.stops.slice(), n = K.n[0] + Math.floor(r() * (K.n[1] - K.n[0] + 1)), go = [];
      while (go.length < n && pool.length) { const s = pool.splice(Math.floor(r() * pool.length), 1)[0]; if (!go.includes(s)) go.push(s); }
      let p = N.P[from], i = from; const jit = [(r() - 0.5) * 0.8, (r() - 0.5) * 0.5];
      go.forEach((id) => {
        const S = F.stops[id], j = N.ix[S.node];
        walk(path(N, p, i, j, S.at, jit), sp);
        if (S.door) { const d = F.doors[S.door]; add('stop', 600 + r() * 900, { face: d.at, at: S.at }); walk(seg(S.at, d.at), sp); add('in', 3500 + r() * 5000, { at: d.at, door: S.door }); walk(seg(d.at, S.at), sp); }
        else add('stop', rr(K.wait), { face: S.face, chat: S.chat, at: S.at });
        p = S.at; i = j;
      });
      walk(path(N, p, i, to, N.P[to], jit), sp);
      add('off', 10, { at: N.P[to] });
    }
    st.legs = legs; st.T = t; st.li = 0;
  }
  const hidden = (L) => L.k === 'off' || L.k === 'in';
  let K0 = 0, KA = 0, KS = 1;   // 測試用的快轉：時鐘＝K0 + (now − KA)×KS
  let WS = 1;   // v2 大關②（?art=3e，js/stage3d_e3_v2.js）：世界倍率（暫停＝0、右鍵選單慢動作 0.2／0.5）；換倍率時重設起點，位置不跳
  const clock = () => (S3.fx ? K0 + (performance.now() - KA) * KS * WS : 0);
  // 進出門的演出、門洞亮光用的世界時間（現實 ms×WS；WS 一直是 1 時＝performance.now()，3e 關閉時畫面不變）
  let T0 = 0, TA = 0; const wnow = (t) => T0 + ((t === undefined ? performance.now() : t) - TA) * WS;
  const worldScale = (s) => { if (s === WS) return; const now = performance.now(); K0 = clock(); KA = now; T0 = wnow(); TA = now; WS = s; };
  function capOf(W) {
    const F = FOLK[W.a], b = F.busy, md = W.mood || ['day', 'clear', 10];
    if (F.still && F.still(W)) return 0;   // DEV-ART3-l：出事時街上沒有路人（渡陰關的獸潮）
    let k = b[md[0]]; if (Array.isArray(k)) k = k[1] + (k[3] - k[1]) * Math.max(0, Math.min(1, (md[2] - k[0]) / (k[2] - k[0])));
    const wx = (D().WX && D().WX.CROWD) || {}, m = wx[md[1]];
    return Math.round((W.A.walkCap || 6) * (k === undefined ? 1 : k) * (m === undefined ? 1 : m));
  }
  // 這一刻在哪：推進到 ms，結果寫進 st.q；回傳這一段
  function evalW(W, st, ms) {
    let tl = ms - st.t0;
    if (tl > st.T * 4) { st.t0 = ms - (tl % st.T); tl = ms - st.t0; }
    while (tl >= st.T) { st.t0 += st.T; st.c++; plan(W, st); tl = ms - st.t0; }
    if (tl < 0) tl = 0;
    let L = st.legs[st.li];
    if (!L || tl < L.t0) { st.li = 0; L = st.legs[0]; }
    while (tl >= L.t1 && st.li < st.legs.length - 1) L = st.legs[++st.li];
    if (L.k === 'walk') along(L.P, (tl - L.t0) / (L.t1 - L.t0) * L.P.len, st.q);
    else if (L.at) { st.q[0] = L.at[0]; st.q[1] = L.at[1]; }
    return L;
  }
  // 要出來（進鎮、出店）時畫面上已經滿了：留在原處（店裡、鎮外）等
  function hold(W, st, ms) {
    let i = st.li; while (i > 0 && !hidden(st.legs[i])) i--;
    const L = st.legs[i]; st.li = i; st.t0 = ms - (hidden(L) ? L.t1 - 1 : 0);
    return evalW(W, st, ms);
  }
  // 路人（js/ui.js 的 .walker）：配立牌、建行程（狀態照「種類＋路線＋起點」記在場景上，重畫不會跳）
  function walkersOn(W, el) {
    const box = el.querySelector('.walkers'), ws = box ? Array.from(box.querySelectorAll('.walker')) : [];
    if (!has(W)) { ws.forEach((e) => (e.style.display = 'none')); W.walkers.forEach((m) => (m.visible = false)); return; }
    if (box && box._fk) return;
    if (box) box._fk = 1;
    const fk = W.fkw || (W.fkw = { st: new Map(), on: 0 }), F = FOLK[W.a], ms = clock();
    while (W.walkers.length < ws.length) W.walkers.push(X.newFig(W));
    W.walkers.forEach((m, i) => { if (i >= ws.length) m.visible = false; });
    let res = 0;
    ws.forEach((e, i) => {
      const m = W.walkers[i], ic = e.querySelector('.px'), mm = ic && /ic-(fig_\w+)/.exec(ic.className), fig = mm ? mm[1] : 'fig_man';
      const key = e.className + '|' + e.getAttribute('data-r') + '|' + e.getAttribute('data-ph') + '|' + fig;
      let st = fk.st.get(key);
      if (!st) {
        const seed = hash(key), kind = e.classList.contains('patrol') ? 'patrol' : e.classList.contains('kid') ? 'kid' : (F.byFig[fig] || ['shopper'])[seed % (F.byFig[fig] || ['shopper']).length];
        st = { kind, seed, c: 0, sp: (+e.getAttribute('data-sp') || 18) / 24, q: [0, 0, 0, 1], vis: false, anon: kind !== 'patrol' && kind !== 'kid', mate: null };
        if (X.sun && W.A.cam.ortho) st.sp = kind === 'patrol' ? X.sun.CFG.SPEED.patrol : X.sun.CFG.SPEED.walker / ((F.kinds[kind] && F.kinds[kind].pace) || 1);   // v2 前置 2：路人 0.75、巡邏 0.92 格／秒（抵掉各種類的 pace）
        plan(W, st);
        // 起點：fx=0 站在第一個停留點；時辰剛跳過（fresh）走在去第一站的路上（看得出往店門走）；其餘散在這一圈的任一處
        const ph = +e.getAttribute('data-ph') || 0, first = st.legs.findIndex((L) => L.k === 'stop'), w0 = st.legs.findIndex((L) => L.k === 'walk'), L0 = st.legs[w0];
        st.t0 = ms - (!S3.fx ? (first >= 0 ? st.legs[first].t0 + 400 : 0) : fk.fresh && st.anon && L0 ? L0.t0 + (0.3 + 0.6 * ph) * (L0.t1 - L0.t0) : ph * st.T);
        if (kind === 'patrol' && F.patrol.ring && S3.fx) { const ps = ws.filter((q) => q.classList.contains('patrol')); st.t0 = ms - ps.indexOf(e) / ps.length * st.T; st.ring = 1; }   // layout80：巡邏員照第幾個錯開（2 人＝相差半圈；不用 key 雜湊）
        fk.st.set(key, st);
      }
      if (!st.anon) res++;
      m.userData.v = e.classList.contains('patrol') ? 'soldier' : (F.kindV && F.kindV[st.kind]) || SD.FIGV[fig] || 'man';   // kindV：DEV-ART3-f 軍鎮裡有的路人是兵
      if (m.userData.fk !== st) { m.userData.fk = st; m.userData.push = null; } e._w3 = m; e._fk = st; m.visible = false; e.style.display = 'none'; st.vis = false;
    });
    fk.on = 0; fk.res = res; fk.cap = capOf(W); fk.els = ws; fk.fresh = false;
    ws.forEach((e) => walker(e, true));
    idle(W, ms);
  }
  // 每幀（js/ui.js walkLoop）：路人挪到這一刻的位置；回傳點擊框的 transform
  function walker(el, quiet) {
    const C = X.cur(), st = el && el._fk, m = el && el._w3;
    if (!C || !st || !m || !C.W.fkw) return 'translate(-999px,-999px)';
    const W = C.W, fk = W.fkw, ms = clock();
    let L = evalW(W, st, ms);
    if (!st.vis && !hidden(L) && st.anon && fk.on >= Math.max(0, fk.cap - fk.res)) L = hold(W, st, ms);
    const vis = !hidden(L), was = st.vis, mp = m.material.map, px = m.position.x, pz = m.position.z;
    if (vis !== st.vis) {
      st.vis = vis; if (st.anon) fk.on += vis ? 1 : -1;
      el.style.display = vis ? '' : 'none'; m.visible = vis;
      const dr = L.k === 'in' ? L.door : st.li > 0 && st.legs[st.li - 1].k === 'in' ? st.legs[st.li - 1].door : null;
      if (dr && !quiet) door(W, dr);
      if (dr && !quiet && L.k === 'in') stats.into++;
      if (dr && !quiet && L.k !== 'in') stats.outof++;
    }
    if (st.leg !== L) { if (L.k === 'stop' && st.leg && !quiet) stats.stop++; st.leg = L; }
    const q = st.q, o = m.userData.push || [0, 0];   // push：主角推開的偏移（js/stage3d_e3_move.js shove）
    if (vis) {
      m.position.set(q[0] + o[0], 0, q[1] + o[1]);
      const f = L.k === 'stop' ? st.mate || L.face : null;
      const dir = L.k === 'walk' ? X.dirOf(q[2], q[3]) : f ? X.dirOf(f[0] - q[0], f[1] - q[1]) : 0;
      if (X.sun && W.A.cam.ortho) X.sun.walkFrame(W, m, st, L, ms, dir);   // v2 前置 2：路人照 TA 圖集、相位由走過的距離推進、畫面外不更新
      else X.setFig(m, dir, L.k === 'walk' ? (Math.floor(ms / 260) % 2 ? 1 : 2) : 0, W.phase === 'night', m.userData.v);
    }
    if (vis !== was || vis && (m.material.map !== mp || m.position.x !== px || m.position.z !== pz)) X.touch();   // 沒動就不重畫（fx=0 只畫靜態一幀）
    const r = X.hitOf(X.figRectAt(W, q[0] + o[0], q[1] + o[1]));
    if (el.style) { el.style.width = Math.round(r.w) + 'px'; el.style.height = Math.round(r.h) + 'px'; }
    return 'translate(' + Math.round(r.x) + 'px,' + Math.round(r.y) + 'px)';
  }
  const stats = { stop: 0, into: 0, outof: 0, acts: 0 };

  // ================== 有名字的人 ==================
  const homeOf = (F, id) => { const h = F.home[id]; if (h) return h; const BS = D().BUILDINGS, b = Object.keys(BS).find((k) => BS[k].npc === id && F.doors[k]); return b || F.gate; };
  function ghostFig(W) {
    const P = W.fkFigs || (W.fkFigs = []);
    let m = P.find((q) => !q.visible);
    if (!m) { m = X.newFig(W); m.castShadow = false; m.userData.o3ov = 1; P.push(m); }   // o3ov：不算進房子的加亮
    return m;
  }
  // js/ui_local3d.js seat() 算好站位後呼叫：ids＝街上的人（照 DOM 順序）、at＝站位、els＝[DOM, 立牌]。時間往前跳了就排進出的演出
  function seat(W, S, ids, at, els, groups) {
    if (!has(W)) return;
    const F = FOLK[W.a], N = net(W.a), key = S.loc + '|' + S.t + '|' + ids.join();
    W.fkEl = new Map(); ids.forEach((id, i) => { if (at[i]) W.fkEl.set(id, { e: els[i][0], m: els[i][1], at: at[i], g: groups[i], v: els[i][1].userData.v }); });
    if (W.fkKey === key) { idle(W, clock()); return; }
    const prev = W.fkPrev, pos = {}; ids.forEach((id, i) => { if (at[i]) pos[id] = at[i]; });
    W.fkKey = key; W.fkPrev = { loc: S.loc, t: S.t, pos };
    if (!prev || prev.loc !== S.loc || S.t <= prev.t) { idle(W, clock()); return; }
    if (W.fkw) { W.fkw.st.forEach((v, k) => { if (!v.ring) W.fkw.st.delete(k); }); W.fkw.on = 0; W.fkw.fresh = true; }   // 過了幾個時辰：街上換一批路人（剛進鎮、往第一站走）；layout80 環線巡邏照走、不重來（不瞬移）
    (W.fkActs || []).forEach((a) => a.m && a.k === 'in' && (a.m.visible = false));
    W.fkActs = [];
    if (S3.fx && (!TRIP() || TRIP().mode() !== 'off')) {
      const now = wnow(), go = (id, k, p, v) => {
        if (W.fkActs.length >= MAXA) return;
        const h = homeOf(F, id), d = F.doors[h] || F.doors[F.gate], j = N.ix[d.node], i = near(N, p);
        const P = k === 'in' ? path(N, p, i, j, d.at) : path(N, d.at, j, i, p);
        W.fkActs.push({ id, k, P, t0: now, dur: Math.min(2000, Math.max(1000, P.len / 4 * 1000)), door: h, v, q: [0, 0, 0, 1], m: k === 'in' ? ghostFig(W) : null });
      };
      ids.forEach((id) => { if (pos[id] && !prev.pos[id]) go(id, 'out', pos[id]); });
      Object.keys(prev.pos).forEach((id) => { if (!pos[id]) { const np = D().NPCS[id]; go(id, 'in', prev.pos[id], SD.FIGV[np && np.fig] || 'man'); } });
      W.fkActs.forEach((a) => { stats.acts++; if (a.k === 'out') door(W, a.door); else { a.m.visible = true; X.setFig(a.m, 0, 0, false, a.v); } });
      step(performance.now());
    }
    idle(W, clock());
  }
  // 正在演出來的人：這一刻的位置（js/ui_local3d.js seat 擺立牌時問）
  function posOf(W, id, p) { const a = (W.fkActs || []).find((x) => x.id === id && x.k === 'out' && !x.done); return a ? a.cur || a.P.pts[0] : p; }

  // ================== 每幀：進出的演出、門、站著的人 ==================
  function step(now0) {
    const C = X.cur(); if (!C || !has(C.W)) return false;
    const W = C.W, now = wnow(now0); let moved = false;
    (W.fkActs || []).forEach((a) => {
      if (a.done) return;
      const u = Math.min(1, (now - a.t0) / a.dur), q = along(a.P, u * a.P.len, a.q), E = a.k === 'out' && W.fkEl && W.fkEl.get(a.id);
      const m = a.k === 'in' ? a.m : E && E.m; moved = true;
      a.cur = q;
      if (u >= 1) {
        a.done = true;
        if (a.k === 'in') { m.visible = false; m.position.y = -50; door(W, a.door); }
        else if (E) { m.position.set(E.at[0], 0, E.at[1]); X.setFig(m, 0, 0, false, E.v); place(W, E.e, E.at); }
        return;
      }
      if (!m) return;
      m.position.set(q[0], 0, q[1]); X.setFig(m, X.dirOf(q[2], q[3]), Math.floor(now / 150) % 2 ? 1 : 2, false, a.k === 'in' ? a.v : E.v);
      if (E) place(W, E.e, q);
    });
    Object.keys(W.fkDoors || {}).forEach((id) => {
      const d = W.fkDoors[id]; if (d.t < 0) return;
      const u = (now - d.t) / 1500; moved = true;
      if (u >= 1) { d.t = -1; d.glow.visible = d.cur.visible = d.spill.visible = false; return; }
      const s = Math.min(1, Math.sin(Math.PI * u) * 1.5), night = W.phase === 'night';
      d.glow.visible = d.cur.visible = true; d.spill.visible = night;
      d.glow.material.color.setHex(night ? 0xffc878 : 0x160e0a); d.glow.material.opacity = s * (night ? 1 : 0.75);
      d.spill.material.opacity = s; d.cur.rotation.x = -Math.sin(Math.PI * Math.min(1, u * 1.6)) * 1.1;   // 門簾先掀起再落下；門內的光留久一點
    });
    if (!W.fkIdle || now0 - W.fkIdle > 150) { if (idle(W, clock())) moved = true; W.fkIdle = now0; }
    return moved;
  }
  function place(W, e, p) { const h = X.hitOf(X.figRectAt(W, p[0], p[1])); X.box(e, h.x, h.y, h.w, h.h); }
  // 站著的人：面朝東西、兩兩說話（話泡）、偶爾換朝向；路人在可以聊天的點停下時找旁邊的人
  function idle(W, ms) {
    if (!W.fkEl) return false;
    const F = FOLK[W.a], busy = new Set((W.fkActs || []).filter((a) => !a.done && a.k === 'out').map((a) => a.id)), stand = [];
    W.fkEl.forEach((E, id) => { if (!busy.has(id) && E.m.visible) stand.push([E.at[0], E.at[1], E, id]); });
    (W.fkw ? W.fkw.els || [] : []).forEach((e) => { const st = e._fk; if (st && st.vis && st.leg && st.leg.k === 'stop') stand.push([st.q[0], st.q[1], null, st]); });
    const mate = new Map(), talk = [];
    for (let i = 0; i < stand.length; i++) for (let j = i + 1; j < stand.length; j++) {
      const a = stand[i], b = stand[j]; if (mate.has(a[3]) || mate.has(b[3])) continue;
      const ca = a[2] || a[3].leg.chat, cb = b[2] || b[3].leg.chat;   // 有名字的人都會聊；路人只在井邊、架子旁這種點聊
      if (!ca || !cb || Math.hypot(a[0] - b[0], a[1] - b[1]) > 2.3) continue;
      mate.set(a[3], b); mate.set(b[3], a); talk.push([a, b]);
    }
    stand.forEach((s) => {
      const o = mate.get(s[3]);
      if (!s[2]) { s[3].mate = o ? [o[0], o[1]] : null; return; }
      const E = s[2], f = o ? [o[0], o[1]] : F.face[E.g];
      let dir = f ? X.dirOf(f[0] - s[0], f[1] - s[1]) : 0;
      if (!f && S3.fx) { const h = hash(s[3] + ':' + Math.floor((ms + hash(s[3]) % 4000) / 4000)) % 7; dir = [0, 0, 0, 1, 2, 0, 3][h]; }
      X.setFig(E.m, dir, 0, false, E.v);
    });
    // 話泡：每對一個，輪流講、講一陣停一下
    const B = W.fkBub || (W.fkBub = []), tl = W.A.cam.pitch * Math.PI / 180, top = X.FH + 0.18, yw = W.A.cam.yaw || 0, cy = Math.cos(yw), sy = Math.sin(yw), bz = -top * Math.sin(tl);
    let n = 0;
    talk.forEach(([a, b], k) => {
      const sp = Math.floor((ms + k * 700) / 1900) % 2 ? b : a, on = !S3.fx || Math.floor((ms + k * 700) / 950) % 4 !== 3;
      if (!on) return;
      let m = B[n]; if (!m) { m = bubble(W); B.push(m); }
      m.visible = true; m.position.set(sp[0] + 0.3 * cy + bz * sy, top * Math.cos(tl), sp[1] - 0.3 * sy + bz * cy); n++;
    });
    let ch = n !== W.fkBn; W.fkBn = n;
    for (let i = n; i < B.length; i++) { if (B[i].visible) ch = true; B[i].visible = false; }
    return ch || talk.length > 0;
  }
  let BUBT = null;
  function bubble(W) {
    const T = X.T();
    if (!BUBT) {   // 12×9 格：白底圓角、三個點、左下一個小尾巴（不寫字）
      const c = ART.cnv(12, 9), g = c.getContext('2d'); g.fillStyle = '#2a2018'; g.fillRect(1, 0, 10, 7); g.fillRect(0, 1, 12, 5); g.fillRect(2, 7, 2, 1); g.fillRect(2, 8, 1, 1);
      g.fillStyle = '#f4ecd8'; g.fillRect(2, 1, 8, 5); g.fillRect(1, 2, 10, 3); g.fillRect(3, 6, 1, 1);
      g.fillStyle = '#4a3a2a'; [3, 5, 7].forEach((x) => g.fillRect(x + 0.5, 3, 1, 1));
      BUBT = X.tx(c);
    }
    const B = X.sun && W.A.cam.ortho && (W.bubI || (W.bubI = bubBatch(W, T)));   // v2 前置 2（?art=3e）：說話泡泡一批（人多幾個都是 1 個 draw call）
    const m = B ? new T.Mesh(B.im.geometry, B.im.material) : new T.Mesh(new T.PlaneGeometry(0.8, 0.6), new T.MeshBasicMaterial({ map: BUBT, transparent: true, alphaTest: 0.5, depthWrite: false }));
    m.rotation.x = -W.A.cam.pitch * Math.PI / 180; X.face(m, W.A.cam.yaw); m.renderOrder = 6; m.castShadow = m.receiveShadow = false; m.visible = false; W.scene.add(m);
    if (B) { m.layers.disableAll(); B.list.push(m); }
    return m;
  }
  function bubBatch(W, T) {
    const im = new T.InstancedMesh(new T.PlaneGeometry(0.8, 0.6), new T.MeshBasicMaterial({ map: BUBT, transparent: true, alphaTest: 0.5, depthWrite: false }), 64);
    im.count = 0; im.renderOrder = 6; im.frustumCulled = false; im.castShadow = im.receiveShadow = false; im.userData.o3ov = 1; W.scene.add(im);
    const B = { im, list: [] }; (W.inst || (W.inst = [])).push(B); return B;
  }

  // ================== 門：有人進出時門洞亮一下、門簾掀一下 ==================
  function door(W, id) { const d = W.fkDoors && W.fkDoors[id]; if (d && S3.fx) { d.t = wnow(); X.touch(); } }
  X.onBuild.push((W) => {
    if (!has(W)) return;
    const T = X.T(), F = FOLK[W.a], A = W.A, tall = W.St.tall || 1;
    W.fkDoors = {};
    let cloth = null;
    Object.keys(F.doors).forEach((id) => {
      const B = A.blds[id]; if (!B) return;
      const q = ART.openings(Object.assign({}, B, { h: B.h * tall }), 'front').find((o) => o.k === 'door'); if (!q) return;
      const hk = W.htK || 1, x = B.x + q.x, y0 = ((B.base || 0) + q.y) * hk, z = B.z + B.d / 2 - 0.02, w = Math.min(q.w, 1.4) * 0.9, h = q.h * 0.94 * hk;   // htK：B1 房子加高（?art=3e 正交）
      const gm = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: 0x160e0a, transparent: true, opacity: 0, depthWrite: false }));
      gm.position.set(x, y0 + h / 2, z); gm.renderOrder = 2;
      if (!cloth) { const c = ART.cnv(8, 8), g = c.getContext('2d'); g.fillStyle = '#2e3e5c'; g.fillRect(0, 0, 8, 8); g.fillStyle = '#26324a'; [1, 4, 7].forEach((k) => g.fillRect(k, 0, 1, 8)); g.fillStyle = '#d8cdb5'; g.fillRect(3, 3, 2, 2); cloth = X.tx(c); }
      const cg = new T.PlaneGeometry(w, h * 0.55); cg.translate(0, -h * 0.275, 0);
      const cm = new T.Mesh(cg, new T.MeshBasicMaterial({ map: cloth, transparent: true, alphaTest: 0.5, side: T.DoubleSide }));
      cm.position.set(x, y0 + h, z + 0.06);
      const sp = new T.Mesh(new T.PlaneGeometry(2.6, 1.6), new T.MeshBasicMaterial({ map: X.tx(ART.dotTex('#ffb060', true)), color: 0xffb060, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false }));
      sp.rotation.x = -Math.PI / 2; sp.position.set(x, 0.03, z + 0.55); sp.renderOrder = 1;
      [gm, cm, sp].forEach((m) => { m.visible = false; m.castShadow = m.receiveShadow = false; W.scene.add(m); });
      W.fkDoors[id] = { glow: gm, cur: cm, spill: sp, t: -1 };
    });
  });

  X.folk = { walkersOn, walker, seat, posOf, step, has, worldScale, clock };
  // 測試用（SHL_FOLK.state()：路人每人一列、上限、進出的演出；speed(k)：路人的時鐘快轉 k 倍）
  window.SHL_FOLK = {
    data: FOLK, stats,
    state() {
      const C = X.cur(); if (!C || !has(C.W)) return null;
      const W = C.W, fk = W.fkw || { els: [] };
      return {
        cap: fk.cap, res: fk.res, on: fk.on,
        walkers: (fk.els || []).map((e) => { const st = e._fk; return st && { kind: st.kind, leg: st.leg ? st.leg.k : null, vis: st.vis, x: Math.round(st.q[0] * 100) / 100, z: Math.round(st.q[1] * 100) / 100, shown: e.style.display !== 'none', door: st.leg && st.leg.door || null, nx: (st.legs[st.li + 1] || {}).k || null, first: st.legs.findIndex((L) => L.k === 'walk') === st.li, ph: st.ring ? (((wnow() - st.t0) % st.T) + st.T) % st.T / st.T : null }; }).filter(Boolean),   // ph：layout80 環線巡邏在這一圈的第幾成（測試看半圈錯開）
        acts: (W.fkActs || []).map((a) => ({ id: a.id, k: a.k, door: a.door, done: !!a.done, u: Math.round(Math.min(1, (wnow() - a.t0) / a.dur) * 1000) / 1000, x: a.cur ? Math.round(a.cur[0] * 100) / 100 : null, z: a.cur ? Math.round(a.cur[1] * 100) / 100 : null, from: a.P.pts[0], to: a.P.pts[a.P.pts.length - 1], vis: a.k === 'in' ? !!(a.m && a.m.visible) : true })),
        doors: Object.keys(W.fkDoors || {}).filter((k) => W.fkDoors[k].t >= 0), doorT: Object.keys(W.fkDoors || {}).filter((k) => W.fkDoors[k].t >= 0).map((k) => Math.round(wnow() - W.fkDoors[k].t)),
        bubbles: (W.fkBub || []).filter((m) => m.visible).length,
      };
    },
    speed(k) { const now = performance.now(); K0 = clock(); KA = now; KS = k || 1; },
    worldScale: () => WS,
  };
})();
