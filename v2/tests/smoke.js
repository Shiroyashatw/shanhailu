const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });   // 跑條立刻完成（act.js）
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message + '\n' + (e.stack||'').split('\n').slice(0,4).join('\n')));
  await p.goto('file://' + require('path').resolve(__dirname, '../index.html') + '');
  await p.waitForTimeout(500);
  // reachability + schedule check
  const r1 = await p.evaluate(() => {
    closePanel(); const out = {};
    // reachability of every sched anchor and bed from start (as NPC)
    const bad = [];
    for (const d of NPCS) { const e = S.ents.find(x => x.def === d.id); for (const s of d.sched) { const pth = findPath(e, START_POS[0], START_POS[1], s[1], s[2], 9000); if (!pth) bad.push(d.id + '@' + s[1] + ',' + s[2]); } if (d.bed) { if (!findPath(e, START_POS[0], START_POS[1], d.bed[0], d.bed[1], 9000)) bad.push(d.id + ' bed'); } }
    for (const l of LAIRS) { if (!findPath(null, START_POS[0], START_POS[1], l.x, l.y, 9000)) bad.push('lair ' + l.x + ',' + l.y); }
    for (const k in CONT_INIT) { const x = k % MW, y = (k / MW) | 0; const e = S.ents[0]; if (!findPath(e, START_POS[0], START_POS[1], x, y, 9000)) bad.push('cont ' + x + ',' + y); }
    out.unreachable = bad;
    // simulate to 03:00 next day
    P._away = 1; while (S.t < 1440 + 180) { S.t += 2; for (const e of S.ents) if (!e.dead) npcTurn(e); if (S.t % 1440 === 360) dawn(); } P._away = 0;
    out.asleep = S.ents.filter(e => e.k === 'npc' && e.st === 's').map(e => e.def);
    out.awake = S.ents.filter(e => e.k === 'npc' && e.st !== 's').map(e => e.def + '@' + e.x + ',' + e.y);
    // to 19:30
    P._away = 1; while (S.t < 1440 + 19.5 * 60) { S.t += 2; for (const e of S.ents) if (!e.dead) npcTurn(e); if (S.t % 1440 === 360) dawn(); } P._away = 0;
    out.evening = S.ents.filter(e => e.k === 'npc').map(e => e.def + '@' + e.x + ',' + e.y + (ZN[K(e.x, e.y)] >= 0 ? ':' + BLD[ZN[K(e.x, e.y)]].id : ''));
    return out;
  });
  console.log(JSON.stringify(r1));
  // fuzz
  const r2 = await p.evaluate(() => {
    newGame(); closePanel(); const stats = { turns: 0, deaths: 0, arrests: 0, panels: 0, crimes: 0 };
    const acts = { pay: 0, jail: 0, resist: 0, bribe: 0 };
    for (let i = 0; i < 12000; i++) {
      if (PANEL) {
        stats.panels++;
        const bs = Array.from(panelEl.querySelectorAll('[data-act]:not(:disabled)'));
        let n = 0; while (PANEL && n++ < 4) { const bb = Array.from(panelEl.querySelectorAll('[data-act]:not(:disabled)')); if (!bb.length) break; const b = bb[Math.floor(Math.random() * bb.length)]; if (b.dataset.act === 'reset') continue; if (S.arrest) acts[b.dataset.act] = (acts[b.dataset.act]||0)+1; b.click(); }
        if (PANEL && !PANEL.locked) closePanel();
        continue;
      }
      if (S.over) { stats.deaths++; UI.death(); continue; }
      const r = Math.random();
      if (r < .8) { const d = DIRS[Math.floor(Math.random() * 4)]; tryMove(d[0], d[1], Math.random() < .03); }
      else if (r < .85) pickup(); else if (r < .87) rest(); else if (r < .9) { P.stance = Math.random() < .2 ? 1 : 0; }
      else if (r < .93) { // teleport somewhere walkable
        for (let t = 0; t < 50; t++) { const x = 2 + Math.floor(Math.random() * (MW - 4)), y = 2 + Math.floor(Math.random() * (MH - 4)); if (passable(x, y) && !entAt(x, y) && OB[K(x, y)] !== O.DOOR) { P.x = x; P.y = y; break; } } }
      else if (r < .95) { P.gold += 50; addItem('pick', 1); addItem('bread', 1); }
      else if (r < .97) { invPanel(); } else if (r < .98) interactObj(81, 19); else charPanel();
      stats.turns++;
    }
    stats.acts = acts; stats.day = day(); stats.karma = P.karma; stats.attr = P.attr; stats.prof = Object.fromEntries(Object.entries(P.prof).filter(([k, v]) => v.lv).map(([k, v]) => [k, v.lv])); stats.stolen = S.stats.stolen; stats.caught = S.stats.caught; stats.kills = S.stats.kills; stats.dead = S.ents.filter(e => e.dead).length; stats.saveLen = serialize().length;
    const ok = loadState(serialize()); stats.reload = ok;
    return stats;
  });
  console.log(JSON.stringify(r2));
  console.log('ERRS', JSON.stringify(errs.slice(0, 8), null, 1)); process.exitCode = errs.length ? 1 : 0;
  await b.close();
})();
