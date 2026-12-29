// 第 42 批 2B 遠行狀與遠行榜（第 43 批 3A 起併進委託榜：同一個面板、手上的張數跟委託共用、畫面上叫「委託」）：每種樣板在每座合用的地城生成、辦成、交得了；每塊榜走得到、不擋路；換日換狀；同時 2 張；過期；存讀檔；
// 每塊榜的每一種狀照單補齊買得齊；最後實走一段（真的按鍵：灰窯鎮衙的榜看、接，走到古窯窯口下去，撿回上一隊的記路牌，走回來交）。
// 用法：node v2/tests/yuanxing.js [截圖資料夾]
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const KEY = { '0,-1': 'ArrowUp', '0,1': 'ArrowDown', '-1,0': 'ArrowLeft', '1,0': 'ArrowRight' };
// 下一步往哪走：避開人的 BFS（照 play.js）
const nextStep = ([x, y, on]) => {
  const d = Math.abs(P.x - x) + Math.abs(P.y - y); if (on ? d === 0 : d <= 1) return { done: 1 };
  if (PANEL || HEAD) return { panel: 1 };
  const prev = new Int32Array(MW * MH).fill(-2), s = K(P.x, P.y), q = [s]; prev[s] = -1;
  for (let h = 0; h < q.length; h++) { const c = q[h], cx = c % MW, cy = (c / MW) | 0;
    for (const dd of DIRS) { const nx = cx + dd[0], ny = cy + dd[1]; if (!inb(nx, ny)) continue; const nk = K(nx, ny); if (prev[nk] !== -2) continue;
      if (nx === x && ny === y) { let k = c; if (k === s) return { dx: nx - P.x, dy: ny - P.y, last: 1 }; while (prev[k] !== s) k = prev[k]; return { dx: k % MW - P.x, dy: ((k / MW) | 0) - P.y }; }
      if (!passable(nx, ny) || entAt(nx, ny) || pwAt(nx, ny) || (OB[nk] && !outdoors())) continue; prev[nk] = c; q.push(nk); } }   // 地城裡繞開陷阱、擺設；流浪的貓狗不在 S.ents 裡，撞上去只會開選項、走不過去
  return { nopath: 1 };
};
(async () => {
  const SHOT = process.argv[2] || '/tmp/yuanxing_shots'; fs.mkdirSync(SHOT, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  const errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForFunction(() => typeof newGame === 'function' && typeof yxOffers === 'function' && S && P);
  const ev = (f, a) => p.evaluate(f, a);
  const fresh = () => ev(() => { newGame(); closePanel(); headClose(); SHL_TIME.weatherHere = () => 'clear'; S.t = 1440 * 4 + 600; P.hp = maxHp(); UI.refresh(); });

  try {
  if (!process.env.YX_WALK) {
  // 一、每塊榜：擺在圖上、走得到、不擋路（從進圖點走得到的格子只少了榜那一格）、離門與城門三格以上
  await fresh();
  const pos = await ev(() => {
    const out = [];
    for (const bid in YX_B) { const B = YX_B[bid]; if (B.x == null) continue; const m = MAPS[B.m]; gotoMap(B.m, m.entry[0], m.entry[1]);
      const pass = (x, y) => inb(x, y) && (OB[K(x, y)] === O.DOOR || passable(x, y));
      const bfs = () => { const seen = new Uint8Array(MW * MH), q = [K(m.entry[0], m.entry[1])]; seen[q[0]] = 1; for (let h = 0; h < q.length; h++) { const c = q[h]; for (const [dx, dy] of DIRS) { const x = c % MW + dx, y = ((c / MW) | 0) + dy; if (!pass(x, y) || seen[K(x, y)]) continue; seen[K(x, y)] = 1; q.push(K(x, y)); } } return seen; };
      const a = bfs(), on = OB[K(B.x, B.y)] === O.YX_BOARD, near = DIRS.some(([dx, dy]) => a[K(B.x + dx, B.y + dy)]);
      OB[K(B.x, B.y)] = 0; const c = bfs(); OB[K(B.x, B.y)] = O.YX_BOARD;
      let lost = 0; for (let k = 0; k < MW * MH; k++) if (c[k] && !a[k] && k !== K(B.x, B.y)) lost++;
      let door = 99; for (let k = 0; k < MW * MH; k++) if (OB[k] === O.DOOR) door = Math.min(door, Math.max(Math.abs(k % MW - B.x), Math.abs(((k / MW) | 0) - B.y)));
      const gate = Math.min(99, ...((m.town && m.town.gates) || []).map(g => Math.max(Math.abs(g[0] - B.x), Math.abs(g[1] - B.y))));
      const h = ODEF[O.YX_BOARD].hint(0, B.x, B.y);
      out.push({ bid, on, near, lost, door, gate, h: h && h.act });
    }
    return out;
  });
  for (const r of pos) ok(r.on && r.near && r.lost === 0 && r.door >= 3 && r.gate >= 3 && r.h === '看委託', `榜 ${r.bid} 擺得不對 ` + JSON.stringify(r));
  ok(pos.length === 9, '地上新擺的榜不是 9 塊：' + pos.length);

  // 二、每塊榜的狀：最多 3 張、同一座不重複、只發這塊榜的地城、進不去的不發；榜上沒狀時說為什麼
  const gen = await ev(() => {
    const o = {}; for (const bid in YX_B) { const L = yxOffers(bid); o[bid] = { n: L.length, uniq: new Set(L.map(x => x.dun)).size === L.length, own: L.every(x => YX_B[bid].duns.includes(x.dun)), gated: L.some(x => YX_GATE[x.dun] && !yxGateOk(x.dun)),
      full: L.every(x => x.hrs > 0 && x.pay > 0 && x.days === Math.ceil(x.hrs / 24) + YX.slack && /託的/.test(yxWhy(x)) && yxGoal(x)) }; }
    const B0 = YX_B.yx_qg.duns; YX_B.yx_qg.duns = ['hwxt']; S.yx.of.yx_qg = undefined; o.lock = yxOffers('yx_qg').length === 0; YX_B.yx_qg.duns = B0; S.yx.of.yx_qg = undefined;
    return o;
  });
  for (const bid in gen) if (bid !== 'lock') ok(gen[bid].n >= 1 && gen[bid].n <= 2 && gen[bid].uniq && gen[bid].own && !gen[bid].gated && gen[bid].full, `榜 ${bid} 的狀不對 ` + JSON.stringify(gen[bid]));
  ok(gen.lock, '進不去的地城也發了');

  // 三、每種樣板在每座合用的地城：生成、辦成（全讀 TP_DUN 與背包）、在榜上交（得銀、人緣或聲望 +1、狀拿掉）
  const ENTER = { guyao: 'dunEnter()', tomb: 'tombEnter(1)', jiku: 'jkEnter()', rift: 'rkEnter()', bsxd: 'bsxdEnter(1)', bsxz: 'bsxzEnter()', dsxsd: 'sdEnter()', dsxsf: 'sfEnter()',
    nsatz: 'nsaTzEnter(1)', nsald: 'nsaLdEnter()', nsbwb: "nsbEnter('wb')", nsbcu: "nsbEnter('cu')", klxd: 'klxdEnter()', klxnest: 'klxnEnter()', hwxt: 'hwxTEnter()', hwxw: 'hwwEnter()' };
  const all = [];
  for (const id in ENTER) {
    await fresh();
    const r = await ev(([id, enter]) => {
      const o = { id, kinds: [], done: {}, paid: {}, err: '' };
      try {
        for (const g in YX_GATE) YX_GATE[g][0] = () => true;   // 進門條件另外查（二）；這裡每座都要走一遍
        const D = TP_DUN[id], bid = Object.keys(YX_B).find(b => YX_B[b].duns.includes(id) && YX_B[b].x != null), B = YX_B[bid];
        const kinds = yxKinds(id); o.kinds = kinds;
        const mk = (kind) => { const hrs = yxHours(B.m, id), o2 = { k: bid + ':t:' + kind, dun: id, kind, hrs, risk: 1, why: 1, days: 9, need: 1 };
          if (kind === 'tan') o2.N = D.bossAt; if (kind === 'xun') o2.N = D.bossAt; if (kind === 'qu') { o2.it = yxQuIds(id)[0]; o2.need = 2; } if (kind === 'xun') o2.it = 'yx_x_' + id;
          o2.pay = yxPay(1, hrs, kind, o2.N, o2.it, o2.need); return o2; };
        for (const kind of kinds) {
          yxS(); S.yx.of[bid] = [mk(kind)]; S.yx.took[bid] = [];
          gotoMap(B.m, B.x, B.y + 1); P.gold = 0; S.quests = S.quests.filter(q => !q.yx);
          yxTake(bid, bid + ':t:' + kind); const q = yxAll()[0]; if (!q) { o.done[kind] = 'take'; continue; }
          if (kind === 'qu') addItem(q.it, q.need);
          else {
            S.ents = S.ents.filter(e => e.k !== 'mon'); (0, eval)(enter); S.ents = S.ents.filter(e => e.k !== 'mon' || e.boss || D.lords.includes(e.mon));
            const fl = D.maps[(kind === 'qing' ? D.bossAt : q.N) - 1]; let up = null; if (mapId() !== fl) { gotoMap(fl, P.x, P.y); up = dxStair(DX_UP); if (up) { P.x = up[0]; P.y = up[1]; if (q.xa && q.xa.m === fl) { if (OB[K(q.xa.x, q.xa.y)] === O.YX_CACHE) mapSet(K(q.xa.x, q.xa.y), 0); delete q.xa; } } } const land = [P.x, P.y];
            if (!up) { const seen = new Uint8Array(MW * MH); let best = null;   // 跳層的落點照真的下樓：站到往上的樓梯上（2J）；沒有往上的樓梯，落點可能在牆裡或封死的小角落：挪到最大的一片地板上
              for (let k0 = 0; k0 < MW * MH; k0++) { if (seen[k0] || !passable(k0 % MW, (k0 / MW) | 0)) continue; const q2 = [k0]; seen[k0] = 1;
                for (let h = 0; h < q2.length; h++) for (const [dx, dy] of DIRS) { const x = q2[h] % MW + dx, y = ((q2[h] / MW) | 0) + dy; if (!inb(x, y) || seen[K(x, y)] || !passable(x, y)) continue; seen[K(x, y)] = 1; q2.push(K(x, y)); }
                if (!best || q2.length > best.length) best = q2; }
              P.x = best[0] % MW; P.y = (best[0] / MW) | 0; }
            if (kind === 'qing') { if (id === 'hwxt') hwxSolve(5); else { if (id === 'hwxw') hwwBossWake('測試'); for (const e of S.ents.filter(e => !e.dead && e.k === 'mon' && (e.boss || D.lords.includes(e.mon)))) killEnt(e, P); } }
            UI.refresh(); festSync(); UI.refresh();
            if (kind === 'xun' && !q.xa) {   // 冰牆裡樓梯口有時被滑冰圈住，站著不動挑不到格子；遊戲裡每走一步都重挑（festSync），往裡走就有：從最遠的地方往回試幾格
              const sn = new Uint8Array(MW * MH), w = [K(P.x, P.y)]; sn[w[0]] = 1;
              for (let h = 0; h < w.length; h++) for (const [dx, dy] of DIRS) { const x = w[h] % MW + dx, y = ((w[h] / MW) | 0) + dy; if (!inb(x, y) || sn[K(x, y)] || !passable(x, y)) continue; sn[K(x, y)] = 1; w.push(K(x, y)); }
              for (let i = w.length - 1; i > 0 && !q.xa; i -= Math.max(1, w.length >> 3)) { P.x = w[i] % MW; P.y = (w[i] / MW) | 0; UI.refresh(); festSync(); UI.refresh(); } }
            if (kind === 'xun') { o.spot = q.xa && OB[K(q.xa.x, q.xa.y)] === O.YX_CACHE;
              { const seen = new Uint8Array(MW * MH), st = [K(P.x, P.y), K(land[0], land[1])]; seen[st[0]] = seen[st[1]] = 1; let hit = false;   // 從下樓落腳的地方（或站的地方）繞開陷阱、機關、滑冰走得到（2J）
                for (let h = 0; h < st.length && !hit; h++) for (const [dx, dy] of DIRS) { const x = st[h] % MW + dx, y = ((st[h] / MW) | 0) + dy; if (q.xa && x === q.xa.x && y === q.xa.y) { hit = true; break; } if (!yxStep(x, y) || seen[K(x, y)]) continue; seen[K(x, y)] = 1; st.push(K(x, y)); }
                o.reach = hit; } o.hint = q.xa && ODEF[O.YX_CACHE].hint(0, q.xa.x, q.xa.y); if (q.xa) interactObj(q.xa.x, q.xa.y); UI.refresh(); festSync(); o.gone = q.xa && OB[K(q.xa.x, q.xa.y)] !== O.YX_CACHE; }
          }
          UI.refresh(); o.done[kind] = !!q.ok;
          gotoMap(B.m, B.x, B.y + 1); UI.refresh();
          const go = gdQuestGo(q), rep = B.town ? fvState(B.town).v : fqRepOf(B.fac), g0 = P.gold, f0 = fvToday(fvState(B.town || 'huiyao')).gain;
          if (B.town) fvToday(fvState(B.town)).gain = 0;
          yxClaim(q, bid);
          o.paid[kind] = [P.gold - g0 === q.reward, !S.quests.includes(q), (B.town ? fvState(B.town).v : fqRepOf(B.fac)) > rep, !!go && go.x === B.x, kind === 'qu' ? countItem(q.it) === 0 : true, countItem('yx_x_' + id) === 0].every(Boolean);
        }
      } catch (e) { o.err = e.message + ' ' + (e.stack || '').split('\n')[1]; }
      return o;
    }, [id, ENTER[id]]);
    all.push(r);
    const want = ['tan', 'qing', 'qu', 'xun'].filter(k => r.kinds.includes(k));
    ok(!r.err && want.length >= 2 && want.every(k => r.done[k] === true && r.paid[k] === true) && (!r.kinds.includes('xun') || (r.spot && r.reach && r.gone && r.hint && /撿/.test(r.hint.act))),
      `地城 ${id}：每種狀辦成、交得了 ` + JSON.stringify(r));
  }
  ok(all.filter(r => r.kinds.includes('tan')).length >= 10 && all.filter(r => r.kinds.includes('xun')).length >= 14 && all.filter(r => r.kinds.includes('qu')).length >= 12, '合用的地城太少 ' + all.map(r => r.id + ':' + r.kinds.join('')).join(' '));

  // 四、換日換狀、同時 2 張、過期撕榜、放棄不罰、存讀檔、清了的不發「清」
  await fresh();
  const life = await ev(() => {
    const o = {}; gotoMap('zhenxi', YX_B.yx_zx.x, YX_B.yx_zx.y + 1);
    const a = yxOffers('yx_zx').map(x => x.k).join(); o.d0 = S.yx.d;
    S.t += 1440; dawn(); const b2 = yxOffers('yx_zx').map(x => x.k).join(); o.newDay = S.yx.d === o.d0 + 1 && a !== b2;
    // 四張都接：手上的張數跟委託共用（鎮西 3 張），第四張不給
    const L = yxOffers('yx_zx'); while (L.length < 4) L.push(Object.assign({}, L[0], { k: 'yx_zx:x:' + L.length, dun: L[0].dun }));
    for (const x of L) yxTake('yx_zx', x.k); o.two = yxAll().length === 3 && /手上已滿 3／3/.test(yxWhyNot('yx_zx', L[3]));
    // 存讀檔
    const s = serialize(), n0 = yxAll().map(q => q.title).join(); loadState(s); o.load = yxAll().map(q => q.title).join() === n0 && !!S.yx && S.yx.d === yxDay();
    // 放棄
    const g0 = P.gold, q1 = yxAll()[0]; yxDrop(q1); o.drop = yxAll().length === 2 && P.gold === g0;
    // 過期
    for (const q2 of yxAll()) q2.due = day() - 1; dawn(); o.exp = yxAll().length === 0 && S.log.slice(-6).some(l => /逾期，已被撕榜/.test(l.t));
    // 這一輪首領倒了：不發「清」
    const B0 = TP_DUN.guyao.boss; TP_DUN.guyao.boss = () => true; o.noQing = !yxKinds('guyao').includes('qing'); TP_DUN.guyao.boss = B0;
    // 舊存檔沒有 S.yx：照常
    delete S.yx; o.old = yxOffers('yx_zx').length > 0;
    // 世界鐘開著：換日也換
    window.LIVE_TEST = 1; lvSet({ on: 1 }); const d1 = S.yx.d; let n = 0; while (yxDay() === d1 && n++ < 2000) lvTick(); o.live = yxOffers('yx_zx') && S.yx.d === d1 + 1; lvSet({ on: 0 });
    return o;
  });
  ok(life.newDay, '換日沒換狀'); ok(life.two, '手上的上限不對'); ok(life.load, '存讀檔後狀不見了'); ok(life.drop, '放棄扣了錢或沒拿掉');
  ok(life.exp, '過期沒撕'); ok(life.noQing, '首領倒了還發「清」'); ok(life.old, '舊存檔沒有遠行的欄位就壞了'); ok(life.live, '世界鐘開著換日沒換狀 ' + JSON.stringify(life));

  // 五、每塊榜的每一種狀：在那個鎮的鋪子照單補齊，買得齊（空背包、錢夠）
  await fresh();
  const shop = await ev(() => {
    const bad = [];
    for (const g in YX_GATE) YX_GATE[g][0] = () => true;
    for (const bid in YX_B) { const B = YX_B[bid];
      for (const id of B.duns) {
        if (!TP_DUN[id].at || !yxHours(B.m, id)) continue;
        S.t = Math.floor(S.t / 1440) * 1440 + 600; restock(); P.inv = []; P.gold = 99999; P.lights = {}; P.lamp = 0; P.sat = 80; P.eq[SHL_DATA.BASES.qiu.slot] = null;
        const e0 = MAPS[B.m].entry || [GATE_X, TOWN[3] - 3]; gotoMap(B.m, e0[0], e0[1]); outBack(S.t);
        S.quests = S.quests.filter(q => !q.yx); S.quests.push({ id: 'yxt', yx: 'tan', kind: 'yx', town: 'yx', dun: id, N: 2, need: 1, prog: 0, status: 'active', hrs: yxHours(B.m, id), title: 't', due: day() + 9, bd: bid });
        trkX().qyxt = 1;
        for (const { e } of kbShops()) if (canTrade(e) === '') kbFill(e);
        if (countItem('qiu')) P.eq[SHL_DATA.BASES.qiu.slot] = 'qiu';   // 裘衣買了要穿上才算禦寒
        const N = kbNeed(); if (N.some(r => !r.ok)) bad.push(`${bid}→${id}：` + N.filter(r => !r.ok).map(r => `${r.k} ${r.have}/${r.need}`).join(','));
      } }
    S.quests = S.quests.filter(q => !q.yx);
    return bad;
  });
  ok(!shop.length, '照單補齊買不齊：' + shop.join('；'));

  // 六、灰窯鎮衙的委託榜上的地城委託：選了那一張，右邊是它的內容卡（路程、險度、行囊單）；接、交
  await fresh();
  const hy = await ev(() => {
    gotoMap('wild', GATE_X, TOWN[3] - 3); boardPanel(); const o = {};
    o.col = panelEl.querySelectorAll('.qbr[data-arg^="yx_hy:"]').length > 0;
    const k = panelEl.querySelector('.qbr[data-arg^="yx_hy:"]').dataset.arg; PANEL.sel = k; renderPanel();
    o.det = /來回/.test(panelEl.textContent) && !!panelEl.querySelector('.qbsw') && panelEl.querySelectorAll('.kbc').length >= 3 && !!panelEl.querySelector('.qbc [data-act="take"]');
    panelEl.querySelector('.qbc [data-act="take"]').click(); o.took = yxAll().length === 1 && trkOn('q' + yxAll()[0].id);
    o.hud = /委託/.test($('qhud').textContent) && $('qhud').textContent.includes(yxAll()[0].title);
    o.tip = TIPS.qh(String(yxAll()[0].id)).rows.some(r => r[0] === '險度');
    o.kb = kbDest().id === yxAll()[0].dun;
    o.go = (() => { const g = gdQuestGo(yxAll()[0]); return g && g.m === TP_DUN[yxAll()[0].dun].map; })();
    closePanel(); return o;
  });
  ok(hy.col && hy.det && hy.took && hy.hud && hy.tip && hy.kb && hy.go, '灰窯的委託榜那一欄不對 ' + JSON.stringify(hy));

  }
  // 七、實走：真的按鍵。灰窯鎮衙的榜看、接（點滑鼠），走到古窯窯口，下去第 1 層撿上一隊的記路牌，走出來、走回榜交
  await fresh();
  await ev(() => {
    S.t = Math.floor(S.t / 1440) * 1440 + 480 + 60; P.gold = 60; P.sat = 100; addItem('lantern', 1); addItem('veg_oil', 4); addItem('pot_hp', 2); addItem('bread', 4);
    yxS(); const hrs = KB.mapH; S.yx.of.yx_hy = [{ k: 'yx_hy:w:0', dun: 'guyao', kind: 'xun', hrs, risk: 1, why: 0, days: 4, need: 1, N: 1, it: 'yx_x_guyao', pay: yxPay(1, hrs, 'xun', 1, 'yx_x_guyao', 1) }];
    const d = BLD[BIDX.hy_board].doors[0]; P.x = d[0]; P.y = d[1] + 4; S.ents = S.ents.filter(e => e.k !== 'mon'); UI.refresh();
  });
  const walk = async (xy, on) => { for (let g = 0; g < 600; g++) { const s = await ev(nextStep, [xy[0], xy[1], on]); if (s.done) return true;
    if (s.panel) { await p.keyboard.press('Escape'); await ev(() => { headClose(); }); continue; } if (s.nopath) { await p.keyboard.press('Space'); continue; }
    await p.keyboard.press(KEY[s.dx + ',' + s.dy]); await p.waitForTimeout(70); if (s.last && !on) return true; } return false; };
  const board = await ev(() => { const w = gdWhere({ b: 'hy_board' }); return [w.x, w.y]; });
  ok(await walk(board), '走不到灰窯的委託榜');
  await p.waitForTimeout(150); const d1 = await ev((xy) => [xy[0] - P.x, xy[1] - P.y], board); await p.keyboard.press(KEY[d1.join(',')]);
  await p.waitForFunction(() => PANEL && /委託榜/.test(panelEl.querySelector('h2').textContent));
  await p.click('#panel .qbr[data-arg^="yx_hy:"]');
  await p.waitForSelector('#panel .qbc [data-act="take"]');
  await p.screenshot({ path: `${SHOT}/board_hy.png` });
  await p.click('#panel .qbc [data-act="take"]');
  await p.waitForFunction(() => yxAll().length === 1);
  await p.screenshot({ path: `${SHOT}/board_took.png` });
  await p.keyboard.press('Escape');
  await p.waitForFunction(() => !PANEL);
  const hud1 = await ev(() => ({ q: $('qhud').textContent, kb: kbDest().n }));
  ok(/尋窯工的記路牌/.test(hud1.q) && hud1.kb === '亂葬古窯', '接了以後右欄、行囊單沒跟上 ' + JSON.stringify(hud1));
  ok(await walk(await ev(() => GY_MOUTH), 1), '走不到古窯窯口');
  await p.waitForFunction(() => HEAD || PANEL);
  await p.screenshot({ path: `${SHOT}/mouth.png` });
  await p.keyboard.press('Digit1');
  await p.waitForFunction(() => mapId() === 'guyao1');
  // 怪清掉；陷阱都當作踩過了：察覺到的陷阱是擋路的東西，剛好在一格寬的通道上就繞不過去（要拆或硬闖，那是 dun 測試的事）
  await ev(() => { S.ents = S.ents.filter(e => e.k !== 'mon'); const f = curF(), st = dst(f); dunLayout(f).traps.forEach((t, i) => { st.tr[i] = 3; }); UI.refresh(); });
  await p.waitForFunction(() => yxAll()[0].xa && OB[K(yxAll()[0].xa.x, yxAll()[0].xa.y)] === O.YX_CACHE);
  const up = await ev(() => [P.x, P.y]), xa = await ev(() => [yxAll()[0].xa.x, yxAll()[0].xa.y]);
  ok(await walk(xa), '走不到上一隊留下的記路牌');
  await p.screenshot({ path: `${SHOT}/cache.png` });
  await p.waitForTimeout(150); const d2 = await ev((xy) => [xy[0] - P.x, xy[1] - P.y], xa); await p.keyboard.press(KEY[d2.join(',')]);
  await p.waitForFunction(() => countItem('yx_x_guyao') === 1 && yxAll()[0].ok);
  ok(await p.waitForFunction(() => OB[K(yxAll()[0].xa.x, yxAll()[0].xa.y)] !== O.YX_CACHE).then(() => true, () => false), '撿了以後東西還在地上');
  await p.screenshot({ path: `${SHOT}/cache_got.png` });
  ok(await walk(up, 1), '走不回樓梯');
  await p.waitForFunction(() => HEAD || PANEL);
  await p.keyboard.press('Digit1');
  await p.waitForFunction(() => mapId() === 'wild');
  ok(await walk(board), '走不回榜');
  await p.waitForTimeout(150); const d3 = await ev((xy) => [xy[0] - P.x, xy[1] - P.y], board); await p.keyboard.press(KEY[d3.join(',')]);
  await p.waitForFunction(() => PANEL && /委託榜/.test(panelEl.querySelector('h2').textContent));
  await p.click('#panel .qbr.rdy');
  await p.waitForSelector('#panel .qbc [data-act="claim"]:not(.dim)');
  const g0 = await ev(() => P.gold);
  await p.click('#panel .qbc [data-act="claim"]');
  await p.waitForFunction(() => yxAll().length === 0);
  await p.screenshot({ path: `${SHOT}/claimed.png` });
  const end = await ev((g0) => ({ gold: P.gold - g0, tag: countItem('yx_x_guyao'), log: S.log.slice(-6).map(l => l.t).join('｜') }), g0);
  ok(end.gold > 0 && end.tag === 0 && /交付委託/.test(end.log) && /頭一趟/.test(end.log), '交狀不對 ' + JSON.stringify(end));
  await p.keyboard.press('Escape');

  // 八、鎮西城東門的委託榜：撞上去開面板
  await ev(() => { closePanel(); const B = YX_B.yx_zx; gotoMap('zhenxi', B.x, B.y + 2); S.t = Math.floor(S.t / 1440) * 1440 + 600; outBack(S.t); UI.refresh(); });
  ok(await walk(await ev(() => [YX_B.yx_zx.x, YX_B.yx_zx.y])), '走不到鎮西的委託榜');
  await p.waitForTimeout(150); const d4 = await ev(() => [YX_B.yx_zx.x - P.x, YX_B.yx_zx.y - P.y]); await p.keyboard.press(KEY[d4.join(',')]);
  await p.waitForFunction(() => PANEL && /委託榜・鎮西城/.test(panelEl.querySelector('h2').textContent));
  await p.screenshot({ path: `${SHOT}/board_zx.png` });
  await p.keyboard.press('Escape');

  } catch (e) { fail.push('例外：' + e.message.split('\n')[0] + ' ' + JSON.stringify(await ev(() => ({ m: mapId(), x: P.x, y: P.y, head: HEAD && HEAD.title, panel: !!PANEL, log: S.log.slice(-4).map(l => l.t) })))); }
  console.log(errs.length ? 'ERRORS:\n' + errs.join('\n') : '');
  console.log(fail.length ? 'FAIL:\n' + fail.join('\n') : 'yuanxing OK');
  await b.close();
  process.exit(fail.length || errs.length ? 1 : 0);
})();
