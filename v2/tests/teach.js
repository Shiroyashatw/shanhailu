// V2-RF 機制由人教、見聞只講去處：分類表、每種機制有人教（第一次開口、眼下小目標、做到稱讚、請教再問）、新手村教過不教、
// 不再出「聽說了一條門路」、打聽三種問法（答案、標地圖、各人範圍不同）、三檔照舊。截圖存 ../../shots/（不進版控）
const { chromium } = require('playwright');
const path = require('path');
const url = 'file://' + path.resolve(__dirname, '../index.html');
const SHOT = path.resolve(__dirname, '../../shots');
(async () => {
  require('fs').mkdirSync(SHOT, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; window.GUIDE_FORCE = true; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForTimeout(600);
  const fail = [], ok = (c, m) => { if (!c) fail.push(m); }, ev = (f, a) => p.evaluate(f, a);
  await ev(() => { closePanel(); window.tcNear = (def) => { const e = S.ents.find(x => x.def === def && !x.dead); if (!e) return null; e.st = 'n'; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (passable(e.x + dx, e.y + dy) && !entAt(e.x + dx, e.y + dy)) { P.x = e.x + dx; P.y = e.y + dy; break; } return e; }; });

  // 1. 分類表：每一條都有歸類；機制都有人教（下手除外：自己摸到的）；消息不夾操作說明
  let r = await ev(() => Object.keys(GW).map(id => ({ id, mech: GW[id].kind === 'mech', who: TEACH[id] && TEACH[id].who, text: GW[id].text, src: !!(GW[id].see || GW[id].talk || GW[id].rumor || GW[id].visit) })));
  for (const w of r) {
    if (w.mech) { ok(w.who || w.id === 'an_steal', `機制 ${w.id} 沒人教`); ok(!w.src, `機制 ${w.id} 還會被聽說`); }
    else ok(!/按 [A-Z]|撞上去|點「/.test(w.text), `消息 ${w.id} 夾了操作說明：${w.text}`);
  }
  ok(await ev(() => Object.keys(TEACH).every(id => GW[id] && GW[id].kind === 'mech' && DEF[TEACH[id].who])), 'TEACH 有不是機制或沒有那個人的');
  console.log('分類：' + r.map(w => `${w.id}=${w.mech ? '機制/' + (w.who || '自己') : '消息'}`).join(' '));

  // 2. 鐵匠第一次開口教打造（頭上泡泡）、眼下出小目標
  r = await ev(() => { const e = tcNear('np_shigan'); interactPanel(e); refreshHUD(); return { line: HEAD.line, now: gdNow().map(x => x.by + '：' + x.text), rows: HEAD.rows()[0].map(o => o.label) }; });
  ok(/鐵砧/.test(r.line) && /撞上去/.test(r.line), '鐵匠第一次沒開口教 ' + r.line);
  ok(r.now[0] === '石敢交代：在鐵砧打一件東西（0/1）', '眼下沒有小目標 ' + r.now);
  ok(r.rows.includes('請教') && r.rows.includes('打聽'), '互動沒有請教、打聽 ' + r.rows);
  await p.waitForTimeout(150); await p.screenshot({ path: `${SHOT}/teach_smith.png` });
  await p.screenshot({ path: `${SHOT}/teach_now.png`, clip: { x: 980, y: 0, width: 300, height: 360 } });
  // 做到 → 眼下說回去找他 → 再撞他：稱讚、給東西
  r = await ev(() => { headClose(); P.prof.duan.xp += 3; refreshHUD(); const now = gdNow()[0].text + gdNow()[0].by, n0 = countItem('ore_fe'); interactPanel(S.ents.find(x => x.def === 'np_shigan')); return { now, line: HEAD.line, got: countItem('ore_fe') - n0, les: !!S.guide.les.jiang_forge, paid: S.guide.tch.jiang_forge[2] }; });
  ok(/做到了，回去找石敢/.test(r.now) && /錘下得還行/.test(r.line) && r.got === 1 && !r.les && r.paid === 1, '做到了沒稱讚 ' + JSON.stringify(r));
  // 請教：再講一次、不給報酬、能打開說明那頁
  r = await ev(() => { const g0 = P.gold, n0 = countItem('ore_fe'); HEAD.on.tc_ask.call(HEAD); PANEL.on.q.call(PANEL, 'jiang_forge'); renderPanel(); const line = PANEL.line, help = !!panelEl.querySelector('[data-act="help"]'); return { line, help, same: P.gold === g0 && countItem('ore_fe') === n0 }; });
  ok(/鐵砧/.test(r.line) && r.help && r.same, '請教不對 ' + JSON.stringify(r));
  await p.screenshot({ path: `${SHOT}/teach_ask.png` });
  r = await ev(() => { PANEL.on.help.call(PANEL, 'jiang_forge'); const t = panelEl.querySelector('.tab.on') && panelEl.querySelector('.tab.on').textContent; closePanel(); return t; });
  ok(r === '製作與術', '請教打不開說明那頁 ' + r);

  // 3. 每一種機制：第一次撞那個人就開口、交代小目標；做到了回去有稱讚
  r = await ev(() => {
    const out = []; addItem('meat', 1); addItem('herb_zx', 2); GW.live_sick.need = GW.live_friend.need = () => true;
    for (const id of Object.keys(TEACH)) {
      if (id === 'jiang_forge') continue; const T = TEACH[id], e = tcNear(T.who); if (!e) { out.push(id + ':沒這個人'); continue; }
      S.guide.les = Object.fromEntries(Object.entries(S.guide.les).filter(([k]) => k !== id));
      interactPanel(e); const line = HEAD.line; headClose();
      if (line !== T.say) { out.push(id + ':沒開口 ' + line); continue; }
      const l = S.guide.les[id]; if (!l) { out.push(id + ':沒交代'); continue; }
      refreshHUD(); const now = gdNow().map(x => x.text + x.by).join('|'); if (!now.includes(T.goal.t)) out.push(id + ':眼下沒有 ' + now);
      l.b -= T.goal.n; refreshHUD(); interactPanel(e); const ok2 = HEAD.line === T.ok; headClose(); if (!ok2) out.push(id + ':做到沒稱讚');
    }
    return out;
  });
  ok(!r.length, '有機制沒教好 ' + JSON.stringify(r));
  ok(await ev(() => Object.keys(TEACH).every(id => S.guide.tch[id] && S.guide.h[id] && S.guide.h[id][1] === 'teach:' + TEACH[id].who)), '學過的事沒記誰教的');
  // 消息頁「學過的事」：來源寫某某教的
  r = await ev(() => { helpPanel(); gdHelpTo('消息'); const n = panelEl.querySelectorAll('.gw-learn .gw-it').length; const tip = statTip('gway:live_camp'); closePanel(); return { n, tip }; });
  ok(r.n >= Object.keys(await ev(() => TEACH)).length && r.tip.includes(await ev(() => DEF.stall_meat.n + '教的')), '消息頁學過的事不對 ' + JSON.stringify(r));

  // 4. 新手村教過（tutDone）：基本幾樣不教，非基本照教；請教照樣在
  r = await ev(() => { S.guide.tch = {}; S.guide.les = {}; S.flags.tutDone = 1; const e = tcNear('stall_meat'); interactPanel(e); const line = HEAD.line, rows = HEAD.rows()[0].map(o => o.label); headClose();
    const e2 = tcNear('np_liu'); interactPanel(e2); const l2 = HEAD.line; headClose(); delete S.flags.tutDone; return { line, rows, l2, les: Object.keys(S.guide.les) }; });
  ok(r.line === await ev(() => TEACH.lie_hunt.say) && r.l2 === await ev(() => TEACH.roam_rumor.say) && !r.les.includes('live_camp') && !r.les.includes('live_bed') && r.rows.includes('請教'), 'tutDone 還在教基本的 ' + JSON.stringify(r));

  // 5. 不再出「聽說了一條門路」；消息的橫幅、日誌寫「消息」
  r = await ev(() => { delete S.guide.h.roam_dun; gdHear('roam_dun', 'rumor'); gdHear('live_bed', 'wake'); return 1; });
  await p.waitForTimeout(200);
  r = await ev(() => ({ ban: $('facban').textContent, log: S.log.map(m => m.t).join('\n') }));
  ok(/消息・闖蕩：亂葬古窯/.test(r.ban) && !/門路/.test(r.ban), '橫幅字不對 ' + r.ban);
  ok(!/聽說了一條門路/.test(r.log) && /消息：鎮子西邊的亂葬古窯/.test(r.log), '日誌還有門路或沒有消息');
  await p.screenshot({ path: `${SHOT}/teach_banner.png`, clip: { x: 340, y: 0, width: 600, height: 160 } });
  r = await ev(() => { const R = GDATA.RUMOR, R0 = [R.early, R.late]; R.early = R.late = 1; S.guide.h = {}; S.guide.d = {}; const x = rumorNew(); [R.early, R.late] = R0; return x && [x.kind, x.text, GW[Object.keys(S.guide.h)[0]].kind]; });
  ok(r && r[0] === 'way' && /^聽.+說：/.test(r[1]) && r[2] !== 'mech', '傳聞帶的消息不對 ' + JSON.stringify(r));

  // 6. 打聽：地方、東西、最近的事；各有答案、標在地圖上；店家知道貨、獵戶知道野外
  r = await ev(() => { const e = tcNear('stall_meat'); interactPanel(e); HEAD.on.tc_q.call(HEAD); S.guide.tgt = null; PANEL.on.place.call(PANEL); return { a: PANEL.ans.map(x => x.t), tgt: S.guide.tgt && S.guide.tgt.n }; });
  ok(r.a.length >= 3 && /赤石廢礦|青霧藥林|枯骨獸徑/.test(r.a.join()) && r.tgt, '問地方不對 ' + JSON.stringify(r));
  await ev(() => renderPanel()); await p.screenshot({ path: `${SHOT}/ask_place.png` });
  r = await ev(() => { S.guide.tgt = null; PANEL.on.item.call(PANEL); PANEL.on.it.call(PANEL, 'ore_fe'); const a = PANEL.ans[0].t, t = S.guide.tgt && S.guide.tgt.go.a; PANEL.on.it.call(PANEL, 'lantern'); return { a, t, lan: PANEL.ans[0].t }; });
  ok(/粗鐵？.+有/.test(r.a) && r.t && /不清楚/.test(r.lan), '獵戶問東西不對 ' + JSON.stringify(r));
  r = await ev(() => { closePanel(); const e = tcNear('np_liu'); interactPanel(e); HEAD.on.tc_q.call(HEAD); S.guide.tgt = null; PANEL.on.item.call(PANEL); PANEL.on.it.call(PANEL, 'rod_bamboo'); const a = PANEL.ans[0].t, t = S.guide.tgt && S.guide.tgt.n; closePanel(); interactPanel(tcNear('np_qian')); HEAD.on.tc_q.call(HEAD); PANEL.on.item.call(PANEL); PANEL.on.it.call(PANEL, 'rod_bamboo'); return { a, t, own: PANEL.ans[0].t }; });
  ok(/竹釣竿？.+那裡有/.test(r.a) && r.t === '天星分號' && /我這兒就有/.test(r.own), '店家問東西不對 ' + JSON.stringify(r));
  await ev(() => renderPanel()); await p.screenshot({ path: `${SHOT}/ask_item.png` });
  r = await ev(() => { S.npc.fx.push({ k: 'vein', x: 65, y: 70, o: O.GN_FE, a: '赤石廢礦', until: day() + 3 }); S.guide.tgt = null; PANEL.on.news.call(PANEL); return { a: PANEL.ans.map(x => x.t), t: S.guide.tgt && S.guide.tgt.n }; });
  ok(r.a.some(t => /富礦/.test(t)) && r.t === '赤石廢礦', '問最近的事不對 ' + JSON.stringify(r));
  await ev(() => renderPanel()); await p.screenshot({ path: `${SHOT}/ask_news.png` });
  await ev(() => { closePanel(); S.npc.fx.pop(); });

  // 7. 三檔：安靜＝照教但眼下不出；只留頁＝不主動教，請教照舊
  r = await ev(() => {
    const o = []; S.guide.tch = {}; S.guide.les = {};
    guideKey().opt = 1; let e = tcNear('np_zhou'); interactPanel(e); o.push(HEAD.line === TEACH.roam_board.say, gdNow().length === 0); headClose();
    guideKey().opt = 2; e = tcNear('np_baizhu'); interactPanel(e); o.push(HEAD.line !== TEACH.yi_cai.say); HEAD.on.tc_ask.call(HEAD); PANEL.on.q.call(PANEL, 'yi_cai'); o.push(PANEL.line === TEACH.yi_cai.say, !!S.guide.tch.yi_cai); closePanel();
    guideKey().opt = 0; guideKeySave(); return o;
  });
  ok(r.every(Boolean), '三檔不對 ' + JSON.stringify(r));

  // 8. 存讀檔
  r = await ev(() => { save(); const sv = JSON.stringify(S.guide); loadState(localStorage.getItem(SAVE_KEY)); return JSON.stringify(S.guide) === sv; });
  ok(r, '存讀檔後學過的事不見了');

  console.log('ERRS', JSON.stringify(errs.slice(0, 8)));
  const all = fail.concat(errs);
  console.log(all.length ? 'FAIL ' + JSON.stringify(all, null, 1) : 'teach ok');
  await b.close(); process.exit(all.length ? 1 : 0);
})();
