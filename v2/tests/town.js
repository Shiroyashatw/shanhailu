// V2-B 灰窯鎮地圖與鎮民的檢查:node v2/tests/town.js
const { chromium } = require('playwright');
const assert = require('assert');
// V2-UC 動線量測（在頁面裡跑）：夾道＝左右擋住、前後通的格子（死角凹處不算）；門前外門 3×2、內門兩側；
// 要互動的東西身邊要有走得到的格子；鎮民的落腳點不在門口。opts.still：站著不動的人當作障礙再量一次
const FLOW = (opts) => {
  opts = opts || {};
  const W = { k: 'npc' }, still = new Set();   // 居民的身分：門都能過
  if (opts.still) for (const d of NPCS) for (const s of d.sched) if (!s[3] && inTown(s[1], s[2])) still.add(K(s[1], s[2]));   // 站著不動的人當作障礙
  const pass = (x, y) => passable(x, y, W) && !still.has(K(x, y)), blk = (x, y) => !pass(x, y);
  const xy = (k) => [k % MW, (k / MW) | 0], s = (x, y) => x + ',' + y;
  const seen = new Uint8Array(MW * MH), q = [K(START_POS[0], START_POS[1])]; seen[q[0]] = 1;
  while (q.length) { const [x, y] = xy(q.pop()); for (const [dx, dy] of DIRS) { const nx = x + dx, ny = y + dy; if (inb(nx, ny) && !seen[K(nx, ny)] && pass(nx, ny)) { seen[K(nx, ny)] = 1; q.push(K(nx, ny)); } } }
  const reach = (x, y) => inb(x, y) && !!seen[K(x, y)], near = (x, y) => DIRS.some(([dx, dy]) => reach(x + dx, y + dy));
  const box = opts.box || [TOWN[0] + 1, TOWN[1] + 1, TOWN[2] - 1, TOWN[3] - 1], out = { narrow: [], narrowIn: [], door: [], cut: [], unreach: [], anchor: [], pocket: [] };
  const run = (x, y, dx, dy) => { let n = 1; for (const sg of [1, -1]) for (let i = 1; i < 3 && pass(x + dx * i * sg, y + dy * i * sg); i++) n++; return n; };
  for (let y = box[1]; y <= box[3]; y++) for (let x = box[0]; x <= box[2]; x++) {
    const k = K(x, y); if (OB[k] === O.DOOR) continue;
    if (pass(x, y) && !reach(x, y)) { out.pocket.push(s(x, y)); continue; }   // 走不到的空地
    if (!reach(x, y)) continue;
    const h = blk(x - 1, y) && blk(x + 1, y), v = blk(x, y - 1) && blk(x, y + 1), one = (h && !v && pass(x, y - 1) && pass(x, y + 1)) || (v && !h && pass(x - 1, y) && pass(x + 1, y));   // 兩邊擋住、前後通：夾道（死角的凹處不算）
    if (one) (BIN[k] < 0 ? out.narrow : out.narrowIn).push(s(x, y));
    else if (BIN[k] < 0 && Math.min(run(x, y, 1, 0), run(x, y, 0, 1)) < 3) out.cut.push(s(x, y));   // 兩格寬：只列出來
  }
  // 門前：外門 3×2、內門兩側各一格
  for (const k in DOORS) {
    const [x, y] = xy(+k), d = DOORS[k]; if (!inb(x, y) || x < box[0] || x > box[2] || y < box[1] || y > box[3]) continue;
    const cells = d.inner ? [[x, y - 1], [x, y + 1]] : [[x - 1, y + 1], [x, y + 1], [x + 1, y + 1], [x - 1, y + 2], [x, y + 2], [x + 1, y + 2]];
    const bad = cells.filter(([a, b]) => !pass(a, b)); if (bad.length) out.door.push(BLD[d.b].id + '@' + s(x, y) + ' 擋:' + bad.map(([a, b]) => ODEF[OB[K(a, b)]].n || '人').join('/'));
    if (!reach(x, y + 1) || !reach(x, y - 1)) out.unreach.push('門 ' + BLD[d.b].id + '@' + s(x, y));
  }
  // 要走得到的東西
  const NEED = [O.COUNTER, O.BED, O.CHEST, O.CABINET, O.ANVIL, O.FURNACE, O.TABLE, O.HIDERACK, O.VAT, O.ALTAR, O.BOARD, O.WELL, O.MSTALL, O.SIGN];
  for (let y = box[1]; y <= box[3]; y++) for (let x = box[0]; x <= box[2]; x++) { const o = OB[K(x, y)]; if (NEED.includes(o) && !near(x, y)) out.unreach.push(ODEF[o].n + '@' + s(x, y)); }
  // 櫃台後面站得到人（店主）
  for (const d of NPCS) for (const p of [d.pos].concat(d.sched.map(a => [a[1], a[2]]))) {
    const [x, y] = p; if (x < box[0] || x > box[2] || y < box[1] || y > box[3]) continue;
    if (!reach(x, y) && !still.has(K(x, y))) out.unreach.push(d.id + '@' + s(x, y));
    for (const k in DOORS) { const [dx, dy] = xy(+k); if (Math.abs(dx - x) <= 1 && Math.abs(dy - y) <= 2 && !(DOORS[k].inner && Math.abs(dy - y) > 1)) out.anchor.push(d.id + '@' + s(x, y) + ' 門口'); }
  }
  out.anchor = [...new Set(out.anchor)];
  return out;
};
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; window.STIR_OFF = true; });   // 鎮上的動靜會把店主叫出店，這支只驗作息   // 跑條立刻完成（act.js）
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../index.html'));
  await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    closePanel(); newGame(); const out = {};
    const t0 = performance.now(); renderGround(); out.groundMs = Math.round(performance.now() - t0);
    out.size = [MW, MH];
    const walker = S.ents.find(e => e.k === 'npc');   // 用居民的身分走,不受門鎖影響
    const reach = (x, y) => !!findPath(walker, START_POS[0], START_POS[1], x, y, 20000);
    // 七棟舊版建築都在,門開在南牆、從開局位置走得到
    out.blds = SHL_DATA.PLACES.huiyao.buildings.map(id => {
      const b = BLD[BIDX[id]]; if (!b) return id + ' 缺';
      const outer = b.doors.filter(d => !d[2].inner);
      if (!outer.length) return id + ' 沒有門';
      if (outer.some(d => d[1] !== b.y + b.h - 1)) return id + ' 門不在南牆';
      if (!outer.every(d => reach(d[0], d[1] + 1))) return id + ' 走不到';
      return 'ok';
    });
    // 開局位置在客棧門口
    const inn = BLD[BIDX.hy_inn], door = inn.doors[0];
    out.start = { pos: START_POS, nearInnDoor: Math.abs(START_POS[0] - door[0]) + Math.abs(START_POS[1] - door[1]), outside: ZN[K(START_POS[0], START_POS[1])] < 0, place: regionName(P.x, P.y) };
    // 鎮民:人數、名字、每人有床或是站崗
    out.count = NPCS.filter(d => inTown(d.pos[0], d.pos[1])).length;   // 岔口黑攤的攤主（V2-O）住鎮外，不算鎮民
    out.names = NPCS.map(d => d.n);
    out.noBed = NPCS.filter(d => !d.bed && !(d.guard && (d.sched.length === 1 || d.patrolHy))).map(d => d.id);   // 站崗、巡路的差役不睡
    out.noLines = NPCS.filter(d => !d.lines || !d.lines.length || d.lines.some(l => !l || l.includes('{'))).map(d => d.id);
    // 差役走得到牢房與證物箱
    out.guards = NPCS.filter(d => d.guard).map(d => { const e = S.ents.find(x => x.def === d.id); return !!findPath(e, e.x, e.y, JAIL_POS[0], JAIL_POS[1], 20000) && !!findPath(e, e.x, e.y, EVID_KEY % MW, (EVID_KEY / MW) | 0, 20000); });
    // 野獸只在鎮外,進不了鎮
    out.wolves = S.ents.filter(e => e.k === 'mon').map(e => !inTown(e.x, e.y) && !findPath(e, e.x, e.y, START_POS[0], START_POS[1], 20000));
    // 模擬到第二天中午:有店的人站在自己店裡
    const run = (t) => { P._away = 1; while (S.t < t) { S.t += 2; for (const e of S.ents) if (!e.dead) npcTurn(e); if (S.t % 1440 === 360) dawn(); } P._away = 0; };
    run(1440 + 12 * 60);
    out.shopNoon = NPCS.filter(d => d.shop && BIDX[d.shop] !== undefined).map(d => { const e = S.ents.find(x => x.def === d.id); return d.id + (ZN[K(e.x, e.y)] === BIDX[d.shop] ? ':ok' : ':在' + regionName(e.x, e.y)); });
    // 凌晨三點多數人在床上
    run(2 * 1440 + 3 * 60);
    const inBed = S.ents.filter(e => e.k === 'npc' && e.st === 's' && OB[K(e.x, e.y)] === O.BED);
    out.bedAt3 = [inBed.length, NPCS.length];
    // 傍晚一群人去客棧時不會堵在門口（每扇外門被同一段人連續佔住不超過一小時）
    { const doors = Object.keys(DOORS).map(Number).filter(k => !DOORS[k].inner), run = {}; let mx = 0; P._away = 1;
      for (let i = 0; i < 720 * 3; i++) { S.t += 2; for (const e of S.ents) if (!e.dead) npcTurn(e); if (S.t % 1440 === 360) dawn(); for (const k of doors) { run[k] = entAt(k % MW, (k / MW) | 0) ? (run[k] || 0) + 2 : 0; mx = Math.max(mx, run[k]); } }
      P._away = 0; out.doorBlock = mx; }
    // 委託榜
    interactObj(81, 19); out.board = panelEl.textContent.includes('委託榜') && panelEl.querySelectorAll('.it').length >= 3; closePanel();
    return out;
  });
  console.log(JSON.stringify(r));
  // V2-UC 動線：平日、站著不動的人當障礙、廣場與年節的節慶擺設
  const flows = {};
  for (const [nm, deco] of [['平日'], ['站人', 0], ['節慶', 'plaza'], ['歲除', 'ny']]) {
    flows[nm] = await p.evaluate(([FLOW, deco]) => {
      closePanel(); newGame();
      if (deco) for (let d = 0; d < 400; d++) { const f = festOf(d * 1440 + 720); if (f && (DECO_OF[f.F.id] || 'plaza') === deco) { S.t = d * 1440 + 720; festSync(); break; } }
      const r = (0, eval)('(' + FLOW + ')')({ still: deco !== undefined });
      r.pocketIn = r.pocket.filter(c => { const [x, y] = c.split(',').map(Number); return BIN[K(x, y)] >= 0; });
      return r;
    }, [FLOW.toString(), deco]);
  }
  for (const [nm, f] of Object.entries(flows)) {
    console.log(nm, '夾道', f.narrow.length, '屋內夾道', f.narrowIn.length, '兩格寬（只列出）', f.cut.length, '封起來的夾縫', f.pocket.length);
    for (const k of ['narrow', 'narrowIn', 'door', 'unreach', 'anchor', 'pocketIn']) assert.deepStrictEqual(f[k], [], `${nm} ${k}: ${f[k].join(' ')}`);
  }
  assert.deepStrictEqual(r.size, [112, 80]);
  console.log(`地表生成 ${r.groundMs} ms（只記錄；毫秒看機器快慢，不當門檻）`);
  assert.ok(r.blds.every(x => x === 'ok'), r.blds.join());
  assert.ok(r.start.nearInnDoor <= 3 && r.start.outside, '開局在客棧門口');
  assert.ok(r.count >= 22 && r.count <= 27, '鎮民人數');
  assert.strictEqual(new Set(r.names).size, r.names.length, '名字不重複');
  assert.deepStrictEqual(r.noBed, []); assert.deepStrictEqual(r.noLines, []);
  assert.ok(r.guards.length === 6 && r.guards.every(Boolean), '差役走得到牢房');
  assert.ok(r.wolves.length && r.wolves.every(Boolean), '狼在鎮外且進不了鎮');
  assert.ok(r.shopNoon.every(x => x.endsWith(':ok')), r.shopNoon.join());
  assert.ok(r.bedAt3[0] / r.bedAt3[1] >= .75, '凌晨三點多數人在床上');
  assert.ok(r.board, '委託榜打開後應列出委託');
  assert.ok(r.doorBlock <= 60, '有人堵在門口 ' + r.doorBlock + ' 分鐘');
  assert.deepStrictEqual(errs, []);
  console.log('town ok');
  await b.close();
})().catch(e => { console.error(e.message); process.exit(1); });
