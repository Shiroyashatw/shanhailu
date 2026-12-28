// V2-WC 請教（SPEC-V2-SKILL 5.3；V2-YC 小卡改成圖示列、說明只寫選到的那條）：輪盤的「請教」只在會教的人身上、小卡三種列（夠、差門檻、差條件）、一天一次、扣錢、頭上記號、
//   三套舊教法（教頭〈破陣〉、鴉衛〈鴉影〉、啞伯／老礦工／白朮教祝）走新入口、role: 的師父、鍵盤、機制教學後的那一句。
// 用法：node v2/tests/skill_teach.js（截圖放 $SHOT，預設 /tmp/v2wc）
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const SHOT = process.env.SHOT || '/tmp/v2wc'; fs.mkdirSync(SHOT, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForTimeout(500);
  const ev = (f) => p.evaluate(f);
  const r = await ev(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }, out = {};
    const logs = (n) => S.log.slice(-(n || 6)).map(l => l.t).join('｜');
    // 假本事：霍青多教三條（夠、差門檻、差條件），一條還沒有人的師父
    if (!SKT.wct_ok) {
      skDef({ id: 'wct_ok', prof: 'qiang', lv: 0, n: '試槍', d: '測試：夠的。', way: 'teach', teach: [{ who: 'np_huo', fee: 10, why: () => '' }] });
      skDef({ id: 'wct_lv', prof: 'qiang', lv: 50, n: '高槍', d: '測試：差門檻。', way: 'teach', teach: [{ who: 'np_huo', fee: 10, why: () => '' }] });
      skDef({ id: 'wct_cond', prof: 'qiang', lv: 0, n: '好感槍', d: '測試：差條件。', way: 'teach', teach: [{ who: 'np_huo', fee: 10, why: () => '要好感 3' }] });
      skDef({ id: 'wct_role', prof: 'cai', lv: 0, n: '藥農手法', d: '測試：還沒有人。', way: 'teach', teach: [{ who: 'role:laoyao', whoN: '老藥農', at: '灰窯鎮藥鋪外', fee: 5, why: () => '要好感 3' }] });
    }
    newGame(); closePanel(); S.rep = S.rep || {};
    const npc = (d) => { let e = S.ents.find(x => x.def === d && !x.dead); if (!e) { e = mkNpc(DEF[d]); S.ents.push(e); } e.st = 'n'; e.x = P.x + 1; e.y = P.y; return e; };
    // 超過八顆的收在「其他」（fix51_ui.js）：打開來跟外圈的一起看
    const ring = (e) => { interactPanel(e); let L = HEAD ? headActive() : []; if (L.some(o => o.act === 'wb51_more')) { HEAD.wbo = 1; L = L.concat(headRows()[1] || []); } const a = L.map(o => o.act), ex = (L.find(o => o.act === 'wc_ask') || {}).extra || ''; headClose(); return { a, ex }; };
    P.x = 40; P.y = 40;
    // 1. 輪盤：會教的人才有「請教」；也教機制的併成一格；不教的照舊
    const huo = npc('np_huo'); let g = ring(huo);
    ok(g.a.includes('wc_ask') && /〈破陣〉/.test(g.ex) && /〈試槍〉/.test(g.ex), '教頭沒有請教 ' + g.a + g.ex);
    g = ring(npc('np_baizhu')); ok(g.a.includes('wc_ask') && !g.a.includes('tc_ask') && /止血祝/.test(g.ex), '白朮的請教沒併成一格 ' + g.a);
    // 合併後別的工項會讓柳三娘、石敢也教本事：照登記表當下有沒有他來驗
    const teaches = (id) => Object.values(SKT).some(D => (D.teach || []).some(t => t.who === id));
    g = ring(npc('np_liu')); ok(teaches('np_liu') ? g.a.includes('wc_ask') && !g.a.includes('tc_ask') : !g.a.includes('wc_ask') && g.a.includes('tc_ask'), '柳三娘的請教格不對 ' + g.a);
    g = ring(npc('np_shigan')); ok(g.a.includes('wc_ask') === teaches('np_shigan'), '石敢的請教格跟登記表對不上');
    ok(HB.wc_ask[0] === 'scroll', '請教不是捲軸圖示');
    ok(!wcTeachIx()['role:laoyao'] && /找老藥農・灰窯鎮藥鋪外・要好感 3・5 兩/.test(skLack('wct_role')), 'role: 的師父不對 ' + skLack('wct_role'));
    ok(/找霍青・破曉營教頭・要破曉聲望 10・30 兩/.test(skLack('pozhen')), '去處的字不對 ' + skLack('pozhen'));

    // 2. 小卡三種列
    npc('np_huo'); P.gold = 100; S.rep.dawn = 0; P.skAsk = -1; wcAskPanel(huo);
    const html = panelEl.innerHTML, btn = (id) => panelEl.querySelector(`.opt[data-arg="${id}"]`);
    ok(btn('wct_ok') && !btn('wct_ok').disabled && /可以學/.test(btn('wct_ok').textContent) && btn('wct_ok').querySelector('img.wc-ic'), '夠的那列不對');
    ok(btn('wct_lv').disabled && /長兵還差 50 級/.test(btn('wct_lv').dataset.why) && btn('wct_lv').querySelector('.wc-c.bad'), '差門檻那列不對 ' + btn('wct_lv').dataset.why);
    ok(btn('wct_cond').disabled && /要好感 3/.test(btn('wct_cond').textContent) && /要好感 3/.test(btn('wct_cond').dataset.why), '差條件那列不對');
    ok(btn('pozhen').disabled && /要破曉聲望 10/.test(btn('pozhen').textContent) && /學費 30 兩/.test(JSON.stringify(GTIP)) && (panelEl.querySelector('.wc-desc').textContent.match(/〈/g) || []).length === 1, '破陣那列不對（或說明欄不只一條）');
    P.gold = 4; renderPanel(); ok(/還差 6 兩/.test(btn('wct_ok').dataset.why) && btn('wct_ok').disabled, '錢不夠沒寫');
    P.gold = 100; renderPanel();
    // 3. 頭上記號：門檻到了、條件也夠
    ok(wcReadySet().has('np_huo'), '霍青頭上沒記號');
    // 鍵盤：上下選、Enter 學（第一列是破陣，選到試槍那列）
    const L = PANEL.list().map(([D]) => D.id), k = L.indexOf('wct_ok');
    for (let i = 0; i < k; i++) PANEL.key('ArrowDown');
    { const d = panelEl.querySelector('.wc-desc').textContent; ok(/〈試槍〉/.test(d) && !/〈高槍〉/.test(d), '說明欄不是只寫選到的那條 ' + d); }
    const t0 = S.t, g0 = P.gold, x0 = P.prof.qiang.xp + P.prof.qiang.lv * 100; PANEL.key('Enter');
    ok(hasSk('wct_ok') && P.gold === g0 - 10 && S.t - t0 === 240 && P.skAsk.np_huo === day() && P.prof.qiang.xp + P.prof.qiang.lv * 100 > x0, '請教沒成、沒扣錢、時間或經驗不對 ' + [P.gold, S.t - t0] + logs());
    ok(/霍青傳你〈試槍〉/.test(S.log.map(l => l.t).join('｜')), '學會沒寫日誌 ' + logs());
    // 一天一次
    ok(!wcReadySet().has('np_huo'), '今天請教過了頭上還有記號');
    S.rep.dawn = 10; ok(/今天已經請教過了/.test(wcTeach(huo, 'pozhen')) && !hasSk('pozhen'), '一天請教了兩次');
    wcAskPanel(huo); ok(btn('pozhen').disabled && /今天請教過了/.test(btn('pozhen').textContent), '小卡沒寫今天請教過了'); closePanel();

    // 4. 舊教法走新入口：破陣（聲望 10、30 兩、疲累 +15）
    P.prof.qiang.lv = 35;   // 破陣的門檻是長兵 35
    S.t += 1440; ok(wcReadySet().has('np_huo'), '隔天記號沒回來');
    P.fat = 0; let gb = P.gold; ok(wcTeach(npc('np_huo'), 'pozhen') === '' && hasSkill('pozhen') && P.gold === gb - 30 && P.fat >= 15, '破陣不對 ' + [P.gold, gb, P.fat]);
    // 鴉影（鴉衛聲望 14、不收錢）
    S.t += 1440; S.rep.crow = 10; const crow = npc('yc_crow'); ok(/鴉衛聲望 14/.test(wcTeach(crow, 'yaying')), '鴉影條件不對');
    S.rep.crow = 14; P.prof.shan = { lv: 30, xp: 0 }; gb = P.gold;   // 鴉影的門檻是閃躲 30
     ok(wcTeach(crow, 'yaying') === '' && hasSkill('yaying') && P.gold === gb, '鴉影不對');
    // 祝：啞伯（15 兩）、老礦工（窯幫把頭）、白朮（社徒、祝法 10）
    S.t += 1440; gb = P.gold; ok(wcTeach(npc('np_yabo'), 'zhangdeng') === '' && knows('zhangdeng') && P.gold === gb - 15 && P.spells.includes('zhangdeng'), '掌燈祝不對');
    S.t += 1440; ok(/把頭/.test(wcTeach(npc('np_miner'), 'zhuhuo')) && !knows('zhuhuo'), '祝火沒看窯幫');
    gd('yaobang').rank = 1; ok(wcTeach(npc('np_miner'), 'zhuhuo') === '' && knows('zhuhuo'), '窯幫把頭學不到祝火');
    ok(!('zhu' in HB) && !talkOpts(npc('np_yabo'), 0).some(o => o.act === 'zhu'), '舊的學祝入口還在');
    ok(!talkOpts(npc('np_huo'), 0).some(o => o.act === 'pozhen') && typeof milPozhen === 'undefined', '舊的學破陣入口還在');
    ok(typeof zhuTeachPanel === 'undefined', '舊的教祝面板還在');
    // 5. 機制教學教完：再往上…
    const bz = npc('np_baizhu'), tid = Object.keys(TEACH).find(id => TEACH[id].who === 'np_baizhu');
    delete P.sk.zhixue; P.spells = P.spells.filter(x => x !== 'zhixue');
    tcPraise(bz, tid); ok(/白朮：「再往上，我能教你的是〈止血祝〉/.test(logs(2)), '機制教學後沒接那一句 ' + logs(2));
    // 6. 舊檔沒有 P.skAsk：當沒請教過
    delete P.skAsk; ok(!wcAsked(), '沒有 P.skAsk 當成請教過了');
    out.fail = fail; return out;
  });

  // 截圖：請教小卡、輪盤、頭上記號
  await ev(() => { S.t = day() * 1440 + 600; P.skAsk = -1; P.gold = 100; S.rep.dawn = 10; for (const k of ['pozhen', 'wct_ok']) delete P.sk[k]; P.skills = P.skills.filter(x => x !== 'pozhen');
    const e = S.ents.find(x => x.def === 'np_huo'); P.x = e.x - 1; P.y = e.y; UI.refresh(); wcAskPanel(e); });
  await p.waitForTimeout(300); await p.screenshot({ path: `${SHOT}/wc_teach_card.png` });
  await ev(() => { closePanel(); const e = S.ents.find(x => x.def === 'np_huo'); interactPanel(e); });
  await p.waitForTimeout(400); await p.keyboard.down('Alt'); await p.waitForTimeout(150); await p.screenshot({ path: `${SHOT}/wc_teach_ring.png` }); await p.keyboard.up('Alt');
  const mark = await ev(() => { headClose(); const e = S.ents.find(x => x.def === 'np_huo'); P.x = e.x - 3; P.y = e.y + 1; UI.refresh(); return wcReadySet().has('np_huo'); });
  await p.waitForTimeout(500); await p.screenshot({ path: `${SHOT}/wc_teach_mark.png` });

  const fail = r.fail.concat(mark ? [] : ['截圖時頭上沒記號']);
  if (errs.length) fail.push('頁面錯誤：' + errs.join(' / '));
  if (fail.length) { console.log('失敗：\n' + fail.join('\n')); process.exitCode = 1; } else console.log('skill_teach：全部通過');
  await b.close();
})();
