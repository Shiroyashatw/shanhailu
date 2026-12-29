// 第 37 批 7N：人物誌（角色面板「身分」那一組）、送禮同一天第二份只算 +1、對話卡的下一階、鎮民找路（大圖走得到、床被佔就地睡）。用法：node v2/tests/renwu.js
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.NO_TUT = 1; window.ACT_FAST = true; });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  let fail = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };
  await p.goto(url); await p.waitForTimeout(500);
  await p.evaluate(() => { newGame(); closePanel(); S.ents = S.ents.filter(e => e.k !== 'mon'); S.t = Math.floor(S.t / 1440) * 1440 + 600; });

  // 1. 沒說過話：空的
  await p.keyboard.press('KeyC'); await p.waitForTimeout(100);
  await p.click('#panel .tab[data-arg="renwu"]'); await p.waitForTimeout(100);
  ok(await p.evaluate(() => PANEL.tab === 'renwu' && /還沒跟有名字的人說過話/.test(panelEl.textContent)), '沒說過話：人物誌寫怎麼開始');
  const tabs = await p.evaluate(() => [...panelEl.querySelectorAll('.tab')].map(t => t.dataset.arg));
  ok(tabs.indexOf('renwu') === tabs.indexOf('guild') + 1, '人物誌排在「身分」後面：' + tabs.join(','));
  await p.keyboard.press('Escape');

  // 2. 跟兩個人說過話（一個在別張圖）、送禮、聽了心事
  const r = await p.evaluate(() => {
    const smith = S.ents.find(e => e.def === 'np_shigan'), liu = S.ents.find(e => e.def === 'np_liu');
    talkLine(smith); talkLine(liu);
    addItem('bread', 3); const a0 = smith.aff;
    giveGift(smith, P.inv.findIndex(i => i.id === 'bread')); const g1 = smith.aff - a0, log1 = lastLog();
    giveGift(smith, P.inv.findIndex(i => i.id === 'bread')); const g2 = smith.aff - a0 - g1, log2 = lastLog();
    return { g1, g2, log1, log2, nx: affNext(0), nx2: affNext(16), nx3: affNext(31) };
  });
  ok(r.g1 >= 1 && /好感 \+\d/.test(r.log1), '送禮的訊息寫好感加多少：' + r.log1);
  ok(r.g2 === 1 && /今天已經收過你的禮/.test(r.log2), '同一天第二份只算 +1、訊息說清楚：' + r.g2 + ' ' + r.log2);
  ok(r.nx === '再 5 到認識' && r.nx2 === '再 14 到老交情' && r.nx3 === '', '離下一階還差多少：' + [r.nx, r.nx2, r.nx3]);
  // 灰窯客棧的柳三娘收進別張圖：去官道再看
  await p.evaluate(() => { gotoMap('guandao', 30, 40); const e = S.ents.find(e => e.k === 'npc' && DEF[e.def].n && !DEF[e.def].guard); talkLine(e); window._gd = e.def; closePanel(); });
  await p.keyboard.press('KeyC'); await p.waitForTimeout(100);
  await p.click('#panel .tab[data-arg="renwu"]'); await p.waitForTimeout(100);
  const v = await p.evaluate(() => ({ heads: [...panelEl.querySelectorAll('.rw .npc-h')].map(h => h.textContent), cells: panelEl.querySelectorAll('.rw .gc').length, card: panelEl.querySelector('.rw .gbar').textContent }));
  ok(v.heads[0] === '官道西段' && v.heads.includes('灰窯原') && v.cells === 3, '照圖分組、現在這張圖排第一：' + JSON.stringify(v));
  await p.click(`#panel .rw .gc[data-arg="np_shigan"]`); await p.waitForTimeout(100);
  const c = await p.evaluate(() => panelEl.querySelector('.rw .gbar').textContent);
  ok(/石敢/.test(c) && /在灰窯原/.test(c) && /好感 \d+/.test(c) && /今天：聊過了・送過禮了/.test(c) && /喜好：乾餅/.test(c) && /心事：/.test(c), '選到一個人：名字、在哪、好感、今天、喜好、心事：' + c);
  await p.keyboard.press('ArrowDown'); await p.waitForTimeout(100);
  ok(await p.evaluate(() => PANEL.rwSel !== 'np_shigan' && PANEL.tab === 'renwu'), '上下鍵在人物誌裡換人');
  await p.click(`#panel .rw .gc[data-arg="np_liu"]`); await p.waitForTimeout(100);
  ok(await p.evaluate(() => /喜好：還不知道/.test(panelEl.querySelector('.rw .gbar').textContent)), '沒送過禮：喜好寫還不知道');
  // 心事三種狀態
  const hs = await p.evaluate(() => { const def = Object.keys(HEART).find(k => DEF[k]); const e = { def, aff: 0 }; const a = rwHeart(e); e.aff = 99; const b2 = rwHeart(e); htS()[def] = { st: 1, i: 0, k: 0 }; const c2 = rwHeart(e); htS()[def] = { st: 2 }; const d2 = rwHeart(e); return [a, b2, c2, d2]; });
  ok(/還沒說・好感 \d+ 才肯說/.test(hs[0]) && /像是有話想說/.test(hs[1]) && /說了，還沒辦/.test(hs[2]) && hs[3] === '辦完了', '心事：還沒說／說了沒辦／辦完：' + hs.join('｜'));
  await p.screenshot({ path: (process.env.SHOT || '/tmp') + '/renwu.png' });
  await p.keyboard.press('Escape');

  // 3. 對話卡：熟度下面寫離下一階多遠；圓鈕寫今天聊過、送過
  const fv = await p.evaluate(() => { gotoMap('wild', 60, 40); const e = S.ents.find(e => e.def === 'np_shigan'); return { row: favorRow(e), talk: HB_DESC.talk(e), gift: HB_DESC.gift(e) }; });
  ok(/再 \d+ 到/.test(fv.row) && fv.talk === '今天聊過了' && /今天送過了/.test(fv.gift), '對話卡、圓鈕：' + JSON.stringify(fv));

  // 4. 找路：扶桑的人早上走得到碼頭（原本 3000 步找不到路，站在半路）；床被別人佔了就近睡下
  const w = await p.evaluate(() => {
    gotoMap('fusang', 1, 1); S.ents = S.ents.filter(e => e.k !== 'mon'); P.x = 0; P.y = 0;
    const e = S.ents.find(e => e.def === 'fsg_old'); S.t = Math.floor(S.t / 1440) * 1440 + 1440 + 4 * 60 + 50;
    // 五點是晨禮，全坡的人往神木走，住西邊的一個時辰走不到、六點折回（地圖安排的事，記在計畫裡）；這裡只看找路：六點以後有沒有一路往該去的地方走
    let p6; for (let i = 0; i < 12; i++) { passTime(10, { safe: 1 }); if (i === 6) p6 = [e.x, e.y]; }
    const a = anchorOf(DEF[e.def], hour()), md = (q) => Math.abs(q[0] - a[1]) + Math.abs(q[1] - a[2]), far = md([e.x, e.y]), gone = md(p6) - far;
    gotoMap('guandao', 30, 40); S.ents = S.ents.filter(e => e.k !== 'mon'); P.x = 0; P.y = 0;
    S.t = Math.floor(S.t / 1440) * 1440 + 1440 + 23 * 60;
    for (let i = 0; i < 12; i++) passTime(10, { safe: 1 });
    const awake = S.ents.filter(e => e.k === 'npc' && /^dy_v|^np_kushen/.test(e.def) && DEF[e.def].sleep && inHours(hour(), DEF[e.def].sleep) && e.st !== 's').map(e => DEF[e.def].n);   // 關下住戶（閔車轍的床跟別人登記在同一張）
    return { far, gone, awake };
  });
  ok(w.far <= 4 || w.gone >= 15, `扶桑的柴老漢沒卡在半路：六點後往該去的地方走了 ${w.gone} 格，還差 ${w.far} 格`);
  ok(!w.awake.length, '官道關下住戶半夜都睡了：' + w.awake.join('、'));
  // 5. 握著兵器撞到鎮上的人：頭一下只喊你收刀，再撞才算動手
  const arm = await p.evaluate(() => { gotoMap('wild', 60, 40); S.ents = S.ents.filter(e => e.k !== 'mon'); const e = S.ents.find(e => e.def === 'np_shigan'); S.t = Math.floor(S.t / 1440) * 1440 + 1440 + 600;
    P.x = e.x; P.y = e.y + 1; e._path = null; P.stance = 1; P.wanted = 0; const h0 = e.hp; tryMove(0, -1); const first = { hp: e.hp === h0, hostile: isHostile(e), log: lastLog() };
    tryMove(0, -1); const second = e.hp < h0 || isHostile(e); P.stance = 0; return { first, second }; });
  ok(arm.first.hp && !arm.first.hostile && /再撞一次就是動手/.test(arm.first.log), '握著兵器頭一下撞到人：只警告 ' + JSON.stringify(arm.first));
  ok(arm.second, '再撞一次才動手');
  ok(!errs.length, '沒有錯誤：' + errs.slice(0, 3).join(' | '));
  await b.close(); process.exit(fail ? 1 : 0);
})();
