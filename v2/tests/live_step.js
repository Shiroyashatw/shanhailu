// V2-1J 回歸：玩家擋在下一步、旁邊另一條路上有睡著的人時，stepTo 不可以互相重找到堆疊爆掉
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.NO_TUT = 1; });
  await p.goto('file://' + require('path').resolve(__dirname, '../index.html') + ''); await p.waitForTimeout(2500);
  const r = await p.evaluate(() => {
    closePanel(); const es = S.ents.filter(e => e.k === 'npc' && !e.dead && !e.follow); let n = 0, err = '';
    // 找一個人，讓他的下一步是玩家、玩家旁邊的另一格擺一個睡著的人，連叫 stepTo
    for (const e of es.slice(0, 60)) { for (const [dx, dy] of DIRS) { const x = e.x + dx, y = e.y + dy; if (!passable(x, y) || entAt(x, y)) continue;
      const o = es.find(q => q !== e && Math.abs(q.x - e.x) + Math.abs(q.y - e.y) > 6); if (!o) continue;
      const P0 = [P.x, P.y], o0 = [o.x, o.y, o.st]; P.x = x; P.y = y;
      const d2 = DIRS.map(([a, c]) => [e.x + a, e.y + c]).find(([a, c]) => passable(a, c) && !entAt(a, c) && !(a === x && c === y)); if (!d2) { P.x = P0[0]; P.y = P0[1]; continue; }
      o.x = d2[0]; o.y = d2[1]; o.st = 's'; e._path = null;
      try { for (let i = 0; i < 4; i++) stepTo(e, x + dx * 6, y + dy * 6); n++; } catch (ex) { err = String(ex).slice(0, 80); }
      P.x = P0[0]; P.y = P0[1]; o.x = o0[0]; o.y = o0[1]; o.st = o0[2]; if (err) return { n, err }; break; } }
    return { n, err };
  });
  console.log(JSON.stringify(r)); await b.close(); if (r.err || !r.n) { console.log('FAIL ' + (r.err || '沒試到')); process.exit(1); } console.log('live_step ok');
})();
