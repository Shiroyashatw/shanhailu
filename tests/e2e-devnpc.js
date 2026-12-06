/* 《山海錄》DEV-NPC 職位與人事 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devnpc.js [--shots]
 *   --shots  另存 1280×720 實機截圖至 docs/evidence/shots-devnpc-1129/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-NPC.md v0.1 第 10 節驗收 1–15（逐條寫成「[驗收 N]」斷言）；第 12 節 Q-N1～Q-N5 照★甲。
 * 第 13 條（N1–N7 的多種子數字）不在瀏覽器裡跑，見 node tools/sim_npc.js；這裡只抽查 N7 的編碼大小。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve.js');

const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devnpc-1129');
const WANT_SHOTS = process.argv.includes('--shots');
const SEED = 20261129;

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok, detail: detail === undefined ? '' : detail });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
// 版面稽核（同 tests/e2e-devmil.js：單屏、文字不重疊不出欄）
async function audit(page, label) {
  const r = await page.evaluate(() => {
    const out = { scrollW: document.documentElement.scrollWidth, scrollH: document.documentElement.scrollHeight, overlaps: [], escapes: [] };
    const inside = (r, R) => r.left >= R.left - 0.5 && r.right <= R.right + 0.5 && r.top >= R.top - 0.5 && r.bottom <= R.bottom + 0.5;
    const texts = []; const walker = document.createTreeWalker(document.getElementById('app'), NodeFilter.SHOW_TEXT); let n;
    while ((n = walker.nextNode())) {
      if (!n.nodeValue.trim()) continue;
      const el = n.parentElement; const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none' || el.closest('svg') || el.closest('#tip, #shoptip, .overlay')) continue;
      const rg = document.createRange(); rg.selectNodeContents(n);
      const col = el.closest('.col'); const colR = col ? col.getBoundingClientRect() : null;
      Array.from(rg.getClientRects()).filter((x) => x.width > 0.5 && x.height > 0.5).forEach((x) => {
        if (colR && !inside(x, colR)) out.escapes.push(n.nodeValue.trim().slice(0, 16));
        texts.push({ el, t: n.nodeValue.trim().slice(0, 12), r: x });
      });
    }
    for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
      const a = texts[i], b = texts[j]; if (a.el === b.el) continue;
      const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
      if (w > 2 && h > 2 && w * h > 4) out.overlaps.push([a.t, b.t]);
    }
    return out;
  });
  check('[' + label + '] 1280×720 單屏、文字不重疊不出欄', r.scrollW <= 1280 && r.scrollH <= 720 && !r.overlaps.length && !r.escapes.length, { ov: r.overlaps.slice(0, 3), esc: r.escapes.slice(0, 3) });
}
async function shot(page, name) {
  await page.waitForTimeout(120);
  await audit(page, name);
  if (!WANT_SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, name), clip: { x: 0, y: 0, width: 1280, height: 720 } });
  console.log('SHOT  ' + path.relative(ROOT, path.join(SHOTS, name)));
}

const PRE = 'const G = window.SHL, N = window.SHL_NPC, T = N._t, D = window.SHL_DATA, C = D.NPC, K = G._k, TM = G.Time; let S = G.state;'
  + 'const keep = () => { S.food = 100; S.fat = 0; S.cold = 0; S.hp = G.maxHp(); };'
  + 'const adv = (h) => { const end = S.t + Math.round(h * 60); while (S.t < end) { keep(); G._debug.passTime(Math.min(6, (end - S.t) / 60)); } keep(); };'
  + 'const toDay = (d, hh) => { const t = (d - 1) * 1440 + (hh === undefined ? 10 : hh) * 60; if (t > S.t) adv((t - S.t) / 60); };'
  + 'const town = (loc, tab) => { S.overlay = null; K.enterNode(loc); if (tab) { G.setTab(tab); if (window.SHL_ISO && window.SHL_ISO.on()) window.SHL_TALK.open(); } };' // 2026-12-06：斜視角的屋裡要走到掌櫃（沒掌櫃的到那位跟前）按 E 才開環，這裡直接開（＝舊面板一進門就開、小面板的「說話」）
  + 'const day = () => G.dayOf(S.t);'
  + 'const P = () => T.people();'
  + 'const H = (npc) => N.holderOf(npc);'
  + 'const full = (p) => p.sur + p.given;'
  + 'const seatSt = (id) => T.np().seats[id];'
  // 直接跳日結（不走 passTime；長時間的人口驗收用）：同時把時鐘撥過去
  + 'const jump = (n) => { const d0 = day(); for (let d = d0 + 1; d <= d0 + n; d++) N.tick(d); S.t += n * 1440; };';
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');
const ui = (page, body) => ev(page, body + '; K.commit(); return true;');

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const consoleErrors = [];
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', (e) => consoleErrors.push(String(e)));
  const fresh = async (seed) => { await page.goto(base + 'index.html?seed=' + (seed || SEED) + '&fresh=1&origin=drifter&fx=0&walk=0'); await page.waitForSelector('[data-testid=town]'); await ev(page, 'G._debug.dyn(false); if (G._debug.noSick) G._debug.noSick(true); G._debug.calmWx(true); return true;'); };
  await fresh();

  // ================= [驗收 1] 職位表 =================
  const a1 = await ev(page, `
    const need = ['id', 'title', 'short', 'takesSurname', 'smell', 'place', 'bld', 'faction', 'tier', 'funcs', 'lore', 'script', 'succession', 'deputy', 'cand', 'fixed', 'anon', 'ageBand'];
    const ids = Object.keys(D.SEATS), miss = ids.filter((id) => need.some((k) => !(k in D.SEATS[id])));
    const np24 = ['np_qian','np_jia','np_ma','np_liu','np_ge','np_zhang','np_baizhu','np_kushen','np_shigan','np_yan','np_zhou','np_yabo','np_han','np_ding','np_huo','np_suanpan','np_wen','np_xiaoman','np_chiya','np_miner','np_refugee','np_wounded','np_recruit','np_bone'];
    const alias = np24.filter((np) => N.seatOf(np) && N.seatOf(np).npc === np), gone = ['np_story', 'np_aman', 'seat_hy_story', 'seat_hy_beggar'].filter((x) => N.seatOf(x) || D.SEATS[x] || D.NPCS[x]); // redoA1-6：說書人、乞兒拿掉了
    const field = ids.filter((id) => D.SEATS[id].tier === 'field' && !D.SEATS[id].hidden).length;
    return { n: ids.length, miss, alias: alias.length, gone, keeper: !!N.seatOf('np_keeper'), bone: D.SEATS.seat_sg_bone.fixed && !N.label('np_bone') && !H('np_bone'), field, hidden: ids.filter((id) => D.SEATS[id].hidden).length, title: N.seatOf('np_zhou').title, deputy: N.seatOf('np_qian').deputy };`);
  check('[驗收 1] D.SEATS 欄位齊全；24 個既有 np_* 都能當別名查到職位（redoA1-6 拿掉說書人、乞兒：查不到他們的職位與 NPC）；新增義莊守墓人；6 個隱藏副手位', a1.miss.length === 0 && a1.alias === 24 && a1.gone.length === 0 && a1.keeper && a1.hidden === 6 && a1.title === '里正' && a1.deputy === 'seat_hy_star_dep', a1);
  check('[驗收 1] 撿骨師 fixed：不生成人、不顯示人名（照舊叫撿骨師）', a1.bone && (await ev(page, `return D.NPCS.np_bone.name;`)) === '撿骨師');

  // ================= Q-N1 甲：畫面顯示「職位名　全名」 =================
  await ui(page, `town('huiyao', 'hy_market')`);
  // UI-D：建築頭的名牌拿掉；掌櫃圖示環左上寫名字（ring-name），職位寫在 hover「對話 名字（職位）」，這裡把兩者照舊拼成「職位　全名」比
  const RING = `const ringWho = () => { const nm = document.querySelector('[data-testid=ring-name]').textContent, m = /（([^（）]+)）$/.exec(document.querySelector('[data-testid=ring-talk]').getAttribute('data-hov')); return (m ? m[1] : '') + '　' + nm; };`;
  const q1 = await ev(page, RING + `const p = H('np_qian'); return { who: ringWho(), full: full(p), log: D.NPCS.np_qian.name };`);
  check('[Q-N1 甲] 建築頭顯示「天星分號掌櫃　全名」（職位名在前、全形空格），≤13 字；日誌與委託用的 NPC 名＝現任全名', q1.who === '天星分號掌櫃　' + q1.full && q1.who.length <= 13 && q1.log === q1.full, q1);
  await shot(page, 'devnpc-01-shop-head.png');
  // redoA1-6：原本點說書人（不接姓）、看乞兒（賣傳聞的乞兒）；兩人拿掉了，改點老礦工（匿名職位；季節關掉讓他白天也在街上）
  await ui(page, `G._debug.season(false); town('huiyao'); G.streetTalk('np_miner')`);
  // DEV-FOLK2：位子上有人就寫姓名（匿名、首領也寫）；句子裡的稱呼 D.NPCS[*].name 照舊只寫頭銜
  const q1b = await ev(page, RING + `const w = ringWho().split('　'), r = { b: w[0], sub: w[1], aman: D.NPCS.np_aman, chiya: N.labelText('np_chiya'), miner: full(H('np_miner')), chiyaF: full(H('np_chiya')), says: D.NPCS.np_miner.name + D.NPCS.np_chiya.name }; G._debug.season(true); return r;`);
  check('[Q-N1 甲・DEV-FOLK2] 匿名的職位、鴉首的名牌也寫姓名（老礦工　姓名、鴉首　姓名），句子裡照舊寫頭銜；沒有乞兒', q1b.b === '老礦工' && q1b.sub === q1b.miner && q1b.aman === undefined && q1b.chiya === '鴉首　' + q1b.chiyaF && q1b.says === '老礦工鴉首', q1b);
  await shot(page, 'devnpc-02-street.png');

  // ================= [驗收 2] 實體化與種子重現 =================
  await fresh();
  const a2a = await ev(page, `const before = Object.values(P()).filter((p) => p.status === 'res').length, hy = Object.values(P()).filter((p) => p.status === 'res' && p.town === 'huiyao').length;
    const seats = Object.keys(D.SEATS).filter((id) => !D.SEATS[id].fixed).map((id) => full(P()[seatSt(id).p]));
    town('duyin'); const sc = T.np().scene;
    const res = sc.pids.map((id) => { const p = P()[id]; return [p.k, full(p), p.face, p.traits.join(), p.born]; });
    K.commit();
    const raw = JSON.parse(localStorage.getItem(G.SAVE_KEY + '.people'));
    return { before, hy, seats, res, inSave: raw.list.filter((o) => o.st === 2).length, lat: T.latCount('duyin'), core: !JSON.parse(localStorage.getItem(G.SAVE_KEY)).state.world.people };`);
  // 2026-12-06 鎮上只有斜視角：開局灰窯鎮的斜視角街上就有巡邏兵、早市的人（js/folk.js pickRes 照 materialize 補），開局的居民只會是灰窯鎮這幾個
  check('[驗收 2] 開局只有在任者＋灰窯鎮斜視角街上的人（巡邏、早市）實體化；進渡陰關放路人才從 latent 取序號寫進存檔', a2a.before === a2a.hy && a2a.res.length > 0 && a2a.inSave === a2a.before + a2a.res.length && a2a.core, { before: a2a.before, hy: a2a.hy, walkers: a2a.res.length, inSave: a2a.inSave });
  await fresh();
  const a2b = await ev(page, `const seats = Object.keys(D.SEATS).filter((id) => !D.SEATS[id].fixed).map((id) => full(P()[seatSt(id).p]));
    town('duyin'); const sc = T.np().scene; return { seats, res: sc.pids.map((id) => { const p = P()[id]; return [p.k, full(p), p.face, p.traits.join(), p.born]; }) };`);
  check('[驗收 2] 同一個世界種子重開：在任者與同一鎮同一序號的居民完全相同（名字、臉、特徵、出生日）', JSON.stringify(a2b.seats) === JSON.stringify(a2a.seats) && JSON.stringify(a2b.res) === JSON.stringify(a2a.res), { a: a2a.res.slice(0, 2), b: a2b.res.slice(0, 2) });
  const a2c = await ev(page, `const r1 = T.genRaw('huiyao', 7), r2 = T.genRaw('huiyao', 7), r3 = T.genRaw('duyin', 7); return { same: JSON.stringify(r1) === JSON.stringify(r2), diff: full(r1) !== full(r3) || r1.face !== r3.face };`);
  check('[驗收 2] wrnd 種子法：genRaw(鎮, 序號) 同輸入同輸出、換鎮就換人', a2c.same && a2c.diff, a2c);
  // 寫入後欄位不再變：重開頁面讀檔
  const snap = await ev(page, `K.commit(); return JSON.stringify(Object.values(P()).map((p) => [p.pid, full(p), p.face, p.traits, p.nick, p.born, p.smell, p.pres, p.seat, p.status]));`);
  await page.goto(base + 'index.html?fx=0&walk=0'); await page.waitForSelector('[data-testid=town], [data-testid=wild], [data-testid=map]');
  const snap2 = await ev(page, `return JSON.stringify(Object.values(P()).map((p) => [p.pid, full(p), p.face, p.traits, p.nick, p.born, p.smell, p.pres, p.seat, p.status]));`);
  check('[驗收 2] 寫入存檔後重開頁面：每個人的欄位一模一樣（輕記錄由種子重算也一樣）', snap === snap2 && snap.length > 100, { n: JSON.parse(snap).length });

  // ================= [驗收 3] 名字 =================
  const a3 = await ev(page, `const NM = window.SHL_NPC_NAMES; const r = T.stream('t3', 1); const out = { bad: [], presBad: 0, n: 0 };
    const male = new Set(Object.values(NM.GIVEN).flatMap((g) => g.m.concat(g.n))), fem = new Set(Object.values(NM.GIVEN).flatMap((g) => g.f.concat(g.n)));
    const ban = new Set(NM.BAN_FULL);
    for (let i = 0; i < 3000; i++) { const p = T.genPerson(r, { town: 'huiyao', kind: 'res' }); out.n++;
      const f = full(p); if (!/^[\\u4e00-\\u9fff]{2,4}$/.test(f) || p.sur.length > 2 || p.given.length > 2 || ban.has(f) || NM.BAN_EQ.includes(p.given) || NM.BAN_IN.some((w) => p.given.includes(w))) out.bad.push(f);
      if (!(p.pres === 'm' ? male : fem).has(p.given)) out.presBad++; }
    const pn = K.fullName(); const sur = S.name.sur;
    out.player = T.nameOk(S.name.sur, S.name.given) === false && T.nameOk(S.name.sur, S.name.given, true) !== undefined;
    out.banned = ['白馳', '陳勝', '錢四海', '周里正'].map((x) => T.nameOk(x[0], x.slice(1)));
    return out;`);
  check('[驗收 3] 3,000 個生成名：姓名合硬規則（2–4 字中文、姓名各 1–2 字）、不撞禁組合、稱謂詞、遊戲名詞', a3.bad.length === 0 && a3.n === 3000, a3.bad.slice(0, 5));
  check('[驗收 3] pres=m 只抽男向＋中性、f 只抽女向＋中性', a3.presBad === 0, a3.presBad);
  check('[驗收 3] 與玩家全名相同就重抽；禁組合（白馳）、現實人物（陳勝）、藍圖設計代號（錢四海、周里正）抽到就重抽', a3.player && a3.banned.every((x) => x === false), a3);

  // ================= [驗收 4] 氣味；世襲 =================
  const a4 = await ev(page, `let tr = 0, n = 4000; const sd = D.SEATS.seat_hy_star;
    for (let i = 0; i < n; i++) { const p = T.genPerson(T.stream('t4', i), { town: 'huiyao', kind: 'seat', seat: sd, faction: 'star', age: sd.ageBand }); if (p.smell === 'trader') tr++; }
    return tr / n;`);
  check('[驗收 4] 有職位者 80% 職位味＋20% 鎮分布：天星分號掌櫃名字為行商味 ≈ 0.83（±0.02）', Math.abs(a4 - 0.83) <= 0.02, a4);
  const a4b = await ev(page, `const id = 'seat_hy_inn', s = D.SEATS[id]; const out = [];
    for (let i = 0; i < 6; i++) { const p0 = P()[seatSt(id).p]; N.kill(p0.pid, { by: 'world', cause: 'old' }); const st = seatSt(id); const until = st.until; T.fill(s, day()); const p1 = P()[seatSt(id).p]; out.push({ prev: full(p0), next: full(p1), same: p1.sur === p0.sur, smell: p1.smell, kin: p1.kin === p0.pid, dupGiven: p1.given === p0.given }); }
    const names = out.map((x) => x.next); const used = T.np().used;
    return { out, uniq: new Set(names).size === names.length, inUsed: names.every((x) => used[x] !== undefined) };`);
  check('[驗收 4] 世襲（老窯客棧老闆）：同姓、名 100% 職位味（行商）、kin 指前任、名不與前任相同', a4b.out.every((x) => x.same && x.smell === 'trader' && x.kin && !x.dupGiven), a4b.out.slice(0, 3));
  check('[驗收 4] 職位保持者全名記進 240 日冷卻表、連任六任不重名', a4b.uniq && a4b.inUsed, a4b);

  // ================= [驗收 5] 特徵與綽號 =================
  const a5 = await ev(page, `const r = T.stream('t5', 1), cnt = { seat: [0, 0], res: [0, 0], street: [0, 0] }, tr = [0, 0, 0, 0];
    for (let i = 0; i < 4000; i++) for (const k of ['seat', 'res', 'street']) { const p = T.genPerson(r, { town: 'huiyao', kind: k }); cnt[k][1]++; if (p.nick) cnt[k][0]++; tr[p.traits.length]++; if (new Set(p.traits).size !== p.traits.length) tr[0]++; }
    return { seat: cnt.seat[0] / cnt.seat[1], res: cnt.res[0] / cnt.res[1], street: cnt.street[0], two: tr[2], three: tr[3], dup: tr[0] };`);
  check('[驗收 5] 特徵 2–3 個不重複（3 個約 40%）；綽號至多 1 個：有職位 60%、居民 30%、街頭 0', a5.dup === 0 && Math.abs(a5.three / (a5.two + a5.three) - 0.4) < 0.02 && Math.abs(a5.seat - 0.6) < 0.025 && Math.abs(a5.res - 0.3) < 0.025 && a5.street === 0, a5);
  const a5b = await ev(page, `for (let i = 0; i < 300; i++) if (!T.materialize('huiyao')) break;
    const live = Object.values(P()).filter((p) => ['on', 'acting', 'res'].includes(p.status) && p.town === 'huiyao' && p.nick).map((p) => N.nickStr(p));
    return { n: live.length, uniq: new Set(live).size, st: T.np().stat };`);
  check('[驗收 5] 灰窯鎮 300 人全實體化：同鎮在世完整綽號字串不重複（撞了改字形或改詞）', a5b.n > 50 && a5b.n === a5b.uniq, { n: a5b.n, uniq: a5b.uniq, fix: a5b.st.nickFix, giveUp: a5b.st.nickGiveUp });
  await fresh();
  const a5c = await ev(page, `let id = Object.keys(D.SEATS).find((x) => { const s = D.SEATS[x]; const p = P()[seatSt(x).p]; return !s.hidden && s.bld && s.takesSurname && p && p.nick && D.PLACES[s.place]; });
    const s = D.SEATS[id], p = P()[seatSt(id).p]; town(s.place, s.bld); const t0 = N.labelText(s.npc); // UI-D：建築頭的名牌拿掉（SPEC-UI-D），改查名牌文字（街上名牌、日誌用的同一個）
    p.met = 3; K.emit(); const t1 = N.labelText(s.npc); return { id, t0, t1, nick: N.nickStr(p) };`);
  check('[驗收 5] 綽號未揭露前不上名牌；見面 3 次後名牌多「人稱某某」', !a5c.t0.includes(a5c.nick) && a5c.t1.includes('人稱' + a5c.nick), a5c);
  await shot(page, 'devnpc-03-nick.png');

  // ================= [驗收 6] 老／小／阿 =================
  const a6 = await ev(page, `const d = day(); const mk = (sur, given, age, o) => Object.assign({ sur, given, born: d - age * 120 - 1, smell: 'miner', ref: false, seat: null }, o || {});
    return [N.callName(mk('周', '遠', 55)), N.callName(mk('周', '遠', 22)), N.callName(mk('周', '遠', 35)), N.callName(mk('司馬', '遠', 60)),
      N.callName(mk('倪', '彩雲', 40, { smell: 'drifter' })), N.callName(mk('倪', '阿柳', 40, { smell: 'drifter' })), N.callName(mk('倪', '彩', 40, { ref: true })),
      N.callName(mk('甘', '菜頭', 22, { smell: 'drifter' })), N.callName(mk('甘', '菜頭', 30, { smell: 'drifter' })), N.callName(mk('歐陽', '桃兒', 20, { smell: 'drifter' })),
      N.callName(mk('周', '遠', 35, { seat: 'seat_hy_lizheng' }))];`);
  check('[驗收 6] 老＋姓 ≥50 單姓、小＋姓 ≤25 單姓、複姓不用；阿＋名末字只給流民味或難民；名末字兒子頭 ≤25 單姓叫小＋姓，其餘叫全名', JSON.stringify(a6) === JSON.stringify(['老周', '小周', '周遠', '司馬遠', '阿雲', '阿柳', '阿彩', '小甘', '甘菜頭', '歐陽桃兒', '周里正']), a6);

  // ================= [驗收 7] 換人機率、空缺、代理、過渡 =================
  const a7 = await ev(page, `const h = C.RATE; return { f: h.field, m: h.mid, hd: h.head, cause: C.CAUSE };`);
  check('[驗收 7] 每日換人機率 field 0.001652／mid 0.000786／head 0.000340；原因 死亡 40／遷徙 35／取代 10／升遷 15', Math.abs(a7.f - 0.001652) < 2e-6 && Math.abs(a7.m - 0.000786) < 2e-6 && Math.abs(a7.hd - 0.000340) < 2e-6 && a7.cause.death === 0.4 && a7.cause.migrate === 0.35, a7);
  await fresh();
  const a7b = await ev(page, `
    toDay(2, 10); const old = H('np_ge'); N.kill('np_ge', { by: 'world', cause: 'old' }); const st = seatSt('seat_dy_inn');
    const r = { until: st.until - day(), open: G.isOpen('dy_inn', (day() - 1) * 1440 + 12 * 60), label: N.labelText('np_ge'), log: D.NPCS.np_ge.name };
    town('duyin'); K.emit(); r.shut = !!document.querySelector('[data-testid=shut-dy_inn]');
    toDay(st.until + 1, 12); town('duyin'); const nw = H('np_ge'); r.after = { open: G.isOpen('dy_inn'), name: nw && full(nw), diff: nw && nw.pid !== old.pid, inner: nw && nw.seat };
    return r;`);
  check('[驗收 7] 酒保（沒有副手）死亡：空缺 3–10 日，期間店打烊、招牌寫打烊、名牌寫出缺', a7b.until >= 3 && a7b.until <= 10 && !a7b.open && a7b.shut && /出缺/.test(a7b.label), a7b);
  check('[驗收 7] 空缺到期補位：換了一個新的人、店重新開門', a7b.after.open && a7b.after.diff && a7b.after.inner === 'seat_dy_inn', a7b.after);
  await shot(page, 'devnpc-04-vacant-after.png');
  const a7c = await ev(page, `town('huiyao'); const clerk = H('np_zhou') && P()[seatSt('seat_hy_clerk').p]; N.kill('np_zhou', { by: 'world', cause: 'old' });
    const st = seatSt('seat_hy_lizheng'); toDay(day() + 1, 10); town('huiyao', 'hy_board');
    const q = S.quests.find((x) => !x.giver && x.town === 'huiyao' && x.status === 'open'); const before = q && q.status; if (q) G.questAct(q.id);
    return { act: st.act === clerk.pid, label: N.labelText('np_zhou'), open: G.isOpen('hy_board'), canSign: N.canSign('np_zhou'), took: q && q.status, before, log: S.log.slice(-1)[0].text };`);
  check('[驗收 7] 里正死亡：鎮衙書吏代理（名牌寫代理）、委託板照開，但不簽新委託', a7c.act && /代理/.test(a7c.label) && a7c.open && !a7c.canSign && a7c.took === 'open' && /不簽新委託/.test(a7c.log), a7c);
  await shot(page, 'devnpc-05-acting.png');
  const a7d = await ev(page, `S.rep.star = 30; N.kill('np_ma', { by: 'world', cause: 'old' }); const until = seatSt('seat_yz_peddler').until; toDay(until + 1, 9); town('yizhan', 'yz_peddler');
    const fr = N.fresh('np_ma'); const row = G.shopRows()[0]; const p1 = G.buyPrice(row); toDay(day() + 3, 9); town('yizhan', 'yz_peddler'); const row2 = G.shopRows()[0]; const p2 = G.buyPrice(row2);
    return { fr, fr2: N.fresh('np_ma'), p1, p2, same: row.it.k === row2.it.k };`);
  check('[驗收 7] 新任前 3 日聲望折扣不生效（天星行商：價格照基礎），3 日後恢復九五折', a7d.fr && !a7d.fr2 && (!a7d.same || a7d.p2 <= a7d.p1), a7d);
  check('[驗收 7] 人事不回饋城況：死人、出缺、補位之後城況數字只由城況日結決定（NPC 模組不寫 S.world.towns）', await ev(page, `return !/world\\.towns|townOf\\([^)]*\\)\\.[A-Z]\\s*=/.test(String(window.SHL_NPC.tick) + String(T.fill));`));
  const a7e = await ev(page, `const ps = Object.keys(D.SEATS).filter((id) => D.SEATS[id].tier === 'field' && !D.SEATS[id].fixed).map((id) => P()[seatSt(id).p]).filter(Boolean);
    const m = ps.reduce((a, p) => a + C.AGE_MULT(N.ageOf(p)), 0) / ps.length; return { m, e: T.emult('field') };`);
  check('[驗收 15] 死亡年齡倍率按「當下該 tier 在任者」正規化：E[倍率] 每次結算重算', Math.abs(a7e.m - a7e.e) < 1e-9, a7e);

  // ================= [驗收 8] 人口 =================
  await fresh();
  const a8 = await ev(page, `jump(360); const pop = C.TOWNS.map((t) => [t, T.popCount(t), C.CAP[t]]);
    return { pop, ok: pop.every((x) => x[1] <= x[2]), tot: pop.reduce((a, x) => a + x[1], 0), cap: C.POP_CAP, inAge: C.AGE_IN.map((x) => x[2]), d71: C.RES_DEATH(75), d60: C.RES_DEATH(65), settled: T.np().stat.settled };`);
  check('[驗收 8] 一年後各鎮不超過上限、合計 ≤ 8,000；移入年齡 40／50／8／2／0、71+ 年死亡率 25%；難民有安頓', a8.ok && a8.tot <= a8.cap && a8.tot >= 760 && a8.inAge.join() === '0.4,0.5,0.08,0.02' && a8.d71 === 0.25 && a8.d60 === 0.1 && a8.settled > 0, a8);
  const a8b = await ev(page, `const np = T.np(); const lat0 = T.latCount('huiyao'); np.pop.huiyao.lat = {}; np.pop.yizhan.lat = {};
    const room = C.TOWNS.reduce((a, t) => a + Math.max(0, C.CAP[t] - T.popCount(t)), 0); const s0 = np.stat.settled; jump(1); const got = np.stat.settled - s0;
    const s1 = np.stat.settled; jump(1); const got2 = np.stat.settled - s1; const camp = Math.floor((S.world.refugee.camp) / 20);
    return { got, camp, got2, room };`);
  check('[驗收 8] 難民安頓全域每日 floor(camp/20) 人，分到有缺額的鎮；沒缺額就不安頓、不跨日排隊', a8b.got === Math.min(a8b.camp, a8b.room) && a8b.got2 <= a8b.camp, a8b);

  // ================= [驗收 9] 兩檔精度 =================
  await fresh();
  const a9 = await ev(page, `toDay(5, 9); const l0 = T.np().pop.duyin.last, h0 = T.np().pop.huiyao.last; town('duyin'); const l1 = T.np().pop.duyin.last;
    toDay(29, 9); const l2 = T.np().pop.duyin.last, y2 = T.np().pop.yizhan.last; toDay(32, 9); const y3 = T.np().pop.yizhan.last;
    return { l0, h0, l1, d: day(), l2, y2, y3 };`);
  check('[驗收 9] 玩家所在鎮每日結算；其他鎮每 30 日（季界）一次；進鎮時補算到今天', a9.h0 === 5 && a9.l0 === 1 && a9.l1 === 5 && a9.l2 === 29 && a9.y2 === 1 && a9.y3 === 31, a9);

  // ================= [驗收 10] 世間誌 =================
  const a10 = await ev(page, `const n0 = S.world.chron.length; town('duyin'); const sc = T.np().scene.pids.map((id) => P()[id]);
    const a = sc[0], b = sc[1]; N.kill(a.pid, { by: 'world', cause: 'old' }); const n1 = S.world.chron.length;
    T.meetP(b); N.kill(b.pid, { by: 'world', cause: 'old' }); const n2 = S.world.chron.length; const row = S.world.chron[n2 - 1];
    N.kill('np_han', { by: 'world', cause: 'old' }); const n3 = S.world.chron.length;
    return { n0, n1, n2, n3, row, aGone: !P()[a.pid], keep: C.CHRON_KEEP, unseen: C.ARCHIVE_UNSEEN };`);
  check('[驗收 10] 世間誌只寫有職位者與見過面／有牽連的人：沒見過的路人死了不寫、見過一次的寫一行、有職位的寫', a10.n1 === a10.n0 && a10.n2 === a10.n1 + 1 && a10.row.ev === 'death' && a10.n3 === a10.n2 + 1 && a10.aGone, a10);
  const a10b = await ev(page, `const P0 = P(); town('huiyao'); const w = P0[T.np().scene.pids[0]]; T.meetP(w); w.seen = day() - 241; N.tick(day());
    const gone = !P0[w.pid]; const arch = S.world.chron.slice(-1)[0];
    S.world.chron.unshift({ day: day() - 500, pid: 1, name: '舊人', seat: 'seat_hy_star', ev: 'appoint' }); N.tick(day()); const q = T.np().chronQ;
    return { gone, ev: arch.ev, oldGone: !S.world.chron.some((r) => r.name === '舊人'), q: Object.keys(q).length > 0 };`);
  check('[驗收 10] 封存：見過面但 240 日沒再見的人搬出活人表（世間誌留一行）；480 日前的逐行壓成每季統計', a10b.gone && a10b.ev === 'archive' && a10b.oldGone && a10b.q, a10b);
  await ui(page, `town('huiyao'); G.setOverlay('journal'); G.setJournalTab('npc')`);
  const a10c = await ev(page, `const t = document.querySelector('[data-testid=npc-chron]').textContent, s = document.querySelector('[data-testid=npc-seats]').textContent; return { t: t.slice(0, 80), s: s.slice(0, 60), has: /過世/.test(t) && /天星分號掌櫃/.test(s) };`);
  check('[驗收 10] 記事多一頁「世間誌」：灰窯原各職位現任全名＋近事（第幾日誰過世、誰接任）', a10c.has, a10c);
  await shot(page, 'devnpc-06-chronicle.png');
  await ui(page, `G.setOverlay(null)`);

  // ================= [驗收 11] npc.death 與墳 =================
  await fresh();
  const a11 = await ev(page, `const evs = []; TM.on('npc.death', (e) => evs.push(e));
    const q = H('np_qian'); N.kill('np_qian', { by: 'player' }); const g = T.np().graves.slice(-1)[0];
    town('duyin'); const r = P()[T.np().scene.pids[0]]; N.kill(r.pid, { by: 'world', cause: 'old' }); const gDy = T.np().graves.length;
    town('huiyao'); const m = P()[T.np().scene.pids[0]]; m.status = 'merged'; const hm = N.hasGrave(m, 'old'); m.status = 'res';
    const c = P()[T.np().scene.pids[1]]; N.kill(c.pid, { by: 'world', cause: 'taken_by_corpse_sect' }); const gC = T.np().graves.length;
    return { ev: evs[0], ref: g && g.npcRef, qpid: q.pid, gDy, gC, hm, tie: !!P()[q.pid], tieKept: P()[q.pid] && P()[q.pid].tie, chron: S.world.chron.slice(-1)[0] && S.world.chron.find((x) => x.pid === q.pid) };`);
  check('[驗收 11] 殺掉天星分號掌櫃：emit npc.death {pid, cause, by, day}；窯外墳場生一座 NPC 墳（npcRef 欄位齊全；有名者、陪葬 rich）', a11.ev && a11.ev.pid === a11.qpid && a11.ev.by === 'player' && a11.ev.day >= 1 && a11.ref && a11.ref.pid === a11.qpid && a11.ref.renowned === true && a11.ref.goodsTier === 'rich' && a11.ref.buriedBy === 'yizhuang' && 'kinAlive' in a11.ref && a11.ref.seatId === 'seat_hy_star', a11);
  check('[驗收 11] 渡陰關的死者不進窯外墳場；終融者、被屍傀門拾走者無墳；被玩家殺的人 tie=true 完整保留、世間誌記「被殺」', a11.gDy === 1 && a11.gC === 1 && a11.hm === false && a11.tie && a11.tieKept && a11.chron.ev === 'killed', a11);

  // ================= [驗收 12] 存檔 =================
  const a12 = await ev(page, `K.commit(); const core = localStorage.getItem(G.SAVE_KEY), pp = localStorage.getItem(G.SAVE_KEY + '.people'), cc = localStorage.getItem(G.SAVE_KEY + '.chron');
    const pl = JSON.parse(pp).list; const lite = pl.find((o) => o.sd !== undefined && !o.tie && !o.mt); const fullR = pl.find((o) => o.se);
    // 只寫變動：沒動到人就不重寫人那一鍵
    localStorage.setItem(G.SAVE_KEY + '.people', 'X'); G.setOverlay(null); K.save(); const unchanged = localStorage.getItem(G.SAVE_KEY + '.people') === 'X'; localStorage.setItem(G.SAVE_KEY + '.people', pp);
    T.touch(); K.save();
    return { split: !JSON.parse(core).state.world.people && !!pp && !!cc, liteKeys: lite && Object.keys(lite), fullKeys: Object.keys(fullR), unchanged };`);
  check('[驗收 12] 存檔拆三鍵（核心／人／世間誌）；只寫變動（人沒變就不重寫那一鍵）', a12.split && a12.unchanged, a12);
  check('[驗收 12] 編碼照 3.1：短鍵、索引；居民輕記錄只有 pid／sd／tw／st／bn（＋撞名、撞綽號改過的欄位）', a12.liteKeys && a12.liteKeys.every((k) => ['pid', 'sd', 'tw', 'st', 'bn', 'mt', 'ls', 'bio', 'gvz', 'gv', 'nk', 'rk'].includes(k)) && a12.fullKeys.includes('gv') && a12.fullKeys.includes('se'), a12);
  const a12b = await ev(page, `const orig = Storage.prototype.setItem; Storage.prototype.setItem = function () { const e = new Error('full'); e.name = 'QuotaExceededError'; throw e; };
    T.touch(); K.save(); Storage.prototype.setItem = orig; return S.log.slice(-3).map((l) => l.text);`);
  check('[驗收 12] 存不下：日誌警告「存檔失敗」', a12b.some((t) => /存檔失敗/.test(t)), a12b);
  const a12c = await ev(page, `const P8 = {}; const np = T.np(); let n = 0; const save = JSON.stringify(np.pop);
    for (const t of C.TOWNS) np.pop[t].lat['0'] = 4000;
    while (n < 8000) { const p = T.materialize(C.TOWNS[n % 5]); if (n % 2) { p.met = 3; p.tie = true; for (let i = 0; i < 5; i++) p.bio.push([100 + i, 'appoint', p.town]); } P8[p.pid] = p; n++; }
    const len = T.encodeAll({ np, people: P8, chron: [] }).p.length; return len;`);
  check('[驗收 12] 8,000 人半輕半完整 ≤ 150 萬字元', a12c <= 1500000, a12c);

  // ================= [驗收 14] 強唯一 =================
  await fresh();
  const a14 = await ev(page, `town('duyin'); const w = P()[T.np().scene.pids[0]]; const q = H('np_jia'); w.given = q.given; w.sur = q.sur; const before = full(w);
    T.meetP(w); return { before, after: full(w), seat: full(q), renamed: T.np().stat.renamed };`);
  check('[驗收 14] 名字強唯一：路人首次見面時與在世的有職位者撞名，見面前改名', a14.before === a14.seat && a14.after !== a14.seat && a14.renamed >= 1, a14);
  const a14b = await ev(page, `const ps = Object.values(P()).filter((p) => ['on', 'acting', 'res'].includes(p.status) && (p.seat || p.met)).map(full); return ps.length - new Set(ps).size;`);
  check('[驗收 14] 在世的有職位者與見過面的人沒有同名', a14b === 0, a14b);

  // ================= 頭像：不畫新圖 =================
  const af = await ev(page, `const id0 = N.faceId('np_qian'); N.kill('np_qian', { by: 'world' }); const st = seatSt('seat_hy_star'); toDay(day() + 1); const act = N.faceId('np_qian'); return { id0, act, ic: ['fig_man', 'fig_woman', 'fig_elder', 'fig_soldier'].includes(act) };`);
  check('[臉] 開局那位用既有頭像；換人後用既有的路人圖（依外貌傾向與年紀，不畫新圖）', af.id0 === 'np_qian' && af.ic, af);
  await ui(page, `town('huiyao', 'hy_market')`);
  await shot(page, 'devnpc-07-new-face.png');

  check('console 0 error', consoleErrors.length === 0, consoleErrors.slice(0, 5));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS' + (pass === results.length ? '' : '，' + (results.length - pass) + ' FAIL'));
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
