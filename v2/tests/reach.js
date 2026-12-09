// V2-LF 走得通：每張戶外圖從進圖點出發，所有門、所有出口、所有鎮民平常站的格子旁邊、所有採集點旁邊都走得到。
// 鎮上（有 town 的圖）另外列出一格寬的通道：鎮內通行格的割點（站一個人就把某些門跟其他門隔開的格子）。
// 按住方向鍵會跟人換位（game.js tryMove），所以只有「換不了位的人」站在割點上才算堵死：倒地的人、差役找你時、他站不上你那一格的；
// 物件堵路的情況在第一項（走不到）就會抓到。
// 用法：node v2/tests/reach.js [截圖資料夾]（給了資料夾就把每張圖走不到的格子、割點畫在小地圖上存檔）
// 不是真按鍵測試：只在頁面裡讀地圖陣列、換圖（gotoMap），不動玩家的狀態以外的東西。
const { chromium } = require('playwright');
const path = require('path');
const SHOT = process.argv[2];

// 頁面裡：這張圖的檢查
function check(id) {
  const m = MAPS[id];
  const THRU = [O.DOOR, O.QQ_HBUSH, O.LOWWALL].filter(Boolean);   // 門一律當成開得了（上鎖是時段的事，不是佈局）；窮奇窩的刺叢口、後巷矮牆撞了就過得去
  const pass = (x, y) => inb(x, y) && (THRU.includes(OB[K(x, y)]) || passable(x, y));
  const start = id === 'wild' ? [P.x, P.y] : m.entry;
  const seen = new Uint8Array(MW * MH), q = [K(start[0], start[1])]; seen[q[0]] = 1;
  for (let h = 0; h < q.length; h++) { const c = q[h], cx = c % MW, cy = (c / MW) | 0;
    for (const [dx, dy] of DIRS) { const nx = cx + dx, ny = cy + dy; if (!pass(nx, ny)) continue; const k = K(nx, ny); if (seen[k]) continue; seen[k] = 1; q.push(k); } }
  const got = (x, y) => inb(x, y) && !!seen[K(x, y)];
  const near = (x, y) => got(x, y) || DIRS.some(([dx, dy]) => got(x + dx, y + dy));
  // 櫃台後的人：隔著櫃台（直線兩格、中間是櫃台）也算碰得到（act.js touchable）
  const overCounter = (x, y) => DIRS.some(([dx, dy]) => OB[K(x + dx, y + dy)] === O.COUNTER && got(x + 2 * dx, y + 2 * dy));
  const bad = [], at = (x, y) => `${x},${y}`;
  // 門：門那一格走得到（門外或門內那一格到得了就推得開）
  let nDoor = 0;
  for (let k = 0; k < MW * MH; k++) if (OB[k] === O.DOOR) { nDoor++; const x = k % MW, y = (k / MW) | 0; if (!near(x, y)) bad.push(`門 ${at(x, y)}（${BLD[ZN[k]] ? BLD[ZN[k]].n : '?'}）`); }
  // 出口
  const ex = m.exits || []; for (const e of ex) if (!near(e.x, e.y)) bad.push(`出口 ${at(e.x, e.y)}（往${MAPS[e.to].name}）`);
  // 鎮民（這張圖上的人）平常站的格子：pos、作息表的每一站
  const npcs = S.ents.filter(e => e.k === 'npc' && !e.dead && DEF[e.def]); let nSpot = 0;
  for (const e of npcs) {
    const d = DEF[e.def], spots = [d.pos].concat((d.sched || []).map(s => [s[1], s[2]])).filter(s => s && inb(s[0], s[1]));
    for (const [x, y] of spots) { nSpot++; if (!(near(x, y) || overCounter(x, y))) bad.push(`${d.n || e.def} 站的 ${at(x, y)}`); }
  }
  // 採集點（今天長沒長都算）
  let nNode = 0;
  for (const k of Object.keys(NODE_AT)) { nNode++; const x = k % MW, y = (k / MW) | 0; if (!near(x, y)) bad.push(`採集點 ${at(x, y)}（${(GN[NODE_AT[k].o] || {}).item || NODE_AT[k].o}）`); }
  // 鎮上的割點：只看鎮內（town.rect）走得到的格子；把一格拿掉，門（門外那一格）之間分成兩半就是一格寬的通道
  const choke = [];
  if (m.town) {
    const [x0, y0, x1, y1] = m.town.rect, inR = (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
    const cells = []; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (got(x, y) && OB[K(x, y)] !== O.DOOR) cells.push(K(x, y));   // 走得到的格子（屋裡只靠門連到街上，門不算，所以屋裡自成一塊）
    const street = new Set(cells), idx = new Map(cells.map((k, i) => [k, i]));
    // 每個門外的那一格（跟門不同一棟的那一邊）；城門也算
    const ends = new Set();
    for (let k = 0; k < MW * MH; k++) if (OB[k] === O.DOOR) for (const [dx, dy] of DIRS) { const n = k + dx + dy * MW; if (street.has(n) && ZN[n] !== ZN[k]) ends.add(n); }
    for (const [gx, gy] of m.town.gates || []) for (const [dx, dy] of [[0, 0], ...DIRS]) { const n = K(gx + dx, gy + dy); if (street.has(n)) ends.add(n); }
    // 一格一格拿掉：從第一個門出發走街上，還到得了的門少了（不算那一格自己）就是割點。shortcut: 每格各走一次 BFS，鎮的街上兩三千格還快；圖再大改 Tarjan
    const endList = [...ends], cut = new Map();
    const walk = (skip) => { const s0 = endList.find(k => k !== skip), vis = new Set([s0, skip]), q2 = [s0];
      for (let h = 0; h < q2.length; h++) { const c = q2[h]; for (const [dx, dy] of DIRS) { const n = c + dx + dy * MW, x = c % MW + dx, y = ((c / MW) | 0) + dy; if (!inR(x, y) || !street.has(n) || vis.has(n)) continue; vis.add(n); q2.push(n); } }
      return endList.filter(k => k !== skip && vis.has(k)).length; };
    const all = walk(-1);
    for (const k of cells) { const n = walk(k); if (n < all - (ends.has(k) ? 1 : 0)) cut.set(idx.get(k), all - n); }
    // 誰平常站在割點上；他換不換得了位（tryMove：倒地的不換；他站不上你那一格的不換——看他四鄰的格子他站不站得上）
    for (const i of cut.keys()) {
      const k = cells[i], x = k % MW, y = (k / MW) | 0, who = [];
      for (const e of npcs) { const d = DEF[e.def]; for (const s of [d.pos].concat((d.sched || []).map(s => [s[1], s[2]]))) if (s && s[0] === x && s[1] === y) who.push({ n: d.n || e.def, swap: DIRS.every(([dx, dy]) => !pass(x + dx, y + dy) || passable(x + dx, y + dy, e)) }); }
      const o = OB[k]; choke.push({ at: at(x, y), where: m.town.where ? m.town.where(x, y) : '', obj: o ? (ODEF[o] && ODEF[o].n) || o : '', who });
    }
  }
  return { id, name: m.name, start, bad, nDoor, nExit: ex.length, nSpot, nNode, choke, reach: q.length };
}

(async () => {
  const b = await chromium.launch(), t0 = Date.now();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.addInitScript(() => { window.NO_TUT = 1; });   // 開局照舊在灰窯原（溪口村另外照 MAPS 逐張查）
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForFunction(() => typeof S !== 'undefined' && S && P);
  await p.evaluate(() => closePanel());
  const ids = await p.evaluate(() => Object.keys(MAPS).filter(id => MAPS[id].out));
  let fail = 0;
  for (const id of ids) {
    const r = await p.evaluate(([id, fn]) => {
      if (mapId() !== id) { const m = MAPS[id]; gotoMap(id, m.entry[0], m.entry[1]); }
      outBack(S.t);   // 鎮民站回作息表的位置
      return (0, eval)('(' + fn + ')')(id);
    }, [id, check.toString()]);
    const ok = !r.bad.length; if (!ok) fail++;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${r.name}（${id}）：從 ${r.start} 走得到 ${r.reach} 格；門 ${r.nDoor}、出口 ${r.nExit}、鎮民站位 ${r.nSpot}、採集點 ${r.nNode}${r.bad.length ? '\n     走不到：' + r.bad.join('、') : ''}`);
    if (r.choke.length) {
      const stuck = r.choke.filter(c => c.who.some(w => !w.swap));
      console.log(`     一格寬的通道 ${r.choke.length} 格：` + r.choke.map(c => `${c.at}${c.where ? c.where : ''}${c.who.length ? '［' + c.who.map(w => w.n + (w.swap ? '' : '・換不了位')).join('、') + '］' : ''}`).join('、'));
      if (stuck.length) { fail++; console.log('FAIL 有換不了位的人平常站在一格寬的通道上：' + stuck.map(c => c.at).join('、')); }
    }
    if (SHOT) {
      await p.evaluate(([bad, choke]) => {   // 小地圖放大：走不到的紅、割點黃
        const c = document.createElement('canvas'); c.width = MW * 6; c.height = MH * 6; const g = c.getContext('2d');
        for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const k = K(x, y); g.fillStyle = OB[k] === O.DOOR ? '#c89a4a' : passable(x, y) ? (ZN[k] >= 0 ? '#5a6a70' : '#8a9a80') : GR[k] === G.WATER || GR[k] === G.DEEP ? '#2a4a7a' : '#1a1a1a'; g.fillRect(x * 6, y * 6, 6, 6); }
        g.fillStyle = '#ffd84a'; for (const s of choke) { const [x, y] = s.at.split(',').map(Number); g.fillRect(x * 6, y * 6, 6, 6); }
        g.fillStyle = '#ff3030'; for (const s of bad) { const m = s.match(/(\d+),(\d+)/); if (m) g.fillRect(+m[1] * 6 - 3, +m[2] * 6 - 3, 12, 12); }
        c.id = 'reachshot'; c.style.cssText = 'position:fixed;left:0;top:0;z-index:99999;background:#000'; document.body.appendChild(c);
      }, [r.bad, r.choke]);
      await p.locator('#reachshot').screenshot({ path: `${SHOT}/reach_${id}.png` }); await p.evaluate(() => document.getElementById('reachshot').remove());
    }
  }
  if (errs.length) { fail++; console.log('FAIL 錯誤：' + errs.join(' | ')); }
  console.log(`reach ${fail ? 'FAIL' : 'ok'}（${ids.length} 張圖，${((Date.now() - t0) / 1000).toFixed(1)} 秒）`);
  await b.close(); process.exit(fail ? 1 : 0);
})();
