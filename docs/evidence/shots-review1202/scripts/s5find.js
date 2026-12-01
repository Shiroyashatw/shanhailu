const res = [];
const tryit = async (seed, wx) => {
  await page.goto(G.base + '?seed=' + seed + '&fresh=1&origin=drifter&art=0'); await page.waitForSelector('[data-testid=town]');
  return await page.evaluate((wx) => { const g = SHL, S = g.state; SHL_TRIP._t.setMode('off'); if (wx) SHL_TIME._force({ wx }); g.toMap(); g.selectDest('chishi'); const p = g.travelPreview('chishi'); const t0 = S.t; g.travel(); const T = SHL._k.HOOKS.lastTrip; return { scene: S.scene, loc: S.loc, ev: S.event && (S.event.id || S.event.kind || S.event.title), dt: (S.t - t0) / 60, hours: p.hours, lostP: p.lostP, dead: !!S.dead, log: S.log.slice(-3).map((l) => l.text) }; }, wx);
};
let plain = null, ev = null, lost = null;
for (let seed = 20261202; seed < 20261262 && !(plain && ev && lost); seed++) {
  if (!plain || !ev) { const r = await tryit(seed, 'clear'); if (!ev && r.scene === 'event' && !r.dead) { ev = { seed, r }; } else if (!plain && r.scene !== 'event' && r.scene !== 'combat' && r.loc === 'chishi') plain = { seed, r }; }
  if (!lost) { const r = await tryit(seed, 'heavyfog'); if (r.loc === 'chishi' && r.dt > r.hours + 0.05 && r.scene !== 'event' && r.scene !== 'combat' && !r.dead) lost = { seed, r }; else res.push([seed, r.scene, r.dt, r.lostP]); }
}
return { plain, ev, lost, res: res.slice(0, 6) };
