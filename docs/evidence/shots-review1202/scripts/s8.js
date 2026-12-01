delete require.cache[require.resolve('./h.js')]; const H = require('./h.js');
const ZONES = ['lawstrip', 'karma-tier', 'wanted-tier', 'favor-note', 'reps', 'statuses', 'hp', 'food', 'fat', 'silver', 'clock', 'citybar', 'pack', 'event', 'log'];
const zones = (page) => page.evaluate((Z) => { const o = {}; Z.forEach((k) => { const e = document.querySelector('[data-testid=' + k + ']'); o[k] = e ? e.innerText.replace(/\s+/g, ' ').trim().slice(0, 400) : null; }); o._tids = Array.from(new Set(Array.from(document.querySelectorAll('[data-testid]')).map((e) => e.dataset.testid))).sort(); o._floaters = Array.from(document.querySelectorAll('.toast, .float, .fx, .pop, .flash, [class*=toast], [class*=notice]')).map((e) => e.className + ':' + e.textContent.trim().slice(0, 40)); return o; }, ZONES);
const dump = (page) => page.evaluate(() => ({ scene: SHL.state.scene, dead: !!SHL.state.dead, hp: SHL.state.hp, ev: SHL.state.event && { seen: SHL.state.event.seen, down: SHL.state.event.down, result: SHL.state.event.result }, opts: Array.from(document.querySelectorAll('[data-testid^=ev-], [data-testid^=act-], [data-testid=btn-ev-done], [data-testid=btn-loot-done]')).filter((e) => !e.disabled && e.getBoundingClientRect().width > 0).map((e) => e.dataset.testid) }));
async function attempt(seed) {
  return H.video(G, async (page, mark) => {
    const R = { seed, steps: [] };
    await H.boot(page, G.base, seed);
    await page.evaluate(() => { const S = SHL.state; S.t = Math.floor(S.t / 1440) * 1440 + 22 * 60; SHL._k.emit(); }); await page.waitForTimeout(2000);
    R.clock = await page.evaluate(() => document.querySelector('[data-testid=clock]').textContent.trim());
    await H.clickSel(page, '[data-testid=o3-acts]'); await page.waitForTimeout(400);
    await H.clickSel(page, '[data-testid=hand-pass]'); await page.waitForTimeout(700);
    let d = await dump(page); const ps = d.opts.filter((o) => /^ev-p:/.test(o)); if (!ps.length) { R.fail = 'no target'; return R; }
    R.targets = ps.length; await H.clickSel(page, '[data-testid="' + ps[ps.length - 1] + '"]'); await page.waitForTimeout(700);
    d = await dump(page); R.seenAtPick = d.ev && d.ev.seen; R.target = await page.evaluate(() => (SHL.state.event.dyn || {}).title);
    await H.clickSel(page, '[data-testid=ev-fight]'); await page.waitForTimeout(1200);
    R.enemies = await page.evaluate(() => SHL.state.combat ? SHL.state.combat.enemies.map((e) => e.id) : null);
    let rounds = 0;
    for (let i = 0; i < 160; i++) {
      d = await dump(page);
      if (d.dead) { R.fail = 'dead'; return R; }
      if (d.scene === 'combat') { const a = d.opts.filter((o) => /^act-/.test(o) && o !== 'act-retreat'); if (a.length) { await H.clickSel(page, '[data-testid="' + a[0] + '"]'); rounds++; } await page.mouse.move(640, 700); await page.waitForTimeout(650); continue; }
      if (d.opts.includes('btn-loot-done')) { await H.clickSel(page, '[data-testid=btn-loot-done]'); await page.waitForTimeout(800); continue; }
      if (d.opts.includes('ev-kill')) break;
      await page.waitForTimeout(400);
    }
    R.rounds = rounds; d = await dump(page); if (!d.opts.includes('ev-kill')) { R.fail = 'no kill option: ' + JSON.stringify(d); return R; }
    R.seen = d.ev.seen; R.downOpts = await page.evaluate(() => Array.from(document.querySelectorAll('[data-testid^=ev-]')).map((e) => e.textContent.replace(/\s+/g, ' ').trim()));
    await page.mouse.move(640, 700); await page.waitForTimeout(2500);
    R.before = await zones(page); R._shotBefore = await page.screenshot({ type: 'png' });
    await page.evaluate(() => { const M = window.__mo = { t0: null, ev: [], raf: [] }; document.addEventListener('click', (e) => { if (M.t0 === null && e.target.closest && e.target.closest('[data-testid=ev-kill]')) { M.t0 = performance.now(); const f = (t) => { M.raf.push(Math.round(performance.now() - M.t0)); if (M.raf.length < 240) requestAnimationFrame(f); }; requestAnimationFrame(f); } }, true);
      new MutationObserver((recs) => { if (M.t0 === null) return; const t = Math.round(performance.now() - M.t0); recs.forEach((r) => { let n = r.target.nodeType === 1 ? r.target : r.target.parentElement; const z = n && n.closest ? n.closest('[data-testid]') : null; M.ev.push([t, z ? z.dataset.testid : (n && n.className ? '.' + String(n.className).split(' ')[0] : (n ? n.tagName : '?')), r.type]); }); }).observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true }); });
    R.clipFrom = mark(); await page.waitForTimeout(1500);
    await H.clickSel(page, '[data-testid=ev-kill]'); await page.mouse.move(640, 700); await page.waitForTimeout(3000);
    R.after = await zones(page); R._shotAfter = await page.screenshot({ type: 'png' });
    const M = await page.evaluate(() => window.__mo); const reg = {}; M.ev.forEach(([t, z]) => { if (!reg[z]) reg[z] = { firstMs: t, lastMs: t, n: 0 }; reg[z].lastMs = t; reg[z].n++; });
    R.feedback = { firstDomChangeMs: M.ev.length ? M.ev[0][0] : null, firstFrameAfterClickMs: M.raf[0], firstFrameAfterDomChangeMs: M.ev.length ? M.raf.find((t) => t >= M.ev[0][0]) : null, lastDomChangeWithin3sMs: M.ev.length ? M.ev[M.ev.length - 1][0] : null, mutationRegions: reg };
    R.resultText = await page.evaluate(() => { const e = document.querySelector('[data-testid=event]'); return e ? e.innerText.replace(/\s+/g, ' ').trim().slice(0, 300) : null; });
    R.newLog = await page.evaluate(() => SHL.state.log.slice(-6).map((l) => l.text));
    R.law = await page.evaluate(() => ({ karma: SHL.state.karma && { k: SHL.state.karma.k, tier: SHL.state.karma.tier }, wanted: JSON.parse(JSON.stringify(SHL.state.wanted || {})) }));
    if ((await dump(page)).opts.includes('btn-ev-done')) { await H.clickSel(page, '[data-testid=btn-ev-done]'); await page.mouse.move(640, 700); await page.waitForTimeout(3000); R.street = await zones(page); R._shotStreet = await page.screenshot({ type: 'png' }); R.sceneAfter = await page.evaluate(() => SHL.state.scene); }
    R.clipTo = mark();
    return R;
  });
}
const fs = require('fs'), path = require('path');
const diff = (a, b) => { const o = {}; ZONES.forEach((k) => { if (a[k] !== b[k]) o[k] = { before: a[k], after: b[k] }; }); o.testidsAdded = b._tids.filter((t) => !a._tids.includes(t)); o.testidsRemoved = a._tids.filter((t) => !b._tids.includes(t)); o.floaters = b._floaters; return o; };
const out = { item: 'S8', note: '灰窯鎮黑夜 22:00（用 page.evaluate 直接把 S.t 設到當天 22:00，不經時間結算）。流程全用滑鼠：右上小鈕展開→「對路人下手」→挑名單最後一個人→「動手」→戰鬥一路按第一個可用的攻擊→戰利品「繼續」→「殺」→「繼續」回街上。有沒有人看見是遊戲自己擲的（街上黑夜在場機率 0.6）；換種子重開到兩種各拿到一次，失敗的嘗試列在 attempts。時間 0＝「殺」那顆鈕的 click；MutationObserver 看整個 body 的 DOM 變化，feedback.firstDomChangeMs＝第一個變化、firstFrameAfterDomChangeMs＝那之後第一個 rAF（畫面上看得到的時刻）。changesOtherThanLog＝結算前後各區塊文字的差異（日誌以外）。', attempts: [] };
let got = { seen: null, unseen: null };
for (let seed = 20261210; seed < 20261250 && !(got.seen && got.unseen); seed++) {
  let V; try { V = await attempt(seed); } catch (e) { out.attempts.push({ seed, fail: String(e).slice(0, 200) }); continue; }
  const R = V.ret; out.attempts.push({ seed, fail: R.fail || null, seen: R.seen, seenAtPick: R.seenAtPick, enemies: R.enemies, rounds: R.rounds });
  if (R.fail) continue; const key = R.seen ? 'seen' : 'unseen'; if (got[key]) continue;
  for (const [nm, b] of [['before', R._shotBefore], ['after', R._shotAfter], ['street', R._shotStreet]]) { if (b) fs.writeFileSync(path.join(H.OUT, 'S8_' + key + '_' + nm + '.png'), b); delete R['_shot' + nm[0].toUpperCase() + nm.slice(1)]; }
  R.changesOtherThanLog = diff(R.before, R.after); delete R.changesOtherThanLog.log; R.changesBackOnStreet = R.street ? diff(R.before, R.street) : null;
  R.logBefore = R.before.log; R.logAfter = R.after.log; delete R.before; delete R.after; delete R.street;
  R.video = V.cut('S8_' + key + '.mp4', R.clipFrom, Math.min(R.clipTo, R.clipFrom + 12));
  got[key] = R; out[key] = R;
}
H.json('S8.json', out);
return JSON.stringify({ attempts: out.attempts, seen: got.seen && { fb: got.seen.feedback, ch: got.seen.changesOtherThanLog, st: got.seen.changesBackOnStreet, res: got.seen.resultText, log: got.seen.newLog, law: got.seen.law }, unseen: got.unseen && { fb: got.unseen.feedback, ch: got.unseen.changesOtherThanLog, res: got.unseen.resultText, log: got.unseen.newLog, law: got.unseen.law } }, null, 1);
