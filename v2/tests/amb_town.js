// V2-1D 鎮上的動態：飯點有煙、半夜沒有；黃昏窗與燈一盞一盞亮（不是一次全亮）、深夜一家一家熄、夜裡營業的不熄；
// 旗隔一段時間畫出來不一樣、相鄰兩面不同拍；麻雀在玩家走近時飛走；各聚落那一樣特色有畫；畫這一層前後 S 一樣；效能上限；AT_OFF 整層不畫。
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && P);
  const r = await p.evaluate(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    let clock = 1e6;   // 畫面時鐘自己給，跟機器快慢無關
    const go = (m, x, y, h, wx) => {
      if (S.over) { closePanel(); revive(); } S.arrest = null; P.wanted = 0; P.hp = maxHp();
      if (mapId() !== m) gotoMap(m, x, y); P.x = x; P.y = y; P._path = null; closePanel(); headClose();
      S.t = 14 * 1440 + Math.round(h * 60); SHL_TIME._force({ wx: wx || 'clear' }); WXT = -1;
    };
    const frame = (dt) => { clock += dt || 40; NOW = clock; draw(clock); return AT.st; };
    // 1. 炊煙：飯點有煙、半夜沒有
    go('zhenxi', 50, 50, 6.5); frame(); const ck = AT.L.cook.find(s => s.house) || AT.L.cook[0];
    go('zhenxi', ck.x, ck.y + 3, 6.5); let s = frame(); out.cook = [s.cook, s.puffs];
    ok(s.cook > 0 && s.puffs > 0, '清晨飯點沒有炊煙');
    go('zhenxi', ck.x, ck.y + 3, 1); s = frame(); ok(!s.cook, '半夜還有炊煙');
    ok(atSmokeAmt('cook', 12) > .9 && atSmokeAmt('cook', 18) > .9 && atSmokeAmt('cook', 9.5) < .2 && atSmokeAmt('cook', 2) === 0, '炊煙的時辰不對');
    // 2. 窗：黃昏一家一家亮、深夜一家一家熄、夜裡營業的不熄
    go('wild', 84, 20, 20); frame();
    const lit = (h) => { LIT.length = 0; for (const bi of AT.blds) LIT[bi] = 1; const n0 = NIGHT; NIGHT = true; atLitFix(h); NIGHT = n0; return AT.blds.filter(bi => LIT[bi]).length; };
    const dusk = [19.7, 19.8, 19.9, 20, 20.1].map(lit), late = [21.5, 22, 22.5, 23, 23.5].map(lit);
    out.win = { dusk, late, all: AT.blds.length };
    ok(dusk.every((v, i) => !i || v >= dusk[i - 1]) && new Set(dusk).size >= 3 && dusk[0] < dusk[4], '黃昏的窗不是一家一家亮 ' + dusk);
    ok(late.every((v, i) => !i || v <= late[i - 1]) && new Set(late).size >= 3, '深夜的窗不是一家一家熄 ' + late);
    const inn = AT.blds.find(bi => AT_NIGHTB(BLD[bi])); ok(inn !== undefined, '灰窯鎮沒找到客棧');
    for (const h of [23.5, 2]) { LIT.length = 0; const n0 = NIGHT; NIGHT = true; atLitFix(h); NIGHT = n0; ok(LIT[inn], `客棧 ${h} 點熄了`); }
    // 3. 燈：黃昏一盞一盞亮、天亮一盞一盞熄（燈數逐步增加、不是一次全亮）
    const lamps = (h) => { S.t = 14 * 1440 + Math.round(h * 60); return atLampsFilter(clock).length - LIGHTS.filter(L => atCls()[L.o] !== 'lamp' || L.camp || L.dyn || L.mil).length; };
    const ld = [19.4, 19.5, 19.58, 19.66, 19.74, 19.85].map(lamps), lm = [5.8, 5.95, 6.05, 6.15, 6.3].map(lamps);
    out.lamps = { dusk: ld, dawn: lm };
    ok(ld[0] === 0 && ld.every((v, i) => !i || v >= ld[i - 1]) && new Set(ld).size >= 4 && ld[5] > 10, '黃昏的燈不是一盞一盞亮 ' + ld);
    ok(lm.every((v, i) => !i || v <= lm[i - 1]) && new Set(lm).size >= 3 && lm[4] === 0, '天亮的燈不是一盞一盞熄 ' + lm);
    go('zhennan', 54, 20, 19.2); const zn = [19.4, 19.5, 19.6, 19.7, 19.85].map(lamps); out.zhennan = zn;
    ok(new Set(zn).size >= 3 && zn[4] > zn[1], '鎮南的燈籠不是一串一串亮 ' + zn);
    // 鬼市：冷色的燈忽明忽暗；晚潮才有
    go('heishui', 27, 16, 22); frame(); s = frame(); out.ghost = s.ghost; ok(s.ghost > 0, '鬼市夜裡沒有冷色的燈');
    ok(new Set([0, 70, 140, 210, 280, 350].map(d => atGhostA(clock + d, .3).toFixed(2))).size >= 4, '鬼市的燈不會明暗');
    go('heishui', 27, 16, 15); frame(); s = frame(); ok(!s.ghost, '鬼市白天也有燈');
    // 4. 旗：隔一段時間畫出來不一樣；相鄰兩面不同拍
    go('zhenbei', 56, 12, 12); frame();
    const fl = OBJSPR[O.ZB_FLAG], px = (c) => c.getContext('2d').getImageData(0, 0, c.width, c.height).data.join();
    const w0 = atWaveSpr(fl, 'v', 0).v[0][0], w1 = atWaveSpr(fl, 'v', 1).v[0][0], w2 = atWaveSpr(fl, 'v', 2).v[0][0];
    ok(px(w0) !== px(w1) && px(w1) !== px(w2), '旗三格畫出來一樣');
    ok(atFlagPh(52, 9) !== atFlagPh(53, 9) && atFlagPh(52, 9) !== atFlagPh(52, 10), '相鄰兩面旗同拍');
    NOW = clock; const ph0 = atFlagPh(52, 9); ok([400, 800, 1200, 1600, 2000].some(d => { NOW = clock + d; return atFlagPh(52, 9) !== ph0; }), '旗過一陣子沒換格');
    s = frame(); out.flags = s.flags; ok(s.flags > 0, '鎮北的旗沒換成擺動的');
    const ln = OBJSPR[O.ZX_LINE]; ok(px(atWaveSpr(ln, 'h', 0).v[0][0]) !== px(atWaveSpr(ln, 'h', 1).v[0][0]), '晾衣繩不會擺');
    // 5. 麻雀：玩家走近就飛走，落到別處
    go('wild', 60, 60, 9); frame(); const f = AT.flocks[0]; ok(!!f, '灰窯鎮沒有麻雀');
    if (f) {
      const fx = f.x, fy = f.y; go('wild', ((fx / 16) | 0) + 6, ((fy / 16) | 0), 9); s = frame(); ok(s.birds > 0 && !f.fly, '人還遠鳥就飛了');
      P.x = (fx / 16) | 0; P.y = ((fy / 16) | 0) + 1; frame(); ok(!!f.fly, '人走近麻雀沒飛');
      frame(1300); out.bird = [fx >> 4, fy >> 4, f.x >> 4, f.y >> 4]; ok(!f.fly && Math.max(Math.abs(f.x / 16 - P.x), Math.abs(f.y / 16 - P.y)) >= 4, '麻雀沒落到別處');
      go('wild', ((f.x / 16) | 0) + 4, (f.y / 16) | 0, 9, 'rain'); s = frame(); ok(!s.birds, '下雨麻雀還在');
      go('wild', ((f.x / 16) | 0) + 4, (f.y / 16) | 0, 22); s = frame(); ok(!s.birds, '半夜麻雀還在');
    }
    // 6. 各聚落那一樣特色
    const F = [
      ['wild', 'kiln', 0, 6, 19.5, st => st.kiln > 0 && st.glow > 0, '灰窯：窯煙與窯口火光'],
      ['zhenxi', 'hay', 0, 2, 9, st => st.hay > 0, '鎮西：馬廄邊的草料屑'],
      ['zhenxi', 'drill', 0, 2, 9, st => st.drill > 0, '鎮西：校場的塵土'],
      ['zhenbei', 'camp', -1, 3, 22, st => st.sparks > 0, '鎮北：烽火盆'],
      ['zhennan', 'lamp', 0, 2, 20, st => st.lamps > 0, '鎮南：紅燈籠'],
      ['zhendong', 'sign', 0, 3, 12, st => st.sign > 0, '鎮東：客店的幌子'],
      ['hanyuan', 'vapor', 0, 3, 12, st => st.vapor > 0, '寒淵：冰窟口的白氣'],
      ['hanyuan', 'ice', 0, 3, 12, st => st.ice > 0, '寒淵：屋簷的冰柱'],
      ['ganyuan', 'sundial', 0, 3, 10, st => st.sundial > 0, '甘淵：日晷的影子'],
      ['zhaoyao', 'gui', 0, 2, 12, st => st.gui > 0, '招搖：桂樹下的金點'],
      ['miaoqun', 'cook', 0, 2, 6.5, st => st.cook > 0, '苗群：吊腳樓的炊煙'],
      ['danhu', O.DH_FLAG, 0, 3, 12, st => st.flags > 0, '單狐：漁場的旗'],
      ['yanzhou', 'forge', 0, 3, 12, st => st.glow > 0, '炎州：熔爐紅光'],
      ['heishui', 'mast', 0, 2, 12, st => st.mast > 0, '黑水：船桅上的小旗'],
      ['zhangze', O.ZZ_FLAG, 0, 2, 12, st => st.flags > 0, '漳澤：白幡'],
      ['kunlun', 'cook', 0, 2, 6.5, st => st.cook > 0 && st.flags > 0, '崑崙：細煙與旗'],
      ['sanwei', 'cook', 0, 2, 6.5, st => st.cook > 0, '三危：石屋的細煙'],
      ['fusang', O.FSG_RAGS, 0, 2, 12, st => st.flags > 0, '扶桑：晾的布隨風'],
      ['qigong', O.QG_FLAG, 0, 2, 12, st => st.flags > 0, '奇肱：千機旗'],
      ['qingqiu', 'lamp', 0, 2, 21, st => st.lamps > 0, '青丘：燈一盞一盞亮'],
      ['guandao', O.MT_FLAG, 0, 2, 12, st => st.flags > 0, '驛站：驛旗'],
      ['front', 'camp', 0, 2, 22, st => st.sparks > 0, '營地：營火的火星']
    ];
    out.feat = {};
    for (const [m, what, idx, dy, h, chk, name] of F) {
      go(m, 50, 50, h); frame(); let at = null;
      if (typeof what === 'number') { for (let k = 0; k < MW * MH && !at; k++) if (OB[k] === what) at = [k % MW, (k / MW) | 0]; }
      else if (what === 'sign') at = AT.signs[0] && [AT.signs[0].x >> 4, (AT.signs[0].y >> 4) + 1];
      else if (what === 'ice') at = AT.ice[0] && [AT.ice[0].x >> 4, AT.ice[0].y >> 4];
      else if (what === 'lamp') { const L = LIGHTS.find(L => atCls()[L.o] === 'lamp'); at = L && [L.x, L.y]; }
      else { const L = AT.L[what]; const it = L && (idx < 0 ? L[L.length - 1] : L[idx]); at = it && [it.x, it.y]; }
      if (!at) { fail.push(name + '：圖上沒有'); continue; }
      go(m, at[0], Math.min(MH - 1, at[1] + dy), h); frame(); s = frame();
      out.feat[name] = JSON.stringify(s).length; ok(chk(s), name + ' 沒畫 ' + JSON.stringify(s));
    }
    // 鎮東的曬經日：攤開的書被風翻
    go('zhendong', 40, 30, 10); frame(); let bk = -1; for (let k = K(38, 28); k < K(38, 28) + 6; k++) if (!OB[k]) { bk = k; break; }
    if (bk >= 0) { OB[bk] = O.DSX_BOOKS; atScan(); s = frame(); ok(s.books > 0, '曬經的書沒在翻'); OB[bk] = 0; atScan(); }
    // 7. 這一層不碰 S：同一段畫面，先關著畫一遍，再開著畫（含麻雀被驚飛），存檔一樣
    go('wild', 84, 22, 7); window.AT_OFF = 1; for (let i = 0; i < 10; i++) frame(); const ser = serialize, s0 = ser();   // 存檔的序列化（_ 開頭的畫面暫存不算）
    AT.fl = 0; const ms0 = AT.ms; frame(); ok(!AT.fl && AT.ms === ms0, 'AT_OFF 還在畫');
    window.AT_OFF = 0; for (let i = 0; i < 40; i++) { if (i === 20) P.x = (AT.flocks[0].x >> 4); frame(i === 25 ? 1500 : 40); }
    P.x = 84; const s1 = ser(); if (s1 !== s0) { let i = 0; while (s0[i] === s1[i]) i++; out.sdiff = [s0.slice(i - 80, i + 60), s1.slice(i - 80, i + 60)]; }
    ok(s1 === s0, '畫這一層之後存檔變了');
    // 8. 效能：最大的鎮上，這一層（不含原本的光影）平均每圈幾毫秒；連同包 drawObj 的成本，開與關整圈差多少
    out.perf = {};
    for (const [m, x, y, h] of [['zhenxi', 52, 30, 19.6], ['zhennan', 54, 30, 19.6], ['wild', 84, 22, 7]]) {
      go(m, x, y, h); frame(); AT.ms = 0; AT.frames = 0;
      const tm = (off) => { window.AT_OFF = off; const t0 = performance.now(); for (let i = 0; i < 60; i++) frame(); return (performance.now() - t0) / 60; };
      tm(0); AT.ms = 0; AT.frames = 0; const on = tm(0), mine = AT.ms / AT.frames, off = tm(1); window.AT_OFF = 0;
      out.perf[m] = { mine: +mine.toFixed(3), on: +on.toFixed(2), off: +off.toFixed(2) };
      ok(mine < 2, `${m} 這一層每圈 ${mine.toFixed(2)} 毫秒，超過 2`);
    }
    return { fail, out };
  });
  console.log(JSON.stringify(r.out, null, 1));
  const fail = r.fail.concat(errs);
  await b.close();
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); }
  console.log('amb_town OK');
})();
