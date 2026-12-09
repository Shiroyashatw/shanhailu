// V2-IB 瘴氣：濃度 1 每 6 小時、濃度 2 每 3 小時擲一次瘴病；霧天 ×1.5、蒙面巾 ×0.5、祛瘴丸 4 小時不累積；
// 露宿醒來擲一次；離開 10 分鐘累積歸零；狀態牌、說明卡、畫面邊緣泛色；存讀檔補預設值
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });   // 跑條立刻完成（act.js）
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const at = (hour, wx) => { S.t = Math.floor(S.t / 1440) * 1440 + hour * 60; SHL_TIME._force(wx ? { wx } : {}); };
    const go = (x, y) => { P.x = x; P.y = y; P._path = null; };
    const peace = () => { for (const e of S.ents) if (e.k === 'mon') e.dead = 1; };
    // 擲骰換掉：永遠擲不中，只數擲了幾次
    sickRoll = () => 1; let rolls = []; { const C0 = sickCatch; sickCatch = function (id, pp, how) { if (id === 'zhang') rolls.push(how); return C0(id, pp, how); }; }
    const fresh = () => { P.hp = P.maxHp || 80; P.sat = 100; P.fat = 0; P.thirst = 0; P.sick.cur = {}; P.sick.om = {}; };
    // 走 n 步（每步 2 分鐘，時間一起走），回傳擲了幾次
    const steps = (n) => { rolls = []; for (let i = 0; i < n; i++) { peace(); fresh(); S.t += 2; mapTick({}); } return rolls.length; };
    const reset = () => { const z = mzSt(); z.p = 0; z.off = 0; z.ward = 0; z.night = 0; };
    at(10, 'clear'); gotoMap('zhangze', 56, 1); peace();

    // 1. 濃度 1（村裡）6 小時一次、濃度 2（澤中）3 小時一次
    go(56, 11); reset(); out.lv1 = [steps(179), steps(1)];
    ok(miasmaAt(56, 11) === 1 && out.lv1[0] === 0 && out.lv1[1] === 1, '濃度 1 不是 6 小時擲一次 ' + JSON.stringify(out.lv1));
    go(56, 40); reset(); out.lv2 = [steps(89), steps(1), steps(90)];
    ok(miasmaAt(56, 40) === 2 && out.lv2.join() === '0,1,1', '濃度 2 不是 3 小時擲一次 ' + JSON.stringify(out.lv2));
    // 2. 霧 ×1.5：2 小時一次
    at(7, 'fog'); reset(); out.fog = [steps(59), steps(1)];
    ok(out.fog.join() === '0,1', '霧天沒有 ×1.5 ' + JSON.stringify(out.fog));
    // 3. 蒙面巾 ×0.5：6 小時一次
    at(10, 'clear'); addItem('mask', 1); useItem(P.inv.findIndex(i => i.id === 'mask'));
    reset(); out.mask = [P.eq.head, steps(179), steps(1)];
    ok(out.mask.join() === 'mask,0,1', '蒙面巾沒有減半 ' + JSON.stringify(out.mask));
    // 霧＋蒙面巾：×0.75，4 小時一次
    at(7, 'fog'); reset(); out.fogMask = [steps(119), steps(1)];
    ok(out.fogMask.join() === '0,1', '霧加蒙面巾不是 ×0.75 ' + JSON.stringify(out.fogMask));
    P.eq.head = null; at(10, 'clear');
    // 4. 祛瘴丸：4 小時內不累積，之後照常
    reset(); addItem('pill_zhang', 1); const n0 = countItem('pill_zhang'); useItem(P.inv.findIndex(i => i.id === 'pill_zhang'));
    out.pill = { ate: n0 - countItem('pill_zhang'), ward: mzSt().ward - S.t, p0: mzSt().p };   // 吞藥那一下的時間照常累積
    steps(119); out.pill.p4h = mzSt().p; steps(10); out.pill.after = mzSt().p;
    ok(out.pill.ate === 1 && out.pill.ward === 240 && out.pill.p4h === out.pill.p0 && out.pill.after > 0, '祛瘴丸沒擋 4 小時 ' + JSON.stringify(out.pill));
    // 5. 狀態牌、說明卡、邊緣泛色（濃度 2）
    reset(); steps(9); UI.refresh();
    const tag = stirTags(), tip = TIPS.miasma();
    out.tag = tag.replace(/<[^>]+>/g, ''); out.tip = tip.t;
    ok(/瘴氣・深處・\d+%/.test(out.tag) && /tipAt|data-tip|miasma/.test(tag), '狀態牌不對 ' + tag);
    ok(/累積/.test(tip.t) && tip.what && /每小時累積/.test(tip.now) && /擲一次瘴病/.test(tip.left) && /蒙面巾/.test(tip.fix), '說明卡不對 ' + JSON.stringify(tip));
    const vig = $('mzvig'); out.vig = [vig.classList.contains('on'), vig.style.boxShadow];
    ok(out.vig[0] && /inset/.test(out.vig[1]), '進瘴氣畫面邊緣沒泛色');
    // 6. 離開瘴氣 10 分鐘累積歸零（瘴澤渡沒瘴氣）
    const p0 = mzSt().p; go(58, 73); steps(5); const p5 = mzSt().p; steps(1); const p6 = mzSt().p; UI.refresh();
    out.reset = [miasmaAt(58, 73), p0 > 0, p5 === p0, p6, vig.classList.contains('on')];
    ok(out.reset.join() === '0,true,true,0,false', '離開瘴氣 10 分鐘沒歸零或邊緣還亮 ' + JSON.stringify(out.reset));
    ok(stirTags().indexOf('瘴氣') < 0, '沒瘴氣、累積歸零了還掛牌子');
    // 7. 露宿：睡的地方有瘴氣，醒來擲一次；祛瘴丸藥力內不擲
    let cs = null; for (let y = 20; y < MH - 4 && !cs; y++) for (let x = 2; x < MW - 2 && !cs; x++) if (miasmaAt(x, y) === 2 && passable(x, y) && !OB[K(x, y)] && !campBan(x, y)) cs = [x, y];
    out.campAt = cs; ok(cs, '瘴澤深處找不到能露宿的地方');
    at(21, 'clear'); go(...(cs || [56, 40])); reset(); peace(); fresh(); rolls = [];
    const camp = (P.inv.find(i => i.id === 'tarp') ? 0 : addItem('tarp', 1), campSleep(), rolls.slice());
    out.camp = { rolls: camp, ban: campBan(P.x, P.y), h: hour() };
    ok(camp.filter(h => h === 'swampNight').length === 1 && camp.filter(h => h === 'swamp').length === 0, '在瘴氣裡露宿醒來沒擲一次 ' + JSON.stringify(out.camp));
    at(21, 'clear'); go(...(cs || [56, 40])); reset(); peace(); fresh(); mzSt().ward = S.t + 24 * 60; rolls = []; campSleep();
    out.campWard = rolls.slice(); ok(rolls.length === 0, '祛瘴丸藥力內露宿還擲 ' + JSON.stringify(rolls));
    // 8. 沒有瘴氣的圖：0；擲中時真的染上瘴病
    reset(); sickRoll = () => 0; go(56, 40); at(10, 'clear'); steps(90); out.caught = !!P.sick.cur.zhang || rolls.length;
    ok(rolls.length === 1, '擲中那次沒呼叫瘴病');
    sickRoll = () => 1;
    gotoMap('wild', GATE_X, TOWN[3] + 2); out.wild = miasmaAt(P.x, P.y);
    ok(out.wild === 0, '灰窯原有瘴氣');
    mzSt().p = 0.3; delete S.zz.ward; save();
    return { fail, out };
  });
  await p.reload(); await p.waitForTimeout(500);
  const r3 = await p.evaluate(() => {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY)); delete raw.zz; const okk = loadState(JSON.stringify(raw));
    const z = mzSt(); return { okk, z, v: S.v };
  }).catch(e => ({ err: e.message }));
  if (!(r3.okk && r3.z && r3.z.p === 0 && r3.z.ward === 0 && r3.v === 3)) r.fail.push('舊存檔沒有 S.zz 讀不好 ' + JSON.stringify(r3));
  console.log(JSON.stringify(r.out));
  console.log('ERRS', JSON.stringify(errs.slice(0, 8)));
  const fail = r.fail.concat(errs);
  console.log(fail.length ? 'FAIL ' + JSON.stringify(fail, null, 1) : 'miasma ok');
  await b.close();
  process.exit(fail.length ? 1 : 0);
})();
