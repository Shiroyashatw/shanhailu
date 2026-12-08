// V2-B 灰窯鎮地圖與鎮民的檢查:node v2/tests/town.js
const { chromium } = require('playwright');
const assert = require('assert');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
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
    out.noBed = NPCS.filter(d => !d.bed && !(d.guard && d.sched.length === 1)).map(d => d.id);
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
  assert.deepStrictEqual(r.size, [112, 80]);
  assert.ok(r.groundMs < 1000, '地表生成要在一秒內');
  assert.ok(r.blds.every(x => x === 'ok'), r.blds.join());
  assert.ok(r.start.nearInnDoor <= 3 && r.start.outside, '開局在客棧門口');
  assert.ok(r.count >= 22 && r.count <= 26, '鎮民人數');
  assert.strictEqual(new Set(r.names).size, r.names.length, '名字不重複');
  assert.deepStrictEqual(r.noBed, []); assert.deepStrictEqual(r.noLines, []);
  assert.ok(r.guards.length === 4 && r.guards.every(Boolean), '差役走得到牢房');
  assert.ok(r.wolves.length && r.wolves.every(Boolean), '狼在鎮外且進不了鎮');
  assert.ok(r.shopNoon.every(x => x.endsWith(':ok')), r.shopNoon.join());
  assert.ok(r.bedAt3[0] / r.bedAt3[1] >= .75, '凌晨三點多數人在床上');
  assert.ok(r.board, '委託榜打開後應列出委託');
  assert.ok(r.doorBlock <= 60, '有人堵在門口 ' + r.doorBlock + ' 分鐘');
  assert.deepStrictEqual(errs, []);
  console.log('town ok');
  await b.close();
})().catch(e => { console.error(e.message); process.exit(1); });
