// V2-TE 四季的小事其餘七件＋施粥（season3.js）：放牲、化雪泥路、蟬蛻與蛇、洗衣埠的閒話、囤冬、候鳥過境、狼群下山、施粥。
// 每件：只在那一季出現、看得到（物件或人）、做得了、有收穫、缺東西時提示說缺什麼；溪口村沒有；存檔讀檔；說明頁；ACT_FAST 下會咬人擋路的關著。
// 截圖存到 /home/user/wt/TE/shots/（s3_ 開頭）
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const url = 'file://' + path.resolve(__dirname, '../index.html');
const SHOT = path.resolve(__dirname, '../../shots'); fs.mkdirSync(SHOT, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; window.STIR_OFF = true; window.EVT_OFF = true; });
  const errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && P);
  const ev = (f, a) => p.evaluate(f, a);
  const shot = async (n) => { await ev(() => { closePanel(); headClose(); UI.refresh(); }); await p.waitForTimeout(400); await p.screenshot({ path: `${SHOT}/s3_${n}.png` }); };
  await ev(() => {
    closePanel(); S.ents = S.ents.filter(e => e.k !== 'mon'); P.gold = 500; userZoom = 3; resize();
    window.T = {
      at(s, n, h) {
        let d = Math.floor(S.t / 1440); while (TM.seasonOf(d * 1440 + 720) !== s || TM.dayOfSeason(d * 1440 + 720) !== n) d++;
        S.t = d * 1440 + (h ?? 10) * 60; seSync(); s3Sync(); s3Sync();
      },
      go(map, x, y) { headClose(); closePanel(); if (mapId() !== map) gotoMap(map, x, y); P.x = x; P.y = y; S.ents = S.ents.filter(e => e.k !== 'mon'); P.sat = 90; P.hp = maxHp(); P.fat = 0; seSync(); s3Sync(); },
      objs(o) { const r = []; for (let k = 0; k < OB.length; k++) if (OB[k] === o) r.push(k); return r; },
      near(k) { const x = k % MW, y = (k / MW) | 0; for (const [dx, dy] of DIRS) if (passable(x + dx, y + dy) && !entAt(x + dx, y + dy) && !OB[K(x + dx, y + dy)]) { P.x = x + dx; P.y = y + dy; return [x, y]; } return null; },
      nearE(e) { for (const [dx, dy] of DIRS) { const x = e.x - dx, y = e.y - dy; if (passable(x, y) && !entAt(x, y)) { P.x = x; P.y = y; return true; } } return false; },
      labels(e) { T.nearE(e); UI.interact(e); if (!HEAD) return []; const r = HEAD.rows()[0].map(o => o.label); headClose(); return r; },
      press(e, re) {
        T.nearE(e); UI.interact(e); if (!HEAD) return 'nohead';
        const b = HEAD.rows()[0].find(o => re.test(o.label));
        if (!b) { const s = 'nobtn:' + HEAD.rows()[0].map(o => o.label).join('|'); headClose(); return s; }
        if (b.dis) { headClose(); return 'dis:' + b.label; }
        HEAD.on[b.act].call(HEAD); headClose(); return b.label;
      },
      hint(k) { return objHint(k) || {}; },
      logs: (n) => S.log.slice(-(n || 3)).map(l => l.t).join('／'),
      ent: (def) => S.ents.find(e => e.def === def && !e.dead),
      tag: (t) => S.ents.find(e => e.s3Tag === t && !e.dead)
    };
  });
  const R = {};

  // 1 放牲：春天村子有牛羊與放牲的；跑丟一頭時主人頭上「！」；接下、循蹄印、牽回得工錢與好感；暗路賣給收贓的
  R.herd = await ev(() => {
    window.S3_FORCE = { stray: 1, roll: 0 };
    T.go('xibei', 62, 64); T.at(0, 3, 10);
    const ani = S.ents.filter(e => e.k === 'ani' && e.s3Tag && /^an:/.test(e.s3Tag)).length, herd = S.ents.filter(e => e.def === 's3_herd').length;
    const st = s3S().stray, h = S.ents.find(e => e.s3Tag === 'hd:' + st.p), mark = h && h._mk && h._mk.c, hoof = T.objs(O.S3_HOOF).length;
    const find = T.press(h, /找跑丟/), st1 = st.st, hk = T.objs(O.S3_HOOF)[0], hint = T.hint(hk).act;
    T.near(hk); s3Track(1); const trail = (st.trail || []).length;
    const a = T.tag('stray'), lead = T.press(a, /牽住/), led = !!s3Led();
    P.x = h.x + 2; P.y = h.y; passTime(4, {}); const g0 = P.gold, ret = T.press(S.ents.find(e => e.s3Tag === 'hd:' + st.p), /交還/), pay = P.gold - g0, done = st.st;
    // 暗路：再跑一頭，牽去灰窯鎮後巷賣
    s3S().stray = null; s3Sync(); const st2 = s3S().stray; const a2 = T.tag('stray'); T.press(a2, /牽住/);
    const k0 = P.karma; T.go('wild', 94, 35); T.at(0, 3, 22); const fence = S.ents.find(e => !e.dead && e.k === 'npc' && DEF[e.def].fence);
    const g1 = P.gold, sell = fence ? T.press(fence, /牲口/) : 'nofence', sold = P.gold - g1, kd = P.karma - k0;
    T.at(1, 5, 10); T.go('xibei', 62, 64); const summer = S.ents.filter(e => e.def === 's3_herd').length;
    window.S3_FORCE = undefined;
    return { ani, herd, mark, hoof, find, st1, hint, trail, lead, led, ret, pay, done, st2: st2 && st2.st, sell, sold, kd, summer };
  });
  ok(R.herd.ani >= 8 && R.herd.herd === 2 && R.herd.mark === 's3ask' && R.herd.hoof === 1 && /找跑丟/.test(R.herd.find) && R.herd.st1 === 'track' && /蹄印/.test(R.herd.hint), 'herd visible ' + JSON.stringify(R.herd));
  ok(R.herd.trail >= 5 && /牽住/.test(R.herd.lead) && R.herd.led && /交還/.test(R.herd.ret) && R.herd.pay === 15 && R.herd.done === 'done', 'herd return ' + JSON.stringify(R.herd));
  ok(/牲口/.test(R.herd.sell) && R.herd.sold === 45 && R.herd.kd < 0 && R.herd.summer === 0, 'herd dark ' + JSON.stringify(R.herd));
  await ev(() => { window.S3_FORCE = { stray: 1, roll: 0 }; userZoom = 2; resize(); T.go('xibei', 62, 64); T.at(0, 4, 10); s3S().stray = null; s3Sync(); s3Sync(); const st = s3S().stray, h = S.ents.find(e => e.s3Tag === 'hd:' + st.p); P.x = h.x - 2; P.y = h.y + 1; while (!passable(P.x, P.y) || entAt(P.x, P.y)) P.x--; for (const e of S.ents) if (/^an:/.test(e.s3Tag || '')) placeNear(e, h.x + ri(-3, 3), h.y + ri(-2, 2)); });
  await shot('1_herd');
  await ev(() => { const st = s3S().stray; WK_ON.s3_find(); const hk = T.objs(O.S3_HOOF)[0]; T.near(hk); s3Track(1); const t = st.trail[Math.floor(st.trail.length / 2)]; P.x = t[0]; P.y = t[1] + 1; while (!passable(P.x, P.y) || entAt(P.x, P.y)) P.x++; window.S3_FORCE = undefined; });
  await shot('1b_trail');
  await ev(() => { userZoom = 3; resize(); });
  // 1c 牛羊低頭吃草：站著時多半低頭（畫低頭的兩格），偶爾挪一兩格（不像路人晃那麼勤）
  R.graze = await ev(() => {
    T.go('xibei', 62, 64); T.at(0, 6, 10); const an = S.ents.filter(e => /^an:/.test(e.s3Tag || '')); for (const e of an) placeNear(e, e.seAt[0], e.seAt[1]);   // 上一步截圖把牛羊都擺到同一群
    let moves = 0; for (let i = 0; i < 60; i++) { const p0 = an.map(e => e.x + ',' + e.y); passTime(1, {}); moves += an.filter((e, j) => e.x + ',' + e.y !== p0[j]).length; }
    const near = an.every(e => Math.abs(e.x - e.seAt[0]) + Math.abs(e.y - e.seAt[1]) <= e.seR + 3);
    const fr = [0, 1500, 3000, 7000, 8500].map(t => s3GrazeF({ _seed: 0 }, t)), spr = ['s3cowg1', 's3cowg2', 's3sheepg1', 's3sheepg2'].every(k => BEAST[k] && BEAST[k].length === 16 && BEAST[k].every(r => r.length === 16));
    return { n: an.length, moves, near, fr, spr };
  });
  ok(R.graze.n >= 8 && R.graze.moves >= 1 && R.graze.moves < R.graze.n * 60 * 0.12 && R.graze.near && R.graze.fr.includes(0) && R.graze.fr.some(f => f > 0) && R.graze.spr, 'graze ' + JSON.stringify(R.graze));
  await ev(() => { userZoom = 4; resize(); T.go('xibei', 62, 64); T.at(0, 6, 10); const h = S.ents.find(e => /^hd:/.test(e.s3Tag || '')); P.x = h.x - 2; P.y = h.y + 2; while (!passable(P.x, P.y) || entAt(P.x, P.y)) P.x--; for (const e of S.ents) if (/^an:/.test(e.s3Tag || '')) placeNear(e, h.x + ri(-3, 3), h.y + ri(-2, 2)); });
  await p.waitForTimeout(1200); await shot('1c_graze');
  await ev(() => { userZoom = 3; resize(); });

  // 2 化雪泥路：春第 1–6 日官道有陷住的車（ACT_FAST 下要 S3_FORCE 才有）；路上腳程慢；推車得錢、摸貨犯罪；乘黃車多花時間
  R.mud = await ev(() => {
    T.go('guandao', 80, 40); window.S3_FORCE = { roll: 0 }; let dd = 1; for (; dd <= 6; dd++) { T.at(0, dd, 10); if (T.objs(O.S3_CART).length >= 2) break; } window.S3_FORCE = undefined; T.at(0, Math.min(dd, 6), 10); const off = T.objs(O.S3_CART).length;
    let road = null; for (let x = 70; x < 100 && !road; x++) for (let y = 30; y < 50; y++) if (ROAD[K(x, y)] && !inTown(x, y)) { road = [x, y]; break; }
    P.x = road[0]; P.y = road[1]; const p0 = wxPace();
    window.S3_FORCE = { roll: 0 }; s3Sync(); s3Sync(); const p1 = wxPace();
    const ks = T.objs(O.S3_CART), men = S.ents.filter(e => e.def === 's3_carter').length, hint = T.hint(ks[0]);
    T.near(ks[0]); const g0 = P.gold; s3Push(s3CartIdx(ks[0]), 1); const pay = P.gold - g0, gone = OB[ks[0]] !== O.S3_CART;
    let rob = 'none'; if (ks[1]) { const n0 = P.inv.reduce((a, i) => a + i.n, 0); T.near(ks[1]); s3Rob(s3CartIdx(ks[1]), 1); rob = [P.inv.reduce((a, i) => a + i.n, 0) - n0, /摸走/.test(T.logs(4))]; }
    S.arrest = null; P.wanted = 0; SHL_TIME._force({ ev: null }); const t0 = S.t; P.gold = 100; const c = coachGo('yz', 'dy'); const dt = S.t - t0; SHL_TIME._force();   // 前一步摸貨偶爾被當場拿下或吃上官司、開局種子偶爾讓這天紅霧潮：車就不跑，這裡只看泥路多花的時間
    T.at(0, 10, 10); T.go('guandao', 80, 40); const later = T.objs(O.S3_CART).length;
    window.S3_FORCE = undefined;
    return { off, p0, p1, n: ks.length, men, hint: hint.act, pay, gone, rob, c, dt, later };
  });
  ok(R.mud.off === 0 && R.mud.p1 < R.mud.p0 && R.mud.n >= 1 && R.mud.men === R.mud.n && /推車/.test(R.mud.hint) && R.mud.pay >= 8 && R.mud.gone, 'mud cart ' + JSON.stringify(R.mud));
  ok((R.mud.rob === 'none' || (R.mud.rob[0] >= 2 && R.mud.rob[1])) && R.mud.c && R.mud.dt === 90 && R.mud.later === 0, 'mud rob/coach ' + JSON.stringify(R.mud));
  // 2b 泥路擴到灰窯原野外與鎮西北郊的土路：腳程打折；鎮裡的路不算；陷住的車只在官道
  R.mud2 = await ev(() => {
    const o = {};
    for (const [m, x, y] of [['wild', 60, 40], ['xibei', 62, 40]]) {
      T.go(m, x, y); T.at(0, 3, 10); let road = null;
      for (let k = 0; k < ROAD.length; k++) if (ROAD[k]) { const xx = k % MW, yy = (k / MW) | 0; if (!road && s3MudCell(xx, yy) && passable(xx, yy)) road = [xx, yy]; }
      P.x = road[0]; P.y = road[1]; const p0 = wxPace(); window.S3_FORCE = { roll: 0 }; s3Sync(); const p1 = wxPace(), carts = T.objs(O.S3_CART).length;
      window.S3_FORCE = undefined; T.at(0, 9, 10); P.x = road[0]; P.y = road[1]; const q0 = wxPace(); window.S3_FORCE = { roll: 0 }; const late = wxPace() === q0; window.S3_FORCE = undefined;
      o[m] = { p0, p1, carts, late };
    }
    return o;
  });
  ok(['wild', 'xibei'].every(m => R.mud2[m].p1 < R.mud2[m].p0 && R.mud2[m].carts === 0 && R.mud2[m].late), 'mud2 ' + JSON.stringify(R.mud2));
  await ev(() => { T.go('wild', 60, 40); T.at(0, 3, 11); let road = null; for (let k = 0; k < ROAD.length && !road; k++) if (ROAD[k] && s3MudCell(k % MW, (k / MW) | 0) && (k % MW) > 45 && (k % MW) < 70) road = [k % MW, (k / MW) | 0]; P.x = road[0]; P.y = road[1]; });
  await shot('2b_mud_wild');
  await ev(() => { window.S3_FORCE = { roll: 0 }; T.go('guandao', 80, 40); T.at(0, 3, 11); const k = T.objs(O.S3_CART)[0]; T.near(k); P.x -= 2; while (!passable(P.x, P.y)) P.y++; s3Sync(); });
  await shot('2_mud');
  await ev(() => { window.S3_FORCE = undefined; });

  // 3 蟬蛻與蛇：夏天灰窯原林子有蟬蛻點、草叢裡的蛇；蛇身邊走會被咬（ACT_FAST 關著）；靴、雄黃減免；打蛇得肉與膽；藥性表
  R.snake = await ev(() => {
    T.go('wild', 20, 55); T.at(1, 5, 10);
    const ci = T.objs(O.S3_CICADA), shown = ci.filter(k => nodeShown(k)).length, sn = T.objs(O.S3_SNAKE);
    T.near(ci[0]); gatherAt(ci[0]); const ct = countItem('s3_chantui');
    const k = sn[0]; T.near(k); P.poison = 0; s3Step(); const off = P.poison || 0;
    window.S3_FORCE = { roll: 0.2 }; P.eq.boots = null; while (countItem('s3_xionghuang')) takeItems('s3_xionghuang', 1); s3Step(); const bit = P.poison;
    P.poison = 0; addItem('s3_xionghuang', 1); s3Step(); const guarded = P.poison;
    window.S3_FORCE = { roll: 0 }; T.near(k); s3SnakeHit(k, 1); const meat = countItem('s3_snake_meat'), gall = countItem('s3_snake_gall'), dead = OB[k] !== O.S3_SNAKE;
    const hint = T.hint(sn[1]).act; T.at(2, 5, 10); const autumn = T.objs(O.S3_SNAKE).length + T.objs(O.S3_CICADA).filter(k => nodeShown(k)).length;
    window.S3_FORCE = undefined; P.poison = 0;
    return { ci: ci.length, shown, ct, sn: sn.length, off, bit, guarded, meat, gall, dead, hint, autumn, yao: !!CK.yao.mats.s3_chantui && !!CK.yao.mats.s3_snake_gall, shop: SHOPS.hy_apoth.stock.some(r => r[0] === 's3_xionghuang') };
  });
  ok(R.snake.ci >= 5 && R.snake.shown === R.snake.ci && R.snake.ct >= 1 && R.snake.sn >= 4 && R.snake.off === 0 && R.snake.bit === 3 && R.snake.guarded === 0, 'snake ' + JSON.stringify(R.snake));
  ok(R.snake.meat === 1 && R.snake.gall === 1 && R.snake.dead && /打蛇/.test(R.snake.hint) && R.snake.autumn === 0 && R.snake.yao && R.snake.shop, 'snake2 ' + JSON.stringify(R.snake));
  await ev(() => { T.go('wild', 20, 55); T.at(1, 6, 10); const k = T.objs(O.S3_SNAKE)[1]; T.near(k); P.x -= 1; if (!passable(P.x, P.y)) P.x += 2; const c = T.objs(O.S3_CICADA)[1]; });
  await shot('3_snake');
  await ev(() => { T.go('wild', 20, 55); T.at(1, 6, 10); const c = T.objs(O.S3_CICADA)[1]; T.near(c); });
  await shot('3b_cicada');

  // 4 洗衣埠的閒話：夏天白天灰窯鎮西小溪、渡陰關石橋邊有石埠與洗衣的人；聽一次得一則傳聞；再站被趕；晚上沒有
  R.wash = await ev(() => {
    T.go('wild', 30, 36); T.at(1, 8, 10);
    const st = T.objs(O.S3_WASH), ppl = S.ents.filter(e => /^s3_wash/.test(e.def)).length, lab = T.labels(T.ent('s3_wash1')).join('|');
    const h0 = S.npc.heard.length; T.near(st[0]); s3Hear(1); const hw = S.npc.heard.slice(h0).filter(h => /^洗衣埠/.test(h.text)), heard = hw.length, txt = hw.length ? hw[hw.length - 1].text : '';
    s3Hear(); const kick = /趕|快走/.test(T.logs(3)), hint = T.hint(st[0]).st;
    T.at(1, 8, 21); const night = T.objs(O.S3_WASH).length;
    T.go('guandao', 56, 36); T.at(1, 9, 10); const gd = [T.objs(O.S3_WASH).length, S.ents.filter(e => /^s3_wash/.test(e.def)).length];
    return { st: st.length, ppl, lab, heard, txt, kick, hint, night, gd };
  });
  ok(R.wash.st === 2 && R.wash.ppl === 3 && /閒話/.test(R.wash.lab) && R.wash.heard === 1 && /洗衣埠/.test(R.wash.txt) && R.wash.kick && /趕/.test(R.wash.hint) && R.wash.night === 0 && R.wash.gd[0] === 2 && R.wash.gd[1] === 3, 'wash ' + JSON.stringify(R.wash));
  // 4b 閒話跟著世道說：大事、城況、世間誌、物價、節、最近的案子、你的名聲；先挑說到你的、再挑世道上沒聽過的，固定句墊底；說到你時有提示
  R.gos = await ev(() => {
    T.go('wild', 30, 36); T.at(1, 12, 10); const s = s3S(); s.gk = []; s.fame = []; s.cases = []; s.gos = [];
    const quiet = s3GossipNow().map(g => g[0].split(':')[0]);
    evtS().hist.unshift({ key: Object.keys(EVT_DEFS)[0], town: 'huiyao', d0: day() - 5, d1: day() - 2, res: 'good', name: 'x', line: '【大事】鎮上都熬過來了。' });
    s.cases.push({ d: day(), town: 'huiyao', who: '天星分號', seen: true });
    const D = s3GossipNow(), kinds = D.map(g => g[0].split(':')[0]);
    // 偷東西被看見：記成案子、說的是你、提示鎮上怎麼看你
    s.wash = -1; const st = T.objs(O.S3_WASH)[0]; T.near(st); s3Hear(1); const me = T.logs(3), meBad = /說的是你/.test(me);
    // 做好事：好感一點以上的變動記進名聲
    s.gk = []; s.cases = []; favorAdd(2, 'quest', 'huiyao'); const fame = s.fame.slice(-1)[0], good = s3GossipPick();
    // 十天裡聽到的：世道的比固定句多
    s.gk = []; s.gos = []; let dyn = 0; for (let i = 0; i < 10; i++) { const g = s3GossipPick(); if (!/^fix:/.test(g[0])) dyn++; }
    const fixd = (() => { s.gk = D.map(g => g[0]).concat(s3GossipNow().map(g => g[0])); return s3GossipPick()[0]; })();
    return { quiet, kinds, me, meBad, fame, good, dyn, fixd };
  });
  ok(R.gos.quiet.includes('tw') && ['eh', 'cs', 'tw', 'to'].every(k => R.gos.kinds.includes(k)) && R.gos.meBad && R.gos.fame && R.gos.fame.n > 0 && R.gos.good[2] === 1 && /交付委託/.test(R.gos.good[1]), 'gossip ' + JSON.stringify(R.gos));
  ok(R.gos.dyn >= 5 && /^fix:/.test(R.gos.fixd), 'gossip mix ' + JSON.stringify(R.gos));
  await ev(() => { T.go('wild', 30, 36); T.at(1, 10, 10); const k = T.objs(O.S3_WASH)[0]; T.near(k); P.x += 1; while (!passable(P.x, P.y) || entAt(P.x, P.y)) P.x++; });
  await shot('4_wash');

  // 5 囤冬：秋第 13 日起柴、糧一天天漲；乾貨 ×1.3（dryPriceMult）；榜上兩張代送單、交得了；廣場有柴垛與挑擔的人
  R.hoard = await ev(() => {
    T.go('wild', 84, 30); T.at(2, 8, 10); const w8 = seasonMult('wood'), d8 = dryPriceMult(), pile8 = T.objs(O.S3_WOODPILE).length;
    T.at(2, 15, 10); const w15 = seasonMult('wood'); T.at(2, 29, 10); const w29 = seasonMult('wood'), d29 = dryPriceMult(), rice = seasonMult('rice');
    const hp = s3HoardPos(); for (const [x, y] of hp) { const e = entAt(x, y); if (e) placeNear(e, x, y + 3); } s3Sync();   // 柴垛那格剛好站著人就等下一回再擺：先把人請開
    const pile = T.objs(O.S3_WOODPILE).length, port = S.ents.filter(e => e.def === 's3_porter').length;
    const qs = S.quests.filter(q => q.s3 && q.town === 'huiyao' && q.status === 'open'), q = qs.find(x => x.item === 'wood');
    let claim = 0; if (q) { questTake(q, 1); addItem('wood', 5); const g0 = P.gold; questClaim(q, 1); claim = P.gold - g0; }
    const mk = S.ents.find(e => e.k === 'npc' && DEF[e.def].shop === 'hy_market'), bp = mk ? buyPrice(mk, 'dry_jerky') : 0;
    T.at(3, 2, 10); const winter = dryPriceMult();
    // 囤冬那句話一年只說一次（第一次進任何一個鎮）
    const said = () => S.log.filter(l => /開始囤冬/.test(l.t)).length; delete seS().told.s3hoard; const n0 = said();
    T.go('wild', 84, 30); T.at(2, 20, 10); const n1 = said(); T.go('guandao', 30, 33); s3Sync(); T.go('zhenxi', 53, 41); s3Sync(); const n2 = said();
    const once = [n1 - n0, n2 - n0];
    return { w8, d8, pile8, w15, w29, d29, rice, pile, port, qs: qs.map(x => x.title), claim, bp, winter, once };
  });
  ok(R.hoard.w15 > R.hoard.w8 && R.hoard.w29 > R.hoard.w15 && R.hoard.d8 === 1 && R.hoard.d29 === 1.3 && R.hoard.winter === 1 && R.hoard.pile8 === 0, 'hoard price ' + JSON.stringify(R.hoard));
  ok(R.hoard.pile >= 3 && R.hoard.port === 2 && R.hoard.qs.length === 2 && R.hoard.claim > 0 && R.hoard.once[0] === 1 && R.hoard.once[1] === 1, 'hoard board ' + JSON.stringify(R.hoard));
  await ev(() => { T.go('wild', 84, 30); T.at(2, 28, 10); const k = T.objs(O.S3_WOODPILE)[0]; T.near(k); P.y += 2; while (!passable(P.x, P.y) || entAt(P.x, P.y)) P.x--; });
  await shot('5_hoard');

  // 6 候鳥過境：秋第 10–20 日水邊有鳥群；沒弓說缺；靠近會驚飛（下風好一點）；拿弓射得鳥肉、羽毛；羽毛做翎羽箭、射得重一點
  R.bird = await ev(() => {
    T.go('wild', 40, 62); T.at(2, 5, 10); const before = T.objs(O.S3_BIRDS).length;
    T.at(2, 12, 10); const ks = T.objs(O.S3_BIRDS); P.eq.main = null; const need = T.hint(ks[0]).need;
    window.S3_FORCE = { roll: 0 }; const x = ks[1] % MW, y = (ks[1] / MW) | 0; const c2 = [[2, 0], [-2, 0], [0, 2], [0, -2], [2, 2], [-2, 2], [2, -2], [-2, -2]].map(([u, v]) => [x + u, y + v]).find(([u, v]) => passable(u, v) && !entAt(u, v)); P.x = c2[0]; P.y = c2[1];   // 兩格外：視線再短也在範圍內
    s3Step(); const flushed = OB[ks[1]] !== O.S3_BIRDS;
    addItem('bow', 1); P.eq.main = 'bow'; const bow = isBow(); T.near(ks[0]); s3Shoot(ks[0], 1); const bird = countItem('s3_bird'), fe = countItem('s3_feather');
    addItem('wood', 1); addItem('s3_feather', 3); const ia = itemActs({ id: 's3_feather', n: fe }).map(a => a[0]).includes('s3_fletch'); s3Fletch(); const arrows = countItem('s3_arrow');
    const pd = s3FlushP(x, y); const fz = (() => { T.go('fuzhao', 56, 8); T.at(2, 12, 10); return T.objs(O.S3_BIRDS).length; })();
    T.at(2, 22, 10); const after = T.objs(O.S3_BIRDS).length; window.S3_FORCE = undefined; P.eq.main = null;
    return { before, n: ks.length, need, flushed, bow, bird, fe, ia, arrows, pd, fz, after, peng: !!CK.peng.mats.s3_bird };
  });
  ok(R.bird.before === 0 && R.bird.n >= 3 && /弓/.test(R.bird.need) && R.bird.flushed && R.bird.bow && R.bird.bird >= 1 && R.bird.fe >= 2 && R.bird.ia && R.bird.arrows === 5 && R.bird.fz >= 2 && R.bird.after === 0 && R.bird.peng, 'bird ' + JSON.stringify(R.bird));
  await ev(() => { T.go('wild', 40, 62); T.at(2, 13, 10); const k = T.objs(O.S3_BIRDS)[1]; P.x = (k % MW) + 3; P.y = (k / MW) | 0; while (!passable(P.x, P.y)) P.y++; window.__now0 = performance.now(); });
  await p.waitForTimeout(300); await shot('6_birds');

  // 7 狼群下山：冬第 15 日起村子有羊圈與管圈的；傍晚接守圈；夜深兩波狼；打退得工錢；夜裡沒人守的時候狼眼（畫）；暴風雪來襲時不出
  R.wolf = await ev(() => {
    T.go('xibei', 62, 64); T.at(3, 10, 19); const early = T.objs(O.S3_FOLD).length;
    T.at(3, 18, 19); const folds = T.objs(O.S3_FOLD).length, kp = S.ents.filter(e => e.def === 's3_keeper').length;
    const amb = S.ents.filter(e => e.s3w === 'amb').length;
    const k = T.ent('s3_keeper'), lab = T.labels(k).join('|'), g0 = P.gold;
    T.press(k, /守圈/); s3Watch(s3VilKey(k), 1);
    const w1 = S.ents.filter(e => e.s3w === 'watch' && !e.dead).length, h1 = hour();
    for (const e of S.ents.filter(e => e.s3w === 'watch' && !e.dead)) killEnt(e, P); s3Sync(); const wait = !!s3S().watch;
    S.t += 61; s3Sync(); const w2 = S.ents.filter(e => e.s3w === 'watch' && !e.dead).length;
    for (const e of S.ents.filter(e => e.s3w === 'watch' && !e.dead)) killEnt(e, P); s3Sync();
    const pay = P.gold - g0, end = s3S().watch, again = T.press(T.ent('s3_keeper'), /守圈/);
    const z = (() => { T.go('zhangze', 75, 12); T.at(3, 20, 20); return [T.objs(O.S3_FOLD).length, S.ents.filter(e => e.def === 's3_keeper').length]; })();
    return { early, folds, kp, amb, lab, w1, h1, wait, w2, pay, end, again, z };
  });
  ok(R.wolf.early === 0 && R.wolf.folds === 2 && R.wolf.kp === 2 && R.wolf.amb === 0 && /守圈/.test(R.wolf.lab) && R.wolf.w1 === 3 && R.wolf.h1 === 22 && R.wolf.wait && R.wolf.w2 === 2 && R.wolf.pay === 20 && !R.wolf.end && /^dis/.test(R.wolf.again) && R.wolf.z[0] === 1, 'wolf ' + JSON.stringify(R.wolf));
  R.wolf2 = await ev(() => {
    // 沒人守：清晨擲羊圈被咬（擲骰改成一定咬），村子（鎮西）好感掉；有人守就不咬
    T.go('xibei', 62, 64); const b0 = S3.WOLF.bite; S3.WOLF.bite = 1; const s = s3S();
    T.at(3, 25, 5); S.t += 58; delete s.bit.kuliu; delete s.guard.kuliu; const f0 = fvState('zhenxi').v; passTime(4, { safe: 1 }); const bit = s.bit.kuliu === day(), f1 = fvState('zhenxi').v;
    T.at(3, 26, 5); S.t += 58; s.guard.kuliu = seNight(); passTime(4, { safe: 1 }); const kept = s.bit.kuliu !== day();
    S3.WOLF.bite = b0; return { bit, f0, f1, kept };
  });
  ok(R.wolf2.bit && R.wolf2.f1 < R.wolf2.f0 && R.wolf2.kept, 'wolf bite ' + JSON.stringify(R.wolf2));
  await ev(() => { window.S3_FORCE = { roll: 0 }; T.go('xibei', 62, 64); T.at(3, 21, 22); const k = T.objs(O.S3_FOLD).find(k => k % MW > 60); T.near(k); P.y += 2; while (!passable(P.x, P.y)) P.x++; s3WolfAmb(); });
  await shot('7_wolves');
  await ev(() => { S.ents = S.ents.filter(e => !e.s3w); window.S3_FORCE = undefined; });

  // 8 施粥：冬天鎮西城施粥的時辰排隊的人多；找廟祝捐糧、幫忙舀粥；夏天沒有這兩樣
  R.zhou = await ev(() => {
    T.go('zhenxi', 40, 57); T.at(1, 5, 17); passTime(10, { safe: 1 }); const summerQ = S.ents.filter(e => /^s3_q/.test(e.def)).length;
    const m = T.ent('zx_monk'), sumLab = m ? T.labels(m).join('|') : 'nomonk';
    T.at(3, 8, 17); passTime(10, { safe: 1 });
    if (!tyHeld('zx_monk')) seatFill('zx_monk');   // T.at 直接跳日子不跑換日：途中病故、遷走的廟祝等不到補人
    const q = S.ents.filter(e => /^s3_q/.test(e.def)).length, m2 = T.ent('zx_monk'), lab = T.labels(m2).join('|');
    addItem('bread', 3); const f0 = fvState('zhenxi').v; const give = T.press(T.ent('zx_monk'), /捐糧/), bread = countItem('bread');
    s3Ladle(1); const f1 = fvState('zhenxi').v, again = T.labels(T.ent('zx_monk')).join('|');
    T.at(3, 8, 12); const noon = S.ents.filter(e => /^s3_q/.test(e.def)).length;
    return { summerQ, sumLab, q, lab, give, bread, f0, f1, again, noon };
  });
  ok(R.zhou.summerQ === 0 && !/捐糧/.test(R.zhou.sumLab) && R.zhou.q === 4 && /捐糧/.test(R.zhou.lab) && /舀粥/.test(R.zhou.lab) && /捐糧/.test(R.zhou.give) && R.zhou.f1 > R.zhou.f0 && R.zhou.noon === 0, 'zhou ' + JSON.stringify(R.zhou));
  await ev(() => { T.go('zhenxi', 40, 57); T.at(3, 9, 17); passTime(10, { safe: 1 }); const m = T.ent('zx_monk'); if (m) { P.x = 41; P.y = 57; while (!passable(P.x, P.y) || entAt(P.x, P.y)) P.x++; } });
  await shot('8_zhou');

  // 每個物件有說明、編號在 1380–1409；溪口村沒有；存檔讀檔；說明頁；圖示不重複
  R.misc = await ev(() => {
    let xk = null; try { gotoMap('xikou', 57, 50); for (const [s, d, h] of [[0, 3, 10], [1, 5, 10], [2, 15, 10], [3, 20, 22]]) { T.at(s, d, h); const w = s3Want(); xk = (xk || 0) + w.o.length + w.p.length; } } catch (e) { xk = 'err ' + e.message; }
    T.go('wild', 84, 30); T.at(1, 6, 10);
    s3S().wash = 77; const ok1 = loadState(serialize()); const wash = s3S().wash;
    delete S.se.s3; const s = s3S(); const def = !!(s.carts && s.birds && s.guard && s.gos && s.gk && s.cases && s.fame);
    const noHint = Object.keys(O).filter(n => n.startsWith('S3_')).filter(n => !(GN[O[n]] || typeof ODEF[O[n]].hint === 'function') || !(O[n] >= 1380 && O[n] <= 1409));
    const pg = helpPages().find(x => x[0] === '四季的事（二）'), pg1 = helpPages().find(x => x[0] === '四季的事');
    return { noHint, xk, ok1, wash, def, page: !!pg, rows: pg ? (pg[1].match(/放牲|化雪泥路|蟬蛻與蛇|洗衣埠的閒話|囤冬|候鳥過境|狼群下山|施粥/g) || []).length : 0, old: !!pg1 };
  });
  ok(!R.misc.noHint.length && R.misc.xk === 0 && R.misc.ok1 && R.misc.wash === 77 && R.misc.def && R.misc.page && R.misc.rows >= 8 && R.misc.old, 'misc ' + JSON.stringify(R.misc));

  console.log(JSON.stringify(R));
  console.log('ERRS', JSON.stringify(errs));
  await b.close();
  if (fail.length || errs.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); }
  console.log('OK');
})();
