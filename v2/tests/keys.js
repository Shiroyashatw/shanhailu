// 真鍵盤滑鼠走主線：從開局玩到第 3 天。只用 page.keyboard／page.mouse；evaluate 只讀狀態（找路、看面板標題、量數字），不叫遊戲函式。
// 不開 ACT_FAST：跑條（採集、生火）照真的時間等它跑完。亂數用固定種子（addInitScript 換掉 Math.random），每次走一樣的路。
// 每一步截圖到 /tmp/v2ke/keys_NN_名稱.png（1280×800、deviceScaleFactor 2）。SHOTS=0 不截圖。
// 流程：開場面板 → 錢四海買火折子 → 委託榜接「獵殺山豬」→ 出南門 → 採止血草 → 往西南找山豬打一場 → 撞樹撿柴、生火露宿 → 回鎮交差 → 重新整理讀檔 → 客棧住到第 3 天
const { chromium } = require('playwright');
const fs = require('fs');
const URL = 'file://' + require('path').resolve(__dirname, '../index.html');
const KEY = { '0,-1': 'ArrowUp', '0,1': 'ArrowDown', '-1,0': 'ArrowLeft', '1,0': 'ArrowRight' };
const SHOTS = process.env.SHOTS !== '0', DIR = '/tmp/v2ke';
let fail = 0, shotN = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; return c; };
// 下一步往哪走：避開人的 BFS（玩家看得見人，會繞過去）；near：走到相鄰就算到
const nextStep = ([x, y, near]) => {
  if (PANEL) return { panel: panelEl.querySelector('h2').textContent };
  const d = Math.abs(P.x - x) + Math.abs(P.y - y); if (d === 0 || (near && d <= 1)) return { done: 1 };
  const prev = new Int32Array(MW * MH).fill(-2), s = K(P.x, P.y), q = [s]; prev[s] = -1;
  for (let h = 0; h < q.length; h++) { const c = q[h], cx = c % MW, cy = (c / MW) | 0;
    for (const dd of DIRS) { const nx = cx + dd[0], ny = cy + dd[1]; if (!inb(nx, ny)) continue; const nk = K(nx, ny); if (prev[nk] !== -2) continue;
      const first = () => { let k = nk; while (prev[k] !== s) k = prev[k]; return { dx: k % MW - P.x, dy: ((k / MW) | 0) - P.y }; };
      if (!near && nx === x && ny === y) { prev[nk] = c; return first(); }
      if (!passable(nx, ny) || entAt(nx, ny)) continue; prev[nk] = c; q.push(nk);
      if (near && Math.abs(nx - x) + Math.abs(ny - y) <= 1) return first(); } }
  return { nopath: 1 };
};
const state = (p) => p.evaluate(() => ({ x: P.x, y: P.y, t: S.t, day: day(), hh: hhmm(S.t % 1440), hp: Math.round(P.hp), mhp: maxHp(), gold: P.gold, sat: Math.round(P.sat), fat: Math.round(P.fat), map: CUR_MAP, act: !!ACT, head: !!HEAD, panel: PANEL ? panelEl.querySelector('h2').textContent : '' }));
const title = (p) => p.evaluate(() => PANEL ? panelEl.querySelector('h2').textContent : '');
const count = (p, id) => p.evaluate((id) => P.inv.filter(i => i.id === id).reduce((a, i) => a + i.n, 0), id);
const opt = (p, txt) => p.locator('#panel .opt', { hasText: txt }).first().click();
const hb = async (p, txt) => { for (let i = 0; i < 12 && await p.evaluate(() => headWait()); i++) await p.keyboard.press('Space');   // 話還沒講完：圓鈕藏著，先按到最後一句
  await p.locator('#onmap .hb', { hasText: txt }).first().click(); };   // 人頭上的按鈕
const idle = async (p) => { for (let i = 0; i < 60 && await p.evaluate(() => !!ACT || playerBusy(performance.now())); i++) await p.waitForTimeout(100); await p.waitForTimeout(120); };   // 等跑條、走路動畫跑完
async function shot(p, name) { shotN++; if (!SHOTS) return; await p.waitForTimeout(250); await p.screenshot({ path: `${DIR}/keys_${String(shotN).padStart(2, '0')}_${name}.png` }); }
// 倒下（S.over）：印失敗、立刻結束（V2-LF：原本會在「路上開了面板：你倒下了」裡打轉）
async function alive(p) { if (await p.evaluate(() => !!S.over)) { ok(false, '你倒下了：' + await p.evaluate(() => S.log.slice(-4).map(l => l.t).join('｜'))); console.log('keys FAIL'); process.exit(1); } }
// 打附近的野獸（夜警、回鎮路上撞見）：Q 握緊、撞上去；血少喝金創藥。最多 300 步
async function fightNear(p, r, all) {   // all：連沒發現你的也打（dangerNear 不看牠有沒有發現你，6 格內看得到就不給睡）
  const foe = () => p.evaluate(([r, all]) => { const e = S.ents.filter(e => !e.dead && isHostile(e) && (all || e.aw) && mdist(e, P) <= r).sort((a, b) => mdist(a, P) - mdist(b, P))[0]; return e ? [e.x, e.y, mdist(e, P)] : null; }, [r, !!all]);
  if (!await foe()) return 0; if (!await p.evaluate(() => P.stance === 1)) { await p.keyboard.press('KeyQ'); await idle(p); }
  let n = 0;
  for (let i = 0; i < 300; i++, n++) {
    await alive(p); const f = await foe(); if (!f) break; if (await title(p)) { await p.keyboard.press('Escape'); continue; }
    const s = await state(p); if (s.hp < s.mhp * .35 && await count(p, 'pot_hp')) { await useItem(p, 'pot_hp', '用'); continue; }
    if (f[2] === 1) { await p.keyboard.press(KEY[(f[0] - s.x) + ',' + (f[1] - s.y)]); await idle(p); continue; }
    const st = await p.evaluate(nextStep, [f[0], f[1], 1]); if (st.dx === undefined) break;   // 走不過去（隔著水、牆）：不追
    await p.keyboard.press(KEY[st.dx + ',' + st.dy]); await idle(p);
  }
  if (await p.evaluate(() => P.stance === 1)) { await p.keyboard.press('KeyQ'); await idle(p); }
  return n;   // 0＝沒打到（走不過去）：呼叫的人照常走路，不要原地空轉
}
async function walkTo(p, xy, near, fight) {
  for (let g = 0; g < 900; g++) {
    await alive(p);
    if (process.env.VERBOSE && g && g % 60 === 0) console.log('     走了', g, '步', JSON.stringify(await state(p)), await p.evaluate(() => S.log.slice(-2).map(l => l.t).join('｜')));
    const s = await p.evaluate(nextStep, [xy[0], xy[1], near]); if (s.done) return true;
    if (s.panel) { console.log('     （路上開了面板：' + s.panel + '）'); await p.keyboard.press('Escape'); await p.waitForTimeout(100); continue; }
    if (s.nopath) { await p.keyboard.press('Space'); await p.waitForTimeout(100); continue; }
    if (fight && await fight()) continue;
    await p.keyboard.press(KEY[s.dx + ',' + s.dy]); await p.waitForTimeout(70); await idle(p);
  }
  return false;
}
// 滑鼠點地面：畫面上看得到的那一格，點下去自己走過去（input.js 的 auto）；看不到就點路上最遠一格看得到的
async function clickWalk(p, xy) {
  for (let g = 0; g < 30; g++) {
    const c = await p.evaluate(([x, y]) => {
      if (P.x === x && P.y === y) return null;
      const path = findPath(null, P.x, P.y, x, y, 6000); if (!path) return 'nopath';
      const r = cv.getBoundingClientRect(), scr = (q) => [r.left + ((q[0] * 16 + 8) - camx) * zoom / dpr, r.top + ((q[1] * 16 + 8) - camy) * zoom / dpr];
      const inView = ([sx, sy]) => sx > 380 && sx < 1080 && sy > 180 && sy < 660;   // 避開左上狀態框、右上時鐘與小地圖、下方按鈕
      const pts = [[x, y], ...path.slice().reverse()].map(q => Array.isArray(q) ? q : [q % MW, (q / MW) | 0]);
      for (const q of pts) { const s = scr(q); if (inView(s)) return s; }
      return 'noview';
    }, xy);
    if (c === null) return true; if (typeof c === 'string') return false;
    await p.mouse.click(c[0], c[1]); for (let i = 0; i < 80 && await p.evaluate(() => !!auto); i++) await p.waitForTimeout(100); await idle(p);
  }
  return false;
}
// 走到某人旁邊、用方向鍵撞他，他頭上冒出按鈕
async function bump(p, def, re) {
  for (let i = 0; i < 10; i++) {
    const xy = await p.evaluate((def) => { const e = S.ents.find(e => e.def === def); return [e.x, e.y]; }, def);
    await walkTo(p, xy, 1);
    const d = await p.evaluate((xy) => [xy[0] - P.x, xy[1] - P.y], xy);
    if (KEY[d.join(',')]) { await p.keyboard.press(KEY[d.join(',')]); await p.waitForTimeout(250); }
    const t = await p.evaluate(() => HEAD && HEAD.e ? eName(HEAD.e) : PANEL && panelEl.querySelector('h2').textContent);
    if (t && re.test(t)) return true; if (t) await p.keyboard.press('Escape');
  }
  return false;
}
// 撞一格物件（相鄰才撞得到）
async function bumpObj(p, xy) {
  await walkTo(p, xy, 1); const d = await p.evaluate((xy) => [xy[0] - P.x, xy[1] - P.y], xy);
  if (!KEY[d.join(',')]) return false; await p.keyboard.press(KEY[d.join(',')]); await p.waitForTimeout(200); return true;
}
// 開背包、點一格東西、按選項（吃、用）
async function useItem(p, name, verb) {
  await p.keyboard.press('KeyI'); await p.waitForTimeout(150);
  const ri = await p.evaluate((name) => { const r = Array.from(panelEl.querySelectorAll('.gc[data-act="sel"]')).find(b => b.getAttribute('aria-label') === name || P.inv.some(i => i.id === name && itemName(i) === b.getAttribute('aria-label'))); return r && r.dataset.arg; }, name);   // name 也可以是物品 id（金創藥水各品級名字不同）
  if (ri === undefined || ri === null) { await p.keyboard.press('Escape'); return false; }
  await p.click(`#panel .gc[data-arg="${ri}"]`); await p.waitForTimeout(100); await opt(p, verb); await p.waitForTimeout(150);
  if (await title(p)) await p.keyboard.press('Escape'); return true;
}

(async () => {
  setTimeout(() => { console.log('FAIL keys 超過總時限 1800 秒'); process.exit(1); }, 1800 * 1000);   // 整支的總時限（V2-LF）
  const t0 = Date.now(), b = await chromium.launch(), errs = [];
  fs.mkdirSync(DIR, { recursive: true }); if (SHOTS) for (const f of fs.readdirSync(DIR)) if (/^keys_\d+_/.test(f)) fs.unlinkSync(DIR + '/' + f);   // 清掉上一輪的截圖
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: SHOTS ? 2 : 1 });
  await p.addInitScript((SEED) => {   // 亂數分兩條：畫面（render、art_*、sound…）每格都在抽、抽幾次看機器忙不忙；規則另一條，才每次走一樣的路（V2-LF）
    const lcg = (s) => () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648), rule = lcg(SEED), draw = lcg(777);
    const DRAW = /\/(render|anim2|art_\w+|sound|panel_casino|audio_config|icons\w*)\.js:/;
    Math.random = function () { return DRAW.test((new Error().stack || '').split('\n')[2] || '') ? draw() : rule(); };
    window.NO_TUT = 1;   // 開新局的溪口村教學另有 keys5.js
  }, +process.env.KEYS_SEED || 12345);   // 種子要挑打完附近有樹可撿柴的（榜上沒有山豬會自己補一張）；第 33 批從 12345 換成 2024，第 51 批 N1（鎮民走動不同了）換回 12345
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(URL); await p.waitForTimeout(800);

  // 1. 開場面板：滑鼠按「出門看看」
  ok(/醒來/.test(await title(p)), '開場面板：' + await title(p)); await shot(p, 'start');
  await p.locator('#panel .opt', { hasText: '出門看看' }).click(); await p.waitForTimeout(200);
  ok(!await title(p), '按「出門看看」關掉開場面板'); await shot(p, 'inn');

  // 2. 買東西：走到天星分號錢四海（滑鼠點地面走過去），撞他、按「買賣」、點火折子（露宿生火要用）、Enter 買
  await clickWalk(p, await p.evaluate(() => { const e = S.ents.find(e => e.def === 'np_qian'); return [e.x + 1, e.y + 2]; }));
  ok(await bump(p, 'np_qian', /錢四海/), '撞錢四海，頭上出按鈕'); await shot(p, 'qian_head');
  await hb(p, '買賣'); await p.waitForTimeout(150);
  const g0 = (await state(p)).gold, tn0 = await count(p, 'tinder');
  const r = await p.evaluate(() => { const r = Array.from(panelEl.querySelectorAll('.gc[data-arg]')).find(b => b.dataset.arg[0] === 'b' && /火折子/.test(b.getAttribute('aria-label'))); return r && r.dataset.arg; });
  if (ok(!!r, '天星分號有火折子')) { await p.click(`#panel .gc[data-arg="${r}"]`); await p.waitForTimeout(100); await shot(p, 'shop'); await p.keyboard.press('Enter'); await p.waitForTimeout(150); }
  ok(await count(p, 'tinder') === tn0 + 1 && (await state(p)).gold < g0, `買下一個火折子（${tn0}→${await count(p, 'tinder')}，銀 ${g0}→${(await state(p)).gold}）`);
  await p.keyboard.press('Escape'); await p.waitForTimeout(100);

  // 3. 接委託：撞委託榜，點「獵殺山豬」，按揭榜
  const bd = await p.evaluate(() => { for (let k = 0; k < MW * MH; k++) if (OB[k] === O.BOARD) return [k % MW, (k / MW) | 0]; });
  // 榜上沒有山豬就補一張（跟 genQuests 補的一模一樣）：榜單看亂數，新內容多抽幾次就換一組，這支要測的是鍵盤流程不是榜單的運氣
  await p.evaluate(() => { if (S.quests.some(q => q.kind === 'kill' && q.enemy === 'boar' && q.status === 'open')) return; const [, cnt, reward] = qPool().kill.find(k => k[0] === 'boar'); S.quests.push({ id: 'q' + (++S.uid), town: 'huiyao', kind: 'kill', fixed: false, prog: 0, status: 'open', enemy: 'boar', need: cnt, title: '獵殺' + qFoeName('boar') + ' ×' + cnt, reward, due: day() + QG.kill.days }); });
  await bumpObj(p, bd); ok(/委託榜/.test(await title(p)), '撞委託榜開面板');
  const qi = await p.evaluate(() => { const r = Array.from(panelEl.querySelectorAll('.it[data-act="sel"]')).find(b => /山豬/.test(b.textContent) && !/^bt:/.test(b.dataset.arg)); return r ? r.dataset.arg : null; });
  if (ok(qi !== null, '榜上有獵殺山豬')) { await p.click(`#panel .it[data-act="sel"][data-arg="${qi}"]`); await p.waitForTimeout(100); await shot(p, 'board'); await p.locator('#panel [data-act="take"]').first().click(); await p.waitForTimeout(150); }
  const quest = await p.evaluate(() => { const q = S.quests.find(q => q.status === 'active' && q.enemy === 'boar'); return q && q.id; });
  ok(!!quest, '揭了山豬的榜'); await shot(p, 'board_taken'); await p.keyboard.press('Escape'); await p.waitForTimeout(100);

  // 4. 出南門、採止血草（撞草叢，跑條跑完）
  await walkTo(p, await p.evaluate(() => [GATE_X, TOWN[3] + 2])); await shot(p, 'gate');
  const herb = await p.evaluate(() => { let best = null, bd = 1e9; for (const [k, v] of Object.entries(NODE_AT)) { if (GN[v.o].item !== 'herb_zx' || nodePicked(+k) || OB[k] !== v.o || nodeHidden(+k)) continue; const x = k % MW, y = (k / MW) | 0, d = Math.abs(x - P.x) + Math.abs(y - P.y); if (d < bd) { bd = d; best = [x, y]; } } return best; });
  const h0 = await count(p, 'herb_zx');
  for (let i = 0; i < 3 && !await p.evaluate(() => !!ACT) && await count(p, 'herb_zx') === h0; i++) { await idle(p); await bumpObj(p, herb); }   // 7Q：第一下只冒說明，緊接著再撞才採（走路動畫沒完那一下不算，就多撞一下）
  await p.waitForTimeout(200); await shot(p, 'gather_ring'); await idle(p);
  ok(await count(p, 'herb_zx') > h0, `撞止血草採到（${h0}→${await count(p, 'herb_zx')}）`); await shot(p, 'gather_done');

  // 5. 打一場：往西南找山豬，Q 握緊武器，用方向鍵撞上去；血少就開背包喝金創藥
  const boar = () => p.evaluate(() => { const e = S.ents.filter(e => e.k === 'mon' && !e.dead && e.mon === 'boar').sort((a, b) => mdist(a, P) - mdist(b, P))[0]; return e ? [e.x, e.y, mdist(e, P)] : null; });
  const heal = async () => { const s = await state(p); if (s.hp < s.mhp * .35 && await count(p, 'pot_hp')) { await useItem(p, 'pot_hp', '用'); console.log(`     喝金創藥（${s.hp}→${(await state(p)).hp}）`); return true; } return false; };
  const k0 = await p.evaluate((q) => S.quests.find(x => x.id === q).prog, quest);
  let bx = await boar(); ok(!!bx, '灰窯原有山豬：' + JSON.stringify(bx));
  await walkTo(p, [bx[0] + 5, bx[1] - 4], 1, async () => { const b2 = await boar(); return b2 && b2[2] <= 6; });
  await p.keyboard.press('KeyQ'); await p.waitForTimeout(100); ok(await p.evaluate(() => P.stance === 1), 'Q 握緊武器');
  await shot(p, 'boar_seen');
  let swings = 0, shotFight = 0;
  // 打山豬時別的野獸湊過來咬：先打貼著的那隻，不要背著牠去追山豬
  const target = async () => await p.evaluate(() => { const e = S.ents.find(e => !e.dead && isHostile(e) && e.aw && mdist(e, P) === 1); return e ? [e.x, e.y, 1] : null; }) || boar();
  for (let i = 0; i < 400; i++) {
    const bb = await target(); if (!bb || await p.evaluate((q) => S.quests.find(x => x.id === q).prog, quest) > k0) break;
    if ((await state(p)).hp <= 0 || await p.evaluate(() => S.over)) break;
    if (await heal()) continue;
    if (bb[2] === 1) { const d = [bb[0] - (await state(p)).x, bb[1] - (await state(p)).y]; await p.keyboard.press(KEY[d.join(',')]); swings++; await p.waitForTimeout(60); await idle(p); if (!shotFight++) await shot(p, 'fight'); continue; }
    const s = await p.evaluate(nextStep, [bb[0], bb[1], 1]); if (s.panel) { await p.keyboard.press('Escape'); continue; }
    if (s.dx === undefined) { await p.keyboard.press('Space'); await idle(p); continue; }
    await p.keyboard.press(KEY[s.dx + ',' + s.dy]); await p.waitForTimeout(60); await idle(p);
  }
  const st5 = await state(p);
  ok(!await p.evaluate(() => S.over), `打完還活著（生命 ${st5.hp}/${st5.mhp}，揮了 ${swings} 下）`);
  ok(await p.evaluate((q) => S.quests.find(x => x.id === q).prog, quest) > k0, '委託記到殺了山豬'); await shot(p, 'fight_done');
  await p.keyboard.press('KeyQ'); await p.waitForTimeout(100);

  // 6. 露宿：撞樹撿柴，R 開露宿選單，生火、睡到天亮
  for (let i = 0; i < 6 && (await count(p, 'wood')) < 3; i++) {
    const tr = await p.evaluate(() => { let best = null, bd = 1e9; for (let y = P.y - 12; y <= P.y + 12; y++) for (let x = P.x - 12; x <= P.x + 12; x++) { if (!inb(x, y)) continue; const o = OB[K(x, y)]; if (o !== O.TREE && o !== O.PINE && o !== O.DEADTREE) continue; const h = objHint(K(x, y)); if (!h || h.off) continue; const d = Math.abs(x - P.x) + Math.abs(y - P.y); if (d < bd) { bd = d; best = [x, y]; } } return best; });
    if (!tr) break; await alive(p); await bumpObj(p, tr); await idle(p); await bumpObj(p, tr); await idle(p);   // 7Q：撞兩下才撿
    if (await title(p)) await p.keyboard.press('Escape'); if (!i) await shot(p, 'wood');
    if (await p.evaluate(() => dangerNear())) await fightNear(p, 6, true);   // 「附近有敵人，沒辦法撿柴」：先打掉
  }
  ok(await count(p, 'wood') >= 2, '撞樹撿到柴 ' + await count(p, 'wood'));
  await p.keyboard.press('KeyR'); await p.waitForTimeout(150); ok(/露宿/.test(await title(p)), 'R 開露宿選單'); await shot(p, 'camp_menu');
  await opt(p, '生火'); await p.waitForTimeout(200); await idle(p); if (await title(p)) await p.keyboard.press('Escape');
  ok(await p.evaluate(() => !!fireNear(P.x, P.y)), '火生起來了'); await shot(p, 'fire');
  const d0 = (await state(p)).day;
  // 夜警（camp.js campSleep 擲中）：半夜被驚醒、有野獸逼近——握緊武器打掉（血少喝藥），再睡（V2-LF）
  for (let n = 0; n < 4 && (await state(p)).day === d0; n++) {
    await alive(p); await fightNear(p, 10, true);
    await p.keyboard.press('KeyR'); await p.waitForFunction(() => !!PANEL, null, { timeout: 5000 }).catch(() => {});
    const sl = p.locator('#panel .opt[data-act="sleep"]:not([disabled])'); if (!await sl.count()) { await p.keyboard.press('Escape'); await p.keyboard.press('Space'); await idle(p); continue; }
    await sl.click(); await p.waitForTimeout(400); await idle(p);
    if ((await state(p)).day === d0) { console.log('     露宿被驚醒：' + await p.evaluate(() => S.log.slice(-3).map(l => l.t).join('｜'))); await shot(p, 'woken'); }
    for (let i = 0; i < 4 && await title(p); i++) { await p.keyboard.press('Escape'); await p.waitForTimeout(150); }
  }
  await alive(p); await shot(p, 'wake'); for (let i = 0; i < 4 && await title(p); i++) { await p.keyboard.press('Escape'); await p.waitForTimeout(150); }
  const st6 = await state(p); ok(st6.day === d0 + 1 && !await p.evaluate(() => S.over), `露宿睡到第 ${st6.day} 日 ${st6.hh}（疲累 ${st6.fat}）`);
  // 醒來肚子餓：開背包吃乾餅
  const sat6 = st6.sat; ok(await useItem(p, '乾餅', '吃') && (await state(p)).sat > sat6, `醒來吃乾餅（飽食 ${sat6}→${(await state(p)).sat}）`);

  // 7. 回鎮交差：走回委託榜，點這張榜、按交付
  // 回鎮路上：有野獸靠近先打掉，不讓牠追著咬（V2-LF）
  await walkTo(p, await p.evaluate(() => [GATE_X, TOWN[3] + 1]), 0, async () => { if (await p.evaluate(() => S.ents.some(e => !e.dead && isHostile(e) && e.aw && mdist(e, P) <= 4))) return await fightNear(p, 6) > 0; return false; }); await shot(p, 'back_gate');
  // 路上擋著鎮民：方向鍵按住不放（不是再按一次），約 0.4 秒後跟他換位
  let swapped = false;
  for (let i = 0; i < 8 && !swapped; i++) {
    const w = await p.evaluate(() => { const ok2 = (x, y) => inb(x, y) && passable(x, y) && !entAt(x, y) && inTown(x, y);
      for (const e of S.ents.filter(e => e.k === 'npc' && !e.dead && !e.follow && e.st !== 's' && inTown(e.x, e.y) && !DEF[e.def].shop).sort((a, b) => mdist(a, P) - mdist(b, P)).slice(0, 6))
        for (const [dx, dy] of DIRS) if (ok2(e.x - dx, e.y - dy) && ok2(e.x + dx, e.y + dy)) return { e: [e.x, e.y], at: [e.x - dx, e.y - dy], d: [dx, dy], id: e.def };
      return null; });
    if (!w) { console.log('     換位：找不到人 ' + await p.evaluate(() => hhmm(S.t % 1440) + ' 醒著的鎮民 ' + S.ents.filter(e => e.k === 'npc' && !e.dead && e.st !== 's' && inTown(e.x, e.y)).length)); break; }
    await walkTo(p, w.at); const now = await p.evaluate((id) => { const e = S.ents.find(e => e.def === id); return [e.x, e.y]; }, w.id);
    if (now[0] !== w.e[0] || now[1] !== w.e[1] || (await state(p)).x !== w.at[0] || (await state(p)).y !== w.at[1]) continue;   // 他走開了，再找一次
    const k = KEY[w.d.join(',')]; for (let j = 0; j < 22; j++) { await p.keyboard.down(k); await p.waitForTimeout(50); } await p.keyboard.up(k); await idle(p);   // 再按 down 時 Playwright 送 repeat＝true，跟系統的連發一樣
    const s2 = await state(p); if (s2.x === w.e[0] && s2.y === w.e[1]) { swapped = true; await shot(p, 'swap'); } else { console.log('     換位沒成：' + JSON.stringify(w) + ' 人在 ' + s2.x + ',' + s2.y + ' ' + await p.evaluate(() => (HEAD ? '開了頭上鈕 ' : '') + (PANEL ? '開了面板 ' : '') + S.log.slice(-2).map(l => l.t).join('｜'))); if (await p.evaluate(() => !!HEAD)) await p.keyboard.press('Escape'); }
  }
  ok(swapped, '按住方向鍵跟擋路的鎮民換位');
  // 一步一分鐘之後，露宿睡醒常常還是半夜：鎮衙沒開門不能交差，在街上坐著歇到開門（R 一次一個時辰）
  for (let i = 0; i < 12 && !await p.evaluate(() => boardOpen()); i++) { await p.keyboard.press('KeyR'); await p.waitForTimeout(120); await idle(p); if (await title(p)) await p.keyboard.press('Escape'); }
  const g7 = (await state(p)).gold;
  await bumpObj(p, bd); ok(/委託榜/.test(await title(p)), '回鎮撞委託榜');
  const qa = await p.evaluate(() => { const r = Array.from(panelEl.querySelectorAll('.it[data-act="sel"]')).find(b => /山豬/.test(b.textContent) && !/^bt:/.test(b.dataset.arg)); return r ? r.dataset.arg : null; });
  if (qa !== null) { await p.click(`#panel .it[data-act="sel"][data-arg="${qa}"]`); await p.waitForTimeout(100); }
  await shot(p, 'turnin'); const tb = p.locator('#panel [data-act="turnin"], #panel [data-act="done"], #panel .opt', { hasText: /交/ });
  if (ok(await tb.count() > 0, '有交差的按鈕')) { await tb.first().click(); await p.waitForTimeout(200); }
  ok(await p.evaluate((q) => S.quests.find(x => x.id === q).status !== 'active', quest) && (await state(p)).gold > g7, `交差拿到賞銀（銀 ${g7}→${(await state(p)).gold}）`);
  await shot(p, 'turnin_done'); for (let i = 0; i < 3 && await title(p); i++) await p.keyboard.press('Escape');

  // 8. 存讀檔：重新整理，讀回同一個進度
  await p.waitForTimeout(300);
  const before = await p.evaluate(() => JSON.stringify([P.gold, S.t, P.x, P.y, CUR_MAP, P.inv.map(i => i.id + i.n).join(), S.quests.filter(q => q.status === 'active').length]));
  await p.reload(); await p.waitForTimeout(900); await shot(p, 'reload'); if (await title(p)) await p.locator('#panel .opt', { hasText: '繼續' }).click(); await p.waitForTimeout(150);
  ok(await p.evaluate(() => JSON.stringify([P.gold, S.t, P.x, P.y, CUR_MAP, P.inv.map(i => i.id + i.n).join(), S.quests.filter(q => q.status === 'active').length])) === before, '重新整理後讀回同一個進度');

  // 9. 客棧住一晚，到第 3 天
  ok(await bump(p, 'np_liu', /柳三娘/), '撞柳三娘'); await shot(p, 'liu_head');
  await hb(p, '住宿'); await p.waitForTimeout(400); await idle(p); await shot(p, 'inn_wake');
  for (let i = 0; i < 4 && await title(p); i++) { await p.keyboard.press('Escape'); await p.waitForTimeout(150); }
  let st9 = await state(p);
  for (let i = 0; i < 30 && st9.day < 3; i++) { await p.keyboard.press('KeyR'); await p.waitForTimeout(120); await idle(p); if (await title(p)) await p.keyboard.press('Escape'); st9 = await state(p); }
  ok(st9.day >= 3 && !await p.evaluate(() => S.over), `到了第 ${st9.day} 日 ${st9.hh}`); await shot(p, 'day3');

  ok(!errs.length, '沒有錯誤 ' + errs.join(' | '));
  console.log(`keys ${fail ? 'FAIL' : 'ok'}（${((Date.now() - t0) / 1000).toFixed(1)} 秒，截圖 ${SHOTS ? shotN : 0} 張）`);
  await b.close(); process.exit(fail ? 1 : 0);
})();
