// V2-U 傷病與看診。用法：node v2/tests/sick.js
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });   // 跑條立刻完成（act.js）
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }, out = {};
    let roll = 0.99; window.sickRoll = () => roll;   // 擲骰換成固定值
    // 春天第 5 日上午、鎮上（不受寒、不淋雨）、吃飽不累：抵抗只有「吃飽」−10%
    const reset = (h) => { newGame(); closePanel(); for (const e of S.ents) if (e.k === 'mon') e.dead = 1; S.t = 4 * 1440 + (h || 10) * 60; P.x = START_POS[0]; P.y = START_POS[1]; P.sat = 80; P.fat = 10; P.cold = 0; roll = 0.99; };
    const ticks = (h) => { for (let i = 0; i < h * 30; i++) { S.t += 2; sickTick({}); } };
    const use = (id) => { addItem(id, 1); useItem(P.inv.findIndex(i => i.id === id)); };

    // 1. 凍：寒意 ≥30 累積 4 小時擲一次風寒，機率 = 30% − 吃飽 10% = 20%；一半時給預兆
    reset(); out.pCold = sickChance('fenghan', SHL_SICK_DATA.LIST.fenghan.base);
    ok(Math.abs(out.pCold - 0.2) < 1e-9, '風寒機率應 20% ' + out.pCold);
    P.cold = 50; roll = 0.199; const at = (() => { for (let i = 1; i <= 150; i++) { S.t += 2; P.cold = 50; sickTick({}); if (sickHas('fenghan')) return i * 2; } return -1; })();
    ok(at === 240, '凍 4 小時應該擲到風寒，是第 ' + at + ' 分');
    ok(S.log.some(l => l.t.includes('寒顫')), '沒有風寒的預兆');
    reset(); P.cold = 50; roll = 0.21; for (let i = 0; i < 120; i++) { S.t += 2; P.cold = 50; sickTick({}); } ok(!sickHas('fenghan'), '擲 0.21 > 20% 不該得風寒');
    reset(); P.cold = 20; roll = 0; ticks(5); ok(!sickHas('fenghan'), '寒意不到 30 不該得風寒');

    // 2. 生吃：生肉 35% − 吃飽 10% = 25%；飽食照表 +15；熟食不擲
    reset(); roll = 0.24; P.sat = 70; addItem('meat', 1); const t0 = S.t; useItem(P.inv.findIndex(i => i.id === 'meat'));
    ok(sickHas('fuji') && P.sat > 83.5 && !countItem('meat') && S.t - t0 >= 14, '生吃生肉應得腹疾、飽食 +15、花 15 分 ' + P.sat + ' ' + (S.t - t0));
    ok(S.log.some(l => l.t.includes('肚子咕嚕')), '沒有腹疾的預兆');
    reset(); roll = 0.26; P.sat = 70; use('meat'); ok(!sickHas('fuji'), '擲 0.26 > 25% 不該得腹疾');
    reset(); roll = 0; use('bread'); ok(!sickHas('fuji'), '吃乾餅（熟食）不該得腹疾');
    ok(itemActs({ id: 'meat', n: 1 }).some(a => a[1] === '生吃'), '生肉在背包沒有「生吃」');

    // 3. 戰後生命低於四成：12 小時內沒處理得化膿；用了金創藥水不得
    reset(); P.sick.fh = maxHp(); P.hp = Math.floor(maxHp() * 0.3); sickTick({}); ok(!!P.sick.wound, '打完生命低於四成應記傷口');
    roll = 0.1; ticks(11.9); ok(!sickHas('nong'), '不到 12 小時不該化膿'); ticks(0.2); ok(sickHas('nong'), '12 小時沒處理應化膿');
    reset(); P.sick.fh = maxHp(); P.hp = Math.floor(maxHp() * 0.3); sickTick({}); use('pot_hp'); ok(!P.sick.wound, '金創藥水應處理掉傷口');
    roll = 0; ticks(13); ok(!sickHas('nong'), '處理過的傷口不該化膿');
    // 真的打一場：附近有敵人時記下生命，敵人倒下後生命低於四成就記傷口
    reset(); const ar = AREAS.find(a => a[0] === '青霧藥林'); P.x = ar[1]; P.y = ar[2]; const wolf = spawnFoe('wolf', P.x + 1, P.y); alertFoe(wolf, false);
    sickTick({}); ok(P.sick.fh === P.hp, '附近有敵人時沒記下生命'); P.hp = 10; wolf.dead = 1; sickTick({}); ok(!!P.sick.wound && P.sick.fh === null, '打完低血沒記傷口');
    reset(); P.sick.fh = maxHp(); P.hp = Math.floor(maxHp() * 0.5); sickTick({}); ok(!P.sick.wound, '生命五成不該記傷口');

    // 4. 影響：風寒輕（疲累 ×1.25、野外寒意 +1）、重（上限 −20%、腳程 ×0.75）；腹疾輕（飽食消耗 ×1.5、吃只補七成）、重（每小時掉 1）
    reset(); const hp0 = maxHp(); sickCatch('fenghan', 1, 'cold'); let f = sickFx();
    ok(/你病了：風寒.*怎麼治：.*驅寒湯.*回春藥鋪看診/.test(lastLog()) && S.log.slice(-3).some(l => /寒顫.*擋得掉/.test(l.t)), '得病沒說怎麼治、預兆沒說怎麼擋（7H）' + lastLog());
    ok(f.fatMult === 1.25 && f.coldAdd === 1 && maxHp() === hp0, '風寒輕症影響不對 ' + JSON.stringify(f));
    sickCatch('fenghan', 1, 'cold'); f = sickFx(); out.fhSevere = [maxHp(), hp0, f.pace];
    ok(P.sick.cur.fenghan.sev === 'severe' && maxHp() === Math.round(hp0 * 0.8) && f.pace === 0.75, '風寒重症影響不對 ' + out.fhSevere);
    P.fat = 10; tickBody({}); out.fat = P.fat - 10; ok(Math.abs(out.fat - 2 / 30 * 1.25) < 1e-6, '風寒疲累累積應 ×1.25 ' + out.fat);
    reset(); sickCatch('fuji', 1, 'raw'); P.sat = 50; tickBody({}); out.food = 50 - P.sat;
    const fm = SHL_DATA.SEASON.FOOD_MULT[SHL_TIME.seasonOf(S.t)]; ok(Math.abs(out.food - SAT_H.wake / 30 * fm * 1.5) < 1e-6, '腹疾飽食消耗應 ×1.5 ' + out.food);
    P.sat = 50; use('bread'); ok(P.sat > 63.5 && P.sat <= 64, '腹疾吃乾餅應只補 14 ' + P.sat);
    sickCatch('fuji', 1, 'raw'); P.hp = 50; P.sat = 80; const h1 = P.hp; ticks(1); out.drain = P.hp - h1;
    ok(Math.abs(out.drain + 1) < 1e-6, '腹疾重症每小時應掉 1 點生命（不算回血）' + out.drain);
    reset(); sickCatch('nong', 1); P.hp = 50; tickBody({}); ok(P.hp === 50, '化膿輕症不該回血');

    // 5. 病程：早上之前 12 小時睡過床：輕症 40%＋吃飽 10% 自己好；得病 3 日還沒好 20% 轉重；重症睡床 35%＋10% 減輕
    reset(); sickCatch('fuji', 1); S.t = 5 * 1440 + 358; P.sick.slept = { k: 'bed', t: S.t }; roll = 0.49; ticks(2 / 60); ok(!sickHas('fuji'), '睡床吃飽、擲 0.49 < 50% 應自己好');
    ok(sickCatch('fuji', 0.9) === false, '剛好的 3 日內不該再得');
    reset(); sickCatch('fuji', 1); S.t = 5 * 1440 + 358; P.sick.slept = { k: 'bed', t: S.t }; roll = 0.51; ticks(2 / 60); ok(sickHas('fuji'), '擲 0.51 不該自己好');
    reset(); sickCatch('fenghan', 1); S.t = 6 * 1440 + 358; roll = 0.1; ticks(2 / 60); ok(P.sick.cur.fenghan.sev === 'light', '得病 2 日不該轉重');
    S.t = 7 * 1440 + 358; ticks(2 / 60); ok(P.sick.cur.fenghan.sev === 'severe', '得病 3 日、擲 0.1 < 20% 應轉重');
    S.t = 8 * 1440 + 358; P.sick.slept = { k: 'camp', t: S.t }; roll = 0.29; ticks(2 / 60); ok(P.sick.cur.fenghan.sev === 'light', '重症露宿吃飽、擲 0.29 < 30% 應減輕');

    // 6. 藥：對症的治好；不對症沒用；藥力不夠的重症只減輕
    reset(); sickCatch('fenghan', 1); use('soup_qh'); ok(!sickHas('fenghan'), '驅寒湯應治好風寒輕症');
    reset(); sickCatch('fuji', 1); use('soup_qh'); ok(sickHas('fuji') && S.log.some(l => l.t.includes('沒有用')), '驅寒湯不該治腹疾');
    use('antidote'); ok(!sickHas('fuji'), '解毒丸應治好腹疾');
    reset(); sickCatch('fenghan', 1); sickCatch('fenghan', 1); use('soup_qh'); ok(P.sick.cur.fenghan.sev === 'light', '驅寒湯（中）只能把重症減成輕症');
    reset(); sickCatch('nong', 1); use('cf_hp'); ok(sickHas('nong'), '無名傷藥（弱）治不了化膿（要中）');
    use('pot_hp'); ok(!sickHas('nong'), '金創藥水應治好化膿');
    reset(); sickCatch('zhang', 1); use('pill_zhang'); ok(!sickHas('zhang'), '祛瘴丸應治好瘴病');

    // 7. 藥鋪看診：輕 8、重 25；扣錢、治好
    reset(); const e = S.ents.find(x => DEF[x.def].shop === 'hy_apoth'), d = DEF[e.def]; e.x = d.pos[0]; e.y = d.pos[1]; e.st = 'n';
    sickCatch('fenghan', 1); sickCatch('fuji', 1); sickCatch('fuji', 1); P.gold = 100;
    interactPanel(e); const db = hmEl.querySelector('[data-act="diag"]'); out.opt = !!db && db.dataset.tip.includes('看診') && db.dataset.tip.includes('33 兩'); ok(out.opt, '藥鋪的對話沒有「看診・33 兩」');
    db.click(); headClose();
    ok(P.gold === 67 && !sickList().length, '看診應扣 33 兩並治好 ' + P.gold + ' ' + JSON.stringify(P.sick.cur));
    sickCatch('fenghan', 1); P.gold = 3; sickDiag(e); ok(P.gold === 3 && sickHas('fenghan'), '錢不夠不該看診');

    // 8. sickCatch 與咒的反噬
    reset(); ok(sickCatch('nong', 1) === true && sickHas('nong'), "sickCatch('nong', 1) 應該得");
    ok(sickCure('nong') && !sickHas('nong'), 'sickCure 沒治好');
    P.curse = { bk: 0, lend: null }; addBk(999); ok(sickHas('zhoushang'), '咒的反噬發作應得咒傷');

    // 9. 狀態卡、角色面板
    refreshHUD(); ok($('tags').textContent.includes('咒傷・輕'), '狀態卡沒有病的標籤');
    charPanel(); ok($('panel').textContent.includes('病況') && $('panel').querySelector('.schip[data-sick="zhoushang"] img') && /咒傷/.test(statTip('sick:zhoushang')), '角色面板沒有病況圖示籤或說明卡'); closePanel();   // 第 31 批 PD：病況改成圖示籤，對症寫在說明卡

    // 10. 存讀檔：病還在；舊存檔補欄位
    sickCatch('fuji', 1); const js = serialize(); loadState(js); ok(sickHas('zhoushang') && sickHas('fuji'), '讀檔後病不見了');
    const o = JSON.parse(js); delete o.player.sick; loadState(o); ok(P.sick && P.sick.cur && !sickList().length, '舊存檔沒補上 P.sick');
    ticks(1);
    return { fail, out };
  });
  console.log(JSON.stringify(r.out));
  if (errs.length) console.log('ERRS', errs);
  if (r.fail.length || errs.length) { console.log('FAIL', r.fail); process.exitCode = 1; } else console.log('OK');
  await b.close();
})();
