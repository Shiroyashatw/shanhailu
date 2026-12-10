// V2-XA 請教收尾：兩位師父上圖（鬥坑老拳師、無旗刀客）、登記表的 who 都找得到人、要交的東西統一成 take（學成才扣、放棄不扣、不扣兩次）、
//   每位師父一天一次（舊檔數字相容）、送書加好感、行囊格子的「讀過」記號、〈借命咒〉的書要先會裂骨咒。
// 用法：node v2/tests/skx_xa.js（截圖放 $SHOT，預設 /tmp/v2xa）
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const SHOT = process.env.SHOT || '/tmp/v2xa'; fs.mkdirSync(SHOT, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.NO_TUT = 1; window.ACT_FAST = true; });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForTimeout(500);
  const ev = (f) => p.evaluate(f);
  const r = await ev(async () => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); };
    const logs = (n) => S.log.slice(-(n || 6)).map(l => l.t).join('｜');
    newGame(); closePanel();
    const at = (h) => { S.t = (day() - 1) * 1440 + h * 60; };
    const npc = (d) => { let e = S.ents.find(x => x.def === d && !x.dead); if (!e) { e = mkNpc(DEF[d]); S.ents.push(e); } e.st = 'n'; e.x = P.x + 1; e.y = P.y; return e; };
    const setItem = (id, n) => { const c = countItem(id); if (c > n) takeItems(id, c - n); else if (c < n) addItem(id, n - c); };

    // 1. 登記表：每個 who 都是 DEF 裡的人，沒有 role:，怪（cult_wz）拿掉了；bring／wksTake 都轉成 take
    const T = []; for (const D of Object.values(SKT)) for (const t of D.teach || []) T.push([D, t]);
    ok(T.every(([, t]) => DEF[t.who] && !/^role:/.test(t.who) && t.who !== 'cult_wz'), '還有找不到的師父 ' + T.filter(([, t]) => !DEF[t.who] || /^role:/.test(t.who)).map(([D, t]) => D.id + ':' + t.who));
    ok(['t_inner', 'quan_kao'].every(id => SKT[id].teach.some(t => t.who === 'xa_laoquan')) && SKT.dao_tuo.teach[0].who === 'xa_daoke', 'who 沒換成真人');
    ok(T.every(([D, t]) => !t.bring && !D.wksTake), '還有 bring／wksTake');
    ok(SKT.cai_bug.teach.every(t => t.take.zhang_ai === 3) && SKT.zhufa_jingshui.teach[0].take.zhang_ai === 3 && SKT.t_volley.teach[0].take.hide_fine === 2, 'take 不對');
    ok(/找.+・鬥坑的老拳師，渡陰關骰坊鬥坑/.test(skLack('t_inner')) && /帶瘴艾 ×3/.test(skLack('cai_bug')) && /帶完整獸皮 ×2|帶.+×2/.test(skLack('t_volley')), '去處的字不對 ' + skLack('t_inner') + '｜' + skLack('cai_bug'));

    // 2. 兩位師父在渡陰關那張圖上：老拳師白天後巷、鬥坑開門時在坑邊；刀客平日伙房、大會期間校場
    gotoMap('guandao', 24, 59); at(14); MAPS.guandao.tick({});
    const lq = () => S.ents.find(e => e.def === 'xa_laoquan'), dk = () => S.ents.find(e => e.def === 'xa_daoke');
    ok(lq() && lq().x === 23 && lq().y === 58 && lq().anim === 'sit', '老拳師白天不在後巷 ' + (lq() && [lq().x, lq().y]));
    ok(dk() && dk().x === 72 && dk().y === 19, '刀客平日不在伙房 ' + (dk() && [dk().x, dk().y]));
    S.black = S.black || {}; S.black.intro = 1; at(23); dyS().rn = -1; MAPS.guandao.tick({});
    ok(casOpen() && lq().x === 29 && lq().y === 64 && lq().anim !== 'sit', '老拳師入夜不在鬥坑 ' + [casOpen(), lq().x, lq().y]);
    ok(wcTeachIx().xa_laoquan.length === 2 && wcTeachIx().xa_daoke.length === 1, '請教的索引沒有兩位師父');

    // 3. 老拳師教內勁（鬥坑贏三場、20 兩）；每位師父一天一次：同一天還能找刀客，但不能再找老拳師
    at(8); P.prof.quan.lv = 45; P.prof.dao.lv = 45; P.gold = 200; pitX().me.w = 5; P.skAsk = 3;   // 舊檔的數字
    skFix(); ok(typeof P.skAsk === 'object' && !Object.keys(P.skAsk).length, '舊檔的 P.skAsk 沒轉 ' + JSON.stringify(P.skAsk));
    const L = npc('xa_laoquan'); let g0 = P.gold;
    ok(wcTeach(L, 't_inner') === '' && hasSk('t_inner') && P.gold === g0 - 20 && P.skAsk.xa_laoquan === day(), '老拳師教內勁不對 ' + logs());
    ok(/今天已經請教過了/.test(wcTeach(L, 'quan_kao')) && !hasSk('quan_kao'), '同一位師父一天請教了兩次');
    // 刀客：平日要熟
    const K = npc('xa_daoke'); K.aff = 0;
    ok(/好感 0／20/.test(wcRow(SKT.dao_tuo, SKT.dao_tuo.teach[0]).why), '刀客平日的條件不對 ' + wcRow(SKT.dao_tuo, SKT.dao_tuo.teach[0]).why);
    K.aff = 20; g0 = P.gold; ok(wcTeach(K, 'dao_tuo') === '' && hasSk('dao_tuo') && P.gold === g0 - 40, '同一天換一位師父請教不行 ' + logs());
    delete P.sk.dao_tuo; S.t += 1440; at(8); const qk = wcTeach(L, 'quan_kao'); ok(qk === '' && hasSk('quan_kao'), '隔天老拳師不肯教 ' + qk);

    // 4. 大會期間：跟刀客比一場，贏了才肯教
    S.t += 1440; gotoMap('guandao', 79, 15); K.aff = 0; tnStart(day() + 5, 'local'); at(10); MAPS.guandao.tick({});
    ok(xaTourn() && dk().x === 80 && dk().y === 15, '大會期間刀客不在校場 ' + [xaTourn(), dk().x, dk().y]);
    ok(/比一場/.test(wcRow(SKT.dao_tuo, SKT.dao_tuo.teach[0]).why), '大會期間沒說要比一場');
    const o = talkOpts(dk(), 0); ok(o.some(x => x.act === 'xa_duel'), '刀客沒有「比一場」');
    const k0 = dk(); xaDuel(k0);
    ok(!S.ents.includes(k0) && tnFight() && tnFightEnt(), '比一場沒開打');
    tnFightDone(false); ok(!xaS().dk && S.ents.includes(k0), '輸了也記成贏 / 人沒放回來');
    xaDuel(k0); tnFightDone(true); ok(xaS().dk === day() && S.ents.includes(k0) && wcRow(SKT.dao_tuo, SKT.dao_tuo.teach[0]).st === 'ok', '贏了刀客還不肯教 ' + logs());
    ok(!talkOpts(k0, 0).some(x => x.act === 'xa_duel'), '贏過了還有「比一場」');

    // 5. 要交的東西：小卡寫出來、不夠寫「差」、學成才扣、放棄不扣、不扣兩次
    const goNpc = (d, m) => { gotoMap(m, DEF[d].pos[0], DEF[d].pos[1] + 1); S.ents = S.ents.filter(e => e.k !== 'mon'); P.hp = maxHp(); return npc(d); };
    S.t += 1440; at(8);
    P.prof.zhufa = { lv: 25, xp: 0 }; const sm = goNpc('zz_smoker', 'zhangze'); sm.aff = 30; setItem('zhang_ai', 1); P.gold = 200;
    wcAskPanel(sm); let btn = panelEl.querySelector('.opt[data-arg="zhufa_jingshui"]');
    ok(btn && /要交 瘴艾 ×3（身上 1）/.test(JSON.stringify(GTIP)) && /1\/3/.test(btn.textContent) && btn.querySelector('.wc-c.bad') && /要帶瘴艾 1／3/.test(btn.dataset.why) && btn.disabled, '小卡沒寫要交什麼 ' + (btn && btn.textContent + '｜' + btn.dataset.why));   // V2-YC：條件是一排小圖示，全文在滑鼠說明卡與 data-why
    ok(!/要帶三把瘴艾/.test(btn.textContent + btn.dataset.why), 'why 裡「要帶」寫了兩次 ' + btn.dataset.why);
    setItem('zhang_ai', 5); renderPanel(); btn = panelEl.querySelector('.opt[data-arg="zhufa_jingshui"]');
    ok(!btn.disabled && /5\/3/.test(btn.textContent), '帶夠了還不能學 ' + btn.textContent);
    closePanel();
    window.ACT_FAST = false; ok(wcTeach(sm, 'zhufa_jingshui') === '', '請教沒開始'); actCancel(); window.ACT_FAST = true;
    ok(countItem('zhang_ai') === 5 && !hasSk('zhufa_jingshui') && !wcAsked('zz_smoker'), '放棄了還扣東西 ' + countItem('zhang_ai'));
    ok(wcTeach(sm, 'zhufa_jingshui') === '' && knows('zhufa_jingshui') && countItem('zhang_ai') === 2, '學成扣的瘴艾不對（該剩 2） ' + countItem('zhang_ai'));
    ok(/交了瘴艾 ×3/.test(logs(4)), '日誌沒寫交了什麼 ' + logs(4));
    // 獵頭：完整獸皮兩張
    P.prof.gong.lv = 30; const lt = goNpc('ks_lietou', 'wild'); lt.aff = 20; setItem('hide_fine', 3);
    ok(wcTeach(lt, 't_volley') === '' && hasSk('t_volley') && countItem('hide_fine') === 1, '獵頭的獸皮沒扣 ' + countItem('hide_fine') + logs());

    // 6. 送書：送教那一項的師父、讀書人多加好感；別人照舊
    const bk = 'bk_dao_jiedao'; const giveTo = (e) => { addItem(bk, 1); const a = e.aff || 0; giveGift(e, P.inv.findIndex(x => x.id === bk)); return (e.aff || 0) - a; };
    const huo = npc('np_huo'); huo.aff = 0; const shu = npc('wc_shutan'); shu.aff = 0; const fish = npc('stall_fish'); fish.aff = 0;
    const teachesDao = wcTeaches('np_huo').some(([D]) => D.prof === 'dao');
    const aShu = giveTo(shu), aFish = giveTo(fish);
    ok(aShu >= aFish + XA_BOOK_AFF && /好書/.test(logs(3)), '書攤攤主收書沒多加好感 ' + [aShu, aFish]);
    const dkE = npc('xa_daoke'); dkE.aff = 0; const aDk = giveTo(dkE); ok(aDk >= aFish + XA_BOOK_AFF && /路數我熟/.test(logs(3)), '刀客收刀譜沒多加好感 ' + aDk);
    ok(teachesDao ? true : giveTo(huo) === aFish, '不教刀的人也多加了');

    // 7. 行囊格子：讀過的書有記號
    addItem(bk, 1); P.bkDone[ITEMS[bk].n] = day();
    ok(/xa-rd/.test(gridHTML(bagList(), { mark: bagMark })), '讀過的書沒記號');
    delete P.bkDone[ITEMS[bk].n]; ok(!/xa-rd/.test(gridHTML(bagList(), { mark: bagMark })), '沒讀過也有記號');

    // 8. 借命咒的書：沒學裂骨咒讀不通、不記讀過；學會裂骨咒那一刻自動讀通
    for (const k of ['liegu', 'jieming']) delete P.sk[k]; P.spells = (P.spells || []).filter(x => x !== 'liegu' && x !== 'jieming');
    P.prof.zhoufa = { lv: 20, xp: 0 }; addItem('bk_jieming', 1); const nm = ITEMS.bk_jieming.n; delete P.bkDone[nm];
    ok(/裂骨咒/.test(itemFx({ id: 'bk_jieming', n: 1 })), '借命咒的書說明卡沒寫要先會裂骨咒');
    const t0 = S.t; wcRead(P.inv.findIndex(x => x.id === 'bk_jieming'));
    ok(!hasSk('jieming') && !P.bkDone[nm] && P.skRead.bk_jieming && S.t - t0 === WC_SKIM && /看不通/.test(logs(3)), '沒裂骨咒讀借命咒不對 ' + [S.t - t0, !!P.bkDone[nm]] + logs(3));
    gainProf('zhoufa', 500); ok(!hasSk('jieming') && !P.bkDone[nm] && !/先學會裂骨咒/.test(logs(8)), '升級時又去讀借命咒 ' + logs(8));
    learnSk('liegu', 'book'); ok(hasSk('jieming') && P.bkDone[nm], '學會裂骨咒後借命咒沒自動讀通 ' + logs(4));
    return fail;
  });

  // 截圖：老拳師在鬥坑、大會期間的刀客、帶「要交什麼」的小卡
  await ev(() => { gotoMap('guandao', 27, 64); S.black = S.black || {}; S.black.intro = 1; S.t = (day() - 1) * 1440 + 23 * 60; dyS().rn = -1; MAPS.guandao.tick({}); UI.refresh(); });
  await p.waitForTimeout(500); await p.screenshot({ path: `${SHOT}/xa_laoquan_pit.png` });
  await ev(() => { gotoMap('guandao', 78, 16); if (!tnNow()) tnStart(day() + 5, 'local'); S.t = (day() - 1) * 1440 + 10 * 60; MAPS.guandao.tick({}); UI.refresh(); });
  await p.waitForTimeout(500); await p.screenshot({ path: `${SHOT}/xa_daoke_ring.png` });
  await ev(() => { const e = S.ents.find(x => x.def === 'xa_daoke'); xaS().dk = 0; P.x = e.x - 1; P.y = e.y; UI.refresh(); interactPanel(e); });
  await p.waitForTimeout(400); await p.keyboard.down('Alt'); await p.waitForTimeout(150); await p.screenshot({ path: `${SHOT}/xa_daoke_talk.png` }); await p.keyboard.up('Alt');
  await ev(() => { headClose(); gotoMap('guandao', 40, 30); S.t += 1440; P.prof.cai = { lv: 80, xp: 0 }; delete P.sk.cai_bug; const c = countItem('zhang_ai'); if (c > 1) takeItems('zhang_ai', c - 1); else if (!c) addItem('zhang_ai', 1);
    let e = S.ents.find(x => x.def === 'ks_laonong'); if (!e) { e = mkNpc(DEF.ks_laonong); S.ents.push(e); } e.x = P.x + 1; e.y = P.y; e.aff = 25; UI.refresh(); wcAskPanel(e); });
  await p.waitForTimeout(300); await p.screenshot({ path: `${SHOT}/xa_card_take.png` });

  const fail = r.slice();
  if (errs.length) fail.push('頁面錯誤：' + errs.join(' / '));
  if (fail.length) { console.log('失敗：\n' + fail.join('\n')); process.exitCode = 1; } else console.log('skx_xa：全部通過');
  await b.close();
})();
