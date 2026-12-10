// V2-PH 時間與步伐：走路一步 1 分鐘（兩步一刻，半步 halfStep 時鐘與鎮民不動）、畫面時鐘一步跳一分鐘、飽食消耗減半、
// 鎮民每步最多動一格（重負也一樣；附近有危險時照舊多動）、敵人照你的腳程多動、騎馬一步半分鐘、等待休息的分鐘不變、S.t 永遠偶數、換日只一次
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const url = 'file://' + path.resolve(__dirname, '../index.html');
const SHOT = process.env.SHOT_DIR || '/tmp/claude-0/s/256272881378/scratchpad/ph';
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  await p.evaluate(() => {
    const T = window.T = {};
    T.fail = []; T.ok = (c, m) => { if (!c) T.fail.push(m); };
    T.at = (h, d) => { S.t = d * 1440 + h * 60; SHL_TIME._force({ wx: 'clear' }); };
    T.rest = () => { P.fat = 0; P.sat = 80; P.hp = maxHp(); P.wanted = 0; P.pace = 0; P.inv = []; S.mount = { own: 0 }; };
    T.go = (map, x, y) => { if (mapId() !== map) gotoMap(map, x, y); P.x = x; P.y = y; P._path = null; headClose(); closePanel(); mapTick({}); };
    // 找一段 4 格長、走得通、沒東西的橫線（鎮上：屋外街上；野外：腳程 1 的地）
    T.line = (town) => {
      const ok = (x, y) => inb(x, y) && passable(x, y) && !OB[K(x, y)] && ZN[K(x, y)] < 0 && GR[K(x, y)] !== G.WATER && !entAt(x, y) && !!inTown(x, y) === town;
      const R = MAPS.wild.town.rect;
      for (let y = town ? R[1] + 2 : R[3] + 6; y < (town ? R[3] : R[3] + 30); y++) for (let x = town ? R[0] + 2 : R[0]; x < (town ? R[2] - 4 : R[2]); x++) {
        if (![0, 1, 2, 3].every(i => ok(x + i, y))) continue;
        if (!town) { const px = P.x, py = P.y; P.x = x + 1; P.y = y; const w = wxPace(); P.x = px; P.y = py; if (w !== 1) continue; }
        return [x, y];
      }
      return null;
    };
    // 在那段線上來回走：往前沒路（有人擋）就換邊
    T.step = () => {
      for (const d of [T.dir || 1, -(T.dir || 1)]) {
        const nx = P.x + d; if (nx < T.L[0] || nx > T.L[0] + 3 || entAt(nx, P.y)) continue;
        T.dir = d; const x0 = P.x; tryMove(d, 0); if (P.x !== x0) { if (P.x === T.L[0] || P.x === T.L[0] + 3) T.dir = -d; return true; }
      }
      return false;
    };
    T.foeAt = () => { for (let r = 3; r <= 5; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const x = P.x + dx, y = P.y + dy; if (Math.abs(dx) + Math.abs(dy) === r && inb(x, y) && passable(x, y) && !entAt(x, y) && los(x, y, P.x, P.y)) return [x, y]; } return null; };
    T.heavy = () => { P.inv = [{ id: 'mail', n: 1 }]; let n = 1; while (loadTier() < 3 && n < 999) { P.inv[0].n = ++n; } };
  });
  const r = await p.evaluate(() => {
    const { ok } = T, out = {};
    closePanel(); T.rest(); T.at(9, 2);
    T.go('wild', ...(MAPS.wild.town.gates ? MAPS.wild.town.gates[0] : [P.x, P.y]));
    T.L = T.line(true); ok(T.L, '鎮上找不到一段空街'); T.go('wild', T.L[0], T.L[1]); T.rest();

    // a. 空手、晴天、平地走 20 步：時間 +20 分（±2）；畫面時鐘每一步 +1 分；S.t 永遠偶數
    let t0 = S.t, c0 = clockT(), sat0 = P.sat, odd = 0, clockBad = 0, hudBad = 0;
    for (let i = 0; i < 20; i++) {
      ok(T.step(), 'a 走不動 ' + i); if (S.t % 2) odd++;
      const c = clockT(); if (c - c0 !== 1) clockBad++; c0 = c;
      const m = (document.getElementById('c-time').textContent.match(/(\d\d):(\d\d)/) || [])[2];
      if (+m !== c % 60) hudBad++;
    }
    out.a = [S.t - t0, clockBad, hudBad];
    ok(Math.abs(S.t - t0 - 20) <= 2, `a 走 20 步過了 ${S.t - t0} 分`);
    ok(!clockBad, `a 畫面時鐘有 ${clockBad} 步不是 +1 分`);
    ok(!hudBad, `a 抬頭的時間有 ${hudBad} 步跟 clockT 對不上`);
    // b. 飽食：照每小時的率算，20 步 ≈ 20 分鐘的量（改之前 40 分鐘）
    const exp = satRate({}) * (S.t - t0) / 60, used = sat0 - P.sat;
    out.b = [used, exp, satRate({}) * 40 / 60];
    ok(Math.abs(used - exp) < 0.05 && used < satRate({}) * 40 / 60 * 0.6, `b 飽食減少 ${used}（期望 ${exp}）`);

    // c. 鎮民：玩家每走一步，最多動一格（40 步）；重負＋疲累（m < 0.4）、附近沒野獸時也一樣
    const walkers = () => S.ents.filter(e => !e.dead && (e.k === 'npc' || e.k === 'ani') && !e.follow);
    // 每個鎮民每一步最多輪到一次 npcTurn（嚴格）；位置最多差一格，被別人換位擠一下的偶爾兩格（讓路的 swapEnt，改之前就有），不超過 2% 
    const watch = (n) => {
      let worst = 0, moved = 0, two = 0, turns = 0; const nt = npcTurn, cnt = new Map();
      npcTurn = function (e) { cnt.set(e, (cnt.get(e) || 0) + 1); return nt(e); };
      try {
        for (let i = 0; i < n; i++) {
          const before = new Map(walkers().map(e => [e, [e.x, e.y]])); cnt.clear();
          if (!T.step()) { waitTurn(); continue; }
          if (S.t % 2) odd++;
          for (const [e, c] of cnt) if (!e.follow && e.k !== 'mon') turns = Math.max(turns, c);
          for (const [e, q] of before) { if (e.dead || !S.ents.includes(e)) continue; const d = Math.abs(e.x - q[0]) + Math.abs(e.y - q[1]); if (d > 0) moved++; if (d >= 2 && d < 6) { two++; worst = Math.max(worst, d); } }   // 6 格以上是進出門、換位置（不是走）
        }
      } finally { npcTurn = nt; }
      return [turns, worst, two, moved];
    };
    T.at(10, 2); T.rest(); P.x = T.L[0]; P.y = T.L[1];
    const w1 = watch(40); out.c = w1;
    ok(w1[0] === 1 && w1[1] <= 2 && w1[2] <= w1[3] * 0.02 && w1[3] > 0, `c 空手：鎮民一步輪到 ${w1[0]} 次、最多動 ${w1[1]} 格、兩格的 ${w1[2]}／${w1[3]}`);
    T.rest(); T.heavy(); P.fat = 85; T.at(11, 2);
    const m0 = loadMult(loadTier()) * 0.85 * wxPace() * sickFx().pace; out.m = m0;
    ok(m0 < 0.4, `c 重負的腳程倍率 ${m0} 沒壓到 0.4 以下`);
    t0 = S.t; const w2 = watch(40); out.c2 = [w2, S.t - t0];
    ok(w2[0] === 1 && w2[1] <= 2 && w2[2] <= w2[3] * 0.02 && w2[3] > 0, `c 重負：鎮民一步輪到 ${w2[0]} 次、最多動 ${w2[1]} 格、兩格的 ${w2[2]}／${w2[3]}`);
    ok(S.t - t0 >= 100, `c 重負 40 步只過了 ${S.t - t0} 分`);

    // d. 重負＋附近有敵人：多出來的那一刻鎮民照走（慢就是會被追上），敵人照你的腳程多跑行動條
    const nt0 = npcTurn; let calls = 0, sm = 0; const sm0 = stepMins;
    npcTurn = function (e) { if (e.k !== 'mon' && !e.follow) calls++; return nt0(e); };
    stepMins = function () { return (sm = sm0()); };
    const ftk0 = foeTicks; let tks = 0; foeTicks = function (e, tk) { tks += tk; return ftk0(e, tk); };
    const oneStep = (danger) => {
      let n = 0;
      for (let i = 0; i < 12; i++) { calls = 0; tks = 0; const w = S.ents.find(e => e._paceFoe); if (w) w.dead = 1; if (danger) { const q = T.foeAt(); const f = spawnFoe('wolf', q[0], q[1]); f._paceFoe = 1; f.bar = -1e9; } T.step(); if (sm >= 4) return [calls / walkers().length, sm, dangerNear()]; n++; }
      return null;
    };
    const hold = oneStep(false), free = oneStep(true);
    out.d = [hold, free];
    ok(hold && Math.round(hold[0]) === 1, `d 重負沒危險：一步 ${hold && hold[1]} 分，鎮民動了 ${hold && hold[0]} 次（應該 1）`);
    ok(free && free[2] && Math.round(free[0]) === free[1] / 2, `d 重負有危險：一步 ${free && free[1]} 分，鎮民動了 ${free && free[0]} 次（應該照刻數）`);
    for (const e of S.ents) if (e._paceFoe) e.dead = 1;
    // 敵人的行動條：重負一步給的刻數比空手多
    const tkOf = (heavy) => { T.rest(); if (heavy) T.heavy(); let s = 0; for (let i = 0; i < 4; i++) { tks = 0; T.step(); s += tks; } return s; };
    const f = spawnFoe('wolf', T.L[0] + 1, T.L[1] - 6 >= 0 ? T.L[1] - 6 : T.L[1] + 6); f.bar = -1e9; f._paceFoe = 1;   // 條壓得很低：只量刻數，不讓牠真的動
    const tl = tkOf(false), th = tkOf(true); out.tk = [tl, th]; f.dead = 1;
    ok(th > tl * 1.2, `d 重負時敵人的刻數沒變多 ${tl} → ${th}`);
    npcTurn = nt0; stepMins = sm0; foeTicks = ftk0;
    S.ents = S.ents.filter(e => !e._paceFoe);

    // f. 站著等一下仍是 2 分鐘；坐下休息一小時；passTime(30) 30 分
    T.rest(); T.at(13, 2);
    t0 = S.t; waitTurn(); ok(S.t - t0 === 2, `f 等一下過了 ${S.t - t0} 分`);
    t0 = S.t; rest(1); ok(S.t - t0 === 60, `f 休息過了 ${S.t - t0} 分`);
    t0 = S.t; passTime(30, {}); ok(S.t - t0 === 30, `f passTime(30) 過了 ${S.t - t0} 分`);

    // g. 走過 05:50 → 06:10：dawn 只叫一次、整點 beastHour 只一次；S.t 一直是偶數
    const dw0 = dawn, bh0 = beastHour; let dn = 0, bh = 0;
    dawn = function () { dn++; return dw0.apply(this, arguments); }; beastHour = function () { if (S.t % 1440 === 360) bh++; return bh0.apply(this, arguments); };
    T.rest(); S.t = 3 * 1440 + 350; SHL_TIME._force({ wx: 'clear' });
    for (let i = 0; i < 40 && S.t < 3 * 1440 + 370; i++) { T.step(); if (S.t % 2) odd++; }
    dawn = dw0; beastHour = bh0;
    out.g = [dn, bh, S.t % 1440];
    ok(dn === 1 && bh === 1, `g 05:50→06:10 dawn 叫了 ${dn} 次、整點 ${bh} 次`);
    ok(!odd, `S.t 出現奇數 ${odd} 次`);
    return { fail: T.fail, out };
  });
  // 截圖：鎮上走路（抬頭時鐘、鎮民名字）
  fs.mkdirSync(SHOT, { recursive: true });
  await p.evaluate(() => { T.rest(); T.at(10, 4); P.x = T.L[0]; P.y = T.L[1]; for (let i = 0; i < 3; i++) T.step(); UI.refresh(); });
  await p.waitForTimeout(400); await p.screenshot({ path: SHOT + '/pace_town.png' });

  // e. 騎馬 20 步約 10 分鐘（野外腳程 1 的地）；重負逆風截圖
  const r2 = await p.evaluate(() => {
    const { ok } = T, out = {};
    T.rest(); T.at(9, 5);
    T.L = T.line(false); ok(T.L, 'e 野外找不到一段平地'); if (!T.L) return { fail: T.fail, out };
    T.go('wild', T.L[0], T.L[1]); T.rest();
    S.mount = { own: 1, n: '棗兒', ride: 1, map: 'wild', x: P.x, y: P.y, d: 1 };
    let t0 = S.t, odd = 0;
    for (let i = 0; i < 20; i++) { ok(T.step(), 'e 騎著走不動 ' + i); if (S.t % 2) odd++; }
    out.e = S.t - t0;
    ok(Math.abs(S.t - t0 - 10) <= 2, `e 騎馬 20 步過了 ${S.t - t0} 分`);
    S.mount = { own: 0 };
    t0 = S.t; for (let i = 0; i < 20; i++) T.step(); out.walk = S.t - t0;
    ok(S.t - t0 >= (out.e + 8), `e 騎馬（${out.e}）沒比走路（${S.t - t0}）快`);
    ok(!odd, 'e S.t 出現奇數');
    // 重負＋大風雪：截圖用
    T.rest(); T.heavy(); SHL_TIME._force({ wx: 'blizzard' }); out.m = loadMult(loadTier()) * wxPace();
    t0 = S.t; for (let i = 0; i < 6; i++) T.step(); out.heavy6 = S.t - t0;
    UI.refresh();
    return { fail: T.fail, out };
  });
  await p.waitForTimeout(400); await p.screenshot({ path: SHOT + '/pace_heavy.png' });
  console.log(JSON.stringify({ ...r.out, ...r2.out })); 
  const fail = r2.fail.concat( errs.filter(e => !/favicon|ERR_FILE/.test(e)).map(e => 'console ' + e));
  await b.close();
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); }
  console.log('pace ok');
})();
