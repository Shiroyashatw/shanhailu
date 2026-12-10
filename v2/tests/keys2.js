// V2-LF 真按鍵第二輪（暗的一面）：只用鍵盤滑鼠、不開 ACT_FAST，Math.random 固定種子。evaluate 只讀狀態（找人、找路、看面板）。
// 流程：開場 → 找一個有差役看得到的鎮民，撞他、「下手」「扒竊」、點錢袋、下手（看跑條、看得到你的人頭上的眼睛）→ 被看見（紅「！」、喊人）
//       → 差役上前盤查接受搜查，或失手被苦主動手、走向差役（被抓）→ 到鎮衙找周里正自首（過堂）→ 左上的牢房小框（不跳面板）→ 牢裡走動、撞床睡到出獄（服刑）→ 自己走出牢門
//       → 再找一間沒人的屋子翻箱子偷拿一次（沒人看見：「沒有人注意到」、通緝值不動；扒竊得手率兩成多，不靠運氣）。
// 截圖到 /tmp/v2lf/keys2_NN_名稱.png（1280×800、deviceScaleFactor 2）。SHOTS=0 不截圖。
const { mk, nextStep } = require('./keylib');
const T = mk('keys2', '/tmp/v2lf'), ok = T.ok;

// 找下手的對象：鎮上醒著的一般鎮民（不是差役、店家、孩子），他旁邊一格空地；want 'guard'：那一格有人看得到（差役優先），'none'：除了他沒人看得到
const pickMark = (want) => {
  const vis = (x, y, not) => S.ents.filter(w => w !== not && !w.dead && w.k === 'npc' && w.st !== 's' && !w.follow && !DEF[w.def].fence && mdist(w, { x, y }) <= 9 && los(w.x, w.y, x, y));
  let best = null;
  for (const e of S.ents) {
    const d = DEF[e.def]; if (e.dead || e.k !== 'npc' || e.st === 's' || e.follow || e.down || !d || d.guard || d.shop || d.inn || d.job === 'kid' || d.fence || d.jailx || d.coach || !inTown(e.x, e.y) || e.stoleDay === stealDay() || !(e.gold > 0 || e.inv.length)) continue;   // 身上沒東西的（扒竊面板空的）不找
    for (const [dx, dy] of DIRS) {
      const x = e.x + dx, y = e.y + dy; if (!passable(x, y) || entAt(x, y) || ZN[K(x, y)] >= 0) continue;
      const ws = vis(x, y, e), g = ws.some(w => DEF[w.def].guard);
      if (want === 'guard' ? !ws.length : ws.length) continue;
      const s = mdist({ x, y }, P) - (g ? 40 : 0);   // 有差役看得到的優先
      if (!best || s < best.s) best = { id: e.id, n: eName(e), at: [x, y], s, ws: ws.length };
    }
  }
  return best;
};
// 有沒有人對你的壞事起反應：紅「！」（喊人、差役在找你）、黃「？」（看見了沒喊）
const reacted = () => S.ents.filter(e => !e.dead && ((e._rep > S.t) || (DEF[e.def] && DEF[e.def].guard && (e._call || e._law)) || (e._mk && e._mk.until > performance.now() && ['warn', 'sus'].includes(e._mk.c)))).map(e => eName(e) + (e._mk ? e._mk.c : e._rep > S.t ? '喊人' : '差役'));

// 對 id 下手：撞他 → 下手 → 扒竊 → 點錢袋 → 下手；回傳跑條中有沒有截到、結果
async function steal(p, id, name) {
  if (!await T.bumpEnt(id)) return { err: '撞不到 ' + name };
  const note = await p.evaluate(() => { const b = Array.from(document.querySelectorAll('#onmap .hb')).find(b => b.dataset.act === 'crime'); return b ? b.dataset.tip : ''; });
  if (!await T.hb('下手')) { await T.esc(); return { err: '沒有下手的按鈕' }; }
  await T.shot(name + '_head');
  if (!await T.hb('扒竊')) { await T.esc(); return { err: '沒有扒竊的按鈕' }; }
  const cell = p.locator('#panel .gc[data-arg^="h"]').first();
  if (!await cell.waitFor({ timeout: 5000 }).then(() => 1, () => 0)) { await T.esc(); return { err: '他身上沒東西：' + await T.title() }; }
  await cell.click(); await T.shot(name + '_steal_panel');
  const w0 = await p.evaluate(() => lawSt().w), g0 = await p.evaluate(() => P.gold + P.inv.reduce((a, i) => a + i.n, 0)), l0 = await p.evaluate(() => S.log.length);
  await p.locator('#panel [data-act="take"]').click();
  // 跑條：面板關掉、人物頭上一圈、看得到你的人頭上有眼睛
  await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));   // EYES 每一格畫面才算（act.js actPre）：等兩格再讀
  const ring = await p.evaluate(() => ({ act: !!ACT && ACT.crime, panel: !!PANEL, eyes: (typeof EYES !== 'undefined' && EYES) ? EYES.length : 0 }));
  if (process.env.SHOTS !== '0') await p.screenshot({ path: `/tmp/v2lf/keys2_ring_${name}.png` });
  await T.idle();
  const after = await p.evaluate(([l0]) => ({ log: S.log.slice(l0).map(l => l.t), w: lawSt().w, pend: !!lawSt().pend, react: null }), [l0]);
  after.react = await p.evaluate(reacted);
  return { note, ring, w0, got: (await p.evaluate(() => P.gold + P.inv.reduce((a, i) => a + i.n, 0))) > g0, ...after };
}

(async () => {
  const t0 = Date.now(); T.limit(1800); const p = await T.open();
  // 1. 開場面板：滑鼠按「出門看看」
  ok(/醒來/.test(await T.title()), '開場面板：' + await T.title()); await T.shot('start');
  await T.opt('出門看看'); ok(!await T.title(), '按「出門看看」關掉開場面板');

  // 2. 被看見的一次：找差役看得到的鎮民下手，直到有人喊或差役看見
  let r = null, tries = 0;
  for (; tries < 10; tries++) {
    const m = await p.evaluate(pickMark, 'guard'); if (!m) { await T.press('Space'); continue; }
    await T.walkTo(m.at); r = await steal(p, m.id, 'seen' + tries);
    if (r.err) { console.log('     ' + r.err); continue; }
    console.log(`     對${m.n}下手（${r.note}）：${r.log.join('｜')}`);
    if (r.w > r.w0 || r.pend) break;
  }
  ok(r && r.ring && r.ring.act && !r.ring.panel, `按下手：面板關掉、頭上跑條（壞事的紫色圈）`);
  ok(r && r.ring && r.ring.eyes > 0, `跑條時看得到你的人頭上有眼睛（${r && r.ring && r.ring.eyes} 人）`);
  ok(r && (r.w > r.w0 || r.pend), `被看見了（第 ${tries + 1} 個人；通緝值 ${r && r.w0}→${r && r.w}${r && r.pend ? '，差役親眼看見' : ''}）`);
  ok(r && r.react && r.react.length > 0, '看見的人有反應：' + (r && r.react.join('、')));
  await T.shot('seen');

  // 3. 被抓。得手又被看見（身上有贓物）：差役上前盤查。失手被苦主當場抓住（身上沒贓物）：他會動手，差役只被喊過來。
  // 都不還手，往差役那邊走（玩家會這麼做），血少先喝藥
  const loot = await p.evaluate(() => hasStolen() || !!lawSt().pend);   // 身上有贓物，或差役親眼看見（pend）：都是差役上前盤查
  const arrested = () => !!S.arrest || (PANEL && /盤查|緝拿/.test(panelEl.querySelector('h2').textContent));
  const calm = () => !S.ents.some(e => !e.dead && e.k === 'npc' && e.st === 'h' && mdist(e, P) <= 3) && S.ents.some(e => !e.dead && DEF[e.def] && DEF[e.def].guard && mdist(e, P) <= 4);
  let caught = false, hits = 0;
  for (let i = 0; i < 150 && !(caught = await p.evaluate(loot ? arrested : calm)); i++) {
    await T.alive(); const s = await T.st();
    if (s.hp < s.mhp * .4 && await T.count('pot_hp')) { await T.useItem('pot_hp', '用'); hits++; continue; }
    if (await T.title()) { await p.keyboard.press('Escape'); continue; }
    const g = await p.evaluate(() => { const g = nearestGuard(P.x, P.y); return g && [g.x, g.y]; });
    const st = g && await p.evaluate(nextStep, [g[0], g[1], 1]);
    await T.press(st && st.dx !== undefined ? T.KEY[st.dx + ',' + st.dy] : 'Space');
  }
  if (hits) console.log(`     等差役的路上喝了 ${hits} 次藥`);
  if (loot) {
    ok(caught, '被差役盤查（身上有贓物或他親眼看見）：' + await T.title()); await T.shot('check');
    if (caught) { ok(await T.opt('接受搜查'), '按「接受搜查」'); await T.idle(); }
  } else { ok(caught, '失手被苦主抓住：他動手、喊來差役；差役走到身邊（身上沒贓物，不盤查）'); await T.shot('guard_came'); }
  const w3 = await p.evaluate(() => ({ w: lawSt().w, t: P.wanted, st: P.inv.filter(i => i.st).length }));
  ok(w3.t >= 1 && !w3.st, `記了罪、身上沒有贓物（通緝 ${w3.t} 檔、${w3.w}）`); await T.shot('charged');

  // 4. 過堂：到鎮衙找周捕頭，頭上的「鎮衙」→ 自首 → 判決
  const zhou = await p.evaluate(() => { const e = S.ents.find(e => e.def === 'np_zhou' && !e.dead); return e && e.id; });
  ok(await T.bumpEnt(zhou), '撞周捕頭，頭上出按鈕'); await T.shot('zhou');
  await T.hb('鎮衙'); ok(/善惡/.test(await T.title()), '按「鎮衙」開官府的面板：' + await T.title()); await T.shot('yamen');
  await T.opt('自首'); if (/自首/.test(await T.title())) { await T.shot('surrender'); await T.opt('自首'); }   // 差役問一句的那一關（有就按）
  const C = await p.evaluate(() => { const C = lawSt().case; return C && { v: C.verdict, d: C.days, stage: C.stage, end: C.end - S.t }; });
  const box = await p.evaluate(() => { const b = document.getElementById('jailbox'); return b.hidden ? '' : b.innerText.replace(/\s+/g, ' '); });
  ok(C && !await T.title() && box.includes(C.v === 'jail' ? `坐牢 ${C.d} 天` : ''), `過堂判決：${C && C.v} ${C && C.d} 天，沒跳面板，左上的框：${box}`);
  ok(/你向差役自首：罪名「/.test(await T.lastLog()), '日誌寫明為什麼關進來：' + await T.lastLog()); await T.shot('verdict');

  // 5. 服刑（V2-BA）：在牢裡走一走，撞床「睡到出獄」，直到牢門開了
  const d5 = (await T.st()).day;
  const cells = await p.evaluate(() => { const s = new Set([K(P.x, P.y)]), q = [[P.x, P.y]], bed = []; while (q.length) { const [x, y] = q.shift(); for (const [dx, dy] of DIRS) { const nx = x + dx, ny = y + dy, k = K(nx, ny); if (s.has(k)) continue; if (OB[k] === O.BED) bed.push([nx, ny]); if (passable(nx, ny) && OB[k] !== O.DOOR) { s.add(k); q.push([nx, ny]); } } } return { n: s.size, far: [...s].map(k => [k % MW, (k / MW) | 0]).sort((a, b) => (b[0] - P.x) ** 2 + (b[1] - P.y) ** 2 - (a[0] - P.x) ** 2 - (a[1] - P.y) ** 2)[0], bed: bed[0] }; });
  ok(await T.walkTo(cells.far) && await p.evaluate(() => inCell()), `在牢裡用方向鍵走動（牢房 ${cells.n} 格）`);
  for (let i = 0; i < 6 && await p.evaluate(() => !!lawSt().case); i++) {
    await T.bumpObj(cells.bed); const l = p.locator('#onmap .om .opt:not([disabled])', { hasText: '睡到出獄' }).first();
    if (await l.count()) await l.click(); else await T.press('Digit1');
    await T.idle(); if (i === 0) await T.shot('jail_wait');
  }
  const s5 = await T.st();
  ok(await p.evaluate(() => !lawSt().case && !S.over && lawSt().w === 0 && !P.wanted), `刑滿出獄、案子了結（第 ${d5}→${s5.day} 日 ${s5.hh}）：` + await T.lastLog());
  ok(await p.evaluate(() => getComputedStyle(document.getElementById('a-yield')).display === 'none'), '出獄後沒有「向差役自首」鈕'); await T.shot('released'); await T.esc();
  const out = await p.evaluate(() => { const b = BLD[BIDX[jailOf().b]], d = b.doors.find(x => !x[2].inner); return [d[0], d[1] + 1]; });
  ok(await T.walkTo(out), '自己走出牢門、走出鎮衙'); await T.shot('outside');

  // 6. 沒被看見的一次：找一間沒人在的屋子，門推得開，翻箱子拿一樣（跑條「偷拿」；扒竊兩成多的得手率，失手就被苦主抓，這裡不靠運氣）
  const pickChest = () => { let best = null;
    for (const [k0, c] of Object.entries(S.cont)) { const k = +k0, x = k % MW, y = (k / MW) | 0;
      if (!(c.z >= 0) || c.free || c.holy || !c.items.length || !inTown(x, y) || !BLD[c.z]) continue;
      if (S.ents.some(e => !e.dead && e.k === 'npc' && ZN[K(e.x, e.y)] === c.z)) continue;
      const d = BLD[c.z].doors.find(d => !d[2].inner); if (!d || lockFor(K(d[0], d[1]))) continue;
      const s = Math.abs(x - P.x) + Math.abs(y - P.y); if (!best || s < best.s) best = { k, at: [x, y], s, n: BLD[c.z].n }; }
    return best; };
  let ch = null;
  for (let i = 0; i < 60 && !(ch = await p.evaluate(pickChest)); i++) await T.press('Space');
  ok(!!ch, '找到一間沒人在的屋子：' + (ch && ch.n));
  if (ch) {
    await T.bumpObj(ch.at); ok(await p.evaluate(() => !!PANEL && !!panelEl.querySelector('.gc[data-arg^="c"]')), '撞箱子開面板：' + await T.title()); await T.shot('chest');
    const w6 = await p.evaluate(() => lawSt().w), n6 = await p.evaluate(() => P.inv.filter(i => i.st).length), l6 = await p.evaluate(() => S.log.length);
    const pre6 = await p.evaluate(reacted);   // 下手前就在追人的差役（身上還帶著通緝）不算這次偷拿驚動的
    await p.locator('#panel .gc[data-arg^="c"]').first().click(); await p.locator('#panel [data-act="take"]').click();
    const ring = await p.evaluate(() => !!ACT && ACT.crime && !PANEL);
    if (process.env.SHOTS !== '0') await p.screenshot({ path: '/tmp/v2lf/keys2_ring_chest.png' });
    await T.idle();
    const r6 = await p.evaluate(([l6]) => ({ log: S.log.slice(l6).map(l => l.t), w: lawSt().w, st: P.inv.filter(i => i.st).length }), [l6]);
    console.log('     ' + r6.log.join('｜'));
    ok(ring, '按拿走：面板關掉、頭上跑條「偷拿」');
    ok(r6.st > n6 && r6.w === w6, `拿到了（帶記號的贓物 ${n6}→${r6.st}），通緝值沒動（${w6}）`);
    ok(r6.log.some(l => /沒有人(看見|注意到)/.test(l)), '跑完寫「沒有人看見」');
    { const chk = await p.evaluate(() => S.ents.filter(e => DEF[e.def] && DEF[e.def].guard && e._law && guardMode(e) === 'check').map(e => eName(e) + '差役'));   // 剛出獄身上帶著通緝：差役照例過來盤查，不是這次偷拿驚動的
      const who = (await p.evaluate(reacted)).filter(n => !pre6.includes(n) && !chk.includes(n)); if (pre6.length || chk.length) console.log('     跟這次偷拿無關的差役：' + pre6.concat(chk).join('、')); ok(!who.length, '沒有人頭上起紅「！」或黃「？」' + (who.length ? '：' + who.join('、') : '')); } await T.shot('quiet_done'); await T.esc();
  }

  ok(!T.errs.length, '沒有錯誤 ' + T.errs.join(' | '));
  console.log(`keys2 ${T.fail ? 'FAIL' : 'ok'}（${T.checks} 條，${((Date.now() - t0) / 1000).toFixed(1)} 秒，截圖 ${T.shots} 張）`);
  await T.close(); process.exit(T.fail ? 1 : 0);
})().catch(e => { console.log('FAIL 丟出 ' + (e.stack || e)); process.exit(1); });
