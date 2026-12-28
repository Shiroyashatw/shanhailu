// V2-1E 時辰的聲與景：各聚落三個時段的報時在對的時辰發生、一天一次、物件與人都找得到；玩家不在那張圖不演、回去也不補、睡覺不演；
// 更夫、點燈人跑三個晚上：每晚走完一圈、白天回住處睡、不卡在路上；鎮南的燈照點燈人走到哪才亮；撞更夫有話（報幾更）；
// 開市收市：門板照關門時刻換、掌櫃走到門口吆喝；飯點一句；世界鐘開著站著、關著用走路（真的按鍵）推過去都會演；人數與存檔不長東西。
// 最後照玩家的方式實走：灰窯 21:00 站在街口等更夫、隔半秒連拍三張；撞他說話。截圖存到 /tmp/v2sc/（SHOTS_1E 給資料夾就另存一份 jpg）
const { chromium } = require('playwright');
const fs = require('fs');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
const SHOT = '/tmp/v2sc'; fs.mkdirSync(SHOT, { recursive: true });
const OUT = process.env.SHOTS_1E || '';
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.NO_TUT = 1; });
  const errs = [], fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); return c; };
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  const ev = (f, a) => p.evaluate(f, a);
  const shot = async (n) => { await p.screenshot({ path: `${SHOT}/${n}.png` }); if (OUT) await p.screenshot({ path: `${OUT}/${n}.jpg`, type: 'jpeg', quality: 72 }); };
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && P && typeof scTick === 'function');
  await ev(() => { closePanel(); window.T = (d, m) => (d - 1) * 1440 + m; window.CALM = () => { closePanel(); headClose(); S.ents = S.ents.filter(e => e.k !== 'mon'); P.sat = 90; P.fat = 0; P.hp = maxHp(); P.bleed = P.poison = 0; }; window.CHAT_OFF = 1; });

  // 1. 每張圖、每一條報時：時刻到了演一次、之後不再演；響的物件、動手的人在圖上找得到
  out.bell = await ev(() => {
    const bad = [], n = { rows: 0, fx: 0 };
    for (const m of Object.keys(SC_BELL)) {
      gotoMap(m, 56, 40); CALM();
      SC_BELL[m].forEach((row, i) => {
        n.rows++; S.t = T(4, row[0] - 6); const L0 = SC_SEQ, f0 = SCX.fx.length;
        for (let j = 0; j < 12; j++) passTime(2, {});
        const hit = SC_LOG.filter(r => r.id > L0).filter(r => r.k === 'bell' && r.map === m && r.n === i);
        if (hit.length !== 1 || hit[0].t !== T(4, row[0])) bad.push(`${m}#${i} 演了 ${hit.length} 次 ${hit.map(r => r.t % 1440)}`);
        if (!S.log.some(l => l.t === row[2])) bad.push(`${m}#${i} 訊息列沒有那一句`);
        if (row[3] && !row[3].startsWith('ani:') && !scFindObj(row[3], P)) bad.push(`${m}#${i} 找不到物件 ${row[3]}`);
        if (row[4] && !S.ents.some(e => e.def === row[4])) bad.push(`${m}#${i} 找不到人 ${row[4]}`);
        if (SCX.fx.length > f0 || SCX.fx.length === 6) n.fx++;
      });
    }
    return { bad, n };
  });
  ok(!out.bell.bad.length, '報時不對 ' + out.bell.bad.join('；'));
  ok(out.bell.n.fx >= out.bell.n.rows - 12, '太多報時沒有看得到的動靜 ' + JSON.stringify(out.bell.n));
  // 一天一次：隔天同一刻再演一次，同一天不重演
  out.daily = await ev(() => { gotoMap('wild', 84, 41); CALM(); S.t = T(6, 300); const L0 = SC_SEQ; for (let i = 0; i < 1440 / 2 * 2; i++) passTime(2, {}); return SC_LOG.filter(r => r.id > L0).filter(r => r.k === 'bell' && r.map === 'wild').map(r => [r.n, Math.floor(r.t / 1440) + 1]); });
  ok(JSON.stringify(out.daily) === JSON.stringify([[0, 6], [1, 6], [0, 7], [1, 7]]), '灰窯兩天的報時不是各一次 ' + JSON.stringify(out.daily));

  // 2. 不在那張圖不演；回去也不補；睡覺不演
  out.away = await ev(() => {
    gotoMap('wild', 84, 41); CALM(); S.t = T(9, 340); const L0 = SC_SEQ;
    for (let i = 0; i < 20; i++) passTime(2, {});   // 跨過鎮西的 05:50 號角
    const a = SC_LOG.filter(r => r.id > L0).filter(r => r.map === 'zhenxi' && r.k === 'bell').length;
    gotoMap('zhenxi', 53, 40); passTime(2, {}); const b = SC_LOG.filter(r => r.id > L0).filter(r => r.map === 'zhenxi' && r.k === 'bell').length;
    gotoMap('wild', 84, 41); S.t = T(10, 1300); const L1 = SC_SEQ; sleepUntilMorning(); const c = SC_LOG.filter(r => r.id > L1).filter(r => r.k === 'bell' || r.k === 'watch').length;
    return { a, b, c, t: S.t % 1440 };
  });
  ok(out.away.a === 0 && out.away.b === 0, '不在鎮西也演了鎮西的報時、或回去補演 ' + JSON.stringify(out.away));
  ok(out.away.c === 0, '睡覺時還在報時 ' + JSON.stringify(out.away));

  // 3. 更夫、點燈人跑三個晚上：每晚至少走完一圈、白天在住處睡、不卡在路上
  out.walk = await ev(() => {
    const res = {};
    for (const m of Object.keys(SC_WALK)) {
      const W = SC_WALK[m]; gotoMap(m, W.route[1][0], W.route[1][1] + 2); CALM(); S.t = T(12, 1080); passTime(2, {});
      const e = S.ents.find(x => x.def === W.id), d = DEF[W.id], r = { full: [0, 0, 0], home: [], stuck: 0, n: S.ents.filter(x => x.def === W.id).length };
      let last = '', same = 0;
      for (let night = 0; night < 3; night++) {
        const end = T(13 + night, 600);
        while (S.t < end) {
          passTime(2, {}); P.sat = 90; P.fat = 0; if (S.ents.some(x => x.k === 'mon')) S.ents = S.ents.filter(x => x.k !== 'mon');
          if (e.sc && e.sc.i >= W.route.length && e.sc.w >= T(12 + night, 1000)) r.full[night] = 1;
          const tg = scTarget(d), pos = e.x + ',' + e.y;
          if (tg && e.sc.p < 0 && Math.abs(e.x - tg[0]) + Math.abs(e.y - tg[1]) > 1) { same = pos === last ? same + 1 : 0; if (same >= 15) { r.stuck++; same = 0; } } else same = 0;
          last = pos;
        }
        r.home.push([e.st, Math.abs(e.x - d.bed[0]) + Math.abs(e.y - d.bed[1])]);
      }
      r.n2 = S.ents.filter(x => x.def === W.id).length; res[m] = r;
    }
    return res;
  });
  for (const m in out.walk) {
    const r = out.walk[m];
    ok(r.full.every(Boolean), `${m} 的巡街有一晚沒走完一圈 ` + JSON.stringify(r));
    ok(r.home.every(([st, dd]) => st === 's' && dd <= 1), `${m} 的巡街的人早上沒回住處睡 ` + JSON.stringify(r.home));
    ok(r.stuck === 0, `${m} 的巡街的人卡在路上 ${r.stuck} 次`);
    ok(r.n === 1 && r.n2 === 1, `${m} 的巡街的人不是一位 ${r.n}→${r.n2}`);
  }

  // 4. 鎮南的燈：點燈人出門前不亮、走到哪亮到哪、點完全亮；他不在就照原本的時刻
  out.lamp = await ev(() => {
    gotoMap('zhennan', 57, 36); CALM(); S.t = T(20, 1100); passTime(2, {});
    const Ls = () => LIGHTS.filter(L => L.o && atCls()[L.o] === 'lamp'), lit = () => Ls().filter(L => atLampOn(L, (S.t % 1440) / 60)).length, seq = [];
    while (S.t < T(20, 1320)) { passTime(2, {}); CALM(); if (S.t % 20 === 0) seq.push(lit()); }
    const all = Ls().length, e = S.ents.find(x => x.def === 'sc_zn_lamp');
    S.t = T(21, 1180); const at1950 = lit(); e.dead = 1; const base = lit(); e.dead = 0;
    return { seq, all, at1950, base };
  });
  const sq = out.lamp.seq;
  ok(sq[0] === 0 && sq[sq.length - 1] === out.lamp.all && sq.some(v => v > 0 && v < out.lamp.all) && sq.every((v, i) => !i || v >= sq[i - 1]), '鎮南的燈不是照點燈人一盞一盞亮 ' + JSON.stringify(out.lamp));
  ok(out.lamp.base > 0, '點燈人不在時鎮南的燈不照原本時刻亮 ' + JSON.stringify(out.lamp));

  // 5. 撞更夫有話：夜裡報幾更、今晚有沒有事；白天睡著
  out.talk = await ev(() => {
    gotoMap('wild', 84, 41); CALM(); S.t = T(25, 1316); passTime(2, {});
    const e = S.ents.find(x => x.def === 'sc_hy_watch'); e.st = 'n'; const a = talkLine(e);
    S.t = T(26, 20); const c = talkLine(e);
    return { a, c, look: lookDesc(e), role: eRole(e) };
  });
  ok(/二更/.test(out.talk.a) && /三更/.test(out.talk.c), '撞更夫沒有報更 ' + JSON.stringify(out.talk));

  // 6. 開市收市：門板照關門的時刻；掌櫃走到門口吆喝；附近有店才說一句
  out.shop = await ev(() => {
    gotoMap('wild', 68, 18); CALM(); S.t = T(30, 340); passTime(2, {});
    const s = scShops().find(x => x.id === 'np_qian'), r = { have: !!s, n: scShops().length };
    if (!s) return r;
    r.shut0 = bldClosed(s.z); const L0 = SC_SEQ;
    while (S.t < T(30, 384)) passTime(2, {});
    r.shut1 = bldClosed(s.z); r.open = SC_LOG.filter(r => r.id > L0).filter(x => x.k === 'open').length; r.say = SC_LOG.filter(r => r.id > L0).filter(x => x.k === 'opensay').length;
    S.t = T(30, 1240); const L1 = SC_SEQ; while (S.t < T(30, 1262)) passTime(2, {});
    r.close = SC_LOG.filter(r => r.id > L1).filter(x => x.k === 'close').length; r.csay = SC_LOG.filter(r => r.id > L1).filter(x => x.k === 'closesay').length; r.shut2 = bldClosed(s.z);
    return r;
  });
  ok(out.shop.have && out.shop.shut0 && !out.shop.shut1 && out.shop.shut2, '天星分號的門板沒照開關店換 ' + JSON.stringify(out.shop));
  ok(out.shop.open === 1 && out.shop.say >= 2 && out.shop.close === 1 && out.shop.csay >= 1, '開市收市沒有吆喝或說了不只一次 ' + JSON.stringify(out.shop));

  // 7. 飯點
  out.meal = await ev(() => { gotoMap('wild', 98, 21); CALM(); S.t = T(32, 700); const L0 = SC_SEQ; while (S.t < T(32, 1100)) passTime(2, {}); return SC_LOG.filter(r => r.id > L0).filter(x => x.k === 'meal').map(x => x.t % 1440); });
  ok(JSON.stringify(out.meal) === '[720,1080]', '飯點不是中午、傍晚各一次 ' + JSON.stringify(out.meal));

  // 8. 世界鐘開著：站著走拍也會演；關著：真的按方向鍵走過去也會演
  out.live = await ev(() => { window.LIVE_TEST = 1; gotoMap('wild', 84, 41); CALM(); S.t = T(34, 364); const L0 = SC_SEQ; for (let i = 0; i < 6; i++) lvTick(); return SC_LOG.filter(r => r.id > L0).filter(r => r.k === 'bell').length; });
  ok(out.live === 1, '世界鐘的拍沒有報時 ' + out.live);
  await ev(() => { window.LIVE_TEST = 0; gotoMap('wild', 84, 30); CALM(); S.t = T(35, 1076); window.L0 = SC_SEQ; });
  for (let i = 0; i < 10; i++) { await p.keyboard.press(i % 2 ? 'ArrowLeft' : 'ArrowRight'); await p.waitForTimeout(60); }
  out.walkkey = await ev(() => ({ t: S.t % 1440, n: SC_LOG.filter(r => r.id > L0).filter(r => r.k === 'bell').length }));
  ok(out.walkkey.t > 1080 && out.walkkey.n === 1, '世界鐘關著、走路推過 18:00 沒有收工的梆子 ' + JSON.stringify(out.walkkey));

  // 9. 不長東西：一週後人數不變（只算人：怪每 50 步才清一次，最後那幾十步剛好刷出一隻就會多一個）、存檔裡巡街的人身上只多一小份
  out.soak = await ev(() => {
    gotoMap('zhendong', 57, 36); CALM(); const folk = () => S.ents.filter(e => e.k !== 'mon'), ids0 = new Set(folk().map(e => e.def)), n0 = folk().length; S.t = T(40, 600);
    for (let i = 0; i < 7 * 720; i++) { passTime(2, {}); if (i % 50 === 0) CALM(); }
    const e = S.ents.find(x => x.def === 'sc_zd_watch');
    return { n0, n1: folk().length, more: folk().map(e => e.def).filter(i => !ids0.has(i)), sc: JSON.stringify(e.sc), log: SC_LOG.length, fx: SCX.fx.length };
  });
  // 人數只查「沒一直變多」：市集的客人、過路的、路邊小事帶來的人（茶車兩個）來來去去，一週裡本來就在 33–35 之間；真的漏會多幾十個
  ok(out.soak.n1 <= out.soak.n0 + 3 && out.soak.sc.length < 60 && out.soak.log <= 60 && out.soak.fx <= 6, '跑一週長東西 ' + JSON.stringify(out.soak));

  // 10. 聲音：遠了更小
  out.snd = await ev(() => { scSnd('bell', 0); scSnd('bell', 60); return SC_SNDLOG.slice(-2).map(x => x[2]); });
  ok(out.snd[0] > out.snd[1] && out.snd[1] > 0, '遠了沒有更小 ' + out.snd);

  // 11. 一圈畫面多花的時間（灰窯 21:00、更夫在畫面上、門板與聲波都在畫）
  out.ms = await ev(async () => {
    window.LIVE_TEST = 0; gotoMap('wild', 84, 40); CALM(); S.t = T(50, 1262); passTime(2, {}); const e = S.ents.find(x => x.def === 'sc_hy_watch'); e.x = 85; e.y = 40; e.st = 'n';
    scPerform({ x: 84, y: 38, k: -1 }, null, '', 'bell'); SCX.ms = 0; SCX.frames = 0;
    await new Promise(r => setTimeout(r, 1500)); return { frames: SCX.frames, avg: +(SCX.ms / Math.max(1, SCX.frames)).toFixed(3) };
  });
  ok(out.ms.frames > 10 && out.ms.avg < 2, '一圈畫面多花太多 ' + JSON.stringify(out.ms));
  // 12. 實走：灰窯 20:58 站在街口，世界鐘開著，等更夫走過來；連拍三張；撞他說話
  await ev(() => { window.LIVE_TEST = 1; gotoMap('wild', 84, 40); CALM(); S.t = T(60, 1256); lvSet({ on: 1, sp: 2 }); LV_PAUSE = 0; outBack(S.t); });
  ok(await p.waitForFunction(() => S.log.some(l => /二更了/.test(l.t)), null, { timeout: 60000, polling: 100 }).then(() => true, () => false), '實走：等不到更夫報二更');
  for (let i = 0; i < 3; i++) { await shot('watch' + i); await p.waitForTimeout(500); }
  await ev(() => { lvPause(true); const e = S.ents.find(x => x.def === 'sc_hy_watch'); P.x = e.x; P.y = e.y + 1; if (!passable(P.x, P.y) || entAt(P.x, P.y)) { P.x = e.x; P.y = e.y - 1; } });
  const key = await ev(() => { const e = S.ents.find(x => x.def === 'sc_hy_watch'); return e.y < P.y ? 'ArrowUp' : 'ArrowDown'; });
  await p.keyboard.press(key);
  ok(await p.waitForFunction(() => HEAD && /更/.test(HEAD.line || ''), null, { timeout: 5000 }).then(() => true, () => false), '實走：撞更夫沒有報更');
  await shot('bump');
  await ev(() => { headClose(); lvSet({ sp: 1 }); });

  console.log(JSON.stringify(out, null, 1));
  ok(!errs.length, '主控台有錯 ' + errs.slice(0, 3).join(' | '));
  await b.close();
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); }
  console.log('PASS shichen');
})();
