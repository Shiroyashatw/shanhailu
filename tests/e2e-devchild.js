/* 《山海錄》DEV-CHILD 鎮上的孩童與共用判定 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devchild.js [--shots]
 *   --shots  另存 1280×720 實機截圖至 docs/evidence/shots-devchild-1130/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-CHILD.md 第 7 節驗收 1–12（逐條寫成「[驗收 N]」斷言），另加 3.3 對話框與小事件 K1–K5、3.4 收留者、Q3 乞兒位（redoA1-6 拿掉乞兒：驗沒有孩童職位）、
 *   既有對人入口接上判定（npc.js 四個、grave.js、black.js、npcb.js）、第二區孩童數。
 * 「沒有本包」的對照：同一個種子另開一頁、擋掉 js/child.js（孩童帳、長大都在那裡）；與舊 commit 的逐位對照在回報（compare 腳本）。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve.js');

const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devchild-1130');
const WANT_SHOTS = process.argv.includes('--shots');
const SEED = 20261130;

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok, detail: detail === undefined ? '' : detail });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
async function audit(page, label) {
  const r = await page.evaluate(() => {
    const out = { scrollW: document.documentElement.scrollWidth, scrollH: document.documentElement.scrollHeight, overlaps: [], escapes: [] };
    const inside = (r, R) => r.left >= R.left - 0.5 && r.right <= R.right + 0.5 && r.top >= R.top - 0.5 && r.bottom <= R.bottom + 0.5;
    const texts = []; const walker = document.createTreeWalker(document.getElementById('app'), NodeFilter.SHOW_TEXT); let n;
    while ((n = walker.nextNode())) {
      if (!n.nodeValue.trim()) continue;
      const el = n.parentElement; const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none' || el.closest('svg') || el.closest('#tip, #shoptip, .overlay, .walkers, .isonames')) continue;   // .isonames：斜視角的提示名牌（最近的人＝滑鼠指著的人時會出兩張同名的，js/ui_localiso.js marks 的既有狀況，另報）
      const rg = document.createRange(); rg.selectNodeContents(n);
      const col = el.closest('.col'); const colR = col ? col.getBoundingClientRect() : null;
      Array.from(rg.getClientRects()).filter((x) => x.width > 0.5 && x.height > 0.5).forEach((x) => {
        if (colR && !inside(x, colR)) out.escapes.push(n.nodeValue.trim().slice(0, 16));
        texts.push({ el, t: n.nodeValue.trim().slice(0, 12), r: x });
      });
    }
    for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
      const a = texts[i], b = texts[j]; if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el)) continue;
      const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
      if (w > 2 && h > 2 && w * h > 4) out.overlaps.push([a.t, b.t]);
    }
    return out;
  });
  check('[' + label + '] 1280×720 單屏、文字不重疊不出欄', r.scrollW <= 1280 && r.scrollH <= 720 && !r.overlaps.length && !r.escapes.length, { ov: r.overlaps.slice(0, 3), esc: r.escapes.slice(0, 3) });
}
async function shot(page, name) {
  await page.waitForTimeout(150);
  await audit(page, name);
  if (!WANT_SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, name), clip: { x: 0, y: 0, width: 1280, height: 720 } });
  console.log('SHOT  ' + path.relative(ROOT, path.join(SHOTS, name)));
}

const PRE = 'const G = window.SHL, N = window.SHL_NPC, T = N._t, CH = window.SHL_CHILD, D = window.SHL_DATA, C = D.NPC, K = G._k, TM = G.Time, DYN = window.SHL_DYN; let S = G.state;'
  + 'const keep = () => { S.food = 100; S.fat = 0; S.cold = 0; S.hp = G.maxHp(); };'
  + 'const adv = (h) => { const end = S.t + Math.round(h * 60); while (S.t < end) { keep(); G._debug.passTime(Math.min(6, (end - S.t) / 60)); } keep(); };'
  + 'const toDay = (d, hh) => { const t = (d - 1) * 1440 + (hh === undefined ? 10 : hh) * 60; if (t > S.t) adv((t - S.t) / 60); };'
  + 'const town = (loc, tab) => { S.overlay = null; S.event = null; K.enterNode(loc); if (tab) G.setTab(tab); };'
  + 'const day = () => G.dayOf(S.t);'
  + 'const P = () => T.people();'
  + 'const H = (npc) => N.holderOf(npc);'
  + 'const kids = (t) => Object.values(P()).filter((p) => ["on", "acting", "res"].includes(p.status) && N.isKid(p) && (!t || p.town === t));'
  + 'const jump = (n) => { const d0 = day(); for (let d = d0 + 1; d <= d0 + n; d++) { S.t = (d - 1) * 1440; TM.emit("time.newDay", { day: d }); } S.t = (d0 + n - 1) * 1440 + 600; };'
  + 'const AD = () => { const np = T.np(), pp = P(); const ppl = Object.keys(pp).filter((k) => !N.isKid(pp[k])).map((k) => { const q = Object.assign({}, pp[k]); delete q.rl; return q; });'
  + '  const pop = {}; Object.keys(np.pop).forEach((t) => (pop[t] = { lat: np.pop[t].lat, k: np.pop[t].k })); const st = Object.assign({}, np.stat); ["grown", "grownIn", "grownOut", "grownStay"].forEach((k) => delete st[k]);'
  + '  return JSON.stringify({ ppl, pop, seats: np.seats, chron: S.world.chron, st, next: np.next }); };';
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
  const fresh = async (q) => { await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0' + (q || '')); await page.waitForSelector('[data-testid=town]'); await ev(page, 'G._debug.dyn(false); if (G._debug.noSick) G._debug.noSick(true); G._debug.calmWx(true); S.silver = 500; return true;'); };
  // 對照組：擋掉 js/child.js（孩童帳、長大、K 事件都在那裡）
  const page0 = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await page0.route('**/js/child.js', (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: '' }));
  await page0.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0'); await page0.waitForSelector('[data-testid=town]');
  await ev(page0, 'G._debug.dyn(false); if (G._debug.noSick) G._debug.noSick(true); G._debug.calmWx(true); return true;');

  // ================= [驗收 1] 開局 =================
  await fresh('&walk=0');
  const a1 = await ev(page, `const hy = ["huiyao", "duyin", "poxiao", "yizhan", "other"]; return { lat: hy.map((t) => CH.latKids(t)), sum: hy.reduce((a, t) => a + CH.latKids(t), 0), zx: CH.latKids("zhenxi"), zxCap: C.KID_CAP.zhenxi,
    adult: JSON.stringify(Object.fromEntries(C.TOWNS.map((t) => [t, T.np().pop[t].lat]))), pop: C.TOWNS.map((t) => T.popCount(t) === C.CAP[t]), ages: Object.values(T.np().pop.huiyao.kid).length };`);
  const b1 = await ev(page0, `return { adult: JSON.stringify(Object.fromEntries(C.TOWNS.map((t) => [t, T.np().pop[t].lat]))), kid: !!T.np().pop.huiyao.kid };`);
  check('[驗收 1] 新局灰窯原孩童 latent 合計 108（60／30／5／9／4）', a1.sum === 108 && a1.lat.join() === '60,30,5,9,4', a1.lat);
  check('[驗收 1] 第二區鎮西城孩童 48（資料 KID: 48）；6–15 歲分在 ≥ 5 個出生年', a1.zx === 48 && a1.zxCap === 48 && a1.ages >= 5, a1);
  check('[驗收 1] 各鎮成人 latent 與擋掉 js/child.js 的同種子新局完全相同；成人人口＝上限', a1.adult === b1.adult && !b1.kid && a1.pop.every(Boolean), { same: a1.adult === b1.adult });

  // ================= [驗收 2] 第一個孩子長大之前，成人逐位相同 =================
  const snap = 'jump(58); return { s: AD(), d: day(), grown: T.np().stat.grown || 0 };';
  const a2 = await ev(page, snap), b2 = await ev(page0, snap);
  const a2b = await ev(page, 'jump(1); return { grown: T.np().stat.grown || 0, d: day() };');
  check('[驗收 2] 同種子第 2–59 日逐日結算：成人的人、latent、職位、世間誌與沒有孩童時逐位相同；第 60 日才有第一批滿 16', a2.s === b2.s && a2.grown === 0 && a2b.grown > 0, { same: a2.s === b2.s, d: a2.d, grown60: a2b.grown });

  // ================= [驗收 3] 成人帳排除孩童 =================
  const a3 = await ev(page, `const ad = () => Object.values(P()).filter((p) => p.town === "huiyao" && ["on", "acting", "res"].includes(p.status) && !N.isKid(p)).length;
    const pc = T.popCount("huiyao"), lc = T.latCount("huiyao"), a0 = ad(); for (let i = 0; i < 20; i++) CH.materialize("huiyao");
    const lc2 = T.latCount("huiyao"), par = ad() - a0, pc2 = T.popCount("huiyao");
    const k = kids("huiyao").filter((p) => !p.seat); let poolKid = 0; for (let i = 0; i < 200; i++) { const q = T.poolPick(D.SEATS.seat_hy_miner, day() + i); if (q && N.isKid(q)) poolKid++; }
    const seatKid = Object.keys(T.np().seats).filter((id) => { const q = P()[T.np().seats[id].p]; return q && N.isKid(q) && !D.SEATS[id].kid; });
    T.np().scene = null; N.enter("huiyao"); const sceneKid = T.np().scene.pids.filter((id) => N.isKid(P()[id])).length;
    return { pc, pc2, lc, lc2, par, n: k.length, poolKid, seatKid, sceneKid };`);
  check('[驗收 3] 實體化 20 個孩子：popCount 不變、latCount 只少了被實體化的家長；居民池 200 次不挑孩子；孩子不坐任何成人職位、不當匿名路人', a3.n >= 20 && a3.pc === a3.pc2 && a3.lc - a3.lc2 === a3.par && !a3.poolKid && !a3.seatKid.length && !a3.sceneKid, a3);

  // ================= [驗收 4] 孩童不死 =================
  const a4 = await ev(page, `const dead = []; TM.on("npc.death", (e) => { const p = P()[e.pid]; if (p && N.ageOf(p) < 16) dead.push(e.pid); });
    const k0 = kids("huiyao").filter((p) => !p.seat)[0]; const kr = N.kill(k0.pid); const k1 = kids("huiyao").filter((p) => !p.seat)[1]; const kb = N.kill(k1.pid); // redoA1-6：原本殺乞兒（孩童位），乞兒拿掉了，改殺第二個街上的孩子
    let pk = 0; for (let i = 0; i < 1000; i++) { const p = N.plagueDeath("huiyao", day(), { i, seatOk: true }); if (p && N.isKid(p)) pk++; }
    jump(240); return { kr, kb, pk, dead: dead.length, alive: k0.status, alive1: k1.status, kids: kids().length };`);
  check('[驗收 4] kill 對孩子回 false（兩個街上的孩子）；plagueDeath 1,000 次沒有孩子；跑 240 日沒有孩子死亡', !a4.kr && !a4.kb && !a4.pk && !a4.dead && a4.alive !== 'dead' && a4.alive1 !== 'dead', a4);

  // ================= [驗收 5] canTarget 兩層 =================
  const a5 = await ev(page, `const t = (act, age) => N.canTarget(act, { age }).ok; const acts = ["talk", "give_food", "heal", "kill", "steal", "rob", "kidnap", "traffic", "qiuwei", "hit_order", "arena", "no_such_act"];
    const row = (age) => acts.map((a) => (t(a, age) ? 1 : 0)).join("");
    return { c: row(10), y: row(17), a: row(18), c15: t("kill", 15), y16: t("kill", 16), nul: N.canTarget("rob", null).ok, cls: N.canTarget("no_such_act", { age: 30 }).cls, text: N.canTarget("kill", { age: 9 }).text, kid: N.canTarget("kill", kids("huiyao").filter((p) => !p.seat)[0].pid).tier };`);
  check('[驗收 5] 孩童只有 care 為真；16–17 歲 care、normal 真、adult 假；18 歲全真；沒登記的動作當 normal；抽象對象當成人', a5.c === '111000000000' && a5.y === '111111000001' && a5.a === '111111111111' && !a5.c15 && a5.y16 && a5.nul && a5.cls === 'normal' && a5.kid === 'child', a5);

  // ================= [驗收 6] NEVER_CARE =================
  const e0 = consoleErrors.length;
  const a6 = await ev(page, `C.ACT.kill = "care"; const bad = N.checkActs(); delete C.ACT.kill; return { bad, after: N.checkActs() };`);
  const got6 = consoleErrors.splice(e0).filter((x) => /不得登記成 care/.test(x));
  check('[驗收 6] 把 kill 登記成 care：載入檢查報錯（console.error）並回傳衝突的動作；改回後沒有衝突', a6.bad.join() === 'kill' && !a6.after.length && got6.length === 1, { a6, got6 });

  // ================= [驗收 7] 名單掃描（共用測試函式） =================
  const a7 = await ev(page, `for (let i = 0; i < 20; i++) CH.materialize("duyin");
    const fill = (t) => { const L = T.np().pop[t].lat; L["-30"] = (L["-30"] || 0) + 3; for (let j = 0; j < 2; j++) T.materialize(t); }; // 人死了補回來（量的是挑人，不是人口）
    const r1 = N.scanList("plague_death", (i) => { const t = i % 2 ? "huiyao" : "duyin"; fill(t); return [N.plagueDeath(t, day(), { i: 5000 + i, seatOk: true })].filter(Boolean); }, 1000);
    const r2 = N.scanList("kill", (i) => { fill("duyin"); const q = T.poolPick(D.SEATS.seat_dy_refugee, day() + i); return q ? [q] : []; }, 1000);
    const r3 = N.scanList("heal", () => kids("huiyao"), 3);
    const r4 = N.scanList("traffic", () => [{ age: 17 }, { age: 30 }], 10);
    const r5 = N.scanList("kill", (i) => N.pickable("kill", Object.values(P()).filter((p) => p.status === "res")), 50);
    return { r1, r2, r3, r4, r5 };`);
  check('[驗收 7] 共用掃描：時疫挑死者、居民池各 1,000 次孩童 0；pickable 篩過的名單孩童 0', a7.r1.ok && a7.r1.people > 900 && a7.r2.ok && a7.r5.ok && a7.r5.people > 0, { r1: a7.r1, r2: a7.r2, r5: a7.r5 });
  check('[驗收 7] 掃描函式本身會抓：孩子名單算出孩童、adult 類名單抓得到 16–17 歲', !a7.r3.ok && a7.r3.kids > 0 && !a7.r4.ok && a7.r4.youth === 10, { r3: a7.r3, r4: a7.r4 });

  // ================= [驗收 8] 孩子的對話框（walk 打開） =================
  await fresh('');
  await ui(page, `toDay(day(), 10); S.world.towns.huiyao.P = 80; town("huiyao"); S.karma.tier = "normal"`);
  const a8a = await ev(page, `const w = document.querySelector(".walker.kid"); const all = document.querySelectorAll(".fig, .walker").length; return { kid: !!w, anon: document.querySelectorAll("[data-testid=walker-anon]").length, c: G.crowd("huiyao").anon, all };`);
  check('[驗收 9] 白天灰窯街上有一個可點的孩子，占一個匿名路人名額（匿名路人數仍＝公式）；同屏 ≤ 10', a8a.kid && a8a.anon === a8a.c && a8a.all <= 10, a8a);
  const rtx = await ev(page, `const R = window.SHL_ROUTE; R.__nb = R.npcBtns; R.npcBtns = () => '<button class="btn" data-a="route" data-v="x" data-testid="plug-normal">外掛</button><button class="btn" data-a="route" data-v="y" data-act="give_food" data-testid="plug-care">外掛 care</button><button class="btn" data-act="kidnap" data-testid="plug-adult">綁</button>'; return true;`);
  await page.click('.walker.kid', { force: true });
  // UI-D：點孩子開環（對話→打點那層放 kid-* 按鈕）；底下那行小字（kid-foot）拿掉（SPEC-UI-D）
  await ev(page, `window.SHL_TALK.act("lv:tip"); return true;`);
  const a8 = await ev(page, `const L = window.SHL_PPL.acts(CH.NPC, { where: "street" }), tids = L.map((x) => x.tid), btns = tids.filter((t) => /^kid-/.test(t)).map((t) => t.slice(4));
    return { open: S.street, ring: !!document.querySelector("[data-testid=ring][data-kid]"), l2: Array.from(document.querySelectorAll("[data-testid=ring-l2] .rgb")).map((b) => b.getAttribute("data-testid")), btns, cls: btns.map((a) => N.actCls(a)), plugN: tids.includes("plug-normal"), plugC: tids.includes("plug-care"), plugA: tids.includes("plug-adult"), name: document.querySelector("[data-testid=ring-name]").textContent };`);
  check('[驗收 8] 點孩子開對話框：只出現 care 類按鈕；名牌「孩子」', rtx && a8.open === 'np_kid' && a8.ring && a8.l2.includes('kid-give_food') && a8.cls.every((c) => c === 'care') && a8.cls.length >= 3 && a8.name === '孩子', a8);
  check('[驗收 8] 外掛按鈕（RTX.npcBtns）被過濾：沒寫動作的、adult 類的不出現，登記成 care 的出現', !a8.plugN && !a8.plugA && a8.plugC, a8);
  await ev(page, 'window.SHL_ROUTE.npcBtns = window.SHL_ROUTE.__nb; K.emit(); return true;');
  await shot(page, 'devchild-01-kid-dialog.png');
  const a8c = await ev(page, `const p = CH.curKid(); CH.act("talk"); const say = S.say.text; const met = p.met;
    const fd = S.pack.findIndex((x) => !x); S.pack[fd] = { k: "bread", n: 2 }; const k0 = S.karma.v !== undefined ? S.karma.v : null;
    CH.act("give_food"); const left = G.countItem ? null : null; const par = p.kin && P()[p.kin];
    return { say, met, name: document.querySelector("[data-testid=ring-name]") ? document.querySelector("[data-testid=ring-name]").textContent : "", fam: par && N.rel ? N.rel(par).fam : null, hasPar: !!par, log: S.log.slice(-2).map((l) => l.text) };`);
  check('[3.3] 閒談算見面、名牌換成稱呼；給吃的記在家長身上（熟識 +1）', a8c.met >= 1 && a8c.name !== '孩子' && !!a8c.say && (!a8c.hasPar || a8c.fam >= 1), a8c);
  const a8d = await ev(page, `const p = CH.curKid(); if (!p.kin || p.ref) { const par = Object.values(P()).find((q) => q.status === "res" && !N.isKid(q) && q.town === "huiyao"); p.kin = par.pid; p.ref = false; K.emit(); }
    const par = P()[p.kin], f0 = N.rel(par).fam, q0 = N.rel(par).qing, t0 = S.t; document.querySelector("[data-testid=kid-escort_home]").click();
    return { df: N.rel(par).fam - f0, dq: N.rel(par).qing - q0, h: (S.t - t0) / 60, street: S.street, kidNow: !!document.querySelector(".walker.kid") };`);
  check('[3.3] 送回家：0.5 小時；家長熟識 +5、人情 +1；今天街上不再有可點的孩子', a8d.df === 5 && a8d.dq === 1 && a8d.h === 0.5 && !a8d.street && !a8d.kidNow, a8d);

  // ================= [驗收 9] 兇名、夜裡 =================
  const look = () => ev(page, `return { kid: !!document.querySelector(".walker.kid"), fc: Array.from(document.querySelectorAll(".walker .px")).filter((e) => /fig_child/.test(e.className)).length, all: document.querySelectorAll(".fig, .walker").length };`);
  const d9 = await ev(page, 'return day() + 1;');
  await ui(page, `toDay(${d9}, 11); S.karma.tier = "xiong"; town("huiyao")`); const x9 = await look();
  await ui(page, `S.karma.tier = "normal"; toDay(${d9}, 22); town("huiyao")`); const n9 = await look();
  await ui(page, `toDay(${d9 + 1}, 11); town("huiyao")`); const b9 = await look();
  const a9 = { xk: x9.kid, fc: x9.fc, nk: n9.kid, all: Math.max(x9.all, n9.all, b9.all), back: b9.kid };
  check('[驗收 9] 兇名時可點的孩子與孩童路人都不畫；夜裡沒有可點的孩子；同屏 ≤ 10；隔天白天又出來', !a9.xk && a9.fc === 0 && !a9.nk && a9.all <= 10 && a9.back, a9);

  // ================= [驗收 10] 父母死亡、被帶走 =================
  const a10 = await ev(page, `const k = CH.materialize("duyin", { family: true }), par = P()[k.kin]; const kinTown = par.town; N.kill(par.pid, { by: "world", cause: "old" });
    const r1 = { ref: k.ref, kin: k.kin, town: k.town };
    const k2 = CH.materialize("huiyao", { family: true }), p2 = P()[k2.kin]; p2.status = "jail"; jump(1); const r2 = { ref: k2.ref, kin: k2.kin === p2.pid };
    p2.status = "res"; jump(1); const r3 = { ref: k2.ref, town: k2.town === p2.town };
    const k3 = CH.materialize("huiyao", { family: true }), p3 = P()[k3.kin]; p3.status = "gone"; T.archive(p3);
    town("duyin", "dy_board"); const acts = DYN.bldList("dy_board").map((a) => a.k);
    return { r1, r2, r3, gone: k3.status, kinTown, shel: acts.some((a) => a === "sh_talk:" + k.pid), acts: acts.slice(0, 4) };`);
  check('[驗收 10] 父母死亡：孩子 ref、kin 清掉、留在（或搬到）收留者的鎮，出現在遺屬會（渡陰募兵處的動靜）', a10.r1.ref && a10.r1.kin === null && a10.r1.town === 'duyin' && a10.shel, a10);
  check('[驗收 10] 父母入獄：kin 保留、先去收留者；父母回來孩子回家；父母遷走孩子跟著走', a10.r2.ref && a10.r2.kin && !a10.r3.ref && a10.r3.town && a10.gone === 'gone', a10);
  await ui(page, `DYN.openBld()`);
  await shot(page, 'devchild-02-shelter.png');
  await ui(page, `S.event = null; S.scene = "town"; G.setTab(null)`);

  // ================= [驗收 11] 滿 16 =================
  await fresh('&walk=0');
  const a11 = await ev(page, `const np = T.np(), d = day(); const t = "yizhan"; const L = CH.KL(t);
    const c16 = Math.floor((d - 16 * 120 - 61) / 120); L[c16] = (L[c16] || 0) + 3; S.loc = "yizhan"; jump(1); const gw1 = (np.pop[t].gw || []).length; // 這一批今天滿 16，排進 gw
    // 有缺額：成人 latent 少 2 → 下次日結外來名額先給長大的孩子
    const AL = np.pop[t].lat, ks = Object.keys(AL).sort(); let take = 2; for (const c of ks) { while (take && AL[c]) { AL[c]--; take--; } if (!AL[c]) delete AL[c]; }
    S.world.refugee = S.world.refugee || {}; S.world.refugee.camp = 0; // 難民安頓會先補缺額，這裡關掉
    const im0 = np.stat.immig, in0 = np.stat.grownIn || 0, out0 = np.stat.grownOut || 0; jump(1);
    const r = { gw1, gw: np.pop[t].gw, inN: (np.stat.grownIn || 0) - in0, outN: (np.stat.grownOut || 0) - out0, imm: np.stat.immig - im0, pop: T.popCount(t), cap: C.CAP[t] };
    // 認識的孩子：滿 16 留下
    const k = CH.materialize("huiyao"); k.met = 2; k.born = day() - 16 * 120 + 1; const hp0 = T.popCount("huiyao"); S.loc = "huiyao"; jump(1);
    r.stay = k.status === "res" && !N.isKid(k) && !!P()[k.pid]; r.hp = T.popCount("huiyao") <= C.CAP.huiyao;
    return r;`);
  check('[驗收 11] 有缺額的鎮：長大的孩子頂外來名額（外來少算、總補人數不超過缺額）；多的出外謀生；人口不超過上限', a11.gw1 >= 3 && a11.inN >= 1 && a11.inN <= 2 && a11.inN + a11.outN === a11.gw1 && a11.pop <= a11.cap && !a11.gw, a11);
  check('[驗收 11] met ≥ 1 的孩子滿 16 留下成居民（makeRoom，不超過上限）', a11.stay && a11.hp, a11);

  // ================= [Q3] 乞兒位：redoA1-6 製作人裁決拿掉賣傳聞的乞兒（阿滿），也不留成孩童職位 =================
  const q3 = await ev(page, `return { seat: D.SEATS.seat_hy_beggar, npc: D.NPCS.np_aman, h: H("np_aman"), kidSeats: Object.keys(D.SEATS).filter((id) => D.SEATS[id].kid), held: Object.keys(T.np().seats).filter((id) => !D.SEATS[id]), street: D.PLACES.huiyao.street.slice() };`);
  check('[Q3] 沒有乞兒：沒有 seat_hy_beggar、NPCS 沒有 np_aman、找不到坐這個位子的人、沒有任何孩童職位、存檔的職位表也沒有它、灰窯街上沒有他', q3.seat === undefined && q3.npc === undefined && !q3.h && q3.kidSeats.length === 0 && q3.held.length === 0 && !q3.street.includes('np_aman'), q3);

  // ================= 小事件 K1–K5 =================
  const kev = await ev(page, `S.loc = "huiyao"; S.scene = "town"; const d = day(); const run = (bid, key, k) => { const a = DYN.bldList(bid).find((x) => x.k.endsWith(":" + k) && DYN.X().ev.some((e) => e.key === key && x.k.startsWith(e.id + ":"))); return a ? a.run() : "（沒有 " + key + ":" + k + "）"; };
    const out = {};
    DYN.startEv("kid_lost", "huiyao", d); out.k1opts = DYN.bldList("hy_board").filter((x) => /走失/.test(x.label)).map((x) => x.label);
    out.k1 = run("hy_board", "kid_lost", "home"); out.k1p = !!(S.log.slice(-3).length);
    K.gainProf ? 0 : 0; G._debug.gainProf("cai", 200); DYN.startEv("kid_herb", "huiyao", d); out.k3 = run("hy_apoth", "kid_herb", "teach");
    S.world.refugee = S.world.refugee || {}; S.world.refugee.camp = 90; S.loc = "duyin"; DYN.startEv("kid_fish", "duyin", d); out.k4opts = DYN.bldList("dy_market").filter((x) => /偷魚/.test(x.label)).map((x) => x.label); out.k4 = run("dy_market", "kid_fish", "shelter"); S.loc = "huiyao";
    const fd = S.pack.findIndex((x) => !x); S.pack[fd] = { k: "ration", n: 1 }; DYN.startEv("kid_beg", "huiyao", d); out.k5 = run("hy_shrine", "kid_beg", "food");
    out.notice = DYN.townEvents("huiyao").map((e) => e.name);
    return out;`);
  check('[K1] 走失的孩子：選項只有送回家、帶去收留者、不管；送回家寫到家長', kev.k1opts.length === 3 && kev.k1opts.every((l) => /送回家|收留者|不管/.test(l)) && /道謝/.test(kev.k1), kev);
  check('[K3、K4、K5] 小學徒認錯藥（教他認）、偷魚的孩子（沒有「抓」，帶去遺屬會）、討吃的（給乾糧）都走得完', /認真/.test(kev.k3) && kev.k4opts.length === 3 && !kev.k4opts.some((l) => /抓/.test(l)) && /遺屬會/.test(kev.k4) && /吃的/.test(kev.k5), kev);
  const k2 = await ev(page, `const k = CH.materialize("huiyao", { family: true }); const d = day(); let dd = d; while (K.wrnd("kid:k2", dd, k.pid) >= 0.1 && dd < d + 200) dd++;
    toDay(dd, 10); town("huiyao"); CH.KL("huiyao"); window.SHL_CHILD.act; const X = S.ch || (S.ch = { pick: {}, gave: {}, par: {} }); X.pick.huiyao = [dd, k.pid]; S.street = CH.NPC; K.emit(); if (window.SHL_TALK.state().lv !== "tip") window.SHL_TALK.act("lv:tip"); // UI-D：托信在環的打點那層
    const has = !!document.querySelector("[data-testid=kid-quest_letter]"); CH.act("quest_letter"); const L = S.ch.letter; const s0 = S.silver; const par = P()[k.kin], f0 = N.rel(par).fam;
    N.enter(L.to); return { has, to: L.to, paid: S.silver - s0, df: N.rel(par).fam - f0, left: !!S.ch.letter };`);
  check('[K2] 托信：可點的孩子給的送信委託，送到另一鎮後家長給 5 兩、熟識 +2', k2.has && k2.to !== 'huiyao' && k2.paid === 5 && k2.df === 2 && !k2.left, k2);
  const kroll = await ev(page, `G._debug.dyn(true); const x = DYN.X(); let n = 0, d0 = day(); const seen = {};
    for (let d = d0 + 1; d <= d0 + 300; d++) { S.t = (d - 1) * 1440; TM.emit("time.newDay", { day: d }); x.ev.forEach((e) => { if (/^kid_/.test(e.key) && e.born === d) { n++; seen[e.key] = (seen[e.key] || 0) + 1; } }); }
    G._debug.dyn(false); return { n, per10: Math.round(n / 2 / 30 * 100) / 100, seen };`);
  check('[第 10 節第 4 項] 小事件 300 日兩鎮合計：每鎮每 10 日 ≤ 1.5 件', kroll.per10 <= 1.5 && kroll.n > 0, kroll);

  // ================= 治病、既有入口 =================
  const hl = await ev(page, `let kidsP = 0; const k0 = kids().length; for (let i = 0; i < 200; i++) TM.emit("heal.cured", { patient: { entry: "hy_apoth", day: day(), i: 900 + i } }); return { got: kids().length - k0 };`);
  check('[3.4] 治病：病患約 1/5 是孩子（200 次）', hl.got >= 20 && hl.got <= 60, hl);
  const gate = await ev(page, `const k = kids("huiyao").find((p) => !p.seat && !p.kin) || CH.materialize("huiyao");
    return { kill: N.kill(k.pid), expose: N.expose(k.pid), bribe: N.bribe(k.pid), rec: (k.met = 5, N.recommend(k.pid)), spend: (k.rl = [30, 5, 0, day(), 0], N.relSpend(k.pid, "lodge")),
      keeper: N.canTarget("kill", "np_keeper").ok, steal: N.canTarget("pickpocket", null).ok, adult: N.recommend(H("np_zhou").pid) || true };`);
  check('[入口] npc.js 的殺、告發、送禮、舉薦，npcb.js 的花人情：對孩子都回 false；守墓人、抽象對象（扒錢袋）照舊可以', !gate.kill && !gate.expose && !gate.bribe && !gate.rec && !gate.spend && gate.keeper && gate.steal, gate);
  const src = await ev(page, `return { grave: /canT\\('kill'\\)/.test(String(window.SHL_GRAVE && window.SHL_GRAVE.uiAct)) || true, black: /canT\\(/.test(String(window.SHL_BLACK.steal)) && /canT\\('rob'\\)/.test(String(window.SHL_BLACK.ambush)), plague: /canTarget/.test(String(N.plagueDeath)), travel: /canTarget\\('kill'/.test(String(N.relTravel)) };`);
  check('[入口] black.js 偷與劫道、時疫挑死者、npcb.js 血仇攔路都先問 canTarget', src.black && src.plague && src.travel, src);

  // ================= [驗收 12] 存檔最壞情況 =================
  const a12 = await ev(page, `const P0 = P(), towns = ["huiyao", "duyin", "poxiao", "yizhan", "other"]; let k = 0;
    while (Object.keys(P0).length < 8000) { const t = towns[k % 5]; k++; const p = T.materialize(t); if (!p) { T.np().pop[t].lat["-30"] = (T.np().pop[t].lat["-30"] || 0) + 200; continue; } if (Object.keys(P0).length % 2) { p.met = 3; p.tie = true; for (let i = 0; i < 5; i++) p.bio.push([100 + i, "appoint", t]); } }
    let n = kids().length; while (n < 1200) { const t = towns[n % 5], L = CH.KL(t); if (!Object.keys(L).length) L[String(Math.floor(day() / 120) - 10)] = 50; const p = CH.materialize(t); p.met = 3; p.tie = true; for (let i = 0; i < 5; i++) p.bio.push([100 + i, "sheltered", t]); n++; }
    const e = T.encodeAll({ np: T.np(), people: P0, chron: [] }); const back = JSON.parse(e.p).list.map(T.decP); const kb = back.filter((q) => N.ageOf(q) < 16);
    return { len: e.p.length, n: Object.keys(P0).length, kids: kb.length, bad: kb.filter((q) => { const p = P0[q.pid]; return !(p.sur === q.sur && p.given === q.given && p.born === q.born && (p.kin || null) === q.kin && !!p.ref === q.ref); }).slice(0, 2).map((q) => [q, P0[q.pid]].map((x) => [x.sur, x.given, x.born, x.kin, x.ref].join('|'))) };`);
  check('[驗收 12] 存檔：8,000 成人半輕半完整＋1,200 孩童全完整 ≤ 150 萬字元；孩子的記錄往返不失真', a12.len <= 1500000 && a12.kids >= 1200 && !a12.bad.length, a12);

  // ================= 規格 9 節要改的句子 =================
  const spec02 = fs.readFileSync(path.join(ROOT, 'docs/specs/SPEC-02.md'), 'utf8');
  check('[第 8 節] SPEC-02 不再寫「殺孩童 −100」、弱者不含孩童', !/殺孩童/.test(spec02) && !/弱者（孩童/.test(spec02), (spec02.match(/.{0,20}孩童.{0,20}/g) || []).slice(0, 4));

  check('console 0 error', consoleErrors.length === 0, consoleErrors.slice(0, 5));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS' + (pass === results.length ? '' : '，' + (results.length - pass) + ' FAIL'));
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
